import { test } from "node:test";
import assert from "node:assert/strict";
import { paintPlots } from "./plots.ts";
import { THEME_PALETTES } from "./theme.ts";
import type { DiagramFrame, PlotEntity } from "./entities.ts";

// Minimal stand-in for the few DOM calls paintPlots makes.
function fakeEl(): any {
  return {
    attrs: {} as Record<string, string>,
    style: {} as Record<string, string>,
    textContent: "",
    setAttribute(k: string, v: string) { this.attrs[k] = v; },
    appendChild(c: unknown) { return c; },
    remove() {},
  };
}

test("plot anchors stay hidden until revealed and drawn up to them", (t) => {
  const doc = globalThis.document;
  Object.defineProperty(globalThis, "document", { value: { createElementNS: fakeEl }, configurable: true });
  t.after(() => {
    if (doc === undefined) Reflect.deleteProperty(globalThis, "document");
    else Object.defineProperty(globalThis, "document", { value: doc, configurable: true });
  });

  let revealed = false;
  const frame: DiagramFrame = {
    safeDt: 0.05,
    pal: THEME_PALETTES.dark,
    theme: "dark",
    isFocused: () => true,
    isRevealed: () => revealed,
    resolveAccent: (_id, _g, fb) => fb ?? null,
  };
  const ent: PlotEntity = {
    id: "g",
    spec: {
      x: 0, y: 0, w: 100, h: 50, xDomain: [0, 10], yDomain: [0, 10],
      series: [
        { id: "ref", style: "ghost", points: [[0, 0], [5, 2], [10, 0]] },
        { id: "c", points: [[0, 0], [2, 10], [10, 0]], label: "curva" },
      ],
    },
    x: { value: 0, velocity: 0 },
    y: { value: 0, velocity: 0 },
    opacity: { value: 0, velocity: 0 },
    el: fakeEl(), axesPath: fakeEl(), textsLayer: fakeEl(), texts: [],
    seriesLayer: fakeEl(), seriesDoms: new Map(), anchors: new Map(),
  };
  const plots = new Map([["g", ent]]);

  paintPlots(frame, plots);
  assert.ok(!ent.anchors.has("c_peak") && !ent.anchors.has("c_end"));

  revealed = true;
  paintPlots(frame, plots);
  assert.ok(!ent.anchors.has("c_peak"), "peak hidden before the stroke reaches it");

  const seen: boolean[] = [];
  for (let i = 0; i < 40; i++) {
    paintPlots(frame, plots);
    seen.push(ent.anchors.has("c_peak"));
  }
  assert.ok(seen.includes(true) && ent.anchors.has("c_end") && ent.anchors.has("ref_peak"));
  const peak = ent.anchors.get("c_peak")!;
  assert.ok(Math.abs(peak.x - 20) < 2.5 && Math.abs(peak.y - 0) < 1, `peak at ${peak.x},${peak.y}`);

  const ghost = ent.seriesDoms.get("ref")!.path as any;
  assert.equal(ghost.attrs.fill, "none");
  assert.equal(ghost.attrs["stroke-dasharray"], "4 4");
  assert.equal(ent.seriesDoms.get("c")!.labelText.textContent, "curva");
});
