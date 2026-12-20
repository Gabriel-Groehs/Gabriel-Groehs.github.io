/* Hyper-Threading por dentro — classificação replicado / particionado / compartilhado conforme Marr et al. (Intel Technology Journal, 2002).
   Tamanhos de ROB e filas são ILUSTRATIVOS (128 → 64 + 64); o gráfico é simulação didática: ganho = κ · U2/u, U2 = 1 − (1 − u)². */
(function(){
const TC = [DL.SER[0], DL.SER[1]], KAPPA = .85;
const ROB = 128, ROBH = ROB/2;
/* fetch alternado; LP1 parada (miss) nos ciclos 5 a 7: LP0 usa o ciclo */
const STALL1 = c => c>=5 && c<=7;
const FETCH = (()=>{ const r = []; let last = 1; for (let c=1;c<=8;c++){ let want = 1-last; if (want===1 && STALL1(c)) want = 0; r.push(want); last = want; } return r; })();
const F0 = FETCH.filter(x=>x===0).length, F1 = FETCH.length-F0;
const U0 = .5, U2 = 1-Math.pow(1-U0,2), GI = U2/U0, GC = KAPPA*GI;
const r2 = v => (Math.round(v*100+1e-9)/100).toFixed(2).replace('.',',');
const gain = (u,k) => k*(1-Math.pow(1-u,2))/u;

DL.model({
  id:'hyperthreading', name:'Hyper-Threading', full:'Dentro de um núcleo SMT: o que se replica, divide e compartilha', year:2002,
  authors:'Deborah T. Marr et al.', venue:'Intel Technology Journal, 2002',
  fam:'core', tipo:'gen', apps:['nlp','gen'],
  summary:'Um núcleo com Hyper-Threading aparece como dois processadores lógicos. Replica só o estado de cada thread, divide as filas e compartilha as unidades de execução e as caches.',
  diaTitle:'um núcleo físico, dois processadores lógicos: replicado, particionado, compartilhado',
  vb:'0 0 960 560',
  legend:['box','edge'],
  diagram: D => {
    let o = D.plate({x:16,y:30,w:604,h:346,label:'NÚCLEO FÍSICO · 2 PROCESSADORES LÓGICOS',s:0,n:0,hot:[0]});
    o += D.box({x:36,y:48,w:270,h:30,t:'LP₀ · thread 0',fs:13,s:0,n:0,badge:true});
    o += D.box({x:330,y:48,w:270,h:30,t:'LP₁ · thread 1',fs:13,s:0,n:0,badge:false});
    /* replicado */
    o += D.plate({x:28,y:94,w:580,h:88,label:'REPLICADO · um conjunto por thread',s:1,n:1,hot:[1],c:'navy'});
    const rep = ['Registradores arq.','PC (contador)','RAT (renomeação)','Pilha de retorno'];
    [40,334].forEach(x0=>rep.forEach((t,i)=>{ o += D.box({x:x0+(i%2)*136,y:108+Math.floor(i/2)*34,w:128,h:28,t,fs:11.5,s:1,n:1,badge:false}); }));
    /* particionado */
    o += D.plate({x:28,y:196,w:580,h:94,label:'PARTICIONADO · metade para cada thread',s:2,n:2,hot:[2]});
    const part = (x,lab) => D.grid({x,y:218,rows:1,cols:16,cell:14,gap:2,s:2,n:2,vals:()=>.9,colf:(v,i,j)=>TC[j<8?0:1],badge:false})
      + D.txt(x+126,254,lab,{c:'tmb',s:2,n:2,hot:[2]});
    o += part(40,'ROB: '+ROB+' → '+ROBH+' + '+ROBH);
    o += part(330,'fila de load/store: 2 metades');
    o += D.txt(318,276,'tamanhos ilustrativos',{c:'tm',s:2,n:2,hot:[2]});
    /* compartilhado */
    o += D.plate({x:28,y:304,w:580,h:64,label:'COMPARTILHADO · quem pedir primeiro',s:3,n:3,hot:[3],c:'navy'});
    ['Unidades de execução','Caches L1 / L2','TLB de dados','Preditor de desvios'].forEach((t,i)=>{ o += D.box({x:36+i*144,y:322,w:130,h:34,t,fs:11.5,s:3,n:3,badge:false}); });
    /* fetch alternado */
    o += D.plate({x:640,y:30,w:304,h:346,label:'BUSCA ALTERNADA',s:4,n:4,hot:[4]});
    const gx = 690, gy = 100;
    for (let j=0;j<8;j++) o += D.txt(gx+j*26+12,gy-8,j+1,{c:'tm',s:4,n:4,hot:[4]});
    o += D.txt(gx-8,gy+16,'LP₀',{c:'tm',a:'end',s:4,n:4,hot:[4]})+D.txt(gx-8,gy+42,'LP₁',{c:'tm',a:'end',s:4,n:4,hot:[4]});
    o += D.grid({x:gx,y:gy,rows:2,cols:8,cell:24,gap:2,s:4,n:4,vals:(i,j)=>FETCH[j]===i?.9:(i===1&&STALL1(j+1)?.5:.1),
      colf:(v,i,j)=>FETCH[j]===i?TC[i]:(i===1&&STALL1(j+1)?'#e3b4b4':'#aebccb'), badge:false});
    o += D.brace({x1:gx+4*26,x2:gx+7*26-2,y:160,label:'LP₁ espera o miss',s:4,n:4});
    o += D.txt(792,220,'LP₀ busca '+F0+' de 8 ciclos',{c:'t1',s:4,n:4,hot:[4]});
    o += D.txt(792,242,'LP₁ busca '+F1+' de 8 ciclos',{c:'t1',s:4,n:4,hot:[4]});
    o += D.txt(792,276,'se uma thread pára, a outra ganha o ciclo',{c:'t2',s:4,n:4,hot:[4]});
    o += D.txt(792,296,'e, parada de vez, recebe as filas inteiras',{c:'t2',s:4,n:4,hot:[4]});
    /* ganho */
    o += D.plate({x:16,y:392,w:928,h:160,label:'GANHO DO SMT × USO DO NÚCLEO (SIMULAÇÃO)',s:5,n:5,hot:[5]});
    const X = u => 90+(u-.1)/.8*300, Y = g => 524-(g-.8)/1.2*100;
    o += `<path d="M90 ${Y(1).toFixed(1)} H390" stroke="#9aa7b5" stroke-dasharray="3 3" fill="none" ${D.dat({s:5,n:5,hot:[5]})}/>`;
    o += D.txt(80,Y(1)+4,'1×',{c:'tm',a:'end',s:5,n:5,hot:[5]})+D.txt(80,Y(2)+4,'2×',{c:'tm',a:'end',s:5,n:5,hot:[5]});
    const path = k => { let d = ''; for (let u=.1;u<=.9001;u+=.1) d += (d?'L':'M')+X(u).toFixed(1)+' '+Y(gain(u,k)).toFixed(1); return d; };
    o += D.curve(path(1),{s:5,n:5,hot:[5],col:DL.SER[0],w:3});
    o += D.curve(path(KAPPA),{s:5,n:5,hot:[5],col:DL.SER[1],w:3});
    o += D.txt(X(.1)+6,Y(gain(.1,1))-10,'ideal',{c:'tm',a:'start',s:5,n:5,hot:[5]});
    o += D.txt(X(.9)-4,Y(gain(.9,KAPPA))+16,'com disputa (κ = 0,85)',{c:'tm',a:'end',s:5,n:5,hot:[5]});
    [[U0,1],[U0,KAPPA]].forEach(q=>{ o += `<circle cx="${X(q[0]).toFixed(1)}" cy="${Y(gain(q[0],q[1])).toFixed(1)}" r="4.5" fill="var(--bc)" ${D.dat({s:5,n:5,hot:[5]})}/>`; });
    o += D.txt(90,545,'0,1',{c:'tm',s:5,n:5,hot:[5]})+D.txt(X(.5),545,'0,5',{c:'tm',s:5,n:5,hot:[5]})+D.txt(390,545,'0,9',{c:'tm',s:5,n:5,hot:[5]});
    o += D.txt(460,444,'u = '+r2(U0)+' (uma thread usa metade dos slots)',{c:'t2',a:'start',s:5,n:5,hot:[5]});
    o += D.txt(460,474,'U₂ = 1 − (1 − u)² = '+r2(U2),{c:'t1',a:'start',s:5,n:5,hot:[5],size:15});
    o += D.txt(460,502,'ganho ideal = U₂ / u = '+r2(GI)+'×',{c:'t1',a:'start',s:5,n:5,hot:[5],size:15});
    o += D.txt(460,530,'com κ = 0,85: '+r2(GC)+'×',{c:'t1',a:'start',s:5,n:5,hot:[5],size:15});
    return o;
  },
  steps:[
    {t:'Dois lógicos', d:'1 físico = 2 lógicos', cap:'Com Hyper-Threading o sistema operacional enxerga <b>dois processadores lógicos</b> (LP) em cada núcleo físico. Cada LP guarda um contexto, mas os dois dividem o mesmo pipeline.',
      ex:'1\\ \\text{núcleo}\\Rightarrow2\\ \\text{LPs}'},
    {t:'Replicado', d:'estado de cada thread', cap:'Cada LP tem sua cópia dos registradores arquiteturais, do contador de programa (PC), da tabela de renomeação (RAT) e da pilha de retorno. É o mínimo para ser uma thread independente.',
      ex:'2\\times(\\text{regs},\\mathrm{PC},\\mathrm{RAT})'},
    {t:'Particionado', d:'filas divididas ao meio', cap:'Estruturas que guardam instruções em voo, como o ROB e as filas de load/store, são <b>divididas</b>: cada LP ocupa metade. Assim uma thread parada não trava a outra.',
      ex:'128\\to64+64\\ \\text{entradas}'},
    {t:'Compartilhado', d:'unidades e caches', cap:'As unidades de execução, as caches, o TLB de dados e o preditor de desvios são <b>compartilhados</b>: servem quem pedir primeiro. É daí que vem o ganho, e também a disputa entre as threads.',
      sym:[['\\text{UE}','unidade de execução'],['\\text{LP}','processador lógico']]},
    {t:'Busca alternada', d:'rodízio com parada', cap:'A cada ciclo o núcleo busca instruções de um LP, alternando. Se um deles espera um miss, o outro fica com o ciclo: neste exemplo LP₀ busca '+F0+' de 8 ciclos e LP₁ busca '+F1+'.',
      ex:F0+'/8\\ \\text{e}\\ '+F1+'/8\\ \\text{dos ciclos}'},
    {t:'Ganho da carga', d:'$U_2=1-(1-u)^2$', cap:'O ganho depende de quanto a thread já usa do núcleo: com <b>u = 0,5</b>, duas threads chegariam a 0,75 e ao ganho ideal de 1,5×. A disputa por cache e filas o reduz, e perto de u = 1 o ganho some.',
      ex:'0{,}85\\cdot1{,}5\\approx1{,}28\\times'}
  ],
  fm:[
    {n:0, tex:'1\\ \\text{núcleo físico}=2\\ \\text{LPs}', lbl:'dois contextos sobre o mesmo pipeline'},
    {n:1, tex:'\\text{replicado}=2\\times(\\text{regs},\\mathrm{PC},\\mathrm{RAT})', lbl:'estado arquitetural de cada thread'},
    {n:2, tex:'\\mathrm{ROB}_{\\mathrm{LP}}=\\frac{128}{2}=64', lbl:'metade do ROB por thread (valor ilustrativo)'},
    {n:3, tex:'\\mathrm{UE}_{\\mathrm{LP}_0}=\\mathrm{UE}_{\\mathrm{LP}_1}=\\mathrm{UE}_{\\text{núcleo}}', lbl:'as unidades de execução são as mesmas'},
    {n:4, tex:'\\text{busca}:\\ \\mathrm{LP}_0=5/8,\\ \\mathrm{LP}_1=3/8', lbl:'ciclos de busca no exemplo da grade'},
    {n:5, tex:'U_2=1-(1-u)^2=0{,}75', lbl:'uso do núcleo com duas threads independentes'},
    {n:5, tex:'\\text{ganho}=\\kappa\\,\\frac{U_2}{u}=0{,}85\\cdot1{,}5\\approx1{,}28', lbl:'κ = perda por disputa de recursos'}
  ],
  charts:[
    {name:'Ganho × uso do núcleo', prov:'sim', note:'Simulação didática, não medida: ganho = κ·U₂/u, com U₂ = 1 − (1 − u)². Com κ = 1 (ideal) e κ = 0,85 (disputa de cache e filas). Quanto mais cheio o núcleo, menor o ganho.',
      fn: api => { const us = []; for (let u=.1;u<=.9001;u+=.05) us.push(Math.round(u*100)/100);
        return DL.C.lines({xmin:.1, xmax:.9, ymin:.8, ymax:2, xl:'uso do núcleo por uma thread (u)', yl:'ganho de vazão (×)', l:52, endLabels:false,
          xt:[.1,.3,.5,.7,.9], xf:v=>String(v).replace('.',','), yt:[1,1.5,2], yf:v=>String(v).replace('.',',')+'×', tf:v=>api.nf(v,2)+'×',
          series:[{name:'ideal (κ = 1)', pts:us.map(u=>[u,gain(u,1)]), col:DL.SER[0]},{name:'com disputa (κ = 0,85)', pts:us.map(u=>[u,gain(u,KAPPA)]), col:DL.SER[1]}],
          marks:[{x:.5, label:'u = 0,5'}]})(api); }}
  ],
  cards:{
    oque:'Implementação de SMT da Intel: um núcleo físico exposto como dois processadores lógicos que dividem o mesmo pipeline.',
    intuicao:'Dois cozinheiros com cadernos de receitas próprios (estado replicado) dividindo o mesmo fogão e a mesma bancada (unidades e caches).',
    quando:'Cargas com latências de memória e dependências, que deixam unidades ociosas, e com várias threads independentes.',
    limite:'O ganho varia muito com a carga e pode ser nulo ou negativo se as threads brigam por cache ou já enchem o núcleo.',
    custo:'Estado replicado, filas divididas e lógica de seleção; o efeito de uma thread na outra complica a latência e a segurança.'
  },
  refs:[
    {k:'paper', t:'Marr, D. T. et al. (2002). Hyper-Threading Technology Architecture and Microarchitecture. Intel Technology Journal, v. 6, n. 1, p. 4–15.'},
    {k:'paper', t:'Tullsen, D. M.; Eggers, S. J.; Levy, H. M. (1995). Simultaneous Multithreading: Maximizing On-Chip Parallelism. In: Proc. ISCA ’95, p. 392–403. ACM.'},
    {k:'read', t:'Hennessy, J. L.; Patterson, D. A. (2017). Computer Architecture: A Quantitative Approach. 6. ed. Morgan Kaufmann.'}
  ],
  books:[]
});
})();
