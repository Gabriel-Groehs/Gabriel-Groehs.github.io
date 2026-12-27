/* Séries Temporais III (guia, cap. 28) — VAR(1) juros–inadimplência: estabilidade, identificação de Cholesky, resposta a impulso e FEVD.
   Números do exemplo do guia: a11 = 0,90, a21 = 0,12, a22 = 0,85, correlação dos erros ρ = 0,3 (variâncias unitárias). Tudo sai das contas abaixo.
   Conferido em Python (numpy): P22 = 0,9539, autovalores 0,90 e 0,85, 0,90^12 = 0,2824, resposta da inadimplência ao choque de juros:
   0,300 em h = 0, pico 0,4854 em h = 5; FEVD 9,0% (H = 1), 20,7% (4), 41,7% (12), 49,3% (24);
   ordem inversa (inadimplência primeiro): impacto 0, pico 0,3617 em h = 8, FEVD(12) = 19,5%. */
(function(){
const A = [[.9,0],[.12,.85]], RHO = .3, H12 = 12;
const mul = (X,Y) => X.map(r => Y[0].map((_,j) => r.reduce((s,v,k) => s + v*Y[k][j], 0)));
const P1 = [[1,0],[RHO,Math.sqrt(1-RHO*RHO)]];
const SW = M => [[M[1][1],M[1][0]],[M[0][1],M[0][0]]];          // troca a ordem das variáveis
const A2 = SW(A), P2 = [[1,0],[RHO,Math.sqrt(1-RHO*RHO)]];
const TH = (Am, Pm, n) => { let M = [[1,0],[0,1]]; const out = []; for (let h=0;h<=n;h++){ out.push(mul(M,Pm)); M = mul(Am,M); } return out; };
const T1 = TH(A,P1,24), T2 = TH(A2,P2,24);
const IJ = T1.map(t => t[1][0]), II = T1.map(t => t[1][1]), IJ2 = T2.map(t => t[0][1]), II2 = T2.map(t => t[0][0]);
const pk = a => a.indexOf(Math.max(...a));
const fe = (num, own, H) => { let n = 0, d = 0; for (let h=0;h<H;h++){ n += num[h]**2; d += num[h]**2 + own[h]**2; } return n/d; };
const HS = [1,4,12,24], FV1 = HS.map(H => fe(IJ,II,H)), FV2 = HS.map(H => fe(IJ2,II2,H));
const LAM = [A[0][0], A[1][1]], LMAX = Math.max(...LAM), DEC = LMAX**H12;
const Y0 = [1,RHO], AY = mul(A, [[Y0[0]],[Y0[1]]]).map(r => r[0]);
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pc = (v, d=0) => f(100*v, d) + '%';
const px = (v, d=0) => tx(100*v, d) + '\\%';
const path = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');

DL.model({
  id:'ts3', name:'Séries Temporais III', full:'VAR(1): Cholesky, resposta a impulso e decomposição da variância', year:1980,
  authors:'Christopher A. Sims', venue:'Econometrica',
  fam:'m7', tipo:'sup', apps:['ts'],
  summary:'Juros e inadimplência se movem juntos. No VAR com Cholesky, um choque de juros eleva a inadimplência 0,49 dp em 5 trimestres e explica 42% da variância em 3 anos (juros primeiro).',
  diaTitle:'VAR(1), círculo unitário, Cholesky, choque estrutural, IRF e FEVD',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const sb = D.sb;
    const E = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`, {s:n, n, col:col||'#7d8b9b', w:1.3});
    const mat = (x, y, rows, cols, cs, M, fmt, o) => {
      let r = D.grid(Object.assign({x, y, rows, cols, cell:cs, gap:2, vals:(i,j) => Math.pow(Math.abs(M[i][j]), .6), opf:v => .06 + .5*v, badge:false}, o));
      for (let i=0;i<rows;i++) for (let j=0;j<cols;j++)
        r += D.txt(x + j*(cs+2) + cs/2, y + i*(cs+2) + cs/2 + 4.5, fmt(M[i][j]), {c:'tmb', size:o.fs||12, s:o.s, n:o.n, hot:[]});
      return r;
    };
    const f2 = v => f(v,2), f3 = v => f(v,3);
    /* P2: círculo e decaimento */
    const CX = 420, CY = 140, CR = 64;
    /* P5: resposta a impulso */
    const bx0 = 372, bw = 232, by = 352, bh = 110, N = 13, st = bw/N, vmax = .5;
    const IY = v => by + bh - bh*v/vmax;
    const cpath = IJ2.slice(0,N).map((v,h) => `${h?'L':'M'}${(bx0+st*h+st/2).toFixed(1)} ${IY(v).toFixed(1)}`).join(' ');
    /* P6: FEVD */
    const FX0 = 704, FS = 340;
    const fev = HS.map((H,i) => { const y = 340 + i*46;
      return `<rect class="grx" x="${FX0}" y="${y}" width="${(FV1[i]*FS).toFixed(1)}" height="15" rx="2" fill="var(--bc)" fill-opacity=".85" ${D.dat({s:5,n:5})}/>`
        + `<rect class="grx" x="${FX0}" y="${y+18}" width="${Math.max(FV2[i]*FS,1).toFixed(1)}" height="15" rx="2" fill="#b7c0cb" fill-opacity=".9" ${D.dat({s:5,n:5,hot:[]})}/>`
        + D.txt(FX0-8, y+12, 'H = '+H, {c:'tm', a:'end', s:5, n:5, size:11})
        + D.txt(FX0+FV1[i]*FS+6, y+12, pc(FV1[i]), {c:'tmb', a:'start', s:5, n:5, size:11.5, hot:[5]})
        + D.txt(FX0+Math.max(FV2[i]*FS,1)+6, y+30, pc(FV2[i]), {c:'tm', a:'start', s:5, n:5, size:11}); }).join('');
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'VAR(1) · FORMA REDUZIDA',s:0,n:0,hot:[0]})}
    ${D.txt(91,76,'juros',{c:'tm',s:0,n:0,size:10.5})}${D.txt(133,76,'inad.',{c:'tm',s:0,n:0,size:10.5})}
    ${D.txt(64,109,'juros',{c:'tm',a:'end',s:0,n:0,size:10.5})}${D.txt(64,151,'inad.',{c:'tm',a:'end',s:0,n:0,size:10.5})}
    ${mat(70,84,2,2,40,A,f2,{s:0,n:0,badge:true})}
    ${D.txt(111,184,'A (coeficientes)',{c:'tm',s:0,n:0,size:10.5})}
    ${D.op({x:172,y:125,r:11,t:'×',s:0,n:0})}
    ${mat(190,84,2,1,40,[[Y0[0]],[Y0[1]]],f2,{s:0,n:0})}
    ${D.txt(210,184,sb('y','t−1'),{c:'tmb',s:0,n:0,size:12})}
    ${E([[234,125],[256,125]],{s:0,n:0})}
    ${mat(260,84,2,1,40,AY.map(v => [v]),f3,{s:0,n:0,fs:11.5})}
    ${D.txt(280,184,'A·y'+sb('','t−1'),{c:'tmb',s:0,n:0,size:12})}
    ${D.txt(165,208,'a₂₁ = 0,12: transmissão juros → inadimplência',{c:'t2',s:0,n:0,size:11})}
    ${D.txt(165,226,'inad. = '+f2(A[1][0])+'·'+f2(Y0[0])+' + '+f2(A[1][1])+'·'+f2(Y0[1])+' = '+f3(AY[1]),{c:'tmb',s:0,n:0,hot:[0],size:11.5})}
    ${D.txt(165,244,'Granger: H₀ é a₂₁ = 0 (bloco zero)',{c:'t2',s:0,n:0,size:11})}
    ${D.txt(165,262,'k²p = 4 coeficientes (k = 2, p = 1)',{c:'t2',s:0,n:0})}

    ${E([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'ESTABILIDADE · CÍRCULO UNITÁRIO',s:1,n:1,hot:[1]})}
    ${hline(CX-CR-8,CX+CR+8,CY,1)}${D.curve(`M${CX} ${CY-CR-8} L${CX} ${CY+CR+8}`,{s:1,n:1,col:'#7d8b9b',w:1.3})}
    ${D.curve(`M${CX-CR} ${CY} A${CR} ${CR} 0 1 1 ${CX+CR} ${CY} A${CR} ${CR} 0 1 1 ${CX-CR} ${CY}`,{s:1,n:1,c:'dash',w:1.5})}
    <g class="bx" ${D.dat({s:1,n:1})}><circle cx="${(CX+CR*LAM[0]).toFixed(1)}" cy="${CY}" r="4.6"/><circle cx="${(CX+CR*LAM[1]).toFixed(1)}" cy="${CY-9}" r="4.6"/></g>
    ${D.txt(CX+CR+12,CY+4,'Re',{c:'tm',a:'start',s:1,n:1,size:10.5})}${D.txt(CX+6,CY-CR-10,'Im',{c:'tm',a:'start',s:1,n:1,size:10.5})}

    ${D.bars({x:520,y:84,w:88,h:84,vals:[0,4,8,12].map(h => LMAX**h),max:1,gap:5,s:1,n:1,labels:['0','4','8','12'],vlabels:[0,4,8,12].map(h => f(LMAX**h,2))})}
    ${D.txt(564,70,'0,90ʰ: o choque some',{c:'t2',s:1,n:1,size:10.5})}${D.txt(564,194,'h (trimestres)',{c:'tm',s:1,n:1,size:10.5})}
    ${D.txt(480,224,'λ₁ = '+f2(LAM[0])+' · λ₂ = '+f2(LAM[1])+' (A triangular)',{c:'t2',s:1,n:1,size:11})}
    ${D.txt(480,242,'raio espectral '+f2(LMAX)+' < 1: estável',{c:'tmb',s:1,n:1,hot:[1],size:11.5})}
    ${D.txt(480,260,f2(LMAX)+'¹² = '+f3(DEC)+' após 12 trimestres',{c:'tmb',s:1,n:1,hot:[1],size:11.5})}

    ${E([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'IDENTIFICAÇÃO · CHOLESKY',s:2,n:2,hot:[2]})}
    ${D.txt(691,76,'juros',{c:'tm',s:2,n:2,size:10.5})}${D.txt(733,76,'inad.',{c:'tm',s:2,n:2,size:10.5})}
    ${mat(670,84,2,2,40,[[1,RHO],[RHO,1]],f2,{s:2,n:2,badge:true})}
    ${D.txt(711,184,'Σu (covariância)',{c:'tm',s:2,n:2,size:10.5})}
    ${E([[756,125],[800,125]],{s:2,n:2})}${D.txt(778,117,'chol',{c:'tm',s:2,n:2,size:10.5})}
    ${mat(806,84,2,2,40,P1,f3,{s:2,n:2,fs:11.5})}
    ${D.txt(847,184,'P (triangular)',{c:'tmb',s:2,n:2,size:11})}
    ${D.txt(795,208,'Σu = P P′  ·  P inferior',{c:'t2',s:2,n:2,size:11})}
    ${D.txt(795,226,'P₂₂ = √(1 − '+f2(RHO)+'²) = '+f3(P1[1][1]),{c:'tmb',s:2,n:2,hot:[2],size:11.5})}
    ${D.txt(795,244,'juros 1º: não reagem a inad. em t',{c:'t2',s:2,n:2,size:11})}
    ${D.txt(795,262,'a ordem é a hipótese de identificação',{c:'t2',s:2,n:2})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'CHOQUE ESTRUTURAL · u = P ε',s:3,n:3,hot:[3]})}
    ${D.txt(36,344,'juros primeiro',{c:'tmb',a:'start',s:3,n:3,size:11})}
    ${D.txt(77,372,'ε',{c:'tm',s:3,n:3,size:11})}${mat(54,378,1,2,34,[[1,0]],f2,{s:3,n:3,fs:11.5,badge:true})}
    ${E([[126,395],[160,395]],{s:3,n:3})}${D.txt(143,387,'P',{c:'tm',s:3,n:3,size:11})}
    ${D.txt(205,372,'u (juros; inad.)',{c:'tm',s:3,n:3,size:10.5})}${mat(168,378,1,2,34,[[P1[0][0],P1[1][0]]],f2,{s:3,n:3,fs:11.5})}
    ${D.txt(280,396,'0,30',{c:'tmb',s:3,n:3,hot:[3],size:12})}${D.txt(280,410,'em inad.',{c:'tm',s:3,n:3,size:10})}
    ${hline(36,296,430,3)}
    ${D.txt(36,452,'inadimplência primeiro',{c:'tmb',a:'start',s:3,n:3,size:11})}
    ${D.txt(77,480,'ε',{c:'tm',s:3,n:3,size:11})}${mat(54,486,1,2,34,[[0,1]],f2,{s:3,n:3,fs:11.5})}
    ${E([[126,503],[160,503]],{s:3,n:3})}${D.txt(143,495,'P′',{c:'tm',s:3,n:3,size:11})}
    ${D.txt(205,480,'u (juros; inad.)',{c:'tm',s:3,n:3,size:10.5})}${mat(168,486,1,2,34,[[P2[1][1],0]],f2,{s:3,n:3,fs:11.5})}
    ${D.txt(280,504,'0,00',{c:'tmb',s:3,n:3,hot:[3],size:12})}${D.txt(280,518,'em inad.',{c:'tm',s:3,n:3,size:10})}
    ${D.txt(165,540,'impacto em inad.: 0,30 × 0,00 conforme a ordem',{c:'t2',s:3,n:3,size:11})}

    ${E([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'RESPOSTA A IMPULSO · Θh = Aʰ P',s:4,n:4,hot:[4]})}
    ${hline(bx0,bx0+bw,by+bh,4)}${D.curve(`M${bx0} ${by-4} L${bx0} ${by+bh}`,{s:4,n:4,col:'#7d8b9b',w:1.3})}
    ${[[0,'0'],[.25,'0,25'],[.5,'0,5']].map(([v,t]) => D.txt(bx0-5,IY(v)+4,t,{c:'tm',a:'end',s:4,n:4,size:10})).join('')}
    ${D.bars({x:bx0+3,y:by,w:bw-6,h:bh,vals:IJ.slice(0,N),max:vmax,gap:5,s:4,n:4})}
    ${D.curve(cpath,{s:4,n:4,c:'dash',col:DL.SER[4],w:2})}
    ${[0,2,4,6,8,10,12].map(h => D.txt(bx0+st*h+st/2,by+bh+14,String(h),{c:'tm',s:4,n:4,size:10})).join('')}
    ${D.txt(480,338,'inad. ← choque de juros (dp)',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,492,'h (trimestres após o choque)',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,510,'barras: juros 1º · pico '+f3(IJ[pk(IJ)])+' em h = '+pk(IJ),{c:'tmb',s:4,n:4,hot:[4],size:11.5})}
    ${D.txt(480,528,'tracejado: inad. 1º · pico '+f3(IJ2[pk(IJ2)])+' em h = '+pk(IJ2),{c:'t2',s:4,n:4,hot:[4],size:11})}
    ${D.txt(480,544,'h = 0: '+f2(IJ[0])+' × '+f2(IJ2[0])+' · efeito defasado',{c:'t2',s:4,n:4})}

    ${E([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'FEVD DA INADIMPLÊNCIA · CHOQUE DE JUROS',s:5,n:5,hot:[5]})}
    ${fev}
    ${D.txt(795,526,'cheio: juros 1º · cinza: inad. 1º',{c:'tm',s:5,n:5,size:10.5})}
    ${D.txt(795,542,'ω₂₁(12) = '+pc(FV1[2])+' × '+pc(FV2[2])+' conforme a ordem',{c:'tmb',s:5,n:5,hot:[5],size:11.5})}
    `;
  },
  steps:[
    {t:'VAR(1) reduzido', d:'$y_t=Ay_{t-1}+u_t$', cap:`Cada variável é regredida nas defasagens de todas: juros e inadimplência formam y<sub>t</sub>. O ${f(A[1][0])} fora da diagonal é a transmissão: com juros em 1,00 e inadimplência em 0,30, a inadimplência esperada hoje é <b>${f(AY[1],3)}</b>.`,
      ex:'y_2='+tx(A[1][0],2)+'\\cdot1{,}00+'+tx(A[1][1],2)+'\\cdot0{,}30='+tx(AY[1],3)},
    {t:'Estabilidade', d:'$|\\lambda_i(A)|<1$', cap:`O VAR é estacionário se os autovalores de A (na forma companheira) ficam dentro do círculo unitário. A é triangular, então são a diagonal, ${f(LAM[0])} e ${f(LAM[1])}: o choque se dissipa, com ${f(LMAX)}¹² = <b>${f(DEC,3)}</b> após 12 trimestres.`,
      ex:'\\lambda_{\\max}='+tx(LMAX,2)+'\\Rightarrow '+tx(LMAX,2)+'^{12}='+tx(DEC,3)},
    {t:'Cholesky', d:'$\\Sigma_u=PP^\\top$', cap:`Os erros reduzidos são correlacionados (ρ = ${f(RHO,1)}), então não existe choque puro de juros. Cholesky escreve Σ<sub>u</sub> = PP′ com P triangular inferior, com juros primeiro: P₂₂ = √(1 − ${f(RHO)}²) = <b>${f(P1[1][1],3)}</b>.`,
      ex:'P_{21}='+tx(RHO,2)+',\\ \\ P_{22}=\\sqrt{1-'+tx(RHO,2)+'^2}='+tx(P1[1][1],3)},
    {t:'Choque e ordem', d:'$u_t=P\\varepsilon_t$', cap:`Um choque ε = (1; 0) nos juros vira u = Pε = (1,00; 0,30): a inadimplência reage no impacto só pela correlação dos erros. Com a ordem invertida o impacto é <b>0,00</b>: a ordenação é a hipótese de identificação.`,
      ex:'u=P\\varepsilon=(1{,}00;\\ 0{,}30)\\ \\text{vs}\\ (0{,}95;\\ 0{,}00)'},
    {t:'Resposta a impulso', d:'$\\Theta_h=A^hP$', cap:`Iterando A, a resposta da inadimplência ao juro é [A<sup>h</sup>P]₂₁: sobe em corcova e chega a <b>${f(IJ[pk(IJ)],2)} dp</b> no ${pk(IJ)}º trimestre. Com inadimplência primeiro o pico cai para ${f(IJ2[pk(IJ2)],2)} dp, no ${pk(IJ2)}º.`,
      ex:'[\\Theta_{'+pk(IJ)+'}]_{21}='+tx(IJ[pk(IJ)],3)+'\\ \\text{dp (pico)}'},
    {t:'FEVD', d:'$\\omega_{21}(H)$', cap:`A decomposição reparte a variância do erro de previsão entre os choques. Em 12 trimestres, <b>${pc(FV1[2])}</b> da incerteza da inadimplência vem do choque de juros, mas só ${pc(FV2[2])} com a ordem invertida: ponte para cenários de estresse.`,
      ex:'\\omega_{21}(12)='+px(FV1[2],0)+'\\ \\text{vs}\\ '+px(FV2[2],0)+';\\ \\ \\omega_{21}(24)='+px(FV1[3],0), ms:5400}
  ],
  fm:[
    {n:0, tex:'y_t=c+A_1y_{t-1}+\\dots+A_py_{t-p}+u_t', lbl:'VAR(p) na forma reduzida: k²p coeficientes'},
    {n:1, tex:'\\det(I-A_1z-\\dots-A_pz^p)\\neq0,\\ \\ |z|\\le1', lbl:'estável ⇔ autovalores da companheira com módulo < 1'},
    {n:2, tex:'\\Sigma_u=\\mathbb E[u_tu_t^\\top]=PP^\\top', lbl:'Cholesky: P triangular inferior (a ordem importa)'},
    {n:3, tex:'u_t=P\\,\\varepsilon_t,\\qquad\\mathbb E[\\varepsilon_t\\varepsilon_t^\\top]=I', lbl:'choques estruturais ortogonais, variância unitária'},
    {n:4, tex:'\\frac{\\partial y_{j,t+h}}{\\partial\\varepsilon_{k,t}}=[\\Theta_h]_{jk},\\quad\\Theta_h=\\Phi_hP', lbl:'resposta a impulso ortogonalizada (VAR(1): Φh = Ah)'},
    {n:5, tex:'\\omega_{jk}(H)=\\frac{\\sum_{h<H}[\\Theta_h]_{jk}^2}{\\sum_{h<H}\\sum_m[\\Theta_h]_{jm}^2}', lbl:'FEVD: fração da variância de previsão devida ao choque k'}
  ],
  charts:[
    {name:'Respostas a impulso', prov:'calc', note:'VAR(1) do guia (a₁₁ = 0,90, a₂₁ = 0,12, a₂₂ = 0,85, ρ = 0,3) com Cholesky. A inadimplência responde em corcova ao choque de juros: pico de 0,49 dp no 5º trimestre se juros vêm primeiro, 0,36 dp no 8º se vêm depois.',
      fn: api => DL.C.lines({xmin:0, xmax:24, ymin:0, ymax:.55, xl:'trimestres após o choque', yl:'desvios-padrão', xt:[0,4,8,12,16,20,24], yt:[0,.1,.2,.3,.4,.5], xf:v => f(v,0), yf:v => f(v,2), tf:v => api.nf(v,3), endLabels:false,
        series:[{name:'inad. ← juros (juros primeiro)', pts:IJ.map((v,h) => [h,v]), col:DL.SER[1], w:2.6},{name:'inad. ← juros (inad. primeiro)', pts:IJ2.map((v,h) => [h,v]), col:DL.SER[4], dash:[5,4]},{name:'inad. ← próprio choque', pts:II.map((v,h) => [h,v]), col:DL.SER[2], dash:[2,3]}], dur:2400})(api)},
    {name:'FEVD por horizonte', prov:'calc', note:'Fração da variância do erro de previsão da inadimplência atribuída ao choque de juros, de 1 a 24 trimestres, nas duas ordenações de Cholesky. Com juros primeiro começa em 9% e passa de 40% em três anos.',
      fn: api => { const hs = Array.from({length:24}, (_,i) => i+1);
        return DL.C.lines({xmin:1, xmax:24.5, ymin:0, ymax:.6, xl:'horizonte H (trimestres)', yl:'fração da variância', xt:[1,4,8,12,16,20,24], yt:[0,.2,.4,.6], xf:v => f(v,0), yf:v => f(100*v,0)+'%', tf:v => api.nf(100*v,1)+'%', endLabels:false,
          series:[{name:'juros primeiro', pts:hs.map(H => [H, fe(IJ,II,H)]), col:DL.SER[1], w:2.6},{name:'inad. primeiro', pts:hs.map(H => [H, fe(IJ2,II2,H)]), col:DL.SER[4], dash:[5,4]}], dur:2400})(api); }}
  ],
  cards:{
    oque:'Vetor autorregressivo: cada variável depende das defasagens de todas. Com uma hipótese de identificação (Cholesky), vira uma máquina de respostas a impulso e de decomposições da variância.',
    intuicao:'Vasos comunicantes: um choque entra por uma variável e A o espalha pelas outras, trimestre a trimestre, até se dissipar dentro do círculo unitário.',
    quando:'Cenários macro de estresse, modelos satélite de PD, transmissão de política monetária ao crédito e testes de precedência de Granger.',
    limite:'São k²p coeficientes; a resposta de Cholesky depende da ordenação (42% × 20% aqui); precedência não é causalidade estrutural. Com raízes unitárias comuns, use VECM.',
    custo:'MQO equação a equação, O(T·(kp)²) por equação; IRF e FEVD são produtos de matrizes k×k.'
  },
  refs:[
    {k:'paper', t:'Sims, C. A. (1980). Macroeconomics and Reality. Econometrica, 48(1), 1–48.', u:'https://doi.org/10.2307/1912017'},
    {k:'paper', t:'Engle, R. F.; Granger, C. W. J. (1987). Co-integration and Error Correction: Representation, Estimation, and Testing. Econometrica, 55(2), 251–276.', u:'https://doi.org/10.2307/1913236'},
    {k:'paper', t:'Jordà, Ò. (2005). Estimation and Inference of Impulse Responses by Local Projections. American Economic Review, 95(1), 161–182.', u:'https://doi.org/10.1257/0002828053828518'},
    {k:'read', t:'Lütkepohl, H. (2005). New Introduction to Multiple Time Series Analysis. Springer.', u:'https://doi.org/10.1007/978-3-540-27752-1'}
  ],
  books:[]
});
})();
