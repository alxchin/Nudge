// Visuals are plain data (never HTML or code we run), so they're safe to
// save in a note and render anywhere. This trims whatever the model returns
// down to that shape, or null if there's nothing usable.

const str = (v, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
const list = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);

function arrayVisual(v) {
  const steps = list(v.steps, 8)
    .map((s) => {
      const values = list(s?.values, 16).map((x) => str(String(x ?? ""), 12));
      if (!values.length) return null;
      const inRange = (i) => Number.isInteger(i) && i >= 0 && i < values.length;
      return {
        values,
        pointers: list(s.pointers, 4)
          .map((p) => ({ name: str(p?.name, 8), index: p?.index }))
          .filter((p) => p.name && inRange(p.index)),
        highlight: list(s.highlight, 16).filter(inRange),
        note: str(s.note, 160),
      };
    })
    .filter(Boolean);
  return steps.length ? { steps } : null;
}

function diagramVisual(v) {
  const mermaid = str(v.mermaid, 2000);
  return /^(flowchart|graph)\s/i.test(mermaid) ? { mermaid } : null;
}

function plotVisual(v) {
  const series = list(v.series, 4)
    .map((s) => {
      const expr = str(s?.expr, 120);
      const points = list(s?.points, 200)
        .map((p) => ({ x: num(p?.x), y: num(p?.y) }))
        .filter((p) => p.x !== undefined && p.y !== undefined);
      if (!expr && points.length < 2) return null;
      return { name: str(s.name, 40), ...(expr ? { expr } : { points }) };
    })
    .filter(Boolean);
  if (!series.length) return null;
  let xMin = num(v.xMin) ?? -10;
  let xMax = num(v.xMax) ?? 10;
  if (xMax <= xMin) [xMin, xMax] = [-10, 10];
  return { series, xMin, xMax, xLabel: str(v.xLabel, 30), yLabel: str(v.yLabel, 30) };
}

function tableVisual(v) {
  const columns = list(v.columns, 6).map((c) => str(String(c ?? ""), 40));
  const rows = list(v.rows, 8)
    .map((r) => list(r?.cells, 6).map((c) => str(String(c ?? ""), 60)))
    .filter((r) => r.length);
  return columns.length && rows.length ? { columns, rows } : null;
}

const BUILDERS = { array: arrayVisual, diagram: diagramVisual, plot: plotVisual, table: tableVisual };

export function normalizeVisual(v) {
  if (!v || typeof v !== "object" || !BUILDERS[v.kind]) return null;
  const body = BUILDERS[v.kind](v);
  return body ? { kind: v.kind, title: str(v.title, 80), ...body } : null;
}
