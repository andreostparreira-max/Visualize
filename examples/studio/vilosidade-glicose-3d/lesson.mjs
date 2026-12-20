// Texto e interface compartilhados pelas lições irmãs vilosidade-glicose-3d (Engine A) e vilosidade-glicose-2d (Engine C).
// Cada build junta isto ao que é do seu motor (foco, câmera, alvos das chamadas, revelação).
// Fontes de cada frase: fact-sheet da lição 4 (Guyton caps. 4 e 66 pela página do PDF; Lehninger cap. 11).
// Na⁺ por glicose no SGLT1: os livros divergem (ruling R2); nenhum texto diz o número.

export const TITLE = "Vilosidade: a bomba de Na⁺/K⁺ e a glicose";
export const ABOUT = "Enterócito ampliado · ritmo ilustrativo";

export const VARIANTS_UI = [
  { name: "bomba-ativa", label: "Bomba ativa", defaults: { pumpLevel: 3 } },
  { name: "bomba-parada", label: "Bomba parada", defaults: { pumpLevel: 0 } },
];

// 4 níveis igualmente espaçados (armadilha 18), lidos como "Bomba funciona 0/3 … 3/3 do curso" (armadilha 27):
// 0/3 = parada desde o início, 1/3, 2/3, 3/3 = funciona o curso todo (nunca para). O curso é o tempo que o lúmen
// leva para esvaziar com a bomba funcionando.
export const CONTROLS = [
  { id: "pumpLevel", label: "Bomba funciona", min: 0, max: 3, step: 1, unit: "/3 do curso" },
];

// Rótulos sem "Na⁺": a CSS do player põe o rótulo da telemetria em caixa alta (viraria "NA⁺").
// Conteúdo do spec (ruling R7): até 2 linhas em 1280 e 1440. O "·" órfão no começo da 2ª linha vem da CSS do
// player e foi aceito. Estado com no máximo 12 caracteres, verdadeiro em todo nível e cenário.
export const TELEMETRY = [
  { id: "naInMEq", label: "Sódio dentro", formatSrc: "(s) => `${Math.round(s.naInMEq)} mEq/L (modelo)`" },
  { id: "lumenPct", label: "Glicose no lúmen", formatSrc: "(s) => `${Math.round(s.lumenPct)}%`" },
  { id: "bloodPct", label: "Glicose no sangue", formatSrc: "(s) => `${Math.round(s.bloodPct)}%`" },
  {
    id: "state",
    label: "Estado",
    formatSrc:
      "(s) => s.state === 'lumen-vazio' ? 'lúmen vazio' : s.state === 'absorvendo' ? 'absorvendo' : 'bomba parada'",
  },
];

// Desafio: a bomba para depois de alguma glicose entrar e antes de o lúmen esvaziar → pumpLevel 1 ou 2.
// finalState e finalBloodPct não dependem de t (armadilha 25): finalState 'parada' = o lúmen não esvazia
// (níveis 0–2); finalBloodPct > 0 = alguma glicose entrou (toda a que entra chega ao sangue).
export const CHALLENGE = {
  prompt:
    "Em Ajustar, escolha por quanto do curso a bomba funciona para que ela pare depois de alguma glicose entrar na célula e antes de o lúmen esvaziar.",
  checkSrc: "(sim) => sim.finalState === 'parada' && sim.finalBloodPct > 0",
  successText:
    "Verificado: neste modelo, com a bomba funcionando 1/3 ou 2/3 do curso, ela para depois de alguma glicose entrar na célula e antes de o lúmen esvaziar.",
};

// Linhas comuns de `limits` dos dois evidence.json (cada um acrescenta as linhas do seu motor antes da última).
// Não entra no HTML: é a referência do texto; mudar aqui pede mudar os dois evidence.json.
export const LIMITS_TEXT = [
  "Ritmo ilustrativo: com a bomba funcionando, o curso inteiro dura 60 s, e depois que a bomba para o sódio de dentro sobe com constante de tempo de 10 s; não são medidas.",
  "As porcentagens de glicose (no lúmen, na célula e no sangue) são quantidades do modelo, em % da glicose que estava no lúmen no começo do curso, e não medidas.",
  "Os valores de sódio (cerca de 50 mEq/L na célula e normalmente cerca de 142 mEq/L no quimo) vêm do Guyton; o modelo usa esses números como exatos.",
  "Com a bomba funcionando 0/3 do curso, ela já está parada no começo, com o sódio de dentro igual ao do quimo: o gradiente já está desfeito e nenhuma glicose entra.",
  "A bomba parando no meio do curso é extrapolação do modelo a partir de «sem transporte de sódio, praticamente nenhuma glicose é absorvida»; o modelo não diz por que a bomba para. Depois da parada, a entrada de glicose decai com o gradiente e fica abaixo de 1% do ritmo inicial cerca de 46 s depois.",
  "O modelo supõe que, depois que a bomba para, a glicose que já está na célula continua saindo pelo GLUT2 como antes, porque a difusão facilitada não usa o sódio; as fontes não descrevem esse cenário.",
  "O Guyton e o Lehninger divergem sobre quantos íons sódio o SGLT1 leva por glicose (no Guyton, um sítio para o sódio e outro para a glicose; no Lehninger, dois Na⁺ por glicose); o desenho não mostra essa proporção.",
  "O modelo ignora frutose e GLUT5, galactose em detalhe, aminoácidos, água e cloreto, as junções entre as células e a regulação hormonal; ignora também o potencial de membrana, que no Lehninger é a segunda fonte de energia do simporte, ao lado da diferença de concentração de Na⁺.",
  "Não representa o tempo real de absorção, quanto de glicose se absorve numa refeição nem a variação entre pessoas.",
  "Trocar o cenário ou o controle recalcula o curso desde o início do passo.",
  "Material educativo sobre o mecanismo; não é recomendação de suplementação, dose ou conduta.",
];

// callouts: rótulos na ordem de prioridade; cada build escolhe os alvos (o Engine C usa só 1).
export const STEPS_TEXT = [
  {
    tab: "Visão geral",
    title: "A vilosidade: vasos sanguíneos e lácteo central",
    narration:
      "As vilosidades projetam-se cerca de 1 milímetro da superfície da mucosa do intestino delgado e aumentam a área de absorção em mais de 10 vezes. Cada vilosidade é coberta de enterócitos, as células epiteliais intestinais. A vilosidade tem um sistema vascular para a absorção no sangue portal e um vaso linfático lácteo central, para a absorção na linfa. O desenho mostra um enterócito fora de escala: a glicose vai do lúmen até o sangue.",
    callouts: ["Lácteo central (linfa)", "Capilares sanguíneos"],
  },
  {
    tab: "Borda em escova",
    title: "As microvilosidades multiplicam a área",
    narration:
      "A membrana apical do enterócito, voltada para o lúmen, forma a borda em escova: até 1.000 microvilosidades por célula, cada uma com 1 micrômetro de comprimento e 0,1 micrômetro de diâmetro. Essa borda aumenta a área exposta ao conteúdo intestinal em pelo menos mais 20 vezes. O desenho mostra bem menos microvilosidades.",
    callouts: ["Microvilosidades: 1 µm × 0,1 µm", "Membrana apical"],
  },
  {
    tab: "A bomba",
    title: "A bomba de Na⁺/K⁺ mantém o Na⁺ baixo dentro da célula",
    narration:
      "Na membrana basolateral, a bomba de sódio e potássio, a Na⁺/K⁺-ATPase, tira sódio da célula e põe potássio: para cada ATP convertido em ADP e Pi, ela desloca dois íons potássio para dentro e três íons sódio para fora. Com isso, o sódio dentro do enterócito fica baixo, cerca de 50 mEq/L, enquanto no quimo ele é normalmente de cerca de 142 mEq/L. A bomba não move glicose: ela cria o gradiente de sódio.",
    variant: "bomba-ativa",
    callouts: ["Bomba: 3 Na⁺ saem, 2 K⁺ entram", "Na⁺ baixo dentro da célula"],
  },
  {
    tab: "SGLT1",
    title: "Na⁺ e glicose entram juntos pelo SGLT1",
    narration:
      "Na borda em escova, o sódio se liga ao SGLT1, que só o leva para dentro quando também se liga à glicose; os dois entram juntos, a favor do gradiente de sódio. É um transporte ativo secundário: a energia vem do gradiente de sódio criado pela bomba. O Guyton e o Lehninger divergem sobre quantos íons sódio entram com cada glicose; veja Evidências.",
    variant: "bomba-ativa",
    callouts: ["SGLT1: Na⁺ e glicose juntos", "Glicose no lúmen"],
  },
  {
    tab: "GLUT2",
    title: "A glicose sai para o sangue pelo GLUT2",
    narration:
      "Na membrana basolateral, outra proteína de transporte, o GLUT2, facilita a difusão da glicose para fora da célula, para o espaço paracelular e, então, para o sangue. O GLUT2 é um uniportador passivo de glicose: não leva sódio e não gasta ATP. A glicose sai por ele, e não pela bomba.",
    variant: "bomba-ativa",
    callouts: ["GLUT2", "Membrana basolateral"],
  },
  {
    tab: "Quando a bomba para",
    title: "Sem a bomba, o gradiente se desfaz e quase nenhuma glicose entra",
    narration:
      "Segundo o Guyton, sem transporte de sódio praticamente nenhuma glicose pode ser absorvida. Neste modelo, quando a bomba para, o sódio de dentro sobe em direção aos cerca de 142 mEq/L do quimo, o gradiente se desfaz e a entrada de glicose cai a quase zero, mesmo com glicose no lúmen. A glicose que já estava na célula continua saindo pelo GLUT2. O ritmo no tempo é ilustrativo.",
    variant: "bomba-parada",
    callouts: ["Sem a bomba, o Na⁺ dentro fica alto", "Sem gradiente, a glicose mal entra"],
    tryOut: CHALLENGE,
  },
];
