#!/usr/bin/env node
// Vilosidade e glicose — Studio Director + Engine A (3D). Lição irmã: examples/studio/vilosidade-glicose-2d.
//
//   node build.mjs [--out <page.html>] [--mode interactive|studio] [--no-voice]
//
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { studioPage } from "../../../src/studio/director.mjs";
import { buildMode } from "../../../scripts/lib/presentation.mjs";
import { ABOUT, CONTROLS, STEPS_TEXT, TELEMETRY, TITLE, VARIANTS_UI } from "./lesson.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const manifest = new URL("../../../package.json", import.meta.url);
const REPO_ROOT = dirname(fileURLToPath(manifest));
const { buildSync } = createRequire(manifest)("esbuild");

const outArg = process.argv.indexOf("--out");
const out = outArg > 0 ? resolve(process.argv[outArg + 1]) : join(REPO_ROOT, "dist", "vilosidade-glicose-3d.html");

const voicePath = join(HERE, "voice.json");
const VOICE = !process.argv.includes("--no-voice") && existsSync(voicePath) ? JSON.parse(readFileSync(voicePath, "utf8")) : null;
const evidencePath = join(HERE, "evidence.json");
const evidence = existsSync(evidencePath) ? JSON.parse(readFileSync(evidencePath, "utf8")) : null;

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

const ALL_PARTS = [
  "vilosidade",
  "capilar",
  "microvilosidades",
  "membrana_apical",
  "membrana_basal",
  "sglt1",
  "glut2",
  "bomba",
  "na",
  "k",
  "glicose",
];

// Por passo, o que é do Engine A: foco (toda peça destacada e toda corrente que o passo ensina está no foco),
// câmera e alvos das chamadas. As partículas têm cor fixa: o foco só as poupa do esmaecimento.
const ENGINE_A = [
  {
    focus: null,
    camera: { preset: "geral" },
    targets: ["vilosidade", "capilar"],
  },
  {
    focus: ["microvilosidades", "membrana_apical"],
    accents: { microvilosidades: "teal", membrana_apical: "gold" },
    camera: { preset: "apical" },
    targets: ["microvilosidades", "membrana_apical"],
  },
  {
    focus: ["bomba", "na", "k"],
    accents: { bomba: "orange" },
    camera: { preset: "basal" },
    targets: ["bomba", "na"],
    place: [undefined, "left"], // Na⁺ à esquerda, longe do K⁺ que entra pela bomba
  },
  {
    focus: ["sglt1", "na", "glicose"],
    accents: { sglt1: "cobalt" },
    camera: { preset: "sglt1" },
    targets: ["sglt1", "glicose"],
    place: ["right", "right"], // os dois rótulos à direita, fora da célula e do lúmen

  },
  {
    focus: ["glut2", "glicose", "membrana_basal", "capilar"],
    accents: { glut2: "teal", membrana_basal: "gold", capilar: "ember" },
    camera: { preset: "basal" },
    targets: ["glut2", "membrana_basal"],
    place: ["left", "right"],
  },
  {
    focus: ["bomba", "sglt1", "glut2", "na", "k", "glicose"],
    accents: { bomba: "orange", sglt1: "cobalt", glut2: "teal" },
    camera: { preset: "desafio" },
    targets: ["na", "sglt1"],
    place: ["right", "right"],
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
  sceneId: "vilosidade-glicose-3d",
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
