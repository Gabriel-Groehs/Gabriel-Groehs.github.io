/* Métodos Numéricos e Otimização (guia, cap. 10) — método central: Newton–Raphson como IRLS na regressão logística de PD.
   Amostra ILUSTRATIVA de 20 contratos: DTI (comprometimento de renda, %) e default (8 defaults), z = (DTI − 40)/10.
   Newton parte de β = 0; cada passo resolve H·Δβ = g, com g = Xᵀ(y−p) e H = XᵀWX, e equivale a uma regressão
   ponderada da resposta de trabalho (IRLS). Descida de gradiente com passo 1/λmax(H₀) como comparação.
   Tudo sai das contas abaixo (conferido em Python: ℓ̂ = −6,7610, β̂ = (−0,7169; 1,8250)). */
(function(){
const DTI = [12,15,18,22,25,28,30,33,35,38,40,42,45,48,50,52,55,58,60,65];
const Y = [0,0,0,0,0,0,0,0,1,0,0,1,0,1,0,1,1,1,1,1];
const Z = DTI.map(d => (d-40)/10), N = Y.length;
const sig = t => 1/(1+Math.exp(-t));
const ll = b => Z.reduce((s,z,i) => { const t = b[0]+b[1]*z; return s + Y[i]*t - Math.log(1+Math.exp(t)); }, 0);
function stepAt(b){
  const p = Z.map(z => sig(b[0]+b[1]*z)), w = p.map(q => q*(1-q));
  const g = [0,0]; let h00 = 0, h01 = 0, h11 = 0;
  Z.forEach((z,i) => { g[0] += Y[i]-p[i]; g[1] += z*(Y[i]-p[i]); h00 += w[i]; h01 += w[i]*z; h11 += w[i]*z*z; });
  const det = h00*h11-h01*h01, inv = [[h11/det,-h01/det],[-h01/det,h00/det]];
  const d = [inv[0][0]*g[0]+inv[0][1]*g[1], inv[1][0]*g[0]+inv[1][1]*g[1]];
  return {b, p, w, g, H:[[h00,h01],[h01,h11]], inv, d, ll:ll(b), gn:Math.hypot(g[0],g[1])};
}
const IT = []; { let b = [0,0]; for (let k=0;k<8;k++){ const s = stepAt(b); IT.push(s); b = [b[0]+s.d[0], b[1]+s.d[1]]; } }
const BH = IT[7].b, SEH = [Math.sqrt(IT[7].inv[0][0]), Math.sqrt(IT[7].inv[1][1])], OR = Math.exp(BH[1]);
const ORLO = Math.exp(BH[1]-1.96*SEH[1]), ORHI = Math.exp(BH[1]+1.96*SEH[1]);
const pd = (d, b=BH) => sig(b[0]+b[1]*(d-40)/10);
const LM = (() => { const H = IT[0].H, tr = H[0][0]+H[1][1], dt = H[0][0]*H[1][1]-H[0][1]*H[0][1]; return tr/2 + Math.sqrt(tr*tr/4-dt); })();
const GD = []; { let b = [0,0]; for (let k=0;k<12;k++){ const s = stepAt(b); GD.push(s.gn); b = [b[0]+s.g[0]/LM, b[1]+s.g[1]/LM]; } }
/* IRLS em β¹: resposta de trabalho e pesos (e β² por mínimos quadrados ponderados) */
const S1 = IT[1], ETA1 = Z.map(z => S1.b[0]+S1.b[1]*z), ZW = ETA1.map((e,i) => e + (Y[i]-S1.p[i])/S1.w[i]);
const WLS = (() => { let a00=0,a01=0,a11=0,c0=0,c1=0; Z.forEach((z,i) => { const w = S1.w[i]; a00 += w; a01 += w*z; a11 += w*z*z; c0 += w*ZW[i]; c1 += w*z*ZW[i]; }); const dt = a00*a11-a01*a01; return [(a11*c0-a01*c1)/dt, (-a01*c0+a00*c1)/dt]; })();
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const sci = v => { const e = Math.floor(Math.log10(v)), m = v/Math.pow(10,e); return f(m,1) + '×10' + String(e).replace('-','⁻').replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]); };
const sciT = v => { const e = Math.floor(Math.log10(v)), m = v/Math.pow(10,e); return tx(m,1) + '\\times10^{' + e + '}'; };
const gnf = v => v >= .01 ? f(v, v >= 1 ? 2 : 3) : sci(v);
const lg = v => Math.log10(Math.max(v, 1e-17));
const ROWS = [1,5,8,12,15,19];

DL.model({
  id:'numopt', name:'Métodos Numéricos', full:'Newton–Raphson como IRLS na regressão logística de PD', year:1972,
  authors:'John A. Nelder & Robert W. M. Wedderburn', venue:'Journal of the Royal Statistical Society, Series A',
  fam:'m2', tipo:'rep', apps:['tab'],
  summary:'A PD logística não tem fórmula fechada, mas a log-verossimilhança é côncava: o passo de Newton é uma regressão ponderada (IRLS) e chega ao máximo em 6 iterações, com erro elevado ao quadrado a cada passo.',
  diaTitle:'dados, gradiente e Hessiana, passo de Newton, IRLS, estimativa e convergência',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const E2 = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`,{s:n,n,col:col||'#7d8b9b',w:1.3});
    const path = (pts, X, Y2) => 'M' + pts.map(p => X(p[0]).toFixed(1)+' '+Y2(p[1]).toFixed(1)).join(' L');
    const numGrid = (x, y, vals, cell, n, fmt, o={}) => {
      const rows = vals.length, cols = vals[0].length, mx = Math.max(...vals.flat().map(Math.abs));
      let t = D.grid(Object.assign({x,y,rows,cols,cell,gap:3,s:n,n,badge:false,vals:(i,j) => .12+.5*Math.abs(vals[i][j])/mx}, o.g||{}));
      vals.forEach((r,i) => r.forEach((v,j) => { t += D.txt(x+j*(cell+3)+cell/2, y+i*(cell+3)+cell/2+5, fmt(v), {c:'tmb',s:n,n,size:o.size||12.5}); }));
      return t;
    };
    /* P0: dispersão */
    const X0 = d => 52 + (d-10)*236/60, Y0 = p => 196 - 120*p;
    const sg = b => 'M' + Array.from({length:61}, (_,i) => { const d = 10+i; return X0(d).toFixed(1)+' '+Y0(pd(d,b)).toFixed(1); }).join(' L');
    /* P5: convergência */
    const X5 = k => 694 + k*30, Y5 = v => 338 + (2-v)*124/18;
    const nw = IT.map((s,k) => [k, lg(s.gn)]), gd = GD.slice(0,8).map((v,k) => [k, lg(v)]);
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'20 CONTRATOS · DTI × DEFAULT',s:0,n:0,hot:[0]})}
    ${hline(52,290,Y0(0),0)}${D.curve(`M52 ${Y0(1)} L52 ${Y0(0)}`,{s:0,n:0,col:'#7d8b9b',w:1.3})}
    ${[0,.5,1].map(p => D.txt(46,Y0(p)+4,Math.round(100*p)+'%',{c:'tm',a:'end',s:0,n:0,size:10})).join('')}
    ${[20,40,60].map(d => D.txt(X0(d),Y0(0)+14,String(d),{c:'tm',s:0,n:0,size:10})).join('')}
    ${D.curve(`M52 ${Y0(.5)} L290 ${Y0(.5)}`,{s:0,n:0,c:'dash',w:1.3})}
    ${D.curve(sg(BH),{s:0,n:0,w:2.8})}
    <g class="bx" ${D.dat({s:0,n:0})}>${DTI.map((d,i) => `<circle cx="${X0(d).toFixed(1)}" cy="${Y0(Y[i]).toFixed(1)}" r="3.6" ${Y[i] ? '' : 'fill-opacity=".35"'}/>`).join('')}</g>
    ${D.txt(X0(62),Y0(0)+28,'DTI (%)',{c:'tm',a:'end',s:0,n:0,size:10})}
    ${D.txt(166,236,'ℓ(β) = Σ [ yᵢ·xᵢᵀβ − ln(1 + e^(xᵢᵀβ)) ]',{c:'tmb',s:0,n:0,hot:[0],size:11.5})}
    ${D.txt(166,253,'8 defaults em 20 · z = (DTI − 40) / 10',{c:'t2',s:0,n:0,size:11})}
    ${D.txt(166,269,'ℓ(0) = 20·ln ½ = '+f(IT[0].ll)+' · côncava: máximo único',{c:'t2',s:0,n:0,hot:[0],size:11})}

    ${E2([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'GRADIENTE E HESSIANA EM β = 0',s:1,n:1,hot:[1]})}
    ${D.txt(480,56,'y − p, com p = 0,5 (20 contratos)',{c:'t2',s:1,n:1,size:11})}
    ${D.grid({x:352,y:64,rows:1,cols:20,cell:10.4,gap:1.5,s:1,n:1,badge:false,vals:(i,j) => .5,colf:(v,i,j) => Y[j] ? 'var(--bc)' : '#7d8b9b',opf:() => .8})}
    ${D.txt(392,114,'∇ℓ = Xᵀ(y − p)',{c:'tmb',s:1,n:1,hot:[1],size:11})}${D.txt(534,114,'−H = −XᵀWX',{c:'tmb',s:1,n:1,hot:[1],size:11})}
    ${numGrid(364,124,[[IT[0].g[0]],[IT[0].g[1]]],50,1,v => f(v),{size:13})}
    ${numGrid(480,124,[[-IT[0].H[0][0],-IT[0].H[0][1]],[-IT[0].H[1][0],-IT[0].H[1][1]]],52,1,v => f(v),{size:13})}
    ${D.txt(480,252,'‖∇ℓ‖ = '+f(IT[0].gn)+' · W = diag(0,25) · H definida positiva',{c:'t2',s:1,n:1,hot:[1],size:10.5})}
    ${D.txt(480,268,'gᵢ = Σ zᵢ·(yᵢ − pᵢ): g₂ = '+f(IT[0].g[1]),{c:'t2',s:1,n:1,size:10.5})}

    ${E2([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'PASSO DE NEWTON · H Δβ = g',s:2,n:2,hot:[2]})}
    ${D.txt(715,70,'H⁻¹',{c:'tmb',s:2,n:2,size:12})}${D.txt(809,70,'g',{c:'tmb',s:2,n:2,size:12})}${D.txt(883,70,'Δβ = β¹',{c:'tmb',s:2,n:2,size:12,hot:[2]})}
    ${numGrid(668,80,IT[0].inv,46,2,v => f(v),{size:12})}
    ${D.op({x:772,y:126,r:9,t:'×',s:2,n:2})}
    ${numGrid(786,80,[[IT[0].g[0]],[IT[0].g[1]]],46,2,v => f(v),{size:12})}
    ${D.op({x:846,y:126,r:9,t:'=',s:2,n:2})}
    ${numGrid(860,80,[[IT[0].d[0]],[IT[0].d[1]]],46,2,v => f(v),{size:12.5,g:{}})}
    ${D.txt(795,206,'β¹ = β⁰ + Δβ = ('+f(IT[1].b[0])+' ; '+f(IT[1].b[1])+')',{c:'tmb',s:2,n:2,hot:[2],size:11.5})}
    ${D.txt(795,224,'ℓ: '+f(IT[0].ll)+' → '+f(IT[1].ll)+' em 1 passo',{c:'t2',s:2,n:2,hot:[2],size:11})}
    ${D.txt(795,242,'‖∇ℓ‖: '+f(IT[0].gn)+' → '+f(IT[1].gn),{c:'t2',s:2,n:2,size:11})}
    ${D.txt(795,260,'curva da PD gira de 0,5 para o ajuste',{c:'t2',s:2,n:2,size:11})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'IRLS · REGRESSÃO PONDERADA EM β¹',s:3,n:3,hot:[3]})}
    ${[['DTI',46],['y',84],['p',128],['w',182],['z',250]].map(([t,x]) => D.txt(x,332,t,{c:'tmb',s:3,n:3,size:11.5})).join('')}
    ${ROWS.map((i,r) => { const y = 352+r*18; return D.txt(46,y,String(DTI[i]),{c:'t2',s:3,n:3,size:11}) + D.txt(84,y,String(Y[i]),{c:'t2',s:3,n:3,size:11}) + D.txt(128,y,f(S1.p[i]),{c:'t2',s:3,n:3,size:11}) + D.txt(182,y,f(S1.w[i]),{c:'tmb',s:3,n:3,size:11,hot:i===5?[3]:[]}) + D.txt(250,y,f(ZW[i]),{c:'t2',s:3,n:3,size:11}); }).join('')}
    ${hline(34,298,450,3)}
    ${D.bars({x:44,y:458,w:242,h:36,vals:S1.w,max:.25,gap:2,s:3,n:3})}
    ${D.txt(165,512,'w = p(1−p): pesos baixos nas pontas · 20 obs.',{c:'t2',s:3,n:3,size:11})}
    ${D.txt(165,528,'z = Xβ + (y − p)/w · β² = (XᵀWX)⁻¹XᵀW z',{c:'tmb',s:3,n:3,hot:[3],size:11})}
    ${D.txt(165,544,'β² = ('+f(WLS[0])+' ; '+f(WLS[1])+') = passo de Newton',{c:'t2',s:3,n:3,hot:[3],size:11})}

    ${E2([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'ITERAÇÕES E ESTIMATIVA FINAL',s:4,n:4,hot:[4]})}
    ${[['k',356],['β₀',404],['β₁',460],['ℓ',523],['‖∇ℓ‖',588]].map(([t,x]) => D.txt(x,332,t,{c:'tmb',s:4,n:4,size:11.5})).join('')}
    ${IT.slice(0,7).map((s,k) => { const y = 350+k*16; return D.txt(356,y,String(k),{c:'t2',s:4,n:4,size:10.5}) + D.txt(404,y,f(s.b[0],4),{c:'t2',s:4,n:4,size:10.5}) + D.txt(460,y,f(s.b[1],4),{c:'t2',s:4,n:4,size:10.5}) + D.txt(523,y,f(s.ll,3),{c:'t2',s:4,n:4,size:10.5}) + D.txt(588,y,gnf(s.gn),{c:k>=4?'tmb':'t2',s:4,n:4,size:10.5,hot:k===6?[4]:[]}); }).join('')}
    ${hline(346,614,462,4)}
    ${D.txt(480,482,'OR = e^β₁ = '+f(OR)+' por +10 p.p. de DTI',{c:'tmb',s:4,n:4,hot:[4],size:11})}
    ${D.txt(480,500,'EP(β₁) = '+f(SEH[1])+' · IC 95% da OR: '+f(ORLO,1)+' a '+f(ORHI,1),{c:'t2',s:4,n:4,hot:[4],size:11})}
    ${D.txt(480,518,'PD(DTI 20%) = '+f(100*pd(20),1)+'% · PD(50%) = '+f(100*pd(50),1)+'%',{c:'tmb',s:4,n:4,hot:[4],size:11})}
    ${D.txt(480,536,'β̂ = ('+f(BH[0],3)+' ; '+f(BH[1],3)+') · ℓ̂ = '+f(IT[7].ll,3),{c:'t2',s:4,n:4,size:11})}

    ${E2([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'NEWTON × GRADIENTE · log₁₀‖∇ℓ‖',s:5,n:5,hot:[5]})}
    ${hline(X5(0)-6,X5(7)+8,Y5(-16),5)}${D.curve(`M${X5(0)-6} ${Y5(2)} L${X5(0)-6} ${Y5(-16)}`,{s:5,n:5,col:'#7d8b9b',w:1.3})}
    ${[0,-5,-10,-15].map(v => D.txt(X5(0)-12,Y5(v)+4,v===0?'0':String(v).replace('-','−'),{c:'tm',a:'end',s:5,n:5,size:10})).join('')}
    ${[0,1,2,3,4,5,6,7].map(k => D.txt(X5(k),Y5(-16)+14,String(k),{c:'tm',s:5,n:5,size:10})).join('')}
    ${D.txt(X5(7)+8,Y5(-16)+14,'k',{c:'tm',a:'start',s:5,n:5,size:10})}
    ${D.curve(path(gd,X5,Y5),{s:5,n:5,col:'#7d8b9b',w:2,c:'dash'})}
    ${D.curve(path(nw,X5,Y5),{s:5,n:5,w:2.8})}
    <g class="bx" ${D.dat({s:5,n:5})}>${nw.map(([k,v]) => `<circle cx="${X5(k)}" cy="${Y5(v).toFixed(1)}" r="3.6"/>`).join('')}</g>
    ${D.txt(X5(7)-6,Y5(nw[7][1])-9,'Newton',{c:'tmb',a:'end',s:5,n:5,hot:[5],size:11})}
    ${D.txt(X5(4)+12,Y5(gd[4][1])-8,'gradiente',{c:'tm',a:'start',s:5,n:5,size:10.5})}
    ${D.txt(795,502,'Newton: ‖∇ℓ‖ '+f(IT[3].gn,3)+' → '+sci(IT[4].gn)+' → '+sci(IT[5].gn),{c:'tmb',s:5,n:5,hot:[5],size:11})}
    ${D.txt(795,520,'o erro é elevado ao quadrado a cada passo',{c:'t2',s:5,n:5,hot:[5],size:11})}
    ${D.txt(795,538,'gradiente (passo 1/λmax): '+f(GD[11])+' em 11 passos',{c:'t2',s:5,n:5,size:11})}
    `;
  },
  steps:[
    {t:'Verossimilhança', d:'$\\ell(\\beta)$ de Bernoulli', cap:'Vinte contratos, com DTI (comprometimento de renda) centrado em 40% e escalado por 10 pontos, e 8 defaults. A log-verossimilhança logit parte de ℓ(0) = 20·ln ½ = −13,86 e é côncava: o máximo é único.',
      ex:'\\ell(0)=20\\ln\\tfrac12='+tx(IT[0].ll)},
    {t:'Gradiente e Hessiana', d:'$g=X^\\top(y-p)$, $H=X^\\top WX$', cap:'Em β = 0 todo p vale 0,5 e W = 0,25·I. O gradiente é (−2,00; 10,95), de norma 11,13, e −H = −XᵀWX = [[−5,00; 0,73], [0,72; −11,69]] é negativa definida.',
      ex:'g_2=\\sum z_i(y_i-0{,}5)='+tx(IT[0].g[1])},
    {t:'Passo de Newton', d:'$\\beta^{(1)}=\\beta^{(0)}+H^{-1}g$', cap:'Resolver H·Δβ = g dá Δβ = (−0,27; 0,92), e então β¹ = (−0,27; 0,92). Um passo leva ℓ de −13,86 a −7,82 e reduz a norma do gradiente de 11,13 para 2,71.',
      ex:'\\Delta\\beta=H^{-1}g=('+tx(IT[0].d[0])+';\\ '+tx(IT[0].d[1])+')'},
    {t:'IRLS', d:'mínimos quadrados ponderados', cap:'O mesmo passo é uma regressão ponderada da resposta z = Xβ + (y−p)/w, com pesos w = p(1−p). Em β¹ as pontas pesam pouco (0,07) e o meio, muito (0,25); a regressão entrega β² = (−0,51; 1,43).',
      ex:'z_{28}=-2{,}62,\\ w_{28}=0{,}16\\ \\Rightarrow\\ \\beta^{(2)}=('+tx(WLS[0])+';\\ '+tx(WLS[1])+')'},
    {t:'Estimativa e PD', d:'OR, EP e PD estimada', cap:'Em 6 iterações, β̂ = (−0,717; 1,825): cada +10 pontos de DTI multiplicam as chances de default por e^1,825 = 6,2 (IC 95% de 1,3 a 29,3). A PD estimada vai de 1,3% em DTI 20% a 75,2% em 50%.',
      ex:'e^{1{,}825}='+tx(OR)+';\\ \\ \\hat p(50\\%)='+tx(100*pd(50),1)+'\\%'},
    {t:'Newton × gradiente', d:'convergência quadrática', cap:'Newton eleva o erro ao quadrado a cada passo: 0,145, 0,0077, 2,5×10⁻⁵. A descida de gradiente com passo 1/λmax ainda tem norma 0,29 após 11 passos; Newton chega a 2×10⁻¹⁶ em 7.',
      ex:'k=11:\\ '+tx(GD[11])+'\\ \\text{(gradiente) contra}\\ '+sciT(IT[7].gn)+'\\ \\text{(Newton, }k=7)', ms:5400}
  ],
  fm:[
    {n:0, tex:'\\ell(\\beta)=\\sum_{i}\\Big[y_i\\,x_i^{\\top}\\beta-\\ln\\big(1+e^{x_i^{\\top}\\beta}\\big)\\Big]', lbl:'log-verossimilhança de Bernoulli com ligação logit'},
    {n:1, tex:'\\nabla\\ell=X^{\\top}(y-p),\\qquad \\nabla^{2}\\ell=-X^{\\top}WX', lbl:'gradiente e Hessiana, com W = diag(pᵢ(1−pᵢ))'},
    {n:2, tex:'\\beta^{(k+1)}=\\beta^{(k)}+(X^{\\top}WX)^{-1}X^{\\top}(y-p)', lbl:'passo de Newton–Raphson'},
    {n:3, tex:'\\beta^{(k+1)}=(X^{\\top}WX)^{-1}X^{\\top}W z,\\quad z=X\\beta^{(k)}+W^{-1}(y-p)', lbl:'o mesmo passo como regressão ponderada (IRLS)'},
    {n:4, tex:'\\widehat{\\operatorname{Var}}(\\hat\\beta)=(X^{\\top}\\hat WX)^{-1},\\qquad \\mathrm{OR}=e^{\\hat\\beta_1}', lbl:'a Hessiana final dá o erro-padrão; razão de chances por unidade'},
    {n:5, tex:'\\|\\beta^{(k+1)}-\\hat\\beta\\|\\le C\\,\\|\\beta^{(k)}-\\hat\\beta\\|^{2}', lbl:'convergência quadrática perto do ótimo'}
  ],
  charts:[
    {name:'Newton × gradiente', prov:'calc', note:'log₁₀ da norma do gradiente da log-verossimilhança por iteração, a partir de β = 0: Newton (passo completo) contra descida de gradiente com passo 1/λmax(H₀). Mesma amostra de 20 contratos.',
      fn: api => DL.C.lines({xmin:0, xmax:7, ymin:-16, ymax:2, xl:'iteração k', yl:'log₁₀ ‖∇ℓ‖', xt:[0,1,2,3,4,5,6,7], yt:[-15,-10,-5,0], xf:v => String(v), tf:v => api.nf(v,2), dur:2400,
        series:[{name:'gradiente', pts:GD.slice(0,8).map((v,k) => [k, lg(v)]), col:DL.SER[1], dash:[5,4]},{name:'Newton (IRLS)', pts:IT.map((s,k) => [k, lg(s.gn)]), col:DL.SER[0], w:2.8}]})(api)},
    {name:'PD por iteração', prov:'calc', note:'Curva logística de PD em função do DTI em β⁰ (0,5), β¹, β² e no ajuste final. A curva gira e se estabiliza em 5 a 6 passos.',
      fn: api => DL.C.lines({xmin:10, xmax:70, ymin:0, ymax:100, xl:'DTI (%)', yl:'PD (%)', xt:[10,20,30,40,50,60,70], yt:[0,25,50,75,100], xf:v => String(v), tf:v => api.nf(v,1)+'%', dur:2400,
        series:[[0,'β⁰ = 0',DL.SER[1],[5,4]],[1,'β¹',DL.SER[2],null],[2,'β²',DL.SER[5],null],[7,'ajuste final',DL.SER[0],null]].map(([k,nm,col,dash]) => ({name:nm, pts:Array.from({length:61}, (_,i) => [10+i, 100*pd(10+i, IT[k].b)]), col, dash:dash||undefined, w:k===7?2.8:2}))})(api)}
  ],
  cards:{
    oque:'Newton–Raphson para a log-verossimilhança logística, reescrito como mínimos quadrados ponderados iterados (IRLS): cada passo resolve uma regressão com pesos p(1−p).',
    intuicao:'Perto do ótimo, a curvatura da log-verossimilhança dá o tamanho certo do passo: o erro vira o quadrado do anterior e poucas iterações bastam.',
    quando:'PD logística, GLMs em geral, escore de crédito. Os mesmos passos dão o erro-padrão: a Hessiana final é a informação de Fisher observada.',
    limite:'Separação perfeita faz β̂ divergir e a Hessiana ficar singular; longe do ótimo o passo completo pode piorar ℓ, e a busca linear ou regularização corrige.',
    custo:'O(np² + p³) por iteração, com 5 a 8 iterações. Gradiente: O(np) por passo, mas centenas de passos em problemas mal condicionados.'
  },
  refs:[
    {k:'paper', t:'Nelder, J. A.; Wedderburn, R. W. M. (1972). Generalized linear models. Journal of the Royal Statistical Society, Series A, 135(3), 370–384.', u:'https://doi.org/10.2307/2344614'},
    {k:'read', t:'Nocedal, J.; Wright, S. J. (2006). Numerical Optimization. 2. ed. Springer.'},
    {k:'read', t:'McCullagh, P.; Nelder, J. A. (1989). Generalized Linear Models. 2. ed. Chapman & Hall.'}
  ],
  books:[]
});
})();
