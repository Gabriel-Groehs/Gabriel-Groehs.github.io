/* Opções reais num projeto financiado pelo Banco — Myers (1977), Journal of Financial Economics; Dixit & Pindyck (1994).
   Exemplo: projeto da Alvo S.A. com V0 = 100,0 e investimento I = 100,0 (VPL estático 0), financiado por Banco 50,0 (9% a.a., bullet 3 anos, F = 64,8) e equity 50,0.
   Árvore binomial de 3 anos: u = 1,30, d = 1/u, r = 6% (q = 0,548); crescimento real esperado 12% (p = 0,661). Abandono: salvamento A = 75,0 a qualquer momento;
   expansão no ano 3: 1,5·V − 45,0. Valor com as duas opções 118,7; o salvamento (A ≥ F) elimina o default do Banco. Tudo sai de run(); conferido em Python. */
(function(){
/* ---------- modelo de cálculo (R$ milhões) ---------- */
const P = {V0:100, u:1.3, r:.06, mu:.12, I:100, A:75, eta:1.5, X:45, D:50, rate:.09};
const nf = (v,d=1)=>{ const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g,'.'); return (v<0?'−':'')+p[0]+(p[1]?','+p[1]:''); };
const tx = (v,d=1)=>nf(v,d).replace(',','{,}').replace(/\./g,'\\,').replace('−','-');
const comb = (n,k)=>{ let c = 1; for (let i=1;i<=k;i++) c = c*(n-k+i)/i; return c; };
const Vn = (o,t,j)=>o.V0*Math.pow(o.u,j)*Math.pow(1/o.u,t-j);
function tree(o,ab,ex){            /* valor do projeto com as opções: W[t][j] */
  const d = 1/o.u, q = (1+o.r-d)/(o.u-d), W = [[],[],[],[]];
  for (let j=0;j<=3;j++){ const V = Vn(o,3,j); let w = V; if (ab) w = Math.max(w,o.A); if (ex) w = Math.max(w,o.eta*V-o.X); W[3][j] = w; }
  for (let t=2;t>=0;t--) for (let j=0;j<=t;j++){ const c = (q*W[t+1][j+1]+(1-q)*W[t+1][j])/(1+o.r); W[t][j] = (ab&&t>0) ? Math.max(o.A,c) : c; }
  return W;
}
function loan(o,A){                /* valor (Q) do empréstimo com piso de recuperação A no ano 3 */
  const d = 1/o.u, q = (1+o.r-d)/(o.u-d), F = o.D*Math.pow(1+o.rate,3); let s = 0;
  for (let j=0;j<=3;j++) s += comb(3,j)*Math.pow(q,j)*Math.pow(1-q,3-j)*Math.min(F,Math.max(Vn(o,3,j),A));
  const v = s/Math.pow(1+o.r,3); return {v, y:Math.pow(F/v,1/3)-1, spread:Math.pow(F/v,1/3)-1-o.r};
}
function run(o){
  o = Object.assign({}, P, o||{});
  const d = 1/o.u, q = (1+o.r-d)/(o.u-d), pP = (1+o.mu-d)/(o.u-d), F = o.D*Math.pow(1+o.rate,3);
  const W0s = tree(o,0,0), Wa = tree(o,1,0), We = tree(o,0,1), Wb = tree(o,1,1);
  const V3 = [0,1,2,3].map(j=>Vn(o,3,j));
  const pr = V3.map((_,j)=>({j, q:comb(3,j)*Math.pow(q,j)*Math.pow(1-q,3-j), p:comb(3,j)*Math.pow(pP,j)*Math.pow(1-pP,3-j)}));
  const L0 = loan(o,0), L1 = loan(o,o.A);
  const lossNode = Math.max(0,F-V3[0]), pd = pr[0].p;
  return {d, q, pP, F, V3, W0s, Wa, We, Wb, v0:W0s[0][0], va:Wa[0][0], ve:We[0][0], vb:Wb[0][0], pr, L0, L1, lossNode, pd, lgd:lossNode/F, el:pd*lossNode, xb:o.X/(o.eta-1)};
}
const B = run();
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const pc = (v,d=1)=>nf(v*100,d)+'%';

DL.model({
  id:'opcoes_reais', name:'Opções reais', full:'Opções reais de abandono e expansão num projeto financiado pelo Banco: árvore binomial e proteção do credor', year:1977,
  authors:'Stewart C. Myers', venue:'Journal of Financial Economics',
  fam:'ma', tipo:'val', apps:['credito'],
  summary:`Num projeto com VPL estático zero, a flexibilidade de abandonar (salvamento ${nf(P.A,0)}) e expandir vale ${nf(B.vb-P.V0)}. Para o Banco, o salvamento acima da dívida (${nf(B.F)}) elimina o default e o spread justo cai de ${nf(B.L0.spread*100,2)} p.p. a zero.`,
  diaTitle:'Projeto da Alvo S.A. · árvore binomial, opções de abandono e expansão e recuperação do Banco',
  vb:'0 0 960 600',
  legend:[],
  diagram: D => {
    const Bd = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'middle',s:n,n,hot:[n],size:10.5},o||{}));
    const L = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'start',size:10},o||{}));
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||HUE[n]}" fill-opacity="${op||.8}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const ln = (x1,y1,x2,y2,n,col,extra)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col||'#9aa7b5'}" ${extra||''} ${D.dat({s:n,n,hot:[]})}/>`;
    const GOLD = '#c9962c';
    let g = '';
    /* ---------- 1. projeto e empréstimo ---------- */
    g += D.plate({x:18,y:18,w:300,h:150,label:'PROJETO E EMPRÉSTIMO · R$ MI',tw:226,s:0,n:0,hot:[0]});
    g += D.box({x:34,y:46,w:100,h:46,t:nf(P.V0),sub:'valor do projeto V0',s:0,n:0,c:'dark',badge:false,fs:15,fs2:10});
    g += D.op({x:150,y:69,r:11,t:'=',s:0,n:0,fs:15});
    g += D.box({x:166,y:46,w:136,h:22,t:`Banco ${nf(P.D)} · F ${nf(B.F)}`,s:0,n:0,c:'gold',badge:false,fs:11});
    g += D.box({x:166,y:70,w:136,h:22,t:`Equity ${nf(P.I-P.D)}`,s:0,n:0,c:'soft',badge:false,fs:11});
    g += L(34,112,`investimento I = ${nf(P.I)} → VPL estático = 0`,0);
    g += L(34,126,`dívida: 9% a.a., bullet de 3 anos, F = ${nf(B.F)}`,0);
    g += L(34,140,`salvamento A = ${nf(P.A)} · expansão ${nf(P.eta)}·V − ${nf(P.X)}`,0);
    g += L(34,154,`r = 6% · u = ${nf(P.u,2)} · d = ${nf(B.d,3)}`,0,{c:'t2'});
    g += Bd(18,18,0);
    g += D.edge([[318,100],[334,100]],{s:1,n:1});
    /* ---------- 2. árvore ---------- */
    g += D.plate({x:334,y:18,w:396,h:250,label:'ÁRVORE DO VALOR · V (CIMA) E W (BAIXO)',tw:300,s:1,n:1,hot:[1]});
    const CX = [378,462,546,630], ty = (t,j)=>152-(2*j-t)*28;
    [0,1,2,3].forEach(t=>{ g += T(CX[t],50,'ano '+t,1,{c:'tmb',size:10}); });
    for (let t=0;t<3;t++) for (let j=0;j<=t;j++){ g += ln(CX[t]+30,ty(t,j),CX[t+1]-30,ty(t+1,j+1),1) + ln(CX[t]+30,ty(t,j),CX[t+1]-30,ty(t+1,j),1); }
    for (let t=0;t<=3;t++) for (let j=0;j<=t;j++){
      g += D.box({x:CX[t]-30,y:ty(t,j)-11,w:60,h:22,t:nf(Vn(P,t,j)),s:1,n:1,c:'soft',badge:false,fs:11,rx:5});
      g += T(CX[t],ty(t,j)+22,'W '+nf(B.Wb[t][j]),5,{size:9.5,c:'tmb'});
    }
    const ring = (t,j,n,col)=>`<rect x="${CX[t]-33}" y="${ty(t,j)-14}" width="66" height="28" rx="7" fill="none" stroke="${col}" stroke-width="2.4" ${D.dat({s:n,n,hot:[n]})}/>`;
    g += ring(2,0,3,HUE[3]) + ring(3,0,3,HUE[3]) + ring(3,2,4,GOLD) + ring(3,3,4,GOLD);
    g += T(700,ty(3,0)+4,'abandona',3,{size:10,c:'tmb'}) + T(700,ty(3,1)+4,'mantém',3,{size:10,c:'t2'}) + T(700,ty(3,2)+4,'expande',4,{size:10,c:'tmb'}) + T(700,ty(3,3)+4,'expande',4,{size:10,c:'tmb'});
    g += T(CX[2],ty(2,0)-18,'abandona já no ano 2',3,{size:9.5,c:'t2'});
    g += Bd(334,18,1);
    g += D.edge([[532,268],[532,278]],{s:2,n:2});
    /* ---------- 3. indução ---------- */
    g += D.plate({x:334,y:278,w:396,h:160,label:'INDUÇÃO RETROATIVA · MEDIDA Q',tw:236,s:2,n:2,hot:[2]});
    g += L(348,312,`q = (1+r−d)/(u−d) = ${nf(B.q,3)} · 1−q = ${nf(1-B.q,3)}`,2,{size:10});
    g += L(348,327,'W = máx[ A ; (q·W↑ + (1−q)·W↓)/(1+r) ]',2,{size:10,c:'tmb'});
    g += L(348,342,`ano 3: W = máx[ V ; A ; ${nf(P.eta)}·V − ${nf(P.X)} ]`,2,{size:10});
    const CC = [486,552,620,690], cases = [['sem opção',B.v0,2],['abandono',B.va,3],['expansão',B.ve,4],['ambas',B.vb,5]];
    cases.forEach(([h,v,n],i)=>{ g += T(CC[i],366,h,n,{c:'tmb',size:10}) + T(CC[i],384,nf(v),n,{c:'tmb'}) + T(CC[i],402,i?'+'+nf(v-B.v0):'0,0',n,{size:10}); });
    g += L(348,384,'valor W0',2,{size:10,c:'t1'}) + L(348,402,'ganho',2,{size:10,c:'t1'});
    g += L(348,424,`sem opção: W0 = ${nf(B.v0)} = V0, a árvore reproduz o valor presente`,2,{size:10,c:'t2'});
    g += Bd(334,278,2);
    g += D.edge([[730,150],[746,150]],{s:5,n:5});
    /* ---------- 4. valor das opções ---------- */
    g += D.plate({x:746,y:18,w:196,h:250,label:'VALOR DAS OPÇÕES',tw:150,s:5,n:5,hot:[5]});
    [['abandono',B.va-B.v0,3,HUE[3]],['expansão',B.ve-B.v0,4,GOLD],['as duas',B.vb-B.v0,5,HUE[0]]].forEach(([nm,v,n,c],i)=>{ const y = 66+i*50;
      g += L(760,y,nm,n,{size:10,c:'t1'}) + rc(760,y+6,v*7.4,16,n,c,.85) + L(760+v*7.4+6,y+19,'+'+nf(v),n,{size:10.5,c:'tmb'}); });
    g += ln(756,222,934,222,5);
    g += L(760,238,`W0 = ${nf(B.vb)} > I = ${nf(P.I)}`,5,{size:10,c:'tmb'});
    g += L(760,252,`VPL com opções = +${nf(B.vb-P.I)}`,5,{size:10});
    g += Bd(746,18,5);
    g += D.edge([[844,268],[844,278]],{s:6,n:6});
    /* ---------- 5. probabilidades ---------- */
    g += D.plate({x:746,y:278,w:196,h:160,label:'PROBABILIDADES · Q × P',tw:166,s:6,n:6,hot:[6]});
    const PX = [776,846,908];
    ['V ano 3','Q','P'].forEach((h,i)=>{ g += T(PX[i],314,h,6,{c:'tmb',size:10}); });
    B.pr.slice().reverse().forEach((x,i)=>{ const y = 332+i*16; g += T(PX[0],y,nf(B.V3[x.j]),6) + T(PX[1],y,pc(x.q),6) + T(PX[2],y,pc(x.p),6,{c:x.j==0?'tmb':'tm'}); });
    g += ln(756,396,934,396,6);
    g += L(760,411,`default: ${pc(B.pd)} real · ${pc(B.pr[0].q)} Q`,6,{size:10,c:'tmb'});
    g += L(760,426,'p_P: V cresce 12% a.a. (premissa)',6,{size:10,c:'t2'});
    g += Bd(746,278,6);
    g += D.edge([[168,168],[168,178]],{s:6,n:6});
    /* ---------- 6. recuperação do Banco ---------- */
    g += D.plate({x:18,y:178,w:300,h:220,label:'RECUPERAÇÃO DO BANCO NO ANO 3',tw:240,s:6,n:6,hot:[6]});
    const px = V=>44+V*1.1, py = v=>332-v*1.7;
    g += ln(40,py(0),304,py(0),6) + ln(44,py(0),44,py(0)-125,6);
    g += ln(44,py(B.F),304,py(B.F),6,'#6f7f90','stroke-dasharray="4 3"');
    g += L(48,py(B.F)-5,`F = ${nf(B.F)}`,6,{size:9.5,c:'t2'});
    g += D.curve(`M${px(0)} ${py(B.F).toFixed(1)} L${px(230)} ${py(B.F).toFixed(1)}`,{s:6,n:6,hot:[6],col:HUE[2],w:3});
    g += D.curve(`M${px(0)} ${py(0)} L${px(B.F).toFixed(1)} ${py(B.F).toFixed(1)}`,{s:6,n:6,hot:[6],col:HUE[4],w:2.4});
    B.V3.forEach((V,j)=>{ g += `<circle cx="${px(V).toFixed(1)}" cy="${py(Math.min(B.F,V)).toFixed(1)}" r="4.2" fill="${j==0?HUE[4]:HUE[0]}" stroke="#fff" stroke-width="1.4" ${D.dat({s:6,n:6,hot:[6]})}/>`; });
    [0,50,100,150,200].forEach(V=>{ g += T(px(V),py(0)+12,nf(V,0),6,{size:9,c:'t2'}); });
    g += T(176,py(0)+24,'V no ano 3 (R$ mi)',6,{size:9.5,c:'t2'});
    g += L(120,py(B.F)-14,'com A: recebe F sempre',6,{size:9.5,c:'tmb'});
    g += L(px(B.F)+8,py(30),'sem salvamento: mín(F;V)',6,{size:9.5,c:'tmb'});
    g += L(34,376,'recuperação = mín[ F ; máx(V ; A) ]',6,{size:10,c:'tmb'});
    g += L(34,391,`A = ${nf(P.A)} ≥ F = ${nf(B.F)}: o default some`,6,{size:10});
    g += Bd(18,178,6);
    g += D.edge([[168,398],[168,408]],{s:6,n:6});
    /* ---------- 7. empréstimo ---------- */
    g += D.plate({x:18,y:408,w:300,h:174,label:'EMPRÉSTIMO DO BANCO · VALOR E PERDA',tw:270,s:6,n:6,hot:[6]});
    ['sem A','com A = 75'].forEach((h,i)=>{ g += T([200,276][i],440,h,6,{c:'tmb',size:10}); });
    [['valor Q (R$ mi)',nf(B.L0.v),nf(B.L1.v)],['spread justo (p.p.)',nf(B.L0.spread*100,2),'0,00'],['PD real (P)',pc(B.pd),'0,0%'],['LGD no default',pc(B.lgd),'—'],['perda esp. (ano 3)',nf(B.el,2),'0,00']].forEach(([nm,a,b],i)=>{ const y = 462+i*17;
      g += L(34,y,nm,6,{size:10,c:'t1'}) + T(200,y,a,6,{size:10.5}) + T(276,y,b,6,{size:10.5,c:'tmb'}); });
    g += ln(30,538,306,538,6);
    g += L(34,553,'com A ≥ F a dívida vale F/1,06³ (sem risco)',6,{size:10,c:'tmb'});
    g += L(34,568,'supõe garantia real sobre o salvamento',6,{size:10,c:'t2'});
    g += Bd(18,408,6);
    g += D.edge([[532,438],[532,448]],{s:3,n:3});
    /* ---------- 8. regiões de decisão ---------- */
    g += D.plate({x:334,y:448,w:396,h:134,label:'REGIÕES DE DECISÃO · ANO 3',tw:230,s:3,n:3,hot:[3]});
    const rx = V=>352+V*1.56;
    g += rc(rx(0),476,rx(P.A)-rx(0),22,3,HUE[3],.28,[3]) + rc(rx(P.A),476,rx(B.xb)-rx(P.A),22,3,'#9aa7b5',.25,[3]) + rc(rx(B.xb),476,rx(230)-rx(B.xb),22,4,GOLD,.30,[4]);
    g += T((rx(0)+rx(P.A))/2,491,'abandona',3,{size:10,c:'tmb'}) + T((rx(B.xb)+rx(230))/2,491,'expande',4,{size:10,c:'tmb'});
    g += T(rx(P.A),470,`A = ${nf(P.A,0)}`,3,{size:9.5,a:'end',c:'tmb'}) + T(rx(B.xb)+2,470,`X/(η−1) = ${nf(B.xb,0)}`,4,{size:9.5,a:'start',c:'tmb'});
    B.V3.forEach((V,j)=>{ g += `<circle cx="${rx(V).toFixed(1)}" cy="508" r="4" fill="${j==0?HUE[4]:HUE[0]}" stroke="#fff" stroke-width="1.3" ${D.dat({s:3,n:3,hot:[3]})}/>`;
      g += T(rx(V),522,`V ${nf(V)}`,3,{size:9.5,c:'t2',s:3}) + T(rx(V),534,`W ${nf(B.Wb[3][j])}`,5,{size:9.5,c:'tmb'}); });
    g += L(348,556,`abandona se V < A · expande se ${nf(P.eta)}V − ${nf(P.X)} > V (V > ${nf(B.xb,0)})`,3,{size:10});
    g += L(348,571,'entre 75 e 90 o projeto continua como está',3,{size:10,c:'t2'});
    g += Bd(334,448,3);
    /* ---------- legenda ---------- */
    g += D.plate({x:746,y:448,w:196,h:134,label:'LEGENDA E PREMISSAS',tw:178,s:0,n:0,hot:[]});
    g += `<rect x="758" y="468" width="22" height="11" rx="4" fill="none" stroke="${HUE[3]}" stroke-width="2.2" ${D.dat({s:0,n:0,hot:[]})}/>` + D.txt(786,477,'abandona',{c:'t2',a:'start',s:0,n:0,size:10});
    g += `<rect x="846" y="468" width="22" height="11" rx="4" fill="none" stroke="${GOLD}" stroke-width="2.2" ${D.dat({s:0,n:0,hot:[]})}/>` + D.txt(874,477,'expande',{c:'t2',a:'start',s:0,n:0,size:10});
    g += L(758,500,`q ${nf(B.q,3)} · p_P ${nf(B.pP,3)} (μ 12%)`,0,{size:10});
    g += L(758,515,`I ${nf(P.I,0)} · A ${nf(P.A,0)} · X ${nf(P.X,0)} · η ${nf(P.eta)}`,0,{size:10});
    g += L(758,530,'dívida 50,0: 9% a.a., 3 anos',0,{size:10});
    g += L(758,545,'V não paga fluxo no caminho',0,{size:10,c:'t2'});
    g += L(758,561,'projeto e contrato sintéticos',0,{size:10,c:'t2'});
    return g;
  },
  steps:[
    {t:'Projeto e empréstimo', d:'$VPL_{est}=V_0-I=0$', cap:`O Banco financia <b>R$ ${nf(P.D)} mi</b> de um projeto de R$ ${nf(P.I)} mi cujo valor presente é ${nf(P.V0)}: o <b>VPL estático</b> é zero. A dívida paga 9% a.a. e vence em 3 anos, com pagamento prometido <b>F = ${nf(B.F)}</b>. Myers (1977) vê o valor de uma empresa como ativos em operação mais <b>opções de crescimento</b>, e a dívida pesa sobre elas. Aqui o projeto tem duas opções reais: abandonar (por ${nf(P.A,0)}) e expandir.`,
      sym:[['V_0','valor presente do projeto'],['I','investimento (100,0)'],['F','principal e juros prometidos ao Banco (D·1,09³)']], ex:`V_0-I=100-100=0;\\;F=50\\times1{,}09^3=${tx(B.F)}`},
    {t:'Árvore do projeto', d:'$V_{t,j}=V_0\\,u^jd^{t-j}$', cap:`O valor do projeto sobe por <b>u = ${nf(P.u,2)}</b> ou desce por <b>d = 1/u = ${nf(B.d,3)}</b> a cada ano, por 3 anos: quatro valores finais, de ${nf(B.V3[0])} a ${nf(B.V3[3])}. Os fatores equivalem a uma volatilidade anual de cerca de 26% (ln 1,30). A árvore é a malha em que as decisões de abandonar e expandir são avaliadas por indução retroativa.`,
      sym:[['u,\\,d','fatores de alta e de baixa por ano'],['j','número de anos de alta'],['V_{t,j}','valor do projeto no nó (t, j)']], ex:`V_{3,3}=100\\times1{,}3^3=${tx(B.V3[3])};\\;V_{3,0}=100/1{,}3^3=${tx(B.V3[0])}`},
    {t:'Valor sem opções', d:'$q=\\dfrac{1+r-d}{u-d}$', cap:`Na <b>medida neutra ao risco</b> a probabilidade de alta é <b>q = ${nf(B.q,3)}</b> e todo valor se desconta à taxa livre de risco de 6%. Sem opções, a indução retroativa devolve exatamente o valor presente: <b>W₀ = ${nf(B.v0)} = V₀</b>, e o VPL é zero. É o teste de consistência da árvore: qualquer valor acima de 100 vem das opções, não de erro de precificação.`,
      sym:[['q','probabilidade neutra ao risco de alta'],['r','taxa livre de risco (6%)'],['W','valor do projeto com decisões ótimas']], ex:`q=\\dfrac{1{,}06-${tx(B.d,3)}}{1{,}30-${tx(B.d,3)}}=${tx(B.q,3)};\\;W_0=${tx(B.v0)}`},
    {t:'Abandono', d:'$W=\\max(A,\\,\\text{continuar})$', cap:`A <b>opção de abandono</b> é uma venda do projeto pelo salvamento <b>A = ${nf(P.A,0)}</b> a qualquer momento: um <b>put</b> americano. Ela é exercida onde o valor cai abaixo de ${nf(P.A,0)}: no ano 2 (V = ${nf(Vn(P,2,0))}) e no ano 3 (V = ${nf(B.V3[0])}). Com ela, o valor do projeto sobe de ${nf(B.v0)} para <b>${nf(B.va)}</b>: a opção vale ${nf(B.va-B.v0)} e limita a perda do pior caso a 75 em vez de 45,5.`,
      sym:[['A','valor de salvamento (venda dos ativos)'],['(\\cdot)','continuar = valor descontado esperado']], ex:`W_{2,0}=\\max(75,\\;\\text{cont.})=75;\\;W_0=${tx(B.va,2)}`},
    {t:'Expansão', d:'$W_3=\\max(V,\\,\\eta V-X)$', cap:`A <b>opção de expansão</b> permite, no ano 3, pagar <b>X = ${nf(P.X,0)}</b> para aumentar o projeto em <b>η = ${nf(P.eta)}×</b>. Vale a pena quando ${nf(P.eta)}V − ${nf(P.X,0)} > V, isto é, V > ${nf(B.xb,0)}: ocorre nos dois nós de cima (V = ${nf(B.V3[2])} e ${nf(B.V3[3])}). É uma opção de compra (call) sobre o projeto: o valor sobe de ${nf(B.v0)} para <b>${nf(B.ve)}</b>, ganho de ${nf(B.ve-B.v0)}. É a opção de crescimento de Myers (1977).`,
      sym:[['\\eta','fator de expansão (1,5)'],['X','custo da expansão (45,0)'],['V^*','V a partir do qual expande: X/(η−1) = 90']], ex:`W_{3,3}=1{,}5\\times${tx(B.V3[3])}-45=${tx(B.We[3][3])}`},
    {t:'Valor com opções', d:'$VPL_{opç}=W_0-I$', cap:`Com as duas opções, a árvore dá <b>W₀ = ${nf(B.vb)}</b>: o <b>VPL com opções</b> é +${nf(B.vb-P.I)}, embora o VPL estático seja zero (${nf(B.va-B.v0)} do abandono e ${nf(B.ve-B.v0)} da expansão; as regiões de exercício não se sobrepõem e os ganhos se somam). Projetos marginais viram viáveis pela flexibilidade, mas o valor depende de A e de X serem realizáveis, não só de uma planilha.`,
      sym:[['W_0','valor com as opções'],['VPL_{opç}','VPL expandido: W_0 − I']], ex:`W_3=\\max(V,75,1{,}5V-45);\\;W_0=${tx(B.vb)};\\;VPL=${tx(B.vb)}-100=${tx(B.vb-P.I)}`, ms:5200},
    {t:'Proteção do credor', d:'$R_3=\\min[F,\\,\\max(V,A)]$', cap:`Para o Banco, o abandono é uma <b>garantia</b>. Sem salvamento, o pior nó (V = ${nf(B.V3[0])}) recupera ${nf(B.V3[0])} de ${nf(B.F)}: <b>LGD de ${pc(B.lgd)}</b>, com PD real de ${pc(B.pd)} e perda esperada de ${nf(B.el,2)}. Com <b>A = ${nf(P.A,0)} ≥ F</b>, a recuperação é sempre F: PD e perda zeram, a dívida vale ${nf(B.L1.v)} (F descontado a 6%) e o spread justo cai de ${nf(B.L0.spread*100,2)} p.p. para zero. Isso exige garantia real sobre o salvamento.`,
      sym:[['R_3','recuperação do Banco no ano 3'],['PD,\\,LGD','probabilidade de default e perda dado o default'],['EL','perda esperada, PD × (F − V)']], ex:`LGD=\\dfrac{64{,}75-45{,}5}{64{,}75}=${tx(B.lgd*100)}\\%;\\;EL=${tx(B.pd*100)}\\%\\times${tx(B.lossNode,2)}=${tx(B.el,2)}`, ms:5600}
  ],
  fm:[
    {n:0, tex:'VPL_{est}=V_0-I=0,\\qquad F=D\\,(1+i)^3', lbl:'VPL estático e pagamento prometido ao Banco'},
    {n:1, tex:'V_{t,j}=V_0\\,u^{j}\\,d^{\\,t-j},\\qquad d=1/u', lbl:'árvore binomial do valor do projeto'},
    {n:2, tex:'q=\\dfrac{1+r-d}{u-d},\\qquad W_{t}=\\dfrac{q\\,W^{\\uparrow}_{t+1}+(1-q)\\,W^{\\downarrow}_{t+1}}{1+r}', lbl:'neutralidade ao risco; sem opções W_0 = V_0'},
    {n:3, tex:'W_t=\\max\\!\\Big(A,\\;\\dfrac{q\\,W^{\\uparrow}+(1-q)\\,W^{\\downarrow}}{1+r}\\Big)', lbl:'abandono: put americano com preço de exercício A'},
    {n:4, tex:'W_3=\\max\\!\\big(V_3,\\;\\eta\\,V_3-X\\big),\\qquad V^{*}=\\dfrac{X}{\\eta-1}', lbl:'expansão: call no ano 3; exerce se V > V*'},
    {n:5, tex:'W_3=\\max\\!\\big(V_3,\\,A,\\,\\eta V_3-X\\big),\\qquad VPL_{opç}=W_0-I', lbl:'valor com as duas opções'},
    {n:6, tex:'R_3=\\min\\!\\big(F,\\,\\max(V_3,A)\\big),\\qquad EL=PD_P\\,(F-R_3)', lbl:'recuperação do Banco e perda esperada'}
  ],
  charts:[
    {name:'Valor × salvamento', prov:'calc', note:`<b>Cálculo exato</b> da árvore de 3 anos do exemplo (u 1,30, r 6%, q ${nf(B.q,3)}) para valores de salvamento A de 40 a 100. A linha com a opção de abandono sobe com A; a linha “abandono + expansão” soma a opção de crescimento (+${nf(B.ve-B.v0)}). A tracejada é o valor sem opções (${nf(B.v0)}). Com A = ${nf(P.A,0)}, o valor é ${nf(B.va)} só com abandono e ${nf(B.vb)} com as duas. Abaixo de A ≈ 46 a opção não vale nada, porque o pior nó da árvore (${nf(B.V3[0])}) já está acima do salvamento.`,
      fn: api => {
        const As = []; for (let a=40;a<=100;a+=5) As.push(a);
        const f = (ab,ex)=>As.map(a=>[a, tree(Object.assign({},P,{A:a}),ab,ex)[0][0]]);
        return DL.C.lines({series:[{name:'abandono + expansão', pts:f(1,1), col:DL.SER[1]},{name:'só abandono', pts:f(1,0), col:DL.SER[0]},{name:'sem opções', pts:[[40,B.v0],[100,B.v0]], col:'#8a96a3', dash:[5,4]}],
          xmin:40, xmax:100, ymin:98, ymax:124, xt:[40,50,60,70,80,90,100], yt:[100,105,110,115,120], xf:v=>String(v), yf:v=>nf(v,0), tf:v=>nf(v,2), xl:'valor de salvamento A (R$ mi)', yl:'valor do projeto W₀',
          marks:[{x:P.A, label:'exemplo A = 75'}], points:[{x:P.A, y:B.vb, col:DL.SER[1], label:nf(B.vb), dx:-6, dy:-8, align:'right'}]})(api);
      }},
    {name:'Spread do Banco × A', prov:'calc', note:`<b>Cálculo exato</b>: spread de crédito justo (rendimento do empréstimo no valor Q menos os 6% livres de risco) para a dívida de ${nf(P.D,0)} a 9% a.a. (F = ${nf(B.F)}) quando o Banco tem recuperação mínima A no ano 3. Sem piso, o spread justo é ${nf(B.L0.spread*100,2)} p.p., contra os 3,00 p.p. cobrados (linha tracejada); ele cai com A e zera quando A ≥ F = ${nf(B.F)}. A diferença entre o cobrado e o justo (cerca de 2 p.p.) cobre custo de capital, despesas e perda inesperada, que este modelo não mede. Vale só com garantia real sobre o salvamento.`,
      fn: api => {
        const As = []; for (let a=40;a<=100;a+=2.5) As.push(a);
        return DL.C.lines({series:[{name:'spread justo', pts:As.map(a=>[a, Math.max(0,loan(P,a).spread*100)]), col:DL.SER[0]},{name:'spread cobrado (9% − 6%)', pts:[[40,3],[100,3]], col:'#8a96a3', dash:[5,4]}],
          xmin:40, xmax:100, ymin:0, ymax:3.5, xt:[40,50,60,70,80,90,100], yt:[0,1,2,3], xf:v=>String(v), yf:v=>nf(v,0)+' p.p.', tf:v=>nf(v,2)+' p.p.', xl:'recuperação mínima A (R$ mi)', yl:'spread (p.p.)',
          marks:[{x:B.F, label:'A = F'}], points:[{x:P.A, y:0, col:DL.SER[0], label:'A = 75: zero', dx:-6, dy:-10, align:'right'}]})(api);
      }}
  ],
  cards:{
    oque:'Valoração da <b>flexibilidade</b> de um projeto: abandonar, expandir ou esperar são opções, e a árvore binomial as avalia por indução retroativa. Para o credor, a opção de abandono é uma recuperação mínima.',
    intuicao:'Como um contrato que deixa sair se der errado e dobrar a aposta se der certo: vale mais que o mesmo projeto sem escolhas. Para o banco, a saída é a garantia que limita a perda.',
    quando:'Financiamento de projetos e expansão com incerteza (plantas, carteiras novas): valorar a flexibilidade, dimensionar a dívida contra o valor de salvamento e discutir cláusulas de garantia.',
    limite:'Árvore de 3 passos, volatilidade e salvamento fixos e conhecidos; o valor do projeto não paga fluxos no caminho e o salvamento é certo e imediato. Na prática, A é incerto, o ativo é ilíquido e o exercício das opções é decidido pela administração, que pode ter conflito com o credor (Myers, 1977). A expansão é financiada fora do empréstimo.',
    custo:'Baixo para calcular; alto para estimar. A volatilidade do projeto, o valor de venda dos ativos e o custo de expandir exigem dados do setor e avaliação independente das garantias.'
  },
  refs:[
    {k:'paper', t:'Myers, S. C. (1977). Determinants of Corporate Borrowing. Journal of Financial Economics, 5(2), 147–175.', u:'https://doi.org/10.1016/0304-405X(77)90015-0'},
    {k:'read', t:'Dixit, A. K.; Pindyck, R. S. (1994). Investment under Uncertainty. Princeton University Press.'}
  ],
  books:[['dixit','Opções reais: valor da flexibilidade, investimento irreversível e a árvore de decisão'],['damodaran','Opções embutidas em projetos e em empresas, e seu valor'],['bessis','Recuperação, LGD e garantias na análise de crédito do banco']]
});
})();
