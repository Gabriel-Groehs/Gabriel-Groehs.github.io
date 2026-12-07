/* Word2Vec — Mikolov, Chen, Corrado & Dean (2013a) e Mikolov, Sutskever, Chen, Corrado & Dean (2013b).
   Diagrama: skip-gram (one-hot → W → v_c → W′ → softmax), amostragem negativa e o CBOW em destaque. */
(function(){
const SENT = ['ontem','o','gato','dormiu','no','sofá'], CTX = [0,1,3,4];
const VOC = ['a','o','ontem','gato','dormiu','no','sofá','cão','rua','piano'];   /* vocabulário de brinquedo (V = 10) */
const PW = [.06,.14,.10,.02,.20,.16,.12,.08,.07,.05];                            /* p(w | gato) ilustrativa */
const CTXV = [2,1,4,5];                                                          /* ontem, o, dormiu, no no vocabulário */
const TGT = [['t−2','ontem'],['t−1','o'],['t+1','dormiu'],['t+2','no']];
const TY = [150,184,218,252];
const R1 = (()=>{ const r = DL.util.rng(4); return Array.from({length:10},()=>Array.from({length:5},()=>r())); })();

DL.model({
  id:'word2vec', name:'Word2Vec', full:'Skip-gram e CBOW com amostragem negativa', year:2013,
  authors:'Tomas Mikolov, Kai Chen, Greg Corrado, Jeffrey Dean (e Ilya Sutskever)', venue:'ICLR 2013 (workshop) · NeurIPS 2013',
  fam:'rnn', tipo:'rep', apps:['nlp'], parent:'mlp',
  summary:'Uma rede rasa e linear aprende um vetor por palavra prevendo as vizinhas de cada palavra num corpus enorme. Palavras usadas em contextos parecidos ganham vetores próximos, e direções do espaço passam a carregar relações como gênero ou país → capital.',
  diaTitle:'skip-gram, amostragem negativa e CBOW',
  vb:'0 0 960 480',
  legend:['box','ten','edge'],
  diagram: D => {
    const sb = D.sb;
    const onehot = D.vec({x:80,y:150,len:10,cell:12,gap:1,vals:VOC.map((_,i)=>i===3?1:0),s:1,n:1,label:'x',dims:'one-hot · V',ly:18});
    const W = D.grid({x:130,y:150,rows:10,cols:5,cell:12,gap:1,vals:(i,j)=>R1[i][j],opf:(v,i)=>i===3?.55+.4*v:.08+.22*v,s:1,n:1,label:'W (entrada)',dims:'V × d',ly:18});
    const vc = D.vec({x:236,y:164,len:5,cell:12,gap:1,vals:R1[3],opf:v=>.35+.6*v,s:1,n:1,badge:false});
    const Wp = D.grid({x:280,y:164,rows:5,cols:10,cell:12,gap:1,vals:(i,j)=>R1[(j+3)%10][i],opf:v=>.1+.5*v,s:2,n:2,label:'',badge:true});
    const sc = D.vec({x:280,y:262,len:10,dir:'h',cell:12,gap:1,vals:PW.map(p=>p/.2),opf:v=>.12+.8*v,s:2,n:2,badge:false});
    let voc = '';
    VOC.forEach((w,i)=>{ voc += D.txt(74,150+i*13+9.5,w,{c:'tm',a:'end',s:1,n:1,size:10,hot:i===3?[1]:[]}); });
    let tg = '';
    TGT.forEach(([p,w],i)=>{ tg += D.txt(684,TY[i]+17,p,{c:'tm',a:'end',s:3,n:3,size:10.5}); tg += D.tokens({x:690,y:TY[i],words:[w],w:80,h:26,s:3,n:3,hot:[3]});
      tg += D.edge([[636,262],[662,262],[662,TY[i]+13],[690,TY[i]+13]],{s:3,n:3,flow:false,r:6}); });
    const neg = [['dormiu',1,.92],['piano',0,.95],['azul',0,.88],['lei',0,.97],['três',0,.91],['rio',0,.85]];
    let ng = '';
    neg.forEach(([w,y,v],i)=>{ const cx = 200+i*88;
      ng += D.tokens({x:cx-36,y:384,words:[w],w:72,h:24,s:4,n:4,hot:[4],mask:y?[0]:[]});
      ng += D.edge([[cx,408],[cx,414]],{s:4,n:4,flow:false,noarrow:true});
      ng += D.op({x:cx,y:425,r:11,t:'σ',fs:12.5,s:4,n:4});
      ng += D.edge([[cx,446],[cx,436]],{s:4,n:4,flow:false});
      ng += `<rect class="grx" x="${cx+15}" y="420" width="${(v*34).toFixed(1)}" height="9" rx="2" fill="var(--bc)" fill-opacity=".8" ${D.dat({s:4,n:4})}/>`;
      ng += D.txt(cx+15,415,y?'σ(u·v)':'σ(−u·v)',{c:'tm',a:'start',s:4,n:4,size:9});
      ng += D.txt(cx+18+v*34,428,DL.util.nf(v,2),{c:'tm',a:'start',s:4,n:4,size:9});
    });
    return `
    <!-- janela de contexto -->
    ${D.tokens({id:'sent',x:40,y:30,words:SENT,w:70,h:26,gap:10,s:0,n:0,hot:[0],mask:[2]})}
    ${D.brace({x1:40,x2:430,y:62,label:'janela de contexto · c = 2',s:0,n:0})}
    <g ${D.dat({s:0,n:0,hot:[0]})}><rect id="w2vRing" x="37" y="27" width="76" height="32" rx="7" fill="none" stroke="var(--bc)" stroke-width="2.4"/></g>
    <text id="w2vPair" class="tmb lbl" x="530" y="48" text-anchor="start" ${D.dat({s:0,n:0},[0])} style="--bc:${D.hue(0)}">par de treino: (gato, ontem)</text>
    ${D.txt(530,66,'skip-gram: o centro prevê cada vizinha',{c:'t2',a:'start',s:0,n:0,size:11})}
    <!-- skip-gram -->
    ${D.txt(80,128,'SKIP-GRAM',{c:'tk',a:'start',s:1,n:1})}
    ${voc}${onehot}${W}
    ${D.edge([[94,195],[128,195]],{s:1,n:1,flow:false})}
    ${D.edge([[196,195],[232,195]],{s:1,n:1,label:'linha 3',lx:214,ly:188})}
    ${vc}
    ${D.txt(242,250,'v<tspan dy="3" font-size="74%">c</tspan>',{c:'tx',s:1,n:1,size:15,hot:[1]})}
    ${D.txt(242,266,'d',{c:'tm',s:1,n:1,size:10})}
    ${D.edge([[250,195],[276,195]],{s:2,n:2})}
    ${Wp}
    ${D.txt(344,156,'W′ (saída) · d × V',{c:'t1',s:2,n:2,size:12})}
    ${D.edge([[344,230],[344,258]],{s:2,n:2})}
    ${sc}
    ${D.txt(344,292,'escores u'+'<tspan dy="3" font-size="74%">w</tspan><tspan dy="-3">ᵀ v</tspan><tspan dy="3" font-size="74%">c</tspan>',{c:'tm',s:2,n:2,hot:[2]})}
    ${D.edge([[411,268],[426,268]],{s:3,n:3})}
    ${D.box({x:426,y:254,w:72,h:28,t:'softmax',fs:12.5,s:3,n:3})}
    ${D.edge([[498,268],[510,268]],{s:3,n:3,flow:false})}
    ${D.bars({x:512,y:212,w:120,h:76,vals:PW,max:.22,gap:3,s:3,n:3,cols:i=>CTXV.includes(i)?'var(--bc)':'#b9c3ce'})}
    <path id="w2vMark" d="M0 0 l-4 6 h8 z" transform="translate(${512+2*12.3+5} 294)" fill="var(--bc)" ${D.dat({s:3,n:3,hot:[3]})}/>
    ${D.txt(572,316,'p(w | gato) sobre V',{c:'tm',s:3,n:3,hot:[3]})}
    ${D.txt(730,138,'ALVOS DA JANELA',{c:'tk',s:3,n:3})}
    ${tg}
    <g ${D.dat({s:3,n:3,hot:[3]})}><rect id="w2vRing2" x="687" y="${TY[0]-3}" width="86" height="32" rx="7" fill="none" stroke="var(--bc)" stroke-width="2.4"/></g>
    <!-- CBOW -->
    ${D.plate({x:796,y:104,w:150,h:226,label:'CBOW',s:5,n:5,hot:[5]})}
    ${['ontem','o','dormiu','no'].map((w,i)=>D.tokens({x:808,y:128+i*26,words:[w],w:64,h:20,s:5,n:5,hot:[5]}) + D.edge([[872,138+i*26],[882,138+i*26],[882,181],[890,181]],{s:5,n:5,flow:false,r:4})).join('')}
    ${D.box({x:890,y:168,w:50,h:26,t:'média',fs:11.5,s:5,n:5,badge:false})}
    ${D.edge([[915,194],[915,232]],{s:5,n:5,label:'v̄',lx:925,ly:218,la:'start'})}
    ${D.box({x:850,y:232,w:90,h:26,t:'W′ · softmax',fs:11.5,s:5,n:5})}
    ${D.edge([[895,258],[895,282]],{s:5,n:5})}
    ${D.tokens({x:858,y:282,words:['gato'],w:74,h:24,s:5,n:5,hot:[5],mask:[0]})}
    ${D.txt(871,324,'contexto → centro',{c:'t2',s:5,n:5,size:10.5})}
    <!-- amostragem negativa -->
    ${D.plate({x:30,y:354,w:916,h:112,label:'AMOSTRAGEM NEGATIVA · k = 5 (SUBSTITUI A SOFTMAX)',s:4,n:4,hot:[4]})}
    ${D.vec({x:52,y:420,len:5,dir:'h',cell:12,gap:1,vals:R1[3],opf:v=>.35+.6*v,s:4,n:4,badge:false})}
    ${D.txt(84,448,'v<tspan dy="3" font-size="74%">gato</tspan>',{c:'tx',s:4,n:4,size:14})}
    ${D.edge([[118,426],[124,426],[124,446],[640,446]],{s:4,n:4,noarrow:true,flow:2,hot:[4]})}
    ${ng}
    ${D.txt(200,378,'positivo · y = 1',{c:'tmb',s:4,n:4,hot:[4],size:10.5})}
    ${D.txt(464,378,'negativos ~ U(w)^¾ / Z · y = 0',{c:'tm',s:4,n:4,size:10.5})}
    ${D.txt(722,404,'custo O(k) por par, não O(V)',{c:'tmb',a:'start',s:4,n:4,hot:[4],size:11})}
    ${D.txt(722,424,'subamostragem: descarta w',{c:'tm',a:'start',s:4,n:4,size:10.5})}
    ${D.txt(722,440,'com prob. 1 − √(t / f(w)), t ≈ 10⁻⁵',{c:'tm',a:'start',s:4,n:4,size:10.5})}
    `;
  },
  tick:(t,k,svg)=>{
    const ring = svg.querySelector('#w2vRing'), ring2 = svg.querySelector('#w2vRing2'), mk = svg.querySelector('#w2vMark');
    if (!ring) return;
    const q = Math.floor(t/1200)%4;
    if (k===0 && ring.__q!==q){ ring.__q = q; ring.setAttribute('x', 37+CTX[q]*80); const p = svg.querySelector('#w2vPair'); if (p) p.textContent = 'par de treino: (gato, '+SENT[CTX[q]]+')'; }
    if (k===3 && ring2 && ring2.__q!==q){ ring2.__q = q; ring2.setAttribute('y', TY[q]-3); if (mk){ const bw = (120-27)/10; mk.setAttribute('transform', `translate(${(512+CTXV[q]*(bw+3)+bw/2).toFixed(1)} 294)`); } }
  },
  steps:[
    {t:'Janela', d:'pares (centro, vizinha)', cap:'O word2vec aprende com texto puro, sem rótulos. Uma janela desliza sobre o corpus; a palavra do centro (“gato”) forma pares com cada vizinha até c = 2 posições de distância. No <b>skip-gram</b>, a tarefa é prever as vizinhas a partir do centro: a tarefa é só um pretexto para obrigar a rede a aprender bons vetores.',
      sym:[['w_t','palavra central'],['c','raio da janela'],['T','palavras no corpus']], ex:'\\text{gato}\\to\\text{ontem},\\ \\text{o},\\ \\text{dormiu},\\ \\text{no}'},
    {t:'Consulta', d:'$v_c=W^{\\top}x_c$', cap:'A palavra entra como vetor one-hot de tamanho V (o vocabulário). Multiplicar o one-hot pela matriz W (V × d) apenas <b>seleciona uma linha</b>: o embedding v<sub>c</sub>, com d dimensões (300 nos vetores públicos do Google News). Não há ativação: a camada oculta é linear.',
      sym:[['V','tamanho do vocabulário'],['d','dimensão do embedding'],['W\\in\\mathbb{R}^{V\\times d}','vetores de entrada']], ex:'x=(0,0,0,1,0,\\dots,0)\\;\\Rightarrow\\;v_c=W[3,:]'},
    {t:'Escores', d:'$u_w^{\\top}v_c$', cap:'Cada palavra tem também um <b>vetor de saída</b> u<sub>w</sub> (as colunas de W′, d × V). O escore de cada palavra do vocabulário é o produto escalar u<sub>w</sub>ᵀ v<sub>c</sub>: vetores que apontam na mesma direção ganham escore alto. No artigo, u<sub>w</sub> é escrito v′<sub>w</sub>.',
      sym:[['W\'\\in\\mathbb{R}^{d\\times V}','vetores de saída'],['u_w^{\\top}v_c','similaridade (produto escalar)']]},
    {t:'Softmax', d:'$p(o\\mid c)$', cap:'A softmax transforma os escores em probabilidades sobre o vocabulário inteiro e o treino maximiza o log da probabilidade das vizinhas reais (barras coloridas; as quatro posições usam a mesma distribuição). O gargalo é o denominador: soma V termos, milhões num corpus real, para cada par.',
      sym:[['p(o\\mid c)','prob. de o ser vizinha de c'],['O(V)','custo do denominador']], ex:'-\\log p(\\text{dormiu}\\mid\\text{gato})=-\\log0{,}20\\approx1{,}61'},
    {t:'Amostragem negativa', d:'$k$ ruídos e $\\sigma$', cap:'Mikolov et al. (2013b) trocam a softmax por uma tarefa binária: distinguir o par verdadeiro (gato, dormiu) de k pares falsos com palavras sorteadas de U(w)<sup>3/4</sup>/Z, o unigrama achatado. Cada passo atualiza só k + 1 vetores de saída. Valores de k entre 5 e 20 servem para corpora pequenos; 2 a 5 bastam nos grandes. Palavras muito frequentes ainda são <b>subamostradas</b>.',
      sym:[['\\sigma(u)=\\tfrac{1}{1+e^{-u}}','sigmoide'],['k','negativos por par'],['P_n(w)\\propto U(w)^{3/4}','ruído']], ex:'\\log\\sigma(2{,}4)+5\\log\\sigma(2{,}1)\\approx-0{,}66', ms:6000},
    {t:'CBOW e geometria', d:'contexto $\\to$ centro', cap:'O <b>CBOW</b> (continuous bag-of-words) inverte a tarefa: a média dos vetores das vizinhas prevê a palavra do centro. É mais rápido; o skip-gram costuma ir melhor nas relações semânticas (Tabela 3 ao lado). Depois do treino, W é o produto: um espaço em que direções carregam significado, como rei − homem + mulher ≈ rainha.',
      sym:[['\\bar v','média dos vetores do contexto'],['\\cos(a,b)','similaridade entre palavras']], ms:5200}
  ],
  fm:[
    {n:0, tex:'\\frac{1}{T}\\sum_{t=1}^{T}\\;\\sum_{-c\\le j\\le c,\\;j\\ne0}\\log p(w_{t+j}\\mid w_t)', lbl:'objetivo do skip-gram (janela c = 2)', hot:[0,3]},
    {n:1, tex:'v_c=W^{\\top}x_c=W[c,:]', lbl:'one-hot × W = consultar uma linha da tabela'},
    {n:2, tex:'s_w=u_w^{\\top}v_c,\\qquad u_w=W\'[:,w]', lbl:'escore de cada palavra do vocabulário'},
    {n:3, tex:'p(o\\mid c)=\\frac{\\exp(u_o^{\\top}v_c)}{\\sum_{w=1}^{V}\\exp(u_w^{\\top}v_c)}', lbl:'softmax completa: custo O(V) por par'},
    {n:4, tex:'\\log\\sigma(u_o^{\\top}v_c)+\\sum_{k=1}^{K}\\mathbb{E}_{w_k\\sim P_n}\\!\\big[\\log\\sigma(-u_{w_k}^{\\top}v_c)\\big]', lbl:'amostragem negativa: substitui log p(o | c)'},
    {n:4, tex:'P_n(w)=\\frac{U(w)^{3/4}}{Z},\\qquad P_{\\text{desc}}(w)=1-\\sqrt{t/f(w)}', lbl:'ruído achatado e subamostragem das palavras frequentes (t ≈ 10⁻⁵)'},
    {n:5, tex:'\\bar v=\\frac{1}{2c}\\sum_{0<|j|\\le c}v_{w_{t+j}},\\quad p(w_t\\mid\\cdot)=\\operatorname{softmax}(W\'^{\\top}\\bar v)', lbl:'CBOW: a média do contexto prevê o centro'}
  ],
  charts:[
    {name:'rei − homem + mulher', prov:'sim', note:'<b>Ilustração</b> num plano 2D (vetores reais têm centenas de dimensões): pares masculino → feminino compartilham quase o mesmo deslocamento. Somar a rei o vetor mulher − homem cai perto de rainha, a palavra mais próxima do ponto obtido, excluídas as três da consulta. É assim que Mikolov et al. avaliam analogias, com a distância cosseno no espaço completo.',
      fn: api => {
        const {ctx, W, H} = api;
        const P = {homem:[-2.2,-1.0], mulher:[-2.0,.75], rei:[1.25,-.95], rainha:[1.5,.85], tio:[-.55,-1.55], tia:[-.35,.2], 'príncipe':[2.45,-1.45], princesa:[2.7,.35], casa:[.2,1.75], carro:[-1.2,1.6]};
        const pairs = [['homem','mulher'],['tio','tia'],['rei','rainha'],['príncipe','princesa']];
        const names = Object.keys(P);
        const F = api.frame({l:14, r:14, t:14, b:14, xmin:-3, xmax:3.3, ymin:-2.1, ymax:2.2, xticks:false, yticks:false, grid:false});
        const d = [P.mulher[0]-P.homem[0], P.mulher[1]-P.homem[1]], X = [P.rei[0]+d[0], P.rei[1]+d[1]];
        const near = names.filter(n=>!['rei','homem','mulher'].includes(n)).map(n=>[n, Math.hypot(P[n][0]-X[0], P[n][1]-X[1])]).sort((a,b)=>a[1]-b[1]);
        api.legend([{name:'palavras (projeção ilustrativa)', col:DL.SER[0], type:'dt'},{name:'mulher − homem', col:DL.SER[1], type:'ln'},{name:'rei + (mulher − homem)', col:DL.SER[4], type:'ln'}]);
        api.table(['palavra','x','y','distância a x*'], names.map(n=>[n, api.nf(P[n][0],2), api.nf(P[n][1],2), ['rei','homem','mulher'].includes(n)?'(consulta)':api.nf(Math.hypot(P[n][0]-X[0],P[n][1]-X[1]),2)]));
        const arrow = (a, b, col, w, p, dash)=>{ const x1 = F.X(a[0]), y1 = F.Y(a[1]), x2 = F.X(a[0]+(b[0]-a[0])*p), y2 = F.Y(a[1]+(b[1]-a[1])*p);
          ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = w; if (dash) ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke(); ctx.setLineDash([]);
          if (p>.15){ const an = Math.atan2(y2-y1, x2-x1); ctx.beginPath(); ctx.moveTo(x2,y2); ctx.lineTo(x2-9*Math.cos(an-.4), y2-9*Math.sin(an-.4)); ctx.lineTo(x2-9*Math.cos(an+.4), y2-9*Math.sin(an+.4)); ctx.closePath(); ctx.fill(); } ctx.restore(); };
        const t0 = api.now(); let hov = null;
        function draw(){
          const T = ((api.now()-t0)/1000) % 9.5, e = api.ease;
          api.clear(); ctx.fillStyle = '#f7f9fb'; ctx.fillRect(F.x0, F.y0, F.x1-F.x0, F.y1-F.y0);
          pairs.forEach(([a,b],i)=>{ if (i===0) return; arrow(P[a], P[b], '#aab6c3', 1.4, e((T-1.6-i*.15)/.8), [4,3]); });
          arrow(P.homem, P.mulher, DL.SER[1], 2.4, e((T-1)/.8));
          if (T>2.4){ arrow(P.rei, X, DL.SER[4], 2.4, e((T-2.4)/1)); }
          names.forEach((n,i)=>{ const p = e((T-i*.06)/.5); if (p<=0) return; const x = F.X(P[n][0]), y = F.Y(P[n][1]);
            ctx.globalAlpha = p; api.dot(x, y, n==='rainha'&&T>4.2?5.5:4, ['casa','carro'].includes(n)?'#9aa7b5':DL.SER[0]); ctx.globalAlpha = 1;
            api.text(n, x+7, y-6, {size:11, col:hov===n?DL.TOK.t1:DL.TOK.t2, weight:(n==='rainha'&&T>4.2)||hov===n?700:600}); });
          if (T>3.4){ const x = F.X(X[0]), y = F.Y(X[1]), p = e((T-3.4)/.7);
            ctx.save(); ctx.strokeStyle = DL.SER[4]; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x-5,y-5); ctx.lineTo(x+5,y+5); ctx.moveTo(x+5,y-5); ctx.lineTo(x-5,y+5); ctx.stroke();
            const rr = (F.X(near[0][1])-F.X(0))*p; ctx.setLineDash([3,3]); ctx.globalAlpha = .7; ctx.beginPath(); ctx.arc(x, y, Math.max(1,rr), 0, 7); ctx.stroke(); ctx.restore();
            api.text('x*', x-8, y+15, {size:11, col:DL.TOK.t1, weight:700, align:'right'}); }
          if (T>4.3){ const bx = F.x0+8, by = F.y1-52; ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fillRect(bx, by+24, 196, 22); ctx.strokeStyle = DL.TOK.axis; ctx.strokeRect(bx+.5, by+24.5, 195, 21);
            api.text('mais próxima de x*: '+near[0][0]+' · '+api.nf(near[0][1],2), bx+8, by+39, {size:10.5, col:DL.TOK.t1, weight:700}); }
          return true;
        }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null){ hov = null; api.untip(); return; } let b = null, bd = 196; names.forEach(n=>{ const dd = (F.X(P[n][0])-x)**2+(F.Y(P[n][1])-y)**2; if (dd<bd){ bd = dd; b = n; } }); hov = b;
          if (b) api.tip(`<b>${DL.esc(b)}</b><br>(${api.nf(P[b][0],2)}; ${api.nf(P[b][1],2)})`, x, y); else api.untip(); });
        return {};
      }},
    {name:'País → capital', prov:'sim', note:'<b>Ilustração</b> inspirada na Fig. 2 de Mikolov et al. (2013b), uma projeção PCA em 2D dos vetores skip-gram de 1000 dimensões de países e capitais (mesmos 11 pares). O modelo nunca recebeu a relação “capital de”, mas os deslocamentos país → capital saem quase paralelos. Posições desenhadas à mão, não as do artigo.',
      fn: api => {
        const {ctx} = api;
        const PR = [['China','Pequim'],['Japão','Tóquio'],['França','Paris'],['Rússia','Moscou'],['Alemanha','Berlim'],['Itália','Roma'],['Espanha','Madri'],['Grécia','Atenas'],['Turquia','Ancara'],['Polônia','Varsóvia'],['Portugal','Lisboa']];
        const JX = [.10,-.06,.14,-.12,.04,-.15,.09,-.04,.13,-.09,.02], DX = [.06,-.08,.02,.10,-.04,.07,-.10,.03,-.06,.09,-.02], DY = [.03,-.04,.05,-.02,.04,-.05,.02,.05,-.03,.04,-.04];
        const pts = PR.map((p,i)=>{ const y = 1.75-i*.36, x = -1.55+JX[i]; return [[x,y],[x+2.3+DX[i], y-.1+DY[i]]]; });
        const F = api.frame({l:14, r:14, t:14, b:14, xmin:-2.6, xmax:1.9, ymin:-2.1, ymax:2.05, xticks:false, yticks:false, grid:false});
        api.legend([{name:'país', col:DL.SER[0], type:'dt'},{name:'capital', col:DL.SER[1], type:'dt'},{name:'deslocamento país → capital', col:'#8a96a3', type:'ln'}]);
        api.table(['país','capital','Δx','Δy'], PR.map((p,i)=>[p[0], p[1], api.nf(pts[i][1][0]-pts[i][0][0],2), api.nf(pts[i][1][1]-pts[i][0][1],2)]));
        const t0 = api.now(); let hov = -1;
        function draw(){
          const T = (api.now()-t0)/1000, e = api.ease;
          api.clear(); ctx.fillStyle = '#f7f9fb'; ctx.fillRect(F.x0, F.y0, F.x1-F.x0, F.y1-F.y0);
          pts.forEach(([a,b],i)=>{
            const p = e((T-.4-i*.12)/.6), x1 = F.X(a[0]), y1 = F.Y(a[1]), x2 = F.X(a[0]+(b[0]-a[0])*p), y2 = F.Y(a[1]+(b[1]-a[1])*p);
            ctx.save(); ctx.strokeStyle = hov===i ? DL.TOK.t1 : '#8a96a3'; ctx.lineWidth = hov===i?2:1.4; ctx.setLineDash([4,3]); ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke(); ctx.restore();
            api.dot(x1, y1, 3.6, DL.SER[0]); api.text(PR[i][0], x1-7, y1+4, {size:10.5, col:hov===i?DL.TOK.t1:DL.TOK.t2, weight:hov===i?700:600, align:'right'});
            if (p>.95){ api.dot(F.X(b[0]), F.Y(b[1]), 3.6, DL.SER[1]); api.text(PR[i][1], F.X(b[0])+7, F.Y(b[1])+4, {size:10.5, col:hov===i?DL.TOK.t1:DL.TOK.t2, weight:hov===i?700:600}); }
          });
          return T < 2.4;
        }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null){ hov = -1; draw(); api.untip(); return; } let b = -1, bd = 1e9; pts.forEach(([a,c],i)=>{ [a,c].forEach(q=>{ const dd = (F.X(q[0])-x)**2+(F.Y(q[1])-y)**2; if (dd<bd){ bd = dd; b = i; } }); });
          hov = bd<400 ? b : -1; draw(); if (hov>=0) api.tip(`<b>${DL.esc(PR[hov][0])} → ${DL.esc(PR[hov][1])}</b><br>Δ = (${api.nf(pts[hov][1][0]-pts[hov][0][0],2)}; ${api.nf(pts[hov][1][1]-pts[hov][0][1],2)})`, x, y); else api.untip(); });
        return {};
      }},
    {name:'Arquiteturas (Tab. 3)', prov:'paper', note:'Acerto nas analogias do conjunto Semantic-Syntactic Word Relationship (8869 questões semânticas e 10 675 sintáticas), Tabela 3 de Mikolov et al. (2013a): todos os modelos treinados nos mesmos dados (corpora LDC, 320 milhões de palavras) com vetores de 640 dimensões. O CBOW vence nas relações sintáticas; o skip-gram mais que dobra o acerto semântico.',
      fn: api => DL.C.bars({cats:['RNNLM','NNLM','CBOW','Skip-gram'], series:[{name:'semântica', vals:[9,23,24,55]},{name:'sintática', vals:[36,53,64,59]}],
        unit:'%', dec:0, min:0, max:70, hl:[2,3], labelAll:true, xl:'acerto nas analogias (%)', catHead:'Arquitetura'})(api)}
  ],
  cards:{
    oque:'Família de modelos rasos e lineares (skip-gram e CBOW) que aprende um <b>vetor denso por palavra</b> a partir da coocorrência em janelas de texto, com truques de eficiência (amostragem negativa, subamostragem) que permitem treinar em bilhões de palavras.',
    intuicao:'“Diga-me com quem andas”: palavras que aparecem cercadas das mesmas vizinhas acabam com vetores parecidos. Como a tarefa obriga o vetor a resumir o uso da palavra, regularidades da língua viram direções no espaço.',
    quando:'Representação de palavras para busca, recomendação, classificação de texto com poucos dados, análise exploratória de corpora e como inicialização de modelos; a mesma ideia virou item2vec, node2vec e embeddings de produtos.',
    limite:'Um único vetor por palavra, independente do contexto (“banco” do rio = “banco” financeiro); não trata palavras fora do vocabulário; herda vieses do corpus. Embeddings contextuais (ELMo, BERT) resolvem a polissemia.',
    custo:'Parâmetros: 2·V·d (W e W′); com V = 1 milhão e d = 300, são 600 milhões de números. Amostragem negativa: O(k·d) por par, linear no corpus; treinável em CPU.'
  },
  refs:[
    {k:'paper', t:'Mikolov, T.; Chen, K.; Corrado, G.; Dean, J. (2013). Efficient estimation of word representations in vector space. ICLR Workshop. arXiv:1301.3781.', u:'https://arxiv.org/abs/1301.3781'},
    {k:'paper', t:'Mikolov, T.; Sutskever, I.; Chen, K.; Corrado, G.; Dean, J. (2013). Distributed representations of words and phrases and their compositionality. NeurIPS 26, 3111–3119. arXiv:1310.4546.', u:'https://arxiv.org/abs/1310.4546'},
    {k:'paper', t:'Pennington, J.; Socher, R.; Manning, C. D. (2014). GloVe: global vectors for word representation. EMNLP, 1532–1543.', u:'https://doi.org/10.3115/v1/D14-1162'},
    {k:'read', t:'Alammar, J. (2019). The Illustrated Word2vec.', u:'https://jalammar.github.io/illustrated-word2vec/'},
    {k:'soft', t:'word2vec — código original em C (Google Code Archive).', u:'https://code.google.com/archive/p/word2vec/'}
  ],
  books:[['goodfellow','Cap. 12 — 12.4 Natural Language Processing (embeddings)'],['d2l','Natural Language Processing: Pretraining — word2vec e amostragem negativa'],['alammar','Cap. 2 — Tokens and Embeddings'],['geron','Cap. 16 — Natural Language Processing with RNNs and Attention'],['chollet','Cap. 11 — Deep learning for text'],['tunstall','Embeddings e tokenização']]
});
})();
