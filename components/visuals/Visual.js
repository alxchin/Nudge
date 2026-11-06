"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { compile } from "@/lib/mathExpr";
import styles from "./Visual.module.css";

// ---------- Array walkthrough ----------

function ArrayViz({ steps }) {
  const [i, setI] = useState(0);
  const step = steps[Math.min(i, steps.length - 1)];

  return (
    <div>
      <div className={styles.cells}>
        {step.values.map((v, idx) => {
          const pointers = step.pointers.filter((p) => p.index === idx);
          return (
            <div key={idx} className={styles.cellCol}>
              <div className={`${styles.cell} ${step.highlight.includes(idx) ? styles.cellHot : ""} ${pointers.length ? styles.cellPointed : ""}`}>
                {v}
              </div>
              <div className={styles.index}>{idx}</div>
              {pointers.map((p) => (
                <div key={p.name} className={styles.pointer}>
                  ↑ {p.name}
                </div>
              ))}
            </div>
          );
        })}
      </div>
      {step.note && <p className={styles.note}>{step.note}</p>}
      {steps.length > 1 && (
        <div className={styles.stepper}>
          <button onClick={() => setI((n) => Math.max(0, n - 1))} disabled={i === 0} aria-label="Previous step">‹</button>
          <span>
            Step {i + 1} of {steps.length}
          </span>
          <button onClick={() => setI((n) => Math.min(steps.length - 1, n + 1))} disabled={i === steps.length - 1} aria-label="Next step">›</button>
        </div>
      )}
    </div>
  );
}

// ---------- Mermaid diagram ----------

function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function useThemeKey() {
  const [key, setKey] = useState(0);
  useEffect(() => {
    const bump = () => setKey((k) => k + 1);
    const observer = new MutationObserver(bump);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", bump);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", bump);
    };
  }, []);
  return key;
}

function DiagramViz({ mermaid: source }) {
  const rawId = useId();
  const themeKey = useThemeKey();
  const [result, setResult] = useState({ svg: "", failed: false });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { default: mermaid } = await import("mermaid");
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: "base",
          fontFamily: "var(--font-sans), system-ui, sans-serif",
          themeVariables: {
            background: "transparent",
            primaryColor: cssVar("--surface"),
            primaryBorderColor: cssVar("--ink-2"),
            primaryTextColor: cssVar("--ink"),
            lineColor: cssVar("--ink-2"),
            secondaryColor: cssVar("--chip"),
            tertiaryColor: cssVar("--bg"),
            edgeLabelBackground: cssVar("--bg"),
            fontSize: "14px",
          },
        });
        const id = `m${rawId.replace(/[^a-zA-Z0-9]/g, "")}${themeKey}`;
        const { svg } = await mermaid.render(id, source);
        if (!cancelled) setResult({ svg, failed: false });
      } catch {
        if (!cancelled) setResult({ svg: "", failed: true });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [source, rawId, themeKey]);

  if (result.failed) return <p className={styles.fallback}>Couldn&apos;t draw this diagram.</p>;
  if (!result.svg) return <div className={styles.loading} aria-label="Drawing diagram" />;
  // Mermaid's strict mode sanitizes the SVG it produces.
  return <div className={styles.diagram} dangerouslySetInnerHTML={{ __html: result.svg }} />;
}

// ---------- Plot ----------

const W = 300;
const H = 200;
const PAD = { l: 34, r: 10, t: 10, b: 26 };
const SERIES_COLORS = ["var(--ink)", "var(--accent)", "var(--muted)", "var(--ink-2)"];

function niceStep(range) {
  const raw = range / 5;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  return (norm < 1.5 ? 1 : norm < 3.5 ? 2 : norm < 7.5 ? 5 : 10) * mag;
}

function ticks(min, max) {
  const step = niceStep(max - min);
  const out = [];
  for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) out.push(+v.toFixed(10));
  return out;
}

const fmt = (v) => (Math.abs(v) >= 1000 || (Math.abs(v) < 0.01 && v !== 0) ? v.toExponential(0) : +v.toFixed(2));

function PlotViz({ series, xMin, xMax, xLabel, yLabel }) {
  const plot = useMemo(() => {
    const lines = series.map((s) => {
      if (s.points) return { name: s.name, pts: [...s.points].sort((a, b) => a.x - b.x), discrete: true };
      try {
        const f = compile(s.expr);
        const pts = [];
        for (let k = 0; k <= 200; k++) {
          const x = xMin + ((xMax - xMin) * k) / 200;
          pts.push({ x, y: f(x) });
        }
        return { name: s.name || s.expr, pts };
      } catch {
        return null;
      }
    }).filter(Boolean);

    // Robust y-range: ignore the extreme tails (asymptotes) when scaling.
    const ys = lines.flatMap((l) => l.pts.map((p) => p.y)).filter(Number.isFinite).sort((a, b) => a - b);
    if (!ys.length) return null;
    let yMin = ys[Math.floor(ys.length * 0.02)];
    let yMax = ys[Math.ceil(ys.length * 0.98) - 1];
    if (yMin === yMax) { yMin -= 1; yMax += 1; }
    const pad = (yMax - yMin) * 0.1;
    yMin -= pad;
    yMax += pad;

    const sx = (x) => PAD.l + ((x - xMin) / (xMax - xMin)) * (W - PAD.l - PAD.r);
    const sy = (y) => H - PAD.b - ((y - yMin) / (yMax - yMin)) * (H - PAD.t - PAD.b);

    const paths = lines.map((l) => {
      let d = "";
      let pen = false;
      for (const p of l.pts) {
        const visible = Number.isFinite(p.y) && p.y > yMin - (yMax - yMin) && p.y < yMax + (yMax - yMin);
        if (!visible) { pen = false; continue; }
        d += `${pen ? "L" : "M"}${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`;
        pen = true;
      }
      return { name: l.name, d, dots: l.discrete ? l.pts.filter((p) => Number.isFinite(p.y)).map((p) => [sx(p.x), sy(p.y)]) : [] };
    });

    return { paths, sx, sy, yMin, yMax, xTicks: ticks(xMin, xMax), yTicks: ticks(yMin, yMax) };
  }, [series, xMin, xMax]);

  if (!plot) return <p className={styles.fallback}>Couldn&apos;t plot this.</p>;
  const { paths, sx, sy, yMin, yMax, xTicks, yTicks } = plot;
  const axisY = sy(Math.min(Math.max(0, yMin), yMax));
  const axisX = sx(Math.min(Math.max(0, xMin), xMax));

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className={styles.plot} role="img" aria-label={`Plot of ${paths.map((p) => p.name).join(", ")}`}>
        {xTicks.map((t) => (
          <g key={`x${t}`}>
            <line x1={sx(t)} x2={sx(t)} y1={PAD.t} y2={H - PAD.b} className={styles.grid} />
            <text x={sx(t)} y={H - PAD.b + 14} textAnchor="middle" className={styles.tick}>{fmt(t)}</text>
          </g>
        ))}
        {yTicks.map((t) => (
          <g key={`y${t}`}>
            <line x1={PAD.l} x2={W - PAD.r} y1={sy(t)} y2={sy(t)} className={styles.grid} />
            <text x={PAD.l - 5} y={sy(t) + 3.5} textAnchor="end" className={styles.tick}>{fmt(t)}</text>
          </g>
        ))}
        <line x1={PAD.l} x2={W - PAD.r} y1={axisY} y2={axisY} className={styles.axis} />
        <line x1={axisX} x2={axisX} y1={PAD.t} y2={H - PAD.b} className={styles.axis} />
        {paths.map((p, i) => (
          <g key={i} style={{ color: SERIES_COLORS[i % SERIES_COLORS.length] }}>
            <path d={p.d} className={styles.line} />
            {p.dots.map(([x, y], k) => (
              <circle key={k} cx={x} cy={y} r="2.5" fill="currentColor" />
            ))}
          </g>
        ))}
        {xLabel && <text x={W - PAD.r} y={axisY - 5} textAnchor="end" className={styles.axisLabel}>{xLabel}</text>}
        {yLabel && <text x={axisX + 5} y={PAD.t + 9} className={styles.axisLabel}>{yLabel}</text>}
      </svg>
      {paths.length > 1 && (
        <div className={styles.legend}>
          {paths.map((p, i) => (
            <span key={i}>
              <i style={{ background: SERIES_COLORS[i % SERIES_COLORS.length] }} />
              {p.name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------- Table ----------

function TableViz({ columns, rows }) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>{columns.map((c, i) => <th key={i}>{c}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>{columns.map((_, j) => <td key={j}>{r[j] ?? ""}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const VIEWS = { array: ArrayViz, diagram: DiagramViz, plot: PlotViz, table: TableViz };

export default function Visual({ data, size = "compact" }) {
  const View = data && VIEWS[data.kind];
  if (!View) return null;
  return (
    <figure className={`${styles.visual} ${styles[size]}`}>
      {data.title && <figcaption className={styles.title}>{data.title}</figcaption>}
      <View {...data} />
    </figure>
  );
}
