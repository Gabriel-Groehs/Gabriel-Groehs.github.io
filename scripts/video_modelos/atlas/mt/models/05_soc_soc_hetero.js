/* SoC móvel heterogêneo, "Snapdragon-class" (ILUSTRATIVO): sem marcas, sem figuras de fabricante.
   Configuração de CPU desenhada: cluster prime (2 núcleos) + cluster performance (6), 1 thread por núcleo (sem SMT).
   Modelo de energia (SIMULAÇÃO DIDÁTICA): P = C·V²·f, V(f) = 0,6 + 0,12·f (f em GHz), t = W/(IPC·f), E = P·t, W = 1 G instruções.
   Núcleo grande: C = 1,0, IPC = 2, 1,0–3,5 GHz. Núcleo eficiente: C = 0,35, IPC = 1, 0,6–2,0 GHz. C em unidades relativas. */
(function(){
const W = 1, V = f=>.6+.12*f;
const CORES = {big:{n:'grande', C:1, ipc:2, f0:1, f1:3.5}, eff:{n:'eficiente', C:.35, ipc:1, f0:.6, f1:2}};
const P = (c,f)=>c.C*V(f)*V(f)*f, T = (c,f)=>W/(c.ipc*f), E = (c,f)=>P(c,f)*T(c,f);
const f2 = (v,d=2)=>v.toFixed(d).replace('.',',');
const ROWS = [[CORES.big,3],[CORES.big,1.5],[CORES.eff,1.5]];
const rv = (i,j,s)=>.25+.7*(((i*7+j*13+s*5)%11)/10);
const THR = [{n:'jogo: física',l:.85,c:0},{n:'câmera 4K',l:.7,c:0},{n:'render da interface',l:.35,c:1},{n:'sincronização',l:.12,c:1}];
const THR_CUT = .6;

DL.model({
  id:'soc_hetero', name:'SoC heterogêneo', full:'Snapdragon-class (ilustrativo): muitos núcleos, aceleradores e energia por tarefa', year:2017,
  authors:'John Hennessy & David Patterson', venue:'Computer Architecture: A Quantitative Approach, 6ª ed.',
  fam:'soc', tipo:'gen', apps:['nlp','gen'],
  summary:'Num SoC móvel o paralelismo não vem de SMT: vem de muitos núcleos de tipos diferentes e de aceleradores. O escalonador põe cada thread onde a energia por tarefa é menor.',
  diaTitle:'planta ilustrativa de um SoC móvel e o escalonador por carga',
  vb:'0 0 960 580',
  legend:['box','edge'],
  diagram: D => {
    let o = D.plate({x:16,y:30,w:600,h:400,label:'SoC MÓVEL · PLANTA ILUSTRATIVA (SNAPDRAGON-CLASS)',s:0,n:0,hot:[0],tw:380});
    /* CPU */
    o += D.plate({x:32,y:62,w:170,h:140,label:'PRIME ×2',s:1,n:1,hot:[1]});
    [0,1].forEach(i=>{ o += D.box({x:44+i*72,y:90,w:62,h:40,t:'núcleo',sub:'alta f',fs:12,fs2:10.5,s:1,n:1,badge:false}); });
    o += D.box({x:44,y:146,w:134,h:44,t:'L2 do cluster',sub:'compartilhado',fs:12,fs2:10.5,c:'soft',s:1,n:1,badge:false});
    o += D.plate({x:214,y:62,w:250,h:140,label:'PERFORMANCE ×6',s:1,n:1,hot:[1],tw:140});
    for (let i=0;i<6;i++) o += D.box({x:226+(i%3)*76,y:90+Math.floor(i/3)*36,w:66,h:30,t:'núcleo',fs:12,s:1,n:1,badge:false});
    o += D.box({x:226,y:162,w:218,h:30,t:'L2 do cluster · compartilhado',fs:12,c:'soft',s:1,n:1,badge:false});
    o += D.txt(246,216,'configuração ilustrativa: 8 núcleos = 8 threads de hardware, sem SMT',{c:'t2',a:'start',s:1,n:1,hot:[1]});
    /* memória */
    o += D.box({x:478,y:62,w:122,h:62,t:'Cache de',sub:'sistema (SLC)',fs:12.5,s:0,n:0,badge:true});
    o += D.box({x:478,y:136,w:122,h:66,t:'Controlador',sub:'de memória',fs:12.5,s:0,n:0,badge:false});
    /* aceleradores */
    o += D.plate({x:32,y:228,w:230,h:100,label:'GPU',s:2,n:2,hot:[2],tw:56});
    o += D.grid({x:46,y:250,rows:3,cols:10,cell:17,gap:2,s:2,n:2,vals:(i,j)=>rv(i,j,1),badge:false});
    o += D.txt(147,320,'milhares de threads em lockstep',{c:'tm',s:2,n:2,hot:[2]});
    o += D.plate({x:274,y:228,w:170,h:100,label:'NPU',s:2,n:2,hot:[2],tw:56});
    o += D.grid({x:292,y:250,rows:3,cols:6,cell:20,gap:2,s:2,n:2,vals:(i,j)=>rv(i,j,3),badge:false});
    o += D.txt(359,320,'arrays de MACs',{c:'tm',s:2,n:2,hot:[2]});
    o += D.box({x:456,y:228,w:144,h:46,t:'ISP',sub:'imagem da câmera',fs:13,s:2,n:2,badge:false});
    o += D.box({x:456,y:282,w:144,h:46,t:'Modem',sub:'rádio 5G',fs:13,s:2,n:2,badge:false});
    /* interconexão e memória externa */
    o += D.box({x:32,y:342,w:568,h:28,t:'interconexão do SoC (NoC): todos os blocos dividem memória',fs:12.5,c:'dark',s:0,n:0,badge:false});
    o += D.box({x:32,y:384,w:568,h:34,t:'LPDDR · memória principal fora do die',sub:'',fs:13,c:'soft',s:0,n:0,badge:false});
    /* escalonador */
    o += D.plate({x:632,y:30,w:312,h:400,label:'ESCALONADOR POR CARGA',s:3,n:3,hot:[3],tw:190});
    THR.forEach((t,i)=>{
      const y = 66+i*62;
      o += D.txt(648,y+4,t.n,{c:'t1',a:'start',s:3,n:3,hot:[3],size:13});
      o += D.box({x:648,y:y+14,w:130,h:14,t:'',c:'ghost',rx:3,s:3,n:3,hot:[3],badge:false});
      o += D.box({x:648,y:y+14,w:Math.max(4,130*t.l),h:14,t:'',rx:3,s:3,n:3,hot:[3],badge:false});
      o += D.txt(784,y+26,Math.round(t.l*100)+'%',{c:'tm',a:'start',s:3,n:3,hot:[3]});
      o += D.edge([[816,y+21],[830,y+21]],{s:3,n:3,flow:false});
      o += D.box({x:832,y:y+6,w:100,h:30,t:t.c===0?'prime':'performance',fs:11.5,c:t.c===0?'dark':'soft',s:3,n:3,badge:false});
    });
    o += D.txt(788,328,'regra ilustrativa: carga > '+Math.round(THR_CUT*100)+'% vai ao prime;',{c:'t2',s:3,n:3,hot:[3]});
    o += D.txt(788,348,'o resto vai ao performance, em f menor (DVFS)',{c:'t2',s:3,n:3,hot:[3]});
    o += D.txt(788,382,'a decisão visa menor energia por tarefa',{c:'t1',s:3,n:3,hot:[3],size:13});
    o += D.txt(788,404,'dentro do prazo de latência',{c:'t1',s:3,n:3,hot:[3],size:13});
    /* energia */
    o += D.plate({x:16,y:450,w:928,h:118,label:'P = C·V²·f   E = P·t  (SIMULAÇÃO DIDÁTICA)',s:4,n:4,hot:[4,5],tw:330});
    const cx = {n:36,f:250,v:330,p:430,t:560,e:690};
    const hd = [['n','núcleo'],['f','f (GHz)'],['v','V (V)'],['p','P = C·V²·f'],['t','t (s)'],['e','E = P·t (J)']];
    hd.forEach(([k,t])=>{ o += D.txt(cx[k],482,t,{c:'tmb',a:k==='n'?'start':'end',s:k==='t'||k==='e'?5:4,n:k==='t'||k==='e'?5:4,hot:[k==='t'||k==='e'?5:4]}); });
    ROWS.forEach(([c,f],i)=>{
      const y = 506+i*20, s5 = i===2;
      const vals = {n:c.n,f:f2(f,1),v:f2(V(f)),p:f2(P(c,f))+' W',t:f2(T(c,f),3),e:f2(E(c,f))};
      Object.keys(vals).forEach(k=>{ const st = (k==='t'||k==='e'||s5)?5:4;
        o += D.txt(cx[k],y,vals[k],{c:'t1',a:k==='n'?'start':'end',s:st,n:st,hot:[st],size:13}); });
    });
    o += D.txt(920,506,'o eficiente demora 4× mais',{c:'t2',a:'end',s:5,n:5,hot:[5]});
    o += D.txt(920,526,'e gasta '+f2(E(CORES.eff,1.5)/E(CORES.big,3)*100,0)+'% da energia',{c:'t2',a:'end',s:5,n:5,hot:[5]});
    return o;
  },
  steps:[
    {t:'Planta do SoC', d:'blocos + memória comum', cap:'Um SoC (system on chip) reúne CPU, GPU, NPU, ISP e modem no mesmo die, ligados por uma interconexão e por uma memória LPDDR comum. O desenho aqui é <b>ilustrativo</b>, no estilo de um Snapdragon-class.',
      sym:[['\\text{SoC}','sistema inteiro num só chip'],['\\text{NoC}','rede de interconexão do chip']]},
    {t:'Clusters de CPU', d:'prime + performance', cap:'A CPU desenhada tem dois clusters: 2 núcleos prime e 6 núcleos performance, cada cluster com sua L2 compartilhada. Aqui <b>não há SMT</b>: 8 núcleos dão 8 threads de hardware.',
      ex:'2+6=8\\ \\text{núcleos}=8\\ \\text{threads}'},
    {t:'Aceleradores', d:'GPU, NPU, ISP, modem', cap:'GPU e NPU rodam milhares de operações em paralelo, o ISP trata a imagem da câmera e o modem cuida do rádio. Cada bloco faz sua tarefa com muito menos energia que a CPU faria.',
      ex:'E_{\\text{tarefa}}=\\sum_b P_b\\,t_b'},
    {t:'Escalonador', d:'threads por carga', cap:'O escalonador (energy-aware) mede a carga de cada thread e a coloca num cluster. Neste exemplo, cargas acima de 60% vão ao prime e o resto ao performance, em frequência menor.',
      ex:'\\text{jogo}\\ 85\\%\\to\\text{prime};\\ 12\\%\\to\\text{perf}'},
    {t:'Potência dinâmica', d:'$P=C\\,V^2 f$', cap:'A potência dinâmica cresce com a frequência <b>e</b> com o quadrado da tensão, que sobe junto. No modelo, baixar o núcleo grande de 3,0 para 1,5 GHz corta a potência de '+f2(P(CORES.big,3))+' W para '+f2(P(CORES.big,1.5))+' W.',
      ex:'3{,}0\\to1{,}5\\ \\text{GHz}:\\ 2{,}76\\to0{,}91\\ \\text{W}'},
    {t:'Energia por tarefa', d:'$E=P\\cdot t$', cap:'Energia é potência vezes tempo. Para 1 G instruções o núcleo eficiente leva '+f2(T(CORES.eff,1.5),3)+' s e gasta '+f2(E(CORES.eff,1.5))+' J; o grande, '+f2(T(CORES.big,3),3)+' s e '+f2(E(CORES.big,3))+' J. Se o prazo permite, o eficiente vence.',
      ex:'0{,}21\\ \\text{J}<0{,}46\\ \\text{J}'}
  ],
  fm:[
    {n:0, tex:'\\text{SoC}=\\text{CPU}+\\text{GPU}+\\text{NPU}+\\text{ISP}+\\text{modem}', lbl:'blocos que dividem interconexão e memória'},
    {n:1, tex:'\\text{threads}=\\text{núcleos}=2+6=8', lbl:'sem SMT: uma thread de hardware por núcleo'},
    {n:2, tex:'E_{\\text{tarefa}}=\\sum_b P_b\\,t_b', lbl:'cada bloco gasta energia só enquanto trabalha'},
    {n:3, tex:'\\text{carga}>60\\%\\Rightarrow\\text{prime}', lbl:'regra ilustrativa; o resto vai ao performance'},
    {n:4, tex:'P=C\\,V^2\\,f=1\\cdot0{,}96^2\\cdot3{,}0=2{,}76\\ \\text{W}', lbl:'núcleo grande a 3,0 GHz (V = 0,6 + 0,12 f)'},
    {n:5, tex:'E=P\\,t=C\\,V^2\\,\\frac{W}{\\mathrm{IPC}}', lbl:'energia de uma tarefa de W instruções'},
    {n:5, tex:'E_{\\text{ef}}=0{,}21\\ \\text{J},\\quad E_{\\text{gr}}=0{,}46\\ \\text{J}', lbl:'1 G instruções: eficiente a 1,5 GHz × grande a 3,0 GHz'}
  ],
  charts:[
    {name:'Energia × tempo', prov:'sim', note:'Simulação didática do modelo P = C·V²·f, com V = 0,6 + 0,12·f e valores relativos de C e IPC (não são medidas de chip real). Varrendo a frequência, o núcleo eficiente é mais barato, mas só o grande cumpre prazos curtos.',
      fn: api => { const mk = c => { const a = []; for (let f=c.f0; f<=c.f1+1e-9; f+=.1) a.push([+T(c,f).toFixed(4), +E(c,f).toFixed(4)]); return a.sort((p,q)=>p[0]-q[0]); };
        return DL.C.lines({xmin:0, xmax:1.8, ymin:0, ymax:.6, xl:'tempo para 1 G instruções (s)', yl:'energia (J, relativo)', l:52, r:92, endLabels:true,
          xt:[0,.5,1,1.5], xf:v=>String(v).replace('.',','), yt:[0,.2,.4,.6], yf:v=>String(v).replace('.',','), tf:v=>api.nf(v,3),
          series:[{name:'grande', pts:mk(CORES.big), col:DL.SER[0]},{name:'eficiente', pts:mk(CORES.eff), col:DL.SER[2]}],
          marks:[{x:.5, label:'prazo 0,5 s'}]})(api); }}
  ],
  cards:{
    oque:'SoC móvel com CPU em clusters de tipos diferentes, GPU, NPU, ISP e modem, em que o escalonador distribui threads e tarefas por carga e energia.',
    intuicao:'Uma oficina com especialistas: o trabalho pesado vai ao mestre rápido, o leve ao aprendiz devagar, e cada máquina especial cuida do que sabe fazer.',
    quando:'Em dispositivos com bateria e várias cargas ao mesmo tempo: câmera, jogo, rádio, modelos de IA locais e interface.',
    limite:'O desenho aqui é ilustrativo, sem números de um chip real. Colocar thread no cluster errado custa energia ou prazo.',
    custo:'Área de silício para blocos que ficam ociosos, e um escalonador capaz de prever carga e de gerenciar tensão e frequência.'
  },
  refs:[
    {k:'paper', t:'Hennessy, J. L.; Patterson, D. A. (2017). Computer Architecture: A Quantitative Approach. 6. ed. Morgan Kaufmann. (potência dinâmica e energia, cap. 1)'},
    {k:'paper', t:'Tullsen, D. M.; Eggers, S. J.; Levy, H. M. (1995). Simultaneous Multithreading: Maximizing On-Chip Parallelism. In: Proc. ISCA ’95, p. 392–403. ACM.'}
  ],
  books:[]
});
})();
