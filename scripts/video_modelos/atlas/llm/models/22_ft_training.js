/* Treinamento supervisionado (SFT): perda, batch efetivo, agenda de lr, packing, memória e validação.
   Exemplo (config do livro, TRL SFTTrainer): 16 000 exemplos, 2 épocas, batch 4 × acumulação 8 × 1 GPU = 32, lr 2e-4, warmup 5% (50 de 1000 passos),
   cosseno até 1e-6, max_length 2048, eval a cada 100 passos. Memória: Rajbhandari et al. (ZeRO, 2019): 2 + 2 + 12 = 16 bytes/parâmetro em AdamW misto. */
(function(){
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);
const pt = (v,d=2) => v.toLocaleString('pt-BR',{minimumFractionDigits:d, maximumFractionDigits:d});
const int = v => Math.round(v).toLocaleString('pt-BR');
/* fonte única dos números */
const PR = [.62,.35,.80,.45,.90], NLP = PR.map(p=>-Math.log(p)), LSUM = NLP.reduce((a,b)=>a+b,0), LM = LSUM/PR.length, PPLV = Math.exp(LM);
const BG = 4, GA = 8, NG = 1, BEF = BG*GA*NG, NEX = 16000, EP = 2, TT = NEX*EP/BEF, TW = Math.round(.05*TT), ETA = 2e-4, ETAMIN = 1e-6;
const lr = t => t<TW ? ETA*t/TW : ETAMIN+(ETA-ETAMIN)/2*(1+Math.cos(Math.PI*(t-TW)/(TT-TW)));
const trn = e => .9+1.4*Math.exp(-2.2*e)-.12*e, val = e => 1.05+1.3*Math.exp(-2.4*e)+.11*Math.max(0,e-1.2)**2;
const SPE = TT/EP;                                              // passos por época
let BEST = 100; for (let s=100;s<=TT;s+=100) if (val(s/SPE) < val(BEST/SPE)) BEST = s;
const LEN = [700,900,400], MAXL = 2048, USED = LEN.reduce((a,b)=>a+b,0);
const P8 = 8.03e9, FT = P8*16/1e9, ADP = 41943040*16/1e9, LORAG = P8*2/1e9 + ADP, QL = P8*.5/1e9 + ADP;

DL.model({
  id:'training', name:'Treinamento SFT', full:'Perda, batch efetivo, agenda de lr, packing e memória no fine-tuning supervisionado',
  year:2022, authors:'Ouyang et al. (InstructGPT); Loshchilov & Hutter (SGDR)', venue:'NeurIPS 2022; ICLR 2017',
  fam:'ft', tipo:'sup', apps:['nlp','gen'],
  summary:'O SFT minimiza a entropia cruzada da próxima palavra nas respostas do dataset. Batch efetivo, warmup com cosseno, packing e validação decidem se o treino converge ou decora.',
  diaTitle:'perda, batch efetivo, validação, agenda de lr, packing e memória',
  vb:'0 0 960 580',
  legend:['box','edge'],
  diagram: D => {
    const E = edgeOf(D);
    const rect = (x,y,w,h,s,op,o={}) => `<rect class="grx" x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="var(--bc)" fill-opacity="${op}" ${D.dat({s,n:s,hot:o.hot})}/>`;
    const line = (x1,y1,x2,y2,s,o={}) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--bc)" stroke-width="${o.w||1.4}"${o.dash?' stroke-dasharray="5 4"':''} ${D.dat({s,n:s,hot:o.hot})}/>`;
    const path = (f,xa,xb,n) => 'M'+Array.from({length:n+1},(_,i)=>f(i/n)).map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' L');
    /* agenda de lr: x 64..380 (0..TT), y 508..358 */
    const lx = t => 64+t/TT*316, ly = v => 508-v/ETA*150;
    /* curvas de loss: x 706..924 (0..3 épocas), y 230..70 (0,5..2,4) */
    const ex = e => 706+e/3*218, ey = v => 230-(v-.5)/1.9*160;
    const seg = (x,y,l,op,s) => rect(x,y,l/MAXL*200,18,s,op);
    let px = 432; const segs = LEN.map((l,i)=>{ const r = seg(px,470,l,i===1?.6:.35,3) + D.txt(px+l/MAXL*100,483,String(l),{c:'t2',s:3,n:3,hot:[3],size:10.5}); px += l/MAXL*200; return r; }).join('');
    return `
    <!-- 0 · perda -->
    ${D.plate({x:16,y:30,w:328,h:262,label:'PERDA · ENTROPIA CRUZADA',s:0,n:0,hot:[0]})}
    ${D.tokens({x:32,y:50,words:['prompt','RAG','é','mais','barata','.'],w:46,h:24,gap:4,mask:[0],s:0,n:0})}
    ${D.txt(55,98,'máscara',{c:'t2',s:0,n:0,hot:[0],size:10.5})}
    ${D.bars({x:82,y:106,w:246,h:60,vals:PR,max:1,gap:4,s:0,n:0})}
    ${D.txt(55,140,'p(xₜ)',{c:'tmb',s:0,n:0,hot:[0]})}
    ${PR.map((p,i)=>D.txt(105+i*50,184,pt(p),{c:'tmb',s:0,n:0,hot:[0]})).join('')}
    ${D.txt(55,206,'−ln p',{c:'tmb',s:0,n:0,hot:[0]})}
    ${NLP.map((v,i)=>D.txt(105+i*50,206,pt(v),{c:'t2',s:0,n:0,hot:[0]})).join('')}
    ${D.txt(180,238,'L = '+pt(LSUM,3)+' / '+PR.length+' = '+pt(LM),{c:'tmb',s:0,n:0,hot:[0],size:15})}
    ${D.txt(180,260,'PPL = e^L = '+pt(PPLV),{c:'tmb',s:0,n:0,hot:[0]})}
    ${D.txt(180,280,'o prompt fica mascarado: só a resposta conta',{c:'t2',s:0,n:0,hot:[0],size:10.5})}
    <!-- 1 · batch efetivo -->
    ${E([[344,150],[360,150]],{s:1,n:1,flow:false})}
    ${D.plate({x:360,y:30,w:300,h:262,label:'BATCH EFETIVO · ACUMULAÇÃO',s:1,n:1,hot:[1]})}
    ${[0,1].map(r=>[0,1,2,3].map(i=>D.grid({x:378+i*66,y:62+r*34,rows:1,cols:BG,cell:10,gap:1,s:1,n:1,vals:(a,j)=>.35+.5*(((i*5+j*3+r*7)%7)/6),badge:r===0&&i===0})).join('')).join('')}
    ${D.brace({x1:378,x2:619,y:112,label:'g = '+GA+' micro-batches de b = '+BG,s:1,n:1})}
    ${D.box({x:376,y:176,w:118,h:40,t:'Σ ∇L / '+GA,sub:'gradientes somados',fs:13,s:1,n:1,badge:false})}
    ${E([[494,196],[524,196]],{s:1,n:1})}
    ${D.box({x:526,y:176,w:118,h:40,t:'AdamW',sub:'1 passo · lr 2e-4',fs:13,s:1,n:1,badge:false,c:'dark'})}
    ${D.txt(510,248,'B_ef = '+BG+' × '+GA+' × '+NG+' = '+BEF+' sequências',{c:'tmb',s:1,n:1,hot:[1],size:12.5})}
    ${D.txt(510,270,TT+' passos = '+EP+' épocas × '+int(NEX)+' / '+BEF,{c:'t2',s:1,n:1,hot:[1]})}
    <!-- 5 · validação -->
    ${E([[660,150],[676,150]],{s:5,n:5,flow:false})}
    ${D.plate({x:676,y:30,w:268,h:262,label:'PERDA DE VALIDAÇÃO',s:5,n:5,hot:[5]})}
    ${line(706,230,924,230,5)}${line(706,70,706,230,5)}
    ${[0,1,2,3].map(e=>D.txt(ex(e),246,String(e),{c:'t2',s:5,n:5,hot:[5]})).join('')}
    ${D.txt(815,262,'épocas',{c:'t2',s:5,n:5,hot:[5]})}
    ${[1,1.5,2].map(v=>D.txt(700,ey(v)+4,pt(v,1),{c:'t2',a:'end',s:5,n:5,hot:[5],size:10.5})).join('')}
    ${D.curve(path(f=>[ex(f*3),ey(trn(f*3))],0,0,60),{col:'var(--bc)',c:'thin',s:5,n:5,op:.7})}
    ${D.curve(path(f=>[ex(f*3),ey(val(f*3))],0,0,60),{col:'var(--bc)',s:5,n:5,w:3})}
    ${line(ex(BEST/SPE),70,ex(BEST/SPE),230,5,{dash:true})}
    <circle cx="${ex(BEST/SPE).toFixed(1)}" cy="${ey(val(BEST/SPE)).toFixed(1)}" r="5" fill="var(--bc)" ${D.dat({s:5,n:5})}/>
    ${D.txt(874,84,'melhor: passo '+BEST,{c:'tmb',s:5,n:5,hot:[5]})}
    ${D.txt(912,ey(trn(3))-8,'treino',{c:'t2',a:'end',s:5,n:5,hot:[5]})}
    ${D.txt(912,ey(val(3))-10,'validação',{c:'tmb',a:'end',s:5,n:5,hot:[5]})}
    ${D.txt(810,280,'val sobe, treino cai: overfitting',{c:'t2',s:5,n:5,hot:[5],size:10.5})}
    <!-- 2 · agenda de lr -->
    ${D.plate({x:16,y:314,w:384,h:252,label:'AGENDA DA TAXA DE APRENDIZADO',s:2,n:2,hot:[2]})}
    ${line(64,508,380,508,2)}${line(64,350,64,508,2)}
    ${D.txt(58,ly(ETA)+4,'2e-4',{c:'t2',a:'end',s:2,n:2,hot:[2]})}${D.txt(58,512,'0',{c:'t2',a:'end',s:2,n:2,hot:[2]})}
    ${[0,500,1000].map(t=>D.txt(lx(t),526,String(t),{c:'t2',s:2,n:2,hot:[2]})).join('')}
    ${D.txt(222,545,'passo do otimizador',{c:'t2',s:2,n:2,hot:[2]})}
    ${line(lx(ETA*0+TW),ly(ETA),lx(TW),508,2,{dash:true,w:1.2})}
    ${D.curve(path(f=>[lx(f*TT),ly(lr(f*TT))],0,0,200),{col:'var(--bc)',s:2,n:2,w:3})}
    <circle cx="${lx(TW/2).toFixed(1)}" cy="${ly(lr(TW/2)).toFixed(1)}" r="5" fill="var(--bc)" ${D.dat({s:2,n:2})}/>
    ${D.txt(lx(TW/2)+12,ly(lr(TW/2))+22,'passo '+TW/2+': 1e-4',{c:'tmb',a:'start',s:2,n:2,hot:[2]})}
    ${D.txt(lx(TW)+10,ly(ETA)-8,'warmup '+TW+' passos (5%)',{c:'tmb',a:'start',s:2,n:2,hot:[2]})}
    ${D.txt(290,400,'decaimento cosseno',{c:'tmb',s:2,n:2,hot:[2]})}
    ${D.txt(290,418,'até η_min = 1e-6',{c:'t2',s:2,n:2,hot:[2]})}
    <!-- 3 · packing -->
    ${D.plate({x:416,y:314,w:260,h:252,label:'PACKING · '+int(MAXL)+' TOKENS',s:3,n:3,hot:[3]})}
    ${D.txt(432,346,'sem packing: 1 exemplo por sequência',{c:'t2',a:'start',s:3,n:3,hot:[3],size:11})}
    ${LEN.map((l,i)=>rect(432,356+i*26,l/MAXL*200,18,3,.35)+`<rect x="${432+l/MAXL*200}" y="${356+i*26}" width="${200-l/MAXL*200}" height="18" rx="3" fill="url(#hatch)" fill-opacity=".6" ${D.dat({s:3,n:3,hot:[3]})}/>`+D.txt(432+l/MAXL*100,369+i*26,String(l),{c:'t2',s:3,n:3,hot:[3],size:10.5})).join('')}
    ${D.txt(646,369,'pad',{c:'t2',a:'end',s:3,n:3,hot:[3],size:10.5})}
    ${D.txt(546,446,'útil: '+int(USED)+' / '+int(3*MAXL)+' = '+Math.round(USED/(3*MAXL)*100)+'%',{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.txt(432,458,'com packing: exemplos concatenados',{c:'t2',a:'start',s:3,n:3,hot:[3],size:11})}
    ${segs}
    ${D.txt(546,520,'útil: '+int(USED)+' / '+int(MAXL)+' = '+Math.round(USED/MAXL*100)+'%',{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.txt(546,544,'1 sequência no lugar de 3',{c:'t2',s:3,n:3,hot:[3]})}
    <!-- 4 · memória -->
    ${D.plate({x:692,y:314,w:252,h:252,label:'CABER NA MEMÓRIA',s:4,n:4,hot:[4]})}
    ${D.txt(708,348,'FT completo: '+pt(FT,1)+' GB',{c:'tmb',a:'start',s:4,n:4,hot:[4],size:12.5})}
    ${rect(708,354,220,16,4,.35)}
    ${D.txt(708,394,'LoRA (base bf16): '+pt(LORAG,1)+' GB',{c:'tmb',a:'start',s:4,n:4,hot:[4],size:12.5})}
    ${rect(708,400,Math.max(3,220*LORAG/FT),16,4,.95)}
    ${D.box({x:708,y:430,w:220,h:30,t:'bf16',sub:'pesos e gradientes em 16 bits',fs:12,s:4,n:4,badge:false})}
    ${D.box({x:708,y:466,w:220,h:30,t:'gradient checkpointing',sub:'recalcula ativações no backward',fs:12,s:4,n:4,badge:false,fs2:10.5})}
    ${D.box({x:708,y:502,w:220,h:30,t:'otimizador 8 bits',sub:'estados do Adam em 1 byte',fs:12,s:4,n:4,badge:false})}
    ${D.txt(818,552,'pesos + gradientes + estados, sem ativações',{c:'t2',s:4,n:4,hot:[4],size:10.5})}
    `;
  },
  steps:[
    {t:'Perda de próx. token', d:'$-\\tfrac1T\\sum\\log p$', cap:'O SFT usa a mesma <b>entropia cruzada</b> do pré-treino: a média de −ln p do token correto. O prompt é mascarado, e as 5 probabilidades do exemplo dão L = 0,53 e perplexidade 1,70.',
      ex:'\\tfrac15(0{,}48+1{,}05+0{,}22+0{,}80+0{,}11)=0{,}53'},
    {t:'Batch efetivo', d:'$b\\times g\\times n$', cap:'A GPU processa b = 4 sequências por vez e acumula gradientes por g = 8 micro-batches antes de cada passo do AdamW. O <b>batch efetivo</b> é 32, e 16 000 exemplos em 2 épocas dão 1 000 passos.',
      ex:'B_{\\text{ef}}=4\\times8\\times1=32'},
    {t:'Agenda de lr', d:'warmup + cosseno', cap:'A taxa sobe linearmente até 2e-4 em 50 passos (<b>warmup</b>, 5%) e depois decai em cosseno até 1e-6. Sem o warmup, o Adam, com estatísticas ainda ruins, dá passos grandes demais no começo.',
      ex:'\\eta_{25}=2\\times10^{-4}\\cdot\\tfrac{25}{50}=10^{-4}'},
    {t:'Packing', d:'concatena exemplos', cap:'O <b>packing</b> junta exemplos curtos até 2 048 tokens, em vez de preencher cada um com padding. Três exemplos de 700, 900 e 400 tokens ocupam uma sequência, com 98% de uso contra 33%.',
      ex:'\\tfrac{700+900+400}{2048}=98\\%'},
    {t:'Caber na memória', d:'16 bytes por parâmetro', cap:'Treinar 8 B de parâmetros com AdamW misto custa 16 bytes cada (pesos, gradientes e estados): 128,5 GB. Com <b>LoRA</b> e base em bf16 são 16,7 GB; bf16, checkpointing e Adam 8 bits ajudam o resto.',
      ex:'8{,}03\\times10^9\\times16\\ \\text{B}=128{,}5\\ \\text{GB}'},
    {t:'Parar na validação', d:'$\\mathcal{L}_{\\text{val}}$ sobe', cap:'Monitore a <b>loss de validação</b>: quando ela sobe enquanto a de treino cai, é overfitting. Com avaliação a cada 100 passos, o melhor checkpoint do exemplo é o do passo 800, e não o último.',
      ex:'\\mathrm{PPL}=e^{\\mathcal{L}}', ms:5200}
  ],
  fm:[
    {n:0, tex:'\\mathcal{L}(\\theta)=-\\tfrac1T\\sum_{t=1}^{T}\\log p_\\theta(x_t\\mid x_{<t})', lbl:'entropia cruzada da próxima palavra'},
    {n:1, tex:'B_{\\text{ef}}=b_{\\text{gpu}}\\times g_{\\text{accum}}\\times n_{\\text{gpu}}', lbl:'batch efetivo'},
    {n:2, tex:'\\eta_t=\\eta_{\\max}\\,\\tfrac{t}{t_w}\\quad(t<t_w)', lbl:'warmup linear'},
    {n:2, tex:'\\eta_t=\\eta_{\\min}+\\tfrac{\\eta_{\\max}-\\eta_{\\min}}{2}\\Big(1+\\cos\\tfrac{\\pi(t-t_w)}{T-t_w}\\Big)', lbl:'decaimento cosseno (t ≥ t_w)'},
    {n:3, tex:'u=\\tfrac{\\sum_i \\ell_i}{L_{\\max}\\cdot n_{\\text{seq}}}', lbl:'utilização de tokens com e sem packing'},
    {n:4, tex:'\\text{mem}\\approx(2+2+12)\\,P', lbl:'bytes: pesos bf16, gradientes, estados do AdamW'},
    {n:5, tex:'\\mathrm{PPL}=e^{\\mathcal{L}}', lbl:'perplexidade a partir da loss de validação'}
  ],
  charts:[
    {name:'Agenda de lr', prov:'calc', note:'η(t) das fórmulas: warmup linear até 2e-4 em 50 passos e cosseno até 1e-6 no passo 1 000. A taxa cai pela metade perto do passo 525 e passa a ser ajuste fino.',
      fn: api => { const ts = Array.from({length:201},(_,i)=>i*TT/200);
        return DL.C.lines({xmin:0, xmax:TT, ymin:0, ymax:2.1e-4, xl:'passo do otimizador', yl:'taxa de aprendizado η', xt:[0,250,500,750,1000], yt:[0,5e-5,1e-4,1.5e-4,2e-4], xf:v=>String(v), yf:v=>v===0?'0':(v*1e4).toFixed(v*1e4%1?1:0).replace('.',',')+'e-4', tf:v=>(v*1e4).toFixed(2).replace('.',',')+'e-4',
          series:[{name:'warmup + cosseno', pts:ts.map(t=>[t,lr(t)]), col:DL.SER[0]}], marks:[{x:TW, label:'fim do warmup'}]})(api); }},
    {name:'Loss: quando parar', prov:'sim', note:'Curvas ilustrativas (funções da página): o treino cai sempre, a validação volta a subir depois de ~1,5 época. Com eval a cada 100 passos, o melhor checkpoint é o do passo 800.',
      fn: api => { const es = Array.from({length:121},(_,i)=>i*.025);
        return DL.C.lines({xmin:0, xmax:3, ymin:.5, ymax:2.5, xl:'épocas', yl:'loss', xt:[0,.5,1,1.5,2,2.5,3], yt:[1,1.5,2,2.5], xf:v=>String(v).replace('.',','), yf:v=>String(v).replace('.',','), tf:v=>api.nf(v,2),
          series:[{name:'treino', pts:es.map(e=>[e,trn(e)]), col:DL.SER[2]},{name:'validação', pts:es.map(e=>[e,val(e)]), col:DL.SER[1]}],
          marks:[{x:BEST/SPE, label:'melhor checkpoint · passo '+BEST}]})(api); }},
    {name:'Memória de treino', prov:'calc', note:'Bytes por parâmetro × 8,03 B: AdamW misto custa 16 B (2 pesos + 2 gradiente + 12 estados); LoRA treina só 41,9 M de parâmetros sobre a base bf16, e o QLoRA a guarda em 4 bits. Sem ativações.',
      fn: api => DL.C.bars({cats:['FT completo','LoRA (base bf16)','QLoRA (base NF4)'], series:[{name:'GB', vals:[FT,LORAG,QL]}], dec:1, unit:' GB', xl:'memória de pesos, gradientes e estados (GB)', catHead:'Método', hl:[1]})(api)}
  ],
  cards:{
    oque:'Minimizar a entropia cruzada da próxima palavra sobre as respostas de um dataset curado: a perda do pré-treino aplicada a dados formatados em instrução e resposta.',
    intuicao:'É treinar copiando o gabarito: o modelo lê o início e é cobrado por cada palavra da resposta. A validação diz quando ele parou de aprender e começou a decorar.',
    quando:'Depois do pré-treino e antes do alinhamento: ensinar formato, estilo e domínio (como o LLM Twin). Em geral de 1 a 3 épocas.',
    limite:'Mais de 3 épocas tende a overfitting; lr alto com LoRA causa divergência ou esquecimento; o dataset ruim limita tudo.',
    custo:'Memória domina: 16 B por parâmetro no ajuste completo; PEFT, bf16 e checkpointing a reduzem. Tempo escala com tokens × épocas.'
  },
  refs:[
    {k:'paper', t:'Ouyang, L. et al. (2022). Training language models to follow instructions with human feedback. NeurIPS 2022. arXiv:2203.02155.', u:'https://arxiv.org/abs/2203.02155'},
    {k:'paper', t:'Loshchilov, I.; Hutter, F. (2016). SGDR: Stochastic Gradient Descent with Warm Restarts. ICLR 2017. arXiv:1608.03983.', u:'https://arxiv.org/abs/1608.03983'},
    {k:'paper', t:'Rajbhandari, S. et al. (2019). ZeRO: Memory Optimizations Toward Training Trillion Parameter Models. arXiv:1910.02054.', u:'https://arxiv.org/abs/1910.02054'},
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'},
    {k:'soft', t:'Hugging Face. TRL: SFTTrainer.', u:'https://huggingface.co/docs/trl/sft_trainer'}
  ],
  books:[]
});
})();
