"""Catálogo do Atlas Quantitativo Bancário: partes, origem de cada laboratório, fórmulas das fichas e referências.

Cada laboratório é escrito uma vez só. LAB aponta para a fonte (`ns:id`), e vários modelos podem dividir um laboratório
de família. Fontes: bank (rascunhos do estúdio de vídeo), novo (src/models deste atlas), dl, llm, fin, guia, lora, ts.
Modelo sem entrada em LAB vira ficha: fórmula, conceito, uso no banco e fonte, sem diagrama.
"""

# chave, título, cor, resumo, ids na ordem do sumário
PARTS = [
    ('pd', 'PD: classificação e score', '#2f6db5', 'Quem vai deixar de pagar nos próximos 12 meses.',
     'regressao_logistica regressao_probit complementary_log_log scorecard_woe_logit gam_logistico regressao_logistica_bayesian lda qda '
     'arvore_de_decisao_cart random_forest extra_trees gradient_boosting_machine xgboost lightgbm catboost svm k_nn mlp_tabular tabnet ft_transformer'),
    ('surv', 'PD lifetime: tempo até o default', '#0f9d8a', 'Quando o default chega, com censura, cura e riscos concorrentes.',
     'kaplanmeier cox_proportional_hazards weibull_aft log_logistic_aft gompertz_survival discrete_time_hazard_logit random_survival_forest '
     'gradient_boosted_survival deepsurv deephit finegray markov_multi_state'),
    ('cart', 'Carteira e modelos estruturais', '#4b55b8', 'Como os defaults se juntam e viram perda de cauda.',
     'creditmetrics_migration vasicek_one_factor_credit merton_structural_default'),
    ('lgd', 'LGD, EAD e CCF', '#c2416b', 'Quanto se perde e quanto está exposto quando o default acontece.',
     'regressao_beta_lgd fractional_logit_lgd tobit_lgd two_part_hurdle_lgd zero_one_inflated_beta_lgd quantile_regression_lgd survival_recovery_model '
     'regressao_linear_ead fractional_logit_ccf beta_regression_ccf two_stage_drawdown_severity'),
    ('mkt', 'Risco de mercado', '#d9822b', 'VaR, volatilidade, caudas, dependência e derivativos.',
     'var_variancecovariance historical_simulation_var monte_carlo_var expected_shortfall ewma_volatility arch garch egarch gjr_garch dcc_garch '
     'stochastic_volatility filtered_historical_simulati evt_peaks_over_threshold gaussian_copula student_t_copula pca_de_fatores_de_mercado '
     'blackscholesmerton heston sabr cornishfisher_var'),
    ('liq', 'Liquidez, depósitos e funding', '#2a8bb0', 'Caixa sob estresse, depósitos sem vencimento e contágio.',
     'liquidity_gap_ladder cash_flow_at_risk liquidity_at_risk survival_analysis_de_deposit cox_attrition_de_depositos weibull_decay_de_depositos '
     'deposit_beta_regression nmd_replicating_portfolio monte_carlo_de_fluxos regressao_de_runoff markov_de_migracao_de_fundin network_liquidity_contagion '
     'x_lcr x_nsfr x_sobrevivencia x_concentracao'),
    ('alm', 'Juros, valor e retorno', '#8a5cc7', 'Valor presente, sensibilidade a juros, margem e retorno ajustado ao risco.',
     'fluxo_de_caixa_descontado valor_presente_liquido taxa_interna_de_retorno duration_de_macaulay modified_duration convexity dv01_pv01 '
     'nii_simulation eve_simulation repricing_gap raroc economic_value_added markowitz_meanvariance blacklitterman '
     'x_ftp x_irrbb x_hedge_nii x_prepag x_indexador'),
    ('eco', 'Econometria', '#9a7420', 'Estimar efeitos com rigor: painel, instrumentos, causalidade e contagens.',
     'ols wls gls ridge lasso elastic_net 2sls_instrumental_variables gmm panel_fixed_effects panel_random_effects arellanobond '
     'difference_in_differences regression_discontinuity propensity_score_matching synthetic_control quantile_regression robust_regression_huber '
     'bayesian_linear_regression hierarchical_bayesian_model local_projections heckman_selection poisson_regression negative_binomial zero_inflated_count_model'),
    ('ts', 'Séries temporais', '#16808f', 'Prever e filtrar: ARIMA, suavização, sistemas e regimes.',
     'ar ma arma arima sarima arimax_dynamic_regression sarimax simple_exponential_smoothing holt_trend holtwinters ets_state_space var svar vecm '
     'englegranger_ecm state_space_model kalman_filter bayesian_structural_time_ser markov_switching hidden_markov_model midas_regression tbats'),
    ('dl', 'Deep learning', '#b0486f', 'Redes recorrentes, convolucionais, generativas e em grafos.',
     'perceptron_multicamadas 1d_cnn rnn_elman lstm gru temporal_convolutional_netwo seq2seq_encoderdecoder attention_rnn deepar n_beats n_hits wavenet '
     'autoencoder variational_autoencoder gan graph_neural_network'),
    ('tf', 'Transformers e LLM', '#7a5bd6', 'Atenção, linguagem financeira e modelos fundacionais de séries.',
     'transformer bert finbert gpt_autoregressivo t5 rag lora mixture_of_experts temporal_fusion_transformer informer autoformer fedformer patchtst '
     'itransformer timesfm chronos lag_llama time_llm'),
    ('gov', 'Capital, provisão e validação', '#34495e', 'Do IFRS 9 ao CET1: o que transforma modelo em decisão governada.',
     'x_cred x_sicr x_analytics x_stress x_capital x_leverage x_colchoes x_val x_monit'),
]

_same = lambda ns, ids: {i: f'{ns}:{i}' for i in ids.split()}
LAB = {
    **_same('bank', 'regressao_logistica regressao_probit complementary_log_log scorecard_woe_logit gam_logistico xgboost lightgbm catboost '
                    'gompertz_survival discrete_time_hazard_logit random_survival_forest fractional_logit_lgd var_variancecovariance historical_simulation_var '
                    'blackscholesmerton heston liquidity_gap_ladder cash_flow_at_risk valor_presente_liquido nii_simulation eve_simulation ols wls '
                    'regression_discontinuity propensity_score_matching synthetic_control arma sarimax finbert'),
    # guia de estatística (só existiam em vídeo)
    'cox_proportional_hazards': 'guia:surv', 'gradient_boosting_machine': 'guia:ml', 'markov_multi_state': 'guia:stoch',
    'vasicek_one_factor_credit': 'guia:portfolio', 'merton_structural_default': 'guia:stocalc', 'expected_shortfall': 'guia:mkt',
    'evt_peaks_over_threshold': 'guia:evt', 'gaussian_copula': 'guia:copula', 'student_t_copula': 'guia:copula',
    'pca_de_fatores_de_mercado': 'guia:multi', 'raroc': 'guia:raroc', 'economic_value_added': 'guia:raroc',
    '2sls_instrumental_variables': 'guia:eco2', 'panel_random_effects': 'guia:mixed',
    'x_cred': 'guia:cred', 'x_sicr': 'guia:sicr', 'x_analytics': 'guia:analytics', 'x_stress': 'guia:stress', 'x_val': 'guia:val', 'x_monit': 'guia:monit',
    # atlas de finanças
    'fluxo_de_caixa_descontado': 'fin:dcf', 'x_lcr': 'fin:lcr', 'x_nsfr': 'fin:nsfr', 'x_sobrevivencia': 'fin:sobrevivencia', 'x_concentracao': 'fin:concentracao',
    'x_ftp': 'fin:ftp', 'x_irrbb': 'fin:irrbb', 'x_hedge_nii': 'fin:hedge_nii', 'x_prepag': 'fin:prepag', 'x_indexador': 'fin:indexador',
    'x_capital': 'fin:capital', 'x_leverage': 'fin:leverage', 'x_colchoes': 'fin:colchoes',
    # deep learning e LLM
    'perceptron_multicamadas': 'dl:mlp', 'mlp_tabular': 'dl:mlp', 'rnn_elman': 'dl:rnn', 'lstm': 'dl:lstm', 'gru': 'dl:gru',
    'seq2seq_encoderdecoder': 'dl:seq2seq', 'attention_rnn': 'dl:seq2seq', 'n_beats': 'dl:nbeats', 'wavenet': 'dl:wavenet', 'autoencoder': 'dl:autoencoder',
    'variational_autoencoder': 'dl:vae', 'gan': 'dl:gan', 'graph_neural_network': 'dl:gcn', 'transformer': 'dl:transformer', 'bert': 'dl:bert',
    'gpt_autoregressivo': 'dl:gpt', 'mixture_of_experts': 'dl:moe', 'temporal_fusion_transformer': 'dl:tft', 'rag': 'llm:rag_inference', 'lora': 'lora:lora',
    # laboratórios do Time Series Atlas (outro motor, via src/ts_adapter.js)
    'arvore_de_decisao_cart': 'ts:cart', 'random_forest': 'ts:rf', 'k_nn': 'ts:knn', 'ridge': 'ts:ridge', 'quantile_regression': 'ts:quantile',
    'arch': 'ts:arch', 'garch': 'ts:garch', 'egarch': 'ts:egarch', 'gjr_garch': 'ts:egarch', 'stochastic_volatility': 'ts:sv',
    'ar': 'ts:ar', 'ma': 'ts:ma', 'arima': 'ts:arima', 'sarima': 'ts:sarima', 'arimax_dynamic_regression': 'ts:arimax',
    'simple_exponential_smoothing': 'ts:ses', 'holt_trend': 'ts:holt', 'holtwinters': 'ts:holt_winters', 'ets_state_space': 'ts:ets', 'tbats': 'ts:tbats',
    'var': 'ts:var', 'svar': 'ts:svar', 'vecm': 'ts:vecm', 'state_space_model': 'ts:dlm', 'kalman_filter': 'ts:kalman',
    'bayesian_structural_time_ser': 'ts:bsts', 'markov_switching': 'ts:markov', 'temporal_convolutional_netwo': 'ts:tcn', 'deepar': 'ts:deepar',
    'n_hits': 'ts:nhits', 'informer': 'ts:informer', 'autoformer': 'ts:informer', 'patchtst': 'ts:patchtst', 'itransformer': 'ts:itransformer',
    'timesfm': 'ts:timesfm', 'chronos': 'ts:chronos', 'lag_llama': 'ts:lagllama',
    # laboratórios de família escritos para este atlas (src/models)
    'duration_de_macaulay': 'novo:renda_fixa', 'modified_duration': 'novo:renda_fixa', 'convexity': 'novo:renda_fixa', 'dv01_pv01': 'novo:renda_fixa',
    'kaplanmeier': 'novo:kaplan_meier', 'survival_analysis_de_deposit': 'novo:kaplan_meier',
    'weibull_aft': 'novo:aft', 'log_logistic_aft': 'novo:aft',
    'regressao_beta_lgd': 'novo:lgd_mistura', 'zero_one_inflated_beta_lgd': 'novo:lgd_mistura', 'two_part_hurdle_lgd': 'novo:lgd_mistura',
    'lasso': 'novo:regularizacao', 'elastic_net': 'novo:regularizacao',
    'poisson_regression': 'novo:contagem', 'negative_binomial': 'novo:contagem', 'zero_inflated_count_model': 'novo:contagem',
    'lda': 'novo:discriminante', 'qda': 'novo:discriminante',
    'ewma_volatility': 'novo:ewma_fhs', 'filtered_historical_simulati': 'novo:ewma_fhs',
    'monte_carlo_var': 'novo:mc_cf', 'cornishfisher_var': 'novo:mc_cf',
    'markowitz_meanvariance': 'novo:media_variancia', 'blacklitterman': 'novo:media_variancia',
    'deposit_beta_regression': 'novo:nmd', 'nmd_replicating_portfolio': 'novo:nmd', 'weibull_decay_de_depositos': 'novo:nmd',
    'difference_in_differences': 'novo:did', 'panel_fixed_effects': 'novo:did',
    'regressao_logistica_bayesian': 'novo:logit_bayes', 'extra_trees': 'novo:extra_trees', 'svm': 'novo:svm', 'tabnet': 'novo:tabnet',
    'ft_transformer': 'novo:ft_transformer', 'gradient_boosted_survival': 'novo:gb_surv', 'deepsurv': 'novo:deepsurv', 'deephit': 'novo:deephit',
    'finegray': 'novo:finegray', 'creditmetrics_migration': 'novo:creditmetrics', 'tobit_lgd': 'novo:tobit', 'quantile_regression_lgd': 'novo:quantil',
    'survival_recovery_model': 'novo:recuperacao', 'regressao_linear_ead': 'novo:ead_linear', 'fractional_logit_ccf': 'novo:ccf_fracao', 'beta_regression_ccf': 'novo:ccf_fracao',
    'two_stage_drawdown_severity': 'novo:dois_estagios', 'dcc_garch': 'novo:dcc', 'sabr': 'novo:sabr', 'liquidity_at_risk': 'novo:lar',
    'cox_attrition_de_depositos': 'novo:cox_dep', 'monte_carlo_de_fluxos': 'novo:mc_fluxos', 'regressao_de_runoff': 'novo:runoff', 'markov_de_migracao_de_fundin': 'novo:markov_funding',
    'network_liquidity_contagion': 'novo:rede', 'taxa_interna_de_retorno': 'novo:tir', 'repricing_gap': 'novo:gap', 'gls': 'novo:gls',
    'gmm': 'novo:gmm', 'arellanobond': 'novo:arellano', 'robust_regression_huber': 'novo:huber', 'bayesian_linear_regression': 'novo:bayes_linear',
    'hierarchical_bayesian_model': 'novo:hierarquico', 'local_projections': 'novo:proj_locais', 'heckman_selection': 'novo:heckman', 'englegranger_ecm': 'novo:ecm',
    'hidden_markov_model': 'novo:hmm', 'midas_regression': 'novo:midas', '1d_cnn': 'novo:cnn1d', 't5': 'novo:t5',
    'fedformer': 'novo:fedformer', 'time_llm': 'novo:time_llm',
}

# modelos fora dos 172 originais: nome no sumário, tags de componente, uso no banco
EXTRAS = {
    'x_lcr': ('LCR', 'Liquidez', 'Colchão de ativos líquidos para 30 dias de estresse, exigência de Basileia III.'),
    'x_nsfr': ('NSFR', 'Liquidez', 'Funding estável exigido para um ano, pelo prazo de ativos e passivos.'),
    'x_sobrevivencia': ('Horizonte de sobrevivência', 'Liquidez', 'Quantos dias o banco aguenta sem captar, com plano de contingência.'),
    'x_concentracao': ('Concentração de funding', 'Liquidez', 'Dependência de poucos depositantes e efeito de uma saída conjunta.'),
    'x_ftp': ('FTP', 'IRRBB', 'Preço interno do dinheiro que separa a margem comercial do risco de tesouraria.'),
    'x_irrbb': ('IRRBB', 'IRRBB', 'Seis choques de juros de Basileia sobre o valor econômico e a margem.'),
    'x_hedge_nii': ('Hedge da margem', 'IRRBB', 'Swap que reduz a sensibilidade da margem financeira à Selic.'),
    'x_prepag': ('Pré-pagamento', 'IRRBB', 'Opção do cliente de quitar antes e encurtar o ativo do banco.'),
    'x_indexador': ('Risco de indexador', 'IRRBB', 'Descasamento entre CDI, IPCA e prefixado no balanço.'),
    'x_cred': ('Perda esperada: PD × LGD × EAD', 'PD12 LGD EAD', 'A conta que liga os três parâmetros à provisão e ao capital.'),
    'x_sicr': ('SICR e estágio 2', 'PDLT', 'Aumento significativo de risco: velocidade e aceleração da PD no IFRS 9.'),
    'x_analytics': ('Safras e chain ladder', 'PDLT', 'Completar safras jovens e escolher a janela de desempenho.'),
    'x_stress': ('Teste de estresse', 'Capital', 'Cenário macro que atravessa a PD e chega ao CET1, com estresse reverso.'),
    'x_capital': ('ICAAP e capital', 'Capital', 'Planejamento de capital com cenários e capital econômico.'),
    'x_leverage': ('Razão de alavancagem', 'Capital', 'Limite sem ponderação de risco que complementa o RWA.'),
    'x_colchoes': ('Colchões de capital', 'Capital', 'Conservação, contracíclico e restrição a dividendos (MDA).'),
    'x_val': ('Validação de modelo de PD', 'PD12', 'Discriminação, calibração, estabilidade e governança.'),
    'x_monit': ('Monitoramento: CUSUM e PSI', 'PD12', 'Alarmes estatísticos para degradação do modelo em produção.'),
}

# fórmula em TeX das fichas (modelos ainda sem laboratório)
TEX = {
    'regressao_logistica_bayesian': r'p(\beta\mid D)\propto p(D\mid\beta)\,p(\beta)',
    'extra_trees': r'\hat f(x)=\frac1B\sum_{b=1}^{B}T_b(x),\quad \text{cortes sorteados}',
    'svm': r'\min_{w,b,\xi}\ \tfrac12\lVert w\rVert^2+C\sum_i\xi_i\ \ \text{s.a.}\ y_i(w^\top\phi(x_i)+b)\ge 1-\xi_i',
    'tabnet': r'M^{[i]}=\operatorname{sparsemax}\big(P^{[i-1]}\cdot h_i(a^{[i-1]})\big)',
    'ft_transformer': r'T_j=b_j+x_j W_j,\qquad \hat y=\text{MLP}\big(\text{Transformer}([\text{CLS}],T_1,\dots,T_k)_{\text{CLS}}\big)',
    'gradient_boosted_survival': r'F_m(x)=F_{m-1}(x)+\nu\,h_m(x),\quad h_m\approx-\partial\,\ell_{\text{Cox}}/\partial F',
    'deepsurv': r'h(t\mid x)=h_0(t)\,e^{f_\theta(x)}',
    'deephit': r'\mathcal L=\mathcal L_{\text{veross.}}+\alpha\,\mathcal L_{\text{rank}},\qquad \hat y_{k,t}=P(T=t,K=k\mid x)',
    'finegray': r'h^{*}_{j}(t\mid x)=h^{*}_{j0}(t)\,e^{x\beta},\quad \text{CIF}_j(t)=1-e^{-\int_0^t h^{*}_j}',
    'creditmetrics_migration': r'V=\sum_t\frac{CF_t}{(1+r_t+s_{R})^t},\quad R\sim P_{i\cdot}\ (\text{matriz de migração})',
    'tobit_lgd': r'y^{*}=x\beta+\varepsilon,\qquad y=\min(\max(y^{*},0),1)',
    'quantile_regression_lgd': r'\hat\beta_\tau=\arg\min_\beta\sum_i\rho_\tau(y_i-x_i\beta),\quad \rho_\tau(u)=u(\tau-\mathbb 1[u<0])',
    'survival_recovery_model': r'\text{LGD}=1-\sum_t\frac{R_t}{EAD\,(1+r)^t},\qquad S_R(t\mid x)=P(T_R>t\mid x)',
    'regressao_linear_ead': r'EAD=\beta_0+x\beta+\varepsilon',
    'fractional_logit_ccf': r'E[CCF\mid x]=\frac{1}{1+e^{-x\beta}}',
    'beta_regression_ccf': r'CCF\sim\text{Beta}\big(\mu\phi,(1-\mu)\phi\big),\quad \text{logit}(\mu)=x\beta',
    'two_stage_drawdown_severity': r'E[\text{saque}\mid x]=P(\text{saque}>0\mid x)\cdot E[\text{saque}\mid\text{saque}>0,x]',
    'dcc_garch': r'Q_t=(1-a-b)\bar Q+a\,z_{t-1}z_{t-1}^{\top}+b\,Q_{t-1}',
    'sabr': r'dF=\alpha F^{\beta}dW_1,\quad d\alpha=\nu\alpha\,dW_2,\quad dW_1dW_2=\rho\,dt',
    'liquidity_at_risk': r'LaR_\alpha=q_\alpha(\text{saída líquida de caixa})',
    'cox_attrition_de_depositos': r'h(t\mid x)=h_0(t)\,e^{x\beta}',
    'monte_carlo_de_fluxos': r'CF_h^{(s)}=f\big(\text{mercado}^{(s)}_h,\ \text{comportamento}^{(s)}_h\big)',
    'regressao_de_runoff': r'\text{runoff}_t=\beta_0+x_t\beta+\varepsilon_t',
    'markov_de_migracao_de_fundin': r'\pi_{t+1}=\pi_t P',
    'network_liquidity_contagion': r'p^{*}=\min\big(\bar p,\ e+\Pi^{\top}p^{*}\big)',
    'taxa_interna_de_retorno': r'0=-I_0+\sum_{t=1}^{n}\frac{CF_t}{(1+TIR)^t}',
    'repricing_gap': r'\text{Gap}_k=RSA_k-RSL_k,\qquad \Delta NII\approx\sum_k\text{Gap}_k\,\Delta r\,(1-t_k)',
    'gls': r'\hat\beta=(X^{\top}\Omega^{-1}X)^{-1}X^{\top}\Omega^{-1}y',
    'gmm': r'\hat\theta=\arg\min_\theta\ \bar g(\theta)^{\top}W\,\bar g(\theta)',
    'arellanobond': r'\Delta y_{it}=\gamma\,\Delta y_{i,t-1}+\Delta x_{it}\beta+\Delta\varepsilon_{it},\quad E[y_{i,t-s}\Delta\varepsilon_{it}]=0,\ s\ge2',
    'robust_regression_huber': r'\min_\beta\sum_i\rho_\delta(y_i-x_i\beta),\quad \rho_\delta(r)=\begin{cases}\frac12r^2&|r|\le\delta\\ \delta|r|-\frac12\delta^2&|r|>\delta\end{cases}',
    'bayesian_linear_regression': r'p(\beta,\sigma^2\mid y)\propto p(y\mid\beta,\sigma^2)\,p(\beta,\sigma^2)',
    'hierarchical_bayesian_model': r'y_{ij}\sim N(\theta_j,\sigma^2),\qquad \theta_j\sim N(\mu,\tau^2)',
    'local_projections': r'y_{t+h}=\alpha_h+\beta_h\,\text{choque}_t+\Gamma_hX_t+\varepsilon_{t+h}',
    'heckman_selection': r'E[y\mid x,s=1]=x\beta+\rho\sigma_\varepsilon\,\lambda(z\gamma),\quad \lambda=\phi/\Phi',
    'englegranger_ecm': r'\Delta y_t=\alpha\,(y_{t-1}-\hat\beta x_{t-1})+\gamma\,\Delta x_t+\varepsilon_t',
    'hidden_markov_model': r'p(y,z)=p(z_1)\prod_{t\ge2}p(z_t\mid z_{t-1})\prod_t p(y_t\mid z_t)',
    'midas_regression': r'y_t=\beta_0+\beta\sum_{k}w(k;\theta)\,x_{t-k/m}+\varepsilon_t',
    '1d_cnn': r'h_t=\sigma\Big(\sum_{k=0}^{K-1}w_k\,x_{t-k}+b\Big)',
    't5': r'\text{texto}\to\text{texto}:\quad \max_\theta\sum_t\log p_\theta(y_t\mid y_{<t},x)',
    'fedformer': r'\text{FEA}(q)=\mathcal F^{-1}\big(R\odot\text{Select}(\mathcal F(q))\big)',
    'time_llm': r'Z=\text{softmax}\!\Big(\tfrac{QK^{\top}}{\sqrt d}\Big)V,\quad Q=\text{patches},\ K,V=\text{palavras-protótipo}',
}

# referências corrigidas: o atlas antigo apontava para outra obra ou para um DOI inexistente (conferido no Crossref em 2026-12-27)
REFS = {
    'complementary_log_log': ('Prentice, R. L.; Gloeckler, L. A. (1978). Regression analysis of grouped survival data with application to breast cancer data. Biometrics, 34(1), 57–67.', 'https://doi.org/10.2307/2529588'),
    'qda': ('Anderson, T. W. (2003). An Introduction to Multivariate Statistical Analysis, 3. ed. Wiley (1. ed. 1958).', ''),
    'log_logistic_aft': ('Fisk, P. R. (1961). Estimation of location and scale parameters in a truncated grouped sech square distribution. Journal of the American Statistical Association.', 'https://doi.org/10.1080/01621459.1961.10480655'),
    'gradient_boosted_survival': ('Ridgeway, G. (1999). The state of boosting. Computing Science and Statistics, 31, 172–181.', ''),
    'vasicek_one_factor_credit': ('Vasicek, O. (2002). Loan portfolio value. Risk, dez. 2002. Reeditado em Finance, Economics and Mathematics (Wiley, 2015).', 'https://doi.org/10.1002/9781119186229.ch19'),
    'fractional_logit_lgd': ('Papke, L. E.; Wooldridge, J. M. (1996). Econometric methods for fractional response variables with an application to 401(k) plan participation rates. Journal of Applied Econometrics, 11(6), 619–632.', 'https://doi.org/10.1002/(SICI)1099-1255(199611)11:6%3C619::AID-JAE418%3E3.0.CO;2-1'),
    'zero_one_inflated_beta_lgd': ('Ospina, R.; Ferrari, S. L. P. (2010). Inflated beta distributions. Statistical Papers, 51.', 'https://doi.org/10.1007/s00362-008-0125-4'),
    'filtered_historical_simulati': ('Barone-Adesi, G.; Giannopoulos, K.; Vosper, L. (1999). VaR without correlations for portfolios of derivative securities. Journal of Futures Markets, 19(5), 583–602.', 'https://doi.org/10.1002/(SICI)1096-9934(199908)19:5%3C583::AID-FUT5%3E3.0.CO;2-S'),
    'student_t_copula': ('Demarta, S.; McNeil, A. J. (2005). The t copula and related copulas. International Statistical Review, 73(1), 111–129.', 'https://doi.org/10.1111/j.1751-5823.2005.tb00254.x'),
    'cornishfisher_var': ('Cornish, E. A.; Fisher, R. A. (1938). Moments and cumulants in the specification of distributions. Revue de l’Institut International de Statistique, 5(4).', 'https://doi.org/10.2307/1400905'),
    'cash_flow_at_risk': ('Stein, J. C.; Usher, S. E.; LaGattuta, D.; Youngen, J. (2001). A comparables approach to measuring cashflow-at-risk for non-financial firms. Journal of Applied Corporate Finance.', 'https://doi.org/10.1111/j.1745-6622.2001.tb00430.x'),
    'deposit_beta_regression': ('Hutchison, D. E.; Pennacchi, G. G. (1996). Measuring rents and interest rate risk in imperfect financial markets: the case of retail bank deposits. Journal of Financial and Quantitative Analysis, 31(3).', 'https://doi.org/10.2307/2331398'),
    'raroc': ('Froot, K. A.; Stein, J. C. (1998). Risk management, capital budgeting, and capital structure policy for financial institutions. Journal of Financial Economics.', 'https://doi.org/10.1016/S0304-405X(97)00037-8'),
    'blacklitterman': ('Black, F.; Litterman, R. (1992). Global portfolio optimization. Financial Analysts Journal, 48(5), 28–43.', 'https://doi.org/10.2469/faj.v48.n5.28'),
    'gls': ('Aitken, A. C. (1936). On least squares and linear combination of observations. Proceedings of the Royal Society of Edinburgh.', 'https://doi.org/10.1017/S0370164600014346'),
    'wls': ('Aitken, A. C. (1936). On least squares and linear combination of observations. Proceedings of the Royal Society of Edinburgh.', 'https://doi.org/10.1017/S0370164600014346'),
    '2sls_instrumental_variables': ('Basmann, R. L. (1957). A generalized classical method of linear estimation of coefficients in a structural equation. Econometrica.', 'https://doi.org/10.2307/1907743'),
    'panel_fixed_effects': ('Mundlak, Y. (1978). On the pooling of time series and cross section data. Econometrica, 46(1), 69–85.', 'https://doi.org/10.2307/1913646'),
    'difference_in_differences': ('Ashenfelter, O.; Card, D. (1985). Using the longitudinal structure of earnings to estimate the effect of training programs. Review of Economics and Statistics.', 'https://doi.org/10.2307/1924810'),
    'poisson_regression': ('Nelder, J. A.; Wedderburn, R. W. M. (1972). Generalized linear models. Journal of the Royal Statistical Society A, 135(3), 370–384.', 'https://doi.org/10.2307/2344614'),
    'zero_inflated_count_model': ('Lambert, D. (1992). Zero-inflated Poisson regression, with an application to defects in manufacturing. Technometrics, 34(1), 1–14.', 'https://doi.org/10.2307/1269547'),
    'svar': ('Sims, C. A. (1986). Are forecasting models usable for policy analysis? Federal Reserve Bank of Minneapolis Quarterly Review.', 'https://doi.org/10.21034/qr.1011'),
}


def tipo(mid, fam, family):
    f = (family or '').lower()
    if fam == 'tf':
        return 'fm'
    if fam == 'dl' or mid in ('mlp_tabular', 'tabnet', 'ft_transformer', 'deepsurv', 'deephit'):
        return 'dl'
    if any(k in f for k in ('árvore', 'ensemble', 'boost', 'kernel', 'ml')) or mid in ('k_nn', 'random_survival_forest', 'xgboost', 'lightgbm', 'catboost', 'gradient_boosting_machine'):
        return 'ml'
    if 'bayes' in f or 'bayes' in mid:
        return 'bay'
    if fam in ('alm', 'gov') or mid.startswith('x_'):
        return 'fin'
    if any(k in mid for k in ('monte_carlo', 'historical', 'black', 'heston', 'sabr', 'merton', 'vasicek', 'creditmetrics', 'copula', 'at_risk', 'network')):
        return 'sim'
    if fam == 'ts' or mid in ('arch', 'garch', 'egarch', 'gjr_garch', 'dcc_garch', 'stochastic_volatility', 'ewma_volatility'):
        return 'st'
    return 'est'


# tag do atlas antigo -> aplicação do sumário (a primeira que casar manda)
APPS = [('pd', 'PD e score', '#2f6db5', ('PD12', 'Score', 'PD', 'Crédito corporativo')), ('pdlt', 'PD lifetime (IFRS 9)', '#0f9d8a', ('PDLT',)),
        ('lgd', 'LGD', '#c2416b', ('LGD',)), ('ead', 'EAD e CCF', '#d9822b', ('EAD', 'CCF')),
        ('var', 'VaR, ES e volatilidade', '#9a7420', ('VaR', 'ES', 'Volatilidade', 'Correlação', 'Cauda', 'Fatores', 'Opções')),
        ('liq', 'Liquidez e depósitos', '#2a8bb0', ('Liquidez', 'NMD', 'Depósitos', 'Liquidez sistêmica')),
        ('irr', 'Juros do balanço', '#8a5cc7', ('IRRBB', 'ALM', 'Juros', 'Valor Econômico')),
        ('cap', 'Capital e rentabilidade', '#34495e', ('Capital', 'Rentabilidade', 'Investimento', 'Alocação')),
        ('for', 'Previsão', '#16808f', ('Forecast', 'Probabilistic Forecast', 'Long-horizon', 'Zero-shot Forecast', 'Multi-horizon', 'Séries', 'Nowcast', 'Sequências', 'Sinais')),
        ('inf', 'Inferência e causalidade', '#6b5a2a', ('Inferência', 'Política', 'Experimento natural', 'Cutoff', 'Tratamento', 'Contagens', 'Seleção', 'Predição', 'Distribuição', 'Outliers', 'Pooling', 'Macro', 'Stress', 'Correção de viés', 'IRF', 'Choques', 'Causal', 'Longo prazo', 'Regimes')),
        ('nlp', 'Documentos, redes e anomalias', '#7a5bd6', ('NLP Financeiro', 'NLP', 'Geração', 'LLM + Conhecimento', 'LLM Adaptation', 'Escala', 'Cenários', 'Anomalia', 'Rede', 'Fraude'))]


def apps(tags):
    out = [k for k, _, _, ts in APPS if any(t in ts for t in tags)]
    return out or ['inf']

# fontes sem autor e ano no cadastro original: rótulo em português (o link continua o mesmo)
AUTORES = {
    'regressao_linear_ead': 'Mínimos quadrados, de Legendre e Gauss',
    'ols': 'Mínimos quadrados, de Legendre e Gauss',
    'regressao_de_runoff': 'Mínimos quadrados, método clássico',
    'markov_de_migracao_de_fundin': 'Cadeias de Markov, método clássico',
    'convexity': 'Medida clássica de renda fixa',
    'dv01_pv01': 'Medida clássica de renda fixa',
    'liquidity_gap_ladder': 'Comitê de Basileia, princípios de gestão do risco de liquidez',
    'nii_simulation': 'Comitê de Basileia, padrão de IRRBB',
    'eve_simulation': 'Comitê de Basileia, padrão de IRRBB',
    'repricing_gap': 'Comitê de Basileia, padrão de IRRBB',
    'panel_fixed_effects': 'Mundlak',
    'bayesian_linear_regression': 'Regressão bayesiana, método clássico',
    'sarimax': 'SARIMAX em espaço de estados, método clássico',
}
