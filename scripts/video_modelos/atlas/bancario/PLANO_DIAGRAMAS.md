# Atlas Quantitativo Bancário: plano dos diagramas (pasta 06)

O atlas tem 172 modelos.
- **50** são cópias de vídeos que já existem (Time Series, Deep Learning, LLM e M&A), renumeradas na ordem do bancário. A lista está no fim.
- **122** serão desenhados do zero, no padrão do TFT e do Time Series.
  - 29 deles têm um rascunho antigo (marcados com *r*), que não foi revisado e vai ser refeito.

Cada vídeo tem **diagrama → fórmula → gráfico**. A tabela mostra o esboço de cada um.
Todos usam o mesmo exemplo bancário: uma carteira, um tomador ou um balanço com números fixos e conferidos.

## I. Risco de crédito: PD (classificação)
| # | Modelo | Diagrama (o desenho) | Fórmula protagonista | Gráfico |
|---|---|---|---|---|
| 1 | Regressão Logística *r* | ficha do tomador (renda, DTI, atraso) → pesos β em barras → somador z → curva sigmoide → PD 3,2% | P=1/(1+e^{-(β₀+xβ)}) | sigmoide com tomadores bons/maus + curva ROC (AUC) |
| 2 | Regressão Probit *r* | mesmo pipeline com variável latente y* e a normal acumulada Φ sombreada | P=Φ(xβ) | logit × probit sobrepostos nas caudas |
| 3 | Complementary Log-Log *r* | ligação assimétrica; evento raro (default em low-default portfolio) | P=1−exp(−e^{xβ}) | 3 ligações comparadas, com zoom na cauda |
| 4 | Scorecard WOE + Logit *r* | binning da renda em faixas → tabela WOE/IV → pontos por atributo → score 620 | WOE=ln(%bons/%maus), pontos=offset+factor·ln(odds) | barras de WOE por bin + distribuição do score bons/maus |
| 5 | GAM Logístico *r* | uma spline por variável (f₁(idade), f₂(renda)) somadas → sigmoide | logit P=β₀+Σfⱼ(xⱼ) | curvas parciais fⱼ com banda |
| 6 | Logística Bayesiana | priori → verossimilhança → posteriori de β (densidades), cadeia MCMC | p(β\|y)∝p(y\|β)p(β) | posteriori da PD com intervalo de credibilidade |
| 7 | LDA | duas nuvens gaussianas bons/maus com covariância comum, fronteira linear | δₖ(x)=xᵀΣ⁻¹μₖ−½μₖᵀΣ⁻¹μₖ+ln πₖ | projeção 1D das duas classes |
| 8 | QDA | mesmas nuvens com covariâncias distintas e fronteira curva | δₖ com Σₖ próprio | fronteira LDA × QDA |
| 9 | Árvore CART | árvore desenhada: atraso>30? → DTI>40%? → folhas com PD | Gini=1−Σpₖ² | ganho de impureza por divisão |
| 10 | Random Forest | 5 árvores com bootstrap e sorteio de variáveis → votação | p̂=(1/B)Σ pᵦ(x) | erro OOB × número de árvores |
| 11 | Extra Trees | árvores com cortes sorteados | média de árvores aleatórias | variância RF × ET |
| 12 | GBM | sequência de árvores rasas ajustando resíduos | Fₘ=Fₘ₋₁+ν·hₘ | perda de treino/validação × iterações |
| 13 | XGBoost *r* | árvore com gradiente/hessiana por folha, regularização | w*=−G/(H+λ), ganho | importância das variáveis (ganho) |
| 14 | LightGBM *r* | histograma de bins + crescimento por folha (leaf-wise) + GOSS | ganho por histograma | leaf-wise × level-wise |
| 15 | CatBoost *r* | target statistics ordenadas para variáveis categóricas (UF, setor) | TS ordenada com priori | vazamento: TS ingênua × ordenada |
| 16 | SVM | margem máxima, vetores de suporte e kernel RBF | min ½‖w‖²+CΣξ | fronteira + margem |
| 17 | k-NN | tomador novo com os k vizinhos circulados | p̂=(1/k)Σ yᵢ | AUC × k |
| 18 | MLP Tabular | camadas com embeddings de categorias → PD | h=σ(Wx+b) | curva de aprendizado |
| 19 | TabNet | passos de atenção com máscaras esparsas por variável | máscara=sparsemax(P·h) | máscaras por passo (heatmap) |
| 20 | FT-Transformer | cada variável vira token → self-attention → CLS | Attention(Q,K,V) | mapa de atenção entre variáveis |

## I. Risco de crédito: tempo até o default (sobrevivência)
| # | Modelo | Diagrama | Fórmula | Gráfico |
|---|---|---|---|---|
| 21 | Kaplan–Meier | linha do tempo de contratos com defaults ✕ e censuras ○ | S(t)=Π(1−dᵢ/nᵢ) | escada S(t) por safra |
| 22 | Cox PH | baseline h₀(t) × multiplicador e^{xβ} por perfil | h(t\|x)=h₀(t)e^{xβ} | curvas de risco proporcionais |
| 23 | Weibull AFT | o tempo é esticado/encolhido pelas covariáveis | ln T=xβ+σε | sobrevivência por perfil |
| 24 | Log-Logistic AFT | idem, com risco não monotônico (sobe e desce) | ln T=xβ+σε logístico | hazard em formato de corcova |
| 25 | Gompertz *r* | risco crescendo exponencialmente com a idade do contrato | h(t)=a·e^{bt} | hazard e S(t) |
| 26 | Hazard em tempo discreto *r* | painel pessoa-período (mês a mês) → logit | logit hₜ=αₜ+xβ | PD marginal × cumulativa (lifetime, IFRS 9) |
| 27 | Random Survival Forest *r* | árvores com divisão por log-rank | CHF de conjunto | CHF por perfil |
| 28 | Gradient Boosted Survival | boosting sobre a verossimilhança parcial de Cox | Fₘ=Fₘ₋₁+ν·hₘ | C-index × iterações |
| 29 | DeepSurv | rede neural no lugar de xβ no Cox | h₀(t)e^{g(x)} | risco relativo previsto |
| 30 | DeepHit | rede que dá a distribuição discreta do tempo por causa | p(t,k\|x) | PMF por causa |
| 31 | Fine–Gray | riscos competitivos: default × pré-pagamento | CIFₖ(t) | incidências acumuladas |
| 32 | Markov Multi-State | estados: adimplente → 30 → 60 → 90+ → write-off / cura | P(t)=exp(Qt) | ocupação dos estados no tempo |

## I. Carteira, LGD e EAD
| # | Modelo | Diagrama | Fórmula | Gráfico |
|---|---|---|---|---|
| 33 | CreditMetrics Migration | matriz de transição de rating (AAA…D) → reprecificação | V=Σ CF/(1+r+s_rating)^t | distribuição do valor da carteira e VaR de crédito |
| 34 | Vasicek (1 fator) | fator sistêmico Z + idiossincrático → default abaixo do limiar (base do IRB) | PD(Z)=Φ((Φ⁻¹(PD)−√ρZ)/√(1−ρ)) | distribuição de perdas + percentil 99,9% |
| 35 | Merton | ativo da firma com trajetória lognormal × barreira de dívida | DD=(ln(V/D)+(μ−σ²/2)T)/(σ√T) | trajetórias + PD = Φ(−DD) |
| 36 | Beta LGD | recuperação em (0,1) com média e precisão | y~Beta(μφ,(1−μ)φ) | histograma de LGD bimodal + ajuste |
| 37 | Fractional Logit LGD *r* | logit sobre a fração recuperada (quase-verossimilhança) | E[y\|x]=Λ(xβ) | ajuste × observado por faixa |
| 38 | Tobit LGD | latente censurada em 0 e 1 | y=min(1,max(0,y*)) | massa nas pontas |
| 39 | Two-Part / Hurdle | etapa 1: perda>0? etapa 2: severidade | E=P(y>0)·E[y\|y>0] | decomposição da LGD |
| 40 | Beta inflada em 0/1 | mistura: pontos em 0, pontos em 1 e uma Beta no meio | p₀,p₁,Beta | densidade da mistura |
| 41 | Regressão Quantílica LGD | quantis de LGD por colateral (downturn LGD) | perda pinball ρ_τ | linhas τ = 0,5 / 0,9 |
| 42 | Recuperação por sobrevivência | fluxos de recuperação no tempo após o default | LGD=1−Σ R_t/(1+r)^t | curva de recuperação acumulada |
| 43 | EAD linear | limite, saldo usado e EAD no default | EAD=saldo+CCF·(limite−saldo) | EAD prevista × realizada |
| 44 | Fractional Logit CCF | CCF em [0,1] | CCF=Λ(xβ) | CCF por utilização |
| 45 | Beta CCF | CCF com distribuição Beta | Beta(μφ,(1−μ)φ) | densidade |
| 46 | Saque + severidade em 2 etapas | P(sacar) × quanto saca | E=P·S | decomposição |

## II. Risco de mercado
| # | Modelo | Diagrama | Fórmula | Gráfico |
|---|---|---|---|---|
| 47 | VaR variância–covariância *r* | carteira → pesos w → matriz Σ → σ_p → z₉₉ | VaR=z·√(wᵀΣw)·V | normal com cauda de 1% |
| 48 | VaR histórico *r* | janela de 250 retornos reaplicados à carteira atual | VaR=−q₁%(P&L) | histograma de P&L |
| 49 | VaR Monte Carlo | Cholesky → cenários correlacionados → reprecificação | r=μ+Lε | leque de P&L simulado |
| 50 | Expected Shortfall | média da cauda além do VaR (FRTB 97,5%) | ES=E[L\|L>VaR] | área da cauda |
| 51 | EWMA | memória com decaimento λ = 0,94 (RiskMetrics) | σ²ₜ=λσ²ₜ₋₁+(1−λ)r²ₜ₋₁ | vol EWMA × janela simples |
| 56 | DCC-GARCH | GARCH univariados → correlação dinâmica Qₜ | Qₜ=(1−a−b)Q̄+aεε′+bQₜ₋₁ | correlação no tempo (crise) |
| 58 | Simulação histórica filtrada | resíduos padronizados × vol de hoje | rᵢ*=σₜ·zᵢ | VaR histórico × filtrado |
| 59 | EVT (POT) | excessos acima do limiar u → Pareto generalizada | G(y)=1−(1+ξy/β)^{−1/ξ} | gráfico de cauda log-log |
| 60 | Cópula gaussiana | margens → uniformes → dependência normal | C=Φ_ρ(Φ⁻¹u,Φ⁻¹v) | dispersão u,v |
| 61 | Cópula t | dependência na cauda | λ_L>0 | gaussiana × t nas caudas |
| 62 | PCA da curva de juros | curva DI → nível, inclinação, curvatura | Σ=VΛVᵀ | cargas dos 3 fatores + variância explicada |
| 63 | Black–Scholes–Merton *r* | árvore/fluxo do hedge delta, superfície de preço | C=SN(d₁)−Ke^{−rT}N(d₂) | preço e gregas |
| 64 | Heston *r* | volatilidade estocástica com reversão e correlação | dv=κ(θ−v)dt+ξ√v dW | smile implícito |
| 65 | SABR | forward e volatilidade acoplados | dF=αF^β dW | smile por β/ρ/ν |
| 66 | VaR Cornish–Fisher | quantil ajustado por assimetria e curtose | z_CF=z+(z²−1)S/6+… | quantil normal × CF |

## III. Liquidez e depósitos
| # | Modelo | Diagrama | Fórmula | Gráfico |
|---|---|---|---|---|
| 67 | Escada de gaps de liquidez *r* | entradas × saídas por faixa de prazo | gap acumulado | barras de gap + linha acumulada |
| 68 | Cash-Flow-at-Risk *r* | leque de fluxos simulados | CFaR=E−q₅% | leque |
| 69 | Liquidity-at-Risk | necessidade de caixa sob estresse | LaR=q₉₉(saídas) | distribuição das saídas |
| 70 | Sobrevivência de depósitos | coortes de contas e meia-vida | S(t) | curva de decaimento |
| 71 | Cox para saída de depósitos | risco de saída × taxa e relacionamento | h₀e^{xβ} | S(t) por perfil |
| 72 | Decaimento Weibull de depósitos | parte estável × parte volátil | S(t)=e^{−(t/λ)^k} | ajuste |
| 73 | Beta de depósitos | repasse da Selic para a taxa paga | Δr_dep=β·Δr_Selic | dispersão + β |
| 74 | Carteira replicante (NMD) | escada de tranches 1M…10A replicando o depósito | min Var(margem) | pesos das tranches |
| 75 | Monte Carlo de fluxos | trajetórias de saldo | Sₜ simulado | leque |
| 76 | Regressão de runoff | saídas diárias × fatores | runoff=xβ | observado × ajustado |
| 77 | Markov de funding | estados das fontes (estável/volátil/saída) | P(t) | ocupação |
| 78 | Contágio em rede | rede interbancária, cascata de defaults | algoritmo DebtRank/cascata | bancos afetados por rodada |

## IV. Finanças e ALM
| # | Modelo | Diagrama | Fórmula | Gráfico |
|---|---|---|---|---|
| 80 | VPL *r* | fluxos na linha do tempo descontados | VPL=Σ CFₜ/(1+r)^t | perfil VPL × taxa |
| 81 | TIR | a taxa onde o VPL cruza zero | Σ CFₜ/(1+TIR)^t=0 | perfil com a raiz marcada |
| 82 | Duration de Macaulay | gangorra: o ponto de equilíbrio dos fluxos | D=Σt·PVₜ/P | pesos PVₜ por prazo |
| 83 | Duration modificada | sensibilidade do preço | ΔP/P≈−D_mod·Δy | reta tangente ao preço |
| 84 | Convexidade | curvatura além da tangente | ½C·Δy² | preço exato × duração × duração+convexidade |
| 85 | DV01 | quanto vale 1 bp | DV01=D_mod·P·0,0001 | DV01 por vértice |
| 86 | Simulação de NII *r* | balanço reprecificando em choques ±200 bp | ΔNII=Σgapₖ·Δr·(1−tₖ) | NII por cenário |
| 87 | Simulação de EVE *r* | VP de ativos − VP de passivos em 6 choques (IRRBB) | ΔEVE | barras por cenário |
| 88 | Gap de reprecificação | faixas de reprecificação de ativos × passivos | gap=RSA−RSL | gap por faixa |
| 89 | RAROC | receita − custos − perda esperada ÷ capital econômico | RAROC=(R−C−EL)/EC | RAROC × hurdle por produto |
| 90 | EVA | lucro econômico depois do custo do capital | EVA=NOPAT−WACC·K | criação de valor |
| 91 | Markowitz | fronteira eficiente | min wᵀΣw s.a. wᵀμ=m | fronteira + carteiras |
| 92 | Black–Litterman | equilíbrio + visões do gestor | μ_BL=[(τΣ)⁻¹+PᵀΩ⁻¹P]⁻¹[…] | pesos: mercado × BL |

## V. Econometria
| # | Modelo | Diagrama | Fórmula | Gráfico |
|---|---|---|---|---|
| 93 | MQO *r* | projeção geométrica de y no espaço de X | β̂=(XᵀX)⁻¹Xᵀy | dispersão + resíduos |
| 94 | MQP (WLS) *r* | pesos por variância | β̂=(XᵀWX)⁻¹XᵀWy | MQO × MQP com heterocedasticidade |
| 95 | MQG (GLS) | transformação por Ω | β̂=(XᵀΩ⁻¹X)⁻¹… | eficiência |
| 96 | Ridge | encolhimento L2 (bola) | +λ‖β‖² | caminho dos coeficientes |
| 97 | Lasso | L1 (losango), zera variáveis | +λ‖β‖₁ | caminho com variáveis zerando |
| 98 | Elastic Net | mistura L1/L2 | α‖β‖₁+(1−α)‖β‖² | caminho |
| 99 | 2SLS / VI | DAG instrumento → x → y, confundidor oculto | β̂_IV | MQO × VI |
| 100 | GMM | condições de momento e matriz de pesos | min ḡᵀWḡ | função objetivo |
| 101 | Efeitos fixos | painel de agências/bancos com intercepto próprio | within | interceptos por unidade |
| 102 | Efeitos aleatórios | intercepto sorteado de uma distribuição | GLS com θ | FE × RE (Hausman) |
| 103 | Arellano–Bond | painel dinâmico com instrumentos em defasagens | GMM em diferenças | coeficiente de persistência |
| 104 | Diferenças em diferenças | tratados × controle, antes × depois | δ=(ȳT1−ȳT0)−(ȳC1−ȳC0) | tendências paralelas |
| 105 | Regressão descontínua *r* | corte de score (ex.: aprovação ≥ 600) | salto no limiar | dispersão com descontinuidade |
| 106 | Pareamento por escore de propensão *r* | pareamento de tratados com controles | e(x)=P(T=1\|x) | sobreposição das distribuições |
| 107 | Controle sintético *r* | unidade tratada × combinação ponderada de doadoras | w* | real × sintético |
| 108 | Regressão quantílica | quantis condicionais | ρ_τ | linhas de quantil |
| 109 | Huber | perda que limita outliers | ρ_H | MQO × Huber com outliers |
| 110 | Regressão bayesiana | priori → posteriori de β | N-Inv-Gamma | banda preditiva |
| 111 | Bayesiano hierárquico | agências dentro de regiões (encolhimento parcial) | θⱼ~N(μ,τ²) | estimativas encolhidas |
| 112 | Projeções locais | uma regressão por horizonte h | y_{t+h}=βₕ·choque+… | resposta ao impulso com banda |
| 113 | Heckman | seleção: só vemos LGD de quem deu default | razão inversa de Mills λ | viés corrigido |
| 114 | Poisson | contagem de atrasos/eventos | E=e^{xβ} | ajuste |
| 115 | Binomial negativa | sobredispersão | Var=μ+αμ² | Poisson × NB |
| 116 | Contagem inflada em zero | zeros estruturais + contagem | mistura | massa no zero |

## VI. Séries temporais (só as que não existem no Time Series)
| # | Modelo | Diagrama | Fórmula | Gráfico |
|---|---|---|---|---|
| 119 | ARMA *r* | AR + MA juntos | φ(B)yₜ=θ(B)εₜ | FAC/FACP |
| 123 | SARIMAX *r* | SARIMA + exógena (ex.: Selic) | … | previsão com exógena |
| 131 | Engle–Granger ECM | 2 etapas: cointegração → correção de erro | Δy=αê_{t−1}+… | spread revertendo |
| 132 | Espaço de estados | equações de estado e de observação | x_{t}=Fx_{t−1}+w | estado latente |
| 136 | HMM | regimes ocultos com emissões | P(regime\|dados) | probabilidade de regime |
| 137 | MIDAS | dado mensal explicando trimestral, com pesos de Almon | Σ w(k)x | pesos por defasagem |

## VII–VIII. Deep learning e LLM (só as que não existem)
| # | Modelo | Diagrama | Fórmula | Gráfico |
|---|---|---|---|---|
| 140 | CNN 1D | filtros deslizando sobre a série de transações | convolução 1D | mapa de ativação |
| 157 | FinBERT *r* | texto de ata do Copom → tokens → classificação pos/neg/neutro | softmax(W·h_CLS) | probabilidades por frase |
| 159 | T5 | texto-para-texto, codificador–decodificador | — | tarefas como texto |
| 160 | RAG | consulta → busca nos normativos → resposta com citações | p(y\|x,d) | recall@k |
| 166 | FEDformer | atenção no domínio da frequência (Fourier) | — | previsão |
| 172 | Time-LLM | reprogramar a série para um LLM congelado | — | previsão |

## Cópias de vídeos que já existem (50, não serão redesenhadas)
- **Mercado:** ARCH, GARCH, EGARCH, GJR, Volatilidade estocástica
- **Séries:** AR, MA, ARIMA, SARIMA, ARIMAX, SES, Holt, Holt-Winters, ETS, VAR, SVAR, VECM, Kalman, BSTS, Markov switching, TBATS
- **Deep learning:** MLP, RNN, LSTM, GRU, TCN, Seq2Seq, Atenção, DeepAR, N-BEATS, N-HiTS, WaveNet, Autoencoder, VAE, GAN, GNN
- **Transformers e LLM:** Transformer, BERT, GPT, LoRA, MoE, TFT, Informer, Autoformer, PatchTST, iTransformer, TimesFM, Chronos, Lag-Llama
- **Finanças:** DCF
