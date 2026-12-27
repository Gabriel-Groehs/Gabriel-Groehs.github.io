/* Teoria de Valores Extremos (guia, cap. 37) — picos acima do limiar (POT), Pareto generalizada, cauda de Smith, VaR e ES.
   Amostra SIMULADA (gerador congruencial fixo, semente 21): n = 2.500 perdas diárias X = 0,55·T, T ~ t de Student com 4 graus de liberdade
   (cauda verdadeira ξ = 1/ν = 0,25; o "verdadeiro" do painel vem da t exata). Limiar u = quantil empírico de 90% (N_u = 250);
   ξ e β por máxima verossimilhança (perfil em θ = ξ/β). Valores conferidos em Python (implementação independente, mesma amostra):
   ver CHK no fim do bloco CORE. */
(function(){
/*CORE*/
const lcg = seed => { let s = seed>>>0; return () => { s = (s*1664525+1013904223)>>>0; return (s+.5)/4294967296; }; };
const rnd = lcg(21), N = 2500, SC = .55, NU = 4;
const gz = () => Math.sqrt(-2*Math.log(rnd()))*Math.cos(2*Math.PI*rnd());
const X = []; for (let i=0;i<N;i++){ const z = gz(); let c = 0; for (let k=0;k<NU;k++){ const g = gz(); c += g*g; } X.push(SC*z/Math.sqrt(c/NU)); }
const SRT = X.slice().sort((a,b) => a-b);
const qemp = p => SRT[Math.ceil(p*N)-1];
const U = qemp(.9), EXC = X.filter(v => v > U).map(v => v-U), M = EXC.length;
/* t4 exata: F(t) em forma fechada */
const tcdf = t => { const w = 1+t*t/4; return .5 + .375*t/Math.sqrt(w)*(1 - t*t/(12*w)); };
const tpdf = t => 3/8*Math.pow(1+t*t/4, -2.5);
const tq = p => { let lo = 0, hi = 200; for (let i=0;i<80;i++){ const m = (lo+hi)/2; if (tcdf(m) < p) lo = m; else hi = m; } return (lo+hi)/2; };
const tTrue = x => 1 - tcdf(x/SC);
const vTrue = a => SC*tq(a);
const eTrue = a => { const q = tq(a); return SC*tpdf(q)/(1-a)*(NU+q*q)/(NU-1); };
/* normal */
const erfc = x => { const z = Math.abs(x), t = 1/(1+.5*z);
  const r = t*Math.exp(-z*z-1.26551223+t*(1.00002368+t*(.37409196+t*(.09678418+t*(-.18628806+t*(.27886807+t*(-1.13520398+t*(1.48851587+t*(-.82215223+t*.17087277)))))))));
  return x>=0 ? r : 2-r; };
const Qn = z => .5*erfc(z/Math.SQRT2);
const MU = X.reduce((s,v) => s+v, 0)/N, SD = Math.sqrt(X.reduce((s,v) => s+(v-MU)*(v-MU), 0)/(N-1));
const zq = a => { let lo = 0, hi = 9; for (let i=0;i<80;i++){ const m = (lo+hi)/2; if (Qn(m) > 1-a) lo = m; else hi = m; } return (lo+hi)/2; };
const vNorm = a => MU+SD*zq(a);
const eNorm = a => { const z = zq(a); return MU+SD*Math.exp(-z*z/2)/Math.sqrt(2*Math.PI)/(1-a); };
/* GPD por máxima verossimilhança (perfil em θ = ξ/β, ξ > 0) */
const fitGPD = ys => { const m = ys.length, ybar = ys.reduce((s,v) => s+v, 0)/m;
  const prof = th => { let sl = 0; for (const y of ys) sl += Math.log(1+th*y); const xi = sl/m, be = xi/th; return {xi, be, ll:-m*Math.log(be)-m*(xi+1)}; };
  let bt = 1e-4, bl = -1e99; for (let i=1;i<=2000;i++){ const th = i*.005/ybar, p = prof(th); if (p.ll > bl){ bl = p.ll; bt = th; } }
  let a = Math.max(1e-6, bt-.005/ybar), b = bt+.005/ybar; const g = (Math.sqrt(5)-1)/2;
  for (let i=0;i<80;i++){ const c = b-g*(b-a), d = a+g*(b-a); if (prof(c).ll > prof(d).ll) b = d; else a = c; }
  return prof((a+b)/2); };
const FIT = fitGPD(EXC), XI = FIT.xi, BE = FIT.be;
const tailG = x => M/N*Math.pow(1+XI*(x-U)/BE, -1/XI);
const varG = a => U + BE/XI*(Math.pow(N/M*(1-a), -XI)-1);
const esG = a => varG(a)/(1-XI) + (BE-XI*U)/(1-XI);
const GC = y => 1-Math.pow(1+XI*y/BE, -1/XI), GD = y => Math.pow(1+XI*y/BE, -1/XI-1)/BE;
/* excesso médio empírico e estabilidade de ξ(u) */
const meanEx = v => { const e = X.filter(x => x > v); return e.reduce((s,x) => s+x-v, 0)/e.length; };
const eLin = v => (BE+XI*(v-U))/(1-XI);
const QS = []; for (let q=80;q<=98;q++) QS.push(q);
const XIU = QS.map(q => { const u = qemp(q/100), ys = X.filter(x => x > u).map(x => x-u), p = fitGPD(ys); return {q, u, m:ys.length, xi:p.xi, se:(1+p.xi)/Math.sqrt(ys.length)}; });
const CHK = {U, M, XI, BE, v999:varG(.999), e999:esG(.999), t999:vTrue(.999), te999:eTrue(.999), n999:vNorm(.999), ne999:eNorm(.999), SD, MU, mx:Math.max(...X), tail5:tailG(5), tt5:tTrue(5), nt5:Qn((5-MU)/SD), xiq80:XIU[0].xi, xiq98:XIU[18].xi};
/*ENDCORE*/
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const f1 = v => Math.round(v*10)/10;
const pc = (v, d=0) => f(100*v, d) + '%';
const px = (v, d=0) => tx(100*v, d) + '\\%';
const path = pts => 'M' + pts.map(p => f1(p[0]) + ' ' + f1(p[1])).join(' L');
const sup = e => (e<0?'⁻':'') + String(Math.abs(e)).replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
const NS = String(N).replace(/\B(?=(\d{3})+$)/g, '.');
const sciP = v => { const e = Math.floor(Math.log10(v)); return [v/Math.pow(10,e), e]; };
const sciT = (v, plain) => { const [m, e] = sciP(v); return f(m,1) + (plain ? '·10' : ' × 10') + sup(e); };
const sciX = v => { const [m, e] = sciP(v); return tx(m,1) + '\\times10^{' + e + '}'; };
const SRTD_ = X.slice().sort((a,b) => b-a);

DL.model({
  id:'evt', name:'Valores Extremos', full:'Picos acima do limiar: Pareto generalizada, VaR e ES', year:1975,
  authors:'J. Pickands III; A. A. Balkema e L. de Haan', venue:'Annals of Statistics 3(1)',
  fam:'m9', tipo:'sup', apps:['ts','tab'],
  summary:'O capital do banco mora na cauda, onde quase não há dados. Acima de um limiar alto ela vira uma Pareto generalizada: ajustados ξ e β, o VaR e o ES a 99,9% saem em forma fechada.',
  diaTitle:'limiar, excessos GPD, escolha de u, cauda de Smith, VaR e ES',
  vb:'0 0 960 570',
  legend:['box','edge'],
  diagram: D => {
    const E = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`, {s:n, n, col:col||'#7d8b9b', w:1.3});
    const vline = (x, y1, y2, n) => D.curve(`M${x} ${y1} L${x} ${y2}`, {s:n, n, col:'#7d8b9b', w:1.3});
    /* P1: 500 primeiros dias, barras acima/abaixo de zero */
    const NB = 500, PX0 = 44, PW = 256, bw = PW/NB, yc = 128, ymax = Math.max(...X.slice(0,NB).map(Math.abs)), sc = 92/ymax;
    let grey = '', hi = '';
    X.slice(0, NB).forEach((v,i) => { const x = (PX0+i*bw).toFixed(2), h = Math.abs(v)*sc, y = v >= 0 ? yc-h : yc;
      if (v > U){ const hu = U*sc; grey += `<rect class="gr" x="${x}" y="${(yc-hu).toFixed(1)}" width="${(bw*.8).toFixed(2)}" height="${hu.toFixed(1)}" fill="#b7c0cb" ${D.dat({s:0,n:0,hot:[0]})}/>`; hi += `<rect class="gr" x="${x}" y="${(yc-h).toFixed(1)}" width="${(bw*.8).toFixed(2)}" height="${(h-U*sc).toFixed(1)}" fill="var(--bc)" ${D.dat({s:1,n:1})}/>`; }
      else grey += `<rect class="gr" x="${x}" y="${y.toFixed(1)}" width="${(bw*.8).toFixed(2)}" height="${h.toFixed(1)}" fill="#b7c0cb" ${D.dat({s:0,n:0,hot:[0]})}/>`; });
    const n500 = X.slice(0,NB).filter(v => v > U).length;
    /* P2: histograma dos excessos e densidade ajustada */
    const BW = .25, NBIN = 12, H = Array.from({length:NBIN}, (_,i) => EXC.filter(y => y >= i*BW && y < (i+1)*BW).length);
    const NEXTRA = EXC.filter(y => y >= NBIN*BW).length;
    const hmax = Math.ceil(Math.max(...H, M*BW*GD(0))/10)*10;
    const gx = y => 362+y/(NBIN*BW)*236, gy = c => 226-c/hmax*136;
    const dpath = path(Array.from({length:61}, (_,i) => { const y = i*NBIN*BW/60; return [gx(y), gy(M*BW*GD(y))]; }));
    /* P3: excesso médio */
    const vs = Array.from({length:14}, (_,i) => qemp(.9+i*.006));
    const vmax = vs[13], emax = Math.ceil(Math.max(...vs.map(meanEx), eLin(vmax))*10)/10, emin = Math.floor(Math.min(...vs.map(meanEx), eLin(U))*10)/10;
    const mx = v => 696+(v-U)/(vmax-U)*232, my = e => 232-(e-emin)/(emax-emin)*120;
    /* P4: estabilidade de ξ */
    const qx = q => 690+(q-80)/18*236, xlo = .05, xhi = .6, qy = v => 506-(v-xlo)/(xhi-xlo)*130;
    const band = 'M' + XIU.map(p => f1(qx(p.q))+' '+f1(qy(Math.min(xhi,p.xi+1.96*p.se)))).join(' L') + ' L' + XIU.slice().reverse().map(p => f1(qx(p.q))+' '+f1(qy(Math.max(xlo,p.xi-1.96*p.se)))).join(' L') + ' Z';
    /* P5: cauda em escala log */
    const XM = 6, cx = x => 372+x/XM*232, ly = p => 340+(-Math.log10(p))*(128/4.2), yb = 468;
    const SRTD = X.slice().sort((a,b) => b-a), emp = [];
    for (let k=1;k<=M;k+=Math.max(1,Math.round(M/46))) if (SRTD[k-1] <= XM) emp.push([SRTD[k-1], k/N]);
    const gP = [], nP = [], tP = [];
    for (let x=U; x<=XM+1e-9; x+=.1){ gP.push([cx(x), ly(tailG(x))]); tP.push([cx(x), ly(tTrue(x))]); }
    for (let x=0; x<=XM+1e-9; x+=.1){ const p = Qn((x-MU)/SD); if (-Math.log10(p) <= 4.2) nP.push([cx(x), ly(p)]); }
    /* P6: barras horizontais */
    const bx0 = 112, bs = 24;
    const bar = (y, v, n, fill) => `<rect class="grx" x="${bx0}" y="${y}" width="${(v*bs).toFixed(1)}" height="13" rx="2" fill="${fill}" ${D.dat({s:n,n,hot:fill==='var(--bc)'?[n]:[]})}/>`;
    const rows = (a, n, y0) => [[y0,'GPD',a[0],'var(--bc)'],[y0+22,'verdade (t₄)',a[1],'#7d8b9b'],[y0+44,'normal',a[2],'#b7c0cb']].map(r => bar(r[0], r[2], n, r[3]) + D.txt(bx0-6, r[0]+10.5, r[1], {c:'tm', a:'end', s:n, n, size:11}) + D.txt(bx0+r[2]*bs+6, r[0]+10.5, f(r[2],2), {c:'tmb', a:'start', s:n, n, hot:r[3]==='var(--bc)'?[n]:[], size:11.5})).join('');
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'PERDAS DIÁRIAS · 500 DE 2.500 DIAS',s:0,n:0,hot:[0,1]})}
    ${hline(PX0,PX0+PW,yc,0)}${vline(PX0,48,208,0)}
    ${grey}${hi}
    ${D.curve(`M${PX0} ${f1(yc-U*sc)} L${PX0+PW} ${f1(yc-U*sc)}`,{c:'dash',s:1,n:1,w:1.4,hot:[1]})}
    ${D.txt(PX0+PW-2,f1(yc-U*sc)-5,'u = '+f(U,2)+' (q90)',{c:'tmb',a:'end',s:1,n:1,hot:[1],size:11})}
    ${D.txt(165,226,'perda X (%) · cinza abaixo de u · azul: excesso',{c:'t2',s:0,n:0,size:10.5})}
    ${D.txt(165,246,'n = '+N.toLocaleString('pt-BR')+' · σ = '+f(SD,2)+'% · máx '+f(CHK.mx,1)+'%',{c:'t2',s:0,n:0,size:11})}
    ${D.txt(165,264,'N_u = '+M+' de '+NS+' · '+n500+' nestes 500 dias',{c:'tmb',s:1,n:1,hot:[1],size:11.5})}

    ${E([[310,150],[335,150]],{s:2,n:2})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'EXCESSOS Y = X − u · GPD',s:2,n:2,hot:[2]})}
    ${D.bars({x:362,y:90,w:236,h:136,vals:H,max:hmax,gap:2,s:2,n:2,op:.5})}
    ${D.curve(dpath,{s:2,n:2,w:2.6})}
    ${hline(362,598,226,2)}${vline(358,84,226,2)}
    ${[0,1,2,3].map(v => D.txt(gx(v),240,String(v),{c:'tm',s:2,n:2,size:10})).join('')}
    ${D.txt(480,258,'excesso y (p.p.) · '+M+' excedências'+(NEXTRA?' ('+NEXTRA+' acima de 3)':''),{c:'t2',s:2,n:2,size:10.5})}
    ${D.txt(604,70,'ξ̂ = '+f(XI,3)+'  β̂ = '+f(BE,3),{c:'tmb',a:'end',s:2,n:2,hot:[2],size:11.5})}
    ${D.txt(604,86,'MV sobre os '+M+' excessos',{c:'t2',a:'end',s:2,n:2,size:10.5})}

    ${E([[625,150],[650,150]],{s:3,n:3})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'EXCESSO MÉDIO e(v)',s:3,n:3,hot:[3]})}
    ${hline(696,928,232,3)}${vline(692,100,232,3)}
    ${D.curve(`M${mx(U)} ${f1(my(eLin(U)))} L${f1(mx(vmax))} ${f1(my(eLin(vmax)))}`,{s:3,n:3,w:2.4})}
    <g ${D.dat({s:3,n:3})}>${vs.map(v => `<circle cx="${f1(mx(v))}" cy="${f1(my(meanEx(v)))}" r="3.1" fill="var(--bc)" fill-opacity=".85"/>`).join('')}</g>
    ${[U, (U+vmax)/2, vmax].map(v => D.txt(f1(mx(v)),249,f(v,2),{c:'tm',s:3,n:3,size:10})).join('')}
    ${[emin, emax].map(e => D.txt(688,f1(my(e))+4,f(e,1),{c:'tm',a:'end',s:3,n:3,size:10})).join('')}
    ${D.txt(795,266,'limiar v (%): pontos = amostra, reta = GPD',{c:'t2',s:3,n:3,size:10.5})}
    ${D.txt(795,70,'e(v) = (β + ξ(v − u)) / (1 − ξ)',{c:'tmb',s:3,n:3,hot:[3],size:11.5})}
    ${D.txt(795,87,'inclinação ξ̂/(1 − ξ̂) = '+f(XI/(1-XI),2),{c:'t2',s:3,n:3,size:11})}

    ${E([[795,276],[795,300]],{s:3,n:3})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'ESTABILIDADE DE ξ̂(u)',s:3,n:3,hot:[3]})}
    ${hline(690,930,506,3)}${vline(686,370,506,3)}
    <path d="${band}" fill="var(--bc)" fill-opacity=".14" ${D.dat({s:3,n:3})}/>
    ${D.curve(path(XIU.map(p => [qx(p.q), qy(Math.max(xlo,Math.min(xhi,p.xi)))])),{s:3,n:3,w:2.4})}
    ${D.curve(`M690 ${f1(qy(1/NU))} L930 ${f1(qy(1/NU))}`,{c:'dash',s:3,n:3,w:1.3})}
    ${D.curve('M694 392 L714 392',{c:'dash',s:3,n:3,w:1.4})}${D.txt(720,396,'ξ verdadeiro = '+f(1/NU,2),{c:'tmb',a:'start',s:3,n:3,hot:[3],size:11})}
    ${[80,85,90,95].map(q => D.txt(f1(qx(q)),522,q+'%',{c:'tm',s:3,n:3,size:10})).join('')}
    ${[.1,.3,.5].map(v => D.txt(682,f1(qy(v))+4,f(v,1),{c:'tm',a:'end',s:3,n:3,size:10})).join('')}
    ${D.txt(810,539,'quantil do limiar u (N_u de '+XIU[0].m+' a '+XIU[18].m+') · banda 95%',{c:'t2',s:3,n:3,size:10.5})}
    ${D.txt(810,372,'ξ̂ entre '+f(Math.min(...XIU.map(p => p.xi)),2)+' e '+f(Math.max(...XIU.map(p => p.xi)),2)+' ao variar u',{c:'t2',s:3,n:3,size:11})}
    ${E([[650,425],[625,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'CAUDA DE SMITH · ESCALA LOG',s:4,n:4,hot:[4,5,6]})}
    ${hline(372,604,yb,4)}${vline(372,334,yb,4)}
    ${[0,-1,-2,-3,-4].map(e => D.txt(366,f1(ly(Math.pow(10,e)))+4,e===0?'1':'10'+sup(e),{c:'tm',a:'end',s:4,n:4,size:10})).join('')}
    ${[0,2,4,6].map(x => D.txt(f1(cx(x)),482,String(x),{c:'tm',s:4,n:4,size:10})).join('')}
    ${D.curve(path(nP),{c:'dash',s:4,n:4,w:2,col:'#7d8b9b'})}
    ${D.curve(path(tP),{s:4,n:4,w:1.6,col:'#9aa7b5'})}
    ${D.curve(path(gP),{s:4,n:4,w:2.6})}
    <g ${D.dat({s:4,n:4})}>${emp.map(p => `<circle cx="${f1(cx(p[0]))}" cy="${f1(ly(p[1]))}" r="2" fill="var(--bc)" fill-opacity=".75"/>`).join('')}</g>
    ${D.curve(`M372 ${f1(ly(.001))} L${f1(cx(vTrue(.999)))} ${f1(ly(.001))}`,{c:'dash',s:5,n:5,w:1.3})}
    ${D.curve(`M${f1(cx(varG(.999)))} ${f1(ly(.001))} L${f1(cx(varG(.999)))} ${yb}`,{c:'dash',s:5,n:5,w:1.5})}
    ${D.curve(`M${f1(cx(esG(.999)))} ${f1(ly(.001))} L${f1(cx(esG(.999)))} ${yb}`,{c:'dash',s:6,n:6,w:1.5})}
    <g class="bx" ${D.dat({s:5,n:5})}><circle cx="${f1(cx(varG(.999)))}" cy="${f1(ly(.001))}" r="4"/></g>
    <g class="bx" ${D.dat({s:6,n:6})}><circle cx="${f1(cx(esG(.999)))}" cy="${f1(ly(tailG(esG(.999))))}" r="4"/></g>
    ${D.txt(376,f1(ly(.001))-5,'99,9%',{c:'tm',a:'start',s:5,n:5,size:10.5})}
    ${D.txt(f1(cx(esG(.999)))-5,f1(ly(.001))+16,'ES',{c:'tmb',a:'end',s:6,n:6,hot:[6],size:11})}
    ${D.curve('M392 326 L408 326',{s:4,n:4,w:2.6})}${D.txt(414,330,'GPD',{c:'t2',a:'start',s:4,n:4,size:10.5})}
    ${D.curve('M456 326 L472 326',{s:4,n:4,w:1.6,col:'#9aa7b5'})}${D.txt(478,330,'t₄',{c:'t2',a:'start',s:4,n:4,size:10.5})}
    ${D.curve('M514 326 L530 326',{c:'dash',s:4,n:4,w:2,col:'#7d8b9b'})}${D.txt(536,330,'normal',{c:'t2',a:'start',s:4,n:4,size:10.5})}
    ${D.txt(480,496,'perda x (%) · pontos: amostra',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,512,'P(X > 5): GPD '+sciT(tailG(5),true),{c:'tmb',s:4,n:4,hot:[4],size:11.5})}
    ${D.txt(480,528,'t₄ '+sciT(tTrue(5),true)+' · normal '+sciT(Qn((5-MU)/SD),true),{c:'t2',s:4,n:4,size:11})}

    ${E([[335,425],[310,425]],{s:5,n:5})}
    ${D.plate({x:20,y:300,w:290,h:250,label:'MEDIDAS A 99,9% · % DA CARTEIRA',s:5,n:5,hot:[5,6]})}
    ${D.txt(34,332,'VaR 99,9%',{c:'tmb',a:'start',s:5,n:5,hot:[5],size:11.5})}
    ${rows([varG(.999), vTrue(.999), vNorm(.999)],5,344)}
    ${D.txt(34,422,'ES 99,9%',{c:'tmb',a:'start',s:6,n:6,hot:[6],size:11.5})}
    ${rows([esG(.999), eTrue(.999), eNorm(.999)],6,432)}
    ${D.txt(165,516,'GPD/verdade '+f(varG(.999)/vTrue(.999),2)+' · normal '+pc(vNorm(.999)/vTrue(.999),0),{c:'tmb',s:5,n:5,hot:[5],size:11})}
    ${D.txt(165,534,'ES só existe se ξ < 1 (ξ̂ = '+f(XI,2)+')',{c:'t2',s:6,n:6,hot:[6],size:11})}
    `;
  },
  steps:[
    {t:'Perdas', d:'cauda $\\bar F(x)=P(X>x)$', cap:`Perdas diárias com cauda t (ν = 4, ξ verdadeiro 0,25): só <b>${M}</b> dos ${NS} dias passam do quantil de 90%, e é aí que mora o capital. A teoria exige dados i.i.d., por isso a volatilidade em aglomerados é filtrada antes.`,
      ex:'n='+NS+',\\ \\hat\\sigma='+tx(SD,2)+'\\%,\\ \\max X='+tx(CHK.mx,1)+'\\%'},
    {t:'Limiar u', d:'picos acima do limiar', cap:`Guardam-se só as perdas acima de <b>u = ${f(U,2)}%</b> (quantil de 90%): sobram N_u = ${M} excedências, as únicas que modelam a cauda. Limiar alto é a ideia dos picos acima do limiar.`,
      ex:'u='+tx(U,2)+'\\%\\Rightarrow N_u/n='+M+'/'+NS+'=10\\%'},
    {t:'Excessos → GPD', d:'$Y=X-u\\sim G_{\\xi,\\beta}$', cap:`Os excessos Y = X − u seguem uma <b>Pareto generalizada</b>: a máxima verossimilhança dá ξ̂ = ${f(XI,3)} e β̂ = ${f(BE,3)} (verdade: 0,25). É o teorema de Pickands, Balkema e de Haan.`,
      ex:'\\hat\\xi='+tx(XI,3)+',\\ \\hat\\beta='+tx(BE,3)+'\\ \\ (\\text{verdade }\\xi{=}0{,}25)'},
    {t:'Escolha do limiar', d:'$e(v)$ linear, $\\hat\\xi$ estável', cap:`O excesso médio e(v) é uma reta e ξ̂ pouco muda com u (${f(Math.min(...XIU.map(p => p.xi)),2)} a ${f(Math.max(...XIU.map(p => p.xi)),2)} entre os quantis de 80% e 98%): é a região GPD. Limiar baixo traz viés e alto traz variância.`,
      ex:'e(v)=\\tfrac{'+tx(BE,3)+'+'+tx(XI,3)+'(v-'+tx(U,2)+')}{'+tx(1-XI,3)+'}'},
    {t:'Cauda de Smith', d:'extrapolação além dos dados', cap:`Em 5% de perda a cauda de Smith dá <b>${sciT(tailG(5),true)}</b> (verdade ${sciT(tTrue(5),true)}); a normal, ${sciT(Qn((5-MU)/SD),true)}. A cauda é a frequência de passar de u vezes a cauda da GPD.`,
      ex:'\\bar F(5)\\approx'+sciX(tailG(5))+'\\ \\text{vs normal }'+sciX(Qn((5-MU)/SD))},
    {t:'VaR 99,9%', d:'inverter a cauda em $1-\\alpha$', cap:`Invertendo a cauda em 1 − α, o VaR 99,9% é <b>${f(varG(.999),2)}%</b> pela GPD (verdade ${f(vTrue(.999),2)}%); a normal dá só ${f(vNorm(.999),2)}%, ${pc(1-vNorm(.999)/vTrue(.999),0)} a menos.`,
      ex:'u+\\tfrac{\\beta}{\\xi}\\big(0{,}01^{-\\xi}-1\\big)='+tx(U,2)+'+'+tx(BE/XI,2)+'\\cdot'+tx(Math.pow(.01,-XI)-1,3)+'='+tx(varG(.999),2)},
    {t:'Expected Shortfall', d:'$\\text{ES}_\\alpha$, só com $\\xi<1$', cap:`O ES é o VaR mais o excesso médio da GPD: <b>${f(esG(.999),2)}%</b> (verdade ${f(eTrue(.999),2)}%; normal ${f(eNorm(.999),2)}%). Só existe se ξ < 1; com ξ ≥ 1 a média é infinita.`,
      ex:'\\tfrac{'+tx(varG(.999),2)+'}{'+tx(1-XI,3)+'}+\\tfrac{'+tx(BE-XI*U,3)+'}{'+tx(1-XI,3)+'}='+tx(esG(.999),2), ms:5200}
  ],
  fm:[
    {n:0, tex:'\\bar F(x)=P(X>x),\\qquad x_1,\\dots,x_n', lbl:'a cauda das perdas é o objeto do capital'},
    {n:1, tex:'N_u=\\#\\{i:x_i>u\\},\\qquad Y_j=X_j-u', lbl:'picos acima do limiar (POT)'},
    {n:2, tex:'G_{\\xi,\\beta}(y)=1-\\Big(1+\\frac{\\xi\\,y}{\\beta}\\Big)^{-1/\\xi}', lbl:'Pareto generalizada dos excessos'},
    {n:3, tex:'e(v)=\\frac{\\beta+\\xi\\,(v-u)}{1-\\xi},\\qquad v\\ge u', lbl:'excesso médio: reta na região GPD'},
    {n:4, tex:'\\bar F(x)\\approx\\frac{N_u}{n}\\Big(1+\\xi\\,\\frac{x-u}{\\beta}\\Big)^{-1/\\xi}', lbl:'estimador de cauda de Smith'},
    {n:5, tex:'\\text{VaR}_\\alpha=u+\\frac{\\beta}{\\xi}\\Big[\\Big(\\tfrac{n}{N_u}(1-\\alpha)\\Big)^{-\\xi}-1\\Big]', lbl:'a cauda igualada a 1 − α e invertida'},
    {n:6, tex:'\\text{ES}_\\alpha=\\frac{\\text{VaR}_\\alpha}{1-\\xi}+\\frac{\\beta-\\xi\\,u}{1-\\xi}', lbl:'média além do VaR (exige ξ < 1)'}
  ],
  charts:[
    {name:'Cauda em escala log', prov:'sim', note:`Amostra simulada de ${NS} perdas (t de Student, ν = 4, semente fixa). A cauda GPD de Smith segue a t₄ exata até 99,99%; a normal com o mesmo σ cai a ${sciT(Qn((5-MU)/SD),true)} em 5% de perda.`,
      fn: api => {
        const xs = Array.from({length:61}, (_,i) => i*.1);
        const nor = xs.map(x => [x, Qn((x-MU)/SD)]).filter(p => p[1] >= 1e-7);
        const gp = xs.filter(x => x >= U).map(x => [x, tailG(x)]), tt = xs.filter(x => x >= U).map(x => [x, tTrue(x)]);
        const emp = []; for (let k=1;k<=M;k+=3) emp.push([SRTD_[k-1], k/N]);
        const sp = v => { const e = Math.round(Math.log10(v)); return e===0 ? '1' : '10'+sup(e); };
        return DL.C.lines({xmin:0, xmax:6.5, ymin:1e-7, ymax:1, ylog:true, yt:[1e-7,1e-5,1e-3,1e-1], yf:sp, xt:[0,1,2,3,4,5,6], xf:v => f(v,0), xl:'perda diária x (%)', yl:'P(X > x)', l:54, endLabels:false,
          tf:v => v.toExponential(2).replace('.',','),
          marks:[{x:U, label:'u'}],
          series:[{name:'GPD de Smith (ξ̂ = '+f(XI,2)+')', pts:gp, col:DL.SER[0], w:2.6},{name:'t₄ exata', pts:tt, col:DL.SER[3], dash:[6,4]},{name:'amostra', pts:emp, col:DL.SER[1], w:1.4},{name:'normal (mesmo σ)', pts:nor, col:DL.SER[5], dash:[2,3]}], dur:2400})(api);
      }},
    {name:'VaR e ES por nível', prov:'calc', note:`VaR e ES da GPD ajustada, da t₄ exata e da normal, do quantil de 90% ao de 99,99% (fórmulas fechadas). A 99,99% a GPD pede ${f(varG(.9999),1)}% e a normal, ${f(vNorm(.9999),1)}%.`,
      fn: api => {
        const ks = Array.from({length:31}, (_,i) => 1+i*.1), al = k => 1-Math.pow(10, -k);
        return DL.C.lines({xmin:1, xmax:4.2, ymin:0, ymax:14, xt:[1,2,3,4], xf:v => ['90%','99%','99,9%','99,99%'][Math.round(v)-1], yt:[0,3,6,9,12], xl:'nível de confiança α', yl:'perda (% da carteira)', endLabels:false,
          tf:v => api.nf(v,2),
          series:[{name:'ES GPD', pts:ks.map(k => [k, esG(al(k))]), col:DL.SER[3], w:2.4},{name:'VaR GPD', pts:ks.map(k => [k, varG(al(k))]), col:DL.SER[0], w:2.6},{name:'VaR t₄ exata', pts:ks.map(k => [k, vTrue(al(k))]), col:DL.SER[1], dash:[6,4]},{name:'VaR normal', pts:ks.map(k => [k, vNorm(al(k))]), col:DL.SER[5], dash:[2,3]}], dur:2400})(api);
      }}
  ],
  cards:{
    oque:'Modelagem da cauda de perdas pela teoria de valores extremos: os excessos acima de um limiar alto seguem a <b>Pareto generalizada</b> (GPD), o que dá VaR e ES em forma fechada além do alcance dos dados.',
    intuicao:'Acima de um limiar alto, toda cauda se parece com uma Pareto. Ajuste essa forma aos excessos e extrapole com teoria, não com uma normal ajustada ao centro.',
    quando:'VaR e ES a 99% ou mais, capital econômico, perdas operacionais, níveis de retorno para cenários de estresse e validação da cauda de simulações históricas.',
    limite:'O limiar troca viés por variância; com poucas excedências o intervalo de ξ é largo. Exige dados i.i.d. (filtre a volatilidade com um GARCH) e ξ < 1 para o ES existir.',
    custo:'Máxima verossimilhança em N<sub>u</sub> pontos: trivial. O custo é estatístico: com 250 excedências o erro-padrão de ξ̂ fica perto de 0,08.'
  },
  refs:[
    {k:'paper', t:'Pickands, J. (1975). Statistical Inference Using Extreme Order Statistics. Annals of Statistics, 3(1), 119–131.', u:'https://doi.org/10.1214/aos/1176343003'},
    {k:'paper', t:'Balkema, A. A.; de Haan, L. (1974). Residual Life Time at Great Age. Annals of Probability, 2(5), 792–804.', u:'https://doi.org/10.1214/aop/1176996548'},
    {k:'paper', t:'McNeil, A. J.; Frey, R. (2000). Estimation of Tail-Related Risk Measures for Heteroscedastic Financial Time Series: An Extreme Value Approach. Journal of Empirical Finance, 7(3–4), 271–300.', u:'https://doi.org/10.1016/S0927-5398(00)00012-8'},
    {k:'read', t:'Embrechts, P.; Klüppelberg, C.; Mikosch, T. (1997). Modelling Extremal Events for Insurance and Finance. Springer.'},
    {k:'read', t:'Coles, S. (2001). An Introduction to Statistical Modeling of Extreme Values. Springer.'}
  ],
  books:[]
});
})();
