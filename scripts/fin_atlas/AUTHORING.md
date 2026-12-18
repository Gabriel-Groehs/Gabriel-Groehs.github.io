# Atlas FP&A, M&A e Contabilmetria — guia de autoria

Quatro atlas na raiz do site — `atlas_fpa.html`, `atlas_ma_valuation.html`, `atlas_contabilmetria.html`, `atlas_alm.html` —
gerados por `python scripts/fin_atlas/build.py` (partes de cada atlas em `ATLASES`, no build.py).
O motor, o estilo e a casca vêm de `scripts/deep_learning/src` (não edite lá para este atlas);
aqui ficam `src/books.js`, `src/config.js` (tipos e aplicações comuns; `fam` do modelo = atlas: `fpa` | `ma` | `cont` | `alm`) e `src/models/*.js`.
Leia antes: `scripts/deep_learning/AUTHORING.md` (formato `DL.model`, convenções) e o cabeçalho de
`scripts/deep_learning/src/engine.js` (primitivas `D.*` e gráficos `DL.C.*`).

## Barra de qualidade (pedido do autor)
O padrão é o TFT do Deep Learning Atlas (`scripts/deep_learning/src/models/70_ts_tft.js`):
diagrama técnico rico, não fluxograma. Painéis com rótulo (`D.plate`), estrutura interna real
(linhas da carteira, tranches de dívida, matrizes, mini-gráficos e mini-tabelas dentro do diagrama),
subpainéis que abrem um bloco interno, legenda, fórmula termo a termo com exemplo numérico resolvido.
Cada peça aparece no seu passo (`s`) e acende na cor do passo (`n`). 6 ou 7 passos.

## Regra do atlas: risco bancário em todo modelo
Todo modelo usa um **exemplo concreto de risco bancário**, com números coerentes do início ao fim:
margem financeira e custo de crédito (PD × LGD × EAD), covenants e alavancagem de um tomador,
provisões, capital, qualidade do lucro de quem pede crédito. Os números do exemplo aparecem no
diagrama, nas fórmulas (`ex`), nas legendas dos passos e no gráfico — sempre as mesmas contas.

## Honestidade
- `prov:'calc'` = contas exatas das fórmulas sobre o exemplo; `prov:'sim'` = dados sintéticos/ilustrativos
  (diga na `note`); `prov:'paper'` só com número publicado e tabela/figura citada.
- Referências com DOI correto. Não invente artigos, anos, páginas nem números atribuídos a autores.
- Nada de marcas, bancos ou empresas reais no exemplo: use “Banco” / “Cooperativa” / “Alvo S.A.”.

## Lições do piloto (aprovado pelo autor em 2026-12-18)
- Modelos de referência: `11_fpa_pvm.js`, `31_ma_lbo.js`, `51_cont_jones_mod.js`. Leia o da mesma família antes de escrever.
- **Uma única fonte de números**: constantes e uma função `run()` no topo do arquivo; diagrama, `ex`, legendas
  (template literals) e gráficos leem dela. Confira as contas com um script Python à parte.
- Títulos de passo com até ~20 caracteres (o lint do vídeo corta os longos); 1ª frase de cada `cap` ≤ 228 caracteres;
  `summary` ≤ 215; `cards.intuicao` ≤ 180. `d` do passo curto (cabe no cartão da trilha).
- Uma equação por linha de `fm` (linhas largas quebram na página e o lint acusa); divida em duas se precisar.
- `year`, `authors` e `venue` coerentes com o primeiro item de `refs` (o vídeo mostra esse item como a referência).
- Arquivos numerados por família: fpa 11–29, ma 31–49, cont 51–69, alm 71–89 (ver PLANO.md).
- Escreva só os seus arquivos; não edite engine, config, books nem modelos de outros.
- A página cabe numa tela (src/fit.css + fit.js, a partir de 1100×600): cabeçalho compacto, `summary` cortado em
  2 linhas, `d` do passo em 1 linha, fórmulas e gráfico juntos na coluna da direita (a lista de fórmulas rola).
  Por isso: `d` curto, no máximo 6–7 linhas de `fm`, `note` do gráfico em até ~3 linhas, e confira em 1600×900.

## Teste (rode e olhe as imagens antes de entregar)
```
python scripts/fin_atlas/build.py --models "<arquivo>.js" --out <scratch>/fin_<id>.html
PYLIB=<scratch>/pylib python scripts/fin_atlas/shot.py <scratch>/fin_<id>.html "?qa&k=0#<id>" <scratch>/<id>_k0.png 1600 900 9000 <porta>
   (repita com k = último passo e ?tab=1 para a segunda aba do gráfico)
cd scripts/video_modelos && PYLIB=<scratch>/pylib VTHEME=light PYTHONIOENCODING=utf-8 \
   python qa_model.py --atlas fin --ids <id> --out <scratch>/qa_fin --port <porta2>
   (lint do vídeo: 0 avisos; prancha em <scratch>/qa_fin/fin/<id>.png)
```
Escreva arquivos com a ferramenta de escrita (o Bash colapsa `\\`).
