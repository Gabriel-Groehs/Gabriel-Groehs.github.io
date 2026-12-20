/* Amdahl (1967) × Gustafson (1988). Exemplo: p = 0,90 de fração paralela, N = 1, 2, 4, 8 e 64 processadores.
   Todas as contas vêm de A() e G() abaixo; gráfico = cálculo exato das duas fórmulas. */
(function(){
const A = (p,N)=>1/((1-p)+p/N), G = (p,N)=>(1-p)+p*N;
const P0 = .9, NS = [1,2,4,8], PS = [.5,.9,.95,.99];
const f = (v,d=2)=>v.toFixed(d).replace('.',',');
const fx = (v,d=2)=>f(v,d)+'×';
const S8 = A(P0,8), G8 = G(P0,8), A64 = A(P0,64), G64 = G(P0,64), E64 = A64/64, LIM = 1/(1-P0);

DL.model({
  id:'amdahl', name:'Amdahl e Gustafson', full:'O limite do paralelismo com carga fixa × tempo fixo', year:1967,
  authors:'Gene Amdahl (1967); John Gustafson (1988)', venue:'AFIPS 1967; CACM 31(5), 1988',
  fam:'scale', tipo:'gen', apps:['nlp','gen'],
  summary:'Com 90% do trabalho paralelo, 64 núcleos aceleram só 8,8 vezes uma carga fixa (Amdahl). Se a carga cresce com a máquina, o mesmo cenário rende 57,7 vezes (Gustafson).',
  diaTitle:'carga fixa (Amdahl) × tempo fixo (Gustafson) com p = 0,90',
  vb:'0 0 960 580',
  legend:['box','edge'],
  diagram: D => {
    const rowY = i => 74+i*48;
    /* Amdahl */
    let o = D.plate({x:16,y:30,w:456,h:262,label:'AMDAHL · CARGA FIXA, TEMPO ENCOLHE',s:0,n:0,hot:[0,1]});
    NS.forEach((N,i)=>{
      const x0 = 70, W1 = 300, s = i===0?0:1, n = i===0?0:1, ser = (1-P0)*W1, par = P0*W1/N;
      o += D.txt(x0-8,rowY(i)+22,'N = '+N,{c:'t2',a:'end',s,n,hot:[n]});
      o += D.box({x:x0,y:rowY(i),w:ser,h:30,t:'',c:'gold',rx:3,s,n,hot:[n],badge:false});
      o += D.box({x:x0+ser,y:rowY(i),w:par,h:30,t:'',c:'soft',rx:3,s,n,hot:[n],badge:false});
      o += D.txt(x0+W1+14,rowY(i)+20,'S = '+fx(A(P0,N)),{c:'t1',a:'start',s:1,n:1,hot:[1],size:13});
    });
    o += D.txt(x0txt(),rowY(0)-6,'1−p = 10% serial',{c:'tm',a:'start',s:0,n:0,hot:[0]});
    o += D.txt(300,rowY(0)-6,'p = 90% paralelo, dividido por N',{c:'tm',a:'start',s:0,n:0,hot:[0]});
    o += D.txt(244,282,'o trecho serial não encolhe: o tempo para em 10% do original',{c:'t2',s:2,n:2,hot:[2]});
    /* Gustafson */
    o += D.plate({x:488,y:30,w:456,h:262,label:'GUSTAFSON · TEMPO FIXO, TRABALHO CRESCE',s:3,n:3,hot:[3]});
    NS.forEach((N,i)=>{
      const x0 = 548, U = 36, S = G(P0,N);
      o += D.txt(x0-8,rowY(i)+22,'N = '+N,{c:'t2',a:'end',s:3,n:3,hot:[3]});
      o += D.box({x:x0,y:rowY(i),w:(1-P0)*U,h:30,t:'',c:'gold',rx:2,s:3,n:3,hot:[3],badge:false});
      o += D.box({x:x0+(1-P0)*U,y:rowY(i),w:P0*N*U,h:30,t:'',c:'soft',rx:3,s:3,n:3,hot:[3],badge:false});
      o += D.txt(x0+310,rowY(i)+20,'S = '+fx(S),{c:'t1',a:'start',s:3,n:3,hot:[3],size:13});
    });
    o += D.txt(716,rowY(0)-6,'trabalho feito no mesmo tempo',{c:'tm',s:3,n:3,hot:[3]});
    o += D.txt(716,282,'a parte paralela cresce com N; a serial fica fixa',{c:'t2',s:3,n:3,hot:[3]});
    /* curvas + tabela */
    o += D.plate({x:16,y:310,w:928,h:260,label:'SPEEDUP DE AMDAHL × N E LIMITE 1/(1−p)',s:2,n:2,hot:[2]});
    const X = N=>90+Math.log2(N)/6*350, Y = S=>528-S/40*180;
    [0,10,20,30,40].forEach(v=>{ o += D.txt(80,Y(v)+4,v,{c:'tm',a:'end',s:2,n:2,hot:[2]}); });
    [1,2,4,8,16,32,64].forEach(N=>{ o += D.txt(X(N),546,N,{c:'tm',s:2,n:2,hot:[2]}); });
    o += D.txt(265,562,'processadores N',{c:'tm',s:2,n:2,hot:[2]});
    PS.forEach((p,k)=>{
      let d = ''; for (let e=0;e<=6.001;e+=.25){ const N = Math.pow(2,e); d += (d?'L':'M')+X(N).toFixed(1)+' '+Y(A(p,N)).toFixed(1); }
      o += D.curve(d,{s:2,n:2,hot:[2],col:DL.SER[k],w:3});
      const lim = 1/(1-p);
      if (lim<=40) o += `<path d="M90 ${Y(lim).toFixed(1)} H440" stroke="${DL.SER[k]}" stroke-opacity=".5" stroke-dasharray="3 4" fill="none" ${D.dat({s:2,n:2,hot:[2]})}/>`;
      o += D.txt(446,Y(A(p,64))+4,'p = '+f(p),{c:'tm',a:'start',s:2,n:2,hot:[2]});
    });
    /* tabela */
    const cols = [{x:580,t:'p'},{x:690,t:'limite 1/(1−p)',s:2},{x:810,t:'Amdahl N=64',s:4},{x:910,t:'Gustafson',s:4}];
    cols.forEach(c=>{ o += D.txt(c.x,350,c.t,{c:'tmb',a:'end',s:c.s||2,n:c.s||2,hot:[c.s||2]}); });
    PS.forEach((p,k)=>{
      const y = 384+k*30, hi = p===P0;
      o += D.txt(cols[0].x,y,f(p),{c:hi?'t1':'t2',a:'end',s:2,n:2,hot:[2]});
      o += D.txt(cols[1].x,y,fx(1/(1-p),0),{c:hi?'t1':'t2',a:'end',s:2,n:2,hot:[2]});
      o += D.txt(cols[2].x,y,fx(A(p,64)),{c:hi?'t1':'t2',a:'end',s:4,n:4,hot:[4]});
      o += D.txt(cols[3].x,y,fx(G(p,64)),{c:hi?'t1':'t2',a:'end',s:4,n:4,hot:[4]});
    });
    o += D.txt(750,524,'p = 0,90 · N = 64:',{c:'t2',s:5,n:5,hot:[5]});
    o += D.txt(750,548,'E = '+f(A64)+' / 64 = '+f(E64*100,1)+'% de eficiência',{c:'t1',s:5,n:5,hot:[5],size:14});
    return o;
    function x0txt(){ return 70; }
  },
  steps:[
    {t:'Serial × paralelo', d:'$1-p$ e $p$', cap:'Toda tarefa tem uma fração <b>serial</b> (1 − p) que não se divide e uma fração <b>paralela</b> p que se reparte entre N processadores. No exemplo, p = 0,90: 10% serial e 90% paralelo.',
      ex:'T(1)=0{,}1+0{,}9=1'},
    {t:'Amdahl', d:'carga fixa, S(N)', cap:'Com a carga fixa, só a parte paralela encolhe: o tempo vai a 0,1 + 0,9/N. Com 8 processadores o ganho é de apenas <b>'+fx(S8)+'</b>, longe dos 8× que o número de núcleos sugere.',
      ex:'S(8)=\\frac{1}{0{,}1+0{,}1125}\\approx4{,}71'},
    {t:'O teto', d:'$S_{\\max}=1/(1-p)$', cap:'Mesmo com infinitos processadores a parte serial permanece: o ganho nunca passa de 1/(1 − p). Com p = 0,90 o teto é de <b>'+fx(LIM,0)+'</b>; com p = 0,99, de 100×.',
      ex:'p=0{,}9\\Rightarrow S_{\\max}=10'},
    {t:'Gustafson', d:'tempo fixo', cap:'Gustafson observa que, com mais processadores, o problema costuma <b>crescer</b> até ocupar o mesmo tempo. Só a parte paralela cresce, e o ganho escalado fica quase linear.',
      ex:'S=0{,}1+0{,}9\\cdot8=7{,}3'},
    {t:'N = 64', d:'as duas visões', cap:'Com 64 processadores e p = 0,90, Amdahl dá '+fx(A64)+' e Gustafson '+fx(G64,1)+'. A diferença não é erro: uma pergunta fixa o trabalho, a outra fixa o tempo.',
      ex:'S_A=8{,}77,\\ S_G=57{,}7'},
    {t:'Eficiência', d:'$E=S/N$', cap:'A eficiência E = S/N mostra quanto de cada processador rende. Em Amdahl com N = 64 ela cai a '+f(E64*100,1)+'%: acima de certo N, mais núcleos custam muito mais do que entregam.',
      sym:[['S','speedup sobre 1 processador'],['E','fração útil de cada processador']]}
  ],
  fm:[
    {n:0, tex:'T(N)=T_1\\left[(1-p)+\\frac{p}{N}\\right]', lbl:'tempo com N processadores (carga fixa)'},
    {n:1, tex:'S(N)=\\frac{1}{(1-p)+p/N}', lbl:'lei de Amdahl'},
    {n:1, tex:'S(8)=\\frac{1}{0{,}10+0{,}1125}\\approx4{,}71', lbl:'p = 0,90 e N = 8'},
    {n:2, tex:'S_{\\max}=\\lim_{N\\to\\infty}S=\\frac{1}{1-p}=10', lbl:'o teto imposto pela fração serial'},
    {n:3, tex:'S_G(N)=(1-p)+p\\,N=0{,}1+0{,}9\\cdot8=7{,}3', lbl:'lei de Gustafson (speedup escalado)'},
    {n:4, tex:'N=64:\\ S_A=8{,}77,\\quad S_G=57{,}7', lbl:'mesmo p, perguntas diferentes'},
    {n:5, tex:'E(N)=\\frac{S(N)}{N}=\\frac{8{,}77}{64}=13{,}7\\%', lbl:'eficiência de Amdahl com 64 processadores'}
  ],
  charts:[
    {name:'Speedup × processadores', prov:'calc', note:'Cálculo exato das duas fórmulas, N de 1 a 64. Amdahl satura em 1/(1 − p): 2×, 10×, 20× e 100× (o último ainda em 39,3× com N = 64). Gustafson, com p = 0,90, chega a 57,7×.',
      fn: api => { const Ns = []; for (let n=1;n<=64;n++) Ns.push(n);
        return DL.C.lines({xmin:1, xmax:64, ymin:0, ymax:64, xlog:true, xl:'processadores N', yl:'speedup S', l:46, r:118, endLabels:true,
          xt:[1,2,4,8,16,32,64], xf:v=>String(v), yt:[0,16,32,48,64], yf:v=>String(v), tf:v=>api.nf(v,2)+'×',
          series:[...PS.map((p,k)=>({name:'Amdahl p='+String(p).replace('.',','), pts:Ns.map(n=>[n,A(p,n)]), col:DL.SER[k], ldy:k===0?0:0})),
                  {name:'Gustafson p=0,9', pts:Ns.map(n=>[n,G(.9,n)]), col:DL.SER[5], dash:[5,4]}]})(api); }}
  ],
  cards:{
    oque:'Duas leis sobre o ganho de usar N processadores: Amdahl (carga fixa, limitada pela parte serial) e Gustafson (tempo fixo, carga que cresce).',
    intuicao:'Uma fila de caixas: abrir mais caixas acelera o atendimento, mas quem tem de passar pelo mesmo guichê único continua esperando.',
    quando:'Amdahl serve para decidir se vale paralelizar um programa existente; Gustafson, para ver se uma máquina maior resolve problemas maiores.',
    limite:'Ambas ignoram custo de comunicação, sincronização e contenção de memória, que reduzem ainda mais o ganho real.',
    custo:'O custo está em medir p com profiling honesto: um p superestimado promete ganhos que o hardware não entrega.'
  },
  refs:[
    {k:'paper', t:'Amdahl, G. M. (1967). Validity of the single processor approach to achieving large scale computing capabilities. In: Proc. AFIPS Spring Joint Computer Conference, p. 483–485. ACM.'},
    {k:'paper', t:'Gustafson, J. L. (1988). Reevaluating Amdahl’s Law. Communications of the ACM, v. 31, n. 5, p. 532–533.'},
    {k:'read', t:'Hennessy, J. L.; Patterson, D. A. (2017). Computer Architecture: A Quantitative Approach. 6. ed. Morgan Kaufmann.'}
  ],
  books:[]
});
})();
