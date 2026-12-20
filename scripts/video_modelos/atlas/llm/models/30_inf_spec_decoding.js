/* Speculative decoding — Leviathan, Kalman & Matias (2022); Chen et al. (2023). Exemplo numérico ilustrativo (q, p e u escolhidos à mão);
   curvas calculadas com E[tokens] = (1 − α^{γ+1}) / (1 − α). */
(function(){
const ET = (a,g)=>(1-Math.pow(a,g+1))/(1-a);
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);

DL.model({
  id:'spec_decoding', name:'Speculative decoding', full:'Rascunho barato, verificação paralela e aceitação por rejeição', year:2022,
  authors:'Yaniv Leviathan, Matan Kalman & Yossi Matias', venue:'ICML 2023',
  fam:'inf', tipo:'gen', apps:['nlp','gen'],
  summary:'Um modelo pequeno chuta os próximos tokens e o grande confere todos numa passada só. Os acertos saem quase de graça e a saída continua exatamente a do modelo grande.',
  diaTitle:'draft propõe γ tokens, alvo verifica em paralelo, aceitação min(1, p/q)',
  vb:'0 0 960 560',
  legend:['box','op','edge'],
  diagram: D => {
    const sb = D.sb, E = edgeOf(D);
    const dx = [610,704,798,892], DW = ['as','chaves','e','pesos'];
    const Q = ['0,62','0,55','0,71','0,40'], Pp = ['0,70','0,60','0,65','0,08'];
    /* tabela de aceitação */
    const R = [['as','0,62','0,70','1','0,41','✓'],['chaves','0,55','0,60','1','0,77','✓'],['e','0,71','0,65','0,92','0,35','✓'],['pesos','0,40','0,08','0,20','0,63','✗']];
    const cx = [362,420,470,528,584,626];
    let tab = ['token','q','p','min(1, p/q)','u',''].map((h,j)=>D.txt(cx[j],384,h,{c:'t2',s:3,n:3,hot:[3]})).join('');
    R.forEach((r,i)=>{ const y = 410+i*26;
      tab += `<rect x="326" y="${y-16}" width="312" height="22" rx="4" fill="var(--bc)" fill-opacity="${i===3?.16:.06}" ${D.dat({s:3,n:3,hot:[]})}/>`;
      r.forEach((v,j)=>{ tab += D.txt(cx[j], y, v, {c:j===0||j===5?'tmb':'tm', s:3, n:3, hot:(i===3||j===5)?[3]:[]}); }); });
    /* correção: p (cheia) e q (clara) por candidato */
    const C = [['pesos',.08,.40,'0'],['valores',.74,.30,'0,44'],['dados',.10,.20,'0']];
    let cor = '';
    C.forEach(([t,p,q,r],i)=>{ const y = 384+i*36;
      cor += D.txt(744, y+12, t, {c:'tm', a:'end', s:4, n:4, hot:i===1?[4]:[]});
      cor += `<rect class="grx" x="752" y="${y}" width="${(p*150).toFixed(1)}" height="10" rx="2" fill="var(--bc)" fill-opacity=".9" ${D.dat({s:4,n:4})}/>`;
      cor += `<rect class="grx" x="752" y="${y+13}" width="${(q*150).toFixed(1)}" height="10" rx="2" fill="var(--bc)" fill-opacity=".32" ${D.dat({s:4,n:4})}/>`;
      cor += D.txt(934, y+16, r, {c:i===1?'tmb':'tm', a:'end', s:4, n:4, hot:i===1?[4]:[]}); });
    /* mini curva E[tokens] × γ (α = 0,75) */
    const gx = g=>56+(g-1)/9*222, gy = v=>420-v*26.5;
    const pts = Array.from({length:10},(_,i)=>[gx(i+1), gy(ET(.75,i+1))]);
    return `
    <!-- gargalo -->
    ${D.plate({x:16,y:30,w:284,h:222,label:'GARGALO DO DECODE',s:0,n:0,hot:[0]})}
    ${D.box({x:34,y:62,w:112,h:64,c:'dark',t:'pesos',sub:'8B × 2 B = 16 GB',s:0,n:0,fs:13})}
    ${E([[146,94],[192,94]],{s:0,n:0,thick:true,label:'16 GB',lx:169,ly:86})}
    ${D.grid({x:196,y:62,rows:4,cols:5,cell:14,gap:4,s:0,n:0,vals:(i,j)=>(i+j)%4===0?.75:.12,badge:false})}
    ${D.txt(90,148,'memória HBM',{c:'t2',s:0,n:0,hot:[0]})}
    ${D.txt(239,148,'SMs (cálculo)',{c:'t2',s:0,n:0,hot:[0]})}
    ${D.txt(158,182,'16 GB ÷ 2 TB/s ≈ 8 ms',{c:'tmb',s:0,n:0,hot:[0]})}
    ${D.txt(158,204,'por token gerado',{c:'t2',s:0,n:0,hot:[0]})}
    ${D.txt(158,228,'cálculo quase ocioso',{c:'t2',s:0,n:0,hot:[0]})}
    <!-- rascunho -->
    ${D.plate({x:316,y:30,w:628,h:142,label:'RASCUNHO · DRAFT PROPÕE γ = 4',s:1,n:1,hot:[1]})}
    ${D.tokens({id:'pre',x:330,y:96,words:['…','KV','cache','guarda'],w:50,h:26,gap:6,s:1,n:1,hot:[]})}
    ${D.tokens({id:'dr',x:566,y:96,words:DW,w:88,h:26,gap:6,s:1,n:1})}
    ${dx.map((x,i)=>D.box({x:x-26,y:46,w:52,h:24,t:sb('M','q'),m:true,fs:15,s:1,n:1,badge:i===0?undefined:false})
      + E([[x,70],[x,94]],{s:1,n:1,flow:false})
      + (i<3?E([[x+26,58],[dx[i+1]-28,58]],{s:1,n:1,flow:false}):'')
      + D.txt(x,144,'q = '+Q[i],{c:'tm',s:1,n:1,hot:[1]})).join('')}
    ${D.txt(439,144,'prefixo',{c:'t2',s:1,n:1,hot:[]})}
    <!-- verificação -->
    ${E([[439,156],[439,212]],{s:2,n:2})}
    ${D.plate({x:316,y:186,w:628,h:150,label:'VERIFICAÇÃO · ALVO EM 1 PASSADA',s:2,n:2,hot:[2]})}
    ${D.box({x:330,y:214,w:600,h:36,t:sb('M','p')+' · 8B · 5 posições em paralelo',fs:13.5,s:2,n:2})}
    ${dx.map((x,i)=>E([[x,250],[x,266]],{s:2,n:2,flow:false})+D.txt(x,284,'p = '+Pp[i],{c:'tmb',s:2,n:2,hot:[2]})).join('')}
    ${E([[439,250],[439,266]],{s:2,n:2,flow:false})}
    ${D.txt(439,284,'5ª: bônus',{c:'tmb',s:2,n:2,hot:[2]})}
    ${D.txt(630,318,'custo ≈ gerar 1 token: os pesos são lidos uma vez',{c:'t2',s:2,n:2,hot:[2]})}
    <!-- aceitação -->
    ${D.plate({x:316,y:352,w:330,h:192,label:'ACEITAÇÃO · min(1, p/q)',s:3,n:3,hot:[3]})}
    ${tab}
    ${D.txt(481,518,'aceita 3 e para no primeiro ✗',{c:'t2',s:3,n:3,hot:[3]})}
    <!-- correção -->
    ${D.plate({x:662,y:352,w:282,h:192,label:'CORREÇÃO NA POSIÇÃO 4',s:4,n:4,hot:[4]})}
    ${D.txt(934,376,'(p − q)⁺',{c:'tm',a:'end',s:4,n:4,hot:[4],size:10.5})}
    ${cor}
    ${D.txt(803,498,'cheia: p (alvo) · clara: q (draft)',{c:'t2',s:4,n:4,hot:[4]})}
    ${D.txt(803,522,'reamostra → “valores”',{c:'tmb',s:4,n:4,hot:[4]})}
    <!-- ganho -->
    ${D.plate({x:16,y:270,w:284,h:274,label:'GANHO ESPERADO',s:5,n:5,hot:[5]})}
    <line x1="56" y1="420" x2="284" y2="420" stroke="#8d99a7" stroke-width="1" ${D.dat({s:5,n:5,hot:[]})}/>
    <line x1="56" y1="${gy(4)}" x2="284" y2="${gy(4)}" stroke="#8d99a7" stroke-width="1" stroke-dasharray="4 3" ${D.dat({s:5,n:5,hot:[]})}/>
    ${D.txt(284,gy(4)-6,'teto 1/(1 − α) = 4',{c:'tm',a:'end',s:5,n:5,hot:[5],size:10.5})}
    ${D.curve('M'+pts.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' L'),{s:5,n:5,hot:[5]})}
    ${pts.map((p,i)=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${i===3?5:3}" fill="var(--bc)" ${D.dat({s:5,n:5})}/>`).join('')}
    ${D.txt(gx(4)+8,gy(ET(.75,4))+20,'γ = 4 → 3,05',{c:'tmb',a:'start',s:5,n:5,hot:[5]})}
    ${D.txt(56,436,'γ = 1',{c:'tm',a:'start',s:5,n:5,size:10})}${D.txt(284,436,'γ = 10',{c:'tm',a:'end',s:5,n:5,size:10})}
    ${D.txt(56,300,'E[tokens], α = 0,75',{c:'t2',a:'start',s:5,n:5,hot:[5]})}
    ${D.tokens({id:'out',x:24,y:450,words:['as','chaves','e','valores'],w:62,h:26,gap:6,s:5,n:5})}
    ${D.txt(158,500,'4 tokens numa só passada do alvo',{c:'t2',s:5,n:5,hot:[5]})}
    ${D.txt(158,522,'saída com a distribuição exata de p',{c:'t2',s:5,n:5,hot:[5]})}
    `;
  },
  steps:[
    {t:'Gargalo de banda', d:'16 GB lidos por token', cap:'Gerar um token exige ler todos os pesos da HBM: 8B parâmetros × 2 bytes = 16 GB, cerca de 8 ms a 2 TB/s, com o cálculo quase ocioso. Conferir vários tokens de uma vez custa quase o mesmo que gerar um.',
      ex:'16\\,\\text{GB}\\div2\\,\\text{TB/s}\\approx8\\,\\text{ms por token}'},
    {t:'Rascunho', d:'draft propõe $\\gamma=4$', cap:'Um modelo pequeno (draft) gera 4 tokens em sequência, barato, e guarda a probabilidade q que deu a cada um. Para continuar “O KV cache guarda”, ele propõe “as chaves e pesos”.',
      ex:'q=(0{,}62;\\,0{,}55;\\,0{,}71;\\,0{,}40)'},
    {t:'Verificação', d:'1 passada do alvo', cap:'O modelo grande (alvo) processa o prefixo e os 4 rascunhos numa única passada paralela e devolve p em cada posição, mais uma 5ª distribuição de bônus. Os pesos são lidos uma vez só.',
      ex:'p=(0{,}70;\\,0{,}60;\\,0{,}65;\\,0{,}08)'},
    {t:'Aceitar ou rejeitar', d:'$\\min(1,\\,p/q)$', cap:'Cada rascunho é aceito com probabilidade min(1, p/q), comparada a um u uniforme. “as” e “chaves” passam direto (p > q), “e” passa com 0,92 e “pesos” cai, porque 0,63 > 0,20.',
      ex:'u=0{,}63>\\min(1;\\,0{,}08/0{,}40)=0{,}20'},
    {t:'Correção', d:'$(p-q)^+$', cap:'No primeiro rejeitado, o token é reamostrado da diferença positiva p − q, renormalizada, e o resto do rascunho é descartado. Essa regra garante que a saída siga exatamente a distribuição do alvo.',
      ex:'(p-q)^+=(0;\\,0{,}44;\\,0)\\Rightarrow\\text{“valores”}'},
    {t:'Ganho esperado', d:'$\\alpha=0{,}75$, $\\gamma=4$', cap:'Com taxa de aceitação α = 0,75 e γ = 4, cada passada do alvo rende em média 3,05 tokens, com teto de 1/(1 − α) = 4. O ganho satura rápido: o γ ideal costuma ficar entre 3 e 6.',
      ex:'\\frac{1-0{,}75^{5}}{1-0{,}75}=3{,}05', ms:5200}
  ],
  fm:[
    {n:0, tex:'t_{\\text{token}}\\approx\\frac{\\text{bytes dos pesos}}{\\text{banda da HBM}}=\\frac{16\\,\\text{GB}}{2\\,\\text{TB/s}}', lbl:'decode limitado por memória, não por cálculo'},
    {n:1, tex:'\\tilde x_i\\sim q(\\cdot\\mid x,\\tilde x_{<i}),\\quad i=1,\\dots,\\gamma', lbl:'o draft propõe γ tokens em sequência'},
    {n:2, tex:'p(\\cdot\\mid x,\\tilde x_{<i}),\\quad i=1,\\dots,\\gamma+1', lbl:'o alvo avalia γ + 1 posições numa passada'},
    {n:3, tex:'\\text{aceita }\\tilde x\\;\\text{ se }\\;u<\\min\\!\\Big(1,\\frac{p(\\tilde x)}{q(\\tilde x)}\\Big)', lbl:'aceitação por amostragem de rejeição'},
    {n:4, tex:'x\\sim\\frac{\\max(0,\\,p-q)}{\\sum_{x}\\max(0,\\,p-q)}', lbl:'reamostragem no primeiro rejeitado'},
    {n:5, tex:'\\mathbb{E}[\\text{tokens}]=\\frac{1-\\alpha^{\\gamma+1}}{1-\\alpha}', lbl:'tokens esperados por passada do alvo'}
  ],
  charts:[
    {name:'Tokens por passada × γ', prov:'calc', note:'Tokens esperados por passada do modelo alvo, E = (1 − α<sup>γ+1</sup>)/(1 − α), para três taxas de aceitação. Cada curva satura no teto 1/(1 − α): com α = 0,75, passar de γ = 4 para γ = 8 rende só +0,8 token.',
      fn: api => { const G = Array.from({length:12},(_,i)=>i+1);
        return DL.C.lines({xmin:1, xmax:12, ymin:0, ymax:10, xl:'γ (tokens propostos pelo draft)', yl:'tokens por passada', xt:[1,2,4,6,8,10,12], yt:[0,2,4,6,8,10], endLabels:true, tf:v=>api.nf(v,2),
          series:[.6,.75,.9].map((a,i)=>({name:'α = '+String(a).replace('.',','), pts:G.map(g=>[g, ET(a,g)]), col:DL.SER[i]})),
          points:[{x:4, y:ET(.75,4), col:DL.SER[1], label:'3,05', dy:-8}]})(api); }},
    {name:'Ganho em tempo', prov:'calc', note:'Fator de redução do tempo total (Leviathan et al., 2023, Teorema 3.8): (1 − α<sup>γ+1</sup>) / ((1 − α)(γc + 1)), com custo relativo do draft c = 0,05. Há um γ ótimo: rascunhos longos demais custam mais do que rendem.',
      fn: api => { const G = Array.from({length:12},(_,i)=>i+1), c = .05;
        return DL.C.lines({xmin:1, xmax:12, ymin:1, ymax:5, xl:'γ', yl:'aceleração (×)', xt:[1,2,4,6,8,10,12], yt:[1,2,3,4,5], endLabels:true, tf:v=>api.nf(v,2)+'×',
          series:[.6,.75,.9].map((a,i)=>({name:'α = '+String(a).replace('.',','), pts:G.map(g=>[g, ET(a,g)/(g*c+1)]), col:DL.SER[i]}))})(api); }}
  ],
  cards:{
    oque:'Um modelo pequeno propõe γ tokens e o modelo grande os verifica numa única passada; uma regra de aceitação por amostragem de rejeição preserva a distribuição exata do modelo grande.',
    intuicao:'Um estagiário rascunha a frase e o especialista só confere: quando o rascunho acerta, vários tokens saem pelo preço de um; quando erra, o especialista corrige na hora.',
    quando:'Decode limitado por banda com lote pequeno; saídas que repetem o contexto (RAG, código, extração), onde até o prompt lookup acerta muito.',
    limite:'Com lote grande a GPU já está ocupada e o ganho some; o draft precisa do mesmo tokenizador; α baixo desperdiça trabalho do draft.',
    custo:'Por passada: γ chamadas do draft (custo c cada) e 1 do alvo. Ganho em tempo ≈ (1 − α<sup>γ+1</sup>) / ((1 − α)(γc + 1)).'
  },
  refs:[
    {k:'paper', t:'Leviathan, Y.; Kalman, M.; Matias, Y. (2023). Fast Inference from Transformers via Speculative Decoding. ICML 2023. arXiv:2211.17192.', u:'https://arxiv.org/abs/2211.17192'},
    {k:'paper', t:'Chen, C.; Borgeaud, S.; Irving, G.; Lespiau, J.-B.; Sifre, L.; Jumper, J. (2023). Accelerating Large Language Model Decoding with Speculative Sampling. arXiv:2302.01318.', u:'https://arxiv.org/abs/2302.01318'},
    {k:'paper', t:'Cai, T. et al. (2024). Medusa: Simple LLM Inference Acceleration Framework with Multiple Decoding Heads. ICML 2024. arXiv:2401.10774.', u:'https://arxiv.org/abs/2401.10774'},
    {k:'paper', t:'Li, Y.; Wei, F.; Zhang, C.; Zhang, H. (2024). EAGLE: Speculative Sampling Requires Rethinking Feature Uncertainty. ICML 2024. arXiv:2401.15077.', u:'https://arxiv.org/abs/2401.15077'},
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'}
  ],
  books:[]
});
})();
