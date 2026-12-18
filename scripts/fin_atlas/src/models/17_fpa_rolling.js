/* Rolling forecast orientado a drivers — Alexander (2018), Financial Planning & Analysis and Performance Management, Wiley.
   Exemplo bancário: carteira de crédito do Banco, saldo médio (R$ mi), spread líquido de funding, PD e LGD; margem do mês após risco = saldo × (spread − PD × LGD) / 12.
   Orçado (jan–dez): saldo 2.000 + 20 por mês, spread 7,2 %, PD 3,0 %, LGD 50 %. Realizado jan–mar: saldo 2.000 / 2.010 / 2.025, spread 7,1 / 6,9 / 6,8 %, PD 3,2 / 3,6 / 4,0 %.
   Janela rolante: 12 meses à frente, drivers revertem linearmente em 12 meses para as metas (spread 7,0 %, PD 3,5 %) e saldo cresce 15 por mês.
   Conferido em Python: soma 12 meses 120,27 (orçado) → 112,48 → 109,22 → 107,12; ano projetado em março 104,39 contra 120,27 orçado. */
(function(){
const LGD = .50, G_B = 15, S_T = .070, PD_T = .035;
const MON = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez','Jan','Fev','Mar'];
const bud = m => ({B:2000+20*(m-1), s:.072, pd:.03});
const REAL = {1:{B:2000,s:.071,pd:.032}, 2:{B:2010,s:.069,pd:.036}, 3:{B:2025,s:.068,pd:.040}};
const mar = d => d.B*(d.s-d.pd*LGD)/12;
const fc = k => { const l = REAL[k], o = {}; for (let h=1;h<=12;h++) o[k+h] = {B:l.B+G_B*h, s:l.s+(S_T-l.s)*h/12, pd:l.pd+(PD_T-l.pd)*h/12}; return o; };
const F3 = fc(3);
const mBud = []; const mReal = []; const mFc = [];
for (let m=1;m<=15;m++){ mBud[m] = mar(bud(m)); mReal[m] = REAL[m]?mar(REAL[m]):null; mFc[m] = F3[m]?mar(F3[m]):null; }
const win = k => { let t = 0; if (k===0){ for (let m=1;m<=12;m++) t += mBud[m]; } else { const d = fc(k); for (let m=k+1;m<=k+12;m++) t += mar(d[m]); } return t; };
const budWin = k => { let t = 0; for (let m=k+1;m<=k+12;m++) t += mBud[m]; return t; };
const V = [0,1,2,3].map(win);
const ytd = mReal[1]+mReal[2]+mReal[3], budQ1 = mBud[1]+mBud[2]+mBud[3];
let prev = 0, budRest = 0; for (let m=4;m<=12;m++){ prev += mFc[m]; budRest += mBud[m]; }
const proj = ytd+prev, budY = V[0], gap = proj-budY;
const f = (v,d=1)=>v.toFixed(d).replace('.',','), sg = (v,d=1)=>(v<0?'−':'+')+f(Math.abs(v),d);
const mil = v=>String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g,'.');
const tx = (v,d=1)=>f(v,d).replace(',','{,}'), txs = (v,d=1)=>sg(v,d).replace(',','{,}');
const tm = v=>String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g,'\\,');
const pc = v=>f(v*100,1);

DL.model({
  id:'rolling', name:'Rolling forecast por drivers', full:'Previsão contínua de 12 meses orientada a drivers da margem após risco', year:2018,
  authors:'Jack Alexander', venue:'Financial Planning & Analysis and Performance Management, Wiley',
  fam:'fpa', tipo:'plan', apps:['banco'],
  summary:`Em vez de um orçamento fixo, o rolling forecast mantém sempre 12 meses à frente: a cada fechamento entra o realizado e a janela anda. A margem do banco é prevista pelos drivers saldo, spread, PD e LGD.`,
  diaTitle:'carteira de crédito do Banco · drivers mensais · janela rolante de 12 meses',
  vb:'0 0 960 560',
  legend:['box','edge'],
  diagram: D => {
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const T = (s,n) => (x,y,t,o={}) => D.txt(x,y,t,Object.assign({c:'tm',a:'end',s,n,size:10.5}, o));
    const L = (s,n) => (x,y,t,o={}) => D.txt(x,y,t,Object.assign({c:'t1',a:'start',s,n,size:10.5}, o));
    const rule = (x1,x2,y,s,n)=>`<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="#9aa7b5" ${D.dat({s,n,hot:[]})}/>`;
    const hl = (x,y,w,h,n)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="var(--bc)" fill-opacity=".14" ${D.dat({s:n,n,hot:[n]})}/>`;
    let g = '';
    /* ---------- A: drivers do mês ---------- */
    { const t = T(0,0), l = L(0,0), cx = [160,212,258,304];
      g += D.plate({x:18,y:30,w:300,h:250,label:'DRIVERS DO MÊS',tw:130,s:0,n:0});
      g += l(34,56,'Driver',{c:'tm'}); ['Orç. mar','Jan','Fev','Mar'].forEach((a,i)=>g += t(cx[i],56,a));
      const o3 = bud(3), r = [REAL[1],REAL[2],REAL[3]];
      const rows = [['Saldo (R$ mi)', mil(o3.B), r.map(d=>mil(d.B))],['Spread % a.a.', f(o3.s*100), r.map(d=>f(d.s*100))],['PD % a.a.', f(o3.pd*100), r.map(d=>f(d.pd*100))],['LGD %', f(LGD*100,0), r.map(d=>f(LGD*100,0))]];
      rows.forEach((rw,i)=>{ const y = 78+i*21; g += l(34,y,rw[0]) + t(cx[0],y,rw[1]); rw[2].forEach((v,k)=>g += t(cx[k+1],y,v,{c:'tmb'})); });
      g += hl(28,150,284,18,0);
      g += rule(34,308,146,0,0);
      g += l(34,162,'Margem do mês',{c:'t1'}) + t(cx[0],162,f(mBud[3],2),{c:'tmb',hot:[0]}) + [1,2,3].map(k=>t(cx[k],162,f(mReal[k],2),{c:'tmb',hot:[0]})).join('');
      g += l(34,198,'Margem = saldo × (spread − PD × LGD) ÷ 12',{c:'t1',size:10.5});
      g += l(34,216,`Perda esperada em mar: ${pc(REAL[3].pd*LGD)} % a.a. (orç. ${pc(bud(3).pd*LGD)} %)`,{c:'t2',size:10});
      g += l(34,236,`Março: realizado ${f(mReal[3],2)} contra ${f(mBud[3],2)} orçado (${sg((mReal[3]/mBud[3]-1)*100)} %)`,{c:'t2',size:10});
      g += l(34,254,'o spread cai e a PD sobe: a margem sai do orçamento',{c:'t2',size:10});
      g += B(18,30,0); }
    /* ---------- B: janela de 12 meses ---------- */
    g += D.edge([[318,155],[338,155]],{s:1,n:1,flow:false});
    { const t = T(1,1), l = L(1,1), x0 = 356, w = 276, y0 = 120, h = 90, mx = 11, step = (w+3)/15, bw = step-3;
      g += D.plate({x:338,y:30,w:310,h:250,label:'JANELA ROLANTE · FECHAMENTO DE MARÇO',tw:300,s:1,n:1});
      g += l(354,56,'margem do mês após risco, R$ mi',{c:'tm'});
      const vals = []; for (let m=1;m<=15;m++) vals.push(m<=3?mReal[m]:mFc[m]);
      g += D.bars({x:x0,y:y0,w,h,vals,max:mx,gap:3,labels:MON.map(s=>s[0]),cols:(i)=>i<3?'#9aa7b5':'var(--bc)',s:1,n:1,hot:[1]});
      const pts = []; for (let m=1;m<=15;m++) pts.push(`${(x0+step*(m-1)+bw/2).toFixed(1)} ${(y0+h-h*mBud[m]/mx).toFixed(1)}`);
      g += `<path d="M${pts.join(' L')}" fill="none" stroke="#5f6b78" stroke-width="1.4" stroke-dasharray="4 3" ${D.dat({s:1,n:1,hot:[1]})}/>`;
      g += D.brace({x1:x0,x2:x0+3*step-3,y:104,up:true,label:'real.',s:1,n:1,hot:[]});
      g += D.brace({x1:x0+3*step,x2:x0+w,y:104,up:true,label:'12 meses previstos (abr → mar)',s:1,n:1,hot:[]});
      g += `<rect x="356" y="244" width="11" height="9" rx="2" fill="#9aa7b5" ${D.dat({s:1,n:1,hot:[]})}/>` + D.txt(371,252,'realizado',{c:'t2',a:'start',s:1,n:1,size:10});
      g += `<rect x="438" y="244" width="11" height="9" rx="2" fill="var(--bc)" fill-opacity=".85" ${D.dat({s:1,n:1,hot:[]})}/>` + D.txt(453,252,'previsto',{c:'t2',a:'start',s:1,n:1,size:10});
      g += `<line x1="516" y1="248.5" x2="532" y2="248.5" stroke="#5f6b78" stroke-width="1.4" stroke-dasharray="4 3" ${D.dat({s:1,n:1,hot:[]})}/>` + D.txt(537,252,'orçado',{c:'t2',a:'start',s:1,n:1,size:10});
      g += l(354,270,`Soma da janela: ${f(V[3],1)} contra ${f(budWin(3),1)} orçados nos mesmos meses`,{c:'t2',size:10});
      g += B(338,30,1); }
    /* ---------- C: o roll ---------- */
    g += D.edge([[648,155],[668,155]],{s:2,n:2,flow:false});
    { const t = T(2,2), l = L(2,2), x0 = 758, cw = 11.5;
      g += D.plate({x:668,y:30,w:274,h:250,label:'A CADA MÊS A JANELA ANDA',tw:216,s:2,n:2});
      g += l(684,56,'fechamento · soma da janela',{c:'tm',size:10});
      for (let m=1;m<=15;m++) g += `<rect x="${x0+(m-1)*cw}" y="66" width="${cw-1}" height="14" rx="2" fill="${m<=3?'#9aa7b5':'#dfe6ee'}" ${D.dat({s:2,n:2,hot:[]})}/>` + D.txt(x0+(m-1)*cw+(cw-1)/2,77,MON[m-1][0],{c:'t2',s:2,n:2,size:9});
      const names = ['Orç.','Jan','Fev','Mar'];
      for (let k=0;k<4;k++){ const y = 98+k*32, st = k+1;
        g += l(684,y+12,names[k],{c:k===3?'t1':'tm',size:10.5}) + t(748,y+12,f(V[k],1),{c:'tmb',hot:[2,5]});
        g += `<rect x="${x0+(st-1)*cw}" y="${y}" width="${(12*cw-1).toFixed(1)}" height="17" rx="3" fill="${k===0?'#9aa7b5':'var(--bc)'}" fill-opacity="${k===0?.75:.5+k*.15}" ${D.dat({s:2,n:2,hot:[2]})}/>`;
      }
      g += `<line x1="${x0+3*cw-.5}" y1="64" x2="${x0+3*cw-.5}" y2="226" stroke="#5f6b78" stroke-dasharray="3 3" ${D.dat({s:2,n:2,hot:[]})}/>`;
      g += D.txt(x0+3*cw+4,238,'hoje (fechamento de março)',{c:'t2',a:'start',s:2,n:2,size:9.5});
      g += l(684,256,'sai o mês fechado, entra o mês 13',{c:'t2',size:10}) + l(684,270,'a janela sempre tem 12 meses à frente',{c:'t2',size:10});
      g += B(668,30,2); }
    /* ---------- D: previsão dos drivers ---------- */
    g += D.edge([[420,280],[420,300]],{s:3,n:3,flow:false});
    { const t = T(3,3), l = L(3,3), cx = [148,198,248,298,348,398,448], H = [1,3,6,9,12], l0 = REAL[3];
      g += D.plate({x:18,y:300,w:440,h:240,label:'PREVISÃO DOS DRIVERS · REVERSÃO À META',tw:326,s:3,n:3});
      g += l(34,326,'Driver',{c:'tm'}); ['real. mar','Abr','Jun','Set','Dez','Mar','meta'].forEach((a,i)=>g += t(cx[i],326,a));
      const row = (y,lab,r0,fn,meta,bold)=>{ g += l(34,y,lab,{c:bold?'t1':'tm'}) + t(cx[0],y,r0) + H.map((h,i)=>t(cx[i+1],y,fn(h),{c:bold?'tmb':'tm',hot:bold?[3]:[]})).join('') + t(cx[6],y,meta); };
      const dd = h => ({B:l0.B+G_B*h, s:l0.s+(S_T-l0.s)*h/12, pd:l0.pd+(PD_T-l0.pd)*h/12});
      row(348,'Saldo',mil(l0.B),h=>mil(dd(h).B),'+15/m');
      row(370,'Spread %',f(l0.s*100),h=>f(dd(h).s*100),f(S_T*100));
      row(392,'PD %',f(l0.pd*100),h=>f(dd(h).pd*100),f(PD_T*100));
      row(414,'LGD %',f(LGD*100,0),h=>f(LGD*100,0),f(LGD*100,0));
      g += hl(28,441,424,18,3); g += rule(34,448,437,3,3);
      row(454,'Margem/mês',f(mReal[3],2),h=>f(mFc[3+h],2),'',true);
      g += l(34,488,'x(h) = x(último) + [meta − x(último)] × h ÷ 12 · saldo: +15 por mês',{c:'t1',size:10.5});
      g += l(34,506,'as metas são decisão da gestão: reprecificação do spread e política de crédito',{c:'t2',size:10});
      g += l(34,524,`de ${f(mReal[3],2)} (mar real.) a ${f(mFc[15],2)} (mar do ano seguinte) por mês`,{c:'t2',size:10});
      g += B(18,300,3); }
    /* ---------- E: resultados ---------- */
    g += D.edge([[458,420],[478,420]],{s:4,n:4,flow:false});
    g += D.edge([[805,280],[805,300]],{s:4,n:4,flow:false});
    g += D.plate({x:478,y:300,w:464,h:240,label:'MARGEM APÓS RISCO · O QUE A JANELA REVELA',tw:350,s:4,n:4});
    { const t = T(4,4), l = L(4,4);
      g += D.plate({x:494,y:330,w:210,h:202,label:'EXERCÍCIO DO ANO',tw:140,dash:true,s:4,n:4});
      const rows = [['Orçado jan–dez',f(budY)],['Real. jan–mar',f(ytd)],['Previsto abr–dez',f(prev)],['Projeção do ano',f(proj)],['vs orçado',sg(gap)]];
      rows.forEach((r,i)=>{ const y = 360+i*20, b = i>=3; g += l(508,y,r[0],{c:b?'t1':'tm'}) + t(690,y,r[1],{c:b?'tmb':'tm',hot:b?[4]:[]}); });
      g += hl(504,424,190,17,4);
      g += D.bars({x:512,y:470,w:70,h:40,vals:[budY,proj],max:130,labels:['Orç.','Proj.'],vlabels:[f(budY),f(proj)],s:4,n:4,hot:[4]});
      g += l(596,486,`${sg(ytd-budQ1)} já realizados`,{c:'t2',size:10}) + l(596,502,`${sg(prev-budRest)} na previsão`,{c:'t2',size:10});
      g += B(494,330,4); }
    { const t = T(5,5), l = L(5,5);
      g += D.plate({x:716,y:330,w:210,h:202,label:'REVISÕES DA JANELA',tw:156,dash:true,s:5,n:5});
      g += l(730,354,'soma dos 12 meses à frente, R$ mi',{c:'t2',size:10});
      g += D.bars({x:734,y:384,w:174,h:88,vals:V,max:130,gap:10,labels:['Dez','Jan','Fev','Mar'],vlabels:V.map(v=>f(v)),s:5,n:5,hot:[5],cols:(i)=>i===0?'#9aa7b5':'var(--bc)'});
      g += l(730,504,`${sg(V[1]-V[0])} · ${sg(V[2]-V[1])} · ${sg(V[3]-V[2])} em cada fechamento`,{c:'t1',size:10.5});
      g += l(730,521,`${sg(V[3]-V[0])} (${sg((V[3]/V[0]-1)*100)} %) desde o orçamento`,{c:'t2',size:10});
      g += B(716,330,5); }
    return g;
  },
  steps:[
    {t:'Drivers do mês', d:'saldo, spread, PD e LGD', cap:`O <b>Banco</b> prevê a margem da carteira por quatro drivers: <b>saldo médio</b>, <b>spread</b> líquido de funding, <b>PD</b> e <b>LGD</b>. A margem do mês após risco é saldo × (spread − PD × LGD) ÷ 12. Em março o orçado era <b>R$ ${f(mBud[3],2)} mi</b> e o realizado fechou em <b>${f(mReal[3],2)}</b>: spread de ${f(REAL[3].s*100)} % e PD de ${f(REAL[3].pd*100)} %, contra 7,2 % e 3,0 %.`,
      sym:[['B_m','saldo médio do mês m, R$ mi'],['s_m','spread líquido de funding, % a.a.'],['PD_m,\\,LGD_m','probabilidade de inadimplência e perda dado o default'],['M_m','margem do mês após risco']], ex:`M_{mar}=${tm(REAL[3].B)}\\times(${tx(REAL[3].s*100)}\\%-${tx(REAL[3].pd*100)}\\%\\times50\\%)\\div12=${tx(mReal[3],2)}`},
    {t:'Janela de 12 meses', d:'sempre 12 meses à frente', cap:`Um orçamento anual encurta a cada mês: em março só restam nove meses de visão. O <b>rolling forecast</b> mantém sempre 12 meses à frente. No fechamento de março, a janela vai de abril a março do ano seguinte e soma <b>R$ ${f(V[3])} mi</b>, contra ${f(budWin(3))} do orçamento nos mesmos meses.`,
      sym:[['k','mês do fechamento'],['F_k','soma da janela de 12 meses'],['M_m','margem prevista do mês m']], ex:`F_3=\\sum_{m=4}^{15}M_m=${tx(V[3])}\\;;\\;\\;\\text{orçado: }${tx(budWin(3))}`},
    {t:'Entra o realizado', d:'a janela anda um mês', cap:`A cada fechamento sai o mês que passou, <b>entra o realizado</b> no histórico e a janela ganha um mês novo no fim. O diagrama mostra as quatro janelas: do orçamento (dezembro) a março. Cada uma parte de um ponto de vista mais recente, e a cobertura nunca fica menor que 12 meses.`,
      sym:[['k\\to k+1','fechamento seguinte'],['M_{k+1}^{real}','mês realizado que entra no histórico'],['M_{k+13}','mês novo que entra na janela']], ex:`F_{k+1}=F_k-M_{k+1}+M_{k+13}\\;\\text{(se nada fosse revisto)}`},
    {t:'Previsão dos drivers', d:'reversão linear à meta', cap:`O que muda a cada mês são os <b>drivers</b>, não a margem à mão. Cada driver parte do último realizado e caminha linearmente até a meta em 12 meses: spread de ${f(REAL[3].s*100)} % para ${f(S_T*100)} %, PD de ${f(REAL[3].pd*100)} % para ${f(PD_T*100)} %, saldo +${G_B} por mês. A margem mensal sobe de ${f(mReal[3],2)} para ${f(mFc[15],2)}.`,
      sym:[['x^{*}','meta do driver (decisão da gestão)'],['x_k','último valor realizado'],['h','meses à frente, de 1 a 12']], ex:`PD_{h=6}=${tx(REAL[3].pd*100)}\\%+(${tx(PD_T*100)}\\%-${tx(REAL[3].pd*100)}\\%)\\times\\tfrac{6}{12}=${tx((REAL[3].pd+(PD_T-REAL[3].pd)/2)*100,2)}\\%`},
    {t:'Margem após risco', d:'realizado + previsto', cap:`Somando o realizado de janeiro a março (<b>${f(ytd)}</b>) e a previsão de abril a dezembro (<b>${f(prev)}</b>), o ano projetado é <b>R$ ${f(proj)} mi</b>, ${f(Math.abs(gap))} abaixo dos ${f(budY)} orçados (${sg(gap/budY*100)} %). Só ${f(Math.abs(ytd-budQ1))} da diferença já aconteceu; os outros ${f(Math.abs(prev-budRest))} vêm da previsão, que carrega spread e PD piores.`,
      sym:[['\\hat M_{ano}','projeção do ano'],['M^{orç}_{ano}','orçamento do ano'],['\\Delta','desvio da projeção ao orçado']], ex:`\\hat M=${tx(ytd)}+${tx(prev)}=${tx(proj)}\\;;\\;\\;\\Delta=${tx(proj)}-${tx(budY)}=${txs(gap)}`},
    {t:'Revisão da janela', d:'a previsão da janela cai', cap:`A cada fechamento a soma dos 12 meses à frente cai: <b>${f(V[0])} → ${f(V[1])} → ${f(V[2])} → ${f(V[3])}</b>. O rolling forecast avisa cedo que o orçamento não se sustenta e mostra qual driver mudou, spread ou PD, para o comitê agir na reprecificação ou na política de crédito antes do fim do ano.`,
      sym:[['Rev_k=F_k-F_{k-1}','revisão da janela no fechamento k'],['\\textstyle\\sum Rev_k','erosão acumulada desde o orçamento']], ex:`Rev=${txs(V[1]-V[0])}\\;;\\;${txs(V[2]-V[1])}\\;;\\;${txs(V[3]-V[2])}\\;\\Rightarrow\\;${txs(V[3]-V[0])}`, ms:5200}
  ],
  fm:[
    {n:0, tex:'M_m=\\dfrac{B_m\\,\\big(s_m-PD_m\\,LGD_m\\big)}{12}', lbl:'margem do mês após risco, por drivers'},
    {n:1, tex:'F_k=\\sum_{m=k+1}^{k+12}M_m', lbl:'janela rolante: soma dos 12 meses à frente'},
    {n:2, tex:'F_{k+1}=F_k-M_{k+1}+M_{k+13}', lbl:'a janela anda: sai um mês, entra outro', hot:[1,2]},
    {n:3, tex:'x_{k+h}=x_k+\\big(x^{*}-x_k\\big)\\dfrac{h}{12}', lbl:'driver reverte linearmente à meta em 12 meses'},
    {n:3, tex:'B_{k+h}=B_k+g\\,h', lbl:'saldo cresce g por mês'},
    {n:4, tex:'\\hat M_{ano}=\\sum_{m\\le k}M_m^{real}+\\sum_{m=k+1}^{12}\\hat M_m', lbl:'ano projetado: realizado mais previsto'},
    {n:4, tex:'\\Delta=\\hat M_{ano}-M^{orç}_{ano}', lbl:'desvio contra o orçamento', hot:[4,5]},
    {n:5, tex:'Rev_k=F_k-F_{k-1}', lbl:'revisão da janela a cada fechamento', hot:[2,5]}
  ],
  charts:[
    {name:'Margem mensal: orçado, realizado e rolling', prov:'calc', note:`<b>Cálculo exato</b> das fórmulas sobre o exemplo (R$ mi por mês, carteira fictícia). A linha tracejada é o orçado (saldo crescendo 20 por mês, spread 7,2 %, PD 3,0 %). Os três primeiros meses são o realizado, com spread caindo e PD subindo. A partir de abril, a previsão rolante reverte os drivers às metas (spread 7,0 %, PD 3,5 %) e fica abaixo do orçado nos 12 meses seguintes. Passe o mouse.`,
      fn: api => { const xs = []; for (let m=1;m<=15;m++) xs.push(m);
        return DL.C.lines({series:[{name:'orçado', pts:xs.map(m=>[m,mBud[m]]), col:DL.SER[5], dash:[5,4]},{name:'realizado', pts:[1,2,3].map(m=>[m,mReal[m]]), col:DL.SER[0], w:2.5},{name:'previsão rolante (mar)', pts:[3].concat(xs.filter(m=>m>3)).map(m=>[m,m===3?mReal[3]:mFc[m]]), col:DL.SER[1]}],
          xmin:1, xmax:15, ymin:7, ymax:11.5, xt:xs, yt:[8,9,10,11], xf:v=>MON[v-1], yf:v=>String(v), xl:'mês (jan do ano 1 a mar do ano 2)', yl:'R$ mi por mês', tf:v=>f(v,2), marks:[{x:3.5,label:'fechamento de março'}],
          points:[{x:3,y:mReal[3],label:f(mReal[3],2),col:DL.SER[0],dy:16,dx:-4,align:'right'},{x:15,y:mFc[15],label:f(mFc[15],2),col:DL.SER[1],dy:16,dx:-4,align:'right'},{x:15,y:mBud[15],label:f(mBud[15],2),col:DL.SER[5],dy:-8,dx:-4,align:'right'}]})(api); }},
    {name:'Revisões da janela de 12 meses', prov:'calc', note:`<b>Cálculo exato</b> da soma dos 12 meses à frente em cada fechamento (R$ mi). A primeira barra é o orçamento de dezembro (sem comparação); as demais usam o realizado até o mês e a reversão dos drivers às metas. A barra cinza traz o orçado nos mesmos 12 meses (inclui jan a mar do ano seguinte, com os mesmos drivers estendidos). A previsão se afasta do orçado a cada fechamento.`,
      fn: api => DL.C.bars({cats:['Dez (orçamento)','Fechamento jan','Fechamento fev','Fechamento mar'], series:[{name:'previsão da janela', vals:V, col:DL.SER[0]},{name:'orçado nos mesmos meses', vals:[null,1,2,3].map(k=>k==null?null:budWin(k)), col:DL.SER[5]}], horiz:false, min:0, max:140, dec:1, labelAll:true, cb:30, catHead:'Fechamento', axf:v=>api.nf(v,0),
        tipx:i=>i===0?'orçamento original':`revisão ${sg(V[i]-V[i-1])} contra o fechamento anterior`})(api) }
  ],
  cards:{
    oque:'Método de previsão <b>contínua</b>: a cada fechamento mensal a projeção é refeita para os próximos 12 meses, a partir dos <b>drivers</b> do negócio, e o orçamento anual deixa de ser a única referência.',
    intuicao:'Dirigir olhando os próximos 12 meses, e não o que sobrou do ano. Cada mês o mapa se atualiza com a estrada que já passou.',
    quando:'Gestão mensal de uma carteira de crédito com spread e risco que se movem, comitê de orçamento e acompanhamento do resultado antes do fechamento do ano. Funciona melhor com poucos drivers bem escolhidos.',
    limite:'A reversão linear às metas é uma hipótese; a qualidade da previsão depende da meta definida pela gestão e não vem do método. Sem sazonalidade, safra de inadimplência ou prepagamento. Sem disciplina de poucos drivers, vira planilha pesada.',
    custo:'Esforço contínuo: refazer a previsão todo mês. O custo cai quando os drivers (saldo, spread, PD, LGD) já vêm de sistemas de gestão de risco e contabilidade e a atualização é quase mecânica.'
  },
  refs:[
    {k:'read', t:'Alexander, J. (2018). Financial Planning & Analysis and Performance Management. Wiley.'},
    {k:'read', t:'Bessis, J. (2015). Risk Management in Banking (4th ed.). Wiley.'}
  ],
  books:[['alexander','Rolling forecast e planejamento orientado a drivers'],['bessis','Margem financeira e perda esperada (PD, LGD) da carteira'],['horngren','Orçamento e análise de variações']]
});
})();
