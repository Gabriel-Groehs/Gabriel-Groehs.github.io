/* Conservadorismo e assimetria da tempestividade do lucro — Basu (1997).
   Exemplo: o Banco analisa a Tomadora S.A. e um covenant de lucro líquido mínimo. A amostra de 60 empresas-ano é SINTÉTICA
   (PRNG com semente fixa dentro do modelo; DGP: X/P = 6% + 5%·R + 22%·DR·R + ruído): a regressão é estimada de verdade nela,
   mas não é a amostra do artigo. Diagrama, fórmulas e gráficos leem do mesmo run(). */
(function(){
/* ---------- amostra sintética e regressão (R, DR, X/P) ---------- */
const mulberry = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rnd = mulberry(54);
const gau = () => { const u = rnd() || 1e-9, v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const N = 60, obs = [];
for (let i = 0; i < N; i++) {
  const R = 0.05 + 0.30 * gau(), DR = R < 0 ? 1 : 0;
  obs.push({R, DR, x: 0.06 + 0.05 * R + 0.22 * DR * R + 0.025 * gau()});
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
const bt = ols(obs.map(o => [1, o.DR, o.R, o.DR * o.R]), obs.map(o => o.x));
const [a0, a1, b0, b1] = bt, bBad = b0 + b1;
const nBad = obs.filter(o => o.DR).length, nGood = N - nBad;
const r2 = sub => { const P = sub, c = ols(P.map(o => [1, o.R]), P.map(o => o.x)), m = P.reduce((s, o) => s + o.x, 0) / P.length;
  return 1 - P.reduce((s, o) => s + (o.x - c[0] - c[1] * o.R) ** 2, 0) / P.reduce((s, o) => s + (o.x - m) ** 2, 0); };
const R2bad = r2(obs.filter(o => o.DR)), R2good = r2(obs.filter(o => !o.DR));

/* Tomadora S.A.: valor de mercado R$ 800 mi; má notícia de −30%; covenant de lucro líquido ≥ R$ 15 mi */
const P0 = 800, Rt = -0.30, COV = 15;
const xpC = a0 + a1 + bBad * Rt, xpS = a0 + b0 * Rt, xpN = a0;       // conservador (Basu) · simétrico · sem notícia
const niC = xpC * P0, niS = xpS * P0, niN = xpN * P0;
const niG = (a0 + b0 * 0.30) * P0;                                    // boa notícia de +30%
const fitBad = r => a0 + a1 + bBad * r, fitGood = r => a0 + b0 * r;
const ratio = bBad / b0;

/* formatação pt-BR */
const mn = '−';
const nf = (v, d = 1) => { const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (v < 0 && +a !== 0 ? mn : '') + p[0] + (p[1] ? ',' + p[1] : ''); };
const pc = (v, d = 1) => nf(v * 100, d) + '%';
const tx = (v, d = 1) => nf(v, d).replace(',', '{,}').replace(/\./g, '\\,').replace('−', '-');
const tp = (v, d = 1) => tx(v * 100, d) + '\\%';
const sg = (v, d = 3) => (v >= 0 ? '+' : mn) + nf(Math.abs(v), d);
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];

/* escala do gráfico */
const RLO = Math.floor(Math.min(...obs.map(o => o.R)) * 5) / 5, RHI = Math.ceil(Math.max(...obs.map(o => o.R)) * 5) / 5;
const xs = obs.map(o => o.x), YLO = Math.floor(Math.min(...xs) * 20) / 20, YHI = Math.ceil(Math.max(...xs) * 20) / 20;
const RB = Math.max(RLO, (YLO - a0 - a1) / bBad);       // onde a reta das más notícias cruza o piso do gráfico

DL.model({
  id:'basu', name:'Basu (conservadorismo)', full:'Conservadorismo contábil: más notícias entram no lucro mais rápido que as boas', year:1997,
  authors:'Sudipta Basu', venue:'Journal of Accounting and Economics',
  fam:'cont', tipo:'det', apps:['credito'],
  summary:`O lucro reage mais ao retorno negativo que ao positivo. Na amostra sintética, a inclinação para más notícias é ${nf(ratio,1)}× a das boas. Para o Banco, isso faz o covenant da Tomadora disparar no ano da má notícia.`,
  diaTitle:'retorno → dummy de má notícia → regressão → boas × más → covenant',
  vb:'0 0 960 560',
  legend:['box','edge'],
  diagram: D => {
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'middle',s:n,n,hot:[n],size:10.5},o||{}));
    const L = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'start'},o||{}));
    const ln = (x1,y1,x2,y2,n,o)=>{ o = o||{}; return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.col||'#9aa7b5'}" stroke-width="${o.w||1}"${o.dash?` stroke-dasharray="${o.dash}"`:''} ${D.dat({s:o.s!=null?o.s:n,n,hot:o.hot||[]})}/>`; };
    /* gráfico de dispersão (plate 1) */
    const gx0 = 52, gx1 = 298, gy0 = 80, gy1 = 250;
    const X = r => gx0 + (r - RLO) / (RHI - RLO) * (gx1 - gx0), Y = v => gy1 - (v - YLO) / (YHI - YLO) * (gy1 - gy0);
    let dots = '';
    obs.forEach(o => { dots += `<circle cx="${X(o.R).toFixed(1)}" cy="${Y(o.x).toFixed(1)}" r="2.7" fill="var(--bc)" fill-opacity="${o.DR ? .78 : .62}" ${D.dat({s:0,n:o.DR ? 1 : 0,hot:o.DR ? [1] : [0]})}/>`; });
    let yt = '';
    for (let v = Math.ceil(YLO * 20) / 20; v <= YHI + 1e-9; v += 0.1) yt += T(gx0 - 5, Y(v) + 3.5, nf(v * 100, 0) + '%', 0, {a:'end',size:9.5,hot:[]});
    /* barras β (plate 4) */
    const bx = 366, by = 394, bh = 112, bmax = 0.40;
    const bw = 64;
    /* Tomadora (plate 5) */
    return `
    <!-- 1. Amostra -->
    ${D.plate({x:16,y:40,w:304,h:250,label:'60 EMPRESAS-ANO · X/P × R (sim.)',tw:196,s:0,n:0,hot:[0]})}
    ${ln(gx0,gy1,gx1,gy1,0,{col:'#7b8794'})}${ln(gx0,gy0,gx0,gy1,0,{col:'#7b8794'})}
    ${ln(X(0),gy0,X(0),gy1,1,{dash:'3 3',s:0,hot:[1]})}
    ${yt}
    ${T(gx0,gy1+16,nf(RLO*100,0)+'%',0,{hot:[]})}${T(X(0),gy1+16,'0',0,{hot:[]})}${T(gx1,gy1+16,'+'+nf(RHI*100,0)+'%',0,{hot:[]})}
    ${T((gx0+gx1)/2,gy1+30,'retorno R (12 meses)',0,{hot:[],c:'t2'})}
    ${T(X(0)-8,gy0+10,'DR = 1',1,{a:'end'})}${T(X(0)+8,gy0+10,'DR = 0',1,{a:'start'})}
    ${dots}
    ${ln(X(RB),Y(fitBad(RB)),X(0),Y(fitBad(0)),3,{col:HUE[1],w:2.4,s:2,hot:[2,3]})}
    ${ln(X(0),Y(fitGood(0)),X(RHI),Y(fitGood(RHI)),2,{col:HUE[0],w:2.4,s:2,hot:[2,3]})}
    <!-- 2. Dummy e matriz de desenho -->
    ${D.plate({x:16,y:316,w:304,h:224,label:'DUMMY E LINHA DE REGRESSÃO',tw:186,s:1,n:1,hot:[1]})}
    ${D.box({x:32,y:346,w:128,h:38,t:'R < 0',sub:nBad+' empresas-ano',fs:13,s:1,n:1,badge:false,c:'soft'})}
    ${D.op({x:176,y:365,r:11,t:'→',s:1,n:1})}
    ${D.box({x:192,y:346,w:112,h:38,t:'DR = 1',sub:'má notícia',fs:13,s:1,n:1,badge:false})}
    ${D.box({x:32,y:394,w:128,h:38,t:'R ≥ 0',sub:nGood+' empresas-ano',fs:13,s:1,n:1,badge:false,c:'soft'})}
    ${D.op({x:176,y:413,r:11,t:'→',s:1,n:1})}
    ${D.box({x:192,y:394,w:112,h:38,t:'DR = 0',sub:'boa notícia',fs:13,s:1,n:1,badge:false})}
    ${T(168,452,'X/P = α₀ + α₁·DR + β₀·R + β₁·DR·R',1,{size:10.5})}
    ${[0,1,2,3].map(i=>D.box({x:32+i*68,y:462,w:62,h:34,t:['1','DR','R','DR·R'][i],fs:12.5,s:1,n:1,badge:false,c:i===3?'gold':'soft'})).join('')}
    ${T(168,516,'o termo DR·R mede o acréscimo de β para más notícias',1,{c:'t2'})}
    ${D.edge([[168,290],[168,314]],{s:1,n:1,flow:false})}
    <!-- 3. Regressão -->
    ${D.plate({x:344,y:40,w:300,h:304,label:'REGRESSÃO OLS · CORTE TRANSVERSAL',tw:224,s:2,n:2,hot:[2]})}
    ${D.edge([[320,170],[344,170]],{s:2,n:2,flow:false})}
    ${[['α₀',a0,'nível com R = 0'],['α₁',a1,'nível extra se DR = 1'],['β₀',b0,'boas notícias'],['β₁',b1,'acréscimo das más']].map((c,i)=>
      D.box({x:362,y:70+i*54,w:84,h:40,t:c[0],sub:nf(c[1],3),fs:14,s:2,n:2,badge:false,c:i===3?'gold':(i===2?'soft':'')})+
      L(458,94+i*54,c[2],2,{size:11})).join('')}
    ${L(362,296,'R² · má notícia: '+pc(R2bad,0),2,{size:11,c:'tmb'})}
    ${L(362,314,'R² · boa notícia: '+pc(R2good,0),2,{size:11,c:'tmb'})}
    <!-- 4. Boas x más -->
    ${D.plate({x:344,y:364,w:300,h:176,label:'INCLINAÇÃO DO LUCRO SOBRE O RETORNO',tw:262,s:3,n:3,hot:[3]})}
    ${D.bars({x:bx,y:by,w:2*bw+20,h:bh-24,vals:[b0,bBad],max:bmax,gap:20,labels:['boas  β₀','más  β₀+β₁'],lsize:11,s:3,n:3,op:.85,cols:(i)=>i?HUE[1]:HUE[0]})}
    ${T(bx+bw/2,by+bh-24-(bh-24)*b0/bmax-5,nf(b0,3),3,{size:12,c:'tmb'})}${T(bx+bw+20+bw/2,by+(bh-24)-(bh-24)*bBad/bmax-5,nf(bBad,3),3,{size:12,c:'tmb'})}
    ${D.box({x:540,y:410,w:90,h:70,t:nf(ratio,1)+'×',sub:'más / boas',fs:20,s:3,n:3,badge:false,c:'gold'})}
    ${T(494,512,'o lucro cai mais depressa do que sobe',3,{size:11})}
    ${D.edge([[494,344],[494,364]],{s:3,n:3,flow:false})}
    <!-- 5. Tomadora -->
    ${D.plate({x:668,y:40,w:276,h:304,label:'TOMADORA S.A. · R = '+pc(Rt,0),tw:196,s:4,n:4,hot:[4]})}
    ${D.edge([[644,192],[668,192]],{s:4,n:4})}
    ${L(684,76,'valor de mercado P = R$ '+P0+' mi',4,{size:11,c:'tmb'})}
    ${(()=>{ const y0 = 232, sc = 1.7;   /* baseline do lucro projetado */
      const hS = niS * sc, hC = -niC * sc;
      return `<rect x="716" y="${(y0-hS).toFixed(1)}" width="62" height="${hS.toFixed(1)}" rx="2" fill="${HUE[2]}" fill-opacity=".8" ${D.dat({s:4,n:4})}/>
      <rect x="826" y="${y0}" width="62" height="${hC.toFixed(1)}" rx="2" fill="${HUE[1]}" fill-opacity=".85" ${D.dat({s:4,n:4})}/>
      ${ln(698,y0,916,y0,4,{col:'#7b8794',s:4})}
      ${ln(698,y0-COV*sc,916,y0-COV*sc,5,{col:'#b0413e',w:1.6,dash:'5 3',s:5,hot:[5]})}
      ${T(906,y0-COV*sc-5,'covenant '+COV,5,{a:'end',size:10.5})}
      ${T(747,y0-hS-6,nf(niS,1),4,{size:12.5,c:'tmb'})}${T(857,y0+hC+15,nf(niC,1),4,{size:12.5,c:'tmb'})}
      ${T(747,y0+16,'simétrico',4,{size:10.5})}${T(857,y0+hC+30,'Basu (cons.)',4,{size:10.5})}`; })()}
    ${L(684,318,'X/P = '+nf(a0,3)+' '+sg(a1,3)+' '+sg(bBad,3)+'·('+nf(Rt,2)+')',4,{size:11,c:'tmb'})}
    ${L(684,334,'= '+pc(xpC,2)+' · lucro líquido R$ '+nf(niC,1)+' mi',4,{size:11,c:'tmb'})}
    <!-- 6. Covenant -->
    ${D.plate({x:668,y:364,w:276,h:176,label:'COVENANT DE LUCRO MÍNIMO',tw:206,s:5,n:5,hot:[5]})}
    ${D.edge([[806,344],[806,364]],{s:5,n:5,flow:false})}
    ${D.box({x:684,y:388,w:244,h:34,t:'Basu: '+nf(niC,1)+' < '+COV+' → dispara',fs:13,s:5,n:5,badge:false})}
    ${D.box({x:684,y:430,w:244,h:34,t:'simétrico: '+nf(niS,1)+' ≥ '+COV+' → silêncio',fs:13,s:5,n:5,badge:false,c:'soft'})}
    ${D.box({x:684,y:476,w:244,h:50,t:'Alerta antecipado do Banco',sub:'renegociar limite e garantias cedo',fs:13,s:5,n:5,c:'gold'})}
    `;
  },
  steps:[
    {t:'Retorno e lucro', d:'notícia do mercado', cap:`O Banco examina a Tomadora S.A. e usa o retorno das ações em 12 meses (R) como medida da <b>notícia econômica</b> do período. Cada ponto do gráfico é uma empresa-ano de uma amostra <b>sintética</b> de ${N}: no eixo vertical, o lucro dividido pelo preço do início do ano (X/P).`,
      sym:[['X/P','lucro por ação sobre o preço do início do ano (earnings/price)'],['R','retorno da ação em 12 meses']],
      ex:`R_{it}=\\dfrac{P_{it}+D_{it}}{P_{i,t-1}}-1`},
    {t:'Dummy má notícia', d:'DR = 1 se R < 0', cap:`Retorno negativo é má notícia: DR = 1 em ${nBad} empresas-ano; as outras ${nGood} têm DR = 0. A regressão ganha o termo DR·R, que deixa a inclinação do lucro sobre o retorno mudar de ${nf(b0,3)} para outro valor quando a notícia é ruim. É esse termo que mede o conservadorismo.`,
      sym:[['DR','dummy de retorno negativo (má notícia)']],
      ex:`DR_{it}=\\mathbb{1}\\{R_{it}<0\\}`},
    {t:'Regressão OLS', d:'4 coeficientes', cap:`Estima-se por mínimos quadrados X/P = α₀ + α₁·DR + β₀·R + β₁·DR·R. Na amostra sintética: α₀ = ${nf(a0,3)}, α₁ = ${nf(a1,3)}, β₀ = ${nf(b0,3)} e β₁ = ${nf(b1,3)}. As duas retas do gráfico saem desses coeficientes; o R² é maior com más notícias (${pc(R2bad,0)}) que com boas (${pc(R2good,0)}).`,
      sym:[['\\alpha_0,\\alpha_1','nível do lucro/preço (sem notícia e com DR = 1)'],['\\beta_0,\\beta_1','inclinação nas boas notícias e acréscimo nas más']],
      ex:`\\hat\\beta=(${tx(b0,3)};\\ ${tx(b1,3)})`},
    {t:'Boas × más', d:'β₀ contra β₀ + β₁', cap:`A inclinação para boas notícias é β₀ = ${nf(b0,3)}; para más, β₀ + β₁ = ${nf(bBad,3)}, ${nf(ratio,1)} vezes maior. O lucro absorve a má notícia quase de imediato e a boa só aos poucos: é o conservadorismo condicional, a assimetria de tempestividade que dá nome ao artigo. A razão aqui vem do DGP que simulei.`,
      sym:[['\\beta_0+\\beta_1','inclinação do lucro nas más notícias']],
      ex:`\\dfrac{\\beta_0+\\beta_1}{\\beta_0}=\\dfrac{${tx(bBad,3)}}{${tx(b0,3)}}=${tx(ratio,1)}`},
    {t:'Tomadora S.A.', d:`R = ${pc(Rt,0)}`, cap:`A Tomadora vale R$ ${P0} mi e perde ${pc(-Rt,0)} no ano. Pela reta das más notícias, X/P = ${pc(xpC,2)}, ou lucro líquido de R$ ${nf(niC,1)} mi. Uma tomadora que reconhecesse más notícias na velocidade das boas (só β₀) mostraria R$ ${nf(niS,1)} mi. Sem notícia, o lucro seria R$ ${nf(niN,1)} mi; com +30%, R$ ${nf(niG,1)} mi.`,
      sym:[['P_{t-1}','valor de mercado no início do ano']],
      ex:`\\dfrac{\\hat X}{P}=${tx(a0,3)}${a1<0?'-':'+'}${tx(Math.abs(a1),3)}+${tx(bBad,3)}(-0{,}30)=${tp(xpC,2)}`},
    {t:'Covenant dispara', d:`NI mínimo R$ ${COV} mi`, cap:`O contrato exige lucro líquido de ao menos R$ ${COV} mi. Com o lucro conservador (R$ ${nf(niC,1)} mi) o covenant dispara <b>no ano da má notícia</b>; sem conservadorismo o lucro (R$ ${nf(niS,1)} mi) esconderia o problema. Para o Banco, conservadorismo é sinal antecipado: ele renegocia limite e garantias antes de a perda virar inadimplência.`,
      sym:[['NI_{min}','lucro líquido mínimo do covenant']],
      ex:`${tx(niC,1)}<${COV}\\ \\Rightarrow\\ \\text{dispara};\\quad ${tx(niS,1)}\\ge ${COV}\\ \\Rightarrow\\ \\text{silêncio}`, ms:5600}
  ],
  fm:[
    {n:0, tex:'R_{it}=\\dfrac{P_{it}+D_{it}}{P_{i,t-1}}-1', lbl:'retorno em 12 meses: proxy da notícia'},
    {n:1, tex:'DR_{it}=\\mathbb{1}\\{R_{it}<0\\}', lbl:'dummy de má notícia'},
    {n:2, tex:'\\dfrac{X_{it}}{P_{i,t-1}}=\\alpha_0+\\alpha_1DR_{it}+\\beta_0R_{it}+\\beta_1DR_{it}R_{it}+\\varepsilon_{it}', lbl:'regressão de Basu (reversa do lucro sobre o retorno)', hot:[2,3]},
    {n:3, tex:'\\partial(X/P)/\\partial R=\\beta_0\\ \\text{(boas)},\\quad \\beta_0+\\beta_1\\ \\text{(más)}', lbl:'inclinações: há assimetria se β₁ > 0'},
    {n:4, tex:'\\widehat{X}=P_{t-1}\\left[\\hat\\alpha_0+\\hat\\alpha_1+(\\hat\\beta_0+\\hat\\beta_1)R\\right]', lbl:'lucro esperado da Tomadora com R < 0'},
    {n:5, tex:'\\widehat{X}<NI_{min}\\ \\Rightarrow\\ \\text{covenant dispara}', lbl:'teste do covenant de lucro líquido'}
  ],
  charts:[
    {name:'Lucro/preço × retorno', prov:'sim', note:`Pontos <b>sintéticos</b> (semente fixa; X/P = 6% + 5%·R + 22%·DR·R + ruído), não a amostra do artigo. As retas são o OLS dessa amostra: inclinação ${nf(b0,3)} (R ≥ 0) e ${nf(bBad,3)} (R < 0).`,
      fn: api => DL.C.lines({series:[
          {name:'Más notícias (R < 0)', pts:[[RB, fitBad(RB)], [0, fitBad(0)]], col:DL.SER[1]},
          {name:'Boas notícias (R ≥ 0)', pts:[[0, fitGood(0)], [RHI, fitGood(RHI)]], col:DL.SER[0]}
        ], points:obs.map(o => ({x:o.R, y:o.x, r:3, col:o.DR ? DL.SER[1] : DL.SER[0]})),
        xmin:RLO, xmax:RHI, ymin:YLO, ymax:YHI, xl:'retorno R (12 meses)', yl:'lucro / preço', xf:v => nf(v * 100, 0) + '%', yf:v => nf(v * 100, 0) + '%', tf:v => nf(v * 100, 1) + '%', nx:8, ny:6})(api)},
    {name:'Inclinações', prov:'sim', note:`OLS na amostra sintética: β₀ = ${nf(b0,3)} e β₀ + β₁ = ${nf(bBad,3)} (${nf(ratio,1)}×); R² de ${pc(R2bad,0)} nas más e ${pc(R2good,0)} nas boas. O padrão vem do DGP simulado, não do artigo.`,
      fn: api => DL.C.bars({horiz:false, cats:['Boas notícias (β₀)', 'Más notícias (β₀+β₁)'], series:[{name:'inclinação do lucro/preço sobre R', vals:[b0, bBad], colf:i => DL.SER[i]}], dec:3, catHead:'Tipo de notícia', yl:'inclinação', ny:4, max:0.40, hl:[1]})(api)},
    {name:'Lucro × covenant', prov:'calc', note:`Contas exatas: lucro = P·[α₀ + α₁·DR + (β₀ + β₁·DR)·R], com P = R$ ${P0} mi. Em R = ${pc(Rt,0)}: R$ ${nf(niC,1)} mi contra R$ ${nf(niS,1)} mi sem assimetria; tracejado vermelho = covenant de R$ ${COV} mi.`,
      fn: api => DL.C.lines({series:[
          {name:'Com conservadorismo (Basu)', pts:[[-0.5, fitBad(-0.5) * P0], [0, fitBad(0) * P0], [0.5, fitGood(0.5) * P0]], col:DL.SER[1]},
          {name:'Reconhecimento simétrico (β₀)', pts:[[-0.5, fitGood(-0.5) * P0], [0.5, fitGood(0.5) * P0]], col:DL.SER[0], dash:[6, 4]},
          {name:'Covenant', pts:[[-0.5, COV], [0.5, COV]], col:DL.SER[4], dash:[3, 3]}
        ], points:[{x:Rt, y:niC, label:'R$ ' + nf(niC, 1), dx:8, dy:14, col:DL.SER[1]}, {x:Rt, y:niS, label:'R$ ' + nf(niS, 1), dx:8, dy:-8, col:DL.SER[0]}],
        xmin:-0.5, xmax:0.5, ymin:-60, ymax:80, xl:'retorno R da Tomadora', yl:'lucro líquido (R$ mi)', xf:v => nf(v * 100, 0) + '%', yf:v => nf(v, 0), tf:v => nf(v, 1), nx:8, ny:6, marks:[{x:Rt, label:'R = −30%'}]})(api)}
  ],
  cards:{
    oque:'Mede o conservadorismo condicional: regride o lucro/preço no retorno com um termo extra para retornos negativos. Se o coeficiente das más notícias supera o das boas, o lucro as reconhece com mais rapidez.',
    intuicao:'O contador espera confirmar o ganho e reconhece a perda assim que ela é provável. O lucro cai depressa e sobe devagar, e quem empresta enxerga o problema mais cedo.',
    quando:'Para medir a qualidade e a tempestividade do lucro de tomadores; ao desenhar covenants baseados em lucro ou patrimônio; ao comparar normas contábeis e regimes de provisão entre empresas e países.',
    limite:'O retorno é proxy imperfeita da notícia, e a regressão reversa (lucro sobre retorno) tem viés estatístico conhecido na literatura posterior. Boas notícias já antecipadas e outras fontes de assimetria confundem a leitura.',
    custo:'Baixo: uma regressão com quatro coeficientes. Exige série longa de lucros e preços do tomador ou de muitos pares listados; empresas fechadas não têm retorno de mercado e ficam de fora.'
  },
  refs:[
    {k:'paper', t:'Basu, S. (1997). The Conservatism Principle and the Asymmetric Timeliness of Earnings. Journal of Accounting and Economics, 24(1), 3–37.', u:'https://doi.org/10.1016/S0165-4101(97)00014-1'}
  ],
  books:[['penman','Qualidade do lucro, accruals e reformulação das demonstrações']]
});
})();
