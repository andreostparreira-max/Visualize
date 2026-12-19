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
    title: "O estômago esvazia no máximo no ritmo em que o intestino digere e absorve",
    narration: "Pelo livro-texto, os sinais do duodeno, muito mais potentes que os do estômago, controlam o esvaziamento: o quimo sai do estômago num ritmo não maior que aquele em que pode ser digerido e absorvido no intestino delgado. No modelo ilustrativo, a glicemia sobe e depois volta; a curva tracejada é a glicose sozinha.",
    variant: "gordura",
    focus: null, reveal: ALL_PARTS, camera: { preset: "hero", zoom: 1.0 },
    sim: { level: 0 },
    callouts: [],
    tryOut: null,
  },
  {
    step: 1, tab: "Gordura",
    title: "Num estudo, a gordura junto da batata reduziu a resposta da glicose",
    narration: "Num estudo com oito pessoas saudáveis, a gordura (manteiga) somada a uma refeição de carboidrato (batata) reduziu a resposta da glicose depois da refeição. Os autores dizem que isso pode ter se devido a vários fatores, entre eles uma absorção mais lenta da glicose, secundária à inibição do esvaziamento gástrico pela gordura. Apesar da glicemia mais baixa, a resposta da insulina não foi reduzida, o que sugere uma potencialização da secreção de insulina. Pelo livro-texto, a entrada de gordura no duodeno é o principal estímulo para a liberação de hormônios que inibem o esvaziamento do estômago.",
    variant: "gordura",
    focus: ["estomago", "grafico"], accents: { estomago: "gold" }, reveal: ALL_PARTS, camera: { preset: "focus", zoom: 1.06 },
    sim: { level: 3 },
    callouts: [{ target: "estomago_bottom", label: "Esvaziamento inibido pela gordura", place: "bottom" }],
    tryOut: null,
  },
  {
    step: 2, tab: "Proteína",
    title: "Num estudo, a proteína somada à glicose reduziu a resposta da glicemia",
    narration: "Num estudo com dois grupos de 10 pessoas sem diabetes, separados pela insulina de jejum, os participantes tomaram glicose dissolvida em água com gordura, proteína ou as duas, em quantidades diferentes. Grama por grama, a proteína reduziu a resposta da glicose cerca de 2 vezes mais que a gordura. Os autores concluem que, na faixa de quantidades testada, proteína e gordura reduziram a resposta de forma independente uma da outra, linear e dependente da quantidade, com a proteína tendo cerca de 3 vezes o efeito da gordura. Essas conclusões podem não valer para refeições sólidas, e os mecanismos desses efeitos ainda precisam ser determinados.",
    variant: "proteina",
    focus: ["grafico"], reveal: ALL_PARTS, camera: { preset: "focus", zoom: 1.06 },
    sim: { level: 3 },
    callouts: [{ target: "curva_peak", label: "Pico da curva", place: "bottom" }],
    tryOut: null,
  },
  {
    step: 3, tab: "Fibra",
    title: "Num estudo, a goma guar foi a que mais achatou a curva da glicose",
    narration: "Num estudo, grupos de quatro a seis voluntários fizeram o teste de tolerância à glicose com e sem fibras ou análogos de fibra. Cada substância reduziu de forma significativa a glicemia em um ou mais pontos do teste. O maior achatamento da resposta da glicose foi com a goma guar, e esse efeito desapareceu com guar hidrolisada, não viscosa. A redução da elevação média do pico da glicemia com cada substância se correlacionou positivamente com a viscosidade dela. No modelo, a quantidade somada é só ilustrativa.",
    variant: "fibra",
    focus: ["intestino", "grafico"], accents: { intestino: "teal" }, reveal: ALL_PARTS, camera: { preset: "focus", zoom: 1.06 },
    sim: { level: 3 },
    callouts: [{ target: "curva_peak", label: "Pico da curva", place: "bottom" }],
    tryOut: null,
  },
  {
    step: 4, tab: "Teste",
    title: "No modelo, pouca proteína quase não muda o pico",
    narration: "Neste passo, a aba + proteína começa com quantidade baixa: no modelo ilustrativo, o pico fica em 95 u.a., quase igual aos 100 u.a. da glicose sozinha.",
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
    // Names the current tab (not what was added: at quantity 0 nothing is) so the tabs differ at quantity 0 too (check-studio requires distinct variants).
    { id: "variant", label: "Aba", formatSrc: "(s) => ({ gordura: '+ gordura', proteina: '+ proteína', fibra: '+ fibra viscosa' })[s.variant]" },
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
