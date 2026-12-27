/* Cálculo I (guia, cap. 1) — Taylor com resto de Lagrange aplicado ao preço de um título:
   duration de Macaulay, duration modificada, convexidade e o erro da aproximação.
   Todos os números saem das funções abaixo (título de 10 anos, cupom anual de 10%, yield de 10%). */
(function(){
const T = 10, CUP = .10, Y0 = .10;
const cf = (t, c, n) => t < n ? c*100 : c*100 + 100;
const price = (y, c=CUP, n=T) => { let p = 0; for (let t=1; t<=n; t++) p += cf(t,c,n)/Math.pow(1+y,t); return p; };
function sens(c=CUP, n=T, y=Y0){
  const P = price(y,c,n); let s1 = 0, s2 = 0, s3 = 0;
  for (let t=1; t<=n; t++){ const pv = cf(t,c,n)/Math.pow(1+y,t); s1 += t*pv; s2 += t*(t+1)*pv; s3 += t*(t+1)*(t+2)*pv; }
  return {P, Dmac:s1/P, D:s1/P/(1+y), C:s2/P/Math.pow(1+y,2), M3:s3/P/Math.pow(1+y,3)};
}
const K = sens();                                   // P = 100; D_Mac = 6,76; D_mod = 6,14; C = 52,8
const PV = Array.from({length:T}, (_,i) => cf(i+1,CUP,T)/Math.pow(1+Y0,i+1));
const DY = .03;                                     // choque de +300 bp
const EX = price(Y0+DY)/K.P - 1, A1 = -K.D*DY, A2 = .5*K.C*DY*DY, RES = EX - A1 - A2;
const f2 = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const pct = (v, d=2, sg=false) => (v<0?'−':(sg?'+':'')) + Math.abs(100*v).toFixed(d).replace('.', ',') + '%';

DL.model({
  id:'calc1', name:'Cálculo I', full:'Taylor com resto: duration e convexidade',
  authors:'Frederick Macaulay · Frank Redington', venue:'NBER (1938) · Journal of the Institute of Actuaries (1952)',
  fam:'m1', tipo:'rep', apps:['tab','ts'],
  summary:'Duration e convexidade são os coeficientes de Taylor do preço de um título em relação ao yield. O resto de Lagrange mede o erro e diz quando a aproximação basta e quando é preciso reavaliar tudo.',
  diaTitle:'Taylor do preço de um título: duration, convexidade e resto',
  vb:'0 0 960 570',
  legend:['box','op','edge'],
  diagram: D => {
    const sb = D.sb;
    const E = (p, o) => D.edge(p, Object.assign({flow:false}, o));   // sem partículas: a câmera do estúdio as lê em (0,0)
    /* painel A: fluxos descontados */
    const bxA = t => 68 + 40*(t-1);
    const hA = v => 132*v/PV[T-1];
    const xF = bxA(K.Dmac);
    /* painel B: preço × yield */
    const X = y => 540 + (y-.02)/.18*380, Yp = P => 264 - (P-50)/130*196;
    const path = (f, a, b, n=72) => 'M' + Array.from({length:n+1}, (_,i) => { const y = a+(b-a)*i/n; return X(y).toFixed(1)+' '+Yp(f(y)).toFixed(1); }).join(' L');
    const fEx = y => price(y), fT = y => 100*(1 - K.D*(y-Y0)), fP = y => { const d = y-Y0; return 100*(1 - K.D*d + .5*K.C*d*d); };
    /* painel C: cascata */
    const Z = 344, sc = 7, yb1 = Z - 100*A1*sc, yb2 = yb1 - 100*A2*sc;
    const rect = (x, y0, y1, n, op) => `<rect x="${x}" y="${Math.min(y0,y1).toFixed(1)}" width="36" height="${Math.abs(y1-y0).toFixed(1)}" rx="2" fill="var(--bc)" fill-opacity="${op||.85}" ${D.dat({s:n,n})}/>`;
    return `
    ${D.plate({x:20,y:26,w:450,h:258,label:'FLUXOS DESCONTADOS · T = 10 ANOS',s:0,n:0,hot:[0,1]})}
    ${D.txt(245,60,'P(y) = Σ '+sb('CF','t')+' / (1+y)'+sb('',null,'t')+' = 100,00',{c:'tmb',s:0,n:0,hot:[0,1]})}
    ${D.txt(64,110,'VP de cada fluxo, por 100 de face',{c:'t2',a:'start',s:0,n:0})}
    ${D.txt(64,128,sb('w','t')+' = '+sb('VP','t')+' / P: pesos que somam 1',{c:'t2',a:'start',s:1,n:1,hot:[1]})}
    ${D.bars({x:52,y:92,w:392,h:132,vals:PV,max:PV[T-1],gap:8,s:0,n:0})}
    ${D.curve('M46 224 L452 224',{s:0,n:0,col:'#7d8b9b',w:1.4})}
    ${PV.map((_,i)=>D.txt(bxA(i+1),240,String(i+1),{c:'tm',s:0,n:0,size:11})).join('')}
    ${D.txt(bxA(1),224-hA(PV[0])-6,f2(PV[0]),{c:'tm',s:0,n:0,size:11})}
    ${D.txt(bxA(T),86,f2(PV[T-1]),{c:'tm',s:0,n:0,size:11})}
    ${D.curve(`M${xF.toFixed(1)} 96 L${xF.toFixed(1)} 246`,{c:'dash',s:1,n:1})}
    <g class="bx" ${D.dat({s:1,n:1})}><path class="sh" d="M${xF.toFixed(1)} 247 L${(xF-12).toFixed(1)} 266 L${(xF+12).toFixed(1)} 266 Z"/></g>
    ${D.txt(xF-20,262,sb('D','Mac')+' = Σ t·'+sb('w','t')+' = '+f2(K.Dmac)+' anos',{c:'tmb',a:'end',s:1,n:1,hot:[1]})}

    ${E([[452,150],[528,150]],{s:2,n:2,label:'P(y)',lx:490,ly:143})}
    ${D.plate({x:490,y:26,w:450,h:258,label:'PREÇO × YIELD',s:2,n:2,hot:[2,3]})}
    ${D.curve('M540 264 L926 264',{s:2,n:2,col:'#7d8b9b',w:1.4})}
    ${D.curve('M540 264 L540 70',{s:2,n:2,col:'#7d8b9b',w:1.4})}
    ${[.05,.10,.15,.20].map(y=>D.txt(X(y),279,Math.round(y*100)+'%',{c:'tm',s:2,n:2,size:11})).join('')}
    ${[100,150].map(P=>D.txt(533,Yp(P)+4,String(P),{c:'tm',a:'end',s:2,n:2,size:11})).join('')}
    ${D.txt(533,80,'P',{c:'tx',a:'end',s:2,n:2})}
    ${D.curve(path(fEx,.02,.20),{s:2,n:2,col:'#2c3e50',w:2.6})}
    ${D.txt(700,166,'P(y) exato',{c:'t2',a:'start',s:2,n:2})}
    ${D.curve(path(fT,.02,.18),{s:2,n:2,w:2})}
    ${D.curve(`M${X(Y0).toFixed(1)} ${Yp(100).toFixed(1)} L${X(Y0).toFixed(1)} 264`,{c:'dash',s:2,n:2,col:'#7d8b9b',w:1.2})}
    <g class="bx" ${D.dat({s:2,n:2})}><circle cx="${X(Y0).toFixed(1)}" cy="${Yp(100).toFixed(1)}" r="5.5"/></g>
    ${D.txt(698,207,sb('y','0')+' = 10%',{c:'tm',a:'end',s:2,n:2,size:11})}
    ${D.curve('M700 57 L724 57',{s:2,n:2,w:3})}
    ${D.txt(732,61,'tangente: '+sb('D','mod')+' = '+f2(K.D),{c:'tmb',a:'start',s:2,n:2,hot:[2]})}
    ${D.txt(732,79,'DV01 = '+f2(K.D*K.P*1e-4,4)+' por 100',{c:'t2',a:'start',s:2,n:2,hot:[2]})}
    ${D.curve(path(fP,.02,.20),{s:3,n:3,w:2})}
    ${D.curve('M700 109 L724 109',{s:3,n:3,w:3})}
    ${D.txt(732,113,'parábola: C = '+f2(K.C,1),{c:'tmb',a:'start',s:3,n:3,hot:[3]})}
    ${D.txt(732,131,'curvatura positiva',{c:'t2',a:'start',s:3,n:3,hot:[3]})}

    ${E([[660,284],[660,332]],{s:4,n:4,label:sb('D','mod')+', C',lx:668,ly:322,la:'start'})}
    ${D.plate({x:490,y:304,w:450,h:250,label:'TAYLOR · Δy = +300 bp',s:4,n:4,hot:[4]})}
    ${D.box({x:510,y:334,w:220,h:46,t:'−'+sb('D','mod')+' · Δy',sub:'−'+f2(K.D)+' × 0,03 = '+pct(A1),s:4,n:4})}
    ${D.op({x:620,y:393,r:10,t:'+',s:4,n:4})}
    ${D.box({x:510,y:406,w:220,h:46,t:'½ · C · Δy²',sub:'½ × '+f2(K.C,1)+' × 0,03² = '+pct(A2,2,true),s:4,n:4,badge:false})}
    ${D.op({x:620,y:465,r:10,t:'=',s:4,n:4})}
    ${D.box({x:510,y:478,w:220,h:46,t:'ΔP/P ≈ '+pct(A1+A2),sub:'aproximação de 2ª ordem',c:'dark',s:4,n:4,badge:false})}
    ${D.curve(`M760 ${Z} L926 ${Z}`,{s:4,n:4,col:'#7d8b9b',w:1.3})}
    ${D.txt(754,Z+4,'0',{c:'tm',a:'end',s:4,n:4,size:11})}
    ${rect(772,Z,yb1,4)}${rect(830,yb1,yb2,4,.55)}${rect(888,Z,yb2,4)}
    ${D.curve(`M808 ${yb1.toFixed(1)} L830 ${yb1.toFixed(1)}`,{c:'dash',s:4,n:4,w:1.2})}
    ${D.curve(`M866 ${yb2.toFixed(1)} L888 ${yb2.toFixed(1)}`,{c:'dash',s:4,n:4,w:1.2})}
    ${D.txt(790,505,f2(100*A1),{c:'tm',s:4,n:4,hot:[4],size:11})}
    ${D.txt(848,505,'+'+f2(100*A2),{c:'tm',s:4,n:4,hot:[4],size:11})}
    ${D.txt(906,505,f2(100*(A1+A2)),{c:'tm',s:4,n:4,hot:[4],size:11})}
    ${D.txt(790,522,'1ª',{c:'t2',s:4,n:4})}${D.txt(848,522,'2ª',{c:'t2',s:4,n:4})}${D.txt(906,522,'soma',{c:'t2',s:4,n:4})}

    ${E([[510,501],[482,501],[482,429],[457,429]],{s:5,n:5})}
    ${D.plate({x:20,y:304,w:450,h:250,label:'RESTO DE LAGRANGE E DECISÃO',s:5,n:5,hot:[5]})}
    ${D.box({x:255,y:334,w:200,h:46,t:'exato: '+pct(EX),sub:'P(y + Δy) / P − 1',s:5,n:5})}
    ${E([[355,380],[355,404]],{s:5,n:5})}
    ${D.box({x:255,y:406,w:200,h:46,t:sb('R','2')+' = '+f2(100*RES)+' p.p.',sub:'exato − aproximação',c:'gold',s:5,n:5,badge:false})}
    ${D.txt(345,490,'|'+sb('R','2')+'| ≤ '+sb('M','3')+'|Δy|³/6 = '+f2(100*K.M3*DY*DY*DY/6)+' p.p.',{c:'tmb',s:5,n:5,hot:[5]})}
    ${D.txt(345,510,'cota de Lagrange com sup |P‴| / P',{c:'t2',s:5,n:5})}
    ${E([[255,429],[238,429],[238,357],[222,357]],{s:5,n:5})}
    ${D.box({x:40,y:334,w:180,h:46,t:'erro aceitável?',sub:'|'+sb('R','2')+'| ≤ tolerância',c:'gold',s:5,n:5,badge:false})}
    ${E([[130,380],[130,410]],{s:5,n:5,label:'sim',lx:140,ly:399,la:'start'})}
    ${D.box({x:40,y:410,w:180,h:40,t:'hedge por DV01 e C',s:5,n:5,badge:false,fs:13})}
    ${E([[40,357],[30,357],[30,500],[40,500]],{s:5,n:5,label:'não',lx:36,ly:476,la:'start'})}
    ${D.box({x:40,y:480,w:180,h:40,t:'reavaliação completa',c:'dark',s:5,n:5,badge:false,fs:13})}
    `;
  },
  steps:[
    {t:'Preço descontado', d:'$P(y)$ como soma de VPs', cap:'Um título de 10 anos com cupom anual de 10%, negociado a yield de 10%, vale a soma dos fluxos descontados: P = 100. Cada barra é o valor presente de um fluxo; o último, que inclui o principal, pesa 42% do preço.',
      ex:'P=\\tfrac{10}{1{,}1}+\\tfrac{10}{1{,}1^{2}}+\\dots+\\tfrac{110}{1{,}1^{10}}=100{,}00'},
    {t:'Duration Macaulay', d:'centro de massa dos fluxos', cap:'Dividindo cada VP pelo preço, os pesos w<sub>t</sub> somam 1 e a duration de Macaulay é o prazo médio ponderado: o ponto de equilíbrio da gangorra. Aqui D<sub>Mac</sub> = 6,76 anos, bem antes do vencimento de 10 anos.',
      ex:'D_{\\text{Mac}}=\\sum_t t\\,w_t=0{,}09+0{,}17+\\dots+4{,}24=6{,}76'},
    {t:'Derivada: duration', d:'$D_{\\text{mod}}=-P\'/P$', cap:'A derivada do preço em relação ao yield é a inclinação da tangente; dividida por −P, vira a duration modificada D<sub>mod</sub> = D<sub>Mac</sub>/(1+y) = 6,14. Em dinheiro, o DV01 é a perda por 1 bp: 0,0614 por 100 de face.',
      ex:'D_{\\text{mod}}=6{,}76/1{,}10=6{,}14;\\ \\text{DV01}=0{,}0614'},
    {t:'Convexidade', d:'$C=P\'\'/P$', cap:'A segunda derivada mede a curvatura: C = Σ t(t+1)w<sub>t</sub>/(1+y)² = 52,8. A curva de preço fica acima da tangente nos dois sentidos, então a convexidade positiva sempre favorece quem detém o título.',
      ex:'C=\\tfrac{1}{1{,}1^{2}}\\sum_t t(t+1)\\,w_t=52{,}8'},
    {t:'Taylor 2ª ordem', d:'termo linear + quadrático', cap:'Taylor em torno do yield atual soma os dois termos. Num choque de +300 bp, a duration prevê −18,43% e a convexidade devolve +2,38%: a aproximação de 2ª ordem fica em −16,06%.',
      ex:'-6{,}14(0{,}03)+\\tfrac12(52{,}8)(0{,}03)^{2}=-16{,}06\\%'},
    {t:'Resto de Lagrange', d:'erro e decisão', cap:'A reavaliação exata dá −16,28%, e o resto de Lagrange, −0,22 p.p., respeita a cota dada pelo sup de |P‴|. Se o resto cabe na tolerância, o hedge por DV01 e convexidade basta; senão, reavalia-se a carteira inteira.',
      ex:'R_2=-16{,}28\\%-(-16{,}06\\%)=-0{,}22\\text{ p.p.}'}
  ],
  fm:[
    {n:0, tex:'P(y)=\\sum_{t=1}^{T}\\frac{CF_t}{(1+y)^{t}}=100', lbl:'preço como soma dos fluxos descontados'},
    {n:1, tex:'D_{\\text{Mac}}=\\sum_{t=1}^{T}t\\,w_t,\\quad w_t=\\frac{CF_t\\,(1+y)^{-t}}{P}', lbl:'prazo médio ponderado pelo valor presente'},
    {n:2, tex:'D_{\\text{mod}}=-\\frac{P\'(y)}{P}=\\frac{D_{\\text{Mac}}}{1+y}', lbl:'1º coeficiente de Taylor: a duration modificada'},
    {n:3, tex:'C=\\frac{P\'\'(y)}{P}=\\frac{\\sum_t t(t+1)\\,w_t}{(1+y)^{2}}', lbl:'2º coeficiente de Taylor: a convexidade'},
    {n:4, tex:'\\frac{\\Delta P}{P}\\approx-D_{\\text{mod}}\\,\\Delta y+\\tfrac12\\,C\\,(\\Delta y)^{2}', lbl:'expansão de 2ª ordem em torno do yield atual'},
    {n:5, tex:'R_2=\\frac{P\'\'\'(\\xi)}{6P}(\\Delta y)^{3},\\ \\ \\xi\\in(y,\\,y+\\Delta y)', lbl:'resto de Lagrange: o erro da aproximação'}
  ],
  charts:[
    {name:'Choque × variação de preço', prov:'calc', note:'Título de 10 anos, cupom anual de 10% e yield inicial de 10%, reavaliado exatamente a cada choque. A duration exagera perdas na alta e subestima ganhos na queda; com a convexidade, o erro quase some.',
      fn: api => {
        const S = []; for (let b=-400; b<=400; b+=10) S.push(b);
        const ex = S.map(b => [b, 100*(price(Y0+b/1e4)/K.P - 1)]);
        const a1 = S.map(b => [b, -100*K.D*b/1e4]);
        const a2 = S.map(b => { const d = b/1e4; return [b, 100*(-K.D*d + .5*K.C*d*d)]; });
        const e3 = ex.find(p => p[0]===300)[1];
        return DL.C.lines({xmin:-400, xmax:400, ymin:-30, ymax:35, xl:'choque no yield (bp)', yl:'ΔP/P (%)', xt:[-400,-200,0,200,400], yt:[-30,-20,-10,0,10,20,30],
          xf:v => String(v).replace('-','−'), yf:v => String(v).replace('-','−'), tf:v => api.nf(v,2)+'%',
          series:[{name:'reavaliação exata', pts:ex, col:DL.SER[0], w:2.6},{name:'1ª ordem (duration)', pts:a1, col:DL.SER[5], dash:[6,4]},{name:'2ª ordem (+ convexidade)', pts:a2, col:DL.SER[1]}],
          points:[{x:300, y:e3, label:api.nf(e3,2).replace('-','−')+'%', col:DL.SER[0], dx:-58, dy:18}], dur:2400})(api);
      }},
    {name:'Erro × prazo', prov:'calc', note:'Erro absoluto das aproximações num choque de +300 bp, para títulos de 1 a 30 anos com cupom de 10% ao par. O erro da 1ª ordem cresce com o quadrado do prazo; o resto de 2ª ordem fica abaixo de 1 p.p. até uns 25 anos.',
      fn: api => {
        const e1 = [], e2 = [];
        for (let n=1; n<=30; n++){ const k = sens(CUP,n,Y0), ex = price(Y0+DY,CUP,n)/k.P - 1;
          e1.push([n, 100*Math.abs(ex + k.D*DY)]); e2.push([n, 100*Math.abs(ex + k.D*DY - .5*k.C*DY*DY)]); }
        return DL.C.lines({xmin:1, xmax:30, ymin:0, ymax:6, xl:'prazo do título (anos)', yl:'|erro| (p.p.)', xt:[1,5,10,15,20,25,30], yt:[0,1,2,3,4,5,6], endLabels:true, tf:v => api.nf(v,3),
          series:[{name:'1ª ordem', pts:e1, col:DL.SER[5]},{name:'2ª ordem', pts:e2, col:DL.SER[1]}]})(api);
      }}
  ],
  cards:{
    oque:'Expansão de Taylor do preço de um título em torno do yield atual: o 1º coeficiente é a duration modificada, o 2º é a convexidade e o resto de Lagrange cota o erro.',
    intuicao:'A duration é a inclinação da curva preço × yield; a convexidade, sua curvatura. Para choques pequenos a reta basta; para choques grandes, a parábola e depois a reavaliação.',
    quando:'DV01 e limites de sensibilidade, imunização de Redington (mesma duration, convexidade do ativo maior), IRRBB e choques de estresse paralelos.',
    limite:'Choques paralelos e pequenos; títulos com opção ou pré-pagamento têm convexidade negativa, e curvas que mudam de forma pedem key-rate durations ou reavaliação completa.',
    custo:'Fechado: O(T) operações por título. Por diferenças centrais, três reavaliações por fator; com AAD, uma passada adjunta.'
  },
  refs:[
    {k:'paper', t:'Macaulay, F. R. (1938). Some Theoretical Problems Suggested by the Movements of Interest Rates, Bond Yields and Stock Prices in the United States since 1856. NBER.', u:'https://www.nber.org/books-and-chapters/some-theoretical-problems-suggested-movements-interest-rates-bond-yields-and-stock-prices-united'},
    {k:'paper', t:'Redington, F. M. (1952). Review of the Principles of Life-Office Valuations. Journal of the Institute of Actuaries, 78(3), 286–340.', u:'https://doi.org/10.1017/S0020268100052811'},
    {k:'read', t:'Basel Committee on Banking Supervision (2016). Interest rate risk in the banking book (IRRBB).', u:'https://www.bis.org/bcbs/publ/d368.htm'}
  ],
  books:[]
});
})();
