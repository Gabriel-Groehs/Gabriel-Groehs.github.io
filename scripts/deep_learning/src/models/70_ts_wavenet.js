/* WaveNet — van den Oord et al. (arXiv 2016); TCN genérica — Bai, Kolter & Koltun (arXiv 2018).
   Diagrama: pilha causal dilatada (Fig. 3 do artigo), bloco residual com portas (Fig. 4) e saída softmax μ-law. */
(function(){
const X0 = 168, DX = 44, ROWS = [262,214,166,118,70];      /* entrada, d=1, d=2, d=4, d=8 (saída) */
const DIL = [1,2,4,8];
const xt = t=>X0+t*DX;
/* árvore do campo receptivo da última saída (t = 15) */
function tree(){
  const ed = []; let cur = [15];
  for (let L=3; L>=0; L--){ const d = DIL[L], nx = [];
    cur.forEach(t=>{ [t, t-d].forEach(s=>{ ed.push([L, s, t]); nx.push(s); }); });
    cur = [...new Set(nx)];
  }
  return ed;   /* [camada de destino L (0 = primeira oculta), origem t−?, destino t] */
}
const MU = x=>Math.sign(x)*Math.log(1+255*Math.abs(x))/Math.log(256);

DL.model({
  id:'wavenet', name:'WaveNet / TCN', full:'Convoluções causais dilatadas', year:2016,
  authors:'Aäron van den Oord, Sander Dieleman, Heiga Zen et al.', venue:'arXiv:1609.03499 (DeepMind)',
  fam:'ts', tipo:'gen', apps:['audio','ts'], parent:'lenet',
  summary:'Gera áudio bruto amostra a amostra com uma pilha de convoluções causais dilatadas: a dilatação dobra a cada camada e o campo receptivo cresce exponencialmente. A mesma receita, como TCN, vira uma alternativa simples e paralela às RNNs para séries temporais.',
  diaTitle:'pilha causal dilatada, bloco residual com portas e saída μ-law',
  vb:'0 0 960 566',
  legend:['box','op','edge'],
  diagram: D => {
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    let g = D.plate({x:18,y:30,w:924,h:290,label:'PILHA DE CONVOLUÇÕES CAUSAIS DILATADAS',tw:300,s:0,n:0,hot:[0,1,5]});
    const LBL = ['entrada x','oculta · d = 1','oculta · d = 2','oculta · d = 4','saída · d = 8'];
    ROWS.forEach((y,r)=>{ const s = r<=1 ? 0 : 1; g += D.txt(34,y+4,LBL[r],{c:r===4?'tmb':'tm',a:'start',s,n:s,hot:[s],size:11}); });
    /* conexões de fundo (todas as posições) */
    for (let L=0; L<4; L++){ const s = L===0 ? 0 : 1, d = DIL[L], y0 = ROWS[L], y1 = ROWS[L+1]; let ln = '';
      for (let t=0;t<16;t++){ ln += `<line x1="${xt(t)}" y1="${y0-6}" x2="${xt(t)}" y2="${y1+6}"/>`; if (t-d>=0) ln += `<line x1="${xt(t-d)}" y1="${y0-6}" x2="${xt(t)}" y2="${y1+6}"/>`; }
      g += `<g class="dn" ${D.dat({s,n:s,hot:[]})}>${ln}</g>`; }
    /* árvore do campo receptivo, acesa nos passos 2 e 6 */
    g += tree().map(([L,s0,t])=>D.edge([[xt(s0),ROWS[L]-6],[xt(t),ROWS[L+1]+6]],{s:1,n:1,hot:[1,5],noarrow:true,flow:1,r:0})).join('');
    /* passo 1: só a primeira camada, causal */
    g += D.edge([[xt(14),ROWS[0]-6],[xt(15),ROWS[1]+6]],{s:0,n:0,hot:[0],noarrow:true,flow:1}) + D.edge([[xt(15),ROWS[0]-6],[xt(15),ROWS[1]+6]],{s:0,n:0,hot:[0],noarrow:true,flow:1});
    /* nós */
    ROWS.forEach((y,r)=>{ const s = r<=1 ? 0 : 1; let c = '';
      for (let t=0;t<16;t++) c += `<circle cx="${xt(t)}" cy="${y}" r="6" style="--j:${t}"/>`;
      g += `<g class="nu" ${D.dat({s,n:s,hot:r<=1?[0,1]:[1]})}>${c}</g>`; });
    g += D.txt(xt(15),ROWS[4]-14,'x̂ₜ',{c:'tx',s:1,n:1,hot:[1,5],size:13});
    g += `<line x1="${xt(15)+22}" y1="48" x2="${xt(15)+22}" y2="282" stroke="#9aa7b5" stroke-dasharray="3 3" ${D.dat({s:0,n:0,hot:[]})}/>`;
    g += D.txt(xt(15)+28,196,'agora',{c:'t2',a:'start',s:0,n:0,hot:[0],size:10}) + D.txt(xt(15)+28,210,'futuro',{c:'t2',a:'start',s:0,n:0,hot:[0],size:10}) + D.txt(xt(15)+28,224,'invisível',{c:'t2',a:'start',s:0,n:0,hot:[0],size:10});
    g += D.brace({x1:xt(0)-6,x2:xt(15)+6,y:274,s:1,n:1,hot:[1],q:7,label:'campo receptivo = 1 + 1 + 2 + 4 + 8 = 16 amostras com 4 camadas'});
    g += B(xt(0)-18,ROWS[0]-14,0) + B(xt(0)-18,ROWS[2]-14,1);
    /* passo 6: a amostra gerada volta como entrada */
    g += D.edge([[xt(15)+7,ROWS[4]],[906,ROWS[4]],[906,ROWS[0]-12]],{s:5,n:5,hot:[5],flow:2});
    g += `<g transform="rotate(90 924 166)">${D.txt(924,166,'x̂ₜ sorteado vira entrada',{c:'tm',s:5,n:5,hot:[5],size:10})}</g>`;
    g += `<g class="nu" ${D.dat({s:5,n:5,hot:[5]})}><circle cx="906" cy="${ROWS[0]}" r="7"/></g>` + D.txt(906,ROWS[0]+24,'t + 1',{c:'tm',s:5,n:5,hot:[5],size:10.5});
    g += B(906,ROWS[2],5);
    /* ---------- bloco residual com portas ---------- */
    g += D.plate({x:18,y:340,w:582,h:212,label:'BLOCO RESIDUAL · REPETIDO EM CADA CAMADA',tw:318,s:2,n:2,hot:[2,3]});
    g += D.box({x:30,y:426,w:54,h:34,t:D.sb('x','k'),m:true,fs:17,s:2,n:2,badge:false});
    g += D.edge([[84,443],[104,443]],{s:2,n:2});
    g += D.box({x:104,y:418,w:112,h:50,t:'conv. dilatada',sub:'2 × 1 · d = 2ᵏ',s:2,n:2,fs:12.5,badge:false});
    g += B(104,418,2);
    g += D.edge([[216,443],[232,443],[232,398],[250,398]],{s:2,n:2}) + D.edge([[216,443],[232,443],[232,490],[250,490]],{s:2,n:2});
    g += D.box({x:250,y:378,w:70,h:40,t:'tanh',sub:'filtro',s:2,n:2,fs:13,badge:false});
    g += D.box({x:250,y:470,w:70,h:40,t:'σ',sub:'porta',s:2,n:2,fs:15,badge:false});
    g += D.edge([[320,398],[352,398],[352,431]],{s:2,n:2}) + D.edge([[320,490],[352,490],[352,455]],{s:2,n:2});
    g += D.op({x:352,y:443,r:12,t:'⊙',s:2,n:2,fs:15});
    g += D.txt(376,433,'z',{c:'tx',a:'start',s:2,n:2,hot:[2],size:14});
    g += D.edge([[364,443],[392,443]],{s:3,n:3});
    g += D.box({x:392,y:425,w:52,h:36,t:'1 × 1',s:3,n:3,fs:12.5,badge:false});
    g += D.edge([[444,443],[478,443]],{s:3,n:3});
    g += D.op({x:490,y:443,r:12,t:'+',s:3,n:3,fs:15});
    g += D.edge([[502,443],[528,443]],{s:3,n:3});
    g += D.box({x:528,y:426,w:60,h:34,t:D.sb('x','k+1'),m:true,fs:17,s:3,n:3,badge:false});
    g += D.edge([[57,426],[57,366],[490,366],[490,431]],{s:3,n:3,dash:true,label:'residual (identidade)',lx:270,ly:360});
    g += D.edge([[418,461],[418,532],[618,532]],{s:3,n:3,flow:2,label:'skip →',lx:520,ly:526});
    g += B(444,425,3);
    /* ---------- cabeça de saída ---------- */
    g += D.plate({x:616,y:340,w:326,h:212,label:'SAÍDA · SOFTMAX μ-LAW',tw:180,s:4,n:4,hot:[4]});
    g += D.op({x:640,y:532,r:12,t:'Σ',s:4,n:4,fs:13});
    g += D.txt(632,505,'Σ dos skips de todas as camadas',{c:'t2',a:'start',s:4,n:4,hot:[4],size:10});
    const hb = (x,t,w)=>D.box({x,y:516,w:w||42,h:32,t,s:4,n:4,fs:11.5,badge:false});
    g += D.edge([[652,532],[662,532]],{s:4,n:4,flow:false}) + hb(662,'ReLU') + D.edge([[704,532],[714,532]],{s:4,n:4,flow:false}) + hb(714,'1×1',36)
       + D.edge([[750,532],[760,532]],{s:4,n:4,flow:false}) + hb(760,'ReLU') + D.edge([[802,532],[812,532]],{s:4,n:4,flow:false}) + hb(812,'1×1',36);
    g += D.edge([[848,532],[870,532],[870,488]],{s:4,n:4});
    g += D.box({x:830,y:460,w:80,h:28,t:'softmax',s:4,n:4,fs:12,badge:false});
    g += D.edge([[870,460],[870,446]],{s:4,n:4,flow:false});
    const dist = Array.from({length:32},(_,i)=>Math.exp(-((i-19.5)**2)/5)+.04*Math.exp(-((i-9)**2)/3));
    g += D.bars({x:818,y:376,w:104,h:66,vals:dist,max:1,gap:1,s:4,n:4});
    g += D.txt(866,368,'p(xₜ|x₍<ₜ₎) · 256 níveis',{c:'tm',s:4,n:4,hot:[4],size:10});
    /* curva μ-law */
    const mx = x=>636+(x+1)/2*140, my = y=>420-y*40;
    g += `<g ${D.dat({s:4,n:4,hot:[]})}><line x1="${mx(-1)}" y1="420" x2="${mx(1)}" y2="420" stroke="#c3ccd6"/><line x1="${mx(0)}" y1="376" x2="${mx(0)}" y2="464" stroke="#c3ccd6"/></g>`;
    g += D.curve('M'+Array.from({length:81},(_,i)=>{ const x = -1+i/40; return `${mx(x).toFixed(1)} ${my(MU(x)).toFixed(1)}`; }).join(' L'),{s:4,n:4,hot:[4],w:2});
    g += D.txt(706,480,'μ-law: f(x), μ = 255',{c:'tm',s:4,n:4,hot:[4],size:10});
    g += D.txt(652,388,'f(x)',{c:'tx',a:'start',s:4,n:4,size:12}) + D.txt(774,432,'x',{c:'tx',a:'start',s:4,n:4,size:12});
    g += B(616,340,4);
    return g;
  },
  steps:[
    {t:'Convolução causal', d:'$p(x)=\\prod_t p(x_t\\mid x_{<t})$', cap:'O áudio é modelado como um produto de condicionais: cada amostra depende só das anteriores. Uma <b>convolução causal</b> garante isso, pois a saída no instante t enxerga apenas t e o passado, nunca o futuro. Com filtro de tamanho 2, cada neurônio da primeira camada lê duas amostras vizinhas.',
      sym:[['x_t','amostra de áudio no instante t'],['x_{<t}','todas as amostras anteriores'],['k=2','tamanho do filtro']]},
    {t:'Dilatação 1, 2, 4, 8', d:'campo receptivo $2^{L}$', cap:'Na <b>convolução dilatada</b>, o filtro pula entradas: dilatação d lê x<sub>t</sub> e x<sub>t−d</sub>. Dobrar a dilatação a cada camada (1, 2, 4, 8…) faz o campo receptivo crescer <b>exponencialmente</b> com a profundidade e preserva a resolução. A árvore acesa mostra as 16 amostras que a última saída enxerga. No artigo, blocos 1, 2, …, 512 têm campo receptivo de 1024 e são empilhados.',
      sym:[['d_l=2^{l}','dilatação da camada l'],['\\text{RF}','campo receptivo (amostras vistas)']], ex:'1+1\\cdot(1+2+4+8)=16=2^4'},
    {t:'Ativação com portas', d:'$\\tanh(W_f*x)\\odot\\sigma(W_g*x)$', cap:'Cada camada usa a <b>unidade de ativação com portas</b> do PixelCNN: duas convoluções dilatadas, uma passa por tanh (o conteúdo, “filtro”) e outra por sigmoide (a “porta”, entre 0 e 1), multiplicadas elemento a elemento. Os autores relatam que funciona melhor que ReLU para áudio.',
      sym:[['W_{f,k},\\,W_{g,k}','filtro e porta da camada k'],['*','convolução (dilatada)'],['\\odot','produto elemento a elemento']], ex:'z=\\tanh(0{,}9)\\cdot\\sigma(1{,}2)\\approx0{,}72\\cdot0{,}77\\approx0{,}55'},
    {t:'Residual e skip', d:'atalhos em toda camada', cap:'Uma convolução 1 × 1 mistura os canais de z. A saída segue por dois caminhos: soma-se à entrada (<b>conexão residual</b>) e vai à próxima camada, e também sai por uma <b>conexão de salto</b> (skip) direto para a cabeça de saída. Os dois atalhos aceleram o treino e permitem redes com dezenas de camadas.',
      sym:[['x_{k+1}','entrada da camada seguinte'],['s_k','contribuição da camada k para a saída']]},
    {t:'Softmax μ-law', d:'256 níveis', cap:'Os skips de todas as camadas são somados e passam por ReLU → 1 × 1 → ReLU → 1 × 1. O áudio de 16 bits é comprimido pela curva <b>μ-law</b> (μ = 255) e quantizado em 256 níveis, de modo que cada amostra vira uma <b>classificação</b>: a softmax devolve a distribuição completa da próxima amostra, capaz de representar formas arbitrárias, inclusive multimodais.',
      sym:[['f(x)','compressão μ-law'],['\\mu=255','256 níveis de quantização']], ex:'f(0{,}1)=\\frac{\\ln(1+25{,}5)}{\\ln 256}\\approx0{,}59'},
    {t:'Geração autorregressiva', d:'amostra a amostra', cap:'Na geração, sorteia-se uma amostra da softmax, que entra como nova entrada; repete-se 16 mil vezes por segundo de áudio a 16 kHz. O treino é paralelo (todas as saídas de uma vez, como numa convolução comum), mas a geração ingênua é sequencial e lenta. Condicionando as portas em características linguísticas e no locutor, a WaveNet vira um sintetizador de voz (TTS).',
      sym:[['\\hat x_t\\sim p(\\cdot\\mid x_{<t})','amostragem'],['h','condicionamento (locutor, texto)']], ms:5200}
  ],
  fm:[
    {n:0, tex:'p(\\mathbf{x})=\\prod_{t=1}^{T}p\\big(x_t\\mid x_1,\\dots,x_{t-1}\\big)', lbl:'fatoração autorregressiva', hot:[0,5]},
    {n:1, tex:'(F *_{d}\\, x)_t=\\sum_{s=0}^{k-1}F_s\\,x_{t-d\\cdot s},\\qquad d=1,2,4,\\dots,512', lbl:'convolução causal dilatada'},
    {n:1, tex:'\\text{RF}=1+(k-1)\\sum_{l=1}^{L}d_l\\;\\overset{k=2,\\;d_l=2^{l-1}}{=}\\;2^{L}', lbl:'campo receptivo: exponencial na profundidade'},
    {n:2, tex:'z=\\tanh\\!\\big(W_{f,k}*x\\big)\\odot\\sigma\\!\\big(W_{g,k}*x\\big)', lbl:'unidade de ativação com portas'},
    {n:3, tex:'x_{k+1}=x_k+W^{1\\times1}_{r,k}\\,z,\\qquad s_k=W^{1\\times1}_{s,k}\\,z', lbl:'residual e skip (convoluções 1 × 1; notação nossa)'},
    {n:4, tex:'f(x_t)=\\operatorname{sign}(x_t)\\,\\frac{\\ln(1+\\mu|x_t|)}{\\ln(1+\\mu)},\\quad \\mu=255', lbl:'compressão μ-law antes de quantizar em 256 níveis'},
    {n:5, tex:'z=\\tanh\\!\\big(W_{f,k}*x+V_{f,k}^{\\top}h\\big)\\odot\\sigma\\!\\big(W_{g,k}*x+V_{g,k}^{\\top}h\\big)', lbl:'versão condicional (locutor, características linguísticas)'}
  ],
  charts:[
    {name:'Campo receptivo', prov:'calc', note:'Amostras que uma saída enxerga após L camadas: convolução causal comum com filtro 2 cresce linearmente (L + 1); com dilatações 1, 2, 4, … cresce como 2<sup>L</sup>. Com 10 camadas (dilatação até 512) a WaveNet vê 1024 amostras, 64 ms a 16 kHz, enquanto a convolução comum veria 11. Filtro 3 (comum nas TCNs) dobra o ganho.',
      fn: api => { const Ls = Array.from({length:14},(_,i)=>i+1);
        const sup = v=>{ const e = Math.round(Math.log10(v)); return e===0?'1':'10'+String(e).replace(/\d/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[d]); };
        return DL.C.lines({xmin:1, xmax:14, ymin:1, ymax:1e5, ylog:true, yt:[1,10,100,1e3,1e4,1e5], yf:sup, xt:[1,2,4,6,8,10,12,14], xl:'número de camadas L', yl:'campo receptivo (amostras)', endLabels:true, l:52,
          tf:v=>api.nf(v,0), marks:[{x:10, label:'1…512 → 1024'}],
          series:[{name:'dilatada, k = 3', pts:Ls.map(L=>[L, 1+2*(Math.pow(2,L)-1)]), col:DL.SER[3], ldy:-4},{name:'dilatada, k = 2', pts:Ls.map(L=>[L, Math.pow(2,L)]), col:DL.SER[0], ldy:8},{name:'comum, k = 2', pts:Ls.map(L=>[L, L+1]), col:DL.SER[2]}]})(api); }},
    {name:'MOS · fala', prov:'paper', note:'Nota média de opinião (MOS, escala de 1 a 5) em naturalidade, Tabela 1 do artigo: testes cegos com avaliadores humanos (crowdsourcing), 100 frases fora do treino, mesmos dados e características linguísticas para todos os sistemas. A WaveNet condicionada em texto e F0 reduziu a distância até a fala natural de 0,69 para 0,34 (inglês) e de 0,42 para 0,13 (mandarim).',
      fn: api => { const r = DL.C.bars({cats:['LSTM-RNN paramétrico','HMM concatenativo','WaveNet (L+F)','natural 8 bits μ-law','natural 16 bits PCM'], series:[{name:'inglês (EUA)', vals:[3.67,3.86,4.21,4.46,4.55]},{name:'mandarim', vals:[3.79,3.47,4.08,4.25,4.21]}],
          min:0, max:5, dec:2, labelAll:true, thick:13, hl:[2], xl:'MOS (1 a 5, maior é melhor)', catHead:'Sistema', axf:v=>api.nf(v,0)})(api);
        api.table(['Sistema','inglês (EUA)','mandarim'], [['LSTM-RNN paramétrico','3,67 ± 0,098','3,79 ± 0,084'],['HMM concatenativo','3,86 ± 0,137','3,47 ± 0,108'],['WaveNet (L+F)','4,21 ± 0,081','4,08 ± 0,085'],['natural 8 bits μ-law','4,46 ± 0,067','4,25 ± 0,082'],['natural 16 bits PCM','4,55 ± 0,075','4,21 ± 0,071']]);
        return r; }},
    {name:'TCN × recorrentes', prov:'paper', note:'Acurácia (%) em MNIST sequencial (pixel a pixel) e MNIST permutado, Tabela 1 de Bai, Kolter & Koltun (2018), todos com ≈ 70 mil parâmetros. A TCN genérica (convoluções causais dilatadas + residuais) supera LSTM, GRU e RNN simples sem ajuste fino; no texto do artigo ela vence na maior parte das tarefas de sequência testadas.',
      fn: api => DL.C.bars({cats:['RNN simples','LSTM','GRU','TCN'], series:[{name:'MNIST sequencial', vals:[21.5,87.2,96.2,99.0]},{name:'MNIST permutado', vals:[25.3,85.7,87.3,97.2]}], min:0, max:100, dec:1, labelAll:true, thick:16, hl:[3], xl:'acurácia (%)', catHead:'Modelo'})(api)}
  ],
  cards:{
    oque:'Modelo autorregressivo de áudio bruto feito só de <b>convoluções causais dilatadas</b>, com ativação por portas, conexões residuais e de salto, e saída softmax sobre 256 níveis μ-law. A família TCN generaliza a receita para qualquer sequência.',
    intuicao:'Em vez de carregar a memória num estado que passa de mão em mão (RNN), cada camada olha para trás com passos cada vez maiores: 1, 2, 4, 8… Poucas camadas cobrem um passado longo, como um zoom que se abre exponencialmente.',
    quando:'Síntese de voz e música, modelagem de sinais em alta frequência e, como TCN, previsão de séries e classificação de sequências quando se quer treino paralelo e memória longa controlada pela profundidade.',
    limite:'A geração ingênua é sequencial e lenta (uma amostra por passo, 16 mil por segundo); o campo receptivo é fixo pelo projeto da rede; modelar só áudio sem condicionamento gera fala sem sentido, com coerência de poucas centenas de milissegundos.',
    custo:'Treino totalmente paralelo no tempo. Custo por amostra gerada proporcional ao número de camadas; implementações com cache e a Parallel WaveNet (destilação) tornaram a síntese em tempo real viável.'
  },
  refs:[
    {k:'paper', t:'van den Oord, A.; Dieleman, S.; Zen, H.; Simonyan, K.; Vinyals, O.; Graves, A.; Kalchbrenner, N.; Senior, A.; Kavukcuoglu, K. (2016). WaveNet: a generative model for raw audio. arXiv:1609.03499.', u:'https://arxiv.org/abs/1609.03499'},
    {k:'paper', t:'Bai, S.; Kolter, J. Z.; Koltun, V. (2018). An empirical evaluation of generic convolutional and recurrent networks for sequence modeling. arXiv:1803.01271.', u:'https://arxiv.org/abs/1803.01271'},
    {k:'paper', t:'Yu, F.; Koltun, V. (2016). Multi-scale context aggregation by dilated convolutions. ICLR. arXiv:1511.07122.', u:'https://arxiv.org/abs/1511.07122'},
    {k:'paper', t:'van den Oord, A.; Kalchbrenner, N.; Vinyals, O.; Espeholt, L.; Graves, A.; Kavukcuoglu, K. (2016). Conditional image generation with PixelCNN decoders (unidade com portas). NeurIPS 29. arXiv:1606.05328.', u:'https://arxiv.org/abs/1606.05328'},
    {k:'read', t:'DeepMind (2016). WaveNet: a generative model for raw audio (blog, com exemplos de áudio).', u:'https://deepmind.google/discover/blog/wavenet-a-generative-model-for-raw-audio/'},
    {k:'soft', t:'Bai, S. et al. — implementação de referência da TCN (locuslab/TCN, PyTorch).', u:'https://github.com/locuslab/TCN'}
  ],
  books:[['geron','Cap. 15 — Processing Sequences Using RNNs and CNNs (WaveNet)'],['chollet','Cap. 10 — Deep learning for timeseries'],['foster','Modelos autorregressivos']]
});
})();
