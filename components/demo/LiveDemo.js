"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { SCENARIOS } from "./scenarios";
import Diagram from "./Diagram";
import styles from "./LiveDemo.module.css";

const PHASES = ["typing", "thinking", "underline", "comment", "diagram", "done"];
const HOLD_MS = 7000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Slightly irregular keystrokes read as a person typing, not a ticker.
function keystrokeDelay(char) {
  if (char === " ") return 70 + Math.random() * 60;
  if (",.?".includes(char)) return 160 + Math.random() * 120;
  return 30 + Math.random() * 55;
}

function finishedState(scenario) {
  return {
    typed: scenario.lines.slice(),
    phase: "done",
    words: scenario.comment.split(" ").length,
  };
}

export default function LiveDemo() {
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState(["", ""]);
  const [phase, setPhase] = useState("typing");
  const [words, setWords] = useState(0);
  const [commentTop, setCommentTop] = useState(0);
  const [replay, setReplay] = useState(0);

  const autoplayRef = useRef(true);
  const docRef = useRef(null);
  const markLineRef = useRef(null);

  const scenario = SCENARIOS[index];
  const reached = (p) => PHASES.indexOf(phase) >= PHASES.indexOf(p);

  useEffect(() => {
    // Each run owns this flag; switching tabs cancels the old timeline.
    let cancelled = false;
    const alive = () => !cancelled;

    (async () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const end = finishedState(scenario);
        setTyped(end.typed);
        setWords(end.words);
        setPhase(end.phase);
        return;
      }

      setTyped(scenario.lines.map(() => ""));
      setWords(0);
      setPhase("typing");
      await sleep(700);

      for (let li = 0; li < scenario.lines.length; li++) {
        const line = scenario.lines[li];
        for (let ci = 1; ci <= line.length; ci++) {
          if (!alive()) return;
          setTyped((prev) => prev.map((t, i) => (i === li ? line.slice(0, ci) : t)));
          await sleep(keystrokeDelay(line[ci - 1]));
        }
        // The "Enter" press — this is when the real notebook reads the line.
        await sleep(450);
      }

      if (!alive()) return;
      setPhase("thinking");
      await sleep(1200);

      if (!alive()) return;
      setPhase("underline");
      await sleep(900);

      if (!alive()) return;
      setPhase("comment");
      const total = scenario.comment.split(" ").length;
      for (let w = 1; w <= total; w++) {
        if (!alive()) return;
        setWords(w);
        await sleep(55 + Math.random() * 40);
      }

      await sleep(500);
      if (!alive()) return;
      setPhase("diagram");
      await sleep(3600);

      if (!alive()) return;
      setPhase("done");
      await sleep(HOLD_MS);

      if (alive() && autoplayRef.current) {
        setIndex((i) => (i + 1) % SCENARIOS.length);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [scenario, replay]);

  // Keep the margin comment level with the line it's about, like a doc comment.
  const placeComment = useCallback(() => {
    if (!docRef.current || !markLineRef.current) return;
    const doc = docRef.current.getBoundingClientRect();
    const line = markLineRef.current.getBoundingClientRect();
    setCommentTop(line.top - doc.top);
  }, []);

  useLayoutEffect(() => {
    placeComment();
  }, [placeComment, phase, index]);

  useEffect(() => {
    window.addEventListener("resize", placeComment);
    return () => window.removeEventListener("resize", placeComment);
  }, [placeComment]);

  function choose(i) {
    autoplayRef.current = false;
    if (i === index) setReplay((r) => r + 1);
    else setIndex(i);
  }

  const activeLine = typed.findIndex((t, i) => t.length < scenario.lines[i].length);
  const commentText = scenario.comment.split(" ").slice(0, words).join(" ");

  function renderLine(text, i) {
    const isMark = i === scenario.mark.line && reached("underline");
    if (!isMark) return text;
    const start = text.indexOf(scenario.mark.text);
    if (start === -1) return text;
    const end = start + scenario.mark.text.length;
    return (
      <>
        {text.slice(0, start)}
        <span className={`${styles.mark} ${reached("comment") ? styles.markLit : ""}`}>
          {text.slice(start, end)}
        </span>
        {text.slice(end)}
      </>
    );
  }

  return (
    <div className={styles.demo}>
      <div className={styles.tabs} role="tablist" aria-label="Example sessions">
        {SCENARIOS.map((s, i) => (
          <button
            key={s.id}
            role="tab"
            aria-selected={i === index}
            className={`${styles.tab} ${i === index ? styles.tabActive : ""}`}
            onClick={() => choose(i)}
          >
            {s.tab}
          </button>
        ))}
      </div>

      <div className={styles.page} ref={docRef}>
        <div className={styles.doc}>
          <div className={styles.toolbar}>
            <span className={styles.brand}>
              <span className={styles.brandDot} aria-hidden="true" />
              Nudge
            </span>
            <span className={styles.mode}>
              <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
                <path
                  d="M8 1.8a4.2 4.2 0 0 0-2.6 7.5c.5.4.8 1 .8 1.6v.6h3.6v-.6c0-.6.3-1.2.8-1.6A4.2 4.2 0 0 0 8 1.8Z"
                  fill="var(--accent)"
                />
                <path d="M6.4 13.2h3.2M6.9 14.7h2.2" stroke="var(--muted)" strokeWidth="1.1" strokeLinecap="round" />
              </svg>
              Hints only
              <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
                <path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
              </svg>
            </span>
          </div>

          <div className={styles.instruction}>
            <span className={styles.instructionLabel}>
              <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
                <path
                  d="M3 13l.6-2.6L10.8 3.2a1.4 1.4 0 0 1 2 2L5.6 12.4 3 13Z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.1"
                  strokeLinejoin="round"
                />
              </svg>
              Tell Nudge
            </span>
            <span className={styles.instructionText}>{scenario.instruction}</span>
          </div>

          <h2 className={styles.title}>{scenario.title}</h2>

          <div className={styles.lines} aria-live="off">
            {scenario.lines.map((line, i) => {
              const text = typed[i] ?? "";
              const started = text.length > 0 || i === activeLine || i === 0;
              if (!started) return null;
              const isMarkLine = i === scenario.mark.line;
              return (
                <p key={i} className={styles.line} ref={isMarkLine ? markLineRef : undefined}>
                  {renderLine(text, i)}
                  {phase === "typing" && i === activeLine && <span className={styles.caret} />}
                  {isMarkLine && reached("thinking") && (
                    <span
                      className={`${styles.thinking} ${phase === "thinking" ? styles.pulsing : ""}`}
                      aria-hidden="true"
                    />
                  )}
                </p>
              );
            })}
          </div>
        </div>

        <aside
          className={`${styles.margin} ${reached("comment") ? styles.marginOn : ""}`}
          style={{ "--top": `${commentTop}px` }}
          aria-live="polite"
        >
          {reached("comment") && (
            <p className={styles.comment}>
              <span className={styles.commentDot} aria-hidden="true" />
              {commentText}
            </p>
          )}
        </aside>

        <div className={styles.diagramSlot}>
          {reached("diagram") && <Diagram key={`${scenario.id}-${replay}`} kind={scenario.diagram} play />}
        </div>
      </div>
    </div>
  );
}
