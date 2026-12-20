/* Grade de slots de emissão (estilo da Fig. 1 de Tullsen, Eggers & Levy, ISCA 1995), em 8 ciclos × 4 slots.
   Três threads de brinquedo: T0 (ILP 3, miss no 4º load), T1 (ILP 2, miss no 3º), T2 (ILP 2, miss no 6º); miss = 4 ciclos.
   As quatro grades, as perdas e as utilizações saem todas de run() abaixo. Não são medidas de hardware real. */
(function(){
const W = 4, C = 8, LAT = 4, TC = [DL.SER[0], DL.SER[1], DL.SER[2]];
const TH = [{ilp:3, miss:3}, {ilp:2, miss:2}, {ilp:2, miss:5}];
function run(scheme){
  const nxt = [0,0,0], ready = [1,1,1], grid = []; let cur = 0;
  for (let c=1; c<=C; c++){
    const slots = [];
    const issue = i => {
      let n = 0;
      while (n<W && ready[i]<=c && slots.length<W && n<TH[i].ilp){
        const k = nxt[i]++; slots.push(i); n++;
        if (k===TH[i].miss || (k>TH[i].miss && (k-TH[i].miss)%9===0)){ ready[i] = c+LAT+1; break; }
      }
    };
    if (scheme==='ss') issue(0);
    else if (scheme==='cg'){
      if (ready[cur]>c){ const nx = [1,2].map(d=>(cur+d)%3).find(j=>ready[j]<=c); if (nx!==undefined) cur = nx; }  /* troca de contexto: ciclo de bolha */
      else issue(cur);
    }
    else if (scheme==='fg'){ for (let d=0; d<3; d++){ const i = (c-1+d)%3; if (ready[i]<=c){ issue(i); break; } } }
    else { for (let d=0; d<3; d++){ const i = (c-1+d)%3; if (ready[i]<=c) issue(i); } }
    grid.push(slots);
  }
  const used = grid.reduce((a,x)=>a+x.length,0), vert = grid.filter(x=>!x.length).length*W, hor = grid.reduce((a,x)=>a+(x.length?W-x.length:0),0);
  return {grid, used, vert, hor, U:used/(W*C)};
}
const SC = ['ss','cg','fg','smt'].map(run);
const NAMES = ['Superescalar','Grão grosso','Grão fino','SMT'];
const pc = v => (v*100).toFixed(1).replace('.',',')+'%';
const cell = (g,i,j)=>{ const r = g[j]; return r && r.length>i ? r[i] : null; };
/* slots de cada ciclo são preenchidos de cima para baixo na ordem de emissão */

DL.model({
  id:'issue_slots', name:'Grão fino, grosso e SMT', full:'Quatro jeitos de usar os slots de emissão de um núcleo superescalar', year:1995,
  authors:'Dean Tullsen, Susan Eggers & Henry Levy', venue:'ISCA 1995 (SMT)',
  fam:'core', tipo:'gen', apps:['nlp','gen'],
  summary:'Num núcleo de 4 slots, a thread única deixa slots vazios por dois motivos: ILP baixo dentro do ciclo (horizontal) e ciclos parados (vertical). Só o SMT ataca os dois ao mesmo tempo.',
  diaTitle:'grade de 4 slots × 8 ciclos: superescalar, grão grosso, grão fino e SMT',
  vb:'0 0 960 580',
  legend:['box','edge'],
  diagram: D => {
    const order = [0,1,2,3], pos = [[16,30],[504,30],[16,262],[504,262]];
    const cap = [
      'só T0 · ILP ≤ 3 · para no miss',
      'T0 até o miss; troca custa 1 ciclo',
      'uma thread por ciclo, em rodízio',
      'várias threads preenchem o mesmo ciclo'
    ];
    let out = '';
    order.forEach(k=>{
      const R = SC[k], [x,y] = pos[k], g = R.grid, s = k, n = k;
      out += D.plate({x,y,w:440,h:212,label:NAMES[k].toUpperCase()+' · '+R.used+' de '+(W*C)+' SLOTS',s,n,hot:[n]});
      const x0 = x+60, y0 = y+52;
      for (let j=0;j<C;j++) out += D.txt(x0+j*24+11,y0-8,j+1,{c:'tm',s,n,hot:[n]});
      for (let i=0;i<W;i++) out += D.txt(x0-7,y0+i*24+16,'s'+(i+1),{c:'tm',a:'end',s,n,hot:[n]});
      out += D.grid({x:x0,y:y0,rows:W,cols:C,cell:22,gap:2,s,n,vals:(i,j)=>cell(g,i,j)!==null?.9:.1,
        colf:(v,i,j)=>{ const q = cell(g,i,j); return q!==null?TC[q]:'#aebccb'; }, badge:false});
      out += D.txt(x0+95,y0+112,cap[k],{c:'t2',s,n,hot:[n]});
      /* perdas */
      const tx = x0+208;
      out += D.txt(tx,y0+16,'usados: '+R.used,{c:'t1',a:'start',s:4,n:4,hot:[4]});
      out += D.txt(tx,y0+40,'vertical: '+R.vert,{c:'t2',a:'start',s:4,n:4,hot:[4]});
      out += D.txt(tx,y0+60,'horizontal: '+R.hor,{c:'t2',a:'start',s:4,n:4,hot:[4]});
      out += D.txt(tx,y0+86,'U = '+pc(R.U),{c:'t1',a:'start',s:4,n:4,hot:[4],size:15});
    });
    /* utilização por esquema */
    let b = D.plate({x:16,y:494,w:928,h:72,label:'UTILIZAÇÃO = SLOTS USADOS ÷ (4 × 8)',s:5,n:5,hot:[5]});
    SC.forEach((R,k)=>{
      const bx = 36+k*226;
      b += D.box({x:bx,y:512,w:190,h:14,t:'',c:'ghost',rx:3,s:5,n:5,hot:[5],badge:false});
      b += D.box({x:bx,y:512,w:Math.max(4,190*R.U),h:14,t:'',rx:3,s:5,n:5,hot:[5],badge:false});
      b += D.txt(bx,546,NAMES[k]+' '+pc(R.U),{c:'t1',a:'start',s:5,n:5,hot:[5],size:13});
    });
    const chip = (x,t,k) => `<rect x="${x}" y="2" width="12" height="12" rx="2" fill="${TC[k]}" ${D.dat({s:0,n:0,hot:[0]})}/>`+D.txt(x+17,13,t,{c:'tm',a:'start',s:0,n:0,hot:[0]});
    out += chip(660,'T0',0)+chip(720,'T1',1)+chip(780,'T2',2);
    return out+b;
  },
  steps:[
    {t:'Superescalar', d:'uma thread, 4 slots', cap:'Um núcleo superescalar emite até 4 instruções por ciclo, mas uma só thread raramente as tem prontas. A grade mostra '+SC[0].used+' dos '+(W*C)+' slots usados em 8 ciclos: o resto é desperdício.',
      ex:'U=\\frac{10}{32}='+pc(SC[0].U).replace('%','\\%').replace(',','{,}')},
    {t:'Grão grosso', d:'troca no miss', cap:'No multithreading de grão grosso (coarse-grained), o núcleo roda uma thread até um evento longo, como o miss, e então troca de contexto. A troca custa um ciclo de bolha, e a thread nova ainda usa poucos slots.',
      ex:'U=\\frac{11}{32}\\approx34{,}4\\%'},
    {t:'Grão fino', d:'rodízio a cada ciclo', cap:'No grão fino (fine-grained), a cada ciclo o núcleo escolhe <b>uma</b> thread pronta, em rodízio. Os ciclos parados somem quase todos, mas cada ciclo ainda serve uma thread só.',
      ex:'U=\\frac{13}{32}\\approx40{,}6\\%'},
    {t:'SMT', d:'threads no mesmo ciclo', cap:'No SMT (Simultaneous Multithreading), as threads prontas dividem os slots <b>do mesmo ciclo</b>: T0 usa 3 slots e T1 completa o quarto. Os slots deixam de pertencer a uma thread por ciclo.',
      ex:'U=\\frac{19}{32}\\approx59{,}4\\%'},
    {t:'Dois desperdícios', d:'vertical × horizontal', cap:'Perda <b>vertical</b> é o ciclo inteiro sem emissão; <b>horizontal</b> são os slots vazios de um ciclo que emitiu algo. O grão fino quase zera a vertical, mas só o SMT reduz as duas.',
      ex:'32=19+8+5\\ \\text{(SMT)}'},
    {t:'Utilização', d:'comparação das quatro', cap:'Com as mesmas threads e o mesmo miss de 4 ciclos, a utilização sobe de '+pc(SC[0].U)+' (superescalar) para '+pc(SC[3].U)+' (SMT). Ainda sobram '+SC[3].vert+' slots verticais: quando todas as threads esperam, nada se emite.',
      ex:'19/10=1{,}9\\times\\ \\text{mais slots usados}'}
  ],
  fm:[
    {n:0, tex:'U=\\frac{u}{W\\,C}=\\frac{10}{4\\cdot8}=31{,}3\\%', lbl:'superescalar: slots usados ÷ slots totais'},
    {n:1, tex:'U=\\frac{11}{32}=34{,}4\\%,\\ \\text{troca}=1\\ \\text{ciclo}', lbl:'grão grosso: a troca de contexto custa uma bolha'},
    {n:2, tex:'U=\\frac{13}{32}=40{,}6\\%', lbl:'grão fino: uma thread por ciclo'},
    {n:3, tex:'U=\\frac{19}{32}=59{,}4\\%', lbl:'SMT: várias threads no mesmo ciclo'},
    {n:4, tex:'W\\,C=u+V+H=19+8+5', lbl:'V = perda vertical, H = perda horizontal (SMT)'},
    {n:5, tex:'\\frac{U_{\\mathrm{SMT}}}{U_{\\mathrm{SS}}}=\\frac{19}{10}=1{,}9\\times', lbl:'mais slots usados que o superescalar'}
  ],
  charts:[
    {name:'Utilização por esquema', prov:'calc', note:'Slots usados ÷ 32 em cada grade, com as mesmas três threads de brinquedo e miss de 4 ciclos. É a contagem da simulação, não medida de um processador real.',
      fn: api => DL.C.bars({cats:NAMES, series:[{name:'utilização (%)', vals:SC.map(R=>R.U*100), colf:i=>[DL.SER[5],DL.SER[1],DL.SER[2],DL.SER[0]][i]}],
        dec:1, unit:'%', max:100, xl:'% dos 32 slots usados', catHead:'Esquema', hl:[3], thick:26})(api)}
  ],
  cards:{
    oque:'Comparação de como um núcleo de 4 slots reparte seus ciclos entre threads: superescalar, grão grosso, grão fino e SMT.',
    intuicao:'Quatro lugares numa mesa: o grão fino serve um grupo por vez, e o SMT senta gente de grupos diferentes na mesma rodada.',
    quando:'SMT rende quando há threads independentes e o núcleo tem slots e unidades de sobra; o grão fino e o grosso servem a núcleos simples.',
    limite:'Nenhum esquema recupera o ciclo em que todas as threads esperam memória; e cada thread extra disputa cache e filas.',
    custo:'Do grão grosso ao SMT cresce a lógica de seleção, de renomeação e o estado por thread.'
  },
  refs:[
    {k:'paper', t:'Tullsen, D. M.; Eggers, S. J.; Levy, H. M. (1995). Simultaneous Multithreading: Maximizing On-Chip Parallelism. In: Proc. 22nd Annual International Symposium on Computer Architecture (ISCA ’95), p. 392–403. ACM.'},
    {k:'read', t:'Hennessy, J. L.; Patterson, D. A. (2017). Computer Architecture: A Quantitative Approach. 6. ed. Morgan Kaufmann.'}
  ],
  books:[]
});
})();
