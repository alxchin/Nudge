"use client";

import { useEffect, useState } from "react";
import { INTERVIEW_MINUTES } from "@/lib/notes";
import styles from "./InterviewTimer.module.css";

// Time box for interview mode. State lives on the note as
// { minutes, startedAt, elapsedMs }: it's computed from timestamps, so it
// stays right across refreshes, closed tabs and other devices.

function elapsedOf(t, now) {
  return t.elapsedMs + (t.startedAt ? Math.max(0, now - t.startedAt) : 0);
}

function clock(ms) {
  const total = Math.floor(Math.abs(ms) / 1000);
  const m = Math.floor(total / 60);
  const s = String(total % 60).padStart(2, "0");
  return `${m}:${s}`;
}

export default function InterviewTimer({ timer, onChange }) {
  const [now, setNow] = useState(() => Date.now());
  const running = Boolean(timer.startedAt);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [running]);

  const elapsed = elapsedOf(timer, now);
  const left = timer.minutes * 60000 - elapsed;
  const idle = !running && timer.elapsedMs === 0;
  const over = left <= 0;
  const urgent = !over && left <= 2 * 60000;

  const start = () => onChange({ ...timer, startedAt: Date.now() });
  const pause = () => onChange({ ...timer, startedAt: null, elapsedMs: elapsedOf(timer, Date.now()) });
  const reset = () => onChange({ ...timer, startedAt: null, elapsedMs: 0 });

  return (
    <div className={`${styles.box} ${over ? styles.over : urgent ? styles.urgent : ""}`} role="timer" aria-label="Interview timer">
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" className={running ? styles.ticking : ""}>
        <circle cx="8" cy="9" r="5.2" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <path d="M8 6.2V9l1.8 1.2M6.5 1.8h3M8 1.8v1.9" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      </svg>

      {idle ? (
        <label className={styles.duration}>
          <span className={styles.srOnly}>Time limit</span>
          <select value={timer.minutes} onChange={(e) => onChange({ ...timer, minutes: Number(e.target.value) })}>
            {INTERVIEW_MINUTES.map((m) => (
              <option key={m} value={m}>
                {m} min
              </option>
            ))}
          </select>
        </label>
      ) : (
        <span className={styles.time} aria-live="off">
          {over ? `Time's up · +${clock(left)}` : clock(left)}
        </span>
      )}

      {idle && (
        <button className={styles.primary} onClick={start}>
          Start
        </button>
      )}
      {!idle && (
        <button className={styles.action} onClick={running ? pause : start}>
          {running ? "Pause" : "Resume"}
        </button>
      )}
      {!idle && (
        <button className={styles.action} onClick={reset} aria-label="Reset timer" title="Reset">
          Reset
        </button>
      )}
    </div>
  );
}
