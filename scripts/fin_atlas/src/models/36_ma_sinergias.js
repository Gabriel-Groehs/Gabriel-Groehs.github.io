/* Sinergias — Bradley, Desai & Kim (JFE 1988): ganhos sinérgicos de uma aquisição e a divisão entre alvo e comprador.
   Exemplo: o Banco Comprador adquire o Banco Alvo (valor de mercado 1.100, prêmio 20% = 220). Sinergia de custo: 60 agências sobrepostas × R$ 1,5 mi = 90/ano
   (85% de êxito, rampa 40/80/100%). Receita: 3% de venda cruzada sobre 900, margem líquida 50%, 50% de êxito. Integração 150 (60/30/10). IR 34%, taxa 10%.
   Tudo sai de run(); contas conferidas em Python. */
(function(){
/* ---------- modelo de cálculo (R$ milhões) ---------- */
const P = {br:60, perBr:1.5, pC:.85, rev:900, xs:.03, flow:.5, pR:.5, ramp:[.4,.8,1], integ:150, sched:[.6,.3,.1], tax:.34, r:.10, mcap:1100, prem:.20, nAg:200};
const ST = {pC:.5, pR:0, integ:225};   /* estresse de execução */
function run(x){
  const o = Object.assign({}, P, x||{}), df = t=>1/Math.pow(1+o.r,t);
  const cost = o.br*o.perBr, costE = cost*o.pC, revG = o.rev*o.xs, revM = revG*o.flow, revE = revM*o.pR, S = costE+revE, SA = S*(1-o.tax);
  const syn = o.ramp.map((k,i)=>SA*k), integ = o.sched.map(k=>o.integ*k*(1-o.tax));
  const net = [1,2,3,4,5].map(t=>(t<=3?syn[t-1]:SA)-(t<=3?integ[t-1]:0));
  const pvS = syn.reduce((a,v,i)=>a+v*df(i+1),0)+SA/o.r*df(3), pvI = integ.reduce((a,v,i)=>a+v*df(i+1),0), pv = pvS-pvI;
  const prem = o.prem*o.mcap, gain = pv-prem;
  return {o, cost, costE, revG, revM, revE, S, SA, syn, integ, net, pvS, pvI, pv, prem, gain, be:pv/o.mcap, shT:prem/pv, tail:SA/o.r*df(3)};
}
const B = run(), A = B.o, X = run(ST);
const nf = (v,d=1)=>{ const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g,'.'); return (v<0?'−':'')+p[0]+(p[1]?','+p[1]:''); };
const tx = (v,d=1)=>nf(v,d).replace(',','§').replace(/\./g,'\\,').replace('§','{,}').replace('−','-');
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const pc = (v,d=1)=>nf(v*100,d)+'%';

DL.model({
  id:'sinergias', name:'Sinergias', full:'Sinergias de custo e receita, custo de integração, prêmio de controle e quem fica com o ganho', year:1988,
  authors:'Bradley, Desai & Kim', venue:'Journal of Financial Economics',
  fam:'ma', tipo:'val', apps:['banco','transacao'],
  summary:`Fechar 60 agências sobrepostas rende ${nf(B.pv,0)} de valor líquido; o prêmio de ${nf(B.prem,0)} leva ${pc(B.shT,0)} ao alvo e deixa ${nf(B.gain,0)} ao comprador. Se a execução falhar, o comprador perde ${nf(-X.gain,0)}.`,
  diaTitle:'Fusão de bancos · sinergias de custo e receita, integração, valor líquido, divisão e risco',
  vb:'0 0 960 600',
  legend:['box','edge'],
  diagram: D => {
    const Bd = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'middle',s:n,n,hot:[n],size:10.5},o||{}));
    const L = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'start'},o||{}));
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||HUE[n]}" fill-opacity="${op||.8}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const ln = (x1,y1,x2,y2,n,dash,col)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col||'#9aa7b5'}"${dash?` stroke-dasharray="${dash}"`:''} ${D.dat({s:n,n,hot:[]})}/>`;
    let g = '';
    /* ---------- 1. custo ---------- */
    g += D.plate({x:18,y:18,w:300,h:252,label:'CUSTO · AGÊNCIAS SOBREPOSTAS',tw:220,s:0,n:0,hot:[0]});
    for (let i=0;i<20;i++){ const cx = 32+(i%5)*26, cy = 50+Math.floor(i/5)*26, ov = i<6;
      g += rc(cx,cy,22,22,0,ov?HUE[0]:'#9aa7b5',ov?.85:.28,[0]); }
    g += L(172,64,`${nf(A.nAg,0)} agências do alvo`,0,{c:'t1'}) + L(172,82,`${nf(A.br,0)} sobrepõem as do`,0) + L(172,96,'comprador (30%)',0);
    g += L(172,118,'cada quadro = 10 agências',0,{c:'t2',size:10}) + L(172,134,'azul: a fechar',0,{c:'t2',size:10});
    g += L(30,166,`${nf(A.br,0)} × R$ ${nf(A.perBr)} mi = ${nf(B.cost)} por ano`,0,{c:'tmb'});
    g += L(30,182,`× êxito ${pc(A.pC,0)} = ${nf(B.costE)} (esperado)`,0);
    [['ano 1',.4],['ano 2',.8],['ano 3+',1]].forEach(([t,k],i)=>{ const cx = 74+i*78; g += rc(cx-24,236-k*40,48,k*40,0,HUE[0],.75) + T(cx,236-k*40-4,pc(k,0),0,{size:10,c:'tmb'}) + T(cx,250,t,0,{c:'t2',size:10}); });
    g += T(168,262,'rampa de realização das economias',0,{c:'t2',size:10});
    g += Bd(18,18,0);
    g += D.op({x:324,y:144,r:9,t:'+',s:1,n:1,fs:13});
    /* ---------- 2. receita ---------- */
    g += D.plate({x:330,y:18,w:300,h:252,label:'RECEITA · VENDA CRUZADA',tw:200,s:1,n:1,hot:[1]});
    const fun = [['receita do alvo',A.rev,A.rev,HUE[1],.2],['+3% de venda cruzada',B.revG,B.revG,HUE[1],.5],['× margem líquida 50%',B.revM,B.revM,HUE[1],.7],['× êxito 50% (esperado)',B.revE,B.revE,HUE[1],.95]];
    fun.forEach(([t,v,,c,op],i)=>{ const y = 56+i*38, w = Math.max(6,Math.sqrt(v/A.rev)*258);
      g += L(344,y,t,1,{c:'t1',size:10.5}) + rc(344,y+6,w,12,1,c,op) + L(344+w+6,y+16,nf(v,v<10?2:1),1,{c:'tmb',size:10.5}); });
    g += ln(344,212,616,212,1);
    g += L(344,230,`receita pesa só ${pc(B.revE/B.S,0)} da sinergia anual esperada:`,1,{size:10}) + L(344,246,`${nf(B.revE,2)} contra ${nf(B.costE)} de custo`,1,{c:'tmb',size:10});
    g += L(344,262,'(largura das barras em escala de raiz)',1,{c:'t2',size:9.5});
    g += Bd(330,18,1);
    g += D.op({x:636,y:144,r:9,t:'−',s:2,n:2,fs:13});
    /* ---------- 3. integração ---------- */
    g += D.plate({x:642,y:18,w:300,h:252,label:'CUSTO DE INTEGRAÇÃO',tw:176,s:2,n:2,hot:[2]});
    g += D.plate({x:654,y:46,w:276,h:70,label:'O QUE CUSTA',tw:100,dash:true,s:2,n:2,hot:[2]});
    g += L(666,76,'rescisões e agências',2) + L(666,92,'migração de sistemas',2) + L(666,108,'retenção de clientes',2);
    g += D.box({x:836,y:62,w:88,h:44,t:nf(A.integ,0),sub:'antes do IR',s:2,n:2,c:'soft',badge:false,fs:17,fs2:10.5});
    ['ano 1','ano 2','ano 3'].forEach((t,i)=>{ const cx = 704+i*84, h = A.sched[i]*100; g += rc(cx-26,222-h,52,h,2,HUE[2],.8) + T(cx,222-h-4,nf(A.integ*A.sched[i],0),2,{c:'tmb',size:10}) + T(cx,236,t+' · '+pc(A.sched[i],0),2,{c:'t2',size:10}); });
    g += T(792,258,`após IR 34%: ${nf(A.integ*(1-A.tax),0)} (${nf(B.integ[0])} · ${nf(B.integ[1])} · ${nf(B.integ[2])})`,2,{c:'t2',size:10});
    g += Bd(642,18,2);
    g += D.edge([[173,270],[173,282]],{s:3,n:3});
    /* ---------- 4. fluxo líquido e VP ---------- */
    g += D.plate({x:18,y:282,w:470,h:300,label:'FLUXO LÍQUIDO APÓS IR · VP A 10%',tw:262,s:3,n:3,hot:[3]});
    const bz = 432, sc = 1.6;
    g += ln(34,bz,350,bz,3);
    B.net.forEach((v,i)=>{ const cx = 62+i*62, h = Math.abs(v)*sc, y0 = v>=0?bz-h:bz;
      g += rc(cx-20,y0,40,h,3,v>=0?HUE[3]:HUE[4],.85) + T(cx,v>=0?y0-5:y0+h+13,nf(v),3,{c:'tmb',size:10.5}) + T(cx,bz+(v>=0?15:-6),'t'+(i+1)+(i>=3?'+':''),3,{c:'t2',size:10}); });
    g += L(34,524,`${nf(B.SA)} ao ano de t = 4 em diante (sem crescimento)`,3,{size:10.5});
    g += L(34,539,`perpetuidade em t = 3: ${nf(B.SA)} ÷ 10% = ${nf(B.SA/A.r)} → VP ${nf(B.tail)}`,3,{size:10.5});
    g += L(34,554,`VP dos 3 anos de rampa: ${nf(B.pvS-B.tail)}`,3,{size:10.5});
    g += L(34,572,'fluxo = economias × rampa × (1 − IR) − integração × (1 − IR)',3,{c:'t2',size:10});
    g += D.box({x:372,y:304,w:104,h:46,t:nf(B.pvS),sub:'VP sinergias',s:3,n:3,c:'soft',badge:false,fs:16,fs2:10});
    g += D.op({x:424,y:366,r:9,t:'−',s:3,n:3,fs:13});
    g += D.box({x:372,y:380,w:104,h:46,t:nf(B.pvI),sub:'VP integração',s:3,n:3,c:'soft',badge:false,fs:16,fs2:10});
    g += D.op({x:424,y:442,r:9,t:'=',s:3,n:3,fs:13});
    g += D.box({x:372,y:456,w:104,h:56,t:nf(B.pv),sub:'VP líquido',s:3,n:3,c:'dark',badge:false,fs:19,fs2:10.5});
    g += Bd(18,282,3);
    /* ---------- 5. divisão do ganho ---------- */
    g += D.plate({x:500,y:282,w:442,h:196,label:'QUEM FICA COM O GANHO · R$ MI',tw:244,s:4,n:4,hot:[4]});
    const wt = 406, wT = B.shT*wt;
    g += rc(516,314,wT,30,4,HUE[4],.85) + rc(516+wT,314,wt-wT,30,4,HUE[2],.85);
    g += T(516+wT/2,334,`alvo ${nf(B.prem,0)}`,4,{c:'t1',size:11}) + T(516+wT+(wt-wT)/2,334,`comprador ${nf(B.gain,1)}`,4,{c:'t1',size:11});
    g += T(516+wT/2,306,pc(B.shT,0),4,{c:'tmb'}) + T(516+wT+(wt-wT)/2,306,pc(1-B.shT,0),4,{c:'tmb'});
    g += L(516,368,`VP líquido ${nf(B.pv)} − prêmio ${nf(B.prem,0)} (${pc(A.prem,0)} × ${nf(A.mcap,0)}) = ${nf(B.gain,1)}`,4,{c:'t1'});
    g += L(516,386,`prêmio de equilíbrio: ${nf(B.pv)} ÷ ${nf(A.mcap,0)} = ${pc(B.be)}`,4,{c:'tmb'});
    g += ln(516,394,926,394,4);
    ['prêmio','paga ao alvo','ganho do comprador'].forEach((h,i)=>{ g += T([548,700,858][i],408,h,4,{c:'tmb',size:10}); });
    [.1,.2,.3,B.be].forEach((p,i)=>{ const r = run({prem:p}), y = 422+i*13;
      g += T(548,y,pc(p,i===3?1:0),4,{size:10,c:i===1?'tmb':'tm'}) + T(700,y,nf(r.prem,0),4,{size:10,c:i===1?'tmb':'tm'}) + T(858,y,nf(r.gain,1),4,{size:10,c:i===1?'tmb':'tm'}); });
    g += Bd(500,282,4);
    /* ---------- 6. risco de execução ---------- */
    g += D.plate({x:500,y:490,w:264,h:92,label:'RISCO DE EXECUÇÃO · ESTRESSE',tw:216,s:5,n:5,hot:[5]});
    g += L(512,514,'êxito de custo 50%, sem receita, integração 225',5,{size:9.5,c:'t2'});
    g += L(512,532,`VP ${nf(X.pvS)} − ${nf(X.pvI)} = ${nf(X.pv)}`,5);
    g += L(512,550,`prêmio ${nf(B.prem,0)} → comprador ${nf(X.gain,1)}`,5,{c:'tmb'});
    g += L(512,568,`prêmio de equilíbrio cai a ${pc(X.be)}`,5,{size:10,c:'t2'});
    g += Bd(500,490,5);
    /* ---------- legenda ---------- */
    g += D.plate({x:776,y:490,w:166,h:92,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    [['sinergia de custo',HUE[0]],['sinergia de receita',HUE[1]],['integração',HUE[2]]].forEach(([t,c],i)=>{ g += `<rect x="788" y="${506+i*16}" width="14" height="10" rx="2" fill="${c}" fill-opacity=".85" ${D.dat({s:0,n:0,hot:[]})}/>` + D.txt(808,514.5+i*16,t,{c:'t2',a:'start',s:0,n:0,size:10}); });
    g += `<rect x="788" y="554" width="14" height="10" rx="2" fill="${HUE[4]}" fill-opacity=".85" ${D.dat({s:0,n:0,hot:[]})}/>` + D.txt(808,562.5,'parte do alvo (prêmio)',{c:'t2',a:'start',s:0,n:0,size:10});
    return g;
  },
  steps:[
    {t:'Sinergia de custo', d:'$S_c=n\\cdot c\\cdot p$', cap:`A sinergia mais confiável em fusão de bancos é fechar agências sobrepostas. Das ${nf(A.nAg,0)} agências do alvo, <b>${nf(A.br,0)}</b> ficam ao lado de agências do comprador; cada uma custa R$ ${nf(A.perBr)} mi ao ano: <b>R$ ${nf(B.cost)} mi</b>. Com êxito de ${pc(A.pC,0)} o valor esperado é <b>${nf(B.costE)}</b> por ano, atingido em rampa de 40%, 80% e 100% nos três primeiros anos.`,
      sym:[['n','agências sobrepostas: 60'],['c','custo anual por agência: R$ 1,5 mi'],['p','probabilidade de êxito: 85%']], ex:`60\\times1{,}5\\times0{,}85=${tx(B.costE)}`},
    {t:'Sinergia de receita', d:'$S_r=R\\cdot x\\cdot m\\cdot q$', cap:`A venda cruzada aos clientes do alvo pesa pouco: 3% de R$ ${nf(A.rev,0)} mi é <b>${nf(B.revG,0)}</b> de receita. Com margem líquida de ${pc(A.flow,0)} (depois de custo de crédito e de distribuição) fica ${nf(B.revM)}, e com ${pc(A.pR,0)} de probabilidade, <b>${nf(B.revE,2)}</b> por ano. Por isso a receita entra com margem e êxito bem menores que o corte de custo.`,
      sym:[['R','receita do alvo: 900'],['x','ganho de venda cruzada: 3%'],['m','margem líquida: 50%'],['q','probabilidade de êxito: 50%']], ex:`900\\times3\\%\\times0{,}5\\times0{,}5=${tx(B.revE,2)}`},
    {t:'Custo de integração', d:'$I=I_0\\,(1-\\tau)$', cap:`Para colher as sinergias é preciso gastar: rescisões, fechamento de agências e migração de sistemas somam <b>R$ ${nf(A.integ,0)} mi</b> antes do imposto, pagos em 60%, 30% e 10% nos três primeiros anos. Depois do IR de 34% são ${nf(A.integ*(1-A.tax),0)}: ${nf(B.integ[0])}, ${nf(B.integ[1])} e ${nf(B.integ[2])}. O custo vem primeiro e as economias depois; por isso o primeiro ano é negativo.`,
      sym:[['I_0','custo de integração antes do IR: 150'],['\\tau','alíquota de imposto: 34%']], ex:`150\\times0{,}6\\times0{,}66=${tx(B.integ[0])}`},
    {t:'Valor presente líquido', d:'$VP=\\sum\\dfrac{S_t(1-\\tau)-I_t}{(1+r)^t}$', cap:`Depois do IR, a sinergia esperada é <b>${nf(B.SA)} por ano</b> (${nf(B.S)} × 66%). Descontada a 10%, com a rampa e a perpetuidade a partir do ano 4, vale <b>${nf(B.pvS)}</b>; a integração vale ${nf(B.pvI)} em valor presente. O <b>valor líquido das sinergias é R$ ${nf(B.pv)} mi</b>, ${pc(B.pv/A.mcap,0)} do valor de mercado do alvo.`,
      sym:[['S_t','sinergia anual esperada antes do IR'],['r','taxa de desconto: 10%'],['VP','valor presente líquido']], ex:`${tx(B.pvS)}-${tx(B.pvI)}=${tx(B.pv)}`, ms:5200},
    {t:'Prêmio e divisão', d:'$G_C=VP-\\pi\\,V_A$', cap:`O comprador paga um prêmio de controle de ${pc(A.prem,0)} sobre ${nf(A.mcap,0)}: <b>${nf(B.prem,0)}</b>, que vai para os acionistas do alvo. Do ganho de ${nf(B.pv)}, o alvo fica com ${pc(B.shT,0)} e o comprador com <b>${nf(B.gain,1)}</b>. O limite está no <b>prêmio de equilíbrio de ${pc(B.be)}</b>: acima dele a fusão transfere valor do comprador ao alvo. Bradley, Desai e Kim (1988) estudam essa divisão do ganho conjunto.`,
      sym:[['\\pi','prêmio de controle: 20%'],['V_A','valor de mercado do alvo'],['G_C','ganho do comprador']], ex:`${tx(B.pv)}-0{,}20\\times1\\,100=${tx(B.gain)}`, ms:5200},
    {t:'Risco de execução', d:'$VP\\big|_{\\text{estresse}}$', cap:`Sinergia é promessa. Num cenário de estresse (êxito de custo de ${pc(ST.pC,0)}, nenhuma receita e integração de ${nf(ST.integ,0)}), o VP das sinergias cai para ${nf(X.pvS)} e a integração sobe a ${nf(X.pvI)}: <b>VP líquido de ${nf(X.pv)}</b>, abaixo do prêmio de ${nf(B.prem,0)}. O comprador <b>perde ${nf(-X.gain,1)}</b> e o prêmio de equilíbrio cai a ${pc(X.be)}. Credor e supervisor perguntam se o plano de integração suporta esse estresse.`,
      sym:[['p_c','êxito de custo no estresse: 50%'],['I','integração no estresse: 225']], ex:`${tx(X.pvS)}-${tx(X.pvI)}-${tx(B.prem,0)}=${tx(X.gain)}`, ms:5000}
  ],
  fm:[
    {n:0, tex:'S_c=n\\cdot c\\cdot p_c', lbl:'sinergia de custo: agências × custo por agência × êxito'},
    {n:1, tex:'S_r=R\\cdot x\\cdot m\\cdot p_r', lbl:'sinergia de receita: venda cruzada × margem × êxito'},
    {n:2, tex:'I_t=I_0\\,w_t\\,(1-\\tau),\\qquad w=(60\\%,\\,30\\%,\\,10\\%)', lbl:'integração após o imposto, em três anos'},
    {n:3, tex:'VP=\\sum_{t\\ge1}\\dfrac{(S_c+S_r)\\,k_t\\,(1-\\tau)-I_t}{(1+r)^t},\\quad k=(40\\%,80\\%,100\\%,\\ldots)', lbl:'valor presente líquido das sinergias'},
    {n:4, tex:'G_C=VP-\\pi\\,V_A,\\qquad \\pi^*=\\dfrac{VP}{V_A}', lbl:'ganho do comprador e prêmio de equilíbrio'},
    {n:5, tex:'G_C^{estresse}=VP(p_c{\\downarrow},\\,p_r=0,\\,I{\\uparrow})-\\pi\\,V_A', lbl:'o mesmo ganho quando a execução falha', hot:[3,4,5]}
  ],
  charts:[
    {name:'Ganho × prêmio', prov:'calc', note:`<b>Cálculo exato</b> do ganho do comprador (VP líquido das sinergias − prêmio pago) para prêmios de 0% a 50% sobre ${nf(A.mcap,0)}, no cenário base e no de estresse. A linha base cruza zero no prêmio de equilíbrio de ${pc(B.be)}; no estresse, em ${pc(X.be)}. Os parâmetros (60 agências, R$ 1,5 mi por agência, êxito de 85%, integração de 150, taxa de 10%) são <b>premissas ilustrativas</b>, não dados de uma fusão real. Em 20% de prêmio, o base dá +${nf(B.gain,1)} e o estresse ${nf(X.gain,1)}.`,
      fn: api => {
        const ps = []; for (let p=0;p<=50;p+=5) ps.push(p);
        const f = v=>(v>0?'+':'')+nf(v,1);
        return DL.C.lines({series:[{name:'base', pts:ps.map(p=>[p,run({prem:p/100}).gain]), col:DL.SER[2]},{name:'estresse de execução', pts:ps.map(p=>[p,run(Object.assign({prem:p/100},ST)).gain]), col:DL.SER[4]}],
          xmin:0, xmax:50, ymin:-450, ymax:450, xt:[0,10,20,30,40,50], yt:[-400,-200,0,200,400], xf:v=>nf(v,0)+'%', yf:v=>nf(v,0), tf:f, xl:'prêmio sobre o valor de mercado do alvo', yl:'ganho do comprador (R$ mi)',
          marks:[{x:20, label:'prêmio do exemplo'}], points:[{x:20, y:B.gain, col:DL.SER[2], label:f(B.gain), dx:8, dy:-10},{x:20, y:X.gain, col:DL.SER[4], label:f(X.gain), dx:8, dy:14}]})(api);
      }},
    {name:'Ganho × êxito e integração', prov:'calc', note:`<b>Cálculo exato</b> do ganho do comprador com prêmio de 20% (${nf(B.prem,0)}), variando a probabilidade de êxito do corte de custo (linhas) e o custo de integração (colunas); a receita continua com 50% de êxito. A célula de 85% e 150 é ${nf(B.gain,1)}. Valores negativos surgem com êxito de 50% e integração de 200 ou mais: o prêmio paga uma economia que não se realiza. Os números mostram a direção do efeito, não uma regra de mercado.`,
      fn: api => {
        const ps = [.5,.6,.7,.85,1], is = [100,150,200,250];
        const vals = ps.map(p=>is.map(i=>run({pC:p, integ:i}).gain));
        return DL.C.heat({rows:ps.map(p=>'êxito '+nf(p*100,0)+'%'), cols:is.map(i=>'integr. '+i), vals, fmt:v=>nf(v,0), nums:true, vl:'ganho do comprador (R$ mi)', col:DL.SER[2]})(api);
      }}
  ],
  cards:{
    oque:'Estimativa do valor que a fusão cria por <b>sinergias</b>: economia de custo (agências sobrepostas), receita nova e o custo de integrar. O valor líquido mostra quanto de prêmio o comprador pode pagar sem transferir riqueza ao alvo.',
    intuicao:'O prêmio é pago <b>agora e com certeza</b>; as sinergias chegam <b>depois e com risco</b>. Quem paga um prêmio maior que a sinergia líquida entrega o ganho ao outro lado da mesa.',
    quando:'Preço máximo em uma aquisição, teste de razoabilidade de um prêmio, e análise de crédito ao comprador: o banco financiador confere se a economia prometida cobre o custo de integração e o serviço da dívida.',
    limite:'As percentagens de êxito, a rampa e o custo de integração são premissas; o modelo trata as sinergias como fluxos certos depois do desconto e ignora perda de clientes, de talentos e de funding na integração. Sem crescimento depois do ano 3, e sem efeito de escala ou de capital nas sinergias.',
    custo:'Médio: o cálculo é simples, mas as premissas exigem mapa de agências, estrutura de custos do alvo, plano de integração e histórico de fusões parecidas. A confiança nas sinergias de receita costuma ser baixa.'
  },
  refs:[
    {k:'paper', t:'Bradley, M.; Desai, A.; Kim, E. H. (1988). Synergistic Gains from Corporate Acquisitions and Their Division between the Stockholders of Target and Acquiring Firms. Journal of Financial Economics, 21(1), 3–40.', u:'https://doi.org/10.1016/0304-405X(88)90030-X'}
  ],
  books:[['rosenbaum','Sinergias, prêmio de controle e análise de transações de M&A'],['koller','Criação de valor em fusões e aquisições e risco de execução'],['damodaran','Valuation de sinergias e o preço máximo de uma aquisição']]
});
})();
