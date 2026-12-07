/* Autoencoder profundo — Hinton & Salakhutdinov (2006), Science 313(5786), 504–507.
   Diagrama: 784-1000-500-250-30 com decodificador espelhado, pilha de RBMs e desdobramento.
   Gráficos: códigos 2D (ilustração da Fig. 3), treino ao vivo com código de 1 dimensão (cálculo) e erros da Fig. 2 (artigo). */
(function(){
/* dígito desenhado por traços: intensidade = gaussiana da distância ao traço */
const STROKES3 = [[[.26,.2],[.45,.11],[.66,.15],[.74,.29],[.63,.43],[.45,.48]],[[.45,.48],[.66,.53],[.76,.67],[.7,.83],[.48,.9],[.25,.82]]];
function segD(px,py,a,b){ const vx=b[0]-a[0], vy=b[1]-a[1], L=vx*vx+vy*vy; let t = L? ((px-a[0])*vx+(py-a[1])*vy)/L : 0; t = Math.max(0,Math.min(1,t)); const dx=px-(a[0]+t*vx), dy=py-(a[1]+t*vy); return Math.sqrt(dx*dx+dy*dy); }
function glyph(strokes, n, w){ const out = []; for (let i=0;i<n;i++){ const row = []; for (let j=0;j<n;j++){ const px=(j+.5)/n, py=(i+.5)/n; let d = 9; strokes.forEach(s=>{ for (let k=0;k<s.length-1;k++) d = Math.min(d, segD(px,py,s[k],s[k+1])); }); row.push(Math.exp(-d*d/(2*w*w))); } out.push(row); } return out; }
const IMG = glyph(STROKES3, 14, .055), REC = glyph(STROKES3, 14, .075).map(r=>r.map(v=>.86*v));
const sr = (()=>{ let s = 7; return ()=>{ s = (s*1664525+1013904223)>>>0; return s/4294967296; }; })();
const ACT = n => Array.from({length:n},()=>.12+.85*sr()*sr());

DL.model({
  id:'autoencoder', name:'Autoencoder', full:'Autoencoder profundo com pré-treino por RBMs', year:2006,
  authors:'Geoffrey E. Hinton & Ruslan R. Salakhutdinov', venue:'Science 313(5786)',
  fam:'gen', tipo:'rep', apps:['vis','tab'], parent:'mlp',
  summary:'Uma rede aprende a copiar a própria entrada passando por um gargalo estreito. Para reconstruir bem, o código do meio precisa capturar a estrutura dos dados: é uma generalização não linear do PCA. O artigo de 2006 mostrou como treinar redes profundas assim, pré-treinando camada por camada.',
  diaTitle:'codificador 784-1000-500-250-30, decodificador espelhado e pré-treino por RBMs',
  vb:'0 0 960 470',
  legend:['box','edge','grad'],
  diagram: D => {
    const yc = 178;
    const col = (x, n, h, vals, o) => {         /* camada como coluna de unidades */
      const y = yc-h/2, ch = h/n; let r = '';
      for (let i=0;i<n;i++) r += `<rect class="gc" x="${x}" y="${(y+i*ch+.6).toFixed(1)}" width="24" height="${(ch-1.2).toFixed(1)}" rx="1.5" fill="var(--bc)" fill-opacity="${(.08+.8*vals[i]).toFixed(2)}"/>`;
      return `<g class="grd" ${D.dat(o)}><rect class="gf" x="${x-2}" y="${y-2}" width="28" height="${h+4}" rx="3"/>${r}</g>`;
    };
    const trap = (x1, h1, x2, h2, lab, o) => {   /* matriz de pesos entre duas camadas */
      const a = yc-h1/2, b = yc+h1/2, c = yc-h2/2, d = yc+h2/2;
      let ln = '';
      for (let i=0;i<5;i++) for (let j=0;j<5;j++){ if ((i+j)%2) continue; ln += `<line x1="${x1}" y1="${(a+(i+.5)/5*(b-a)).toFixed(1)}" x2="${x2}" y2="${(c+(j+.5)/5*(d-c)).toFixed(1)}"/>`; }
      return `<g class="bx" ${D.dat(o)}><path class="sh" d="M${x1} ${a} L${x2} ${c} L${x2} ${d} L${x1} ${b} Z" style="fill-opacity:.55"/></g><g class="dn" ${D.dat(o)}>${ln}</g>${D.txt((x1+x2)/2, yc+5, lab, Object.assign({c:'tx', size:15}, o, {hot:o.hot||[o.n]}))}`;
    };
    const X = [170,238,306,374,442,510,578], H = [228,160,110,46,110,160,228], NU = [1000,500,250,30,250,500,1000];
    const VALS = [ACT(19), ACT(13), ACT(9), [.9,.35,.7,.15], ACT(9), ACT(13), ACT(19)];
    const badge = (x, y, n, o) => `<g ${D.dat(Object.assign({}, o, {hot:[]}))}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    let s = '';
    /* codificador e decodificador */
    s += D.plate({x:136,y:36,w:270,h:286,label:'CODIFICADOR  f',s:1,n:1,hot:[1]});
    s += D.plate({x:410,y:36,w:362,h:286,label:'DECODIFICADOR  g',s:3,n:3,hot:[3]});
    s += D.grid({x:28,y:yc-56,rows:14,cols:14,cell:7.4,gap:.6,neutral:true,vals:(i,j)=>IMG[i][j],s:0,n:0,label:'x',dims:'28 × 28 = 784',ly:20});
    s += D.scan({x0:28,y0:yc-56,dx:16,dy:16,nx:7,ny:7,w:15,h:15,ms:260,s:0,n:0});
    s += trap(140, 112, X[0], H[0], 'W₁', {s:1,n:1});
    s += trap(X[0]+24, H[0], X[1], H[1], 'W₂', {s:1,n:1});
    s += trap(X[1]+24, H[1], X[2], H[2], 'W₃', {s:1,n:1});
    s += trap(X[2]+24, H[2], X[3], H[3], 'W₄', {s:2,n:2});
    s += trap(X[3]+24, H[3], X[4], H[4], 'W₄′', {s:3,n:3});
    s += trap(X[4]+24, H[4], X[5], H[5], 'W₃′', {s:3,n:3});
    s += trap(X[5]+24, H[5], X[6], H[6], 'W₂′', {s:3,n:3});
    s += trap(X[6]+24, H[6], 648, 112, 'W₁′', {s:3,n:3});
    X.forEach((x,i)=>{
      const st = i<3 ? 1 : i===3 ? 2 : 3;
      s += col(x, VALS[i].length, H[i], VALS[i], {s:st,n:st,hot:i===3?[2,6]:[st]});
      s += D.txt(x+12, yc-H[i]/2-9, String(NU[i]), {c:'tmb',s:st,n:st,hot:[st],size:11.5});
    });
    s += badge(X[0]-4, yc-H[0]/2+2, 1, {s:1,n:1}) + badge(X[3]-4, yc-H[3]/2+2, 2, {s:2,n:2}) + badge(X[4]-4, yc-H[4]/2+2, 3, {s:3,n:3});
    s += D.txt(X[3]+12, yc+H[3]/2+16, 'linear', {c:'t2',s:2,n:2,hot:[2],size:10.5});
    s += D.txt(X[0]+12, yc+H[0]/2+15, 'logística', {c:'t2',s:1,n:1,size:10.5});
    s += D.txt(X[6]+12, yc+H[6]/2+15, 'logística', {c:'t2',s:3,n:3,size:10.5});
    s += D.grid({x:650,y:yc-56,rows:14,cols:14,cell:7.4,gap:.6,neutral:true,vals:(i,j)=>REC[i][j],s:3,n:3,badge:false,label:'x̂',dims:'reconstrução 784',ly:20});
    /* gargalo */
    s += D.brace({x1:X[3]-8, x2:X[3]+32, y:yc+H[3]/2+26, label:'', s:2, n:2});
    s += D.txt(X[3]+12, yc+H[3]/2+58, 'código z ∈ ℝ³⁰', {c:'tmb',s:2,n:2,hot:[2]});
    s += D.txt(X[3]+12, yc+H[3]/2+73, '784 / 30 ≈ 26× menor', {c:'t2',s:2,n:2,hot:[2],size:10.5});
    /* perda */
    s += D.edge([[764,yc],[796,yc]],{s:4,n:4,label:'x̂',lx:780,ly:yc-7});
    s += D.edge([[82,yc-74],[82,18],[920,18],[920,yc-30]],{s:4,n:4,dash:true,label:'alvo = a própria entrada x',lx:850,ly:32});
    s += D.box({x:796,y:yc-30,w:144,h:60,t:'ℒ(x, x̂)',sub:'entropia cruzada',m:true,s:4,n:4,fs:19,badge:false}) + badge(799,yc-27,4,{s:4,n:4});
    s += D.txt(868,yc+50,'ou erro quadrático',{c:'t2',s:4,n:4,size:10.5});
    s += D.edge([[868,yc+60],[868,333],[60,333]],{s:6,n:6,grad:true,flow:3,r:8});
    s += D.txt(940,346,'∂ℒ/∂θ volta por toda a rede',{c:'tm',s:6,n:6,hot:[6],size:10.5,a:'end'});
    /* pré-treino: pilha de RBMs */
    s += D.plate({x:14,y:350,w:516,h:106,label:'PRÉ-TREINO GULOSO · PILHA DE RBMs',s:5,n:5,hot:[5]});
    s += badge(20,356,5,{s:5,n:5});
    const R = [[784,1000,'W₁'],[1000,500,'W₂'],[500,250,'W₃'],[250,30,'W₄']], wv = u => 16+u/1000*66;
    R.forEach((r,i)=>{
      const cx = 78+i*126, o = {s:5,n:5};
      s += `<g class="bx" ${D.dat(o)}><rect x="${cx-wv(r[0])/2}" y="424" width="${wv(r[0])}" height="15" rx="3"/></g>`;
      s += `<g class="bx" ${D.dat(o)}><rect x="${cx-wv(r[1])/2}" y="378" width="${wv(r[1])}" height="15" rx="3"/></g>`;
      s += D.txt(cx, 435, String(r[0]), {c:'tm',s:5,n:5,size:10});
      s += D.txt(cx, 389, String(r[1]), {c:'tm',s:5,n:5,size:10});
      s += D.edge([[cx-6,422],[cx-6,396]],{s:5,n:5,flow:1});
      s += D.edge([[cx+6,396],[cx+6,422]],{s:5,n:5,flow:1});
      s += D.txt(cx+16, 413, r[2], {c:'tx',a:'start',s:5,n:5,hot:[5],size:13});
      if (i<3) s += D.edge([[cx+wv(r[1])/2+4,385],[cx+126-wv(R[i+1][0])/2-4,431]],{s:5,n:5,curve:.5,dash:true});
    });
    s += D.txt(160,372,'h de uma RBM vira o “dado” da seguinte',{c:'t2',a:'start',s:5,n:5,size:10.5});
    /* desdobrar e ajustar */
    s += D.plate({x:546,y:350,w:400,h:106,label:'DESDOBRAR E AJUSTAR',s:6,n:6,hot:[6]});
    s += badge(552,356,6,{s:6,n:6});
    s += D.tokens({x:560,y:372,words:['W₁','W₂','W₃','W₄'],w:40,h:24,gap:4,s:6,n:6});
    s += D.tokens({x:752,y:372,words:['W₄ᵀ','W₃ᵀ','W₂ᵀ','W₁ᵀ'],w:40,h:24,gap:4,s:6,n:6});
    s += D.txt(738,389,'→',{c:'t1',s:6,n:6,size:15});
    s += D.txt(560,418,'o decodificador começa com as transpostas: W′ = Wᵀ',{c:'t2',a:'start',s:6,n:6,size:11});
    s += D.txt(560,436,'depois a retropropagação ajusta tudo junto (W′ = Wᵀ + ε)',{c:'t2',a:'start',s:6,n:6,hot:[6],size:11});
    return s;
  },
  steps:[
    {t:'Entrada', d:'imagem $x\\in[0,1]^{784}$', cap:'Cada imagem de dígito (MNIST, 28 × 28) vira um vetor <b>x</b> de 784 intensidades entre 0 e 1. O autoencoder (autoencoder) não usa rótulo nenhum: o próprio x será o alvo.',
      sym:[['x\\in[0,1]^{784}','pixels da imagem'],['\\text{MNIST}','60 mil dígitos de treino']]},
    {t:'Codificador', d:'$784\\to1000\\to500\\to250$', cap:'O codificador (encoder) aplica três camadas logísticas: <b>h = σ(W h + b)</b>. A primeira é até maior que a entrada (1000 unidades); depois a rede afunila, forçando a informação a se reorganizar em menos números.',
      sym:[['W_1\\in\\mathbb{R}^{1000\\times784}','784 mil pesos só na 1ª camada'],['\\sigma','sigmoide logística']], ex:'h^{(1)}_j=\\sigma(0{,}8)\\approx0{,}69'},
    {t:'Código', d:'gargalo $z\\in\\mathbb{R}^{30}$', cap:'No meio fica o <b>código</b> (code): 30 unidades <b>lineares</b>, 26 vezes menos números que a imagem. Tudo o que o decodificador souber sobre a imagem terá de passar por aqui; por isso o código aprende os fatores que mais explicam os dados (traço, inclinação, forma).',
      sym:[['z=f(x)','representação compacta'],['30\\ll784','gargalo (bottleneck)']], ex:'\\tfrac{784}{30}\\approx26\\times\\text{ menos números}'},
    {t:'Decodificador', d:'$30\\to250\\to500\\to1000\\to784$', cap:'O decodificador (decoder) é o espelho do codificador e devolve uma imagem <b>x̂ = g(z)</b> com saídas logísticas entre 0 e 1. A reconstrução é um pouco mais borrada que o original: o que se perdeu no gargalo era o detalhe menos informativo.',
      sym:[['g=f^{-1}\\text{ aproximada}','decodificador'],['\\hat x\\in(0,1)^{784}','intensidades previstas']]},
    {t:'Perda', d:'reconstrução $\\mathcal{L}(x,\\hat x)$', cap:'A perda compara a entrada com a reconstrução pixel a pixel. Para intensidades entre 0 e 1 o artigo usa a <b>entropia cruzada</b>; o erro quadrático também é comum. Minimizar essa perda é aprender uma compressão com perdas feita sob medida para os dados.',
      sym:[['\\mathcal{L}','erro de reconstrução'],['x_i\\log\\hat x_i','termo de entropia cruzada']], ex:'x_i=1,\\;\\hat x_i=0{,}9\\Rightarrow-\\log0{,}9\\approx0{,}105'},
    {t:'Pré-treino', d:'pilha de RBMs', cap:'O problema de 2006: retropropagação a partir de pesos aleatórios num autoencoder tão profundo travava (no conjunto de curvas, a rede reconstruía só a média dos dados). A solução foi o <b>pré-treino guloso</b>: treinar uma máquina de Boltzmann restrita (RBM) por vez, cada uma modelando as ativações da anterior, com divergência contrastiva.',
      sym:[['E(v,h)','energia da RBM'],['\\text{CD}_1','divergência contrastiva, 1 passo'],['\\langle vh^\\top\\rangle','correlação média']]},
    {t:'Ajuste fino', d:'desdobrar e retropropagar', cap:'As RBMs são <b>desdobradas</b> (unrolled) num autoencoder: o codificador usa W₁…W₄ e o decodificador começa com as transpostas. Depois a retropropagação ajusta todos os pesos para minimizar o erro de reconstrução. Hoje, com ReLU, boas inicializações e normalização, o pré-treino costuma ser dispensável, mas a ideia do gargalo continua central.',
      sym:[['W\'_l=W_l^{\\top}','inicialização do decodificador'],['\\eta','taxa de aprendizado']], ms:5200}
  ],
  fm:[
    {n:0, tex:'x\\in[0,1]^{784}', lbl:'a entrada também é o alvo: aprendizado não supervisionado'},
    {n:1, tex:'h^{(l)}=\\sigma\\big(W_l\\,h^{(l-1)}+b_l\\big)', lbl:'camadas logísticas do codificador, l = 1, 2, 3 (1000, 500 e 250 unidades)'},
    {n:2, tex:'z=f_\\phi(x)=W_4\\,h^{(3)}+b_4\\in\\mathbb{R}^{30}', lbl:'código linear no gargalo'},
    {n:3, tex:'\\hat x=g_\\theta(z)=\\sigma\\big(W\'_1\\cdots\\sigma(W\'_4 z)\\big)', lbl:'decodificador espelhado (vieses omitidos)'},
    {n:4, tex:'\\mathcal{L}(x,\\hat x)=-\\textstyle\\sum_{i=1}^{784}\\ell_i', lbl:'perda de reconstrução: soma sobre os 784 pixels', hot:[4,6]},
    {n:4, tex:'\\ell_i=x_i\\log\\hat x_i+(1-x_i)\\log(1-\\hat x_i)', lbl:'entropia cruzada de cada pixel (intensidades em [0, 1])'},
    {n:5, tex:'E(v,h)=-b^{\\top}v-c^{\\top}h-v^{\\top}Wh', lbl:'energia da RBM: unidades visíveis v, ocultas h'},
    {n:5, tex:'\\Delta W=\\varepsilon\\big(\\langle vh^{\\top}\\rangle_{\\text{dados}}-\\langle vh^{\\top}\\rangle_{\\text{rec}}\\big)', lbl:'regra da divergência contrastiva (CD-1)'},
    {n:6, tex:'\\min_W\\lVert X-XWW^{\\top}\\rVert^2\\Rightarrow\\text{PCA}', lbl:'caso linear: o ótimo gera o subespaço do PCA (Baldi e Hornik, 1989); as camadas não lineares é que vão além'}
  ],
  onStep:(k,svg)=>{ svg.querySelectorAll('rect.scan').forEach(r=>{ r.style.opacity = r.classList.contains('hot') ? '' : '0'; }); },
  charts:[
    {name:'Códigos 2D', prov:'sim', note:'<b>Ilustração</b> inspirada na Fig. 3 do artigo: lá, os dois primeiros componentes do PCA (esquerda) misturam os dez dígitos, enquanto um autoencoder 784-1000-500-250-2 (direita) os separa em braços quase disjuntos. Aqui as nuvens são sintéticas (não são os dados do MNIST). Passe o mouse para ver a classe.',
      fn: api => {
        const {ctx, W, H} = api, r = api.rng(21), N = 26, G = 10;
        const pal = ['#2f6db5','#e0891f','#0f9d8a','#7a5bd6','#c2416b','#5f6b78','#9a7420','#2a8bb0','#8a5cc7','#13917f'];
        const P = [], A = [];
        for (let c=0;c<G;c++){ const ang = c/G*2*Math.PI + .2, cx = Math.cos(ang)*.32, cy = Math.sin(ang)*.32;
          for (let i=0;i<N;i++){
            P.push([cx*.55 + api.gauss(r)*.24, cy*.55 + api.gauss(r)*.2, c]);
            const t = Math.pow(r(), .8), rad = .12 + .78*t; const a2 = ang + api.gauss(r)*.07 + t*.18;
            A.push([Math.cos(a2)*rad, Math.sin(a2)*rad, c]); } }
        const pw = (W-24)/2, side = Math.min(pw, H-40), y0 = 26, xs = [8, 16+pw];
        api.legend(pal.map((c,i)=>({name:'dígito '+i, col:c, type:'dt'})));
        api.table(['dígito','PCA x','PCA y','AE x','AE y'], P.map((p,i)=>[String(p[2]), api.nf(p[0],2), api.nf(p[1],2), api.nf(A[i][0],2), api.nf(A[i][1],2)]));
        const t0 = api.now(); let hv = null; const geo = [];
        const toPx = (panel, v) => [xs[panel] + (pw-side)/2 + (v[0]+1.05)/2.1*side, y0 + (1.05-v[1])/2.1*side];
        function draw(){
          const t = (api.now()-t0)/1800; api.clear(); geo.length = 0;
          ['PCA · 2 primeiros componentes','autoencoder 784-1000-500-250-2'].forEach((ttl,k)=>{ api.text(ttl, xs[k]+pw/2, 14, {align:'center', size:11, col:DL.TOK.t1, weight:700});
            ctx.strokeStyle = DL.TOK.axis; ctx.lineWidth = 1; ctx.strokeRect(xs[k]+(pw-side)/2+.5, y0+.5, side-1, side-1); });
          [P, A].forEach((S,k)=>S.forEach((p,i)=>{ const q = api.ease((t - (i%N)/N*.5)*1.6); if (q<=0) return; const [x,y] = toPx(k, [p[0]*q, p[1]*q]); ctx.globalAlpha = hv && hv.c!==p[2] ? .18 : .9; api.dot(x, y, 2.6, pal[p[2]]); ctx.globalAlpha = 1; geo.push({x,y,c:p[2],k}); }));
          if (t>1.3){ for (let c=0;c<G;c++){ const ang = c/G*2*Math.PI+.2+.09; const [x,y] = toPx(1, [Math.cos(ang)*.98, Math.sin(ang)*.98]); api.text(String(c), x, y+4, {align:'center', size:11, col:DL.TOK.t1, weight:700}); } }
          return t < 1.6 || hv;
        }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null){ hv = null; draw(); api.untip(); return; } let b = null, bd = 100; geo.forEach(g=>{ const d = (g.x-x)**2+(g.y-y)**2; if (d<bd){ bd = d; b = g; } }); hv = b; draw(); if (b) api.tip(`<b>dígito ${b.c}</b><br>${b.k?'código do autoencoder':'projeção do PCA'}`, x, y); else api.untip(); });
        return {};
      }},
    {name:'Treino ao vivo · código 1D', prov:'calc', note:'Os pontos estão sobre uma curva em ferradura no plano (dimensão intrínseca 1). Um autoencoder <b>2 → 16 → 1 → 16 → 2</b> (tanh, código linear de 1 número, Adam) treina agora no navegador. A linha laranja é o PCA com 1 componente: só consegue projetar numa reta. A curva azul é a variedade que o decodificador aprendeu, g(z) para todos os z; à direita, o erro quadrático médio dos dois.',
      fn: api => {
        const {ctx, W, H} = api, r = api.rng(7), N = 140, X = [];
        for (let i=0;i<N;i++){ const th = (.18 + 1.64*i/(N-1))*Math.PI; X.push([Math.cos(th) + .035*api.gauss(r), .75*Math.sin(th) + .035*api.gauss(r)]); }
        const mx = X.reduce((a,p)=>a+p[0],0)/N, my = X.reduce((a,p)=>a+p[1],0)/N; X.forEach(p=>{ p[0]-=mx; p[1]-=my; });
        /* PCA 1D: autovetor principal da covariância 2×2 */
        let sxx=0, syy=0, sxy=0; X.forEach(p=>{ sxx+=p[0]*p[0]; syy+=p[1]*p[1]; sxy+=p[0]*p[1]; });
        const ang = .5*Math.atan2(2*sxy, sxx-syy), v = [Math.cos(ang), Math.sin(ang)];
        const PX = X.map(p=>{ const s = p[0]*v[0]+p[1]*v[1]; return [s*v[0], s*v[1]]; });
        const pcaMSE = X.reduce((a,p,i)=>a+(p[0]-PX[i][0])**2+(p[1]-PX[i][1])**2,0)/N;
        const S = [2,16,1,16,2], tanhL = [true,false,true,false];
        const Wt = [], B = [], mW = [], vW = [], mB = [], vB = [];
        for (let l=0;l<4;l++){ const n = S[l+1]*S[l]; Wt.push(Float64Array.from({length:n},()=>api.gauss(r)*Math.sqrt(1/S[l])*(l===0||l===2?1.6:1))); B.push(new Float64Array(S[l+1])); mW.push(new Float64Array(n)); vW.push(new Float64Array(n)); mB.push(new Float64Array(S[l+1])); vB.push(new Float64Array(S[l+1])); }
        function layer(l, a){ const o = new Float64Array(S[l+1]); for (let j=0;j<S[l+1];j++){ let z = B[l][j]; for (let i=0;i<S[l];i++) z += Wt[l][j*S[l]+i]*a[i]; o[j] = tanhL[l] ? Math.tanh(z) : z; } return o; }
        function fwd(x, acts){ let a = x; if (acts) acts[0] = a; for (let l=0;l<4;l++){ a = layer(l, a); if (acts) acts[l+1] = a; } return a; }
        const dec = z => layer(3, layer(2, [z]));
        let it = 0; const MAX = 2400, LOSS = []; let cur = 1, zr = [-1,1];
        function trainStep(){
          const gW = Wt.map(w=>new Float64Array(w.length)), gB = B.map(b=>new Float64Array(b.length)); let loss = 0, zmin = 1e9, zmax = -1e9; const acts = [];
          for (let s=0;s<N;s++){
            const out = fwd(X[s], acts); const z = acts[2][0]; zmin = Math.min(zmin,z); zmax = Math.max(zmax,z);
            let d = new Float64Array([2*(out[0]-X[s][0])/N, 2*(out[1]-X[s][1])/N]); loss += (out[0]-X[s][0])**2+(out[1]-X[s][1])**2;
            for (let l=3;l>=0;l--){ const a = acts[l]; for (let j=0;j<S[l+1];j++){ gB[l][j] += d[j]; for (let i=0;i<S[l];i++) gW[l][j*S[l]+i] += d[j]*a[i]; }
              if (l>0){ const nd = new Float64Array(S[l]); for (let i=0;i<S[l];i++){ let q = 0; for (let j=0;j<S[l+1];j++) q += Wt[l][j*S[l]+i]*d[j]; nd[i] = tanhL[l-1] ? q*(1-a[i]*a[i]) : q; } d = nd; } }
          }
          it++; const lr = .01;
          for (let l=0;l<4;l++) for (const [P_,G_,M,V] of [[Wt[l],gW[l],mW[l],vW[l]],[B[l],gB[l],mB[l],vB[l]]]) for (let q=0;q<P_.length;q++){ const g = G_[q]; M[q] = .9*M[q]+.1*g; V[q] = .999*V[q]+.001*g*g; P_[q] -= lr*(M[q]/(1-Math.pow(.9,it)))/(Math.sqrt(V[q]/(1-Math.pow(.999,it)))+1e-8); }
          cur = loss/N; LOSS.push([it, cur]); zr = [zmin, zmax];
        }
        const side = Math.min(H-34, W*.52), ox = 8, oy = 24, R = 1.25;
        const toPx = p => [ox + (p[0]+R)/(2*R)*side, oy + (R*.8-p[1])/(2*R)*side];
        const F = api.frame({l:ox+side+46, r:10, t:52, b:30, xmin:0, xmax:MAX, ymin:1e-3, ymax:2, ylog:true, xl:'iteração', xt:[0,1000,2000], yt:[1e-3,1e-2,1e-1,1], yf:v=>String(v).replace('.',',')});
        api.legend([{name:'dados', col:DL.TOK.t3, type:'dt'},{name:'autoencoder (código 1D)', col:DL.SER[0], type:'ln'},{name:'PCA, 1 componente', col:DL.SER[1], type:'ln'}]);
        api.table(['iteração','MSE autoencoder','MSE PCA'], []);
        let hov = null;
        function draw(){
          api.clear();
          ctx.strokeStyle = DL.TOK.axis; ctx.lineWidth = 1; ctx.strokeRect(ox+.5, oy+.5, side-1, side-1);
          api.text('espaço dos dados (2D)', ox+side/2, 14, {align:'center', size:11, col:DL.TOK.t1, weight:700});
          /* PCA: reta e projeções */
          ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, side, side); ctx.clip(); ctx.strokeStyle = DL.SER[1]; ctx.lineWidth = 1.6; ctx.setLineDash([5,4]); const a = toPx([-v[0]*1.3,-v[1]*1.3]), b = toPx([v[0]*1.3,v[1]*1.3]); ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.stroke(); ctx.restore();
          X.forEach((p,i)=>{ const [x,y] = toPx(p); api.dot(x, y, 2.4, '#9aa7b5'); });
          /* variedade aprendida g(z) */
          if (it>0){ ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, side, side); ctx.clip(); ctx.strokeStyle = DL.SER[0]; ctx.lineWidth = 2.4; ctx.beginPath(); for (let q=0;q<=300;q++){ const z = zr[0] + (zr[1]-zr[0])*q/300; const o = dec(z); const [x,y] = toPx(o); q?ctx.lineTo(x,y):ctx.moveTo(x,y); } ctx.stroke(); ctx.restore();
            for (let i=0;i<N;i+=7){ const o = fwd(X[i]); const [x1,y1] = toPx(X[i]), [x2,y2] = toPx(o); ctx.strokeStyle = 'rgba(47,109,181,.35)'; ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke(); } }
          F.draw(); api.text('erro quadrático médio (escala log)', F.x0-36, F.y0-12, {size:10.5, col:DL.TOK.t2, weight:600});
          ctx.save(); ctx.strokeStyle = DL.SER[1]; ctx.lineWidth = 2; ctx.setLineDash([5,4]); ctx.beginPath(); ctx.moveTo(F.x0, F.Y(pcaMSE)); ctx.lineTo(F.x1, F.Y(pcaMSE)); ctx.stroke(); ctx.restore();
          api.text('PCA '+api.nf(pcaMSE,3), F.x1, F.Y(pcaMSE)-6, {align:'right', size:10.5, col:DL.TOK.t1, weight:600});
          api.line(F, LOSS.filter((_,i)=>i%4===0||i===LOSS.length-1).map(p=>[p[0], Math.max(1e-3,p[1])]), {col:DL.SER[0]});
          api.text(`iteração ${it}`, F.x1, 11, {size:10.5, col:DL.TOK.t1, weight:700, align:'right'});
          api.text(`MSE ${api.nf(cur,4)} · ${api.nf(pcaMSE/Math.max(cur,1e-9),0)}× menor que o PCA`, F.x1, 25, {size:10.5, col:DL.TOK.t2, weight:600, align:'right'});
          if (hov){ const o = fwd(hov.p); const [x2,y2] = toPx(o); ctx.strokeStyle = DL.TOK.t1; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(hov.x, hov.y, 5, 0, 7); ctx.stroke(); api.dot(x2, y2, 3.5, DL.SER[0]); }
        }
        api.loop(()=>{
          if (it>=MAX){ draw(); return false; }
          for (let q=0;q<(api.STILL?MAX:4);q++) if (it<MAX) trainStep();
          draw();
          if (it>=MAX) api.table(['iteração','MSE autoencoder','MSE PCA'], LOSS.filter((_,i)=>i%100===99).map(p=>[String(p[0]), api.nf(p[1],4), api.nf(pcaMSE,4)]));
          return it<MAX;
        });
        api.hover((x,y)=>{ if (x==null || x>ox+side){ hov = null; api.untip(); draw(); return; } let b = null, bd = 150; X.forEach(p=>{ const [px,py] = toPx(p); const d = (px-x)**2+(py-y)**2; if (d<bd){ bd = d; b = {p, x:px, y:py}; } }); hov = b; draw();
          if (b){ const o = fwd(b.p); const z = (()=>{ const a = []; fwd(b.p, a); return a[2][0]; })(); api.tip(`<b>código z = ${api.nf(z,3)}</b><br>x = (${api.nf(b.p[0],2)}; ${api.nf(b.p[1],2)})<br>x̂ = (${api.nf(o[0],2)}; ${api.nf(o[1],2)})`, x, y); } else api.untip(); });
        return {stop(){ it = MAX; }};
      }},
    {name:'Erro de reconstrução', prov:'paper', note:'Erro quadrático médio por imagem nos conjuntos de teste (legenda da Fig. 2 de Hinton & Salakhutdinov, 2006). Curvas sintéticas: autoencoder 784-400-200-100-50-25-6; MNIST: 784-1000-500-250-30. Nos rostos de Olivetti (não mostrados), autoencoder 30D 126 contra PCA 30D 135.',
      fn: api => {
        const cats = ['Curvas · autoencoder 6D','Curvas · PCA logística 6D','Curvas · PCA logística 18D','Curvas · PCA 18D','MNIST · autoencoder 30D','MNIST · PCA logística 30D','MNIST · PCA 30D'];
        const kind = [0,1,1,2,0,1,2];
        const ctl = DL.C.bars({cats, series:[{name:'erro quadrático médio por imagem', vals:[1.44,7.64,2.45,5.90,3.00,8.01,13.87], colf:i=>DL.SER[kind[i]]}], dec:2, min:0, max:16, hl:[0,4], xl:'erro quadrático médio por imagem (menor é melhor)', catHead:'Conjunto · método'})(api);
        api.legend([{name:'autoencoder profundo', col:DL.SER[0]},{name:'PCA logística', col:DL.SER[1]},{name:'PCA padrão', col:DL.SER[2]}]);
        return ctl;
      }}
  ],
  cards:{
    oque:'Rede que aprende a <b>reconstruir a própria entrada</b> passando por uma camada central estreita (o código). O codificador comprime, o decodificador descomprime e o treino minimiza o erro de reconstrução, sem rótulos.',
    intuicao:'É como resumir um texto em 30 palavras e depois reescrevê-lo a partir do resumo: para dar certo, o resumo precisa guardar o essencial. Com camadas não lineares, o “essencial” pode morar numa superfície curva, algo que o PCA (só planos) não alcança.',
    quando:'Redução de dimensionalidade e visualização, pré-treino de representações, compressão, remoção de ruído (variante denoising), detecção de anomalias pelo erro de reconstrução e como base dos VAEs e dos codificadores latentes da difusão.',
    limite:'O código não é um espaço “organizado”: pontos entre códigos podem não decodificar nada sensato, então não serve diretamente para gerar. Sem restrições (gargalo, ruído, esparsidade) pode aprender a identidade. O erro pixel a pixel favorece reconstruções borradas.',
    custo:'Parâmetros do 784-1000-500-250-30 espelhado: ≈ 2,8 milhões. Na época, o pré-treino por RBMs dominava o custo; hoje o treino direto por retropropagação leva minutos em GPU.'
  },
  refs:[
    {k:'paper', t:'Hinton, G. E.; Salakhutdinov, R. R. (2006). Reducing the dimensionality of data with neural networks. Science, 313(5786), 504–507.', u:'https://doi.org/10.1126/science.1127647'},
    {k:'paper', t:'Hinton, G. E.; Osindero, S.; Teh, Y.-W. (2006). A fast learning algorithm for deep belief nets. Neural Computation, 18(7), 1527–1554.', u:'https://doi.org/10.1162/neco.2006.18.7.1527'},
    {k:'paper', t:'Baldi, P.; Hornik, K. (1989). Neural networks and principal component analysis: learning from examples without local minima. Neural Networks, 2(1), 53–58.', u:'https://doi.org/10.1016/0893-6080(89)90014-2'},
    {k:'paper', t:'Vincent, P.; Larochelle, H.; Bengio, Y.; Manzagol, P.-A. (2008). Extracting and composing robust features with denoising autoencoders. ICML, 1096–1103.', u:'https://doi.org/10.1145/1390156.1390294'},
    {k:'soft', t:'Hinton, G. E.; Salakhutdinov, R. R. Código Matlab de pré-treino e ajuste fino (página dos autores).', u:'https://www.cs.toronto.edu/~hinton/MatlabForSciencePaper.html'}
  ],
  books:[['goodfellow','Cap. 14 — Autoencoders'],['bishop','Cap. 19 — Autoencoders'],['prince','Cap. 14 — Unsupervised learning'],['geron','Cap. 17 — Autoencoders, GANs and Diffusion Models'],['foster','Autoencoders e VAEs']]
});
})();
