/* Cópulas e Dependência (guia, cap. 38) — Sklar, cópula gaussiana × t, dependência de cauda e perda de carteira de crédito.
   Amostras SIMULADAS (gerador congruencial fixo, semente 11). Dois setores: ρ = 0,60, 1.000 pares, t com ν = 4 (mesmos Z e mesmo χ² nas duas cópulas);
   carteira: 500 empréstimos de R$ 2 mi (R$ 1 bi), PD 2%, LGD 45%, ρ de ativos 0,15, 10.000 cenários por cópula (gaussiana e t₄).
   Conferido em Python (implementação independente, mesma sequência): ver CHK no bloco CORE. */
(function(){
/*CORE*/
const lcg = seed => { let s = seed>>>0; return () => { s = (s*1664525+1013904223)>>>0; return (s+.5)/4294967296; }; };
const rnd = lcg(11), gz = () => Math.sqrt(-2*Math.log(rnd()))*Math.cos(2*Math.PI*rnd());
const erfc = x => { const z = Math.abs(x), t = 1/(1+.5*z);
  const r = t*Math.exp(-z*z-1.26551223+t*(1.00002368+t*(.37409196+t*(.09678418+t*(-.18628806+t*(.27886807+t*(-1.13520398+t*(1.48851587+t*(-.82215223+t*.17087277)))))))));
  return x>=0 ? r : 2-r; };
const Phi = z => .5*erfc(-z/Math.SQRT2), phi = z => Math.exp(-z*z/2)/Math.sqrt(2*Math.PI);
const bis = (F, p, lo, hi) => { for (let i=0;i<90;i++){ const m = (lo+hi)/2; if (F(m) < p) lo = m; else hi = m; } return (lo+hi)/2; };
const Phinv = p => bis(Phi, p, -10, 10);
const NU = 4;
const F4 = t => { const w = 1+t*t/4; return .5+.375*t/Math.sqrt(w)*(1-t*t/(12*w)); };
const f4 = t => .375*Math.pow(1+t*t/4, -2.5);
const F5 = t => { const th = Math.atan(t/Math.sqrt(5)), c = Math.cos(th), s = Math.sin(th); return .5+(th+s*(c+2/3*c*c*c))/Math.PI; };
const t4inv = p => bis(F4, p, -400, 400);
/* ---- dois setores: ρ = 0,60 ---- */
const RS = .6, NP = 1000, PTS = [];
for (let i=0;i<NP;i++){ const g1 = gz(), g2 = gz(), z1 = g1, z2 = RS*g1+Math.sqrt(1-RS*RS)*g2; let c = 0; for (let k=0;k<NU;k++){ const g = gz(); c += g*g; }
  const s = Math.sqrt(c/NU); PTS.push({z1, z2, ug:[Phi(z1), Phi(z2)], ut:[F4(z1/s), F4(z2/s)]}); }
const X1 = PTS.map(p => Math.exp(.8*p.z1)), X2 = PTS.map(p => Math.pow(1-p.ug[1], -1/3));
const pear = (a, b) => { const n = a.length, ma = a.reduce((s,v) => s+v, 0)/n, mb = b.reduce((s,v) => s+v, 0)/n; let sab = 0, saa = 0, sbb = 0; for (let i=0;i<n;i++){ sab += (a[i]-ma)*(b[i]-mb); saa += (a[i]-ma)**2; sbb += (b[i]-mb)**2; } return sab/Math.sqrt(saa*sbb); };
const kend = (a, b) => { const n = a.length; let c = 0; for (let i=0;i<n;i++) for (let j=i+1;j<n;j++){ c += Math.sign((a[i]-a[j])*(b[i]-b[j])); } return c/(n*(n-1)/2); };
const PEAR_X = pear(X1, X2), PEAR_Z = pear(PTS.map(p => p.z1), PTS.map(p => p.z2)), TAU = kend(PTS.map(p => p.z1), PTS.map(p => p.z2)), TAU_X = kend(X1, X2), TAU_TH = 2/Math.PI*Math.asin(RS);
const joint = (key, q) => PTS.filter(p => p[key][0] < q && p[key][1] < q).length;
const JG10 = joint('ug', .1), JT10 = joint('ut', .1), JG05 = joint('ug', .05), JT05 = joint('ut', .05);
/* ---- C(q,q)/q exato por integração de Simpson ---- */
const simpson = (g, a, b, n) => { const h = (b-a)/n; let s = g(a)+g(b); for (let i=1;i<n;i++) s += g(a+i*h)*(i%2 ? 4 : 2); return s*h/3; };
const cGa = q => { const a = Phinv(q); return simpson(x => phi(x)*Phi((a-RS*x)/Math.sqrt(1-RS*RS)), a-12, a, 2000); };
const cT = q => { const a = t4inv(q); return simpson(x => f4(x)*F5((a-RS*x)/Math.sqrt((NU+x*x)*(1-RS*RS)/(NU+1))), a-500, a, 40000); };
const QG = [.3,.2,.1,.05,.02,.01,.005,.002,.001];
const LQ = QG.map(q => ({q, g:cGa(q)/q, t:cT(q)/q}));
const LAM = 2*F5(-Math.sqrt((NU+1)*(1-RS)/(1+RS)));
/* ---- carteira ---- */
const NL = 500, PDP = .02, RHO = .15, SC = 10000, LGD = .45, EAD = 1000;
const thG = Phinv(PDP), thT = t4inv(PDP);
const simPort = (mixed) => { const out = new Array(SC);
  for (let s=0;s<SC;s++){ const M = gz(); let sc = 1; if (mixed){ let c = 0; for (let k=0;k<NU;k++){ const g = gz(); c += g*g; } sc = Math.sqrt(c/NU); }
    const pM = Phi(((mixed ? thT : thG)*sc-Math.sqrt(RHO)*M)/Math.sqrt(1-RHO)); let d = 0; for (let i=0;i<NL;i++) if (rnd() < pM) d++; out[s] = d/NL; }
  return out.sort((a,b) => a-b); };
const DG = simPort(false), DT = simPort(true);
const qs = (a, p) => a[Math.ceil(p*SC)-1];
const VAS = Phi((Phinv(PDP)+Math.sqrt(RHO)*Phinv(.999))/Math.sqrt(1-RHO));
/* independente: quantil 99,9% da binomial(500, 2%) */
const binom = (() => { let pm = Math.pow(1-PDP, NL), c = pm, k = 0; while (c < .999){ k++; pm *= (NL-k+1)/k*PDP/(1-PDP); c += pm; } return k/NL; })();
const pcond = (M, s, th=thT) => Phi((th*s-Math.sqrt(RHO)*M)/Math.sqrt(1-RHO));
const CHK = {PEAR_X, PEAR_Z, TAU, TAU_X, TAU_TH, JG10, JT10, JG05, JT05, LQ, LAM, thT, G999:qs(DG,.999), T999:qs(DT,.999), G99:qs(DG,.99), T99:qs(DT,.99), VAS, binom, mG:DG.reduce((s,v)=>s+v,0)/SC, mT:DT.reduce((s,v)=>s+v,0)/SC};
/*ENDCORE*/
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const f1 = v => Math.round(v*10)/10;
const pc = (v, d=0) => f(100*v, d) + '%';
const px = (v, d=0) => tx(100*v, d) + '\\%';
const path = pts => 'M' + pts.map(p => f1(p[0]) + ' ' + f1(p[1])).join(' L');
const th = v => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, '.');
const G999 = qs(DG,.999), T999 = qs(DT,.999);
const CAPG = LGD*G999*EAD, CAPT = LGD*T999*EAD, CAPV = LGD*VAS*EAD, CAPI = LGD*binom*EAD;

DL.model({
  id:'copula', name:'Cópulas e Dependência', full:'Sklar, cópula gaussiana × t e perda de carteira', year:1959,
  authors:'Abe Sklar', venue:'Publications de l’Institut de Statistique de l’Université de Paris 8',
  fam:'m9', tipo:'sup', apps:['tab'],
  summary:'A correlação não diz como as perdas se juntam numa crise. Com a mesma correlação, a cópula t põe 20 pares nos 5% piores contra 12 e multiplica por 2,5 o capital de uma carteira de crédito.',
  diaTitle:'Sklar, cópula gaussiana × t, dependência de cauda, mistura de escala e capital',
  vb:'0 0 960 570',
  legend:['box','edge'],
  diagram: D => {
    const E = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`, {s:n, n, col:col||'#7d8b9b', w:1.3});
    const vline = (x, y1, y2, n) => D.curve(`M${x} ${y1} L${x} ${y2}`, {s:n, n, col:'#7d8b9b', w:1.3});
    const dots = (pts, n, r, op, col) => `<g ${D.dat({s:n,n,hot:[n]})}>${pts.map(p => `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${r}" fill="${col||'var(--bc)'}" fill-opacity="${op}"/>`).join('')}</g>`;
    /* P1: pares em (X1, X2) e em (U1, U2) */
    const xq = a => a.slice().sort((p,q) => p-q)[Math.floor(.985*a.length)], c1 = xq(X1), c2 = xq(X2);
    const A = 42, B = 178, SZ = 110, TOP = 70;
    const px1 = PTS.map((p,i) => [A+Math.min(1,X1[i]/c1)*SZ, TOP+SZ-Math.min(1,X2[i]/c2)*SZ]), pu1 = PTS.map(p => [B+p.ug[0]*SZ, TOP+SZ-p.ug[1]*SZ]);
    /* P2: gaussiana × t */
    const GA = 366, TB = 494, S2 = 108, T2 = 82;
    const nz = u => Math.max(-3.5, Math.min(3.5, Phinv(u))), zc = u => (nz(u)+3.5)/7*S2;
    const sc2 = (key, x0) => PTS.map(p => [x0+zc(p[key][0]), T2+S2-zc(p[key][1])]);
    const hl = (key, x0) => PTS.filter(p => p[key][0] < .05 && p[key][1] < .05).map(p => [x0+zc(p[key][0]), T2+S2-zc(p[key][1])]);
    const qd = x0 => `<rect x="${x0}" y="${f1(T2+S2-zc(.05))}" width="${f1(zc(.05))}" height="${f1(zc(.05))}" fill="var(--bc)" fill-opacity=".12" ${D.dat({s:1,n:1})}/>`;
    /* P3: C(q,q)/q */
    const LX = q => 376+(Math.log10(q)+3)/2.5*224, LY = v => 214-v/.7*132;
    /* P4: mistura de escala */
    const pcg = (i, j) => i===0 ? pcond(MM[j],1,thG) : pcond(MM[j],SS[i]);
    const SS = [0,.6,.8,1,1.4], MM = [-3,-2,-1,0,1,2], CS = 26, GX = 712, GY = 364;
    /* P5: excedência */
    const dmax = Math.ceil(Math.max(DG[SC-1], DT[SC-1])*100/2)*2/100, EX = d => 372+d/dmax*224, EY = p => 338+(-Math.log10(p))*(120/4);
    const exc = a => { const o = []; for (let k=0;k<=60;k++){ const d = dmax*k/60; let lo = 0, hi = SC; while (lo<hi){ const m = (lo+hi)>>1; if (a[m] <= d) lo = m+1; else hi = m; } const p = (SC-lo)/SC; if (p >= 1.5e-4) o.push([EX(d), EY(Math.max(p,1e-4))]); } return o; };
    /* P6: barras */
    const bx0 = 122, bs = 130/Math.max(CAPT, CAPG, CAPV, CAPI);
    const bar = (y, v, col, hot) => `<rect class="grx" x="${bx0}" y="${y}" width="${(v*bs).toFixed(1)}" height="14" rx="2" fill="${col}" ${D.dat({s:5,n:5,hot:hot?[5]:[]})}/>` + D.txt(bx0+v*bs+6, y+11, th(v), {c:'tmb', a:'start', s:5, n:5, hot:hot?[5]:[], size:11.5});
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'SKLAR · MARGINAIS E CÓPULA',s:0,n:0,hot:[0]})}
    ${hline(A,A+SZ,TOP+SZ,0)}${vline(A,TOP,TOP+SZ,0)}${hline(B,B+SZ,TOP+SZ,0)}${vline(B,TOP,TOP+SZ,0)}
    ${dots(px1,0,1.4,.55)}${dots(pu1,0,1.4,.55)}
    ${D.txt(A+SZ/2,62,'(X₁, X₂): lognormal × Pareto',{c:'t2',s:0,n:0,size:10.5})}${D.txt(B+SZ/2,62,'(U₁, U₂) = (F₁(X₁), F₂(X₂))',{c:'t2',s:0,n:0,size:10.5})}
    ${D.txt(A+SZ/2,198,'Pearson '+f(PEAR_X,2),{c:'tmb',s:0,n:0,hot:[0],size:11})}${D.txt(B+SZ/2,198,'Pearson '+f(PEAR_Z,2)+' (em Z)',{c:'tmb',s:0,n:0,size:11})}
    ${D.txt(165,222,'τ de Kendall: '+f(TAU_X,3)+' nas duas escalas',{c:'tmb',s:0,n:0,hot:[0],size:11.5})}
    ${D.txt(165,240,'(2/π)·arcsen 0,60 = '+f(TAU_TH,3)+' · só a cópula conta',{c:'t2',s:0,n:0,size:11})}
    ${D.txt(165,258,'1.000 pares simulados · ρ = 0,60',{c:'t2',s:0,n:0,size:10.5})}

    ${E([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'GAUSSIANA × t (ν = 4) · ρ = 0,60',s:1,n:1,hot:[1]})}
    ${hline(GA,GA+S2,T2+S2,1)}${vline(GA,T2,T2+S2,1)}${hline(TB,TB+S2,T2+S2,1)}${vline(TB,T2,T2+S2,1)}
    ${qd(GA)}${qd(TB)}${dots(sc2('ug',GA),1,1.3,.45,'#7d8b9b')}${dots(sc2('ut',TB),1,1.3,.45,'#7d8b9b')}
    ${dots(hl('ug',GA),1,2.6,.95)}${dots(hl('ut',TB),1,2.6,.95)}
    ${D.txt(GA+S2/2,70,'gaussiana',{c:'tmb',s:1,n:1,size:11})}${D.txt(TB+S2/2,70,'t com ν = 4',{c:'tmb',s:1,n:1,size:11})}
    ${D.txt(GA+S2/2,214,'u₁, u₂ < 10%: '+JG10,{c:'t2',s:1,n:1,size:11})}${D.txt(TB+S2/2,214,'u₁, u₂ < 10%: '+JT10,{c:'t2',s:1,n:1,size:11})}
    ${D.txt(GA+S2/2,232,'< 5%: '+JG05+' pares',{c:'tmb',s:1,n:1,hot:[1],size:11.5})}${D.txt(TB+S2/2,232,'< 5%: '+JT05+' pares',{c:'tmb',s:1,n:1,hot:[1],size:11.5})}
    ${D.txt(480,254,'escores normais Φ⁻¹(u) · sombra: 5% × 5%',{c:'t2',s:1,n:1,size:10.5})}

    ${E([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'DEPENDÊNCIA DE CAUDA · C(q,q)/q',s:2,n:2,hot:[2]})}
    ${hline(700,924,214,2)}${vline(700,76,214,2)}
    ${D.curve(`M700 ${f1(LY(LAM))} L924 ${f1(LY(LAM))}`,{c:'dash',s:2,n:2,w:1.4})}
    ${D.curve(path(LQ.map(p => [700+(Math.log10(p.q)+3)/2.5*224, LY(p.t)])),{s:2,n:2,w:2.6})}
    ${D.curve(path(LQ.map(p => [700+(Math.log10(p.q)+3)/2.5*224, LY(p.g)])),{s:2,n:2,w:2.4,col:'#7d8b9b'})}
    ${[.001,.01,.1].map(q => D.txt(700+(Math.log10(q)+3)/2.5*224,228,pc(q,q<.01?1:0),{c:'tm',s:2,n:2,size:10})).join('')}
    ${[0,.2,.4,.6].map(v => D.txt(694,f1(LY(v))+4,f(v,1),{c:'tm',a:'end',s:2,n:2,size:10})).join('')}
    ${D.txt(706,f1(LY(LAM))+16,'λ = '+f(LAM,3)+' (t₄)',{c:'tmb',a:'start',s:2,n:2,hot:[2],size:11})}
    ${D.curve('M720 62 L736 62',{s:2,n:2,w:2.6})}${D.txt(742,66,'t₄',{c:'t2',a:'start',s:2,n:2,size:10.5})}
    ${D.curve('M790 62 L806 62',{s:2,n:2,w:2.4,col:'#7d8b9b'})}${D.txt(812,66,'gaussiana → 0',{c:'t2',a:'start',s:2,n:2,size:10.5})}
    ${D.txt(795,244,'q (nível da cauda, escala log)',{c:'t2',s:2,n:2,size:10.5})}
    ${D.txt(795,262,'λ = 2·t₅(−√((ν+1)(1−ρ)/(1+ρ)))',{c:'tmb',s:2,n:2,hot:[2],size:11})}

    ${E([[795,276],[795,300]],{s:3,n:3})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'t = GAUSSIANA × ESCALA · PD(M, s)',s:3,n:3,hot:[3]})}
    ${MM.map((m,j) => D.txt(GX+j*(CS+2)+CS/2-1,350,String(m).replace('-','−'),{c:'tm',s:3,n:3,size:10})).join('')}
    ${D.txt(795,338,'fator sistêmico M',{c:'t2',s:3,n:3,size:10.5})}
    ${D.grid({x:GX,y:GY,rows:5,cols:6,cell:CS,gap:2,vals:(i,j) => Math.min(1,pcg(i,j)/.5),colf:(v,i,j) => i===0 ? 'var(--bc)' : '#7d8b9b',opf:(v,i,j) => .12+.7*v,s:3,n:3,badge:false})}
    ${SS.map((s,i) => D.txt(GX-8,GY+i*(CS+2)+CS/2+4,i===0?'gauss.':f(s,1),{c:'tm',a:'end',s:3,n:3,size:10})).join('')}
    ${SS.map((s,i) => MM.map((m,j) => D.txt(GX+j*(CS+2)+CS/2-1,GY+i*(CS+2)+CS/2+4,String(Math.round(pcg(i,j)*1000)/10).replace('.',',').replace(/,0$/,''),{c:i===0?'tmb':'tm',s:3,n:3,hot:i===0&&j===0?[3]:[],size:10})).join('')).join('')}
    ${D.txt(795,522,'1ª linha: gaussiana (limiar −'+f(-thG,2)+')',{c:'tmb',s:3,n:3,hot:[3],size:11})}
    ${D.txt(795,540,'t₄: limiar '+f(thT,2)+'·s, s pequeno sobe a PD',{c:'t2',s:3,n:3,size:10.5})}

    ${E([[650,425],[625,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'TAXA DE DEFAULT · P(DR > x)',s:4,n:4,hot:[4]})}
    ${hline(372,596,458,4)}${vline(372,334,458,4)}
    ${D.curve(path(exc(DG)),{s:4,n:4,w:2.4,col:'#7d8b9b'})}${D.curve(path(exc(DT)),{s:4,n:4,w:2.6})}
    ${D.curve(`M372 ${f1(EY(.001))} L596 ${f1(EY(.001))}`,{c:'dash',s:4,n:4,w:1.2})}
    <g class="bx" ${D.dat({s:4,n:4})}><circle cx="${f1(EX(G999))}" cy="${f1(EY(.001))}" r="4"/><circle cx="${f1(EX(T999))}" cy="${f1(EY(.001))}" r="4"/></g>
    ${[0,1,2,3,4].map(e => D.txt(366,f1(EY(Math.pow(10,-e)))+4,e===0?'1':'10⁻'+'⁰¹²³⁴'[e],{c:'tm',a:'end',s:4,n:4,size:10})).join('')}
    ${[0,.1,.2,.3,.4,.5].filter(v => v <= dmax+1e-9).map(v => D.txt(f1(EX(v)),472,pc(v,0),{c:'tm',s:4,n:4,size:10})).join('')}
    ${D.curve('M392 326 L408 326',{s:4,n:4,w:2.6})}${D.txt(414,330,'t₄',{c:'t2',a:'start',s:4,n:4,size:10.5})}
    ${D.curve('M446 326 L462 326',{s:4,n:4,w:2.4,col:'#7d8b9b'})}${D.txt(468,330,'gaussiana',{c:'t2',a:'start',s:4,n:4,size:10.5})}
    ${D.txt(480,490,'taxa de default da carteira x · 10.000 cenários',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,510,'99,9%: gaussiana '+pc(G999,1)+' × t₄ '+pc(T999,1),{c:'tmb',s:4,n:4,hot:[4],size:11.5})}
    ${D.txt(480,528,'Vasicek fechado: '+pc(VAS,1)+' · independente: '+pc(binom,1),{c:'t2',s:4,n:4,size:11})}

    ${E([[335,425],[310,425]],{s:5,n:5})}
    ${D.plate({x:20,y:300,w:290,h:250,label:'CAPITAL A 99,9% · R$ MILHÕES',s:5,n:5,hot:[5]})}
    ${[['independente',CAPI,'#b7c0cb',false],['gauss. (sim.)',CAPG,'#7d8b9b',false],['Vasicek',CAPV,'#7d8b9b',false],['t₄ (sim.)',CAPT,'var(--bc)',true]].map((r,i) => D.txt(bx0-6,350+i*34+11,r[0],{c:'tm',a:'end',s:5,n:5,size:10.5}) + bar(350+i*34,r[1],r[2],r[3])).join('')}
    ${D.txt(165,500,'perda = LGD × taxa de default × R$ 1 bi',{c:'t2',s:5,n:5,size:10.5})}
    ${D.txt(165,518,'t₄ pede '+f(CAPT/CAPG,2)+' × a gaussiana',{c:'tmb',s:5,n:5,hot:[5],size:11.5})}
    ${D.txt(165,536,'mesma PD e ρ: só muda a cauda da cópula',{c:'t2',s:5,n:5,size:10.5})}
    `;
  },
  steps:[
    {t:'Teorema de Sklar', d:'$H=C(F_1,F_2)$', cap:`Sklar separa marginais e dependência: os mesmos pares têm τ de Kendall <b>${f(TAU,3)}</b> em qualquer escala, mas o Pearson vai de ${f(PEAR_Z,2)} a ${f(PEAR_X,2)}.`,
      ex:'\\tau=\\tfrac2\\pi\\arcsin0{,}6='+tx(TAU_TH,3)+';\\ \\ \\rho_P:\\ '+tx(PEAR_Z,2)+'\\to'+tx(PEAR_X,2)},
    {t:'Gaussiana × t', d:'$C^{Ga}_\\rho$ e $C^{t}_{\\nu,\\rho}$', cap:`Com a mesma correlação de 0,60, a cópula t (ν = 4) junta os extremos e põe <b>${JT05}</b> dos 1.000 pares nos 5% piores das duas séries, contra ${JG05} na gaussiana.`,
      ex:JG05+'\\ \\text{(gaussiana)}\\ \\text{vs}\\ '+JT05+'\\ \\text{(t)}\\ \\text{em }u_1,u_2<5\\%'},
    {t:'Dependência de cauda', d:'$\\lambda=\\lim C(q,q)/q$', cap:`A gaussiana tem λ = 0. A t₄ mantém <b>λ = ${f(LAM,2)}</b>: se um setor quebra, o outro quebra com ${f(LAM*100,0)}% de chance, mesmo com ρ = 0,60 nas duas.`,
      ex:'\\lambda=2\\,t_5(-1{,}118)='+tx(LAM,3)+';\\ \\ \\lambda_{Ga}=0'},
    {t:'Mistura de escala', d:'$T=Z/\\sqrt{W/\\nu}$', cap:`Na t, o limiar vira t₄⁻¹(2%)·s = ${f(thT,2)}·s, com s = √(W/ν): em M = −2 a PD condicional vai de ${pc(pcond(-2,1),1)} (s = 1) a <b>${pc(pcond(-2,.6),1)}</b> (s = 0,6). Na gaussiana, é ${pc(pcond(-2,1,thG),1)}.`,
      ex:'p(M,s)=\\Phi\\big(\\tfrac{t_4^{-1}(0{,}02)\\,s-\\sqrt\\rho M}{\\sqrt{1-\\rho}}\\big)'},
    {t:'Perda da carteira', d:'$L=\\tfrac1n\\sum\\mathbb 1\\{\\text{default}_i\\}$', cap:`Em 10.000 cenários de 500 empréstimos (PD 2%, ρ = 0,15), a taxa de default a 99,9% é ${pc(G999,1)} na gaussiana e <b>${pc(T999,1)}</b> na t₄ (Vasicek: ${pc(VAS,1)}).`,
      ex:'DR_{99{,}9}:\\ '+px(G999,1)+'\\ (Ga)\\ \\text{vs}\\ '+px(T999,1)+'\\ (t_4)'},
    {t:'Capital', d:'$K=LGD\\times DR_{99,9}\\times EAD$', cap:`Com LGD de 45% e R$ 1 bi expostos, o capital a 99,9% é R$ ${th(CAPG)} mi na gaussiana e <b>R$ ${th(CAPT)} mi</b> na t₄: ${f(CAPT/CAPG,1)} vezes, com a mesma PD e ρ.`,
      ex:'0{,}45\\times'+px(T999,1)+'\\times1.000='+th(CAPT)+'\\ \\text{mi}', ms:5400}
  ],
  fm:[
    {n:0, tex:'H(x_1,x_2)=\\,C\\big(F_1(x_1),F_2(x_2)\\big)', lbl:'Sklar: marginais e dependência em camadas'},
    {n:1, tex:'C^{Ga}_\\rho(u)=\\Phi_\\rho\\big(\\Phi^{-1}(u_1),\\Phi^{-1}(u_2)\\big)', lbl:'cópula gaussiana (a t troca Φ por t_ν)'},
    {n:2, tex:'\\lambda_L=2\\,t_{\\nu+1}\\!\\Big(-\\sqrt{\\tfrac{(\\nu+1)(1-\\rho)}{1+\\rho}}\\Big)', lbl:'dependência de cauda da cópula t'},
    {n:3, tex:'p(M,s)=\\Phi\\Big(\\tfrac{c\\,s-\\sqrt\\rho\\,M}{\\sqrt{1-\\rho}}\\Big)', lbl:'PD condicional: c = t_ν⁻¹(PD), s = √(W/ν)'},
    {n:4, tex:'L_n=\\tfrac1n\\sum_{i=1}^{n}\\mathbb 1\\{\\text{default}_i\\}', lbl:'taxa de default da carteira'},
    {n:5, tex:'K=LGD\\times q_{99{,}9\\%}(L_n)\\times EAD', lbl:'capital no quantil de 99,9%'}
  ],
  charts:[
    {name:'Dependência de cauda', prov:'calc', note:`C(q,q)/q para ρ = 0,60 por integração numérica exata: a gaussiana cai a ${f(LQ[8].g,2)} em q = 0,1% e a t₄ estabiliza perto de λ = ${f(LAM,3)} (fórmula fechada).`,
      fn: api => DL.C.lines({xmin:-3, xmax:-.5, ymin:0, ymax:.7, xt:[-3,-2.5,-2,-1.5,-1,-.5], yt:[0,.2,.4,.6], xf:v => pc(Math.pow(10,v), v<-2?1:0), yf:v => f(v,1), tf:v => api.nf(v,3), xl:'q (escala log)', yl:'C(q, q) / q', endLabels:false,
        series:[{name:'t₄ (ν = 4)', pts:LQ.map(p => [Math.log10(p.q), p.t]), col:DL.SER[0], w:2.6},{name:'gaussiana', pts:LQ.map(p => [Math.log10(p.q), p.g]), col:DL.SER[5], w:2.4}], dur:2400})(api)},
    {name:'Taxa de default da carteira', prov:'sim', note:`10.000 cenários simulados de 500 empréstimos (PD 2%, ρ = 0,15, semente fixa): a cauda da cópula t₄ acompanha a gaussiana até 1% e a ultrapassa depois (99,9%: ${pc(T999,1)} contra ${pc(G999,1)}).`,
      fn: api => { const ex = a => { const o = []; for (let k=0;k<=60;k++){ const d = dmax_*k/60; let lo = 0, hi = SC; while (lo<hi){ const m = (lo+hi)>>1; if (a[m] <= d) lo = m+1; else hi = m; } const p = (SC-lo)/SC; if (p > 0) o.push([d, p]); } return o; };
        const sp = v => { const e = Math.round(Math.log10(v)); return e===0 ? '1' : '10'+(e<0?'⁻':'')+String(Math.abs(e)).replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]); };
        return DL.C.lines({xmin:0, xmax:dmax_, ymin:1e-4, ymax:1, ylog:true, yt:[1e-4,1e-3,1e-2,1e-1,1], yf:sp, xt:[0,.04,.08,.12,.16], xf:v => pc(v,0), tf:v => api.nf(100*v,1)+'%', xl:'taxa de default da carteira', yl:'P(DR > x)', endLabels:false,
          series:[{name:'gaussiana', pts:ex(DG), col:DL.SER[5], w:2.4},{name:'cópula t₄', pts:ex(DT), col:DL.SER[0], w:2.6}], dur:2400})(api); }}
  ],
  cards:{
    oque:'Cópulas separam o risco de cada devedor da estrutura de dependência (Sklar) e revelam a probabilidade de perdas conjuntas nas caudas, que a correlação linear esconde.',
    intuicao:'Com a mesma correlação, a gaussiana esquece as crises: a t junta os extremos. Para o capital, o que importa é a dependência na cauda, não no centro.',
    quando:'Agregação de riscos, perdas de carteira de crédito, CDOs e testes de estresse com defaults correlacionados; escolha da família por tau de Kendall e dependência de cauda.',
    limite:'Escolher a família é arriscado: λ de uma t depende de ν, que se estima mal. A gaussiana de Li (2000) subestimou a dependência de cauda antes de 2008.',
    custo:'Simulação de n devedores por cenário, O(S·n); o fator comum condiciona os defaults e reduz o custo. Pseudo-verossimilhança com postos para ajustar ρ e ν.'
  },
  refs:[
    {k:'paper', t:'Sklar, A. (1959). Fonctions de répartition à n dimensions et leurs marges. Publications de l’Institut de Statistique de l’Université de Paris, 8, 229–231.'},
    {k:'paper', t:'Li, D. X. (2000). On Default Correlation: A Copula Function Approach. Journal of Fixed Income, 9(4), 43–54.', u:'https://doi.org/10.3905/jfi.2000.319253'},
    {k:'paper', t:'Embrechts, P.; McNeil, A.; Straumann, D. (2002). Correlation and Dependence in Risk Management: Properties and Pitfalls. In Risk Management: Value at Risk and Beyond, Cambridge University Press, 176–223.', u:'https://doi.org/10.1017/CBO9780511615337.008'},
    {k:'paper', t:'Genest, C.; Ghoudi, K.; Rivest, L.-P. (1995). A Semiparametric Estimation Procedure of Dependence Parameters in Multivariate Families of Distributions. Biometrika, 82(3), 543–552.', u:'https://doi.org/10.1093/biomet/82.3.543'}
  ],
  books:[]
});
const dmax_ = Math.ceil(Math.max(DG[SC-1], DT[SC-1])*100/2)*2/100;
})();
