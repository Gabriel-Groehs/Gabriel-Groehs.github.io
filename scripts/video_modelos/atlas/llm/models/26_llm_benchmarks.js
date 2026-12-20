/* Avaliação de LLMs: benchmarks, juízes e estatística (Hendrycks et al., 2020; Zheng et al., 2023; Miller, 2024; Chen et al., 2021).
   Exemplo (ilustrativo): modelo base × fine-tuned. Geral: MMLU, n = 14 042 itens. Domínio: 200 itens, base 0,66 e fine-tuned 0,74, mesmos itens:
   120 certos nos dois, 12 só no base, 28 só no fine-tuned, 40 errados nos dois. Juiz: nota de 1 a 5. pass@k: n = 20 amostras, c = 3 corretas. */
(function(){
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);
const pt = (v,d=2) => v.toFixed(d).replace('.',',').replace('-','−');
const int = v => Math.round(v).toLocaleString('pt-BR');
/* fonte única dos números */
const C11 = 120, B10 = 12, B01 = 28, C00 = 40, N = C11+B10+B01+C00;
const PA = (C11+B10)/N, PB = (C11+B01)/N, DIFF = PB-PA;                              // 0,66 ; 0,74 ; +0,08
const se = (p,n) => Math.sqrt(p*(1-p)/n), hw = (p,n) => 1.96*se(p,n);
const SEP = Math.sqrt(PA*(1-PA)/N + PB*(1-PB)/N), HWU = 1.96*SEP;               // não pareado
const SED = Math.sqrt(((B01+B10)/N - DIFF*DIFF)/N), HWP = 1.96*SED;                    // pareado
const MCN = (B01-B10)**2/(B01+B10);                                              // 6,4 (p ≈ 0,011)
const comb = (n,k) => { if (k<0||k>n) return 0; let r = 1; for (let i=1;i<=k;i++) r = r*(n-k+i)/i; return r; };
const NS = 20, CS = 3, passk = k => 1 - comb(NS-CS,k)/comb(NS,k);
const SCORE = [3.6,3.9,4.3];

DL.model({
  id:'benchmarks', name:'Avaliação de LLMs', full:'Benchmarks, LLM-as-a-judge e estatística: IC, teste pareado e pass@k',
  year:2020, authors:'Hendrycks et al.; Zheng et al.; Miller; Chen et al.', venue:'ICLR 2021 (MMLU); NeurIPS 2023 (MT-Bench)',
  fam:'llm', tipo:'sup', apps:['nlp','gen'],
  summary:'Avaliar um LLM é medir capacidade geral, de domínio e da tarefa. Diferenças pequenas costumam ser ruído: só intervalo de confiança, teste pareado e juízes calibrados dizem o que é ganho real.',
  diaTitle:'três instrumentos, IC, teste pareado, LLM-juiz, vieses e pass@k',
  vb:'0 0 960 580',
  legend:['box','edge'],
  diagram: D => {
    const E = edgeOf(D);
    const line = (x1,y1,x2,y2,s,o={}) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--bc)" stroke-width="${o.w||1.4}"${o.dash?' stroke-dasharray="5 4"':''} ${D.dat({s,n:s,hot:o.hot})}/>`;
    const dot = (x,y,s,r=5.5) => `<circle cx="${x.toFixed(1)}" cy="${y}" r="${r}" fill="var(--bc)" ${D.dat({s,n:s})}/>`;
    /* floresta: p 0,5..0,9 → x 424..674 */
    const fx = p => 424+(p-.5)/.4*250;
    const whisk = (p,h,y,s,txt) => line(fx(p-h),y,fx(p+h),y,s,{w:3}) + line(fx(p-h),y-6,fx(p-h),y+6,s,{w:2}) + line(fx(p+h),y-6,fx(p+h),y+6,s,{w:2}) + dot(fx(p),y,s) + D.txt(692,y+4,'±'+pt(h*100,1),{c:'t2',a:'end',s,n:s,hot:[s],size:11});
    /* pareado: Δ −0,10..0,20 → x 48..348 */
    const px = d => 48+(d+.10)/.30*300;
    const pw = (c,y,s) => line(px(DIFF-c),y,px(DIFF+c),y,s,{w:3}) + line(px(DIFF-c),y-6,px(DIFF-c),y+6,s,{w:2}) + line(px(DIFF+c),y-6,px(DIFF+c),y+6,s,{w:2}) + dot(px(DIFF),y,s);
    const cell = (x,y,v,s,c,t) => D.box({x,y,w:80,h:42,t:String(v),sub:t,fs:16,s,n:s,badge:false,c});
    const sq = (i,j) => (i*10+j) < CS ? .95 : .12;
    return `
    <!-- 0 · três instrumentos -->
    ${D.plate({x:16,y:30,w:300,h:262,label:'TRÊS INSTRUMENTOS',s:0,n:0,hot:[0]})}
    ${D.txt(166,58,'base → fine-tuned (exemplo)',{c:'t2',s:0,n:0,hot:[0]})}
    ${D.box({x:30,y:68,w:272,h:48,t:'geral · MMLU',sub:'0,652 → 0,648 · n = '+int(14042),fs:13,s:0,n:0})}
    ${D.box({x:30,y:126,w:272,h:48,t:'domínio',sub:pt(PA)+' → '+pt(PB)+' · n = '+N,fs:13,s:0,n:0,badge:false})}
    ${D.box({x:30,y:184,w:272,h:48,t:'tarefa · nota do juiz (1 a 5)',sub:'3,4 → 4,1 · n = 200',fs:13,s:0,n:0,badge:false})}
    ${D.txt(166,256,'esqueceu? ganhou? soa como o autor?',{c:'tmb',s:0,n:0,hot:[0],size:11.5})}
    ${D.txt(166,276,'valores ilustrativos do exemplo',{c:'t2',s:0,n:0,hot:[0],size:10.5})}
    <!-- 1 · erro padrão e IC -->
    ${E([[316,150],[332,150]],{s:1,n:1,flow:false})}
    ${D.plate({x:332,y:30,w:368,h:262,label:'ERRO PADRÃO E IC DE 95%',s:1,n:1,hot:[1]})}
    ${D.txt(346,72,'base A · n = '+N,{c:'t2',a:'start',s:1,n:1,hot:[1],size:11})}${whisk(PA,hw(PA,N),84,1)}
    ${D.txt(346,108,'fine-tuned B · n = '+N,{c:'t2',a:'start',s:1,n:1,hot:[1],size:11})}${whisk(PB,hw(PB,N),120,1)}
    ${line(346,138,686,138,1,{w:1})}
    ${D.txt(346,158,'A · n = '+int(2000),{c:'t2',a:'start',s:1,n:1,hot:[1],size:11})}${whisk(PA,hw(PA,2000),170,1)}
    ${D.txt(346,194,'B · n = '+int(2000),{c:'t2',a:'start',s:1,n:1,hot:[1],size:11})}${whisk(PB,hw(PB,2000),206,1)}
    ${line(424,226,674,226,1)}
    ${[.5,.6,.7,.8,.9].map(p=>line(fx(p),226,fx(p),231,1)+D.txt(fx(p),246,pt(p,1),{c:'t2',s:1,n:1,hot:[1],size:10.5})).join('')}
    ${D.txt(516,266,'IC = p ± 1,96·√(p(1−p)/n)',{c:'tmb',s:1,n:1,hot:[1]})}
    ${D.txt(516,284,'10× mais itens: IC só 3,2× mais estreito',{c:'t2',s:1,n:1,hot:[1],size:10.5})}
    <!-- 5 · pass@k -->
    ${E([[700,150],[716,150]],{s:5,n:5,flow:false})}
    ${D.plate({x:716,y:30,w:228,h:262,label:'PASS@K · CÓDIGO',s:5,n:5,hot:[5]})}
    ${D.grid({x:742,y:56,rows:2,cols:10,cell:15,gap:2,s:5,n:5,vals:sq,badge:false})}
    ${D.txt(830,112,'n = '+NS+' amostras · c = '+CS+' corretas',{c:'t2',s:5,n:5,hot:[5]})}
    ${D.bars({x:760,y:136,w:140,h:84,vals:[1,5,10].map(passk),max:1,gap:12,labels:['k = 1','k = 5','k = 10'],lsize:10.5,vlabels:[1,5,10].map(k=>pt(passk(k))),s:5,n:5})}
    ${D.txt(830,254,'1 − C(n−c, k) / C(n, k)',{c:'tmb',s:5,n:5,hot:[5]})}
    ${D.txt(830,274,'ao menos 1 de k acerta',{c:'t2',s:5,n:5,hot:[5],size:10.5})}
    <!-- 2 · teste pareado -->
    ${D.plate({x:16,y:314,w:360,h:252,label:'TESTE PAREADO · MESMOS ITENS',s:2,n:2,hot:[2]})}
    ${D.txt(136,346,'B certo',{c:'tm',s:2,n:2,hot:[2]})}${D.txt(224,346,'B errado',{c:'tm',s:2,n:2,hot:[2]})}
    ${D.txt(30,382,'A certo',{c:'tm',a:'start',s:2,n:2,hot:[2]})}${D.txt(30,432,'A errado',{c:'tm',a:'start',s:2,n:2,hot:[2]})}
    ${cell(96,352,C11,2,'',' concordam')}${cell(184,352,B10,2,'dark','só A')}
    ${cell(96,402,B01,2,'dark','só B')}${cell(184,402,C00,2,'',' concordam')}
    ${D.txt(322,370,'discordantes',{c:'tmb',s:2,n:2,hot:[2],size:11})}${D.txt(322,388,B10+' + '+B01+' = '+(B10+B01),{c:'tmb',s:2,n:2,hot:[2],size:11})}${D.txt(322,410,'só eles decidem',{c:'t2',s:2,n:2,hot:[2],size:10.5})}
    ${line(px(0),468,px(0),522,2,{dash:true,w:1.2})}
    ${D.txt(40,468,'não pareado: ±'+pt(HWU*100,1)+' p.p.',{c:'t2',a:'start',s:2,n:2,hot:[2],size:11})}${pw(HWU,484,2)}
    ${D.txt(40,506,'pareado: ±'+pt(HWP*100,1)+' p.p.',{c:'tmb',a:'start',s:2,n:2,hot:[2],size:11})}${pw(HWP,520,2)}
    ${[-.1,0,.1,.2].map(d=>D.txt(px(d),544,(d>0?'+':d<0?'−':'')+Math.round(Math.abs(d)*100),{c:'t2',s:2,n:2,hot:[2],size:10.5})).join('')}
    ${D.txt(196,560,'IC de Δ = B − A (p.p.) · McNemar p ≈ 0,01',{c:'t2',s:2,n:2,hot:[2],size:10.5})}
    <!-- 3 · LLM-juiz -->
    ${D.plate({x:392,y:314,w:268,h:252,label:'LLM COMO JUIZ',s:3,n:3,hot:[3]})}
    ${D.box({x:408,y:348,w:236,h:36,t:'pergunta + resposta',sub:'+ rubrica explícita',fs:12.5,s:3,n:3})}
    ${E([[526,384],[526,402]],{s:3,n:3})}
    ${D.box({x:408,y:402,w:236,h:42,t:'juiz (LLM forte)',sub:'precisão, estilo, concisão: 1 a 5',fs:12.5,s:3,n:3,badge:false,c:'dark'})}
    ${E([[526,444],[526,462]],{s:3,n:3})}
    ${D.box({x:408,y:462,w:236,h:42,t:'JSON',sub:'accuracy 4 · style 5 · concise 3',fs:12.5,s:3,n:3,badge:false})}
    ${D.txt(526,530,'concorda razoavelmente com humanos',{c:'tmb',s:3,n:3,hot:[3],size:11})}
    ${D.txt(526,550,'calibre com uma amostra humana',{c:'t2',s:3,n:3,hot:[3],size:11})}
    <!-- 4 · vieses -->
    ${D.plate({x:676,y:314,w:268,h:252,label:'VIESES DO JUIZ',s:4,n:4,hot:[4]})}
    ${D.bars({x:704,y:352,w:118,h:58,vals:SCORE,max:5,gap:10,labels:['curta','média','longa'],lsize:10.5,vlabels:SCORE.map(v=>pt(v,1)),s:4,n:4})}
    ${D.txt(882,368,'mesma qualidade,',{c:'tmb',s:4,n:4,hot:[4],size:11})}${D.txt(882,385,'nota sobe com',{c:'tmb',s:4,n:4,hot:[4],size:11})}${D.txt(882,402,'o tamanho',{c:'tmb',s:4,n:4,hot:[4],size:11})}${D.txt(882,420,'(ilustrativo)',{c:'t2',s:4,n:4,hot:[4],size:10.5})}
    ${D.box({x:692,y:442,w:236,h:34,t:'posição',sub:'trocar a ordem das respostas',fs:12,s:4,n:4,badge:false})}
    ${D.box({x:692,y:482,w:236,h:34,t:'verbosidade',sub:'rubrica explícita + penalizar tamanho',fs:12,s:4,n:4,badge:false})}
    ${D.box({x:692,y:522,w:236,h:34,t:'auto-preferência',sub:'juiz de outra família',fs:12,s:4,n:4,badge:false})}
    `;
  },
  steps:[
    {t:'Três instrumentos', d:'geral, domínio, tarefa', cap:'Avaliar um LLM é medir <b>três coisas</b>: capacidade geral (o fine-tuning fez esquecer?), de domínio e da tarefa-alvo. No exemplo: MMLU 0,652 → 0,648, domínio 0,66 → 0,74 e nota do juiz 3,4 → 4,1.',
      ex:'\\Delta_{\\text{MMLU}}=0{,}648-0{,}652=-0{,}004'},
    {t:'Erro padrão e IC', d:'$p\\pm1{,}96\\,\\mathrm{SE}$', cap:'A acurácia em n itens tem erro padrão √(p(1−p)/n). Com 200 itens, 0,66 e 0,74 têm IC de ±6,6 e ±6,1 p.p., que se sobrepõem; com 2 000 itens, ±2,1 e ±1,9 separam os modelos.',
      ex:'\\mathrm{SE}_A=\\sqrt{0{,}66\\cdot0{,}34/200}=0{,}034'},
    {t:'Teste pareado', d:'mesmos itens', cap:'Se os mesmos itens avaliam os dois modelos, só os <b>discordantes</b> (12 e 28) contam. O IC pareado da diferença de +8 p.p. é ±6,1, contra ±8,9 do não pareado, e exclui o zero (McNemar p ≈ 0,01).',
      ex:'\\hat\\Delta=\\tfrac{28-12}{200}=+0{,}08'},
    {t:'LLM como juiz', d:'rubrica 1 a 5', cap:'Para saídas abertas, um modelo forte pontua cada resposta por uma <b>rubrica</b> (precisão, estilo, concisão, de 1 a 5) e devolve JSON. Concorda razoavelmente com humanos, mas precisa de calibração.',
      sym:[['J(x,y)','nota do juiz para a resposta y'],['\\text{rubrica}','critérios escritos de 1 a 5']]},
    {t:'Vieses do juiz', d:'posição, tamanho', cap:'O juiz tem vieses conhecidos: <b>posição</b>, <b>verbosidade</b> e auto-preferência. Respostas mais longas ganham nota maior com a mesma qualidade; mitigue trocando a ordem, com rubrica e juiz de outra família.',
      sym:[['\\lambda','penalidade por comprimento'],['|y|','tamanho da resposta']]},
    {t:'pass@k', d:'$1-\\binom{n-c}{k}/\\binom nk$', cap:'Para código, o <b>pass@k</b> não viesado usa n amostras e c corretas: a chance de ao menos uma entre k estar certa. Com n = 20 e c = 3, pass@1 = 0,15, pass@5 = 0,60 e pass@10 = 0,89.',
      ex:'1-\\tfrac{\\binom{17}{5}}{\\binom{20}{5}}=0{,}60', ms:5200}
  ],
  fm:[
    {n:0, tex:'\\Delta m=m_{\\text{ft}}-m_{\\text{base}}', lbl:'ganho em cada instrumento: geral, domínio, tarefa'},
    {n:1, tex:'\\mathrm{SE}=\\sqrt{\\hat p(1-\\hat p)/n}', lbl:'erro padrão de uma acurácia em n itens'},
    {n:1, tex:'\\mathrm{IC}_{95\\%}=\\hat p\\pm1{,}96\\,\\mathrm{SE}', lbl:'intervalo de confiança de 95%'},
    {n:2, tex:'\\hat\\Delta=\\tfrac{b_{01}-b_{10}}{n}', lbl:'diferença pareada: só os pares discordantes'},
    {n:2, tex:'\\mathrm{SE}_\\Delta=\\sqrt{\\tfrac{(b_{01}+b_{10})/n-\\hat\\Delta^2}{n}}', lbl:'erro padrão da diferença pareada'},
    {n:3, tex:'\\bar s=\\tfrac1n\\sum_{i=1}^{n}J(x_i,y_i;\\text{rubrica})', lbl:'nota média do juiz'},
    {n:4, tex:'s^{\\text{adj}}=s-\\lambda\\,|y|', lbl:'nota com penalidade de comprimento (λ)'},
    {n:5, tex:'\\text{pass@}k=1-\\tfrac{\\binom{n-c}{k}}{\\binom{n}{k}}', lbl:'pass@k não viesado (n amostras, c corretas)'}
  ],
  charts:[
    {name:'IC × tamanho do eval', prov:'calc', note:'Meia-largura do IC de 95%: 196·√(p(1−p)/n) pontos percentuais. Com p = 0,7 e n = 500 itens, ±4,0 p.p.: com 200 itens, diferenças de 3 a 4 p.p. estão dentro do ruído.',
      fn: api => { const ns = Array.from({length:40},(_,i)=>50+i*50);
        return DL.C.lines({xmin:50, xmax:2000, ymin:0, ymax:15, xl:'nº de itens no eval', yl:'± pontos percentuais (95%)', xt:[50,500,1000,1500,2000], yt:[0,5,10,15], xf:v=>int(v), yf:v=>String(v), tf:v=>api.nf(v,1)+' p.p.',
          series:[{name:'p = 0,7', pts:ns.map(n=>[n,196*se(.7,n)]), col:DL.SER[0]},{name:'p = 0,9', pts:ns.map(n=>[n,196*se(.9,n)]), col:DL.SER[1], dash:[5,4]}],
          marks:[{x:500, label:'n = 500 → ±4 p.p.'}]})(api); }},
    {name:'Pareado × não pareado', prov:'calc', note:'Meia-largura do IC de 95% da diferença de +8 p.p. entre dois modelos nos mesmos 200 itens: ±8,9 p.p. tratando as amostras como independentes e ±6,1 com o teste pareado, que exclui o zero.',
      fn: api => DL.C.bars({cats:['não pareado','pareado'], series:[{name:'meia-largura do IC (p.p.)', vals:[HWU*100,HWP*100]}], dec:1, unit:' p.p.', xl:'± p.p. (IC de 95% da diferença)', catHead:'Método', hl:[1], ref:{v:DIFF*100, label:'Δ = 8 p.p.'}, max:10})(api)},
    {name:'pass@k × k', prov:'calc', note:'pass@k = 1 − C(n−c,k)/C(n,k) com n = 20 amostras por problema e c corretas (c = 1, 3 e 6). Com c = 3, pass@1 = 0,15 e pass@10 = 0,89: gerar mais amostras compensa a taxa baixa.',
      fn: api => { const ks = Array.from({length:20},(_,i)=>i+1);
        const sr = c => ks.map(k=>[k, 1-comb(NS-c,k)/comb(NS,k)]);
        return DL.C.lines({xmin:1, xmax:20, ymin:0, ymax:1, xl:'k (amostras avaliadas)', yl:'pass@k', xt:[1,5,10,15,20], yt:[0,.25,.5,.75,1], xf:v=>String(v), yf:v=>String(v).replace('.',','), tf:v=>api.nf(v,2),
          series:[{name:'c = 1', pts:sr(1), col:DL.SER[2]},{name:'c = 3', pts:sr(3), col:DL.SER[0], w:3},{name:'c = 6', pts:sr(6), col:DL.SER[1]}],
          points:[{x:10, y:passk(10), label:'0,89', dx:8, dy:16}]})(api); }}
  ],
  cards:{
    oque:'Medir três coisas (capacidade geral, de domínio e da tarefa) com benchmarks, juízes LLM e estatística: intervalos de confiança, testes pareados e pass@k.',
    intuicao:'Uma prova só vale se você sabe a margem de erro da nota. Dois alunos com 66 e 74 em 200 questões podem empatar; com as mesmas questões e a conta certa, não.',
    quando:'Antes de registrar um modelo fine-tuned: compare com o modelo base nos mesmos itens, em um golden set versionado e congelado.',
    limite:'Benchmarks públicos podem estar no pré-treino (contaminação); juízes LLM preferem respostas longas; amostras pequenas escondem diferenças reais.',
    custo:'n itens por modelo e, no juiz, uma chamada a um LLM forte por resposta (e por ordem trocada); pass@k exige n amostras por problema.'
  },
  refs:[
    {k:'paper', t:'Hendrycks, D. et al. (2020). Measuring Massive Multitask Language Understanding. ICLR 2021. arXiv:2009.03300.', u:'https://arxiv.org/abs/2009.03300'},
    {k:'paper', t:'Zheng, L. et al. (2023). Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena. NeurIPS 2023. arXiv:2306.05685.', u:'https://arxiv.org/abs/2306.05685'},
    {k:'paper', t:'Miller, E. (2024). Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations. arXiv:2411.00640.', u:'https://arxiv.org/abs/2411.00640'},
    {k:'paper', t:'Chen, M. et al. (2021). Evaluating Large Language Models Trained on Code (pass@k). arXiv:2107.03374.', u:'https://arxiv.org/abs/2107.03374'},
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'}
  ],
  books:[]
});
})();
