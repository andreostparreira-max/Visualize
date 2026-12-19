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

const ALL_PARTS = ["refeicao", "estomago", "intestino", "sangue", "f1", "f2", "f3", "grafico"];

const STEPS = [
  {
    step: 0, tab: "Visão geral",
    title: "A glicose passa pelo estômago e pelo intestino antes de chegar ao sangue",
    narration: "A glicose ingerida sai do estômago para o intestino, onde é absorvida e chega ao sangue. No modelo ilustrativo, a glicemia sobe e depois volta; a curva tracejada é a glicose sozinha.",
    variant: "gordura",
    focus: null, reveal: ALL_PARTS, camera: { preset: "hero", zoom: 1.0 },
    sim: { level: 0 },
    callouts: [],
    tryOut: null,
  },
  {
    step: 1, tab: "Gordura",
    title: "Num estudo, a gordura junto da batata reduziu a resposta da glicose",
    narration: "Num estudo com 8 pessoas sem diabetes, a gordura junto da batata reduziu a resposta da glicose, mas a insulina não caiu. Os autores levantam a hipótese de absorção mais lenta por esvaziamento gástrico inibido. A gordura no duodeno retarda o esvaziamento do estômago.",
    variant: "gordura",
    focus: ["estomago", "grafico"], accents: { estomago: "gold" }, reveal: ALL_PARTS, camera: { preset: "focus", zoom: 1.06 },
    sim: { level: 3 },
    callouts: [{ target: "estomago_bottom", label: "Esvazia mais devagar", place: "bottom" }],
    tryOut: null,
  },
  {
    step: 2, tab: "Proteína",
    title: "Num estudo, a proteína somada à glicose reduziu a resposta da glicemia",
    narration: "Num estudo com pessoas sem diabetes e glicose dissolvida em água, proteína e gordura reduziram a resposta da glicemia de forma independente; na mesma quantidade, a proteína reduziu mais. O mecanismo não foi definido, e o resultado pode não valer para refeições sólidas.",
    variant: "proteina",
    focus: ["grafico"], reveal: ALL_PARTS, camera: { preset: "focus", zoom: 1.06 },
    sim: { level: 3 },
    callouts: [{ target: "curva_peak", label: "Pico menor", place: "bottom" }],
    tryOut: null,
  },
  {
    step: 3, tab: "Fibra",
    title: "Num estudo, fibras viscosas achataram a curva da glicose",
    narration: "Num estudo com grupos de 4 a 6 voluntários, fibras somadas ao teste de glicose reduziram a glicemia em um ou mais pontos. O maior achatamento foi com a goma guar, e o efeito acompanhou a viscosidade; no modelo, a quantidade é só ilustrativa.",
    variant: "fibra",
    focus: ["intestino", "grafico"], accents: { intestino: "teal" }, reveal: ALL_PARTS, camera: { preset: "focus", zoom: 1.06 },
    sim: { level: 3 },
    callouts: [{ target: "curva_peak", label: "Curva mais achatada", place: "bottom" }],
    tryOut: null,
  },
  {
    step: 4, tab: "Teste",
    title: "No modelo, compare o pico com proteína e com gordura",
    narration: "No modelo ilustrativo, a proteína em quantidade baixa quase não muda o pico. Na mesma quantidade, a gordura reduz o pico menos que a proteína, como no estudo com glicose em água.",
    variant: "proteina",
    focus: null, reveal: ALL_PARTS, camera: { preset: "compare", zoom: 0.85 },
    sim: { level: 1 },
    callouts: [{ target: "curva_peak", label: "Pico da curva", place: "bottom" }],
    tryOut: {
      prompt: "Na aba + proteína, leve a quantidade somada ao máximo: o pico deve ficar em 75 u.a. ou menos no modelo.",
      checkSrc: "(sim) => sim.variant === 'proteina' && sim.level === 3 && sim.peak <= 75",
      successText: "Na aba + proteína, com a quantidade somada no máximo, o pico fica em 75 u.a. ou menos no modelo.",
    },
  },
];

const html = studioPage({
  title: (evidence.draft === true ? "Draft · " : "") + "Glicemia depois de refeições mistas",
  about: "Glicose sozinha e com gordura, proteína ou fibra viscosa · modelo ilustrativo",
  hint: "",
  sceneId: "glicemia-refeicao-mista",
  engine: "C",
  mode: buildMode(process.argv, "interactive"),
  themeDefault: "light",
  lang: "pt-BR",
  variants: [
    { name: "gordura", label: "+ gordura", defaults: { level: 2 } },
    { name: "proteina", label: "+ proteína", defaults: { level: 2 } },
    { name: "fibra", label: "+ fibra viscosa", defaults: { level: 2 } },
  ],
  controls: [
    { id: "level", label: "Quantidade somada", min: 0, max: 3, step: 1, unit: "" },
  ],
  telemetry: [
    { id: "peak", label: "Pico", formatSrc: "(s) => `${s.peak} u.a.`" },
    { id: "peakMin", label: "Pico aos", formatSrc: "(s) => `${s.peakMin} min`" },
    { id: "areaPct", label: "Área vs. glicose sozinha", formatSrc: "(s) => `${s.areaPct}%`" },
    // Names the tab's nutrient so the tabs differ at quantity 0 too (check-studio requires distinct variants).
    { id: "variant", label: "Nutriente", formatSrc: "(s) => ({ gordura: 'gordura', proteina: 'proteína', fibra: 'fibra viscosa' })[s.variant]" },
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
