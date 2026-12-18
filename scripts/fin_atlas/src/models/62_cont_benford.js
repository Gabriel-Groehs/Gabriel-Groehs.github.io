/* Lei de Benford — Benford (1938); aplicação contábil de Nigrini (1996, 2012). P(d) = log10(1 + 1/d) para o primeiro dígito;
   testes: qui-quadrado, MAD (desvio absoluto médio) e z por dígito.
   Exemplo: a auditoria interna do Banco testa 1.000 lançamentos de despesas de uma agência. Os dados são SINTÉTICOS (PRNG com semente fixa
   dentro do modelo): 910 lançamentos genuínos log-uniformes entre R$ 100 e R$ 99.999 (que seguem Benford) e 90 inseridos entre R$ 4.000 e R$ 4.999,
   logo abaixo da alçada de R$ 5.000. Tudo sai de run(); as contas foram conferidas em Python. */
(function(){
/* ---------- dados sintéticos ---------- */
const mulberry = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rnd = mulberry(62);
const NG = 910, NF = 90, N = NG + NF, LIM = 5000;
const amts = [];
for (let i = 0; i < NG; i++) amts.push(Math.floor(Math.pow(10, 2 + 3 * rnd())));
for (let i = 0; i < NF; i++) amts.push(Math.floor(4000 + 1000 * rnd()));
const CRIT5 = 15.507, CRIT1 = 20.090, Z5 = 1.96, Z1 = 2.576, MADB = [0.006, 0.012, 0.015];
const MADN = ['conformidade próxima', 'conformidade aceitável', 'conformidade marginal', 'não conformidade'];

function run() {
  const O = Array(9).fill(0); amts.forEach(a => O[+String(a)[0] - 1]++);
  const P = O.map((_, i) => Math.log10(1 + 1 / (i + 1))), E = P.map(p => N * p), ph = O.map(o => o / N);
  const c = O.map((o, i) => (o - E[i]) ** 2 / E[i]), chi = c.reduce((s, v) => s + v, 0);
  const mad = ph.reduce((s, p, i) => s + Math.abs(p - P[i]), 0) / 9;
  const z = ph.map((p, i) => (Math.abs(p - P[i]) - 1 / (2 * N)) / Math.sqrt(P[i] * (1 - P[i]) / N));
  const cls = mad <= MADB[0] ? 0 : mad <= MADB[1] ? 1 : mad <= MADB[2] ? 2 : 3;
  const dec = [amts.filter(a => a < 1000).length, amts.filter(a => a >= 1000 && a < 10000).length, amts.filter(a => a >= 10000).length];
  const q4 = amts.filter(a => a >= 4000 && a < LIM).length;
  const madF = f => P.reduce((s, p, i) => s + Math.abs((1 - f) * p + (i === 3 ? f : 0) - p), 0) / 9;
  return {O, P, E, ph, c, chi, mad, z, cls, dec, q4, madF, flag: z.map((v, i) => i).filter(i => z[i] > Z5),
          hit4: NF / O[3], hitB: NF / q4, base: NF / N, lift: (NF / q4) / (NF / N), exc4: O[3] - E[3], share4: c[3] / chi};
}
const R = run();

/* formatação pt-BR */
const mn = '−';
const nf = (v, d = 1) => { const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (v < 0 && +a !== 0 ? mn : '') + p[0] + (p[1] ? ',' + p[1] : ''); };
const pp = (v, d = 1) => nf(v * 100, d) + '%';
const tx = (v, d = 1) => nf(v, d).replace(',', '{,}').replace(/\./g, '\\,').replace('−', '-');
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const tw = s => Math.round(7.2 * s.length + 24);
const D4 = 3;

DL.model({
  id:'benford', name:'Benford', full:'Lei de Benford: o primeiro dígito dos lançamentos contra P(d) = log₁₀(1 + 1/d)', year:1938,
  authors:'Frank Benford', venue:'Proceedings of the American Philosophical Society',
  fam:'cont', tipo:'det', apps:['supervisao','credito'],
  summary:`Em valores que cruzam várias ordens de grandeza, o dígito 1 abre ${pp(R.P[0],1)} dos números. O livro de despesas do Banco tem ${nf(R.O[D4],0)} lançamentos começando com 4 (esperado ${nf(R.E[D4],1)}): MAD de ${nf(R.mad,4)}, não conformidade.`,
  diaTitle:'Lançamentos → 1º dígito observado × Benford → χ², MAD e z por dígito → alvos da auditoria',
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
    /* ---------- 1. livro de despesas ---------- */
    g += D.plate({x:18,y:18,w:300,h:200,label:'LIVRO · 1.000 LANÇAMENTOS',tw:tw('LIVRO · 1.000 LANÇAMENTOS'),s:0,n:0,hot:[0]});
    g += L(34,52,'lançamento',0,{c:'tmb'}) + Rr(196,52,'valor (R$)',0,{c:'tmb'}) + T(268,52,'1º dígito',0,{c:'tmb',size:10});
    g += ln(30,58,306,58,0);
    for (let i = 0; i < 5; i++) { const y = 73 + i * 14;
      g += L(34,y,'#'+(i+1),0,{c:'t2'}) + Rr(196,y,nf(amts[i],0),0) + T(268,y,String(amts[i])[0],0,{c:'tmb',size:11}); }
    g += ln(30,138,306,138,0);
    g += L(34,152,'ordens de grandeza (nº de lançamentos)',0,{c:'t2'});
    ['R$ 100 a 999','R$ 1.000 a 9.999','R$ 10.000 a 99.999'].forEach((nm,i)=>{ const y = 166 + i * 14;
      g += L(34,y+3,nm,0,{c:'t1'}) + rc(150,y-6,R.dec[i]*0.28,9,0,HUE[0],.7) + L(150+R.dec[i]*0.28+5,y+3,nf(R.dec[i],0),0,{size:10}); });
    g += L(34,210,`n = ${nf(N,0)} · sintético: ${nf(NG,0)} genuínos + ${NF} sob a alçada`,0,{c:'t2',size:9.5});
    g += D.edge([[318,116],[330,116]],{s:1,n:1,flow:false});
    g += B(18,18,0);
    /* ---------- 2. primeiro dígito observado ---------- */
    g += D.plate({x:330,y:18,w:300,h:200,label:'1º DÍGITO · OBSERVADO',tw:tw('1º DÍGITO · OBSERVADO'),s:1,n:1,hot:[1]});
    const bx = i => 346 + i * 31, by = 178, sc = 100 / 300;
    R.O.forEach((o,i)=>{ const h = o * sc;
      g += rc(bx(i),by-h,24,h,1,i===D4?HUE[4]:HUE[0],.8) + T(bx(i)+12,by-Math.max(h,R.E[i]*sc)-6,nf(o,0),1,{size:9.5}) + T(bx(i)+12,by+14,String(i+1),1,{c:'t2'}); });
    g += ln(342,by,628,by,1);
    R.E.forEach((e,i)=>{ g += `<line x1="${bx(i)-2}" y1="${by-e*sc}" x2="${bx(i)+26}" y2="${by-e*sc}" stroke="#13917f" stroke-width="2.4" ${D.dat({s:2,n:2,hot:[2]})}/>`; });
    g += L(346,48,'O_d: contagem do 1º dígito d',1,{c:'t2'});
    g += L(346,206,'traço verde: esperado E_d pela lei (passo 3)',2,{c:'t2',size:9.5});
    g += D.edge([[630,116],[644,116]],{s:2,n:2,flow:false});
    g += B(330,18,1);
    /* ---------- 3. Benford ---------- */
    g += D.plate({x:644,y:18,w:300,h:200,label:'BENFORD · P(d) = log₁₀(1 + 1/d)',tw:tw('BENFORD · P(d) = log₁₀(1 + 1/d)'),s:2,n:2,hot:[2]});
    const c3 = [664,724,790,850,914];
    ['d','P(d)','E_d','O_d','O−E'].forEach((h,i)=>{ g += T(c3[i],50,h,2,{c:'tmb',size:10}); });
    g += ln(654,56,934,56,2);
    R.O.forEach((o,i)=>{ const y = 70 + i * 14, hl = i === D4;
      if (hl) g += rc(652,y-11,284,14,2,HUE[4],.14);
      g += T(c3[0],y,String(i+1),2,{c:hl?'tmb':'t2',size:10}) + T(c3[1],y,pp(R.P[i],1),2,{c:hl?'tmb':'tm',size:10}) + T(c3[2],y,nf(R.E[i],1),2,{c:hl?'tmb':'tm',size:10})
        + T(c3[3],y,nf(o,0),2,{c:hl?'tmb':'tm',size:10}) + T(c3[4],y,(o-R.E[i]>=0?'+':mn)+nf(Math.abs(o-R.E[i]),1),2,{c:hl?'tmb':'t2',size:10}); });
    g += ln(654,196,934,196,2);
    g += L(660,210,'Σ P(d) = 100%  ·  E_d = n · P(d), n = '+nf(N,0),2,{c:'t2',size:9.5});
    g += D.edge([[794,218],[794,226],[168,226],[168,234]],{s:3,n:3});
    g += B(644,18,2);
    /* ---------- 4. qui-quadrado ---------- */
    g += D.plate({x:18,y:234,w:300,h:196,label:'χ² · CONTRIBUIÇÃO POR DÍGITO',tw:tw('χ² · CONTRIBUIÇÃO POR DÍGITO'),s:3,n:3,hot:[3]});
    const cx4 = i => 34 + i * 31, cb = 336, cs = 62 / Math.max(...R.c);
    R.c.forEach((v,i)=>{ const h = Math.max(v * cs, 1);
      g += rc(cx4(i),cb-h,24,h,3,i===D4?HUE[4]:HUE[3],.8) + T(cx4(i)+12,cb-h-4,nf(v,1),3,{size:9}) + T(cx4(i)+12,cb+14,String(i+1),3,{c:'t2'}); });
    g += ln(30,cb,306,cb,3);
    g += L(34,262,'(O_d − E_d)² / E_d',3,{c:'t2'});
    g += D.box({x:34,y:372,w:268,h:48,t:'χ² = '+nf(R.chi,2),sub:`8 gl · crítico ${nf(CRIT5,2)} (5%) e ${nf(CRIT1,2)} (1%)`,s:3,n:3,badge:false,c:'gold',fs:14,fs2:10});
    g += D.edge([[318,332],[330,332]],{s:4,n:4,flow:false});
    g += B(18,234,3);
    /* ---------- 5. MAD ---------- */
    g += D.plate({x:330,y:234,w:300,h:196,label:'MAD · ESCALA DE NIGRINI',tw:tw('MAD · ESCALA DE NIGRINI'),s:4,n:4,hot:[4]});
    const mx = v => 350 + v * 13000, my = 292;
    const bands = [[0,MADB[0],'próxima',HUE[2]],[MADB[0],MADB[1],'aceitável',HUE[5]],[MADB[1],MADB[2],'marginal',HUE[1]],[MADB[2],0.02,'não conforme',HUE[4]]];
    bands.forEach(([a,b,nm,col],i)=>{ g += rc(mx(a),my,mx(b)-mx(a),20,4,col,.55) + T((mx(a)+mx(b))/2 + (i===3?6:0),my+34,nm,4,{c:'t2',size:9}); });
    [0,MADB[0],MADB[1],MADB[2],0.02].forEach(v=>{ g += T(mx(v),my+52,nf(v,3),4,{c:'t2',size:9}); });
    const mk = mx(R.mad);
    g += ln(mk,my-14,mk,my+22,4,null,'#222') + `<polygon points="${mk},${my-2} ${mk-5},${my-12} ${mk+5},${my-12}" fill="#222" ${D.dat({s:4,n:4,hot:[4]})}/>` + T(mk-4,my-20,'MAD '+nf(R.mad,4),4,{c:'tmb',size:10.5});
    g += L(346,266,'MAD = média de |p̂_d − P(d)|',4,{c:'t2'});
    g += D.box({x:346,y:372,w:268,h:48,t:'MAD = '+nf(R.mad,4),sub:MADN[R.cls]+' (> 0,015)',s:4,n:4,badge:false,c:'gold',fs:14,fs2:10});
    g += D.edge([[630,332],[644,332]],{s:5,n:5,flow:false});
    g += B(330,234,4);
    /* ---------- 6. z por dígito ---------- */
    g += D.plate({x:644,y:234,w:300,h:196,label:'z POR DÍGITO',tw:tw('z POR DÍGITO'),s:5,n:5,hot:[5]});
    const zx = i => 660 + i * 31, zb = 336, zs = 56 / Math.max(...R.z);
    R.z.forEach((v,i)=>{ const h = Math.max(v * zs, 0), col = v > Z1 ? HUE[4] : v > Z5 ? HUE[1] : HUE[5];
      g += rc(zx(i),zb-h,24,Math.max(h,1),5,col,.8) + T(zx(i)+12,zb+14,String(i+1),5,{c:'t2'}) + T(zx(i)+12,zb+26,nf(v,2),5,{size:9}); });
    g += ln(656,zb,938,zb,5);
    g += ln(656,zb-Z5*zs,938,zb-Z5*zs,5,'3 3','#6f7f90') + ln(656,zb-Z1*zs,938,zb-Z1*zs,5,'1 3','#6f7f90');
    g += L(660,262,'linhas: 1,96 (5%) e 2,58 (1%)',5,{c:'t2'});
    g += D.box({x:660,y:372,w:268,h:48,t:'dígito 4: z = '+nf(R.z[D4],2),sub:`${nf(R.exc4,1)} lançamentos acima do esperado`,s:5,n:5,badge:false,c:'gold',fs:14,fs2:10});
    g += D.edge([[794,430],[794,438],[324,438],[324,446]],{s:6,n:6});
    g += B(644,234,5);
    /* ---------- 7. alvos da auditoria ---------- */
    g += D.plate({x:18,y:446,w:612,h:144,label:'ALVOS DA AUDITORIA · ALÇADA R$ 5.000',tw:tw('ALVOS DA AUDITORIA · ALÇADA R$ 5.000'),s:6,n:6,hot:[6]});
    const c7 = [34,110,170,236,300,340];
    ['dígito','obs.','esp.','excesso','z'].forEach((h,i)=>{ g += T(c7[i],476,h,6,{c:'tmb',a:i?'middle':'start',size:10}); });
    g += L(c7[5],476,'leitura',6,{c:'tmb'});
    g += ln(30,482,614,482,6);
    R.flag.forEach((i,k)=>{ const y = 498 + k * 16, hl = i === D4, ex = R.O[i] - R.E[i];
      if (hl) g += rc(28,y-12,590,16,6,HUE[4],.13);
      g += L(c7[0],y,String(i+1),6,{c:hl?'tmb':'t2'}) + T(c7[1],y,nf(R.O[i],0),6,{c:hl?'tmb':'t2'}) + T(c7[2],y,nf(R.E[i],1),6,{c:hl?'tmb':'t2'}) + T(c7[3],y,(ex>=0?'+':mn)+nf(Math.abs(ex),1),6,{c:hl?'tmb':'t2'}) + T(c7[4],y,nf(R.z[i],2),6,{c:hl?'tmb':'t2'})
        + L(c7[5],y,ex>0?'excesso: atrai a atenção (pico sob a alçada)':'déficit: efeito de diluição do pico no 4',6,{c:hl?'tmb':'t2'}); });
    g += ln(30,522,614,522,6);
    g += L(34,538,`fila de revisão: ${nf(R.q4,0)} lançamentos de R$ 4.000 a 4.999, sob a alçada`,6,{c:'tmb'});
    g += L(34,554,`os ${NF} inseridos são ${pp(R.hitB,1)} da fila e ${pp(R.base,1)} do livro todo: busca ${nf(R.lift,1)}× mais concentrada`,6,{c:'t1'});
    g += L(34,572,'Benford indica onde olhar; não prova fraude (documento e contraparte decidem).',6,{c:'t2',size:9.5});
    g += B(18,446,6);
    /* ---------- legenda ---------- */
    g += D.plate({x:644,y:446,w:300,h:144,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    g += L(660,478,'O_d  contagem observada do 1º dígito d',0,{c:'t2'}) + L(660,494,'E_d  esperado = n · P(d), n = 1.000',0,{c:'t2'}) + L(660,510,'MAD  desvio absoluto médio das proporções',0,{c:'t2'}) + L(660,526,'z  desvio padronizado, com correção 1/(2n)',0,{c:'t2'});
    g += rc(660,536,14,10,0,HUE[0],.8,[]) + L(680,545,'barra normal',0,{c:'t2',size:10}) + rc(752,536,14,10,0,HUE[4],.8,[]) + L(772,545,'dígito 4 / z > 2,58',0,{c:'t2',size:10});
    g += L(660,570,'Dados sintéticos (PRNG, semente fixa); Banco fictício.',0,{c:'t2',size:10}) + L(660,583,'Valores em R$; 90 lançamentos plantados.',0,{c:'t2',size:10});
    return g;
  },
  steps:[
    {t:'Livro e amostra', d:'$x_i,\\;i=1,\\dots,n$', cap:`A auditoria interna do Banco testa o livro de despesas de uma agência: <b>${nf(N,0)} lançamentos</b> em 12 meses, de R$ 100 a R$ 99.999. Os valores cruzam três ordens de grandeza, condição para a lei valer. Os dados são sintéticos: ${NG} lançamentos genuínos mais ${NF} inseridos entre R$ 4.000 e 4.999, logo abaixo da alçada de R$ 5.000, como num fracionamento para escapar da aprovação.`,
      sym:[['x_i','valor do lançamento i, em R$'],['n','número de lançamentos (1.000)']], ex:`n=${tx(N,0)};\\ x_1=${tx(amts[0],0)},\\ x_2=${tx(amts[1],0)},\\ x_3=${tx(amts[2],0)}`},
    {t:'Primeiro dígito', d:'$D_1(x)$ e $O_d$', cap:`Para cada valor extrai-se o primeiro dígito, e contam-se ${nf(N,0)} ocorrências em O_d. O dígito 1 abre <b>${nf(R.O[0],0)}</b> lançamentos (${pp(R.ph[0],1)}) e o dígito 4, <b>${nf(R.O[D4],0)}</b> (${pp(R.ph[D4],1)}): o 4 aparece quase tanto quanto o 2, quando deveria ser menos da metade.`,
      sym:[['D_1(x)','primeiro dígito significativo de x'],['O_d','quantos lançamentos começam com o dígito d'],['\\hat p_d','proporção observada = O_d/n']], ex:`D_1(${tx(amts[0],0)})=${String(amts[0])[0]};\\ O_4=${tx(R.O[D4],0)};\\ \\hat p_4=${tx(R.ph[D4],3)}`},
    {t:'Lei de Benford', d:'$P(d)=\\log_{10}(1+1/d)$', cap:`Benford (1938) e Nigrini (1996) mostram que, em valores que crescem por multiplicação e cruzam ordens de grandeza, P(d) = log₁₀(1 + 1/d): ${pp(R.P[0],1)} para o 1 e ${pp(R.P[8],1)} para o 9. Com n = ${nf(N,0)}, esperam-se E₄ = <b>${nf(R.E[D4],1)}</b> lançamentos com 4; há ${nf(R.O[D4],0)}, um excesso de ${nf(R.exc4,1)}.`,
      sym:[['P(d)','probabilidade de Benford do dígito d'],['E_d','esperado = n · P(d)']], ex:`P(4)=\\log_{10}\\!\\big(1+\\tfrac14\\big)=${tx(R.P[D4],4)};\\ E_4=${tx(N,0)}\\times${tx(R.P[D4],4)}=${tx(R.E[D4],1)}`},
    {t:'Qui-quadrado', d:'$\\chi^2=\\sum\\frac{(O_d-E_d)^2}{E_d}$', cap:`O qui-quadrado soma o desvio quadrático relativo de cada dígito: <b>χ² = ${nf(R.chi,2)}</b> com 8 graus de liberdade, contra críticos de ${nf(CRIT5,2)} (5%) e ${nf(CRIT1,2)} (1%): a conformidade é rejeitada. O dígito 4 sozinho contribui com ${nf(R.c[D4],1)}, ${pp(R.share4,0)} do total. Com n grande o teste rejeita até desvios pequenos, por isso há também o MAD.`,
      sym:[['\\chi^2','estatística qui-quadrado, 8 graus de liberdade'],['E_d','esperado pela lei de Benford']], ex:`\\chi^2_4=\\dfrac{(${tx(R.O[D4],0)}-${tx(R.E[D4],1)})^2}{${tx(R.E[D4],1)}}=${tx(R.c[D4],1)};\\ \\chi^2=${tx(R.chi,2)}`},
    {t:'MAD de Nigrini', d:'$MAD=\\frac19\\sum|\\hat p_d-P(d)|$', cap:`O MAD é a média dos nove desvios absolutos entre proporção observada e esperada e <b>não cresce com n</b>. Aqui MAD = <b>${nf(R.mad,4)}</b>. Nigrini (2012) classifica o primeiro dígito em conformidade próxima (até 0,006), aceitável (até 0,012), marginal (até 0,015) e <b>não conformidade</b> (acima de 0,015): o livro cai na última faixa.`,
      sym:[['MAD','mean absolute deviation: desvio absoluto médio'],['\\hat p_d','proporção observada de d']], ex:`MAD=\\dfrac{1}{9}\\sum_{d=1}^{9}\\big|\\hat p_d-P(d)\\big|=${tx(R.mad,4)}\\ (>0{,}015)`},
    {t:'z por dígito', d:'$z_d$ contra 1,96 e 2,58', cap:`O teste z localiza <b>quais dígitos</b> desviam: z = (|p̂ − P| − 1/2n) / √(P(1−P)/n). O dígito 4 tem <b>z = ${nf(R.z[D4],2)}</b>, muito acima de 2,58 (1%). O dígito 1 (z = ${nf(R.z[0],2)}) passa de 1,96 só por diluição: o pico no 4 tira participação dos demais.`,
      sym:[['z_d','desvio padronizado do dígito d'],['1/(2n)','correção de continuidade'],['1{,}96,\\;2{,}58','críticos a 5% e a 1%']], ex:`z_4=\\dfrac{|${tx(R.ph[D4],4)}-${tx(R.P[D4],4)}|-${tx(1/(2*N),4)}}{\\sqrt{${tx(R.P[D4],4)}(1-${tx(R.P[D4],4)})/${tx(N,0)}}}=${tx(R.z[D4],2)}`, ms:5200},
    {t:'Alvos da auditoria', d:'$e_d=O_d-E_d$', cap:`O dígito 4 vira a fila de revisão: <b>${nf(R.q4,0)} lançamentos</b> de R$ 4.000 a 4.999, logo abaixo da alçada de R$ 5.000. No exemplo sintético sabemos que ${NF} foram inseridos: ${pp(R.hitB,1)} da fila contra ${pp(R.base,1)} do livro, uma concentração de ${nf(R.lift,1)}×. Na vida real o auditor confere documento e contraparte: Benford indica onde olhar, não prova fraude.`,
      sym:[['e_d','excesso do dígito d sobre o esperado'],['\\text{alçada}','limite de aprovação sem segunda assinatura (R$ 5.000)']], ex:`\\dfrac{${tx(NF,0)}}{${tx(R.q4,0)}}=${tx(R.hitB*100,1)}\\%\\ \\text{(vs. }${tx(R.base*100,1)}\\%\\text{)}`, ms:5400}
  ],
  fm:[
    {n:0, tex:'x_i>0,\\quad i=1,\\dots,n', lbl:'valores positivos que cruzam várias ordens de grandeza'},
    {n:1, tex:'D_1(x)=\\Big\\lfloor \\dfrac{x}{10^{\\lfloor\\log_{10}x\\rfloor}}\\Big\\rfloor,\\qquad \\hat p_d=\\dfrac{O_d}{n}', lbl:'primeiro dígito significativo e proporção observada'},
    {n:2, tex:'P(d)=\\log_{10}\\!\\Big(1+\\dfrac{1}{d}\\Big),\\qquad E_d=n\\,P(d)', lbl:'lei de Benford e contagem esperada'},
    {n:3, tex:'\\chi^2=\\sum_{d=1}^{9}\\dfrac{(O_d-E_d)^2}{E_d},\\qquad gl=8', lbl:'qui-quadrado de aderência'},
    {n:4, tex:'MAD=\\dfrac{1}{9}\\sum_{d=1}^{9}\\big|\\hat p_d-P(d)\\big|', lbl:'desvio absoluto médio, independente de n'},
    {n:5, tex:'z_d=\\dfrac{|\\hat p_d-P(d)|-\\frac{1}{2n}}{\\sqrt{P(d)\\,(1-P(d))/n}}', lbl:'z por dígito: onde está o desvio'},
    {n:6, tex:'e_d=O_d-E_d', lbl:'excesso que define a fila de revisão'}
  ],
  charts:[
    {name:'Observado × Benford', prov:'sim', note:`Lançamentos <b>sintéticos</b> (PRNG, semente fixa): ${nf(NG,0)} log-uniformes de R$ 100 a 99.999, que seguem Benford, mais ${NF} entre R$ 4.000 e 4.999. Azul: observado; laranja: esperado, E_d = n·P(d). O pico no 4 (${nf(R.O[D4],0)} contra ${nf(R.E[D4],1)}) é o desvio plantado.`,
      fn: api => DL.C.bars({horiz:false, cats:R.O.map((_,i)=>String(i+1)), series:[{name:'Observado (n = 1.000)', vals:R.O, col:DL.SER[0]},{name:'Esperado por Benford', vals:R.E, col:DL.SER[1]}], dec:0, yl:'lançamentos', catHead:'Primeiro dígito', ny:4, hl:[D4], labelAll:false})(api)},
    {name:'MAD × parcela inserida', prov:'calc', note:`<b>Cálculo exato</b> com uma parcela f do livro toda no dígito 4: MAD = 2f(1 − P(4))/9 = ${nf(2*(1-R.P[D4])/9,4)}·f, que cruza 0,015 em f = ${pp(MADB[2]/(2*(1-R.P[D4])/9),1)}. Ponto: a amostra sintética (f = ${pp(R.base,0)}), com ruído de amostragem. Faixas de Nigrini (2012).`,
      fn: api => {
        const fs = []; for (let f = 0; f <= 12; f += 1) fs.push(f);
        const pts = fs.map(f => [f, R.madF(f / 100)]);
        return DL.C.lines({series:[{name:'MAD esperado', pts, col:DL.SER[0]},{name:'aceitável (0,006)', pts:[[0,MADB[0]],[12,MADB[0]]], col:'#8a96a3', dash:[2,4], w:1.2},{name:'marginal (0,012)', pts:[[0,MADB[1]],[12,MADB[1]]], col:'#8a96a3', dash:[5,4], w:1.2},{name:'não conformidade (0,015)', pts:[[0,MADB[2]],[12,MADB[2]]], col:DL.SER[4], dash:[6,3], w:1.4}],
          xmin:0, xmax:12, ymin:0, ymax:0.026, xt:[0,2,4,6,8,10,12], yt:[0,0.005,0.010,0.015,0.020,0.025], xf:v=>String(v)+'%', yf:v=>nf(v,3), tf:v=>nf(v,4), xl:'parcela inserida no dígito 4 (f)', yl:'MAD',
          points:[{x:R.base*100, y:R.mad, col:DL.SER[1], label:'amostra '+nf(R.mad,4), dx:-8, dy:-10, align:'right'}]})(api);
      }}
  ],
  cards:{
    oque:'Compara a distribuição do primeiro dígito dos valores de um conjunto de dados com a prevista por Benford, P(d) = log₁₀(1 + 1/d). Desvios grandes apontam números inventados, arredondados ou concentrados sob um limite.',
    intuicao:'Números que crescem por multiplicação passam mais tempo começando com 1 do que com 9. Quem inventa valores espalha os dígitos por igual ou os agrupa sob um limite.',
    quando:'Triagem de auditoria interna e externa: despesas, reembolsos, provisões manuais, valores de propostas de crédito, demonstrações de tomadores. Ajuda a decidir onde gastar horas de revisão.',
    limite:'Exige muitos valores (centenas), espalhados por várias ordens de grandeza e sem limites impostos (tarifas fixas, alçadas, preços tabelados desviam sem fraude). Aponta anomalia, não culpa. O qui-quadrado rejeita demais quando n é grande; o MAD e o z por dígito complementam.',
    custo:'Baixíssimo: contar dígitos e fazer contas simples. O custo está em tratar os falsos positivos: investigar cada pico e separá-lo de causas legítimas (tarifas, contratos recorrentes).'
  },
  refs:[
    {k:'paper', t:'Benford, F. (1938). The Law of Anomalous Numbers. Proceedings of the American Philosophical Society, 78(4), 551–572.'},
    {k:'paper', t:"Nigrini, M. J. (1996). A Taxpayer Compliance Application of Benford's Law. Journal of the American Taxation Association, 18(1), 72–91."},
    {k:'read', t:"Nigrini, M. J. (2012). Benford's Law: Applications for Forensic Accounting, Auditing, and Fraud Detection. Wiley."}
  ],
  books:[['nigrini','Cap. sobre os testes de primeiro dígito, MAD e a escala de conformidade'],['bessis','Risco operacional e fraude interna no banco']]
});
})();
