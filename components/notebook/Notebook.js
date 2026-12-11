"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Sidebar from "./Sidebar";
import NoteEditor from "./NoteEditor";
import InterviewTimer from "./InterviewTimer";
import { createNote, loadActiveId, saveActiveId } from "@/lib/notes";
import styles from "./Notebook.module.css";

export default function Notebook({ initialNotes, store, account }) {
  const [{ notes, activeId }, setState] = useState(() => {
    const saved = loadActiveId();
    const activeId = initialNotes.some((n) => n.id === saved) ? saved : initialNotes[0].id;
    return { notes: initialNotes, activeId };
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  // Google sign-in that didn't complete comes back as /write?signin=failed.
  const [signInFailed, setSignInFailed] = useState(() => new URLSearchParams(window.location.search).get("signin") === "failed");
  useEffect(() => {
    if (signInFailed) window.history.replaceState(null, "", window.location.pathname);
  }, [signInFailed]);
  const [saveState, setSaveState] = useState("saved");

  const active = notes.find((n) => n.id === activeId) ?? notes[0];
  const aiAllowed = !account.enabled || Boolean(account.user);

  // Next.js keeps this page alive (hidden) when you navigate away. Close the
  // sidebar as it hides, so coming back never shows it still open.
  useLayoutEffect(() => () => setSidebarOpen(false), []);

  // ---------- Saving ----------
  // Each save sends only what changed since the last successful save. Saves
  // run one at a time so they can't land out of order.
  const lastSaved = useRef(null);
  const latestNotes = useRef(notes);
  const queue = useRef(Promise.resolve());

  const flush = useCallback(() => {
    queue.current = queue.current.then(async () => {
      const current = latestNotes.current;
      const saved = lastSaved.current ?? new Map();
      const changed = current.filter((n) => saved.get(n.id) !== n);
      const ids = new Set(current.map((n) => n.id));
      const removed = [...saved.keys()].filter((id) => !ids.has(id));
      if (!changed.length && !removed.length) {
        setSaveState("saved");
        return;
      }
      const ok = await store.save(current, { changed, removed });
      if (ok) lastSaved.current = new Map(current.map((n) => [n.id, n]));
      setSaveState(ok ? "saved" : "error");
    });
  }, [store]);

  useEffect(() => {
    lastSaved.current = new Map(initialNotes.map((n) => [n.id, n]));
  }, [initialNotes]);

  useEffect(() => {
    latestNotes.current = notes;
    const t = setTimeout(flush, store.kind === "cloud" ? 700 : 300);
    return () => clearTimeout(t);
  }, [notes, flush, store]);

  // Don't lose the last few keystrokes when the tab is closed or hidden.
  useEffect(() => {
    const onHide = () => document.visibilityState === "hidden" && flush();
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [flush]);

  useEffect(() => {
    saveActiveId(active.id);
  }, [active.id]);

  // The tab shows the open note, e.g. "Two Sum · Nudge".
  const tabTitle = active.title.trim();
  useEffect(() => {
    document.title = tabTitle ? `${tabTitle} | Nudge` : "Nudge | A notebook that nudges you there";
  }, [tabTitle]);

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
        {active.interview && (
          <div className={styles.timer}>
            <InterviewTimer
              key={active.id}
              timer={active.interview}
              onChange={(interview) => updateNote(active.id, { interview })}
            />
          </div>
        )}
      </header>

      <Sidebar
        open={sidebarOpen}
        notes={notes}
        activeId={active.id}
        saveState={saveState}
        account={account}
        onClose={() => setSidebarOpen(false)}
        onSelect={selectNote}
        onCreate={addNote}
        onDelete={deleteNote}
      />

      <main className={styles.page}>
        <NoteEditor
          key={active.id}
          note={active}
          onChange={(patch) => updateNote(active.id, patch)}
          aiAllowed={aiAllowed}
          onSignIn={account.signIn}
          signInFailed={signInFailed && !account.user}
          onNoticeShown={() => setSignInFailed(false)}
        />
      </main>
    </div>
  );
}
