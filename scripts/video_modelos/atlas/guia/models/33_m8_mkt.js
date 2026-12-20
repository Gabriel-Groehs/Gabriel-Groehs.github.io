/* Risco de Mercado (guia, cap. 33) — carteira de R$ 100 milhões, retorno diário com σ = 1,5%: VaR 99% e Expected Shortfall (normal × t de Student com 4 g.l., mesmo σ),
   VaR histórico de 500 dias (5ª pior perda) e ES (média das 5 piores), backtest de Kupiec e semáforo de Basileia (250 dias, 6 exceções), independência de Christoffersen
   (exceções nos dias 38, 39, 112, 113, 114, 201) e ES do FRTB com horizontes de liquidez. A série de 500 retornos é SIMULADA (t₄, semente fixa) e está embutida abaixo;
   as exceções e os ES por horizonte do FRTB são ILUSTRATIVOS. O resto sai das contas (conferido em Python). */
(function(){
const SIG = 1.5, PORT = 100, SC = SIG/Math.SQRT2;
const RET = [-0.94,-2.62,0.57,-0.32,0.14,-0.35,1.45,-0.22,1.7,0.3,-0.67,5.5,-0.0,0.83,0.4,0.69,0.39,0.33,-2.11,0.17,1.52,-0.9,3.76,-2.5,0.89,-0.01,-0.79,2.64,0.61,1.25,-1.3,-1.17,1.14,0.39,-0.11,-0.85,0.97,-2.17,-0.51,-1.64,0.37,0.33,0.14,-0.77,-0.18,0.4,-2.74,-2.0,4.62,-0.04,-1.64,0.72,-0.93,0.58,1.6,-1.47,0.25,-0.07,-0.03,-0.26,-0.03,0.61,-0.94,0.44,-0.43,-1.16,-2.24,1.23,0.2,-1.31,-1.51,3.06,-0.44,0.18,-1.11,-0.37,-3.33,1.53,0.17,-1.92,-0.9,1.99,1.91,-0.49,0.13,0.42,0.94,-5.52,0.85,0.72,0.6,-0.72,0.08,1.29,1.29,-2.72,-2.37,0.2,-1.01,-0.02,-4.58,0.37,0.06,0.81,0.6,0.51,0.49,0.09,-0.58,0.63,0.47,2.54,0.46,0.46,0.06,-1.82,-1.16,2.39,0.37,-3.35,-0.09,-0.75,2.4,-0.46,-6.68,-0.67,-5.86,1.17,-0.44,-1.85,0.75,-0.38,-1.49,-0.2,-0.27,1.32,-2.47,-2.28,-2.26,-0.48,2.19,-2.06,4.97,0.33,-0.58,-1.91,-1.59,-0.62,-0.17,-0.67,0.74,0.58,0.85,1.36,1.1,0.36,-0.1,-0.93,0.99,-2.26,0.68,0.09,-0.28,-2.7,0.39,-1.16,0.88,-0.1,0.07,0.16,0.38,0.56,-1.38,-1.01,-1.01,2.0,-3.13,0.83,0.53,-1.04,-0.41,-0.1,-1.11,-0.48,-0.6,2.01,-1.64,0.58,4.51,0.86,-0.3,0.72,-1.05,-0.8,0.52,0.52,-0.05,1.45,2.1,-2.25,0.7,-3.34,1.89,0.35,0.68,0.07,0.33,0.6,-0.58,-0.91,-1.9,-0.96,-0.07,-2.13,0.8,1.08,-2.47,-2.94,2.24,1.56,0.77,0.32,0.99,-0.77,-1.6,-2.07,-3.05,1.93,0.29,3.55,-1.33,0.93,1.34,-0.78,0.67,-0.1,0.77,1.29,-0.48,0.0,-1.15,-0.31,-1.0,-1.6,-0.08,1.15,0.3,0.51,0.37,-0.89,1.18,0.94,-0.4,-1.0,-0.22,-1.41,0.28,-2.25,-0.73,-1.16,-0.06,0.05,0.6,0.65,1.91,0.51,1.47,-0.24,0.31,-0.05,-3.9,1.33,1.25,1.37,-0.42,1.32,-0.24,1.06,-0.78,0.99,0.63,1.55,-0.36,0.72,-1.64,0.99,2.14,-0.01,0.74,1.84,2.43,0.01,-0.54,0.5,3.06,0.07,0.4,-1.75,0.83,0.05,1.57,0.48,0.02,-2.41,-1.64,0.21,0.13,1.28,-0.35,-1.67,1.21,-0.29,-0.41,-0.66,0.34,0.3,-1.55,1.09,-0.6,0.15,-1.75,1.0,-0.41,-0.37,-0.2,0.36,1.98,-2.11,1.79,0.87,-1.46,-3.16,3.32,0.18,0.06,0.26,0.43,0.85,-0.85,0.92,0.46,0.01,0.81,-0.49,-1.56,-0.38,0.6,-0.35,2.36,-1.55,1.02,-0.68,2.08,-1.72,0.33,0.07,0.68,-1.03,-1.36,1.33,-0.14,-2.28,-0.12,-2.92,3.81,1.53,1.45,0.77,-0.63,-2.29,0.73,-1.16,-0.61,-0.9,-0.36,1.86,-0.09,0.53,-1.06,-3.5,0.05,-0.41,1.61,-1.65,0.32,0.03,-0.2,1.07,-1.2,-1.16,-0.83,2.64,-4.51,-1.45,3.56,-0.3,-1.72,1.68,-0.16,1.91,-0.46,1.59,-1.36,-1.02,0.08,-1.57,-0.68,0.12,-0.15,2.22,1.04,0.25,2.81,1.03,-0.43,0.29,1.39,-0.76,0.05,0.14,0.94,-0.76,-3.46,0.71,0.55,-3.45,1.47,-0.35,-0.1,1.6,0.47,1.2,-0.31,0.2,-1.31,-0.35,-0.51,1.34,-3.28,2.51,-0.58,0.14,0.85,-0.02,-0.1,-0.61,-0.19,0.0,0.45,0.17,-0.8,0.55,-1.31,-0.78,0.92,2.55,-0.95,-0.18,-0.51,1.32,-0.16,0.37,-1.04,0.3,-0.6,-0.69,-0.25,0.32,0.15,0.9,3.81,-0.99,0.18,0.61,0.92,0.98,0.49,0.3,0.22,0.98,2.05,-0.77,-0.27,0.7,-0.27,-1.04,0.44,1.38,-1.69,0.3,-1.13,-1.08,0.09,-0.42,0.04,0.37,-1.43,0.04,1.73,-0.6];
const erfc = x => { const z = Math.abs(x), t = 1/(1+0.5*z); const r = t*Math.exp(-z*z-1.26551223+t*(1.00002368+t*(0.37409196+t*(0.09678418+t*(-0.18628806+t*(0.27886807+t*(-1.13520398+t*(1.48851587+t*(-0.82215223+t*0.17087277))))))))); return x>=0 ? r : 2-r; };
const Phi = x => 0.5*erfc(-x/Math.SQRT2);
const phi = x => Math.exp(-x*x/2)/Math.sqrt(2*Math.PI);
const ninv = p => { let lo = -12, hi = 12; for (let i=0;i<90;i++){ const m = (lo+hi)/2; if (Phi(m) < p) lo = m; else hi = m; } return (lo+hi)/2; };
const tpdf = t => 0.375*Math.pow(1+t*t/4, -2.5);
const tcdf = t => { const n = 2000, b = Math.abs(t), h = b/n; let s = tpdf(0) + tpdf(b); for (let i=1;i<n;i++) s += (i%2?4:2)*tpdf(i*h); const I = s*h/3; return t>=0 ? .5+I : .5-I; };
const tq = p => { let lo = 0, hi = 60; for (let i=0;i<60;i++){ const m = (lo+hi)/2; if (tcdf(m) < p) lo = m; else hi = m; } return (lo+hi)/2; };
const VN = a => ninv(a)*SIG, EN = a => phi(ninv(a))/(1-a)*SIG;
const VT = a => tq(a)*SC, ET = a => { const q = tq(a); return tpdf(q)/(1-a)*(4+q*q)/3*SC; };
const normL = x => phi(x/SIG)/SIG, tL = x => tpdf(x/SC)/SC;
/* histórico */
const LOSS = RET.map(r => -r).sort((a,b) => b-a);
const VH = LOSS[4], EH = LOSS.slice(0,5).reduce((s,v) => s+v, 0)/5;
const SD = Math.sqrt(RET.reduce((s,v) => s+v*v, 0)/RET.length), VNH = ninv(.99)*SD;
/* Kupiec */
const NB = 250, P0 = .01, XO = 6;
const lg = [0]; for (let i=1;i<=NB;i++) lg[i] = lg[i-1] + Math.log(i);
const pmf = k => Math.exp(lg[NB]-lg[k]-lg[NB-k]+k*Math.log(P0)+(NB-k)*Math.log(1-P0));
const cum = k => { let s = 0; for (let i=0;i<=k;i++) s += pmf(i); return s; };
const PH = XO/NB, LRUC = -2*((NB-XO)*Math.log(1-P0)+XO*Math.log(P0)) + 2*((NB-XO)*Math.log(1-PH)+XO*Math.log(PH));
const chi1 = x => 2*(1-Phi(Math.sqrt(x))), chi2 = x => Math.exp(-x/2);
/* Christoffersen */
const EXD = [38,39,112,113,114,201];
const SEQ = Array.from({length:NB}, (_,i) => EXD.includes(i+1) ? 1 : 0);
const NN = {n00:0,n01:0,n10:0,n11:0}; for (let i=1;i<NB;i++) NN['n'+SEQ[i-1]+SEQ[i]]++;
const P01 = NN.n01/(NN.n00+NN.n01), P11 = NN.n11/(NN.n10+NN.n11), PI = (NN.n01+NN.n11)/(NB-1);
const llk = (a, b) => NN.n00*Math.log(1-a) + NN.n01*Math.log(a) + NN.n10*Math.log(1-b) + (NN.n11 ? NN.n11*Math.log(b) : 0);
const LRIND = -2*(llk(PI,PI) - llk(P01,P11)), LRCC = LRUC + LRIND;
/* FRTB */
const LH = [10,20,40,60,120], ESJ = [2.0,1.6,1.2,.8,.4];
const TERM = ESJ.map((e,j) => e*e*(j ? (LH[j]-LH[j-1])/10 : 1));
const ESF = Math.sqrt(TERM.reduce((s,v) => s+v, 0));
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pc = (v, d=2) => f(v, d) + '%';

DL.model({
  id:'mkt', name:'Risco de Mercado', full:'VaR, Expected Shortfall, backtesting e FRTB numa carteira de R$ 100 milhões',
  year:1999, authors:'P. Artzner, F. Delbaen, J.-M. Eber & D. Heath · P. Kupiec · P. Christoffersen', venue:'Mathematical Finance (1999) · Journal of Derivatives (1995) · International Economic Review (1998)',
  fam:'m8', tipo:'rep', apps:['tab'],
  summary:'Com σ = 1,5% ao dia, a normal dá VaR 99% de 3,49%, mas a cauda real pede 4,51% e ES de 5,43%. O backtest de Kupiec aceita 6 exceções, a independência de Christoffersen rejeita: elas vêm em bloco.',
  diaTitle:'VaR paramétrico e histórico, Expected Shortfall, Kupiec, semáforo de Basileia, Christoffersen e FRTB',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const E_ = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`,{s:n,n,col:col||'#7d8b9b',w:1.3});
    const dot = (x, y, s, r, col, hot) => `<g ${D.dat({s,n:s,hot:hot||[]})}><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r||3}" fill="${col||'var(--bc)'}"/></g>`;
    /* P0: densidades em escala log */
    const X0 = x => 40 + x/9*250, Y0 = v => 190 - (Math.log10(v)+5)/(Math.log10(.4)+5)*115;
    const curve = (fn) => 'M' + Array.from({length:91}, (_,i) => { const x = i*.1; return X0(x).toFixed(1) + ' ' + Y0(Math.max(1e-5, fn(x))).toFixed(1); }).join(' L');
    /* P1: 20 piores perdas */
    const W20 = LOSS.slice(0,20), bw1 = (250-3*19)/20;
    /* P2 */
    const bars2 = [VN(.99), EN(.975), EN(.99), VT(.99), ET(.975), ET(.99)];
    /* P3 */
    const pm = Array.from({length:13}, (_,k) => pmf(k)), bw3 = (250-3*12)/13;
    /* P4 */
    const X4 = d => 355 + d;
    /* P5 */
    const mx5 = 4.2;
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'VaR PARAMÉTRICO · CAUDAS',s:0,n:0,hot:[0]})}
    ${hline(40,290,190,0)}
    ${D.curve(curve(normL),{s:0,n:0,w:2.4,col:'#7d8b9b'})}
    ${D.curve(curve(tL),{s:0,n:0,w:2.6})}
    ${D.curve(`M${X0(VN(.99)).toFixed(1)} 70 L${X0(VN(.99)).toFixed(1)} 190`,{c:'dash',s:0,n:0,w:1.3,col:'#7d8b9b'})}
    ${D.curve(`M${X0(VT(.99)).toFixed(1)} 70 L${X0(VT(.99)).toFixed(1)} 190`,{c:'dash',s:0,n:0,w:1.5})}
    ${D.txt(X0(VN(.99))-4,150,'normal '+pc(VN(.99)),{c:'tm',a:'end',s:0,n:0,size:10.5})}
    ${D.txt(X0(VT(.99))+4,150,'t₄ '+pc(VT(.99)),{c:'tmb',a:'start',s:0,n:0,hot:[0],size:11})}
    ${[0,2,4,6,8].map(x => D.txt(X0(x),204,x+'%',{c:'tm',s:0,n:0,size:10})).join('')}
    ${D.txt(46,180,'densidade (escala log)',{c:'t2',a:'start',s:0,n:0,size:10.5})}
    ${D.txt(165,222,'perda diária · cinza: normal · cor: t de Student (4 g.l.)',{c:'t2',s:0,n:0,size:10.5})}
    ${D.txt(165,240,'VaR 99% = quantil 99% da perda · σ = 1,5%',{c:'tmb',s:0,n:0,hot:[0],size:11})}
    ${D.txt(165,257,'normal: 2,326 · 1,5% = '+pc(VN(.99))+' = R$ '+f(VN(.99),2)+' mi',{c:'t2',s:0,n:0,hot:[0],size:10.5})}
    ${D.txt(165,271,'mesmo σ, cauda mais pesada: t₄ = '+pc(VT(.99)),{c:'t2',s:0,n:0,size:10.5})}

    ${E_([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'VaR HISTÓRICO · 500 DIAS',s:1,n:1,hot:[1]})}
    ${hline(355,605,190,1)}
    ${D.bars({x:355,y:72,w:250,h:118,vals:W20,max:7,gap:3,s:1,n:1,cols:i => i<4 ? 'var(--bc)' : i===4 ? '#e0891f' : '#b9c3ce'})}
    ${D.curve(`M355 ${(190-118*VH/7).toFixed(1)} L605 ${(190-118*VH/7).toFixed(1)}`,{c:'dash',s:1,n:1,w:1.5,col:'#e0891f'})}
    ${D.txt(603,190-118*VH/7-5,'VaR = 5ª pior: '+pc(VH),{c:'tmb',a:'end',s:1,n:1,hot:[1],size:11})}
    ${D.txt(355+(bw1+3)*2+bw1/2,190-118*LOSS[0]/7-5,pc(LOSS[0]),{c:'tm',s:1,n:1,size:10})}
    ${[1,5,10,15,20].map(r => D.txt(355+(r-1)*(bw1+3)+bw1/2,204,String(r),{c:'tm',s:1,n:1,size:10})).join('')}
    ${D.txt(480,222,'as 20 piores perdas diárias de 500 dias (posto)',{c:'t2',s:1,n:1,size:10.5})}
    ${D.txt(480,240,'VaR 99% = 5ª pior (1% de 500) = R$ '+f(VH,2)+' mi',{c:'t2',s:1,n:1,hot:[1],size:10.5})}
    ${D.txt(480,257,'normal com σ da amostra: '+pc(VNH),{c:'tmb',s:1,n:1,hot:[1],size:11})}
    ${D.txt(480,271,'cor: as 5 piores (cauda do ES)',{c:'tm',s:1,n:1,size:10})}

    ${E_([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'EXPECTED SHORTFALL',s:2,n:2,hot:[2]})}
    ${hline(672,918,170,2)}
    ${D.bars({x:674,y:66,w:244,h:104,vals:bars2,max:6,gap:8,s:2,n:2,vlabels:bars2.map(v => f(v,2)),labels:['VaR99','ES97,5','ES99','VaR99','ES97,5','ES99'],lsize:10,cols:i => i%3===0 ? '#b9c3ce' : 'var(--bc)'})}
    ${D.txt(735,200,'normal',{c:'tmb',s:2,n:2,size:11})}${D.txt(858,200,'t de Student (4 g.l.)',{c:'tmb',s:2,n:2,size:11})}
    ${D.txt(795,222,'ES = média da perda além do VaR · σ = 1,5%',{c:'t2',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(795,240,'normal: ES99 = σ·φ(z)/1% = '+pc(EN(.99)),{c:'tmb',s:2,n:2,hot:[2],size:11})}
    ${D.txt(795,257,'t₄: ES99 = '+pc(ET(.99))+' = '+f(ET(.99)/VT(.99),2)+'× o VaR',{c:'t2',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(795,271,'FRTB: ES 97,5% ≈ VaR 99% só na normal',{c:'t2',s:2,n:2,size:10.5})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'KUPIEC · SEMÁFORO DE BASILEIA',s:3,n:3,hot:[3]})}
    ${hline(40,290,470,3)}
    ${D.bars({x:40,y:340,w:250,h:130,vals:pm,max:.28,gap:3,s:3,n:3,labels:pm.map((_,k) => String(k)),lsize:10,cols:k => k<=4 ? '#2f9e6b' : k<=9 ? '#e0891f' : '#c2416b'})}
    ${D.curve(`M${(40+XO*(bw3+3)+bw3/2).toFixed(1)} 330 L${(40+XO*(bw3+3)+bw3/2).toFixed(1)} 470`,{c:'dash',s:3,n:3,w:1.4})}
    ${D.txt(40+XO*(bw3+3)+bw3/2+5,340,'observado: 6',{c:'tmb',a:'start',s:3,n:3,hot:[3],size:11})}
    ${D.txt(165,326,'exceções em 250 dias · Bin(250; 1%)',{c:'t2',s:3,n:3,size:10.5})}
    ${D.txt(165,494,'verde 0–4 ('+pc(100*cum(4),1)+') · amarelo 5–9 · vermelho ≥ 10',{c:'t2',s:3,n:3,size:10.5})}
    ${D.txt(165,511,'LRuc = '+f(LRUC,2)+' < 3,84 (p = '+pc(100*chi1(LRUC),1)+'): aceita',{c:'tmb',s:3,n:3,hot:[3],size:11})}
    ${D.txt(165,528,'P(X ≥ 6) = '+pc(100*(1-cum(5)),1)+' · esperado 2,5 exceções',{c:'t2',s:3,n:3,size:10.5})}
    ${D.txt(165,544,'amarelo: fator de capital 3,00 + 0,50 = 3,50',{c:'t2',s:3,n:3,hot:[3],size:10.5})}

    ${E_([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'CHRISTOFFERSEN · INDEPENDÊNCIA',s:4,n:4,hot:[4]})}
    ${D.txt(480,324,'6 exceções em 250 dias',{c:'t2',s:4,n:4,size:10.5})}
    ${[[38.5,'38–39'],[113,'112–114'],[201,'201']].map(([d,t]) => D.txt(X4(d),338,t,{c:'tm',s:4,n:4,size:10})).join('')}
    ${hline(355,605,384,4)}
    ${EXD.map(d => D.curve(`M${X4(d)} 384 L${X4(d)} 348`,{s:4,n:4,w:2,col:'#c2416b'}) + dot(X4(d), 346, 4, 3.5, '#c2416b', [4])).join('')}
    ${[0,50,100,150,200,250].map(d => D.txt(X4(d),398,String(d),{c:'tm',s:4,n:4,size:10})).join('')}
    ${D.box({x:355,y:408,w:118,h:42,t:'π₀₁ = '+pc(100*P01,1),sub:'P(exceção | ontem não)',s:4,n:4,badge:false,c:'soft',fs:13,fs2:10})}
    ${D.box({x:487,y:408,w:118,h:42,t:'π₁₁ = '+pc(100*P11,1),sub:'P(exceção | ontem sim)',s:4,n:4,badge:false,c:'gold',fs:13,fs2:10})}
    ${D.txt(480,469,'n₀₀ = '+NN.n00+' · n₀₁ = '+NN.n01+' · n₁₀ = '+NN.n10+' · n₁₁ = '+NN.n11,{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,487,'LRind = '+f(LRIND,2)+' (p = '+pc(100*chi1(LRIND),3)+'): rejeita',{c:'tmb',s:4,n:4,hot:[4],size:11})}
    ${D.txt(480,505,'LRcc = '+f(LRUC,2)+' + '+f(LRIND,2)+' = '+f(LRCC,2)+' (χ²₂, p = '+pc(100*chi2(LRCC),3)+')',{c:'t2',s:4,n:4,hot:[4],size:10.5})}
    ${D.txt(480,523,'Kupiec aceita a taxa, mas as exceções vêm em bloco',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,540,'dias 38–39 e 112–114: choques seguidos',{c:'tm',s:4,n:4,size:10})}

    ${E_([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'FRTB · HORIZONTES DE LIQUIDEZ',s:5,n:5,hot:[5]})}
    ${D.txt(731,328,'ES por horizonte (R$ mi)',{c:'t2',s:5,n:5,size:10.5})}${D.txt(859,328,'termo ES²·ΔLH/10',{c:'t2',s:5,n:5,size:10.5})}
    ${hline(672,918,430,5)}
    ${D.bars({x:672,y:346,w:118,h:84,vals:ESJ,max:2.2,gap:4,s:5,n:5,vlabels:ESJ.map(v => f(v,1)),labels:LH.map(String),lsize:10,cols:() => '#b9c3ce'})}
    ${D.bars({x:800,y:346,w:118,h:84,vals:TERM,max:mx5,gap:4,s:5,n:5,vlabels:TERM.map(v => f(v,2)),labels:LH.map(String),lsize:10})}
    ${D.txt(795,458,'rótulos: horizonte de liquidez LH (dias)',{c:'tm',s:5,n:5,size:10})}
    ${D.txt(795,478,'ES = √('+TERM.map(v => f(v,2)).join(' + ')+')',{c:'t2',s:5,n:5,hot:[5],size:10.5})}
    ${D.txt(795,497,'= R$ '+f(ESF,2)+' mi',{c:'tmb',s:5,n:5,hot:[5],size:12})}
    ${D.txt(795,516,'contra ES₁₀ = R$ 2,00 mi: +'+f(100*(ESF/ESJ[0]-1),0)+'% por ativos ilíquidos',{c:'t2',s:5,n:5,hot:[5],size:10.5})}
    ${D.txt(795,534,'ES(P, j): fatores com horizonte ≥ LHⱼ',{c:'tm',s:5,n:5,size:10})}
    `;
  },
  steps:[
    {t:'VaR paramétrico', d:'$q_{99\\%}$ da perda', cap:'O VaR 99% é o quantil da perda: com σ = 1,5% ao dia, a normal dá 3,49% (R$ 3,49 milhões em R$ 100 milhões). Uma t de Student de 4 g.l., com o mesmo σ, dá 3,97%, porque sua cauda é mais pesada.',
      ex:'\\mathrm{VaR}_{99\\%}=2{,}326\\cdot1{,}5='+tx(VN(.99),2)+'\\%'},
    {t:'VaR histórico', d:'$L_{(5)}$ de 500 dias', cap:'Sem supor distribuição, ordena-se as perdas de 500 dias: o VaR 99% é a 5ª pior, 4,51%. Uma normal calibrada no desvio-padrão da própria amostra (1,46%) daria apenas 3,40%: a cauda empírica é mais pesada.',
      ex:'\\mathrm{VaR}=L_{(5)}='+tx(VH,2)+'\\%'},
    {t:'Expected Shortfall', d:'$E[L\\mid L\\ge \\mathrm{VaR}]$', cap:'O Expected Shortfall é a perda média além do VaR, e é coerente (subaditivo). Na normal, ES 99% = 4,00%; na t de 4 g.l., 5,54%, 1,39 vez o VaR: a cauda pesada pesa mais no ES do que no VaR.',
      ex:'\\mathrm{ES}_{99\\%}=\\sigma\\,\\varphi(z)/0{,}01='+tx(EN(.99),2)+'\\%'},
    {t:'Kupiec e semáforo', d:'$LR_{uc}\\sim\\chi^2_1$', cap:'Backtest de 250 dias a 99%: esperam-se 2,5 exceções, e há 6. O teste de Kupiec dá LR = 3,56, abaixo de 3,84 (p = 5,9%): não rejeita. Em Basileia, 6 exceções é zona amarela, com fator de capital 3,50.',
      ex:'LR_{uc}='+tx(LRUC,2)+'<3{,}84'},
    {t:'Independência', d:'$LR_{ind}\\sim\\chi^2_1$', cap:'Christoffersen testa se as exceções são independentes. Aqui, depois de uma exceção, a chance de outra é 50%, contra 1,2% após um dia normal: LR = 15,92 (p = 0,007%), então o modelo é rejeitado.',
      ex:'\\pi_{11}=\\tfrac{3}{6}=0{,}50,\\ \\pi_{01}=\\tfrac{3}{243}='+tx(P01,3)},
    {t:'FRTB e liquidez', d:'$\\mathrm{ES}=\\sqrt{\\sum\\cdots}$', cap:'No FRTB, o ES a 97,5% é calculado por horizontes de liquidez (10 a 120 dias) e agregado pela raiz da soma dos termos ES²·ΔLH/10. Com os ES do exemplo, o total é R$ 3,42 milhões, contra R$ 2,00 milhões só no horizonte de 10 dias.',
      ex:'\\sqrt{4{,}00+2{,}56+2{,}88+1{,}28+0{,}96}='+tx(ESF,2), ms:5400}
  ],
  fm:[
    {n:0, tex:'\\mathrm{VaR}_\\alpha=\\inf\\{x:\\ P(L\\le x)\\ge\\alpha\\}=\\mu+\\sigma z_\\alpha', lbl:'VaR: quantil da perda (normal: μ + σ·zα)'},
    {n:1, tex:'\\widehat{\\mathrm{VaR}}_{99\\%}=L_{(\\lceil 0{,}01\\,n\\rceil)}', lbl:'VaR histórico: pior perda de posto 1%·n'},
    {n:2, tex:'\\mathrm{ES}_\\alpha=\\tfrac{1}{1-\\alpha}\\int_\\alpha^1\\mathrm{VaR}_u\\,du', lbl:'Expected Shortfall (Acerbi–Tasche)'},
    {n:3, tex:'LR_{uc}=-2\\ln\\dfrac{(1-p)^{n-x}p^{x}}{(1-\\hat p)^{n-x}\\hat p^{x}}', lbl:'Kupiec: proporção de exceções'},
    {n:4, tex:'LR_{ind}=-2\\ln\\dfrac{(1-\\pi)^{n_0}\\pi^{n_1}}{(1-\\pi_{01})^{n_{00}}\\pi_{01}^{n_{01}}(1-\\pi_{11})^{n_{10}}\\pi_{11}^{n_{11}}}', lbl:'Christoffersen: independência das exceções'},
    {n:5, tex:'\\mathrm{ES}=\\sqrt{\\mathrm{ES}_T(P)^2+\\sum_{j\\ge2}\\Big(\\mathrm{ES}_T(P,j)\\sqrt{\\tfrac{LH_j-LH_{j-1}}{T}}\\Big)^{2}}', lbl:'FRTB: ES por horizonte de liquidez'}
  ],
  charts:[
    {name:'VaR e ES × confiança', prov:'calc', note:'VaR e ES da perda diária, na normal e na t de 4 g.l. com σ = 1,5%, em função do nível de confiança. A t pesa a cauda: em 99,9% o ES chega a 10,3% contra 5,1% da normal.',
      fn: api => {
        const A = [.9,.925,.95,.96,.97,.975,.98,.985,.99,.995,.999];
        const s = fn => A.map(a => [Math.round(a*1000)/10, fn(a)]);
        return DL.C.lines({xmin:90, xmax:99.9, ymin:0, ymax:10, xl:'nível de confiança (%)', yl:'perda diária (%)', xt:[90,92.5,95,97.5,99,99.9], yt:[0,2,4,6,8,10], xf:v => f(v,1), tf:v => api.nf(v,2), l:44,
          series:[{name:'VaR normal', pts:s(VN), col:DL.SER[5], w:2.2, dash:[5,4]},{name:'ES normal', pts:s(EN), col:DL.SER[5], w:2.4},{name:'VaR t₄', pts:s(VT), col:DL.SER[0], w:2.2, dash:[5,4]},{name:'ES t₄', pts:s(ET), col:DL.SER[0], w:2.6}], marks:[{x:97.5, label:'ES FRTB'},{x:99, label:'VaR 99%'}], dur:2400})(api);
      }},
    {name:'Semáforo de Basileia', prov:'calc', note:'Probabilidade acumulada de até k exceções em 250 dias com cobertura de 99%. Verde chega a 89,2% (k = 4), amarelo a 99,97% (k = 9) e o vermelho começa com 10 exceções.',
      fn: api => {
        const pts = []; for (let k=0;k<=14;k++) pts.push([k, 100*cum(k)]);
        return DL.C.lines({xmin:0, xmax:14, ymin:0, ymax:100, xl:'exceções k em 250 dias', yl:'P(X ≤ k) (%)', xt:[0,2,4,6,8,10,12,14], yt:[0,25,50,75,100], xf:v => String(v), tf:v => api.nf(v,2)+'%',
          series:[{name:'Bin(250; 1%) acumulada', pts, col:DL.SER[0], w:2.6}], marks:[{x:4.5, label:'verde'},{x:9.5, label:'amarelo'}], dur:2400})(api);
      }}
  ],
  cards:{
    oque:'Mede a perda de mercado possível numa janela: o VaR dá o quantil, o ES a média além dele, e o backtest confere se as exceções têm a frequência e a dispersão prometidas.',
    intuicao:'O VaR diz onde a cauda começa; o ES diz quanto dói lá dentro. E o backtest só passa se as exceções forem raras e também espalhadas no tempo.',
    quando:'Limites de mesa, capital de mercado (Basileia, FRTB) e validação de modelos internos de carteiras de negociação.',
    limite:'O VaR ignora o que vem além do quantil e não é subaditivo; poucas exceções dão testes de baixo poder, e a cauda empírica de 500 dias é ruidosa.',
    custo:'Barato na normal ou histórico; caro com simulação completa de preço e com o ES do FRTB, que roda por horizonte de liquidez.'
  },
  refs:[
    {k:'paper', t:'Artzner, P.; Delbaen, F.; Eber, J.-M.; Heath, D. (1999). Coherent measures of risk. Mathematical Finance, 9(3), 203–228.', u:'https://doi.org/10.1111/1467-9965.00068'},
    {k:'paper', t:'Acerbi, C.; Tasche, D. (2002). On the coherence of expected shortfall. Journal of Banking & Finance, 26(7), 1487–1503.', u:'https://doi.org/10.1016/S0378-4266(02)00283-2'},
    {k:'paper', t:'Kupiec, P. H. (1995). Techniques for verifying the accuracy of risk measurement models. The Journal of Derivatives, 3(2), 73–84.', u:'https://doi.org/10.3905/jod.1995.407942'},
    {k:'paper', t:'Christoffersen, P. F. (1998). Evaluating interval forecasts. International Economic Review, 39(4), 841–862.', u:'https://doi.org/10.2307/2527341'}
  ],
  books:[]
});
})();
