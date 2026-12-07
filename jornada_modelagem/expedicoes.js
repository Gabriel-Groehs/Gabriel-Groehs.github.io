(() => {
  "use strict";
  const pt = (value, digits = 1) => value.toLocaleString("pt-BR", {
    minimumFractionDigits: digits, maximumFractionDigits: digits
  });
  const pc = value => pt(value) + "%";
  const points = (min, max, fn, n = 80) => Array.from({ length: n + 1 }, (_, i) => {
    const x = min + (max - min) * i / n;
    return [x, fn(x)];
  });
  const blue = (p, step = 1) => ({ p, step });
  const gold = (p, step = 2) => ({ p, step, color: "ouro" });
  const mark = (p, step = 2, color = "ouro") => ({ p, step, color, marks: true });
  const exp = Math.exp;
  const logistic = x => 1 / (1 + exp(-x));
  const price = (y, t) => 100 / (1 + y / 100) ** t;
  const precision = p => .85 * p / (.85 * p + .08 * (100 - p));
  const sample = [[1, 2.8], [2, 3.9], [3, 3.2], [4, 6.4], [5, 6.0], [6, 8.4], [7, 9.2], [8, 8.7]];
  const xMean = 4.5;
  const yMean = sample.reduce((sum, [, y]) => sum + y, 0) / sample.length;
  const mseSlope = sample.reduce((sum, [x, y]) => sum + (x - xMean) * (y - yMean), 0) /
    sample.reduce((sum, [x]) => sum + (x - xMean) ** 2, 0);

  const labs = [
    {
      ref: "calc1", icon: "∂", title: "O vale da convexidade", short: "Cálculo I · Duration e tangente",
      intro: "Aproxime a variação do preço de um título a partir da derivada em relação à taxa.",
      steps: [
        ["Descontar", "P(y) = 100 / (1 + y)ᵀ", "Desconte o pagamento único de 100 pela taxa anual y, escrita em decimal, durante T anos."],
        ["Derivar", "P′(y) = −100T / (1 + y)ᵀ⁺¹", "Calcule a inclinação em y₀ = 10%. A derivada é negativa porque o preço cai à medida que o yield sobe."],
        ["Aproximar", "P(y) ≈ P(y₀) + P′(y₀)(y − y₀)", "A reta de Taylor é uma aproximação local. A convexidade do preço explica por que a curva fica acima da tangente."]
      ],
      slider: ["Prazo do título", 1, 15, 1, 6, n => n + " anos"],
      chart: ["Preço e tangente", "Yield anual (%)", "Preço por 100 de face", [0, 24], [-26, 105], "Turquesa · preço exato. Dourado · tangente em 10%."],
      sim(t) {
        const p = price(10, t);
        const slope = -t * p / 1.1;
        return { series: [blue(points(0, 24, x => price(x, t)), 0), gold(points(0, 24, x => p + slope * (x / 100 - .1))), mark([[10, p]], 1)],
          trace: { price: pt(p, 2) + " por 100", slope: pt(slope / 100, 2) + " por ponto de yield", tangent: "Em 14%: " + pt(p + slope * .04, 2) },
          metric: "P(10%) = " + pt(p), reading: "Para T = " + t + " anos, a duration modificada em 10% é " + pt(t / 1.1, 2) + " anos." };
      },
      quiz: ["Em qual taxa a reta e a curva têm o mesmo preço e a mesma inclinação?", ["0%", "10%", "24%"], 1, "A expansão é feita em y₀ = 10%."]
    },
    {
      ref: "prob1", icon: "∩", title: "A floresta das taxas-base", short: "Probabilidade I · Bayes",
      intro: "Descubra como a prevalência altera a precisão de um alerta de inadimplência.",
      steps: [
        ["Medir a base", "p = P(D)", "D indica default. A taxa-base p é a proporção de contratos que entram em default."],
        ["Cruzar eventos", "P(A) = 0,85p + 0,08(1 − p)", "O alerta A identifica 85% dos defaults e sinaliza indevidamente 8% dos demais contratos."],
        ["Condicionar", "P(D | A) = 0,85p / P(A)", "Divida os alertas verdadeiros por todos os alertas. O resultado é a precisão do alerta."]
      ],
      slider: ["Taxa-base de default", .5, 25, .5, 4, pc],
      chart: ["Precisão do alerta", "Taxa-base (%)", "Precisão (%)", [0, 25], [0, 100], "Turquesa · curva de precisão. Dourado · taxa-base selecionada."],
      sim(p) {
        const ppv = 100 * precision(p);
        return { series: [blue(points(0, 25, x => 100 * precision(x))), mark([[p, ppv]])],
          trace: { vp: pt(10 * p * .85) + " em 1.000", fp: pt(10 * (100 - p) * .08) + " em 1.000", precision: pc(ppv) },
          metric: "Precisão " + pc(ppv), reading: "Em mil contratos, espere " + pt(10 * p * .85) + " alertas verdadeiros e " + pt(10 * (100 - p) * .08) + " falsos." };
      },
      quiz: ["Com sensibilidade e taxa de falso positivo fixas, o que ocorre quando o default fica mais raro?", ["A precisão tende a cair", "A precisão fica igual", "A precisão tende a subir"], 0, "Os falsos alertas passam a representar uma fatia maior de todos os alertas."]
    },
    {
      ref: "mc", icon: "Σ", title: "O observatório das amostras", short: "Monte Carlo · Distribuição da média",
      intro: "Visualize a distribuição amostral usada para conferir uma simulação de médias.",
      steps: [
        ["Sortear", "Xᵢ ∼ N(0, 1), independentes", "Cada replicação de Monte Carlo começa com n sorteios independentes de uma normal padrão."],
        ["Agregar", "X̄ = (X₁ + ⋯ + Xₙ) / n", "Reduza a amostra a uma estatística, sua média, e repita o processo para formar uma distribuição empírica."],
        ["Conferir", "X̄ ∼ N(0, 1 / n)", "Aqui a normalidade é exata. O intervalo central de 95% das médias vai de −1,96/√n até +1,96/√n."]
      ],
      slider: ["Tamanho da amostra", 2, 100, 1, 16, n => String(n)],
      chart: ["Distribuição amostral da média", "Média amostral", "Densidade", [-2, 2], [0, 4.3], "Turquesa · densidade teórica. Dourado · extremos do intervalo central de 95%."],
      sim(n) {
        const se = 1 / Math.sqrt(n);
        const edge = 1.96 * se;
        const density = x => exp(-.5 * (x / se) ** 2) / (se * Math.sqrt(2 * Math.PI));
        return { series: [blue(points(-2, 2, density, 160)), mark([[-edge, density(-edge)], [edge, density(edge)]])],
          trace: { se: "Erro-padrão " + pt(se, 3), interval: "±" + pt(edge, 3) },
          metric: "EP = " + pt(se, 3), reading: "Para n = " + n + ", 95% das médias ficam entre " + pt(-edge, 3) + " e " + pt(edge, 3) + "." };
      },
      quiz: ["O que acontece com o erro-padrão da média quando o tamanho da amostra é quadruplicado?", ["Dobra", "Cai à metade", "Cai a um quarto"], 1, "O erro-padrão é proporcional a 1/√n."]
    },
    {
      ref: "lm", icon: "β", title: "A oficina da regressão", short: "Modelos lineares · MQO",
      intro: "Ajuste uma reta e siga os resíduos até o critério de mínimos quadrados.",
      steps: [
        ["Prever", "ŷᵢ = β₀ + β₁xᵢ", "Para cada inclinação selecionada, ajuste o intercepto para a reta passar por (x̄, ȳ)."],
        ["Medir erro", "eᵢ = yᵢ − ŷᵢ", "Os segmentos verticais vão da previsão até o valor observado. Seu comprimento é o erro absoluto."],
        ["Minimizar", "SQE = ∑ᵢ eᵢ²", "MQO escolhe a inclinação e o intercepto que minimizam a SQE. Erros grandes pesam mais por causa do quadrado."]
      ],
      slider: ["Inclinação β₁", 0, 2.5, .05, .5, x => pt(x, 2)],
      chart: ["Reta e resíduos", "Variável explicativa x", "Resposta y", [1, 8], [0, 12], "Turquesa · observações. Dourado · reta candidata. Traços · resíduos."],
      sim(slope) {
        const yhat = x => yMean + slope * (x - xMean);
        const sse = sample.reduce((sum, [x, y]) => sum + (y - yhat(x)) ** 2, 0);
        return { series: [gold([[1, yhat(1)], [8, yhat(8)]], 0), ...sample.map(([x, y]) => ({ p: [[x, y], [x, yhat(x)]], step: 1, color: "claro", dash: true })), mark(sample, 0, "agua")],
          trace: { intercept: "β₀ = " + pt(yhat(0), 2), loss: "SQE = " + pt(sse, 2) },
          metric: "SQE = " + pt(sse, 2), reading: "Nesta amostra, MQO estima β₁ em " + pt(mseSlope, 3) + ". Use o controle para chegar perto desse valor." };
      },
      quiz: ["Qual medida a regressão por MQO minimiza?", ["Soma dos erros com sinal", "Soma dos valores observados", "Soma dos quadrados dos resíduos"], 2, "Elevar o erro ao quadrado evita cancelamento e dá mais peso aos maiores desvios."]
    },
    {
      ref: "glm", icon: "λ", title: "O portão da probabilidade", short: "GLM · Regressão logística",
      intro: "Passe de um score padronizado aos log-odds e finalmente à probabilidade de default.",
      steps: [
        ["Combinar", "η = −2,2 + β₁x", "O preditor linear η mede os log-odds. Aqui x é o score padronizado e β₁ é negativo."],
        ["Transformar", "odds = exp(η)", "Um aumento de uma unidade no score multiplica os odds de default por exp(β₁)."],
        ["Converter", "p = odds / (1 + odds)", "A transformação logística produz probabilidades entre zero e um. Na escala percentual, multiplique p por 100."]
      ],
      slider: ["Coeficiente do score β₁", -2.5, -.1, .05, -1.1, x => pt(x, 2)],
      chart: ["Curva de PD", "Score padronizado", "PD (%)", [-3, 3], [0, 100], "Turquesa · PD para cada score. Dourado · PD no score x = 1."],
      sim(b) {
        const pd = x => 100 * logistic(-2.2 + b * x);
        return { series: [blue(points(-3, 3, pd), 2), mark([[1, pd(1)]])],
          trace: { eta: pt(-2.2 + b, 2), odds: pt(exp(-2.2 + b), 4), pd: pc(pd(1)) + " em x = 1" },
          metric: "PD(x=1) " + pc(pd(1)), reading: "Cada ponto adicional no score padronizado multiplica os odds de default por " + pt(exp(b), 3) + "." };
      },
      quiz: ["Quando β₁ é negativo, o que um score maior faz com os odds de default?", ["Reduz", "Mantém", "Aumenta"], 0, "Nesse caso, exp(β₁) fica entre zero e um."]
    },
    {
      ref: "ts2", icon: "σ", title: "A tempestade da volatilidade", short: "Séries Temporais II · GARCH(1,1)",
      intro: "Acompanhe um choque de retorno e o retorno gradual da previsão à volatilidade de longo prazo.",
      steps: [
        ["Observar choque", "εₜ = rₜ − μₜ", "O retorno inesperado de hoje, εₜ, é medido em pontos percentuais."],
        ["Atualizar", "σ²ₜ₊₁ = 0,05 + 0,12εₜ² + 0,83σ²ₜ", "Partindo de σ²ₜ = 1, combine o choque ao quadrado com a variância anterior."],
        ["Propagar", "Eₜ[σ²ₜ₊ₕ] = 1 + 0,95ʰ⁻¹(σ²ₜ₊₁ − 1)", "Como α + β = 0,95, a previsão de vários passos converge para a variância de longo prazo 1."]
      ],
      slider: ["Magnitude do choque |εₜ|", 0, 8, .25, 5, pc],
      chart: ["Propagação do choque", "Horizonte (pregões)", "Raiz da variância prevista (%)", [1, 35], [0, 3.2], "Turquesa · raiz da variância prevista. Dourado · nível de longo prazo."],
      sim(shock) {
        const next = .05 + .12 * shock ** 2 + .83;
        const vol = h => Math.sqrt(1 + .95 ** (h - 1) * (next - 1));
        return { series: [blue(points(1, 35, vol, 34)), gold([[1, 1], [35, 1]])],
          trace: { impact: pt(.12 * shock ** 2, 2) + " p.p.²", memory: "0,83 p.p.²", state: pt(next, 2) + " p.p.²", future: "σ em 35 pregões: " + pc(vol(35)) },
          metric: "σₜ₊₁ " + pc(vol(1)), reading: "Após 35 pregões, a previsão está em " + pc(vol(35)) + ". O nível de longo prazo é 1%." };
      },
      quiz: ["Neste GARCH, dois choques de mesmo tamanho e sinais opostos produzem qual efeito imediato?", ["Efeitos opostos", "O mesmo efeito", "Só o choque negativo afeta a previsão"], 1, "O termo do choque entra ao quadrado e perde o sinal."]
    },
    {
      ref: "surv", icon: "S", title: "A trilha dos eventos", short: "Sobrevivência · Modelo de Cox",
      intro: "Converta uma razão de riscos em duas curvas de sobrevivência para contratos.",
      steps: [
        ["Definir a base", "h₀(t) = 0,035 por mês", "Neste exemplo, o risco instantâneo de referência tem taxa constante. O modelo de Cox admite taxas de referência que variam no tempo."],
        ["Multiplicar", "h(t | x) = h₀(t) exp(βx)", "O grupo exposto tem x = 1. A razão h(t | 1)/h(t | 0) é exp(β) e permanece constante."],
        ["Acumular", "S(t | x) = exp[−0,035t exp(βx)]", "Integre a taxa no tempo e aplique a exponencial com sinal negativo. A PD acumulada até t é 1 − S(t | x)."]
      ],
      slider: ["Razão de riscos do grupo exposto", 1, 3.5, .1, 1.8, x => pt(x) + "×"],
      chart: ["Sobrevivência por grupo", "Tempo (meses)", "Sobrevivência (%)", [0, 36], [0, 100], "Turquesa · referência. Dourado · grupo exposto."],
      sim(hr) {
        const survival = (t, ratio) => 100 * exp(-.035 * t * ratio);
        const s12 = survival(12, hr);
        return { series: [blue(points(0, 36, t => survival(t, 1)), 0), gold(points(0, 36, t => survival(t, hr))), mark([[12, s12]])],
          trace: { hazard: pt(.035 * hr, 3) + " por mês", cumulative: "H(12) = " + pt(.035 * hr * 12, 3), pd: pc(100 - s12) },
          metric: "PD em 12 meses " + pc(100 - s12), reading: "O grupo exposto tem " + pc(s12) + " de sobrevivência aos 12 meses." };
      },
      quiz: ["Se a razão de riscos é 2, qual grandeza está dobrando em cada instante?", ["A taxa instantânea", "A PD acumulada em qualquer horizonte", "A sobrevivência"], 0, "A razão compara taxas instantâneas. A PD acumulada depende da integração e da transformação exponencial."]
    },
    {
      ref: "causal", icon: "Δ", title: "A ponte do contrafactual", short: "Causalidade · Diferenças em diferenças",
      intro: "Use a mudança do controle para construir o contrafactual do grupo tratado.",
      steps: [
        ["Comparar períodos", "ΔC = 57 − 50 = 7", "O grupo controle cresce sete pontos entre antes e depois. O tratado parte de 58."],
        ["Projetar contrafactual", "Ŷᵀ₀,depois = 58 + 7 = 65", "Sob tendências paralelas, a variação do controle representa como o tratado teria evoluído na ausência da política."],
        ["Isolar diferença", "DiD = (Yᵀdepois − 58) − 7", "Subtraia a mudança do controle da mudança do tratado. A leitura causal exige tendências paralelas e ausência de antecipação, entre outras condições."]
      ],
      slider: ["Resultado do tratado depois", 56, 85, 1, 74, x => x + " pts"],
      chart: ["Tratado, controle e contrafactual", "Período", "Indicador (pontos)", [0, 1], [45, 90], "Dourado · tratado. Turquesa · controle. Tracejado · contrafactual."],
      sim(after) {
        return { ticks: ["Antes", "Depois"], series: [blue([[0, 50], [1, 57]], 0), gold([[0, 58], [1, after]], 0), { p: [[0, 58], [1, 65]], step: 1, color: "claro", dash: true },
            { p: [[1, 65], [1, after]], step: 2, color: "ouro", dash: true }, mark([[0, 50], [1, 57]], 0, "agua"), mark([[0, 58], [1, after]], 0)],
          trace: { delta: "+7 pontos", cf: "65 pontos", did: pt(after - 65, 0) + " pontos" },
          metric: "DiD = " + (after - 65) + " pts", reading: "O tratado observado termina em " + after + " pontos. O contrafactual termina em 65." };
      },
      quiz: ["Qual seria o DiD se o tratado terminasse em 65 pontos?", ["7 pontos", "15 pontos", "0 ponto"], 2, "Tratado e controle teriam avançado os mesmos sete pontos."]
    },
    {
      ref: "evt", icon: "ξ", title: "A fronteira das caudas", short: "Valores extremos · Pareto generalizada",
      intro: "Veja como o parâmetro de forma altera a cauda das perdas acima de um limiar.",
      steps: [
        ["Fixar limiar", "z = L − u > 0, u = 2%", "Separe as perdas L que passam de 2%. Neste exemplo, 5% das observações passam pelo limiar."],
        ["Modelar excesso", "P(Z > z | L > u) = (1 + ξz/β)⁻¹⁄ξ", "A distribuição Pareto generalizada usa escala β = 0,8 ponto percentual. Em ξ = 0, a cauda é exp(−z/β)."],
        ["Inverter cauda", "VaR₉₉ = u + (β/ξ)[(0,05/0,01)^ξ − 1]", "Encontre o excesso com cauda condicional de 20%, pois 0,05 × 0,20 = 0,01. O expoente ξ atua sobre a razão 0,05/0,01. Em ξ = 0 use β log(5)."]
      ],
      slider: ["Forma da cauda ξ", 0, .9, .05, .35, x => pt(x, 2)],
      chart: ["Cauda condicional", "Excesso de perda (p.p.)", "Prob. de exceder (%)", [0, 8], [0, 100], "Turquesa · cauda condicional. Dourado · ponto que define o VaR de 99%."],
      sim(xi) {
        const tail = z => 100 * (xi ? (1 + xi * z / .8) ** (-1 / xi) : exp(-z / .8));
        const excess = xi ? .8 * Math.expm1(xi * Math.log(5)) / xi : .8 * Math.log(5);
        return { series: [blue(points(0, 8, tail)), mark([[excess, 20]])],
          trace: { scale: "Escala β = 0,8 p.p.", excess: pt(excess, 2) + " p.p.", var: pc(2 + excess) },
          metric: "VaR₉₉ " + pc(2 + excess), reading: "O percentil de 99% equivale ao limiar de 2% mais " + pt(excess, 2) + " ponto(s) percentual(is) de excesso." };
      },
      quiz: ["Por que a marca do VaR de 99% está em 20% no eixo vertical?", ["Porque o gráfico usa probabilidade condicional acima do limiar", "Porque o VaR é de 80%", "Porque a escala β vale 20%"], 0, "Apenas 5% das perdas superam o limiar. Vinte por cento desses 5% correspondem a 1% do total."]
    },
    {
      ref: "sicr", icon: "∇", title: "O sinal da segunda diferença", short: "SICR · Velocidade e aceleração da PD",
      intro: "Explore a mudança na trajetória da PD como um sinal complementar de deterioração.",
      steps: [
        ["Observar PD", "pₜ = 2% + 18% / [1 + exp(−(t − k)/3)]", "Use uma curva ilustrativa de PD com horizonte fixo, acompanhada ao longo dos meses de observação. k é o mês de inflexão."],
        ["Medir velocidade", "Δpₜ = pₜ − pₜ₋₁", "A primeira diferença mede a variação entre meses consecutivos. No gráfico, os pontos dourados marcam os meses 10, 11 e 12."],
        ["Medir aceleração", "Δ²p₁₂ = p₁₂ − 2p₁₁ + p₁₀", "A segunda diferença compara os aumentos de dois meses. É um sinal exploratório que pode complementar uma avaliação de SICR."]
      ],
      slider: ["Mês de inflexão k", 6, 19, 1, 14, n => "Mês " + n],
      chart: ["Trajetória de PD", "Mês de observação", "PD (%)", [0, 24], [0, 22], "Turquesa · PD por mês. Dourado · observações usadas no cálculo."],
      sim(k) {
        const pd = t => 2 + 18 * logistic((t - k) / 3);
        const first = pd(11) - pd(10);
        const second = pd(12) - pd(11);
        return { series: [blue(points(0, 24, pd, 24), 0), mark([10, 11, 12].map(x => [x, pd(x)]), 1)],
          trace: { p10: pc(pd(10)), p11: pc(pd(11)), p12: pc(pd(12)), d1: pt(first, 3) + " p.p.", d2: pt(second, 3) + " p.p.", accel: pt(second - first, 3) + " p.p." },
          metric: "Δ²PD " + pt(second - first, 3) + " p.p.", reading: "Do mês 10 ao 11, a PD subiu " + pt(first, 3) + " p.p. Do 11 ao 12, subiu " + pt(second, 3) + " p.p." };
      },
      quiz: ["O que uma segunda diferença positiva indica sobre os dois intervalos comparados?", ["O default ocorreu", "O segundo aumento foi maior que o primeiro", "O nível de PD caiu"], 1, "A aceleração compara variações consecutivas. Na trajetória crescente do gráfico, a segunda subida supera a primeira."]
    }
  ];

  const modules = ["Fundamentos e ferramentas","Probabilidade e cálculo integral","Vetores aleatórios e estimação","Testes, modelos lineares e não paramétricos","GLM, Bayes, séries e econometria","Volatilidade, painel e processos","Aprendizado, sobrevivência e monitoramento","Causalidade e riscos","Módulo avançado (pós-graduação)","Laboratório de riscos: técnicas aplicadas"];
  const topics = [
    ["calc1",1,"Cálculo I","Análise na reta, aproximação de Taylor e convexidade"],
    ["linalg",1,"Álgebra Linear Numérica","Decomposições, projeções e matrizes de covariância"],
    ["comp",1,"Computação Estatística em Escala","Python científico, SQL e Spark para modelagem de risco"],
    ["eda",1,"Análise Exploratória de Dados Financeiros","Fatos estilizados, caudas pesadas e visualização de risco"],
    ["calc2",2,"Cálculo II","Integração, séries, transformadas e funções especiais"],
    ["prob1",2,"Probabilidade I","Espaços de probabilidade, medida e condicionamento"],
    ["prob2",2,"Probabilidade II","Distribuições, famílias exponenciais e caudas pesadas"],
    ["numopt",2,"Métodos Numéricos e Otimização","Newton, quasi-Newton, IRLS, EM e otimização convexa"],
    ["calc3",3,"Cálculo III","Várias variáveis, cálculo matricial e otimização com restrições"],
    ["prob3",3,"Probabilidade III","Vetores aleatórios, convergência e teoremas limite"],
    ["inf1",3,"Inferência I","Teoria da estimação, máxima verossimilhança e assintótica"],
    ["mc",3,"Monte Carlo e Reamostragem","Simulação, redução de variância, bootstrap e quasi-Monte Carlo"],
    ["calc4",4,"Cálculo IV","Integrais múltiplas, jacobianos e integração em alta dimensão"],
    ["inf2",4,"Inferência II","Testes ótimos, trindade assintótica e testes múltiplos"],
    ["lm",4,"Modelos Lineares","Projeções, Gauss–Markov, diagnóstico e regularização"],
    ["np",4,"Estatística Não Paramétrica","Kernels, splines, postos e estimação de quantis"],
    ["calc5",5,"Cálculo V","Equações diferenciais ordinárias e parciais"],
    ["glm",5,"Modelos Lineares Generalizados","Família exponencial, IRLS, deviance e scorecards"],
    ["bayes",5,"Inferência Bayesiana","Prioris, MCMC, modelos hierárquicos e carteiras de baixo default"],
    ["ts1",5,"Séries Temporais I","Processos lineares, ARIMA e raízes unitárias"],
    ["eco1",5,"Econometria I","MQO, inferência robusta e especificação"],
    ["multi",6,"Análise Multivariada","Componentes principais, fatores, discriminante e agrupamento"],
    ["mixed",6,"Modelos Mistos e Hierárquicos","Efeitos aleatórios, dados longitudinais e encolhimento"],
    ["ts2",6,"Séries Temporais II","Volatilidade condicional e volatilidade realizada"],
    ["eco2",6,"Econometria II","Endogeneidade, variáveis instrumentais, GMM e painel"],
    ["stoch",6,"Processos Estocásticos","Cadeias de Markov, processos de Poisson e movimento browniano"],
    ["ml",7,"Aprendizado Estatístico","Regularização, boosting, calibração e interpretabilidade"],
    ["ts3",7,"Séries Temporais III","VAR, cointegração, espaço de estados e mudança de regime"],
    ["eco3",7,"Econometria III","Microeconometria, escolha discreta, seleção e quantis"],
    ["surv",7,"Análise de Sobrevivência","Processos de contagem, Cox, riscos competitivos e PD lifetime"],
    ["monit",7,"Monitoramento Estatístico de Modelos","CUSUM, EWMA, estabilidade populacional e detecção de quebras"],
    ["causal",8,"Inferência Causal","Resultados potenciais, DAGs, DML e diferenças em diferenças"],
    ["mkt",8,"Risco de Mercado","VaR, Expected Shortfall, backtesting e FRTB"],
    ["cred",8,"Risco de Crédito","PD, LGD, EAD, IRB e perda esperada no IFRS 9"],
    ["val",8,"Validação e Risco de Modelo","Discriminação, calibração, estabilidade e governança"],
    ["stocalc",9,"Cálculo Estocástico","Itô, Girsanov e modelos estruturais de crédito"],
    ["evt",9,"Teoria de Valores Extremos","GEV, picos acima do limiar e caudas de perdas"],
    ["copula",9,"Cópulas e Dependência","Sklar, dependência de cauda e carteiras de crédito"],
    ["stress",9,"Testes de Estresse","Modelos satélite, cenários macro e estresse reverso"],
    ["sicr",10,"Aumento Significativo do Risco (SICR)","Velocidade, aceleração e a segunda derivada da PD"],
    ["analytics",10,"Credit Risk Analytics na Prática","Safras, rejeitados, LGD/EAD e o movimento da ECL"],
    ["portfolio",10,"Modelos de Carteira de Crédito","Mistura, limiar, CreditRisk+ e atribuição de risco"],
    ["markets",10,"Microestrutura, Liquidez e Risco Sistêmico","Impacto de mercado, memória longa, bolhas e contágio"],
    ["irrbb",10,"Tesouraria, Juros e ALM","Curva DI, duration, IRRBB e depósitos sem vencimento"],
    ["raroc",10,"Capital Econômico e Criação de Valor","RAROC, precificação ajustada ao risco e valor do banco"]
  ];
  window.JornadaConteudo = { labs, modules, topics, pt };
})();
