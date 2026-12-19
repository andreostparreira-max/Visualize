// Modelo ilustrativo da glicemia após glicose sozinha vs. glicose + gordura, proteína ou fibra viscosa.
// Valores em unidades arbitrárias (u.a.), escolhidos para ilustrar a relação; não são medidas. Não é um modelo fisiológico validado.

// Coeficientes: suposições ilustrativas (não medidas). dA = redução fracionária do pico; dTp = atraso fracionário do pico (ambos com o nível máximo).
export const VARIANTS = {
  // gordura: reduz pouco e atrasa — esvaziamento gástrico mais lento (Guyton). 0,12 e 0,25: suposição ilustrativa.
  gordura: { label: "+ gordura", dA: 0.12, dTp: 0.25 },
  // proteína: reduz o pico, sem atraso. 0,30 = razão ilustrativa 2,5 em relação à gordura (a fonte diz ~2× e ~3×, sem número no texto); dTp 0: suposição ilustrativa.
  proteina: { label: "+ proteína", dA: 0.30, dTp: 0 },
  // fibra viscosa: achata e atrasa o pico. 0,35 e 0,5: suposição ilustrativa.
  fibra: { label: "+ fibra viscosa", dA: 0.35, dTp: 0.5 },
};
export const BASE_VARIANT = "gordura";

const A0 = 100;                            // pico da glicose sozinha (u.a.)
const TP0 = 35;                            // minuto do pico da glicose sozinha
const MINUTES = Array.from({ length: 25 }, (_, i) => i * 5); // 0..120 min
const LEVEL_G = [0, 5, 10, 30];            // gramas do nutriente por nível (escala linear, ilustrativa)

const curve = (A, tp) => MINUTES.map((t) => [t, Number((A * (t / tp) * Math.exp(1 - t / tp)).toFixed(2))]);
const area = (s) => s.slice(1).reduce((a, [t, y], i) => a + ((y + s[i][1]) / 2) * (t - s[i][0]), 0); // regra do trapézio

export function simModel(params = {}, variant) {
  const key = variant in VARIANTS ? variant : BASE_VARIANT;
  const spec = VARIANTS[key];
  const n = Number(params.level);
  const level = Number.isFinite(n) ? Math.max(0, Math.min(3, Math.round(n))) : 0;
  const w = LEVEL_G[level] / 30;
  const A = A0 * (1 - spec.dA * w);
  const tp = TP0 * (1 + spec.dTp * w);
  const series = curve(A, tp);
  const baseSeries = curve(A0, TP0);
  const peak = Math.round(A);
  return {
    variant: key,
    level,
    peak,
    peakMin: Math.round(tp),
    areaPct: Math.round((100 * area(series)) / area(baseSeries)),
    regime: peak >= 95 ? "Pico quase igual" : peak >= 80 ? "Pico menor" : "Pico bem menor",
    series,
    baseSeries,
  };
}
