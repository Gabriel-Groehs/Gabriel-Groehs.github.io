/* O-score de Ohlson (JAR 1980) — logit de falência com nove variáveis contábeis; P = 1/(1+e^−O).
   Exemplo: Tomadora S.A. pede R$ 300 mi ao Banco; balanço e DRE (R$ mi) são ILUSTRATIVOS. Os coeficientes são os do Modelo 1 de Ohlson
   (1980), como citados na literatura (o autor do atlas deve conferi-los na Tabela 4 do artigo). A escala de SIZE (índice de preços de 600,
   base 100 em 1968) e as faixas de rating do Banco são suposições ilustrativas; P não é uma PD calibrada para a carteira do Banco. */
(function(){
/* ---------- Tomadora S.A. (R$ milhões) ---------- */
const A = 850, TL = 470, CA = 300, CL = 210, NI = 22, NIP = 24, FFO = 38, IDX = 600;
const COEF = {c:-1.32, SIZE:-0.407, TLTA:6.03, WCTA:-1.43, CLCA:0.0757, OENEG:-1.72, NITA:-2.37, FUTL:-1.83, INTWO:0.285, CHIN:-0.521};
const KEYS = ['SIZE','TLTA','WCTA','CLCA','OENEG','NITA','FUTL','INTWO','CHIN'];
function calc(a, tl) {
  const x = {SIZE: Math.log(a * 1000 / (IDX / 100)), TLTA: tl / a, WCTA: (CA - CL) / a, CLCA: CL / CA, OENEG: tl > a ? 1 : 0,
            NITA: NI / a, FUTL: FFO / tl, INTWO: (NI < 0 && NIP < 0) ? 1 : 0, CHIN: (NI - NIP) / (Math.abs(NI) + Math.abs(NIP))};
  const terms = KEYS.map(k => COEF[k] * x[k]), sum = terms.reduce((s, v) => s + v, 0), o = COEF.c + sum;
  return {x, terms, sum, o, p: 1 / (1 + Math.exp(-o))};
}
const R = calc(A, TL), O = R.o, PD = R.p;
/* faixas do Banco (ilustrativas) */
const BANDS = [{nm:'A', hi:.01, t:'P < 1%', ac:'aprovação padrão'}, {nm:'B', hi:.03, t:'1% ≤ P < 3%', ac:'padrão, revisão anual'}, {nm:'C', hi:.08, t:'3% ≤ P < 8%', ac:'covenants e spread maior'},
               {nm:'D', hi:.20, t:'8% ≤ P < 20%', ac:'garantia e limite menor'}, {nm:'E', hi:2, t:'P ≥ 20%', ac:'recusa ou reestruturação'}];
const bandOf = p => BANDS.findIndex(b => p < b.hi);
const band = bandOf(PD);
const EAD = 300, LGD = .45, EL = PD * LGD * EAD;
/* sensibilidade ao passivo/ativo */
const SC = [.45, TL / A, .65, .75].map((t, i) => { const r = calc(A, t * A); return {t, o:r.o, p:r.p, b:bandOf(r.p), el:r.p * LGD * EAD, base:i === 1}; });
let lo = .3, hi = 1; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (calc(A, m * A).p < .08) lo = m; else hi = m; }
const T8 = lo;
const CURVE = []; for (let o = -7; o <= 3.001; o += .25) CURVE.push([o, 1 / (1 + Math.exp(-o))]);
const TSW = []; for (let t = .30; t <= .90001; t += .02) TSW.push([t, calc(A, t * A).p]);

/* formatação pt-BR */
const mn = '−';
const nf = (v, d = 1) => { const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (v < 0 && +a !== 0 ? mn : '') + p[0] + (p[1] ? ',' + p[1] : ''); };
const pp = (v, d = 2) => nf(v * 100, d) + '%';
const sg = (v, d = 2) => (v >= 0 ? '+' : mn) + nf(Math.abs(v), d);
const tx = (v, d = 1) => nf(v, d).replace(',', '{,}').replace(/\./g, '\\,').replace('−', '-');
const tp = (v, d = 2) => tx(v * 100, d) + '\\%';
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const CF = ['−0,407','6,03','−1,43','0,0757','−1,72','−2,37','−1,83','0,285','−0,521'];
const DEF = ['ln(ativo/índice)','passivo / ativo','giro / ativo','PC / AC','PL negativo?','LL / ativo','FFO / passivo','perda 2 anos?','Δ lucro norm.'];
const VAL = KEYS.map(k => k === 'SIZE' ? nf(R.x[k], 2) : (k === 'OENEG' || k === 'INTWO') ? '0' : nf(R.x[k], 3));

DL.model({
  id:'ohlson_o', name:'O-score de Ohlson', full:'Logit de falência com nove variáveis contábeis', year:1980,
  authors:'James A. Ohlson', venue:'Journal of Accounting Research',
  fam:'cont', tipo:'det', apps:['credito'],
  summary:`Nove razões do balanço entram num logit: O = ${nf(O, 2)} para a Tomadora S.A., o que dá P = ${pp(PD, 1)}, faixa ${BANDS[band].nm} do Banco e perda esperada de R$ ${nf(EL, 2)} mi sobre R$ ${EAD} mi.`,
  diaTitle:'balanço e DRE → 9 variáveis → soma ponderada O → logit P → faixa de rating → perda esperada',
  vb:'0 0 960 600',
  legend:['box','edge'],
  diagram: D => {
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'middle',s:n,n,hot:[n],size:10.5},o||{}));
    const L = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'start'},o||{}));
    const Rr = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'end'},o||{}));
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||HUE[n]}" fill-opacity="${op||.8}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const ln = (x1,y1,x2,y2,n,dash,col)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col||'#9aa7b5'}"${dash?` stroke-dasharray="${dash}"`:''} ${D.dat({s:n,n,hot:[]})}/>`;
    let g = '';
    /* ---------- 1. demonstrações ---------- */
    g += D.plate({x:18,y:18,w:300,h:200,label:'TOMADORA S.A. · R$ MI',tw:150,s:0,n:0,hot:[0]});
    [['Ativo total (A)',nf(A,0)],['Passivo total (PT)',nf(TL,0)],['Ativo circulante (AC)',nf(CA,0)],['Passivo circulante (PC)',nf(CL,0)],['Capital de giro (AC − PC)',nf(CA-CL,0)],['Lucro líquido do ano (LL)',nf(NI,0)],['Lucro líquido do ano anterior',nf(NIP,0)],['Fundos das operações (FFO)',nf(FFO,0)],['Índice de preços (assumido)',nf(IDX,0)]].forEach(([a,v],i)=>{
      g += L(32,50+i*16,a,0,{c:'t2'}) + Rr(302,50+i*16,v,0,{c:'tmb'}); });
    g += T(168,208,'PL positivo (PT < A) · lucro nos dois anos',0,{c:'t2',size:10});
    g += D.edge([[318,118],[330,118]],{s:1,n:1,flow:false});
    g += B(18,18,0);
    /* ---------- 2. nove variáveis ---------- */
    g += D.plate({x:330,y:18,w:300,h:200,label:'NOVE VARIÁVEIS E COEFICIENTES',tw:230,s:1,n:1,hot:[1]});
    g += L(346,46,'variável',1,{c:'tmb',size:10}) + Rr(520,46,'valor',1,{c:'tmb',size:10}) + Rr(616,46,'coef.',1,{c:'tmb',size:10}) + ln(342,52,618,52,1);
    KEYS.forEach((k,i)=>{ const y = 68+i*15;
      g += L(346,y,k,1,{c:'tmb',size:10}) + L(392,y,DEF[i],1,{c:'t2',size:9.5}) + Rr(520,y,VAL[i],1) + Rr(616,y,CF[i],1,{c:'t2'}); });
    g += L(346,208,'intercepto −1,32 · Modelo 1 de Ohlson (1980)',1,{c:'t2',size:10});
    g += D.edge([[630,118],[644,118]],{s:2,n:2,flow:false});
    g += B(330,18,1);
    /* ---------- 3. soma ponderada ---------- */
    g += D.plate({x:644,y:18,w:300,h:200,label:'COEFICIENTE × VARIÁVEL',tw:200,s:2,n:2,hot:[2]});
    const zx = 818, us = 20;
    g += ln(zx,40,zx,188,2,'3 3');
    KEYS.forEach((k,i)=>{ const y = 56+i*14, v = R.terms[i], w = Math.abs(v)*us;
      g += L(658,y+4,k,2,{c:'t2',size:9.5});
      if (w>.5) g += rc(v<0?zx-w:zx,y-5,w,10,2,v<0?HUE[2]:HUE[4],.8);
      g += Rr(930,y+4,sg(v,2),2,{c:'tm',size:9.5}); });
    g += L(658,200,'O = −1,32 '+sg(R.sum,2)+' = '+nf(O,2),2,{c:'tmb'});
    g += D.edge([[794,218],[794,226],[168,226],[168,234]],{s:3,n:3});
    g += B(644,18,2);
    /* ---------- 4. logit ---------- */
    g += D.plate({x:18,y:234,w:300,h:196,label:'LOGIT: O → P',tw:110,s:3,n:3,hot:[3]});
    const gx0 = 52, gu = 24, gy0 = 376, gh = 100, X = o=>gx0+(o+7)*gu, Y = p=>gy0-p*gh;
    g += ln(gx0,gy0,X(3),gy0,3) + ln(gx0,gy0,gx0,Y(1),3);
    ['0%','50%','100%'].forEach((t,i)=>{ g += Rr(gx0-5,gy0-i*gh/2+3,t,3,{c:'t2',size:9.5}); });
    [-6,-4,-2,0,2].forEach(o=>{ g += T(X(o),gy0+13,nf(o,0),3,{c:'t2',size:9.5}); });
    g += D.curve('M'+CURVE.map(q=>X(q[0]).toFixed(1)+' '+Y(q[1]).toFixed(1)).join(' L'),{s:3,n:3,w:2});
    g += `<circle cx="${X(O)}" cy="${Y(PD)}" r="4.4" fill="${HUE[1]}" ${D.dat({s:3,n:3,hot:[3]})}/>`;
    g += D.call({x:X(O),y:Y(PD)-3,tx:X(O)+6,ty:Y(PD)-34,t:'P = '+pp(PD,1),a:'start',s:3,n:3,hot:[3]});
    g += L(34,404,'P = 1 / (1 + e^(−O)) · O em log-odds',3,{c:'t2',size:10});
    g += L(34,420,'P não é uma PD calibrada para a carteira do Banco',3,{c:'t2',size:10});
    g += D.edge([[318,332],[330,332]],{s:4,n:4,flow:false});
    g += B(18,234,3);
    /* ---------- 5. faixa de rating ---------- */
    g += D.plate({x:330,y:234,w:300,h:196,label:'FAIXA DE RATING DO BANCO',tw:206,s:4,n:4,hot:[4]});
    g += L(346,262,'faixa · P',4,{c:'tmb',size:10}) + L(470,262,'ação do comitê',4,{c:'tmb',size:10}) + ln(342,268,618,268,4);
    BANDS.forEach((b,i)=>{ const y = 292+i*22, hl = i===band;
      if (hl) g += rc(338,y-15,284,21,4,HUE[4],.16);
      g += L(346,y,b.nm+' · '+b.t,4,{c:hl?'tmb':'t2'}) + L(470,y,b.ac,4,{c:hl?'tmb':'t2',size:10}); });
    g += L(346,410,'Tomadora: P = '+pp(PD,2)+' → faixa '+BANDS[band].nm,4,{c:'tmb',size:10.5});
    g += L(346,424,'cortes ilustrativos do Banco',4,{c:'t2',size:9.5});
    g += D.edge([[630,332],[644,332]],{s:5,n:5,flow:false});
    g += B(330,234,4);
    /* ---------- 6. perda esperada ---------- */
    g += D.plate({x:644,y:234,w:300,h:196,label:'PERDA ESPERADA',tw:130,s:5,n:5,hot:[5]});
    [['PD (P do modelo)',pp(PD,2)],['LGD',pp(LGD,0)],['EAD (R$ mi)',nf(EAD,0)],['EL / EAD',pp(PD*LGD,2)]].forEach(([a,v],i)=>{ g += L(660,266+i*20,a,5,{c:'t2'}) + Rr(928,266+i*20,v,5,{c:i===3?'tmb':'tm'}); });
    g += ln(660,340,928,340,5);
    g += D.box({x:660,y:352,w:268,h:54,t:'EL = R$ '+nf(EL,2)+' mi',sub:'por ano · spread mínimo de risco ≈ '+nf(PD*LGD*10000,0)+' pb',s:5,n:5,badge:false,c:'gold',fs:15,fs2:10.5});
    g += D.edge([[794,430],[794,438],[324,438],[324,446]],{s:6,n:6});
    g += B(644,234,5);
    /* ---------- 7. sensibilidade ---------- */
    g += D.plate({x:18,y:446,w:612,h:144,label:'SENSIBILIDADE · PASSIVO / ATIVO (A = R$ 850 MI)',tw:390,s:6,n:6,hot:[6]});
    const c7 = [34,250,324,400,486,574], hd = ['cenário','PT / A','O','P (PD)','faixa','EL (R$ mi)'];
    hd.forEach((h,i)=>{ g += T(c7[i],472,h,6,{c:'tmb',a:i?'middle':'start',size:10}); });
    g += ln(30,479,614,479,6);
    SC.forEach((s,i)=>{ const y = 497+i*17;
      if (s.base) g += rc(28,y-12,590,16,6,HUE[6],.14);
      g += L(c7[0],y,s.base?'base · Tomadora':'passivo/ativo '+pp(s.t,0),6,{c:s.base?'tmb':'t2'}) + T(c7[1],y,pp(s.t,1),6,{c:s.base?'tmb':'t2'}) + T(c7[2],y,nf(s.o,2),6,{c:s.base?'tmb':'t2'}) + T(c7[3],y,pp(s.p,2),6,{c:s.base?'tmb':'t2'}) + T(c7[4],y,BANDS[s.b].nm,6,{c:s.base?'tmb':'t2'}) + T(c7[5],y,nf(s.el,2),6,{c:s.base?'tmb':'t2'}); });
    g += ln(30,563,614,563,6);
    g += L(34,579,'P chega a 8% (faixa D) com PT/A ≈ '+pp(T8,1)+' · covenant ilustrativo: PT/A ≤ 65%',6,{c:'tmb',size:10});
    g += B(18,446,6);
    /* ---------- legenda ---------- */
    g += D.plate({x:644,y:446,w:300,h:144,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    g += L(660,478,'FFO  fundos das operações (lucro + depreciação)',0,{c:'t2'}) + L(660,494,'OENEG  1 se passivo > ativo; INTWO  1 se perda 2 anos',0,{c:'t2',size:10}) + L(660,510,'CHIN  (LL − LL ant.) / (|LL| + |LL ant.|)',0,{c:'t2',size:10}) + L(660,526,'O  soma ponderada; P  probabilidade logística',0,{c:'t2',size:10});
    g += rc(660,536,14,10,0,HUE[4],.8,[]) + L(680,545,'aumenta O',0,{c:'t2',size:10}) + rc(742,536,14,10,0,HUE[2],.8,[]) + L(762,545,'reduz O',0,{c:'t2',size:10});
    g += L(660,570,'Balanço ilustrativo; faixas e índice de preços assumidos.',0,{c:'t2',size:10}) + L(660,583,'Valores em R$ milhões; Tomadora e Banco fictícios.',0,{c:'t2',size:10});
    return g;
  },
  steps:[
    {t:'Balanço e DRE', d:'$A,\\ PT,\\ LL,\\ FFO$', cap:`A Tomadora S.A. pede <b>R$ ${EAD} mi</b> ao Banco. Do balanço e da DRE saem o ativo (R$ ${A} mi), o passivo (R$ ${TL} mi), o capital de giro (R$ ${CA-CL} mi), os lucros de dois anos (R$ ${NI} mi e R$ ${NIP} mi) e os fundos das operações (R$ ${FFO} mi). O patrimônio líquido é positivo e não há perda nos dois últimos anos.`,
      sym:[['PT,\\,A','passivo total e ativo total'],['FFO','fundos gerados pelas operações']], ex:`TLTA=\\dfrac{${TL}}{${A}}=${tx(R.x.TLTA,3)}`},
    {t:'Nove variáveis', d:'$x_1\\ldots x_9$', cap:`Ohlson (1980) usa nove variáveis: tamanho, alavancagem, liquidez, rentabilidade, fluxo e duas sinalizações (patrimônio negativo e perda em dois anos). Na Tomadora: TLTA ${nf(R.x.TLTA,3)}, WCTA ${nf(R.x.WCTA,3)}, CLCA ${nf(R.x.CLCA,3)}, NITA ${nf(R.x.NITA,3)}, FUTL ${nf(R.x.FUTL,3)} e CHIN ${nf(R.x.CHIN,3)}; as duas sinalizações valem 0.`,
      sym:[['SIZE','logaritmo do ativo deflacionado pelo índice de preços'],['TLTA,\\,WCTA,\\,CLCA','razões de alavancagem e liquidez'],['NITA,\\,FUTL,\\,CHIN','lucro, fluxo e variação do lucro']], ex:`SIZE=\\ln\\dfrac{${nf(A*1000,0).replace(/\./g,'\\,')}}{${tx(IDX/100,0)}}=${tx(R.x.SIZE,2)}`},
    {t:'Soma ponderada', d:'$O=-1{,}32+\\sum_j\\beta_j x_j$', cap:`Cada variável é multiplicada pelo seu coeficiente (Modelo 1 de Ohlson). A alavancagem pesa ${sg(R.terms[1],2)} e o tamanho ${sg(R.terms[0],2)}; as demais somam ${sg(R.terms.slice(2).reduce((s,v)=>s+v,0),2)}. Com o intercepto de −1,32: <b>O = ${nf(O,2)}</b>. A escala de SIZE (índice de preços de ${IDX}) é suposição ilustrativa.`,
      sym:[['\\beta_j','coeficientes do Modelo 1 de Ohlson'],['O','log-odds de falência em um ano']], ex:`O=-1{,}32${R.sum<0?'':'+'}${tx(R.sum,2)}=${tx(O,2)}`},
    {t:'Logit para PD', d:'$P=1/(1+e^{-O})$', cap:`A função logística converte O em probabilidade: P = ${pp(PD,2)}. É a probabilidade do modelo, estimada pelo autor numa amostra de firmas dos anos 1970; para a carteira do Banco ela serve como escore de ordenação, e a PD de fato deve ser calibrada com a inadimplência observada.`,
      sym:[['P','probabilidade de falência em um ano segundo o modelo']], ex:`P=\\dfrac{1}{1+e^{${tx(-O,2)}}}=${tp(PD,2)}`},
    {t:'Faixa de rating', d:'$P\\to$ faixa A a E', cap:`O comitê do Banco mapeia P em cinco faixas (cortes ilustrativos: 1%, 3%, 8% e 20%). Com P = ${pp(PD,2)}, a Tomadora cai na faixa <b>${BANDS[band].nm}</b> (${BANDS[band].t}): a ação é <i>${BANDS[band].ac}</i>. Os cortes são regra do Banco, não do artigo.`,
      sym:[['faixa','classe interna de risco do Banco, A (menor risco) a E']], ex:`${tp(.03,0)}\\le${tp(PD,2)}<${tp(.08,0)}\\Rightarrow\\text{faixa }${BANDS[band].nm}`},
    {t:'Perda esperada', d:'$EL=P\\,LGD\\,EAD$', cap:`Com EAD de R$ ${EAD} mi e LGD de ${pp(LGD,0)} (suposta), a perda esperada é <b>R$ ${nf(EL,2)} mi ao ano</b>, ou ${pp(PD*LGD,2)} da exposição. É o spread mínimo de risco, em torno de ${nf(PD*LGD*10000,0)} pb ao ano, que o Banco precisa cobrar antes de custos e capital.`,
      sym:[['EL','perda esperada'],['LGD','perda dado o default'],['EAD','exposição no default (R$ 300 mi)']], ex:`EL=${tp(PD,2)}\\times${tp(LGD,0)}\\times${EAD}=${tx(EL,2)}`},
    {t:'Sensibilidade', d:'$PD(PT/A)$', cap:`Mantido o ativo, o passivo move o escore. Com passivo/ativo de ${pp(SC[0].t,0)}, P = ${pp(SC[0].p,1)} (faixa ${BANDS[SC[0].b].nm}); com ${pp(SC[3].t,0)}, P = ${pp(SC[3].p,1)} (faixa ${BANDS[SC[3].b].nm}). P cruza 8% em ${pp(T8,1)}: base para um covenant de passivo/ativo de 65%, ilustrativo.`,
      sym:[['PT/A','passivo total sobre ativo total (TLTA)']], ex:`P(${tx(SC[3].t*100,0)}\\%)=${tp(SC[3].p,1)},\\ P(${tx(SC[0].t*100,0)}\\%)=${tp(SC[0].p,1)}`, ms:5400}
  ],
  fm:[
    {n:0, tex:'SIZE=\\ln\\dfrac{A}{I/100}', lbl:'tamanho: ativo deflacionado pelo índice de preços I'},
    {n:1, tex:'TLTA=\\dfrac{PT}{A},\\quad WCTA=\\dfrac{AC-PC}{A},\\quad CLCA=\\dfrac{PC}{AC}', lbl:'alavancagem e liquidez'},
    {n:2, tex:'O=-1{,}32-0{,}407\\,SIZE+6{,}03\\,TLTA-1{,}43\\,WCTA+0{,}0757\\,CLCA-1{,}72\\,OENEG', lbl:'soma ponderada (Modelo 1), 1ª parte'},
    {n:2, tex:'\\quad-2{,}37\\,NITA-1{,}83\\,FUTL+0{,}285\\,INTWO-0{,}521\\,CHIN', lbl:'2ª parte'},
    {n:3, tex:'P=\\dfrac{1}{1+e^{-O}}', lbl:'probabilidade logística de falência; na sensibilidade, O varia com PT/A', hot:[3,6]},
    {n:4, tex:'P\\in[\\underline{p}_j,\\bar p_j)\\Rightarrow\\text{faixa }j', lbl:'cortes de P do Banco: 1%, 3%, 8% e 20%'},
    {n:5, tex:'EL=P\\times LGD\\times EAD', lbl:'perda esperada anual'}
  ],
  charts:[
    {name:'Curva logística', prov:'calc', note:`Contas exatas: P = 1/(1 + e^(−O)). O ponto é a Tomadora: O = ${nf(O,2)}, P = ${pp(PD,2)}. Os coeficientes são os do Modelo 1 de Ohlson; a escala de SIZE (índice ${IDX}) é suposta.`,
      fn: api => DL.C.lines({series:[{name:'P = 1/(1+e^(−O))', pts:CURVE, col:DL.SER[0]}],
        points:[{x:O, y:PD, label:'Tomadora: '+pp(PD,1), dx:8, dy:-10, col:DL.SER[1], r:5}],
        xmin:-7, xmax:3, ymin:0, ymax:1, xl:'O (log-odds)', yl:'probabilidade P', xf:v=>nf(v,1), yf:v=>nf(v*100,0)+'%', tf:v=>nf(v*100,2)+'%', nx:10, ny:5})(api)},
    {name:'PD × passivo/ativo', prov:'calc', note:`Contas exatas, variando só o passivo da Tomadora. Tracejado: cortes de 3% e 8% do Banco (ilustrativos); P cruza 8% em PT/A ≈ ${pp(T8,1)}.`,
      fn: api => DL.C.lines({series:[{name:'P do modelo', pts:TSW, col:DL.SER[0]},
          {name:'Corte 8% (faixa D)', pts:[[.3,.08],[.9,.08]], col:DL.SER[4], dash:[5,4]}, {name:'Corte 3% (faixa C)', pts:[[.3,.03],[.9,.03]], col:DL.SER[3], dash:[5,4]}],
        points:[{x:TL/A, y:PD, label:'base '+pp(PD,1), dx:12, dy:-2, col:DL.SER[1], r:5}],
        xmin:.3, xmax:.9, ymin:0, ymax:.3, xl:'passivo / ativo', yl:'P (PD do modelo)', xf:v=>nf(v*100,0)+'%', yf:v=>nf(v*100,0)+'%', tf:v=>nf(v*100,2)+'%', nx:6, ny:6})(api)}
  ],
  cards:{
    oque:'Um logit que estima a probabilidade de falência em um ano a partir de nove variáveis do balanço e da DRE: tamanho, alavancagem, liquidez, rentabilidade, fluxo, patrimônio negativo, perda em dois anos e variação do lucro.',
    intuicao:'Endividamento alto, lucro baixo e pouco fluxo empurram o escore para cima; tamanho e geração de caixa o reduzem. A soma ponderada vira probabilidade pela curva logística.',
    quando:'Triagem de crédito corporativo sem preço de mercado (empresas fechadas): escore de entrada para rating interno, limites e covenants de alavancagem, antes de um modelo calibrado do Banco.',
    limite:'Estimado por Ohlson em firmas industriais abertas dos anos 1970; P não é PD calibrada para a carteira do Banco, e o ciclo, o setor e o regime contábil mudaram. As faixas e a LGD do exemplo são suposições ilustrativas.',
    custo:'Muito baixo: nove razões e uma função logística. O esforço está em padronizar os dados contábeis, definir o deflator de SIZE e recalibrar coeficientes e cortes com a inadimplência do Banco.'
  },
  refs:[
    {k:'paper', t:'Ohlson, J. A. (1980). Financial Ratios and the Probabilistic Prediction of Bankruptcy. Journal of Accounting Research, 18(1), 109–131.', u:'https://doi.org/10.2307/2490395'}
  ],
  books:[['bessis','PD, LGD, EAD e a perda esperada de uma exposição de crédito'],['penman','Análise de demonstrações, alavancagem e rentabilidade']]
});
})();
