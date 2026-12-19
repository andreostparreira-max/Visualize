import type { Point2D } from "./motion.ts";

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
  return Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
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
  for (const p of points) if (!peak || p[1] > peak[1]) peak = p;
  return peak;
}

export function buildPlotPath(pts: Point2D[]): string {
  return pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(" ");
}
