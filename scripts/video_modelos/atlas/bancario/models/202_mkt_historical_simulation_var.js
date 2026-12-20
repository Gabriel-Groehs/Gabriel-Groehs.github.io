/* VaR por simulação histórica — RiskMetrics Technical Document (1996); Hendricks (1996); Boudoukh, Richardson & Whitelaw (1998).
   Carteira: ações (R$ 40 mi) + put de Ibovespa vendida (R$ 20 mi, K = 95%), dólar futuro (R$ 25 mi) e LTN pré 5 anos (R$ 40 mi).
   Histórico de 500 dias simulado (t de Student multivariada, semente fixa) com um dia de estresse; reavaliação completa. */
(function(){
const U = DL.util;
const fx = (v,d) => (v<0?'−':'')+Math.abs(v).toFixed(d).replace('.',',');
const sg = (v,d) => (v>=0?'+':'−')+Math.abs(v).toFixed(d).replace('.',',');
const tn = (v,d) => (v<0?'-':'')+Math.abs(v).toFixed(d).replace('.','{,}');
const fixPts = svg => svg.querySelectorAll('.ed .pt:not([cx])').forEach(c=>{ const p = c.parentNode.querySelector('path.ln'); if (!p) return; const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); });
/* precificação */
const Ncdf = x => { const z = Math.abs(x)/Math.SQRT2, t = 1/(1+.3275911*z), y = 1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-z*z); return x>=0 ? .5*(1+y) : .5*(1-y); };
const VS = .25*Math.sqrt(1/12), KP = .95;
const putBS = S => { const d1 = (Math.log(S/KP)+VS*VS/2)/VS, d2 = d1-VS; return KP*Ncdf(-d2) - S*Ncdf(-d1); };
const P0 = putBS(1), DPUT = -Ncdf(-((Math.log(1/KP)+VS*VS/2)/VS));
const pnlParts = r => ({eq:40*r[0], put:-20*(putBS(1+r[0])-P0), fx:25*r[1], ltn:40*(Math.pow(1.12/(1.12+r[2]),5)-1)});
const pnl = r => { const p = pnlParts(r); return p.eq+p.put+p.fx+p.ltn; };
/* histórico simulado de fatores: t multivariada (ν = 4), correlações de crise embutidas */
const CORR = [[1,-.45,-.35],[-.45,1,.40],[-.35,.40,1]];
const chol = A => { const n = A.length, L = A.map(()=>Array(n).fill(0)); for (let i=0;i<n;i++) for (let j=0;j<=i;j++){ let s = A[i][j]; for (let k=0;k<j;k++) s -= L[i][k]*L[j][k]; L[i][j] = i===j ? Math.sqrt(s) : s/L[j][j]; } return L; };
const NW = 500, KQ = 5, CRASH = 340, SHOCK = [-.12, .04, .006];
const HIST = (()=>{ const r = U.rng(7), L = chol(CORR), out = [];
  for (let t=0;t<NW;t++){
    const z = [U.gauss(r),U.gauss(r),U.gauss(r)], V = [0,0,0,0].reduce(a=>a+U.gauss(r)**2,0), w = Math.min(2.2, Math.sqrt(2/V));
    const e = L.map(row=>row.reduce((a,v,j)=>a+v*z[j],0)*w);
    out.push([.016*e[0], .010*e[1], .0009*e[2]]);
  }
  out[CRASH] = SHOCK; return out; })();
const PL = HIST.map(pnl), SORT = PL.slice().sort((a,b)=>a-b);
const VAR = -SORT[KQ-1], ES = -SORT.slice(0,KQ).reduce((a,b)=>a+b,0)/KQ;
const SC = pnlParts(SHOCK), SCT = pnl(SHOCK), PUTD = -20*DPUT*SHOCK[0];
/* Kupiec */
const kupiec = (x, n, p) => { const ph = x/n, l0 = (n-x)*Math.log(1-p)+x*Math.log(p), l1 = (n-x)*Math.log(1-ph)+(x?x*Math.log(ph):0); return -2*(l0-l1); };
const LR4 = kupiec(4, 250, .01);

DL.model({
  id:'historical_simulation_var', name:'VaR histórico', full:'Historical Simulation VaR (simulação histórica)', year:1996,
  authors:'J.P. Morgan/Reuters (RiskMetrics) · Darryll Hendricks', venue:'RiskMetrics Technical Document, 4. ed.',
  fam:'mkt', tipo:'risco', apps:['ts'],
  summary:'E se cada um dos últimos 500 dias se repetisse amanhã? A simulação histórica reprecifica a carteira sob choques reais, sem supor Normal, e lê o VaR direto na 5ª pior perda.',
  diaTitle:'janela, cenários, reavaliação e quantil empírico',
  vb:'0 0 960 560',
  legend:['box','op','edge'],
  diagram: D => {
    const sb = D.sb;
    let s = '';
    /* 1 · janela histórica */
    s += D.plate({x:16,y:36,w:420,h:226,label:'JANELA HISTÓRICA · N = 500 DIAS',s:0,n:0,hot:[0]});
    const g0 = 325, gx = 72, gy = 76, cs = 14, gp = 2, nc = 22, jc = CRASH-g0;
    const sd = [.016,.010,.0009];
    s += D.grid({x:gx,y:gy,rows:3,cols:nc,cell:cs,gap:gp,vals:(i,j)=>Math.min(1,Math.abs(HIST[g0+j][i])/sd[i]/3.2),s:0,n:0});
    ['Ibov','USD','Pré'].forEach((t,i)=>{ s += D.txt(gx-8, gy+i*(cs+gp)+cs/2+4, t, {c:'tm',a:'end',s:0,n:0,hot:[0]}); });
    s += D.txt(gx,66,'t − 499',{c:'tm',a:'start',s:0,n:0,hot:[0]});
    s += D.txt(gx+nc*(cs+gp)-gp,66,'t (hoje)',{c:'tm',a:'end',s:0,n:0,hot:[0]});
    s += D.txt(247,66,'… amostra de 22 dias …',{c:'t2',s:0,n:0,size:11});
    const zy = 176;
    s += D.curve(`M${gx} ${zy} L${gx+nc*(cs+gp)-gp} ${zy}`,{s:0,n:0,c:'thin',col:'#7d8b9b'});
    for (let j=0;j<nc;j++){ const v = HIST[g0+j][0], h = Math.max(1.5, Math.abs(v)*500), x = gx+j*(cs+gp)+2;
      s += `<rect x="${x}" y="${(v<0?zy:zy-h).toFixed(1)}" width="10" height="${h.toFixed(1)}" rx="1.5" fill="var(--bc)" fill-opacity="${j===jc?1:.55}" ${D.dat({s:0,n:0})}/>`; }
    s += D.txt(gx+jc*(cs+gp)+18, 232, 'dia de estresse', {c:'t2',a:'start',s:0,n:0,hot:[0,1]});
    s += D.txt(gx, 254, 'retorno diário do Ibovespa', {c:'t2',a:'start',s:0,n:0,size:11});
    s += D.scan({x0:gx-1,y0:gy-1,dx:cs+gp,dy:0,nx:nc,ny:1,w:cs+2,h:3*(cs+gp)-gp+2,ms:240,s:1,n:1,hot:[1]});
    /* 2 · cenário */
    s += D.plate({x:452,y:36,w:150,h:226,label:'CENÁRIO s',s:1,n:1,hot:[1]});
    s += D.txt(527,64,'choque '+sb('r','s'),{c:'tm',s:1,n:1,hot:[1]});
    s += D.edge([[424,94],[466,94]],{s:1,n:1});
    const shk = ['Ibov '+sg(SHOCK[0]*100,1)+'%','USD '+sg(SHOCK[1]*100,1)+'%','Pré +'+Math.round(SHOCK[2]*1e4)+' bp'];
    shk.forEach((t,i)=>{ s += D.box({x:466,y:76+i*44,w:122,h:36,t,fs:13,s:1,n:1,badge:i===0,c:'dark'}); });
    s += D.txt(527,222,'aplicado à',{c:'t2',s:1,n:1,hot:[1]});
    s += D.txt(527,238,'carteira de hoje',{c:'t2',s:1,n:1,hot:[1]});
    /* 3 · reavaliação completa */
    s += D.plate({x:618,y:36,w:328,h:226,label:'REAVALIAÇÃO COMPLETA',s:2,n:2,hot:[2]});
    const pr = [['ações + put','Black–Scholes',SC.eq+SC.put],['dólar futuro','linear',SC.fx],['LTN 5 anos','PU = (1+y)⁻⁵',SC.ltn]];
    pr.forEach((p,i)=>{ const y = 76+i*44;
      s += D.edge([[588,y+18],[632,y+18]],{s:2,n:2});
      s += D.box({x:632,y,w:112,h:36,t:p[0],sub:p[1],fs:12.5,s:2,n:2,badge:i===0});
      s += D.txt(752,y+23,sg(p[2],2),{c:'tmb',a:'start',s:2,n:2,hot:[2]}); });
    s += D.edge([[800,94],[830,94],[830,123]],{s:2,n:2,flow:false});
    s += D.edge([[800,138],[815,138]],{s:2,n:2,flow:false});
    s += D.edge([[800,182],[830,182],[830,153]],{s:2,n:2,flow:false});
    s += D.op({x:830,y:138,r:15,t:'Σ',s:2,n:2});
    s += D.edge([[845,138],[866,138]],{s:2,n:2});
    s += D.box({x:866,y:116,w:70,h:44,t:fx(SCT,2),sub:'Δ'+sb('V','s'),fs:14,s:2,n:2,badge:false,c:'dark'});
    s += D.txt(782,228,'put vendida: completo '+fx(SC.put,2)+' · delta '+fx(PUTD,2),{c:'t2',s:2,n:2,hot:[2]});
    s += D.txt(782,246,'a convexidade (gama) entra sem aproximação',{c:'t2',s:2,n:2,size:11});
    /* 4 · distribuição empírica */
    s += D.plate({x:16,y:292,w:420,h:256,label:'DISTRIBUIÇÃO EMPÍRICA · 500 P&Ls',s:3,n:3,hot:[3]});
    const b0 = -6.5, bw = .5, nb = 21, cnt = Array(nb).fill(0);
    PL.forEach(v=>{ const i = Math.min(nb-1, Math.max(0, Math.floor((v-b0)/bw))); cnt[i]++; });
    const cmax = Math.max(...cnt), hx = i=>40+i*18, base = 510;
    s += D.curve(`M36 ${base} L${hx(nb)} ${base}`,{s:3,n:3,c:'thin',col:'#7d8b9b'});
    cnt.forEach((c,i)=>{ if (!c) return; const h = Math.max(3, c/cmax*150), tail = b0+(i+1)*bw <= -VAR+1e-9;
      s += `<rect class="gr" x="${hx(i)}" y="${(base-h).toFixed(1)}" width="15" height="${h.toFixed(1)}" rx="2" fill="var(--bc)" fill-opacity="${tail?1:.5}" ${D.dat({s:3,n:3})}/>`; });
    [-6,-4,-2,0,2,4].forEach(v=>{ s += D.txt((hx((v-b0)/bw)).toFixed(1), 528, fx(v,0), {c:'t2',s:3,n:3,size:11}); });
    s += D.txt(424,528,'R$ mi',{c:'t2',a:'end',s:3,n:3,size:11});
    s += D.call({x:hx(0)+7,y:base-5,tx:58,ty:410,t:'o dia de estresse',s:3,n:3,hot:[3]});
    s += D.txt(400,340,'sem supor Normal',{c:'t2',a:'end',s:3,n:3,hot:[3]});
    /* 5 · quantil empírico: as 10 piores perdas */
    s += D.plate({x:452,y:292,w:250,h:256,label:'AS 10 PIORES PERDAS',s:4,n:4,hot:[4]});
    const zt = 332, ks = 175/(-SORT[0]), bx = k=>472+k*21;
    s += D.curve(`M466 ${zt} L690 ${zt}`,{s:4,n:4,c:'thin',col:'#7d8b9b'});
    for (let k=0;k<10;k++){ const h = -SORT[k]*ks;
      s += `<rect class="gr" x="${bx(k)}" y="${zt}" width="15" height="${h.toFixed(1)}" rx="2" fill="var(--bc)" fill-opacity="${k===KQ-1?1:k<KQ?.62:.32}" ${D.dat({s:4,n:4,style:'transform-origin:50% 0'})}/>`;
      s += D.txt(bx(k)+7.5, zt-7, String(k+1), {c:'tm',s:4,n:4,size:11,hot:k===KQ-1?[4]:[]}); }
    const yv = zt+VAR*ks, ye = zt+ES*ks;
    s += D.curve(`M466 ${yv.toFixed(1)} L690 ${yv.toFixed(1)}`,{s:4,n:4,hot:[4],c:'dash'});
    s += D.txt(692,(yv+17).toFixed(1),'VaR = '+fx(VAR,2),{c:'tmb',a:'end',s:4,n:4,hot:[4]});
    s += D.curve(`M466 ${ye.toFixed(1)} L${bx(KQ-1)+15} ${ye.toFixed(1)}`,{s:4,n:4,hot:[4],c:'thin'});
    s += D.txt(bx(KQ-1)+22,(ye+4).toFixed(1),'ES = '+fx(ES,2),{c:'tmb',a:'start',s:4,n:4,hot:[4]});
    s += D.txt(577,540,'k = 5ª pior de 500 (1%)',{c:'t2',s:4,n:4,hot:[4]});
    /* 6 · janela móvel (efeito fantasma) */
    s += D.plate({x:718,y:292,w:228,h:122,label:'JANELA MÓVEL',s:5,n:5,hot:[5]});
    s += D.curve('M734 392 L934 392',{s:5,n:5,c:'thin',col:'#7d8b9b'});
    s += D.curve('M734 372 L784 372 L784 336 L884 336 L884 372 L934 372',{s:5,n:5,hot:[5],w:2.6});
    s += D.txt(784,328,'entra o choque',{c:'t2',s:5,n:5,hot:[5],size:11});
    s += D.txt(884,328,'sai: 500 d depois',{c:'t2',s:5,n:5,hot:[5],size:11});
    s += D.txt(742,365,'VaR',{c:'tm',a:'start',s:5,n:5,size:11});
    s += D.txt(934,406,'tempo →',{c:'t2',a:'end',s:5,n:5,size:11});
    /* 7 · backtesting */
    s += D.plate({x:718,y:428,w:228,h:120,label:'BACKTESTING · 250 DIAS',s:6,n:6,hot:[6]});
    const rb = U.rng(3), z0 = 470, yV = 500, ex = [9,21,33,41];
    s += D.curve(`M734 ${z0} L934 ${z0}`,{s:6,n:6,c:'thin',col:'#7d8b9b'});
    for (let i=0;i<48;i++){ const x = 738+i*4.1, e = ex.includes(i), v = e ? 33+rb()*9 : (U.gauss(rb)*9);
      s += `<line x1="${x.toFixed(1)}" y1="${z0}" x2="${x.toFixed(1)}" y2="${(z0+v).toFixed(1)}" stroke="var(--bc)" stroke-width="2" stroke-opacity="${e?1:.45}" ${D.dat({s:6,n:6})}/>`;
      if (e) s += `<circle cx="${x.toFixed(1)}" cy="${(z0+v).toFixed(1)}" r="3.4" fill="var(--bc)" ${D.dat({s:6,n:6})}/>`; }
    s += D.curve(`M734 ${yV} L934 ${yV}`,{s:6,n:6,hot:[6],c:'dash'});
    s += D.txt(934,yV-5,'−VaR',{c:'tm',a:'end',s:6,n:6,size:11});
    s += D.txt(832,538,'x = 4 · LR = '+fx(LR4,2)+' < 3,84',{c:'tmb',s:6,n:6,hot:[6]});
    return s;
  },
  onStep:(k,svg)=>fixPts(svg),
  steps:[
    {t:'Janela histórica', d:'$N=500$ dias de fatores', cap:'A simulação histórica (historical simulation) guarda os retornos diários de cada fator de risco nos últimos N dias: aqui 500, o dobro do mínimo de um ano de Basileia. Nenhuma distribuição é suposta.',
      sym:[['r_t','retornos dos fatores no dia t'],['N','tamanho da janela']], ex:'N=500\\ \\text{dias}\\;\\Rightarrow\\;500\\ \\text{cenários}'},
    {t:'Cenários', d:'dia $s\\to$ choque $r_s$', cap:'Cada dia passado vira um cenário: o vetor de retornos daquele dia é aplicado às posições de hoje. O dia de estresse da janela (Ibovespa −12%, dólar +4%, pré +60 bp) é apenas um dos 500.',
      sym:[['r_s','choque do dia s'],['x_0','fatores de hoje']], ex:'x_s=x_0\\,e^{r_s}:\\;\\text{Ibov}\\times e^{-0{,}12}'},
    {t:'Reavaliação', d:'precificação completa', cap:`Cada instrumento é reprecificado no cenário (full revaluation), sem aproximação linear. A put vendida perde ${fx(-SC.put,2)} por Black–Scholes contra ${fx(-PUTD,2)} pelo delta: a convexidade entra sozinha.`,
      sym:[['V_j(\\cdot)','precificador do instrumento j'],['\\Delta V_s','P&L do cenário s']], ex:`\\Delta V_s=${tn(SC.eq+SC.put,2)}+${tn(SC.fx,2)}${tn(SC.ltn,2)}=${tn(SCT,2)}`},
    {t:'Distribuição', d:'500 P&Ls empíricos', cap:'Os 500 resultados formam a distribuição empírica do P&L de amanhã. Caudas gordas, assimetria e correlações de crise aparecem como a história as deu, sem parâmetro a estimar.',
      sym:[['\\hat F','distribuição empírica'],['\\mathbf 1\\{\\cdot\\}','indicadora']], ex:'\\hat F(v)=\\#\\{\\Delta V_s\\le v\\}/500'},
    {t:'Quantil empírico', d:'$k=\\lceil N(1-\\alpha)\\rceil=5$', cap:'Ordenadas as perdas, o VaR a 99% é a 5ª pior: só 1% dos cenários (5 de 500) perde mais. A média das 5 piores dá o Expected Shortfall, a medida de cauda que o FRTB passou a exigir.',
      sym:[['\\Delta V_{(k)}','k-ésima estatística de ordem'],['\\alpha','nível de confiança']], ex:`\\text{VaR}_{99\\%}=-\\Delta V_{(5)}=${tn(VAR,2)}\\ \\text{R\\$ mi}`},
    {t:'Janela móvel', d:'efeito fantasma', cap:'A janela anda um dia por vez: o choque pesa no VaR por 500 dias e depois some de uma vez, sem nada mudar no mercado (efeito fantasma). Pesos que decaem com a idade (Boudoukh et al., 1998) ou filtros de volatilidade suavizam isso.',
      sym:[['\\lambda','decaimento dos pesos (BRW)'],['T-s','idade do cenário']], ex:'\\lambda=0{,}99:\\;\\text{peso do dia }s\\propto0{,}99^{\\,T-s}'},
    {t:'Backtesting', d:'teste de Kupiec', cap:`Em 250 dias, um VaR de 99% deve ser rompido cerca de 2,5 vezes. Com 4 exceções, o teste de Kupiec dá LR = ${fx(LR4,2)}, abaixo do crítico 3,84 da χ²(1): o modelo fica na zona verde de Basileia.`,
      sym:[['x','exceções observadas'],['\\chi^2_1','referência do teste']], ex:`x=4,\\;LR_{POF}=${tn(LR4,2)}<3{,}84`, ms:5200}
  ],
  fm:[
    {n:0, tex:'\\{r_t\\}_{t=T-N+1}^{T},\\qquad N=500', lbl:'janela de retornos dos fatores de risco'},
    {n:1, tex:'x_s=x_0\\odot e^{\\,r_s},\\qquad s=1,\\dots,N', lbl:'cenário s: choque histórico sobre os fatores de hoje'},
    {n:2, tex:'\\Delta V_s=\\textstyle\\sum_j\\big[V_j(x_s)-V_j(x_0)\\big]', lbl:'reavaliação completa, instrumento a instrumento'},
    {n:3, tex:'\\hat F(v)=\\frac{1}{N}\\sum_{s=1}^{N}\\mathbf 1\\{\\Delta V_s\\le v\\}', lbl:'distribuição empírica do P&L'},
    {n:4, tex:'\\text{VaR}_{\\alpha}=-\\Delta V_{(k)},\\qquad k=\\lceil N(1-\\alpha)\\rceil', lbl:'quantil empírico (estatística de ordem)'},
    {n:5, tex:'w_s=\\frac{\\lambda^{T-s}(1-\\lambda)}{1-\\lambda^{N}}', lbl:'pesos por idade (BRW) contra o efeito fantasma'},
    {n:6, tex:'LR_{POF}=-2\\ln\\frac{(1-p)^{N-x}\\,p^{x}}{(1-\\hat p)^{N-x}\\,\\hat p^{x}}', lbl:'teste de Kupiec (p̂ = x/N), compara com χ² de 1 g.l.'}
  ],
  charts:[
    {name:'Efeito fantasma', prov:'sim', note:'Simulação didática: P&L diário de uma carteira com volatilidade GARCH(1,1) e choque de −5,5 no dia 620. A linha laranja é o VaR histórico de 250 dias (3ª pior perda): demora a reagir, gera exceções em sequência e cai de uma vez 250 dias depois.',
      fn: api => {
        const r = api.rng(21), T = 1250, om = .0098, al = .08, be = .90, PLs = [];
        let h = .49;
        for (let t=0;t<T;t++){ let e = Math.sqrt(h)*api.gauss(r); if (t===620) e = -5.5; PLs.push(e); h = om + al*e*e + be*h; }
        const Wn = 250, kq = 3, vr = [], pl = [], exc = [];
        for (let t=Wn;t<T;t++){ const w = PLs.slice(t-Wn,t).sort((a,b)=>a-b), v = -w[kq-1]; vr.push([t, -v]); pl.push([t, PLs[t]]); if (PLs[t] < -v) exc.push({x:t, y:PLs[t], r:3.6, col:DL.SER[4]}); }
        return DL.C.lines({xmin:Wn, xmax:T, ymin:-7, ymax:3, xl:'dia', yl:'P&L (R$ mi)', xt:[250,500,750,1000,1250], yt:[-6,-4,-2,0,2], xf:v=>String(v), yf:v=>(v<0?'−':'')+api.nf(Math.abs(v),0), dur:2600,
          series:[{name:'P&L diário', pts:pl, col:DL.SER[5], w:1, alpha:.7},{name:'−VaR histórico 99% (250 d)', pts:vr, col:DL.SER[1], w:2.2}],
          points:exc, marks:[{x:620, label:'choque'},{x:870, label:'sai da janela'}], tf:v=>api.nf(v,2)})(api);
      }},
    {name:'Teste de Kupiec', prov:'calc', note:'Estatística LR<sub>POF</sub> de Kupiec (1995) para 250 dias e VaR de 99%, conforme o número de exceções. Acima de 3,84 (χ² com 1 g.l. a 95%) rejeita-se a cobertura correta; zero exceções também pesa, mas não rejeita.',
      fn: api => { const xs = [0,1,2,3,4,5,6,7,8,9,10];
        return DL.C.bars({cats:xs.map(String), series:[{name:'LR de Kupiec', vals:xs.map(x=>kupiec(x,250,.01))}], horiz:false, max:14, dec:2, catHead:'Exceções em 250 dias', yl:'LR', hl:[4],
          ref:{v:3.841, label:'χ²₁ 95% = 3,84'}, fmt:v=>api.nf(v,1)})(api); }}
  ],
  cards:{
    oque:'VaR não paramétrico: reprecifica a carteira de hoje sob os choques observados nos últimos N dias e lê a perda no quantil empírico da distribuição de P&L.',
    intuicao:'Se cada um dos últimos 500 dias se repetisse amanhã, quanto a carteira perderia? O VaR é a 5ª pior resposta; nenhuma hipótese de Normal é necessária.',
    quando:'Padrão de mercado em bancos para carteiras com opções e fatores não normais; base do VaR e do VaR estressado de Basileia 2.5 e do ES histórico do FRTB.',
    limite:'Só conhece o que a janela viu, reage devagar a mudanças de volatilidade, sofre efeito fantasma e tem poucos pontos na cauda (5 em 500), o que deixa o quantil ruidoso.',
    custo:'N reavaliações completas por dia (500 × instrumentos), fáceis de paralelizar; exige séries limpas e completas de todos os fatores de risco.'
  },
  refs:[
    {k:'paper', t:'J.P. Morgan; Reuters (1996). RiskMetrics: Technical Document, 4. ed. Nova York: J.P. Morgan.', u:'https://www.msci.com/documents/10199/5915b101-4206-4ba0-aee2-3449d5c7e95a'},
    {k:'paper', t:'Hendricks, D. (1996). Evaluation of value-at-risk models using historical data. Federal Reserve Bank of New York Economic Policy Review, 2(1), 39–69.'},
    {k:'paper', t:'Boudoukh, J.; Richardson, M.; Whitelaw, R. (1998). The best of both worlds. Risk, 11(5), 64–67.'},
    {k:'paper', t:'Pritsker, M. (2006). The hidden dangers of historical simulation. Journal of Banking & Finance, 30(2), 561–582.'},
    {k:'paper', t:'Kupiec, P. H. (1995). Techniques for verifying the accuracy of risk measurement models. The Journal of Derivatives, 3(2), 73–84.'}
  ],
  books:[]
});
})();
