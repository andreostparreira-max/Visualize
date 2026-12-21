import { createEditorialStage } from "../../../src/studio/engine-c.ts";
import { LIMITS, simModel } from "../vilosidade-glicose-3d/model.mjs";

// Vilosidade e glicose, Engine C: lúmen, enterócito e vasos em sequência, da esquerda para a direita. A membrana apical (com a borda em escova)
// fica à esquerda da célula e a basolateral à direita e nas bordas de cima e de baixo. Lição irmã: examples/studio/vilosidade-glicose-3d.
// Os tubos ficam por baixo dos nós no Engine C, por isso a célula é só o contorno de membranas e o miolo fica livre.
const CAMERA_PRESETS = {
  hero: { x: 478, y: 262, zoom: 1.0 },
  // Passos com a chamada acima da célula (borda em escova, membrana basolateral): cena menor e mais baixa, para a
  // chamada caber entre a barra do topo (88 px CSS, limite do diretor) e a célula sem ser empurrada para cima dela.
  alto: { x: 478, y: 236, zoom: 0.9 },
  // Passo do desafio: cena menor e deslocada para a direita, para o cartão do desafio (canto superior esquerdo,
  // até ~356 px CSS) não cobrir o lúmen nem o SGLT1 em 1440×900 nem em 1280×800 (armadilha 35).
  desafio: { x: 290, y: 262, zoom: 0.75 },
};

// Microvilosidades (bem menos que as reais): 2 acima e 5 abaixo do SGLT1, com folga de ≥ 11 unidades até as barras e o
// SGLT1, para a folga passar de 4 px também no celular (≈ 0,38–0,44 px por unidade).
const MV = [58, 76, 159, 176, 193, 210, 227].map((y, i) => ({ id: `mv_${i}`, y }));
const NODES = [
  "lumen", "membrana_apical", "membrana_apical_2", "membrana_basal", "membrana_basal_2", "lateral_sup", "lateral_inf",
  "lateral_inf_2", ...MV.map((m) => m.id),
  "celula", "sglt1", "glut2", "bomba", "atp", "na_dentro", "na_fora", "k_fora", "sangue", "lacteo",
];
const PIPES = ["p_lumen", "p_sglt_na", "p_glc", "p_glut2", "p_atp", "p_na", "p_k"];

// Curva do curso inteiro (0–80 s: o curso de 60 s e a cauda do GLUT2) por nível da bomba, do próprio modelo: % da glicose inicial que já está no sangue.
// O curso não depende do relógio da cena, então a curva é a mesma nas fotos e na aula.
const CURVES = [0, 1, 2, 3].map((pumpLevel) =>
  Array.from({ length: 161 }, (_, i) => [i / 2, simModel({ pumpLevel }, null, i / 2).bloodPct]),
);

// Celular em retrato: a cena fica pequena e a legenda logo abaixo dela. As chamadas secundárias (lácteo no passo 0, bomba
// no passo 2) não têm lugar livre e somem; a narração mantém a informação. No desafio, o cartão cobre a cena de qualquer
// jeito (armadilha 30), então a câmera fica na de visão geral (zoom 0,95: a chamada do passo não encosta no rótulo
// «Enterócito»), com folgas maiores que a câmera reduzida do desafio.
// ponytail: avaliado na entrada do passo; girar o aparelho no meio do passo só vale a partir do passo seguinte.
const portraitPhone = () => typeof window !== "undefined" && window.innerWidth <= 600 && window.innerHeight > window.innerWidth;
const HIDDEN_ON_PORTRAIT = new Set(["lacteo_bottom", "k_fora_bottom"]);

const num = (v, d) => (Number.isFinite(Number(v)) && v !== null && v !== "" ? Number(v) : d);

export function mount(canvas, ctx = {}) {
  const stage = createEditorialStage(canvas, {
    width: 1000,
    height: 600,
    theme: ctx.theme === "dark" ? "dark" : "light",
    cameraPresets: CAMERA_PRESETS,
    initialCamera: "hero",
  });
  let lastNow = null, lastStep = null, lastLevel = null; // para achar um salto da curva dentro do mesmo passo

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
      if (preset === "desafio" && portraitPhone()) stage.goToCamera("hero", 0.95);
      else stage.goToCamera(preset || "hero", zoom);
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
      if (HIDDEN_ON_PORTRAIT.has(targetId) && portraitPhone()) return { x: 0, y: 0, visible: false };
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
      // Um tubo só para os dois, sem proporção (ruling R2). Abaixo de 0,1 de gradiente (≈ 10·ln 10 ≈ 23 s depois de a bomba
      // parar) a entrada já é pequena e o SGLT1 deixa de aparecer ativo.
      const sgltOn = gradient > 0.1 && lumenPct > 0;
      // GLUT2: solta glicose enquanto há glicose na célula, com ou sem a bomba, com velocidade que segue a célula.
      // No instante t = 0 de um curso que absorve a célula ainda está vazia; "absorvendo" já conta como saída.
      // Velocidade relativa ao patamar da célula com a bomba funcionando ((100 / courseSeconds) / 0,5 s⁻¹ do GLUT2).
      const plateau = 100 / LIMITS.courseSeconds / 0.5;
      const glutOn = cellPct > 0.1 || sim.state === "absorvendo";
      const glutRate = Math.max(0.15, Math.min(1, cellPct / plateau));

      // Contorno da célula: as barras primeiro (ordem de criação = ordem de desenho), os transportadores por cima.
      // Microvilosidades antes da membrana apical e entrando nela: a barra cobre a raiz, e elas saem da membrana sem vão.
      for (const m of MV) node(m.id, { x: 196, y: m.y, w: 50, h: 6, value: "", accent: "teal" }, true, "microvilosidades");
      // As barras param na borda de cada transportador (SGLT1 y 94–148, GLUT2 y 94–148, bomba x 488–632): nenhuma barra
      // passa por baixo de um bloco, porque os blocos fora do foco são translúcidos e a barra apareceria riscando o texto.
      const bar = { value: "", accent: "gold" };
      node("membrana_apical", { x: 236, y: 40, w: 12, h: 54, ...bar }, true, "apical");
      node("membrana_apical_2", { x: 236, y: 148, w: 12, h: 102, ...bar }, true, "apical");
      node("membrana_basal", { x: 652, y: 40, w: 12, h: 54, ...bar }, true, "basolateral");
      node("membrana_basal_2", { x: 652, y: 148, w: 12, h: 102, ...bar }, true, "basolateral");
      node("lateral_sup", { x: 236, y: 40, w: 428, h: 6, ...bar }, true, "basolateral");
      node("lateral_inf", { x: 236, y: 244, w: 252, h: 6, ...bar }, true, "basolateral");
      node("lateral_inf_2", { x: 632, y: 244, w: 32, h: 6, ...bar }, true, "basolateral");

      node("lumen", { x: 20, y: 40, w: 120, h: 210, value: "Lúmen", sublabel: "quimo" }, lumenPct > 0);
      // Rótulo acima do contorno, como título da célula: o miolo fica livre para as chamadas dos passos 3 e 5.
      node("celula", { x: 380, y: 0, w: 140, h: 28, value: "Enterócito" }, true);
      node("sglt1", { x: 196, y: 94, w: 100, h: 54, value: "SGLT1", sublabel: "Na⁺ + glicose", accent: "cobalt" }, sgltOn);
      node("glut2", { x: 610, y: 94, w: 96, h: 54, value: "GLUT2", sublabel: "glicose", accent: "teal" }, glutOn);
      node("na_dentro", { x: 462, y: 140, w: 116, h: 46, value: `${Math.round(naIn)} mEq/L`, sublabel: "Na⁺ na célula", accent: "orange" }, true);
      node("atp", { x: 340, y: 180, w: 104, h: 50, value: "ATP", sublabel: "→ ADP + Pi", accent: "gold" }, pumpOn);
      node("bomba", { x: 488, y: 216, w: 144, h: 58, value: "Bomba", sublabel: "Na⁺/K⁺-ATPase", accent: "orange" }, pumpOn);
      node("na_fora", { x: 495, y: 300, w: 50, h: 28, value: "Na⁺", accent: "orange" }, pumpOn);
      node("k_fora", { x: 575, y: 300, w: 50, h: 28, value: "K⁺", accent: "orange" }, pumpOn);
      node("sangue", { x: 770, y: 60, w: 160, h: 110, value: "Sangue", sublabel: "capilares", accent: "ember" }, true);
      node("lacteo", { x: 770, y: 190, w: 160, h: 60, value: "Linfa", sublabel: "vaso linfático", accent: "cobalt" }, true);

      const pipe = (id, from, to, active, accent, extra = {}) =>
        stage.flowPipe(id, { from, to, active: active && on(id), accent, ...extra });
      pipe("p_lumen", [140, 121], [196, 121], sgltOn, "cobalt", { rate: gradient });
      pipe("p_sglt_na", [296, 136], [462, 163], sgltOn, "orange", { rate: gradient });
      // O rótulo "glicose" fica no tubo curto do GLUT2 ao sangue: no meio do tubo longo, a linha da chamada do passo 3
      // (âncora no meio de p_glc) e a do passo 5 cortariam o texto.
      pipe("p_glc", [296, 121], [610, 121], glutOn, "teal", { rate: glutRate });
      pipe("p_glut2", [706, 121], [770, 121], glutOn, "teal", { rate: glutRate, label: "glicose" });
      pipe("p_atp", [444, 212], [488, 240], pumpOn, "gold", { rate: 0.8 }); // o ATP vira ADP + Pi na bomba
      // Bomba: Na⁺ sai (desce) e K⁺ entra (sobe), os dois passando pelo nó. Nenhum tubo de glicose passa por ela.
      pipe("p_na", [520, 186], [520, 300], pumpOn, "orange", { rate: 0.8 });
      pipe("p_k", [600, 300], [600, 168], pumpOn, "orange", { rate: 0.8 });

      // A curva cresce com o tempo sem precisar dele: a glicose no sangue nunca diminui no modelo (em nenhum nível),
      // então o trecho já percorrido é o prefixo da curva do nível até o valor de agora (sim.bloodPct).
      const full = CURVES[level];
      const now = Math.max(0, num(sim.bloodPct, 0)) + 1e-6;
      const k = full.findIndex(([, y]) => y > now);
      const traced = k < 0 ? full : full.slice(0, k);
      if (k > 0) {
        const [x0, y0] = full[k - 1], [x1, y1] = full[k];
        traced.push([x0 + ((now - y0) / (y1 - y0)) * (x1 - x0), now]);
      }
      stage.plot("curva", {
        // Embaixo à esquerda, ao lado das saídas da bomba: mais baixo, a legenda do player cobriria o eixo.
        x: 80, y: 300, w: 360, h: 75,
        // No nível 3 a tracejada coincide com a sólida: só aparece (e só é citada) abaixo dele.
        eyebrow: level < 3 ? "Modelo ilustrativo · tracejado: bomba funciona o curso todo" : "Modelo ilustrativo",
        xDomain: [0, 80], yDomain: [0, 100],
        xTicks: [0, 20, 40, 60, 80], yTicks: [0, 50, 100],
        xLabel: "tempo (s) · 20, 40, 60 = 1/3, 2/3, 3/3 do curso", yLabel: "Glicose no sangue (%)",
        series: [
          ...(level < 3 ? [{ id: "referencia", points: CURVES[3], style: "ghost" }] : []),
          { id: "absorvida", points: traced, accent: "ember" },
        ],
      });

      stage.removeMissing([...NODES, ...PIPES, "curva"]);
      stage.render(safeDt);
      // A curva anda em y com mola. Se entre dois quadros a glicose no sangue salta (quadros lentos, troca de controle
      // ou de cenário), quadros extras a assentam já, para a ponta da curva bater com a telemetria (armadilha 33).
      // Troca de passo fica de fora.
      const jump = step?.step === lastStep && lastNow !== null && Math.abs(now - lastNow) > 2;
      if (jump || (step?.step === lastStep && level !== lastLevel)) for (let i = 0; i < 10; i++) stage.render(0.1);
      lastNow = now;
      lastStep = step?.step;
      lastLevel = level;
    },
  };
}

globalThis.STUDIO_SCENE = { mount };
