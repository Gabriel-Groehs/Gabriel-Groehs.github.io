/* GAN — Goodfellow, Pouget-Abadie, Mirza, Xu, Warde-Farley, Ozair, Courville & Bengio (2014).
   Diagrama: ruído → gerador → amostra falsa; dados reais; discriminador; perdas de D e de G; alternância (Algoritmo 1).
   Gráficos: jogo 1D treinado de verdade (cálculo, Fig. 1), colapso de modos (ilustração) e Tabela 1 (Parzen, artigo). */
(function(){
function segD(px,py,a,b){ const vx=b[0]-a[0], vy=b[1]-a[1], L=vx*vx+vy*vy; let t = L? ((px-a[0])*vx+(py-a[1])*vy)/L : 0; t = Math.max(0,Math.min(1,t)); const dx=px-(a[0]+t*vx), dy=py-(a[1]+t*vy); return Math.sqrt(dx*dx+dy*dy); }
function glyph(strokes, n, w){ const out = []; for (let i=0;i<n;i++){ const row = []; for (let j=0;j<n;j++){ const px=(j+.5)/n, py=(i+.5)/n; let d = 9; strokes.forEach(s=>{ for (let k=0;k<s.length-1;k++) d = Math.min(d, segD(px,py,s[k],s[k+1])); }); row.push(Math.exp(-d*d/(2*w*w))); } out.push(row); } return out; }
const TWO = [[[.27,.3],[.36,.16],[.52,.11],[.68,.17],[.73,.32],[.64,.47],[.3,.84],[.76,.84]]];
const TWO_F = [[[.3,.34],[.38,.2],[.54,.15],[.66,.22],[.69,.36],[.58,.5],[.34,.8],[.72,.79]]];
const REAL = glyph(TWO, 12, .055), FAKE = glyph(TWO_F, 12, .075);
const NOISE = (()=>{ let s = 99; const r = ()=>{ s = (s*1664525+1013904223)>>>0; return s/4294967296; }; return Array.from({length:12},()=>Array.from({length:12},()=>r()*.75)); })();
const QF = {0:.15, 1:.35, 2:.35, 3:.35, 4:.35, 5:.7, 6:.95};

DL.model({
  id:'gan', name:'GAN', full:'Generative Adversarial Networks', year:2014,
  authors:'Ian Goodfellow, Jean Pouget-Abadie, Mehdi Mirza et al.', venue:'NeurIPS 2014',
  fam:'gen', tipo:'gen', apps:['gen','vis'], parent:'mlp',
  summary:'Duas redes jogam um jogo de soma zero: o gerador transforma ruído em amostras falsas e o discriminador tenta separá-las dos dados reais. Cada uma treina contra a outra; no equilíbrio, as falsas são indistinguíveis das reais e o discriminador só pode chutar ½.',
  diaTitle:'gerador contra discriminador, perdas e alternância de treino',
  vb:'0 0 960 470',
  legend:['box','op','edge','grad'],
  diagram: D => {
    const sb = D.sb;
    const bd = (x, y, n, st) => `<g ${D.dat({s:st,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const trap = (x1, y1c, h1, x2, y2c, h2, t, sub, o) => `<g class="bx" ${D.dat(o)}><path class="sh" d="M${x1} ${y1c-h1/2} L${x2} ${y2c-h2/2} L${x2} ${y2c+h2/2} L${x1} ${y1c+h1/2} Z"/><text class="t1 tx" x="${(x1+x2)/2}" y="${(y1c+y2c)/2+2}" text-anchor="middle" style="font-size:17px">${t}</text><text class="t2" x="${(x1+x2)/2}" y="${(y1c+y2c)/2+19}" text-anchor="middle">${sub}</text></g>`;
    let s = '';
    /* ruído e gerador */
    s += D.vec({x:30,y:74,len:6,cell:13,gap:1.5,vals:[.8,.2,.55,.95,.35,.6],s:0,n:0,id:'ganZ'});
    s += D.txt(36,64,'z',{c:'tx',s:0,n:0,hot:[0],size:17});
    s += D.txt(37,180,'z ~ '+sb('p','z'),{c:'tm',s:0,n:0,hot:[0],size:10.5});
    s += D.txt(37,194,'ex.: 100 dims',{c:'t2',s:0,n:0,size:10});
    s += D.edge([[44,117],[70,117]],{s:0,n:0});
    s += trap(70,117,60,200,117,130, `G(z; ${sb('θ','g')})`, 'gerador', {s:1,n:1,hot:[1,5]}) + bd(74,90,1,1);
    s += D.edge([[200,117],[216,117]],{s:1,n:1});
    s += D.grid({x:218,y:72,rows:12,cols:12,cell:7,gap:.6,neutral:true,vals:(i,j)=>Math.max(NOISE[i][j]*(1-QF[1]), FAKE[i][j]*QF[1]),s:1,n:1,id:'ganFake',badge:false,label:'x̃ = G(z)',dims:'amostra falsa',ly:20});
    /* dados reais */
    s += `<g ${D.dat({s:2,n:2,hot:[]})}><rect x="226" y="228" width="91" height="91" rx="3" fill="#fff" stroke="#c6d1dd"/><rect x="222" y="232" width="91" height="91" rx="3" fill="#fff" stroke="#c6d1dd"/></g>`;
    s += D.grid({x:218,y:236,rows:12,cols:12,cell:7,gap:.6,neutral:true,vals:(i,j)=>REAL[i][j],s:2,n:2,label:'x ~ '+sb('p','data'),dims:'amostra real',ly:20});
    /* discriminador */
    s += D.edge([[311,117],[380,117],[380,170],[438,170]],{s:3,n:3,r:8,label:'falsa',lx:346,ly:110});
    s += D.edge([[311,281],[380,281],[380,240],[438,240]],{s:3,n:3,r:8,label:'real',lx:346,ly:274});
    s += trap(440,205,140,570,205,56, `D(·; ${sb('θ','d')})`, 'discriminador', {s:3,n:3,hot:[3,4,5]}) + bd(444,141,3,3);
    s += D.edge([[570,205],[593,205]],{s:3,n:3});
    s += D.op({x:606,y:205,t:'σ',s:3,n:3});
    s += D.edge([[619,205],[636,205]],{s:3,n:3});
    s += `<g class="bx soft" ${D.dat({s:3,n:3})}><rect x="636" y="166" width="120" height="78" rx="8"/></g>`;
    s += D.txt(696,182,'P(real)',{c:'tk',s:3,n:3,hot:[3]});
    s += D.txt(646,206,'real',{c:'tm',a:'start',s:3,n:3,size:10.5});
    s += `<rect id="ganBr" class="grx" x="682" y="197" width="${(.88*44).toFixed(1)}" height="11" rx="2" fill="var(--bc)" fill-opacity=".85" ${D.dat({s:3,n:3})}/>`;
    s += `<text id="ganTr" class="tm lbl" x="${682+.88*44+4}" y="206" ${D.dat({s:3,n:3,hot:[]})} style="font-size:10px">0,88</text>`;
    s += D.txt(646,232,'falsa',{c:'tm',a:'start',s:3,n:3,size:10.5});
    s += `<rect id="ganBf" class="grx" x="682" y="223" width="${(.21*44).toFixed(1)}" height="11" rx="2" fill="var(--bc)" fill-opacity=".85" ${D.dat({s:3,n:3})}/>`;
    s += `<text id="ganTf" class="tm lbl" x="${682+.21*44+4}" y="232" ${D.dat({s:3,n:3,hot:[]})} style="font-size:10px">0,21</text>`;
    /* perdas */
    s += D.edge([[756,190],[766,190],[766,138],[776,138]],{s:4,n:4,r:5});
    s += D.box({x:776,y:110,w:170,h:56,t:sb('ℒ','D'),sub:'−log D(x) − log(1 − D(x̃))',m:true,fs:19,fs2:10.5,s:4,n:4,badge:false}) + bd(779,113,4,4);
    s += D.edge([[756,222],[766,222],[766,276],[776,276]],{s:5,n:5,r:5});
    s += D.box({x:776,y:248,w:170,h:56,t:sb('ℒ','G'),sub:'−log D(G(z)) · não saturante',m:true,fs:19,fs2:10.5,s:5,n:5,badge:false}) + bd(779,251,5,5);
    s += D.edge([[860,110],[860,96],[505,96],[505,150]],{s:4,n:4,grad:true,flow:2,r:8});
    s += D.txt(690,112,'∇'+sb('θ','d')+': subida, k passos',{c:'tm',s:4,n:4,hot:[4],size:10.5});
    s += D.edge([[860,304],[860,380],[135,380],[135,168]],{s:5,n:5,grad:true,flow:3,r:8});
    s += D.txt(334,374,'∇'+sb('θ','g')+' atravessa D (congelado) até G',{c:'tm',a:'start',s:5,n:5,hot:[5],size:10.5});
    /* equilíbrio */
    const ex = 624, ey = 22;
    s += `<g class="bx gold" ${D.dat({s:6,n:6})}><rect x="612" y="14" width="334" height="66" rx="8"/></g>` + bd(615,17,6,6);
    const gp = u => Array.from({length:41},(_,i)=>{ const x = -3+i*.15, y = Math.exp(-x*x/2); return `${(ex+16+(x+3)*16).toFixed(1)} ${(ey+48-y*u).toFixed(1)}`; }).join(' L');
    s += D.curve('M'+gp(34),{s:6,n:6,hot:[6],col:'#2a2f37',w:1.6});
    s += D.curve('M'+gp(34),{s:6,n:6,hot:[6],w:2.4,c:'dash'});
    s += `<line x1="${ex+12}" y1="${ey+31}" x2="${ex+116}" y2="${ey+31}" stroke="var(--bc)" stroke-width="1.6" stroke-dasharray="5 3" ${D.dat({s:6,n:6,hot:[]})}/>`;
    s += D.txt(ex+10,ey+26,'D = ½',{c:'tm',a:'start',s:6,n:6,size:10});
    s += D.txt(ex+150,ey+20,sb('p','g')+' = '+sb('p','data')+' ⇒ D* = ½',{c:'tmb',a:'start',s:6,n:6,hot:[6],size:11.5});
    s += D.txt(ex+150,ey+38,'C(G) = −log 4 (mínimo)',{c:'tmb',a:'start',s:6,n:6,hot:[6],size:11.5});
    s += D.txt(ex+150,ey+53,'Proposição 1 e Teorema 1 do artigo',{c:'t2',a:'start',s:6,n:6,size:10});
    /* por que −log D */
    s += D.plate({x:14,y:400,w:410,h:58,label:'POR QUE −log D(G(z))?',s:5,n:5,hot:[5]});
    const mx = u => 30 + u*130, my = v => 436 - v*7;
    const pa = Array.from({length:50},(_,i)=>{ const u = .01+i*.02; return `${mx(u).toFixed(1)} ${my(Math.max(-3,Math.log(1-u))).toFixed(1)}`; }).join(' L');
    const pb = Array.from({length:50},(_,i)=>{ const u = .01+i*.02; return `${mx(u).toFixed(1)} ${my(Math.min(3,-Math.log(u))).toFixed(1)}`; }).join(' L');
    s += `<line x1="30" y1="436" x2="162" y2="436" stroke="#c3ccd6" ${D.dat({s:5,n:5,hot:[]})}/>`;
    s += D.curve('M'+pa,{s:5,n:5,hot:[5],col:'#8d99a7',w:1.8});
    s += D.curve('M'+pb,{s:5,n:5,hot:[5],w:2.2});
    s += D.txt(166,440,'D(G(z))',{c:'tm',a:'start',s:5,n:5,size:10});
    s += D.txt(212,422,'log(1 − D): quase plana perto de 0',{c:'t2',a:'start',s:5,n:5,size:10.5});
    s += D.txt(212,438,'−log D: íngreme quando G é ruim',{c:'t2',a:'start',s:5,n:5,hot:[5],size:10.5});
    s += D.txt(212,452,'mesmo ponto fixo, gradiente forte',{c:'t2',a:'start',s:5,n:5,size:10});
    /* alternância */
    s += D.plate({x:440,y:400,w:506,h:58,label:'ALTERNÂNCIA · ALGORITMO 1',s:4,n:4,hot:[4,5]});
    s += D.tokens({x:456,y:420,words:['D','D','D','G','D','D','D','G'],w:30,h:24,gap:5,s:4,n:4,hotf:i=>(i===3||i===7)?[5]:[4]});
    s += D.txt(744,428,'k passos de D, 1 passo de G',{c:'t2',a:'start',s:4,n:4,size:10.5});
    s += D.txt(744,444,'o artigo usou k = 1',{c:'t2',a:'start',s:4,n:4,hot:[4],size:10.5});
    return s;
  },
  onStep:(k,svg)=>{
    const g = svg.querySelector('#ganFake'); if (g){ const q = QF[k]!=null?QF[k]:.35; g.querySelectorAll('rect.gc').forEach((r,idx)=>{ const i = Math.floor(idx/12), j = idx%12; r.style.transition = 'fill-opacity .6s'; r.style.fillOpacity = Math.max(NOISE[i][j]*(1-q), FAKE[i][j]*q).toFixed(2); }); }
    const eq = k===6, br = svg.querySelector('#ganBr'), bf = svg.querySelector('#ganBf'), tr = svg.querySelector('#ganTr'), tf = svg.querySelector('#ganTf');
    if (br && bf){ const vr = eq?.5:.88, vf = eq?.5:k===5?.38:.21; br.setAttribute('width', (vr*44).toFixed(1)); bf.setAttribute('width', (vf*44).toFixed(1)); tr.setAttribute('x', (682+vr*44+4).toFixed(1)); tf.setAttribute('x', (682+vf*44+4).toFixed(1)); tr.textContent = String(vr.toFixed(2)).replace('.',','); tf.textContent = String(vf.toFixed(2)).replace('.',','); }
  },
  tick:(t,k,svg)=>{
    if (k>1) return; const z = svg.querySelector('#ganZ'); if (!z) return;
    const ph = Math.floor(t/900); if (z.__ph===ph) return; z.__ph = ph;
    let s = ph*7+3; const r = ()=>{ s = (s*1664525+1013904223)>>>0; return s/4294967296; };
    z.querySelectorAll('rect.gc').forEach(c=>{ c.style.transition = 'fill-opacity .5s'; c.style.fillOpacity = (.1+.8*r()).toFixed(2); });
  },
  steps:[
    {t:'Ruído', d:'$z\\sim p_z(z)$', cap:'Tudo começa com ruído simples: um vetor <b>z</b> sorteado de uma distribuição fácil (uniforme ou gaussiana), tipicamente com algumas dezenas ou centenas de dimensões. Cada sorteio novo dará uma amostra nova.',
      sym:[['z','código aleatório'],['p_z','distribuição do ruído']]},
    {t:'Gerador', d:'$\\tilde x=G(z;\\theta_g)$', cap:'O gerador (generator) é uma rede diferenciável que transforma z numa amostra <b>x̃</b> no espaço dos dados. Ele nunca vê um dado real: aprende apenas pelo sinal que o discriminador devolve. A distribuição p<sub>g</sub> das amostras é implícita: dá para sortear, não para calcular a densidade.',
      sym:[['G','gerador (MLP, depois convoluções)'],['p_g','distribuição induzida por G']]},
    {t:'Dados reais', d:'$x\\sim p_{\\text{data}}$', cap:'Do outro lado chegam exemplos <b>reais</b> do conjunto de treino. O objetivo do jogo é que p<sub>g</sub> fique igual a p<sub>data</sub>.',
      sym:[['p_{\\text{data}}','distribuição dos dados']]},
    {t:'Discriminador', d:'$D(x)\\in(0,1)$', cap:'O discriminador (discriminator) é um classificador binário que recebe ora uma amostra real, ora uma falsa, e devolve a probabilidade de ela ser <b>real</b>. No início ele separa as duas com facilidade.',
      sym:[['D(x)','P(x é real)'],['\\sigma','sigmoide na saída']], ex:'D(x)=0{,}88,\\quad D(\\tilde x)=0{,}21'},
    {t:'Treinar D', d:'subida em $V(D,G)$', cap:'D é treinado para <b>maximizar</b> V(D, G): dar probabilidade alta aos reais e baixa aos falsos. É uma entropia cruzada binária comum. O Algoritmo 1 do artigo faz k passos de D para cada passo de G (k = 1 nos experimentos).',
      sym:[['V(D,G)','valor do jogo'],['k','passos de D por passo de G']], ex:'-\\log0{,}88-\\log(1-0{,}21)\\approx0{,}128+0{,}236=0{,}364'},
    {t:'Treinar G', d:'$-\\log D(G(z))$', cap:'G quer o oposto: que D erre. Minimizar log(1 − D(G(z))) satura quando D rejeita as falsas com confiança (gradiente quase nulo no início); por isso o artigo recomenda <b>maximizar log D(G(z))</b>, que tem o mesmo ponto fixo e gradiente forte. O gradiente atravessa D, com os pesos de D congelados, até chegar a G. As amostras falsas melhoram.',
      sym:[['\\theta_g','pesos do gerador'],['\\text{não saturante}','heurística da Seção 3']], ex:'D(\\tilde x)=0{,}21:\\;-\\log0{,}21\\approx1{,}56\\text{ vs. }\\log0{,}79\\approx-0{,}24'},
    {t:'Equilíbrio', d:'$p_g=p_{\\text{data}}$', cap:'Para G fixo, o melhor discriminador é <b>D*(x) = p<sub>data</sub>/(p<sub>data</sub> + p<sub>g</sub>)</b> (Proposição 1). Substituindo, o critério de G vira −log 4 + 2·JSD(p<sub>data</sub> ‖ p<sub>g</sub>), mínimo exatamente quando p<sub>g</sub> = p<sub>data</sub> (Teorema 1). Aí D* = ½ em toda parte: o discriminador só pode chutar. Na prática o jogo pode oscilar ou colapsar em poucos modos.',
      sym:[['D^*_G','discriminador ótimo'],['\\mathrm{JSD}','divergência de Jensen–Shannon']], ms:5600}
  ],
  fm:[
    {n:0, tex:'z\\sim p_z(z)', lbl:'ruído simples (uniforme ou gaussiano)'},
    {n:1, tex:'\\tilde x=G(z;\\theta_g)\\sim p_g', lbl:'p_g é implícita: dá para sortear, não para avaliar a densidade'},
    {n:3, tex:'D(x;\\theta_d)\\in(0,1)', lbl:'probabilidade de x ter vindo dos dados'},
    {n:4, tex:'\\min_G\\max_D\\;V(D,G)', lbl:'jogo minimax de soma zero entre as duas redes', hot:[4,5]},
    {n:4, tex:'V=\\mathbb{E}_{x}\\log D(x)+\\mathbb{E}_{z}\\log\\big(1-D(G(z))\\big)', lbl:'valor do jogo: entropia cruzada binária do discriminador (com sinal trocado)', hot:[4,5]},
    {n:5, tex:'\\theta_g\\leftarrow\\theta_g-\\eta\\,\\nabla_{\\theta_g}\\big[-\\log D(G(z))\\big]', lbl:'passo de G com a perda não saturante'},
    {n:6, tex:'D^*_G(x)=\\dfrac{p_{\\text{data}}(x)}{p_{\\text{data}}(x)+p_g(x)}', lbl:'Proposição 1: discriminador ótimo para G fixo'},
    {n:6, tex:'C(G)=-\\log4+2\\,\\mathrm{JSD}(p_{\\text{data}}\\,\\|\\,p_g)', lbl:'Teorema 1: mínimo global −log 4 quando p_g = p_data'}
  ],
  charts:[
    {name:'Jogo em 1D (Fig. 1)', prov:'calc', note:'Um GAN de verdade em uma dimensão, como na Fig. 1 do artigo. Dados: N(1,2; 0,55²). Gerador afim x = a + b·z; discriminador logístico com logit quadrático (capaz de representar D* entre gaussianas). Esperanças calculadas por quadratura, sem ruído de amostragem: 10 passos de D por passo de G, perda não saturante. As setas levam quantis de z até x = G(z). Note o tracejado de D descendo até ½.',
      fn: api => {
        const {ctx, W, H} = api, md = 1.2, sd = .55;
        const xs = Array.from({length:401},(_,i)=>-5+i*.025), dx = .025;
        const pd = xs.map(x=>Math.exp(-((x-md)**2)/(2*sd*sd))/(Math.sqrt(2*Math.PI)*sd)), wd = pd.map(p=>p*dx);
        const zs = Array.from({length:241},(_,i)=>-4.5+i*.0375), wz = zs.map(z=>Math.exp(-z*z/2)/Math.sqrt(2*Math.PI)*.0375);
        const sg = u=>1/(1+Math.exp(-u));
        let a = -1.6, b = 1.0, c = [0,0,0], it = 0; const MAX = 260, HIST = [];
        const logit = x => { const u = x/2; return c[0]+c[1]*u+c[2]*u*u; };
        function jsd(){ let s = 0; for (let i=0;i<xs.length;i++){ const pg = Math.exp(-((xs[i]-a)**2)/(2*b*b))/(Math.sqrt(2*Math.PI)*b), m = (pd[i]+pg)/2; if (pd[i]>1e-300) s += .5*pd[i]*Math.log(pd[i]/m); if (pg>1e-300) s += .5*pg*Math.log(pg/m); } return s*dx; }
        function step(){
          for (let k=0;k<10;k++){ const g = [0,0,0];
            for (let i=0;i<xs.length;i++){ const u = xs[i]/2, Dx = sg(c[0]+c[1]*u+c[2]*u*u), w = wd[i]*(1-Dx); g[0]+=w; g[1]+=w*u; g[2]+=w*u*u; }
            for (let i=0;i<zs.length;i++){ const x = a+b*zs[i], u = x/2, Dg = sg(c[0]+c[1]*u+c[2]*u*u), w = wz[i]*Dg; g[0]-=w; g[1]-=w*u; g[2]-=w*u*u; }
            for (let q=0;q<3;q++) c[q] += 2*g[q]; }
          let ga = 0, gb = 0;
          for (let i=0;i<zs.length;i++){ const x = a+b*zs[i], u = x/2, Dg = sg(c[0]+c[1]*u+c[2]*u*u), dl = c[1]/2 + c[2]*u; ga -= wz[i]*(1-Dg)*dl; gb -= wz[i]*(1-Dg)*dl*zs[i]; }
          a -= .03*ga; b = Math.max(.05, b - .03*gb); it++;
          HIST.push([it, a, b, jsd()]);
        }
        const F = api.frame({l:40, r:12, t:30, b:96, xmin:-4, xmax:4, ymin:0, ymax:1.05, xt:[-4,-2,0,2,4], yt:[0,.5,1], xf:v=>String(v).replace('-','−'), yf:v=>api.nf(v,1)});
        api.legend([{name:'p_data (dados)', col:DL.TOK.t1, type:'dash'},{name:'p_g (gerador)', col:DL.SER[0], type:'ln'},{name:'D(x)', col:DL.SER[1], type:'dash'}]);
        api.table(['iteração','a (média de G)','b (escala de G)','JSD(p_data ‖ p_g)'], []);
        const yX = F.y1+30, yZ = F.y1+70;
        const Phi = (()=>{ /* inversa da CDF para quantis uniformes de z */ const q = []; for (let k=0;k<15;k++){ const p = (k+.5)/15; q.push(Math.SQRT2*erfinv(2*p-1)); } return q; })();
        function erfinv(y){ const a8 = .147, l = Math.log(1-y*y), t1 = 2/(Math.PI*a8)+l/2; return Math.sign(y)*Math.sqrt(Math.sqrt(t1*t1-l/a8)-t1); }
        let hx = null;
        function draw(){
          api.clear(); F.draw();
          const pg = x => Math.exp(-((x-a)**2)/(2*b*b))/(Math.sqrt(2*Math.PI)*b);
          const grid = Array.from({length:161},(_,i)=>-4+i*.05);
          api.line(F, grid.map(x=>[x, Math.exp(-((x-md)**2)/(2*sd*sd))/(Math.sqrt(2*Math.PI)*sd)]), {col:DL.TOK.t1, w:1.8, dash:[2,3]});
          api.line(F, grid.map(x=>[x, Math.min(1.05, pg(x))]), {col:DL.SER[0], w:2.4, area:true});
          api.line(F, grid.map(x=>[x, sg(logit(x))]), {col:DL.SER[1], w:2, dash:[6,4]});
          /* domínio de x e de z, com o mapa x = G(z) */
          ctx.strokeStyle = DL.TOK.axis; ctx.lineWidth = 1; [yX, yZ].forEach(y=>{ ctx.beginPath(); ctx.moveTo(F.x0, y+.5); ctx.lineTo(F.x1, y+.5); ctx.stroke(); });
          api.text('x', F.x0-12, yX+4, {size:11, weight:700, col:DL.TOK.t1}); api.text('z', F.x0-12, yZ+4, {size:11, weight:700, col:DL.TOK.t1});
          Phi.forEach((zq,k)=>{ const uz = F.x0 + ((k+.5)/15)*(F.x1-F.x0), xg = F.X(Math.max(-4,Math.min(4,a+b*zq)));
            ctx.strokeStyle = 'rgba(47,109,181,.55)'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(uz, yZ-2); ctx.lineTo(xg, yX+3); ctx.stroke();
            ctx.fillStyle = 'rgba(47,109,181,.7)'; ctx.beginPath(); ctx.moveTo(xg, yX+1); ctx.lineTo(xg-3, yX+7); ctx.lineTo(xg+3, yX+7); ctx.closePath(); ctx.fill(); api.dot(uz, yZ, 2, DL.TOK.t2); });
          const last = HIST[HIST.length-1];
          api.text(`iteração ${it}`, F.x1, 12, {size:10.5, weight:700, col:DL.TOK.t1, align:'right'});
          api.text(`G: a = ${api.nf(a,2)}, b = ${api.nf(b,2)} · JSD = ${api.nf(last?last[3]:jsd(),3)}`, F.x1, 25, {size:10.5, weight:600, col:DL.TOK.t2, align:'right'});
          api.text(it>=MAX ? 'equilíbrio: p_g = p_data e D = ½' : 'D treina 10 passos, G dá 1 passo', F.x0, 12, {size:10.5, weight:700, col:DL.TOK.t1});
          if (hx!=null){ const X = F.X(hx); ctx.save(); ctx.strokeStyle = '#9aa7b5'; ctx.beginPath(); ctx.moveTo(Math.round(X)+.5, F.y0); ctx.lineTo(Math.round(X)+.5, F.y1); ctx.stroke(); ctx.restore(); }
        }
        let tPrev = 0;
        api.loop(t=>{
          if (it<MAX){ if (api.STILL){ while (it<MAX) step(); } else if (t-tPrev>28){ step(); tPrev = t; } }
          draw();
          if (it>=MAX && !draw.done){ draw.done = true; api.table(['iteração','a (média de G)','b (escala de G)','JSD(p_data ‖ p_g)'], HIST.filter((_,i)=>i%10===0||i===HIST.length-1).map(h=>[String(h[0]), api.nf(h[1],3), api.nf(h[2],3), api.nf(h[3],4)])); }
          return it<MAX || hx!=null;
        });
        api.hover((x,y)=>{ if (x==null || x<F.x0 || x>F.x1 || y>F.y1){ hx = null; api.untip(); draw(); return; } hx = F.IX(x); draw();
          const pdv = Math.exp(-((hx-md)**2)/(2*sd*sd))/(Math.sqrt(2*Math.PI)*sd), pgv = Math.exp(-((hx-a)**2)/(2*b*b))/(Math.sqrt(2*Math.PI)*b);
          api.tip(`<b>x = ${api.nf(hx,2)}</b><br>p_data = ${api.nf(pdv,3)} · p_g = ${api.nf(pgv,3)}<br>D(x) = ${api.nf(sg(logit(hx)),3)} · D* = ${api.nf(pdv/(pdv+pgv+1e-12),3)}`, x, y); });
        return {stop(){ it = MAX; }};
      }},
    {name:'Colapso de modos', prov:'sim', note:'<b>Ilustração</b> do colapso de modos (mode collapse): os dados formam um anel de 8 gaussianas; em vez de cobrir todas, o gerador concentra as amostras num modo, o discriminador aprende a rejeitá-lo e o gerador pula para outro, indefinidamente. É o comportamento mostrado por Metz et al. (2016) para um GAN padrão nesse mesmo problema; aqui a trajetória é desenhada, não treinada.',
      fn: api => {
        const {ctx, W, H} = api, r = api.rng(8), K = 8;
        const real = []; for (let i=0;i<240;i++){ const k = i%K, ang = k/K*2*Math.PI; real.push([Math.cos(ang)+.06*api.gauss(r), Math.sin(ang)+.06*api.gauss(r), k]); }
        const eps = Array.from({length:70},()=>[api.gauss(r), api.gauss(r)]);
        const side = Math.min(H-40, W*.5), ox = 10, oy = 22, R = 1.45;
        const toPx = p => [ox+(p[0]+R)/(2*R)*side, oy+(R-p[1])/(2*R)*side];
        const F = api.frame({l:ox+side+42, r:12, t:22, b:34, xmin:0, xmax:16, ymin:-.5, ymax:7.5, yt:[0,1,2,3,4,5,6,7], xt:[0,4,8,12,16], xl:'passo de treino (×1000)', yf:v=>String(v+1)});
        api.legend([{name:'dados reais (8 modos)', col:DL.TOK.t3, type:'dt'},{name:'amostras do gerador', col:DL.SER[0], type:'dt'},{name:'modo visitado', col:DL.SER[1], type:'dt'}]);
        const seq = [0,0,3,3,6,6,1,1,4,4,7,7,2,2,5,5,0];
        api.table(['passo (×1000)','modo dominante do gerador','modos cobertos'], seq.slice(0,16).map((m,i)=>[String(i), String(m+1), '1 de 8']));
        const t0 = api.now(); let hv = null;
        function draw(){
          const t = (api.now()-t0)/1000, T = api.STILL ? 15.5 : (t*1.6) % 16.5, i0 = Math.floor(T), f = api.easeIO((T-i0)*1.4);
          const m0 = seq[Math.min(i0,16)], m1 = seq[Math.min(i0+1,16)];
          const ang = (m0 + ((m1-m0+K)%K>4 ? ((m1-m0+K)%K)-K : (m1-m0+K)%K)*f)/K*2*Math.PI;
          api.clear();
          ctx.strokeStyle = DL.TOK.axis; ctx.strokeRect(ox+.5, oy+.5, side-1, side-1);
          api.text('espaço dos dados', ox+side/2, 13, {align:'center', size:11, weight:700, col:DL.TOK.t1});
          real.forEach(p=>{ const [x,y] = toPx(p); api.dot(x, y, 1.8, '#b9c3ce'); });
          for (let k=0;k<K;k++){ const [x,y] = toPx([Math.cos(k/K*2*Math.PI)*1.27, Math.sin(k/K*2*Math.PI)*1.27]); api.text(String(k+1), x, y+4, {align:'center', size:10.5, weight:700, col:k===m0?DL.TOK.t1:DL.TOK.t3}); }
          eps.forEach(e=>{ const [x,y] = toPx([Math.cos(ang)+.09*e[0], Math.sin(ang)+.09*e[1]]); api.dot(x, y, 2.4, DL.SER[0]); });
          F.draw();
          for (let i=0;i<=Math.min(i0,15);i++){ api.dot(F.X(i+.5), F.Y(seq[i]), 4, DL.SER[1]); if (i>0){ ctx.strokeStyle = 'rgba(224,137,31,.45)'; ctx.beginPath(); ctx.moveTo(F.X(i-.5), F.Y(seq[i-1])); ctx.lineTo(F.X(i+.5), F.Y(seq[i])); ctx.stroke(); } }
          if (hv!=null && hv<=Math.min(i0,15)){ ctx.strokeStyle = DL.TOK.t1; ctx.beginPath(); ctx.arc(F.X(hv+.5), F.Y(seq[hv]), 6.5, 0, 7); ctx.stroke(); }
          api.text('modo dominante do gerador', (F.x0+F.x1)/2, 13, {size:11, weight:700, col:DL.TOK.t1, align:'center'});
          return true;
        }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null || x<F.x0){ hv = null; api.untip(); return; } const i = Math.floor(F.IX(x)); if (i<0||i>15){ hv = null; api.untip(); return; } hv = i; api.tip(`<b>passo ${i}k</b><br>gerador concentrado no modo ${seq[i]+1}`, x, y); });
        return {};
      }},
    {name:'Tabela 1 · Parzen', prov:'paper', note:'Log-verossimilhança estimada por janelas de Parzen (Tabela 1 do artigo) no MNIST: média no conjunto de teste, maior é melhor. No TFD (Toronto Face Database): DBN 1909 ± 66, CAE empilhado 2110 ± 50, Deep GSN 1890 ± 29, redes adversariais 2057 ± 26. Os próprios autores alertam que esse estimador tem variância alta e funciona mal em dimensão alta.',
      fn: api => {
        const ctl = DL.C.bars({cats:['DBN','CAE empilhado','Deep GSN','Redes adversariais'], series:[{name:'MNIST · log-verossimilhança (Parzen)', vals:[138,121,214,225]}], dec:0, min:0, max:260, hl:[3], xl:'log-verossimilhança estimada (maior é melhor)', catHead:'Modelo'})(api);
        api.table(['Modelo','MNIST','TFD'], [['DBN','138 ± 2','1909 ± 66'],['CAE empilhado','121 ± 1,6','2110 ± 50'],['Deep GSN','214 ± 1,1','1890 ± 29'],['Redes adversariais','225 ± 2','2057 ± 26']]);
        return ctl;
      }}
  ],
  cards:{
    oque:'Arcabouço gerativo em que um <b>gerador</b> G e um <b>discriminador</b> D treinam em oposição: D aprende a distinguir dados reais de amostras de G; G aprende a enganar D. Não há verossimilhança explícita nem cadeia de Markov: só retropropagação.',
    intuicao:'Um falsificador e um perito: cada nota falsa rejeitada ensina o falsificador onde ele erra, e cada falsificação melhor obriga o perito a olhar detalhes mais finos. Se os dois forem perfeitos, as notas falsas ficam indistinguíveis das verdadeiras.',
    quando:'Síntese de imagens nítidas (DCGAN, StyleGAN), super-resolução, tradução imagem a imagem (pix2pix, CycleGAN), aumento de dados e qualquer cenário em que amostras realistas importam mais do que uma densidade calculável.',
    limite:'Treino instável (oscilações, gradientes que somem), <b>colapso de modos</b>, sensibilidade a arquitetura e hiperparâmetros, e avaliação difícil (sem verossimilhança; métricas como FID). Modelos de difusão superaram os GANs em diversidade e estabilidade.',
    custo:'Duas redes treinadas juntas; cada iteração exige uma passada de D nos reais, uma em G e D nas falsas, e as retropropagações. Amostrar é barato: uma única passada de G.'
  },
  refs:[
    {k:'paper', t:'Goodfellow, I. J.; Pouget-Abadie, J.; Mirza, M.; Xu, B.; Warde-Farley, D.; Ozair, S.; Courville, A.; Bengio, Y. (2014). Generative adversarial nets. NeurIPS 27. arXiv:1406.2661.', u:'https://arxiv.org/abs/1406.2661'},
    {k:'paper', t:'Radford, A.; Metz, L.; Chintala, S. (2015). Unsupervised representation learning with deep convolutional generative adversarial networks (DCGAN). arXiv:1511.06434.', u:'https://arxiv.org/abs/1511.06434'},
    {k:'paper', t:'Metz, L.; Poole, B.; Pfau, D.; Sohl-Dickstein, J. (2016). Unrolled generative adversarial networks. arXiv:1611.02163.', u:'https://arxiv.org/abs/1611.02163'},
    {k:'paper', t:'Arjovsky, M.; Chintala, S.; Bottou, L. (2017). Wasserstein GAN. arXiv:1701.07875.', u:'https://arxiv.org/abs/1701.07875'},
    {k:'read', t:'Goodfellow, I. (2016). NIPS 2016 tutorial: generative adversarial networks. arXiv:1701.00160.', u:'https://arxiv.org/abs/1701.00160'},
    {k:'soft', t:'Código original do artigo (Theano/Pylearn2) — goodfeli/adversarial.', u:'https://github.com/goodfeli/adversarial'}
  ],
  books:[['prince','Cap. 15 — Generative adversarial networks'],['bishop','Cap. 17 — Generative Adversarial Networks'],['foster','Cap. 4 — Generative Adversarial Networks'],['goodfellow','Cap. 20 — Deep Generative Models (20.10.4)'],['geron','Cap. 17 — Autoencoders, GANs and Diffusion Models']]
});
})();
