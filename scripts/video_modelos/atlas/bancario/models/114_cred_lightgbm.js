/* LightGBM — Ke et al. (2017). Diagrama: histograma de um atributo (bins com Σg, Σh), varredura do ganho por bin,
   crescimento folha a folha (best-first) contra nível a nível, GOSS (amostra pelo |g|), EFB (atributos exclusivos
   num só) e soma das árvores até a PD. Gráfico: redução da perda × número de folhas, folha a folha × nível a nível. */
(function(){
const fixPt = (s,p) => s.replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${p[0][0]}" cy="${p[0][1]}"/>`);
const R = (s=>()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)(11);
const gs = () => Math.sqrt(-2*Math.log(R()+1e-12))*Math.cos(2*Math.PI*R());
const UT = Array.from({length:120},()=>Math.min(1.19, Math.max(0, .5+.26*gs())));
const NB = 16, BX = 40, BW = 392, bx = b => BX + b*BW/NB;
const CNT = Array(NB).fill(0); UT.forEach(u=>CNT[Math.min(NB-1, Math.floor(u/1.2*NB))]++);
const GAIN = [0,2,4,7,10,13,17,21,25,29,31.2,27,20,14,8,3];
const GY = g => 298 - g/31.2*68;
const GOSS = [.95,.93,.9,.88,.62,.5,.41,.35,.3,.26,.22,.19,.16,.14,.12,.1,.08,.07,.05,.04];
const ONE = [[1,0,0],[0,1,0],[0,0,0],[0,1,0],[0,0,1],[1,0,0]], BUN = [1,2,0,2,3,1];

DL.model({
  id:'lightgbm', name:'LightGBM', full:'Light Gradient Boosting Machine', year:2017,
  authors:'Guolin Ke, Qi Meng, Thomas Finley et al. (Microsoft)', venue:'NeurIPS 2017',
  fam:'cred', tipo:'sup', apps:['tab'],
  summary:'O mesmo boosting de árvores, só que muito mais rápido: histogramas no lugar de ordenações, árvores que crescem pela folha mais promissora e amostras guiadas pelo gradiente. Feito para carteiras de milhões de contratos.',
  diaTitle:'histogramas, crescimento folha a folha, GOSS e EFB',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    const E = (p,o) => fixPt(D.edge(p,o||{}),p);
    const ticks = UT.map(u=>{ const x = (BX + u/1.2*BW).toFixed(1); return `M${x} 66 L${x} 82`; }).join(' ');
    const gcurve = 'M' + GAIN.slice(1).map((g,i)=>`${bx(i+1).toFixed(1)} ${GY(g).toFixed(1)}`).join(' L');
    /* GOSS: barras ordenadas por |g| */
    const gw = (264 - 19*3)/20; let goss = '';
    GOSS.forEach((v,i)=>{
      const x = 34 + i*(gw+3), h = v*70, keep = i<4, smp = i===9 || i===15;
      goss += `<rect class="gr" x="${x.toFixed(1)}" y="${(454-h).toFixed(1)}" width="${gw.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="var(--bc)" fill-opacity="${keep||smp?.88:.18}" ${D.dat({s:3,n:3,hot:keep||smp?[3]:[],style:`transition-delay:${i*40}ms`})}/>`;
      if (smp) goss += D.txt((x+gw/2).toFixed(1), (454-h-6).toFixed(1), '×8', {c:'tmb', s:3, n:3, hot:[3], size:11});
    });
    /* EFB: one-hot exclusivo → um bundle */
    let efb = '';
    BUN.forEach((b,i)=>{ efb += D.txt(550, 397+i*21, String(b), {c:'tmb', a:'start', s:4, n:4, hot:[4], size:11.5}); });
    return `
    <!-- ======== HISTOGRAMA ======== -->
    ${D.plate({x:16,y:36,w:440,h:290,label:'HISTOGRAMA · UTILIZAÇÃO DO LIMITE',s:0,n:0,hot:[0,1]})}
    ${D.txt(40,60,'valores brutos de x (n = 1 milhão de clientes)',{c:'t2',a:'start',s:0,n:0,size:11})}
    ${D.curve(ticks,{s:0,n:0,hot:[0],w:1.2})}
    ${D.txt(40,99,'16 de 255 bins: cada um guarda Σg, Σh e n',{c:'t2',a:'start',s:0,n:0,hot:[0],size:11})}
    ${D.bars({x:BX,y:106,w:BW,h:70,vals:CNT,gap:3,s:0,n:0})}
    ${['0%','30%','60%','90%','120%'].map((t,k)=>D.txt(bx(k*4),192,t,{c:'tm',s:0,n:0,size:10.5})).join('')}
    ${D.raw(`<circle class="nbg" cx="${BX-2}" cy="106" r="8.6" ${D.dat({s:0,n:0})}/><text class="nbt" x="${BX-2}" y="109.4" text-anchor="middle" ${D.dat({s:0,n:0})}>1</text>`)}
    ${D.curve(`M${bx(10)} 104 L${bx(10)} 298`,{s:1,n:1,hot:[1],c:'dash',w:1.5})}
    ${D.edge([[BX,298],[436,298]],{s:1,n:1,hot:[],noarrow:true,flow:false})}
    ${D.curve(gcurve,{s:1,n:1,hot:[1],w:2.4})}
    ${D.txt(40,222,'ganho do corte b (máx. em util ≥ 75%)',{c:'t2',a:'start',s:1,n:1,hot:[1],size:11})}
    ${D.raw(`<g class="nu" ${D.dat({s:1,n:1})}><circle cx="${bx(10)}" cy="${GY(31.2).toFixed(1)}" r="5.5"/></g>`)}
    ${D.txt(bx(10)+9,GY(31.2)-4,'Δ 31,2',{c:'tmb',a:'start',s:1,n:1,hot:[1],size:11.5})}
    ${D.txt(436,318,'filho maior = pai − irmão',{c:'tm',a:'end',s:1,n:1,hot:[1],size:10.5})}

    <!-- ======== FOLHA A FOLHA ======== -->
    ${D.plate({x:476,y:36,w:468,h:290,label:'FOLHA A FOLHA · 5 FOLHAS',s:2,n:2,hot:[2]})}
    ${D.box({x:600,y:54,w:100,h:34,t:'util ≥ 75%',sub:'Δ₁ = 31,2',s:2,n:2,fs:12.5})}
    ${E([[625,88],[625,100],[540,100],[540,118]],{s:2,n:2,flow:false})}
    ${E([[675,88],[675,100],[755,100],[755,112]],{s:2,n:2})}
    ${D.box({x:510,y:118,w:60,h:26,t:'2,1%',s:2,n:2,c:'ghost',fs:12,badge:false,hot:[]})}
    ${D.txt(540,162,'Δ = 1,9',{c:'tm',s:2,n:2,size:10.5})}
    ${D.box({x:700,y:112,w:110,h:34,t:'atraso ≥ 30 d',sub:'Δ₂ = 12,4',s:2,n:2,fs:12.5,badge:false})}
    ${E([[730,146],[730,160],[666,160],[666,176]],{s:2,n:2,flow:false})}
    ${E([[780,146],[780,160],[825,160],[825,170]],{s:2,n:2})}
    ${D.box({x:636,y:176,w:60,h:26,t:'7,4%',s:2,n:2,c:'soft',fs:12,badge:false,hot:[]})}
    ${D.box({x:770,y:170,w:110,h:34,t:'renda < 2 SM',sub:'Δ₃ = 6,1',s:2,n:2,fs:12.5,badge:false})}
    ${E([[800,204],[800,218],[746,218],[746,234]],{s:2,n:2,flow:false})}
    ${E([[850,204],[850,218],[875,218],[875,228]],{s:2,n:2})}
    ${D.box({x:716,y:234,w:60,h:26,t:'11%',s:2,n:2,c:'soft',fs:12,badge:false,hot:[]})}
    ${D.box({x:820,y:228,w:110,h:34,t:'conta < 6 m',sub:'Δ₄ = 5,3',s:2,n:2,fs:12.5,badge:false})}
    ${E([[855,262],[855,276],[828,276],[828,290]],{s:2,n:2,flow:false})}
    ${E([[895,262],[895,276],[900,276],[900,290]],{s:2,n:2,flow:false})}
    ${D.box({x:800,y:290,w:56,h:26,t:'18%',s:2,n:2,c:'soft',fs:12,badge:false,hot:[]})}
    ${D.box({x:870,y:290,w:60,h:26,t:'31%',s:2,n:2,c:'soft',fs:12,badge:false,hot:[]})}
    ${D.txt(492,214,'nível a nível (5 folhas):',{c:'t2',a:'start',s:2,n:2,size:11})}
    ${D.txt(492,232,'31,2 + 1,9 + 12,4 + 6,1',{c:'tm',a:'start',s:2,n:2,size:11})}
    ${D.txt(492,250,'= 51,6',{c:'tm',a:'start',s:2,n:2,size:11})}
    ${D.txt(492,276,'folha a folha:',{c:'t2',a:'start',s:2,n:2,hot:[2],size:11})}
    ${D.txt(492,294,'31,2 + 12,4 + 6,1 + 5,3',{c:'tm',a:'start',s:2,n:2,hot:[2],size:11})}
    ${D.txt(492,312,'= 55,0',{c:'tmb',a:'start',s:2,n:2,hot:[2],size:12})}

    <!-- ======== GOSS ======== -->
    ${D.plate({x:16,y:346,w:300,h:220,label:'GOSS · AMOSTRA PELO GRADIENTE',s:3,n:3,hot:[3]})}
    ${D.txt(34,378,'clientes ordenados por |g|',{c:'t2',a:'start',s:3,n:3,size:11})}
    ${goss}
    ${D.brace({x1:34,x2:34+4*(gw+3)-3,y:462,label:'a = 20%',s:3,n:3,hot:[3]})}
    ${D.brace({x1:34+4*(gw+3),x2:298,y:462,label:'resto: sorteia b = 10%',s:3,n:3,hot:[3]})}
    ${D.txt(166,520,'(1 − a)/b = 0,8 / 0,1 = 8',{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.txt(166,544,'30% dos dados, ganho quase igual',{c:'t2',s:3,n:3,size:11})}

    <!-- ======== EFB ======== -->
    ${D.plate({x:336,y:346,w:290,h:220,label:'EFB · ATRIBUTOS EXCLUSIVOS',s:4,n:4,hot:[4]})}
    ${['A','P','C'].map((t,j)=>D.txt(379+j*21,380,t,{c:'tmb',s:4,n:4,size:11.5})).join('')}
    ${D.grid({x:370,y:387,rows:6,cols:3,cell:18,gap:3,vals:(i,j)=>ONE[i][j],s:4,n:4})}
    ${E([[442,449],[530,449]],{s:4,n:4,label:'EFB',lx:486,ly:442})}
    ${D.txt(486,468,'3 colunas → 1',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(545,380,'bin',{c:'tmb',s:4,n:4,size:11.5})}
    ${D.grid({x:536,y:387,rows:6,cols:1,cell:18,gap:3,vals:i=>[0,.4,.7,1][BUN[i]],s:4,n:4,badge:false})}
    ${efb}
    ${D.txt(350,532,'A = agência · P = app · C = correspondente',{c:'t2',a:'start',s:4,n:4,size:10.5})}
    ${D.txt(350,552,'bin do bundle = bin próprio + deslocamento',{c:'tm',a:'start',s:4,n:4,hot:[4],size:10.5})}

    <!-- ======== SOMA E PD ======== -->
    ${D.plate({x:646,y:346,w:298,h:220,label:'SOMA DAS ÁRVORES · PD',s:5,n:5,hot:[5]})}
    ${D.box({x:662,y:386,w:104,h:42,t:'F₀ = −2,94',sub:'logit base',s:5,n:5,fs:13})}
    ${D.op({x:784,y:407,r:11,t:'+',s:5,n:5})}
    ${D.box({x:802,y:386,w:124,h:42,t:'η Σ fₘ = +0,32',sub:'M = 400 árvores',s:5,n:5,fs:13,badge:false})}
    ${E([[864,428],[864,452]],{s:5,n:5})}
    ${D.op({x:864,y:466,r:14,t:'σ',s:5,n:5,fs:16})}
    ${E([[850,466],[798,466]],{s:5,n:5})}
    ${D.box({x:662,y:446,w:136,h:42,t:'PD 12 m = 6,8%',sub:'σ(−2,62)',s:5,n:5,fs:13,badge:false})}
    ${D.txt(795,522,'artigo: até 20× mais rápido que',{c:'t2',s:5,n:5,size:11})}
    ${D.txt(795,540,'o GBDT tradicional, acurácia quase igual',{c:'t2',s:5,n:5,size:11})}
    `;
  },
  steps:[
    {t:'Histogramas', d:'max_bin = 255', cap:'O LightGBM (Light Gradient Boosting Machine) discretiza cada atributo contínuo uma única vez, em até 255 bins. Cada bin guarda Σg, Σh e a contagem: a busca de cortes passa a varrer 255 bins, não um milhão de clientes.',
      ex:'10^6\\text{ clientes}\\;\\to\\;255\\text{ bins por atributo}'},
    {t:'Ganho por bin', d:'varredura acumulada', cap:'Acumulando os bins da esquerda para a direita, o ganho de cada corte sai das somas G e H, como no XGBoost. O melhor corte em utilização é ≥ 75% (Δ 31,2), e o histograma do filho maior sai de graça: pai menos irmão.',
      ex:'\\text{hist}_{\\text{dir}}=\\text{hist}_{\\text{pai}}-\\text{hist}_{\\text{esq}}'},
    {t:'Folha a folha', d:'best-first', cap:'Em vez de dividir um nível inteiro, o LightGBM divide sempre a folha com maior redução de perda, onde quer que ela esteja. Com as mesmas 5 folhas, a árvore desce pelo ramo de risco e reduz a perda em 55,0, contra 51,6 nível a nível.',
      ex:'31{,}2+12{,}4+6{,}1+5{,}3=55{,}0\\;>\\;51{,}6'},
    {t:'GOSS', d:'amostra pelo $|g|$', cap:'Clientes com gradiente pequeno já estão bem previstos. O GOSS (Gradient-based One-Side Sampling) mantém os 20% de maior |g|, sorteia 10% do resto e multiplica esses por 8 para não enviesar o ganho.',
      ex:'\\frac{1-a}{b}=\\frac{1-0{,}2}{0{,}1}=8'},
    {t:'EFB', d:'atributos exclusivos', cap:'Variáveis esparsas que nunca são não nulas ao mesmo tempo, como o canal de contratação em one-hot, viram uma só. O EFB (Exclusive Feature Bundling) desloca os bins de cada uma e funde as colunas sem perder informação.',
      ex:'\\text{bin}_{\\text{app}}+\\text{deslocamento}=1+1=2'},
    {t:'Soma e PD', d:'$\\sigma(F_M)$', cap:'As árvores se somam como em todo gradient boosting e a sigmoide entrega a PD de 12 meses. Com histogramas, GOSS e EFB, o artigo relata treino até 20 vezes mais rápido que o GBDT tradicional, com acurácia quase igual.',
      ex:'\\sigma(-2{,}94+0{,}32)=\\sigma(-2{,}62)=6{,}8\\%', ms:5000}
  ],
  fm:[
    {n:0, tex:'G_k=\\sum_{i\\in\\text{bin }k}g_i,\\qquad H_k=\\sum_{i\\in\\text{bin }k}h_i', lbl:'histograma: somas de gradiente e hessiana por bin'},
    {n:1, tex:'\\text{Ganho}(b)=\\frac{G_{\\le b}^2}{H_{\\le b}+\\lambda}+\\frac{G_{>b}^2}{H_{>b}+\\lambda}-\\frac{G^2}{H+\\lambda}', lbl:'ganho de cada corte a partir das somas acumuladas'},
    {n:2, tex:'\\ell^*=\\arg\\max_{\\ell\\,\\in\\,\\text{folhas}}\\;\\max_{j,\\,b}\\;\\text{Ganho}_\\ell(j,b)', lbl:'crescimento folha a folha, até num_leaves'},
    {n:3, tex:'G_L\\approx\\sum_{i\\in A_L}g_i+\\frac{1-a}{b}\\sum_{i\\in B_L}g_i', lbl:'GOSS: A = maiores |g| (a·n), B = amostra do resto (b·n)'},
    {n:4, tex:'\\text{bin}_{\\text{bundle}}=\\text{bin}_j(x_j)+\\text{desloc}_j\\quad(x_j\\neq0)', lbl:'EFB: atributos exclusivos dividem uma só coluna de bins'},
    {n:5, tex:'\\widehat{PD}=\\sigma\\Big(F_0+\\eta\\sum_{m=1}^{M}f_m(x)\\Big)', lbl:'soma das árvores e PD de 12 meses'}
  ],
  charts:[
    {name:'Folha × nível', prov:'sim', note:'Uma árvore cresce sobre 5 000 clientes sintéticos, com ganhos de Newton calculados de verdade. Com o mesmo número de folhas, crescer folha a folha reduz mais a perda: nível a nível gasta folhas em segmentos já homogêneos. Por isso o LightGBM controla a complexidade por num_leaves e min_data_in_leaf, não pela profundidade.',
      fn: api => {
        const r = api.rng(23), n = 5000, NF = 7, LAM = 1, MINL = 20, NBk = 32, sg = u=>1/(1+Math.exp(-u));
        const X = [], Y = [];
        for (let i=0;i<n;i++){ const ut = Math.min(1.2, Math.max(0, .5+.28*api.gauss(r))), atr = r()<.75 ? 0 : 1+Math.floor(r()*90), rd = api.gauss(r), ct = Math.floor(r()*120);
          const x = [ut, atr, rd, ct, api.gauss(r), api.gauss(r), api.gauss(r)];
          const hi = ut>.75 ? 1 : 0, z = -3.6 + 1.7*hi + .035*atr*hi + .9*(rd<-.8?1:0)*hi - .012*ct*(1-hi);
          X.push(x); Y.push(r()<sg(z)?1:0); }
        const pbar = Y.reduce((a,b)=>a+b,0)/n, g = Y.map(y=>pbar-y), h = Y.map(()=>pbar*(1-pbar));
        const thr = []; for (let j=0;j<NF;j++){ const v = X.map(x=>x[j]).sort((a,b)=>a-b), t = []; for (let b=1;b<NBk;b++){ const q = v[Math.floor(b*n/NBk)]; if (!t.length || q>t[t.length-1]) t.push(q); } thr.push(t); }
        const bin = (v,t)=>{ let lo = 0, hi = t.length; while (lo<hi){ const m = (lo+hi)>>1; if (v<t[m]) hi = m; else lo = m+1; } return lo; };
        const B = X.map(x=>x.map((v,j)=>bin(v,thr[j])));
        function best(idx){
          let G = 0, H = 0; for (const i of idx){ G += g[i]; H += h[i]; }
          let bg = 0, bj = -1, bs = -1;
          for (let j=0;j<NF;j++){ const nb = thr[j].length+1, hg = new Float64Array(nb), hh = new Float64Array(nb), hc = new Int32Array(nb);
            for (const i of idx){ const b = B[i][j]; hg[b] += g[i]; hh[b] += h[i]; hc[b]++; }
            let GL = 0, HL = 0, CL = 0; for (let s=0;s<nb-1;s++){ GL += hg[s]; HL += hh[s]; CL += hc[s]; if (CL<MINL || idx.length-CL<MINL) continue;
              const gain = .5*(GL*GL/(HL+LAM)+(G-GL)*(G-GL)/(H-HL+LAM)-G*G/(H+LAM)); if (gain>bg){ bg = gain; bj = j; bs = s; } } }
          return {idx, gain:bg, j:bj, s:bs};
        }
        const split = L=>{ const a = [], b = []; for (const i of L.idx) (B[i][L.j]>L.s ? b : a).push(i); return [best(a), best(b)]; };
        const all = Array.from({length:n},(_,i)=>i), MAXL = 32;
        const lw = [[1,0]]; { let leaves = [best(all)], cum = 0; while (leaves.length<MAXL){ let k = -1, bg = 0; leaves.forEach((L,i)=>{ if (L.gain>bg){ bg = L.gain; k = i; } }); if (k<0) break; const L = leaves[k]; cum += L.gain; leaves.splice(k,1,...split(L)); lw.push([leaves.length, cum]); } }
        const vw = [[1,0]]; { let level = [best(all)], cum = 0, count = 1; while (count<MAXL && level.length){ const next = []; for (const L of level){ if (count>=MAXL) break; if (L.j<0 || L.gain<=0){ continue; } cum += L.gain; count++; next.push(...split(L)); vw.push([count, cum]); } level = next; } }
        const ymax = Math.ceil(Math.max(lw[lw.length-1][1], vw[vw.length-1][1])/10)*10;
        return DL.C.lines({xmin:1, xmax:MAXL, ymin:0, ymax, xl:'número de folhas da árvore', yl:'redução da perda', tf:v=>api.nf(v,1), xt:[1,4,8,12,16,20,24,28,32], endLabels:true,
          series:[{name:'folha a folha', pts:lw, col:DL.SER[0], w:2.4},{name:'nível a nível', pts:vw, col:DL.SER[1], dash:[5,4], ldy:8}], dur:2400})(api);
      }}
  ],
  cards:{
    oque:'Implementação de gradient boosting de árvores focada em velocidade e memória: <b>histogramas</b>, crescimento <b>folha a folha</b>, amostragem <b>GOSS</b> e agrupamento <b>EFB</b> de atributos esparsos.',
    intuicao:'Não é preciso olhar cada cliente para achar um bom corte: 255 resumos por atributo bastam, e o esforço vai para a folha e para os clientes onde o modelo mais erra.',
    quando:'Carteiras muito grandes (cartões, varejo, cobrança), centenas de atributos, retreino frequente e pontuação em lote; PD, LGD, EAD/CCF e modelos de propensão.',
    limite:'Árvores folha a folha sobreajustam bases pequenas: limite num_leaves, max_depth e min_data_in_leaf. Mesmas exigências de explicação (SHAP), monotonicidade e calibração do XGBoost.',
    custo:'Busca de corte O(bins × atributos) por nó em vez de O(n × atributos); histogramas reaproveitados por subtração; memória de 1 byte por valor com max_bin ≤ 255.'
  },
  refs:[
    {k:'paper', t:'Ke, G.; Meng, Q.; Finley, T.; Wang, T.; Chen, W.; Ma, W.; Ye, Q.; Liu, T.-Y. (2017). LightGBM: a highly efficient gradient boosting decision tree. Advances in Neural Information Processing Systems 30, 3146–3154.', u:'https://proceedings.neurips.cc/paper/2017/hash/6449f44a102fde848669bdd9eb6b76fa-Abstract.html'},
    {k:'paper', t:'Friedman, J. H. (2001). Greedy function approximation: a gradient boosting machine. The Annals of Statistics, 29(5), 1189–1232.', u:'https://doi.org/10.1214/aos/1013203451'},
    {k:'paper', t:'Shi, H. (2007). Best-first decision tree learning. Dissertação de mestrado, University of Waikato.'},
    {k:'soft', t:'LightGBM — documentação oficial (Features: leaf-wise growth, histogramas, GOSS, EFB; ajuste de parâmetros).', u:'https://lightgbm.readthedocs.io/'}
  ],
  books:[['murphy1','Cap. 18 — Trees, Forests, Bagging, and Boosting']]
});
})();
