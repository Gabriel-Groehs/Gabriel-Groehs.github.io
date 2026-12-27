# Atlas Quantitativo Bancário: gerador

`atlas_quantitativo_bancario.html` (raiz) é **gerado**. Edite aqui e rode:

```
python -X utf8 scripts/bank_atlas/build.py                 # escreve na raiz
python -X utf8 scripts/bank_atlas/build.py --out teste.html
python -X utf8 scripts/bank_atlas/qa.py teste.html pasta --passos --jobs 7       # todos os passos, ~90 s
python -X utf8 scripts/bank_atlas/qa.py teste.html pasta --ids garch,lasso
```

| Arquivo | Papel |
|---|---|
| `catalogo.py` | Partes, modelos, origem de cada laboratório (`LAB`), fórmulas das fichas (`TEX`), referências corrigidas (`REFS`), rótulos de fontes sem autor e ano (`AUTORES`), aplicações |
| `src/kit.js` | `KIT.lab`: laboratório de seis painéis com eixos, tabelas e estatística calculados no navegador |
| `src/models/*.js` | Laboratórios escritos para este atlas |
| `src/menu.js` | Sumário em árvore: grupos recolhidos nos três modos; a busca e o modelo aberto expandem só o necessário |
| `src/home.js`, `atlas.js`, `linha.js`, `capa.js`, `bank.css` | Abertura, comparador, busca, linha do tempo, capa, estilo |
| `src/ts_adapter.js` | Traz os laboratórios de `assets/ts-atlas-lab` para o mesmo painel |

Os demais laboratórios são lidos de `scripts/deep_learning`, `fin_atlas`, `llm_atlas`, `video_modelos/atlas` e `assets/ts-atlas-lab`, sem cópia: melhorou lá, basta rodar o build.

## Acrescentar um modelo ou laboratório

Os 190 modelos têm laboratório. Se um laboratório faltar, o modelo aparece como ficha (fórmula, uso e fonte) e o build avisa.

1. Escreva `KIT.lab({id:'meu_lab'}, () => { …contas…; return {full, summary, diaTitle, panels, steps, fm, charts, cards}; })` em `src/models/` (use `tobit` como modelo). A função só roda quando o modelo é aberto. Nos textos dos painéis, escreva `&lt;` no lugar de `<`. Seis painéis, um por passo; todo número sai de conta no arquivo.
2. Em `catalogo.py`, acrescente `'id_do_modelo': 'novo:meu_lab'` em `LAB`. Um laboratório pode atender a vários modelos.
3. Build, `qa.py --ids … --passos`, olhe a imagem, confira se cada frase bate com os números e refaça as contas por um cálculo independente.

Referência nova: confirme no Crossref que o DOI abre o artigo citado antes de publicar.
A versão anterior da página está em `arquivo/atlas_quantitativo_bancario/`.
