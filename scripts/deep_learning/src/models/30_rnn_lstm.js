/* LSTM — Hochreiter & Schmidhuber (1997); porta de esquecimento: Gers, Schmidhuber & Cummins (2000). */
DL.model({
  id:'lstm', name:'LSTM', full:'Long Short-Term Memory', year:1997,
  authors:'Sepp Hochreiter & Jürgen Schmidhuber', venue:'Neural Computation 9(8)',
  fam:'rnn', tipo:'sup', apps:['ts','nlp','audio'], parent:'rnn',
  summary:'Uma célula de memória atravessa o tempo como uma esteira quase linear; três portas entre 0 e 1 decidem o que esquecer, o que gravar e o que mostrar. É isso que deixa o gradiente sobreviver por centenas de passos.',
  diaTitle:'célula LSTM com portas',
  legend:['box','op','edge'],
  diagram: D => {
    const sb = D.sb;
    return `
    ${D.plate({x:150,y:36,w:648,h:330,label:'CÉLULA LSTM · PASSO t',s:0,hot:[0,1,2,3,4],n:3})}
    ${D.txt(560,70,'estado de célula c — a “rodovia” da memória',{c:'t2',s:0,n:3,hot:[3]})}
    <!-- entradas -->
    ${D.box({x:30,y:70,w:88,h:36,t:sb('c','t−1'),s:0,n:3,hot:[1,3],badge:false,m:true})}
    ${D.box({x:30,y:312,w:88,h:36,t:sb('h','t−1'),sub:'estado oculto',s:0,n:0,m:true})}
    ${D.box({x:176,y:392,w:70,h:34,t:sb('x','t'),sub:'entrada',s:0,n:0,m:true})}
    ${D.op({x:211,y:330,r:13,t:'‖',s:0,n:0})}
    ${D.edge([[118,330],[198,330]],{s:0,n:0})}
    ${D.edge([[211,392],[211,343]],{s:0,n:0})}
    ${D.edge([[224,330],[640,330]],{s:0,n:0,hot:[0,1,2,4],noarrow:true,flow:2})}
    ${D.txt(560,350,'z<tspan dy="3.6" font-size="74%">t</tspan><tspan dy="-3.6"> = [h<tspan dy="3.6" font-size="74%">t−1</tspan><tspan dy="-3.6">, x</tspan><tspan dy="3.6" font-size="74%">t</tspan><tspan dy="-3.6">]</tspan>',{c:'tmb',s:0,n:0,hot:[0]})}
    <!-- rodovia da célula -->
    ${D.edge([[118,88],[287,88]],{s:0,n:3,hot:[1,3],thick:true})}
    ${D.edge([[313,88],[427,88]],{s:1,n:3,hot:[3],thick:true})}
    ${D.edge([[453,88],[858,88]],{s:3,n:3,hot:[3],thick:true,flow:2})}
    <!-- porta de esquecimento -->
    ${D.edge([[300,330],[300,276]],{s:1,n:1})}
    ${D.box({x:267,y:236,w:66,h:40,t:'σ',sub:'esquecer · f',s:1,n:1,fs:18})}
    ${D.edge([[300,236],[300,101]],{s:1,n:1})}
    ${D.op({x:300,y:88,t:'×',s:1,n:1})}
    ${D.bars({x:314,y:140,w:58,h:52,vals:[.95,.15,.88,.6,.05,.98],max:1,gap:3,s:1,n:1})}
    ${D.txt(343,210,'f ∈ (0, 1)',{c:'tm',s:1,n:1,hot:[1]})}
    <!-- porta de entrada e candidato -->
    ${D.edge([[400,330],[400,276]],{s:2,n:2})}
    ${D.edge([[480,330],[480,276]],{s:2,n:2})}
    ${D.box({x:367,y:236,w:66,h:40,t:'σ',sub:'entrada · i',s:2,n:2,fs:18})}
    ${D.box({x:447,y:236,w:66,h:40,t:'tanh',sub:'candidato c̃',s:2,n:2})}
    ${D.edge([[400,236],[400,165],[427,165]],{s:2,n:2})}
    ${D.edge([[480,236],[480,165],[453,165]],{s:2,n:2})}
    ${D.op({x:440,y:165,t:'×',s:2,n:2})}
    ${D.edge([[440,152],[440,101]],{s:2,n:2})}
    ${D.op({x:440,y:88,t:'+',s:2,n:3,hot:[2,3]})}
    <!-- porta de saída -->
    ${D.edge([[690,88],[690,122]],{s:4,n:4})}
    ${D.box({x:660,y:122,w:60,h:26,t:'tanh',s:4,n:4,rx:6,badge:false,fs:12})}
    ${D.edge([[610,330],[610,276]],{s:4,n:4})}
    ${D.box({x:577,y:236,w:66,h:40,t:'σ',sub:'saída · o',s:4,n:4,fs:18})}
    ${D.edge([[610,236],[610,200],[677,200]],{s:4,n:4})}
    ${D.edge([[690,148],[690,187]],{s:4,n:4})}
    ${D.op({x:690,y:200,t:'×',s:4,n:4})}
    ${D.edge([[703,200],[858,200]],{s:4,n:4,label:'h = o ⊙ tanh(c)',lx:780,ly:192})}
    <!-- saídas -->
    ${D.box({x:858,y:70,w:80,h:36,t:sb('c','t'),s:3,n:3,badge:false,m:true})}
    ${D.box({x:858,y:182,w:80,h:36,t:sb('h','t'),sub:'estado oculto',s:4,n:4,badge:false,m:true})}
    ${D.edge([[898,218],[898,262]],{s:5,n:5})}
    ${D.box({x:858,y:262,w:80,h:40,t:sb('ŷ','t'),sub:'previsão',s:5,n:5,m:true})}
    <!-- desenrolado no tempo -->
    ${D.txt(330,384,'DESENROLADA NO TEMPO',{c:'tk',a:'start',s:5,n:5,hot:[5]})}
    ${D.box({x:330,y:394,w:84,h:32,t:'LSTM',sub:'t−1',s:5,n:5,badge:false,fs:11.5})}
    ${D.box({x:470,y:394,w:84,h:32,t:'LSTM',sub:'t',s:5,n:5,c:'dark',badge:false,fs:11.5})}
    ${D.box({x:610,y:394,w:84,h:32,t:'LSTM',sub:'t+1',s:5,n:5,badge:false,fs:11.5})}
    ${D.edge([[414,404],[470,404]],{s:5,n:5,label:'c',lx:442,ly:399})}
    ${D.edge([[414,418],[470,418]],{s:5,n:5,label:'h',lx:442,ly:432})}
    ${D.edge([[554,404],[610,404]],{s:5,n:5})}
    ${D.edge([[554,418],[610,418]],{s:5,n:5})}
    ${D.edge([[694,411],[760,411]],{s:5,n:5,dash:true,label:'…',lx:775,ly:415,la:'start'})}
    `;
  },
  steps:[
    {t:'Entrada', d:'$[h_{t-1},x_t]$', cap:'A cada passo a célula recebe a entrada <b>x<sub>t</sub></b> e o estado oculto anterior <b>h<sub>t−1</sub></b>, concatenados num único vetor <b>z<sub>t</sub></b>. As quatro camadas internas (três portas e o candidato) leem esse mesmo vetor, cada uma com seus próprios pesos.',
      sym:[['z_t','vetor concatenado'],['x_t\\in\\mathbb{R}^d','entrada do passo'],['h_{t-1}\\in\\mathbb{R}^h','memória de curto prazo']]},
    {t:'Esquecer', d:'porta $f_t$', cap:'A porta de esquecimento é uma sigmoide: cada componente de <b>f<sub>t</sub></b> fica entre 0 (apagar) e 1 (manter) e multiplica, elemento a elemento, a memória antiga <b>c<sub>t−1</sub></b>. Ela não estava no artigo de 1997: foi acrescentada por Gers, Schmidhuber e Cummins (2000) e hoje faz parte da LSTM padrão.',
      sym:[['\\sigma(u)=\\frac{1}{1+e^{-u}}','sigmoide em (0,1)'],['\\odot','produto elemento a elemento']], ex:'f_t=\\sigma(2{,}5)\\approx0{,}92\\;\\Rightarrow\\;92\\%\\text{ da memória mantida}'},
    {t:'Gravar', d:'porta $i_t$ e candidato $\\tilde c_t$', cap:'O candidato <b>c̃<sub>t</sub></b> (tanh, entre −1 e 1) propõe conteúdo novo; a porta de entrada <b>i<sub>t</sub></b> decide quanto dele entra. O produto <b>i<sub>t</sub> ⊙ c̃<sub>t</sub></b> é o que será somado à memória.',
      sym:[['\\tanh','candidato em (−1,1)'],['i_t','quanto gravar']], ex:'i_t\\odot\\tilde c_t=0{,}8\\times0{,}6=0{,}48'},
    {t:'Memória', d:'$c_t=f_t\\odot c_{t-1}+i_t\\odot\\tilde c_t$', cap:'O novo estado de célula é <b>soma</b> do que foi mantido com o que foi gravado. Como a atualização é aditiva, a derivada de c<sub>t</sub> em relação a c<sub>t−1</sub> pelo caminho direto é apenas diag(f<sub>t</sub>): com portas próximas de 1, o erro atravessa muitos passos sem desaparecer, o “carrossel de erro constante” do artigo original.',
      sym:[['c_t','memória de longo prazo'],['+','atualização aditiva']], ex:'c_t=0{,}92\\cdot1{,}10+0{,}48=1{,}49'},
    {t:'Saída', d:'porta $o_t$ e $h_t$', cap:'A porta de saída filtra uma versão comprimida da memória, tanh(c<sub>t</sub>), e produz o estado oculto <b>h<sub>t</sub></b>: é o que a célula mostra ao mundo e o que ela entrega a si mesma no próximo passo.',
      sym:[['o_t','quanto mostrar'],['h_t','saída do passo']], ex:'h_t=0{,}7\\cdot\\tanh(1{,}49)\\approx0{,}63'},
    {t:'Recorrência', d:'$h_t\\to\\hat y_t$ e passo $t+1$', cap:'O mesmo conjunto de pesos se repete em todos os passos (compartilhamento no tempo). <b>h<sub>t</sub></b> e <b>c<sub>t</sub></b> seguem para o passo t+1; uma camada densa transforma h<sub>t</sub> na previsão <b>ŷ<sub>t</sub></b>. O treino usa retropropagação através do tempo (BPTT).',
      sym:[['W_y','cabeça de saída'],['\\text{BPTT}','gradiente desenrolado no tempo']]}
  ],
  fm:[
    {n:0, tex:'z_t=[\\,h_{t-1},\\;x_t\\,]', lbl:'concatenação: a mesma entrada para as quatro camadas internas'},
    {n:1, tex:'f_t=\\sigma\\!\\left(W_f z_t+b_f\\right)', lbl:'porta de esquecimento (Gers et al., 2000)'},
    {n:2, tex:'i_t=\\sigma\\!\\left(W_i z_t+b_i\\right),\\quad \\tilde c_t=\\tanh\\!\\left(W_c z_t+b_c\\right)', lbl:'porta de entrada e candidato a memória'},
    {n:3, tex:'c_t=f_t\\odot c_{t-1}+i_t\\odot\\tilde c_t', lbl:'atualização aditiva da célula', hot:[3]},
    {n:4, tex:'o_t=\\sigma\\!\\left(W_o z_t+b_o\\right),\\quad h_t=o_t\\odot\\tanh(c_t)', lbl:'porta de saída e estado oculto'},
    {n:5, tex:'\\hat y_t=W_y h_t+b_y,\\qquad \\frac{\\partial c_T}{\\partial c_k}\\Big|_{\\text{direto}}=\\prod_{\\tau=k+1}^{T}\\operatorname{diag}(f_\\tau)', lbl:'previsão e o caminho direto do gradiente pela célula'}
  ],
  charts:[
    {name:'Memória em ação', prov:'calc', note:'Equações da LSTM com <b>pesos escolhidos à mão</b> (h = 1): b<sub>f</sub> = 5, entrada abre com o pulso, saída abre com a consulta. A célula guarda o pulso de t = 6 até a consulta em t = 42; a RNN simples (w = 0,8) já esqueceu. Passe o mouse para ler os valores.',
      fn: api => {
        const r = api.rng(11), T = 56, sp = 6, qu = 42, sg = u=>1/(1+Math.exp(-u));
        let c = 0, h = 0, hr = 0; const X = [], Cc = [], Hh = [], Hr = [];
        for (let t=0;t<T;t++){
          const x1 = t===sp ? 1 : .035*api.gauss(r), x2 = t===qu ? 1 : 0;
          const f = sg(5), i = sg(-4+10*x1), g = Math.tanh(3*x1), o = sg(-5+10*x2);
          c = f*c + i*g; h = o*Math.tanh(c);
          hr = Math.tanh(.8*hr + 2.5*x1);
          X.push([t, Math.max(0,x1)]); Cc.push([t,c]); Hh.push([t,h]); Hr.push([t,hr]);
        }
        return DL.C.lines({xmin:0, xmax:T-1, ymin:-.1, ymax:1.1, xl:'passo t', yl:'ativação', yt:[0,.25,.5,.75,1], xt:[0,10,20,30,40,50],
          series:[{name:'entrada x (pulso)', pts:X, col:'#9aa7b5', w:1.5},{name:'c — célula LSTM', pts:Cc, col:DL.SER[0]},{name:'h — saída LSTM', pts:Hh, col:DL.SER[1]},{name:'h — RNN simples', pts:Hr, col:DL.SER[2], dash:[5,4]}],
          marks:[{x:sp, label:'pulso'},{x:qu, label:'consulta'}], dur:2600})(api);
      }},
    {name:'Gradiente × distância', prov:'calc', note:'Fator multiplicativo que o gradiente sofre ao voltar k passos: RNN simples ≈ (ρ·tanh′)<sup>k</sup> com ρ = 0,9 e tanh′ médio 0,7; caminho direto da célula LSTM = ∏ f com f constante. Escala logarítmica: a RNN perde 20 ordens de grandeza em 100 passos.',
      fn: api => {
        const K = Array.from({length:100},(_,i)=>i+1);
        const mk = g => K.map(k=>[k, Math.max(1e-20, Math.pow(g,k))]);
        const sup = v => { const e = Math.round(Math.log10(v)); return e===0?'1':'10'+String(e).replace('-','⁻').replace(/\d/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[d]); };
        return DL.C.lines({xmin:1, xmax:100, ymin:1e-20, ymax:1, ylog:true, yt:[1e-20,1e-15,1e-10,1e-5,1], yf:sup, xl:'distância k (passos)', yl:'|∂ erro / ∂ estado|', endLabels:true, l:52,
          tf:v=>v.toExponential(1).replace('.',','),
          series:[{name:'LSTM f = 0,97', pts:mk(.97), col:DL.SER[0]},{name:'LSTM f = 0,90', pts:mk(.9), col:DL.SER[3]},{name:'RNN simples', pts:mk(.63), col:DL.SER[2], ldy:-4}]})(api);
      }}
  ],
  cards:{
    oque:'Rede recorrente cuja unidade tem uma <b>célula de memória</b> c<sub>t</sub> e três portas multiplicativas (esquecimento, entrada e saída) que controlam o que é apagado, gravado e exposto a cada passo.',
    intuicao:'Pense numa esteira: a informação viaja pela célula sendo apenas multiplicada por portas e somada a conteúdo novo. Sem esmagamentos sucessivos por tanh, o sinal e o gradiente percorrem longas distâncias.',
    quando:'Sequências com dependências de médio e longo alcance e volume moderado de dados: séries temporais, fala, sensores, texto curto. Continua competitiva em previsão com janelas de centenas de passos.',
    limite:'Processa o tempo em sequência (não paraleliza como a atenção), comprime tudo num vetor de tamanho fixo e foi superada por Transformers em grandes corpora. Sensível a escala, inicialização e semente.',
    custo:'Por camada: 4·h·(h + d + 1) parâmetros. Tempo O(T·h²) estritamente sequencial; memória de treino O(T·h) para o BPTT.'
  },
  refs:[
    {k:'paper', t:'Hochreiter, S.; Schmidhuber, J. (1997). Long short-term memory. Neural Computation, 9(8), 1735–1780.', u:'https://doi.org/10.1162/neco.1997.9.8.1735'},
    {k:'paper', t:'Gers, F. A.; Schmidhuber, J.; Cummins, F. (2000). Learning to forget: continual prediction with LSTM. Neural Computation, 12(10), 2451–2471.', u:'https://doi.org/10.1162/089976600300015015'},
    {k:'paper', t:'Greff, K. et al. (2017). LSTM: a search space odyssey. IEEE Transactions on Neural Networks and Learning Systems, 28(10), 2222–2232.', u:'https://doi.org/10.1109/TNNLS.2016.2582924'},
    {k:'read', t:'Olah, C. (2015). Understanding LSTM Networks (colah’s blog).', u:'https://colah.github.io/posts/2015-08-Understanding-LSTMs/'}
  ],
  books:[['goodfellow','Cap. 10 — Sequence Modeling (10.7 e 10.10)'],['d2l','Modern Recurrent Neural Networks — LSTM'],['geron','Cap. 15 — Processing Sequences Using RNNs and CNNs'],['chollet','Cap. 10 — Deep learning for timeseries'],['joseph','Redes recorrentes para previsão']]
});
