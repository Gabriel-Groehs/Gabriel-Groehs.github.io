/* MLP + retropropagação — Rumelhart, Hinton & Williams (1986). Gráfico: rede 2-14-14-1 treinada ao vivo no navegador. */
(function(){
/* descida do gradiente num relevo 1D (para a bolinha do diagrama) */
const Lw = w => .55*(w-.62)**2*6 + .09*Math.sin(9*w) + .05;
const dLw = w => .55*2*(w-.62)*6 + .81*Math.cos(9*w);
const GD = (()=>{ let w = .05; const out = [w]; for (let i=0;i<40;i++){ w -= .045*dLw(w); out.push(w); } return out; })();
const gx = w => 556 + w*360, gy = w => 420 - Lw(w)*120;

DL.model({
  id:'mlp', name:'MLP + Backprop', full:'Perceptron multicamadas e retropropagação', year:1986,
  authors:'David Rumelhart, Geoffrey Hinton & Ronald Williams', venue:'Nature 323',
  fam:'ff', tipo:'sup', apps:['tab','vis'], parent:'perceptron',
  summary:'Camadas de neurônios com ativação não linear, compostas umas sobre as outras, aproximam qualquer função contínua; a retropropagação aplica a regra da cadeia de trás para frente e calcula todos os gradientes com o custo de uma passada.',
  diaTitle:'rede totalmente conectada, passada direta e retropropagação',
  legend:['neu','op','edge','grad'],
  diagram: D => {
    const L = ['ENTRADA','OCULTA 1','OCULTA 2','SAÍDA'];
    const xs = [120,300,480,660];
    let s = '';
    xs.forEach((x,i)=>{ s += D.plate({x:x-42,y:46,w:84,h:246,label:L[i],tw:L[i].length*7.1+16,s:i,n:i,hot:i===0?[0]:[i,5]}); });
    return `
    ${s}
    ${D.layer({id:'L0',x:120,y:165,count:3,gap:52,r:11,s:0,n:0,vals:[.8,.3,.55],label:'x ∈ ℝ³',ly:24})}
    ${D.layer({id:'L1',x:300,y:165,count:5,gap:42,r:10,s:1,n:1,vals:[.1,.9,.4,0,.7],label:'ReLU',ly:24})}
    ${D.layer({id:'L2',x:480,y:165,count:5,gap:42,r:10,s:2,n:2,vals:[.6,0,.8,.3,.2],label:'ReLU',ly:24})}
    ${D.layer({id:'L3',x:660,y:165,count:2,gap:64,r:12,s:3,n:3,vals:[.85,.15],label:'softmax',ly:24})}
    ${D.dense('L0','L1',{s:1,n:1,hot:[1]})}
    ${D.dense('L1','L2',{s:2,n:2,hot:[2]})}
    ${D.dense('L2','L3',{s:3,n:3,hot:[3]})}
    ${D.dense('L0','L1',{s:5,n:5,grad:true})}
    ${D.dense('L1','L2',{s:5,n:5,grad:true})}
    ${D.dense('L2','L3',{s:5,n:5,grad:true})}
    ${D.txt(92,118,'x₁',{c:'tx',a:'end',s:0,n:0})}${D.txt(92,170,'x₂',{c:'tx',a:'end',s:0,n:0})}${D.txt(92,222,'x₃',{c:'tx',a:'end',s:0,n:0})}
    ${D.txt(210,36,'W⁽¹⁾, b⁽¹⁾',{c:'tmb',s:1,n:1,hot:[1]})}${D.txt(390,36,'W⁽²⁾, b⁽²⁾',{c:'tmb',s:2,n:2,hot:[2]})}${D.txt(570,36,'W⁽³⁾, b⁽³⁾',{c:'tmb',s:3,n:3,hot:[3]})}
    <rect class="grx" x="680" y="127" width="${.85*44}" height="10" rx="2" fill="var(--bc)" fill-opacity=".85" ${D.dat({s:3,n:3})}/><rect class="grx" x="680" y="191" width="${.15*44}" height="10" rx="2" fill="var(--bc)" fill-opacity=".85" ${D.dat({s:3,n:3})}/>
    ${D.txt(680,121,'P = 0,85',{c:'tm',a:'start',s:3,n:3,size:10})}${D.txt(680,215,'P = 0,15',{c:'tm',a:'start',s:3,n:3,size:10})}
    ${D.edge([[720,165],[800,165]],{s:4,n:4,label:'ŷ',lx:760,ly:158})}
    ${D.box({x:800,y:60,w:130,h:38,t:'y',sub:'rótulo (one-hot)',s:4,n:4,m:true,badge:false})}
    ${D.edge([[865,98],[865,140]],{s:4,n:4})}
    ${D.box({x:800,y:140,w:130,h:50,t:'L(ŷ, y)',sub:'entropia cruzada',s:4,n:4,m:true,fs:18})}
    ${D.edge([[865,190],[865,312],[130,312]],{s:5,n:5,grad:true,flow:3,label:'∂L/∂W — gradientes viajam de trás para frente',lx:520,ly:328})}
    ${D.txt(570,302,'δ⁽³⁾ = ŷ − y',{c:'tmb',s:5,n:5,hot:[5]})}${D.txt(390,302,'δ⁽²⁾',{c:'tmb',s:5,n:5,hot:[5]})}${D.txt(210,302,'δ⁽¹⁾',{c:'tmb',s:5,n:5,hot:[5]})}
    <!-- anatomia de um neurônio -->
    ${D.plate({x:30,y:346,w:470,h:86,label:'ANATOMIA DE UM NEURÔNIO',s:0,hot:[0,1,2],n:1})}
    ${[0,1,2].map(i=>`<g class="nu" ${D.dat({s:0,n:0})}><circle cx="78" cy="${366+i*24}" r="8"/></g>${D.txt(62,370+i*24,'x'+'₁₂₃'[i],{c:'tx',a:'end',s:0,n:0,size:13})}${D.edge([[86,366+i*24],[236,389]],{s:1,n:1,r:0})}`).join('')}
    ${D.txt(150,358,'w₁',{c:'tx',s:1,n:1,hot:[1],size:13})}${D.txt(160,386,'w₂',{c:'tx',s:1,n:1,hot:[1],size:13})}${D.txt(150,420,'w₃',{c:'tx',s:1,n:1,hot:[1],size:13})}
    ${D.op({x:250,y:389,r:15,t:'Σ',s:1,n:1})}
    ${D.txt(282,365,'+ b',{c:'tx',s:1,n:1,hot:[1],size:13})}
    ${D.edge([[265,389],[312,389]],{s:1,n:1,label:'z',lx:288,ly:383})}
    <g class="bx" ${D.dat({s:1,n:1,hot:[1,2]})}><rect x="312" y="364" width="74" height="50" rx="8"/></g>
    ${D.curve('M320 404 L349 404 L379 372',{s:1,n:1,hot:[1,2],w:2.4})}
    ${D.txt(349,378,'φ',{c:'tx',s:1,n:1,size:14})}
    ${D.edge([[386,389],[446,389]],{s:1,n:1,label:'a = φ(z)',lx:416,ly:382})}
    <g class="nu" ${D.dat({s:1,n:1})}><circle cx="456" cy="389" r="9"/></g>
    <!-- descida do gradiente -->
    ${D.plate({x:530,y:346,w:410,h:86,label:'DESCIDA DO GRADIENTE',s:6,n:6,hot:[6]})}
    ${D.curve('M'+Array.from({length:61},(_,i)=>{ const w = i/60; return `${gx(w).toFixed(1)} ${gy(w).toFixed(1)}`; }).join(' L'),{s:6,n:6,hot:[6],col:'#8d99a7',w:1.6})}
    ${D.txt(760,368,'w ← w − η · ∂L/∂w',{c:'tmb',s:6,n:6,hot:[6]})}
    ${D.txt(930,426,'w',{c:'tx',a:'end',s:6,n:6,size:12})}
    <g ${D.dat({s:6,n:6})}><circle id="gdBall" cx="${gx(GD[0]).toFixed(1)}" cy="${(gy(GD[0])-6).toFixed(1)}" r="6.5" fill="var(--bc)" stroke="#fff" stroke-width="2"/></g>
    `;
  },
  tick:(t,k,svg)=>{
    const b = svg.querySelector('#gdBall'); if (!b) return;
    if (k!==6){ return; }
    const u = (t/140) % (GD.length+14), i = Math.min(GD.length-1, Math.floor(u)), f = Math.min(1, u-i), w = i<GD.length-1 ? GD[i]+(GD[i+1]-GD[i])*f : GD[i];
    b.setAttribute('cx', gx(w).toFixed(1)); b.setAttribute('cy', (gy(w)-6).toFixed(1));
  },
  steps:[
    {t:'Entrada', d:'vetor $x$', cap:'Cada exemplo entra como um vetor de atributos <b>x</b>. A camada de entrada não calcula nada: só distribui os valores para todos os neurônios da camada seguinte. Embaixo, a anatomia de um neurônio, que se repete em toda a rede.', sym:[['x\\in\\mathbb{R}^{d}','atributos do exemplo'],['a^{(0)}','ativação da camada 0']]},
    {t:'Oculta 1', d:'$z=Wx+b$, $a=\\varphi(z)$', cap:'Cada neurônio faz uma <b>soma ponderada</b> das entradas mais um viés (z) e passa o resultado por uma <b>ativação não linear</b> φ. Em forma matricial, a camada inteira é z = W x + b. Sem φ, empilhar camadas seria apenas outra transformação linear.', sym:[['W^{(1)}','pesos aprendidos'],['b^{(1)}','viés'],['\\varphi','ativação (ReLU, tanh…)']], ex:'z=0{,}5\\cdot0{,}8-0{,}3\\cdot0{,}3+0{,}9\\cdot0{,}55+0{,}1=0{,}905'},
    {t:'Oculta 2', d:'composição', cap:'A segunda camada recebe as ativações da primeira e repete a operação. A profundidade é <b>composição de funções</b>: cada camada redesenha o espaço para a seguinte, até que as classes fiquem linearmente separáveis na última camada.', sym:[['f=f^{(3)}\\circ f^{(2)}\\circ f^{(1)}','rede como composição'],['\\operatorname{ReLU}(z)=\\max(0,z)','ativação mais usada hoje']]},
    {t:'Saída', d:'softmax', cap:'A camada de saída produz um escore por classe; a <b>softmax</b> transforma escores em probabilidades positivas que somam 1. Aqui a rede atribui 0,85 à classe correta.', sym:[['\\hat y_k','probabilidade da classe k'],['e^{z_k}','exponencial do escore']], ex:'\\hat y=\\operatorname{softmax}(2{,}1;\\,0{,}4)=(0{,}85;\\,0{,}15)'},
    {t:'Perda', d:'entropia cruzada', cap:'A <b>entropia cruzada</b> compara a distribuição prevista com o rótulo verdadeiro: é o logaritmo negativo da probabilidade dada à classe certa. Errar com confiança custa caro.', sym:[['\\mathcal{L}','perda (a minimizar)'],['-\\log\\hat y_{\\text{certa}}','penaliza confiança errada']], ex:'\\mathcal{L}=-\\log 0{,}85\\approx0{,}163'},
    {t:'Retropropagação', d:'regra da cadeia', cap:'A <b>retropropagação</b> calcula o erro de cada camada, δ, de trás para frente: o δ da saída é ŷ − y; cada δ anterior é o δ seguinte multiplicado pela transposta dos pesos e pela derivada da ativação. Um único caminho de volta entrega o gradiente de <b>todos</b> os pesos, com custo comparável ao da passada direta.', sym:[['\\delta^{(l)}','erro da camada l'],['\\varphi\'(z)','derivada da ativação'],['\\odot','elemento a elemento']]},
    {t:'Atualização', d:'descida do gradiente', cap:'Com os gradientes, cada peso dá um pequeno passo contra a inclinação da perda (taxa de aprendizado η). Repetido em milhares de minilotes (SGD, Adam), o processo encontra pesos que separam os dados, como no treino ao vivo ao lado.', sym:[['\\eta','taxa de aprendizado'],['\\nabla_W\\mathcal{L}','gradiente']], ms:5200}
  ],
  fm:[
    {n:0, tex:'a^{(0)}=x\\in\\mathbb{R}^{d}', lbl:'a entrada é a ativação da camada 0'},
    {n:1, tex:'z^{(l)}=W^{(l)}a^{(l-1)}+b^{(l)},\\qquad a^{(l)}=\\varphi\\big(z^{(l)}\\big)', lbl:'soma ponderada + ativação, camada a camada', hot:[1,2]},
    {n:2, tex:'\\varphi(z)=\\max(0,z)\\quad\\text{(ReLU)}', lbl:'sem não linearidade, a rede inteira colapsaria numa única camada linear'},
    {n:3, tex:'\\hat y_k=\\frac{e^{z^{(L)}_k}}{\\sum_j e^{z^{(L)}_j}}', lbl:'softmax: escores → probabilidades'},
    {n:4, tex:'\\mathcal{L}(\\hat y,y)=-\\sum_k y_k\\log\\hat y_k', lbl:'entropia cruzada'},
    {n:5, tex:'\\delta^{(L)}=\\hat y-y,\\qquad \\delta^{(l)}=\\big(W^{(l+1)\\top}\\delta^{(l+1)}\\big)\\odot\\varphi\'\\big(z^{(l)}\\big)', lbl:'regra da cadeia de trás para frente'},
    {n:6, tex:'\\frac{\\partial\\mathcal{L}}{\\partial W^{(l)}}=\\delta^{(l)}a^{(l-1)\\top},\\qquad W\\leftarrow W-\\eta\\,\\frac{\\partial\\mathcal{L}}{\\partial W}', lbl:'gradiente de cada matriz de pesos e o passo de atualização', hot:[5,6]}
  ],
  charts:[
    {name:'Treino ao vivo', prov:'calc', note:'Uma rede <b>2 → 14 → 14 → 1</b> (tanh, saída sigmoide, Adam, η = 0,02) treina agora, no seu navegador, sobre duas espirais entrelaçadas: nenhuma reta separa as classes. O fundo é a probabilidade prevista; à direita, a perda (entropia cruzada) a cada iteração. ↻ recomeça.',
      fn: api => {
        const {ctx, W, H} = api, r = api.rng(5), N = 110, X = [], Y = [];
        for (let c=0;c<2;c++) for (let i=0;i<N;i++){ const u = i/N, rad = .12+.85*u, a = u*3.4*Math.PI + c*Math.PI; X.push([rad*Math.cos(a)+.03*api.gauss(r), rad*Math.sin(a)+.03*api.gauss(r)]); Y.push(c); }
        const S = [2,14,14,1], Wt = [], B = [], mW = [], vW = [], mB = [], vB = [];
        for (let l=0;l<3;l++){ const n = S[l+1]*S[l]; Wt.push(Float64Array.from({length:n},()=>api.gauss(r)*Math.sqrt(1/S[l])*(l===0?2.2:1))); B.push(new Float64Array(S[l+1])); mW.push(new Float64Array(n)); vW.push(new Float64Array(n)); mB.push(new Float64Array(S[l+1])); vB.push(new Float64Array(S[l+1])); }
        const sg = u=>1/(1+Math.exp(-u));
        function fwd(x, acts){ let a = x; if (acts) acts[0] = a; for (let l=0;l<3;l++){ const o = new Float64Array(S[l+1]); for (let j=0;j<S[l+1];j++){ let z = B[l][j]; for (let i=0;i<S[l];i++) z += Wt[l][j*S[l]+i]*a[i]; o[j] = l<2 ? Math.tanh(z) : sg(z); } a = o; if (acts) acts[l+1] = a; } return a[0]; }
        let it = 0; const MAX = 2600, LOSS = []; let acc = 0;
        function trainStep(){
          const gW = Wt.map(w=>new Float64Array(w.length)), gB = B.map(b=>new Float64Array(b.length)); let loss = 0, ok = 0; const acts = [];
          for (let s=0;s<X.length;s++){
            const p = fwd(X[s], acts), y = Y[s]; loss += -(y*Math.log(p+1e-9)+(1-y)*Math.log(1-p+1e-9)); ok += (p>.5)===(y===1);
            let d = new Float64Array([p-y]);
            for (let l=2;l>=0;l--){ const a = acts[l]; for (let j=0;j<S[l+1];j++){ gB[l][j] += d[j]; for (let i=0;i<S[l];i++) gW[l][j*S[l]+i] += d[j]*a[i]; }
              if (l>0){ const nd = new Float64Array(S[l]); for (let i=0;i<S[l];i++){ let v = 0; for (let j=0;j<S[l+1];j++) v += Wt[l][j*S[l]+i]*d[j]; nd[i] = v*(1-a[i]*a[i]); } d = nd; } }
          }
          it++; const lr = .02, b1 = .9, b2 = .999, n = X.length;
          for (let l=0;l<3;l++){ for (const [P,G,M,V] of [[Wt[l],gW[l],mW[l],vW[l]],[B[l],gB[l],mB[l],vB[l]]]) for (let q=0;q<P.length;q++){ const g = G[q]/n; M[q] = b1*M[q]+(1-b1)*g; V[q] = b2*V[q]+(1-b2)*g*g; P[q] -= lr*(M[q]/(1-Math.pow(b1,it)))/(Math.sqrt(V[q]/(1-Math.pow(b2,it)))+1e-8); } }
          LOSS.push([it, loss/n]); acc = ok/n;
        }
        const mapW = Math.min(H-20, W*.56), mx = 8, my = (H-mapW)/2, R = 1.15, res = 46, cs = mapW/res;
        const toPx = v => [mx+(v[0]+R)/(2*R)*mapW, my+(R-v[1])/(2*R)*mapW];
        const F = api.frame({l:mx+mapW+40, r:10, t:34, b:30, xmin:0, xmax:MAX, ymin:0, ymax:.8, xl:'iteração', xt:[0,1000,2000], yt:[0,.2,.4,.6,.8], yf:v=>api.nf(v,1)});
        api.legend([{name:'classe A', col:DL.SER[0], type:'dt'},{name:'classe B', col:DL.SER[1], type:'dt'},{name:'perda de treino', col:DL.SER[3], type:'ln'}]);
        api.table(['iteração','perda'], []);
        let grid = null, hov = null;
        function compGrid(){ grid = []; for (let i=0;i<res;i++){ const row = []; for (let j=0;j<res;j++){ const x = -R+(j+.5)/res*2*R, y = R-(i+.5)/res*2*R; row.push(fwd([x,y])); } grid.push(row); } }
        function draw(){
          api.clear();
          if (grid) for (let i=0;i<res;i++) for (let j=0;j<res;j++){ const p = grid[i][j]; ctx.fillStyle = p>.5 ? DL.SER[1] : DL.SER[0]; ctx.globalAlpha = .08+.32*Math.abs(p-.5)*2; ctx.fillRect(mx+j*cs, my+i*cs, cs+.6, cs+.6); }
          ctx.globalAlpha = 1; ctx.strokeStyle = DL.TOK.axis; ctx.strokeRect(mx+.5, my+.5, mapW-1, mapW-1);
          X.forEach((v,s)=>{ const [px,py] = toPx(v); api.dot(px, py, 2.8, DL.SER[Y[s]]); });
          F.draw(); api.line(F, LOSS.filter((_,i)=>i%3===0||i===LOSS.length-1), {col:DL.SER[3]});
          api.text(`iteração ${it}`, F.x1, 11, {size:10.5, col:DL.TOK.t1, weight:700, align:'right'}); api.text(`perda ${api.nf(LOSS.length?LOSS[LOSS.length-1][1]:0,3)} · acerto ${api.nf(acc*100,0)}%`, F.x1, 25, {size:10.5, col:DL.TOK.t2, weight:600, align:'right'});
          if (hov){ ctx.strokeStyle = DL.TOK.t1; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(hov[0], hov[1], 5, 0, 7); ctx.stroke(); }
        }
        api.loop(()=>{
          if (it>=MAX){ draw(); return false; }
          for (let q=0;q<(api.STILL?MAX:7);q++) if (it<MAX) trainStep();
          if (it%14<7 || it>=MAX) compGrid();
          draw();
          if (it>=MAX) api.table(['iteração','perda'], LOSS.filter((_,i)=>i%100===0).map(p=>[String(p[0]), api.nf(p[1],4)]));
          return it<MAX;
        });
        api.hover((x,y)=>{ if (x==null || x>mx+mapW || y<my || y>my+mapW){ hov = null; api.untip(); draw(); return; } hov = [x,y]; const vx = -R+(x-mx)/mapW*2*R, vy = R-(y-my)/mapW*2*R; const p = fwd([vx,vy]); draw(); api.tip(`<b>P(classe B) = ${api.nf(p,3)}</b><br>ponto (${api.nf(vx,2)}; ${api.nf(vy,2)})`, x, y); });
        return {stop(){ it = MAX; }};
      }},
    {name:'Derivadas das ativações', prov:'calc', note:'Derivadas que a retropropagação multiplica camada a camada. A sigmoide nunca passa de 0,25: em 10 camadas o sinal cai, no mínimo, por 0,25¹⁰ ≈ 10⁻⁶. A ReLU tem derivada 1 para z > 0, um dos motivos do sucesso das redes profundas modernas.',
      fn: api => {
        const zs = Array.from({length:161},(_,i)=>-4+i*.05), sg = u=>1/(1+Math.exp(-u));
        return DL.C.lines({xmin:-4, xmax:4, ymin:0, ymax:1.1, xl:'z', yl:'φ′(z)', xt:[-4,-2,0,2,4], yt:[0,.25,.5,.75,1], endLabels:true, xf:v=>String(v).replace('-','−'),
          series:[{name:'ReLU′', pts:zs.map(z=>[z, z>0?1:0]), col:DL.SER[2]},{name:'tanh′', pts:zs.map(z=>[z, 1-Math.tanh(z)**2]), col:DL.SER[0], ldy:6},{name:'σ′', pts:zs.map(z=>[z, sg(z)*(1-sg(z))]), col:DL.SER[1]}]})(api);
      }}
  ],
  cards:{
    oque:'Rede de camadas totalmente conectadas, cada neurônio aplicando uma ativação não linear a uma soma ponderada. Treinada por <b>retropropagação</b> (regra da cadeia) e descida do gradiente.',
    intuicao:'Cada camada dobra e estica o espaço dos dados; depois de algumas dobras, classes entrelaçadas (como as espirais ao lado) ficam separáveis por um corte simples na última camada.',
    quando:'Dados tabulares, cabeças de classificação e regressão de redes maiores, aproximação de funções e como bloco de todo modelo moderno (o “feed-forward” do Transformer é um MLP).',
    limite:'Não explora estrutura (vizinhança em imagens, ordem em sequências): o número de parâmetros explode com a entrada e a generalização sofre. Em tabulares, árvores com boosting costumam vencer.',
    custo:'Parâmetros = Σ (n<sub>l−1</sub> + 1)·n<sub>l</sub>. Passada direta e retropropagação têm o mesmo custo assintótico, O(número de pesos) por exemplo.'
  },
  refs:[
    {k:'paper', t:'Rumelhart, D. E.; Hinton, G. E.; Williams, R. J. (1986). Learning representations by back-propagating errors. Nature, 323, 533–536.', u:'https://doi.org/10.1038/323533a0'},
    {k:'paper', t:'Cybenko, G. (1989). Approximation by superpositions of a sigmoidal function. Mathematics of Control, Signals and Systems, 2(4), 303–314.', u:'https://doi.org/10.1007/BF02551274'},
    {k:'paper', t:'Hornik, K.; Stinchcombe, M.; White, H. (1989). Multilayer feedforward networks are universal approximators. Neural Networks, 2(5), 359–366.', u:'https://doi.org/10.1016/0893-6080(89)90020-8'},
    {k:'paper', t:'Glorot, X.; Bordes, A.; Bengio, Y. (2011). Deep sparse rectifier neural networks. AISTATS, PMLR 15, 315–323.', u:'https://proceedings.mlr.press/v15/glorot11a.html'},
    {k:'paper', t:'Kingma, D. P.; Ba, J. (2015). Adam: a method for stochastic optimization. ICLR. arXiv:1412.6980.', u:'https://arxiv.org/abs/1412.6980'},
    {k:'read', t:'Nielsen, M. (2015). Neural Networks and Deep Learning, cap. 2 — How the backpropagation algorithm works.', u:'http://neuralnetworksanddeeplearning.com/chap2.html'}
  ],
  books:[['goodfellow','Cap. 6 — Deep Feedforward Networks (6.5 Back-Propagation)'],['prince','Caps. 3, 4 e 7 — redes rasas, profundas e gradientes'],['bishop','Caps. 6–8 — Deep Neural Networks, Gradient Descent, Backpropagation'],['murphy1','Cap. 13 — Neural Networks for Tabular Data'],['d2l','Multilayer Perceptrons']]
});
})();
