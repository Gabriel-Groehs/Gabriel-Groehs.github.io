/* CUDA: grid, blocos e threads — modelo de programação de Nickolls et al. (ACM Queue, 2008) e arquitetura Tesla (Lindholm et al., IEEE Micro, 2008).
   Exemplo: soma de vetores C[i] = A[i] + B[i], N = 1.000.000, blockDim = 256 → gridDim = ⌈N/256⌉ = 3.907 (conferido em Python).
   Limites por SM ILUSTRATIVOS (não de um chip real): 2.048 threads, 16 blocos, 65.536 registros, warp = 32; 40 registros/thread → 6 blocos, 48 de 64 warps = 75%.
   GPU do exemplo: 20 SMs (ilustrativo) → 120 blocos residentes → ⌈3.907/120⌉ = 33 ondas. CPU de comparação: 8 núcleos × 2 threads = 16 (ilustrativo). */
(function(){
const N = 1000000, B = 256, WARP = 32, GRID = Math.ceil(N/B), TOT = GRID*B, IDLE = TOT-N;
const LASTB = GRID-1, LASTACT = N-LASTB*B, LASTWARPS = Math.ceil(LASTACT/WARP), WPB = B/WARP;
const EX_B = 3, EX_T = 17, EX_I = EX_B*B+EX_T;
const MAXT = 2048, MAXB = 16, REGF = 65536, REGS = 40, MAXW = MAXT/WARP;
const occ = (bd,r) => { const nb = Math.min(Math.floor(MAXT/bd), MAXB, Math.floor(REGF/(r*bd))); return {nb, thr:nb*bd, w:nb*bd/WARP, o:nb*bd/MAXT}; };
const OC = occ(B,REGS);
const NSM = 20, RESB = NSM*OC.nb, WAVES = Math.ceil(GRID/RESB), RESTHR = NSM*OC.thr, CPUTHR = 16;
const DIVEFF = WARP/(2*WARP);
const mil = v => Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g,'.');
const pc = v => Math.round(v*100)+'%';

DL.model({
  id:'cuda', name:'CUDA', full:'Grid, blocos, threads e warps: o modelo de programação da GPU', year:2008,
  authors:'Nickolls, Buck, Garland e Skadron', venue:'ACM Queue, 2008',
  fam:'soc', tipo:'gen', apps:['nlp','gen'],
  summary:'Em CUDA, um kernel roda como um grid de blocos de threads. Cada thread calcula seu índice global, os warps de 32 threads avançam juntos e os blocos se espalham pelos SMs.',
  diaTitle:'host, grid de blocos, threads, warp com máscara e mapeamento nos SMs',
  vb:'0 0 960 580',
  legend:['box','edge'],
  diagram: D => {
    /* 0: host e device */
    let o = D.plate({x:16,y:30,w:928,h:92,label:'HOST ↔ DEVICE · CÓPIAS E LANÇAMENTO',s:0,n:0,hot:[0],tw:300});
    o += D.box({x:32,y:66,w:120,h:46,t:'Host (CPU)',sub:'prepara A, B',fs:13,fs2:11,s:0,n:0,badge:true});
    o += D.edge([[152,89],[252,89]],{s:0,n:0,flow:false});
    o += D.txt(202,80,'cudaMemcpy H2D',{c:'t2',a:'middle',s:0,n:0,hot:[0]});
    o += D.box({x:254,y:66,w:150,h:46,t:'Memória global',sub:'A, B, C na GPU',fs:13,fs2:11,c:'soft',s:0,n:0,badge:false});
    o += D.edge([[404,89],[504,89]],{s:0,n:0,flow:false});
    o += D.txt(454,80,'lança o kernel',{c:'t2',a:'middle',s:0,n:0,hot:[0]});
    o += D.box({x:506,y:66,w:210,h:46,t:'kernel<<<'+mil(GRID)+', '+B+'>>>',sub:'grid × bloco',fs:13,fs2:11,c:'gold',s:0,n:0,badge:false});
    o += D.edge([[716,89],[816,89]],{s:0,n:0,flow:false});
    o += D.txt(766,80,'cudaMemcpy D2H',{c:'t2',a:'middle',s:0,n:0,hot:[0]});
    o += D.box({x:818,y:66,w:110,h:46,t:'Host (CPU)',sub:'lê C',fs:13,fs2:11,s:0,n:0,badge:false});

    /* 1: grid e bloco aberto */
    o += D.plate({x:16,y:136,w:592,h:240,label:'GRID · blockIdx · threadIdx',s:1,n:1,hot:[1],tw:230});
    for (let r=0;r<3;r++) for (let c=0;c<2;c++){
      const open = (c===1 && r===1);
      o += D.box({x:40+c*126,y:168+r*58,w:110,h:50,t:'('+c+', '+r+')',sub:'blockIdx',fs:14,fs2:10.5,c:open?'dark':'soft',s:1,n:1,badge:(c===0&&r===0)});
    }
    o += D.txt(40,356,'grid reduzido de exemplo: gridDim = (2, 3)',{c:'t2',a:'start',s:1,n:1,hot:[1]});
    o += D.edge([[276,251],[338,251]],{s:1,n:1,flow:false});
    o += D.txt(340,205,'bloco (1, 1) aberto: '+B+' threads',{c:'t1',a:'start',s:1,n:1,hot:[1]});
    o += D.grid({x:340,y:219,rows:WPB,cols:WARP,cell:7,gap:1,s:1,n:1,vals:()=>.9,badge:false});
    o += D.txt(334,226,'w0',{c:'tm',a:'end',s:1,n:1,hot:[1]});
    o += D.txt(334,282,'w'+(WPB-1),{c:'tm',a:'end',s:1,n:1,hot:[1]});
    o += D.brace({x1:340,x2:595,y:288,label:'threadIdx.x = 0 a '+(WARP-1)+' em cada linha',s:1,n:1});
    o += D.txt(340,338,'cada thread = 1 item de trabalho',{c:'t2',a:'start',s:1,n:1,hot:[1]});
    o += D.txt(340,358,'blockDim = '+B+' = '+WPB+' warps de '+WARP,{c:'t2',a:'start',s:1,n:1,hot:[1]});

    /* 2: índice global */
    o += D.plate({x:624,y:136,w:320,h:240,label:'ÍNDICE GLOBAL · EXEMPLO',s:2,n:2,hot:[2],tw:210});
    o += D.txt(640,180,'N = '+mil(N)+' · blockDim = '+B,{c:'t2',a:'start',s:2,n:2,hot:[2]});
    o += D.txt(640,204,'gridDim = ⌈N/'+B+'⌉ = '+mil(GRID),{c:'t1',a:'start',s:2,n:2,hot:[2],size:15});
    o += D.txt(640,226,'threads lançadas: '+mil(GRID)+'·'+B+' = '+mil(TOT),{c:'t2',a:'start',s:2,n:2,hot:[2]});
    o += D.box({x:636,y:238,w:296,h:30,t:'i = blockIdx.x·blockDim.x + threadIdx.x',fs:12.5,s:2,n:2,badge:true});
    o += D.txt(640,290,'ex.: bloco '+EX_B+', thread '+EX_T+': i = '+EX_B+'·'+B+'+'+EX_T+' = '+EX_I,{c:'t2',a:'start',s:2,n:2,hot:[2]});
    o += D.grid({x:640,y:304,rows:1,cols:WPB,cell:20,gap:3,s:2,n:2,vals:(i,j)=>j<LASTWARPS?.9:.1,badge:false});
    o += D.txt(830,319,LASTWARPS+' de '+WPB+' warps',{c:'t2',a:'start',s:2,n:2,hot:[2]});
    o += D.txt(640,346,'último bloco ('+mil(LASTB)+'): '+LASTACT+' de '+B+' ativos',{c:'t2',a:'start',s:2,n:2,hot:[2]});
    o += D.txt(640,366,'if (i < N) barra os '+IDLE+' ociosos',{c:'t1',a:'start',s:2,n:2,hot:[2]});

    /* 3: warp SIMT */
    o += D.plate({x:16,y:392,w:300,h:174,label:'WARP · '+WARP+' LANES (SIMT)',s:3,n:3,hot:[3],tw:210});
    o += D.txt(30,422,'sem desvio: 1 passe, '+WARP+' de '+WARP+' lanes',{c:'t2',a:'start',s:3,n:3,hot:[3]});
    o += D.grid({x:26,y:427,rows:1,cols:WARP,cell:8,gap:1,s:3,n:3,vals:()=>.9,badge:true});
    o += D.txt(30,458,'if (lane < 16) A(); else B();',{c:'t1',a:'start',s:3,n:3,hot:[3]});
    o += D.txt(30,478,'passo A: lanes 0 a 15 ativas',{c:'t2',a:'start',s:3,n:3,hot:[3]});
    o += D.grid({x:26,y:483,rows:1,cols:WARP,cell:8,gap:1,s:3,n:3,vals:(i,j)=>j<16?.9:.1,badge:false});
    o += D.txt(30,508,'passo B: lanes 16 a 31 ativas',{c:'t2',a:'start',s:3,n:3,hot:[3]});
    o += D.grid({x:26,y:513,rows:1,cols:WARP,cell:8,gap:1,s:3,n:3,vals:(i,j)=>j>=16?.9:.1,badge:false});
    o += D.txt(30,548,'eficiência = '+WARP+'/(2·'+WARP+') = '+pc(DIVEFF),{c:'t1',a:'start',s:3,n:3,hot:[3],size:15});

    /* 4: SMs e memória */
    o += D.plate({x:328,y:392,w:370,h:174,label:'SM · BLOCOS RESIDENTES E MEMÓRIA',s:4,n:4,hot:[4],tw:290});
    [0,1].forEach(k=>{
      const x0 = 340+k*182;
      o += D.box({x:x0,y:424,w:170,h:60,t:'',c:'ghost',rx:3,s:4,n:4,badge:(k===0)});
      o += D.txt(x0+10,458,'SM '+k,{c:'t1',a:'start',s:4,n:4,hot:[4]});
      o += D.grid({x:x0+60,y:432,rows:2,cols:4,cell:21,gap:3,s:4,n:4,vals:(i,j)=>(i*4+j)<OC.nb?.9:.1,badge:false});
    });
    o += D.txt(340,502,OC.nb+' blocos × '+WPB+' warps = '+OC.w+' de '+MAXW+' ('+pc(OC.o)+')',{c:'t1',a:'start',s:4,n:4,hot:[4]});
    o += D.box({x:340,y:514,w:112,h:38,t:'Registradores',sub:'por thread',fs:11.5,fs2:10.5,c:'soft',s:4,n:4,badge:false});
    o += D.box({x:462,y:514,w:112,h:38,t:'Shared',sub:'por bloco',fs:11.5,fs2:10.5,c:'soft',s:4,n:4,badge:false});
    o += D.box({x:584,y:514,w:112,h:38,t:'Global',sub:'todas as threads',fs:11.5,fs2:10.5,c:'soft',s:4,n:4,badge:false});

    /* 5: resultado */
    o += D.plate({x:714,y:392,w:230,h:174,label:'RESULTADO · GPU × CPU',s:5,n:5,hot:[5],tw:190});
    o += D.box({x:726,y:420,w:206,h:30,t:'C[i] = A[i] + B[i]',fs:13.5,s:5,n:5,badge:true});
    o += D.txt(728,470,mil(N)+' somas, 1 por thread',{c:'t2',a:'start',s:5,n:5,hot:[5]});
    o += D.box({x:726,y:482,w:206,h:24,t:'CPU · '+CPUTHR+' threads',fs:12,c:'ghost',s:5,n:5,badge:false});
    o += D.box({x:726,y:512,w:206,h:24,t:'GPU · '+mil(RESTHR)+' residentes',fs:12,c:'dark',s:5,n:5,badge:false});
    o += D.txt(728,556,mil(GRID)+'/'+RESB+' → '+WAVES+' ondas · '+NSM+' SMs',{c:'tm',a:'start',s:5,n:5,hot:[5]});
    return o;
  },
  steps:[
    {t:'Host e kernel', d:'H2D → kernel → D2H', cap:'A CPU (host) copia A e B para a memória da GPU com <b>cudaMemcpy</b>, lança o kernel e depois copia C de volta (D2H). A GPU é um acelerador: o host comanda cada etapa.',
      ex:mil(GRID)+'\\times'+B+'='+mil(TOT).replace(/\./g,'\\,')+'\\ \\text{threads}'},
    {t:'Grid, bloco, thread', d:'blockIdx e threadIdx', cap:'O kernel roda como um <b>grid</b> de blocos, e cada bloco é um conjunto de threads. Cada thread é um item de trabalho; aqui o bloco (1, 1) tem 256 threads, ou 8 warps de 32.',
      ex:'2\\times3=6\\ \\text{blocos}'},
    {t:'Índice global', d:'$i=b_xB+t_x$', cap:'Cada thread calcula seu elemento: <b>i = blockIdx.x·blockDim.x + threadIdx.x</b>. Com N = 1.000.000 e 256 por bloco, o grid tem 3.907 blocos e 192 threads sobram, barradas por if (i &lt; N).',
      ex:'3\\cdot256+17=785'},
    {t:'Warps e SIMT', d:'32 lanes em lockstep', cap:'Um bloco se divide em <b>warps</b> de 32 threads que executam a mesma instrução juntas (SIMT). Num desvio, os dois caminhos rodam em série com lanes mascaradas: só 50% de eficiência.',
      ex:'256/32=8\\ \\text{warps}'},
    {t:'Mapa no hardware', d:'$\\mathrm{occ}=w_a/w_{\\max}$', cap:'Blocos são escalonados em <b>SMs</b>, e threads de software não são núcleos físicos. Cada SM mantém muitos warps residentes para esconder a latência da memória: aqui 6 blocos, 48 de 64 warps (75%).',
      ex:'\\frac{48}{64}=75\\%'},
    {t:'Resultado', d:'C[i]=A[i]+B[i]', cap:'Todos os elementos são somados em paralelo, uma thread por elemento, em ondas de blocos (33 no modelo de 20 SMs). A CPU tem poucos núcleos potentes; a GPU troca potência por milhares de threads.',
      ex:'\\lceil3907/120\\rceil=33'}
  ],
  fm:[
    {n:0, tex:'\\mathrm{H2D}\\to\\text{kernel}\\to\\mathrm{D2H}', lbl:'copiar entradas, executar, copiar o resultado'},
    {n:1, tex:'\\text{grid }2\\times3=6\\ \\text{blocos de }256', lbl:'grid reduzido de exemplo (blockIdx, threadIdx)'},
    {n:2, tex:'i=b_x\\,B+t_x', lbl:'b = blockIdx.x, B = blockDim.x, t = threadIdx.x'},
    {n:2, tex:'g=\\lceil N/B\\rceil=\\lceil10^6/256\\rceil=3\\,907', lbl:'gridDim para N = 1.000.000 elementos'},
    {n:3, tex:'\\text{warps}=256/32=8', lbl:'warps por bloco'},
    {n:3, tex:'\\eta=\\frac{32}{2\\cdot32}=50\\%', lbl:'eficiência com os dois ramos de um if/else'},
    {n:4, tex:'b_{\\mathrm{SM}}=\\min(8,\\,6,\\,16)=6', lbl:'blocos por SM: threads, registros (40/thr), blocos'},
    {n:4, tex:'\\mathrm{occ}=\\frac{w_a}{w_{\\max}}=\\frac{48}{64}=75\\%', lbl:'ocupação (limites ilustrativos)'},
    {n:5, tex:'C_i=A_i+B_i,\\ i<N', lbl:'uma soma por thread'},
    {n:5, tex:'\\lceil3907/120\\rceil=33\\ \\text{ondas}', lbl:'blocos / residentes (20 SMs × 6, ilustrativo)'}
  ],
  charts:[
    {name:'Ocupação × blockDim', prov:'sim', note:'Ilustração com limites inventados, não de um chip real: 2.048 threads, 16 blocos e 65.536 registros por SM. Ocupação = warps ativos / 64, para 32, 40 e 64 registros por thread.',
      fn: api => { const xs = [5,6,7,8,9,10], mk = r => xs.map(v=>[v, occ(Math.pow(2,v),r).o*100]);
        return DL.C.lines({xmin:5, xmax:10, ymin:0, ymax:100, xl:'blockDim (threads por bloco)', yl:'ocupação do SM (%)', l:50, r:84, endLabels:true,
          xt:xs, xf:v=>String(Math.pow(2,v)), yt:[0,25,50,75,100], yf:v=>v+'%', tf:v=>api.nf(v,0)+'%',
          series:[{name:'32 reg', pts:mk(32), col:DL.SER[2]},{name:'40 reg', pts:mk(40), col:DL.SER[0]},{name:'64 reg', pts:mk(64), col:DL.SER[1]}],
          marks:[{x:8, label:'256'}]})(api); }}
  ],
  cards:{
    oque:'Modelo de programação da GPU: um kernel vira um grid de blocos de threads, e os blocos são distribuídos entre os multiprocessadores (SMs).',
    intuicao:'Uma sala de aula enorme: cada fileira (warp) segue o mesmo comando do professor, e várias turmas (blocos) ocupam as salas (SMs) conforme vagam.',
    quando:'Cargas com milhões de elementos independentes e poucos desvios, como álgebra linear, imagens e treino de redes neurais.',
    limite:'Desvios dentro do warp, acesso desalinhado à memória global e poucos blocos por SM derrubam o desempenho.',
    custo:'Cópias host-device, memória global lenta e limites de registradores e de memória compartilhada por SM.'
  },
  refs:[
    {k:'paper', t:'Nickolls, J.; Buck, I.; Garland, M.; Skadron, K. (2008). Scalable Parallel Programming with CUDA. ACM Queue, v. 6, n. 2, p. 40–53.'},
    {k:'paper', t:'Lindholm, E.; Nickolls, J.; Oberman, S.; Montrym, J. (2008). NVIDIA Tesla: A Unified Graphics and Computing Architecture. IEEE Micro, v. 28, n. 2, p. 39–55.'},
    {k:'read', t:'Hennessy, J. L.; Patterson, D. A. (2017). Computer Architecture: A Quantitative Approach. 6. ed. Morgan Kaufmann.'}
  ],
  books:[]
});
})();
