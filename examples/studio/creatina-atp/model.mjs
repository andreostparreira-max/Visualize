// Modelo ilustrativo do sistema ATP-fosfocreatina (PCr) durante sprints repetidos.
// Valores em unidades arbitrárias (u.a.), escolhidos para ilustrar a relação; não são medidas. Não é um modelo fisiológico validado.

export const VARIANTS = {
  placebo: { label: "Sem creatina", pcr0: 75, intensity: 90, rest: 20 },
  creatina: { label: "Com creatina", pcr0: 90, intensity: 90, rest: 20 },
};
export const BASE_VARIANT = "placebo";

const SPRINT_S = 10;     // duração de cada sprint
const SPRINTS = 3;       // número de sprints
const MAX_RATE = 7;      // uso máximo de PCr por segundo a 100% de esforço
const TAU = 45;          // constante de tempo da ressíntese de PCr (s), suposição ilustrativa

function clamp(v, lo, hi) {
  const n = Number(v);
  if (!Number.isFinite(n)) return lo;
  return Math.max(lo, Math.min(hi, n));
}

export function simModel(params = {}, variant = BASE_VARIANT) {
  const key = variant in VARIANTS ? variant : BASE_VARIANT;
  const spec = VARIANTS[key];
  const intensity = Math.round(clamp(params.intensity ?? spec.intensity, 30, 100));
  const rest = Math.round(clamp(params.rest ?? spec.rest, 10, 180));
  const pcr0 = spec.pcr0;
  const rate = (MAX_RATE * intensity) / 100;
  const pcrSeries = [];
  let pcr = pcr0;
  let coveredS = 0;
  for (let i = 0; i < SPRINTS; i++) {
    const t = Math.min(SPRINT_S, pcr / rate);
    coveredS += t;
    pcr = Math.max(0, pcr - rate * SPRINT_S);
    pcrSeries.push(Number(pcr.toFixed(1)));
    if (i < SPRINTS - 1) pcr = pcr0 - (pcr0 - pcr) * Math.exp(-rest / TAU);
  }
  const pcrCoveragePct = Math.round((coveredS / (SPRINT_S * SPRINTS)) * 100);
  const pcrBeforeLast = Number((pcr0 - (pcr0 - pcrSeries[1]) * Math.exp(-rest / TAU)).toFixed(1));
  const regime = pcrCoveragePct >= 80 ? "PCr sustenta" : pcrCoveragePct >= 55 ? "PCr parcial" : "PCr esgotada";
  return {
    variant: key,
    intensity,
    rest,
    pcr0,
    pcrBeforeLast,
    pcrCoveragePct,
    pcrEndLast: pcrSeries[SPRINTS - 1],
    regime,
  };
}
