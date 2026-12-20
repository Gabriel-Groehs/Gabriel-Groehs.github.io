/* Séries Temporais I — método central: raiz unitária (Dickey–Fuller aumentado) e KPSS.
   Diagrama: AR(1) e raiz característica, regressão ADF em forma matricial, estatística t e a distribuição
   de Dickey–Fuller simulada no navegador (semente fixa), valores críticos e a decisão conjunta ADF × KPSS. */
(function(){
const U = DL.util, nf = U.nf;
const neg = v => String(v).replace('-', '−');
const path = pts => 'M' + pts.map(p => p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' L');
const P = (D, o) => `<g class="bx ${o.c||''}" ${D.dat(o)}><rect x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" rx="8"/>${o.badge===false?'':`<circle class="nbg" cx="${o.x+3}" cy="${o.y+3}" r="8.6"/><text class="nbt" x="${o.x+3}" y="${o.y+6.4}" text-anchor="middle">${(o.n!==undefined?o.n:o.s)+1}</text>`}</g>`;
/* matriz de células retangulares (valores em [0,1] viram opacidade) */
const MAT = (D, o) => {
  let r = '';
  for (let i=0;i<o.rows;i++) for (let j=0;j<o.cols;j++){
    const v = o.vals(i,j), hi = o.hl && o.hl(i,j);
    r += `<rect class="gc" x="${(o.x+j*(o.cw+1)).toFixed(1)}" y="${(o.y+i*(o.ch+1)).toFixed(1)}" width="${o.cw}" height="${o.ch}" rx="1.5" fill="var(--bc)" fill-opacity="${(hi?.25+.7*v:.06+.42*v).toFixed(2)}"/>`;
  }
  const W = o.cols*(o.cw+1)-1, H = o.rows*(o.ch+1)-1;
  return `<g class="grd" ${D.dat(o)}><rect class="gf" x="${o.x-2}" y="${o.y-2}" width="${W+4}" height="${H+4}" rx="3"/>${r}</g>`;
};

/* estatística t de Dickey–Fuller (com constante) num passeio aleatório de tamanho T */
function dfT(r, T){
  let y=0, sx=0, sy=0, sxx=0, sxy=0, syy=0;
  for (let t=0;t<T;t++){ const e = U.gauss(r), x = y; sx+=x; sy+=e; sxx+=x*x; sxy+=x*e; syy+=e*e; y+=e; }
  const mx=sx/T, my=sy/T, Sxx=sxx-T*mx*mx, Sxy=sxy-T*mx*my, Syy=syy-T*my*my, g=Sxy/Sxx, s2=(Syy-g*Sxy)/(T-2);
  return g/Math.sqrt(s2/Sxx);
}
let MC = null;
const mc = () => { if (MC) return MC; const r = U.rng(21), N = 4000, v = []; for (let i=0;i<N;i++) v.push(dfT(r,100)); const s = v.slice().sort((a,b)=>a-b);
  return MC = {v, N, q05:s[Math.floor(.05*N)], rej:v.filter(x=>x<-1.645).length/N}; };
const npdf = x => Math.exp(-x*x/2)/Math.sqrt(2*Math.PI);

DL.model({
  id:'ts1', name:'Séries Temporais I', full:'Raiz unitária: Dickey–Fuller aumentado e KPSS', year:1979,
  authors:'David A. Dickey & Wayne A. Fuller', venue:'Journal of the American Statistical Association 74(366)',
  fam:'m5', tipo:'sup', apps:['ts'],
  summary:'Um choque no spread passa ou fica para sempre? A resposta está numa raiz unitária, e o teste não usa a régua normal: sob a nula, a estatística t segue a distribuição de Dickey–Fuller, deslocada para a esquerda.',
  diaTitle:'AR(1), regressão ADF, distribuição de Dickey–Fuller e decisão com KPSS',
  vb:'0 0 960 520',
  legend:['box','op','edge'],
  diagram: D => {
    /* série simulada: os mesmos choques num AR(0,9) e num passeio aleatório */
    const r = U.rng(8), TT = 120, e = Array.from({length:TT},()=>U.gauss(r));
    const ar = [], rw = []; let a = 0, w = 0; e.forEach(x=>{ a = .9*a + x; w = w + x; ar.push(a); rw.push(w); });
    const sp = (arr, x0, y0, wd, ht) => { const mn = Math.min(...arr), mx = Math.max(...arr); return path(arr.map((v,i)=>[x0+i/(arr.length-1)*wd, y0+ht-(v-mn)/(mx-mn)*ht])); };
    const zeroY = (arr, y0, ht) => { const mn = Math.min(...arr), mx = Math.max(...arr); return y0+ht-(0-mn)/(mx-mn)*ht; };
    /* matriz da regressão ADF com dados do passeio aleatório */
    const dy = rw.map((v,i)=>i?v-rw[i-1]:0), rows = 10, off = 60;
    const col = (j,i) => { const t = off+i; return j===0 ? 1 : j===1 ? rw[t-1] : j===2 ? dy[t-1] : dy[t-2]; };
    const sc = j => Math.max(...Array.from({length:rows},(_,i)=>Math.abs(col(j,i))))||1;
    const nv = (v, s) => .5 + v/(2*s);
    /* distribuição DF (glifo) */
    const rr = U.rng(5), sm = Array.from({length:1600},()=>dfT(rr,100));
    const lo = -5, hi = 3, nb = 32, bw = (hi-lo)/nb, cnt = Array(nb).fill(0); sm.forEach(v=>{ const k = Math.floor((v-lo)/bw); if (k>=0&&k<nb) cnt[k]++; });
    const XS = t => 692 + (t-lo)/(hi-lo)*222, cmax = Math.max(...cnt);
    const dens = cnt.map(c=>c/(sm.length*bw)), dmax = Math.max(...dens);
    const nrm = []; for (let t=lo; t<=hi+1e-9; t+=.1) nrm.push([XS(t), 240 - 150*npdf(t)/dmax]);
    const cx = 108, cy = 392, R = 62;
    return `
    ${D.plate({x:14,y:24,w:322,h:482,label:'PROCESSO AR(1)',s:0,n:0,hot:[0,1]})}
    ${P(D,{x:30,y:44,w:290,h:104,s:0,n:0,c:'soft'})}
    ${D.txt(44,64,'φ = 0,9 · choque transitório',{c:'t2',a:'start',s:0,n:0,hot:[0],size:11.5})}
    ${D.curve(`M44 ${zeroY(ar,72,66).toFixed(1)} L306 ${zeroY(ar,72,66).toFixed(1)}`,{s:0,n:0,c:'dash',op:.5,w:1})}
    ${D.curve(sp(ar,44,72,262,66),{s:0,n:0,w:1.6})}
    ${P(D,{x:30,y:158,w:290,h:104,s:0,n:0,c:'soft',badge:false})}
    ${D.txt(44,178,'φ = 1 · passeio aleatório, choque permanente',{c:'t2',a:'start',s:0,n:0,hot:[0],size:11.5})}
    ${D.curve(sp(rw,44,186,262,66),{s:0,n:0,w:1.6,col:DL.hue(4)})}
    ${D.txt(306,254,'mesmos choques εₜ',{c:'tm',a:'end',s:0,n:0,size:10.5})}

    ${P(D,{x:30,y:278,w:290,h:212,s:1,n:1,c:'soft'})}
    ${D.txt(44,298,'plano complexo de z',{c:'t2',a:'start',s:1,n:1,size:11.5})}
    ${D.edge([[cx-R-16,cy],[cx+R+30,cy]],{s:1,n:1,noarrow:true,flow:false,hot:[]})}
    ${D.edge([[cx,cy+R+12],[cx,cy-R-12]],{s:1,n:1,noarrow:true,flow:false,hot:[]})}
    ${D.curve(`M${cx+R} ${cy} A${R} ${R} 0 1 1 ${cx-R} ${cy} A${R} ${R} 0 1 1 ${cx+R} ${cy}`,{s:1,n:1,w:2})}
    <circle cx="${cx+R}" cy="${cy}" r="6" fill="none" stroke="${DL.hue(4)}" stroke-width="2.4" ${D.dat({s:1,n:1})}/>
    <circle cx="${(cx+R/.9).toFixed(1)}" cy="${cy}" r="5" fill="var(--bc)" ${D.dat({s:1,n:1})}/>
    ${D.txt(cx+R/.9+4,cy-12,'1,11',{c:'tmb',a:'start',s:1,n:1,hot:[1],size:11})}
    ${D.txt(cx+R-4,cy+20,'1',{c:'tmb',a:'end',s:1,n:1,size:11})}
    ${D.txt(cx,cy-R-16,'|z| = 1',{c:'tm',s:1,n:1,size:10.5})}
    ${D.txt(196,330,'φ(z) = 1 − φz = 0',{c:'tmb',a:'start',s:1,n:1,hot:[1],size:11.5})}
    ${D.txt(196,350,'raiz z* = 1/φ',{c:'tm',a:'start',s:1,n:1,size:11.5})}
    ${D.txt(196,398,'φ = 0,9 → z* = 1,11',{c:'t2',a:'start',s:1,n:1,size:11.5})}
    ${D.txt(196,414,'fora do círculo: I(0)',{c:'t2',a:'start',s:1,n:1,hot:[1],size:11.5})}
    ${D.txt(196,446,'φ = 1 → z* = 1',{c:'t2',a:'start',s:1,n:1,size:11.5})}
    ${D.txt(196,462,'no círculo: I(1)',{c:'t2',a:'start',s:1,n:1,hot:[1],size:11.5})}

    ${D.plate({x:348,y:24,w:300,h:482,label:'REGRESSÃO ADF · MQO',s:2,n:2,hot:[2,3]})}
    ${D.txt(498,60,'Δyₜ = α + γ yₜ₋₁ + Σ βⱼ Δyₜ₋ⱼ + εₜ',{c:'tmb',s:2,n:2,hot:[2],size:11.5})}
    ${D.txt(377,96,'Δyₜ',{c:'tm',s:2,n:2,size:11})}
    ${MAT(D,{x:364,y:104,rows,cols:1,cw:26,ch:13,vals:(i)=>nv(dy[off+i],sc(2)),s:2,n:2})}
    ${D.txt(408,176,'=',{c:'t1',s:2,n:2,size:16})}
    ${['1','yₜ₋₁','Δyₜ₋₁','Δyₜ₋₂'].map((h,j)=>D.txt(440+j*35,96,h,{c:'tm',s:2,n:2,size:11,hot:j===1?[2]:[]})).join('')}
    ${MAT(D,{x:424,y:104,rows,cols:4,cw:34,ch:13,vals:(i,j)=>j===0?1:nv(col(j,i),sc(j)),hl:(i,j)=>j===1,s:2,n:2})}
    ${D.op({x:579,y:176,r:10,t:'·',s:2,n:2,fs:16,dy:5})}
    ${MAT(D,{x:596,y:148,rows:4,cols:1,cw:18,ch:13,vals:(i)=>[.6,1,.4,.3][i],hl:(i)=>i===1,s:2,n:2})}
    ${['α','γ','β₁','β₂'].map((h,i)=>D.txt(620,158+i*14,h,{c:'tx',a:'start',s:2,n:2,size:12.5,hot:i===1?[2]:[]})).join('')}
    ${D.txt(498,262,'T × 4 · coluna testada: yₜ₋₁',{c:'t2',s:2,n:2,size:11})}
    ${D.txt(498,278,'γ = φ − 1 · H₀: γ = 0',{c:'tmb',s:2,n:2,hot:[2],size:11.5})}

    ${D.box({x:364,y:286,w:132,h:44,t:'γ̂ = −0,031',sub:'coeficiente de yₜ₋₁',s:3,n:3,fs:14})}
    ${D.box({x:364,y:346,w:132,h:44,t:'ep(γ̂) = 0,0125',sub:'erro-padrão (MQO)',s:3,n:3,fs:14,badge:false})}
    ${D.edge([[496,308],[514,308],[514,326],[524,326]],{s:3,n:3})}
    ${D.edge([[496,368],[514,368],[514,350],[524,350]],{s:3,n:3})}
    ${D.op({x:538,y:338,r:14,t:'÷',s:3,n:3})}
    ${D.edge([[552,338],[564,338]],{s:3,n:3})}
    ${D.box({x:564,y:316,w:74,h:44,t:'t = −2,48',fs:13,s:3,n:3,badge:false})}
    ${D.txt(364,426,'H₀: γ = 0 · raiz unitária',{c:'tm',a:'start',s:3,n:3,size:11.5})}
    ${D.txt(364,446,'H₁: γ < 0 · estacionária',{c:'tm',a:'start',s:3,n:3,size:11.5})}
    ${D.txt(364,474,'T = 250 dias de um spread',{c:'t2',a:'start',s:3,n:3,size:11})}
    ${D.edge([[640,338],[650,338],[650,264],[676,264]],{s:4,n:4,label:'compara',lx:654,ly:300,la:'start'})}

    ${D.plate({x:660,y:24,w:286,h:482,label:'SOB H₀ · T = 100',s:4,n:4,hot:[4,5,6]})}
    ${P(D,{x:676,y:44,w:254,h:230,s:4,n:4,c:'soft'})}
    ${D.txt(803,64,'distribuição de t sob raiz unitária',{c:'t2',s:4,n:4,hot:[4],size:11.5})}
    ${D.bars({x:692,y:90,w:222,h:150,vals:cnt,max:cmax,gap:1,s:4,n:4})}
    ${D.curve(path(nrm),{s:4,n:4,c:'dash',col:DL.hue(1),w:1.8})}
    ${D.edge([[692,240],[914,240]],{s:4,n:4,noarrow:true,flow:false,hot:[]})}
    ${[-4,-2,0,2].map(t=>D.txt(XS(t),256,neg(t),{c:'tm',s:4,n:4,size:11})).join('')}
    ${D.txt(900,112,'N(0,1)',{c:'tm',a:'end',s:4,n:4,size:11})}
    ${D.txt(704,112,'DF',{c:'tmb',a:'start',s:4,n:4,hot:[4],size:11.5})}
    ${D.curve(`M${XS(-2.86).toFixed(1)} 86 L${XS(-2.86).toFixed(1)} 240`,{s:5,n:5,w:2})}
    ${D.curve(`M${XS(-1.645).toFixed(1)} 86 L${XS(-1.645).toFixed(1)} 240`,{s:5,n:5,c:'dash',col:DL.hue(1),w:1.6})}
    ${D.txt(XS(-2.86)-4,80,'DF −2,86',{c:'tmb',a:'end',s:5,n:5,hot:[5],size:11})}
    ${D.txt(XS(-1.645)+4,80,'normal −1,645',{c:'tm',a:'start',s:5,n:5,size:11})}
    <circle cx="${XS(-2.48).toFixed(1)}" cy="240" r="5" fill="${DL.hue(3)}" ${D.dat({s:5,n:5})}/>
    ${D.txt(XS(-2.48)-6,152,'t = −2,48',{c:'tmb',a:'end',s:5,n:5,hot:[5],size:11.5})}

    ${P(D,{x:676,y:290,w:254,h:84,s:5,n:5,c:'soft',badge:false})}
    ${D.txt(690,312,'rejeita H₀ se t < crítico',{c:'t2',a:'start',s:5,n:5,size:11.5})}
    ${D.txt(690,334,'−2,48 > −2,86 → não rejeita',{c:'tmb',a:'start',s:5,n:5,hot:[5],size:11.5})}
    ${D.txt(690,356,'com −1,645 rejeitaria: erro',{c:'tm',a:'start',s:5,n:5,size:11.5})}

    ${P(D,{x:676,y:388,w:254,h:104,s:6,n:6,c:'soft'})}
    ${D.txt(803,407,'ADF × KPSS (nulas opostas)',{c:'t2',s:6,n:6,hot:[6],size:11.5})}
    ${D.txt(770,424,'KPSS rejeita',{c:'tm',s:6,n:6,size:10.5})}${D.txt(872,424,'não rejeita',{c:'tm',s:6,n:6,size:10.5})}
    ${D.txt(702,450,'ADF',{c:'tm',s:6,n:6,size:10.5})}${D.txt(702,463,'rejeita',{c:'tm',s:6,n:6,size:10.5})}
    ${D.txt(716,474,'',{s:6,n:6})}
    ${D.box({x:732,y:430,w:78,h:24,t:'ambíguo',fs:11.5,s:6,n:6,badge:false,c:'ghost'})}
    ${D.box({x:834,y:430,w:78,h:24,t:'I(0)',fs:11.5,s:6,n:6,badge:false})}
    ${D.box({x:732,y:460,w:78,h:24,t:'I(1) ✓',fs:11.5,s:6,n:6,badge:false,c:'dark'})}
    ${D.box({x:834,y:460,w:78,h:24,t:'pouca info.',fs:11.5,s:6,n:6,badge:false,c:'ghost'})}
    `;
  },
  steps:[
    {t:'Processo AR(1)', d:'$y_t=\\phi\\,y_{t-1}+\\varepsilon_t$',
      cap:'Um spread ou uma taxa de default segue um AR(1): hoje é φ vezes ontem mais um choque. Com φ = 0,9 o choque se dissipa e a série volta à média; com φ = 1 ele fica para sempre e a série vira um passeio aleatório.',
      ex:'h_{1/2}=\\ln 0{,}5/\\ln 0{,}9\\approx6{,}6\\text{ períodos}'},
    {t:'Raiz característica', d:'$z^*=1/\\phi$',
      cap:'A estacionariedade se lê na raiz do polinômio 1 − φz: fora do círculo unitário, o processo é estacionário; sobre ele (φ = 1), há raiz unitária. Testar estacionariedade é testar se a raiz está no círculo.',
      ex:'\\phi=0{,}9\\Rightarrow z^*=1/0{,}9\\approx1{,}11>1'},
    {t:'Regressão ADF', d:'$\\Delta y_t$ em $y_{t-1}$ e defasagens',
      cap:'Subtraindo y(t−1) dos dois lados, a pergunta vira um coeficiente: Δy é regredido em constante, y(t−1) e defasagens de Δy, que limpam a autocorrelação. O coeficiente γ = φ − 1 é zero sob raiz unitária.',
      ex:'\\gamma=\\phi-1:\\;\\phi=0{,}9\\Rightarrow\\gamma=-0{,}1'},
    {t:'Estatística t', d:'$t=\\hat\\gamma/\\mathrm{ep}(\\hat\\gamma)$',
      cap:'Por MQO estima-se γ̂ e seu erro-padrão, e a estatística é a razão de sempre. Num spread diário com 250 observações, γ̂ = −0,031 e ep = 0,0125 dão t = −2,48: parece forte, mas a régua não é a normal.',
      ex:'t=\\frac{-0{,}031}{0{,}0125}=-2{,}48'},
    {t:'Distribuição DF', d:'funcional do browniano',
      cap:'Sob raiz unitária o MQO converge à taxa T, não √T, e a estatística t tende a um funcional do movimento browniano, deslocado para a esquerda. É a distribuição de Dickey–Fuller, tabulada por simulação.',
      ex:'\\Pr\\big(W(1)^2<1\\big)\\approx0{,}68\\;\\Rightarrow\\;t<0\\text{ em geral}'},
    {t:'Valor crítico', d:'$-2{,}86$, não $-1{,}645$',
      cap:`Com constante, o crítico de 5% é −2,86. Como −2,48 > −2,86, não se rejeita a raiz unitária; a régua normal (−1,645) rejeitaria uma nula verdadeira em ${nf(mc().rej*100,0)}% das vezes.`,
      ex:'-2{,}48>-2{,}86\\;\\Rightarrow\\;\\text{não rejeita }H_0'},
    {t:'ADF + KPSS', d:'nulas opostas',
      cap:'O KPSS inverte a nula: estacionariedade. KPSS = 0,74 acima do crítico de 0,463 rejeita a estacionariedade e, com o ADF, a conclusão robusta é I(1): o choque no spread é permanente no cenário de estresse.',
      ex:'\\text{KPSS}=0{,}74>0{,}463\\;\\Rightarrow\\;I(1)'}
  ],
  fm:[
    {n:0, tex:'y_t=\\phi\\,y_{t-1}+\\varepsilon_t,\\qquad \\varepsilon_t\\sim\\text{iid}(0,\\sigma^2)', lbl:'AR(1): a memória da própria série'},
    {n:1, tex:'\\phi(z)=1-\\phi z=0\\;\\Rightarrow\\;z^*=1/\\phi', lbl:'estacionário se |z*| > 1; raiz unitária se z* = 1'},
    {n:2, tex:'\\Delta y_t=\\alpha+\\gamma\\,y_{t-1}+\\textstyle\\sum_{j=1}^{p}\\beta_j\\Delta y_{t-j}+\\varepsilon_t', lbl:'regressão aumentada de Dickey–Fuller; H₀: γ = 0'},
    {n:3, tex:'t_{\\hat\\gamma}=\\hat\\gamma\\,\\big/\\,\\mathrm{ep}(\\hat\\gamma)', lbl:'a estatística t do MQO, medida com outra régua'},
    {n:4, tex:'t_{\\hat\\gamma}\\Rightarrow\\frac{\\tfrac12\\big(W(1)^2-1\\big)}{\\big(\\int_0^1W(r)^2dr\\big)^{1/2}}', lbl:'Dickey–Fuller sem constante; com constante, W é centrado'},
    {n:5, tex:'\\text{rejeita }H_0\\iff t_{\\hat\\gamma}<c_{5\\%}=-2{,}86', lbl:'crítico com constante (−1,95 sem; −3,41 com tendência)'},
    {n:6, tex:'\\text{KPSS}=\\frac{1}{T^2}\\sum_{t=1}^{T}\\frac{S_t^2}{\\hat\\sigma^2_{LR}},\\quad S_t=\\sum_{s\\le t}\\hat e_s', lbl:'KPSS: a nula é a estacionariedade'}
  ],
  charts:[
    {name:'t sob raiz unitária', prov:'sim',
      note:`Monte Carlo no navegador: 4.000 passeios aleatórios com T = 100 e a estatística t do ADF com constante (semente fixa). O quantil de 5% simulado é ${nf(mc().q05,2)} (assintótico −2,86); com −1,645 a nula verdadeira seria rejeitada em ${nf(mc().rej*100,0)}% das vezes.`,
      fn: api => {
        const {ctx} = api, M = mc(), lo = -5, hi = 3, nb = 48, bw = (hi-lo)/nb, cnt = Array(nb).fill(0);
        M.v.forEach(v => { const k = Math.floor((v-lo)/bw); if (k>=0 && k<nb) cnt[k]++; });
        const dens = cnt.map(c => c/(M.N*bw));
        const F = api.frame({xmin:lo, xmax:hi, ymin:0, ymax:.6, xl:'estatística t de γ̂ (T = 100, com constante)', yl:'densidade', xt:[-5,-4,-3,-2,-1,0,1,2,3], yt:[0,.1,.2,.3,.4,.5,.6], xf:v=>neg(v), yf:v=>nf(v,1)});
        api.legend([{name:'Dickey–Fuller (Monte Carlo)', col:DL.SER[0]},{name:'normal padrão', col:DL.SER[1], type:'dash'},{name:'quantil 5% simulado', col:DL.SER[4], type:'ln'}]);
        api.table(['intervalo de t','densidade DF','normal'], dens.map((d,i)=>[`${nf(lo+i*bw,2)} a ${nf(lo+(i+1)*bw,2)}`, nf(d,3), nf(npdf(lo+(i+.5)*bw),3)]));
        const t0 = api.now(); let hov = null;
        function draw(){
          const p = api.STILL ? 1 : U.easeIO((api.now()-t0)/2200);
          api.clear(); F.draw();
          dens.forEach((d,i) => { const x = F.X(lo+i*bw)+1, w = F.X(lo+(i+1)*bw)-F.X(lo+i*bw)-2, h = (F.Y(0)-F.Y(d))*U.ease(p*1.3-i/nb*.3);
            ctx.globalAlpha = hov===i ? 1 : .82; api.rbar(x, F.Y(0)-h, w, h, DL.SER[0], false); ctx.globalAlpha = 1; });
          const nx = []; for (let x=lo; x<=hi+1e-9; x+=.05) nx.push([x, npdf(x)]);
          api.line(F, nx, {col:DL.SER[1], dash:[6,4], prog:p, w:2});
          const vl = (x, col, dash, lab, al) => { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2; if (dash) ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(F.X(x), F.y0+4); ctx.lineTo(F.X(x), F.Y(0)); ctx.stroke(); ctx.restore(); api.text(lab, F.X(x)+(al==='right'?-5:5), F.y0+14, {size:11, col:DL.TOK.t1, weight:700, align:al}); };
          if (p>.6){ vl(M.q05, DL.SER[4], null, `5% DF: ${nf(M.q05,2)}`, 'right'); vl(-1.645, DL.SER[1], [3,3], 'normal: −1,645', 'left'); }
          if (p>=1) api.text(`rejeições com −1,645: ${nf(M.rej*100,0)}% (deveriam ser 5%)`, F.x1, F.y0+34, {size:11, col:DL.TOK.t2, weight:600, align:'right'});
          return p<1 || hov!=null;
        }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null){ hov = null; draw(); api.untip(); return; } const v = F.IX(x), i = Math.floor((v-lo)/bw); if (i<0||i>=nb){ hov = null; draw(); api.untip(); return; } hov = i; draw(); api.tip(`<b>t entre ${nf(lo+i*bw,2)} e ${nf(lo+(i+1)*bw,2)}</b><br>densidade DF: ${nf(dens[i],3)}<br>normal: ${nf(npdf(lo+(i+.5)*bw),3)}`, x, y); });
        return {};
      }},
    {name:'Leque de previsão', prov:'calc',
      note:'Meia-largura do intervalo de 95% da previsão h passos à frente, com σ = 1: 1,96·σ·√(Σ φ^{2j}). Estacionário, o leque se estabiliza na variância incondicional; com raiz unitária cresce como √h, sem limite.',
      fn: api => {
        const H = Array.from({length:36},(_,i)=>i+1), hw = (h,phi) => { let s = 0; for (let j=0;j<h;j++) s += Math.pow(phi,2*j); return 1.96*Math.sqrt(s); };
        return DL.C.lines({xmin:1, xmax:36, ymin:0, ymax:12, xl:'horizonte h (meses)', yl:'meia-largura do IC 95%', xt:[1,6,12,18,24,30,36], yt:[0,2,4,6,8,10,12], endLabels:true, tf:v=>nf(v,2),
          series:[{name:'φ = 0,9', pts:H.map(h=>[h,hw(h,.9)]), col:DL.SER[0]},{name:'φ = 0,97', pts:H.map(h=>[h,hw(h,.97)]), col:DL.SER[2]},{name:'φ = 1 (I(1))', pts:H.map(h=>[h,hw(h,1)]), col:DL.SER[4]}]})(api);
      }}
  ],
  cards:{
    oque:'Teste de hipótese que decide se uma série tem <b>raiz unitária</b> (choques permanentes, I(1)) ou é estacionária (choques transitórios, I(0)), pela regressão aumentada de Dickey–Fuller, confirmada pelo KPSS.',
    intuicao:'Sem âncora, a série vagueia e a régua normal mente: só a distribuição de Dickey–Fuller, deslocada à esquerda, mede a evidência contra a raiz unitária.',
    quando:'Antes de modelar spreads, taxas de default ou juros; para decidir entre diferenciar ou modelar em nível; antes de regressões entre séries (regressão espúria) e de projetar cenários de estresse.',
    limite:'Baixa potência contra alternativas muito persistentes (φ = 0,97); quebras estruturais não modeladas imitam raiz unitária (Perron, 1989); a escolha de defasagens e de termos determinísticos muda o resultado.',
    custo:'Uma regressão de MQO por série, O(T·p). Valores críticos tabulados (MacKinnon) ou simulados; trivial em escala, uma série por tarefa no Spark.'
  },
  refs:[
    {k:'paper', t:'Dickey, D. A.; Fuller, W. A. (1979). Distribution of the Estimators for Autoregressive Time Series with a Unit Root. Journal of the American Statistical Association, 74(366), 427–431.', u:'https://doi.org/10.1080/01621459.1979.10482531'},
    {k:'paper', t:'Said, S. E.; Dickey, D. A. (1984). Testing for Unit Roots in Autoregressive-Moving Average Models of Unknown Order. Biometrika, 71(3), 599–607.', u:'https://doi.org/10.1093/biomet/71.3.599'},
    {k:'paper', t:'Kwiatkowski, D.; Phillips, P. C. B.; Schmidt, P.; Shin, Y. (1992). Testing the Null Hypothesis of Stationarity against the Alternative of a Unit Root. Journal of Econometrics, 54(1–3), 159–178.', u:'https://doi.org/10.1016/0304-4076(92)90104-Y'},
    {k:'read', t:'Nelson, C. R.; Plosser, C. I. (1982). Trends and Random Walks in Macroeconomic Time Series. Journal of Monetary Economics, 10(2), 139–162.', u:'https://doi.org/10.1016/0304-3932(82)90012-5'},
    {k:'read', t:'Perron, P. (1989). The Great Crash, the Oil Price Shock, and the Unit Root Hypothesis. Econometrica, 57(6), 1361–1401.', u:'https://doi.org/10.2307/1913712'}
  ],
  books:[]
});
})();
