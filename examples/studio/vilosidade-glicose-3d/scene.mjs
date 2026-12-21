import * as THREE from "three";
import {
  baseMount,
  boxPlate,
  createClayMaterial,
  createStudioStage,
  createSurfaceMaterial,
  cutawayCylinder,
  loftedShell,
  pipe,
  strutBatch,
} from "../../../src/studio/engine-a.ts";
import { LIMITS } from "./model.mjs";

// Patamar da glicose na célula com a bomba funcionando: (100 / courseSeconds) / k, com k = 0,5/s (GLUT2_PER_SECOND do modelo).
const PLATEAU = 100 / LIMITS.courseSeconds / 0.5;

/**
 * VERIFIED_ARCHITECTURE — vilosidade intestinal e enterócito em corte (Lição 4).
 * Fonte: Guyton & Hall, Tratado de Fisiologia Médica, 14ª ed. pt-BR, cap. 66 (PDF convertido de EPUB,
 * sem paginação impressa: páginas do PDF). Linhas do fact-sheet entre parênteses.
 *   - Vilosidades projetam-se "cerca de 1 milímetro" da mucosa (G12, p. 3640).
 *   - Borda em escova: "até 1.000 microvilosidades" por célula, cada uma com 1 µm de comprimento e 0,1 µm
 *     de diâmetro (G13, p. 3640) → MV_LEN / MV_R guardam a razão 10:1 entre comprimento e diâmetro.
 *   - SGLT1 na borda em escova (membrana apical) traz Na⁺ e glicose juntos (G3, G4, p. 3654); GLUT2 na
 *     membrana basolateral faz difusão facilitada da glicose para o sangue (G5, p. 3654–3655); a Na⁺/K⁺-ATPase
 *     basolateral mantém o Na⁺ de dentro baixo (G8, p. 3645–3646; G10, p. 3647).
 *   - Bomba: 3 Na⁺ para fora e 2 K⁺ para dentro por ciclo (Guyton cap. 4, G21–G22, p. 287–288; Lehninger
 *     Fig. 11-43, L6, p. 417). As partículas da bomba saem em grupos de 3 Na⁺ e 2 K⁺.
 *   - Na⁺ por glicose no SGLT1: Guyton 1:1 (G3, G25), Lehninger 2:1 (L2, L6). Divergência (ruling R2): o
 *     desenho não fixa a contagem (ver a linha do SGLT1 abaixo).
 *   - A bomba não move glicose: nenhuma partícula de glicose passa por ela (G6; Lehninger L1, L5).
 *   - Vilosidade: vaso linfático lácteo central e sistema vascular para o sangue portal (G28, p. 3641). O texto não
 *     localiza os capilares sanguíneos; o desenho segue a Fig. 66.6 (lácteo no centro, capilares em volta).
 *   - SGLT1 não leva Na⁺ sem glicose (G3, G26): cada passagem de Na⁺ cai numa janela curta em torno de uma glicose,
 *     com 1 ou 2 Na⁺ sorteados (sem proporção fixa, R2).
 * Exageros declarados (ilustrativos, não medidos): o enterócito aparece ampliado ao lado da vilosidade, fora
 * de escala com ela (as duas escalas não cabem numa cena); transportadores muito maiores que proteínas reais;
 * 36 microvilosidades no corte em vez de até 1.000 por célula; SGLT1 desenhado na membrana apical entre as
 * microvilosidades; número, tamanho e velocidade das partículas; vaso logo abaixo da célula, com um pequeno vão (espaço intersticial).
 * Ritmo no tempo: ilustrativo (model.mjs, LIMITS.courseSeconds e naRiseSeconds).
 */

// ---- Vilosidade (visão geral), em pé ao longo de +Y ----
const VX = -2.45; // eixo da vilosidade
const V_BASE = -1.95;
const V_LEN = 3.5;
const V_R = 0.62;

// ---- Enterócito ampliado (corte), ao lado ----
const CX0 = 0.2;
const CX1 = 2.8;
const CW = CX1 - CX0;
const CY_TOP = 0.9; // membrana apical
const CY_BOT = -1.0; // membrana basal
const CD = 1.0; // profundidade (z de -0,5 a 0,5)
const MEM = 0.08; // espessura das membranas (exagerada)
const MV_LEN = 0.56;
const MV_R = 0.028; // razão 10:1 (G13)
const LANE_Z = 0.3; // plano dos transportadores, perto do corte
const X_SGLT = 2.35; // perto da ponta direita da borda em escova: o rótulo ("right") fica fora da célula
const X_GLUT = 0.9;
const X_PUMP = 2.22;
const CAP_R = 0.18;
// capilar logo abaixo da membrana basolateral; o vão (espaço intersticial) leva a glicose do GLUT2 ao vaso e dá lugar
// ao rótulo do GLUT2 sem cobrir a célula nem o vaso.
const CAP_Y = -1.04 - 0.45 - CAP_R;
const CAP_Z = 0.15;
const LUMEN_Y0 = 1.62;
const LUMEN_Y1 = 2.2;

const CAMERA_PRESETS = {
  geral: { position: [1.9, 1.7, 15.5], target: [0.1, -0.65, 0], zoom: 1.0 },
  // celula: a célula fica à direita do centro, longe do cartão do desafio (armadilha 35).
  celula: { position: [2.2, 1.75, 13.5], target: [0.55, -0.15, 0], zoom: 1.0 },
  // desafio: o cenário inteiro à direita do cartão do desafio, que cobre o canto superior esquerdo (armadilha 35).
  desafio: { position: [0.6, 1.8, 16.5], target: [-0.9, -0.3, 0], zoom: 1.0 },
  // apical: lúmen e célula inteiros acima da legenda e do dock.
  apical: { position: [2.22, 1.24, 14.38], target: [1.5, -0.5, 0], zoom: 1.0 },
  // sglt1: o mesmo quadro do apical (passo SGLT1); só a versão retrato muda (legenda mais alta nesse passo).
  sglt1: { position: [2.22, 1.24, 14.38], target: [1.5, -0.5, 0], zoom: 1.0 },
  // basal: célula, GLUT2, bomba e o vaso inteiros acima da legenda.
  basal: { position: [2.32, 0.85, 14.70], target: [1.3, -0.51, 0], zoom: 1.0 },
};
// Tela em retrato (celular): a legenda ocupa a metade de baixo; o mesmo enquadramento, transladado para cima
// (alvo e câmera descem juntos), deixa o conjunto entre a telemetria e a legenda. Medido com seal/overlap-3d.mjs.
// O passo do desafio não tem versão retrato: no celular o cartão e a legenda cobrem a tela (armadilha 30).
// [dx, dy]: alvo e câmera vão dx para a esquerda (a cena anda para a direita) e dy para baixo (a cena sobe).
// sglt1: a cena vai para a esquerda e a câmera recua (k) para o rótulo do SGLT1 ("right") caber à direita da
// célula; o rótulo do lúmen some no retrato (getCalloutPos).
// [dx, dy, k]: k afasta a câmera (k > 1) na mesma direção.
const RETRATO_DESCE = { geral: [2.3, 1.5, 1.4], apical: [0, 0.3, 1], sglt1: [-1.8, 0.8, 1.2], basal: [0, 1.45, 1] };
for (const [name, [dx, dy, k]] of Object.entries(RETRATO_DESCE)) {
  const c = CAMERA_PRESETS[name];
  const t = [c.target[0] - dx, c.target[1] - dy, c.target[2]];
  CAMERA_PRESETS[`${name}_retrato`] = {
    position: [0, 1, 2].map((i) => t[i] + (c.position[i] - c.target[i]) * k),
    target: t,
    zoom: c.zoom,
  };
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function retint(group, mat) {
  group.traverse((o) => {
    if (o instanceof THREE.Mesh) o.material = mat;
  });
  return group;
}

// Corte da vilosidade: arco de 270° aberto para a câmera (+Z), afinando até a ponta.
function villusShell() {
  const arc = (r) => {
    const pts = [];
    const n = 22;
    for (let i = 0; i <= n; i++) {
      const a = ((135 + (i / n) * 270) * Math.PI) / 180;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    return pts;
  };
  const shell = loftedShell({
    stations: [
      { x: 0, points: arc(V_R) },
      { x: V_LEN * 0.45, points: arc(V_R * 0.97) },
      { x: V_LEN * 0.8, points: arc(V_R * 0.86) },
      { x: V_LEN * 0.93, points: arc(V_R * 0.6) },
      { x: V_LEN, points: arc(V_R * 0.18) },
    ],
    closed: false,
    wallThickness: 0.16,
    capEnds: true,
    subdivisions: 4,
    tone: "clayLight",
    tintHex: 0xead2c4,
    roughness: 0.7,
    edgeThresholdDeg: 60,
  });
  shell.rotation.z = Math.PI / 2; // +X → +Y
  shell.position.set(VX, V_BASE, 0);
  return shell;
}

// Grupo de partículas fixas (com deriva lenta) das quais só as primeiras `n` aparecem.
function pool(parent, geo, mat, homes, rand) {
  const inst = new THREE.InstancedMesh(geo, mat, homes.length);
  inst.frustumCulled = false;
  inst.castShadow = true;
  parent.add(inst);
  return { inst, homes, ph: homes.map(() => rand() * 6.28), shown: 0 };
}

// Partículas em trânsito por um caminho (polilinha), com nascimento e fim suaves.
function stream(parent, geo, mat, max) {
  const inst = new THREE.InstancedMesh(geo, mat, max);
  inst.frustumCulled = false;
  inst.castShadow = true;
  parent.add(inst);
  return { inst, slots: Array.from({ length: max }, () => ({ alive: false, t: 0, dur: 1, path: null, spin: 0 })) };
}

const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();
const tmpS = new THREE.Vector3();
const tmpP = new THREE.Vector3();

function spawn(s, path, dur) {
  const slot = s.slots.find((x) => !x.alive);
  if (!slot) return;
  slot.alive = true;
  slot.t = 0;
  slot.dur = dur;
  slot.path = path.map((p) => new THREE.Vector3(...p));
  slot.spin = Math.random() * 6.28;
}

function along(path, u, out) {
  let total = 0;
  for (let i = 1; i < path.length; i++) total += path[i].distanceTo(path[i - 1]);
  let d = u * total;
  for (let i = 1; i < path.length; i++) {
    const seg = path[i].distanceTo(path[i - 1]);
    if (d <= seg || i === path.length - 1) return out.copy(path[i - 1]).lerp(path[i], seg > 0 ? Math.min(1, d / seg) : 1);
    d -= seg;
  }
  return out.copy(path[path.length - 1]);
}

function stepStream(s, dt, spinAxis) {
  for (let i = 0; i < s.slots.length; i++) {
    const sl = s.slots[i];
    if (!sl.alive) {
      s.inst.setMatrixAt(i, ZERO);
      continue;
    }
    sl.t += dt;
    if (sl.t >= sl.dur) {
      sl.alive = false;
      s.inst.setMatrixAt(i, ZERO);
      continue;
    }
    const u = sl.t / sl.dur;
    along(sl.path, u, tmpP);
    const fade = Math.min(1, u / 0.08, (1 - u) / 0.14);
    tmpS.setScalar(Math.max(0.001, fade));
    sl.spin += dt * 0.8;
    tmpQ.setFromEuler(tmpE.set(spinAxis ? Math.PI / 2 : 0, 0, spinAxis ? sl.spin : 0));
    tmpM.compose(tmpP, tmpQ, tmpS);
    s.inst.setMatrixAt(i, tmpM);
  }
  s.inst.instanceMatrix.needsUpdate = true;
}

function stepPool(p, n, elapsed, spin) {
  for (let i = 0; i < p.homes.length; i++) {
    if (i >= n) {
      p.inst.setMatrixAt(i, ZERO);
      continue;
    }
    const h = p.homes[i];
    tmpP.set(h[0] + 0.04 * Math.sin(elapsed * 0.7 + p.ph[i]), h[1] + 0.04 * Math.cos(elapsed * 0.6 + p.ph[i] * 1.3), h[2]);
    tmpQ.setFromEuler(tmpE.set(spin ? Math.PI / 2 : 0, 0, spin ? elapsed * 0.3 + p.ph[i] : 0));
    tmpS.setScalar(1);
    tmpM.compose(tmpP, tmpQ, tmpS);
    p.inst.setMatrixAt(i, tmpM);
  }
  p.inst.instanceMatrix.needsUpdate = true;
}

export function mount(canvas, ctx = {}) {
  const stage = createStudioStage(canvas, {
    theme: ctx.theme === "dark" ? "dark" : "light",
    frustumSize: 6.4,
    cameraMode: "telephoto",
    fov: 26,
    gtao: true,
    gtaoIntensity: 0.5,
    gtaoRadius: 0.22,
    cameraPresets: CAMERA_PRESETS,
    initialCamera: "geral",
    pixelRatioCap: 2,
  });
  stage.root.add(baseMount({ y: -2.25, radius: 4.2 }));
  const rand = mulberry32(20261220);

  // 1. VILOSIDADE — corte da vilosidade sobre a mucosa + marca do enterócito ampliado e linhas de zoom.
  const villus = new THREE.Group();
  villus.name = "part_vilosidade";
  villus.add(villusShell());
  const mucosa = boxPlate({ w: 2.3, h: 0.22, d: 1.7, tone: "clayLight", tintHex: 0xe2c6b6, bevel: 0.04 });
  mucosa.position.set(VX, V_BASE - 0.11, 0);
  villus.add(mucosa);
  const mark = boxPlate({ w: 0.08, h: 0.26, d: 0.2, tone: "clayDark", bevel: 0.02 });
  const MARK = [VX + V_R * 0.92, 0.35, 0.22];
  mark.position.set(...MARK);
  villus.add(mark);
  const wedge = strutBatch({
      segments: [
        { from: [MARK[0] + 0.04, MARK[1] + 0.13, MARK[2]], to: [CX0 - 0.05, CY_TOP + MEM, 0.5] }, // canto superior da célula
        { from: [MARK[0] + 0.04, MARK[1] - 0.13, MARK[2]], to: [CX0 - 0.05, CY_BOT - MEM, 0.5] },
      ],
      r: 0.008,
      tone: "clayDark",
  });
  wedge.userData.segments = [
    [[MARK[0] + 0.04, MARK[1] + 0.13, MARK[2]], [CX0 - 0.05, CY_TOP + MEM, 0.5]],
    [[MARK[0] + 0.04, MARK[1] - 0.13, MARK[2]], [CX0 - 0.05, CY_BOT - MEM, 0.5]],
  ]; // lido pelo teste de sobreposição (seal/overlap-3d.mjs)
  wedge.name = "cunha_zoom";
  villus.add(wedge);
  // Lácteo central (vaso linfático de fundo cego), no eixo da vilosidade, à frente dos capilares.
  const LACT_TOP = 0.95;
  const lacteal = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.1, LACT_TOP - V_BASE, 6, 16),
    createSurfaceMaterial("clayLight", { tintHex: 0xf0dfae, roughness: 0.5 }),
  );
  lacteal.position.set(VX, (LACT_TOP + V_BASE) / 2, 0.06);
  lacteal.castShadow = true;
  lacteal.receiveShadow = true;
  villus.add(lacteal);
  stage.registerPart("vilosidade", villus, { anchor: [VX + 0.1, 0.45, 0.12], accent: "gold" });

  // 2. CAPILAR — capilares sanguíneos em volta do lácteo (alça + ligações por trás dele) + vaso sob o enterócito
  // ampliado (aberto para a câmera).
  const capMat = createSurfaceMaterial("clayLight", { tintHex: 0xc65a52, roughness: 0.55 });
  const cap = new THREE.Group();
  cap.name = "part_capilar";
  const CL = 0.34; // afastamento dos ramos em relação ao eixo
  cap.add(
    retint(
      pipe({
        points: [
          [VX - CL, V_BASE, -0.12],
          [VX - CL, 0.7, -0.12],
          [VX - 0.18, 1.12, -0.12],
          [VX, 1.18, -0.12],
          [VX + 0.18, 1.12, -0.12],
          [VX + CL, 0.7, -0.12],
          [VX + CL, V_BASE, -0.12],
        ],
        r: 0.06,
        flanges: false,
      }),
      capMat,
    ),
  );
  for (const y of [-1.1, -0.35, 0.4]) {
    cap.add(
      retint(
        pipe({ points: [[VX - CL, y, -0.12], [VX, y + 0.08, -0.3], [VX + CL, y, -0.12]], r: 0.035, flanges: false }),
        capMat,
      ),
    );
  }
  // Vaso sob o enterócito: tubo redondo em U, logo abaixo do lado basolateral (a glicose do GLUT2 entra nele);
  // as duas pontas descem para a base, longe da bomba (X_PUMP) e do Na⁺/K⁺ que ela troca.
  const vaso = retint(
      pipe({
        points: [
          [CX0 - 0.75, -2.2, -0.55],
          [CX0 - 0.7, CAP_Y - 0.3, -0.1],
          [CX0 - 0.35, CAP_Y, CAP_Z],
          [X_GLUT + 0.35, CAP_Y, CAP_Z],
          [X_GLUT + 0.7, CAP_Y - 0.3, -0.1],
          [X_GLUT + 0.75, -2.2, -0.55],
        ],
        r: CAP_R,
        flanges: false,
      }),
      capMat,
  );
  vaso.name = "capilar_vaso"; // nome lido pelo teste de sobreposição (seal/overlap-3d.mjs)
  cap.add(vaso);
  stage.registerPart("capilar", cap, { anchor: [VX - CL, 0.1, -0.06], accent: "ember" });

  // 3. MEMBRANAS — apical (topo) e basolateral (base, laterais e fundo do corte).
  const apical = new THREE.Group();
  apical.name = "part_membrana_apical";
  const apPlate = boxPlate({ w: CW, h: MEM, d: CD, tone: "clayMid", bevel: 0.02 });
  apPlate.position.set((CX0 + CX1) / 2, CY_TOP, 0);
  apical.add(apPlate);
  stage.registerPart("membrana_apical", apical, { anchor: [CX1 - 0.25, CY_TOP + MEM / 2, CD / 2], accent: "gold" });

  const basal = new THREE.Group();
  basal.name = "part_membrana_basal";
  const bot = boxPlate({ w: CW, h: MEM, d: CD, tone: "clayMid", bevel: 0.02 });
  bot.position.set((CX0 + CX1) / 2, CY_BOT, 0);
  const H = CY_TOP - CY_BOT;
  const left = boxPlate({ w: MEM, h: H, d: CD, tone: "clayMid", bevel: 0.02 });
  left.position.set(CX0, (CY_TOP + CY_BOT) / 2, 0);
  const right = boxPlate({ w: MEM, h: H, d: CD, tone: "clayMid", bevel: 0.02 });
  right.position.set(CX1, (CY_TOP + CY_BOT) / 2, 0);
  // Fundo do corte com cor travada: o foco na membrana basolateral não pinta a célula inteira.
  const back = boxPlate({ w: CW, h: H, d: 0.04, tone: "clayLight", lockColor: true, bevel: 0.01 });
  back.position.set((CX0 + CX1) / 2, (CY_TOP + CY_BOT) / 2, -CD / 2);
  back.traverse((o) => (o.receiveShadow = false)); // sem manchas de sombra no fundo liso
  basal.add(bot, left, right, back);
  stage.registerPart("membrana_basal", basal, { anchor: [CX1 + MEM / 2, CY_BOT + 0.45, CD / 2], accent: "gold" });

  // 4. MICROVILOSIDADES — borda em escova (bem menos que as até 1.000 por célula), razão 10:1.
  const mvPart = new THREE.Group();
  mvPart.name = "part_microvilosidades";
  const mvGeo = new THREE.CapsuleGeometry(MV_R, MV_LEN - 2 * MV_R, 4, 10);
  const mvHomes = [];
  for (let iz = 0; iz < 3; iz++) {
    for (let ix = 0; ix < 13; ix++) {
      const x = CX0 + 0.14 + ix * ((CW - 0.28) / 12);
      const z = -0.32 + iz * 0.31;
      if (z > 0.1 && Math.abs(x - X_SGLT) < 0.3) continue; // vão do SGLT1
      mvHomes.push([x, CY_TOP + MEM / 2 + MV_LEN / 2, z]);
    }
  }
  const mvInst = new THREE.InstancedMesh(mvGeo, createClayMaterial("clayMid", { roughness: 0.6 }), mvHomes.length);
  mvHomes.forEach((h, i) => {
    tmpM.makeTranslation(h[0], h[1], h[2]);
    mvInst.setMatrixAt(i, tmpM);
  });
  mvInst.castShadow = true;
  mvInst.receiveShadow = true;
  mvPart.add(mvInst);
  stage.registerPart("microvilosidades", mvPart, { anchor: [CX0 + 0.14 + 8 * ((CW - 0.28) / 12), CY_TOP + MEM / 2 + MV_LEN, 0.3], accent: "teal" });

  // 5. TRANSPORTADORES — formas simples, ampliadas.
  const sglt = new THREE.Group();
  sglt.name = "part_sglt1";
  const sgBody = boxPlate({ w: 0.42, h: 0.34, d: 0.3, tone: "clayLight", tintHex: 0x8fb0ef, bevel: 0.07 });
  sgBody.position.set(X_SGLT, CY_TOP, LANE_Z);
  sglt.add(sgBody);
  // âncora na face direita, abaixo da membrana apical: o rótulo ("right") fica à direita da célula, e a linha dele
  // não corre junto da borda da membrana.
  stage.registerPart("sglt1", sglt, { anchor: [X_SGLT + 0.21, CY_TOP - 0.12, LANE_Z + 0.1], accent: "cobalt" });

  const glut = new THREE.Group();
  glut.name = "part_glut2";
  const gl = retint(
    // anel mais longo para baixo: atravessa a membrana e desce até o meio do vão, onde fica o ponto do rótulo
    cutawayCylinder({ x0: -0.3, length: 0.47, rOuter: 0.17, rInner: 0.08, openDeg: 0, segments: 32 }),
    createSurfaceMaterial("clayLight", { tintHex: 0x7cc8bd, roughness: 0.6 }),
  );
  gl.rotation.z = Math.PI / 2; // eixo do poro na vertical
  gl.position.set(X_GLUT, CY_BOT, LANE_Z);
  glut.add(gl);
  // âncora logo abaixo do anel de baixo: o rótulo ("left") fica no vão entre a célula e o vaso.
  stage.registerPart("glut2", glut, { anchor: [X_GLUT - 0.17, CY_BOT - 0.255, LANE_Z + 0.1], accent: "teal" });

  const pump = new THREE.Group();
  pump.name = "part_bomba";
  const pumpMat = createSurfaceMaterial("clayLight", { tintHex: 0xeaa27a, roughness: 0.6 });
  const pumpBody = retint(boxPlate({ w: 0.56, h: 0.4, d: 0.34, bevel: 0.08 }), pumpMat);
  pumpBody.position.set(X_PUMP, CY_BOT, LANE_Z);
  const gate = retint(boxPlate({ w: 0.42, h: 0.1, d: 0.26, bevel: 0.04 }), pumpMat);
  const gatePivot = new THREE.Group();
  gatePivot.position.set(X_PUMP, CY_BOT + 0.25, LANE_Z);
  gatePivot.add(gate);
  pump.add(pumpBody, gatePivot);
  stage.registerPart("bomba", pump, { anchor: [X_PUMP + 0.24, CY_BOT - 0.12, LANE_Z + 0.17], accent: "orange" });

  // 6. PARTÍCULAS — cores fixas (lockColor) para serem reconhecidas em qualquer passo.
  const naMat = createSurfaceMaterial("clayLight", { tintHex: 0x2f6fe0, roughness: 0.35, lockColor: true });
  const kMat = createSurfaceMaterial("clayLight", { tintHex: 0x9b5de5, roughness: 0.35, lockColor: true });
  const glcMat = createSurfaceMaterial("clayLight", { tintHex: 0xe2a12a, roughness: 0.4, lockColor: true });
  const naGeo = new THREE.SphereGeometry(0.045, 14, 10);
  const kGeo = new THREE.SphereGeometry(0.058, 14, 10);
  const glcGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.04, 6); // anel hexagonal da glicose

  // Lúmen: uma glicose fixa marca o lugar do callout "Glicose no lúmen" (fica enquanto houver glicose no lúmen);
  // as outras partículas guardam uma distância mínima entre si para não se atravessarem.
  const GLC_MARK = [CX1 - 0.25, LUMEN_Y1 - 0.25, 0.3]; // ponta direita do lúmen: o rótulo ("right") fica fora dele
  const lumenTaken = [GLC_MARK];
  const inLumen = () => {
    let p;
    for (let k = 0; k < 40; k++) {
      p = [CX0 + 0.15 + rand() * (CW - 0.3), LUMEN_Y0 + rand() * (LUMEN_Y1 - LUMEN_Y0), -0.3 + rand() * 0.75];
      if (lumenTaken.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > 0.24)) break;
    }
    lumenTaken.push(p);
    return p;
  };
  const inCell = (x0, x1) => [x0 + rand() * (x1 - x0), CY_BOT + 0.25 + rand() * (H - 0.5), -0.3 + rand() * 0.7];

  const naPart = new THREE.Group();
  naPart.name = "part_na";
  const naLumen = pool(naPart, naGeo, naMat, Array.from({ length: 16 }, inLumen), rand);
  const naCell = pool(naPart, naGeo, naMat, Array.from({ length: 16 }, () => inCell(CX0 + 0.2, CX1 - 0.2)), rand);
  const naSglt = stream(naPart, naGeo, naMat, 12);
  const naPump = stream(naPart, naGeo, naMat, 12);
  stage.registerPart("na", naPart, { anchor: [1.95, -0.15, 0.3], accent: "cobalt" });

  const kPart = new THREE.Group();
  kPart.name = "part_k";
  const kPump = stream(kPart, kGeo, kMat, 8);
  stage.registerPart("k", kPart, { anchor: [X_PUMP + 0.12, CY_BOT - 0.42, LANE_Z + 0.15], accent: "ember" });

  const glcPart = new THREE.Group();
  glcPart.name = "part_glicose";
  const glcLumen = pool(glcPart, glcGeo, glcMat, [GLC_MARK, ...Array.from({ length: 17 }, inLumen)], rand);
  // Glicose na célula só na metade esquerda, longe da bomba.
  const glcCell = pool(glcPart, glcGeo, glcMat, Array.from({ length: 8 }, () => inCell(CX0 + 0.25, 1.55)), rand);
  const glcSglt = stream(glcPart, glcGeo, glcMat, 10);
  const glcGlut = stream(glcPart, glcGeo, glcMat, 20);
  stage.registerPart("glicose", glcPart, { anchor: GLC_MARK, accent: "gold" });

  // Caminhos (o da glicose nunca passa pela bomba, em X_PUMP).
  const NA_IN = [
    [X_SGLT - 0.09, LUMEN_Y0 + 0.25, LANE_Z],
    [X_SGLT - 0.09, CY_TOP + 0.2, LANE_Z],
    [X_SGLT - 0.09, CY_TOP - 0.25, LANE_Z],
    [X_SGLT - 0.45, CY_TOP - 0.65, LANE_Z - 0.1],
  ];
  const GLC_IN = [
    [X_SGLT + 0.09, LUMEN_Y0 + 0.25, LANE_Z],
    [X_SGLT + 0.09, CY_TOP + 0.2, LANE_Z],
    [X_SGLT + 0.09, CY_TOP - 0.25, LANE_Z],
    [X_SGLT - 0.6, CY_TOP - 0.7, LANE_Z - 0.1],
  ];
  const GLC_OUT = [
    [X_GLUT + 0.05, CY_BOT + 0.45, LANE_Z - 0.05],
    [X_GLUT, CY_BOT + 0.2, LANE_Z],
    [X_GLUT, CAP_Y + CAP_R + 0.05, LANE_Z],
    [X_GLUT - 0.05, CAP_Y, CAP_Z], // entra no vaso e some dentro dele
  ];
  const NA_OUT = [
    [X_PUMP - 0.12, CY_BOT + 0.6, LANE_Z],
    [X_PUMP - 0.12, CY_BOT + 0.15, LANE_Z],
    [X_PUMP - 0.12, CY_BOT - 0.25, LANE_Z],
    [X_PUMP - 0.42, CY_BOT - 0.34, LANE_Z + 0.25], // fica no espaço entre a célula e o vaso
  ];
  const K_IN = [
    [X_PUMP + 0.44, CY_BOT - 0.34, LANE_Z + 0.25], // vem do espaço entre a célula e o vaso, não do sangue
    [X_PUMP + 0.13, CY_BOT - 0.25, LANE_Z],
    [X_PUMP + 0.13, CY_BOT + 0.15, LANE_Z],
    [X_PUMP + 0.25, CY_BOT + 0.65, LANE_Z - 0.1],
  ];

  // ---- estado animado ----
  let elapsed = 0;
  let glcAcc = 0;
  let outAcc = 0;
  let pumpPhase = 0;
  let gateTilt = 0;
  let glcNext = 0.6 + rand() * 0.7;
  const queue = []; // partículas com pequeno atraso (bomba no ciclo; Na⁺ em volta de cada glicose no SGLT1)
  const ease = (cur, target, k, dt) => cur + (target - cur) * (1 - Math.exp(-k * dt));
  const shown = { naCell: 6, glcLumen: 18, glcCell: 0 };

  const ANCORA_RETRATO = {
    glut2: [X_GLUT - 0.17, CY_BOT + 0.16, LANE_Z + 0.1], // acima da membrana: a linha não corre na borda dela
    // passo 0: rótulo dos capilares em cima (âncora no topo da alça), o do lácteo embaixo (âncora no meio do lácteo);
    // a cena anda para a direita (geral, dx) e os dois rótulos ficam à esquerda da marca da cunha
    vilosidade: [VX, -0.45, 0.12],
    capilar: [VX, 1.18, -0.12],
    // microvilosidades da esquerda, a meia altura: o rótulo vai para a esquerda, longe do rótulo da membrana
    microvilosidades: [CX0 + 0.14 + 3 * ((CW - 0.28) / 12), CY_TOP + MEM / 2 + 0.2, 0.3],
    // membrana à esquerda do SGLT1: a linha até o rótulo (preso à margem direita) sai em diagonal, e não colada
    // na borda do SGLT1 nem entre as microvilosidades
    membrana_apical: [1.95, CY_TOP + MEM / 2, CD / 2],
  };
  const isPortrait = () => (canvas.clientHeight || 0) > (canvas.clientWidth || 1) * 1.2;
  const pickPreset = (name) => (isPortrait() && RETRATO_DESCE[name] ? `${name}_retrato` : name);
  let camAsked = null;
  let camPortrait = false;

  return {
    engineKind: "A",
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
      camAsked = [preset || "geral", zoom];
      camPortrait = isPortrait();
      stage.goToCamera(pickPreset(camAsked[0]), zoom);
    },
    resetCamera() {
      stage.resetCamera();
    },
    setTheme(theme) {
      stage.setTheme(theme === "dark" ? "dark" : "light");
    },
    resize() {
      stage.resize();
      // girou o celular: refaz o enquadramento do passo na orientação nova
      if (camAsked && isPortrait() !== camPortrait) {
        camPortrait = isPortrait();
        stage.goToCamera(pickPreset(camAsked[0]), camAsked[1]);
      }
    },
    getCalloutPos(targetId) {
      // Retrato: o vão entre a célula e o vaso tem menos px que a altura do rótulo; o ponto do GLUT2 sobe para o anel
      // de cima e o rótulo ("left") fica ao lado da célula, acima do vaso.
      // Outros pontos descem um pouco no retrato para os rótulos ficarem abaixo da faixa dos passos.
      // Retrato, passo SGLT1: o rótulo secundário "Glicose no lúmen" não cabe ao lado do lúmen e é ocultado.
      if (targetId === "glicose" && isPortrait()) return { x: 0, y: 0, visible: false };
      const alt = isPortrait() ? ANCORA_RETRATO[targetId] : null;
      if (alt) {
        const r = canvas.getBoundingClientRect();
        tmpP.set(alt[0], alt[1], alt[2]).project(stage.camera);
        return { x: ((tmpP.x + 1) / 2) * r.width, y: ((1 - tmpP.y) / 2) * r.height, visible: tmpP.z >= -1 && tmpP.z <= 1 };
      }
      return stage.projectAnchor(targetId);
    },
    update(dt, sim = {}, params = {}, step = null) {
      const safeDt = Number.isFinite(dt) ? Math.max(0, Math.min(dt, 0.1)) : 0.016;
      elapsed += safeDt;
      const num = (v, d) => (Number.isFinite(v) ? v : d);
      const gradient = Math.max(0, Math.min(1, num(sim.gradient, 1)));
      const lumenPct = Math.max(0, num(sim.lumenPct, 100));
      const cellPct = Math.max(0, num(sim.cellPct, 0));
      const naIn = num(sim.naInMEq, LIMITS.naInPumpMEq);
      const pumpOn = sim.pumpOn !== false;
      // Passo "GLUT2" (índice 4): o curso recomeça vazio a cada passo, e a foto cai ~1,4 s depois da entrada, com a
      // célula ainda quase sem glicose. Enquanto a glicose entra, o passo mostra a célula no patamar que o modelo
      // alcança em poucos segundos (PLATEAU = taxa de entrada / taxa do GLUT2 = (100/courseSeconds)/0,5 ≈ 3,3% com o curso de 60 s). Só o desenho; o modelo
      // e a telemetria seguem iguais (deslocamento de fase da armadilha 24).
      // Linhas de zoom só com a marca da vilosidade dentro do quadro; fora dele ficariam soltas, vindo da borda.
      const mk = stage.projectAnchor("vilosidade");
      const cw = canvas.clientWidth || 1;
      // No celular (retrato), os passos de close-up (1–4) ficam sem as linhas: não há lugar para elas e os rótulos.
      const closeUp = isPortrait() && step?.step >= 1 && step?.step <= 4;
      wedge.visible = !closeUp && Boolean(mk?.visible) && mk.x > cw * 0.04 && mk.x < cw * 0.96;
      const cellShown = step?.step === 4 && sim.state === "absorvendo" ? Math.max(cellPct, PLATEAU) : cellPct;

      // Densidades: lúmen de glicose segue lumenPct; Na⁺ de dentro segue naInMEq (16 = Na⁺ do quimo);
      // glicose na célula segue cellPct (ilustrativo: 7,5 partículas no patamar, proporcional abaixo dele).
      // Voltar a um valor maior (troca de passo/cenário, que recomeça o curso) salta; o resto desliza.
      const jump = (key, target) => {
        shown[key] = target > shown[key] + 0.5 ? target : ease(shown[key], target, 5, safeDt);
        return Math.round(shown[key]);
      };
      stepPool(naLumen, 16, elapsed, false);
      stepPool(naCell, jump("naCell", (16 * naIn) / LIMITS.naOutMEq), elapsed, false);
      stepPool(glcLumen, lumenPct <= 0 ? 0 : Math.max(1, Math.round((18 * lumenPct) / 100)), elapsed, true);
      stepPool(glcCell, jump("glcCell", Math.min(8, (cellShown / PLATEAU) * 7.5)), elapsed, true);

      // SGLT1: o ritmo segue o gradiente e para com o lúmen vazio. Cada glicose leva consigo uma janela curta
      // (0–0,3 s) em que passam 1 ou 2 Na⁺ sorteados: nunca Na⁺ sem glicose (G3, G26), nunca uma proporção fixa (R2).
      const entry = lumenPct > 0.01 ? gradient : 0;
      glcAcc += safeDt * entry;
      if (glcAcc >= glcNext) {
        glcAcc = 0;
        glcNext = 0.4 + rand() * 0.6;
        queue.push({ at: elapsed + 0.15, s: glcSglt, path: GLC_IN, dur: 1.6 });
        const nNa = rand() < 0.5 ? 1 : 2;
        for (let i = 0; i < nNa; i++) queue.push({ at: elapsed + i * 0.16 + rand() * 0.1, s: naSglt, path: NA_IN, dur: 1.6 });
      }

      // GLUT2: a glicose da célula sai para o sangue com ou sem bomba, no ritmo de cellPct (como no modelo):
      // 6 partículas/s no patamar, proporcional abaixo dele.
      outAcc += safeDt * (cellShown / PLATEAU) * 6;
      if (outAcc >= 1) {
        outAcc -= 1;
        spawn(glcGlut, GLC_OUT, 1.2);
      }

      // Bomba: enquanto funciona, um ciclo a cada 1,2 s: 3 Na⁺ saem e 2 K⁺ entram.
      if (pumpOn) {
        pumpPhase += safeDt / 1.2;
        if (pumpPhase >= 1) {
          pumpPhase -= 1;
          for (let i = 0; i < 3; i++) queue.push({ at: elapsed + i * 0.12, s: naPump, path: NA_OUT });
          for (let i = 0; i < 2; i++) queue.push({ at: elapsed + 0.05 + i * 0.14, s: kPump, path: K_IN });
        }
      }
      for (let i = queue.length - 1; i >= 0; i--) {
        if (queue[i].at <= elapsed) {
          spawn(queue[i].s, queue[i].path, queue[i].dur ?? 1.3);
          queue.splice(i, 1);
        }
      }
      gateTilt = ease(gateTilt, pumpOn ? Math.sin(pumpPhase * Math.PI * 2) * 0.22 : 0, 8, safeDt);
      gatePivot.rotation.z = gateTilt;

      stepStream(naSglt, safeDt, false);
      stepStream(glcSglt, safeDt, true);
      stepStream(glcGlut, safeDt, true);
      stepStream(naPump, safeDt, false);
      stepStream(kPump, safeDt, false);

      stage.render(safeDt);
    },
  };
}

globalThis.STUDIO_SCENE = { mount };
