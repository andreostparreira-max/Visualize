#!/usr/bin/env node
// Sarcômero em corte — Studio Director + Engine C (2D). Lição irmã: examples/studio/sarcomero-3d.
//
//   node build.mjs [--out <page.html>] [--mode interactive|studio] [--no-voice]
//
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { studioPage } from "../../../src/studio/director.mjs";
import { buildMode } from "../../../scripts/lib/presentation.mjs";
import { CONTROLS, STEPS_TEXT, TELEMETRY, TITLE, VARIANTS_UI } from "../sarcomero-3d/lesson.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const manifest = new URL("../../../package.json", import.meta.url);
const REPO_ROOT = dirname(fileURLToPath(manifest));
const { buildSync } = createRequire(manifest)("esbuild");

const outArg = process.argv.indexOf("--out");
const out = outArg > 0 ? resolve(process.argv[outArg + 1]) : join(REPO_ROOT, "dist", "sarcomero-2d.html");

const voicePath = join(HERE, "voice.json");
const VOICE = !process.argv.includes("--no-voice") && existsSync(voicePath) ? JSON.parse(readFileSync(voicePath, "utf8")) : null;
const evidencePath = join(HERE, "evidence.json");
const evidence = existsSync(evidencePath) ? JSON.parse(readFileSync(evidencePath, "utf8")) : null;

const modelSrc = readFileSync(join(HERE, "..", "sarcomero-3d", "model.mjs"), "utf8");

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

const RING = ["ciclo_solta", "ciclo_armada", "ciclo_ligada", "ciclo_golpe"];
const LABELS = ["lbl_z_esq", "lbl_i_esq", "lbl_i_dir", "lbl_z_dir"];
const BANDS = ["z_esq", "i_esq", "bandas", "i_dir", "z_dir", ...LABELS, ...LABELS.map((id) => "ld_" + id)];
const ALL_PARTS = [...RING, "p_sa", "p_al", "p_lg", "p_gs", "atp", "p_atp", "adp", "pi", "p_adp", "p_pi", "comprimento", ...BANDS];
const RING_PIPES = ["p_sa", "p_al", "p_lg", "p_gs"];
const CAM = { preset: "hero", zoom: 1.0 };
const CAM_DESAFIO = { preset: "desafio", zoom: 0.8 };

// Por etapa, o que é do Engine C: foco (todo nó desenhado ativo está no foco), câmera e alvo da chamada (só 1).
const ENGINE_C = [
  { focus: [...BANDS, "comprimento"], accents: { i_esq: "cobalt", i_dir: "cobalt", comprimento: "cobalt" }, target: "z_esq_bottom", place: "left" },
  { focus: [...RING, ...RING_PIPES], accents: { ciclo_solta: "orange", ciclo_armada: "orange", ciclo_ligada: "orange", ciclo_golpe: "orange" }, target: "ciclo_solta_top", place: "top" },
  { focus: ["atp", "p_atp", "ciclo_solta", "p_sa", "ciclo_armada"], accents: { atp: "gold", ciclo_solta: "orange", ciclo_armada: "orange" }, target: "atp_top", place: "left" },
  { focus: ["ciclo_ligada", "ciclo_golpe", "p_lg", "p_gs", "adp", "pi", "p_adp", "p_pi"], accents: { ciclo_ligada: "orange", ciclo_golpe: "orange", adp: "gold", pi: "gold" }, target: "ciclo_golpe_bottom", place: "bottom" },
  { focus: [...RING, ...RING_PIPES, "atp", "p_atp", "comprimento"], accents: { ciclo_golpe: "orange", atp: "gold", comprimento: "cobalt" }, target: "ciclo_golpe_bottom", place: "bottom", camera: CAM_DESAFIO },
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
    callouts: [{ target: c.target, label: s.callouts[0], place: c.place }],
    tryOut: s.tryOut ?? null,
  };
});

const html = studioPage({
  title: (evidence?.draft === true ? "Draft · " : "") + TITLE,
  about: "Ciclo da ponte cruzada · ritmo ilustrativo",
  hint: "",
  sceneId: "sarcomero-2d",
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
