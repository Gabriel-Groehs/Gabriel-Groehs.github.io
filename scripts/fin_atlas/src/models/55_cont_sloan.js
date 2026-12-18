/* A anomalia dos accruals — Sloan (1996). Persistência do lucro: a parte em caixa persiste mais que a parte em accruals.
   Exemplo: o Banco projeta o lucro do próximo ano da Tomadora S.A. para testar a cobertura do serviço da dívida.
   A amostra de 100 empresas é SINTÉTICA (PRNG com semente fixa; DGP: E(t+1) = 1% + 0,50·ACC + 0,85·CFO + ruído), escalada pelo
   ativo médio. A regressão é estimada de verdade nela; os números não são os do artigo. Tudo sai deste arquivo. */
(function(){
/* ---------- amostra sintética (CFO e ACC sobre o ativo) e regressões ---------- */
const mulberry = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rnd = mulberry(56);
const gau = () => { const u = rnd() || 1e-9, v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const N = 100, firms = [];
for (let i = 0; i < N; i++) {
  const cf = 0.07 + 0.04 * gau(), ac = 0.05 * gau();
  firms.push({cf, ac, e: cf + ac, e1: 0.01 + 0.50 * ac + 0.85 * cf + 0.025 * gau()});
}
function ols(X, y) {
  const n = X[0].length, M = []; for (let i = 0; i < n; i++) M.push(Array(n + 1).fill(0));
  X.forEach((r, k) => { for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) M[i][j] += r[i] * r[j]; M[i][n] += r[i] * y[k]; } });
  for (let c = 0; c < n; c++) {
    let m = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[m][c])) m = r;
    [M[c], M[m]] = [M[m], M[c]];
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  return M.map((r, i) => r[n] / r[i]);
}
const [g0, ga, gc] = ols(firms.map(f => [1, f.ac, f.cf]), firms.map(f => f.e1));     // lucro(t+1) em ACC(t) e CFO(t)
const [h0, he] = ols(firms.map(f => [1, f.e]), firms.map(f => f.e1));                // lucro(t+1) em lucro(t): persistência única
const sorted = firms.slice().sort((a, b) => a.ac - b.ac);
const dec = []; for (let k = 0; k < 10; k++) {
  const G = sorted.slice(k * 10, k * 10 + 10), m = f => G.reduce((s, x) => s + f(x), 0) / G.length;
  dec.push({ac: m(f => f.ac), real: m(f => f.e1), naive: m(f => h0 + he * f.e), err: m(f => f.e1 - (h0 + he * f.e))});
}

/* Tomadora S.A. (R$ milhões) */
const A = 1000, NI = 112, CFO = 68, TA = NI - CFO, DS = 80, POL = 1.15;       // DS = parcela anual (principal + juros); política: cobertura ≥ 1,15×
const acT = TA / A, cfT = CFO / A, eT = NI / A;
const pN = (h0 + he * eT) * A, pS = (g0 + ga * acT + gc * cfT) * A;           // projeção ingênua × separando accruals e caixa
const cvN = pN / DS, cvS = pS / DS, need = POL * DS, gap = pN - pS;
const shAc = TA / NI, e1 = dec[0].err, e10 = dec[9].err;

/* formatação pt-BR */
const mn = '−';
const nf = (v, d = 1) => { const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (v < 0 && +a !== 0 ? mn : '') + p[0] + (p[1] ? ',' + p[1] : ''); };
const pc = (v, d = 1) => nf(v * 100, d) + '%';
const tx = (v, d = 1) => nf(v, d).replace(',', '{,}').replace(/\./g, '\\,').replace('−', '-');
const tp = (v, d = 1) => tx(v * 100, d) + '\\%';
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];

DL.model({
  id:'sloan', name:'Sloan (accruals)', full:'A anomalia dos accruals: o lucro em caixa persiste mais que o lucro em accruals', year:1996,
  authors:'Richard G. Sloan', venue:'The Accounting Review',
  fam:'cont', tipo:'det', apps:['credito'],
  summary:`Parte do lucro vem do caixa, parte de accruals, e o accrual persiste menos. Na amostra sintética, a persistência é ${nf(ga,2)} para accruals e ${nf(gc,2)} para caixa. O Banco projeta o lucro da Tomadora separando as duas partes.`,
  diaTitle:'lucro = accrual + caixa → persistência → regressão → decis → projeção → cobertura',
  vb:'0 0 960 560',
  legend:['box','edge'],
  diagram: D => {
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'middle',s:n,n,hot:[n],size:10.5},o||{}));
    const L = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'start'},o||{}));
    const ln = (x1,y1,x2,y2,n,o)=>{ o = o||{}; return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.col||'#9aa7b5'}" stroke-width="${o.w||1}" stroke-linecap="round"${o.dash?` stroke-dasharray="${o.dash}"`:''} ${D.dat({s:o.s!=null?o.s:n,n,hot:o.hot||[]})}/>`; };
    const rect = (x,y,w,h,n,fill,op,s)=>`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(h,1).toFixed(1)}" rx="2" fill="${fill}" fill-opacity="${op||.82}" ${D.dat({s:s!=null?s:n,n})}/>`;
    /* barra empilhada (plate 1) */
    const sc = 1.05, by0 = 232;
    const hC = CFO * sc, hA = TA * sc;
    /* barras de erro por decil (plate 4) */
    const dx0 = 372, dw = 24, dgap = 4, zy = 464, es = 1800;         // es: px por unidade de erro (1% = 20 px)
    let dbars = '', dlab = '';
    dec.forEach((d, k) => {
      const x = dx0 + k * (dw + dgap), h = Math.abs(d.err) * es;
      dbars += rect(x, d.err >= 0 ? zy - h : zy, dw, h, 3, d.err >= 0 ? HUE[0] : HUE[1], .85);
      dlab += T(x + dw / 2, 510, String(k + 1), 3, {size:10.5, hot:[]});
    });
    /* persistência (plate 2): espessura da linha = coeficiente */
    return `
    <!-- 1. Lucro = accrual + caixa -->
    ${D.plate({x:16,y:40,w:304,h:250,label:'TOMADORA S.A. · LUCRO = ACCRUAL + CAIXA',tw:262,s:0,n:0,hot:[0]})}
    ${rect(44,by0-hC,64,hC,0,HUE[0],.8)}${rect(44,by0-hC-hA,64,hA,0,HUE[1],.85)}
    ${T(76,by0+16,'lucro '+NI,0,{size:11.5,c:'tmb'})}
    ${L(122,by0-hC/2+4,'caixa operacional  R$ '+CFO+' mi',0,{size:11,c:'tmb'})}
    ${L(122,by0-hC/2+20,pc(cfT)+' do ativo',0,{size:10.5})}
    ${L(122,by0-hC-hA/2+4,'accruals  R$ '+TA+' mi',0,{size:11,c:'tmb'})}
    ${L(122,by0-hC-hA/2+20,pc(acT)+' do ativo',0,{size:10.5})}
    ${D.brace({y1:by0-hC-hA,y2:by0,x:112,label:'',s:0,n:0,hot:[0]})}
    ${T(168,72,'lucro = R$ '+NI+' mi = '+pc(eT)+' do ativo',0,{size:11.5,c:'tmb'})}
    ${T(168,266,'accrual = '+pc(shAc,0)+' do lucro: o caixa não confirma',0,{size:10.5})}
    <!-- 2. Persistência -->
    ${D.plate({x:16,y:316,w:304,h:224,label:'PERSISTÊNCIA: QUANTO DO LUCRO VOLTA',tw:262,s:1,n:1,hot:[1]})}
    ${D.edge([[168,290],[168,314]],{s:1,n:1,flow:false})}
    ${D.box({x:32,y:352,w:108,h:44,t:'Accruals t',sub:pc(acT),fs:13,s:1,n:1,badge:false,c:'soft'})}
    ${D.box({x:32,y:430,w:108,h:44,t:'Caixa t',sub:pc(cfT),fs:13,s:1,n:1,badge:false,c:'soft'})}
    ${D.box({x:212,y:388,w:92,h:48,t:'Lucro t+1',sub:'a projetar',fs:13,s:1,n:1,badge:false,c:'gold'})}
    ${ln(142,374,210,408,1,{col:HUE[1],w:2+ga*10})}
    ${ln(142,452,210,420,1,{col:HUE[0],w:2+gc*10})}
    ${T(172,366,'γa = '+nf(ga,2),1,{size:11,c:'tmb'})}${T(172,466,'γc = '+nf(gc,2),1,{size:11,c:'tmb'})}
    ${T(168,500,'espessura da seta = persistência',1,{c:'t2'})}
    ${T(168,520,'accrual reverte; caixa continua',1,{c:'t2'})}
    <!-- 3. Regressão -->
    ${D.plate({x:344,y:40,w:300,h:304,label:'REGRESSÃO OLS · '+N+' EMPRESAS (sim.)',tw:262,s:2,n:2,hot:[2]})}
    ${D.edge([[320,170],[344,170]],{s:2,n:2,flow:false})}
    ${T(494,68,'E(t+1) = γ₀ + γa·ACC(t) + γc·CFO(t)',2,{size:11,c:'tmb'})}
    ${[['γ₀',g0,'nível'],['γa',ga,'persistência do accrual'],['γc',gc,'persistência do caixa']].map((c,i)=>
      D.box({x:362,y:90+i*50,w:84,h:38,t:c[0],sub:nf(c[1],3),fs:14,s:2,n:2,badge:false,c:i===1?'gold':(i===2?'soft':'')})+L(458,114+i*50,c[2],2,{size:11})).join('')}
    ${ln(362,250,626,250,2,{col:'#9aa7b5',dash:'3 3',s:2,hot:[]})}
    ${T(494,270,'ingênuo: E(t+1) = h₀ + γe·E(t)',2,{size:11,c:'tmb'})}
    ${D.box({x:362,y:282,w:84,h:38,t:'γe',sub:nf(he,3),fs:14,s:2,n:2,badge:false})}
    ${L(458,306,'um γ só para o lucro todo',2,{size:11})}
    <!-- 4. Decis -->
    ${D.plate({x:344,y:364,w:300,h:176,label:'ERRO DA PROJEÇÃO INGÊNUA POR DECIL',tw:262,s:3,n:3,hot:[3]})}
    ${D.edge([[494,344],[494,364]],{s:3,n:3,flow:false})}
    ${ln(dx0-6,zy,dx0+10*(dw+dgap)+2,zy,3,{col:'#7b8794'})}
    ${dbars}${dlab}
    ${T(494,394,'erro: decil 1 = '+nf(e1*100,1)+' pp · decil 10 = '+nf(e10*100,1)+' pp',3,{size:10.5,c:'tmb'})}
    ${T(494,412,'azul: acima da projeção · laranja: abaixo',3,{size:10,c:'t2'})}
    ${T(494,528,'decil de accruals (1 = menores) · E = lucro / ativo',3,{c:'t2',hot:[]})}
    <!-- 5. Projeção -->
    ${D.plate({x:668,y:40,w:276,h:304,label:'PROJEÇÃO DO LUCRO · ANO t+1',tw:204,s:4,n:4,hot:[4]})}
    ${D.edge([[644,192],[668,192]],{s:4,n:4})}
    ${D.bars({x:700,y:92,w:200,h:126,vals:[pN,pS],max:130,gap:40,labels:['ingênua','accrual ≠ caixa'],lsize:11,s:4,n:4,op:.85,cols:(i)=>i?HUE[1]:HUE[0]})}
    ${T(740,92+126-126*pN/130-6,nf(pN,1),4,{size:13,c:'tmb'})}${T(860,92+126-126*pS/130-6,nf(pS,1),4,{size:13,c:'tmb'})}
    ${L(684,252,'ingênua:  '+nf(h0,3)+' + '+nf(he,3)+'·'+nf(eT,3)+' = '+nf(pN/A,4),4,{size:10.5,c:'tmb'})}
    ${L(684,272,'separada: '+nf(g0,3)+' + '+nf(ga,3)+'·'+nf(acT,3),4,{size:10.5,c:'tmb'})}
    ${L(684,288,'          + '+nf(gc,3)+'·'+nf(cfT,3)+' = '+nf(pS/A,4),4,{size:10.5,c:'tmb'})}
    ${L(684,304,'(× ativo R$ '+nf(A,0)+' mi)',4,{size:10.5,c:'t2'})}
    ${L(684,326,'diferença: R$ '+nf(gap,1)+' mi a menos',4,{size:11.5,c:'tmb'})}
    <!-- 6. Cobertura -->
    ${D.plate({x:668,y:364,w:276,h:176,label:'COBERTURA DO SERVIÇO DA DÍVIDA',tw:240,s:5,n:5,hot:[5]})}
    ${D.edge([[806,344],[806,364]],{s:5,n:5,flow:false})}
    ${L(684,394,'parcela R$ '+DS+' mi · piso '+nf(POL,2)+'× = R$ '+nf(need,0),5,{size:10.5,c:'tmb'})}
    ${D.box({x:684,y:404,w:244,h:34,t:'ingênua: '+nf(cvN,2)+'× ≥ '+nf(POL,2)+'× → passa',fs:13,s:5,n:5,badge:false,c:'soft'})}
    ${D.box({x:684,y:446,w:244,h:34,t:'separada: '+nf(cvS,2)+'× < '+nf(POL,2)+'× → falha',fs:13,s:5,n:5,badge:false})}
    ${D.box({x:684,y:488,w:244,h:42,t:'Reduzir limite ou pedir garantia',fs:13,s:5,n:5,c:'gold'})}
    `;
  },
  steps:[
    {t:'Lucro = ACC + caixa', d:'a parte sem caixa', cap:`O Banco abre o lucro da Tomadora S.A. em duas partes. Do lucro líquido de R$ ${NI} mi, R$ ${CFO} mi entraram em caixa (CFO) e R$ ${TA} mi são <b>accruals</b>, lucro reconhecido sem caixa. Sobre o ativo de R$ ${nf(A,0)} mi, são ${pc(cfT)} de caixa e ${pc(acT)} de accruals.`,
      sym:[['ACC','accruals (lucro − caixa operacional)'],['CFO','fluxo de caixa operacional'],['A','ativo total médio']],
      ex:`NI=ACC+CFO:\\ ${NI}=${TA}+${CFO}\\ \\text{(R\\$ mi)}`},
    {t:'Persistência', d:'accrual reverte', cap:`A tese de Sloan: o lucro de um ano prevê o do seguinte, mas as duas partes persistem de modo diferente. O caixa tende a se repetir; o accrual, que depende de estimativas, tende a reverter. Se o coeficiente de ACC for menor que o de CFO, tratar o lucro como um bloco só erra a projeção.`,
      sym:[['\\gamma_a','persistência do accrual'],['\\gamma_c','persistência do caixa']],
      ex:`\\gamma_a<\\gamma_c`},
    {t:'Regressão OLS', d:`${N} empresas (sim.)`, cap:`Na amostra <b>sintética</b> de ${N} empresas, a regressão do lucro do ano seguinte em ACC e CFO dá γa = ${nf(ga,3)} e γc = ${nf(gc,3)}. Tratando o lucro como um bloco (modelo ingênuo), a persistência única é γe = ${nf(he,3)}, uma média das duas. O resultado segue o DGP que simulei, não o do artigo.`,
      sym:[['\\gamma_e','persistência do lucro agregado (modelo ingênuo)']],
      ex:`\\hat\\gamma_a=${tx(ga,3)}<\\hat\\gamma_c=${tx(gc,3)};\\quad\\hat\\gamma_e=${tx(he,3)}`},
    {t:'Decis de accruals', d:'erro por decil', cap:`Ordenando as ${N} empresas por accruals, o modelo ingênuo erra de forma sistemática. Nos decis de accruals mais altos o lucro realizado fica abaixo da projeção (decil 10: ${nf(e10*100,1)} pp do ativo); nos mais baixos, acima (decil 1: ${nf(e1*100,1)} pp). É o análogo, em lucro, da anomalia que Sloan encontrou nos retornos.`,
      sym:[['\\text{erro}','lucro realizado menos projeção ingênua']],
      ex:`\\overline{erro}_{D1}=${tx(e1*100,1)}\\,\\text{pp};\\quad\\overline{erro}_{D10}=${tx(e10*100,1)}\\,\\text{pp}`},
    {t:'Projeção da Tomadora', d:'dois modelos', cap:`Para a Tomadora (ACC = ${pc(acT)}, CFO = ${pc(cfT)}, lucro = ${pc(eT)} do ativo), o modelo ingênuo projeta lucro de R$ ${nf(pN,1)} mi no ano seguinte. Separando as partes, a projeção cai para R$ ${nf(pS,1)} mi: ${pc(shAc,0)} do lucro de hoje é accrual, e ele pesa menos na previsão. A diferença é R$ ${nf(gap,1)} mi.`,
      sym:[['\\widehat{NI}_{t+1}','lucro projetado do ano seguinte']],
      ex:`\\widehat{NI}=${tx(g0,3)}+${tx(ga,3)}(${tx(acT,3)})+${tx(gc,3)}(${tx(cfT,3)})=${tx(pS/A,4)}`},
    {t:'Cobertura', d:`política ≥ ${nf(POL,2)}×`, cap:`A Tomadora deve R$ ${DS} mi por ano (principal e juros) e a política do Banco pede cobertura de ${nf(POL,2)}× pelo lucro projetado, ou R$ ${nf(need,0)} mi. A projeção ingênua dá ${nf(cvN,2)}× e passa; a separada dá ${nf(cvS,2)}× e falha. Limite, prazo ou garantia são revistos antes de contratar. Parcela e política são premissas do exemplo.`,
      sym:[['DSC','cobertura do serviço da dívida pelo lucro projetado']],
      ex:`\\dfrac{${tx(pN,1)}}{${DS}}=${tx(cvN,2)}\\ \\to\\ \\dfrac{${tx(pS,1)}}{${DS}}=${tx(cvS,2)}<${tx(POL,2)}`, ms:5600}
  ],
  fm:[
    {n:0, tex:'NI_t=ACC_t+CFO_t', lbl:'lucro = accruals + caixa operacional'},
    {n:1, tex:'\\gamma_a<\\gamma_c', lbl:'hipótese: o accrual persiste menos que o caixa'},
    {n:2, tex:'\\dfrac{NI_{t+1}}{A}=\\gamma_0+\\gamma_a\\dfrac{ACC_t}{A}+\\gamma_c\\dfrac{CFO_t}{A}+\\nu_{t+1}', lbl:'regressão do lucro seguinte nas duas partes', hot:[2,4]},
    {n:2, tex:'\\dfrac{NI_{t+1}}{A}=h_0+\\gamma_e\\dfrac{NI_t}{A}+\\nu_{t+1}', lbl:'modelo ingênuo: persistência única do lucro'},
    {n:3, tex:'erro_i=\\dfrac{NI_{i,t+1}}{A}-\\left(h_0+\\gamma_e\\dfrac{NI_{it}}{A}\\right)', lbl:'erro da projeção ingênua, média por decil de ACC'},
    {n:4, tex:'\\widehat{NI}_{t+1}=A\\left(\\hat\\gamma_0+\\hat\\gamma_a\\dfrac{ACC_t}{A}+\\hat\\gamma_c\\dfrac{CFO_t}{A}\\right)', lbl:'lucro projetado da Tomadora'},
    {n:5, tex:'DSC=\\dfrac{\\widehat{NI}_{t+1}}{\\text{parcela anual}}\\ \\ge\\ 1{,}15', lbl:'cobertura contra a política do Banco (premissa do exemplo)'}
  ],
  charts:[
    {name:'Realizado × projeção', prov:'sim', note:`Média por decil de accruals na amostra <b>sintética</b> de ${N} empresas (semente fixa; lucro/ativo). O modelo ingênuo (γe = ${nf(he,3)}) supera os accruals altos e subestima os baixos; no decil 10, ${nf(dec[9].real*100,1)}% realizado contra ${nf(dec[9].naive*100,1)}% projetado.`,
      fn: api => DL.C.lines({series:[
          {name:'Lucro realizado (t+1)', pts:dec.map((d, k) => [k + 1, d.real]), col:DL.SER[1]},
          {name:'Projeção ingênua', pts:dec.map((d, k) => [k + 1, d.naive]), col:DL.SER[0], dash:[6, 4]}
        ], points:dec.map((d, k) => ({x:k + 1, y:d.real, r:3.5, col:DL.SER[1]})),
        xmin:1, xmax:10, ymin:0.04, ymax:0.13, xl:'decil de accruals (1 = menores)', yl:'lucro (t+1) / ativo', xf:v => String(v), yf:v => nf(v * 100, 0) + '%', tf:v => nf(v * 100, 2) + '%', nx:9, ny:5})(api)},
    {name:'Persistência', prov:'sim', note:`OLS na amostra sintética: caixa ${nf(gc,3)}, accruals ${nf(ga,3)} e lucro agregado ${nf(he,3)}. A ordem caixa > accrual vem do DGP simulado (0,85 e 0,50), não de dados reais.`,
      fn: api => DL.C.bars({horiz:false, cats:['Caixa (γc)', 'Lucro agregado (γe)', 'Accruals (γa)'], series:[{name:'persistência do lucro (t+1)', vals:[gc, he, ga], colf:i => [DL.SER[0], DL.SER[2], DL.SER[1]][i]}], dec:3, catHead:'Componente', yl:'coeficiente', ny:5, max:1, hl:[2]})(api)},
    {name:'Cobertura', prov:'calc', note:`Contas exatas: projeção ingênua R$ ${nf(pN,1)} mi e separada R$ ${nf(pS,1)} mi (coeficientes da amostra sintética) contra os R$ ${nf(need,0)} mi exigidos pela política (${nf(POL,2)} × parcela de R$ ${DS} mi, premissas do exemplo).`,
      fn: api => DL.C.bars({horiz:false, cats:['Projeção ingênua', 'Accruals separados'], series:[{name:'lucro projetado t+1 (R$ mi)', vals:[pN, pS], colf:i => DL.SER[i === 0 ? 0 : 1]}], dec:1, catHead:'Modelo', yl:'R$ milhões', ny:5, max:110, min:0, ref:{v:need, label:'política ' + nf(need, 0)}, hl:[1]})(api)}
  ],
  cards:{
    oque:'Separa o lucro em caixa e accruals e mostra que o accrual persiste menos no ano seguinte. Quem projeta o lucro tratando as duas partes como iguais superestima as empresas com muito accrual.',
    intuicao:'Lucro em caixa já aconteceu; accrual é uma estimativa que o próximo ano pode corrigir. Quanto maior a fatia sem caixa, menos do lucro de hoje se repete amanhã.',
    quando:'Ao projetar o lucro de um tomador para dimensionar limite, prazo e covenants; na análise de ações com muito accrual; sempre que o lucro reportado cresce mais que o caixa operacional.',
    limite:'Accruals também carregam crescimento legítimo e capital de giro sazonal; nem todo accrual alto é manipulação. A estimativa depende de amostra grande e comparável, e a anomalia em preços pode ter sido arbitrada depois do artigo.',
    custo:'Baixo: duas regressões simples. O trabalho está nos dados (balanço e fluxo de caixa de uma centena de empresas comparáveis) e na decisão do analista sobre o que fazer com a diferença.'
  },
  refs:[
    {k:'paper', t:'Sloan, R. G. (1996). Do Stock Prices Fully Reflect Information in Accruals and Cash Flows about Future Earnings? The Accounting Review, 71(3), 289–315.'}
  ],
  books:[['penman','Qualidade do lucro, accruals e reformulação das demonstrações']]
});
})();
