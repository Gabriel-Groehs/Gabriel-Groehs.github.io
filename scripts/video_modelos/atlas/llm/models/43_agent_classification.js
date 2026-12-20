/* Classificadores, confiança e calibração — Guo et al. (2017), temperature scaling e ECE; Kadavath et al. (2022).
   Conteúdo: architecture_ai.html, T('classification'). Exemplo ilustrativo (sim): 1.000 previsões em 10 faixas de confiança;
   o modelo tem excesso de confiança com T = 1,8 (acc ≈ σ(logit(conf)/1,8)) mais um pequeno ruído fixo por faixa.
   Logits do enunciado: z = (3,0; 1,4; 0,2). ECE, NLL(T), T* e as confianças saem das constantes abaixo. */
(function(){
const MID = [.05,.15,.25,.35,.45,.55,.65,.75,.85,.95];
const NB = [10,15,25,40,60,90,130,190,240,200], N = NB.reduce((a,b)=>a+b,0);
const NOISE = [.03,-.02,.01,.02,-.01,.01,-.02,.01,-.01,.01], T_TRUE = 1.8;
const sg = x => 1/(1+Math.exp(-x)), lg = p => Math.log(p/(1-p));
const ACC = MID.map((c,i)=>Math.round(Math.min(.99,Math.max(.01,sg(lg(c)/T_TRUE)+NOISE[i]))*100)/100);
const CONTR = MID.map((c,i)=>NB[i]/N*Math.abs(ACC[i]-c));
const ECE = CONTR.reduce((a,b)=>a+b,0);
const eceAt = T => MID.reduce((a,c,i)=>a+NB[i]/N*Math.abs(ACC[i]-sg(lg(c)/T)),0);
const nll = T => -MID.reduce((a,c,i)=>{ const p = Math.min(1-1e-9,Math.max(1e-9,sg(lg(c)/T))); return a+NB[i]*(ACC[i]*Math.log(p)+(1-ACC[i])*Math.log(1-p)); },0)/N;
let TS = .5, best = 1e9; for (let t=.5; t<=3.0001; t+=.05){ const v = nll(t); if (v<best){ best = v; TS = t; } }
TS = Math.round(TS*100)/100;
const ECE1 = eceAt(1), ECE2 = eceAt(TS);
const Z = [3.0,1.4,.2], LAB = ['contestar cobrança','consultar saldo','falar c/ atendente'];
const sm = T => { const e = Z.map(v=>Math.exp(v/T)), s = e.reduce((a,b)=>a+b,0); return e.map(v=>v/s); };
const P1 = sm(1), P2 = sm(TS), TAU_R = .75, TAU_C = .4;
const f2 = v => v.toFixed(2).replace('.',','), f3 = v => v.toFixed(3).replace('.',',');
const f1 = v => v.toFixed(1).replace('.',',');
const pct = v => Math.round(v*100)+'%';
const NT = 40, TOPK = [3,12,13,22,30];
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);

DL.model({
  id:'classification', name:'Calibração', full:'Classificadores, confiança e temperature scaling', year:2017,
  authors:'Chuan Guo, Geoff Pleiss, Yu Sun & Kilian Q. Weinberger', venue:'ICML 2017',
  fam:'agent', tipo:'agente', apps:['nlp','ctrl'],
  summary:'Intenção, risco, skill e ferramenta são classificadores disfarçados. A decisão só é confiável se a confiança for calibrada: quando o modelo diz 80%, ele deve acertar cerca de 80%.',
  diaTitle:'logits, diagrama de confiabilidade, ECE, temperature scaling, gate e seleção de ferramentas',
  vb:'0 0 960 580',
  legend:['box','edge'],
  diagram: D => {
    const E = edgeOf(D);
    /* ---------- A · logit → softmax ---------- */
    let a = '';
    LAB.forEach((l,i)=>{
      const y = 142+i*30;
      a += D.txt(150,y+15,l,{c:'t2',a:'end',s:0,n:0,hot:[0]});
      a += D.txt(176,y+15,f1(Z[i]),{c:'tm',s:0,n:0,hot:[0]});
      a += D.box({x:196,y:y,w:Math.max(3,250*P1[i]),h:22,c:i===0?'dark':'soft',rx:4,s:0,n:0,badge:false});
      a += D.txt(196+Math.max(3,250*P1[i])+6,y+15,f2(P1[i]),{c:'t2',a:'start',s:0,n:0,hot:[0]});
    });
    /* ---------- B · diagrama de confiabilidade ---------- */
    const px = 530, py = 74, pw = 390, ph = 160, gp = 6, bw = (pw-gp*9)/10;
    const cx = i => px+i*(bw+gp)+bw/2;
    const diag = MID.map((c,i)=>`${i?'L':'M'}${cx(i).toFixed(1)} ${(py+ph-ph*c).toFixed(1)}`).join(' ');
    let b = D.bars({x:px,y:py,w:pw,h:ph,vals:ACC,max:1,gap:gp,s:1,n:1,labels:MID.map(c=>Math.round(c*100)),lsize:10.5});
    b += D.curve(diag,{s:1,n:1,hot:[1,2],c:'dash',w:2.4});
    [0,.5,1].forEach(v=>{ b += D.txt(px-8,py+ph-ph*v+4,String(v).replace('.',','),{c:'tm',a:'end',s:1,n:1,hot:[1],size:10.5}); });
    let r2 = D.txt(px-8,276,'n',{c:'tm',a:'end',s:2,n:2,hot:[2],size:10.5})+D.txt(px-8,294,'ECE‰',{c:'tm',a:'end',s:2,n:2,hot:[2],size:10.5});
    MID.forEach((c,i)=>{
      r2 += D.txt(cx(i),276,String(NB[i]),{c:'tm',s:2,n:2,hot:[2],size:10.5});
      r2 += D.txt(cx(i),294,String(Math.round(CONTR[i]*1000)),{c:i===9?'tmb':'tm',s:2,n:2,hot:[2],size:10.5});
    });
    /* ---------- C · NLL(T) ---------- */
    const nx = 52, ny = 366, nw = 244, nh = 100, tmin = .5, tmax = 3;
    const vals = []; for (let t=tmin; t<=tmax+1e-9; t+=.1) vals.push([t,nll(t)]);
    const lo = Math.min(...vals.map(v=>v[1]))-.01, hi = Math.max(...vals.map(v=>v[1]));
    const X = t => nx+(t-tmin)/(tmax-tmin)*nw, Y = v => ny+nh-(v-lo)/(hi-lo)*nh;
    const cur = vals.map(([t,v],i)=>`${i?'L':'M'}${X(t).toFixed(1)} ${Y(v).toFixed(1)}`).join(' ');
    let c3 = E([[nx,ny+nh+2],[nx+nw,ny+nh+2]],{s:3,n:3,noarrow:true,flow:false});
    c3 += D.curve(cur,{s:3,n:3,w:2.6});
    c3 += D.op({x:X(TS),y:Y(nll(TS)),r:6,t:'',s:3,n:3});
    [1,TS,2.5].forEach((t,i)=>{ c3 += D.txt(X(t),ny+nh+17,f1(t),{c:i===1?'tmb':'tm',s:3,n:3,hot:[3],size:10.5}); });
    c3 += D.txt(nx-4,ny+6,'NLL',{c:'tm',a:'end',s:3,n:3,hot:[3],size:10.5});
    c3 += D.txt(nx+nw,ny+nh+32,'T',{c:'tm',a:'end',s:3,n:3,hot:[3],size:10.5});
    /* ---------- D · gate ---------- */
    const gx = 374, gw = 240, gy = 384;
    const XG = v => gx+gw*v;
    let g4 = D.box({x:gx,y:gy,w:gw*TAU_C-2,h:26,t:'humano',c:'soft',fs:12.5,rx:4,s:4,n:4,badge:false})
           + D.box({x:XG(TAU_C),y:gy,w:gw*(TAU_R-TAU_C)-2,h:26,t:'esclarecer',c:'gold',fs:12.5,rx:4,s:4,n:4,badge:false})
           + D.box({x:XG(TAU_R),y:gy,w:gw*(1-TAU_R),h:26,t:'rotear',c:'dark',fs:12.5,rx:4,s:4,n:4,badge:false});
    [0,TAU_C,TAU_R,1].forEach(v=>{ g4 += D.txt(XG(v),gy+42,f2(v),{c:'tm',s:4,n:4,hot:[4],size:10.5}); });
    g4 += E([[XG(P1[0]),360],[XG(P1[0]),gy-1]],{s:4,n:4,flow:false});
    g4 += D.txt(XG(P1[0])+6,352,'bruta '+f2(P1[0]),{c:'t2',a:'middle',s:4,n:4,hot:[4]});
    g4 += E([[XG(P2[0]),462],[XG(P2[0]),gy+27]],{s:4,n:4,flow:false});
    g4 += D.txt(XG(P2[0]),476,'calibrada '+f2(P2[0]),{c:'t2',s:4,n:4,hot:[4]});
    /* ---------- E · seleção de ferramentas ---------- */
    return `
    <!-- A -->
    ${D.plate({x:16,y:30,w:454,h:272,label:'DO LOGIT À CONFIANÇA · p = softmax(z / T)',s:0,n:0,hot:[0]})}
    ${D.box({x:32,y:56,w:176,h:48,t:"“cobrança duplicada”",sub:'enunciado do usuário',fs:13,c:'ghost',s:0,n:0})}
    ${E([[208,80],[240,80]],{s:0,n:0})}
    ${D.box({x:242,y:56,w:212,h:48,t:'LLM classificador',sub:'logits z sobre 3 rótulos',fs:13,c:'dark',s:0,n:0,badge:false})}
    ${D.txt(150,134,'rótulo',{c:'tm',a:'end',s:0,n:0,hot:[0],size:10.5})}${D.txt(176,134,'z',{c:'tm',s:0,n:0,hot:[0],size:10.5})}${D.txt(196,134,'p (T = 1)',{c:'tm',a:'start',s:0,n:0,hot:[0],size:10.5})}
    ${a}
    ${D.txt(243,254,'confiança = máx p = '+f2(P1[0])+' (T = 1)',{c:'tmb',s:0,n:0,hot:[0]})}
    ${D.txt(243,276,'o modelo diz '+pct(P1[0])+' · acurácia real da faixa ≈ '+pct(ACC[7]),{c:'t2',s:0,n:0,hot:[0,1]})}
    <!-- B -->
    ${D.plate({x:484,y:30,w:460,h:272,label:'DIAGRAMA DE CONFIABILIDADE · '+N.toLocaleString('pt-BR')+' PREVISÕES',s:1,n:1,hot:[1,2]})}
    ${D.txt(714,60,'barra = acurácia da faixa · linha tracejada = confiança (perfeita)',{c:'t2',s:1,n:1,hot:[1]})}
    ${b}
    ${D.txt(714,258,'confiança prevista (%)',{c:'tm',s:1,n:1,hot:[1],size:10.5})}
    ${r2}
    <!-- C -->
    ${D.plate({x:16,y:316,w:322,h:250,label:'TEMPERATURE SCALING · 1 PARÂMETRO',s:3,n:3,hot:[3]})}
    ${c3}
    ${D.txt(177,520,'T* = '+f1(TS)+' · ECE '+f3(ECE1)+' → '+f3(ECE2),{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.txt(177,542,'p: '+f2(P1[0])+' → '+f2(P2[0])+' · ajustado só em validação',{c:'t2',s:3,n:3,hot:[3]})}
    <!-- D -->
    ${D.plate({x:350,y:316,w:290,h:250,label:'GATE DE DECISÃO · τ',s:4,n:4,hot:[4]})}
    ${g4}
    ${D.txt(495,510,'bruta '+f2(P1[0])+' ≥ '+f2(TAU_R)+': roteia, e erra',{c:'t2',s:4,n:4,hot:[4]})}
    ${D.txt(495,532,'calibrada '+f2(P2[0])+': pede esclarecimento',{c:'t2',s:4,n:4,hot:[4]})}
    ${D.txt(495,554,'limiar só faz sentido com ECE baixo',{c:'tm',s:4,n:4,hot:[4]})}
    <!-- E -->
    ${D.plate({x:652,y:316,w:292,h:250,label:'FERRAMENTAS · 2 ESTÁGIOS',s:5,n:5,hot:[5]})}
    ${D.grid({x:670,y:372,rows:5,cols:8,cell:12,gap:3,vals:(i,j)=>TOPK.includes(i*8+j)?1:.12,s:5,n:5})}
    ${D.txt(729,466,'catálogo: '+NT+' ferramentas',{c:'t2',s:5,n:5,hot:[5]})}
    ${E([[796,402],[820,402]],{s:5,n:5})}
    ${D.box({x:822,y:376,w:104,h:52,t:'top-5',sub:'embeddings',fs:13,s:5,n:5,badge:false})}
    ${E([[874,428],[874,448]],{s:5,n:5})}
    ${D.box({x:822,y:450,w:104,h:52,t:'LLM',sub:'escolhe 1 de 5',fs:13,c:'dark',s:5,n:5,badge:false})}
    ${D.txt(729,486,'definições no prompt',{c:'t2',s:5,n:5,hot:[5]})}
    ${D.txt(729,504,'−'+f1((1-TOPK.length/NT)*100)+'%',{c:'tmb',s:5,n:5,hot:[5]})}
    ${D.txt(798,534,'filtro barato recupera, o LLM decide entre poucas',{c:'t2',s:5,n:5,hot:[5]})}
    `;
  },
  steps:[
    {t:'Logits e softmax', d:'$p=\\mathrm{softmax}(z/T)$', cap:'O classificador (um LLM com logprobs dos rótulos) devolve logits z. O softmax os transforma em probabilidades: o rótulo vencedor tem <b>p = 0,79</b>, e é esse número que vira a “confiança”.',
      ex:'z=(3{,}0;\\,1{,}4;\\,0{,}2)\\to p_1=0{,}79'},
    {t:'Confiabilidade', d:'acurácia por faixa', cap:'Agrupe as previsões por confiança e meça a acurácia de cada faixa. Barras abaixo da linha tracejada indicam <b>excesso de confiança</b>: na faixa de 75%, o modelo acerta só 66%.',
      ex:'\\mathrm{acc}(B_8)=0{,}66<\\mathrm{conf}=0{,}75'},
    {t:'ECE', d:'erro médio ponderado', cap:'O <b>ECE</b> soma, faixa a faixa, a distância entre acurácia e confiança ponderada pelo tamanho da faixa. Aqui dá 0,092: as faixas altas, com mais previsões, pesam mais.',
      ex:'\\mathrm{ECE}=\\sum_m\\tfrac{|B_m|}{1000}\\,|\\Delta_m|=0{,}092'},
    {t:'Temperature scaling', d:'$T^*=\\arg\\min\\mathrm{NLL}$', cap:'Um único parâmetro T, ajustado em dados de validação, divide os logits e corrige o excesso de confiança sem mudar o rótulo previsto. O mínimo da NLL está em <b>T* = 1,8</b> e o ECE cai para 0,013.',
      ex:'p_1:\\;0{,}79\\to0{,}62,\\quad\\mathrm{ECE}:\\;0{,}092\\to0{,}013'},
    {t:'Gate de decisão', d:'rotear · esclarecer · humano', cap:'Com a confiança calibrada, os limiares viram política: ≥ 0,75 roteia, entre 0,40 e 0,75 pede esclarecimento, abaixo escala a um humano. A confiança bruta de 0,79 teria roteado e errado.',
      ex:'0{,}62\\in[0{,}40;\\,0{,}75)\\Rightarrow\\text{esclarecer}'},
    {t:'Escolher ferramenta', d:'embeddings → LLM', cap:'Com muitas ferramentas ou skills, um filtro por <b>embeddings</b> reduz 40 candidatas a 5 e o LLM decide entre poucas. O prompt carrega 87,5% menos definições, e o recall@5 do filtro passa a ser o teto.',
      ex:'40\\to5\\;\\Rightarrow\\;1-\\tfrac{5}{40}=87{,}5\\%'}
  ],
  fm:[
    {n:0, tex:'p_i=\\frac{e^{z_i/T}}{\\sum_j e^{z_j/T}}', lbl:'softmax com temperatura (T = 1: máx p = 0,79)'},
    {n:1, tex:'\\mathrm{acc}(B_m)=\\frac{1}{|B_m|}\\sum_{i\\in B_m}\\mathbf{1}[\\hat y_i=y_i]', lbl:'acurácia observada em cada faixa de confiança'},
    {n:2, tex:'\\mathrm{ECE}=\\sum_{m}\\frac{|B_m|}{n}\\,|\\mathrm{acc}(B_m)-\\mathrm{conf}(B_m)|', lbl:'Expected Calibration Error (10 faixas, n = 1.000)'},
    {n:3, tex:'T^*=\\arg\\min_T\\ \\mathrm{NLL}_{\\text{val}}(T)', lbl:'um parâmetro ajustado em validação'},
    {n:4, tex:'\\text{rota}\\iff\\max_i p_i\\ge\\tau_{\\text{rota}}=0{,}75', lbl:'abaixo de 0,75 esclarece; abaixo de 0,40 escala'},
    {n:5, tex:'\\mathcal{S}_5=\\operatorname{top}_5\\ \\cos(e_q,e_j)', lbl:'filtro por embeddings antes da decisão do LLM'}
  ],
  charts:[
    {name:'Diagrama de confiabilidade', prov:'sim', note:'Ilustração: modelo com excesso de confiança (acurácia = σ(logit(p)/1,8)) contra a diagonal perfeita; pontos são as 10 faixas do exemplo, com ruído fixo. Depois de dividir os logits por T* = 1,8 a curva cola na diagonal.',
      fn: api => { const xs = []; for (let x=.02; x<=.9801; x+=.02) xs.push(+x.toFixed(2));
        return DL.C.lines({xmin:0, xmax:1, ymin:0, ymax:1, xl:'confiança prevista', yl:'acurácia observada', l:46,
          xt:[0,.25,.5,.75,1], yt:[0,.25,.5,.75,1], yf:v=>String(v).replace('.',','), tf:v=>api.nf(v,2), endLabels:false,
          series:[{name:'perfeita', pts:[[0,0],[1,1]], col:'#8a96a3', w:1.5, dash:[5,4]},{name:'modelo (T = 1,8)', pts:xs.map(x=>[x,sg(lg(x)/T_TRUE)]), col:DL.SER[1], ldy:12}],
          points:MID.map((c,i)=>({x:c, y:ACC[i], col:DL.SER[0], label:i===7?'0,66':'', dy:i===7?-9:0}))})(api); }},
    {name:'NLL × temperatura', prov:'calc', note:'NLL binária de validação calculada sobre as 10 faixas do exemplo, para T entre 0,5 e 3. O mínimo está em T* = 1,8, onde o ECE cai de 0,092 para 0,013; T = 1 é a rede sem calibrar.',
      fn: api => { const ts = []; for (let t=.5; t<=3.0001; t+=.1) ts.push(+t.toFixed(2));
        return DL.C.lines({xmin:.5, xmax:3, ymin:Math.floor(lo2()*20)/20, ymax:Math.ceil(hi2()*20)/20, xl:'temperatura T', yl:'NLL de validação', l:50,
          xt:[.5,1,1.5,2,2.5,3], yt:yticks(), yf:v=>String(+v.toFixed(2)).replace('.',','), tf:v=>api.nf(v,3), endLabels:false,
          series:[{name:'NLL(T)', pts:ts.map(t=>[t,nll(t)]), col:DL.SER[0]}],
          points:[{x:TS, y:nll(TS), col:DL.SER[1], label:'T* = '+f1(TS), dy:-10},{x:1, y:nll(1), col:DL.SER[2], label:'T = 1', dy:-10}]})(api); }}
  ],
  cards:{
    oque:'Muitos componentes de agente são classificadores: intenção, complexidade, risco, skill, ferramenta. A <b>calibração</b> garante que “80% de confiança” signifique 80% de acerto, e o ECE a mede.',
    intuicao:'Um meteorologista calibrado acerta chuva em 8 de cada 10 dias em que prevê 80%. Sem isso, o limiar de decisão é só um número arbitrário.',
    quando:'Antes de fixar qualquer limiar de roteamento, esclarecimento ou escalação; ao escolher entre muitas ferramentas, filtre por embeddings e deixe o LLM decidir.',
    limite:'A calibração vale para a distribuição de validação e deteriora com mudança de domínio; a confiança verbalizada (“tenho 90% de certeza”) é mal calibrada.',
    custo:'Quase nulo: um parâmetro T ajustado em validação e uma divisão dos logits. O custo real é rotular dados de validação e medir o ECE periodicamente.'
  },
  refs:[
    {k:'paper', t:'Guo, C.; Pleiss, G.; Sun, Y.; Weinberger, K. Q. (2017). On Calibration of Modern Neural Networks. ICML 2017. arXiv:1706.04599.', u:'https://arxiv.org/abs/1706.04599'},
    {k:'paper', t:'Kadavath, S. et al. (2022). Language Models (Mostly) Know What They Know. arXiv:2207.05221.', u:'https://arxiv.org/abs/2207.05221'},
    {k:'read', t:'Anthropic (2024). Building effective agents.', u:'https://www.anthropic.com/research/building-effective-agents'}
  ],
  books:[]
});
function lo2(){ let m = 9; for (let t=.5; t<=3.0001; t+=.1) m = Math.min(m,nll(t)); return m; }
function hi2(){ let m = 0; for (let t=.5; t<=3.0001; t+=.1) m = Math.max(m,nll(t)); return m; }
function yticks(){ const a = Math.floor(lo2()*20)/20, b = Math.ceil(hi2()*20)/20, r = []; for (let v=a; v<=b+1e-9; v+=.05) r.push(+v.toFixed(2)); return r; }
})();
