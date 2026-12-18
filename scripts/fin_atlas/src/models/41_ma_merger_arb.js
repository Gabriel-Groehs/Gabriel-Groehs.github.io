/* Arbitragem de fusões — Mitchell & Pulvino (JF 2001). O Banco financia um fundo que compra a ação da alvo com spread.
   Exemplo: Adquirente S.A. oferece R$ 100,00 em dinheiro pela Alvo S.A. (não perturbada: 80,00; mercado: 94,00), prazo 6 meses,
   CDI 10% a.a.; o fundo compra 1 milhão de ações com 70% de financiamento (LTV) e covenant de 80%.
   Todas as contas saem de run(): diagrama, fórmulas, legendas e gráficos usam os mesmos números. */
(function(){
/* ---------- modelo de cálculo (R$; ações em milhões => resultados em R$ milhões) ---------- */
const P = {Po:100, Pu:80, Pm:94, T:.5, rf:.10, n:1, ltv:.70, cov:.80, pAn:.90};
const SCN = [{nm:'queda leve', px:80, w:.6}, {nm:'queda média', px:72, w:.3}, {nm:'queda severa', px:60, w:.1}];
function run(o){
  o = Object.assign({}, P, o||{});
  const g = 1+o.rf*o.T, S = o.Po-o.Pm, sp = S/o.Pm, ann = sp/o.T, exc = ann-o.rf;
  const p = (o.Pm*g-o.Pu)/(o.Po-o.Pu), up = o.Po/o.Pm-1, dn = o.Pu/o.Pm-1;
  const bond = o.Po/g, put = (o.Po-o.Pu)*(1-p)/g;
  const Ev = o.pAn*o.Po+(1-o.pAn)*o.Pu, er = Ev/o.Pm-1, exr = er-o.rf*o.T;
  const V = o.n*o.Pm, L = o.ltv*V, E = V-L, jur = L*o.rf*o.T;
  const profS = o.n*S-jur, profB = o.n*(o.Pu-o.Pm)-jur;
  const ltvB = L/(o.n*o.Pu), call = Math.max(0, L-o.cov*o.n*o.Pu);
  const sc = SCN.map(s=>({nm:s.nm, px:s.px, w:s.w, ltv:L/(o.n*s.px), fal:Math.max(0, L-o.n*s.px)}));
  const elg = sc.reduce((a,s)=>a+s.w*s.fal,0), pb = 1-p, EL = pb*elg;
  const pl = pb*sc.filter(s=>s.fal>0).reduce((a,s)=>a+s.w,0), fmax = Math.max(...sc.map(s=>s.fal));
  return {g,S,sp,ann,exc,p,up,dn,bond,put,Ev,er,exr,V,L,E,jur,profS,profB,ltvB,call,sc,elg,pb,EL,pl,fmax,lgd:fmax/L};
}
const R = run();
const nf = (v,d=1)=>{ const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g,'.'); return (v<0?'−':'')+p[0]+(p[1]?','+p[1]:''); };
const tx = (v,d=1)=>nf(v,d).replace(',','{,}').replace(/\./g,'\\,').replace('−','-');
const pc = (v,d=1)=>nf(v*100,d)+'%', tp = (v,d=1)=>tx(v*100,d)+'\\%';
const sgn = (v,d=2)=>(v>=0?'+':'−')+nf(Math.abs(v),d);
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const SC3 = R.sc[2];

DL.model({
  id:'merger_arb', name:'Arbitragem de fusões', full:'Arbitragem de fusões: spread do negócio, probabilidade implícita e perda no rompimento', year:2001,
  authors:'Mark Mitchell & Todd Pulvino', venue:'Journal of Finance',
  fam:'ma', tipo:'val', apps:['transacao'],
  summary:`O spread entre a oferta e o preço é o prêmio pelo risco de o negócio romper. Dele sai a probabilidade implícita de conclusão (${pc(R.p)}); o Banco que financia o fundo mede a perda se a ação voltar a R$ 80 ou menos.`,
  diaTitle:'oferta e spread → probabilidade implícita → payoff → posição financiada → rompimento e perda do Banco',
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
    /* ---------- 1. oferta e preços ---------- */
    g += D.plate({x:18,y:18,w:300,h:214,label:'OFERTA × MERCADO · R$ POR AÇÃO',tw:218,s:0,n:0,hot:[0]});
    const py = p=>205-(p-76)*5.536;
    g += ln(130,54,130,210,0);
    [[P.Po,'oferta (dinheiro) '+nf(P.Po),'+'+pc(R.up),'t2'],[P.Pm,'mercado hoje '+nf(P.Pm),'','t1'],[P.Pu,'sem negócio '+nf(P.Pu),'−'+pc(-R.dn),'t2']].forEach(([v,t,q,c])=>{
      g += `<circle cx="130" cy="${py(v).toFixed(1)}" r="5" fill="${HUE[0]}" ${D.dat({s:0,n:0,hot:[0]})}/>`;
      g += L(146,py(v)+4,t,0,{c});
      if (q) g += Rr(308,py(v)+4,q,0,{c:'tmb'});
    });
    g += D.brace({y1:py(P.Po),y2:py(P.Pm),x:122,left:true,label:'ganho '+nf(R.S),s:0,n:0,hot:[0]});
    g += D.brace({y1:py(P.Pm),y2:py(P.Pu),x:122,left:true,label:'perda '+nf(P.Pm-P.Pu),s:0,n:0,hot:[0]});
    g += T(214,226,'1 ação · fecha em 6 meses',0,{size:10});
    g += B(18,18,0);
    /* ---------- 2. spread e anualização ---------- */
    g += D.plate({x:330,y:18,w:300,h:214,label:'SPREAD E ANUALIZAÇÃO',tw:176,s:0,n:0,hot:[0]});
    [['spread (oferta − preço)',nf(R.S,2)],['spread / preço',pc(R.sp,2)],['prazo até o fechamento',nf(P.T,1)+' ano'],['anualizado (÷ prazo)',pc(R.ann,2)],['CDI (taxa livre de risco)',pc(P.rf,2)]].forEach(([a,b],i)=>{
      g += L(346,70+i*21,a,0,{c:i==3?'t1':'t2'}) + Rr(500,70+i*21,b,0,{c:i==3?'tmb':'tm'});
    });
    g += ln(346,162,500,162,0);
    g += D.box({x:346,y:172,w:154,h:44,t:pc(R.exc,2)+' a.a.',sub:'excesso sobre o CDI',s:0,n:0,c:'gold',badge:false,fs:13.5});
    g += T(560,60,'% a.a.',0,{c:'t2',size:10});
    g += D.bars({x:520,y:68,w:84,h:96,vals:[R.ann*100,P.rf*100,R.exc*100],max:14,gap:7,labels:['spr.','CDI','exc.'],lsize:10,s:0,n:0,op:.8});
    g += T(560,196,'spread: 12,8 · CDI: 10,0',0,{c:'t2',size:10});
    g += T(560,210,'excesso: 2,8',0,{c:'t2',size:10});
    g += D.edge([[318,125],[330,125]],{s:0,n:0,flow:false});
    g += B(330,18,0);
    /* ---------- 3. probabilidade implícita ---------- */
    g += D.plate({x:644,y:18,w:300,h:214,label:'PROBABILIDADE IMPLÍCITA',tw:190,s:1,n:1,hot:[1]});
    const bx = 660, bw = 268, wp = bw*R.p;
    g += rc(bx,56,wp,28,1,HUE[1],.85) + rc(bx+wp,56,bw-wp,28,1,HUE[4],.9);
    g += T(bx+wp/2,75,'conclui '+pc(R.p),1,{c:'tmb',size:11,fill:'#fff'});
    g += L(bx,102,'preço = p · 100 + (1 − p) · 80, descontado',1,{c:'t2'}) + Rr(bx+bw,100+14,'rompe '+pc(R.pb),1,{c:'tmb',size:10.5});
    g += T(794,130,`p = (94,0 × 1,05 − 80,0) / (100,0 − 80,0)`,1,{size:10.5});
    g += T(794,146,`= ${nf(P.Pm*R.g,2)} − 80,0 / 20,0 = ${pc(R.p)}`,1,{c:'tmb'});
    const tp4 = [90,92,94,95];
    g += L(660,172,'preço',1,{c:'t2'}) + L(660,192,'p implícita',1,{c:'t2'});
    g += rc(852,160,40,40,1,HUE[1],.14);
    tp4.forEach((v,i)=>{ const q = (v*R.g-P.Pu)/(P.Po-P.Pu), x = 760+i*44.5;
      g += T(x+18,172,nf(v,0),1,{c:v==94?'tmb':'tm'}) + T(x+18,192,pc(q),1,{c:v==94?'tmb':'tm',size:10}); });
    g += T(794,218,'cada R$ 1 a mais = +5,25 p.p. de p',1,{c:'t2',size:10});
    g += D.edge([[630,125],[644,125]],{s:1,n:1,flow:false});
    g += B(644,18,1);
    /* ---------- 4. payoff assimétrico + retorno esperado ---------- */
    g += D.plate({x:18,y:248,w:300,h:200,label:'PAYOFF · RETORNO ESPERADO',tw:200,s:2,n:2,hot:[2]});
    const z = 312, k = 3.4;
    g += ln(28,z,160,z,2);
    g += rc(42,z-R.up*100*k,34,R.up*100*k,2,HUE[2],.75) + rc(106,z,34,-R.dn*100*k,2,HUE[4],.75,[2]);
    g += T(59,z-R.up*100*k-5,'+'+pc(R.up),2,{c:'tmb'}) + T(123,z-R.dn*100*k+14,'−'+pc(-R.dn),2,{c:'tmb'});
    g += T(59,z+16,'conclui',2,{c:'t2',size:10}) + T(59,z+28,pc(R.p),2,{c:'t2',size:10}) ;
    g += T(123,z-8,'rompe '+pc(R.pb),2,{c:'t2',size:10});
    g += D.box({x:30,y:392,w:80,h:42,t:nf(R.bond,2),sub:'título 100/1,05',s:2,n:2,badge:false,fs:12.5,fs2:10});
    g += D.op({x:122,y:413,r:10,t:'−',s:2,n:2,fs:14});
    g += D.box({x:136,y:392,w:62,h:42,t:nf(R.put,2),sub:'put 20',s:2,n:2,badge:false,c:'soft',fs:12.5,fs2:10});
    g += D.op({x:210,y:413,r:10,t:'=',s:2,n:2,fs:14});
    g += D.box({x:224,y:392,w:78,h:42,t:nf(R.bond-R.put,2),sub:'preço de mercado',s:2,n:2,badge:false,c:'gold',fs:12.5,fs2:10});
    g += D.plate({x:170,y:266,w:138,h:112,label:'E[R] · p = 90%',tw:106,s:3,n:3,hot:[3]});
    g += L(180,298,'E[V] = 98,00',3,{c:'t2'}) + L(180,316,'retorno '+sgn(R.er*100)+'%',3,{c:'t2'}) + L(180,334,'CDI 6m +'+nf(P.rf*P.T*100,2)+'%',3,{c:'t2'});
    g += D.box({x:180,y:344,w:118,h:28,t:'excesso '+sgn(R.exr*100)+' p.p.',s:3,n:3,badge:false,c:'gold',fs:11.5});
    g += D.edge([[318,348],[330,348]],{s:4,n:4,flow:false});
    g += B(18,248,2);
    g += `<g class="lbl" ${D.dat({s:3,n:3,hot:[]})}><circle class="nbg" cx="170" cy="266" r="8.6"/><text class="nbt" x="170" y="269.4" text-anchor="middle">4</text></g>`;
    /* ---------- 5. posição financiada ---------- */
    g += D.plate({x:330,y:248,w:300,h:200,label:'POSIÇÃO FINANCIADA · LTV',tw:190,s:4,n:4,hot:[4]});
    const sk = 1.05, cy0 = 384, E_MID = R.E*sk/2+4;
    g += rc(354,cy0-R.L*sk,56,R.L*sk,4,HUE[4],.8) + rc(354,cy0-R.V*sk,56,R.E*sk,4,HUE[4],.35);
    g += L(354,cy0-R.V*sk-8,'ações compradas '+nf(R.V)+' (1 mi × R$ 94,0)',4,{c:'t1'});
    g += L(420,cy0-R.V*sk+E_MID,'Equity do fundo '+nf(R.E),4,{c:'t2'});
    g += L(420,cy0-R.L*sk/2+4,'Empréstimo do Banco '+nf(R.L),4,{c:'tmb'});
    g += L(420,cy0-R.L*sk/2+18,'LTV '+pc(P.ltv)+' · covenant '+pc(P.cov,0),4,{c:'t2'});
    g += L(346,cy0+18,'juros 6m: 65,8 × 10% × 0,5 = '+nf(R.jur,2),4,{c:'t2'});
    g += rc(346,cy0+30,268,10,4,HUE[4],.15) + rc(346,cy0+30,268*P.ltv,10,4,HUE[4],.8);
    g += ln(346+268*P.cov,cy0+25,346+268*P.cov,cy0+45,4,'3 2','#b0413e');
    g += T(346+268*P.cov,cy0+54,'covenant 80%',4,{c:'t2',size:10}) + L(346,cy0+54,'LTV 70%',4,{c:'t2',size:10});
    g += D.edge([[630,348],[644,348]],{s:5,n:5,flow:false});
    g += B(330,248,4);
    /* ---------- 6. rompimento ---------- */
    g += D.plate({x:644,y:248,w:300,h:200,label:'ROMPIMENTO · MARGIN CALL',tw:206,s:5,n:5,hot:[5]});
    g += L(660,284,'ação volta a '+nf(P.Pu)+' → garantia '+nf(R.V*P.Pu/P.Pm,1)+' ',5,{c:'t2'});
    g += L(660,304,'LTV = '+nf(R.L)+' / '+nf(P.Pu)+' = '+pc(R.ltvB),5,{c:'tmb',size:11.5});
    g += L(660,322,'> covenant '+pc(P.cov,0)+' → chamada de '+nf(R.call,1),5,{c:'t2'});
    g += rc(660,334,268*Math.min(R.ltvB,1),9,5,HUE[4],.8) + rc(660,334,268,9,5,HUE[4],.12) + ln(660+268*P.cov,330,660+268*P.cov,347,5,'3 2','#b0413e');
    g += D.box({x:660,y:358,w:130,h:50,t:sgn(R.profS)+' mi',sub:'fecha · '+sgn(R.profS/R.E*100,1)+'% do PL',s:5,n:5,badge:false,c:'soft',fs:13,fs2:10});
    g += D.box({x:798,y:358,w:130,h:50,t:sgn(R.profB)+' mi',sub:'rompe · '+sgn(R.profB/R.E*100,1)+'% do PL',s:5,n:5,badge:false,c:'gold',fs:13,fs2:10});
    g += T(794,428,'resultado do fundo em 6 meses, após juros de '+nf(R.jur,2),5,{c:'t2',size:10});
    g += D.edge([[794,448],[794,457],[534,457],[534,466]],{s:6,n:6});
    g += D.edge([[480,448],[480,457],[218,457],[218,466]],{s:6,n:6});
    g += B(644,248,5);
    /* ---------- 7. gap e perda do Banco ---------- */
    g += D.plate({x:18,y:466,w:400,h:124,label:'GAP APÓS A RUPTURA',tw:170,s:6,n:6,hot:[6]});
    const cx7 = [34,184,246,318,386], hd = ['cenário','preço','prob.','LTV','falta'];
    hd.forEach((h,i)=>{ g += T(cx7[i],494,h,6,{c:'tmb',a:i?'middle':'start'}); });
    g += ln(30,502,404,502,6);
    R.sc.forEach((s,i)=>{ const y = 520+i*20, hl = s.fal>0;
      if (hl) g += rc(28,y-14,378,19,6,HUE[4],.13);
      g += L(cx7[0],y,s.nm,6,{c:hl?'t1':'t2'}) + T(cx7[1],y,nf(s.px,1),6,{c:hl?'t1':'t2'}) + T(cx7[2],y,pc(s.w,0),6,{c:hl?'t1':'t2'}) + T(cx7[3],y,pc(s.ltv),6,{c:hl?'t1':'t2'}) + T(cx7[4],y,nf(s.fal,1),6,{c:hl?'tmb':'t2'});
    });
    g += L(cx7[0],y7(),'perda esperada dado o rompimento',6,{c:'t2',size:10}) + T(cx7[4],y7(),nf(R.elg,2),6,{c:'tmb'});
    function y7(){ return 582; }
    g += B(18,466,6);
    /* ---------- 8. perda esperada ---------- */
    g += D.plate({x:430,y:466,w:208,h:124,label:'PERDA ESPERADA',tw:120,s:6,n:6,hot:[6]});
    [['PD (rompimento)',pc(R.pb)],['P(perda) = PD × 10%',pc(R.pl,2)],['EAD (empréstimo)',nf(R.L,1)],['LGD se perde (5,8 / 65,8)',pc(R.lgd)]].forEach(([a,b],i)=>{
      g += L(442,494+i*17,a,6,{c:'t2',size:10.5}) + Rr(626,494+i*17,b,6,{c:'tmb',size:10.5}); });
    g += D.box({x:442,y:556,w:184,h:28,t:'EL = R$ '+nf(R.EL*1000,1)+' mil',s:6,n:6,badge:false,c:'gold',fs:12.5});
    /* ---------- legenda ---------- */
    g += D.plate({x:652,y:466,w:292,h:124,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    g += rc(666,490,26,12,0,HUE[0],.8,[]) + L(700,500,'preço e spread',0,{c:'t2'});
    g += rc(666,510,26,12,4,HUE[4],.8,[]) + L(700,520,'posição e rompimento',0,{c:'t2'});
    g += `<line x1="796" y1="496" x2="818" y2="496" stroke="#b0413e" stroke-width="1.6" stroke-dasharray="3 2" ${D.dat({s:0,n:0,hot:[]})}/>` + L(824,500,'covenant',0,{c:'t2'});
    g += L(666,544,'R$ por ação; 1 milhão de ações; resultados em R$ mi.',0,{c:'t2',size:10});
    g += L(666,560,'Dados e preços ilustrativos (Alvo S.A.,',0,{c:'t2',size:10});
    g += L(666,574,'Adquirente S.A., Banco e fundo fictícios).',0,{c:'t2',size:10});
    return g;
  },
  steps:[
    {t:'Spread do negócio', d:'$S=P_o-P_m$', cap:`O Adquirente S.A. oferece <b>R$ 100,00 em dinheiro</b> por ação da Alvo S.A., hoje a R$ 94,00; sem o negócio ela valeria R$ 80,00. O <b>spread bruto</b> é R$ ${nf(R.S,2)}, ou ${pc(R.sp,2)} em 6 meses: <b>${pc(R.ann,2)} a.a.</b> contra um CDI de ${pc(P.rf,2)}, excesso de ${nf(R.exc*100,2)} p.p. Mitchell e Pulvino (2001) tratam esse excesso como compensação pelo risco de o negócio romper.`,
      sym:[['P_o','preço da oferta'],['P_m','preço de mercado'],['T','prazo até o fechamento (anos)'],['r_f','CDI, taxa livre de risco']], ex:`\\dfrac{100-94}{94}=${tp(R.sp,2)};\\;\\dfrac{${tp(R.sp,2)}}{0{,}5}=${tp(R.ann,2)};\\;${tp(R.ann,2)}-10\\%=${tp(R.exc,2)}`},
    {t:'Prob. implícita', d:'$p=\\dfrac{P_m(1+r_fT)-P_u}{P_o-P_u}$', cap:`Se o preço é o valor esperado descontado, <b>p · 100 + (1 − p) · 80 = 94 · 1,05</b>, e a <b>probabilidade implícita de conclusão</b> é <b>${pc(R.p)}</b>. Cada R$ 1 a mais no preço soma 5,25 p.p. de probabilidade; acima de R$ ${nf(R.bond,2)} (100 descontado) o preço seria inconsistente, sem arbitragem possível.`,
      sym:[['p','probabilidade implícita de conclusão'],['P_u','preço não perturbado (sem o negócio)'],['1+r_fT','fator de capitalização a juros simples']], ex:`p=\\dfrac{94\\times1{,}05-80}{100-80}=\\dfrac{${tx(P.Pm*R.g,2)}-80}{20}=${tp(R.p)}`},
    {t:'Payoff assimétrico', d:'$+6{,}38\\%\\ \\text{ou}\\ -14{,}89\\%$', cap:`A posição ganha pouco se o negócio fecha (+${pc(R.up,2)}) e perde muito se rompe (−${pc(-R.dn,2)}, de volta a R$ 80). É <b>vender seguro</b>: equivale a comprar um título de R$ 100 (valor presente ${nf(R.bond,2)}) e vender uma put de R$ 20 sobre o rompimento, avaliada em R$ ${nf(R.put,2)}. Mitchell e Pulvino (2001) mostram retornos de arbitragem de fusões parecidos com os de vender puts de índice sem cobertura.`,
      sym:[['R_+,\\;R_-','retorno se fecha e se rompe'],['\\text{título}','R$ 100 pagos no fechamento, descontados'],['\\text{put}','perda de R$ 20 com probabilidade 1 − p']], ex:`\\dfrac{100}{1{,}05}-\\dfrac{20\\times0{,}065}{1{,}05}=${tx(R.bond,2)}-${tx(R.put,2)}=${tx(R.bond-R.put,2)}`},
    {t:'Retorno esperado', d:'$E[R]=pR_++(1-p)R_-$', cap:`Se a analista do Banco estima a probabilidade em ${pc(P.pAn,0)}, e não nos ${pc(R.p)} do mercado, o retorno esperado em 6 meses é <b>${sgn(R.er*100)}%</b>, abaixo dos 5,00% do CDI: excesso de ${sgn(R.exr*100)} p.p. O equilíbrio ocorre em p* = ${pc(R.p)}, igual à probabilidade implícita; abaixo disso o arbitrador recebe menos do que o risco que carrega.`,
      sym:[['E[R]','retorno esperado em 6 meses'],['p^*','probabilidade que zera o excesso sobre o CDI']], ex:`0{,}90(${tp(R.up,2)})+0{,}10(-${tp(-R.dn,2)})=${tp(R.er,2)}\\;<\\;5{,}00\\%`},
    {t:'Posição financiada', d:'$L=\\lambda\\,n\\,P_m$', cap:`O fundo compra <b>1 milhão de ações</b> (V = R$ ${nf(R.V)} mi) e o Banco empresta ${pc(P.ltv,0)}: <b>L = R$ ${nf(R.L)} mi</b>, com R$ ${nf(R.E)} mi de capital do fundo. O covenant é de LTV até ${pc(P.cov,0)}. Juros de 6 meses ao CDI: R$ ${nf(R.jur,2)} mi. A garantia são as próprias ações da Alvo, cujo preço depende do negócio que se financia.`,
      sym:[['\\lambda','LTV inicial (empréstimo / valor da posição)'],['n','nº de ações (1 milhão)'],['E','capital do fundo = V − L']], ex:`L=0{,}70\\times94=${tx(R.L)};\\;E=94-${tx(R.L)}=${tx(R.E)};\\;J=${tx(R.L)}\\times10\\%\\times0{,}5=${tx(R.jur,2)}`},
    {t:'Rompimento', d:'$LTV=\\dfrac{L}{n\\,P_u}$', cap:`Se o negócio rompe, a ação volta a R$ 80,00 e a garantia cai de 94,0 para 80,0. O LTV sobe a <b>${pc(R.ltvB)}</b>, acima do covenant de ${pc(P.cov,0)}: <b>chamada de margem de R$ ${nf(R.call,1)} mi</b>. O fundo perde R$ ${nf(-R.profB,2)} mi (14,0 de preço mais ${nf(R.jur,2)} de juros), ${sgn(R.profB/R.E*100,1)}% do capital, contra ${sgn(R.profS/R.E*100,1)}% se o negócio fechasse.`,
      sym:[['LTV','empréstimo sobre o valor da garantia'],['\\kappa','LTV máximo do covenant (80%)']], ex:`LTV=\\dfrac{${tx(R.L)}}{80}=${tp(R.ltvB)};\\;chamada=${tx(R.L)}-0{,}80\\times80=${tx(R.call)}`, ms:5200},
    {t:'Gap e perda do Banco', d:'$EL=PD\\times E[\\text{falta}]$', cap:`Na ruptura o preço pode cair abaixo de 80,0 (venda forçada de outros fundos, mercado em estresse). Em três cenários (80, 72 e 60, com 60%, 30% e 10% de peso), só o de 60 deixa o Banco no prejuízo: <b>falta de R$ ${nf(R.fmax,1)} mi</b> (LGD de ${pc(R.lgd)}). Com PD de ruptura de ${pc(R.pb)}, a probabilidade de perda é ${pc(R.pl,2)} e a perda esperada, <b>R$ ${nf(R.EL*1000,1)} mil</b>. Pior caso: o fundo não cobre a chamada.`,
      sym:[['\\text{falta}_k','empréstimo menos garantia no cenário k, se positivo'],['w_k','peso do cenário k, dado o rompimento'],['PD','probabilidade de rompimento = 1 − p']], ex:`EL=0{,}065\\times(0{,}6\\cdot0+0{,}3\\cdot0+0{,}1\\times${tx(R.fmax,1)})=${tx(R.EL,4)}\\ \\text{(R\\$ mi)}`, ms:5600}
  ],
  fm:[
    {n:0, tex:'S=P_o-P_m,\\qquad \\dfrac{S}{P_m}\\cdot\\dfrac{1}{T}', lbl:'spread bruto e spread anualizado'},
    {n:0, tex:'\\text{excesso}=\\dfrac{S}{P_m\\,T}-r_f', lbl:'excesso sobre a taxa livre de risco'},
    {n:1, tex:'P_m\\,(1+r_fT)=p\\,P_o+(1-p)\\,P_u', lbl:'preço = valor esperado descontado'},
    {n:1, tex:'p=\\dfrac{P_m(1+r_fT)-P_u}{P_o-P_u}', lbl:'probabilidade implícita de conclusão'},
    {n:2, tex:'R_+=\\dfrac{P_o}{P_m}-1,\\qquad R_-=\\dfrac{P_u}{P_m}-1', lbl:'retornos nos dois estados: ganho pequeno, perda grande'},
    {n:2, tex:'P_m=\\dfrac{P_o}{1+r_fT}-\\dfrac{(1-p)(P_o-P_u)}{1+r_fT}', lbl:'título menos put vendida: o "vender seguro"'},
    {n:3, tex:'E[R]=p\\,R_++(1-p)\\,R_-', lbl:'retorno esperado com a probabilidade do analista'},
    {n:3, tex:'p^*=\\dfrac{r_fT-R_-}{R_+-R_-}', lbl:'probabilidade de equilíbrio (excesso zero)'},
    {n:4, tex:'L=\\lambda\\,n\\,P_m,\\qquad E=n\\,P_m-L', lbl:'empréstimo, capital do fundo'},
    {n:4, tex:'J=L\\,r_f\\,T', lbl:'juros do empréstimo até o fechamento'},
    {n:5, tex:'LTV=\\dfrac{L}{n\\,P_u},\\qquad \\text{chamada}=\\max\\!\\big(0,\\,L-\\kappa\\,n\\,P_u\\big)', lbl:'LTV após o rompimento e chamada de margem'},
    {n:6, tex:'\\text{falta}_k=\\max\\!\\big(0,\\,L-n\\,P_k\\big)', lbl:'insuficiência de garantia por cenário de preço'},
    {n:6, tex:'EL=(1-p)\\sum_k w_k\\,\\text{falta}_k', lbl:'perda esperada do Banco', hot:[6]}
  ],
  charts:[
    {name:'Probabilidade implícita', prov:'calc', note:`<b>Cálculo exato</b> de p = (P·(1 + CDI·T) − 80) / (100 − 80), com CDI de 10% a.a., para três prazos até o fechamento. O ponto marca o exemplo (R$ 94,00, 6 meses, p = ${pc(R.p)}). Quanto mais longo o prazo, mais caro fica o dinheiro no tempo e menor o preço compatível com a mesma probabilidade; as linhas só vão até p = 100%, onde o preço deixaria de ser compatível com qualquer probabilidade. Aproxima o preço por valor esperado neutro ao risco, sem custo de capital da arbitragem.`,
      fn: api => {
        const pr = []; for (let v=86; v<=97.01; v+=.5) pr.push(v);
        const ser = (T,nm,col,dash)=>({name:nm, col, dash, pts:pr.map(v=>[v,(v*(1+P.rf*T)-P.Pu)/(P.Po-P.Pu)]).filter(q=>q[1]<=1.0001&&q[1]>=0)});
        return DL.C.lines({series:[ser(.25,'prazo 3 meses',DL.SER[2]), ser(.5,'prazo 6 meses',DL.SER[0]), ser(1,'prazo 12 meses',DL.SER[1])],
          xmin:86, xmax:97, ymin:.4, ymax:1.02, xt:[86,88,90,92,94,96], yt:[.4,.6,.8,1], xf:v=>nf(v,0), yf:v=>nf(v*100,0)+'%', tf:v=>nf(v*100,1)+'%', xl:'preço da ação (R$)', yl:'probabilidade implícita de conclusão',
          marks:[{x:94, label:'R$ 94,00'}], points:[{x:94, y:R.p, col:DL.SER[0], label:pc(R.p), dx:8, dy:14}]})(api);
      }},
    {name:'Falta de garantia do Banco', prov:'calc', note:`<b>Cálculo exato</b>: falta de garantia = max(0, empréstimo − preço de rompimento) para 1 milhão de ações, com LTV inicial de 60%, 70% (o exemplo) e 80% sobre R$ 94,00. O ponto marca o cenário severo do exemplo: preço 60 e falta de R$ ${nf(SC3.fal,1)} mi. Um LTV menor desloca o ponto em que o Banco começa a perder: com 60%, só abaixo de R$ 56,40. A linha vertical é o preço sem negócio (80). Não inclui aporte do fundo nem custo de execução da garantia (pior caso).`,
      fn: api => {
        const pr = []; for (let v=50; v<=90.01; v+=2) pr.push(v);
        const ser = (l,nm,col)=>({name:nm, col, pts:pr.map(v=>[v,Math.max(0,l*P.Pm*P.n-P.n*v)])});
        return DL.C.lines({series:[ser(.6,'LTV 60% (empréstimo 56,4)',DL.SER[2]), ser(.7,'LTV 70% (exemplo: 65,8)',DL.SER[0]), ser(.8,'LTV 80% (75,2)',DL.SER[1])],
          xmin:50, xmax:90, ymin:0, ymax:26, xt:[50,60,70,80,90], yt:[0,5,10,15,20,25], xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>'R$ '+nf(v,1)+' mi', xl:'preço da ação após o rompimento (R$)', yl:'falta de garantia (R$ mi)',
          marks:[{x:80, label:'sem negócio'}], points:[{x:60, y:SC3.fal, col:DL.SER[0], label:'60 · falta '+nf(SC3.fal,1), dx:-8, dy:-10, align:'right'}]})(api);
      }}
  ],
  cards:{
    oque:'Compra da ação da empresa-alvo com <b>spread</b> sobre o preço da oferta, apostando que o negócio será concluído. O preço de mercado embute a probabilidade de conclusão e o retorno é o prêmio por suportar a queda se a fusão romper.',
    intuicao:'Vender seguro contra o fracasso do negócio: ganha-se um prêmio pequeno quase sempre e perde-se muito quando o negócio rompe. O Banco financia esse prêmio e fica com a cauda.',
    quando:'Crédito a fundos e mesas que fazem arbitragem de fusões: definir LTV e covenant da garantia em ações da alvo, medir a perda no rompimento, ler a probabilidade implícita e comparar com a visão do analista.',
    limite:'O exemplo usa dois estados (fecha ou rompe), preço por valor esperado neutro ao risco e juros simples; ignora ofertas concorrentes, ações como moeda de pagamento (com hedge), prazos incertos e dividendos. O retorno real depende do mercado (beta não linear, segundo os autores). As probabilidades dos cenários de gap são ilustrativas.',
    custo:'Esforço baixo para o cálculo (poucas contas por negócio) e alto para a análise: ler o contrato de fusão, as condições de fechamento e a aprovação regulatória. O custo do Banco está em acompanhar o preço da garantia todo dia e em ter limites por contraparte e por negócio.'
  },
  refs:[
    {k:'paper', t:'Mitchell, M.; Pulvino, T. (2001). Characteristics of Risk and Return in Risk Arbitrage. Journal of Finance, 56(6), 2135–2175.', u:'https://doi.org/10.1111/0022-1082.00401'}
  ],
  books:[['rosenbaum','Fusões e aquisições: estrutura da oferta, preço em dinheiro e condições de fechamento'],['damodaran','Valuation de alvos de aquisição e o efeito do negócio sobre o preço da ação'],['bessis','Risco de crédito de contraparte, garantias e perda esperada (PD × LGD × EAD)']]
});
})();
