/* Provisão discricionária do banco — Beaver & Engel (JAE 1996); Ahmed, Takeda & Thomas (JAE 1999).
   Versão simplificada em dois estágios (não é a especificação exata dos artigos): (1) LLP/ativo em função do que a justifica
   (ΔNPL, baixas, crescimento da carteira) nos pares; o resíduo é a provisão discricionária; (2) o resíduo contra o lucro antes da provisão.
   Os 30 bancos são SINTÉTICOS (PRNG com semente fixa dentro do modelo); diagrama, fórmulas e gráficos usam os mesmos dados. */
(function(){
/* ---------- dados sintéticos e regressões ---------- */
const mulberry = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rnd = mulberry(52);
const gau = () => { const u = rnd() || 1e-9, v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const N = 30, peers = [];
for (let i = 0; i < N; i++) {
  const A = Math.round(Math.exp(Math.log(15000) + 0.5 * gau()));       // ativo, R$ milhões
  const x1 = 0.004 + 0.004 * gau();                                    // ΔNPL / A
  const x2 = Math.max(0.001, 0.008 + 0.003 * gau());                   // baixas (NCO) / A
  const x3 = 0.04 + 0.03 * gau();                                      // Δcarteira / A
  const ebp = 0.016 + 0.005 * gau();                                   // lucro antes da provisão / A
  peers.push({A, x1, x2, x3, ebp, llp: 0.0005 + 0.40 * x1 + 0.50 * x2 + 0.012 * x3 + 0.10 * (ebp - 0.016) + 0.0004 * gau()});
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
const b = ols(peers.map(p => [1, p.x1, p.x2, p.x3]), peers.map(p => p.llp));
const res = peers.map(p => p.llp - (b[0] + b[1] * p.x1 + b[2] * p.x2 + b[3] * p.x3));
const meanLLP = peers.reduce((s, p) => s + p.llp, 0) / N;
const r2a = 1 - res.reduce((s, r) => s + r * r, 0) / peers.reduce((s, p) => s + (p.llp - meanLLP) ** 2, 0);
const sm = ols(peers.map(p => [1, p.ebp]), res);                       // estágio 2: DLLP = s0 + s1·EBP/A
const fit2 = peers.map(p => sm[0] + sm[1] * p.ebp);
const r2b = 1 - res.reduce((s, r, i) => s + (r - fit2[i]) ** 2, 0) / res.reduce((s, r) => s + r * r, 0);

/* Banco (R$ milhões): dois anos */
const A0 = 20000;
const Y = [{ano:1, dnpl:60, nco:180, dcar:1000, ebp:520, llp:150}, {ano:2, dnpl:200, nco:300, dcar:200, ebp:240, llp:210}].map(y => {
  const x1 = y.dnpl / A0, x2 = y.nco / A0, x3 = y.dcar / A0, nd = b[0] + b[1] * x1 + b[2] * x2 + b[3] * x3;
  return Object.assign(y, {x1, x2, x3, e: y.ebp / A0, l: y.llp / A0, nd, ndR: nd * A0, dl: y.llp / A0 - nd, dlR: y.llp - nd * A0, lair: y.ebp - y.llp, lair0: y.ebp - nd * A0, pr: sm[0] + sm[1] * y.ebp / A0});
});
const Y1 = Y[0], Y2 = Y[1];
const swR = Y1.lair - Y2.lair, sw0 = Y1.lair0 - Y2.lair0;
const below = res.filter(r => r < Y1.dl).length;
const lmin = Math.min(...peers.map(p => p.llp)), lmax = Math.max(...peers.map(p => p.llp));
const meanE = peers.reduce((s, p) => s + p.ebp, 0) / N;
const lo = Math.floor(Math.min(...res) / 0.0003), hi = Math.ceil(Math.max(...res, Y1.dl) / 0.0003), nb = hi - lo;
const counts = Array(nb).fill(0); res.forEach(r => counts[Math.min(nb - 1, Math.floor(r / 0.0003) - lo)]++);
const bb = Math.min(nb - 1, Math.floor(Y1.dl / 0.0003) - lo);

/* formatação pt-BR */
const mn = '−';
const fx = (v, d = 1) => v.toFixed(d).replace('.', ',').replace('-', mn);
const nf = (v, d = 1) => { const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (v < 0 ? mn : '') + p[0] + (p[1] ? ',' + p[1] : ''); };
const pp = (v, d = 3) => nf(v * 100, d) + '%';
const sg = (v, d = 1) => (v >= 0 ? '+' : mn) + nf(Math.abs(v), d);
const sp = (v, d = 3) => (v >= 0 ? '+' : mn) + nf(Math.abs(v * 100), d) + '%';
const tx = (v, d = 1) => nf(v, d).replace(/\./g, '\\,').replace(',', '{,}').replace('−', '-');
const tp = (v, d = 3) => tx(v * 100, d) + '\\%';
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];

DL.model({
  id:'llp', name:'Provisão discricionária', full:'Provisão para perdas de crédito: parte não discricionária, resíduo e alisamento de resultado', year:1996,
  authors:'William H. Beaver & Ellen E. Engel', venue:'Journal of Accounting and Economics',
  fam:'cont', tipo:'det', apps:['banco','supervisao'],
  summary:`A provisão mistura perda esperada e escolha. Regredida nos pares contra inadimplência, baixas e crescimento, o resíduo é discricionário; se sobe com o lucro, é alisamento. O Banco provisionou ${sg(Y1.dlR)} mi a mais.`,
  diaTitle:'lucro antes da provisão → pares → regressão → provisão normal → resíduo → alisamento',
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
    /* ---------- 1. lucro antes da provisão ---------- */
    g += D.plate({x:18,y:18,w:300,h:200,label:'BANCO · ANO 1 · R$ MI',tw:170,s:0,n:0,hot:[0]});
    const base = 158, k = 96 / Y1.ebp;
    g += ln(30,base,230,base,0);
    g += rc(40,base-Y1.ebp*k,46,Y1.ebp*k,0,HUE[0],.8) + rc(104,base-Y1.ebp*k,46,Y1.llp*k,0,HUE[4],.8) + rc(168,base-Y1.lair*k,46,Y1.lair*k,0,HUE[0],.45);
    [[63,Y1.ebp,Y1.ebp,'EBP'],[127,Y1.ebp,Y1.llp,'LLP'],[191,Y1.lair,Y1.lair,'LAIR']].forEach(([x,top,v,nm])=>{ g += T(x,base-top*k-5,String(v),0,{c:'tmb'}) + T(x,base+14,nm,0,{c:'t2'}); });
    g += L(236,80,'EBP / A',0,{c:'t2'}) + L(236,96,pp(Y1.e,2),0,{c:'tmb'}) + L(236,122,'LLP / A',0,{c:'t2'}) + L(236,138,pp(Y1.l,2),0,{c:'tmb'});
    g += D.box({x:34,y:182,w:268,h:28,t:'LAIR = '+Y1.ebp+' − '+Y1.llp+' = '+Y1.lair,s:0,n:0,badge:false,fs:12.5});
    g += D.edge([[318,116],[330,116]],{s:1,n:1,flow:false});
    g += B(18,18,0);
    /* ---------- 2. amostra de bancos ---------- */
    g += D.plate({x:330,y:18,w:300,h:200,label:'BANCOS DO SETOR · n = 30 (sim.)',tw:230,s:1,n:1,hot:[1]});
    g += D.grid({x:352,y:56,rows:5,cols:6,cell:24,gap:3,s:1,n:1,vals:(i,j)=>(peers[i*6+j].llp-lmin)/(lmax-lmin)});
    g += L(540,76,'LLP / A médio',1,{c:'t2'}) + L(540,94,pp(meanLLP,2),1,{c:'tmb',size:13});
    g += L(540,122,'mínimo '+pp(lmin,2),1,{c:'t2'}) + L(540,138,'máximo '+pp(lmax,2),1,{c:'t2'});
    g += L(540,166,'cor mais forte =',1,{c:'t2'}) + L(540,182,'provisão maior',1,{c:'t2'});
    g += T(480,206,'LLP/ativo de cada banco · mesmo ano',1,{c:'t2',size:10});
    g += D.edge([[630,116],[644,116]],{s:2,n:2,flow:false});
    g += B(330,18,1);
    /* ---------- 3. regressão ---------- */
    g += D.plate({x:644,y:18,w:300,h:200,label:'REGRESSÃO · NÃO DISCRICIONÁRIA',tw:238,s:2,n:2,hot:[2]});
    [['ΔNPL / A',b[1],3],['NCO / A',b[2],3],['ΔCARTEIRA / A',b[3],4]].forEach(([nm,v,d],i)=>{ const y = 48+i*34;
      g += D.box({x:658,y,w:100,h:28,t:nm,s:2,n:2,badge:false,fs:11.5}) + D.op({x:774,y:y+14,r:10,t:'×',s:2,n:2,fs:13}) + D.box({x:792,y,w:136,h:28,t:'β'+['₁','₂','₃'][i]+' = '+nf(v,d),s:2,n:2,badge:false,c:'soft',fs:12});
      g += D.edge([[758,y+14],[764,y+14]],{s:2,n:2,flow:false}); });
    g += D.op({x:774,y:164,r:10,t:'+',s:2,n:2,fs:13}) + D.box({x:792,y:150,w:136,h:28,t:'α = '+pp(b[0],3),s:2,n:2,badge:false,c:'soft',fs:12});
    g += L(658,168,'intercepto',2,{c:'t2'});
    g += T(794,198,'OLS em 30 bancos · R² = '+nf(r2a,2),2,{c:'t2',size:10});
    g += D.edge([[794,218],[794,226],[168,226],[168,234]],{s:3,n:3});
    g += B(644,18,2);
    /* ---------- 4. ajuste ao Banco ---------- */
    g += D.plate({x:18,y:234,w:300,h:196,label:'NORMAL PARA O BANCO · ANO 1',tw:226,s:3,n:3,hot:[3]});
    ['variável','valor','coef.','contrib.'].forEach((h,i)=>{ const xs = [34,180,226,310]; g += T(xs[i],262,h,3,{c:'tmb',a:i==0?'start':(i==2?'middle':'end'),size:10}); });
    const rowsA = [['ΔNPL / A',Y1.x1,b[1],b[1]*Y1.x1,3],['NCO / A',Y1.x2,b[2],b[2]*Y1.x2,3],['ΔCARTEIRA / A',Y1.x3,b[3],b[3]*Y1.x3,4],['intercepto',null,null,b[0],3]];
    rowsA.forEach(([nm,x,c,v,d],i)=>{ const y = 282+i*19;
      g += L(34,y,nm,3,{c:'t2'}) + (x!=null?Rr(180,y,pp(x,2),3,{c:'t2'}) + T(226,y,nf(c,d),3,{c:'t2'}):'') + Rr(310,y,pp(v,3),3,{c:'tm'}); });
    g += ln(34,350,306,350,3);
    g += L(34,366,'NDLLP / A',3,{c:'tmb'}) + Rr(310,366,pp(Y1.nd,3),3,{c:'tmb'});
    g += D.box({x:34,y:378,w:268,h:38,t:'NDLLP = R$ '+nf(Y1.ndR,1)+' mi',sub:pp(Y1.nd,3)+' × '+nf(A0,0)+' de ativo',s:3,n:3,badge:false,c:'gold',fs:13,fs2:10});
    g += D.edge([[318,332],[330,332]],{s:4,n:4,flow:false});
    g += B(18,234,3);
    /* ---------- 5. resíduo ---------- */
    g += D.plate({x:330,y:234,w:300,h:196,label:'RESÍDUO · DLLP',tw:130,s:4,n:4,hot:[4]});
    g += T(480,262,'DLLP = '+pp(Y1.l,3)+' − '+pp(Y1.nd,3)+' = '+sp(Y1.dl),4,{c:'tmb',size:11});
    const hx = 352, hy = 282, hw = 256, hh = 80, hg = 2, bw = (hw - hg * (nb - 1)) / nb, bcx = hx + bb * (bw + hg) + bw / 2;
    g += D.bars({x:hx,y:hy,w:hw,h:hh,vals:counts,max:Math.max(...counts)+1,gap:hg,s:4,n:4,op:.7});
    for (let v = lo; v <= hi; v += 3) g += T(hx+(v-lo)*(bw+hg)-hg/2,hy+hh+14,(v<0?mn:v>0?'+':'')+nf(Math.abs(v*0.03),2).replace(/,00$/,',0'),4,{c:'t2',size:10});
    g += D.call({x:bcx,y:hy+hh-6,tx:bcx+8,ty:hy-6,t:'Banco '+sp(Y1.dl),a:'end',s:4,n:4,hot:[4]});
    g += L(346,404,'em R$: '+sg(Y1.dlR)+' mi de provisão a mais que a normal',4,{c:'t2',size:10});
    g += L(346,420,'acima de '+below+' dos 30 bancos (resíduo em p.p.)',4,{c:'tmb',size:10});
    g += D.edge([[630,332],[644,332]],{s:5,n:5,flow:false});
    g += B(330,234,4);
    /* ---------- 6. alisamento ---------- */
    g += D.plate({x:644,y:234,w:300,h:196,label:'ALISAMENTO · DLLP × EBP',tw:208,s:5,n:5,hot:[5]});
    const sx0 = 676, sx1 = 926, sy0 = 262, sy1 = 384, xa = 0.4, xb = 2.8, ya = -0.19, yb = 0.14;
    const px = e=>sx0+(e*100-xa)/(xb-xa)*(sx1-sx0), py = d=>sy0+(yb-d*100)/(yb-ya)*(sy1-sy0);
    g += ln(sx0,sy1,sx1,sy1,5) + ln(sx0,sy0,sx0,sy1,5) + ln(sx0,py(0),sx1,py(0),5,'3 3');
    [1,2].forEach(v=>{ g += T(px(v/100),sy1+13,v+'%',5,{c:'t2',size:10}); });
    g += Rr(sx0-4,py(0)+4,'0',5,{c:'t2',size:10});
    peers.forEach((p,i)=>{ g += `<circle cx="${px(p.ebp).toFixed(1)}" cy="${py(res[i]).toFixed(1)}" r="3" fill="${HUE[5]}" fill-opacity=".65" ${D.dat({s:5,n:5,hot:[5]})}/>`; });
    g += D.curve(`M${px(.005).toFixed(1)} ${py(sm[0]+sm[1]*.005).toFixed(1)} L${px(.027).toFixed(1)} ${py(sm[0]+sm[1]*.027).toFixed(1)}`,{s:5,n:5,hot:[5],col:'#6f7f90',w:1.8});
    Y.forEach(y=>{ g += `<circle cx="${px(y.e).toFixed(1)}" cy="${py(y.dl).toFixed(1)}" r="5.2" fill="${HUE[4]}" stroke="#fff" stroke-width="1.4" ${D.dat({s:5,n:5,hot:[5]})}/>` + L(px(y.e)+(y.ano==1?-34:9),py(y.dl)+(y.ano==1?-8:4),'ano '+y.ano,5,{c:'tmb',size:10}); });
    g += Rr(926,sy1+13,'EBP / ativo',5,{c:'t2',size:10});
    g += L(662,262-4,'DLLP / A (p.p.)',5,{c:'t2',size:10});
    g += T(794,419,'DLLP = '+fx(sm[0]*100,3)+' + '+fx(sm[1],3)+' · EBP/A (p.p.) · R² '+nf(r2b,2),5,{c:'t2',size:10});
    g += D.edge([[794,430],[794,438],[324,438],[324,446]],{s:6,n:6});
    g += B(644,234,5);
    /* ---------- 7. dois anos ---------- */
    g += D.plate({x:18,y:446,w:612,h:144,label:'DOIS ANOS · LAIR REPORTADO × SEM O DISCRICIONÁRIO',tw:400,s:6,n:6,hot:[6]});
    const cx = [34,140,198,258,322,410,512], hd = ['ano','EBP','LLP','NDLLP','DLLP','LAIR rep.','LAIR sem DLLP'];
    hd.forEach((h,i)=>{ g += T(cx[i],474,h,6,{c:'tmb',a:i?'middle':'start',size:10}); });
    g += ln(30,481,614,481,6);
    Y.forEach((y,i)=>{ const yy = 500+i*19;
      g += L(cx[0],yy,'ano '+y.ano+(i?' (lucro fraco)':' (lucro forte)'),6,{c:'t2'}) + T(cx[1],yy,String(y.ebp),6,{c:'t2'}) + T(cx[2],yy,String(y.llp),6,{c:'t2'}) + T(cx[3],yy,nf(y.ndR,1),6,{c:'t2'}) + T(cx[4],yy,sg(y.dlR),6,{c:'tmb'}) + T(cx[5],yy,String(y.lair),6,{c:'tmb'}) + T(cx[6],yy,nf(y.lair0,1),6,{c:'t2'}); });
    g += ln(30,528,614,528,6);
    g += L(cx[0],545,'oscilação ano 1 − ano 2',6,{c:'t2'}) + T(cx[5],545,String(swR),6,{c:'tmb'}) + T(cx[6],545,nf(sw0,1),6,{c:'tmb'});
    g += L(34,568,'provisão a mais no ano forte e a menos no fraco: o lucro reportado oscila '+nf(sw0-swR,1)+' menos ('+nf((sw0-swR)/sw0*100,0)+'%)',6,{c:'t2',size:10});
    g += B(18,446,6);
    /* ---------- legenda ---------- */
    g += D.plate({x:644,y:446,w:300,h:144,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    g += L(660,478,'EBP  lucro antes da provisão',0,{c:'t2'}) + L(660,494,'LLP  provisão para perdas de crédito',0,{c:'t2'}) + L(660,510,'NDLLP  parte não discricionária (normal)',0,{c:'t2'}) + L(660,526,'DLLP  parte discricionária (resíduo)',0,{c:'t2'});
    g += `<circle cx="668" cy="544" r="4.5" fill="${HUE[5]}" fill-opacity=".7" ${D.dat({s:0,n:0,hot:[]})}/>` + L(678,548,'banco do setor',0,{c:'t2'}) + `<circle cx="772" cy="544" r="4.5" fill="${HUE[4]}" ${D.dat({s:0,n:0,hot:[]})}/>` + L(782,548,'Banco do exemplo',0,{c:'t2'});
    g += L(660,570,'Os 30 bancos são sintéticos (PRNG, semente fixa).',0,{c:'t2',size:10}) + L(660,583,'Valores em R$ milhões; Banco fictício.',0,{c:'t2',size:10});
    return g;
  },
  steps:[
    {t:'Provisão e lucro', d:'$LAIR=EBP-LLP$', cap:`O Banco tem ativo de R$ ${nf(A0,0)} mi. No ano 1 o <b>lucro antes da provisão (EBP) é R$ ${Y1.ebp} mi</b> e a despesa de provisão para perdas de crédito (LLP, <i>loan loss provision</i>) é R$ ${Y1.llp} mi (${pp(Y1.l,2)} do ativo), o que deixa o LAIR em R$ ${Y1.lair} mi. A provisão é a despesa mais discricionária do banco: mistura perda esperada com a escolha de quando reconhecê-la, e Beaver e Engel (1996) separam as duas partes.`,
      sym:[['EBP','lucro antes da provisão e dos impostos'],['LLP','despesa de provisão para perdas de crédito'],['LAIR','lucro antes do imposto']], ex:`LAIR=${Y1.ebp}-${Y1.llp}=${Y1.lair};\\;\\dfrac{LLP}{A}=\\dfrac{${Y1.llp}}{20\\,000}=${tp(Y1.l,2)}`},
    {t:'Bancos do setor', d:'$LLP_i/A_i$', cap:`Para saber o que seria normal, observam-se <b>30 bancos do mesmo ano</b> (dados sintéticos, gerados com semente fixa). Cada um traz a LLP sobre o ativo, que vai de ${pp(lmin,2)} a ${pp(lmax,2)}, com média de ${pp(meanLLP,2)}. Parte da diferença é risco (inadimplência, baixas, crescimento); o resto é escolha.`,
      sym:[['i','banco do setor (i = 1, …, 30)'],['A_i','ativo total do banco i']], ex:`\\overline{LLP/A}=${tp(meanLLP,2)}\\;(n=30)`},
    {t:'Regressão', d:'OLS nos 30 bancos', cap:`Regride-se a LLP/ativo nos três fatores que a justificam: variação dos créditos problemáticos (ΔNPL), baixas (NCO) e crescimento da carteira. Resultado: intercepto α = ${pp(b[0],3)}, β₁ = ${nf(b[1],3)}, β₂ = ${nf(b[2],3)} e β₃ = ${nf(b[3],4)}, com R² = ${nf(r2a,2)}. Cada R$ 1 de baixa pede perto de R$ 0,47 de provisão. É uma versão simplificada, não a especificação exata dos artigos.`,
      sym:[['\\Delta NPL','variação dos créditos problemáticos'],['NCO','baixas líquidas de recuperações (net charge-offs)'],['\\beta_1,\\beta_2,\\beta_3','coeficientes do setor (OLS)']], ex:`\\hat\\beta=(${tx(b[1],3)};\\ ${tx(b[2],3)};\\ ${tx(b[3],4)});\\ \\alpha=${tp(b[0],3)}`},
    {t:'Provisão normal', d:'$NDLLP$ do Banco', cap:`Aplicam-se os coeficientes ao Banco no ano 1: ΔNPL/A = ${pp(Y1.x1,2)}, NCO/A = ${pp(Y1.x2,2)} e ΔCarteira/A = ${pp(Y1.x3,2)}. A <b>provisão não discricionária</b> (NDLLP) é ${pp(Y1.nd,3)} do ativo, ou <b>R$ ${nf(Y1.ndR,1)} mi</b>: o que a inadimplência, as baixas e o crescimento do Banco justificam, pela regra do setor.`,
      sym:[['NDLLP','provisão não discricionária (nondiscretionary)']], ex:`NDLLP=${tp(b[0],3)}+${tx(b[1],3)}(${tp(Y1.x1,2)})+${tx(b[2],3)}(${tp(Y1.x2,2)})+${tx(b[3],4)}(${tp(Y1.x3,2)})=${tp(Y1.nd,3)}`},
    {t:'Resíduo (DLLP)', d:'$DLLP=LLP/A-NDLLP$', cap:`O que o setor não explica é discricionário (DLLP): ${pp(Y1.l,3)} − ${pp(Y1.nd,3)} = <b>${sp(Y1.dl)}</b> do ativo, ou <b>R$ ${sg(Y1.dlR)} mi</b>. O Banco provisionou mais do que o normal. Entre os 30 pares, ${below} ficam abaixo dele no resíduo; o desvio-padrão do resíduo dos pares é ${pp(Math.sqrt(res.reduce((s,r)=>s+r*r,0)/N),3)}.`,
      sym:[['DLLP','provisão discricionária (resíduo da regressão)']], ex:`DLLP=${tp(Y1.l,3)}-${tp(Y1.nd,3)}=${tp(Y1.dl,3)}\\;\\to\\;R\\$\\,${tx(Y1.dlR,1)}\\ \\text{mi}`},
    {t:'Alisamento', d:'$DLLP=\\gamma_0+\\gamma_1\\dfrac{EBP}{A}$', cap:`O segundo estágio regride o resíduo no lucro antes da provisão: γ₁ = ${nf(sm[1],3)} (R² ${nf(r2b,2)}). Bancos com mais lucro provisionam a mais, e com menos lucro a menos: <b>alisamento de resultado</b> (<i>income smoothing</i>). Para o EBP/A de ${pp(Y1.e,2)} do Banco, o modelo prevê DLLP de ${sp(Y1.pr)}; o observado foi ${sp(Y1.dl)}. Ahmed, Takeda e Thomas (1999) examinam gestão de resultado, de capital e sinalização nas provisões.`,
      sym:[['\\gamma_1','sensibilidade da DLLP ao lucro (alisamento se > 0)']], ex:`\\widehat{DLLP}=${tp(sm[0],3)}+${tx(sm[1],3)}\\times${tp(Y1.e,2)}=${tp(Y1.pr,3)}`, ms:5200},
    {t:'Leitura de supervisão', d:'$LAIR^{s/DLLP}$', cap:`No ano 2 o lucro cai (EBP R$ ${Y2.ebp} mi) e a inadimplência sobe: o NDLLP vai a ${nf(Y2.ndR,1)}, mas o Banco provisiona só ${Y2.llp}, DLLP de <b>${sg(Y2.dlR)} mi</b>. O LAIR reportado cai de ${Y1.lair} a ${Y2.lair} (−${swR}); sem a parte discricionária, cairia de ${nf(Y1.lair0,1)} a ${nf(Y2.lair0,1)} (−${nf(sw0,1)}). A supervisão deve olhar a oscilação mascarada, não só o lucro: o alisamento esconde o ciclo do risco.`,
      sym:[['LAIR^{s/DLLP}','lucro antes do imposto sem a provisão discricionária']], ex:`LAIR^{s/DLLP}=${Y1.ebp}-${tx(Y1.ndR,1)}=${tx(Y1.lair0,1)};\\ \\ ${Y2.ebp}-${tx(Y2.ndR,1)}=${tx(Y2.lair0,1)}`, ms:5600}
  ],
  fm:[
    {n:0, tex:'LAIR_t=EBP_t-LLP_t', lbl:'lucro antes do imposto: provisão é a despesa em disputa'},
    {n:1, tex:'\\dfrac{LLP_{it}}{A_{i,t-1}}', lbl:'provisão por unidade de ativo, para cada banco do setor'},
    {n:2, tex:'\\dfrac{LLP_{it}}{A_{it}}=\\alpha+\\beta_1\\dfrac{\\Delta NPL_{it}}{A_{it}}+\\beta_2\\dfrac{NCO_{it}}{A_{it}}+\\beta_3\\dfrac{\\Delta Cart_{it}}{A_{it}}+\\varepsilon_{it}', lbl:'regressão OLS nos pares do setor e ano', hot:[2,4]},
    {n:3, tex:'NDLLP_t=\\hat\\alpha+\\hat\\beta_1\\dfrac{\\Delta NPL_t}{A_t}+\\hat\\beta_2\\dfrac{NCO_t}{A_t}+\\hat\\beta_3\\dfrac{\\Delta Cart_t}{A_t}', lbl:'provisão normal do Banco'},
    {n:4, tex:'DLLP_t=\\dfrac{LLP_t}{A_t}-NDLLP_t', lbl:'provisão discricionária: o resíduo'},
    {n:5, tex:'DLLP_{it}=\\gamma_0+\\gamma_1\\dfrac{EBP_{it}}{A_{it}}+u_{it}', lbl:'estágio 2: γ₁ > 0 indica alisamento de resultado'},
    {n:6, tex:'LAIR^{s/DLLP}_t=EBP_t-NDLLP_t\\cdot A_t', lbl:'lucro sem o componente discricionário'},
    {n:6, tex:'\\Delta=LAIR_{1}-LAIR_{2}', lbl:'oscilação do lucro: reportado × sem discricionário'}
  ],
  charts:[
    {name:'DLLP × lucro (EBP)', prov:'sim', note:`Os 30 bancos são <b>sintéticos</b>, gerados com semente fixa a partir de um modelo em que a provisão tem parte ligada ao risco e uma parte de alisamento (${nf(sm[1],3)} estimado), mais ruído; ilustram a mecânica, não retratam nenhum banco real. Cada ponto cinza é um banco (resíduo da regressão de 1º estágio contra o EBP/ativo); a reta é o 2º estágio (R² ${nf(r2b,2)}). Os pontos grandes são o Banco: ano 1 (${sp(Y1.dl)}, lucro forte) e ano 2 (${sp(Y2.dl)}, lucro fraco).`,
      fn: api => DL.C.lines({series:[{name:'estágio 2 (alisamento)', pts:[[0.5,(sm[0]+sm[1]*.005)*100],[2.7,(sm[0]+sm[1]*.027)*100]], col:DL.SER[0], dash:[5,4]}],
        xmin:.4, xmax:2.8, ymin:-.16, ymax:.14, xt:[.5,1,1.5,2,2.5], yt:[-.1,0,.1], xf:v=>nf(v,1)+'%', yf:v=>nf(v,2), tf:v=>nf(v,3)+' p.p.', xl:'lucro antes da provisão / ativo', yl:'DLLP / ativo (p.p.)',
        points:peers.map((p,i)=>({x:p.ebp*100, y:res[i]*100, col:'#8a96a3', r:3.4})).concat([{x:Y1.e*100,y:Y1.dl*100,col:DL.SER[1],r:6,label:'Banco ano 1 '+sp(Y1.dl),dx:-10,dy:-10,align:'right'},{x:Y2.e*100,y:Y2.dl*100,col:DL.SER[1],r:6,label:'Banco ano 2 '+sp(Y2.dl),dx:10,dy:14}])})(api)},
    {name:'LAIR: reportado × sem DLLP', prov:'calc', note:`Contas exatas do exemplo (R$ milhões). Reportado: EBP − LLP (${Y1.lair} e ${Y2.lair}). Sem o discricionário: EBP − NDLLP, com o NDLLP da regressão dos pares sintéticos (${nf(Y1.lair0,1)} e ${nf(Y2.lair0,1)}). A provisão discricionária de ${sg(Y1.dlR)} no ano forte e ${sg(Y2.dlR)} no ano fraco encolhe a oscilação do lucro de ${nf(sw0,1)} para ${swR}.`,
      fn: api => DL.C.bars({horiz:false, cats:['Ano 1 (lucro forte)','Ano 2 (lucro fraco)'], series:[{name:'LAIR reportado', vals:[Y1.lair,Y2.lair]},{name:'LAIR sem a DLLP', vals:[Y1.lair0,Y2.lair0]}], dec:1, catHead:'Ano', yl:'R$ milhões', ny:4, labelAll:true})(api)}
  ],
  cards:{
    oque:'Separa a provisão do banco em parte <b>não discricionária</b>, explicada por inadimplência, baixas e crescimento da carteira nos pares, e parte <b>discricionária</b>, o resíduo, que depois se confronta com o lucro para testar alisamento.',
    intuicao:'A provisão é o colchão que o banco monta quando está bem e usa quando está mal. Se ela sobe com o lucro, parte dela não vem do risco, e sim da vontade de suavizar o resultado.',
    quando:'Análise de qualidade do lucro de bancos, supervisão bancária e auditoria; também no crédito a bancos e cooperativas. Para tomadores não financeiros, o análogo são os accruals discricionários (Jones modificado).',
    limite:'Versão simplificada, não a especificação exata dos artigos. O resíduo mistura escolha e erro do modelo: fatores omitidos (garantias, setor da carteira) aparecem como discricionários. Com poucos pares a estimativa é instável, e provisionar a mais pode ser prudência legítima.',
    custo:'Baixo em computação (duas regressões por ano). O custo está em dados comparáveis de dezenas de bancos (NPL, baixas, carteira, lucro) e em tratar mudanças de norma contábil, que alteram o nível da provisão sem mudar o risco.'
  },
  refs:[
    {k:'paper', t:'Beaver, W. H.; Engel, E. E. (1996). Discretionary Behavior with Respect to Allowances for Loan Losses and the Behavior of Security Prices. Journal of Accounting and Economics, 22(1–3), 177–206.', u:'https://doi.org/10.1016/S0165-4101(96)00428-4'},
    {k:'paper', t:'Ahmed, A. S.; Takeda, C.; Thomas, S. (1999). Bank Loan Loss Provisions: A Reexamination of Capital Management, Earnings Management and Signaling Effects. Journal of Accounting and Economics, 28(1), 1–25.', u:'https://doi.org/10.1016/S0165-4101(99)00017-8'}
  ],
  books:[['penman','Qualidade do lucro, accruals e análise das demonstrações'],['bessis','Perda esperada e provisionamento no risco de crédito bancário']]
});
})();
