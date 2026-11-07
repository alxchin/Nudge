"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import styles from "./Dropdown.module.css";

// `locked` (a reason string) shows the current value as a fixed label instead.
export default function Dropdown({ icon, value, options, onChange, label, locked }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const current = options.find((o) => o.id === value) ?? options[0];

  // Close when the page is hidden by a navigation (see Notebook).
  useLayoutEffect(() => () => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    function onPointer(e) {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    }
    function onKey(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (locked) {
    return (
      <span className={`${styles.trigger} ${styles.locked}`} title={locked} aria-label={`${label}: ${current.label}. ${locked}`}>
        {icon}
        {current.label}
        <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
          <rect x="2.5" y="5.2" width="7" height="5" rx="1" fill="none" stroke="currentColor" strokeWidth="1.1" />
          <path d="M4 5.2V4a2 2 0 0 1 4 0v1.2" fill="none" stroke="currentColor" strokeWidth="1.1" />
        </svg>
      </span>
    );
  }

  return (
    <div className={styles.root} ref={rootRef}>
      <button
        type="button"
        className={styles.trigger}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${current.label}`}
        onClick={() => setOpen((o) => !o)}
      >
        {icon}
        {current.label}
        <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
          <path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      </button>

      {open && (
        <ul className={styles.menu} role="listbox" aria-label={label}>
          {options.map((o) => (
            <li key={o.id}>
              <button
                type="button"
                role="option"
                aria-selected={o.id === value}
                className={`${styles.item} ${o.id === value ? styles.selected : ""}`}
                onClick={() => {
                  onChange(o.id);
                  setOpen(false);
                }}
              >
                <span className={styles.itemLabel}>{o.label}</span>
                {o.hint && <span className={styles.itemHint}>{o.hint}</span>}
                {o.id === value && (
                  <svg className={styles.check} viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
                    <path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
