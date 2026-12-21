# Fisiologia, metabolismo e corpo humano (pt-BR)

Leia este manual antes de criar uma lição sobre fisiologia, bioquímica, metabolismo, nutrição, exercício ou anatomia, e sempre que o pedido vier em português. Ele não troca o pipeline do `SKILL.md`: acrescenta as regras de domínio. As lições servem para aula, liga acadêmica e explicação a pacientes, e um número numa animação é lido como dado real. Por isso, a maior parte destas regras trata de deixar claro o que é medido, o que é ilustrativo e o que a lição não diz.

## Escopo e limite de segurança

A lição explica **mecanismos**: como algo funciona e o que muda quando uma variável muda. Ela não traz:

- doses, posologia, quantidades de suplemento ou de nutriente para alguém usar;
- condutas clínicas, prescrições ou metas individuais;
- diagnóstico, nem a interpretação de exames de uma pessoa.

Motivo: quem vê uma animação didática tende a tomar o número em destaque como recomendação, e o painel de evidências não acompanha prints e recortes. Quando o protocolo de um estudo importa para entender o resultado (ex.: Harris 1992, 5 g quatro a seis vezes ao dia), ele aparece **só** no trecho citado e no `basis` do claim, dito como desenho do estudo. Título, narração, callouts, rótulos do diagrama e desafios ficam sem dose. Pedido de dose ou conduta: explique o limite ao usuário e ofereça a lição do mecanismo.

Inclua em `limits` uma linha como: "Material educativo sobre o mecanismo; não é recomendação de suplementação, dose ou conduta."

## Motor e modo: passe sempre `--engine` e `--mode`

O roteador (`src/studio/router.mjs`) reconhece só palavras-chave em inglês. Um pedido em português cai no Engine C com confiança baixa e no modo interactive, mesmo quando a pessoa pede uma aula guiada. Decida você e passe os dois flags no `new-studio.mjs`.

| Tema | Motor |
|---|---|
| Tema | 2D (Engine C) | 3D (Engine A) |
|---|---|---|
| Vias metabólicas, sistemas energéticos, balanços (energia, nitrogênio, hídrico), regulação hormonal, retroalimentação, cinética de absorção, curvas glicêmicas | O fluxo, o ciclo ou a curva: `flowPipe`, `stageNode`, `track`; para curvas e cinética no tempo, `plot`: `stage.plot(id, spec)` desenha um gráfico de linha no tempo, aceita curva de referência tracejada com `style: "ghost"` e cria as âncoras `<serie>_peak` e `<serie>_end` | Sem forma própria, mostra a estrutura onde o processo acontece (ex.: vilosidade e capilar para a glicemia) |
| Estrutura com forma real: corte de coração, néfron, vilosidade intestinal, sarcômero, alvéolo | O mesmo processo como diagrama (fluxo, ciclo ou curva) | A forma, com o cabeçalho `VERIFIED_ARCHITECTURE` medido em livro-texto |

Toda lição de fisiologia sai em A e C, como lições irmãs: `<tema>-3d` com Engine A e `<tema>-2d` com Engine C, com o mesmo `model.mjs`, as mesmas fontes e o mesmo texto (um `lesson.mjs` compartilhado na pasta da 3D, importado pela 2D). `creatina-atp` e `glicemia-refeicao-mista` são lições anteriores, só em 2D.

| O pedido diz | Modo |
|---|---|
| "aula", "explique passo a passo", "me guie", "narração", "para apresentar" | `studio` |
| "simule", "e se", "compare", "quero mexer", "brincar com" | `interactive` |

## Idioma

Escreva em pt-BR tudo o que o aluno lê ou ouve: título, `about`, abas, narração, callouts, rótulos de variantes e controles, telemetria, desafio, `limits` e o `text`/`basis` dos claims. Use os termos do livro-texto brasileiro ("creatina quinase" ou "creatina-cinase", "fosfocreatina"). Os trechos em `passages` ficam no idioma da fonte. Passe `lang: "pt-BR"` ao `studioPage()` no `build.mjs` para traduzir os botões fixos do player ("Reproduzir", "Evidências", "Agora é sua vez"). Toda mudança no HTML invalida as fotos de `shots/` e a revisão: recompile, refaça as fotos e revise de novo.

## Fontes, em ordem de preferência

1. **Diretrizes e posicionamentos** de sociedades (SBD, SBC, ABNE, ISSN, ACSM): para efeitos de intervenção.
2. **Livros-texto de referência** (Guyton & Hall, Lehninger, Wallach…): para mecanismos, valores fisiológicos e anatomia.
3. **Artigos primários e revisões** no PubMed (use o conector PubMed quando houver): para resultados específicos. Prefira o resumo oficial como snapshot.

Se o usuário tiver uma base local de skills de livros (ex.: `guyton-fisiologia-medica`, `lehninger-bioquimica-6ed` num projeto de saúde), use-a para **achar** capítulo e página. Não cite o texto da skill: ele é uma síntese, não a fonte. Abra o PDF original, extraia o parágrafo (`pdftotext -f <p> -l <p>`) e salve esse texto em `.sources/<id>.txt`. Fonte local usa `revision` (edição e ano) no lugar de `url`. Ao extrair, tire marcas d'água de compra (e-mail, CPF, número de transação): elas nunca entram em snapshot, claim ou lição.

Os `.sources/` já estão no `.gitignore` do projeto. Trechos de livro com direitos autorais ficam só na máquina local; no repositório entram apenas as citações curtas em `passages`.

## O que é medido e o que é ilustrativo

- Todo número do modelo que não vem de uma medida citada (estoques, taxas, constantes, limiares) é `illustrative` ou `estimated`, com `basis` explicando a escolha. A narração do passo de teste diz "no modelo" ou "no modelo ilustrativo".
- Número citado leva a condição populacional da fonte (adultos saudáveis, atletas treinados, DRC em diálise, n do estudo). Não arredonde e não generalize além da amostra.
- `limits` lista, no mínimo: as vias ou os sistemas que o modelo ignora (ex.: glicólise e oxidação num modelo de fosfocreatina); a variação individual (respondedores e não respondedores, estado basal, sexo, idade, treino); a escala de tempo que o modelo representa.
- Se as fontes divergem, use `disputed` com as duas posições, e não escolha uma em silêncio.

## Armadilhas do pipeline já vistas

1. `evidence.domain` só aceita benchmark packs registrados em `domains/index.mjs`. Fora disso o build falha com "Unknown benchmark domain". Não use esse campo.
2. Em `cases[]`, `accepted` diz se o **desafio** aceita aquele estado, e não se o claim é verdadeiro. Casos de claims `preset` costumam ter `accepted: false`.
3. Claim `simulated` com `when: "preset"` precisa de casos de referência para a variante dele e de um vizinho errado.
4. Claim `sourced` falha se um número do `text` não aparece no trecho citado. Use o trecho inteiro que contém o número, ou tire o número do texto.
5. Ordem das evidências: `--hash .sources/<id>.txt` → build com `draft: true` → `--outline dist/<slug>.html` → preencher `coverage` → remover `draft`.
6. Engine C: o rótulo de `flowPipe` é cortado em tubos curtos e um sublabel longo estoura o nó. Use textos curtos e confira os PNGs em `shots/`.
7. Rótulos do diagrama (`value`, `sublabel`) também são texto para o aluno: nada de dose ali.
8. Engine C: `stageNode` recebe `x`/`y` como **canto superior esquerdo**, não como centro. Um `flowPipe` com ids de nó sai da **base** da origem e entra pelo **topo** do destino, o que serve para fluxos verticais. Em vias desenhadas da esquerda para a direita, passe coordenadas de borda (`from: [xDireita, yCentro]`, `to: [xEsquerda, yCentro]`); senão os conectores saem com "rabos" por baixo das caixas.
9. Chamada presa a um nó (`target: "pcr"`) aponta para o centro, onde está o texto, e a linha corta o valor. Use `pcr_top` ou `pcr_bottom`. Não repita numa chamada o que o `sublabel` já mostra. O `check-studio` também testa 360×640: uma chamada `bottom` perto da legenda reprova no celular.
10. O enunciado do desafio (`prompt`), o `checkSrc`, o `successText` e o claim `when: "success"` dizem exatamente as mesmas condições (um aluno que cumpre o enunciado ao pé da letra tem de ver o sucesso; atenção a valores que arredondam para o limiar), inclusive os controles que o aluno pode mexer além do pedido (ex.: intensidade). Inclua um caso vizinho errado para cada condição.
11. Se a chamada de um passo fala da variante com intervenção ("Reserva maior de PCr"), trave o passo nessa variante (`variant: "creatina"`); senão ela aponta para o valor do placebo.
12. O `check-studio` espera só 380 ms depois de trocar de passo antes de fotografar. Quando o passo trava outra variante, a foto pode pegar a transição no meio e sair com botões apagados, e o revisor visual reprova por isso. Abra os 4 PNGs antes de gerar o brief; se algum estiver apagado, rode o `check-studio --shots` de novo.
13. O selo (`studio-review verify`) exige o veredito "supported" para todo claim `sourced`, `derived` ou `simulated`; só `unknown`, `disputed`, `estimated`, `analogy` e `illustrative` aceitam "qualified" (`src/review/review-record.mjs:42`). O prompt do `studio-review brief` não diz isso ao revisor: diga você, senão ele marca um `derived` como "qualified" e a verificação falha. Se a frase do aluno for além do trecho citado (acrescentar condição, como "em repouso", ou tirar ressalva, como "aparente" e "pode ajudar a explicar"), o revisor marca "qualified" e o selo reprova. Escreva o texto e a narração com o mesmo alcance da fonte, e não ligue um claim só a um título que não afirma nada.
14. O snapshot em `.sources/` é a fonte copiada sem cortes (o resumo inteiro do PubMed, o parágrafo inteiro do livro), não uma seleção de frases. O `passages` é um trecho contínuo dele. Juntar duas frases distantes num trecho só esconde o contexto entre elas (ex.: Harris 1992, em que a fração "~20% como PCr" vem de 3 dos 17 indivíduos) e o revisor bloqueia. Se a frase do aluno precisa de duas partes da fonte, faça dois claims.
15. Engine C: no tema escuro, um `stageNode` com `state: "muted"` vira um bloco cinza opaco com texto ilegível (o nó fica com 36% de opacidade sobre o fundo escuro). Use `muted` só para o que está de fato fora de cena. Para um cenário selecionado, como "Sem suplemento" no placebo, use `idle`.
16. Além da ressalva, mantenha a precisão da fonte. Trocar "cerca de 20% ou mais" por "parte" não é erro, mas o revisor marca "qualified", e o selo só aceita "supported" num claim `sourced`. Use o número da fonte, com a mesma ressalva e o mesmo alcance, como em "Onde a captação foi acompanhada, cerca de 20% ou mais…". Escopo é o primeiro motivo de reprovação nas lições de fisiologia: a creatina-atp precisou de 4 rodadas, e o revisor só apontou o título da página ("aumenta a ressíntese") na 2ª. Antes do primeiro brief, confira frase por frase: estudo único ou consenso? população? ressalva? precisão?
17. As fotos do `check-studio` não são determinísticas: as partículas animadas dos `flowPipe` mudam de uma execução para outra (até ~45 mil pixels na creatina-atp). Para provar que uma mudança no motor não alterou uma lição, compare as máscaras de diferença (só as regiões das partículas podem mudar), não a contagem de pixels.
18. Escala escondida no controle: um controle de 0 a 3 cujos níveis valiam 0, 5, 10 e 30 g dava passos desiguais (proteína 100 → 95 → 90 → 70) e contradizia o "efeito linear" citado; o revisor de conceito bloqueou. Deixe os níveis do controle igualmente espaçados, ou rotulados.
19. Nó `active` fora do `focus` do passo fica com borda de destaque mas esmaecido (subtítulo ~1,7:1). Todo nó desenhado `active` num passo entra no `focus` dele.
20. O `check-studio` exige que as variantes difiram já no passo 0. Se o passo 0 trava um estado neutro (ex.: quantidade 0), acrescente uma telemetria verdadeira que mude por variante (ex.: "Aba: + gordura").
21. Uma série que some (quantidade 0) leva junto a âncora `curva_peak`. Se uma chamada aponta para ela, remapeie para a série de referência nesse estado.
22. Re-selar não é formalidade: revisores novos podem bloquear o que antes era nit (na creatina-atp, "Revisões indicam" com uma única fonte citada).
23. O player só passa o tempo ao modelo se `simModel.length >= 3`: um parâmetro com valor padrão (`t = 0`) derruba o `length` para 2 e o sarcômero nunca encurtava. Declare `simModel(params, variant, t)` e trate o padrão dentro do corpo.
24. As fotos do `check-studio` caem cerca de 1,4 s depois da entrada no passo, sempre na mesma fase de um ciclo animado: o passo "Golpe de força" mostrava a cabeça armada. Para um passo que ensina uma fase, desloque a fase exibida pelo passo (3D: cabeça em destaque; 2D: nó aceso), sem mudar o modelo.
25. O `check-studio` avalia e reexecuta os casos de referência em t = 0: para um modelo que muda no tempo, exponha também campos que não dependem de t (no sarcômero, `lockUm` e `finalState`) e verifique os casos neles.
26. A lição 2D irmã não herda o "chrome" da 3D: passe `hint: ""` e um `about` próprio, senão aparece "Arraste para girar" e "em corte" num diagrama.
27. Controle com unidade não tem rótulo por nível: "Quando o ATP acaba: 3/3 do curso" dizia o contrário do modelo, em que o nível 3 quer dizer que o ATP dura o curso inteiro. Escolha um nome que leia certo em todos os níveis ("ATP dura: 0/3 … 3/3 do curso") e ponha a frase exata na telemetria.
28. Ressalva da fonte vale para a frase: o ciclo do Guyton abre com "Acredita-se que a seguinte sequência…"; afirmar os passos como fato exige um segundo trecho sem ressalva (aqui, do Lehninger) ou a ressalva na narração.
29. PDF convertido de EPUB perde a ligadura "fi" ("lamentos" por "filamentos"): restaure no snapshot e registre o reparo no cabeçalho dele antes de citar.
30. No celular (360×640), o cartão do desafio do player cobre o centro da cena e não recolhe; deixe o essencial do passo do desafio fora do centro ou aceite e registre.
31. O relógio do desafio é o do passo: `stepStartTime` só zera na troca de passo, e mudar um controle ou cenário refaz o curso desde t = 0 desse passo. Não escreva o `successText` como evento passado ("travou"), e sim como regra do nível ("trava"). Num estado terminal do modelo (travado), a cena salta direto para o valor do modelo, sem `ease`; senão o sarcômero parecia encurtar sem ATP.
32. A lição 2D irmã não tem `.sources/` própria, e o `verify` e o `evidence-sources` procuram `.sources` ao lado do `review.json`. Passe `--sources examples/studio/<tema>-3d/.sources` nos dois comandos da 2D.
33. Engine C: o `stageNode` anda em `x`/`y` com mola (rigidez 210), e só a largura muda na hora. Para um estado que precisa saltar, rode quadros extras de `stage.render(0.1)` no mesmo `update`, só quando o salto acontece e fora da troca de passo (R22). Fica assim até o Engine C ganhar uma opção de salto.
34. Engine C: um nó criado com `visible: false` continua com o id registrado. Use isso quando um elemento some num passo mas o id segue em `focus` ou `reveal`; se o nó nem for criado, o `check-studio` reprova com "unknown focus ID".
35. O cartão do desafio cobre também a borda esquerda da cena no desktop (até ~356 px CSS), não só o centro no celular. No 2D do sarcômero, a saída foi um preset de câmera só para o passo do desafio.
36. O selo calcula o hash dos bytes crus do `model.mjs`, e o build embute o arquivo cru no HTML. Com `core.autocrlf=true`, um checkout novo grava CRLF e o `verify` reprova. Fixe o LF do `model.mjs` da lição no `.gitattributes`, só para esse caminho (a creatina foi selada em CRLF).
37. As notas `meaning` dos revisores seguem o formato do validador: cada nota com 15 caracteres ou mais e sem repetição; num claim `disputed`, uma fonte "supports" e outra "disagrees"; notas de citação com 12 caracteres ou mais. Rode o `studio-review verify` com o registro dos revisores antes do merge, para pegar nota fora do formato.
38. Depois do selo, não rode `check-studio --shots` de novo: as fotos não são determinísticas (armadilha 17), o `review.json` guarda o hash de cada PNG, e `shots/` fica fora do git. Guarde uma cópia das fotos seladas. Um rebuild com os mesmos bytes deixa as fotos "velhas" pela data; recopie a cópia selada em vez de fotografar de novo.
39. Largura da telemetria: a 1280×800 a coluna de telemetria (`.sd-right`) tem só ~424 px, então 4 itens ocupam 2 linhas, e a linha 2 começa com um "·" órfão vindo do CSS do motor. Não corte telemetria obrigatória para caber numa linha; 2 linhas é aceitável.
40. Hora da foto num processo que acontece uma vez e termina: o relógio é o do passo (`stepStartTime`, armadilha 31), tempo real desde a entrada no passo. A armadilha 24 (~1,4 s) vale para o `check-studio` em geral; na vilosidade, a janela medida no Engine C em headless foi de 18 a 38 s depois da entrada (o trabalho por passo é lento) e a do Engine A cerca de 1 s. Para o esvaziamento do lúmen, faça o curso ilustrativo longo o bastante para que as fotos dos passos de ensino caiam no meio dele: aqui o curso foi de 12 s para 30 s para 60 s, com as mesmas razões. A armadilha 24 trata de processos cíclicos; esta, dos que correm só uma vez.
41. Forma fechada com exponenciais estoura em t grande: `Math.exp(b·s)` deu NaN em t ≈ 2.360 s com τ = 5. Some os expoentes antes de chamar `exp` e mantenha um teste em t = 1e6.
42. Reparo de snapshot em PDF convertido de EPUB: um bloco de figura pode partir uma frase. Junte a frase e mova o bloco para o fim do snapshot, marcado "[BLOCO REALOCADO]" e registrado no cabeçalho; nenhum trecho citado pode atravessar a mudança. Texto lido da imagem da página vai entre colchetes, e trecho entre colchetes nunca é citado como transcrição exata.
43. Anatomia vem do texto da fonte, não do desenho dela. O projeto dizia "capilar no centro", mas a Fig. 66.6 do Guyton põe o lácteo no centro, e a posição do capilar só aparece no desenho. O texto da lição diz "lácteo central" e não diz onde ficam os capilares.
44. Quando as fontes divergem num número mostrado por partículas, elas não podem sugerir razão fixa. Na⁺ por glicose no SGLT1 é 1:1 no Guyton e 2:1 no Lehninger: as travessias de Na⁺ ficam atreladas a cada travessia de glicose com contagem variável, e o claim é `disputed`.
45. Um `lesson.mjs` compartilhado usa palavras neutras quanto ao motor. "Ao lado, ampliado e em corte, em cima/embaixo" valia só para a 3D e precisou ser reescrito.
46. Os chips de callout do Engine A têm ~220 px de largura e truncam com "…". Mantenha os callouts curtos e confira no PNG.
47. O comportamento assintótico do modelo tem de bater com o texto. O modelo decai para zero sem chegar lá, então o texto diz "quase nenhuma / quase zero", e não "cai até zero / não entra". A fonte também diz "praticamente".

## Revisão

Siga o passo 4 do `SKILL.md` com dois verificadores independentes, no modelo mais forte disponível. Entregue ao verificador conceitual os caminhos dos `.sources/` e dos originais (PDF ou DOI) para que ele confira as fontes por conta própria. Uma lição sem revisão independente aprovada fica marcada como rascunho.

Lições de referência: o par [`examples/studio/sarcomero-3d`](../examples/studio/sarcomero-3d) e [`examples/studio/sarcomero-2d`](../examples/studio/sarcomero-2d); o par de membrana e transporte [`examples/studio/vilosidade-glicose-3d`](../examples/studio/vilosidade-glicose-3d) e [`examples/studio/vilosidade-glicose-2d`](../examples/studio/vilosidade-glicose-2d); e as lições só em 2D [`examples/studio/creatina-atp`](../examples/studio/creatina-atp) e [`examples/studio/glicemia-refeicao-mista`](../examples/studio/glicemia-refeicao-mista).
48. Antes de fotografar, confira por coordenadas, em 1440×900, 1280×800 e 360×640, o que o olho deixa passar. O teste tem de cobrir segmentos além de retângulos: as linhas do cone de zoom e as linhas-guia dos callouts contra as pílulas, a legenda e o cartão do desafio. Uma linha-guia paralela a menos de ~4 px da borda de uma peça por mais de 20 px conta como sobreposição. Na vilosidade, o cone da 3D escapou da checagem só com retângulos e custou a 4ª rodada de selo.
49. Para esconder pílulas secundárias ou o cone de zoom no retrato, devolva `visible: false` em `getCalloutPos` e declare o corte nos `limits` do `evidence.json`. No Engine C o passo tem um único callout: escondê-lo deixa o passo sem callout, e a narração tem de carregar a informação.
