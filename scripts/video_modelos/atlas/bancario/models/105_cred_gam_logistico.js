/* GAM logístico — Hastie & Tibshirani (1986). Exemplo ILUSTRATIVO: PD de 12 meses por utilização do limite, 20 faixas de 5 p.p. com 1.000 contratos
   cada (20.000; 737 defaults). Contagens = esperado de logit(p) = −3,9 + 0,6u + 9·max(0, u − 0,6)² mais ruído determinístico.
   Base B-spline cúbica com 8 funções (nós internos 0,2; 0,4; 0,6; 0,8), penalidade de 2ª diferença (P-spline) e P-IRLS:
   λ = 0,001 (edf 7,99; D 7,67), λ = 10 (edf 4,50; D 8,76; AIC mínimo 17,77) e λ → ∞ = logit linear (edf 2; D 51,29).
   Efeitos de renda e atraso: curvas ilustrativas (1,6·e^(−r/2,5) e 1,3·(1 − e^(−d/30))); β0 = −4,40; cliente u = 0,80, renda R$ 4,5 mil, 20 dias de atraso.
   Tudo conferido em Python (numpy). */
(function(){
const J = 20, UB = Array.from({length:J}, (_,j) => (j+.5)/J), NJ = Array(J).fill(1000);
const sg = t => 1/(1+Math.exp(-t));
const ftrue = x => .6*x + 9*Math.pow(Math.max(0, x-.6), 2);
const PT = UB.map(u => sg(-3.9 + ftrue(u)));
const DD = UB.map((u,j) => Math.round(NJ[j]*PT[j]) + Math.round(.9*Math.sqrt(NJ[j]*PT[j]*(1-PT[j]))*Math.sin(1.7*(j+1)+.4)));
const PH = DD.map((d,j) => d/NJ[j]);
/* B-spline cúbica (Cox–de Boor) */
const KN = [0,0,0,0,.2,.4,.6,.8,1,1,1,1], NB = 8;
function bas(k, d, x){
  if (d === 0) return ((KN[k] <= x && x < KN[k+1]) || (x === KN[KN.length-1] && KN[k] < x && x <= KN[k+1])) ? 1 : 0;
  const a = KN[k+d] === KN[k] ? 0 : (x-KN[k])/(KN[k+d]-KN[k])*bas(k,d-1,x);
  const b = KN[k+d+1] === KN[k+1] ? 0 : (KN[k+d+1]-x)/(KN[k+d+1]-KN[k+1])*bas(k+1,d-1,x);
  return a + b;
}
const brow = x => Array.from({length:NB}, (_,k) => bas(k,3,x));
const BM = UB.map(brow);
const XG = Array.from({length:201}, (_,i) => i/200), BG = XG.map(brow);
/* penalidade de 2ª diferença */
const PEN = Array.from({length:NB}, () => new Array(NB).fill(0));
for (let r=0;r<NB-2;r++){ const row = new Array(NB).fill(0); row[r] = 1; row[r+1] = -2; row[r+2] = 1; for (let i=0;i<NB;i++) for (let j=0;j<NB;j++) PEN[i][j] += row[i]*row[j]; }
function solveMat(A, B){
  const n = A.length, m = B[0].length, M = A.map((r,i) => r.concat(B[i]));
  for (let c=0;c<n;c++){ let mx = c; for (let r=c+1;r<n;r++) if (Math.abs(M[r][c]) > Math.abs(M[mx][c])) mx = r; [M[c],M[mx]] = [M[mx],M[c]];
    for (let r=0;r<n;r++){ if (r === c) continue; const f = M[r][c]/M[c][c]; for (let k=c;k<n+m;k++) M[r][k] -= f*M[c][k]; } }
  return M.map((r,i) => r.slice(n).map(v => v/M[i][i]));
}
function pirls(lam){
  let g = new Array(NB).fill(Math.log(DD.reduce((s,d) => s+d, 0)/(NJ.reduce((s,n) => s+n, 0) - DD.reduce((s,d) => s+d, 0))));
  let A, V, eta, mu;
  for (let it=0; it<60; it++){
    eta = BM.map(r => r.reduce((s,b,k) => s + b*g[k], 0)); mu = eta.map(sg);
    const W = mu.map((m,j) => NJ[j]*m*(1-m)), z = eta.map((e,j) => e + (PH[j]-mu[j])/(mu[j]*(1-mu[j])));
    A = Array.from({length:NB}, (_,a) => Array.from({length:NB}, (_,b) => BM.reduce((s,r,j) => s + r[a]*W[j]*r[b], 0)));
    const rhs = Array.from({length:NB}, (_,a) => [BM.reduce((s,r,j) => s + r[a]*W[j]*z[j], 0)]);
    const M = A.map((r,a) => r.map((v,b) => v + lam*PEN[a][b]));
    const g2 = solveMat(M, rhs).map(r => r[0]);
    const dd = Math.max(...g2.map((v,k) => Math.abs(v-g[k]))); g = g2; if (dd < 1e-10) break;
  }
  eta = BM.map(r => r.reduce((s,b,k) => s + b*g[k], 0)); mu = eta.map(sg);
  const W = mu.map((m,j) => NJ[j]*m*(1-m));
  A = Array.from({length:NB}, (_,a) => Array.from({length:NB}, (_,b) => BM.reduce((s,r,j) => s + r[a]*W[j]*r[b], 0)));
  const I = Array.from({length:NB}, (_,i) => Array.from({length:NB}, (_,j) => i===j ? 1 : 0));
  V = solveMat(A.map((r,a) => r.map((v,b) => v + lam*PEN[a][b])), I);
  let edf = 0; for (let a=0;a<NB;a++) for (let b=0;b<NB;b++) edf += V[a][b]*A[b][a];
  const D = 2*DD.reduce((s,d,j) => s + d*Math.log(d/(NJ[j]*mu[j])) + (NJ[j]-d)*Math.log((NJ[j]-d)/(NJ[j]*(1-mu[j]))), 0);
  const S = BG.map(r => r.reduce((s,b,k) => s + b*g[k], 0));
  const SE = BG.map(r => Math.sqrt(r.reduce((s,ra,a) => s + ra*r.reduce((q,rb,b) => q + V[a][b]*rb, 0), 0)));
  return {lam, g, mu, edf, D, V, S, SE, aic:D+2*edf};
}
const LAMS = [.001,.1,1,10,100,1000,1e4,1e8];
const FITS = LAMS.map(pirls), WG = FITS[0], GM = FITS[3], LIN = FITS[7];
const BEST = FITS.reduce((b,f,i) => f.aic < FITS[b].aic ? i : b, 0);
/* efeitos parciais e cliente */
const UC = .8, IC = 160, FU = GM.S[IC] - GM.S[0], FR = 1.6*Math.exp(-4.5/2.5), FA = 1.3*(1-Math.exp(-20/30)), B0 = -4.4;
const ETA = B0 + FU + FR + FA, PDC = sg(ETA);
const PU = sg(GM.S[IC]), PLO = sg(GM.S[IC]-2*GM.SE[IC]), PHI = sg(GM.S[IC]+2*GM.SE[IC]);
/* calibração por grupo de 4 faixas */
const grp = (fn) => [0,1,2,3,4].map(g => { let s = 0, n = 0; for (let j=4*g;j<4*g+4;j++){ s += fn(j); n += NJ[j]; } return s/n; });
const GO = grp(j => DD[j]), GL = grp(j => NJ[j]*LIN.mu[j]), GG = grp(j => NJ[j]*GM.mu[j]);
const EADMI = 120, LGD = .45, GAPMI = (GO[4]-GL[4])*LGD*EADMI;
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pc = (v, d=1) => f(100*v, d) + '%';
const sgn = (v, d=2) => (v<0?'−':'+') + f(Math.abs(v), d);
const path = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');

DL.model({
  id:'gam_logistico', name:'GAM Logístico', full:'Efeitos suaves por splines penalizados na PD de 12 meses', year:1986,
  authors:'Trevor Hastie · Robert Tibshirani', venue:'Statistical Science 1(3)',
  fam:'cred', tipo:'sup', apps:['tab'],
  summary:'Uma curva suave por variável capta o que a reta do logit perde: na utilização acima de 80%, a PD observada é 7,80%, o logit dá 6,99% e o GAM 7,82%, ou R$ 0,44 milhão de ECL a mais.',
  diaTitle:'curva em J, base B-spline, penalidade e graus de liberdade efetivos, banda de incerteza, efeitos parciais e calibração',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    const sb = D.sb;
    const E_ = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`,{s:n,n,col:col||'#7d8b9b',w:1.3});
    const hbar = (x, y, w, h, o) => `<rect class="grx" x="${x}" y="${y}" width="${Math.max(1,w).toFixed(1)}" height="${h}" rx="2" fill="var(--bc)" fill-opacity="${o.op||.85}" ${D.dat(o)}/>`;
    const dot = (x, y, r, s, hot, col, op) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${col||'var(--bc)'}" fill-opacity="${op||1}" ${D.dat({s,n:s,hot:hot||[]})}/>`;
    const SER = DL.SER;
    /* P1 */
    const X1 = u => 58 + u*226, Y1 = p => 200 - p/.14*150;
    /* P2 */
    const X2 = u => 356 + u*240, Yb = v => 124 - 56*v, Ys = s => 232 - (s+4.2)/2.7*72;
    /* P3 */
    const X3 = u => 676 + u*230, Y3 = p => 172 - p/.14*100;
    /* P4 */
    const X4 = u => 58 + u*226, Y4 = p => 396 - p/.14*90;
    /* P5 */
    const Y5 = v => 400 - v/1.8*70, fr = r => 1.6*Math.exp(-r/2.5), fa = d => 1.3*(1-Math.exp(-d/30));
    const mini = (x0, xs, fn, cx, lab, lo, hi, n, vcli) => {
      const X = v => x0 + (v-xs[0])/(xs[1]-xs[0])*80, pts = Array.from({length:61}, (_,i) => { const v = xs[0] + (xs[1]-xs[0])*i/60; return [X(v), Y5(fn(v))]; });
      return hline(x0,x0+80,400,n) + D.curve(`M${x0} 340 L${x0} 400`,{s:n,n,col:'#7d8b9b',w:1}) + D.curve(path(pts),{s:n,n,w:2.6})
        + dot(X(cx), Y5(vcli), 4.5, n, [n]) + D.txt(X(cx), Y5(vcli)-10, sgn(vcli,3), {c:'tmb',s:n,n,hot:[n],size:10})
        + D.txt(x0+40, 418, lab, {c:'t2',s:n,n,size:10.5}) + D.txt(x0, 431, lo, {c:'tm',a:'start',s:n,n,size:9.5}) + D.txt(x0+80, 431, hi, {c:'tm',a:'end',s:n,n,size:9.5});
    };
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'DADOS · PD × UTILIZAÇÃO',s:0,n:0,hot:[0]})}
    ${hline(58,284,200,0)}${D.curve('M58 50 L58 200',{s:0,n:0,col:'#7d8b9b',w:1.2})}
    ${[0,.05,.1].map(p => D.txt(52,Y1(p)+4,pc(p,0),{c:'tm',a:'end',s:0,n:0,size:9.5})).join('')}
    ${[0,.5,1].map(u => D.txt(X1(u),214,pc(u,0),{c:'tm',s:0,n:0,size:9.5})).join('')}
    ${UB.map((u,j) => dot(X1(u), Y1(PH[j]), 3.6, 0, [0], undefined, .85)).join('')}
    ${D.curve(path(XG.filter((_,i) => i%4===0).map((x,i) => [X1(x), Y1(sg(LIN.S[i*4]))])),{s:0,n:0,c:'dash',w:2,col:'#8d99a7'})}
    ${D.txt(X1(.38),Y1(.058),'logit linear',{c:'t2',a:'start',s:0,n:0,size:10.5})}
    ${D.txt(165,236,'20 faixas · 1.000 contratos · '+DD.reduce((s,d) => s+d, 0)+' defaults',{c:'t2',s:0,n:0,size:10.5})}
    ${D.txt(165,254,'logit linear: D = '+f(LIN.D,1)+' com 18 g.l.',{c:'tmb',s:0,n:0,hot:[0],size:11})}
    ${D.txt(165,270,'ele erra o J: alto no meio, baixo no topo',{c:'t2',s:0,n:0,size:10.5})}

    ${E_([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'BASE B-SPLINE · f(u) = Σ γ·B(u)',s:1,n:1,hot:[1]})}
    ${D.txt(350,52,'8 bases cúbicas · nós em 0,2 · 0,4 · 0,6 · 0,8',{c:'t2',a:'start',s:1,n:1,size:10.5})}
    ${hline(356,596,124,1)}
    ${Array.from({length:NB}, (_,k) => D.curve(path(XG.filter((_,i) => i%2===0).map((x,i) => [X2(x), Yb(BG[i*2][k])])),{s:1,n:1,w:1.8,col:SER[k%SER.length]})).join('')}
    ${[.2,.4,.6,.8].map(u => D.curve(`M${X2(u)} 124 L${X2(u)} 130`,{s:1,n:1,col:'#7d8b9b',w:1.2})).join('')}
    ${D.txt(480,146,'logit ajustado S(u) = Σ γₖ Bₖ(u)',{c:'tmb',s:1,n:1,hot:[1],size:11})}
    ${hline(356,596,232,1)}
    ${D.curve(path(XG.filter((_,i) => i%2===0).map((x,i) => [X2(x), Ys(GM.S[i*2])])),{s:1,n:1,w:2.8})}
    ${[0,.5,1].map(u => D.txt(X2(u),246,pc(u,0),{c:'tm',s:1,n:1,size:9.5})).join('')}
    ${D.txt(480,264,'cada γ pesa um trecho da curva (local)',{c:'t2',s:1,n:1,size:10.5})}

    ${E_([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'PENALIDADE λ · GRAUS DE LIBERDADE',s:2,n:2,hot:[2]})}
    ${hline(676,906,172,2)}${D.curve('M676 60 L676 172',{s:2,n:2,col:'#7d8b9b',w:1.2})}
    ${UB.map((u,j) => dot(X3(u), Y3(PH[j]), 3, 2, [], undefined, .55)).join('')}
    ${D.curve(path(XG.filter((_,i) => i%4===0).map((x,i) => [X3(x), Y3(sg(WG.S[i*4]))])),{s:2,n:2,w:1.4,col:'#b9c3ce'})}
    ${D.curve(path(XG.filter((_,i) => i%4===0).map((x,i) => [X3(x), Y3(sg(LIN.S[i*4]))])),{s:2,n:2,c:'dash',w:1.8,col:'#8d99a7'})}
    ${D.curve(path(XG.filter((_,i) => i%4===0).map((x,i) => [X3(x), Y3(sg(GM.S[i*4]))])),{s:2,n:2,w:2.8})}
    ${D.txt(X3(.02),Y3(.115),'λ ótimo',{c:'tmb',a:'start',s:2,n:2,hot:[2],size:10.5})}
    ${[0,.5,1].map(u => D.txt(X3(u),186,pc(u,0),{c:'tm',s:2,n:2,size:9.5})).join('')}
    ${D.txt(664,208,'λ',{c:'tm',a:'start',s:2,n:2,size:10.5})}${D.txt(776,208,'edf',{c:'tm',a:'end',s:2,n:2,size:10.5})}${D.txt(840,208,'D',{c:'tm',a:'end',s:2,n:2,size:10.5})}${D.txt(902,208,'AIC',{c:'tm',a:'end',s:2,n:2,size:10.5})}
    ${[[WG,'λ 0,001',false],[GM,'λ 10 (ótimo)',true],[LIN,'λ ∞ (reta)',false]].map((r,j) =>
      D.txt(664,226+j*17,r[1],{c:r[2]?'t1':'t2',a:'start',s:2,n:2,size:10.5,hot:r[2]?[2]:[]}) + D.txt(776,226+j*17,f(r[0].edf,2),{c:r[2]?'tmb':'tm',a:'end',s:2,n:2,size:10.5}) + D.txt(840,226+j*17,f(r[0].D,2),{c:r[2]?'tmb':'tm',a:'end',s:2,n:2,size:10.5}) + D.txt(902,226+j*17,f(r[0].aic,2),{c:r[2]?'tmb':'tm',a:'end',s:2,n:2,size:10.5})).join('')}
    ${D.txt(795,274,'AIC = D + 2·edf: o meio-termo vence',{c:'t2',s:2,n:2,size:10})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'BANDA DE INCERTEZA ±2 ERROS-PADRÃO',s:3,n:3,hot:[3]})}
    ${hline(58,284,396,3)}${D.curve('M58 312 L58 396',{s:3,n:3,col:'#7d8b9b',w:1.2})}
    <path d="${'M' + XG.filter((_,i) => i%4===0).map((x,i) => X4(x).toFixed(1)+' '+Y4(sg(GM.S[i*4]+2*GM.SE[i*4])).toFixed(1)).join(' L') + ' L' + XG.filter((_,i) => i%4===0).reverse().map((x) => { const i = Math.round(x*200); return X4(x).toFixed(1)+' '+Y4(sg(GM.S[i]-2*GM.SE[i])).toFixed(1); }).join(' L') + ' Z'}" fill="var(--bc)" fill-opacity=".22" ${D.dat({s:3,n:3,hot:[3]})}/>
    ${D.curve(path(XG.filter((_,i) => i%4===0).map((x,i) => [X4(x), Y4(sg(GM.S[i*4]))])),{s:3,n:3,w:2.6})}
    ${UB.map((u,j) => dot(X4(u), Y4(PH[j]), 2.8, 3, [], undefined, .5)).join('')}
    ${dot(X4(UC), Y4(PU), 4.5, 3, [3])}
    ${D.txt(X4(UC)-6,Y4(PU)-14,pc(PU,2),{c:'tmb',a:'end',s:3,n:3,hot:[3],size:10.5})}
    ${[0,.5,1].map(u => D.txt(X4(u),410,pc(u,0),{c:'tm',s:3,n:3,size:9.5})).join('')}
    ${D.txt(165,436,'a 80%: PD '+pc(PU,2)+' em ['+f(100*PLO,2)+'% ; '+f(100*PHI,2)+'%]',{c:'tmb',s:3,n:3,hot:[3],size:10.5})}
    ${D.txt(165,456,'ep do logit: '+f(GM.SE[0],3)+' em 0% · '+f(GM.SE[100],3)+' em 50% · '+f(GM.SE[200],3)+' em 100%',{c:'t2',s:3,n:3,size:10})}
    ${D.txt(165,476,'pontas pedem cautela: poucos dados',{c:'t2',s:3,n:3,size:10.5})}
    ${D.txt(165,498,'Var f(u) = b(u)ᵀ V b(u)',{c:'t2',s:3,n:3,hot:[3],size:10.5})}
    ${D.txt(165,516,'V = (BᵀWB + λP)⁻¹ · edf = tr(V·BᵀWB) = '+f(GM.edf,2),{c:'t2',s:3,n:3,size:10})}
    ${D.txt(165,538,'banda calculada na escala do logit',{c:'tm',s:3,n:3,size:10})}

    ${E_([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'EFEITOS PARCIAIS · UM F POR VARIÁVEL',s:4,n:4,hot:[4]})}
    ${D.txt(480,326,'logit(p) = β₀ + f₁(util) + f₂(renda) + f₃(atraso)',{c:'t2',s:4,n:4,size:10.5})}
    ${mini(356, [0,1], u => GM.S[Math.round(u*200)] - GM.S[0], UC, 'utilização', '0%', '100%', 4, FU)}
    ${mini(444, [1,12], fr, 4.5, 'renda', 'R$ 1 mil', '12', 4, FR)}
    ${mini(532, [0,90], fa, 20, 'atraso', '0', '90 dias', 4, FA)}
    ${D.txt(480,456,'η = '+f(B0,2)+' '+sgn(FU,3)+' '+sgn(FR,3)+' '+sgn(FA,3)+' = '+f(ETA,3),{c:'tmb',s:4,n:4,hot:[4],size:11})}
    ${D.txt(480,476,'PD do cliente = σ('+f(ETA,2)+') = '+pc(PDC),{c:'tmb',s:4,n:4,hot:[4],size:11})}
    ${D.txt(480,498,'efeitos somam no logit: aditivo e legível',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,516,'f(util): ajustada no passo 3',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,534,'f(renda) e f(atraso): curvas ilustrativas',{c:'tm',s:4,n:4,size:10})}

    ${E_([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'CALIBRAÇÃO · LOGIT × GAM',s:5,n:5,hot:[5]})}
    ${D.txt(664,328,'util.',{c:'tm',a:'start',s:5,n:5,size:10.5})}${D.txt(752,328,'obs.',{c:'tm',a:'end',s:5,n:5,size:10.5})}${D.txt(812,328,'logit',{c:'tm',a:'end',s:5,n:5,size:10.5})}${D.txt(870,328,'GAM',{c:'tm',a:'end',s:5,n:5,size:10.5})}
    ${[0,1,2,3,4].map(g => D.txt(664,350+g*22,(g*20)+'–'+((g+1)*20)+'%',{c:'tmb',a:'start',s:5,n:5,size:10.5}) + D.txt(752,350+g*22,pc(GO[g],2),{c:'tm',a:'end',s:5,n:5,size:10.5}) + D.txt(812,350+g*22,pc(GL[g],2),{c:'tm',a:'end',s:5,n:5,size:10.5}) + D.txt(870,350+g*22,pc(GG[g],2),{c:'tmb',a:'end',s:5,n:5,size:10.5})
      + hbar(878,341+g*22,GO[g]*500,5,{s:5,n:5,hot:[],op:.4}) + hbar(878,347+g*22,GL[g]*500,5,{s:5,n:5,hot:[],op:.9})).join('')}
    ${D.txt(795,468,'topo: obs. '+pc(GO[4],2)+' · logit '+pc(GL[4],2)+' · GAM '+pc(GG[4],2),{c:'t1',s:5,n:5,hot:[5],size:10.5})}
    ${D.txt(795,488,'subprovisão do logit no topo (EAD R$ 120 mi)',{c:'t2',s:5,n:5,size:10.5})}
    ${D.txt(795,508,'R$ 120 mi × 45% × '+f(100*(GO[4]-GL[4]),2)+' p.p. = R$ '+f(GAPMI,2)+' mi',{c:'t1',s:5,n:5,hot:[5],size:11})}
    ${D.txt(795,528,'barras: observado (claro) × logit (escuro)',{c:'t2',s:5,n:5,size:10})}
    ${D.txt(795,543,'o logit erra o meio para mais e o topo para menos',{c:'t2',s:5,n:5,size:10})}
    `;
  },
  onStep:(k,svg) => { svg.querySelectorAll('.ed .pt:not([cx])').forEach(c => { const p = c.parentNode.querySelector('path.ln'); if (!p) return; const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); }); },
  steps:[
    {t:'Curva em J', d:'$\\mathrm{logit}(p)=\\beta_0+\\beta_1u$', cap:`A PD cresce devagar até 60% de utilização e dispara depois: de ${pc(PH[0])} na faixa de 0–5% a ${pc(PH[19])} na de 95–100%. O logit linear não acompanha o J e fica com deviance ${f(LIN.D,1)} em 18 graus de liberdade.`,
      ex:'D_{linear}='+tx(LIN.D,2)+'\\ \\ (18\\ g.l.)'},
    {t:'Base B-spline', d:'$f(u)=\\sum_k\\gamma_kB_k(u)$', cap:`O GAM troca a reta por uma curva montada com 8 funções B-spline cúbicas, com nós em 0,2, 0,4, 0,6 e 0,8. Cada coeficiente γ controla só um trecho, e o logit é a soma das bases ponderadas.`,
      ex:'S(0{,}8)=\\sum_{k=1}^{8}\\gamma_kB_k(0{,}8)='+tx(GM.S[IC],3)},
    {t:'Penalidade λ', d:'$-\\ell+\\lambda\\lVert D^2\\gamma\\rVert^2$', cap:`A penalidade de segunda diferença segura a ondulação: com λ = 0,001 a curva usa ${f(WG.edf,1)} graus efetivos e se agarra ao ruído; com λ muito grande vira a reta (edf 2). O AIC escolhe λ = 10, com edf ${f(GM.edf,2)}.`,
      ex:'AIC='+tx(GM.D,2)+'+2\\cdot'+tx(GM.edf,2)+'='+tx(GM.aic,2)},
    {t:'Banda de incerteza', d:'$\\mathrm{Var}\\,f=b^{\\top}Vb$', cap:`A matriz V = (BᵀWB + λP)⁻¹ dá o erro-padrão de cada ponto da curva: ${f(GM.SE[100],3)} no meio e ${f(GM.SE[0],3)} em 0%, onde há poucos dados. A 80% a PD é ${pc(PU,2)}, com banda de ±2 ep de ${f(100*PLO,2)}% a ${f(100*PHI,2)}%.`,
      ex:'\\sigma(S\\pm2\\,\\mathrm{ep})=['+tx(100*PLO,2)+';\\ '+tx(100*PHI,2)+']\\%'},
    {t:'Efeitos parciais', d:'$\\eta=\\beta_0+\\sum_jf_j(x_j)$', cap:`Com três variáveis, o logit soma uma curva por variável: utilização (${sgn(FU,3)}), renda (${sgn(FR,3)}) e dias de atraso (${sgn(FA,3)}). O cliente, com 80%, R$ 4,5 mil e 20 dias, tem η = ${f(ETA,3)} e PD de ${pc(PDC)}.`,
      ex:tx(B0)+'+'+tx(FU,3)+'+'+tx(FR,3)+'+'+tx(FA,3)+'='+tx(ETA,3)},
    {t:'Calibração e ECL', d:'$ECL=\\Delta PD\\cdot LGD\\cdot EAD$', cap:`No grupo acima de 80% de utilização, a taxa observada é ${pc(GO[4],2)}: o logit dá ${pc(GL[4],2)} e o GAM, ${pc(GG[4],2)}. Com EAD de R$ 120 milhões e LGD de 45%, a subprovisão do logit é R$ ${f(GAPMI,2)} milhão de ECL.`,
      ex:'('+tx(100*GO[4],2)+'-'+tx(100*GL[4],2)+')\\%\\cdot0{,}45\\cdot120='+tx(GAPMI,2), ms:5400}
  ],
  fm:[
    {n:0, tex:'\\mathrm{logit}(p)=\\beta_0+\\beta_1u\\quad\\text{(reta)}\\ \\ \\longrightarrow\\ \\ \\beta_0+f(u)', lbl:'o logit impõe uma reta; o GAM libera a forma'},
    {n:1, tex:'f(u)=\\sum_{k=1}^{8}\\gamma_k\\,B_k(u)', lbl:'base B-spline cúbica: 8 funções locais'},
    {n:2, tex:'\\hat\\gamma=\\big(B^{\\top}WB+\\lambda D^{\\top}D\\big)^{-1}B^{\\top}Wz', lbl:'P-IRLS: mínimos quadrados penalizados e reponderados'},
    {n:2, tex:'\\mathrm{edf}=\\mathrm{tr}\\big[(B^{\\top}WB+\\lambda P)^{-1}B^{\\top}WB\\big]', lbl:'graus de liberdade efetivos (de 2 a 8)'},
    {n:3, tex:'\\mathrm{Var}\\,\\hat f(u)=b(u)^{\\top}V\\,b(u),\\quad \\hat f\\pm2\\sqrt{\\mathrm{Var}}', lbl:'banda de incerteza na escala do logit'},
    {n:4, tex:'\\mathrm{logit}(p)=\\beta_0+f_1(x_1)+f_2(x_2)+f_3(x_3)', lbl:'modelo aditivo: um efeito parcial por variável'},
    {n:5, tex:'\\Delta ECL=(PD_{obs}-PD_{logit})\\cdot LGD\\cdot EAD', lbl:'custo de errar a forma da curva'}
  ],
  charts:[
    {name:'Efeito da utilização', prov:'calc', note:'PD ajustada por utilização com λ = 0,001, λ = 10 e λ → ∞ (logit linear), sobre as 20 faixas do exemplo (pontos). Carteira sintética: contagens esperadas do modelo mais ruído determinístico.',
      fn: api => { const xs = XG.filter((_,i) => i%4===0), pk = i => i*4;
        return DL.C.lines({xmin:0, xmax:1, ymin:0, ymax:14, xl:'utilização do limite', yl:'PD 12 meses (%)', xt:[0,.2,.4,.6,.8,1], yt:[0,4,8,12], xf:v => api.nf(v*100,0)+'%', yf:v => String(v), tf:v => api.nf(v,2)+'%',
          series:[{name:'GAM λ = 10', pts:xs.map((x,i) => [x, 100*sg(GM.S[pk(i)])]), col:DL.SER[0], w:2.8},{name:'ondulado λ = 0,001', pts:xs.map((x,i) => [x, 100*sg(WG.S[pk(i)])]), col:DL.SER[2], w:1.6},{name:'logit linear', pts:xs.map((x,i) => [x, 100*sg(LIN.S[pk(i)])]), col:DL.SER[4], dash:[5,4], w:2.2}],
          points:UB.map((u,j) => ({x:u, y:100*PH[j], col:DL.SER[5], r:3, label:'', dx:0, dy:0})), dur:2400})(api); }},
    {name:'AIC × penalidade λ', prov:'calc', note:'AIC = D + 2·edf para oito valores de λ no mesmo ajuste. O mínimo é em λ = 10 (AIC 17,77); λ muito pequeno sobreajusta e λ muito grande vira a reta (AIC 55,29).',
      fn: api => DL.C.bars({cats:['0,001','0,1','1','10','100','1.000','10.000','∞ (reta)'], series:[{name:'AIC', vals:FITS.map(x => x.aic)}], horiz:false, dec:1, catHead:'λ', axf:v => String(v), hl:[BEST], max:60})(api)}
  ],
  cards:{
    oque:'Generaliza o logit trocando a reta de cada variável por uma curva suave (spline penalizada), mantendo o modelo aditivo e lido variável por variável.',
    intuicao:'Em vez de impor uma reta, deixe cada variável desenhar a própria curva, com uma penalidade que impede ondulações inventadas. O efeito parcial é o gráfico.',
    quando:'PD com renda, utilização, atraso e macrovariáveis não lineares, quando se quer ganhar acurácia sem abrir mão da explicabilidade do modelo regulatório.',
    limite:'Aditivo: interações pedem termos extras; as pontas da curva têm pouca precisão. Exige escolher λ (AIC, GCV, REML) e checar monotonicidade com a política de crédito.',
    custo:'Um P-IRLS com poucas dezenas de coeficientes: O(n·k²) por iteração, em geral 5 a 20 iterações. Escoragem por consulta à curva.'
  },
  refs:[
    {k:'paper', t:'Hastie, T.; Tibshirani, R. (1986). Generalized additive models. Statistical Science, 1(3), 297–310.', u:'https://doi.org/10.1214/ss/1177013604'},
    {k:'paper', t:'Eilers, P. H. C.; Marx, B. D. (1996). Flexible smoothing with B-splines and penalties. Statistical Science, 11(2), 89–121.', u:'https://doi.org/10.1214/ss/1038425655'},
    {k:'read', t:'Wood, S. N. (2017). Generalized Additive Models: An Introduction with R, 2. ed. Chapman & Hall/CRC.', u:'https://doi.org/10.1201/9781315370279'}
  ],
  books:[]
});
})();
