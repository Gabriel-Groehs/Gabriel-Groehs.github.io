/* Memory Architecture — memória de agentes (working, episódica, semântica, procedural). Recuperação por
   s(m) = α_rec·rec + α_imp·imp + α_rel·rel, cada termo normalizado por min-max em [0,1], recência = γ^Δh (γ = 0,995 por hora) e
   importância atribuída por um LLM em 1..10: Park et al. (2023), Generative Agents (arXiv:2304.03442), que também define a
   reflexão disparada quando a soma das importâncias recentes passa de um limiar. Paginação entre contexto principal e
   armazenamento externo: Packer et al. (2023), MemGPT (arXiv:2310.08560). Taxonomia de memórias: Sumers et al. (2023), CoALA
   (arXiv:2309.02427). Memórias, idades, importâncias, cossenos e tokens abaixo são ILUSTRATIVOS; todo número do texto sai
   destas constantes. */
(function(){
const U = DL.util, nf = U.nf;
const tw = s => Math.round(7.1 * s.length + 22);
const tx = (v, d = 2) => nf(v, d).replace(/\./g, '\\,').replace(',', '{,}');
const GAMMA = 0.995, KTOP = 3, BMEM = 600, BCTX = 1500, THW = 3, THR = 20, DELTA = 0.92;
/* memórias candidatas à consulta q = "prazo e formato do relatório do cliente C-118" */
const MEM = [
  {id:'M1', tp:'epi',  tn:'episódica',  h:26,   imp:6, cos:0.82, tok:220, ttl:'90 d'},
  {id:'M2', tp:'sem',  tn:'semântica',  h:400,  imp:7, cos:0.78, tok:160, ttl:'365 d'},
  {id:'M3', tp:'proc', tn:'procedural', h:900,  imp:5, cos:0.55, tok:340, ttl:'∞'},
  {id:'M4', tp:'epi',  tn:'episódica',  h:30,   imp:3, cos:0.21, tok:120, ttl:'90 d'},
  {id:'M5', tp:'work', tn:'working',    h:0.5,  imp:8, cos:0.74, tok:90,  ttl:'run'},
  {id:'M6', tp:'sem',  tn:'semântica',  h:2000, imp:5, cos:0.40, tok:140, ttl:'365 d'}
];
const rec = h => Math.pow(GAMMA, h);
const mm = a => { const lo = Math.min(...a), hi = Math.max(...a); return a.map(v => hi > lo ? (v - lo) / (hi - lo) : 0); };
MEM.forEach(m => { m.rec = rec(m.h); });
const NR = mm(MEM.map(m => m.cos)), NC = mm(MEM.map(m => m.rec)), NI = mm(MEM.map(m => m.imp));
MEM.forEach((m, i) => { m.nr = NR[i]; m.nc = NC[i]; m.ni = NI[i]; m.s = m.nr + m.nc + m.ni; });
const RANK = MEM.slice().sort((a, b) => b.s - a.s);
let used = 0; RANK.forEach(m => { m.inj = false; if (used + m.tok <= BMEM && RANK.indexOf(m) < KTOP){ m.inj = true; used += m.tok; } });
const INJ = RANK.filter(m => m.inj), TOKPACK = used;
const scoreAt = (m, a) => a * m.nc + m.ni + m.nr;
const SYS = 300, MSG = 600, FREE = BCTX - SYS - TOKPACK - MSG;
/* paginação: P(lembrar) × idade (em turnos) — hipóteses ilustrativas */
const W = 25, SURV = 0.85, EVR = 10, RET = 0.90;
const pFifo = a => a <= W ? 1 : 0, pSum = a => a <= W ? 1 : Math.pow(SURV, Math.ceil((a - W) / EVR)), pArq = a => a <= W ? 1 : RET;

DL.model({
  id:'memory_arch', name:'Memory Architecture', full:'Memória de trabalho, episódica, semântica e procedural: escrita, consolidação, recuperação por score e paginação',
  year:2023, authors:'Síntese do autor sobre Park et al. (Generative Agents), Packer et al. (MemGPT) e Sumers et al. (CoALA)', venue:'Expansão moderna (fora do livro)',
  tipo:'exp', apps:['agentes','dados'],
  summary:`A memória de um agente é um sistema de escrita seletiva, consolidação e recuperação. Quatro stores (working, episódica, semântica, procedural) alimentam um índice; na consulta, cada candidato recebe s = relevância + recência + importância (cada termo em [0,1]) e só os melhores que cabem em ${nf(BMEM,0)} tokens entram no contexto. No exemplo, ${INJ.map(m=>m.id).join(', ')} entram com ${nf(TOKPACK,0)} tokens; M3 (procedural, score ${nf(MEM[2].s,2)}), M4 e M6 ficam abaixo do corte.`,
  diaTitle:'evento → write policy → consolidação → índice → consulta → s = rel + rec + imp → top-k dentro do orçamento → contexto',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'start',s:n,n,hot:[n],size:11},o||{}));
    const Bd = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||'var(--bc)'}" fill-opacity="${op||.85}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const ln = (x1,y1,x2,y2,n,col,dash)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col||'#8a96a3'}" stroke-width="1.2"${dash?` stroke-dasharray="${dash}"`:''} ${D.dat({s:n,n,hot:[n]})}/>`;
    const sb = D.sb;
    let g = '';
    /* 1 · quatro stores */
    g += D.plate({x:18,y:18,w:462,h:150,label:'QUATRO TIPOS DE MEMÓRIA',tw:tw('QUATRO TIPOS DE MEMÓRIA'),s:0,n:0,hot:[0]});
    [['Working','este run','vive: 1 run','no contexto','prazo: sexta'],['Episódica','o que aconteceu','eventos datados','log + vetor','entrega em PDF'],
     ['Semântica','o que é verdade','fatos estáveis','perfil · grafo','prefere PDF'],['Procedural','como fazer','regras, fluxos','skills','gerar → PDF']].forEach(([t,sub,a,b,ex],i)=>{ const x = 30 + i*110;
      g += D.box({x,y:40,w:102,h:40,t,sub,s:0,n:0,badge:false,fs:11.5,fs2:9.5,c:i===3?'ghost':''});
      g += T(x+51,98,a,0,{a:'middle',size:9.5}) + T(x+51,112,b,0,{a:'middle',size:9.5}) + T(x+51,130,ex,0,{a:'middle',size:9.5,c:'tmb'}); });
    g += T(30,156,sb('ℳ','')+' = '+sb('ℳ','work')+' ∪ '+sb('ℳ','epi')+' ∪ '+sb('ℳ','sem')+' ∪ '+sb('ℳ','proc'),0,{size:10.5,c:'tmb'});
    g += Bd(18,18,0);
    /* 2 · write policy */
    g += D.plate({x:498,y:18,w:444,h:150,label:'WRITE POLICY',tw:tw('WRITE POLICY'),s:1,n:1,hot:[1]});
    g += T(510,44,`grava se importância ≥ θ${sb('','w')} = ${THW}  e  cos &lt; δ = ${nf(DELTA,2)}`,1,{c:'tmb',size:10.5});
    const sc = 8, bx = 706;
    [['"ok, obrigado"',1,'descarta'],['"a API caiu às 14h"',3,'episódica'],['"prazo: sexta-feira"',8,'working + epis.'],['"entrega do C-118 em PDF"',6,'duplicada: atualiza']].forEach(([e,v,d],i)=>{ const y = 66 + i*22;
      g += T(510,y+10,e,1,{size:9.5,c:'t1'}) + rc(bx,y,v*sc,12,1,'var(--bc)',v<THW?.25:.8) + T(bx+v*sc+5,y+10,String(v),1,{size:9.5,c:'t2'}) + T(812,y+10,d,1,{size:9.5,c:v<THW?'t2':'tmb'}); });
    g += ln(bx+THW*sc,60,bx+THW*sc,150,1,'#c2416b','3 3') + T(bx+THW*sc,158,`θ${sb('','w')}`,1,{a:'middle',size:9.5,c:'t2'});
    g += Bd(498,18,1);
    /* 3 · consolidação */
    g += D.plate({x:18,y:184,w:462,h:176,label:'CONSOLIDAÇÃO · REFLEXÃO',tw:tw('CONSOLIDAÇÃO · REFLEXÃO'),s:2,n:2,hot:[2]});
    [['C-118 aprovou relatório em PDF',6],['C-118 pediu resumo de 1 página',7],['C-118 reclamou de 20 páginas',8]].forEach(([t,v],i)=>{ const y = 206 + i*36;
      g += D.box({x:30,y,w:214,h:28,t:`${t}`,s:2,n:2,badge:false,fs:9.5,c:'ghost'}) + T(238,y+18,`imp ${v}`,2,{a:'end',size:9.5,c:'t2'});
      g += D.edge([[244,y+14],[262,y+14],[262,252],[272,252]],{s:2,n:2,flow:false,noarrow:i!==1}); });
    g += D.op({x:288,y:252,r:15,t:'Σ',s:2,n:2,fs:15});
    g += D.box({x:316,y:226,w:150,h:36,t:'Reflexão (LLM)',sub:`Σ imp = 21 ≥ θ${sb('','r')} = ${THR}`,s:2,n:2,badge:false,fs:11,fs2:9.5});
    g += D.box({x:316,y:290,w:150,h:40,t:'fato semântico',sub:'C-118 prefere PDF curto',s:2,n:2,badge:false,c:'dark',fs:11,fs2:9.5});
    g += D.edge([[303,252],[316,252]],{s:2,n:2,flow:false}) + D.edge([[391,262],[391,290]],{s:2,n:2,flow:false});
    g += T(30,348,'consolida vários episódios em um fato estável',2,{size:10,c:'t2'});
    g += Bd(18,184,2);
    /* 4 · índice */
    g += D.plate({x:498,y:184,w:444,h:176,label:'ÍNDICE DE MEMÓRIA',tw:tw('ÍNDICE DE MEMÓRIA'),s:3,n:3,hot:[3]});
    g += T(510,210,'id',3,{size:9.5,c:'tmb'}) + T(546,210,'tipo',3,{size:9.5,c:'tmb'}) + T(660,210,'idade',3,{a:'end',size:9.5,c:'tmb'}) + T(702,210,'imp',3,{a:'end',size:9.5,c:'tmb'}) + T(724,210,'embedding (d = 768)',3,{size:9.5,c:'tmb'}) + T(910,210,'TTL',3,{a:'end',size:9.5,c:'tmb'});
    MEM.forEach((m,i)=>{ const y = 226 + i*16, age = m.h < 1 ? nf(m.h*60,0)+' min' : (m.h < 100 ? nf(m.h,0)+' h' : nf(m.h/24,0)+' d');
      g += T(510,y,m.id,3,{size:9.5,c:'t1'}) + T(546,y,m.tp,3,{size:9.5}) + T(660,y,age,3,{a:'end',size:9.5}) + T(702,y,String(m.imp),3,{a:'end',size:9.5}) + T(724,y,'[ 0,12  −0,41  … ]',3,{size:9.5,c:'t2'}) + T(910,y,m.ttl,3,{a:'end',size:9.5}); });
    g += T(510,336,`chave = (e, ${sb('t','criado')}, ${sb('t','acesso')}, imp, escopo)`,3,{size:10,c:'tmb'});
    g += T(510,352,'busca ANN (HNSW) + filtro por escopo e TTL',3,{size:10,c:'t2'});
    g += Bd(498,184,3);
    /* 5 · recuperação */
    g += D.plate({x:18,y:376,w:300,h:190,label:'RECUPERAÇÃO · CANDIDATOS',tw:tw('RECUPERAÇÃO · CANDIDATOS'),s:4,n:4,hot:[4]});
    g += T(30,402,'q: "prazo e formato do relatório C-118"',4,{size:9.5,c:'tmb'});
    [['relev.','cos'],['recên.','γ^Δh'],['import.','imp/10']].forEach(([a],j)=>{ g += T(144+j*62,420,a,4,{a:'middle',size:9.5,c:'tmb'}); });
    MEM.forEach((m,i)=>{ const y = 428 + i*20;
      g += T(30,y+12,`${m.id} ${m.tp}`,4,{size:10,c:'t1'});
      [[m.cos,nf(m.cos,2)],[m.rec,nf(m.rec,2)],[m.imp/10,String(m.imp)]].forEach(([v,lab],j)=>{ const x = 116 + j*62;
        g += rc(x,y,56,16,4,'var(--bc)',.06+.7*v) + T(x+28,y+12,lab,4,{a:'middle',size:9.5,c:v>.6?'#fff':'t1'}); }); });
    g += Bd(18,376,4);
    /* 6 · ranking */
    g += D.plate({x:336,y:376,w:300,h:190,label:'RANKING · s(m)',tw:tw('RANKING · s(m)'),s:5,n:5,hot:[5]});
    g += T(348,402,'min-max em [0, 1]; soma dos 3 termos',5,{size:9.5,c:'tmb'});
    const cols = ['#2f6db5','#d9822b','#13917f'], ks = 50;
    RANK.forEach((m,i)=>{ const y = 412 + i*22; let x = 424;
      g += (m.inj?`<circle cx="357" cy="${y+8}" r="6" fill="var(--bc)" ${D.dat({s:5,n:5,hot:[5]})}/><text class="nbt" x="357" y="${y+11.4}" text-anchor="middle" style="font-size:9px">✓</text>`:'')
         + T(368,y+12,m.id+' '+m.tp,5,{size:10,c:m.inj?'tmb':'t2'});
      [m.nr,m.nc,m.ni].forEach((v,j)=>{ g += rc(x,y,Math.max(0.5,v*ks),14,5,cols[j],m.inj?.85:.4); x += v*ks; });
      g += T(x+6,y+12,nf(m.s,2),5,{size:9.5,c:m.inj?'tmb':'t2'}); });
    [['relev.',0],['recên.',1],['import.',2]].forEach(([a,j])=>{ g += rc(348+j*72,548,9,9,5,cols[j],.85) + T(361+j*72,557,a,5,{size:9.5,c:'t2'}); });
    g += Bd(336,376,5);
    /* 7 · contexto */
    g += D.plate({x:654,y:376,w:288,h:190,label:'CONTEXTO · PAGINAÇÃO',tw:tw('CONTEXTO · PAGINAÇÃO'),s:6,n:6,hot:[6]});
    g += T(668,402,`janela principal: B = ${nf(BCTX,0)} tokens`,6,{size:10,c:'tmb'});
    const kb = 258 / BCTX; let xx = 668;
    [['sistema',SYS,.35],[`memória top-${INJ.length}`,TOKPACK,.85],['mensagens',MSG,.2],['livre',FREE,.06]].forEach(([nm,v,op],i)=>{ g += rc(xx,410,v*kb,16,6,'var(--bc)',op); xx += v*kb; });
    [['sistema',SYS],[`memória injetada (${INJ.map(m=>m.id).join(' ')})`,TOKPACK],['mensagens recentes',MSG],['livre',FREE]].forEach(([nm,v],i)=>{ g += T(668,446+i*15,`${nm} · ${nf(v,0)}`,6,{size:9.5,c:i===1?'tmb':'t1'}); });
    g += T(668,516,'transborda: resumo recursivo + arquivo externo',6,{size:9.5,c:'t2'});
    g += T(668,531,`orçamento de memória B${sb('','mem')} = ${nf(BMEM,0)} tokens`,6,{size:9.5,c:'t2'});
    g += T(668,546,'esquecimento: TTL e decaimento γ^Δh',6,{size:9.5,c:'t2'});
    g += Bd(654,376,6);
    return g;
  },
  steps:[
    {t:'Quatro tipos de memória', d:'$\\mathcal M=\\mathcal M_{work}\\cup\\mathcal M_{epi}\\cup\\mathcal M_{sem}\\cup\\mathcal M_{proc}$', cap:`A <b>memória de trabalho</b> vive no contexto do run atual; a <b>episódica</b> guarda o que aconteceu (tarefas, resultados, decisões datadas); a <b>semântica</b> guarda fatos e preferências estáveis; a <b>procedural</b> guarda como fazer (regras, fluxos, skills). A taxonomia segue a ciência cognitiva e o arcabouço CoALA; cada tipo tem escrita, retenção e recuperação próprias.`,
      sym:[['\\mathcal M_{work}','estado do run atual'],['\\mathcal M_{epi}','episódios datados'],['\\mathcal M_{sem}','fatos e preferências'],['\\mathcal M_{proc}','procedimentos']]},
    {t:'Política de escrita', d:'$\\mathrm{imp}(e)\\ge\\theta_w\\ \\land\\ \\cos<\\delta$', cap:`Nem tudo vira memória. A <b>write policy</b> pede ao LLM uma <b>importância</b> de 1 a 10 e grava só se ela chega a θ<sub>w</sub> = ${THW}; "ok, obrigado" (1) é descartado. Antes de gravar, compara com o índice: se o cosseno com uma memória existente passa de δ = ${nf(DELTA,2)}, é duplicata e a memória antiga é atualizada em vez de repetida.`,
      sym:[['\\mathrm{imp}(e)','importância atribuída ao evento (1 a 10)'],['\\theta_w','limiar de escrita'],['\\delta','limiar de duplicata']], ex:`\\mathrm{imp}=3\\ge\\theta_w=${THW}\\Rightarrow\\text{grava}`},
    {t:'Consolidação e reflexão', d:'$\\sum_{e\\in\\text{recentes}}\\mathrm{imp}(e)\\ge\\theta_r$', cap:`Episódios soltos viram conhecimento por <b>reflexão</b>: quando a soma das importâncias dos eventos recentes passa de θ<sub>r</sub> = ${THR}, o LLM resume os episódios em um fato semântico de nível mais alto. No exemplo, três episódios sobre o cliente C-118 somam 21 e produzem "C-118 prefere PDF curto", mais barato de recuperar do que três registros brutos (mecanismo de Generative Agents).`,
      sym:[['\\theta_r','limiar de reflexão'],['\\mathrm{imp}','importância do evento']], ex:'6+7+8=21\\ge 20'},
    {t:'Índice', d:'$m=(\\text{texto},\\mathbf e,t,\\iota)$', cap:`Cada memória é indexada por um <b>embedding</b> e (d = 768 no exemplo), carimbos de tempo de criação e de acesso, importância e escopo. O índice vetorial (ANN, como HNSW) devolve candidatos por similaridade; filtros de escopo e de <b>TTL</b> retiram o que não vale para esta sessão ou já expirou.`,
      sym:[['\\mathbf e','embedding da memória'],['t','instante de criação'],['\\iota','importância 1 a 10']]},
    {t:'Candidatos da consulta', d:'$\\mathrm{rec}=\\gamma^{\\Delta h},\\ \\mathrm{rel}=\\cos(\\mathbf q,\\mathbf e)$', cap:`A consulta q é derivada da tarefa atual. Para cada candidato, três sinais brutos: <b>relevância</b> (cosseno com q), <b>recência</b> γ<sup>Δh</sup> com γ = ${GAMMA} por hora e <b>importância</b>. A memória M2 é a mais relevante depois de M1, mas tem ${nf(MEM[1].h/24,0)} dias: sua recência é só ${nf(MEM[1].rec,2)}, enquanto M5, de 30 minutos, tem ${nf(MEM[4].rec,2)}.`,
      sym:[['\\gamma','fator de decaimento por hora'],['\\Delta h','horas desde o último acesso'],['\\mathbf q','embedding da consulta']], ex:`\\gamma^{${tx(MEM[1].h,0)}}=${tx(MEM[1].rec,2)}`},
    {t:'Ranking por score', d:'$s=\\alpha_{rec}\\hat{rec}+\\alpha_{imp}\\hat{imp}+\\alpha_{rel}\\hat{rel}$', cap:`Cada termo é normalizado por <b>min-max</b> entre os candidatos e somados com pesos α = 1 (como em Generative Agents). Resultado: ${RANK.slice(0,3).map(m=>`${m.id} = ${nf(m.s,2)}`).join(', ')}. A barra mostra quanto vem de cada termo: M5 ganha por recência e importância, M2 ganha por relevância e importância mesmo sendo antigo.`,
      sym:[['\\hat{x}','termo normalizado por min-max'],['\\alpha','peso de cada termo']], ex:`s(${RANK[0].id})=${tx(RANK[0].nr)}+${tx(RANK[0].nc)}+${tx(RANK[0].ni)}=${tx(RANK[0].s)}`},
    {t:'Contexto e paginação', d:'$\\sum_{m\\in\\text{top-}k}\\mathrm{tok}(m)\\le B_{mem}$', cap:`Entram no contexto as melhores memórias que cabem no orçamento B<sub>mem</sub> = ${nf(BMEM,0)} tokens: ${INJ.map(m=>`${m.id} (${m.tok})`).join(' + ')} = ${nf(TOKPACK,0)}. O que não cabe é paginado para fora, como no <b>MemGPT</b>: o contexto principal é a "RAM" e o arquivo externo é o "disco", acessado por busca. TTL e decaimento fazem o esquecimento.`,
      sym:[['B_{mem}','orçamento de tokens de memória'],['\\mathrm{tok}(m)','tamanho da memória em tokens'],['k','número máximo de memórias']], ex:`${INJ.map(m=>m.tok).join('+')}=${nf(TOKPACK,0)}\\le ${BMEM}`}
  ],
  fm:[
    {n:0, tex:'\\mathcal M=\\mathcal M_{work}\\cup\\mathcal M_{epi}\\cup\\mathcal M_{sem}\\cup\\mathcal M_{proc}', lbl:'stores'},
    {n:1, tex:'\\text{grava}(e)\\iff \\mathrm{imp}(e)\\ge\\theta_w\\ \\land\\ \\max_m\\cos(\\mathbf e_e,\\mathbf e_m)<\\delta', lbl:'política de escrita'},
    {n:2, tex:'\\textstyle\\sum_{e\\in\\text{recentes}}\\mathrm{imp}(e)\\ge\\theta_r\\ \\Rightarrow\\ \\text{reflexão}', lbl:'consolidação (Generative Agents)'},
    {n:3, tex:'m=(\\text{texto},\\ \\mathbf e\\in\\mathbb R^{d},\\ t_{criado},\\ t_{acesso},\\ \\iota)', lbl:'entrada do índice'},
    {n:4, tex:'\\mathrm{rel}=\\dfrac{\\mathbf q\\cdot\\mathbf e_m}{\\|\\mathbf q\\|\\,\\|\\mathbf e_m\\|},\\qquad \\mathrm{rec}=\\gamma^{\\Delta h}', lbl:'relevância e recência'},
    {n:5, tex:'s(m)=\\alpha_{rec}\\,\\widehat{\\mathrm{rec}}+\\alpha_{imp}\\,\\widehat{\\mathrm{imp}}+\\alpha_{rel}\\,\\widehat{\\mathrm{rel}},\\quad \\hat x=\\dfrac{x-x_{min}}{x_{max}-x_{min}}', lbl:'score de recuperação (Generative Agents)', hot:[4,5]},
    {n:6, tex:'\\text{top-}k=\\arg\\max^{k}_m s(m)\\quad\\text{s.a.}\\quad \\textstyle\\sum_{m}\\mathrm{tok}(m)\\le B_{mem}', lbl:'seleção sob orçamento de contexto'}
  ],
  charts:[
    {name:'Decaimento da recência', prov:'calc', note:`<b>Cálculo exato</b> de γ<sup>Δh</sup>. Com γ = ${GAMMA} a recência cai a ${nf(rec(24),2)} em um dia, ${nf(rec(168),2)} em uma semana e ${nf(rec(720),3)} em 30 dias: depois de umas duas semanas o termo vira ruído e só relevância e importância decidem. γ = 0,999 mantém ${nf(Math.pow(.999,720),2)} depois de 30 dias. O γ é um hiperparâmetro a calibrar por produto.`,
      fn: api => { const Hs = Array.from({length:101},(_,i)=>i*10);
        return DL.C.lines({series:[0.99,0.995,0.999].map((gm,i)=>({name:'γ = '+nf(gm,3), pts:Hs.map(h=>[h,Math.pow(gm,h)]), col:DL.SER[i], w:2.3})),
          xmin:0, xmax:1000, ymin:0, ymax:1, xt:[0,200,400,600,800,1000], xl:'horas desde o último acesso (Δh)', yl:'recência γ^Δh', xf:v=>nf(v,0), yf:v=>nf(v,1), tf:v=>nf(v,3),
          marks:[{x:24, label:'1 dia'},{x:168, label:'1 semana'}]})(api); }},
    {name:'Peso da recência no ranking', prov:'calc', note:`<b>Cálculo exato</b> de s(m) = α·rec + imp + rel variando α de 0 a 2, com os valores normalizados do exemplo. Com α = 0 a ordem é ${MEM.slice().sort((a,b)=>scoreAt(b,0)-scoreAt(a,0)).slice(0,3).map(m=>m.id).join(' > ')}; com α = 2, ${MEM.slice().sort((a,b)=>scoreAt(b,2)-scoreAt(a,2)).slice(0,3).map(m=>m.id).join(' > ')}. A preferência antiga M2 cai de ${nf(scoreAt(MEM[1],0),2)} para ${nf(scoreAt(MEM[1],2),2)} em relação a M1, que sobe porque é recente: pesar demais a recência esquece preferências estáveis.`,
      fn: api => { const As = Array.from({length:21},(_,i)=>i*0.1);
        return DL.C.lines({series:MEM.map((m,i)=>({name:m.id+' '+m.tp, pts:As.map(a=>[a,scoreAt(m,a)]), col:DL.SER[i%DL.SER.length], w:2.1})),
          xmin:0, xmax:2, ymin:0, ymax:3, xt:[0,.5,1,1.5,2], xl:'peso da recência α', yl:'score s(m)', xf:v=>nf(v,1), yf:v=>nf(v,1), tf:v=>nf(v,2), marks:[{x:1, label:'α = 1 (padrão)'}]})(api); }},
    {name:'Paginação (hipótese)', prov:'calc', note:`<b>Cálculo exato sob hipóteses ilustrativas</b>, não medidas: o contexto principal guarda ${W} turnos; um resumo recursivo preserva cada fato com probabilidade ${nf(SURV,2)} por rodada de resumo (a cada ${EVR} turnos); o arquivo externo com busca recupera um fato guardado com probabilidade ${nf(RET,2)}. Aos 60 turnos de idade: FIFO ${nf(pFifo(60)*100,0)} %, resumo ${nf(pSum(60)*100,0)} %, arquivo ${nf(pArq(60)*100,0)} %. A ideia do MemGPT é trocar esquecimento abrupto por perda gradual ou por busca.`,
      fn: api => { const As = Array.from({length:101},(_,i)=>i);
        return DL.C.lines({series:[{name:'FIFO (trunca)', pts:As.map(a=>[a,pFifo(a)*100]), col:DL.SER[4], w:2.3},{name:'resumo recursivo', pts:As.map(a=>[a,pSum(a)*100]), col:DL.SER[1], w:2.3},{name:'arquivo + busca', pts:As.map(a=>[a,pArq(a)*100]), col:DL.SER[2], w:2.3}],
          xmin:0, xmax:100, ymin:0, ymax:100, xt:[0,25,50,75,100], xl:'idade do fato (turnos)', yl:'P(lembrar)', xf:v=>nf(v,0), yf:v=>nf(v,0)+'%', tf:v=>nf(v,0)+'%', marks:[{x:W, label:'janela = '+W}]})(api); }}
  ],
  cards:{
    oque:'A arquitetura que dá a um agente continuidade além da janela de contexto: quatro tipos de memória (working, episódica, semântica, procedural), uma política de escrita, consolidação, um índice, recuperação por score e retenção/esquecimento.',
    intuicao:'Lembrar bem não é guardar tudo, é recuperar o certo na hora certa. O score combina o que é parecido com a pergunta, o que é recente e o que importa; o contexto é a RAM, o índice é o disco.',
    quando:'Assistentes de longa duração, agentes que repetem tarefas com o mesmo cliente ou base de código, e qualquer sistema em que preferências, decisões e resultados passados mudam a próxima ação.',
    limite:'Memória errada ou envenenada vira instrução persistente; recência pesada esquece o estável; importância atribuída por LLM é ruidosa. Memórias com dados pessoais exigem TTL, escopo e direito de apagar.',
    custo:`Escrita: uma chamada de LLM para importância e extração por evento. Leitura: embedding da consulta + ANN + até ${nf(BMEM,0)} tokens de memória por turno no exemplo. Reflexão: chamadas periódicas de LLM.`
  },
  refs:[
    {k:'paper', t:'Park, J. S. et al. (2023). Generative Agents: Interactive Simulacra of Human Behavior. arXiv:2304.03442.', u:'https://arxiv.org/abs/2304.03442'},
    {k:'paper', t:'Packer, C. et al. (2023). MemGPT: Towards LLMs as Operating Systems. arXiv:2310.08560.', u:'https://arxiv.org/abs/2310.08560'},
    {k:'paper', t:'Sumers, T. R. et al. (2023). Cognitive Architectures for Language Agents (CoALA). arXiv:2309.02427.', u:'https://arxiv.org/abs/2309.02427'},
    {k:'paper', t:'Shinn, N. et al. (2023). Reflexion: Language Agents with Verbal Reinforcement Learning. arXiv:2303.11366.', u:'https://arxiv.org/abs/2303.11366'}
  ],
  books:[['aiagents','Agentes com memória, planejamento e ferramentas'],['aieng','Memória e contexto em sistemas sobre foundation models'],['iir','Recuperação por similaridade e ranking']],
  flow:'memory_arch'
});
})();
