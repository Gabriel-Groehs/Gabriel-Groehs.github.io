/* DDPM — Ho, Jain & Abbeel (2020), Denoising Diffusion Probabilistic Models; raiz: Sohl-Dickstein et al. (2015).
   Diagrama: cadeia direta/reversa com imagens ruidosas calculadas pelo cronograma linear (T = 1000), treino (Algoritmo 1),
   rede ε_θ (U-Net com embedding senoidal de t) e amostragem (Algoritmo 2).
   Gráficos: difusão reversa 2D com o escore exato de uma mistura de gaussianas (cálculo), cronograma (cálculo) e FID (Tabela 1). */
(function(){
const T = 1000, B0 = 1e-4, B1 = .02;
const BETA = Array.from({length:T+1},(_,t)=>t===0?0:B0+(B1-B0)*(t-1)/(T-1));
const ABAR = (()=>{ const a = [1]; for (let t=1;t<=T;t++) a.push(a[t-1]*(1-BETA[t])); return a; })();
function segD(px,py,a,b){ const vx=b[0]-a[0], vy=b[1]-a[1], L=vx*vx+vy*vy; let t = L? ((px-a[0])*vx+(py-a[1])*vy)/L : 0; t = Math.max(0,Math.min(1,t)); const dx=px-(a[0]+t*vx), dy=py-(a[1]+t*vy); return Math.sqrt(dx*dx+dy*dy); }
function glyph(strokes, n, w){ const out = []; for (let i=0;i<n;i++){ const row = []; for (let j=0;j<n;j++){ const px=(j+.5)/n, py=(i+.5)/n; let d = 9; strokes.forEach(s=>{ for (let k=0;k<s.length-1;k++) d = Math.min(d, segD(px,py,s[k],s[k+1])); }); row.push(Math.exp(-d*d/(2*w*w))); } out.push(row); } return out; }
const SMILE = [Array.from({length:33},(_,i)=>{ const a = i/32*2*Math.PI; return [.5+.37*Math.cos(a), .5+.37*Math.sin(a)]; }), [[.38,.34],[.38,.44]], [[.62,.34],[.62,.44]], [[.32,.58],[.4,.68],[.5,.71],[.6,.68],[.68,.58]]];
const X0 = glyph(SMILE, 12, .05).map(r=>r.map(v=>2*Math.min(1,v*1.25)-1));
const EPS = (()=>{ let s = 2024; const r = ()=>{ s = (s*1664525+1013904223)>>>0; return s/4294967296; }; const g = ()=>Math.sqrt(-2*Math.log(r()+1e-12))*Math.cos(2*Math.PI*r()); return Array.from({length:12},()=>Array.from({length:12},g)); })();
const xt = (t, i, j) => Math.sqrt(ABAR[t])*X0[i][j] + Math.sqrt(1-ABAR[t])*EPS[i][j];
const vis = v => Math.max(0, Math.min(1, (v+1)/2));
const TS = [0,100,250,500,1000];
/* imagens pequenas (8×8) para os blocos de treino e amostragem */
const X0s = glyph(SMILE, 8, .07).map(r=>r.map(v=>2*Math.min(1,v*1.25)-1));
const EPSs = EPS.slice(0,8).map(r=>r.slice(0,8));

DL.model({
  id:'ddpm', name:'Difusão (DDPM)', full:'Denoising Diffusion Probabilistic Models', year:2020,
  authors:'Jonathan Ho, Ajay Jain & Pieter Abbeel', venue:'NeurIPS 2020',
  fam:'gen', tipo:'gen', apps:['gen','vis'], parent:'vae',
  summary:'Destruir é fácil: somando ruído gaussiano em 1000 passos pequenos, qualquer imagem vira ruído puro. O DDPM treina uma U-Net para prever o ruído que foi somado; gerar é percorrer a cadeia ao contrário, removendo um pouco de ruído por vez a partir de ruído puro.',
  diaTitle:'cadeia de difusão, treino da rede de ruído e amostragem reversa',
  vb:'0 0 960 520',
  legend:['box','op','edge','grad'],
  diagram: D => {
    const sb = D.sb;
    const bd = (x, y, n, st) => `<g ${D.dat({s:st,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    let s = '';
    /* cadeia */
    s += D.plate({x:14,y:30,w:932,h:176,label:'CADEIA DE DIFUSÃO · T = 1000 PASSOS',s:0,n:1,hot:[1,5]});
    s += D.txt(932,48,'β: 10⁻⁴ → 0,02 (linear)',{c:'tm',a:'end',s:1,n:1,hot:[1],size:10.5});
    const GX = [40,230,420,610,800];
    TS.forEach((t,k)=>{
      const st = k===0 ? 0 : 1;
      s += D.grid({x:GX[k],y:62,rows:12,cols:12,cell:7,gap:.6,neutral:true,vals:(i,j)=>vis(xt(t,i,j)),s:st,n:st,badge:k<2,
        label:k===0?'x₀':k===4?'x₁₀₀₀ (ruído)':'x'+String(t).replace(/\d/g,c=>'₀₁₂₃₄₅₆₇₈₉'[c]), dims:'√ᾱ = '+String((Math.round(Math.sqrt(ABAR[t])*1000)/1000).toFixed(3)).replace('.',','), ly:20});
      if (k<4){
        s += D.edge([[GX[k]+95,90],[GX[k+1]-5,90]],{s:1,n:1,dash:true,label:k===0?`q(${sb('x','t')} | ${sb('x','t−1')})`:'q',lx:(GX[k]+GX[k+1]+91)/2,ly:82});
        s += D.edge([[GX[k+1]-5,132],[GX[k]+95,132]],{s:5,n:5,label:k===0?`${sb('p','θ')}(${sb('x','t−1')} | ${sb('x','t')})`:sb('p','θ'),lx:(GX[k]+GX[k+1]+91)/2,ly:150});
      }
    });
    s += D.scan({x0:37,y0:59,dx:190,dy:0,nx:5,ny:1,w:97,h:97,ms:700,s:1,n:1});
    s += D.txt(165,112,'…',{c:'t1',s:1,n:1,size:14});
    /* treino */
    s += D.plate({x:14,y:226,w:318,h:278,label:'TREINO · ALGORITMO 1',s:2,n:2,hot:[2,4]}) + bd(20,232,2,2);
    s += D.box({x:120,y:246,w:88,h:22,t:'t ~ U{1, …, T}',fs:11,s:2,n:2,badge:false});
    s += D.grid({x:36,y:276,rows:8,cols:8,cell:5,gap:.5,neutral:true,vals:(i,j)=>vis(X0s[i][j]),s:2,n:2,badge:false});
    s += D.txt(58,332,'x₀',{c:'tx',s:2,n:2,size:14});
    s += D.grid({x:36,y:346,rows:8,cols:8,cell:5,gap:.5,neutral:true,vals:(i,j)=>vis(EPSs[i][j]*.8),s:2,n:2,badge:false});
    s += D.txt(88,404,'ε ~ N(0, I)',{c:'tm',a:'start',s:2,n:2,hot:[2,4],size:10.5});
    s += D.edge([[82,298],[117,298]],{s:2,n:2});
    s += D.edge([[82,368],[117,368]],{s:2,n:2});
    s += D.op({x:130,y:298,t:'×',s:2,n:2}) + D.txt(130,281,'√'+sb('ᾱ','t'),{c:'tm',s:2,n:2,hot:[2],size:11});
    s += D.op({x:130,y:368,t:'×',s:2,n:2}) + D.txt(152,392,'√(1 − '+sb('ᾱ','t')+')',{c:'tm',a:'start',s:2,n:2,hot:[2],size:11});
    s += D.edge([[143,298],[196,298],[196,320]],{s:2,n:2,r:6});
    s += D.edge([[143,368],[196,368],[196,346]],{s:2,n:2,r:6});
    s += D.op({x:196,y:333,t:'+',s:2,n:2});
    s += D.edge([[209,333],[220,333]],{s:2,n:2});
    s += `<g id="ddpmTrain">${D.grid({x:222,y:311,rows:8,cols:8,cell:5,gap:.5,neutral:true,vals:(i,j)=>vis(Math.sqrt(ABAR[400])*X0s[i][j]+Math.sqrt(1-ABAR[400])*EPSs[i][j]),s:2,n:2,badge:false})}</g>`;
    s += `<text id="ddpmTt" class="tm lbl" x="244" y="368" text-anchor="middle" ${D.dat({s:2,n:2,hot:[2]})}>xₜ · t = 400</text>`;
    s += D.edge([[266,333],[300,333],[300,301],[348,301]],{s:3,n:3,r:6});
    s += D.edge([[208,257],[350,257]],{s:3,n:3});
    s += D.edge([[58,392],[58,478],[370,478]],{s:4,n:4,r:8,label:'ε (alvo)',lx:120,ly:472});
    /* rede ε_θ */
    s += D.plate({x:344,y:226,w:318,h:278,label:'REDE DE RUÍDO · U-NET',s:3,n:3,hot:[3]}) + bd(350,232,3,3);
    s += D.box({x:350,y:245,w:118,h:24,t:'embedding senoidal de t',fs:10.5,s:3,n:3,c:'gold',badge:false});
    s += D.txt(478,262,'somado em cada bloco residual',{c:'t2',a:'start',s:3,n:3,size:10.5});
    s += D.edge([[400,269],[400,290]],{s:3,n:3,dash:true});
    const UB = [[350,290,'32²'],[366,328,'16² · attn'],[382,366,'8²'],[445,400,'4²'],[508,366,'8²'],[524,328,'16² · attn'],[540,290,'32²']];
    UB.forEach((b,i)=>{ s += D.box({x:b[0],y:b[1],w:64,h:22,t:b[2],fs:10.5,s:3,n:3,badge:false,c:i===3?'dark':'',rx:5}); });
    s += D.edge([[398,312],[398,328]],{s:3,n:3,flow:false}) + D.edge([[414,350],[414,366]],{s:3,n:3,flow:false}) + D.edge([[420,388],[420,411],[445,411]],{s:3,n:3,flow:false,r:5});
    s += D.edge([[509,411],[534,411],[534,388]],{s:3,n:3,flow:false,r:5}) + D.edge([[550,366],[550,350]],{s:3,n:3,flow:false}) + D.edge([[566,328],[566,312]],{s:3,n:3,flow:false});
    s += D.edge([[414,301],[540,301]],{s:3,n:3,dash:true,flow:false}) + D.edge([[430,339],[524,339]],{s:3,n:3,dash:true,flow:false}) + D.edge([[446,377],[508,377]],{s:3,n:3,dash:true,flow:false});
    s += D.txt(477,296,'conexões de atalho',{c:'t2',s:3,n:3,size:10});
    s += D.txt(478,440,'2 blocos residuais por nível',{c:'t2',a:'end',s:3,n:3,size:10}) + D.txt(494,440,'35,7 M parâmetros',{c:'t2',a:'start',s:3,n:3,size:10});
    s += D.edge([[604,301],[614,301]],{s:3,n:3});
    s += D.grid({x:616,y:284,rows:8,cols:8,cell:4,gap:.4,neutral:true,vals:(i,j)=>vis(EPSs[i][j]*.8),s:3,n:3,badge:false});
    s += D.txt(634,278,'ε̂',{c:'tx',s:3,n:3,hot:[3],size:15});
    /* perda */
    s += D.edge([[634,321],[634,466],[602,466]],{s:4,n:4,r:8});
    s += D.box({x:370,y:452,w:232,h:38,t:`‖ε − ${sb('ε','θ')}(${sb('x','t')}, t)‖²`,m:true,fs:16,s:4,n:4,badge:false}) + bd(373,455,4,4);
    s += D.txt(608,500,sb('L','simple'),{c:'tm',a:'start',s:4,n:4,hot:[4],size:10.5});
    s += D.edge([[486,452],[486,424]],{s:4,n:4,grad:true,flow:2});
    /* amostragem */
    s += D.plate({x:672,y:226,w:274,h:278,label:'AMOSTRAGEM · ALGORITMO 2',s:6,n:6,hot:[6]}) + bd(678,232,6,6);
    s += D.grid({x:688,y:248,rows:8,cols:8,cell:5,gap:.5,neutral:true,vals:(i,j)=>vis(EPS[i+4][j+2]*.8),s:6,n:6,badge:false});
    s += D.txt(740,274,sb('x','T')+' ~ N(0, I)',{c:'tmb',a:'start',s:6,n:6,hot:[6],size:11.5});
    s += D.edge([[710,292],[710,312]],{s:6,n:6});
    s += D.edge([[650,301],[664,301],[664,340],[686,340]],{s:6,n:6,r:6,label:'ε̂',lx:656,ly:328,la:'end'});
    s += `<g class="bx soft" ${D.dat({s:6,n:6})}><rect x="686" y="312" width="248" height="104" rx="8"/></g>`;
    s += D.txt(698,331,'para t = T, …, 1:',{c:'tmb',a:'start',s:6,n:6,hot:[6],size:11.5});
    s += D.txt(698,351,'ε̂ = '+sb('ε','θ')+'('+sb('x','t')+', t)',{c:'t2',a:'start',s:6,n:6,size:11.5});
    s += D.txt(698,370,sb('x','t−1')+' = ('+sb('x','t')+' − '+sb('β','t')+' ε̂ / √(1 − '+sb('ᾱ','t')+')) / √'+sb('α','t'),{c:'t2',a:'start',s:6,n:6,size:11.5});
    s += D.txt(718,388,'+ '+sb('σ','t')+' z,   z ~ N(0, I) se t > 1',{c:'t2',a:'start',s:6,n:6,size:11.5});
    s += D.txt(698,406,'uma passada da rede por passo',{c:'t2',a:'start',s:6,n:6,size:10.5});
    s += D.edge([[724,416],[724,430]],{s:6,n:6});
    s += `<g id="ddpmSamp">${D.grid({x:694,y:432,rows:12,cols:12,cell:4.6,gap:.4,neutral:true,vals:(i,j)=>vis(X0[i][j]),s:6,n:6,badge:false})}</g>`;
    s += `<text id="ddpmSt" class="tmb lbl" x="768" y="458" ${D.dat({s:6,n:6,hot:[6]})}>t = 0</text>`;
    s += D.txt(768,476,'ruído → imagem',{c:'t2',a:'start',s:6,n:6,size:10.5});
    return s;
  },
  onStep:(k,svg)=>{ svg.querySelectorAll('rect.scan').forEach(r=>{ r.style.opacity = r.classList.contains('hot') ? '' : '0'; }); },
  tick:(t,k,svg)=>{
    if (k===2){ const g = svg.querySelector('#ddpmTrain'); if (!g) return; const ph = Math.floor(t/1300); if (g.__ph===ph) return; g.__ph = ph;
      const tt = [400,80,730,250,960,560,30,880][ph%8], a = Math.sqrt(ABAR[tt]), b = Math.sqrt(1-ABAR[tt]);
      g.querySelectorAll('rect.gc').forEach((r,idx)=>{ const i = Math.floor(idx/8), j = idx%8; r.style.transition = 'fill-opacity .5s'; r.style.fillOpacity = vis(a*X0s[i][j]+b*EPSs[i][j]).toFixed(2); });
      const tx = svg.querySelector('#ddpmTt'); if (tx) tx.textContent = 'xₜ · t = '+tt; }
    if (k===6){ const g = svg.querySelector('#ddpmSamp'); if (!g) return; const u = (t % 6000)/6000, tt = Math.max(0, Math.round(T*(1-Math.min(1,u/.8))));
      if (g.__t===tt) return; g.__t = tt;
      g.querySelectorAll('rect.gc').forEach((r,idx)=>{ const i = Math.floor(idx/12), j = idx%12; r.style.fillOpacity = vis(xt(tt,i,j)).toFixed(2); });
      const tx = svg.querySelector('#ddpmSt'); if (tx) tx.textContent = 't = '+tt; }
  },
  steps:[
    {t:'Dados', d:'$x_0\\sim q(x_0)$', cap:'O ponto de partida é uma imagem de treino <b>x<sub>0</sub></b>, com pixels escalados para [−1, 1]. No artigo: CIFAR-10 (32 × 32), CelebA-HQ e LSUN (256 × 256).',
      sym:[['x_0','imagem limpa'],['q(x_0)','distribuição dos dados']]},
    {t:'Difusão direta', d:'$q(x_t\\mid x_{t-1})$', cap:'O processo direto (forward process) é <b>fixo</b>, sem parâmetros: a cada passo o sinal é encolhido por √(1 − β<sub>t</sub>) e soma-se ruído gaussiano de variância β<sub>t</sub>. Com β crescendo linearmente de 10⁻⁴ a 0,02 em T = 1000 passos, x<sub>T</sub> é praticamente ruído puro. As cinco imagens acima foram calculadas com esse cronograma.',
      sym:[['\\beta_t','variância do ruído no passo t'],['T=1000','número de passos']], ex:'\\sqrt{\\bar\\alpha_{250}}\\approx0{,}72,\\quad\\sqrt{\\bar\\alpha_{1000}}\\approx0{,}006'},
    {t:'Atalho fechado', d:'$x_t=\\sqrt{\\bar\\alpha_t}x_0+\\sqrt{1-\\bar\\alpha_t}\\,\\varepsilon$', cap:'Como gaussianas compostas continuam gaussianas, dá para pular direto de x<sub>0</sub> para qualquer x<sub>t</sub> numa única conta, sem simular a cadeia. O treino (Algoritmo 1) sorteia uma imagem, um passo <b>t</b> uniforme e um ruído <b>ε</b>, e monta x<sub>t</sub>.',
      sym:[['\\bar\\alpha_t=\\prod_{s\\le t}(1-\\beta_s)','quanto do sinal resta'],['\\varepsilon\\sim\\mathcal{N}(0,I)','o ruído somado']], ex:'t=400:\\;x_t=0{,}44\\,x_0+0{,}90\\,\\varepsilon'},
    {t:'Rede ε_θ', d:'U-Net + embedding de $t$', cap:'Uma única rede serve para todos os passos: a U-Net <b>ε<sub>θ</sub>(x<sub>t</sub>, t)</b> recebe a imagem ruidosa e o índice t (codificado com a mesma senoide posicional do Transformer, somada em cada bloco residual) e devolve uma imagem do mesmo tamanho: sua estimativa do ruído. No CIFAR-10: resoluções 32² a 4², dois blocos residuais por resolução, autoatenção em 16² e 35,7 milhões de parâmetros.',
      sym:[['\\varepsilon_\\theta','previsor de ruído'],['t','nível de ruído, via embedding']]},
    {t:'Perda simples', d:'$\\|\\varepsilon-\\varepsilon_\\theta\\|^2$', cap:'O ELBO do processo reverso se reduz, com a parametrização por ruído, a um <b>erro quadrático</b> entre o ruído verdadeiro e o previsto; os autores descartam os pesos de cada t (L<sub>simple</sub>), o que piora a verossimilhança mas melhora a qualidade das amostras. Prever ε equivale a estimar o escore ∇ log q(x<sub>t</sub>), a ligação com os modelos de escore de Song e Ermon.',
      sym:[['L_{\\text{simple}}','perda usada no treino'],['\\nabla_x\\log q(x_t)','escore = −ε/√(1−ᾱ)']]},
    {t:'Processo reverso', d:'$p_\\theta(x_{t-1}\\mid x_t)$', cap:'Para passos pequenos, o reverso de cada passo também é aproximadamente gaussiano. O modelo usa variância fixa σ<sub>t</sub>² = β<sub>t</sub> e calcula a média a partir do ruído previsto: tira de x<sub>t</sub> a parte que a rede atribui ao ruído e reescala.',
      sym:[['\\mu_\\theta','média do passo reverso'],['\\sigma_t^2=\\beta_t','variância fixa']]},
    {t:'Amostragem', d:'de $x_T$ a $x_0$', cap:'Gerar (Algoritmo 2): sorteia-se <b>x<sub>T</sub> ~ N(0, I)</b> e aplica-se o passo reverso 1000 vezes, com um pouco de ruído novo a cada passo (lembra a dinâmica de Langevin). Resultado no CIFAR-10: FID 3,17 e Inception Score 9,46, melhor que a maioria dos GANs da época. O preço: 1000 passadas da rede por amostra.',
      sym:[['x_T\\sim\\mathcal{N}(0,I)','ponto de partida'],['\\text{FID}','distância de Fréchet (menor é melhor)']], ms:6000}
  ],
  fm:[
    {n:0, tex:'x_0\\sim q(x_0)', lbl:'dados, pixels escalados para [−1, 1]'},
    {n:1, tex:'q(x_t\\mid x_{t-1})=\\mathcal{N}\\big(\\sqrt{1-\\beta_t}\\,x_{t-1},\\,\\beta_tI\\big)', lbl:'passo direto: encolhe o sinal e soma ruído; β linear de 10⁻⁴ a 0,02'},
    {n:2, tex:'\\bar\\alpha_t=\\textstyle\\prod_{s=1}^{t}(1-\\beta_s)', lbl:'fração do sinal original que sobrevive até o passo t'},
    {n:2, tex:'x_t=\\sqrt{\\bar\\alpha_t}\\,x_0+\\sqrt{1-\\bar\\alpha_t}\\,\\varepsilon', lbl:'atalho fechado: q(xₜ | x₀) = N(√ᾱₜ x₀, (1 − ᾱₜ) I)', hot:[2,4]},
    {n:3, tex:'\\hat\\varepsilon=\\varepsilon_\\theta(x_t,t)', lbl:'U-Net compartilhada entre todos os passos; t entra por embedding senoidal'},
    {n:4, tex:'L_{\\text{simple}}=\\mathbb{E}_{t,x_0,\\varepsilon}\\big\\|\\varepsilon-\\varepsilon_\\theta(x_t,t)\\big\\|^2', lbl:'erro quadrático do ruído, t ~ U{1, …, T}'},
    {n:5, tex:'p_\\theta(x_{t-1}\\mid x_t)=\\mathcal{N}\\big(\\mu_\\theta(x_t,t),\\,\\sigma_t^2I\\big)', lbl:'passo reverso aprendido'},
    {n:5, tex:'\\mu_\\theta=\\tfrac{1}{\\sqrt{\\alpha_t}}\\Big(x_t-\\tfrac{\\beta_t}{\\sqrt{1-\\bar\\alpha_t}}\\,\\varepsilon_\\theta(x_t,t)\\Big)', lbl:'média reverso a partir do ruído previsto', hot:[5,6]},
    {n:6, tex:'x_{t-1}=\\mu_\\theta(x_t,t)+\\sigma_t z,\\quad z\\sim\\mathcal{N}(0,I)', lbl:'Algoritmo 2: do ruído puro até x₀ (z = 0 no último passo)'}
  ],
  charts:[
    {name:'Amostragem reversa 2D', prov:'calc', note:'O Algoritmo 2 rodando agora, com T = 1000 e o mesmo cronograma linear, sobre dados 2D em espiral (mistura de 64 gaussianas estreitas). No lugar da U-Net usa-se o <b>previsor de ruído ótimo</b>, calculado exatamente a partir do escore da mistura: ε*(x, t) = −√(1 − ᾱ<sub>t</sub>) ∇ log q<sub>t</sub>(x). As setas cinza mostram −ε*, a direção em que cada passo empurra os pontos. Passe o mouse para ler q<sub>t</sub>(x).',
      fn: api => {
        const {ctx, W, H} = api, r = api.rng(12), K = 64, s0 = .045, N = 520;
        const MU = Array.from({length:K},(_,k)=>{ const u = k/(K-1), th = Math.PI*(1+3*u), rr = .22+.72*u; return [rr*Math.cos(th), rr*Math.sin(th)]; });
        let P = [], tcur = T, hold = 0;
        const reset = ()=>{ P = Array.from({length:N},()=>[api.gauss(r), api.gauss(r)]); tcur = T; hold = 0; };
        reset();
        function eps(x, y, t){ const ab = ABAR[t], sa = Math.sqrt(ab), v = ab*s0*s0 + (1-ab); let mx = 0, my = 0, ws = 0, lmax = -1e300; const L = new Float64Array(K);
          for (let k=0;k<K;k++){ const dx = x-sa*MU[k][0], dy = y-sa*MU[k][1]; L[k] = -(dx*dx+dy*dy)/(2*v); if (L[k]>lmax) lmax = L[k]; }
          for (let k=0;k<K;k++){ const w = Math.exp(L[k]-lmax); ws += w; mx += w*sa*MU[k][0]; my += w*sa*MU[k][1]; }
          mx /= ws; my /= ws; const c = Math.sqrt(1-ab)/v; return [c*(x-mx), c*(y-my)]; }
        function dens(x, y, t){ const ab = ABAR[t], sa = Math.sqrt(ab), v = ab*s0*s0 + (1-ab); let q = 0; for (let k=0;k<K;k++){ const dx = x-sa*MU[k][0], dy = y-sa*MU[k][1]; q += Math.exp(-(dx*dx+dy*dy)/(2*v)); } return q/(K*2*Math.PI*v); }
        function step(){ if (tcur<=0) return; const t = tcur, b = BETA[t], a = 1-b, c = b/Math.sqrt(1-ABAR[t]);
          for (const p of P){ const e = eps(p[0], p[1], t); p[0] = (p[0]-c*e[0])/Math.sqrt(a); p[1] = (p[1]-c*e[1])/Math.sqrt(a); if (t>1){ p[0] += Math.sqrt(b)*api.gauss(r); p[1] += Math.sqrt(b)*api.gauss(r); } }
          tcur--; }
        const side = Math.min(H-26, W*.62), ox = 8, oy = 18, R = 2.6;
        const toPx = (x,y) => [ox+(x+R)/(2*R)*side, oy+(R-y)/(2*R)*side];
        const bx = ox+side+20, bw = W-bx-10;
        api.legend([{name:'amostras (partículas)', col:DL.SER[0], type:'dt'},{name:'dados (centros da mistura)', col:DL.TOK.t3, type:'dt'},{name:'direção −ε*', col:'#9aa7b5', type:'ln'}]);
        const rows = [1000,800,600,400,300,200,100,50,10,1].map(t=>[String(t), api.nf(Math.sqrt(ABAR[t]),4), api.nf(Math.sqrt(1-ABAR[t]),4), api.nf(BETA[t],5)]);
        api.table(['t','√ᾱₜ','√(1 − ᾱₜ)','βₜ'], rows);
        let hv = null;
        function draw(){
          api.clear();
          ctx.fillStyle = '#fbfcfd'; ctx.fillRect(ox, oy, side, side); ctx.strokeStyle = DL.TOK.axis; ctx.strokeRect(ox+.5, oy+.5, side-1, side-1);
          api.text('espaço dos dados (2D)', ox+side/2, 12, {align:'center', size:11, weight:700, col:DL.TOK.t1});
          const tv = Math.max(1, tcur);
          ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, side, side); ctx.clip();
          for (let i=0;i<11;i++) for (let j=0;j<11;j++){ const x = -R+(j+.5)/11*2*R, y = R-(i+.5)/11*2*R, e = eps(x, y, tv), m = Math.hypot(e[0],e[1]), L = Math.min(13, 6*m)/(m||1);
            const [px,py] = toPx(x,y); ctx.strokeStyle = 'rgba(138,150,163,.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(px,py); ctx.lineTo(px-e[0]*L, py+e[1]*L); ctx.stroke(); }
          MU.forEach(m=>{ const [px,py] = toPx(m[0],m[1]); ctx.fillStyle = 'rgba(138,150,163,.5)'; ctx.beginPath(); ctx.arc(px,py,2.2,0,7); ctx.fill(); });
          P.forEach(p=>{ const [px,py] = toPx(p[0],p[1]); ctx.fillStyle = 'rgba(47,109,181,.72)'; ctx.beginPath(); ctx.arc(px,py,1.9,0,7); ctx.fill(); });
          if (hv){ ctx.strokeStyle = DL.TOK.t1; ctx.beginPath(); ctx.arc(hv[0], hv[1], 6, 0, 7); ctx.stroke(); }
          ctx.restore();
          /* painel lateral: t, sinal e ruído */
          api.text('passo t', bx, 30, {size:10.5, weight:600}); api.text(String(tcur), bx, 56, {size:24, weight:700, col:DL.TOK.t1, mono:true});
          const sig = Math.sqrt(ABAR[tcur]), noi = Math.sqrt(1-ABAR[tcur]);
          [['√ᾱₜ (sinal)', sig, DL.SER[2]],['√(1 − ᾱₜ) (ruído)', noi, DL.SER[1]]].forEach((q,i)=>{ const y = 84+i*40; api.text(q[0], bx, y, {size:10.5}); ctx.fillStyle = '#eef2f6'; ctx.fillRect(bx, y+6, bw, 10); api.rbar(bx, y+6, Math.max(1,bw*q[1]), 10, q[2], true); api.text(api.nf(q[1],3), bx+bw, y, {size:10.5, weight:700, col:DL.TOK.t1, align:'right'}); });
          api.text(tcur>0 ? 'removendo ruído…' : 'x₀: amostras na espiral', bx, 176, {size:10.5, weight:700, col:DL.TOK.t1});
          api.text('1 passo = 1 avaliação de ε*', bx, 192, {size:10, col:DL.TOK.t2});
        }
        api.loop(t=>{
          if (api.STILL){ while (tcur>0) step(); draw(); return false; }
          if (tcur>0){ const n = tcur>500 ? 10 : tcur>150 ? 5 : 3; for (let q=0;q<n;q++) step(); }
          else if (++hold>150) reset();
          draw(); return true;
        });
        api.hover((x,y)=>{ if (x==null || x>ox+side || y<oy || y>oy+side){ hv = null; api.untip(); return; } hv = [x,y]; const X = -R+(x-ox)/side*2*R, Y = R-(y-oy)/side*2*R, tv = Math.max(1,tcur), e = eps(X, Y, tv);
          api.tip(`<b>t = ${tcur}</b> · x = (${api.nf(X,2)}; ${api.nf(Y,2)})<br>qₜ(x) = ${api.nf(dens(X,Y,tv),4)}<br>ε* = (${api.nf(e[0],2)}; ${api.nf(e[1],2)})`, x, y); });
        return {stop(){ tcur = 0; }};
      }},
    {name:'Cronograma de ruído', prov:'calc', note:'Coeficientes de x<sub>t</sub> = √ᾱ<sub>t</sub>·x<sub>0</sub> + √(1 − ᾱ<sub>t</sub>)·ε calculados com o cronograma linear do artigo (β de 10⁻⁴ a 0,02, T = 1000). Em tracejado, o cronograma cosseno proposto depois por Nichol e Dhariwal (2021), que destrói o sinal mais devagar no começo. As marcas correspondem às imagens do diagrama.',
      fn: api => {
        const ts = Array.from({length:101},(_,i)=>i*10), sc = .008, f = t=>Math.cos(((t/T)+sc)/(1+sc)*Math.PI/2)**2;
        return DL.C.lines({xmin:0, xmax:1000, ymin:0, ymax:1.05, xl:'passo t', yl:'coeficiente', xt:[0,250,500,750,1000], yt:[0,.25,.5,.75,1], yf:v=>api.nf(v,2), tf:v=>api.nf(v,3), endLabels:true,
          marks:[{x:100, label:'t = 100'},{x:250, label:'250'},{x:500, label:'500'}],
          series:[{name:'√ᾱ (sinal)', pts:ts.map(t=>[t, Math.sqrt(ABAR[t])]), col:DL.SER[0], ldy:7},{name:'√(1 − ᾱ) (ruído)', pts:ts.map(t=>[t, Math.sqrt(1-ABAR[t])]), col:DL.SER[1], ldy:8},{name:'√ᾱ cosseno', pts:ts.map(t=>[t, Math.sqrt(f(t)/f(0))]), col:DL.SER[2], dash:[6,4], ldy:-8}]})(api);
      }},
    {name:'FID · CIFAR-10', prov:'paper', note:'FID no CIFAR-10 sem condicionamento de classe (Tabela 1 de Ho et al., 2020); menor é melhor. O DDPM com L<sub>simple</sub> chegou a 3,17 (Inception Score 9,46 ± 0,11). Entre modelos condicionais, a tabela lista BigGAN (14,73) e StyleGAN2 + ADA (2,67). O mesmo modelo treinado no limite variacional completo (L) fica em 13,51: a perda simples é que dá a qualidade.',
      fn: api => DL.C.bars({cats:['Gated PixelCNN','PixelIQN','EBM','NCSNv2','NCSN','SNGAN','SNGAN-DDLS','DDPM (limite L)','StyleGAN2 + ADA','DDPM (L simple)'], series:[{name:'FID (menor é melhor)', vals:[65.93,49.46,38.2,31.75,25.32,21.7,15.42,13.51,3.26,3.17]}], dec:2, min:0, max:72, hl:[7,9], xl:'FID no CIFAR-10, sem condicionamento (menor é melhor)', catHead:'Modelo', fmt:v=>api.nf(v, String(v).includes('.')?String(v).split('.')[1].length:0)})(api)}
  ],
  cards:{
    oque:'Modelo gerativo que aprende a <b>inverter um processo de difusão</b>: o processo direto adiciona ruído gaussiano em T passos até destruir a imagem; uma rede aprende a prever o ruído de cada passo e, partindo de ruído puro, a cadeia reversa gera amostras.',
    intuicao:'Esculpir em vez de pintar: começa-se de um bloco de ruído e, em cada passo, a rede responde “que parte disto é ruído?”. Remover um pouco de ruído de cada vez é uma tarefa fácil e local; mil tarefas fáceis em sequência produzem uma imagem inteira.',
    quando:'Geração de imagens, vídeo, áudio e moléculas com alta fidelidade e diversidade; edição, inpainting e super-resolução; geração condicionada a texto (Imagen, DALL·E 2, Stable Diffusion, que roda a difusão no espaço latente de um autoencoder).',
    limite:'Amostragem lenta (1000 avaliações da rede no DDPM original; DDIM e solvers de EDO reduzem para dezenas), verossimilhança pior que modelos autorregressivos na época e alto custo de treino.',
    custo:'CIFAR-10: 35,7 M parâmetros, 800 mil passos com lote 128 em TPU v3-8 (10,6 h); amostrar 256 imagens leva 17 s. Treino barato por passo (uma passada com t sorteado); inferência cara (T passadas).'
  },
  refs:[
    {k:'paper', t:'Ho, J.; Jain, A.; Abbeel, P. (2020). Denoising diffusion probabilistic models. NeurIPS 33. arXiv:2006.11239.', u:'https://arxiv.org/abs/2006.11239'},
    {k:'paper', t:'Sohl-Dickstein, J.; Weiss, E. A.; Maheswaranathan, N.; Ganguli, S. (2015). Deep unsupervised learning using nonequilibrium thermodynamics. ICML 2015. arXiv:1503.03585.', u:'https://arxiv.org/abs/1503.03585'},
    {k:'paper', t:'Song, Y.; Ermon, S. (2019). Generative modeling by estimating gradients of the data distribution. NeurIPS 32. arXiv:1907.05600.', u:'https://arxiv.org/abs/1907.05600'},
    {k:'paper', t:'Nichol, A.; Dhariwal, P. (2021). Improved denoising diffusion probabilistic models. ICML 2021. arXiv:2102.09672.', u:'https://arxiv.org/abs/2102.09672'},
    {k:'paper', t:'Song, J.; Meng, C.; Ermon, S. (2020). Denoising diffusion implicit models (DDIM). ICLR 2021. arXiv:2010.02502.', u:'https://arxiv.org/abs/2010.02502'},
    {k:'paper', t:'Rombach, R.; Blattmann, A.; Lorenz, D.; Esser, P.; Ommer, B. (2021). High-resolution image synthesis with latent diffusion models. CVPR 2022. arXiv:2112.10752.', u:'https://arxiv.org/abs/2112.10752'},
    {k:'read', t:'Weng, L. (2021). What are diffusion models? (Lil’Log).', u:'https://lilianweng.github.io/posts/2021-07-11-diffusion-models/'},
    {k:'soft', t:'Código oficial do DDPM (TensorFlow) — hojonathanho/diffusion.', u:'https://github.com/hojonathanho/diffusion'}
  ],
  books:[['prince','Cap. 18 — Diffusion models'],['bishop','Cap. 20 — Diffusion Models'],['foster','Cap. 8 — Diffusion Models'],['murphy2','Cap. 25 — Diffusion models'],['geron','Cap. 17 — Autoencoders, GANs and Diffusion Models']]
});
})();
