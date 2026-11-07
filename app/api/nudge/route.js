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

// With accounts on: must be signed in, and each account has a daily
// allowance counted in the database. Returns an error code or null.
async function checkAccount() {
  const supabase = await createSupabaseServer();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return "auth";
  const { data: allowed, error } = await supabase.rpc("use_nudge", { daily_limit: DAILY_LIMIT });
  if (error) {
    console.error("[nudge] usage check failed:", error.message);
    return "config";
  }
  return allowed ? null : "limit";
}

// Local mode (no Supabase yet): a best-effort per-IP cap kept in memory.
const ipUsage = new Map();

function overIpLimit(ip) {
  const today = new Date().toISOString().slice(0, 10);
  const entry = ipUsage.get(ip);
  if (!entry || entry.day !== today) {
    ipUsage.set(ip, { day: today, count: 1 });
    return false;
  }
  entry.count += 1;
  return entry.count > DAILY_LIMIT;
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

  if (authEnabled) {
    const problem = await checkAccount();
    if (problem) return fail(problem, problem === "auth" ? 401 : problem === "limit" ? 429 : 500);
  } else {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
    if (overIpLimit(ip)) return fail("limit", 429);
  }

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
