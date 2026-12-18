/* Índice de cobertura de liquidez (LCR) — BCBS (2013), Basel III: The Liquidity Coverage Ratio and Liquidity Risk Monitoring Tools (bcbs238);
   no Brasil, BCB Circular 3.749 (2015). LCR = HQLA / saídas líquidas em 30 dias ≥ 100%.
   Estrutura do padrão: haircuts por nível (nível 1: 0%; 2A: 15%; 2B: 25% a 50% conforme o ativo), teto de 40% de nível 2 e 15% de nível 2B,
   fatores de saída por tipo de captação, fatores de entrada e teto de entradas de 75% das saídas.
   Os FATORES e o 2B de 50% (ações e corporativos BBB) seguem o padrão como o autor os conhece e são tratados como ILUSTRATIVOS: confira o bcbs238 e a Circular 3.749.
   Exemplo: Banco de médio porte (R$ mi): HQLA bruto 480, saldos de 2.650 (com linhas não usadas) e carteira a vencer em 30 dias de 350. Tudo sai de run(); contas conferidas em Python. */
(function(){
/* ---------- modelo de cálculo (R$ milhões) ---------- */
const HQ = [{nm:'Caixa e reservas no BC',sh:'Caixa e reservas',lv:'1',v:100,h:0},{nm:'Títulos públicos federais',sh:'Títulos públicos',lv:'1',v:260,h:0},
            {nm:'Títulos de nível 2A',sh:'Títulos nível 2A',lv:'2A',v:80,h:.15},{nm:'Ativos de nível 2B',sh:'Ativos nível 2B',lv:'2B',v:40,h:.5}];
const OUT = [{nm:'Varejo estável',v:800,r:.05},{nm:'Varejo menos estável',v:500,r:.10},{nm:'Empresas não operacionais',v:600,r:.40},
             {nm:'Depósitos operacionais',v:200,r:.25},{nm:'Instituições financeiras',v:150,r:1},{nm:'Linhas não usadas (empresas)',v:400,r:.10}];
const INF = [{nm:'Crédito em dia (vence em 30d)',v:350,c:.5},{nm:'Aplicações interfinanceiras',v:60,c:1}];
const CAPIN = .75, CAP2 = .40, CAP2B = .15, RCORP = .40;
function run(o) {
  o = Object.assign({rc:RCORP}, o || {});
  const hq = HQ.map(x => Object.assign({}, x, {net:x.v * (1 - x.h)})), gross = hq.reduce((s, x) => s + x.v, 0), hqla = hq.reduce((s, x) => s + x.net, 0);
  const l2 = hq.filter(x => x.lv !== '1').reduce((s, x) => s + x.net, 0), l2b = hq[3].net;
  const out = OUT.map((x, i) => Object.assign({}, x, {r:i === 2 ? o.rc : x.r, w:x.v * (i === 2 ? o.rc : x.r)})), S = out.reduce((s, x) => s + x.w, 0), bal = out.reduce((s, x) => s + x.v, 0);
  const inf = INF.map(x => Object.assign({}, x, {w:x.v * x.c})), Ei = inf.reduce((s, x) => s + x.w, 0), cap = CAPIN * S, E = Math.min(Ei, cap), SL = S - E;
  return {hq, gross, hqla, l2, l2b, sh2:l2 / hqla, sh2b:l2b / hqla, out, S, bal, inf, Ei, cap, E, SL, lcr:hqla / SL, exc:hqla - SL};
}
const R = run();
const rstar = (() => { for (let r = 0; r <= 1.5; r += .0001) if (run({rc:r}).lcr < 1) return r; return null; })();
const nf = (v, d = 1) => { const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (v < 0 && +a !== 0 ? '−' : '') + p[0] + (p[1] ? ',' + p[1] : ''); };
const pc = (v, d = 1) => nf(v * 100, d) + '%';
const tx = (v, d = 1) => nf(v, d).replace(',', '{,}').replace(/\./g, '\\,').replace('−', '-');
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const tw = s => Math.round(7.2 * s.length + 24);

DL.model({
  id:'lcr', name:'LCR', full:'Índice de cobertura de liquidez: ativos líquidos de qualidade (HQLA) contra as saídas líquidas em 30 dias', year:2013,
  authors:'Basel Committee on Banking Supervision (BCBS)', venue:'Basel III: The Liquidity Coverage Ratio and Liquidity Risk Monitoring Tools (bcbs238)',
  fam:'alm', tipo:'bal', apps:['banco','supervisao'],
  summary:`Os ativos líquidos do Banco valem R$ ${nf(R.hqla,1)} mi após os haircuts; as saídas líquidas de 30 dias somam ${nf(R.SL,1)}. O LCR é ${pc(R.lcr)} e só cai abaixo de 100% se as empresas sacarem ${pc(rstar)} dos depósitos, contra ${pc(RCORP,0)} do padrão.`,
  diaTitle:'HQLA com haircut ÷ (saídas − entradas limitadas) em 30 dias → LCR ≥ 100% → estresse',
  vb:'0 0 960 600',
  legend:['box','edge'],
  diagram: D => {
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'middle',s:n,n,hot:[n],size:10.5},o||{}));
    const L = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'start',size:10},o||{}));
    const Rr = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'end',size:10},o||{}));
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||HUE[n]}" fill-opacity="${op||.8}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const ln = (x1,y1,x2,y2,n,dash,col)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col||'#9aa7b5'}"${dash?` stroke-dasharray="${dash}"`:''} ${D.dat({s:n,n,hot:[]})}/>`;
    let g = '';
    /* ---------- 1. ativos líquidos ---------- */
    g += D.plate({x:18,y:18,w:300,h:200,label:'ATIVOS LÍQUIDOS · BRUTO',tw:tw('ATIVOS LÍQUIDOS · BRUTO'),s:0,n:0,hot:[0]});
    g += L(34,50,'ativo (valor de mercado)',0,{c:'tmb'}) + Rr(306,50,'nível',0,{c:'tmb'});
    g += ln(30,56,306,56,0);
    R.hq.forEach((x,i)=>{ const y = 76 + i * 27;
      g += L(34,y,x.sh,0,{c:'t1',size:10.5}) + Rr(306,y,x.lv,0,{c:'tmb'}) + rc(34,y+6,x.v*.5,8,0,HUE[x.lv==='1'?0:x.lv==='2A'?5:1],.85) + L(34+x.v*.5+5,y+14,nf(x.v,0),0,{size:10}); });
    g += ln(30,184,306,184,0);
    g += L(34,200,'HQLA bruto',0,{c:'tmb'}) + Rr(306,200,nf(R.gross,0),0,{c:'tmb'});
    g += D.edge([[318,116],[330,116]],{s:1,n:1,flow:false});
    g += B(18,18,0);
    /* ---------- 2. haircuts ---------- */
    g += D.plate({x:330,y:18,w:300,h:200,label:'HAIRCUTS E TETOS',tw:tw('HAIRCUTS E TETOS'),s:1,n:1,hot:[1]});
    g += L(346,50,'ativo',1,{c:'tmb'}) + ['valor','haircut','HQLA'].map((h,i)=>Rr([470,538,612][i],50,h,1,{c:'tmb'})).join('');
    g += ln(342,56,618,56,1);
    R.hq.forEach((x,i)=>{ const y = 72 + i * 16;
      g += L(346,y,x.sh,1,{c:'t1'}) + Rr(470,y,nf(x.v,0),1) + Rr(538,y,nf(x.h*100,0)+'%',1,{c:'t2'}) + Rr(612,y,nf(x.net,1),1); });
    g += ln(342,128,618,128,1);
    g += L(346,144,'HQLA',1,{c:'tmb'}) + Rr(470,144,nf(R.gross,0),1,{c:'tmb'}) + Rr(612,144,nf(R.hqla,1),1,{c:'tmb'});
    g += L(346,166,`nível 2 / HQLA = ${pc(R.sh2)} (teto ${pc(CAP2,0)})`,1,{c:'t1'}) + L(346,182,`nível 2B / HQLA = ${pc(R.sh2b)} (teto ${pc(CAP2B,0)})`,1,{c:'t1'});
    g += L(346,204,'haircut do 2B ilustrativo (ações e corporativos BBB)',1,{c:'t2',size:9.5});
    g += D.edge([[630,116],[644,116]],{s:2,n:2,flow:false});
    g += B(330,18,1);
    /* ---------- 3. saídas ---------- */
    g += D.plate({x:644,y:18,w:300,h:200,label:'SAÍDAS EM 30 DIAS',tw:tw('SAÍDAS EM 30 DIAS'),s:2,n:2,hot:[2]});
    g += L(658,50,'captação',2,{c:'tmb'}) + ['saldo','saída','R$'].map((h,i)=>Rr([832,884,934][i],50,h,2,{c:'tmb'})).join('');
    g += ln(654,56,934,56,2);
    R.out.forEach((x,i)=>{ const y = 72 + i * 16, hl = i === 2;
      if (hl) g += rc(652,y-12,284,15,2,HUE[2],.13);
      g += L(658,y,x.nm,2,{c:'t1'}) + Rr(832,y,nf(x.v,0),2) + Rr(884,y,nf(x.r*100,0)+'%',2,{c:'t2'}) + Rr(934,y,nf(x.w,1),2,{c:hl?'tmb':'tm'}); });
    g += ln(654,168,934,168,2);
    g += L(658,184,'saídas brutas',2,{c:'tmb'}) + Rr(832,184,nf(R.bal,0),2,{c:'tmb'}) + Rr(934,184,nf(R.S,1),2,{c:'tmb'});
    g += L(658,206,'fatores: padrão do BCBS, tratados como ilustrativos',2,{c:'t2',size:9.5});
    g += D.edge([[794,218],[794,226],[168,226],[168,234]],{s:3,n:3});
    g += B(644,18,2);
    /* ---------- 4. entradas ---------- */
    g += D.plate({x:18,y:234,w:300,h:196,label:'ENTRADAS · TETO DE 75%',tw:tw('ENTRADAS · TETO DE 75%'),s:3,n:3,hot:[3]});
    R.inf.forEach((x,i)=>{ const y = 270 + i * 16;
      g += L(34,y,x.nm,3,{c:'t1'}) + Rr(222,y,`${nf(x.v,0)} × ${nf(x.c*100,0)}%`,3,{c:'t2'}) + Rr(302,y,nf(x.w,1),3); });
    g += ln(30,296,306,296,3);
    g += L(34,311,'entradas contratuais',3,{c:'tmb'}) + Rr(302,311,nf(R.Ei,1),3,{c:'tmb'});
    g += L(34,327,`teto = 75% × ${nf(R.S,1)}`,3,{c:'t1'}) + Rr(302,327,nf(R.cap,1),3);
    g += rc(34,336,R.Ei*.6,10,3,HUE[3],.85) + ln(34+R.cap*.6,331,34+R.cap*.6,351,3,'3 3','#222');
    g += D.box({x:34,y:372,w:268,h:48,t:'entradas '+nf(R.E,1),sub:`min(${nf(R.Ei,1)}; ${nf(R.cap,1)}): teto não limita`,s:3,n:3,badge:false,c:'gold',fs:14,fs2:10});
    g += D.edge([[318,332],[330,332]],{s:4,n:4,flow:false});
    g += B(18,234,3);
    /* ---------- 5. saídas líquidas ---------- */
    g += D.plate({x:330,y:234,w:300,h:196,label:'SAÍDAS LÍQUIDAS',tw:tw('SAÍDAS LÍQUIDAS'),s:4,n:4,hot:[4]});
    g += L(346,270,'saídas brutas',4,{c:'t1'}) + Rr(614,270,nf(R.S,1),4) + L(346,286,'− entradas computáveis',4,{c:'t1'}) + Rr(614,286,nf(R.E,1),4);
    g += ln(342,293,618,293,4);
    g += L(346,308,'saídas líquidas',4,{c:'tmb'}) + Rr(614,308,nf(R.SL,1),4,{c:'tmb'});
    const k5 = .45;
    g += rc(346,322,R.SL*k5,14,4,HUE[4],.85) + rc(346+R.SL*k5,322,R.E*k5,14,4,HUE[3],.35) + T(346+R.SL*k5/2,333,nf(R.SL,0),4,{size:9.5,c:'tmb'}) + T(346+R.SL*k5+R.E*k5/2,333,nf(R.E,0),4,{size:9.5,c:'tmb'});
    g += L(346,354,'barra = saídas brutas: líquidas + cobertas por entradas',4,{c:'t2',size:9.5});
    g += D.box({x:346,y:372,w:268,h:48,t:'saídas líquidas '+nf(R.SL,1),sub:'denominador do LCR',s:4,n:4,badge:false,c:'gold',fs:14,fs2:10});
    g += D.edge([[630,332],[644,332]],{s:5,n:5,flow:false});
    g += B(330,234,4);
    /* ---------- 6. LCR ---------- */
    g += D.plate({x:644,y:234,w:300,h:196,label:'LCR · MÍNIMO DE 100%',tw:tw('LCR · MÍNIMO DE 100%'),s:5,n:5,hot:[5]});
    g += L(660,268,'HQLA',5,{c:'t1'}) + rc(720,259,R.hqla*.36,11,5,HUE[5],.85) + L(720+R.hqla*.36+5,268,nf(R.hqla,1),5);
    g += L(660,290,'saídas líq.',5,{c:'t1'}) + rc(720,281,R.SL*.36,11,5,HUE[4],.85) + L(720+R.SL*.36+5,290,nf(R.SL,1),5);
    g += ln(720+R.SL*.36,252,720+R.SL*.36,300,5,'3 3','#222');
    g += L(660,320,'LCR = HQLA / saídas líquidas',5,{c:'t1'}) + Rr(928,320,pc(R.lcr),5,{c:'tmb'});
    g += L(660,338,'excedente sobre o mínimo',5,{c:'t1'}) + Rr(928,338,nf(R.exc,1),5,{c:'tmb'});
    g += L(660,356,'mínimo: HQLA ≥ saídas líquidas (LCR ≥ 100%)',5,{c:'t2',size:9.5});
    g += D.box({x:660,y:372,w:268,h:48,t:'LCR '+pc(R.lcr),sub:`cumpre o mínimo, colchão de ${nf(R.exc,1)}`,s:5,n:5,badge:false,c:'gold',fs:14,fs2:10});
    g += D.edge([[794,430],[794,438],[324,438],[324,446]],{s:6,n:6});
    g += B(644,234,5);
    /* ---------- 7. estresse ---------- */
    g += D.plate({x:18,y:446,w:612,h:144,label:'ESTRESSE · SAÍDA DAS EMPRESAS',tw:tw('ESTRESSE · SAÍDA DAS EMPRESAS'),s:6,n:6,hot:[6]});
    const sx = r => 64 + (r - .2) * 340 / .8 * 1, sy = l => 556 - (l - .6) * 50;
    g += ln(58,556,404,556,6) + ln(58,sy(1),404,sy(1),6,'3 3','#6f7f90') + ln(58,484,58,556,6);
    g += Rr(52,sy(1)+3,'100%',6,{c:'t2',size:9}) + Rr(52,sy(2)+3,'200%',6,{c:'t2',size:9});
    [.2,.4,.6,.8,1].forEach(r=>{ g += T(sx(r),570,pc(r,0),6,{c:'t2',size:9}); });
    const pts = []; for (let r = .2; r <= 1.0001; r += .04) pts.push(`${sx(r).toFixed(1)},${sy(run({rc:r}).lcr).toFixed(1)}`);
    g += `<polyline points="${pts.join(' ')}" fill="none" stroke="${HUE[6]}" stroke-width="2.2" ${D.dat({s:6,n:6,hot:[6]})}/>`;
    g += `<circle cx="${sx(RCORP)}" cy="${sy(R.lcr)}" r="4" fill="${HUE[5]}" ${D.dat({s:6,n:6,hot:[6]})}/>` + L(sx(RCORP)+7,sy(R.lcr)-6,'padrão 40%: '+pc(R.lcr),6,{c:'tmb',size:9.5});
    g += `<circle cx="${sx(rstar)}" cy="${sy(1)}" r="4" fill="${HUE[4]}" ${D.dat({s:6,n:6,hot:[6]})}/>` + L(sx(rstar)+7,sy(1)-6,'LCR = 100% em '+pc(rstar),6,{c:'tmb',size:9.5});
    g += L(420,498,'run-off das empresas não operacionais',6,{c:'t1',size:9.5});
    g += L(420,516,`padrão ${pc(RCORP,0)}: saída de ${nf(OUT[2].v*RCORP,0)} de ${nf(OUT[2].v,0)}`,6,{c:'t1',size:9.5});
    g += L(420,532,`ruptura em ${pc(rstar)}: saída de ${nf(OUT[2].v*rstar,0)}`,6,{c:'t1',size:9.5});
    g += L(420,548,`folga de ${nf((rstar-RCORP)*100,1)} p.p. sobre o padrão`,6,{c:'t1',size:9.5});
    g += B(18,446,6);
    /* ---------- legenda ---------- */
    g += D.plate({x:644,y:446,w:300,h:144,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    g += L(660,478,'HQLA  high-quality liquid assets',0,{c:'t2'}) + L(660,494,'haircut  desconto sobre o valor de mercado',0,{c:'t2'}) + L(660,510,'run-off  fração do saldo que sai em 30 dias',0,{c:'t2'}) + L(660,526,'LCR  liquidity coverage ratio, mínimo 100%',0,{c:'t2'});
    g += L(660,545,'Fatores do BCBS, tratados como ilustrativos.',0,{c:'t2',size:10}) + L(660,570,'Balanço ilustrativo; Banco fictício.',0,{c:'t2',size:10}) + L(660,583,'Valores em R$ milhões.',0,{c:'t2',size:10});
    return g;
  },
  steps:[
    {t:'Ativos líquidos', d:'$HQLA_{bruto}=\\sum V_i$', cap:`O LCR pede ativos que viram caixa em estresse, sem perda relevante. O Banco tem R$ ${nf(R.gross,0)} mi a valor de mercado: caixa e reservas no BC (${nf(HQ[0].v,0)}) e títulos públicos federais (${nf(HQ[1].v,0)}), de <b>nível 1</b>; ${nf(HQ[2].v,0)} em títulos de nível 2A; ${nf(HQ[3].v,0)} em ativos de nível 2B, os menos líquidos.`,
      sym:[['V_i','valor de mercado do ativo i'],['HQLA','high-quality liquid assets: ativos líquidos de alta qualidade']], ex:`\\sum V_i=${tx(HQ[0].v,0)}+${tx(HQ[1].v,0)}+${tx(HQ[2].v,0)}+${tx(HQ[3].v,0)}=${tx(R.gross,0)}`},
    {t:'Haircuts e tetos', d:'$HQLA=\\sum V_i(1-h_i)$', cap:`Cada nível sofre um desconto (haircut): 0% no nível 1, 15% no 2A e, ilustrativamente, 50% no 2B. O HQLA fica em <b>R$ ${nf(R.hqla,1)} mi</b>. O padrão ainda limita o nível 2 a 40% do HQLA e o 2B a 15%: aqui o nível 2 é ${pc(R.sh2)} e o 2B, ${pc(R.sh2b)}, sem corte.`,
      sym:[['h_i','haircut do ativo i (nível 1: 0%; 2A: 15%; 2B ilustrativo)']], ex:`HQLA=${tx(HQ[0].v+HQ[1].v,0)}+${tx(HQ[2].v,0)}(1-0{,}15)+${tx(HQ[3].v,0)}(1-0{,}50)=${tx(R.hqla,1)}`},
    {t:'Saídas em 30 dias', d:'$S=\\sum B_j\\,r_j$', cap:`Cada captação recebe um fator de saída (run-off) para 30 dias de estresse: varejo estável 5%, menos estável 10%, empresas não operacionais 40%, operacionais 25%, instituições financeiras 100%, linhas não usadas a empresas 10%. As <b>saídas brutas</b> somam R$ ${nf(R.S,1)} mi sobre ${nf(R.bal,0)} de saldos.`,
      sym:[['B_j','saldo da captação ou compromisso j'],['r_j','fator de saída (run-off), ilustrativo conforme o BCBS']], ex:`S_{emp}=${tx(OUT[2].v,0)}\\times${tx(OUT[2].r*100,0)}\\%=${tx(R.out[2].w,0)};\\ S=${tx(R.S,1)}`},
    {t:'Entradas', d:'$E=\\min(\\sum B_kc_k,\\,75\\%S)$', cap:`Só entram créditos em dia que vencem em 30 dias: R$ ${nf(INF[0].v,0)} mi com fator de 50% e ${nf(INF[1].v,0)} de aplicações interfinanceiras com 100%, ou <b>${nf(R.Ei,1)}</b>. O padrão limita as entradas a 75% das saídas (${nf(R.cap,1)}), para o banco nunca depender só de recebimentos: o teto não é atingido.`,
      sym:[['c_k','fator de entrada do recebível k'],['75\\%','teto das entradas sobre as saídas brutas']], ex:`E=\\min\\big(${tx(R.Ei,1)};\\,0{,}75\\times${tx(R.S,1)}=${tx(R.cap,1)}\\big)=${tx(R.E,1)}`},
    {t:'Saídas líquidas', d:'$SL=S-E$', cap:`As saídas líquidas em 30 dias são as saídas brutas menos as entradas computáveis: ${nf(R.S,1)} − ${nf(R.E,1)} = <b>R$ ${nf(R.SL,1)} mi</b>. É o dinheiro que o Banco precisa ter em ativos líquidos para sobreviver a um mês de estresse sem contar com o mercado.`,
      sym:[['SL','saídas líquidas de caixa em 30 dias']], ex:`SL=${tx(R.S,1)}-${tx(R.E,1)}=${tx(R.SL,1)}`},
    {t:'LCR', d:'$LCR=HQLA/SL$', cap:`LCR = HQLA ÷ saídas líquidas = ${nf(R.hqla,1)} ÷ ${nf(R.SL,1)} = <b>${pc(R.lcr)}</b>, acima do mínimo de 100%. O excedente é de R$ ${nf(R.exc,1)} mi: o colchão que sobra depois de cobrir 30 dias do estresse padrão. No Brasil, a Circular 3.749 (BCB) trata do índice.`,
      sym:[['LCR','liquidity coverage ratio (mínimo 100%)']], ex:`LCR=\\dfrac{${tx(R.hqla,1)}}{${tx(R.SL,1)}}=${tx(R.lcr*100,1)}\\%`, ms:5200},
    {t:'Estresse', d:'$LCR(r)$ com saída $r$', cap:`E se as empresas sacarem mais que os 40% do padrão? Com saída <b>r</b> sobre os ${nf(OUT[2].v,0)} de depósitos não operacionais, LCR(r) = ${nf(R.hqla,1)} ÷ (${nf(R.S-R.out[2].w,1)} + ${nf(OUT[2].v,0)}·r − ${nf(R.E,1)}). O LCR chega a 100% em <b>r = ${pc(rstar)}</b>: o colchão aguenta ${nf((rstar-RCORP)*100,1)} p.p. além do padrão.`,
      sym:[['r','fração dos depósitos de empresas não operacionais que sai em 30 dias']], ex:`LCR(r)=100\\%\\Rightarrow r=\\dfrac{${tx(R.hqla,1)}-${tx(R.S-R.out[2].w-R.E,1)}}{${tx(OUT[2].v,0)}}=${tx(rstar*100,1)}\\%`, ms:5400}
  ],
  fm:[
    {n:0, tex:'HQLA_{bruto}=\\sum_i V_i', lbl:'valor de mercado dos ativos líquidos, antes do haircut'},
    {n:1, tex:'HQLA=\\sum_i V_i\\,(1-h_i)', lbl:'ativos líquidos de alta qualidade após o haircut'},
    {n:2, tex:'S=\\sum_j B_j\\,r_j', lbl:'saídas brutas em 30 dias (fator de saída por tipo de captação)'},
    {n:3, tex:'E=\\min\\Big(\\sum_k B_k\\,c_k,\\;0{,}75\\,S\\Big)', lbl:'entradas computáveis, com teto de 75% das saídas'},
    {n:4, tex:'SL=S-E', lbl:'saídas líquidas em 30 dias'},
    {n:5, tex:'LCR=\\dfrac{HQLA}{SL}\\ge 100\\%', lbl:'índice de cobertura de liquidez'},
    {n:6, tex:'LCR(r)=\\dfrac{HQLA}{S_0+B_{emp}\\,r-E}', lbl:'estresse: saída r das empresas não operacionais'}
  ],
  charts:[
    {name:'Saídas por categoria', prov:'calc', note:`<b>Cálculo exato</b>: saldo e saída ponderada em 30 dias (saldo × fator) de cada captação. Fatores do padrão do BCBS, tratados como <b>ilustrativos</b>. Instituições financeiras (100%) saem inteiras: ${nf(R.out[4].w,0)} de ${nf(R.out[4].v,0)}.`,
      fn: api => DL.C.bars({cats:R.out.map(x=>x.nm), series:[{name:'Saldo (R$ mi)', vals:R.out.map(x=>x.v), col:'#b9c3ce'},{name:'Saída em 30 dias (R$ mi)', vals:R.out.map(x=>x.w), col:DL.SER[4]}], dec:0, catHead:'Captação', xl:'R$ milhões', nx:4, labelAll:true, thick:11})(api)},
    {name:'LCR × saída das empresas', prov:'calc', note:`<b>Cálculo exato</b> com HQLA de ${nf(R.hqla,1)} e demais fatores fixos. No padrão (40%) o LCR é ${pc(R.lcr)}; cruza 100% com saída de ${pc(rstar)}, R$ ${nf(OUT[2].v*rstar,0)} mi dos ${nf(OUT[2].v,0)}.`,
      fn: api => { const pts = []; for (let r = 20; r <= 100; r += 4) pts.push([r, run({rc:r/100}).lcr * 100]);
        return DL.C.lines({series:[{name:'LCR', pts, col:DL.SER[0], w:2.4},{name:'mínimo 100%', pts:[[20,100],[100,100]], col:'#8a96a3', dash:[5,4], w:1.3}],
          xmin:20, xmax:100, ymin:50, ymax:230, xt:[20,40,60,80,100], yt:[50,100,150,200], xf:v=>nf(v,0)+'%', yf:v=>nf(v,0)+'%', tf:v=>nf(v,1)+'%', xl:'saída dos depósitos de empresas não operacionais (r)', yl:'LCR',
          points:[{x:RCORP*100, y:R.lcr*100, col:DL.SER[0], label:'padrão '+pc(R.lcr), dx:8, dy:-8},{x:rstar*100, y:100, col:DL.SER[4], label:pc(rstar), dx:8, dy:-10}]})(api); }}
  ],
  cards:{
    oque:'Exige que o banco mantenha ativos líquidos de alta qualidade (HQLA) iguais ou maiores que as saídas líquidas de caixa de 30 dias em um cenário de estresse padronizado. O índice mínimo é de 100%.',
    intuicao:'É o fôlego de um mês de corrida: se os depositantes saírem nos ritmos do cenário, o banco consegue pagar só com o que vende na hora, sem socorro do mercado ou do banco central.',
    quando:'Gestão diária de liquidez da tesouraria, planejamento de funding, limites internos e divulgação regulatória; decide quanto manter em títulos públicos e em quais depósitos o banco prefere captar (varejo estável custa menos HQLA).',
    limite:'Os fatores são administrativos e iguais para todos; o horizonte é de apenas 30 dias e a corrida real pode ser mais rápida e ter outra composição. No exemplo, os fatores seguem o padrão como ilustração e não há moedas distintas, derivativos nem garantias. O LCR não mede o funding de longo prazo (NSFR).',
    custo:'Manter HQLA custa carrego: títulos públicos rendem menos que o crédito. O cálculo é uma soma ponderada por categoria; o trabalho está em classificar cada saldo (varejo estável, operacional, financeiro) e reunir os dados diariamente.'
  },
  refs:[
    {k:'read', t:'Basel Committee on Banking Supervision (2013). Basel III: The Liquidity Coverage Ratio and Liquidity Risk Monitoring Tools. bcbs238. Bank for International Settlements.'},
    {k:'read', t:'Banco Central do Brasil (2015). Circular nº 3.749 (LCR).'}
  ],
  books:[['choudhry','Gestão de liquidez, ativos líquidos e planejamento de contingência'],['bessis','Risco de liquidez e de funding do banco']]
});
})();
