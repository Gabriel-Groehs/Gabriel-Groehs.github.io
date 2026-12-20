/* Análise de Sobrevivência (guia, cap. 30) — modelo de Cox: censura, conjunto de risco, verossimilhança parcial, Breslow e PD lifetime.
   Coorte SIMULADA (gerador congruencial fixo, semente 13): 40 contratos, x = 1 se renda comprometida > 40% (17 contratos);
   tempos de Weibull (k = 1,5, escala 30 meses, razão de risco verdadeira e^0,9) e censura = mín(36 meses, exponencial de média 45).
   Conferido em Python (implementação independente): 20 defaults e 20 censurados (5 no corte de 36 meses); Newton em 4 passos,
   ℓp(0) = −56,822, ℓ̂p = −54,702, β̂ = 0,9406 (ep 0,4633, z = 2,03), HR = 2,56 (IC 95%: 1,03 a 6,35);
   Kaplan–Meier S(12) = 81,7% (x = 0) e 57,9% (x = 1); Breslow Ĥ0(12) = 0,2065, Ĥ0(36) = 0,8906;
   PD lifetime: 12 meses 18,7% × 41,1%, 36 meses 59,0% × 89,8%. */
(function(){
const lcg = seed => { let s = seed>>>0; return () => { s = (s*1664525+1013904223)>>>0; return s/4294967296; }; };
const N = 40, BETA0 = .9, K = 1.5, LAM = 30, CUT = 36, rnd = lcg(13);
const RAW = [];
for (let i=0;i<N;i++){ const x = rnd() < .4 ? 1 : 0, U1 = rnd(), U2 = rnd(), T = LAM*Math.pow(-Math.log(U1)/Math.exp(BETA0*x), 1/K), C = Math.min(CUT, -Math.log(U2)*45); RAW.push({t:Math.min(T,C), d:T <= C ? 1 : 0, x}); }
const D0 = RAW.slice().sort((a,b) => a.t-b.t);
const EV = D0.map((o,i) => i).filter(i => D0[i].d);
const NEV = EV.length, NCEN = N - NEV, NCUT = D0.filter(o => o.t >= CUT && !o.d).length, N1 = D0.filter(o => o.x).length;
const stat = b => { let U = 0, I = 0, ll = 0;
  EV.forEach(i => { let s0 = 0, s1 = 0; for (let j=i;j<N;j++){ const w = Math.exp(b*D0[j].x); s0 += w; s1 += w*D0[j].x; } const xb = s1/s0; U += D0[i].x - xb; I += xb*(1-xb); ll += b*D0[i].x - Math.log(s0); });
  return {U, I, ll}; };
const NEWT = []; let BH = 0;
for (let k=0;k<5;k++){ const s = stat(BH); NEWT.push({b:BH, ll:s.ll}); BH += s.U/s.I; }
const SH = stat(BH), SE = 1/Math.sqrt(SH.I), HR = Math.exp(BH), HLO = Math.exp(BH-1.96*SE), HHI = Math.exp(BH+1.96*SE), LL0 = stat(0).ll;
/* Breslow */
const BRES = []; { let H = 0; EV.forEach(i => { let s0 = 0; for (let j=i;j<N;j++) s0 += Math.exp(BH*D0[j].x); H += 1/s0; BRES.push([D0[i].t, H]); }); }
const H0 = t => { let h = 0; BRES.forEach(p => { if (p[0] <= t) h = p[1]; }); return h; };
const PDL = (t, x) => 1 - Math.exp(-H0(t)*Math.exp(BH*x));
/* Kaplan–Meier por grupo */
const KMG = g => { const idx = D0.map((o,i) => i).filter(i => D0[i].x === g); let S = 1; const pts = [[0,1]];
  idx.forEach(i => { if (D0[i].d){ const nr = idx.filter(j => D0[j].t >= D0[i].t).length; pts.push([D0[i].t, S]); S *= 1-1/nr; pts.push([D0[i].t, S]); } }); pts.push([CUT, S]); return pts; };
const KM0 = KMG(0), KM1 = KMG(1);
const KMat = (pts, t) => { let s = 1; pts.forEach(p => { if (p[0] <= t) s = p[1]; }); return s; };
/* conjunto de risco de exemplo: primeiro default com x = 1 a partir do 6º */
const EK = EV.findIndex((i,k) => k >= 5 && D0[i].x === 1), EI = EV[EK], ET = D0[EI].t;
const RISK = D0.map((o,j) => j >= EI), NRISK = N - EI, NR1 = D0.filter((o,j) => j >= EI && o.x).length;
const SW = D0.reduce((s,o,j) => j >= EI ? s + Math.exp(BH*o.x) : s, 0), PFAIL = Math.exp(BH)/SW;
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pc = (v, d=0) => f(100*v, d) + '%';
const px = (v, d=0) => tx(100*v, d) + '\\%';
const path = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');
const stepsOf = (pts) => pts;

DL.model({
  id:'surv', name:'Sobrevivência', full:'Modelo de Cox: verossimilhança parcial, Breslow e PD lifetime', year:1972,
  authors:'David R. Cox', venue:'Journal of the Royal Statistical Society B',
  fam:'m7', tipo:'sup', apps:['tab'],
  summary:'Em crédito a pergunta é também quando. O Cox estima o efeito do risco sem conhecer o hazard de base: comprometimento alto de renda multiplica o risco por 2,56, e Breslow entrega a PD lifetime que o IFRS 9 pede.',
  diaTitle:'censura, conjunto de risco, verossimilhança parcial, Breslow e PD lifetime',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const sb = D.sb;
    const E = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`, {s:n, n, col:col||'#7d8b9b', w:1.3});
    /* P1: raias */
    const LX = t => 46 + 6.6*t, LY = i => 62 + i*4.1;
    const lanes = D0.map((o,i) => `<rect class="grx" x="46" y="${(LY(i)).toFixed(1)}" width="${(LX(o.t)-46).toFixed(1)}" height="2.3" rx="1" fill="${o.x ? 'var(--bc)' : '#b7c0cb'}" fill-opacity="${o.x ? .9 : .95}" ${D.dat({s:0,n:0,hot:o.x ? [0] : []})}/>`
      + (o.d ? `<circle cx="${LX(o.t).toFixed(1)}" cy="${(LY(i)+1.15).toFixed(1)}" r="2.3" style="fill:#c0392b" ${D.dat({s:0,n:0,hot:[]})}/>`
             : `<circle cx="${LX(o.t).toFixed(1)}" cy="${(LY(i)+1.15).toFixed(1)}" r="2.1" style="fill:#fff;stroke:#5f6b78;stroke-width:1" ${D.dat({s:0,n:0,hot:[]})}/>`)).join('');
    /* P2/P5/P6: eixos de tempo */
    const TX = t => 372 + 6.4*t;
    const sy = S => 70 + 140*(1-S);
    const hy = h => 470 - 50*h;
    const stairs = (pts, X, Y) => path(pts.map(p => [X(p[0]), Y(p[1])]));
    const bres = x => { const pts = [[0,0]]; let h = 0; BRES.forEach(p => { pts.push([p[0], h*Math.exp(BH*x)]); h = p[1]; pts.push([p[0], h*Math.exp(BH*x)]); }); pts.push([CUT, h*Math.exp(BH*x)]); return pts; };
    const lifet = x => { const pts = [[0,0]]; let h = 0; BRES.forEach(p => { pts.push([p[0], 1-Math.exp(-h*Math.exp(BH*x))]); h = p[1]; pts.push([p[0], 1-Math.exp(-h*Math.exp(BH*x))]); }); pts.push([CUT, 1-Math.exp(-h*Math.exp(BH*x))]); return pts; };
    const PX2 = t => 692 + 6*t, PY2 = p => 470 - 120*p;
    /* P3: grade do conjunto de risco */
    const cs = 24;
    /* P4: perfil de ℓp */
    const VX = b => 60 + (b+.5)*88, VY = l => 470 - 21.45*(l+60);
    const prof = path(Array.from({length:55}, (_,i) => { const b = -.5 + i*.05; return [b, stat(b).ll]; }).filter(q => q[1] > -60).map(q => [VX(q[0]), VY(q[1])]));
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'COORTE · 40 CONTRATOS · CENSURA',s:0,n:0,hot:[0]})}
    ${hline(46,46+CUT*6.6,224,0)}${D.curve(`M46 58 L46 224`,{s:0,n:0,col:'#7d8b9b',w:1.3})}
    ${lanes}
    ${[0,12,24,36].map(t => D.txt(LX(t),238,String(t),{c:'tm',s:0,n:0,size:10})).join('')}
    ${D.txt(165,252,'meses · ● default · ○ censura · azul: x = 1',{c:'t2',s:0,n:0,size:10.5})}
    ${D.txt(165,268,NEV+' defaults · '+NCEN+' censuras ('+NCUT+' no corte)',{c:'tmb',s:0,n:0,hot:[0],size:11.5})}

    ${E([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'RISCOS PROPORCIONAIS · KAPLAN–MEIER',s:1,n:1,hot:[1]})}
    ${hline(372,372+6.4*CUT,210,1)}${D.curve(`M372 62 L372 210`,{s:1,n:1,col:'#7d8b9b',w:1.3})}
    ${[[0,'0'],[.5,'50%'],[1,'100%']].map(([v,t]) => D.txt(366,sy(v)+4,t,{c:'tm',a:'end',s:1,n:1,size:10})).join('')}
    ${[0,12,24,36].map(t => D.txt(TX(t),224,String(t),{c:'tm',s:1,n:1,size:10})).join('')}
    ${D.curve(stairs(KM0,TX,sy),{s:1,n:1,col:DL.SER[0],w:2.4})}${D.curve(stairs(KM1,TX,sy),{s:1,n:1,col:DL.SER[4],w:2.4})}
    ${D.curve(`M${TX(12)} 62 L${TX(12)} 210`,{c:'dash',s:1,n:1,w:1.2})}
    ${D.curve(`M558 76 L574 76`,{s:1,n:1,col:DL.SER[0],w:2.6})}${D.txt(580,80,'x = 0',{c:'tm',a:'start',s:1,n:1,size:10.5})}
    ${D.curve(`M558 92 L574 92`,{s:1,n:1,col:DL.SER[4],w:2.6})}${D.txt(580,96,'x = 1',{c:'tm',a:'start',s:1,n:1,size:10.5})}
    ${D.txt(480,244,'S(12): '+pc(KMat(KM0,12),1)+' (x = 0) × '+pc(KMat(KM1,12),1)+' (x = 1)',{c:'tmb',s:1,n:1,hot:[1],size:11.5})}
    ${D.txt(480,262,'h(t | x) = h₀(t)·e^(xβ): curvas separadas',{c:'t2',s:1,n:1,size:11})}

    ${E([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'CONJUNTO DE RISCO · R(tᵢ)',s:2,n:2,hot:[2]})}
    ${D.grid({x:676,y:62,rows:5,cols:8,cell:22,gap:2,vals:(i,j) => RISK[i*8+j] ? 1 : 0, colf:(v,i,j) => D0[i*8+j].x ? 'var(--bc)' : '#7d8b9b', opf:(v,i,j) => RISK[i*8+j] ? .85 : .1, s:2,n:2,badge:false})}
    ${D.curve(`M${(676+(EI%8)*24-1.5).toFixed(1)} ${(62+Math.floor(EI/8)*24-1.5).toFixed(1)} h25 v25 h-25 Z`,{s:2,n:2,w:2.6,col:'#c0392b'})}
    ${D.txt(795,200,'ordem de tempo · cheio: em risco',{c:'tm',s:2,n:2,size:10.5})}
    ${D.txt(795,218,'default nº '+(EK+1)+' em t = '+f(ET,1)+' meses (x = 1)',{c:'t2',s:2,n:2,size:11})}
    ${D.txt(795,236,'em risco '+NRISK+' ('+NR1+' x = 1) · Σe^(β̂x) = '+f(SW,2),{c:'t2',s:2,n:2,size:11})}
    ${D.txt(795,254,'P(falha é esse) = e^β̂ / Σ = '+pc(PFAIL,1),{c:'tmb',s:2,n:2,hot:[2],size:11.5})}
    ${D.txt(795,270,'só quem está em risco entra na conta',{c:'t2',s:2,n:2})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'VEROSSIMILHANÇA PARCIAL · ℓp(β)',s:3,n:3,hot:[3]})}
    ${hline(52,300,470,3)}${D.curve(`M52 346 L52 470`,{s:3,n:3,col:'#7d8b9b',w:1.3})}
    ${D.curve(prof,{s:3,n:3,w:2.6})}
    ${[0,1,2].map(b => D.txt(VX(b),484,String(b),{c:'tm',s:3,n:3,size:10})).join('')}
    <g class="bx" ${D.dat({s:3,n:3})}><circle cx="${VX(BH).toFixed(1)}" cy="${VY(SH.ll).toFixed(1)}" r="4.6"/></g>
    <g class="bx soft" ${D.dat({s:3,n:3,hot:[]})}><circle cx="${VX(0).toFixed(1)}" cy="${VY(LL0).toFixed(1)}" r="4"/></g>
    ${D.curve(`M${VX(BH).toFixed(1)} ${VY(SH.ll).toFixed(1)} L${VX(BH).toFixed(1)} 470`,{c:'dash',s:3,n:3,w:1.4})}
    ${D.txt(VX(BH)+8,VY(SH.ll)-4,'β̂ = '+f(BH,3),{c:'tmb',a:'start',s:3,n:3,hot:[3],size:11})}
    ${D.txt(VX(0)+6,VY(LL0)+16,'β = 0',{c:'tm',a:'start',s:3,n:3,size:10.5})}
    ${D.txt(165,502,'ℓp(0) = '+f(LL0,2)+' → ℓ̂p = '+f(SH.ll,2)+' · Newton: '+(NEWT.findIndex((p,k) => k > 0 && Math.abs(p.ll-NEWT[k-1].ll) < 1e-3)+1)+' passos',{c:'t2',s:3,n:3,size:11})}
    ${D.txt(165,520,'ep '+f(SE,3)+' · z = '+f(BH/SE,2),{c:'t2',s:3,n:3,size:11})}
    ${D.txt(165,538,'HR = e^β̂ = '+f(HR,2)+' (IC 95%: '+f(HLO,2)+' a '+f(HHI,2)+')',{c:'tmb',s:3,n:3,hot:[3],size:11.5})}

    ${E([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'BRESLOW · Ĥ₀(t) POR GRUPO',s:4,n:4,hot:[4]})}
    ${hline(372,372+6.4*CUT,470,4)}${D.curve(`M372 346 L372 470`,{s:4,n:4,col:'#7d8b9b',w:1.3})}
    ${[0,1,2].map(h => D.txt(366,hy(h)+4,String(h),{c:'tm',a:'end',s:4,n:4,size:10})).join('')}
    ${[0,12,24,36].map(t => D.txt(TX(t),484,String(t),{c:'tm',s:4,n:4,size:10})).join('')}
    ${D.curve(stairs(bres(0),TX,hy),{s:4,n:4,col:DL.SER[0],w:2.4})}${D.curve(stairs(bres(1),TX,hy),{s:4,n:4,col:DL.SER[4],w:2.4})}
    ${D.txt(TX(36)-4,hy(H0(CUT)*HR)-6,'x = 1',{c:'tmb',a:'end',s:4,n:4,size:11})}${D.txt(TX(36)-4,hy(H0(CUT))-6,'x = 0',{c:'tmb',a:'end',s:4,n:4,size:11})}
    ${D.txt(480,500,'Ĥ₀(t) = Σ dᵢ / Σ_R e^(β̂x)',{c:'tmb',s:4,n:4,hot:[4],size:11.5})}
    ${D.txt(480,518,'Ĥ₀(12) = '+f(H0(12),3)+' · Ĥ₀(36) = '+f(H0(36),3),{c:'t2',s:4,n:4,size:11})}
    ${D.txt(480,536,'x = 1 multiplica por e^β̂ = '+f(HR,2),{c:'t2',s:4,n:4,size:11})}

    ${E([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'PD LIFETIME · 1 − S(t | x)',s:5,n:5,hot:[5]})}
    ${hline(692,692+6*CUT,470,5)}${D.curve(`M692 346 L692 470`,{s:5,n:5,col:'#7d8b9b',w:1.3})}
    ${[[0,'0'],[.5,'50%'],[1,'100%']].map(([v,t]) => D.txt(686,PY2(v)+4,t,{c:'tm',a:'end',s:5,n:5,size:10})).join('')}
    ${[0,12,24,36].map(t => D.txt(PX2(t),484,String(t),{c:'tm',s:5,n:5,size:10})).join('')}
    ${D.curve(path(lifet(0).map(p => [PX2(p[0]), PY2(p[1])])),{s:5,n:5,col:DL.SER[0],w:2.4})}${D.curve(path(lifet(1).map(p => [PX2(p[0]), PY2(p[1])])),{s:5,n:5,col:DL.SER[4],w:2.4})}
    ${D.curve(`M${PX2(12)} 346 L${PX2(12)} 470`,{c:'dash',s:5,n:5,w:1.2})}
    <g class="bx" ${D.dat({s:5,n:5})}><circle cx="${PX2(12)}" cy="${PY2(PDL(12,0)).toFixed(1)}" r="4"/><circle cx="${PX2(12)}" cy="${PY2(PDL(12,1)).toFixed(1)}" r="4"/></g>
    ${D.txt(PX2(36)-4,PY2(PDL(CUT,1))-7,'x = 1',{c:'tmb',a:'end',s:5,n:5,size:11})}${D.txt(PX2(36)-4,PY2(PDL(CUT,0))-7,'x = 0',{c:'tmb',a:'end',s:5,n:5,size:11})}
    ${D.txt(795,342,'meses desde a originação',{c:'t2',s:5,n:5,size:10.5})}
    ${D.txt(795,500,'PD 12 m: '+pc(PDL(12,0),1)+' (x = 0) × '+pc(PDL(12,1),1)+' (x = 1)',{c:'tmb',s:5,n:5,hot:[5],size:11})}
    ${D.txt(795,516,'PD 36 m: '+pc(PDL(CUT,0),1)+' × '+pc(PDL(CUT,1),1),{c:'tmb',s:5,n:5,hot:[5],size:11})}
    ${D.txt(795,532,'1 − e^(−Ĥ₀(t)·e^(β̂x))',{c:'t2',s:5,n:5,size:11})}
    ${D.txt(795,546,'IFRS 9: estágio 1 usa 12 m; 2, lifetime',{c:'t2',s:5,n:5,size:10.5})}
    `;
  },
  steps:[
    {t:'Dados censurados', d:'$\\tilde T_i=\\min(T_i,C_i)$', cap:`Observamos o menor entre o tempo de default e o de censura. Dos 40 contratos, <b>${NEV} deram default</b> e ${NCEN} foram censurados (${NCUT} no corte de ${CUT} meses): tratá-los como bons pagadores subestimaria o risco.`,
      ex:'\\tilde T_i=\\min(T_i,C_i);\\ \\ '+NEV+'\\ \\text{eventos},\\ '+NCEN+'\\ \\text{censuras}'},
    {t:'Riscos proporcionais', d:'$h(t\\mid x)=h_0(t)e^{x\\beta}$', cap:`O Cox deixa o hazard de base h₀(t) livre e faz a covariável agir multiplicando. Com renda comprometida alta (x = 1), a sobrevivência em 12 meses é ${pc(KMat(KM1,12),1)} contra ${pc(KMat(KM0,12),1)} em x = 0 (Kaplan–Meier).`,
      ex:'\\hat S(12)='+px(KMat(KM0,12),1)+'\\ (x{=}0)\\ \\text{vs}\\ '+px(KMat(KM1,12),1)+'\\ (x{=}1)'},
    {t:'Conjunto de risco', d:'$R(t_i)$', cap:`No instante de cada default só conta quem ainda está em risco. No ${EK+1}º default (t = ${f(ET,1)} meses, x = 1), ${NRISK} contratos estão em risco e a chance de ser <b>esse</b> o contrato que falha é e^β̂/Σ = ${pc(PFAIL,1)}.`,
      ex:'\\tfrac{e^{\\hat\\beta}}{\\sum_{R}e^{\\hat\\beta x}}=\\tfrac{'+tx(HR,2)+'}{'+tx(SW,2)+'}='+px(PFAIL,1)},
    {t:'Verossim. parcial', d:'$L_p(\\beta)$', cap:`Multiplicando essas chances sobre os ${NEV} defaults, h₀ se cancela e resta ℓp(β). Newton leva ℓp de ${f(LL0,2)} a ${f(SH.ll,2)} em β̂ = <b>${f(BH,3)}</b>: razão de risco e^β̂ = ${f(HR,2)}, com IC 95% de ${f(HLO,2)} a ${f(HHI,2)}.`,
      ex:'\\hat\\beta='+tx(BH,3)+';\\ \\ HR=e^{\\hat\\beta}='+tx(HR,2)},
    {t:'Breslow', d:'$\\hat H_0(t)$', cap:`Com β̂ fixo, o hazard acumulado de base sobe um degrau a cada default: d<sub>i</sub> dividido pela soma de e^(β̂x) no conjunto de risco. Resulta Ĥ₀(12) = ${f(H0(12),3)} e <b>Ĥ₀(36) = ${f(H0(CUT),3)}</b>; x = 1 multiplica por ${f(HR,2)}.`,
      ex:'\\hat H_0(12)='+tx(H0(12),3)+';\\ \\ \\hat H_0(36)='+tx(H0(CUT),3)},
    {t:'PD lifetime', d:'$1-S(t\\mid x)$', cap:`A sobrevivência de cada perfil é exp(−Ĥ₀(t)e^{β̂x}). A PD em 12 meses vai de ${pc(PDL(12,0),1)} a <b>${pc(PDL(12,1),1)}</b> e a lifetime em 36 meses, de ${pc(PDL(CUT,0),1)} a ${pc(PDL(CUT,1),1)}: é a estrutura a termo que o IFRS 9 exige.`,
      ex:'PD_{12}='+px(PDL(12,0),1)+'\\to'+px(PDL(12,1),1)+';\\ \\ PD_{36}='+px(PDL(CUT,0),0)+'\\to'+px(PDL(CUT,1),0), ms:5400}
  ],
  fm:[
    {n:0, tex:'\\tilde T_i=\\min(T_i,C_i),\\qquad \\delta_i=\\mathbb 1\\{T_i\\le C_i\\}', lbl:'tempo observado e indicador de evento'},
    {n:1, tex:'h(t\\mid x)=h_0(t)\\,\\exp\\big(x^\\top\\beta\\big)', lbl:'riscos proporcionais: h₀ livre, e^β = razão de risco'},
    {n:2, tex:'\\Pr(i\\ \\text{falha}\\mid R(t_i))=\\frac{e^{x_i^\\top\\beta}}{\\sum_{j\\in R(t_i)}e^{x_j^\\top\\beta}}', lbl:'chance de o contrato i falhar entre os em risco'},
    {n:3, tex:'L_p(\\beta)=\\prod_{i:\\,\\delta_i=1}\\frac{e^{x_i^\\top\\beta}}{\\sum_{j\\in R(t_i)}e^{x_j^\\top\\beta}}', lbl:'verossimilhança parcial: o hazard de base se cancela'},
    {n:4, tex:'\\hat H_0(t)=\\sum_{t_i\\le t}\\frac{d_i}{\\sum_{j\\in R(t_i)}e^{x_j^\\top\\hat\\beta}}', lbl:'estimador de Breslow do hazard acumulado de base'},
    {n:5, tex:'\\mathrm{PD}(t\\mid x)=1-\\exp\\big(-\\hat H_0(t)\\,e^{x^\\top\\hat\\beta}\\big)', lbl:'PD lifetime por perfil'}
  ],
  charts:[
    {name:'PD lifetime por grupo', prov:'sim', note:'Coorte simulada de 40 contratos (semente fixa) ajustada por Cox e Breslow. A PD acumulada do grupo de renda comprometida alta (x = 1) fica sempre acima: 41% contra 19% em 12 meses.',
      fn: api => { const pts = x => { const p = [[0,0]]; for (let t=1;t<=CUT;t++) p.push([t, PDL(t,x)]); return p; };
        return DL.C.lines({xmin:0, xmax:CUT, ymin:0, ymax:1, xl:'meses desde a originação', yl:'PD acumulada', xt:[0,6,12,18,24,30,36], yt:[0,.25,.5,.75,1], xf:v => f(v,0), yf:v => f(100*v,0)+'%', tf:v => api.nf(100*v,1)+'%', endLabels:false,
          series:[{name:'x = 0 (renda comprometida ≤ 40%)', pts:pts(0), col:DL.SER[0], w:2.4},{name:'x = 1 (renda comprometida > 40%)', pts:pts(1), col:DL.SER[4], w:2.6}], dur:2400})(api); }},
    {name:'Kaplan–Meier por grupo', prov:'calc', note:'Estimador produto-limite da mesma coorte, por grupo: em 12 meses, 82% sobrevivem em x = 0 e 58% em x = 1; em 24 meses, 52% e 23%. Com 40 contratos as curvas são degraus largos.',
      fn: api => { const sm = pts => { const o = [[0,1]]; for (let t=1;t<=CUT;t++) o.push([t, KMat(pts,t)]); return o; };
        return DL.C.lines({xmin:0, xmax:CUT, ymin:0, ymax:1, xl:'meses', yl:'S(t)', xt:[0,6,12,18,24,30,36], yt:[0,.25,.5,.75,1], xf:v => f(v,0), yf:v => f(100*v,0)+'%', tf:v => api.nf(100*v,1)+'%', endLabels:false,
          series:[{name:'x = 0', pts:sm(KM0), col:DL.SER[0], w:2.4},{name:'x = 1', pts:sm(KM1), col:DL.SER[4], w:2.6}], dur:2400})(api); }}
  ],
  cards:{
    oque:'Análise de sobrevivência: modela o tempo até o default com censura, hazard, Kaplan–Meier, Cox, riscos competitivos e PD lifetime em tempo discreto.',
    intuicao:'O Cox compara só quem está em risco no instante de cada default; o hazard de base se cancela, e Breslow o reconstrói depois para dar a PD por horizonte.',
    quando:'PD lifetime (IFRS 9, estágios 2 e 3), análise de safras, tempo até pré-pagamento ou cura e covariáveis que mudam no tempo.',
    limite:'Exige riscos proporcionais (teste de Schoenfeld) e censura não informativa; com poucos eventos o intervalo é largo; pré-pagamento tratado como censura vicia a PD.',
    custo:'Cada passo de Newton percorre os conjuntos de risco, O(n² p) ingênuo e O(n p) com soma acumulada; em Spark, escala por pessoa-período.'
  },
  refs:[
    {k:'paper', t:'Cox, D. R. (1972). Regression Models and Life-Tables. Journal of the Royal Statistical Society: Series B, 34(2), 187–220.', u:'https://doi.org/10.1111/j.2517-6161.1972.tb00899.x'},
    {k:'paper', t:'Kaplan, E. L.; Meier, P. (1958). Nonparametric Estimation from Incomplete Observations. Journal of the American Statistical Association, 53(282), 457–481.', u:'https://doi.org/10.1080/01621459.1958.10501452'},
    {k:'paper', t:'Andersen, P. K.; Gill, R. D. (1982). Cox\'s Regression Model for Counting Processes: A Large Sample Study. Annals of Statistics, 10(4), 1100–1120.', u:'https://doi.org/10.1214/aos/1176345976'}
  ],
  books:[]
});
})();
