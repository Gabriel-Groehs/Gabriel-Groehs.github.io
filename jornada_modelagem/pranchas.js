(() => {
  "use strict";

  const node = (id, x, y, phase, title, formula, value, type = "processo", width = 190) => (
    { id, x, y, phase, title, formula, value, type, width, height: type === "saida" ? 98 : 82 }
  );
  const op = (id, x, y, phase, title) => (
    { id, x, y, phase, title, type: "operador", width: 44, height: 44 }
  );
  const wire = (from, to, phase, options = {}) => ({ from, to, phase, ...options });

  const models = {
    calc1: {
      name: "Preço do título e aproximação de Taylor",
      desc: "Taxa e prazo determinam o preço do título. A derivada em 10% dá a inclinação usada para construir a tangente.",
      hints: [
        "Comece no prazo e na taxa. Siga os dois fios até o desconto e mude o prazo para ver quanto vale hoje um pagamento de 100.",
        "Agora siga o preço até a derivada. Preste atenção ao sinal negativo da inclinação antes de levar o resultado à tangente.",
        "A soma combina o preço de partida e a variação aproximada. No gráfico, procure o ponto de contato e compare as duas curvas longe dele."
      ],
      nodes: [
        node("yield", 137, 142, 0, "Taxa de referência", "y₀ = 10% a.a.", null, "entrada"),
        node("term", 137, 296, 0, "Prazo do título", "vencimento T", "T", "entrada"),
        node("price", 420, 138, 0, "Desconto do fluxo", "100 / (1 + y₀)ᵀ", "price"),
        node("derivative", 420, 297, 1, "Inclinação local", "−TP(y₀) / (1 + y₀)", "slope"),
        op("sum", 605, 216, 2, "Σ"),
        node("tangent", 788, 216, 2, "Tangente de Taylor", "P(y₀) + P′(y₀)(y − y₀)", "tangent", "saida", 218)
      ],
      wires: [
        wire("yield", "price", 0), wire("term", "price", 0, { lane: 276 }),
        wire("price", "derivative", 1, { out: "baixo", into: "cima" }),
        wire("price", "sum", 2, { lane: 549 }), wire("derivative", "sum", 2, { lane: 561 }),
        wire("sum", "tangent", 2)
      ],
      labels: [[435, 221, "derivar em y₀", 1], [640, 197, "ΔP", 2]]
    },

    prob1: {
      name: "Teorema de Bayes para um alerta",
      desc: "A taxa-base se divide em default e não default. As duas contribuições são somadas e formam o denominador da precisão do alerta.",
      hints: [
        "Antes de olhar o detector, olhe a carteira. A taxa-base divide os mil contratos entre os dois caminhos do desenho.",
        "Siga as duas correntes douradas. Uma traz os alertas verdadeiros. A outra traz os falsos, e a soma dá todos os alertas.",
        "No quociente, só os verdadeiros ficam no numerador. Mude a taxa-base e compare os dois caminhos."
      ],
      nodes: [
        node("base", 136, 216, 0, "Taxa-base", "p = P(default)", "T", "entrada"),
        node("vp", 409, 128, 1, "Alertas verdadeiros", "0,85 × p", "vp"),
        node("fp", 409, 304, 1, "Falsos alertas", "0,08 × (1 − p)", "fp"),
        op("sum", 597, 289, 1, "Σ"),
        op("ratio", 670, 168, 2, "÷"),
        node("precision", 816, 168, 2, "Precisão do alerta", "P(default | alerta)", "precision", "saida", 182)
      ],
      wires: [
        wire("base", "vp", 1, { lane: 257 }), wire("base", "fp", 1, { lane: 257 }),
        wire("vp", "sum", 1, { lane: 540 }), wire("fp", "sum", 1),
        wire("vp", "ratio", 2, { lane: 584 }),
        wire("sum", "ratio", 2, { out: "direita", into: "baixo", points: [[670, 289]] }),
        wire("ratio", "precision", 2)
      ],
      labels: [[159, 148, "sensibilidade 85%", 1], [159, 288, "falso positivo 8%", 1], [632, 320, "todos os alertas", 1]]
    },

    mc: {
      name: "Distribuição amostral e Monte Carlo",
      desc: "A população normal fornece n observações por amostra. As médias de amostras repetidas têm distribuição normal de variância 1/n.",
      hints: [
        "Escolha quantas observações entram em cada sorteio. Cada replicação usa uma nova amostra da população normal.",
        "Siga a corrente até a média. Cada conjunto de n observações vira um único valor, que pode ir para um histograma.",
        "Agora compare o resultado com a curva normal teórica. Aumente n e veja o intervalo central das médias se estreitar."
      ],
      nodes: [
        node("population", 134, 138, 0, "Distribuição de origem", "Xᵢ ∼ N(0, 1)", null, "entrada"),
        node("sample", 134, 295, 0, "Tamanho da amostra", "tamanho n", "T", "entrada"),
        node("draw", 407, 137, 0, "Sortear uma amostra", "X₁, …, Xₙ independentes"),
        node("mean", 407, 296, 1, "Calcular uma média", "X̄ = (X₁ + ⋯ + Xₙ) / n"),
        node("density", 774, 136, 2, "Distribuição da média", "X̄ ∼ N(0, 1/n)", "se", "saida", 238),
        node("int", 774, 309, 2, "Intervalo central de 95%", "−1,96/√n a +1,96/√n", "interval", "saida", 238)
      ],
      wires: [
        wire("population", "draw", 0), wire("sample", "draw", 0, { lane: 275 }),
        wire("draw", "mean", 1, { out: "baixo", into: "cima" }),
        wire("mean", "density", 2, { lane: 580 }),
        wire("density", "int", 2, { out: "baixo", into: "cima" })
      ],
      labels: [[427, 218, "somar / n", 1], [584, 331, "repetir amostras", 2]]
    },

    lm: {
      name: "Mínimos quadrados e seus resíduos",
      desc: "Inclinação e valores de x geram previsões. A diferença entre observação e previsão vira um resíduo por ponto. A soma dos quadrados é o objetivo.",
      hints: [
        "Escolha uma inclinação. A reta é posicionada para passar pelo centro da amostra e entrega uma previsão para cada x.",
        "Compare a previsão com o observado no nó de subtração. Cada resíduo aparece como um segmento vertical no gráfico.",
        "A soma dos quadrados pune os maiores desvios. Mova a inclinação e tente chegar ao menor valor de SQE."
      ],
      nodes: [
        node("xs", 134, 114, 0, "Variável explicativa", "observações xᵢ", null, "entrada"),
        node("beta", 134, 229, 0, "Inclinação candidata", "coeficiente β₁", "T", "entrada"),
        node("ys", 134, 343, 1, "Resposta observada", "valores yᵢ", null, "entrada"),
        node("fit", 418, 148, 0, "Previsão da reta", "ŷᵢ = β₀ + β₁xᵢ", "intercept", "processo", 194),
        op("difference", 417, 319, 1, "−"),
        node("square", 584, 319, 2, "Quadrar o erro", "(yᵢ − ŷᵢ)²", null, "processo", 152),
        node("loss", 800, 268, 2, "Objetivo de MQO", "SQE = ∑ᵢ (yᵢ − ŷᵢ)²", "loss", "saida", 222)
      ],
      wires: [
        wire("xs", "fit", 0, { lane: 258 }), wire("beta", "fit", 0, { lane: 273 }),
        wire("fit", "difference", 1, { out: "baixo", into: "cima", points: [[418, 243], [417, 243]] }),
        wire("ys", "difference", 1), wire("difference", "square", 2), wire("square", "loss", 2)
      ],
      labels: [[456, 245, "resíduo eᵢ", 1], [710, 330, "somar", 2]]
    },

    glm: {
      name: "Score, odds e probabilidade de default",
      desc: "Score vezes coeficiente se junta ao intercepto. A exponencial converte o preditor em odds, e a normalização entrega a probabilidade.",
      hints: [
        "O score mostrado é x = 1. Ajuste o peso e acompanhe a contribuição desse score antes de somá-la ao intercepto.",
        "Agora aplique a exponencial. Os odds obtidos aqui comparam a chance de default com a chance de não default.",
        "O denominador 1 + odds converte a razão em PD. Compare o ponto em x = 1 com o restante da curva."
      ],
      nodes: [
        node("score", 125, 111, 0, "Score padronizado", "x = 1", null, "entrada", 172),
        node("beta", 125, 226, 0, "Peso do score", "coeficiente β₁", "T", "entrada", 172),
        node("base", 125, 341, 0, "Intercepto", "β₀ = −2,2", null, "entrada", 172),
        op("weighted", 298, 168, 0, "×"),
        op("add", 418, 232, 0, "+"),
        node("eta", 538, 232, 0, "Preditor linear", "η = −2,2 + β₁x", "eta", "processo", 160),
        node("odds", 794, 131, 1, "Odds de default", "exp(η)", "odds", "processo", 208),
        node("pd", 794, 312, 2, "Probabilidade de default", "odds / (1 + odds)", "pd", "saida", 208)
      ],
      wires: [
        wire("score", "weighted", 0), wire("beta", "weighted", 0),
        wire("weighted", "add", 0), wire("base", "add", 0, { lane: 358 }),
        wire("add", "eta", 0),
        wire("eta", "odds", 1, { lane: 653 }),
        wire("odds", "pd", 2, { out: "baixo", into: "cima" })
      ],
      labels: [[805, 224, "normalizar", 2]]
    },

    ts2: {
      name: "GARCH(1,1) e memória da volatilidade",
      desc: "A constante, o choque ao quadrado e a variância anterior se somam. A realimentação carrega a nova variância para o próximo período. A projeção converge ao longo prazo.",
      hints: [
        "Escolha a magnitude do choque. O primeiro bloco recebe o retorno inesperado e envia seu quadrado ao modelo.",
        "A soma combina três peças. Siga o choque ponderado, a variância anterior e a constante. O fio tracejado mostra o estado que volta ao próximo período.",
        "Compare a previsão imediata com a do 35º pregão. A linha volta em direção à volatilidade de longo prazo de 1%."
      ],
      nodes: [
        node("e", 130, 107, 0, "Choque de retorno", "magnitude |εₜ|", "T", "entrada", 180),
        node("prior", 130, 226, 1, "Variância anterior", "σ²ₜ = 1 na origem", null, "entrada", 180),
        node("omega", 130, 344, 1, "Constante", "ω = 0,05", null, "entrada", 180),
        node("weighted", 417, 108, 1, "Impacto do choque", "0,12 × εₜ²", "impact"),
        node("memory", 417, 226, 1, "Memória da variância", "0,83 × σ²ₜ", "memory"),
        op("sum", 590, 226, 1, "Σ"),
        node("state", 792, 164, 1, "Variância atualizada", "σ²ₜ₊₁ = ω + αεₜ² + βσ²ₜ", "state", "processo", 233),
        node("future", 792, 331, 2, "Projeção multipasso", "σ² tende a 1 · α + β = 0,95", "future", "saida", 233)
      ],
      wires: [
        wire("e", "weighted", 1), wire("prior", "memory", 1),
        wire("weighted", "sum", 1, { lane: 552 }), wire("memory", "sum", 1),
        wire("omega", "sum", 1, { out: "direita", into: "baixo", points: [[590, 344]] }),
        wire("sum", "state", 1),
        wire("state", "future", 2, { out: "baixo", into: "cima" }),
        wire("state", "prior", 1, { out: "cima", into: "esquerda", points: [[792, 60], [18, 60], [18, 226]], feedback: true })
      ],
      labels: [[600, 51, "estado levado ao próximo período", 1], [804, 254, "persistência", 2]]
    },

    surv: {
      name: "Do risco instantâneo à PD acumulada",
      desc: "Taxa de referência vezes razão de riscos dá a taxa do exposto. A integral acumula o risco. A transformação exponencial dá sobrevivência e o complemento dá PD.",
      hints: [
        "Observe a taxa-base constante por mês. Ela descreve o grupo de referência em cada instante.",
        "A razão de riscos multiplica a taxa instantânea do exposto. Ajuste a razão e veja a taxa mudar no diagrama.",
        "Acumule a exposição ao risco durante 12 meses. A exponencial dá a sobrevivência e o que falta para 100% dá a PD."
      ],
      nodes: [
        node("base", 137, 143, 0, "Risco instantâneo base", "h₀ = 0,035 por mês", null, "entrada"),
        node("ratio", 137, 302, 1, "Razão de riscos", "eᵝ", "T", "entrada"),
        op("product", 334, 218, 1, "×"),
        node("hazard", 494, 218, 1, "Taxa do exposto", "h(t | x) = h₀ eᵝˣ", "hazard", "processo", 184),
        node("cumulative", 780, 111, 2, "Risco acumulado", "H(t | x) = ∫ h(s | x) ds", "cumulative", "processo", 216),
        node("probability", 780, 310, 2, "PD em 12 meses", "PD = 1 − exp[−H(t | x)]", "pd", "saida", 216)
      ],
      wires: [
        wire("base", "product", 1), wire("ratio", "product", 1),
        wire("product", "hazard", 1),
        wire("hazard", "cumulative", 2, { lane: 635 }),
        wire("cumulative", "probability", 2, { out: "baixo", into: "cima" })
      ],
      labels: [[789, 212, "sobrevivência S(t) = exp(−H)", 2]]
    },

    causal: {
      name: "Diferenças em diferenças e contrafactual",
      desc: "A variação do controle é aplicada ao tratado antes da política. O efeito estimado compara o tratado observado depois com o contrafactual.",
      hints: [
        "Calcule a mudança no grupo controle primeiro. Ela dá a variação usada como referência para o tratado.",
        "Some essa variação aos 58 pontos que o tratado tinha antes da política. O contrafactual chega a 65 sob tendências paralelas.",
        "Subtraia o contrafactual da observação final do tratado. Mova o resultado observado até coincidir com a linha tracejada."
      ],
      nodes: [
        node("control", 136, 111, 0, "Grupo controle", "50 → 57", null, "entrada"),
        node("before", 136, 224, 1, "Tratado antes", "58 pontos", null, "entrada"),
        node("after", 136, 342, 2, "Tratado depois", "resultado observado", "T", "entrada"),
        node("delta", 409, 111, 0, "Variação do controle", "ΔC = 57 − 50", "delta"),
        op("sum", 410, 224, 1, "+"),
        node("cf", 604, 224, 1, "Contrafactual", "58 + ΔC", "cf", "processo", 178),
        op("dif", 605, 322, 2, "−"),
        node("result", 801, 322, 2, "Efeito estimado", "observado − contrafactual", "did", "saida", 216)
      ],
      wires: [
        wire("control", "delta", 0),
        wire("delta", "sum", 1, { out: "baixo", into: "cima", points: [[409, 173], [410, 173]] }),
        wire("before", "sum", 1), wire("sum", "cf", 1),
        wire("cf", "dif", 2, { out: "baixo", into: "cima", points: [[604, 282], [605, 282]] }),
        wire("after", "dif", 2, { lane: 520 }), wire("dif", "result", 2)
      ],
      labels: [[623, 146, "hipótese de tendências paralelas", 1]]
    },

    evt: {
      name: "Picos acima de um limiar e VaR",
      desc: "Perdas que passam do limiar geram excesso. A cauda Pareto generalizada dá o excesso que deixa 20% entre excedentes. Soma-se o limiar para obter o VaR.",
      hints: [
        "Isole as perdas acima de 2%. A cauda será calibrada com o que sobra depois de subtrair esse limiar.",
        "Ajuste a forma ξ. A escala continua em 0,8 ponto percentual. Observe como o peso da cauda muda.",
        "Encontre o ponto com 20% de excedência condicional e some o excesso ao limiar. No total da carteira, esse ponto deixa apenas 1% das perdas acima dele."
      ],
      nodes: [
        node("loss", 134, 108, 0, "Perdas observadas", "selecionar L > u", null, "entrada"),
        node("threshold", 134, 225, 0, "Limiar de perda", "u = 2% · P(L > u) = 5%", null, "entrada"),
        node("shape", 134, 342, 1, "Forma da cauda", "parâmetro ξ", "T", "entrada"),
        op("excess", 331, 167, 0, "−"),
        node("fit", 498, 201, 1, "Cauda do excesso", "Pareto generalizada", "scale", "processo", 206),
        node("invert", 789, 135, 2, "Inverter a cauda", "P(Z > z | L > u) = 20%", "excess", "processo", 220),
        op("add", 650, 337, 2, "+"),
        node("var", 799, 337, 2, "VaR de 99%", "u + excesso crítico", "var", "saida", 198)
      ],
      wires: [
        wire("loss", "excess", 0), wire("threshold", "excess", 0), wire("excess", "fit", 1),
        wire("shape", "fit", 1, { lane: 369 }),
        wire("fit", "invert", 2),
        wire("invert", "add", 2, { out: "baixo", into: "cima", points: [[789, 254], [650, 254]] }),
        wire("threshold", "add", 2, { out: "direita", into: "baixo", points: [[263, 225], [263, 392], [650, 392]], feedback: true }),
        wire("add", "var", 2)
      ],
      labels: [[302, 125, "gerar Z = L − u", 0], [635, 411, "repor o limiar", 2]]
    },

    sicr: {
      name: "Segunda diferença de uma trajetória de PD",
      desc: "A trajetória fornece três PDs mensais comparáveis. Duas diferenças medem a velocidade e uma nova subtração mede a aceleração.",
      hints: [
        "Desloque o ponto de inflexão e observe o que muda nas PDs dos meses 10, 11 e 12.",
        "Calcule os dois degraus da curva. A PD do mês 11 aparece nos dois caminhos, como chegada de um intervalo e partida do próximo.",
        "Subtraia o primeiro degrau do segundo. O sinal mostra se a PD está ganhando ou perdendo velocidade e pode complementar a análise de deterioração."
      ],
      nodes: [
        node("curve", 117, 216, 0, "Curva de PD", "inflexão no mês k", "T", "entrada", 174),
        node("m10", 381, 111, 0, "Mês 10", "PD₁₀", "p10", "processo", 154),
        node("m11", 381, 222, 0, "Mês 11", "PD₁₁", "p11", "processo", 154),
        node("m12", 381, 335, 0, "Mês 12", "PD₁₂", "p12", "processo", 154),
        node("d1", 590, 147, 1, "Primeiro degrau", "PD₁₁ − PD₁₀", "d1", "processo", 170),
        node("d2", 590, 301, 1, "Segundo degrau", "PD₁₂ − PD₁₁", "d2", "processo", 170),
        op("diff", 733, 222, 2, "−"),
        node("accel", 840, 222, 2, "Aceleração", "Δp₁₂ − Δp₁₁", "accel", "saida", 150)
      ],
      wires: [
        wire("curve", "m10", 0, { lane: 248 }), wire("curve", "m11", 0), wire("curve", "m12", 0, { lane: 248 }),
        wire("m10", "d1", 1), wire("m11", "d1", 1),
        wire("m11", "d2", 1), wire("m12", "d2", 1),
        wire("d1", "diff", 2, { lane: 688 }), wire("d2", "diff", 2, { lane: 698 }),
        wire("diff", "accel", 2)
      ]
    }
  };

  window.JornadaPranchas = models;
})();
