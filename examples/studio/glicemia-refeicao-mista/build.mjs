#!/usr/bin/env node
// Standalone HTML Studio builder for "glicemia-refeicao-mista" (2D Tactile Conceptual Studio).
//
//   node build.mjs [--out <page.html>] [--mode interactive|studio]
//
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { studioPage } from "../../../src/studio/director.mjs";
import { buildMode } from "../../../scripts/lib/presentation.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const manifest = new URL("../../../package.json", import.meta.url);
const REPO_ROOT = dirname(fileURLToPath(manifest));
const { buildSync } = createRequire(manifest)("esbuild");

const outArg = process.argv.indexOf("--out");
const out = outArg > 0 ? resolve(process.argv[outArg + 1]) : join(REPO_ROOT, "dist", "glicemia-refeicao-mista.html");

// Automatically embed offline Kokoro narration when voice.json exists beside build.mjs
const voicePath = join(HERE, "voice.json");
const evidence = JSON.parse(readFileSync(join(HERE, "evidence.json"), "utf8"));
const VOICE = !process.argv.includes("--no-voice") && existsSync(voicePath) ? JSON.parse(readFileSync(voicePath, "utf8")) : null;

const modelSrc = readFileSync(join(HERE, "model.mjs"), "utf8");

const bundleRes = buildSync({
  entryPoints: [join(HERE, "scene.mjs")],
  bundle: true,
  write: false,
  format: "iife",
  platform: "browser",
  target: ["es2022"],
  minify: true,
  nodePaths: [join(REPO_ROOT, "node_modules")],
});
const engineBundle = bundleRes.outputFiles[0].text;

const ALL_PARTS = ["housing", "core", "flow"];

const STEPS = [
  {
    step: 0,
    tab: "Overview",
    title: "How Glicemia depois de refeições mistas works as one system",
    narration:
      "Start with the switchboard index above the active rail. Each key connects straight to its live slot without scanning.",
    focus: null,
    reveal: ALL_PARTS,
    camera: { preset: "hero", zoom: 1.0 },
    sim: { intensity: 60 },
    callouts: [
      { target: "slot_A_top", label: "Direct key index", place: "top" },
    ],
    tryOut: null,
  },
  {
    step: 1,
    tab: "Mechanism",
    title: "Inside the active rail",
    narration:
      "Focus on the active rail. Raising input intensity updates tile values directly from the simulation model while keeping one clean active thread.",
    focus: ["core", "flow"],
    accents: { core: "orange", flow: "cobalt" },
    reveal: ALL_PARTS,
    camera: { preset: "focus", zoom: 1.14 },
    sim: { intensity: 75 },
    callouts: [
      { target: "tile_A_bottom", label: "Active rail tile", place: "bottom" },
    ],
    tryOut: null,
  },
  {
    step: 2,
    tab: "Compare & try",
    title: "Baseline vs high-output regime",
    narration:
      "Switch between Baseline and High-Output presets below, then open Tune to push intensity into the peak operating zone.",
    focus: null,
    reveal: ALL_PARTS,
    camera: { preset: "compare", zoom: 0.96 },
    sim: { intensity: 60 },
    callouts: [
      { target: "core_evict", label: "Boundary edge", place: "bottom" },
    ],
    tryOut: {
      prompt: "Switch to High-Output below and raise Intensity to at least 85% in Tune.",
      checkSrc: "(sim) => sim.gain >= 1.4 && sim.intensity >= 85",
      successText: "Verified! High-Output mode at ≥85% intensity drives peak output power.",
    },
  },
];

const html = studioPage({
  title: (evidence.draft === true ? "Draft · " : "") + "Glicemia depois de refeições mistas",
  about: "2D Tactile Conceptual Studio · Interactive Studio explainer",
  hint: "",
  sceneId: "glicemia-refeicao-mista",
  engine: "C",
  mode: buildMode(process.argv, "interactive"),
  themeDefault: "light",
  variants: [
    { name: "baseline", label: "Baseline", defaults: { gain: 1.0, intensity: 60 } },
    { name: "boosted", label: "High-Output", defaults: { gain: 1.45, intensity: 60 } },
  ],
  controls: [
    { id: "intensity", label: "Intensity", min: 10, max: 100, step: 1, unit: "%" },
  ],
  telemetry: [
    { id: "outputPower", label: "Output", formatSrc: "(s) => `${s.outputPower} W`" },
    { id: "efficiencyPct", label: "Efficiency", formatSrc: "(s) => `${s.efficiencyPct}%`" },
    { id: "activeStage", label: "Regime", formatSrc: "(s) => String(s.activeStage)" },
  ],
  evidence: evidence.draft === true ? null : evidence,
  steps: STEPS,
  voice: VOICE,
  modelSrc,
  engineBundle,
});

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log(`Built ${out} (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB)`);
