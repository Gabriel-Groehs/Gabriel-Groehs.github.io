/* TFT — Lim, Arık, Loeff & Pfister (arXiv 2019; International Journal of Forecasting 2021).
   Diagrama: decodificador de fusão temporal com colunas no tempo (passado k = 168 h, futuro τmax = 24 h, configuração Electricity do artigo),
   coluna de codificadores estáticos e três zooms (GRN, VSN, atenção interpretável). */
(function(){
/* colunas do diagrama: passado (encoder) e futuro conhecido (decoder); null = reticências */
const COLS = [{x:74,l:'t−167',p:1},{x:140,l:'t−166',p:1},{x:206,l:null,p:1},{x:272,l:'t',p:1},{x:350,l:'t+1',p:0},{x:416,l:null,p:0},{x:482,l:'t+24',p:0}];
const CW = 50, SPLIT = 311;
/* carga horária sintética do mini-leque de saída (escala esquemática: 32 h de passado, 24 h de futuro) */
const LOAD = h=>.5+.26*Math.sin(2*Math.PI*(h-8)/24)+.06*Math.sin(4*Math.PI*(h-3)/24);
const FX = h=>SPLIT+h*(196/24), FY = v=>84-36*v;
/* atenção sintética de uma consulta t+1 sobre as 168 posições passadas: decaimento + picos diários, pico maior em −168 h */
const ALAG = (()=>{ const a = []; for (let L=1;L<=168;L++){ const d = Math.min(L%24, 24-L%24); a.push(.25*Math.exp(-L/10)+.55*Math.exp(-d*d/3)*(L===168?2.4:1)*(1-.4*L/168)+.04); }
  const s = a.reduce((x,y)=>x+y,0); return a.map(v=>v/s); })();
/* cabeças da atenção (5×5, causal) para o zoom: padrões diferentes, mesma V */
const HEADS = [0,1,2,3].map(h=>Array.from({length:5},(_,i)=>{ const r = Array.from({length:5},(_,j)=>j>i?0:Math.exp(-(h===0?(i-j)*1.4:h===1?(j===0?0:2):h===2?Math.abs(i-j-1)*1.2:(i-j)%2*1.8))); const s = r.reduce((a,b)=>a+b,0); return r.map(v=>v/s); }));

DL.model({
  id:'tft', name:'TFT', full:'Temporal Fusion Transformer', year:2019,
  authors:'Bryan Lim, Sercan Ö. Arık, Nicolas Loeff & Tomas Pfister', venue:'International Journal of Forecasting, 2021',
  fam:'ts', tipo:'sup', apps:['ts'], parent:'transformer',
  summary:'Previsão multi-horizonte que junta covariáveis estáticas, histórico observado e entradas futuras conhecidas: redes residuais com portão filtram o que não serve, redes de seleção de variáveis pesam cada entrada, um LSTM processa o local e uma atenção interpretável busca padrões longos; a saída são quantis.',
  diaTitle:'decodificador de fusão temporal no tempo · 168 h → 24 h',
  vb:'0 0 960 566',
  legend:['box','op','edge'],
  diagram: D => {
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
    const fut = COLS.filter(c=>!c.p), real = COLS.filter(c=>c.l), dots = (y,s,n,arr=COLS)=>arr.filter(c=>!c.l).map(c=>D.txt(c.x,y,'⋯',{c:'t2',s,n,size:15})).join('');
    let g = '';
    /* ---------- saída: leque de quantis ---------- */
    g += D.plate({x:18,y:18,w:510,h:104,label:'SAÍDA · QUANTIS P10 · P50 · P90',tw:248,s:7,n:7,hot:[7]});
    const hs = []; for (let h=-32;h<=24;h++) hs.push(h);
    const past = hs.filter(h=>h<=0), futh = hs.filter(h=>h>=0), wq = h=>.05+.015*h;
    g += `<path d="M${futh.map(h=>`${FX(h).toFixed(1)} ${FY(LOAD(h)+wq(h)).toFixed(1)}`).join(' L')} L${futh.slice().reverse().map(h=>`${FX(h).toFixed(1)} ${FY(LOAD(h)-wq(h)).toFixed(1)}`).join(' L')}Z" fill="${HUE[7]}" fill-opacity=".18" ${D.dat({s:7,n:7,hot:[7]})}/>`;
    g += D.curve('M'+past.map(h=>`${FX(h).toFixed(1)} ${FY(LOAD(h)).toFixed(1)}`).join(' L'),{s:0,n:0,hot:[0],col:'#6f7f90',w:1.8});
    g += D.curve('M'+futh.map(h=>`${FX(h).toFixed(1)} ${FY(LOAD(h)).toFixed(1)}`).join(' L'),{s:7,n:7,hot:[7],w:2.2});
    g += `<line x1="${SPLIT}" y1="32" x2="${SPLIT}" y2="114" stroke="#9aa7b5" stroke-dasharray="3 3" ${D.dat({s:0,n:0,hot:[]})}/>`;
    g += D.txt(FX(24)-2,38,'faixa P10–P90 · linha P50',{c:'t2',a:'end',s:7,n:7,hot:[7],size:9.5});
    fut.forEach(c=>{ if (c.l) g += D.box({x:c.x-CW/2,y:92,w:CW,h:20,t:'Dense',s:7,n:7,fs:10.5,badge:false}); });
    g += B(18,18,7);
    /* ---------- decodificador de fusão temporal ---------- */
    g += D.plate({x:18,y:132,w:510,h:356,label:'DECODIFICADOR DE FUSÃO TEMPORAL',tw:252,s:0,n:0,hot:[]});
    g += `<line x1="${SPLIT}" y1="182" x2="${SPLIT}" y2="482" stroke="#9aa7b5" stroke-dasharray="3 3" ${D.dat({s:0,n:0,hot:[]})}/>`;
    /* entradas: fichas por coluna (observada só no passado; conhecidas em todas) */
    real.forEach(c=>{ const kinds = c.p ? [0,2,2] : [2,2];
      kinds.forEach((k,i)=>{ g += `<rect x="${c.x-7}" y="${458-i*12}" width="14" height="10" rx="2" fill="${HUE[k]}" fill-opacity="${k?'.75':'.9'}" ${D.dat({s:0,n:0,hot:[0]})}/>`; }); });
    g += dots(452,0,0);
    real.forEach(c=>{ g += D.txt(c.x,482,c.l,{c:'tm',s:0,n:0,hot:[0],size:10}); });
    /* VSN */
    real.forEach(c=>{ g += D.edge([[c.x,432],[c.x,416]],{s:2,n:2,flow:false}); g += D.box({x:c.x-CW/2,y:392,w:CW,h:24,t:'VSN',s:2,n:2,fs:11.5,badge:false}); });
    g += dots(408,2,2);
    /* LSTM encoder–decoder */
    real.forEach(c=>{ g += D.edge([[c.x,392],[c.x,362]],{s:4,n:4,flow:false}); g += D.box({x:c.x-CW/2,y:334,w:CW,h:28,t:'LSTM',s:4,n:4,fs:11.5,badge:false}); });
    g += dots(352,4,4);
    [[74,140],[140,206],[206,272],[272,350],[350,416],[416,482]].forEach(([a,b])=>{ g += D.edge([[a===206?218:a===416?428:a+CW/2,348],[b===206?194:b===416?404:b-CW/2,348]],{s:4,n:4}); });
    g += D.txt(206,331,'encoder · 168 passos',{c:'t2',s:4,n:4,hot:[4],size:9.5}) + D.txt(416,331,'decoder · 24 passos',{c:'t2',s:4,n:4,hot:[4],size:9.5});
    /* porta + Add & Norm com salto desde a VSN */
    real.forEach(c=>{ g += D.edge([[c.x,334],[c.x,318]],{s:4,n:4,flow:false}); g += D.box({x:c.x-CW/2,y:302,w:CW,h:16,t:'GLU·Norm',s:4,n:4,fs:9,badge:false}); });
    g += D.edge([[297,396],[304,396],[304,310],[297,310]],{s:4,n:4,dash:true});
    /* enriquecimento estático */
    real.forEach(c=>{ g += D.edge([[c.x,302],[c.x,286]],{s:5,n:5,flow:false}); g += D.box({x:c.x-CW/2,y:262,w:CW,h:24,t:'GRN',s:5,n:5,fs:11.5,badge:false}); });
    g += dots(278,5,5); g += dots(316,4,4);
    /* atenção multicabeça interpretável */
    real.forEach(c=>{ g += D.edge([[c.x,262],[c.x,240]],{s:6,n:6,flow:false}); });
    g += D.box({x:46,y:190,w:462,h:50,t:'',s:6,n:6,badge:false});
    g += D.txt(60,204,'Atenção multicabeça interpretável · 4 cabeças · máscara causal',{c:'t1',a:'start',s:6,n:6,hot:[6],size:10.5});
    const ax = L=>60+(168-L)*(236/167), ay = v=>236-v*560;
    g += D.curve('M'+ALAG.map((v,i)=>`${ax(i+1).toFixed(1)} ${ay(v).toFixed(1)}`).join(' L'),{s:6,n:6,hot:[6],w:1.6});
    g += `<rect x="326" y="212" width="172" height="24" rx="3" fill="#dfe4ea" fill-opacity=".8" ${D.dat({s:6,n:6,hot:[]})}/>`;
    g += D.txt(412,228,'futuro além de t+τ: mascarado',{c:'t2',s:6,n:6,size:9.5});
    /* salto residual por cima da atenção e GRN ponto a ponto (só no futuro) */
    fut.forEach(c=>{ if (c.l){ g += D.edge([[c.x,190],[c.x,174]],{s:6,n:6,flow:false}); g += D.box({x:c.x-CW/2,y:150,w:CW,h:24,t:'GRN',s:6,n:6,fs:11.5,badge:false}); } });
    g += dots(166,6,6,fut);
    g += D.txt(318,160,'porta + GRN ponto a ponto',{c:'t2',a:'end',s:6,n:6,hot:[6],size:9.5});
    fut.forEach(c=>{ if (c.l) g += D.edge([[c.x,150],[c.x,112]],{s:7,n:7}); });
    g += B(46,190,6) + B(30,262,5) + B(30,334,4) + B(30,392,2);
    /* ---------- covariáveis estáticas ---------- */
    g += D.box({x:546,y:500,w:92,h:30,t:'s · id do cliente',s:0,n:0,fs:10.5,badge:false});
    g += D.edge([[592,500],[592,478]],{s:3,n:3});
    g += D.box({x:546,y:440,w:92,h:38,t:'4 × GRN',sub:'codificadores',s:3,n:3,fs:11.5,badge:false});
    g += D.edge([[626,440],[626,274],[600,274]],{s:3,n:3,flow:false});
    g += D.edge([[626,404],[600,404]],{s:3,n:3,flow:false}) + D.edge([[626,348],[600,348]],{s:3,n:3,flow:false});
    g += D.box({x:548,y:394,w:52,h:20,t:D.sb('c','s'),m:true,s:3,n:3,fs:12,badge:false});
    g += D.box({x:548,y:338,w:52,h:20,t:D.sb('c','c')+','+D.sb('c','h'),m:true,s:3,n:3,fs:10.5,badge:false});
    g += D.box({x:548,y:264,w:52,h:20,t:D.sb('c','e'),m:true,s:3,n:3,fs:12,badge:false});
    g += D.edge([[548,404],[507,404]],{s:3,n:3,dash:true,label:'pesos',lx:528,ly:398});
    g += D.edge([[548,274],[507,274]],{s:5,n:5,dash:true});
    g += D.edge([[572,358],[572,376],[34,376],[34,348],[49,348]],{s:3,n:3,dash:true});
    g += D.txt(592,544,'estáticas',{c:'tmb',s:0,n:0,hot:[0],size:10});
    g += B(546,440,3);
    /* chaves do tempo e legenda das fichas */
    g += D.brace({x1:46,x2:SPLIT-6,y:494,s:0,n:0,hot:[0],q:4}) + D.brace({x1:SPLIT+6,x2:508,y:494,s:0,n:0,hot:[0],q:4});
    g += D.txt(178,520,'passado · k = 168 h',{c:'tmb',s:0,n:0,hot:[0],size:10.5}) + D.txt(410,520,'futuro · τmax = 24 h',{c:'tmb',s:0,n:0,hot:[0],size:10.5});
    g += `<rect x="46" y="534" width="12" height="9" rx="2" fill="${HUE[0]}" ${D.dat({s:0,n:0,hot:[]})}/>` + D.txt(62,542,'observada (consumo)',{c:'t2',a:'start',s:0,n:0,size:10});
    g += `<rect x="196" y="534" width="12" height="9" rx="2" fill="${HUE[2]}" fill-opacity=".75" ${D.dat({s:0,n:0,hot:[]})}/>` + D.txt(212,542,'conhecida no futuro (hora, dia da semana)',{c:'t2',a:'start',s:0,n:0,size:10});
    g += B(30,452,0);
    /* ---------- zoom 1: GRN ---------- */
    g += D.plate({x:652,y:18,w:290,h:234,label:'GRN · REDE RESIDUAL COM PORTÃO',tw:240,s:1,n:1,hot:[1]});
    g += D.box({x:712,y:40,w:136,h:20,t:'LayerNorm',s:1,n:1,fs:11,badge:false});
    g += D.edge([[848,50],[930,50]],{s:1,n:1,label:'GRN(a, c)',lx:888,ly:44});
    g += D.op({x:780,y:76,r:9,t:'+',s:1,n:1,fs:13}); g += D.edge([[780,67],[780,60]],{s:1,n:1,flow:false});
    g += D.box({x:712,y:94,w:136,h:22,t:'GLU: σ(W₄γ) ⊙ W₅γ',s:1,n:1,fs:10.5,badge:false}); g += D.edge([[780,94],[780,85]],{s:1,n:1});
    g += D.txt(856,102,'porta σ ≈ 0',{c:'t2',a:'start',s:1,n:1,hot:[1],size:9.5}) + D.txt(856,114,'⇒ pula o bloco',{c:'t2',a:'start',s:1,n:1,hot:[1],size:9.5});
    g += D.box({x:712,y:128,w:136,h:22,t:'W₁ · dropout',s:1,n:1,fs:10.5,badge:false}); g += D.edge([[780,128],[780,116]],{s:1,n:1});
    g += D.box({x:712,y:162,w:136,h:22,t:'ELU',s:1,n:1,fs:11,badge:false}); g += D.edge([[780,162],[780,150]],{s:1,n:1});
    g += D.box({x:712,y:196,w:136,h:22,t:'W₂a + W₃c + b₂',s:1,n:1,fs:10.5,badge:false}); g += D.edge([[780,196],[780,184]],{s:1,n:1});
    g += D.op({x:752,y:236,r:9,t:'a',s:1,n:1,fs:12}) + D.op({x:808,y:236,r:9,t:'c',s:1,n:1,fs:12});
    g += D.edge([[752,227],[752,218]],{s:1,n:1}) + D.edge([[808,227],[808,218]],{s:1,n:1});
    g += D.edge([[743,236],[690,236],[690,76],[771,76]],{s:1,n:1,dash:true});
    g += `<g transform="rotate(-90 682 156)">${D.txt(682,156,'resíduo (a)',{c:'t2',s:1,n:1,hot:[1],size:9.5})}</g>`;
    g += D.txt(824,240,'contexto opcional',{c:'t2',a:'start',s:1,n:1,hot:[1],size:9});
    g += B(652,18,1);
    /* ---------- zoom 2: VSN ---------- */
    g += D.plate({x:652,y:264,w:290,h:160,label:'SELEÇÃO DE VARIÁVEIS (VSN)',tw:212,s:2,n:2,hot:[2]});
    const VX = [696,768,840], VV = [.557,.306,.137], VN = ['consumo','hora','dia sem.'];
    VX.forEach((x,i)=>{
      g += D.box({x:x-30,y:372,w:60,h:18,t:VN[i],s:2,n:2,fs:9.5,badge:false});
      g += D.edge([[x,372],[x,358]],{s:2,n:2,flow:false});
      g += D.box({x:x-22,y:338,w:44,h:20,t:'GRN',s:2,n:2,fs:10,badge:false});
      g += D.edge([[x,338],[x,321]],{s:2,n:2});
      g += D.op({x,y:312,r:9,t:'×',s:2,n:2,fs:12});
      g += `<rect class="gr" x="${x+14}" y="${(324-VV[i]*44).toFixed(1)}" width="9" height="${(VV[i]*44).toFixed(1)}" rx="2" fill="${HUE[2]}" ${D.dat({s:2,n:2,hot:[2]})}/>`;
      g += D.txt(x+18,334,'v'+'₁₂₃'[i],{c:'t2',s:2,n:2,size:9});
      g += D.edge([[x,303],[x,292]],{s:2,n:2,flow:false});
    });
    g += D.edge([[696,292],[898,292]],{s:2,n:2});
    g += D.op({x:910,y:292,r:10,t:'Σ',s:2,n:2,fs:12});
    g += D.txt(910,318,'ξ̃ₜ',{c:'tmb',s:2,n:2,hot:[2],size:11});
    g += D.txt(668,410,'v = softmax(GRN(Ξₜ, cₛ)) = 0,56 · 0,31 · 0,14',{c:'tm',a:'start',s:2,n:2,hot:[2],size:9.5});
    /* ---------- zoom 3: atenção interpretável ---------- */
    g += D.plate({x:652,y:436,w:290,h:124,label:'ATENÇÃO INTERPRETÁVEL',tw:178,s:6,n:6,hot:[6]});
    HEADS.forEach((M,h)=>{ const x0 = 668+h*56, y0 = 460;
      M.forEach((r,i)=>r.forEach((v,j)=>{ g += `<rect x="${x0+j*8}" y="${y0+i*8}" width="7.4" height="7.4" rx="1" fill="${j>i?'#e3e7ec':HUE[6]}" fill-opacity="${j>i?1:(.12+.88*v).toFixed(2)}" ${D.dat({s:6,n:6,hot:[]})}/>`; }));
      g += D.txt(x0+20,514,'A'+'₁₂₃₄'[h],{c:'tm',s:6,n:6,size:10}); });
    g += D.brace({x1:668,x2:892,y:520,s:6,n:6,hot:[6],q:4});
    g += D.txt(780,546,'Ã = média das cabeças · W_V compartilhado',{c:'tm',s:6,n:6,hot:[6],size:9.5});
    g += D.txt(916,478,'d_attn',{c:'t2',s:6,n:6,size:9}) + D.txt(916,490,'= 160/4',{c:'t2',s:6,n:6,size:9}) + D.txt(916,502,'= 40',{c:'t2',s:6,n:6,size:9});
    return g;
  },
  steps:[
    {t:'Três tipos de entrada', d:'$s,\\;y_{t-k:t},\\;x_{t-k:t+\\tau}$', cap:'O TFT separa as entradas pelo que se sabe sobre elas: <b>estáticas</b> (static covariates), como o id do cliente; <b>observadas</b> só no passado, como o próprio consumo; e <b>conhecidas no futuro</b> (known future inputs), como hora e dia da semana. Na base Electricity do artigo, olha 168 h para trás (k) e prevê 24 h à frente (τmax) de uma vez.',
      sym:[['s','covariáveis estáticas'],['y_{t-k:t},\\,z_{t-k:t}','alvo e entradas observadas no passado'],['x_{t-k:t+\\tau}','entradas conhecidas, passado e futuro'],['k,\\;\\tau_{max}','retrospecto e horizonte']], ex:'k=168\\ \\text{h},\\;\\tau_{max}=24\\ \\text{h}\\;\\Rightarrow\\;192\\ \\text{posições no tempo}'},
    {t:'GRN com portão', d:'$\\mathrm{GRN}(a,c)$', cap:'O bloco básico é a <b>rede residual com portão</b> (gated residual network): duas camadas densas com ELU e, na saída, uma unidade linear com portão (GLU, gated linear unit). Se o portão σ fica perto de zero, o bloco inteiro é pulado e só o resíduo passa: a rede decide quanto processamento não linear cada entrada merece.',
      sym:[['a','entrada principal'],['c','contexto opcional (estático)'],['\\sigma(\\cdot)','sigmoide do portão'],['\\odot','produto elemento a elemento']], ex:'\\sigma(-4)\\approx0{,}018\\;\\Rightarrow\\;\\mathrm{GRN}(a)\\approx\\mathrm{LayerNorm}(a)'},
    {t:'Seleção de variáveis', d:'$v_{\\chi_t}=\\mathrm{Softmax}(\\cdot)$', cap:'Em cada instante, uma <b>rede de seleção de variáveis</b> (variable selection network) transforma cada entrada com sua própria GRN e as combina com pesos de uma softmax, que também enxerga o contexto estático. Os pesos dizem quanto cada variável contribui; no conjunto de teste, viram um ranking de importância.',
      sym:[['\\xi^{(j)}_t','entrada j no instante t'],['v^{(j)}_{\\chi_t}','peso da variável j'],['c_s','contexto estático da seleção']], ex:'\\mathrm{softmax}(1{,}2;\\,0{,}6;\\,-0{,}2)=(0{,}56;\\,0{,}31;\\,0{,}14)'},
    {t:'Codificadores estáticos', d:'$c_s,\\,c_e,\\,c_c,\\,c_h$', cap:'Quatro GRNs separadas codificam as covariáveis estáticas em quatro <b>vetores de contexto</b>: c<sub>s</sub> condiciona a seleção de variáveis, c<sub>c</sub> e c<sub>h</sub> inicializam a célula e o estado oculto do LSTM, e c<sub>e</sub> enriquece as representações temporais. É assim que o id de uma série muda o comportamento do modelo inteiro.',
      sym:[['\\zeta','estáticas já selecionadas pela VSN estática'],['c_c,\\;c_h','estado inicial do LSTM'],['c_e','contexto de enriquecimento']]},
    {t:'LSTM codificador–decodificador', d:'$\\phi(t,n)$', cap:'Um <b>LSTM codificador–decodificador</b> (sequence-to-sequence) percorre as 168 posições passadas e segue pelas 24 futuras, alimentado só pelas entradas conhecidas. Ele faz o processamento local, ordenado no tempo, e substitui a codificação posicional do Transformer. Uma porta GLU com Add & Norm pula a camada recorrente quando ela não ajuda.',
      sym:[['\\phi(t,n)','saída do LSTM na posição n'],['\\tilde\\xi_{t+n}','entrada já selecionada'],['\\tilde\\phi(t,n)','saída após porta e normalização']], ex:'d_{model}=160\\ \\text{(Electricity)}'},
    {t:'Enriquecimento estático', d:'$\\theta=\\mathrm{GRN}(\\tilde\\phi,c_e)$', cap:'Antes da atenção, cada posição passa por uma GRN que recebe o contexto c<sub>e</sub> (static enrichment): a mesma hora do dia pode significar coisas diferentes para clientes diferentes, e é aqui que essa diferença entra nas representações temporais.',
      sym:[['\\theta(t,n)','representação enriquecida'],['c_e','contexto estático de enriquecimento']]},
    {t:'Atenção interpretável', d:'$\\tilde H=\\tilde A\\,V W_V$', cap:'Uma <b>atenção multicabeça interpretável</b> (interpretable multi-head attention) liga cada posição futura às passadas e capta dependências longas, como o mesmo horário da semana anterior. A diferença para o Transformer: todas as cabeças <b>compartilham</b> a matriz de valores W<sub>V</sub>, então a média das cabeças é uma única matriz de atenção legível. A máscara causal impede olhar o futuro; depois vêm porta, Add & Norm e uma GRN ponto a ponto.',
      sym:[['A_h(Q,K)','pesos da cabeça h'],['\\tilde A','média das cabeças'],['W_V','matriz de valores compartilhada'],['m_H','número de cabeças']], ex:'d_{attn}=d_{model}/m_H=160/4=40', ms:5600},
    {t:'Saída em quantis', d:'$\\hat y(q,t,\\tau)$', cap:'Uma camada linear final emite, para cada horizonte τ de 1 a 24, três <b>quantis</b> ao mesmo tempo: 10%, 50% e 90%. O treino minimiza a perda quantílica (quantile loss) somada sobre os quantis e horizontes; o resultado é um leque de previsão, não um número só.',
      sym:[['q\\in\\{0{,}1;\\,0{,}5;\\,0{,}9\\}','quantis previstos'],['\\mathrm{QL}','perda quantílica (pinball)']], ex:'y=100:\\;\\hat y_{0,9}=90\\Rightarrow\\mathrm{QL}=0{,}9\\cdot10=9;\\;\\;\\hat y_{0,9}=110\\Rightarrow0{,}1\\cdot10=1', ms:5400}
  ],
  fm:[
    {n:0, tex:'\\hat y_i(q,t,\\tau)=f_q\\big(\\tau,\\;y_{i,t-k:t},\\;z_{i,t-k:t},\\;x_{i,t-k:t+\\tau},\\;s_i\\big)', lbl:'previsão do quantil q, τ passos à frente'},
    {n:1, tex:'\\mathrm{GRN}(a,c)=\\mathrm{LayerNorm}\\big(a+\\mathrm{GLU}(\\eta_1)\\big),\\;\\eta_1=W_1\\eta_2+b_1,\\;\\eta_2=\\mathrm{ELU}(W_2a+W_3c+b_2)', lbl:'rede residual com portão'},
    {n:1, tex:'\\mathrm{GLU}(\\gamma)=\\sigma(W_4\\gamma+b_4)\\odot(W_5\\gamma+b_5)', lbl:'unidade linear com portão'},
    {n:2, tex:'v_{\\chi_t}=\\mathrm{Softmax}\\big(\\mathrm{GRN}_v(\\Xi_t,c_s)\\big),\\quad \\tilde\\xi_t=\\sum_j v^{(j)}_{\\chi_t}\\,\\mathrm{GRN}_{\\xi(j)}\\big(\\xi^{(j)}_t\\big)', lbl:'seleção de variáveis'},
    {n:4, tex:'\\tilde\\phi(t,n)=\\mathrm{LayerNorm}\\big(\\tilde\\xi_{t+n}+\\mathrm{GLU}(\\phi(t,n))\\big)', lbl:'porta sobre o LSTM, iniciado com c_c e c_h'},
    {n:5, tex:'\\theta(t,n)=\\mathrm{GRN}_\\theta\\big(\\tilde\\phi(t,n),\\,c_e\\big)', lbl:'enriquecimento estático'},
    {n:6, tex:'\\tilde H=\\Big\\{\\tfrac{1}{m_H}\\sum_{h=1}^{m_H}A\\big(QW_Q^{(h)},KW_K^{(h)}\\big)\\Big\\}\\,V W_V,\\;\\; \\text{saída}=\\tilde H W_H', lbl:'atenção multicabeça interpretável: valores V W_V compartilhados entre as cabeças'},
    {n:7, tex:'\\mathrm{QL}(y,\\hat y,q)=\\max\\big(q(y-\\hat y),\\,(1-q)(\\hat y-y)\\big),\\quad q\\in\\{0{,}1;\\,0{,}5;\\,0{,}9\\}', lbl:'perda quantílica'}
  ],
  charts:[
    {name:'Leque de quantis', prov:'sim', note:'<b>Ilustração simulada</b>: carga horária sintética com ciclo diário e semanal, 168 h de retrospecto e 24 h de horizonte, como no Electricity. A mediana segue o padrão da semana anterior e a faixa P10–P90 alarga com o horizonte. Não é a saída de um TFT treinado. Passe o mouse para ver os quantis.',
      fn: api => {
        const {ctx} = api, K = 168, TAU = 24, r = api.rng(11);
        const base = h=>{ const hod = ((h%24)+24)%24, dow = Math.floor(((h+24*7*4)%(24*7))/24); return 100+38*Math.exp(-((hod-14)**2)/18)+16*Math.exp(-((hod-8)**2)/6)-(dow>=5?22:0); };
        const ys = []; for (let h=-K;h<TAU;h++) ys.push(base(h)+(h<0?3:4+1.1*(h+1))*api.gauss(r));   /* no futuro, o ruído cresce com o horizonte, como a faixa */
        const hs = ys.map((_,i)=>i-K);
        const p50 = h=>base(h), w = h=>(4+1.1*h)*1.2816;
        const q = {10:[],50:[],90:[]}; for (let h=1;h<=TAU;h++){ q[10].push([h,p50(h)-w(h)]); q[50].push([h,p50(h)]); q[90].push([h,p50(h)+w(h)]); }
        const cover = (()=>{ let c = 0; for (let h=1;h<=TAU;h++){ const y = ys[K+h-1]; if (y>=p50(h)-w(h) && y<=p50(h)+w(h)) c++; } return c; })();
        api.legend([{name:'observado', col:'#8a96a3', type:'ln'},{name:'P50 (mediana)', col:DL.SER[0], type:'ln'},{name:'faixa P10–P90', col:DL.SER[0], type:'area'}]);
        api.table(['h','observado','P10','P50','P90'], hs.filter(h=>h>0||h%12===0).map(h=>{ const y = ys[h+K]; return h>0 ? [String(h), api.nf(y,1), api.nf(p50(h)-w(h),1), api.nf(p50(h),1), api.nf(p50(h)+w(h),1)] : [String(h), api.nf(y,1), '—','—','—']; }));
        const F = api.frame({l:44, r:10, t:22, b:28, xmin:-K, xmax:TAU, ymin:40, ymax:200, xt:[-168,-120,-72,-24,0,24], yt:[50,100,150,200], xf:v=>v>0?'+'+v:String(v), yf:v=>String(v), xl:'horas em relação a t', yl:'carga (sim.)'});
        const t0 = api.now(); let hx = null;
        function draw(){
          const u = api.STILL ? 9 : (api.now()-t0)/1000, P = (a,d)=>api.clamp((u-a)/d);
          api.clear(); const xo = F.X(0); ctx.save(); ctx.fillStyle = '#eef2f6'; ctx.fillRect(xo, F.y0, F.x1-xo, F.y1-F.y0); ctx.restore(); F.draw();
          api.line(F, hs.filter(h=>h<=0).map(h=>[h,ys[h+K]]), {col:'#8a96a3', w:1.3, prog:P(0,1.6)});
          const pf = P(1.8,1.6), n = Math.max(1, Math.round(pf*TAU));
          if (u>1.8){ ctx.save(); ctx.globalAlpha = .18; ctx.fillStyle = DL.SER[0]; ctx.beginPath(); ctx.moveTo(F.X(0), F.Y(p50(0)));
            for (let h=1;h<=n;h++) ctx.lineTo(F.X(h), F.Y(p50(h)+w(h))); for (let h=n;h>=1;h--) ctx.lineTo(F.X(h), F.Y(p50(h)-w(h))); ctx.closePath(); ctx.fill(); ctx.restore();
            api.line(F, [[0,p50(0)]].concat(q[50].slice(0,n)), {col:DL.SER[0], w:2.2}); }
          api.line(F, hs.filter(h=>h>=0).map(h=>[h,ys[h+K]]), {col:'#8a96a3', w:1.3, dash:[4,3], prog:P(3.6,1)});
          ctx.save(); ctx.strokeStyle = '#9aa7b5'; ctx.setLineDash([3,3]); ctx.beginPath(); ctx.moveTo(xo+.5, F.y0); ctx.lineTo(xo+.5, F.y1); ctx.stroke(); ctx.restore();
          api.text('retrospecto k = 168 h', F.X(-84), 14, {size:10.5, col:DL.TOK.t2, align:'center'}); api.text('τ = 1…24', F.X(12), 14, {size:10.5, col:DL.TOK.t2, align:'center'});
          if (u>4.7) api.text(`observado dentro de P10–P90: ${cover}/24 h`, F.x1-4, F.y0+14, {size:10.5, col:DL.TOK.t1, weight:700, align:'right'});
          if (hx!=null && hx>0){ ctx.save(); ctx.strokeStyle = '#9aa7b5'; ctx.beginPath(); ctx.moveTo(F.X(hx)+.5, F.y0); ctx.lineTo(F.X(hx)+.5, F.y1); ctx.stroke(); ctx.restore();
            [p50(hx)-w(hx), p50(hx), p50(hx)+w(hx)].forEach(v=>api.dot(F.X(hx), F.Y(v), 3.2, DL.SER[0])); api.dot(F.X(hx), F.Y(ys[hx+K-1+1]), 3.2, '#8a96a3'); }
          return u < 5.2 || hx!=null;
        }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null || x<F.X(1)-4 || x>F.x1){ hx = null; api.untip(); draw(); return; } hx = Math.max(1, Math.min(TAU, Math.round(F.IX(x)))); draw();
          api.tip(`<b>t + ${hx} h</b><br>P90: ${api.nf(p50(hx)+w(hx),1)}<br>P50: ${api.nf(p50(hx),1)}<br>P10: ${api.nf(p50(hx)-w(hx),1)}<br>observado: ${api.nf(ys[hx+K],1)}`, x, y); });
        return {};
      }},
    {name:'Importância (VSN)', prov:'sim', note:'<b>Valores simulados</b> com a forma das tabelas de importância do artigo: média dos pesos v da VSN sobre o conjunto de teste, por variável, no codificador (passado) e no decodificador (futuro). O consumo passado não existe no futuro, por isso tem peso zero no decodificador. Os números do artigo para Electricity não estão reproduzidos aqui.',
      fn: api => {
        const cats = ['consumo passado (alvo)','hora do dia','dia da semana','índice de tempo'];
        const enc = [.47,.28,.15,.10], dec = [0,.52,.31,.17];
        const r = DL.C.bars({cats, series:[{name:'codificador (passado)', vals:enc, col:DL.SER[0]},{name:'decodificador (futuro)', vals:dec, col:DL.SER[2]}], min:0, max:.6, dec:2, xl:'peso médio v (soma 1 em cada lado)', catHead:'Variável', axf:v=>api.nf(v,1)})(api);
        api.table(['Variável','Codificador','Decodificador'], cats.map((c,i)=>[c, api.nf(enc[i],2), i?api.nf(dec[i],2):'— (desconhecido no futuro)']));
        return r;
      }},
    {name:'Atenção × defasagem', prov:'sim', note:'<b>Padrão simulado</b>: peso médio de atenção da previsão de 1 passo sobre as 168 h anteriores. O artigo relata que, na Electricity, a atenção direta a dias anteriores ajuda a captar a sazonalidade diária; aqui isso aparece como picos a cada 24 h, mais fortes nos dias recentes, e, por hipótese desta ilustração, um pico maior em −168 h (mesmo horário da semana passada). Não são pesos de um modelo treinado.',
      fn: api => {
        const {ctx} = api, pts = ALAG.map((v,i)=>[-(i+1), v]);
        const top = ALAG.map((v,i)=>[i+1,v]).sort((a,b)=>b[1]-a[1]).slice(0,4).map(p=>p[0]).sort((a,b)=>a-b);
        api.legend([{name:'peso médio α (sim.)', col:DL.SER[3], type:'ln'}]);
        api.table(['defasagem (h)','α médio'], ALAG.map((v,i)=>[String(-(i+1)), api.nf(v,4)]).filter((_,i)=>(i+1)%6===0||top.includes(i+1)));
        const F = api.frame({l:48, r:12, t:22, b:30, xmin:-170, xmax:0, ymin:0, ymax:Math.ceil(Math.max(...ALAG)*1.18*100)/100, xt:[-168,-144,-120,-96,-72,-48,-24,0], yt:[0,.01,.02,.03,.04,.05].filter(v=>v<=Math.max(...ALAG)*1.18), xf:v=>String(v), yf:v=>api.nf(v,2), xl:'posição no passado (h antes de t+1)', yl:'α médio'});
        const t0 = api.now(); let hx = null;
        function draw(){
          const u = api.STILL ? 9 : (api.now()-t0)/1000, p = api.clamp(u/2.4);
          api.clear(); F.draw();
          ctx.save(); ctx.globalAlpha = .14; ctx.fillStyle = DL.SER[3]; ctx.beginPath(); ctx.moveTo(F.X(-1), F.Y(0)); const n = Math.max(2, Math.round(p*168));
          for (let i=0;i<n;i++) ctx.lineTo(F.X(pts[i][0]), F.Y(pts[i][1])); ctx.lineTo(F.X(pts[n-1][0]), F.Y(0)); ctx.closePath(); ctx.fill(); ctx.restore();
          api.line(F, pts.slice(0,n), {col:DL.SER[3], w:1.8});
          if (u>2.6){ [[-24,'−24 h: ontem'],[-168,'−168 h: semana passada']].forEach(([x,l],i)=>{ api.dot(F.X(x), F.Y(ALAG[-x-1]), 4, DL.SER[3]); api.text(l, F.X(x)+(i?6:-6), F.Y(ALAG[-x-1])-8, {size:10.5, col:DL.TOK.t1, weight:700, align:i?'left':'right'}); }); }
          if (hx!=null){ ctx.save(); ctx.strokeStyle = '#9aa7b5'; ctx.beginPath(); ctx.moveTo(F.X(hx)+.5, F.y0); ctx.lineTo(F.X(hx)+.5, F.y1); ctx.stroke(); ctx.restore(); api.dot(F.X(hx), F.Y(ALAG[-hx-1]), 3.5, DL.SER[3]); }
          return u < 3 || hx!=null;
        }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null || x<F.x0 || x>F.x1){ hx = null; api.untip(); draw(); return; } hx = Math.max(-168, Math.min(-1, Math.round(F.IX(x)))); draw();
          api.tip(`<b>${hx} h</b> (${-hx%24===0?'mesmo horário, '+(-hx/24)+' dia(s) antes':'hora do dia '+((24+(hx%24))%24)+' h antes'})<br>α médio: ${api.nf(ALAG[-hx-1],4)}`, x, y); });
        return {};
      }},
    {name:'q-Risk P50', prov:'paper', note:'q-Risk P50 (perda quantílica normalizada; menor é melhor) no teste de Electricity e Traffic, Tabela 2 de Lim et al. (2021). O TFT tem o menor erro nas duas bases; em P90 na Electricity também lidera (0,027 contra 0,034 do ConvTrans).',
      fn: api => {
        const cats = ['ARIMA','ETS','TRMF','DeepAR','DSSM','ConvTrans','Seq2Seq','MQRNN','TFT'];
        const el = [.154,.102,.084,.075,.083,.059,.067,.077,.055], tr = [.223,.236,.186,.161,.167,.122,.105,.117,.095];
        const r = DL.C.bars({cats, series:[{name:'Electricity', vals:el, col:DL.SER[0]},{name:'Traffic', vals:tr, col:DL.SER[1]}], min:0, max:.25, dec:3, hl:[8], xl:'q-Risk P50 (menor é melhor)', catHead:'Método', axf:v=>api.nf(v,2)})(api);
        api.table(['Método','Electricity P50','Traffic P50'], cats.map((c,i)=>[c, api.nf(el[i],3), api.nf(tr[i],3)]));
        return r;
      }}
  ],
  cards:{
    oque:'Modelo de atenção para <b>previsão multi-horizonte</b> que combina covariáveis estáticas, histórico observado e entradas futuras conhecidas, com portões, seleção de variáveis, um LSTM local e uma atenção interpretável, emitindo <b>quantis</b>.',
    intuicao:'Um analista que primeiro decide quais informações olhar (seleção de variáveis), lê a semana recente em ordem (LSTM), procura no passado os momentos parecidos (atenção) e entrega uma faixa, não um ponto: “amanhã às 14 h, entre 120 e 150, mais provável 135”.',
    quando:'Demanda e energia com calendário conhecido, vendas com promoções planejadas, tráfego: problemas com muitas séries relacionadas, covariáveis de tipos diferentes e necessidade de intervalos. Foi um dos modelos comparados na dissertação do autor sobre previsão horária de carga industrial.',
    limite:'Muitos hiperparâmetros e mais custo de treino que N-BEATS ou modelos de árvore; precisa de bastante histórico; os pesos de atenção e de seleção indicam associação, não causalidade.',
    custo:'Electricity no artigo: k = 168, τmax = 24, estado 160, 4 cabeças, dropout 0,1. A atenção é quadrática nas k + τ posições; o LSTM é sequencial no tempo.'
  },
  refs:[
    {k:'paper', t:'Lim, B.; Arık, S. Ö.; Loeff, N.; Pfister, T. (2021). Temporal Fusion Transformers for interpretable multi-horizon time series forecasting. International Journal of Forecasting, 37(4), 1748–1764.', u:'https://doi.org/10.1016/j.ijforecast.2021.03.012'},
    {k:'paper', t:'Lim, B. et al. (2019). Temporal Fusion Transformers… arXiv:1912.09363 (versão aberta).', u:'https://arxiv.org/abs/1912.09363'},
    {k:'paper', t:'Vaswani, A. et al. (2017). Attention is all you need. NeurIPS. arXiv:1706.03762.', u:'https://arxiv.org/abs/1706.03762'},
    {k:'paper', t:'Dauphin, Y. N.; Fan, A.; Auli, M.; Grangier, D. (2017). Language modeling with gated convolutional networks (GLU). ICML. arXiv:1612.08083.', u:'https://arxiv.org/abs/1612.08083'},
    {k:'read', t:'Google Research — Interpretable deep learning for time series forecasting.', u:'https://research.google/blog/interpretable-deep-learning-for-time-series-forecasting/'},
    {k:'soft', t:'google-research/tft — código oficial.', u:'https://github.com/google-research/google-research/tree/master/tft'},
    {k:'soft', t:'PyTorch Forecasting — TemporalFusionTransformer.', u:'https://github.com/sktime/pytorch-forecasting'}
  ],
  books:[['joseph','Arquiteturas profundas especializadas para previsão (TFT)'],['prince','Cap. 12 — Transformers'],['d2l','Cap. 11 — Attention Mechanisms and Transformers'],['chollet','Cap. 10 — Deep learning for timeseries']]
});
})();
