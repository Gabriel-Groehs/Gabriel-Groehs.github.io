# Guia de autoria · Laboratório "Modelos em execução" (time_series_atlas.html)

Cada modelo do atlas ganha um **laboratório**: diagrama técnico que se monta passo a passo,
fórmula KaTeX com termos numerados, linha "ao vivo" com os números da execução e gráfico de
resultado calculado em JS. As quatro peças são sincronizadas pela **cor do passo**.
Referência visual: slides 10–14 de `apresentacoes_mestrado/dissertacao_defesa.html`
(SARIMAX, LSTM, XGBoost, TFT, TimesFM, ver `modeloLab` a partir da linha ~1806).

Arquivos:
- `assets/ts-atlas-lab/lab.js` e `lab.css`: motor (não editar sem combinar).
- `assets/ts-atlas-lab/labs-*.js`: definições, um arquivo por grupo de famílias.
- Exemplares canônicos: **`sarima`** em `labs-estat.js` (diagrama de blocos com operadores,
  estimação real, gráfico com 2 painéis) e **`lstm`** em `labs-dl-seq.js` (célula neural com
  portas, medidores, passada real). Leia os dois inteiros antes de escrever.

## Padrão de qualidade

1. **Diagrama técnico, não fluxograma.** Desenhe o mecanismo interno do modelo: operadores
   (Σ, ×, +), atrasos `B`/`z⁻¹`, portas σ/tanh, rodovia de estado, matrizes de atenção, árvores,
   camadas de neurônios, patches, bases de Fourier, filtros. Inclua **glifos de dados calculados**
   (`K.spark`, `K.bars`, `K.grid`, `K.gate`, `K.curve`) com números de `R`.
2. **Cada passo acende algo** no diagrama (`hot`) **e** na fórmula (termo `[k, tex]`), e de
   preferência adiciona uma camada ao gráfico (`s:k`). O lint cobra isso.
3. **Linha ao vivo com números reais** em cada passo (`live: R => tex`), usando `LAB.tn(v, dec)`.
4. **Gráfico de resultado**: previsão × real com intervalos quando fizer sentido; um 2º painel
   com a grandeza interna do modelo (componentes, σ_t, portas, pesos, atenção, probabilidade de
   regime…). `readouts` com 2–4 métricas que contam até o valor.
5. **Honestidade**: `exec:'real'` (o modelo roda de verdade em JS), `'hibrida'` (parte roda, parte
   é fixa/aproximada) ou `'ilustrativa'` (forma ilustrativa). Diga em `execNote` exatamente o que
   é calculado. Nada de métricas inventadas: todo número exibido sai de `run()`.
6. **Idioma**: português, termo original em inglês entre parênteses na 1ª menção
   ("porta de esquecimento (*forget gate*)"). Frases curtas, executivas, tecnicamente exatas.
   Não use travessão (—) em frases corridas; prefira vírgula, dois-pontos ou parênteses.
7. **Desenho perfeito**: coordenadas alinhadas (múltiplos de 2), larguras coerentes, setas
   ortogonais, nada encostando, nada fora do viewBox, nenhum texto estourando caixa. Use todo o
   espaço de 680×300 de forma equilibrada.

## Definição (`LAB.add`)

```js
LAB.add({
  id:'garch', ord:20,                 // ord ordena dentro da família
  tipo:'econ', fam:'vol',             // ver LAB.TIPOS / LAB.FAMS em lab.js
  apps:['financas','macro'],          // chaves de LAB.APPS; a 1ª é a aplicação principal
  topics:['garch'],                   // chaves DD.topics: o lab aparece no aprofundamento desses nós
  name:'GARCH(1,1) — …', title:'…',   // name curto (cabeçalho) e title (subtítulo)
  oque:'…', quando:'…', limite:'…',   // fichas (HTML; $…$ = KaTeX, **negrito**)
  exec:'real', execNote:'…', summary:'…',
  W:680, H:300,                       // viewBox do diagrama (padrão; mude só se precisar)
  run(){ …; return R; },              // execução: determinística (M.rng), < 150 ms
  steps:[{t:'Título curto', d:'descrição curta ($…$ KaTeX)', cap:'legenda (HTML)', live:R => 'tex'}, …], // 4–6 passos
  live:R => 'tex',                    // linha ao vivo do estado "execução completa"
  formula:[ [ [0,'tex'], '=', [1,'tex'] ], [ … ] ], // linhas; [k,'tex'] = termo do passo k (k pode ser [1,2])
  diagram(K, R){ return `svg…`; },
  chart(R){ return spec; }
});
```

**Dois tipos de `$…$`:**
- Em campos **HTML** (`cap`, `oque`, `quando`, `limite`, `execNote`, `summary`, `steps[].d`,
  `readouts[].label`) `$…$` é **KaTeX** completo: `$\\hat\\theta$`, `$\\sigma_t^2$`.
- Em **SVG** (textos de `K.*`, `t`/`sub` de caixas, rótulos/legendas do gráfico) `$…$` é um
  mini-formatador: letras ficam itálicas, `_x`/`_{…}` subscrito, `^x`/`^{…}` sobrescrito.
  **Sem comandos TeX** (nada de `\hat`, `\sum`): use Unicode (θ, σ, Σ, ∇, ε, φ, ŷ, …).
  Evite acentos combinantes (θ̂, ε̂) no SVG: desalinham. `ŷ` pré-composto funciona.
- Em strings JS, TeX precisa de barra dupla: `'\\sigma_t'`.

## Peças do diagrama (`K`, todas devolvem string SVG)

Opções comuns: `s` = passo em que a peça entra; `n` = passo dono da cor (padrão `s`);
`hot` = passos em que acende (caixas com `n` acendem em `[n]`; arestas em `[n]`; textos em `[]`).
`c` = classes extras.

| Peça | Uso |
|---|---|
| `K.box({x,y,w,h,t,sub,s,n,hot,c,rx,badge})` | caixa; `t` título (12,4 px negrito ≈ 7 px/caractere), `sub` string ou lista (10,2 px ≈ 5,4 px/car.). `n` mostra o selo numerado; `badge:false` esconde. `c:'soft'|'dark'|'ghost'` |
| `K.op({x,y,r,t,s,n})` | operador circular (×, +, Σ, σ) |
| `K.delay({x,y,t:'$B^{12}$',s,n})` | atraso/defasagem 38×26 |
| `K.edge(pts,{s,n,hot,dash,noarrow,flow,lbl,lp,curve:'h'|'v'})` | aresta ortogonal com cantos arredondados, seta e partícula animada |
| `K.txt(x,y,t,{c,a,s,n,hot})` | texto; `c:'t1'|'t2'|'tm'|'tmb'|'tc'|'th'` |
| `K.plate({x,y,w,h,label,s,c:'dash'|'tint'})` | moldura de agrupamento com rótulo em versalete |
| `K.spark({x,y,w,h,data,lo,hi,fill,s,n})` | série desenhada dentro de uma área |
| `K.bars({x,y,w,h,data,lo,hi,signed,s,n})` | barras (ACF, pesos, janela) |
| `K.grid({x,y,vals,cw,ch,s,n})` | matriz/heatmap (vals 0..1) |
| `K.npos(x,y,k,gap)` + `K.neurons(pts,o)` + `K.links(A,B,o)` | camadas densas |
| `K.tree({x,y,w,h,depth,s,n})` | árvore binária |
| `K.gate({x,y,w,h,v,s,n})` | medidor vertical 0..1 (ativação de porta) |
| `K.curve(d,o)`, `K.sv(data,{x,y,w,h,lo,hi})` | curva livre; `K.sv` gera o `d` |
| `K.rect`, `K.circle`, `K.line(…,{c:'dsh'})` | primitivas com data-s |

## Gráfico de resultado (`chart(R)` devolve `spec`)

```js
{ W:520, H:300, x:[x0,x1], xlabel:'mês', xticks:[…] ou [[v,'rótulo'],…],
  origin:{x, label:'origem', s},
  panels:[ {h:.7, y:[lo,hi]?, ylabel:'…', layers:[…]}, {h:.3, …} ],
  readouts:[ {label:'$\\hat\\theta$', v, dec:2, suf:'%', s, n} ] }
```
Camadas (`s` passo de entrada, `n` cor, `hot`, `label` para a legenda, `c` classes):
`line` (data+x0/dx ou pts; `dash`, `w`, `step`), `band` (lo, hi, x0, op), `area` (base),
`dots`, `bars`/`stems` (signed, wf), `vline` (x, text), `hline` (y, text), `region`
(from, to, text), `text`, `pt` (x, y, text), `heat` (M, rowLbl, colLbl), `scan` (cursor que
percorre a série). Classes úteis: `obs` (série observada em grafite), `ghost`, `thin`,
`solid`, **`only`** (camada visível só enquanto o passo está ativo; some no estado final).

## Utilidades (`LAB.M`)

`M.rng(seed)`, `M.randn(r)`, `M.noise(n,seed,sd)`, `M.mean`, `M.sd`, `M.sum`, `M.range`,
`M.solve(A,b)`, `M.ols(X,y,lambda,intercept)`, `M.dot`, `M.mae`, `M.rmse`,
`M.mase(yTrue,yPred,yTrain,m)`, `M.quantile`, `M.zq(p)`, `M.sigmoid`,
`M.series({n,m,level,trend,amp,noise,phi,seed,mult})`; `LAB.cargaHoraria(N, seed)` (carga
horária com ciclo diário e fim de semana). `window.TS` também está disponível (TS.arma, TS.garch,
TS.acf, TS.pacf, TS.normCdf, TS.normInv, TS.ewm, TS.ma…). `LAB.tn(v,d)` formata número para TeX
com vírgula decimal; `LAB.nf(v,d)` para texto; `LAB.col(k)` cor do passo k.

## QA obrigatório

```
python scripts/ts_atlas_lab/qa.py <pasta_no_scratchpad> id1 id2 … --steps --compact
```
- Corrija **todo** "problema" do lint; reduza os avisos.
- **Abra e olhe** `<id>_final.png` e pelo menos 2 `<id>_sK.png` com a ferramenta Read. Procure:
  sobreposições, textos apertados, desequilíbrio, setas cruzando caixas, curva fora de escala,
  legenda poluída, gráfico vazio em algum passo.
- Escreva arquivos com as ferramentas Write/Edit, nunca com heredoc do Bash (barras invertidas
  são corrompidas). Python no Windows: `python -P` se precisar de numpy.

## Notas do motor (atualizadas após a 1ª rodada)

- `K.box({..., tg:3})`: respiro extra (px) depois do título, quando título e subtítulo encostam.
- Camadas `dots`, `bars`, `stems` e `scan` descartam `null`/`NaN` (`Number.isFinite`); não é preciso filtrar antes.
- Legenda: camada com classe `obs` recebe amostra na cor da linha observada (#14202b) automaticamente.
- Títulos de passo (`steps[].t`) aceitam `$…$` (KaTeX).
- Não use `style="opacity:…"` inline em peças com `data-s`: sobrescreve o estado oculto; use `fill-opacity`/`stroke-opacity`.
- Texto SVG (`tx`) não interpreta comandos TeX (`\hat`, `\sqrt`…): use Unicode.
- `K.grid({..., gap})`: folga entre células (padrão 1.4 px); use `gap:0`–`.3` em heatmaps densos.
- Camada com `c:'only'` precisa de `hot` para sumir fora do seu passo.
- Rótulos de readout e títulos de passo são em maiúsculas via CSS: escreva gregas como `$\lambda$` (KaTeX) para não virarem Λ.
- Caixas/operadores aceitam coordenadas em string (são convertidas com `+`); `K.links({r:0})` é válido.
- `K.box`: a linha do título agora tem 17 px (21 px com sub/sobrescrito); não é mais preciso o truque `$_{}$` nem helpers locais.
- Texto SVG (`tx`) agora entende um subconjunto de TeX: `\,` `\;` `\quad`, funções retas (`\log`, `\exp`, `\max`…), gregas (`\alpha`…), `\sqrt{}`, `\mathbf{}`, `\text{}`, e símbolos (`\cdot`, `\odot`, `\le`, `\to`…). Acentos (`\hat`, `\bar`) são ignorados: prefira Unicode (ŷ, x̄) só em HTML/KaTeX.

## Duas vistas por capítulo (topo.js e topo.css)

- Cada capítulo abre com o modelo animado; rolando, vem o fluxograma. `LAB.MODELOS` em `topo.js` define quais modelos
  aparecem em cada capítulo e em que ordem (o primeiro abre a página). Modelo novo: incluir o id nessa lista.
- O selo ▶ e o realce verde nos blocos saem dos `topics` do modelo: o bloco precisa apontar para um desses tópicos.
- Endereços: `#garch/modelo/egarch` abre um modelo, `#garch/fluxo` vai ao fluxograma, `#garch/ga_arch` abre o painel do bloco.
- Os rótulos das setas do fluxograma são posicionados por `placeLabels()` em `time_series_atlas.html`.

## Dados reais (dados-macro.js)

- `window.LAB_MACRO`: Selic, IPCA, IPCA 12 meses, dólar, inadimplência PF, juros do crédito, taxa prefixada de 2 anos (mensais, índice 0 = jan/2012)
  e `fxSem` (dólar semanal: mês, retorno, volatilidade). Usado por `sarimax`, `arimax`, `dynreg` e `gam`.
- Atualizar: `python scripts/ts_atlas_lab/fetch_macro.py`. Depois, reler os textos: defasagens, betas e conclusões citados nas legendas
  e nos painéis (`time_series_atlas.html`) foram escritos com os dados até nov/2026 e podem mudar.
- A linha "ao vivo" corta grupos `{…}` largos: separe-os com `\\quad\\allowbreak`.
