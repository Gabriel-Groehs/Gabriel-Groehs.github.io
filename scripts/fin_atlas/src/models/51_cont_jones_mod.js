/* Jones modificado — Dechow, Sloan & Sweeney (1995). Accruals discricionários de uma tomadora de crédito.
   Exemplo: Tomadora S.A. pede um empréstimo e está perto do covenant de alavancagem. Os 30 pares do setor são
   SINTÉTICOS (PRNG com semente fixa dentro do modelo); o gráfico e o diagrama usam os mesmos dados. */
(function(){
/* ---------- dados sintéticos e regressão (idênticos no diagrama, nas fórmulas e nos gráficos) ---------- */
const mulberry = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rnd = mulberry(18);
const gau = () => { const u = rnd() || 1e-9, v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const N = 30, peers = [];
for (let i = 0; i < N; i++) {
  const A = Math.round(Math.exp(Math.log(700) + 0.6 * gau()));     // ativo defasado, R$ milhões
  const x2 = 0.06 + 0.07 * gau();                                  // ΔREV / A
  const x3 = 0.15 + 0.55 * rnd();                                  // PPE / A
  peers.push({A, x1: 1 / A, x2, x3, ta: 6 / A + 0.08 * x2 - 0.07 * x3 + 0.03 * gau()});
}
function ols(P) {          // equações normais 3×3, eliminação de Gauss
  const M = [[0,0,0,0],[0,0,0,0],[0,0,0,0]];
  P.forEach(p => { const x = [p.x1, p.x2, p.x3]; for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) M[i][j] += x[i] * x[j]; M[i][3] += x[i] * p.ta; } });
  for (let c = 0; c < 3; c++) {
    let m = c; for (let r = c + 1; r < 3; r++) if (Math.abs(M[r][c]) > Math.abs(M[m][c])) m = r;
    [M[c], M[m]] = [M[m], M[c]];
    for (let r = 0; r < 3; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k < 4; k++) M[r][k] -= f * M[c][k]; }
  }
  return [M[0][3] / M[0][0], M[1][3] / M[1][1], M[2][3] / M[2][2]];
}
const al = ols(peers);
const res = peers.map(p => p.ta - (al[0] * p.x1 + al[1] * p.x2 + al[2] * p.x3));

/* Tomadora S.A. (R$ milhões) */
const A = 1000, NI = 112, CFO = 68, dREV = 150, dREC = 60, PPE = 450, EBITDA = 260, DL_ = 780, COV = 3.5;
const TA = NI - CFO, taA = TA / A;
const x1 = 1 / A, x2 = (dREV - dREC) / A, x3 = PPE / A;
const ndaJ = al[0] * x1 + al[1] * (dREV / A) + al[2] * x3;     // Jones puro (sem subtrair ΔREC)
const nda = al[0] * x1 + al[1] * x2 + al[2] * x3;               // Jones modificado
const da = taA - nda, daJ = taA - ndaJ, daR = da * A;
const ebAdj = EBITDA - daR, levR = DL_ / EBITDA, levA = DL_ / ebAdj;
const sorted = res.slice().sort((a, b) => a - b);
const below = res.filter(r => r < da).length, pct = Math.round(below / N * 100);
const q90 = sorted[26] + 0.1 * (sorted[27] - sorted[26]);
const meanTA = peers.reduce((s, p) => s + p.ta, 0) / N;

/* formatação pt-BR */
const mn = '−';
const fx = (v, d = 1) => v.toFixed(d).replace('.', ',').replace('-', mn);
const pc = (v, d = 1) => fx(v * 100, d) + '%';
const sg = (v, d = 1) => (v >= 0 ? '+' : mn) + fx(Math.abs(v * 100), d) + '%';
const tx = (v, d = 1) => v.toFixed(d).replace('.', '{,}');
const tp = (v, d = 1) => tx(v * 100, d) + '\\%';
const int = v => Math.round(v).toLocaleString('pt-BR');

/* histograma dos resíduos dos pares */
const lo = Math.floor(Math.min(...res) * 100), hi = Math.ceil(Math.max(...res, da) * 100), nb = hi - lo;
const counts = Array(nb).fill(0); res.forEach(r => counts[Math.min(nb - 1, Math.floor(r * 100) - lo)]++);
const bb = Math.floor(da * 100) - lo;

DL.model({
  id:'jones_mod', name:'Jones modificado', full:'Accruals discricionários: o lucro que o caixa não confirma', year:1995,
  authors:'Patricia M. Dechow, Richard G. Sloan & Amy P. Sweeney', venue:'The Accounting Review',
  fam:'cont', tipo:'det', apps:['credito','supervisao'],
  summary:'Lucro sem caixa são accruals. O Jones modificado estima, com pares do setor, o accrual normal de cada empresa; o resíduo é discricionário e mostra onde o lucro do tomador perde qualidade.',
  diaTitle:'lucro × caixa → regressão setorial → resíduo → covenant',
  vb:'0 0 960 560',
  legend:['box','op','edge'],
  diagram: D => {
    const sb = D.sb, At = sb('A', 't−1'), G = [[0, 0]];
    /* histograma */
    const hx = 692, hy = 96, hw = 232, hh = 108, hg = 2, bw = (hw - hg * (nb - 1)) / nb;
    const bcx = hx + bb * (bw + hg) + bw / 2;
    let ticks = '';
    for (let v = Math.ceil(lo / 4) * 4; v <= hi; v += 4) ticks += D.txt(hx + (v - lo) * (bw + hg) - hg / 2, hy + hh + 15, (v < 0 ? mn : v > 0 ? '+' : '') + Math.abs(v) + '%', {c:'tm', size:10, s:4, n:4});
    /* covenant sobre as barras de alavancagem */
    const lx = 828, ly = 366, lw = 98, lh = 84, lmax = 4.6, lb = (lw - 10) / 2;
    const yCov = ly + lh - lh * COV / lmax;
    return `
    <!-- 1. Tomadora: lucro x caixa -->
    ${D.plate({x:16,y:40,w:284,h:240,label:'TOMADORA S.A. · LUCRO × CAIXA',s:0,n:0,hot:[0]})}
    ${D.bars({x:44,y:76,w:100,h:112,vals:[NI,CFO],max:NI,gap:22,labels:['Lucro','Caixa'],lsize:10.5,s:0,n:0,cols:(i)=>i?'var(--bc)':'var(--bc)',op:.85})}
    ${D.txt(66,71,String(NI),{c:'tmb',size:12,s:0,n:0,hot:[0]})}${D.txt(132,127,String(CFO),{c:'tmb',size:12,s:0,n:0,hot:[0]})}
    ${D.brace({y1:76,y2:120,x:154,label:'TA = '+TA,c:'tmb',s:0,n:0,hot:[0]})}
    ${D.txt(228,160,'lucro sem caixa',{c:'t2',s:0,n:0,hot:[0]})}${D.txt(228,176,'correspondente',{c:'t2',s:0,n:0,hot:[0]})}
    ${D.box({x:32,y:222,w:252,h:40,t:'TA/'+At+' = '+TA+' / '+int(A)+' = '+pc(taA),fs:13,s:1,n:1})}
    <!-- 2. Pares -->
    ${D.plate({x:330,y:40,w:310,h:224,label:'PARES DO SETOR · n = 30 (sim.)',s:2,n:2,hot:[2]})}
    ${D.grid({x:352,y:70,rows:5,cols:6,cell:24,gap:3,s:2,n:2,vals:(i,j)=>Math.max(0,Math.min(1,(peers[i*6+j].ta + .06) / .16)),label:'TA/'+At+' de cada par',ly:19,fs:12})}
    ${D.txt(540,92,'mesmo setor',{c:'t2',a:'start',s:2,n:2,hot:[2]})}
    ${D.txt(540,110,'mesmo ano',{c:'t2',a:'start',s:2,n:2,hot:[2]})}
    ${D.txt(540,134,'TA/A médio',{c:'t2',a:'start',s:2,n:2,hot:[2]})}
    ${D.txt(540,152,pc(meanTA),{c:'tmb',a:'start',size:13,s:2,n:2,hot:[2]})}
    ${D.txt(540,176,'cor mais forte =',{c:'t2',a:'start',s:2,n:2,hot:[2]})}
    ${D.txt(540,192,'accrual maior',{c:'t2',a:'start',s:2,n:2,hot:[2]})}
    ${D.edge([[284,242],[310,242],[310,160],[348,160]],{s:2,n:2,flow:false,thick:false})}
    <!-- 3. Regressão -->
    ${D.plate({x:330,y:290,w:310,h:250,label:'REGRESSÃO OLS · CORTE TRANSVERSAL',s:2,n:2,hot:[2,3]})}
    ${D.box({x:346,y:320,w:104,h:34,t:'1/'+At,fs:13,s:2,n:2,badge:false})}
    ${D.box({x:346,y:364,w:104,h:34,t:'ΔREV/'+At,fs:13,s:2,n:2,badge:false})}
    ${D.box({x:346,y:408,w:104,h:34,t:'PPE/'+At,fs:13,s:2,n:2,badge:false})}
    ${D.op({x:472,y:337,r:12,t:'×',s:2,n:2})}${D.op({x:472,y:381,r:12,t:'×',s:2,n:2})}${D.op({x:472,y:425,r:12,t:'×',s:2,n:2})}
    ${D.edge([[450,337],[460,337]],{s:2,n:2,flow:false})}${D.edge([[450,381],[460,381]],{s:2,n:2,flow:false})}${D.edge([[450,425],[460,425]],{s:2,n:2,flow:false})}
    ${D.box({x:496,y:320,w:128,h:34,t:'α₁ = '+fx(al[0],2),fs:13,s:2,n:2,c:'soft',badge:false})}
    ${D.box({x:496,y:364,w:128,h:34,t:'α₂ = '+fx(al[1],3),fs:13,s:2,n:2,c:'soft',badge:false})}
    ${D.box({x:496,y:408,w:128,h:34,t:'α₃ = '+fx(al[2],3),fs:13,s:2,n:2,c:'soft',badge:false})}
    ${D.edge([[484,337],[496,337]],{s:2,n:2,flow:false})}${D.edge([[484,381],[496,381]],{s:2,n:2,flow:false})}${D.edge([[484,425],[496,425]],{s:2,n:2,flow:false})}
    ${D.edge([[560,442],[560,462]],{s:3,n:3})}
    ${D.box({x:346,y:464,w:278,h:60,t:'NDA = '+pc(nda,2),sub:'α̂ aplicado à Tomadora, com ΔREC subtraída',fs:14,s:3,n:3,c:'gold'})}
    <!-- 4. Subpainel do ajuste -->
    ${D.plate({x:16,y:310,w:284,h:230,label:'AJUSTE DO JONES MODIFICADO',s:3,n:3,hot:[3]})}
    ${D.box({x:28,y:340,w:68,h:42,t:'ΔREV',sub:String(dREV),fs:13,s:3,n:3,badge:false})}
    ${D.op({x:108,y:361,r:11,t:'−',s:3,n:3})}
    ${D.box({x:120,y:340,w:68,h:42,t:'ΔREC',sub:String(dREC),fs:13,s:3,n:3,badge:false,c:'soft'})}
    ${D.op({x:200,y:361,r:11,t:'=',s:3,n:3})}
    ${D.box({x:212,y:340,w:76,h:42,t:'ΔREV−ΔREC',sub:String(dREV - dREC),fs:11.5,s:3,n:3,badge:false})}
    ${D.edge([[288,361],[314,361],[314,494],[346,494]],{s:3,n:3,flow:false})}
    ${D.txt(158,424,'÷ '+At+' = '+pc(x2)+' do ativo',{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.txt(158,446,'venda a prazo é tratada como',{c:'t2',s:3,n:3,hot:[3]})}
    ${D.txt(158,462,'potencialmente manipulável',{c:'t2',s:3,n:3,hot:[3]})}
    ${D.box({x:28,y:480,w:124,h:46,t:'Jones puro',sub:'DA = '+pc(daJ),fs:13,s:4,n:4,badge:false,c:'ghost'})}
    ${D.box({x:164,y:480,w:124,h:46,t:'Modificado',sub:'DA = '+pc(da),fs:13,s:4,n:4,badge:false})}
    <!-- 5. Distribuição dos DA -->
    ${D.plate({x:670,y:40,w:274,h:250,label:'DA DOS PARES × TOMADORA',s:4,n:4,hot:[4]})}
    ${D.txt(690,72,'DA = '+pc(taA)+' − ('+pc(nda,2)+') = '+pc(da,2),{c:'tmb',a:'start',s:4,n:4,hot:[4]})}
    ${D.bars({x:hx,y:hy,w:hw,h:hh,vals:counts,max:Math.max(...counts)+1,gap:hg,s:4,n:4,op:.7})}
    ${ticks}
    ${D.call({x:bcx,y:hy+hh-6,tx:bcx-28,ty:hy+14,t:'Tomadora '+sg(da),a:'end',s:4,n:4,hot:[4]})}
    ${D.txt(690,248,'p90 dos pares: '+sg(q90),{c:'t2',a:'start',s:4,n:4,hot:[4]})}
    ${D.txt(690,266,'percentil '+pct+' · acima de '+below+' pares',{c:'tmb',a:'start',s:4,n:4,hot:[4]})}
    ${D.edge([[624,494],[656,494],[656,165],[670,165]],{s:4,n:4})}
    <!-- 6. Leitura de crédito -->
    ${D.plate({x:670,y:320,w:274,h:220,label:'LEITURA DE CRÉDITO',s:5,n:5,hot:[5]})}
    ${D.edge([[807,290],[807,318]],{s:5,n:5,flow:false})}
    ${D.txt(736,350,'EBITDA (R$ mi)',{c:'tmb',s:5,n:5,hot:[5]})}${D.txt(876,350,'DL / EBITDA',{c:'tmb',s:5,n:5,hot:[5]})}
    ${D.bars({x:696,y:366,w:80,h:84,vals:[EBITDA,ebAdj],max:EBITDA,gap:10,labels:['Rep.','Ajust.'],lsize:10.5,s:5,n:5,op:.85})}
    ${D.txt(716,484,String(Math.round(EBITDA)),{c:'tmb',size:12,s:5,n:5,hot:[5]})}${D.txt(756,484,String(Math.round(ebAdj)),{c:'tmb',size:12,s:5,n:5,hot:[5]})}
    ${D.bars({x:lx,y:ly,w:lw,h:lh,vals:[levR,levA],max:lmax,gap:10,labels:['Rep.','Ajust.'],lsize:10.5,s:5,n:5,op:.85})}
    <g class="lbl" ${D.dat({s:5,n:5,hot:[5]})}><path d="M${lx - 6} ${yCov} L${lx + lw + 4} ${yCov}" stroke="#b0413e" stroke-width="1.6" stroke-dasharray="5 3" fill="none"/></g>
    ${D.txt(lx - 4,yCov - 5,'cov. '+fx(COV)+'×',{c:'tm',a:'start',size:10.5,s:5,n:5,hot:[5]})}
    ${D.txt(lx + lb / 2,484,fx(levR)+'×',{c:'tmb',size:12,s:5,n:5,hot:[5]})}${D.txt(lx + lb + 10 + lb / 2,484,fx(levA)+'×',{c:'tmb',size:12,s:5,n:5,hot:[5]})}
    ${D.box({x:686,y:494,w:242,h:36,t:'Covenant estourado · PD ↑',fs:13,s:5,n:5,c:'gold'})}
    `;
  },
  steps:[
    {t:'Accruals totais', d:'lucro − caixa', cap:`A Tomadora S.A. pede um empréstimo ao banco e já opera perto do covenant de alavancagem. O analista compara o <b>lucro líquido</b> (R$ ${NI} mi) com o <b>fluxo de caixa operacional</b> (R$ ${CFO} mi). A diferença, R$ ${TA} mi, é o accrual total (TA): lucro que o caixa não confirmou no ano.`,
      sym:[['TA','accruals totais (total accruals)'],['NI','lucro líquido'],['CFO','fluxo de caixa operacional']],
      ex:`TA = ${NI} - ${CFO} = ${TA}\\ \\text{(R\\$ mi)}`},
    {t:'Escala por ativos', d:'dividir por $A_{t-1}$', cap:`Accrual de R$ ${TA} mi pesa diferente numa empresa pequena e numa grande. Divide-se tudo pelo ativo total do início do ano (<i>lagged total assets</i>), R$ ${int(A)} mi. A Tomadora tem TA/A = ${pc(taA)}. As variáveis explicativas da regressão recebem a mesma escala, o que também contém a heterocedasticidade.`,
      sym:[['A_{t-1}','ativo total defasado (início do ano)']],
      ex:`\\dfrac{TA}{A_{t-1}}=\\dfrac{${TA}}{${int(A).replace('.', '\\,')}}=${tp(taA)}`},
    {t:'Regressão setorial', d:'OLS nos 30 pares', cap:`Para saber o que seria normal, estima-se por mínimos quadrados, <b>nos 30 pares do mesmo setor e ano</b> (dados sintéticos), o accrual em função de três regressores: o inverso do ativo, a variação da receita e o imobilizado (PPE). Resultado: α₁ = ${fx(al[0],2)}, α₂ = ${fx(al[1],3)} e α₃ = ${fx(al[2],3)}. A receita entra na estimação sem ajuste (ΔREV).`,
      sym:[['\\alpha_1,\\alpha_2,\\alpha_3','coeficientes do setor (OLS)'],['\\Delta REV','variação da receita'],['PPE','imobilizado bruto (property, plant & equipment)']],
      ex:`\\hat\\alpha=(${tx(al[0],2)};\\ ${tx(al[1],3)};\\ ${tx(al[2],3)})`},
    {t:'Accruals normais', d:'ajuste por $\\Delta REC$', cap:`Aplicam-se os coeficientes setoriais à Tomadora. Aqui está o "modificado": a variação da receita é reduzida da variação das contas a receber (ΔREC = R$ ${dREC} mi), porque vendas a prazo são o canal mais fácil de manipular. Entra (150 − 60) / 1.000 = ${pc(x2)} do ativo, e o accrual normal estimado é NDA = ${pc(nda,2)}.`,
      sym:[['NDA','accruals normais (nondiscretionary accruals)'],['\\Delta REC','variação das contas a receber']],
      ex:`NDA=${tx(al[0],2)}(${tx(x1*1000,1)}\\!\\times\\!10^{-3})${al[1]>=0?'+':'-'}${tx(Math.abs(al[1]),3)}(${tx(x2,3)})${al[2]>=0?'+':'-'}${tx(Math.abs(al[2]),3)}(${tx(x3,2)})=${tp(nda,2)}`},
    {t:'Resíduo (DA)', d:'resíduo $DA$', cap:`O que o setor não explica é discricionário (DA): TA/A − NDA = ${pc(taA)} − (${pc(nda,2)}) = <b>${pc(da,2)}</b> do ativo, ou R$ ${fx(daR,0)} mi. Entre os 30 pares, só ${N - below} fica acima: a Tomadora está no percentil ${pct}, topo do decil superior. O ajuste por ΔREC soma ${fx((da-daJ)*100,2)} p.p. em relação ao Jones puro (${pc(daJ)}).`,
      sym:[['DA','accruals discricionários (discretionary accruals)']],
      ex:`DA=${tp(taA)}-(${tp(nda,2)})=${tp(da,2)}`},
    {t:'Leitura de crédito', d:'covenant e PD', cap:`Lucro apoiado em accruals é de baixa qualidade e tende a reverter. O analista reduz o EBITDA reportado (R$ ${EBITDA}) pelo DA em reais (R$ ${fx(daR,0)} mi), uma regra de bolso do analista, não do artigo. A dívida líquida/EBITDA passa de ${fx(levR)}× para ${fx(levA)}×, acima do covenant de ${fx(COV)}×. Há evidência em grandes amostras de que empresas perto de violar covenants gerenciam accruals (Dichev e Skinner, 2002). O banco eleva a PD (ou rebaixa o rating interno), pede garantias ou reduz o limite.`,
      sym:[['EBITDA^{aj}','EBITDA descontado do accrual discricionário'],['DL','dívida líquida']],
      ex:`\\dfrac{${DL_}}{${tx(EBITDA,0)}}=${tx(levR,1)}\\times\\;\\to\\;\\dfrac{${DL_}}{${tx(ebAdj,0)}}=${tx(levA,1)}\\times>${tx(COV,1)}\\times`, ms:5600}
  ],
  fm:[
    {n:0, tex:'TA_t=NI_t-CFO_t', lbl:'accruals totais: lucro menos caixa operacional'},
    {n:1, tex:'\\dfrac{TA_t}{A_{t-1}}', lbl:'accruals por unidade de ativo defasado'},
    {n:2, tex:'\\dfrac{TA_{it}}{A_{i,t-1}}=\\alpha_1\\dfrac{1}{A_{i,t-1}}+\\alpha_2\\dfrac{\\Delta REV_{it}}{A_{i,t-1}}+\\alpha_3\\dfrac{PPE_{it}}{A_{i,t-1}}+\\varepsilon_{it}', lbl:'regressão OLS nos pares do setor e ano', hot:[2,4]},
    {n:3, tex:'NDA_t=\\hat\\alpha_1\\dfrac{1}{A_{t-1}}+\\hat\\alpha_2\\dfrac{\\Delta REV_t-\\Delta REC_t}{A_{t-1}}+\\hat\\alpha_3\\dfrac{PPE_t}{A_{t-1}}', lbl:'accruals normais: ΔREC subtraída da receita'},
    {n:4, tex:'DA_t=\\dfrac{TA_t}{A_{t-1}}-NDA_t', lbl:'accruals discricionários: o resíduo'},
    {n:5, tex:'EBITDA^{aj}=EBITDA-DA_t\\cdot A_{t-1}', lbl:'EBITDA ajustado (regra do analista, não do artigo)'},
    {n:5, tex:'\\dfrac{DL}{EBITDA^{aj}}\\ \\text{vs.}\\ \\text{covenant}', lbl:'alavancagem ajustada contra o covenant'}
  ],
  charts:[
    {name:'DA dos pares × Tomadora', prov:'sim', note:`Os 30 pares são <b>sintéticos</b>, gerados com semente fixa e um modelo de accruals com ruído; servem para ilustrar a mecânica, não retratam nenhum setor real. Cada classe tem 1 p.p. de accruals/ativos (rótulo = limite inferior). O DA da Tomadora (${sg(da,2)}) é calculado com os coeficientes estimados nesses mesmos pares (percentil ${pct}).`,
      fn: api => DL.C.bars({horiz:false, cats:counts.map((_, i) => String(lo + i)), series:[{name:'Pares (n = 30)', vals:counts}, {name:'Tomadora S.A.', vals:counts.map((_, i) => i === bb ? 1 : null), col:DL.SER[1]}], dec:0, yl:'nº de empresas', catHead:'DA, limite inferior (p.p. do ativo)', ny:4, hl:[bb]})(api)},
    {name:'EBITDA ajustado', prov:'calc', note:`Contas exatas do exemplo: EBITDA ajustado = ${EBITDA} − ${fx(daR,1)} = ${fx(ebAdj,1)} (R$ milhões). A dedução do DA em reais é uma regra de bolso do analista para o stress de covenant, não uma fórmula do artigo; vale quanto vale a hipótese de que o accrual é revertido no EBITDA.`,
      fn: api => DL.C.bars({horiz:false, cats:['Reportado', 'Ajustado pelo DA'], series:[{name:'EBITDA (R$ mi)', vals:[EBITDA, ebAdj]}], dec:1, catHead:'EBITDA', yl:'R$ milhões', ny:4, hl:[1]})(api)},
    {name:'Alavancagem × covenant', prov:'calc', note:`Dívida líquida de R$ ${DL_} mi sobre o EBITDA: ${fx(levR,2)}× reportado e ${fx(levA,2)}× ajustado, contra o covenant de ${fx(COV)}×. Com o número reportado há folga; com o ajustado, o covenant estoura.`,
      fn: api => DL.C.bars({horiz:false, cats:['Reportado', 'Ajustado pelo DA'], series:[{name:'Dívida líquida / EBITDA (×)', vals:[levR, levA], colf:i => i ? DL.SER[1] : DL.SER[0]}], dec:2, unit:'×', catHead:'Dív. líq./EBITDA', yl:'vezes o EBITDA', ny:4, max:4.8, ref:{v:COV, label:'covenant '+fx(COV)+'×'}, hl:[1]})(api)}
  ],
  cards:{
    oque:'Estima, com a regressão dos pares do setor, o accrual normal de uma empresa e chama de discricionário o resíduo. Na versão modificada de Dechow, Sloan e Sweeney, a variação das contas a receber é descontada da receita ao calcular o accrual normal.',
    intuicao:'Lucro sem caixa é promessa. Se o lucro supera o caixa e também o que o setor mostraria para o mesmo porte e crescimento, parte dele foi escolha contábil, não operação.',
    quando:'Triagem de qualidade do lucro antes de conceder crédito, sobretudo com covenant apertado; também em auditoria e supervisão. Para o próprio banco, o análogo são as provisões para perdas de crédito discricionárias (Beaver e Engel, 1996).',
    limite:'O resíduo mistura gestão de resultado com erro do modelo: crescimento ou desempenho atípicos geram falsos positivos (Kothari, Leone e Wasley, 2005, propõem controlar pelo desempenho). Setores com poucos pares dão estimativas instáveis.',
    custo:'Baixo em computação (uma regressão por setor-ano). O esforço está nos dados: balanços e fluxos de caixa de ao menos umas dezenas de pares comparáveis, limpeza de eventos atípicos e padronização contábil.'
  },
  refs:[
    {k:'paper', t:'Dechow, P. M.; Sloan, R. G.; Sweeney, A. P. (1995). Detecting Earnings Management. The Accounting Review, 70(2), 193–225.'},
    {k:'paper', t:'Jones, J. J. (1991). Earnings Management During Import Relief Investigations. Journal of Accounting Research, 29(2), 193–228.', u:'https://doi.org/10.2307/2491047'},
    {k:'paper', t:'Kothari, S. P.; Leone, A. J.; Wasley, C. E. (2005). Performance Matched Discretionary Accrual Measures. Journal of Accounting and Economics, 39(1), 163–197.', u:'https://doi.org/10.1016/j.jacceco.2004.11.002'},
    {k:'paper', t:'Dichev, I. D.; Skinner, D. J. (2002). Large-Sample Evidence on the Debt Covenant Hypothesis. Journal of Accounting Research, 40(4), 1091–1123.', u:'https://doi.org/10.1111/1475-679X.00083'},
    {k:'paper', t:'Beaver, W. H.; Engel, E. E. (1996). Discretionary Behavior with Respect to Allowances for Loan Losses and the Behavior of Security Prices. Journal of Accounting and Economics, 22(1–3), 177–206.', u:'https://doi.org/10.1016/S0165-4101(96)00428-4'}
  ],
  books:[['penman','Qualidade do lucro, accruals e reformulação das demonstrações']]
});
})();
