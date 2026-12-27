/* Limpeza, deduplicação e filtros de qualidade — normalização, dedup exata (hash), MinHash + LSH, perplexidade e funil do corpus.
   MinHash do exemplo: conjuntos de shingles A = {0..9}, A' = {0..8, 10}, B = {4..13}; 16 funções h(x) = (a x + b) mod 31
   (parâmetros fixos abaixo, gerados com random.Random(4)); LSH com b = 4 bandas de r = 4 linhas. Funil: ilustração (sim). */
(function(){
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);
const pc = (v,d=2)=>v.toFixed(d).replace('.',',');
const HS = [[8,9],[4,23],[13,15],[5,2],[3,0],[13,17],[30,9],[26,24],[2,7],[17,17],[12,8],[25,5],[27,3],[9,6],[30,0],[27,20]];
const range = (a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const SA = range(0,9), SA2 = [...range(0,8),10], SB = range(4,13);
const sig = S => HS.map(([a,b])=>Math.min(...S.map(x=>(a*x+b)%31)));
const gA = sig(SA), gA2 = sig(SA2), gB = sig(SB);
const agree = (g,h)=>g.map((v,i)=>v===h[i]);
const mA2 = agree(gA,gA2), mB = agree(gA,gB);
const nA2 = mA2.filter(Boolean).length, nB = mB.filter(Boolean).length;            // 14 e 5 de 16
const bandsOf = m => [0,1,2,3].filter(k=>m.slice(4*k,4*k+4).every(Boolean)).length; // 2 e 0 de 4
const jac = (X,Y)=>{ const s = new Set(X); const i = Y.filter(x=>s.has(x)).length; return i/(X.length+Y.length-i); };
const J2 = jac(SA,SA2), JB = jac(SA,SB);                                            // 0,82 e 0,43
const P = (s,b,r)=>1-Math.pow(1-Math.pow(s,r),b);
const FUN = [['bruto',10000],['hash',8800],['LSH',7900],['teste',7800],['filtro',6500]];
const LP = [1.2,.8,2.3,.5,1.0], MEAN = LP.reduce((a,b)=>a+b,0)/LP.length, PPL = Math.exp(MEAN);   // 1,16 e 3,19
const fk = v => (v>=1000? pc(v/1000,v%1000===0?0:1)+'k' : String(v));

DL.model({
  id:'cleaning', name:'Limpeza e deduplicação', full:'Normalização, hash exato, MinHash + LSH, filtros de qualidade e perplexidade',
  authors:'Lee et al. (2022); Broder (1997); Wenzek et al. (2020)', venue:'ACL 2022 (deduplicação); CCNet, LREC 2020',
  fam:'dados', tipo:'sup', apps:['nlp','gen'],
  summary:'Dados duplicados ou ruidosos fazem o RAG repetir trechos e o fine-tuning memorizar. Limpeza, hash exato, MinHash com LSH e filtros de qualidade enxugam o corpus antes de tudo.',
  diaTitle:'limpeza → hash → MinHash + LSH → filtros → corpus curado',
  vb:'0 0 960 580',
  legend:['box','ten','edge'],
  diagram: D => {
    const E = edgeOf;
    const Ed = edgeOf(D);
    const hashes = ['a3f1','7c09','a3f1','e512','7c09'];
    const seen = new Set(); const keep = hashes.map(h=>{ const k = !seen.has(h); seen.add(h); return k; });
    const sx = s => 60+260*s, sy = p => 520-170*p;
    const curve = (b,r)=>'M'+range(0,50).map(i=>{ const s = i/50; return sx(s).toFixed(1)+' '+sy(P(s,b,r)).toFixed(1); }).join(' L');
    const cmp = (m,g)=>(i,j)=>{ const k = i*4+j; return g===null ? .5 : (m[k]?.92:.1); };
    return `
    <!-- 0: normalização -->
    ${D.plate({x:16,y:30,w:300,h:260,label:'NORMALIZAÇÃO',s:0,n:0,hot:[0]})}
    ${D.box({x:32,y:56,w:268,h:40,t:'<p>Olá   mundo https://x.co/a</p>'.replace(/</g,'&lt;').replace(/>/g,'&gt;'),sub:'bruto · 33 caracteres',fs:11.5,s:0,n:0,c:'soft'})}
    ${Ed([[166,96],[166,114]],{s:0,n:0})}
    ${['HTML','URL','emoji','espaços'].map((t,i)=>D.box({x:32+i*68,y:116,w:62,h:26,t:t,fs:11,s:0,n:0,badge:false})).join('')}
    ${Ed([[166,142],[166,160]],{s:0,n:0})}
    ${D.box({x:32,y:162,w:268,h:40,t:'Olá mundo',sub:'limpo · 9 caracteres',fs:13,s:0,n:0,badge:false,c:'dark'})}
    ${D.txt(166,236,'texto limpo melhora os embeddings',{c:'t2',s:0,n:0,hot:[0]})}
    ${D.txt(166,258,'sem HTML, URL, emoji ou espaço extra',{c:'t2',s:0,n:0,hot:[0],size:10.5})}
    <!-- 1: dedup exata -->
    ${Ed([[316,160],[336,160]],{s:1,n:1})}
    ${D.plate({x:336,y:30,w:280,h:260,label:'DEDUP EXATA · HASH',s:1,n:1,hot:[1]})}
    ${hashes.map((h,i)=>D.box({x:352,y:50+i*34,w:130,h:28,t:'doc '+(i+1)+' · '+h,fs:12,s:1,n:1,badge:i===0,c:keep[i]?'':'ghost'})
      + D.txt(498,69+i*34,keep[i]?'mantém':'descarta',{c:keep[i]?'t2':'tmb',a:'start',s:1,n:1,hot:[1]})).join('')}
    ${D.txt(476,236,'hash = SHA-256(texto limpo)',{c:'t2',s:1,n:1,hot:[1]})}
    ${D.txt(476,262,'2 duplicatas exatas removidas',{c:'tmb',s:1,n:1,hot:[1]})}
    <!-- 2: MinHash -->
    ${Ed([[616,160],[636,160]],{s:2,n:2})}
    ${D.plate({x:636,y:30,w:292,h:260,label:'MINHASH · 16 HASHES',s:2,n:2,hot:[2]})}
    ${D.grid({x:650,y:62,rows:4,cols:4,cell:16,gap:2,s:2,n:2,vals:cmp(mA2,null),badge:false})}
    ${D.grid({x:742,y:62,rows:4,cols:4,cell:16,gap:2,s:2,n:2,vals:cmp(mA2,1),badge:false})}
    ${D.grid({x:834,y:62,rows:4,cols:4,cell:16,gap:2,s:2,n:2,vals:cmp(mB,1),badge:false})}
    ${[['A',685],['A′',777],['B',869]].map(([t,x])=>D.txt(x,154,t,{c:'tmb',s:2,n:2,hot:[2]})).join('')}
    ${D.txt(685,176,'assinatura',{c:'t2',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(685,193,'4 × 4',{c:'t2',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(777,176,'Ĵ = '+nA2+'/16',{c:'tmb',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(777,193,'J = '+pc(J2),{c:'t2',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(869,176,'Ĵ = '+nB+'/16',{c:'tmb',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(869,193,'J = '+pc(JB),{c:'t2',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(782,226,'cada linha = 1 banda de r = 4',{c:'t2',s:2,n:2,hot:[2]})}
    ${D.txt(782,250,'A′: '+bandsOf(mA2)+' de 4 bandas iguais',{c:'tmb',s:2,n:2,hot:[2]})}
    ${D.txt(782,270,'B: '+bandsOf(mB)+' de 4 bandas iguais',{c:'t2',s:2,n:2,hot:[2]})}
    <!-- 3: curva S -->
    ${D.plate({x:16,y:310,w:440,h:250,label:'CURVA S · LSH',s:3,n:3,hot:[3]})}
    ${Ed([[60,520],[332,520]],{s:3,n:3,flow:false})}${Ed([[60,520],[60,340]],{s:3,n:3,flow:false})}
    ${D.curve(curve(16,8),{col:'var(--bc)',c:'dash',s:3,n:3,op:.7})}
    ${D.curve(curve(4,4),{col:'var(--bc)',s:3,n:3,w:3})}
    <line x1="${sx(Math.pow(.25,.25)).toFixed(1)}" y1="520" x2="${sx(Math.pow(.25,.25)).toFixed(1)}" y2="346" stroke="var(--bc)" stroke-width="1.4" stroke-dasharray="4 4" ${D.dat({s:3,n:3})}/>
    <circle cx="${sx(JB).toFixed(1)}" cy="${sy(P(JB,4,4)).toFixed(1)}" r="5" fill="var(--bc)" ${D.dat({s:3,n:3})}/>
    <circle cx="${sx(J2).toFixed(1)}" cy="${sy(P(J2,4,4)).toFixed(1)}" r="5" fill="var(--bc)" ${D.dat({s:3,n:3})}/>
    ${D.txt(sx(JB)-8,sy(P(JB,4,4))-8,'B · '+pc(P(JB,4,4)),{c:'tmb',a:'end',s:3,n:3,hot:[3]})}
    ${D.txt(sx(J2)-10,sy(P(J2,4,4))-10,'A′ · '+pc(P(J2,4,4)),{c:'tmb',a:'end',s:3,n:3,hot:[3]})}
    ${D.txt(60,536,'0',{c:'t2',s:3,n:3,hot:[3]})}${D.txt(190,536,'0,5',{c:'t2',s:3,n:3,hot:[3]})}${D.txt(320,536,'1',{c:'t2',s:3,n:3,hot:[3]})}
    ${D.txt(190,553,'similaridade J',{c:'t2',s:3,n:3,hot:[3]})}
    ${D.txt(48,345,'1',{c:'t2',a:'end',s:3,n:3,hot:[3]})}${D.txt(48,523,'0',{c:'t2',a:'end',s:3,n:3,hot:[3]})}
    ${D.txt(396,376,'limiar',{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.txt(396,394,'(1/b)^(1/r)',{c:'t2',s:3,n:3,hot:[3]})}
    ${D.txt(396,412,'= 0,71',{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.txt(396,452,'linha: b = 4, r = 4',{c:'t2',s:3,n:3,hot:[3],size:10.5})}
    ${D.txt(396,470,'tracejada: b = 16, r = 8',{c:'t2',s:3,n:3,hot:[3],size:10.5})}
    ${D.txt(396,512,'P(s) = 1 − (1 − sʳ)ᵇ',{c:'tmb',s:3,n:3,hot:[3],size:11})}
    <!-- 4: filtros e perplexidade -->
    ${D.plate({x:476,y:310,w:230,h:250,label:'FILTROS DE QUALIDADE',s:4,n:4,hot:[4]})}
    ${['comprimento: 50 a 5 000 car.','símbolos < 30% do texto','idioma = português'].map((t,i)=>D.box({x:492,y:334+i*32,w:198,h:26,t:t,fs:11.5,s:4,n:4,badge:i===0})).join('')}
    ${D.bars({x:502,y:452,w:120,h:36,vals:LP,max:2.4,gap:4,labels:['O','LLM','gera','texto','útil'],vlabels:LP.map(v=>pc(v,1)),s:4,n:4})}
    ${D.txt(666,458,'média '+pc(MEAN),{c:'t2',s:4,n:4,hot:[4]})}
    ${D.txt(666,478,'PPL = '+pc(PPL),{c:'tmb',s:4,n:4,hot:[4]})}
    ${D.txt(591,516,'−log p por token do modelo de referência',{c:'t2',s:4,n:4,hot:[4],size:10})}
    ${D.txt(591,540,'PPL alta = texto estranho',{c:'t2',s:4,n:4,hot:[4]})}
    <!-- 5: funil -->
    ${D.plate({x:718,y:310,w:210,h:250,label:'FUNIL DO CORPUS',s:5,n:5,hot:[5]})}
    ${D.bars({x:734,y:350,w:178,h:116,vals:FUN.map(f=>f[1]),max:10000,gap:6,labels:FUN.map(f=>f[0]),vlabels:FUN.map(f=>fk(f[1])),cols:(i)=>i===4?'var(--bc)':'color-mix(in srgb,var(--bc) 45%,#fff)',op:.95,s:5,n:5})}
    ${D.txt(823,500,'65% do corpus bruto sobrevive',{c:'tmb',s:5,n:5,hot:[5]})}
    ${D.txt(823,520,'descontaminação: −100 docs de testes',{c:'t2',s:5,n:5,hot:[5],size:10.5})}
    ${D.txt(823,540,'números ilustrativos',{c:'t2',s:5,n:5,hot:[5],size:10.5})}
    `;
  },
  steps:[
    {t:'Normalização', d:'sem HTML, URL, emoji', cap:'A limpeza padroniza o texto: remove HTML, URLs, emojis e caracteres não imprimíveis e normaliza os espaços. Aqui 33 caracteres viram 9, e os embeddings saem mais fiéis ao conteúdo.',
      ex:'33\\ \\text{car.}\\to9\\ \\text{car.}'},
    {t:'Dedup exata', d:'hash do texto limpo', cap:'A <b>deduplicação exata</b> calcula o hash do texto limpo e descarta o que repete: é barata e remove a maior parte. Dos 5 documentos do exemplo, 2 repetem um hash e saem.',
      ex:'h(d_3)=h(d_1)\\Rightarrow\\text{descarta }d_3'},
    {t:'MinHash', d:'$\\Pr=J(A,B)$', cap:'Para quase-duplicatas, o <b>MinHash</b> resume cada documento em 16 mínimos de hash. A fração de posições iguais estima a Jaccard: A e A′ concordam em 14 de 16, A e B em apenas 5.',
      ex:'\\hat J(A,A\')=14/16\\approx0{,}88\\ (J=0{,}82)'},
    {t:'LSH e curva S', d:'$1-(1-s^r)^b$', cap:'O <b>LSH</b> divide a assinatura em b = 4 bandas de r = 4 linhas, e quem coincide numa banda vira candidato. A curva em S dá 0,91 para A′ (J = 0,82) e 0,13 para B (J = 0,43).',
      ex:'P(0{,}82)=1-(1-0{,}82^4)^4=0{,}91'},
    {t:'Filtros e PPL', d:'comprimento, idioma, PPL', cap:'Filtros de qualidade completam o quadro: comprimento, proporção de símbolos, idioma e <b>perplexidade</b> sob um modelo de referência. Uma frase com média 1,16 de −log p tem PPL de 3,19.',
      ex:'\\exp(1{,}16)=3{,}19'},
    {t:'Funil do corpus', d:'10k → 6,5k', cap:'Encadeados, hash, LSH, descontaminação contra benchmarks e filtros enxugam 10 000 documentos em 6 500 (valores ilustrativos). Limpeza agressiva demais apaga sinal, então meça cada filtro.',
      ex:'6500/10000=65\\%', ms:5200}
  ],
  fm:[
    {n:0, tex:'\\tilde x=\\operatorname{norm}(x)', lbl:'normalização: sem HTML, URL, emoji; espaços únicos'},
    {n:1, tex:'h(d_i)=h(d_j)\\;\\Rightarrow\\;\\text{descartar }d_j', lbl:'dedup exata: h = SHA-256 do texto limpo'},
    {n:2, tex:'J(A,B)=\\frac{|A\\cap B|}{|A\\cup B|}', lbl:'similaridade de Jaccard dos conjuntos de n-gramas'},
    {n:2, tex:'\\Pr\\big[h_{\\min}(A)=h_{\\min}(B)\\big]=J(A,B)', lbl:'propriedade do MinHash'},
    {n:3, tex:'P(s)=1-\\big(1-s^{\\,r}\\big)^{b}', lbl:'prob. de candidato no LSH (b bandas, r linhas)'},
    {n:4, tex:'\\mathrm{PPL}=\\exp\\Big(\\frac1N\\sum_{i=1}^{N}-\\log p_i\\Big)', lbl:'perplexidade (filtro de qualidade)'},
    {n:5, tex:'R=\\frac{N_{\\text{final}}}{N_{\\text{bruto}}}=\\frac{6\\,500}{10\\,000}', lbl:'fração do corpus que sobrevive'}
  ],
  charts:[
    {name:'Curva S do LSH', prov:'calc', note:'P(s) = 1 − (1 − sʳ)ᵇ para b = 4, r = 4 (o diagrama) e b = 16, r = 8. Ambas têm limiar ≈ 0,71; a de 128 hashes é bem mais íngreme: separa duplicata de não duplicata quase sem erro.',
      fn: api => { const ss = Array.from({length:101},(_,i)=>i/100);
        return DL.C.lines({xmin:0, xmax:1, ymin:0, ymax:1, xl:'similaridade de Jaccard s', yl:'P(candidato)', xt:[0,.2,.4,.6,.8,1], yt:[0,.25,.5,.75,1], xf:v=>String(v).replace('.',','), yf:v=>String(v).replace('.',','), tf:v=>api.nf(v,2),
          series:[{name:'b = 4, r = 4', pts:ss.map(s=>[s,P(s,4,4)]), col:DL.SER[1]},{name:'b = 16, r = 8', pts:ss.map(s=>[s,P(s,16,8)]), col:DL.SER[0]}],
          marks:[{x:Math.pow(.25,.25), label:'limiar 0,71'}]})(api); }},
    {name:'Funil do corpus', prov:'sim', note:'Documentos que sobrevivem a cada etapa num corpus ilustrativo de 10 000: hash exato 8 800, LSH 7 900, descontaminação 7 800, filtros de qualidade 6 500. Os números são didáticos, não medidos.',
      fn: api => DL.C.bars({cats:['bruto','hash','LSH','teste','filtro'], series:[{name:'documentos', vals:FUN.map(f=>f[1])}], dec:0, unit:'', xl:'documentos que sobrevivem', catHead:'Etapa', hl:[4]})(api)}
  ],
  cards:{
    oque:'Pré-processamento do corpus: normalizar o texto, remover duplicatas exatas (hash) e aproximadas (MinHash + LSH), descontaminar e filtrar por qualidade.',
    intuicao:'É a triagem de uma biblioteca: tirar as cópias idênticas é fácil, achar as edições quase iguais exige uma impressão digital que tolera pequenas diferenças.',
    quando:'Antes de embeddings (RAG) e antes de montar datasets de fine-tuning; descontamine contra os benchmarks que você vai reportar.',
    limite:'Limpeza agressiva apaga sinal (ex.: blocos de código em posts técnicos); limiares de LSH e de perplexidade precisam de validação.',
    custo:'Hash exato é quase de graça; MinHash + LSH custa assinaturas por documento; perplexidade exige uma passada de um modelo de referência.'
  },
  refs:[
    {k:'paper', t:'Lee, K. et al. (2021). Deduplicating Training Data Makes Language Models Better. ACL 2022. arXiv:2107.06499.', u:'https://arxiv.org/abs/2107.06499'},
    {k:'paper', t:'Wenzek, G. et al. (2019). CCNet: Extracting High Quality Monolingual Datasets from Web Crawl Data. LREC 2020. arXiv:1911.00359.', u:'https://arxiv.org/abs/1911.00359'},
    {k:'paper', t:'Broder, A. Z. (1997). On the resemblance and containment of documents. Compression and Complexity of Sequences.'},
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'}
  ],
  books:[]
});
})();
