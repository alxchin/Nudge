"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import styles from "./Sidebar.module.css";

function plainText(content) {
  if (!content) return "";
  if (content.text) return content.text;
  return (content.content ?? []).map(plainText).join(" ");
}

const SAVE_LABEL = {
  saved: "All notes saved",
  saving: "Saving…",
  error: "Couldn't save. Storage is full or blocked.",
};

export default function Sidebar({ open, notes, activeId, saveState, onClose, onSelect, onCreate, onDelete }) {
  const [query, setQuery] = useState("");
  const [confirmId, setConfirmId] = useState(null);
  const searchRef = useRef(null);
  const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

  useEffect(() => {
    if (open) searchRef.current?.focus();
  }, [open]);

  const sorted = useMemo(() => [...notes].sort((a, b) => b.updatedAt - a.updatedAt), [notes]);

  const q = query.trim().toLowerCase();
  const visible = q
    ? sorted.filter((n) => n.title.toLowerCase().includes(q) || plainText(n.content).toLowerCase().includes(q))
    : sorted;
  const exactMatch = q && sorted.some((n) => n.title.trim().toLowerCase() === q);

  function submitSearch(e) {
    e.preventDefault();
    if (!q) return;
    if (visible.length && exactMatch) onSelect(visible[0].id);
    else onCreate(query.trim());
    setQuery("");
  }

  return (
    <>
      <div className={`${styles.backdrop} ${open ? styles.backdropOn : ""}`} onClick={onClose} aria-hidden="true" />

      <aside className={`${styles.panel} ${open ? styles.panelOn : ""}`} aria-label="Notes" aria-hidden={!open} inert={!open}>
        <div className={styles.top}>
          <button className={styles.iconBtn} onClick={onClose} aria-label="Close menu">
            <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
          <Link href="/" className={styles.brand} onClick={onClose}>nudge.</Link>
        </div>

        <form className={styles.search} onSubmit={submitSearch}>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
            <path d="M10.5 10.5 14 14" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
          <input
            ref={searchRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find or start a note"
            aria-label="Find or start a note"
          />
          <kbd>{isMac ? "⌘K" : "Ctrl K"}</kbd>
        </form>

        <button className={styles.row} onClick={() => onCreate("")}>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          New note
        </button>

        <div className={styles.listLabel}>Notes</div>
        <ul className={styles.list}>
          {q && !exactMatch && (
            <li>
              <button className={`${styles.row} ${styles.startRow}`} onClick={submitSearch}>
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                  <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
                <span className={styles.noteTitle}>Start “{query.trim()}”</span>
              </button>
            </li>
          )}

          {visible.map((n) => (
            <li key={n.id} className={styles.noteItem}>
              {confirmId === n.id ? (
                <div className={`${styles.row} ${styles.confirm}`}>
                  <span className={styles.noteTitle}>Delete this note?</span>
                  <button className={styles.confirmYes} onClick={() => { onDelete(n.id); setConfirmId(null); }}>Delete</button>
                  <button className={styles.confirmNo} onClick={() => setConfirmId(null)}>Cancel</button>
                </div>
              ) : (
                <>
                  <button
                    className={`${styles.row} ${n.id === activeId ? styles.active : ""}`}
                    onClick={() => onSelect(n.id)}
                    aria-current={n.id === activeId ? "page" : undefined}
                  >
                    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                      <path d="M4 2.5h5l3 3v8H4z" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                      <path d="M6 8h4M6 10.5h4" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
                    </svg>
                    <span className={styles.noteTitle}>{n.title.trim() || "Untitled"}</span>
                  </button>
                  <button className={styles.deleteBtn} onClick={() => setConfirmId(n.id)} aria-label={`Delete ${n.title || "Untitled"}`}>
                    <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
                      <path d="M3.5 4.5h9M6.5 4.5V3h3v1.5M5 4.5l.6 8.5h4.8l.6-8.5" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </>
              )}
            </li>
          ))}

          {q && visible.length === 0 && <li className={styles.empty}>No notes match.</li>}
        </ul>

        <div className={styles.footer}>
          {/* Opens the profile once sign-in exists; for now it just closes the menu. */}
          <button className={styles.account} onClick={onClose}>
            <span>Not signed in</span>
            <span className={saveState === "error" ? styles.saveError : styles.saveOk}>{SAVE_LABEL[saveState]}</span>
          </button>
          <div className={styles.footerRow}>
            <span>Theme</span>
            <ThemeToggle />
          </div>
          <Link href="/" className={styles.footerLink} onClick={onClose}>Back to home</Link>
        </div>
      </aside>
    </>
  );
}
