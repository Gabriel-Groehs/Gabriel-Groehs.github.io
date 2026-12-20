/* Inferência II (guia, cap. 14) — backtest de PD de um rating: H0: PD = 2,5% (n = 1.000 contratos, d = 36 defaults observados, p̂ = 3,6%).
   Neyman–Pearson (H1: 4%, rejeita se d ≥ 34; tamanho 4,76%, poder 85,4%), trindade assintótica (Wald 3,49 · LR 4,38 · escore 4,96 contra χ²₁ = 3,84),
   função poder e testes múltiplos (FWER = 1 − 0,95^m; Benjamini–Hochberg sobre 10 p-valores ILUSTRATIVOS). Tudo sai das contas abaixo (conferido em Python). */
(function(){
const N = 1000, P0 = .025, P1 = .04, DD = 36, PH = DD/N, KC = 34, ALPHA = .05;
const lg = [0]; for (let i=1;i<=N+1;i++) lg[i] = lg[i-1] + Math.log(i);
const pmf = (k, p) => Math.exp(lg[N] - lg[k] - lg[N-k] + k*Math.log(p) + (N-k)*Math.log(1-p));
const tail = (k, p) => { let s = 0; for (let i=k;i<=N;i++) s += pmf(i, p); return s; };
const LL = p => DD*Math.log(p) + (N-DD)*Math.log(1-p);
const W = Math.pow(PH-P0,2)/(PH*(1-PH)/N), S = Math.pow(DD-N*P0,2)/(N*P0*(1-P0)), LR = 2*(LL(PH)-LL(P0));
const erfS = x => { let s = x, t = x; for (let n=1;n<90;n++){ t *= -x*x/n; s += t/(2*n+1); } return 2/Math.sqrt(Math.PI)*s; };
const erfcC = x => { let f = 0; for (let k=70;k>=1;k--) f = k/2/(x+f); return Math.exp(-x*x)/Math.sqrt(Math.PI)/(x+f); };
const pChi = x => { const z = Math.sqrt(x); return z < 3 ? 1 - erfS(z/Math.SQRT2) : erfcC(z/Math.SQRT2); };   // P(χ²₁ > x)
const U0 = DD/P0 - (N-DD)/(1-P0), I0 = N/(P0*(1-P0));
const SIZE = tail(KC, P0), POW1 = tail(KC, P1), OBS = tail(DD, P0);
const CRIT = 3.841458820694124;
const PV = [.001,.008,.012,.021,.040,.11,.27,.43,.64,.88], M = PV.length;
let KSTAR = 0; PV.forEach((p,i) => { if (p <= (i+1)*ALPHA/M) KSTAR = i+1; });
const NOADJ = PV.filter(p => p < ALPHA).length, BONF = PV.filter(p => p <= ALPHA/M).length;
const fwer = m => 1 - Math.pow(1-ALPHA, m);
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pc = (v, d=2) => f(100*v, d) + '%';
const path = (fn, a, b, m, X, Y) => 'M' + Array.from({length:m+1}, (_,i) => { const t = a + (b-a)*i/m; return X(t).toFixed(1) + ' ' + Y(fn(t)).toFixed(1); }).join(' L');

DL.model({
  id:'inf2', name:'Inferência II', full:'Testes ótimos, trindade assintótica e testes múltiplos no backtest de PD',
  authors:'Jerzy Neyman & Egon Pearson · Abraham Wald · Yoav Benjamini & Yosef Hochberg', venue:'Philosophical Transactions A (1933) · Transactions of the AMS (1943) · JRSS B (1995)',
  fam:'m4', tipo:'rep', apps:['tab'],
  summary:'Um rating promete PD de 2,5%, mas 36 de 1.000 contratos falharam. Wald aceita (p = 6,2%), a razão de verossimilhança e o escore rejeitam: a trindade discorda na fronteira. Com 10 faixas, o BH controla a FDR.',
  diaTitle:'região crítica, trindade de Wald, razão de verossimilhança e escore, poder e testes múltiplos',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const sb = D.sb;
    const E = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`,{s:n,n,col:col||'#7d8b9b',w:1.3});
    const dot = (x, y, s, r, col) => `<g ${D.dat({s,n:s,hot:[s]})}><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r||3}" fill="${col||'var(--bc)'}"/></g>`;
    /* P0 */
    const K0 = 10, NB = 41, BX = k => 40 + (k-K0+.5)*250/NB, BY = v => 190 - 100*v/.09;
    const b0 = Array.from({length:NB}, (_,i) => pmf(K0+i, P0));
    /* P1: ℓ(p) − ℓ(p̂) */
    const X1 = p => 355 + (p-.015)/.045*250, Y1 = v => 80 + (.5-v)*14.1, L1 = p => Math.max(-8, LL(p)-LL(PH));
    /* P2 */
    const sv = [W, LR, S], sh = 100, smax = 6;
    /* P3 */
    const X3 = p => 40 + (p-.015)/.035*250, Y3 = v => 200 - v*120;
    /* P4 */
    const X4 = m => 355 + (m-1)/19*250, Y4 = v => 500 - v*150;
    /* P5 */
    const X5 = k => 690 + k*22, Y5 = p => 480 - p/.06*105;
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'REGIÃO CRÍTICA · NEYMAN–PEARSON',s:0,n:0,hot:[0]})}
    ${hline(40,290,190,0)}
    ${D.bars({x:40,y:90,w:250,h:100,vals:b0,max:.09,gap:.8,s:0,n:0,cols:(i) => i+K0 >= KC ? 'var(--bc)' : '#b9c3ce'})}
    ${D.curve(path(k => pmf(Math.round(k), P1), K0, K0+NB-1, 80, k => 40 + (k-K0+.5)*250/NB, v => BY(v)),{c:'dash',s:0,n:0,w:1.6,col:'#e0891f'})}
    ${D.curve(`M${BX(DD).toFixed(1)} 76 L${BX(DD).toFixed(1)} 190`,{c:'dash',s:0,n:0,w:1.4})}
    ${D.txt(BX(DD)+5,84,'d = 36',{c:'tmb',a:'start',s:0,n:0,hot:[0],size:11})}
    ${D.txt(BX(KC)-4,100,'d ≥ 34',{c:'tm',a:'end',s:0,n:0,size:10.5})}
    ${[20,30,40,50].map(k => D.txt(BX(k),204,String(k),{c:'tm',s:0,n:0,size:10})).join('')}
    ${D.txt(165,222,'cinza/azul: d ~ Bin(1.000; 2,5%) · laranja: PD = 4%',{c:'t2',s:0,n:0,size:10.5})}
    ${D.txt(165,240,'Λ(d) = (p₁/p₀)'+sb('','','d')+'·[(1−p₁)/(1−p₀)]'+sb('','','n−d')+' cresce com d',{c:'t2',s:0,n:0,hot:[0],size:10.5})}
    ${D.txt(165,257,'rejeita se d ≥ 34 · tamanho '+pc(SIZE),{c:'tmb',s:0,n:0,hot:[0],size:11.5})}
    ${D.txt(165,271,'P(d ≥ 36 | p₀) = '+pc(OBS),{c:'t2',s:0,n:0,hot:[0],size:10.5})}

    ${E([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'TRINDADE · GEOMETRIA DE ℓ(p)',s:1,n:1,hot:[1,2]})}
    ${hline(350,610,200,1)}
    ${D.curve(path(L1, .0165, .06, 100, X1, Y1),{s:1,n:1,w:2.6})}
    ${D.curve(`M${X1(.0185).toFixed(1)} ${Y1(LL(P0)-LL(PH)+U0*(.0185-P0)).toFixed(1)} L${X1(.0295).toFixed(1)} ${Y1(LL(P0)-LL(PH)+U0*(.0295-P0)).toFixed(1)}`,{s:1,n:1,w:1.8,col:'#e0891f'})}
    ${D.curve(`M${X1(P0).toFixed(1)} ${Y1(LL(P0)-LL(PH)).toFixed(1)} L${X1(P0).toFixed(1)} ${Y1(0).toFixed(1)}`,{s:1,n:1,w:2.4,col:'#c2416b'})}
    ${D.curve(`M${X1(P0).toFixed(1)} 190 L${X1(PH).toFixed(1)} 190`,{s:1,n:1,w:2.4,col:'#7a5bd6'})}
    ${D.curve(`M${X1(PH).toFixed(1)} 190 L${X1(PH).toFixed(1)} ${Y1(0).toFixed(1)}`,{c:'dash',s:1,n:1,w:1.2})}
    ${dot(X1(P0), Y1(LL(P0)-LL(PH)), 1, 4)}${dot(X1(PH), Y1(0), 1, 4)}
    ${D.txt(X1(P0)-6,Y1(LL(P0)-LL(PH))+4,'p₀',{c:'tmb',a:'end',s:1,n:1,hot:[1],size:11})}
    ${D.txt(X1(PH),Y1(0)-8,'p̂ = 3,6%',{c:'tmb',s:1,n:1,hot:[1],size:11})}
    ${D.txt(X1(P0)+8,Y1((LL(P0)-LL(PH))/2)+4,'LR',{c:'tmb',a:'start',s:1,n:1,hot:[1],size:11,fill:'#c2416b'})}
    ${D.txt((X1(P0)+X1(PH))/2,185,'Wald',{c:'tmb',s:1,n:1,hot:[1],size:11,fill:'#7a5bd6'})}
    ${D.txt(386,176,'escore',{c:'tmb',a:'start',s:1,n:1,hot:[1],size:11,fill:'#e0891f'})}
    ${D.txt(480,224,'Wald: distância horizontal · W = (p̂−p₀)²·I(p̂)',{c:'t2',s:1,n:1,hot:[2],size:10.5})}
    ${D.txt(480,240,'LR: distância vertical · 2[ℓ(p̂) − ℓ(p₀)]',{c:'t2',s:1,n:1,hot:[2],size:10.5})}
    ${D.txt(480,256,'Escore: inclinação em p₀ · S = U(p₀)²/I(p₀)',{c:'t2',s:1,n:1,hot:[2],size:10.5})}
    ${D.txt(480,271,'ℓ(p̂) − ℓ(p₀) = '+f(LL(PH)-LL(P0),3)+' · U(p₀) = '+f(U0,1),{c:'tm',s:1,n:1,size:10})}

    ${E([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'AS TRÊS ESTATÍSTICAS',s:2,n:2,hot:[2]})}
    ${hline(672,918,190,2)}
    ${D.bars({x:684,y:190-sh,w:176,h:sh,vals:sv,max:smax,gap:14,s:2,n:2,labels:['W  '+f(W,2),'LR  '+f(LR,2),'S  '+f(S,2)],lsize:11.5})}
    ${D.curve(`M672 ${(190-sh*CRIT/smax).toFixed(1)} L918 ${(190-sh*CRIT/smax).toFixed(1)}`,{c:'dash',s:2,n:2,w:1.6})}
    ${D.txt(890,190-sh*CRIT/smax-17,'χ²₁ crítico',{c:'tmb',s:2,n:2,hot:[2],size:10.5})}${D.txt(890,190-sh*CRIT/smax-4,'= 3,84',{c:'tmb',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(795,222,'p-valor: '+pc(pChi(W),1)+' · '+pc(pChi(LR),1)+' · '+pc(pChi(S),1),{c:'tmb',s:2,n:2,hot:[2],size:11.5})}
    ${D.txt(795,240,'Wald aceita H₀; razão e escore rejeitam',{c:'t2',s:2,n:2,hot:[2],size:11})}
    ${D.txt(795,257,'equivalentes só quando n → ∞ (todos χ²₁)',{c:'t2',s:2,n:2,size:10.5})}
    ${D.txt(795,271,'S = '+f(DD-N*P0,0)+'²/(1.000·0,025·0,975) = '+f(S,2),{c:'t2',s:2,n:2,size:10.5})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'FUNÇÃO PODER',s:3,n:3,hot:[3]})}
    ${hline(40,290,500,3)}
    ${D.curve(path(p => tail(KC, p), .015, .05, 70, X3, v => Y3(v)+300),{s:3,n:3,w:2.6})}
    ${D.curve(`M40 ${(Y3(ALPHA)+300).toFixed(1)} L290 ${(Y3(ALPHA)+300).toFixed(1)}`,{c:'dash',s:3,n:3,w:1.2})}
    ${[[P0,SIZE],[P1,POW1]].map(([p,v]) => D.curve(`M${X3(p).toFixed(1)} 500 L${X3(p).toFixed(1)} ${(Y3(v)+300).toFixed(1)}`,{c:'dash',s:3,n:3,w:1.2}) + dot(X3(p), Y3(v)+300, 3, 4.5)).join('')}
    ${D.txt(X3(P0)-6,Y3(SIZE)+300-8,pc(SIZE),{c:'tmb',a:'end',s:3,n:3,hot:[3],size:11})}
    ${D.txt(X3(P1)-8,Y3(POW1)+300+14,pc(POW1,1),{c:'tmb',a:'end',s:3,n:3,hot:[3],size:11})}
    ${[.015,.02,.025,.03,.035,.04,.045,.05].filter((_,i) => i%2===0).map(p => D.txt(X3(p),514,pc(p,1),{c:'tm',s:3,n:3,size:10})).join('')}
    ${D.txt(165,530,'poder(p) = P(d ≥ 34 | p) · PD verdadeira p',{c:'t2',s:3,n:3,size:10.5})}
    ${D.txt(165,545,'tamanho em 2,5% · poder em 4%: '+pc(POW1,1),{c:'tmb',s:3,n:3,hot:[3],size:11.5})}

    ${E([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'TESTES MÚLTIPLOS',s:4,n:4,hot:[4]})}
    ${hline(355,605,500,4)}
    ${D.curve(path(m => fwer(m), 1, 20, 38, X4, v => Y4(v)),{s:4,n:4,w:2.6})}
    ${D.curve(`M355 ${Y4(ALPHA).toFixed(1)} L605 ${Y4(ALPHA).toFixed(1)}`,{c:'dash',s:4,n:4,w:1.2})}
    ${D.curve(`M${X4(10).toFixed(1)} 500 L${X4(10).toFixed(1)} ${Y4(fwer(10)).toFixed(1)}`,{c:'dash',s:4,n:4,w:1.2})}
    ${dot(X4(10), Y4(fwer(10)), 4, 4.5)}
    ${D.txt(X4(10)-8,Y4(fwer(10))-8,'m = 10: '+pc(fwer(10),1),{c:'tmb',a:'end',s:4,n:4,hot:[4],size:11})}
    ${D.txt(358,Y4(ALPHA)-5,'α = 5%',{c:'tm',a:'start',s:4,n:4,size:10})}
    ${[1,5,10,15,20].map(m => D.txt(X4(m),514,String(m),{c:'tm',s:4,n:4,size:10})).join('')}
    ${D.txt(480,329,'P(ao menos 1 falso positivo) × m testes a 5%',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,531,'FWER = 1 − (1−α)ᵐ · Bonferroni: α/m = '+pc(ALPHA/M,1),{c:'tmb',s:4,n:4,hot:[4],size:10.5})}
    ${D.txt(480,546,'Holm: α/(m−k+1) · mesma FWER, mais poder',{c:'t2',s:4,n:4,size:10.5})}

    ${E([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'BENJAMINI–HOCHBERG · 10 FAIXAS',s:5,n:5,hot:[5]})}
    ${hline(672,918,480,5)}
    ${D.curve(`M${X5(0)} 480 L${X5(M)} ${Y5(ALPHA).toFixed(1)}`,{s:5,n:5,w:1.8,col:'#7d8b9b'})}
    ${PV.map((p,k) => p <= .06 ? dot(X5(k+1), Y5(p), 5, 4.5, p <= (k+1)*ALPHA/M ? undefined : '#7d8b9b') : '').join('')}
    ${D.curve(`M${X5(KSTAR).toFixed(1)} 480 L${X5(KSTAR).toFixed(1)} ${Y5(PV[KSTAR-1]).toFixed(1)}`,{c:'dash',s:5,n:5,w:1.2})}
    ${[1,3,5,7,10].map(k => D.txt(X5(k),494,String(k),{c:'tm',s:5,n:5,size:10})).join('')}
    ${D.txt(X5(KSTAR)-8,Y5(PV[KSTAR-1])-14,'k* = '+KSTAR,{c:'tmb',a:'end',s:5,n:5,hot:[5],size:11})}
    ${D.txt(X5(7),Y5(.043),'reta k·α/m',{c:'tm',a:'start',s:5,n:5,size:10})}
    ${D.txt(795,366,'p-valores ordenados (ilustrativos); k = 6…10 têm p ≥ 0,11',{c:'t2',s:5,n:5,size:10})}
    ${D.txt(795,512,'rejeita até o maior k com p₍ₖ₎ ≤ k·α/m',{c:'tmb',s:5,n:5,hot:[5],size:11})}
    ${D.txt(795,528,'sem correção '+NOADJ+' · Bonferroni '+BONF+' · BH '+KSTAR+' (FDR ≤ 5%)',{c:'t2',s:5,n:5,hot:[5],size:11})}
    ${D.txt(795,544,'azul: rejeitada · cinza: não rejeitada',{c:'t2',s:5,n:5,size:10.5})}
    `;
  },
  steps:[
    {t:'Região crítica', d:'rejeitar se $d\\ge k$', cap:'Testando PD = 2,5% contra 4% em 1.000 contratos, a razão de verossimilhança cresce com d, e o teste mais poderoso rejeita se d ≥ 34 (tamanho 4,76%). Com d = 36 observados, rejeita.',
      ex:'P(d\\ge36\\mid p_0)='+tx(OBS,4)},
    {t:'Trindade', d:'Wald, LR e escore', cap:'Na curva ℓ(p), a razão de verossimilhança mede a distância vertical entre p₀ = 2,5% e p̂ = 3,6%, o Wald a horizontal e o escore a inclinação em p₀. São três réguas para a mesma discrepância.',
      ex:'LR=2\\,[\\ell(\\hat p)-\\ell(p_0)]=2\\cdot'+tx(LL(PH)-LL(P0),3)},
    {t:'Três estatísticas', d:'$W$, $LR$, $S$ contra $\\chi^2_1$', cap:'Nos mesmos dados: Wald 3,49 (p = 6,2%), razão 4,38 (p = 3,6%) e escore 4,96 (p = 2,6%), contra o crítico 3,84. Só são equivalentes com n grande: o Wald aceita e os outros rejeitam.',
      ex:'S=\\tfrac{(36-25)^{2}}{1000\\cdot0{,}025\\cdot0{,}975}='+tx(S,2)},
    {t:'Poder', d:'$g(p)=P(d\\ge34\\mid p)$', cap:'O poder é a chance de rejeitar quando a PD verdadeira é p: 4,76% em 2,5% (o tamanho), 85,4% em 4% e 99,4% em 5%. Mais contratos, ou uma PD mais distante, elevam a curva.',
      ex:'g(0{,}04)=P(d\\ge34\\mid0{,}04)='+tx(POW1,3)},
    {t:'Testes múltiplos', d:'$1-(1-\\alpha)^{m}$', cap:'Testar 10 faixas de rating a 5% cada infla o erro: a chance de ao menos um falso positivo é 1 − 0,95¹⁰ = 40,1%. O Bonferroni corrige usando α/m = 0,5% por teste.',
      ex:'1-(1-0{,}05)^{10}='+tx(fwer(10),3)},
    {t:'Benjamini–Hochberg', d:'$p_{(k)}\\le k\\alpha/m$', cap:'O BH ordena os p-valores e rejeita até o maior k com p₍ₖ₎ ≤ k·α/m. Em 10 faixas (p-valores ilustrativos) rejeita 3, contra 5 sem correção e 1 com Bonferroni, controlando a FDR em 5%.',
      ex:'p_{(3)}=0{,}012\\le\\tfrac{3\\cdot0{,}05}{10}=0{,}015', ms:5400}
  ],
  fm:[
    {n:0, tex:'\\Lambda(d)=\\Big(\\tfrac{p_1}{p_0}\\Big)^{d}\\Big(\\tfrac{1-p_1}{1-p_0}\\Big)^{n-d}\\ge c', lbl:'lema de Neyman–Pearson: região crítica'},
    {n:1, tex:'LR=2\\,\\big[\\ell(\\hat p)-\\ell(p_0)\\big]', lbl:'razão de verossimilhança'},
    {n:2, tex:'W=\\frac{(\\hat p-p_0)^{2}}{\\hat p(1-\\hat p)/n},\\quad S=\\frac{U(p_0)^{2}}{I(p_0)}', lbl:'Wald e escore: todos ~ χ²₁ sob H₀'},
    {n:3, tex:'g(p)=P(d\\ge k\\mid p)=\\sum_{j\\ge k}\\tbinom nj p^{j}(1-p)^{n-j}', lbl:'função poder do teste'},
    {n:4, tex:'\\mathrm{FWER}=1-(1-\\alpha)^{m}', lbl:'erro tipo I familiar sem correção'},
    {n:5, tex:'k^{*}=\\max\\{k:\\ p_{(k)}\\le k\\alpha/m\\}', lbl:'Benjamini–Hochberg (controle da FDR)'}
  ],
  charts:[
    {name:'Função poder do teste', prov:'calc', note:'Poder exato do teste "rejeitar se d ≥ 34" em 1.000 contratos, em função da PD verdadeira. Vale 4,76% em 2,5% (tamanho), 85,4% em 4% e passa de 99% em 5%.',
      fn: api => {
        const pts = []; for (let i=0;i<=70;i++){ const p = .015 + .035*i/70; pts.push([p, 100*tail(KC, p)]); }
        return DL.C.lines({xmin:.015, xmax:.05, ymin:0, ymax:100, xl:'PD verdadeira', yl:'poder (%)', xt:[.015,.02,.025,.03,.035,.04,.045,.05], yt:[0,25,50,75,100], xf:v => f(100*v,1)+'%', tf:v => api.nf(v,1)+'%',
          series:[{name:'poder', pts, col:DL.SER[0], w:2.6}], marks:[{x:P0, label:'H₀'},{x:P1, label:'H₁'}], dur:2400})(api);
      }},
    {name:'Erro familiar × testes', prov:'calc', note:'Probabilidade de ao menos um falso positivo ao fazer m testes independentes a 5%, sem correção. Com 10 testes chega a 40,1%, e com 20, a 64,2%.',
      fn: api => {
        const pts = []; for (let m=1;m<=20;m++) pts.push([m, 100*fwer(m)]);
        return DL.C.lines({xmin:1, xmax:20, ymin:0, ymax:70, xl:'número de testes m', yl:'P(ao menos 1 falso positivo) (%)', xt:[1,5,10,15,20], yt:[0,10,20,30,40,50,60,70], xf:v => String(v), tf:v => api.nf(v,1)+'%', l:60,
          series:[{name:'FWER sem correção', pts, col:DL.SER[4], w:2.6},{name:'com Bonferroni', pts:[[1,5],[20,5]], col:DL.SER[0], w:2, dash:[5,4]}], marks:[{x:10, label:'m = 10'}], dur:2400})(api);
      }}
  ],
  cards:{
    oque:'Decide entre hipóteses com um teste de erro controlado: o lema de Neyman–Pearson dá o mais poderoso, Wald, razão e escore o aproximam, e BH/Bonferroni corrigem muitos testes.',
    intuicao:'Wald olha a distância, a razão olha a altura e o escore olha a inclinação da mesma curva: perto do limite, os três podem discordar.',
    quando:'Backtest de PD por rating, validação de modelos, seleção de variáveis e qualquer varredura com dezenas de testes.',
    limite:'A trindade é assintótica: com poucos defaults o Wald é o pior. O BH assume testes independentes ou positivamente dependentes; o Bonferroni é conservador.',
    custo:'Os três testes custam um ajuste do modelo (Wald e razão) ou nenhum (escore, só sob H₀); corrigir m testes custa uma ordenação.'
  },
  refs:[
    {k:'paper', t:'Neyman, J.; Pearson, E. S. (1933). On the problem of the most efficient tests of statistical hypotheses. Philosophical Transactions of the Royal Society A, 231, 289–337.', u:'https://doi.org/10.1098/rsta.1933.0009'},
    {k:'paper', t:'Wald, A. (1943). Tests of statistical hypotheses concerning several parameters when the number of observations is large. Transactions of the American Mathematical Society, 54(3), 426–482.', u:'https://doi.org/10.1090/S0002-9947-1943-0012401-3'},
    {k:'paper', t:'Benjamini, Y.; Hochberg, Y. (1995). Controlling the false discovery rate: a practical and powerful approach to multiple testing. Journal of the Royal Statistical Society B, 57(1), 289–300.', u:'https://doi.org/10.1111/j.2517-6161.1995.tb02031.x'},
    {k:'paper', t:'Wilks, S. S. (1938). The large-sample distribution of the likelihood ratio for testing composite hypotheses. The Annals of Mathematical Statistics, 9(1), 60–62.', u:'https://doi.org/10.1214/aoms/1177732360'}
  ],
  books:[]
});
})();
