/* PPO — Schulman, Wolski, Dhariwal, Radford & Klimov (2017), arXiv:1707.06347. GAE: Schulman et al. (2015), arXiv:1506.02438.
   Gráficos: Fig. 1 do artigo (cálculo exato com ε = 0,2), pesos do GAE e Tabela 1 do artigo. */
(function(){
const GL = .99*.95, GW = Array.from({length:8},(_,l)=>Math.pow(GL,l));
/* mini gráficos do corte (painel CORTE do diagrama) */
const LP = {x0:374, x1:470, yT:368, yB:462}, RP = {x0:494, x1:590, yT:368, yB:462};
const lx = r => LP.x0 + r/2*(LP.x1-LP.x0), ly = v => LP.yB - v/1.45*(LP.yB-LP.yT);
const rx = r => RP.x0 + r/2*(RP.x1-RP.x0), ry = v => RP.yT + (-v)/2.1*(RP.yB-RP.yT);
const pth = (pts, X, Y) => 'M'+pts.map(p=>`${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join(' L');
const clipA = r => Math.min(r, 1.2), clipB = r => -Math.max(r, .8);

DL.model({
  id:'ppo', name:'PPO', full:'Proximal Policy Optimization', year:2017,
  authors:'John Schulman, Filip Wolski, Prafulla Dhariwal, Alec Radford & Oleg Klimov (OpenAI)', venue:'arXiv:1707.06347',
  fam:'rl', tipo:'rl', apps:['ctrl'], parent:'dqn',
  summary:'Um ator–crítico que melhora a política em passos pequenos e seguros: a razão entre a política nova e a antiga é cortada em [1 − ε, 1 + ε], de modo que cada lote de experiência pode ser reaproveitado em várias épocas sem que a política “salte” para longe. Simples, estável e padrão em controle, jogos e RLHF.',
  diaTitle:'coleta paralela, vantagem GAE, ator–crítico e objetivo recortado',
  vb:'0 0 960 500',
  legend:['box','op','neu','edge','grad'],
  diagram: D => {
    const sb = D.sb, r0 = DL.util.rng(42);
    let actors = '';
    ['ator 1','ator 2','ator 3','ator N'].forEach((nm,i)=>{
      const y = 136+i*36;
      actors += D.txt(34, y, nm, {c:'tm', a:'start', s:0, n:0, size:10.5});
      actors += `<g id="ppoRow${i}" ${D.dat({s:0,n:0,hot:[0]})}>` + Array.from({length:9},(_,j)=>`<rect x="${90+j*21}" y="${y-12}" width="17" height="17" rx="3" fill="var(--bc)" fill-opacity="${(.18+.7*r0()).toFixed(2)}" stroke="var(--bc)" stroke-opacity=".5"/>`).join('') + `</g>`;
      actors += D.txt(292, y+1, '…', {c:'tmb', s:0, n:0});
    });
    let deltas = '';
    GW.forEach((_,j)=>{ deltas += `<g class="tok" ${D.dat({s:1,n:1,style:`transition-delay:${j*50}ms`})}><rect x="${356+j*30}" y="142" width="24" height="20" rx="4"/><text x="${368+j*30}" y="156" text-anchor="middle">${sb('δ', j?'t+'+j:'t')}</text></g>`; });
    /* painel do corte */
    const ax = `<g ${D.dat({s:4,n:4,hot:[]})}><path d="M${LP.x0} ${LP.yB} L${LP.x1+4} ${LP.yB} M${LP.x0} ${LP.yB} L${LP.x0} ${LP.yT-6} M${RP.x0} ${RP.yT} L${RP.x1+4} ${RP.yT} M${RP.x0} ${RP.yT} L${RP.x0} ${RP.yB+4}" stroke="#9aa7b5" stroke-width="1" fill="none"/>`
      + `<path d="M${lx(1.2)} ${LP.yT-2} L${lx(1.2)} ${LP.yB} M${rx(.8)} ${RP.yT} L${rx(.8)} ${RP.yB+2}" stroke="#b9c3ce" stroke-width="1" stroke-dasharray="3 3" fill="none"/></g>`;
    return `
    ${D.box({x:28,y:28,w:170,h:46,t:sb('π','θ old'),sub:'política que coleta',m:true,fs:18,s:0,n:0})}
    ${D.edge([[113,74],[113,98]],{s:0,n:0})}
    ${D.plate({x:20,y:98,w:290,h:180,label:'COLETA · N ATORES × T PASSOS',s:0,n:0,hot:[0]})}
    ${actors}
    ${D.txt(165,270,'cada passo guarda (s, a, r, log π(a | s))',{c:'tm',s:0,n:0,size:10.5})}
    <!-- GAE -->
    ${D.edge([[310,188],[336,188]],{s:1,n:1,label:'r, V',lx:323,ly:181})}
    ${D.plate({x:336,y:98,w:280,h:180,label:'VANTAGEM GENERALIZADA (GAE)',s:1,n:1,hot:[1]})}
    ${D.txt(476,130,`δ${sb('','t')} = r${sb('','t')} + γ V(s${sb('','t+1')}) − V(s${sb('','t')})`,{c:'tm',s:1,n:1,hot:[1]})}
    ${deltas}
    ${D.bars({x:356,y:172,w:234,h:50,vals:GW,max:1,gap:6,s:1,n:1})}
    ${D.brace({x1:356,x2:590,y:228,s:1,n:1,c:'tmb',label:`Â${sb('','t')} = Σ (γλ)ˡ δ${sb('','t+l')} · γλ ≈ 0,94`})}
    <!-- ATOR–CRÍTICO -->
    ${D.plate({x:640,y:28,w:300,h:250,label:'ATOR–CRÍTICO',s:2,n:2,hot:[2]})}
    ${D.box({x:656,y:134,w:52,h:40,t:sb('s','t'),m:true,s:2,n:2,badge:false})}
    ${D.edge([[708,154],[735,154]],{s:2,n:2})}
    ${D.layer({id:'pt1',x:746,y:154,count:5,gap:24,r:7,s:2,n:2,badge:false})}
    ${D.layer({id:'pt2',x:806,y:154,count:5,gap:24,r:7,s:2,n:2,badge:false})}
    ${D.layer({id:'pp',x:874,y:96,count:3,gap:20,r:7,s:2,n:2,badge:false,vals:[.3,.85,.2]})}
    ${D.layer({id:'pv',x:874,y:218,count:1,r:9,s:2,n:2,badge:false,vals:[.6]})}
    ${D.dense('pt1','pt2',{s:2,n:2})}
    ${D.dense('pt2','pp',{s:2,n:2})}
    ${D.dense('pt2','pv',{s:2,n:2})}
    ${[.2,.65,.15].map((p,i)=>`<rect class="grx" x="888" y="${76+i*20-4}" width="${(p*48).toFixed(1)}" height="8" rx="2" fill="var(--bc)" fill-opacity=".8" ${D.dat({s:2,n:2,hot:i===1?[2,3]:[2]})}/>`).join('')}
    ${D.txt(904,62,`${sb('π','θ')}(· | s)`,{c:'tx',s:2,n:2,hot:[2]})}
    ${D.txt(874,250,`${sb('V','φ')}(s) = 1,8`,{c:'tx',s:2,n:2,hot:[2]})}
    ${D.txt(776,240,'tronco comum',{c:'t2',s:2,n:2,hot:[2]})}
    <!-- MINILOTE, RAZÃO, CORTE -->
    ${D.edge([[93,278],[93,366]],{s:3,n:3,label:'lote N·T',lx:101,ly:326,la:'start'})}
    ${D.box({x:28,y:366,w:130,h:50,t:'minilote',sub:'M amostras',s:3,n:3})}
    ${D.edge([[158,391],[196,391]],{s:3,n:3})}
    ${D.edge([[860,278],[860,306],[261,306],[261,362]],{s:3,n:3,flow:2,label:`${sb('π','θ')}(a${sb('','t')} | s${sb('','t')})`,lx:560,ly:300})}
    ${D.box({x:196,y:362,w:130,h:58,t:sb('r','t')+'(θ)',sub:`π${sb('','θ')} / π${sb('','θ old')}`,m:true,fs:18,s:3,n:3,badge:false})}
    ${D.edge([[586,278],[586,330]],{s:4,n:4,label:`Â${sb('','t')}`,lx:594,ly:320,la:'start'})}
    ${D.edge([[326,391],[356,391]],{s:4,n:4})}
    ${D.plate({x:356,y:330,w:250,h:160,label:'CORTE · ε = 0,2',s:4,n:4,hot:[4]})}
    ${ax}
    ${D.txt(422,356,'Â > 0',{c:'tmb',s:4,n:4,hot:[4],size:11})}
    ${D.txt(542,356,'Â < 0',{c:'tmb',s:4,n:4,hot:[4],size:11})}
    ${D.curve(pth([[0,0],[1.45,1.45]],lx,ly),{s:4,n:4,c:'dash thin',col:'#9aa7b5'})}
    ${D.curve(pth([[0,0],[.8,-.8]],rx,ry),{s:4,n:4,c:'dash thin',col:'#9aa7b5'})}
    ${D.curve(pth([[0,0],[1.2,1.2],[2,1.2]],lx,ly),{s:4,n:4,hot:[4],w:2.4})}
    ${D.curve(pth([[0,-.8],[.8,-.8],[2,-2]],rx,ry),{s:4,n:4,hot:[4],w:2.4})}
    ${D.txt(lx(1.2),LP.yB+13,'1+ε',{c:'tm',s:4,n:4,size:10})}${D.txt(rx(.8),RP.yB+15,'1−ε',{c:'tm',s:4,n:4,size:10})}
    ${D.txt(LP.x1+8,LP.yB+4,'r',{c:'tx',s:4,n:4,size:12,a:'start'})}${D.txt(RP.x1+8,RP.yT+4,'r',{c:'tx',s:4,n:4,size:12,a:'start'})}
    <g ${D.dat({s:4,n:4})}><circle id="ppoDotA" cx="${lx(1)}" cy="${ly(1)}" r="4.2" fill="var(--bc)" stroke="#fff" stroke-width="1.5"/><circle id="ppoDotB" cx="${rx(1)}" cy="${ry(-1)}" r="4.2" fill="var(--bc)" stroke="#fff" stroke-width="1.5"/></g>
    ${D.edge([[606,410],[620,410]],{s:4,n:4})}
    ${D.op({x:636,y:410,r:16,t:'min',fs:11,s:4,n:4})}
    <!-- OBJETIVO, K ÉPOCAS, ATUALIZAÇÃO -->
    ${D.edge([[652,410],[676,410]],{s:5,n:5})}
    ${D.box({x:676,y:384,w:206,h:52,t:`${sb('L','','CLIP')} − c₁${sb('L','','VF')} + c₂S`,sub:'ator + crítico + entropia',fs:14,s:5,n:5})}
    ${D.edge([[920,278],[920,410],[882,410]],{s:5,n:5,label:`${sb('V','φ')}(s${sb('','t')})`,lx:914,ly:350,la:'end'})}
    ${D.edge([[760,384],[760,278]],{s:5,n:5,grad:true,flow:2,label:'∇θ · Adam',lx:768,ly:346,la:'start'})}
    ${D.edge([[140,416],[140,452],[46,452],[46,416]],{s:5,n:5,label:'K épocas',lx:93,ly:468})}
    ${D.edge([[640,50],[198,50]],{s:6,n:6,dash:true,flow:2,label:`θ${sb('','old')} ← θ depois de K épocas`,lx:420,ly:43})}
    `;
  },
  tick:(t,k,svg)=>{
    if (k===0){
      const cur = Math.floor(t/170)%14;
      for (let i=0;i<4;i++){ const g = svg.querySelector('#ppoRow'+i); if (!g) return; [...g.children].forEach((r,j)=>{ r.style.opacity = j<=cur-i ? 1 : .12; }); }
      svg.__pr = 1;
    } else if (svg.__pr){ svg.__pr = 0; for (let i=0;i<4;i++){ const g = svg.querySelector('#ppoRow'+i); if (g) [...g.children].forEach(r=>r.style.opacity = ''); } }
    if (k===4){
      const r = 1 + .78*Math.sin(t/950), a = svg.querySelector('#ppoDotA'), b = svg.querySelector('#ppoDotB'); if (!a) return;
      a.setAttribute('cx', lx(r).toFixed(1)); a.setAttribute('cy', ly(clipA(r)).toFixed(1));
      b.setAttribute('cx', rx(r).toFixed(1)); b.setAttribute('cy', ry(clipB(r)).toFixed(1));
    }
  },
  steps:[
    {t:'Coleta', d:'$N$ atores × $T$ passos', cap:'A política atual, congelada como π<sub>θold</sub>, joga em N cópias do ambiente em paralelo, T passos cada (no Atari, N = 8 e T = 128). Cada passo guarda estado, ação, recompensa e a probabilidade com que a ação foi escolhida. Diferente do DQN, não há memória de replay: os dados são usados e descartados (aprendizado <i>on-policy</i>).',
      sym:[['N','atores em paralelo'],['T','horizonte de coleta'],['\\pi_{\\theta_{\\text{old}}}','política que coletou os dados']]},
    {t:'Vantagem (GAE)', d:'$\\hat A_t=\\sum_l(\\gamma\\lambda)^l\\delta_{t+l}$', cap:'Quanto a ação foi melhor que o esperado? O erro de diferença temporal δ<sub>t</sub> compara o que aconteceu (r + γV do próximo estado) com o que o crítico previa. A <b>vantagem generalizada</b> (<i>generalized advantage estimation</i>, GAE) soma os δ futuros com pesos (γλ)<sup>l</sup>: λ regula o compromisso entre viés (λ → 0) e variância (λ → 1).',
      sym:[['\\delta_t','erro de diferença temporal'],['\\lambda=0{,}95','parâmetro do GAE'],['\\hat A_t>0','ação melhor que o esperado']], ex:'\\hat A_t=0{,}5+0{,}94\\cdot(-0{,}2)+0{,}94^2\\cdot0{,}3\\approx0{,}58'},
    {t:'Ator–crítico', d:'$\\pi_\\theta(a\\mid s)$ e $V_\\phi(s)$', cap:'Uma rede com <b>tronco comum</b> e duas cabeças: o ator (<i>actor</i>) dá a distribuição de ações π<sub>θ</sub>(a|s), softmax no Atari ou gaussiana em controle contínuo, e o crítico (<i>critic</i>) estima o valor V(s) que alimenta o GAE. No Atari, o tronco é a rede convolucional usada no A3C.',
      sym:[['\\pi_\\theta(a\\mid s)','política (ator)'],['V_\\phi(s)','valor (crítico)']]},
    {t:'Razão', d:'$r_t(\\theta)=\\pi_\\theta/\\pi_{\\theta_{\\text{old}}}$', cap:'Para cada amostra do minilote compara-se a probabilidade da ação na política em treino com a da política que coletou. No início da otimização r<sub>t</sub> = 1. Ponderar a vantagem por r<sub>t</sub> é amostragem por importância: permite aproveitar dados de uma política ligeiramente diferente.',
      sym:[['r_t(\\theta)','razão de probabilidades'],['r_t=1','política inalterada']], ex:'r_t=\\frac{0{,}30}{0{,}25}=1{,}20'},
    {t:'Corte', d:'$\\min\\big(r\\hat A,\\operatorname{clip}(r)\\hat A\\big)$', cap:'O coração do PPO: o objetivo usa o <b>mínimo</b> entre o termo comum r<sub>t</sub>Â<sub>t</sub> e a versão com r<sub>t</sub> cortado em [1 − ε, 1 + ε]. Se a ação foi boa (Â &gt; 0), não adianta aumentar sua probabilidade além de 1 + ε; se foi ruim (Â &lt; 0), não adianta reduzi-la além de 1 − ε. Fora dessa faixa o gradiente zera: uma região de confiança sem a restrição de KL do TRPO.',
      sym:[['\\epsilon=0{,}2','faixa de corte'],['\\operatorname{clip}(r,1-\\epsilon,1+\\epsilon)','r limitado à faixa']], ex:'\\min(1{,}35\\cdot0{,}58,\\;1{,}2\\cdot0{,}58)\\approx0{,}70'},
    {t:'Objetivo e K épocas', d:'$L^{\\text{CLIP}}-c_1L^{\\text{VF}}+c_2S$', cap:'O objetivo final soma a perda do crítico (erro quadrático de V) e um bônus de entropia que mantém a exploração. Como o corte impede passos grandes, o mesmo lote é reutilizado em <b>K épocas</b> de Adam em minilotes (K = 3 no Atari, 10 no MuJoCo), muito mais eficiente que o gradiente de política clássico, que usa cada amostra uma vez.',
      sym:[['c_1,\\,c_2','pesos do crítico e da entropia'],['S[\\pi_\\theta]','entropia da política'],['K','épocas por lote']], ex:'\\text{Atari: }c_1=1,\\;c_2=0{,}01,\\;K=3'},
    {t:'Nova política', d:'$\\theta_{\\text{old}}\\leftarrow\\theta$', cap:'Depois das K épocas, a política otimizada vira a nova π<sub>θold</sub> e volta a coletar: coleta → vantagem → K épocas → atualização. Simples de implementar e pouco sensível a hiperparâmetros, o PPO virou padrão em controle contínuo, jogos e no ajuste de modelos de linguagem com feedback humano (RLHF, como no InstructGPT).',
      sym:[['\\theta_{\\text{old}}','política de coleta'],['\\text{RLHF}','reforço com feedback humano']], ms:5000}
  ],
  fm:[
    {n:0, tex:'a_t\\sim\\pi_{\\theta_{\\text{old}}}(\\cdot\\mid s_t),\\quad t=1,\\dots,T\\;\\text{ em }N\\text{ atores}', lbl:'coleta com a política antiga'},
    {n:1, tex:'\\delta_t=r_t+\\gamma V_\\phi(s_{t+1})-V_\\phi(s_t)', lbl:'erro de diferença temporal do crítico'},
    {n:1, tex:'\\hat A_t=\\sum_{l=0}^{T-t-1}(\\gamma\\lambda)^l\\,\\delta_{t+l}', lbl:'vantagem generalizada (GAE)'},
    {n:2, tex:'\\pi_\\theta(a\\mid s)=\\operatorname{softmax}\\big(f_\\theta(s)\\big)_a,\\qquad V_\\phi(s)=g_\\phi(s)', lbl:'duas cabeças sobre um tronco comum'},
    {n:3, tex:'r_t(\\theta)=\\frac{\\pi_\\theta(a_t\\mid s_t)}{\\pi_{\\theta_{\\text{old}}}(a_t\\mid s_t)}', lbl:'razão de probabilidades (r = 1 no início)'},
    {n:4, tex:'L^{\\text{CLIP}}(\\theta)=\\hat{\\mathbb{E}}_t\\Big[\\min\\big(r_t\\hat A_t,\\;\\operatorname{clip}(r_t,1-\\epsilon,1+\\epsilon)\\,\\hat A_t\\big)\\Big]', lbl:'objetivo substituto recortado', hot:[4,5]},
    {n:5, tex:'L_t^{\\text{CLIP+VF+S}}=\\hat{\\mathbb{E}}_t\\big[L_t^{\\text{CLIP}}-c_1\\big(V_\\phi(s_t)-V_t^{\\text{targ}}\\big)^2+c_2\\,S[\\pi_\\theta](s_t)\\big]', lbl:'ator + crítico + bônus de entropia, maximizado por K épocas'},
    {n:6, tex:'\\theta_{\\text{old}}\\leftarrow\\theta', lbl:'a política otimizada passa a coletar'}
  ],
  charts:[
    {name:'Objetivo recortado (Fig. 1)', prov:'calc', note:'Um termo de L<sup>CLIP</sup> em função da razão r, para vantagem positiva e negativa, com ε = 0,2: a mesma figura do artigo (Fig. 1), calculada pela fórmula. A faixa cinza é onde o gradiente zera; o ponto rosa é o início da otimização (r = 1). Passe o mouse para ler os valores.',
      fn: api => {
        const {ctx, W} = api, e = .2, half = Math.round(W/2);
        const FA = api.frame({l:34, r:W-half+8, t:24, b:34, xmin:0, xmax:2, ymin:0, ymax:1.6, xt:[0,1,1.2,2], yt:[0,.5,1,1.5], xf:v=>v===1.2?'1+ε':String(v), yf:v=>api.nf(v,1), xl:'r', yaxis:true});
        const FB = api.frame({l:half+30, r:10, t:24, b:34, xmin:0, xmax:2, ymin:-2.1, ymax:.2, xt:[0,.8,1,2], yt:[-2,-1.5,-1,-.5,0], xf:v=>v===.8?'1−ε':String(v), yf:v=>api.nf(v,1).replace('-','−'), xl:'r', yaxis:true});
        const rs = Array.from({length:201},(_,i)=>i/100);
        const A = {F:FA, s:1, clip:rs.map(r=>[r, Math.min(r, Math.min(Math.max(r,1-e),1+e))]), raw:rs.filter(r=>r<=1.55).map(r=>[r, r]), flat:[1+e, 2], t:'Â > 0'};
        const B = {F:FB, s:-1, clip:rs.map(r=>[r, Math.min(-r, -Math.min(Math.max(r,1-e),1+e))]), raw:rs.map(r=>[r, -r]), flat:[0, 1-e], t:'Â < 0'};
        api.legend([{name:'Lᶜˡⁱᵖ (com corte)', col:DL.SER[0], type:'ln'},{name:'r·Â (sem corte)', col:DL.SER[1], type:'dash'},{name:'r = 1 (início)', col:DL.SER[4], type:'dt'}]);
        api.table(['r','Lᶜˡⁱᵖ (Â = +1)','Lᶜˡⁱᵖ (Â = −1)','r·Â (Â = +1)'], rs.filter((_,i)=>i%10===0).map(r=>[api.nf(r,1), api.nf(Math.min(r,Math.min(Math.max(r,.8),1.2)),2), api.nf(Math.min(-r,-Math.min(Math.max(r,.8),1.2)),2), api.nf(r,2)]));
        const t0 = api.now(); let hv = null;
        function draw(){
          const t = (api.now()-t0)/1600, p = api.STILL?1:api.easeIO(t); api.clear();
          [A,B].forEach(P=>{
            const F = P.F; ctx.save(); ctx.fillStyle = '#8a96a3'; ctx.globalAlpha = .1*p; ctx.fillRect(F.X(P.flat[0]), F.y0, F.X(P.flat[1])-F.X(P.flat[0]), F.y1-F.y0); ctx.restore();
            F.draw();
            api.text(P.t, (F.x0+F.x1)/2, 13, {align:'center', size:11.5, weight:700, col:DL.TOK.t1});
            api.line(F, P.raw, {col:DL.SER[1], dash:[5,4], w:1.8, prog:p});
            api.line(F, P.clip, {col:DL.SER[0], w:2.4, prog:p});
            if (p>=1) api.dot(F.X(1), F.Y(P.s), 4.5, DL.SER[4]);
            if (hv && hv.P===P){ const r = hv.r, v = P.clip[Math.round(r*100)][1]; ctx.save(); ctx.strokeStyle = '#9aa7b5'; ctx.beginPath(); ctx.moveTo(Math.round(F.X(r))+.5, F.y0); ctx.lineTo(Math.round(F.X(r))+.5, F.y1); ctx.stroke(); ctx.restore(); api.dot(F.X(r), F.Y(v), 4, DL.SER[0]); }
          });
          return t<1.1;
        }
        api.loop(draw);
        api.hover((x,y)=>{
          const P = x==null ? null : (x<half ? A : B);
          if (!P || x<P.F.x0 || x>P.F.x1){ hv = null; draw(); api.untip(); return; }
          const r = Math.max(0, Math.min(2, Math.round(P.F.IX(x)*100)/100)); hv = {P, r}; draw();
          const cr = Math.min(Math.max(r,.8),1.2);
          api.tip(`<b>${P.t} · r = ${api.nf(r,2)}</b><br>r·Â = ${api.nf(r*P.s,2)}<br>clip(r)·Â = ${api.nf(cr*P.s,2)}<br>L<sup>CLIP</sup> = mín = ${api.nf(Math.min(r*P.s, cr*P.s),2)}${(P.s>0&&r>1.2)||(P.s<0&&r<.8)?'<br><i>gradiente zero (cortado)</i>':''}`, x, y);
        });
        return {};
      }},
    {name:'Pesos do GAE', prov:'calc', note:`Peso (γλ)<sup>l</sup> que o GAE dá ao erro δ<sub>t+l</sub>, com γ = 0,99. λ = 0 usa só o próximo passo (TD, baixa variância e mais viés); λ = 1 soma todo o futuro (Monte Carlo, sem viés e alta variância). Com λ = 0,95, o valor do artigo, o peso cai à metade em ${DL.util.nf(Math.log(.5)/Math.log(.99*.95),0)} passos.`,
      fn: api => {
        const L = Array.from({length:61},(_,l)=>l), lam = [[0,'λ = 0 (TD)'],[.5,'λ = 0,5'],[.9,'λ = 0,9'],[.95,'λ = 0,95 (PPO)'],[1,'λ = 1 (Monte Carlo)']];
        return DL.C.lines({xmin:0, xmax:60, ymin:0, ymax:1.05, xl:'distância l (passos à frente)', yl:'peso (γλ)ˡ', xt:[0,10,20,30,40,50,60], yt:[0,.25,.5,.75,1], tf:v=>api.nf(v,3), dur:2000,
          series:lam.map((q,i)=>({name:q[1], pts:L.map(l=>[l, l===0?1:Math.pow(.99*q[0], l)]), col:DL.SER[i], w:i===3?2.8:2}))})(api);
      }},
    {name:'Variantes (Tabela 1)', prov:'paper', note:'Escore médio normalizado (0 = política aleatória, 1 = melhor resultado) em 7 tarefas de robótica simulada no MuJoCo, 1 milhão de passos, 3 sementes cada: Tabela 1 de Schulman et al. (2017). O corte com ε = 0,2 venceu as penalidades de KL; sem nenhuma restrição o treino desanda (escore negativo, por causa do Half Cheetah).',
      fn: api => {
        const {ctx, W} = api;
        const R = [['Sem corte nem penalidade',-.39,3],['Corte, ε = 0,1',.76,0],['Corte, ε = 0,2',.82,0],['Corte, ε = 0,3',.70,0],['KL adaptativa, d = 0,003',.68,1],['KL adaptativa, d = 0,01',.74,1],['KL adaptativa, d = 0,03',.71,1],['KL fixa, β = 0,3',.62,2],['KL fixa, β = 1',.71,2],['KL fixa, β = 3',.72,2],['KL fixa, β = 10',.69,2]];
        const GN = ['corte (PPO)','penalidade KL adaptativa','penalidade KL fixa','sem restrição'], GC = [DL.SER[0], DL.SER[1], DL.SER[2], DL.SER[5]];
        api.font(11,600); const lw = Math.max(...R.map(r=>ctx.measureText(r[0]).width))+12;
        const F = api.frame({l:lw, r:36, t:6, b:32, xmin:-.5, xmax:1, ymin:0, ymax:1, yticks:false, grid:false, xgrid:true, xt:[-.5,0,.5,1], xf:v=>api.nf(v,1).replace('-','−'), xl:'escore médio normalizado'});
        api.legend(GN.map((n,i)=>({name:n, col:GC[i]})));
        api.table(['Variante','Escore normalizado'], R.map(r=>[r[0], api.nf(r[1],2)]));
        const band = (F.y1-F.y0)/R.length, th = Math.min(13, band*.7), t0 = api.now(); let hov = null;
        function draw(){
          const t = (api.now()-t0)/1400; api.clear(); F.draw();
          ctx.save(); ctx.strokeStyle = DL.TOK.t2; ctx.beginPath(); ctx.moveTo(Math.round(F.X(0))+.5, F.y0); ctx.lineTo(Math.round(F.X(0))+.5, F.y1); ctx.stroke(); ctx.restore();
          R.forEach((r,i)=>{
            const p = api.STILL?1:api.ease((t-i*.05)*1.4), cy = F.y0+band*i+band/2, v = r[1]*p, x0 = F.X(0), x1 = F.X(v);
            api.text(r[0], F.x0-8, cy+4, {align:'right', size:11, col:(hov===i||i===2)?DL.TOK.t1:DL.TOK.t2, weight:(hov===i||i===2)?700:500});
            ctx.globalAlpha = hov!=null&&hov!==i?.45:1;
            if (v>=0) api.rbar(x0, cy-th/2, x1-x0, th, GC[r[2]], true);
            else { ctx.save(); ctx.translate(2*x0, 0); ctx.scale(-1, 1); api.rbar(x0, cy-th/2, x0-x1, th, GC[r[2]], true); ctx.restore(); }
            ctx.globalAlpha = 1;
            api.text(api.nf(v,2).replace('-','−'), v>=0?x1+5:x1-5, cy+4, {size:10.5, col:DL.TOK.t1, weight:600, align:v>=0?'left':'right'});
          });
          return t<2;
        }
        api.loop(draw);
        api.hover((x,y)=>{ const i = x==null?-1:Math.floor((y-F.y0)/band); hov = i>=0&&i<R.length ? i : null; draw(); if (hov!=null) api.tip(`<b>${DL.esc(R[hov][0])}</b><br>${GN[R[hov][2]]}<br>escore: ${api.nf(R[hov][1],2).replace('-','−')}`, x, y); else api.untip(); });
        return {};
      }}
  ],
  cards:{
    oque:'Algoritmo ator–crítico de gradiente de política que maximiza um <b>objetivo substituto recortado</b>: a razão π<sub>θ</sub>/π<sub>θold</sub> é limitada a [1 − ε, 1 + ε], o que permite várias épocas de otimização sobre o mesmo lote.',
    intuicao:'Melhore a política, mas não demais de uma vez: se uma ação já ficou ε mais provável (ou menos provável) do que antes, o objetivo para de recompensar o exagero. É a região de confiança do TRPO trocada por um corte simples.',
    quando:'Controle contínuo (robótica, locomoção), jogos com ações discretas, otimização de sistemas e alinhamento de modelos de linguagem por RLHF. Bom padrão quando se quer estabilidade sem ajuste fino.',
    limite:'On-policy: descarta a experiência depois de usá-la, por isso exige muitas interações com o ambiente. Sensível a detalhes de implementação (normalização de vantagens, corte do valor, taxa de aprendizado) e a recompensas mal especificadas.',
    custo:'Barato por atualização: K épocas sobre N·T amostras (Atari: 8 × 128 = 1 024 por lote, K = 3). O gargalo costuma ser a simulação do ambiente, paralelizada nos N atores.'
  },
  refs:[
    {k:'paper', t:'Schulman, J.; Wolski, F.; Dhariwal, P.; Radford, A.; Klimov, O. (2017). Proximal policy optimization algorithms. arXiv:1707.06347.', u:'https://arxiv.org/abs/1707.06347'},
    {k:'paper', t:'Schulman, J.; Moritz, P.; Levine, S.; Jordan, M.; Abbeel, P. (2016). High-dimensional continuous control using generalized advantage estimation. ICLR. arXiv:1506.02438.', u:'https://arxiv.org/abs/1506.02438'},
    {k:'paper', t:'Schulman, J.; Levine, S.; Moritz, P.; Jordan, M. I.; Abbeel, P. (2015). Trust region policy optimization. ICML. arXiv:1502.05477.', u:'https://arxiv.org/abs/1502.05477'},
    {k:'paper', t:'Williams, R. J. (1992). Simple statistical gradient-following algorithms for connectionist reinforcement learning. Machine Learning, 8(3–4), 229–256.', u:'https://doi.org/10.1007/BF00992696'},
    {k:'paper', t:'Mnih, V. et al. (2016). Asynchronous methods for deep reinforcement learning (A3C). ICML. arXiv:1602.01783.', u:'https://arxiv.org/abs/1602.01783'},
    {k:'paper', t:'Ouyang, L. et al. (2022). Training language models to follow instructions with human feedback (InstructGPT). NeurIPS. arXiv:2203.02155.', u:'https://arxiv.org/abs/2203.02155'}
  ],
  books:[['sutton','Cap. 13 — Policy Gradient Methods'],['prince','Cap. 19 — Reinforcement learning'],['geron','Cap. 18 — Reinforcement Learning']]
});
})();
