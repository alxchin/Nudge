// Where notes are kept. Guests: this browser only. Signed in: the account's
// rows in Supabase. Both expose the same shape so the notebook doesn't care.

import { loadNotes, saveNotes, createNote, isEmptyDoc, clearLocalNotes, WELCOME_TITLE } from "./notes";

export function localStore() {
  return {
    kind: "local",
    async load() {
      return loadNotes();
    },
    // localStorage is cheap, so just write everything.
    async save(notes) {
      return saveNotes(notes);
    },
  };
}

const toRow = (n, userId) => ({
  user_id: userId,
  id: n.id,
  title: n.title,
  subject: n.subject,
  style: n.style,
  instruction: n.instruction,
  content: n.content,
  comments: n.comments ?? [],
  meta: { interview: n.interview ?? null, subjectPicked: Boolean(n.subjectPicked) },
  created_at: n.createdAt,
  updated_at: n.updatedAt,
});

const fromRow = (r) => ({
  id: r.id,
  title: r.title,
  subject: r.subject,
  style: r.style,
  instruction: r.instruction,
  content: r.content,
  comments: r.comments ?? [],
  interview: r.meta?.interview ?? null,
  subjectPicked: Boolean(r.meta?.subjectPicked),
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

// A note worth keeping when moving a guest's notes into their account.
function hasWork(n) {
  const title = n.title.trim();
  return !isEmptyDoc(n.content) || n.comments?.length > 0 || (title && title !== WELCOME_TITLE);
}

export function cloudStore(supabase, userId) {
  // Databases set up before the `meta` column existed: keep saving without it
  // (interview timers just won't sync) until schema.sql is re-run.
  let hasMeta = true;

  async function upsert(notes) {
    if (!notes.length) return true;
    const rows = notes.map((n) => {
      const row = toRow(n, userId);
      if (!hasMeta) delete row.meta;
      return row;
    });
    const { error } = await supabase.from("notes").upsert(rows, { onConflict: "user_id,id" });
    if (error && hasMeta && /meta/.test(error.message)) {
      console.warn("[notes] the notes table has no `meta` column yet; re-run supabase/schema.sql.");
      hasMeta = false;
      return upsert(notes);
    }
    if (error) console.error("[notes] save failed:", error.message);
    return !error;
  }

  return {
    kind: "cloud",

    async load() {
      const { data, error } = await supabase.from("notes").select("*").order("updated_at", { ascending: false });
      if (error) throw new Error(error.message);
      let notes = data.map(fromRow);

      // First sign-in on this device: move the guest notes into the account.
      const guestNotes = loadNotes().filter(hasWork);
      if (guestNotes.length && (await upsert(guestNotes))) {
        clearLocalNotes();
        const known = new Set(notes.map((n) => n.id));
        notes = [...guestNotes.filter((n) => !known.has(n.id)), ...notes];
      }

      if (!notes.length) {
        const welcome = createNote({ title: WELCOME_TITLE });
        await upsert([welcome]);
        notes = [welcome];
      }
      return notes;
    },

    // Only send notes that changed, and delete the ones that are gone.
    async save(notes, { changed, removed }) {
      const ok = await upsert(changed);
      if (!removed.length) return ok;
      const { error } = await supabase.from("notes").delete().in("id", removed);
      if (error) console.error("[notes] delete failed:", error.message);
      return ok && !error;
    },
  };
}
