import { generateJSON, AIError } from "@/lib/ai/gemini";
import {
  systemPrompt,
  linePrompt,
  actionPrompt,
  threadPrompt,
  LINE_SCHEMA,
  ACTION_SCHEMA,
  THREAD_SCHEMA,
} from "@/lib/ai/prompts";
import { normalizeVisual } from "@/lib/visuals";
import { authEnabled } from "@/lib/supabase/config";
import { createSupabaseServer } from "@/lib/supabase/server";

// Nudges per person per day.
const DAILY_LIMIT = Number(process.env.NUDGE_DAILY_LIMIT) || 50;
// Lines Nudge reads per person per day, comment or not. Quiet lines don't use
// a nudge, but each one is still an AI call, so this is their hard cap.
const DAILY_READS = Number(process.env.NUDGE_DAILY_READS) || DAILY_LIMIT * 10;

const today = () => new Date().toISOString().slice(0, 10); // UTC, like use_nudge()

// The daily allowance. Everything except a line Nudge reads uses a nudge up
// front; a line only uses one if Nudge actually comments on it, so quiet
// lines are free. Every line read is counted, though, so lines sent all at
// once or lines Nudge stays quiet on can't add up to unlimited AI calls.
// Each allowance has the same shape, and each returns an error code or null:
//   read()   -> before reading a line: nudges left, and counts one line read
//   use()    -> counts one nudge
//   commit() -> counts one nudge after the fact (for lines that got a comment)

// With accounts on: must be signed in, and the counts live in the database,
// changed only by functions that update the row in one step.
async function accountAllowance() {
  const supabase = await createSupabaseServer();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return { error: "auth" };

  async function count(fn, args) {
    const { data: allowed, error } = await supabase.rpc(fn, args);
    if (error) {
      const hint = error.code === "PGRST202" ? " (re-run supabase/schema.sql)" : "";
      console.error(`[nudge] ${fn} failed: ${error.message}${hint}`);
      return "config";
    }
    return allowed ? null : "limit";
  }
  const use = () => count("use_nudge", { daily_limit: DAILY_LIMIT });

  return {
    read: () => count("use_read", { daily_limit: DAILY_LIMIT, read_limit: DAILY_READS }),
    use,
    commit: use,
  };
}

// Local mode (no Supabase yet): a best-effort per-IP cap kept in memory.
const ipUsage = new Map();

function ipAllowance(ip) {
  const entry = () => {
    const e = ipUsage.get(ip);
    if (e?.day === today()) return e;
    const fresh = { day: today(), count: 0, reads: 0 };
    ipUsage.set(ip, fresh);
    return fresh;
  };
  return {
    async read() {
      const e = entry();
      e.reads += 1;
      return e.count < DAILY_LIMIT && e.reads <= DAILY_READS ? null : "limit";
    },
    async use() {
      const e = entry();
      if (e.count >= DAILY_LIMIT) return "limit";
      e.count += 1;
      return null;
    },
    async commit() {
      entry().count += 1;
      return null;
    },
  };
}

const SUBJECTS = new Set(["universal", "leetcode", "systemdesign", "math", "physics", "chemistry", "biology", "english"]);
const STYLES = new Set(["hints", "quiz", "pushback"]);
const KINDS = new Set(["line", "action", "reply", "hint", "visualize", "answer"]);
const ACTIONS = new Set(["hint", "complexity", "edgecases", "visualize"]);

const clip = (value, max) => (typeof value === "string" ? value.slice(0, max) : "");
const text = (value) => (typeof value === "string" ? value.trim() : "");

function fail(error, status) {
  return Response.json({ error }, { status });
}

function earlierComments(body) {
  return (Array.isArray(body.comments) ? body.comments : [])
    .slice(-8)
    .map((c) => ({ quote: clip(c?.quote, 200), text: clip(c?.text, 400) }));
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return fail("bad_request", 400);
  }

  const kind = KINDS.has(body.kind) ? body.kind : null;
  if (!kind) return fail("bad_request", 400);

  const allowance = authEnabled
    ? await accountAllowance()
    : ipAllowance(request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local");
  const problem = allowance.error ?? (kind === "line" ? await allowance.read() : await allowance.use());
  if (problem) return fail(problem, problem === "auth" ? 401 : problem === "limit" ? 429 : 500);

  const system = systemPrompt({
    subject: SUBJECTS.has(body.subject) ? body.subject : "universal",
    style: STYLES.has(body.style) ? body.style : "hints",
    instruction: clip(body.instruction, 200),
    interview: body.interview === true,
  });
  const title = clip(body.title, 200);
  const doc = clip(body.doc, 12000);

  try {
    if (kind === "line") {
      const line = clip(body.line, 1000).trim();
      if (!line) return fail("bad_request", 400);
      const out = await generateJSON({
        system,
        prompt: linePrompt({ title, doc, line, comments: earlierComments(body) }),
        schema: LINE_SCHEMA,
      });
      const comment = text(out.comment);
      if (!comment) return Response.json({ comment: null });
      // Count it now that there's a comment to show. If the allowance ran
      // out in the meantime (lines sent at once), this one still goes through;
      // the cap on lines read keeps that bounded.
      await allowance.commit();
      // The quote must point at real text, or the underline has nothing to attach to.
      const quote = text(out.quote);
      return Response.json({
        comment,
        quote: quote && line.includes(quote) ? quote : line,
        visual: normalizeVisual(out.visual),
      });
    }

    if (kind === "action") {
      const action = ACTIONS.has(body.action) ? body.action : null;
      const selection = clip(body.selection, 2000).trim();
      if (!action || !selection) return fail("bad_request", 400);
      const out = await generateJSON({
        system,
        prompt: actionPrompt({ title, doc, action, selection, comments: earlierComments(body) }),
        schema: ACTION_SCHEMA,
      });
      const comment = text(out.comment);
      const visual = normalizeVisual(out.visual);
      if (!comment && !visual) return fail("busy", 503);
      return Response.json({ comment, visual });
    }

    const thread = (Array.isArray(body.thread) ? body.thread : [])
      .slice(-12)
      .map((m) => ({ role: m?.role === "user" ? "user" : "nudge", text: clip(m?.text, 1500), quote: clip(m?.quote, 200) }))
      .filter((m) => m.text);
    if (!thread.length) return fail("bad_request", 400);

    const out = await generateJSON({
      system,
      prompt: threadPrompt({ title, doc, kind, thread }),
      schema: THREAD_SCHEMA,
    });
    const reply = text(out.reply);
    const visual = normalizeVisual(out.visual);
    if (!reply && !visual) return fail("busy", 503);
    return Response.json({ reply, visual });
  } catch (err) {
    if (err instanceof AIError) {
      // The shared free AI quota ran out (not this person's allowance).
      if (err.kind === "limit") return fail("quota", 429);
      console.error("[nudge]", err.message);
      return fail(err.kind === "config" ? "config" : "busy", err.kind === "config" ? 500 : 503);
    }
    console.error("[nudge] unexpected", err);
    return fail("busy", 503);
  }
}
