/* DQN — Mnih et al. (2013, arXiv) e (2015, Nature 518). Gráficos: Q-learning tabular ao vivo, Fig. 3 e Extended Data Table 3 do artigo da Nature. */
(function(){
const QV = [1.2, 1.6, 2.7, 0.9], QA = ['parado','disparar','direita','esquerda'];
const RP = [ // memória de replay ilustrativa: (s, a, r, s′)
  ['918','→','0','919'], ['1204','←','+1','1205'], ['37','●','0','38'], ['2210','→','−1','2211'],
  ['655','←','0','656'], ['1777','●','+1','1778'], ['3020','→','0','3021']];
/* Fig. 3 (Nature 2015): desempenho normalizado, 100·(DQN − aleatório)/(humano − aleatório), 49 jogos */
const FIG3 = [['Video Pinball',2539],['Boxing',1707],['Breakout',1327],['Star Gunner',598],['Robotank',508],['Atlantis',449],['Crazy Climber',419],['Gopher',400],['Demon Attack',294],['Name This Game',278],['Krull',277],['Assault',246],['Road Runner',232],['Kangaroo',224],['James Bond',145],['Tennis',143],['Pong',132],['Space Invaders',121],['Beam Rider',119],['Tutankham',112],['Kung-Fu Master',102],['Freeway',102],['Time Pilot',100],['Enduro',97],['Fishing Derby',93],['Up and Down',92],['Ice Hockey',79],['Q*bert',78],['H.E.R.O.',76],['Asterix',69],['Battle Zone',67],['Wizard of Wor',67],['Chopper Command',64],['Centipede',62],['Bank Heist',57],['River Raid',57],['Zaxxon',54],['Amidar',43],['Alien',42],['Venture',32],['Seaquest',25],['Double Dunk',17],['Bowling',14],['Ms. Pac-Man',13],['Asteroids',7],['Frostbite',6],['Gravitar',5],['Private Eye',2],["Montezuma's Revenge",0]];
const PICK = ['Video Pinball','Boxing','Breakout','Star Gunner','Crazy Climber','Pong','Space Invaders','Enduro','Q*bert','Seaquest','Ms. Pac-Man','Frostbite','Private Eye',"Montezuma's Revenge"];
const tri = u => 1-Math.abs(2*(u-Math.floor(u))-1);

DL.model({
  id:'dqn', name:'DQN', full:'Deep Q-Network', year:2013,
  authors:'Volodymyr Mnih, Koray Kavukcuoglu, David Silver et al. (DeepMind)', venue:'NIPS Deep Learning Workshop 2013 · Nature 518 (2015)',
  fam:'rl', tipo:'rl', apps:['ctrl'], parent:'alexnet',
  summary:'Uma rede convolucional aprende, só a partir dos pixels e do placar, a função de valor Q(s, a) de cada ação. Memória de replay e rede-alvo congelada estabilizam o Q-learning com aproximação não linear: o mesmo agente, com os mesmos hiperparâmetros, joga 49 jogos de Atari.',
  diaTitle:'rede Q convolucional, laço agente–ambiente, replay e rede-alvo',
  vb:'0 0 960 510',
  legend:['box','op','ten','edge','grad'],
  diagram: D => {
    const sb = D.sb;
    /* quadro de Breakout dentro da pilha de 4 quadros (frente em x 73..145, y 83..155) */
    let art = '';
    for (let r=0;r<3;r++) for (let c=0;c<6;c++) art += `<rect x="${76.5+c*11.3}" y="${88+r*5.2}" width="10.3" height="4" rx=".8" fill="var(--bc)" fill-opacity="${[.95,.65,.38][r]}"/>`;
    art += `<rect id="dqPad" x="100" y="148" width="18" height="3.2" rx="1.2" fill="#2a3644"/><circle id="dqBall" cx="112" cy="126" r="2.4" fill="#2a3644"/>`;
    const qo = [87,111,135,159];
    let qbars = D.box({x:560,y:qo[2]-14,w:132,h:27,t:'',c:'ghost',s:3,n:3,badge:false,rx:6});
    QV.forEach((v,i)=>{
      const w = v/3*64;
      qbars += `<rect class="grx" x="582" y="${qo[i]-1}" width="${w.toFixed(1)}" height="7" rx="2" fill="var(--bc)" fill-opacity="${i===2?.95:.6}" ${D.dat({s:2,n:2,hot:i===2?[2,3]:[2]})}/>`;
      qbars += D.txt(582, qo[i]-5, QA[i], {c:'tm', a:'start', s:2, n:2, size:10});
      qbars += D.txt(586+w, qo[i]+6, String(v).replace('.',','), {c:'tmb', a:'start', s:2, n:2, size:10.5, hot:i===2?[3]:[]});
    });
    let rows = `${D.txt(83,333,'s',{c:'tk',s:4,n:4})}${D.txt(146,333,'a',{c:'tk',s:4,n:4})}${D.txt(196,333,'r',{c:'tk',s:4,n:4})}${D.txt(259,333,'s′',{c:'tk',s:4,n:4})}`;
    RP.forEach((q,i)=>{
      const y = 342+i*20, cols = [[48,70],[124,44],[174,44],[224,70]];
      rows += `<g class="bx" id="rpRow${i}" ${D.dat({s:4,n:4,hot:[],style:`transition-delay:${i*60}ms`})}>`
        + cols.map(([x,w])=>`<rect x="${x}" y="${y}" width="${w}" height="16" rx="3"/>`).join('')
        + `<text class="tm" x="83" y="${y+12}" text-anchor="middle" style="font-size:10.5px">${sb('s',q[0])}</text>`
        + `<text class="tm" x="146" y="${y+12}" text-anchor="middle" style="font-size:10.5px">${q[1]}</text>`
        + `<text class="tm" x="196" y="${y+12}" text-anchor="middle" style="font-size:10.5px">${q[2]}</text>`
        + `<text class="tm" x="259" y="${y+12}" text-anchor="middle" style="font-size:10.5px">${sb('s',q[3])}</text></g>`;
    });
    return `
    ${D.plate({x:28,y:34,w:672,h:204,label:'REDE Q ONLINE · θ',s:0,n:2,hot:[1,2]})}
    ${D.maps({x:52,y:66,w:72,h:72,k:4,off:7,s:0,n:0,label:'estado s',dims:'84×84×4 · 4 quadros',id:'dqFrames',inner:art})}
    ${D.scan({x0:73,y0:83,dx:9,dy:9,nx:7,ny:7,w:16,h:16,s:1,n:1,ms:260})}
    ${D.edge([[150,123],[190,123]],{s:1,n:1})}
    ${D.tensor({x:196,y:92,w:14,h:62,d:40,s:1,n:1,slices:4,label:'conv 8×8 /4',dims:'20×20×32',ly:22})}
    ${D.edge([[256,123],[296,123]],{s:1,n:1,badge:false})}
    ${D.tensor({x:300,y:104,w:22,h:38,d:26,s:1,n:1,slices:4,label:'conv 4×4 /2',dims:'9×9×64',ly:34,badge:false})}
    ${D.edge([[352,123],[390,123]],{s:1,n:1})}
    ${D.tensor({x:394,y:108,w:22,h:30,d:20,s:1,n:1,slices:4,label:'conv 3×3 /1',dims:'7×7×64',ly:38,badge:false})}
    ${D.edge([[440,123],[482,123]],{s:2,n:2,label:'achatar',lx:461,ly:116})}
    ${D.layer({id:'fc',x:496,y:123,count:7,gap:13,r:5.5,dots:true,s:2,n:2,label:'FC 512',sub:'ReLU',ly:14})}
    ${D.layer({id:'qo',x:546,y:123,count:4,gap:24,r:7.5,s:2,n:2,badge:false})}
    ${D.dense('fc','qo',{s:2,n:2})}
    ${qbars}
    ${D.txt(624,64,'Q(s, a) · um valor por ação',{c:'t2',s:2,n:2,hot:[2],size:11})}
    <!-- agir -->
    ${D.edge([[692,135],[714,135],[714,90],[735,90]],{s:3,n:3})}
    ${D.box({x:735,y:64,w:196,h:52,t:'ε-guloso',sub:'argmax (1 − ε) · aleatória (ε)',s:3,n:3})}
    ${D.edge([[833,116],[833,166]],{s:3,n:3,label:'ação a',lx:842,ly:145,la:'start'})}
    ${D.box({x:735,y:166,w:196,h:52,t:'Ambiente · Atari 2600',sub:'executa a; devolve r e x′',s:3,n:3,badge:false})}
    ${D.edge([[760,218],[760,256],[16,256],[16,102],[50,102]],{s:3,n:3,flow:2,label:'quadro seguinte x′ e recompensa r ∈ {−1, 0, +1}',lx:388,ly:250})}
    <!-- replay -->
    ${D.edge([[905,218],[905,281],[290,281],[290,306]],{s:4,n:4,flow:2,label:'guarda a transição (s, a, r, s′)',lx:775,ly:275})}
    ${D.plate({x:28,y:306,w:300,h:192,label:'MEMÓRIA DE REPLAY D',s:4,n:4,hot:[4]})}
    ${D.txt(171,493,'as 10⁶ transições mais recentes · sorteio uniforme',{c:'t2',s:4,n:4,hot:[4],size:10.5})}
    ${rows}
    ${D.edge([[328,397],[356,397]],{s:4,n:4})}
    ${D.box({x:356,y:372,w:104,h:50,t:'minilote',sub:'32 transições',s:4,n:4,badge:false})}
    <!-- alvo -->
    ${D.edge([[565,238],[565,312]],{s:5,n:5,dash:true,label:'θ⁻ ← θ a cada C = 10 000',lx:572,ly:300,la:'start'})}
    ${D.edge([[460,384],[474,384],[474,336],[490,336]],{s:5,n:5,label:'s′',lx:468,ly:362,la:'end'})}
    ${D.box({x:490,y:312,w:150,h:48,t:'Q(s′, ·; θ⁻)',sub:'rede-alvo congelada',c:'dark',m:true,fs:17,s:5,n:5})}
    ${D.edge([[640,336],[657,336]],{s:5,n:5})}
    ${D.op({x:672,y:336,r:15,t:'max',fs:10.5,s:5,n:5})}
    ${D.edge([[687,336],[727,336]],{s:5,n:5,label:'γ ·',lx:707,ly:329})}
    ${D.op({x:740,y:336,r:13,t:'+',s:5,n:5})}
    ${D.edge([[460,404],[740,404],[740,349]],{s:5,n:5,label:'r',lx:600,ly:398})}
    ${D.edge([[753,336],[782,336]],{s:5,n:5})}
    ${D.box({x:782,y:314,w:148,h:44,t:'y',sub:'alvo de Bellman',m:true,s:5,n:5,badge:false})}
    <!-- perda e atualização -->
    ${D.edge([[408,422],[408,453],[490,453]],{s:6,n:6,label:'s, a',lx:449,ly:447})}
    ${D.box({x:490,y:430,w:150,h:46,t:'Q(s, a; θ)',sub:'rede online',m:true,fs:17,s:6,n:6})}
    ${D.edge([[640,453],[762,453]],{s:6,n:6})}
    ${D.edge([[856,358],[856,426]],{s:6,n:6})}
    ${D.box({x:762,y:426,w:168,h:54,t:'(y − Q)²',sub:'perda L(θ) · RMSProp',m:true,s:6,n:6,badge:false})}
    ${D.edge([[930,453],[948,453],[948,150],[704,150]],{s:6,n:6,grad:true,flow:3,label:'∇θ L',lx:943,ly:300,la:'end'})}
    `;
  },
  tick:(t,k,svg)=>{
    if (k<=1 || k===3){
      const b = svg.querySelector('#dqBall'), p = svg.querySelector('#dqPad'); if (!b) return;
      const bx = 76+tri(t/2300)*64, by = 108+tri(t/1500)*38;
      b.setAttribute('cx', bx.toFixed(1)); b.setAttribute('cy', by.toFixed(1));
      p.setAttribute('x', Math.max(74, Math.min(126, bx-9)).toFixed(1));
    }
    if (k===4){
      const ph = Math.floor(t/750);
      if (svg.__rp !== ph){ svg.__rp = ph; const r = DL.util.rng(ph*7+3), pick = new Set(); while (pick.size<3) pick.add(Math.floor(r()*RP.length));
        RP.forEach((_,i)=>{ const g = svg.querySelector('#rpRow'+i); if (g) g.classList.toggle('hot', pick.has(i)); }); }
    } else if (svg.__rp != null){ svg.__rp = null; }
  },
  steps:[
    {t:'Estado', d:'$s=\\phi(x_{t-3},\\dots,x_t)$', cap:'O agente vê apenas pixels e o placar. Cada quadro do Atari (210×160, colorido) vira tons de cinza em 84×84, e os <b>4 quadros mais recentes</b> são empilhados para que a rede perceba movimento (direção e velocidade da bola). A ação escolhida se repete por 4 quadros (<i>frame skip</i>).',
      sym:[['x_t','quadro bruto do jogo'],['\\phi','cinza, 84×84, pilha de 4'],['s\\in\\mathbb{R}^{84\\times84\\times4}','entrada da rede']]},
    {t:'Convoluções', d:'3 camadas conv + ReLU', cap:'Três camadas convolucionais extraem as características visuais: 32 filtros 8×8 com passo (<i>stride</i>) 4, 64 filtros 4×4 com passo 2 e 64 filtros 3×3 com passo 1, todas com ReLU. A janela que desliza no quadro é um filtro da primeira camada. Nada é desenhado à mão: a mesma arquitetura serve para os 49 jogos.',
      sym:[['\\ast','convolução'],['\\text{stride}','passo da janela']], ex:'\\big\\lfloor\\tfrac{84-8}{4}\\big\\rfloor+1=20\\;\\Rightarrow\\;20\\times20\\times32'},
    {t:'Valores Q', d:'$Q(s,\\cdot\\,;\\theta)$', cap:'Uma camada densa de 512 unidades e uma saída linear com <b>um neurônio por ação</b> (de 4 a 18, conforme o jogo). Uma única passada devolve Q(s, a) para todas as ações: o retorno descontado esperado ao executar a e, depois, seguir jogando bem.',
      sym:[['Q(s,a)','valor da ação a no estado s'],['\\theta','pesos da rede online']], ex:'Q(s,\\cdot)=(1{,}2;\\,1{,}6;\\,2{,}7;\\,0{,}9)\\Rightarrow a^{*}=\\text{direita}'},
    {t:'Agir', d:'$\\varepsilon$-guloso', cap:'Com probabilidade 1 − ε o agente executa a ação de maior Q; com probabilidade ε, uma ação aleatória (exploração, <i>exploration</i>). ε cai linearmente de 1 para 0,1 no primeiro milhão de quadros. O ambiente devolve a recompensa, cortada em −1, 0 ou +1, e o próximo quadro: o laço agente–ambiente se fecha.',
      sym:[['\\varepsilon','taxa de exploração'],['r_t\\in\\{-1,0,1\\}','recompensa cortada']], ex:'\\varepsilon=0{,}1:\\;P(\\text{direita})=0{,}9+0{,}1\\cdot\\tfrac14=0{,}925'},
    {t:'Replay', d:'memória $\\mathcal{D}$', cap:'Cada transição (s, a, r, s′) entra na <b>memória de replay</b> (<i>experience replay</i>, Lin, 1992), que guarda o último milhão. O treino usa minilotes de 32 transições sorteadas uniformemente: isso quebra a correlação entre passos consecutivos e reaproveita cada experiência em muitas atualizações.',
      sym:[['\\mathcal{D}','memória de replay (10⁶)'],['U(\\mathcal{D})','sorteio uniforme']]},
    {t:'Alvo', d:'$y=r+\\gamma\\max_{a\'}Q(s\',a\';\\theta^-)$', cap:'O alvo de Bellman usa uma <b>rede-alvo</b> θ⁻: cópia congelada da rede online, renovada só a cada C = 10 000 atualizações. Sem ela, o alvo se moveria junto com a própria estimativa e o treino oscilaria ou divergiria. Em estados terminais, y = r.',
      sym:[['\\gamma=0{,}99','fator de desconto'],['\\theta^-','pesos da rede-alvo'],['C','período de cópia']], ex:'y=1+0{,}99\\times2{,}4\\approx3{,}38'},
    {t:'Perda e atualização', d:'$\\big(y-Q(s,a;\\theta)\\big)^2$', cap:'A perda é o quadrado do erro de diferença temporal (<i>TD error</i>) entre o alvo y e a estimativa Q(s, a; θ). O gradiente atualiza só θ, com RMSProp (taxa 0,00025), e o erro é cortado em [−1, 1]: na prática, perda de Huber. Em 50 milhões de quadros (cerca de 38 dias de jogo) o agente alcança nível humano em boa parte dos jogos.',
      sym:[['\\delta=y-Q(s,a;\\theta)','erro TD'],['\\nabla_{\\theta}L','gradiente só na rede online']], ex:'L=(3{,}38-2{,}70)^2\\approx0{,}46', ms:5200}
  ],
  fm:[
    {n:0, tex:'s_t=\\phi(x_{t-3},\\dots,x_t)\\in\\mathbb{R}^{84\\times84\\times4}', lbl:'pré-processamento e pilha de quadros'},
    {n:1, tex:'h_l=\\operatorname{ReLU}\\big(W_l\\ast h_{l-1}+b_l\\big),\\quad l=1,2,3', lbl:'convoluções 8×8/4, 4×4/2, 3×3/1'},
    {n:2, tex:'Q(s,\\cdot\\,;\\theta)=W_5\\operatorname{ReLU}\\big(W_4\\operatorname{vec}(h_3)\\big)\\in\\mathbb{R}^{|\\mathcal{A}|}', lbl:'uma saída por ação, numa única passada'},
    {n:3, tex:'a_t=\\begin{cases}\\arg\\max_a Q(s_t,a;\\theta) & \\text{prob. }1-\\varepsilon\\\\ \\text{ação aleatória} & \\text{prob. }\\varepsilon\\end{cases}', lbl:'política ε-gulosa'},
    {n:4, tex:'(s_t,a_t,r_t,s_{t+1})\\to\\mathcal{D},\\qquad (s,a,r,s\')\\sim U(\\mathcal{D})', lbl:'experiência guardada e sorteada em minilotes'},
    {n:5, tex:'y=r+\\gamma\\max_{a\'}Q(s\',a\';\\theta^{-})', lbl:'alvo de Bellman com a rede-alvo', hot:[5,6]},
    {n:6, tex:'L(\\theta)=\\mathbb{E}_{(s,a,r,s\')\\sim U(\\mathcal{D})}\\Big[\\big(y-Q(s,a;\\theta)\\big)^2\\Big]', lbl:'erro quadrático de diferença temporal'},
    {n:5, tex:'\\theta\\leftarrow\\theta-\\eta\\,\\nabla_\\theta L,\\qquad \\theta^{-}\\leftarrow\\theta\\;\\text{ a cada }C\\text{ passos}', lbl:'RMSProp na rede online; cópia periódica para a rede-alvo', hot:[5,6]}
  ],
  charts:[
    {name:'Q-learning ao vivo', prov:'calc', note:'Q-learning tabular (Watkins, 1989) roda agora num labirinto 5×7: cada passo custa −0,01, a saída vale +1 e o buraco −1 (γ = 0,95, α = 0,5, ε de 1 a 0,05 em 180 episódios). A cor é V(s) = maxₐ Q(s, a) e as setas, a política gulosa que emerge. O DQN faz a mesma atualização, mas troca a tabela por uma rede convolucional. Passe o mouse nas células.',
      fn: api => {
        const {ctx, W, H} = api, R = 5, Cn = 7, MAP = ['......G','.##...X','....#..','.#..#..','S......'];
        const DIR = [[-1,0],[0,1],[1,0],[0,-1]], AR = ['↑','→','↓','←'];
        const wall = (i,j)=>MAP[i][j]==='#';
        const Q = Array.from({length:R*Cn},()=>[0,0,0,0]);
        const rnd = api.rng(7), gamma = .95, alpha = .5, MAXEP = 320;
        let ep = 0, pos = [4,0], G = 0, steps = 0, acc = 0, done = false; const RET = [], AVG = [];
        const eps = ()=>Math.max(.05, 1-ep/180);
        function envStep(){
          const s = pos[0]*Cn+pos[1], q = Q[s];
          let a; if (rnd()<eps()) a = Math.floor(rnd()*4); else { const m = Math.max(...q), b = [0,1,2,3].filter(k=>q[k]===m); a = b[Math.floor(rnd()*b.length)]; }
          let ni = pos[0]+DIR[a][0], nj = pos[1]+DIR[a][1];
          if (ni<0||nj<0||ni>=R||nj>=Cn||wall(ni,nj)){ ni = pos[0]; nj = pos[1]; }
          const c = MAP[ni][nj], r = c==='G'?1:c==='X'?-1:-.01, term = c==='G'||c==='X';
          q[a] += alpha*(r + (term?0:gamma*Math.max(...Q[ni*Cn+nj])) - q[a]);
          G += r; steps++; pos = [ni,nj];
          if (term || steps>=100){ ep++; RET.push([ep, G]); const w = RET.slice(-15); AVG.push([ep, w.reduce((u,v)=>u+v[1],0)/w.length]); pos = [4,0]; G = 0; steps = 0; if (ep>=MAXEP) done = true; }
        }
        const cell = Math.floor(Math.min((W*.5)/Cn, (H-46)/R)), mx = 6, mw = cell*Cn, mh = cell*R, my = Math.max(26, Math.round((H-mh)/2)+4);
        const F = api.frame({l:mx+mw+40, r:10, t:30, b:30, xmin:0, xmax:MAXEP, ymin:-2, ymax:1, xl:'episódio', xt:[0,100,200,300], yt:[-2,-1,0,1], yf:v=>String(v).replace('-','−')});
        api.legend([{name:'V(s) > 0', col:DL.SER[0]},{name:'V(s) < 0', col:DL.SER[1]},{name:'retorno (média de 15 episódios)', col:DL.SER[3], type:'ln'}]);
        let hov = null;
        function draw(){
          api.clear();
          for (let i=0;i<R;i++) for (let j=0;j<Cn;j++){
            const x = mx+j*cell, y = my+i*cell, c = MAP[i][j];
            ctx.fillStyle = '#fff'; ctx.fillRect(x, y, cell, cell);
            if (c==='#'){ ctx.fillStyle = '#2a3644'; ctx.fillRect(x+1, y+1, cell-2, cell-2); continue; }
            if (c==='G'||c==='X'){ ctx.fillStyle = c==='G'?DL.SER[2]:DL.SER[4]; ctx.globalAlpha = .9; ctx.fillRect(x+1, y+1, cell-2, cell-2); ctx.globalAlpha = 1; api.text(c==='G'?'+1':'−1', x+cell/2, y+cell/2+4, {align:'center', col:'#fff', weight:700, size:11}); continue; }
            const q = Q[i*Cn+j], V = Math.max(...q);
            if (V!==0){ ctx.fillStyle = V>0?DL.SER[0]:DL.SER[1]; ctx.globalAlpha = .08+.7*Math.min(1, Math.abs(V)); ctx.fillRect(x+1, y+1, cell-2, cell-2); ctx.globalAlpha = 1;
              const a = q.indexOf(V), L = cell*.3, cx = x+cell/2, cy = y+cell/2, dx = DIR[a][1]*L, dy = DIR[a][0]*L;
              ctx.strokeStyle = DL.TOK.t1; ctx.fillStyle = DL.TOK.t1; ctx.globalAlpha = .75; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(cx-dx, cy-dy); ctx.lineTo(cx+dx, cy+dy); ctx.stroke();
              const an = Math.atan2(dy, dx); ctx.beginPath(); ctx.moveTo(cx+dx, cy+dy); ctx.lineTo(cx+dx-5*Math.cos(an-.5), cy+dy-5*Math.sin(an-.5)); ctx.lineTo(cx+dx-5*Math.cos(an+.5), cy+dy-5*Math.sin(an+.5)); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; }
            if (c==='S') api.text('início', x+3, y+cell-3, {size:9.5, col:DL.TOK.t2});
          }
          ctx.strokeStyle = DL.TOK.axis; ctx.lineWidth = 1; for (let i=0;i<=R;i++){ ctx.beginPath(); ctx.moveTo(mx, my+i*cell+.5); ctx.lineTo(mx+mw, my+i*cell+.5); ctx.stroke(); } for (let j=0;j<=Cn;j++){ ctx.beginPath(); ctx.moveTo(mx+j*cell+.5, my); ctx.lineTo(mx+j*cell+.5, my+mh); ctx.stroke(); }
          if (!done){ ctx.beginPath(); ctx.arc(mx+pos[1]*cell+cell/2, my+pos[0]*cell+cell/2, cell*.2+2, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.beginPath(); ctx.arc(mx+pos[1]*cell+cell/2, my+pos[0]*cell+cell/2, cell*.2, 0, 7); ctx.fillStyle = DL.TOK.t1; ctx.fill(); }
          if (hov) { ctx.strokeStyle = DL.TOK.t1; ctx.lineWidth = 2; ctx.strokeRect(mx+hov[1]*cell+1, my+hov[0]*cell+1, cell-2, cell-2); }
          api.text(`episódio ${ep} · ε = ${api.nf(eps(),2)}`, mx, 14, {size:10.5, col:DL.TOK.t1, weight:700});
          F.draw();
          ctx.save(); ctx.globalAlpha = .35; RET.forEach(p=>{ ctx.fillStyle = DL.SER[5]; ctx.fillRect(F.X(p[0])-1, F.Y(p[1])-1, 2, 2); }); ctx.restore();
          api.line(F, AVG, {col:DL.SER[3]});
          api.text(AVG.length?`média ${api.nf(AVG[AVG.length-1][1],2)}`:'', F.x1, 14, {size:10.5, col:DL.TOK.t2, weight:600, align:'right'});
          api.text('ótimo ≈ 0,91', F.x1, F.Y(.91)-5, {size:9.5, col:DL.TOK.t3, align:'right'});
        }
        api.loop(()=>{
          if (done){ draw(); return false; }
          const spf = api.STILL ? 1e9 : ep<1 ? .5 : ep<5 ? 2 : ep<25 ? 8 : 40;
          acc += spf; while (acc>=1 && !done){ envStep(); acc -= 1; }
          draw();
          if (done) api.table(['episódio','retorno','média de 15'], RET.filter((_,i)=>i%10===9).map((p,i)=>[String(p[0]), api.nf(p[1],2), api.nf(AVG[p[0]-1][1],2)]));
          return !done;
        });
        api.table(['episódio','retorno','média de 15'], []);
        api.hover((x,y)=>{
          const j = Math.floor((x-mx)/cell), i = Math.floor((y-my)/cell);
          if (x==null || i<0 || j<0 || i>=R || j>=Cn || MAP[i][j]==='#'){ hov = null; api.untip(); if (done) draw(); return; }
          hov = [i,j]; if (done) draw();
          const q = Q[i*Cn+j];
          api.tip(`<b>célula (${i+1}, ${j+1})</b>${'GX'.includes(MAP[i][j])?'<br>estado terminal':`<br>${q.map((v,a)=>`${AR[a]} ${api.nf(v,2)}`).join(' · ')}<br>V(s) = ${api.nf(Math.max(...q),2)}`}`, x, y);
        });
        return {stop(){ done = true; }};
      }},
    {name:'Atari · Fig. 3', prov:'paper', note:'Desempenho do DQN normalizado pelo testador humano profissional: 100 × (DQN − aleatório) / (humano − aleatório), Fig. 3 de Mnih et al. (2015). Seleção de 14 dos 49 jogos; “ver dados” traz os 49. O DQN superou os métodos anteriores em 43 jogos e passou de 75% do humano em 29 — mas zerou em Montezuma’s Revenge, onde a recompensa é rara.',
      fn: api => {
        const {ctx, W, H} = api, G = PICK.map(n=>FIG3.find(g=>g[0]===n));
        api.font(11,600); const lw = Math.max(...G.map(g=>ctx.measureText(g[0]).width))+12;
        const CAP = 600, XM = 680;
        const F = api.frame({l:lw, r:50, t:20, b:30, xmin:0, xmax:XM, ymin:0, ymax:1, yticks:false, grid:false, xgrid:true, xt:[0,100,200,300,400,500,600], xf:v=>v+'%', xl:'% do nível humano (0 = jogo aleatório)'});
        api.legend([{name:'≥ 75% do humano', col:DL.SER[0]},{name:'abaixo de 75%', col:DL.SER[5]}]);
        api.table(['Jogo','DQN (% do humano)'], FIG3.map(g=>[g[0], api.nf(g[1],0)+'%']));
        const band = (F.y1-F.y0)/G.length, th = Math.min(11, band*.66), t0 = api.now(); let hov = null; const geo = [];
        function draw(){
          const t = (api.now()-t0)/1500; api.clear(); F.draw(); geo.length = 0;
          [[75,'75%'],[100,'humano']].forEach(([v,l],k)=>{ const x = F.X(v); ctx.save(); ctx.strokeStyle = k?'#5f6b78':'#b9c3ce'; ctx.setLineDash([4,3]); ctx.beginPath(); ctx.moveTo(x, F.y0-4); ctx.lineTo(x, F.y1); ctx.stroke(); ctx.restore(); api.text(l, x+(k?3:-3), F.y0-6, {size:9.5, col:DL.TOK.t2, align:k?'left':'right', weight:600}); });
          G.forEach((g,i)=>{
            const p = api.STILL?1:api.ease((t-i*.05)*1.4), cy = F.y0+band*i+band/2, v = g[1], vis = Math.min(v, XM-12);
            api.text(g[0], F.x0-8, cy+4, {align:'right', size:11, col:hov===i?DL.TOK.t1:DL.TOK.t2, weight:hov===i?700:500});
            const col = v>=75 ? DL.SER[0] : DL.SER[5], x0 = F.X(0), w = (F.X(vis)-x0)*p;
            ctx.globalAlpha = hov!=null&&hov!==i?.45:1; api.rbar(x0, cy-th/2, Math.max(w, v>0?1.5:0), th, col, true); ctx.globalAlpha = 1;
            if (v>CAP && p>.98){ const bx = F.X(CAP+22); ctx.save(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(bx-3, cy+th/2+2); ctx.lineTo(bx+1, cy-th/2-2); ctx.lineTo(bx+6, cy-th/2-2); ctx.lineTo(bx+2, cy+th/2+2); ctx.closePath(); ctx.fill(); ctx.restore(); }
            api.text(api.nf(Math.round(v*p),0)+'%', x0+w+5, cy+4, {size:10.5, col:DL.TOK.t1, weight:600});
            geo.push({i, y:cy-band/2, h:band});
          });
          return t<2;
        }
        api.loop(draw);
        api.hover((x,y)=>{ const g = x==null?null:geo.find(g=>y>=g.y&&y<g.y+g.h); hov = g?g.i:null; draw(); if (g){ const v = G[g.i][1]; api.tip(`<b>${DL.esc(G[g.i][0])}</b><br>DQN: ${api.nf(v,0)}% do humano<br>${v>=100?'acima do nível humano':v>=75?'nível humano (≥ 75%)':'abaixo do nível humano'}`, x, y); } else api.untip(); });
        return {};
      }},
    {name:'Replay × rede-alvo', prov:'paper', note:'Ablação da Extended Data Table 3 (Mnih et al., 2015): 10 milhões de quadros com e sem memória de replay e rede-alvo separada. Para comparar jogos de escalas diferentes, cada pontuação foi dividida pela configuração completa (= 100%); o tooltip mostra o placar original. Sem replay, o desempenho desaba em todos os jogos.',
      fn: api => {
        const games = ['Breakout','Enduro','River Raid','Seaquest','Space Invaders'];
        const raw = [[316.8,240.7,10.2,3.2],[1006.3,831.4,141.9,29.1],[7446.6,4102.8,2867.7,1453.0],[2894.4,822.6,1003.0,275.8],[1088.9,826.3,373.2,302.0]];
        const names = ['replay + rede-alvo','só replay','só rede-alvo','nenhum dos dois'];
        const pct = raw.map(r=>r.map(v=>v/r[0]*100));
        const ctrl = DL.C.bars({cats:games, series:names.map((n,j)=>({name:n, vals:pct.map(r=>r[j])})), min:0, max:110, fmt:v=>api.nf(v,0)+'%', xl:'% da pontuação com replay e rede-alvo', catHead:'Jogo', axf:v=>v+'%',
          tipx:(i,j)=>`pontuação: ${api.nf(raw[i][j],1)}`})(api);
        api.table(['Jogo', ...names], games.map((g,i)=>[g, ...raw[i].map(v=>api.nf(v,1))]));
        return ctrl;
      }}
  ],
  cards:{
    oque:'Q-learning com uma <b>rede convolucional</b> como aproximador de Q(s, a), treinada a partir de pixels, com <b>memória de replay</b> e <b>rede-alvo</b> para estabilizar o aprendizado.',
    intuicao:'A rede aprende a responder “quanto vale cada botão agora?”. Cada experiência vira um exercício de revisão guardado na memória; o gabarito (o alvo) vem de uma cópia antiga da rede, que muda devagar para não perseguir a própria cauda.',
    quando:'Ações discretas e poucas (jogos, controle com menu de opções, roteamento, recomendação sequencial), simulador barato para gerar muita experiência e recompensa observável.',
    limite:'Ineficiente em amostras (milhões de quadros), superestima Q pelo max (corrigido pelo Double DQN), sofre com recompensas raras (Montezuma’s Revenge: 0%) e não lida diretamente com ações contínuas.',
    custo:'Rede pequena (~1,7 milhão de parâmetros para 18 ações), mas 50 milhões de quadros por jogo; replay de 10⁶ transições em memória. Uma passada por decisão.'
  },
  refs:[
    {k:'paper', t:'Mnih, V.; Kavukcuoglu, K.; Silver, D.; Graves, A.; Antonoglou, I.; Wierstra, D.; Riedmiller, M. (2013). Playing Atari with deep reinforcement learning. NIPS Deep Learning Workshop. arXiv:1312.5602.', u:'https://arxiv.org/abs/1312.5602'},
    {k:'paper', t:'Mnih, V.; Kavukcuoglu, K.; Silver, D. et al. (2015). Human-level control through deep reinforcement learning. Nature, 518(7540), 529–533.', u:'https://doi.org/10.1038/nature14236'},
    {k:'paper', t:'Watkins, C. J. C. H.; Dayan, P. (1992). Q-learning. Machine Learning, 8(3–4), 279–292.', u:'https://doi.org/10.1007/BF00992698'},
    {k:'paper', t:'Lin, L.-J. (1992). Self-improving reactive agents based on reinforcement learning, planning and teaching. Machine Learning, 8(3–4), 293–321.', u:'https://doi.org/10.1007/BF00992699'},
    {k:'paper', t:'Bellemare, M. G.; Naddaf, Y.; Veness, J.; Bowling, M. (2013). The Arcade Learning Environment: an evaluation platform for general agents. JAIR, 47, 253–279.', u:'https://doi.org/10.1613/jair.3912'},
    {k:'paper', t:'van Hasselt, H.; Guez, A.; Silver, D. (2016). Deep reinforcement learning with double Q-learning. AAAI. arXiv:1509.06461.', u:'https://arxiv.org/abs/1509.06461'}
  ],
  books:[['sutton','Cap. 6 — Temporal-Difference Learning (6.5 Q-learning) e 16.5 — Human-level Video Game Play'],['prince','Cap. 19 — Reinforcement learning'],['geron','Cap. 18 — Reinforcement Learning'],['d2l','Reinforcement Learning — Q-learning']]
});
})();
