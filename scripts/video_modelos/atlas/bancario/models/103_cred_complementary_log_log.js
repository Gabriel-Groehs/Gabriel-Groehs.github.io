/* Complementary log-log (hazard discreto) — Prentice & Gloeckler (1978). Exemplo ILUSTRATIVO de hazard mensal de default em 36 meses:
   perigo basal h0(t) = 0,0045·(t/9)·exp(1 − t/9) (pico de 0,45% no mês 9), x = 1 para score de bureau baixo com razão de risco 1,80 (β = ln 1,8 = 0,588);
   h(t|x) = 1 − exp(−exp(αt + xβ)), αt = ln[−ln(1 − h0(t))]. PD acumulada x=0: 4,35% (12 m), 9,56% (36 m); x=1: 7,70% e 16,55%.
   Contrato A (x=1, default no mês 7): ln L = −4,879; B (x=0, 12 meses vivo): −0,0445. ECL com EAD R$ 100 mil, LGD 45%, desconto 12% a.a.: 3.236 (12 m) e 6.500 (36 m).
   Tudo conferido em Python. */
(function(){
const T = 36, HR = 1.8, BETA = Math.log(HR), EAD = 100000, LGD = .45, R = .12;
const h0f = t => .0045*(t/9)*Math.exp(1-t/9);
const ALPHA = Array.from({length:T}, (_,i) => Math.log(-Math.log(1-h0f(i+1))));
const cl = e => 1 - Math.exp(-Math.exp(e)), sg = e => 1/(1+Math.exp(-e));
const H0 = ALPHA.map(a => cl(a)), H1 = ALPHA.map(a => cl(a+BETA));
const cum = (H, m) => 1 - H.slice(0,m).reduce((s,h) => s*(1-h), 1);
const surv = (H, t) => 1 - cum(H, t);
const odds = p => p/(1-p);
const P0 = [12,24,36].map(m => cum(H0,m)), P1 = [12,24,36].map(m => cum(H1,m));
const LA = surv(H1,6)*H1[6], LB = surv(H0,12), LNA = Math.log(LA), LNB = Math.log(LB);
const ecl = (H, m) => { let s = 0, S = 1; for (let t=1;t<=m;t++){ s += S*H[t-1]*LGD*EAD/Math.pow(1+R, t/12); S *= 1-H[t-1]; } return s; };
const E12 = ecl(H1,12), E36 = ecl(H1,36);
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pc = (v, d=1) => f(100*v, d) + '%';
const fi = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const path = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');

DL.model({
  id:'complementary_log_log', name:'Complementary Log-Log', full:'Hazard mensal de default e curva de PD de vida', year:1978,
  authors:'Ross L. Prentice · Lynn A. Gloeckler', venue:'Biometrics 34(1)',
  fam:'cred', tipo:'sup', apps:['tab'],
  summary:'Com link cloglog, cada contrato vira linhas pessoa-mês e a razão de risco de 1,80 do score baixo leva a PD de 12 meses de 4,35% a 7,70% e a PD de vida (36 meses) a 16,55%.',
  diaTitle:'dados pessoa-mês, ligação cloglog assimétrica, perigo basal, razão de risco, verossimilhança e ECL de vida',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    const sb = D.sb;
    const E_ = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`,{s:n,n,col:col||'#7d8b9b',w:1.3});
    const vbar = (x, y, w, h, o) => `<rect class="gr" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w}" height="${Math.max(1,h).toFixed(1)}" rx="2" fill="var(--bc)" fill-opacity="${o.op||.85}" ${D.dat(o)}/>`;
    const sq = (m, y, st, hot) => st === 'ghost' ? `<rect x="${40+(m-1)*22}" y="${y}" width="18" height="18" rx="3" fill="none" stroke="#9aa7b5" stroke-dasharray="2 2" ${D.dat({s:0,n:0,hot:[]})}/>`
      : `<rect class="gr" x="${40+(m-1)*22}" y="${y}" width="18" height="18" rx="3" fill="var(--bc)" fill-opacity="${st==='bad'?.95:.3}" ${D.dat({s:0,n:0,hot:hot||[]})}/>`;
    /* P2: ligações */
    const EX = e => 356 + (e+5)*34, EY = p => 240 - 150*p, es = Array.from({length:141}, (_,i) => -5 + i*.05);
    /* P3: hazards */
    const HX = t => 676 + (t-1)/35*230, HY = h => 240 - h/.009*130;
    /* P4: sobrevivência */
    const SX = t => 40 + t/36*240, SY = s => 70 + (1-s)/.2*130, ts = Array.from({length:37}, (_,t) => t);
    /* P5: barras de hazard x=1, meses 1 a 7 */
    const BX = i => 358 + i*34;
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'DADOS PESSOA-MÊS',s:0,n:0,hot:[0]})}
    ${Array.from({length:12}, (_,i) => D.txt(49+i*22,62,String(i+1),{c:'tm',s:0,n:0,size:9.5})).join('')}
    ${Array.from({length:12}, (_,i) => sq(i+1, 70, i<6 ? 'ok' : i===6 ? 'bad' : 'ghost', [0])).join('')}
    ${Array.from({length:12}, (_,i) => sq(i+1, 122, 'ok', [0])).join('')}
    ${D.txt(165,106,'A · x = 1 (score baixo): y = 0,0,0,0,0,0,1',{c:'tmb',s:0,n:0,hot:[0],size:10.5})}
    ${D.txt(165,158,'B · x = 0 (score alto): y = 0 em 12 meses',{c:'tmb',s:0,n:0,hot:[0],size:10.5})}
    ${D.txt(165,186,'linhas pessoa-mês: A gera 7 e B gera 12',{c:'t2',s:0,n:0,size:10.5})}
    ${D.txt(165,204,'o default encerra a observação de A',{c:'t2',s:0,n:0,size:10.5})}
    ${D.txt(165,228,'h(t|x) = P(default no mês t | vivo até t)',{c:'tmb',s:0,n:0,hot:[0],size:11})}
    ${D.txt(165,248,'cloglog(h) = '+sb('α','t')+' + xβ',{c:'tmb',s:0,n:0,hot:[0],size:11.5})}
    ${D.txt(165,268,'um intercepto por mês: perigo basal',{c:'tm',s:0,n:0,size:10})}

    ${E_([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'LIGAÇÃO CLOGLOG × LOGIT',s:1,n:1,hot:[1]})}
    ${hline(356,596,240,1)}${D.curve('M356 90 L356 240',{s:1,n:1,col:'#7d8b9b',w:1.2})}
    ${D.curve(`M356 ${EY(.5)} L596 ${EY(.5)}`,{s:1,n:1,c:'dash',col:'#b9c3ce',w:1})}
    ${D.curve(path(es.map(e => [EX(e), EY(sg(e))])),{s:1,n:1,w:2.2,col:'#8d99a7'})}
    ${D.curve(path(es.map(e => [EX(e), EY(cl(e))])),{s:1,n:1,w:2.8})}
    ${[-4,-2,0,2].map(e => D.txt(EX(e),254,(e<0?'−':'')+Math.abs(e),{c:'tm',s:1,n:1,size:10})).join('')}
    ${[0,.5,1].map(p => D.txt(350,EY(p)+4,f(p,1),{c:'tm',a:'end',s:1,n:1,size:10})).join('')}
    <circle cx="${EX(0)}" cy="${EY(cl(0)).toFixed(1)}" r="4.5" fill="var(--bc)" ${D.dat({s:1,n:1})}/>
    <circle cx="${EX(0)}" cy="${EY(.5)}" r="3.5" fill="#8d99a7" ${D.dat({s:1,n:1,hot:[]})}/>
    ${D.txt(EX(0)+8,EY(cl(0))+14,pc(cl(0))+' cloglog',{c:'tmb',a:'start',s:1,n:1,hot:[1],size:10.5})}
    ${D.txt(EX(0)+8,EY(.5)+16,'50,0% logit',{c:'t2',a:'start',s:1,n:1,size:10.5})}
    ${D.txt(372,78,'p = 1 − exp(−'+sb('e',null,'η')+')',{c:'tmb',a:'start',s:1,n:1,hot:[1],size:12})}
    ${D.txt(372,96,'η = −4: '+pc(cl(-4),2)+' contra '+pc(sg(-4),2),{c:'t2',a:'start',s:1,n:1,size:10})}
    ${D.txt(480,272,'η = α + xβ · assimétrica: sobe mais rápido',{c:'tm',s:1,n:1,size:10})}

    ${E_([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'PERIGO BASAL · α(t)',s:2,n:2,hot:[2]})}
    ${hline(676,906,240,2)}${D.curve('M676 96 L676 240',{s:2,n:2,col:'#7d8b9b',w:1.2})}
    ${[0,.004,.008].map(h => D.txt(670,HY(h)+4,pc(h,1),{c:'tm',a:'end',s:2,n:2,size:9.5})).join('')}
    ${[1,12,24,36].map(t => D.txt(HX(t),254,String(t),{c:'tm',s:2,n:2,size:10})).join('')}
    ${D.curve(path(H0.map((h,i) => [HX(i+1), HY(h)])),{s:2,n:2,w:2.4,col:'#8d99a7'})}
    ${D.curve(path(H1.map((h,i) => [HX(i+1), HY(h)])),{s:2,n:2,w:2.8})}
    <circle cx="${HX(7).toFixed(1)}" cy="${HY(H1[6]).toFixed(1)}" r="4.5" fill="var(--bc)" ${D.dat({s:2,n:2})}/>
    ${D.txt(HX(7)+10,HY(H1[6])-10,'x=1: '+pc(H1[6],3),{c:'tmb',a:'start',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(HX(24),HY(H0[23])+18,'x=0 · h₀(t)',{c:'t2',s:2,n:2,size:10.5})}
    ${D.txt(795,56,'h(t|x) = 1 − exp(−'+sb('e',null,'αt+xβ')+')',{c:'tmb',s:2,n:2,hot:[2],size:11.5})}
    ${D.txt(795,74,'α₁ = '+f(ALPHA[0],2)+' · α₇ = '+f(ALPHA[6],2)+' · α₁₂ = '+f(ALPHA[11],2),{c:'t2',s:2,n:2,size:10})}
    ${D.txt(795,272,'mês de vida (t) · pico em t = 9',{c:'tm',s:2,n:2,size:10})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'SOBREVIVÊNCIA · S(t|x) × MESES',s:3,n:3,hot:[3]})}
    ${(()=>{ const Y = s => 330 + (1-s)/.2*68; const X = t => 52 + t/36*228; return hline(52,280,398,3)
      + D.curve(path(ts.map(t => [X(t), Y(t===0?1:surv(H0,t))])),{s:3,n:3,w:2.4,col:'#8d99a7'})
      + D.curve(path(ts.map(t => [X(t), Y(t===0?1:surv(H1,t))])),{s:3,n:3,w:2.8})
      + [0,12,24,36].map(t => D.txt(X(t),412,String(t),{c:'tm',s:3,n:3,size:10})).join('')
      + [1,.9,.8].map(v => D.txt(46,Y(v)+4,String(Math.round(v*100))+'%',{c:'tm',a:'end',s:3,n:3,size:9.5})).join('')
      + D.txt(X(36)-4,Y(surv(H0,36))-8,'x=0 · '+pc(surv(H0,36)),{c:'t2',a:'end',s:3,n:3,size:10.5})
      + D.txt(X(36)-4,Y(surv(H1,36))-8,'x=1 · '+pc(surv(H1,36)),{c:'tmb',a:'end',s:3,n:3,hot:[3],size:10.5}); })()}
    ${D.txt(165,432,'S(t|x) = S₀(t)'+sb('',null,'HR')+' · HR = e'+'^β = '+f(HR,2),{c:'tmb',s:3,n:3,hot:[3],size:11})}
    ${D.txt(165,452,'β = ln 1,80 = '+f(BETA,3)+' · vale para qualquer intervalo',{c:'t2',s:3,n:3,hot:[3],size:10.5})}
    ${D.txt(165,476,'PD 12 m: '+pc(P0[0],2)+' → '+pc(P1[0],2),{c:'tmb',s:3,n:3,size:11})}
    ${D.txt(165,498,'razão das PDs '+f(P1[0]/P0[0],2)+' (não é 1,80)',{c:'t2',s:3,n:3,hot:[3],size:10.5})}
    ${D.txt(165,518,'razão de chances (OR) em 36 m: '+f(odds(P1[2])/odds(P0[2]),2),{c:'t2',s:3,n:3,size:10.5})}
    ${D.txt(165,538,'só o hazard tem razão constante',{c:'tm',s:3,n:3,size:10})}

    ${E_([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'VEROSSIMILHANÇA · h, 1 − h',s:4,n:4,hot:[4]})}
    ${hline(352,600,410,4)}
    ${H1.slice(0,7).map((h,i) => vbar(BX(i)+4,410-h/.009*70,26,h/.009*70,{s:4,n:4,hot:[4],op:i===6?.95:.4}) + D.txt(BX(i)+17,404-h/.009*70,pc(h,2),{c:'tm',s:4,n:4,size:9}) + D.txt(BX(i)+17,424,String(i+1),{c:'tm',s:4,n:4,size:10})).join('')}
    ${D.txt(480,324,'contrato A · hazard h(t|x=1) até o default',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,444,'A: (1−h₁)(1−h₂)…(1−h₆) · h₇',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,462,'L(A) = '+f(surv(H1,6),4)+' × '+f(H1[6],5)+' = '+f(LA,5),{c:'tmb',s:4,n:4,hot:[4],size:11})}
    ${D.txt(480,480,'ln L(A) = '+f(LNA,3),{c:'tmb',s:4,n:4,hot:[4],size:11})}
    ${D.txt(480,500,'B (x=0): vive 12 meses → L = Π(1−h) = '+f(LB,4),{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,518,'ln L(B) = '+f(LNB,4),{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,538,'ln L = '+f(LNA+LNB,3)+' → máximo em α e β',{c:'tmb',s:4,n:4,hot:[4],size:11})}

    ${E_([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'PD DE VIDA E ECL · IFRS 9',s:5,n:5,hot:[5]})}
    ${hline(672,918,400,5)}
    ${[0,1,2].map(i => vbar(682+i*80,400-P0[i]/.18*62,32,P0[i]/.18*62,{s:5,n:5,hot:[],op:.4}) + vbar(716+i*80,400-P1[i]/.18*62,32,P1[i]/.18*62,{s:5,n:5,hot:[5]})
      + D.txt(698+i*80,394-P0[i]/.18*62,pc(P0[i],1),{c:'tm',s:5,n:5,size:9.5}) + D.txt(732+i*80,394-P1[i]/.18*62,pc(P1[i],1),{c:'tmb',s:5,n:5,size:10}) + D.txt(715+i*80,414,[12,24,36][i]+' m',{c:'tm',s:5,n:5,size:10})).join('')}
    ${D.txt(795,322,'PD acumulada: x=0 claro · x=1 escuro',{c:'t2',s:5,n:5,size:10.5})}
    ${D.box({x:672,y:428,w:246,h:36,t:'ECL 12 m (estágio 1) = R$ '+fi(E12),sub:'PD 12 m '+pc(P1[0],2)+' × LGD 45% × EAD, descontado',s:5,n:5,badge:false,fs:12.5,fs2:10})}
    ${D.box({x:672,y:472,w:246,h:36,t:'ECL de vida 36 m = R$ '+fi(E36),sub:f(E36/E12,1)+' × o de 12 meses',s:5,n:5,badge:false,fs:12.5,fs2:10,c:'gold'})}
    ${D.txt(795,528,'EAD R$ 100 mil · LGD 45% · desconto 12% a.a.',{c:'tm',s:5,n:5,size:10})}
    ${D.txt(795,543,'ECL = Σ S(t−1)·h(t)·LGD·EAD·DF(t)',{c:'t2',s:5,n:5,hot:[5],size:10})}
    `;
  },
  onStep:(k,svg) => { svg.querySelectorAll('.ed .pt:not([cx])').forEach(c => { const p = c.parentNode.querySelector('path.ln'); if (!p) return; const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); }); },
  steps:[
    {t:'Dados pessoa-mês', d:'$h(t\\mid x)$ por contrato-mês', cap:'Cada contrato vira uma linha por mês de vida: o A (score baixo) gera 7 linhas e termina em default no mês 7; o B, 12 linhas sem default. O hazard é a PD do mês, dado que o contrato sobreviveu até ali.',
      ex:'A:\\ y=0,0,0,0,0,0,1;\\quad B:\\ 12\\times0'},
    {t:'Ligação cloglog', d:'$p=1-e^{-e^{\\eta}}$', cap:`O link cloglog escreve p = 1 − exp(−eᵑ) e é assimétrico. Para η pequeno coincide com o logit (η = −4: ${pc(cl(-4),2)} contra ${pc(sg(-4),2)}), mas em η = 0 dá ${pc(cl(0))} contra 50,0%.`,
      ex:'1-e^{-e^{0}}='+tx(cl(0),3)},
    {t:'Perigo basal', d:'$\\alpha_t=\\ln[-\\ln(1-h_{0t})]$', cap:`Cada mês tem seu próprio intercepto αₜ, o perigo basal: sobe de ${pc(H0[0],2)} no mês 1 a ${pc(H0[8],2)} no mês 9 e depois cai. Para x = 1, o hazard do mês 7 é ${pc(H1[6],3)}.`,
      ex:'1-e^{-e^{'+tx(ALPHA[6],3)+'+'+tx(BETA,3)+'}}='+tx(100*H1[6],3)+'\\%'},
    {t:'Razão de risco', d:'$S(t\\mid x)=S_0(t)^{e^{x\\beta}}$', cap:`No cloglog, e^β é a razão de risco e vale para qualquer largura de intervalo: S(t|x) = S₀(t) elevada a 1,80. A PD de 12 meses vai de ${pc(P0[0],2)} a ${pc(P1[0],2)}; a razão das PDs, ${f(P1[0]/P0[0],2)}, não é 1,80.`,
      ex:'1-(1-'+tx(P0[0],4)+')^{1{,}8}='+tx(100*P1[0],2)+'\\%'},
    {t:'Verossimilhança', d:'$\\ell=\\sum y\\ln h+(1-y)\\ln(1-h)$', cap:`A verossimilhança multiplica (1 − h) pelos meses vividos e h no mês do default. O contrato A contribui com ln L = ${f(LNA,3)} e o B, com ${f(LNB,4)}; maximizar a soma estima α e β.`,
      ex:'\\ln(0{,}9683\\cdot0{,}00785)='+tx(LNA,3)},
    {t:'PD de vida e ECL', d:'$ECL=\\sum S_{t-1}h_t\\,LGD\\,EAD\\,DF_t$', cap:`Somando os hazards, a PD de vida de x = 1 é ${pc(P1[0],2)} em 12 meses e ${pc(P1[2],2)} em 36. Com EAD de R$ 100 mil e LGD de 45%, o ECL vai de R$ ${fi(E12)} (estágio 1) a R$ ${fi(E36)} (vida): ${f(E36/E12,1)} vezes.`,
      ex:'ECL_{12m}='+fi(E12)+',\\ ECL_{36m}='+fi(E36), ms:5400}
  ],
  fm:[
    {n:0, tex:'y_{it}\\sim\\text{Bernoulli}\\big(h(t\\mid x_i)\\big),\\quad h=P(T=t\\mid T\\ge t,x)', lbl:'hazard discreto: uma observação por contrato-mês'},
    {n:1, tex:'\\log\\!\\big[-\\log(1-p)\\big]=\\eta\\iff p=1-e^{-e^{\\eta}}', lbl:'ligação complementary log-log (assimétrica)'},
    {n:2, tex:'h(t\\mid x)=1-\\exp\\!\\big(-e^{\\alpha_t+x^{\\top}\\beta}\\big)', lbl:'perigo basal αₜ por mês e efeito das covariáveis'},
    {n:3, tex:'S(t\\mid x)=S_0(t)^{\\exp(x^{\\top}\\beta)}', lbl:'riscos proporcionais em tempo agrupado: e^β = razão de risco'},
    {n:4, tex:'\\ell=\\sum_{i,t}y_{it}\\ln h_{it}+(1-y_{it})\\ln(1-h_{it})', lbl:'log-verossimilhança Bernoulli (GLM com link cloglog)'},
    {n:5, tex:'PD_{vida}=1-\\prod_t(1-h_t),\\quad ECL=\\sum_tS_{t-1}h_t\\,LGD\\,EAD\\,DF_t', lbl:'PD de vida e provisão do IFRS 9'}
  ],
  charts:[
    {name:'PD acumulada de vida', prov:'calc', note:'PD acumulada ao longo de 36 meses para x = 0 e x = 1, calculada dos hazards do exemplo. Embora o hazard mensal caia depois do mês 9, a PD acumulada segue crescendo, de 4,35% em 12 meses a 9,56% e 16,55% em 36.',
      fn: api => { const ms = Array.from({length:T}, (_,i) => i+1);
        return DL.C.lines({xmin:1, xmax:36, ymin:0, ymax:18, xl:'meses desde a originação', yl:'PD acumulada (%)', xt:[1,6,12,18,24,30,36], yt:[0,3,6,9,12,15,18], xf:v => String(v), yf:v => String(v), tf:v => api.nf(v,2)+'%',
          series:[{name:'x=1 (score baixo)', pts:ms.map(m => [m, 100*cum(H1,m)]), col:DL.SER[0], w:2.6},{name:'x=0 (score alto)', pts:ms.map(m => [m, 100*cum(H0,m)]), col:DL.SER[2], w:2.4}], dur:2400})(api); }},
    {name:'Razão de risco × razão de PD', prov:'calc', note:'Razão de risco constante (1,80) contra a razão das PDs acumuladas e a razão de chances (OR) ao longo do horizonte. Só o hazard mantém razão fixa; a PD acumulada e o OR se afastam de 1,80.',
      fn: api => { const ms = Array.from({length:T}, (_,i) => i+1);
        return DL.C.lines({xmin:1, xmax:36, ymin:1.6, ymax:2.0, xl:'meses desde a originação', yl:'razão x=1 ÷ x=0', xt:[1,6,12,18,24,30,36], yt:[1.6,1.7,1.8,1.9,2.0], xf:v => String(v), yf:v => api.nf(v,1), tf:v => api.nf(v,3),
          series:[{name:'razão de risco (hazard)', pts:ms.map(m => [m, HR]), col:DL.SER[0], w:2.6},{name:'razão das PDs acumuladas', pts:ms.map(m => [m, cum(H1,m)/cum(H0,m)]), col:DL.SER[2], w:2.4},{name:'razão de chances (OR)', pts:ms.map(m => [m, odds(cum(H1,m))/odds(cum(H0,m))]), col:DL.SER[4], w:2.4, dash:[5,4]}], dur:2400})(api); }}
  ],
  cards:{
    oque:'GLM binário com ligação log(−log(1 − p)), ajustado a dados pessoa-mês: dá um hazard discreto de default com perigo basal por mês e razão de risco para as covariáveis.',
    intuicao:'É o modelo de Cox visto em tempo agrupado: e^β multiplica o risco instantâneo e vale para qualquer largura do intervalo, mensal ou trimestral.',
    quando:'Curvas de PD de vida para o ECL do IFRS 9, hazard mensal de default, vintage e comportamento com dados censurados e horizontes de vários anos.',
    limite:'Supõe riscos proporcionais; variáveis que mudam o formato do hazard pedem interação com o tempo. Em eventos raros o resultado é quase igual ao do logit.',
    custo:'Uma linha por contrato-mês: 100 mil contratos por 36 meses são 3,6 milhões de linhas; o ajuste é um GLM comum, O(n·p²) por iteração.'
  },
  refs:[
    {k:'paper', t:'Prentice, R. L.; Gloeckler, L. A. (1978). Regression analysis of grouped survival data with application to breast cancer data. Biometrics, 34(1), 57–67.', u:'https://doi.org/10.2307/2529588'},
    {k:'paper', t:'Cox, D. R. (1972). Regression models and life-tables. Journal of the Royal Statistical Society: Series B, 34(2), 187–202.', u:'https://doi.org/10.1111/j.2517-6161.1972.tb00899.x'},
    {k:'paper', t:'Allison, P. D. (1982). Discrete-time methods for the analysis of event histories. Sociological Methodology, 13, 61–98.', u:'https://doi.org/10.2307/270718'},
    {k:'read', t:'IASB (2014). IFRS 9 Financial Instruments. International Accounting Standards Board.'}
  ],
  books:[]
});
})();
