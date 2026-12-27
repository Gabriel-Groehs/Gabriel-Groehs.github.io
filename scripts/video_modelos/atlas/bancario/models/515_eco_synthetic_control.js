/* Controle sintético — Abadie & Gardeazabal (2003); Abadie, Diamond & Hainmueller (2010). Diagrama: matriz
   pré-tratamento (tratado + 12 doadores), pesos no simplex, ajuste de preditores com V, contrafactual, efeito e
   placebos no espaço. Números de uma simulação (modelo de fatores) resolvida ao carregar: pesos por gradiente
   projetado acelerado (FISTA) no simplex e 12 placebos. */
(function(){
const rng = s => { let x = s>>>0; return ()=>{ x = (x*1664525 + 1013904223)>>>0; return x/4294967296; }; };
const gs = r => Math.sqrt(-2*Math.log(r()+1e-12))*Math.cos(2*Math.PI*r());
const nf = (v, d=1) => v.toFixed(d).replace('.', ',').replace('-', '−');
const tx = (v, d=2) => v.toFixed(d).replace('.', '{,}');
const J = 12, T = 40, T0 = 28, NM = 'ABCDEFGHIJKL'.split('');
function proj(v){ const u = v.slice().sort((a,b)=>b-a); let c = 0, th = 0; for (let i=0;i<u.length;i++){ c += u[i]; const t = (c-1)/(i+1); if (u[i]-t > 0) th = t; } return v.map(x=>Math.max(0, x-th)); }
/* min ||a - B w||² no simplex (FISTA); B: linhas = preditores, colunas = doadores */
function fitW(a, B){
  const m = B[0].length, G = Array.from({length:m},(_,i)=>Array.from({length:m},(_,j)=>B.reduce((s,r)=>s+r[i]*r[j],0)));
  const c = Array.from({length:m},(_,i)=>B.reduce((s,r,k)=>s+r[i]*a[k],0));
  let v = Array(m).fill(1/m); for (let it=0; it<60; it++){ const u = G.map(r=>r.reduce((s,x,j)=>s+x*v[j],0)); const nn = Math.hypot(...u); v = u.map(x=>x/nn); }
  const Lp = G.map(r=>r.reduce((s,x,j)=>s+x*v[j],0)).reduce((s,x,i)=>s+x*v[i],0);
  let w = Array(m).fill(1/m), y = w.slice(), tk = 1;
  for (let it=0; it<4000; it++){
    const g = G.map((r,i)=>r.reduce((s,x,j)=>s+x*y[j],0) - c[i]);
    const wn = proj(y.map((x,i)=>x - g[i]/Lp)), tn = (1+Math.sqrt(1+4*tk*tk))/2;
    y = wn.map((x,i)=>x + (tk-1)/tn*(x-w[i])); w = wn; tk = tn;
  }
  return w;
}
const S = (()=>{
  const r = rng(77);
  const f1 = Array.from({length:T},(_,t)=>.6*Math.sin(t/5) + .015*t), f2 = Array.from({length:T},(_,t)=>t>12 && t<26 ? Math.sin((t-12)/14*Math.PI) : 0);
  const D = Array.from({length:J},()=>({a:3.4+1.6*r(), l1:.3+1.4*r(), l2:.2+1.6*r()}));
  D.forEach(d=>{ d.y = f1.map((v,t)=>d.a + d.l1*v + d.l2*f2[t] + .06*gs(r)); d.x = [6 + 4*(d.l2-1) + .3*gs(r), 3.1 - .6*(d.l1-1) + .1*gs(r), 48 + 9*(d.a-4.2) + gs(r)]; });
  const wt = [0,0,.45,0,0,.31,0,.24,0,0,0,0];
  const eff = t => t < T0 ? 0 : -.9*(1-Math.exp(-(t-T0+1)/3));
  const tr = {y: f1.map((v,t)=>D.reduce((s,d,j)=>s+wt[j]*d.y[t],0) + .05*gs(r) + eff(t)), x:[0,1,2].map(k=>D.reduce((s,d,j)=>s+wt[j]*d.x[k],0))};
  /* preditores: 28 trimestres pré (v = 1) + 3 covariáveis padronizadas (v = 3) */
  const sdx = [0,1,2].map(k=>{ const m = D.reduce((s,d)=>s+d.x[k],0)/J; return Math.sqrt(D.reduce((s,d)=>s+(d.x[k]-m)**2,0)/J); });
  const pred = (u, pool) => { const a = [], B = [];
    for (let t=0;t<T0;t++){ a.push(u.y[t]); B.push(pool.map(d=>d.y[t])); }
    for (let k=0;k<3;k++){ a.push(Math.sqrt(3)*u.x[k]/sdx[k]); B.push(pool.map(d=>Math.sqrt(3)*d.x[k]/sdx[k])); }
    return [a, B]; };
  const synth = (u, pool) => { const [a,B] = pred(u, pool), w = fitW(a, B); const s = Array.from({length:T},(_,t)=>pool.reduce((q,d,j)=>q+w[j]*d.y[t],0));
    const gap = u.y.map((v,t)=>v-s[t]), rm = (a0,a1)=>Math.sqrt(gap.slice(a0,a1).reduce((q,g)=>q+g*g,0)/(a1-a0));
    return {w, s, gap, pre:rm(0,T0), post:rm(T0,T), ratio:rm(T0,T)/rm(0,T0)}; };
  const main = synth(tr, D);
  const plac = D.map((d,j)=>synth(d, D.filter((_,k)=>k!==j)));
  const rank = 1 + plac.filter(p=>p.ratio >= main.ratio).length;
  const xs = [0,1,2].map(k=>D.reduce((s,d,j)=>s+main.w[j]*d.x[k],0)), xa = [0,1,2].map(k=>D.reduce((s,d)=>s+d.x[k],0)/J);
  const avgY = Array.from({length:T},(_,t)=>D.reduce((s,d)=>s+d.y[t],0)/J);
  const preM = u => u.slice(0,T0).reduce((s,v)=>s+v,0)/T0;
  return {D, tr, main, plac, rank, xs, xa, avgY, preM, effEnd:main.gap.slice(T-4).reduce((s,v)=>s+v,0)/4};
})();
const W = S.main.w, TOP = W.map((w,j)=>[w,j]).filter(p=>p[0]>.005).sort((a,b)=>b[0]-a[0]);
const PVAL = S.rank/(J+1);

DL.model({
  id:'synthetic_control', name:'Controle Sintético', full:'Synthetic Control Method: contrafactual por média convexa de doadores', year:2003,
  authors:'Alberto Abadie & Javier Gardeazabal', venue:'American Economic Review 93(1)',
  fam:'eco', tipo:'sup', apps:['ts'],
  summary:'Quando só um estado adota uma política, não há grupo de controle pronto. O controle sintético monta um: uma média ponderada de estados não tratados que reproduz a trajetória do tratado antes da política.',
  diaTitle:'matriz de doadores, pesos no simplex, ajuste pré, contrafactual, efeito e placebos',
  vb:'0 0 960 476',
  legend:['box','edge'],
  diagram: D => {
    const sub = t => t*2+1, mn = Math.min(...S.D.map(d=>Math.min(...d.y.slice(0,T0)))), mx = Math.max(...S.D.map(d=>Math.max(...d.y.slice(0,T0))));
    const nv = v => (v-mn)/(mx-mn);
    const grid = `${D.grid({x:70,y:66,rows:1,cols:14,cell:13,gap:1.5,vals:(i,j)=>nv(S.tr.y[sub(j)]),s:0,n:0,hot:[0,3]})}
      ${D.grid({x:70,y:96,rows:12,cols:14,cell:13,gap:1.5,vals:(i,j)=>nv(S.D[i].y[sub(j)]),s:0,n:0,hot:[0],badge:false})}`;
    const rowl = NM.map((c,i)=>D.txt(62,96+i*14.5+10.5,c,{c:'tm',a:'end',s:0,n:0,size:10.5})).join('');
    const bars = NM.map((c,j)=>{ const y = 60+j*18.5, w = Math.max(1.5, W[j]*300);
      return D.txt(356,y+9,c,{c:'tmb',a:'end',s:1,n:1,size:11})
        + `<rect class="grx" x="364" y="${y}" width="${w.toFixed(1)}" height="11" rx="2" fill="var(--bc)" fill-opacity="${W[j]>.005?.92:.3}" ${D.dat({s:1,n:1,hot:W[j]>.005?[1,3]:[1],style:`transition-delay:${j*40}ms`})}/>`
        + (W[j]>.005 ? D.txt(370+w,y+10,nf(W[j],2),{c:'tmb',a:'start',s:1,n:1,hot:[1],size:11}) : D.txt(370+w,y+10,'0',{c:'tm',a:'start',s:1,n:1,size:10})); }).join('');
    /* série temporal */
    const all = S.tr.y.concat(S.main.s), lo = Math.min(...all)-.15, hi = Math.max(...all)+.15;
    const PX = t => 626 + t*300/(T-1), PY = v => 266 - (v-lo)/(hi-lo)*186;
    const path = a => 'M'+a.map((v,t)=>`${PX(t).toFixed(1)} ${PY(v).toFixed(1)}`).join(' L');
    const gapP = 'M'+S.tr.y.slice(T0-1).map((v,i)=>`${PX(T0-1+i).toFixed(1)} ${PY(v).toFixed(1)}`).join(' L')+' L'+S.main.s.slice(T0-1).map((v,i)=>[PX(T0-1+i).toFixed(1), PY(v).toFixed(1)]).reverse().map(p=>p.join(' ')).join(' L')+' Z';
    const ticks = [Math.ceil(lo*2)/2, Math.floor(hi*2)/2].concat(Math.abs(Math.floor(hi*2)/2-Math.ceil(lo*2)/2)>1.2 ? [(Math.ceil(lo*2)/2+Math.floor(hi*2)/2)/2] : []);
    /* placebos */
    const gl = Math.max(...S.plac.concat([S.main]).map(p=>Math.max(...p.gap.map(Math.abs))));
    const GY = g => 392 - g/gl*48;
    const gpath = g => 'M'+g.map((v,t)=>`${PX(t).toFixed(1)} ${GY(v).toFixed(1)}`).join(' L');
    const preds = [['inadimplência pré (%)', S.preM(S.tr.y), S.preM(S.main.s), S.preM(S.avgY), 2],['desemprego (%)', S.tr.x[0], S.xs[0], S.xa[0], 1],['renda média (R$ mil)', S.tr.x[1], S.xs[1], S.xa[1], 2],['crédito / PIB (%)', S.tr.x[2], S.xs[2], S.xa[2], 1]];
    return `
    ${D.plate({x:18,y:30,w:300,h:270,label:'MATRIZ PRÉ-TRATAMENTO',s:0,n:0,hot:[0]})}
    ${D.txt(62,77,'Y₁',{c:'tmb',a:'end',s:0,n:0,hot:[0],size:12})}
    ${grid}${rowl}
    ${D.txt(176,288,'12 doadores × 28 trimestres (pré)',{c:'tm',s:0,n:0,size:10.5})}
    <!-- pesos -->
    ${D.plate({x:336,y:30,w:236,h:270,label:'PESOS W · SIMPLEX',s:1,n:1,hot:[1]})}
    ${bars}
    ${D.txt(454,288,'w ≥ 0  ·  Σ w = 1',{c:'tmb',s:1,n:1,hot:[1],size:12})}
    <!-- preditores -->
    ${D.plate({x:18,y:318,w:554,h:144,label:'AJUSTE DOS PREDITORES · MATRIZ V',s:2,n:2,hot:[2]})}
    ${D.txt(34,350,'preditor',{c:'tmb',a:'start',s:2,n:2,size:11.5})}${D.txt(300,350,'tratado',{c:'tmb',s:2,n:2,hot:[2],size:11.5})}${D.txt(390,350,'sintético',{c:'tmb',s:2,n:2,hot:[2],size:11.5})}${D.txt(492,350,'média simples',{c:'tmb',s:2,n:2,size:11.5})}
    ${D.edge([[30,358],[560,358]],{s:2,n:2,noarrow:true,flow:false})}
    ${preds.map((p,i)=>D.txt(34,378+i*22,p[0],{c:'t2',a:'start',s:2,n:2,size:11.5})+D.txt(300,378+i*22,nf(p[1],p[4]),{c:'tm',s:2,n:2,size:11.5})+D.txt(390,378+i*22,nf(p[2],p[4]),{c:'tmb',s:2,n:2,hot:[2],size:11.5})+D.txt(492,378+i*22,nf(p[3],p[4]),{c:'tm',s:2,n:2,size:11.5})).join('')}
    <!-- tratado × sintético -->
    ${D.plate({x:590,y:30,w:352,h:270,label:'TRATADO × SINTÉTICO',s:3,n:3,hot:[3,4]})}
    ${D.edge([[626,266],[926,266]],{s:3,n:3,noarrow:true,flow:false,hot:[]})}
    ${ticks.map(v=>D.txt(620,PY(v)+4,nf(v,1)+'%',{c:'tm',a:'end',s:3,n:3,size:10.5})).join('')}
    ${D.edge([[PX(T0-.5),70],[PX(T0-.5),266]],{s:3,n:3,noarrow:true,flow:false,dash:true,hot:[]})}
    ${D.txt(PX(T0-.5)-6,66,'programa',{c:'tmb',a:'end',s:3,n:3,hot:[3],size:11})}
    ${D.txt(PX(0),284,'t = 1',{c:'tm',a:'start',s:3,n:3,size:10.5})}${D.txt(PX(T0-.5),284,'T₀ = 28',{c:'tm',s:3,n:3,size:10.5})}${D.txt(PX(T-1),284,'40',{c:'tm',a:'end',s:3,n:3,size:10.5})}
    <path d="${gapP}" fill="var(--bc)" fill-opacity=".28" ${D.dat({s:4,n:4})}/>
    ${D.curve(path(S.tr.y),{s:3,n:0,hot:[],w:2.6})}
    ${D.curve(path(S.main.s),{s:3,n:3,hot:[3],w:2.6,c:'dash'})}
    ${D.txt(PX(4),PY(S.tr.y[4])-14,'tratado',{c:'tmb',a:'start',s:3,n:3,size:11})}
    ${D.txt(PX(T-1),PY(S.main.s[T-1])-10,'sintético',{c:'tmb',a:'end',s:3,n:3,hot:[3],size:11})}
    ${D.txt(PX(T-1)-4,PY(S.tr.y[T-1])+22,'α̂ = '+nf(S.effEnd,2)+' p.p.',{c:'t1',a:'end',s:4,n:4,hot:[4],size:13})}
    <!-- placebos -->
    ${D.plate({x:590,y:318,w:352,h:144,label:'PLACEBOS NO ESPAÇO',s:5,n:5,hot:[5]})}
    ${D.edge([[626,392],[926,392]],{s:5,n:5,noarrow:true,flow:false,hot:[]})}
    ${D.edge([[PX(T0-.5),344],[PX(T0-.5),440]],{s:5,n:5,noarrow:true,flow:false,dash:true,hot:[]})}
    ${S.plac.map(p=>D.curve(gpath(p.gap),{s:5,n:5,hot:[],w:1,op:.4})).join('')}
    ${D.curve(gpath(S.main.gap),{s:5,n:0,hot:[],w:2.8})}
    ${D.txt(632,356,'lacuna Y − Ŷᴺ',{c:'tm',a:'start',s:5,n:5,size:10.5})}
    ${D.txt(926,452,'razão pós/pré: '+S.rank+'º de 13  →  p = '+nf(PVAL,3),{c:'t1',a:'end',s:5,n:5,hot:[5],size:12.5})}
    `;
  },
  steps:[
    {t:'Tratado e doadores', d:'$Y_{1t}$ e $Y_{jt}$', cap:'Um estado criou um programa de renegociação no trimestre 29; outros 12 estados (doadores) não. Antes do programa vemos a inadimplência de todos; depois, só o tratado carrega o efeito.',
      ex:'J=12\\text{ doadores},\\;\\;T_0=28\\text{ trimestres pré}'},
    {t:'Pesos convexos', d:'$w_j\\ge0,\\;\\sum w_j=1$', cap:`O sintético é uma média ponderada dos doadores, com pesos não negativos que somam 1. Não há extrapolação: só ${TOP.length} estados recebem peso, e os pesos mostram quem compõe o contrafactual.`,
      ex:TOP.slice(0,3).map(p=>`w_${NM[p[1]]}=${tx(p[0])}`).join(',\\;')},
    {t:'Ajuste pré', d:'$\\min_W\\|X_1-X_0W\\|_V$', cap:'Os pesos minimizam a distância entre preditores do tratado e do sintético antes do programa: inadimplência passada, desemprego, renda e crédito/PIB. A matriz V define quanto cada preditor pesa.',
      ex:`\\text{RMSPE}_{\\text{pré}}=${tx(S.main.pre,3)}\\text{ p.p.}`},
    {t:'Contrafactual', d:'$\\hat Y^N_{1t}=\\sum_j w_jY_{jt}$', cap:'Depois do trimestre 28 o sintético segue com os mesmos pesos e desenha a trajetória que o estado teria sem o programa. A aderência antes do tratamento é o que dá credibilidade a essa linha.',
      sym:[['\\hat Y^N_{1t}','tratado sem política'],['w_j^*','pesos fixados no pré']]},
    {t:'Efeito', d:'$\\hat\\alpha_{1t}=Y_{1t}-\\hat Y^N_{1t}$', cap:`O efeito em cada trimestre é a distância entre o estado e seu sintético. Um ano depois do programa a inadimplência está ${nf(Math.abs(S.effEnd),2)} p.p. abaixo do contrafactual, efeito que se acumula aos poucos.`,
      ex:`\\hat\\alpha_{1,40}=${tx(S.tr.y[T-1],2)}-${tx(S.main.s[T-1],2)}=${tx(S.tr.y[T-1]-S.main.s[T-1],2)}\\text{ p.p.}`},
    {t:'Placebos', d:'$p=\\text{posto}/(J+1)$', cap:`Repete-se o método fingindo que cada doador foi o tratado. A razão entre o erro pós e o erro pré do estado real fica em ${S.rank}º lugar entre 13, logo p = ${S.rank}/13: inferência por permutação, sem teoria assintótica.`,
      ex:`p=${S.rank}/13\\approx${tx(PVAL,3)}`}
  ],
  fm:[
    {n:0, tex:'Y_{1t}=Y^N_{1t}+\\alpha_{1t}D_{1t},\\quad D_{1t}=\\mathbf 1[t>T_0]', lbl:'resultado observado = sem programa + efeito após T₀'},
    {n:1, tex:'w_j\\ge0,\\qquad \\sum_{j=2}^{J+1}w_j=1', lbl:'pesos no simplex: combinação convexa dos doadores'},
    {n:2, tex:'W^*=\\arg\\min_{W}\\,(X_1-X_0W)^{\\top}V(X_1-X_0W)', lbl:'ajuste dos preditores antes do programa; V pondera cada preditor'},
    {n:3, tex:'\\hat Y^N_{1t}=\\sum_{j=2}^{J+1}w^*_jY_{jt}', lbl:'contrafactual sintético'},
    {n:4, tex:'\\hat\\alpha_{1t}=Y_{1t}-\\hat Y^N_{1t},\\qquad t>T_0', lbl:'efeito em cada trimestre após o programa'},
    {n:5, tex:'r_j=\\frac{\\text{RMSPE}^{\\text{pós}}_j}{\\text{RMSPE}^{\\text{pré}}_j},\\quad p=\\frac{\\#\\{j:r_j\\ge r_1\\}}{J+1}', lbl:'placebos no espaço: inferência por permutação'}
  ],
  charts:[
    {name:'Tratado × sintético', prov:'sim', note:`Simulação com modelo de fatores: 12 doadores e efeito verdadeiro que chega a −0,9 p.p.; pesos por gradiente projetado no simplex (FISTA) calculados no navegador. O sintético cola no tratado antes do programa; a média simples dos doadores, não.`,
      fn: api => { const all = S.tr.y.concat(S.main.s, S.avgY), lo = Math.floor(Math.min(...all)*2)/2, hi = Math.ceil(Math.max(...all)*2)/2;
        return DL.C.lines({xmin:1, xmax:T, ymin:lo, ymax:hi, xl:'trimestre', yl:'inadimplência (%)', xt:[1,8,16,24,28,32,40], yf:v=>api.nf(v,1)+'%', tf:v=>api.nf(v,2)+'%',
          marks:[{x:T0+.5, label:'programa'}], dur:2400,
          series:[{name:'estado tratado', pts:S.tr.y.map((v,t)=>[t+1,v]), col:DL.SER[0], w:2.6},{name:'controle sintético', pts:S.main.s.map((v,t)=>[t+1,v]), col:DL.SER[1], dash:[6,4], w:2.4},{name:'média simples dos doadores', pts:S.avgY.map((v,t)=>[t+1,v]), col:DL.SER[5], dash:[2,3], w:1.6}]})(api); }},
    {name:'Placebos', prov:'sim', note:`Lacuna tratado − sintético para o estado real (linha grossa) e para cada doador tratado como placebo (linhas finas), com os mesmos 11 a 12 estados de reserva. A razão RMSPE pós/pré do estado real é a ${S.rank}ª de 13 (p = ${nf(PVAL,3)}).`,
      fn: api => { const g = Math.ceil(Math.max(...S.plac.concat([S.main]).map(p=>Math.max(...p.gap.map(Math.abs))))*4)/4;
        return DL.C.lines({xmin:1, xmax:T, ymin:-g, ymax:g, xl:'trimestre', yl:'lacuna (p.p.)', xt:[1,8,16,24,28,32,40], yf:v=>api.nf(v,2).replace('-','−'), tf:v=>api.nf(v,2),
          marks:[{x:T0+.5, label:'programa'}], dur:2200,
          series:S.plac.map((p,j)=>({name:j===0?'doadores como placebo':'placebo '+NM[j], nolegend:j>0, pts:p.gap.map((v,t)=>[t+1,v]), col:'#8a96a3', w:1, alpha:.55})).concat([{name:'estado tratado', pts:S.main.gap.map((v,t)=>[t+1,v]), col:DL.SER[0], w:2.8}])})(api); }}
  ],
  cards:{
    oque:'Método de avaliação de políticas para uma (ou poucas) unidades tratadas: constrói o contrafactual como média ponderada de unidades não tratadas, com pesos escolhidos para reproduzir o período pré-tratamento.',
    intuicao:'Nenhum estado sozinho se parece com o tratado, mas uma mistura certa deles se parece. Se a mistura acompanhava o tratado antes, ela mostra o que teria acontecido depois.',
    quando:'Políticas regionais, mudanças regulatórias, programas estaduais de crédito, choques em uma praça ou cooperativa: poucas unidades tratadas, muitas não tratadas e uma série longa antes da intervenção.',
    limite:'Exige bom ajuste pré e doadores não contaminados pela política; não extrapola para fora do envelope dos doadores. Inferência por permutação tem poucos valores de p possíveis (múltiplos de 1/(J+1)).',
    custo:'Uma otimização quadrática com restrição de simplex (mais a escolha de V). Placebos repetem o ajuste J vezes; variantes: SDID, controle sintético aumentado e penalizado.'
  },
  refs:[
    {k:'paper', t:'Abadie, A.; Gardeazabal, J. (2003). The economic costs of conflict: a case study of the Basque Country. American Economic Review, 93(1), 113–132.', u:'https://doi.org/10.1257/000282803321455188'},
    {k:'paper', t:'Abadie, A.; Diamond, A.; Hainmueller, J. (2010). Synthetic control methods for comparative case studies: estimating the effect of California’s tobacco control program. Journal of the American Statistical Association, 105(490), 493–505.', u:'https://doi.org/10.1198/jasa.2009.ap08746'},
    {k:'read', t:'Abadie, A. (2021). Using synthetic controls: feasibility, data requirements, and methodological aspects. Journal of Economic Literature, 59(2), 391–425.', u:'https://doi.org/10.1257/jel.20191450'},
    {k:'soft', t:'Synth (R/Stata) e pysyncon (Python): estimação de pesos, placebos e gráficos de lacuna.', u:'https://cran.r-project.org/package=Synth'}
  ],
  books:[]
});
})();
