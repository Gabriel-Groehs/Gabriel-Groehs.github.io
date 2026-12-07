/* VAE — Kingma & Welling (2013), Auto-Encoding Variational Bayes; Rezende, Mohamed & Wierstra (2014).
   Diagrama: codificador gaussiano, truque da reparametrização, decodificador Bernoulli, KL + reconstrução = ELBO, espaço latente.
   Gráficos: variedade latente 2D (ilustração da Fig. 4) e KL fechada com reparametrização (cálculo). */
(function(){
function segD(px,py,a,b){ const vx=b[0]-a[0], vy=b[1]-a[1], L=vx*vx+vy*vy; let t = L? ((px-a[0])*vx+(py-a[1])*vy)/L : 0; t = Math.max(0,Math.min(1,t)); const dx=px-(a[0]+t*vx), dy=py-(a[1]+t*vy); return Math.sqrt(dx*dx+dy*dy); }
function glyph(strokes, n, w){ const out = []; for (let i=0;i<n;i++){ const row = []; for (let j=0;j<n;j++){ const px=(j+.5)/n, py=(i+.5)/n; let d = 9; strokes.forEach(s=>{ for (let k=0;k<s.length-1;k++) d = Math.min(d, segD(px,py,s[k],s[k+1])); }); row.push(Math.exp(-d*d/(2*w*w))); } out.push(row); } return out; }
const TWO = [[[.27,.3],[.36,.16],[.52,.11],[.68,.17],[.73,.32],[.64,.47],[.3,.84],[.76,.84]]];
const IMG = glyph(TWO, 12, .06), REC = glyph(TWO, 12, .08).map(r=>r.map(v=>.85*v));
/* dígitos como polilinhas com o mesmo número de pontos: a “decodificação” ilustrativa mistura os quatro cantos */
function resample(pts, n){ const L = [0]; for (let i=1;i<pts.length;i++) L.push(L[i-1]+Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1])); const T = L[L.length-1], out = [];
  for (let k=0;k<n;k++){ const d = T*k/(n-1); let i = 1; while (i<L.length-1 && L[i]<d) i++; const f = (d-L[i-1])/((L[i]-L[i-1])||1); out.push([pts[i-1][0]+(pts[i][0]-pts[i-1][0])*f, pts[i-1][1]+(pts[i][1]-pts[i-1][1])*f]); } return out; }
const NP = 40;
const ZERO = resample(Array.from({length:41},(_,i)=>{ const a = -Math.PI/2 - i/40*2*Math.PI; return [.5+.27*Math.cos(a), .5+.37*Math.sin(a)]; }), NP);
const SIX = resample([[.66,.14],[.5,.2],[.37,.36],[.3,.56],[.33,.74],[.47,.86],[.62,.82],[.7,.68],[.64,.54],[.5,.5],[.37,.58],[.31,.7]], NP);
const SEVEN = resample([[.24,.16],[.76,.16],[.62,.4],[.5,.64],[.42,.88]], NP);
const ONE = resample([[.42,.26],[.55,.13],[.55,.5],[.55,.87]], NP);
const decode = (u, v) => ZERO.map((p,k)=>[0,1].map(c=>(1-u)*(1-v)*p[c] + u*(1-v)*SIX[k][c] + (1-u)*v*SEVEN[k][c] + u*v*ONE[k][c]));
/* Φ⁻¹ (Acklam) para espaçar a grade como na Fig. 4 do artigo */
function ppf(p){ const a=[-39.69683028665376,220.9460984245205,-275.9285104469687,138.357751867269,-30.66479806614716,2.506628277459239], b=[-54.47609879822406,161.5858368580409,-155.6989798598866,66.80131188771972,-13.28068155288572], c=[-.007784894002430293,-.3223964580411365,-2.400758277161838,-2.549732539343734,4.374664141464968,2.938163982698783], d=[.007784695709041462,.3224671290700398,2.445134137142996,3.754408661907416];
  const q = Math.min(p,1-p); let x; if (q<.02425){ const t = Math.sqrt(-2*Math.log(q)); x = (((((c[0]*t+c[1])*t+c[2])*t+c[3])*t+c[4])*t+c[5])/((((d[0]*t+d[1])*t+d[2])*t+d[3])*t+1); return p<.5?x:-x; }
  const t = p-.5, r = t*t; return (((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*t/(((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1); }
/* espaço latente do diagrama: escala 1 unidade = 19 px, centro (712, 393) */
const LZ = {cx:706, cy:392, s:19};
const POST = [{m:[-1.3,.55], s:[.34,.24]},{m:[1.05,.7], s:[.28,.38]},{m:[.35,-1.15], s:[.26,.3]}];

DL.model({
  id:'vae', name:'VAE', full:'Variational Autoencoder (Auto-Encoding Variational Bayes)', year:2013,
  authors:'Diederik P. Kingma & Max Welling', venue:'ICLR 2014',
  fam:'gen', tipo:'gen', apps:['gen','vis'], parent:'autoencoder',
  summary:'Um autoencoder probabilístico: o codificador devolve uma distribuição gaussiana para o código, não um ponto. O truque da reparametrização deixa o gradiente atravessar a amostragem, e o termo KL organiza o espaço latente perto de N(0, I), de modo que basta sortear z e decodificar para gerar dados novos.',
  diaTitle:'codificador gaussiano, reparametrização, decodificador e ELBO',
  vb:'0 0 960 470',
  legend:['box','op','edge','grad'],
  diagram: D => {
    const yc = 214, sb = D.sb;
    const bd = (x, y, n, st) => `<g ${D.dat({s:st,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const trap = (x1, h1, x2, h2, t, sub, o) => `<g class="bx" ${D.dat(o)}><path class="sh" d="M${x1} ${yc-h1/2} L${x2} ${yc-h2/2} L${x2} ${yc+h2/2} L${x1} ${yc+h1/2} Z"/><text class="t1 tx" x="${(x1+x2)/2}" y="${yc+2}" text-anchor="middle" style="font-size:18px">${t}</text><text class="t2" x="${(x1+x2)/2}" y="${yc+19}" text-anchor="middle">${sub}</text></g>` + bd(x1+4, yc-Math.max(h1,h2)/2+(h1>=h2?4:(h2-h1)/2+4), o.n, o.s);
    const vals5a = [.85,.3,.6,.15,.7], vals5b = [.25,.55,.4,.8,.35], valsz = [.7,.2,.5,.35,.9];
    let s = '';
    /* entrada e codificador */
    s += D.grid({x:22,y:yc-45,rows:12,cols:12,cell:7,gap:.6,neutral:true,vals:(i,j)=>IMG[i][j],s:0,n:0,label:'x',dims:'784 pixels',ly:20});
    s += D.edge([[114,yc],[132,yc]],{s:0,n:0});
    s += trap(132, 150, 252, 88, sb('q','φ')+'(z | x)', 'codificador', {s:0,n:0});
    /* parâmetros da gaussiana */
    s += D.plate({x:282,y:122,w:68,h:198,label:'',s:1,n:1,hot:[1,5],rx:10});
    s += D.vec({x:300,y:132,len:5,cell:13,gap:1.5,vals:vals5a,s:1,n:1,hot:[1,2,5]});
    s += D.txt(330,158,'μ',{c:'tx',a:'start',s:1,n:1,hot:[1],size:17});
    s += D.vec({x:300,y:236,len:5,cell:13,gap:1.5,vals:vals5b,s:1,n:1,hot:[1,2,5]});
    s += D.txt(328,252,'log σ²',{c:'tx',a:'start',s:1,n:1,hot:[1],size:13});
    s += D.edge([[252,196],[264,196],[264,166],[298,166]],{s:1,n:1,r:6});
    s += D.edge([[252,232],[264,232],[264,270],[298,270]],{s:1,n:1,r:6});
    s += D.txt(316,338,'N(μ, σ²)',{c:'tmb',s:1,n:1,hot:[1]});
    /* reparametrização */
    s += D.edge([[350,270],[372,270]],{s:2,n:2});
    s += D.box({x:372,y:255,w:66,h:30,t:'exp(½ ·)',fs:12.5,s:2,n:2,badge:false});
    s += D.edge([[438,270],[454,270]],{s:2,n:2,label:'σ',lx:446,ly:262});
    s += D.op({x:467,y:270,t:'⊙',s:2,n:2});
    s += D.box({x:428,y:356,w:78,h:42,t:'ε ~ N(0, I)',sub:'ruído externo',c:'ghost',fs:12.5,s:2,n:2,badge:false});
    s += D.edge([[467,356],[467,283]],{s:2,n:2,dash:true});
    s += D.edge([[350,166],[524,166],[524,201]],{s:2,n:2,r:8});
    s += D.edge([[480,270],[524,270],[524,227]],{s:2,n:2,r:8});
    s += D.op({x:524,y:214,t:'+',s:2,n:2});
    s += D.edge([[537,214],[556,214]],{s:2,n:2});
    s += D.vec({x:558,y:181,len:5,cell:13,gap:1.5,vals:valsz,s:2,n:2,hot:[2,3,6]});
    s += D.txt(564,172,'z',{c:'tx',s:2,n:2,hot:[2],size:17});
    s += D.txt(560,302,'z = μ + σ ⊙ ε',{c:'tmb',s:2,n:2,hot:[2],size:12,a:'start'});
    /* gradiente: passa por μ e σ, não pelo ruído */
    s += D.edge([[556,226],[540,226],[540,300],[312,300],[312,316]],{s:2,n:2,grad:true,hot:[2],flow:2,r:6,noarrow:true});
    s += D.txt(426,316,'∂ℒ/∂μ, ∂ℒ/∂σ existem',{c:'tm',s:2,n:2,hot:[2],size:10.5});
    s += D.txt(515,385,'sem gradiente',{c:'t2',a:'start',s:2,n:2,size:10.5});
    s += D.txt(515,398,'pelo sorteio',{c:'t2',a:'start',s:2,n:2,size:10.5});
    /* decodificador */
    s += D.edge([[573,214],[606,214]],{s:3,n:3});
    s += trap(606, 88, 726, 150, sb('p','θ')+'(x | z)', 'decodificador', {s:3,n:3});
    s += D.edge([[726,yc],[744,yc]],{s:3,n:3});
    s += D.grid({x:746,y:yc-45,rows:12,cols:12,cell:7,gap:.6,neutral:true,vals:(i,j)=>REC[i][j],s:3,n:3,badge:false,label:'x̂',dims:'P(pixel = 1)',ly:20});
    /* reconstrução, KL e ELBO */
    s += D.edge([[68,yc-48],[68,22],[900,22],[900,46]],{s:4,n:4,dash:true,label:'x (alvo)',lx:840,ly:36});
    s += D.edge([[792,yc-48],[792,102]],{s:4,n:4});
    s += D.box({x:744,y:46,w:196,h:56,t:`𝔼${sb('','q')}[log ${sb('p','θ')}(x | z)]`,sub:'reconstrução',fs:15,m:true,s:4,n:4,badge:false}) + bd(744,46,4,4);
    s += D.edge([[316,122],[316,74],[350,74]],{s:5,n:5,r:6});
    s += D.box({x:350,y:46,w:190,h:56,t:`${sb('D','KL')}(${sb('q','φ')} ‖ N(0, I))`,sub:'regularização',fs:15,m:true,s:5,n:5,badge:false}) + bd(350,46,5,5);
    s += D.box({x:578,y:50,w:126,h:48,t:'ELBO',sub:'reconstrução − KL',c:'gold',fs:15,s:5,n:5,hot:[4,5],badge:false});
    s += D.edge([[540,74],[578,74]],{s:5,n:5,label:'−',lx:559,ly:68});
    s += D.edge([[744,74],[704,74]],{s:5,n:5,label:'+',lx:724,ly:68});
    /* espaço latente */
    s += D.plate({x:596,y:318,w:350,h:138,label:'ESPAÇO LATENTE z (2D)',s:1,n:1,hot:[1,2,5,6]});
    s += `<g ${D.dat({s:5,n:5,hot:[5,6]})} class="lbl">${[1,2,3].map(k=>`<circle cx="${LZ.cx}" cy="${LZ.cy}" r="${k*LZ.s}" fill="none" stroke="#8d99a7" stroke-width="1" stroke-dasharray="3 3"/>`).join('')}</g>`;
    s += D.txt(772, 451, 'p(z) = N(0, I)', {c:'tm',a:'start',s:5,n:5,hot:[5,6],size:10.5});
    s += `<line x1="${LZ.cx-66}" y1="${LZ.cy}" x2="${LZ.cx+66}" y2="${LZ.cy}" stroke="#d3dbe4" ${D.dat({s:1,n:1,hot:[]})}/><line x1="${LZ.cx}" y1="${LZ.cy-60}" x2="${LZ.cx}" y2="${LZ.cy+60}" stroke="#d3dbe4" ${D.dat({s:1,n:1,hot:[]})}/>`;
    POST.forEach((p,i)=>{ s += `<g class="bx" ${D.dat({s:1,n:1,hot:[1,2]})}><ellipse cx="${LZ.cx+p.m[0]*LZ.s}" cy="${LZ.cy-p.m[1]*LZ.s}" rx="${2*p.s[0]*LZ.s}" ry="${2*p.s[1]*LZ.s}" style="fill-opacity:.85"/></g>`; });
    s += `<g ${D.dat({s:2,n:2,hot:[2]})}><line id="vaeRay" x1="${LZ.cx+POST[1].m[0]*LZ.s}" y1="${LZ.cy-POST[1].m[1]*LZ.s}" x2="${LZ.cx+POST[1].m[0]*LZ.s}" y2="${LZ.cy-POST[1].m[1]*LZ.s}" stroke="var(--bc)" stroke-width="1.4"/><circle id="vaeZ" cx="${LZ.cx+POST[1].m[0]*LZ.s}" cy="${LZ.cy-POST[1].m[1]*LZ.s}" r="4.6" fill="var(--bc)" stroke="#fff" stroke-width="1.5"/></g>`;
    s += `<g ${D.dat({s:6,n:6,hot:[6]})} id="vaeGen">${Array.from({length:9},(_,i)=>`<circle cx="${LZ.cx}" cy="${LZ.cy}" r="3.4" fill="var(--bc)" stroke="#fff" stroke-width="1.2" opacity=".9"/>`).join('')}</g>`;
    s += D.txt(LZ.cx+POST[0].m[0]*LZ.s, LZ.cy-POST[0].m[1]*LZ.s-14, '“0”', {c:'tm',s:1,n:1,size:10});
    s += D.txt(LZ.cx+POST[2].m[0]*LZ.s+26, LZ.cy-POST[2].m[1]*LZ.s+4, '“7”', {c:'tm',s:1,n:1,size:10});
    s += D.txt(LZ.cx+POST[1].m[0]*LZ.s+24, LZ.cy-POST[1].m[1]*LZ.s-12, '“2”', {c:'tm',s:1,n:1,size:10});
    s += D.txt(800,350,'cada x vira uma elipse',{c:'t2',a:'start',s:1,n:1,size:10.5});
    s += D.txt(800,364,'q(z | x), não um ponto;',{c:'t2',a:'start',s:1,n:1,size:10.5});
    s += D.txt(800,384,'a KL puxa as elipses',{c:'t2',a:'start',s:5,n:5,hot:[5],size:10.5});
    s += D.txt(800,398,'para perto do prior',{c:'t2',a:'start',s:5,n:5,hot:[5],size:10.5});
    s += D.txt(800,420,'gerar = sortear z',{c:'t2',a:'start',s:6,n:6,hot:[6],size:10.5});
    s += D.txt(800,434,'em N(0, I) e decodificar',{c:'t2',a:'start',s:6,n:6,hot:[6],size:10.5});
    /* geração */
    s += D.plate({x:14,y:392,w:396,h:64,label:'GERAR · SÓ O DECODIFICADOR',s:6,n:6,hot:[6]});
    s += D.box({x:28,y:408,w:96,h:36,t:'z ~ N(0, I)',fs:12.5,s:6,n:6,badge:false});
    s += D.edge([[124,426],[150,426]],{s:6,n:6});
    s += D.box({x:150,y:408,w:70,h:36,t:sb('p','θ'),m:true,fs:16,s:6,n:6,badge:false});
    s += D.edge([[220,426],[246,426]],{s:6,n:6});
    [0,1,2].forEach(k=>{ const G = glyph([decode([.15,.85,.5][k],[.2,.3,.85][k])], 9, .07);
      s += D.grid({x:250+k*52,y:405,rows:9,cols:9,cell:4.4,gap:.4,neutral:true,vals:(i,j)=>G[i][j],s:6,n:6,badge:false}); });
    return s;
  },
  tick:(t,k,svg)=>{
    const z = svg.querySelector('#vaeZ'), ray = svg.querySelector('#vaeRay');
    if (z && k===2){ const p = POST[1], e1 = Math.sin(t/610)*1.1 + Math.sin(t/1370)*.6, e2 = Math.cos(t/530)*1.0 + Math.sin(t/970)*.5;
      const x = LZ.cx + (p.m[0]+p.s[0]*e1)*LZ.s, y = LZ.cy - (p.m[1]+p.s[1]*e2)*LZ.s; z.setAttribute('cx', x.toFixed(1)); z.setAttribute('cy', y.toFixed(1)); ray.setAttribute('x2', x.toFixed(1)); ray.setAttribute('y2', y.toFixed(1)); }
    const g = svg.querySelector('#vaeGen');
    if (g && k===6){ const cs = g.querySelectorAll('circle'); cs.forEach((c,i)=>{ const ph = (t/2400 + i/cs.length) % 1, a = i*2.39996 + Math.floor(t/2400 + i/cs.length)*1.7, rr = Math.sqrt(-2*Math.log(1-((i*.618+Math.floor(t/2400+i/cs.length)*.37)%1)*.86));
      c.setAttribute('cx', (LZ.cx + Math.cos(a)*rr*LZ.s).toFixed(1)); c.setAttribute('cy', (LZ.cy + Math.sin(a)*rr*LZ.s).toFixed(1)); c.style.opacity = Math.sin(ph*Math.PI).toFixed(2); }); }
  },
  steps:[
    {t:'Codificador', d:'$x\\to q_\\phi(z\\mid x)$', cap:'A imagem <b>x</b> entra num codificador (encoder), também chamado modelo de reconhecimento (recognition model). No artigo é um MLP com uma camada oculta tanh (500 unidades no MNIST). A diferença para o autoencoder comum vem na saída: em vez de um código, ele produz os parâmetros de uma distribuição.',
      sym:[['q_\\phi(z\\mid x)','posterior aproximada'],['\\phi','pesos do codificador']], ex:'h=\\tanh(W_3x+b_3)\\in\\mathbb{R}^{500}'},
    {t:'Gaussiana', d:'$\\mu$ e $\\log\\sigma^2$', cap:'Para cada x saem dois vetores: a média <b>μ</b> e o log da variância <b>log σ²</b> de uma gaussiana diagonal sobre o código z. No espaço latente, cada imagem deixa de ser um ponto e vira uma <b>elipse</b> de códigos plausíveis. Prever log σ² (e não σ) garante variância positiva sem restrições.',
      sym:[['\\mu\\in\\mathbb{R}^{J}','centro da elipse'],['\\log\\sigma^2','tamanho da elipse em cada eixo'],['J','dimensão latente']], ex:'\\log\\sigma^2=-2{,}3\\Rightarrow\\sigma=e^{-1{,}15}\\approx0{,}32'},
    {t:'Reparametrização', d:'$z=\\mu+\\sigma\\odot\\varepsilon$', cap:'Sortear z ~ N(μ, σ²) diretamente bloquearia o gradiente: não se deriva um sorteio. O <b>truque da reparametrização</b> (reparameterization trick) tira o acaso do caminho: sorteia-se <b>ε ~ N(0, I)</b> por fora e calcula-se z = μ + σ ⊙ ε, uma função determinística e derivável de μ e σ. No espaço latente, o ponto z dança dentro da elipse.',
      sym:[['\\varepsilon\\sim\\mathcal{N}(0,I)','ruído sem parâmetros'],['\\odot','produto elemento a elemento']], ex:'z=0{,}9+0{,}3\\times(-1{,}2)=0{,}54'},
    {t:'Decodificador', d:'$p_\\theta(x\\mid z)$', cap:'O decodificador (decoder), ou modelo gerador, transforma z nas probabilidades de cada pixel estar aceso: uma Bernoulli por pixel no MNIST (gaussiana em dados contínuos, como os rostos de Frey). É a mesma rede usada depois para gerar.',
      sym:[['p_\\theta(x\\mid z)','verossimilhança'],['\\theta','pesos do decodificador']]},
    {t:'Reconstrução', d:'$\\mathbb{E}_q[\\log p_\\theta(x\\mid z)]$', cap:'O primeiro termo do objetivo mede quão bem x é reconstruído a partir de códigos sorteados da elipse. É estimado com uma única amostra por exemplo (L = 1), em minilotes de M = 100, como no artigo. Sozinho, levaria as elipses a encolherem até virarem pontos: um autoencoder comum.',
      sym:[['L=1','amostras de z por exemplo'],['M=100','tamanho do minilote']], ex:'\\log p(x\\mid z)=\\textstyle\\sum_i x_i\\log\\hat x_i+(1-x_i)\\log(1-\\hat x_i)'},
    {t:'KL e ELBO', d:'reconstrução − KL', cap:'O segundo termo é a divergência de Kullback–Leibler entre a elipse q(z | x) e o prior N(0, I), com fórmula fechada para gaussianas. Ela puxa todas as elipses para perto da origem e impede que encolham: o espaço latente fica contínuo e sem buracos. A soma dos dois termos é o <b>ELBO</b> (evidence lower bound), um limite inferior de log p(x) maximizado em θ e φ ao mesmo tempo.',
      sym:[['D_{KL}','divergência de Kullback–Leibler'],['\\text{ELBO}\\le\\log p_\\theta(x)','limite inferior']], ex:'\\mu=1,\\;\\sigma=0{,}5:\\;D_{KL}=\\tfrac12(0{,}25+1-1+1{,}386)\\approx0{,}82'},
    {t:'Gerar', d:'$z\\sim\\mathcal{N}(0,I)$', cap:'Depois do treino o codificador pode ser descartado: sorteia-se <b>z</b> do prior e o decodificador produz uma imagem nova. Como a KL encheu a região em torno da origem, quase todo z sorteado cai em território conhecido. Andar em linha reta no espaço latente produz transições suaves entre dígitos (veja o gráfico).',
      sym:[['p(z)=\\mathcal{N}(0,I)','prior'],['x\\sim p_\\theta(x\\mid z)','amostra nova']], ms:5200}
  ],
  fm:[
    {n:0, tex:'h=\\tanh(W_3\\,x+b_3)', lbl:'camada oculta do codificador (Apêndice C do artigo)'},
    {n:1, tex:'\\mu=W_4h+b_4,\\qquad \\log\\sigma^2=W_5h+b_5', lbl:'q_φ(z | x) = N(z; μ, diag σ²): posterior aproximada gaussiana'},
    {n:2, tex:'z=\\mu+\\sigma\\odot\\varepsilon,\\qquad \\varepsilon\\sim\\mathcal{N}(0,I)', lbl:'truque da reparametrização: o acaso sai do caminho do gradiente', hot:[2,4]},
    {n:3, tex:'\\hat x=\\operatorname{sigm}\\big(W_2\\tanh(W_1z+b_1)+b_2\\big)', lbl:'decodificador Bernoulli: probabilidade de cada pixel'},
    {n:4, tex:'\\mathbb{E}_{q}[\\log p_\\theta(x\\mid z)]\\approx\\tfrac{1}{L}\\textstyle\\sum_{l}\\log p_\\theta(x\\mid z^{(l)})', lbl:'termo de reconstrução estimado por Monte Carlo (L = 1)'},
    {n:5, tex:'-D_{KL}=\\tfrac12\\textstyle\\sum_{j}\\big(1+\\log\\sigma_j^2-\\mu_j^2-\\sigma_j^2\\big)', lbl:'KL fechada entre N(μ, σ²) e N(0, I) (Apêndice B)'},
    {n:5, tex:'\\mathcal{L}(\\theta,\\phi;x)=\\mathbb{E}_q[\\log p_\\theta(x\\mid z)]-D_{KL}', lbl:'ELBO: limite inferior de log p_θ(x), maximizado em θ e φ juntos', hot:[4,5]},
    {n:6, tex:'z\\sim\\mathcal{N}(0,I)\\;\\Rightarrow\\;x\\sim p_\\theta(x\\mid z)', lbl:'gerar: só o decodificador'}
  ],
  charts:[
    {name:'Variedade latente 2D', prov:'sim', note:'<b>Ilustração</b> do que mostra a Fig. 4 do artigo: com código de 2 dimensões, coordenadas igualmente espaçadas no quadrado unitário passam pela inversa da CDF gaussiana e viram valores de z; cada célula é a imagem decodificada. Aqui o “decodificador” é uma mistura de quatro traços de dígitos desenhada à mão, não uma rede treinada. Passe o mouse: o z de cada célula aparece; o ponto laranja percorre o espaço latente.',
      fn: api => {
        const {ctx, W, H} = api, G = 11;
        const side = Math.min(H-46, W-160), x0 = 36, y0 = 8, cs = side/G;
        const big = Math.min(110, W-x0-side-30), bx = x0+side+18, by = y0+28;
        api.legend([{name:'célula decodificada', col:DL.TOK.t1},{name:'percurso no espaço latente', col:DL.SER[1], type:'ln'}]);
        const rows = []; for (let i=0;i<G;i++) for (let j=0;j<G;j++){ const u = (j+.5)/G, v = (i+.5)/G; rows.push([String(i+1), String(j+1), api.nf(ppf(u),2), api.nf(-ppf(v),2)]); }
        api.table(['linha','coluna','z₁','z₂'], rows);
        const t0 = api.now(); let hv = null;
        function stroke(pts, ox, oy, sz, lw, col){ ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach((p,k)=>{ const X = ox+p[0]*sz, Y = oy+p[1]*sz; k?ctx.lineTo(X,Y):ctx.moveTo(X,Y); }); ctx.stroke(); ctx.restore(); }
        function draw(){
          const t = (api.now()-t0)/1000; api.clear();
          ctx.fillStyle = '#fbfcfd'; ctx.fillRect(x0, y0, side, side); ctx.strokeStyle = DL.TOK.axis; ctx.strokeRect(x0+.5, y0+.5, side-1, side-1);
          for (let i=0;i<G;i++) for (let j=0;j<G;j++){
            const d = Math.hypot(i-(G-1)/2, j-(G-1)/2), p = api.ease((t*2.2 - d*.22));
            if (p<=0) continue; const u = (j+.5)/G, v = (i+.5)/G;
            ctx.globalAlpha = p*(hv && (hv[0]!==i||hv[1]!==j) ? .55 : 1);
            stroke(decode(u, v), x0+j*cs+cs*.08, y0+i*cs+cs*.08, cs*.84, Math.max(1.4, cs*.085), DL.TOK.t1);
            ctx.globalAlpha = 1;
          }
          if (hv){ ctx.strokeStyle = DL.SER[0]; ctx.lineWidth = 1.6; ctx.strokeRect(x0+hv[1]*cs+1, y0+hv[0]*cs+1, cs-2, cs-2); }
          /* eixos em z: posições não lineares (inversa da CDF) */
          [-2,-1,0,1,2].forEach(z=>{ const cdf = .5*(1+erf(z/Math.SQRT2)); const px = x0 + cdf*side, py = y0 + (1-cdf)*side;
            ctx.strokeStyle = DL.TOK.axis; ctx.beginPath(); ctx.moveTo(px, y0+side); ctx.lineTo(px, y0+side+4); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x0-4, py); ctx.lineTo(x0, py); ctx.stroke();
            api.text(String(z).replace('-','−'), px, y0+side+14, {align:'center', size:10}); api.text(String(z).replace('-','−'), x0-6, py+3, {align:'right', size:10}); });
          api.text('z₁', x0+side/2, y0+side+30, {align:'center', size:11, weight:600}); api.text('z₂', 4, y0+side/2-12, {size:11, weight:600});
          /* percurso no espaço latente e decodificação ampliada */
          const a = t*.45, zz = [1.25*Math.cos(a), .95*Math.sin(1.3*a)], cu = .5*(1+erf(zz[0]/Math.SQRT2)), cv = .5*(1+erf(-zz[1]/Math.SQRT2));
          if (t>1){ ctx.save(); ctx.strokeStyle = DL.SER[1]; ctx.globalAlpha = .55; ctx.lineWidth = 1.4; ctx.beginPath(); for (let q=0;q<=120;q++){ const aa = q/120*2*Math.PI*1; const z1 = 1.25*Math.cos(aa), z2 = .95*Math.sin(1.3*aa); const X = x0+.5*(1+erf(z1/Math.SQRT2))*side, Y = y0+.5*(1+erf(-z2/Math.SQRT2))*side; q?ctx.lineTo(X,Y):ctx.moveTo(X,Y); } ctx.stroke(); ctx.restore();
            api.dot(x0+cu*side, y0+cv*side, 5, DL.SER[1]); }
          if (big>50){ ctx.fillStyle = '#fff'; ctx.fillRect(bx, by, big, big); ctx.strokeStyle = DL.TOK.axis; ctx.strokeRect(bx+.5, by+.5, big-1, big-1);
            stroke(decode(cu, cv), bx+big*.1, by+big*.1, big*.8, 3.2, DL.TOK.t1);
            api.text('decodificação de z', bx, by-8, {size:10.5, weight:700, col:DL.TOK.t1});
            api.text(`z = (${api.nf(zz[0],2)}; ${api.nf(zz[1],2)})`, bx, by+big+16, {size:10.5, mono:true, col:DL.TOK.t2}); }
          return true;
        }
        function erf(x){ const s = Math.sign(x); x = Math.abs(x); const t = 1/(1+.3275911*x); const y = 1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-x*x); return s*y; }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null){ hv = null; api.untip(); return; } const j = Math.floor((x-x0)/cs), i = Math.floor((y-y0)/cs);
          if (i>=0&&i<G&&j>=0&&j<G){ hv = [i,j]; const u = (j+.5)/G, v = (i+.5)/G; api.tip(`<b>z = (${api.nf(ppf(u),2)}; ${api.nf(-ppf(v),2)})</b><br>célula (${i+1}, ${j+1}) · u = ${api.nf(u,2)}, v = ${api.nf(v,2)}`, x, y); } else { hv = null; api.untip(); } });
        return {};
      }},
    {name:'KL e reparametrização', prov:'calc', note:'Densidades exatas de três posteriores q(z | x) = N(μ, σ²) (uma dimensão) contra o prior N(0, 1), com a <b>KL fechada</b> ½(μ² + σ² − 1 − log σ²) recalculada a cada quadro enquanto μ e σ oscilam. Os pontos são amostras z = μ + σ·ε com os <b>mesmos</b> doze ε fixos: mudam μ e σ, os pontos se deslocam de forma suave e derivável. Passe o mouse para ler q(z), p(z) e a KL.',
      fn: api => {
        const {ctx} = api, r = api.rng(4), EPS = Array.from({length:12},()=>api.gauss(r));
        const F = api.frame({l:44, r:118, t:14, b:62, xmin:-4, xmax:4, ymin:0, ymax:1.6, xt:[-4,-2,0,2,4], yt:[0,.4,.8,1.2,1.6], xf:v=>String(v).replace('-','−'), yf:v=>api.nf(v,1)});
        const base = [{m0:-1.9, m1:-.9, s0:.25, s1:.6},{m0:.4, m1:.15, s0:.3, s1:.8},{m0:2.4, m1:1.1, s0:.22, s1:.55}];
        const cols = [DL.SER[0], DL.SER[1], DL.SER[2]];
        api.legend([{name:'prior p(z) = N(0, 1)', col:DL.TOK.t2, type:'dash'},{name:'q(z | x₁)', col:cols[0], type:'ln'},{name:'q(z | x₂)', col:cols[1], type:'ln'},{name:'q(z | x₃)', col:cols[2], type:'ln'}]);
        const KL = (m,s)=>.5*(m*m+s*s-1-Math.log(s*s));
        const pdf = (z,m,s)=>Math.exp(-(z-m)*(z-m)/(2*s*s))/(Math.sqrt(2*Math.PI)*s);
        const at = w => base.map(b=>({m:b.m0+(b.m1-b.m0)*w, s:b.s0+(b.s1-b.s0)*w}));
        api.table(['fase (0 = sem KL forte, 1 = regularizado)','posterior','μ','σ','KL'], [0,.25,.5,.75,1].flatMap(w=>at(w).map((p,i)=>[api.nf(w,2), 'x'+(i+1), api.nf(p.m,2), api.nf(p.s,2), api.nf(KL(p.m,p.s),3)])));
        const zs = Array.from({length:241},(_,i)=>-4+i/30);
        let hx = null; const t0 = api.now();
        function draw(){
          const t = (api.now()-t0)/1000, w = api.STILL ? 1 : .5-.5*Math.cos(t*.7), P = at(w), grow = api.ease(t/1.2);
          api.clear(); F.draw();
          api.line(F, zs.map(z=>[z, pdf(z,0,1)]), {col:DL.TOK.t2, dash:[5,4], w:1.8, prog:grow});
          P.forEach((p,i)=>{ api.line(F, zs.map(z=>[z, pdf(z,p.m,p.s)]), {col:cols[i], w:2.2, area:true, prog:grow});
            EPS.forEach((e,k)=>{ const z = p.m + p.s*e; if (z>-4 && z<4){ ctx.globalAlpha = .9; api.dot(F.X(z), F.y1+24+i*7, 2.4, cols[i]); ctx.globalAlpha = 1; } }); });
          api.text('amostras z = μ + σ·ε (ε fixos)', F.x0, F.y1+56, {size:10, col:DL.TOK.t2}); api.text('z', F.x1+5, F.y1+4, {size:11, weight:600});
          /* painel de KL */
          const px = F.x1+14; api.text('KL(q ‖ p)', px, 22, {size:11, weight:700, col:DL.TOK.t1});
          P.forEach((p,i)=>{ const kl = KL(p.m,p.s), y = 44+i*44; api.text('x'+(i+1)+': μ '+api.nf(p.m,2)+'  σ '+api.nf(p.s,2), px, y, {size:10, col:DL.TOK.t2});
            const bw = Math.min(96, kl/4*96); ctx.fillStyle = cols[i]; ctx.globalAlpha = .9; api.rbar(px, y+5, Math.max(2,bw), 10, cols[i], true); ctx.globalAlpha = 1; api.text(api.nf(kl,2), px+Math.max(2,bw)+4, y+14, {size:10.5, weight:700, col:DL.TOK.t1}); });
          const tot = P.reduce((a,p)=>a+KL(p.m,p.s),0); api.text('soma '+api.nf(tot,2), px, 44+3*44, {size:10.5, weight:700, col:DL.TOK.t1});
          api.text(w<.5 ? '← elipses estreitas e longe' : 'perto do prior →', px, 44+3*44+16, {size:10, col:DL.TOK.t2});
          if (hx!=null){ ctx.save(); ctx.strokeStyle = '#9aa7b5'; ctx.beginPath(); ctx.moveTo(Math.round(F.X(hx))+.5, F.y0); ctx.lineTo(Math.round(F.X(hx))+.5, F.y1); ctx.stroke(); ctx.restore(); }
          draw.P = P; return true;
        }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null || x<F.x0 || x>F.x1){ hx = null; api.untip(); return; } hx = F.IX(x); const P = draw.P||at(1);
          api.tip(`<b>z = ${api.nf(hx,2)}</b><br>p(z) = ${api.nf(pdf(hx,0,1),3)}<br>`+P.map((p,i)=>`<span style="color:${cols[i]}">●</span> q(z | x${i+1}) = ${api.nf(pdf(hx,p.m,p.s),3)} · KL ${api.nf(KL(p.m,p.s),2)}`).join('<br>'), x, y); });
        return {};
      }}
  ],
  cards:{
    oque:'Modelo gerativo de variáveis latentes treinado como um autoencoder: o codificador aproxima a posterior q(z | x) por uma gaussiana, o decodificador modela p(x | z) e o objetivo é o <b>ELBO</b>, reconstrução menos KL até o prior.',
    intuicao:'Em vez de guardar cada imagem num ponto exato, o VAE a guarda numa pequena nuvem. As nuvens se sobrepõem e cobrem o espaço perto da origem; assim, qualquer ponto sorteado ali decodifica algo plausível, e caminhar entre pontos produz transições suaves.',
    quando:'Geração e interpolação com espaço latente organizado, compressão aprendida, detecção de anomalias, aprendizado semissupervisionado e como codificador latente de modelos maiores (a difusão latente do Stable Diffusion usa um autoencoder variacional para sair do espaço de pixels).',
    limite:'As amostras costumam ser borradas (a verossimilhança pixel a pixel e a posterior gaussiana simplificam demais); o ELBO pode ficar folgado em relação a log p(x); a KL pode “desligar” dimensões latentes (colapso da posterior), sobretudo com decodificadores muito fortes.',
    custo:'Custo de um autoencoder com o dobro da camada de saída do codificador (μ e log σ²) e uma amostragem barata por exemplo. Treina com SGD/Adam em minilotes; no artigo, MLPs de uma camada oculta.'
  },
  refs:[
    {k:'paper', t:'Kingma, D. P.; Welling, M. (2013). Auto-encoding variational Bayes. ICLR 2014. arXiv:1312.6114.', u:'https://arxiv.org/abs/1312.6114'},
    {k:'paper', t:'Rezende, D. J.; Mohamed, S.; Wierstra, D. (2014). Stochastic backpropagation and approximate inference in deep generative models. ICML 2014. arXiv:1401.4082.', u:'https://arxiv.org/abs/1401.4082'},
    {k:'paper', t:'Kingma, D. P.; Welling, M. (2019). An introduction to variational autoencoders. Foundations and Trends in Machine Learning, 12(4), 307–392. arXiv:1906.02691.', u:'https://arxiv.org/abs/1906.02691'},
    {k:'read', t:'Doersch, C. (2016). Tutorial on variational autoencoders. arXiv:1606.05908.', u:'https://arxiv.org/abs/1606.05908'}
  ],
  books:[['prince','Cap. 17 — Variational autoencoders'],['bishop','Cap. 19 — Autoencoders (inclui VAEs)'],['goodfellow','Cap. 20 — Deep Generative Models (20.10.3)'],['murphy2','Cap. 21 — Variational autoencoders'],['foster','Cap. 3 — Variational Autoencoders']]
});
})();
