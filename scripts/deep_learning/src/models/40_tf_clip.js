/* CLIP — Radford et al. (ICML 2021, PMLR 139:8748–8763), "Learning Transferable Visual Models From Natural Language Supervision".
   Números conferidos no artigo: seções 2.3–2.5 (pseudocódigo da Fig. 3, codificadores, treino), 3.1.4 (prompts) e Fig. 13 (robustez). */
(function(){
const nf = (v,d=2) => v.toFixed(d).replace('.',',');
/* miniaturas procedurais (5 × 5) de cada par do lote */
const THUMB = [
  (i,j)=> i>=3 ? .25 : (i===2&&j>=1&&j<=3 ? .9 : .12),                   /* cachorro na praia */
  (i,j)=> ((i-2)**2+(j-2)**2<=4.5) ? ((i+j)%2?.95:.7) : .1,                /* pizza */
  (i,j)=> (i===2 || (j===2&&i>=1&&i<=3)) ? .92 : .08 + i*.08,              /* avião */
  (i,j)=> (i>=2&&i<=3&&j>=1) ? .85 : (i===1&&j===1 ? .85 : .14),            /* gato no sofá */
  (i,j)=> ((i===3&&(j===0||j===4)) || (i===2&&j>=1&&j<=3)) ? .95 : .1       /* bicicleta */
];
const CAP = ['um cachorro correndo na praia','pizza de queijo no forno','avião pousando ao entardecer','gato dormindo no sofá','bicicleta vermelha na rua'];
const SUB = ['₁','₂','₃','₄','₅'];
/* matriz da animação: começa aleatória, termina com a diagonal dominante */
const R0 = [], TG = [];
(function(){ let s = 11; const r = () => (s = (s*16807)%2147483647)/2147483647;
  for (let i=0;i<5;i++){ R0.push([]); TG.push([]); for (let j=0;j<5;j++){ R0[i].push(.25+.35*r()); TG[i].push(i===j ? .86+.08*r() : .06+.14*r()); } } })();
const MX = j => 330+46*j, MY = i => 200+34*i;
function paint(svg, q, labels, live){
  for (let i=0;i<5;i++) for (let j=0;j<5;j++){
    const v = R0[i][j]+(TG[i][j]-R0[i][j])*q, c = svg.querySelector('#cm'+i+j), t = svg.querySelector('#ct'+i+j);
    if (c) c.setAttribute('fill-opacity', (.08+.84*v).toFixed(3));
    if (t){ t.textContent = labels ? 'I'+SUB[i]+'·T'+SUB[j] : nf(v*.9-.05); t.style.fill = v>.55 ? '#fff' : ''; }
  }
  const lt = svg.querySelector('#cL'); if (!lt) return;
  if (!live){ lt.textContent = 'escala fixa 10, lote de 5'; return; }
  /* perda simétrica do mini-lote ilustrativo (escala fixa 10 sobre os cossenos mostrados) */
  let li = 0, lc = 0;
  for (let i=0;i<5;i++){ let a = 0, b = 0; for (let j=0;j<5;j++){ a += Math.exp(10*((R0[i][j]+(TG[i][j]-R0[i][j])*q)*.9-.05)); b += Math.exp(10*((R0[j][i]+(TG[j][i]-R0[j][i])*q)*.9-.05)); }
    const d = 10*((R0[i][i]+(TG[i][i]-R0[i][i])*q)*.9-.05); li += Math.log(a)-d; lc += Math.log(b)-d; }
  lt.textContent = 'ilustração: ℒ = '+nf((li+lc)/10,3);
}

DL.model({
  id:'clip', name:'CLIP', full:'Contrastive Language–Image Pre-training', year:2021,
  authors:'Alec Radford, Jong Wook Kim, Chris Hallacy et al.', venue:'ICML 2021',
  fam:'tf', tipo:'ssl', apps:['mm','vis','nlp'], parent:'vit',
  summary:'Dois codificadores — um de imagem, outro de texto — aprendem um espaço comum com 400 milhões de pares tirados da web: em cada lote, o par certo deve ter cosseno alto e todos os outros, baixo. Depois, classificar vira escrever os nomes das classes em frases e escolher a mais parecida com a imagem, sem nenhum exemplo rotulado.',
  diaTitle:'pares (imagem, texto) → dois codificadores → matriz N × N de cossenos → perda contrastiva simétrica → zero-shot',
  vb:'0 0 960 560',
  legend:['box','op','ten','edge'],
  diagram: D => {
    let s = '';
    /* 0 · lote de pares */
    s += D.plate({x:24,y:24,w:270,h:158,label:'LOTE DE N PARES',s:0,n:0,hot:[0]});
    CAP.forEach((c,i)=>{ const y = 46+i*22;
      s += D.grid({x:36,y,rows:5,cols:5,cell:3.2,gap:.6,rx:.4,vals:THUMB[i],s:0,n:0,hot:[0],badge:false});
      s += D.txt(62,y+13,c,{c:'tm',a:'start',s:0,n:0,size:10.5}); });
    s += D.txt(44,170,'⋮',{c:'t1',s:0,n:0,size:12}) + D.txt(62,171,'N = 32 768 pares por lote',{c:'tmb',a:'start',s:0,n:0,hot:[0],size:11});
    s += D.plate({x:650,y:24,w:286,h:118,label:'DADOS E TREINO',s:0,n:0,hot:[0]});
    [['WIT: 400 M pares (imagem, texto) da web',1],['lote 32 768 · 32 épocas · Adam',0],['RN50x64: 18 dias em 592 GPUs V100',0],['ViT-L/14: 12 dias em 256 GPUs V100',0],['texto: BPE de 49 152 tokens, até 76',0]].forEach(([t,b],q)=>{
      s += D.txt(664,52+q*18,t,{c:b?'tmb':'t2',a:'start',s:0,n:0,hot:b?[0]:[],size:11}); });
    /* 1 · codificador de imagem */
    s += D.edge([[182,182],[182,236]],{s:1,n:1});
    s += D.box({x:112,y:236,w:140,h:52,t:'Codificador de imagem',sub:'ResNet ou ViT',fs:12.5,s:1,n:1});
    s += D.txt(182,310,'ResNet: pooling por atenção',{c:'t2',s:1,n:1,size:10.5}) + D.txt(182,325,'ViT: LN extra na entrada',{c:'t2',s:1,n:1,size:10.5}) + D.txt(182,346,'projeção Wᵢ → dₑ · norma L2',{c:'tmb',s:1,n:1,hot:[1],size:10.5});
    s += D.edge([[252,262],[266,262]],{s:1,n:1,noarrow:true,flow:false});
    s += D.edge([[266,MY(0)+17],[266,MY(4)+17]],{s:1,n:1,noarrow:true,flow:false});
    for (let i=0;i<5;i++){ s += D.edge([[266,MY(i)+17],[282,MY(i)+17]],{s:1,n:1,flow:false}); s += D.tokens({x:284,y:MY(i)+7,words:['I'+SUB[i]],w:40,h:20,s:1,n:1}); }
    /* 2 · codificador de texto */
    s += D.edge([[294,85],[330,85]],{s:2,n:2});
    s += D.box({x:330,y:62,w:230,h:46,t:'Codificador de texto',sub:'Transformer · 63 M · 12 camadas × 512',fs:12.5,s:2,n:2});
    for (let j=0;j<5;j++) s += D.edge([[MX(j)+23,108],[MX(j)+23,138]],{s:2,n:2,flow:false});
    s += D.tokens({x:333,y:140,words:SUB.map(c=>'T'+c),w:40,h:20,gap:6,s:2,n:2});
    s += D.txt(570,80,'saída em [EOS]',{c:'t2',a:'start',s:2,n:2,size:10.5}) + D.txt(570,95,'→ LN → Wₜ → L2',{c:'tmb',a:'start',s:2,n:2,hot:[2],size:10.5});
    /* 3 · matriz de similaridade */
    let m = '';
    for (let i=0;i<5;i++) for (let j=0;j<5;j++){ const v = R0[i][j]+(TG[i][j]-R0[i][j])*.65;
      m += `<rect id="cm${i}${j}" x="${MX(j)+1}" y="${MY(i)+1}" width="44" height="32" rx="3" fill="var(--bc)" fill-opacity="${(.08+.84*v).toFixed(3)}" ${i===j?'stroke="var(--bc)" stroke-width="1.6"':''}/>`;
      m += `<text id="ct${i}${j}" class="tm" x="${MX(j)+23}" y="${MY(i)+21}" text-anchor="middle" style="font-size:10.5px${v>.55?';fill:#fff':''}">I${SUB[i]}·T${SUB[j]}</text>`; }
    s += `<g ${D.dat({s:3,n:3},[3,4])}>${m}<rect class="gf" x="${MX(0)-2}" y="${MY(0)-2}" width="234" height="174" rx="3" fill="none"/></g>`;
    s += D.txt(445,190,'positivos na diagonal · negativos fora dela',{c:'tmb',s:3,n:3,hot:[3],size:11});
    /* 4 · temperatura + perda simétrica */
    s += D.op({x:606,y:226,r:14,t:'×eᵗ',s:4,n:4});
    s += D.edge([[592,226],[586,226]],{s:4,n:4,dash:true,noarrow:true,flow:false});
    s += D.txt(626,222,'temperatura aprendida',{c:'t2',a:'start',s:4,n:4,size:10.5}) + D.txt(626,237,'início 1/0,07 ≈ 14,3 · teto 100',{c:'tmb',a:'start',s:4,n:4,hot:[4],size:10.5});
    s += D.brace({y1:200,y2:370,x:566,s:4,n:4});
    s += D.txt(590,281,'softmax por linha',{c:'t2',a:'start',s:4,n:4,size:10.5}) + D.txt(590,296,'imagem → texto',{c:'tmb',a:'start',s:4,n:4,hot:[4],size:10.5});
    s += D.edge([[694,286],[714,286]],{s:4,n:4});
    s += D.brace({x1:330,x2:560,y:374,s:4,n:4});
    s += D.txt(445,406,'softmax por coluna · texto → imagem',{c:'tmb',s:4,n:4,hot:[4],size:10.5});
    s += `<g ${D.dat({s:4,n:4},[])}>` + D.edge([[568,402],[826,402],[826,312]],{s:4,n:4}) + '</g>';
    s += D.box({x:716,y:262,w:220,h:48,t:'Perda contrastiva simétrica',sub:'média das duas entropias cruzadas',fs:12.5,s:4,n:4});
    s += D.txt(838,336,'escala fixa 10, lote de 5',{c:'t2',a:'start',s:4,n:4,size:10.5}).replace('<text ','<text id="cL" ');
    /* 5 · zero-shot */
    s += D.plate({x:24,y:424,w:912,h:124,label:'CLASSIFICAÇÃO ZERO-SHOT',s:5,n:5,hot:[5]});
    s += D.txt(40,458,'“a photo of a {rótulo}.”',{c:'tmb',a:'start',s:5,n:5,hot:[5],size:11.5}) + D.txt(40,475,'rótulos: dog · cat · plane · car',{c:'t2',a:'start',s:5,n:5,size:10.5});
    s += D.edge([[230,462],[274,462]],{s:5,n:5});
    s += D.box({x:276,y:448,w:104,h:28,t:'Cod. de texto',fs:11,s:5,n:5,badge:false});
    s += D.edge([[380,462],[396,462]],{s:5,n:5,flow:false});
    s += D.tokens({x:400,y:452,words:['dog','cat','plane','car'],w:50,h:20,gap:6,s:5,n:5});
    s += D.grid({x:40,y:500,rows:5,cols:5,cell:6.4,gap:.6,rx:.6,vals:THUMB[0],s:5,n:5,hot:[5],badge:false});
    s += D.txt(84,522,'imagem nova',{c:'t2',a:'start',s:5,n:5,size:10.5});
    s += D.edge([[160,518],[274,518]],{s:5,n:5});
    s += D.box({x:276,y:504,w:104,h:28,t:'Cod. de imagem',fs:11,s:5,n:5,badge:false});
    s += D.edge([[380,518],[396,518]],{s:5,n:5,flow:false});
    [.31,.19,.12,.10].forEach((v,k)=>{ const x = 400+56*k;
      s += D.edge([[x+25,474],[x+25,506]],{s:5,n:5,dash:true,noarrow:true,flow:false});
      s += `<rect x="${x}" y="${508}" width="50" height="20" rx="4" fill="var(--bc)" fill-opacity="${k?(.1+v).toFixed(2):.85}" ${D.dat({s:5,n:5},[5])}/>`;
      s += D.txt(x+25,522,nf(v),{c:k?'tm':'tmb',s:5,n:5,size:10.5,fill:k?undefined:'#fff'}); });
    s += D.txt(512,544,'cosseno entre a imagem e cada frase',{c:'t2',s:5,n:5,size:10});
    s += D.edge([[624,518],[640,518]],{s:5,n:5});
    s += D.txt(646,522,'argmax → “a photo of a dog.”',{c:'tmb',a:'start',s:5,n:5,hot:[5],size:11.5});
    s += D.txt(646,458,'só com o prompt: +1,3% no ImageNet',{c:'t2',a:'start',s:5,n:5,size:10.5}) + D.txt(646,474,'comitê de 80 prompts: mais +3,5%',{c:'t2',a:'start',s:5,n:5,size:10.5});
    s += D.txt(646,540,'nenhum exemplo rotulado da tarefa',{c:'t2',a:'start',s:5,n:5,size:10.5});
    return s;
  },
  tick:(t,k,svg)=>{
    if (k!==4) return;
    const p = (t%5200)/5200, q = p<.08 ? 0 : p>.82 ? 1 : (p-.08)/.74, e = q<.5 ? 2*q*q : 1-2*(1-q)*(1-q);
    paint(svg, e, false, true);
  },
  onStep:(k,svg)=>{ if (k===4) return; paint(svg, k>=5 ? 1 : .65, true); },
  steps:[
    {t:'Pares da web', d:'$N$ pares por lote', cap:'O CLIP aprende com <b>supervisão em linguagem natural</b>: 400 milhões de pares (imagem, texto) recolhidos da internet (o conjunto WIT), sem rótulos de classe. Cada lote traz N = 32 768 pares; a legenda é a única pista sobre o conteúdo da imagem.', sym:[['N','pares no lote'],['(x_n, s_n)','imagem e texto do par n']], ex:'N^2=32\\,768^2\\approx1{,}07\\times10^{9}\\ \\text{pares possíveis}'},
    {t:'Codificador de imagem', d:'$I_e=\\frac{I_fW_i}{\\|I_fW_i\\|}$', cap:'A imagem passa por uma <b>ResNet</b> (com pooling por atenção no lugar da média global) ou por um <b>ViT</b> (com uma LayerNorm a mais na entrada). O vetor de características Iᶠ é projetado linearmente por Wᵢ no espaço comum e <b>normalizado</b> em L2: só a direção importa.', sym:[['I_f\\in\\mathbb{R}^{N\\times d_i}','características da imagem'],['W_i\\in\\mathbb{R}^{d_i\\times d_e}','projeção aprendida'],['d_e','dimensão do espaço comum']], ex:'\\|I_e^{(n)}\\|=1\\ \\text{para todo } n'},
    {t:'Codificador de texto', d:'$T_e=\\frac{T_fW_t}{\\|T_fW_t\\|}$', cap:'O texto, em BPE minúsculo (49 152 tokens, até 76), passa por um <b>Transformer</b> de 63 M de parâmetros: 12 camadas, largura 512, 8 cabeças, com atenção mascarada como no GPT-2. A ativação da última camada no token [EOS] é normalizada (LayerNorm), projetada por Wₜ e normalizada em L2.', sym:[['T_f\\in\\mathbb{R}^{N\\times d_t}','saída no token [EOS]'],['W_t\\in\\mathbb{R}^{d_t\\times d_e}','projeção aprendida']], ex:'d_t=512,\\ 8\\ \\text{cabeças}\\Rightarrow64\\ \\text{por cabeça}'},
    {t:'Matriz de similaridade', d:'$I_eT_e^{\\top}$', cap:'O produto Iₑ Tₑᵀ dá uma matriz N × N de <b>cossenos</b>: a linha i compara a imagem i com todos os textos do lote. Só a diagonal contém pares verdadeiros; os N² − N demais servem de <b>negativos</b> de graça — por isso lotes grandes ajudam.', sym:[['I_e^{(i)}\\cdot T_e^{(j)}','cosseno entre imagem i e texto j'],['N^2-N','negativos por lote']], ex:'32\\,768^2-32\\,768\\approx1{,}07\\times10^{9}'},
    {t:'Perda contrastiva simétrica', d:'$\\tfrac12(\\mathcal L_I+\\mathcal L_T)$', cap:'Os cossenos são multiplicados por eᵗ, onde a <b>temperatura</b> t é aprendida (começa no equivalente a 0,07 e o fator é limitado a 100). Uma entropia cruzada por linha (imagem → texto certo) e outra por coluna (texto → imagem certa) são somadas pela metade. Na animação, um mini-lote ilustrativo converge: a diagonal acende e o resto apaga.', sym:[['t','log da escala, aprendido'],['\\mathcal L_I','entropia cruzada por linha'],['\\mathcal L_T','entropia cruzada por coluna']], ex:'\\text{início}:\\ \\mathcal L\\approx\\log32\\,768\\approx10{,}4', ms:5200},
    {t:'Zero-shot', d:'$\\arg\\max_c\\,\\cos$', cap:'Para classificar sem treinar, cada nome de classe vira uma frase — “a photo of a dog.” — e passa pelo codificador de texto: os vetores resultantes funcionam como os pesos de um classificador linear. Vence a classe de maior cosseno. Só esse molde de frase rende +1,3% no ImageNet; um comitê de 80 moldes, mais 3,5%.', sym:[['c','classe candidata'],['T_e^{(c)}','embedding da frase da classe c']], ex:'\\arg\\max\\,\\{0{,}31;\\,0{,}19;\\,0{,}12;\\,0{,}10\\}=\\text{dog}'}
  ],
  fm:[
    {n:1, tex:'I_e=\\frac{I_fW_i}{\\lVert I_fW_i\\rVert_2},\\qquad I_f=\\operatorname{enc}_{\\text{img}}(x)\\in\\mathbb{R}^{N\\times d_i}', lbl:'embedding de imagem normalizado', hot:[1]},
    {n:2, tex:'T_e=\\frac{T_fW_t}{\\lVert T_fW_t\\rVert_2},\\qquad T_f=\\operatorname{enc}_{\\text{txt}}(s)_{[\\text{EOS}]}\\in\\mathbb{R}^{N\\times d_t}', lbl:'embedding de texto normalizado', hot:[2]},
    {n:3, tex:'S=I_e\\,T_e^{\\top}\\cdot e^{t},\\qquad S_{ij}=e^{t}\\cos\\big(I_e^{(i)},T_e^{(j)}\\big)', lbl:'logits: cossenos escalados', hot:[3,4]},
    {n:4, tex:'\\mathcal{L}_I=-\\frac1N\\sum_{i=1}^{N}\\log\\frac{e^{S_{ii}}}{\\sum_{j}e^{S_{ij}}}', lbl:'imagem → texto (softmax por linha)'},
    {n:4, tex:'\\mathcal{L}_T=-\\frac1N\\sum_{j=1}^{N}\\log\\frac{e^{S_{jj}}}{\\sum_{i}e^{S_{ij}}}', lbl:'texto → imagem (softmax por coluna)'},
    {n:4, tex:'\\mathcal{L}=\\tfrac12\\big(\\mathcal{L}_I+\\mathcal{L}_T\\big),\\qquad e^{t_0}=\\tfrac{1}{0{,}07}\\approx14{,}3,\\;\\; e^{t}\\le100', lbl:'perda simétrica e temperatura', hot:[4]},
    {n:5, tex:'\\hat y=\\arg\\max_{c}\\;I_e(x)\\cdot T_e\\big(\\text{“a photo of a }\\{c\\}\\text{.”}\\big)', lbl:'classificação zero-shot', hot:[5]}
  ],
  charts:[
    {name:'Robustez · Fig. 13', prov:'paper', note:'Acurácia (%) no ImageNet e em cinco conjuntos com <b>mudança de distribuição</b>, da Fig. 13 de Radford et al. (2021): uma ResNet-101 treinada com rótulos do ImageNet contra o CLIP zero-shot (ViT-L/14@336px), que nunca viu exemplos rotulados. Os dois empatam no ImageNet (76,2), mas o CLIP perde muito menos fora dele — no ImageNet-A, 77,1 contra 2,7.',
      fn: api => DL.C.bars({cats:['ImageNet','ImageNetV2','ImageNet-R (renditions)','ObjectNet','ImageNet Sketch','ImageNet-A (adversarial)'],
        series:[{name:'ResNet-101 (supervisionada)', vals:[76.2,64.3,37.7,32.6,25.2,2.7]},{name:'CLIP zero-shot', vals:[76.2,70.1,88.9,72.3,60.2,77.1]}],
        min:0, max:100, dec:1, labelAll:true, xl:'acurácia (%)', catHead:'Conjunto',
        tipx:i=>{ const d = [0,5.8,51.2,39.7,35.0,74.4][i]; return 'diferença: '+(d?'+'+api.nf(d,1):'0')+' pontos'; }})(api)},
    {name:'Treino contrastivo', prov:'sim', note:'Uma otimização <b>de verdade</b>, rodando agora no navegador: 32 pares sintéticos gerados de 8 conceitos latentes, duas projeções lineares (imagem 12 → 5, texto 12 → 5) com norma L2 e temperatura aprendida (começa em 1/0,07 e é limitada a 100), gradientes analíticos da perda simétrica e Adam com lotes de 8. À esquerda, os cossenos num lote fixo de 8 pares; à direita, a perda e a acurácia imagem → texto. Passe o mouse nas células e nas curvas.',
      fn: api => {
        const {ctx, W, H} = api, r = api.rng(5), g = () => api.gauss(r);
        const NM = ['cão','gato','avião','pizza','bicicleta','barco','flor','trem'];
        const dC = 6, dI = 12, dT = 12, dE = 5, NP = 32, B = 8, IT = 400, LMAX = Math.log(100);
        const mat = (a,b,sc) => Array.from({length:a},()=>Array.from({length:b},()=>g()*sc));
        const A = mat(dI,dC,1), Bt = mat(dT,dC,1), C = mat(8,dC,1);
        const X = [], Y = [], lab = [];
        for (let n=0;n<NP;n++){ const c = n%8; lab.push(c); X.push(A.map(row=>row.reduce((s,v,q)=>s+v*C[c][q],0)+g()*.9)); Y.push(Bt.map(row=>row.reduce((s,v,q)=>s+v*C[c][q],0)+g()*.9)); }
        const P = {Wi:mat(dE,dI,.3), Wt:mat(dE,dT,.3), t:[[Math.log(1/0.07)]]};
        const M = {}, V = {}; for (const k in P){ M[k] = P[k].map(r=>r.map(()=>0)); V[k] = P[k].map(r=>r.map(()=>0)); }
        const EV = [0,1,2,3,4,5,6,7];
        const emb = (W,x) => { const a = W.map(row=>row.reduce((s,v,q)=>s+v*x[q],0)); const nr = Math.hypot(...a)||1; return {a, u:a.map(v=>v/nr), nr}; };
        function forward(idx){
          const I = idx.map(n=>emb(P.Wi,X[n])), T = idx.map(n=>emb(P.Wt,Y[n])), sc = Math.exp(P.t[0][0]), N = idx.length;
          const Cs = I.map(a=>T.map(b=>a.u.reduce((s,v,q)=>s+v*b.u[q],0))), S = Cs.map(r=>r.map(v=>v*sc));
          const Pr = S.map(r=>{ const m = Math.max(...r), e = r.map(v=>Math.exp(v-m)), z = e.reduce((a,b)=>a+b,0); return e.map(v=>v/z); });
          const Qc = S.map(r=>r.map(()=>0)); for (let j=0;j<N;j++){ let m = -1e9; for (let i=0;i<N;i++) m = Math.max(m,S[i][j]); let z = 0; for (let i=0;i<N;i++){ Qc[i][j] = Math.exp(S[i][j]-m); z += Qc[i][j]; } for (let i=0;i<N;i++) Qc[i][j] /= z; }
          let L = 0; for (let i=0;i<N;i++) L += -.5*(Math.log(Pr[i][i]+1e-12)+Math.log(Qc[i][i]+1e-12))/N;
          let acc = 0; for (let i=0;i<N;i++) if (Cs[i].indexOf(Math.max(...Cs[i]))===i) acc++;
          return {I, T, sc, Cs, Pr, Qc, L, acc:acc/N, N};
        }
        function step(it){
          const idx = []; const pool = [...Array(NP).keys()]; for (let q=0;q<B;q++) idx.push(pool.splice(Math.floor(r()*pool.length),1)[0]);
          const F = forward(idx), N = F.N, G = F.Pr.map((row,i)=>row.map((p,j)=>.5*(p+F.Qc[i][j]-2*(i===j))/N));
          const gr = {Wi:P.Wi.map(r=>r.map(()=>0)), Wt:P.Wt.map(r=>r.map(()=>0)), t:[[0]]};
          for (let i=0;i<N;i++) for (let j=0;j<N;j++) gr.t[0][0] += G[i][j]*F.sc*F.Cs[i][j];
          const back = (E, other, Gm, W, xs, key) => { for (let i=0;i<N;i++){ const gu = Array(dE).fill(0);
              for (let j=0;j<N;j++) for (let q=0;q<dE;q++) gu[q] += F.sc*Gm(i,j)*other[j].u[q];
              const dot = gu.reduce((s,v,q)=>s+v*E[i].u[q],0), ga = gu.map((v,q)=>(v-E[i].u[q]*dot)/E[i].nr);
              for (let q=0;q<dE;q++) for (let p=0;p<xs[i].length;p++) gr[key][q][p] += ga[q]*xs[i][p]; } };
          back(F.I, F.T, (i,j)=>G[i][j], P.Wi, idx.map(n=>X[n]), 'Wi');
          back(F.T, F.I, (i,j)=>G[j][i], P.Wt, idx.map(n=>Y[n]), 'Wt');
          const lr = .03, b1 = .9, b2 = .999, tt = it+1;
          for (const k in P) P[k].forEach((row,a)=>row.forEach((_,b)=>{ const gv = gr[k][a][b];
            M[k][a][b] = b1*M[k][a][b]+(1-b1)*gv; V[k][a][b] = b2*V[k][a][b]+(1-b2)*gv*gv;
            P[k][a][b] -= lr*(M[k][a][b]/(1-Math.pow(b1,tt)))/(Math.sqrt(V[k][a][b]/(1-Math.pow(b2,tt)))+1e-8); }));
          P.t[0][0] = Math.min(LMAX, P.t[0][0]);
        }
        const hist = []; let it = 0, cur = forward(EV); hist.push({it:0, L:cur.L, acc:cur.acc, sc:cur.sc});
        const advance = n => { for (let q=0;q<n && it<IT;q++){ step(it); it++; if (it%4===0 || it===IT){ cur = forward(EV); hist.push({it, L:cur.L, acc:cur.acc, sc:cur.sc}); } } };
        if (api.STILL) advance(IT);
        api.legend([{name:'perda ℒ (log)', col:DL.SER[0], type:'ln'},{name:'acerto imagem → texto', col:DL.SER[2], type:'ln'},{name:'cosseno > 0', col:DL.SER[0]},{name:'cosseno < 0', col:DL.SER[1]}]);
        const hs = Math.max(96, Math.min(H-58, W*.4)), cell = hs/8, hx = 52, hy = 26;
        const F = api.frame({l:hx+hs+40, r:34, t:hy, b:36, xmin:0, xmax:IT, ymin:.001, ymax:30, ylog:true, xt:[0,200,400], yt:[.001,.01,.1,1,10], yf:v=>v<.01?"0,001":api.nf(v,v<1?2:0), xl:'iteração', yaxis:true});
        const AY = a => F.y1-a*(F.y1-F.y0);
        let hv = null;
        function draw(){
          api.clear(); F.draw();
          const h = hist[hist.length-1];
          api.text('iteração '+it+' · ℒ = '+api.nf(h.L,3)+' · eᵗ = '+api.nf(h.sc,1)+' · acerto '+api.nf(h.acc*100,0)+'%', 6, 14, {size:11, weight:700, col:DL.TOK.t1});
          for (let i=0;i<8;i++){ api.text(NM[i], hx-5, hy+i*cell+cell/2+3.5, {align:'right', size:9.5, col:hv&&hv.i===i?DL.TOK.t1:DL.TOK.t2, weight:hv&&hv.i===i?700:500});
            for (let j=0;j<8;j++){ const v = cur.Cs[i][j]; ctx.fillStyle = v>=0?DL.SER[0]:DL.SER[1]; ctx.globalAlpha = v>=0 ? .06+.9*v : .06+.6*(-v);
              ctx.fillRect(hx+j*cell+1, hy+i*cell+1, cell-2, cell-2); ctx.globalAlpha = 1;
              if (i===j){ ctx.strokeStyle = DL.TOK.t1; ctx.lineWidth = 1.3; ctx.strokeRect(hx+j*cell+1.5, hy+i*cell+1.5, cell-3, cell-3); } } }
          api.text('linhas: imagens · colunas: textos', hx+hs/2-20, hy+hs+13, {align:'center', size:9.5, col:DL.TOK.t2});
          api.text('mesma ordem (diagonal = par certo)', hx+hs/2-20, hy+hs+25, {align:'center', size:9.5, col:DL.TOK.t2});
          ctx.save(); ctx.setLineDash([3,3]); ctx.strokeStyle = DL.TOK.axis; ctx.beginPath(); ctx.moveTo(F.x0, F.Y(Math.log(8))); ctx.lineTo(F.x1, F.Y(Math.log(8))); ctx.stroke(); ctx.restore();
          api.text('acaso: log 8', F.x1-3, F.Y(Math.log(8))-4, {align:'right', size:9.5, col:DL.TOK.t2});
          api.line(F, hist.map(q=>[q.it, Math.max(.001,Math.min(30,q.L))]), {col:DL.SER[0], w:2.2});
          ctx.save(); ctx.strokeStyle = DL.SER[2]; ctx.lineWidth = 2; ctx.beginPath(); hist.forEach((q,n)=>{ const x = F.X(q.it), y = AY(q.acc); n?ctx.lineTo(x,y):ctx.moveTo(x,y); }); ctx.stroke(); ctx.restore();
          api.text('100%', F.x1+4, AY(1)+4, {size:9.5, col:DL.SER[2], weight:700}); api.text('0%', F.x1+4, AY(0), {size:9.5, col:DL.SER[2], weight:700});
          api.dot(F.X(h.it), F.Y(Math.max(.001,Math.min(30,h.L))), 3.2, DL.SER[0]);
          return it<IT;
        }
        api.loop(()=>{ advance(2); return draw(); });
        draw();
        api.hover((x,y)=>{ if (x==null){ hv = null; draw(); return; }
          const j = Math.floor((x-hx)/cell), i = Math.floor((y-hy)/cell);
          if (i>=0&&i<8&&j>=0&&j<8){ hv = {i,j}; draw(); api.tip(`<b>imagem “${NM[i]}” · texto “${NM[j]}”</b><br>cosseno: ${api.nf(cur.Cs[i][j],2)}<br>p(texto | imagem): ${api.nf(cur.Pr[i][j],2)}${i===j?'<br>par verdadeiro':''}`, x, y); return; }
          hv = null; draw();
          if (x>=F.x0 && x<=F.x1 && y>=F.y0 && y<=F.y1){ const xi = F.IX(x); const h = hist.reduce((a,b)=>Math.abs(b.it-xi)<Math.abs(a.it-xi)?b:a);
            api.tip(`<b>iteração ${h.it}</b><br>ℒ = ${api.nf(h.L,3)}<br>acerto: ${api.nf(h.acc*100,0)}%<br>eᵗ = ${api.nf(h.sc,1)}`, x, y); } else api.untip(); });
        const tb = () => api.table(['Iteração','Perda ℒ','Acerto imagem → texto','Escala eᵗ'], [0,25,50,100,200,300,400].map(k=>hist.find(h=>h.it>=k)).filter(Boolean).map(h=>[String(h.it), api.nf(h.L,3), api.nf(h.acc*100,0)+'%', api.nf(h.sc,1)]));
        tb(); api.loop(()=>{ tb(); return it<IT; });
        return {};
      }}
  ],
  cards:{
    oque:'Par de codificadores — imagem (ResNet ou ViT) e texto (Transformer) — treinado com perda contrastiva para levar imagens e legendas a um mesmo espaço vetorial, onde o cosseno mede quanto combinam.',
    intuicao:'Em vez de decorar 1 000 rótulos fixos, o modelo joga um jogo de correspondência: em cada lote de 32 768 fotos e 32 768 legendas, acertar qual legenda é de qual foto. O vocabulário das classes passa a ser qualquer frase.',
    quando:'Classificação zero-shot e busca de imagens por texto (e vice-versa); filtragem e rotulagem de dados; codificador de texto ou imagem em geradores (guia de modelos de difusão) e em modelos multimodais.',
    limite:'Fraco em tarefas abstratas ou sistemáticas, como contar objetos; em dados de fato fora da distribuição falha: só 88% no MNIST, abaixo de uma regressão logística sobre os pixels. Herda os vieses dos textos da web e depende da redação do prompt.',
    custo:'Maior ResNet (RN50x64): 18 dias em 592 GPUs V100; ViT-L/14: 12 dias em 256 V100, mais uma época em 336 px. A perda exige a matriz N × N do lote inteiro, repartida entre as GPUs.'
  },
  refs:[
    {k:'paper', t:'Radford, A.; Kim, J. W.; Hallacy, C.; Ramesh, A.; Goh, G.; Agarwal, S.; Sastry, G.; Askell, A.; Mishkin, P.; Clark, J.; Krueger, G.; Sutskever, I. (2021). Learning transferable visual models from natural language supervision. ICML, PMLR 139:8748–8763. arXiv:2103.00020.', u:'https://arxiv.org/abs/2103.00020'},
    {k:'paper', t:'van den Oord, A.; Li, Y.; Vinyals, O. (2018). Representation learning with contrastive predictive coding (InfoNCE). arXiv:1807.03748.', u:'https://arxiv.org/abs/1807.03748'},
    {k:'paper', t:'Zhang, Y.; Jiang, H.; Miura, Y.; Manning, C. D.; Langlotz, C. P. (2020). Contrastive learning of medical visual representations from paired images and text (ConVIRT). arXiv:2010.00747.', u:'https://arxiv.org/abs/2010.00747'},
    {k:'soft', t:'openai/CLIP — código e pesos oficiais (PyTorch).', u:'https://github.com/openai/CLIP'},
    {k:'soft', t:'mlfoundations/open_clip — reimplementação aberta, com modelos treinados em LAION.', u:'https://github.com/mlfoundations/open_clip'}
  ],
  books:[['alammar','Cap. 9 — Multimodal Large Language Models'],['foster',''],['prince','Cap. 12 — Transformers'],['bishop','Cap. 12 — Transformers']]
});
})();
