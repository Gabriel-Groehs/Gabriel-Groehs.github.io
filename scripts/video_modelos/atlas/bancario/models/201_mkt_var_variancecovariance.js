/* VaR paramétrico (variância–covariância, delta-normal) — RiskMetrics (J.P. Morgan, 1994); Jorion (1996).
   Carteira de exemplo: ações (delta Ibovespa), dólar futuro (USD/BRL) e LTN/DI1 (PV01 no vértice pré de 5 anos). */
(function(){
const W = [40, 25, 40];                 // exposição por fator (R$ mi)
const SG = [.018, .011, .005];          // volatilidade diária
const RHO = [[1,-.45,.35],[-.45,1,-.40],[.35,-.40,1]];
const Z99 = 2.326348;
const S = W.map((w,i)=>w*SG[i]);        // volatilidade em R$ mi
const varP = rho => { const rs = rho.map(r=>r.reduce((a,v,j)=>a+v*S[j],0)); return {rs, v:S.reduce((a,s,i)=>a+s*rs[i],0)}; };
const P0 = varP(RHO), SP = Math.sqrt(P0.v), VAR1 = Z99*SP;
const COMP = S.map((s,i)=>Z99*s*P0.rs[i]/SP);      // contribuições de Euler
const ISO = S.map(s=>Z99*s), ISOSUM = ISO.reduce((a,b)=>a+b,0);
const fx = (v,d) => (v<0?'−':'')+Math.abs(v).toFixed(d).replace('.',',');
const pct = v => (v*100).toFixed(1).replace('.',',')+'%';
/* partículas das setas nascem em (0,0) até a 1ª animação: posiciona no início do traço para a câmera do vídeo enquadrar certo */
const fixPts = svg => svg.querySelectorAll('.ed .pt:not([cx])').forEach(c=>{ const p = c.parentNode.querySelector('path.ln'); if (!p) return; const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); });

/* barras divergentes (aceitam valores negativos, partem do zero) */
const divBars = o => api => {
  const {ctx, TOK, SER} = api, cats = o.cats, Ser = o.series, nS = Ser.length;
  api.font(11, 600);
  const lw = Math.max(...cats.map(c=>ctx.measureText(c).width)) + 16;
  const F = api.frame({l:lw, r:44, t:10, b:36, xmin:o.xmin, xmax:o.xmax, ymin:0, ymax:1, yticks:false, grid:false, xgrid:true, xt:o.xt, xl:o.xl, xf:o.xf});
  api.legend(Ser.map((s,i)=>({name:s.name, col:s.col||SER[i]})));
  api.table([o.catHead||'Fator', ...Ser.map(s=>s.name)], cats.map((c,i)=>[c, ...Ser.map(s=>s.vals[i]==null?'—':o.fmt(s.vals[i]))]));
  const band = (F.y1-F.y0)/cats.length, th = Math.min(19, band*.34);
  const t0 = api.now(); let hov = null; const geo = [];
  function draw(){
    const t = (api.now()-t0)/(o.dur||1500);
    api.clear(); F.draw(); geo.length = 0;
    const x0 = Math.round(F.X(0))+.5;
    ctx.save(); ctx.strokeStyle = TOK.t3; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, F.y0); ctx.lineTo(x0, F.y1); ctx.stroke(); ctx.restore();
    cats.forEach((c,i)=>{
      const cy = F.y0 + band*i + band/2, hl = (o.hl||[]).includes(i);
      api.text(c, F.x0-8, cy+4, {align:'right', size:11, col:hl?TOK.t1:TOK.t2, weight:hl?700:600});
      Ser.forEach((s,j)=>{
        const v = s.vals[i]; if (v==null) return;
        const p = api.ease((t - i*.08 - j*.06)*1.3), col = s.col||SER[j];
        const y = cy + (j-(nS-1)/2)*(th+3) - th/2, xe = F.X(v*p), xa = Math.min(x0, xe), w = Math.abs(xe-x0);
        ctx.globalAlpha = hov && hov.i!==i ? .45 : 1;
        if (w > .5){ if (v >= 0) api.rbar(x0, y, w, th, col, true); else { ctx.fillStyle = col; ctx.fillRect(xa, y, w, th); } }
        ctx.globalAlpha = 1;
        geo.push({i, j, x:xa, y, w:Math.max(w,6), h:th, v, s});
        if (p > .05) api.text(o.fmt(v*p), v>=0 ? xe+5 : xa-5, y+th/2+4, {size:10.5, col:TOK.t1, weight:600, align:v>=0?'left':'right'});
      });
    });
    if (o.after) o.after(F, api.clamp(t), band, th);
    return t < 1.7 || hov;
  }
  api.loop(draw);
  api.hover((x,y)=>{
    if (x==null){ hov = null; draw(); api.untip(); return; }
    const g = geo.find(g=>x>=g.x-3&&x<=g.x+g.w+3&&y>=g.y-3&&y<=g.y+g.h+3);
    hov = g||null; draw();
    if (g) api.tip(`<b>${DL.esc(cats[g.i])}</b><br>${DL.esc(g.s.name)}: ${o.fmt(g.v)}`, x, y); else api.untip();
  });
  return {};
};

DL.model({
  id:'var_variancecovariance', name:'VaR paramétrico', full:'Variância–covariância (delta-normal)', year:1994,
  authors:'J.P. Morgan (RiskMetrics) · Philippe Jorion', venue:'RiskMetrics Technical Document',
  fam:'mkt', tipo:'risco', apps:['ts'],
  summary:'Exposição, volatilidade e correlação de cada fator, combinadas numa forma quadrática, dizem quanto a mesa pode perder num dia ruim: é o VaR paramétrico do RiskMetrics, rápido e decomponível.',
  diaTitle:'mapeamento, covariância e quantil normal',
  vb:'0 0 960 560',
  legend:['box','op','edge'],
  diagram: D => {
    const sb = D.sb, ys = [76,136,196], yc = ys.map(y=>y+21);
    const inst = [['Ações','delta Ibovespa'],['Dólar futuro','USD/BRL'],['LTN · DI1','PV01, pré 5 anos']];
    let s = '';
    /* 1 · carteira → fatores */
    s += D.plate({x:16,y:36,w:248,h:226,label:'CARTEIRA → FATORES',s:0,n:0,hot:[0]});
    s += D.txt(88,64,'instrumento',{c:'tm',s:0,n:0,hot:[0]});
    s += D.txt(217,64,'w (R$ mi)',{c:'tm',s:0,n:0,hot:[0]});
    ys.forEach((y,i)=>{
      s += D.box({x:26,y,w:124,h:42,t:inst[i][0],sub:inst[i][1],fs:13,s:0,n:0,badge:i===0});
      s += D.edge([[150,yc[i]],[184,yc[i]]],{s:0,n:0,flow:false});
      s += D.box({x:184,y,w:66,h:42,t:String(W[i]),fs:15,s:0,n:0,badge:false,c:'dark'});
    });
    /* 2 · volatilidades */
    s += D.plate({x:280,y:36,w:186,h:226,label:'VOLATILIDADE',s:1,n:1,hot:[1]});
    s += D.txt(328,64,'σ diária',{c:'tm',s:1,n:1,hot:[1]});
    s += D.txt(419,64,'s = w ⊙ σ',{c:'tm',s:1,n:1,hot:[1]});
    ys.forEach((y,i)=>{
      s += D.edge([[250,yc[i]],[298,yc[i]]],{s:1,n:1});
      s += D.box({x:298,y,w:60,h:42,t:'× '+pct(SG[i]),fs:13,s:1,n:1,badge:i===0});
      s += D.edge([[358,yc[i]],[386,yc[i]]],{s:1,n:1,flow:false});
      s += D.box({x:386,y,w:66,h:42,t:fx(S[i],3),fs:14,s:1,n:1,badge:false,c:'dark'});
    });
    /* 3 · correlação */
    const gx = 515, gy = 82, cs = 46, gp = 3;
    s += D.plate({x:482,y:36,w:210,h:226,label:'CORRELAÇÃO ρ',s:2,n:2,hot:[2]});
    s += D.edge([[452,157],[511,157]],{s:2,n:2});
    s += D.grid({x:gx,y:gy,rows:3,cols:3,cell:cs,gap:gp,vals:(i,j)=>Math.abs(RHO[i][j])*.78,s:2,n:2});
    ['Ibov','USD','Pré'].forEach((t,j)=>{ s += D.txt(gx+j*(cs+gp)+cs/2, gy-9, t, {c:'tm',s:2,n:2,hot:[2]}); });
    RHO.forEach((r,i)=>r.forEach((v,j)=>{ s += D.txt(gx+j*(cs+gp)+cs/2, gy+i*(cs+gp)+cs/2+4.5, v===1?'1':fx(v,2), {c:'tmb',s:2,n:2,size:12}); }));
    s += D.txt(588,250,'Σ = D ρ D,  D = diag(σ)',{c:'tm',s:2,n:2,hot:[2]});
    /* 4 · forma quadrática */
    s += D.plate({x:708,y:36,w:238,h:226,label:'FORMA QUADRÁTICA',s:3,n:3,hot:[3]});
    s += D.edge([[664,154],[696,154],[696,78],[727,78]],{s:3,n:3});
    s += D.box({x:727,y:56,w:200,h:44,t:sb('s','','T')+'ρs = 0,634 − 0,121',sub:'variâncias + covariâncias',fs:13,s:3,n:3});
    s += D.edge([[827,100],[827,114]],{s:3,n:3,flow:false});
    s += D.box({x:762,y:114,w:130,h:36,t:sb('σ','P','2')+' = '+fx(P0.v,3),fs:14,s:3,n:3,badge:false});
    s += D.edge([[827,150],[827,164]],{s:3,n:3,flow:false});
    s += D.op({x:827,y:178,r:14,t:'√',s:3,n:3});
    s += D.edge([[827,192],[827,206]],{s:3,n:3,flow:false});
    s += D.box({x:762,y:206,w:130,h:36,t:sb('σ','P')+' = '+fx(SP,3),fs:14,s:3,n:3,badge:false,c:'dark'});
    s += D.txt(900,229,'R$ mi',{c:'t2',a:'start',s:3,n:3,hot:[3]});
    /* 5 · quantil da Normal */
    s += D.plate({x:526,y:292,w:420,h:256,label:'P&L DE 1 DIA ~ NORMAL',s:4,n:4,hot:[4]});
    const cx = 736, us = 55, base = 512, ht = 170, phi = u=>Math.exp(-u*u/2);
    const X = u=>cx+u*us, Y = u=>base-phi(u)*ht;
    const pts = (a,b,n)=>Array.from({length:n+1},(_,i)=>{ const u = a+(b-a)*i/n; return `${X(u).toFixed(1)} ${Y(u).toFixed(1)}`; });
    s += `<path d="M${X(-3.45).toFixed(1)} ${base} L${pts(-3.45,-Z99,24).join(' L')} L${X(-Z99).toFixed(1)} ${base} Z" fill="var(--bc)" fill-opacity=".5" ${D.dat({s:4,n:4})}/>`;
    s += D.edge([[540,base],[934,base]],{s:4,n:4,noarrow:true,flow:false,hot:[]});
    s += D.curve('M'+pts(-3.45,3.45,120).join(' L'),{s:4,n:4,hot:[4],w:2.4});
    s += D.curve(`M${cx} ${base} L${cx} 344`,{s:4,n:4,c:'dash thin'});
    s += D.txt(cx,336,'μ = 0',{c:'t2',s:4,n:4,size:11});
    [-2,-1,0,1,2].forEach(v=>{ s += D.txt((cx+v/SP*us).toFixed(1), 530, fx(v,0), {c:'t2',s:4,n:4,size:11}); });
    s += D.txt(934,530,'R$ mi',{c:'t2',a:'end',s:4,n:4,size:11});
    const xv = X(-Z99).toFixed(1);
    s += D.curve(`M${xv} ${base} L${xv} 350`,{s:4,n:4,hot:[4],c:'dash'});
    s += D.txt(600,362,'VaR 99%',{c:'tmb',a:'end',s:4,n:4,hot:[4]});
    s += D.txt(600,378,'= '+fx(VAR1,2),{c:'tmb',a:'end',s:4,n:4,hot:[4]});
    s += D.txt(552,452,'cauda 1%',{c:'t2',a:'start',s:4,n:4,hot:[4],size:11});
    s += D.edge([[cx,470],[612,470]],{s:4,n:4});
    s += D.txt(690,462,'2,326 σ',{c:'tm',s:4,n:4,hot:[4]});
    s += D.edge([[827,242],[827,318]],{s:4,n:4});
    s += D.txt(838,312,'N(0, σ²)',{c:'tm',a:'start',s:4,n:4,hot:[4]});
    /* 6 · horizonte e capital */
    s += D.plate({x:272,y:292,w:238,h:256,label:'HORIZONTE E CAPITAL',s:5,n:5,hot:[5]});
    s += D.edge([[608,350],[608,333],[496,333]],{s:5,n:5});
    s += D.box({x:386,y:312,w:108,h:42,t:fx(VAR1,2),sub:'VaR 99% · 1 dia',fs:15,s:5,n:5});
    s += D.edge([[440,354],[440,368]],{s:5,n:5,flow:false});
    s += D.op({x:440,y:384,r:16,t:'√10',fs:12,s:5,n:5});
    s += D.edge([[440,400],[440,414]],{s:5,n:5,flow:false});
    s += D.box({x:386,y:414,w:108,h:42,t:fx(VAR1*Math.sqrt(10),2),sub:'VaR 99% · 10 dias',fs:15,s:5,n:5,badge:false,c:'dark'});
    [['verde','0–4 exceções'],['amarela','5–9 exceções'],['vermelha','≥ 10 exceções']].forEach((z,i)=>{
      s += D.box({x:284,y:312+i*38,w:90,h:34,t:z[0],sub:z[1],fs:12,s:5,n:5,badge:false,c:i===0?'':'ghost'});
    });
    s += D.txt(329,440,'em 250 dias',{c:'t2',s:5,n:5,hot:[5],size:11});
    s += D.edge([[329,448],[329,482]],{s:5,n:5,flow:false});
    s += D.edge([[440,456],[440,482]],{s:5,n:5});
    s += D.box({x:284,y:482,w:210,h:52,t:'K ≈ 3 × '+fx(VAR1*Math.sqrt(10),2)+' = '+fx(3*VAR1*Math.sqrt(10),1),sub:'máx(VaR; '+sb('m','c')+' · média 60 d)',fs:13,s:5,n:5,badge:false,c:'gold'});
    /* 7 · decomposição de Euler */
    s += D.plate({x:16,y:292,w:240,h:256,label:'DECOMPOSIÇÃO (EULER)',s:6,n:6,hot:[6]});
    const z0 = 108, k = 40, rows = [['Ibovespa',COMP[0]],['Dólar',COMP[1]],['Pré 5 anos',COMP[2]],['Carteira',VAR1],['Σ isolados',ISOSUM]], ry = [320,356,392,434,470];
    s += D.curve(`M${z0} 312 L${z0} 500`,{s:6,n:6,c:'thin',col:'#7d8b9b'});
    rows.forEach((r,i)=>{
      const v = r[1], x = v>=0 ? z0 : z0+v*k, w = Math.abs(v*k), y = ry[i];
      s += D.txt(96,y+15,r[0],{c:'t2',a:'end',s:6,n:6,hot:[6]});
      s += i===4 ? `<rect x="${z0}" y="${y}" width="${w.toFixed(1)}" height="22" rx="3" fill="none" stroke="var(--bc)" stroke-width="1.6" stroke-dasharray="4 3" ${D.dat({s:6,n:6})}/>`
                 : `<rect class="grx" x="${x.toFixed(1)}" y="${y}" width="${Math.max(2,w).toFixed(1)}" height="22" rx="3" fill="var(--bc)" fill-opacity="${i===3?1:.75}" ${D.dat({s:6,n:6})}/>`;
      s += D.txt((v>=0 ? z0+w+5 : z0+5).toFixed(1), y+15, fx(v,2), {c:'tmb',a:'start',s:6,n:6,hot:i===3?[6]:[]});
    });
    s += D.brace({x1:+(z0+VAR1*k).toFixed(1),x2:+(z0+ISOSUM*k).toFixed(1),y:496,label:fx(VAR1-ISOSUM,2)+' ('+Math.round((1-VAR1/ISOSUM)*100)+'%)',s:6,n:6,hot:[6]});
    return s;
  },
  onStep:(k,svg)=>fixPts(svg),
  steps:[
    {t:'Mapeamento', d:'exposições $w$', cap:'Cada posição da carteira de negociação (trading book) vira exposição a fatores de risco: delta no Ibovespa, câmbio e PV01 no vértice pré de 5 anos. O vetor <b>w</b> resume a mesa em R$ mi por fator. Sem esse mapeamento linear, o método não funciona.',
      sym:[['w_i','exposição ao fator i (R\\$ mi)'],['\\Delta V\\approx w^{\\top}r','P&L linear nos retornos']], ex:'w=(40;\\;25;\\;40)\\ \\text{R\\$ mi}'},
    {t:'Volatilidades', d:'$s=w\\odot\\sigma$', cap:'Cada fator recebe a volatilidade diária <b>σ</b> do seu retorno, em geral estimada por EWMA com λ = 0,94. O produto elemento a elemento <b>s = w ⊙ σ</b> é o desvio-padrão em reais de cada posição sozinha.',
      sym:[['\\sigma_i','desvio-padrão diário do fator'],['\\odot','produto elemento a elemento']], ex:'s_1=40\\times1{,}8\\%=0{,}72\\ \\text{R\\$ mi}'},
    {t:'Correlações', d:'matriz $\\rho$ e $\\Sigma$', cap:'A matriz <b>ρ</b> diz como os fatores andam juntos: Ibovespa e dólar se movem em sentidos opostos (−0,45), então a posição comprada em dólar protege as ações. A covariância é <b>Σ = DρD</b>, com D = diag(σ).',
      sym:[['\\rho_{ij}','correlação entre fatores'],['\\Sigma','matriz de covariância']], ex:'\\rho_{\\text{Ibov,USD}}=-0{,}45'},
    {t:'Variância', d:'$\\sigma_P^2=s^{\\top}\\rho\\,s$', cap:'A variância da carteira é uma <b>forma quadrática</b>: soma das variâncias isoladas mais as covariâncias cruzadas. Aqui os termos cruzados valem −0,121 e derrubam a variância de 0,634 para 0,513 (R$ mi²).',
      sym:[['s^{\\top}\\rho s','soma de n² termos'],['\\sigma_P','desvio-padrão do P&L']], ex:'\\sigma_P=\\sqrt{0{,}513}=0{,}716\\ \\text{R\\$ mi}'},
    {t:'Quantil normal', d:'$z_{0{,}99}=2{,}326$', cap:'Com P&L normal de média zero, o <b>VaR a 99%</b> é a perda que só é superada com 1% de probabilidade: z vezes σ<sub>P</sub>. Em 250 dias úteis, espera-se que ela seja ultrapassada em cerca de 2 a 3 dias.',
      sym:[['z_{\\alpha}=\\Phi^{-1}(\\alpha)','quantil da Normal padrão'],['\\alpha=99\\%','nível de confiança']], ex:'\\text{VaR}=2{,}326\\times0{,}716=1{,}67\\ \\text{R\\$ mi}'},
    {t:'Horizonte e capital', d:'$\\sqrt{10}$ e $m_c\\ge3$', cap:'Com retornos i.i.d., o VaR de 10 dias é o diário vezes √10. Em Basileia (1996), o capital é o maior entre o VaR de ontem e m<sub>c</sub> ≥ 3 vezes a média de 60 dias; exceções no backtesting elevam m<sub>c</sub>. Desde o FRTB, o modelo interno usa ES a 97,5%.',
      sym:[['\\sqrt{h}','regra da raiz do tempo'],['m_c','multiplicador (3 + plus)']], ex:'\\text{VaR}^{10d}=1{,}67\\sqrt{10}=5{,}27'},
    {t:'Decomposição', d:'VaR componente (Euler)', cap:'Pela regra de Euler, o VaR se reparte entre as posições e as parcelas somam exatamente o total. O dólar contribui com −0,12: é a posição que diversifica a carteira, e o ganho chega a 40% da soma dos VaRs isolados.',
      sym:[['c_i','VaR componente do fator i'],['\\partial\\text{VaR}/\\partial w_i','VaR marginal']], ex:'1{,}56-0{,}12+0{,}22=1{,}67', ms:5200}
  ],
  fm:[
    {n:0, tex:'\\Delta V\\approx\\textstyle\\sum_i w_i\\,r_i=w^{\\top}r', lbl:'P&L linear (delta) nos retornos dos fatores'},
    {n:1, tex:'s=w\\odot\\sigma,\\qquad \\sigma_i=\\sqrt{\\operatorname{Var}(r_i)}', lbl:'volatilidade em reais de cada posição'},
    {n:2, tex:'\\Sigma=D\\,\\rho\\,D,\\qquad D=\\operatorname{diag}(\\sigma)', lbl:'covariância = volatilidades × correlações'},
    {n:3, tex:'\\sigma_P^2=w^{\\top}\\Sigma\\,w=\\sum_i s_i^2+2\\sum_{i<j}\\rho_{ij}s_is_j', lbl:'forma quadrática: variâncias + covariâncias'},
    {n:4, tex:'\\text{VaR}_{\\alpha}=z_{\\alpha}\\,\\sigma_P,\\qquad z_{0{,}99}=\\Phi^{-1}(0{,}99)', lbl:'quantil da Normal (média do P&L ≈ 0)'},
    {n:5, tex:'K_t=\\max\\!\\big(\\text{VaR}_{t-1},\\;m_c\\,\\overline{\\text{VaR}}_{60}\\big)', lbl:'capital (Basileia 1996), VaR de 10 dias = VaR diário × √10'},
    {n:6, tex:'c_i=z_{\\alpha}\\,\\frac{s_i\\,(\\rho s)_i}{\\sigma_P},\\qquad \\textstyle\\sum_i c_i=\\text{VaR}', lbl:'VaR componente: alocação de Euler'}
  ],
  charts:[
    {name:'VaR isolado × componente', prov:'calc', note:'Carteira do diagrama: w = 40; 25; 40 R$ mi e σ diária de 1,8%; 1,1%; 0,5%. Em azul, o VaR de cada fator sozinho (z·s<sub>i</sub>); em laranja, a contribuição de Euler, que soma exatamente o VaR da carteira. Passe o mouse nas barras.',
      fn: api => divBars({cats:['Ibovespa','Dólar (USD/BRL)','Pré 5 anos','Carteira'], hl:[3],
        series:[{name:'VaR isolado (z·sᵢ)', vals:[...ISO, ISOSUM]},{name:'contribuição de Euler', vals:[...COMP, VAR1]}],
        xmin:-.5, xmax:3.2, xt:[-.5,0,.5,1,1.5,2,2.5,3], xf:v=>(v<0?'−':'')+api.nf(Math.abs(v), v%1?1:0), xl:'VaR 99% em 1 dia (R$ mi)', fmt:v=>(v<0?'−':'')+api.nf(Math.abs(v),2),
        after:(F,p,band,th)=>{ if (p<1) return; const yo = F.y0+band*3.5+1.5+th/2+4;
          api.text('← diversificação −'+api.nf(ISOSUM-VAR1,2)+' (−'+api.nf((1-VAR1/ISOSUM)*100,0)+'%)', F.X(VAR1)+40, yo, {size:10.5, col:api.TOK.t1, weight:700}); }})(api)},
    {name:'VaR × correlação', prov:'calc', note:'VaR 99% de 1 dia da mesma carteira quando só a correlação Ibovespa × dólar muda. Quanto mais negativa, maior o hedge; acima de 0,72 a matriz deixa de ser positiva semidefinida, por isso a curva para em 0,70.',
      fn: api => {
        const xs = Array.from({length:67},(_,i)=>-.95+i*.025).filter(v=>v<=.701);
        const pts = xs.map(r=>{ const R = RHO.map(x=>x.slice()); R[0][1] = R[1][0] = r; return [+r.toFixed(3), Z99*Math.sqrt(varP(R).v)]; });
        return DL.C.lines({xmin:-1, xmax:.75, ymin:0, ymax:3.2, xl:'correlação Ibovespa × dólar', yl:'VaR 99% (R$ mi)', xt:[-1,-.75,-.5,-.25,0,.25,.5,.75], yt:[0,1,2,3], xf:v=>(v<0?'−':'')+api.nf(Math.abs(v),2), yf:v=>api.nf(v,0),
          series:[{name:'VaR da carteira', pts, col:DL.SER[0]},{name:'soma dos VaRs isolados', pts:[[-1,ISOSUM],[.75,ISOSUM]], col:DL.SER[5], dash:[5,4]}],
          points:[{x:-.45, y:VAR1, label:'hoje: '+api.nf(VAR1,2), col:DL.SER[0]}], marks:[{x:-.45, label:'ρ = −0,45'}], tf:v=>api.nf(v,3)})(api);
      }}
  ],
  cards:{
    oque:'Medida de risco de mercado que supõe P&L linear nos fatores e distribuição Normal: VaR = z·√(wᵀΣw). Base do RiskMetrics (1994) e dos primeiros modelos internos de Basileia (1996).',
    intuicao:'Cada posição tem sua oscilação típica; as correlações dizem quanto elas se somam ou se anulam. O VaR é essa oscilação combinada, esticada até o pior 1% dos dias.',
    quando:'Carteiras lineares (ações, câmbio, juros via PV01), limites diários e intradiários por mesa, alocação de risco e referência rápida ao lado da simulação histórica e do Monte Carlo.',
    limite:'Subestima caudas gordas e assimetria, ignora convexidade (gama de opções), a regra √h supõe retornos i.i.d. e as correlações mudam nas crises. Fora da Normal, o VaR não é subaditivo e nada diz sobre a perda além do quantil.',
    custo:'Montar Σ custa O(n²) e cada avaliação de wᵀΣw também; milhares de fatores em milissegundos. Exige estimar n(n+1)/2 covariâncias, em geral por EWMA.'
  },
  refs:[
    {k:'paper', t:'Jorion, P. (1996). Value at Risk. Irwin (3. ed., McGraw-Hill, 2007).', u:'https://www.mheducation.com/highered/product/value-at-risk-jorion.html'},
    {k:'paper', t:'J.P. Morgan; Reuters (1996). RiskMetrics: Technical Document, 4. ed. (1. ed. 1994).', u:'https://www.msci.com/documents/10199/5915b101-4206-4ba0-aee2-3449d5c7e95a'},
    {k:'paper', t:'Basel Committee on Banking Supervision (1996). Amendment to the capital accord to incorporate market risks. BIS.'},
    {k:'paper', t:'Kupiec, P. H. (1995). Techniques for verifying the accuracy of risk measurement models. The Journal of Derivatives, 3(2), 73–84.'},
    {k:'read', t:'Tasche, D. (2008). Capital allocation to business units and sub-portfolios: the Euler principle. arXiv:0708.2542.'}
  ],
  books:[]
});
})();
