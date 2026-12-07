/* Mamba — Gu & Dao (2023, arXiv:2312.00752; COLM 2024): SSM seletivo (S6) + varredura paralela consciente do hardware.
   Gráficos: seletividade (Teorema 1, cálculo), memória × contexto (cálculo com as configurações do artigo) e Tabela 1 (cópia seletiva). */
(function(){
/* estado de brinquedo: A_n = −(n+1) (S4D-Real), B = 1, ZOH exato; tokens com (valor, Δ) */
const TOK = [['gato',1,2.5],['·',.1,.05],['·',-.1,.05],['preto',-.8,2],['·',.05,.05],['?',.2,.3]];
const HS = (()=>{ const h = [0,0,0,0], out = []; TOK.forEach(([,v,d])=>{ for (let n=0;n<4;n++){ const A = -(n+1), Ab = Math.exp(d*A); h[n] = Ab*h[n] + (Ab-1)/A*v; } out.push(h.slice()); }); return out; })();
const YS = HS.map(h=>h.reduce((s,v)=>s+v,0)*.5);
const CX = i => 584+64*i;
const nf = (v,d=2) => v.toFixed(d).replace('.',',').replace('-','−');
/* árvore do scan (up-sweep): níveis 0..3 */
const TX = j => 776+21*j, TY = [490,462,434,406];
const tnode = (l,j) => { const span = 1<<l; let s = 0; for (let q=0;q<span;q++) s += TX(j*span+q); return [s/span, TY[l]]; };

DL.model({
  id:'mamba', name:'Mamba', full:'Mamba: Linear-Time Sequence Modeling with Selective State Spaces', year:2023,
  authors:'Albert Gu & Tri Dao', venue:'arXiv:2312.00752 · COLM 2024',
  fam:'fr', tipo:'sup', apps:['nlp','ts','audio'], parent:'lstm',
  summary:'Um modelo de espaço de estados (SSM) cujos parâmetros B, C e o passo Δ passam a depender da entrada: o modelo escolhe, token a token, o que gravar e o que esquecer, como as portas de uma LSTM. Sem atenção, o custo cresce linearmente com o comprimento e a memória de inferência é constante; uma varredura paralela feita na SRAM da GPU mantém o treino rápido.',
  diaTitle:'bloco Mamba e SSM seletivo (S6): projeção, convolução, seleção, recorrência, porta e varredura paralela',
  vb:'0 0 960 520',
  legend:['box','op','edge'],
  diagram: D => {
    const sb = D.sb;
    /* colunas do zoom */
    let cols = '';
    TOK.forEach(([w,v,d],i)=>{
      const cx = CX(i), bh = Math.max(2, d/2.5*62);
      cols += `<rect class="gr" x="${cx-24}" y="${(292-bh).toFixed(1)}" width="12" height="${bh.toFixed(1)}" rx="2" fill="var(--bc)" fill-opacity="${d>1?.9:.45}" ${D.dat({s:3,n:3,style:`transition-delay:${i*60}ms`})}/>`;
      cols += D.edge([[cx,300],[cx,209]],{s:4,n:4,flow:i===0,label:i===0?sb('B̄','t')+'x':'',lx:cx+4,ly:258,la:'start'});
      cols += D.vec({x:cx-6.5,y:150,len:4,cell:13,gap:1,id:'mbH'+i,s:4,n:4,hot:[4],badge:false,
        vals:(r)=>HS[i][r], colf:v=>v>=0?'#1f4e8c':'#b8902c', opf:v=>.08+.86*Math.min(1,Math.abs(v))});
      if (i<5) cols += D.edge([[cx+9,177],[cx+55,177]],{s:4,n:4,label:i===0?'Ā':'',lx:cx+32,ly:171});
      cols += D.edge([[cx,146],[cx,72]],{s:5,n:5,flow:false,label:i===5?sb('C','t'):'',lx:cx+5,ly:112,la:'start'});
    });
    let ych = '';
    YS.forEach((y,i)=>{ ych += `<g class="tok" ${D.dat({s:5,n:5,hot:[5],style:`transition-delay:${i*60}ms`})}><rect x="${CX(i)-22}" y="50" width="44" height="22" rx="5"/><text x="${CX(i)}" y="65" text-anchor="middle" style="font-size:11px">${nf(y,1)}</text></g>`; });
    /* árvore */
    let tree = '';
    for (let l=1;l<4;l++) for (let j=0;j<(8>>l);j++){ const p = tnode(l,j), a = tnode(l-1,2*j), b = tnode(l-1,2*j+1);
      tree += `<path id="mbE${l}_${j}" d="M${a[0]} ${a[1]-5} L${p[0]} ${p[1]+5} M${b[0]} ${b[1]-5} L${p[0]} ${p[1]+5}" stroke="#8a96a3" stroke-width="1.2" fill="none"/>`; }
    for (let l=0;l<4;l++) for (let j=0;j<(8>>l);j++){ const p = tnode(l,j); tree += `<circle id="mbN${l}_${j}" cx="${p[0]}" cy="${p[1]}" r="5" fill="${l===0?'var(--bc)':'#fff'}" stroke="var(--bc)" stroke-width="1.4"/>`; }
    return `
    <!-- BLOCO MAMBA -->
    ${D.plate({x:20,y:30,w:280,h:476,label:'BLOCO MAMBA',rep:'× N',s:0,n:0,hot:[0]})}
    ${D.box({x:115,y:452,w:100,h:36,t:'x',sub:'(B, L, D)',fs:14,s:0,n:0})}
    ${D.edge([[165,452],[165,438],[95,438],[95,424]],{s:0,n:0,r:4})}
    ${D.edge([[165,452],[165,438],[235,438],[235,424]],{s:0,n:0,r:4})}
    ${D.box({x:45,y:396,w:100,h:28,t:'Linear ↑',fs:12.5,s:0,n:0,badge:false})}
    ${D.box({x:185,y:396,w:100,h:28,t:'Linear ↑',fs:12.5,s:0,n:0,badge:false})}
    ${D.txt(165,387,'D → ED, E = 2',{c:'tm',s:0,n:0,size:9.5})}
    ${D.txt(52,446,'u',{c:'tx',a:'start',size:13,s:0,n:0})}${D.txt(272,446,'z',{c:'tx',a:'start',size:13,s:0,n:0})}
    ${D.edge([[115,470],[32,470],[32,83],[152,83]],{s:5,n:5,dash:true,flow:false,label:'residual',lx:38,ly:130,la:'start'})}
    <!-- conv + SiLU -->
    ${D.edge([[95,396],[95,370]],{s:1,n:1})}
    ${D.box({x:45,y:334,w:100,h:36,t:'Conv1d',sub:'causal · k = 4',fs:12.5,fs2:9.5,s:1,n:1})}
    ${D.edge([[95,334],[95,322]],{s:1,n:1,flow:false})}
    ${D.op({x:95,y:310,r:12,t:'σ',s:1,n:1})}
    ${D.txt(113,314,'SiLU',{c:'tm',a:'start',s:1,n:1,size:9.5})}
    ${D.edge([[95,298],[95,286]],{s:2,n:2,flow:false})}
    <!-- SSM -->
    ${D.box({x:40,y:222,w:110,h:64,t:'SSM seletivo',sub:'S6 · N = 16',c:'dark',fs:13,s:2,n:2,hot:[2,3,4]})}
    <g class="lbl" ${D.dat({s:2,n:2},[])}><path d="M150 222 L330 30 M150 286 L330 348" stroke="#9aa7b5" stroke-width="1" stroke-dasharray="3 3" fill="none"/></g>
    <!-- porta e saída -->
    ${D.edge([[95,222],[95,182],[152,182]],{s:5,n:5,r:4,label:'y',lx:102,ly:200,la:'start'})}
    ${D.edge([[235,396],[235,322]],{s:5,n:5})}
    ${D.op({x:235,y:310,r:12,t:'σ',s:5,n:5})}
    ${D.txt(253,314,'SiLU',{c:'tm',a:'start',s:5,n:5,size:9.5})}
    ${D.edge([[235,298],[235,182],[178,182]],{s:5,n:5,r:4,label:'porta',lx:242,ly:250,la:'start'})}
    ${D.op({x:165,y:182,r:13,t:'×',s:5,n:5})}
    ${D.edge([[165,169],[165,142]],{s:5,n:5})}
    ${D.box({x:115,y:114,w:100,h:28,t:'Linear ↓',fs:12.5,s:5,n:5,badge:false})}
    ${D.edge([[165,114],[165,96]],{s:5,n:5})}
    ${D.op({x:165,y:83,r:13,t:'+',s:5,n:5})}
    ${D.edge([[165,70],[165,50]],{s:5,n:5,label:'saída (B, L, D)',lx:174,ly:60,la:'start'})}
    <!-- ZOOM S6 -->
    ${D.plate({x:330,y:30,w:614,h:318,label:'SSM SELETIVO (S6) · ZOOM EM UM CANAL',s:2,n:2,hot:[]})}
    ${D.box({x:344,y:52,w:196,h:48,t:'SSM contínuo (S4)',sub:'h′ = Ah + Bx  ·  y = Ch',fs:12.5,fs2:10,s:2,n:2})}
    ${D.box({x:344,y:118,w:196,h:48,t:'Seleção',sub:sb('B','t')+', '+sb('C','t')+', '+sb('Δ','t')+' dependem de '+sb('x','t'),fs:12.5,fs2:10,s:3,n:3,hot:[3]})}
    ${D.box({x:344,y:184,w:196,h:48,t:'Discretização (ZOH)',sub:'Ā = exp(ΔA) · B̄ ≈ ΔB',fs:12.5,fs2:10,s:3,n:3,hot:[3]})}
    ${D.txt(442,252,'A diagonal: '+sb('A','n')+' = −(n+1)',{c:'tm',s:2,n:2,size:10})}
    ${D.txt(548,266,sb('Δ','t'),{c:'tx',a:'end',size:13,s:3,n:3})}
    ${D.txt(548,316,sb('x','t'),{c:'tx',a:'end',size:13,s:3,n:3})}
    ${D.txt(548,182,sb('h','t'),{c:'tx',a:'end',size:13,s:4,n:4})}
    ${D.txt(548,66,sb('y','t'),{c:'tx',a:'end',size:13,s:5,n:5})}
    ${D.tokens({x:559,y:300,words:TOK.map(t=>t[0]),w:50,h:24,gap:14,s:3,n:3,hotf:i=>i===0||i===3?[3]:[]})}
    ${cols}
    ${ych}
    <rect id="mbCur" x="${CX(0)-30}" y="44" width="60" height="286" rx="6" fill="none" stroke="#b8902c" stroke-width="1.6" stroke-dasharray="4 3" ${D.dat({s:4,n:4,hot:[4,5]})}/>
    ${D.txt(442,288,'Δ grande: grava · Δ pequeno: preserva',{c:'t2',s:3,n:3,size:10})}
    <!-- HARDWARE -->
    ${D.plate({x:330,y:366,w:614,h:140,label:'VARREDURA PARALELA CONSCIENTE DO HARDWARE',s:6,n:6,hot:[]})}
    ${D.box({x:350,y:398,w:160,h:76,t:'HBM',sub:'x, Δ, A, B, C',fs:13,s:6,n:6})}
    ${D.box({x:590,y:398,w:160,h:76,t:'SRAM (no chip)',sub:'discretiza + scan',c:'gold',fs:13,s:6,n:6})}
    ${D.edge([[510,418],[590,418]],{s:6,n:6,label:'carrega',lx:550,ly:411})}
    ${D.edge([[590,456],[510,456]],{s:6,n:6,label:'grava só y',lx:550,ly:471})}
    ${D.txt(550,494,'h (B, L, ED, N) nunca vai para a HBM',{c:'tm',s:6,n:6,size:9.5})}
    <g ${D.dat({s:6,n:6,hot:[]})}>${tree}</g>
    ${D.txt(850,388,'scan paralelo · O(log L) passos',{c:'t2',s:6,n:6,size:10})}
    `;
  },
  tick:(t,k,svg)=>{
    const cur = svg.querySelector('#mbCur');
    if (cur){ const i = (k===4||k===5) ? Math.floor(t/900)%6 : 0; cur.setAttribute('x', CX(i)-30); }
    if (k===6){
      if (svg.__t6 == null) svg.__t6 = t;
      const ph = Math.floor((t-svg.__t6)/650) % 6;
      for (let l=1;l<4;l++) for (let j=0;j<(8>>l);j++){
        const on = ph>=l, n = svg.querySelector(`#mbN${l}_${j}`), e = svg.querySelector(`#mbE${l}_${j}`);
        if (n) n.setAttribute('fill', on?'var(--bc)':'#fff');
        if (e){ e.setAttribute('stroke', on?'var(--bc)':'#8a96a3'); e.setAttribute('stroke-width', on?'1.8':'1.2'); }
      }
    } else if (svg.__t6 != null){
      svg.__t6 = null;
      for (let l=1;l<4;l++) for (let j=0;j<(8>>l);j++){ const n = svg.querySelector(`#mbN${l}_${j}`), e = svg.querySelector(`#mbE${l}_${j}`); if (n) n.setAttribute('fill','#fff'); if (e){ e.setAttribute('stroke','#8a96a3'); e.setAttribute('stroke-width','1.2'); } }
    }
  },
  steps:[
    {t:'Entrada e expansão', d:'$x\\mapsto(u,z)$', cap:'O bloco Mamba junta num só módulo o que no Transformer são atenção e FFN. A entrada x (lote B, comprimento L, largura D) passa por duas projeções lineares que <b>expandem</b> a largura para E·D (E = 2): o ramo u vai para o SSM; o ramo z vira uma porta. O bloco é repetido N vezes.',
      sym:[['D','largura do modelo'],['E=2','fator de expansão'],['L','comprimento da sequência']]},
    {t:'Conv1d + SiLU', d:'$\\operatorname{SiLU}(\\operatorname{Conv1d}(u))$', cap:'Antes do SSM, uma <b>convolução causal curta</b> (kernel 4, um filtro por canal) mistura cada posição com as três anteriores, seguida da ativação SiLU. É um contexto local barato que prepara a entrada do SSM.',
      sym:[['\\operatorname{SiLU}(v)=v\\,\\sigma(v)','ativação suave'],['k=4','tamanho do kernel (código oficial)']]},
    {t:'Espaço de estados', d:'$h\'=Ah+Bx$', cap:'O núcleo é um <b>modelo de espaço de estados</b> (SSM), herdado do S4: cada canal carrega um estado oculto h de dimensão N = 16 que evolui por uma equação diferencial linear e é lido por C. Com A diagonal e negativa, cada componente do estado é uma memória que decai a uma taxa diferente.',
      sym:[['h\\in\\mathbb{R}^{N}','estado por canal'],['A=\\operatorname{diag}(-1,-2,\\dots)','decaimentos (inicialização S4D-Real)'],['B,\\;C','escrita e leitura do estado']]},
    {t:'Seleção', d:'$B_t,C_t,\\Delta_t=f(x_t)$', cap:'A ideia nova: <b>B, C e o passo Δ passam a ser funções do token</b>. Δ grande (gato, preto) faz Ā = exp(ΔA) ≈ 0: o estado é reescrito com o token atual. Δ pequeno (os “·”) faz Ā ≈ 1: o token é ignorado e a memória preservada. É uma porta aprendida, como na LSTM, mas dentro de um SSM.',
      sym:[['\\Delta_t=\\operatorname{softplus}(\\cdot)','passo de discretização, sempre > 0'],['\\bar A=\\exp(\\Delta A)','quanto do estado sobrevive']], ex:'\\text{gato: }e^{-2{,}5}\\approx0{,}08\\;(\\text{grava});\\quad\\text{“·”: }e^{-0{,}05}\\approx0{,}95\\;(\\text{preserva})'},
    {t:'Recorrência', d:'$h_t=\\bar A_th_{t-1}+\\bar B_tx_t$', cap:'Discretizado, o SSM vira uma recorrência linear: a cada token o estado é multiplicado por Ā<sub>t</sub> e recebe B̄<sub>t</sub>x<sub>t</sub>. Veja o cursor percorrer a sequência: depois de “gato” o estado fica quase intacto nos “·” e só muda de sinal em “preto”. Nas células do estado, azul = positivo e dourado = negativo; a intensidade é |h|. Na inferência basta guardar h: <b>memória constante</b>, um passo por token.',
      sym:[['\\bar A_t,\\;\\bar B_t','parâmetros discretos do token t'],['h_t','estado depois do token t']], ex:'h_1^{(0)}=(1-e^{-2{,}5})\\cdot1\\approx0{,}92', ms:5400},
    {t:'Saída e porta', d:'$y_t=C_th_t$', cap:'Cada saída lê o estado com C<sub>t</sub> (aqui C = 0,5 em todas as componentes) mais um atalho D·x<sub>t</sub>. O resultado é multiplicado pela porta SiLU(z) do outro ramo, projetado de volta para a largura D e somado à conexão residual (tracejada), que contorna o bloco.',
      sym:[['C_t','leitura seletiva do estado'],['D','atalho direto (skip)'],['\\odot','produto elemento a elemento']], ex:'y_1=0{,}5\\,(0{,}92+0{,}50+0{,}33+0{,}25)\\approx1{,}0', ms:5400},
    {t:'Varredura paralela', d:'scan na SRAM', cap:'Como A, B e Δ variam com t, o SSM seletivo não pode ser calculado como uma convolução (truque do S4). Em vez disso, a recorrência linear é associativa e vira uma <b>varredura paralela</b> (scan) em O(log L) passos. O kernel carrega os parâmetros da HBM para a SRAM rápida, discretiza e varre ali dentro, e grava só y: o estado expandido nunca é materializado na memória lenta. No treino, os estados são recalculados no retorno.',
      sym:[['\\text{HBM}','memória principal da GPU (lenta)'],['\\text{SRAM}','memória no chip (rápida, pequena)'],['\\bullet','operador associativo do scan']], ms:5200}
  ],
  fm:[
    {n:0, tex:'u=x\\,W_{u},\\quad z=x\\,W_{z},\\qquad W_u,W_z\\in\\mathbb{R}^{D\\times ED}', lbl:'projeção de entrada com expansão E = 2'},
    {n:1, tex:'u\'=\\operatorname{SiLU}\\big(\\operatorname{Conv1d}(u)\\big)', lbl:'convolução causal curta, um filtro por canal'},
    {n:2, tex:'h\'(t)=A\\,h(t)+B\\,x(t),\\qquad y(t)=C\\,h(t)', lbl:'SSM contínuo (S4), A diagonal N × N'},
    {n:3, tex:'B_t=\\operatorname{Linear}_N(x_t),\\;\\;C_t=\\operatorname{Linear}_N(x_t),\\;\\;\\Delta_t=\\operatorname{softplus}\\big(p+\\operatorname{Linear}_1(x_t)\\big)', lbl:'seleção: parâmetros dependentes da entrada (Algoritmo 2)'},
    {n:3, tex:'\\bar A_t=\\exp(\\Delta_tA),\\qquad \\bar B_t=(\\Delta_tA)^{-1}\\big(\\exp(\\Delta_tA)-I\\big)\\,\\Delta_tB_t', lbl:'discretização ZOH (na implementação, B̄ ≈ ΔB)'},
    {n:4, tex:'h_t=\\bar A_t\\,h_{t-1}+\\bar B_t\\,x_t', lbl:'recorrência linear seletiva', hot:[4,6]},
    {n:5, tex:'y_t=C_t\\,h_t+D\\,x_t,\\qquad \\text{saída}=\\big(y\\odot\\operatorname{SiLU}(z)\\big)\\,W_{\\text{out}}', lbl:'leitura do estado, atalho e porta'},
    {n:6, tex:'(a_1,b_1)\\bullet(a_2,b_2)=(a_1a_2,\\;a_2b_1+b_2)', lbl:'h ↦ ah + b é associativo: a recorrência vira um scan paralelo'}
  ],
  charts:[
    {name:'Seletividade (Teorema 1)', prov:'calc', note:'Caso N = 1, A = −1, B = 1 do Teorema 1 do artigo: a recorrência seletiva vira h<sub>t</sub> = (1 − g<sub>t</sub>) h<sub>t−1</sub> + g<sub>t</sub> x<sub>t</sub>, com g<sub>t</sub> = σ(Linear(x<sub>t</sub>)), a mesma porta das RNNs. Tarefa ilustrativa: lembrar o valor do último marcador (pontos grandes) em meio a ruído. Cada token traz um canal “é marcador” que a projeção lê: g = σ(8m − 4). O SSM invariante no tempo (LTI) usa g fixo = 0,12 e esquece o marcador em poucos passos. A faixa inferior mostra g<sub>t</sub> do modelo seletivo.',
      fn: api => {
        const {ctx} = api, L = 64, r = api.rng(7), MK = {6:1, 24:-.7, 44:.6};
        const X = [], M = [], G = [], HL = [], HS2 = [], TG = [];
        let hl = 0, hs = 0, tg = 0;
        for (let t=0;t<L;t++){
          const m = MK[t]!=null ? 1 : 0, x = m ? MK[t] : .15*api.gauss(r), g = 1/(1+Math.exp(-(8*m-4)));
          hl = .88*hl + .12*x; hs = (1-g)*hs + g*x; if (m) tg = x;
          X.push(x); M.push(m); G.push(g); HL.push(hl); HS2.push(hs); TG.push(tg);
        }
        const err = H => { let s = 0, n = 0; for (let t=7;t<L;t++){ s += Math.abs(H[t]-TG[t]); n++; } return s/n; };
        const eL = err(HL), eS = err(HS2);
        const F = api.frame({l:44, r:14, t:24, b:66, xmin:0, xmax:L-1, ymin:-1.1, ymax:1.2, xticks:false, yt:[-1,-.5,0,.5,1], yf:v=>api.nf(v,1), yl:'valor', xl:'posição t na sequência'});
        api.legend([{name:'alvo: último marcador', col:'#5f6b78', type:'dash'},{name:'SSM LTI (g fixo)', col:DL.SER[1], type:'ln'},{name:'SSM seletivo', col:DL.SER[0], type:'ln'},{name:'entrada xₜ', col:'#9aa7b5', type:'dt'}]);
        api.table(['t','xₜ','marcador','gₜ (seletivo)','h LTI','h seletivo','alvo'], X.map((x,t)=>[String(t), api.nf(x,2), M[t]?'sim':'—', api.nf(G[t],3), api.nf(HL[t],2), api.nf(HS2[t],2), api.nf(TG[t],2)]));
        const t0 = api.now(); let hv = null;
        function draw(){
          const p = api.STILL ? 1 : Math.min(1, (api.now()-t0)/3600), n = Math.max(1, Math.floor(p*(L-1)));
          api.clear(); F.draw();
          const pts = A => A.slice(0,n+1).map((v,t)=>[t,v]);
          api.line(F, pts(TG), {col:'#5f6b78', w:1.5, dash:[4,3]});
          for (let t=0;t<=n;t++) if (!M[t]){ ctx.fillStyle = '#9aa7b5'; ctx.beginPath(); ctx.arc(F.X(t), F.Y(X[t]), 2, 0, 7); ctx.fill(); }
          api.line(F, pts(HL), {col:DL.SER[1], w:2});
          api.line(F, pts(HS2), {col:DL.SER[0], w:2.4});
          for (let t=0;t<=n;t++) if (M[t]) api.dot(F.X(t), F.Y(X[t]), 5, DL.TOK.t1);
          /* faixa de g_t */
          const gy = F.y1+12, gh = 14, cw = (F.x1-F.x0)/(L-1);
          api.text('gₜ', F.x0-6, gy+gh-3, {size:10.5, col:DL.TOK.t2, align:'right', weight:700});
          for (let t=0;t<=n;t++){ ctx.globalAlpha = .08+.92*G[t]; ctx.fillStyle = DL.SER[0]; ctx.fillRect(F.X(t)-cw/2+.5, gy, Math.max(1,cw-1), gh); }
          ctx.globalAlpha = 1;
          [0,16,32,48,63].forEach(t=>api.text(String(t), F.X(t), gy+gh+13, {size:10, col:DL.TOK.t2, align:'center'}));
          if (hv!=null && hv<=n){ ctx.save(); ctx.strokeStyle = '#8a96a3'; ctx.setLineDash([3,3]); ctx.beginPath(); ctx.moveTo(Math.round(F.X(hv))+.5, F.y0); ctx.lineTo(Math.round(F.X(hv))+.5, gy+gh); ctx.stroke(); ctx.restore(); }
          api.text(p>=1 ? `erro médio |h − alvo| depois do 1º marcador: LTI ${api.nf(eL,2)} · seletivo ${api.nf(eS,2)}` : `t = ${n}`, F.x0, 13, {size:10.5, col:DL.TOK.t1, weight:700});
          return p<1;
        }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null){ hv = null; draw(); return; } const t = Math.round(F.IX(x)); hv = t>=0&&t<L ? t : null; draw(); if (hv!=null) api.tip(`<b>t = ${hv}</b>${M[hv]?' · marcador':''}<br>xₜ = ${api.nf(X[hv],2)} · gₜ = ${api.nf(G[hv],3)}<br>h LTI = ${api.nf(HL[hv],2)} · h seletivo = ${api.nf(HS2[hv],2)}<br>alvo = ${api.nf(TG[hv],2)}`, x, y); else api.untip(); });
        return {};
      }},
    {name:'Memória × contexto', prov:'calc', note:'Memória de inferência por sequência (lote 1, fp16) em função do comprimento do contexto. Transformer de 1,3 bilhão de parâmetros (24 camadas, d = 2 048, Tabela 12 do artigo): cache de chaves e valores = 2 · 24 · 2 048 · 2 bytes ≈ 197 kB por token. Mamba de tamanho comparável (48 blocos, d = 2 048, E = 2, N = 16, kernel 4; configuração derivada do código oficial): estado fixo de 48 · (4 096 · 16 + 4 096 · 3) · 2 bytes ≈ 7,5 MB, qualquer que seja L. Não inclui os pesos nem as ativações. Escalas logarítmicas.',
      fn: api => {
        const KV = 2*24*2048*2, MB = 48*(4096*16+4096*3)*2, Ls = []; for (let L=16; L<=1048576; L*=2) Ls.push(L);
        const by = v => v>=1e12 ? api.nf(v/1e12, v<1e13?1:0)+' TB' : v>=1e9 ? api.nf(v/1e9, v<1e10?1:0)+' GB' : v>=1e6 ? api.nf(v/1e6, v<1e7?1:0)+' MB' : api.nf(v/1e3,0)+' kB';
        const lf = v => v>=1048576 ? api.nf(v/1048576,0)+' Mi' : v>=1024 ? api.nf(v/1024,0)+' Ki' : String(v);
        return DL.C.lines({xmin:16, xmax:1048576, ymin:1e6, ymax:1e12, xlog:true, ylog:true, xl:'tokens no contexto L', yl:'memória de inferência', l:56, endLabels:false,
          xt:[16,256,4096,65536,1048576], xf:lf, yt:[1e6,1e7,1e8,1e9,1e10,1e11,1e12], yf:v=>by(v), tf:by, dur:2200,
          marks:[{x:MB/KV, label:'iguais em L ≈ 38'},{x:2048, label:'L = 2 048'}],
          series:[{name:'Transformer 1,3 bi: cache KV', pts:Ls.map(L=>[L, KV*L]), col:DL.SER[1]},
                  {name:'Mamba: estado recorrente', pts:Ls.map(L=>[L, MB]), col:DL.SER[0]}]})(api);
      }},
    {name:'Cópia seletiva (Tabela 1)', prov:'paper', note:'Acurácia (%) na tarefa de cópia seletiva: lembrar tokens coloridos espalhados entre ruído, em posições aleatórias, e reproduzi-los no fim. Combinações de arquitetura (sem porta, H3, Mamba) e camada interna (S4, Hyena, S6). Só a camada seletiva S6 resolve a tarefa, qualquer que seja a arquitetura em volta (Tabela 1 de Gu & Dao, 2023).',
      fn: api => {
        const R = [['sem porta · S4',18.3,0],['sem porta · S6',97.0,1],['H3 · S4',57.0,0],['H3 · Hyena',30.1,0],['H3 · S6',99.7,1],['Mamba · S4',56.4,0],['Mamba · Hyena',28.4,0],['Mamba · S6',99.8,1]];
        const c = DL.C.bars({cats:R.map(r=>r[0]), max:100, dec:1, unit:'%', xl:'acurácia (%)', catHead:'Arquitetura · camada', hl:R.map((r,i)=>r[2]?i:-1).filter(i=>i>=0),
          series:[{name:'acurácia', vals:R.map(r=>r[1]), colf:i=>R[i][2]?DL.SER[0]:DL.SER[5]}]})(api);
        api.legend([{name:'camada seletiva S6', col:DL.SER[0]},{name:'camada LTI (S4, Hyena)', col:DL.SER[5]}]);
        return c;
      }}
  ],
  cards:{
    oque:'Rede de sequência sem atenção, feita de blocos que combinam uma projeção com porta e um <b>SSM seletivo</b>: um estado oculto de tamanho fixo atualizado por uma recorrência linear cujos parâmetros dependem do token.',
    intuicao:'Uma caderneta de tamanho fixo lida da esquerda para a direita: para cada palavra, o leitor decide quanto apagar e quanto anotar. Palavras de enchimento passam quase sem deixar marca; palavras importantes reescrevem a página. A atenção, ao contrário, guarda o livro inteiro e relê tudo a cada palavra.',
    quando:'Sequências longas em que a memória e o custo quadrático da atenção pesam: linguagem com contexto longo, áudio bruto, genômica e séries temporais. Também em híbridos com camadas de atenção (Jamba) e na versão Mamba-2.',
    limite:'O estado finito comprime o passado: tarefas de cópia exata ou de recuperação associativa em contexto longo ainda favorecem a atenção. Depende de kernels de GPU específicos e o ecossistema é mais novo que o dos Transformers.',
    custo:'Treino O(L·E·D·N) com scan paralelo; inferência O(1) por token e memória constante (estado E·D·N por camada) contra O(L) por token e cache KV crescente da atenção. O artigo reporta vazão de inferência cerca de 5× maior que a de Transformers de tamanho semelhante.'
  },
  refs:[
    {k:'paper', t:'Gu, A.; Dao, T. (2023). Mamba: linear-time sequence modeling with selective state spaces. arXiv:2312.00752 (COLM 2024).', u:'https://arxiv.org/abs/2312.00752'},
    {k:'paper', t:'Gu, A.; Goel, K.; Ré, C. (2022). Efficiently modeling long sequences with structured state spaces (S4). ICLR. arXiv:2111.00396.', u:'https://arxiv.org/abs/2111.00396'},
    {k:'paper', t:'Gu, A.; Dao, T.; Ermon, S.; Rudra, A.; Ré, C. (2020). HiPPO: recurrent memory with optimal polynomial projections. NeurIPS. arXiv:2008.07669.', u:'https://arxiv.org/abs/2008.07669'},
    {k:'paper', t:'Gu, A.; Gupta, A.; Goel, K.; Ré, C. (2022). On the parameterization and initialization of diagonal state space models (S4D). NeurIPS. arXiv:2206.11893.', u:'https://arxiv.org/abs/2206.11893'},
    {k:'paper', t:'Dao, T.; Gu, A. (2024). Transformers are SSMs: generalized models and efficient algorithms through structured state space duality (Mamba-2). ICML. arXiv:2405.21060.', u:'https://arxiv.org/abs/2405.21060'},
    {k:'paper', t:'Lieber, O. et al. (2024). Jamba: a hybrid Transformer-Mamba language model. arXiv:2403.19887.', u:'https://arxiv.org/abs/2403.19887'}
  ],
  books:[['murphy2','Modelos de espaço de estados (state-space models)'],['goodfellow','Cap. 10 — Sequence Modeling'],['prince','Cap. 12 — Transformers (custo da atenção)']]
});
})();
