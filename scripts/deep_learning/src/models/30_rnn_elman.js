/* RNN simples (Elman, 1990) + BPTT (Werbos, 1990) + gradiente que desaparece (Bengio et al., 1994; Pascanu et al., 2013).
   Gráficos: treino ao vivo da tarefa de letras de Elman (ba/dii/guuu) e normas do gradiente por distância. */
(function(){
const CX = [340,480,620,760,900];              /* colunas da rede desenrolada (t = 1..5) */
const BAR0 = 356, BARH = 50;                      /* base e altura máxima das barras ‖∂L₅/∂hₖ‖ */
/* sem data-rev: a seta já aponta para trás, então as partículas seguem a seta */
const back = (D, pts, o) => D.edge(pts, Object.assign({grad:true}, o)).replace(' data-rev="1"', '');

DL.model({
  id:'rnn', name:'RNN (Elman)', full:'Finding Structure in Time — rede recorrente simples', year:1990,
  authors:'Jeffrey L. Elman', venue:'Cognitive Science 14(2)',
  fam:'rnn', tipo:'sup', apps:['nlp','ts'], parent:'mlp',
  summary:'Um laço transforma a rede comum numa máquina com memória: o estado oculto de cada passo volta como entrada do passo seguinte. Desenrolada no tempo, vira uma rede profunda de pesos compartilhados, treinada por retropropagação através do tempo, e é aí que aparece o gradiente que desaparece.',
  diaTitle:'forma dobrada e rede desenrolada (BPTT)',
  vb:'0 0 960 480',
  legend:['box','edge','grad'],
  diagram: D => {
    const sb = D.sb;
    let unr = '';
    CX.forEach((cx,i)=>{
      const t = String(i+1);
      unr += D.box({x:cx-35,y:124,w:70,h:34,t:sb('ŷ',t),m:true,fs:17,s:3,n:3,badge:false});
      unr += D.edge([[cx,124],[cx,84]],{s:3,n:3,flow:false});
      unr += D.edge([[cx,232],[cx,158]],{s:3,n:3,label:'V',lx:cx-7,ly:200,la:'end'});
      unr += D.box({x:cx-36,y:232,w:72,h:46,t:sb('h',t),m:true,s:3,n:3,badge:false,c:i===4?'dark':''});
      unr += D.edge([[cx,384],[cx,278]],{s:3,n:3,label:'U',lx:cx-7,ly:336,la:'end'});
      unr += D.box({x:cx-35,y:384,w:70,h:34,t:sb('x',t),m:true,fs:17,s:3,n:3,badge:false});
      unr += D.txt(cx,434,'t = '+t,{c:'tk',s:3,n:3});
      if (i<4) unr += D.edge([[cx+36,246],[cx+104,246]],{s:3,n:3,label:'W',lx:cx+70,ly:240});
      /* BPTT: perda → saída → estado, e estado → estado anterior */
      unr += back(D,[[cx+18,84],[cx+18,124]],{s:4,n:4,hot:[4]});
      unr += back(D,[[cx+18,158],[cx+18,232]],{s:4,n:4,hot:[4]});
      if (i<4) unr += back(D,[[cx+104,266],[cx+36,266]],{s:4,n:4,hot:[4,5],flow:2});
      /* barras do tamanho do gradiente que chega a h_k vindo de L₅ */
      const v = Math.pow(.55, 4-i), bh = BARH*v;
      unr += `<g ${D.dat({s:5,n:5})}><rect id="rnnB${i}" x="${cx+10}" y="${(BAR0-bh).toFixed(1)}" width="16" height="${bh.toFixed(1)}" rx="2" fill="var(--bc)" fill-opacity=".85"/><line x1="${cx+6}" y1="${BAR0}" x2="${cx+30}" y2="${BAR0}" stroke="#9aa7b5" stroke-width="1"/><text id="rnnV${i}" class="tm" x="${cx+18}" y="${BAR0+13}" text-anchor="middle" style="font-size:10px">${DL.util.nf(v,2)}</text></g>`;
    });
    return `
    <!-- forma dobrada (Elman) -->
    ${D.plate({x:18,y:34,w:236,h:430,label:'FORMA DOBRADA (ELMAN)',s:0,n:0,hot:[0,1,2]})}
    ${D.box({x:70,y:64,w:100,h:42,t:sb('ŷ','t'),sub:'saída · softmax',s:2,n:2,m:true})}
    ${D.edge([[120,200],[120,106]],{s:2,n:2,label:'V',lx:130,ly:158,la:'start'})}
    ${D.box({x:50,y:200,w:140,h:52,t:sb('h','t'),sub:'ocultas · tanh',s:0,n:1,m:true})}
    ${D.edge([[74,356],[74,252]],{s:1,n:1,label:'U',lx:64,ly:308,la:'end'})}
    ${D.edge([[166,356],[166,252]],{s:1,n:1,label:'W',lx:176,ly:308,la:'start'})}
    ${D.box({x:34,y:356,w:80,h:44,t:sb('x','t'),sub:'entrada',s:0,n:0,m:true})}
    ${D.box({x:136,y:356,w:100,h:44,t:sb('h','t−1'),sub:'contexto',s:0,n:0,m:true,c:'gold'})}
    ${D.edge([[190,226],[222,226],[222,356]],{s:0,n:0,dash:true,hot:[0]})}
    <g transform="rotate(90 240 292)">${D.txt(240,292,'cópia · peso 1',{c:'t2',s:0,n:0,hot:[0],size:10.5})}</g>
    ${D.txt(136,432,'x ∈ ℝᵈ · h ∈ ℝʰ · ŷ ∈ ℝᵏ',{c:'tm',s:0,n:0,size:10.5})}
    ${D.txt(136,450,'mesmos pesos a cada passo',{c:'t2',s:1,n:1,size:10.5,hot:[1]})}
    ${D.op({x:263,y:250,r:11,t:'=',s:3,n:3})}
    <!-- desenrolada no tempo -->
    ${D.plate({x:272,y:34,w:674,h:430,label:'DESENROLADA NO TEMPO · PESOS COMPARTILHADOS',s:3,n:3,hot:[3,4,5]})}
    ${D.box({x:304,y:50,w:632,h:34,t:'L = L₁ + L₂ + L₃ + L₄ + L₅',sub:'perda da sequência',fs:13.5,s:3,n:3,hot:[3,4]})}
    ${D.edge([[286,246],[304,246]],{s:3,n:3,flow:false})}
    ${D.txt(290,236,'h₀',{c:'tx',s:3,n:3,size:13,a:'start'})}
    ${unr}
    <g ${D.dat({s:4,n:4,hot:[4,5]})}><circle id="rnnPulse" cx="${CX[4]}" cy="266" r="7" fill="var(--bc)" stroke="#fff" stroke-width="2" style="filter:drop-shadow(0 0 5px var(--bc))"/></g>
    ${D.txt(290,456,'U, W, V idênticos em todas as colunas',{c:'t2',a:'start',s:3,n:3,hot:[3],size:10.5})}
    <text id="rnnMode" class="tmb lbl" x="930" y="456" text-anchor="end" ${D.dat({s:5,n:5},[5])} style="--bc:${D.hue(5)};font-size:11.5px">‖∂L₅/∂hₖ‖ cai ×0,55 por passo → desaparece</text>
    `;
  },
  tick:(t,k,svg)=>{
    const P = svg.querySelector('#rnnPulse'); if (!P || k<4) return;
    const cyc = 3600, ph = (t%cyc)/cyc, mode = (k===5 && Math.floor(t/cyc)%2===1) ? 1 : 0;
    const f = k===4 ? 1 : (mode ? 1.45 : .55);
    const pos = Math.min(1, ph/.82)*4;                     /* colunas percorridas para trás */
    const r = Math.max(1.4, Math.min(16, 7*Math.pow(f, pos)));
    P.setAttribute('cx', (CX[4]-pos*140).toFixed(1)); P.setAttribute('r', r.toFixed(2));
    P.style.opacity = ph>.9 ? '0' : '1';
    if (k!==5) return;
    const vmax = mode ? Math.pow(1.45,4) : 1;
    for (let i=0;i<5;i++){
      const v = Math.pow(f, 4-i), bh = BARH*v/vmax, b = svg.querySelector('#rnnB'+i), tx = svg.querySelector('#rnnV'+i);
      if (b){ b.setAttribute('y', (BAR0-bh).toFixed(1)); b.setAttribute('height', bh.toFixed(1)); }
      if (tx) tx.textContent = DL.util.nf(v, 2);
    }
    const m = svg.querySelector('#rnnMode');
    if (m) m.textContent = mode ? '‖∂L₅/∂hₖ‖ cresce ×1,45 por passo → explode' : '‖∂L₅/∂hₖ‖ cai ×0,55 por passo → desaparece';
  },
  steps:[
    {t:'Entrada e contexto', d:'$x_t$ e $h_{t-1}$', cap:'Elman acrescenta à rede comum uma camada de <b>unidades de contexto</b>: a cada passo o estado oculto é copiado (peso fixo 1) e volta como entrada no passo seguinte, ao lado da entrada <b>x<sub>t</sub></b>. Essa cópia é toda a memória da rede: o passado resumido num vetor de tamanho fixo.',
      sym:[['x_t','entrada do passo t'],['h_{t-1}','contexto: estado anterior'],['h_0=0','estado inicial']]},
    {t:'Estado oculto', d:'$h_t=\\tanh(Wh_{t-1}+Ux_t+b)$', cap:'O novo estado combina a entrada (pesos <b>U</b>) com a memória (pesos recorrentes <b>W</b>) e passa pela tanh. A mesma fórmula, com as mesmas matrizes, roda em todos os passos: a rede é uma <b>função de transição</b> aplicada repetidamente a uma sequência de qualquer comprimento.',
      sym:[['U','entrada → oculta'],['W','oculta → oculta (recorrência)'],['\\tanh','comprime em (−1, 1)']], ex:'h_t=\\tanh(0{,}9\\cdot0{,}5+1{,}2\\cdot0{,}3)=\\tanh(0{,}81)\\approx0{,}67'},
    {t:'Saída e perda', d:'$\\hat y_t=\\mathrm{softmax}(Vh_t+c)$', cap:'A saída lê o estado (pesos <b>V</b>) e a softmax dá a distribuição do próximo símbolo. Era exatamente a tarefa de Elman: prever o próximo elemento da sequência. A perda de cada passo é a entropia cruzada com o símbolo que de fato veio.',
      sym:[['V','oculta → saída'],['\\hat y_t','distribuição prevista'],['L_t','entropia cruzada do passo']], ex:'L_t=-\\log 0{,}62\\approx0{,}48'},
    {t:'Desenrolar', d:'$L=\\sum_t L_t$', cap:'Desenrolar no tempo transforma a rede recorrente numa rede profunda comum, uma camada por passo, com <b>pesos compartilhados</b>: U, W e V são as mesmas matrizes em todas as colunas. A perda da sequência é a soma das perdas de cada passo.',
      sym:[['T','comprimento da sequência'],['\\theta=\\{U,W,V\\}','parâmetros compartilhados']]},
    {t:'BPTT', d:'gradientes voltam no tempo', cap:'<b>Retropropagação através do tempo</b> (BPTT, Werbos 1990): o erro de cada L<sub>t</sub> desce até h<sub>t</sub> e depois viaja para trás pela cadeia h<sub>t</sub> → h<sub>t−1</sub> → …, multiplicado a cada passo pelo jacobiano Wᵀ·diag(tanh′). Como os pesos são compartilhados, as contribuições de todos os passos se somam no gradiente de W.',
      sym:[['\\partial^{+}h_k/\\partial W','derivada “imediata” no passo k'],['a_i=Wh_{i-1}+Ux_i+b','pré-ativação']]},
    {t:'Gradiente que some', d:'$\\prod W^{\\top}\\mathrm{diag}(\\tanh\')$', cap:'O produto de t − k jacobianos se comporta como uma potência: com norma menor que 1 por passo, a contribuição de passos distantes cai exponencialmente (<b>gradiente que desaparece</b>); se o maior autovalor de W passa de 1/γ, ela pode crescer sem limite (<b>explosão</b>). Bengio, Simard e Frasconi (1994) e Pascanu, Mikolov e Bengio (2013) formalizaram o problema; as respostas foram as portas (LSTM, GRU) e o recorte da norma do gradiente.',
      sym:[['\\gamma','limite de |tanh′| (= 1)'],['\\lambda_1','maior autovalor de W, em módulo']], ex:'0{,}55^{20}\\approx6{,}4\\times10^{-6}', ms:7200}
  ],
  fm:[
    {n:0, tex:'c_t=h_{t-1}\\quad(\\text{unidades de contexto: cópia com peso }1)', lbl:'a memória de Elman é a cópia do estado anterior'},
    {n:1, tex:'h_t=\\tanh\\!\\big(W\\,h_{t-1}+U\\,x_t+b\\big)', lbl:'estado oculto: entrada nova + memória', hot:[1,3]},
    {n:2, tex:'\\hat y_t=\\operatorname{softmax}\\!\\big(V\\,h_t+c\\big),\\qquad L_t=-\\log\\hat y_t[y_t]', lbl:'previsão e perda em cada passo'},
    {n:3, tex:'L=\\sum_{t=1}^{T}L_t,\\qquad \\theta=\\{U,W,V,b,c\\}\\ \\text{iguais em todo }t', lbl:'perda total da sequência desenrolada'},
    {n:4, tex:'\\nabla_{W}L=\\sum_{t}\\sum_{k\\le t}\\frac{\\partial L_t}{\\partial h_t}\\frac{\\partial h_t}{\\partial h_k}\\frac{\\partial^{+}h_k}{\\partial W}', lbl:'BPTT: cada perda volta por todos os passos anteriores (Pascanu et al., eq. 3–4)', hot:[4,5]},
    {n:4, tex:'\\frac{\\partial L_t}{\\partial h_k}=\\Big[\\prod_{i=k+1}^{t}W^{\\top}\\operatorname{diag}\\big(\\tanh\'(a_i)\\big)\\Big]\\frac{\\partial L_t}{\\partial h_t}', lbl:'produto de t − k jacobianos, um por passo', hot:[4,5]},
    {n:5, tex:'\\Big\\|\\frac{\\partial L_t}{\\partial h_k}\\Big\\|\\le\\big(\\gamma\\,\\|W\\|\\big)^{t-k}\\,\\Big\\|\\frac{\\partial L_t}{\\partial h_t}\\Big\\|', lbl:'γ = máx |tanh′| = 1. Norma < 1 por passo: decaimento exponencial; λ₁ > 1/γ é necessário para explodir'}
  ],
  charts:[
    {name:'Prever a próxima letra', prov:'calc', note:'Treino <b>ao vivo</b> no navegador da tarefa de Elman (1990): consoantes sorteadas viram sílabas <b>b → ba, d → dii, g → guuu</b> e a rede (one-hot 6 → 12 tanh → 6 softmax, BPTT truncado em 20 passos, Adam) aprende a prever a letra seguinte. Barras: erro (−log p) em cada posição do trecho de teste; faixa de baixo: o estado oculto. Depois do treino o erro só fica alto onde a próxima letra é uma consoante, imprevisível por construção (≈ log 3 = 1,10).',
      fn: api => {
        const {ctx, W, H} = api, r = api.rng(3), LET = 'bdgaiu', SY = {b:'ba', d:'dii', g:'guuu'};
        let s = ''; while (s.length < 3000) s += SY['bdg'[Math.floor(r()*3)]];
        const X = [...s].map(c=>LET.indexOf(c));
        const TEST = 'diibaguuubadiiguuudiibag', NT = TEST.length-1;
        const Hn = 12, V = 6, Tc = 20, MAX = 700, g = ()=>api.gauss(r);
        const P = {Wx:Float64Array.from({length:Hn*V},()=>g()*.5), Wh:Float64Array.from({length:Hn*Hn},()=>g()/Math.sqrt(Hn)), bh:new Float64Array(Hn), Wo:Float64Array.from({length:V*Hn},()=>g()/Math.sqrt(Hn)), bo:new Float64Array(V)};
        const K = Object.keys(P), M1 = {}, M2 = {}; K.forEach(k=>{ M1[k] = new Float64Array(P[k].length); M2[k] = new Float64Array(P[k].length); });
        const stepH = (h, x)=>{ const o = new Float64Array(Hn); for (let i=0;i<Hn;i++){ let a = P.Wx[i*V+x]+P.bh[i]; for (let j=0;j<Hn;j++) a += P.Wh[i*Hn+j]*h[j]; o[i] = Math.tanh(a); } return o; };
        const outP = h=>{ const z = new Float64Array(V); let m = -1e9; for (let v=0;v<V;v++){ let a = P.bo[v]; for (let i=0;i<Hn;i++) a += P.Wo[v*Hn+i]*h[i]; z[v] = a; if (a>m) m = a; } let su = 0; for (let v=0;v<V;v++){ z[v] = Math.exp(z[v]-m); su += z[v]; } for (let v=0;v<V;v++) z[v] /= su; return z; };
        let h0 = new Float64Array(Hn), pos = 0, it = 0, lossAvg = null;
        function chunk(){
          if (pos+Tc+1 >= X.length){ pos = 0; h0 = new Float64Array(Hn); }
          const hs = [h0], ps = []; let loss = 0;
          for (let t=0;t<Tc;t++){ const hn = stepH(hs[t], X[pos+t]); hs.push(hn); const p = outP(hn); ps.push(p); loss -= Math.log(p[X[pos+t+1]]+1e-12); }
          const G = {}; K.forEach(k=>G[k] = new Float64Array(P[k].length));
          let dhn = new Float64Array(Hn);
          for (let t=Tc-1;t>=0;t--){
            const p = ps[t], y = X[pos+t+1], h = hs[t+1], hp = hs[t], x = X[pos+t];
            const dh = Float64Array.from(dhn);
            for (let v=0;v<V;v++){ const dz = p[v]-(v===y?1:0); G.bo[v] += dz; for (let i=0;i<Hn;i++){ G.Wo[v*Hn+i] += dz*h[i]; dh[i] += P.Wo[v*Hn+i]*dz; } }
            dhn = new Float64Array(Hn);
            for (let i=0;i<Hn;i++){ const da = dh[i]*(1-h[i]*h[i]); G.Wx[i*V+x] += da; G.bh[i] += da; for (let j=0;j<Hn;j++){ G.Wh[i*Hn+j] += da*hp[j]; dhn[j] += P.Wh[i*Hn+j]*da; } }
          }
          it++;
          const c1 = 1-Math.pow(.9,it), c2 = 1-Math.pow(.999,it);
          K.forEach(k=>{ const p = P[k], gg = G[k], m = M1[k], v2 = M2[k]; for (let q=0;q<p.length;q++){ const gq = gg[q]/Tc; m[q] = .9*m[q]+.1*gq; v2[q] = .999*v2[q]+.001*gq*gq; p[q] -= .01*(m[q]/c1)/(Math.sqrt(v2[q]/c2)+1e-8); } });
          h0 = hs[Tc]; pos += Tc; lossAvg = lossAvg==null ? loss/Tc : .95*lossAvg+.05*loss/Tc;
        }
        let EV = null;
        function evalTest(){ let h = new Float64Array(Hn); const E = [], Hs = [], Ps = []; for (let t=0;t<NT;t++){ h = stepH(h, LET.indexOf(TEST[t])); const p = outP(h); Ps.push(p); Hs.push(h); E.push(-Math.log(p[LET.indexOf(TEST[t+1])]+1e-12)); } EV = {E, Hs, Ps}; }
        evalTest();
        const hm = Math.min(66, H*.27), F = api.frame({l:34, r:8, t:30, b:hm+30, xmin:0, xmax:NT, ymin:0, ymax:2.5, xticks:false, yt:[0,.5,1,1.5,2,2.5], yf:v=>api.nf(v,1), yl:'erro'});
        const bw = (F.x1-F.x0)/NT;
        api.legend([{name:'próxima letra é consoante', col:DL.SER[1], type:'dt'},{name:'próxima letra é vogal', col:DL.SER[0], type:'dt'},{name:'estado oculto (12 unidades)', col:DL.SER[3], type:'dt'}]);
        let hov = -1;
        function draw(){
          api.clear(); F.draw();
          const yl = F.Y(Math.log(3)); ctx.save(); ctx.strokeStyle = '#8a96a3'; ctx.setLineDash([4,3]); ctx.beginPath(); ctx.moveTo(F.x0, yl); ctx.lineTo(F.x1, yl); ctx.stroke(); ctx.restore();
          for (let t=0;t<NT;t++){
            const nx = TEST[t+1], cons = 'bdg'.includes(nx), v = Math.min(2.5, EV.E[t]);
            const x = F.x0+t*bw+bw*.18, w = bw*.64, y = F.Y(v);
            ctx.globalAlpha = hov>=0 && hov!==t ? .45 : 1; api.rbar(x, y, w, F.y1-y, cons?DL.SER[1]:DL.SER[0], false); ctx.globalAlpha = 1;
            api.text(TEST[t], x+w/2, F.y1+12, {size:11, col:hov===t?DL.TOK.t1:DL.TOK.t2, weight:hov===t?700:600, align:'center', mono:true});
          }
          api.font(10, 600); const lw3 = ctx.measureText('log 3').width; ctx.fillStyle = 'rgba(255,255,255,.88)'; ctx.fillRect(F.x1-lw3-6, yl-14, lw3+6, 12); api.text('log 3', F.x1-2, yl-4, {size:10, col:DL.TOK.t2, align:'right', weight:600});
          const hy0 = F.y1+20, ch = (hm-4)/Hn;
          for (let t=0;t<NT;t++) for (let i=0;i<Hn;i++){ const v = EV.Hs[t][i]; ctx.fillStyle = v>=0 ? DL.SER[3] : DL.SER[2]; ctx.globalAlpha = .08+.85*Math.min(1,Math.abs(v)); ctx.fillRect(F.x0+t*bw+.5, hy0+i*ch, bw-1, ch-.6); }
          ctx.globalAlpha = 1;
          api.text('h', F.x0-8, hy0+hm/2, {size:11, col:DL.TOK.t2, weight:700, align:'right'});
          if (hov>=0){ ctx.strokeStyle = DL.TOK.t1; ctx.lineWidth = 1.2; ctx.strokeRect(F.x0+hov*bw+.5, hy0-1, bw-1, hm-2); }
          api.text(it<MAX ? `treinando… passo ${it} de ${MAX}` : `treinado · ${MAX} trechos de ${Tc} letras`, F.x0, 13, {size:10.5, col:DL.TOK.t1, weight:700});
          api.text(`perda média ${api.nf(lossAvg||0,3)}`, F.x1, 13, {size:10.5, col:DL.TOK.t2, weight:600, align:'right'});
          api.text('cada barra: letra atual (embaixo) → erro ao prever a seguinte', F.x0, 25, {size:10, col:DL.TOK.t2});
        }
        function table(){ api.table(['posição','letra atual','próxima','P(próxima)','erro −log p'], EV.E.map((e,t)=>[String(t+1), TEST[t], TEST[t+1], api.nf(EV.Ps[t][LET.indexOf(TEST[t+1])],3), api.nf(e,3)])); }
        table();
        api.loop(()=>{
          if (it>=MAX){ draw(); return false; }
          for (let q=0;q<(api.STILL?MAX:5);q++) if (it<MAX) chunk();
          evalTest(); draw();
          if (it>=MAX) table();
          return it<MAX;
        });
        api.hover((x,y)=>{
          if (x==null || x<F.x0 || x>F.x1){ hov = -1; api.untip(); draw(); return; }
          hov = Math.max(0, Math.min(NT-1, Math.floor((x-F.x0)/bw))); draw();
          const p = EV.Ps[hov], top = [...p].map((v,i)=>[v,LET[i]]).sort((a,b)=>b[0]-a[0]).slice(0,3);
          api.tip(`<b>“${TEST.slice(Math.max(0,hov-3),hov)}<u>${TEST[hov]}</u>” → próxima: ${TEST[hov+1]}</b><br>erro −log p = ${api.nf(EV.E[hov],3)}<br>previsão: ${top.map(q=>q[1]+' '+api.nf(q[0]*100,0)+'%').join(' · ')}`, x, y);
        });
        return {stop(){ it = MAX; }};
      }},
    {name:'Gradiente × distância', prov:'calc', note:'Norma de ∂L<sub>t</sub>/∂h<sub>t−k</sub> calculada de fato, por retropropagação, numa RNN de 24 unidades com W = ρ·Q (Q ortogonal aleatória): no caso <b>linear</b> a norma é exatamente ρ<sup>k</sup>; com <b>tanh</b> e entradas aleatórias, a saturação (tanh′ < 1) derruba o gradiente mesmo com ρ = 1,2. ρ > 1/γ é necessário, não suficiente, para explodir (Pascanu et al., 2013). Escala logarítmica.',
      fn: api => {
        const r = api.rng(7), n = 24, KM = 100, Tt = 140;
        const Q = Array.from({length:n},()=>Array.from({length:n},()=>api.gauss(r)));
        for (let i=0;i<n;i++){ for (let j=0;j<i;j++){ let d = 0; for (let q=0;q<n;q++) d += Q[i][q]*Q[j][q]; for (let q=0;q<n;q++) Q[i][q] -= d*Q[j][q]; } let nr = 0; for (let q=0;q<n;q++) nr += Q[i][q]*Q[i][q]; nr = Math.sqrt(nr); for (let q=0;q<n;q++) Q[i][q] /= nr; }
        const U = Array.from({length:n},()=>api.gauss(r));
        const run = (rho, tanh)=>{
          const hs = [new Float64Array(n)];
          for (let t=0;t<Tt;t++){ const u = api.gauss(r), h = hs[t], o = new Float64Array(n); for (let i=0;i<n;i++){ let a = U[i]*u; for (let j=0;j<n;j++) a += rho*Q[i][j]*h[j]; o[i] = tanh ? Math.tanh(a) : a*0; } hs.push(o); }
          let d = Float64Array.from({length:n},()=>api.gauss(r)); const n0 = Math.hypot(...d); d = d.map(v=>v/n0);
          const out = [[0,1]];
          for (let k=1;k<=KM;k++){ const a = hs[Tt-k+1], e = new Float64Array(n); for (let j=0;j<n;j++){ let v = 0; for (let i=0;i<n;i++) v += rho*Q[i][j]*d[i]*(tanh ? 1-a[i]*a[i] : 1); e[j] = v; } d = e; out.push([k, Math.max(1e-14, Math.min(1e10, Math.hypot(...d)))]); }
          return out;
        };
        const sup = v => { const e = Math.round(Math.log10(v)); return e===0?'1':'10'+String(e).replace('-','⁻').replace(/\d/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[d]); };
        return DL.C.lines({xmin:0, xmax:KM, ymin:1e-12, ymax:1e8, ylog:true, yt:[1e-12,1e-8,1e-4,1,1e4,1e8], yf:sup, xt:[0,25,50,75,100], xl:'distância k (passos para trás)', yl:'‖∂L/∂h‖ relativa', endLabels:true, l:50,
          tf:v=>v.toExponential(1).replace('.',','),
          series:[{name:'linear ρ = 1,2', pts:run(1.2,false), col:DL.SER[4]},{name:'linear ρ = 1,0', pts:run(1.0,false), col:DL.SER[5]},{name:'linear ρ = 0,8', pts:run(.8,false), col:DL.SER[0], ldy:9},{name:'tanh ρ = 1,2', pts:run(1.2,true), col:DL.SER[1], dash:[5,4], ldy:-7}]})(api);
      }}
  ],
  cards:{
    oque:'Rede com um <b>laço</b>: o estado oculto de um passo volta como entrada do passo seguinte. É a forma mais simples de dar memória a uma rede neural e de processar sequências de comprimento arbitrário com um número fixo de pesos.',
    intuicao:'Ler uma frase palavra por palavra mantendo um resumo mental reescrito a cada palavra. O resumo tem tamanho fixo, e cada reescrita (W e tanh) apaga um pouco do que veio antes; o treino sofre do mesmo jeito, no caminho de volta.',
    quando:'Sequências curtas, modelagem de linguagem em pequena escala, sinais com dependências de poucos passos. É a base conceitual de LSTM, GRU, seq2seq e dos modelos de espaço de estados (SSMs).',
    limite:'Gradientes que desaparecem ou explodem limitam a memória efetiva a poucas dezenas de passos; o processamento é estritamente sequencial e o estado de tamanho fixo vira gargalo.',
    custo:'Camada recorrente: h(h + d + 1) parâmetros, mais k(h + 1) na saída. Tempo O(T·h²) sequencial; o BPTT guarda os T estados (memória O(T·h)) e, na prática, é truncado em janelas.'
  },
  refs:[
    {k:'paper', t:'Elman, J. L. (1990). Finding structure in time. Cognitive Science, 14(2), 179–211.', u:'https://doi.org/10.1207/s15516709cog1402_1'},
    {k:'paper', t:'Werbos, P. J. (1990). Backpropagation through time: what it does and how to do it. Proceedings of the IEEE, 78(10), 1550–1560.', u:'https://doi.org/10.1109/5.58337'},
    {k:'paper', t:'Bengio, Y.; Simard, P.; Frasconi, P. (1994). Learning long-term dependencies with gradient descent is difficult. IEEE Transactions on Neural Networks, 5(2), 157–166.', u:'https://doi.org/10.1109/72.279181'},
    {k:'paper', t:'Pascanu, R.; Mikolov, T.; Bengio, Y. (2013). On the difficulty of training recurrent neural networks. ICML, PMLR 28(3), 1310–1318. arXiv:1211.5063.', u:'https://arxiv.org/abs/1211.5063'},
    {k:'read', t:'Karpathy, A. (2015). The Unreasonable Effectiveness of Recurrent Neural Networks.', u:'https://karpathy.github.io/2015/05/21/rnn-effectiveness/'}
  ],
  books:[['goodfellow','Cap. 10 — Sequence Modeling: Recurrent and Recursive Nets (10.2 e 10.7)'],['d2l','Recurrent Neural Networks — BPTT'],['geron','Cap. 15 — Processing Sequences Using RNNs and CNNs'],['murphy1','Cap. 15 — Neural Networks for Sequences'],['chollet','Cap. 10 — Deep learning for timeseries']]
});
})();
