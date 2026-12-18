/* Value relevance — Collins, Maydew & Weiss (JAE 1997): preço = a + b·LPA + c·VPA; o R² do lucro, do patrimônio líquido e dos dois juntos,
   e o R² incremental. Exemplo: o preço das ações de bancos, a provisão por ação e o patrimônio contábil como sinais de risco.
   Os 80 bancos são SINTÉTICOS (PRNG com semente fixa dentro do modelo); o gerador usa P = 2 + 5,5·LPA + 0,55·VPA − 10·provisão + ruído,
   e esses pesos são parâmetros do gerador, não achados do artigo. Banco e números fictícios. */
(function(){
/* ---------- dados sintéticos e regressões ---------- */
const mulberry = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rnd = mulberry(61);
const gau = () => { const u = rnd() || 1e-9, v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const N = 80, bk = [];
for (let i = 0; i < N; i++) {
  const bv = 15 * Math.exp(0.30 * gau()), eps = (0.12 + 0.04 * gau()) * bv, llp = bv * Math.max(0.002, 0.015 + 0.008 * gau());
  const p = 2.0 + 5.5 * eps + 0.55 * bv - 10 * llp + 2.0 * gau();
  bk.push({bv, eps, llp, p});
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
const yv = bk.map(o => o.p), ym = yv.reduce((s, v) => s + v, 0) / N, sst = yv.reduce((s, v) => s + (v - ym) ** 2, 0);
function fit(cols) {
  const X = bk.map(o => [1, ...cols.map(c => o[c])]), b = ols(X, yv);
  const pr = X.map(r => r.reduce((s, v, i) => s + v * b[i], 0));
  return {b, pr, r2: 1 - pr.reduce((s, v, i) => s + (yv[i] - v) ** 2, 0) / sst};
}
const ME = fit(['eps']), MB = fit(['bv']), MEB = fit(['eps', 'bv']), MP = fit(['eps', 'bv', 'llp']);
const R2E = ME.r2, R2B = MB.r2, R2EB = MEB.r2, R2P = MP.r2;
const incE = R2EB - R2B, incB = R2EB - R2E, comum = R2E + R2B - R2EB, naoExp = 1 - R2EB;
const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
const mE = mean(bk.map(o => o.eps)), mB = mean(bk.map(o => o.bv)), mL = mean(bk.map(o => o.llp)), mP = ym;
const corr = (() => { const a = bk.map(o => o.eps), b = bk.map(o => o.bv), ma = mean(a), mb = mean(b);
  return a.reduce((s, v, i) => s + (v - ma) * (b[i] - mb), 0) / Math.sqrt(a.reduce((s, v) => s + (v - ma) ** 2, 0) * b.reduce((s, v) => s + (v - mb) ** 2, 0)); })();
/* Banco (R$ por ação; ações em milhões) */
const EPS_B = 2.19, BV_B = 18.50, LL_B = 0.55, LL_B0 = 0.30, PX = 19.50, SHS = 400;
const pb = MP.b, fitB = l => pb[0] + pb[1] * EPS_B + pb[2] * BV_B + pb[3] * l;
const P1 = fitB(LL_B), P0 = fitB(LL_B0), dP = P1 - P0, dPpct = dP / P0;
const cont = [pb[0], pb[1] * EPS_B, pb[2] * BV_B, pb[3] * LL_B];

/* formatação pt-BR */
const mn = '−';
const nf = (v, d = 1) => { const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (v < 0 && +a !== 0 ? mn : '') + p[0] + (p[1] ? ',' + p[1] : ''); };
const pp = (v, d = 2) => nf(v * 100, d) + '%';
const sg = (v, d = 2) => (v >= 0 ? '+' : mn) + nf(Math.abs(v), d);
const tx = (v, d = 1) => nf(v, d).replace(',', '{,}').replace(/\./g, '\\,').replace('−', '-');
const tp = (v, d = 2) => tx(v * 100, d) + '\\%';
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];

DL.model({
  id:'value_relevance', name:'Value relevance', full:'Preço = a + b·LPA + c·VPA: quanto do preço o lucro e o patrimônio explicam', year:1997,
  authors:'Daniel W. Collins, Edward L. Maydew & Ira S. Weiss', venue:'Journal of Accounting and Economics',
  fam:'cont', tipo:'emp', apps:['banco'],
  summary:`Em ${N} bancos sintéticos, lucro e patrimônio juntos explicam ${pp(R2EB,0)} do preço (R² ${nf(R2EB,2)}); a provisão por ação acrescenta ${nf((R2P-R2EB)*100,1)} p.p. Para o Banco, a provisão de ${nf(LL_B,2)} por ação reduz o preço ajustado em ${pp(-dPpct,1)}.`,
  diaTitle:'preço, LPA, VPA e provisão → regressões separadas e conjunta → R² incremental → preço ajustado do Banco → custo da provisão',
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
    /* ---------- 1. dados ---------- */
    g += D.plate({x:18,y:18,w:300,h:200,label:'BANCOS · R$ POR AÇÃO',tw:176,s:0,n:0,hot:[0]});
    g += Rr(214,46,'80 bancos',0,{c:'tmb',size:10}) + Rr(304,46,'Banco',0,{c:'tmb',size:10}) + ln(28,52,306,52,0);
    [['preço (P)',nf(mP,2),nf(PX,2)],['lucro por ação (LPA)',nf(mE,2),nf(EPS_B,2)],['patrimônio por ação (VPA)',nf(mB,2),nf(BV_B,2)],['provisão por ação',nf(mL,2),nf(LL_B,2)]].forEach(([a,u,v],i)=>{
      g += L(30,72+i*19,a,0,{c:'t2'}) + Rr(214,72+i*19,u,0) + Rr(304,72+i*19,v,0,{c:'tmb'}); });
    g += ln(28,150,306,150,0);
    g += L(30,168,'correlação LPA × VPA: r = '+nf(corr,2),0,{c:'tmb'});
    g += L(30,185,'P/VPA médio '+nf(mP/mB,2)+' · Banco '+nf(PX/BV_B,2),0,{c:'t2',size:10});
    g += L(30,203,'média de 80 bancos sintéticos (semente fixa)',0,{c:'t2',size:10});
    g += D.edge([[318,118],[330,118]],{s:1,n:1,flow:false});
    g += B(18,18,0);
    /* ---------- 2. regressões simples ---------- */
    g += D.plate({x:330,y:18,w:300,h:200,label:'CADA UM SOZINHO',tw:130,s:1,n:1,hot:[1]});
    [['P = a + b·LPA',R2E,'a = '+nf(ME.b[0],2)+' · b = '+nf(ME.b[1],2),HUE[0]],['P = a + c·VPA',R2B,'a = '+nf(MB.b[0],2)+' · c = '+nf(MB.b[1],2),HUE[2]]].forEach(([nm,r2,cf,c],i)=>{ const y0 = 46+i*76;
      g += L(346,y0+8,nm,1,{c:'tmb'}) + Rr(616,y0+8,'R² = '+nf(r2,2),1,{c:'tmb'}) + rc(346,y0+16,268,16,1,'#dfe5ec',.9,[1]) + rc(346,y0+16,268*r2,16,1,c,.85) + L(346,y0+50,cf,1,{c:'t2',size:10}); });
    g += L(346,202,'R² = parte da variância do preço explicada',1,{c:'t2',size:10});
    g += D.edge([[630,118],[644,118]],{s:2,n:2,flow:false});
    g += B(330,18,1);
    /* ---------- 3. regressão conjunta ---------- */
    g += D.plate({x:644,y:18,w:300,h:200,label:'LPA + VPA · AJUSTADO × OBSERVADO',tw:262,s:2,n:2,hot:[2]});
    const lo = Math.floor(Math.min(...yv, ...MEB.pr)) - 1, hi = Math.ceil(Math.max(...yv, ...MEB.pr)) + 1, sx0 = 684, sw = 236, sy0 = 44, sh = 130;
    const SX = v=>sx0+(v-lo)/(hi-lo)*sw, SY = v=>sy0+sh-(v-lo)/(hi-lo)*sh;
    g += ln(sx0,sy0+sh,sx0+sw,sy0+sh,2) + ln(sx0,sy0,sx0,sy0+sh,2) + ln(SX(lo),SY(lo),SX(hi),SY(hi),2,'4 3',HUE[3]);
    bk.forEach((o,i)=>{ g += `<circle cx="${SX(MEB.pr[i]).toFixed(1)}" cy="${SY(yv[i]).toFixed(1)}" r="2.6" fill="${HUE[2]}" fill-opacity=".7" ${D.dat({s:2,n:2,hot:[2]})}/>`; });
    g += T(sx0+sw/2,sy0+sh+13,'preço ajustado (R$) · R² = '+nf(R2EB,2),2,{c:'t2',size:9.5}) + L(sx0-34,sy0+6,'observado',2,{c:'t2',size:9.5});
    g += L(660,204,'ajustado = '+nf(MEB.b[0],2)+' + '+nf(MEB.b[1],2)+'·LPA + '+nf(MEB.b[2],2)+'·VPA',2,{c:'tmb',size:10});
    g += D.edge([[794,218],[794,226],[168,226],[168,234]],{s:3,n:3});
    g += B(644,18,2);
    /* ---------- 4. decomposição do R² ---------- */
    g += D.plate({x:18,y:234,w:300,h:196,label:'DECOMPOSIÇÃO DO R²',tw:180,s:3,n:3,hot:[3]});
    const seg = [[incE,HUE[0],'só o lucro (incremental)'],[comum,HUE[3],'comum a lucro e patrimônio'],[incB,HUE[2],'só o patrimônio (incremental)'],[naoExp,'#cfd6de','não explicado']];
    let sx = 34; seg.forEach(([v,c])=>{ g += rc(sx,264,268*v,26,3,c,c==='#cfd6de'?.9:.85); sx += 268*v; });
    seg.forEach(([v,c,nm],i)=>{ const y = 322+i*18; g += rc(34,y-9,10,10,3,c,.9,[3]) + L(52,y,nm,3,{c:'t2'}) + Rr(302,y,pp(v,1),3,{c:'tmb'}); });
    g += ln(34,398,302,398,3);
    g += L(34,414,'R² (LPA + VPA) = '+nf(R2EB,2)+' = '+pp(incE,1)+' + '+pp(comum,1)+' + '+pp(incB,1),3,{c:'t2',size:10});
    g += D.edge([[318,332],[330,332]],{s:4,n:4,flow:false});
    g += B(18,234,3);
    /* ---------- 5. provisão ---------- */
    g += D.plate({x:330,y:234,w:300,h:196,label:'COM A PROVISÃO POR AÇÃO',tw:216,s:4,n:4,hot:[4]});
    g += L(346,262,'P = a + b·LPA + c·VPA + d·provisão',4,{c:'tmb',size:10});
    [['a (intercepto)',pb[0]],['b (LPA)',pb[1]],['c (VPA)',pb[2]],['d (provisão por ação)',pb[3]]].forEach(([a,v],i)=>{ const y = 286+i*18; g += L(346,y,a,4,{c:i===3?'tmb':'t2'}) + Rr(616,y,nf(v,2),4,{c:i===3?'tmb':'tm'}); });
    g += ln(346,352,616,352,4);
    g += L(346,370,'R² sem a provisão',4,{c:'t2'}) + Rr(616,370,nf(R2EB,3),4) + L(346,388,'R² com a provisão',4,{c:'tmb'}) + Rr(616,388,nf(R2P,3),4,{c:'tmb'}) + L(346,406,'ganho',4,{c:'t2'}) + Rr(616,406,'+'+nf((R2P-R2EB)*100,1)+' p.p.',4,{c:'tmb'});
    g += D.edge([[630,332],[644,332]],{s:5,n:5,flow:false});
    g += B(330,234,4);
    /* ---------- 6. preço ajustado do Banco ---------- */
    g += D.plate({x:644,y:234,w:300,h:196,label:'PREÇO AJUSTADO DO BANCO',tw:200,s:5,n:5,hot:[5]});
    const zx = 836, us = 4;
    [['a (intercepto)',cont[0]],['b × LPA ('+nf(EPS_B,2)+')',cont[1]],['c × VPA ('+nf(BV_B,2)+')',cont[2]],['d × provisão ('+nf(LL_B,2)+')',cont[3]]].forEach(([a,v],i)=>{ const y = 262+i*24, w = Math.abs(v)*us;
      g += L(660,y,a,5,{c:'t2'}) + Rr(928,y,nf(v,2),5,{c:'tmb'}) + rc(v<0?zx-w:zx,y+5,w,7,5,v<0?HUE[4]:HUE[0],.8); });
    g += ln(zx,266,zx,360,5,'3 3') + ln(660,362,928,362,5);
    g += L(660,380,'preço ajustado',5,{c:'tmb'}) + Rr(928,380,nf(P1,2),5,{c:'tmb'}) + L(660,396,'preço de mercado',5,{c:'t2'}) + Rr(928,396,nf(PX,2),5) + L(660,412,'mercado − ajustado',5,{c:'t2'}) + Rr(928,412,sg(PX-P1,2),5);
    g += D.edge([[794,430],[794,438],[324,438],[324,446]],{s:6,n:6});
    g += B(644,234,5);
    /* ---------- 7. leitura de risco ---------- */
    g += D.plate({x:18,y:446,w:612,h:144,label:'LEITURA DE RISCO · PROVISÃO +'+nf(LL_B-LL_B0,2)+' POR AÇÃO',tw:360,s:6,n:6,hot:[6]});
    const c7 = [34,250,340,440,540], hd = ['cenário','provisão','ajustado (R$)','ajust. / VPA','ajust. − mercado'];
    hd.forEach((h,i)=>{ g += T(c7[i],472,h,6,{c:'tmb',a:i?'middle':'start',size:10}); });
    g += ln(30,479,614,479,6);
    [['provisão anterior',LL_B0,P0,false],['provisão atual',LL_B,P1,true]].forEach(([nm,l,p,hl],i)=>{ const y = 497+i*17;
      if (hl) g += rc(28,y-12,590,16,6,HUE[6],.14);
      g += L(c7[0],y,nm,6,{c:hl?'tmb':'t2'}) + T(c7[1],y,nf(l,2),6,{c:hl?'tmb':'t2'}) + T(c7[2],y,nf(p,2),6,{c:hl?'tmb':'t2'}) + T(c7[3],y,nf(p/BV_B,2),6,{c:hl?'tmb':'t2'}) + T(c7[4],y,sg(p-PX,2),6,{c:hl?'tmb':'t2'}); });
    g += L(c7[0],531,'preço de mercado',6,{c:'t2'}) + T(c7[2],531,nf(PX,2),6,{c:'t2'}) + T(c7[3],531,nf(PX/BV_B,2),6,{c:'t2'});
    g += ln(30,541,614,541,6);
    g += L(34,558,'ΔP = d × Δprovisão = '+nf(pb[3],2)+' × '+nf(LL_B-LL_B0,2)+' = '+sg(dP,2)+' por ação ('+sg(dPpct*100,1)+'%) ≈ R$ '+nf(-dP*SHS,0)+' mi de valor',6,{c:'tmb',size:10.5});
    g += L(34,576,'provisão maior corta o preço ajustado; o patrimônio de R$ '+nf(BV_B,2)+' por ação sustenta '+pp(cont[2]/P1,0)+' dele',6,{c:'t2',size:10});
    g += B(18,446,6);
    /* ---------- legenda ---------- */
    g += D.plate({x:644,y:446,w:300,h:144,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    g += L(660,478,'LPA  lucro por ação · VPA  patrimônio por ação',0,{c:'t2',size:10}) + L(660,494,'R²  parte da variância do preço explicada',0,{c:'t2'}) + L(660,510,'incremental  R² que um regressor acrescenta',0,{c:'t2'}) + L(660,526,'comum  parte explicada pelos dois ao mesmo tempo',0,{c:'t2',size:10});
    g += rc(660,536,14,10,0,HUE[0],.85,[]) + L(680,545,'lucro',0,{c:'t2',size:10}) + rc(724,536,14,10,0,HUE[3],.85,[]) + L(744,545,'comum',0,{c:'t2',size:10}) + rc(796,536,14,10,0,HUE[2],.85,[]) + L(816,545,'patrimônio',0,{c:'t2',size:10});
    g += L(660,570,'Os 80 bancos são sintéticos (PRNG, semente fixa).',0,{c:'t2',size:10}) + L(660,583,'Banco e números fictícios; valores em R$ por ação.',0,{c:'t2',size:10});
    return g;
  },
  steps:[
    {t:'Preço, lucro, PL', d:'$P,\\ LPA,\\ VPA,\\ prov.$', cap:`Para ${N} bancos sintéticos, o analista tem o preço, o lucro por ação (LPA), o patrimônio por ação (VPA) e a provisão por ação. A média de preço é R$ ${nf(mP,2)}, e LPA e VPA caminham juntos (r = ${nf(corr,2)}). O Banco tem LPA de R$ ${nf(EPS_B,2)}, VPA de R$ ${nf(BV_B,2)}, provisão de R$ ${nf(LL_B,2)} e preço de R$ ${nf(PX,2)}.`,
      sym:[['LPA','lucro por ação'],['VPA','valor patrimonial (contábil) por ação']], ex:`\\dfrac{P}{VPA}=\\dfrac{${tx(PX,2)}}{${tx(BV_B,2)}}=${tx(PX/BV_B,2)}`},
    {t:'Cada um sozinho', d:'$R^2_E,\\ R^2_B$', cap:`Collins, Maydew e Weiss (1997) comparam o R² do preço contra o lucro e contra o patrimônio. Nos bancos sintéticos, só o lucro explica <b>${pp(R2E,0)}</b> do preço (R² ${nf(R2E,2)}) e só o patrimônio, ${pp(R2B,0)} (R² ${nf(R2B,2)}). As duas explicações se sobrepõem, porque os bancos mais lucrativos também têm mais patrimônio.`,
      sym:[['R^2','1 − SQR/SQT: parte da variância do preço explicada']], ex:`R^2_E=${tx(R2E,2)},\\ R^2_B=${tx(R2B,2)}`},
    {t:'Os dois juntos', d:'$P=a+b\\,LPA+c\\,VPA$', cap:`Com as duas variáveis, o preço ajustado é ${nf(MEB.b[0],2)} + ${nf(MEB.b[1],2)}·LPA + ${nf(MEB.b[2],2)}·VPA e o R² sobe para <b>${nf(R2EB,2)}</b>. O gráfico põe o preço observado contra o ajustado: quanto mais perto da diagonal, melhor o ajuste. O gerador usa pesos 5,5 e 0,55 (e −10 para a provisão); a estimativa os recupera com ruído.`,
      sym:[['a,\\,b,\\,c','intercepto e coeficientes de preço por R$ de LPA e de VPA']], ex:`R^2_{EB}=${tx(R2EB,2)}`},
    {t:'R² incremental', d:'$R^2_{EB}-R^2_B$', cap:`Decompõe-se o R² de ${nf(R2EB,2)}: o lucro acrescenta <b>${pp(incE,1)}</b> além do patrimônio, o patrimônio acrescenta ${pp(incB,1)} além do lucro e ${pp(comum,1)} é comum aos dois. Sobram ${pp(naoExp,1)} sem explicação. Collins, Maydew e Weiss usam essa decomposição ao longo de quarenta anos; aqui é só uma amostra sintética.`,
      sym:[['R^2_{inc}','R² que uma variável acrescenta à outra'],['R^2_{com}','parte explicada pelas duas ao mesmo tempo']], ex:`R^2_{E}+R^2_{B}-R^2_{EB}=${tx(R2E,2)}+${tx(R2B,2)}-${tx(R2EB,2)}=${tx(comum,2)}`, ms:5200},
    {t:'Provisão por ação', d:'$+\\,d\\cdot provisão$', cap:`Num banco, a provisão é o custo do risco de crédito já descontado do lucro. Acrescentá-la à regressão dá d = <b>${nf(pb[3],2)}</b> por R$ de provisão por ação e eleva o R² de ${nf(R2EB,3)} para ${nf(R2P,3)} (+${nf((R2P-R2EB)*100,1)} p.p.). Aqui o −10 vem do gerador; em dados reais o sinal e o tamanho de d precisam ser estimados.`,
      sym:[['d','variação do preço por R$ de provisão por ação, com LPA e VPA fixos']], ex:`\\hat d=${tx(pb[3],2)};\\ R^2:\\ ${tx(R2EB,3)}\\to${tx(R2P,3)}`},
    {t:'Preço do Banco', d:'$\\hat P$ do Banco', cap:`Aplicados ao Banco, os coeficientes dão um preço ajustado de <b>R$ ${nf(P1,2)}</b>: ${nf(cont[1],2)} do lucro, ${nf(cont[2],2)} do patrimônio, ${nf(cont[3],2)} da provisão e ${nf(cont[0],2)} do intercepto. O mercado paga R$ ${nf(PX,2)}, ${sg(PX-P1,2)} em relação ao ajustado; a diferença é o que o modelo não explica, e não um erro de apreçamento a explorar.`,
      sym:[['\\hat P','preço ajustado pela regressão conjunta']], ex:`\\hat P=${tx(pb[0],2)}+${tx(pb[1],2)}\\cdot${tx(EPS_B,2)}+${tx(pb[2],2)}\\cdot${tx(BV_B,2)}${pb[3]<0?'':'+'}${tx(pb[3],2)}\\cdot${tx(LL_B,2)}=${tx(P1,2)}`},
    {t:'Leitura de risco', d:'$\\Delta P=d\\cdot\\Delta prov.$', cap:`A provisão do Banco subiu de R$ ${nf(LL_B0,2)} para R$ ${nf(LL_B,2)} por ação. Pela regressão, isso reduz o preço ajustado em <b>R$ ${nf(-dP,2)}</b> (${pp(-dPpct,1)}), cerca de R$ ${nf(-dP*SHS,0)} mi de valor de mercado. Para o crédito, o preço e o P/VPA de ${nf(PX/BV_B,2)} são o termômetro: o mercado lê a provisão como sinal de risco.`,
      sym:[['\\Delta prov.','aumento da provisão por ação']], ex:`\\Delta P=${tx(pb[3],2)}\\times${tx(LL_B-LL_B0,2)}=${tx(dP,2)}\\ \\text{por ação}`, ms:5400}
  ],
  fm:[
    {n:0, tex:'P_i=a+b\\,LPA_i+c\\,VPA_i+\\varepsilon_i', lbl:'preço contra lucro e patrimônio por ação', hot:[0,2]},
    {n:1, tex:'R^2=1-\\dfrac{\\sum_i\\hat\\varepsilon_i^2}{\\sum_i(P_i-\\bar P)^2}', lbl:'parte da variância do preço explicada (por LPA, por VPA ou pelos dois)'},
    {n:3, tex:'R^2_{inc,E}=R^2_{EB}-R^2_{B}', lbl:'incremental do lucro (o do patrimônio é R²_EB − R²_E)'},
    {n:3, tex:'R^2_{com}=R^2_{E}+R^2_{B}-R^2_{EB}', lbl:'parte comum a lucro e patrimônio'},
    {n:4, tex:'P_i=a+b\\,LPA_i+c\\,VPA_i+d\\,Prov_i+\\varepsilon_i', lbl:'com a provisão por ação'},
    {n:5, tex:'\\hat P=\\hat a+\\hat b\\,LPA+\\hat c\\,VPA+\\hat d\\,Prov', lbl:'preço ajustado do Banco'},
    {n:6, tex:'\\Delta P=\\hat d\\cdot\\Delta Prov', lbl:'efeito de um aumento de provisão sobre o preço'}
  ],
  charts:[
    {name:'R² por modelo', prov:'sim', note:`R² do preço por modelo nos ${N} bancos <b>sintéticos</b> (semente fixa). O gerador define os pesos: ilustra a mecânica, não retrata mercado.`,
      fn: api => DL.C.bars({horiz:false, cats:['LPA','VPA','LPA + VPA','+ provisão'], series:[{name:'R²', vals:[R2E,R2B,R2EB,R2P], colf:i=>[DL.SER[0],DL.SER[2],DL.SER[3],DL.SER[1]][i]}], dec:2, catHead:'Modelo', yl:'R²', ny:5, max:1, hl:[2]})(api)},
    {name:'Decomposição do R²', prov:'sim', note:`Do R² de ${nf(R2EB,2)}: só do lucro, comum, só do patrimônio e o resto sem explicação. Mesmos ${N} bancos sintéticos.`,
      fn: api => DL.C.bars({horiz:false, cats:['só lucro','comum','só patrimônio','não explicado'], series:[{name:'% da variância do preço', vals:[incE*100,comum*100,incB*100,naoExp*100], colf:i=>[DL.SER[0],DL.SER[3],DL.SER[2],'#9aa7b5'][i]}], dec:1, unit:'%', catHead:'Componente', yl:'% da variância', ny:5, hl:[0]})(api)},
    {name:'Preço × ajustado', prov:'sim', note:`Um banco sintético por ponto: preço ajustado (x) contra observado (y); em laranja, o Banco a R$ ${nf(PX,2)}.`,
      fn: api => DL.C.scatter({groups:[{name:'80 bancos sintéticos', col:DL.SER[0], pts:bk.map((o,i)=>[MP.pr[i], o.p, '', 3])}, {name:'Banco', col:DL.SER[1], pts:[[P1, PX, 'Banco', 6]]}],
        xmin:Math.floor(Math.min(...yv,...MP.pr,PX))-1, xmax:Math.ceil(Math.max(...yv,...MP.pr,PX))+1, ymin:Math.floor(Math.min(...yv,...MP.pr,PX))-1, ymax:Math.ceil(Math.max(...yv,...MP.pr,PX))+1, xl:'preço ajustado (R$)', yl:'preço observado (R$)'})(api)}
  ],
  cards:{
    oque:'Mede quanto do preço das ações a informação contábil explica: o R² do preço contra o lucro e contra o patrimônio líquido por ação, sozinhos e juntos, e o R² que cada um acrescenta ao outro.',
    intuicao:'O preço reflete o que a empresa ganha (lucro) e o que acumulou (patrimônio). Em bancos, a provisão, custo do risco de crédito, também entra no preço.',
    quando:'Avaliar se lucro, patrimônio e provisão de bancos informam o mercado; comparar períodos ou regimes contábeis; ler o preço da própria instituição como termômetro de risco, junto com o P/VPA.',
    limite:'Associação, não causa; o R² depende do período, da amostra e de outliers. LPA e VPA são correlacionados, então a decomposição incremental/comum é sensível. Os 80 bancos e os pesos (5,5; 0,55; −10) são sintéticos, do gerador.',
    custo:'Baixo: regressões de MQO sobre preços e demonstrações. O esforço está em reunir uma amostra comparável de bancos e em tratar outliers e a escala das variáveis.'
  },
  refs:[
    {k:'paper', t:'Collins, D. W.; Maydew, E. L.; Weiss, I. S. (1997). Changes in the Value-Relevance of Earnings and Book Values over the Past Forty Years. Journal of Accounting and Economics, 24(1), 39–67.', u:'https://doi.org/10.1016/S0165-4101(97)00015-3'}
  ],
  books:[['penman','Valor contábil, lucro e avaliação de ações'],['damodaran','P/VPA e valuation de bancos']]
});
})();
