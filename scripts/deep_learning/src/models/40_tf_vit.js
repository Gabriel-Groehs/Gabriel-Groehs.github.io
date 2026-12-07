/* ViT — Dosovitskiy et al. (arXiv 2020; ICLR 2021), "An Image is Worth 16x16 Words".
   Números conferidos no artigo: Tabela 1 (variantes), Tabela 2 (ImageNet e TPUv3-core-days), eqs. 1–4, seção 3.2 (resolução maior e interpolação 2D). */
(function(){
/* imagem procedural (um gato estilizado) em coordenadas contínuas u, v ∈ [0,1] */
const IMGf = (u,v) => {
  let val = .1 + .1*v;
  const head = ((u-.5)/.36)**2 + ((v-.6)/.32)**2 < 1;
  const ear = c => v>.03 && v<.42 && Math.abs(u-c) < (v-.03)*.42;
  if (head || ear(.27) || ear(.73)) val = .6;
  if ((u-.36)**2+(v-.55)**2 < .005 || (u-.64)**2+(v-.55)**2 < .005) val = .97;
  if ((u-.5)**2+(v-.71)**2 < .0025) val = .9;
  return val;
};
const IMG = (i,j) => IMGf((j+.5)/14, (i+.5)/14);
const sx = k => 266 + k*38;                    /* centro do slot k: 0 = [class], 1..6, 7 = …, 8 = 196 */
const PATCH = [null,0,1,2,3,4,5,null,195];     /* índice (0-based) do patch de cada slot */
const POSSIM = (a,b) => Math.exp(-((a-4)**2+(b-9)**2)/7) + (Math.abs(a-4)<.5?.22:0) + (Math.abs(b-9)<.5?.22:0);

DL.model({
  id:'vit', name:'ViT', full:'Vision Transformer', year:2020,
  authors:'Alexey Dosovitskiy, Lucas Beyer, Alexander Kolesnikov et al.', venue:'ICLR 2021',
  fam:'tf', tipo:'sup', apps:['vis'], parent:'transformer',
  summary:'Uma imagem vira uma frase: é cortada em patches de 16 × 16, cada um achatado e projetado como se fosse uma palavra, e um encoder de Transformer padrão faz o resto. Com pré-treino em dados suficientes, iguala ou supera as melhores CNNs com menos computação.',
  diaTitle:'patches → projeção linear → [class] + posição → encoder → cabeça MLP',
  vb:'0 0 960 560',
  legend:['box','op','ten','edge'],
  diagram: D => {
    let s = '';
    /* 0 · imagem e patches */
    s += D.grid({x:24,y:300,rows:14,cols:14,cell:10,gap:1,vals:IMG,s:0,n:0,hot:[0,4],rx:1});
    s += D.scan({x0:23,y0:299,dx:11,dy:11,nx:14,ny:14,w:12,h:12,ms:150,s:0,n:0,hot:[0]});
    s += D.txt(100,472,'imagem 224 × 224 × 3',{c:'t1',s:0,n:0,size:12}) + D.txt(100,486,'196 patches de 16 × 16',{c:'tm',s:0,n:0,size:10.5});
    s += D.edge([[180,440],[222,440],[222,516],[290,516]],{s:0,n:0,label:'recortar',lx:258,ly:510});
    [1,2,3,4,5,6,8].forEach((k,q)=>{ const p = PATCH[k], r = Math.floor(p/14), c = p%14;
      s += D.grid(Object.assign({x:sx(k)-10,y:506,rows:4,cols:4,cell:5,gap:0,rx:0,s:0,n:0,hot:[0],vals:(i,j)=>IMGf((c+(j+.5)/4)/14,(r+(i+.5)/4)/14)}, q?{badge:false}:{n:0}));
      s += D.txt(sx(k),542,String(p+1),{c:'tm',s:0,n:0,size:10.5}); });
    s += D.txt(sx(7),520,'…',{c:'t1',s:0,n:0}) + D.txt(sx(7),412,'…',{c:'t1',s:1,n:1});
    /* 1 · achatar + projeção linear */
    [1,2,3,4,5,6,8].forEach(k=>{ s += D.edge([[sx(k),506],[sx(k),488]],{s:1,n:1,flow:false}); s += D.edge([[sx(k)+7,452],[sx(k)+7,428]],{s:1,n:1,flow:false}); });
    s += D.box({x:284,y:452,w:306,h:36,t:'Projeção linear dos patches achatados',sub:'E ∈ ℝ⁷⁶⁸ˣᴰ · cada patch = 16·16·3 = 768 valores',fs:12.5,s:1,n:1});
    [1,2,3,4,5,6,8].forEach((k,q)=>{ s += D.vec(Object.assign({x:sx(k)+4,y:398,len:4,dir:'v',cell:6,gap:1,vals:(i)=>[.7,.3,.55,.85,.2,.6,.4,.9][(i+k)%8],s:1,n:1,badge:false})); });
    /* 2 · token de classe + posição */
    s += D.vec({x:sx(0)+4,y:398,len:4,dir:'v',cell:6,gap:1,vals:()=>.95,s:2,n:2,badge:false});
    s += D.txt(sx(0)+7,393,'∗',{c:'t1',s:2,n:2,size:13});
    s += D.txt(sx(0)-4,443,'x_class',{c:'tm',s:2,n:2,hot:[2],size:10.5});
    [0,1,2,3,4,5,6,8].forEach(k=>{ const lbl = k===8?'196':String(k); s += D.tokens({x:sx(k)-(lbl.length>2?21:19),y:402,words:[lbl],w:lbl.length>2?24:20,h:18,s:2,n:2}); });
    /* 3 · encoder */
    [0,1,2,3,4,5,6,8].forEach(k=>{ s += D.edge([[sx(k)-1,398],[sx(k)-1,370]],{s:3,n:3,hot:[3]}); });
    s += D.box({x:244,y:318,w:348,h:52,t:'Encoder do Transformer',sub:'L blocos · pré-norma · atenção entre os 197 tokens',fs:14,s:3,n:3,hot:[3,4]});
    s += D.edge([[592,344],[612,344]],{s:3,n:3,dash:true,noarrow:true,flow:false});
    s += D.plate({x:612,y:62,w:334,h:334,label:'BLOCO DO ENCODER',rep:'× L',s:3,n:3,hot:[3]});
    const cz = 720;
    s += D.txt(cz,390,D.sb('z','ℓ−1'),{c:'tx',s:3,n:3,size:14});
    s += D.edge([[cz,376],[cz,360]],{s:3,n:3});
    s += D.box({x:670,y:338,w:100,h:20,t:'LayerNorm',fs:11,c:'gold',s:3,n:3,badge:false});
    s += D.edge([[cz,338],[cz,324]],{s:3,n:3});
    s += D.box({x:640,y:282,w:160,h:42,t:'Atenção multi-cabeça',sub:'MSA · k cabeças',fs:12.5,s:3,n:4,hot:[3,4]});
    s += D.edge([[cz,282],[cz,273]],{s:3,n:3,flow:false});
    s += D.op({x:cz,y:260,r:11,t:'+',s:3,n:3});
    s += D.edge([[cz,368],[630,368],[630,260],[708,260]],{s:3,n:3,dash:true});
    s += D.edge([[cz,249],[cz,238]],{s:3,n:3,flow:false});
    s += D.box({x:670,y:216,w:100,h:20,t:'LayerNorm',fs:11,c:'gold',s:3,n:3,badge:false});
    s += D.edge([[cz,216],[cz,204]],{s:3,n:3});
    s += D.box({x:640,y:162,w:160,h:42,t:'MLP',sub:'GELU · D → 4D → D',fs:12.5,s:3,n:3,badge:false});
    s += D.edge([[cz,162],[cz,153]],{s:3,n:3,flow:false});
    s += D.op({x:cz,y:140,r:11,t:'+',s:3,n:3});
    s += D.edge([[cz,244],[646,244],[646,140],[708,140]],{s:3,n:3,dash:true});
    s += D.edge([[cz,129],[cz,110]],{s:3,n:3});
    s += D.txt(cz,102,D.sb('z','ℓ')+' · 197 vetores × D',{c:'tmb',s:3,n:3,hot:[3]});
    s += D.txt(812,352,'LN antes de cada sub-bloco',{c:'t2',a:'start',s:3,n:3,size:10.5});
    s += D.txt(812,298,'cada cabeça:',{c:'t2',a:'start',s:3,n:3,size:10.5}) + D.txt(812,313,D.sb('D','h')+' = D / k',{c:'t2',a:'start',s:3,n:3,size:10.5});
    s += D.txt(812,264,'residual soma a entrada',{c:'t2',a:'start',s:3,n:3,size:10.5});
    s += D.txt(812,186,'duas camadas densas',{c:'t2',a:'start',s:3,n:3,size:10.5});
    s += D.plate({x:612,y:416,w:334,h:132,label:'VARIANTES · TABELA 1',s:3,n:3,hot:[3]});
    s += D.txt(626,444,'MODELO',{c:'tk',a:'start',s:3,n:3}) + D.txt(712,444,'L',{c:'tk',a:'end',s:3,n:3}) + D.txt(768,444,'D',{c:'tk',a:'end',s:3,n:3}) + D.txt(820,444,'MLP',{c:'tk',a:'end',s:3,n:3}) + D.txt(880,444,'CABEÇAS',{c:'tk',a:'end',s:3,n:3}) + D.txt(934,444,'PARÂM.',{c:'tk',a:'end',s:3,n:3});
    [['ViT-Base','12','768','3072','12','86 M'],['ViT-Large','24','1024','4096','16','307 M'],['ViT-Huge','32','1280','5120','16','632 M']].forEach((r,q)=>{ const y = 466+q*22, o = {s:3,n:3,size:11};
      s += D.txt(626,y,r[0],Object.assign({c:'tmb',a:'start',hot:[3]},o)) + [712,768,820,880].map((x,i)=>D.txt(x,y,r[i+1],Object.assign({c:'tm',a:'end'},o))).join('') + D.txt(934,y,r[5],Object.assign({c:'tmb',a:'end',hot:[3]},o)); });
    s += D.txt(626,536,'ViT-L/16 = Large com patches de 16 × 16',{c:'t2',a:'start',s:3,n:3,size:10.5});
    /* 4 · atenção global sobre a imagem */
    const pc = (i,j) => [24+j*11+5, 300+i*11+5], Q = pc(6,7);
    /* o grupo esconde as pontas arredondadas dos arcos antes do passo (traço com dashoffset deixa um ponto no fim) */
    s += `<g ${D.dat({s:4,n:4},[])}>` + [[1,3],[1,10],[11,1],[12,12],[9,7]].map(([i,j],q)=>D.arc(Q, pc(i,j), {bend:q<2?-14:-30, s:4, n:4, hot:[4], w:2.2, op:.95})).join('') + '</g>';
    s += `<circle cx="${Q[0]}" cy="${Q[1]}" r="7" fill="none" stroke="var(--bc)" stroke-width="2.4" ${D.dat({s:4,n:4},[])}/>`;
    s += D.txt(100,292,'um patch consulta a imagem toda',{c:'t2',s:4,n:4,hot:[4],size:10.5});
    /* 5 · cabeça de classificação */
    s += D.edge([[sx(0),318],[sx(0),298]],{s:5,n:5});
    s += D.box({x:206,y:262,w:120,h:36,t:'Cabeça MLP',sub:'sobre LN(z⁰ʟ)',fs:12.5,s:5,n:5});
    s += D.edge([[sx(0),262],[sx(0),252]],{s:5,n:5});
    s += D.txt(330,192,'P(classe | imagem)',{c:'tmb',s:5,n:5,hot:[5]});
    [['gato',.91],['raposa',.04],['cão',.03],['tigre',.01]].forEach(([w,p],r)=>{ const y = 200+r*13.5, bw = Math.max(2,p*110);
      s += D.txt(262,y+9,w,{c:'tm',a:'end',s:5,n:5,size:10.5}) + `<rect class="grx" x="268" y="${y}" width="${bw.toFixed(1)}" height="10" rx="2" fill="var(--bc)" fill-opacity="${r?.42:.9}" ${D.dat({s:5,n:5})}/>` + D.txt(274+bw,y+9,p.toFixed(2).replace('.',','),{c:'tm',a:'start',s:5,n:5,size:10}); });
    /* 6 · ajuste fino em resolução maior */
    s += D.plate({x:24,y:24,w:172,h:248,label:'AJUSTE FINO EM 384²',s:6,n:6,hot:[6]});
    s += D.grid({x:34,y:58,rows:14,cols:14,cell:4,gap:1,rx:.6,vals:(i,j)=>Math.min(1,POSSIM(i,j)),s:6,n:6,hot:[6],badge:false});
    s += D.edge([[106,92],[120,92]],{s:6,n:6});
    s += D.grid({x:123,y:58,rows:24,cols:24,cell:2.4,gap:.5,rx:.3,vals:(i,j)=>Math.min(1,POSSIM((i+.5)*14/24-.5,(j+.5)*14/24-.5)),s:6,n:6,hot:[6],badge:false});
    s += D.txt(68,144,'224²',{c:'tmb',s:6,n:6,size:11}) + D.txt(158,144,'384²',{c:'tmb',s:6,n:6,size:11}) + D.txt(68,158,'14 × 14',{c:'tm',s:6,n:6,size:10.5}) + D.txt(158,158,'24 × 24',{c:'tm',s:6,n:6,size:10.5});
    s += D.txt(36,182,'semelhança de Eₚₒₛ com a',{c:'t2',a:'start',s:6,n:6,size:10.5}) + D.txt(36,196,'posição (4, 9): estrutura 2D',{c:'t2',a:'start',s:6,n:6,size:10.5});
    s += D.txt(36,219,'interpolação 2D de Eₚₒₛ',{c:'tmb',a:'start',s:6,n:6,hot:[6],size:11});
    s += D.txt(36,238,'N: 196 → 576 patches',{c:'t2',a:'start',s:6,n:6,size:11}) + D.txt(36,256,'atenção ≈ 8,6× mais cara',{c:'t2',a:'start',s:6,n:6,size:11});
    return s;
  },
  steps:[
    {t:'Patches', d:'$N=HW/P^2$', cap:'A imagem de 224 × 224 pixels é cortada numa grade de <b>patches</b> (pedaços) de 16 × 16, sem sobreposição: 14 × 14 = 196 “palavras visuais”. Cada patch tem 16 · 16 · 3 = 768 números (três canais de cor). A janela que varre a imagem mostra a ordem de leitura, linha a linha.', sym:[['P=16','lado do patch'],['N=196','patches por imagem'],['C=3','canais RGB']], ex:'N=\\frac{224\\cdot224}{16^2}=196'},
    {t:'Projeção linear', d:'$x_p^{i}E$', cap:'Cada patch é <b>achatado</b> num vetor e multiplicado pela mesma matriz aprendida E: a “projeção linear dos patches achatados”, que equivale a uma convolução 16 × 16 com passo 16. Sai uma sequência de 196 vetores de dimensão D (768 no ViT-Base).', sym:[['x_p^{i}\\in\\mathbb{R}^{P^2C}','patch i achatado'],['E\\in\\mathbb{R}^{(P^2C)\\times D}','projeção compartilhada']], ex:'768\\times768+768\\approx0{,}59\\ \\text{M pesos}'},
    {t:'[class] + posição', d:'$+E_{pos}$', cap:'Como o [CLS] do BERT, um vetor <b>aprendido</b> x<sub>class</sub> é posto no início; sua saída final representa a imagem inteira. Somam-se <b>embeddings de posição</b> 1D aprendidos (0 a 196): o modelo descobre sozinho a geometria 2D — o artigo testou variantes 2D e relativas, sem ganho relevante.', sym:[['x_{\\text{class}}','token de classe aprendido'],['E_{pos}\\in\\mathbb{R}^{(N+1)\\times D}','posições aprendidas']], ex:'E_{pos}\\in\\mathbb{R}^{197\\times768}'},
    {t:'Encoder pré-norma', d:'$\\times L$ blocos', cap:'O encoder é o do Transformer, com a LayerNorm <b>antes</b> de cada sub-bloco e a conexão residual depois: atenção multi-cabeça (MSA) e um MLP de duas camadas com GELU. ViT-Base tem L = 12 blocos de largura 768; ViT-Large, 24 de 1024; ViT-Huge, 32 de 1280.', sym:[['L','blocos'],['D','largura'],['\\operatorname{LN}','LayerNorm']], ex:'D_{\\text{MLP}}=4D=3072\\ \\text{(Base)}'},
    {t:'Atenção global', d:'MSA entre todos os patches', cap:'Ao contrário de uma convolução, que só vê vizinhos, a autoatenção liga <b>qualquer</b> patch a qualquer outro já na primeira camada. O artigo mede a “distância de atenção”: algumas cabeças olham longe desde o início, outras ficam locais, e a distância média cresce com a profundidade. Com menos viés indutivo de imagem, o ViT precisa de mais dados.', sym:[['k','cabeças'],['D_h=D/k','dimensão por cabeça']], ex:'D_h=768/12=64'},
    {t:'Classificação', d:'$y=\\operatorname{LN}(z_L^0)$', cap:'Só a saída do token de classe, z⁰<sub>L</sub>, normalizada, vai para a <b>cabeça MLP</b>: uma camada oculta no pré-treino e uma única camada linear no ajuste fino. Os outros 196 vetores de saída não entram na classificação.', sym:[['z_L^{0}','saída do token de classe'],['y','representação da imagem']], ex:'-\\log0{,}91\\approx0{,}09'},
    {t:'Ajuste fino em 384²', d:'interpolação 2D', cap:'No ajuste fino usa-se resolução maior (384 × 384) com o <b>mesmo</b> patch de 16: a sequência cresce para 24 × 24 = 576 patches. Os embeddings de posição aprendidos são <b>interpolados em 2D</b> conforme sua posição na imagem original — um dos dois únicos pontos em que se injeta à mão o viés de que a entrada é 2D (o outro é o recorte em patches).', sym:[['N\'=576','patches em 384²'],['\\operatorname{interp}_{2D}','redimensiona a grade de posições']], ex:'(576/196)^2\\approx8{,}6\\ \\text{(custo da atenção)}', ms:5200}
  ],
  fm:[
    {n:0, tex:'x\\in\\mathbb{R}^{H\\times W\\times C}\\;\\mapsto\\;x_p\\in\\mathbb{R}^{N\\times(P^{2}\\cdot C)},\\qquad N=\\frac{HW}{P^{2}}', lbl:'recorte em patches achatados'},
    {n:1, tex:'z_0=\\big[\\,x_{\\text{class}};\\;x_p^{1}E;\\;x_p^{2}E;\\,\\cdots;\\;x_p^{N}E\\,\\big]+E_{pos}', lbl:'eq. 1: sequência de entrada', hot:[1,2]},
    {n:2, tex:'E\\in\\mathbb{R}^{(P^{2}\\cdot C)\\times D},\\qquad E_{pos}\\in\\mathbb{R}^{(N+1)\\times D}', lbl:'projeção e posições aprendidas'},
    {n:3, tex:'z\'_\\ell=\\operatorname{MSA}\\big(\\operatorname{LN}(z_{\\ell-1})\\big)+z_{\\ell-1},\\qquad \\ell=1,\\dots,L', lbl:'eq. 2: atenção com pré-norma e residual', hot:[3,4]},
    {n:3, tex:'z_\\ell=\\operatorname{MLP}\\big(\\operatorname{LN}(z\'_\\ell)\\big)+z\'_\\ell', lbl:'eq. 3: MLP com pré-norma e residual'},
    {n:4, tex:'\\operatorname{SA}(z)=\\operatorname{softmax}\\!\\Big(\\frac{qk^{\\top}}{\\sqrt{D_h}}\\Big)v,\\qquad [q,k,v]=zU_{qkv}', lbl:'cada cabeça; MSA concatena k cabeças e projeta'},
    {n:5, tex:'y=\\operatorname{LN}\\big(z_L^{0}\\big)', lbl:'eq. 4: representação da imagem'},
    {n:6, tex:'N\'=\\Big(\\frac{384}{16}\\Big)^{2}=576,\\qquad E\'_{pos}=\\operatorname{interp}_{2D}\\big(E_{pos}\\big)', lbl:'resolução maior, mesmo patch'}
  ],
  charts:[
    {name:'ImageNet · Tabela 2', prov:'paper', note:'Top-1 no ImageNet após ajuste fino e custo de pré-treino em TPUv3-core-days (núcleos × dias), da Tabela 2 de Dosovitskiy et al. (2021); média de três ajustes finos. O ViT-L/16 pré-treinado no JFT-300M supera o BiT-L, pré-treinado nos mesmos dados, com cerca de 1/15 da computação; o Noisy Student é semissupervisionado (ImageNet rotulado + JFT-300M sem rótulos).',
      fn: api => {
        const {ctx, W, H} = api;
        const R = [['ViT-H/14 · JFT',88.55,2.5,1],['ViT-L/16 · JFT',87.76,.68,1],['ViT-L/16 · I21k',85.30,.23,1],['BiT-L (ResNet152x4)',87.54,9.9,0],['Noisy Student (EffNet-L2)',88.4,12.3,0]];
        api.legend([{name:'top-1 no ImageNet (%)', col:DL.SER[0]},{name:'pré-treino (mil TPUv3-core-days)', col:DL.SER[1]}]);
        api.table(['Modelo','top-1 ImageNet (%)','TPUv3-core-days'], R.map(r=>[r[0], api.nf(r[1], r[1]===88.4?1:2), api.nf(r[2]*1000,0)]));
        api.font(11,600); const lw = Math.min(W*.4, Math.max(...R.map(r=>ctx.measureText(r[0]).width))+12);
        const gap = 36, pw = (W-lw-gap-52)/2;
        const A = api.frame({l:lw, r:W-lw-pw, t:24, b:40, xmin:0, xmax:100, ymin:0, ymax:1, yticks:false, grid:false, xgrid:true, xt:[0,25,50,75,100], xl:'top-1 (%)'});
        const B = api.frame({l:lw+pw+gap, r:52, t:24, b:40, xmin:0, xmax:14, ymin:0, ymax:1, yticks:false, grid:false, xgrid:true, xt:[0,5,10], xf:v=>v?v+' mil':'0', xl:'TPUv3-core-days'});
        const band = (A.y1-A.y0)/R.length, th = Math.min(20, band*.56), t0 = api.now(); let hv = null; const geo = [];
        function draw(){
          const p = api.ease((api.now()-t0)/1300); api.clear(); A.draw(); B.draw(); geo.length = 0;
          api.text('acurácia', A.x0, 12, {size:10.5, col:DL.TOK.t2, weight:700}); api.text('computação de pré-treino', B.x0, 12, {size:10.5, col:DL.TOK.t2, weight:700});
          R.forEach((r,i)=>{ const yc = A.y0+band*i+band/2, y = yc-th/2, dim = hv!=null&&hv!==i?.45:1;
            api.text(r[0], A.x0-8, yc+4, {align:'right', size:11, col:r[3]?DL.TOK.t1:DL.TOK.t2, weight:r[3]?700:500});
            ctx.globalAlpha = dim; const wa = (A.X(r[1])-A.x0)*p, wb = (B.X(r[2])-B.x0)*p;
            api.rbar(A.x0, y, wa, th, DL.SER[0], true); api.rbar(B.x0, y, Math.max(2,wb), th, DL.SER[1], true); ctx.globalAlpha = 1;
            api.text(api.nf(r[1]*p, r[1]===88.4?1:2), A.x0+wa-5, yc+4, {align:'right', size:10.5, col:'#fff', weight:700});
            api.text(api.nf(r[2]*p, r[2]<1?2:1)+' mil', B.x0+Math.max(2,wb)+5, yc+4, {size:10.5, col:DL.TOK.t1, weight:600});
            geo.push({i, y0:y-4, y1:y+th+4}); });
          return p<1;
        }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null){ hv = null; draw(); return; } const g = geo.find(g=>y>=g.y0&&y<=g.y1); hv = g?g.i:null; draw();
          if (g){ const r = R[g.i]; api.tip(`<b>${r[0]}</b><br>top-1: ${api.nf(r[1], r[1]===88.4?1:2)}%<br>pré-treino: ${api.nf(r[2]*1000,0)} TPUv3-core-days`, x, y); } else api.untip(); });
        return {};
      }},
    {name:'Fome de dados', prov:'sim', note:'<b>Esquema</b> do padrão da Fig. 3 do artigo, com valores ilustrativos (não os medidos): pré-treinado só no ImageNet, o ViT fica atrás das ResNets (BiT) e o ViT-Large rende menos que o Base; com ImageNet-21k eles se equiparam; só com o JFT-300M os modelos maiores mostram toda a vantagem. Sem os vieses de localidade das convoluções, o Transformer precisa de mais dados para aprendê-los.',
      fn: api => {
        const X = [Math.log10(1.3e6), Math.log10(14e6), Math.log10(303e6)], NM = ['ImageNet (1,3 M)','ImageNet-21k (14 M)','JFT-300M (303 M)'];
        const mk = (ys) => X.map((x,i)=>[Math.pow(10,x), ys[i]]);
        const ctl = DL.C.lines({xmin:Math.pow(10,5.9), xmax:Math.pow(10,8.75), ymin:60, ymax:100, xlog:true, yticks:false, xl:'imagens no pré-treino (escala log)', yl:'acurácia após ajuste fino (esquema)', l:30,
          xt:X.map(x=>Math.pow(10,x)), xf:v=>NM[X.findIndex(x=>Math.abs(Math.pow(10,x)-v)/v<1e-6)]||'', tf:()=>'esquema',
          series:[{name:'ResNet (BiT)', pts:mk([77,82,86.5]), col:DL.SER[5], w:6, alpha:.35, ldy:8},{name:'ViT-B', pts:mk([72,81,84.5]), col:DL.SER[0], ldy:10},{name:'ViT-L', pts:mk([69,81.8,87.5]), col:DL.SER[3], ldy:-2},{name:'ViT-H', pts:mk([67,82.2,89]), col:DL.SER[4], ldy:-6}]})(api);
        api.table(['Pré-treino','Quem vence (padrão da Fig. 3)'], [['ImageNet','ResNets (BiT); ViT-Large abaixo do ViT-Base'],['ImageNet-21k','empate entre ViT grandes e ResNets'],['JFT-300M','ViT grandes, e quanto maior melhor']]);
        return ctl;
      }},
    {name:'Tokens × resolução', prov:'calc', note:'Número de tokens N = (resolução / P)² para tamanhos de patch P = 32, 16 e 14 (contas exatas; resolução inteira múltipla de P). A atenção custa O(N²) por camada: ajustar o ViT-B/16 de 224² para 384² multiplica N por 2,9 e a atenção por ≈ 8,6. O ViT-H/14 do artigo foi ajustado em 518², com 37² = 1369 tokens.',
      fn: api => {
        const res = []; for (let r=96; r<=640; r+=16) res.push(r);
        const ser = [32,16,14].map((P,i)=>({name:'patch '+P+' × '+P, pts:res.map(r=>[r, Math.pow(Math.floor(r/P),2)]), col:[DL.SER[2],DL.SER[0],DL.SER[3]][i], ldy:[0,7,-5][i]}));
        return DL.C.lines({xmin:96, xmax:640, ymin:4, ymax:1e4, ylog:true, xl:'resolução de entrada (pixels por lado)', yl:'tokens N (escala log)', l:52, endLabels:true,
          xt:[128,224,384,512,640], xf:v=>String(v), yt:[10,100,1000,10000], yf:v=>api.nf(v,0), tf:v=>api.nf(v,0),
          marks:[{x:224, label:'pré-treino'},{x:384, label:'ajuste fino'}],
          points:[{x:224, y:196, col:DL.SER[0], label:'196', dx:7, dy:14},{x:384, y:576, col:DL.SER[0], label:'576', dx:7, dy:14},{x:518, y:1369, col:DL.SER[3], label:'ViT-H/14 em 518²: 1369', align:'right', dx:-8, dy:-9}],
          series:ser})(api);
      }}
  ],
  cards:{
    oque:'Encoder de Transformer padrão aplicado a uma sequência de <b>patches</b> de imagem projetados linearmente, com um token de classe e embeddings de posição aprendidos.',
    intuicao:'Trate a imagem como uma frase de 196 “palavras” de 16 × 16 pixels. A atenção decide, em cada camada, quais pedaços conversam — de longe ou de perto — em vez de impor vizinhança fixa como a convolução.',
    quando:'Classificação, detecção e segmentação (com variantes como Swin e DeiT), base de modelos multimodais como o CLIP e de representações auto-supervisionadas (MAE, DINO). Brilha com muitos dados de pré-treino.',
    limite:'Pouco viés indutivo: treinado do zero em conjuntos médios perde para CNNs; custo quadrático no número de patches dificulta altas resoluções; patches grandes perdem detalhe fino.',
    custo:'ViT-B ≈ 86 M de parâmetros, ViT-L ≈ 307 M, ViT-H ≈ 632 M. Pré-treino do ViT-L/16 no JFT-300M: 680 TPUv3-core-days, contra 9 900 do BiT-L.'
  },
  refs:[
    {k:'paper', t:'Dosovitskiy, A.; Beyer, L.; Kolesnikov, A.; Weissenborn, D.; Zhai, X.; Unterthiner, T.; Dehghani, M.; Minderer, M.; Heigold, G.; Gelly, S.; Uszkoreit, J.; Houlsby, N. (2021). An image is worth 16x16 words: Transformers for image recognition at scale. ICLR 2021. arXiv:2010.11929.', u:'https://arxiv.org/abs/2010.11929'},
    {k:'paper', t:'Kolesnikov, A. et al. (2020). Big Transfer (BiT): General visual representation learning. ECCV. arXiv:1912.11370.', u:'https://arxiv.org/abs/1912.11370'},
    {k:'paper', t:'Touvron, H. et al. (2021). Training data-efficient image transformers & distillation through attention (DeiT). ICML. arXiv:2012.12877.', u:'https://arxiv.org/abs/2012.12877'},
    {k:'soft', t:'google-research/vision_transformer — código e pesos oficiais (JAX/Flax).', u:'https://github.com/google-research/vision_transformer'}
  ],
  books:[['prince','Cap. 12 — Transformers (Transformers para imagens)'],['bishop','Cap. 12 — Transformers'],['d2l','Attention Mechanisms and Transformers (Vision Transformers)'],['szeliski','']]
});
})();
