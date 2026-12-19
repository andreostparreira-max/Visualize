#!/usr/bin/env node
// Standalone HTML Studio builder for "creatina-atp" (2D Tactile Conceptual Studio).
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
const out = outArg > 0 ? resolve(process.argv[outArg + 1]) : join(REPO_ROOT, "dist", "creatina-atp.html");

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

const ALL_PARTS = ["supl","creat","pcr","ck","adp","atp","musc","f1","ress","f2","f3","uso","f4","serie"];

const STEPS = [
  {
    step: 0, tab: "Visão geral",
    title: "A fosfocreatina repõe o ATP rapidamente",
    narration: "Quando uma demanda súbita de energia esgota o ATP, a fosfocreatina doa seu fosfato ao ADP pela creatina quinase e repõe o ATP a uma velocidade consideravelmente maior que a síntese pelas vias catabólicas.",
    focus: null, reveal: ALL_PARTS, camera: { preset: "hero", zoom: 1.0 },
    sim: { intensity: 90, rest: 20 },
    callouts: [],
    tryOut: null,
  },
  {
    step: 1, tab: "Suplementação",
    title: "Num estudo, a suplementação elevou a creatina do quadríceps",
    narration: "Num estudo, a creatina total do quadríceps, medida em 17 pessoas saudáveis, aumentou significativamente com o protocolo de suplementação do estudo, mais em quem tinha pouca no início. Em três participantes, a captação muscular foi quantificada; cerca de 20% ou mais da creatina captada foi medida como fosfocreatina. Não houve mudança aparente no ATP muscular. Um posicionamento da ISSN indica que o aumento da creatina muscular pode ajudar a explicar a melhora observada no desempenho em exercícios intensos.",
    variant: "creatina",
    focus: ["supl", "creat", "pcr"], accents: { pcr: "orange" }, reveal: ALL_PARTS, camera: { preset: "focus", zoom: 0.85 },
    sim: { intensity: 90, rest: 20 },
    callouts: [{ target: "pcr_top", label: "Mais PCr no modelo", place: "top" }],
    tryOut: null,
  },
  {
    step: 2, tab: "Teste",
    title: "Compare sprints repetidos com e sem creatina",
    narration: "No descanso, o ATP das vias catabólicas refaz a PCr pela reação inversa da creatina quinase. No modelo ilustrativo, sem creatina e com 20 segundos de descanso, a PCr cobre 66% do tempo de sprint. Troque para Com creatina e aumente o descanso.",
    variant: "placebo",
    focus: null, reveal: ALL_PARTS, camera: { preset: "compare", zoom: 0.9 },
    sim: { intensity: 90, rest: 20 },
    callouts: [{ target: "musc_top", label: "Parte do sprint coberta pela PCr", place: "top" }],
    tryOut: {
      prompt: "Mantenha 90% de intensidade, selecione Com creatina e aumente o descanso para 45 s ou mais: a PCr deve cobrir pelo menos 95% do tempo de sprint.",
      checkSrc: "(sim) => sim.variant === 'creatina' && sim.intensity === 90 && sim.rest >= 45 && sim.pcrCoveragePct >= 95",
      successText: "Com creatina selecionado, 90% de intensidade e 45 s ou mais de descanso: a PCr cobre pelo menos 95% do tempo de sprint no modelo.",
    },
  },
];

const html = studioPage({
  title: (evidence.draft === true ? "Draft · " : "") + "Creatina, fosfocreatina e reposição de ATP",
  about: "Sistema ATP-fosfocreatina · modelo ilustrativo",
  hint: "",
  sceneId: "creatina-atp",
  engine: "C",
  mode: buildMode(process.argv, "interactive"),
  themeDefault: "light",
  lang: "pt-BR",
  variants: [
    { name: "placebo", label: "Sem creatina", defaults: { intensity: 90, rest: 20 } },
    { name: "creatina", label: "Com creatina", defaults: { intensity: 90, rest: 20 } },
  ],
  controls: [
    { id: "rest", label: "Descanso", min: 10, max: 180, step: 5, unit: " s" },
    { id: "intensity", label: "Intensidade", min: 30, max: 100, step: 1, unit: "%" },
  ],
  telemetry: [
    { id: "pcrCoveragePct", label: "Coberto pela PCr", formatSrc: "(s) => `${s.pcrCoveragePct}%`" },
    { id: "pcrBeforeLast", label: "PCr antes do 3º sprint", formatSrc: "(s) => `${s.pcrBeforeLast} u.a.`" },
    { id: "regime", label: "Estado", formatSrc: "(s) => String(s.regime)" },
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
