/* GPT — Radford et al. (2018, GPT-1); Radford et al. (2019, GPT-2); Brown et al. (2020, GPT-3); leis de escala de Kaplan et al. (2020).
   Números conferidos nos relatórios/artigos: GPT-1 (12 camadas, 768, 12 cabeças, 3072, 512 tokens, 40 mil fusões BPE, posições aprendidas, GELU),
   GPT-2 (Tabela 2: 117M/345M/762M/1542M; pré-norma; vocabulário 50 257; contexto 1024), GPT-3 (Tabela 2.1; contexto 2048), Kaplan (eq. 1.1). */
(function(){
const Z = [3.2, 2.4, 1.9, 1.2, 1.0, -0.2, -0.8, -1.5];          /* escores ilustrativos do próximo token */
const ZW = ['telhado','muro','sofá','carro','armário','telefone','mar','ônibus'];
const soft = (z,T) => { const m = Math.max(...z), e = z.map(v=>Math.exp((v-m)/T)), s = e.reduce((a,b)=>a+b,0); return e.map(v=>v/s); };
const nf = (v,d=2) => v.toFixed(d).replace('.',',');
const BX = i => 748 + i*40, BB = 150, BH = 84;                    /* barras do painel de amostragem */

DL.model({
  id:'gpt', name:'GPT', full:'Generative Pre-trained Transformer', year:2018,
  authors:'Alec Radford, Karthik Narasimhan, Tim Salimans & Ilya Sutskever (GPT-1); Radford et al. (GPT-2); Tom B. Brown et al. (GPT-3)', venue:'OpenAI (2018, 2019) · NeurIPS 2020',
  fam:'tf', tipo:'ssl', apps:['nlp','gen'], parent:'transformer',
  summary:'Só o decoder do Transformer, com atenção causal, treinado para prever o próximo token em montanhas de texto. Gera texto token a token, realimentando a própria saída, e em escala aprende tarefas novas só com exemplos no prompt.',
  diaTitle:'decoder autorregressivo, atenção causal, amostragem e aprendizado no contexto',
  vb:'0 0 960 560',
  legend:['box','op','edge'],
  diagram: D => {
    const c = 230;
    const toks = ['O','␣gato','␣sub','iu','␣no'];
    let s = '';
    /* 0 · tokens */
    s += D.tokens({id:'tk',x:63,y:514,words:toks,w:62,h:24,gap:6,s:0,n:0,hotf:i=>i===2?[0,2]:[0]});
    s += D.txt(c,554,'tokens BPE (␣ = espaço)',{c:'t2',s:0,n:0,size:10.5});
    /* 1 · embedding + posição aprendida */
    s += D.edge([[c,514],[c,498]],{s:1,n:1});
    s += D.box({x:150,y:470,w:160,h:28,t:'Embedding de token Wₑ',fs:12.5,s:1,n:1});
    s += D.edge([[c,470],[c,459]],{s:1,n:1});
    s += D.op({x:c,y:446,r:12,t:'+',s:1,n:1});
    s += D.vec({x:98,y:441,len:6,dir:'h',cell:10,gap:1,vals:(i,j)=>[.8,.3,.6,.15,.9,.45][j],s:1,n:1,frame:false,badge:false});
    s += D.txt(131,433,'posição Wₚ (aprendida)',{c:'t2',s:1,n:1,size:10.5});
    s += D.edge([[165,446],[217,446]],{s:1,n:1});
    /* 2 · atenção causal (bloco) */
    s += D.plate({x:104,y:168,w:252,h:250,label:'DECODER',rep:'× N',s:2,n:3,hot:[3]});
    s += D.edge([[c,434],[c,370]],{s:2,n:2});
    s += D.box({x:146,y:330,w:168,h:40,t:'Atenção causal multi-cabeça',sub:'máscara: só o passado',fs:12.5,s:2,n:2});
    /* 3 · pré-norma, residuais, FFN */
    s += D.box({x:180,y:378,w:100,h:20,t:'LayerNorm',fs:11,c:'gold',s:3,n:3,badge:false});
    s += D.edge([[c,330],[c,324]],{s:3,n:3,flow:false});
    s += D.op({x:c,y:312,r:11,t:'+',s:3,n:3});
    s += D.edge([[c,408],[120,408],[120,312],[218,312]],{s:3,n:3,dash:true,label:'residual',lx:150,ly:401});
    s += D.edge([[c,301],[c,292]],{s:3,n:3,flow:false});
    s += D.box({x:180,y:270,w:100,h:20,t:'LayerNorm',fs:11,c:'gold',s:3,n:3,badge:false});
    s += D.edge([[c,270],[c,264]],{s:3,n:3,flow:false});
    s += D.box({x:146,y:224,w:168,h:40,t:'Feed-forward',sub:'GELU · largura 4d',fs:12.5,s:3,n:3,badge:false});
    s += D.edge([[c,224],[c,214]],{s:3,n:3,flow:false});
    s += D.op({x:c,y:202,r:11,t:'+',s:3,n:3});
    s += D.edge([[c,297],[136,297],[136,202],[218,202]],{s:3,n:3,dash:true});
    /* família (tamanhos) */
    s += D.plate({x:728,y:218,w:218,h:136,label:'FAMÍLIA',s:3,n:3,hot:[3]});
    s += D.txt(740,244,'MODELO',{c:'tk',a:'start',s:3,n:3}) + D.txt(800,244,'N',{c:'tk',a:'end',s:3,n:3}) + D.txt(852,244,'D',{c:'tk',a:'end',s:3,n:3}) + D.txt(900,244,'PARÂM.',{c:'tk',a:'end',s:3,n:3}) + D.txt(936,244,'CTX',{c:'tk',a:'end',s:3,n:3});
    [['GPT-1','12','768','117 M','512'],['GPT-2','48','1600','1,5 B','1024'],['GPT-3','96','12288','175 B','2048']].forEach((r,q)=>{ const y = 266+q*21, o = {s:3,n:3,size:11};
      s += D.txt(740,y,r[0],Object.assign({c:'tmb',a:'start',hot:[3]},o)) + D.txt(800,y,r[1],Object.assign({c:'tm',a:'end'},o)) + D.txt(852,y,r[2],Object.assign({c:'tm',a:'end'},o)) + D.txt(900,y,r[3],Object.assign({c:'tmb',a:'end',hot:[3]},o)) + D.txt(936,y,r[4],Object.assign({c:'tm',a:'end'},o)); });
    s += D.txt(740,338,'mesma receita · 1 500 × mais parâmetros',{c:'t2',a:'start',s:3,n:3,size:10.5});
    /* 4 · cabeça de linguagem */
    s += D.edge([[c,191],[c,158]],{s:4,n:4});
    s += D.box({x:175,y:138,w:110,h:20,t:'LayerNorm final',fs:11,c:'gold',s:4,n:4,badge:false});
    s += D.edge([[c,138],[c,128]],{s:4,n:4});
    s += D.box({x:150,y:92,w:160,h:36,t:'Linear Wₑᵀ · softmax',sub:'pesos amarrados ao embedding',fs:12.5,s:4,n:4});
    s += D.edge([[c,92],[c,82]],{s:4,n:4});
    s += D.txt(66,46,'P(x₆ | x₁…x₅)',{c:'tmb',s:4,n:4,hot:[4]});
    const P = soft(Z,1);
    [0,1,2,3].forEach(i=>{ const y = 26+i*14, w = P[i]*150;
      s += D.txt(214,y+9,'␣'+ZW[i],{c:'tm',a:'end',s:4,n:4,size:10.5}) + `<rect class="grx" x="220" y="${y}" width="${w.toFixed(1)}" height="10" rx="2" fill="var(--bc)" fill-opacity="${i?.42:.9}" ${D.dat({s:4,n:4})}/>` + D.txt(226+w,y+9,nf(P[i]),{c:'tm',a:'start',s:4,n:4,size:10}); });
    /* 5 · amostragem com temperatura + laço autorregressivo */
    s += D.edge([[330,40],[398,40]],{s:5,n:5,label:'amostra',lx:364,ly:33});
    s += D.tokens({x:400,y:28,words:['␣telhado'],w:70,h:24,s:5,n:5});
    s += D.edge([[470,40],[490,40],[490,500],[434,500],[434,512]],{s:5,n:5,flow:2,r:9,label:'volta como entrada',lx:482,ly:300,la:'end'});
    s += D.tokens({x:403,y:514,words:['␣telhado'],w:62,h:24,s:5,n:5});
    s += D.plate({x:728,y:22,w:218,h:174,label:'AMOSTRAGEM',s:5,n:5,hot:[5]});
    s += D.txt(837,48,'p = softmax(z / T)',{c:'tmb',s:5,n:5,hot:[5]});
    ZW.slice(0,5).forEach((w,i)=>{ const h = P[i]*BH/.95;
      s += `<rect id="gB${i}" class="gr" x="${BX(i)}" y="${(BB-h).toFixed(1)}" width="30" height="${h.toFixed(1)}" rx="2" fill="var(--bc)" fill-opacity="${i?.45:.9}" ${D.dat({s:5,n:5})}/>`;
      s += D.txt(BX(i)+15,BB+13,w,{c:'t2',s:5,n:5,size:10}); });
    s += `<line x1="742" y1="${BB+.5}" x2="934" y2="${BB+.5}" stroke="#c3ccd6" ${D.dat({s:5,n:5},[])}/>`;
    s += D.txt(837,184,'T = 1,00',{c:'tmb',s:5,n:5,hot:[5],id:'gT'}).replace('<text ','<text id="gT" ');
    /* zoom: atenção causal */
    s += D.plate({x:506,y:168,w:206,h:264,label:'ZOOM · ATENÇÃO CAUSAL',s:2,n:2,hot:[2]});
    const A = [[1,0,0,0,0],[.35,.65,0,0,0],[.2,.3,.5,0,0],[.08,.12,.55,.25,0],[.1,.32,.18,.12,.28]];
    s += D.grid({x:578,y:218,rows:5,cols:5,cell:20,gap:2,s:2,n:2,hot:[2],vals:(i,j)=>A[i][j],colf:(v,i,j)=>j>i?'url(#hatch)':'var(--bc)',opf:(v,i,j)=>j>i?1:.08+.9*v});
    s += D.scan({x0:577,y0:217,dx:0,dy:22,nx:1,ny:5,w:110,h:22,ms:900,s:2,n:2,hot:[2]});
    toks.forEach((t,i)=>{ s += D.txt(572,232+i*22,t,{c:'tm',a:'end',s:2,n:2,size:10.5}); s += `<g transform="rotate(-55 ${592+i*22} 210)"><text class="tm lbl" x="${592+i*22}" y="210" ${D.dat({s:2,n:2},[])} style="font-size:10px">${t}</text></g>`; });
    s += D.txt(609,346,'Mᵢⱼ = −∞ se j > i (hachurado)',{c:'t2',s:2,n:2,size:10.5});
    s += D.tokens({id:'zt',x:516,y:396,words:toks,w:34,h:20,gap:4,s:2,n:2,hotf:i=>i<=2?[2]:[]});
    const zc = i => 533+i*38;
    s += `<g ${D.dat({s:2,n:2},[])}>` + D.arc([zc(2),396],[zc(0),396],{bend:-34,s:2,n:2,hot:[2],w:2}) + D.arc([zc(2),396],[zc(1),396],{bend:-22,s:2,n:2,hot:[2],w:2})
       + D.arc([zc(2),396],[zc(3),396],{bend:-22,s:2,n:2,op:.35}) + D.arc([zc(2),396],[zc(4),396],{bend:-34,s:2,n:2,op:.35}) + '</g>';
    s += D.txt(zc(3)+2,372,'✕',{c:'t2',s:2,n:2,size:12,w:700}) + D.txt(zc(4)-4,364,'✕',{c:'t2',s:2,n:2,size:12,w:700});
    s += D.txt(609,428,'“␣sub” só vê o que veio antes',{c:'t2',s:2,n:2,size:10.5});
    /* 6 · aprendizado no contexto */
    s += D.plate({x:728,y:376,w:218,h:170,label:'NO CONTEXTO · FEW-SHOT',s:6,n:6,hot:[6]});
    ['Traduza para inglês:','gato → cat','cão → dog','queijo →'].forEach((t,q)=>{ s += D.txt(742,404+q*20,t,{c:q?'tm':'t2',a:'start',s:6,n:6,size:11}); });
    s += D.tokens({x:808,y:452,words:['cheese'],w:62,h:20,s:6,n:6});
    s += D.txt(742,494,'nenhum gradiente: os exemplos',{c:'t2',a:'start',s:6,n:6,size:10.5}) + D.txt(742,509,'estão só no prompt (GPT-3)',{c:'t2',a:'start',s:6,n:6,size:10.5});
    s += D.txt(742,532,'0, 1 ou ~10–100 exemplos',{c:'tmb',a:'start',s:6,n:6,hot:[6],size:11});
    return s;
  },
  tick:(t,k,svg)=>{
    if (k!==5) return;
    const T = .25 + 2.25*(.5-.5*Math.cos(t/1500)), p = soft(Z,T);
    for (let i=0;i<5;i++){ const r = svg.querySelector('#gB'+i); if (!r) return; const h = Math.min(BH*1.05, p[i]*BH/.95); r.setAttribute('y', (BB-h).toFixed(1)); r.setAttribute('height', Math.max(1,h).toFixed(1)); }
    const g = svg.querySelector('#gT'); if (g) g.textContent = 'T = '+nf(T)+'  ·  p(telhado) = '+nf(p[0]);
  },
  onStep:(k,svg)=>{ if (k===5) return; const p = soft(Z,1); for (let i=0;i<5;i++){ const r = svg.querySelector('#gB'+i); if (!r) return; const h = p[i]*BH/.95; r.setAttribute('y', (BB-h).toFixed(1)); r.setAttribute('height', h.toFixed(1)); } const g = svg.querySelector('#gT'); if (g) g.textContent = 'T = 1,00'; },
  steps:[
    {t:'Tokens BPE', d:'$x_1,\\dots,x_t$', cap:'O texto vira uma sequência de <b>tokens BPE</b> (byte-pair encoding): pedaços frequentes de palavras, de modo que palavras raras se quebram em partes (“␣sub” + “iu”). O GPT-1 usava 40 mil fusões; GPT-2 e GPT-3, um vocabulário de 50 257 tokens em nível de byte. A tarefa é sempre a mesma: prever o próximo token.', sym:[['x_t','token na posição t'],['V','tamanho do vocabulário']], ex:'P(x)=P(x_1)\\,P(x_2\\mid x_1)\\cdots P(x_T\\mid x_{<T})'},
    {t:'Embedding + posição', d:'$h_0=UW_e+W_p$', cap:'Cada token indexa uma linha da matriz de embeddings Wₑ e soma um vetor de posição Wₚ <b>aprendido</b> (o GPT não usa senoides). U é a matriz one-hot do contexto: até 512 posições no GPT-1, 1024 no GPT-2 e 2048 no GPT-3.', sym:[['W_e\\in\\mathbb{R}^{V\\times d}','embeddings de token'],['W_p\\in\\mathbb{R}^{n_{ctx}\\times d}','embeddings de posição'],['U','tokens em one-hot']], ex:'V\\approx40\\,000,\\ d=768\\Rightarrow W_e\\approx31\\ \\text{M pesos}'},
    {t:'Atenção causal', d:'máscara triangular', cap:'A autoatenção recebe uma <b>máscara causal</b>: cada posição só enxerga a si mesma e as anteriores (células hachuradas = −∞ antes da softmax). Assim todas as posições treinam de uma vez, em paralelo, sem que nenhuma veja a resposta. No zoom, “␣sub” consulta “O” e “␣gato”, mas não “iu” nem “␣no”.', sym:[['M_{ij}=-\\infty','se j > i'],['d_k=64','dimensão por cabeça']], ex:'\\text{GPT-1}:\\ 12\\ \\text{cabeças}\\times64=768'},
    {t:'Bloco × N', d:'pré-norma + residual', cap:'Cada bloco tem atenção mascarada e uma rede feed-forward (GELU, largura 4d), ambas com <b>conexão residual</b>. A partir do GPT-2, a LayerNorm vai para a <b>entrada</b> de cada sub-bloco (pré-norma, como no desenho), há uma LayerNorm final e os pesos residuais começam escalados por 1/√N. O GPT-1 empilha 12 blocos; o GPT-3, 96.', sym:[['N','número de blocos'],['d','largura do modelo'],['\\operatorname{LN}','LayerNorm']], ex:'12\\,n_{\\text{layer}}d^{2}=12\\cdot12\\cdot768^{2}\\approx85\\ \\text{M}'},
    {t:'Próximo token', d:'$\\operatorname{softmax}(hW_e^{\\top})$', cap:'O último vetor passa pela LayerNorm final e é multiplicado pela <b>transposta da própria matriz de embeddings</b> (pesos amarrados): um escore por token do vocabulário, que a softmax transforma em distribuição. No treino, a perda é a entropia cruzada do token verdadeiro em <b>todas</b> as posições ao mesmo tempo.', sym:[['z=hW_e^{\\top}','escores (logits)'],['\\mathcal{L}','entropia cruzada']], ex:'-\\log 0{,}49\\approx0{,}71'},
    {t:'Amostrar e realimentar', d:'$\\operatorname{softmax}(z/T)$', cap:'Na geração, sorteia-se um token da distribuição: a <b>temperatura</b> T divide os escores antes da softmax (T < 1 concentra, T > 1 espalha) e o <b>top-k</b> descarta a cauda. O token sorteado volta para o fim da entrada e tudo se repete: geração <b>autorregressiva</b>, um token por passada.', sym:[['T','temperatura'],['\\text{top-}k','só os k mais prováveis']], ex:'z=(2;1):\\ p_1(T{=}1)=0{,}73,\\ p_1(T{=}0{,}5)=0{,}88', ms:6000},
    {t:'Aprender no contexto', d:'few-shot', cap:'Com escala surge o <b>aprendizado no contexto</b> (in-context learning): o GPT-3, com 175 bilhões de parâmetros e 96 camadas, resolve tarefas novas só com uma instrução e alguns exemplos no prompt, sem atualizar nenhum peso. O GPT-1 ainda precisava de ajuste fino supervisionado em cada tarefa.', sym:[['k','exemplos no prompt'],['\\theta','pesos (fixos)']], ex:'n_{ctx}=2048\\ \\text{tokens}\\Rightarrow k\\approx10\\text{–}100', ms:5200}
  ],
  fm:[
    {n:0, tex:'P(x)=\\prod_{t=1}^{T}P\\big(x_t\\mid x_1,\\dots,x_{t-1}\\big)', lbl:'fatoração autorregressiva: regra da cadeia da probabilidade', hot:[0,4]},
    {n:1, tex:'h_0=UW_e+W_p', lbl:'embeddings de token + posição aprendida (eq. 2 do GPT-1)'},
    {n:2, tex:'\\operatorname{softmax}\\!\\Big(\\frac{QK^{\\top}}{\\sqrt{d_k}}+M\\Big)V,\\qquad M_{ij}=\\begin{cases}0 & j\\le i\\\\-\\infty & j>i\\end{cases}', lbl:'atenção causal mascarada'},
    {n:3, tex:'a=h_{l-1}+\\operatorname{MHA}\\big(\\operatorname{LN}(h_{l-1})\\big),\\qquad h_l=a+\\operatorname{FFN}\\big(\\operatorname{LN}(a)\\big)', lbl:'bloco pré-norma (GPT-2 e GPT-3)'},
    {n:4, tex:'P(x_{t+1}\\mid x_{\\le t})=\\operatorname{softmax}\\big(\\operatorname{LN}(h_N)\\,W_e^{\\top}\\big)', lbl:'cabeça de linguagem com pesos amarrados'},
    {n:4, tex:'\\mathcal{L}(\\theta)=-\\sum_{t}\\log P_\\theta\\big(x_t\\mid x_{<t}\\big)', lbl:'entropia cruzada do próximo token, todas as posições em paralelo'},
    {n:5, tex:'p_i(T)=\\frac{e^{z_i/T}}{\\sum_j e^{z_j/T}},\\qquad x_{t+1}\\sim p(T)', lbl:'amostragem com temperatura; o token volta à entrada', hot:[5]},
    {n:6, tex:'\\hat y=\\arg\\max_{y}P_\\theta\\big(y\\mid x_1{\\to}y_1,\\dots,x_k{\\to}y_k,\\;x\\big)', lbl:'aprendizado no contexto: só o prompt muda, θ fica fixo'}
  ],
  charts:[
    {name:'Lei de escala', prov:'calc', note:'Curva ajustada por Kaplan et al. (2020, eq. 1.1): perda de teste L(N) = (N<sub>c</sub>/N)<sup>0,076</sup>, com N<sub>c</sub> ≈ 8,8 × 10<sup>13</sup> parâmetros sem embedding, medida em nats por token no WebText2, para modelos treinados até convergir em dados suficientes. O ajuste cobre de 768 a 1,5 bilhão de parâmetros (linha cheia); depois disso é extrapolação. Os pontos marcam onde caem quatro dos oito tamanhos da Tabela 2.1 do GPT-3 (todos na tabela) (N ≈ 12·camadas·d²) — <b>não</b> são perdas medidas do GPT-3, que usou outro conjunto de dados.',
      fn: api => {
        const SUP = s => String(s).replace(/[-0-9]/g, ch => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(ch)]);
        const sci = v => { const e = Math.floor(Math.log10(v)+1e-9), m = v/Math.pow(10,e); return (Math.abs(m-1)<.005 ? '' : api.nf(m,1)+' × ') + '10'+SUP(e); };
        const L = N => Math.pow(8.8e13/N, .076);
        const lg = (a,b,n) => Array.from({length:n},(_,i)=>Math.pow(10, Math.log10(a)+(Math.log10(b)-Math.log10(a))*i/(n-1)));
        const G3 = [['Small',12,768,'125M'],['Medium',24,1024,'350M'],['Large',24,1536,'760M'],['XL',24,2048,'1,3B'],['2.7B',32,2560,'2,7B'],['6.7B',32,4096,'6,7B'],['13B',40,5140,'13B'],['175B',96,12288,'175B']].map(r=>({nm:r[0], nl:r[1], d:r[2], tot:r[3], N:12*r[1]*r[2]*r[2]}));
        const ctl = DL.C.lines({xmin:1e4, xmax:1e12, ymin:1, ymax:6, xlog:true, xl:'parâmetros sem embedding N (escala log)', yl:'perda de teste (nats/token)', l:48,
          xt:[1e4,1e6,1e8,1e10,1e12], xf:sci, yt:[1,2,3,4,5,6], yf:v=>String(v), tf:v=>api.nf(v,3),
          marks:[{x:1.5e9, label:'fim dos dados do ajuste'}],
          series:[{name:'ajuste de Kaplan', pts:lg(1e4,1.5e9,48).map(N=>[N, L(N)]), col:DL.SER[3]},{name:'extrapolação', pts:lg(1.5e9,1e12,24).map(N=>[N, L(N)]), col:DL.SER[3], dash:[6,4]}],
          points:G3.filter((g,i)=>[0,3,6,7].includes(i)).map((g,j)=>({x:g.N, y:L(g.N), col:DL.SER[1], r:3.6, label:'GPT-3 '+g.nm, dx:j===3?6:8, dy:j===3?22:-9, align:j===3?'right':'left'}))})(api);
        api.table(['Modelo (Tabela 2.1)','camadas','d','total','N sem embedding ≈ 12·camadas·d²','L(N) do ajuste'], G3.map(g=>['GPT-3 '+g.nm, String(g.nl), String(g.d), g.tot, sci(g.N), api.nf(L(g.N),3)]));
        return ctl;
      }},
    {name:'Temperatura', prov:'calc', note:'Escores (logits) <b>ilustrativos</b> para o token depois de “O gato subiu no”; a softmax com temperatura é calculada exatamente. À esquerda, a distribuição para o T atual (contorno tracejado = T = 1); à direita, a entropia da distribuição em função de T. T → 0 vira a escolha gulosa (argmax); T grande aproxima o sorteio uniforme. Passe o mouse no painel da direita para escolher T.',
      fn: api => {
        const {ctx, W, H} = api, n = ZW.length, Tmin = .1, Tmax = 3;
        const ent = T => { const p = soft(Z,T); return -p.reduce((a,v)=>a+(v>0?v*Math.log2(v):0),0); };
        const split = Math.round(W*.56);
        const Fb = {x0:30, x1:split-8, y0:26, y1:H-40};
        const F = api.frame({l:split+34, r:12, t:26, b:40, xmin:Tmin, xmax:Tmax, ymin:0, ymax:3.2, xt:[.5,1,1.5,2,2.5,3], yt:[0,1,2,3], xl:'temperatura T', xf:v=>api.nf(v,1), yf:v=>String(v)});
        const curve = Array.from({length:120},(_,i)=>{ const T = Tmin+(Tmax-Tmin)*i/119; return [T, ent(T)]; });
        api.legend([{name:'probabilidade no T atual', col:DL.SER[0]},{name:'T = 1 (referência)', col:DL.TOK.t2, type:'dash'},{name:'entropia (bits)', col:DL.SER[3], type:'ln'}]);
        api.table(['Token', ...[.3,.7,1,1.5,2.5].map(T=>'T = '+api.nf(T,1))], ZW.map((w,i)=>[w, ...[.3,.7,1,1.5,2.5].map(T=>api.nf(soft(Z,T)[i],3))]));
        const p1 = soft(Z,1), t0 = api.now(); let hT = null;
        function draw(){
          const T = hT!=null ? hT : .2 + 2.6*(.5-.5*Math.cos((api.now()-t0)/1800)), p = soft(Z,T), bw = (Fb.x1-Fb.x0)/n;
          api.clear(); F.draw();
          ctx.strokeStyle = DL.TOK.axis; ctx.beginPath(); ctx.moveTo(Fb.x0, Fb.y1+.5); ctx.lineTo(Fb.x1, Fb.y1+.5); ctx.stroke();
          [0,.25,.5,.75,1].forEach(v=>{ const y = Fb.y1-(Fb.y1-Fb.y0)*v; ctx.strokeStyle = DL.TOK.grid; ctx.beginPath(); ctx.moveTo(Fb.x0, Math.round(y)+.5); ctx.lineTo(Fb.x1, Math.round(y)+.5); if (v) ctx.stroke(); api.text(api.nf(v,2), Fb.x0-4, y+4, {align:'right', size:9.5, col:DL.TOK.t3}); });
          ZW.forEach((w,i)=>{ const x = Fb.x0+i*bw+bw*.15, ww = bw*.7, h = (Fb.y1-Fb.y0)*p[i], h1 = (Fb.y1-Fb.y0)*p1[i];
            api.rbar(x, Fb.y1-h, ww, h, DL.SER[0], false);
            ctx.save(); ctx.setLineDash([3,3]); ctx.strokeStyle = DL.TOK.t2; ctx.strokeRect(x+.5, Fb.y1-h1+.5, ww-1, h1); ctx.restore();
            ctx.save(); ctx.translate(x+ww/2, Fb.y1+6); ctx.rotate(-Math.PI/5); api.text(w, 0, 0, {align:'right', base:'middle', size:10, col:DL.TOK.t2}); ctx.restore(); });
          api.text('T = '+api.nf(T,2), Fb.x0, 14, {size:11.5, col:DL.TOK.t1, weight:700});
          api.text('p(telhado) = '+api.nf(p[0],2), Fb.x1, 14, {size:11, col:DL.TOK.t2, weight:600, align:'right'});
          api.line(F, curve, {col:DL.SER[3]});
          const e = ent(T); api.dot(F.X(T), F.Y(e), 4.5, DL.SER[3]);
          api.text(api.nf(e,2)+' bits', F.X(T)+(T>2.2?-8:8), F.Y(e)-8, {size:10.5, col:DL.TOK.t1, weight:700, align:T>2.2?'right':'left'});
          api.text('máximo log₂8 = 3 bits', F.x1, F.Y(3)-6, {size:9.5, col:DL.TOK.t3, align:'right'});
          ctx.save(); ctx.strokeStyle = DL.TOK.t3; ctx.setLineDash([2,3]); ctx.beginPath(); ctx.moveTo(F.x0, Math.round(F.Y(3))+.5); ctx.lineTo(F.x1, Math.round(F.Y(3))+.5); ctx.stroke(); ctx.restore();
          return true;
        }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null){ hT = null; api.untip(); return; }
          if (x>=F.x0 && x<=F.x1){ hT = Math.max(Tmin, Math.min(Tmax, F.IX(x))); api.tip(`<b>T = ${api.nf(hT,2)}</b><br>entropia: ${api.nf(ent(hT),2)} bits<br>p(telhado) = ${api.nf(soft(Z,hT)[0],3)}`, x, y); }
          else { hT = null; const i = Math.floor((x-Fb.x0)/((Fb.x1-Fb.x0)/n)); if (i>=0&&i<n){ const T = .2 + 2.6*(.5-.5*Math.cos((api.now()-t0)/1800)); api.tip(`<b>${ZW[i]}</b><br>escore z = ${api.nf(Z[i],1)}<br>p(T = 1) = ${api.nf(p1[i],3)}`, x, y); } else api.untip(); } });
        return {};
      }}
  ],
  cards:{
    oque:'Pilha de blocos <b>decoder</b> do Transformer com atenção causal, pré-treinada para prever o próximo token em grandes corpora; gera texto de forma autorregressiva, um token por vez.',
    intuicao:'Para adivinhar bem a próxima palavra de qualquer texto, o modelo precisa absorver gramática, fatos, estilo e até raciocínio simples. Treinado o bastante, “continuar um texto” vira uma interface universal: basta escrever o começo certo.',
    quando:'Geração de texto e código, diálogo, resumo, tradução e extração via prompt; base dos grandes modelos de linguagem atuais, que acrescentam ajuste por instruções e por preferência humana.',
    limite:'Custo de inferência proporcional ao comprimento gerado (um token por passada); contexto finito; pode produzir texto fluente porém falso (alucinação); herda vieses dos dados; só olha para a esquerda.',
    custo:'GPT-1: 117 M de parâmetros (BooksCorpus, mais de 7 mil livros). GPT-2: 1,5 B (WebText, 8 milhões de documentos). GPT-3: 175 B, 300 bilhões de tokens de treino. Treino ≈ 6·N·D FLOPs (Kaplan et al.).'
  },
  refs:[
    {k:'paper', t:'Radford, A.; Narasimhan, K.; Salimans, T.; Sutskever, I. (2018). Improving language understanding by generative pre-training. Relatório técnico, OpenAI.', u:'https://cdn.openai.com/research-covers/language-unsupervised/language_understanding_paper.pdf'},
    {k:'paper', t:'Radford, A.; Wu, J.; Child, R.; Luan, D.; Amodei, D.; Sutskever, I. (2019). Language models are unsupervised multitask learners. Relatório técnico, OpenAI.', u:'https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf'},
    {k:'paper', t:'Brown, T. B.; Mann, B.; Ryder, N. et al. (2020). Language models are few-shot learners. NeurIPS 33. arXiv:2005.14165.', u:'https://arxiv.org/abs/2005.14165'},
    {k:'paper', t:'Kaplan, J.; McCandlish, S.; Henighan, T. et al. (2020). Scaling laws for neural language models. arXiv:2001.08361.', u:'https://arxiv.org/abs/2001.08361'},
    {k:'paper', t:'Holtzman, A.; Buys, J.; Du, L.; Forbes, M.; Choi, Y. (2020). The curious case of neural text degeneration. ICLR. arXiv:1904.09751.', u:'https://arxiv.org/abs/1904.09751'},
    {k:'soft', t:'Karpathy, A. nanoGPT — implementação mínima de GPT em PyTorch.', u:'https://github.com/karpathy/nanoGPT'}
  ],
  books:[['raschka','Caps. 4–5 — GPT do zero e pré-treino em texto não rotulado'],['alammar','Cap. 3 — Looking Inside Large Language Models'],['tunstall','Cap. 5 — Text Generation'],['prince','Cap. 12 — Transformers'],['bishop','Cap. 12 — Transformers']]
});
})();
