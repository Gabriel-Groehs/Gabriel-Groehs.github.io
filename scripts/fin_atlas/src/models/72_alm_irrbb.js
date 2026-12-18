/* IRRBB padronizado — BCBS (2016), Interest Rate Risk in the Banking Book (d368); BCB Circular 3.876 (2018).
   ΔEVE sob seis choques de curva; o pior cenário contra o capital Nível I (outlier se > 15%).
   Formas dos choques (BCBS d368): paralelo ±R_p; curto ±R_c·e^(−t/4); longo R_l·(1 − e^(−t/4));
   steepener = −0,65·|curto| + 0,90·|longo|; flattener = 0,80·|curto| − 0,60·|longo|.
   A CALIBRAÇÃO (R_p 400, R_c 500, R_l 300 pb) é ILUSTRATIVA, na escala do padrão para moedas de juros altos: confira a tabela do BCBS/BCB.
   Exemplo: Banco com 7 faixas de reprecificação (R$ mi), curva base plana de 11% a.a. contínuos (ilustrativa), Nível I de 90.
   EVE simplificado: valor presente das posições líquidas por faixa (sem cupons, sem opcionalidade); o PL não é passivo.
   Tudo sai de run(); contas conferidas em Python. */
(function(){
/* ---------- modelo de cálculo (R$ milhões) ---------- */
const BK = [{nm:'até 3m',t:.125,A:120,L:200},{nm:'3m a 1a',t:.625,A:110,L:150},{nm:'1 a 2a',t:1.5,A:100,L:60},{nm:'2 a 3a',t:2.5,A:80,L:30},
            {nm:'3 a 5a',t:4,A:70,L:10},{nm:'5 a 7a',t:6,A:40,L:0},{nm:'7 a 10a',t:8.5,A:20,L:0}];
const Z = .11, T1 = 90, RP = 400, RS = 500, RL = 300, LIM = .15, HEDGE = 50;
const SC = [{k:'pu',nm:'paralelo ↑',col:4},{k:'pd',nm:'paralelo ↓',col:0},{k:'st',nm:'steepener',col:1},{k:'fl',nm:'flattener',col:2},{k:'su',nm:'curto ↑',col:3},{k:'sd',nm:'curto ↓',col:5}];
const shock = (k, t) => { const s = RS * Math.exp(-t / 4), l = RL * (1 - Math.exp(-t / 4));
  return {pu:RP, pd:-RP, su:s, sd:-s, st:-.65 * s + .9 * l, fl:.8 * s - .6 * l}[k]; };
function run(o) {
  o = Object.assign({hedge:0}, o || {});
  const net = BK.map((b, i) => b.A - b.L + (i === 0 ? o.hedge : 0) - (i === 4 ? o.hedge : 0));
  const eve = f => net.reduce((s, n, i) => s + n * Math.exp(-(Z + f(BK[i].t) / 1e4) * BK[i].t), 0);
  const df = BK.map(b => Math.exp(-Z * b.t)), pv = net.map((n, i) => n * df[i]), base = eve(() => 0);
  const d = SC.map(s => eve(t => shock(s.k, t)) - base);
  const wi = d.indexOf(Math.min(...d)), worst = d[wi];
  const dpv = net.map((n, i) => n * (Math.exp(-(Z + RP / 1e4) * BK[i].t) - df[i]));
  const par = x => eve(() => x) - base;
  return {net, df, pv, base, d, wi, worst, ratio:-worst / T1, dpv, par, A:BK.reduce((s,b)=>s+b.A,0), L:BK.reduce((s,b)=>s+b.L,0),
          dur:net.reduce((s, n, i) => s + n * BK[i].t, 0)};
}
const R = run(), H = run({hedge:HEDGE});
const cross = r => { for (let x = 0; x <= 1000; x++) if (-r.par(x) / T1 > LIM) return x; return null; };
const X0 = cross(R), X1 = cross(H);

/* formatação pt-BR */
const mn = '−';
const nf = (v, d = 1) => { const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (v < 0 && +a !== 0 ? mn : '') + p[0] + (p[1] ? ',' + p[1] : ''); };
const pc = (v, d = 1) => nf(v * 100, d) + '%';
const sg = (v, d = 1) => (v >= 0 ? '+' : mn) + nf(Math.abs(v), d);
const tx = (v, d = 1) => nf(v, d).replace(',', '{,}').replace(/\./g, '\\,').replace('−', '-');
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const tw = s => Math.round(7.2 * s.length + 24);
const W = SC[R.wi];

DL.model({
  id:'irrbb', name:'IRRBB', full:'IRRBB padronizado: seis choques de curva, ΔEVE e o teste de outlier contra o Nível I', year:2016,
  authors:'Basel Committee on Banking Supervision (BCBS)', venue:'Interest Rate Risk in the Banking Book (d368)',
  fam:'alm', tipo:'bal', apps:['banco','supervisao'],
  summary:`Seis choques de curva reprecificam o balanço por faixas. O pior, ${W.nm} de ${RP} pb, tira R$ ${nf(-R.worst)} mi do EVE: ${pc(R.ratio)} do Nível I, acima do limite de 15% (outlier). Alongar R$ ${HEDGE} mi de captação leva a ${pc(H.ratio)}.`,
  diaTitle:'Balanço por faixas → curva e VP → seis choques → ΔEVE → teste de outlier (15% do Nível I)',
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
    /* ---------- 1. balanço por faixas ---------- */
    g += D.plate({x:18,y:18,w:300,h:200,label:'BALANÇO POR FAIXAS · R$ MI',tw:tw('BALANÇO POR FAIXAS · R$ MI'),s:0,n:0,hot:[0]});
    g += L(34,50,'faixa',0,{c:'tmb'}) + ['ativo','passivo','líquido'].map((h,i)=>Rr([166,228,296][i],50,h,0,{c:'tmb'})).join('');
    g += ln(30,56,306,56,0);
    BK.forEach((b,i)=>{ const y = 71 + i * 15;
      g += L(34,y,b.nm,0,{c:'t1'}) + Rr(166,y,nf(b.A,0),0) + Rr(228,y,nf(b.L,0),0) + Rr(296,y,sg(R.net[i],0),0,{c:R.net[i]<0?'tmb':'tm'}); });
    g += ln(30,171,306,171,0);
    g += L(34,186,'total',0,{c:'tmb'}) + Rr(166,186,nf(R.A,0),0,{c:'tmb'}) + Rr(228,186,nf(R.L,0),0,{c:'tmb'}) + Rr(296,186,sg(R.A-R.L,0),0,{c:'tmb'});
    g += L(34,206,`líquido = ativo − passivo; o Nível I (${nf(T1,0)}) não é passivo`,0,{c:'t2',size:9.5});
    g += D.edge([[318,116],[330,116]],{s:1,n:1,flow:false});
    g += B(18,18,0);
    /* ---------- 2. curva base e VP ---------- */
    g += D.plate({x:330,y:18,w:300,h:200,label:'CURVA BASE E VALOR PRESENTE',tw:tw('CURVA BASE E VALOR PRESENTE'),s:1,n:1,hot:[1]});
    g += L(346,50,'faixa',1,{c:'tmb'}) + ['t (anos)','FD','VP'].map((h,i)=>Rr([476,538,610][i],50,h,1,{c:'tmb'})).join('');
    g += ln(342,56,618,56,1);
    BK.forEach((b,i)=>{ const y = 71 + i * 15;
      g += L(346,y,b.nm,1,{c:'t1'}) + Rr(476,y,String(b.t).replace('.',','),1) + Rr(538,y,nf(R.df[i],4),1) + Rr(610,y,sg(R.pv[i],1),1,{c:R.pv[i]<0?'tmb':'tm'}); });
    g += ln(342,171,618,171,1);
    g += L(346,186,'EVE base = Σ VP',1,{c:'tmb'}) + Rr(610,186,nf(R.base,1),1,{c:'tmb'});
    g += L(346,206,`FD = e^(−z·t), z = ${nf(Z*100,0)}% a.a. (curva plana, ilustrativa)`,1,{c:'t2',size:9.5});
    g += D.edge([[630,116],[644,116]],{s:2,n:2,flow:false});
    g += B(330,18,1);
    /* ---------- 3. seis choques ---------- */
    g += D.plate({x:644,y:18,w:300,h:200,label:'SEIS CHOQUES · PB × PRAZO',tw:tw('SEIS CHOQUES · PB × PRAZO'),s:2,n:2,hot:[2]});
    const px = t => 676 + t * 25, py = v => 108 - v * .115;
    g += ln(672,py(0),930,py(0),2) + ln(676,56,676,160,2);
    [[400,'+400'],[0,'0'],[-400,'−400']].forEach(([v,lb])=>{ g += Rr(670,py(v)+3,lb,2,{c:'t2',size:9}); });
    [0,5,10].forEach(t=>{ g += T(px(t),173,t+(t===10?' anos':''),2,{c:'t2',size:9}); });
    SC.forEach(s=>{ const pts = []; for (let t = 0; t <= 10; t += .5) pts.push(`${px(t).toFixed(1)},${py(shock(s.k,t)).toFixed(1)}`);
      g += `<polyline points="${pts.join(' ')}" fill="none" stroke="${HUE[s.col]}" stroke-width="2" ${D.dat({s:2,n:2,hot:[2]})}/>`; });
    SC.forEach((s,i)=>{ const x = 660 + (i % 3) * 94, y = 190 + Math.floor(i / 3) * 15; g += rc(x,y-8,10,8,2,HUE[s.col],.9,[]) + L(x+14,y,s.nm,2,{c:'t1',size:9.5}); });
    g += D.edge([[794,218],[794,226],[168,226],[168,234]],{s:3,n:3});
    g += B(644,18,2);
    /* ---------- 4. reprecificação sob paralelo ↑ ---------- */
    g += D.plate({x:18,y:234,w:300,h:196,label:'ΔVP POR FAIXA · PARALELO +400',tw:tw('ΔVP POR FAIXA · PARALELO +400'),s:3,n:3,hot:[3]});
    const vx = i => 38 + i * 39, vz = 306, vs = 28 / Math.max(...R.dpv.map(Math.abs));
    g += ln(30,vz,306,vz,3);
    R.dpv.forEach((v,i)=>{ const h = Math.abs(v) * vs;
      g += rc(vx(i)+4,v>=0?vz-h:vz,26,Math.max(h,1),3,v>=0?HUE[5]:HUE[4],.85) + T(vx(i)+17,v>=0?vz-h-4:vz+h+11,sg(v,1),3,{size:9}) + T(vx(i)+17,358,b2(i),3,{c:'t2',size:9}); });
    function b2(i){ return BK[i].nm.replace(' a ','-').replace('até ','≤'); }
    g += L(34,262,'ΔVP_k = P_k·(e^(−(z+4%)t) − e^(−zt))',3,{c:'t2',size:9.5});
    g += D.box({x:34,y:372,w:268,h:48,t:'ΔEVE = '+sg(R.d[0],1),sub:'soma das faixas · paralelo ↑',s:3,n:3,badge:false,c:'gold',fs:14,fs2:10});
    g += D.edge([[318,332],[330,332]],{s:4,n:4,flow:false});
    g += B(18,234,3);
    /* ---------- 5. ΔEVE dos 6 cenários ---------- */
    g += D.plate({x:330,y:234,w:300,h:196,label:'ΔEVE · SEIS CENÁRIOS',tw:tw('ΔEVE · SEIS CENÁRIOS'),s:4,n:4,hot:[4]});
    const ex0 = 506, es = 3.4;
    g += ln(ex0,262,ex0,368,4);
    SC.forEach((s,i)=>{ const y = 276 + i * 17, v = R.d[i], w = Math.abs(v) * es, hl = i === R.wi;
      g += L(346,y+3,s.nm,4,{c:hl?'tmb':'t1',size:10}) + rc(v>=0?ex0:ex0-w,y-6,w,11,4,v>=0?HUE[5]:HUE[4],.85) + Rr(612,y+3,sg(v,1),4,{c:hl?'tmb':'tm'}); });
    g += D.box({x:346,y:372,w:268,h:48,t:'pior: '+W.nm+' '+sg(R.worst,1),sub:`EVE base ${nf(R.base,1)} · Nível I ${nf(T1,0)}`,s:4,n:4,badge:false,c:'gold',fs:14,fs2:10});
    g += D.edge([[630,332],[644,332]],{s:5,n:5,flow:false});
    g += B(330,234,4);
    /* ---------- 6. teste de outlier ---------- */
    g += D.plate({x:644,y:234,w:300,h:196,label:'OUTLIER · 15% DO NÍVEL I',tw:tw('OUTLIER · 15% DO NÍVEL I'),s:5,n:5,hot:[5]});
    g += L(660,266,'Nível I (capital)',5,{c:'t1'}) + Rr(928,266,nf(T1,1),5) + L(660,282,'pior perda de EVE',5,{c:'t1'}) + Rr(928,282,nf(-R.worst,1),5);
    g += ln(658,290,930,290,5);
    const ox = v => 670 + v * 1000;
    g += rc(ox(0),306,R.ratio*1000,18,5,HUE[4],.85) + T(ox(0)+30,318,pc(R.ratio),5,{c:'tmb',size:10.5});
    g += ln(ox(LIM),298,ox(LIM),332,5,'3 3','#222') + L(ox(LIM)+5,336,'limite 15%',5,{c:'t2',size:9});
    [0,.05,.10,.15,.20,.25].forEach(v=>{ g += T(ox(v),346,pc(v,0),5,{c:'t2',size:9}); });
    g += D.box({x:660,y:372,w:268,h:48,t:(R.ratio>LIM?'outlier: ':'dentro: ')+pc(R.ratio)+(R.ratio>LIM?' > 15%':' ≤ 15%'),sub:'|ΔEVE| do pior cenário / Nível I',s:5,n:5,badge:false,c:'gold',fs:14,fs2:10});
    g += D.edge([[794,430],[794,438],[324,438],[324,446]],{s:6,n:6});
    g += B(644,234,5);
    /* ---------- 7. mitigação ---------- */
    g += D.plate({x:18,y:446,w:612,h:144,label:'MITIGAÇÃO · ALONGAR CAPTAÇÃO',tw:tw('MITIGAÇÃO · ALONGAR CAPTAÇÃO'),s:6,n:6,hot:[6]});
    const c7 = [34,330,430,530];
    g += ['antes','depois','variação'].map((h,i)=>T(c7[i+1],476,h,6,{c:'tmb',size:10})).join('');
    g += ln(30,482,614,482,6);
    [['EVE base (R$ mi)',R.base,H.base,1],['pior ΔEVE: paralelo ↑ (R$ mi)',R.worst,H.worst,1],['perda / Nível I',R.ratio,H.ratio,2]].forEach(([nm,a,b,k],i)=>{ const y = 498 + i * 16, hl = i === 2, f = v => k === 2 ? pc(v) : nf(v,1);
      if (hl) g += rc(28,y-12,590,16,6,HUE[6],.14);
      g += L(c7[0],y,nm,6,{c:hl?'tmb':'t1'}) + T(c7[1],y,f(a),6,{c:hl?'tmb':'tm'}) + T(c7[2],y,f(b),6,{c:hl?'tmb':'tm'}) + T(c7[3],y,k===2?sg((b-a)*100,1)+' p.p.':sg(b-a,1),6,{c:hl?'tmb':'t2'}); });
    g += ln(30,538,614,538,6);
    g += L(34,553,`troca ${nf(HEDGE,0)} de captação até 3m por LF de 3 a 5a: líquido até 3m ${sg(R.net[0],0)} → ${sg(H.net[0],0)}; 3 a 5a ${sg(R.net[4],0)} → ${sg(H.net[4],0)}`,6,{c:'t1'});
    g += L(34,569,`o paralelo ↑ só fica acima de 15% do Nível I a partir de ${nf(X0,0)} pb (antes) e ${nf(X1,0)} pb (depois)`,6,{c:'t1'});
    g += L(34,583,'repricing simplificado; o balanço real tem opções embutidas (pré-pagamento, resgate)',6,{c:'t2',size:9.5});
    g += B(18,446,6);
    /* ---------- legenda ---------- */
    g += D.plate({x:644,y:446,w:300,h:144,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    g += L(660,478,'EVE  valor econômico do capital',0,{c:'t2'}) + L(660,494,'VP  valor presente da posição líquida',0,{c:'t2'}) + L(660,510,'FD  fator de desconto e^(−z·t)',0,{c:'t2'}) + L(660,526,'choques ilustrativos: 400 / 500 / 300 pb',0,{c:'t2'});
    g += rc(660,536,14,10,0,HUE[4],.85,[]) + L(680,545,'perda de EVE',0,{c:'t2',size:10}) + rc(752,536,14,10,0,HUE[5],.85,[]) + L(772,545,'ganho de EVE',0,{c:'t2',size:10});
    g += L(660,570,'Balanço ilustrativo; Banco fictício.',0,{c:'t2',size:10}) + L(660,583,'Valores em R$ milhões.',0,{c:'t2',size:10});
    return g;
  },
  steps:[
    {t:'Balanço por faixas', d:'$P_k=A_k-L_k$', cap:`O IRRBB mede o risco de taxa da carteira bancária. O Banco distribui ativos (R$ ${nf(R.A,0)} mi) e passivos (${nf(R.L,0)}) por faixa de reprecificação e calcula a posição líquida P_k: ${sg(R.net[0],0)} até 3 meses, ${sg(R.net[4],0)} entre 3 e 5 anos. Passivo curto financiando ativo longo, o Nível I de ${nf(T1,0)} fecha a diferença de ${sg(R.A-R.L,0)}.`,
      sym:[['A_k,\\,L_k','ativos e passivos que reprecificam na faixa k'],['P_k','posição líquida da faixa (R$ mi)']], ex:`P_1=${tx(BK[0].A,0)}-${tx(BK[0].L,0)}=${tx(R.net[0],0)};\\ \\sum P_k=${tx(R.A-R.L,0)}`},
    {t:'Curva e VP', d:'$EVE=\\sum P_k\\,e^{-zt_k}$', cap:`Cada faixa é descontada no seu ponto médio t_k, com curva base plana de ${nf(Z*100,0)}% a.a. contínuos (ilustrativa): FD = e^(−z·t). O valor econômico do capital (EVE) é a soma dos VPs: <b>R$ ${nf(R.base,1)} mi</b>. As faixas curtas, de posição negativa, valem pouco; as longas, de posição positiva, pesam menos pelo desconto.`,
      sym:[['EVE','economic value of equity: valor presente das posições líquidas'],['z','taxa base (11%)'],['t_k','ponto médio da faixa, em anos']], ex:`EVE=\\sum_k P_k\\,e^{-0{,}11\\,t_k}=${tx(R.base,1)}`},
    {t:'Seis choques', d:'$\\Delta R_s(t)$', cap:`O padrão do BCBS (2016) define seis cenários: paralelo para cima e para baixo, <b>steepener</b> (curto cai, longo sobe), <b>flattener</b> (curto sobe, longo cai) e curto para cima e para baixo. Os formatos são os do padrão; os tamanhos, ${RP}, ${RS} e ${RL} pb (paralelo, curto, longo), são <b>ilustrativos</b>. Os choques curtos decaem com e^(−t/4).`,
      sym:[['R_p,\\,R_c,\\,R_l','tamanhos do choque paralelo, curto e longo (pb)'],['e^{-t/4}','peso do choque curto, que some nos prazos longos']], ex:`\\Delta R_{curto}(1)=500\\,e^{-1/4}=${tx(500*Math.exp(-.25),0)}\\ \\text{pb};\\ \\Delta R_{paral}=\\pm${RP}\\ \\text{pb}`},
    {t:'Reprecificar', d:'$\\Delta VP_k$ no paralelo ↑', cap:`No paralelo de +${RP} pb a taxa de cada faixa vai a z + 4%, e a posição é revalorizada. As posições curtas (passivo) ganham pouco em VP; as longas (ativo prefixado de 3 a 10 anos) perdem muito: ${sg(R.dpv[4],1)} na faixa de 3 a 5 anos. O ΔEVE do cenário é a soma das sete faixas: <b>${sg(R.d[0],1)}</b>.`,
      sym:[['\\Delta VP_k','variação do valor presente da faixa k'],['\\Delta EVE_s','soma dos \\Delta VP_k no cenário s']], ex:`\\Delta VP_5=${tx(R.net[4],0)}\\,(e^{-0{,}15\\times4}-e^{-0{,}11\\times4})=${tx(R.dpv[4],1)};\\ \\Delta EVE=${tx(R.d[0],1)}`},
    {t:'ΔEVE dos cenários', d:'$\\Delta EVE_s$ em 6 cenários', cap:`Repetindo para os seis choques: ${SC.map((s,i)=>s.nm+' '+sg(R.d[i],1)).join('; ')}. O banco é <b>sensível a alta de juros</b>: ativo longo prefixado e passivo curto. O pior cenário é o <b>${W.nm}</b>, com perda de R$ ${nf(-R.worst,1)} mi; os de queda dão ganho.`,
      sym:[['\\Delta EVE_s','variação do EVE no cenário s (R$ mi)']], ex:`\\min_s\\Delta EVE_s=${tx(R.worst,1)}\\ (\\text{${W.nm}})`, ms:5200},
    {t:'Teste de outlier', d:'$\\frac{-\\Delta EVE}{T_1}>15\\%$', cap:`O supervisor compara a pior perda de EVE com o capital Nível I: ${nf(-R.worst,1)} / ${nf(T1,0)} = <b>${pc(R.ratio)}</b>, acima do limite de 15% do padrão do BCBS. O Banco é <b>outlier</b>: precisa explicar a exposição e, a critério do supervisor, reduzi-la ou reforçar capital. O BCB trata o IRRBB na Circular 3.876.`,
      sym:[['T_1','capital Nível I'],['15\\%','limite do teste de outlier sobre o Nível I']], ex:`\\dfrac{${tx(-R.worst,1)}}{${tx(T1,0)}}=${tx(R.ratio*100,1)}\\%\\ >\\ 15\\%`, ms:5200},
    {t:'Mitigação', d:'$\\Delta EVE$ após alongar', cap:`A alavanca é encurtar o descasamento: o Banco troca R$ ${nf(HEDGE,0)} mi de captação de até 3 meses por LF de 3 a 5 anos. O pior ΔEVE cai de ${nf(R.worst,1)} para <b>${nf(H.worst,1)}</b>, ou ${pc(H.ratio)} do Nível I, abaixo do limite. O custo é o prêmio de prazo da LF sobre a captação curta, que reduz a margem financeira (a medir no ΔNII).`,
      sym:[['\\text{LF}','letra financeira: captação de prazo longo']], ex:`\\dfrac{${tx(-H.worst,1)}}{${tx(T1,0)}}=${tx(H.ratio*100,1)}\\%\\ <\\ 15\\%`, ms:5400}
  ],
  fm:[
    {n:1, hot:[0,1], tex:'EVE=\\sum_k (A_k-L_k)\\,e^{-z\\,t_k}', lbl:'valor econômico do capital: VP das posições líquidas por faixa'},
    {n:2, tex:'\\Delta R_c=\\pm R_c\\,e^{-t/4},\\quad \\Delta R_l=R_l\\,(1-e^{-t/4}),\\quad \\Delta R_p=\\pm R_p', lbl:'choques curto, longo e paralelo (R_c, R_l, R_p ilustrativos)'},
    {n:2, tex:'\\Delta R_{ste}=-0{,}65\\,|\\Delta R_c|+0{,}90\\,|\\Delta R_l|', lbl:'steepener'},
    {n:2, tex:'\\Delta R_{fla}=0{,}80\\,|\\Delta R_c|-0{,}60\\,|\\Delta R_l|', lbl:'flattener'},
    {n:3, tex:'\\Delta VP_k=P_k\\big(e^{-(z+\\Delta R(t_k))\\,t_k}-e^{-z\\,t_k}\\big)', lbl:'revalorização de cada faixa sob o choque'},
    {n:4, tex:'\\Delta EVE_s=\\sum_k \\Delta VP_k', lbl:'variação do EVE em cada cenário s'},
    {n:5, hot:[5,6], tex:'\\dfrac{\\max_s(-\\Delta EVE_s)}{T_1}>15\\%\\;\\Rightarrow\\;\\text{outlier}', lbl:'teste de outlier contra o Nível I'}
  ],
  charts:[
    {name:'Choques por prazo', prov:'calc', note:`<b>Cálculo exato</b> das formas do padrão do BCBS (2016), com tamanhos <b>ilustrativos</b> (paralelo ${RP}, curto ${RS}, longo ${RL} pb). Curto decai com e^(−t/4), longo cresce com 1 − e^(−t/4); steepener e flattener combinam os dois.`,
      fn: api => { const ts = []; for (let t = 0; t <= 10; t += .5) ts.push(t);
        return DL.C.lines({series:SC.map(s=>({name:s.nm, pts:ts.map(t=>[t, shock(s.k,t)]), col:HUE[s.col], w:2})),
          xmin:0, xmax:10, ymin:-450, ymax:450, xt:[0,2,4,6,8,10], yt:[-400,-200,0,200,400], xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>sg(v,0)+' pb', xl:'prazo (anos)', yl:'choque (pb)'})(api); }},
    {name:'ΔEVE × choque paralelo', prov:'calc', note:`<b>Cálculo exato</b> do ΔEVE sob choques paralelos de 0 a +600 pb. Tracejado: −15% do Nível I (R$ ${nf(-LIM*T1,1)} mi), cruzado em ${nf(X0,0)} pb antes e ${nf(X1,0)} pb depois de alongar R$ ${nf(HEDGE,0)} mi.`,
      fn: api => { const xs = []; for (let x = 0; x <= 600; x += 25) xs.push(x);
        return DL.C.lines({series:[{name:'antes', pts:xs.map(x=>[x, R.par(x)]), col:DL.SER[4], w:2.2},{name:'depois', pts:xs.map(x=>[x, H.par(x)]), col:DL.SER[0], w:2.2},{name:'limite −15% do Nível I', pts:[[0,-LIM*T1],[600,-LIM*T1]], col:'#8a96a3', dash:[5,4], w:1.3}],
          xmin:0, xmax:600, ymin:-32, ymax:4, xt:[0,100,200,300,400,500,600], yt:[-30,-20,-10,0], xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>nf(v,1), xl:'choque paralelo (pb)', yl:'ΔEVE (R$ mi)',
          points:[{x:RP, y:R.d[0], col:DL.SER[4], label:nf(R.d[0],1), dx:-8, dy:16, align:'right'},{x:RP, y:H.d[0], col:DL.SER[0], label:nf(H.d[0],1), dx:8, dy:-8}]})(api); }}
  ],
  cards:{
    oque:'Teste padronizado do BCBS para o risco de taxa de juros na carteira bancária: seis choques de curva reprecificam o balanço por faixas e medem a variação do valor econômico do capital (ΔEVE), comparada ao capital Nível I.',
    intuicao:'Quem financia ativo longo e prefixado com passivo curto perde valor quando os juros sobem: o ativo vale menos e a captação sai mais cara. O teste mede quanto, frente ao capital.',
    quando:'Supervisão e gestão de ALM: limite interno de ΔEVE e ΔNII, divulgação regulatória (Pilar 3), decisão de hedge e de prazo de captação, com o pior de seis cenários e não só o paralelo.',
    limite:'Exemplo com sete faixas, curva plana, sem cupons, sem opcionalidade (pré-pagamento, resgate de depósitos) e sem modelo de depósitos sem vencimento; os tamanhos dos choques são ilustrativos. O padrão real usa mais faixas, curvas por moeda e spreads, e o ΔNII acompanha o ΔEVE.',
    custo:'Moderado: exige fluxos de caixa de reprecificação por produto, premissas comportamentais para depósitos à vista e pré-pagamento, e curvas por moeda. O cálculo do ΔEVE por cenário é uma soma de valores presentes.'
  },
  refs:[
    {k:'read', t:'Basel Committee on Banking Supervision (2016). Interest Rate Risk in the Banking Book. Standards, d368. Bank for International Settlements.'},
    {k:'read', t:'Banco Central do Brasil (2018). Circular nº 3.876 (IRRBB).'}
  ],
  books:[['choudhry','Gestão de ativos e passivos, gap de taxa e valor econômico do capital'],['bessis','Risco de taxa de juros na carteira bancária']]
});
})();
