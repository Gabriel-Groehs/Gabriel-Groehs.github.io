/* Qualidade dos accruals — Dechow & Dichev (TAR 2002). Accruals de capital de giro (ΔWC) regredidos nos fluxos de caixa
   operacionais de t−1, t e t+1; o desvio-padrão do resíduo é a medida de (má) qualidade dos accruals (AQ).
   Exemplo: Tomadora S.A. (ativo R$ 1.000 mi) pede R$ 400 mi ao Banco; os 30 pares do setor são SINTÉTICOS
   (PRNG com semente fixa dentro do modelo). O multiplicador de PD por quartil de AQ é uma regra ilustrativa do Banco, não do artigo. */
(function(){
/* ---------- dados sintéticos do setor e regressão ---------- */
const mulberry = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rnd = mulberry(53);
const gau = () => { const u = rnd() || 1e-9, v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const NF = 30, TT = 9, firms = [];
for (let i = 0; i < NF; i++) {
  const sig = Math.exp(Math.log(0.02) + 0.4 * gau()), mu = 0.10 + 0.03 * gau();
  const c = []; let prev = mu;
  for (let t = 0; t < TT; t++) { prev = mu + 0.5 * (prev - mu) + 0.025 * gau(); c.push(prev); }
  const dw = []; for (let t = 1; t < TT - 1; t++) dw.push(0.02 + 0.25 * c[t - 1] - 0.80 * c[t] + 0.30 * c[t + 1] + sig * gau());
  firms.push({c, dw});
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
const X = [], yv = [];
firms.forEach(f => { for (let k = 0; k < TT - 2; k++) { X.push([1, f.c[k], f.c[k + 1], f.c[k + 2]]); yv.push(f.dw[k]); } });
const b = ols(X, yv);
const pred = (c0, c1, c2) => b[0] + b[1] * c0 + b[2] * c1 + b[3] * c2;
const sd = a => { const m = a.reduce((s, v) => s + v, 0) / a.length; return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)); };
const aq = firms.map(f => sd(f.dw.map((d, k) => d - pred(f.c[k], f.c[k + 1], f.c[k + 2]))));
const ym = yv.reduce((s, v) => s + v, 0) / yv.length;
const r2 = 1 - X.reduce((s, r, i) => s + (yv[i] - pred(r[1], r[2], r[3])) ** 2, 0) / yv.reduce((s, v) => s + (v - ym) ** 2, 0);
const srt = aq.slice().sort((a, c) => a - c);
const quant = q => { const p = q * (NF - 1), i = Math.floor(p); return srt[i] + (p - i) * (srt[i + 1] - srt[i]); };
const q50 = quant(.5), q75 = quant(.75);

/* Tomadora S.A. (R$ milhões) */
const A0 = 1000, CFO = [90,100,80,110,90,120,100,90,110], DWC = [20,-20,30,-15,25,-20,25];
const prd = DWC.map((_, k) => pred(CFO[k] / A0, CFO[k + 1] / A0, CFO[k + 2] / A0));
const eps = DWC.map((d, k) => d / A0 - prd[k]);
const epsM = eps.reduce((s, v) => s + v, 0) / eps.length, AQ = sd(eps);
const below = aq.filter(a => a < AQ).length, pct = Math.round(below / NF * 100), ratio = AQ / q50;
/* risco de crédito (regra ilustrativa do Banco) */
const EAD = 400, LGD = .45, PD0 = .02, BANDS = [{nm:'AQ ≤ P50 (boa)', m:1}, {nm:'P50 a P75', m:1.25}, {nm:'AQ > P75 (baixa)', m:1.5}];
const band = AQ <= q50 ? 0 : AQ <= q75 ? 1 : 2;
const el = pd => ({pd, elp: pd * LGD, elr: pd * LGD * EAD});
const E0 = el(PD0), E1 = el(PD0 * BANDS[band].m), ELB = BANDS.map(x => el(PD0 * x.m));
/* histograma de AQ dos pares */
const bwid = 0.005, nb = Math.ceil(Math.max(...aq, AQ) / bwid), counts = Array(nb).fill(0); aq.forEach(a => counts[Math.min(nb - 1, Math.floor(a / bwid))]++);
const bb = Math.min(nb - 1, Math.floor(AQ / bwid));

/* formatação pt-BR */
const mn = '−';
const nf = (v, d = 1) => { const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (v < 0 && +a !== 0 ? mn : '') + p[0] + (p[1] ? ',' + p[1] : ''); };
const pp = (v, d = 2) => nf(v * 100, d) + '%';
const sg = (v, d = 1) => (v >= 0 ? '+' : mn) + nf(Math.abs(v), d);
const tx = (v, d = 1) => nf(v, d).replace(/\./g, '\\,').replace(',', '{,}').replace('−', '-');
const tp = (v, d = 2) => tx(v * 100, d) + '\\%';
const s2 = v => (v >= 0 ? '+' : mn) + nf(Math.abs(v * 100), 1);
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];

DL.model({
  id:'dechow_dichev', name:'Dechow-Dichev', full:'Qualidade dos accruals: o resíduo entre capital de giro e fluxos de caixa de três anos', year:2002,
  authors:'Patricia M. Dechow & Ilia D. Dichev', venue:'The Accounting Review',
  fam:'cont', tipo:'det', apps:['credito'],
  summary:`Accruals de giro deviam virar caixa em t−1 ou t+1; quanto mais o resíduo da regressão oscila, pior a qualidade. A Tomadora tem AQ de ${pp(AQ)} contra ${pp(q50)} dos pares: a PD sobe de ${pp(E0.pd,1)} a ${pp(E1.pd,1)}.`,
  diaTitle:'ΔCG × caixa (t−1, t, t+1) → resíduo → desvio-padrão (AQ) → PD e perda esperada',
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
    /* ---------- 1. Tomadora: caixa e ΔCG ---------- */
    g += D.plate({x:18,y:18,w:300,h:200,label:'TOMADORA S.A. · 9 ANOS · R$ MI',tw:226,s:0,n:0,hot:[0]});
    const cx = k=>100+k*24, z = 96, sk = .85;
    for (let k=0;k<9;k++) g += T(cx(k),54,String(k+1),0,{c:'t2',size:10});
    g += L(30,54,'ano',0,{c:'t2',size:10}) + ln(96,z,306,z,0,'3 3');
    DWC.forEach((d,k)=>{ const x = cx(k+1); g += rc(x-8,d>0?z-d*sk:z,16,Math.abs(d)*sk,0,d>0?HUE[0]:HUE[4],.75); });
    g += L(30,z+4,'ΔCG',0,{c:'t2',size:10});
    g += L(30,156,'CFO',0,{c:'tmb'}) + L(30,176,'ΔCG',0,{c:'tmb'});
    CFO.forEach((v,k)=>{ g += T(cx(k),156,String(v),0,{c:'tm',size:10}); });
    DWC.forEach((v,k)=>{ g += T(cx(k+1),176,String(v),0,{c:'tm',size:10}); });
    g += T(168,204,'ΔCG = variação do capital de giro operacional',0,{c:'t2',size:10});
    g += D.edge([[318,116],[330,116]],{s:1,n:1,flow:false});
    g += B(18,18,0);
    /* ---------- 2. regressão ---------- */
    g += D.plate({x:330,y:18,w:300,h:200,label:'PAINEL DO SETOR · OLS (sim.)',tw:226,s:1,n:1,hot:[1]});
    [['CFO(t−1)/A',b[1]],['CFO(t)/A',b[2]],['CFO(t+1)/A',b[3]]].forEach(([nm,v],i)=>{ const y = 48+i*34;
      g += D.box({x:344,y,w:100,h:28,t:nm,s:1,n:1,badge:false,fs:11.5}) + D.op({x:460,y:y+14,r:10,t:'×',s:1,n:1,fs:13}) + D.box({x:478,y,w:136,h:28,t:'b'+[1,2,3][i]+' = '+nf(v,3),s:1,n:1,badge:false,c:'soft',fs:12});
      g += D.edge([[444,y+14],[450,y+14]],{s:1,n:1,flow:false}); });
    g += L(344,168,'ΔCG(t)/A =',1,{c:'t2'}) + D.op({x:460,y:164,r:10,t:'+',s:1,n:1,fs:13}) + D.box({x:478,y:150,w:136,h:28,t:'b₀ = '+nf(b[0]*100,2)+'%',s:1,n:1,badge:false,c:'soft',fs:12});
    g += T(480,198,'30 firmas × 7 anos = 210 obs · R² = '+nf(r2,2),1,{c:'t2',size:10});
    g += D.edge([[630,116],[644,116]],{s:2,n:2,flow:false});
    g += B(330,18,1);
    /* ---------- 3. resíduos da Tomadora ---------- */
    g += D.plate({x:644,y:18,w:300,h:200,label:'RESÍDUOS DA TOMADORA',tw:176,s:2,n:2,hot:[2]});
    const rx = k=>740+k*30, rz = 84, rk = 6.4;
    g += ln(716,rz,934,rz,2,'3 3');
    eps.forEach((e,k)=>{ g += rc(rx(k)-8,e>0?rz-e*100*rk:rz,16,Math.abs(e)*100*rk,2,e>0?HUE[2]:HUE[4],.78); });
    g += L(658,rz+4,'ε',2,{c:'t2',size:11});
    for (let k=0;k<7;k++) g += T(rx(k),138,String(k+2),2,{c:'t2',size:10});
    g += L(658,138,'ano',2,{c:'t2',size:10}) + L(658,156,'ΔCG',2,{c:'tmb',size:10}) + L(658,174,'previsto',2,{c:'tmb',size:10}) + L(658,192,'ε (p.p.)',2,{c:'tmb',size:10});
    DWC.forEach((v,k)=>{ g += T(rx(k),156,String(v),2,{c:'tm',size:10}) + T(rx(k),174,nf(prd[k]*A0,1),2,{c:'tm',size:10}) + T(rx(k),192,s2(eps[k]),2,{c:'tmb',size:10}); });
    g += D.edge([[794,218],[794,226],[168,226],[168,234]],{s:3,n:3});
    g += B(644,18,2);
    /* ---------- 4. AQ ---------- */
    g += D.plate({x:18,y:234,w:300,h:196,label:'AQ · DESVIO-PADRÃO DO RESÍDUO',tw:240,s:3,n:3,hot:[3]});
    [['resíduos (anos 2 a 8)','7'],['média de ε',pp(epsM,2)],['σ(ε) = AQ (n−1)',pp(AQ,2)],['mediana dos 30 pares',pp(q50,2)],['razão Tomadora / mediana',nf(ratio,2)+'×']].forEach(([a,v],i)=>{
      g += L(34,266+i*19,a,3,{c:i==2?'tmb':'t2'}) + Rr(302,266+i*19,v,3,{c:i==2?'tmb':'tm'}); });
    g += ln(34,357,302,357,3);
    g += D.box({x:34,y:368,w:268,h:48,t:'AQ = '+pp(AQ,2),sub:'maior desvio = pior qualidade dos accruals',s:3,n:3,badge:false,c:'gold',fs:14,fs2:10});
    g += D.edge([[318,332],[330,332]],{s:3,n:3,flow:false});
    g += B(18,234,3);
    /* ---------- 5. distribuição de AQ ---------- */
    g += D.plate({x:330,y:234,w:300,h:196,label:'AQ DOS 30 PARES (sim.)',tw:184,s:3,n:3,hot:[3]});
    const hx = 352, hy = 290, hw = 256, hh = 70, hg = 2, bw = (hw - hg * (nb - 1)) / nb, xv = v=>hx+v/bwid*(bw+hg)-hg/2, bcx = hx+bb*(bw+hg)+bw/2;
    g += D.bars({x:hx,y:hy,w:hw,h:hh,vals:counts,max:Math.max(...counts)+1,gap:hg,s:3,n:3,op:.7});
    for (let v=0; v<=nb*bwid+1e-9; v+=.01) g += T(xv(v),hy+hh+14,nf(v*100,0)+'%',3,{c:'t2',size:10});
    g += ln(xv(q50),hy-4,xv(q50),hy+hh,3,'3 2','#6f7f90') + ln(xv(q75),hy-4,xv(q75),hy+hh,3,'3 2','#6f7f90');
    g += T(xv(q50)-2,hy-8,'P50',3,{c:'t2',size:10}) + T(xv(q75)+8,hy-8,'P75',3,{c:'t2',size:10});
    g += D.call({x:bcx,y:hy+hh-8,tx:bcx+4,ty:hy+hh-44,t:'Tomadora '+pp(AQ,2),a:'start',s:3,n:3,hot:[3]});
    g += L(346,262,'AQ de cada firma (desvio-padrão do resíduo)',3,{c:'t2',size:10});
    g += L(346,396,'percentil '+pct+' · acima de '+below+' dos 30 pares',3,{c:'tmb',size:10});
    g += L(346,412,'P50 '+pp(q50,2)+' · P75 '+pp(q75,2),3,{c:'t2',size:10});
    g += D.edge([[630,332],[644,332]],{s:4,n:4,flow:false});
    g += B(330,234,3);
    /* ---------- 6. leitura de crédito ---------- */
    g += D.plate({x:644,y:234,w:300,h:196,label:'LEITURA DE CRÉDITO',tw:176,s:4,n:4,hot:[4]});
    g += L(660,264,'AQ da firma',4,{c:'tmb',size:10}) + Rr(928,264,'multiplicador de PD',4,{c:'tmb',size:10});
    g += ln(658,271,930,271,4);
    BANDS.forEach((x,i)=>{ const y = 292+i*24, hl = i===band;
      if (hl) g += rc(654,y-15,280,22,4,HUE[4],.16);
      g += L(662,y,x.nm,4,{c:hl?'tmb':'t2'}) + Rr(924,y,'× '+nf(x.m,2),4,{c:hl?'tmb':'t2'}); });
    g += L(662,370,'regra ilustrativa do Banco (não vem do artigo)',4,{c:'t2',size:10});
    g += D.box({x:660,y:382,w:128,h:38,t:'PD '+pp(E0.pd,2),sub:'base · AQ mediana',s:4,n:4,badge:false,c:'soft',fs:13,fs2:10});
    g += D.op({x:802,y:401,r:9,t:'→',s:4,n:4,fs:12});
    g += D.box({x:816,y:382,w:112,h:38,t:'PD '+pp(E1.pd,2),sub:'Tomadora',s:4,n:4,badge:false,c:'gold',fs:13,fs2:10});
    g += D.edge([[794,430],[794,438],[324,438],[324,446]],{s:5,n:5});
    g += B(644,234,4);
    /* ---------- 7. perda esperada ---------- */
    g += D.plate({x:18,y:446,w:612,h:144,label:'PERDA ESPERADA · EAD R$ 400 MI · LGD 45%',tw:330,s:5,n:5,hot:[5]});
    const c7 = [34,250,324,400,486,574], hd = ['cenário','PD','LGD','EAD','EL / EAD','EL (R$ mi)'];
    hd.forEach((h,i)=>{ g += T(c7[i],474,h,5,{c:'tmb',a:i?'middle':'start',size:10}); });
    g += ln(30,481,614,481,5);
    [['base · AQ na mediana',E0,false],['Tomadora · AQ > P75',E1,true]].forEach(([nm,e,hl],i)=>{ const y = 500+i*19;
      if (hl) g += rc(28,y-13,590,18,5,HUE[5],.13);
      g += L(c7[0],y,nm,5,{c:hl?'tmb':'t2'}) + T(c7[1],y,pp(e.pd,2),5,{c:hl?'tmb':'t2'}) + T(c7[2],y,pp(LGD,0),5,{c:'t2'}) + T(c7[3],y,String(EAD),5,{c:'t2'}) + T(c7[4],y,pp(e.elp,2),5,{c:hl?'tmb':'t2'}) + T(c7[5],y,nf(e.elr,2),5,{c:hl?'tmb':'t2'}); });
    g += ln(30,528,614,528,5);
    g += L(c7[0],545,'custo da má qualidade',5,{c:'tmb'}) + T(c7[1],545,'+'+nf((E1.pd-E0.pd)*100,2)+' p.p.',5,{c:'tmb'}) + T(c7[4],545,'+'+nf((E1.elp-E0.elp)*10000,0)+' pb',5,{c:'tmb'}) + T(c7[5],545,'+'+nf(E1.elr-E0.elr,2),5,{c:'tmb'});
    g += L(34,568,'EL = PD × LGD × EAD · spread mínimo de risco +'+nf((E1.elp-E0.elp)*10000,0)+' pb a.a. ou limite menor / garantia maior',5,{c:'t2',size:10});
    g += B(18,446,5);
    /* ---------- legenda ---------- */
    g += D.plate({x:644,y:446,w:300,h:144,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    g += L(660,478,'CFO  fluxo de caixa operacional',0,{c:'t2'}) + L(660,494,'ΔCG  variação do capital de giro',0,{c:'t2'}) + L(660,510,'ε  resíduo da regressão',0,{c:'t2'}) + L(660,526,'AQ  desvio-padrão de ε (accrual quality)',0,{c:'t2'});
    g += rc(660,536,14,10,0,HUE[0],.75,[]) + L(680,545,'ΔCG > 0',0,{c:'t2',size:10}) + rc(742,536,14,10,0,HUE[4],.75,[]) + L(762,545,'ΔCG < 0',0,{c:'t2',size:10});
    g += L(660,570,'Os 30 pares são sintéticos (PRNG, semente fixa).',0,{c:'t2',size:10}) + L(660,583,'Valores em R$ milhões; Tomadora e Banco fictícios.',0,{c:'t2',size:10});
    return g;
  },
  steps:[
    {t:'Caixa e capital giro', d:'$\\Delta CG_t$ e $CFO_t$', cap:`A Tomadora S.A., com ativo de R$ ${nf(A0,0)} mi, pede <b>R$ ${EAD} mi</b> ao Banco. O analista observa nove anos de fluxo de caixa operacional (CFO) e sete de <b>variação do capital de giro</b> (ΔCG: contas a receber + estoques − fornecedores). Accruals de giro são caixa adiado: o que se vende a prazo hoje deve virar caixa em t+1; o que foi pago ontem aparece em t−1.`,
      sym:[['\\Delta CG_t','variação do capital de giro operacional no ano t'],['CFO_t','fluxo de caixa operacional no ano t']], ex:`CFO=(${CFO.join(';\\,')});\\ \\Delta CG=(${DWC.join(';\\,').replace(/-/g,'-')})`},
    {t:'Regressão em 3 anos', d:'$\\Delta CG_t\\sim CFO_{t-1},CFO_t,CFO_{t+1}$', cap:`Dechow e Dichev (2002) regridem ΔCG nos caixas de t−1, t e t+1. Nos 30 pares sintéticos (210 observações), os coeficientes são b₁ = ${nf(b[1],3)}, b₂ = ${nf(b[2],3)} e b₃ = ${nf(b[3],3)} (R² ${nf(r2,2)}). Caixa de hoje reduz o giro; caixa de ontem e de amanhã o aumenta: é a conversão de accruals em caixa.`,
      sym:[['b_1,\\,b_3','conversão de accruals do ano anterior e do seguinte'],['b_2','efeito do caixa corrente (negativo)'],['\\varepsilon','resíduo: erro de estimação dos accruals']], ex:`\\hat b=(${tx(b[0]*100,2)}\\%;\\,${tx(b[1],3)};\\,${tx(b[2],3)};\\,${tx(b[3],3)})`},
    {t:'Resíduos', d:'$\\varepsilon_t=\\Delta CG_t/A-\\widehat{\\Delta CG_t}/A$', cap:`Aplicam-se os coeficientes à Tomadora, ano a ano (anos 2 a 8). Para o ano 2, a regressão prevê ΔCG de R$ ${nf(prd[0]*A0,1)} mi e o observado foi ${DWC[0]}: resíduo de <b>${s2(eps[0])} p.p.</b> do ativo. Os sete resíduos vão de ${s2(Math.min(...eps))} a ${s2(Math.max(...eps))} p.p.: os accruals da Tomadora não se convertem em caixa como o setor prevê.`,
      sym:[['\\widehat{\\Delta CG}','ΔCG previsto pelos coeficientes do setor']], ex:`\\varepsilon_2=\\dfrac{${DWC[0]}}{1\\,000}-\\dfrac{${tx(prd[0]*A0,1)}}{1\\,000}=${tp(eps[0],2)}`},
    {t:'AQ e pares', d:'$AQ=\\sigma(\\varepsilon)$', cap:`O desvio-padrão dos resíduos de cada empresa mede a <b>qualidade dos accruals</b> (AQ): quanto maior, pior. A Tomadora tem <b>AQ de ${pp(AQ,2)}</b>; a mediana dos 30 pares é ${pp(q50,2)} (${nf(ratio,2)}×) e o P75, ${pp(q75,2)}. Ela está no percentil ${pct}, acima de ${below} dos 30 pares.`,
      sym:[['AQ','accrual quality: desvio-padrão do resíduo, em % do ativo'],['P50,\\,P75','mediana e terceiro quartil de AQ nos pares']], ex:`AQ=\\sqrt{\\dfrac{\\sum(\\varepsilon_t-\\bar\\varepsilon)^2}{6}}=${tp(AQ,2)}\\;(\\text{pares: }${tp(q50,2)})`, ms:5200},
    {t:'Leitura de crédito', d:'$PD\\uparrow$ se $AQ>P75$', cap:`Lucro com accruals de baixa qualidade é lucro menos previsível, e o credor paga por isso. Pela regra ilustrativa do Banco (não é do artigo), AQ acima do P75 multiplica a PD por ${nf(BANDS[2].m,2)}: de <b>${pp(E0.pd,2)} para ${pp(E1.pd,2)}</b>. Com AQ entre a mediana e o P75 seria ×${nf(BANDS[1].m,2)}; abaixo da mediana, a PD fica como está.`,
      sym:[['PD','probabilidade de inadimplência em 12 meses'],['m','multiplicador por faixa de AQ']], ex:`PD=${tp(PD0,2)}\\times${tx(BANDS[band].m,2)}=${tp(E1.pd,2)}`},
    {t:'Preço do risco', d:'$EL=PD\\times LGD\\times EAD$', cap:`Com EAD de R$ ${EAD} mi e LGD de ${pp(LGD,0)}, a perda esperada anual passa de R$ ${nf(E0.elr,2)} mi (${pp(E0.elp,2)}) para <b>R$ ${nf(E1.elr,2)} mi (${pp(E1.elp,2)})</b>. A diferença, R$ ${nf(E1.elr-E0.elr,2)} mi ao ano, ou ${nf((E1.elp-E0.elp)*10000,0)} pb, é o custo da má qualidade dos accruals: o Banco cobra spread maior, reduz o limite ou pede mais garantia.`,
      sym:[['EL','perda esperada'],['LGD','perda dado o default'],['EAD','exposição no default (R$ 400 mi)']], ex:`EL=${tp(E1.pd,2)}\\times${tp(LGD,0)}\\times${EAD}=${tx(E1.elr,2)}\\ (\\text{vs. }${tx(E0.elr,2)})`, ms:5400}
  ],
  fm:[
    {n:0, tex:'\\Delta CG_t=\\Delta CR_t+\\Delta Est_t-\\Delta Forn_t', lbl:'variação do capital de giro operacional (recebíveis, estoques, fornecedores)'},
    {n:1, tex:'\\dfrac{\\Delta CG_{it}}{A_{it}}=b_0+b_1\\dfrac{CFO_{i,t-1}}{A_{it}}+b_2\\dfrac{CFO_{it}}{A_{it}}+b_3\\dfrac{CFO_{i,t+1}}{A_{it}}+\\varepsilon_{it}', lbl:'regressão de Dechow e Dichev nos pares do setor', hot:[1,2]},
    {n:2, tex:'\\hat\\varepsilon_t=\\dfrac{\\Delta CG_t}{A}-\\Big(\\hat b_0+\\hat b_1\\dfrac{CFO_{t-1}}{A}+\\hat b_2\\dfrac{CFO_t}{A}+\\hat b_3\\dfrac{CFO_{t+1}}{A}\\Big)', lbl:'resíduo da Tomadora em cada ano'},
    {n:3, tex:'AQ=\\sigma(\\hat\\varepsilon)=\\sqrt{\\dfrac{1}{T-1}\\sum_t\\big(\\hat\\varepsilon_t-\\bar\\varepsilon\\big)^2}', lbl:'qualidade dos accruals: desvio-padrão do resíduo'},
    {n:4, tex:'PD^{aj}=PD_0\\cdot m(AQ),\\quad m=1;\\,1{,}25;\\,1{,}5', lbl:'PD ajustada por faixa de AQ (regra ilustrativa do Banco)'},
    {n:5, tex:'EL=PD\\times LGD\\times EAD', lbl:'perda esperada anual'},
    {n:5, tex:'\\Delta EL=(PD^{aj}-PD_0)\\times LGD\\times EAD', lbl:'custo da má qualidade dos accruals'}
  ],
  charts:[
    {name:'AQ dos pares × Tomadora', prov:'sim', note:`Os 30 pares são <b>sintéticos</b>, gerados com semente fixa a partir de um modelo em que o giro responde ao caixa de três anos mais um ruído de desvio próprio de cada firma; ilustram a mecânica, não retratam nenhum setor real. Cada classe tem 0,5 p.p. de AQ (rótulo = limite inferior). O AQ da Tomadora (${pp(AQ,2)}) usa os coeficientes estimados nesses pares: percentil ${pct}, acima do P75 (${pp(q75,2)}).`,
      fn: api => DL.C.bars({horiz:false, cats:counts.map((_,i)=>nf(i*bwid*100,1)), series:[{name:'Pares (n = 30)', vals:counts},{name:'Tomadora S.A.', vals:counts.map((_,i)=>i===bb?1:null), col:DL.SER[1]}], dec:0, yl:'nº de empresas', catHead:'AQ, limite inferior (p.p. do ativo)', ny:4, hl:[bb]})(api)},
    {name:'Perda esperada por faixa', prov:'calc', note:`Contas exatas do exemplo: EL = PD × LGD × EAD, com PD-base de ${pp(PD0,1)}, LGD ${pp(LGD,0)} e EAD R$ ${EAD} mi. Os multiplicadores de PD por faixa de AQ (1,00; 1,25; 1,50) são uma <b>regra ilustrativa do Banco</b>, não do artigo, e não foram calibrados em dados de inadimplência. A Tomadora cai na faixa AQ > P75.`,
      fn: api => DL.C.bars({horiz:false, cats:BANDS.map(x=>x.nm), series:[{name:'Perda esperada anual (R$ mi)', vals:ELB.map(e=>e.elr), colf:i=>i===band?DL.SER[1]:DL.SER[0]}], dec:2, catHead:'Faixa de AQ', yl:'R$ milhões por ano', ny:4, hl:[band]})(api)}
  ],
  cards:{
    oque:'Mede a qualidade do lucro de uma empresa pelo ajuste entre os accruals de capital de giro e os fluxos de caixa operacionais de t−1, t e t+1. O desvio-padrão do resíduo é a medida de qualidade (AQ): quanto maior, pior.',
    intuicao:'Venda a prazo é caixa adiado: se vira caixa no ano seguinte, o accrual foi bem estimado. Resíduos grandes e instáveis mostram que a empresa erra ou manipula o que vai receber.',
    quando:'Análise de crédito corporativo: triagem da qualidade do lucro do tomador antes de fixar PD, spread, limite e covenants. Também em estudos de contabilidade e na supervisão de demonstrações.',
    limite:'Exige série longa (aqui 9 anos de caixa, 7 de resíduo) e pares comparáveis; o resíduo mistura erro de estimação, choques reais e escolha contábil, e não distingue intenção. Empresas em crescimento ou reestruturação têm AQ pior sem fraude. O multiplicador de PD é regra ilustrativa, a calibrar com a base do Banco.',
    custo:'Baixo em computação (uma regressão por setor e o desvio-padrão por empresa). O esforço está em reunir demonstrações de fluxo de caixa de vários anos para tomador e pares, e em validar a regra de PD contra a inadimplência observada.'
  },
  refs:[
    {k:'paper', t:'Dechow, P. M.; Dichev, I. D. (2002). The Quality of Accruals and Earnings: The Role of Accrual Estimation Errors. The Accounting Review, 77(s-1), 35–59.', u:'https://doi.org/10.2308/accr.2002.77.s-1.35'}
  ],
  books:[['penman','Qualidade do lucro, accruals e a conversão de lucro em caixa'],['bessis','PD, LGD, EAD e a perda esperada de uma exposição de crédito']]
});
})();
