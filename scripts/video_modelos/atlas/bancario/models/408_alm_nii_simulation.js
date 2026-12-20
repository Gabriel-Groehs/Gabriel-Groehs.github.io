/* NII Simulation — simulação da margem financeira (Net Interest Income) sob choques de juros.
   Referência canônica: BCBS (2016), Standards IRRBB (d368): choques por moeda (BRL 400/500/300 bp), balanço constante, 12 meses.
   Exemplo ilustrativo: balanço de R$ 100 bi, consignado prefixado financiado por CDB pós (banco sensível a passivo). */
(function(){
const nf = (v,d=1)=>new Intl.NumberFormat('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d}).format(v);
const CDI = .11;
/* f = 1: reajusta todo mês a partir do mês k; f = 0: prefixado que vence no mês k; N: amortiza 1/N ao mês (safras novas na taxa do mês) */
const AT = [
  {n:'Caixa (Selic)',       s:'Caixa',   B:8,  r:.11,  b:1,   k:0, f:1},
  {n:'Crédito pós CDI+',    s:'Pós CDI', B:22, r:.16,  b:1,   k:1, f:1},
  {n:'Consignado pré',      s:'Consig.', B:50, r:.24,  b:1,   N:48},
  {n:'LTN (pré)',           s:'LTN',     B:20, r:.125, b:1,   k:9, f:0}];
const PS = [
  {n:'Depósitos à vista',   s:'À vista', B:10, r:0,       b:0,   k:0, f:1},
  {n:'CDB pós 98% CDI',     s:'CDB pós', B:55, r:.98*CDI, b:.98, k:1, f:1},
  {n:'LF pré',              s:'LF pré',  B:15, r:.125,    b:1,   k:6, f:0},
  {n:'Dep. remunerados',    s:'Remun.',  B:10, r:.06,     b:.5,  k:1, f:1}];
const extra = (p,m,d) => {
  if (p.N){ let s = 0; for (let j=1;j<m;j++) s += d(j); return s/p.N; }
  if (m<=p.k) return 0;
  return d(p.f ? m-1 : p.k);
};
const rate = (p,m,d) => Math.max(0, p.r + p.b*extra(p,m,d));
function sim(d){
  const out = [];
  for (let m=1;m<=12;m++){
    const inc = AT.reduce((s,p)=>s+p.B*rate(p,m,d)/12,0), exp = PS.reduce((s,p)=>s+p.B*rate(p,m,d)/12,0);
    out.push({inc, exp, nii:inc-exp});
  }
  return out;
}
const ZERO = ()=>0;
const BASE = sim(ZERO), UP = sim(()=>.04), UPR = sim(j=>.04*j/12), DN = sim(()=>-.04);
const sum = (a,k)=>a.reduce((s,x)=>s+x[k],0);
const cumD = S => { let a = 0; return [[0,0], ...S.map((x,i)=>{ a += (x.nii-BASE[i].nii)*1000; return [i+1, a]; })]; };
const shareOf = (p,m) => p.N ? Math.min(1,(m-1)/p.N) : (m>p.k ? 1 : 0);
const contrib = p => { let s = 0; for (let m=1;m<=12;m++) s += p.B*(rate(p,m,()=>.04)-rate(p,m,ZERO))/12; return s; };

/* barras divergentes horizontais (positivo/negativo a partir do zero) */
const divBars = o => api => {
  const {ctx, W} = api, cats = o.cats, vals = o.vals, TOK = DL.TOK;
  const fmt = o.fmt || (v=>api.nf(v,0));
  const lo = Math.min(0, ...vals)*1.32, hi = Math.max(0, ...vals)*1.32 || 1;
  api.font(11,600); const lw = Math.min(W*.42, Math.max(...cats.map(c=>ctx.measureText(c).width))+14);
  const F = api.frame({l:lw, r:18, t:8, b:o.xl?34:22, xmin:lo, xmax:hi, ymin:0, ymax:1, yticks:false, grid:false, xgrid:true, xl:o.xl, xf:o.axf||(v=>api.nf(v,0)), nx:o.nx||6});
  api.legend(o.legend || [{name:o.pos||'positivo', col:DL.SER[2]},{name:o.neg||'negativo', col:DL.SER[4]}]);
  api.table([o.catHead||'Item', o.valHead||'Valor'], cats.map((c,i)=>[c, fmt(vals[i])]));
  const band = (F.y1-F.y0)/cats.length, th = Math.min(o.thick||20, band*.68), t0 = api.now(); let hov = null; const geo = [];
  function draw(){
    const t = (api.now()-t0)/(o.dur||1500);
    api.clear(); F.draw(); geo.length = 0;
    const z = Math.round(F.X(0))+.5;
    ctx.save(); ctx.strokeStyle = TOK.t3; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(z,F.y0); ctx.lineTo(z,F.y1); ctx.stroke(); ctx.restore();
    if (o.ref){ const x = F.X(o.ref.v); ctx.save(); ctx.strokeStyle = TOK.t3; ctx.setLineDash([4,3]); ctx.beginPath(); ctx.moveTo(x,F.y0); ctx.lineTo(x,F.y1); ctx.stroke(); ctx.restore(); api.text(o.ref.label, x+(o.ref.v<0?-4:4), F.y1-4, {size:10.5, col:TOK.t2, weight:600, align:o.ref.v<0?'right':'left'}); }
    cats.forEach((c,i)=>{
      const p = api.ease((t-i*.06)*1.3), cy = F.y0+band*i+band/2, v = vals[i], hl = (o.hl||[]).includes(i);
      api.text(c, F.x0-8, cy+4, {align:'right', size:11, col:hl||hov===i?TOK.t1:TOK.t2, weight:hl?700:500});
      const x0 = F.X(0), x1 = F.X(v*p), col = o.colf ? o.colf(v,i) : (v>=0?DL.SER[2]:DL.SER[4]);
      ctx.globalAlpha = hov!=null&&hov!==i ? .45 : 1; ctx.fillStyle = col;
      ctx.beginPath(); ctx.roundRect(Math.min(x0,x1), cy-th/2, Math.max(1.5,Math.abs(x1-x0)), th, 3); ctx.fill(); ctx.globalAlpha = 1;
      geo.push({i, y0:cy-band/2, y1:cy+band/2});
      if (p>.97) api.text(fmt(v), v>=0 ? x1+5 : x1-5, cy+4, {size:10.5, col:TOK.t1, weight:hl?700:600, align:v>=0?'left':'right'});
    });
    return t < 2.2;
  }
  api.loop(draw);
  api.hover((x,y)=>{ if (x==null){ hov = null; draw(); api.untip(); return; } const g = geo.find(g=>y>=g.y0&&y<g.y1); hov = g?g.i:null; draw(); if (g) api.tip(`<b>${DL.esc(cats[g.i])}</b><br>${fmt(vals[g.i])}${o.unit||''}`, x, y); else api.untip(); });
  return {};
};

/* geometria dos painéis */
const X1 = t => 378 + t/10*216, Y1 = r => 168 - (r-.10)/.07*100;
const r0 = t => .11 + .015*(1-Math.exp(-t/2));
const pth = (f, X, Y, a, b, n) => 'M'+Array.from({length:n+1},(_,i)=>{ const t = a+(b-a)*i/n; return `${X(t).toFixed(1)} ${Y(f(t)).toFixed(1)}`; }).join(' L');
const X3 = m => 46 + m*190/12, Y3 = v => 400 - v*.1;
const UPc = cumD(UP), UPRc = cumD(UPR);
const cpath = P => 'M'+P.map(p=>`${X3(p[0]).toFixed(1)} ${Y3(p[1]).toFixed(1)}`).join(' L');

DL.model({
  id:'nii_simulation', name:'NII Simulation', full:'Simulação da margem financeira (net interest income) sob choques de juros', year:2016,
  authors:'Comitê de Basileia de Supervisão Bancária (BCBS)', venue:'Standards — Interest rate risk in the banking book (d368)',
  fam:'alm', tipo:'sup', apps:['tab','ts'],
  summary:'Quanto da margem financeira some se os juros subirem 4 pontos amanhã? A simulação de NII reprecifica cada linha do balanço mês a mês e mede o impacto em 12 meses, como pede Basileia.',
  diaTitle:'balanço constante, choque BRL, repactuação, repasse β e ΔNII',
  vb:'0 0 960 560',
  legend:['box','op','edge'],
  diagram: D => {
    const T = (x,y,t,o) => D.txt(x,y,t,o);
    const bar = (x,y,w,o) => `<rect class="grx" x="${x}" y="${y}" width="${Math.max(1.5,w).toFixed(1)}" height="13" rx="2" fill="var(--bc)" fill-opacity=".8" ${D.dat(o)}/>`;
    const row = (p,y) => T(28,y+13,p.n,{c:'t2',a:'start',s:0,n:0,hot:[0],size:11.5})
      + bar(136,y+3,p.B*1.8,{s:0,n:0}) + T(136+p.B*1.8+5,y+13,String(p.B),{c:'tm',a:'start',s:0,n:0,size:11})
      + T(306,y+13,nf(p.r*100,1)+'%',{c:'tmb',a:'end',s:0,n:0,hot:[0],size:11.5});
    let s = '';
    /* 1 · BALANÇO */
    s += D.plate({x:16,y:34,w:300,h:306,label:'BALANÇO CONSTANTE · R$ BI',s:0,n:0,hot:[0]});
    s += T(28,64,'ativos · 100',{c:'tk',a:'start',s:0,n:0,hot:[0],size:10.5}) + T(306,64,'taxa a.a.',{c:'tk',a:'end',s:0,n:0,size:10.5});
    AT.forEach((p,i)=>{ s += row(p, 74+i*26); });
    s += T(28,196,'passivos · 90  (+ PL 10)',{c:'tk',a:'start',s:0,n:0,hot:[0],size:10.5});
    PS.forEach((p,i)=>{ s += row(p, 206+i*26); });
    s += T(166,326,'NII₀ = 18,90 − 8,40 = 10,50 bi/ano',{c:'tmb',s:0,n:0,hot:[0]});
    /* 2 · CHOQUE */
    s += D.edge([[316,187],[336,187]],{s:1,n:1,flow:false});
    s += D.plate({x:336,y:34,w:280,h:306,label:'CHOQUE · BASILEIA (BRL)',s:1,n:1,hot:[1]});
    s += T(350,60,'curva a termo',{c:'tk',a:'start',s:1,n:1,size:10.5});
    s += D.curve('M378 68 L378 168 L594 168',{s:1,n:1,col:'#6f7d8f',w:1.2});
    s += D.curve(pth(r0,X1,Y1,0,10,40),{s:1,n:1,col:'#9aa7b5',w:2});
    s += D.curve(pth(t=>r0(t)+.04,X1,Y1,0,10,40),{s:1,n:1,hot:[1],w:2.6});
    s += T(372,Y1(.11)+4,'11%',{c:'tm',a:'end',s:1,n:1,size:10.5}) + T(372,Y1(.15)+4,'15%',{c:'tm',a:'end',s:1,n:1,size:10.5});
    s += T(378,182,'0',{c:'tm',s:1,n:1,size:10.5}) + T(486,182,'5',{c:'tm',s:1,n:1,size:10.5}) + T(598,182,'10 anos',{c:'tm',a:'end',s:1,n:1,size:10.5});
    s += T(590,Y1(r0(10))+17,'base',{c:'t2',a:'end',s:1,n:1,size:11});
    s += T(500,Y1(r0(5)+.04)+21,'+400 bp paralelo',{c:'tmb',s:1,n:1,hot:[1]});
    s += T(350,208,'trajetória do choque · meses',{c:'tk',a:'start',s:1,n:1,size:10.5});
    s += D.curve('M378 224 L378 300 L594 300',{s:1,n:1,col:'#6f7d8f',w:1.2});
    s += D.curve('M378 300 L378 228 L594 228',{s:1,n:1,hot:[1],w:2.6});
    s += D.curve('M378 300 L594 228',{s:1,n:1,hot:[1],c:'dash',w:2.2});
    s += T(392,246,'instantâneo',{c:'t2',a:'start',s:1,n:1,hot:[1],size:11}) + T(548,272,'rampa',{c:'t2',a:'start',s:1,n:1,hot:[1],size:11});
    s += T(372,232,'+400',{c:'tm',a:'end',s:1,n:1,size:10.5}) + T(372,304,'0',{c:'tm',a:'end',s:1,n:1,size:10.5});
    s += T(378,316,'0',{c:'tm',s:1,n:1,size:10.5}) + T(594,316,'12',{c:'tm',s:1,n:1,size:10.5});
    s += T(476,333,'BRL · paralelo 400 · curto 500 · longo 300 bp',{c:'t2',s:1,n:1,hot:[1],size:10.5});
    /* 3 · REPACTUAÇÃO */
    s += D.edge([[616,187],[636,187]],{s:2,n:2,flow:false});
    s += D.plate({x:636,y:34,w:308,h:306,label:'REPACTUAÇÃO · s(m)',s:2,n:2,hot:[2]});
    s += T(700,66,'mês',{c:'tm',a:'end',s:2,n:2,size:10});
    for (let j=0;j<12;j++) s += T(714+j*19,66,String(j+1),{c:'tm',s:2,n:2,size:10});
    s += D.grid({x:706,y:76,rows:4,cols:12,cell:16,gap:3,vals:(i,j)=>shareOf(AT[i],j+1),s:2,n:2,badge:false});
    s += D.grid({x:706,y:166,rows:4,cols:12,cell:16,gap:3,vals:(i,j)=>shareOf(PS[i],j+1)*(PS[i].b>0?1:0),s:2,n:2,badge:false});
    AT.forEach((p,i)=>{ s += T(700,88+i*19,p.s,{c:'t2',a:'end',s:2,n:2,hot:[2],size:11}); });
    PS.forEach((p,i)=>{ s += T(700,178+i*19,p.s,{c:'t2',a:'end',s:2,n:2,hot:[2],size:11}); });
    s += D.scan({x0:705,y0:75,dx:19,dy:0,nx:12,ny:1,w:18,h:162,ms:520,s:2,n:2});
    s += T(650,262,'célula cheia = saldo já na taxa nova',{c:'t2',a:'start',s:2,n:2,hot:[2],size:11});
    s += T(650,282,'pós-fixados: reajuste todo mês',{c:'t2',a:'start',s:2,n:2,hot:[2],size:11});
    s += T(650,302,'LF vence no mês 6 · LTN no mês 9',{c:'t2',a:'start',s:2,n:2,hot:[2],size:11});
    s += T(650,322,'consignado gira 1/48 ao mês',{c:'t2',a:'start',s:2,n:2,hot:[2],size:11});
    /* 4 · REPASSE β */
    s += D.edge([[790,340],[790,362]],{s:3,n:3,flow:false});
    s += D.plate({x:636,y:362,w:308,h:184,label:'REPASSE · BETA (β)',s:3,n:3,hot:[3]});
    s += T(650,394,'r novo = r + β · Δr · s(m)',{c:'tmb',a:'start',s:3,n:3,hot:[3]});
    [PS[1],PS[2],PS[3],PS[0]].forEach((p,i)=>{
      const y = 406+i*29;
      s += T(650,y+13,p.s,{c:'t2',a:'start',s:3,n:3,hot:[3],size:11.5});
      s += bar(722,y+3,p.b*100,{s:3,n:3});
      s += T(722+p.b*100+6,y+13,nf(p.b,2),{c:'tm',a:'start',s:3,n:3,size:11});
      s += T(930,y+13,(p.b>0?'+':'')+nf(p.b*4,2)+' pp',{c:'tmb',a:'end',s:3,n:3,hot:[3],size:11.5});
    });
    s += T(650,536,'ativos indexados: β = 1 · piso: taxa ≥ 0',{c:'t2',a:'start',s:3,n:3,size:10.5});
    /* 5 · JUROS DO MÊS */
    s += D.edge([[636,454],[616,454]],{s:4,n:4,flow:false});
    s += D.plate({x:336,y:362,w:280,h:184,label:'JUROS · RECEITA − DESPESA',s:4,n:4,hot:[4]});
    s += D.op({x:366,y:402,r:14,t:'Σ',s:4,n:4});
    s += T(388,398,'receitas',{c:'t2',a:'start',s:4,n:4,size:11}) + T(388,413,'18,90 → 20,46',{c:'tmb',a:'start',s:4,n:4,hot:[4],size:11.5});
    s += D.op({x:366,y:446,r:14,t:'Σ',s:4,n:4});
    s += T(388,442,'despesas',{c:'t2',a:'start',s:4,n:4,size:11}) + T(388,457,'8,40 → 10,86',{c:'tmb',a:'start',s:4,n:4,hot:[4],size:11.5});
    s += D.box({x:350,y:478,w:126,h:46,t:'NII 9,59 bi',sub:'antes 10,50 · 12 m',s:4,n:4});
    s += D.bars({x:490,y:400,w:114,h:96,vals:UP.map(x=>x.nii*1000),max:1000,gap:2,s:4,n:4});
    s += D.curve(`M488 ${(496-BASE[0].nii*96).toFixed(1)} L606 ${(496-BASE[0].nii*96).toFixed(1)}`,{s:4,n:4,hot:[4],c:'dash',col:'#9aa7b5',w:1.4});
    s += T(606,400-4,'base 875',{c:'tm',a:'end',s:4,n:4,size:10});
    s += T(494,510,'m1',{c:'tm',s:4,n:4,size:10}) + T(600,510,'m12',{c:'tm',s:4,n:4,size:10});
    s += T(547,528,'NII mensal com +400 bp · R$ mi',{c:'t2',s:4,n:4,size:10.5});
    /* 6 · ΔNII */
    s += D.edge([[336,454],[316,454]],{s:5,n:5,flow:false});
    s += D.plate({x:16,y:362,w:300,h:184,label:'ΔNII · 12 MESES',s:5,n:5,hot:[5]});
    s += T(30,389,'ΔNII acumulado · R$ bi',{c:'tk',a:'start',s:5,n:5,size:10.5}) + T(236,389,'12 m',{c:'tm',a:'end',s:5,n:5,size:10});
    s += D.curve('M46 394 L46 512 M46 400 L236 400',{s:5,n:5,col:'#6f7d8f',w:1.2});
    s += T(40,404,'0',{c:'tm',a:'end',s:5,n:5,size:10.5});
    s += D.curve(`M46 ${Y3(-1050)} L236 ${Y3(-1050)}`,{s:5,n:5,hot:[5],c:'dash',col:DL.hue(4),w:1.6});
    s += T(141,524,'apetite: −10% do NII = −1,05 bi',{c:'t2',s:5,n:5,hot:[5],size:10.5});
    s += D.curve(cpath(UPRc),{s:5,n:5,hot:[5],c:'dash',w:2.2});
    s += D.curve(cpath(UPc),{s:5,n:5,hot:[5],w:2.6});
    const yi = Y3(UPc[12][1]), yr = Y3(UPRc[12][1]);
    s += T(242,yi-1,nf(UPc[12][1]/1000,2)+' bi',{c:'tmb',a:'start',s:5,n:5,hot:[5]}) + T(242,yi+12,'instantâneo',{c:'t2',a:'start',s:5,n:5,size:10.5});
    s += T(242,yr-1,nf(UPRc[12][1]/1000,2)+' bi',{c:'tmb',a:'start',s:5,n:5,hot:[5]}) + T(242,yr+12,'rampa',{c:'t2',a:'start',s:5,n:5,size:10.5});
    return s;
  },
  steps:[
    {t:'Balanço constante', d:'saldos $B_i$, taxas $r_i$', cap:'A simulação parte do balanço de hoje, mantido constante: tudo o que vence é renovado no mesmo produto, prazo e spread. Cada linha tem saldo, taxa contratada e data de repactuação; o PL fica fora porque não paga juros. Motores reais trabalham contrato a contrato, com milhões de operações.',
      ex:'NII_0=18{,}90-8{,}40=10{,}50\\text{ bi/ano}'},
    {t:'Choque de juros', d:'$\\Delta r=\\pm400$ bp', cap:'O Comitê de Basileia fixa choques por moeda: para o real (BRL), 400 bp paralelos, 500 bp no curto e 300 bp no longo. Para a margem usa-se o paralelo instantâneo de ±400 bp, comparado a uma rampa gradual em 12 meses. Cenários próprios do banco (Focus, stress) entram ao lado dos regulatórios.',
      sym:[['\\Delta r','choque na curva livre de risco'],['\\text{bp}','ponto-base: 0{,}01 p.p.']]},
    {t:'Repactuação', d:'fração $s_i(m)$', cap:'O choque só atinge uma linha depois que ela repactua: a fração s<sub>i</sub>(m) já está na taxa nova. O CDB pós repactua no mês 1, a LF pré no mês 6, a LTN no mês 9 e o consignado só aos poucos, conforme amortiza (1/48 ao mês). É o mesmo calendário do gap de repactuação, agora mês a mês.',
      ex:'\\text{LF pré: }15\\times4\\%\\times\\tfrac{6}{12}=0{,}30\\text{ bi}'},
    {t:'Repasse (beta)', d:'$r_i+\\beta_i\\,\\Delta r$', cap:'Nem toda taxa acompanha o mercado: o beta (β) mede o repasse. Ativos indexados e CDB pós repassam quase tudo (β ≈ 1), depósitos remunerados repassam metade e a conta à vista não paga juros (β = 0), o que protege a margem na alta. O β de depósitos sem vencimento é estimado por regressão e é uma das hipóteses mais sensíveis.',
      ex:'\\text{CDB: }55\\times0{,}98\\times4\\%\\times\\tfrac{11}{12}=1{,}98\\text{ bi}'},
    {t:'Receita − despesa', d:'$NII_m$ mês a mês', cap:'Mês a mês, os juros recebidos de cada ativo menos os pagos em cada passivo dão a margem do mês. Com +400 bp as despesas sobem 2,46 bi em 12 meses e as receitas só 1,56 bi: o banco é sensível a passivo (liability sensitive). Repare no degrau do mês 7 (LF renovada) e no alívio do mês 10 (LTN renovada).',
      ex:'NII^{+400}=20{,}46-10{,}86=9{,}59\\text{ bi}'},
    {t:'ΔNII e apetite', d:'$\\Delta NII$ em 12 meses', cap:'O resultado é a perda de margem em 12 meses: −0,90 bi (−8,6%) no choque instantâneo e −0,45 bi (−4,3%) na rampa. A diretoria compara com o apetite (aqui −10% do NII) e decide hedge, como swap DI × pré, ou novo funding. A mesma conta com −400 bp devolve +0,90 bi: a exposição é simétrica sem pisos ativos.',
      ex:'\\Delta NII=9{,}59-10{,}50=-0{,}90\\;(-8{,}6\\%)'}
  ],
  fm:[
    {n:0, tex:'NII_{12}=\\sum_{m=1}^{12}NII_m', lbl:'margem financeira de 12 meses com balanço constante', hot:[0]},
    {n:1, tex:'\\Delta r(m)=\\pm400\\text{ bp}\\;\\text{ou}\\;\\pm400\\,\\tfrac{m}{12}', lbl:'choque paralelo BRL (BCBS d368): instantâneo ou em rampa'},
    {n:2, tex:'s_i(m)=\\mathbb{1}[\\,m>k_i\\,]\\;\\text{ou}\\;\\tfrac{m-1}{N_i}', lbl:'fração repactuada: data k<sub>i</sub> ou amortização em N<sub>i</sub> meses'},
    {n:3, tex:'r_i(m)=\\max\\!\\big(0,\\;r_i^0+\\beta_i\\,\\Delta r\\,s_i(m)\\big)', lbl:'taxa nova com repasse β e piso zero'},
    {n:4, tex:'NII_m=\\sum_a\\tfrac{B_a\\,r_a(m)}{12}-\\sum_l\\tfrac{B_l\\,r_l(m)}{12}', lbl:'juros recebidos menos juros pagos no mês m'},
    {n:5, tex:'\\Delta NII=NII^{\\,\\text{choque}}-NII^{\\,\\text{base}}', lbl:'sensibilidade da margem, comparada ao apetite de risco'}
  ],
  charts:[
    {name:'ΔNII acumulado', prov:'calc', note:'Balanço ilustrativo de R$ 100 bi (NII base 10,50 bi/ano), repactuação mês a mês e repasse β, exatamente as equações ao lado. No choque instantâneo de +400 bp a margem perde 0,90 bi (−8,6%) em 12 meses; na rampa, 0,45 bi (−4,3%). Passe o mouse para ler os meses.',
      fn: api => DL.C.lines({xmin:0, xmax:12, ymin:-1200, ymax:1000, xl:'mês', yl:'ΔNII acumulado (R$ mi)', xt:[0,2,4,6,8,10,12], yt:[-1200,-800,-400,0,400,800], xf:v=>String(v), yf:v=>api.nf(v,0).replace('-','−'), tf:v=>api.nf(v,0), l:54,
        series:[{name:'+400 bp instantâneo', pts:cumD(UP), col:DL.SER[4]},{name:'+400 bp em rampa', pts:cumD(UPR), col:DL.SER[1]},{name:'−400 bp instantâneo', pts:cumD(DN), col:DL.SER[2]},{name:'apetite: −10% do NII', pts:[[0,-1050],[12,-1050]], col:'#8a96a3', dash:[5,4], w:1.5}],
        marks:[{x:6, label:'LF renova'},{x:9, label:'LTN renova'}], dur:2400})(api)},
    {name:'Contribuição por linha', prov:'calc', note:'Variação dos juros em 12 meses, linha a linha, no choque instantâneo de +400 bp (R$ mi). Os ativos ganham 1,56 bi, mas o CDB pós sozinho custa 1,98 bi: o funding repactua antes da carteira prefixada.',
      fn: api => { const L = [...AT,...PS], v = L.map(p=>(AT.includes(p)?1:-1)*contrib(p)*1000);
        return divBars({cats:[...L.map(p=>p.n),'ΔNII total'], vals:[...v, v.reduce((a,b)=>a+b,0)], hl:[8], fmt:x=>api.nf(x,0), unit:' mi', catHead:'Linha', valHead:'ΔNII (R$ mi)', xl:'efeito no NII em 12 meses (R$ mi)', pos:'aumenta o NII', neg:'reduz o NII'})(api); }}
  ],
  cards:{
    oque:'Projeção mês a mês da <b>margem financeira</b> (juros recebidos − juros pagos) sob cenários de curva, com datas de repactuação, repasse (β) e hipóteses de comportamento do balanço.',
    intuicao:'Quem repactua primeiro sente o choque primeiro: se o funding pós-fixado reajusta antes do crédito prefixado, a alta de juros come a margem até a carteira girar.',
    quando:'IRRBB pela ótica do resultado (Pilar 2 e divulgação), orçamento, planejamento de capital, preços de transferência (FTP) e decisões de hedge e de mix de captação.',
    limite:'Depende de hipóteses comportamentais (pré-pagamento, depósitos sem vencimento, β), ignora o valor além do horizonte (para isso existe o EVE) e o balanço constante não captura a reação do banco.',
    custo:'Barato por cenário: O(contratos × meses). Motores reais rodam milhões de contratos, dezenas de cenários e versões de balanço dinâmico.'
  },
  refs:[
    {k:'paper', t:'Basel Committee on Banking Supervision (2016). Standards: Interest rate risk in the banking book. Basileia: BIS (d368).', u:'https://www.bis.org/bcbs/publ/d368.htm'},
    {k:'paper', t:'Basel Committee on Banking Supervision (2004). Principles for the management and supervision of interest rate risk. Basileia: BIS (bcbs108).', u:'https://www.bis.org/publ/bcbs108.htm'},
    {k:'read', t:'Banco Central do Brasil (2018). Circular nº 3.876: metodologia de mensuração do risco de taxa de juros da carteira bancária (IRRBB).'},
    {k:'read', t:'Bessis, J. (2015). Risk Management in Banking, 4. ed. Chichester: Wiley (partes sobre ALM e margem financeira).'}
  ],
  books:[]
});
})();
