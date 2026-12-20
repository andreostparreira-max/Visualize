import * as THREE from "three";
import {
  baseMount,
  boxPlate,
  buildLoftedShellGeometry,
  createClayMaterial,
  createStudioStage,
  createSurfaceMaterial,
  cutawayCylinder,
  loftedShell,
} from "../../../src/studio/engine-a.ts";
import { LIMITS } from "./model.mjs";

/**
 * VERIFIED_ARCHITECTURE — sarcômero de músculo esquelético em corte (Lição 3).
 * Fonte: Guyton & Hall, Tratado de Fisiologia Médica, 14ª ed. pt-BR, cap. 6 (PDF sem paginação
 * impressa: páginas do PDF). Linhas do fact-sheet entre parênteses.
 *   - Sarcômero = trecho entre duas linhas Z sucessivas (A8, p. 373).
 *   - Filamento de miosina ≈ 1,6 µm (A1, p. 385) → LIMITS.myosinUm; banda A desenhada com esse comprimento.
 *   - Sem cabeças numa região central de ≈ 0,2 µm (A2, p. 385–386) → BARE_HALF: a base da 1ª cabeça
 *     fica na borda dessa região (a ponta inclinada pode avançar sobre ela).
 *   - Filamento de actina ≈ 1 µm, com a base inserida na linha Z (A6, A7, p. 387) → LIMITS.actinUm.
 *   - Comprimento inicial do modelo 2,2 µm = ponto C da Fig. 6.9: a actina já cobre todas as pontes
 *     cruzadas (D4, p. 395); não é o "repouso" de D1. Encosto das linhas Z na miosina ≈ 1,65 µm,
 *     ponto A (D2, p. 396) → LIMITS.restUm / LIMITS.minUm.
 *   - Ciclo da cabeça (B7–B14, p. 393–394): ATP liga → cabeça solta; clivagem com ADP + Pi ligados →
 *     cabeça perpendicular, armada; liga à actina → inclina em direção ao braço (golpe); depois da
 *     inclinação ADP e Pi são liberados (desenho segue o Guyton; o Lehninger põe o Pi antes do golpe,
 *     divergência registrada nas evidências). Sem ATP a cabeça fica presa (B16 p. 427; Lehninger L1).
 * Escala: 1 µm = 2,5 unidades ao longo do eixo X (comprimentos acima em escala).
 * Exageros declarados (ilustrativos, não medidos): diâmetros dos filamentos e distância entre eles
 * (~6×), tamanho da cabeça e amplitude do golpe, número de filamentos (5 grossos e 7 finos por metade,
 * em duas camadas planas em vez da rede hexagonal completa), número de cabeças (24 por filamento grosso),
 * cabeças só no plano do corte (o Guyton descreve pares girados de 120°, A3, p. 386), passo da hélice da
 * actina (sítios a cada 2,7 nm, A5, não desenhados) e as moléculas de ATP soltas (quantidade ilustrativa).
 * Cabeça sem actina por cima (ponta inclinada além da ponta da actina, a mais interna de cada fileira acima de
 * ~2,1 µm) não se liga: fica solta e perpendicular, inclusive no rigor (em 2,2 µm a actina cobre as pontes, D4).
 * Ritmo do ciclo e velocidade de encurtamento: ilustrativos (model.mjs).
 */

const S = 2.5; // unidades de cena por µm
const MYO_HALF = (LIMITS.myosinUm * S) / 2; // 2,0
const BARE_HALF = (0.2 * S) / 2; // 0,25 (A2)
const ACTIN_LEN = LIMITS.actinUm * S; // 2,5
const R_THICK = 0.07;
const THIN_OUTER = 0.06; // raio da hélice (0,026) + raio da subunidade (0,034)
const GAP = 0.45; // eixo do grosso → eixo do fino (exagerado)
const BACK_Z = -0.62;
const Z_DISC_R = 1.72;
const BAND_Y = -2.08;
const BULB_LEN = 0.15;
const TILT_D = 0.13; // deslocamento da ponta no golpe (exagerado)
const LIFT_D = 0.07; // afastamento da cabeça solta

// Rede simplificada: camada da frente (z = 0, plano do corte) e camada de trás.
const THICK = [
  { y: -0.9, z: 0 },
  { y: 0, z: 0 },
  { y: 0.9, z: 0 },
  { y: -0.45, z: BACK_Z },
  { y: 0.45, z: BACK_Z },
];
const THIN = [
  { y: -1.35, z: 0 },
  { y: -0.45, z: 0 },
  { y: 0.45, z: 0 },
  { y: 1.35, z: 0 },
  { y: -0.9, z: BACK_Z },
  { y: 0, z: BACK_Z },
  { y: 0.9, z: BACK_Z },
];
const THIN_Z_SHIFT = 0.05; // actinas das duas metades passam lado a lado quando se sobrepõem no centro
// Bases das cabeças da borda da região sem cabeças (A2) até a ponta da miosina.
const HEAD_X = Array.from({ length: 6 }, (_, k) => BARE_HALF + 0.02 + k * 0.32); // 0,27 … 1,87
const HERO = { thick: 1, half: 1, side: 1, k: 2 }; // cabeça ampliada: grosso central, metade direita, lado de cima

// Poses por fase do modelo: tilt 0 = perpendicular, 1 = inclinada; lift 1 = solta, 0 = ligada.
const POSES = [
  { tilt: 1, lift: 1 }, // 0: ATP ligado, cabeça solta
  { tilt: 0, lift: 1 }, // 1: armada (ADP + Pi)
  { tilt: 0, lift: 0 }, // 2: ligada à actina
  { tilt: 1, lift: 0 }, // 3: golpe de força
];
const RIGOR = { tilt: 1, lift: 0 }; // travado sem ATP: presa no fim do golpe
const UNBOUND = { tilt: 0, lift: 1 }; // sem actina por cima: solta

const CAMERA_PRESETS = {
  geral: { position: [5.0, 3.0, 11.6], target: [0.1, -0.92, -0.3], zoom: 0.84 },
  cabeca: { position: [1.53, 0.28, 3.7], target: [0.91, 0.08, -0.05], zoom: 1.0 },
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function ring(r, rzScale = 1, n = 14) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push([Math.cos(a) * r, Math.sin(a) * r * rzScale]);
  }
  return pts;
}

// Cabeça (domínio motor) esculpida ao longo de +Y, base no y = 0.
function headBulbGeometry() {
  const geo = buildLoftedShellGeometry({
    stations: [
      { x: 0, points: ring(0.016, 0.85) },
      { x: 0.03, points: ring(0.04, 0.85) },
      { x: 0.075, points: ring(0.054, 0.85) },
      { x: 0.118, points: ring(0.047, 0.85) },
      { x: BULB_LEN, points: ring(0.018, 0.85) },
    ],
    closed: true,
    wallThickness: 0,
    capEnds: true,
    subdivisions: 4,
  });
  geo.rotateZ(Math.PI / 2); // +X → +Y
  geo.computeVertexNormals();
  return geo;
}

// Filamento grosso: bastão esculpido com pontas afiladas.
function thickRod() {
  const stations = [
    { x: -MYO_HALF, points: ring(0.025) },
    { x: -MYO_HALF + 0.1, points: ring(R_THICK) },
    { x: 0, points: ring(R_THICK * 0.92) },
    { x: MYO_HALF - 0.1, points: ring(R_THICK) },
    { x: MYO_HALF, points: ring(0.025) },
  ];
  return loftedShell({
    stations,
    closed: true,
    wallThickness: 0,
    capEnds: true,
    tone: "graphite",
    roughness: 0.5,
    metalness: 0.18,
    edgeThresholdDeg: 60,
  });
}

// Hélice dupla de subunidades de actina; dir = -1 (metade direita, cresce para -X a partir da linha Z) ou +1.
// outer: só os filamentos finos da borda da camada da frente (|y| > 1); false: os de dentro; undefined: todos.
function actinBeads(dir, zShift, back, outer) {
  const geo = new THREE.SphereGeometry(1, 12, 9);
  const mat = createClayMaterial("clayLight", { roughness: 0.7 });
  const perStrand = Math.floor((ACTIN_LEN - 0.04) / 0.058);
  const fils = THIN.filter((f) => (f.z === BACK_Z) === back && (outer === undefined || (Math.abs(f.y) > 1) === outer));
  const inst = new THREE.InstancedMesh(geo, mat, fils.length * perStrand * 2);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const sc = new THREE.Vector3(0.034, 0.034, 0.034);
  const p = new THREE.Vector3();
  let n = 0;
  for (const f of fils) {
    for (let j = 0; j < 2; j++) {
      for (let b = 0; b < perStrand; b++) {
        const d = 0.03 + b * 0.058 + j * 0.029;
        const a = (d * Math.PI * 2) / 0.62 + j * Math.PI;
        p.set(dir * d, f.y + 0.026 * Math.cos(a), f.z + zShift + 0.026 * Math.sin(a));
        m.compose(p, q, sc);
        inst.setMatrixAt(n++, m);
      }
    }
  }
  inst.instanceMatrix.needsUpdate = true;
  inst.castShadow = true;
  inst.receiveShadow = true;
  inst.frustumCulled = false;
  return inst;
}

// Linha Z como meio disco (o corte abre a metade voltada para a câmera).
function zDisc() {
  return cutawayCylinder({
    x0: -0.05,
    length: 0.1,
    rOuter: Z_DISC_R,
    rInner: 0,
    openDeg: 180,
    startDeg: 90,
    tone: "clayMid",
    roughness: 0.66,
    metalness: 0.08,
    segments: 72,
  });
}

function nucleotideGlyph() {
  // Base (adenosina) + 3 fosfatos em fila; cores fixas, sempre legíveis.
  const sphere = new THREE.SphereGeometry(1, 16, 12);
  const baseMat = createSurfaceMaterial("clayLight", { tintHex: 0xd69624, roughness: 0.45, lockColor: true });
  const pMat = createSurfaceMaterial("clayLight", { tintHex: 0xef4444, roughness: 0.45, lockColor: true });
  const g = new THREE.Group();
  const base = new THREE.Mesh(sphere, baseMat);
  base.scale.setScalar(0.034);
  g.add(base);
  const ps = [];
  for (let i = 0; i < 3; i++) {
    const pm = new THREE.Mesh(sphere, pMat);
    pm.scale.setScalar(0.017);
    pm.position.set(0.05 + i * 0.034, 0, 0);
    g.add(pm);
    ps.push(pm);
  }
  return { group: g, base, ps };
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

  stage.root.add(baseMount({ y: -2.42, radius: 3.6 }));

  // 1. LINHAS Z — o grupo registrado fica na linha Z direita; a esquerda é filha, a -2·zR.
  const zPart = new THREE.Group();
  zPart.name = "part_linha_z";
  const zLeft = zDisc();
  zPart.add(zDisc(), zLeft);
  stage.registerPart("linha_z", zPart, { anchor: [0.05, 1.5, -0.25], accent: "gold" });

  // 2. ACTINA — filamentos finos presos às linhas Z (mesmo truque: grupo na linha Z direita).
  const actinPart = new THREE.Group();
  actinPart.name = "part_actina";
  const actinLeft = new THREE.Group();
  // No close da cabeça só fica a unidade da cabeça ampliada: o filamento grosso central e as duas actinas
  // vizinhas. A camada de trás e a borda da frente somem, para o plano do corte ficar legível e o topo da tela
  // (título, etapas, telemetria) ficar sobre o fundo.
  const backLayer = [actinBeads(1, THIN_Z_SHIFT, true), actinBeads(-1, -THIN_Z_SHIFT, true)];
  const outerL = actinBeads(1, THIN_Z_SHIFT, false, true);
  const outerR = actinBeads(-1, -THIN_Z_SHIFT, false, true);
  backLayer.push(outerL, outerR);
  actinLeft.add(actinBeads(1, THIN_Z_SHIFT, false, false), outerL, backLayer[0]);
  actinPart.add(actinBeads(-1, -THIN_Z_SHIFT, false, false), outerR, backLayer[1], actinLeft);
  stage.registerPart("actina", actinPart, { anchor: [-1.55, 0.45 + THIN_OUTER, 0.02], accent: "cobalt" });

  // 3. MIOSINA — filamentos grossos fixos + cabeças instanciadas (cada uma em sua fase).
  const myoPart = new THREE.Group();
  myoPart.name = "part_miosina";
  for (const t of THICK) {
    const rod = thickRod();
    rod.position.set(0, t.y, t.z);
    myoPart.add(rod);
    if (t.z === BACK_Z || t.y !== 0) backLayer.push(rod);
  }
  const bulbGeo = headBulbGeometry();
  const neckGeo = new THREE.CylinderGeometry(1, 1, 1, 10);
  const headMat = createClayMaterial("clayDark", { roughness: 0.6, side: THREE.DoubleSide });
  const neckMat = createClayMaterial("graphite", { roughness: 0.5 });
  const heads = [];
  for (let ti = 0; ti < THICK.length; ti++) {
    for (const half of [-1, 1]) {
      for (const side of [-1, 1]) {
        for (let k = 0; k < HEAD_X.length; k++) {
          const isHero = ti === HERO.thick && half === HERO.half && side === HERO.side && k === HERO.k;
          if (isHero) continue;
          const n = heads.length;
          heads.push({
            x0: half * HEAD_X[k],
            y0: THICK[ti].y,
            z0: THICK[ti].z,
            side,
            half,
            offset: (n * 7 + (n >> 2) + ti) % 4, // fases defasadas: cada ponte cicla independente (B5)
            tilt: 1,
            lift: 0,
          });
        }
      }
    }
  }
  const bulbInst = new THREE.InstancedMesh(bulbGeo, headMat, heads.length);
  const neckInst = new THREE.InstancedMesh(neckGeo, neckMat, heads.length);
  for (const inst of [bulbInst, neckInst]) {
    inst.castShadow = true;
    inst.receiveShadow = true;
    inst.frustumCulled = false;
    myoPart.add(inst);
  }
  stage.registerPart("miosina", myoPart, { anchor: [-1.3, -0.9 - R_THICK, 0.02], accent: "orange" });

  // 4. CABEÇA AMPLIADA — a que a câmera acompanha (mesma forma das outras, material próprio).
  const P_HERO = new THREE.Vector3(HERO.half * HEAD_X[HERO.k], THICK[HERO.thick].y + R_THICK, 0);
  const heroPart = new THREE.Group();
  heroPart.name = "part_cabeca";
  heroPart.position.copy(P_HERO);
  const heroBulb = new THREE.Mesh(bulbGeo, createClayMaterial("clayDark", { roughness: 0.6, side: THREE.DoubleSide }));
  const heroNeck = new THREE.Mesh(neckGeo, createClayMaterial("graphite", { roughness: 0.5 }));
  for (const m of [heroBulb, heroNeck]) {
    m.castShadow = true;
    m.receiveShadow = true;
    heroPart.add(m);
  }
  stage.registerPart("cabeca", heroPart, { anchor: [-0.04, 0.26, 0.02], accent: "orange" });
  const hero = { x0: P_HERO.x, y0: THICK[HERO.thick].y, z0: 0, side: 1, half: 1, tilt: 1, lift: 0 };

  // 5. ATP — molécula da cabeça ampliada (ATP → ADP + Pi) + moléculas soltas no sarcoplasma.
  const atpPart = new THREE.Group();
  atpPart.name = "part_atp";
  const heroNuc = nucleotideGlyph();
  const freeP = heroNuc.ps[2]; // o fosfato que vira Pi
  atpPart.add(heroNuc.group);
  const rand = mulberry32(20261219);
  const pool = [];
  while (pool.length < 26) {
    const p = new THREE.Vector3(-2.5 + rand() * 5, -1.5 + rand() * 3.1, 0.16 + rand() * 0.3);
    if (p.distanceTo(new THREE.Vector3(0.95, 0.3, 0.3)) < 0.95) continue;
    const g = nucleotideGlyph();
    g.group.position.copy(p);
    g.group.rotation.set(rand() * 6.28, rand() * 6.28, rand() * 6.28);
    atpPart.add(g.group);
    pool.push({ g, home: p, ph: rand() * 6.28 });
  }
  stage.registerPart("atp", atpPart, { anchor: [P_HERO.x + 0.05, P_HERO.y + 0.2, 0.08], accent: "gold" });

  // 6. BANDAS — régua sob o corte: banda A (comprimento da miosina) e bandas I (entre a miosina e a linha Z).
  const bandPart = new THREE.Group();
  bandPart.name = "part_bandas";
  const bandA = boxPlate({ w: MYO_HALF * 2, h: 0.1, d: 0.34, tone: "clayDark", bevel: 0.012 });
  const bandIR = boxPlate({ w: 1, h: 0.1, d: 0.34, tone: "clayLight", bevel: 0 });
  const bandIL = boxPlate({ w: 1, h: 0.1, d: 0.34, tone: "clayLight", bevel: 0 });
  const tickR = boxPlate({ w: 0.05, h: 0.26, d: 0.42, tone: "graphite", bevel: 0.006 });
  const tickL = boxPlate({ w: 0.05, h: 0.26, d: 0.42, tone: "graphite", bevel: 0.006 });
  for (const b of [bandA, bandIR, bandIL, tickR, tickL]) {
    b.position.y = BAND_Y;
    bandPart.add(b);
  }
  stage.registerPart("bandas", bandPart, { anchor: [-0.04, BAND_Y + 0.05, 0.17], accent: "teal" });

  // ---- estado animado ----
  const tmpM = new THREE.Matrix4();
  const tmpQ = new THREE.Quaternion();
  const tmpS = new THREE.Vector3();
  const vP = new THREE.Vector3();
  const vT = new THREE.Vector3();
  const vU = new THREE.Vector3();
  const vH = new THREE.Vector3();
  const vMid = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);
  let shownUm = LIMITS.restUm;
  let heroPhase = -1;
  let heroPhaseT = 0;
  let elapsed = 0;

  // Ponta da cabeça (T) e base (P) no referencial do pai; devolve o comprimento do pescoço.
  function headFrame(h, P, T) {
    const dir = h.half; // golpe puxa a actina para o centro: a ponta anda para -half·X
    const surface = h.y0 + h.side * (GAP - THIN_OUTER);
    P.set(h.x0, h.y0 + h.side * R_THICK, h.z0);
    T.set(h.x0 - dir * h.tilt * TILT_D, surface - h.side * h.lift * LIFT_D, h.z0);
    vU.copy(T).sub(P);
    const len = vU.length();
    vU.divideScalar(len);
    return Math.max(0.03, len - BULB_LEN);
  }

  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  function composeHead(h, i, origin, hide = false) {
    if (hide) {
      neckInst.setMatrixAt(i, ZERO);
      bulbInst.setMatrixAt(i, ZERO);
      return 0;
    }
    const neckLen = headFrame(h, vP, vT);
    vP.sub(origin);
    vH.copy(vP).addScaledVector(vU, neckLen);
    tmpQ.setFromUnitVectors(UP, vU);
    vMid.copy(vP).addScaledVector(vU, neckLen / 2);
    tmpS.set(0.016, neckLen, 0.016);
    tmpM.compose(vMid, tmpQ, tmpS);
    if (i >= 0) neckInst.setMatrixAt(i, tmpM);
    else heroNeck.matrix.copy(tmpM);
    tmpS.set(1, 1, 1);
    tmpM.compose(vH, tmpQ, tmpS);
    if (i >= 0) bulbInst.setMatrixAt(i, tmpM);
    else heroBulb.matrix.copy(tmpM);
    return neckLen;
  }
  heroNeck.matrixAutoUpdate = false;
  heroBulb.matrixAutoUpdate = false;

  const ease = (cur, target, k, dt) => cur + (target - cur) * (1 - Math.exp(-k * dt));
  const ORIGIN0 = new THREE.Vector3();

  function setLength(um) {
    const zR = (um * S) / 2;
    zPart.position.x = zR;
    zLeft.position.x = -2 * zR;
    actinPart.position.x = zR;
    actinLeft.position.x = -2 * zR;
    bandPart.position.x = zR;
    const iw = Math.max(0.001, zR - MYO_HALF);
    bandA.position.x = -zR;
    bandIR.position.x = -iw / 2;
    bandIR.scale.x = iw;
    bandIL.position.x = -2 * zR + iw / 2;
    bandIL.scale.x = iw;
    tickR.position.x = 0;
    tickL.position.x = -2 * zR;
  }
  setLength(shownUm);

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
      stage.goToCamera(preset || "geral", zoom);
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
      elapsed += safeDt;

      // Comprimento: segue o modelo; encurtar desliza, voltar ao início (troca de etapa/cenário) salta.
      // Travado sem ATP também salta: o desenho não pode encurtar sem ATP quando o controle muda depois do travamento.
      const locked = sim.state === "travado";
      const um = Number.isFinite(sim.sarcomereUm) ? sim.sarcomereUm : LIMITS.restUm;
      shownUm = locked || um > shownUm ? um : ease(shownUm, um, 6, safeDt);
      setLength(shownUm);

      let phase = Number.isInteger(sim.cyclePhase) ? ((sim.cyclePhase % 4) + 4) % 4 : 0;

      const closeUp = step?.camera?.preset === "cabeca";
      for (const o of backLayer) o.visible = !closeUp;

      // Cabeças instanciadas: cada uma na fase do modelo deslocada pelo seu offset. Só se liga a cabeça cuja ponta
      // inclinada fica sob a actina (a última subunidade termina ~0,03 antes de ACTIN_LEN).
      const actinTipX = (shownUm * S) / 2 - ACTIN_LEN + 0.03;
      for (let i = 0; i < heads.length; i++) {
        const h = heads[i];
        const covered = Math.abs(h.x0) - TILT_D >= actinTipX;
        const pose = !covered ? UNBOUND : locked ? RIGOR : POSES[(phase + h.offset) % 4];
        h.tilt = ease(h.tilt, pose.tilt, 7, safeDt);
        h.lift = ease(h.lift, pose.lift, 7, safeDt);
        composeHead(h, i, ORIGIN0, closeUp && (h.z0 === BACK_Z || h.y0 !== 0));
      }
      bulbInst.instanceMatrix.needsUpdate = true;
      neckInst.instanceMatrix.needsUpdate = true;

      // Cabeça ampliada: a fase do modelo. Na etapa "Golpe de força" (índice 3) a cabeça ampliada é mostrada
      // duas fases adiante, para que a entrada da etapa (≈1,4 s, fase 1 no modelo) já mostre a cabeça ligada
      // e inclinada; o ciclo continua igual. A lição 2D usa o mesmo deslocamento.
      if (!locked && step?.step === 3) phase = (phase + 2) % 4;
      const heroKey = locked ? -2 : phase;
      if (heroKey !== heroPhase) {
        heroPhase = heroKey;
        heroPhaseT = 0;
      }
      heroPhaseT += safeDt;
      const pose = locked ? RIGOR : POSES[phase];
      // B12: o ATP chega primeiro e só então a cabeça se solta.
      const liftTarget = !locked && phase === 0 && heroPhaseT < 0.45 ? 0 : pose.lift;
      hero.tilt = ease(hero.tilt, pose.tilt, 7, safeDt);
      hero.lift = ease(hero.lift, liftTarget, 7, safeDt);
      const neckLen = composeHead(hero, -1, P_HERO);

      // Molécula da cabeça ampliada (sítio no lado do bulbo voltado para a câmera).
      atpPart.userData.hiddenBySim = locked; // sem ATP: nada de ATP na cena
      vH.copy(vP).addScaledVector(vU, neckLen + 0.07).add(P_HERO);
      vH.z += 0.06;
      const site = vH;
      const nuc = heroNuc.group;
      nuc.visible = true;
      nuc.scale.setScalar(1);
      freeP.position.set(0.05 + 2 * 0.034, 0, 0);
      freeP.scale.setScalar(0.017);
      heroNuc.base.visible = true;
      for (const p of heroNuc.ps) p.visible = true;
      const tPh = heroPhaseT;
      if (phase === 0) {
        // novo ATP chegando ao sítio
        const k = Math.min(1, tPh / 0.45);
        const s = 1 - (1 - k) * (1 - k);
        nuc.position.set(site.x + (1 - s) * 0.55, site.y + (1 - s) * 0.45, site.z + (1 - s) * 0.35);
        nuc.rotation.set(0, 0, 0.5);
      } else if (phase === 1 || phase === 2) {
        // clivado: ADP + Pi continuam ligados à cabeça (o Pi fica encostado no ADP até a sua saída)
        nuc.position.copy(site);
        nuc.rotation.set(0, 0, 0.5);
      } else {
        // golpe: depois da inclinação, ADP e Pi são liberados (Guyton, B11)
        nuc.rotation.set(0, 0, 0.5);
        // Saídas defasadas (~0,2 s) para não sugerir "juntos" (R8); a narração não afirma a ordem.
        const settled = hero.tilt > 0.85;
        const goP = settled ? Math.min(1, Math.max(0, (tPh - 0.4) / 0.55)) : 0;
        const goA = settled ? Math.min(1, Math.max(0, (tPh - 0.6) / 0.55)) : 0;
        nuc.position.set(site.x - goA * 0.12, site.y + goA * 0.42, site.z + goA * 0.3);
        freeP.position.y = goP * -0.5;
        freeP.position.z = goP * 0.2;
        const fadeA = Math.max(0.001, 1 - Math.max(0, goA - 0.6) / 0.4);
        const fadeP = Math.max(0.001, 1 - Math.max(0, goP - 0.6) / 0.4);
        heroNuc.base.scale.setScalar(0.034 * fadeA);
        heroNuc.ps[0].scale.setScalar(0.017 * fadeA);
        heroNuc.ps[1].scale.setScalar(0.017 * fadeA);
        freeP.scale.setScalar(0.017 * fadeP);
      }
      if (phase !== 3) {
        heroNuc.base.scale.setScalar(0.034);
        heroNuc.ps[0].scale.setScalar(0.017);
        heroNuc.ps[1].scale.setScalar(0.017);
      }

      // ATP solto: deriva lenta (ilustrativa).
      for (const m of pool) {
        m.g.group.position.set(
          m.home.x + 0.05 * Math.sin(elapsed * 0.7 + m.ph),
          m.home.y + 0.05 * Math.cos(elapsed * 0.6 + m.ph * 1.3),
          m.home.z,
        );
        m.g.group.rotation.z += safeDt * 0.4;
        m.g.group.visible = !closeUp || Math.abs(m.home.y) < 0.55; // no close, só as moléculas junto da unidade
      }

      stage.render(safeDt);
    },
  };
}

globalThis.STUDIO_SCENE = { mount };
