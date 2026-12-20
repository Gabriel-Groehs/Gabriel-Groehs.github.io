/* Single-thread × multithread — exemplo de brinquedo (núcleo de largura W = 2, miss de cache de 4 ciclos).
   T0: 10 instruções, a 4ª é um load que erra o cache; T1: 6 instruções independentes. Tudo sai de sim() abaixo.
   Ideia de SMT: Tullsen, Eggers & Levy (ISCA 1995); texto de apoio: Hennessy & Patterson, Computer Architecture: A Quantitative Approach, 6ª ed., cap. 3. */
(function(){
const W = 2, LAT = 4, TC = [DL.SER[0], DL.SER[1]];
const T0 = {n:10, miss:3}, T1 = {n:6, miss:-1};
/* emite até W instruções por ciclo; T0 tem prioridade; após o load que erra, a thread só volta LAT ciclos depois */
function sim(ths){
  const nxt = ths.map(()=>0), ready = ths.map(()=>1), grid = [];
  for (let c=1; ths.some((t,i)=>nxt[i]<t.n); c++){
    const slots = [];
    ths.forEach((t,i)=>{
      while (slots.length<W && nxt[i]<t.n && ready[i]<=c){
        const k = nxt[i]++; slots.push({t:i, k:k+1});
        if (k===t.miss){ ready[i] = c+LAT+1; break; }
      }
    });
    grid.push(slots);
  }
  return grid;
}
const ST = sim([T0]), MT = sim([T0,T1]), C1 = ST.length, C2 = MT.length;
const N1 = T0.n, N2 = T0.n+T1.n, CSEQ = C1 + sim([T1]).length;
const U1 = N1/(W*C1), U2 = N2/(W*C2), IPC1 = N1/C1, IPC2 = N2/C2, IPCS = N2/CSEQ;
const BUB = W*LAT;
const pc = v => (v*100).toFixed(1).replace('.',',')+'%', f2 = v => v.toFixed(2).replace('.',',');
const cell = (g,i,j)=>g[j]&&g[j][i];

DL.model({
  id:'st_mt', name:'Single × multithread', full:'Uma segunda thread preenche as bolhas do pipeline', year:1995,
  authors:'Dean Tullsen, Susan Eggers & Henry Levy', venue:'ISCA 1995 (SMT)',
  fam:'core', tipo:'gen', apps:['nlp','gen'],
  summary:'Um núcleo fora de ordem fica parado quando um load erra o cache: os slots de emissão passam vazios. Uma segunda thread, com instruções independentes, ocupa esses slots e sobe o IPC do mesmo silício.',
  diaTitle:'pipeline fora de ordem: uma thread × duas threads no mesmo núcleo',
  vb:'0 0 960 560',
  legend:['box','edge'],
  diagram: D => {
    const sb = D.sb;
    const names = [['Fetch','PC · I-cache'],['Decode','2 instr/ciclo'],['Rename','RAT · regs físicos'],['Issue','fila de emissão'],['Execute','ALU · ALU · LSU'],['Commit','ROB, em ordem']];
    let top = D.plate({x:16,y:30,w:928,h:200,label:'NÚCLEO FORA DE ORDEM · LARGURA W = 2',s:0,n:0,hot:[0]});
    names.forEach((q,i)=>{
      const x = 36+i*152;
      top += D.box({x,y:62,w:124,h:54,t:q[0],sub:q[1],fs:14,s:0,n:0,badge:i===0});
      if (i<5) top += D.edge([[x+124,89],[x+152,89]],{s:0,n:0,flow:false});
    });
    top += D.box({x:36,y:130,w:56,h:26,t:'PC₀',fs:12.5,s:0,n:0,badge:false});
    top += D.box({x:100,y:130,w:56,h:26,t:'PC₁',fs:12.5,c:'gold',s:3,n:3,hot:[3,5],badge:false});
    top += D.box({x:340,y:130,w:56,h:26,t:'RAT₀',fs:12.5,s:0,n:0,badge:false});
    top += D.box({x:404,y:130,w:56,h:26,t:'RAT₁',fs:12.5,c:'gold',s:3,n:3,hot:[3,5],badge:false});
    top += D.box({x:644,y:130,w:124,h:26,t:'load: miss de cache',fs:12,c:'gold',s:2,n:2});
    top += D.txt(554,150,'T1 pronta: emite',{c:'t2',s:3,n:3,hot:[3]});
    top += D.txt(480,206,'PC e RAT replicados por thread · fila, ROB e unidades de execução compartilhados',{c:'t2',s:5,n:5,hot:[5]});

    const grid = (g,x0,y0,s,n,cap) => {
      let r = '';
      for (let j=0;j<g.length;j++) r += D.txt(x0+j*26+12,y0-8,j+1,{c:'tm',s,n,hot:[n]});
      r += D.txt(x0-8,y0+17,'slot 1',{c:'tm',a:'end',s,n,hot:[n]})+D.txt(x0-8,y0+43,'slot 2',{c:'tm',a:'end',s,n,hot:[n]});
      r += D.grid({x:x0,y:y0,rows:2,cols:g.length,cell:24,gap:2,s,n,vals:(i,j)=>cell(g,i,j)?.9:.1,
        colf:(v,i,j)=>{ const q = cell(g,i,j); return q?TC[q.t]:'#aebccb'; }, nums:true,
        fmt:(v,i,j)=>{ const q = cell(g,i,j); return q?q.k:''; }, badge:false});
      r += D.bars({x:x0,y:y0+84,w:g.length*26-2,h:48,vals:g.map(x=>x.length),max:W,gap:2,s,n,hot:[n],cols:()=>'var(--bc)'});
      r += D.txt(x0-8,y0+120,'instr/ciclo',{c:'tm',a:'end',s,n,hot:[n]});
      return r;
    };
    let L = D.plate({x:16,y:254,w:456,h:290,label:'UMA THREAD · '+C1+' CICLOS',s:1,n:1,hot:[1,2]});
    L += grid(ST,100,308,1,1);
    L += D.brace({x1:100+2*26,x2:100+6*26-2,y:454,label:LAT+' bolhas = '+BUB+' slots vazios',s:2,n:2});
    L += D.txt(244,506,'IPC = '+N1+'/'+C1+' = '+f2(IPC1),{c:'t1',s:4,n:4,hot:[4],size:15});
    L += D.txt(244,528,'utilização = '+N1+'/'+(W*C1)+' = '+pc(U1),{c:'t1',s:4,n:4,hot:[4],size:15});
    let R = D.plate({x:488,y:254,w:456,h:290,label:'DUAS THREADS · '+C2+' CICLOS',s:3,n:3,hot:[3,4]});
    R += grid(MT,572,308,3,3);
    R += D.brace({x1:572+2*26,x2:572+5*26-2,y:454,label:'T1 preenche '+T1.n+' de '+BUB+' slots',s:3,n:3});
    R += D.txt(716,506,'IPC = '+N2+'/'+C2+' = '+f2(IPC2),{c:'t1',s:4,n:4,hot:[4],size:15});
    R += D.txt(716,528,'utilização = '+N2+'/'+(W*C2)+' = '+pc(U2),{c:'t1',s:4,n:4,hot:[4],size:15});
    const chip = (x,t,k,s,n) => `<rect x="${x}" y="239" width="12" height="12" rx="2" fill="${TC[k]}" ${D.dat({s,n,hot:[n]})}/>`+D.txt(x+17,250,t,{c:'tm',a:'start',s,n,hot:[n]});
    R += chip(780,'T0 (miss)',0,3,3)+chip(860,'T1',1,3,3);
    return top+L+R;
  },
  steps:[
    {t:'Pipeline', d:'6 estágios, $W=2$', cap:'O núcleo busca (fetch), decodifica, renomeia, emite, executa e confirma (commit) até <b>2 instruções por ciclo</b>. Cada ciclo oferece 2 slots de emissão que podem ser usados ou desperdiçados.',
      ex:'2\\ \\text{slots}\\times9\\ \\text{ciclos}=18\\ \\text{slots}'},
    {t:'Uma thread', d:'T0: 10 instruções', cap:'Sozinha, a thread T0 emite 2 instruções por ciclo enquanto as dependências deixam. O quadro mostra cada slot ocupado (cor da thread) ou vazio (cinza), ciclo a ciclo.',
      ex:'N_0='+N1+',\\ C='+C1+'\\ \\text{ciclos}'},
    {t:'Miss de cache', d:'bolha de 4 ciclos', cap:'A 4ª instrução de T0 é um load que erra o cache: as seguintes dependem dele e esperam <b>4 ciclos</b>. O núcleo fica sem o que emitir e '+BUB+' slots passam vazios.',
      ex:'2\\times4=8\\ \\text{slots perdidos}'},
    {t:'Segunda thread', d:'T1 preenche as bolhas', cap:'T1 tem '+T1.n+' instruções independentes de T0. Nos ciclos 3 a 5 ela ocupa os slots livres, e T0 retoma quando o load volta, no ciclo 7. Nenhuma instrução muda: só o escalonamento.',
      ex:'6\\ \\text{de}\\ 8\\ \\text{slots recuperados}'},
    {t:'IPC e utilização', d:'$U=N/(W\\cdot C)$', cap:'Com duas threads o núcleo emite '+N2+' instruções em '+C2+' ciclos: IPC de '+f2(IPC2)+' contra '+f2(IPC1)+', e utilização de '+pc(U2)+' contra '+pc(U1)+'. A conta usa os mesmos '+W*C2+' slots.',
      ex:'U=\\frac{16}{18}\\approx88{,}9\\%'},
    {t:'Ganho e custo', d:'vazão vs. sequencial', cap:'Rodar T0 e depois T1 levaria '+CSEQ+' ciclos (IPC '+f2(IPCS)+'): o ganho de vazão é <b>'+f2(IPC2/IPCS)+'×</b>. O preço é replicar PC e RAT e dividir fila, ROB e caches entre as threads.',
      sym:[['\\mathrm{IPC}','instruções por ciclo do núcleo'],['U','fração dos slots usados']]}
  ],
  fm:[
    {n:0, tex:'W=2\\ \\text{instr/ciclo},\\quad 18=2\\cdot9', lbl:'largura do núcleo e slots disponíveis'},
    {n:1, tex:'\\mathrm{IPC}_1=\\frac{N_0}{C_1}=\\frac{10}{9}\\approx1{,}11', lbl:'uma thread: instruções por ciclo'},
    {n:2, tex:'\\text{bolhas}=W\\cdot L=2\\cdot4=8\\ \\text{slots}', lbl:'L = latência do miss, em ciclos'},
    {n:3, tex:'N=N_0+N_1=10+6=16', lbl:'instruções emitidas pelas duas threads'},
    {n:4, tex:'U=\\frac{N}{W\\,C}=\\frac{16}{2\\cdot9}\\approx88{,}9\\%', lbl:'utilização dos slots de emissão'},
    {n:4, tex:'\\mathrm{IPC}_2=\\frac{16}{9}\\approx1{,}78', lbl:'IPC com duas threads'},
    {n:5, tex:'\\text{ganho}=\\frac{16/9}{16/12}=1{,}33\\times', lbl:'vazão vs. executar T0 e T1 em sequência'}
  ],
  charts:[
    {name:'Emissão por ciclo', prov:'calc', note:'Instruções emitidas por ciclo no exemplo de brinquedo (W = 2, miss de 4 ciclos), contadas na própria simulação. Uma thread: 10 instruções em 9 ciclos; duas threads: 16 em 9, sem bolha completa.',
      fn: api => DL.C.bars({horiz:false, cats:ST.map((_,i)=>String(i+1)), series:[{name:'uma thread', vals:ST.map(x=>x.length), col:DL.SER[0]},{name:'duas threads', vals:MT.map(x=>x.length), col:DL.SER[1]}],
        dec:0, max:2.4, ny:2, yl:'instruções emitidas', ref:{v:W, label:'W = 2'}, catHead:'Ciclo', thick:13, labelAll:false})(api)}
  ],
  cards:{
    oque:'Executar duas threads no mesmo núcleo superescalar para que uma ocupe os slots que a outra deixaria vazios.',
    intuicao:'É um caixa de supermercado atendendo duas filas: quando o cliente de uma fila procura a carteira, o caixa já atende o da outra.',
    quando:'Cargas com muitos misses de cache ou dependências, e com threads independentes prontas para executar.',
    limite:'Se uma thread já ocupa os slots, o ganho some; as threads disputam fila, ROB e caches, e o ganho fica abaixo de 2×.',
    custo:'Replicar PC, RAT e registradores arquiteturais por thread, mais lógica para escolher a thread a cada ciclo.'
  },
  refs:[
    {k:'paper', t:'Tullsen, D. M.; Eggers, S. J.; Levy, H. M. (1995). Simultaneous Multithreading: Maximizing On-Chip Parallelism. In: Proc. 22nd Annual International Symposium on Computer Architecture (ISCA ’95), p. 392–403. ACM.'},
    {k:'read', t:'Hennessy, J. L.; Patterson, D. A. (2017). Computer Architecture: A Quantitative Approach. 6. ed. Morgan Kaufmann.'}
  ],
  books:[]
});
})();
