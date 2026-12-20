# FRM Atlas v2: auditoria e plano de implementação

Arquivo de trabalho: `frm_atlas_v2.html`, um único HTML com CSS e JS embutidos e nenhuma dependência externa.
Original preservado: `frm_atlas.html`, na versão de 18/12/2026 16:53, sem nenhuma alteração.

## 1. Auditoria do material existente (20/12/2026)

| Item | Situação |
|---|---|
| Capítulos | 281: Part I 116, Part II 165 |
| Domínios | Fundamentos 17 · Quantitativa 38 · Mercados e produtos 32 · Valuation 29 · Mercado 29 · Crédito 36 · Operacional 24 · Liquidez 33 · Investimentos 24 · Temas atuais 19 |
| Fórmulas verificadas automaticamente | 269/281: a árvore da fórmula reproduz o `calculate()` da lição em 9 cenários (tolerância relativa 1e-7) |
| Fórmulas sem verificação estrutural | 12, listadas abaixo |
| Laboratórios | 9: bank, montecarlo, creditbook, options, portfolio, curve, backtest, bootstrap, clustering |
| Pranchas visuais por família | cash 58 · curve 41 · timeseries 24 · network 22 · portfolio 20 · credit 19 · tail 18 · bar 15 · payoff 14 · density 12 · scatter 11 · matrix 11 · waterfall 5 · outras 13 |
| Fluxos conceituais | 20 lições |
| Referências cadastradas | 26 fontes (GARP, BCBS, BIS, FSB, IMF, IFRS 9…) |
| Exercícios | 1 exercício gerado por lição (valores sorteados) + modo Praticar; não há banco de questões de múltipla escolha com justificativa por alternativa |
| Simulados | não existem |
| Modo escuro, glossário, flashcards, revisão espaçada | não existem |

### Já entregue nesta v2
- Palco animado em todas as 281 lições:
  - trilha de passos (play, pausa, ← →);
  - fórmula em MathML que acende termo a termo;
  - cálculo linha a linha com substituição e redução;
  - grafo de cálculo com valores vivos e caminho da sensibilidade;
  - 4 gráficos: sensibilidade com tangente, tornado, decomposição em cascata, mapa 2D com curva de nível.
- Exercício com resolução linha a linha.
- Diagrama próprio de modelo para APT, que serve de piloto do padrão `FRM2.defModel`.
- Menu lateral enxuto: Atlas · Fórmulas · Praticar.

### Fórmulas que exigem auditoria manual (prioridade 1)
| Lição | Problema |
|---|---|
| implied-vol | a fórmula exibida `BSM(100,100,3%,σ,1)=C` **diverge** do cálculo (21,52 vs 10). Precisa ser conferida: possível incoerência entre texto e implementação |
| bond-price, ytm, macaulay-calc, expected-loss-term | somatórios; precisam de implementação explícita por período, tabela de fluxos e diagrama de linha do tempo |
| historical-var, historical-es, backtest-kupiec, bootstrap-risk | dependem de amostra ordenada; precisam do conjunto de dados explícito e de um histograma com corte |
| futures-margin, barrier-path | regra por partes; precisam de um diagrama de trajetória com chamada de margem e barreira |
| risk-coherence | não é equação; precisa de um contraexemplo de subaditividade apresentado como diagrama |

## 2. Limitação que precisa ser resolvida antes da matriz curricular

A matriz de cobertura (LO → capítulo → fórmula → exercício → laboratório) só pode ser feita com o texto oficial dos *FRM Learning Objectives 2027*. As páginas da GARP entregam esse material como PDF de download. Não vou mapear objetivos de memória para não inventar códigos nem enunciados.
**Necessário:** salvar os PDFs oficiais (Part I e Part II) numa pasta local. A matriz será gerada a partir deles e citará o capítulo e o LO literal.

## 3. Plano por ondas

Cada onda termina com testes automáticos (cálculo) e capturas de tela (interface). Nenhuma onda quebra as anteriores.

| Onda | Entrega | Critério de pronto |
|---|---|---|
| **1. Correção matemática** | Auditoria das 12 fórmulas acima; teste embutido `?qa=test` que roda, em todas as lições, verificação AST × cálculo, extremos de faixa, divisão por zero, domínio inválido, coerência de unidade (% × fração) e sinal esperado | relatório de testes 281/281 sem falha não explicada |
| **2. Cobertura Part I** | Matriz LO × capítulo dos 4 domínios da Part I; lacunas implementadas como novos capítulos | toda LO da Part I com capítulo, fórmula (se houver) e exercício |
| **3. Profundidade teórica** | Em cada lição: definição, contexto histórico, intuição, derivação passo a passo, hipóteses, limitações, aplicação bancária e referências verificáveis; três níveis (Fundamental / Intermediário / Avançado) | Part I completa primeiro (116 lições) |
| **4. Diagramas e animações** | Um diagrama `defModel` por família visual. Assim se cobrem as 281 lições sem 281 desenhos avulsos: linha do tempo de fluxos, curva de juros, fronteira/CML/SML, payoff, árvore binomial, distribuição com cauda, rede, waterfall de securitização. Animações com play/pausa/velocidade/passo: convergência de Monte Carlo, LGN e TCL, construção do VaR e do ES, movimento browniano, GARCH/EWMA, delta hedging, corrida bancária, contágio | cada animação demonstra um mecanismo, não é decoração |
| **5. Laboratórios** | Os 9 atuais preservados e mais 14: probabilidade, econometria, séries temporais, processos estocásticos, renda fixa, hedge, liquidez, capital, ALM/IRRBB (EVE e NII), stress, otimização, validação de modelos, sistêmico, Risk AI. Exportação em CSV | cada lab com cenário-base, cenários alternativos, cálculos intermediários e limitações |
| **6. Banco de questões e simulados** | Questões originais, marcadas como não oficiais, com justificativa por alternativa; meta progressiva de 1.000. Simulado Part I (100 q / 4 h) e Part II (80 q / 4 h) com pesos oficiais, cronômetro, marcação, diagnóstico por domínio e histórico | questões revisadas por cálculo automático quando quantitativas |
| **7. Banco virtual** | Evolução do lab `bank`: balanço, DRE, carteira, choques macro → PD/LGD/EAD, ECL, VaR/ES, duration, LCR/NSFR, EVE/NII, RWA, CET1, RAROC; diagrama de efeitos indiretos; rótulo "pedagógico" × "regulatório" | cada métrica com fórmula exibida e cálculo intermediário |
| **8. Part II e módulos complementares** | Economia e risco (canais de transmissão, VAR/SVAR/VECM, GARCH, regimes), Risk AI e MLOps, mapa de conhecimento navegável, aprendizagem adaptativa (diagnóstico, flashcards, revisão espaçada, plano semanal), glossário bilíngue e modo só em inglês, modo escuro, 3D próprio em canvas (superfície de vol, BSM, gregas) sem biblioteca externa | módulos complementares separados visualmente do conteúdo exigido na prova |

## 4. Restrições técnicas
- Um único arquivo. Estimativa: hoje 0,89 MB; ao fim das ondas, 2,5 a 4 MB. O conteúdo extenso (questões, teoria) fica em blocos JSON embutidos e é renderizado sob demanda.
- Funciona offline; o progresso fica em `localStorage`, com as mesmas chaves da versão atual para não perder dados.
- Referências: apenas obras e documentos verificáveis, sem número de página quando não for conferido.
- `frm_atlas.html` e `frm_atlas_v2.html` ainda não estão no git (arquivos não rastreados).
