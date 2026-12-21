#!/usr/bin/env node
// Vilosidade e glicose — Studio Director + Engine C (2D). Lição irmã: examples/studio/vilosidade-glicose-3d.
//
//   node build.mjs [--out <page.html>] [--mode interactive|studio] [--no-voice]
//
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { studioPage } from "../../../src/studio/director.mjs";
import { buildMode } from "../../../scripts/lib/presentation.mjs";
import { CONTROLS, STEPS_TEXT, TELEMETRY, TITLE, VARIANTS_UI } from "../vilosidade-glicose-3d/lesson.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const manifest = new URL("../../../package.json", import.meta.url);
const REPO_ROOT = dirname(fileURLToPath(manifest));
const { buildSync } = createRequire(manifest)("esbuild");

const outArg = process.argv.indexOf("--out");
const out = outArg > 0 ? resolve(process.argv[outArg + 1]) : join(REPO_ROOT, "dist", "vilosidade-glicose-2d.html");

const voicePath = join(HERE, "voice.json");
const VOICE = !process.argv.includes("--no-voice") && existsSync(voicePath) ? JSON.parse(readFileSync(voicePath, "utf8")) : null;
const evidencePath = join(HERE, "evidence.json");
const evidence = existsSync(evidencePath) ? JSON.parse(readFileSync(evidencePath, "utf8")) : null;

const modelSrc = readFileSync(join(HERE, "..", "vilosidade-glicose-3d", "model.mjs"), "utf8");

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

const MV = Array.from({ length: 7 }, (_, i) => `mv_${i}`);
const ALL_PARTS = [
  "lumen", "membrana_apical", "membrana_apical_2", "membrana_basal", "membrana_basal_2", "lateral_sup", "lateral_inf", "lateral_inf_2", ...MV,
  "celula", "sglt1", "glut2", "bomba", "atp", "na_dentro", "na_fora", "k_fora", "sangue", "lacteo",
  "p_lumen", "p_sglt_na", "p_glc", "p_glut2", "p_atp", "p_na", "p_k", "curva",
];
const PUMP = ["bomba", "atp", "p_atp", "na_dentro", "p_na", "p_k", "na_fora", "k_fora"];
const CAM = { preset: "hero", zoom: 1.0 };
const CAM_DESAFIO = { preset: "desafio", zoom: 0.75 };
const CAM_ALTO = { preset: "alto", zoom: 0.9 };

// Por passo, o que é do Engine C: foco (todo nó desenhado ativo está no foco), câmera e a chamada (só 1:
// `label` escolhe qual das chamadas do lesson.mjs, `target` a âncora).
const ENGINE_C = [
  {
    focus: ["lumen", "celula", "apical", "basolateral", "sangue", "lacteo"],
    accents: { sangue: "ember", lacteo: "cobalt" },
    label: 0, target: "lacteo_bottom", place: "bottom",
  },
  {
    focus: ["microvilosidades", "apical", "lumen"],
    accents: { microvilosidades: "teal", membrana_apical: "gold", membrana_apical_2: "gold" },
    label: 0, target: "mv_0_top", place: "top", camera: CAM_ALTO,
  },
  {
    focus: [...PUMP, "basolateral"],
    accents: { bomba: "orange", atp: "gold", na_dentro: "orange" },
    label: 0, target: "k_fora_bottom", place: "right", // à direita, sob o K⁺: embaixo, cairia no gráfico e na legenda
  },
  {
    focus: ["lumen", "sglt1", "p_lumen", "p_sglt_na", "p_glc", "na_dentro", "apical"],
    accents: { sglt1: "cobalt", na_dentro: "orange" },
    label: 0, target: "p_glc", place: "top", // no tubo da glicose que sai do SGLT1: a chamada fica no miolo da célula, longe do SGLT1 e do lúmen
  },
  {
    focus: ["glut2", "p_glc", "p_glut2", "sangue", "basolateral", "curva"],
    accents: { glut2: "teal", sangue: "ember" },
    label: 1, target: "membrana_basal_top", place: "top", camera: CAM_ALTO,
  },
  {
    focus: ["lumen", "sglt1", "p_lumen", "p_sglt_na", "glut2", "p_glc", "p_glut2", "sangue", ...PUMP, "curva"],
    accents: { bomba: "orange", sglt1: "cobalt", glut2: "teal", na_dentro: "orange" },
    label: 0, target: "na_dentro_top", place: "top", camera: CAM_DESAFIO,
  },
];

const STEPS = STEPS_TEXT.map((s, i) => {
  const c = ENGINE_C[i];
  return {
    step: i,
    tab: s.tab,
    title: s.title,
    narration: s.narration,
    ...(s.variant ? { variant: s.variant } : {}),
    focus: c.focus,
    accents: c.accents,
    reveal: ALL_PARTS,
    camera: c.camera ?? CAM,
    callouts: [{ target: c.target, label: s.callouts[c.label], place: c.place }],
    tryOut: s.tryOut ?? null,
  };
});

const html = studioPage({
  title: (evidence?.draft === true ? "Draft · " : "") + TITLE,
  about: "Lúmen, enterócito e sangue · ritmo ilustrativo",
  hint: "",
  sceneId: "vilosidade-glicose-2d",
  engine: "C",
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
