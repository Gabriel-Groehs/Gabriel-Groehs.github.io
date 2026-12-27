/* Pareamento por escore de propensão — Rosenbaum & Rubin (1983). Diagrama: tabela de covariáveis antes do
   pareamento, logit do escore, suporte comum, pareamento 1:1 com caliper, balanceamento (DPM) e ATT.
   Todos os números vêm de uma simulação de 3 000 clientes em atraso (oferta de renegociação), com logit
   estimado por Newton-Raphson e pareamento com reposição calculados ao carregar a página. */
(function(){
const rng = s => { let x = s>>>0; return ()=>{ x = (x*1664525 + 1013904223)>>>0; return x/4294967296; }; };
const gs = r => Math.sqrt(-2*Math.log(r()+1e-12))*Math.cos(2*Math.PI*r());
const sg = u => 1/(1+Math.exp(-u));
const nf = (v, d=1) => v.toFixed(d).replace('.', ',').replace('-', '−');
const tx = (v, d=1) => v.toFixed(d).replace('.', '{,}');
const sgn = (v, d=0) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(d).replace('.', ',');
function solve(A, b){
  const n = b.length, M = A.map((r,i)=>[...r, b[i]]);
  for (let c=0;c<n;c++){ let p = c; for (let r=c+1;r<n;r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; [M[c], M[p]] = [M[p], M[c]];
    for (let r=0;r<n;r++){ if (r===c) continue; const f = M[r][c]/M[c][c]; for (let k=c;k<=n;k++) M[r][k] -= f*M[c][k]; } }
  return M.map((r,i)=>r[n]/r[i]);
}
const CN = ['atraso (dias)','score','comprom. renda (%)','saldo (R$ mil)'], CS = ['atraso','score','comprom.','saldo'];
const S = (()=>{
  const r = rng(31), N = 3000, X = [], T = [], Y = [], P0 = [], P1 = [];
  for (let i=0;i<N;i++){
    const g1 = gs(r), g2 = gs(r), g3 = gs(r), g4 = gs(r);
    const atr = Math.max(0, 32 + 22*g1), sc = 600 - 25*g1 + 45*g2, cp = 32 + 8*g3 + 2*g1, sd = Math.exp(2.4 + .5*g4 + .1*g1);
    const t = r() < sg(-.9 + .045*(atr-32) - .012*(sc-600) + .07*(cp-32) + .35*(Math.log(sd)-2.4)) ? 1 : 0;
    const zy = .1 - .03*(atr-32) + .01*(sc-600) - .05*(cp-32), p0 = sg(zy), p1 = sg(zy + .45);
    X.push([atr, sc, cp, sd]); T.push(t); Y.push(r() < (t ? p1 : p0) ? 1 : 0); P0.push(p0); P1.push(p1);
  }
  const mu = [0,1,2,3].map(j=>X.reduce((a,x)=>a+x[j],0)/N), sdv = [0,1,2,3].map(j=>Math.sqrt(X.reduce((a,x)=>a+(x[j]-mu[j])**2,0)/N));
  const Z = X.map(x=>[1, ...x.map((v,j)=>(v-mu[j])/sdv[j])]);
  let g = [0,0,0,0,0], its = 0;
  for (; its<30; its++){
    const H = Array.from({length:5},()=>Array(5).fill(0)), U = Array(5).fill(0);
    Z.forEach((z,i)=>{ const p = sg(z.reduce((a,v,k)=>a+v*g[k],0)), w = p*(1-p); for (let a=0;a<5;a++){ U[a] += z[a]*(T[i]-p); for (let b=0;b<5;b++) H[a][b] += w*z[a]*z[b]; } });
    const d = solve(H, U); g = g.map((v,k)=>v+d[k]); if (Math.max(...d.map(Math.abs)) < 1e-10) break;
  }
  const L = Z.map(z=>z.reduce((a,v,k)=>a+v*g[k],0)), E = L.map(sg);
  const iT = [], iC = []; T.forEach((t,i)=>(t ? iT : iC).push(i));
  const mean = (I, f) => I.reduce((a,i)=>a+f(i),0)/I.length;
  const vari = (I, f) => { const m = mean(I,f); return I.reduce((a,i)=>a+(f(i)-m)**2,0)/(I.length-1); };
  const feats = [0,1,2,3].map(j=>i=>X[i][j]).concat([i=>L[i]]);
  const den = feats.map(f=>Math.sqrt((vari(iT,f)+vari(iC,f))/2));
  const smdB = feats.map((f,j)=>(mean(iT,f)-mean(iC,f))/den[j]);
  /* suporte comum (mín–máx) e pareamento 1:1 com reposição dentro do caliper */
  const eminC = Math.min(...iC.map(i=>E[i])), emaxC = Math.max(...iC.map(i=>E[i]));
  const sup = iT.filter(i=>E[i] >= eminC && E[i] <= emaxC);
  const sdL = Math.sqrt(vari(iT.concat(iC), i=>L[i])), cal = .2*sdL;
  const Cs = iC.slice().sort((a,b)=>L[a]-L[b]), CL = Cs.map(i=>L[i]);
  const pairs = [];
  sup.forEach(i=>{ let lo = 0, hi = CL.length-1; while (hi-lo>1){ const m = (lo+hi)>>1; if (CL[m] < L[i]) lo = m; else hi = m; }
    const j = Math.abs(CL[lo]-L[i]) <= Math.abs(CL[hi]-L[i]) ? lo : hi; if (Math.abs(CL[j]-L[i]) <= cal) pairs.push([i, Cs[j]]); });
  const mT = pairs.map(p=>p[0]), mC = pairs.map(p=>p[1]);
  const smdA = feats.map((f,j)=>(mean(mT,f)-mean(mC,f))/den[j]);
  const yT = mean(mT, i=>Y[i]), yC = mean(mC, i=>Y[i]);
  const hist = I => { const h = Array(10).fill(0); I.forEach(i=>h[Math.min(9, Math.floor(E[i]*10))]++); const m = Math.max(...h); return h.map(v=>v/m); };
  const ex = [1, ...[62, 555, 41, 16].map((v,j)=>(v-mu[j])/sdv[j])];
  return {N, nT:iT.length, nC:iC.length, nSup:sup.length, nPair:pairs.length, its, cal,
    mT1:[0,1,2,3].map(j=>mean(iT,i=>X[i][j])), mT0:[0,1,2,3].map(j=>mean(iC,i=>X[i][j])),
    yT1:mean(iT,i=>Y[i]), yT0:mean(iC,i=>Y[i]), smdB, smdA, yT, yC, att:yT-yC, attTrue:mean(mT,i=>P1[i]-P0[i]),
    hT:hist(iT), hC:hist(iC), eminC, emaxC, eEx:sg(ex.reduce((a,v,k)=>a+v*g[k],0))};
})();
const NAIVE = 100*(S.yT1 - S.yT0), ATT = 100*S.att, ATT0 = 100*S.attTrue, DROP = S.nT - S.nPair;
const fmtC = [v=>nf(v,0), v=>nf(v,0), v=>nf(v,0)+'%', v=>nf(v,1)];

DL.model({
  id:'propensity_score_matching', name:'Escore de Propensão', full:'Propensity Score Matching (PSM)', year:1983,
  authors:'Paul R. Rosenbaum & Donald B. Rubin', venue:'Biometrika 70(1)',
  fam:'eco', tipo:'sup', apps:['tab'],
  summary:'Para medir o efeito de uma renegociação sem experimento, cada renegociado é comparado a um não renegociado com a mesma probabilidade de receber a oferta: o escore de propensão.',
  diaTitle:'covariáveis, logit do escore, suporte comum, pareamento com caliper, balanceamento e ATT',
  vb:'0 0 960 476',
  legend:['box','op','edge'],
  diagram: D => {
    const rows = [88,110,132,154];
    const tab = CN.map((c,j)=>`${D.txt(30,rows[j],c,{c:'t2',a:'start',s:0,n:0,size:11.5})}${D.txt(200,rows[j],fmtC[j](S.mT1[j]),{c:'tm',s:0,n:0,size:11.5})}${D.txt(252,rows[j],fmtC[j](S.mT0[j]),{c:'tm',s:0,n:0,size:11.5})}${D.txt(306,rows[j],nf(S.smdB[j],2),{c:'tmb',a:'end',s:0,n:0,hot:[0],size:12})}`).join('');
    const hx = 630, hw = 290, bw = hw/10;
    const down = S.hC.map((v,i)=>`<rect x="${(hx+i*bw+1.5).toFixed(1)}" y="132" width="${(bw-3).toFixed(1)}" height="${Math.max(1,v*62).toFixed(1)}" rx="2" fill="var(--bc)" fill-opacity=".38" ${D.dat({s:2,n:2,style:`transition-delay:${i*50}ms`})}/>`).join('');
    const LX = l => 62 + (l+2.6)*58;
    const tr = [-1.2,-.6,-.2,.3,.7,1.1,1.8,2.6], ct = [-2.4,-1.9,-1.5,-1.1,-.7,-.45,-.1,.25,.9,1.3,2.0], mt = [3,4,6,7,8,9,10,null];
    const dots = ct.map(l=>`<circle cx="${LX(l).toFixed(1)}" cy="404" r="5" fill="var(--bc)" fill-opacity=".45" stroke="var(--bc)" stroke-width="1.2" ${D.dat({s:3,n:3})}/>`).join('')
      + tr.map((l,i)=>`<circle cx="${LX(l).toFixed(1)}" cy="300" r="6" fill="var(--bc)" fill-opacity=".95" ${D.dat({s:3,n:3,style:`transition-delay:${i*60}ms`})}/>`).join('')
      + tr.map((l,i)=>mt[i]==null ? '' : D.curve(`M${LX(l).toFixed(1)} 307 L${LX(ct[mt[i]]).toFixed(1)} 397`,{s:3,n:3,hot:[3],w:1.8})).join('');
    const bx0 = 528, bs = Math.min(140, 140/Math.max(...S.smdB.slice(0,4).map(Math.abs))), by = [298,334,370,406];
    const bal = [0,1,2,3].map(j=>{ const b = Math.abs(S.smdB[j]), a = Math.abs(S.smdA[j]);
      return `${D.txt(448,by[j]+4,CS[j],{c:'t2',a:'start',s:4,n:4,size:11.5})}`
        + `<rect class="grx" x="${bx0}" y="${by[j]-11}" width="${(b*bs).toFixed(1)}" height="10" rx="2" fill="var(--bc)" fill-opacity=".55" ${D.dat({s:4,n:0,hot:[]})}/>`
        + `<rect class="grx" x="${bx0}" y="${by[j]+2}" width="${Math.max(1.5,a*bs).toFixed(1)}" height="10" rx="2" fill="var(--bc)" fill-opacity=".95" ${D.dat({s:4,n:4})}/>`
        + D.txt(bx0+b*bs+5,by[j]-2,nf(b,2),{c:'tm',a:'start',s:4,n:4,size:10})
        + D.txt(bx0+Math.max(a*bs,.1*bs)+6,by[j]+11,nf(a,2),{c:'tmb',a:'start',s:4,n:4,hot:[4],size:10.5}); }).join('');
    return `
    ${D.plate({x:18,y:30,w:300,h:200,label:'ANTES · GRUPOS DIFERENTES',s:0,n:0,hot:[0]})}
    ${D.txt(30,64,'covariável',{c:'tmb',a:'start',s:0,n:0,size:11.5})}${D.txt(200,64,'T = 1',{c:'tmb',s:0,n:0,hot:[0],size:11.5})}${D.txt(252,64,'T = 0',{c:'tmb',s:0,n:0,hot:[0],size:11.5})}${D.txt(306,64,'DPM',{c:'tmb',a:'end',s:0,n:0,size:11.5})}
    ${D.edge([[28,73],[308,73]],{s:0,n:0,noarrow:true,flow:false})}
    ${tab}
    ${D.edge([[28,166],[308,166]],{s:0,n:0,noarrow:true,flow:false})}
    ${D.txt(30,186,'cura em 6 meses',{c:'t1',a:'start',s:0,n:0,hot:[0],size:12})}${D.txt(200,186,nf(100*S.yT1,0)+'%',{c:'t1',s:0,n:0,hot:[0],size:12})}${D.txt(252,186,nf(100*S.yT0,0)+'%',{c:'t1',s:0,n:0,hot:[0],size:12})}
    ${D.txt(306,212,'diferença ingênua: '+sgn(NAIVE)+' p.p.',{c:'t1',a:'end',s:0,n:0,hot:[0],size:12.5})}
    <!-- logit do escore -->
    ${D.plate({x:336,y:30,w:250,h:200,label:'ESCORE DE PROPENSÃO',s:1,n:1,hot:[1]})}
    ${CS.map((c,j)=>D.box({x:348,y:52+j*36,w:90,h:26,t:c,fs:12,s:1,n:1,badge:false,rx:6})).join('')}
    ${CS.map((c,j)=>D.edge([[438,65+j*36],[471,120]],{s:1,n:1,r:0,flow:false})).join('')}
    ${D.txt(456,52,'pesos γ',{c:'tmb',s:1,n:1,hot:[1],size:11.5})}
    ${D.op({x:486,y:120,r:14,t:'Σ',s:1,n:1})}
    ${D.edge([[500,120],[518,120]],{s:1,n:1,flow:false})}
    ${D.box({x:518,y:100,w:56,h:40,t:'σ',sub:'logit',s:1,n:1,fs:18})}
    ${D.edge([[546,140],[546,164]],{s:1,n:1,flow:false})}
    ${D.txt(546,182,'ê = '+nf(S.eEx,2),{c:'t1',s:1,n:1,hot:[1],size:13})}
    ${D.txt(546,198,'P(oferta | x)',{c:'tm',s:1,n:1,size:10.5})}
    ${D.txt(461,222,'γ estimado por máxima verossimilhança',{c:'tm',s:1,n:1,size:10.5})}
    <!-- suporte comum -->
    ${D.plate({x:604,y:30,w:338,h:200,label:'SUPORTE COMUM',s:2,n:2,hot:[2]})}
    <rect x="${(hx+S.eminC*hw).toFixed(1)}" y="58" width="${((S.emaxC-S.eminC)*hw).toFixed(1)}" height="140" fill="var(--bc)" fill-opacity=".09" ${D.dat({s:2,n:2})}/>
    ${D.bars({x:hx,y:64,w:hw,h:66,vals:S.hT,max:1,gap:3,s:2,n:2,op:.9})}
    ${down}
    ${D.edge([[hx,131],[hx+hw,131]],{s:2,n:2,noarrow:true,flow:false})}
    ${D.txt(636,76,'T = 1',{c:'tmb',a:'start',s:2,n:2,hot:[2],size:11.5})}
    ${D.txt(914,196,'T = 0',{c:'tmb',a:'end',s:2,n:2,hot:[2],size:11.5})}
    ${D.txt(hx,216,'0',{c:'tm',s:2,n:2,size:10.5})}${D.txt(hx+hw/2,216,'ê(x) = 0,5',{c:'tm',s:2,n:2,size:10.5})}${D.txt(hx+hw,216,'1',{c:'tm',s:2,n:2,size:10.5})}
    <!-- pareamento -->
    ${D.plate({x:18,y:250,w:400,h:210,label:'PAREAMENTO 1:1 · CALIPER',s:3,n:3,hot:[3]})}
    ${D.edge([[40,300],[400,300]],{s:3,n:3,noarrow:true,flow:false,hot:[]})}
    ${D.edge([[40,404],[400,404]],{s:3,n:3,noarrow:true,flow:false,hot:[]})}
    ${D.txt(40,284,'renegociados (T = 1)',{c:'tmb',a:'start',s:3,n:3,size:11.5})}
    ${D.txt(40,432,'não renegociados (T = 0)',{c:'tmb',a:'start',s:3,n:3,size:11.5})}
    ${dots}
    ${D.curve(`M${LX(2.6).toFixed(1)} 307 L${LX(2.6).toFixed(1)} 352`,{s:3,n:3,hot:[3],c:'dash',w:1.6})}
    ${D.txt(LX(2.6),370,'sem par',{c:'tmb',s:3,n:3,hot:[3],size:11})}
    ${D.txt(400,452,'logit ê  →',{c:'tm',a:'end',s:3,n:3,size:10.5})}
    ${D.txt(40,452,'caliper = 0,2 · dp(logit ê) = '+nf(S.cal,2),{c:'tm',a:'start',s:3,n:3,hot:[3],size:10.5})}
    <!-- balanceamento -->
    ${D.plate({x:436,y:250,w:270,h:210,label:'BALANCEAMENTO · |DPM|',s:4,n:4,hot:[4]})}
    ${D.edge([[bx0,280],[bx0,420]],{s:4,n:4,noarrow:true,flow:false,hot:[]})}
    ${D.edge([[bx0+.1*bs,280],[bx0+.1*bs,420]],{s:4,n:4,noarrow:true,flow:false,dash:true,hot:[]})}
    ${bal}
    <rect x="452" y="434" width="12" height="9" rx="2" fill="var(--bc)" fill-opacity=".55" ${D.dat({s:4,n:0,hot:[]})}/>${D.txt(468,443,'antes',{c:'tm',a:'start',s:4,n:4,size:10.5})}
    <rect x="516" y="434" width="12" height="9" rx="2" fill="var(--bc)" fill-opacity=".95" ${D.dat({s:4,n:4})}/>${D.txt(532,443,'depois',{c:'tm',a:'start',s:4,n:4,size:10.5})}
    ${D.txt(bx0+.1*bs,274,'meta 0,1',{c:'tmb',s:4,n:4,hot:[4],size:10.5})}
    <!-- ATT -->
    ${D.plate({x:724,y:250,w:218,h:210,label:'EFEITO NOS TRATADOS',s:5,n:5,hot:[5]})}
    ${D.txt(738,284,'par',{c:'tmb',a:'start',s:5,n:5,size:11})}${D.txt(806,284,'Yᵢ',{c:'tmb',s:5,n:5,size:11.5})}${D.txt(860,284,'Y'+'<tspan dy="3" font-size="75%">j(i)</tspan>',{c:'tmb',s:5,n:5,size:11.5})}${D.txt(926,284,'Δ',{c:'tmb',a:'end',s:5,n:5,size:11.5})}
    ${[[1,0,'+1'],[0,0,'0'],[1,1,'0'],[1,0,'+1']].map((r,i)=>D.txt(738,306+i*19,String(i+1),{c:'tm',a:'start',s:5,n:5,size:11})+D.txt(806,306+i*19,String(r[0]),{c:'tm',s:5,n:5,size:11})+D.txt(860,306+i*19,String(r[1]),{c:'tm',s:5,n:5,size:11})+D.txt(926,306+i*19,r[2],{c:'tmb',a:'end',s:5,n:5,hot:[5],size:11})).join('')}
    ${D.txt(833,386,'… '+S.nPair.toLocaleString('pt-BR')+' pares',{c:'tm',s:5,n:5,size:10.5})}
    ${D.txt(833,412,'ATT = '+nf(100*S.yT,0)+'% − '+nf(100*S.yC,0)+'%',{c:'t1',s:5,n:5,hot:[5],size:13})}
    ${D.txt(833,434,'= '+sgn(ATT)+' p.p.',{c:'t1',s:5,n:5,hot:[5],size:15})}
    ${D.txt(833,453,'ingênuo: '+sgn(NAIVE)+' p.p.',{c:'t2',s:5,n:5,size:11})}
    `;
  },
  steps:[
    {t:'Grupos diferentes', d:'viés de seleção', cap:`A renegociação foi oferecida a quem estava pior: mais atraso, score menor, renda mais comprometida. Comparar a cura dos renegociados com a dos demais mistura o efeito da oferta com essas diferenças.`,
      ex:`\\bar Y_{T=1}-\\bar Y_{T=0}=${tx(100*S.yT1,0)}\\%-${tx(100*S.yT0,0)}\\%=${tx(NAIVE,0)}\\text{ p.p.}`},
    {t:'Escore de propensão', d:'$e(x)=P(T=1\\mid x)$', cap:'Um logit estima, para cada cliente, a probabilidade de receber a oferta dadas as covariáveis. Rosenbaum e Rubin (1983) provaram que equilibrar esse único número equilibra todas as covariáveis observadas.',
      ex:`x=(62\\text{ d};555;41\\%;16)\\Rightarrow\\hat e=${tx(S.eEx,2)}`},
    {t:'Suporte comum', d:'sobreposição de $\\hat e$', cap:'Só se compara quem tem par possível: renegociados com ê acima do maior ê dos controles ficam de fora. A sobreposição (overlap) das duas distribuições é a condição prática para o método funcionar.',
      ex:`\\text{fora do suporte: }${S.nT-S.nSup}\\text{ de }${S.nT}\\text{ tratados}`},
    {t:'Pareamento', d:'vizinho mais próximo', cap:'Cada renegociado recebe o não renegociado de escore mais próximo, desde que dentro do caliper de 0,2 desvio-padrão do logit de ê. Sem par no caliper, o tratado sai da amostra.',
      ex:`${S.nPair}\\text{ pares};\\;${DROP}\\text{ tratados sem par}`},
    {t:'Balanceamento', d:'$|\\text{DPM}|<0{,}1$', cap:'Depois do pareamento as diferenças padronizadas de média (DPM) caem para perto de zero. Se alguma covariável seguir acima de 0,1, reespecifica-se o logit antes de olhar o resultado.',
      ex:`\\text{DPM}_{\\text{atraso}}:\\;${tx(S.smdB[0],2)}\\to${tx(S.smdA[0],2)}`},
    {t:'Efeito (ATT)', d:'média das diferenças', cap:`O efeito médio nos tratados é a média das diferenças de cura entre cada renegociado e seu par. O sinal se inverte: a renegociação aumenta a cura em ${nf(ATT,0)} p.p., e o resultado ingênuo era viés de seleção.`,
      ex:`\\widehat{\\text{ATT}}=${tx(100*S.yT,0)}\\%-${tx(100*S.yC,0)}\\%=+${tx(ATT,0)}\\text{ p.p.}`}
  ],
  fm:[
    {n:0, tex:'E[Y\\mid T{=}1]-E[Y\\mid T{=}0]=\\text{ATT}+\\text{viés}', lbl:'viés = E[Y₀ | T = 1] − E[Y₀ | T = 0]: os grupos já diferiam sem a oferta'},
    {n:1, tex:'e(x)=P(T=1\\mid X=x)=\\sigma(\\gamma^{\\top}x)', lbl:'escore de propensão estimado por logit'},
    {n:1, tex:'(Y_0,Y_1)\\perp T\\mid X\\;\\Rightarrow\\;(Y_0,Y_1)\\perp T\\mid e(X)', lbl:'teorema de Rosenbaum–Rubin: basta condicionar em e(X)', hot:[1]},
    {n:2, tex:'0<P(T=1\\mid X=x)<1', lbl:'sobreposição: todo perfil pode ser tratado ou não'},
    {n:3, tex:'j(i)=\\arg\\min_{j:\\,T_j=0}|\\ell_i-\\ell_j|,\\;\\;\\ell=\\operatorname{logit}\\hat e', lbl:'vizinho mais próximo, aceito só se |ℓᵢ − ℓⱼ| < 0,2·σ̂ℓ'},
    {n:4, tex:'\\text{DPM}=\\frac{\\bar x_1-\\bar x_0}{\\sqrt{(s_1^2+s_0^2)/2}}', lbl:'diferença padronizada de médias (meta: |DPM| < 0,1)'},
    {n:5, tex:'\\widehat{\\text{ATT}}=\\frac{1}{N_1}\\sum_{i:\\,T_i=1}\\big(Y_i-Y_{j(i)}\\big)', lbl:'efeito médio nos tratados pareados'}
  ],
  charts:[
    {name:'Balanceamento', prov:'sim', note:`Simulação de ${S.N.toLocaleString('pt-BR')} clientes em atraso; logit do escore (Newton-Raphson, ${S.its} iterações) e pareamento 1:1 com caliper calculados no navegador. Barras: |DPM| antes e depois; todas abaixo de 0,1 após o pareamento.`,
      fn: api => DL.C.bars({cats:['atraso (dias)','score','comprometimento','saldo','logit do escore'], series:[{name:'antes do pareamento', vals:S.smdB.map(Math.abs), col:DL.SER[1]},{name:'depois do pareamento', vals:S.smdA.map(Math.abs), col:DL.SER[0]}],
        dec:2, min:0, max:Math.ceil(Math.max(...S.smdB.map(Math.abs))*5+.5)/5, ref:{v:.1, label:'0,1'}, xl:'|diferença padronizada de médias|', catHead:'Covariável', labelAll:true})(api)},
    {name:'Efeito estimado', prov:'sim', note:'Mesma simulação: a diferença ingênua entre grupos, o ATT estimado com os pares e o ATT verdadeiro (média de p₁ − p₀ nos tratados pareados, conhecida porque os dados são simulados). O pareamento recupera o sinal e a magnitude.',
      fn: api => {
        const {ctx} = api, cats = ['diferença ingênua','ATT pareado','ATT verdadeiro'], vals = [NAIVE, ATT, ATT0], cols = [DL.SER[1], DL.SER[0], DL.SER[2]];
        const F = api.frame({l:120, r:40, t:14, b:36, xmin:Math.floor(Math.min(...vals)/5)*5-5, xmax:Math.ceil(Math.max(...vals)/5)*5+5, ymin:0, ymax:3, yticks:false, grid:false, xgrid:true, xl:'efeito sobre a cura em 6 meses (p.p.)', xf:v=>String(v).replace('-','−')});
        api.table(['Estimativa','p.p.'], cats.map((c,i)=>[c, api.nf(vals[i],1)]));
        const t0 = api.now();
        api.loop(()=>{ const p = api.ease((api.now()-t0)/1300); api.clear(); F.draw();
          ctx.save(); ctx.strokeStyle = DL.TOK.t3; ctx.beginPath(); ctx.moveTo(F.X(0)+.5, F.y0); ctx.lineTo(F.X(0)+.5, F.y1); ctx.stroke(); ctx.restore();
          cats.forEach((c,i)=>{ const y = F.Y(2.5-i), v = vals[i]*p, x0 = F.X(0), x1 = F.X(v);
            api.text(c, F.x0-8, y+4, {align:'right', size:11, col:DL.TOK.t1, weight:600});
            api.rbar(Math.min(x0,x1), y-12, Math.abs(x1-x0), 24, cols[i], true);
            api.text((v>=0?'+':'−')+api.nf(Math.abs(v),1)+' p.p.', v>=0 ? x1+6 : x1-6, y+4, {align:v>=0?'left':'right', size:11, col:DL.TOK.t1, weight:700}); });
          return p < 1; });
        return {};
      }}
  ],
  cards:{
    oque:'Método de avaliação causal com dados observacionais: estima a probabilidade de tratamento e compara tratados e controles com probabilidades parecidas, imitando um experimento nas covariáveis observadas.',
    intuicao:'Dois clientes com a mesma chance de receber a oferta, um que recebeu e outro que não, formam um par justo: o que muda entre eles é a oferta, não o perfil.',
    quando:'Avaliar renegociação, cobrança, oferta de produto, limite pré-aprovado ou campanhas quando não houve sorteio, mas a regra de seleção depende de variáveis registradas.',
    limite:'Só corrige confusão por variáveis observadas (ignorabilidade); viés oculto continua. Sensível à especificação do logit e ao suporte comum. Ponderação (IPW) e duplamente robustos são alternativas.',
    custo:'Um logit e uma busca de vizinho (ordenação, O(n log n)). Erros-padrão do ATT pareado pedem Abadie–Imbens ou bootstrap por pares.'
  },
  refs:[
    {k:'paper', t:'Rosenbaum, P. R.; Rubin, D. B. (1983). The central role of the propensity score in observational studies for causal effects. Biometrika, 70(1), 41–55.', u:'https://doi.org/10.1093/biomet/70.1.41'},
    {k:'paper', t:'Rosenbaum, P. R.; Rubin, D. B. (1985). Constructing a control group using multivariate matched sampling methods that incorporate the propensity score. The American Statistician, 39(1), 33–38.', u:'https://doi.org/10.1080/00031305.1985.10479383'},
    {k:'paper', t:'Abadie, A.; Imbens, G. W. (2006). Large sample properties of matching estimators for average treatment effects. Econometrica, 74(1), 235–267.', u:'https://doi.org/10.1111/j.1468-0262.2006.00655.x'},
    {k:'read', t:'Austin, P. C. (2011). An introduction to propensity score methods for reducing the effects of confounding in observational studies. Multivariate Behavioral Research, 46(3), 399–424.', u:'https://doi.org/10.1080/00273171.2011.568786'},
    {k:'soft', t:'MatchIt (R) e causalml / DoWhy (Python): pareamento, ponderação e diagnóstico de balanceamento.', u:'https://kosukeimai.github.io/MatchIt/'}
  ],
  books:[]
});
})();
