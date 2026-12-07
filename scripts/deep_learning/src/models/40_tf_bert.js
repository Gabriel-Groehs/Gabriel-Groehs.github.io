/* BERT — Devlin, Chang, Lee & Toutanova (arXiv 2018; NAACL 2019). Números conferidos no artigo (resumo, seção 3, apêndice A). */
(function(){
const TOK = ['[CLS]','o','gato','[MASK]','[SEP]','ele','sonha','[SEP]'];
const cx = i => 146 + i*64;                       /* centro da coluna i (fichas de 56 px, passo 64) */
const nf = (v,d=2) => v.toFixed(d).replace('.',',');

DL.model({
  id:'bert', name:'BERT', full:'Bidirectional Encoder Representations from Transformers', year:2018,
  authors:'Jacob Devlin, Ming-Wei Chang, Kenton Lee & Kristina Toutanova', venue:'NAACL-HLT 2019',
  fam:'tf', tipo:'ssl', apps:['nlp'], parent:'transformer',
  summary:'Só o encoder do Transformer, pré-treinado em texto sem rótulos escondendo palavras e pedindo que o modelo as reconstrua olhando para os dois lados. Depois, uma única camada nova adapta o mesmo modelo a classificação, entidades ou perguntas.',
  diaTitle:'entrada somada, encoder bidirecional, cabeças de pré-treino e de ajuste fino',
  vb:'0 0 960 560',
  legend:['box','edge'],
  diagram: D => {
    const sb = D.sb;
    const rowL = (y,t,o) => D.txt(106,y,t,Object.assign({c:'t2',a:'end'},o));
    const dense = (pairs,o) => `<g class="dn" ${D.dat(o)}>${pairs.map(([i,j])=>`<line x1="${cx(i)}" y1="372" x2="${cx(j)}" y2="288"/>`).join('')}</g>`;
    const all = []; for (let i=0;i<8;i++) for (let j=0;j<8;j++) all.push([i,j]);
    const to = j => Array.from({length:8},(_,i)=>[i,j]);
    const hbar = (x,y,w,op,o) => `<rect class="grx" x="${x}" y="${y}" width="${w.toFixed(1)}" height="10" rx="2" fill="var(--bc)" fill-opacity="${op}" ${D.dat(o)}/>`;
    let s = '';
    /* 0 · entrada */
    s += D.tokens({id:'tk',x:118,y:528,words:TOK,w:56,h:22,gap:8,mask:[3],s:0,n:0,hotf:i=>i===3?[0,3]:[0]});
    s += rowL(543,'Entrada',{s:0,n:0});
    /* 1 · três embeddings somados */
    s += D.tokens({x:118,y:492,words:TOK.map(t=>sb('E',t)),w:56,h:20,gap:8,s:1,n:1});
    s += D.tokens({x:118,y:462,words:TOK.map((_,i)=>sb('E',i<5?'A':'B')),w:56,h:20,gap:8,s:1,n:1});
    s += D.tokens({x:118,y:430,words:TOK.map((_,i)=>sb('E',String(i))),w:56,h:20,gap:8,s:1,n:1});
    s += rowL(506,'Token',{s:1,n:1}) + rowL(476,'Segmento',{s:1,n:1}) + rowL(444,'Posição',{s:1,n:1});
    for (let i=0;i<8;i++) s += D.txt(cx(i),491,'+',{c:'t2',s:1,n:1,size:12,w:700}) + D.txt(cx(i),460,'+',{c:'t2',s:1,n:1,size:12,w:700});
    /* 2 · encoder bidirecional */
    s += D.plate({x:112,y:238,w:522,h:176,rep:'× L',s:2,n:2,hot:[2]});
    for (let i=0;i<8;i++){
      s += D.edge([[cx(i),430],[cx(i),400]],{s:2,n:2,hot:[2]});
      s += D.edge([[cx(i),262],[cx(i),224]],{s:2,n:2,hot:i===0?[2,4]:i===3?[2,3]:[2]});
    }
    s += dense(all,{s:2,n:2,hot:[2]}) + dense(to(3),{s:3,n:3,hot:[3]}) + dense(to(0),{s:4,n:4,hot:[4]});
    for (let i=0;i<8;i++){
      s += D.box(Object.assign({x:cx(i)-25,y:372,w:50,h:26,t:'Trm',fs:12,s:2,n:2,hot:[2]}, i?{badge:false}:{}));
      s += D.box({x:cx(i)-25,y:262,w:50,h:26,t:'Trm',fs:12,s:2,n:2,hot:[2],badge:false});
    }
    s += `<g class="plate" ${D.dat({s:2,n:2,hot:[2]},[])}><rect class="ph" x="126" y="228" width="166" height="20" rx="2"/><text x="136" y="242">ENCODER BIDIRECIONAL</text></g>`;
    s += rowL(389,'camada 1',{s:2,n:2}) + rowL(279,'camada L',{s:2,n:2}) + rowL(333,'⋮',{s:2,n:2,size:14});
    s += D.tokens({id:'T',x:118,y:200,words:['C',...[1,2,3,4,5,6,7].map(i=>sb('T',String(i)))],w:56,h:22,gap:8,s:2,n:2,hotf:i=>i===0?[2,4,5]:i===3?[2,3,5]:[2,5]});
    s += rowL(215,'Saída',{s:2,n:2});
    /* zoom do bloco + tamanhos */
    s += D.plate({x:656,y:22,w:290,h:168,label:'BLOCO Trm = ENCODER',s:2,n:2,hot:[2]});
    s += D.box({x:662,y:44,w:58,h:28,t:'Atenção',fs:11.5,s:2,n:2,badge:false});
    s += D.edge([[720,58],[732,58]],{s:2,n:2,flow:false});
    s += D.box({x:732,y:44,w:68,h:28,t:'Add &amp; Norm',fs:10.5,c:'gold',s:2,n:2,badge:false});
    s += D.edge([[800,58],[812,58]],{s:2,n:2,flow:false});
    s += D.box({x:812,y:44,w:46,h:28,t:'FFN',fs:11.5,s:2,n:2,badge:false});
    s += D.edge([[858,58],[870,58]],{s:2,n:2,flow:false});
    s += D.box({x:870,y:44,w:68,h:28,t:'Add &amp; Norm',fs:10.5,c:'gold',s:2,n:2,badge:false});
    s += D.txt(691,88,'A cabeças',{c:'t2',s:2,n:2,size:10.5}) + D.txt(835,88,'GELU · 4H',{c:'t2',s:2,n:2,size:10.5});
    s += D.txt(668,110,'MODELO',{c:'tk',a:'start',s:2,n:2}) + D.txt(772,110,'L',{c:'tk',a:'end',s:2,n:2}) + D.txt(826,110,'H',{c:'tk',a:'end',s:2,n:2}) + D.txt(864,110,'A',{c:'tk',a:'end',s:2,n:2}) + D.txt(934,110,'PARÂM.',{c:'tk',a:'end',s:2,n:2});
    [['BASE','12','768','12','110 M'],['LARGE','24','1024','16','340 M']].forEach((r,q)=>{ const y = 130+q*20;
      s += D.txt(668,y,r[0],{c:'tmb',a:'start',s:2,n:2,hot:[2]}) + D.txt(772,y,r[1],{c:'tm',a:'end',s:2,n:2}) + D.txt(826,y,r[2],{c:'tm',a:'end',s:2,n:2}) + D.txt(864,y,r[3],{c:'tm',a:'end',s:2,n:2}) + D.txt(934,y,r[4],{c:'tmb',a:'end',s:2,n:2,hot:[2]}); });
    s += D.txt(668,176,'dₖ = H / A = 64 · vocabulário WordPiece de 30 mil',{c:'t2',a:'start',s:2,n:2,size:10.5});
    /* 3 · MLM */
    s += D.edge([[cx(3),200],[cx(3),186]],{s:3,n:3});
    s += D.box({x:250,y:148,w:176,h:38,t:'Cabeça MLM',sub:'GELU · LayerNorm · × Eᵀ',s:3,n:3,fs:12.5});
    s += D.edge([[cx(3),148],[cx(3),126]],{s:3,n:3});
    s += D.txt(338,30,'P(x₃ | x̃) · alvo: “dorme”',{c:'tmb',s:3,n:3,hot:[3]});
    [['dorme',.58],['cochila',.17],['descansa',.11],['sonha',.05],['come',.03]].forEach(([w,p],r)=>{ const y = 40+r*16;
      s += D.txt(316,y+9,w,{c:'tm',a:'end',s:3,n:3,size:11}) + hbar(322,y,p*150,r?.42:.9,{s:3,n:3}) + D.txt(328+p*150,y+9,nf(p),{c:'tm',a:'start',s:3,n:3,size:10.5}); });
    s += D.txt(452,36,'CORRUPÇÃO DOS 15%',{c:'tk',a:'start',s:3,n:3,hot:[3]});
    s += `<g ${D.dat({s:3,n:3})}><rect x="452" y="46" width="144" height="16" rx="3" fill="var(--bc)" fill-opacity=".9"/><rect x="597" y="46" width="17" height="16" fill="var(--bc)" fill-opacity=".5"/><rect x="615" y="46" width="17" height="16" rx="3" fill="var(--bc)" fill-opacity=".22"/><text x="524" y="58" text-anchor="middle" style="font-family:var(--mono);font-size:10.5px;font-weight:700;fill:#fff">[MASK] · 80%</text></g>`;
    [['80% → [MASK]',.9],['10% → token aleatório',.5],['10% → token original',.22]].forEach(([t,op],q)=>{ const y = 80+q*16;
      s += `<rect x="452" y="${y-9}" width="10" height="10" rx="2" fill="var(--bc)" fill-opacity="${op}" ${D.dat({s:3,n:3})}/>` + D.txt(468,y,t,{c:'t2',a:'start',s:3,n:3,size:11}); });
    s += D.txt(452,134,'os outros 85% ficam fora da perda',{c:'t2',a:'start',s:3,n:3,size:10.5});
    /* 4 · NSP */
    s += D.edge([[cx(0),200],[cx(0),186]],{s:4,n:4});
    s += D.box({x:88,y:148,w:116,h:38,t:'Cabeça NSP',sub:'softmax(C Wᵀ)',s:4,n:4,fs:12.5});
    s += D.edge([[cx(0),148],[cx(0),118]],{s:4,n:4});
    s += D.txt(146,62,'B segue A?',{c:'tmb',s:4,n:4,hot:[4]});
    [['IsNext',.97],['NotNext',.03]].forEach(([w,p],r)=>{ const y = 74+r*20;
      s += D.txt(122,y+9,w,{c:'tm',a:'end',s:4,n:4,size:11}) + hbar(128,y,Math.max(2,p*80),r?.42:.9,{s:4,n:4}) + D.txt(132+Math.max(2,p*80),y+9,nf(p),{c:'tm',a:'start',s:4,n:4,size:10.5}); });
    /* 5 · ajuste fino */
    s += D.plate({x:656,y:214,w:290,h:334,label:'AJUSTE FINO · UMA CAMADA NOVA',s:5,n:5,hot:[5]});
    s += D.txt(668,242,'CLASSIFICAÇÃO · MNLI',{c:'tk',a:'start',s:5,n:5});
    s += D.tokens({x:668,y:262,words:['C'],w:36,h:24,s:5,n:5});
    s += D.edge([[704,274],[720,274]],{s:5,n:5});
    s += D.box({x:718,y:258,w:96,h:32,t:'softmax(C Wᵀ)',fs:11,s:5,n:5,badge:false});
    s += D.edge([[814,274],[828,274]],{s:5,n:5});
    s += D.bars({x:832,y:252,w:106,h:36,vals:[.81,.14,.05],max:1,gap:6,labels:['impl.','neutro','contr.'],lsize:9.5,s:5,n:5});
    s += D.txt(668,328,'ROTULAÇÃO DE TOKENS · NER',{c:'tk',a:'start',s:5,n:5});
    const ner = ['Ana','mora','em','Lisboa'], tag = ['PER','O','O','LOC'];
    s += D.tokens({x:668,y:344,words:tag,w:52,h:20,gap:8,s:5,n:5,hotf:i=>tag[i]==='O'?[]:[5]});
    s += D.tokens({x:668,y:392,words:ner,w:52,h:22,gap:8,s:5,n:5,hot:[]});
    ner.forEach((_,i)=>{ s += D.edge([[694+i*60,392],[694+i*60,366]],{s:5,n:5}); });
    s += D.txt(668,430,'softmax(Tᵢ Wᵀ) em cada posição',{c:'t2',a:'start',s:5,n:5,size:10.5});
    s += D.txt(668,452,'PERGUNTA → TRECHO · SQUAD',{c:'tk',a:'start',s:5,n:5});
    s += D.txt(668,465,'“Onde o gato dorme?”',{c:'t2',a:'start',s:5,n:5,size:10.5});
    const ctx = ['o','gato','dorme','no','sofá','.'], st = [.02,.03,.05,.82,.06,.02], en = [.01,.02,.04,.1,.8,.03];
    ctx.forEach((_,i)=>{ const x = 700+i*40;
      s += `<rect class="gr" x="${x+8}" y="${(480-st[i]*14).toFixed(1)}" width="20" height="${Math.max(1,st[i]*14).toFixed(1)}" rx="1.5" fill="var(--bc)" fill-opacity="${st[i]>.5?.9:.4}" ${D.dat({s:5,n:5})}/>`;
      s += `<rect class="gr" x="${x+8}" y="${(498-en[i]*14).toFixed(1)}" width="20" height="${Math.max(1,en[i]*14).toFixed(1)}" rx="1.5" fill="var(--bc)" fill-opacity="${en[i]>.5?.9:.4}" ${D.dat({s:5,n:5})}/>`; });
    s += D.txt(694,479,'S·Tᵢ',{c:'tm',a:'end',s:5,n:5,size:10}) + D.txt(694,497,'E·Tᵢ',{c:'tm',a:'end',s:5,n:5,size:10});
    s += D.tokens({x:700,y:502,words:ctx,w:36,h:20,gap:4,s:5,n:5,hotf:i=>i===3||i===4?[5]:[]});
    s += `<path class="brc" d="M820 525 L820 529 L896 529 L896 525" ${D.dat({s:5,n:5})}/>`;
    s += D.txt(668,541,'resposta: início em “no”, fim em “sofá”',{c:'t2',a:'start',s:5,n:5,size:10.5});
    return s;
  },
  steps:[
    {t:'Entrada', d:'$[\\text{CLS}]\\,A\\,[\\text{SEP}]\\,B\\,[\\text{SEP}]$', cap:'O texto é quebrado em sub-palavras <b>WordPiece</b> (vocabulário de 30 mil). Duas frases, A e B, entram juntas: <b>[CLS]</b> no início, <b>[SEP]</b> entre elas e no fim, até 512 tokens. No pré-treino, 15% das posições chegam corrompidas, a maioria trocada por <b>[MASK]</b>: o modelo terá de reconstruí-las.', sym:[['[\\text{CLS}]','resumo da sequência'],['[\\text{SEP}]','separador de frases'],['[\\text{MASK}]','posição escondida']], ex:'0{,}15\\times512\\approx77\\ \\text{posições previstas}'},
    {t:'Embeddings', d:'token + segmento + posição', cap:'Cada posição soma três vetores aprendidos de dimensão H: o do <b>token</b>, o do <b>segmento</b> (A ou B) e o da <b>posição</b> (0 a 511, aprendida, e não senoidal como no Transformer original). A soma passa por LayerNorm e segue para o encoder.', sym:[['E^{\\text{tok}}\\in\\mathbb{R}^{V\\times H}','tabela de tokens'],['E^{\\text{seg}}\\in\\mathbb{R}^{2\\times H}','frase A ou B'],['E^{\\text{pos}}\\in\\mathbb{R}^{512\\times H}','posição aprendida']], ex:'E_3=E^{\\text{tok}}_{[\\text{MASK}]}+E^{\\text{seg}}_{A}+E^{\\text{pos}}_{3}'},
    {t:'Encoder bidirecional', d:'$L$ blocos Trm', cap:'Uma pilha de L encoders do Transformer (BASE: L = 12, H = 768, A = 12; LARGE: L = 24, H = 1024, A = 16). Sem máscara causal: na autoatenção cada posição consulta <b>todas</b> as outras, à esquerda e à direita — daí “bidirecional”. As linhas entre as camadas mostram essa ligação de todos com todos.', sym:[['L','número de blocos'],['H','largura oculta'],['A','cabeças de atenção']], ex:'d_k=H/A=768/12=64'},
    {t:'Modelo mascarado', d:'MLM: prever o $[\\text{MASK}]$', cap:'No <b>modelo de linguagem mascarado</b> (masked LM), o vetor final T₃ da posição escondida passa por uma camada densa com GELU e LayerNorm e é multiplicado pela própria matriz de embeddings (pesos amarrados): uma softmax sobre o vocabulário. A perda só conta nas posições escolhidas; como 10% delas recebem um token aleatório e 10% ficam iguais, o modelo precisa de uma boa representação de <b>todo</b> token.', sym:[['\\mathcal{M}','posições escolhidas (15%)'],['\\tilde x','entrada corrompida'],['T_i\\in\\mathbb{R}^{H}','vetor final da posição i']], ex:'-\\log 0{,}58\\approx0{,}54'},
    {t:'Próxima frase', d:'NSP: B segue A?', cap:'Na <b>previsão da próxima frase</b> (next sentence prediction), o vetor C do [CLS] alimenta um classificador binário. Em 50% dos pares, B é de fato a frase seguinte (IsNext); nos outros 50%, uma frase aleatória do corpus (NotNext). O modelo final acerta 97–98%. A perda de pré-treino soma MLM e NSP.', sym:[['C\\in\\mathbb{R}^{H}','vetor final do [CLS]'],['W_{\\text{NSP}}\\in\\mathbb{R}^{2\\times H}','classificador binário']], ex:'-\\log0{,}97\\approx0{,}03'},
    {t:'Ajuste fino', d:'uma camada nova por tarefa', cap:'Para cada tarefa basta uma camada de saída nova, e <b>todos</b> os pesos são ajustados por 2 a 4 épocas. Classificação usa C; rotulação de entidades usa cada Tᵢ; perguntas (SQuAD) aprendem dois vetores, S e E, que apontam o início e o fim da resposta no parágrafo.', sym:[['W\\in\\mathbb{R}^{K\\times H}','K classes'],['S,E\\in\\mathbb{R}^{H}','início e fim do trecho']], ex:'K=3:\\ 3\\times768+3=2\\,307\\ \\text{pesos novos}', ms:5200}
  ],
  fm:[
    {n:0, tex:'x=[\\text{CLS}]\\,A\\,[\\text{SEP}]\\,B\\,[\\text{SEP}],\\qquad |x|\\le 512', lbl:'par de segmentos em sub-palavras WordPiece'},
    {n:1, tex:'E_i=E^{\\text{tok}}_{x_i}+E^{\\text{seg}}_{s_i}+E^{\\text{pos}}_{i}', lbl:'soma de três embeddings aprendidos'},
    {n:2, tex:'H^{(0)}=E,\\qquad H^{(l)}=\\operatorname{Trm}\\big(H^{(l-1)}\\big),\\quad l=1,\\dots,L', lbl:'pilha de L blocos encoder do Transformer'},
    {n:2, tex:'\\operatorname{softmax}\\!\\Big(\\frac{QK^{\\top}}{\\sqrt{d_k}}\\Big)V\\quad\\text{sem máscara causal}', lbl:'cada posição atende às duas direções', hot:[2,3]},
    {n:3, tex:'\\tilde x_i=\\begin{cases}[\\text{MASK}] & 80\\%\\\\ \\text{token aleatório} & 10\\%\\\\ x_i & 10\\%\\end{cases}\\quad i\\in\\mathcal{M},\\ |\\mathcal{M}|\\approx0{,}15\\,n', lbl:'corrupção das posições escolhidas'},
    {n:3, tex:'\\mathcal{L}_{\\text{MLM}}=-\\sum_{i\\in\\mathcal{M}}\\log P\\big(x_i\\mid\\tilde x\\big),\\quad P=\\operatorname{softmax}\\big(g(T_i)\\,E^{\\text{tok}\\top}+b\\big)', lbl:'g = densa + GELU + LayerNorm; saída amarrada aos embeddings'},
    {n:4, tex:'\\mathcal{L}_{\\text{NSP}}=-\\log P(\\text{IsNext}\\mid C),\\qquad \\mathcal{L}=\\mathcal{L}_{\\text{MLM}}+\\mathcal{L}_{\\text{NSP}}', lbl:'perda total do pré-treino', hot:[3,4]},
    {n:5, tex:'P(c\\mid x)=\\operatorname{softmax}\\big(CW^{\\top}\\big),\\qquad P^{\\text{início}}_i=\\frac{e^{S\\cdot T_i}}{\\sum_j e^{S\\cdot T_j}}', lbl:'ajuste fino: classificação e início do trecho (o fim usa E)'}
  ],
  charts:[
    {name:'Ganhos no resumo', prov:'paper', note:'Resultados citados no resumo de Devlin et al. (2019): GLUE 80,5 (+7,7 pontos), MultiNLI 86,7% (+4,6), F1 de teste no SQuAD v1.1 93,2 (+1,5) e no SQuAD v2.0 83,1 (+5,1). O “melhor anterior” é obtido subtraindo esses ganhos. No SQuAD v1.1, o 93,2 é de um comitê (ensemble) treinado também com TriviaQA.',
      fn: api => DL.C.bars({cats:['GLUE (escore)','MultiNLI (acurácia)','SQuAD v1.1 (F1)','SQuAD v2.0 (F1)'],
        series:[{name:'melhor anterior', vals:[72.8,82.1,91.7,78.0]},{name:'BERT', vals:[80.5,86.7,93.2,83.1]}],
        min:0, max:100, dec:1, labelAll:true, xl:'pontos (maior é melhor)', catHead:'Tarefa',
        tipx:i=>'ganho: +'+api.nf([7.7,4.6,1.5,5.1][i],1)+' pontos'})(api)},
    {name:'Máscara ao vivo', prov:'sim', note:'O procedimento de mascaramento do artigo rodando agora: a cada ciclo, 15% das posições (sem contar [CLS] e [SEP]) são sorteadas; cada uma vira <b>[MASK]</b> (80%), um <b>token aleatório</b> (10%) ou fica <b>igual</b> (10%). Embaixo, as proporções acumuladas convergem para 80/10/10 (os contadores somam também 40 sequências sorteadas fora da tela a cada ciclo). Passe o mouse nas fichas.',
      fn: api => {
        const {ctx, W, H} = api, r = api.rng(7);
        const words = ['[CLS]','o','gato','preto','dorme','no','sofá','da','sala','[SEP]','ele','sonha','com','peixes','frescos','[SEP]'];
        const SPEC = new Set([0,9,15]), cand = words.map((_,i)=>i).filter(i=>!SPEC.has(i));
        const VOC = ['mesa','rio','azul','correu','livro','sol','verde','casa','trem','nuvem'];
        const nPick = Math.max(1, Math.round(words.length*.15));
        const CAT = ['[MASK]','token aleatório','token original'], COL = [DL.SER[3], DL.SER[1], DL.SER[2]];
        let cnt = [0,0,0], seqs = 0, cur = [], t0 = api.now(), cyc = -1;
        function sample(){ const pool = cand.slice(); const out = [];
          for (let q=0;q<nPick;q++){ const k = Math.floor(r()*pool.length); const i = pool.splice(k,1)[0]; const u = r();
            const c = u<.8 ? 0 : u<.9 ? 1 : 2; out.push({i, c, w: c===0?'[MASK]':c===1?VOC[Math.floor(r()*VOC.length)]:words[i]}); cnt[c]++; }
          seqs++; return out; }
        const cols = 8, pad = 14, cw = (W-pad*2-(cols-1)*6)/cols, ch = 24, y0 = 8;
        const chip = i => ({x: pad+(i%cols)*(cw+6), y: y0+Math.floor(i/cols)*(ch+22)});
        const F = {x0: 118, x1: W-58, y0: y0+2*(ch+22)+26};
        const gap = 8, bh = Math.max(10, Math.min(20, (H-F.y0-6-2*gap)/3));
        api.legend(CAT.map((n,i)=>({name:n, col:COL[i]})).concat([{name:'esperado (80/10/10)', col:DL.TOK.t2, type:'dash'}]));
        let hov = null;
        function table(){ const tot = cnt[0]+cnt[1]+cnt[2]||1; api.table(['Substituição','posições','observado','esperado'], CAT.map((n,i)=>[n, String(cnt[i]), api.nf(100*cnt[i]/tot,1)+'%', ['80%','10%','10%'][i]])); }
        function draw(){
          const t = api.now(), c = Math.floor((t-t0)/1700);
          if (c!==cyc){ cyc = c; cur = sample(); for (let q=0;q<40;q++) sample(); table(); }
          const ph = api.ease(((t-t0)%1700)/420);
          api.clear();
          words.forEach((w,i)=>{ const {x,y} = chip(i), p = cur.find(o=>o.i===i);
            ctx.save(); ctx.lineWidth = p?2:1; ctx.strokeStyle = p?COL[p.c]:DL.TOK.axis; ctx.fillStyle = p&&p.c===0 ? DL.SER[3] : '#fff';
            if (p) ctx.globalAlpha = .35+.65*ph; ctx.beginPath(); ctx.roundRect(x+.5,y+.5,cw-1,ch-1,5); ctx.fill(); ctx.stroke(); ctx.restore();
            api.text(p?p.w:w, x+cw/2, y+ch/2+4, {align:'center', size:11, mono:true, col: p&&p.c===0 ? '#fff' : SPEC.has(i)?DL.TOK.t3:DL.TOK.t1, weight:p?700:500});
            if (p) api.text('alvo: '+w, x+cw/2, y+ch+12, {align:'center', size:10, col:DL.TOK.t2, weight:600});
            if (hov===i){ ctx.strokeStyle = DL.TOK.t1; ctx.lineWidth = 1.5; ctx.strokeRect(x-1.5,y-1.5,cw+3,ch+3); } });
          const tot = cnt[0]+cnt[1]+cnt[2]||1, sc = v=>F.x0+(F.x1-F.x0)*v;
          api.text(`${api.nf(seqs,0).replace(/\s/g,'.')} sequências · ${api.nf(tot,0).replace(/\s/g,'.')} posições previstas`, W-pad, F.y0-9, {align:'right', size:10.5, col:DL.TOK.t2, weight:600});
          ctx.strokeStyle = DL.TOK.axis; ctx.beginPath(); ctx.moveTo(F.x0+.5, F.y0-4); ctx.lineTo(F.x0+.5, F.y0+3*(bh+gap)-gap+4); ctx.stroke();
          CAT.forEach((n,i)=>{ const y = F.y0+i*(bh+gap), v = cnt[i]/tot;
            api.text(n, F.x0-8, y+bh/2+4, {align:'right', size:11, col:DL.TOK.t1, weight:600});
            api.rbar(F.x0, y, Math.max(1,(F.x1-F.x0)*v), bh, COL[i], true);
            api.text(api.nf(100*v,1)+'%', sc(v)+6, y+bh/2+4, {size:10.5, col:DL.TOK.t1, weight:700});
            const e = [.8,.1,.1][i]; ctx.save(); ctx.strokeStyle = DL.TOK.t2; ctx.setLineDash([3,3]); ctx.beginPath(); ctx.moveTo(sc(e)+.5, y-4); ctx.lineTo(sc(e)+.5, y+bh+4); ctx.stroke(); ctx.restore(); });
          return true;
        }
        api.loop(draw);
        api.hover((x,y)=>{ hov = null; if (x==null){ api.untip(); return; }
          words.forEach((w,i)=>{ const c = chip(i); if (x>=c.x&&x<=c.x+cw&&y>=c.y&&y<=c.y+ch) hov = i; });
          if (hov==null){ api.untip(); return; }
          const p = cur.find(o=>o.i===hov);
          api.tip(`<b>posição ${hov}: “${words[hov]}”</b><br>`+(SPEC.has(hov)?'token especial: nunca mascarado':p?`entra como <b>${p.w}</b> · ${CAT[p.c]}<br>a perda pede “${words[hov]}”`:'não sorteada: fora da perda neste ciclo'), x, y); });
        return {};
      }},
    {name:'Parâmetros BASE × LARGE', prov:'calc', note:'Contagem exata a partir das dimensões: vocabulário de 30 522 sub-palavras (o arquivo publicado), 512 posições, 2 segmentos; por bloco, atenção 4(H² + H), feed-forward 8H² + 5H e duas LayerNorms; mais o pooler do [CLS]. Dá 109,5 M e 335,1 M — o artigo arredonda para 110 M e 340 M. As cabeças de pré-treino (MLM, NSP) não entram. Quase todo o crescimento está nos blocos, que escalam com L·H².',
      fn: api => {
        const {ctx, W, H} = api, V = 30522, P = 512, S = 2;
        const comp = (L,h)=>[(V+P+S)*h+2*h, L*4*(h*h+h), L*(8*h*h+5*h), L*4*h + h*h+h];
        const ROWS = [['BASE','L = 12 · H = 768',comp(12,768),110],['LARGE','L = 24 · H = 1024',comp(24,1024),340]];
        const NM = ['Embeddings','Atenção (Q, K, V, saída)','Feed-forward','LayerNorm + pooler'], COL = [DL.SER[0],DL.SER[1],DL.SER[2],DL.SER[5]];
        api.legend(NM.map((n,i)=>({name:n, col:COL[i]})));
        const M = v=>api.nf(v/1e6,1)+' M';
        api.table(['Modelo', ...NM, 'Total (cálculo)', 'Artigo'], ROWS.map(r=>[r[0], ...r[2].map(M), M(r[2].reduce((a,b)=>a+b,0)), r[3]+' M']));
        const F = api.frame({l:92, r:70, t:24, b:40, xmin:0, xmax:360e6, ymin:0, ymax:1, yticks:false, grid:false, xgrid:true, xt:[0,100e6,200e6,300e6], xf:v=>(v/1e6)+' M', xl:'parâmetros'});
        const band = (F.y1-F.y0)/2, bh = Math.min(46, band*.5), t0 = api.now(), geo = []; let hv = null;
        function draw(){
          const p = api.easeIO((api.now()-t0)/1800); api.clear(); F.draw(); geo.length = 0;
          ROWS.forEach((r,ri)=>{ const yc = F.y0+band*ri+band/2, y = yc-bh/2; let acc = 0;
            api.text(r[0], F.x0-10, yc-2, {align:'right', size:12, col:DL.TOK.t1, weight:700});
            api.text(r[1], F.x0-10, yc+13, {align:'right', size:10, col:DL.TOK.t2});
            r[2].forEach((v,i)=>{ const x = F.X(acc*p), w = F.X((acc+v)*p)-x; ctx.globalAlpha = hv&&hv.ri===ri&&hv.i!==i?.45:1; ctx.fillStyle = COL[i]; ctx.fillRect(x, y, Math.max(0,w-1), bh); ctx.globalAlpha = 1; geo.push({ri,i,x,y,w,h:bh,v,tot:r[2].reduce((a,b)=>a+b,0)}); acc += v; });
            api.text(M(acc*p), F.X(acc*p)+6, yc+4, {size:11, col:DL.TOK.t1, weight:700}); });
          if (hv){ ctx.strokeStyle = DL.TOK.t1; ctx.lineWidth = 1.5; ctx.strokeRect(hv.x+.5, hv.y+.5, Math.max(1,hv.w-2), hv.h-1); }
          return p<1;
        }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null){ hv = null; draw(); return; } hv = geo.find(g=>x>=g.x&&x<=g.x+g.w&&y>=g.y&&y<=g.y+g.h)||null; draw();
          if (hv) api.tip(`<b>${ROWS[hv.ri][0]} · ${NM[hv.i]}</b><br>${M(hv.v)} (${api.nf(100*hv.v/hv.tot,1)}% do total)`, x, y); else api.untip(); });
        return {};
      }}
  ],
  cards:{
    oque:'Pilha de encoders do Transformer pré-treinada sem rótulos com duas tarefas — <b>modelo de linguagem mascarado</b> (MLM) e <b>previsão da próxima frase</b> (NSP) — e depois ajustada a cada tarefa com uma única camada nova.',
    intuicao:'Esconda palavras de um texto e peça para adivinhá-las usando o contexto dos dois lados: para acertar, o modelo precisa aprender sintaxe, sentido e um pouco de conhecimento de mundo. Essa representação serve de ponto de partida para quase qualquer tarefa de compreensão.',
    quando:'Classificação de textos, sentimento, inferência textual, reconhecimento de entidades, busca semântica e resposta extrativa a perguntas: tarefas de <b>compreensão</b>, não de geração.',
    limite:'Não gera texto naturalmente (não é autorregressivo); o [MASK] nunca aparece no uso real; contexto limitado a 512 tokens; o RoBERTa mostrou depois que o NSP pode ser removido sem perda e que o BERT estava subtreinado.',
    custo:'BASE ≈ 110 M de parâmetros, LARGE ≈ 340 M. Pré-treino em BooksCorpus (800 M de palavras) e Wikipédia em inglês (2,5 bi): 1 milhão de passos de 128 mil tokens, 4 dias em 16 chips TPU (BASE) ou 64 (LARGE).'
  },
  refs:[
    {k:'paper', t:'Devlin, J.; Chang, M.-W.; Lee, K.; Toutanova, K. (2019). BERT: Pre-training of deep bidirectional transformers for language understanding. NAACL-HLT 2019, 4171–4186. arXiv:1810.04805.', u:'https://doi.org/10.18653/v1/N19-1423'},
    {k:'paper', t:'Liu, Y.; Ott, M.; Goyal, N. et al. (2019). RoBERTa: A robustly optimized BERT pretraining approach. arXiv:1907.11692.', u:'https://arxiv.org/abs/1907.11692'},
    {k:'paper', t:'Hendrycks, D.; Gimpel, K. (2016). Gaussian error linear units (GELUs). arXiv:1606.08415.', u:'https://arxiv.org/abs/1606.08415'},
    {k:'read', t:'Alammar, J. (2018). The Illustrated BERT, ELMo, and co.', u:'https://jalammar.github.io/illustrated-bert/'},
    {k:'soft', t:'google-research/bert — código e pesos originais (TensorFlow).', u:'https://github.com/google-research/bert'}
  ],
  books:[['tunstall','Caps. 2–4 e 7 — classificação, anatomia do Transformer, NER e perguntas'],['alammar','Caps. 4 e 11 — classificação e ajuste fino de modelos de representação'],['prince','Cap. 12 — Transformers'],['bishop','Cap. 12 — Transformers'],['d2l','Natural Language Processing: Pretraining (BERT)']]
});
})();
