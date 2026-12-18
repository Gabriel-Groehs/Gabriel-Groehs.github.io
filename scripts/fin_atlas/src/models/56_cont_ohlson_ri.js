/* Modelo de lucro residual — Ohlson (1995), com superávit limpo e dinâmica linear da informação (sem outras informações, v = 0).
   Exemplo: o valor patrimonial de um Banco (R$ bilhões): PL de abertura 10,0, ROE 16%, custo de capital próprio 12%, dividendos 0,6,
   persistência do lucro anormal ω = 0,60 e preço de mercado de 12,0 (premissas ilustrativas, não dados de banco real).
   Tudo sai de run(); contas conferidas em Python. */
(function(){
const P = {bv0:10.0, roe:0.16, ke:0.12, div:0.6, w:0.60, mkt:12.0};
function run(x) {
  const o = Object.assign({}, P, x || {});
  const ni = o.roe * o.bv0, bv = o.bv0 + ni - o.div, xa = ni - o.ke * o.bv0;      // superávit limpo, lucro anormal
  const a1 = o.w / (1 + o.ke - o.w), V = bv + a1 * xa;
  const proj = []; for (let k = 0; k <= 6; k++) proj.push(xa * Math.pow(o.w, k));
  const q = o.w / (1 + o.ke);
  const pv = proj.map((v, k) => v / Math.pow(1 + o.ke, k));                       // VP de x(k) ao valor de hoje (k = 0 é o próprio lucro anormal)
  const pv15 = pv.slice(1, 6).reduce((s, v) => s + v, 0), pvT = a1 * xa - pv15;
  const wImp = (o.mkt - bv) / xa * (1 + o.ke) / (1 + (o.mkt - bv) / xa);          // ω implícito no preço de mercado
  return {o, ni, bv, xa, a1, V, proj, pv, pv15, pvT, pb:V / bv, wImp, spread:o.roe - o.ke};
}
const B = run(), O = B.o, S = run({roe:0.13});          // S: stress de provisões (ROE 13%)
const Vw = (w, ke) => { const r = run({w, ke}); return r.V; };
const nf = (v, d = 1) => { const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (v < 0 && +a !== 0 ? '−' : '') + p[0] + (p[1] ? ',' + p[1] : ''); };
const pc = (v, d = 1) => nf(v * 100, d) + '%';
const tx = (v, d = 1) => nf(v, d).replace(',', '{,}').replace(/\./g, '\\,').replace('−', '-');
const tp = (v, d = 0) => tx(v * 100, d) + '\\%';
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const dV = S.V - B.V, dVp = S.V / B.V - 1;

DL.model({
  id:'ohlson_ri', name:'Ohlson (lucro residual)', full:'Valor do banco = patrimônio + valor presente do lucro acima do custo de capital', year:1995,
  authors:'James A. Ohlson', venue:'Contemporary Accounting Research',
  fam:'cont', tipo:'val', apps:['banco'],
  summary:`O valor de um banco é o patrimônio mais o valor presente do lucro acima do custo do capital próprio, que se esvai com persistência ω. Com ROE de ${pc(O.roe,0)} e custo de ${pc(O.ke,0)}, o Banco vale R$ ${nf(B.V,2)} bi.`,
  diaTitle:'superávit limpo → lucro anormal → persistência ω → valor presente → V → stress',
  vb:'0 0 960 560',
  legend:['box','edge'],
  diagram: D => {
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'middle',s:n,n,hot:[n],size:10.5},o||{}));
    const L = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'start'},o||{}));
    const ln = (x1,y1,x2,y2,n,o)=>{ o = o||{}; return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.col||'#9aa7b5'}" stroke-width="${o.w||1}"${o.dash?` stroke-dasharray="${o.dash}"`:''} ${D.dat({s:o.s!=null?o.s:n,n,hot:o.hot||[]})}/>`; };
    const rect = (x,y,w,h,n,fill,op)=>`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(h,1).toFixed(1)}" rx="2" fill="${fill}" fill-opacity="${op||.82}" ${D.dat({s:n,n})}/>`;
    /* barras do lucro anormal (plate 3) */
    const cx0 = 370, cw = 30, cgap = 8, cy0 = 252, ch = 150;
    let cb = '';
    B.proj.forEach((v, k) => { const h = ch * v / B.xa, x = cx0 + k * (cw + cgap);
      cb += rect(x, cy0 - h, cw, h, 2, HUE[2], k ? .8 : .95) + T(x + cw / 2, cy0 - h - 5, nf(v, 2), 2, {size:10, c:'tmb'}) + T(x + cw / 2, cy0 + 13, k ? '+' + k : 't', 2, {size:10.5, hot:[]}); });
    /* tabela de valor presente (plate 4) */
    const cols = [1,2,3,4,5];
    return `
    <!-- 1. Superávit limpo -->
    ${D.plate({x:16,y:40,w:304,h:250,label:'SUPERÁVIT LIMPO · BANCO (R$ BI)',tw:226,s:0,n:0,hot:[0]})}
    ${D.box({x:34,y:78,w:100,h:44,t:'PL abertura',sub:nf(O.bv0,1),fs:13,s:0,n:0,badge:false,c:'soft'})}
    ${D.op({x:148,y:100,r:11,t:'+',s:0,n:0})}
    ${D.box({x:162,y:78,w:116,h:44,t:'Lucro líquido',sub:nf(B.ni,1)+' (ROE '+pc(O.roe,0)+')',fs:13,s:0,n:0,badge:false})}
    ${D.op({x:148,y:152,r:11,t:'−',s:0,n:0})}
    ${D.box({x:162,y:130,w:116,h:44,t:'Dividendos',sub:nf(O.div,1),fs:13,s:0,n:0,badge:false,c:'soft'})}
    ${D.edge([[84,122],[84,200],[130,200]],{s:0,n:0,flow:false})}
    ${D.edge([[220,174],[220,200],[190,200]],{s:0,n:0,flow:false})}
    ${D.box({x:130,y:184,w:150,h:50,t:'PL final = '+nf(B.bv,1),sub:nf(O.bv0,1)+' + '+nf(B.ni,1)+' − '+nf(O.div,1),fs:14,s:0,n:0,c:'gold'})}
    ${T(168,262,'todo resultado passa pelo lucro e pelo PL',0,{c:'t2'})}
    ${T(168,278,'(clean surplus): sem ajustes diretos no PL',0,{c:'t2'})}
    <!-- 2. Lucro anormal -->
    ${D.plate({x:16,y:316,w:304,h:224,label:'LUCRO ANORMAL = LUCRO − KE × PL',tw:236,s:1,n:1,hot:[1]})}
    ${D.edge([[168,290],[168,314]],{s:1,n:1,flow:false})}
    ${D.bars({x:44,y:350,w:118,h:98,vals:[O.roe,O.ke],max:0.20,gap:24,labels:['ROE','Ke'],lsize:11,s:1,n:1,op:.85,cols:(i)=>i?HUE[3]:HUE[0]})}
    ${T(68,350+98-98*O.roe/0.2-5,pc(O.roe,0),1,{size:12,c:'tmb'})}${T(131,350+98-98*O.ke/0.2-5,pc(O.ke,0),1,{size:12,c:'tmb'})}
    ${D.box({x:182,y:350,w:124,h:56,t:'xᵃ₀ = '+nf(B.xa,2),sub:nf(B.ni,1)+' − '+pc(O.ke,0)+' × '+nf(O.bv0,1),fs:15,s:1,n:1,c:'gold'})}
    ${T(168,486,'só o excesso de ROE sobre Ke cria valor:',1,{c:'t2'})}
    ${T(168,504,'spread de '+nf(B.spread*100,1)+' pp sobre R$ '+nf(O.bv0,1)+' bi',1,{c:'t2'})}
    <!-- 3. Persistência -->
    ${D.plate({x:344,y:40,w:300,h:304,label:'PERSISTÊNCIA ω = '+nf(O.w,2),tw:186,s:2,n:2,hot:[2]})}
    ${D.edge([[320,170],[344,170]],{s:2,n:2,flow:false})}
    ${T(494,70,'lucro anormal projetado (R$ bi)',2,{size:11,c:'tmb'})}
    ${ln(cx0-6,cy0,cx0+7*(cw+cgap)-2,cy0,2,{col:'#7b8794'})}
    ${cb}
    ${D.box({x:362,y:284,w:268,h:42,t:'x'+'ᵃ'+'(t+1) = ω · x'+'ᵃ'+'(t) + ε',sub:'cada ano resta '+pc(O.w,0)+' do excesso',fs:13,s:2,n:2,badge:false})}
    <!-- 4. Valor presente -->
    ${D.plate({x:344,y:364,w:300,h:176,label:'VALOR PRESENTE · KE '+pc(O.ke,0),tw:220,s:3,n:3,hot:[3]})}
    ${D.edge([[494,344],[494,364]],{s:3,n:3,flow:false})}
    ${L(360,394,'ano',3,{size:10,c:'t2'})}${L(360,414,'x',3,{size:10,c:'t2'})}${L(360,434,'VP',3,{size:10,c:'t2'})}
    ${cols.map((k,i)=>T(396+i*40,394,String(k),3,{size:10.5,c:'tmb'})+T(396+i*40,414,nf(B.proj[k],3),3,{size:10})+T(396+i*40,434,nf(B.pv[k],3),3,{size:10,c:'tmb'})).join('')}
    ${ln(572,382,572,440,3,{col:'#c3ccd6',dash:'2 3'})}${T(604,394,'6+',3,{size:10.5,c:'tmb'})}${T(604,434,nf(B.pvT,3),3,{size:10,c:'tmb'})}
    ${ln(356,446,632,446,3,{col:'#9aa7b5',dash:'3 3'})}
    ${D.box({x:362,y:456,w:268,h:66,t:'Σ VP = '+nf(B.pv15,3)+' + '+nf(B.pvT,3)+' = '+nf(B.a1*B.xa,3),sub:'ω/(1+Ke−ω) × x'+'ᵃ'+'₀ = '+nf(B.a1,3)+' × '+nf(B.xa,2),fs:14,s:3,n:3,c:'gold'})}
    <!-- 5. Valor -->
    ${D.plate({x:668,y:40,w:276,h:304,label:'VALOR DO BANCO · V = PL + α₁·x'+'ᵃ',tw:250,s:4,n:4,hot:[4]})}
    ${D.edge([[644,192],[668,192]],{s:4,n:4})}
    ${D.bars({x:700,y:88,w:90,h:118,vals:[B.bv,B.V],max:13,gap:20,labels:['PL₀','Valor V'],lsize:11,s:4,n:4,op:.85,cols:(i)=>i?HUE[1]:HUE[0]})}
    ${T(717,88+118-118*B.bv/13-5,nf(B.bv,1),4,{size:12,c:'tmb'})}${T(772,88+118-118*B.V/13-5,nf(B.V,2),4,{size:12,c:'tmb'})}
    ${D.box({x:830,y:92,w:100,h:50,t:'P/PL',sub:nf(B.pb,2)+'×',fs:15,s:4,n:4,badge:false,c:'gold'})}
    ${L(684,244,'V = '+nf(B.bv,1)+' + '+nf(B.a1,3)+' × '+nf(B.xa,2)+' = '+nf(B.V,2),4,{size:11.5,c:'tmb'})}
    ${L(684,266,'preço de mercado R$ '+nf(O.mkt,1)+' bi (premissa)',4,{size:11})}
    ${L(684,286,'⇒ ω implícito = '+nf(B.wImp,2),4,{size:11.5,c:'tmb'})}
    ${L(684,308,'o mercado espera lucro anormal mais durável',4,{size:10,c:'t2'})}
    <!-- 6. Stress -->
    ${D.plate({x:668,y:364,w:276,h:176,label:'STRESS DE PROVISÕES',tw:166,s:5,n:5,hot:[5]})}
    ${D.edge([[806,344],[806,364]],{s:5,n:5,flow:false})}
    ${L(684,394,'custo de crédito ↑ → ROE '+pc(O.roe,0)+' → '+pc(S.o.roe,0),5,{size:11,c:'tmb'})}
    ${D.box({x:684,y:406,w:116,h:44,t:'x'+'ᵃ'+'₀',sub:nf(B.xa,2)+' → '+nf(S.xa,2),fs:13,s:5,n:5,badge:false,c:'soft'})}
    ${D.box({x:812,y:406,w:116,h:44,t:'PL₀',sub:nf(B.bv,1)+' → '+nf(S.bv,1),fs:13,s:5,n:5,badge:false,c:'soft'})}
    ${D.box({x:684,y:462,w:244,h:62,t:'V: '+nf(B.V,2)+' → '+nf(S.V,2),sub:nf(dV,2)+' bi ('+nf(dVp*100,1)+'%) · P/PL '+nf(S.pb,2)+'×',fs:14,s:5,n:5,c:'gold'})}
    `;
  },
  steps:[
    {t:'Superávit limpo', d:'PL final', cap:`O modelo parte da contabilidade: o patrimônio de fechamento do Banco é o de abertura mais o lucro menos os dividendos (<i>clean surplus</i>). Com PL de R$ ${nf(O.bv0,1)} bi, lucro de R$ ${nf(B.ni,1)} bi (ROE de ${pc(O.roe,0)}) e dividendos de R$ ${nf(O.div,1)} bi, o PL vai a R$ ${nf(B.bv,1)} bi. Números ilustrativos, não de um banco real.`,
      sym:[['BV','patrimônio líquido (book value)'],['d','dividendos'],['x','lucro líquido']],
      ex:`BV_t=${tx(O.bv0,1)}+${tx(B.ni,1)}-${tx(O.div,1)}=${tx(B.bv,1)}`},
    {t:'Lucro anormal', d:'lucro − Ke × PL', cap:`O capital próprio não é de graça: o acionista exige ${pc(O.ke,0)} ao ano. O <b>lucro anormal</b> é o lucro menos esse custo sobre o PL de abertura: ${nf(B.ni,1)} − ${pc(O.ke,0)} × ${nf(O.bv0,1)} = R$ ${nf(B.xa,2)} bi. Banco que ganha só o custo de capital vale o próprio PL; o valor extra vem do excesso de ROE sobre Ke.`,
      sym:[['x^a','lucro anormal (abnormal earnings)'],['r','custo de capital próprio (aqui, a taxa de desconto)']],
      ex:`x^a_t=${tx(B.ni,1)}-${tx(O.ke,2)}\\times${tx(O.bv0,1)}=${tx(B.xa,2)}`},
    {t:'Persistência ω', d:'o excesso se esvai', cap:`Ohlson supõe que o lucro anormal segue uma dinâmica linear: cada ano retém a fração ω do anterior, mais um choque. Com ω = ${nf(O.w,2)}, o excesso de R$ ${nf(B.xa,2)} bi cai a R$ ${nf(B.proj[1],2)} bi, R$ ${nf(B.proj[2],3)} bi... A concorrência e a regulação corroem o ROE acima de Ke; é isso que o ω resume.`,
      sym:[['\\omega','persistência do lucro anormal (0 ≤ ω < 1)'],['\\varepsilon','choque aleatório de média zero']],
      ex:`x^a_{t+1}=${tx(O.w,2)}\\times${tx(B.xa,2)}=${tx(B.proj[1],2)}`},
    {t:'Valor presente', d:'Σ descontada', cap:`Descontando cada lucro anormal a ${pc(O.ke,0)}, o ano 1 vale R$ ${nf(B.pv[1],3)} bi e a soma dos cinco primeiros anos, R$ ${nf(B.pv15,3)} bi; o resto (6 em diante) soma R$ ${nf(B.pvT,3)} bi. O total, R$ ${nf(B.a1 * B.xa,3)} bi, é o que o Banco vale <b>além</b> do patrimônio. A soma infinita tem forma fechada porque a dinâmica é geométrica.`,
      sym:[['PV','valor presente do lucro anormal']],
      ex:`\\sum_{k\\ge1}\\dfrac{\\omega^k x^a_0}{(1+r)^k}=${tx(B.a1 * B.xa,3)}`},
    {t:'Valor do banco', d:'V = PL + α₁·xᵃ', cap:`A fórmula fechada é V = PL + α₁ · x^a, com α₁ = ω / (1 + r − ω) = ${nf(B.a1,3)}. O Banco vale ${nf(B.bv,1)} + ${nf(B.a1,3)} × ${nf(B.xa,2)} = R$ ${nf(B.V,2)} bi (P/PL = ${nf(B.pb,2)}×). Se o mercado paga R$ ${nf(O.mkt,1)} bi, o ω implícito é ${nf(B.wImp,2)}: ele aposta que o excesso de ROE dura mais que o ${nf(O.w,2)} do exemplo.`,
      sym:[['\\alpha_1','multiplicador do lucro anormal'],['V','valor do patrimônio']],
      ex:`V=${tx(B.bv,1)}+${tx(B.a1,3)}(${tx(B.xa,2)})=${tx(B.V,2)}`},
    {t:'Stress de provisões', d:`ROE ${pc(O.roe,0)} → ${pc(S.o.roe,0)}`, cap:`Se o custo de crédito sobe e o ROE cai de ${pc(O.roe,0)} para ${pc(S.o.roe,0)}, o lucro vai a R$ ${nf(S.ni,1)} bi, o lucro anormal a R$ ${nf(S.xa,2)} bi e o PL a R$ ${nf(S.bv,1)} bi. O valor cai de R$ ${nf(B.V,2)} para R$ ${nf(S.V,2)} bi (${nf(dVp*100,1)}%), mantidos Ke e ω. A provisão corrói o PL e o lucro anormal ao mesmo tempo.`,
      sym:[['\\text{stress}','choque de provisões: ROE menor, Ke e ω mantidos']],
      ex:`V=${tx(S.bv,1)}+${tx(S.a1,3)}(${tx(S.xa,2)})=${tx(S.V,2)}\\ \\ (${tx(dVp * 100,1)}\\%)`, ms:5600}
  ],
  fm:[
    {n:0, tex:'BV_t=BV_{t-1}+x_t-d_t', lbl:'superávit limpo: o PL evolui só por lucro e dividendos'},
    {n:1, tex:'x^a_t=x_t-r\\,BV_{t-1}', lbl:'lucro anormal: lucro menos custo do PL de abertura'},
    {n:2, tex:'x^a_{t+1}=\\omega\\,x^a_t+\\varepsilon_{t+1}', lbl:'dinâmica linear do lucro anormal (sem outras informações)'},
    {n:3, tex:'V_t=BV_t+\\sum_{k\\ge1}\\dfrac{E_t[x^a_{t+k}]}{(1+r)^k}', lbl:'valor = PL + valor presente do lucro anormal'},
    {n:4, tex:'V_t=BV_t+\\alpha_1\\,x^a_t', lbl:'forma fechada'},
    {n:4, tex:'\\alpha_1=\\dfrac{\\omega}{1+r-\\omega}', lbl:'multiplicador: 0 se ω = 0; cresce com a persistência'},
    {n:5, tex:'\\Delta V=\\Delta BV+\\alpha_1\\Delta x^a', lbl:'stress: variação do valor do banco'}
  ],
  charts:[
    {name:'Lucro anormal projetado', prov:'calc', note:`Contas exatas das fórmulas sobre o exemplo (R$ bi): x^a(t+k) = ω^k · x^a₀, com ω = ${nf(O.w,2)}. Base: x^a₀ = ${nf(B.xa,2)}; stress (ROE ${pc(S.o.roe,0)}): ${nf(S.xa,2)}. Premissas ilustrativas, não de um banco real.`,
      fn: api => DL.C.bars({horiz:false, cats:['t', '+1', '+2', '+3', '+4', '+5', '+6'], series:[{name:'Base (ROE ' + pc(O.roe,0) + ')', vals:B.proj}, {name:'Stress (ROE ' + pc(S.o.roe,0) + ')', vals:S.proj, col:DL.SER[1]}], dec:3, catHead:'Ano', yl:'R$ bilhões', ny:4, max:0.45, thick:12, hl:[0]})(api)},
    {name:'Valor × persistência ω', prov:'calc', note:`V = PL + ω/(1+r−ω)·x^a, com PL = ${nf(B.bv,1)}. Para Ke = ${pc(O.ke,0)}: x^a = ${nf(B.xa,2)}; para Ke = 14%: x^a = ${nf(run({ke:.14}).xa,2)} e o valor cai. Preço de mercado hipotético: R$ ${nf(O.mkt,1)} bi; ω implícito = ${nf(B.wImp,2)}.`,
      fn: api => { const ws = []; for (let w = 0; w <= 0.901; w += 0.05) ws.push(+w.toFixed(2));
        return DL.C.lines({series:[
          {name:'Ke = ' + pc(O.ke,0), pts:ws.map(w => [w, Vw(w, O.ke)]), col:DL.SER[0]},
          {name:'Ke = 14%', pts:ws.map(w => [w, Vw(w, .14)]), col:DL.SER[3]},
          {name:'Preço de mercado', pts:[[0, O.mkt], [0.9, O.mkt]], col:DL.SER[4], dash:[5, 4]}
        ], points:[{x:O.w, y:B.V, label:'ω = ' + nf(O.w, 2) + ' · V = ' + nf(B.V, 2), dx:8, dy:18, align:'left', col:DL.SER[0]}, {x:B.wImp, y:O.mkt, label:'ω implícito ' + nf(B.wImp, 2), dx:-8, dy:-10, align:'right', col:DL.SER[4]}],
        xmin:0, xmax:0.9, ymin:10.5, ymax:13.5, xl:'persistência ω', yl:'valor V (R$ bi)', xf:v => nf(v, 1), yf:v => nf(v, 1), tf:v => nf(v, 2), nx:9, ny:4})(api); }},
    {name:'Do PL ao valor', prov:'calc', note:`Decomposição do valor (R$ bi): PL ${nf(B.bv,1)} + VP do lucro anormal dos anos 1 a 5 (${nf(B.pv15,3)}) + VP do resto (${nf(B.pvT,3)}) = ${nf(B.V,3)}. Quase todo o prêmio sobre o PL vem dos primeiros anos.`,
      fn: api => DL.C.bars({horiz:false, cats:['PL', 'VP anos 1–5', 'VP 6 em diante', 'Valor V'], series:[{name:'R$ bilhões', vals:[B.bv, B.pv15, B.pvT, B.V], colf:i => [DL.SER[0], DL.SER[2], DL.SER[3], DL.SER[1]][i]}], dec:3, catHead:'Componente', yl:'R$ bilhões', ny:4, max:13, hl:[3]})(api)}
  ],
  cards:{
    oque:'Avalia a empresa como patrimônio contábil mais o valor presente do lucro que excede o custo do capital próprio, o lucro anormal. A dinâmica linear de Ohlson supõe que esse excesso decai com persistência ω.',
    intuicao:'O acionista deve ao banco o custo do seu capital. Só o lucro que passa dessa conta cria valor, e a concorrência o apaga com o tempo; ω diz com que rapidez.',
    quando:'Para avaliar bancos e seguradoras, nos quais o patrimônio (PL) é a base natural do valor, e para ligar ROE, custo de capital e múltiplo P/PL. Também para testar o que o preço de mercado embute de persistência.',
    limite:'Exige superávit limpo; ganhos que vão direto ao PL (por exemplo, marcação de ativos disponíveis para venda) violam o pressuposto. Sem outras informações (v = 0), o modelo é mais simples que o artigo completo, e o resultado é sensível a ω e ao custo de capital.',
    custo:'Baixo: poucas contas. O custo está em estimar com credibilidade o custo de capital, a persistência do ROE em excesso e o PL ajustado por provisões, que são o centro da incerteza num banco.'
  },
  refs:[
    {k:'paper', t:'Ohlson, J. A. (1995). Earnings, Book Values, and Dividends in Equity Valuation. Contemporary Accounting Research, 11(2), 661–687.', u:'https://doi.org/10.1111/j.1911-3846.1995.tb00461.x'},
    {k:'paper', t:'Feltham, G. A.; Ohlson, J. A. (1995). Valuation and Clean Surplus Accounting for Operating and Financial Activities. Contemporary Accounting Research, 11(2), 689–731.', u:'https://doi.org/10.1111/j.1911-3846.1995.tb00462.x'}
  ],
  books:[['penman','Qualidade do lucro, accruals e reformulação das demonstrações']]
});
})();
