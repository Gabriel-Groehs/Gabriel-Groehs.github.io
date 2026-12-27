/* Feature Store — offline (versionado, ZenML) × online (Qdrant), point-in-time join e PSI.
   Exemplo: 3 observações da feature (t = 2, 5, 8), rótulo em t = 6; PSI com 6 faixas (referência e × produção a). */
(function(){
const rv = (i,j,s)=>.15+.75*(((i*7+j*13+s*5)%11)/10);
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);
const pc = (v,d=2)=>v.toFixed(d).replace('.',',');
/* PSI do exemplo: referência e (treino) × produção a, 6 faixas */
const EB = [.05,.15,.30,.30,.15,.05], AB = [.03,.09,.23,.31,.22,.12];
const CT = EB.map((e,i)=>(AB[i]-e)*Math.log(AB[i]/e));
const PSI0 = CT.reduce((a,b)=>a+b,0);   // 0,148
/* PSI para deslocamento de média Δμ entre duas normais unitárias, faixas de 0,5 em [-6, 8] */
const erf = x => { const s = x<0?-1:1; x = Math.abs(x); const t = 1/(1+.3275911*x);
  return s*(1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-x*x)); };
const cdf = (x,m)=>.5*(1+erf((x-m)/Math.SQRT2));
const psiShift = d => { let s = 0; for (let b=-6; b<8; b+=.5){ const e = Math.max(1e-9,cdf(b+.5,0)-cdf(b,0)), a = Math.max(1e-9,cdf(b+.5,d)-cdf(b,d)); s += (a-e)*Math.log(a/e); } return s; };

DL.model({
  id:'feature_store', name:'Feature Store', full:'Offline versionado, online de baixa latência, point-in-time e PSI',
  authors:'Iusztin & Labonne (LLM Engineer\'s Handbook); Sculley et al. (2015)', venue:'LLM Engineer\'s Handbook, Packt, 2024',
  fam:'dados', tipo:'sup', apps:['nlp','gen'],
  summary:'Um feature store alimenta treino e inferência pela mesma transformação. O join point-in-time evita vazar o futuro, e o PSI avisa quando a produção se afasta do treino.',
  diaTitle:'duas faces, join no tempo e monitor de drift',
  vb:'0 0 960 580',
  legend:['box','ten','edge'],
  diagram: D => {
    const E = edgeOf(D);
    const X = t => 526+36*t;
    const obs = [[2,.42],[5,.58],[8,.91]];
    const bars12 = [], cols = [];
    EB.forEach((e,i)=>{ bars12.push(e, AB[i]); });
    return `
    <!-- 0: duas faces -->
    ${D.plate({x:16,y:30,w:440,h:260,label:'DUAS FACES · UMA TRANSFORMAÇÃO',s:0,n:0,hot:[0]})}
    ${D.box({x:30,y:96,w:90,h:56,t:'Warehouse',sub:'MongoDB · docs',fs:13,s:0,n:0,c:'soft'})}
    ${E([[120,124],[142,124]],{s:0,n:0})}
    ${D.box({x:142,y:84,w:120,h:80,t:'transform()',sub:'mesmo código',fs:14,s:0,n:0,badge:false})}
    ${E([[262,104],[288,104]],{s:0,n:0})}
    ${E([[262,144],[274,144],[274,190],[288,190]],{s:0,n:0})}
    ${D.box({x:288,y:74,w:158,h:60,t:'Offline store',sub:'ZenML · versionado',fs:13,s:0,n:0,badge:false})}
    ${D.box({x:288,y:160,w:158,h:60,t:'Online store',sub:'Qdrant · baixa latência',fs:13,s:0,n:0,badge:false,c:'dark'})}
    ${D.txt(236,248,'treino: histórico · inferência: último valor',{c:'t2',s:0,n:0,hot:[0]})}
    ${D.txt(236,268,'mesma transformação, sem training-serving skew',{c:'t2',s:0,n:0,hot:[0]})}
    <!-- 1: offline versionado -->
    ${D.plate({x:16,y:310,w:440,h:250,label:'OFFLINE STORE · SNAPSHOTS',s:1,n:1,hot:[1]})}
    ${['v1','v2','v3'].map((v,i)=>D.box({x:30+i*136,y:338,w:124,h:50,t:'snapshot '+v,sub:['12 mil','18 mil','24 mil'][i]+' linhas',fs:12.5,s:1,n:1,badge:i===0,c:i===2?'dark':''})).join('')}
    ${E([[154,363],[166,363]],{s:1,n:1,flow:false})}${E([[290,363],[302,363]],{s:1,n:1,flow:false})}
    ${D.bars({x:50,y:412,w:170,h:62,vals:[12,18,24],max:24,gap:10,labels:['v1','v2','v3'],vlabels:['12k','18k','24k'],s:1,n:1})}
    ${D.grid({x:292,y:412,rows:4,cols:6,cell:16,gap:2,s:1,n:1,vals:(i,j)=>rv(i,j,2),badge:false})}
    ${D.txt(145,508,'linhas por versão',{c:'t2',s:1,n:1,hot:[1]})}
    ${D.txt(349,508,'entidade × feature',{c:'t2',s:1,n:1,hot:[1]})}
    ${D.txt(236,534,'versão = hash do conteúdo · dataset de instruções',{c:'t2',s:1,n:1,hot:[1]})}
    ${D.txt(236,551,'é um artefato ZenML reproduzível',{c:'t2',s:1,n:1,hot:[1]})}
    <!-- 2: point-in-time join -->
    ${D.plate({x:496,y:30,w:432,h:260,label:'POINT-IN-TIME JOIN',s:2,n:2,hot:[2]})}
    <rect x="520" y="100" width="222" height="96" rx="4" fill="var(--bc)" fill-opacity=".09" ${D.dat({s:2,n:2,hot:[]})}/>
    <line x1="742" y1="96" x2="742" y2="200" stroke="var(--bc)" stroke-width="1.6" stroke-dasharray="5 4" ${D.dat({s:2,n:2})}/>
    ${D.txt(631,88,'janela permitida: t ≤ t_y',{c:'t2',s:2,n:2,hot:[2]})}
    ${D.txt(838,88,'futuro: vazamento',{c:'t2',s:2,n:2,hot:[2]})}
    ${obs.map(([t,v])=>D.box({x:X(t)-25,y:110,w:50,h:34,t:pc(v),fs:12.5,s:2,n:2,badge:false,c:t===5?'dark':(t===8?'ghost':'soft'),hot:t===8?[2]:[2]})
        + E([[X(t),144],[X(t),194]],{s:2,n:2,flow:false})
        + D.txt(X(t),222,'t = '+t,{c:'t2',s:2,n:2,hot:[2]})).join('')}
    ${E([[522,200],[912,200]],{s:2,n:2,flow:false})}
    ${D.op({x:742,y:200,t:'y',c:'gold',s:2,n:2})}
    ${D.txt(742,246,'rótulo em t_y = 6',{c:'tmb',s:2,n:2,hot:[2]})}
    ${D.txt(706,270,'X = 0,58 (última com t ≤ 6)',{c:'tmb',s:2,n:2,hot:[2]})}
    <!-- 3: online store -->
    ${D.plate({x:496,y:310,w:206,h:250,label:'ONLINE STORE',s:3,n:3,hot:[3]})}
    ${D.box({x:510,y:338,w:178,h:34,t:'GET user:1042',fs:12.5,s:3,n:3})}
    ${E([[599,372],[599,394]],{s:3,n:3})}
    ${D.grid({x:546,y:398,rows:4,cols:6,cell:16,gap:2,s:3,n:3,vals:(i,j)=>rv(i,j,5),badge:false})}
    ${D.txt(599,490,'último valor por chave',{c:'t2',s:3,n:3,hot:[3]})}
    ${D.txt(599,508,'latência p50 · p99 (ilustrativa)',{c:'t2',s:3,n:3,hot:[3],size:10.5})}
    ${D.bars({x:559,y:522,w:80,h:20,vals:[3,8],max:8,gap:6,labels:['p50','p99'],vlabels:['3 ms','8 ms'],s:3,n:3})}
    <!-- 4: PSI -->
    ${D.plate({x:714,y:310,w:214,h:250,label:'PSI · DRIFT',s:4,n:4,hot:[4]})}
    ${D.bars({x:730,y:336,w:184,h:72,vals:bars12,max:.32,gap:2,cols:(i)=>i%2?'var(--bc)':'color-mix(in srgb,var(--bc) 32%,#fff)',op:.95,s:4,n:4})}
    ${D.txt(822,426,'claro: treino · escuro: produção',{c:'t2',s:4,n:4,hot:[4],size:10.5})}
    ${D.bars({x:730,y:448,w:184,h:34,vals:CT,max:.07,gap:8,labels:['1','2','3','4','5','6'],vlabels:CT.map(v=>pc(v)),s:4,n:4})}
    ${D.txt(822,512,'PSI = Σ contribuições = '+pc(PSI0,3),{c:'tmb',s:4,n:4,hot:[4]})}
    ${D.txt(822,532,'zona de atenção: 0,10 a 0,25',{c:'t2',s:4,n:4,hot:[4]})}
    `;
  },
  steps:[
    {t:'Duas faces', d:'offline × online', cap:'Um feature store tem um <b>offline store</b>, histórico e versionado, para treino, e um <b>online store</b>, de baixa latência, para inferência. As duas são alimentadas pela mesma transformação. No LLM Twin, o Qdrant é o online e os artefatos ZenML são o offline.',
      sym:[['T','transformação única'],['F=T(D)','features nas duas faces']]},
    {t:'Offline versionado', d:'snapshots por hash', cap:'O offline store guarda snapshots imutáveis, identificados pelo hash do conteúdo, e cresce a cada execução. O dataset de instruções do fine-tuning é um artefato ZenML versionado, reproduzível.',
      ex:'12\\text{k}\\to18\\text{k}\\to24\\text{k linhas}'},
    {t:'Point-in-time', d:'$t\\le t^{\\text{label}}$', cap:'Ao montar o treino, cada exemplo só enxerga features com timestamp <b>anterior ao do rótulo</b>. Aqui o rótulo é de t = 6: vale a feature de t = 5 (0,58), e a de t = 8 vazaria o futuro.',
      ex:'t_y=6:\\;f(5)=0{,}58\\ \\text{sim},\\;f(8)\\ \\text{não}'},
    {t:'Online store', d:'último valor por chave', cap:'Na inferência, o online store devolve o <b>último valor</b> de cada chave em poucos milissegundos, sem varrer o histórico. Para o RAG, são os chunks e embeddings no Qdrant.',
      ex:'p50\\approx3\\,\\text{ms},\\;p99\\approx8\\,\\text{ms}'},
    {t:'Monitorar o PSI', d:'$\\sum(a-e)\\ln(a/e)$', cap:'O <b>PSI</b> compara a distribuição de uma feature em produção (a) com a do treino (e), faixa a faixa. Aqui dá 0,148: zona de atenção, entre 0,10 e 0,25, e acima de 0,25 é drift relevante.',
      ex:'\\text{PSI}=0{,}148\\in[0{,}10;\\,0{,}25]'}
  ],
  fm:[
    {n:0, tex:'F=T(D)\\;\\to\\;\\{\\text{off},\\,\\text{on}\\}', lbl:'mesma transformação alimenta as duas faces'},
    {n:1, tex:'v_k=\\operatorname{hash}\\big(F_k\\big)', lbl:'versão do snapshot = hash do conteúdo'},
    {n:2, tex:'X_i=\\{\\,f_j(t)\\;:\\;t\\le t^{\\text{label}}_i\\,\\}', lbl:'point-in-time: nada de futuro no treino'},
    {n:3, tex:'f_{\\text{on}}(k)=f_k(t^{*}),\\quad t^{*}=\\max\\{t\\}', lbl:'online: último valor da chave k'},
    {n:4, tex:'\\mathrm{PSI}=\\sum_{b=1}^{B}(a_b-e_b)\\ln\\frac{a_b}{e_b}', lbl:'Population Stability Index (6 faixas aqui)'}
  ],
  charts:[
    {name:'PSI × deslocamento', prov:'calc', note:'PSI entre duas normais unitárias com média deslocada em Δμ, em faixas de 0,5 (a mesma conta da página). Com Δμ ≈ 0,4 o PSI fica perto de 0,15; passando de ~0,5 já cruza o limiar de 0,25 do drift relevante.',
      fn: api => { const ds = Array.from({length:61},(_,i)=>i*.025);
        return DL.C.lines({xmin:0, xmax:1.5, ymin:0, ymax:2.4, xl:'deslocamento da média Δμ (em desvios)', yl:'PSI', xt:[0,.25,.5,.75,1,1.25,1.5], yt:[0,.5,1,1.5,2], xf:v=>String(v).replace('.',','), yf:v=>String(v).replace('.',','), tf:v=>api.nf(v,2),
          series:[{name:'PSI(Δμ)', pts:ds.map(d=>[d,psiShift(d)]), col:DL.SER[0]},{name:'0,25 drift', pts:[[0,.25],[1.5,.25]], col:'#8a96a3', dash:[5,4], w:1.5},{name:'0,10 atenção', pts:[[0,.1],[1.5,.1]], col:'#8a96a3', dash:[2,4], w:1.5}],
          marks:[{x:.4, label:'Δμ = 0,4'}]})(api); }},
    {name:'PSI por faixa', prov:'calc', note:'Contribuição de cada faixa, (a − e) ln(a/e), para as proporções do diagrama. As caudas, onde a produção ganhou massa (faixas 5 e 6), pesam mais; a soma é 0,148.',
      fn: api => DL.C.bars({cats:['1','2','3','4','5','6'], series:[{name:'contribuição ao PSI', vals:CT}], dec:3, unit:'', xl:'contribuição ao PSI por faixa', catHead:'Faixa', ref:{v:PSI0/6, label:'média 0,025'}, hl:[5]})(api)}
  ],
  cards:{
    oque:'Camada de dados com duas faces, offline (histórico versionado, para treino) e online (último valor, baixa latência), alimentadas pela mesma transformação.',
    intuicao:'É a caderneta de notas com data: para corrigir a prova de ontem você só pode olhar o que se sabia até ontem, e para decidir agora basta a última anotação.',
    quando:'Sempre que treino e inferência compartilham features; no LLM Twin, Qdrant como online e artefatos ZenML como offline.',
    limite:'Feature sem dono e sem SLA de freshness vira dívida técnica; o PSI depende da escolha das faixas.',
    custo:'Armazenar snapshots versionados e manter o online store quente; o join point-in-time é mais caro que um join comum.'
  },
  refs:[
    {k:'paper', t:'Sculley, D. et al. (2015). Hidden Technical Debt in Machine Learning Systems. NeurIPS 28.', u:'https://papers.nips.cc/paper/5656-hidden-technical-debt-in-machine-learning-systems'},
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'},
    {k:'soft', t:'Feast. Point-in-time joins.', u:'https://docs.feast.dev/getting-started/concepts/point-in-time-joins'},
    {k:'soft', t:'Evidently AI. Data drift.', u:'https://docs.evidentlyai.com/'}
  ],
  books:[]
});
})();
