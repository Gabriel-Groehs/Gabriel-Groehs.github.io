# FRM Atlas v2: ferramentas

O atlas é um arquivo único: `frm_atlas_v2.html`, na raiz do repositório. Estes scripts só geram os dados embutidos nele e rodam os testes. A página não depende deles para funcionar.

| Arquivo | Função |
|---|---|
| parse_lobs.py | Extrai do `frm27-lobs.pdf` (GARP 2027, em `G:\Meu Drive\02-PDF Faculdade\FRM`) as 172 leituras e os 1.077 LOs, com código, título, página e livro |
| readmap.py | Mapa manual leitura → capítulo do atlas |
| build_cov.py | Monta a matriz, com status ok/part/gap pelos termos do enunciado. Ela vai embutida em `<script type="application/json" id="frm27-data">` |
| refs.py, reftest.py | Referências independentes em Python para 48 fórmulas (372 pontos), embutidas em `id="frm2-refdata"` |
| evidence.js, qbank.js, curriculum.js/.css, garp.js, tests.js, tests_p0.js | Fontes vigentes dos módulos (desde 26/12/2026). O HTML é resultado do build |
| qbank.json, blind/out_*.json | Banco de questões: treino e conjunto cego A |
| build_candidate.py | Gera `frm_atlas_v2_candidate_<rodada>.html`. Nunca escreve no `frm_atlas_v2.html` nem no original |
| scenes.js, scenes.css | Motor de cenas (`FRM2.defScene`), o kit de desenho (`FRM2.sceneKit`), as peças de gráfico (`FRM2.scenePieces`) e as medidas de cauda (`FRM2.risk`). `compute(v)` é a única fonte de números; desenho, fórmula, indicadores e tabela leem o mesmo resultado |
| scene_NN.js | Uma cena por arquivo (01 perda e capital, 02 carteira e CAPM, 03 fatores e hedge, 27 EWMA e GARCH). O build inclui todas |
| lo_fix.json | Texto oficial completo de dois objetivos que o extrator cortava no primeiro item (FRM-9 LO1 e MR-18 LO3) |
| calc_copula.py | Conferência independente do quantil da cópula gaussiana citado na lição FRM-1 |
| inventario.py | Inventário de cálculos da Part I. Saída em `relatorios/inventario_calculos_partI.csv` e `.md` |
| make_extra.py | Gera a lista de questões a escrever (`extra/in_*.json`) |
| today.js, today.css | Tela Hoje (`#study-plan`) e o planejador puro `FRM2.planner`: plano do dia, recálculo para a frente (`replan`), folgas, horas por dia, simulados e agenda `.ics`. Use `?day=2027-01-04` para simular um dia |
| extra/, PROMPT_extra.md | Questões extras de treino (`<LO>-Q3`, `-Q4`). Todo `extra/out_*.json` entra no build |
| qa_p0.py | 131 verificações com cliques reais no Chrome, em paralelo (cerca de 45 s). Rode sozinho: com outra bateria ao lado, faltam recursos e aparecem falhas falsas |
| qa_tabs.py | Duas abas reais em `file://` (15 verificações) |
| qa_dia.py | Uma sessão de estudo completa, sem rede, em computador e celular (44 verificações) |
| status.py | Atualiza `FRM_ATLAS_CLAUDE_STATUS.json` de forma atômica |
| shot.py | Capturas via CDP: `python -P shot.py frm_atlas_v2.html "#apt" out.png --multi jobs.json` |
| jscheck.py | Verifica a sintaxe do JS pelo Chrome, já que o node não está instalado |

Os scripts foram escritos no scratchpad da sessão. Antes de rodar de novo, ajuste os caminhos de entrada e saída no topo de cada um.

Notas de estudo dos LOs: bloco `<script type="application/json" id="frm27-notes">` no formato `{codigo_da_leitura: [{pt, en, f?}, …]}`, com uma entrada por LO, na ordem do PDF.

Leitura guiada, Fundamentos e Glossário ficam em `study/`. Para regenerar, rode `python -P study/embed_study.py`. O script é idempotente: valida os cálculos, mescla os sinônimos do glossário e reinsere CSS, JSON, JS e testes no `frm_atlas_v2.html`. A QA dos textos fica em `python -P study/qa_study.py [blocos] -r`, que lista as referências para revisão.

Lições longas ficam em `deep/` (`data/<CÓDIGO>.json`, uma por leitura). Notas dos LOs: `notes.json`; fórmulas dos LOs nas duas línguas: `deep/fx.json`.

**Para gerar um candidato:** `python -P build_candidate.py 002` (base opcional como segundo argumento). Ele aplica os módulos e chama, nesta ordem, `embed_notes.py`, `study/embed_study.py`, `deep/build_doi.py` e `deep/embed_deep.py`. Esses scripts só gravam no arquivo indicado em `FRM_HTML`, que o build define. Depois rode `python -P qa_p0.py <candidato> <pasta>` e abra `#tests`.

Referências novas: `python -P deep/refs_check.py <pasta scripts/frm_atlas> deep/refs_ok.json` consulta o Crossref só com título e autor. Documentos sem DOI entram em `deep/refs_url.json`, depois de abrir a página.

### Títulos em português

`titles_pt.json` guarda a tradução dos 172 títulos de leitura (não oficial). `build_candidate.py` grava cada uma no campo `tp` de `frm27-data`; o campo `t` continua com o título oficial. Use sempre `FRM2.title(rd)` para exibir e `rd.t` em referências e no CSV.

### Plano de execução

`plan_sim.py` simula o calendário de estudo (horas por objetivo e prazo do conteúdo). `visual_map.json` liga as 117 fórmulas da Part I às 16 famílias visuais. Os dois são usados por `PLANO_EXECUCAO_FRM_ATLAS.md`.
