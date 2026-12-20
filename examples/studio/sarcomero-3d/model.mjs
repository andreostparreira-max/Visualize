// Modelo do encurtamento do sarcômero e do ciclo da ponte cruzada (Lição 3).
// Comprimentos: Guyton cap. 6 (PDF, sem paginação impressa), ver fact-sheet. Tempos: ilustrativos.
// O travamento no meio do curso quando o ATP acaba é extrapolação do modelo (fact-sheet F; B12 + B16 + L1).

export const LIMITS = {
  restUm: 2.2,      // comprimento inicial do modelo: Guyton, PDF p. 395, ponto C (D4); não é o "repouso" de D1
  minUm: 1.65,      // linhas Z encostam na miosina: Guyton, PDF p. 396, ponto A (D2)
  myosinUm: 1.6,    // filamento de miosina: Guyton, PDF p. 385 (A1)
  actinUm: 1,       // filamento de actina: Guyton, PDF p. 387 (A6)
  courseSeconds: 12, // duração do curso completo: ilustrativo
  cycleSeconds: 1,  // duração de cada fase do ciclo da cabeça: ilustrativo
};

export const VARIANTS = {
  "com-atp": { atpEnd: 3 },
  "sem-atp": { atpEnd: 0 },
};

const LABELS = ["acaba no início", "acaba a 1/3 do curso", "acaba a 2/3 do curso", "até o fim"];
const round6 = (v) => Math.round(v * 1e6) / 1e6;
const num = (v, d) => (Number.isFinite(Number(v)) && v !== null && v !== "" ? Number(v) : d);

// Sem valores padrão na assinatura: simModel.length === 3, e o player passa o tempo t (runtime tick).
// params e t ausentes ou não finitos caem em {} e 0 pelo num().
export function simModel(params, variant, t) {
  const preset = VARIANTS[variant]?.atpEnd ?? 3;
  const atpEnd = Math.max(0, Math.min(3, Math.round(num(params?.atpEnd, preset))));
  const time = Math.max(0, num(t, 0));
  const { restUm, minUm, myosinUm, courseSeconds, cycleSeconds } = LIMITS;
  const lockT = (courseSeconds * atpEnd) / 3;
  const lockUm = round6(restUm - ((restUm - minUm) * atpEnd) / 3);
  const finalState = atpEnd === 3 ? "linhas-z" : "travado";
  const sarcomereUm = time >= lockT ? lockUm : round6(restUm - ((restUm - minUm) * time) / courseSeconds);
  const state = time >= lockT ? finalState : "encurtando";
  return {
    sarcomereUm,
    bandaAUm: myosinUm,
    bandaIUm: round6(Math.max(0, sarcomereUm - myosinUm)),
    state,
    // travado: fase 3, fim do golpe, sem ATP: rigor (a cabeça sem nucleotídeo fica presa depois do golpe).
    cyclePhase: state === "travado" ? 3 : Math.floor(time / cycleSeconds) % 4,
    atpLabel: LABELS[atpEnd],
    atpEnd,
    lockUm,
    finalState,
  };
}
