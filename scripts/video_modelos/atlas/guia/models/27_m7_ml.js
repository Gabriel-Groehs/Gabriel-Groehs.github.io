/* Aprendizado Estatístico (guia, cap. 27) — gradient boosting de PD como descida de gradiente funcional, parada antecipada e calibração de Platt.
   Carteira SIMULADA (gerador congruencial fixo, semente 2024): u = utilização do limite, t = tempo de relacionamento (ambos em [0,1]),
   PD verdadeira = expit(−3,6 + 5,5·u² − 1,6·t); 80 tomadores de treino, 400 de validação, 2.000 fora do tempo (OOT).
   Boosting: F0 = logit(ȳ); resíduo r = y − p; toco (stump) por mínimos quadrados em u ou t, folha = média de r; F += ν·h, ν = 0,5, 300 rodadas.
   Conferido em Python (implementação independente): ȳ = 0,175 (14 de 80), F0 = −1,5506, 1º toco u ≤ 0,8095 (−0,0956 | +0,3544),
   M* = 44 (perda de validação 0,2997), m = 300: treino 0,2078 e validação 0,3207; Platt na validação (m = 300): a = 0,748, b = −0,422;
   OOT: Brier 0,1154 → 0,1104, ECE 0,065 → 0,043. */
(function(){
const lcg = seed => { let s = seed>>>0; return () => { s = (s*1664525+1013904223)>>>0; return s/4294967296; }; };
const expit = z => 1/(1+Math.exp(-z)), logit = p => Math.log(p/(1-p));
const PT = (u,t) => expit(-3.6 + 5.5*u*u - 1.6*t);
const NTR = 80, NVA = 400, NOO = 2000, M = 300, NU = .5, MINL = 2;
const rnd = lcg(2024), DATA = [];
for (let i=0;i<NTR+NVA+NOO;i++){ const u = rnd(), t = rnd(), y = rnd() < PT(u,t) ? 1 : 0; DATA.push([u,t,y]); }
const TR = DATA.slice(0,NTR), VA = DATA.slice(NTR,NTR+NVA), OO = DATA.slice(NTR+NVA);
const YBAR = TR.reduce((s,d) => s+d[2], 0)/NTR, NDEF = TR.reduce((s,d) => s+d[2], 0), F0 = logit(YBAR);
const ORD = [0,1].map(j => TR.map((_,i) => i).sort((a,b) => TR[a][j]-TR[b][j]));   // ordenação estável por atributo
const FT = new Float64Array(NTR).fill(F0), STUMP = [];
const FV = [new Float64Array(NVA).fill(F0)], FO = [new Float64Array(NOO).fill(F0)];
const LL = (S, F) => { let t = 0; S.forEach((d,i) => { const p = Math.min(Math.max(expit(F[i]),1e-12),1-1e-12); t -= d[2]*Math.log(p)+(1-d[2])*Math.log(1-p); }); return t/S.length; };
const LTR = [LL(TR,FT)], LVA = [LL(VA,FV[0])];
let R1 = null;
for (let m=0;m<M;m++){
  const res = TR.map((d,i) => d[2] - expit(FT[i]));
  if (m === 0) R1 = res.slice();
  let best = null;
  for (let j=0;j<2;j++){
    const o = ORD[j]; let cs = [], a = 0; o.forEach(i => { a += res[i]; cs.push(a); }); const tot = cs[NTR-1];
    for (let i=MINL;i<=NTR-MINL;i++){
      if (TR[o[i]][j] === TR[o[i-1]][j]) continue;
      const sc = cs[i-1]*cs[i-1]/i + (tot-cs[i-1])*(tot-cs[i-1])/(NTR-i);
      if (best === null || sc > best.sc) best = {sc, j, i, o, cs, tot};
    }
  }
  const {j, i, o, cs, tot} = best, c = (TR[o[i-1]][j]+TR[o[i]][j])/2, vl = cs[i-1]/i, vr = (tot-cs[i-1])/(NTR-i);
  STUMP.push({j, c, vl, vr, nl:i});
  TR.forEach((d,k) => { FT[k] += NU*(d[j] <= c ? vl : vr); });
  const fv = FV[m].slice(); VA.forEach((d,k) => { fv[k] += NU*(d[j] <= c ? vl : vr); }); FV.push(fv);
  const fo = FO[m].slice(); OO.forEach((d,k) => { fo[k] += NU*(d[j] <= c ? vl : vr); }); FO.push(fo);
  LTR.push(LL(TR,FT)); LVA.push(LL(VA,fv));
}
const KS = LVA.indexOf(Math.min(...LVA));
const predF = (u, t, k) => { let f = F0; for (let m=0;m<k;m++){ const s = STUMP[m]; f += NU*((s.j === 0 ? u : t) <= s.c ? s.vl : s.vr); } return f; };
const platt = (S, F) => { let a = 1, b = 0;
  for (let it=0;it<25;it++){ let g0=0,g1=0,h00=0,h01=0,h11=0;
    S.forEach((d,i) => { const x = F[i], p = expit(a*x+b), w = p*(1-p); g0 += (p-d[2])*x; g1 += (p-d[2]); h00 += w*x*x; h01 += w*x; h11 += w; });
    const det = h00*h11-h01*h01, da = (h11*g0-h01*g1)/det, db = (-h01*g0+h00*g1)/det; a -= da; b -= db; }
  return {a, b}; };
const PL = platt(VA, FV[M]);
const EDG = [0,.03,.06,.1,.15,.22,.32,.45,.6,.8,1.0001];
const bins = pr => { const out = []; for (let q=0;q<EDG.length-1;q++){ let sp=0, sy=0, n=0; OO.forEach((d,i) => { const p = pr[i]; if (p >= EDG[q] && p < EDG[q+1]){ sp += p; sy += d[2]; n++; } }); if (n) out.push([sp/n, sy/n, n]); } return out; };
const PRAW = Array.from(FO[M], expit), PCAL = Array.from(FO[M], z => expit(PL.a*z+PL.b));
const BRAW = bins(PRAW), BCAL = bins(PCAL);
const ece = b => b.reduce((s,q) => s + q[2]/NOO*Math.abs(q[0]-q[1]), 0);
const brier = pr => pr.reduce((s,p,i) => s + (p-OO[i][2])**2, 0)/NOO;
const ECE0 = ece(BRAW), ECE1 = ece(BCAL), BR0 = brier(PRAW), BR1 = brier(PCAL);
const NSPL = j => STUMP.slice(0,KS).filter(s => s.j === j).length;
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const path = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');
const S1 = STUMP[0], PU = (u, k) => expit(predF(u, .5, k));

DL.model({
  id:'ml', name:'Aprendizado Estatístico', full:'Gradient boosting de PD: pseudo-resíduos, parada antecipada e calibração', year:2001,
  authors:'Jerome H. Friedman', venue:'Annals of Statistics',
  fam:'m7', tipo:'sup', apps:['tab'],
  summary:'O gradient boosting soma árvores rasas, cada uma corrigindo o resíduo y − p das anteriores. Sem parada antecipada ele decora o treino e fica confiante demais: a calibração de Platt devolve a PD honesta.',
  diaTitle:'F₀, pseudo-resíduos, toco, passo ν, parada antecipada e calibração de Platt',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const sb = D.sb;
    const E = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`, {s:n, n, col:col||'#7d8b9b', w:1.3});
    const leg = (x, y, col, t, n) => D.curve(`M${x} ${y} L${x+16} ${y}`, {s:n, n, col, w:2.6}) + D.txt(x+21, y+4, t, {c:'tm', a:'start', s:n, n, size:10.5});
    /* P1: dispersão u × t */
    const SX = u => 46 + 238*u, SY = t => 224 - 150*t;
    const dots = y => TR.filter(d => d[2] === y).map(d => `<circle cx="${SX(d[0]).toFixed(1)}" cy="${SY(d[1]).toFixed(1)}" r="${y ? 4 : 2.7}"/>`).join('');
    /* P2: resíduos ordenados por u */
    const SO = TR.map((d,i) => i).sort((a,b) => TR[a][0]-TR[b][0]), bw = 250/NTR;
    const resb = SO.map((i,q) => { const r = R1[i], h = Math.abs(r)*66, x = 356 + q*bw;
      return `<rect class="gr" x="${x.toFixed(1)}" y="${r >= 0 ? (150-h).toFixed(1) : 150}" width="${(bw-.7).toFixed(1)}" height="${h.toFixed(1)}" fill="${r >= 0 ? 'var(--bc)' : '#b7c0cb'}" fill-opacity=".88" ${D.dat({s:1,n:1,hot:[1]})}/>`; }).join('');
    /* P4: p(u | t = .5) */
    const PX = u => 50 + 240*u, PY = p => 482 - 114*p;
    const pc = k => path(Array.from({length:41}, (_,q) => [PX(q/40), PY(PU(q/40, k))]));
    /* P5: perdas */
    const LX = m => 376 + 230*m/M, LY = v => 470 - 124*(v-.15)/.35;
    /* P6: confiabilidade */
    const RX = p => 696 + 120*p, RY = p => 470 - 120*p;
    const ptsb = (B, col, r) => B.map(q => `<circle cx="${RX(q[0]).toFixed(1)}" cy="${RY(q[1]).toFixed(1)}" r="${r}" style="fill:${col};fill-opacity:.85;stroke:#fff;stroke-width:.8"/>`).join('');
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'DADOS · 80 TOMADORES · F₀',s:0,n:0,hot:[0]})}
    ${hline(46,284,224,0)}${D.curve(`M46 74 L46 224`,{s:0,n:0,col:'#7d8b9b',w:1.3})}
    <g class="bx soft" ${D.dat({s:0,n:0,hot:[]})}>${dots(0)}</g><g class="bx gold" ${D.dat({s:0,n:0,hot:[0]})}>${dots(1)}</g>
    ${D.txt(46,64,'t: relacionamento',{c:'tm',a:'start',s:0,n:0,size:10.5})}${D.txt(284,240,'u: utilização do limite',{c:'tm',a:'end',s:0,n:0,size:10.5})}
    ${D.txt(165,254,NDEF+' maus de '+NTR+' · ȳ = '+f(YBAR,3),{c:'t2',s:0,n:0,size:11})}
    ${D.txt(165,268,'F₀ = logit(ȳ) = '+f(F0,3),{c:'tmb',s:0,n:0,hot:[0],size:11.5})}

    ${E([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'PSEUDO-RESÍDUOS · r = y − p',s:1,n:1,hot:[1]})}
    ${resb}${hline(354,608,150,1)}
    ${D.txt(480,64,'+'+f(R1[TR.findIndex(d => d[2])],3)+' nos '+NDEF+' maus',{c:'tmb',s:1,n:1,hot:[1],size:11.5})}
    ${D.txt(480,236,f(R1[TR.findIndex(d => !d[2])],3)+' nos '+(NTR-NDEF)+' bons',{c:'tmb',s:1,n:1,hot:[1],size:11.5})}
    ${D.txt(480,196,'tomadores ordenados por u',{c:'t2',s:1,n:1,size:11})}
    ${D.txt(480,254,'r = y − p̂ com p̂ = '+f(YBAR,3)+' para todos',{c:'t2',s:1,n:1,size:11})}
    ${D.txt(480,270,'Σr = '+NDEF+'·'+f(1-YBAR,3)+' − '+(NTR-NDEF)+'·'+f(YBAR,3)+' = 0',{c:'t2',s:1,n:1,hot:[1]})}

    ${E([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'ÁRVORE RASA (TOCO) · h₁',s:2,n:2,hot:[2]})}
    ${D.box({x:743,y:50,w:104,h:34,t:(S1.j === 0 ? 'u' : 't')+' ≤ '+f(S1.c,3),sub:null,s:2,n:2,badge:false,fs:13})}
    ${E([[772,84],[772,100],[722,100],[722,118]],{s:2,n:2})}${E([[818,84],[818,100],[868,100],[868,118]],{s:2,n:2})}
    ${D.txt(748,98,'sim',{c:'tm',a:'end',s:2,n:2,size:10})}${D.txt(842,98,'não',{c:'tm',a:'start',s:2,n:2,size:10})}
    ${D.box({x:666,y:118,w:112,h:46,t:f(S1.vl,3),sub:'n = '+S1.nl+' · média de r',s:2,n:2,c:'soft',badge:false,fs:15,fs2:10.5})}
    ${D.box({x:812,y:118,w:112,h:46,t:'+'+f(S1.vr,3),sub:'n = '+(NTR-S1.nl)+' · média de r',s:2,n:2,c:'gold',badge:false,fs:15,fs2:10.5})}
    ${D.txt(795,188,'folha = média de r (mínimos quadrados)',{c:'t2',s:2,n:2,size:11})}
    ${D.txt(795,208,'ν·h₁ = '+f(NU*S1.vl,3)+' | +'+f(NU*S1.vr,3)+' (ν = '+f(NU,1)+')',{c:'tmb',s:2,n:2,hot:[2],size:11.5})}
    ${D.txt(795,236,'em '+KS+' rodadas: '+NSPL(0)+' tocos em u, '+NSPL(1)+' em t',{c:'t2',s:2,n:2,size:11})}
    ${D.txt(795,254,'rodadas 2 e 3: de novo u ≤ '+f(STUMP[1].c,3),{c:'t2',s:2,n:2,size:11})}
    ${D.txt(795,270,'cada toco corrige o que sobrou',{c:'t2',s:2,n:2})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'SOMA COM ENCOLHIMENTO · F = F + ν·h',s:3,n:3,hot:[3]})}
    ${leg(34,336,'#7d8b9b','verdadeira',3)}${leg(126,336,DL.SER[0],'m = 1',3)}${leg(196,336,DL.SER[1],'m = 10',3)}
    ${leg(34,352,DL.SER[2],'m = '+KS+' (M*)',3)}${leg(126,352,DL.SER[4],'m = '+M,3)}
    ${hline(50,290,482,3)}${D.curve(`M50 368 L50 482`,{s:3,n:3,col:'#7d8b9b',w:1.3})}
    ${[[0,'0'],[.5,'0,5'],[1,'1']].map(([v,t]) => D.txt(44,PY(v)+4,t,{c:'tm',a:'end',s:3,n:3,size:10})).join('')}
    ${[0,.5,1].map(u => D.txt(PX(u),496,f(u,1).replace(',0','').replace('0,5','0,5'),{c:'tm',s:3,n:3,size:10})).join('')}
    ${D.curve(path(Array.from({length:41}, (_,q) => [PX(q/40), PY(PT(q/40,.5))])),{c:'dash',s:3,n:3,w:1.8})}
    ${[[1,0],[10,1],[KS,2],[M,4]].map(([k,ci]) => D.curve(pc(k),{s:3,n:3,col:DL.SER[ci],w:ci === 2 ? 2.8 : 2})).join('')}
    ${D.txt(170,512,'PD(u | t = 0,5) · eixo x: utilização u',{c:'t2',s:3,n:3,size:11})}
    ${D.txt(165,530,'u=0,9: '+f(PU(.9,1),2)+'→'+f(PU(.9,KS),2)+'→'+f(PU(.9,M),2)+' · real '+f(PT(.9,.5),2),{c:'tmb',s:3,n:3,hot:[3],size:11.5})}
    ${D.txt(165,546,'m grande demais acompanha o ruído',{c:'t2',s:3,n:3,size:11})}

    ${E([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'PARADA ANTECIPADA · PERDA × RODADAS',s:4,n:4,hot:[4]})}
    ${leg(372,336,DL.SER[0],'treino',4)}${leg(450,336,DL.SER[4],'validação',4)}
    ${hline(376,606,470,4)}${D.curve(`M376 346 L376 470`,{s:4,n:4,col:'#7d8b9b',w:1.3})}
    ${[[.2,'0,2'],[.3,'0,3'],[.4,'0,4'],[.5,'0,5']].map(([v,t]) => D.txt(370,LY(v)+4,t,{c:'tm',a:'end',s:4,n:4,size:10})).join('')}
    ${[0,100,200,300].map(m => D.txt(LX(m),484,String(m),{c:'tm',s:4,n:4,size:10})).join('')}
    ${D.curve(path(LTR.map((v,m) => [LX(m), LY(v)])),{s:4,n:4,col:DL.SER[0],w:2.4})}${D.curve(path(LVA.map((v,m) => [LX(m), LY(v)])),{s:4,n:4,col:DL.SER[4],w:2.4})}
    ${D.curve(`M${LX(KS).toFixed(1)} 346 L${LX(KS).toFixed(1)} 470`,{c:'dash',s:4,n:4,w:1.5})}
    <g class="bx" ${D.dat({s:4,n:4})}><circle cx="${LX(KS).toFixed(1)}" cy="${LY(LVA[KS]).toFixed(1)}" r="4.5"/></g>
    ${D.txt(LX(KS)+8,LY(LVA[KS])-8,'M* = '+KS,{c:'tmb',a:'start',s:4,n:4,hot:[4],size:11.5})}
    ${D.txt(480,500,'rodadas m (log-loss)',{c:'t2',s:4,n:4,size:11})}
    ${D.txt(480,518,'m = '+KS+': validação '+f(LVA[KS],3)+' (mínimo)',{c:'tmb',s:4,n:4,hot:[4],size:11.5})}
    ${D.txt(480,534,'m = '+M+': treino '+f(LTR[M],3)+' · validação '+f(LVA[M],3),{c:'t2',s:4,n:4,hot:[4],size:11})}
    ${D.txt(480,547,'treino cai sempre; validação faz um U',{c:'t2',s:4,n:4})}

    ${E([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'CALIBRAÇÃO DE PLATT · OOT',s:5,n:5,hot:[5]})}
    ${hline(696,816,470,5)}${D.curve(`M696 350 L696 470`,{s:5,n:5,col:'#7d8b9b',w:1.3})}
    ${D.curve(`M${RX(0)} ${RY(0)} L${RX(1)} ${RY(1)}`,{c:'dash',s:5,n:5,w:1.3})}
    ${[[0,'0'],[.5,'0,5'],[1,'1']].map(([v,t]) => D.txt(690,RY(v)+4,t,{c:'tm',a:'end',s:5,n:5,size:10}) + D.txt(RX(v),484,t,{c:'tm',s:5,n:5,size:10})).join('')}
    <g ${D.dat({s:5,n:5,hot:[5]})}>${ptsb(BRAW,DL.SER[4],3.6)}</g><g ${D.dat({s:5,n:5,hot:[]})}>${ptsb(BCAL,DL.SER[0],3.6)}</g>
    ${D.txt(758,344,'frequência observada × PD',{c:'t2',s:5,n:5,size:10.5})}
    ${D.curve(`M836 372 L852 372`,{s:5,n:5,col:DL.SER[4],w:2.6})}${D.txt(858,376,'bruta',{c:'tm',a:'start',s:5,n:5,size:10.5})}
    ${D.curve(`M836 392 L852 392`,{s:5,n:5,col:DL.SER[0],w:2.6})}${D.txt(858,396,'Platt',{c:'tm',a:'start',s:5,n:5,size:10.5})}
    ${D.txt(795,512,'p̃ = σ(a·s + b): a = '+f(PL.a,3)+' · b = '+f(PL.b,3),{c:'tmb',s:5,n:5,hot:[5],size:11.5})}
    ${D.txt(795,528,'ECE '+f(ECE0,3)+' → '+f(ECE1,3)+' · Brier '+f(BR0,4)+' → '+f(BR1,4),{c:'tmb',s:5,n:5,hot:[5],size:11.5})}
    ${D.txt(795,544,'a < 1: modelo confiante demais; 2.000 OOT',{c:'t2',s:5,n:5,size:11})}
    `;
  },
  steps:[
    {t:'Ponto de partida', d:'$F_0=\\mathrm{logit}(\\bar y)$', cap:`O boosting começa com uma constante: o log-chance da taxa de default da amostra. Com ${NDEF} maus em ${NTR} tomadores, ȳ = ${f(YBAR,3)} e <b>F₀ = ${f(F0,3)}</b>, a mesma PD para todos.`,
      ex:'F_0=\\ln\\tfrac{'+tx(YBAR,3)+'}{'+tx(1-YBAR,3)+'}='+tx(F0,3)},
    {t:'Pseudo-resíduos', d:'$r_i=y_i-\\hat p_i$', cap:`O gradiente negativo da log-loss é só o default observado menos a PD prevista. Cada mau tem resíduo <b>+${f(1-YBAR,3)}</b> e cada bom ${f(-YBAR,3)}: é o que a próxima árvore tentará explicar.`,
      ex:'r=1-'+tx(YBAR,3)+'='+tx(1-YBAR,3)+';\\ \\ r=0-'+tx(YBAR,3)+'='+tx(-YBAR,3)},
    {t:'Árvore rasa', d:'$h_m=\\arg\\min\\sum(r-h)^2$', cap:`Um toco ajusta os resíduos por mínimos quadrados: na rodada 1 ele divide em ${S1.j === 0 ? 'u (utilização)' : 't'} ≤ ${f(S1.c,3)}, com folhas <b>${f(S1.vl,3)}</b> e <b>+${f(S1.vr,3)}</b>. A folha é a média de r.`,
      ex:'u\\le'+tx(S1.c,3)+'\\Rightarrow'+tx(S1.vl,3)+'\\ |\\ +'+tx(S1.vr,3)},
    {t:'Soma com ν', d:'$F_m=F_{m-1}+\\nu h_m$', cap:`Cada árvore entra com passo ν = ${f(NU,1)}. Em u = 0,9 e t = 0,5 a PD vai de ${f(PU(.9,1),2)} (m = 1) a ${f(PU(.9,KS),2)} (m = ${KS}), perto da verdadeira ${f(PT(.9,.5),2)}; com m = ${M} sobe a ${f(PU(.9,M),2)}.`,
      ex:'\\hat p(0{,}9)='+tx(PU(.9,1),2)+'\\to'+tx(PU(.9,KS),2)+'\\to'+tx(PU(.9,M),2)},
    {t:'Parada antecipada', d:'$M^*=\\arg\\min L_{val}$', cap:`O treino melhora sempre (${f(LTR[0],3)} → ${f(LTR[M],3)}), mas a validação faz um U e atinge o mínimo ${f(LVA[KS],3)} em <b>M* = ${KS}</b>. Passar disso é decorar o ruído: com m = ${M} a validação volta a ${f(LVA[M],3)}.`,
      ex:'M^*='+KS+';\\ \\ L_{val}='+tx(LVA[KS],3)+'\\lt'+tx(LVA[M],3)},
    {t:'Calibração de Platt', d:'$\\tilde p=\\sigma(a\\,s+b)$', cap:`O modelo com m = ${M} ordena bem mas é confiante demais. Uma logística na validação dá a = ${f(PL.a,3)} &lt; 1 e reduz o ECE fora do tempo de ${f(ECE0,3)} para <b>${f(ECE1,3)}</b>, e o Brier de ${f(BR0,4)} para ${f(BR1,4)}.`,
      ex:'\\tilde p=\\sigma('+tx(PL.a,3)+'\\,s'+tx(PL.b,3)+');\\ \\ ECE:\\ '+tx(ECE0,3)+'\\to'+tx(ECE1,3), ms:5400}
  ],
  fm:[
    {n:0, tex:'F_0(x)=\\arg\\min_c\\sum_i L(y_i,c)=\\mathrm{logit}(\\bar y)', lbl:'constante inicial: log-chances da taxa de default'},
    {n:1, tex:'r_{im}=-\\Big[\\tfrac{\\partial L(y_i,F)}{\\partial F}\\Big]_{F_{m-1}}=y_i-\\hat p_i', lbl:'pseudo-resíduo: gradiente negativo da log-loss'},
    {n:2, tex:'h_m=\\arg\\min_{h}\\sum_i\\big(r_{im}-h(x_i)\\big)^2', lbl:'toco ajustado aos resíduos por mínimos quadrados'},
    {n:3, tex:'F_m(x)=F_{m-1}(x)+\\nu\\,h_m(x),\\qquad 0<\\nu\\le1', lbl:'passo pequeno (shrinkage)'},
    {n:4, tex:'M^{*}=\\arg\\min_{m}\\ \\tfrac1{n_v}\\sum_{i\\in\\mathrm{val}}L\\big(y_i,F_m(x_i)\\big)', lbl:'parada antecipada pela perda de validação'},
    {n:5, tex:'\\tilde p=\\mathrm{expit}\\big(a\\,s(x)+b\\big)', lbl:'calibração de Platt sobre o escore s = F_M'},
    {n:5, tex:'\\mathrm{BS}=\\tfrac1n\\sum_i(\\hat p_i-y_i)^2', lbl:'Brier score na amostra fora do tempo'}
  ],
  charts:[
    {name:'Perda por rodada de boosting', prov:'sim', note:'Carteira simulada (semente fixa): 80 de treino e 400 de validação, toco com ν = 0,5. O treino cai sempre; a validação faz um U com mínimo em m = 44. Ilustração, não resultado de carteira real.',
      fn: api => DL.C.lines({xmin:0, xmax:M, ymin:.15, ymax:.5, xl:'rodadas de boosting m', yl:'log-loss', xt:[0,50,100,150,200,250,300], yt:[.15,.2,.3,.4,.5], xf:v => f(v,0), yf:v => f(v,2), tf:v => api.nf(v,3), endLabels:false,
        series:[{name:'treino', pts:LTR.map((v,m) => [m,v]), col:DL.SER[0], w:2.4},{name:'validação', pts:LVA.map((v,m) => [m,v]), col:DL.SER[4], w:2.6}], dur:2400})(api)},
    {name:'Diagrama de confiabilidade (OOT)', prov:'sim', note:'2.000 casos fora do tempo, faixas de PD prevista pelo modelo com m = 300, antes e depois de Platt ajustado na validação. Pontos sobre a diagonal = PD honesta; simulação.',
      fn: api => DL.C.lines({xmin:0, xmax:1, ymin:0, ymax:1, xl:'PD prevista', yl:'taxa de default observada', xt:[0,.25,.5,.75,1], yt:[0,.25,.5,.75,1], xf:v => f(v,2), yf:v => f(v,2), tf:v => api.nf(v,3), endLabels:false,
        series:[{name:'calibração perfeita', pts:[[0,0],[1,1]], col:DL.SER[1], dash:[5,4]},{name:'bruta (m = '+M+')', pts:BRAW.map(q => [q[0],q[1]]), col:DL.SER[4], w:2.4},{name:'Platt', pts:BCAL.map(q => [q[0],q[1]]), col:DL.SER[0], w:2.4}], dur:2400})(api)}
  ],
  cards:{
    oque:'Aprendizado de máquina como engenharia de generalização: viés e variância, validação fora do tempo, boosting, calibração e interpretabilidade.',
    intuicao:'Cada árvore rasa corrige o resíduo das anteriores; parar na validação evita decorar o ruído, e Platt devolve probabilidade honesta ao escore.',
    quando:'PD e LGD em dados tabulares (LightGBM, XGBoost, Spark GBT), challenger de scorecards, SHAP para motivos de recusa e monitoramento de modelos.',
    limite:'AUC alto não garante PD calibrada nem estável fora do tempo; exige restrições monotônicas, validação OOT sem vazamento e governança de risco de modelo.',
    custo:'Cada rodada ajusta uma árvore em O(n·p log n); centenas de rodadas e validação cruzada escalam bem em Spark, e SHAP exato em árvores é polinomial.'
  },
  refs:[
    {k:'paper', t:'Friedman, J. H. (2001). Greedy Function Approximation: A Gradient Boosting Machine. Annals of Statistics, 29(5), 1189–1232.', u:'https://doi.org/10.1214/aos/1013203451'},
    {k:'paper', t:'Niculescu-Mizil, A.; Caruana, R. (2005). Predicting Good Probabilities with Supervised Learning. ICML 2005.', u:'https://doi.org/10.1145/1102351.1102430'},
    {k:'paper', t:'Murphy, A. H. (1973). A New Vector Partition of the Probability Score. Journal of Applied Meteorology, 12(4), 595–600.', u:'https://doi.org/10.1175/1520-0450(1973)012<0595:ANVPOT>2.0.CO;2'},
    {k:'read', t:'Breiman, L. (2001). Random Forests. Machine Learning, 45, 5–32.', u:'https://doi.org/10.1023/A:1010933404324'}
  ],
  books:[]
});
})();
