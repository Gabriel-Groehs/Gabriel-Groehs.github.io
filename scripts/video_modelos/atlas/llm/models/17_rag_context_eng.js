/* Context engineering: montar o prompt sob orçamento (LLM Engineer's Handbook; Liu et al., 2023; Anthropic, 2025).
   Exemplo ilustrativo: orçamento B = 6.000 tokens, system 420, pergunta 60, reserva da resposta 800, seis chunks candidatos
   (o 6º não cabe), histórico de 8 turnos com 2.900 tokens compactado para 820. */
(function(){
/* partículas ainda não animadas ficam em (0,0) e puxariam o enquadramento da câmera: começam no início do traço */
const pinPts = (k, svg) => svg.querySelectorAll('.ed').forEach(g => { const p = g.querySelector('path.ln'); if (!p) return; g.querySelectorAll('.pt:not([cx])').forEach(c => { const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); }); });
const nf = (v,d=2) => v.toFixed(d).replace('.',',');
const fi = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const fx = v => fi(v).replace(/\./g, '\\,');
/* fonte única dos números */
const B = 6000, SYS = 420, QRY = 60, RES = 800;
const CH = [['c1',.91,640],['c2',.86,720],['c3',.80,910],['c4',.74,850],['c5',.71,780],['c6',.65,1100]].map(c => ({id:c[0], rel:c[1], t:c[2]}));
const BASE = SYS + QRY + RES;                                 /* 1.280 */
let cum = BASE;
const SEL = CH.map(c => { const nx = cum + c.t, ok = nx <= B && !CH.stopped; if (ok) cum = nx; else CH.stopped = true; return {c, nx, ok}; });
const PICK = SEL.filter(s => s.ok).map(s => s.c);
const T_CH = PICK.reduce((a,c) => a + c.t, 0);                /* 3.900 */
const USED = BASE + T_CH;                                     /* 5.180 */
const HIST_RAW = [380,310,420,350,300,540,420,180], H_RAW = HIST_RAW.reduce((a,v) => a + v, 0);   /* 2.900 */
const HIST_OLD = HIST_RAW.slice(0,6).reduce((a,v) => a + v, 0);                                   /* 2.300 */
const SUMM = 220, H_NEW = B - USED;                           /* 820 = resumo 220 + turnos 7 e 8 */
const ORDER = ['c1','c4','c5','c3','c2'].map(id => CH.find(c => c.id === id));   /* melhores nas pontas */
const ATT = [.75,.60,.54,.58,.68];                            /* acurácia esperada por posição (ilustrativa, forma em U) */
const TOTAL = SYS + H_NEW + T_CH + QRY + RES;
/* agente: contexto por turno, +600 tokens a cada turno, compacta a 1.500 quando passa de 70% de B */
const THR = .7*B; let tk = 1200; const NO = [], WITH = [];
for (let t = 1; t <= 12; t++){ tk += 600; NO.push(1200 + 600*t); if (tk > THR) tk = 1500; WITH.push(tk); }
DL.model({
  id:'context_eng', name:'Context engineering', full:'Montar o prompt sob orçamento: selecionar, ordenar e compactar',
  year:2023, authors:'Nelson F. Liu et al.', venue:'Lost in the Middle (TACL 2024; arXiv 2023); LLM Engineer\'s Handbook (2024)',
  fam:'rag', tipo:'arq', apps:['nlp'],
  summary:'O contexto é um recurso finito: system, histórico, chunks, pergunta e resposta disputam o mesmo orçamento. Montar o prompt é selecionar, ordenar (o meio é o pior lugar) e compactar.',
  diaTitle:'orçamento B, seleção gulosa, ordem em U, compactação e prompt final',
  vb:'0 0 960 560',
  legend:['box','ten','edge'],
  diagram: D => {
    /* A · orçamento: barra empilhada + legenda */
    const seg = [['system',SYS,.9],['histórico',H_NEW,.62],['chunks ('+PICK.length+')',T_CH,.4],['pergunta',QRY,.75],['reserva p/ resposta',RES,.22]];
    let xa = 28, barA = '', legA = '';
    seg.forEach((s,i) => {
      const w = s[1]/B*400;
      barA += `<rect class="grx" x="${xa.toFixed(1)}" y="64" width="${w.toFixed(1)}" height="30" ${i?'':'rx="3"'} fill="var(--bc)" fill-opacity="${s[2]}" stroke="var(--bg,#fff)" stroke-width="1" ${D.dat({s:0,n:0,hot:[0]})}/>`;
      xa += w;
      const y = 120 + i*24;
      legA += `<rect class="grx" x="30" y="${y}" width="14" height="14" rx="2" fill="var(--bc)" fill-opacity="${s[2]}" ${D.dat({s:0,n:0,hot:[0]})}/>`;
      legA += D.txt(54, y+11.5, s[0], {c:'tmb', a:'start', s:0, n:0, hot:[0]});
      legA += D.txt(338, y+11.5, fi(s[1]), {c:'tmb', a:'end', s:0, n:0, hot:[0]});
      legA += D.txt(428, y+11.5, nf(s[1]/B*100,1)+'%', {c:'t2', a:'end', s:0, n:0, hot:[0]});
    });
    /* B · seleção */
    let tabB = D.txt(490, 100, 'base', {c:'tm', a:'start', s:1, n:1, hot:[1]}) + D.txt(552, 100, 'system + pergunta + reserva', {c:'t2', a:'start', s:1, n:1, hot:[1]}) + D.txt(850, 100, fi(BASE), {c:'tmb', a:'end', s:1, n:1, hot:[1]});
    SEL.forEach((s,i) => {
      const y = 124 + i*22;
      tabB += D.txt(490, y, '#'+(i+1)+'  '+s.c.id, {c:s.ok?'tmb':'tm', a:'start', s:1, n:1, hot:[1]});
      tabB += `<rect class="grx" x="552" y="${y-11}" width="${(s.c.rel*80).toFixed(1)}" height="12" rx="2" fill="var(--bc)" fill-opacity="${s.ok?.7:.25}" ${D.dat({s:1,n:1,hot:[1]})}/>`;
      tabB += D.txt(650, y, nf(s.c.rel), {c:'t2', a:'start', s:1, n:1, hot:[1]});
      tabB += D.txt(742, y, fi(s.c.t), {c:'t2', a:'end', s:1, n:1, hot:[1]});
      tabB += D.txt(850, y, fi(s.nx), {c:s.ok?'tmb':'tm', a:'end', s:1, n:1, hot:[1]});
      tabB += D.txt(930, y, s.ok?'✓':'✗', {c:'tmb', a:'end', s:1, n:1, hot:[1]});
    });
    /* C · ordem em U */
    const slotX = i => 36 + i*60;
    let chipsC = '';
    ORDER.forEach((c,i) => { chipsC += D.box({x:slotX(i),y:436,w:52,h:42,t:c.id,sub:nf(c.rel),c:c.rel>=.85?'dark':'soft',s:2,n:2,badge:false,fs:12.5}); });
    /* D · compactação */
    return `
    <!-- 0 · orçamento -->
    ${D.plate({x:14,y:34,w:440,h:250,label:'ORÇAMENTO DE CONTEXTO · B = '+fi(B),s:0,n:0,hot:[0]})}
    ${barA}
    ${legA}
    <line x1="28" y1="240" x2="428" y2="240" stroke="var(--bc)" stroke-width="1.2" ${D.dat({s:0,n:0,hot:[0]})}/>
    ${D.txt(54,258,'entrada '+fi(TOTAL-RES)+' + resposta '+RES,{c:'t2',a:'start',s:0,n:0,hot:[0]})}${D.txt(428,258,'Σ = '+fi(TOTAL)+' = B',{c:'tmb',a:'end',s:0,n:0,hot:[0]})}
    ${D.txt(54,276,'cada token de lixo expulsa um token de evidência',{c:'t2',a:'start',s:0,n:0,hot:[0]})}

    <!-- 1 · seleção gulosa -->
    ${D.edge([[454,160],[474,160]],{s:1,n:1,flow:false})}
    ${D.plate({x:474,y:34,w:472,h:250,label:'SELEÇÃO GULOSA · MOCHILA (rel, tokens)',s:1,n:1,hot:[1]})}
    ${D.txt(490,78,'chunk',{c:'tm',a:'start',s:1,n:1,hot:[1]})}${D.txt(552,78,'relevância',{c:'tm',a:'start',s:1,n:1,hot:[1]})}${D.txt(742,78,'tokens',{c:'tm',a:'end',s:1,n:1,hot:[1]})}${D.txt(850,78,'acumulado',{c:'tm',a:'end',s:1,n:1,hot:[1]})}
    <line x1="488" y1="86" x2="932" y2="86" stroke="var(--bc)" stroke-opacity=".5" stroke-width="1" ${D.dat({s:1,n:1,hot:[]})}/>
    ${tabB}
    ${D.txt(710,274,'c6: '+fi(SEL[5].nx-SEL[5].c.t)+' + '+fi(SEL[5].c.t)+' = '+fi(SEL[5].nx)+' > '+fi(B)+' → para; sobram '+fi(B-USED)+' ao histórico',{c:'t2',s:1,n:1,hot:[1]})}

    <!-- 2 · ordem em U -->
    ${D.plate({x:14,y:310,w:330,h:236,label:'ORDEM · LOST IN THE MIDDLE',s:2,n:2,hot:[2]})}
    ${D.txt(182,356,'acurácia esperada por posição (ilustr.)',{c:'t2',s:2,n:2,hot:[2]})}
    ${D.bars({x:36,y:364,w:292,h:56,vals:ATT,max:.8,gap:8,s:2,n:2})}
    ${chipsC}
    ${D.txt(182,500,'1ª e 5ª posição: lugares fortes',{c:'t2',s:2,n:2,hot:[2]})}
    ${D.txt(182,518,'melhor chunk no início, 2º melhor no fim',{c:'t2',s:2,n:2,hot:[2]})}
    ${D.txt(182,536,'o mais fraco (c5) fica no meio',{c:'t2',s:2,n:2,hot:[2]})}

    <!-- 3 · compactação -->
    ${D.edge([[344,428],[364,428]],{s:3,n:3,flow:false})}
    ${D.plate({x:364,y:310,w:300,h:236,label:'COMPACTAR O HISTÓRICO',s:3,n:3,hot:[3]})}
    ${D.txt(458,356,'antes · '+fi(H_RAW)+' tok',{c:'tmb',s:3,n:3,hot:[3]})}${D.txt(614,356,'depois · '+H_NEW+' tok',{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.bars({x:378,y:366,w:160,h:70,vals:HIST_RAW,max:560,gap:3,labels:['1','2','3','4','5','6','7','8'],s:3,n:3})}
    ${D.edge([[546,408],[572,408]],{s:3,n:3})}
    ${D.bars({x:578,y:366,w:72,h:70,vals:[SUMM,HIST_RAW[6],HIST_RAW[7]],max:560,gap:5,labels:['Σ1-6','7','8'],s:3,n:3})}
    ${D.txt(514,476,fi(H_RAW)+' → '+H_NEW+' tokens ('+nf((1-H_NEW/H_RAW)*100,1)+'% a menos)',{c:'t2',s:3,n:3,hot:[3]})}
    ${D.txt(514,496,'turnos 1 a 6 ('+fi(HIST_OLD)+' tok) viram um resumo de '+SUMM,{c:'t2',s:3,n:3,hot:[3]})}
    ${D.txt(514,516,'turnos 7 e 8 ficam literais; ferramentas',{c:'t2',s:3,n:3,hot:[3]})}
    ${D.txt(514,534,'já usadas são limpas (memória externa)',{c:'t2',s:3,n:3,hot:[3]})}

    <!-- 4 · prompt final -->
    ${D.edge([[664,428],[684,428]],{s:4,n:4})}
    ${D.plate({x:684,y:310,w:262,h:236,label:'PROMPT FINAL',s:4,n:4,hot:[4]})}
    ${D.box({x:698,y:344,w:234,h:150,c:'soft',t:'',s:4,n:4,badge:false})}
    ${D.txt(712,364,'SYSTEM · '+SYS+' tok',{c:'tmb',a:'start',s:4,n:4,hot:[4]})}
    ${D.txt(712,384,'HISTÓRICO resumido · '+H_NEW,{c:'tmb',a:'start',s:4,n:4,hot:[4]})}
    ${D.txt(712,404,'Contexto:',{c:'tm',a:'start',s:4,n:4,hot:[4]})}
    ${D.txt(712,422,'[1] c1   [2] c4   [3] c5',{c:'tm',a:'start',s:4,n:4,hot:[4]})}
    ${D.txt(712,440,'[4] c3   [5] c2 · '+fi(T_CH)+' tok',{c:'tm',a:'start',s:4,n:4,hot:[4]})}
    ${D.txt(712,462,'Pergunta: … · '+QRY+' tok',{c:'tm',a:'start',s:4,n:4,hot:[4]})}
    ${D.txt(712,482,'Cite [n].',{c:'tm',a:'start',s:4,n:4,hot:[4]})}
    ${D.txt(815,516,'entrada '+fi(TOTAL-RES)+' + resposta '+RES+' = B',{c:'tmb',s:4,n:4,hot:[4]})}
    ${D.txt(815,536,'fontes numeradas: citação verificável',{c:'t2',s:4,n:4,hot:[4]})}
    `;
  },
  onStep: pinPts,
  steps:[
    {t:'Orçamento B', d:'$t_{\\text{in}}+t_{\\text{resp}}\\le B$', cap:'System, histórico, chunks, pergunta e reserva da resposta disputam o mesmo orçamento. Aqui B = 6.000 tokens: 420 de system, 820 de histórico, 3.900 de chunks, 60 de pergunta e 800 de reserva.',
      ex:`${SYS}+${H_NEW}+${fx(T_CH)}+${QRY}+${RES}=${fx(TOTAL)}`},
    {t:'Seleção gulosa', d:'$\\max\\sum \\text{rel}_i$', cap:'Percorremos os chunks por relevância e paramos quando o próximo estoura B. Os cinco primeiros entram (5.180 tokens); o c6 passaria para 6.280 e fica de fora.',
      ex:`${fx(USED)}+${fx(CH[5].t)}=${fx(USED+CH[5].t)}>${fx(B)}`},
    {t:'Ordem em U', d:'$\\mathrm{acc}(j)$ em U', cap:'Modelos usam pior o que está no <b>meio</b> do contexto (lost in the middle). Por isso o melhor chunk vai ao início, o segundo ao fim e o mais fraco ao meio: ordem c1, c4, c5, c3, c2.',
      sym:[['j','posição da evidência no contexto'],['\\text{em U}','pior no meio, melhor nas pontas']]},
    {t:'Compactar', d:'$h^{\\prime}=s(h_{1:6})\\Vert h_{7:8}$', cap:'O histórico de 8 turnos (2.900 tokens) é compactado para 820: os turnos 1 a 6 viram um resumo de 220 tokens e os dois últimos ficam literais. Resultados de ferramentas já usados são descartados.',
      ex:`${SUMM}+${HIST_RAW[6]}+${HIST_RAW[7]}=${H_NEW}\\ \\text{tokens}`},
    {t:'Prompt final', d:'$P=\\text{sys}\\Vert h^{\\prime}\\Vert[n]c_n\\Vert q$', cap:'O prompt sai em ordem fixa: system, histórico compacto, chunks numerados [1] a [5], pergunta e instrução de citar. Entrada de 5.200 tokens mais 800 reservados à resposta fecham B.',
      ex:`${fx(TOTAL-RES)}+${RES}=${fx(B)}=B`, ms:5200}
  ],
  fm:[
    {n:0, tex:'t_{\\text{in}}=t_{\\text{sys}}+t_{\\text{hist}}+\\textstyle\\sum_i t_{c_i}+t_q', lbl:'tokens de entrada: tudo que vai ao modelo'},
    {n:0, tex:'t_{\\text{in}}+t_{\\text{resp}}\\le B', lbl:'a entrada e a resposta cabem no orçamento'},
    {n:1, tex:'\\max_S\\sum_{i\\in S}\\mathrm{rel}_i\\ \\ \\text{s.a.}\\ \\sum_{i\\in S}t_i\\le B_c', lbl:'mochila de relevância (B_c = B menos o fixo)'},
    {n:2, tex:'\\mathrm{acc}(j)\\ \\text{tem forma de U em}\\ j', lbl:'lost in the middle: o meio é o pior lugar'},
    {n:3, tex:'h^{\\prime}=s(h_{1:m})\\,\\Vert\\,h_{m+1:n}', lbl:'resumo dos turnos antigos + turnos recentes'},
    {n:4, tex:'P=\\text{sys}\\,\\Vert\\,h^{\\prime}\\,\\Vert\\,[1]c_1\\cdots[k]c_k\\,\\Vert\\,q', lbl:'prompt final com fontes numeradas'}
  ],
  charts:[
    {name:'Lost in the middle', prov:'sim', note:'Forma em U descrita por Liu et al. (2023): a acurácia cai quando a evidência está no meio de 20 documentos. Os cinco pontos são ilustrativos, aproximados da figura do artigo.',
      fn: api => DL.C.lines({xmin:1, xmax:20, ymin:.4, ymax:.85, xl:'posição do documento relevante (de 20)', yl:'acurácia', xt:[1,5,10,15,20], yt:[.4,.5,.6,.7,.8], yf:v=>Math.round(v*100)+'%', tf:v=>Math.round(v*100)+'%',
        series:[{name:'contexto longo', pts:[[1,.75],[5,.57],[10,.54],[15,.58],[20,.65]], col:DL.SER[0]}], endLabels:false, legend:false})(api)},
    {name:'Contexto por turno do agente', prov:'calc', note:`Cada turno soma 600 tokens. Sem compactação o contexto passa de B = 6.000 no turno 9 e chega a ${fi(NO[11])}; compactando a 1.500 quando passa de 70% de B, o pico fica em ${fi(Math.max(...WITH))}.`,
      fn: api => { const ts = []; for (let t = 1; t <= 12; t++) ts.push(t);
        return DL.C.lines({xmin:1, xmax:12, ymin:0, ymax:9000, xl:'turno do agente', yl:'tokens no contexto', xt:[1,3,6,9,12], yt:[0,3000,6000,9000], yf:v=>fi(v), tf:v=>fi(v)+' tok',
          series:[{name:'sem compactação', pts:ts.map(t=>[t, NO[t-1]]), col:DL.SER[1]},{name:'com compactação', pts:ts.map(t=>[t, WITH[t-1]]), col:DL.SER[0]},{name:'orçamento B', pts:ts.map(t=>[t, B]), col:DL.SER[3]}],
          endLabels:false, legend:true})(api); }}
  ],
  cards:{
    oque:'Projeto do que entra na janela: <b>selecionar</b> os chunks que cabem, <b>ordenar</b> contra o viés do meio e <b>compactar</b> o histórico, sempre sob um orçamento de tokens.',
    intuicao:'Arrumar uma mala de mão: o que importa vai por cima e nas pontas, o que sobra do passado é dobrado em resumo, e o peso máximo é inegociável.',
    quando:'Em todo RAG e, ainda mais, em agentes, cujo contexto cresce a cada turno com observações de ferramentas.',
    limite:'Mais contexto não é melhor: tokens irrelevantes pioram a resposta. Resumos perdem detalhe, e a forma em U varia por modelo e tamanho de janela.',
    custo:'Tokens de entrada dominam o custo por requisição; selecionar e compactar reduzem custo e latência, ao preço de uma chamada de resumo.'
  },
  refs:[
    {k:'paper', t:'Liu, N. F. et al. (2024). Lost in the Middle: How Language Models Use Long Contexts. TACL 12. arXiv:2307.03172.', u:'https://arxiv.org/abs/2307.03172'},
    {k:'read', t:'Anthropic (2025). Effective context engineering for AI agents.', u:'https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents'},
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'}
  ],
  books:[]
});
})();
