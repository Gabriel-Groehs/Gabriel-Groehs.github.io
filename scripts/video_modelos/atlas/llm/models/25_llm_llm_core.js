/* Geração autoregressiva e decodificação — logits do gráfico da página ("O modelo foi treinado com …"),
   decoder de 8B estilo Llama 3 (32 blocos, d = 4096, |V| = 128 256). Probabilidades calculadas com softmax(z/T). */
(function(){
const TK = ['LoRA','dados','DPO','GPUs','amor','pizza'];
const Z = [3.1,2.6,2.0,1.4,-0.5,-1.5];
const P = T => { const e = Z.map(z=>Math.exp(z/T)), s = e.reduce((a,b)=>a+b,0); return e.map(v=>v/s); };
const H = p => -p.reduce((a,q)=>a+(q>0?q*Math.log2(q):0),0);
const rv = (i,j,s)=>.18+.72*(((i*7+j*13+s*5)%11)/10);
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);

DL.model({
  id:'llm_core', name:'Geração autoregressiva', full:'Decoder causal, logits e decodificação: temperatura, top-k e top-p', year:2020,
  authors:'Ari Holtzman, Jan Buys, Li Du, Maxwell Forbes & Yejin Choi', venue:'ICLR 2020 (nucleus sampling)',
  fam:'llm', tipo:'gen', apps:['nlp','gen'],
  summary:'Um LLM só sabe prever o próximo token. Gerar texto é repetir essa previsão em laço, e a forma de sortear (temperatura, top-k, top-p) muda o resultado tanto quanto o próprio modelo.',
  diaTitle:'do contexto aos logits e ao sorteio do próximo token',
  vb:'0 0 960 560',
  legend:['box','ten','edge'],
  diagram: D => {
    const sb = D.sb, E = edgeOf(D);
    const xs = [61,129,197,265,333];
    /* logits: barras com sinal a partir do zero */
    const z0 = 884, zs = 15;
    let lg = '';
    Z.forEach((z,i)=>{
      const y = 52 + i*24, w = Math.abs(z)*zs, x = z>=0 ? z0 : z0-w;
      lg += `<rect class="grx" x="${x}" y="${y}" width="${w.toFixed(1)}" height="15" rx="2" fill="var(--bc)" fill-opacity="${i<3?.88:.5}" ${D.dat({s:2,n:2})}/>`;
      lg += D.txt(852, y+12, `${TK[i]} ${String(z).replace('.',',').replace('-','−')}`, {c:'tm', a:'end', s:2, n:2, hot:[2]});
    });
    /* temperatura: três distribuições */
    let tp = '';
    [[0.3,668],[0.7,764],[1.5,860]].forEach(([T,x])=>{
      const p = P(T);
      tp += D.bars({x, y:368, w:76, h:84, vals:p, max:.85, gap:3, s:3, n:3, hot:T===0.7?[3]:[]});
      tp += D.txt(x+38, 470, 'T = '+String(T).replace('.',','), {c:'tmb', s:3, n:3, hot:T===0.7?[3]:[]});
      tp += D.txt(x+38, 487, 'H = '+H(p).toFixed(2).replace('.',',')+' bit', {c:'tm', s:3, n:3, hot:[3], size:10.5});
    });
    /* top-p: probabilidades ordenadas (T = 0,7) e massa acumulada */
    const p7 = P(0.7); let cum = 0, nuc = '';
    p7.forEach((q,i)=>{
      cum += q; const y = 322 + i*24, keep = i<3;
      nuc += D.txt(408, y+12, TK[i], {c:'tm', a:'end', s:4, n:4, hot:keep?[4]:[]});
      nuc += `<rect class="grx" x="416" y="${y}" width="${Math.max(2,q*210).toFixed(1)}" height="15" rx="2" fill="var(--bc)" fill-opacity="${keep?.88:.22}" ${D.dat({s:4,n:4})}/>`;
      nuc += D.txt(596, y+12, 'Σ '+cum.toFixed(2).replace('.',','), {c:keep?'tmb':'tm', a:'end', s:4, n:4, hot:keep?[4]:[]});
    });
    /* régua acumulada da amostragem (q renormalizado) */
    const q = p7.slice(0,3), qs = q.reduce((a,b)=>a+b,0), qn = q.map(v=>v/qs);
    let rul = '', acc = 0; const rx = 40, rw = 250;
    qn.forEach((v,i)=>{
      rul += `<rect class="grx" x="${(rx+acc*rw).toFixed(1)}" y="352" width="${(v*rw-2).toFixed(1)}" height="28" rx="3" fill="var(--bc)" fill-opacity="${[.9,.55,.32][i]}" ${D.dat({s:5,n:5})}/>`;
      rul += D.txt(rx+(acc+v/2)*rw, 398, TK[i], {c:'tm', s:5, n:5, hot:[5], size:10.5});
      acc += v;
    });
    return `
    ${D.plate({x:16,y:30,w:358,h:236,label:'CONTEXTO · 5 TOKENS',s:0,n:0,hot:[0]})}
    ${D.tokens({id:'ctx',x:30,y:56,words:['O','modelo','foi','treinado','com'],w:62,h:26,gap:6,s:0,n:0})}
    ${xs.map(x=>E([[x,82],[x,100]],{s:0,n:0,flow:false})+D.vec({x:x-6,y:102,len:6,cell:12,gap:2,s:0,n:0,vals:(i,j)=>rv(i,x,2),badge:false})).join('')}
    ${D.txt(197,208,'X = E[x] ∈ ℝ⁵ˣ⁴⁰⁹⁶',{c:'tmb',s:0,n:0,hot:[0]})}
    ${D.txt(197,232,'embeddings de 4096 dimensões',{c:'t2',s:0,n:0,hot:[0]})}
    ${E([[352,150],[408,150]],{s:1,n:1})}
    ${D.plate({x:392,y:30,w:250,h:236,label:'DECODER CAUSAL × 32',s:1,n:1,hot:[1]})}
    ${D.maps({x:412,y:64,w:112,h:120,k:4,off:8,label:'bloco × 32',dims:'d = 4096 · 32 cabeças',s:1,n:1,
      inner:`<text class="t2" x="492" y="122" text-anchor="middle">atenção causal</text><text class="t2" x="492" y="140" text-anchor="middle">+ MLP (SwiGLU)</text><text class="t2" x="492" y="158" text-anchor="middle">+ residual</text>`})}
    ${D.grid({x:566,y:172,rows:5,cols:5,cell:12,gap:2,s:1,n:1,vals:(i,j)=>j<=i?.75-.1*(i-j):0,badge:false})}
    ${D.txt(599,256,'máscara causal',{c:'t2',s:1,n:1,hot:[1]})}
    ${E([[548,104],[670,104]],{s:1,n:1,label:sb('h','5')+' ∈ ℝ⁴⁰⁹⁶',lx:606,ly:96})}
    <!-- cabeça LM -->
    ${D.plate({x:652,y:30,w:292,h:236,label:'CABEÇA LM · LOGITS',s:2,n:2,hot:[2]})}
    ${D.box({x:670,y:79,w:92,h:50,t:sb('W','out'),sub:'4096 × |V|',m:true,fs:18,s:2,n:2})}
    ${E([[762,104],[780,104]],{s:2,n:2,flow:false})}
    ${lg}
    <line x1="${z0}" y1="46" x2="${z0}" y2="${52+5*24+20}" stroke="#8d99a7" stroke-width="1" ${D.dat({s:2,n:2,hot:[]})}/>
    ${D.txt(830,212,'logits z ∈ ℝ¹²⁸ ²⁵⁶',{c:'tmb',s:2,n:2,hot:[2]})}
    ${D.txt(830,234,'um escore por token do vocabulário',{c:'t2',s:2,n:2,hot:[2]})}
    <!-- temperatura -->
    ${E([[862,244],[862,316]],{s:3,n:3})}
    ${D.plate({x:652,y:290,w:292,h:250,label:'TEMPERATURA',s:3,n:3,hot:[3]})}
    ${D.box({x:796,y:316,w:132,h:32,t:'softmax(z / T)',fs:12.5,s:3,n:3})}
    ${tp}
    ${D.txt(798,516,'T baixo concentra, T alto espalha',{c:'t2',s:3,n:3,hot:[3]})}
    <!-- top-p -->
    ${E([[664,410],[628,410]],{s:4,n:4,label:'T = 0,7',lx:646,ly:402})}
    ${D.plate({x:334,y:290,w:302,h:250,label:'TOP-P (NÚCLEO) · p = 0,9',s:4,n:4,hot:[4]})}
    ${nuc}
    <line x1="350" y1="389.5" x2="620" y2="389.5" stroke="var(--bc)" stroke-width="1.6" stroke-dasharray="5 4" ${D.dat({s:4,n:4})}/>
    ${D.txt(485,486,'corte em Σ ≥ 0,9, depois renormaliza',{c:'t2',s:4,n:4,hot:[4]})}
    ${D.txt(485,512,'q = (0,59; 0,29; 0,12)',{c:'tmb',s:4,n:4,hot:[4]})}
    <!-- amostragem -->
    ${E([[350,366],[300,366]],{s:5,n:5})}
    ${D.plate({x:16,y:290,w:302,h:250,label:'AMOSTRAGEM E LAÇO',s:5,n:5,hot:[5]})}
    ${D.txt(40,340,'régua acumulada de q',{c:'t2',a:'start',s:5,n:5,hot:[5]})}
    ${rul}
    <line x1="${rx+.42*rw}" y1="344" x2="${rx+.42*rw}" y2="388" stroke="var(--bc)" stroke-width="2.4" ${D.dat({s:5,n:5})}/>
    ${D.txt(rx+.42*rw,420,'u = 0,42 → LoRA',{c:'tmb',s:5,n:5,hot:[5]})}
    ${D.tokens({id:'ctx2',x:34,y:446,words:['…','treinado','com','LoRA'],w:62,h:26,gap:6,s:5,n:5,hotf:i=>i===3?[5]:[]})}
    ${D.txt(166,500,'x₆ entra no contexto e o laço',{c:'t2',s:5,n:5,hot:[5]})}
    ${D.txt(166,518,'repete até ⟨eos⟩ ou max_new_tokens',{c:'t2',s:5,n:5,hot:[5]})}
    `;
  },
  steps:[
    {t:'Contexto', d:'$p(x_t\\mid x_{<t})$', cap:'Um LLM decoder-only modela a probabilidade do próximo token dado o prefixo. Os 5 tokens do prompt viram embeddings, uma matriz X de 5 × 4096, e gerar é repetir essa previsão em laço.',
      ex:'X=E[\\text{O},\\dots,\\text{com}]\\in\\mathbb{R}^{5\\times4096}'},
    {t:'Decoder causal', d:'32 blocos', cap:'Trinta e dois blocos de atenção causal e MLP refinam cada posição, e a máscara impede que um token veja o futuro. Só o vetor da última posição, h₅, decide o próximo token.',
      sym:[['M_{ij}=-\\infty','se j > i (futuro)'],['h_5\\in\\mathbb{R}^{4096}','estado da última posição']]},
    {t:'Logits', d:'$z=h_5W_{\\text{out}}$', cap:'A cabeça de linguagem projeta h₅ sobre o vocabulário inteiro: um escore (logit) para cada um dos 128 256 tokens. Os maiores aqui são LoRA 3,1, dados 2,6 e DPO 2,0.',
      ex:'z=(3{,}1;\\,2{,}6;\\,2{,}0;\\,1{,}4;\\,-0{,}5;\\,-1{,}5)'},
    {t:'Temperatura', d:'$\\operatorname{softmax}(z/T)$', cap:'Dividir os logits por T antes da softmax regula a ousadia: T baixo concentra a massa no favorito, T alto espalha. Com T = 0,7, LoRA leva 56% e a entropia cai de 1,86 para 1,59 bit.',
      ex:'T=0{,}7:\\;p=(0{,}56;\\,0{,}27;\\,0{,}12;\\,0{,}05;\\dots)'},
    {t:'Top-p (núcleo)', d:'massa ≥ 0,9', cap:'O nucleus sampling guarda o menor conjunto de tokens cuja massa acumulada chega a p. Com p = 0,9 sobram LoRA, dados e DPO (0,95), e as probabilidades são renormalizadas.',
      ex:'q=(0{,}59;\\,0{,}29;\\,0{,}12)'},
    {t:'Amostrar e repetir', d:'$x_6\\sim q$', cap:'Um número u uniforme escolhe o token na régua acumulada: u = 0,42 cai em LoRA. O token entra no contexto e o laço recomeça até ⟨eos⟩; com T → 0 a decodificação vira gulosa.',
      ex:'u=0{,}42<0{,}59\\;\\Rightarrow\\;x_6=\\text{LoRA}', ms:5200}
  ],
  fm:[
    {n:0, tex:'p(x_{1:T})=\\prod_{t=1}^{T}p_\\theta(x_t\\mid x_{<t})', lbl:'fatoração autoregressiva'},
    {n:1, tex:'h_t=\\operatorname{Decoder}_{\\times32}\\big(E[x_{\\le t}]\\big)\\in\\mathbb{R}^{4096}', lbl:'blocos causais: cada posição só vê o passado'},
    {n:2, tex:'z=h_tW_{\\text{out}}\\in\\mathbb{R}^{|V|},\\quad|V|=128\\,256', lbl:'cabeça de linguagem: um logit por token'},
    {n:3, tex:'p_i=\\frac{\\exp(z_i/T)}{\\sum_{j}\\exp(z_j/T)}', lbl:'softmax com temperatura'},
    {n:4, tex:'V^{(p)}=\\arg\\min_{V\'}|V\'|\\;\\;\\text{s.a.}\\sum_{x\\in V\'}p(x)\\ge p', lbl:'núcleo (top-p): menor conjunto com massa ≥ p'},
    {n:5, tex:'x_{t+1}\\sim q(x)=\\frac{p(x)\\,\\mathbb{1}[x\\in V^{(p)}]}{\\sum_{y\\in V^{(p)}}p(y)}', lbl:'sorteio no núcleo renormalizado'}
  ],
  charts:[
    {name:'Temperatura × distribuição', prov:'calc', note:'Softmax(z/T) sobre os seis logits do exemplo da página (“O modelo foi treinado com …”). Com T = 0,3 o favorito leva 82%; com T = 1,5 a distribuição achata e tokens absurdos como “pizza” ganham chance.',
      fn: api => DL.C.bars({cats:TK, series:[0.3,0.7,1.5].map(T=>({name:'T = '+String(T).replace('.',','), vals:P(T).map(v=>v*100)})), dec:1, unit:'%', max:90, xl:'probabilidade do próximo token (%)', catHead:'Token', labelAll:false, legend:true})(api)},
    {name:'Entropia × T', prov:'calc', note:'Entropia (bits) da distribuição do próximo token em função da temperatura, para os mesmos logits. T → 0 tende à decodificação gulosa (0 bit); T alto se aproxima do uniforme, log₂ 6 ≈ 2,58 bits.',
      fn: api => { const Ts = Array.from({length:60},(_,i)=>0.05+i*0.05);
        return DL.C.lines({xmin:0, xmax:3, ymin:0, ymax:2.7, xl:'temperatura T', yl:'entropia (bits)', xt:[0,.5,1,1.5,2,2.5,3], yt:[0,.5,1,1.5,2,2.5], xf:v=>String(v).replace('.',','), yf:v=>String(v).replace('.',','), tf:v=>api.nf(v,2)+' bit',
          series:[{name:'H(T)', pts:Ts.map(T=>[T, H(P(T))]), col:DL.SER[0]},{name:'uniforme log₂ 6', pts:Ts.map(T=>[T, Math.log2(6)]), col:'#8a96a3', dash:[5,4], w:1.5}],
          marks:[{x:0.7, label:'T = 0,7'}]})(api); }}
  ],
  cards:{
    oque:'Geração token a token: o decoder estima p(x<sub>t</sub> | x<sub>&lt;t</sub>), a cabeça LM produz logits sobre o vocabulário e a decodificação (temperatura, top-k, top-p) escolhe o próximo token.',
    intuicao:'O modelo propõe uma lista ordenada de palpites com pesos; a temperatura decide quão ousado ser e o top-p corta a cauda de palpites absurdos antes do sorteio.',
    quando:'RAG e extração: T ≈ 0 a 0,3. Escrita (o LLM Twin escrevendo posts): T ≈ 0,7 a 0,9 com top-p 0,9. Sempre limite max_new_tokens e defina sequências de parada.',
    limite:'Temperatura alta com contexto longo aumenta alucinações; a gulosa repete e degenera; cada token exige uma passada inteira do modelo.',
    custo:'Uma passada do decoder por token (≈ 2N FLOPs para N parâmetros) mais a projeção 4096 × 128 256 da cabeça LM.'
  },
  refs:[
    {k:'paper', t:'Holtzman, A.; Buys, J.; Du, L.; Forbes, M.; Choi, Y. (2020). The Curious Case of Neural Text Degeneration. ICLR 2020. arXiv:1904.09751.', u:'https://arxiv.org/abs/1904.09751'},
    {k:'paper', t:'Vaswani, A. et al. (2017). Attention Is All You Need. NeurIPS 30. arXiv:1706.03762.', u:'https://arxiv.org/abs/1706.03762'},
    {k:'paper', t:'Fan, A.; Lewis, M.; Dauphin, Y. (2018). Hierarchical Neural Story Generation (amostragem top-k). ACL 2018. arXiv:1805.04833.', u:'https://arxiv.org/abs/1805.04833'},
    {k:'paper', t:'Sennrich, R.; Haddow, B.; Birch, A. (2016). Neural Machine Translation of Rare Words with Subword Units (BPE). ACL 2016. arXiv:1508.07909.', u:'https://arxiv.org/abs/1508.07909'},
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'}
  ],
  books:[['raschka','Cap. 5 — Pretraining on unlabeled data (estratégias de decodificação)']]
});
})();
