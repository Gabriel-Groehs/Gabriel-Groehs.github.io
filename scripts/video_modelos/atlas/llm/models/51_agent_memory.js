/* Memória de agentes. Conteúdo: architecture_ai.html, T('memory'). Park et al. (2023), Packer et al. (2023), Sumers et al. (2023).
   Exemplo (calc, fórmulas da página): agente de atendimento bancário com 25 memórias do cliente; 5 candidatas por similaridade.
   score(m) = α·γ^Δt + β·importância + η·cos, com α = β = η = 1, γ = 0,97 por hora e k = 3. Importância e cos são valores
   ilustrativos (sim) do exemplo; o score, a meia-vida e o ranking saem das constantes abaixo. Retenção: R(t) = e^(−t/S), t = 48 h. */
(function(){
const G = .97, GREF = .99, A = 1, B = 1, H = 1, K = 3, NMEM = 25;
const M0 = [['limite do cartão (#4521)',6,.70,.88],['prefere respostas curtas',2,.60,.82],['conta PJ aberta em 2023',48,.90,.74],['trocou de e-mail',72,.50,.30],['pediu café ontem',30,.10,.20]];
const rec = (g,t) => Math.pow(g,t);
const MEM = M0.map(([n,dt,imp,cs])=>({n,dt,imp,cs,r:rec(G,dt),sc:A*rec(G,dt)+B*imp+H*cs})).sort((a,b)=>b.sc-a.sc);
const HL = Math.log(.5)/Math.log(G), HLREF = Math.log(.5)/Math.log(GREF);
const S1 = 24, S2 = 72, T48 = 48, R1 = Math.exp(-T48/S1), R2 = Math.exp(-T48/S2);
const f2 = v => v.toFixed(2).replace('.',','), f3 = v => v.toFixed(3).replace('.',','), f1 = v => v.toFixed(1).replace('.',',');
const pct1 = v => (v*100).toFixed(1).replace('.',',')+'%';
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);

DL.model({
  id:'memory', name:'Memória de agentes', full:'Quatro memórias, escrita, recuperação por score e esquecimento', year:2023,
  authors:'Joon Sung Park et al.', venue:'UIST 2023 (Generative Agents)',
  fam:'agent', tipo:'agente', apps:['nlp','ctrl'],
  summary:'O LLM não lembra nada entre chamadas: a memória é um sistema externo que decide o que gravar, o que trazer de volta, por recência, importância e relevância, e quando esquecer.',
  diaTitle:'quatro memórias CoALA, política de escrita, score de recuperação, decaimento, paginação contexto e disco, esquecimento',
  vb:'0 0 960 580',
  legend:['box','edge'],
  diagram: D => {
    const E = edgeOf(D);
    /* ---------- A · tipos + escrita ---------- */
    let a = '';
    [['Trabalho','contexto do turno atual','dark'],['Episódica','chamado #4521: limite do cartão','soft'],['Semântica','prefere respostas curtas','soft'],['Procedural','skill “abrir chamado” + regras','gold']].forEach(([t,s,c],i)=>{
      a += D.box({x:32+(i%2)*212,y:58+Math.floor(i/2)*68,w:196,h:56,t,sub:s,fs:13.5,c,s:0,n:0,badge:i===0});
    });
    a += D.box({x:32,y:198,w:112,h:44,t:'evento',sub:'turno do usuário',fs:13,c:'ghost',s:1,n:1,badge:true});
    a += E([[144,220],[168,220]],{s:1,n:1});
    a += D.box({x:170,y:198,w:132,h:44,t:'write_policy',sub:'explícito? tipo ok?',fs:13,c:'gold',s:1,n:1,badge:false});
    a += E([[302,220],[326,220]],{s:1,n:1});
    a += D.box({x:328,y:198,w:112,h:44,t:'grava',sub:'com fonte e data',fs:13,c:'dark',s:1,n:1,badge:false});
    a += D.txt(236,272,'só preferência, fato ou decisão explícitos; ruído não entra',{c:'t2',s:1,n:1,hot:[1]});
    /* ---------- B · score ---------- */
    let b = D.txt(488,64,'candidatas (5 de '+NMEM+')',{c:'tm',a:'start',s:2,n:2,hot:[2],size:10.5});
    [['Δt (h)',672],['γ^Δt',722],['imp.',772],['cos',818],['score',868]].forEach(([t,x])=>{ b += D.txt(x,64,t,{c:'tm',s:2,n:2,hot:[2],size:10.5}); });
    MEM.forEach((m,i)=>{
      const y = 74+i*32, top = i<K;
      b += D.box({x:484,y,w:444,h:26,c:top?'soft':'ghost',rx:5,s:2,n:2,badge:i===0});
      b += D.txt(496,y+18,m.n,{c:'t2',a:'start',s:2,n:2,hot:[2]});
      [[672,String(m.dt)],[722,f2(m.r)],[772,f2(m.imp)],[818,f2(m.cs)]].forEach(([x,t])=>{ b += D.txt(x,y+18,t,{c:'t2',s:2,n:2,hot:[2]}); });
      b += D.txt(868,y+18,f2(m.sc),{c:top?'tmb':'t2',s:2,n:2,hot:[2]});
      if (top) b += D.box({x:900,y:y+3,w:22,h:20,t:'✓',fs:12,c:'dark',rx:4,s:2,n:2,badge:false});
    });
    b += D.txt(706,250,'α = β = η = 1 · γ = '+f2(G)+' por hora · k = '+K,{c:'t2',s:2,n:2,hot:[2]});
    b += D.txt(706,270,'top-'+K+' volta ao contexto e ganha reforço (last_access)',{c:'t2',s:2,n:2,hot:[2]});
    /* ---------- C · decaimento ---------- */
    const px = 52, py = 340, pw = 244, ph = 124, tmax = 72;
    const X = t => px+t/tmax*pw, Y = v => py+ph-v*ph;
    const path = g => { let d = ''; for (let t=0; t<=tmax; t+=3) d += `${t?'L':'M'}${X(t).toFixed(1)} ${Y(rec(g,t)).toFixed(1)} `; return d; };
    let c = E([[px,py+ph],[px+pw,py+ph]],{s:3,n:3,noarrow:true,flow:false});
    c += D.curve(path(GREF),{s:3,n:3,c:'dash',w:1.8,hot:[3]});
    c += D.curve(path(G),{s:3,n:3,w:2.8});
    c += D.curve(`M${X(HL).toFixed(1)} ${py+ph} L${X(HL).toFixed(1)} ${Y(.5).toFixed(1)} L${px} ${Y(.5).toFixed(1)}`,{s:3,n:3,c:'dash',w:1.4,hot:[3]});
    c += D.op({x:X(HL),y:Y(.5),r:5,t:'',s:3,n:3});
    c += D.txt(px+6,Y(.5)+16,'meia-vida ≈ '+Math.round(HL)+' h',{c:'t2',a:'start',s:3,n:3,hot:[3]});
    MEM.forEach(m=>{ c += D.op({x:X(m.dt),y:Y(m.r),r:3.6,t:'',s:3,n:3,c:'ghost'}); });
    [0,24,48,72].forEach(t=>{ c += D.txt(X(t),py+ph+15,String(t),{c:'tm',s:3,n:3,hot:[3],size:10.5}); });
    [0,.5,1].forEach(v=>{ c += D.txt(px-8,Y(v)+4,f1(v),{c:'tm',a:'end',s:3,n:3,hot:[3],size:10.5}); });
    c += D.txt(px+pw,py+ph+31,'horas desde o último acesso',{c:'tm',a:'end',s:3,n:3,hot:[3],size:10.5});
    c += D.txt(166,534,'γ = '+f2(G)+' → meia-vida '+f1(HL)+' h',{c:'tmb',s:3,n:3,hot:[3]});
    c += D.txt(166,553,'tracejado: γ = '+f2(GREF)+' ('+Math.round(HLREF)+' h)',{c:'tm',s:3,n:3,hot:[3],size:10.5});
    /* ---------- D · paginação ---------- */
    let d = D.txt(403,342,'contexto (RAM)',{c:'tmb',s:4,n:4,hot:[4]})+D.txt(566,342,'externa (disco)',{c:'tmb',s:4,n:4,hot:[4]});
    d += D.box({x:344,y:352,w:118,h:136,c:'ghost',rx:6,s:4,n:4,badge:true});
    ['system','resumo','mem #4521','mem curta'].forEach((t,i)=>{ d += D.box({x:352,y:360+i*32,w:102,h:26,t,fs:12,c:i<2?'dark':'gold',rx:4,s:4,n:4,badge:false}); });
    const HIDX = [3,11,17];
    d += D.grid({x:510,y:362,rows:5,cols:5,cell:18,gap:3,vals:(i,j)=>HIDX.includes(i*5+j)?1:.25,s:4,n:4,dims:K+' de '+NMEM+' páginas',ly:17});
    d += E([[506,400],[464,400]],{s:4,n:4});
    d += D.txt(485,392,'in',{c:'t2',s:4,n:4,hot:[4]});
    d += E([[464,440],[506,440]],{s:4,n:4});
    d += D.txt(485,432,'out',{c:'t2',s:4,n:4,hot:[4]});
    d += D.txt(486,520,'contexto = RAM, memória externa = disco',{c:'t2',s:4,n:4,hot:[4]});
    d += D.txt(486,540,'o agente pagina sob demanda (MemGPT)',{c:'tm',s:4,n:4,hot:[4]});
    /* ---------- E · esquecimento ---------- */
    let e = D.txt(664,336,'retenção após '+T48+' h: R = e^(−t/S)',{c:'t2',a:'start',s:5,n:5,hot:[5]});
    [['S = '+S1+' h',R1,'ghost'],['S = '+S2+' h (reforçada)',R2,'gold']].forEach(([l,r,cl],i)=>{
      const y = 352+i*36;
      e += D.txt(664,y+10,l,{c:'t2',a:'start',s:5,n:5,hot:[5],size:11});
      e += D.box({x:664,y:y+16,w:Math.max(3,r*200),h:12,c:cl==='gold'?'gold':'soft',rx:3,s:5,n:5,badge:false});
      e += D.txt(664+Math.max(3,r*200)+6,y+27,pct1(r),{c:i?'tmb':'t2',a:'start',s:5,n:5,hot:[5]});
    });
    ['TTL e revisão periódica','exclusão sob pedido (LGPD)','escopo por usuário e tenant','fato falso via injeção persiste'].forEach((t,i)=>{
      e += D.box({x:664,y:432+i*32,w:264,h:26,t,fs:12.5,c:i===3?'gold':'dark',rx:5,s:5,n:5,badge:i===0});
    });
    return `
    <!-- A -->
    ${D.plate({x:16,y:30,w:440,h:262,label:'QUATRO MEMÓRIAS · POLÍTICA DE ESCRITA',s:0,n:0,hot:[0,1]})}
    ${a}
    <!-- B -->
    ${D.plate({x:468,y:30,w:476,h:262,label:'RECUPERAÇÃO · SCORE = α·RECÊNCIA + β·IMPORTÂNCIA + η·COS',s:2,n:2,hot:[2]})}
    ${b}
    <!-- C -->
    ${D.plate({x:16,y:306,w:312,h:262,label:'DECAIMENTO DE RECÊNCIA',s:3,n:3,hot:[3]})}
    ${c}
    <!-- D -->
    ${D.plate({x:340,y:306,w:296,h:262,label:'PAGINAÇÃO · MemGPT',s:4,n:4,hot:[4]})}
    ${d}
    <!-- E -->
    ${D.plate({x:648,y:306,w:296,h:262,label:'ESQUECIMENTO E PRIVACIDADE',s:5,n:5,hot:[5]})}
    ${e}
    `;
  },
  steps:[
    {t:'Quatro memórias', d:'CoALA, 4 tipos', cap:'A <b>memória de trabalho</b> é o contexto atual. A episódica guarda experiências, a semântica guarda fatos e preferências, e a procedural guarda regras, skills e prompts. O LLM em si não lembra de nada.',
      ex:'\\mathcal{M}=\\{\\text{trab},\\text{epis},\\text{sem},\\text{proc}\\}'},
    {t:'Política de escrita', d:'o que vale guardar', cap:'Escrever é o problema difícil: fatos estáveis e <b>explícitos</b>, preferências e decisões entram; ruído conversacional não. Cada memória é gravada com fonte e data.',
      ex:'\\text{“prefiro curto”}\\to1,\\ \\text{“hmm”}\\to0'},
    {t:'Score de recuperação', d:'recência + importância + cos', cap:'Cada candidata recebe um score somando recência, importância e <b>relevância</b> (cosseno). O chamado #4521 vence com 2,41, e as top-3 voltam ao contexto, reforçadas.',
      ex:'0{,}83+0{,}70+0{,}88=2{,}41'},
    {t:'Decaimento', d:'$\\gamma^{\\Delta t}$ por hora', cap:'A recência decai de forma exponencial: com γ = 0,97 por hora a meia-vida é de <b>22,8 horas</b>. A conta PJ de 48 horas atrás pesa só 0,23 na recência; com γ = 0,99 pesaria mais.',
      ex:'0{,}97^{48}=0{,}23'},
    {t:'Paginação', d:'contexto RAM, externa disco', cap:'O MemGPT trata o contexto como RAM e a memória externa como <b>disco</b>: o agente traz as 3 páginas relevantes das 25 e devolve as que saem, em vez de caber tudo na janela.',
      ex:'k=3\\text{ de }25\\text{ páginas}'},
    {t:'Esquecimento', d:'$R(t)=e^{-t/S}$', cap:'Memória é dado pessoal: precisa de TTL, revisão, exclusão sob pedido e escopo por usuário. Cada acesso reforça a força S: em 48 h, a retenção sobe de 13,5% para <b>51,3%</b>.',
      ex:'e^{-48/24}=0{,}135;\\ e^{-48/72}=0{,}513'}
  ],
  fm:[
    {n:0, tex:'\\mathcal{M}=\\{\\text{trab.},\\ \\text{epis.},\\ \\text{sem.},\\ \\text{proc.}\\}', lbl:'tipos de memória por analogia cognitiva (CoALA)'},
    {n:1, tex:'w(e)=\\mathbf{1}[\\text{explícito}]\\cdot\\mathbf{1}[\\text{tipo}\\in\\mathcal{K}]', lbl:'política de escrita: preferência, fato ou decisão'},
    {n:2, tex:'\\mathrm{score}(m)=\\alpha\\,\\gamma^{\\Delta t_m}+\\beta\\,\\mathrm{imp}(m)+\\eta\\cos\\big(E(q),E(m)\\big)', lbl:'recência + importância + relevância (Generative Agents)'},
    {n:3, tex:'t_{1/2}=\\frac{\\ln 0{,}5}{\\ln\\gamma}\\approx 22{,}8\\,\\text{h}', lbl:'meia-vida da recência para γ = 0,97 por hora'},
    {n:4, tex:'C_{t+1}=\\big(C_t\\setminus\\text{out}\\big)\\cup\\mathrm{top}\\text{-}k(\\mathrm{score})', lbl:'paginação: entram as top-k, saem as menos úteis'},
    {n:5, tex:'R(t)=e^{-t/S}', lbl:'esquecimento de Ebbinghaus: S cresce com os acessos'}
  ],
  charts:[
    {name:'Decaimento de recência', prov:'calc', note:'γ<sup>Δt</sup> para três fatores de decaimento por hora. Com γ = 0,97 a meia-vida é de 22,8 h; com 0,99, de 69 h; com 0,90, de 6,6 h.',
      fn: api => { const ts = []; for (let t=0; t<=72; t+=2) ts.push(t);
        return DL.C.lines({xmin:0, xmax:72, ymin:0, ymax:1, xl:'horas desde o último acesso', yl:'peso de recência', xt:[0,12,24,36,48,60,72], yt:[0,.25,.5,.75,1], yf:v=>String(v).replace('.',','), tf:v=>api.nf(v,3), endLabels:true,
          series:[{name:'γ = 0,99', pts:ts.map(t=>[t,rec(.99,t)]), ldy:-6},{name:'γ = 0,97', pts:ts.map(t=>[t,rec(.97,t)]), ldy:6},{name:'γ = 0,90', pts:ts.map(t=>[t,rec(.9,t)]), ldy:-4}]})(api); }},
    {name:'Score das 5 candidatas', prov:'calc', note:'Score = 1·γ<sup>Δt</sup> + 1·importância + 1·cos, com γ = 0,97. Importância e cos são valores ilustrativos do exemplo; recência e soma são cálculo exato. As top-3 voltam ao contexto.',
      fn: api => DL.C.bars({cats:MEM.map(m=>m.n), series:[{name:'recência γ^Δt', vals:MEM.map(m=>m.r)},{name:'importância', vals:MEM.map(m=>m.imp)},{name:'cos', vals:MEM.map(m=>m.cs)}], dec:2, max:1, legend:true, labelAll:false, hl:[0,1,2], xl:'componente do score', catHead:'Memória'})(api)}
  ],
  cards:{
    oque:'Sistema <b>externo</b> que decide o que gravar, como organizar (trabalho, episódica, semântica, procedural) e o que trazer de volta ao contexto, por score.',
    intuicao:'É um caderno de anotações com bom critério: só anota o que é importante, relê o que é recente e relevante, e rasga o que venceu ou foi pedido para esquecer.',
    quando:'Em agentes de múltiplas sessões: atendimento, assistentes pessoais, agentes de código com preferências e histórico do usuário.',
    limite:'Memória envenenada (fato falso gravado via injeção) persiste entre sessões. Pesos α, β, η e γ são heurísticos e precisam de ajuste por domínio.',
    custo:'Embeddings e consultas por turno, mais o espaço de armazenamento por usuário. Cada memória recuperada ocupa tokens do contexto.'
  },
  refs:[
    {k:'paper', t:'Park et al. (2023). Generative Agents: Interactive Simulacra of Human Behavior.', u:'https://arxiv.org/abs/2304.03442'},
    {k:'paper', t:'Packer et al. (2023). MemGPT: Towards LLMs as Operating Systems.', u:'https://arxiv.org/abs/2310.08560'},
    {k:'paper', t:'Sumers et al. (2023). Cognitive Architectures for Language Agents (CoALA).', u:'https://arxiv.org/abs/2309.02427'}
  ],
  books:[]
});
})();
