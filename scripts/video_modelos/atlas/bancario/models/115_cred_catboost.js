/* CatBoost — Prokhorenkova et al. (2018). Diagrama: permutação σ de clientes com a categoria "profissão",
   estatística-alvo ordenada (prior p = 0,05, a = 1) contra a gulosa (vazamento do próprio y), boosting ordenado
   com modelos por prefixo, árvore simétrica (oblivious) com índice binário de folha, combinações de categorias e PD.
   Gráfico: AUC no treino e no teste de uma categoria sem sinal (CEP) codificada de forma gulosa × ordenada. */
(function(){
const fixPt = (s,p) => s.replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${p[0][0]}" cy="${p[0][1]}"/>`);
const COLX = [34,96,156,238,330,418];
const HD = ['σ','profissão','y','cálculo ordenado','TS ord.','TS gulosa'];
const ROWS = [
  ['1','autônomo','1','(0+0,05)/(0+1)','0,050','0,410'],
  ['2','servidor','0','(0+0,05)/(0+1)','0,050','0,017'],
  ['3','autônomo','0','(1+0,05)/(1+1)','0,525','0,410'],
  ['4','CLT','0','(0+0,05)/(0+1)','0,050','0,025'],
  ['5','autônomo','1','(1+0,05)/(2+1)','0,350','0,410'],
  ['6','servidor','0','(0+0,05)/(1+1)','0,025','0,017'],
  ['7','autônomo','0','(2+0,05)/(3+1)','0,513','0,410'],
  ['8','estudante','1','(0+0,05)/(0+1)','0,050','0,525']];
const LEAF = [.1,.2,.25,.45,.3,.6,.5,.95];

DL.model({
  id:'catboost', name:'CatBoost', full:'Categorical Boosting: boosting ordenado e categorias sem vazamento', year:2017,
  authors:'Liudmila Prokhorenkova, Gleb Gusev, Aleksandr Vorobev, Anna Dorogush & Andrey Gulin', venue:'NeurIPS 2018',
  fam:'cred', tipo:'sup', apps:['tab'],
  summary:'Profissão, produto, canal e região entram direto no modelo: o CatBoost troca cada categoria pela taxa de default observada só nos clientes anteriores de uma permutação, e assim o rótulo não vaza para o atributo.',
  diaTitle:'estatística-alvo ordenada, boosting ordenado e árvore simétrica',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    const E = (p,o) => fixPt(D.edge(p,o||{}),p);
    let tb = '';
    HD.forEach((h,j)=>{ tb += D.txt(COLX[j], 64, h, {c:'tmb', s:0, n:j>=3?(j===5?2:1):0, size:11, hot:j<=2?[0]:(j===5?[2]:[1])}); });
    ROWS.forEach((r,i)=>r.forEach((v,j)=>{
      let hot = [];
      if (j===2 && (i===0||i===2||i===4)) hot = [1];
      if (i===6 && (j===3||j===4)) hot = [1];
      if (i===7 && (j===1||j===2||j===5)) hot = [2];
      tb += D.txt(COLX[j], 90+i*24, v, {c:'tm', s:0, n:hot.includes(2)?2:(hot.length?1:0), size:j===3?11:11.5, hot});
    }));
    /* boosting ordenado: modelos por prefixo */
    let stair = '';
    for (let j=1;j<=7;j++){
      const y = 104+(j-1)*20, w = j*52-8, on = j===4;
      stair += `<rect class="grx" x="520" y="${y}" width="${w}" height="14" rx="3" fill="var(--bc)" fill-opacity="${on?.9:.3}" ${D.dat({s:3,n:3,hot:on?[3]:[],style:`transition-delay:${j*60}ms`})}/>`;
      stair += D.txt(524+w, y+11, `M${'₁₂₃₄₅₆₇'[j-1]}`, {c:on?'tmb':'tm', a:'start', s:3, n:3, hot:on?[3]:[], size:10.5});
    }
    /* árvore simétrica */
    const L1 = [290,402], L2 = [262,318,374,430], LF = Array.from({length:8},(_,k)=>248+k*28);
    let tree = '';
    const onPath = (a,b)=> (a===346&&b===402) || (a===402&&b===374) || (a===374&&b===388);
    L1.forEach(x=>{ tree += E([[346,388],[x,408]],{s:4,n:4,hot:onPath(346,x)?[4]:[],noarrow:true,flow:false,r:0}); });
    L2.forEach((x,i)=>{ const p = L1[i>>1]; tree += E([[p,424],[x,444]],{s:4,n:4,hot:onPath(p,x)?[4]:[],noarrow:true,flow:false,r:0}); });
    LF.forEach((x,k)=>{ const p = L2[k>>1]; tree += E([[p,460],[x,478]],{s:4,n:4,hot:onPath(p,x)?[4]:[],noarrow:true,flow:false,r:0}); });
    tree += D.op({x:346,y:380,r:8,t:'',s:4,n:4});
    L1.forEach(x=>{ tree += D.op({x,y:416,r:8,t:'',s:4,n:4,hot:x===402?[4]:[]}); });
    L2.forEach(x=>{ tree += D.op({x,y:452,r:8,t:'',s:4,n:4,hot:x===374?[4]:[]}); });
    tree += D.grid({x:236,y:478,rows:1,cols:8,cell:24,gap:4,vals:(i,j)=>LEAF[j],s:4,n:4,badge:false});
    LF.forEach((x,k)=>{ tree += D.txt(x,518,k.toString(2).padStart(3,'0'),{c:k===5?'tmb':'tm',s:4,n:4,hot:k===5?[4]:[],size:10.5}); });
    return `
    <!-- ======== PERMUTAÇÃO E TS ======== -->
    ${D.plate({x:16,y:36,w:460,h:290,label:'PERMUTAÇÃO σ · PROFISSÃO · p = 0,05, a = 1',s:0,n:0,hot:[0,1,2]})}
    ${D.box({x:22,y:74,w:150,h:194,t:'',s:0,n:0,c:'soft',rx:5})}
    ${D.box({x:186,y:74,w:168,h:194,t:'',s:1,n:1,c:'soft',rx:5})}
    ${D.box({x:390,y:74,w:58,h:194,t:'',s:2,n:2,c:'soft',rx:5})}
    ${tb}
    ${D.txt(30,292,'ordenada: só quem veio antes na permutação',{c:'t2',a:'start',s:1,n:1,hot:[1],size:11})}
    ${D.txt(30,312,'gulosa: inclui o próprio y; estudante (único, y = 1) → 0,525',{c:'t2',a:'start',s:2,n:2,hot:[2],size:11})}

    <!-- ======== BOOSTING ORDENADO ======== -->
    ${D.plate({x:496,y:36,w:448,h:290,label:'BOOSTING ORDENADO · MODELO POR PREFIXO',s:3,n:3,hot:[3]})}
    ${D.tokens({x:520,y:62,words:['x₁','x₂','x₃','x₄','x₅','x₆','x₇','x₈'],w:44,h:24,gap:8,s:3,n:3,hotf:i=>i===4?[3]:[]})}
    ${D.curve('M724 58 L724 248',{s:3,n:3,hot:[3],c:'dash',w:1.4})}
    ${stair}
    ${E([[750,88],[750,128]],{s:3,n:3})}
    ${D.txt(752,146,'r₅ = y₅ − M₄(x₅)',{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.txt(512,268,'M₄ só viu x₁…x₄: o resíduo de x₅ é honesto',{c:'tm',a:'start',s:3,n:3,hot:[3],size:11})}
    ${D.txt(512,290,'gulosa: o mesmo modelo já viu x₅ → resíduo encolhe',{c:'t2',a:'start',s:3,n:3,size:11})}
    ${D.txt(512,310,'na prática: modelos de apoio em prefixos de tamanho 2ʲ',{c:'t2',a:'start',s:3,n:3,size:11})}

    <!-- ======== ÁRVORE SIMÉTRICA ======== -->
    ${D.plate({x:16,y:346,w:460,h:220,label:'ÁRVORE SIMÉTRICA (OBLIVIOUS) · d = 3',s:4,n:4,hot:[4]})}
    ${D.txt(30,384,'nível 1 · TS(profissão) > 0,30',{c:'t2',a:'start',s:4,n:4,hot:[4],size:11})}
    ${D.txt(30,420,'nível 2 · atraso ≥ 30 d',{c:'t2',a:'start',s:4,n:4,hot:[4],size:11})}
    ${D.txt(30,456,'nível 3 · util. ≥ 80%',{c:'t2',a:'start',s:4,n:4,hot:[4],size:11})}
    ${D.txt(30,494,'8 folhas (cor = PD)',{c:'t2',a:'start',s:4,n:4,size:11})}
    ${tree}
    ${D.txt(30,542,'folha = 4·b₁ + 2·b₂ + b₃: respostas 1, 0, 1 → folha 5',{c:'tmb',a:'start',s:4,n:4,hot:[4],size:11})}

    <!-- ======== COMBINAÇÕES E PD ======== -->
    ${D.plate({x:496,y:346,w:448,h:220,label:'COMBINAÇÕES DE CATEGORIAS · PD',s:5,n:5,hot:[5]})}
    ${D.tokens({x:524,y:378,words:['cartão'],w:78,h:26,s:5,n:5})}
    ${D.op({x:622,y:391,r:11,t:'×',s:5,n:5})}
    ${D.tokens({x:642,y:378,words:['app'],w:56,h:26,s:5,n:5})}
    ${E([[704,391],[748,391]],{s:5,n:5})}
    ${D.tokens({x:752,y:378,words:['cartão · app'],w:112,h:26,s:5,n:5})}
    ${D.txt(808,424,'TS ordenada = 0,118',{c:'tmb',s:5,n:5,hot:[5],size:11.5})}
    ${D.box({x:520,y:446,w:136,h:44,t:'F = −2,26',sub:'F₀ + Σ η fₘ(x)',s:5,n:5,fs:13})}
    ${E([[656,468],[688,468]],{s:5,n:5})}
    ${D.op({x:702,y:468,r:14,t:'σ',s:5,n:5,fs:16})}
    ${E([[716,468],[748,468]],{s:5,n:5})}
    ${D.box({x:748,y:446,w:150,h:44,t:'PD 12 m = 9,4%',sub:'σ(−2,26)',s:5,n:5,fs:13,badge:false})}
    ${D.txt(512,524,'cruzamentos gulosos: só com categorias já usadas na árvore',{c:'t2',a:'start',s:5,n:5,size:11})}
    ${D.txt(512,546,'perda logística: PD já na escala de probabilidade',{c:'t2',a:'start',s:5,n:5,size:11})}
    `;
  },
  steps:[
    {t:'Categorias', d:'permutação $\\sigma$', cap:'Profissão, produto, canal e região são categorias: o CatBoost (Categorical Boosting) as converte em números usando a própria taxa de default. Antes, embaralha os clientes numa permutação aleatória σ, uma espécie de tempo artificial.',
      sym:[['\\sigma','permutação aleatória dos clientes'],['p=0{,}05','prior: taxa média da carteira']]},
    {t:'TS ordenada', d:'só os anteriores', cap:'A estatística-alvo (target statistic, TS) de cada cliente usa só quem veio antes na permutação, suavizada pelo prior p. O 7º cliente, autônomo, vê 2 defaults em 3 autônomos anteriores: (2 + 0,05)/(3 + 1) = 0,513.',
      ex:'\\hat x_7=\\frac{2+1\\cdot0{,}05}{3+1}=0{,}513'},
    {t:'Vazamento', d:'TS gulosa', cap:'A TS gulosa usa todos os clientes, inclusive o próprio. O estudante é o único da categoria e deu default: recebe 0,525, a codificação entrega o rótulo e o modelo brilha no treino para falhar na produção.',
      ex:'\\hat x_8^{\\,\\text{gulosa}}=\\frac{1+0{,}05}{1+1}=0{,}525'},
    {t:'Boosting ordenado', d:'$r_i=y_i-M_{\\sigma(i)-1}(x_i)$', cap:'O mesmo vício aparece nos resíduos: se o modelo já viu o cliente, o erro dele parece menor do que será (prediction shift). No boosting ordenado, o resíduo de x₅ vem de M₄, treinado só com x₁ a x₄.',
      ex:'r_5=y_5-M_4(x_5)'},
    {t:'Árvore simétrica', d:'oblivious, $2^d$ folhas', cap:'Cada nível da árvore faz a mesma pergunta em todos os nós, então a folha é só um número binário. O cliente que responde 1, 0, 1 cai na folha 4 + 0 + 1 = 5: a previsão é um índice, sem percorrer galhos.',
      ex:'\\ell=4b_1+2b_2+b_3=4+0+1=5'},
    {t:'Combinações e PD', d:'$\\sigma(F)$', cap:'Categorias também são cruzadas, como cartão × app, e cada combinação ganha a sua TS ordenada. Somadas as árvores, a sigmoide entrega a PD de 12 meses do cliente: σ(−2,26) = 9,4%.',
      ex:'\\sigma(-2{,}26)=\\frac{1}{1+e^{2{,}26}}=9{,}4\\%', ms:5000}
  ],
  fm:[
    {n:0, tex:'\\hat x_i^{\\,k}=\\frac{\\sum_{j\\in\\mathcal D_i}\\mathbb 1[x_j^k=x_i^k]\\,y_j+a\\,p}{\\sum_{j\\in\\mathcal D_i}\\mathbb 1[x_j^k=x_i^k]+a}', lbl:'estatística-alvo da categoria k, suavizada pelo prior p'},
    {n:1, tex:'\\mathcal D_i=\\{\\,j:\\ \\sigma(j)<\\sigma(i)\\,\\}', lbl:'TS ordenada: só clientes anteriores na permutação'},
    {n:2, tex:'\\mathcal D_i=\\{1,\\dots,n\\}\\ni i\\;\\Rightarrow\\;\\hat x_i^{\\,k}\\text{ contém }y_i', lbl:'TS gulosa: o próprio rótulo vaza para o atributo'},
    {n:3, tex:'r_i=y_i-M_{\\sigma(i)-1}(x_i)', lbl:'resíduo calculado por um modelo que não viu o cliente i'},
    {n:4, tex:'\\ell(x)=\\sum_{k=1}^{d}2^{\\,d-k}\\,\\mathbb 1\\big[x_{j_k}>t_k\\big]', lbl:'árvore simétrica: índice binário da folha'},
    {n:5, tex:'\\widehat{PD}=\\sigma\\Big(\\sum_{m=1}^{M}\\eta\\,f_m(x)\\Big)', lbl:'soma das árvores e PD de 12 meses'}
  ],
  charts:[
    {name:'Vazamento da TS', prov:'sim', note:'CEP com 400 níveis e nenhuma relação com o default (carteira sintética, 4 000 clientes no treino e 4 000 no teste). A TS gulosa embute o próprio y e parece preditiva no treino; no teste volta à AUC de 0,5, enquanto a TS ordenada não se engana. Com sinal real (produto), as duas codificações chegam à mesma AUC de teste.',
      fn: api => {
        const r = api.rng(41), n = 4000, NC = 400, PDP = [.02,.04,.06,.09,.14], P0 = .05, A = 1;
        const gen = ()=>Array.from({length:n},()=>{ const cep = Math.floor(r()*NC), pr = Math.floor(r()*5); return {cep, pr, y: r()<PDP[pr] ? 1 : 0}; });
        const tr = gen(), te = gen();
        function auc(s, y){ const idx = s.map((v,i)=>i).sort((a,b)=>s[a]-s[b]); const rk = new Float64Array(s.length); let i = 0;
          while (i<idx.length){ let j = i; while (j+1<idx.length && s[idx[j+1]]===s[idx[i]]) j++; const avg = (i+j)/2+1; for (let k=i;k<=j;k++) rk[idx[k]] = avg; i = j+1; }
          let n1 = 0, sr = 0; y.forEach((v,k)=>{ if (v){ n1++; sr += rk[k]; } }); const n0 = y.length-n1; return (sr - n1*(n1+1)/2)/(n1*n0); }
        function enc(key){
          const S = {}, C = {}; tr.forEach(o=>{ S[o[key]] = (S[o[key]]||0)+o.y; C[o[key]] = (C[o[key]]||0)+1; });
          const greedyTr = tr.map(o=>(S[o[key]]+A*P0)/(C[o[key]]+A));
          const perm = tr.map((_,i)=>i); for (let i=perm.length-1;i>0;i--){ const j = Math.floor(r()*(i+1)); [perm[i],perm[j]] = [perm[j],perm[i]]; }
          const s2 = {}, c2 = {}, ordTr = new Float64Array(n);
          perm.forEach(i=>{ const k = tr[i][key]; ordTr[i] = ((s2[k]||0)+A*P0)/((c2[k]||0)+A); s2[k] = (s2[k]||0)+tr[i].y; c2[k] = (c2[k]||0)+1; });
          const testE = te.map(o=>((S[o[key]]||0)+A*P0)/((C[o[key]]||0)+A));
          const ytr = tr.map(o=>o.y), yte = te.map(o=>o.y), at = auc(testE, yte);
          return {g:[auc(greedyTr, ytr), at], o:[auc(Array.from(ordTr), ytr), at]};
        }
        const c = enc('cep'), p = enc('pr');
        return DL.C.bars({cats:['CEP (ruído) · gulosa','CEP (ruído) · ordenada','produto (sinal) · gulosa','produto (sinal) · ordenada'],
          series:[{name:'treino', vals:[c.g[0], c.o[0], p.g[0], p.o[0]]},{name:'teste', vals:[c.g[1], c.o[1], p.g[1], p.o[1]]}],
          min:0, max:1, dec:2, labelAll:true, hl:[0], xl:'AUC (0,5 = acaso)', catHead:'Codificação', ref:{v:.5, label:'acaso'}, fmt:v=>api.nf(v,2)})(api);
      }}
  ],
  cards:{
    oque:'Gradient boosting de árvores simétricas com tratamento nativo de variáveis categóricas por <b>estatísticas-alvo ordenadas</b> e <b>boosting ordenado</b>, que eliminam o vazamento do rótulo e o desvio de previsão.',
    intuicao:'Codificar a categoria pela taxa de default é ótimo, desde que cada cliente seja avaliado só com informação que existiria antes dele: o CatBoost simula esse “passado” com permutações.',
    quando:'Crédito com muitas categóricas de alta cardinalidade (profissão, CNAE, região, produto, canal, loja parceira) e pouco tempo para engenharia de variáveis; bases pequenas e médias.',
    limite:'Treino mais lento que o LightGBM em bases grandes e só numéricas; a codificação depende da permutação (média de várias). Mesmas exigências de explicação, monotonicidade e calibração.',
    custo:'Árvores simétricas de profundidade d: inferência por índice binário, 2ᵈ folhas, muito rápida; treino com s permutações e modelos de apoio em prefixos 2ʲ.'
  },
  refs:[
    {k:'paper', t:'Prokhorenkova, L.; Gusev, G.; Vorobev, A.; Dorogush, A. V.; Gulin, A. (2018). CatBoost: unbiased boosting with categorical features. Advances in Neural Information Processing Systems 31. arXiv:1706.09516.', u:'https://arxiv.org/abs/1706.09516'},
    {k:'paper', t:'Dorogush, A. V.; Ershov, V.; Gulin, A. (2018). CatBoost: gradient boosting with categorical features support. arXiv:1810.11363.', u:'https://arxiv.org/abs/1810.11363'},
    {k:'paper', t:'Micci-Barreca, D. (2001). A preprocessing scheme for high-cardinality categorical attributes in classification and prediction problems. ACM SIGKDD Explorations, 3(1), 27–32.', u:'https://doi.org/10.1145/507533.507538'},
    {k:'soft', t:'CatBoost — documentação oficial (transformação de categóricas, árvores simétricas, boosting ordenado).', u:'https://catboost.ai/docs/'}
  ],
  books:[['murphy1','Cap. 18 — Trees, Forests, Bagging, and Boosting']]
});
})();
