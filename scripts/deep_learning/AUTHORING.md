# Deep Learning Models Atlas — guia de autoria

`deep_learning.html` (raiz do site) é gerado por `python scripts/deep_learning/build.py` a partir de `src/`:
`style.css`, `shell.html`, `books.js`, `engine.js` (motor e API documentada no cabeçalho) e `src/models/*.js` (um ou mais modelos por arquivo).
Exemplos de referência: `10_ff_mlp.js` (treino ao vivo), `30_rnn_lstm.js` (diagrama de célula), `40_tf_transformer.js` (diagrama alto, zoom, três gráficos).

## O que cada modelo precisa ter
1. **Diagrama técnico, não fluxograma.** Mostra a arquitetura como nos artigos e livros: tensores com formas reais
   (`D.tensor`, `D.maps`, `dims:'6@28×28'`), operações (`D.op`), pesos, conexões residuais, máscaras, cabeças,
   dimensões do artigo. Cada peça tem `s` (passo em que aparece) e `n` (cor/selo do passo). Use 5 a 8 passos.
2. **Fórmula termo a termo** (`fm`): cada linha pertence a um passo (`n`) e pode acender em vários (`hot`).
   Cada passo traz `sym` (símbolos explicados) e, quando fizer sentido, `ex` (exemplo numérico). TeX com `\\` no JS.
3. **Resultado animado** (`charts`, 1 a 3 abas) com procedência honesta:
   `paper` = números reportados no artigo (cite a tabela/figura na `note`); `calc` = cálculo exato das equações;
   `sim` = simulação/ilustração didática. Nunca invente números atribuídos a artigos.
4. **Ficha** (`cards`: oque, intuicao, quando, limite, custo), **referências** (`refs`, com DOI/arXiv corretos)
   e **livros** (`books`, chaves de `books.js`; só cite capítulo quando tiver certeza).

## Convenções
- Português; termo original em inglês entre parênteses na primeira menção. Números com vírgula decimal (`api.nf`).
- `vb` padrão `0 0 960 440`; diagramas altos podem usar até `0 0 960 580`. Margem mínima de 14 unidades.
  Fontes do SVG: `t1` 14, `t2`/`tm` 11,5, rótulos matemáticos `m:true` (KaTeX_Math, 19). Nada abaixo de 10.
- Cores: o passo define a cor (`n`), nunca cores soltas no diagrama. Nos gráficos, séries em `DL.SER` na ordem fixa;
  texto sempre em tons de texto (`DL.TOK`), nunca na cor da série. Barras começam em zero; legenda com ≥ 2 séries;
  `api.hover` (tooltip) e `api.table` (botão “ver dados”) sempre que houver dados.
- Animação contínua própria: `tick(t,k,svg)` (sem custo quando o passo não é o seu) e `onStep(k,svg)`.
- Ano = primeira divulgação pública (arXiv ou periódico); `venue` = publicação canônica.
- Escreva arquivos com a ferramenta de escrita, não com heredoc do Bash (o Bash colapsa `\\`).

## Teste
```
python scripts/deep_learning/build.py --models "20_cnn_*.js" --out <scratch>/dl_cnn.html
DLPAGE=<scratch>/dl_cnn.html python <scratch>/shot.py "?qa&k=last#resnet" out.png 1600 900 8000
DLPAGE=<scratch>/dl_cnn.html python <scratch>/probe.py "?qa&k=2#resnet" "return document.querySelectorAll('.dsvg .in').length"
```
`?qa` desliga transições (captura estável), `?k=N` fixa o passo, `?tab=N` escolhe a aba do gráfico.
