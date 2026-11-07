// Notes live in this browser for now (localStorage). Swapping this module
// for a Supabase-backed one later shouldn't touch the UI.

const STORAGE_KEY = "nudge-notes-v1";
const ACTIVE_KEY = "nudge-active-note";

// `blurb` is shown in the "What's this note for?" picker on new notes.
export const SUBJECTS = [
  { id: "universal", label: "Universal", blurb: "Anything. Nudge adapts." },
  { id: "leetcode", label: "LeetCode", blurb: "Coding interview worksheet" },
  { id: "systemdesign", label: "System design", blurb: "Requirements to trade-offs" },
  { id: "math", label: "Math", blurb: "Problems, proofs, each step" },
  { id: "physics", label: "Physics", blurb: "Forces, units, setups" },
  { id: "chemistry", label: "Chemistry", blurb: "Reactions and stoichiometry" },
  { id: "biology", label: "Biology", blurb: "Mechanisms and processes" },
  { id: "english", label: "English", blurb: "Essays and arguments" },
];

export const STYLES = [
  { id: "hints", label: "Hints only", hint: "Nudges you along. Never hands over the answer." },
  { id: "quiz", label: "Quiz me", hint: "Asks you questions to check you really get it." },
  { id: "pushback", label: "Push back", hint: "Challenges every claim until it holds up." },
];

// Worksheets for interview-style subjects. Each section shows a faint prompt
// (`hint`) in its empty first line until you start writing there.
// `was` is the heading text older versions of the LeetCode template used.
const LEETCODE_SECTIONS = [
  { title: "Understand the problem", was: "Understand the problem", hint: "In your own words: what goes in, what comes out, and what are the constraints?" },
  { title: "Examples & edge cases", was: "Edge cases & questions", hint: "Walk through an example by hand. Which inputs could break your idea?" },
  { title: "Brute force", was: "Brute force", hint: "The simplest thing that works, and roughly how slow it is." },
  { title: "Optimize", was: "Optimized approach", hint: "What work is repeated or wasted? What could you remember or skip?" },
  { title: "Complexity", was: "Complexity", hint: "Time and space for your final approach, and why." },
];

const SYSTEM_DESIGN_SECTIONS = [
  { title: "Requirements", hint: "What must it do, and for whom? What matters most: latency, consistency, availability?" },
  { title: "Scale estimates", hint: "Users, requests per second, data per day. Rough numbers are fine." },
  { title: "API", hint: "The main endpoints or calls, with what goes in and what comes out." },
  { title: "Data model", hint: "What you store, how it's keyed, and which kind of database fits." },
  { title: "High-level design", hint: "The main components, and how one request flows through them." },
  { title: "Bottlenecks & trade-offs", hint: "What breaks first at 10x the load? What did you give up, and why?" },
];

const TEMPLATES = { leetcode: LEETCODE_SECTIONS, systemdesign: SYSTEM_DESIGN_SECTIONS };

const sectionNode = (s) => ({ type: "sectionLabel", content: [{ type: "text", text: s.title }] });
const hintLine = (s) => ({ type: "paragraph", attrs: { hint: s.hint } });

/** Template blocks for a subject, or null. */
export function templateFor(subject) {
  const sections = TEMPLATES[subject];
  return sections ? sections.flatMap((s) => [sectionNode(s), hintLine(s)]) : null;
}

/** Notes made with the old template used plain headings; turn them into sections. */
export function upgradeTemplate(content) {
  if (!content?.content) return content;
  let changed = false;
  const blocks = [];
  let lastSection = null;
  for (const node of content.content) {
    const text = (node.content ?? []).map((t) => t.text ?? "").join("");
    const section = node.type === "heading" && node.attrs?.level === 3 && LEETCODE_SECTIONS.find((s) => s.was === text);
    if (section) {
      changed = true;
      blocks.push(sectionNode(section));
      lastSection = section;
      continue;
    }
    // The first line under a converted section gets that section's prompt.
    blocks.push(lastSection && node.type === "paragraph" ? { ...node, attrs: { ...node.attrs, hint: lastSection.hint } } : node);
    lastSection = null;
  }
  return changed ? { ...content, content: blocks } : content;
}

export function hasTemplate(content) {
  return Boolean(content?.content?.some((node) => node.type === "sectionLabel"));
}

const TEMPLATE_TITLES = new Set(Object.values(TEMPLATES).flatMap((sections) => sections.map((s) => s.title)));
const textOf = (node) => (node.content ?? []).map((t) => t.text ?? "").join("");

/** A worksheet nobody has written in yet: only its own section labels and empty lines. */
export function isUntouchedTemplate(content) {
  if (!hasTemplate(content)) return false;
  return content.content.every((node) =>
    node.type === "sectionLabel" ? TEMPLATE_TITLES.has(textOf(node)) : node.type === "paragraph" && !textOf(node).trim()
  );
}

/**
 * Once someone has written in a worksheet, its subject is fixed, so their
 * work never ends up under the wrong template.
 */
export function isSubjectLocked(content) {
  return hasTemplate(content) && !isUntouchedTemplate(content);
}

export const INTERVIEW_MINUTES = [15, 20, 30, 45, 60];
export const newInterview = () => ({ minutes: 30, startedAt: null, elapsedMs: 0 });

function newId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `n-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createNote(fields = {}) {
  const now = Date.now();
  return {
    id: newId(),
    title: "",
    subject: "universal",
    style: "hints",
    instruction: "",
    content: null,
    comments: [],
    interview: null,
    // Set once someone picks a subject on a new note (even Universal), so the
    // "What's this note for?" picker doesn't come back.
    subjectPicked: false,
    createdAt: now,
    updatedAt: now,
    ...fields,
  };
}

// Shown as placeholder text in an empty note, so the page is yours to write on.
export const EMPTY_NOTE_TIPS = [
  "Write your thinking here, the way you'd talk through a problem out loud.",
  "Use “Tell Nudge” for anything it should know, like “exam on Monday.”",
  "Open the menu (top left) or press Ctrl K to switch between notes.",
];

// The tips as earlier versions wrote them into the welcome note.
const OLD_WELCOME_TIPS = [
  "Write your thinking here, the way you'd talk through a problem out loud.",
  "Pick a subject up top. LeetCode drops in an interview template to work through.",
  "Use “Tell Nudge” for anything it should know, like “exam on Monday.”",
  "Open the menu (top left) or press Ctrl K to switch between notes.",
];

export const WELCOME_TITLE = "Welcome to Nudge";

// Earlier versions put these tips in the welcome note as real text. If they're
// untouched, clear the body so the tips show as a placeholder instead.
function hasOldWelcomeBody(note) {
  if (note.comments?.length) return false;
  const lines = (note.content?.content ?? [])
    .map((p) => (p.content ?? []).map((t) => t.text ?? "").join(""))
    .filter((line) => line.trim()); // the editor adds empty trailing lines
  return lines.length === OLD_WELCOME_TIPS.length && lines.every((l, i) => l === OLD_WELCOME_TIPS[i]);
}

export function loadNotes() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const notes = raw ? JSON.parse(raw) : [];
    if (Array.isArray(notes) && notes.length) {
      return notes.map((n) => (hasOldWelcomeBody(n) ? { ...n, content: null } : n));
    }
  } catch {
    // Corrupt or blocked storage: start fresh rather than crash.
  }
  return [createNote({ title: WELCOME_TITLE })];
}

export function saveNotes(notes) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    return true;
  } catch {
    return false;
  }
}

// After guest notes move into an account, so they aren't imported twice.
export function clearLocalNotes() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clear.
  }
}

export function loadActiveId() {
  try {
    return localStorage.getItem(ACTIVE_KEY);
  } catch {
    return null;
  }
}

export function saveActiveId(id) {
  try {
    localStorage.setItem(ACTIVE_KEY, id);
  } catch {
    // Non-essential.
  }
}

export function isEmptyDoc(content) {
  if (!content || !content.content) return true;
  return content.content.every((node) => node.type !== "visual" && (!node.content || node.content.length === 0));
}
