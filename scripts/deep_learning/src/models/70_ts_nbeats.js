/* N-BEATS — Oreshkin, Carpov, Chapados & Bengio (arXiv 2019; ICLR 2020).
   Diagrama em três níveis como a Fig. 1 do artigo: bloco, pilha (resíduo duplo) e modelo (pilhas interpretáveis). */
(function(){
/* série sintética do diagrama: tendência quadrática + sazonalidade de período 12; retrospecto 3H, horizonte H = 24 */
const H = 24, LB = 3*H, NT = LB+H;
const tr = t=>.45+.0062*t+.00004*t*t, se = t=>.2*Math.sin(2*Math.PI*t/12)+.07*Math.sin(4*Math.PI*t/12+1);
const noise = (()=>{ const r = DL.util.rng(4); return Array.from({length:NT},()=>.035*DL.util.gauss(r)); })();
const Y = Array.from({length:NT},(_,t)=>tr(t)+se(t)+noise[t]);
const PX = t=>40+t*(600/LB), PY = v=>146-v*58;
const path = (f,a,b)=>'M'+Array.from({length:b-a+1},(_,i)=>`${PX(a+i).toFixed(1)} ${PY(f(a+i)).toFixed(1)}`).join(' L');

DL.model({
  id:'nbeats', name:'N-BEATS', full:'Neural Basis Expansion Analysis for Time Series', year:2019,
  authors:'Boris N. Oreshkin, Dmitri Carpov, Nicolas Chapados & Yoshua Bengio', venue:'ICLR 2020',
  fam:'ts', tipo:'sup', apps:['ts'], parent:'mlp',
  summary:'Previsão univariada só com camadas totalmente conectadas: cada bloco prevê coeficientes de uma expansão em bases, devolve o que explicou do passado (backcast) e passa adiante só o resíduo. Venceu o vencedor da competição M4 sem nenhum componente específico de séries temporais.',
  diaTitle:'bloco, pilha com resíduo duplo e modelo interpretável',
  vb:'0 0 960 566',
  legend:['box','op','edge'],
  diagram: D => {
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    let g = '';
    /* ---------- série: retrospecto e horizonte ---------- */
    g += D.plate({x:18,y:30,w:924,h:128,label:'SÉRIE · RETROSPECTO nH E HORIZONTE H',tw:270,s:0,n:0,hot:[0,5,6]});
    g += `<rect x="${PX(LB)}" y="44" width="${PX(NT-1)-PX(LB)}" height="106" fill="#eef2f6" ${D.dat({s:0,n:0,hot:[]})}/>`;
    g += D.curve(path(t=>Y[t],0,LB),{s:0,n:0,hot:[0],col:'#6f7f90',w:1.8});
    g += D.curve(path(t=>Y[t],LB,NT-1),{s:0,n:0,hot:[0],col:'#b7c2ce',w:1.6,c:'dash'});
    g += `<line x1="${PX(LB)}" y1="44" x2="${PX(LB)}" y2="150" stroke="#9aa7b5" stroke-dasharray="3 3" ${D.dat({s:0,n:0,hot:[]})}/>`;
    g += D.brace({x1:PX(0),x2:PX(LB)-4,y:46,up:true,s:0,n:0,hot:[0],q:4});
    g += D.txt(PX(LB)-8,62,'x ∈ '+D.sb('ℝ','','nH')+' · retrospecto (aqui n = 3)',{c:'tm',a:'end',s:0,n:0,hot:[0],size:10.5});
    g += D.txt(PX(LB)+8,62,'ŷ ∈ ℝᴴ · horizonte',{c:'tm',a:'start',s:0,n:0,hot:[0],size:10.5});
    g += D.curve(path(t=>tr(t)+se(t),LB,NT-1),{s:5,n:5,hot:[5,6],w:2.4});
    g += D.curve(path(tr,0,NT-1),{s:6,n:6,hot:[6],w:2.2,c:'dash'});
    g += D.txt(PX(NT-1),138,'— previsão ŷ',{c:'tmb',a:'end',s:5,n:5,hot:[5],size:10.5}) + D.txt(PX(NT-1)-92,138,'-- tendência',{c:'tmb',a:'end',s:6,n:6,hot:[6],size:10.5});
    g += B(30,58,0);
    /* ---------- nível 1: bloco ---------- */
    g += D.plate({x:18,y:178,w:440,h:374,label:'BLOCO ℓ',tw:70,s:1,n:1,hot:[1,2,3]});
    g += D.box({x:46,y:200,w:100,h:34,t:D.sb('x','ℓ'),m:true,fs:17,s:1,n:1,badge:false});
    g += B(46,200,1);
    const fcY = [252,292,332,372];
    g += D.edge([[96,234],[96,252]],{s:1,n:1,flow:false});
    fcY.forEach((y,i)=>{ g += D.box({x:36,y,w:120,h:28,t:`FC${'₁₂₃₄'[i]} + ReLU`,s:1,n:1,fs:12,badge:false}); if (i<3) g += D.edge([[96,y+28],[96,y+40]],{s:1,n:1,flow:false}); });
    g += D.brace({y1:252,y2:400,x:162,s:1,n:1,hot:[1],q:6,label:'4 camadas'});
    g += D.txt(180,346,'largura 512',{c:'tm',a:'start',s:1,n:1,hot:[1],size:10});
    g += D.edge([[96,400],[96,414],[66,414],[66,430]],{s:2,n:2}) + D.edge([[96,400],[96,414],[148,414],[148,430]],{s:2,n:2});
    g += D.box({x:36,y:430,w:60,h:34,t:'θ'+'<tspan dy="-5" font-size="70%">b</tspan>',m:true,fs:17,s:2,n:2,badge:false});
    g += D.box({x:118,y:430,w:60,h:34,t:'θ'+'<tspan dy="-5" font-size="70%">f</tspan>',m:true,fs:17,s:2,n:2,badge:false});
    g += B(36,430,2);
    g += D.edge([[66,464],[66,484]],{s:3,n:3}) + D.edge([[148,464],[148,484]],{s:3,n:3});
    g += D.box({x:36,y:484,w:60,h:34,t:'g'+'<tspan dy="-5" font-size="70%">b</tspan>',m:true,fs:17,s:3,n:3,badge:false});
    g += D.box({x:118,y:484,w:60,h:34,t:'g'+'<tspan dy="-5" font-size="70%">f</tspan>',m:true,fs:17,s:3,n:3,badge:false});
    g += D.txt(66,538,'backcast x̂ℓ',{c:'tmb',s:3,n:3,hot:[3],size:11}) + D.txt(150,538,'forecast ŷℓ',{c:'tmb',s:3,n:3,hot:[3],size:11});
    g += D.edge([[178,501],[214,501]],{s:3,n:3});
    /* expansão em bases: θ × vetores de base → soma */
    const bx0 = 226, bw = 64;
    g += D.txt(330,210,'expansão em bases (ex.: tendência, p = 2)',{c:'t2',s:3,n:3,hot:[3],size:10.5});
    const TH = [.55,.9,.6], BAS = [t=>1, t=>t, t=>t*t], BL = ['1','t','t²'];
    TH.forEach((th,i)=>{ const x = bx0+i*(bw+14), y0 = 226;
      g += `<g ${D.dat({s:3,n:3,hot:[]})}><rect x="${x}" y="${y0}" width="${bw}" height="52" rx="4" fill="#fff" stroke="#c6d1dd"/></g>`;
      g += D.curve('M'+Array.from({length:21},(_,q)=>{ const t = q/20; return `${(x+4+t*(bw-8)).toFixed(1)} ${(y0+46-BAS[i](t)*36).toFixed(1)}`; }).join(' L'),{s:3,n:3,hot:[3],w:1.8});
      g += D.txt(x+bw/2,y0+68,'× θ'+'₀₁₂'[i]+' · v = '+BL[i],{c:'tm',s:3,n:3,hot:[3],size:10});
      g += `<rect class="gr" x="${x+bw/2-7}" y="${(y0+130-th*40).toFixed(1)}" width="14" height="${(th*40).toFixed(1)}" rx="2" fill="var(--bc)" fill-opacity=".8" ${D.dat({s:3,n:3})}/>`;
      g += D.txt(x+bw/2,y0+146,'θ'+'₀₁₂'[i]+' = '+DL.util.nf(th,2),{c:'tm',s:3,n:3,hot:[3],size:10}); });
    g += `<line x1="${bx0}" y1="356" x2="${bx0+3*bw+28}" y2="356" stroke="#c3ccd6" ${D.dat({s:3,n:3,hot:[]})}/>`;
    g += D.op({x:330,y:396,r:13,t:'Σ',s:3,n:3,fs:14});
    g += D.edge([[330,409],[330,430]],{s:3,n:3,flow:false});
    g += D.curve('M262 486 C300 478 340 462 400 432',{s:3,n:3,hot:[3],w:2.4});
    g += `<g ${D.dat({s:3,n:3,hot:[]})}><rect x="252" y="428" width="160" height="66" rx="4" fill="none" stroke="#c6d1dd"/></g>`;
    g += D.txt(332,512,'ŷℓ = Σᵢ θᵢ vᵢ',{c:'tmb',s:3,n:3,hot:[3]});
    g += D.txt(332,530,'genérico: V aprendido · interpretável: V fixo',{c:'t2',s:3,n:3,hot:[3],size:10});
    g += B(226,226,3);
    /* ---------- nível 2: pilha com resíduo duplo ---------- */
    g += D.plate({x:474,y:178,w:250,h:374,label:'PILHA · RESÍDUO DUPLO',tw:160,s:4,n:4,hot:[4,5]});
    g += D.box({x:510,y:198,w:110,h:30,t:'entrada da pilha',s:4,n:4,fs:12,badge:false});
    const blk = [[510,248,'Bloco 1'],[510,338,'Bloco 2'],[510,448,'Bloco K']];
    blk.forEach(([x,y,t],i)=>{ g += D.box({x,y,w:110,h:36,t,s:4,n:4,fs:13,badge:false}); });
    g += D.edge([[565,228],[565,248]],{s:4,n:4,flow:false});
    g += D.edge([[565,284],[565,304]],{s:4,n:4,label:'x̂₁',lx:574,ly:298,la:'start'});
    g += D.op({x:565,y:316,r:11,t:'−',s:4,n:4,fs:16});
    g += D.edge([[510,213],[492,213],[492,316],[554,316]],{s:4,n:4,dash:true,label:'x₁',lx:500,ly:268,la:'start'});
    g += D.edge([[565,327],[565,338]],{s:4,n:4,flow:false});
    g += D.edge([[565,374],[565,394]],{s:4,n:4,label:'x̂₂',lx:574,ly:388,la:'start'});
    g += D.op({x:565,y:406,r:11,t:'−',s:4,n:4,fs:16});
    g += D.edge([[565,322],[492,322],[492,406],[554,406]],{s:4,n:4,dash:true,label:'x₂',lx:500,ly:362,la:'start'});
    g += D.txt(565,434,'⋮',{c:'t1',s:4,n:4,size:15});
    g += D.edge([[565,484],[565,520]],{s:4,n:4,label:'resíduo → próxima pilha',lx:556,ly:512,la:'end'});
    g += B(474,178,4);
    /* soma das previsões parciais */
    const ys = [266,356,466];
    ys.forEach((y,i)=>{ g += D.edge([[620,y],[676,y]],{s:5,n:5,label:'ŷ'+'₁₂ₖ'[i],lx:648,ly:y-6}); g += D.op({x:688,y,r:11,t:'+',s:5,n:5,fs:15}); if (i<2) g += D.edge([[688,y+11],[688,ys[i+1]-11]],{s:5,n:5,flow:false}); });
    g += D.edge([[688,477],[688,530]],{s:5,n:5});
    g += D.txt(678,540,'previsão da pilha',{c:'tmb',a:'end',s:5,n:5,hot:[5],size:10.5});
    g += B(700,250,5);
    /* ---------- nível 3: modelo ---------- */
    g += D.plate({x:740,y:178,w:202,h:374,label:'MODELO',tw:68,s:5,n:5,hot:[5,6]});
    g += D.box({x:756,y:212,w:170,h:48,t:'Pilha 1 · tendência',sub:'T = [1, t, t²]',s:6,n:6,fs:12.5,badge:false});
    g += D.box({x:756,y:298,w:170,h:48,t:'Pilha 2 · sazonalidade',sub:'S = [cos 2πit, sen 2πit]',s:6,n:6,fs:12.5,badge:false});
    g += D.box({x:756,y:384,w:170,h:40,t:'genérico: 30 pilhas',sub:'1 bloco cada, V aprendido',s:5,n:5,fs:12,c:'ghost',badge:false});
    g += D.edge([[800,260],[800,298]],{s:6,n:6,label:'resíduo',lx:806,ly:284,la:'start'});
    g += D.edge([[900,260],[900,282],[920,282]],{s:6,n:6,flow:false}) + D.edge([[900,346],[900,368],[920,368]],{s:6,n:6,flow:false});
    g += D.edge([[920,282],[920,470],[862,470]],{s:6,n:6,label:'ŷᵀ + ŷˢ',lx:916,ly:456,la:'end'});
    g += D.op({x:850,y:470,r:12,t:'Σ',s:5,n:5,fs:13});
    g += D.edge([[850,482],[850,506]],{s:5,n:5});
    g += D.box({x:790,y:506,w:120,h:32,t:'previsão global ŷ',s:5,n:5,fs:12,badge:false});
    g += B(756,212,6);
    return g;
  },
  steps:[
    {t:'Retrospecto e horizonte', d:'$x\\in\\mathbb{R}^{nH}\\to\\hat y\\in\\mathbb{R}^{H}$', cap:'O modelo recebe uma janela de retrospecto (lookback) com as últimas nH observações, n entre 2 e 7, e devolve as H seguintes de uma vez (previsão multi-horizonte direta). Não há covariáveis, calendário nem escalonamento: só a própria série.',
      sym:[['H','horizonte de previsão'],['n\\in\\{2,\\dots,7\\}','tamanho do retrospecto em múltiplos de H'],['x,\\;\\hat y','entrada e saída']], ex:'H=18\\ \\text{(mensal no M4)}\\;\\Rightarrow\\;nH\\in\\{36,\\dots,126\\}'},
    {t:'Quatro camadas FC', d:'4 × FC + ReLU', cap:'O núcleo de cada bloco é uma pilha de <b>quatro camadas totalmente conectadas</b> com ReLU (512 unidades na versão genérica). É um MLP comum: nada de recorrência, convolução ou atenção.',
      sym:[['h_{\\ell,k}','saída da camada k do bloco ℓ'],['\\mathrm{FC}(h)=\\mathrm{ReLU}(Wh+b)','camada densa']]},
    {t:'Coeficientes θ', d:'$\\theta^b,\\;\\theta^f$', cap:'Duas camadas lineares transformam a representação em dois vetores de <b>coeficientes</b>: θ<sup>b</sup> para reconstruir o passado (backcast) e θ<sup>f</sup> para prever o futuro (forecast). O bloco não emite a previsão diretamente: emite pesos de uma expansão em bases.',
      sym:[['\\theta^{b}_{\\ell}','coeficientes do backcast'],['\\theta^{f}_{\\ell}','coeficientes do forecast']]},
    {t:'Expansão em bases', d:'$\\hat y_\\ell=\\sum_i\\theta_i v_i$', cap:'As funções g<sup>b</sup> e g<sup>f</sup> projetam os coeficientes em <b>vetores de base</b>: ŷ<sub>ℓ</sub> = Σ θ<sub>i</sub> v<sub>i</sub>. Na versão genérica, os vetores são aprendidos; na interpretável, são fixos: polinômios de grau baixo para tendência e senos e cossenos para sazonalidade. Aqui, um exemplo com 1, t e t².',
      sym:[['v_i','vetor de base (aprendido ou fixo)'],['g^{f}_{\\ell}','projeção no horizonte']], ex:'\\hat y(t)=0{,}55+0{,}9\\,t+0{,}6\\,t^2'},
    {t:'Resíduo duplo', d:'$x_\\ell=x_{\\ell-1}-\\hat x_{\\ell-1}$', cap:'Os blocos se encadeiam por <b>resíduo duplo</b> (doubly residual stacking): cada bloco subtrai da sua entrada o que conseguiu explicar (o backcast) e passa só o resíduo ao bloco seguinte. Cada bloco se concentra no que os anteriores não captaram, e o caminho direto facilita o gradiente em redes de até 150 camadas.',
      sym:[['\\hat x_\\ell','backcast: parte explicada do passado'],['x_{\\ell}','resíduo que segue adiante']]},
    {t:'Soma das previsões', d:'$\\hat y=\\sum_\\ell\\hat y_\\ell$', cap:'As previsões parciais de todos os blocos se <b>somam</b>, primeiro dentro de cada pilha e depois entre as pilhas, formando a previsão global. A versão genérica usa 30 pilhas de um bloco; o resultado do artigo vem de um comitê (ensemble) de até 180 modelos com perdas e retrospectos diferentes.',
      sym:[['\\hat y_\\ell','previsão parcial do bloco ℓ'],['\\hat y','previsão global']]},
    {t:'Pilhas interpretáveis', d:'tendência + sazonalidade', cap:'Na versão interpretável (N-BEATS-I) há duas pilhas: a de <b>tendência</b> usa base polinomial (grau 2 ou 3) e a de <b>sazonalidade</b> usa base de Fourier. Como a tendência é subtraída antes, a segunda pilha só vê o resto, e as previsões parciais viram uma decomposição legível, à maneira dos métodos clássicos, mas aprendida de ponta a ponta.',
      sym:[['T=[\\mathbf{1},t,\\dots,t^{p}]','base polinomial'],['S','base de Fourier']], ms:5400}
  ],
  fm:[
    {n:0, tex:'x=[y_{T-nH+1},\\dots,y_T]\\;\\longmapsto\\;\\hat y=[\\hat y_{T+1},\\dots,\\hat y_{T+H}]', lbl:'retrospecto nH → horizonte H'},
    {n:1, tex:'h_{\\ell,1}=\\mathrm{FC}_{\\ell,1}(x_\\ell),\\;\\;h_{\\ell,k}=\\mathrm{FC}_{\\ell,k}(h_{\\ell,k-1}),\\;\\;k=2,3,4', lbl:'pilha de quatro camadas densas com ReLU'},
    {n:2, tex:'\\theta^{b}_{\\ell}=\\mathrm{LINEAR}^{b}_{\\ell}(h_{\\ell,4}),\\qquad \\theta^{f}_{\\ell}=\\mathrm{LINEAR}^{f}_{\\ell}(h_{\\ell,4})', lbl:'coeficientes de backcast e forecast'},
    {n:3, tex:'\\hat y_\\ell=\\sum_{i=1}^{\\dim\\theta^{f}}\\theta^{f}_{\\ell,i}\\,v^{f}_{i},\\qquad \\hat x_\\ell=\\sum_{i=1}^{\\dim\\theta^{b}}\\theta^{b}_{\\ell,i}\\,v^{b}_{i}', lbl:'expansão em bases'},
    {n:4, tex:'x_\\ell=x_{\\ell-1}-\\hat x_{\\ell-1}', lbl:'resíduo duplo: só o que falta explicar segue adiante'},
    {n:5, tex:'\\hat y=\\sum_{\\ell}\\hat y_\\ell', lbl:'previsão global: soma das previsões parciais'},
    {n:6, tex:'\\hat y^{\\,\\mathrm{tr}}=T\\theta^{f},\\;T=[\\mathbf{1},t,\\dots,t^{p}];\\quad \\hat y^{\\,\\mathrm{seas}}=S\\theta^{f},\\;S=[\\mathbf{1},\\cos 2\\pi it,\\;\\sin 2\\pi it]', lbl:'bases fixas da versão interpretável'}
  ],
  charts:[
    {name:'Decomposição', prov:'calc', note:'Série sintética (tendência quadrática + sazonalidade de período 12 + ruído). A estrutura é a do N-BEATS-I: a pilha de tendência (base 1, t, t²) explica o retrospecto e passa o <b>resíduo</b> à pilha de sazonalidade (base de Fourier); as previsões somam. Aqui os θ saem de mínimos quadrados, não de uma rede treinada. ↻ recomeça.',
      fn: api => {
        const {ctx, W, H:HH} = api;
        const T = Array.from({length:NT},(_,t)=>t), tn = t=>t/LB;
        const lsq = (rows, y)=>{ const p = rows[0].length, A = Array.from({length:p},()=>new Float64Array(p)), b = new Float64Array(p);
          rows.forEach((r,i)=>{ for (let a=0;a<p;a++){ b[a] += r[a]*y[i]; for (let c=0;c<p;c++) A[a][c] += r[a]*r[c]; } });
          for (let i=0;i<p;i++){ let m = i; for (let k=i+1;k<p;k++) if (Math.abs(A[k][i])>Math.abs(A[m][i])) m = k; [A[i],A[m]] = [A[m],A[i]]; [b[i],b[m]] = [b[m],b[i]];
            for (let k=i+1;k<p;k++){ const f = A[k][i]/A[i][i]; for (let c=i;c<p;c++) A[k][c] -= f*A[i][c]; b[k] -= f*b[i]; } }
          const x = new Float64Array(p); for (let i=p-1;i>=0;i--){ let s = b[i]; for (let c=i+1;c<p;c++) s -= A[i][c]*x[c]; x[i] = s/A[i][i]; } return x; };
        const bT = t=>[1, tn(t), tn(t)**2], bS = t=>{ const r = []; for (let k=1;k<=3;k++){ r.push(Math.cos(2*Math.PI*k*t/12), Math.sin(2*Math.PI*k*t/12)); } return r; };
        const look = T.slice(0,LB);
        const thT = lsq(look.map(bT), look.map(t=>Y[t]));
        const trend = T.map(t=>bT(t).reduce((s,v,i)=>s+v*thT[i],0));
        const res = T.map(t=>Y[t]-trend[t]);
        const thS = lsq(look.map(bS), look.map(t=>res[t]));
        const seas = T.map(t=>bS(t).reduce((s,v,i)=>s+v*thS[i],0));
        const fc = T.map(t=>trend[t]+seas[t]);
        const smape = (()=>{ let s = 0; for (let t=LB;t<NT;t++) s += 2*Math.abs(Y[t]-fc[t])/(Math.abs(Y[t])+Math.abs(fc[t])); return 100*s/H; })();
        api.legend([{name:'série (retrospecto | futuro real)', col:'#8a96a3', type:'ln'},{name:'pilha de tendência', col:DL.SER[0], type:'ln'},{name:'previsão ŷᵀ + ŷˢ', col:DL.SER[1], type:'ln'},{name:'pilha de sazonalidade (no resíduo)', col:DL.SER[2], type:'ln'}]);
        api.table(['t','série','tendência','resíduo','sazonalidade','previsão'], T.filter(t=>t%3===0||t>=LB).map(t=>[String(t), api.nf(Y[t],3), api.nf(trend[t],3), api.nf(res[t],3), api.nf(seas[t],3), t>=LB?api.nf(fc[t],3):'—']));
        const mid = Math.round(HH*.6);
        const F1 = api.frame({l:40, r:10, t:22, b:HH-mid+4, xmin:0, xmax:NT-1, ymin:.2, ymax:1.8, xt:[0,24,48,72,95], xticks:false, yt:[.5,1,1.5], yf:v=>api.nf(v,1)});
        const F2 = api.frame({l:40, r:10, t:mid+16, b:24, xmin:0, xmax:NT-1, ymin:-.4, ymax:.4, xt:[0,24,48,72,95], yt:[-.3,0,.3], yf:v=>api.nf(v,1), xf:v=>String(v)});
        const t0 = api.now(); let hx = null;
        const seg = (F, arr, a, b, o)=>api.line(F, T.slice(a,b+1).map(t=>[t,arr[t]]), o);
        function draw(){
          const u = api.STILL ? 9 : (api.now()-t0)/1000, P = (a,d)=>api.clamp((u-a)/d);
          api.clear(); F1.draw(); F2.draw();
          const xo = F1.X(LB); ctx.save(); ctx.fillStyle = '#eef2f6'; ctx.fillRect(xo, F1.y0, F1.x1-xo, F1.y1-F1.y0); ctx.fillRect(xo, F2.y0, F2.x1-xo, F2.y1-F2.y0); ctx.restore();
          F1.draw(); F2.draw();
          api.text('pilha 1 · tendência', F1.x0+4, 14, {size:11, col:DL.TOK.t1, weight:700}); api.text('pilha 2 · sazonalidade no resíduo', F2.x0+4, mid+10, {size:11, col:DL.TOK.t1, weight:700});
          api.text('retrospecto', F1.X(LB/2), F1.y0+12, {size:10, col:DL.TOK.t2, align:'center'}); api.text('horizonte', F1.X(LB+H/2), F1.y0+12, {size:10, col:DL.TOK.t2, align:'center'});
          seg(F1, Y, 0, LB, {col:'#8a96a3', w:1.5, prog:P(0,1)});
          seg(F1, Y, LB, NT-1, {col:'#b7c2ce', w:1.5, dash:[4,3], prog:P(0,1)});
          seg(F1, trend, 0, LB, {col:DL.SER[0], prog:P(1,1)});
          seg(F1, trend, LB, NT-1, {col:DL.SER[0], dash:[5,3], prog:P(2,.6)});
          seg(F2, res, 0, NT-1, {col:'#8a96a3', w:1.4, prog:P(2.6,1)});
          seg(F2, seas, 0, LB, {col:DL.SER[2], prog:P(3.6,1)});
          seg(F2, seas, LB, NT-1, {col:DL.SER[2], dash:[5,3], prog:P(4.6,.6)});
          seg(F1, fc, LB, NT-1, {col:DL.SER[1], w:2.4, prog:P(5.3,.8)});
          if (u>6.1) api.text('sMAPE no horizonte: '+api.nf(smape,1)+'%', F1.x1-2, 14, {size:10.5, col:DL.TOK.t1, weight:700, align:'right'});
          [F1,F2].forEach(F=>{ ctx.save(); ctx.strokeStyle = '#9aa7b5'; ctx.setLineDash([3,3]); ctx.beginPath(); ctx.moveTo(F.X(LB)+.5, F.y0); ctx.lineTo(F.X(LB)+.5, F.y1); ctx.stroke(); ctx.restore(); });
          if (hx!=null){ [F1,F2].forEach(F=>{ ctx.save(); ctx.strokeStyle = '#9aa7b5'; ctx.beginPath(); ctx.moveTo(F.X(hx)+.5, F.y0); ctx.lineTo(F.X(hx)+.5, F.y1); ctx.stroke(); ctx.restore(); });
            api.dot(F1.X(hx), F1.Y(Y[hx]), 3.5, '#8a96a3'); api.dot(F1.X(hx), F1.Y(trend[hx]), 3.5, DL.SER[0]); api.dot(F2.X(hx), F2.Y(seas[hx]), 3.5, DL.SER[2]); if (hx>=LB) api.dot(F1.X(hx), F1.Y(fc[hx]), 3.5, DL.SER[1]); }
          return u < 7.2 || hx!=null;
        }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null || x<F1.x0 || x>F1.x1){ hx = null; api.untip(); draw(); return; } hx = Math.max(0, Math.min(NT-1, Math.round(F1.IX(x)))); draw();
          api.tip(`<b>t = ${hx}</b> ${hx>=LB?'(horizonte)':'(retrospecto)'}<br>série: ${api.nf(Y[hx],3)}<br>tendência: ${api.nf(trend[hx],3)}<br>sazonalidade: ${api.nf(seas[hx],3)}${hx>=LB?'<br>previsão: '+api.nf(fc[hx],3):''}`, x, y); });
        return {};
      }},
    {name:'M4 · OWA', prov:'paper', note:'OWA (média dos erros relativos ao método Naïve2; menor é melhor) nas 100 mil séries do M4, Tabela 1 de Oreshkin et al. (2020). DL/TS híbrido é o vencedor da competição (Smyl, ES-RNN). A distância entre o N-BEATS e o vencedor (0,821 − 0,795 = 0,026) é maior que a entre o vencedor e o segundo colocado (0,017). sMAPE em “ver dados”.',
      fn: api => {
        const cats = ['Pure ML','Statistical','ProLogistica','ML/TS combination','DL/TS hybrid (vencedor)','N-BEATS-G','N-BEATS-I','N-BEATS-I+G'], owa = [.915,.861,.841,.838,.821,.797,.798,.795], sm = [12.894,11.986,11.845,11.720,11.374,11.168,11.174,11.135];
        const r = DL.C.bars({cats, series:[{name:'OWA', vals:owa}], min:0, max:1, dec:3, hl:[4,7], xl:'OWA (menor é melhor)', catHead:'Método', ref:{v:1, label:'Naïve2 = 1'}, axf:v=>api.nf(v,1), tipx:i=>'sMAPE: '+api.nf(sm[i],3)})(api);
        api.table(['Método','sMAPE','OWA'], cats.map((c,i)=>[c, api.nf(sm[i],3), api.nf(owa[i],3)]));
        return r;
      }},
    {name:'Profundidade', prov:'paper', note:'sMAPE de validação no M4 da arquitetura genérica com número crescente de pilhas de um bloco cada (Tabela 5 do apêndice B). O erro cai e satura por volta de 30 pilhas, uma rede de 150 camadas de profundidade (segundo os autores) que treina bem graças ao resíduo duplo.',
      fn: api => DL.C.lines({xmin:0, xmax:32, ymin:10.9, ymax:11.2, xt:[1,3,9,18,30], yt:[10.9,11,11.1,11.2], yf:v=>api.nf(v,1), xl:'número de pilhas', yl:'sMAPE de validação', tf:v=>api.nf(v,3), xf:v=>String(v),
          series:[{name:'N-BEATS-G (validação)', pts:[[1,11.154],[3,11.061],[9,10.998],[18,10.950],[30,10.937]], col:DL.SER[0]}],
          points:[[1,11.154],[3,11.061],[9,10.998],[18,10.950],[30,10.937]].map(p=>({x:p[0], y:p[1], col:DL.SER[0], label:api.nf(p[1],3), dy:-8, dx:p[0]>20?-40:6}))})(api)}
  ],
  cards:{
    oque:'Rede profunda para previsão univariada feita só de camadas densas organizadas em <b>blocos</b> que preveem coeficientes de bases, encadeados por <b>resíduo duplo</b> em pilhas, com uma versão interpretável (tendência + sazonalidade).',
    intuicao:'Cada bloco é um especialista que explica um pedaço da série, devolve esse pedaço (backcast) e repassa o que sobrou ao seguinte, como camadas de uma cebola sendo retiradas; as previsões de todos se somam.',
    quando:'Previsão de muitas séries univariadas com um modelo global (varejo, demanda, energia, finanças), sobretudo quando se quer um forte padrão de referência profundo ou uma decomposição interpretável. A variante N-BEATSx aceita covariáveis exógenas.',
    limite:'A forma original é univariada e não usa covariáveis; o horizonte e o retrospecto são fixos na arquitetura; o melhor resultado depende de um comitê de muitos modelos; não produz intervalos de previsão por si só.',
    custo:'Só multiplicações de matrizes: treino e inferência rápidos em GPU. Genérico: 30 pilhas × 4 camadas de 512 unidades; comitê de até 180 modelos no artigo.'
  },
  refs:[
    {k:'paper', t:'Oreshkin, B. N.; Carpov, D.; Chapados, N.; Bengio, Y. (2020). N-BEATS: neural basis expansion analysis for interpretable time series forecasting. ICLR. arXiv:1905.10437.', u:'https://arxiv.org/abs/1905.10437'},
    {k:'paper', t:'Makridakis, S.; Spiliotis, E.; Assimakopoulos, V. (2020). The M4 Competition: 100,000 time series and 61 forecasting methods. International Journal of Forecasting, 36(1), 54–74.', u:'https://doi.org/10.1016/j.ijforecast.2019.04.014'},
    {k:'paper', t:'Smyl, S. (2020). A hybrid method of exponential smoothing and recurrent neural networks for time series forecasting. International Journal of Forecasting, 36(1), 75–85.', u:'https://doi.org/10.1016/j.ijforecast.2019.03.017'},
    {k:'soft', t:'ServiceNow / Element AI — implementação oficial do N-BEATS.', u:'https://github.com/ServiceNow/N-BEATS'},
    {k:'soft', t:'Nixtla — NeuralForecast (NBEATS, NBEATSx, NHITS, TFT).', u:'https://nixtlaverse.nixtla.io/neuralforecast/'}
  ],
  books:[['joseph','Arquiteturas profundas especializadas para previsão (N-BEATS)'],['chollet','Cap. 10 — Deep learning for timeseries']]
});
})();
