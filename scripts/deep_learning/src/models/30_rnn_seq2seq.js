/* Seq2Seq (Sutskever, Vinyals & Le, 2014) e atenção aditiva (Bahdanau, Cho & Bengio, 2014).
   Diagrama no espírito da Fig. 1 de Bahdanau et al. (BiRNN → anotações → pesos α → contexto → decoder),
   com zoom no modelo de alinhamento e o contraste do vetor fixo (Fig. 1 de Sutskever et al.). */
(function(){
const CX = [95,215,335,455];                       /* colunas da origem */
const SRC = ['the','cat','sleeps','&lt;eos&gt;'];
const AL = [.08,.80,.09,.03];                      /* α_2j para gerar “chat” */
const EV = [-1.03,1.28,-.91,-2.01];                /* escores e_2j que geram esses α */
const SUB = '₀₁₂₃₄₅₆₇₈₉';

DL.model({
  id:'seq2seq', name:'Seq2Seq + Atenção', full:'encoder–decoder recorrente com alinhamento suave', year:2014,
  authors:'Sutskever, Vinyals & Le · Bahdanau, Cho & Bengio', venue:'NeurIPS 2014 · ICLR 2015',
  fam:'rnn', tipo:'sup', apps:['nlp'], parent:'lstm',
  summary:'Um encoder lê a frase de origem e um decoder escreve a tradução. Sutskever et al. espremem a origem num vetor fixo; Bahdanau et al. deixam o decoder consultar todas as palavras da origem a cada passo, com pesos aprendidos: nasce a atenção, ideia central do Transformer.',
  diaTitle:'encoder bidirecional, alinhamento suave e decoder',
  vb:'0 0 960 560',
  legend:['box','op','edge'],
  diagram: D => {
    const sb = D.sb;
    let enc = '', att = '';
    CX.forEach((cx,j)=>{
      const s = SUB[j+1];
      enc += D.box({x:cx-38,y:426,w:76,h:24,t:'h'+s,fs:13,s:0,n:0,badge:false,rx:5});
      enc += D.box({x:cx-38,y:450,w:76,h:24,t:'h'+s,fs:13,s:0,n:0,badge:false,rx:5,c:'soft'});
      enc += `<g ${D.dat({s:0,n:0},[])} style="--bc:${D.hue(0)}"><path d="M${cx-30} 438 h17" stroke="#5f6b78" stroke-width="1.5" fill="none"/><polygon points="${cx-11},438 ${cx-17},434.6 ${cx-17},441.4" fill="#5f6b78"/><path d="M${cx-28} 462 h17" stroke="#5f6b78" stroke-width="1.5" fill="none"/><polygon points="${cx-30},462 ${cx-24},458.6 ${cx-24},465.4" fill="#5f6b78"/></g>`;
      enc += D.edge([[cx,506],[cx,474]],{s:0,n:0,flow:false});
      enc += D.edge([[cx,426],[cx,392]],{s:0,n:0});
      if (j<3){ enc += D.edge([[cx+38,438],[cx+82,438]],{s:0,n:0}); enc += D.edge([[cx+82,462],[cx+38,462]],{s:0,n:0}); }
      enc += D.box({x:cx-32,y:362,w:64,h:30,t:sb('h',String(j+1)),m:true,fs:17,s:0,n:0,hot:[0,2],badge:false,id:'ann'+j});
      /* multiplicadores α_ij e ligações até a soma (largura ∝ α) */
      att += D.edge([[cx,362],[cx,336]],{s:3,n:3,flow:false});
      att += D.op({x:cx,y:324,r:12,t:'×',s:3,n:3,hot:[3]});
      att += D.bars({x:cx+17,y:300,w:14,h:48,vals:[AL[j]],max:1,s:3,n:3,vlabels:[DL.util.nf(AL[j],2)]});
      att += D.edge([[cx,312],[275,221]],{curve:true,vert:true,s:4,n:4,flow:Math.max(1,Math.round(AL[j]*4))}).replace('<path class="ln"', `<path class="ln" style="stroke-width:${(1.2+7*AL[j]).toFixed(1)}px"`);
    });
    return `
    <!-- DECODER -->
    ${D.plate({x:30,y:24,w:556,h:136,label:'DECODER RECORRENTE · n = 1000',s:2,n:5,hot:[5]})}
    ${D.edge([[46,122],[93,122]],{s:2,n:5,label:'s₀',lx:62,ly:114})}
    ${D.box({x:93,y:100,w:84,h:42,t:sb('s','1'),sub:'= s<tspan dy="3" font-size="80%">i−1</tspan>',m:true,s:2,n:2,hot:[2],badge:false})}
    ${D.edge([[177,122],[233,122]],{s:2,n:5,hot:[5]})}
    ${D.box({x:233,y:100,w:84,h:42,t:sb('s','2'),sub:'= s<tspan dy="3" font-size="80%">i</tspan>',m:true,s:2,n:5,hot:[4,5],c:'dark'})}
    ${D.edge([[317,122],[373,122]],{s:5,n:5,dash:true})}
    ${D.box({x:373,y:100,w:84,h:42,t:sb('s','3'),m:true,s:5,n:5,hot:[],c:'ghost',badge:false})}
    ${D.edge([[457,122],[510,122]],{s:5,n:5,dash:true,flow:false,label:'…',lx:522,ly:126,la:'start'})}
    ${D.tokens({x:100,y:40,words:['le'],w:70,h:24,s:2,n:2,hot:[2]})}
    ${D.tokens({x:240,y:40,words:['chat'],w:70,h:24,s:5,n:5,hot:[5]})}
    ${D.tokens({x:380,y:40,words:['dort'],w:70,h:24,s:5,n:5,hot:[]})}
    ${D.edge([[135,100],[135,64]],{s:2,n:2,flow:false})}
    ${D.edge([[275,100],[275,64]],{s:5,n:5})}
    ${D.edge([[415,100],[415,64]],{s:5,n:5,dash:true,flow:false})}
    ${D.edge([[170,58],[252,100]],{curve:true,vert:true,s:5,n:5,dash:true,label:'yᵢ₋₁',lx:216,ly:76})}
    ${D.edge([[310,58],[392,100]],{curve:true,vert:true,s:5,n:5,dash:true,flow:false})}
    ${D.bars({x:488,y:36,w:62,h:34,vals:[.05,.71,.09,.06,.05,.04],max:.8,gap:2,s:5,n:5})}
    ${D.txt(519,84,'p(yᵢ) · 30 mil palavras',{c:'tm',s:5,n:5,hot:[5],size:10})}
    <!-- ATENÇÃO -->
    ${D.op({x:275,y:206,r:15,t:'Σ',s:4,n:4})}
    ${D.edge([[275,191],[275,142]],{s:4,n:4,thick:true,label:'cᵢ',lx:287,ly:170,la:'start'})}
    ${D.txt(300,212,'cᵢ = Σⱼ αᵢⱼ hⱼ',{c:'tmb',a:'start',s:4,n:4,hot:[4]})}
    ${att}
    ${D.txt(44,330,'αᵢⱼ',{c:'tmb',a:'start',s:3,n:3,hot:[3]})}
    <!-- ENCODER -->
    ${enc}
    ${D.tokens({x:57,y:506,words:SRC,w:76,h:24,gap:44,s:0,n:0})}
    <g ${D.dat({s:2,n:2,hot:[2]})}><rect id="s2sRing" x="${CX[0]-37}" y="357" width="74" height="40" rx="10" fill="none" stroke="var(--bc)" stroke-width="2.6"/></g>
    ${D.txt(500,381,'∈ ℝ²⁰⁰⁰',{c:'tm',a:'start',s:0,n:0})}
    ${D.txt(545,442,'ENCODER',{c:'tk',s:0,n:0})}
    ${D.txt(545,456,'BIRNN',{c:'tk',s:0,n:0})}
    ${D.txt(545,472,'2 × 1000',{c:'tm',s:0,n:0,size:10.5})}
    ${D.txt(545,522,'emb. 620',{c:'tm',s:0,n:0,size:10.5})}
    <!-- ZOOM: modelo de alinhamento -->
    ${D.plate({x:610,y:24,w:336,h:300,label:'ZOOM · MODELO DE ALINHAMENTO',s:2,n:2,hot:[2,3]})}
    ${D.box({x:630,y:262,w:92,h:34,t:sb('s','i−1'),m:true,fs:17,s:2,n:2,badge:false})}
    ${D.box({x:830,y:262,w:92,h:34,t:'h<tspan id="zoomJ" dy="3.6" font-size="74%">j</tspan><tspan dy="-3.6">​</tspan>',m:true,fs:17,s:2,n:2,badge:false})}
    ${D.edge([[676,262],[676,236]],{s:2,n:2})}
    ${D.edge([[876,262],[876,236]],{s:2,n:2})}
    ${D.box({x:646,y:208,w:60,h:28,t:sb('W','a'),m:true,fs:15,s:2,n:2})}
    ${D.box({x:846,y:208,w:60,h:28,t:sb('U','a'),m:true,fs:15,s:2,n:2,badge:false})}
    ${D.edge([[676,208],[676,186],[764,186]],{s:2,n:2})}
    ${D.edge([[876,208],[876,186],[788,186]],{s:2,n:2})}
    ${D.op({x:776,y:186,r:12,t:'+',s:2,n:2})}
    ${D.edge([[776,174],[776,158]],{s:2,n:2})}
    ${D.box({x:746,y:130,w:60,h:28,t:'tanh',fs:12.5,s:2,n:2,badge:false})}
    ${D.edge([[776,130],[776,117]],{s:2,n:2})}
    ${D.op({x:776,y:104,r:13,t:'vᵀ',fs:12,s:2,n:2})}
    <text id="zoomE" class="tmb lbl" x="796" y="108" text-anchor="start" ${D.dat({s:2,n:2},[2])} style="--bc:${D.hue(2)}">eᵢⱼ</text>
    ${D.edge([[776,91],[776,78]],{s:3,n:3})}
    ${D.box({x:716,y:50,w:120,h:28,t:'softmax sobre j',fs:12,s:3,n:3})}
    ${D.edge([[716,64],[624,64]],{s:3,n:3,label:'αᵢⱼ',lx:668,ly:56})}
    ${D.txt(778,314,'Wₐ 1000×1000 · Uₐ 1000×2000 · vₐ ∈ ℝ¹⁰⁰⁰',{c:'tm',s:2,n:2,size:10})}
    <!-- CONTRASTE: Sutskever et al. -->
    ${D.plate({x:610,y:346,w:336,h:190,label:'CONTRASTE · SEM ATENÇÃO (SUTSKEVER, 2014)',s:1,n:1,hot:[1]})}
    ${D.txt(778,382,'a frase inteira espremida num vetor fixo v',{c:'t2',s:1,n:1,hot:[1],size:11})}
    ${D.txt(778,398,'v = 8000 números · LSTM de 4 camadas × 1000',{c:'tm',s:1,n:1,size:10})}
    ${[0,1,2,3,4,5,6].map(i=>{ const x = 626+i*46, enc = i<3, v = i===3;
      return D.box({x,y:430,w:36,h:28,t:v?'v':'',fs:13,s:1,n:1,hot:[1],badge:false,rx:5,c:v?'gold':(enc?'':'soft')})
        + (i<6 ? D.edge([[x+36,444],[x+46,444]],{s:1,n:1,flow:false}) : '')
        + D.txt(x+18,474,['sleeps','cat','the','&lt;eos&gt;','le','chat','dort'][i],{c:'tm',s:1,n:1,size:10})
        + (i>=3 ? D.txt(x+18,422,['le','chat','dort','&lt;eos&gt;'][i-3],{c:'tmb',s:1,n:1,hot:[1],size:10.5}) : ''); }).join('')}
    ${D.brace({x1:626,x2:800,y:482,label:'origem invertida',s:1,n:1})}
    ${D.brace({x1:810,x2:938,y:482,label:'decoder',s:1,n:1})}
    `;
  },
  tick:(t,k,svg)=>{
    const ring = svg.querySelector('#s2sRing'), zj = svg.querySelector('#zoomJ'), ze = svg.querySelector('#zoomE');
    if (!ring) return;
    if (k===2){
      const j = Math.floor(t/1100)%4;
      if (ring.__j===j) return; ring.__j = j;
      ring.setAttribute('x', CX[j]-37); ring.style.opacity = 1;
      if (zj) zj.textContent = String(j+1);
      if (ze) ze.textContent = 'e₂'+SUB[j+1]+' = '+DL.util.nf(EV[j],2).replace('-','−');
    } else if (ring.__j!==-1){
      ring.__j = -1; ring.style.opacity = 0;
      if (zj) zj.textContent = 'j';
      if (ze) ze.textContent = 'eᵢⱼ';
    }
  },
  steps:[
    {t:'Codificar', d:'encoder bidirecional', cap:'A frase de origem passa por duas RNNs: uma lê da esquerda para a direita (→h), a outra da direita para a esquerda (←h). A <b>anotação</b> de cada palavra concatena os dois estados, h<sub>j</sub> = [→h<sub>j</sub>; ←h<sub>j</sub>], e resume a palavra no contexto da frase inteira. No artigo: embeddings de 620 dimensões e 1000 unidades com portas em cada direção.',
      sym:[['x_j','palavra j da origem (embedding, m = 620)'],['h_j\\in\\mathbb{R}^{2000}','anotação da posição j']]},
    {t:'Gargalo', d:'vetor fixo $v$', cap:'No seq2seq de <b>Sutskever, Vinyals e Le (2014)</b>, uma LSTM de 4 camadas lê a frase (invertida, truque que aproxima o início da origem do início da tradução) e entrega ao decoder um único vetor v de 8000 números. Tudo o que o decoder sabe da origem precisa caber em v. Mesmo assim, um comitê de 5 LSTMs fez 34,81 BLEU no WMT’14 inglês→francês, contra 33,30 do sistema estatístico de referência.',
      sym:[['v','estado final do encoder'],['p(y\\mid x)=\\prod_t p(y_t\\mid v,y_{<t})','decoder condicionado só a v']]},
    {t:'Alinhar', d:'$e_{ij}=a(s_{i-1},h_j)$', cap:'<b>Bahdanau, Cho e Bengio</b> trocam o vetor fixo por uma busca: antes de gerar a palavra i, o decoder compara seu estado s<sub>i−1</sub> com <b>cada</b> anotação h<sub>j</sub> por meio de uma pequena rede, o modelo de alinhamento, que devolve um escore e<sub>ij</sub>. A mesma rede é aplicada a todas as posições j (o anel percorre as anotações).',
      sym:[['a(\\cdot)','MLP de alinhamento (n′ = 1000)'],['W_a,\\,U_a,\\,v_a','pesos do alinhamento']], ex:'e_{2j}=(-1{,}03;\\;1{,}28;\\;-0{,}91;\\;-2{,}01)', ms:5400},
    {t:'Pesar', d:'softmax $\\to\\alpha_{ij}$', cap:'Uma softmax sobre as posições da origem transforma os escores em pesos α<sub>ij</sub> positivos que somam 1: um <b>alinhamento suave</b>, aprendido sem nenhum rótulo de alinhamento. Para gerar “chat”, 80% do peso vai para a anotação de “cat”.',
      sym:[['\\alpha_{ij}','peso da posição j para a saída i'],['\\textstyle\\sum_j\\alpha_{ij}=1','distribuição sobre a origem']], ex:'\\alpha_{2,\\text{cat}}=\\frac{e^{1{,}28}}{e^{-1{,}03}+e^{1{,}28}+e^{-0{,}91}+e^{-2{,}01}}\\approx0{,}80'},
    {t:'Contexto', d:'$c_i=\\sum_j\\alpha_{ij}h_j$', cap:'O vetor de contexto é a média das anotações ponderada pelos pesos: um <b>contexto diferente para cada palavra de saída</b> (a espessura de cada ligação é α<sub>ij</sub>). Nada precisa caber num vetor único: o decoder consulta a origem inteira a cada passo, e o gradiente chega a cada palavra da origem por um caminho curto.',
      sym:[['c_i\\in\\mathbb{R}^{2000}','contexto do passo i']], ex:'c_2=0{,}08\\,h_1+0{,}80\\,h_2+0{,}09\\,h_3+0{,}03\\,h_4'},
    {t:'Decodificar', d:'$s_i=f(s_{i-1},y_{i-1},c_i)$', cap:'O decoder (RNN com portas, 1000 unidades) atualiza o estado com o estado anterior, a palavra anterior e o contexto; uma camada de saída (maxout) dá a distribuição da próxima palavra sobre 30 mil palavras, e a busca em feixe (beam search) escolhe a tradução. Foi esse mecanismo de atenção que o Transformer generalizou em 2017.',
      sym:[['s_i','estado do decoder'],['y_{i-1}','palavra anterior'],['g(\\cdot)','camada de saída (maxout)']], ms:5200}
  ],
  fm:[
    {n:0, tex:'h_j=\\big[\\overrightarrow{h}_j\\,;\\,\\overleftarrow{h}_j\\big],\\quad \\overrightarrow{h}_j=f(\\overrightarrow{h}_{j-1},x_j)', lbl:'anotações do encoder bidirecional (←h percorre de trás para frente)'},
    {n:1, tex:'p(y\\mid x)=\\prod_{t=1}^{T\'}p\\big(y_t\\mid v,\\,y_1,\\dots,y_{t-1}\\big)', lbl:'Sutskever et al.: tudo condicionado a um único vetor v'},
    {n:2, tex:'e_{ij}=v_a^{\\top}\\tanh\\!\\big(W_a\\,s_{i-1}+U_a\\,h_j\\big)', lbl:'modelo de alinhamento (atenção aditiva)'},
    {n:3, tex:'\\alpha_{ij}=\\frac{\\exp(e_{ij})}{\\sum_{k=1}^{T_x}\\exp(e_{ik})}', lbl:'softmax sobre as posições da origem'},
    {n:4, tex:'c_i=\\sum_{j=1}^{T_x}\\alpha_{ij}\\,h_j', lbl:'contexto próprio de cada passo do decoder'},
    {n:5, tex:'s_i=f(s_{i-1},y_{i-1},c_i),\\quad p(y_i\\mid y_{<i},x)=g(y_{i-1},s_i,c_i)', lbl:'decoder condicionado ao contexto'}
  ],
  charts:[
    {name:'Alinhamento (Fig. 3a)', prov:'sim', note:'<b>Reconstrução didática</b> da Fig. 3(a) de Bahdanau et al.: pesos α<sub>ij</sub> (linhas = francês gerado, colunas = inglês). A diagonal mostra que o alinhamento é quase monotônico, mas “zone économique européenne” inverte a ordem de “European Economic Area”: o modelo pula para “Area” e volta uma palavra por vez. Os valores são ilustrativos, não os do artigo. Passe o mouse nas células.',
      fn: api => {
        const {ctx, W, H} = api;
        const C = ['The','agreement','on','the','European','Economic','Area','was','signed','in','August','1992','.','<end>'];
        const R = ['L’','accord','sur','la','zone','économique','européenne','a','été','signé','en','août','1992','.','<end>'];
        const MAIN = [[[0,.86]],[[1,.88]],[[2,.8],[3,.08]],[[3,.7],[4,.14]],[[6,.68],[4,.1],[5,.1]],[[5,.78],[4,.08]],[[4,.84]],[[7,.8],[8,.06]],[[7,.5],[8,.38]],[[8,.88]],[[9,.86]],[[10,.88]],[[11,.92]],[[12,.9]],[[13,.92]]];
        const A = MAIN.map(m=>{ const row = C.map(()=>.004); m.forEach(([j,v])=>{ row[j] += v; [-1,1].forEach(d=>{ if (row[j+d]!=null) row[j+d] += .02; }); }); const s = row.reduce((a,b)=>a+b,0); return row.map(v=>v/s); });
        api.table(['francês \\ inglês', ...C], R.map((r,i)=>[r, ...A[i].map(v=>api.nf(v,2))]));
        api.legend([{name:'peso αᵢⱼ (mais escuro = maior)', col:DL.SER[0], type:'dt'},{name:'linha do decoder em destaque', col:DL.TOK.t1, type:'ln'}]);
        api.font(10.5, 500);
        const lw = Math.max(...R.map(r=>ctx.measureText(r).width))+10, top = 58;
        const x0 = lw+4, cw = (W-x0-8)/C.length, ch = (H-top-6)/R.length, y0 = top;
        const t0 = api.now(); let hv = null, cur = -1;
        function draw(){
          const t = (api.now()-t0)/1500;
          api.clear();
          C.forEach((c,j)=>{ ctx.save(); ctx.translate(x0+j*cw+cw/2, y0-5); ctx.rotate(-Math.PI/3.4); api.font(10, hv&&hv[1]===j?700:500); ctx.fillStyle = hv&&hv[1]===j?DL.TOK.t1:DL.TOK.t2; ctx.textAlign = 'left'; ctx.fillText(c, 0, 0); ctx.restore(); });
          R.forEach((r,i)=>{
            const on = (hv&&hv[0]===i) || (!hv && cur===i);
            api.text(r, x0-6, y0+i*ch+ch/2+3.5, {align:'right', size:10, col:on?DL.TOK.t1:DL.TOK.t2, weight:on?700:500});
            A[i].forEach((v,j)=>{ const p = api.ease((t-i/R.length*.85)*3); if (p<=0) return; ctx.fillStyle = '#f4f7fa'; ctx.fillRect(x0+j*cw+.5, y0+i*ch+.5, cw-1, ch-1); ctx.fillStyle = DL.SER[0]; ctx.globalAlpha = p*Math.min(1, .02+1.05*v); ctx.fillRect(x0+j*cw+.5, y0+i*ch+.5, cw-1, ch-1); ctx.globalAlpha = 1; });
          });
          const hi = hv ? hv[0] : cur;
          if (hi>=0){ ctx.strokeStyle = DL.TOK.t1; ctx.lineWidth = 1.4; ctx.strokeRect(x0+.5, y0+hi*ch+.5, C.length*cw-1, ch-1); }
          if (hv){ ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(x0+hv[1]*cw+1.5, y0+hv[0]*ch+1.5, cw-3, ch-3); }
        }
        api.loop(()=>{ const t = api.now()-t0; if (t<1700){ draw(); return true; } const c = Math.floor((t-1700)/750)%R.length; if (c!==cur){ cur = c; draw(); } return true; });
        api.hover((x,y)=>{ if (x==null){ hv = null; draw(); return; } const j = Math.floor((x-x0)/cw), i = Math.floor((y-y0)/ch);
          if (i>=0&&i<R.length&&j>=0&&j<C.length){ hv = [i,j]; draw(); api.tip(`<b>${DL.esc(R[i])} → ${DL.esc(C[j])}</b><br>α = ${api.nf(A[i][j],2)}`, x, y); } else { hv = null; draw(); api.untip(); } });
        return {};
      }},
    {name:'BLEU · Sutskever', prov:'paper', note:'BLEU no newstest2014 inglês→francês (Tabelas 1 e 2 de Sutskever et al., 2014, versão final). Inverter a origem rendeu +4,4 BLEU; o comitê de 5 LSTMs (feixe 12) foi a primeira tradução neural pura a superar o sistema estatístico de frases (33,30). Usada para reordenar a lista dos 1000 melhores do SMT, a LSTM chega a 36,5, perto do melhor resultado do WMT’14 (37,0). O valor de Bahdanau et al. (RNNsearch-50★) aparece na Tabela 1 do mesmo artigo.',
      fn: api => {
        const cats = ['LSTM, ordem normal','Bahdanau (atenção)','LSTM, origem invertida','SMT de frases (base)','5 LSTMs (comitê)','SMT + rescore LSTM','Melhor do WMT’14'];
        const kind = [0,0,0,1,0,2,1], col = [DL.SER[0], DL.SER[5], DL.SER[1]];
        const tip = ['uma LSTM, feixe 12','RNNsearch-50★, como reportado na Tab. 1 de Sutskever et al.','uma LSTM, origem invertida, feixe 12','Schwenk (2014), sistema de referência','5 LSTMs invertidas, feixe 12','SMT + LSTMs reordenando 1000 melhores','Durrani et al. (2014), reavaliado pelos autores'];
        const ctrl = DL.C.bars({cats, series:[{name:'BLEU', vals:[26.17,28.45,30.59,33.30,34.81,36.5,37.0], colf:i=>col[kind[i]]}], dec:2, min:0, max:42, hl:[4], xl:'BLEU (maior é melhor)', catHead:'Sistema',
          fmt:v=>api.nf(v, String(v).split('.')[1]&&String(v).split('.')[1].length>1?2:1), tipx:i=>DL.esc(tip[i])})(api);
        api.legend([{name:'tradução neural pura', col:col[0]},{name:'SMT (estatística)', col:col[1]},{name:'SMT + LSTM', col:col[2]}]);
        return ctrl;
      }},
    {name:'BLEU · Bahdanau', prov:'paper', note:'BLEU no newstest2014 inglês→francês (Tabela 1 de Bahdanau et al.). RNNencdec é o encoder–decoder sem atenção; o sufixo é o comprimento máximo das frases de treino; ★ = treinado por mais tempo. Sem palavras desconhecidas, o RNNsearch-50★ (36,15) supera o Moses (35,63), que ainda usa um corpus monolíngue extra de 418 milhões de palavras.',
      fn: api => DL.C.bars({cats:['RNNencdec-30','RNNsearch-30','RNNencdec-50','RNNsearch-50','RNNsearch-50★','Moses (SMT)'],
        series:[{name:'todas as frases', vals:[13.93,21.50,17.82,26.75,28.45,33.30]},{name:'sem palavras desconhecidas', vals:[24.19,31.44,26.71,34.16,36.15,35.63]}],
        dec:2, min:0, max:40, hl:[1,3,4], xl:'BLEU (maior é melhor)', catHead:'Modelo', fmt:v=>api.nf(v,2)})(api)}
  ],
  cards:{
    oque:'Arquitetura <b>encoder–decoder</b> que transforma uma sequência em outra. Sutskever et al. (2014) usam LSTMs profundas e um vetor fixo; Bahdanau et al. (2014) acrescentam a <b>atenção</b>: um contexto recalculado a cada passo do decoder como média ponderada das palavras da origem.',
    intuicao:'Um tradutor não decora a frase inteira antes de traduzir: ele volta os olhos para a palavra certa da origem a cada palavra que escreve. A atenção é esse olhar, aprendido sem nenhuma supervisão de alinhamento.',
    quando:'Tarefas sequência-para-sequência com dados pareados: tradução, sumarização, legendas de imagens, reconhecimento de fala e previsão multi-passo de séries temporais (encoder do histórico, decoder do horizonte).',
    limite:'Ainda recorrente: treino e inferência sequenciais, lentos em frases longas; custo de atenção O(T<sub>x</sub>·T<sub>y</sub>); vocabulário fechado (palavras raras viram UNK). O Transformer removeu a recorrência e manteve a atenção.',
    custo:'Sutskever et al.: 384 milhões de parâmetros, cerca de 10 dias em uma máquina com 8 GPUs. Bahdanau et al.: 1000 unidades por direção, cerca de 5 dias de treino por modelo. A atenção soma O(T<sub>x</sub>) operações a cada passo do decoder.'
  },
  refs:[
    {k:'paper', t:'Sutskever, I.; Vinyals, O.; Le, Q. V. (2014). Sequence to sequence learning with neural networks. NeurIPS 27, 3104–3112. arXiv:1409.3215.', u:'https://arxiv.org/abs/1409.3215'},
    {k:'paper', t:'Bahdanau, D.; Cho, K.; Bengio, Y. (2015). Neural machine translation by jointly learning to align and translate. ICLR. arXiv:1409.0473.', u:'https://arxiv.org/abs/1409.0473'},
    {k:'paper', t:'Cho, K. et al. (2014). Learning phrase representations using RNN encoder–decoder for statistical machine translation. EMNLP, 1724–1734.', u:'https://doi.org/10.3115/v1/D14-1179'},
    {k:'paper', t:'Luong, M.-T.; Pham, H.; Manning, C. D. (2015). Effective approaches to attention-based neural machine translation. EMNLP, 1412–1421.', u:'https://doi.org/10.18653/v1/D15-1166'},
    {k:'read', t:'Olah, C.; Carter, S. (2016). Attention and augmented recurrent neural networks. Distill.', u:'https://doi.org/10.23915/distill.00001'},
    {k:'read', t:'Alammar, J. (2018). Visualizing a neural machine translation model (mechanics of seq2seq models with attention).', u:'https://jalammar.github.io/visualizing-neural-machine-translation-mechanics-of-seq2seq-models-with-attention/'}
  ],
  books:[['d2l','Modern RNNs — encoder–decoder e seq2seq; Attention — Bahdanau'],['goodfellow','Cap. 10 — 10.4 Encoder-Decoder Sequence-to-Sequence Architectures'],['geron','Cap. 16 — Natural Language Processing with RNNs and Attention'],['tunstall','Cap. 1 — Hello Transformers (encoder–decoder e atenção)'],['chollet','Cap. 11 — Deep learning for text']]
});
})();
