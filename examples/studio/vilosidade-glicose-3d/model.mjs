// Modelo da absorção de glicose na vilosidade e do gradiente de Na⁺ (Lição 4).
// Na⁺: Guyton cap. 66 (fact-sheet, linha G8): ≈ 50 mEq/ℓ dentro da célula e ≈ 142 mEq/ℓ no quimo ("cerca de").
// Tempos e taxas: ilustrativos. A parada da bomba no meio do curso é extrapolação do modelo.

export const LIMITS = {
  naOutMEq: 142,       // Na⁺ no quimo: Guyton, fact-sheet G8 ("cerca de 142")
  naInPumpMEq: 50,     // Na⁺ dentro da célula com a bomba ativa: Guyton, fact-sheet G8 ("cerca de 50")
  courseSeconds: 60,   // duração do curso completo: ilustrativo (mais longo que a janela das fotos do check-studio, ~18–38 s após a entrada no passo)
  naRiseSeconds: 10,   // constante de tempo da subida do Na⁺ intracelular após a parada: ilustrativo (< courseSeconds/3 = 20 s, senão o nível 2 esvazia o lúmen; razão 1/6 mantida)
};

const GLUT2_PER_SECOND = 0.5; // fração do conteúdo da célula que sai por GLUT2 a cada s: ilustrativo

export const VARIANTS = {
  "bomba-ativa": { pumpLevel: 3 },
  "bomba-parada": { pumpLevel: 0 },
};

const LABELS = ["Bomba parada desde o início", "Bomba para a 1/3 do curso", "Bomba para a 2/3 do curso", "Bomba funciona o curso todo"];
const num = (v, d) => (Number.isFinite(Number(v)) && v !== null && v !== "" ? Number(v) : d);

// Sem valores padrão na assinatura: simModel.length === 3. params e t ausentes ou não finitos caem em {} e 0.
export function simModel(params, variant, t) {
  const preset = VARIANTS[variant]?.pumpLevel ?? 3;
  const pumpLevel = Math.max(0, Math.min(3, Math.round(num(params?.pumpLevel, preset))));
  const time = Math.max(0, num(t, 0));
  const { naOutMEq, naInPumpMEq, courseSeconds: C, naRiseSeconds: tau } = LIMITS;
  const k = GLUT2_PER_SECOND;
  const A = 100 / C; // entrada com gradiente 1, em % do lúmen por s
  const tStop = pumpLevel === 3 ? Infinity : (pumpLevel / 3) * C; // R1: nível 3 nunca para
  const tEmpty = pumpLevel === 3 ? C : Infinity; // só o nível 3 esvazia o lúmen
  const span = naOutMEq - naInPumpMEq;

  // Na⁺ intracelular e gradiente (g = 1 com bomba, decai e^(-dt/tau) depois; nível 0 nasce com g = 0)
  const dt = Math.max(0, time - tStop);
  const gradient = pumpLevel === 0 ? 0 : Math.exp(-dt / tau);
  const naInMEq = naOutMEq - span * gradient;

  // Entrada acumulada E(t) = ∫ g·A ds, limitada a 100 (lúmen vazio)
  const entered = (u) => {
    if (pumpLevel === 0) return 0;
    if (pumpLevel === 3) return Math.min(100, (100 * u) / C);
    return u <= tStop ? A * u : A * (tStop + tau * (1 - Math.exp(-(u - tStop) / tau)));
  };
  const lumenPct = Math.max(0, 100 - entered(time));

  // Célula: c(t) = ∫ r(s) e^(-k(t-s)) ds, com r = A·g(s) até tEmpty. Dois trechos: g = 1 e g = e^(-(s-tStop)/tau).
  let cellPct = 0;
  if (pumpLevel !== 0) {
    const s1 = Math.min(time, tStop, tEmpty);
    cellPct = (A * (1 - Math.exp(-k * s1)) * Math.exp(-k * (time - s1))) / k;
    if (time > tStop) {
      const b = k - 1 / tau; // ponto de partida e^(tStop/tau - k t) · ∫ e^(b s) ds
      const s2 = Math.min(time, tEmpty);
      // Expoentes somados antes do exp: com b > 0 (tau > 1/k), e^(b s) sozinho estoura para t grande (NaN).
      const e0 = tStop / tau - k * time;
      cellPct += Math.abs(b) < 1e-9
        ? A * Math.exp(e0) * (s2 - tStop)
        : (A * (Math.exp(e0 + b * s2) - Math.exp(e0 + b * tStop))) / b;
    }
  }
  const bloodPct = Math.max(0, 100 - lumenPct - cellPct);

  const finalBloodPct = pumpLevel === 3 ? 100 : entered(1e9);
  const finalState = pumpLevel === 3 ? "lumen-vazio" : "parada";
  const state = lumenPct === 0 ? "lumen-vazio" : time < tStop ? "absorvendo" : "parada";
  return {
    naInMEq,
    naOutMEq,
    gradient,
    lumenPct,
    cellPct,
    bloodPct,
    pumpOn: time < tStop,
    state,
    pumpLabel: LABELS[pumpLevel],
    pumpLevel,
    finalBloodPct,
    finalState,
  };
}
