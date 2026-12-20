/* ARMA(p, q) — Box & Jenkins (1970); forma mista proposta por Whittle (1951).
   Diagrama: filtro ARMA(1,1) em blocos com o operador de defasagem B (realimentação AR e linha de atraso MA),
   série de inadimplência 90+ em torno da média, raízes no plano complexo, ACF/PACF teóricas e previsão com banda.
   Números: φ1 = 0,7, θ1 = 0,3, σ = 0,12 pp, μ = 3,5%. Série de 48 meses simulada (semente fixa) que termina em
   u_T = 0,40 pp e ε_T = 0,20 pp, de modo que ŷ(T+1) = 3,5 + 0,28 + 0,06 = 3,84%. */
(function(){
const PHI = .7, TH = .3, MU = 3.5, SIG = .12, N = 48;
const f1 = v => Math.round(v*10)/10;
const nf = (v,d=1) => v.toFixed(d).replace('.',',').replace('-','−');
function lcg(seed){ let s = seed>>>0; return ()=>{ s = (Math.imul(s,1664525) + 1013904223)>>>0; return s/4294967296; }; }
const gs = r => Math.sqrt(-2*Math.log(r()+1e-12))*Math.cos(2*Math.PI*r());
/* série simulada: os dois últimos choques são fixados para que u_T = 0,40 e ε_T = 0,20 */
const E = [], U = [];
(()=>{ const r = lcg(9);
  for (let t=0;t<N;t++){
    let e = SIG*gs(r);
    if (t===N-2) e = (0.4 - 0.2 - PHI*(PHI*U[t-1] + TH*E[t-1]))/(PHI+TH);
    if (t===N-1) e = 0.2;
    const u = PHI*(t?U[t-1]:0) + e + TH*(t?E[t-1]:0);
    E.push(e); U.push(u);
  }
})();
const Y = U.map(u=>MU+u);
/* previsão exata e pesos ψ do ARMA(1,1) */
const F1 = MU + PHI*U[N-1] + TH*E[N-1];
const FC = [], SD = [];
let v = 0;
for (let h=1;h<=12;h++){ FC.push(MU + Math.pow(PHI,h-1)*(F1-MU)); const psi = h===1 ? 1 : Math.pow(PHI,h-2)*(PHI+TH); v += psi*psi; SD.push(SIG*Math.sqrt(v)); }
/* ACF e PACF teóricas (Durbin–Levinson) */
const RHO = [1, (1+PHI*TH)*(PHI+TH)/(1+2*PHI*TH+TH*TH)];
for (let k=2;k<=10;k++) RHO.push(PHI*RHO[k-1]);
const PAC = []; (()=>{ let ph = [];
  for (let k=1;k<=10;k++){
    let a;
    if (k===1){ a = RHO[1]; ph = [a]; }
    else { let num = RHO[k], den = 1; for (let j=0;j<k-1;j++){ num -= ph[j]*RHO[k-1-j]; den -= ph[j]*RHO[j+1]; } a = num/den; ph = ph.map((p,j)=>p - a*ph[k-2-j]).concat([a]); }
    PAC.push(a);
  }
})();
/* barra vertical com sinal (cresce a partir da linha de base) */
const sbar = (D, x, base, w, val, k, o, i) => { const h = Math.max(1, Math.abs(val)*k), y = val>=0 ? base-h : base;
  return `<rect class="gr" x="${f1(x)}" y="${f1(y)}" width="${w}" height="${f1(h)}" rx="1.5" fill="var(--bc)" fill-opacity=".85" ${D.dat(Object.assign({}, o, {style:(val<0?'transform-origin:50% 0%;':'')+`transition-delay:${i*50}ms`}))}/>`; };

DL.model({
  id:'arma', name:'ARMA', full:'Modelo autorregressivo de médias móveis ARMA(p, q)', year:1970,
  authors:'George E. P. Box & Gwilym M. Jenkins', venue:'Time Series Analysis: Forecasting and Control (Holden-Day)',
  fam:'ts', tipo:'sup', apps:['ts'],
  summary:'O mês de hoje é uma média ponderada do mês passado e dos choques recentes. Com só dois coeficientes, o ARMA explica a memória de uma série estacionária e prevê como ela volta à média.',
  diaTitle:'filtro ARMA(1,1) com o operador de defasagem B',
  vb:'0 0 960 560',
  legend:['box','op','edge'],
  diagram: D => {
    const sb = D.sb;
    /* partículas das setas nascem no início do traço (e não em 0,0), para não puxar a câmera para a origem */
    const E0 = D.edge; D.edge = (p, o={}) => E0(p, o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${p[0][0]}" cy="${p[0][1]}"/>`);
    /* ---------- série observada ---------- */
    const SX = t => 708 + t*222/(N-1), SY = v => 250 - (v-3)*150;
    const sPath = 'M' + Y.map((y,t)=>`${f1(SX(t))} ${f1(SY(y))}`).join(' L');
    const ser = `
    ${D.plate({x:668,y:30,w:276,h:252,label:'INADIMPLÊNCIA 90+ · %',s:0,n:0,hot:[0]})}
    ${['3,0','3,5','4,0'].map((t,i)=>D.txt(700,[254,179,104][i],t,{c:'tm',a:'end',s:0,n:0,size:10.5})).join('')}
    ${D.edge([[708,262],[934,262]],{s:0,n:0,hot:[],noarrow:true,flow:false})}
    ${D.edge([[708,175],[934,175]],{s:0,n:0,hot:[0],dash:true,noarrow:true,flow:false})}
    ${D.txt(714,192,'μ = 3,5%',{c:'tmb',a:'start',s:0,n:0,hot:[0],size:12})}
    ${D.curve(sPath,{s:0,n:0,hot:[0],w:2})}
    <circle cx="${f1(SX(N-1))}" cy="${f1(SY(Y[N-1]))}" r="4.6" fill="var(--bc)" ${D.dat({s:0,n:0,hot:[]})}/>
    ${D.txt(926,62,'y<tspan dy="3.6" font-size="74%">T</tspan><tspan dy="-3.6"> = 3,9%</tspan>',{c:'tmb',a:'end',s:0,n:0,hot:[0],size:12})}
    ${D.txt(712,62,'48 meses',{c:'t2',a:'start',s:0,n:0,size:10.5})}`;
    /* ---------- filtro em blocos ---------- */
    const noise = [.5,-.8,.3,1,-.35,-.9,.7,-.15,.45].map((q,i)=>sbar(D, 40+i*10, 100, 8, q, 20, {s:2,n:2}, i)).join('');
    const filt = `
    ${D.plate({x:20,y:30,w:632,h:252,label:'FILTRO ARMA(1,1) · OPERADOR B',s:1,n:1,hot:[1,2]})}
    ${D.txt(84,60,'ε<tspan dy="3.6" font-size="74%">t</tspan><tspan dy="-3.6"> ∼ RB(0, σ²)</tspan>',{c:'tmb',s:2,n:2,hot:[2],size:12})}
    ${D.edge([[36,100],[132,100]],{s:2,n:2,hot:[],noarrow:true,flow:false})}
    ${noise}
    ${D.box({x:36,y:148,w:82,h:44,t:sb('ε','t'),sub:'choque',m:true,s:2,n:2})}
    ${D.edge([[118,170],[314,170]],{s:2,n:2,flow:2})}
    ${D.edge([[150,170],[150,236],[178,236]],{s:2,n:2})}
    ${D.box({x:178,y:220,w:36,h:32,t:'B',m:true,fs:17,s:2,n:2,badge:false})}
    ${D.edge([[214,236],[317,236]],{s:2,n:2})}
    ${D.txt(266,227,sb('ε','t−1'),{c:'tx',s:2,n:2,hot:[2]})}
    ${D.op({x:330,y:236,r:13,t:'×',s:2,n:2})}
    ${D.txt(352,241,'θ₁ = 0,3',{c:'tmb',a:'start',s:2,n:2,hot:[2]})}
    ${D.edge([[330,223],[330,186]],{s:2,n:2})}
    ${D.op({x:330,y:170,r:16,t:'Σ',s:1,n:1,hot:[1,2]})}
    ${D.edge([[346,170],[537,170]],{s:1,n:1,flow:2})}
    ${D.txt(420,162,sb('u','t'),{c:'tx',s:1,n:1,hot:[1]})}
    ${D.edge([[500,170],[500,70],[470,70]],{s:1,n:1})}
    ${D.box({x:434,y:54,w:36,h:32,t:'B',m:true,fs:17,s:1,n:1,badge:false})}
    ${D.edge([[434,70],[343,70]],{s:1,n:1})}
    ${D.txt(390,62,sb('u','t−1'),{c:'tx',s:1,n:1,hot:[1]})}
    ${D.op({x:330,y:70,r:13,t:'×',s:1,n:1})}
    ${D.txt(310,75,'φ₁ = 0,7',{c:'tmb',a:'end',s:1,n:1,hot:[1]})}
    ${D.edge([[330,83],[330,154]],{s:1,n:1})}
    ${D.txt(512,120,'realimenta',{c:'t2',a:'start',s:1,n:1,size:10.5})}
    ${D.box({x:516,y:208,w:68,h:26,t:'μ = 3,5%',fs:12,rx:5,s:1,n:1,badge:false})}
    ${D.edge([[550,208],[550,183]],{s:1,n:1})}
    ${D.op({x:550,y:170,r:13,t:'+',s:1,n:1})}
    ${D.edge([[563,170],[584,170]],{s:1,n:1,flow:false})}
    ${D.box({x:584,y:150,w:58,h:40,t:sb('y','t'),m:true,s:0,n:0})}
    ${D.txt(470,268,'u<tspan dy="3.6" font-size="74%">t</tspan><tspan dy="-3.6"> = φ₁u</tspan><tspan dy="3.6" font-size="74%">t−1</tspan><tspan dy="-3.6"> + ε</tspan><tspan dy="3.6" font-size="74%">t</tspan><tspan dy="-3.6"> + θ₁ε</tspan><tspan dy="3.6" font-size="74%">t−1</tspan><tspan dy="-3.6">​</tspan>',{c:'tmb',s:2,n:2,hot:[2]})}`;
    /* ---------- raízes ---------- */
    const CXr = 176, CYr = 444, SC = 30;
    const roots = `
    ${D.plate({x:20,y:340,w:292,h:204,label:'RAÍZES · CÍRCULO UNITÁRIO',s:3,n:3,hot:[3]})}
    ${D.edge([[40,CYr],[296,CYr]],{s:3,n:3,hot:[],noarrow:true,flow:false})}
    ${D.edge([[CXr,CYr+44],[CXr,CYr-46]],{s:3,n:3,hot:[],noarrow:true,flow:false})}
    ${D.curve(`M${CXr-SC} ${CYr} A${SC} ${SC} 0 1 0 ${CXr+SC} ${CYr} A${SC} ${SC} 0 1 0 ${CXr-SC} ${CYr}`,{s:3,n:3,hot:[3],w:2})}
    ${D.txt(CXr+SC-4,CYr-5,'1',{c:'tm',a:'end',s:3,n:3,size:10})}
    ${D.txt(290,CYr-6,'Re',{c:'tm',a:'end',s:3,n:3,size:10})}
    ${D.txt(CXr+5,CYr-36,'Im',{c:'tm',a:'start',s:3,n:3,size:10})}
    <circle cx="${f1(CXr+SC/PHI)}" cy="${CYr}" r="5.5" fill="var(--bc)" ${D.dat({s:3,n:3,hot:[3]})}/>
    <circle cx="${f1(CXr-SC/TH)}" cy="${CYr}" r="5.5" fill="none" stroke="var(--bc)" stroke-width="2.2" ${D.dat({s:3,n:3,hot:[3]})}/>
    ${D.txt(f1(CXr+SC/PHI),CYr-14,'1,43',{c:'tmb',s:3,n:3,hot:[3],size:12})}
    ${D.txt(f1(CXr+SC/PHI),CYr+22,'AR',{c:'t2',s:3,n:3,size:10.5})}
    ${D.txt(f1(CXr-SC/TH),CYr-14,'−3,33',{c:'tmb',s:3,n:3,hot:[3],size:12})}
    ${D.txt(f1(CXr-SC/TH),CYr+22,'MA',{c:'t2',s:3,n:3,size:10.5})}
    ${D.txt(166,520,'|z| > 1: estacionário e invertível',{c:'t2',s:3,n:3,hot:[3],size:11.5})}`;
    /* ---------- ACF / PACF ---------- */
    const B0 = 470, K = 80, band = 2/Math.sqrt(120)*K;
    const acf = RHO.slice(1,7).map((q,i)=>sbar(D, 352+i*19, B0, 13, q, K, {s:4,n:4}, i)).join('');
    const pacf = PAC.slice(0,6).map((q,i)=>sbar(D, 500+i*19, B0, 13, q, K, {s:4,n:4}, i)).join('');
    const lags = [0,1,2,3,4,5].map(i=>D.txt(358.5+i*19,504,String(i+1),{c:'tm',s:4,n:4,size:10})+D.txt(506.5+i*19,504,String(i+1),{c:'tm',s:4,n:4,size:10})).join('');
    const acfp = `
    ${D.plate({x:328,y:340,w:306,h:204,label:'ACF E PACF TEÓRICAS',s:4,n:4,hot:[4]})}
    ${D.txt(405,374,'ACF ρ<tspan dy="3.6" font-size="74%">k</tspan><tspan dy="-3.6">​</tspan>',{c:'tmb',s:4,n:4,hot:[4],size:12})}
    ${D.txt(553,374,'PACF φ<tspan dy="3.6" font-size="74%">kk</tspan><tspan dy="-3.6">​</tspan>',{c:'tmb',s:4,n:4,hot:[4],size:12})}
    ${[[346,464],[494,612]].map(([a,b])=>D.edge([[a,B0],[b,B0]],{s:4,n:4,hot:[],noarrow:true,flow:false})+D.edge([[a,f1(B0-band)],[b,f1(B0-band)]],{s:4,n:4,hot:[],dash:true,noarrow:true,flow:false})+D.edge([[a,f1(B0+band)],[b,f1(B0+band)]],{s:4,n:4,hot:[],dash:true,noarrow:true,flow:false})).join('')}
    ${acf}${pacf}${lags}
    ${D.txt(405,399,'0,80',{c:'tm',a:'end',s:4,n:4,size:10})}
    ${D.txt(481,528,'ACF decai devagar, PACF alterna e some',{c:'t2',s:4,n:4,hot:[4],size:11})}`;
    /* ---------- previsão ---------- */
    const FX = i => 790 + i*10.8, FY = v => 510 - (v-3)*120;
    const hist = Y.slice(N-12).map((y,i)=>[FX(i-11), FY(y)]);
    const fpts = [[FX(0), FY(Y[N-1])], ...FC.map((y,h)=>[FX(h+1), FY(y)])];
    const up = [[FX(0), FY(Y[N-1])], ...FC.map((y,h)=>[FX(h+1), FY(y+1.96*SD[h])])];
    const lo = [[FX(0), FY(Y[N-1])], ...FC.map((y,h)=>[FX(h+1), FY(y-1.96*SD[h])])];
    const P = a => a.map(p=>`${f1(p[0])} ${f1(p[1])}`).join(' L');
    const fc = `
    ${D.plate({x:650,y:340,w:294,h:204,label:'PREVISÃO · h = 1…12 MESES',s:5,n:5,hot:[5]})}
    <path d="M${P(up)} L${P(lo.slice().reverse())} Z" fill="var(--bc)" fill-opacity=".2" stroke="none" ${D.dat({s:5,n:5,hot:[]})}/>
    ${D.edge([[664,518],[930,518]],{s:5,n:5,hot:[],noarrow:true,flow:false})}
    ${D.edge([[664,f1(FY(MU))],[930,f1(FY(MU))]],{s:5,n:5,hot:[],dash:true,noarrow:true,flow:false})}
    ${D.edge([[FX(0),364],[FX(0),518]],{s:5,n:5,hot:[],dash:true,noarrow:true,flow:false})}
    ${D.curve('M'+P(hist),{s:5,n:0,hot:[],w:1.8})}
    ${D.curve('M'+P(fpts),{s:5,n:5,hot:[5],w:2.4})}
    <circle cx="${f1(FX(1))}" cy="${f1(FY(F1))}" r="4.2" fill="var(--bc)" ${D.dat({s:5,n:5,hot:[]})}/>
    ${D.txt(806,372,'ŷ(T+1) = 3,84%',{c:'tmb',a:'start',s:5,n:5,hot:[5],size:12})}
    ${D.txt(934,f1(FY(MU)-5),'μ',{c:'tx',a:'end',s:5,n:5,size:13})}
    ${D.txt(FX(0),533,'hoje (T)',{c:'t2',s:5,n:5,size:10.5})}
    ${D.txt(726,533,'histórico',{c:'t2',s:5,n:5,size:10.5})}
    ${D.txt(880,533,'banda 95%',{c:'t2',s:5,n:5,size:10.5})}`;
    return filt + ser + roots + acfp + fc;
  },
  steps:[
    {t:'Série estacionária', d:'$y_t=\\mu+u_t$', cap:'A inadimplência 90+ da carteira oscila em torno de uma média estável, μ = 3,5%: é uma série <b>estacionária</b>, com média e autocovariâncias que não mudam no tempo. O ARMA modela o desvio u<sub>t</sub> = y<sub>t</sub> − μ.',
      ex:'y_T=3{,}9\\%\\;\\Rightarrow\\;u_T=+0{,}40\\text{ pp}'},
    {t:'Parte AR', d:'$\\phi(B)=1-\\phi_1B$', cap:'O operador de defasagem <b>B</b> (backshift) atrasa a série um mês: B·u<sub>t</sub> = u<sub>t−1</sub>. A parte autorregressiva realimenta o desvio do mês anterior com peso φ<sub>1</sub> = 0,7, e o choque se dissipa aos poucos.',
      ex:'\\phi_1u_T=0{,}7\\times0{,}40=0{,}28\\text{ pp}'},
    {t:'Parte MA', d:'$\\theta(B)=1+\\theta_1B$', cap:'A parte de médias móveis (moving average) soma o choque do mês, ε<sub>t</sub>, e uma fração do choque anterior, θ<sub>1</sub>ε<sub>t−1</sub>. Os choques são ruído branco: imprevisíveis, com média zero e variância σ².',
      ex:'\\theta_1\\varepsilon_T=0{,}3\\times0{,}20=0{,}06\\text{ pp}'},
    {t:'Raízes', d:'fora do círculo unitário', cap:'O modelo é estacionário se as raízes de φ(z) = 0 ficam <b>fora do círculo unitário</b>, e invertível (choques recuperáveis dos dados) se as de θ(z) = 0 também ficam. Aqui, 1/φ<sub>1</sub> = 1,43 e −1/θ<sub>1</sub> = −3,33.',
      ex:'z_{AR}=1/0{,}7\\approx1{,}43>1'},
    {t:'Identificação', d:'ACF e PACF', cap:'Box e Jenkins escolhem p e q pelos correlogramas: num AR(p) a PACF corta após p defasagens; num MA(q), a ACF corta após q. No ARMA(1,1) as duas decaem, e o AIC desempata entre ordens candidatas.',
      ex:'\\rho_1=0{,}80,\\;\\;\\rho_2=0{,}7\\times0{,}80=0{,}56'},
    {t:'Previsão', d:'$\\hat y_{T+h}\\to\\mu$', cap:'A previsão de um passo soma média, parte AR e parte MA: 3,5 + 0,28 + 0,06 = 3,84%. Depois o choque se dissipa, a previsão converge para μ e a banda se alarga até a variância incondicional.',
      ex:'\\hat y_{T+1}=3{,}5+0{,}28+0{,}06=3{,}84\\%', ms:5200}
  ],
  fm:[
    {n:0, tex:'y_t=\\mu+u_t,\\qquad \\mathbb{E}[y_t]=\\mu=3{,}5\\%', lbl:'série estacionária em torno da média'},
    {n:1, tex:'B\\,u_t=u_{t-1},\\quad \\phi(B)=1-\\phi_1B-\\dots-\\phi_pB^p', lbl:'operador de defasagem e polinômio autorregressivo'},
    {n:2, tex:'\\phi(B)\\,(y_t-\\mu)=\\theta(B)\\,\\varepsilon_t', lbl:'ARMA(p, q), com θ(B) = 1 + θ₁B + … + θ_qB^q'},
    {n:3, tex:'\\phi(z)=0,\\;\\;\\theta(z)=0\\;\\Rightarrow\\;|z|>1', lbl:'estacionariedade (AR) e invertibilidade (MA)'},
    {n:4, tex:'\\rho_1=\\frac{(1+\\phi\\theta)(\\phi+\\theta)}{1+2\\phi\\theta+\\theta^2},\\quad \\rho_k=\\phi\\,\\rho_{k-1}', lbl:'ACF teórica do ARMA(1,1)'},
    {n:5, tex:'\\hat y_{T+h}=\\mu+\\phi_1^{\\,h-1}\\big(\\hat y_{T+1}-\\mu\\big)', lbl:'previsão h passos: decaimento geométrico até a média'}
  ],
  charts:[
    {name:'Previsão com banda de 95%', prov:'calc', note:'Histórico de 48 meses simulado do próprio ARMA(1,1) (φ₁ = 0,7, θ₁ = 0,3, σ = 0,12 pp, semente fixa). Previsão e banda são exatas: ŷ volta a μ = 3,5% e a variância do erro soma os pesos ψ ao quadrado. Passe o mouse para ler os valores.',
      fn: api => {
        const nf2 = v => api.nf(v,2);
        const hist = Y.map((y,t)=>[t+1, y]);
        const fc = [[N, Y[N-1]], ...FC.map((y,h)=>[N+h+1, y])];
        const lo = [[N, Y[N-1]], ...FC.map((y,h)=>[N+h+1, y-1.96*SD[h]])];
        const hi = [[N, Y[N-1]], ...FC.map((y,h)=>[N+h+1, y+1.96*SD[h]])];
        return DL.C.lines({xmin:1, xmax:N+12, ymin:2.8, ymax:4.4, xl:'mês', yl:'inadimplência 90+ (%)', yt:[3,3.5,4], yf:v=>api.nf(v,1), xt:[1,12,24,36,48,60], tf:v=>nf2(v)+'%',
          series:[{name:'histórico (simulado)', pts:hist, col:DL.SER[0], w:1.8},{name:'previsão ŷ', pts:fc, col:DL.SER[1], w:2.6},{name:'média μ', pts:[[1,MU],[N+12,MU]], col:'#8a96a3', dash:[5,4], w:1.4}],
          bands:[{lo, hi, col:DL.SER[1]}], marks:[{x:N, label:'hoje'}],
          points:[{x:N+1, y:F1, col:DL.SER[1], label:'3,84%', dy:-8}], dur:2400})(api);
      }},
    {name:'Pesos ψ', prov:'calc', note:'Resposta da série a um choque unitário (pesos ψ da forma MA(∞)). O AR(1) decai como 0,7ʲ; o ARMA(1,1) começa com 1 + θ₁/φ₁ vezes mais efeito; o MA(1) esquece depois de um mês.',
      fn: api => {
        const J = Array.from({length:19},(_,j)=>j);
        return DL.C.lines({xmin:0, xmax:18, ymin:0, ymax:1.05, xl:'meses após o choque j', yl:'ψⱼ', yt:[0,.25,.5,.75,1], yf:v=>api.nf(v,2), xt:[0,3,6,9,12,15,18], endLabels:true,
          series:[{name:'ARMA(1,1)', pts:J.map(j=>[j, j===0?1:Math.pow(PHI,j-1)*(PHI+TH)]), col:DL.SER[0]},{name:'AR(1)', pts:J.map(j=>[j, Math.pow(PHI,j)]), col:DL.SER[2], ldy:8},{name:'MA(1)', pts:J.map(j=>[j, j===0?1:j===1?TH:0]), col:DL.SER[1]}]})(api);
      }}
  ],
  cards:{
    oque:'Modelo linear para séries estacionárias que combina <b>autorregressão</b> (o passado da própria série) e <b>médias móveis</b> (choques passados), escrito com o operador de defasagem: φ(B)(y<sub>t</sub> − μ) = θ(B)ε<sub>t</sub>.',
    intuicao:'A série tem dois tipos de memória: o nível do mês passado puxa o atual (AR) e as surpresas recentes ainda ecoam (MA). Sem choques novos, tudo volta à média.',
    quando:'Séries estacionárias ou estacionarizadas: spreads, inadimplência em desvio da média, choques de captação, resíduos de modelos de tendência. É a base dos ARIMA e SARIMA e um bom benchmark.',
    limite:'Linear e com parâmetros fixos: não capta quebras estruturais, regimes nem variância que muda (para isso, GARCH ou modelos de regime). Previsões longas colapsam na média.',
    custo:'p + q + 2 parâmetros (com μ e σ²), estimados por máxima verossimilhança exata (filtro de Kalman) ou mínimos quadrados condicionais; previsão O(p + q) por passo.'
  },
  refs:[
    {k:'paper', t:'Box, G. E. P.; Jenkins, G. M. (1970). Time Series Analysis: Forecasting and Control. San Francisco: Holden-Day.'},
    {k:'paper', t:'Whittle, P. (1951). Hypothesis Testing in Time Series Analysis. Uppsala: Almqvist & Wiksell.'},
    {k:'read', t:'Box, G. E. P.; Jenkins, G. M.; Reinsel, G. C.; Ljung, G. M. (2015). Time Series Analysis: Forecasting and Control, 5ª ed. Wiley.', u:'https://www.wiley.com/en-us/Time+Series+Analysis%3A+Forecasting+and+Control%2C+5th+Edition-p-9781118675021'},
    {k:'read', t:'Hamilton, J. D. (1994). Time Series Analysis, caps. 3–5. Princeton University Press.'},
    {k:'read', t:'Hyndman, R. J.; Athanasopoulos, G. (2021). Forecasting: Principles and Practice, 3ª ed. — ARIMA models. OTexts.', u:'https://otexts.com/fpp3/arima.html'}
  ],
  books:[]
});
})();
