import { type Point2D, stepSpring } from "./motion.ts";
import { svgEl, setAttrs } from "./svg.ts";
import type { DiagramFrame, PlotEntity } from "./entities.ts";

export type PlotPoint = [number, number];

export interface PlotBox {
  x: number;
  y: number;
  w: number;
  h: number;
  xDomain: [number, number];
  yDomain: [number, number];
}

function norm(v: number, [lo, hi]: [number, number]): number {
  if (hi === lo) return 0.5;
  const t = (v - lo) / (hi - lo);
  return Number.isFinite(t) ? Math.min(1, Math.max(0, t)) : 0;
}

/** Maps a data point into the box (y grows upward), clamped to the box. */
export function plotMapToBox(p: PlotPoint, box: PlotBox): Point2D {
  return {
    x: box.x + norm(p[0], box.xDomain) * box.w,
    y: box.y + (1 - norm(p[1], box.yDomain)) * box.h,
  };
}

/** Resamples to n points with evenly spaced x and linearly interpolated y. */
export function resamplePlotSeries(points: PlotPoint[], n: number): PlotPoint[] {
  const pts = points.filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
  if (pts.length === 0 || n <= 0) return [];
  if (pts.length === 1) return Array.from({ length: n }, () => [pts[0]![0], pts[0]![1]] as PlotPoint);
  const x0 = pts[0]![0];
  const x1 = pts[pts.length - 1]![0];
  const out: PlotPoint[] = [];
  let seg = 0;
  for (let i = 0; i < n; i++) {
    const x = n === 1 ? x0 : x0 + ((x1 - x0) * i) / (n - 1);
    while (seg < pts.length - 2 && x > pts[seg + 1]![0]) seg++;
    const [ax, ay] = pts[seg]!;
    const [bx, by] = pts[seg + 1]!;
    const t = bx === ax ? 0 : Math.min(1, Math.max(0, (x - ax) / (bx - ax)));
    out.push([x, ay + (by - ay) * t]);
  }
  return out;
}

/** First point with the highest y, or null when empty. */
export function findPlotPeak(points: PlotPoint[]): PlotPoint | null {
  let peak: PlotPoint | null = null;
  for (const p of points) {
    if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue;
    if (!peak || p[1] > peak[1]) peak = p;
  }
  return peak;
}

export function buildPlotPath(pts: Point2D[]): string {
  return pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(" ");
}

const PLOT_SAMPLES = 48;
const DRAW_SECONDS = 0.9;

interface PlotLabel {
  text: string;
  x: number;
  y: number;
  anchor: "start" | "middle" | "end";
  fill: string;
}

export function paintPlots(frame: DiagramFrame, plots: Map<string, PlotEntity>): void {
  const { safeDt, pal, isFocused, isRevealed, resolveAccent } = frame;
  const tp = pal.tactile;
  for (const ent of plots.values()) {
    const { spec } = ent;
    const revealed = spec.visible !== false && isRevealed(ent.id, spec.group);
    const focused = isFocused(ent.id, spec.group);
    ent.x = stepSpring(ent.x, spec.x, safeDt, 210);
    ent.y = stepSpring(ent.y, spec.y, safeDt, 210);
    ent.opacity = stepSpring(ent.opacity, revealed ? (focused ? 1 : 0.34) : 0, safeDt, 200);
    const op = Math.max(0, Math.min(1, ent.opacity.value));
    const ox = ent.x.value;
    const oy = ent.y.value;
    const { w, h } = spec;
    const box: PlotBox = { x: 0, y: 0, w, h, xDomain: spec.xDomain, yDomain: spec.yDomain };

    ent.anchors.clear();
    ent.anchors.set(ent.id, { x: ox + w * 0.5, y: oy + h * 0.5 });
    ent.anchors.set(`${ent.id}_top`, { x: ox + w * 0.5, y: oy - 42 });
    ent.anchors.set(`${ent.id}_bottom`, { x: ox + w * 0.5, y: oy + h + 46 });

    // Axes, tick marks and their labels (authored case preserved)
    const xTicks = spec.xTicks ?? [];
    const yTicks = spec.yTicks ?? [];
    let d = `M 0 0 V ${h} H ${w}`;
    const labels: PlotLabel[] = [];
    if (spec.eyebrow) labels.push({ text: spec.eyebrow, x: 0, y: -30, anchor: "start", fill: tp.eyebrowInk });
    if (spec.yLabel) labels.push({ text: spec.yLabel, x: 0, y: -12, anchor: "start", fill: tp.tickInk });
    if (spec.xLabel) labels.push({ text: spec.xLabel, x: w, y: h + 34, anchor: "end", fill: tp.tickInk });
    for (const v of xTicks) {
      const px = plotMapToBox([v, spec.yDomain[0]], box).x;
      d += ` M ${px.toFixed(2)} ${h} v 4`;
      labels.push({ text: String(v), x: px, y: h + 16, anchor: "middle", fill: tp.tickInk });
    }
    for (const v of yTicks) {
      const py = plotMapToBox([spec.xDomain[0], v], box).y;
      d += ` M 0 ${py.toFixed(2)} h -4`;
      labels.push({ text: String(v), x: -8, y: py, anchor: "end", fill: tp.tickInk });
    }
    setAttrs(ent.axesPath, { d, stroke: tp.linkTickInk, "stroke-width": 1 });

    // Series: springs on every y, then a left-to-right draw-in once revealed
    const present = new Set<string>();
    for (const s of spec.series) {
      present.add(s.id);
      const data = resamplePlotSeries(s.points, PLOT_SAMPLES);
      const target = data.map((p) => plotMapToBox(p, box));
      let dom = ent.seriesDoms.get(s.id);
      if (!dom) {
        const path = svgEl("path", { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" });
        const labelText = svgEl("text", plotTextAttrs("11"));
        ent.seriesLayer.appendChild(path);
        ent.seriesLayer.appendChild(labelText);
        dom = { path, labelText, ys: [], drawn: 0 };
        ent.seriesDoms.set(s.id, dom);
      }
      const ys = dom.ys;
      while (ys.length < target.length) ys.push({ value: target[ys.length]!.y, velocity: 0 });
      ys.length = target.length;
      for (let i = 0; i < ys.length; i++) ys[i] = stepSpring(ys[i]!, target[i]!.y, safeDt, 210);

      if (revealed) dom.drawn = Math.min(1, dom.drawn + safeDt / DRAW_SECONDS);
      else if (op < 0.01) dom.drawn = 0;
      const live = target.map((p, i) => ({ x: p.x, y: ys[i]!.value }));
      const last = live.length - 1;
      const head = (1 - (1 - dom.drawn) ** 3) * Math.max(0, last);
      const k = Math.floor(head);
      const shown = live.slice(0, k + 1);
      if (k < last) {
        const a = live[k]!;
        const b = live[k + 1]!;
        const t = head - k;
        shown.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      }

      const ghost = s.style === "ghost";
      // Ghost uses inkMuted: tactile ink tokens are tuned for ivory tiles and vanish on the dark mat.
      const color = ghost ? pal.inkMuted : pal.accents[resolveAccent(s.id, spec.group, s.accent) ?? "cobalt"];
      setAttrs(dom.path, {
        d: buildPlotPath(shown),
        stroke: color,
        "stroke-width": ghost ? 1.5 : 2.5,
        "stroke-dasharray": ghost ? "4 4" : "none",
      });

      // Anchors appear only once the stroke has reached them
      const peak = findPlotPeak(data);
      const pi = peak ? data.indexOf(peak) : -1;
      if (pi >= 0 && head >= pi) ent.anchors.set(`${s.id}_peak`, { x: ox + live[pi]!.x, y: oy + live[pi]!.y });
      const done = last >= 0 && head >= last;
      if (done) ent.anchors.set(`${s.id}_end`, { x: ox + live[last]!.x, y: oy + live[last]!.y });

      if (done && s.label) {
        dom.labelText.textContent = s.label;
        setAttrs(dom.labelText, { x: live[last]!.x + 8, y: live[last]!.y, "text-anchor": "start", fill: color });
        dom.labelText.style.display = "";
      } else {
        dom.labelText.style.display = "none";
      }
    }
    for (const [sid, dom] of ent.seriesDoms) {
      if (present.has(sid)) continue;
      dom.path.remove();
      dom.labelText.remove();
      ent.seriesDoms.delete(sid);
    }

    while (ent.texts.length < labels.length) {
      const t = svgEl("text", plotTextAttrs("10.5"));
      ent.textsLayer.appendChild(t);
      ent.texts.push(t);
    }
    while (ent.texts.length > labels.length) ent.texts.pop()?.remove();
    labels.forEach((l, i) => {
      const t = ent.texts[i]!;
      t.textContent = l.text;
      setAttrs(t, { x: l.x.toFixed(2), y: l.y.toFixed(2), "text-anchor": l.anchor, fill: l.fill });
    });

    ent.el.style.display = op < 0.01 ? "none" : "";
    ent.el.setAttribute("transform", `translate(${ox.toFixed(2)}, ${oy.toFixed(2)})`);
    ent.el.setAttribute("opacity", op.toFixed(3));
  }
}

function plotTextAttrs(size: string): Record<string, string> {
  return {
    "font-family": "var(--mono, ui-monospace, monospace)",
    "font-size": size,
    "font-weight": "500",
    "dominant-baseline": "central",
    style: "font-variant-numeric: tabular-nums",
  };
}
