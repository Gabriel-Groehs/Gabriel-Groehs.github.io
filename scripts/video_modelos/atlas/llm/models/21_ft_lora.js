/* LoRA e QLoRA (Hu et al., 2021; Dettmers et al., 2023). Exemplo: projeção 4096 × 4096, r = 16, alpha = 32 (escala alpha/r = 2);
   LLM de 8,03 B parâmetros (Llama 3 8B: d = 4096, FFN 14336, KV 1024, 32 camadas) com adaptadores nas 7 projeções lineares. */
(function(){
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);
const pt = (v,d=1) => v.toLocaleString('pt-BR',{minimumFractionDigits:d, maximumFractionDigits:d});
const int = v => Math.round(v).toLocaleString('pt-BR');
/* fonte única dos números */
const DD = 4096, KK = 4096, R = 16, ALPHA = 32, SC = ALPHA/R;
const FULL = DD*KK, LORA = R*(DD+KK), PCT = LORA/FULL*100;
const MODS = [['q_proj',4096,4096],['k_proj',4096,1024],['v_proj',4096,1024],['o_proj',4096,4096],['gate_proj',4096,14336],['up_proj',4096,14336],['down_proj',14336,4096]];
const PER = MODS.map(([n,i,o]) => R*(i+o));
const LAYER = PER.reduce((a,b)=>a+b,0), NL = 32, TOT = LAYER*NL, P8 = 8.03e9, TPCT = TOT/P8*100;
const GB = bits => P8*bits/8/1e9;
const RS = [4,16,64,256];
const rv = (i,j,s)=>.15+.75*(((i*7+j*13+s*5)%11)/10);

DL.model({
  id:'lora', name:'LoRA e QLoRA', full:'Fine-tuning de posto baixo sobre pesos congelados e quantizados', year:2021,
  authors:'Edward J. Hu et al.; Tim Dettmers et al.', venue:'ICLR 2022 (LoRA); NeurIPS 2023 (QLoRA)',
  fam:'ft', tipo:'sup', apps:['nlp','gen'],
  summary:'O LoRA congela a matriz de pesos e aprende só uma atualização de posto baixo BA: 131 mil parâmetros no lugar de 16,8 milhões. O QLoRA quantiza a base em 4 bits e cabe em uma GPU de 24 GB.',
  diaTitle:'W₀ congelado + ramo BA, contagem de parâmetros, módulos-alvo, base em 4 bits e merge',
  vb:'0 0 960 580',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const E = edgeOf(D);
    const rect = (x,y,w,h,s,o={}) => `<rect class="grx" x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="var(--bc)" fill-opacity="${o.op||.85}" ${D.dat({s,n:s,hot:o.hot})}/>`;
    const GBs = 6, base = 482;
    const bar = (x,gb,lab,s,op) => rect(x, base-gb*GBs, 56, gb*GBs, s, {op}) + D.txt(x+28, base-gb*GBs-6, pt(gb)+' GB', {c:'tmb',s,n:s,hot:[s],size:11.5}) + D.txt(x+28, base+16, lab, {c:'t2',s,n:s,hot:[s]});
    const mod = (m,i,col) => {
      const [n,a,b] = m, y = 348+i*42, x = col ? 312 : 156;
      return D.box({x,y,w:138,h:34,t:n,sub:int(PER[MODS.indexOf(m)])+' par.',fs:12,s:3,n:3,badge:false});
    };
    return `
    <!-- 0 · camada com W0 congelado -->
    ${D.plate({x:16,y:30,w:620,h:266,label:'CAMADA LINEAR COM ADAPTADOR',s:0,n:0,hot:[0,1]})}
    ${D.vec({x:34,y:130,len:7,cell:10,gap:1,s:0,n:0,vals:(i)=>rv(i,0,3),badge:false})}
    ${D.txt(40,222,'x',{c:'tmb',s:0,n:0,hot:[0,1]})}${D.txt(40,238,'k = 4096',{c:'t2',s:0,n:0,hot:[0,1]})}
    ${E([[52,160],[74,160],[74,100],[108,100]],{s:0,n:0})}
    ${D.grid({x:112,y:52,rows:6,cols:6,cell:15,gap:1,s:0,n:0,vals:(i,j)=>rv(i,j,1)})}
    ${D.txt(160,168,'W₀ · 4096 × 4096',{c:'tmb',s:0,n:0,hot:[0]})}
    ${D.txt(160,186,'congelado (sem gradiente)',{c:'t2',s:0,n:0,hot:[0]})}
    ${E([[212,100],[548,100],[548,134]],{s:0,n:0,label:'W₀x',lx:380,ly:92})}
    ${D.op({x:548,y:150,r:14,t:'+',s:0,n:0,hot:[0,1],badge:false})}
    ${E([[562,150],[590,150]],{s:0,n:0,hot:[0,1]})}
    ${D.vec({x:594,y:112,len:7,cell:10,gap:1,s:0,n:0,vals:(i)=>rv(i,0,6),badge:false,hot:[0,1]})}
    ${D.txt(600,202,'h',{c:'tmb',s:0,n:0,hot:[0,1]})}${D.txt(600,218,'d = 4096',{c:'t2',s:0,n:0,hot:[0,1],size:10.5})}
    <!-- 1 · ramo BA -->
    ${E([[52,176],[74,176],[74,214],[94,214]],{s:1,n:1})}
    ${D.tensor({x:96,y:206,w:130,h:16,d:8,label:'A',dims:'r × k = 16 × 4096',s:1,n:1,ly:30,fs:12})}
    ${E([[238,214],[262,214]],{s:1,n:1})}
    ${D.vec({x:264,y:210,len:R,cell:8,gap:1,dir:'h',s:1,n:1,vals:(i,j)=>rv(0,j,4),badge:false})}
    ${D.txt(335,238,'Ax · r = 16',{c:'t2',s:1,n:1,hot:[1]})}
    ${E([[410,214],[432,214]],{s:1,n:1})}
    ${D.tensor({x:434,y:176,w:18,h:76,d:8,label:'B',dims:'d × r = 4096 × 16',s:1,n:1,badge:false,fs:12})}
    ${E([[470,214],[496,214]],{s:1,n:1})}
    ${D.op({x:510,y:214,r:13,t:'×',s:1,n:1,badge:false})}
    ${D.txt(510,242,'α/r = '+SC,{c:'tmb',s:1,n:1,hot:[1]})}
    ${E([[523,214],[548,214],[548,166]],{s:1,n:1})}
    ${D.txt(34,268,'início: B = 0  ⇒  ΔW = 0',{c:'t2',a:'start',s:1,n:1,hot:[1]})}
    <!-- 2 · parâmetros -->
    ${D.plate({x:652,y:30,w:292,h:266,label:'PARÂMETROS TREINÁVEIS',s:2,n:2,hot:[2]})}
    ${D.txt(668,62,'treino completo · d·k',{c:'t2',a:'start',s:2,n:2,hot:[2]})}${D.txt(928,62,int(FULL),{c:'tmb',a:'end',s:2,n:2,hot:[2]})}
    ${rect(668,70,250,18,2,{op:.3})}
    ${D.txt(668,114,'LoRA · r(d + k)',{c:'t2',a:'start',s:2,n:2,hot:[2]})}${D.txt(928,114,int(LORA),{c:'tmb',a:'end',s:2,n:2,hot:[2]})}
    ${rect(668,122,Math.max(3,250*PCT/100),18,2,{op:.95})}
    ${D.txt(682,150,'= '+pt(PCT,2)+'% da matriz',{c:'tmb',a:'start',s:2,n:2,hot:[2]})}
    ${D.txt(676,186,'r',{c:'tm',a:'start',s:2,n:2,hot:[2]})}${D.txt(820,186,'parâmetros',{c:'tm',a:'end',s:2,n:2,hot:[2]})}${D.txt(928,186,'% de d·k',{c:'tm',a:'end',s:2,n:2,hot:[2]})}
    ${RS.map((r,i)=>{ const y=210+i*22, c = r===R?'tmb':'t2'; return D.txt(676,y,String(r),{c,a:'start',s:2,n:2,hot:[2]})+D.txt(820,y,int(r*(DD+KK)),{c,a:'end',s:2,n:2,hot:[2]})+D.txt(928,y,pt(r*(DD+KK)/FULL*100,2)+'%',{c,a:'end',s:2,n:2,hot:[2]}); }).join('')}
    <!-- 3 · hiperparâmetros e módulos -->
    ${D.plate({x:16,y:314,w:434,h:252,label:'HIPERPARÂMETROS E MÓDULOS-ALVO',s:3,n:3,hot:[3]})}
    ${[['r = '+R,'capacidade'],['α = '+ALPHA,'escala α/r = '+SC],['dropout 0,05','regulariza'],['lr 2e-4','1e-4 a 3e-4']].map((t,i)=>D.box({x:30,y:348+i*42,w:110,h:34,t:t[0],sub:t[1],fs:12,s:3,n:3,badge:i===0,c:i<2?'dark':'soft'})).join('')}
    ${D.txt(225,342,'atenção',{c:'tm',s:3,n:3,hot:[3]})}${D.txt(381,342,'MLP',{c:'tm',s:3,n:3,hot:[3]})}
    ${MODS.slice(0,4).map((m,i)=>mod(m,i,0)).join('')}
    ${MODS.slice(4).map((m,i)=>mod(m,i,1)).join('')}
    ${D.box({x:312,y:474,w:138,h:34,t:'Σ camada',sub:int(LAYER)+' par.',fs:12,s:3,n:3,badge:false,c:'dark'})}
    ${D.txt(233,530,'× '+NL+' camadas = '+int(TOT),{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.txt(233,548,pt(TPCT,2)+'% dos '+pt(P8/1e9,2)+' B de parâmetros',{c:'t2',s:3,n:3,hot:[3]})}
    <!-- 4 · QLoRA -->
    ${D.plate({x:466,y:314,w:300,h:252,label:'QLoRA · BASE EM 4 BITS',s:4,n:4,hot:[4]})}
    <line x1="482" y1="${base-24*GBs}" x2="750" y2="${base-24*GBs}" stroke="var(--bc)" stroke-width="1.4" stroke-dasharray="5 4" ${D.dat({s:4,n:4})}/>
    ${D.txt(748,base-24*GBs-6,'GPU de 24 GB',{c:'t2',a:'end',s:4,n:4,hot:[4]})}
    ${bar(490,GB(16),'bf16',4,.3)}
    ${bar(572,GB(4),'NF4',4,.95)}
    <line x1="482" y1="${base}" x2="750" y2="${base}" stroke="var(--bc)" stroke-width="1.4" ${D.dat({s:4,n:4})}/>
    ${D.txt(648,base+34,'pesos do modelo base (8B)',{c:'t2',s:4,n:4,hot:[4]})}
    ${D.box({x:644,y:372,w:112,h:30,t:'NF4',sub:'16 níveis · normal',fs:12,s:4,n:4,badge:false})}
    ${D.box({x:644,y:410,w:112,h:30,t:'double quant',sub:'escalas em 8 bits',fs:12,s:4,n:4,badge:false})}
    ${D.box({x:644,y:448,w:112,h:30,t:'paged optim.',sub:'picos vão à RAM',fs:12,s:4,n:4,badge:false})}
    <!-- 5 · merge -->
    ${E([[766,440],[782,440]],{s:5,n:5,flow:false})}
    ${D.plate({x:782,y:314,w:162,h:252,label:'MERGE',s:5,n:5,hot:[5]})}
    ${D.box({x:796,y:348,w:134,h:34,t:'W₀',sub:'congelado',fs:13,s:5,n:5,c:'soft'})}
    ${D.op({x:863,y:402,r:13,t:'+',s:5,n:5,badge:false})}
    ${D.box({x:796,y:424,w:134,h:34,t:SC+'·BA',sub:'adaptador',fs:13,s:5,n:5,badge:false})}
    ${E([[863,458],[863,478]],{s:5,n:5})}
    ${D.box({x:796,y:480,w:134,h:34,t:'W',sub:'sem custo extra',fs:13,s:5,n:5,badge:false,c:'dark'})}
    ${D.txt(863,538,'ou trocar o adaptador',{c:'t2',s:5,n:5,hot:[5]})}
    ${D.txt(863,554,'por tarefa (~84 MB)',{c:'t2',s:5,n:5,hot:[5]})}
    `;
  },
  steps:[
    {t:'W₀ congelado', d:'$h=W_0x$', cap:'No <b>fine-tuning completo</b> cada peso de W₀ recebe gradiente. No LoRA, W₀ (4096 × 4096, 16,8 milhões de pesos) fica <b>congelado</b> e continua a calcular a saída original W₀x.',
      ex:'W_0:\\ 4096\\times4096=16{,}78\\ \\text{M}'},
    {t:'Ramo de posto baixo', d:'$\\Delta W=BA$', cap:'Em paralelo, o ramo treinável comprime x com A (r × k) e expande com B (d × r), com r = 16 ≪ 4096. A soma é escalada por α/r = 2, e B = 0 no início, então o modelo parte idêntico ao original.',
      ex:'\\tfrac{\\alpha}{r}=\\tfrac{32}{16}=2'},
    {t:'Parâmetros', d:'$r(d+k)\\ \\text{vs}\\ dk$', cap:'Só A e B treinam: <b>r(d + k)</b> = 16 × 8192 = 131 072 parâmetros, 0,78% dos 16,8 milhões da matriz. Cresce linearmente com r: dobrar o posto dobra o custo.',
      ex:'16\\,(4096+4096)=131\\,072'},
    {t:'Módulos-alvo', d:'7 projeções × 32', cap:'Aplicar o adaptador nas <b>7 projeções lineares</b> de cada camada (q, k, v, o, gate, up, down) funciona melhor do que só em q e v. Num modelo de 8 B, isso soma 41,9 milhões treináveis, 0,52%.',
      ex:'1\\,310\\,720\\times32=41{,}9\\ \\text{M}'},
    {t:'QLoRA em 4 bits', d:'$P\\cdot\\text{bits}/8$', cap:'O <b>QLoRA</b> guarda a base congelada em 4 bits (NF4), com double quantization das escalas e paged optimizers. Os pesos de 8 B caem de 16,1 GB para 4,0 GB e cabem em uma GPU de 24 GB.',
      ex:'8{,}03\\times\\tfrac{4}{8}\\approx4{,}0\\ \\text{GB}'},
    {t:'Merge e troca', d:'$W=W_0+\\tfrac{\\alpha}{r}BA$', cap:'Depois do treino, o adaptador pode ser <b>fundido</b> a W₀ e a inferência fica sem custo extra. Ou ele é trocado por tarefa: a base fica carregada e cada adaptador pesa cerca de 84 MB.',
      ex:'41{,}9\\ \\text{M}\\times2\\ \\text{B}\\approx84\\ \\text{MB}', ms:5200}
  ],
  fm:[
    {n:0, tex:'h=W_0x', lbl:'camada original: W₀ ∈ ℝ^{d×k} congelado'},
    {n:1, tex:'h=W_0x+\\tfrac{\\alpha}{r}\\,BAx', lbl:'B ∈ ℝ^{d×r}, A ∈ ℝ^{r×k}, r ≪ min(d,k)'},
    {n:2, tex:'P_{\\text{LoRA}}=r\\,(d+k)', lbl:'parâmetros treináveis por matriz'},
    {n:2, tex:'P_{\\text{full}}=d\\,k', lbl:'parâmetros do fine-tuning completo', hot:[2]},
    {n:3, tex:'P_{\\text{total}}=L\\sum_{m}r\\,(d_m+k_m)', lbl:'L camadas, m = módulos-alvo'},
    {n:4, tex:'\\text{mem}\\approx P\\cdot\\tfrac{\\text{bits}}{8}', lbl:'memória dos pesos da base'},
    {n:5, tex:'W=W_0+\\tfrac{\\alpha}{r}\\,BA', lbl:'merge: uma única matriz, sem custo extra'}
  ],
  charts:[
    {name:'Treinável × rank r', prov:'calc', note:'Fração treinável de uma matriz d × d: r(d+k)/(dk) = 2r/d. Com d = 4096 e r = 16, 0,78%; camadas maiores (d = 8192) ficam ainda mais eficientes para o mesmo r.',
      fn: api => { const rs = Array.from({length:64},(_,i)=>1+i*4);
        const s = d => rs.map(r=>[r, 100*r*2*d/(d*d)]);
        return DL.C.lines({xmin:0, xmax:253, ymin:0, ymax:25, xl:'rank r', yl:'% treinável da matriz', xt:[0,64,128,192,253], yt:[0,5,10,15,20,25], xf:v=>v===253?'256':String(v), yf:v=>String(v)+'%', tf:v=>api.nf(v,2)+'%',
          series:[{name:'d = 2048', pts:s(2048), col:DL.SER[2]},{name:'d = 4096', pts:s(4096), col:DL.SER[0]},{name:'d = 8192', pts:s(8192), col:DL.SER[1]}],
          points:[{x:16, y:100*R*2*DD/(DD*DD), label:'r = 16 · 0,78%', dx:8, dy:-10}]})(api); }},
    {name:'Memória da base', prov:'calc', note:'Pesos de um modelo de 8,03 B parâmetros: P · bits/8. A base em 4 bits (NF4) ocupa 4,0 GB contra 16,1 GB em bf16; os adaptadores somam só 84 MB. Ativações e otimizador ficam de fora.',
      fn: api => DL.C.bars({cats:['bf16 (16 bits)','int8 (8 bits)','NF4 (4 bits)'], series:[{name:'GB de pesos', vals:[GB(16),GB(8),GB(4)]}], dec:1, unit:' GB', xl:'memória dos pesos da base (GB)', catHead:'Precisão', hl:[2], ref:{v:24, label:'GPU 24 GB'}, max:26})(api)}
  ],
  cards:{
    oque:'Fine-tuning eficiente: congela W₀ e treina só uma atualização de posto baixo BA. O QLoRA mantém a base em 4 bits (NF4) e treina os adaptadores em 16 bits.',
    intuicao:'Em vez de reescrever a enciclopédia inteira, você cola uma errata pequena em cada página: a base continua intacta e a errata é o que se treina, guarda e troca.',
    quando:'Adaptar estilo, formato ou domínio de um LLM de 7 a 8 B em uma só GPU (como o LLM Twin) e manter vários adaptadores sobre a mesma base.',
    limite:'Não ensina conhecimento novo em massa (para isso, RAG). r pequeno demais limita a capacidade; lr alto demais com LoRA causa divergência.',
    custo:'Treino com ~0,5% dos parâmetros e base em 4 bits (4 GB); o merge elimina o custo na inferência, e a quantização pode custar um pouco de qualidade.'
  },
  refs:[
    {k:'paper', t:'Hu, E. J. et al. (2021). LoRA: Low-Rank Adaptation of Large Language Models. ICLR 2022. arXiv:2106.09685.', u:'https://arxiv.org/abs/2106.09685'},
    {k:'paper', t:'Dettmers, T. et al. (2023). QLoRA: Efficient Finetuning of Quantized LLMs. NeurIPS 2023. arXiv:2305.14314.', u:'https://arxiv.org/abs/2305.14314'},
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'},
    {k:'soft', t:'Hugging Face. PEFT: Parameter-Efficient Fine-Tuning.', u:'https://huggingface.co/docs/peft'}
  ],
  books:[]
});
})();
