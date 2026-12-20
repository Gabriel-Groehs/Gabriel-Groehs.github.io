/* Inference Pipeline Deployment — Iusztin & Labonne (2024), cap. 10. Fórmulas de teoria das filas: lei de Little (Little, 1961),
   fila M/M/c e fórmula C de Erlang (Kleinrock, 1975; Gross et al., 2008) e a distribuição exata do tempo total T = Wq + S com serviço
   exponencial. Modelo: cada réplica do endpoint atende um pedido por vez (c servidores), chegadas de Poisson com taxa λ e tempo de
   serviço exponencial de média S. É uma APROXIMAÇÃO: um endpoint real com batching contínuo atende vários pedidos por réplica e
   o tempo de geração não é exponencial. Todos os números (λ, S, latências dos serviços, parâmetros do autoscaling) são ILUSTRATIVOS. */
(function(){
const U = DL.util, nf = U.nf;
const tx = (v, d = 2) => nf(v, d).replace(/\./g, '\\,').replace(',', '{,}').replace('−', '-');
const tw = s => Math.round(7.1 * s.length + 22);
/* ---------- carga e fila ---------- */
const LAM = 3.2, S = 2.0, MU = 1 / S, SLO = 7.0, A = LAM / MU;
function erlangC(c, a){ let s = 0, t = 1; for (let k = 0; k < c; k++){ if (k > 0) t *= a / k; s += t; } const tc = t * a / c / (1 - a / c); return tc / (s + tc); }
function q(c){ const C = erlangC(c, A), th = c * MU - LAM, wq = C / th;
  const sf = t => (1 - C) * Math.exp(-MU * t) + C * (Math.abs(MU - th) < 1e-9 ? (1 + MU * t) * Math.exp(-MU * t) : (MU * Math.exp(-th * t) - th * Math.exp(-MU * t)) / (MU - th));
  let lo = 0, hi = 1e3; for (let i = 0; i < 80; i++){ const m = (lo + hi) / 2; if (sf(m) > .05) lo = m; else hi = m; }
  return {c, C, th, wq, p95: lo, pw95: C > .05 ? Math.log(C / .05) / th : 0, rho: A / c}; }
const CS = [7,8,9,10,11,12], QS = CS.map(q);
const CSTAR = QS.find(r => r.p95 <= SLO).c, QC = q(CSTAR), W = QC.wq + S, L = LAM * W, LQ = LAM * QC.wq;
/* ---------- orçamento de latência ---------- */
const LAT = [['rede do cliente', 40], ['FastAPI (negócio)', 15], ['retrieval (RAG)', 80], ['montagem do prompt', 5], ['fila no endpoint', QC.wq * 1000], ['geração do LLM', S * 1000]];
const TOT = LAT.reduce((a, r) => a + r[1], 0);
/* ---------- autoscaling (simulação determinística por minuto) ---------- */
const RHO_T = 0.7, CMIN = 2, CMAX = 16, DELAY = 4, COOL = 10, NMIN = 360;
const lamT = t => 1.2 + 0.8 * t / NMIN + 1.6 * Math.exp(-Math.pow((t - 140) / 22, 2));
const need = t => Math.min(CMAX, Math.max(CMIN, Math.ceil(lamT(t) * S / RHO_T)));
const AUTO = (() => { let cur = need(0), pend = [], last = -1e9; const dem = [], cap = [], want = []; let over = 0, rmax = 0;
  for (let t = 0; t <= NMIN; t++){ pend = pend.filter(p => { if (p.t <= t){ cur += p.n; return false; } return true; });
    const planned = cur + pend.reduce((a, p) => a + p.n, 0), d = need(t);
    if (d > planned){ pend.push({t: t + DELAY, n: d - planned}); last = t; } else if (d < cur && t - last >= COOL){ cur = d; last = t; }
    const a = lamT(t) * S; dem.push(a); cap.push(cur); want.push(d); if (a / cur > RHO_T + 1e-9) over++; rmax = Math.max(rmax, a / cur); }
  return {dem, cap, want, over, rmax, peak: Math.max(...dem), cmax: Math.max(...cap)}; })();

DL.model({
  id:'deployment', name:'Inference Deployment', full:'Deploy do pipeline de inferência: microsserviços, modos de serving, filas M/M/c e autoscaling',
  year:2024, authors:'Paul Iusztin & Maxime Labonne', venue:"LLM Engineer's Handbook, cap. 10 (Packt, 2024)",
  tipo:'livro', apps:['serving'],
  summary:`O serviço tem um microsserviço de negócio (FastAPI) e um endpoint de LLM que escalam separados. Com λ = ${nf(LAM,1)} req/s e S = ${nf(S,1)} s por pedido, a fila M/M/c diz quantas réplicas bastam: c = ${CSTAR} dá p95 de ${nf(QC.p95,2)} s e espera média de ${nf(QC.wq*1000,0)} ms, enquanto c = ${CSTAR-1} viola o SLO de ${nf(SLO,0)} s. O autoscaling acompanha a carga com cooldown e atraso de subida.`,
  diaTitle:'online × async × batch → API de negócio e endpoint do LLM → lei de Little → fila M/M/c (Erlang C) → p95 × réplicas → autoscaling',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'start',s:n,n,hot:[n],size:11},o||{}));
    const Bd = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const ln = (x1,y1,x2,y2,n,o={})=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.col||'#9aa7b5'}" stroke-width="${o.w||1}"${o.dash?` stroke-dasharray="${o.dash}"`:''} ${D.dat({s:n,n,hot:o.hot||[]})}/>`;
    const rc = (x,y,w,h,n,fill,op)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill}" fill-opacity="${op||.85}" ${D.dat({s:n,n,hot:[n]})}/>`;
    const sb = D.sb;
    let g = '';
    /* 1 · modos */
    g += D.plate({x:18,y:18,w:282,h:250,label:'MODOS DE SERVING',tw:tw('MODOS DE SERVING'),s:0,n:0,hot:[0]});
    [['Online','síncrono','o cliente espera a resposta','latência de segundos (p95)'],['Assíncrono','fila + callback','o pedido entra numa fila','resultado em minutos'],['Batch','lote de dados','job agendado sobre N itens','conta a vazão, não a latência']].forEach((m,i)=>{ const y = 50 + i*62;
      g += D.box({x:30,y,w:104,h:44,t:m[0],sub:m[1],s:0,n:0,badge:false,fs:12,fs2:10,c:i===0?'gold':''}) + T(146,y+19,m[2],0,{c:'t1',size:10}) + T(146,y+35,m[3],0,{c:'t2',size:10}); });
    g += T(30,248,'este laboratório: serviço online com LLM',0,{c:'tmb',size:10.5});
    g += Bd(18,18,0);
    g += D.edge([[300,143],[330,143]],{s:1,n:1});
    /* 2 · microsserviços */
    g += D.plate({x:330,y:18,w:300,h:250,label:'API DE NEGÓCIO + ENDPOINT DO LLM',tw:tw('API DE NEGÓCIO + ENDPOINT DO LLM'),s:1,n:1,hot:[1]});
    g += T(346,44,'tempo médio de cada etapa de um pedido (ms)',1,{c:'t2',size:10});
    const mx = 100 / (S * 1000);
    LAT.forEach((r,i)=>{ const y = 54 + i*21, w = Math.max(2, r[1]*mx);
      g += T(346,y+11,r[0],1,{c:'t1',size:10}) + rc(468,y,w,14,1,i>=4?'#c2416b':'#2f6db5') + T(468+w+6,y+11,nf(r[1],0),1,{c:'tmb',size:10}); });
    g += ln(346,186,614,186,1);
    g += T(346,204,`total médio ≈ ${nf(TOT/1000,2)} s`,1,{c:'tmb',size:10.5});
    g += T(346,222,`o LLM (fila + geração) é ${nf((LAT[4][1]+LAT[5][1])/TOT*100,0)}% do tempo`,1,{c:'t1',size:10});
    g += T(346,240,'FastAPI (CPU) e endpoint (GPU) escalam',1,{c:'t2',size:10}) + T(346,254,'separadamente',1,{c:'t2',size:10});
    g += Bd(330,18,1);
    g += D.edge([[630,143],[660,143]],{s:2,n:2});
    /* 3 · Little */
    g += D.plate({x:660,y:18,w:282,h:250,label:'LEI DE LITTLE',tw:tw('LEI DE LITTLE'),s:2,n:2,hot:[2]});
    g += T(676,44,'L = λ · W  (regime estável)',2,{c:'tmb',size:11});
    g += T(676,64,`λ = ${nf(LAM,1)} req/s`,2,{c:'t1',size:10.5}) + T(676,82,`W = W${sb('','q')} + S = ${nf(QC.wq,3)} + ${nf(S,1)} = ${nf(W,3)} s`,2,{c:'t1',size:10.5});
    g += T(676,100,`L = ${nf(LAM,1)} × ${nf(W,3)} = ${nf(L,2)} pedidos`,2,{c:'tmb',size:10.5});
    g += T(676,126,`c = ${CSTAR} réplicas, 1 pedido por vez cada`,2,{c:'t2',size:10});
    for (let i = 0; i < CSTAR; i++){ const x = 676 + i*26, fr = Math.max(0, Math.min(1, A - i));
      g += `<g ${D.dat({s:2,n:2,hot:[2]})}><rect x="${x}" y="134" width="22" height="26" rx="4" fill="#eef1f5" stroke="#c7ced6"/><rect x="${x}" y="${160-26*fr}" width="22" height="${26*fr}" rx="4" fill="var(--bc)" fill-opacity=".85"/></g>`; }
    g += T(676,182,`ocupadas: a = λ/μ = ${nf(A,1)}  (ρ = ${nf(QC.rho,2)})`,2,{c:'t1',size:10});
    g += T(676,200,`na fila: L${sb('','q')} = λ·W${sb('','q')} = ${nf(LQ,2)}`,2,{c:'t1',size:10});
    g += T(676,218,`no sistema: L = a + L${sb('','q')} = ${nf(A+LQ,2)}`,2,{c:'tmb',size:10});
    g += T(676,240,'vale para qualquer distribuição de',2,{c:'t2',size:10}) + T(676,254,'chegadas e de serviço',2,{c:'t2',size:10});
    g += Bd(660,18,2);
    g += D.edge([[159,268],[159,292]],{s:3,n:3,flow:false});
    g += D.edge([[300,417],[330,417]],{s:4,n:4});
    g += D.edge([[630,417],[660,417]],{s:5,n:5});
    /* 4 · M/M/c */
    g += D.plate({x:18,y:292,w:282,h:250,label:'FILA M/M/c · ERLANG C',tw:tw('FILA M/M/c · ERLANG C'),s:3,n:3,hot:[3]});
    g += T(30,320,`λ = ${nf(LAM,1)} · μ = 1/S = ${nf(MU,1)} req/s · c = ${CSTAR}`,3,{c:'t1',size:10.5});
    g += T(30,338,`a = λ/μ = ${nf(A,1)} erlangs · ρ = a/c = ${nf(QC.rho,3)}`,3,{c:'t1',size:10.5});
    g += T(30,360,'Erlang C: probabilidade de esperar',3,{c:'t2',size:10});
    g += T(30,376,`C(${CSTAR}; ${nf(A,1)}) = ${nf(QC.C,3)}`,3,{c:'tmb',size:11});
    g += T(30,396,`W${sb('','q')} = C / (cμ − λ) = ${nf(QC.C,3)} / ${nf(QC.th,1)} = ${nf(QC.wq,3)} s`,3,{c:'t1',size:10.5});
    g += T(30,414,`P(W${sb('','q')} &gt; t) = C · e^(−(cμ−λ)t)`,3,{c:'t1',size:10.5});
    g += T(30,432,`p95 da espera = ln(C/0,05)/(cμ−λ) = ${nf(QC.pw95,2)} s`,3,{c:'t1',size:10});
    g += T(30,450,`p95 do tempo total T = W${sb('','q')} + S: ${nf(QC.p95,2)} s`,3,{c:'tmb',size:10});
    g += T(30,468,'M/M/c: chegadas de Poisson, serviço exponencial',3,{c:'t2',size:9.5});
    g += D.box({x:30,y:482,w:258,h:44,t:`p95 total ≈ ${nf(QC.p95,2)} s`,sub:`com c = ${CSTAR} réplicas`,s:3,n:3,badge:false,c:'dark',fs:14,fs2:10});
    g += Bd(18,292,3);
    g += D.edge([[480,268],[480,292]],{s:4,n:4,flow:false});
    /* 5 · SLO × réplicas */
    g += D.plate({x:330,y:292,w:300,h:250,label:'SLO × RÉPLICAS',tw:tw('SLO × RÉPLICAS'),s:4,n:4,hot:[4]});
    g += T(346,320,`p95 do tempo total (s) por número de réplicas`,4,{c:'t2',size:10});
    const bh = 110, by = 340, vmax = 13;
    g += D.bars({x:350,y:by,w:260,h:bh,vals:QS.map(r=>r.p95),max:vmax,gap:10,cols:(i,v)=>v<=SLO?'#13917f':'#c2416b',labels:CS.map(c=>'c = '+c),s:4,n:4,lsize:9.5});
    QS.forEach((r,i)=>{ g += T(350+i*45+17.5,by+bh+27,nf(r.p95,1)+' s',4,{a:'middle',c:'tmb',size:9.5}); });
    const ys = by + bh - bh * SLO / vmax;
    g += ln(346,ys,614,ys,4,{dash:'4 3',col:'#1d2733',w:1.2}) + T(614,ys-4,`SLO ${nf(SLO,0)} s`,4,{a:'end',c:'tmb',size:10});
    g += T(346,500,`menor c com p95 ≤ SLO: c = ${CSTAR} (${nf(QC.p95,2)} s)`,4,{c:'tmb',size:10.5});
    g += T(346,518,`c = ${CSTAR-1} dá ${nf(QS.find(r=>r.c===CSTAR-1).p95,2)} s e viola o SLO`,4,{c:'t1',size:10});
    g += T(346,534,'custo proporcional ao número de réplicas',4,{c:'t2',size:10});
    g += Bd(330,292,4);
    /* 6 · autoscaling */
    g += D.plate({x:660,y:292,w:282,h:250,label:'AUTOSCALING',tw:tw('AUTOSCALING'),s:5,n:5,hot:[5]});
    g += T(676,320,`alvo ρ = ${nf(RHO_T,1)} · mín ${CMIN} · máx ${CMAX}`,5,{c:'t1',size:10.5});
    g += T(676,336,`subida +${DELAY} min · cooldown de descida ${COOL} min`,5,{c:'t2',size:10});
    const cx0 = 690, cw = 236, cy0 = 482, ch = 110, ymax = 12, X = t => cx0 + t / NMIN * cw, Y = v => cy0 - v / ymax * ch;
    g += ln(cx0,cy0,cx0+cw,cy0,5,{hot:[]}) + ln(cx0,cy0-ch,cx0,cy0,5,{hot:[]});
    let dd = '', cd = '';
    AUTO.dem.forEach((a,t)=>{ dd += (t ? ' L' : 'M') + X(t).toFixed(1) + ' ' + Y(a).toFixed(1); });
    AUTO.cap.forEach((c,t)=>{ cd += (t ? ' L' + X(t).toFixed(1) + ' ' + Y(AUTO.cap[t-1]).toFixed(1) + ' L' : 'M') + X(t).toFixed(1) + ' ' + Y(c).toFixed(1); });
    g += D.curve(cd,{s:5,n:5,w:2.2,col:'#d9822b'}) + D.curve(dd,{s:5,n:5,w:2.4,col:'#2f6db5'});
    [0,3,6].forEach(h => { g += T(X(h*60),498,h+' h',5,{a:'middle',c:'t2',size:9.5,hot:[]}); });
    g += T(676,350,'erlangs / réplicas',5,{c:'t2',size:9.5,hot:[]});
    g += T(676,516,'azul: demanda a(t) = λ(t)·S · laranja: réplicas c(t)',5,{c:'t2',size:9.5});
    g += T(676,532,`ρ máx = ${nf(AUTO.rmax,2)} · ρ &gt; 0,7 em ${AUTO.over} de ${NMIN} min`,5,{c:'tmb',size:10});
    g += Bd(660,292,5);
    return g;
  },
  steps:[
    {t:'Modos de serving', d:'online · async · batch', cap:`O capítulo distingue três modos. <b>Online</b>: o cliente espera a resposta, com latência de segundos e capacidade sempre ligada. <b>Assíncrono</b> (asynchronous): o pedido entra numa fila e o resultado volta por callback ou consulta, adequado a tarefas longas. <b>Batch</b>: um job processa muitos itens agendados, e importa a vazão, não a latência. O restante deste laboratório trata do caso online, o mais exigente para dimensionar.`,
      sym:[['\\mathrm{SLO}','objetivo de nível de serviço (aqui p95 ≤ '+SLO+' s)']]},
    {t:'API de negócio + endpoint do LLM', d:'$T=\\sum t_i + W_q + S$', cap:`A <b>API de negócio</b> (FastAPI) valida a entrada, faz o retrieval do RAG e monta o prompt; o <b>endpoint do LLM</b> (SageMaker) só faz inferência, em GPU. Separá-los permite escalar cada um conforme o seu gargalo. No exemplo, rede, API, retrieval e prompt somam ${nf(TOT-LAT[4][1]-LAT[5][1],0)} ms; a fila no endpoint, ${nf(LAT[4][1],0)} ms; e a geração, ${nf(LAT[5][1],0)} ms. O LLM responde por <b>${nf((LAT[4][1]+LAT[5][1])/TOT*100,0)}%</b> do tempo, por isso é ele que se dimensiona.`,
      sym:[['W_q','tempo de espera na fila do endpoint'],['S','tempo de serviço (geração)']], ex:`T\\approx${tx(TOT/1000,2)}\\,\\mathrm{s}`},
    {t:'Lei de Little', d:'$L=\\lambda W$', cap:`A <b>lei de Little</b> relaciona três médias em regime estável: pedidos no sistema L, taxa de chegada λ e tempo médio no sistema W. Vale sem supor distribuição alguma. Com λ = ${nf(LAM,1)} req/s e W = ${nf(W,3)} s, há em média <b>${nf(L,2)}</b> pedidos no endpoint: ${nf(A,1)} em serviço (a = λ/μ) e ${nf(LQ,2)} na fila. É a conta mais rápida para checar se o número de réplicas é plausível.`,
      sym:[['\\lambda','taxa de chegada (req/s)'],['W','tempo médio no sistema'],['L','número médio de pedidos no sistema']], ex:`L=${tx(LAM,1)}\\times${tx(W,3)}=${tx(L,2)}`},
    {t:'Fila M/M/c', d:'$C(c,a)$ de Erlang', cap:`Modelando cada réplica como um servidor e o endpoint como fila <b>M/M/c</b>, a <b>fórmula C de Erlang</b> dá a probabilidade de um pedido ter de esperar. Com a = λ/μ = ${nf(A,1)} erlangs e c = ${CSTAR}, a utilização é ρ = ${nf(QC.rho,3)} e C = <b>${nf(QC.C,3)}</b>. A espera média é W<sub>q</sub> = C/(cμ − λ) = ${nf(QC.wq,3)} s. Perto de ρ = 1 a espera explode: uma réplica a menos muda muito mais do que uma a mais.`,
      sym:[['a','carga oferecida, em erlangs'],['\\rho','utilização por réplica a/c'],['C','probabilidade de esperar (Erlang C)']], ex:`C(${CSTAR};\\,${tx(A,1)})=${tx(QC.C,3)}`, ms:5200},
    {t:'p95 × réplicas', d:'$P(T>t)$ exato', cap:`O SLO fala em percentil, não em média. Com serviço exponencial, o tempo total T = W<sub>q</sub> + S tem cauda de forma fechada: o p95 sai por busca numérica em P(T &gt; t) = 0,05. Para c = ${CSTAR-1}, o p95 é ${nf(QS.find(r=>r.c===CSTAR-1).p95,2)} s, acima do SLO de ${nf(SLO,0)} s; para <b>c = ${CSTAR}</b>, ${nf(QC.p95,2)} s. Com réplicas demais, o p95 tende a −S·ln(0,05) = ${nf(-S*Math.log(.05),2)} s, o piso do próprio serviço: mais réplicas só custam.`,
      sym:[['\\theta','cμ − λ, taxa de esvaziamento da fila'],['p_{95}','tempo abaixo do qual caem 95% dos pedidos']], ex:`p_{95}(${CSTAR})=${tx(QC.p95,2)}\\,\\mathrm{s}`, ms:5200},
    {t:'Autoscaling', d:'$c^*=\\lceil a/\\rho_{alvo}\\rceil$', cap:`A carga varia, então o <b>autoscaling</b> (min, max, cooldown) ajusta c(t) para manter a utilização perto de ρ = ${nf(RHO_T,1)}: c* = ⌈a(t)/ρ<sub>alvo</sub>⌉ entre ${CMIN} e ${CMAX}. Subir uma réplica de GPU leva minutos (aqui ${DELAY}) e o <b>cooldown</b> de ${COOL} min evita oscilar para baixo. Na simulação, o pico de ${nf(AUTO.peak,1)} erlangs pede ${AUTO.cmax} réplicas e a utilização real chega a ρ = ${nf(AUTO.rmax,2)}, acima da meta, durante a subida (${AUTO.over} de ${NMIN} min acima de 0,7). Depois do pico, o cooldown segura as réplicas antes de baixar: custa um pouco, mas evita oscilar.`,
      sym:[['\\rho_{alvo}','utilização desejada'],['c_{min},c_{max}','limites da política']], ex:`\\lceil ${tx(AUTO.peak,1)}/${tx(RHO_T,1)}\\rceil=${AUTO.cmax}`, ms:5200}
  ],
  fm:[
    {n:0, tex:'\\text{online: } T\\le\\mathrm{SLO};\\qquad \\text{assíncrono: fila}+\\text{callback};\\qquad \\text{batch: } T_{job}=\\dfrac{N}{\\text{vazão}}', lbl:'os três modos de inferência'},
    {n:1, tex:'T=t_{rede}+t_{API}+t_{retr}+t_{prompt}+W_q+S', lbl:'tempo total de um pedido'},
    {n:2, tex:'L=\\lambda W,\\qquad L_q=\\lambda W_q,\\qquad L=L_q+\\dfrac{\\lambda}{\\mu}', lbl:'lei de Little'},
    {n:3, tex:'a=\\dfrac{\\lambda}{\\mu},\\ \\rho=\\dfrac{a}{c},\\quad C(c,a)=\\dfrac{\\frac{a^c}{c!}\\,\\frac{1}{1-\\rho}}{\\sum_{k=0}^{c-1}\\frac{a^k}{k!}+\\frac{a^c}{c!}\\,\\frac{1}{1-\\rho}}', lbl:'fórmula C de Erlang (M/M/c)', hot:[3]},
    {n:3, tex:'W_q=\\dfrac{C(c,a)}{c\\mu-\\lambda},\\qquad P(W_q>t)=C(c,a)\\,e^{-(c\\mu-\\lambda)t}', lbl:'espera média e cauda da espera'},
    {n:4, tex:'P(T>t)=(1-C)e^{-\\mu t}+C\\,\\dfrac{\\mu e^{-\\theta t}-\\theta e^{-\\mu t}}{\\mu-\\theta},\\quad \\theta=c\\mu-\\lambda', lbl:'cauda do tempo total T = W_q + S (serviço exponencial)'},
    {n:4, tex:'c^{\\star}=\\min\\{c:\\ p_{95}(c)\\le\\mathrm{SLO}\\}', lbl:'réplicas mínimas que cumprem o SLO'},
    {n:5, tex:'c^*(t)=\\mathrm{clamp}\\Big(\\Big\\lceil\\dfrac{\\lambda(t)\\,S}{\\rho_{alvo}}\\Big\\rceil,\\ c_{min},\\ c_{max}\\Big)', lbl:'autoscaling por utilização-alvo'}
  ],
  charts:[
    {name:'p95 × réplicas', prov:'calc', note:`<b>Cálculo exato</b> da fila M/M/c com λ = ${nf(LAM,1)} req/s e S = ${nf(S,1)} s (a = ${nf(A,1)} erlangs, estável só com c ≥ 7). O p95 do tempo total cai de ${nf(q(7).p95,1)} s (c = 7) para ${nf(QS[1].p95,2)} s (c = 8) e ${nf(QS[2].p95,2)} s (c = 9), e tende ao piso −S·ln(0,05) = ${nf(-S*Math.log(.05),2)} s. O SLO de ${nf(SLO,0)} s é cumprido a partir de c = ${CSTAR}. Aproximação: serviço exponencial.`,
      fn: api => { const cs = [7,8,9,10,11,12,13,14,15,16], rs = cs.map(q);
        return DL.C.lines({series:[{name:'p95 do tempo total', pts:rs.map(r=>[r.c,r.p95]), col:DL.SER[4], w:2.4},{name:'p95 da espera na fila', pts:rs.map(r=>[r.c,r.pw95]), col:DL.SER[0], w:2.2},{name:'SLO ('+nf(SLO,0)+' s)', pts:cs.map(c=>[c,SLO]), col:'#1d2733', w:1.4, dash:[5,4]}],
          xmin:7, xmax:16, ymin:0, ymax:13, xt:cs, xl:'réplicas c', yl:'segundos', xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>nf(v,2)+' s', marks:[{x:CSTAR,label:'c* = '+CSTAR}]})(api); }},
    {name:'Espera × utilização', prov:'calc', note:`<b>Cálculo exato</b> da espera média W<sub>q</sub> em unidades do tempo de serviço (W<sub>q</sub>/S = C/(c − a)) em função da utilização ρ, para c = 1, 4 e 16 servidores. A espera cresce sem limite quando ρ → 1, e a curva é mais suave com mais servidores: com c grande, pode-se trabalhar com ρ mais alto sem fila longa. Em ρ = 0,7, c = 1 espera ${nf(erlangC(1,.7)/(1-.7),2)} S e c = 16 espera ${nf(erlangC(16,.7*16)/(16-.7*16),3)} S.`,
      fn: api => { const rh = Array.from({length:48},(_,i)=>.3+i*.014).filter(r=>r<=.97);
        const mk = (c,name,col) => ({name, pts:rh.map(r=>[r, Math.min(10, erlangC(c,r*c)/(c*(1-r)))]), col, w:2.3});
        return DL.C.lines({series:[mk(1,'c = 1',DL.SER[4]),mk(4,'c = 4',DL.SER[1]),mk(16,'c = 16',DL.SER[2])],
          xmin:.3, xmax:.97, ymin:0, ymax:10, xl:'utilização ρ = a/c', yl:'W_q / S', xf:v=>nf(v,2), yf:v=>nf(v,0), tf:v=>nf(v,3)+' S', marks:[{x:RHO_T,label:'ρ = 0,7'}]})(api); }},
    {name:'Autoscaling', prov:'sim', note:`<b>Simulação didática determinística</b> (sem sorteio): carga λ(t) = 1,2 + 0,8·t/360 mais um pico gaussiano de 1,6 req/s em t = 140 min, S = ${nf(S,1)} s. A política mira ρ = ${nf(RHO_T,1)} (mín ${CMIN}, máx ${CMAX}), subida de ${DELAY} min e cooldown de descida de ${COOL} min. Pico de ${nf(AUTO.peak,1)} erlangs, ${AUTO.cmax} réplicas ao máximo, a utilização real chega a ρ = ${nf(AUTO.rmax,2)} e fica acima de 0,7 em ${AUTO.over} de ${NMIN} minutos, por causa do atraso de subida; depois do pico, o cooldown segura as réplicas.`,
      fn: api => { const ts = AUTO.dem.map((_,t)=>t);
        return DL.C.lines({series:[{name:'demanda a(t) = λ(t)·S (erlangs)', pts:ts.map(t=>[t,AUTO.dem[t]]), col:DL.SER[0], w:2.4},{name:'réplicas c(t)', pts:ts.map(t=>[t,AUTO.cap[t]]), col:DL.SER[1], w:2.4},{name:'c necessário (ρ ≤ 0,7)', pts:ts.map(t=>[t,AUTO.want[t]]), col:DL.SER[2], w:1.6, dash:[5,4]}],
          xmin:0, xmax:NMIN, ymin:0, ymax:12, xt:[0,60,120,180,240,300,360], xl:'minutos', yl:'erlangs / réplicas', xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>nf(v,1)})(api); }}
  ],
  cards:{
    oque:'O desenho de serving do pipeline de inferência: uma API de negócio (FastAPI) que faz validação, retrieval e montagem do prompt, e um endpoint de LLM em GPU (SageMaker), com modos online, assíncrono e batch, e autoscaling.',
    intuicao:'Um endpoint de LLM é uma fila com servidores caros. Pela lei de Little, a concorrência é taxa vezes tempo; pela fórmula de Erlang, a espera explode quando a utilização se aproxima de 1. Dimensionar é escolher c para o p95 caber no SLO sem pagar réplicas ociosas.',
    quando:'Ao expor um modelo a clientes reais, com meta de latência e custo. É o cap. 10 do livro (LLM Twin em AWS), onde microsserviços separam a regra de negócio do serving do modelo.',
    limite:'M/M/c supõe chegadas de Poisson e serviço exponencial; endpoints reais com batching contínuo atendem vários pedidos por réplica, o tempo de geração depende do tamanho da saída e há rajadas. Use a conta para o primeiro dimensionamento e valide com teste de carga.',
    custo:`Proporcional ao número de réplicas de GPU: c = ${CSTAR} contra c = ${CSTAR-1} troca ${nf(QS.find(r=>r.c===CSTAR-1).p95-QC.p95,2)} s de p95 por uma réplica. O autoscaling economiza fora do pico, mas o atraso de subida (${DELAY} min no exemplo) exige folga ou um piso.`
  },
  refs:[
    {k:'read', t:'Little, J. D. C. (1961). A Proof for the Queuing Formula: L = λW. Operations Research, 9(3), 383–387.', u:'https://doi.org/10.1287/opre.9.3.383'},
    {k:'read', t:'Gross, D.; Shortle, J. F.; Thompson, J. M.; Harris, C. M. (2008). Fundamentals of Queueing Theory, 4th ed. Wiley.', u:'https://doi.org/10.1002/9781118625651'},
    {k:'paper', t:'Kwon, W. et al. (2023). Efficient Memory Management for Large Language Model Serving with PagedAttention. SOSP 2023. arXiv:2309.06180.', u:'https://arxiv.org/abs/2309.06180'},
    {k:'soft', t:'Amazon SageMaker — Application Auto Scaling para endpoints.', u:'https://docs.aws.amazon.com/sagemaker/latest/dg/endpoint-auto-scaling.html'},
    {k:'soft', t:'FastAPI — documentação.', u:'https://fastapi.tiangolo.com/'}
  ],
  books:[['llmhb','Cap. 10 — Inference Pipeline Deployment'],['dmls','Deployment e infraestrutura de ML'],['rml','SLOs de modelos e operação confiável']],
  flow:'deployment'
});
})();
