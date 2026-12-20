# Autoria de diagramas técnicos para os vídeos (formato Deep Learning Atlas)

Objetivo: recriar, para cada modelo/tópico de um atlas, o **diagrama técnico animado no mesmo
padrão do Deep Learning Atlas** (`deep_learning.html`), no formato `DL.model({...})`. Cada arquivo
vira um vídeo vertical de 60 s (1080×1920, fundo escuro) para redes sociais: abertura com a frase-gancho,
5–7 passos (o diagrama acende e a câmera aproxima as peças do passo; legenda + fórmula + exemplo),
gráfico de resultado (~9 s) e encerramento com a referência.

## Leia antes de escrever (obrigatório)
1. `scripts/deep_learning/AUTHORING.md` (padrão de qualidade e convenções).
2. Cabeçalho de `scripts/deep_learning/src/engine.js` (linhas 1–50: API `DL.model` e primitivas `D.*`)
   e, se precisar, as implementações das primitivas (linhas 104–292) e dos gráficos `DL.C.*` (linhas 324–545).
3. Exemplos canônicos: `scripts/deep_learning/src/models/30_rnn_lstm.js` (célula com portas),
   `40_tf_transformer.js` (diagrama alto), `10_ff_mlp.js` (camadas + treino ao vivo), `20_cnn_resnet.js`.
4. Os dados-fonte do seu atlas (JSON em `scripts/video_modelos/atlas/<slug>/`) e o conteúdo
   correspondente na página HTML do atlas (veja seção "Fontes por atlas").

## Regras específicas do vídeo
- **Arquivo**: `scripts/video_modelos/atlas/<slug>/models/<file>` (nome de arquivo dado no JSON-fonte),
  um `DL.model({...})` por arquivo, `id` exatamente como no JSON. Escreva com a ferramenta Write
  (nunca heredoc do Bash: ele colapsa `\\`). TeX em strings JS com barra dupla (`'\\sigma'`).
- **Campos**: `id, name, full, year (ano da 1ª publicação do método, se houver), authors, venue, fam (chave do config.js),
  tipo, apps, summary, diaTitle, vb, legend, diagram, steps, fm, charts, cards, refs`; `books` opcional
  (só chaves que existam em `scripts/deep_learning/src/books.js`; na dúvida, `books:[]`).
- `name` curto (≤ 22 caracteres; o título encolhe sozinho, mas curto é melhor). `full` = subtítulo/nome completo.
- `summary`: **≤ 200 caracteres**, frase-gancho executiva (abre o vídeo).
- `steps`: **5 a 7** passos. `t` ≤ 20 caracteres; `d` ≤ 28 caracteres (pode ter `$TeX$`).
  `cap`: o vídeo mostra só até ~228 caracteres, cortando em **fim de frase**. Escreva as **duas primeiras
  frases** com a mensagem completa (~200 caracteres no total); frases extras podem existir para o atlas, mas
  não contam no vídeo. Cada passo tem `ex` (exemplo numérico curto, ≤ 60 caracteres visíveis, números
  coerentes com o modelo) **ou** `sym` (2 símbolos explicados).
- `fm`: uma linha por passo (`n` = passo), e **todo passo acende pelo menos uma linha** (`hot`).
  Cada linha deve caber larga na tela do celular: **largura visual ≤ ~45 caracteres de fórmula**
  (o lint acusa > 1000 px a 21 px). Fórmula longa → quebre em duas linhas de passos diferentes.
  `lbl` curto (≤ 60 caracteres).
- `charts`: **pelo menos 1**; o **primeiro** aparece no vídeo. Calculado em JS a partir das equações do
  modelo (`prov:'calc'`) sempre que possível; `sim` para simulação/ilustração didática (declare na `note`);
  `paper` só com números realmente reportados (cite tabela/figura). Nunca invente números atribuídos a
  artigos. `note` com as duas primeiras frases ≤ 220 caracteres. Use `DL.C.lines/bars/heat/scatter` ou `fn`
  próprio com `api` (veja os exemplos). Texto em `DL.TOK`, séries em `DL.SER`.
- `cards.intuicao` **≤ 170 caracteres** (aparece na fase de resultado). Demais fichas (`oque, quando, limite, custo`)
  curtas.
- `refs`: a **primeira** deve ser a fonte canônica (`k:'paper'`; aparece no encerramento). DOI/URL corretos;
  se não tiver certeza do DOI, cite sem `u`. Não invente.
- Português; termo original em inglês entre parênteses na 1ª menção; **vírgula decimal**; sem travessão
  em frases corridas (use vírgula, dois-pontos ou parênteses).

## Regras do diagrama (o mais importante)
- **Diagrama técnico, não fluxograma**: mostre o mecanismo interno (matrizes, vetores, operadores Σ ⊙ ×,
  distribuições, árvores, portas, tensores com formas, curvas com dados, camadas, filas, réplicas, caches,
  tabelas). Glifos de dados (`D.bars`, `D.grid`, `D.curve`, `D.vec`, `D.tokens`) com números do exemplo.
- `vb` padrão `0 0 960 440`; até `0 0 960 580` se precisar de altura. Nada fora do viewBox (o lint acusa).
- **A câmera do vídeo aproxima o retângulo que envolve as peças acesas no passo** (zoom até 2,25×).
  Por isso: agrupe espacialmente o que acende em cada passo; evite que um passo acenda peças nos dois
  extremos do diagrama (vira zoom inútil); use `hot` com critério (contêineres grandes = `D.plate`, que é
  ignorada pela câmera).
- Fontes: no vídeo o diagrama inteiro aparece a ~0,55× — rótulos importantes ≥ 11,5 unidades; nada abaixo de 10.
- Cores: a cor vem do passo (`n`). **Não use cores fixas** (`fill:'#fff'`, `#15202c`...) no SVG; o estúdio é
  escuro e remapeia neutros, mas cores fixas costumam ficar feias. Use as classes (`c:'dark'|'soft'|'gold'|'ghost'`).
- Coordenadas alinhadas, setas ortogonais, nada encostando, nenhum texto estourando caixa.
  Larguras de texto: `t1` 14 px ≈ 7,8 px/caractere; `t2` 11,5 px ≈ 6 px/caractere.

## QA (obrigatório para cada modelo)
```
set VQA_DIR=<sua pasta de QA dada no briefing>
python scripts/video_modelos/qa_model.py --atlas <slug> --ids id1,id2 --port <sua porta>
```
(no Bash: `VQA_DIR=... python scripts/video_modelos/qa_model.py ...`). O script monta o estúdio só com os
arquivos dos ids pedidos, roda o lint (campos, tamanhos, fórmula larga, peças fora do viewBox, erros JS) e
grava uma prancha PNG por modelo (abertura, cada passo, resultado, encerramento) em `<VQA_DIR>/<slug>/<id>.png`.
**Abra cada prancha com a ferramenta Read e corrija** sobreposições, texto cortado, zoom vazio, fórmula
minúscula, gráfico vazio. Meta: `TOTAL avisos: 0` (ou só avisos justificados no relatório final).
Não renderize vídeos, não edite o motor/estúdio (`scripts/deep_learning/src/*`, `scripts/video_modelos/studio/*`,
`build_dl.py`, `qa_model.py`, `vidcap.py`) nem arquivos de outros agentes. Se achar um defeito do motor, relate.

## Fontes por atlas
- **bancario** (`atlas_quantitativo_bancario.html`): `atlas/bancario/source_models.json` traz, por modelo, `id`,
  `file`, `fam`, `name`, `family`, `tasks`, `formula`, `concept`, `application`, `source`, `sourceUrl`.
  A página tem pouco texto por modelo: use seu conhecimento técnico para o mecanismo, com a fórmula canônica
  e a aplicação bancária (PD/LGD/EAD, IFRS 9, Basileia, VaR/ES, ALM, liquidez). Ilustre com números bancários
  plausíveis e diga `sim`/`calc` com honestidade.
- **llm** (`architecture_ai.html`): `atlas/llm/source_topics.json` (`id`, `file`, `fam`, `title`, `kicker`).
  O conteúdo de cada tópico está em `T('<id>',{title, lead, body, callout, formulas, chart, code, practices, metrics, refs})`
  dentro da página (procure `T('<id>',`). Use as fórmulas, o gráfico (dados e tipo) e as referências de lá;
  o diagrama deve mostrar a arquitetura técnica (componentes, filas, caches, tensores, réplicas, contratos) com
  dimensões/valores reais do texto.
- **guia** (`guia_estatistica_econometria.html`): `atlas/guia/source_chapters.json` (`id`, `file`, `fam`, `title`,
  `subtitle`). Cada capítulo está em `G.chapter('<id>',{...})` (procure a string); contém seções com texto,
  fórmulas, fluxos, código e notas. Escolha o **método central do capítulo** e faça dele o diagrama técnico
  (ex.: Cálculo I → aproximação de Taylor e convexidade aplicadas a preço de título; Inferência I → máxima
  verossimilhança: escore, informação de Fisher, Newton–Raphson). `name` = título do capítulo (curto),
  `full` = o método mostrado. Sem `year` quando não houver um artigo canônico.

## Relatório final (sua última mensagem)
Liste: ids concluídos, avisos de lint remanescentes e por quê, referências cujo DOI não pôde ser confirmado,
e qualquer suspeita de defeito do motor/estúdio.
