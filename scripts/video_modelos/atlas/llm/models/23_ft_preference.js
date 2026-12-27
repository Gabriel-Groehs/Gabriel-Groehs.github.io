/* Dados de preferência: chosen × rejected e o modelo de Bradley–Terry (Bradley & Terry, 1952; Christiano et al., 2017; Ouyang et al., 2022).
   Exemplo do livro (LLM Twin): prompt de post sobre RAG; chosen = texto real do autor, rejected = saída do modelo SFT.
   Recompensas do exemplo r_w = 1,2 e r_l = −0,4. Pares dos filtros e diferenças de comprimento: valores ilustrativos (sim). */
(function(){
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);
const pt = (v,d=2) => v.toFixed(d).replace('.',',');
/* fonte única dos números */
const RW = 1.2, RL = -.4, DR = RW-RL, sg = x => 1/(1+Math.exp(-x)), PW = sg(DR), LOSS = -Math.log(PW);
const PAIRS = [['A',.97,64],['B',.62,54],['C',.11,48],['D',.48,22]];
const LO = .2, HI = .95, MINW = 30;
const keep = ([,c,w]) => c>LO && c<HI && w>MINW;
const why = ([,c,w]) => c>=HI ? 'quase idêntico' : c<=LO ? 'sem relação' : w<=MINW ? 'curto demais' : 'mantém';
const DA = [12,-8,5,-15,18,-3,9,-10], DB = [38,45,29,52,41,33,47,35];
const mean = a => a.reduce((s,v)=>s+v,0)/a.length, MA = mean(DA), MB = mean(DB);

DL.model({
  id:'preference', name:'Dados de preferência', full:'Triplas (prompt, chosen, rejected) e o modelo de Bradley–Terry',
  year:1952, authors:'Ralph Bradley & Milton Terry; Paul Christiano et al.; Long Ouyang et al.', venue:'Biometrika (1952); NeurIPS 2017 e 2022',
  fam:'ft', tipo:'sup', apps:['nlp','gen'],
  summary:'Um dataset de preferência traz triplas (prompt, preferida, rejeitada) e ensina o que é melhor, não a única resposta certa. Bradley–Terry transforma a diferença de recompensa em probabilidade.',
  diaTitle:'tripla, origem dos pares, filtros, Bradley–Terry, viés de comprimento e destino',
  vb:'0 0 960 580',
  legend:['box','edge'],
  diagram: D => {
    const E = edgeOf(D);
    const rect = (x,y,w,h,s,op,o={}) => `<rect class="grx" x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx||3}" fill="var(--bc)" fill-opacity="${op}" ${D.dat({s,n:s,hot:o.hot})}/>`;
    const line = (x1,y1,x2,y2,s,o={}) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--bc)" stroke-width="${o.w||1.4}"${o.dash?' stroke-dasharray="5 4"':''} ${D.dat({s,n:s,hot:o.hot})}/>`;
    const path = (f,n) => 'M'+Array.from({length:n+1},(_,i)=>f(i/n)).map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' L');
    /* sigmoide: Δ −6..6 → x 400..640; P 0..1 → y 508..368 */
    const bx = d => 400+(d+6)/12*240, by = p => 508-p*140;
    const bars = (vals,y0,x0,s,op,sc) => vals.map((v,i)=>rect(x0+i*28,v>=0?y0-v*sc:y0,22,Math.max(1,Math.abs(v)*sc),s,op,{rx:2})).join('');
    return `
    <!-- 0 · tripla -->
    ${D.plate({x:16,y:30,w:314,h:262,label:'TRIPLA DE PREFERÊNCIA',s:0,n:0,hot:[0]})}
    ${D.box({x:30,y:50,w:286,h:44,t:'x · prompt',sub:'Escreva um parágrafo sobre RAG para o LinkedIn.',fs:13,fs2:10.5,s:0,n:0,c:'soft'})}
    ${D.box({x:30,y:104,w:286,h:44,t:'y_w · chosen (preferida)',sub:'RAG é a forma mais barata de dar memória...',fs:13,fs2:10.5,s:0,n:0,badge:false,c:'dark'})}
    ${D.box({x:30,y:158,w:286,h:44,t:'y_l · rejected (rejeitada)',sub:'Retrieval-Augmented Generation é uma técnica...',fs:13,fs2:10.5,s:0,n:0,badge:false,c:'ghost'})}
    ${D.txt(173,232,'(x, y_w, y_l): ensina o que é melhor',{c:'tmb',s:0,n:0,hot:[0]})}
    ${D.txt(173,252,'e não a única resposta certa',{c:'t2',s:0,n:0,hot:[0]})}
    ${D.txt(173,276,'estilo, concisão, tom, segurança',{c:'t2',s:0,n:0,hot:[0],size:10.5})}
    <!-- 1 · origem -->
    ${E([[330,150],[346,150]],{s:1,n:1,flow:false})}
    ${D.plate({x:346,y:30,w:294,h:262,label:'ORIGEM DOS PARES',s:1,n:1,hot:[1]})}
    ${D.box({x:362,y:56,w:116,h:40,t:'posts do autor',sub:'texto real',fs:12.5,s:1,n:1})}
    ${E([[478,76],[520,76]],{s:1,n:1})}
    ${D.box({x:522,y:56,w:102,h:40,t:'chosen',fs:13,s:1,n:1,badge:false,c:'dark'})}
    ${D.box({x:362,y:116,w:116,h:40,t:'modelo SFT',sub:'gera com o prompt',fs:12.5,s:1,n:1,badge:false})}
    ${E([[478,136],[520,136]],{s:1,n:1})}
    ${D.box({x:522,y:116,w:102,h:40,t:'rejected',fs:13,s:1,n:1,badge:false,c:'ghost'})}
    ${D.txt(493,190,'mesmo prompt x nas duas pontas',{c:'t2',s:1,n:1,hot:[1]})}
    ${D.txt(493,214,'chosen: o estilo real do autor',{c:'tmb',s:1,n:1,hot:[1]})}
    ${D.txt(493,236,'rejected: o tom genérico do SFT',{c:'tmb',s:1,n:1,hot:[1]})}
    ${D.txt(493,264,'o modelo aprende a soar menos genérico',{c:'t2',s:1,n:1,hot:[1],size:10.5})}
    <!-- 5 · destino -->
    ${E([[640,150],[656,150]],{s:5,n:5,flow:false})}
    ${D.plate({x:656,y:30,w:288,h:262,label:'PARA ONDE VÃO OS PARES',s:5,n:5,hot:[5]})}
    ${D.box({x:672,y:54,w:256,h:40,t:'dataset de preferência',sub:'pares (x, y_w, y_l)',fs:13,s:5,n:5})}
    ${E([[736,94],[736,126]],{s:5,n:5})}${E([[868,94],[868,126]],{s:5,n:5})}
    ${D.box({x:672,y:128,w:128,h:56,t:'reward model',sub:'r_φ(x,y) → PPO',fs:12.5,s:5,n:5,badge:false})}
    ${D.box({x:808,y:128,w:120,h:56,t:'DPO',sub:'perda direta',fs:13,s:5,n:5,badge:false,c:'dark'})}
    ${D.txt(800,214,'ambos partem de Bradley–Terry',{c:'tmb',s:5,n:5,hot:[5]})}
    ${D.txt(800,238,'RLHF: aprende r e depois a política',{c:'t2',s:5,n:5,hot:[5]})}
    ${D.txt(800,260,'DPO: a própria política faz de r',{c:'t2',s:5,n:5,hot:[5]})}
    <!-- 2 · filtros -->
    ${D.plate({x:16,y:314,w:344,h:252,label:'FILTROS DE QUALIDADE',s:2,n:2,hot:[2]})}
    ${D.txt(38,350,'par',{c:'tm',a:'start',s:2,n:2,hot:[2]})}${D.txt(122,350,'cos',{c:'tm',a:'end',s:2,n:2,hot:[2]})}${D.txt(196,350,'palavras',{c:'tm',a:'end',s:2,n:2,hot:[2]})}${D.txt(344,350,'resultado',{c:'tm',a:'end',s:2,n:2,hot:[2]})}
    ${line(30,358,346,358,2,{w:1})}
    ${PAIRS.map((p,i)=>{ const y = 380+i*24, k = keep(p), c = k?'tmb':'t2'; return D.txt(38,y,p[0],{c,a:'start',s:2,n:2,hot:[2]})+D.txt(122,y,pt(p[1]),{c,a:'end',s:2,n:2,hot:[2]})+D.txt(196,y,String(p[2]),{c,a:'end',s:2,n:2,hot:[2]})+D.txt(344,y,why(p),{c,a:'end',s:2,n:2,hot:[2]}); }).join('')}
    ${rect(30+LO*300+0,482,(HI-LO)*300,14,2,.3)}
    ${line(30,496,330,496,2,{w:1.2})}
    ${PAIRS.map(p=>`<circle cx="${(30+p[1]*300).toFixed(1)}" cy="489" r="4.5" fill="var(--bc)" ${D.dat({s:2,n:2})}/>`).join('')}
    ${[[0,'0'],[LO,'0,2'],[HI,'0,95']].map(t=>D.txt(30+t[0]*300,516,t[1],{c:'t2',s:2,n:2,hot:[2],size:10.5})).join('')}
    ${D.txt(188,472,'faixa útil de similaridade chosen × rejected',{c:'t2',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(188,540,'0,2 &lt; cos &lt; 0,95  e  mais de 30 palavras',{c:'tmb',s:2,n:2,hot:[2]})}
    ${D.txt(188,558,'valores ilustrativos',{c:'t2',s:2,n:2,hot:[2],size:10.5})}
    <!-- 3 · Bradley–Terry -->
    ${D.plate({x:376,y:314,w:284,h:252,label:'BRADLEY–TERRY',s:3,n:3,hot:[3]})}
    ${D.txt(518,348,'r_w = '+pt(RW,1)+'   r_l = −'+pt(-RL,1)+'   Δ = '+pt(DR,1),{c:'tmb',s:3,n:3,hot:[3]})}
    ${line(400,508,640,508,3)}${line(400,360,400,508,3)}
    ${line(400,by(.5),640,by(.5),3,{dash:true,w:1})}
    ${D.curve(path(f=>[bx(-6+12*f),by(sg(-6+12*f))],60),{col:'var(--bc)',s:3,n:3,w:3})}
    ${line(bx(DR),by(PW),bx(DR),508,3,{dash:true,w:1.2})}
    <circle cx="${bx(DR).toFixed(1)}" cy="${by(PW).toFixed(1)}" r="5.5" fill="var(--bc)" ${D.dat({s:3,n:3})}/>
    ${D.txt(bx(DR)-12,by(PW)-10,'σ(1,6) = '+pt(PW),{c:'tmb',a:'end',s:3,n:3,hot:[3]})}
    ${D.txt(394,by(.5)+4,'0,5',{c:'t2',a:'end',s:3,n:3,hot:[3],size:10.5})}${D.txt(394,by(1)+4,'1',{c:'t2',a:'end',s:3,n:3,hot:[3],size:10.5})}${D.txt(394,512,'0',{c:'t2',a:'end',s:3,n:3,hot:[3],size:10.5})}
    ${[-6,0,6].map(d=>D.txt(bx(d),524,d<0?'−'+(-d):String(d),{c:'t2',s:3,n:3,hot:[3],size:10.5})).join('')}
    ${D.txt(518,542,'Δ = r(chosen) − r(rejected)',{c:'t2',s:3,n:3,hot:[3]})}
    ${D.txt(518,559,'perda −ln σ(Δ) = '+pt(LOSS),{c:'tmb',s:3,n:3,hot:[3]})}
    <!-- 4 · viés de comprimento -->
    ${D.plate({x:676,y:314,w:268,h:252,label:'VIÉS DE COMPRIMENTO',s:4,n:4,hot:[4]})}
    ${D.txt(692,350,'A · diferenças balanceadas',{c:'tmb',a:'start',s:4,n:4,hot:[4]})}
    ${bars(DA,404,696,4,.85,1.4)}
    ${line(692,404,924,404,4,{w:1})}
    ${D.txt(810,440,'média Δ = '+(MA>0?'+':'')+pt(MA,1)+' palavras',{c:'t2',s:4,n:4,hot:[4]})}
    ${D.txt(692,470,'B · chosen sempre mais longo',{c:'tmb',a:'start',s:4,n:4,hot:[4]})}
    ${bars(DB,540,696,4,.85,1.1)}
    ${line(692,540,924,540,4,{w:1})}
    ${D.txt(810,558,'média Δ = +'+pt(MB,1)+': aprende verbosidade',{c:'t2',s:4,n:4,hot:[4]})}
    `;
  },
  steps:[
    {t:'Tripla', d:'$(x,\\,y_w,\\,y_l)$', cap:'Um dataset de preferência guarda <b>triplas</b>: o prompt x, a resposta preferida y_w (chosen) e a rejeitada y_l (rejected). Ele não diz qual é a resposta certa, só qual é a melhor das duas.',
      sym:[['y_w','chosen: a resposta preferida'],['y_l','rejected: a rejeitada']]},
    {t:'Origem dos pares', d:'autor × modelo SFT', cap:'No LLM Twin, a <b>chosen</b> vem do texto real do autor e a <b>rejected</b> é gerada pelo modelo SFT para o mesmo prompt. Assim o contraste é justamente o estilo: genérico contra o do autor.',
      sym:[['x','o mesmo prompt nos dois lados'],['\\pi_{\\text{SFT}}','gera a rejected']]},
    {t:'Filtros de qualidade', d:'$0{,}2<\\cos<0{,}95$', cap:'Um filtro de qualidade descarta pares com similaridade de cosseno entre chosen e rejected fora de 0,2 a 0,95, ou com menos de 30 palavras. Dos 4 pares do exemplo, só 1 passa (o B).',
      ex:'\\cos_B=0{,}62\\in(0{,}2;\\,0{,}95),\\ 54>30'},
    {t:'Bradley–Terry', d:'$\\sigma(r_w-r_l)$', cap:'Cada resposta tem uma <b>recompensa</b> latente r, e a probabilidade de preferir y_w é a sigmoide da diferença. Com r_w = 1,2 e r_l = −0,4, Δ = 1,6 e P = 0,83; a perda do reward model é 0,18.',
      ex:'\\sigma(1{,}6)=0{,}83,\\quad-\\ln0{,}83=0{,}18'},
    {t:'Viés de comprimento', d:'$\\Delta_{\\text{palavras}}$', cap:'Se a chosen é sempre mais longa, o modelo aprende só a ficar verborrágico. Audite a diferença de comprimento: média +1,0 palavra é equilibrada; +40,0 é viés de verbosidade.',
      ex:'\\bar\\Delta_A=+1{,}0,\\quad\\bar\\Delta_B=+40{,}0'},
    {t:'Destino dos pares', d:'RLHF ou DPO', cap:'Os mesmos pares treinam um <b>reward model</b> r_φ, que depois guia o PPO (RLHF), ou entram direto na perda do DPO, em que a própria política funciona como recompensa implícita.',
      sym:[['r_\\varphi','reward model treinado nos pares'],['\\pi_\\theta','política alinhada']], ms:5200}
  ],
  fm:[
    {n:0, tex:'\\mathcal{D}=\\{(x^{(i)},\\,y_w^{(i)},\\,y_l^{(i)})\\}_{i=1}^{N}', lbl:'dataset de preferência: N triplas'},
    {n:1, tex:'y_w\\sim p_{\\text{autor}},\\quad y_l\\sim\\pi_{\\text{SFT}}(\\cdot\\mid x)', lbl:'origem da chosen e da rejected'},
    {n:2, tex:'0{,}2<\\cos\\!\\big(E(y_w),E(y_l)\\big)<0{,}95', lbl:'filtro de similaridade (embeddings E)'},
    {n:3, tex:'P(y_w\\succ y_l\\mid x)=\\sigma\\big(r_w-r_l\\big)', lbl:'modelo de Bradley–Terry'},
    {n:3, tex:'\\mathcal{L}_{\\text{RM}}=-\\log\\sigma\\big(r_w-r_l\\big)', lbl:'perda do reward model'},
    {n:4, tex:'\\bar\\Delta=\\tfrac1N\\sum_i\\big(|y_w^{(i)}|-|y_l^{(i)}|\\big)', lbl:'diferença média de comprimento (palavras)'},
    {n:5, tex:'r_\\varphi\\ \\text{(RLHF)}\\qquad\\text{ou}\\qquad r=\\beta\\log\\tfrac{\\pi_\\theta}{\\pi_{\\text{ref}}}\\ \\text{(DPO)}', lbl:'recompensa explícita ou implícita'}
  ],
  charts:[
    {name:'P(chosen ≻ rejected)', prov:'calc', note:'σ(Δr) para Δr de −6 a 6 (fórmula de Bradley–Terry). Diferença 0 é indiferença (0,5); com Δr = 1,6, do exemplo, a probabilidade de preferir a chosen é 0,83.',
      fn: api => { const ds = Array.from({length:121},(_,i)=>-6+i*.1);
        return DL.C.lines({xmin:-6, xmax:6, ymin:0, ymax:1, xl:'r(chosen) − r(rejected)', yl:'P(chosen ≻ rejected)', xt:[-6,-4,-2,0,2,4,6], yt:[0,.25,.5,.75,1], xf:v=>String(v).replace('-','−'), yf:v=>String(v).replace('.',','), tf:v=>api.nf(v,3),
          series:[{name:'σ(Δr)', pts:ds.map(d=>[d,sg(d)]), col:DL.SER[0]},{name:'indiferença', pts:[[-6,.5],[6,.5]], col:'#8a96a3', dash:[5,4], w:1.5}],
          points:[{x:DR, y:PW, label:'Δr = 1,6 · 0,83', dx:-8, dy:-10, align:'right'}]})(api); }},
    {name:'Perda do reward model', prov:'calc', note:'−ln σ(Δr): quando a chosen recebe recompensa bem maior que a rejected a perda some; se o modelo inverte a ordem (Δr < 0), a perda cresce quase linearmente.',
      fn: api => { const ds = Array.from({length:121},(_,i)=>-6+i*.1);
        return DL.C.lines({xmin:-6, xmax:6, ymin:0, ymax:6.2, xl:'r(chosen) − r(rejected)', yl:'perda −ln σ(Δr)', xt:[-6,-4,-2,0,2,4,6], yt:[0,2,4,6], xf:v=>String(v).replace('-','−'), yf:v=>String(v), tf:v=>api.nf(v,3),
          series:[{name:'−ln σ(Δr)', pts:ds.map(d=>[d,-Math.log(sg(d))]), col:DL.SER[1]}],
          points:[{x:DR, y:LOSS, label:'0,18', dx:8, dy:-10}]})(api); }}
  ],
  cards:{
    oque:'Um conjunto de triplas (prompt, chosen, rejected) que ensina o que é melhor. O modelo de Bradley–Terry liga a diferença de recompensa à probabilidade de preferência.',
    intuicao:'É um teste cego de sabor: ninguém descreve a receita perfeita, só aponta qual de duas é melhor, e o gosto (estilo, tom, concisão) emerge de milhares de escolhas.',
    quando:'Depois do SFT, para ajustar estilo, segurança e ausência de alucinação, que são difíceis de demonstrar e fáceis de comparar.',
    limite:'Viés de comprimento, pares triviais ou quase idênticos e anotadores discordantes viram comportamento do modelo; filtre e audite.',
    custo:'Pares sintéticos custam uma geração por prompt; preferências humanas exigem anotação, o gargalo clássico do RLHF.'
  },
  refs:[
    {k:'paper', t:'Bradley, R. A.; Terry, M. E. (1952). Rank Analysis of Incomplete Block Designs: I. The Method of Paired Comparisons. Biometrika, 39(3/4), 324-345.'},
    {k:'paper', t:'Christiano, P. et al. (2017). Deep Reinforcement Learning from Human Preferences. NeurIPS 2017. arXiv:1706.03741.', u:'https://arxiv.org/abs/1706.03741'},
    {k:'paper', t:'Ouyang, L. et al. (2022). Training language models to follow instructions with human feedback. NeurIPS 2022. arXiv:2203.02155.', u:'https://arxiv.org/abs/2203.02155'},
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'}
  ],
  books:[]
});
})();
