/* Fractional Logit LGD — Papke & Wooldridge (1996), Journal of Applied Econometrics 11(6).
   Diagrama: LGD realizada em forma de U (massas em 0 e 1), índice linear x'β, ligação logística com
   tangente (efeito marginal), perda de quase-verossimilhança de Bernoulli mínima em μ = y, escore e IRLS,
   variância sanduíche Â⁻¹B̂Â⁻¹ e uso na perda esperada (IFRS 9 / Res. CMN 4.966).
   Gráfico: 900 contratos simulados; QMLE (Newton) e MQO ajustados no navegador. */
(function(){
const L = u => 1/(1+Math.exp(-u));
function rgamma(a, r, g){
  if (a < 1) return rgamma(a+1, r, g)*Math.pow(r(), 1/a);
  const d = a-1/3, c = 1/Math.sqrt(9*d);
  for (;;){ const x = g(r), v = Math.pow(1+c*x, 3); if (v <= 0) continue; const u = r(); if (Math.log(u+1e-300) < .5*x*x + d - d*v + d*Math.log(v)) return d*v; }
}
const rbeta = (a, b, r, g) => { const x = rgamma(a, r, g), y = rgamma(b, r, g); return x/(x+y); };
/* partículas das setas nascem no início da seta (sem cx/cy ficariam em 0,0 e a câmera abriria demais) */
const PT = (s, p) => s.replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${p[0][0]}" cy="${p[0][1]}"/>`);

/* curva logística do painel B e perda de Bernoulli do painel C */
const bx = e => 792 + (e+4)/8*134, by = m => 204 - m*120;
const S_PATH = 'M' + Array.from({length:41}, (_,i) => { const e = -4+i*.2; return `${bx(e).toFixed(1)} ${by(L(e)).toFixed(1)}`; }).join(' L');
const qx = m => 716 + m*210, qy = v => 484 - v*55;
const ql = m => -(.41*Math.log(m) + .59*Math.log(1-m));
const Q_PATH = 'M' + Array.from({length:49}, (_,i) => { const m = .02+i*.02; return `${qx(m).toFixed(1)} ${qy(ql(m)).toFixed(1)}`; }).join(' L');
const HIST = [.07,.06,.05,.045,.04,.04,.045,.05,.06,.05];
const gA = (i,j) => i===j ? .88 : .3/(1+Math.abs(i-j)), gB = (i,j) => i===j ? .62+.08*i : .18+.1*((i+j)%2), gV = (i,j) => i===j ? .95-.1*i : .12/(1+Math.abs(i-j));

DL.model({
  id:'fractional_logit_lgd', name:'Fractional Logit LGD', full:'Logit fracionário por quase-verossimilhança (QMLE)', year:1996,
  authors:'Leslie E. Papke & Jeffrey M. Wooldridge', venue:'Journal of Applied Econometrics 11(6)',
  fam:'cred', tipo:'sup', apps:['tab'],
  summary:'A LGD tem massa em 0 (cura) e em 1 (perda total), e a Beta não aceita esses extremos. O logit fracionário modela só a média, E(y|x) = Λ(xβ), por quase-verossimilhança de Bernoulli com erros robustos.',
  diaTitle:'média logística para LGD em [0,1] estimada por QMLE',
  vb:'0 0 960 560',
  legend:['box','op','edge'],
  diagram: D => {
    const E = (pts, o) => PT(D.edge(pts, o), pts);
    const xt = ['1','0,90','1','8,0'], bt = ['−1,20','1,60','−0,90','0,12'], lab = ['const','LTV','G','U (%)'];
    return `
    <!-- A · LGD realizada -->
    ${D.plate({x:14,y:30,w:452,h:236,label:'LGD REALIZADA · FORMA DE U',s:0,n:0,hot:[0]})}
    ${D.bars({x:40,y:74,w:24,h:140,vals:[.31],max:.31,s:0,n:0})}
    ${D.bars({x:80,y:74,w:300,h:140,vals:HIST,max:.31,gap:4,s:0,n:0})}
    ${D.bars({x:396,y:74,w:24,h:140,vals:[.18],max:.31,s:0,n:0})}
    ${E([[30,215],[430,215]],{s:0,n:0,noarrow:true,flow:false,hot:[]})}
    ${D.txt(52,231,'0',{c:'tm',s:0,n:0})}${D.txt(230,231,'0,5',{c:'tm',s:0,n:0})}${D.txt(408,231,'1',{c:'tm',s:0,n:0})}
    ${D.txt(230,252,'LGD realizada y = 1 − recuperação descontada',{c:'t2',s:0,n:0})}
    ${D.txt(72,84,'31% em 0: cura',{c:'tmb',a:'start',s:0,n:0,hot:[0]})}
    ${D.txt(388,124,'18% em 1: perda total',{c:'tmb',a:'end',s:0,n:0,hot:[0]})}
    ${D.txt(300,174,'51% no interior',{c:'t2',s:0,n:0})}
    ${E([[209,104],[209,213]],{s:0,n:0,dash:true,noarrow:true,flow:false})}
    ${D.txt(214,104,'média 0,43',{c:'tm',a:'start',s:0,n:0,hot:[0]})}
    ${E([[440,148],[508,148]],{s:1,n:1,label:'contrato i',lx:474,ly:141})}
    <!-- B · índice linear e ligação -->
    ${D.plate({x:494,y:30,w:452,h:236,label:'ÍNDICE LINEAR · LIGAÇÃO LOGIT',s:1,n:1,hot:[1,2]})}
    ${D.txt(579,72,'xᵢ',{c:'tmb',s:1,n:1,hot:[1]})}${D.txt(661,72,'β',{c:'tmb',s:1,n:1,hot:[1]})}
    ${D.tokens({x:556,y:80,words:xt,w:46,h:26,gap:8,dir:'v',s:1,n:1})}
    ${D.tokens({x:632,y:80,words:bt,w:58,h:26,gap:8,dir:'v',s:1,n:1})}
    ${lab.map((t,i)=>D.txt(549,97+34*i,t,{c:'tm',a:'end',s:1,n:1})).join('')}
    ${D.op({x:617,y:141,r:10,t:'⊙',s:1,n:1,fs:13})}
    ${[0,1,2,3].map(i=>E([[690,93+34*i],[719,141]],{curve:true,s:1,n:1,flow:false})).join('')}
    ${D.op({x:734,y:141,r:15,t:'Σ',s:1,n:1})}
    ${D.txt(622,238,'η = xᵢᵀβ = 0,30',{c:'tmb',s:1,n:1,hot:[1]})}
    ${E([[749,141],[782,141]],{s:2,n:2,label:'η',lx:765,ly:134})}
    ${D.txt(857,58,'μ = Λ(η) ∈ (0, 1)',{c:'tmb',s:2,n:2,hot:[2]})}
    ${D.box({x:782,y:66,w:150,h:150,t:'',s:2,n:2})}
    ${E([[792,84],[926,84]],{s:2,n:2,dash:true,noarrow:true,flow:false,hot:[]})}
    ${E([[792,204],[926,204]],{s:2,n:2,dash:true,noarrow:true,flow:false,hot:[]})}
    ${D.curve(S_PATH,{s:2,n:2,hot:[2],w:2.6})}
    ${D.curve('M848 163.1 L880 107.1',{s:2,n:2,hot:[2],c:'dash',w:1.6})}
    <g ${D.dat({s:2,n:2})}><circle cx="864" cy="135.1" r="5" fill="var(--bc)" stroke="#fff" stroke-width="1.6"/></g>
    ${D.txt(874,155,'0,574',{c:'tmb',a:'start',s:2,n:2,hot:[2]})}
    ${D.txt(800,104,'Λ′ = 0,245',{c:'tm',a:'start',s:2,n:2,hot:[2]})}
    ${E([[857,216],[857,328]],{s:3,n:3,label:'μᵢ',lx:865,ly:276,la:'start'})}
    <!-- C · perda de Bernoulli, escore e IRLS -->
    ${D.plate({x:494,y:300,w:452,h:246,label:'PERDA BERNOULLI · ESCORE · IRLS',s:3,n:3,hot:[3,4]})}
    ${E([[712,486],[930,486]],{s:3,n:3,noarrow:true,flow:false,hot:[]})}
    ${D.curve(Q_PATH,{s:3,n:3,hot:[3,4],w:2.6})}
    ${E([[802,452],[802,484]],{s:3,n:3,dash:true,noarrow:true,flow:false})}
    <g ${D.dat({s:3,n:3})}><circle cx="802.1" cy="446.8" r="5" fill="var(--bc)" stroke="#fff" stroke-width="1.6"/></g>
    ${D.txt(716,502,'0',{c:'tm',s:3,n:3})}${D.txt(802,502,'0,41',{c:'tm',s:3,n:3})}${D.txt(926,502,'1',{c:'tm',s:3,n:3})}${D.txt(866,502,'μ',{c:'tx',s:3,n:3})}
    ${D.txt(720,346,'−ℓ(μ; y = 0,41)',{c:'tmb',a:'start',s:3,n:3,hot:[3,4]})}
    ${D.txt(820,528,'mínimo em μ = y, inclusive y = 0 ou 1',{c:'t2',s:3,n:3,hot:[3]})}
    ${D.box({x:512,y:338,w:170,h:50,t:'escore U(β)',sub:'Σ (yᵢ − μᵢ) xᵢ = 0',s:4,n:4})}
    ${D.box({x:512,y:428,w:170,h:50,t:'IRLS · Newton',sub:'β ← β + Â⁻¹ U(β)',s:4,n:4,badge:false})}
    ${E([[572,388],[572,428]],{s:4,n:4})}
    ${E([[622,428],[622,388]],{s:4,n:4,label:'itera',lx:630,ly:412,la:'start'})}
    ${E([[712,363],[682,363]],{s:4,n:4})}
    <!-- D · sanduíche e perda esperada -->
    ${E([[512,363],[386,363]],{s:5,n:5,label:'Uᵢ, Â',lx:448,ly:356})}
    ${E([[512,453],[476,453],[476,475],[452,475]],{s:5,n:5})}
    ${D.plate({x:14,y:300,w:452,h:246,label:'SANDUÍCHE ROBUSTO · PERDA ESPERADA',s:5,n:5,hot:[5]})}
    ${D.grid({x:34,y:336,rows:4,cols:4,cell:13,gap:1.5,vals:gV,label:'V̂',dims:'robusta',s:5,n:5})}
    ${D.op({x:110,y:364,r:10,t:'=',s:5,n:5})}
    ${D.grid({x:128,y:336,rows:4,cols:4,cell:13,gap:1.5,vals:gA,label:'Â⁻¹',dims:'Hessiana⁻¹',s:5,n:5})}
    ${D.op({x:204,y:364,r:10,t:'×',s:5,n:5})}
    ${D.grid({x:222,y:336,rows:4,cols:4,cell:13,gap:1.5,vals:gB,label:'B̂',dims:'var. do escore',s:5,n:5})}
    ${D.op({x:298,y:364,r:10,t:'×',s:5,n:5})}
    ${D.grid({x:316,y:336,rows:4,cols:4,cell:13,gap:1.5,vals:gA,label:'Â⁻¹',dims:'Hessiana⁻¹',s:5,n:5})}
    ${D.box({x:30,y:452,w:88,h:46,t:'ECL',sub:'R$ 2,30 mil',s:5,n:5,c:'dark',badge:false})}
    ${D.op({x:136,y:475,r:10,t:'=',s:5,n:5})}
    ${D.box({x:154,y:452,w:76,h:46,t:'PD 12m',sub:'4,0%',s:5,n:5,badge:false})}
    ${D.op({x:246,y:475,r:10,t:'×',s:5,n:5})}
    ${D.box({x:262,y:452,w:86,h:46,t:'EAD',sub:'R$ 100 mil',s:5,n:5,badge:false})}
    ${D.op({x:364,y:475,r:10,t:'×',s:5,n:5})}
    ${D.box({x:380,y:452,w:72,h:46,t:'LGD',sub:'μ̂ = 0,574',s:5,n:5,badge:false})}
    ${D.txt(240,530,'IFRS 9 / Res. CMN 4.966: ECL = PD × LGD × EAD',{c:'t2',s:5,n:5,hot:[5]})}
    `;
  },
  steps:[
    {t:'LGD em forma de U', d:'$y\\in[0,1]$', cap:'A LGD realizada de um banco costuma ter forma de U: muitos contratos curam ou recuperam tudo (LGD = 0) e outros viram perda total (LGD = 1). A Beta não aceita 0 nem 1, e o MQO pode prever fora do intervalo. O logit fracionário modela só a média condicional e aceita os extremos sem transformar os dados.',
      ex:'P(y{=}0)=0{,}31,\\;\\;P(y{=}1)=0{,}18,\\;\\;\\bar y=0{,}43'},
    {t:'Índice linear', d:'$\\eta=x^\\top\\beta$', cap:'Cada contrato vira um vetor de atributos na data do default: LTV, garantia real (G) e desemprego (U). O produto escalar com β gera o índice linear η, sem restrição de sinal nem de escala.',
      ex:'\\eta=-1{,}2+1{,}6(0{,}9)-0{,}9(1)+0{,}12(8)=0{,}30'},
    {t:'Ligação logit', d:'$\\mu=\\Lambda(\\eta)$', cap:'A função logística leva η para (0,1): a LGD prevista nunca sai do intervalo, mesmo com LTV extremo. A inclinação μ(1 − μ) dá o efeito marginal, ∂μ/∂LTV = β₁·μ(1 − μ), que encolhe perto de 0 e de 1.',
      ex:'\\Lambda(0{,}30)=0{,}574,\\;\\;\\partial\\mu/\\partial\\text{LTV}=1{,}6\\cdot0{,}245=0{,}39'},
    {t:'Perda Bernoulli', d:'quase-verossimilhança', cap:'Papke e Wooldridge usam a log-verossimilhança de Bernoulli mesmo com y fracionário: ela é mínima exatamente em μ = y, inclusive para y = 0 ou 1. Não é preciso supor que a LGD siga distribuição alguma.',
      ex:'\\ell_i=0{,}41\\ln0{,}574+0{,}59\\ln0{,}426=-0{,}731'},
    {t:'Escore e IRLS', d:'$\\sum(y-\\mu)x=0$', cap:'O escore Σ(yᵢ − μᵢ)xᵢ depende só da média: se E(y|x) = Λ(xβ) estiver correta, o estimador é consistente (Gourieroux, Monfort e Trognon, 1984). O IRLS resolve as equações em poucas iterações, como uma regressão logística.',
      sym:[['\\mu_i=\\Lambda(x_i^\\top\\beta)','média ajustada'],['w_i=\\mu_i(1-\\mu_i)','peso do IRLS']]},
    {t:'Sanduíche e ECL', d:'$\\hat A^{-1}\\hat B\\hat A^{-1}$', cap:'A variância de Bernoulli μ(1 − μ) não vale para LGD, então os erros-padrão vêm do sanduíche robusto. A LGD prevista alimenta a perda esperada da IFRS 9 (Res. CMN 4.966 no Brasil) e, calibrada para downturn, o capital IRB.',
      ex:'\\text{ECL}=0{,}04\\times100\\times0{,}574=2{,}30\\;(\\text{mil reais})'}
  ],
  fm:[
    {n:0, tex:'y_i=\\text{LGD}_i\\in[0,1],\\;\\;P(y_i{=}0)>0,\\;P(y_i{=}1)>0', lbl:'massas nos extremos: a Beta exclui 0 e 1'},
    {n:1, tex:'\\eta_i=\\beta_0+\\beta_1\\text{LTV}_i+\\beta_2G_i+\\beta_3U_t', lbl:'índice linear: LTV, garantia real G e desemprego U'},
    {n:2, tex:'E(y_i\\mid x_i)=\\Lambda(\\eta_i)=\\frac{1}{1+e^{-\\eta_i}}', lbl:'ligação logística: média sempre em (0,1)'},
    {n:3, tex:'\\ell_i(\\beta)=y_i\\ln\\Lambda_i+(1-y_i)\\ln(1-\\Lambda_i)', lbl:'quase-log-verossimilhança de Bernoulli'},
    {n:4, tex:'U(\\beta)=\\sum_i\\,(y_i-\\Lambda_i)\\,x_i=0', lbl:'escore: zero quando a média está correta'},
    {n:5, tex:'\\hat V=\\hat A^{-1}\\hat B\\hat A^{-1},\\quad \\hat B=\\sum_i \\hat u_i^2\\,x_ix_i^\\top', lbl:'variância sanduíche (robusta)'}
  ],
  charts:[
    {name:'LGD × LTV: logit × MQO', prov:'sim', note:'900 contratos simulados, 43% com LGD exatamente 0 ou 1 e média verdadeira Λ(−3 + 3,4·LTV); o logit fracionário é estimado agora, no navegador, por QMLE (Newton). O MQO atravessa os limites: prevê LGD negativa e acima de 1 nos extremos de LTV.',
      fn: api => {
        const {ctx, TOK, SER, nf} = api, r = api.rng(7), N = 900, b0 = -3, b1 = 3.4, c = .45, phi = 5;
        const X = [], Y = [];
        for (let i=0;i<N;i++){ const ltv = .1+1.6*r(), mu = L(b0+b1*ltv), u = r(); let y; if (u < c*(1-mu)) y = 0; else if (u < c) y = 1; else y = rbeta(mu*phi, (1-mu)*phi, r, api.gauss); X.push(ltv); Y.push(y); }
        const b = [0,0];
        for (let it=0; it<30; it++){ let g0=0,g1=0,h00=0,h01=0,h11=0; for (let i=0;i<N;i++){ const m = L(b[0]+b[1]*X[i]), e = Y[i]-m, w = m*(1-m); g0+=e; g1+=e*X[i]; h00+=w; h01+=w*X[i]; h11+=w*X[i]*X[i]; } const det = h00*h11-h01*h01; b[0] += (h11*g0-h01*g1)/det; b[1] += (-h01*g0+h00*g1)/det; }
        const mx = X.reduce((a,v)=>a+v,0)/N, my = Y.reduce((a,v)=>a+v,0)/N; let sxy = 0, sxx = 0; X.forEach((x,i)=>{ sxy += (x-mx)*(Y[i]-my); sxx += (x-mx)**2; }); const a1 = sxy/sxx, a0 = my-a1*mx;
        const bins = Array.from({length:8},(_,k)=>{ const lo = .1+.2*k, hi = lo+.2, ix = X.map((x,i)=>i).filter(i=>X[i]>=lo&&X[i]<hi), n = ix.length; return {lo, hi, x:lo+.1, n, m:ix.reduce((a,i)=>a+Y[i],0)/n, z:ix.filter(i=>Y[i]===0).length/n, o:ix.filter(i=>Y[i]===1).length/n}; });
        const F = api.frame({l:44, r:14, t:30, b:36, xmin:0, xmax:1.8, ymin:-.15, ymax:1.15, xt:[0,.3,.6,.9,1.2,1.5,1.8], yt:[0,.25,.5,.75,1], xf:v=>nf(v,1), yf:v=>nf(v,2), xl:'LTV na data do default', yl:'LGD'});
        const grid = Array.from({length:91},(_,i)=>i*.02);
        const fit = grid.map(x=>[x, L(b[0]+b[1]*x)]), tru = grid.map(x=>[x, L(b0+b1*x)]), ols = grid.map(x=>[x, a0+a1*x]);
        api.legend([{name:'contratos simulados',col:SER[5],type:'dt'},{name:'média por faixa',col:SER[2],type:'dt'},{name:'logit fracionário (QMLE)',col:SER[0],type:'ln'},{name:'MQO',col:SER[1],type:'dash'},{name:'média verdadeira',col:'#8a96a3',type:'dash'}]);
        api.table(['faixa de LTV','n','LGD média','% em 0','% em 1','logit','MQO'], bins.map(q=>[`${nf(q.lo,1)}–${nf(q.hi,1)}`, String(q.n), nf(q.m,3), nf(q.z*100,0)+'%', nf(q.o*100,0)+'%', nf(L(b[0]+b[1]*q.x),3), nf(a0+a1*q.x,3)]));
        const t0 = api.now(); let hb = null;
        function draw(){
          const t = api.STILL ? 1 : (api.now()-t0)/2600, pP = api.clamp(t/.45), pL = api.easeIO((t-.4)/.6);
          api.clear(); F.draw();
          ctx.save(); ctx.strokeStyle = TOK.axis; ctx.setLineDash([4,3]); [0,1].forEach(v=>{ const y = Math.round(F.Y(v))+.5; ctx.beginPath(); ctx.moveTo(F.x0,y); ctx.lineTo(F.x1,y); ctx.stroke(); }); ctx.restore();
          ctx.save(); ctx.fillStyle = SER[5]; ctx.globalAlpha = .2; const nP = Math.floor(N*pP); for (let i=0;i<nP;i++){ ctx.beginPath(); ctx.arc(F.X(X[i]), F.Y(Y[i]), 1.9, 0, 7); ctx.fill(); } ctx.restore();
          if (pL > 0){
            api.line(F, tru, {col:'#8a96a3', w:1.4, dash:[2,3], prog:pL});
            api.line(F, ols, {col:SER[1], w:2, dash:[6,4], prog:pL});
            api.line(F, fit, {col:SER[0], w:2.6, prog:pL});
            bins.forEach((q,k)=>{ if (k/8 <= pL) api.dot(F.X(q.x), F.Y(q.m), hb===k?5.5:4.2, SER[2]); });
          }
          if (pL >= 1){
            api.text('MQO < 0', F.X(.03), F.Y(-.07)+4, {size:10.5, col:TOK.t1, weight:700});
            api.text('MQO > 1', F.X(1.77), F.Y(1.09), {size:10.5, col:TOK.t1, weight:700, align:'right'});
            api.text(`β̂ = (${nf(b[0],2)}; ${nf(b[1],2)})  ·  verdadeiro (−3,00; 3,40)`, F.x0+4, 14, {size:11, col:TOK.t1, weight:700});
          }
          if (hb!=null){ const q = bins[hb]; ctx.save(); ctx.strokeStyle = '#9aa7b5'; ctx.setLineDash([3,3]); ctx.strokeRect(F.X(q.lo), F.y0, F.X(q.hi)-F.X(q.lo), F.y1-F.y0); ctx.restore(); }
          return t < 1.05;
        }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null || x<F.x0 || x>F.x1){ hb = null; draw(); api.untip(); return; } const v = F.IX(x), k = Math.max(0, Math.min(7, Math.floor((v-.1)/.2))); hb = k; draw(); const q = bins[k];
          api.tip(`<b>LTV ${nf(q.lo,1)}–${nf(q.hi,1)}</b> · ${q.n} contratos<br>LGD média ${nf(q.m,3)} · em 0: ${nf(q.z*100,0)}% · em 1: ${nf(q.o*100,0)}%<br>logit ${nf(L(b[0]+b[1]*q.x),3)} · MQO ${nf(a0+a1*q.x,3)}`, x, y); });
        return {};
      }},
    {name:'Perda de Bernoulli', prov:'calc', note:'Quase-log-verossimilhança negativa −ℓ(μ; y) = −[y ln μ + (1 − y) ln(1 − μ)] para três LGDs observadas. Cada curva é mínima exatamente em μ = y, inclusive nos extremos: por isso a QMLE de Bernoulli acerta a média sem supor distribuição para y.',
      fn: api => { const ms = Array.from({length:97},(_,i)=>.02+i*.01), f = y => ms.map(m=>[m, -(y*Math.log(m)+(1-y)*Math.log(1-m))]);
        return DL.C.lines({xmin:0, xmax:1, ymin:0, ymax:4, xl:'média prevista μ', yl:'−ℓ(μ; y)', xt:[0,.2,.41,.6,.8,1], yt:[0,1,2,3,4], xf:v=>api.nf(v, v===0||v===1?0:2), endLabels:true,
          series:[{name:'y = 0', pts:f(0), col:DL.SER[1]},{name:'y = 0,41', pts:f(.41), col:DL.SER[0], w:2.6},{name:'y = 1', pts:f(1), col:DL.SER[2], nolabel:true}], marks:[{x:.41, label:'mínimo em μ = 0,41'}]})(api); }}
  ],
  cards:{
    oque:'Regressão para respostas fracionárias em [0,1] que especifica só a média condicional, E(y|x) = Λ(xβ), e estima β por quase-máxima verossimilhança (QMLE) de Bernoulli com erros-padrão robustos.',
    intuicao:'Trate cada LGD como uma probabilidade observada: a perda de Bernoulli é mínima quando μ = y, então o logit acerta a média sem exigir distribuição para a LGD.',
    quando:'LGD e taxa de recuperação com muitos 0 e 1, quando o alvo é a média condicional (ECL da IFRS 9, LGD de longo prazo) e a amostra é grande.',
    limite:'Não descreve a distribuição: quantis, P(LGD = 1) e downturn pedem modelos de mistura ou quantílicos. Uma única equação mistura cura e severidade.',
    custo:'O mesmo de uma regressão logística: IRLS com O(n·p²) por iteração; o sanduíche custa uma passada extra pelos dados.'
  },
  refs:[
    {k:'paper', t:'Papke, L. E.; Wooldridge, J. M. (1996). Econometric methods for fractional response variables with an application to 401(k) plan participation rates. Journal of Applied Econometrics, 11(6), 619–632.', u:'https://doi.org/10.1002/(SICI)1099-1255(199611)11:6<619::AID-JAE418>3.0.CO;2-1'},
    {k:'paper', t:'Gourieroux, C.; Monfort, A.; Trognon, A. (1984). Pseudo maximum likelihood methods: theory. Econometrica, 52(3), 681–700.', u:'https://doi.org/10.2307/1913471'},
    {k:'paper', t:'Bellotti, T.; Crook, J. (2012). Loss given default models incorporating macroeconomic variables for credit cards. International Journal of Forecasting, 28(1), 171–182.', u:'https://doi.org/10.1016/j.ijforecast.2010.08.005'},
    {k:'paper', t:'Qi, M.; Zhao, X. (2011). Comparison of modeling methods for loss given default. Journal of Banking & Finance, 35(11), 2842–2855.', u:'https://doi.org/10.1016/j.jbankfin.2011.03.011'},
    {k:'read', t:'EBA (2017). Guidelines on PD estimation, LGD estimation and the treatment of defaulted exposures (EBA/GL/2017/16).'}
  ],
  books:[]
});
})();
