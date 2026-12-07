/* GRU — Cho et al. (2014); comparação empírica: Chung, Gulcehre, Cho & Bengio (2014).
   Convenção da interpolação: h_t = (1 − z)⊙h_{t−1} + z⊙h̃ (Chung et al.); Cho et al. usam z para manter. */
(function(){
const MX0 = 700, MX1 = 780, HP = .9, HC = -.5;   /* misturador: h_{t−1} = 0,9 e h̃ = −0,5, como no exemplo */
const mix = z => (1-z)*HP + z*HC;

DL.model({
  id:'gru', name:'GRU', full:'Gated Recurrent Unit', year:2014,
  authors:'Kyunghyun Cho, Bart van Merriënboer, Çağlar Gülçehre et al.', venue:'EMNLP 2014',
  fam:'rnn', tipo:'sup', apps:['nlp','ts','audio'], parent:'lstm',
  summary:'A LSTM enxugada: duas portas em vez de três e um único estado, que é memória e saída ao mesmo tempo. A porta de atualização interpola entre manter o passado e escrever o novo; a de reinício decide se o passado entra no candidato.',
  diaTitle:'célula GRU com portas de reinício e atualização',
  legend:['box','op','edge'],
  diagram: D => {
    const sb = D.sb;
    return `
    ${D.plate({x:150,y:36,w:648,h:330,label:'CÉLULA GRU · PASSO t',s:0,n:3,hot:[0,1,2,3,4]})}
    ${D.txt(700,70,'estado h — memória e saída',{c:'t2',s:0,n:4,hot:[4]})}
    <!-- entradas -->
    ${D.box({x:30,y:70,w:88,h:36,t:sb('h','t−1'),s:0,n:0,hot:[0,3],badge:false,m:true})}
    ${D.box({x:155,y:392,w:70,h:34,t:sb('x','t'),sub:'entrada',s:0,n:0,m:true})}
    ${D.edge([[118,88],[347,88]],{s:0,n:0,hot:[0,3],thick:true})}
    ${D.edge([[140,88],[140,330],[177,330]],{s:0,n:0})}
    ${D.op({x:190,y:330,r:13,t:'‖',s:0,n:0})}
    ${D.edge([[190,392],[190,343]],{s:0,n:0})}
    ${D.edge([[203,330],[672,330]],{s:0,n:0,hot:[0,1,3],noarrow:true,flow:2})}
    ${D.txt(500,352,sb('[h','t−1')+sb(', x','t')+']',{c:'tmb',s:0,n:0,hot:[0]})}
    <!-- porta de reinício -->
    ${D.edge([[250,330],[250,276]],{s:1,n:1})}
    ${D.box({x:212,y:236,w:76,h:40,t:'σ',sub:'reiniciar · r',s:1,n:1,fs:18})}
    ${D.edge([[250,236],[250,193]],{s:1,n:1})}
    ${D.op({x:250,y:180,t:'×',s:1,n:1})}
    ${D.edge([[140,180],[237,180]],{s:1,n:1})}
    <circle cx="140" cy="180" r="3.2" fill="#9db3c8" ${D.dat({s:1,n:1},[])}/>
    ${D.edge([[263,180],[300,180],[300,303],[351,303],[355,296],[365,296],[369,303],[624,303],[624,276]],{s:1,n:1,hot:[1,2],label:'r ⊙ h',lx:500,ly:297})}
    <!-- porta de atualização -->
    ${D.edge([[360,330],[360,276]],{s:3,n:3})}
    ${D.box({x:322,y:236,w:76,h:40,t:'σ',sub:'atualizar · z',s:3,n:3,fs:18})}
    ${D.edge([[360,236],[360,163]],{s:3,n:3})}
    ${D.op({x:360,y:150,r:13,t:'1−',fs:12,s:3,n:3})}
    ${D.edge([[360,137],[360,101]],{s:3,n:3})}
    ${D.op({x:360,y:88,t:'×',s:3,n:3})}
    <circle cx="360" cy="200" r="3.2" fill="#9db3c8" ${D.dat({s:3,n:3},[])}/>
    ${D.edge([[360,200],[560,200],[560,183]],{s:3,n:3,hot:[3,4]})}
    ${D.bars({x:404,y:222,w:56,h:42,vals:[.06,.9,.12,.7,.03,.95],max:1,gap:3,s:3,n:3})}
    ${D.txt(432,284,'z ∈ (0, 1)',{c:'tm',s:3,n:3,hot:[3]})}
    <!-- candidato -->
    ${D.edge([[656,330],[656,276]],{s:2,n:2,label:sb('x','t'),lx:666,ly:314,la:'start'})}
    ${D.box({x:602,y:236,w:76,h:40,t:'tanh',sub:'candidato h̃',s:2,n:2})}
    ${D.edge([[640,236],[640,170],[573,170]],{s:2,n:2,label:'h̃',lx:650,ly:206,la:'start'})}
    ${D.op({x:560,y:170,t:'×',s:2,n:4,hot:[4]})}
    <!-- interpolação -->
    ${D.edge([[373,88],[547,88]],{s:3,n:3,hot:[3,4],thick:true,label:'(1 − z) ⊙ h',lx:455,ly:80})}
    ${D.edge([[560,157],[560,101]],{s:4,n:4,label:'z ⊙ h̃',lx:570,ly:134,la:'start'})}
    ${D.op({x:560,y:88,t:'+',s:4,n:4})}
    ${D.edge([[573,88],[858,88]],{s:4,n:4,thick:true,flow:2})}
    ${D.box({x:858,y:70,w:80,h:36,t:sb('h','t'),s:4,n:4,badge:false,m:true})}
    <g ${D.dat({s:4,n:4,hot:[4]})}>
      <text class="tk" x="${(MX0+MX1)/2}" y="134" text-anchor="middle">interpolação</text>
      <line x1="${MX0}" y1="170" x2="${MX1}" y2="170" stroke="#b9c6d3" stroke-width="5" stroke-linecap="round"/>
      <line id="gruFill" x1="${MX0}" y1="170" x2="${MX0+.2*(MX1-MX0)}" y2="170" stroke="var(--bc)" stroke-width="5" stroke-linecap="round"/>
      <circle id="gruKnob" cx="${MX0+.2*(MX1-MX0)}" cy="170" r="7.5" fill="#fff" stroke="var(--bc)" stroke-width="2.4"/>
      <text id="gruZ" class="tmb" x="${(MX0+MX1)/2}" y="156" text-anchor="middle" style="font-size:11px">z = 0,20</text>
      <text class="tm" x="${MX0}" y="190" text-anchor="middle">h<tspan dy="3" font-size="74%">t−1</tspan></text>
      <text class="tm" x="${MX1}" y="190" text-anchor="middle">h̃</text>
      <text id="gruH" class="tmb" x="${(MX0+MX1)/2}" y="212" text-anchor="middle" style="font-size:11px">h = 0,62</text>
    </g>
    <!-- saída e recorrência -->
    ${D.edge([[898,106],[898,170]],{s:5,n:5})}
    ${D.box({x:858,y:170,w:80,h:40,t:sb('ŷ','t'),sub:'previsão',s:5,n:5,m:true})}
    ${D.txt(300,384,'DESENROLADA NO TEMPO',{c:'tk',a:'start',s:5,n:5,hot:[5]})}
    ${D.box({x:300,y:394,w:84,h:32,t:'GRU',sub:'t−1',s:5,n:5,badge:false,fs:11.5})}
    ${D.box({x:440,y:394,w:84,h:32,t:'GRU',sub:'t',s:5,n:5,c:'dark',badge:false,fs:11.5})}
    ${D.box({x:580,y:394,w:84,h:32,t:'GRU',sub:'t+1',s:5,n:5,badge:false,fs:11.5})}
    ${D.edge([[384,410],[440,410]],{s:5,n:5,label:'h',lx:412,ly:404})}
    ${D.edge([[524,410],[580,410]],{s:5,n:5,label:'h',lx:552,ly:404})}
    ${D.edge([[664,410],[716,410]],{s:5,n:5,dash:true,label:'…',lx:730,ly:414,la:'start'})}
    ${D.txt(850,392,'GRU · 2 portas · 1 estado',{c:'tmb',s:5,n:5,hot:[5],size:11})}
    ${D.txt(850,410,'LSTM · 3 portas · 2 estados',{c:'tm',s:5,n:5,size:11})}
    ${D.txt(850,428,'parâmetros 3 : 4',{c:'tm',s:5,n:5,size:11})}
    `;
  },
  tick:(t,k,svg)=>{
    const kn = svg.querySelector('#gruKnob'); if (!kn) return;
    const z = k===4 ? .5+.46*Math.sin(t/850) : .2, x = MX0+z*(MX1-MX0);
    if (k!==4 && kn.__z===z) return; kn.__z = z;
    kn.setAttribute('cx', x.toFixed(1));
    const f = svg.querySelector('#gruFill'); if (f) f.setAttribute('x2', x.toFixed(1));
    const tz = svg.querySelector('#gruZ'); if (tz) tz.textContent = 'z = '+DL.util.nf(z,2);
    const th = svg.querySelector('#gruH'); if (th) th.textContent = 'h = '+DL.util.nf(mix(z),2);
  },
  steps:[
    {t:'Entrada', d:'$[h_{t-1},x_t]$', cap:'A GRU recebe a entrada <b>x<sub>t</sub></b> e o estado anterior <b>h<sub>t−1</sub></b>. Diferente da LSTM, não há célula de memória separada: o próprio estado h é a memória e a saída. As duas portas leem o par [h<sub>t−1</sub>, x<sub>t</sub>], cada uma com seus próprios pesos.',
      sym:[['x_t\\in\\mathbb{R}^d','entrada do passo'],['h_{t-1}\\in\\mathbb{R}^h','estado = memória']]},
    {t:'Reinício', d:'porta $r_t$', cap:'A <b>porta de reinício</b> (reset gate) r<sub>t</sub> é uma sigmoide que decide quanto do passado entra no cálculo do candidato. Com r ≈ 0 o estado anterior é ignorado e a unidade “recomeça” a partir da entrada atual, útil em fronteiras de frase ou de evento.',
      sym:[['r_t\\in(0,1)^h','reinício'],['r_t\\odot h_{t-1}','passado filtrado']], ex:'r_t=\\sigma(-3)\\approx0{,}05\\;\\Rightarrow\\;95\\%\\text{ de }h_{t-1}\\text{ ignorado}'},
    {t:'Candidato', d:'$\\tilde h_t$', cap:'O <b>candidato</b> h̃<sub>t</sub> é uma RNN comum (tanh) que lê a entrada e o passado já filtrado por r. Em Cho et al. (2014, eq. 8) o reinício age antes de U: U(r ⊙ h<sub>t−1</sub>). Bibliotecas como cuDNN e PyTorch usam r ⊙ (U h<sub>t−1</sub> + b), variante que Chung et al. (2014) relatam ter desempenho equivalente.',
      sym:[['\\tilde h_t\\in(-1,1)^h','conteúdo proposto'],['W,\\;U','pesos do candidato']]},
    {t:'Atualização', d:'porta $z_t$', cap:'A <b>porta de atualização</b> (update gate) z<sub>t</sub> decide, unidade por unidade, quanto do estado será substituído. Ela faz sozinha o papel das portas de esquecimento e de entrada da LSTM, acopladas: o que entra (z) é exatamente o que sai (1 − z).',
      sym:[['z_t\\in(0,1)^h','atualização'],['1-z_t','quanto manter']], ex:'z_t=0{,}2\\;\\Rightarrow\\;80\\%\\text{ do passado mantido}'},
    {t:'Interpolação', d:'$h_t=(1-z_t)h_{t-1}+z_t\\tilde h_t$', cap:'O novo estado é uma <b>interpolação</b> entre o passado e o candidato. Com z ≈ 0 a unidade copia o estado (e o gradiente) adiante quase sem perda; com z ≈ 1 ela o reescreve. Atenção à convenção: Cho et al. (2014) escrevem h = z ⊙ h<sub>t−1</sub> + (1 − z) ⊙ h̃ (z = manter); aqui seguimos Chung et al. (2014), em que z = atualizar.',
      sym:[['\\odot','produto elemento a elemento'],['z\\to0','cópia: memória longa']], ex:'h_t=0{,}8\\cdot0{,}9+0{,}2\\cdot(-0{,}5)=0{,}62', ms:6000},
    {t:'Recorrência', d:'$h_t\\to\\hat y_t$ e passo $t+1$', cap:'O mesmo bloco se repete no tempo e h<sub>t</sub> serve de memória e de saída (uma camada densa gera ŷ<sub>t</sub>). Com duas portas e um único estado, a GRU tem 3 conjuntos de pesos contra 4 da LSTM: 25% menos parâmetros para o mesmo h, com qualidade comparável em muitas tarefas.',
      sym:[['P_{\\text{GRU}}=3h(h+d+1)','parâmetros por camada'],['P_{\\text{LSTM}}=4h(h+d+1)','para comparar']], ms:5000}
  ],
  fm:[
    {n:0, tex:'[\\,h_{t-1},\\;x_t\\,]', lbl:'as duas portas leem o estado anterior e a entrada'},
    {n:1, tex:'r_t=\\sigma\\!\\left(W_r x_t+U_r h_{t-1}+b_r\\right)', lbl:'porta de reinício (reset)'},
    {n:2, tex:'\\tilde h_t=\\tanh\\!\\left(W x_t+U\\,(r_t\\odot h_{t-1})+b\\right)', lbl:'candidato: o passado entra filtrado por r (Cho et al., eq. 8)'},
    {n:3, tex:'z_t=\\sigma\\!\\left(W_z x_t+U_z h_{t-1}+b_z\\right)', lbl:'porta de atualização (update)'},
    {n:4, tex:'h_t=(1-z_t)\\odot h_{t-1}+z_t\\odot\\tilde h_t', lbl:'interpolação: manter ou substituir', hot:[3,4]},
    {n:5, tex:'\\frac{\\partial h_t}{\\partial h_{t-1}}\\Big|_{\\text{direto}}=\\operatorname{diag}(1-z_t),\\qquad P=3h(h+d+1)', lbl:'com z ≈ 0 o gradiente atravessa intacto; três blocos de pesos'}
  ],
  charts:[
    {name:'Portas em ação', prov:'calc', note:'Equações da GRU com <b>pesos escolhidos à mão</b> (h = 1): z = σ(−5 + 10·gravar + 10·apagar), r = σ(5 − 10·apagar), h̃ = tanh(3·gravar + r·h). O pulso de t = 6 abre z e grava; com z ≈ 0,007 o estado se mantém por 34 passos; o sinal de t = 40 fecha r (o passado sai do candidato) e abre z: a memória é apagada. Passe o mouse para ler os valores.',
      fn: api => {
        const r = api.rng(21), T = 56, sp = 6, er = 40, sg = u=>1/(1+Math.exp(-u));
        let h = 0; const Z = [], R = [], Hh = [], HC = [];
        for (let t=0;t<T;t++){
          const x1 = t===sp ? 1 : .03*api.gauss(r), x2 = t===er ? 1 : 0;
          const z = sg(-5+10*x1+10*x2), rr = sg(5-10*x2), hc = Math.tanh(3*x1+rr*h);
          h = (1-z)*h + z*hc;
          Z.push([t,z]); R.push([t,rr]); Hh.push([t,h]); HC.push([t,hc]);
        }
        return DL.C.lines({xmin:0, xmax:T-1, ymin:-.1, ymax:1.1, xl:'passo t', yl:'ativação', yt:[0,.25,.5,.75,1], xt:[0,10,20,30,40,50],
          series:[{name:'h — estado', pts:Hh, col:DL.SER[0]},{name:'z — atualização', pts:Z, col:DL.SER[1]},{name:'r — reinício', pts:R, col:DL.SER[2], dash:[5,4]},{name:'h̃ — candidato', pts:HC, col:'#9aa7b5', w:1.5}],
          marks:[{x:sp, label:'gravar'},{x:er, label:'apagar'}], dur:2600})(api);
      }},
    {name:'Chung et al. 2014', prov:'paper', note:'Log-verossimilhança negativa média no <b>teste</b> (menor é melhor), Tabela 2 de Chung et al. (2014). Os três modelos têm o mesmo orçamento de parâmetros (≈ 20 mil na música: LSTM 36 unidades, GRU 46, tanh 100; ≈ 169 mil na fala). Nas músicas as três unidades ficam próximas; nos sinais de fala da Ubisoft as unidades com portas vencem com folga, sem vencedor único entre GRU e LSTM.',
      fn: api => DL.C.bars({cats:['Nottingham','JSB Chorales','MuseData','Piano-midi','Ubisoft A (fala)','Ubisoft B (fala)'],
        series:[{name:'GRU', vals:[3.23,8.54,5.99,8.82,3.59,.88], col:DL.SER[0]},{name:'LSTM', vals:[3.20,8.67,6.23,9.03,2.70,1.26], col:DL.SER[1]},{name:'tanh (RNN simples)', vals:[3.13,9.10,6.23,9.03,6.44,7.62], col:DL.SER[5]}],
        dec:2, min:0, max:10, xl:'NLL média no teste (menor é melhor)', catHead:'Conjunto', nx:5})(api)},
    {name:'Parâmetros', prov:'calc', note:'Parâmetros de uma camada recorrente com entrada d = 88 (as 88 teclas do piano, como nos dados de música): RNN h(h + d + 1), GRU 3·h(h + d + 1), LSTM 4·h(h + d + 1). Em escala log-log as retas são paralelas: a razão é fixa. Os pontos marcam os tamanhos escolhidos por Chung et al. para igualar o orçamento (~20 mil): LSTM com 36 unidades, GRU com 46, tanh com 100.',
      fn: api => {
        const d = 88, hs = Array.from({length:41},(_,i)=>Math.round(10*Math.pow(100,i/40))).filter((v,i,a)=>a.indexOf(v)===i);
        const P = (k,h)=>k*h*(h+d+1);
        const sup = v => { const e = Math.round(Math.log10(v)); return '10'+String(e).replace(/\d/g,c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[c]); };
        return DL.C.lines({xmin:10, xmax:1000, ymin:1e3, ymax:1e7, xlog:true, ylog:true, xl:'unidades ocultas h', yl:'parâmetros', endLabels:true, l:50,
          xt:[10,30,100,300,1000], xf:v=>String(v), yt:[1e3,1e4,1e5,1e6,1e7], yf:sup, tf:v=>api.nf(Math.round(v),0),
          points:[{x:36, y:P(4,36), col:DL.SER[1], label:'36', dy:-8, dx:-6, align:'right'},{x:46, y:P(3,46), col:DL.SER[0], label:'46', dy:16},{x:100, y:P(1,100), col:DL.SER[2], label:'100', dy:16}],
          series:[{name:'LSTM ×4', pts:hs.map(h=>[h,P(4,h)]), col:DL.SER[1], ldy:-6},{name:'GRU ×3', pts:hs.map(h=>[h,P(3,h)]), col:DL.SER[0], ldy:6},{name:'RNN ×1', pts:hs.map(h=>[h,P(1,h)]), col:DL.SER[2]}]})(api);
      }}
  ],
  cards:{
    oque:'Unidade recorrente com <b>duas portas</b> (reinício e atualização) e um único estado h, que é ao mesmo tempo memória e saída. Proposta por Cho et al. (2014), no mesmo artigo que introduziu o encoder–decoder recorrente para tradução.',
    intuicao:'Um botão de mistura: a porta z gira entre “manter o que já sei” e “escrever o novo”; a porta r decide se o passado deve influenciar o que será escrito. Como manter e escrever somam 1, o estado nunca acumula sem limite.',
    quando:'Sequências de tamanho moderado, modelos com pouco dado ou pouca memória (menos parâmetros que a LSTM), encoders e decoders recorrentes, fala e séries temporais. Vale testar as duas: não há vencedor universal entre GRU e LSTM.',
    limite:'Sem porta de saída, expõe todo o estado a cada passo; continua estritamente sequencial (não paraleliza no tempo como a atenção) e comprime o passado num vetor de tamanho fixo. Em grandes corpora foi superada pelos Transformers.',
    custo:'3·h·(h + d + 1) parâmetros por camada, 25% menos que a LSTM com o mesmo h. Tempo O(T·h²) sequencial; memória de treino O(T·h) para o BPTT.'
  },
  refs:[
    {k:'paper', t:'Cho, K.; van Merriënboer, B.; Gulcehre, C.; Bahdanau, D.; Bougares, F.; Schwenk, H.; Bengio, Y. (2014). Learning phrase representations using RNN encoder–decoder for statistical machine translation. EMNLP, 1724–1734. arXiv:1406.1078.', u:'https://doi.org/10.3115/v1/D14-1179'},
    {k:'paper', t:'Chung, J.; Gulcehre, C.; Cho, K.; Bengio, Y. (2014). Empirical evaluation of gated recurrent neural networks on sequence modeling. NIPS Deep Learning Workshop. arXiv:1412.3555.', u:'https://arxiv.org/abs/1412.3555'},
    {k:'paper', t:'Jozefowicz, R.; Zaremba, W.; Sutskever, I. (2015). An empirical exploration of recurrent network architectures. ICML, PMLR 37, 2342–2350.', u:'https://proceedings.mlr.press/v37/jozefowicz15.html'},
    {k:'read', t:'Zhang, A. et al. Dive into Deep Learning — Gated Recurrent Units (GRU).', u:'https://d2l.ai/chapter_recurrent-modern/gru.html'}
  ],
  books:[['d2l','Modern Recurrent Neural Networks — GRU'],['goodfellow','Cap. 10 — 10.10 LSTM and Other Gated RNNs'],['geron','Cap. 15 — Processing Sequences Using RNNs and CNNs'],['chollet','Cap. 10 — Deep learning for timeseries'],['joseph','Redes recorrentes para previsão']]
});
})();
