import { createEditorialStage } from "../../../src/studio/engine-c.ts";
import { simModel } from "../vilosidade-glicose-3d/model.mjs";

// Vilosidade e glicose, Engine C: lúmen, enterócito e sangue lado a lado. A membrana apical (com a borda em escova)
// fica à esquerda da célula e a basolateral à direita e nas bordas de cima e de baixo. Lição irmã: examples/studio/vilosidade-glicose-3d.
// Os tubos ficam por baixo dos nós no Engine C, por isso a célula é só o contorno de membranas e o miolo fica livre.
const CAMERA_PRESETS = {
  hero: { x: 478, y: 262, zoom: 1.0 },
  // Passo do desafio: cena menor e deslocada para a direita, para o cartão do desafio (canto superior esquerdo,
  // até ~356 px CSS) não cobrir o lúmen nem o SGLT1 em 1440×900 nem em 1280×800 (armadilha 35).
  desafio: { x: 330, y: 262, zoom: 0.8 },
};

const MV = [54, 72, 152, 170, 188, 206, 224].map((y, i) => ({ id: `mv_${i}`, y })); // microvilosidades (bem menos que as reais)
const NODES = [
  "lumen", "membrana_apical", "membrana_basal", "lateral_sup", "lateral_inf", ...MV.map((m) => m.id),
  "celula", "sglt1", "glut2", "bomba", "atp", "na_dentro", "na_fora", "k_fora", "sangue", "lacteo",
];
const PIPES = ["p_lumen", "p_sglt_na", "p_glc", "p_glut2", "p_na", "p_k"];

// Curva do curso inteiro (0–20 s) por nível da bomba, do próprio modelo: % da glicose inicial que já está no sangue.
// O curso não depende do relógio da cena, então a curva é a mesma nas fotos e na aula.
const CURVES = [0, 1, 2, 3].map((pumpLevel) =>
  Array.from({ length: 41 }, (_, i) => [i / 2, simModel({ pumpLevel }, null, i / 2).bloodPct]),
);

const num = (v, d) => (Number.isFinite(Number(v)) && v !== null && v !== "" ? Number(v) : d);

export function mount(canvas, ctx = {}) {
  const stage = createEditorialStage(canvas, {
    width: 1000,
    height: 600,
    theme: ctx.theme === "dark" ? "dark" : "light",
    cameraPresets: CAMERA_PRESETS,
    initialCamera: "hero",
  });

  return {
    engineKind: "C",
    getRegisteredIds() {
      return stage.getRegisteredIds();
    },
    getCameraPresets() {
      return stage.getCameraPresets();
    },
    setFocus(ids, accents) {
      stage.setFocus(ids ?? null, accents || undefined);
    },
    setReveal(ids) {
      stage.setReveal(ids ?? null);
    },
    setCamera(preset, zoom) {
      stage.goToCamera(preset || "hero", zoom);
    },
    resetCamera() {
      stage.resetCamera();
    },
    setTheme(theme) {
      stage.setTheme(theme === "dark" ? "dark" : "light");
    },
    resize() {
      stage.resize();
    },
    getCalloutPos(targetId) {
      return stage.projectAnchor(targetId);
    },
    update(dt, sim = {}, params = {}, step = null) {
      const safeDt = Number.isFinite(dt) ? Math.max(0, Math.min(dt, 0.1)) : 0.016;
      const gradient = Math.max(0, Math.min(1, num(sim.gradient, 1)));
      const lumenPct = Math.max(0, num(sim.lumenPct, 100));
      const cellPct = Math.max(0, num(sim.cellPct, 0));
      const naIn = num(sim.naInMEq, 50);
      const pumpOn = sim.pumpOn !== false;
      const level = Math.max(0, Math.min(3, Math.round(num(sim.pumpLevel, num(params.pumpLevel, 3)))));

      // Só desenha "ativo" o que está no foco do passo (armadilha 19).
      const focus = Array.isArray(step?.focus) ? step.focus : null;
      const on = (id, g) => !focus || focus.includes(id) || (g != null && focus.includes(g));
      const node = (id, spec, active, g) =>
        stage.stageNode(id, { ...spec, ...(g ? { group: g } : {}), state: active && on(id, g) ? "active" : "idle" });

      // SGLT1: Na⁺ e glicose entram juntos enquanto há gradiente e glicose no lúmen; a velocidade segue o gradiente.
      // Um tubo só para os dois, sem proporção (ruling R2).
      const sgltOn = gradient > 0.02 && lumenPct > 0;
      // GLUT2: solta glicose enquanto há glicose na célula, com ou sem a bomba. No instante t = 0 de um curso que
      // absorve, a célula ainda está vazia (as fotos do check-studio caem aí); "absorvendo" já conta como saída.
      const glutOn = cellPct > 0.05 || sim.state === "absorvendo";

      // Contorno da célula: as barras primeiro (ordem de criação = ordem de desenho), os transportadores por cima.
      node("membrana_apical", { x: 236, y: 40, w: 12, h: 210, value: "", accent: "gold" }, true);
      node("membrana_basal", { x: 652, y: 40, w: 12, h: 210, value: "", accent: "gold" }, true, "basolateral");
      node("lateral_sup", { x: 236, y: 40, w: 428, h: 10, value: "", accent: "gold" }, true, "basolateral");
      node("lateral_inf", { x: 236, y: 240, w: 428, h: 10, value: "", accent: "gold" }, true, "basolateral");
      for (const m of MV) node(m.id, { x: 206, y: m.y, w: 30, h: 8, value: "", accent: "teal" }, true, "microvilosidades");

      node("lumen", { x: 20, y: 40, w: 120, h: 210, value: "Lúmen", sublabel: "quimo" }, lumenPct > 0);
      node("celula", { x: 300, y: 54, w: 140, h: 30, value: "Enterócito" }, true);
      node("sglt1", { x: 196, y: 88, w: 100, h: 54, value: "SGLT1", sublabel: "Na⁺ + glicose", accent: "cobalt" }, sgltOn);
      node("glut2", { x: 610, y: 88, w: 96, h: 54, value: "GLUT2", sublabel: "glicose", accent: "teal" }, glutOn);
      node("na_dentro", { x: 462, y: 140, w: 116, h: 46, value: `${Math.round(naIn)} mEq/L`, sublabel: "Na⁺ na célula", accent: "orange" }, true);
      node("atp", { x: 340, y: 180, w: 104, h: 50, value: "ATP", sublabel: "→ ADP + Pi", accent: "gold" }, pumpOn);
      node("bomba", { x: 488, y: 216, w: 144, h: 58, value: "Bomba", sublabel: "Na⁺/K⁺-ATPase", accent: "orange" }, pumpOn);
      node("na_fora", { x: 495, y: 300, w: 50, h: 28, value: "Na⁺", accent: "orange" }, pumpOn);
      node("k_fora", { x: 575, y: 300, w: 50, h: 28, value: "K⁺", accent: "orange" }, pumpOn);
      node("sangue", { x: 770, y: 60, w: 160, h: 110, value: "Sangue", sublabel: "capilares", accent: "ember" }, true);
      node("lacteo", { x: 770, y: 190, w: 160, h: 60, value: "Linfa", sublabel: "vaso linfático", accent: "cobalt" }, true);

      const pipe = (id, from, to, active, accent, extra = {}) =>
        stage.flowPipe(id, { from, to, active: active && on(id), accent, ...extra });
      pipe("p_lumen", [140, 115], [196, 115], sgltOn, "cobalt", { rate: gradient });
      pipe("p_sglt_na", [296, 130], [462, 163], sgltOn, "orange", { rate: gradient });
      pipe("p_glc", [296, 115], [610, 115], glutOn, "teal", { rate: 0.6, label: "glicose" });
      pipe("p_glut2", [706, 115], [770, 115], glutOn, "teal", { rate: 0.6 });
      // Bomba: Na⁺ sai (desce) e K⁺ entra (sobe), os dois passando pelo nó. Nenhum tubo de glicose passa por ela.
      pipe("p_na", [520, 186], [520, 300], pumpOn, "orange", { rate: 0.8 });
      pipe("p_k", [600, 300], [600, 168], pumpOn, "orange", { rate: 0.8 });

      stage.plot("curva", {
        // Embaixo à esquerda, ao lado das saídas da bomba: mais baixo, a legenda do player cobriria o eixo.
        x: 80, y: 300, w: 360, h: 75,
        eyebrow: "Modelo ilustrativo · tracejado: bomba o curso todo",
        xDomain: [0, 20], yDomain: [0, 100],
        xTicks: [0, 4, 8, 12, 16, 20], yTicks: [0, 50, 100],
        xLabel: "tempo do curso (s)", yLabel: "Glicose no sangue (%)",
        series: [
          { id: "referencia", points: CURVES[3], style: "ghost" },
          { id: "absorvida", points: CURVES[level], accent: "ember" },
        ],
      });

      stage.removeMissing([...NODES, ...PIPES, "curva"]);
      stage.render(safeDt);
    },
  };
}

globalThis.STUDIO_SCENE = { mount };
