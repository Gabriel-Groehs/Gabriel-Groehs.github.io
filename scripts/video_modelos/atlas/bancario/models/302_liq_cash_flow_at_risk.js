/* Cash-Flow-at-Risk pela abordagem de comparáveis — Stein, Usher, LaGattuta & Youngen (2001).
   Diagrama: previsão AR(1) do caixa operacional escalado pelo ativo, surpresas de caixa, células de pares
   (porte × volatilidade), distribuição agrupada com quantil de 5%, CFaR em R$ e colchão de caixa.
   Distribuição ilustrativa dos erros: mistura 90% N(0,035; 0,11) + 10% N(−0,315; 0,15), média zero. */
(function(){
const W = .10, SH = .035, M2 = -.35, S1 = .11, S2 = .15;
const erf = x => { const s = Math.sign(x), a = Math.abs(x), t = 1/(1+.3275911*a); return s*(1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-a*a)); };
const Phi = z => .5*(1+erf(z/Math.SQRT2));
const pdfN = (x,m,s) => Math.exp(-.5*((x-m)/s)**2)/(s*Math.sqrt(2*Math.PI));
const cdf = x => (1-W)*Phi((x-SH)/S1) + W*Phi((x-M2-SH)/S2);
const pdf = x => (1-W)*pdfN(x,SH,S1) + W*pdfN(x,M2+SH,S2);
const quant = (F,a) => { let lo = -4, hi = 4; for (let i=0;i<70;i++){ const m = (lo+hi)/2; if (F(m)<a) lo = m; else hi = m; } return (lo+hi)/2; };
const SD = Math.sqrt((1-W)*(S1*S1+SH*SH) + W*(S2*S2+(M2+SH)**2));      /* ≈ 0,155 (média zero) */
const zq = a => quant(Phi, a);
const A = 80000, ECF = 360;                                               /* ativo e caixa previsto, R$ mi */
const HIST = [.42,.47,.39,.50,.44,.48,.36,.52,.45,.49,.41,.47];

DL.model({
  id:'cash_flow_at_risk', name:'Cash-Flow-at-Risk', full:'CFaR pela abordagem de comparáveis', year:2001,
  authors:'Jeremy Stein, Stephen Usher, Daniel LaGattuta & Jeff Youngen', venue:'Journal of Applied Corporate Finance 13(4)',
  fam:'liq', tipo:'gen', apps:['ts','tab'],
  summary:'Quanto o caixa operacional pode ficar abaixo do previsto num trimestre ruim? O CFaR responde com o quantil de 5% das surpresas de caixa de pares parecidos, e vira colchão e plano de funding.',
  diaTitle:'previsão, surpresas, pares, quantil e colchão',
  vb:'0 0 960 540',
  legend:['box','op','edge'],
  diagram: D => {
    const rect = (x,y,w,h,op,o,extra) => `<rect class="grx" x="${(+x).toFixed(1)}" y="${(+y).toFixed(1)}" width="${(+w).toFixed(1)}" height="${(+h).toFixed(1)}" rx="2.5" fill="var(--bc)" fill-opacity="${op}" ${extra||''} ${D.dat(o)}/>`;
    const line = (x1,y1,x2,y2,o,dash,op) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--bc)" stroke-opacity="${op||.75}" stroke-width="1.3"${dash?' stroke-dasharray="5 4"':''} ${D.dat(o)}/>`;
    const dot = (x,y,r,o,hollow) => `<circle cx="${x}" cy="${y}" r="${r}" ${hollow?'fill="none" stroke="var(--bc)" stroke-width="2"':'fill="var(--bc)"'} ${D.dat(o)}/>`;
    /* P1: série e previsão */
    const xq = q => 56+q*19, yv = v => 222-(v-.25)*400;
    const path = 'M'+HIST.map((v,q)=>`${xq(q)} ${yv(v).toFixed(1)}`).join(' L');
    /* P2: células de pares */
    const CNT = [[310,280,190],[260,420,240],[150,210,120]];
    let grid = '';
    CNT.forEach((r,i)=>r.forEach((c,j)=>{ const x = 420+j*54, y = 84+i*54, hit = i===1&&j===1;
      grid += rect(x, y, 50, 50, (hit?.75:.12+.35*c/420).toFixed(2), {s:2, n:2, hot:hit?[2]:[], style:`transition-delay:${(i*3+j)*40}ms`});
      grid += D.txt(x+25, y+30, String(c), {c:'tmb', size:12, s:2, n:2, hot:hit?[2]:[]}); }));
    /* P3: histograma da mistura */
    const nb = 16, e0 = -.8, bw = .08, mass = Array.from({length:nb},(_,i)=>cdf(e0+(i+1)*bw)-cdf(e0+i*bw)), mm = Math.max(...mass);
    const hx = v => 668+(v+.8)/1.28*256, q5 = quant(cdf,.05), n5 = -1.645*SD;
    let hist = '';
    mass.forEach((m,i)=>{ const h = 130*m/mm, tail = e0+(i+1)*bw <= -.319; hist += rect(668+i*16, 206-h, 14, Math.max(1,h), tail?.95:.45, {s:3, n:tail?4:3, hot:[3], style:`transition-delay:${i*45}ms`}); });
    /* P5: cascata (R$ mi) */
    const K = .42, Y0 = 492, CF = Math.round(-q5*A/100), WORST = ECF-CF, NEED = 210, BUF = NEED-WORST;
    const wf = [
      {x:50, y1:Y0-ECF*K, y2:Y0, v:String(ECF), l:'E[CF]', op:.8, n:5},
      {x:140, y1:Y0-ECF*K, y2:Y0-WORST*K, v:'−'+CF, l:'− CFaR', op:.4, n:4},
      {x:230, y1:Y0-WORST*K, y2:Y0, v:String(WORST), l:'pior 5%', op:.8, n:5},
      {x:370, y1:Y0-150*K, y2:Y0, v:'150', l:'JCP', op:.55, n:5},
      {x:460, y1:Y0-NEED*K, y2:Y0-150*K, v:'60', l:'TI/capex', op:.55, n:5},
      {x:550, y1:Y0-NEED*K, y2:Y0-WORST*K, v:String(BUF), l:'colchão', op:.95, n:5}];
    return `
    ${D.plate({x:16,y:28,w:300,h:242,label:'PREVISÃO · CF / ATIVO (%)',s:0,n:0,hot:[0,1]})}
    ${line(48,222,302,222,{s:0,n:0,hot:[]},false,.5)}
    ${D.txt(44,yv(.3)+4,'0,3',{c:'tm',a:'end',size:10.5,s:0,n:0})}${D.txt(44,yv(.5)+4,'0,5',{c:'tm',a:'end',size:10.5,s:0,n:0})}
    ${line(48,yv(.5),302,yv(.5),{s:0,n:0,hot:[]},true,.25)}
    ${D.curve(path,{s:0,n:0,hot:[0],w:1.8})}
    ${HIST.map((v,q)=>dot(xq(q),yv(v).toFixed(1),2.8,{s:0,n:0,hot:[]})).join('')}
    ${D.edge([[xq(11),yv(.47)],[xq(12)-4,yv(.45)-1]],{s:0,n:0,dash:true,noarrow:true,flow:false})}
    ${dot(xq(12),yv(.45),5.5,{s:0,n:0,hot:[0]},true)}
    ${line(xq(12),yv(.45)-8,xq(12),84,{s:0,n:0,hot:[]},true,.5)}
    ${D.txt(232,78,'previsto Ê = 0,45',{c:'tmb',size:11,s:0,n:0,hot:[0]})}
    ${D.edge([[xq(12),yv(.45)+7],[xq(12),yv(.31)-7]],{s:1,n:1,flow:false})}
    ${dot(xq(12),yv(.31),5.5,{s:1,n:1})}
    ${D.txt(276,213,'e = −0,14',{c:'tmb',a:'end',size:11.5,s:1,n:1,hot:[1]})}
    ${D.txt(xq(3),238,'t−8',{c:'tm',size:10.5,s:0,n:0})}${D.txt(xq(7),238,'t−4',{c:'tm',size:10.5,s:0,n:0})}${D.txt(xq(11),238,'t',{c:'tm',size:10.5,s:0,n:0})}${D.txt(294,238,'t+1',{c:'tm',size:10.5,s:0,n:0})}
    ${D.txt(166,259,'ĉ = a + b·c + sazonal',{c:'tm',size:11,s:0,n:0,hot:[0]})}

    ${D.plate({x:332,y:28,w:300,h:242,label:'COMPARÁVEIS · PARES',s:2,n:2,hot:[2]})}
    ${D.txt(380,76,'porte ↓',{c:'t2',size:10.5,s:2,n:2})}
    ${['σ baixa','σ média','σ alta'].map((t,j)=>D.txt(445+j*54,76,t,{c:'tm',size:10.5,s:2,n:2})).join('')}
    ${['pequeno','médio','grande'].map((t,i)=>D.txt(412,113+i*54,t,{c:'t2',a:'end',size:11,s:2,n:2})).join('')}
    ${grid}
    <rect x="472" y="136" width="54" height="54" rx="4" fill="none" stroke="var(--bc)" stroke-width="2.4" ${D.dat({s:2,n:2})}/>
    ${D.txt(499,260,'célula do banco: n = 420 trimestres',{c:'t2',size:11,s:2,n:2,hot:[2]})}

    ${D.plate({x:648,y:28,w:296,h:242,label:'DISTRIBUIÇÃO AGRUPADA',s:3,n:3,hot:[3]})}
    ${line(664,206,930,206,{s:3,n:3,hot:[]},false,.5)}
    ${hist}
    ${line(hx(q5).toFixed(1),68,hx(q5).toFixed(1),214,{s:3,n:4,hot:[3]},true,1)}
    ${D.txt(hx(q5)-6,88,'q₅% = −0,32',{c:'tmb',a:'end',size:11.5,s:3,n:4,hot:[3]})}
    ${line(hx(n5).toFixed(1),100,hx(n5).toFixed(1),232,{s:3,n:3,hot:[]},true,.45)}
    ${D.txt(hx(n5)+5,243,'normal: −0,26',{c:'tm',a:'start',size:10.5,s:3,n:3})}
    ${[[-.8,'−0,8'],[-.4,'−0,4'],[0,'0'],[.4,'+0,4']].map(([v,t])=>D.txt(hx(v),222,t,{c:'tm',size:10.5,s:3,n:3})).join('')}
    ${D.txt(720,262,'σ = 0,16 pp',{c:'t2',size:11,s:3,n:3})}

    ${D.plate({x:648,y:292,w:296,h:236,label:'CFaR · PRÓXIMO TRIMESTRE',s:4,n:4,hot:[4]})}
    ${D.box({x:664,y:316,w:264,h:34,t:'q₅% = −0,317% do ativo',fs:13,s:4,n:4})}
    ${D.op({x:796,y:368,r:12,t:'×',s:4,n:4})}
    ${D.box({x:664,y:386,w:264,h:34,t:'ativo total A = R$ 80 bi',fs:13,s:4,n:4,badge:false})}
    ${D.edge([[796,420],[796,436]],{s:4,n:4,flow:false})}
    ${D.box({x:664,y:436,w:264,h:44,t:'CFaR₉₅ = R$ '+CF+' mi',sub:'queda do caixa no pior 5%',c:'dark',fs:14,s:4,n:4,badge:false})}
    ${D.txt(796,506,`pior caixa = ${ECF} − ${CF} = ${WORST}`,{c:'tmb',size:11.5,s:4,n:4,hot:[4]})}

    ${D.plate({x:16,y:292,w:616,h:236,label:'COLCHÃO E PLANO DE CAIXA · R$ MI',s:5,n:5,hot:[5]})}
    ${D.txt(170,322,'caixa operacional',{c:'t2',size:11,s:5,n:5})}
    ${D.txt(490,322,'compromissos e colchão',{c:'t2',size:11,s:5,n:5})}
    ${line(40,Y0,620,Y0,{s:5,n:5,hot:[]},false,.5)}
    ${line(110,Y0-ECF*K,140,Y0-ECF*K,{s:5,n:5,hot:[]},true,.6)}
    ${line(200,Y0-WORST*K,230,Y0-WORST*K,{s:5,n:5,hot:[]},true,.6)}
    ${line(290,Y0-WORST*K,550,Y0-WORST*K,{s:5,n:4,hot:[]},true,.4)}
    ${line(520,Y0-NEED*K,550,Y0-NEED*K,{s:5,n:5,hot:[]},true,.6)}
    ${wf.map((b,i)=>rect(b.x, b.y1, 60, b.y2-b.y1, b.op, {s:5, n:b.n, hot:[5], style:`transition-delay:${i*80}ms`})
      + D.txt(b.x+30, b.y1-6, b.v, {c:'tmb', size:11.5, s:5, n:5, hot:i===5?[5]:[]})
      + D.txt(b.x+30, 512, b.l, {c:'t2', size:11, s:5, n:5})).join('')}
    `;
  },
  steps:[
    {t:'Previsão do caixa', d:'$\\hat c_{t+1}=a+b\\,c_t$', cap:'O ponto de partida é a previsão do caixa operacional do próximo trimestre, escalado pelo ativo (c = CF/A). Um AR(1) com sazonalidade, estimado no histórico do banco, prevê 0,45% do ativo.',
      ex:'\\hat c_{t+1}=0{,}12+0{,}73\\cdot0{,}45=0{,}45\\%', sym:[['c_t=CF_t/A_{t-1}','caixa operacional por ativo'],['b','persistência do AR(1)']]},
    {t:'Surpresa', d:'erro $e=c-\\hat c$', cap:'A matéria-prima do CFaR é a surpresa: quanto o caixa realizado ficou abaixo ou acima do previsto, em pontos do ativo. Um trimestre ruim, com 0,31% realizado, gera erro de −0,14.',
      ex:'e=0{,}31\\%-0{,}45\\%=-0{,}14\\text{ pp}', sym:[['e_{i,t}','surpresa de caixa'],['A_{t-1}','ativo, para comparar bancos']]},
    {t:'Comparáveis', d:'pares por porte e $\\sigma$', cap:'Um banco sozinho tem poucos trimestres, e crises são raras. Stein e coautores juntam as surpresas de pares parecidos (porte, volatilidade e rentabilidade) e usam a célula do banco, com 420 trimestres.',
      ex:'n_{\\text{célula}}=420\\text{ trimestres de pares}', sym:[['k','célula de comparáveis'],['\\mathcal{E}_k','erros agrupados']]},
    {t:'Quantil 5%', d:'$q_{5\\%}$ empírico', cap:'As surpresas agrupadas formam a distribuição empírica do choque de caixa. Seu quantil de 5% é −0,32 ponto do ativo, mais fundo que os −0,26 de uma normal com a mesma variância.',
      ex:'q_{5\\%}=-0{,}32\\quad q^{N}_{5\\%}=-1{,}645\\,\\sigma=-0{,}26', sym:[['\\hat F_k','distribuição empírica'],['\\alpha=5\\%','nível de cauda']]},
    {t:'CFaR', d:'$CFaR=-q_{5\\%}\\,A$', cap:'Multiplicado pelo ativo, o quantil vira o CFaR: a queda de caixa, frente ao previsto, só superada em 5% dos trimestres. Com ativo de R$ 80 bi, são R$ 254 mi abaixo do previsto.',
      ex:'CFaR=0{,}317\\%\\times80\\text{ bi}\\approx254\\text{ mi}', sym:[['CFaR_{95}','perda de caixa no quantil'],['A','ativo total']]},
    {t:'Colchão', d:'pior caixa × compromissos', cap:'No pior 5%, o caixa operacional cai de R$ 360 mi para R$ 106 mi, mas o trimestre tem R$ 210 mi de JCP e investimentos. A tesouraria reserva colchão ou linha de R$ 104 mi para cobrir a diferença.',
      ex:'colchão=(150+60)-(360-254)=104\\text{ mi}', sym:[['C','saídas comprometidas'],['\\widehat{CF}-CFaR','caixa no pior 5%']]}
  ],
  fm:[
    {n:0, tex:'\\hat c_{t+1}=a+b\\,c_t+\\gamma_{Q(t+1)}', lbl:'previsão AR(1) com efeito do trimestre'},
    {n:1, tex:'e_{i,t}=\\frac{CF_{i,t}-\\widehat{CF}_{i,t}}{A_{i,t-1}}', lbl:'surpresa de caixa em pontos do ativo'},
    {n:2, tex:'\\mathcal{E}_k=\\{\\,e_{i,t}:\\ i\\in k\\,\\}', lbl:'surpresas agrupadas dos pares da célula k'},
    {n:3, tex:'q_\\alpha=\\inf\\{\\,e:\\ \\hat F_k(e)\\ge\\alpha\\,\\}', lbl:'quantil empírico, α = 5%'},
    {n:4, tex:'CFaR_{1-\\alpha}=-q_\\alpha\\,A_t', lbl:'perda de caixa no quantil, em reais'},
    {n:5, tex:'B=\\max\\{0,\\ C-(\\widehat{CF}-CFaR)\\}', lbl:'colchão B para os compromissos C no pior 5%'}
  ],
  charts:[
    {name:'Cauda dos comparáveis', prov:'sim', note:'Distribuição ilustrativa das surpresas agrupadas: 90% de trimestres normais e 10% de choque, média zero e σ = 0,16 pp. No 5% a cauda dá −0,32 contra −0,26 da normal; no 1%, −0,51 contra −0,36.',
      fn: api => {
        const {ctx} = api, bw = .04, E0 = -.92, nb = 36;
        const bins = Array.from({length:nb},(_,i)=>{ const a = E0+i*bw; return {a, d:(cdf(a+bw)-cdf(a))/bw}; });
        const F = api.frame({l:44, r:14, t:30, b:38, xmin:-.92, xmax:.52, ymin:0, ymax:3.7, xt:[-.8,-.6,-.4,-.2,0,.2,.4], xf:v=>api.nf(v,1), yt:[0,1,2,3], yf:v=>api.nf(v,0), xl:'surpresa de caixa e (pp do ativo por trimestre)', yl:'densidade'});
        const q5 = quant(cdf,.05), q1 = quant(cdf,.01), n5 = zq(.05)*SD, n1 = zq(.01)*SD;
        api.legend([{name:'pares agrupados', col:DL.SER[0]},{name:'cauda abaixo de q₅%', col:DL.SER[4]},{name:'normal com o mesmo σ', col:DL.SER[1], type:'dash'}]);
        api.table(['quantil','pares (pp)','normal (pp)','CFaR pares (R$ mi)','CFaR normal (R$ mi)'], [[ '5%', api.nf(q5,3), api.nf(n5,3), api.nf(-q5*A/100,0), api.nf(-n5*A/100,0)],['1%', api.nf(q1,3), api.nf(n1,3), api.nf(-q1*A/100,0), api.nf(-n1*A/100,0)]]);
        const NP = Array.from({length:145},(_,i)=>{ const x = -.92+i*.01; return [x, pdfN(x,0,SD)]; });
        const t0 = api.now(); let hx = null;
        const vline = (v, col, dash, lab, ly, al) => { const x = F.X(v); ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 1.6; if (dash) ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(x, F.y0+ly-10); ctx.lineTo(x, F.y1); ctx.stroke(); ctx.restore(); api.text(lab, x+(al==='right'?-4:4), F.y0+ly, {size:10.5, col:DL.TOK.t1, weight:700, align:al||'left'}); };
        function draw(){
          const t = (api.now()-t0)/2400, p = api.STILL?1:api.easeIO(t);
          api.clear(); F.draw();
          bins.forEach((b,i)=>{ const q = api.clamp(p*1.6-i*.015), x0 = F.X(b.a)+1, x1 = F.X(b.a+bw)-1, y = F.Y(b.d*q);
            ctx.fillStyle = b.a+bw <= q5+1e-9 ? DL.SER[4] : DL.SER[0]; ctx.globalAlpha = hx!=null && Math.abs(hx-(b.a+bw/2))<bw/2 ? 1 : .7; ctx.fillRect(x0, y, x1-x0, F.y1-y); ctx.globalAlpha = 1; });
          api.line(F, NP, {col:DL.SER[1], w:2, dash:[6,4], prog:p});
          if (p>=1){
            vline(q5, DL.SER[4], null, 'q₅% pares = '+api.nf(q5,2), -8, 'right');
            vline(n5, DL.SER[1], [4,3], 'normal '+api.nf(n5,2), 8, 'left');
            vline(q1, DL.SER[4], null, 'q₁% = '+api.nf(q1,2), 30, 'right');
            vline(n1, DL.SER[1], [4,3], api.nf(n1,2), 46, 'left');
          }
          return t < 1.05;
        }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null || x<F.x0 || x>F.x1){ hx = null; api.untip(); draw(); return; } hx = F.IX(x); draw(); const b = bins.find(b=>hx>=b.a && hx<b.a+bw);
          if (b) api.tip(`<b>e ∈ [${api.nf(b.a,2)}; ${api.nf(b.a+bw,2)})</b><br>densidade pares ${api.nf(b.d,2)}<br>normal ${api.nf(pdfN(b.a+bw/2,0,SD),2)}<br>P(e &lt; ${api.nf(b.a+bw,2)}) = ${api.nf(cdf(b.a+bw)*100,1)}%`, x, y); });
        return {};
      }},
    {name:'CFaR × confiança', prov:'calc', note:'CFaR em R$ mi para o ativo de R$ 80 bi, como função do nível de cauda α, com a mistura dos pares e com a normal de mesmo σ. As curvas quase coincidem em 5% e se afastam na cauda: em 1% a normal subestima o CFaR em cerca de 30%.',
      fn: api => {
        const al = Array.from({length:60},(_,i)=>.005+i*.0016);
        const pm = al.map(a=>[+(a*100).toFixed(2), -quant(cdf,a)*A/100]), pn = al.map(a=>[+(a*100).toFixed(2), -zq(a)*SD*A/100]);
        return DL.C.lines({xmin:.5, xmax:10, ymin:0, ymax:520, xl:'α (% de trimestres na cauda)', yl:'CFaR (R$ mi)', xt:[1,2.5,5,7.5,10], yt:[0,100,200,300,400,500], xf:v=>api.nf(v,1), tf:v=>api.nf(v,0), endLabels:true,
          series:[{name:'pares (mistura)', pts:pm, col:DL.SER[4], w:2.4},{name:'normal', pts:pn, col:DL.SER[1], dash:[6,4], w:2, ldy:-6}], marks:[{x:5, label:'α = 5%'},{x:1, label:'1%'}]})(api);
      }}
  ],
  cards:{
    oque:'Medida de risco de fluxo de caixa: a queda do caixa operacional, frente ao previsto, que só é superada com probabilidade α num horizonte, estimada a partir das surpresas de pares comparáveis.',
    intuicao:'Em vez de esperar décadas de dados do próprio banco, empresta a experiência de pares parecidos para enxergar a cauda dos trimestres ruins.',
    quando:'Planejamento de caixa e funding, política de dividendos e JCP, limites de alavancagem e análise da capacidade de pagamento de clientes corporativos.',
    limite:'Depende da escolha dos pares e do modelo de previsão; mistura ciclos diferentes e não enxerga choques sem precedente na amostra.',
    custo:'Barato: uma regressão por série e quantis empíricos. O trabalho está em montar o painel de pares, por exemplo com o IF.data do BCB.'
  },
  refs:[
    {k:'paper', t:'Stein, J. C.; Usher, S. E.; LaGattuta, D.; Youngen, J. (2001). A comparables approach to measuring cashflow-at-risk for non-financial firms. Journal of Applied Corporate Finance, 13(4), 100–109.', u:'https://doi.org/10.1111/j.1745-6622.2001.tb00430.x'},
    {k:'read', t:'RiskMetrics Group (1999). CorporateMetrics: Technical Document. New York: RiskMetrics Group.'},
    {k:'read', t:'Jorion, P. (2007). Value at Risk: The New Benchmark for Managing Financial Risk. 3. ed. New York: McGraw-Hill.'}
  ],
  books:[]
});
})();
