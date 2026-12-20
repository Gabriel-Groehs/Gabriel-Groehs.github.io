/* Preference Alignment / DPO — Rafailov, Sharma, Mitchell, Ermon, Manning & Finn (2023), "Direct Preference Optimization:
   Your Language Model is Secretly a Reward Model", NeurIPS 2023 (arXiv:2305.18290). No livro: Iusztin & Labonne (2024), cap. 6.
   Exemplo numérico de uma tripla (log-probs somados por resposta, β = 0,1) e gráficos calculados na página:
   (a) perda e peso do gradiente em função da margem; (b) e (c) descida no gradiente POPULACIONAL da perda DPO num
   bandit tabular de 8 respostas com recompensa verdadeira conhecida (preferências Bradley–Terry). O ótimo teórico é
   π*(y) ∝ π_ref(y)·exp(r*(y)/β); com rótulos duros (sempre a melhor vence) a margem cresce sem limite (Azar et al., 2023). */
(function(){
const U = DL.util, nf = U.nf;
const sig = z => 1 / (1 + Math.exp(-z));
const tx = (v, d = 2) => nf(v, d).replace(/\./g, '\\,').replace(',', '{,}').replace('−', '-');
/* ---------- uma tripla de preferência ---------- */
const B = 0.1, LP = {wt:-42.1, wr:-44.0, lt:-39.5, lr:-38.3};
const RW = B * (LP.wt - LP.wr), RL = B * (LP.lt - LP.lr), M = RW - RL, S = sig(M), L = -Math.log(S), WG = sig(-M);
/* ---------- bandit tabular: 8 respostas, recompensa verdadeira r* e π_ref uniforme ---------- */
const RS = [0, .2, .4, .6, .8, 1.0, 1.2, 1.4], K = RS.length;
function train(beta, hard, steps = 240, eta = 1.6){
  let u = new Array(K).fill(0);                  // u = β·θ = recompensa implícita (π_ref uniforme)
  const out = [];
  for (let s = 0; s <= steps; s++){
    if (s % 4 === 0){
      const th = u.map(v => v / beta), mx = Math.max(...th), e = th.map(v => Math.exp(v - mx)), Z = e.reduce((a, b) => a + b, 0), p = e.map(v => v / Z);
      const er = p.reduce((a, v, i) => a + v * RS[i], 0), kl = p.reduce((a, v) => a + (v > 0 ? v * Math.log(v * K) : 0), 0);
      let acc = 0, n = 0; for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) if (RS[i] > RS[j]){ acc += u[i] > u[j] ? 1 : 0; n++; }
      out.push({s, er, kl, acc: acc / n, gap: u[K - 1] - u[0]});
    }
    const g = new Array(K).fill(0);
    for (let i = 0; i < K; i++) for (let j = 0; j < K; j++){ if (i === j) continue;
      const p = hard ? (RS[i] > RS[j] ? 1 : 0) : sig(RS[i] - RS[j]);
      g[i] += (p - sig(u[i] - u[j])) / (K - 1); }
    u = u.map((v, i) => v + eta * g[i]);
  }
  return out;
}
const BETAS = [0.1, 0.3, 1.0];
const RUN = BETAS.map(b => train(b, false)), HARD = train(0.1, true);
const OPT = BETAS.map(b => { const e = RS.map(r => Math.exp(r / b)), Z = e.reduce((a, c) => a + c, 0), p = e.map(v => v / Z);
  return {er: p.reduce((a, v, i) => a + v * RS[i], 0), kl: p.reduce((a, v) => a + v * Math.log(v * K), 0)}; });
const last = a => a[a.length - 1];
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const tw = s => Math.round(7.1 * s.length + 22);

DL.model({
  id:'dpo', name:'Preference Alignment / DPO', full:'Direct Preference Optimization: alinhamento por pares escolhida × rejeitada, sem modelo de recompensa nem RL',
  year:2023, authors:'Rafael Rafailov, Archit Sharma, Eric Mitchell, Stefano Ermon, Christopher D. Manning & Chelsea Finn', venue:'NeurIPS 2023',
  tipo:'livro', apps:['treino','gov'],
  summary:`O DPO transforma cada par (resposta escolhida, rejeitada) numa perda de classificação: a política em treino deve dar à escolhida uma razão de probabilidade sobre o modelo de referência maior que a da rejeitada. Na tripla do exemplo, com β = ${nf(B,1)}, a margem implícita é ${nf(M,2)} e a perda, ${nf(L,3)}.`,
  diaTitle:'tripla (x, y_w, y_l) → log-probs de π_θ e π_ref → recompensas implícitas → −log σ(margem) → gradiente só em π_θ',
  vb:'0 0 960 560',
  legend:['box','op','edge','grad'],
  diagram: D => {
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'start',s:n,n,hot:[n],size:11},o||{}));
    const Bd = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const ln = (x1,y1,x2,y2,n,o={})=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.col||'#9aa7b5'}" stroke-width="${o.w||1}"${o.dash?` stroke-dasharray="${o.dash}"`:''} ${D.dat({s:n,n,hot:o.hot||[]})}/>`;
    const rc = (x,y,w,h,n,fill,op)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill}" fill-opacity="${op||.85}" ${D.dat({s:n,n,hot:[n]})}/>`;
    const yw = D.sb('y','w'), yl = D.sb('y','l'), pt = D.sb('π','θ'), pr = D.sb('π','ref'), rw = D.sb('r̂','w'), rl = D.sb('r̂','l');
    let g = '';
    /* 1 · dados de preferência */
    g += D.plate({x:18,y:18,w:282,h:250,label:'DADOS DE PREFERÊNCIA',tw:tw('DADOS DE PREFERÊNCIA'),s:0,n:0,hot:[0]});
    g += T(30,48,'prompt  x',0,{c:'tmb'});
    g += D.tokens({x:30,y:56,words:['Explique','o RAG','em uma','frase'],w:62,h:24,gap:4,s:0,n:0});
    g += T(30,104,yw+' · resposta escolhida  ✓',0,{c:'tmb',fill:'#13917f'});
    g += D.tokens({x:30,y:112,words:['Recupera','trechos','e cita','fontes'],w:62,h:24,gap:4,s:0,n:0});
    g += T(30,162,yl+' · resposta rejeitada  ✗',0,{c:'tmb',fill:'#c2416b'});
    g += D.tokens({x:30,y:170,words:['RAG','é um','tipo de','IA'],w:62,h:24,gap:4,s:0,n:0});
    g += T(30,218,'rótulo humano ou de LLM-juiz: '+yw+' ≻ '+yl,0,{c:'t2',size:10.5});
    g += T(30,236,'D = {(x, '+yw+', '+yl+')}: um par por linha',0,{c:'t2',size:10.5});
    g += T(30,254,'filtros: tamanho, duplicatas, pares empatados',0,{c:'t2',size:10.5});
    g += Bd(18,18,0);
    /* 2 · Bradley–Terry */
    g += D.plate({x:18,y:292,w:282,h:250,label:'BRADLEY–TERRY',tw:tw('BRADLEY–TERRY'),s:1,n:1,hot:[1]});
    const bx = v => 52 + (v + 6) / 12 * 228, by = p => 488 - p * 150;
    g += ln(52,488,280,488,1) + ln(bx(0),330,bx(0),492,1,{dash:'3 3'}) + ln(52,by(.5),280,by(.5),1,{dash:'3 3'});
    let d = ''; for (let v = -6; v <= 6.001; v += .25) d += (d ? ' L' : 'M') + bx(v).toFixed(1) + ' ' + by(sig(v)).toFixed(1);
    g += D.curve(d,{s:1,n:1,w:2.4});
    g += T(48,by(1)+4,'1',1,{a:'end',c:'t2',size:10}) + T(48,by(.5)+4,'½',1,{a:'end',c:'t2',size:10}) + T(48,492,'0',1,{a:'end',c:'t2',size:10});
    g += T(bx(-6),506,'−6',1,{a:'middle',c:'t2',size:10}) + T(bx(0),506,'0',1,{a:'middle',c:'t2',size:10}) + T(bx(6),506,'+6',1,{a:'middle',c:'t2',size:10});
    g += T(166,524,'r(x, '+yw+') − r(x, '+yl+')',1,{a:'middle',c:'t2',size:10.5});
    g += T(34,322,'P('+yw+' ≻ '+yl+' | x) = σ(diferença de recompensa)',1,{c:'tmb',size:10.5});
    g += T(62,356,'só a diferença importa:',1,{c:'t2',size:10}) + T(62,370,'somar c(x) a r não muda P',1,{c:'t2',size:10});
    g += Bd(18,292,1);
    /* 3 · políticas */
    g += D.plate({x:330,y:18,w:300,h:250,label:'POLÍTICAS',tw:tw('POLÍTICAS'),s:2,n:2,hot:[2]});
    g += D.box({x:350,y:44,w:126,h:54,t:'π<tspan dy="3" font-size="72%">θ</tspan><tspan dy="-3">​</tspan>',sub:'em treino (cópia do SFT)',s:2,n:2,badge:false,fs:17,fs2:10});
    g += D.box({x:490,y:44,w:126,h:54,t:'π<tspan dy="3" font-size="72%">ref</tspan><tspan dy="-3">​</tspan>',sub:'SFT congelado 🔒',s:2,n:2,badge:false,c:'ghost',fs:17,fs2:10});
    g += T(350,120,'log π(y | x) = Σ'+D.sb('','t')+' log π('+D.sb('y','t')+' | x, '+D.sb('y','&lt;t')+')',2,{c:'t2',size:10.5});
    g += T(460,146,yw,2,{a:'middle',c:'tmb'}) + T(560,146,yl,2,{a:'middle',c:'tmb'});
    g += ln(346,154,614,154,2);
    g += T(350,174,'log '+pt,2,{c:'t1'}) + T(460,174,nf(LP.wt,1),2,{a:'middle'}) + T(560,174,nf(LP.lt,1),2,{a:'middle'});
    g += T(350,198,'log '+pr,2,{c:'t1'}) + T(460,198,nf(LP.wr,1),2,{a:'middle'}) + T(560,198,nf(LP.lr,1),2,{a:'middle'});
    g += ln(346,208,614,208,2);
    g += T(350,228,'razão (log)',3,{c:'tmb'}) + T(460,228,'+'+nf(LP.wt-LP.wr,1),3,{a:'middle',c:'tmb'}) + T(560,228,nf(LP.lt-LP.lr,1),3,{a:'middle',c:'tmb'});
    g += T(350,254,yl+' é mais provável em absoluto, mas caiu vs. '+pr,3,{c:'t2',size:10});
    g += D.edge([[300,140],[318,140],[318,71],[350,71]],{s:2,n:2,label:'x, '+yw+', '+yl,lx:300,ly:132,la:'start'});
    g += Bd(330,18,2);
    /* 4 · recompensa implícita */
    g += D.plate({x:330,y:292,w:300,h:250,label:'RECOMPENSA IMPLÍCITA',tw:tw('RECOMPENSA IMPLÍCITA'),s:3,n:3,hot:[3]});
    g += T(346,326,'r̂(x, y) = β · log ['+pt+'(y|x) / '+pr+'(y|x)]',3,{c:'tmb',size:10.5});
    g += T(346,344,`β = ${nf(B,1)}: o quanto a política pode se afastar de `+pr,3,{c:'t2',size:10});
    const z0 = 480, k = 380;
    g += ln(z0,360,z0,470,3,{col:'#5f6b78'});
    g += rc(z0,378,RW*k,22,3,'#13917f') + T(346,393,rw,3,{c:'t1'}) + T(z0+RW*k+6,393,'+'+nf(RW,2),3,{c:'tmb'});
    g += rc(z0+RL*k,420,-RL*k,22,3,'#c2416b') + T(346,435,rl,3,{c:'t1'}) + T(z0+4,435,nf(RL,2),3,{c:'tmb'});
    g += T(346,492,'na diferença '+rw+' − '+rl+' o termo β·log Z(x)',3,{c:'t2',size:10}) + T(346,506,'cancela: não é preciso estimar a partição',3,{c:'t2',size:10});
    g += D.edge([[480,268],[480,292]],{s:3,n:3,flow:false});
    g += Bd(330,292,3);
    /* 5 · perda */
    g += D.plate({x:660,y:18,w:282,h:250,label:'PERDA DPO',tw:tw('PERDA DPO'),s:4,n:4,hot:[4]});
    g += D.op({x:700,y:66,t:'−',s:4,n:4}) + T(724,62,'margem m = '+rw+' − '+rl,4,{c:'t1'}) + T(724,77,`= ${nf(RW,2)} − (${nf(RL,2)}) = ${nf(M,2)}`,4,{c:'tmb'});
    g += D.edge([[700,79],[700,111]],{s:4,n:4});
    g += D.op({x:700,y:124,t:'σ',s:4,n:4}) + T(724,120,'P('+yw+' ≻ '+yl+') segundo '+pt,4,{c:'t1'}) + T(724,135,`σ(${nf(M,2)}) = ${nf(S,3)}`,4,{c:'tmb'});
    g += D.edge([[700,137],[700,169]],{s:4,n:4});
    g += D.op({x:700,y:182,r:15,t:'−log',fs:10.5,s:4,n:4}) + T(724,178,'entropia cruzada binária',4,{c:'t1'});
    g += D.box({x:724,y:192,w:150,h:40,t:'L = '+nf(L,3),s:4,n:4,badge:false,c:'gold',fs:15});
    g += D.edge([[630,420],[646,420],[646,66],[687,66]],{s:4,n:4});
    g += Bd(660,18,4);
    /* 6 · gradiente */
    g += D.plate({x:660,y:292,w:282,h:250,label:'GRADIENTE E AVALIAÇÃO',tw:tw('GRADIENTE E AVALIAÇÃO'),s:5,n:5,hot:[5,6]});
    g += T(676,326,'peso do par: σ(−m) = '+nf(WG,3),5,{c:'tmb'});
    g += T(676,342,'grande quando '+pt+' ainda ordena errado',5,{c:'t2',size:10});
    g += T(676,366,'∇ log '+pt+'('+yw+' | x)  ↑  sobe a escolhida',5,{c:'t1',fill:'#13917f'});
    g += T(676,384,'∇ log '+pt+'('+yl+' | x)  ↓  desce a rejeitada',5,{c:'t1',fill:'#c2416b'});
    g += T(676,402,`coeficiente β·σ(−m) = ${nf(B*WG,4)}`,5,{c:'t2',size:10});
    g += ln(670,414,932,414,6);
    g += T(676,434,'acurácia de recompensa  P('+rw+' &gt; '+rl+')',6,{c:'t1'});
    g += T(676,450,'margem média  E['+rw+' − '+rl+']',6,{c:'t1'});
    g += T(676,466,'KL('+pt+' ‖ '+pr+')  e  avaliação de comportamento',6,{c:'t1'});
    g += D.box({x:676,y:480,w:250,h:44,t:pt+' alinhado',sub:'estilo, relevância, verbosidade',s:6,n:6,badge:false,c:'dark',fs:14,fs2:10});
    g += D.edge([[800,232],[800,292]],{s:5,n:5,flow:false});
    g += D.edge([[874,212],[930,212],[930,6],[456,6],[456,44]],{s:5,n:5,grad:true,dash:true,label:'∇'+D.sb('','θ')+' L  ('+pr+' não recebe gradiente)',lx:566,ly:17,la:'middle'});
    g += Bd(660,292,5);
    return g;
  },
  steps:[
    {t:'Tripla de preferência', d:'$(x,\\,y_w,\\,y_l)$', cap:`O dado do alinhamento não é “a resposta certa”, e sim <b>qual de duas respostas é melhor</b> para o mesmo prompt. Cada linha do dataset é uma tripla: prompt x, resposta escolhida y<sub>w</sub> (chosen) e rejeitada y<sub>l</sub> (rejected), rotulada por pessoas ou por um LLM-juiz. No livro, o dataset de preferências é montado e filtrado antes do treino.`,
      sym:[['x','prompt (instrução e contexto)'],['y_w','resposta preferida (w de win)'],['y_l','resposta rejeitada (l de lose)']]},
    {t:'Bradley–Terry', d:'$P=\\sigma(r_w-r_l)$', cap:`Supõe-se uma recompensa latente r(x, y) e que a chance de preferir y<sub>w</sub> seja a <b>sigmoide da diferença</b> de recompensas (Bradley & Terry, 1952). Só diferenças importam: somar qualquer c(x) às duas recompensas não muda a probabilidade, e é isso que vai permitir eliminar a função de partição.`,
      sym:[['\\sigma(z)','sigmoide 1/(1+e^{-z})'],['r^*(x,y)','recompensa latente que explica as preferências']], ex:'\\sigma(0)=0{,}5,\\ \\sigma(2)\\approx0{,}88'},
    {t:'Duas políticas', d:'$\\pi_\\theta$ vs $\\pi_{ref}$', cap:`O RLHF clássico maximiza a recompensa com uma penalidade KL para não se afastar do modelo de referência π<sub>ref</sub> (o SFT). O DPO usa o mesmo objetivo, mas sem treinar um modelo de recompensa nem rodar PPO: basta somar os log-probs dos tokens de cada resposta sob <b>π<sub>θ</sub></b> (treinável) e sob <b>π<sub>ref</sub></b> (congelado). No exemplo, y<sub>l</sub> é mais curta e tem log-prob maior em absoluto (${nf(LP.lt,1)} > ${nf(LP.wt,1)}): o que conta é a <b>razão</b> contra π<sub>ref</sub>.`,
      sym:[['\\pi_\\theta','política em treino, inicializada no SFT'],['\\pi_{ref}','modelo de referência congelado'],['\\beta','peso da penalidade KL']], ex:`\\log\\pi_\\theta(y_w|x)=${tx(LP.wt,1)},\\ \\log\\pi_{ref}(y_w|x)=${tx(LP.wr,1)}`},
    {t:'Recompensa implícita', d:'$\\hat r=\\beta\\log\\tfrac{\\pi_\\theta}{\\pi_{ref}}$', cap:`A solução ótima do objetivo com KL é π*(y|x) ∝ π<sub>ref</sub>(y|x)·exp(r(x,y)/β). Invertendo: r = β·log(π*/π<sub>ref</sub>) + β·log Z(x). O título do artigo vem daí: <b>a própria política define uma recompensa</b>. Na diferença entre y<sub>w</sub> e y<sub>l</sub>, o Z(x) cancela. Aqui r̂<sub>w</sub> = ${nf(B,1)} × ${nf(LP.wt-LP.wr,1)} = <b>${nf(RW,2)}</b> e r̂<sub>l</sub> = ${nf(B,1)} × (${nf(LP.lt-LP.lr,1)}) = <b>${nf(RL,2)}</b>.`,
      sym:[['\\hat r(x,y)','recompensa implícita da política'],['Z(x)','função de partição: cancela na diferença']], ex:`\\hat r_w=${tx(B,1)}(${tx(LP.wt,1)}+${tx(-LP.wr,1)})=${tx(RW,2)}`, ms:5200},
    {t:'Perda DPO', d:'$-\\log\\sigma(\\hat r_w-\\hat r_l)$', cap:`Substituindo a recompensa implícita no Bradley–Terry, o alinhamento vira uma <b>classificação binária</b> do par: a perda é −log σ(r̂<sub>w</sub> − r̂<sub>l</sub>). Margem ${nf(M,2)} → σ = ${nf(S,3)} → <b>perda ${nf(L,3)}</b>. Margem zero dá ln 2 ≈ 0,693; margem grande leva a perda a zero.`,
      sym:[['m','margem implícita r̂_w − r̂_l'],['\\mathcal{L}_{DPO}','entropia cruzada do par']], ex:`-\\log\\sigma(${tx(M,2)})=${tx(L,3)}`},
    {t:'Gradiente', d:'$\\sigma(-m)$ pesa o par', cap:`O gradiente sobe o log-prob da escolhida e desce o da rejeitada, com peso <b>σ(−m)</b>: pares que a política já ordena bem pesam pouco; os que ela ordena errado, muito. Aqui o peso é ${nf(WG,3)} (coeficiente β·σ(−m) = ${nf(B*WG,4)}). Só π<sub>θ</sub> recebe gradiente; π<sub>ref</sub> segue congelado.`,
      sym:[['\\sigma(-m)','peso do par: alto quando a ordem está errada']], ex:`\\beta\\,\\sigma(-${tx(M,2)})=${tx(B*WG,4)}`},
    {t:'Avaliação', d:'acurácia, margem, KL', cap:`Durante o treino acompanham-se a acurácia de recompensa (fração de pares com r̂<sub>w</sub> > r̂<sub>l</sub>), a margem média e o afastamento de π<sub>ref</sub>. Depois, a <b>avaliação de comportamento</b> do livro: estilo, relevância e verbosidade, porque “mais alinhado” pode virar respostas longas demais ou formais demais. O gráfico mostra o compromisso que β controla.`,
      sym:[['\\mathrm{acc}','fração de pares bem ordenados'],['D_{KL}','divergência até o modelo de referência']], ms:5200}
  ],
  fm:[
    {n:0, tex:'\\mathcal{D}=\\{(x^{(i)},\\,y_w^{(i)},\\,y_l^{(i)})\\}_{i=1}^{N}', lbl:'dataset de preferências'},
    {n:1, tex:'p^*(y_w\\succ y_l\\mid x)=\\sigma\\big(r^*(x,y_w)-r^*(x,y_l)\\big)', lbl:'modelo de Bradley–Terry'},
    {n:2, tex:'\\max_{\\pi_\\theta}\\ \\mathbb{E}\\,[r(x,y)]-\\beta\\,\\mathbb{D}_{KL}\\big[\\pi_\\theta(y|x)\\,\\|\\,\\pi_{ref}(y|x)\\big]', lbl:'objetivo do RLHF com penalidade KL'},
    {n:3, tex:'r(x,y)=\\beta\\log\\dfrac{\\pi_\\theta(y|x)}{\\pi_{ref}(y|x)}+\\beta\\log Z(x)', lbl:'recompensa implícita (Z cancela na diferença)', hot:[3]},
    {n:4, tex:'\\mathcal{L}_{DPO}=-\\mathbb{E}\\Big[\\log\\sigma\\Big(\\beta\\log\\tfrac{\\pi_\\theta(y_w|x)}{\\pi_{ref}(y_w|x)}-\\beta\\log\\tfrac{\\pi_\\theta(y_l|x)}{\\pi_{ref}(y_l|x)}\\Big)\\Big]', lbl:'perda DPO'},
    {n:5, tex:'\\nabla_\\theta\\mathcal{L}=-\\beta\\,\\mathbb{E}\\big[\\sigma(\\hat r_l-\\hat r_w)\\,(\\nabla_\\theta\\log\\pi_\\theta(y_w|x)-\\nabla_\\theta\\log\\pi_\\theta(y_l|x))\\big]', lbl:'gradiente: peso σ(−m) por par'},
    {n:6, tex:'\\pi^*(y|x)=\\tfrac{1}{Z(x)}\\,\\pi_{ref}(y|x)\\,e^{\\,r(x,y)/\\beta}', lbl:'para onde o treino converge: β pequeno = política mais concentrada', hot:[3,6]}
  ],
  charts:[
    {name:'Perda × margem', prov:'calc', note:`<b>Cálculo exato</b>: perda −log σ(m) e peso do gradiente σ(−m) em função da margem implícita m = r̂<sub>w</sub> − r̂<sub>l</sub>. O ponto marca a tripla do diagrama (m = ${nf(M,2)}, perda ${nf(L,3)}). Em m = 0 a perda é ln 2.`,
      fn: api => { const a = [], b = []; for (let m = -4; m <= 4.0001; m += .1){ const v = +m.toFixed(2); a.push([v, -Math.log(sig(v))]); b.push([v, sig(-v)]); }
        return DL.C.lines({series:[{name:'perda −log σ(m)', pts:a, col:DL.SER[0], w:2.4},{name:'peso do gradiente σ(−m)', pts:b, col:DL.SER[1], w:2, dash:[6,4]}],
          xmin:-4, xmax:4, ymin:0, ymax:4.2, xl:'margem implícita m', yl:'valor', xf:v=>nf(v,1), yf:v=>nf(v,1), tf:v=>nf(v,3),
          points:[{x:+M.toFixed(2), y:L, col:DL.SER[0], label:'tripla: '+nf(L,3), dx:8, dy:-8}]})(api); }},
    {name:'Recompensa × β', prov:'calc', note:`<b>Cálculo exato</b> num bandit tabular de 8 respostas com recompensa verdadeira r* de 0 a 1,4 e π<sub>ref</sub> uniforme: descida no gradiente da perda DPO esperada sob preferências Bradley–Terry. Cada β converge para π* ∝ π<sub>ref</sub>·e<sup>r*/β</sup>: recompensa final ${BETAS.map((b,i)=>'β='+nf(b,1)+': '+nf(OPT[i].er,2)).join(' · ')}. Brinquedo didático, não um LLM.`,
      fn: api => DL.C.lines({series:RUN.map((r,i)=>({name:'β = '+nf(BETAS[i],1), pts:r.map(q=>[q.s, q.er]), col:DL.SER[i], w:2.2})),
          xmin:0, xmax:240, ymin:.6, ymax:1.45, xl:'passos de gradiente', yl:'E_π[r*]', xf:v=>nf(v,0), yf:v=>nf(v,1), tf:v=>nf(v,3), endLabels:true})(api)},
    {name:'Afastamento KL', prov:'calc', note:`<b>Cálculo exato</b> no mesmo bandit: KL(π<sub>θ</sub> ‖ π<sub>ref</sub>) ao longo do treino. β pequeno compra recompensa com afastamento (KL final ${nf(last(RUN[0]).kl,2)} para β = 0,1 contra ${nf(last(RUN[2]).kl,2)} para β = 1). A curva tracejada usa <b>rótulos duros</b> (a melhor resposta sempre vence): a margem não tem ótimo finito e o KL segue subindo, a fragilidade apontada por Azar et al. (2023), que motivou o IPO.`,
      fn: api => DL.C.lines({series:[...RUN.map((r,i)=>({name:'β = '+nf(BETAS[i],1), pts:r.map(q=>[q.s, q.kl]), col:DL.SER[i], w:2.2})),
          {name:'β = 0,1 · rótulos duros', pts:HARD.map(q=>[q.s, q.kl]), col:DL.SER[4], w:2, dash:[6,4]}],
          xmin:0, xmax:240, ymin:0, ymax:Math.log(K)*1.02, xl:'passos de gradiente', yl:'KL (nats)', xf:v=>nf(v,0), yf:v=>nf(v,1), tf:v=>nf(v,3),
          marks:[{x:0, label:`teto ln 8 = ${nf(Math.log(K),2)}`}]})(api)}
  ],
  cards:{
    oque:'Método de alinhamento que ajusta a política diretamente com pares de preferência (escolhida × rejeitada), com uma perda de classificação sobre razões de probabilidade contra um modelo de referência congelado. Dispensa o modelo de recompensa explícito e o laço de RL do RLHF.',
    intuicao:'A política é “secretamente” um modelo de recompensa: β·log(π_θ/π_ref) mede o quanto o treino passou a favorecer uma resposta. A perda empurra esse placar para cima na escolhida e para baixo na rejeitada, pesando mais os pares que ainda estão na ordem errada.',
    quando:'Depois do SFT, quando há (ou se pode gerar) pares de preferência sobre estilo, segurança, utilidade ou formato. É o passo de preference alignment do livro, implementado com o DPOTrainer do TRL.',
    limite:'Não explora: aprende só com as respostas do dataset (off-policy). Com preferências quase determinísticas pode sobreajustar e se afastar de π_ref (Azar et al., 2023). Tende a alongar respostas, o que exige avaliação de comportamento. A qualidade e o ruído dos rótulos limitam o resultado.',
    custo:'Duas passadas por exemplo (π_θ treinável e π_ref congelado), por isso cerca de duas vezes a memória de inferência do SFT; com LoRA, π_ref pode ser o próprio modelo base com o adaptador desligado. Bem mais barato e estável que PPO.'
  },
  refs:[
    {k:'paper', t:'Rafailov, R.; Sharma, A.; Mitchell, E.; Ermon, S.; Manning, C. D.; Finn, C. (2023). Direct Preference Optimization: Your Language Model is Secretly a Reward Model. NeurIPS 2023. arXiv:2305.18290.', u:'https://arxiv.org/abs/2305.18290'},
    {k:'read', t:'Bradley, R. A.; Terry, M. E. (1952). Rank Analysis of Incomplete Block Designs: I. The Method of Paired Comparisons. Biometrika, 39(3/4), 324–345.', u:'https://doi.org/10.2307/2334029'},
    {k:'read', t:'Ouyang, L. et al. (2022). Training language models to follow instructions with human feedback. NeurIPS 2022. arXiv:2203.02155.', u:'https://arxiv.org/abs/2203.02155'},
    {k:'read', t:'Azar, M. G. et al. (2023). A General Theoretical Paradigm to Understand Learning from Human Preferences. arXiv:2310.12036.', u:'https://arxiv.org/abs/2310.12036'},
    {k:'soft', t:'Hugging Face TRL — DPOTrainer.', u:'https://huggingface.co/docs/trl/dpo_trainer'}
  ],
  books:[['llmhb','Cap. 6 — Fine-Tuning with Preference Alignment'],['holm','Ajuste fino de modelos generativos'],['rl','Política, recompensa e gradiente de política']],
  flow:'dpo'
});
})();
