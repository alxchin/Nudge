"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { findBlock } from "./extensions";
import RichText from "@/components/visuals/RichText";
import Visual from "@/components/visuals/Visual";
import styles from "./CommentRail.module.css";

const NARROW = "(max-width: 1100px)";
const GAP = 14;

export default function CommentRail({
  editor,
  comments,
  pending,
  busyIds,
  activeId,
  onActivate,
  onReply,
  onHint,
  onVisualize,
  onAnswer,
  onResolve,
  onAddVisual,
}) {
  const railRef = useRef(null);
  const cardRefs = useRef(new Map());
  const pendingRefs = useRef(new Map());
  const [replyingId, setReplyingId] = useState(null);
  const [draft, setDraft] = useState("");

  // Line every card up with its underlined words, pushing cards down when
  // they'd overlap. Done imperatively so typing never re-renders the rail.
  const layout = useCallback(() => {
    const rail = railRef.current;
    if (!rail || !editor || editor.isDestroyed) return;
    const root = editor.view.dom;
    const base = rail.getBoundingClientRect().top;
    const items = [];

    root.querySelectorAll(".nudge-mark").forEach((el) => {
      el.classList.toggle("is-active", el.dataset.nudge === activeId);
    });

    for (const c of comments) {
      const card = cardRefs.current.get(c.id);
      if (!card) continue;
      const anchor = root.querySelector(`[data-nudge="${CSS.escape(c.id)}"]`);
      card.toggleAttribute("data-orphan", !anchor);
      if (anchor) items.push({ el: card, top: anchor.getBoundingClientRect().top - base });
    }

    for (const p of pending) {
      const dot = pendingRefs.current.get(p.key);
      if (!dot) continue;
      const pos = findBlock(editor.state.doc, p.text, p.pos);
      const dom = pos === null ? null : editor.view.nodeDOM(pos);
      dot.toggleAttribute("data-orphan", !dom);
      if (dom) items.push({ el: dot, top: dom.getBoundingClientRect().top - base });
    }

    if (window.matchMedia(NARROW).matches) {
      items.forEach((it) => (it.el.style.transform = ""));
      return;
    }

    items.sort((a, b) => a.top - b.top);
    let bottom = -Infinity;
    for (const it of items) {
      const top = Math.max(it.top, bottom + GAP);
      it.el.style.transform = `translateY(${top}px)`;
      bottom = top + it.el.offsetHeight;
    }
  }, [editor, comments, pending, activeId]);

  useLayoutEffect(() => {
    layout();
  });

  useEffect(() => {
    if (!editor) return;
    editor.on("update", layout);
    const observer = new ResizeObserver(layout);
    observer.observe(editor.view.dom);
    if (railRef.current) observer.observe(railRef.current);
    window.addEventListener("resize", layout);
    document.fonts?.ready.then(layout);
    return () => {
      editor.off("update", layout);
      observer.disconnect();
      window.removeEventListener("resize", layout);
    };
  }, [editor, layout]);

  function sendReply(e, id) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    onReply(id, text);
    setDraft("");
    setReplyingId(null);
  }

  const setCardRef = (id) => (el) => {
    if (el) cardRefs.current.set(id, el);
    else cardRefs.current.delete(id);
  };

  const setPendingRef = (key) => (el) => {
    if (el) pendingRefs.current.set(key, el);
    else pendingRefs.current.delete(key);
  };

  return (
    <aside className={styles.rail} ref={railRef} aria-label="Nudge comments">
      {pending.map((p) => (
        <div key={p.key} ref={setPendingRef(p.key)} className={styles.pending} role="status">
          <span className={styles.pulse} aria-hidden="true" />
          <span className={styles.pendingLabel}>Nudge is reading…</span>
        </div>
      ))}

      {comments.map((c) => {
        const active = c.id === activeId;
        const busy = busyIds.has(c.id);
        return (
          <div
            key={c.id}
            ref={setCardRef(c.id)}
            className={`${styles.card} ${active ? styles.active : ""}`}
            onClick={() => onActivate(c.id)}
          >
            <button
              className={styles.close}
              onClick={(e) => {
                e.stopPropagation();
                onActivate(null);
              }}
              aria-label="Close comment"
            >
              ×
            </button>

            {c.label && <span className={styles.label}>{c.label}</span>}

            {c.thread.map((m, i) =>
              m.role === "user" ? (
                <p key={i} className={styles.user}>
                  <span className={styles.you}>You</span>
                  {m.text}
                </p>
              ) : (
                <div key={i} className={styles.nudge}>
                  {i === 0 && <span className={styles.dot} aria-hidden="true" />}
                  {m.text && <RichText text={m.text} />}
                  {m.visual && (
                    <>
                      <Visual data={m.visual} />
                      <button
                        className={styles.addVisual}
                        onClick={(e) => {
                          e.stopPropagation();
                          onAddVisual(c.id, m.visual);
                        }}
                      >
                        + Add to note
                      </button>
                    </>
                  )}
                </div>
              )
            )}

            {busy && (
              <p className={styles.thinking} role="status">
                <span className={styles.pulse} aria-hidden="true" /> thinking…
              </p>
            )}

            {replyingId === c.id ? (
              <form className={styles.replyForm} onSubmit={(e) => sendReply(e, c.id)}>
                <input
                  autoFocus
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => e.key === "Escape" && setReplyingId(null)}
                  placeholder="Reply…"
                  maxLength={600}
                  aria-label="Reply to Nudge"
                />
              </form>
            ) : (
              <div className={styles.actions}>
                <button disabled={busy} onClick={(e) => { e.stopPropagation(); onActivate(c.id); setDraft(""); setReplyingId(c.id); }}>
                  Reply
                </button>
                <button disabled={busy} onClick={(e) => { e.stopPropagation(); onHint(c.id); }}>
                  Bigger hint
                </button>
                <button disabled={busy} onClick={(e) => { e.stopPropagation(); onVisualize(c.id); }}>
                  Visualize
                </button>
                <button disabled={busy} onClick={(e) => { e.stopPropagation(); onAnswer(c.id); }}>
                  Show answer
                </button>
                <button
                  className={styles.resolve}
                  onClick={(e) => { e.stopPropagation(); onResolve(c.id); }}
                  aria-label="Resolve comment"
                  title="Resolve"
                >
                  <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
                    <path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
            )}
          </div>
        );
      })}
    </aside>
  );
}
