// Notes live in this browser for now (localStorage). Swapping this module
// for a Supabase-backed one later shouldn't touch the UI.

const STORAGE_KEY = "nudge-notes-v1";
const ACTIVE_KEY = "nudge-active-note";

export const SUBJECTS = [
  { id: "universal", label: "Universal" },
  { id: "leetcode", label: "LeetCode" },
  { id: "math", label: "Math" },
  { id: "physics", label: "Physics" },
  { id: "chemistry", label: "Chemistry" },
  { id: "biology", label: "Biology" },
  { id: "english", label: "English" },
];

export const STYLES = [
  { id: "hints", label: "Hints only", hint: "Nudges you along. Never hands over the answer." },
  { id: "quiz", label: "Quiz me", hint: "Asks you questions to check you really get it." },
  { id: "pushback", label: "Push back", hint: "Challenges every claim until it holds up." },
];

// Interview-style scaffold so a LeetCode note reads like a real attempt.
const LEETCODE_SECTIONS = [
  "Understand the problem",
  "Edge cases & questions",
  "Brute force",
  "Optimized approach",
  "Complexity",
];

export function templateFor(subject) {
  if (subject !== "leetcode") return null;
  return LEETCODE_SECTIONS.flatMap((title) => [
    { type: "heading", attrs: { level: 3 }, content: [{ type: "text", text: title }] },
    { type: "paragraph" },
  ]);
}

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
    createdAt: now,
    updatedAt: now,
    ...fields,
  };
}

// Shown as placeholder text in an empty note, so the page is yours to write on.
export const EMPTY_NOTE_TIPS = [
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
  return lines.length === EMPTY_NOTE_TIPS.length && lines.every((l, i) => l === EMPTY_NOTE_TIPS[i]);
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
