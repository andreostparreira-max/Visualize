#!/usr/bin/env node
// Sarcômero em corte — Studio Director + Engine A (3D). Lição irmã: examples/studio/sarcomero-2d.
//
//   node build.mjs [--out <page.html>] [--mode interactive|studio] [--no-voice]
//
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { studioPage } from "../../../src/studio/director.mjs";
import { buildMode } from "../../../scripts/lib/presentation.mjs";
import { ABOUT, CONTROLS, MODEL_TIME_SHIM, STEPS_TEXT, TELEMETRY, TITLE, VARIANTS_UI } from "./lesson.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const manifest = new URL("../../../package.json", import.meta.url);
const REPO_ROOT = dirname(fileURLToPath(manifest));
const { buildSync } = createRequire(manifest)("esbuild");

const outArg = process.argv.indexOf("--out");
const out = outArg > 0 ? resolve(process.argv[outArg + 1]) : join(REPO_ROOT, "dist", "sarcomero-3d.html");

const voicePath = join(HERE, "voice.json");
const VOICE = !process.argv.includes("--no-voice") && existsSync(voicePath) ? JSON.parse(readFileSync(voicePath, "utf8")) : null;
const evidencePath = join(HERE, "evidence.json");
const evidence = existsSync(evidencePath) ? JSON.parse(readFileSync(evidencePath, "utf8")) : null;

// model.mjs entra sem alteração (o selo procura esse texto no HTML); o shim só expõe t ao player.
const modelSrc = readFileSync(join(HERE, "model.mjs"), "utf8") + MODEL_TIME_SHIM;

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

const ALL_PARTS = ["linha_z", "actina", "miosina", "cabeca", "atp", "bandas"];

// Por etapa, o que é do Engine A: foco (toda peça destacada está no foco), câmera e alvos das chamadas.
const ENGINE_A = [
  {
    focus: null,
    camera: { preset: "geral", zoom: 0.84 },
    targets: ["linha_z", "bandas"],
    place: [undefined, "top"],
  },
  {
    focus: ["cabeca", "actina"],
    accents: { cabeca: "orange", actina: "cobalt" },
    camera: { preset: "cabeca", zoom: 1.0 },
    targets: ["cabeca", "actina"],
  },
  {
    focus: ["cabeca", "atp"],
    accents: { cabeca: "orange", atp: "gold" },
    camera: { preset: "cabeca", zoom: 1.08 },
    targets: ["atp", "cabeca"],
  },
  {
    focus: ["cabeca", "actina", "atp"],
    accents: { cabeca: "orange", actina: "cobalt", atp: "gold" },
    camera: { preset: "cabeca", zoom: 1.0 },
    targets: ["cabeca", "actina"],
  },
  {
    focus: ["miosina", "cabeca", "actina", "linha_z"],
    accents: { miosina: "ember", cabeca: "ember", actina: "cobalt", linha_z: "gold" },
    camera: { preset: "geral", zoom: 0.84 },
    targets: ["cabeca", "linha_z"],
  },
];

const STEPS = STEPS_TEXT.map((s, i) => {
  const a = ENGINE_A[i];
  return {
    step: i,
    tab: s.tab,
    title: s.title,
    narration: s.narration,
    ...(s.variant ? { variant: s.variant } : {}),
    focus: a.focus,
    ...(a.accents ? { accents: a.accents } : {}),
    reveal: ALL_PARTS,
    camera: a.camera,
    callouts: s.callouts.map((label, k) => ({ target: a.targets[k], label, ...(a.place?.[k] ? { place: a.place[k] } : {}) })),
    tryOut: s.tryOut ?? null,
  };
});

const html = studioPage({
  title: (evidence?.draft === true ? "Draft · " : "") + TITLE,
  about: ABOUT,
  sceneId: "sarcomero-3d",
  engine: "A",
  mode: buildMode(process.argv, "studio"),
  themeDefault: "light",
  lang: "pt-BR",
  variants: VARIANTS_UI,
  controls: CONTROLS,
  telemetry: TELEMETRY,
  evidence: evidence && evidence.draft !== true ? evidence : null,
  steps: STEPS,
  voice: VOICE,
  modelSrc,
  engineBundle,
});

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log(`Built ${out} (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB)`);
