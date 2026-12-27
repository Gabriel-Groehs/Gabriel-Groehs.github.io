/* Retrieval: busca densa, esparsa (BM25) e híbrida — Karpukhin et al. (2020), DPR; Robertson & Zaragoza (2009), BM25.
   Conteúdo: architecture_ai.html, T('retrieval'). Exemplo: consulta "erro E1234" num corpus de 10.000 chunks (N), k₁ = 1,2, b = 0,75, α = 0,5.
   O BM25 é calculado pela fórmula (frequências e comprimentos dos 6 chunks são ilustrativos); os cossenos densos são ilustrativos. */
(function(){
const N = 10000, K1 = 1.2, B = .75, ALPHA = .5;
const idf = n => Math.log(1 + (N - n + .5) / (n + .5));
const tfc = (f, r) => f * (K1 + 1) / (f + K1 * (1 - B + B * r));              /* r = |d| / avgdl */
const I_RARE = idf(3), I_COM = idf(2000);                                       /* "E1234" em 3 chunks; "erro" em 2.000 */
const DOCS = ['d1', 'd2', 'd3', 'd4', 'd5', 'd6'];
const DENSE = {d1:.61, d2:.74, d3:.78, d4:.52, d5:.66, d6:.55};
const BM = {d1:0, d2:I_COM * tfc(3, 1.1), d3:I_COM * tfc(2, 1.3), d4:I_RARE * tfc(2, .8) + I_COM * tfc(1, .8), d5:0, d6:0};
const dLo = Math.min(...Object.values(DENSE)), dHi = Math.max(...Object.values(DENSE)), bHi = Math.max(...Object.values(BM));
const DN = Object.fromEntries(DOCS.map(d => [d, (DENSE[d] - dLo) / (dHi - dLo)]));
const BN = Object.fromEntries(DOCS.map(d => [d, BM[d] / bHi]));
const HY = Object.fromEntries(DOCS.map(d => [d, ALPHA * DN[d] + (1 - ALPHA) * BN[d]]));
const by = o => DOCS.slice().sort((a, b) => o[b] - o[a]);
const pt = (v, d = 2) => v.toFixed(d).replace('.', ',');
const edgeOf = D => (pts, o = {}) => D.edge(pts, o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);

DL.model({
  id:'retrieval', name:'Retrieval híbrido', full:'Busca densa, esparsa (BM25), híbrida e filtrada', year:2020,
  authors:'Vladimir Karpukhin et al. (DPR); Stephen Robertson & Hugo Zaragoza (BM25)', venue:'EMNLP 2020 (DPR) · FnTIR 2009 (BM25)',
  fam:'rag', tipo:'rep', apps:['nlp'],
  summary:'A busca densa capta significado e o BM25 capta termos exatos. Juntas cobrem as fraquezas uma da outra: o chunk de “erro E1234”, 6º no denso, entra no top-3 híbrido.',
  diaTitle:'denso × BM25, híbrido, filtro em paralelo e funil',
  vb:'0 0 960 580',
  legend:['box','ten','edge'],
  diagram: D => {
    const E = edgeOf(D);
    const dRank = by(DENSE), bRank = by(BM).slice(0, 3), hRank = by(HY).slice(0, 3);
    const denseTok = D.tokens({x:60, y:130, words:dRank.map((d, i) => `${i + 1} · ${d} · ${pt(DENSE[d])}`), w:130, h:21, gap:3, mask:[dRank.indexOf('d4')], dir:'v', s:0, n:0});
    const bmTok = D.tokens({x:270, y:130, words:bRank.map((d, i) => `${i + 1} · ${d} · ${pt(BM[d])}`), w:130, h:21, gap:3, mask:[0], dir:'v', s:1, n:1});
    const gx = 530, gy = 84, cell = 28, gp = 2;
    const mat = DOCS.map(d => [DN[d], BN[d], HY[d]]);
    const nums = DOCS.map((d, i) => [0, 1, 2].map(j => D.txt(gx + j * (cell + gp) + cell / 2, gy + i * (cell + gp) + cell / 2 + 4, pt(mat[i][j]), {c:'t1', size:11, s:2, n:2, hot:[]})).join('')).join('');
    const rows = DOCS.map((d, i) => D.txt(gx - 8, gy + i * (cell + gp) + cell / 2 + 4, d, {c:'t2', a:'end', s:2, n:2, hot:[2]})).join('');
    const heads = ['D', 'B', 'H'].map((t, j) => D.txt(gx + j * (cell + gp) + cell / 2, gy - 8, t, {c:'tmb', s:2, n:2, hot:[2], size:13})).join('');
    const hybTok = D.tokens({x:660, y:98, words:hRank.map((d, i) => `${i + 1} · ${d} · ${pt(HY[d])}`), w:130, h:24, gap:6, mask:[hRank.indexOf('d4')], dir:'v', s:2, n:2});
    const hits = [['0,91', '0,87', '0,80'], ['0,89', '0,82', '0,71'], ['0,85', '0,78', '0,69']];
    const cols = ['articles', 'posts', 'repositories'].map((c, i) =>
      D.box({x:690, y:330 + 52 * i, w:110, h:42, t:c, sub:'k = 3', fs:12.5, s:3, n:3, badge:false}) +
      D.tokens({x:812, y:340 + 52 * i, words:hits[i], w:38, h:22, gap:4, s:3, n:3}) +
      E([[648, 398], [690, 351 + 52 * i]], {s:3, n:3, curve:true, flow:false})).join('');
    const funnel = [[400, '10⁶ chunks no índice', 'filtros de metadados restringem o espaço'], [320, '50 candidatos', 'denso + BM25 · alto recall, barato'],
                    [240, 'rerank → top-5', 'cross-encoder · caro, só no topo'], [160, 'k = 3 no prompt', 'menos tokens inúteis']];
    const fun = funnel.map(([w, t, sub], i) => D.box({x:244 - w / 2, y:332 + 56 * i, w, h:40, t, sub, fs:12.5, s:4, n:4, badge:i === 0, c:i === 3 ? 'gold' : ''}) +
      (i < 3 ? E([[244, 372 + 56 * i], [244, 388 + 56 * i]], {s:4, n:4, flow:false}) : '')).join('');
    return `
    <!-- densa × esparsa -->
    ${D.plate({x:16,y:30,w:456,h:252,label:'DENSA × ESPARSA (BM25)',s:0,n:0,hot:[0,1]})}
    ${D.box({x:160,y:42,w:150,h:30,t:'“erro E1234”',fs:13,c:'soft',s:0,n:0,badge:false})}
    ${E([[200,72],[200,78],[125,78],[125,86]],{s:0,n:0})}
    ${E([[270,72],[270,78],[335,78],[335,86]],{s:1,n:1})}
    ${D.box({x:50,y:86,w:150,h:32,t:'bi-encoder + ANN',sub:'cosseno',fs:12.5,fs2:10.5,s:0,n:0})}
    ${D.box({x:260,y:86,w:150,h:32,t:'BM25 · invertido',sub:'IDF × saturação',fs:12.5,fs2:10.5,s:1,n:1})}
    ${E([[125,118],[125,130]],{s:0,n:0,flow:false})}
    ${E([[335,118],[335,130]],{s:1,n:1,flow:false})}
    ${denseTok}
    ${bmTok}
    ${D.txt(335,216,'d1, d5, d6: 0 (sem o termo)',{c:'t2',s:1,n:1,hot:[1]})}
    ${D.txt(335,238,`IDF(E1234) = ${pt(I_RARE)}`,{c:'tmb',s:1,n:1,hot:[1]})}
    ${D.txt(335,258,`IDF(erro) = ${pt(I_COM)}`,{c:'t2',s:1,n:1,hot:[1]})}
    <!-- híbrida -->
    ${D.plate({x:488,y:30,w:456,h:252,label:'HÍBRIDA · SCORES NORMALIZADOS',s:2,n:2,hot:[2]})}
    ${heads}
    ${rows}
    ${D.grid({x:gx,y:gy,rows:6,cols:3,cell,gap:gp,vals:(i, j) => mat[i][j],s:2,n:2})}
    ${nums}
    ${D.txt(715,90,'top-3 híbrido',{c:'tmb',s:2,n:2,hot:[2]})}
    ${hybTok}
    ${D.txt(660,204,`denso top-3: ${dRank.slice(0, 3).join(', ')} (sem d4)`,{c:'t2',a:'start',s:2,n:2,hot:[2]})}
    ${D.txt(660,224,'d4 só entra pelo BM25',{c:'tmb',a:'start',s:2,n:2,hot:[2]})}
    ${D.txt(660,250,`s = α·D + (1 − α)·B,  α = ${pt(ALPHA, 1)}`,{c:'t2',a:'start',s:2,n:2,hot:[2]})}
    ${D.txt(660,268,'D denso · B BM25 · H híbrido',{c:'tm',a:'start',s:2,n:2,hot:[2]})}
    <!-- funil -->
    ${D.plate({x:16,y:300,w:456,h:272,label:'FUNIL · AMPLO → PRECISO',s:4,n:4,hot:[4]})}
    ${fun}
    <!-- filtro + paralelo -->
    ${D.plate({x:488,y:300,w:456,h:272,label:'FILTRO + BUSCA PARALELA',s:3,n:3,hot:[3]})}
    ${D.box({x:508,y:366,w:140,h:64,t:'q + filtro',sub:'author_id = 7',fs:13,c:'gold',s:3,n:3})}
    ${D.txt(508,452,'filtro no próprio retrieval,',{c:'t2',a:'start',s:3,n:3,hot:[3]})}
    ${D.txt(508,470,'não depois do LLM',{c:'t2',a:'start',s:3,n:3,hot:[3]})}
    ${cols}
    ${E([[745,476],[745,498]],{s:3,n:3})}
    ${D.box({x:520,y:498,w:400,h:46,t:'união e ordenação por score',sub:'3 × 3 = 9 hits → reranker',fs:13,s:3,n:3,badge:false})}
    `;
  },
  steps:[
    {t:'Busca densa', d:'$\\cos(e(q),e(d))$', cap:'A busca densa devolve os chunks de maior cosseno e capta significado, mas para “erro E1234” o chunk exato (d4) cai para o 6º lugar, com 0,52.',
      ex:'d_3:\\ 0{,}78\\;>\\;d_4:\\ 0{,}52'},
    {t:'Busca esparsa', d:'BM25 · termos exatos', cap:'O BM25 pontua termos exatos: com IDF alto para o raro “E1234”, o d4 lidera com 13,35, contra 2,48 do segundo; os demais chunks pontuam 0.',
      ex:'\\mathrm{IDF}\\times\\mathrm{tf}=7{,}96\\times1{,}46=11{,}6'},
    {t:'Híbrida', d:'score ponderado, α = 0,5', cap:'A busca híbrida normaliza os scores (min-max) e soma com α = 0,5: o d4, 6º no denso e 1º no BM25, entra no top-3 com 0,50. A fusão por RRF também serve.',
      ex:'d_4:\\ 0{,}5\\cdot0+0{,}5\\cdot1=0{,}50'},
    {t:'Filtro e paralelo', d:'author_id = 7 · k = 3', cap:'O filtro de metadados (autor = 7) vale dentro da busca, e as 3 coleções são consultadas em paralelo, com k = 3 cada: 9 hits, ordenados por score.',
      ex:'3\\times3=9\\ \\text{hits}'},
    {t:'Funil', d:'amplo, depois preciso', cap:'O retrieval é um funil: um método barato traz ~50 candidatos, o reranker caro ordena o topo e só k = 3 chunks entram no prompt.',
      ex:'k=3\\ll50\\ll10^{6}', ms:5200}
  ],
  fm:[
    {n:0, tex:'s_{\\text{dens}}(q,d)=\\cos\\big(e(q),e(d)\\big)', lbl:'busca densa: ângulo entre embeddings'},
    {n:1, tex:'\\mathrm{BM25}(q,d)=\\sum_{t\\in q}\\mathrm{IDF}(t)\\cdot\\mathrm{tf}(t,d)', lbl:'BM25: soma sobre os termos da consulta'},
    {n:1, tex:'\\mathrm{tf}=\\frac{f\\,(k_1+1)}{f+k_1\\big(1-b+b\\,|d|/\\mathrm{avgdl}\\big)}', lbl:'saturação e normalização por comprimento'},
    {n:2, tex:'s(d)=\\alpha\\,\\tilde s_{\\text{dens}}(d)+(1-\\alpha)\\,\\tilde s_{\\text{BM25}}(d)', lbl:'score híbrido ponderado (min-max)'},
    {n:3, tex:'\\mathrm{ANN}\\big(q;\\ \\{i:\\ \\text{autor}_i=7\\}\\big),\\quad k=3', lbl:'filtro dentro da busca, por coleção'},
    {n:4, tex:'10^{6}\\ \\to\\ 50\\ \\to\\ 5\\ \\to\\ 3', lbl:'funil: recall alto primeiro, precisão depois'}
  ],
  charts:[
    {name:'Saturação de termo no BM25', prov:'calc', note:'Contribuição de um termo ao BM25 (× IDF) com |d| = avgdl: f(k₁ + 1)/(f + k₁). Repetir um termo 20 vezes não vale 20 vezes mais: a curva satura em k₁ + 1 (2,2 com k₁ = 1,2).',
      fn: api => {
        const fs = []; for (let f = 0; f <= 20.001; f += .25) fs.push(f);
        const curve = k => fs.map(f => [f, f * (k + 1) / (f + k)]);
        return DL.C.lines({xmin:0, xmax:20, ymin:0, ymax:4.2, xl:'frequência do termo no documento f', yl:'contribuição (× IDF)', l:44, endLabels:false,
          xt:[0, 5, 10, 15, 20], xf:v => String(v), yt:[0, 1, 2, 3, 4], yf:v => String(v), tf:v => api.nf(v, 2),
          points:[{x:2, y:2 * (K1 + 1) / (2 + K1), r:4.5, col:DL.SER[0], label:'f = 2 → 1,38', dx:14, dy:24}],
          series:[{name:'TF linear (f/4)', pts:fs.map(f => [f, f / 4]), col:DL.SER[5], dash:[5, 4]},
                  {name:'BM25 k₁ = 0,6', pts:curve(.6), col:DL.SER[2]}, {name:'BM25 k₁ = 1,2', pts:curve(1.2), col:DL.SER[0], w:2.6}, {name:'BM25 k₁ = 2,0', pts:curve(2), col:DL.SER[1]}]})(api);
      }},
    {name:'Scores por documento', prov:'sim', note:'Corpus de exemplo com 6 chunks: o BM25 sai da fórmula (frequências ilustrativas) e os cossenos são ilustrativos. O d4 tem denso 0 e BM25 1 depois de normalizar, e o híbrido o leva ao 3º lugar.',
      fn: api => DL.C.bars({cats:by(HY), series:[{name:'denso', vals:by(HY).map(d => DN[d]), col:DL.SER[0]}, {name:'BM25', vals:by(HY).map(d => BN[d]), col:DL.SER[1]}, {name:'híbrido', vals:by(HY).map(d => HY[d]), col:DL.SER[2]}],
        dec:2, max:1.1, xl:'score normalizado (min-max)', catHead:'Chunk', labelAll:true, hl:[2]})(api)}
  ],
  cards:{
    oque:'Recuperar, entre milhões de chunks, os poucos que respondem à pergunta: busca densa (significado), esparsa/BM25 (termos exatos), híbrida (as duas) e filtros de metadados.',
    intuicao:'A busca densa entende o assunto, o BM25 reconhece a palavra exata. Para um código como “E1234”, só o segundo acerta; juntos, nenhum dos dois falha sozinho.',
    quando:'Use híbrida quando houver jargão, siglas, códigos ou IDs. Aplique filtros de permissão no retrieval. Recupere amplo (≈ 50) e deixe o reranker afinar o topo.',
    limite:'A busca densa falha em nomes próprios e códigos raros; k grande polui o contexto e k pequeno perde recall; o peso α e a normalização dos scores precisam de ajuste no golden set.',
    custo:'Denso: ANN em O(log N) saltos; BM25: leitura de listas invertidas, barata; híbrido soma as duas e ainda exige normalizar os scores ou fundir por RRF.'
  },
  refs:[
    {k:'paper', t:'Karpukhin, V. et al. (2020). Dense Passage Retrieval for Open-Domain Question Answering. EMNLP 2020. arXiv:2004.04906.', u:'https://arxiv.org/abs/2004.04906'},
    {k:'paper', t:'Robertson, S.; Zaragoza, H. (2009). The Probabilistic Relevance Framework: BM25 and Beyond. Foundations and Trends in Information Retrieval, 3(4), 333–389.', u:'https://doi.org/10.1561/1500000019'},
    {k:'paper', t:'Lewis, P. et al. (2020). Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks. NeurIPS 2020. arXiv:2005.11401.', u:'https://arxiv.org/abs/2005.11401'},
    {k:'read', t:'Iusztin, P.; Labonne, M. (2024). LLM Engineer’s Handbook. Packt.', u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'}
  ],
  books:[]
});
})();
