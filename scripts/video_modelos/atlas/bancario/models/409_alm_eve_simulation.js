/* EVE Simulation — valor econômico do patrimônio sob os seis choques de Basileia (BCBS d368, 2016).
   Exemplo ilustrativo: fluxos de R$ bi em 8 vértices (agregando as 19 faixas do padrão), curva pré com taxas de 11% a 12,5%,
   choques BRL (paralelo 400, curto 500, longo 300 bp), piso pós-choque de d368 e Nível I de R$ 10 bi. */
(function(){
const nf = (v,d=1)=>new Intl.NumberFormat('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d}).format(v);
const TK = [0.04,0.17,0.6,1.5,2.5,4,7,12];
const LB = ['1M','3M','1A','2A','3A','5A','10A','+10A'];
const CFA = [20,12,27,22,15,15,7,1];
const CFL = [29,14,23,13,9,7,3,0];
const T1 = 10;
const r0 = t => .11 + .015*(1-Math.exp(-t/2));
const RP = .04, RS = .05, RL = .03;
const shS = t => RS*Math.exp(-t/4), shL = t => RL*(1-Math.exp(-t/4));
const SC = [
  {n:'paralelo +', s:'par. +', f:()=>RP},
  {n:'paralelo −', s:'par. −', f:()=>-RP},
  {n:'steepener',  s:'steep.', f:t=>-.65*shS(t)+.9*shL(t)},
  {n:'flattener',  s:'flat.',  f:t=>.8*shS(t)-.6*shL(t)},
  {n:'curto +',    s:'curto +', f:t=>shS(t)},
  {n:'curto −',    s:'curto −', f:t=>-shS(t)}];
const floorR = t => Math.min(0, -.01 + .0005*t);           /* piso pós-choque d368: −100 bp em t = 0, +5 bp ao ano */
const rate = (t,f) => Math.max(floorR(t), r0(t)+f(t));
const pv = (cf,f) => cf.reduce((s,c,i)=>s+c*Math.exp(-rate(TK[i],f)*TK[i]),0);
const Z = ()=>0;
/* swap pré × DI: recebe a perna flutuante (N no 1º vértice) e paga a fixa (vence em 2,5 anos) */
const SWN = 10, SWT = 2.5;
const swap = f => SWN*Math.exp(-rate(TK[0],f)*TK[0]) - SWN*Math.exp(r0(SWT)*SWT - r0(TK[0])*TK[0])*Math.exp(-rate(SWT,f)*SWT);
const eve = (f,h) => pv(CFA,f) - pv(CFL,f) + (h ? swap(f) : 0);
const PVA = pv(CFA,Z), PVL = pv(CFL,Z), EVE0 = eve(Z);
const DEVE = SC.map(s=>eve(s.f)-EVE0), DEVEH = SC.map(s=>eve(s.f,true)-eve(Z,true));
const DF = TK.map(t=>Math.exp(-r0(t)*t));
const PVAk = CFA.map((c,i)=>c*DF[i]), PVLk = CFL.map((c,i)=>c*DF[i]);
const up = SC[0].f;
const dPVA = pv(CFA,up)-PVA, dPVL = pv(CFL,up)-PVL;

/* barras verticais divergentes agrupadas */
const vdiv = o => api => {
  const {ctx} = api, cats = o.cats, S = o.series, nS = S.length, TOK = DL.TOK;
  const all = S.flatMap(s=>s.vals), fmt = o.fmt || (v=>api.nf(v,1));
  const lo = o.min!=null ? o.min : Math.min(0,...all)*1.25, hi = o.max!=null ? o.max : Math.max(0,...all)*1.25;
  const F = api.frame({l:52, r:12, t:14, b:40, xmin:0, xmax:1, ymin:lo, ymax:hi, xticks:false, yl:o.yl, yt:o.yt, yf:o.axf||(v=>api.nf(v,0).replace('-','−')), ny:6});
  api.legend(S.map((s,i)=>({name:s.name, col:s.col||DL.SER[i]})));
  api.table([o.catHead||'Cenário', ...S.map(s=>s.name)], cats.map((c,i)=>[c, ...S.map(s=>fmt(s.vals[i]))]));
  const band = (F.x1-F.x0)/cats.length, bw = Math.min(o.thick||24, band*.78/nS), t0 = api.now(); let hov = null; const geo = [];
  function draw(){
    const t = (api.now()-t0)/(o.dur||1500); api.clear(); F.draw(); geo.length = 0;
    const z = Math.round(F.Y(0))+.5;
    ctx.save(); ctx.strokeStyle = TOK.t3; ctx.beginPath(); ctx.moveTo(F.x0,z); ctx.lineTo(F.x1,z); ctx.stroke(); ctx.restore();
    if (o.ref){ const y = F.Y(o.ref.v); ctx.save(); ctx.strokeStyle = DL.SER[4]; ctx.setLineDash([5,4]); ctx.beginPath(); ctx.moveTo(F.x0,y); ctx.lineTo(F.x1,y); ctx.stroke(); ctx.restore(); api.text(o.ref.label, F.x1-4, y+14, {size:10.5, col:TOK.t2, weight:600, align:'right'}); }
    cats.forEach((c,i)=>{
      const cx = F.x0+band*i+band/2, p = api.ease((t-i*.07)*1.3), hl = (o.hl||[]).includes(i);
      api.text(c, cx, F.y1+15, {align:'center', size:10.5, col:hl||hov===i?TOK.t1:TOK.t2, weight:hl?700:500});
      S.forEach((s,j)=>{
        const v = s.vals[i], x = cx+(j-(nS-1)/2)*(bw+3)-bw/2, y0 = F.Y(0), y1 = F.Y(v*p);
        ctx.globalAlpha = hov!=null&&hov!==i ? .45 : 1; ctx.fillStyle = s.col||DL.SER[j];
        ctx.beginPath(); ctx.roundRect(x, Math.min(y0,y1), bw, Math.max(1.5,Math.abs(y1-y0)), 3); ctx.fill(); ctx.globalAlpha = 1;
        if (p>.97) api.text(fmt(v), x+bw/2, v>=0 ? y1-5 : y1+13, {align:'center', size:10, col:TOK.t1, weight:600});
      });
      geo.push({i, x0:cx-band/2, x1:cx+band/2});
    });
    return t < 2.2;
  }
  api.loop(draw);
  api.hover((x,y)=>{ if (x==null){ hov = null; draw(); api.untip(); return; } const g = geo.find(g=>x>=g.x0&&x<g.x1); hov = g?g.i:null; draw(); if (g) api.tip(`<b>${DL.esc(cats[g.i])}</b><br>`+S.map(s=>`${DL.esc(s.name)}: ${fmt(s.vals[g.i])}${o.unit||''}`).join('<br>'), x, y); else api.untip(); });
  return {};
};

/* geometria */
const XA = i => 58 + i*33, YA0 = 176, KA = 3.2;
const XB = t => 380 + t/12*210, YB = r => 160 - (r-.10)/.04*90;
const pth = (f, X, Y, a, b, n) => 'M'+Array.from({length:n+1},(_,i)=>{ const t = a+(b-a)*i/n; return `${X(t).toFixed(1)} ${Y(f(t)).toFixed(1)}`; }).join(' L');

DL.model({
  id:'eve_simulation', name:'EVE Simulation', full:'Valor econômico do patrimônio (economic value of equity) sob choques de juros', year:2016,
  authors:'Comitê de Basileia de Supervisão Bancária (BCBS)', venue:'Standards — Interest rate risk in the banking book (d368)',
  fam:'alm', tipo:'sup', apps:['tab'],
  summary:'Se a curva de juros mudar hoje, quanto vale o banco? O EVE desconta todos os fluxos da carteira bancária, aplica os seis choques de Basileia e compara a pior perda com 15% do capital de Nível I.',
  diaTitle:'fluxos por vértice, desconto, seis choques e teste de outlier',
  vb:'0 0 960 560',
  legend:['box','op','edge'],
  diagram: D => {
    const T = (x,y,t,o) => D.txt(x,y,t,o);
    const rect = (x,y,w,h,o) => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(1.5,h).toFixed(1)}" rx="2" fill="var(--bc)" fill-opacity="${o.op||.82}" ${D.dat(o)}/>`;
    let s = '';
    /* 1 · FLUXOS */
    s += D.plate({x:16,y:34,w:300,h:306,label:'FLUXOS POR VÉRTICE · R$ BI',s:0,n:0,hot:[0]});
    s += T(28,62,'ativos · a receber',{c:'tk',a:'start',s:0,n:0,hot:[0],size:10.5});
    s += T(28,326,'passivos · a pagar',{c:'tk',a:'start',s:0,n:0,hot:[0],size:10.5});
    s += D.curve(`M40 ${YA0} L306 ${YA0}`,{s:0,n:0,col:'#6f7d8f',w:1.2});
    CFA.forEach((c,i)=>{ s += rect(XA(i)-10, YA0-c*KA, 20, c*KA, {s:0,n:0}); s += T(XA(i), YA0-c*KA-5, String(c), {c:'tm',s:0,n:0,size:10}); });
    CFL.forEach((c,i)=>{ if (c>0) s += rect(XA(i)-10, YA0, 20, c*KA, {s:0,n:0,op:.45}); s += T(XA(i), YA0+c*KA+13, String(c), {c:'tm',s:0,n:0,size:10}); });
    LB.forEach((l,i)=>{ s += T(XA(i), 306, l, {c:'tm',s:0,n:0,hot:[0],size:10.5}); });
    /* 2 · CURVA E DESCONTO */
    s += D.edge([[316,187],[336,187]],{s:1,n:1,flow:false});
    s += D.plate({x:336,y:34,w:280,h:306,label:'CURVA LIVRE DE RISCO',s:1,n:1,hot:[1]});
    s += T(350,62,'r(t) · curva pré (DI)',{c:'tk',a:'start',s:1,n:1,size:10.5});
    s += D.curve('M380 70 L380 160 L594 160',{s:1,n:1,col:'#6f7d8f',w:1.2});
    s += D.curve(pth(r0,XB,YB,0,12,48),{s:1,n:1,hot:[1],w:2.6});
    TK.forEach(t=>{ s += `<circle cx="${XB(t).toFixed(1)}" cy="${YB(r0(t)).toFixed(1)}" r="3.4" fill="var(--bc)" ${D.dat({s:1,n:1})}/>`; });
    s += T(374,YB(.10)+4,'10%',{c:'tm',a:'end',s:1,n:1,size:10.5}) + T(374,YB(.13)+4,'13%',{c:'tm',a:'end',s:1,n:1,size:10.5});
    s += T(380,175,'0',{c:'tm',s:1,n:1,size:10.5}) + T(485,175,'6',{c:'tm',s:1,n:1,size:10.5}) + T(596,175,'12 anos',{c:'tm',a:'end',s:1,n:1,size:10.5});
    s += T(476,214,'DF(t) = e^(−r·t)',{c:'tmb',s:1,n:1,hot:[1]});
    s += D.vec({x:352,y:226,len:8,dir:'h',cell:28,gap:3,vals:DF,s:1,n:1,badge:false});
    DF.forEach((d,i)=>{ s += T(366+i*31,244,nf(d,2),{c:'tmb',s:1,n:1,size:10}); s += T(366+i*31,272,LB[i],{c:'tm',s:1,n:1,size:10}); });
    s += T(476,300,'um real em 4 anos vale hoje',{c:'t2',s:1,n:1,hot:[1],size:11});
    s += T(476,320,'e^(−0,123 × 4) = 0,61',{c:'tmb',s:1,n:1,hot:[1],size:11.5});
    /* 3 · EVE BASE */
    s += D.edge([[616,187],[636,187]],{s:2,n:2,flow:false});
    s += D.plate({x:636,y:34,w:308,h:306,label:'EVE = VP ATIVOS − VP PASSIVOS',s:2,n:2,hot:[2]});
    s += T(650,62,'VP por vértice = CF × DF',{c:'tk',a:'start',s:2,n:2,hot:[2],size:10.5});
    s += T(650,84,'ativos',{c:'t2',a:'start',s:2,n:2,size:11}) + T(650,184,'passivos',{c:'t2',a:'start',s:2,n:2,size:11});
    s += D.bars({x:656,y:90,w:176,h:66,vals:PVAk,max:26,gap:4,s:2,n:2});
    s += D.bars({x:656,y:190,w:176,h:66,vals:PVLk,max:26,gap:4,s:2,n:2,op:.5});
    s += T(744,272,'curto  →  longo',{c:'tm',s:2,n:2,size:10});
    s += D.edge([[836,123],[851,123]],{s:2,n:2,flow:false});
    s += D.edge([[836,223],[851,223]],{s:2,n:2,flow:false});
    s += D.op({x:866,y:123,r:15,t:'Σ',s:2,n:2});
    s += D.op({x:866,y:223,r:15,t:'Σ',s:2,n:2});
    s += T(918,128,nf(PVA,2),{c:'tmb',a:'end',s:2,n:2,hot:[2],size:12}) ;
    s += T(918,228,nf(PVL,2),{c:'tmb',a:'end',s:2,n:2,hot:[2],size:12});
    s += T(908,104,'VP ativos',{c:'t2',a:'end',s:2,n:2,size:10.5}) + T(908,204,'VP passivos',{c:'t2',a:'end',s:2,n:2,size:10.5});
    s += T(866,176,'−',{c:'t1',s:2,n:2,hot:[2],size:20});
    s += D.edge([[866,238],[866,276]],{s:2,n:2,flow:false});
    s += D.box({x:790,y:276,w:146,h:48,t:'EVE '+nf(EVE0,2)+' bi',sub:'valor econômico do PL',s:2,n:2});
    /* 4 · SEIS CHOQUES */
    s += D.edge([[790,340],[790,362]],{s:3,n:3,flow:false});
    s += D.plate({x:636,y:362,w:308,h:184,label:'SEIS CHOQUES · BRL',s:3,n:3,hot:[3]});
    SC.forEach((c,i)=>{
      const x0 = 650+(i%3)*98, y0 = 380+Math.floor(i/3)*82, zy = y0+42, xs = t => x0+4+t/12*84;
      s += T(x0+46,y0+12,c.n,{c:'t2',s:3,n:3,hot:[3],size:10.5});
      s += D.curve(`M${x0+4} ${zy} L${x0+88} ${zy}`,{s:3,n:3,col:'#6f7d8f',w:1});
      s += D.curve(pth(t=>c.f(t)*1e4,xs,v=>zy-v*.05,0,12,24),{s:3,n:3,hot:[3],w:2.4});
    });
    s += T(790,540,'escala: ±500 bp · prazo 0–12 anos',{c:'tm',s:3,n:3,size:10});
    /* 5 · REPRECIFICAÇÃO */
    s += D.edge([[636,454],[616,454]],{s:4,n:4,flow:false});
    s += D.plate({x:336,y:362,w:280,h:184,label:'REPRECIFICAÇÃO · ΔEVE',s:4,n:4,hot:[4]});
    s += D.curve('M350 454 L604 454',{s:4,n:4,col:'#6f7d8f',w:1.2});
    DEVE.forEach((v,i)=>{
      const cx = 370+i*43, h = Math.abs(v)*22;
      s += rect(cx-13, v<0 ? 454 : 454-h, 26, h, {s:4,n:4,op:v<0?.9:.45});
      s += T(cx, v<0 ? 454+h+12 : 454-h-5, nf(v,2), {c:'tmb',s:4,n:4,hot:[4],size:10});
      s += T(cx, 536, SC[i].s, {c:'tm',s:4,n:4,size:10});
    });
    s += T(352,384,'R$ bi',{c:'tm',a:'start',s:4,n:4,size:10});
    s += T(476,397,'ativos −'+nf(-dPVA,2)+' · passivos −'+nf(-dPVL,2),{c:'t2',s:4,n:4,hot:[4],size:10.5});
    /* 6 · OUTLIER */
    s += D.edge([[336,454],[316,454]],{s:5,n:5,flow:false});
    s += D.plate({x:16,y:362,w:300,h:184,label:'TESTE DE OUTLIER · NÍVEL I',s:5,n:5,hot:[5]});
    const XO = p => 40 + p/30*250, worst = -Math.min(...DEVE)/T1*100, worstH = -Math.min(...DEVEH)/T1*100;
    s += T(40,402,'pior choque, sem hedge',{c:'t2',a:'start',s:5,n:5,hot:[5],size:11});
    s += `<rect class="grx" x="40" y="408" width="${(XO(worst)-40).toFixed(1)}" height="18" rx="2" fill="var(--bc)" fill-opacity=".85" ${D.dat({s:5,n:5})}/>`;
    s += T(XO(worst)+6,422,nf(worst,1)+'%',{c:'tmb',a:'start',s:5,n:5,hot:[5]});
    s += T(40,450,'com swap pré × DI de 10 bi',{c:'t2',a:'start',s:5,n:5,hot:[5],size:11});
    s += `<rect class="grx" x="40" y="456" width="${(XO(worstH)-40).toFixed(1)}" height="18" rx="2" fill="var(--bc)" fill-opacity=".45" ${D.dat({s:5,n:5})}/>`;
    s += T(XO(worstH)+6,470,nf(worstH,1)+'%',{c:'tmb',a:'start',s:5,n:5,hot:[5]});
    s += D.curve(`M${XO(15)} 392 L${XO(15)} 486`,{s:5,n:5,hot:[5],c:'dash',col:DL.hue(4),w:1.8});
    s += D.curve('M40 488 L290 488',{s:5,n:5,col:'#6f7d8f',w:1});
    s += T(40,502,'0%',{c:'tm',s:5,n:5,size:10}) + T(XO(15),502,'15% · outlier',{c:'tmb',s:5,n:5,hot:[5],size:10.5}) + T(290,502,'30%',{c:'tm',s:5,n:5,size:10});
    s += T(166,530,'perda de EVE ÷ Nível I (10 bi)',{c:'t2',s:5,n:5,size:10.5});
    return s;
  },
  steps:[
    {t:'Fluxos por vértice', d:'$CF$ em faixas de prazo', cap:'Cada contrato vira fluxos de principal e juros, alocados por data de repactuação nos vértices de Basileia (19 faixas; aqui, 8). Depósitos sem vencimento entram por modelo comportamental, com prazo médio de até 5 anos. O patrimônio líquido fica de fora: o EVE mede o valor que sobra para ele.',
      ex:'\\textstyle\\sum CF_A=119\\;\\;\\;\\sum CF_P=98\\;\\;\\text{(R\\$ bi)}'},
    {t:'Curva e desconto', d:'$DF(t)=e^{-r(t)\\,t}$', cap:'Os fluxos são descontados pela curva livre de risco (no Brasil, a curva pré de DI). O fator de desconto cai com o prazo: um real em 4 anos vale R$ 0,61 hoje com a taxa de 12,3% ao ano. É essa queda que torna os fluxos longos mais sensíveis a juros.',
      ex:'DF(4)=e^{-0{,}123\\times4}=0{,}611'},
    {t:'EVE base', d:'$VP_A-VP_P$', cap:'Somando fluxo × fator, o valor presente dos ativos é 98,75 bi e o dos passivos 87,17 bi. O valor econômico do patrimônio (economic value of equity, EVE) é a diferença: 11,58 bi. É o que sobraria se a carteira fosse liquidada hoje a valor de mercado.',
      ex:'EVE=98{,}75-87{,}17=11{,}58\\text{ bi}'},
    {t:'Seis choques', d:'paralelo, inclinação, curto', cap:'Basileia aplica seis choques à curva: paralelo para cima e para baixo, inclinação (steepener), achatamento (flattener) e curto para cima e para baixo. No real: 400 bp paralelos, 500 no curto e 300 no longo. Os choques curtos decaem com e<sup>−t/4</sup> e há um piso para taxas negativas.',
      ex:'\\Delta R_{\\text{curto}}(t)=500\\,e^{-t/4}\\;\\text{bp}'},
    {t:'Reprecificar', d:'$\\Delta EVE_i$ por cenário', cap:'Cada cenário gera uma curva nova e o balanço é descontado de novo: ativos longos perdem mais valor que passivos curtos. No paralelo +400 bp, o VP dos ativos cai 4,99 bi, o dos passivos 2,85 bi e o EVE 2,14 bi. Quedas de juros fazem o contrário e geram ganho.',
      ex:'\\Delta EVE=-4{,}99-(-2{,}85)=-2{,}14\\text{ bi}'},
    {t:'Teste de outlier', d:'pior perda vs 15% do Nível I', cap:'A medida de risco é a maior perda entre os seis choques. Aqui é −2,14 bi, 21% do capital de Nível I (10 bi), acima do limite de 15% do teste de outlier: o supervisor pode exigir hedge ou capital. Um swap pré × DI de 10 bi (2,5 anos) reduz a perda para 12%.',
      ex:'\\tfrac{2{,}14}{10}=21{,}4\\%>15\\%\\;\\Rightarrow\\;\\text{outlier}'}
  ],
  fm:[
    {n:0, tex:'CF_{A,k},\\;CF_{P,k},\\quad k=1,\\dots,19', lbl:'fluxos de ativos e passivos por vértice (padrão d368)'},
    {n:1, tex:'DF(t_k)=e^{-r(t_k)\\,t_k}', lbl:'fator de desconto na curva livre de risco'},
    {n:2, tex:'EVE=\\sum_k\\big(CF_{A,k}-CF_{P,k}\\big)\\,DF(t_k)', lbl:'valor econômico do patrimônio (sem o próprio PL)'},
    {n:3, tex:'\\Delta R_c=R_c\\,e^{-t/4},\\;\\;\\Delta R_l=R_l\\,(1-e^{-t/4})', lbl:'formas dos choques curto e longo (BRL: R<sub>c</sub> = 500, R<sub>l</sub> = 300 bp)'},
    {n:3, tex:'\\text{steep}=-0{,}65|\\Delta R_c|+0{,}9|\\Delta R_l|', lbl:'inclinação; achatamento = +0,8|ΔR<sub>c</sub>| − 0,6|ΔR<sub>l</sub>|'},
    {n:4, tex:'\\Delta EVE_i=EVE_i-EVE_0,\\quad i=1,\\dots,6', lbl:'reprecificação em cada um dos seis cenários'},
    {n:5, tex:'\\max_i\\big(-\\Delta EVE_i\\big)\\le15\\%\\cdot\\text{Nível I}', lbl:'teste de outlier supervisório (BCBS d368)'}
  ],
  charts:[
    {name:'ΔEVE por choque', prov:'calc', note:'Fluxos ilustrativos em 8 vértices, curva pré de 11% a 12,5% e os seis choques BRL do padrão d368, com o piso pós-choque. Sem hedge, o paralelo +400 bp tira 21,4% do Nível I (outlier); com um swap pré × DI de 10 bi, a pior perda cai para 12,1%.',
      fn: api => vdiv({cats:SC.map(c=>c.n), series:[{name:'sem hedge', vals:DEVE.map(v=>v/T1*100), col:DL.SER[0]},{name:'com swap pré × DI (10 bi)', vals:DEVEH.map(v=>v/T1*100), col:DL.SER[1]}],
        min:-30, max:30, yt:[-30,-20,-10,0,10,20,30], yl:'ΔEVE (% do Nível I)', unit:'%', fmt:v=>api.nf(v,1), ref:{v:-15, label:'limite de outlier: −15% do Nível I'}, hl:[0]})(api)},
    {name:'Convexidade do EVE', prov:'calc', note:'ΔEVE exato para choques paralelos de −500 a +500 bp contra as aproximações de 1ª ordem (duração) e de 2ª ordem (duração + convexidade), com derivadas numéricas da mesma carteira. A reta subestima o ganho na queda e superestima a perda na alta.',
      fn: api => { const h = 1e-4, eu = eve(()=>h), ed = eve(()=>-h), d1 = (eu-ed)/(2*h), d2 = (eu+ed-2*EVE0)/(h*h);
        const B = Array.from({length:21},(_,i)=>-500+i*50);
        return DL.C.lines({xmin:-500, xmax:500, ymin:-6, ymax:7, xl:'choque paralelo (bp)', yl:'ΔEVE (R$ bi)', xt:[-500,-250,0,250,500], yt:[-6,-4,-2,0,2,4,6], xf:v=>String(v).replace('-','−'), yf:v=>api.nf(v,0).replace('-','−'), tf:v=>api.nf(v,2),
          series:[{name:'exato (reprecificação)', pts:B.map(b=>[b, eve(()=>b/1e4)-EVE0]), col:DL.SER[0], w:2.6},{name:'1ª ordem (duração)', pts:B.map(b=>[b, d1*b/1e4]), col:DL.SER[1], dash:[5,4]},{name:'2ª ordem (+ convexidade)', pts:B.map(b=>[b, d1*b/1e4+.5*d2*(b/1e4)**2]), col:DL.SER[2], dash:[2,3]}], dur:2200})(api); }}
  ],
  cards:{
    oque:'Medida de IRRBB pela ótica do <b>valor</b>: o valor presente de todos os fluxos de ativos menos o de passivos da carteira bancária, recalculado sob choques de curva.',
    intuicao:'Ativo longo e funding curto é uma aposta em juros estáveis: quando a curva sobe, o valor do que o banco tem a receber cai mais do que o valor do que ele deve.',
    quando:'IRRBB regulatório (Pilar 2, divulgação e teste de outlier), limites de risco, desenho de hedge com swaps e futuros de DI, e decisões de prazo da carteira.',
    limite:'É uma foto estática (sem novos negócios), depende de hipóteses de pré-pagamento e de depósitos sem vencimento e ignora o tempo até a perda aparecer no resultado (o NII cobre isso).',
    custo:'Leve: reprecificar os fluxos em 6 curvas é O(vértices × cenários). O trabalho pesado está em gerar fluxos contrato a contrato e em calibrar o comportamento.'
  },
  refs:[
    {k:'paper', t:'Basel Committee on Banking Supervision (2016). Standards: Interest rate risk in the banking book. Basileia: BIS (d368).', u:'https://www.bis.org/bcbs/publ/d368.htm'},
    {k:'paper', t:'Basel Committee on Banking Supervision (2004). Principles for the management and supervision of interest rate risk. Basileia: BIS (bcbs108).', u:'https://www.bis.org/publ/bcbs108.htm'},
    {k:'read', t:'Banco Central do Brasil (2018). Circular nº 3.876: metodologia de mensuração do risco de taxa de juros da carteira bancária (IRRBB).'},
    {k:'read', t:'European Banking Authority (2018). Guidelines on the management of interest rate risk arising from non-trading book activities (EBA/GL/2018/02).'}
  ],
  books:[]
});
})();
