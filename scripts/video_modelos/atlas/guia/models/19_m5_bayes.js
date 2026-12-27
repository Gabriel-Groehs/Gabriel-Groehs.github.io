/* Inferência Bayesiana — método central: MCMC (Metropolis–Hastings) para a PD de um grau.
   Dados do capítulo: 12 defaults em 1.000 tomadores, priori N(−4; 1,5²) no log-odds (lpost da página).
   As cadeias são executadas no navegador (semente fixa); a posteriori exata vem de integração numérica em grade. */
(function(){
const U = DL.util, nf = U.nf;
const expit = t => 1/(1+Math.exp(-t));
const lpost = th => { const p = expit(th); return 12*Math.log(p) + 988*Math.log(1-p) - 0.5*Math.pow((th+4)/1.5, 2); };
const lprior = th => -0.5*Math.pow((th+4)/1.5, 2);
const STARTS = [-1, -7, -4.2], S = 0.7, T = 600, BURN = 100;

/* Metropolis com passeio aleatório: três cadeias, uma única sequência pseudoaleatória */
const MH = (() => {
  const r = U.rng(3); let acc = 0, tot = 0;
  const ch = STARTS.map(th0 => {
    let th = th0; const a = [th];
    for (let t=0; t<T; t++){
      const z = U.gauss(r), prop = th + S*z;
      if (Math.log(r()) < lpost(prop) - lpost(th)){ th = prop; acc++; }
      tot++; a.push(th);
    }
    return a;
  });
  const mean = a => a.reduce((s,v)=>s+v,0)/a.length;
  const vr = a => { const m = mean(a); return a.reduce((s,v)=>s+(v-m)*(v-m),0)/(a.length-1); };
  const half = ch.map(a => a.slice(Math.floor(a.length/2))), n = half[0].length;
  const W = mean(half.map(vr)), B = n*vr(half.map(mean));
  const rhat = Math.sqrt(((n-1)/n*W + B/n)/W);
  const all = ch.flatMap(a => a.slice(BURN));
  return {ch, acc:acc/tot, W, B, n, rhat, pd:mean(all.map(expit)), draws:all};
})();

/* posteriori exata em grade (θ de −8 a −1) */
const EX = (() => {
  const g = [], h = 0.005; for (let t=-8; t<=-1+1e-9; t+=h) g.push(t);
  const lm = Math.max(...g.map(lpost)), w = g.map(t => Math.exp(lpost(t)-lm)), Z = w.reduce((s,v)=>s+v,0);
  let c = 0, lo = null, hi = null, m = 0, pd = 0;
  g.forEach((t,i) => { const q = w[i]/Z; m += t*q; pd += expit(t)*q; c += q; if (lo===null && c>=.025) lo = t; if (hi===null && c>=.975) hi = t; });
  const sd = Math.sqrt(g.reduce((s,t,i)=>s+(t-m)*(t-m)*w[i]/Z,0));
  return {g, dens:w.map(v=>v/(Z*h)), m, sd, lo, hi, pd};
})();

const P = (D, o) => `<g class="bx ${o.c||''}" ${D.dat(o)}><rect x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" rx="8"/>${o.badge===false?'':`<circle class="nbg" cx="${o.x+3}" cy="${o.y+3}" r="8.6"/><text class="nbt" x="${o.x+3}" y="${o.y+6.4}" text-anchor="middle">${(o.n!==undefined?o.n:o.s)+1}</text>`}</g>`;
const path = pts => 'M' + pts.map(p => p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' L');
const npdf = (x,m,s) => Math.exp(-0.5*((x-m)/s)**2)/(s*Math.sqrt(2*Math.PI));
const neg = v => String(v).replace('-', '−');

DL.model({
  id:'bayes', name:'Inferência Bayesiana', full:'MCMC: Metropolis–Hastings para a PD de um grau', year:1953,
  authors:'Metropolis, Rosenbluth, Rosenbluth, Teller & Teller · Hastings (1970)', venue:'Journal of Chemical Physics 21(6) · Biometrika 57(1)',
  fam:'m5', tipo:'sup', apps:['tab'],
  summary:'Com 12 defaults em 1.000 tomadores, a PD precisa carregar a própria incerteza. O MCMC amostra a posteriori sem calcular a integral da evidência: propõe, aceita ou rejeita, e a cadeia desenha a distribuição.',
  diaTitle:'teorema de Bayes, uma iteração de Metropolis–Hastings e as cadeias',
  vb:'0 0 960 560',
  legend:['box','op','edge'],
  diagram: D => {
    const sb = D.sb, th_t = sb('θ', null, '(t)'), th_t1 = sb('θ', null, '(t+1)');
    /* linha 1: priori × verossimilhança ∝ posteriori */
    const X1 = t => 46 + (t+8)/7*218, X3 = t => 640 + (t+8)/7*272;
    const grid = []; for (let t=-8; t<=-1.0001; t+=.05) grid.push(t);
    const prior1 = grid.map(t => [X1(t), 172 - 74*Math.exp(-0.5*((t+4)/1.5)**2)]);
    const pk = Math.max(...EX.dens), pkPrior = npdf(-4,-4,1.5);
    const post3 = EX.g.filter((t,i)=>i%4===0).map(t => [X3(t), 172 - 76*Math.exp(lpost(t)-lpost(EX.g[EX.dens.indexOf(pk)]))]);
    const prior3 = grid.map(t => [X3(t), 172 - 76*npdf(t,-4,1.5)/pk]);
    const band3 = EX.g.filter(t => t>=EX.lo && t<=EX.hi).map(t => [X3(t), 172 - 76*Math.exp(lpost(t)-lpost(EX.g[EX.dens.indexOf(pk)]))]);
    const bandPath = path([[X3(EX.lo),172], ...band3, [X3(EX.hi),172]]) + ' Z';
    const DEF = new Set([37,118,203,266,341,412,505,577,640,731,838,952]);
    /* linha 2: núcleo da proposta */
    const X2 = t => 189 + (t+6.4)*50;
    const bump = []; for (let t=-6.4; t<=-2.4001; t+=.04) bump.push([X2(t), 352 - 70*Math.exp(-0.5*((t+4.4)/S)**2)]);
    const yb = t => 352 - 70*Math.exp(-0.5*((t+4.4)/S)**2);
    /* linha 3: traço das cadeias e histograma */
    const XT = i => 396 + i/T*524, YT = t => 534 - (t+7.5)/7*104;
    const chainPath = a => path(a.map((v,i)=>[XT(i), YT(v)]));
    const nb = 20, h0 = -5.4, hw = .1, hist = Array(nb).fill(0);
    MH.draws.forEach(v => { const k = Math.floor((v-h0)/hw); if (k>=0 && k<nb) hist[k]++; });
    const hmax = Math.max(...hist), XH = t => 232 + (t-h0)/(nb*hw)*104;
    const dens = EX.g.filter(t => t>=h0 && t<=h0+nb*hw).map(t => [XH(t), 516 - 66*Math.exp(lpost(t)-lpost(EX.g[EX.dens.indexOf(pk)]))*(pk*hw*MH.draws.length/hmax)]);
    const gx = v => 46 + (v-1)/.03*146;
    return `
    ${D.plate({x:14,y:24,w:932,h:182,label:'TEOREMA DE BAYES · PD DE UM GRAU EM LOG-ODDS',s:0,n:0,hot:[0,1,2]})}
    ${P(D,{x:30,y:44,w:250,h:152,s:0,n:0,c:'soft'})}
    ${D.txt(155,64,'Priori π(θ)',{c:'t1',s:0,n:0,hot:[0]})}
    ${D.txt(155,81,'θ = logit p ~ N(−4; 1,5²)',{c:'tm',s:0,n:0})}
    ${D.edge([[46,172],[264,172]],{s:0,n:0,noarrow:true,flow:false,hot:[]})}
    ${[-7,-5,-3].map(t=>D.txt(X1(t),187,neg(t),{c:'tm',s:0,n:0,size:11})).join('')}
    ${D.txt(262,187,'θ',{c:'tx',a:'end',s:0,n:0,size:11})}
    ${D.curve(path(prior1),{s:0,n:0,w:2.4})}
    ${D.curve(`M${X1(-4).toFixed(1)} 172 L${X1(-4).toFixed(1)} 98`,{s:0,n:0,c:'dash',op:.6,w:1.2})}
    ${D.txt(48,104,'p = 1,8%',{c:'tmb',a:'start',s:0,n:0,hot:[0],size:11.5})}

    ${D.op({x:300,y:120,r:12,t:'×',s:2,n:2})}
    ${P(D,{x:320,y:44,w:262,h:152,s:1,n:1,c:'soft'})}
    ${D.txt(451,64,'Verossimilhança f(D | θ)',{c:'t1',s:1,n:1,hot:[1]})}
    ${D.txt(451,81,'N = 1.000 · D = 12 defaults',{c:'tm',s:1,n:1})}
    ${D.grid({x:339,y:93,rows:20,cols:50,cell:3.6,gap:.9,rx:.6,vals:(i,j)=>DEF.has(i*50+j)?1:.03,s:1,n:1,badge:false})}

    ${D.op({x:602,y:120,r:12,t:'∝',s:2,n:2})}
    ${P(D,{x:622,y:44,w:308,h:152,s:2,n:2,c:'soft'})}
    ${D.txt(776,64,'Posteriori π(θ | D)',{c:'t1',s:2,n:2,hot:[2]})}
    ${D.txt(776,81,`média θ = ${nf(EX.m,2)} · PD = ${nf(EX.pd*100,2)}%`,{c:'tm',s:2,n:2})}
    ${D.edge([[640,172],[912,172]],{s:2,n:2,noarrow:true,flow:false,hot:[]})}
    ${[-7,-5,-3].map(t=>D.txt(X3(t),187,neg(t),{c:'tm',s:2,n:2,size:11})).join('')}
    ${D.txt(908,187,'θ',{c:'tx',a:'end',s:2,n:2,size:11})}
    <path d="${bandPath}" fill="var(--bc)" fill-opacity=".22" ${D.dat({s:2,n:2})}/>
    ${D.curve(path(prior3),{s:2,n:2,c:'dash',op:.75,w:1.6})}
    ${D.curve(path(post3),{s:2,n:2,w:2.4})}
    ${D.txt(650,104,'priori (tracejada)',{c:'t2',a:'start',s:2,n:2,size:11})}
    ${D.txt(846,116,'IC 95% da PD',{c:'t2',a:'start',s:2,n:2,size:11.5})}
    ${D.txt(846,132,`${nf(expit(EX.lo)*100,2)}% a ${nf(expit(EX.hi)*100,2)}%`,{c:'tmb',a:'start',s:2,n:2,hot:[2],size:11.5})}

    ${D.plate({x:14,y:228,w:932,h:156,label:'METROPOLIS–HASTINGS · UMA ITERAÇÃO',s:3,n:3,hot:[3,4]})}
    ${D.box({x:30,y:262,w:128,h:46,t:`${th_t} = −4,40`,sub:'estado atual',s:3,n:3,fs:15})}
    ${D.edge([[158,285],[178,285]],{s:3,n:3})}
    ${P(D,{x:178,y:246,w:222,h:128,s:3,n:3,badge:false,c:'soft'})}
    ${D.txt(289,266,`θ′ = ${th_t} + 0,7 · z`,{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.edge([[189,352],[389,352]],{s:3,n:3,noarrow:true,flow:false,hot:[]})}
    ${D.curve(path(bump),{s:3,n:3,w:2.2})}
    ${D.curve(`M289 352 L289 ${yb(-4.4).toFixed(1)}`,{s:3,n:3,c:'dash',op:.5,w:1.1})}
    ${D.curve(`M${X2(-4.13).toFixed(1)} 352 L${X2(-4.13).toFixed(1)} ${yb(-4.13).toFixed(1)}`,{s:3,n:3,c:'dash',w:1.4})}
    <circle cx="${X2(-4.13).toFixed(1)}" cy="352" r="4.4" fill="var(--bc)" ${D.dat({s:3,n:3})}/>
    ${D.txt(X2(-4.13)+8,304,'θ′ = −4,13',{c:'tmb',a:'start',s:3,n:3,hot:[3],size:11.5})}
    ${D.txt(289,367,'−4,40',{c:'tm',s:3,n:3,size:11})}
    ${D.txt(196,304,'q(θ′ | θ)',{c:'t2',a:'start',s:3,n:3,size:11})}

    ${D.edge([[400,312],[420,312]],{s:4,n:4})}
    ${D.box({x:420,y:289,w:180,h:46,t:'α = min{1, r}',sub:`r = π(θ′|D) / π(${th_t}|D)`,s:4,n:4})}
    ${D.box({x:612,y:242,w:104,h:30,t:'u ~ U(0, 1)',fs:13,s:4,n:4,badge:false})}
    ${D.edge([[664,272],[664,290]],{s:4,n:4})}
    ${D.edge([[600,312],[642,312]],{s:4,n:4})}
    ${D.op({x:664,y:312,r:22,t:'u < α',fs:12.5,s:4,n:4})}
    ${D.edge([[686,312],[700,312],[700,272],[716,272]],{s:4,n:4,label:'sim',lx:696,ly:288,la:'end'})}
    ${D.edge([[686,312],[700,312],[700,352],[716,352]],{s:4,n:4,label:'não',lx:696,ly:344,la:'end'})}
    ${D.box({x:716,y:252,w:214,h:40,t:`aceita: ${th_t1} = θ′`,fs:13.5,s:4,n:4,badge:false})}
    ${D.box({x:716,y:332,w:214,h:40,t:`rejeita: ${th_t1} = ${th_t}`,fs:13.5,s:4,n:4,badge:false})}
    ${D.edge([[823,372],[823,424]],{s:5,n:5,label:'entra na cadeia',lx:830,ly:400,la:'start'})}

    ${D.plate({x:14,y:406,w:932,h:146,label:`CADEIAS · 3 × ${T} ITERAÇÕES`,s:5,n:5,hot:[5,6]})}
    ${P(D,{x:30,y:424,w:178,h:118,s:6,n:6,c:'soft'})}
    ${D.txt(119,444,'R̂ de Gelman–Rubin',{c:'t1',s:6,n:6,hot:[6]})}
    ${D.txt(44,466,`W (dentro) = ${nf(MH.W,3)}`,{c:'tm',a:'start',s:6,n:6})}
    ${D.txt(44,484,`B (entre) = ${nf(MH.B,3)}`,{c:'tm',a:'start',s:6,n:6})}
    ${D.txt(44,506,`R̂ = ${nf(MH.rhat,3)}`,{c:'tmb',a:'start',s:6,n:6,hot:[6],size:14})}
    ${D.edge([[46,522],[192,522]],{s:6,n:6,noarrow:true,flow:false,hot:[]})}
    ${D.curve(`M${gx(1.01).toFixed(1)} 514 L${gx(1.01).toFixed(1)} 530`,{s:6,n:6,c:'dash',w:1.3})}
    <circle cx="${gx(MH.rhat).toFixed(1)}" cy="522" r="5" fill="var(--bc)" ${D.dat({s:6,n:6})}/>
    ${D.txt(46,538,'1,00',{c:'tm',a:'start',s:6,n:6,size:10.5})}
    ${D.txt(gx(1.01),538,'1,01',{c:'tm',s:6,n:6,size:10.5})}
    ${D.txt(192,538,'1,03',{c:'tm',a:'end',s:6,n:6,size:10.5})}

    ${P(D,{x:222,y:424,w:124,h:118,s:5,n:5,badge:false,c:'soft'})}
    ${D.txt(284,442,'amostras',{c:'t2',s:5,n:5,size:11.5})}
    ${D.bars({x:232,y:450,w:104,h:66,vals:hist,max:hmax,gap:1,s:5,n:5})}
    ${D.curve(path(dens),{s:5,n:5,col:DL.hue(2),w:1.8})}
    ${D.txt(XH(-5),530,'−5',{c:'tm',s:5,n:5,size:11})}
    ${D.txt(XH(-4),530,'−4',{c:'tm',s:5,n:5,size:11})}

    ${P(D,{x:356,y:424,w:574,h:118,s:5,n:5,badge:false,c:'soft'})}
    <rect x="396" y="${YT(EX.hi).toFixed(1)}" width="524" height="${(YT(EX.lo)-YT(EX.hi)).toFixed(1)}" fill="${DL.hue(2)}" fill-opacity=".2" ${D.dat({s:5,n:5})}/>
    ${[-1,-4,-7].map(t=>D.txt(390,YT(t)+4,neg(t),{c:'tm',a:'end',s:5,n:5,size:11})).join('')}
    ${D.curve(`M${XT(BURN).toFixed(1)} 430 L${XT(BURN).toFixed(1)} 534`,{s:5,n:5,c:'dash',op:.6,w:1.1})}
    ${D.txt(XT(BURN)+5,442,'aquecimento',{c:'t2',a:'start',s:5,n:5,size:11})}
    ${D.txt(918,442,'iteração →',{c:'t2',a:'end',s:5,n:5,size:11})}
    ${MH.ch.map((a,i)=>D.curve(chainPath(a),{s:5,n:5,col:DL.hue([5,1,6][i]),w:1.3})).join('')}
    `;
  },
  steps:[
    {t:'Priori', d:'$\\theta\\sim\\mathcal N(-4;\\,1{,}5^2)$',
      cap:'A PD do grau vira um parâmetro com distribuição: em log-odds, θ = logit p, a priori N(−4; 1,5²) centra a PD em 1,8%. Com 95% de probabilidade ela fica entre 0,1% e 26%, uma crença fraca e honesta.',
      ex:'p=\\operatorname{expit}(-4)=\\tfrac{1}{1+e^{4}}\\approx1{,}8\\%'},
    {t:'Verossimilhança', d:'$D=12$ em $N=1.000$',
      cap:'Os dados entram pela verossimilhança binomial: 12 defaults entre 1.000 tomadores do grau. Sozinha ela apontaria a taxa observada de 1,2%, mas com pouca informação, porque defaults são raros.',
      ex:'\\hat p_{\\text{EMV}}=\\tfrac{12}{1000}=1{,}2\\%\\;\\Rightarrow\\;\\hat\\theta=-4{,}41'},
    {t:'Posteriori', d:'$\\pi(\\theta\\mid D)\\propto f\\,\\pi$',
      cap:`Bayes multiplica priori e verossimilhança; a evidência, uma integral difícil, só normaliza e o MCMC a dispensa. A posteriori centra a PD em ${nf(EX.pd*100,2)}%, com 95% de credibilidade entre ${nf(expit(EX.lo)*100,2)}% e ${nf(expit(EX.hi)*100,2)}%.`,
      ex:'\\log\\pi(\\theta\\mid D)=12\\log p+988\\log(1-p)+\\log\\pi(\\theta)'},
    {t:'Proposta', d:'passeio aleatório, $s=0{,}7$',
      cap:'Metropolis–Hastings monta uma cadeia de Markov cuja distribuição estacionária é a posteriori. A cada iteração sorteia um candidato θ′ perto do estado atual, com passo s = 0,7 (cerca de 2,4 desvios da posteriori).',
      ex:"\\theta'=-4{,}40+0{,}7\\times0{,}39=-4{,}13"},
    {t:'Aceitação', d:'$\\alpha=\\min\\{1,\\,r\\}$',
      cap:'O candidato é aceito com probabilidade α, a razão entre as posterioris: subir na densidade é sempre aceito; descer, só às vezes. Como a proposta é simétrica, q se cancela, e a constante da posteriori também.',
      ex:'\\alpha=\\min\\{1;\\,e^{-0{,}49}\\}=0{,}61;\\;u=0{,}35<\\alpha\\Rightarrow\\text{aceita}'},
    {t:'Cadeias', d:`3 cadeias × ${T} iterações`,
      cap:'Repetido centenas de vezes, o passo vira uma trajetória: três cadeias que partem de −1, −7 e −4,2 esquecem a origem e passam a vagar na mesma faixa. Descartado o aquecimento, as amostras desenham a posteriori.',
      ex:`\\text{aceitação}=${nf(MH.acc*100,0)}\\%;\\;\\overline{\\text{PD}}_{\\text{MCMC}}=${nf(MH.pd*100,2).replace(',','{,}')}\\%`},
    {t:'Convergência', d:'$\\hat R<1{,}01$',
      cap:'O R̂ de Gelman–Rubin compara a variância entre as cadeias com a variância dentro delas: se todas exploram a mesma região, R̂ tende a 1. Abaixo de 1,01, a posteriori está pronta para virar PD com margem.',
      ex:`\\hat R=\\sqrt{\\tfrac{(n-1)W/n+B/n}{W}}=${nf(MH.rhat,3).replace(',','{,}')}`}
  ],
  fm:[
    {n:0, tex:'\\theta=\\operatorname{logit}p\\sim\\mathcal N(-4;\\,1{,}5^2)', lbl:'priori no log-odds da PD'},
    {n:1, tex:'f(D\\mid\\theta)\\propto p^{12}\\,(1-p)^{988}', lbl:'verossimilhança binomial: 12 defaults em 1.000'},
    {n:2, tex:'\\pi(\\theta\\mid D)=\\frac{f(D\\mid\\theta)\\,\\pi(\\theta)}{\\int f\\,\\pi\\,d\\vartheta}\\propto f(D\\mid\\theta)\\,\\pi(\\theta)', lbl:'posteriori: o denominador (evidência) não é necessário'},
    {n:3, tex:"\\theta'=\\theta^{(t)}+s\\,z,\\qquad z\\sim\\mathcal N(0,1)", lbl:'proposta simétrica em passeio aleatório, s = 0,7'},
    {n:4, tex:"\\alpha=\\min\\Big\\{1,\\ \\frac{\\pi(\\theta'\\mid D)}{\\pi(\\theta^{(t)}\\mid D)}\\Big\\}", lbl:'probabilidade de aceitação de Metropolis'},
    {n:5, tex:"\\theta^{(t+1)}=\\begin{cases}\\theta' & u<\\alpha\\\\ \\theta^{(t)} & u\\ge\\alpha\\end{cases}", lbl:'a cadeia: aceita o candidato ou repete o estado'},
    {n:6, tex:'\\hat R=\\sqrt{\\Big(\\tfrac{n-1}{n}W+\\tfrac1nB\\Big)\\Big/W}', lbl:'Gelman–Rubin: variância entre (B) e dentro (W) das cadeias'}
  ],
  charts:[
    {name:'Três cadeias', prov:'sim',
      note:`Metropolis com passeio aleatório (s = 0,7) rodando no navegador, semente fixa: 12 defaults em 1.000 e priori N(−4; 1,5²). As cadeias entram na faixa de 95% da posteriori exata (sombreada); aceitação ${nf(MH.acc*100,0)}%, R̂ = ${nf(MH.rhat,3)}.`,
      fn: api => DL.C.lines({xmin:0, xmax:T, ymin:-7.5, ymax:-0.5, xl:'iteração', yl:'θ = logit(PD)', xt:[0,100,200,300,400,500,600], yt:[-7,-6,-5,-4,-3,-2,-1],
        yf:v=>neg(v), tf:v=>nf(v,3), dur:2800,
        series:MH.ch.map((a,i)=>({name:`cadeia ${i+1} (início ${neg(nf(STARTS[i],1))})`, pts:a.map((v,t)=>[t,v]), col:DL.SER[i], w:1.4})),
        bands:[{lo:[[0,EX.lo],[T,EX.lo]], hi:[[0,EX.hi],[T,EX.hi]], col:DL.SER[3]}],
        marks:[{x:BURN, label:'fim do aquecimento'}]})(api)},
    {name:'Priori → posteriori', prov:'calc',
      note:'Densidades na escala da PD (por ponto percentual), por integração numérica exata: a priori N(−4; 1,5²) no log-odds é larga; a verossimilhança de 12 em 1.000 é estreita; a posteriori fica quase sobre ela, levemente puxada para a média da priori.',
      fn: api => {
        const ps = []; for (let x=0.05; x<=4.0001; x+=0.025) ps.push(x);
        const lg = p => Math.log(p/(1-p));
        const pr = ps.map(x => { const p = x/100; return npdf(lg(p),-4,1.5)/(p*(1-p))/100; });
        const lk = ps.map(x => { const p = x/100; return Math.exp(12*Math.log(p)+988*Math.log(1-p)); });
        const po = ps.map((x,i) => lk[i]*pr[i]);
        const norm = a => { const s = a.reduce((u,v)=>u+v,0)*0.025; return a.map(v=>v/s); };
        const LK = norm(lk), PO = norm(po);
        return DL.C.lines({xmin:0, xmax:4, ymin:0, ymax:Math.ceil(Math.max(...PO)*12)/10, xl:'PD (%)', yl:'densidade por p.p.', xt:[0,1,2,3,4], xf:v=>nf(v,0)+'%', yf:v=>nf(v,1), tf:v=>nf(v,3), endLabels:false,
          series:[{name:'priori', pts:ps.map((x,i)=>[x,pr[i]]), col:DL.SER[1], dash:[5,4]},{name:'verossimilhança (normalizada)', pts:ps.map((x,i)=>[x,LK[i]]), col:DL.SER[5]},{name:'posteriori', pts:ps.map((x,i)=>[x,PO[i]]), col:DL.SER[0], w:2.6}]})(api);
      }}
  ],
  cards:{
    oque:'Inferência em que o parâmetro (a PD de um grau) tem distribuição: a priori é atualizada pelos dados via verossimilhança. Quando a posteriori não tem forma fechada, o <b>MCMC</b> a amostra por uma cadeia de Markov.',
    intuicao:'Um andarilho propõe passos ao acaso e aceita mais os que sobem na densidade: o tempo que passa em cada região fica proporcional à posteriori.',
    quando:'Carteiras de baixo default, segmentos com pouco histórico, prioris de especialistas, modelos hierárquicos e sempre que a incerteza do parâmetro precisa chegar ao capital ou à provisão.',
    limite:'Resultados dependem da priori (documente e faça sensibilidade); cadeias mal misturadas enganam; em dimensão alta o passeio aleatório é lento e HMC/NUTS é o padrão.',
    custo:'Cada iteração avalia a log-posteriori uma vez (O(n) na verossimilhança). Exige milhares de iterações, várias cadeias e diagnósticos (R̂, tamanho efetivo de amostra).'
  },
  refs:[
    {k:'paper', t:'Metropolis, N.; Rosenbluth, A. W.; Rosenbluth, M. N.; Teller, A. H.; Teller, E. (1953). Equation of State Calculations by Fast Computing Machines. Journal of Chemical Physics, 21(6), 1087–1092.', u:'https://doi.org/10.1063/1.1699114'},
    {k:'paper', t:'Hastings, W. K. (1970). Monte Carlo Sampling Methods Using Markov Chains and Their Applications. Biometrika, 57(1), 97–109.', u:'https://doi.org/10.1093/biomet/57.1.97'},
    {k:'paper', t:'Gelman, A.; Rubin, D. B. (1992). Inference from Iterative Simulation Using Multiple Sequences. Statistical Science, 7(4), 457–472.', u:'https://doi.org/10.1214/ss/1177011136'},
    {k:'paper', t:'Vehtari, A.; Gelman, A.; Simpson, D.; Carpenter, B.; Bürkner, P.-C. (2021). Rank-Normalization, Folding, and Localization: An Improved R̂ for Assessing Convergence of MCMC. Bayesian Analysis, 16(2), 667–718.', u:'https://doi.org/10.1214/20-BA1221'},
    {k:'read', t:'Pluto, K.; Tasche, D. (2005). Estimating Probabilities of Default for Low Default Portfolios. arXiv.', u:'https://arxiv.org/abs/cond-mat/0411699'}
  ],
  books:[['murphy2','Cap. 12 — Markov chain Monte Carlo']]
});
})();
