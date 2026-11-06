"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import Sidebar from "./Sidebar";
import NoteEditor from "./NoteEditor";
import { createNote, loadNotes, saveNotes, loadActiveId, saveActiveId } from "@/lib/notes";
import styles from "./Notebook.module.css";

// Rendered client-only (see NotebookClient), so reading storage in the
// initial state is safe.
function initialState() {
  const notes = loadNotes();
  const saved = loadActiveId();
  const activeId = notes.some((n) => n.id === saved) ? saved : notes[0].id;
  return { notes, activeId };
}

export default function Notebook() {
  const [{ notes, activeId }, setState] = useState(initialState);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [saveState, setSaveState] = useState("saved");

  const active = notes.find((n) => n.id === activeId) ?? notes[0];

  // Next.js keeps this page alive (hidden) when you navigate away. Close the
  // sidebar as it hides, so coming back never shows it still open.
  useLayoutEffect(() => () => setSidebarOpen(false), []);

  // Debounced write to storage after any change.
  useEffect(() => {
    const t = setTimeout(() => setSaveState(saveNotes(notes) ? "saved" : "error"), 400);
    return () => clearTimeout(t);
  }, [notes]);

  useEffect(() => {
    saveActiveId(active.id);
  }, [active.id]);

  useEffect(() => {
    function onKey(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSidebarOpen(true);
      } else if (e.key === "Escape") {
        setSidebarOpen(false);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // `patch` is an object, or a function of the current note for updates that
  // land after an async call (so they never overwrite newer edits).
  const updateNote = useCallback((id, patch) => {
    setSaveState("saving");
    setState((s) => ({
      ...s,
      notes: s.notes.map((n) => {
        if (n.id !== id) return n;
        const changes = typeof patch === "function" ? patch(n) : patch;
        return { ...n, ...changes, updatedAt: Date.now() };
      }),
    }));
  }, []);

  function selectNote(id) {
    setState((s) => ({ ...s, activeId: id }));
    setSidebarOpen(false);
  }

  function addNote(title) {
    const note = createNote({ title });
    setSaveState("saving");
    setState((s) => ({ notes: [note, ...s.notes], activeId: note.id }));
    setSidebarOpen(false);
  }

  function deleteNote(id) {
    setSaveState("saving");
    setState((s) => {
      const rest = s.notes.filter((n) => n.id !== id);
      // Never leave the notebook empty.
      const notesLeft = rest.length ? rest : [createNote()];
      const activeId = s.activeId === id ? notesLeft[0].id : s.activeId;
      return { notes: notesLeft, activeId };
    });
  }

  return (
    <div className={styles.shell}>
      <header className={styles.topbar}>
        <button
          className={styles.menuBtn}
          onClick={() => setSidebarOpen(true)}
          aria-label="Open notes menu"
          aria-expanded={sidebarOpen}
        >
          <svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true">
            <path d="M3 5h12M3 9h12M3 13h12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        </button>
        <span className={styles.crumb}>{active.title.trim() || "Untitled"}</span>
      </header>

      <Sidebar
        open={sidebarOpen}
        notes={notes}
        activeId={active.id}
        saveState={saveState}
        onClose={() => setSidebarOpen(false)}
        onSelect={selectNote}
        onCreate={addNote}
        onDelete={deleteNote}
      />

      <main className={styles.page}>
        <NoteEditor key={active.id} note={active} onChange={(patch) => updateNote(active.id, patch)} />
      </main>
    </div>
  );
}
