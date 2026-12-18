/* Ball & Brown (JAR 1968) — o lucro importa? Retorno anormal acumulado (CAR) das ações por sinal da surpresa de lucro, e o coeficiente de
   resposta ao lucro (ERC; Collins & Kothari 1989). Exemplo: ações de bancos reagindo à surpresa de lucro e à surpresa de provisão.
   Os 240 bancos-ano são SINTÉTICOS (PRNG com semente fixa dentro do modelo): o retorno anormal mensal é gerado direto, com 70% da
   resposta antes do anúncio, 20% no mês 0 e 10% depois; esses parâmetros são do gerador, não achados do artigo. Banco e números fictícios. */
(function(){
/* ---------- dados sintéticos ---------- */
const mulberry = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rnd = mulberry(60);
const gau = () => { const u = rnd() || 1e-9, v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const N = 240, M0 = -12, M1 = 6, NM = M1 - M0 + 1, BC = 3.0, BP = -4.5, SD = 0.012;
const SH = m => m < 0 ? 0.70 / 12 : m === 0 ? 0.20 : 0.10 / 6;
const obs = [];
for (let i = 0; i < N; i++) {
  const core = 0.010 * gau(), prov = 0.006 * gau(), ue = core - prov, S = BC * core + BP * prov, ar = [];
  for (let m = M0; m <= M1; m++) ar.push(SH(m) * S + SD * gau());
  const car = []; ar.reduce((s, v) => (car.push(s + v), s + v), 0);
  obs.push({core, prov, ue, ar, car});
}
const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
const good = obs.filter(o => o.ue > 0), bad = obs.filter(o => o.ue <= 0);
const gAR = G => Array.from({length: NM}, (_, j) => mean(G.map(o => o.ar[j])));
const gCAR = G => Array.from({length: NM}, (_, j) => mean(G.map(o => o.car[j])));
const arG = gAR(good), arB = gAR(bad), carG = gCAR(good), carB = gCAR(bad);
/* janelas: pré (−12..−1), anúncio (0), pós (+1..+6); inclinação por MQO sem intercepto */
const jw = m => m < 0 ? 0 : m === 0 ? 1 : 2;
const win = obs.map(o => { const w = [0, 0, 0]; o.ar.forEach((v, j) => { w[jw(j + M0)] += v; }); return w; });
const suu = obs.reduce((s, o) => s + o.ue * o.ue, 0);
const bW = [0, 1, 2].map(k => obs.reduce((s, o, i) => s + o.ue * win[i][k], 0) / suu);
const CT = obs.map(o => o.car[NM - 1]);
const ERC = obs.reduce((s, o, i) => s + o.ue * CT[i], 0) / suu;
const cm = mean(CT), sst = CT.reduce((s, v) => s + (v - cm) ** 2, 0);
const R2a = 1 - obs.reduce((s, o, i) => s + (CT[i] - ERC * o.ue) ** 2, 0) / sst;
const scc = obs.reduce((s, o) => s + o.core * o.core, 0), spp = obs.reduce((s, o) => s + o.prov * o.prov, 0), scp = obs.reduce((s, o) => s + o.core * o.prov, 0);
const sxc = obs.reduce((s, o, i) => s + o.core * CT[i], 0), sxp = obs.reduce((s, o, i) => s + o.prov * CT[i], 0);
const det = scc * spp - scp * scp, b1 = (sxc * spp - sxp * scp) / det, b2 = (sxp * scc - sxc * scp) / det;
const R2b = 1 - obs.reduce((s, o, i) => s + (CT[i] - b1 * o.core - b2 * o.prov) ** 2, 0) / sst;
/* quintis de UE */
const srt = obs.map((o, i) => ({ue:o.ue, car:CT[i]})).sort((a, b) => a.ue - b.ue), QS = [];
for (let q = 0; q < 5; q++) { const s = srt.slice(q * N / 5, (q + 1) * N / 5); QS.push({ue:mean(s.map(x => x.ue)), car:mean(s.map(x => x.car))}); }
const sdUE = Math.sqrt(mean(obs.map(o => o.ue * o.ue)) - mean(obs.map(o => o.ue)) ** 2);
/* Banco (R$ por ação; ações em milhões) */
const EPS_E = 2.40, EPS_A = 2.19, PX = 30, DCORE = -0.09, DPROV = 0.12, SHS = 400, MCAP = PX * SHS;
const UEb = (EPS_A - EPS_E) / PX, coreB = DCORE / PX, provB = DPROV / PX;
const pC = b1 * coreB, pP = b2 * provB, pT = pC + pP;
const shW = bW.map(b => b / ERC), pW = shW.map(s => s * pT);

/* formatação pt-BR */
const mn = '−';
const nf = (v, d = 1) => { const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (v < 0 && +a !== 0 ? mn : '') + p[0] + (p[1] ? ',' + p[1] : ''); };
const pp = (v, d = 2) => nf(v * 100, d) + '%';
const sg = (v, d = 2) => (v >= 0 ? '+' : mn) + nf(Math.abs(v), d);
const sp = (v, d = 2) => sg(v * 100, d) + '%';
const tx = (v, d = 1) => nf(v, d).replace(',', '{,}').replace(/\./g, '\\,').replace('−', '-');
const tp = (v, d = 2) => tx(v * 100, d) + '\\%';
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const YM = Math.ceil(Math.max(...carG.map(Math.abs), ...carB.map(Math.abs), 0.02 * ERC) * 120) / 100;
const MS = Array.from({length: NM}, (_, j) => j + M0);

DL.model({
  id:'ball_brown', name:'Ball & Brown', full:'O lucro importa? Retorno anormal por sinal da surpresa e resposta ao lucro (ERC)', year:1968,
  authors:'Ray Ball & Philip Brown', venue:'Journal of Accounting Research',
  fam:'cont', tipo:'emp', apps:['banco'],
  summary:`Ações de ${good.length} bancos com boa surpresa de lucro sobem e as de ${bad.length} com má surpresa caem, quase tudo antes do anúncio. Nos dados sintéticos, o ERC é ${nf(ERC,1)}; para o Banco (UE ${sp(UEb,2)}), o retorno previsto é ${sp(pT,1)}.`,
  diaTitle:'surpresa de lucro (UE) → bancos-ano bons e maus → retorno anormal mensal → CAR → ERC → lucro × provisão → leitura para o Banco',
  vb:'0 0 960 600',
  legend:['box','edge'],
  diagram: D => {
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'middle',s:n,n,hot:[n],size:10.5},o||{}));
    const L = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'start'},o||{}));
    const Rr = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'end'},o||{}));
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5" fill="${fill||HUE[n]}" fill-opacity="${op||.8}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const ln = (x1,y1,x2,y2,n,dash,col)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col||'#9aa7b5'}"${dash?` stroke-dasharray="${dash}"`:''} ${D.dat({s:n,n,hot:[]})}/>`;
    const f1 = v=>v.toFixed(1);
    let g = '';
    /* ---------- 1. surpresa do Banco ---------- */
    g += D.plate({x:18,y:18,w:300,h:200,label:'SURPRESA DE LUCRO · BANCO',tw:196,s:0,n:0,hot:[0]});
    [['LPA esperado (ano anterior)',nf(EPS_E,2)],['LPA realizado',nf(EPS_A,2)],['surpresa (R$ por ação)',sg(EPS_A-EPS_E,2)],['preço no início do ano (R$)',nf(PX,2)]].forEach(([a,v],i)=>{ g += L(32,48+i*17,a,0,{c:'t2'}) + Rr(304,48+i*17,v,0,{c:i===2?'tmb':'tm'}); });
    g += ln(30,120,306,120,0);
    g += D.box({x:34,y:128,w:268,h:42,t:'UE = '+sp(UEb,2),sub:'surpresa / preço · má notícia',s:0,n:0,badge:false,c:'gold',fs:15,fs2:10.5});
    g += L(32,186,'pré-provisão '+sg(DCORE,2)+' / '+nf(PX,0)+' = '+sp(coreB,2),0,{c:'t2',size:10});
    g += L(32,202,'provisão acima do esperado '+sg(DPROV,2)+' / '+nf(PX,0)+' = '+sp(provB,2)+' (reduz o lucro)',0,{c:'t2',size:10});
    g += D.edge([[318,118],[330,118]],{s:1,n:1,flow:false});
    g += B(18,18,0);
    /* ---------- 2. amostra ---------- */
    g += D.plate({x:330,y:18,w:300,h:200,label:'240 BANCOS-ANO (SINTÉTICO)',tw:196,s:1,n:1,hot:[1]});
    g += Rr(520,48,'boa (UE > 0)',1,{c:'tmb',size:10}) + Rr(616,48,'má (UE ≤ 0)',1,{c:'tmb',size:10}) + ln(342,54,618,54,1);
    [['bancos-ano',String(good.length),String(bad.length)],['UE médio',sp(mean(good.map(o=>o.ue)),2),sp(mean(bad.map(o=>o.ue)),2)],['surpresa pré-prov. média',sp(mean(good.map(o=>o.core)),2),sp(mean(bad.map(o=>o.core)),2)],['surpresa de prov. média',sp(mean(good.map(o=>o.prov)),2),sp(mean(bad.map(o=>o.prov)),2)]].forEach(([a,u,v],i)=>{
      const y = 76+i*22; g += L(346,y,a,1,{c:'t2'}) + Rr(520,y,u,1,{c:'tm'}) + Rr(616,y,v,1,{c:'tm'}); });
    g += rc(346,170,12,10,1,HUE[0],.8,[]) + L(364,179,'boa notícia',1,{c:'t2',size:10}) + rc(440,170,12,10,1,HUE[1],.8,[]) + L(458,179,'má notícia',1,{c:'t2',size:10});
    g += L(346,202,'UE = surpresa / preço, em % do preço · desvio-padrão '+pp(sdUE,2),1,{c:'t2',size:10});
    g += D.edge([[630,118],[644,118]],{s:2,n:2,flow:false});
    g += B(330,18,1);
    /* ---------- 3. retorno anormal mensal ---------- */
    g += D.plate({x:644,y:18,w:300,h:200,label:'RETORNO ANORMAL MÉDIO / MÊS',tw:216,s:2,n:2,hot:[2]});
    const bx0 = 662, bsl = 14.2, by0 = 118, mx = Math.max(...arG.map(Math.abs), ...arB.map(Math.abs)), bsc = 52 / mx;
    g += ln(bx0-4,by0,bx0+NM*bsl+2,by0,2);
    MS.forEach((m,j)=>{ const x = bx0+j*bsl, hg = arG[j]*bsc, hb = arB[j]*bsc;
      g += rc(x,hg>=0?by0-hg:by0,5.5,Math.abs(hg),2,HUE[0],.8) + rc(x+6.2,hb>=0?by0-hb:by0,5.5,Math.abs(hb),2,HUE[1],.8); });
    g += ln(bx0+12*bsl+6,40,bx0+12*bsl+6,186,2,'3 3');
    [-12,-6,0,6].forEach(m=>{ g += T(bx0+(m-M0)*bsl+6,200,String(m),2,{c:'t2',size:9.5}); });
    g += L(bx0,38,'média por grupo · escala até '+nf(mx*100,2)+'% ao mês',2,{c:'t2',size:10}) + L(bx0+12*bsl+10,190,'mês 0 = anúncio',2,{c:'t2',size:9.5});
    g += D.edge([[794,218],[794,226],[168,226],[168,234]],{s:3,n:3});
    g += B(644,18,2);
    /* ---------- 4. CAR por grupo ---------- */
    g += D.plate({x:18,y:234,w:300,h:196,label:'CAR POR GRUPO',tw:120,s:3,n:3,hot:[3]});
    const cx0 = 52, cw = 248, cy0 = 262, ch = 110, cmx = Math.max(...carG.map(Math.abs), ...carB.map(Math.abs)) * 1.12, CX = j=>cx0+j*cw/(NM-1), CY = v=>cy0+ch/2-v/cmx*ch/2;
    g += ln(cx0,CY(0),cx0+cw,CY(0),3,'3 3') + ln(CX(12),cy0,CX(12),cy0+ch,3,'3 3');
    [[cmx,'+'+nf(cmx*100,0)+'%'],[0,'0'],[-cmx,'−'+nf(cmx*100,0)+'%']].forEach(([v,t])=>{ g += Rr(cx0-4,CY(v)+3,t,3,{c:'t2',size:9.5}); });
    [-12,-6,0,6].forEach(m=>{ g += T(CX(m-M0),cy0+ch+13,String(m),3,{c:'t2',size:9.5}); });
    g += D.curve('M'+carG.map((v,j)=>f1(CX(j))+' '+f1(CY(v))).join(' L'),{s:3,n:3,col:HUE[0],w:2.2}) + D.curve('M'+carB.map((v,j)=>f1(CX(j))+' '+f1(CY(v))).join(' L'),{s:3,n:3,col:HUE[1],w:2.2});
    g += L(34,402,'CAR final: boa '+sp(carG[NM-1],1)+' · má '+sp(carB[NM-1],1),3,{c:'tmb',size:10.5});
    g += L(34,418,'no mês 0: boa '+sp(carG[12],1)+' · má '+sp(carB[12],1),3,{c:'t2',size:10});
    g += D.edge([[318,332],[330,332]],{s:4,n:4,flow:false});
    g += B(18,234,3);
    /* ---------- 5. ERC ---------- */
    g += D.plate({x:330,y:234,w:300,h:196,label:'ERC · CAR × UE (QUINTIS)',tw:216,s:4,n:4,hot:[4]});
    const ex0 = 366, ew = 244, ey0 = 262, eh = 110, umx = Math.max(...QS.map(q=>Math.abs(q.ue))) * 1.15, vmx = Math.max(...QS.map(q=>Math.abs(q.car)), umx * ERC) * 1.15;
    const EX = u=>ex0+ew/2+u/umx*ew/2, EY = v=>ey0+eh/2-v/vmx*eh/2;
    g += ln(ex0,EY(0),ex0+ew,EY(0),4) + ln(EX(0),ey0,EX(0),ey0+eh,4);
    g += ln(EX(-umx),EY(-umx*ERC),EX(umx),EY(umx*ERC),4,'4 3',HUE[3]);
    QS.forEach(q=>{ g += `<circle cx="${f1(EX(q.ue))}" cy="${f1(EY(q.car))}" r="5" fill="${q.ue>0?HUE[0]:HUE[1]}" ${D.dat({s:4,n:4,hot:[4]})}/>`; });
    g += T(ex0+ew/2,ey0+eh+14,'UE (% do preço)',4,{c:'t2',size:9.5}) + L(ex0-12,ey0+6,'CAR',4,{c:'t2',size:9.5});
    g += L(346,402,'ERC = inclinação = '+nf(ERC,2)+' · R² = '+nf(R2a,2),4,{c:'tmb',size:10.5});
    g += L(346,418,'1 p.p. de surpresa move o CAR em '+nf(ERC,2)+' p.p.',4,{c:'t2',size:10});
    g += D.edge([[630,332],[644,332]],{s:5,n:5,flow:false});
    g += B(330,234,4);
    /* ---------- 6. lucro × provisão ---------- */
    g += D.plate({x:644,y:234,w:300,h:196,label:'LUCRO × PROVISÃO',tw:150,s:5,n:5,hot:[5]});
    const zx = 790, us = 26, mb = Math.max(Math.abs(b1),Math.abs(b2));
    g += ln(zx,258,zx,318,5,'3 3');
    [['surpresa pré-provisão',b1],['surpresa de provisão',b2]].forEach(([nm,b],i)=>{ const y = 276+i*34, w = Math.abs(b)/mb*100;
      g += rc(b<0?zx-w:zx,y-9,w,14,5,b<0?HUE[4]:HUE[2],.8) + L(660,y-16,nm,5,{c:'t2',size:10}) + (b<0?L(zx+8,y+3,'b₂ = '+nf(b,2),5,{c:'tmb',size:10.5}):Rr(zx-8,y+3,'b₁ = '+sg(b,2),5,{c:'tmb',size:10.5})); });
    g += ln(660,336,928,336,5);
    g += L(660,354,'R² só com UE',5,{c:'t2'}) + Rr(928,354,nf(R2a,2),5,{c:'tm'}) + L(660,372,'R² com as duas surpresas',5,{c:'tmb'}) + Rr(928,372,nf(R2b,2),5,{c:'tmb'});
    g += L(660,398,'a provisão pesa '+nf(Math.abs(b2/b1),1)+'× por ponto de preço',5,{c:'t2',size:10}) + L(660,414,'regressão do CAR sem intercepto (sim.)',5,{c:'t2',size:10});
    g += D.edge([[794,430],[794,438],[324,438],[324,446]],{s:6,n:6});
    g += B(644,234,5);
    /* ---------- 7. leitura para o Banco ---------- */
    g += D.plate({x:18,y:446,w:612,h:144,label:'LEITURA PARA O BANCO · VALOR DE MERCADO R$ '+nf(MCAP,0)+' MI',tw:420,s:6,n:6,hot:[6]});
    g += L(34,472,'componente',6,{c:'tmb',size:10}) + Rr(196,472,'surpresa',6,{c:'tmb',size:10}) + Rr(250,472,'coef.',6,{c:'tmb',size:10}) + Rr(312,472,'CAR',6,{c:'tmb',size:10});
    g += L(344,472,'janela',6,{c:'tmb',size:10}) + Rr(470,472,'% do total',6,{c:'tmb',size:10}) + Rr(540,472,'CAR',6,{c:'tmb',size:10}) + Rr(616,472,'R$ mi',6,{c:'tmb',size:10});
    g += ln(30,479,614,479,6);
    [['pré-provisão',sp(coreB,2),sg(b1,2),sp(pC,2)],['provisão',sp(provB,2),sg(b2,2),sp(pP,2)]].forEach(([a,u,c,v],i)=>{ const y = 495+i*16; g += L(34,y,a,6,{c:'t2'}) + Rr(196,y,u,6) + Rr(250,y,c,6) + Rr(312,y,v,6,{c:'tmb'}); });
    g += ln(30,536,322,536,6) + L(34,553,'total (CAR previsto)',6,{c:'tmb'}) + Rr(312,553,sp(pT,2),6,{c:'tmb'});
    [['antes: −12 a −1',0],['anúncio: mês 0',1],['depois: +1 a +6',2]].forEach(([a,k],i)=>{ const y = 495+i*16; g += L(344,y,a,6,{c:'t2'}) + Rr(470,y,pp(shW[k],0),6) + Rr(540,y,sp(pW[k],2),6) + Rr(616,y,sg(pW[k]*MCAP,0),6,{c:'tmb'}); });
    g += ln(340,536,614,536,6) + L(344,553,'total',6,{c:'tmb'}) + Rr(470,553,'100%',6,{c:'tmb'}) + Rr(540,553,sp(pT,2),6,{c:'tmb'}) + Rr(616,553,sg(pT*MCAP,0),6,{c:'tmb'});
    g += L(34,578,'o mercado já descontou '+pp(shW[0],0)+' do efeito antes do anúncio: o crédito deve olhar o preço antes do balanço',6,{c:'t2',size:10});
    g += B(18,446,6);
    /* ---------- legenda ---------- */
    g += D.plate({x:644,y:446,w:300,h:144,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    g += L(660,478,'UE  surpresa de lucro (por ação / preço)',0,{c:'t2'}) + L(660,494,'AR  retorno anormal; CAR  AR acumulado',0,{c:'t2'}) + L(660,510,'ERC  CAR por unidade de surpresa (inclinação)',0,{c:'t2'}) + L(660,526,'mês 0  mês do anúncio do resultado',0,{c:'t2'});
    g += rc(660,536,14,10,0,HUE[0],.8,[]) + L(680,545,'boa notícia',0,{c:'t2',size:10}) + rc(742,536,14,10,0,HUE[1],.8,[]) + L(762,545,'má notícia',0,{c:'t2',size:10});
    g += L(660,570,'Os 240 bancos-ano são sintéticos (PRNG, semente fixa).',0,{c:'t2',size:10}) + L(660,583,'Banco e números fictícios; valores em R$ por ação.',0,{c:'t2',size:10});
    return g;
  },
  steps:[
    {t:'Surpresa de lucro', d:'$UE=\\Delta LPA/P$', cap:`O Banco esperava LPA de R$ ${nf(EPS_E,2)} (o do ano anterior, passeio aleatório) e reportou <b>R$ ${nf(EPS_A,2)}</b>. A surpresa de R$ ${nf(EPS_A-EPS_E,2)} sobre o preço de R$ ${nf(PX,0)} dá <b>UE = ${sp(UEb,2)}</b>: má notícia. Dela, ${sp(coreB,2)} vem do resultado pré-provisão e ${sp(provB,2)} é provisão acima do esperado (reduz o lucro).`,
      sym:[['UE','surpresa de lucro padronizada pelo preço'],['LPA','lucro por ação']], ex:`UE=\\dfrac{${tx(EPS_A,2)}-${tx(EPS_E,2)}}{${tx(PX,2)}}=${tp(UEb,2)}`},
    {t:'Boas e más notícias', d:'$UE>0\\ \\text{ou}\\ UE\\le0$', cap:`Ball e Brown (1968) separam as empresas pelo sinal da surpresa. Na amostra <b>sintética</b> de ${N} bancos-ano, ${good.length} têm boa notícia (UE médio ${sp(mean(good.map(o=>o.ue)),2)}) e ${bad.length} têm má notícia (${sp(mean(bad.map(o=>o.ue)),2)}). A provisão surpresa média é ${sp(mean(good.map(o=>o.prov)),2)} nos bons e ${sp(mean(bad.map(o=>o.prov)),2)} nos maus.`,
      sym:[['UE_i','surpresa do banco-ano i']], ex:`N=${good.length}+${bad.length}=${N}`},
    {t:'Retorno anormal', d:'$AR=R-\\hat R$', cap:`O retorno anormal (AR) é o retorno da ação menos o que o mercado explicaria. Aqui o AR mensal, de 12 meses antes a 6 depois do anúncio, é <b>gerado</b> com 70% da resposta antes, 20% no mês 0 e 10% depois (parâmetros do gerador). No mês 0 a média é ${sp(arG[12],2)} nos bons e ${sp(arB[12],2)} nos maus.`,
      sym:[['AR_{im}','retorno anormal do banco i no mês m'],['m','mês relativo ao anúncio, de −12 a +6']], ex:`\\overline{AR}_0^{boa}=${tp(arG[12],2)},\\ \\overline{AR}_0^{m\\acute a}=${tp(arB[12],2)}`},
    {t:'CAR acumulado', d:'$CAR=\\sum AR$', cap:`Somando o AR mês a mês, os dois grupos se separam bem antes do anúncio: no mês 0 o CAR é ${sp(carG[12],1)} nos bons e ${sp(carB[12],1)} nos maus, e ao fim da janela, ${sp(carG[NM-1],1)} e ${sp(carB[NM-1],1)}. Como em Ball e Brown, o preço antecipa parte da notícia: o lucro confirma o que o mercado já sabia.`,
      sym:[['CAR(m)','retorno anormal acumulado até o mês m']], ex:`CAR_{boa}(6)=${tp(carG[NM-1],1)},\\ CAR_{m\\acute a}(6)=${tp(carB[NM-1],1)}`, ms:5200},
    {t:'ERC', d:'$CAR=ERC\\cdot UE$', cap:`O coeficiente de resposta ao lucro (ERC) é a inclinação do CAR sobre a surpresa: <b>${nf(ERC,2)}</b> (R² ${nf(R2a,2)}), ou seja, cada 1 p.p. de surpresa move o CAR em ${nf(ERC,2)} p.p. Dos ${nf(ERC,2)}, ${pp(shW[0],0)} já aparece antes do anúncio (parâmetro do gerador: 70%). Na literatura o ERC varia com persistência, risco e crescimento (Collins e Kothari, 1989).`,
      sym:[['ERC','inclinação do CAR sobre a surpresa'],['\\varepsilon_i','retorno não explicado pela surpresa']], ex:`\\widehat{ERC}=\\dfrac{\\sum UE_iCAR_i}{\\sum UE_i^2}=${tx(ERC,2)}`},
    {t:'Lucro e provisão', d:'$CAR=b_1c+b_2p$', cap:`Num banco, a surpresa de lucro tem duas partes. Separando-as, a resposta à surpresa pré-provisão é b₁ = ${sg(b1,2)} e a da provisão acima do esperado é <b>b₂ = ${nf(b2,2)}</b>: a provisão pesa ${nf(Math.abs(b2/b1),1)}× por ponto de preço. O R² sobe de ${nf(R2a,2)} para ${nf(R2b,2)}. É o gerador que dá pesos distintos; a estimativa os recupera.`,
      sym:[['core','surpresa pré-provisão sobre o preço'],['prov','surpresa de provisão sobre o preço']], ex:`b_1=${tx(b1,2)},\\ b_2=${tx(b2,2)};\\ R^2:\\ ${tx(R2a,2)}\\to${tx(R2b,2)}`},
    {t:'Leitura p/ o Banco', d:'$\\widehat{CAR}=b_1c+b_2p$', cap:`Para o Banco, a previsão é CAR de <b>${sp(pT,2)}</b>: ${sp(pC,2)} da pré-provisão e ${sp(pP,2)} da provisão, ou R$ ${nf(-pT*MCAP,0)} mi de valor de mercado. Cerca de ${pp(shW[0],0)} ocorre antes do balanço. Para o analista de crédito, a queda do preço e a provisão surpresa são sinais de risco que chegam antes das demonstrações.`,
      sym:[['\\widehat{CAR}','retorno anormal previsto para o Banco']], ex:`\\widehat{CAR}=${tx(b1,2)}(${tp(coreB,2)})+(${tx(b2,2)})(${tp(provB,2)})=${tp(pT,2)}`, ms:5400}
  ],
  fm:[
    {n:0, tex:'UE_i=\\dfrac{LPA_{it}-LPA_{i,t-1}}{P_{i,t-1}}', lbl:'surpresa de lucro (esperado = LPA do ano anterior)'},
    {n:1, tex:'\\text{boa notícia: }UE_i>0;\\qquad\\text{má: }UE_i\\le0', lbl:'sinal da surpresa separa os dois grupos'},
    {n:2, tex:'AR_{im}=R_{im}-(\\alpha_i+\\beta_iR_{Mm})', lbl:'retorno anormal pelo modelo de mercado (aqui, gerado direto)'},
    {n:3, tex:'CAR_i(m)=\\sum_{k=-12}^{m}AR_{ik}', lbl:'retorno anormal acumulado a partir de 12 meses antes'},
    {n:4, tex:'CAR_i=ERC\\cdot UE_i+\\varepsilon_i', lbl:'coeficiente de resposta ao lucro (sem intercepto)'},
    {n:5, tex:'CAR_i=b_1\\,core_i+b_2\\,prov_i+\\varepsilon_i', lbl:'lucro pré-provisão e provisão com respostas distintas'},
    {n:6, tex:'\\widehat{CAR}=b_1\\,core+b_2\\,prov', lbl:'retorno previsto para o Banco'}
  ],
  charts:[
    {name:'CAR por grupo', prov:'sim', note:`CAR médio por grupo. Dados <b>sintéticos</b>: o AR mensal é gerado com 70% da resposta antes do anúncio, 20% no mês 0 e 10% depois; ilustra o padrão de Ball e Brown, não o reproduz.`,
      fn: api => DL.C.lines({series:[{name:'Boa notícia (UE > 0)', pts:MS.map((m,j)=>[m,carG[j]]), col:DL.SER[0]}, {name:'Má notícia (UE ≤ 0)', pts:MS.map((m,j)=>[m,carB[j]]), col:DL.SER[1]}],
        marks:[{x:0, label:'anúncio'}], xmin:-12, xmax:6, ymin:-YM, ymax:YM, xl:'mês relativo ao anúncio', yl:'CAR médio', xf:v=>nf(v,0), yf:v=>nf(v*100,0)+'%', tf:v=>nf(v*100,2)+'%', nx:9, ny:5})(api)},
    {name:'ERC por quintil', prov:'sim', note:`Média de cada quintil de UE (48 bancos-ano) contra o CAR de −12 a +6; a reta é o ERC estimado (${nf(ERC,2)}), sem intercepto. Dados sintéticos.`,
      fn: api => DL.C.lines({series:[{name:'ERC estimado', pts:[[-0.02,-0.02*ERC],[0.02,0.02*ERC]], col:DL.SER[3], dash:[6,4]}],
        points:QS.map((q,i)=>({x:q.ue, y:q.car, r:5, col:q.ue>0?DL.SER[0]:DL.SER[1], label:'Q'+(i+1), dx:7, dy:-7})),
        xmin:-0.02, xmax:0.02, ymin:-YM, ymax:YM, xl:'UE médio do quintil (% do preço)', yl:'CAR médio', xf:v=>nf(v*100,1)+'%', yf:v=>nf(v*100,0)+'%', tf:v=>nf(v*100,2)+'%', nx:8, ny:5})(api)}
  ],
  cards:{
    oque:'Mostra, com retornos de ações, que o lucro contém informação: empresas com boa surpresa de lucro têm retorno anormal acumulado positivo e as de má surpresa, negativo. A inclinação é o coeficiente de resposta ao lucro (ERC).',
    intuicao:'O preço se move com a notícia do lucro, mas boa parte já foi antecipada; o balanço confirma. Em bancos, a provisão surpresa é lida como sinal de risco de crédito.',
    quando:'Estudos de eventos sobre resultados trimestrais e anuais; medir a velocidade com que o mercado incorpora o lucro; ler o preço e a provisão do próprio banco como sinal precoce de qualidade da carteira.',
    limite:'Associação, não causa: o lucro e o preço respondem às mesmas notícias. Depende do modelo de lucro esperado (aqui, passeio aleatório) e do modelo de retorno normal. Os 240 bancos-ano são sintéticos; os pesos 70/20/10 e as respostas b₁ e b₂ são parâmetros do gerador.',
    custo:'Baixo: estudo de evento com retornos diários ou mensais e uma regressão. O custo está em obter o lucro esperado (analistas ou séries históricas) e em controlar outros eventos na janela.'
  },
  refs:[
    {k:'paper', t:'Ball, R.; Brown, P. (1968). An Empirical Evaluation of Accounting Income Numbers. Journal of Accounting Research, 6(2), 159–178.', u:'https://doi.org/10.2307/2490232'},
    {k:'paper', t:'Collins, D. W.; Kothari, S. P. (1989). An Analysis of Intertemporal and Cross-Sectional Determinants of Earnings Response Coefficients. Journal of Accounting and Economics, 11(2–3), 143–181.', u:'https://doi.org/10.1016/0165-4101(89)90004-9'}
  ],
  books:[['penman','Lucro, preço e informação contábil'],['bessis','Provisões, perda esperada e a leitura do risco de crédito de um banco']]
});
})();
