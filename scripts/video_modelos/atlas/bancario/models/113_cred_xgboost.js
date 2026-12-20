/* XGBoost — Chen & Guestrin (2016). Diagrama: lote de clientes com g e h da perda logística, árvore f1 com
   G/H por nó, ganho exato do corte, peso de Newton regularizado, direção padrão dos ausentes, soma aditiva com
   encolhimento e PD 12 m com SHAP. Números: 1 000 clientes, 40 defaults (p̄ = 4%), λ = γ = 1, η = 0,3. */
(function(){
const COLX = [30,70,116,150,186,234,282];
const HD = ['#','atraso','util.','y','p\u0302','g','h'];
const ROWS = [
  ['1','0 d','35%','0','0,04','+0,04','0,038'],
  ['2','45 d','92%','1','0,04','−0,96','0,038'],
  ['3','0 d','88%','0','0,04','+0,04','0,038'],
  ['4','60 d','40%','1','0,04','−0,96','0,038'],
  ['5','?','70%','0','0,04','+0,04','0,038'],
  ['6','15 d','20%','0','0,04','+0,04','0,038']];
/* sigmoide do painel de PD: F em [−6, 2] → x 584..744; p em [0, 1] → y 530..390 */
const SX = F => 584 + (F+6)/8*160, SY = p => 530 - p*140;
const sg = u => 1/(1+Math.exp(-u));
/* partículas de fluxo nascem no início da seta (sem cx/cy a câmera do vídeo as veria em 0,0) */
const fixPt = (s,p) => s.replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${p[0][0]}" cy="${p[0][1]}"/>`);

DL.model({
  id:'xgboost', name:'XGBoost', full:'eXtreme Gradient Boosting: boosting de árvores regularizado', year:2016,
  authors:'Tianqi Chen & Carlos Guestrin', venue:'KDD 2016',
  fam:'cred', tipo:'sup', apps:['tab'],
  summary:'Centenas de árvores pequenas, cada uma corrigindo o erro das anteriores com o gradiente e a curvatura da perda: o XGBoost é o campeão típico de PD em dados tabulares, explicado por SHAP.',
  diaTitle:'boosting de 2ª ordem: g, h, ganho do corte e peso da folha',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    const E = (p,o) => fixPt(D.edge(p,o||{}),p);
    let tb = '';
    HD.forEach((h,j)=>{ tb += D.txt(COLX[j], 66, h, {c:'tmb', s:0, n:j>=5?1:0, size:11.5, hot:j===4?[0]:(j>=5?[1]:[])}); });
    ROWS.forEach((r,i)=>r.forEach((v,j)=>{
      const hot = j===4 ? [0] : (j>=5 ? [1] : []);
      tb += D.txt(COLX[j], 96+i*22, v, {c:'tm', s:0, n:j>=5?1:0, size:11.5, hot});
    }));
    /* mini árvores da soma aditiva */
    const FV = [['+2,51','+0,75',1],['+1,35','+0,41',0],['+0,90','+0,27',1]];
    let trees = '';
    FV.forEach((f,k)=>{
      const bx = 138 + k*118, cx = bx+46;
      const ga = f[2] ? [cx+20, 404] : [cx-20, 404], gb = f[2] ? [cx-20, 404] : [cx+20, 404];
      trees += E([[cx,388],[gb[0],gb[1]-5]],{s:5,n:5,hot:[],noarrow:true,flow:false,r:0});
      trees += D.curve(`M${cx} 388 L${ga[0]} ${ga[1]-5}`,{s:5,n:5,hot:[5],w:2.6});
      trees += `<g class="nu" ${D.dat({s:5,n:5,hot:[5]})}><circle cx="${cx}" cy="384" r="5.5"/><circle cx="${ga[0]}" cy="${ga[1]}" r="5.5"/></g><g class="nu" ${D.dat({s:5,n:5,hot:[]})}><circle cx="${gb[0]}" cy="${gb[1]}" r="5.5"/></g>`;
      trees += D.box({x:bx, y:418, w:92, h:46, t:`f${'₁₂₃'[k]} = ${f[0]}`, sub:`× 0,3 = ${f[1]}`, s:5, n:5, fs:13, badge:k===0?undefined:false});
      if (k<2) trees += D.op({x:bx+105, y:441, r:10, t:'+', s:5, n:5, fs:13});
    });
    /* sigmoide */
    const sig = 'M'+Array.from({length:41},(_,i)=>{ const F = -6+i*.2; return `${SX(F).toFixed(1)} ${SY(sg(F)).toFixed(1)}`; }).join(' L');
    const Fx = -1.75, px = SX(Fx), py = SY(sg(Fx));
    return `
    <!-- ======== LOTE DE CLIENTES ======== -->
    ${D.plate({x:16,y:36,w:300,h:296,label:'CARTEIRA · ITERAÇÃO 1',s:0,n:0,hot:[0,1]})}
    ${D.box({x:166,y:78,w:40,h:136,t:'',s:0,n:0,c:'soft',rx:5,badge:false})}
    ${D.box({x:212,y:78,w:44,h:136,t:'',s:1,n:1,c:'soft',rx:5,badge:false})}
    ${D.box({x:262,y:78,w:40,h:136,t:'',s:1,n:1,c:'soft',rx:5,badge:false})}
    ${tb}
    ${D.txt(166,234,'⋮   N = 1 000 clientes · 40 defaults',{c:'t2',s:0,n:0,size:11})}
    ${E([[186,250],[186,218]],{s:0,n:0})}
    ${D.box({x:28,y:250,w:276,h:48,t:'F₀ = ln(p̄ / (1 − p̄)) = −3,18',sub:'p̄ = 40 / 1 000 = 4% para todos',s:0,n:0,fs:13})}
    ${D.txt(166,318,'g = p̂ − y        h = p̂ (1 − p̂)',{c:'tmb',s:1,n:1,hot:[1]})}
    ${D.raw(`<circle class="nbg" cx="214" cy="80" r="8.6" ${D.dat({s:1,n:1})}/><text class="nbt" x="214" y="83.4" text-anchor="middle" ${D.dat({s:1,n:1})}>2</text>`)}

    <!-- ======== ÁRVORE f1 ======== -->
    ${D.plate({x:336,y:36,w:608,h:296,label:'ÁRVORE f₁ · PROFUNDIDADE 2',s:2,n:2,hot:[2,3,4]})}
    ${D.box({x:540,y:62,w:170,h:44,t:'atraso ≥ 30 d ?',sub:'G = 0 · H = 38,4',s:2,n:2})}
    ${D.txt(530,82,'ganho',{c:'t2',a:'end',s:2,n:2,hot:[2],size:11})}
    ${D.txt(530,98,'= 24,7',{c:'tmb',a:'end',s:2,n:2,hot:[2]})}
    ${E([[590,106],[590,129],[495,129],[495,152]],{s:2,n:2,label:'não',lx:542,ly:124})}
    ${E([[660,106],[660,129],[740,129],[740,152]],{s:2,n:2,label:'sim',lx:700,ly:124})}
    ${D.box({x:420,y:152,w:150,h:44,t:'util. ≥ 80% ?',sub:'G = 17 · H = 32,6',s:2,n:2,badge:false})}
    ${D.txt(580,170,'ganho',{c:'t2',a:'start',s:2,n:2,hot:[2],size:11})}
    ${D.txt(580,186,'= 2,5',{c:'tmb',a:'start',s:2,n:2,hot:[2]})}
    ${E([[470,196],[470,218],[425,218],[425,238]],{s:2,n:2,label:'não',lx:447,ly:213})}
    ${E([[520,196],[520,218],[575,218],[575,238]],{s:2,n:2,label:'sim',lx:548,ly:213})}
    ${D.box({x:360,y:238,w:130,h:42,t:'folha A',sub:'G = 20 · H = 26,9',s:2,n:3,fs:13})}
    ${D.box({x:510,y:238,w:130,h:42,t:'folha B',sub:'G = −3 · H = 5,8',s:2,n:3,fs:13,badge:false})}
    ${D.box({x:690,y:152,w:160,h:44,t:'folha C',sub:'G = −17 · H = 5,8',s:2,n:3,fs:13,badge:false})}
    ${D.txt(425,298,'w = −0,72',{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.txt(575,298,'w = +0,44',{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.txt(770,214,'w = +2,51',{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.txt(500,321,'w* = −G / (H + λ),  λ = 1',{c:'tm',s:3,n:3,hot:[3]})}
    ${D.txt(770,238,'T = 3 folhas, γ = 1',{c:'t2',s:3,n:3,hot:[3],size:11})}
    ${D.txt(770,256,'Ω = γT + ½λΣw²',{c:'tm',s:3,n:3,hot:[3]})}
    <!-- ausentes: direção padrão -->
    ${E([[710,84],[800,84],[800,152]],{s:4,n:4,dash:true,label:'ausente',lx:752,ly:78})}
    ${D.box({x:814,y:62,w:118,h:44,t:'cliente 5',sub:'atraso ausente',s:4,n:4,fs:13})}
    ${D.txt(873,124,'direção padrão',{c:'t2',s:4,n:4,hot:[4],size:11})}
    ${D.txt(873,140,'aprendida: sim',{c:'tmb',s:4,n:4,hot:[4],size:11.5})}

    <!-- ======== SOMA ADITIVA ======== -->
    ${D.plate({x:16,y:356,w:520,h:210,label:'SOMA ADITIVA · CLIENTE 2 · η = 0,3',s:5,n:5,hot:[5]})}
    ${D.box({x:30,y:418,w:84,h:46,t:'F₀',sub:'−3,18',s:5,n:5,fs:13,badge:false})}
    ${D.op({x:126,y:441,r:10,t:'+',s:5,n:5,fs:13})}
    ${trees}
    ${D.txt(498,446,'+ ⋯',{c:'tmb',s:5,n:5,hot:[5],size:14})}
    ${D.txt(276,496,'F₃ = −3,18 + 0,75 + 0,41 + 0,27 = −1,75',{c:'tmb',s:5,n:5,hot:[5]})}
    ${D.txt(276,520,'cada árvore corrige o g e o h deixados pelas anteriores',{c:'t2',s:5,n:5,size:11})}
    ${D.txt(276,540,'M árvores: a validação decide quando parar',{c:'t2',s:5,n:5,size:11})}

    <!-- ======== PD E SHAP ======== -->
    ${D.plate({x:556,y:356,w:388,h:210,label:'PD 12 M · EXPLICAÇÃO SHAP',s:6,n:6,hot:[6]})}
    ${E([[580,530],[750,530]],{s:6,n:6,hot:[],flow:false})}
    ${E([[584,534],[584,384]],{s:6,n:6,hot:[],flow:false})}
    ${D.curve(sig,{s:6,n:6,w:2.4})}
    ${D.curve(`M${px.toFixed(1)} 530 L${px.toFixed(1)} ${py.toFixed(1)} L584 ${py.toFixed(1)}`,{s:6,n:6,c:'dash',w:1.4})}
    ${D.raw(`<g class="nu" ${D.dat({s:6,n:6})}><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5.5"/></g>`)}
    ${D.txt(594,398,'σ(F)',{c:'tx',a:'start',s:6,n:6,size:14})}
    ${D.txt(px+9,py-9,'PD = 14,8%',{c:'tmb',a:'start',s:6,n:6,hot:[6]})}
    ${D.txt(px,548,'F = −1,75',{c:'tm',s:6,n:6,hot:[6],size:11})}
    ${D.txt(744,548,'logit',{c:'t2',a:'end',s:6,n:6,size:10.5})}
    ${D.txt(845,392,'SHAP · cliente 2',{c:'tmb',s:6,n:6,size:11.5})}
    ${D.curve('M880 402 L880 486',{s:6,n:6,c:'dash',w:1.2})}
    ${D.txt(766,420,'atraso +0,90',{c:'tm',a:'start',s:6,n:6,size:11})}
    ${D.txt(766,448,'util. +0,58',{c:'tm',a:'start',s:6,n:6,size:11})}
    ${D.txt(766,476,'renda −0,13',{c:'tm',a:'start',s:6,n:6,size:11})}
    <rect class="grx" x="880" y="408" width="49.5" height="14" rx="2" fill="var(--bc)" fill-opacity=".85" ${D.dat({s:6,n:6})}/>
    <rect class="grx" x="880" y="436" width="31.9" height="14" rx="2" fill="var(--bc)" fill-opacity=".85" ${D.dat({s:6,n:6})}/>
    <rect class="grx" x="872.8" y="464" width="7.2" height="14" rx="2" fill="var(--bc)" fill-opacity=".5" ${D.dat({s:6,n:6})}/>
    ${D.txt(766,506,'φ₀ = −3,10 (média)',{c:'t2',a:'start',s:6,n:6,size:11})}
    ${D.txt(850,530,'F = −3,10 + 1,35 = −1,75',{c:'tmb',s:6,n:6,hot:[6],size:11.5})}
    `;
  },
  steps:[
    {t:'Logit inicial', d:'$F_0=\\ln\\frac{\\bar p}{1-\\bar p}$', cap:'O XGBoost (eXtreme Gradient Boosting) soma árvores na escala do logit. Todos começam com a taxa média da carteira: 40 defaults em 1 000 clientes, p̄ = 4%, logo F₀ = −3,18. Cada árvore seguinte corrige o que o modelo ainda erra.',
      ex:'F_0=\\ln(0{,}04/0{,}96)=-3{,}18'},
    {t:'Gradiente e hessiana', d:'$g_i,\\;h_i$', cap:'Cada cliente recebe g = p̂ − y (direção do erro) e h = p̂(1 − p̂) (curvatura da perda logística). Quem deu default tem g = −0,96: a próxima árvore precisa empurrar o logit dele para cima. É a expansão de Taylor de segunda ordem do artigo.',
      ex:'y=1:\\;g=0{,}04-1=-0{,}96,\\;\\;h=0{,}04\\cdot0{,}96=0{,}038'},
    {t:'Ganho do corte', d:'somas $G$ e $H$', cap:'A árvore testa cortes somando G e H de cada lado. O ganho exato escolhe “atraso ≥ 30 dias” (ganho 24,7) para a raiz; o corte seguinte, em utilização do limite, rende só 2,5. Com histogramas, o teste de cada corte custa uma soma.',
      ex:'\\tfrac12\\big[\\tfrac{17^2}{33{,}6}+\\tfrac{17^2}{6{,}8}-0\\big]-1=24{,}7'},
    {t:'Peso ótimo da folha', d:'$w^*=-G/(H+\\lambda)$', cap:'Cada folha recebe o passo de Newton regularizado w* = −G/(H + λ). Na folha C (atraso ≥ 30 dias, 23 defaults em 150) w = +2,51; λ encolhe folhas com pouca informação e γ cobra por folha criada.',
      ex:'w_C=-\\frac{-17}{5{,}76+1}=+2{,}51'},
    {t:'Valores ausentes', d:'direção padrão', cap:'Cliente sem histórico no bureau não tem atraso informado. Em cada nó o XGBoost testa mandar os ausentes para a esquerda e para a direita e guarda a direção de maior ganho: aqui, o ramo de risco.',
      sym:[['d^*','direção padrão do nó'],['x_{ij}=\\varnothing','atributo ausente']]},
    {t:'Soma encolhida', d:'$F_m=F_{m-1}+\\eta f_m$', cap:'Cada árvore entra multiplicada pela taxa de aprendizado η = 0,3 (encolhimento, shrinkage). Para o cliente 2, três árvores levam o logit de −3,18 a −1,75; a amostra de validação decide quantas árvores manter.',
      ex:'F_3=-3{,}18+0{,}75+0{,}41+0{,}27=-1{,}75'},
    {t:'PD e SHAP', d:'$\\sigma(F)$ e $\\phi_j$', cap:'A sigmoide converte o logit em PD de 12 meses: σ(−1,75) = 14,8%. Os valores SHAP repartem o logit entre os atributos (atraso +0,90, utilização +0,58), a explicação cobrada em comitê de crédito e na validação de modelos.',
      ex:'\\sigma(-1{,}75)=\\frac{1}{1+e^{1{,}75}}=14{,}8\\%', ms:5200}
  ],
  fm:[
    {n:0, tex:'F_0=\\ln\\frac{\\bar p}{1-\\bar p}=\\ln\\frac{0{,}04}{0{,}96}=-3{,}18', lbl:'logit inicial: taxa média de default da carteira'},
    {n:1, tex:'g_i=\\hat p_i-y_i,\\qquad h_i=\\hat p_i\\,(1-\\hat p_i)', lbl:'derivadas de 1ª e 2ª ordem da perda logística'},
    {n:1, tex:'\\tilde{\\mathcal L}^{(m)}=\\sum_i\\big[g_if_m(x_i)+\\tfrac12h_if_m^2(x_i)\\big]+\\Omega(f_m)', lbl:'objetivo aproximado da árvore m (Taylor de 2ª ordem)', hot:[1]},
    {n:2, tex:'\\text{Ganho}=\\tfrac12\\Big[\\tfrac{G_L^2}{H_L+\\lambda}+\\tfrac{G_R^2}{H_R+\\lambda}-\\tfrac{G^2}{H+\\lambda}\\Big]-\\gamma', lbl:'ganho exato de um corte (eq. 7 do artigo)'},
    {n:3, tex:'w_j^*=-\\frac{G_j}{H_j+\\lambda},\\qquad \\Omega(f)=\\gamma T+\\tfrac12\\lambda\\lVert w\\rVert^2', lbl:'peso ótimo da folha e penalidade de complexidade'},
    {n:4, tex:'d^*=\\arg\\max_{d\\in\\{\\text{esq},\\,\\text{dir}\\}}\\text{Ganho}(\\varnothing\\to d)', lbl:'direção padrão dos ausentes (sparsity-aware split finding)'},
    {n:5, tex:'F_m(x)=F_{m-1}(x)+\\eta\\,f_m(x),\\qquad \\eta=0{,}3', lbl:'soma aditiva com encolhimento'},
    {n:6, tex:'\\widehat{PD}_{12}=\\sigma(F_M),\\qquad F_M(x)=\\phi_0+\\textstyle\\sum_j\\phi_j(x)', lbl:'PD de 12 meses e decomposição SHAP do logit'}
  ],
  charts:[
    {name:'Perda × árvores', prov:'sim', note:'Boosting real no navegador sobre carteira sintética (600 clientes no treino, 3 000 na validação). Com η = 0,3 a validação piora logo após o mínimo; com η = 0,05 ela desce devagar e o mínimo vem bem depois: daí a parada antecipada (early stopping). Árvores de profundidade 3, pesos −G/(H + λ), λ = 1; 5 dos 8 atributos são ruído e o treino (tracejado) cai até decorar a amostra.',
      fn: api => {
        const r = api.rng(17), NF = 8, LAM = 1, MAXD = 3, MCW = .8, M = 260;
        function gen(n){ const X = [], Y = []; for (let i=0;i<n;i++){ const atr = r()<.7 ? 0 : Math.floor(1+r()*90), ut = Math.min(1.3, Math.max(0, .5+.28*api.gauss(r))), rd = api.gauss(r);
          const x = [atr, ut, rd]; for (let j=3;j<NF;j++) x.push(api.gauss(r));
          const z = -3.1 + .03*atr + 2.4*Math.max(0, ut-.7) - .5*rd; X.push(x); Y.push(r() < sg(z) ? 1 : 0); } return {X, Y}; }
        const tr = gen(600), va = gen(3000);
        const thr = []; for (let j=0;j<NF;j++){ const v = tr.X.map(x=>x[j]).sort((a,b)=>a-b), t = []; for (let b=1;b<24;b++){ const q = v[Math.floor(b*v.length/24)]; if (!t.length || q>t[t.length-1]) t.push(q); } thr.push(t); }
        const bin = (v,t)=>{ let lo = 0, hi = t.length; while (lo<hi){ const m = (lo+hi)>>1; if (v<t[m]) hi = m; else lo = m+1; } return lo; };
        const Btr = tr.X.map(x=>x.map((v,j)=>bin(v,thr[j]))), Bva = va.X.map(x=>x.map((v,j)=>bin(v,thr[j])));
        const ll = (F,Y)=>{ let s = 0; for (let i=0;i<Y.length;i++){ const p = Math.min(1-1e-9, Math.max(1e-9, sg(F[i]))); s -= Y[i]*Math.log(p)+(1-Y[i])*Math.log(1-p); } return s/Y.length; };
        function run(eta){
          const pbar = tr.Y.reduce((a,b)=>a+b,0)/tr.Y.length, F0 = Math.log(pbar/(1-pbar));
          const Ft = new Float64Array(tr.Y.length).fill(F0), Fv = new Float64Array(va.Y.length).fill(F0);
          const g = new Float64Array(Ft.length), h = new Float64Array(Ft.length), LT = [], LV = [];
          for (let m=1;m<=M;m++){
            for (let i=0;i<Ft.length;i++){ const p = sg(Ft[i]); g[i] = p-tr.Y[i]; h[i] = p*(1-p); }
            const nodes = [];
            const build = (idx, dep)=>{
              let G = 0, H = 0; for (const i of idx){ G += g[i]; H += h[i]; }
              const id = nodes.length; nodes.push({w:-G/(H+LAM), j:-1});
              if (dep>=MAXD) return id;
              let bg = 1e-9, bj = -1, bs = -1;
              for (let j=0;j<NF;j++){ const nb = thr[j].length+1, hg = new Float64Array(nb), hh = new Float64Array(nb);
                for (const i of idx){ const b = Btr[i][j]; hg[b] += g[i]; hh[b] += h[i]; }
                let GL = 0, HL = 0; for (let s=0;s<nb-1;s++){ GL += hg[s]; HL += hh[s]; const GR = G-GL, HR = H-HL; if (HL<MCW || HR<MCW) continue;
                  const gain = .5*(GL*GL/(HL+LAM)+GR*GR/(HR+LAM)-G*G/(H+LAM)); if (gain>bg){ bg = gain; bj = j; bs = s; } } }
              if (bj<0) return id;
              const L = [], R = []; for (const i of idx) (Btr[i][bj]>bs ? R : L).push(i);
              nodes[id].j = bj; nodes[id].s = bs; nodes[id].l = build(L, dep+1); nodes[id].r = build(R, dep+1);
              return id;
            };
            build(Array.from({length:Ft.length},(_,i)=>i), 0);
            const pred = B=>{ let k = 0; while (nodes[k].j>=0) k = B[nodes[k].j]>nodes[k].s ? nodes[k].r : nodes[k].l; return nodes[k].w; };
            for (let i=0;i<Ft.length;i++) Ft[i] += eta*pred(Btr[i]);
            for (let i=0;i<Fv.length;i++) Fv[i] += eta*pred(Bva[i]);
            LT.push([m, ll(Ft, tr.Y)]); LV.push([m, ll(Fv, va.Y)]);
          }
          return {LT, LV};
        }
        const A = run(.3), B = run(.05);
        const best = L=>L.reduce((a,b)=>b[1]<a[1]?b:a);
        const bA = best(A.LV), bB = best(B.LV);
        const all = [...A.LV, ...B.LV, ...A.LT].map(p=>p[1]);
        const ymin = Math.floor(Math.min(...all)*50)/50, ymax = Math.ceil(Math.max(...all)*50)/50;
        return DL.C.lines({xmin:1, xmax:M, ymin, ymax, xl:'número de árvores M', yl:'perda logística', tf:v=>api.nf(v,4), yf:v=>api.nf(v,2), xt:[1,50,100,150,200,250],
          series:[{name:'validação · η = 0,3', pts:A.LV, col:DL.SER[1]},{name:'validação · η = 0,05', pts:B.LV, col:DL.SER[0]},{name:'treino · η = 0,3', pts:A.LT, col:DL.SER[5], dash:[5,4], w:1.6}],
          points:[{x:bA[0], y:bA[1], col:DL.SER[1], label:'mín. '+bA[0], dy:-8},{x:bB[0], y:bB[1], col:DL.SER[0], label:'mín. '+bB[0], dy:16}], dur:2600})(api);
      }},
    {name:'Peso × λ', prov:'calc', note:'Peso ótimo w* = −G/(H + λ) das três folhas do diagrama quando λ cresce. A folha C tem pouca informação (H = 5,76) e encolhe rápido; a folha A (H = 26,9) quase não muda. É assim que λ protege contra folhas pequenas e extremas.',
      fn: api => {
        const L = Array.from({length:81},(_,i)=>i*.25), lf = (G,H)=>L.map(l=>[l, -G/(H+l)]);
        return DL.C.lines({xmin:0, xmax:20, ymin:-1, ymax:3, xl:'λ (regularização L2 dos pesos)', yl:'w*', endLabels:true, tf:v=>api.nf(v,3), yf:v=>api.nf(v,1),
          series:[{name:'folha C', pts:lf(-17,5.76), col:DL.SER[1]},{name:'folha B', pts:lf(-3,5.76), col:DL.SER[2]},{name:'folha A', pts:lf(20,26.88), col:DL.SER[0]}]})(api);
      }}
  ],
  cards:{
    oque:'Implementação regularizada e escalável de <b>gradient boosting</b> de árvores: expansão de 2ª ordem da perda, penalidade Ω na complexidade, direção padrão para ausentes, histogramas e paralelismo por atributo.',
    intuicao:'Cada árvore é um pequeno passo de Newton: vê onde o modelo erra (g), quão confiável é a correção (h) e corrige só um pouco (η) para não decorar a amostra.',
    quando:'PD de aplicação e de comportamento, LGD e EAD/CCF com muitas variáveis tabulares, ausentes e não linearidades; champion típico contra o scorecard logístico.',
    limite:'Menos transparente que o scorecard: pede restrições monotônicas, SHAP e monitoramento para uso regulatório. Probabilidades podem exigir calibração; sobreajusta sem parada antecipada.',
    custo:'Treino proporcional a árvores × atributos × observações (blocos pré-ordenados ou histogramas, paralelo); inferência O(M · profundidade) por cliente, em milissegundos.'
  },
  refs:[
    {k:'paper', t:'Chen, T.; Guestrin, C. (2016). XGBoost: a scalable tree boosting system. Proceedings of the 22nd ACM SIGKDD, 785–794.', u:'https://doi.org/10.1145/2939672.2939785'},
    {k:'paper', t:'Friedman, J. H. (2001). Greedy function approximation: a gradient boosting machine. The Annals of Statistics, 29(5), 1189–1232.', u:'https://doi.org/10.1214/aos/1013203451'},
    {k:'paper', t:'Lundberg, S. M.; Lee, S.-I. (2017). A unified approach to interpreting model predictions. NeurIPS 30. arXiv:1705.07874.', u:'https://arxiv.org/abs/1705.07874'},
    {k:'paper', t:'Lundberg, S. M. et al. (2020). From local explanations to global understanding with explainable AI for trees. Nature Machine Intelligence, 2, 56–67.', u:'https://doi.org/10.1038/s42256-019-0138-9'},
    {k:'soft', t:'XGBoost — documentação oficial (parâmetros, restrições monotônicas, SHAP).', u:'https://xgboost.readthedocs.io/'}
  ],
  books:[['murphy1','Cap. 18 — Trees, Forests, Bagging, and Boosting']]
});
})();
