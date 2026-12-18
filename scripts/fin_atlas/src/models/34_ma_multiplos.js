/* Múltiplos e comparáveis — Liu, Nissim & Thomas (JAR 2002). Banco se avalia por P/VP, não por EV/EBITDA.
   Exemplo: Banco-Alvo, PL 1.000, ROE 14,0%, Ke = 6% + 1,0 × 6% = 12,0%, g 4,0%. P/VP justificado = (ROE − g)/(Ke − g) = 1,25×.
   Cinco bancos comparáveis (dados sintéticos, ilustrativos): regressão P/VP × ROE. Cenário ROE 9%: P/VP 0,63×, valor abaixo do PL.
   Tudo sai de run(); contas conferidas em Python. */
(function(){
/* ---------- modelo de cálculo (R$ milhões) ---------- */
const P = {PL:1000, roe:.14, ke:.12, g:.04, roeLow:.09};
const PEERS = [['Banco A',.08,.62],['Banco B',.10,.81],['Banco C',.12,.95],['Banco D',.15,1.31],['Banco E',.18,1.66]];   /* ROE, P/VP observado: sintéticos */
const jp = (roe,ke,g)=>(roe-g)/(ke-g);
function run(x){
  const o = Object.assign({}, P, x||{}), n = PEERS.length;
  const mr = PEERS.reduce((a,p)=>a+p[1],0)/n, mp = PEERS.reduce((a,p)=>a+p[2],0)/n;
  const sxy = PEERS.reduce((a,p)=>a+(p[1]-mr)*(p[2]-mp),0), sxx = PEERS.reduce((a,p)=>a+(p[1]-mr)*(p[1]-mr),0);
  const sl = sxy/sxx, ic = mp-sl*mr, reg = r=>ic+sl*r;
  const ss = PEERS.reduce((a,p)=>a+Math.pow(p[2]-reg(p[1]),2),0), st = PEERS.reduce((a,p)=>a+Math.pow(p[2]-mp,2),0);
  const J = jp(o.roe,o.ke,o.g), Jl = jp(o.roeLow,o.ke,o.g), R = reg(o.roe), NI = o.roe*o.PL;
  return {o, mr, mp, sl, ic, reg, r2:1-ss/st, J, Jl, R, NI, vMean:mp*o.PL, vReg:R*o.PL, vJ:J*o.PL, vLow:Jl*o.PL, pe:J*o.PL/NI, peMean:mp*o.PL/NI,
          peers:PEERS.map(p=>({n:p[0], roe:p[1], pbv:p[2], pe:p[2]/p[1], just:jp(p[1],o.ke,o.g)}))};
}
const B = run(), A = B.o;
const nf = (v,d=1)=>{ const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g,'.'); return (v<0?'−':'')+p[0]+(p[1]?','+p[1]:''); };
const tx = (v,d=1)=>nf(v,d).replace(',','§').replace(/\./g,'\\,').replace('§','{,}').replace('−','-');
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const pc = v=>nf(v*100,1)+'%', xx = v=>nf(v,2)+'×';

DL.model({
  id:'multiplos', name:'Múltiplos', full:'Múltiplos e comparáveis: bancos se avaliam por P/VP, e P/VP justificado = (ROE − g)/(Ke − g)', year:2002,
  authors:'Liu, Nissim & Thomas', venue:'Journal of Accounting Research',
  fam:'ma', tipo:'val', apps:['banco','transacao'],
  summary:`Banco se avalia pelo patrimônio: o P/VP justificado (ROE − g)/(Ke − g) vale ${xx(B.J)} para ROE ${pc(A.roe)} e Ke ${pc(A.ke)}. Com ROE abaixo do Ke o banco vale menos que o PL.`,
  diaTitle:'Banco-Alvo · comparáveis, P/VP justificado, regressão, valor e ROE abaixo do Ke',
  vb:'0 0 960 600',
  legend:['box','edge'],
  diagram: D => {
    const Bd = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'middle',s:n,n,hot:[n],size:10.5},o||{}));
    const L = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'start'},o||{}));
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||HUE[n]}" fill-opacity="${op||.8}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const ln = (x1,y1,x2,y2,n,dash,col)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col||'#9aa7b5'}"${dash?` stroke-dasharray="${dash}"`:''} ${D.dat({s:n,n,hot:[]})}/>`;
    let g = '';
    /* ---------- 1. comparáveis ---------- */
    g += D.plate({x:18,y:18,w:400,h:262,label:'COMPARÁVEIS · 5 BANCOS (SINTÉTICOS)',tw:262,s:0,n:0,hot:[0]});
    const CX = [34,150,214,338], hd = ['banco','ROE','P/VP','P/L'];
    hd.forEach((h,i)=>{ g += T(CX[i],54,h,0,{c:'tmb',a:i?'middle':'start'}); });
    g += ln(30,62,406,62,0);
    B.peers.forEach((p,i)=>{ const y = 82+i*23;
      g += L(CX[0],y,p.n,0,{c:'t1'}) + T(CX[1],y,pc(p.roe),0) + T(CX[2]-12,y,xx(p.pbv),0);
      g += rc(246,y-9,p.pbv/1.9*84,11,0,HUE[0],.75) + T(CX[3]+60,y,nf(p.pe,1)+'×',0); });
    g += ln(30,196,406,196,0);
    g += L(CX[0],214,'média',0,{c:'tmb'}) + T(CX[1],214,pc(B.mr),0,{c:'tmb'}) + T(CX[2]-12,214,xx(B.mp),0,{c:'tmb'});
    g += rc(26,226,384,26,0,HUE[3],.12,[0]);
    g += L(CX[0],243,'Banco-Alvo',0,{c:'t1'}) + T(CX[1],243,pc(A.roe),0,{c:'tmb'}) + T(CX[2]-12,243,'?',0,{c:'tmb'}) + L(246,243,`PL ${nf(A.PL,0)} · lucro ${nf(B.NI,0)}`,0,{size:10});
    g += T(218,270,'P/L = P/VP ÷ ROE · ROE de peers entre 8% e 18%',0,{c:'t2',size:10});
    g += Bd(18,18,0);
    g += D.edge([[418,150],[430,150]],{s:1,n:1});
    /* ---------- 2. qual múltiplo ---------- */
    g += D.plate({x:430,y:18,w:512,h:122,label:'QUAL MÚLTIPLO PARA UM BANCO?',tw:226,s:1,n:1,hot:[1]});
    g += D.plate({x:442,y:46,w:236,h:84,label:'EV/EBITDA não serve',tw:150,dash:true,s:1,n:1,hot:[1]});
    g += L(454,76,'depósitos e dívida são matéria-prima:',1) + L(454,92,'EBITDA e EV mal definidos, e o',1) + L(454,108,'capital é regulatório (CET1)',1);
    g += D.box({x:690,y:56,w:116,h:60,t:'P/VP',sub:'preço ÷ patrimônio',s:1,n:1,c:'gold',badge:false,fs:16,fs2:10});
    g += D.box({x:818,y:56,w:112,h:60,t:'P/L',sub:'preço ÷ lucro',s:1,n:1,c:'soft',badge:false,fs:16,fs2:10});
    g += T(810,130,'múltiplos de equity: só preço do acionista',1,{c:'t2',size:10});
    g += Bd(430,18,1);
    g += D.edge([[686,140],[686,152]],{s:2,n:2});
    /* ---------- 3. justificado ---------- */
    g += D.plate({x:430,y:152,w:512,h:128,label:'P/VP JUSTIFICADO = (ROE − g) / (Ke − g)',tw:296,s:2,n:2,hot:[2]});
    g += D.box({x:446,y:184,w:128,h:42,t:`${pc(A.roe)} − ${pc(A.g)}`,sub:'ROE − g = '+pc(A.roe-A.g),s:2,n:2,c:'soft',badge:false,fs:12.5,fs2:10});
    g += D.op({x:592,y:205,r:11,t:'÷',s:2,n:2,fs:15});
    g += D.box({x:610,y:184,w:128,h:42,t:`${pc(A.ke)} − ${pc(A.g)}`,sub:'Ke − g = '+pc(A.ke-A.g),s:2,n:2,c:'soft',badge:false,fs:12.5,fs2:10});
    g += D.op({x:756,y:205,r:11,t:'=',s:2,n:2,fs:15});
    g += D.box({x:774,y:178,w:156,h:54,t:xx(B.J),sub:'P/VP justificado',s:2,n:2,c:'dark',badge:false,fs:20,fs2:10.5});
    g += L(446,252,`Ke = 6,0% + 1,0 × 6,0% = ${pc(A.ke)} (rf + β × ERP)`,2) + L(446,268,`ROE > Ke: cada real de PL vale mais que 1 real`,2,{c:'t2',size:10});
    g += Bd(430,152,2);
    /* ---------- 4. regressão ---------- */
    g += D.plate({x:18,y:292,w:470,h:290,label:'REGRESSÃO DOS PARES · P/VP × ROE',tw:262,s:3,n:3,hot:[3]});
    const px = r=>62+(r*100-6)/14*400, py = v=>540-(v-.4)/1.5*196;
    [.5,1,1.5].forEach(v=>{ g += ln(px(.06),py(v),px(.20),py(v),3,v===1?'4 3':null,v===1?'#8a96a3':'#d9e0e7') + D.txt(px(.06)-6,py(v)+3.5,nf(v,1)+'×',{c:'t2',a:'end',s:3,n:3,size:10}); });
    [6,8,10,12,14,16,18,20].forEach(r=>{ g += D.txt(px(r/100),556,r+'%',{c:'t2',s:3,n:3,size:10}); });
    const lp = f=>'M'+[.06,.20].map(r=>`${px(r).toFixed(1)} ${py(f(r)).toFixed(1)}`).join(' L');
    const ps = [];
    for (let r=.06;r<=.2001;r+=.01) ps.push(r);
    g += D.curve('M'+ps.map(r=>`${px(r).toFixed(1)} ${py(Math.max(.4,jp(r,A.ke,A.g))).toFixed(1)}`).join(' L'),{s:3,n:3,hot:[3],col:DL.SER[1],w:2});
    g += D.curve(lp(B.reg),{s:3,n:3,hot:[3],col:DL.SER[0],w:2.2});
    g += ln(px(A.ke),py(1.9),px(A.ke),py(.4),3,'3 3','#8a96a3');
    g += D.txt(px(A.ke)+4,py(1.9)+10,'ROE = Ke',{c:'t2',a:'start',s:3,n:3,size:10});
    B.peers.forEach(p=>{ g += `<circle cx="${px(p.roe).toFixed(1)}" cy="${py(p.pbv).toFixed(1)}" r="5" fill="${HUE[0]}" stroke="#fff" stroke-width="1.4" ${D.dat({s:3,n:3,hot:[3]})}/>` + D.txt(px(p.roe)+7,py(p.pbv)+14,p.n.slice(-1),{c:'t2',a:'start',s:3,n:3,size:10}); });
    g += `<circle cx="${px(A.roe).toFixed(1)}" cy="${py(B.J).toFixed(1)}" r="6" fill="${HUE[4]}" stroke="#fff" stroke-width="1.5" ${D.dat({s:3,n:3,hot:[3]})}/>`;
    g += D.txt(px(A.roe)-9,py(B.J)-8,`Alvo ${xx(B.J)}`,{c:'tmb',a:'end',s:3,n:3,size:10.5});
    g += D.txt(px(.20)-4,py(.62),`regressão: ${nf(B.ic,2)} + ${nf(B.sl,1)}·ROE · R² ${nf(B.r2,2)}`,{c:'t2',a:'end',s:3,n:3,size:10});
    g += D.txt(30,574,'cada ponto-percentual de ROE vale cerca de 0,10× de P/VP nos pares',{c:'tm',a:'start',s:3,n:3,size:10});
    g += Bd(18,292,3);
        /* ---------- 5. valor do alvo ---------- */
    g += D.plate({x:500,y:292,w:442,h:172,label:'VALOR DO PL DO ALVO · R$ MI',tw:204,s:4,n:4,hot:[4]});
    const mt = [['média simples',B.mp,B.vMean,'#6f7f90'],['regressão (ROE 14%)',B.R,B.vReg,HUE[0]],['P/VP justificado',B.J,B.vJ,HUE[1]]];
    ['múltiplo','valor','P/L'].forEach((h,i)=>{ g += T([690,764,822][i],328,h,4,{c:'tmb'}); });
    mt.forEach(([t,m,v,c],i)=>{ const y = 352+i*32;
      g += L(512,y+4,t,4,{c:'t1',size:10.5}) + T(690,y+4,xx(m),4) + T(764,y+4,nf(v,0),4,{c:'tmb'}) + T(822,y+4,nf(v/B.NI,1)+'×',4);
      g += rc(848,y-7,v/1300*84,15,4,c,.85); });
    g += ln(512,444,930,444,4);
    g += L(512,458,`média ignora o ROE: ${nf((1-B.vMean/B.vJ)*100,0)}% abaixo do justificado · PL 1.000 → prêmio de ${nf(B.vJ-A.PL,0)}`,4,{c:'t2',size:10});
    g += Bd(500,292,4);
    /* ---------- 6. ROE < Ke ---------- */
    g += D.plate({x:500,y:476,w:262,h:106,label:'ROE < Ke DESTRÓI VALOR',tw:178,s:5,n:5,hot:[5]});
    g += L(512,502,`ROE ${pc(A.roeLow)} < Ke ${pc(A.ke)}:`,5,{c:'tmb'});
    g += L(512,518,`(${nf(A.roeLow*100,1)}% − 4,0%) ÷ (12,0% − 4,0%) = ${xx(B.Jl)}`,5);
    g += D.box({x:512,y:530,w:112,h:40,t:nf(B.vLow,0),sub:'valor < PL 1.000',s:5,n:5,c:'soft',badge:false,fs:15,fs2:10});
    g += L(636,546,`perde ${nf(A.PL-B.vLow,0)} de valor`,5,{c:'tmb'}) + L(636,562,'P/VP < 1,0×',5,{c:'t2',size:10});
    g += Bd(500,476,5);
    /* ---------- legenda ---------- */
    g += D.plate({x:774,y:476,w:168,h:106,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    g += `<line x1="786" y1="504" x2="808" y2="504" stroke="${DL.SER[1]}" stroke-width="2.2" ${D.dat({s:0,n:0,hot:[]})}/>` + D.txt(814,507.5,'P/VP justificado',{c:'t2',a:'start',s:0,n:0,size:10});
    g += `<line x1="786" y1="522" x2="808" y2="522" stroke="${DL.SER[0]}" stroke-width="2.2" ${D.dat({s:0,n:0,hot:[]})}/>` + D.txt(814,525.5,'regressão dos pares',{c:'t2',a:'start',s:0,n:0,size:10});
    g += `<circle cx="797" cy="540" r="4.5" fill="${HUE[0]}" ${D.dat({s:0,n:0,hot:[]})}/>` + D.txt(814,543.5,'banco comparável',{c:'t2',a:'start',s:0,n:0,size:10});
    g += `<circle cx="797" cy="558" r="5" fill="${HUE[4]}" ${D.dat({s:0,n:0,hot:[]})}/>` + D.txt(814,561.5,'Banco-Alvo',{c:'t2',a:'start',s:0,n:0,size:10});
    return g;
  },
  steps:[
    {t:'Comparáveis', d:'$P/VP,\\;P/L$', cap:`Avaliar por múltiplos é pegar bancos parecidos e usar o preço que o mercado paga. Cinco comparáveis sintéticos têm ROE de 8% a 18% e P/VP de ${xx(B.peers[0].pbv)} a ${xx(B.peers[4].pbv)}; a média é ${xx(B.mp)}. O Banco-Alvo tem PL de ${nf(A.PL,0)}, lucro de ${nf(B.NI,0)} e ROE de ${pc(A.roe)}.`,
      sym:[['P/VP','preço ÷ valor patrimonial'],['P/L','preço ÷ lucro'],['ROE','lucro ÷ patrimônio líquido']], ex:`P/L=\\dfrac{P/VP}{ROE}=\\dfrac{${tx(B.peers[3].pbv,2)}}{${tx(B.peers[3].roe*100)}\\%}=${tx(B.peers[3].pe)}`},
    {t:'Múltiplo de banco', d:'$P/VP$ no lugar de EV/EBITDA', cap:`<b>Banco não se avalia por EV/EBITDA.</b> Depósitos e dívida são a matéria-prima do negócio, então EV e EBITDA ficam mal definidos, e o capital que limita o crescimento é o regulatório. Os múltiplos certos olham só o acionista: <b>P/VP</b> (preço sobre o patrimônio) e <b>P/L</b>. Liu, Nissim e Thomas (2002) comparam o desempenho de vários múltiplos na avaliação de ações.`,
      sym:[['EV','valor da firma, inclui dívida'],['P/VP','múltiplo de equity usado em bancos']], ex:`P/VP=\\dfrac{P}{PL}`},
    {t:'P/VP justificado', d:'$\\dfrac{ROE-g}{K_e-g}$', cap:`Do modelo de dividendos de Gordon: com payout que sustenta o crescimento g, o <b>P/VP justificado = (ROE − g)/(Ke − g)</b>. Com ROE ${pc(A.roe)}, Ke ${pc(A.ke)} (6% + 1,0 × 6%) e g ${pc(A.g)}: (${nf(A.roe*100,0)}% − 4%) ÷ (12% − 4%) = <b>${xx(B.J)}</b>. O banco que rende acima do custo do capital vale mais que o patrimônio, e o valor sobe com o ROE.`,
      sym:[['ROE','retorno sobre o patrimônio'],['K_e','custo do capital próprio'],['g','crescimento perpétuo']], ex:`\\dfrac{14{,}0\\%-4{,}0\\%}{12{,}0\\%-4{,}0\\%}=${tx(B.J,2)}`},
    {t:'Regressão dos pares', d:'$P/VP=a+b\\cdot ROE$', cap:`A média simples ignora que bancos diferentes rendem diferente. Regredir P/VP no ROE dos cinco pares dá <b>P/VP = ${nf(B.ic,2)} + ${nf(B.sl,1)} × ROE</b> (R² ${nf(B.r2,2)}). Para ROE ${pc(A.roe)} o ajuste é <b>${xx(B.R)}</b>, próximo do justificado (${xx(B.J)}); a média dos pares seria ${xx(B.mp)}. Cinco pontos sintéticos dão só a ideia do método.`,
      sym:[['a,\\;b','intercepto e inclinação (MQO)'],['R^2','parte da variação explicada']], ex:`P/VP=${tx(B.ic,2)}+${tx(B.sl,2)}\\times0{,}14=${tx(B.R,2)}`, ms:5000},
    {t:'Valor do alvo', d:'$V=P/VP\\times PL$', cap:`Multiplicando pelo PL de ${nf(A.PL,0)}: média simples <b>${nf(B.vMean,0)}</b>, regressão <b>${nf(B.vReg,0)}</b> e justificado <b>${nf(B.vJ,0)}</b>. Em P/L, o justificado equivale a ${nf(B.pe,1)}× o lucro de ${nf(B.NI,0)}. A faixa de ${nf(B.vMean,0)} a ${nf(B.vJ,0)} é a discussão de preço: qual múltiplo reflete o ROE do alvo.`,
      sym:[['V','valor do patrimônio do alvo (R$ mi)'],['PL','patrimônio líquido contábil']], ex:`${tx(B.J,2)}\\times1\\,000=${tx(B.vJ,0)};\\;P/L=\\dfrac{${tx(B.vJ,0)}}{${tx(B.NI,0)}}=${tx(B.pe,1)}`},
    {t:'ROE abaixo do Ke', d:'$ROE<K_e\\Rightarrow P/VP<1$', cap:`Se o ROE cai para ${pc(A.roeLow)} com o mesmo Ke de ${pc(A.ke)}, o P/VP justificado é (9% − 4%) ÷ (12% − 4%) = <b>${xx(B.Jl)}</b>: o banco vale <b>${nf(B.vLow,0)}</b>, ${nf(A.PL-B.vLow,0)} abaixo do patrimônio. Crescer só destrói valor se o retorno não paga o capital. Para o credor, P/VP abaixo de 1 pode sinalizar carteira ou capital mais fracos do que o balanço mostra.`,
      sym:[['ROE-K_e','spread de criação de valor'],['V-PL','valor criado (ou destruído) sobre o PL']], ex:`\\dfrac{9\\%-4\\%}{12\\%-4\\%}=${tx(B.Jl,3)};\\;V=${tx(B.vLow,1)}<1\\,000`, ms:5000}
  ],
  fm:[
    {n:0, tex:'P/L=\\dfrac{P/VP}{ROE}', lbl:'os dois múltiplos de equity se ligam pelo ROE'},
    {n:1, tex:'P/VP=\\dfrac{P}{PL}\\quad(\\text{e não }EV/EBITDA)', lbl:'banco: múltiplo de patrimônio, não de firma'},
    {n:2, tex:'\\dfrac{P}{PL}=\\dfrac{ROE-g}{K_e-g}', lbl:'P/VP justificado a partir do modelo de Gordon'},
    {n:3, tex:'P/VP_i=a+b\\cdot ROE_i+\\varepsilon_i', lbl:'regressão dos pares, estimada por mínimos quadrados'},
    {n:4, tex:'V=(P/VP)\\times PL,\\qquad P/L=V/\\text{Lucro}', lbl:'valor do patrimônio e múltiplo de lucro implícito'},
    {n:5, tex:'ROE<K_e\\;\\Rightarrow\\;\\dfrac{ROE-g}{K_e-g}<1\\;\\Rightarrow\\;V<PL', lbl:'destruição de valor'}
  ],
  charts:[
    {name:'P/VP × ROE', prov:'calc', note:`<b>Cálculo exato</b> sobre o exemplo; os <b>cinco bancos comparáveis são sintéticos</b> (ROE e P/VP escolhidos para ilustrar, sem dados de mercado). Laranja: P/VP justificado (ROE − g)/(Ke − g) com Ke ${pc(A.ke)} e g ${pc(A.g)}; azul: regressão dos pares (${nf(B.ic,2)} + ${nf(B.sl,1)}·ROE, R² ${nf(B.r2,2)}). As duas linhas se cruzam perto do ROE dos pares; o Banco-Alvo (ROE ${pc(A.roe)}) fica em ${xx(B.J)}. A linha laranja cruza 1,0× quando o ROE iguala o Ke (12%).`,
      fn: api => {
        const f = v=>nf(v,2)+'×', xs = []; for (let r=6;r<=20;r++) xs.push(r);
        return DL.C.lines({series:[{name:'P/VP justificado', pts:xs.map(r=>[r,Math.max(.4,jp(r/100,A.ke,A.g))]), col:DL.SER[1]},{name:'regressão dos pares', pts:xs.map(r=>[r,B.reg(r/100)]), col:DL.SER[0]}],
          xmin:6, xmax:20, ymin:.4, ymax:1.9, xt:[6,8,10,12,14,16,18,20], yt:[.5,1,1.5], xf:v=>nf(v,0)+'%', yf:v=>nf(v,1)+'×', tf:f, xl:'ROE', yl:'P/VP',
          marks:[{x:12, label:'ROE = Ke'}],
          points:B.peers.map(p=>({x:p.roe*100, y:p.pbv, col:DL.SER[3], label:p.n.slice(-1)+' '+f(p.pbv), dx:7, dy:14})).concat([{x:A.roe*100, y:B.J, col:DL.SER[4], label:'Alvo '+f(B.J), dx:-60, dy:-10}])})(api);
      }},
    {name:'Justificado × ROE e Ke', prov:'calc', note:`<b>Cálculo exato</b> do P/VP justificado (ROE − g)/(Ke − g) com g = ${pc(A.g)}, para ROE (linhas) e Ke (colunas). Os valores abaixo de 1,00× são os de ROE < Ke: o banco vale menos que o patrimônio. A célula ROE 14% e Ke 12% é ${xx(B.J)}; a de ROE 9% e Ke 12% é ${xx(B.Jl)}. Com Ke de 14%, um ROE de 14% leva o P/VP a 1,00× exato. O modelo supõe crescimento e retorno constantes para sempre, e g deve ficar abaixo do Ke.`,
      fn: api => {
        const roes = [.08,.10,.12,.14,.16,.18], kes = [.10,.11,.12,.13,.14];
        const vals = roes.map(r=>kes.map(k=>jp(r,k,A.g)));
        return DL.C.heat({rows:roes.map(r=>'ROE '+nf(r*100,0)+'%'), cols:kes.map(k=>'Ke '+nf(k*100,0)+'%'), vals, fmt:v=>nf(v,2)+'×', nums:true, vl:'P/VP justificado', col:DL.SER[1]})(api);
      }}
  ],
  cards:{
    oque:'Avaliar a empresa comparando o preço de pares: <b>múltiplos</b> de lucro, patrimônio ou receita. Em banco o múltiplo natural é o <b>P/VP</b>, e o P/VP justificado liga o preço ao retorno sobre o patrimônio.',
    intuicao:'Um banco que ganha mais que o custo do capital vale mais que o seu patrimônio; um que ganha menos <b>vale menos que o PL</b>. O ROE em relação ao Ke separa os dois casos.',
    quando:'Preço de aquisição de bancos e cooperativas, triangulação do DCF e do DDM, e análise de crédito a quem compra: ver se o preço pedido é coerente com o ROE e o risco do alvo.',
    limite:'Dados dos pares aqui são sintéticos; na prática exigem seleção cuidadosa, e múltiplos herdam a euforia do mercado. O P/VP justificado supõe ROE e g constantes e depende muito de g e Ke. Regressão com cinco pontos tem pouca força estatística, e o PL contábil pode ocultar perdas de crédito.',
    custo:'Baixo: exige uma tabela de pares e um ajuste por ROE. O trabalho está em escolher comparáveis bem e em normalizar lucro e patrimônio (provisões, não recorrentes, capital regulatório).'
  },
  refs:[
    {k:'paper', t:'Liu, J.; Nissim, D.; Thomas, J. (2002). Equity Valuation Using Multiples. Journal of Accounting Research, 40(1), 135–172.', u:'https://doi.org/10.1111/1475-679X.00042'},
    {k:'read', t:'Damodaran, A. (2012). Investment Valuation: Tools and Techniques for Determining the Value of Any Asset (3rd ed.). Wiley.'}
  ],
  books:[['damodaran','Valuation relativo: múltiplos, comparáveis e valuation de bancos'],['koller','Múltiplos e avaliação de instituições financeiras'],['rosenbaum','Análise de empresas comparáveis em transações de M&A']]
});
})();
