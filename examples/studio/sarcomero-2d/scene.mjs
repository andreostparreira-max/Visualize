import { createEditorialStage } from "../../../src/studio/engine-c.ts";

// Sarcômero, Engine C: o ciclo da ponte cruzada em quatro estados (anel), o ATP que entra, o ADP e o Pi que saem,
// e o esquema de bandas (linha Z, banda I, banda A) que encurta. Lição irmã: examples/studio/sarcomero-3d.
const CAMERA_PRESETS = {
  hero: { x: 500, y: 290, zoom: 1.0 },
  // Passo do desafio: cena menor e deslocada para a direita, para o cartão do desafio (canto superior esquerdo,
  // 24 + 332 px) não cobrir a linha Z esquerda em 1440×900 nem em 1280×800.
  desafio: { x: 400, y: 290, zoom: 0.8 },
};

const RING = ["ciclo_solta", "ciclo_armada", "ciclo_ligada", "ciclo_golpe"];
const um = (v) => `${Number(v).toFixed(2).replace(".", ",")} µm`;

export function mount(canvas, ctx = {}) {
  const stage = createEditorialStage(canvas, {
    width: 1000,
    height: 600,
    theme: ctx.theme === "dark" ? "dark" : "light",
    cameraPresets: CAMERA_PRESETS,
    initialCamera: "hero",
  });
  let lastUm = null, lastStep = null; // para achar o salto de comprimento com o sarcômero travado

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
      const locked = sim.state === "travado";
      let phase = Number.isInteger(sim.cyclePhase) ? ((sim.cyclePhase % 4) + 4) % 4 : 0;
      // Etapa "Golpe de força" (índice 3): o destaque vai três fases adiante do modelo (a 3D usa dois, para a cabeça
      // ampliada), para que a entrada da etapa (fase 0 do modelo) já acenda o nó "golpe", como diz o título; o ciclo continua igual.
      if (!locked && step?.step === 3) phase = (phase + 3) % 4;

      // Só desenha "ativo" o que está no foco da etapa (armadilha 19).
      const focus = Array.isArray(step?.focus) ? step.focus : null;
      const on = (id) => !focus || focus.includes(id);
      // Travado: o modelo dá a fase 3 (fim do golpe, sem ATP: rigor), e o nó "Golpe de força" fica aceso.
      const isOn = (i) => phase === i;
      const sub = [
        "cabeça solta da actina",
        "ADP e Pi na cabeça",
        "cabeça presa à actina",
        locked ? "presa no fim do golpe" : "inclina e puxa a actina",
      ];
      const val = ["ATP se liga", "Armada", "Ligada", "Golpe de força"];
      // Bandas em cima (leitura de cima para baixo; no celular a narração cobre a parte de baixo). Anel: 2 x 2, sentido horário (solta, armada, ligada, golpe).
      const pos = [[420, 190], [640, 190], [640, 276], [420, 276]];
      RING.forEach((id, i) => {
        stage.stageNode(id, {
          x: pos[i][0], y: pos[i][1], w: 170, h: i < 2 ? 56 : 64,
          value: val[i], sublabel: sub[i],
          state: isOn(i) && on(id) ? "active" : "idle",
          accent: "orange",
        });
      });
      const ringPipe = (id, from, to, i) =>
        stage.flowPipe(id, { from, to, rate: 1, active: !locked && phase === i && on(id), accent: "orange" });
      ringPipe("p_sa", [590, 218], [640, 218], 0);
      ringPipe("p_al", [725, 246], [725, 276], 1);
      ringPipe("p_lg", [640, 308], [590, 308], 2);
      ringPipe("p_gs", [505, 276], [505, 246], 3);

      // ATP entra na cabeça solta; ADP e Pi saem depois da inclinação (cada um por seu caminho).
      stage.stageNode("atp", {
        x: 290, y: 178, shape: "circle", r: 40, value: "ATP", sublabel: locked ? "acabou" : "chega",
        state: !locked && phase === 0 && on("atp") ? "active" : "idle", accent: "gold",
      });
      stage.flowPipe("p_atp", { from: [370, 218], to: [420, 218], rate: 1, active: !locked && phase === 0 && on("p_atp"), accent: "gold" });
      stage.stageNode("adp", { x: 300, y: 272, w: 84, h: 34, value: "ADP", state: "idle", accent: "gold" });
      stage.stageNode("pi", { x: 300, y: 310, w: 84, h: 34, value: "Pi", state: "idle", accent: "gold" });
      stage.flowPipe("p_adp", { from: [420, 289], to: [384, 289], rate: 1, active: !locked && phase === 3 && on("p_adp"), accent: "gold" });
      stage.flowPipe("p_pi", { from: [420, 327], to: [384, 327], rate: 1, active: !locked && phase === 3 && on("p_pi"), accent: "gold" });

      // Comprimento do sarcômero.
      stage.stageNode("comprimento", {
        x: 850, y: 190, shape: "circle", r: 50, value: um(sim.sarcomereUm ?? 2.2), sublabel: "sarcômero",
        state: on("comprimento") ? "active" : "idle", accent: "cobalt",
      });

      // Esquema de bandas em escala (320 px por µm): linhas Z como barras finas nas pontas do sarcômero, banda A fixa
      // em 1,6 µm no centro, cada meia banda I = (L − 1,6)/2 entre elas. Os nomes de Z e I ficam numa fileira de
      // rótulos abaixo, ligados por linhas, porque as faixas ficam estreitas demais para texto.
      const PX = 320;
      const L = Number.isFinite(sim.sarcomereUm) ? sim.sarcomereUm : 2.2;
      const A = Number.isFinite(sim.bandaAUm) ? sim.bandaAUm : 1.6;
      const cx = 560, y = 58, h = 56, wZ = 18; // barra Z com 18 px (~0,05 µm): a faixa I começa por baixo dela
      const xL = cx - (L * PX) / 2, xR = cx + (L * PX) / 2;
      const aL = cx - (A * PX) / 2, aR = cx + (A * PX) / 2;
      const tile = (id, x, w, value, sublabel, accent, active) =>
        stage.stageNode(id, { x, y, w, h, value, sublabel, state: active && on(id) ? "active" : "idle", accent });
      // Ordem de criação = ordem de desenho: as faixas I primeiro, as barras Z por cima.
      const wI = aL - xL + wZ / 2;
      tile("i_esq", xL - wZ / 2, wI, "", undefined, "cobalt", true);
      tile("i_dir", aR, wI, "", undefined, "cobalt", true);
      tile("bandas", aL, aR - aL, "Banda A", `${um(A)} · fixa neste modelo`, "cobalt", false);
      tile("z_esq", xL - wZ / 2, wZ, "", undefined, "gold", true);
      tile("z_dir", xR - wZ / 2, wZ, "", undefined, "gold", true);

      // Rótulos: Linha Z sob a barra e Banda I sob a sua faixa; quando os dois se encostam, cada um se afasta metade.
      // No passo 0 a chamada «Linha Z» já nomeia a linha Z esquerda, e o rótulo dela fica oculto.
      const LW = 84, LH = 26, LY = 122, GAP = 6;
      const bandIds = [];
      // Cada linha desce reta do meio da sua forma (x fixo): nunca passa sob a forma vizinha nem cruza outra linha.
      // O afastamento é de no máximo LW/2, então o rótulo sempre fica sob esse x.
      const label = (id, cxLabel, value, fromX, accent, visible = true) => {
        stage.stageNode(id, { x: cxLabel - LW / 2, y: LY, w: LW, h: LH, value, state: "idle", accent, visible });
        stage.flowPipe("ld_" + id, { from: [fromX, y + h + 1], to: [fromX, LY], active: false, arrowhead: false, accent, visible });
        bandIds.push(id, "ld_" + id);
      };
      const iMidL = (xL + wZ / 2 + aL) / 2, iMidR = (aR + xR - wZ / 2) / 2; // meio da faixa I visível (fora da barra Z)
      const push = Math.max(0, (LW + GAP - (xR - iMidR)) / 2); // metade do que falta entre os centros dos dois rótulos
      const zLeftShown = step?.step !== 0;
      label("lbl_z_esq", xL - push, "Linha Z", xL, "gold", zLeftShown);
      label("lbl_i_esq", zLeftShown ? iMidL + push : iMidL, "Banda I", iMidL, "cobalt");
      label("lbl_i_dir", iMidR - push, "Banda I", iMidR, "cobalt");
      label("lbl_z_dir", xR + push, "Linha Z", xR, "gold");

      stage.removeMissing([
        ...RING, "p_sa", "p_al", "p_lg", "p_gs", "atp", "p_atp", "adp", "pi", "p_adp", "p_pi",
        "comprimento", "z_esq", "i_esq", "bandas", "i_dir", "z_dir", ...bandIds,
      ]);
      stage.render(safeDt);
      // Travado sem ATP, o comprimento salta (controle trocado depois do travamento): o Engine C anima a posição x
      // com mola, e quadros extras a assentam já, para o desenho não encurtar sem ATP. Troca de etapa fica de fora.
      const jump = locked && step?.step === lastStep && lastUm !== null && Math.abs(L - lastUm) > 0.01;
      if (jump) for (let i = 0; i < 10; i++) stage.render(0.1);
      lastUm = L;
      lastStep = step?.step;
    },
  };
}

globalThis.STUDIO_SCENE = { mount };
