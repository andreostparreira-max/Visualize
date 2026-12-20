// Texto e interface compartilhados pelas lições irmãs sarcomero-3d (Engine A) e sarcomero-2d (Engine C).
// Cada build junta isto ao que é do seu motor (foco, câmera, alvos das chamadas, revelação).
// Fontes de cada frase: fact-sheet da lição 3 (Guyton cap. 6 pela página do PDF; Lehninger cap. 5).

export const TITLE = "Sarcômero: o ATP movendo a miosina";
export const ABOUT = "Sarcômero em corte · ritmo do ciclo ilustrativo";

// O player só passa o tempo t ao modelo quando simModel.length >= 3 (src/runtime/director.mjs, tick).
// No model.mjs, `t = 0` tem valor padrão, então length = 2 e o encurtamento ficaria parado em t = 0.
// Esta linha vai depois do texto do model.mjs, que continua idêntico no HTML (o selo procura esse texto).
export const MODEL_TIME_SHIM = `
Object.defineProperty(simModel, "length", { value: 3 });
`;

export const VARIANTS_UI = [
  { name: "com-atp", label: "Com ATP", defaults: { atpEnd: 3 } },
  { name: "sem-atp", label: "Sem ATP", defaults: { atpEnd: 0 } },
];

// 4 níveis igualmente espaçados (armadilha 18): 0/3 = no início, 1/3, 2/3, 3/3 = até o fim do curso.
export const CONTROLS = [
  { id: "atpEnd", label: "Quando o ATP acaba", min: 0, max: 3, step: 1, unit: "/3 do curso" },
];

// Rótulos sem "Pi" nem "µm": a CSS do player põe o rótulo em caixa alta (armadilha de siglas).
export const TELEMETRY = [
  {
    id: "sarcomereUm",
    label: "Sarcômero",
    formatSrc: "(s) => `${Number(s.sarcomereUm).toFixed(2).replace('.', ',')} µm`",
  },
  {
    id: "state",
    label: "Estado",
    formatSrc:
      "(s) => ({ encurtando: 'encurtando', travado: 'travado sem ATP', 'linhas-z': 'linhas Z encostaram' })[s.state] || String(s.state)",
  },
  { id: "atpLabel", label: "ATP", formatSrc: "(s) => String(s.atpLabel)" },
];

// Desafio: travar depois de começar a encurtar e antes de as linhas Z encostarem → atpEnd 1 ou 2.
// finalState e atpEnd não dependem de t (ruling R4).
export const CHALLENGE = {
  prompt:
    "Em Ajustar, escolha quando o ATP acaba para que o sarcômero trave depois de começar a encurtar e antes de as linhas Z encostarem na miosina.",
  checkSrc: "(sim) => sim.finalState === 'travado' && sim.atpEnd >= 1",
  successText:
    "Verificado: neste modelo, o ATP acabou no meio do curso, e o sarcômero travou depois de começar a encurtar e antes de as linhas Z encostarem na miosina.",
};

// callouts: rótulos na ordem de prioridade; cada build escolhe os alvos (o Engine C usa só 1).
export const STEPS_TEXT = [
  {
    tab: "Visão geral",
    title: "O sarcômero encurta por deslizamento",
    narration:
      "O sarcômero é o trecho da miofibrila entre duas linhas Z. Os filamentos finos, de actina, saem das linhas Z; os grossos, de miosina, ficam no centro. Na contração, a actina desliza sobre a miosina e puxa as linhas Z em direção às pontas da miosina: a banda I se estreita, e a banda A, que tem o comprimento do filamento grosso, não muda. Neste modelo, o sarcômero começa com 2,2 micrômetros.",
    callouts: ["Linha Z", "Banda I se estreita"],
  },
  {
    tab: "Onde a força nasce",
    title: "A cabeça da miosina, diante da actina",
    narration:
      "O filamento grosso tem cabeças que se projetam para a actina, menos numa região central de cerca de 0,2 micrômetro. A cabeça da miosina cliva o ATP e usa essa energia para a contração. A câmera desce até uma cabeça, desenhada maior que o real. Esta lição supõe os sítios ativos da actina já descobertos; o papel do cálcio fica para outra lição.",
    variant: "com-atp",
    callouts: ["Cabeça da miosina", "Actina (filamento fino)"],
  },
  {
    tab: "O ATP solta e arma",
    title: "Um novo ATP solta a cabeça; a clivagem a arma",
    narration:
      "Quando uma nova molécula de ATP se liga à cabeça, ela se desprende da actina. A cabeça então cliva o ATP, mas o ADP e o fosfato, o Pi, continuam ligados a ela. A energia volta a pôr a cabeça perpendicular, armada como uma mola, ainda sem se ligar à actina.",
    variant: "com-atp",
    callouts: ["ATP, depois ADP + Pi", "Cabeça da miosina"],
  },
  {
    tab: "Golpe de força",
    title: "Ligada à actina, a cabeça inclina e puxa",
    narration:
      "A cabeça armada se liga a um sítio ativo da actina. A ligação muda a forma da cabeça, que se inclina em direção ao braço e puxa o filamento de actina. O ADP sai depois do golpe, e um novo ATP solta a cabeça para a próxima volta. Os dois livros divergem sobre o momento exato em que o Pi sai; veja Evidências.",
    variant: "com-atp",
    callouts: ["Cabeça da miosina", "Actina puxada no golpe"],
  },
  {
    tab: "Quando o ATP acaba",
    title: "Sem ATP, a cabeça não se solta",
    narration:
      "Sem ATP ligado, a cabeça fica presa à actina. É a rigidez do rigor mortis, que resulta da perda de todo o ATP, necessário para separar as pontes cruzadas. Neste modelo, quando o ATP acaba, nenhuma cabeça se solta e o sarcômero trava no comprimento em que estava. Com ATP até o fim, ele encurta até as linhas Z encostarem nos filamentos de miosina.",
    variant: "sem-atp",
    callouts: ["Cabeças presas à actina", "Linha Z"],
    tryOut: CHALLENGE,
  },
];
