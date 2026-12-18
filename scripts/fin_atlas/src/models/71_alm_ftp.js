/* Preço de transferência de fundos (FTP) por prazo casado — Choudhry (2007), Bank Asset and Liability Management.
   Exemplo: um Banco de médio porte (ativo e captação de R$ 900 mi, números ilustrativos; o PL é omitido para a captação fechar o ativo).
   Crédito: PJ capital de giro 400 (2a, 15,2%), consignado 300 (3a, 16,5%), imobiliário 200 (5a, 14,6%).
   Captação: à vista e poupança 300 (prazo comportamental de 1a, custo 4,5%), CDB 3 meses 350 (10,2%), LF 2 anos 250 (11,6%).
   Curva FTP ilustrativa (DI + prêmio de liquidez): 3m 10,50%, 1a 11,20%, 2a 11,70%, 3a 12,00%, 5a 12,30%.
   NII = margem do crédito + margem da captação + resultado de tesouraria. Tudo sai de run(); contas conferidas em Python. */
(function(){
/* ---------- modelo de cálculo (R$ milhões) ---------- */
const CURVE = [{k:'3m',t:.25,r:.105},{k:'1a',t:1,r:.112},{k:'2a',t:2,r:.117},{k:'3a',t:3,r:.12},{k:'5a',t:5,r:.123}];
const ftp = t => CURVE.find(c => c.t === t).r;
const AS = [{nm:'PJ capital de giro',sh:'PJ giro',v:400,t:2,r:.152},{nm:'Consignado',sh:'Consignado',v:300,t:3,r:.165},{nm:'Imobiliário',sh:'Imobiliário',v:200,t:5,r:.146}];
const PS = [{nm:'À vista e poupança',sh:'À vista/poup.',v:300,t:1,r:.045},{nm:'CDB 3 meses',sh:'CDB 3m',v:350,t:.25,r:.102},{nm:'LF 2 anos',sh:'LF 2a',v:250,t:2,r:.116}];
const SHOCK = .01;
function run(){
  const a = AS.map(o => Object.assign({f:ftp(o.t)}, o, {m:o.v * (o.r - ftp(o.t))}));
  const p = PS.map(o => Object.assign({f:ftp(o.t)}, o, {m:o.v * (ftp(o.t) - o.r)}));
  const sum = (x, k) => x.reduce((s, o) => s + o[k], 0);
  const VA = sum(a, 'v'), VP = sum(p, 'v'), Ma = sum(a, 'm'), Mp = sum(p, 'm');
  const recv = a.reduce((s, o) => s + o.v * o.f, 0), pay = p.reduce((s, o) => s + o.v * o.f, 0), T = recv - pay;
  const inc = a.reduce((s, o) => s + o.v * o.r, 0), cst = p.reduce((s, o) => s + o.v * o.r, 0), nii = inc - cst;
  const ta = a.reduce((s, o) => s + o.v * o.t, 0) / VA, tp = p.reduce((s, o) => s + o.v * o.t, 0) / VP;
  const vs = p.filter(o => o.t <= 1).reduce((s, o) => s + o.v, 0), dT = -vs * SHOCK;
  return {a, p, VA, VP, Ma, Mp, recv, pay, T, inc, cst, nii, ta, tp, gap:ta - tp, vs, dT, T1:T + dT, tot:Ma + Mp + T, nim:nii / VA};
}
const R = run();

/* formatação pt-BR */
const mn = '−';
const nf = (v, d = 1) => { const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (v < 0 && +a !== 0 ? mn : '') + p[0] + (p[1] ? ',' + p[1] : ''); };
const pc = (v, d = 2) => nf(v * 100, d) + '%';
const tx = (v, d = 1) => nf(v, d).replace(',', '{,}').replace(/\./g, '\\,').replace('−', '-');
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const tw = s => Math.round(7.2 * s.length + 24);
const ALL = R.a.concat(R.p);

DL.model({
  id:'ftp', name:'FTP', full:'Preço de transferência de fundos por prazo casado: margem do crédito, da captação e da tesouraria', year:2007,
  authors:'Moorad Choudhry', venue:'Bank Asset and Liability Management (Wiley)',
  fam:'alm', tipo:'bal', apps:['banco'],
  summary:`Cada operação paga ou recebe o FTP do seu prazo. A margem de R$ ${nf(R.nii)} mi do Banco se divide em ${nf(R.Ma)} do crédito, ${nf(R.Mp)} da captação e ${nf(R.T)} da tesouraria, que carrega um descasamento de ${nf(R.gap,1)} anos.`,
  diaTitle:'Balanço → curva FTP → prazos casados → margem do crédito, da captação e da tesouraria',
  vb:'0 0 960 600',
  legend:['box','edge'],
  diagram: D => {
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'middle',s:n,n,hot:[n],size:10.5},o||{}));
    const L = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'start',size:10},o||{}));
    const Rr = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'end',size:10},o||{}));
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||HUE[n]}" fill-opacity="${op||.8}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const ln = (x1,y1,x2,y2,n,dash,col)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col||'#9aa7b5'}"${dash?` stroke-dasharray="${dash}"`:''} ${D.dat({s:n,n,hot:[]})}/>`;
    const dot = (x,y,r,n,col)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${col}" ${D.dat({s:n,n,hot:[n]})}/>`;
    let g = '';
    /* ---------- 1. balanço ---------- */
    g += D.plate({x:18,y:18,w:300,h:200,label:'BALANÇO · R$ MILHÕES',tw:tw('BALANÇO · R$ MILHÕES'),s:0,n:0,hot:[0]});
    g += L(34,52,'ATIVO (crédito)',0,{c:'tmb'}) + L(178,52,'PASSIVO (captação)',0,{c:'tmb'});
    g += ln(30,58,170,58,0) + ln(174,58,306,58,0);
    R.a.forEach((o,i)=>{ const y = 76 + i * 31; g += L(34,y,o.sh,0,{c:'t1',size:10.5}) + rc(34,y+6,o.v*.24,8,0,HUE[0],.8) + L(34+o.v*.24+5,y+14,nf(o.v,0),0,{size:10}); });
    R.p.forEach((o,i)=>{ const y = 76 + i * 31; g += L(178,y,o.sh,0,{c:'t1',size:10.5}) + rc(178,y+6,o.v*.24,8,0,HUE[2],.8) + L(178+o.v*.24+5,y+14,nf(o.v,0),0,{size:10}); });
    g += ln(30,166,306,166,0);
    g += L(34,184,'Ativo = '+nf(R.VA,0),0,{c:'tmb'}) + L(178,184,'Passivo = '+nf(R.VP,0),0,{c:'tmb'});
    g += L(34,206,'PL omitido: a captação fecha o ativo (simplificação)',0,{c:'t2',size:9.5});
    g += D.edge([[318,116],[330,116]],{s:1,n:1,flow:false});
    g += B(18,18,0);
    /* ---------- 2. curva FTP ---------- */
    g += D.plate({x:330,y:18,w:300,h:200,label:'CURVA FTP · % A.A.',tw:tw('CURVA FTP · % A.A.'),s:1,n:1,hot:[1]});
    const cx = i => 364 + i * 56, cy = r => 176 - (r - .10) * 100 * 36;
    g += ln(346,180,616,180,1);
    CURVE.forEach((c,i)=>{ if (i) g += ln(cx(i-1),cy(CURVE[i-1].r),cx(i),cy(c.r),1,null,HUE[1]).replace('<line','<line stroke-width="2.4"').replace(/stroke="#9aa7b5"/,'');
      });
    CURVE.forEach((c,i)=>{ g += dot(cx(i),cy(c.r),4,1,HUE[1]) + T(cx(i),cy(c.r)-10,nf(c.r*100,2),1,{size:9.5}) + T(cx(i),196,c.k,1,{c:'t2'}); });
    g += L(346,48,'FTP(t) = DI + prêmio de liquidez (ilustrativo)',1,{c:'t2',size:9.5});
    g += L(346,210,'prazo da operação',1,{c:'t2',size:9.5});
    g += D.edge([[630,116],[644,116]],{s:2,n:2,flow:false});
    g += B(330,18,1);
    /* ---------- 3. prazos casados ---------- */
    g += D.plate({x:644,y:18,w:300,h:200,label:'PRAZOS CASADOS · FTP',tw:tw('PRAZOS CASADOS · FTP'),s:2,n:2,hot:[2]});
    const c3 = [658,794,854,914];
    g += L(c3[0],50,'operação',2,{c:'tmb'}) + ['prazo','taxa','FTP'].map((h,i)=>T(c3[i+1],50,h,2,{c:'tmb',size:10})).join('');
    g += ln(654,56,934,56,2);
    const trow = (o,y,isA)=>L(c3[0],y,o.sh,2,{c:'t1'}) + T(c3[1],y,(o.t<1?'3m':nf(o.t,0)+'a'),2) + T(c3[2],y,nf(o.r*100,2),2,{c:'t2'}) + T(c3[3],y,nf(o.f*100,2),2,{c:'tmb'});
    R.a.forEach((o,i)=>{ g += trow(o,72+i*16); });
    g += ln(654,114,934,114,2,'3 3');
    R.p.forEach((o,i)=>{ g += trow(o,130+i*16); });
    g += ln(654,174,934,174,2);
    g += L(658,190,'taxa = do cliente (ativo) ou custo (passivo)',2,{c:'t2',size:9.5});
    g += L(658,205,'à vista: prazo comportamental de 1 ano',2,{c:'t2',size:9.5});
    g += D.edge([[794,218],[794,226],[168,226],[168,234]],{s:3,n:3});
    g += B(644,18,2);
    /* ---------- 4. margem do crédito ---------- */
    const marg = (x,rows,n,tot,lab,sub,col)=>{ let s = '';
      rows.forEach((o,i)=>{ const y = 274 + i * 36, isA = n === 3;
        s += L(x+16,y,o.sh,n,{c:'t1',size:10.5}) + rc(x+116,y-9,Math.max(o.m*3.4,2),11,n,col,.85) + L(x+116+Math.max(o.m*3.4,2)+5,y,nf(o.m,2),n,{c:'tmb'});
        s += L(x+16,y+14,isA ? `${nf(o.r*100,2)}% − ${nf(o.f*100,2)}% = ${nf((o.r-o.f)*100,2)} p.p. × ${nf(o.v,0)}` : `${nf(o.f*100,2)}% − ${nf(o.r*100,2)}% = ${nf((o.f-o.r)*100,2)} p.p. × ${nf(o.v,0)}`,n,{c:'t2',size:9.5}); });
      s += D.box({x:x+16,y:372,w:268,h:48,t:lab+' '+nf(tot,1),sub:sub,s:n,n,badge:false,c:'gold',fs:14,fs2:10});
      return s; };
    g += D.plate({x:18,y:234,w:300,h:196,label:'MARGEM COMERCIAL · CRÉDITO',tw:tw('MARGEM COMERCIAL · CRÉDITO'),s:3,n:3,hot:[3]});
    g += marg(18,R.a,3,R.Ma,'crédito',`${nf(R.Ma/R.VA*100,2)}% do ativo · ${nf(R.Ma/R.nii*100,0)}% da margem`,HUE[3]);
    g += D.edge([[318,332],[330,332]],{s:4,n:4,flow:false});
    g += B(18,234,3);
    /* ---------- 5. margem da captação ---------- */
    g += D.plate({x:330,y:234,w:300,h:196,label:'MARGEM COMERCIAL · CAPTAÇÃO',tw:tw('MARGEM COMERCIAL · CAPTAÇÃO'),s:4,n:4,hot:[4]});
    g += marg(330,R.p,4,R.Mp,'captação',`${nf(R.Mp/R.VP*100,2)}% da captação · ${nf(R.Mp/R.nii*100,0)}% da margem`,HUE[4]);
    g += D.edge([[630,332],[644,332]],{s:5,n:5,flow:false});
    g += B(330,234,4);
    /* ---------- 6. tesouraria ---------- */
    g += D.plate({x:644,y:234,w:300,h:196,label:'RESULTADO DE TESOURARIA',tw:tw('RESULTADO DE TESOURARIA'),s:5,n:5,hot:[5]});
    g += L(660,268,'recebe do crédito (Σ V × FTP)',5,{c:'t1'}) + Rr(928,268,nf(R.recv,1),5) + L(660,284,'paga à captação (Σ V × FTP)',5,{c:'t1'}) + Rr(928,284,nf(R.pay,1),5);
    g += ln(658,291,930,291,5);
    g += L(660,305,'resultado de tesouraria',5,{c:'tmb'}) + Rr(928,305,nf(R.T,1),5,{c:'tmb'});
    g += L(660,326,'prazo médio do ativo',5,{c:'t1'}) + rc(776,318,R.ta*40,9,5,HUE[5],.8) + L(776+R.ta*40+5,326,nf(R.ta,2)+' a',5);
    g += L(660,342,'prazo médio do passivo',5,{c:'t1'}) + rc(776,334,R.tp*40,9,5,HUE[1],.8) + L(776+R.tp*40+5,342,nf(R.tp,2)+' a',5);
    g += L(660,359,`+100 pb na captação até 1a (${nf(R.vs,0)}): ${nf(R.dT,1)} → resultado ${nf(R.T1,1)}`,5,{c:'t2',size:9.5});
    g += D.box({x:660,y:372,w:268,h:48,t:'tesouraria '+(R.T>=0?'+':mn)+nf(Math.abs(R.T),1),sub:'carrego do descasamento, não margem comercial',s:5,n:5,badge:false,c:'gold',fs:14,fs2:10});
    g += D.edge([[794,430],[794,438],[324,438],[324,446]],{s:6,n:6});
    g += B(644,234,5);
    /* ---------- 7. fecha no NII ---------- */
    g += D.plate({x:18,y:446,w:612,h:144,label:'MARGEM FINANCEIRA (NII) · R$ MI',tw:tw('MARGEM FINANCEIRA (NII) · R$ MI'),s:6,n:6,hot:[6]});
    let sx = 34; const W7 = 570;
    [['crédito',R.Ma,3],['captação',R.Mp,4],['tesouraria',R.T,5]].forEach(([nm,v,n])=>{ const w = v / R.tot * W7;
      g += rc(sx,474,w-2,24,n,HUE[n],.85) + T(sx+w/2-1,516,nm+' '+nf(v,1),n,{c:'t1',size:10.5}); sx += w; });
    g += L(34,544,`conferência: Σ taxa dos clientes ${nf(R.inc,1)} − custo da captação ${nf(R.cst,1)} = ${nf(R.nii,1)}`,6,{c:'t1'});
    g += L(34,560,`NIM = ${nf(R.nii,1)} / ${nf(R.VA,0)} = ${nf(R.nim*100,2)}% do ativo; cada área responde pela sua parte`,6,{c:'t1'});
    g += L(34,578,'o FTP isola o preço do prazo: a tesouraria responde pelo descasamento',6,{c:'t2',size:9.5});
    g += B(18,446,6);
    /* ---------- legenda ---------- */
    g += D.plate({x:644,y:446,w:300,h:144,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    g += L(660,478,'FTP  taxa interna de transferência',0,{c:'t2'}) + L(660,494,'V  volume (R$ mi) · t  prazo (anos)',0,{c:'t2'}) + L(660,510,'NII  margem financeira = receita − custo',0,{c:'t2'}) + L(660,526,'prazo casado = FTP no prazo da operação',0,{c:'t2'});
    g += rc(660,536,14,10,0,HUE[3],.85,[]) + L(680,545,'crédito',0,{c:'t2',size:10}) + rc(728,536,14,10,0,HUE[4],.85,[]) + L(748,545,'captação',0,{c:'t2',size:10}) + rc(802,536,14,10,0,HUE[5],.85,[]) + L(822,545,'tesouraria',0,{c:'t2',size:10});
    g += L(660,570,'Balanço e curva ilustrativos; Banco fictício.',0,{c:'t2',size:10}) + L(660,583,'Valores em R$ milhões.',0,{c:'t2',size:10});
    return g;
  },
  steps:[
    {t:'Balanço do Banco', d:'$\\sum V_a=\\sum V_p$', cap:`O Banco tem R$ ${nf(R.VA,0)} mi em três carteiras de crédito, financiados por três fontes de captação. As carteiras rendem ${pc(R.inc/R.VA,2)} em média e a captação custa ${pc(R.cst/R.VP,2)}: a margem financeira é de <b>R$ ${nf(R.nii,1)} mi</b>. Quem a gerou, o crédito, a captação ou a tesouraria? O FTP (preço de transferência de fundos) separa as três partes.`,
      sym:[['V_a,\\,V_p','volumes de ativo e de passivo (R$ mi)'],['r_a','taxa cobrada do cliente'],['c_p','custo da captação']], ex:`\\textstyle\\sum V_a=${tx(R.VA,0)};\\ \\sum V_a r_a=${tx(R.inc,1)};\\ \\sum V_p c_p=${tx(R.cst,1)}`},
    {t:'Curva FTP', d:'$r_{FTP}(t)$', cap:`A tesouraria publica uma curva de preços internos por prazo, aqui <b>DI mais prêmio de liquidez</b> (valores ilustrativos): ${CURVE.map(c=>c.k+' '+nf(c.r*100,2)+'%').join(', ')}. Ela é o preço de mercado do dinheiro: quem toma fundos paga a taxa do prazo; quem os fornece recebe a mesma taxa.`,
      sym:[['r_{FTP}(t)','taxa interna de transferência para o prazo t'],['\\pi_{liq}','prêmio de liquidez do Banco']], ex:`r_{FTP}(2a)=${tx(ftp(2)*100,2)}\\%;\\ r_{FTP}(5a)=${tx(ftp(5)*100,2)}\\%`},
    {t:'Prazos casados', d:'$FTP_i=r_{FTP}(t_i)$', cap:`Cada operação recebe o FTP do <b>seu</b> prazo (matched maturity): PJ de 2 anos paga ${pc(R.a[0].f)}, o consignado de 3 anos ${pc(R.a[1].f)}, o imobiliário de 5 anos ${pc(R.a[2].f)}. Na captação, o CDB de 3 meses é remunerado a ${pc(R.p[1].f)}, a LF de 2 anos a ${pc(R.p[2].f)} e o à vista, de prazo comportamental de 1 ano, a ${pc(R.p[0].f)}.`,
      sym:[['FTP_i','taxa de transferência da operação i'],['t_i','prazo (comportamental no à vista)']], ex:`FTP_{PJ}=r_{FTP}(2a)=${tx(R.a[0].f*100,2)}\\%;\\ FTP_{CDB}=r_{FTP}(3m)=${tx(R.p[1].f*100,2)}\\%`},
    {t:'Margem do crédito', d:'$M_a=V_a\\,(r_a-FTP_a)$', cap:`A margem comercial do crédito é a taxa do cliente menos o FTP do prazo, vezes o volume. O PJ rende ${nf((R.a[0].r-R.a[0].f)*100,2)} p.p. sobre 400 (${nf(R.a[0].m,1)}), o consignado ${nf((R.a[1].r-R.a[1].f)*100,2)} p.p. sobre 300 (${nf(R.a[1].m,1)}) e o imobiliário ${nf((R.a[2].r-R.a[2].f)*100,2)} p.p. sobre 200 (${nf(R.a[2].m,1)}): <b>R$ ${nf(R.Ma,1)} mi</b>, antes do custo de crédito.`,
      sym:[['M_a','margem comercial do crédito'],['r_a-FTP_a','spread cobrado acima do custo do dinheiro no prazo']], ex:`M_{PJ}=400\\times(${tx(R.a[0].r*100,2)}\\%-${tx(R.a[0].f*100,2)}\\%)=${tx(R.a[0].m,1)};\\ M_a=${tx(R.Ma,1)}`},
    {t:'Margem da captação', d:'$M_p=V_p\\,(FTP_p-c_p)$', cap:`Quem capta vende dinheiro à tesouraria pelo FTP e fica com a diferença para o custo pago. O à vista e a poupança, com custo de ${pc(R.p[0].r)}, geram ${nf((R.p[0].f-R.p[0].r)*100,2)} p.p. sobre 300 (<b>${nf(R.p[0].m,1)}</b>); o CDB, ${nf(R.p[1].m,2)}; a LF, ${nf(R.p[2].m,2)}. A margem da captação soma <b>R$ ${nf(R.Mp,1)} mi</b>, quase tudo do à vista.`,
      sym:[['M_p','margem comercial da captação'],['FTP_p-c_p','valor que o depósito gera para o Banco']], ex:`M_{vista}=300\\times(${tx(R.p[0].f*100,2)}\\%-${tx(R.p[0].r*100,2)}\\%)=${tx(R.p[0].m,1)};\\ M_p=${tx(R.Mp,1)}`},
    {t:'Tesouraria', d:'$T=\\sum_a-\\sum_p$ (FTP)', cap:`A tesouraria recebe ${nf(R.recv,1)} das áreas de crédito e paga ${nf(R.pay,1)} às de captação: <b>resultado de R$ ${nf(R.T,1)} mi</b>. É o carrego de financiar ativo de ${nf(R.ta,2)} anos com passivo de ${nf(R.tp,2)}, em curva inclinada. Não é margem comercial: se a captação reprecificar +100 pb (${nf(R.vs,0)} mi de captação até 1 ano, ativos prefixados), perde ${nf(-R.dT,1)} e o resultado cai a ${nf(R.T1,1)}.`,
      sym:[['T','resultado do descasamento de prazos'],['\\overline t_a,\\ \\overline t_p','prazos médios do ativo e do passivo, ponderados por volume']], ex:`T=${tx(R.recv,1)}-${tx(R.pay,1)}=${tx(R.T,1)};\\ \\overline t_a-\\overline t_p=${tx(R.ta,2)}-${tx(R.tp,2)}`, ms:5200},
    {t:'Fecha no NII', d:'$NII=M_a+M_p+T$', cap:`As três partes somam <b>${nf(R.Ma,1)} + ${nf(R.Mp,1)} + ${nf(R.T,1)} = ${nf(R.tot,1)}</b>, exatamente a margem financeira de ${nf(R.inc,1)} − ${nf(R.cst,1)}: o FTP só redistribui, não cria resultado. A NIM é ${nf(R.nim*100,2)}% do ativo. Cada gestor responde pelo que controla (spread, custo do depósito, risco de prazo) e a tesouraria carrega o descasamento.`,
      sym:[['NII','net interest income: margem financeira'],['NIM','margem sobre o ativo = NII / ativo']], ex:`NII=${tx(R.Ma,1)}+${tx(R.Mp,1)}+${tx(R.T,1)}=${tx(R.tot,1)}=${tx(R.inc,1)}-${tx(R.cst,1)}`, ms:5400}
  ],
  fm:[
    {n:0, tex:'\\sum_a V_a=\\sum_p V_p,\\qquad NII=\\sum_a V_a r_a-\\sum_p V_p c_p', lbl:'balanço e margem financeira do Banco'},
    {n:1, tex:'r_{FTP}(t)=r_{DI}(t)+\\pi_{liq}(t)', lbl:'curva de transferência: DI mais prêmio de liquidez'},
    {n:2, tex:'FTP_i=r_{FTP}(t_i)', lbl:'prazo casado: o FTP do prazo da operação'},
    {n:3, tex:'M_a=\\sum_a V_a\\,(r_a-FTP_a)', lbl:'margem comercial do crédito'},
    {n:4, tex:'M_p=\\sum_p V_p\\,(FTP_p-c_p)', lbl:'margem comercial da captação'},
    {n:5, tex:'T=\\sum_a V_a\\,FTP_a-\\sum_p V_p\\,FTP_p', lbl:'resultado de tesouraria (descasamento de prazos)'},
    {n:6, tex:'NII=M_a+M_p+T', lbl:'o FTP redistribui a margem, sem criá-la'}
  ],
  charts:[
    {name:'Curva FTP × taxas', prov:'calc', note:`Cálculo direto do exemplo (curva e taxas <b>ilustrativas</b>). Pontos azuis: taxa do crédito; verdes: custo da captação. A distância vertical até a curva é a margem comercial por real (à vista: ${pc(R.p[0].f,1)} contra ${pc(R.p[0].r,1)}).`,
      fn: api => DL.C.lines({series:[{name:'curva FTP', pts:CURVE.map(c=>[c.t,c.r*100]), col:DL.SER[1], w:2.4}],
        xmin:0, xmax:6, ymin:3, ymax:18, xt:[0,1,2,3,4,5,6], yt:[4,8,12,16], xf:v=>nf(v,0)+'a', yf:v=>nf(v,0)+'%', tf:v=>nf(v,2)+'%', xl:'prazo (anos)', yl:'% a.a.',
        points:R.a.map(o=>({x:o.t, y:o.r*100, col:DL.SER[0], label:o.sh+' '+nf(o.r*100,1), dx:o.t>=5?-8:8, dy:o.t>=5?-8:-6, align:o.t>=5?'right':'left'})).concat(R.p.map((o,i)=>({x:o.t, y:o.r*100, col:DL.SER[2], label:o.sh+' '+nf(o.r*100,1), dx:i===1?10:(i===2?10:8), dy:i===2?16:(i===1?18:-6)})))})(api)},
    {name:'Margem por operação', prov:'calc', note:`<b>Cálculo exato</b>: V × (taxa − FTP) no crédito, V × (FTP − custo) na captação e a tesouraria. As sete barras somam ${nf(R.tot,1)}, igual à margem financeira (${nf(R.inc,1)} − ${nf(R.cst,1)}).`,
      fn: api => DL.C.bars({cats:ALL.map(o=>o.sh).concat(['Tesouraria']), series:[{name:'Margem (R$ mi)', vals:ALL.map(o=>o.m).concat([R.T]), colf:i=>i<3?HUE[3]:i<6?HUE[4]:HUE[5]}], dec:2, catHead:'Operação', xl:'R$ milhões', nx:4})(api)}
  ],
  cards:{
    oque:'Método interno que cobra de cada operação de crédito e remunera cada captação por uma taxa de transferência do prazo casado. A margem se separa em crédito, captação e tesouraria.',
    intuicao:'A agência compra dinheiro da tesouraria pelo preço do prazo que emprestou e vende o crédito por mais; quem capta vende dinheiro à tesouraria, que fica com o risco de prazo.',
    quando:'Gestão de rentabilidade por produto, cliente e área; precificação de crédito e de captação; atribuição do risco de taxa à tesouraria; metas e remuneração de gestores.',
    limite:'Depende da curva FTP e do prazo comportamental dos depósitos à vista, que são hipóteses. Sem prêmio de liquidez bem calibrado, o FTP distorce o preço do prazo. No exemplo, o PL é omitido, a amortização é ignorada (prazo único por operação) e o custo de crédito não entra.',
    custo:'Moderado: exige curva diária por prazo, cadastro do prazo de cada operação e regras para depósitos sem vencimento. O cálculo em si é uma multiplicação por operação; o trabalho está em governar a curva.'
  },
  refs:[
    {k:'read', t:'Choudhry, M. (2007). Bank Asset and Liability Management: Strategy, Trading, Analysis. Wiley.'},
    {k:'read', t:'Bessis, J. (2015). Risk Management in Banking (4th ed.). Wiley.'}
  ],
  books:[['choudhry','Funds transfer pricing e a gestão de ativos e passivos do banco'],['bessis','Preço de transferência, margem e risco de taxa na gestão do balanço']]
});
})();
