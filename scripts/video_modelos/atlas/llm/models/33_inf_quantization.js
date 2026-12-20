/* Quantização de modelos — architecture_ai.html, T('quantization').
   Fórmulas da página: quantização afim q = clip(round(x/s)+z, 0, 2^b−1), x̂ = s(q−z); erro ≈ s²/12; objetivo do GPTQ min ‖WX − ŴX‖².
   Exemplo único: 8 pesos de uma linha de W (−0,62 … 0,71) em 4 bits; matriz 6×12 com 1 outlier para a escala por grupo;
   GPTQ em 8 pesos com 32 amostras de calibração sintéticas (ilustrativo); memória de um modelo de 8 B, banda de 600 GB/s (A10G). */
(function(){
const nf = (v,d=2) => v.toFixed(d).replace('.',',').replace('-','−');
const sci = (v,d=2) => { const e = Math.floor(Math.log10(Math.abs(v))); const m = v/Math.pow(10,e); const sup = String(e).replace('-','⁻').replace(/\d/g,c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[c]); return m.toFixed(d).replace('.',',')+'·10'+sup; };
const rnd = v => Math.floor(v+.5);
const qz = (v,lo,hi,b) => { const s = (hi-lo)/(Math.pow(2,b)-1), z = rnd(-lo/s); const q = Math.min(Math.pow(2,b)-1, Math.max(0, rnd(v/s)+z)); return {q, s, z, xh:s*(q-z)}; };
/* 1 · pesos de uma linha e quantização afim em 4 bits */
const WR = [-.62,-.31,-.08,.05,.19,.34,.47,.71], B = 4, NL = 16;
const LO = Math.min(...WR), HI = Math.max(...WR);
const QR = WR.map(v => qz(v,LO,HI,B));
const S = QR[0].s, Z = QR[0].z;
const ERR = WR.map((v,i) => v - QR[i].xh);
const MSE = ERR.reduce((a,e)=>a+e*e,0)/WR.length, MSE_TH = S*S/12, EMAX = Math.max(...ERR.map(Math.abs));
/* 2 · matriz 6×12 com um outlier: um (s,z) por tensor × por grupo de 4 colunas */
const R = 6, C = 12, G = 4;
const WM = Array.from({length:R},(_,i)=>Array.from({length:C},(_,j)=>.12*Math.sin(2.3*i+1.7*j)+.08*Math.cos(5.1*i-.9*j))); WM[2][5] = .95;
const flat = WM.flat(), tLo = Math.min(...flat), tHi = Math.max(...flat);
const ET = WM.map(r=>r.map(v=>v-qz(v,tLo,tHi,B).xh));
const EG = WM.map(r=>{ const o = []; for (let g=0; g<C/G; g++){ const sl = r.slice(g*G,(g+1)*G), lo = Math.min(...sl), hi = Math.max(...sl); sl.forEach(v=>o.push(v-qz(v,lo,hi,B).xh)); } return o; });
const mse2 = E => E.flat().reduce((a,e)=>a+e*e,0)/E.flat().length;
const MT = mse2(ET), MG = mse2(EG), EM = Math.max(...ET.flat().map(Math.abs), ...EG.flat().map(Math.abs));
/* 3 · GPTQ × arredondamento simples numa camada de 8 pesos (32 amostras de calibração sintéticas) */
const D8 = 8, T8 = 32;
const XC = Array.from({length:D8},(_,i)=>Array.from({length:T8},(_,t)=>Math.sin(1.3*i+.4)*Math.sin(.9*t+.3)+Math.cos(.9*i+1.1)*Math.cos(1.7*t+.5)+.7*Math.sin(2.1*i)*Math.sin(.037*t*t+2)+.3*Math.sin(2.3*i*t+i)));
const H8 = Array.from({length:D8},(_,i)=>Array.from({length:D8},(_,j)=>XC[i].reduce((a,v,t)=>a+v*XC[j][t],0)));
const damp = 1e-2*H8.reduce((a,r,i)=>a+r[i],0)/D8;
const inv = M => { const n = M.length, A = M.map((r,i)=>r.concat(Array.from({length:n},(_,j)=>i===j?1:0)));
  for (let c=0;c<n;c++){ let p = c; for (let r=c+1;r<n;r++) if (Math.abs(A[r][c])>Math.abs(A[p][c])) p = r; [A[c],A[p]] = [A[p],A[c]];
    const d = A[c][c]; for (let j=0;j<2*n;j++) A[c][j] /= d;
    for (let r=0;r<n;r++) if (r!==c){ const f = A[r][c]; for (let j=0;j<2*n;j++) A[r][j] -= f*A[c][j]; } }
  return A.map(r=>r.slice(n)); };
const outErr = Wh => { let s = 0; for (let t=0;t<T8;t++){ let d = 0; for (let i=0;i<D8;i++) d += (WR[i]-Wh[i])*XC[i][t]; s += d*d; } return s; };
const gptq = b => {
  const rtn = WR.map(v=>qz(v,LO,HI,b).xh);
  let Hi = inv(H8.map((r,i)=>r.map((v,j)=>v+(i===j?damp:0)))); const w = WR.slice(), out = [];
  for (let c=0;c<D8;c++){ out[c] = qz(w[c],LO,HI,b).xh; const e = (w[c]-out[c])/Hi[c][c];
    for (let j=c+1;j<D8;j++) w[j] -= e*Hi[c][j];
    const col = Hi.map(r=>r[c]), row = Hi[c].slice(), d = Hi[c][c];
    Hi = Hi.map((r,i)=>r.map((v,j)=>v-col[i]*row[j]/d)); }
  return {rtn:outErr(rtn), gptq:outErr(out)};
};
const BITS = [2,3,4,5,6,7,8], GP = {}; BITS.forEach(b=>GP[b] = gptq(b));
const COR = (i,j)=>Math.abs(H8[i][j])/Math.sqrt(H8[i][i]*H8[j][j]);
/* 4 · memória de um modelo de 8 B e banda */
const PB = 8, BW = 600;                       /* bilhões de parâmetros; GB/s da A10G */
const PREC = [['FP32',32],['FP16',16],['INT8',8],['Q5_K_M',5.5],['4-bit',4.5],['3-bit',3.5]];
const GB = b => PB*b/8;
const T16 = GB(16)/BW*1000, T4 = GB(4.5)/BW*1000;

DL.model({
  id:'quantization', name:'Quantização', full:'Pesos em menos bits: afim, escala por grupo, GPTQ e AWQ', year:2022,
  authors:'Frantar, Ashkboos, Hoefler & Alistarh (GPTQ) · Lin et al. (AWQ) · Dettmers et al. (LLM.int8())', venue:'ICLR 2023 (GPTQ) · MLSys 2024 (AWQ) · NeurIPS 2022 (LLM.int8())',
  fam:'inf', tipo:'gen', apps:['nlp'],
  summary:'Quantizar é guardar cada peso com menos bits: um modelo de 8 B cai de 16 GB para 4,5 GB, e o decode, limitado por banda de memória, fica até 3,6 vezes mais rápido, com perda de qualidade controlada.',
  diaTitle:'memória, quantização afim, erro, escala por grupo, GPTQ e formatos',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    /* A · memória por precisão */
    const xr = 98+24*130/32;
    let barsA = '';
    PREC.forEach(([t,b],i) => { const y = 58+i*22, w = GB(b)*130/32;
      barsA += D.txt(32, y+12.5, t, {c:'t2', a:'start', s:0, n:0, hot:[0]});
      barsA += `<rect class="grx" x="98" y="${y}" width="${w.toFixed(1)}" height="16" rx="2" fill="var(--bc)" fill-opacity="${i===4?.9:.42}" ${D.dat({s:0,n:0,hot:[0]})}/>`;
      barsA += D.txt((104+w<xr&&104+w+48>xr)?xr+5:104+w, y+12.5, nf(GB(b),1)+' GB', {c:i===4?'tmb':'t2', a:'start', s:0, n:0, hot:[0]}); });
    /* B · níveis do inteiro e pesos */
    const gx = 346, pos = v => gx+7+16*(v/S+Z);
    let wts = '', lv = '';
    WR.forEach((v,i) => { const px = pos(v), qx = gx+7+16*QR[i].q;
      wts += D.edge([[px.toFixed(1),114],[qx,146]],{s:1,n:1,flow:false,r:0});
      wts += D.op({x:px.toFixed(1),y:108,r:5,t:'',s:1,n:1});
      wts += D.txt(px.toFixed(1), i%2?76:90, nf(v), {c:'t2', size:10.5, s:1, n:1, hot:[1]}); });
    for (let q=0;q<NL;q++) lv += D.txt(gx+7+16*q, 180, String(q), {c:q===Z?'tmb':'tm', size:10, s:1, n:1, hot:[1]});
    /* C · tabela de erro */
    let tab = '';
    WR.forEach((v,i) => { const y = 94+i*17, e = ERR[i];
      tab += D.txt(672, y, nf(v), {c:'t2', a:'start', s:2, n:2, hot:[2]});
      tab += D.txt(752, y, String(QR[i].q), {c:'tmb', a:'end', s:2, n:2, hot:[2]});
      tab += D.txt(812, y, nf(QR[i].xh,3), {c:'t2', a:'end', s:2, n:2, hot:[2]});
      tab += D.txt(868, y, nf(e,3), {c:'t2', a:'end', s:2, n:2, hot:[2]});
      tab += `<rect class="grx" x="${e<0?(904-Math.abs(e)/EMAX*34).toFixed(1):904}" y="${y-10}" width="${(Math.abs(e)/EMAX*34).toFixed(1)}" height="11" rx="2" fill="var(--bc)" fill-opacity=".7" ${D.dat({s:2,n:2,hot:[2]})}/>`; });
    /* E · colunas do GPTQ */
    const stCol = (i,j) => j<3?.88:(j===3?.62:.2+.05*((i*3+j)%3));
    return `
    <!-- 0 · memória e banda -->
    ${D.plate({x:16,y:30,w:290,h:260,label:'PESOS DE 8 B · MEMÓRIA',s:0,n:0,hot:[0]})}
    ${barsA}
    ${D.edge([[xr,52],[xr,192]],{s:0,n:0,flow:false,noarrow:true,dash:true})}
    ${D.txt(xr,206,'A10G · 24 GB',{c:'tm',size:10.5,s:0,n:0,hot:[0]})}
    ${D.txt(32,230,'o decode relê todos os pesos a cada token',{c:'t2',a:'start',size:11,s:0,n:0,hot:[0]})}
    ${D.txt(32,250,'FP16:  '+nf(GB(16),0)+' GB ÷ '+BW+' GB/s = '+nf(T16,1)+' ms',{c:'tm',a:'start',size:11,s:0,n:0,hot:[0]})}
    ${D.txt(32,270,'4 bits: '+nf(GB(4.5),1)+' GB ÷ '+BW+' GB/s = '+nf(T4,1)+' ms',{c:'tmb',a:'start',size:11,s:0,n:0,hot:[0]})}

    <!-- 1 · quantização afim -->
    ${D.plate({x:320,y:30,w:320,h:260,label:'AFIM · 8 PESOS · 4 BITS',s:1,n:1,hot:[1]})}
    ${wts}
    ${D.grid({x:gx,y:150,rows:1,cols:NL,cell:14,gap:2,vals:(i,j)=>j===Z?1:.3,s:1,n:1,badge:false})}
    ${lv}
    ${D.brace({x1:gx+7+16*7,x2:gx+7+16*8,y:188,up:false,label:'passo s = '+nf(S,4),s:1,n:1})}
    ${D.box({x:334,y:226,w:292,h:26,t:'q = clip(round(x/s) + z, 0, '+(NL-1)+')',fs:12,s:1,n:1,badge:false})}
    ${D.box({x:334,y:258,w:292,h:26,t:'x̂ = s·(q − z)  ·  s = '+nf(S,4)+'  ·  z = '+Z,fs:12,c:'soft',s:1,n:1,badge:false})}

    <!-- 2 · erro de arredondamento -->
    ${D.plate({x:654,y:30,w:290,h:260,label:'ERRO POR PESO · 4 BITS',s:2,n:2,hot:[2]})}
    ${D.txt(672,66,'x',{c:'tm',a:'start',s:2,n:2,hot:[2]})}${D.txt(752,66,'q',{c:'tm',a:'end',s:2,n:2,hot:[2]})}${D.txt(812,66,'x̂',{c:'tm',a:'end',s:2,n:2,hot:[2]})}${D.txt(868,66,'erro',{c:'tm',a:'end',s:2,n:2,hot:[2]})}
    ${tab}
    ${D.txt(799,236,'|erro| máx '+nf(EMAX,4)+' ≤ s/2 = '+nf(S/2,4),{c:'t2',size:11,s:2,n:2,hot:[2]})}
    ${D.txt(799,256,'MSE medido '+sci(MSE),{c:'tmb',s:2,n:2,hot:[2]})}
    ${D.txt(799,276,'s²/12 = '+sci(MSE_TH),{c:'t2',s:2,n:2,hot:[2]})}

    <!-- 3 · escala por grupo -->
    ${D.plate({x:16,y:316,w:310,h:250,label:'ESCALA POR TENSOR × GRUPO',s:3,n:3,hot:[3]})}
    ${D.txt(93,352,'por tensor',{c:'tmb',s:3,n:3,hot:[3]})}${D.txt(242,352,'por grupo (G = '+G+')',{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.grid({x:28,y:364,rows:R,cols:C,cell:10,gap:1,vals:(i,j)=>Math.abs(ET[i][j])/EM,s:3,n:3,badge:false})}
    ${D.grid({x:177,y:364,rows:R,cols:C,cell:10,gap:1,vals:(i,j)=>Math.abs(EG[i][j])/EM,s:3,n:3,badge:false})}
    ${D.txt(93,452,'|erro| de cada peso',{c:'tm',size:10.5,s:3,n:3,hot:[3]})}${D.txt(242,452,'mesma escala de cor',{c:'tm',size:10.5,s:3,n:3,hot:[3]})}
    ${D.txt(93,474,'MSE '+sci(MT),{c:'t2',s:3,n:3,hot:[3]})}${D.txt(242,474,'MSE '+sci(MG),{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.txt(171,498,'1 outlier (0,95) estica o passo de todo o tensor: '+nf(MT/MG,1)+'×',{c:'t2',size:10.5,s:3,n:3,hot:[3]})}
    ${D.txt(171,522,'g = 128 na prática, s e z em FP16:',{c:'t2',size:11,s:3,n:3,hot:[3]})}
    ${D.txt(171,542,'4 + (16 + 16)/128 = 4,25 bits por peso',{c:'tmb',s:3,n:3,hot:[3]})}

    <!-- 4 · GPTQ e AWQ -->
    ${D.plate({x:340,y:316,w:340,h:250,label:'GPTQ · AWQ · POR CAMADA',s:4,n:4,hot:[4]})}
    ${D.brace({x1:356,x2:402,y:358,up:true,label:'quantizadas',s:4,n:4})}${D.brace({x1:420,x2:482,y:358,up:true,label:'pendentes',s:4,n:4})}
    ${D.grid({x:356,y:364,rows:5,cols:8,cell:14,gap:2,vals:stCol,s:4,n:4,badge:false})}
    ${D.edge([[411,444],[411,468],[452,468],[452,446]],{s:4,n:4})}
    ${D.txt(431,462,'δ',{c:'tmb',a:'end',s:4,n:4,hot:[4]})}
    ${D.txt(356,490,'δ = −(w − ŵ) · H⁻¹[c,:]',{c:'t2',a:'start',size:10.5,s:4,n:4,hot:[4]})}
    ${D.txt(356,506,'      ÷ H⁻¹[c,c]',{c:'t2',a:'start',size:10.5,s:4,n:4,hot:[4]})}
    ${D.txt(560,352,'H = 2XXᵀ',{c:'tmb',s:4,n:4,hot:[4]})}
    ${D.grid({x:520,y:360,rows:D8,cols:D8,cell:9,gap:1,vals:COR,s:4,n:4,badge:false})}
    ${D.txt(560,456,'correlação das entradas',{c:'tm',size:10,s:4,n:4,hot:[4]})}
    ${D.txt(520,472,'RTN  '+nf(GP[3].rtn,3),{c:'t2',a:'start',size:10.5,s:4,n:4,hot:[4]})}
    <rect class="grx" x="520" y="476" width="${(GP[3].rtn*711).toFixed(1)}" height="10" rx="2" fill="var(--bc)" fill-opacity=".4" ${D.dat({s:4,n:4,hot:[4]})}/>
    ${D.txt(520,500,'GPTQ  '+nf(GP[3].gptq,3),{c:'tmb',a:'start',size:10.5,s:4,n:4,hot:[4]})}
    <rect class="grx" x="520" y="504" width="${(GP[3].gptq*711).toFixed(1)}" height="10" rx="2" fill="var(--bc)" fill-opacity=".9" ${D.dat({s:4,n:4,hot:[4]})}/>
    ${D.txt(624,513,'−'+Math.round((1-GP[3].gptq/GP[3].rtn)*100)+'%',{c:'tmb',a:'start',size:11,s:4,n:4,hot:[4]})}
    ${D.txt(590,530,'erro de saída, 3 bits',{c:'tm',size:10,s:4,n:4,hot:[4]})}
    ${D.txt(510,548,'AWQ protege canais de ativação grande · LLM.int8(): outliers em FP16',{c:'t2',size:10,s:4,n:4,hot:[4]})}

    <!-- 5 · formatos e ponto ideal -->
    ${D.plate({x:694,y:316,w:250,h:250,label:'FORMATOS E PONTO IDEAL',s:5,n:5,hot:[5]})}
    ${D.box({x:708,y:346,w:72,h:24,t:'8 bits',fs:12,c:'soft',s:5,n:5,badge:false})}${D.box({x:783,y:346,w:72,h:24,t:'4 bits',fs:12,s:5,n:5,badge:false})}${D.box({x:858,y:346,w:72,h:24,t:'≤ 3 bits',fs:12,c:'ghost',s:5,n:5,badge:false})}
    ${D.txt(744,388,'quase sem',{c:'t2',size:10.5,s:5,n:5,hot:[5]})}${D.txt(744,402,'perda',{c:'t2',size:10.5,s:5,n:5,hot:[5]})}
    ${D.txt(819,388,'ponto ideal',{c:'tmb',size:10.5,s:5,n:5,hot:[5]})}${D.txt(819,402,'para servir',{c:'tmb',size:10.5,s:5,n:5,hot:[5]})}
    ${D.txt(894,388,'qualidade',{c:'t2',size:10.5,s:5,n:5,hot:[5]})}${D.txt(894,402,'cai rápido',{c:'t2',size:10.5,s:5,n:5,hot:[5]})}
    ${D.box({x:708,y:418,w:108,h:34,t:'GGUF',sub:'llama.cpp',fs:12.5,s:5,n:5,badge:false})}${D.box({x:826,y:418,w:108,h:34,t:'GPTQ',sub:'Hessiana',fs:12.5,s:5,n:5,badge:false})}
    ${D.box({x:708,y:458,w:108,h:34,t:'AWQ',sub:'ativações',fs:12.5,s:5,n:5,badge:false})}${D.box({x:826,y:458,w:108,h:34,t:'EXL2',sub:'bits por camada',fs:12.5,s:5,n:5,badge:false})}
    ${D.txt(819,516,'pesos: '+nf(GB(16),0)+' GB → '+nf(GB(4.5),1)+' GB',{c:'tmb',s:5,n:5,hot:[5]})}
    ${D.txt(819,534,'cabe nos 24 GB da A10G, com KV cache',{c:'t2',size:10.5,s:5,n:5,hot:[5]})}
    ${D.txt(819,552,'TPOT ≥ '+nf(T4,1)+' ms (era '+nf(T16,1)+')',{c:'t2',size:10.5,s:5,n:5,hot:[5]})}
    `;
  },
  onStep:(k,svg)=>{ /* partículas ainda sem posição ficariam em (0,0) e puxariam a câmera */
    svg.querySelectorAll('.ed .pt:not([cx])').forEach(c=>{ const p = c.parentNode.querySelector('path.ln'); if (!p) return; const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); });
  },
  steps:[
    {t:'Memória e banda', d:'$M=Pb/8$', cap:'Um modelo de 8 bilhões de parâmetros ocupa 16 GB em FP16, mas só 4,5 GB com 4 bits. Como o decode relê todos os pesos a cada token, menos bytes também significa menos tempo por token.',
      ex:'8\\cdot10^{9}\\cdot\\tfrac{16}{8}=16\\text{ GB}\\;\\to\\;\\tfrac{4{,}5}{8}\\to4{,}5\\text{ GB}'},
    {t:'Quantização afim', d:'$q=\\text{round}(x/s)+z$', cap:'Os valores contínuos viram 16 níveis inteiros (4 bits). Com mínimo −0,62 e máximo 0,71, o passo é s = 0,0887 e o ponto zero é z = 7: o peso x = 0 cai exatamente no nível 7.',
      ex:'s=\\tfrac{0{,}71-(-0{,}62)}{15}=0{,}0887,\\;z=7'},
    {t:'Erro de arredondar', d:'$\\mathbb{E}[e^2]\\approx s^2/12$', cap:'Cada peso volta como x̂ = s·(q − z) e o erro nunca passa de s/2 = 0,0443. O erro quadrático médio medido, 5,7·10⁻⁴, fica perto do previsto pelo ruído uniforme, s²/12 = 6,6·10⁻⁴.',
      ex:'s^2/12=0{,}0887^2/12=6{,}6\\cdot10^{-4}'},
    {t:'Escala por grupo', d:'um $(s,z)$ a cada 128', cap:'Um único outlier (0,95) estica o passo de todo o tensor e piora o erro de todos os pesos. Com escala e zero por grupo, o MSE cai de 4,5·10⁻⁴ para 4,4·10⁻⁵, 10,2 vezes menos, ao custo de 0,25 bit por peso.',
      ex:'4+\\tfrac{16+16}{128}=4{,}25\\text{ bits por peso}'},
    {t:'GPTQ e AWQ', d:'$\\min\\|WX-\\hat WX\\|_2^2$', cap:'O GPTQ quantiza coluna a coluna e reparte o erro de cada uma entre as colunas restantes, usando a Hessiana H = 2XXᵀ. No exemplo de 3 bits, o erro de saída cai de 0,197 para 0,132.',
      ex:'0{,}197\\;\\to\\;0{,}132\\quad(-33\\%)'},
    {t:'Formatos', d:'4 bits para servir', cap:'GGUF (llama.cpp), GPTQ, AWQ e EXL2 entregam esses pesos em 4 bits. Em geral 8 bits é quase sem perda, 4 bits é o ponto ideal para servir e abaixo de 3 bits a qualidade cai rápido. Reavalie na sua tarefa.',
      ex:'16\\text{ GB}\\to4{,}5\\text{ GB},\\;\\text{TPOT}\\ge7{,}5\\text{ ms}', ms:5200}
  ],
  fm:[
    {n:0, tex:'M=\\frac{P\\,b}{8}\\ \\text{bytes},\\qquad \\text{TPOT}\\gtrsim\\frac{M}{\\text{BW}}', lbl:'memória dos pesos e piso do tempo por token'},
    {n:1, tex:'q=\\mathrm{clip}\\Big(\\mathrm{round}\\big(\\tfrac{x}{s}\\big)+z,\\ 0,\\ 2^{b}-1\\Big)', lbl:'quantização afim (assimétrica)'},
    {n:1, tex:'s=\\frac{x_{\\max}-x_{\\min}}{2^{b}-1},\\qquad \\hat x=s\\,(q-z)', lbl:'passo e reconstrução'},
    {n:2, tex:'\\mathbb{E}[(x-\\hat x)^2]\\approx\\frac{s^2}{12}', lbl:'erro de arredondamento (ruído uniforme)'},
    {n:3, tex:'b_{\\text{ef}}=b+\\frac{b_s+b_z}{g}', lbl:'bits efetivos com escala e zero por grupo de g pesos'},
    {n:4, tex:'\\min_{\\hat W}\\ \\big\\lVert WX-\\hat WX\\big\\rVert_2^2', lbl:'objetivo do GPTQ (por camada)'},
    {n:4, tex:'w_j\\leftarrow w_j-\\frac{w_c-\\hat w_c}{[H^{-1}]_{cc}}[H^{-1}]_{cj}', lbl:'erro da coluna c repartido nas colunas j > c'},
    {n:5, tex:'\\text{ganho}\\lesssim\\frac{16\\text{ GB}}{4{,}5\\text{ GB}}=3{,}6\\times', lbl:'limite do ganho de decode, limitado por banda'}
  ],
  charts:[
    {name:'Memória por precisão', prov:'calc', note:'Memória dos pesos de um modelo de 8 B: parâmetros × bits ÷ 8. Os bits efetivos do Q5_K_M (5,5), 4-bit (4,5) e 3-bit (3,5) incluem as escalas, valores da página. O 4-bit cabe com folga nos 24 GB da A10G.',
      fn: api => { const P = PREC.slice().reverse(); return DL.C.bars({cats:P.map(p=>p[0]), series:[{name:'GB de pesos', vals:P.map(p=>GB(p[1]))}], dec:1, unit:' GB', xl:'GB de pesos (8 B parâmetros)', catHead:'Precisão', ref:{v:24, label:'A10G 24 GB'}, hl:[1]})(api); }},
    {name:'Erro de saída × bits', prov:'calc', note:'Exemplo pequeno e sintético: 8 pesos e 32 amostras de calibração, erro ‖WX − ŴX‖² do arredondamento simples (RTN) e do GPTQ por número de bits. Cada bit a menos multiplica o erro por cerca de 4; o GPTQ o reduz.',
      fn: api => DL.C.lines({xmin:2, xmax:8, ymin:5e-5, ymax:5, ylog:true, xl:'bits por peso', yl:'‖WX − ŴX‖²', xt:BITS, yt:[1e-4,1e-3,1e-2,1e-1,1], yf:v=>{ const e = Math.round(Math.log10(v)); return '10'+String(e).replace('-','⁻').replace(/\d/g,c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[c]); }, tf:v=>api.nf(v,4), endLabels:false, legend:true,
        series:[{name:'RTN', pts:BITS.map(b=>[b,GP[b].rtn]), col:DL.SER[1]},{name:'GPTQ', pts:BITS.map(b=>[b,GP[b].gptq]), col:DL.SER[0]}], marks:[{x:4, label:'4 bits'}]})(api)}
  ],
  cards:{
    oque:'Representar pesos (e às vezes ativações) com menos bits: menos memória e banda, modelos maiores em hardware menor, com perda de qualidade controlada.',
    intuicao:'Como trocar fotos de 16 bits por 4 bits de cor: a imagem ocupa um quarto, e com paleta própria por bloco quase ninguém nota a diferença.',
    quando:'Servir modelos em GPUs menores ou CPU: 4 bits é o ponto ideal; 8 bits quando a qualidade é crítica. Dados de calibração do domínio ajudam GPTQ e AWQ.',
    limite:'Abaixo de 3 bits a qualidade cai rápido; perplexidade sozinha engana, então reavalie no seu eval de tarefa. Calibração fora do domínio piora o resultado.',
    custo:'Quantizar uma vez (minutos a horas de GPU para GPTQ/AWQ); depois, menos VRAM e mais tokens/s. Escala por grupo custa ~0,25 bit por peso.'
  },
  refs:[
    {k:'paper', t:'Frantar, E.; Ashkboos, S.; Hoefler, T.; Alistarh, D. (2022). GPTQ: Accurate Post-Training Quantization for Generative Pre-trained Transformers. ICLR 2023. arXiv:2210.17323.', u:'https://arxiv.org/abs/2210.17323'},
    {k:'paper', t:'Lin, J.; Tang, J.; Tang, H.; Yang, S.; Dang, X.; Han, S. (2023). AWQ: Activation-aware Weight Quantization for LLM Compression and Acceleration. MLSys 2024. arXiv:2306.00978.', u:'https://arxiv.org/abs/2306.00978'},
    {k:'paper', t:'Dettmers, T.; Lewis, M.; Belkada, Y.; Zettlemoyer, L. (2022). LLM.int8(): 8-bit Matrix Multiplication for Transformers at Scale. NeurIPS 2022. arXiv:2208.07339.', u:'https://arxiv.org/abs/2208.07339'},
    {k:'soft', t:'GGUF specification (ggml).', u:'https://github.com/ggml-org/ggml/blob/master/docs/gguf.md'},
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'}
  ],
  books:[]
});
})();
