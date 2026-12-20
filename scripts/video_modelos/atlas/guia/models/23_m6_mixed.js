/* Modelos Mistos e Hierárquicos (guia, cap. 23) — BLUP e encolhimento da taxa de default de 8 agências (dados ILUSTRATIVOS).
   Intercepto aleatório: ȳj | bj ~ N(μ + bj, σ²/nj), bj ~ N(0, σb²). σ² = p̄(1−p̄) (binomial, tratada como conhecida); σb² por momentos
   (DerSimonian–Laird); μ̂ por mínimos quadrados generalizados; λj = nj/(nj + σ²/σb²); BLUP = λj ȳj + (1−λj) μ̂.
   Conferido em Python (numpy): p̄ = 5,634%, Q = 25,87, σb² = 7,858e−4 (σb = 2,80 p.p.), ρ = 1,46%, k = 67,66, μ̂ = 6,618%,
   BLUP A1 = 9,671%, A2 = 4,361%, A8 = 3,743%; ordem muda em 4 de 8 agências. */
(function(){
const NJ = [20,35,60,90,150,220,400,800], DJ = [4,0,5,4,14,13,32,28], J = 8;
const NA = NJ.map((_,i) => 'A'+(i+1));
const Y = DJ.map((d,i) => d/NJ[i]), PB = DJ.reduce((s,v) => s+v, 0)/NJ.reduce((s,v) => s+v, 0), S2 = PB*(1-PB);
const WJ = NJ.map(n => n/S2), SW = WJ.reduce((s,v) => s+v, 0), YW = WJ.reduce((s,w,i) => s + w*Y[i], 0)/SW;
const Q = WJ.reduce((s,w,i) => s + w*Math.pow(Y[i]-YW, 2), 0), DEN = SW - WJ.reduce((s,w) => s + w*w, 0)/SW;
const TAU2 = Math.max(0, (Q-(J-1))/DEN), TAU = Math.sqrt(TAU2), RHO = TAU2/(TAU2+S2), KK = S2/TAU2;
const WR = NJ.map(n => 1/(TAU2 + S2/n)), MU = WR.reduce((s,w,i) => s + w*Y[i], 0)/WR.reduce((s,w) => s+w, 0);
const LAM = NJ.map(n => n/(n+KK)), BLUP = Y.map((y,i) => LAM[i]*y + (1-LAM[i])*MU);
const PSD = LAM.map(l => Math.sqrt(TAU2*(1-l))), SEJ = NJ.map(n => Math.sqrt(S2/n));
const rk = a => a.map(v => a.filter(w => w > v).length + 1), RR = rk(Y), RB = rk(BLUP), NCH = RR.filter((r,i) => r !== RB[i]).length;
const DE = m => 1 + (m-1)*RHO;
const lamN = n => n/(n+KK);
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pc = (v, d=1) => f(100*v, d) + '%';

DL.model({
  id:'mixed', name:'Modelos Mistos', full:'Intercepto aleatório, BLUP e encolhimento por agência', year:1982,
  authors:'Nan M. Laird & James H. Ware', venue:'Biometrics',
  fam:'m6', tipo:'sup', apps:['tab'],
  summary:'Uma agência com 20 contratos e 4 defaults mostra 20% de inadimplência, mas o BLUP do modelo misto a puxa para '+pc(BLUP[0])+': o encolhimento separa risco da agência de ruído amostral.',
  diaTitle:'taxas por agência, variância entre grupos, fator de encolhimento, BLUP, equações de Henderson e ranking',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const sb = D.sb;
    const E = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`, {s:n, n, col:col||'#7d8b9b', w:1.3});
    const vline = (x, y1, y2, n, col, dash) => D.curve(`M${x} ${y1} L${x} ${y2}`, {s:n, n, col:col||'#7d8b9b', w:1.2, c:dash?'dash':''});
    const path = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');
    const dot = (x, y, s, r, col, hot) => `<g class="bx dark" ${D.dat({s, n:s, hot:hot||[]})}><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" ${col?`fill="${col}"`:''}/></g>`;
    const cell = (x, y, w, h, c, o) => `<g class="bx ${c}" ${D.dat(o)}><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/></g>`;
    /* P1 */
    const RX = v => 108 + (v+10)/40*188, RY = i => 70 + i*19;
    /* P2 */
    const DX = m => 372 + m/200*228, DY = v => 140 - (v-1)*26;
    /* P3 */
    const LY = v => 164 - 100*v;
    /* P4 */
    const YY = v => 480 - 7*v, XL = 100, XR = 240;
    /* P5 */
    const SCL = 170/(800+KK), RY5 = i => 336 + i*19;
    /* P6 */
    const RY6 = i => 362 + i*17;
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'TAXA BRUTA POR AGÊNCIA',s:0,n:0,hot:[0]})}
    ${D.txt(24,56,'agência · n',{c:'t2',a:'start',s:0,n:0,size:10.5})}${D.txt(202,56,'default observado (%)',{c:'t2',s:0,n:0,size:10.5})}
    ${hline(104,298,222,0)}${vline(RX(0),60,222,0)}${vline(RX(PB*100),60,222,0,'#c9a24a',true)}
    ${[-10,0,10,20,30].map(v => D.txt(RX(v),236,String(v),{c:'tm',s:0,n:0,size:10})).join('')}
    ${NJ.map((n,i) => D.txt(24,RY(i)+4,NA[i]+' · '+n,{c:'tmb',a:'start',s:0,n:0,size:10.5})).join('')}
    ${NJ.map((n,i) => { const lo = Math.max(-10, 100*Y[i]-196*SEJ[i]), hi = Math.min(30, 100*Y[i]+196*SEJ[i]); return D.curve(`M${RX(lo).toFixed(1)} ${RY(i)} L${RX(hi).toFixed(1)} ${RY(i)}`,{s:0,n:0,col:'#9aa7b5',w:2}); }).join('')}
    ${NJ.map((n,i) => dot(RX(100*Y[i]), RY(i), 0, 4.2, null, i === 0 || i === 1 ? [0] : [])).join('')}
    ${D.txt(RX(PB*100)+4,68,'p̄',{c:'tm',a:'start',s:0,n:0,size:10.5})}
    ${D.txt(165,254,'ponto: taxa bruta ȳⱼ · barra: ±1,96·√(σ²/nⱼ)',{c:'t2',s:0,n:0,size:10.5})}
    ${D.txt(165,270,'p̄ = '+f(100*PB,2)+'% · σ² = p̄(1−p̄) = '+f(S2,4),{c:'tmb',s:0,n:0,hot:[0],size:11})}

    ${E([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'VARIÂNCIA ENTRE AGÊNCIAS',s:1,n:1,hot:[1]})}
    ${D.txt(490,54,'efeito de desenho DE = 1 + (m−1)ρ',{c:'t2',s:1,n:1,size:10.5})}
    ${vline(372,60,140,1)}${hline(372,604,140,1)}
    ${[1,2,3,4].map(v => D.txt(366,DY(v)+4,String(v),{c:'tm',a:'end',s:1,n:1,size:10})).join('')}
    ${[0,50,100,150,200].map(m => D.txt(DX(m),153,String(m),{c:'tm',s:1,n:1,size:10})).join('')}
    ${D.txt(488,166,'m contratos por agência',{c:'t2',s:1,n:1,size:10.5})}
    ${D.curve(path(Array.from({length:41}, (_,i) => [DX(i*5), DY(DE(Math.max(1,i*5)))])),{s:1,n:1,w:2.6})}
    ${dot(DX(50), DY(DE(50)), 1, 4.2, null, [1])}${D.txt(DX(50)+6,DY(DE(50))+16,'m = 50: '+f(DE(50),2),{c:'tmb',a:'start',s:1,n:1,size:10.5,hot:[1]})}
    ${D.txt(480,188,'wⱼ = nⱼ/σ² · ȳ_w = '+f(100*YW,2)+'% (ponderada)',{c:'tm',s:1,n:1,size:11})}
    ${D.txt(480,206,'Q = Σ wⱼ(ȳⱼ−ȳ_w)² = '+f(Q,2)+' (gl = '+(J-1)+')',{c:'tm',s:1,n:1,size:11})}
    ${D.txt(480,224,'σ̂_b² = (Q−7)/(Σw−Σw²/Σw) = '+f(TAU2,6),{c:'tmb',s:1,n:1,hot:[1],size:11})}
    ${D.txt(480,242,'σ̂_b = '+f(100*TAU,2)+' p.p. · ρ = '+pc(RHO,2),{c:'tmb',s:1,n:1,hot:[1],size:11})}
    ${D.txt(480,260,'correlação intraclasse pequena, efeito real',{c:'t2',s:1,n:1})}

    ${E([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'FATOR DE ENCOLHIMENTO λⱼ',s:2,n:2,hot:[2]})}
    ${(() => { const LXs = n => 684 + (Math.log10(n)-1)/2*230; return `
    ${vline(680,60,164,2)}${hline(680,918,164,2)}
    ${[0,.5,1].map(v => D.txt(674,LY(v)+4,f(v,1),{c:'tm',a:'end',s:2,n:2,size:10})).join('')}
    ${[10,100,1000].map(n => D.txt(LXs(n),178,String(n),{c:'tm',s:2,n:2,size:10})).join('')}
    ${D.txt(795,192,'contratos nⱼ (escala log)',{c:'t2',s:2,n:2,size:10.5})}
    ${vline(LXs(KK),64,164,2,'#c9a24a',true)}${D.txt(LXs(KK)-4,74,'k = '+f(KK,1),{c:'tmb',a:'end',s:2,n:2,size:10.5})}
    ${D.curve(path(Array.from({length:61}, (_,i) => { const n = Math.pow(10, 1 + i/30); return [LXs(n), LY(lamN(n))]; })),{s:2,n:2,w:2.6})}
    ${NJ.map((n,i) => dot(LXs(n), LY(LAM[i]), 2, 3.6, null, i === 0 || i === 7 ? [2] : [])).join('')}
    ${NJ.map((n,i) => D.txt(LXs(n)+(i < 4 ? 3 : -2),LY(LAM[i])+(i < 4 ? -9 : 15),(i === 0 || i === 7 ? NA[i]+' ' : '')+String(Math.round(100*LAM[i]))+'%',{c:i === 0 || i === 7 ? 'tmb' : 'tm',s:2,n:2,size:10,hot:i === 0 || i === 7 ? [2] : []})).join('')}`; })()}
    ${D.txt(795,212,'λⱼ = nⱼ/(nⱼ + σ²/σ_b²)',{c:'tmb',s:2,n:2,hot:[2],size:11.5})}
    ${D.txt(795,230,'k = σ²/σ_b² = '+f(KK,1)+' contratos virtuais',{c:'tm',s:2,n:2,size:11})}
    ${D.txt(795,248,'metade do peso própria quando nⱼ = k',{c:'t2',s:2,n:2})}
    ${D.txt(795,266,'A1: λ = '+f(LAM[0],2)+' · A8: λ = '+f(LAM[7],2),{c:'t2',s:2,n:2,hot:[2]})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'BLUP · ENCOLHIMENTO',s:3,n:3,hot:[3]})}
    ${D.txt(XL,332,'bruta ȳⱼ',{c:'tm',s:3,n:3,size:10.5})}${D.txt(XR,332,'BLUP',{c:'tm',s:3,n:3,size:10.5})}
    ${vline(XL,340,486,3)}${vline(XR,340,486,3)}
    ${D.curve(`M${XL} ${YY(100*MU).toFixed(1)} L${XR} ${YY(100*MU).toFixed(1)}`,{s:3,n:3,col:'#c9a24a',w:1.2,c:'dash'})}
    ${NJ.map((n,i) => D.curve(`M${XL} ${YY(100*Y[i]).toFixed(1)} L${XR} ${YY(100*BLUP[i]).toFixed(1)}`,{s:3,n:3,col:i === 0 || i === 1 ? undefined : '#9aa7b5',w:i === 0 || i === 1 ? 2.6 : 1.6})).join('')}
    ${NJ.map((n,i) => dot(XL, YY(100*Y[i]), 3, 3.4, null, i === 0 || i === 1 ? [3] : []) + dot(XR, YY(100*BLUP[i]), 3, 3.4, null, [])).join('')}
    ${[0,1,7].map(i => D.txt(XL-8,YY(100*Y[i])+4,NA[i]+' '+f(100*Y[i],1),{c:'tmb',a:'end',s:3,n:3,size:10.5,hot:i < 2 ? [3] : []})).join('')}
    ${[[0,0],[1,-2],[7,11]].map(([i,dy]) => D.txt(XR+8,YY(100*BLUP[i])+4+dy,f(100*BLUP[i],1),{c:'tmb',a:'start',s:3,n:3,size:10.5,hot:i < 2 ? [3] : []})).join('')}
    ${D.txt(XR+8,YY(100*MU)+4,'μ̂ '+f(100*MU,2),{c:'tm',a:'start',s:3,n:3,size:10.5})}
    ${D.txt(165,506,'A1: '+f(100*Y[0],1)+'% → '+f(100*BLUP[0],1)+'% · A2: '+f(100*Y[1],1)+'% → '+f(100*BLUP[1],1)+'%',{c:'tmb',s:3,n:3,hot:[3],size:11})}
    ${D.txt(165,523,'b̂ⱼ = λⱼ(ȳⱼ − μ̂): puxa para μ̂ = '+f(100*MU,2)+'%',{c:'tm',s:3,n:3,size:11})}
    ${D.txt(165,539,'quanto menor nⱼ, mais forte o encolhimento',{c:'t2',s:3,n:3})}

    ${E([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'EQUAÇÕES DE HENDERSON',s:4,n:4,hot:[4]})}
    ${cell(372,319,10,10,'soft',{s:4,n:4,hot:[]})}${D.txt(386,328,'nⱼ dados',{c:'tm',a:'start',s:4,n:4,size:10.5})}${cell(468,319,10,10,'gold',{s:4,n:4,hot:[]})}${D.txt(482,328,'k prior',{c:'tm',a:'start',s:4,n:4,size:10.5})}${D.txt(600,328,'λ',{c:'tm',a:'end',s:4,n:4,size:10.5})}
    ${NJ.map((n,i) => D.txt(366,RY5(i)+14,NA[i],{c:'tmb',a:'end',s:4,n:4,size:10.5}) + cell(372,RY5(i)+4,Math.max(2,n*SCL),14,'soft',{s:4,n:4,hot:[]}) + cell(372+n*SCL,RY5(i)+4,KK*SCL,14,'gold',{s:4,n:4,hot:i === 0 ? [4] : []}) + D.txt(372+(n+KK)*SCL+6,RY5(i)+15,pc(LAM[i],0),{c:'tm',a:'start',s:4,n:4,size:10.5})).join('')}
    ${D.txt(480,506,'diag(Zᵀ R⁻¹ Z + G⁻¹)·σ² = nⱼ + k',{c:'tmb',s:4,n:4,hot:[4],size:11})}
    ${D.txt(480,524,'k = '+f(KK,1)+': prior vale '+Math.round(KK)+' contratos (ridge)',{c:'tm',s:4,n:4,size:11})}
    ${D.txt(480,542,'b̂ⱼ = nⱼ(ȳⱼ−μ̂)/(nⱼ+k)',{c:'t2',s:4,n:4,hot:[4]})}

    ${E([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'RANKING · BRUTO × BLUP',s:5,n:5,hot:[5]})}
    ${[['ag.',668,'start'],['n',724,'end'],['bruta %',786,'end'],['rk',812,'end'],['BLUP %',864,'end'],['rk',890,'end'],['±dp',926,'end']].map(([t,x,a]) => D.txt(x,338,t,{c:'t2',a,s:5,n:5,size:10.5})).join('')}
    ${hline(662,928,344,5)}
    ${NJ.map((n,i) => { const ch = RR[i] !== RB[i]; return (ch ? cell(660,RY6(i)-12,270,16,'gold',{s:5,n:5,hot:[]}) : '')
      + D.txt(668,RY6(i),NA[i],{c:'tmb',a:'start',s:5,n:5,size:10.5})
      + D.txt(724,RY6(i),String(n),{c:'tm',a:'end',s:5,n:5,size:10.5})
      + D.txt(786,RY6(i),f(100*Y[i],1),{c:'tm',a:'end',s:5,n:5,size:10.5})
      + D.txt(812,RY6(i),String(RR[i]),{c:'tm',a:'end',s:5,n:5,size:10.5})
      + D.txt(864,RY6(i),f(100*BLUP[i],1),{c:'tmb',a:'end',s:5,n:5,size:10.5})
      + D.txt(890,RY6(i),String(RB[i]),{c:'tmb',a:'end',s:5,n:5,size:10.5})
      + D.txt(926,RY6(i),'±'+f(100*PSD[i],1),{c:'tm',a:'end',s:5,n:5,size:10.5}); }).join('')}
    ${D.txt(795,508,'ordem muda em '+NCH+' de 8 agências (dourado)',{c:'tmb',s:5,n:5,hot:[5],size:11})}
    ${D.txt(795,526,'dp = √(σ_b²(1−λⱼ)): incerteza do efeito',{c:'tm',s:5,n:5,size:11})}
    ${D.txt(795,544,'0 default em 35 contratos não é risco zero',{c:'t2',s:5,n:5,hot:[5]})}
    `;
  },
  steps:[
    {t:'Taxa por agência', d:'$\\bar y_j$ e seu erro', cap:`Oito agências, de 20 a 800 contratos. A taxa bruta vai de ${f(100*Y[1],1)}% a ${f(100*Y[0],1)}%, mas a barra de ±1,96·√(σ²/nⱼ) mostra que as pequenas dizem pouco: A1 tem 4 defaults em 20 contratos e intervalo de ±${f(196*SEJ[0],1)} p.p.`,
      ex:'\\bar y_1=\\tfrac{4}{20}='+tx(100*Y[0],1)+'\\%;\\ \\ \\mathrm{ep}='+tx(100*SEJ[0],1)+'\\text{ p.p.}'},
    {t:'Variância entre', d:'$\\sigma_b^2,\\ \\rho$', cap:`Com Q = ${f(Q,2)} para 7 graus de liberdade, a heterogeneidade é maior que o acaso: σ̂_b² = ${f(TAU2,6)} (σ_b = ${f(100*TAU,2)} p.p.) e ρ = ${pc(RHO,2)}. Com 50 contratos por agência, o efeito de desenho é ${f(DE(50),2)}.`,
      ex:'\\hat\\sigma_b^2=\\tfrac{'+tx(Q,2)+'-7}{'+tx(DEN,0)+'}='+tx(TAU2,6)},
    {t:'Encolhimento', d:'$\\lambda_j=n_j/(n_j+k)$', cap:`O peso dos dados próprios é λⱼ = nⱼ/(nⱼ + σ²/σ_b²), com k = σ²/σ_b² = ${f(KK,1)}. A1 (20 contratos) fica com λ = ${f(LAM[0],2)}; A8 (800) com ${f(LAM[7],2)}. Com nⱼ = k, o grupo pesa 50%.`,
      ex:'\\lambda_1=\\tfrac{20}{20+'+tx(KK,1)+'}='+tx(LAM[0],2)},
    {t:'BLUP', d:'$\\hat\\mu+\\hat b_j$', cap:`O preditor melhor linear não viesado combina o grupo e a carteira: A1 vai de ${f(100*Y[0],1)}% para ${f(100*BLUP[0],1)}% e A2, de ${f(100*Y[1],1)}% para ${f(100*BLUP[1],1)}%, ambas em direção a μ̂ = ${f(100*MU,2)}%. A8, com mais dados, quase não se move.`,
      ex:'\\hat\\mu+\\hat b_1='+tx(LAM[0],2)+'\\times'+tx(100*Y[0],1)+'+'+tx(1-LAM[0],2)+'\\times'+tx(100*MU,2)+'='+tx(100*BLUP[0],1)},
    {t:'Henderson', d:'$Z^\\top R^{-1}Z+G^{-1}$', cap:`Nas equações de Henderson, G⁻¹ soma k = ${f(KK,1)} à diagonal nⱼ: é um ridge, como se a carteira desse ${Math.round(KK)} contratos de prior a cada agência. Resolvendo, b̂ⱼ = nⱼ(ȳⱼ − μ̂)/(nⱼ + k).`,
      ex:'\\hat b_1=\\tfrac{20\\,('+tx(100*Y[0],1)+'-'+tx(100*MU,2)+')}{20+'+tx(KK,1)+'}='+tx(100*(BLUP[0]-MU),2)},
    {t:'Ranking', d:'$\\hat b_j\\pm\\sqrt{\\sigma_b^2(1-\\lambda_j)}$', cap:`Rankear pela taxa bruta premia e pune o acaso: pelo BLUP, a ordem muda em ${NCH} das 8 agências, e as incertezas (±${f(100*PSD[7],1)} a ±${f(100*PSD[0],1)} p.p.) mostram quem pode ser distinguido. Zero default em 35 contratos vira ${f(100*BLUP[1],1)}%, não 0%.`,
      ex:'\\mathrm{dp}_1=\\sqrt{'+tx(TAU2,6)+'\\,(1-'+tx(LAM[0],2)+')}='+tx(100*PSD[0],2)+'\\text{ p.p.}', ms:5400}
  ],
  fm:[
    {n:0, tex:'y_{ij}=\\mu+b_j+\\varepsilon_{ij},\\quad b_j\\sim\\mathcal N(0,\\sigma_b^2)', lbl:'intercepto aleatório por agência'},
    {n:1, tex:'\\hat\\sigma_b^2=\\frac{Q-(J-1)}{\\sum w-\\sum w^2/\\sum w}', lbl:'variância entre grupos por momentos (DL)'},
    {n:1, tex:'\\rho=\\frac{\\sigma_b^2}{\\sigma_b^2+\\sigma^2},\\quad \\mathrm{DE}=1+(m-1)\\rho', lbl:'correlação intraclasse e efeito de desenho'},
    {n:2, tex:'\\lambda_j=\\frac{n_j}{n_j+\\sigma^2/\\sigma_b^2}', lbl:'fator de encolhimento'},
    {n:3, tex:'\\hat\\mu+\\hat b_j=\\lambda_j\\,\\bar y_j+(1-\\lambda_j)\\,\\hat\\mu', lbl:'BLUP: média ponderada entre grupo e carteira'},
    {n:4, tex:'\\big(Z^\\top R^{-1}Z+G^{-1}\\big)\\hat b=Z^\\top R^{-1}(y-X\\hat\\beta)', lbl:'equações de Henderson: G⁻¹ é um ridge'},
    {n:5, tex:'\\mathrm{Var}(b_j\\mid y)=\\sigma_b^2\\,(1-\\lambda_j)', lbl:'incerteza do efeito previsto'}
  ],
  charts:[
    {name:'Taxa bruta × BLUP', prov:'calc', note:'Taxa bruta e BLUP do modelo misto para as 8 agências (σ² binomial tomada como conhecida, σ_b² por momentos). As agências pequenas, A1 e A2, são as mais puxadas para μ̂ = 6,62%.',
      fn: api => DL.C.bars({cats:NJ.map((n,i) => NA[i]+' (n = '+n+')'), series:[{name:'taxa bruta', vals:Y.map(v => 100*v), col:'#9aa7b5'},{name:'BLUP', vals:BLUP.map(v => 100*v), col:DL.SER[0]}], dec:1, unit:'%', xl:'inadimplência (%)', catHead:'Agência', max:23,
        tipx:i => 'λ = '+api.nf(LAM[i],2)+' · dp do efeito ±'+api.nf(100*PSD[i],1)+' p.p.'})(api)},
    {name:'Peso dos dados próprios', prov:'calc', note:'λ = n/(n + k) para k = σ²/σ_b² = 67,7: a metade do peso só chega com 68 contratos. Os pontos são as 8 agências do diagrama.',
      fn: api => { const pts = Array.from({length:61}, (_,i) => { const n = Math.pow(10, 1 + i/30); return [n, lamN(n)]; });
        return DL.C.lines({xmin:10, xmax:1000, xlog:true, ymin:0, ymax:1, xl:'contratos por agência (escala log)', yl:'λ', xt:[10,100,1000], yt:[0,.25,.5,.75,1], xf:v => String(v), yf:v => api.nf(v,2), tf:v => api.nf(v,3), endLabels:false,
          series:[{name:'λ = n/(n + k)', pts, col:DL.SER[0], w:2.6}], points:NJ.map((n,i) => ({x:n, y:LAM[i], r:4, col:DL.SER[1], label:NA[i], dx:6, dy:-6})), dur:2400})(api); }}
  ],
  cards:{
    oque:'O modelo linear misto separa o efeito médio da carteira (efeitos fixos) do desvio de cada grupo (efeitos aleatórios), e prevê esses desvios por BLUP, com encolhimento.',
    intuicao:'Quem tem poucos dados fala pouco por si: o BLUP mistura a taxa da agência com a da carteira na proporção da confiabilidade de cada uma, e o ranking deixa de premiar o acaso.',
    quando:'PD e LGD por agência, safra, região ou garantia; dados longitudinais e hierárquicos; correlação de ativos por GLMM probit.',
    limite:'Supõe efeitos aleatórios normais e não correlacionados com os regressores (Mundlak testa isso); a variância entre grupos é incerta com poucos grupos, e o teste de σ_b² = 0 está na fronteira.',
    custo:'REML ou ML iterativo, O(J·n) por iteração em intercepto aleatório; GLMM exige quadratura ou Laplace. Em Spark, estatísticas por grupo em agregação e ajuste no driver.'
  },
  refs:[
    {k:'paper', t:'Laird, N. M.; Ware, J. H. (1982). Random-Effects Models for Longitudinal Data. Biometrics, 38(4), 963–974.', u:'https://doi.org/10.2307/2529876'},
    {k:'paper', t:'Henderson, C. R. (1975). Best Linear Unbiased Estimation and Prediction under a Selection Model. Biometrics, 31(2), 423–447.', u:'https://doi.org/10.2307/2529430'},
    {k:'paper', t:'DerSimonian, R.; Laird, N. (1986). Meta-analysis in clinical trials. Controlled Clinical Trials, 7(3), 177–188.', u:'https://doi.org/10.1016/0197-2456(86)90046-2'},
    {k:'paper', t:'Efron, B.; Morris, C. (1975). Data Analysis Using Stein’s Estimator and its Generalizations. Journal of the American Statistical Association, 70(350), 311–319.', u:'https://doi.org/10.1080/01621459.1975.10479864'}
  ],
  books:[]
});
})();
