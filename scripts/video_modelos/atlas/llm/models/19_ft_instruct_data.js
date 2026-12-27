/* Datasets de instrução e dados sintéticos (LLM Engineer's Handbook; Wang et al., 2022 Self-Instruct; Zhou et al., 2023 LIMA).
   Exemplo ilustrativo (funil da página do atlas): 12.000 chunks × 3 instruções = 36.000 pares; filtros de formato (31.500),
   dedupe (27.400) e LLM-judge ≥ 4 (19.800); mistura de fontes 45/35/20; split 90/10 (17.820 / 1.980). */
(function(){
/* partículas ainda não animadas ficam em (0,0) e puxariam o enquadramento da câmera: começam no início do traço */
const pinPts = (k, svg) => svg.querySelectorAll('.ed').forEach(g => { const p = g.querySelector('path.ln'); if (!p) return; g.querySelectorAll('.pt:not([cx])').forEach(c => { const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); }); });
const nf = (v,d=2) => v.toFixed(d).replace('.',',');
const fi = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const fx = v => fi(v).replace(/\./g, '\\,');
/* fonte única dos números */
const NCH = 12000, M = 3, FUN = [NCH*M, 31500, 27400, 19800];       /* gerado, formato, dedupe, judge */
const FNAME = ['pares gerados','após filtro de formato','após dedupe','após LLM-judge ≥ 4'];
const FNOTE = ['12.000 chunks × 3 instruções','−4.500: JSON inválido ou tamanho fora de 20–400','−4.100: quase-duplicatas de instrução','−7.600: juiz LLM dá nota < 4 (escala 1–5)'];
const NJ = FUN[3], TR = .9, NTR = NJ*TR, NTE = NJ - NTR, RET = NJ/FUN[0];
const SRC = [['artigos',.45],['posts',.35],['código',.20]];
const LIMA = 1000, ALPACA = 52000;
const toks = ws => ws.map((w,i) => [w, ws[i+1]]).slice(0,-1);
const dist2 = ws => { const b = toks(ws).map(p => p.join(' ')); return {tot:b.length, uni:new Set(b).size}; };
const W1 = ['o','QLoRA','congela','o','modelo','base'], W2 = ['o','modelo','o','modelo','o','modelo'];
const D1 = dist2(W1), D2 = dist2(W2);                              /* 5/5 e 2/5 */
DL.model({
  id:'instruct_data', name:'Datasets de instrução', full:'Datasets de instrução e dados sintéticos: do documento ao par (instrução, resposta)',
  year:2022, authors:'Yizhong Wang et al.', venue:'Self-Instruct (ACL 2023, arXiv 2022); LIMA (NeurIPS 2023)',
  fam:'ft', tipo:'arq', apps:['nlp'],
  summary:'SFT precisa de pares (instrução, resposta). Um LLM professor gera 36 mil a partir dos seus documentos; filtros, mistura de fontes e checagem de diversidade deixam 19,8 mil de qualidade.',
  diaTitle:'professor, funil de filtros, mistura de fontes, diversidade, split e LIMA',
  vb:'0 0 960 560',
  legend:['box','ten','edge'],
  diagram: D => {
    /* B · funil */
    let fB = '';
    FUN.forEach((n,i) => {
      const y0 = 60 + i*54;
      fB += D.txt(380, y0+12, FNAME[i], {c:'tmb', a:'start', s:1, n:1, hot:[1]});
      fB += D.txt(678, y0+12, fi(n), {c:'tmb', a:'end', s:1, n:1, hot:[1]});
      fB += `<rect class="grx" x="380" y="${y0+18}" width="${(n/FUN[0]*298).toFixed(1)}" height="14" rx="2" fill="var(--bc)" fill-opacity="${i===3?.9:.4}" ${D.dat({s:1,n:1,hot:[1]})}/>`;
      fB += D.txt(380, y0+46, FNOTE[i], {c:'t2', a:'start', s:1, n:1, hot:[1]});
    });
    /* C · mistura */
    let fC = '';
    SRC.forEach((s,i) => {
      const y0 = 70 + i*46;
      fC += D.txt(730, y0+12, s[0]+' · w = '+nf(s[1]), {c:'tmb', a:'start', s:2, n:2, hot:[2]});
      fC += D.txt(930, y0+12, fi(s[1]*NJ), {c:'tmb', a:'end', s:2, n:2, hot:[2]});
      fC += `<rect class="grx" x="730" y="${y0+20}" width="${(s[1]*400).toFixed(1)}" height="14" rx="2" fill="var(--bc)" fill-opacity="${.9-i*.25}" ${D.dat({s:2,n:2,hot:[2]})}/>`;
    });
    /* E · split */
    const wtr = TR*298;
    /* F · comparação de tamanhos */
    const sc = v => (v/ALPACA*190).toFixed(1);
    return `
    <!-- 0 · professor -->
    ${D.plate({x:14,y:34,w:330,h:250,label:'LLM PROFESSOR · GERAÇÃO',s:0,n:0,hot:[0]})}
    ${D.box({x:28,y:60,w:140,h:44,t:'chunk i',sub:'~600 tok · autor',s:0,n:0,fs:13})}
    ${D.edge([[168,82],[196,82]],{s:0,n:0})}
    ${D.box({x:196,y:60,w:134,h:44,t:'LLM professor',sub:'T = 0,9 · JSON',s:0,n:0,badge:false,fs:13})}
    ${D.edge([[263,104],[263,126]],{s:0,n:0})}
    ${D.box({x:28,y:126,w:302,h:40,t:'Q: O que o QLoRA congela?',sub:'A: o modelo base, quantizado em 4 bits',s:0,n:0,badge:false,fs:12.5})}
    ${D.box({x:28,y:172,w:302,h:40,t:'Q: Por que usar o NF4?',sub:'A: pesos ≈ normais, menor erro de quantização',s:0,n:0,badge:false,fs:12.5})}
    ${D.box({x:28,y:218,w:302,h:40,t:'Q: Quanta GPU é preciso?',sub:'A: 24 GB bastam para modelos de 7 a 8B',s:0,n:0,badge:false,fs:12.5})}
    ${D.txt(179,276,fi(NCH)+' chunks × '+M+' pares = '+fi(FUN[0]),{c:'tmb',s:0,n:0,hot:[0]})}

    <!-- 1 · filtros -->
    ${D.edge([[344,160],[364,160]],{s:1,n:1})}
    ${D.plate({x:364,y:34,w:330,h:250,label:'FILTROS · FUNIL',s:1,n:1,hot:[1]})}
    ${fB}

    <!-- 2 · mistura de fontes -->
    ${D.edge([[694,160],[714,160]],{s:2,n:2})}
    ${D.plate({x:714,y:34,w:232,h:250,label:'MISTURA DE FONTES',s:2,n:2,hot:[2]})}
    ${fC}
    <line x1="730" y1="212" x2="930" y2="212" stroke="var(--bc)" stroke-width="1.2" ${D.dat({s:2,n:2,hot:[2]})}/>
    ${D.txt(730,232,'Σ w = 1 · |D| = '+fi(NJ),{c:'tmb',a:'start',s:2,n:2,hot:[2]})}
    ${D.txt(830,256,'D = ⋃ amostra(D_c, w_c · |D|)',{c:'t2',s:2,n:2,hot:[2]})}
    ${D.txt(830,274,'cotas por fonte contra o viés de uma só',{c:'t2',s:2,n:2,hot:[2]})}

    <!-- 3 · diversidade -->
    ${D.plate({x:14,y:310,w:330,h:236,label:'DIVERSIDADE · distinct-2',s:3,n:3,hot:[3]})}
    ${D.txt(34,352,'diverso',{c:'tm',a:'start',s:3,n:3,hot:[3]})}
    ${D.tokens({x:34,y:358,words:W1,w:46,h:22,gap:4,s:3,n:3})}
    ${D.txt(34,402,'bigramas '+D1.tot+' · únicos '+D1.uni+' → distinct-2 = '+nf(D1.uni/D1.tot),{c:'tmb',a:'start',s:3,n:3,hot:[3]})}
    ${D.txt(34,432,'homogêneo',{c:'tm',a:'start',s:3,n:3,hot:[3]})}
    ${D.tokens({x:34,y:438,words:W2,w:46,h:22,gap:4,s:3,n:3,mask:[1,3,5]})}
    ${D.txt(34,482,'bigramas '+D2.tot+' · únicos '+D2.uni+' → distinct-2 = '+nf(D2.uni/D2.tot),{c:'tmb',a:'start',s:3,n:3,hot:[3]})}
    ${D.txt(34,508,'baixo = o professor repete a si mesmo',{c:'t2',a:'start',s:3,n:3,hot:[3]})}
    ${D.txt(34,528,'model collapse: remédio é T alta e prompts variados',{c:'t2',a:'start',s:3,n:3,hot:[3]})}

    <!-- 4 · split e publicação -->
    ${D.edge([[344,428],[364,428]],{s:4,n:4})}
    ${D.plate({x:364,y:310,w:330,h:236,label:'SPLIT E PUBLICAÇÃO',s:4,n:4,hot:[4]})}
    <rect class="grx" x="380" y="344" width="${wtr.toFixed(1)}" height="30" rx="3" fill="var(--bc)" fill-opacity=".85" ${D.dat({s:4,n:4,hot:[4]})}/>
    <rect class="grx" x="${(380+wtr).toFixed(1)}" y="344" width="${(298-wtr).toFixed(1)}" height="30" rx="3" fill="var(--bc)" fill-opacity=".3" ${D.dat({s:4,n:4,hot:[4]})}/>
    ${D.txt(380,396,'treino '+fi(NTR)+' ('+Math.round(TR*100)+'%)',{c:'tmb',a:'start',s:4,n:4,hot:[4]})}
    ${D.txt(678,396,'teste '+fi(NTE),{c:'tmb',a:'end',s:4,n:4,hot:[4]})}
    ${D.txt(529,418,'train_test_split(test_size = 0,1, seed = 42)',{c:'t2',s:4,n:4,hot:[4]})}
    ${D.edge([[529,426],[529,442]],{s:4,n:4})}
    ${D.box({x:380,y:442,w:298,h:44,t:'push_to_hub',sub:'user/llm-twin-instruct · versionado',c:'dark',s:4,n:4,badge:false,fs:13})}
    ${D.txt(529,508,'dedupe antes do split: sem vazamento teste → treino',{c:'t2',s:4,n:4,hot:[4]})}
    ${D.txt(529,528,'amostra de 20 pares lida à mão antes de treinar',{c:'t2',s:4,n:4,hot:[4]})}

    <!-- 5 · qualidade > volume -->
    ${D.edge([[694,428],[714,428]],{s:5,n:5,flow:false})}
    ${D.plate({x:714,y:310,w:232,h:236,label:'QUALIDADE > VOLUME',s:5,n:5,hot:[5]})}
    ${D.txt(730,356,'LIMA · curados',{c:'tmb',a:'start',s:5,n:5,hot:[5]})}${D.txt(930,356,fi(LIMA),{c:'tmb',a:'end',s:5,n:5,hot:[5]})}
    <rect class="grx" x="730" y="364" width="${Math.max(3,sc(LIMA))}" height="14" rx="2" fill="var(--bc)" fill-opacity=".9" ${D.dat({s:5,n:5,hot:[5]})}/>
    ${D.txt(730,406,'este dataset',{c:'tmb',a:'start',s:5,n:5,hot:[5]})}${D.txt(930,406,fi(NJ),{c:'tmb',a:'end',s:5,n:5,hot:[5]})}
    <rect class="grx" x="730" y="414" width="${sc(NJ)}" height="14" rx="2" fill="var(--bc)" fill-opacity=".6" ${D.dat({s:5,n:5,hot:[5]})}/>
    ${D.txt(730,456,'Alpaca · sintético',{c:'tmb',a:'start',s:5,n:5,hot:[5]})}${D.txt(930,456,fi(ALPACA),{c:'tmb',a:'end',s:5,n:5,hot:[5]})}
    <rect class="grx" x="730" y="464" width="${sc(ALPACA)}" height="14" rx="2" fill="var(--bc)" fill-opacity=".3" ${D.dat({s:5,n:5,hot:[5]})}/>
    ${D.txt(830,506,'1.000 exemplos curados rivalizam',{c:'t2',s:5,n:5,hot:[5]})}
    ${D.txt(830,524,'com dezenas de milhares medianos',{c:'t2',s:5,n:5,hot:[5]})}
    `;
  },
  onStep: pinPts,
  steps:[
    {t:'Professor gera pares', d:'$12\\,000\\times3$', cap:'Cada chunk limpo vai a um LLM professor, que gera instruções que aquele texto responde, com a resposta no estilo do autor (distillation). 12.000 chunks × 3 pares = <b>36.000 pares</b>.',
      ex:`${fx(NCH)}\\times${M}=${fx(FUN[0])}\\ \\text{pares}`},
    {t:'Funil de filtros', d:'$r=n_{\\text{juiz}}/n_0$', cap:'Gerar muito e filtrar com rigor: formato e tamanho (31.500), dedupe (27.400) e nota do LLM-judge ≥ 4 (19.800). Sobram 55% dos pares gerados, e a última etapa define a qualidade.',
      ex:`${fx(NJ)}/${fx(FUN[0])}=${nf(RET)}`},
    {t:'Mistura de fontes', d:'$\\bigcup_c\\mathrm{sample}(D_c)$', cap:'O dataset final amostra cada fonte com uma cota w: 45% artigos, 35% posts e 20% código. Sobre 19.800 pares, são 8.910, 6.930 e 3.960, e as cotas somam 1.',
      ex:`0{,}45\\cdot${fx(NJ)}=${fx(.45*NJ)}`},
    {t:'Diversidade', d:'$\\text{distinct-}n$', cap:'O distinct-n mede homogeneidade: n-gramas únicos sobre n-gramas totais. A frase variada tem distinct-2 = 1,00; a repetitiva, só 0,40, sinal de <b>model collapse</b> no dataset.',
      ex:`\\text{distinct-2}=${D2.uni}/${D2.tot}=${nf(D2.uni/D2.tot)}`},
    {t:'Split e publicação', d:'$|D_{\\text{tr}}|=0{,}9\\,|D|$', cap:'Com seed 42, 90% vai para treino (17.820) e 10% para teste (1.980). O dedupe vem antes do split, para o teste não vazar para o treino, e o dataset é publicado como artefato versionado.',
      ex:`0{,}9\\cdot${fx(NJ)}=${fx(NTR)}`},
    {t:'Qualidade > volume', d:'$n_{\\text{LIMA}}/n_{\\text{Alpaca}}$', cap:'O LIMA mostrou que cerca de 1.000 exemplos curados rivalizam com dezenas de milhares medianos (Alpaca tem 52 mil). Qualidade e diversidade pesam mais que volume.',
      ex:`${fx(LIMA)}/${fx(ALPACA)}\\approx${nf(LIMA/ALPACA,3)}`, ms:5200}
  ],
  fm:[
    {n:0, tex:'n_0=m\\cdot|\\text{chunks}|=3\\cdot12\\,000', lbl:'pares gerados: m instruções por chunk'},
    {n:1, tex:'r=\\dfrac{n_{\\text{juiz}}}{n_0}=\\dfrac{19\\,800}{36\\,000}', lbl:'retenção do funil de filtros'},
    {n:2, tex:'\\mathcal D=\\bigcup_c\\mathrm{sample}\\big(\\mathcal D_c,\\ w_c|\\mathcal D|\\big)', lbl:'mistura de fontes (fórmula do atlas)'},
    {n:2, tex:'\\textstyle\\sum_c w_c=1', lbl:'as cotas somam 1'},
    {n:3, tex:'\\text{distinct-}n=\\dfrac{|\\{\\text{n-gramas únicos}\\}|}{|\\{\\text{n-gramas}\\}|}', lbl:'diversidade lexical (fórmula do atlas)'},
    {n:4, tex:'|\\mathcal D_{\\text{treino}}|=0{,}9\\,|\\mathcal D|', lbl:'split 90/10 com seed fixa'},
    {n:5, tex:'\\dfrac{n_{\\text{LIMA}}}{n_{\\text{Alpaca}}}=\\dfrac{1\\,000}{52\\,000}', lbl:'curados contra sintéticos em volume'}
  ],
  charts:[
    {name:'Funil de geração e filtragem', prov:'sim', note:'Funil do exemplo (números ilustrativos da página do atlas, com aritmética exata): 36.000 pares viram 19.800 após os três filtros, e 17.820 vão ao treino. O LLM-judge corta mais.',
      fn: api => DL.C.bars({cats:['trechos de documentos','pares gerados','após filtro de formato','após dedupe','após LLM-judge ≥ 4','split treino (90%)'], series:[{name:'exemplos', vals:[NCH,FUN[0],FUN[1],FUN[2],FUN[3],NTR]}], dec:0, xl:'quantidade', catHead:'Etapa', hl:[4]})(api)},
    {name:'Retenção por etapa', prov:'calc', note:'Fração dos 36.000 pares gerados que sobrevive a cada filtro: 87,5% no formato, 76,1% após o dedupe e 55,0% após o juiz. A qualidade custa quase metade do volume.',
      fn: api => DL.C.bars({cats:['formato','dedupe','LLM-judge ≥ 4'], series:[{name:'retenção sobre o gerado (%)', vals:[FUN[1]/FUN[0]*100, FUN[2]/FUN[0]*100, FUN[3]/FUN[0]*100]}], dec:1, unit:'%', xl:'% dos pares gerados que permanecem', catHead:'Após o filtro', hl:[2]})(api)}
  ],
  cards:{
    oque:'Pipeline que transforma <b>documentos</b> em pares (instrução, resposta) com um LLM professor, e depois filtra, mistura, mede a diversidade e divide em treino e teste.',
    intuicao:'Uma banca elaborando prova a partir do livro-texto: gera questões demais, descarta as mal formuladas e repetidas e fica só com as melhores.',
    quando:'Quando não há dados de instrução prontos, mas há documentos próprios: LLM Twin, assistentes de domínio, adaptação de estilo.',
    limite:'Herda vieses e erros do professor; dados homogêneos levam a model collapse; os termos de uso do professor podem restringir treino; vazamento teste → treino.',
    custo:'Chamadas ao professor (aqui 12.000, uma por chunk) e ao juiz (uma por par, 27.400); o gargalo é a revisão humana por amostragem.'
  },
  refs:[
    {k:'paper', t:'Wang, Y. et al. (2023). Self-Instruct: Aligning Language Models with Self-Generated Instructions. ACL 2023. arXiv:2212.10560.', u:'https://arxiv.org/abs/2212.10560'},
    {k:'paper', t:'Zhou, C. et al. (2023). LIMA: Less Is More for Alignment. NeurIPS 2023. arXiv:2305.11206.', u:'https://arxiv.org/abs/2305.11206'},
    {k:'read', t:'Taori, R. et al. (2023). Stanford Alpaca: An Instruction-following LLaMA Model.', u:'https://crfm.stanford.edu/2023/03/13/alpaca.html'},
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'}
  ],
  books:[]
});
})();
