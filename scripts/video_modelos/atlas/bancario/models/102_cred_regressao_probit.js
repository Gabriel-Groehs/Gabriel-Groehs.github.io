/* Regressão probit para PD — Bliss (1934). Exemplo ILUSTRATIVO de PD de 12 meses de uma PME:
   β = (−2,20; 0,22 dívida/EBITDA; −0,45 liquidez corrente; −0,04 anos de empresa; 0,30 setor cíclico), cliente x = (3,0; 1,2; 8; 1) → xβ = −2,10, PD = Φ(−2,10) = 1,79%.
   Ajuste por faixa de alavancagem (x = 1; 2; 3; 4; 5; 6,5; n = 1.800; 2.600; 2.400; 1.700; 900; 400; defaults = 13; 40; 79; 101; 98; 83): Fisher scoring para probit e logit.
   Uso: Vasicek/IRB com ρ = 12%, q = 99,9%, LGD 45% (sem ajuste de prazo). Tudo conferido em Python. */
(function(){
const BETA = {b0:-2.20, lev:.22, liq:-.45, ano:-.04, cic:.30}, XC = {lev:3.0, liq:1.2, ano:8, cic:1};
const erfc = x => { const z = Math.abs(x), t = 1/(1+0.5*z); const r = t*Math.exp(-z*z-1.26551223+t*(1.00002368+t*(0.37409196+t*(0.09678418+t*(-0.18628806+t*(0.27886807+t*(-1.13520398+t*(1.48851587+t*(-0.82215223+t*0.17087277))))))))); return x>=0 ? r : 2-r; };
const Phi = x => 0.5*erfc(-x/Math.SQRT2), phi = x => Math.exp(-x*x/2)/Math.sqrt(2*Math.PI), sg = t => 1/(1+Math.exp(-t));
const ninv = p => { let lo = -12, hi = 12; for (let i=0;i<90;i++){ const m = (lo+hi)/2; if (Phi(m) < p) lo = m; else hi = m; } return (lo+hi)/2; };
const TERMS = [BETA.b0, BETA.lev*XC.lev, BETA.liq*XC.liq, BETA.ano*XC.ano, BETA.cic*XC.cic];
const IDX = TERMS.reduce((s,v) => s+v, 0), PD = Phi(IDX), PHI0 = phi(IDX);
const MARG = [BETA.lev, BETA.liq, BETA.ano].map(b => 100*PHI0*b), DUM = 100*(Phi(IDX) - Phi(IDX-BETA.cic));
const KS = 1.702;
/* ajuste por faixa */
const XV = [1,2,3,4,5,6.5], NN = [1800,2600,2400,1700,900,400], DD = [13,40,79,101,98,83], NT = 9800, DT = 414;
const PH = DD.map((d,j) => d/NN[j]);
function fit(F, dF, start){
  let a = start[0], b = start[1], it = 0;
  for (; it<30; it++){
    let i11 = 0, i12 = 0, i22 = 0, u1 = 0, u2 = 0;
    XV.forEach((x,j) => { const e = a+b*x, m = F(e), g = dF(e), w = NN[j]*g*g/(m*(1-m)), r = (DD[j]-NN[j]*m)*g/(m*(1-m)); i11 += w; i12 += w*x; i22 += w*x*x; u1 += r; u2 += r*x; });
    const det = i11*i22 - i12*i12, s1 = (i22*u1 - i12*u2)/det, s2 = (i11*u2 - i12*u1)/det; a += s1; b += s2;
    if (Math.max(Math.abs(s1),Math.abs(s2)) < 1e-10) break;
  }
  const mu = XV.map(x => F(a+b*x));
  const D = 2*DD.reduce((s,d,j) => s + d*Math.log(d/(NN[j]*mu[j])) + (NN[j]-d)*Math.log((NN[j]-d)/(NN[j]*(1-mu[j]))), 0);
  return {a, b, mu, D, it};
}
const FP = fit(Phi, phi, [ninv(DT/NT), 0]), FL = fit(sg, e => sg(e)*(1-sg(e)), [Math.log(DT/(NT-DT)), 0]);
const RATIO = FL.b/FP.b;
/* Vasicek */
const RHO = .12, ZQ = ninv(.999), ZPD = ninv(PD), PDC = Phi((ZPD + Math.sqrt(RHO)*ZQ)/Math.sqrt(1-RHO)), LGD = .45, KCAP = LGD*(PDC-PD);
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pc = (v, d=1) => f(100*v, d) + '%';
const sgn = (v, d=2) => (v<0?'−':'+') + f(Math.abs(v), d);
const fi = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const path = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');

DL.model({
  id:'regressao_probit', name:'Regressão Probit', full:'Variável latente normal e PD de uma PME', year:1934,
  authors:'Chester I. Bliss', venue:'Science 79(2037)',
  fam:'cred', tipo:'sup', apps:['tab'],
  summary:'Um índice linear de −2,10 sobre uma variável latente normal dá PD de 1,79% para a PME. É a mesma lógica do limiar de ativos de Merton e Vasicek: o probit liga a PD ao capital do IRB.',
  diaTitle:'variável latente normal, índice linear, ligação Φ e caudas, efeitos marginais, ajuste por Fisher scoring e capital de Vasicek',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    const sb = D.sb;
    const E_ = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`,{s:n,n,col:col||'#7d8b9b',w:1.3});
    const hbar = (x, y, w, h, o) => `<rect class="grx" x="${w<0 ? (x+w).toFixed(1) : x}" y="${y}" width="${Math.max(1,Math.abs(w)).toFixed(1)}" height="${h}" rx="2" fill="var(--bc)" fill-opacity="${o.op||.85}" ${D.dat(o)}/>`;
    /* P1: densidade latente y* ~ N(xβ, 1), z ∈ [−5, 3] */
    const ZX = z => 36 + (z+5)*32.5, ZY = z => 200 - 130*phi(z-IDX)/phi(0);
    const zs = Array.from({length:161}, (_,i) => -5 + i*.05), tail = zs.filter(z => z >= 0);
    const tailPath = 'M' + ZX(0).toFixed(1) + ' 200 L' + tail.map(z => ZX(z).toFixed(1)+' '+ZY(z).toFixed(1)).join(' L') + ' L' + ZX(3).toFixed(1) + ' 200 Z';
    /* P3: caudas em escala log */
    const TX = z => 676 + (z+4)/4*230, TY = p => 248 - (Math.log10(p)+5)/5*150;
    const zt = Array.from({length:81}, (_,i) => -4 + i*.05);
    /* P4: φ(z) */
    const PX = z => 44 + (z+4)*29, PY = v => 396 - 62*v/.4;
    const zp = Array.from({length:81}, (_,i) => -4 + i*.1);
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'VARIÁVEL LATENTE · y* = xβ + ε',s:0,n:0,hot:[0]})}
    ${hline(36,296,200,0)}
    <path d="${tailPath}" fill="var(--bc)" fill-opacity=".55" ${D.dat({s:0,n:0,hot:[0]})}/>
    ${D.curve(path(zs.map(z => [ZX(z), ZY(z)])),{s:0,n:0,w:2.6})}
    ${D.curve(`M${ZX(0).toFixed(1)} 200 L${ZX(0).toFixed(1)} 64`,{c:'dash',s:0,n:0,w:1.4})}
    ${D.curve(`M${ZX(IDX).toFixed(1)} 200 L${ZX(IDX).toFixed(1)} ${ZY(IDX).toFixed(1)}`,{c:'dash',s:0,n:0,w:1.2,col:'#7d8b9b'})}
    ${[-4,-2,0,2].map(z => D.txt(ZX(z),214,(z<0?'−':'')+Math.abs(z),{c:'tm',s:0,n:0,size:10})).join('')}
    ${D.txt(ZX(IDX),58,'xβ = '+f(IDX,2),{c:'tmb',s:0,n:0,hot:[0],size:11})}
    ${D.txt(ZX(0)+6,76,'limiar 0',{c:'t2',a:'start',s:0,n:0,size:10.5})}
    ${D.txt(ZX(1.7),170,'default',{c:'tmb',s:0,n:0,size:10.5})}
    ${D.txt(165,236,'y* = xβ + ε, ε ~ N(0, 1) · default se y* > 0',{c:'t2',s:0,n:0,hot:[0],size:10.5})}
    ${D.txt(165,254,'PD = P(y* > 0) = Φ(xβ) = Φ('+f(IDX,2)+')',{c:'tmb',s:0,n:0,hot:[0],size:11.5})}
    ${D.txt(165,270,'= '+pc(PD,2)+' · área sombreada',{c:'tmb',s:0,n:0,size:11.5})}

    ${E_([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'ÍNDICE LINEAR xβ · PME',s:1,n:1,hot:[1]})}
    ${D.txt(350,56,'termo',{c:'tm',a:'start',s:1,n:1,size:10.5})}${D.txt(470,56,'x',{c:'tm',a:'end',s:1,n:1,size:10.5})}${D.txt(516,56,'β',{c:'tm',a:'end',s:1,n:1,size:10.5})}${D.txt(562,56,'βx',{c:'tm',a:'end',s:1,n:1,size:10.5})}
    ${[['intercepto','',f(BETA.b0,2),TERMS[0],false],['dívida/EBITDA',f(XC.lev,1),f(BETA.lev,2),TERMS[1],true],['liquidez corr.',f(XC.liq,1),f(BETA.liq,2),TERMS[2],true],['idade (anos)',String(XC.ano),f(BETA.ano,2),TERMS[3],true],['cíclico (0/1)',String(XC.cic),f(BETA.cic,2),TERMS[4],true]].map((r,j) =>
      D.txt(350,80+j*22,r[0],{c:'tmb',a:'start',s:1,n:1,size:10.5}) + D.txt(470,80+j*22,r[1],{c:'tm',a:'end',s:1,n:1,size:10.5}) + D.txt(516,80+j*22,r[2],{c:'tm',a:'end',s:1,n:1,size:10.5}) + D.txt(562,80+j*22,sgn(r[3]),{c:'tmb',a:'end',s:1,n:1,size:10.5})
      + (r[4] ? hbar(590,71+j*22,r[3]*45,12,{s:1,n:1,hot:[1],op:r[3]>0?.85:.4}) : '')).join('')}
    ${D.curve('M590 62 L590 182',{s:1,n:1,c:'dash',col:'#7d8b9b',w:1})}
    ${hline(350,610,190,1)}
    ${D.txt(480,212,'xβ = '+TERMS.map((v,i) => (i&&v>0?'+':'')+f(v,2)).join('')+' = '+f(IDX,2),{c:'tmb',s:1,n:1,hot:[1],size:10.5})}
    ${D.txt(480,232,'Φ('+f(IDX,2)+') = '+pc(PD,2)+' · mesmo índice do logit',{c:'t2',s:1,n:1,hot:[1],size:10.5})}
    ${D.txt(480,252,'o erro latente tem variância 1 (escala do probit)',{c:'t2',s:1,n:1,size:10.5})}
    ${D.txt(480,268,'coeficiente = desvios-padrão por unidade de x',{c:'tm',s:1,n:1,size:10})}

    ${E_([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'LIGAÇÃO Φ × LOGÍSTICA · CAUDAS',s:2,n:2,hot:[2]})}
    ${hline(676,906,248,2)}${D.curve('M676 98 L676 248',{s:2,n:2,col:'#7d8b9b',w:1.2})}
    ${[1e-4,1e-3,1e-2,1e-1].map(p => D.curve(`M676 ${TY(p).toFixed(1)} L906 ${TY(p).toFixed(1)}`,{c:'dash',s:2,n:2,w:.8,col:'#b9c3ce'}) + D.txt(670,TY(p)+4,pc(p,p<.001?2:p<.01?1:0),{c:'tm',a:'end',s:2,n:2,size:9.5})).join('')}
    ${[-4,-3,-2,-1,0].map(z => D.txt(TX(z),262,(z<0?'−':'')+Math.abs(z),{c:'tm',s:2,n:2,size:10})).join('')}
    ${D.curve(path(zt.map(z => [TX(z), TY(Phi(z))])),{s:2,n:2,w:2.6})}
    ${D.curve(path(zt.map(z => [TX(z), TY(sg(KS*z))])),{s:2,n:2,w:2.2,col:'#8d99a7'})}
    <circle cx="${TX(IDX).toFixed(1)}" cy="${TY(Phi(IDX)).toFixed(1)}" r="4.5" fill="var(--bc)" ${D.dat({s:2,n:2})}/>
    ${D.txt(TX(-3.55),TY(Phi(-3.55))+18,'Φ(z) probit',{c:'tmb',a:'start',s:2,n:2,hot:[2],size:11})}
    ${D.txt(TX(-3.55),TY(sg(KS*-3.55))-8,'σ(1,702 z) logit',{c:'t2',a:'start',s:2,n:2,size:10.5})}
    ${D.txt(795,274,'z = xβ · eixo vertical em escala log',{c:'tm',s:2,n:2,size:10})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'EFEITO MARGINAL · φ(xβ)·β',s:3,n:3,hot:[3]})}
    ${hline(44,276,396,3)}
    ${D.curve(path(zp.map(z => [PX(z), PY(phi(z))])),{s:3,n:3,w:2.4,col:'#8d99a7'})}
    <circle cx="${PX(IDX).toFixed(1)}" cy="${PY(PHI0).toFixed(1)}" r="4.5" fill="var(--bc)" ${D.dat({s:3,n:3})}/>
    ${D.txt(PX(IDX)+8,PY(PHI0)-10,'φ = '+f(PHI0,3),{c:'tmb',a:'start',s:3,n:3,hot:[3],size:11})}
    ${D.txt(PX(0),PY(phi(0))-6,'φ(0) = '+f(phi(0),3),{c:'tm',s:3,n:3,size:10})}
    ${[-4,-2,0,2,4].map(z => D.txt(PX(z),410,(z<0?'−':'')+Math.abs(z),{c:'tm',s:3,n:3,size:10})).join('')}
    ${[['dívida/EBITDA +1',MARG[0]],['liquidez +1',MARG[1]],['idade +1 ano',MARG[2]],['cíclico 0→1',DUM]].map((r,j) =>
      D.txt(36,440+j*22,r[0],{c:'t2',a:'start',s:3,n:3,size:10.5}) + hbar(206,431+j*22,r[1]*22,12,{s:3,n:3,hot:[3],op:r[1]>0?.85:.4}) + D.txt(298,440+j*22,sgn(r[1],2)+' p.p.',{c:'tmb',a:'end',s:3,n:3,size:10.5})).join('')}
    ${D.curve('M206 424 L206 506',{s:3,n:3,c:'dash',col:'#7d8b9b',w:1})}
    ${D.txt(165,526,'∂p/∂x = φ(xβ)·β · cai com a cauda: '+f(phi(0)/PHI0,1)+'× menor',{c:'t2',s:3,n:3,hot:[3],size:10.5})}
    ${D.txt(165,543,'no centro a PD reage '+f(phi(0)/PHI0,1)+' vezes mais',{c:'tm',s:3,n:3,size:10})}

    ${E_([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'AJUSTE POR FAIXA · FISHER SCORING',s:4,n:4,hot:[4]})}
    ${D.txt(350,332,'alav.',{c:'tm',a:'start',s:4,n:4,size:10.5})}${D.txt(446,332,'obs.',{c:'tm',a:'end',s:4,n:4,size:10.5})}${D.txt(500,332,'probit',{c:'tm',a:'end',s:4,n:4,size:10.5})}${D.txt(554,332,'logit',{c:'tm',a:'end',s:4,n:4,size:10.5})}
    ${XV.map((x,j) => D.txt(350,352+j*20,f(x,1),{c:'tmb',a:'start',s:4,n:4,size:11}) + D.txt(446,352+j*20,pc(PH[j],1),{c:'tm',a:'end',s:4,n:4,size:10.5}) + D.txt(500,352+j*20,pc(FP.mu[j],1),{c:'tmb',a:'end',s:4,n:4,size:10.5}) + D.txt(554,352+j*20,pc(FL.mu[j],1),{c:'tm',a:'end',s:4,n:4,size:10.5})
      + hbar(566,343+j*20,PH[j]*200,5,{s:4,n:4,hot:[],op:.4}) + hbar(566,349+j*20,FP.mu[j]*200,5,{s:4,n:4,hot:[]})).join('')}
    ${D.txt(480,484,'probit: a = '+f(FP.a,3)+' · b = '+f(FP.b,4)+' · D = '+f(FP.D,2),{c:'tmb',s:4,n:4,hot:[4],size:11})}
    ${D.txt(480,502,'logit: a = '+f(FL.a,3)+' · b = '+f(FL.b,4)+' · D = '+f(FL.D,2),{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,520,'b(logit) / b(probit) = '+f(RATIO,2)+' · escalas diferentes',{c:'t2',s:4,n:4,hot:[4],size:10.5})}
    ${D.txt(480,538,'W = n φ² / [μ(1−μ)] · mesmo algoritmo do logit',{c:'tm',s:4,n:4,size:10})}

    ${E_([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'USO · LIMIAR DE VASICEK (IRB)',s:5,n:5,hot:[5]})}
    ${D.box({x:672,y:322,w:246,h:38,t:'PD = '+pc(PD,2),sub:'ponto no tempo · modelo probit',s:5,n:5,badge:false,fs:13.5,fs2:10.5})}
    ${E_([[795,360],[795,376]],{s:5,n:5})}
    ${D.box({x:672,y:376,w:246,h:38,t:'Φ⁻¹(PD) = '+f(ZPD,2),sub:'distância ao default, em σ',s:5,n:5,badge:false,fs:13.5,fs2:10.5})}
    ${E_([[795,414],[795,430]],{s:5,n:5})}
    ${D.box({x:672,y:430,w:246,h:42,t:'PD | 99,9% = '+pc(PDC,1),sub:'Φ[(Φ⁻¹(PD) + √ρ·z)/√(1−ρ)] · ρ 12% · z '+f(ZQ,2),s:5,n:5,badge:false,fs:13.5,fs2:10})}
    ${E_([[795,472],[795,486]],{s:5,n:5})}
    ${D.box({x:672,y:486,w:246,h:42,t:'K = 45% · ('+pc(PDC,1)+' − '+pc(PD,2)+') = '+pc(KCAP,1),sub:'capital por unidade de EAD, sem ajuste de prazo',s:5,n:5,badge:false,fs:12.5,fs2:10,c:'gold'})}
    `;
  },
  onStep:(k,svg) => { svg.querySelectorAll('.ed .pt:not([cx])').forEach(c => { const p = c.parentNode.querySelector('path.ln'); if (!p) return; const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); }); },
  steps:[
    {t:'Variável latente', d:'$y^{*}=x^{\\top}\\beta+\\varepsilon$', cap:`Por trás do default há uma variável latente <b>y*</b> contínua e normal; o cliente quebra se ela passa de zero. Com xβ = ${f(IDX,2)} e erro N(0, 1), a cauda acima do limiar vale ${pc(PD,2)}.`,
      ex:'PD=\\Phi('+tx(IDX)+')='+tx(100*PD)+'\\%'},
    {t:'Índice linear', d:'$x^{\\top}\\beta=\\beta_0+\\sum\\beta_jx_j$', cap:`O índice soma o intercepto aos termos da PME: alavancagem de 3,0 vezes o EBITDA (+0,66), liquidez de 1,2 (−0,54), 8 anos de empresa (−0,32) e setor cíclico (+0,30). Total: ${f(IDX,2)}.`,
      ex:tx(TERMS[0])+'+'+tx(TERMS[1])+tx(TERMS[2])+tx(TERMS[3])+'+'+tx(TERMS[4])+'='+tx(IDX)},
    {t:'Ligação Φ', d:'$p=\\Phi(x^{\\top}\\beta)$', cap:`A ligação é a CDF normal, que lembra a logística no centro mas tem caudas mais finas. Em z = −3, o probit dá ${pc(Phi(-3),2)} e o logit com escala 1,702 dá ${pc(sg(-3*KS),2)}: ${f(sg(-3*KS)/Phi(-3),1)} vezes mais.`,
      ex:'\\Phi(-3)='+tx(Phi(-3),4)+'\\ \\text{vs}\\ \\sigma(-5{,}1)='+tx(sg(-3*KS),4)},
    {t:'Efeito marginal', d:'$\\partial p/\\partial x_j=\\varphi(\\eta)\\beta_j$', cap:`O efeito de x sobre a PD não é constante: vale a densidade φ(η) vezes β. Em η = ${f(IDX,2)} (φ = ${f(PHI0,3)}), um turno a mais de dívida/EBITDA soma ${f(MARG[0],2)} p.p. à PD; no centro, o efeito seria ${f(phi(0)/PHI0,1)} vezes maior.`,
      ex:'0{,}044\\cdot0{,}22\\approx'+tx(MARG[0]/100,4)},
    {t:'Fisher scoring', d:'$\\beta\\leftarrow\\beta+(X^{\\top}WX)^{-1}X^{\\top}u$', cap:`Os coeficientes vêm da máxima verossimilhança binomial por Fisher scoring, com pesos W = n·φ²/[μ(1−μ)]. Nas 6 faixas de alavancagem, o probit ajusta com deviance ${f(FP.D,2)} e o logit com ${f(FL.D,2)}; b(logit) é ${f(RATIO,2)} vezes b(probit).`,
      ex:'\\hat b_{probit}='+tx(FP.b,4)+',\\ \\hat b_{logit}='+tx(FL.b,4)},
    {t:'Limiar de Vasicek', d:'$\\Phi^{-1}(PD)$ = distância', cap:`A PD de ${pc(PD,2)} equivale a ${f(-ZPD,2)} desvios-padrão de distância ao default. Com correlação ρ = 12% e quantil de 99,9%, a PD condicional sobe a ${pc(PDC,1)} e o capital IRB é K = ${pc(KCAP,1)} da EAD.`,
      ex:'\\Phi\\!\\Big(\\tfrac{'+tx(ZPD)+'+\\sqrt{0{,}12}\\cdot'+tx(ZQ)+'}{\\sqrt{0{,}88}}\\Big)='+tx(100*PDC,1)+'\\%', ms:5400}
  ],
  fm:[
    {n:0, tex:'y^{*}=x^{\\top}\\beta+\\varepsilon,\\ \\varepsilon\\sim N(0,1),\\ \\ y=\\mathbf{1}\\{y^{*}>0\\}', lbl:'variável latente normal: default quando passa do limiar'},
    {n:1, tex:'x^{\\top}\\beta=\\beta_0+\\sum_{j}\\beta_jx_j', lbl:'índice linear (mesmo preditor do logit)'},
    {n:2, tex:'P(y=1\\mid x)=\\Phi(x^{\\top}\\beta)=\\int_{-\\infty}^{x^{\\top}\\beta}\\tfrac{1}{\\sqrt{2\\pi}}e^{-t^{2}/2}dt', lbl:'ligação probit: CDF normal padrão'},
    {n:3, tex:'\\dfrac{\\partial p}{\\partial x_j}=\\varphi(x^{\\top}\\beta)\\,\\beta_j', lbl:'efeito marginal depende da posição na curva'},
    {n:4, tex:'\\beta^{(m+1)}=\\beta^{(m)}+(X^{\\top}WX)^{-1}X^{\\top}u,\\ \\ W_j=\\dfrac{n_j\\varphi_j^{2}}{\\mu_j(1-\\mu_j)}', lbl:'Fisher scoring para dados agrupados'},
    {n:5, tex:'PD_{\\text{cond}}=\\Phi\\!\\Big(\\dfrac{\\Phi^{-1}(PD)+\\sqrt{\\rho}\\,\\Phi^{-1}(q)}{\\sqrt{1-\\rho}}\\Big)', lbl:'PD condicional de Vasicek (IRB)'}
  ],
  charts:[
    {name:'PD × alavancagem', prov:'calc', note:'Taxa de default observada nas 6 faixas e as curvas ajustadas por máxima verossimilhança, probit e logit (9.800 PMEs, 414 defaults). Dados do exemplo, gerados a partir de um probit: ele ajusta melhor.',
      fn: api => { const xs = Array.from({length:56}, (_,i) => 1 + i*.1);
        return DL.C.lines({xmin:1, xmax:6.6, ymin:0, ymax:25, xl:'dívida/EBITDA (x)', yl:'taxa de default (%)', xt:[1,2,3,4,5,6], yt:[0,5,10,15,20,25], xf:v => String(v), yf:v => String(v), tf:v => api.nf(v,2)+'%',
          series:[{name:'probit', pts:xs.map(x => [x, 100*Phi(FP.a+FP.b*x)]), col:DL.SER[0], w:2.6},{name:'logit', pts:xs.map(x => [x, 100*sg(FL.a+FL.b*x)]), col:DL.SER[2], w:2.4, dash:[5,4]},{name:'observado', pts:XV.map((x,j) => [x, 100*PH[j]]), col:DL.SER[4], w:1.6, alpha:.9}], dur:2400})(api); }},
    {name:'Cauda: logit ÷ probit', prov:'calc', note:'Razão entre a PD do logit com escala 1,702 e a do probit, para o mesmo índice z. Perto de zero as curvas coincidem; na cauda de baixo risco o logit dá PDs bem maiores (4,5 vezes em z = −3).',
      fn: api => { const zs = Array.from({length:61}, (_,i) => -4 + i*.05);
        return DL.C.lines({xmin:-4, xmax:0, ymin:0, ymax:40, xl:'z = índice linear', yl:'PD logit ÷ PD probit', xt:[-4,-3,-2,-1,0], yt:[0,10,20,30,40], xf:v => String(v).replace('-','−'), yf:v => String(v), tf:v => api.nf(v,2)+'×',
          series:[{name:'razão', pts:zs.map(z => [z, sg(KS*z)/Phi(z)]), col:DL.SER[0], w:2.6}], marks:[{x:-3, label:'z = −3'}], dur:2200})(api); }}
  ],
  cards:{
    oque:'Modelo de resposta binária com variável latente normal: a PD é a CDF normal do índice linear, Φ(xβ), alternativa clássica ao logit.',
    intuicao:'Imagine um ativo normal cuja distância ao limiar de default é xβ: a PD é a cauda que passa do limiar. É a mesma ideia de Merton e Vasicek.',
    quando:'PD de PMEs e carteiras corporativas, quando a hipótese de normalidade latente é natural, e ligação direta com a correlação de ativos do IRB.',
    limite:'Coeficientes não têm leitura em razão de chances, e a cauda normal é fina: PDs muito baixas ficam menores que no logit. Pouca diferença no centro da curva.',
    custo:'Mesmo custo do logit: Fisher scoring em O(n·p²) por iteração, 5 a 7 iterações; a CDF normal exige uma aproximação numérica.'
  },
  refs:[
    {k:'paper', t:'Bliss, C. I. (1934). The method of probits. Science, 79(2037), 38–39.', u:'https://doi.org/10.1126/science.79.2037.38'},
    {k:'paper', t:'Gordy, M. B. (2003). A risk-factor model foundation for ratings-based bank capital rules. Journal of Financial Intermediation, 12(3), 199–232.', u:'https://doi.org/10.1016/s1042-9573(03)00040-8'},
    {k:'paper', t:'Merton, R. C. (1974). On the pricing of corporate debt: the risk structure of interest rates. The Journal of Finance, 29(2), 449–470.', u:'https://doi.org/10.1111/j.1540-6261.1974.tb03058.x'},
    {k:'read', t:'Finney, D. J. (1971). Probit Analysis, 3. ed. Cambridge University Press.'}
  ],
  books:[]
});
})();
