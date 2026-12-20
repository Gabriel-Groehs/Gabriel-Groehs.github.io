/* FinBERT — Araci (2019), arXiv:1908.10063. Números conferidos no PDF: TRC2-financial (46 143 documentos, 29 M palavras, ~400 mil frases),
   Financial PhraseBank (4 845 frases; 2 262 com 100% de concordância), hiperparâmetros da seção 4.5 (dropout 0,1, warm-up 0,2, 64 tokens,
   taxa 2e-5, lote 64, 6 épocas, taxa de discriminação 0,85, uma camada descongelada a cada terço de época) e Tabelas 2, 3, 4 e 5.
   O painel “sinal de crédito” é aplicação bancária ilustrativa (manchetes e índice inventados), não resultado do artigo. */
(function(){
const nf = (v,d=2) => v.toFixed(d).replace('.',',');
const TH = .85, ETA = 2e-5;                                   /* taxa de discriminação e taxa do classificador (seção 4.5) */
const ROWS = 13, GX = 832, GY = 314, RH = 15;                 /* painel de ajuste fino: classificador + 12 camadas */
const SIDX = [.18,.22,.15,.20,.12,.05,-.02,-.10,-.18,-.31,-.38,-.42];   /* índice semanal ilustrativo */
const SX = i => 684 + i*22, SY = v => 152 - v*100;
/* partículas das setas nascem em (0,0) até o primeiro quadro: estaciona-as no início do traço para a câmera não enquadrar a origem */
const PARK = svg => svg.querySelectorAll('.ed').forEach(g=>{ const p = g.querySelector('path.ln'), cs = g.querySelectorAll('.pt'); if (!p || !cs.length || cs[0].hasAttribute('cx')) return; const q = p.getPointAtLength(0); cs.forEach(c=>{ c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); }); });

DL.model({
  id:'finbert', name:'FinBERT', full:'BERT adaptado ao domínio financeiro para análise de sentimento', year:2019,
  authors:'Dogu Tan Araci', venue:'arXiv:1908.10063 · Universidade de Amsterdã',
  fam:'tf', tipo:'sup', apps:['nlp'], parent:'bert',
  summary:'Um BERT que leu notícias financeiras antes de aprender sentimento: continua o pré-treino em textos da Reuters e depois classifica cada frase como positiva, negativa ou neutra, com 97% de acerto nas frases claras.',
  diaTitle:'pré-treino geral, pré-treino financeiro, cabeça de sentimento e ajuste fino gradual',
  vb:'0 0 960 560',
  legend:['box','edge'],
  diagram: D => {
    const B = (x,y,n) => `<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const hbar = (x,y,w,h,op,o) => `<rect class="grx" x="${x}" y="${y}" width="${Math.max(1.5,w).toFixed(1)}" height="${h}" rx="2" fill="var(--bc)" fill-opacity="${op}" ${D.dat(o)}/>`;
    let s = '';
    /* ---------- 0 · BERT-base de partida ---------- */
    s += D.plate({x:16,y:16,w:280,h:250,label:'PRÉ-TREINO GERAL',s:0,n:0,hot:[0]});
    s += D.box({x:30,y:40,w:252,h:42,t:'BookCorpus + Wikipédia',sub:'3,5 bilhões de palavras · inglês',fs:13,s:0,n:0});
    s += D.edge([[156,82],[156,100]],{s:0,n:0});
    s += D.box({x:30,y:100,w:252,h:42,t:'BERT-base',sub:'MLM + NSP · pesos públicos',c:'dark',fs:13.5,s:0,n:0,badge:false});
    s += D.txt(40,172,'L = 12 camadas',{c:'tmb',a:'start',s:0,n:0,hot:[0]}) + D.txt(176,172,'H = 768',{c:'tmb',a:'start',s:0,n:0,hot:[0]});
    s += D.txt(40,196,'A = 12 cabeças',{c:'tmb',a:'start',s:0,n:0,hot:[0]}) + D.txt(176,196,'110 M parâm.',{c:'tmb',a:'start',s:0,n:0,hot:[0]});
    s += D.txt(156,224,'vocabulário WordPiece de 30 mil',{c:'t2',s:0,n:0,size:11});
    s += D.txt(156,246,'dₖ = H / A = 768 / 12 = 64',{c:'tm',s:0,n:0,size:11});
    /* ---------- 1 · pré-treino no domínio financeiro ---------- */
    s += D.plate({x:16,y:282,w:280,h:262,label:'PRÉ-TREINO FINANCEIRO',s:1,n:1,hot:[1]});
    s += D.box({x:30,y:304,w:252,h:42,t:'TRC2-financial · Reuters',sub:'46 143 docs · 29 M palavras',fs:13,s:1,n:1});
    s += D.txt(156,366,'notícias de 2008–2010 · ~400 mil frases',{c:'t2',s:1,n:1,size:11});
    s += D.txt(30,390,'MLM NO DOMÍNIO',{c:'tk',a:'start',s:1,n:1,size:10});
    s += D.tokens({x:31,y:398,words:['bank','[MASK]','its','dividend'],w:58,h:22,gap:6,mask:[1],s:1,n:1});
    [['cut',.61],['raised',.24],['paid',.09]].forEach(([w,p],r)=>{ const y = 434+r*20;
      s += D.txt(88,y+9,w,{c:'tm',a:'end',s:1,n:1,size:11}) + hbar(94,y,p*150,12,r?.42:.9,{s:1,n:1}) + D.txt(100+p*150,y+10,nf(p),{c:'tm',a:'start',s:1,n:1,size:10.5}); });
    s += D.txt(156,510,'P(x₂ | contexto financeiro)',{c:'tmb',s:1,n:1,hot:[1],size:11.5});
    s += D.txt(156,532,'mesma perda do BERT, agora com jargão',{c:'t2',s:1,n:1,size:10.5});
    s += D.edge([[282,318],[330,318]],{s:1,n:1,label:'pesos',lx:306,ly:311});
    /* ---------- 2 · frase, embeddings e encoder ---------- */
    const cx = i => 346 + i*54;
    s += D.tokens({x:322,y:508,words:['[CLS]','net','profit','fell','sharply','[SEP]'],w:48,h:22,gap:6,s:2,n:2});
    s += D.txt(481,550,'“net profit fell sharply” · WordPiece, ≤ 64 tokens',{c:'t2',s:2,n:2,size:10.5});
    for (let i=0;i<6;i++) s += D.edge([[cx(i),508],[cx(i),490]],{s:2,n:2,flow:false});
    s += D.box({x:322,y:466,w:318,h:24,t:'Embeddings: token + segmento + posição',fs:11.5,s:2,n:2});
    s += D.edge([[481,466],[481,452]],{s:2,n:2});
    for (let i=0;i<12;i++) s += D.box({x:330,y:210+i*20,w:302,h:16,t:i===0?'camada 12 · autoatenção + FFN':i===11?'camada 1':'Trm',fs:10.5,rx:4,s:2,n:2,badge:false});
    for (let i=0;i<6;i++) s += D.edge([[cx(i),210],[cx(i),192]],{s:2,n:2,hot:i===0?[2,3]:[2],flow:i===0?1:false});
    s += D.tokens({x:322,y:168,words:['C','T₁','T₂','T₃','T₄','T₅'],w:48,h:22,gap:6,s:2,n:2,hotf:i=>i===0?[2,3]:[2]});
    /* ---------- 3 · cabeça de sentimento ---------- */
    s += D.edge([[346,168],[346,148]],{s:3,n:3});
    s += D.box({x:322,y:104,w:142,h:44,t:'Dense + softmax',sub:'W ∈ ℝ³ˣ⁷⁶⁸ (nova)',fs:12.5,s:3,n:3});
    s += D.edge([[464,126],[484,126]],{s:3,n:3});
    s += D.txt(322,34,'3 classes · 3 × 768 + 3 = 2 307 pesos novos',{c:'t2',a:'start',s:3,n:3,hot:[3],size:11});
    s += D.txt(490,64,'P(classe | frase)',{c:'tmb',a:'start',s:3,n:3,hot:[3],size:11.5});
    [['negativo',.94],['neutro',.05],['positivo',.01]].forEach(([w,p],r)=>{ const y = 78+r*20;
      s += D.txt(546,y+10,w,{c:'tm',a:'end',s:3,n:3,size:11}) + hbar(552,y,p*60,12,r?.42:.9,{s:3,n:3}) + D.txt(558+p*60,y+10,nf(p),{c:'tm',a:'start',s:3,n:3,size:10.5}); });
    /* ---------- 4 · ajuste fino discriminativo + descongelamento gradual ---------- */
    s += D.plate({x:660,y:282,w:284,h:262,label:'AJUSTE FINO · 6 ÉPOCAS',s:4,n:4,hot:[4]});
    s += D.edge([[632,378],[668,378]],{s:4,n:4,dash:true});
    s += D.txt(704,306,'ηₗ POR CAMADA',{c:'tk',a:'start',s:4,n:4,size:10}) + D.txt(830,306,'DESCONGELA',{c:'tk',a:'start',s:4,n:4,size:10});
    for (let r=0;r<ROWS;r++){ const y = GY+r*RH;
      s += D.txt(698,y+10,r===0?'cls':String(13-r),{c:'tm',a:'end',s:4,n:4,size:10.5});
      s += hbar(704,y,112*Math.pow(TH,r),11,.85,{s:4,n:4});
      for (let c=0;c<13;c++) s += `<rect class="ufz" data-r="${r}" data-c="${c}" x="${GX+c*8}" y="${y}" width="7" height="11" rx="1.5" fill="var(--bc)" fill-opacity="${c>=r?.85:.1}" ${D.dat({s:4,n:4})}/>`;
    }
    s += D.txt(802,526,'ηₗ₋₁ = 0,85·ηₗ : 2,0·10⁻⁵ → 2,8·10⁻⁶',{c:'t2',s:4,n:4,hot:[4],size:10.5});
    s += D.txt(802,540,'coluna = 1/3 de época · apagado = congelado',{c:'t2',s:4,n:4,size:10.5});
    s += B(660,282,4);
    /* ---------- 5 · sinal de crédito por emissor (aplicação) ---------- */
    s += D.plate({x:660,y:16,w:284,h:250,label:'SINAL DE CRÉDITO',s:5,n:5,hot:[5]});
    s += D.edge([[620,86],[652,86],[652,52],[668,52]],{s:5,n:5});
    [['“profit falls 40%”','neg 0,91'],['“rating cut to BB”','neg 0,88'],['“wins R$ 2 bn deal”','pos 0,83']].forEach(([h,p],r)=>{ const y = 56+r*20;
      s += D.txt(674,y,h,{c:'tm',a:'start',s:5,n:5,size:11}) + D.txt(932,y,p,{c:'tmb',a:'end',s:5,n:5,hot:[5],size:11}); });
    s += D.txt(674,126,'sₜ semanal do emissor',{c:'t2',a:'start',s:5,n:5,size:10.5});
    s += `<line x1="680" y1="${SY(0)}" x2="934" y2="${SY(0)}" stroke="#9aa7b5" stroke-width="1" ${D.dat({s:5,n:5,hot:[]})}/>`;
    s += `<line x1="680" y1="${SY(-.3)}" x2="934" y2="${SY(-.3)}" stroke="#c2416b" stroke-width="1.2" stroke-dasharray="4 3" ${D.dat({s:5,n:5,hot:[]})}/>`;
    s += D.txt(934,SY(-.3)-4,'limite −0,30',{c:'t2',a:'end',s:5,n:5,size:10});
    s += D.curve('M'+SIDX.map((v,i)=>`${SX(i)} ${SY(v).toFixed(1)}`).join(' L'),{s:5,n:5,hot:[5],w:2.2});
    s += `<circle cx="${SX(10)}" cy="${SY(SIDX[10])}" r="4" fill="var(--bc)" ${D.dat({s:5,n:5})}/><circle cx="${SX(11)}" cy="${SY(SIDX[11])}" r="4" fill="var(--bc)" ${D.dat({s:5,n:5})}/>`;
    s += D.edge([[SX(11),SY(SIDX[11])+6],[SX(11),214]],{s:5,n:5});
    s += D.box({x:674,y:214,w:256,h:40,t:'alerta → watchlist',sub:'revisão de rating · ajuste de PD',fs:12.5,s:5,n:5});
    return s;
  },
  tick:(t,k,svg)=>{
    if (k!==4) return;
    const cur = Math.floor((t/520) % 17);                     /* colunas reveladas: 0…13, pausa no fim */
    svg.querySelectorAll('rect.ufz').forEach(r=>{ const rr = +r.dataset.r, c = +r.dataset.c; r.setAttribute('fill-opacity', c>=rr && c<=cur ? '.85' : '.1'); });
  },
  onStep:(k,svg)=>{ PARK(svg); if (k===4) return; svg.querySelectorAll('rect.ufz').forEach(r=>{ r.setAttribute('fill-opacity', +r.dataset.c >= +r.dataset.r ? '.85' : '.1'); }); },
  steps:[
    {t:'BERT-base de partida', d:'$L{=}12,\\ H{=}768,\\ A{=}12$', cap:'O FinBERT não nasce do zero: parte do <b>BERT-base</b> do Google, pré-treinado em BookCorpus e Wikipédia (mais de 3,5 bilhões de palavras). São 12 camadas encoder, largura 768, 12 cabeças e 110 milhões de parâmetros.',
      sym:[['L,\\,H,\\,A','camadas, largura, cabeças'],['d_k','dimensão por cabeça']], ex:'d_k=H/A=768/12=64'},
    {t:'Domínio financeiro', d:'MLM no TRC2-financial', cap:'O modelo continua o pré-treino de linguagem mascarada (MLM) no <b>TRC2-financial</b>: 46 143 notícias da Reuters, com 29 milhões de palavras. Assim o jargão de finanças entra nos pesos antes de qualquer rótulo. No artigo, o ganho dessa etapa foi pequeno (acurácia de 0,85 para 0,86), porque o BERT genérico já ia bem.',
      sym:[['\\mathcal{M}','posições mascaradas'],['\\tilde x','frase corrompida']], ex:'-\\log P(\\text{cut}\\mid\\tilde x)=-\\log0{,}61\\approx0{,}49'},
    {t:'Frase e [CLS]', d:'até 64 tokens', cap:'Cada frase de notícia vira sub-palavras WordPiece, com <b>[CLS]</b> no início e no máximo 64 tokens. As 12 camadas de autoatenção bidirecional dão um vetor por token, e o vetor C do [CLS] resume a frase inteira. O artigo testou cada camada, e a última foi a melhor (acurácia 0,86 contra 0,76 da primeira).',
      sym:[['C\\in\\mathbb{R}^{768}','vetor do [CLS]'],['T_i','vetor do token i']], ex:'64\\times64=4\\,096\\ \\text{pares de atenção por cabeça}'},
    {t:'Cabeça de sentimento', d:'$\\mathrm{softmax}(CW^\\top)$', cap:'Uma camada densa nova sobre C dá três escores; a softmax os converte em P(positivo), P(negativo) e P(neutro). A perda é a entropia cruzada, com peso maior nas classes raras (59% das frases são neutras). O treino usa o <b>Financial PhraseBank</b>, com 4 845 frases rotuladas por 16 especialistas em finanças.',
      sym:[['W\\in\\mathbb{R}^{3\\times768}','classificador novo'],['w_c','peso da classe c']], ex:'f_c=25\\%\\Rightarrow w_c=1/\\sqrt{0{,}25}=2'},
    {t:'Ajuste fino gradual', d:'$\\eta_{l-1}=0{,}85\\,\\eta_l$', cap:'Para não apagar o que já aprendeu (esquecimento catastrófico), as camadas de baixo recebem taxas menores e o treino começa só com o classificador livre. A cada terço de época, mais uma camada é descongelada, de cima para baixo. No artigo, o descongelamento gradual foi a técnica que mais ajudou (Tabela 5).',
      sym:[['\\theta=0{,}85','taxa de discriminação'],['\\eta_l','taxa de aprendizado da camada l']], ex:'\\eta_1=2\\cdot10^{-5}\\times0{,}85^{12}\\approx2{,}8\\cdot10^{-6}', ms:5600},
    {t:'Sinal de crédito', d:'índice por emissor', cap:'Na carteira, cada notícia ou fato relevante de um emissor vira P(neg) e P(pos), e a média semanal forma um índice de sentimento. Uma queda abaixo do limite aciona revisão de rating, watchlist ou ajuste qualitativo de PD. É um uso ilustrativo, não testado no artigo, e o índice complementa o modelo de risco sem substituí-lo.',
      sym:[['s_t','índice da semana t'],['n_t','frases da semana']], ex:'s=\\tfrac{1}{3}(-0{,}91-0{,}88+0{,}83)=-0{,}32<-0{,}30'}
  ],
  fm:[
    {n:0, tex:'H^{(l)}=\\operatorname{Trm}\\big(H^{(l-1)}\\big),\\quad l=1,\\dots,12', lbl:'BERT-base: pilha de 12 blocos encoder (H = 768)'},
    {n:1, tex:'\\mathcal{L}_{\\text{MLM}}=-\\sum_{i\\in\\mathcal{M}}\\log P\\big(x_i\\mid\\tilde x\\big)', lbl:'mesma perda do BERT, agora no corpus TRC2-financial'},
    {n:2, tex:'C=H^{(12)}_{[\\text{CLS}]}\\in\\mathbb{R}^{768}', lbl:'vetor do [CLS] na última camada'},
    {n:3, tex:'P(c\\mid x)=\\operatorname{softmax}\\big(CW^{\\top}+b\\big)', lbl:'cabeça densa com 3 classes'},
    {n:3, tex:'\\mathcal{L}=-\\sum_c w_c\\,y_c\\log P(c\\mid x),\\;\\; w_c=\\tfrac{1}{\\sqrt{f_c}}', lbl:'entropia cruzada ponderada pela frequência da classe'},
    {n:4, tex:'\\eta_{l-1}=\\theta\\,\\eta_l,\\qquad \\theta=0{,}85', lbl:'ajuste fino discriminativo (Howard e Ruder, 2018)'},
    {n:5, tex:'s_t=\\frac{1}{n_t}\\sum_{j=1}^{n_t}\\big(P_j(\\text{pos})-P_j(\\text{neg})\\big)', lbl:'índice de sentimento do emissor (aplicação ilustrativa)'}
  ],
  charts:[
    {name:'Financial PhraseBank', prov:'paper', note:'Acurácia no Financial PhraseBank, Tabela 2 de Araci (2019). O FinBERT lidera: 0,86 em todas as 4 845 frases e 0,97 nas 2 262 frases com 100% de concordância entre anotadores. LSTM, ULMFit e FinBERT foram avaliados por validação cruzada de 10 dobras; LPS, HSC e FinSSLX vêm dos artigos originais (o FinSSLX não reporta o conjunto completo).',
      fn: api => DL.C.bars({cats:['LSTM (GloVe)','LSTM + ELMo','ULMFit','LPS','HSC','FinSSLX','FinBERT'],
        series:[{name:'todas as frases', vals:[.71,.75,.83,.71,.71,null,.86]},{name:'100% de concordância', vals:[.81,.84,.93,.79,.83,.91,.97]}],
        min:0, max:1, dec:2, hl:[6], labelAll:true, xl:'acurácia (maior é melhor)', catHead:'Modelo', axf:v=>api.nf(v,1)})(api)},
    {name:'Estratégias de ajuste', prov:'paper', note:'Tabela 5 de Araci (2019), validação cruzada de 10 dobras: STL = taxa triangular inclinada, GU = descongelamento gradual, DFT = ajuste fino discriminativo. O descongelamento gradual é o que mais ajuda; as três juntas dão a menor perda (0,37) e a maior acurácia (0,86).',
      fn: api => DL.C.bars({cats:['nenhuma','STL','STL + GU','STL + DFT','as três'],
        series:[{name:'acurácia', vals:[.83,.81,.86,.79,.86]},{name:'F1 macro', vals:[.83,.82,.86,.79,.84]}],
        min:0, max:1, dec:2, hl:[2,4], labelAll:true, xl:'métrica no teste', catHead:'Estratégia', axf:v=>api.nf(v,1)})(api)},
    {name:'Taxa por camada', prov:'calc', note:'Taxa de aprendizado de cada camada no ajuste fino discriminativo: o classificador recebe 2 × 10⁻⁵ e cada camada abaixo recebe 0,85 vezes a de cima, como na seção 4.5 do artigo. A camada 1 treina com só 14% da taxa do topo; a coluna “libera em” mostra quando cada camada é descongelada (um terço de época por camada).',
      fn: api => { const cats = ['classificador', ...Array.from({length:12},(_,i)=>'camada '+(12-i))];
        const v = cats.map((_,r)=>ETA*Math.pow(TH,r)*1e6);
        const r = DL.C.bars({cats, series:[{name:'η (× 10⁻⁶)', vals:v, col:DL.SER[3]}], min:0, max:22, dec:2, xl:'taxa de aprendizado (× 10⁻⁶)', catHead:'Camada', axf:x=>api.nf(x,0), tipx:i=>'libera em: '+(i===0?'início':api.nf(i/3,2)+' época')})(api);
        api.table(['Camada','η','libera em (épocas)'], cats.map((c,i)=>[c, api.nf(v[i],2)+' × 10⁻⁶', api.nf(i/3,2)]));
        return r; }}
  ],
  cards:{
    oque:'BERT-base com <b>pré-treino adicional</b> em notícias financeiras (TRC2-financial) e uma cabeça de classificação de sentimento ajustada no Financial PhraseBank, com taxas discriminativas e descongelamento gradual.',
    intuicao:'Um analista de crédito lê “lucro caiu 40%” e já sabe que é ruim. O FinBERT ganha esse faro lendo notícias financeiras antes de aprender com frases rotuladas.',
    quando:'Triagem de notícias, fatos relevantes, atas e relatórios; índices de sentimento por emissor para monitoramento de crédito, sinais de alerta precoce e variáveis qualitativas de modelos de PD.',
    limite:'Treinado em inglês e em frases curtas; não faz contas (errou “prejuízo de 0,3 mi contra 2,2 mi” como negativo); confunde neutro com positivo; sentimento é sinal, não causa de default.',
    custo:'110 M de parâmetros; ajuste fino em uma GPU K80 com 3 101 frases de treino, 6 épocas, lotes de 64 e até 64 tokens. Inferência barata, viável em lote diário de notícias.'
  },
  refs:[
    {k:'paper', t:'Araci, D. (2019). FinBERT: Financial sentiment analysis with pre-trained language models. arXiv:1908.10063.', u:'https://arxiv.org/abs/1908.10063'},
    {k:'paper', t:'Malo, P.; Sinha, A.; Korhonen, P.; Wallenius, J.; Takala, P. (2014). Good debt or bad debt: Detecting semantic orientations in economic texts. Journal of the Association for Information Science and Technology, 65(4), 782–796.', u:'https://doi.org/10.1002/asi.23062'},
    {k:'paper', t:'Howard, J.; Ruder, S. (2018). Universal language model fine-tuning for text classification (ULMFiT). ACL 2018. arXiv:1801.06146.', u:'https://arxiv.org/abs/1801.06146'},
    {k:'paper', t:'Devlin, J.; Chang, M.-W.; Lee, K.; Toutanova, K. (2019). BERT: Pre-training of deep bidirectional transformers for language understanding. NAACL-HLT 2019. arXiv:1810.04805.', u:'https://arxiv.org/abs/1810.04805'},
    {k:'soft', t:'ProsusAI/finBERT — código e pesos do FinBERT.', u:'https://github.com/ProsusAI/finBERT'}
  ],
  books:[['tunstall','Classificação de texto e ajuste fino de encoders'],['alammar','Classificação de texto com modelos de representação']]
});
})();
