/* Chat templates e mascaramento de perda (Hugging Face chat templating; TRL SFTTrainer; LLM Engineer's Handbook).
   Exemplo ilustrativo (página do atlas): conversa system/user/assistant em formato Llama 3, sequência de 100 tokens
   (system 22, user 33, assistant 45); perda só nos 41 tokens da resposta + EOS; amostra de 5 tokens com p dado. */
(function(){
/* partículas ainda não animadas ficam em (0,0) e puxariam o enquadramento da câmera: começam no início do traço */
const pinPts = (k, svg) => svg.querySelectorAll('.ed').forEach(g => { const p = g.querySelector('path.ln'); if (!p) return; g.querySelectorAll('.pt:not([cx])').forEach(c => { const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); }); });
const E = t => t.replace(/</g,'&lt;').replace(/>/g,'&gt;');
const nf = (v,d=2) => v.toFixed(d).replace('.',',');
/* fonte única dos números */
const SEG = [[0,6,'<sys>'],[6,22,'system'],[22,26,'<user>'],[26,55,'user'],[55,59,'<asst>'],[59,97,'resposta'],[97,100,'EOS']];   /* posições de token */
const TT = 100, A0 = 59;                                       /* a resposta (e o EOS) começa no token 59 */
const NTR = TT - A0, NMASK = A0, FR = NTR/TT;                  /* 41 treinados */
const SAMP = [['QLoRA',.62],['congela',.80],['o',.35],['base',.91],['<eot>',.95]].map(s => ({w:s[0], p:s[1], nll:-Math.log(s[1])}));
const SUM = SAMP.reduce((a,s) => a + s.nll, 0), L = SUM/SAMP.length;
const gantt = o => api => {
  const {ctx} = api, TOK = DL.TOK, R = o.rows, cols = o.cols;
  api.font(11, 600);
  const lw = Math.max(...R.map(r => ctx.measureText(r.label).width)) + 16;
  const F = api.frame({l:lw, r:14, t:o.marks ? 24 : 10, b:36, xmin:0, xmax:o.xmax, ymin:0, ymax:1, yticks:false, grid:false, xgrid:true, xl:o.xl, xt:o.xt, xf:o.xf});
  const band = (F.y1 - F.y0) / R.length, th = Math.min(34, band * .6);
  api.legend(o.legend.map((n, i) => ({name:n, col:cols[i]})));
  api.table(['Linha', 'início', 'fim', 'segmento'], R.flatMap(r => r.segs.map(s => [r.label, api.nf(s[0], 0), api.nf(s[1], 0), s[3] || o.legend[s[2]]])));
  const t0 = api.now(), geo = []; let hov = null;
  const rr = (x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
  function draw(){
    const t = (api.now() - t0) / (o.dur || 2000);
    api.clear(); F.draw(); geo.length = 0;
    R.forEach((r, i) => {
      const cy = F.y0 + band * i + band / 2;
      api.text(r.label, F.x0 - 8, cy + 4, {align:'right', size:11, col:TOK.t1, weight:600});
      r.segs.forEach(s => {
        const p = api.STILL ? 1 : api.ease((t * 1.3 - s[0] / o.xmax * .7 - i * .06) * 2.4);
        if (p <= 0) return;
        const x = F.X(s[0]), w = Math.max(3, (F.X(s[1]) - x) * p), y = cy - th / 2, col = cols[s[2]];
        const dim = hov && hov.s !== s;
        ctx.globalAlpha = dim ? .1 : .3; ctx.fillStyle = col; rr(x, y, w, th, 4); ctx.fill();
        ctx.globalAlpha = dim ? .35 : 1; ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.stroke(); ctx.globalAlpha = 1;
        api.font(10.5, 600);
        if (s[3] && p >= 1 && ctx.measureText(s[3]).width + 10 < w) api.text(s[3], x + w / 2, cy + 4, {align:'center', size:10.5, col:TOK.t1, weight:600});
        geo.push({x, y, w, h:th, r, s});
      });
    });
    (o.marks || []).forEach(m => { const x = Math.round(F.X(m.x)) + .5; ctx.save(); ctx.strokeStyle = TOK.t3; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(x, F.y0 - 6); ctx.lineTo(x, F.y1); ctx.stroke(); ctx.restore(); api.text(m.label, x, F.y0 - 10, {size:10.5, col:TOK.t1, weight:700, align:m.align || 'center'}); });
    return t < 1.8;
  }
  api.loop(draw);
  api.hover((x, y) => {
    if (x == null){ hov = null; api.untip(); draw(); return; }
    const g = geo.find(g => x >= g.x - 2 && x <= g.x + g.w + 2 && y >= g.y - 2 && y <= g.y + g.h + 2);
    hov = g || null; draw();
    if (g) api.tip(`<b>${DL.esc(g.r.label)}</b><br>${DL.esc(g.s[3] || o.legend[g.s[2]])}: tokens ${api.nf(g.s[0], 0)} a ${api.nf(g.s[1], 0)}`, x, y); else api.untip();
  });
  return {};
};
DL.model({
  id:'chat_template', name:'Chat templates e máscara', full:'Chat templates e mascaramento de perda: o formato é parte do modelo',
  authors:'Hugging Face (transformers, TRL)', venue:'Chat templating (docs); LLM Engineer\'s Handbook (2024)',
  fam:'ft', tipo:'arq', apps:['nlp'],
  summary:'O LLM só vê tokens. O chat template transforma papéis em texto com tokens especiais, igual no treino e na inferência; no SFT a perda cobre só a resposta, e o EOS ensina o modelo a parar.',
  diaTitle:'mensagens, template Llama 3, famílias, tokens e máscara, perda e EOS',
  vb:'0 0 960 560',
  legend:['box','ten','edge'],
  diagram: D => {
    /* D · faixas de tokens */
    const X = v => 34 + v*4.1;
    let strip = '', mask = '';
    SEG.forEach((s,i) => {
      const op = [.9,.3,.9,.3,.9,.7,.95][i];
      strip += `<rect class="grx" x="${X(s[0]).toFixed(1)}" y="362" width="${((s[1]-s[0])*4.1).toFixed(1)}" height="28" fill="var(--bc)" fill-opacity="${op}" stroke="var(--bg,#fff)" stroke-width="1.2" ${D.dat({s:3,n:3,hot:[3]})}/>`;
    });
    mask += `<rect class="grx" x="${X(0)}" y="442" width="${(A0*4.1).toFixed(1)}" height="22" rx="3" fill="var(--bc)" fill-opacity=".12" stroke="var(--bc)" stroke-dasharray="4 3" ${D.dat({s:3,n:3,hot:[3]})}/>`;
    mask += `<rect class="grx" x="${X(A0).toFixed(1)}" y="442" width="${(NTR*4.1).toFixed(1)}" height="22" rx="3" fill="var(--bc)" fill-opacity=".85" ${D.dat({s:3,n:3,hot:[3]})}/>`;
    /* E · amostra da perda */
    let tE = '';
    SAMP.forEach((s,i) => {
      const y = 378 + i*20;
      tE += D.txt(500, y, E(s.w), {c:'tmb', a:'start', s:4, n:4, hot:[4]});
      tE += D.txt(630, y, nf(s.p), {c:'t2', a:'end', s:4, n:4, hot:[4]});
      tE += D.txt(718, y, nf(s.nll,3), {c:'tmb', a:'end', s:4, n:4, hot:[4]});
    });
    const ln = (y, t, c) => D.txt(330, y, E(t), {c:c||'tm', a:'start', s:1, n:1, hot:[1]});
    return `
    <!-- 0 · mensagens -->
    ${D.plate({x:14,y:34,w:270,h:250,label:'MENSAGENS · PAPÉIS',s:0,n:0,hot:[0]})}
    ${D.box({x:28,y:62,w:242,h:52,t:'system',sub:'Você é o LLM Twin de Gabriel.',s:0,n:0,fs:13})}
    ${D.box({x:28,y:122,w:242,h:52,t:'user',sub:'Explique QLoRA em 3 frases.',s:0,n:0,badge:false,fs:13})}
    ${D.box({x:28,y:182,w:242,h:52,t:'assistant',sub:'QLoRA congela o base em 4 bits…',c:'dark',s:0,n:0,badge:false,fs:13})}
    ${D.txt(149,262,'messages = [{role, content}, …]',{c:'t2',s:0,n:0,hot:[0]})}

    <!-- 1 · template -->
    ${D.edge([[284,160],[304,160]],{s:1,n:1})}
    ${D.plate({x:304,y:34,w:400,h:250,label:'TEMPLATE · LLAMA 3',s:1,n:1,hot:[1]})}
    ${D.box({x:318,y:58,w:372,h:192,c:'soft',t:'',s:1,n:1,badge:false})}
    ${ln(80,'<|begin_of_text|>','tmb')}
    ${ln(104,'<|start_header_id|>system<|end_header_id|>','tmb')}
    ${ln(124,'Você é o LLM Twin de Gabriel.<|eot_id|>')}
    ${ln(150,'<|start_header_id|>user<|end_header_id|>','tmb')}
    ${ln(170,'Explique QLoRA em 3 frases.<|eot_id|>')}
    ${ln(196,'<|start_header_id|>assistant<|end_header_id|>','tmb')}
    ${ln(216,'QLoRA congela o base em 4 bits…<|eot_id|>')}
    ${ln(240,'tokens especiais marcam papel e fim de fala')}
    ${D.txt(504,274,'apply_chat_template(messages, tokenize = False)',{c:'t2',s:1,n:1,hot:[1]})}

    <!-- 2 · famílias -->
    ${D.edge([[704,160],[724,160]],{s:2,n:2})}
    ${D.plate({x:724,y:34,w:222,h:250,label:'FAMÍLIAS',s:2,n:2,hot:[2]})}
    ${D.box({x:738,y:62,w:194,h:44,t:'ChatML',sub:E('<|im_start|>user'),s:2,n:2,fs:13})}
    ${D.box({x:738,y:112,w:194,h:44,t:'Llama 3',sub:E('<|start_header_id|>'),s:2,n:2,badge:false,fs:13})}
    ${D.box({x:738,y:162,w:194,h:44,t:'Alpaca',sub:'### Instruction:',s:2,n:2,badge:false,fs:13})}
    ${D.txt(835,232,'treino e inferência: o mesmo',{c:'tmb',s:2,n:2,hot:[2]})}
    ${D.txt(835,252,'template errado não dá erro,',{c:'t2',s:2,n:2,hot:[2]})}
    ${D.txt(835,270,'só degrada a qualidade em silêncio',{c:'t2',s:2,n:2,hot:[2]})}

    <!-- 3 · tokens e máscara -->
    ${D.plate({x:14,y:310,w:450,h:236,label:'TOKENS E MÁSCARA · '+TT+' TOKENS',s:3,n:3,hot:[3]})}
    ${D.txt(34,354,'sequência tokenizada',{c:'tm',a:'start',s:3,n:3,hot:[3]})}
    ${strip}
    ${D.txt(X(11),408,'system · 22',{c:'t2',s:3,n:3,hot:[3]})}${D.txt(X(38.5),408,'user · 33',{c:'t2',s:3,n:3,hot:[3]})}${D.txt(X(77.5),408,'assistant · 45',{c:'t2',s:3,n:3,hot:[3]})}
    ${D.txt(34,436,'máscara m_t',{c:'tm',a:'start',s:3,n:3,hot:[3]})}
    ${mask}
    ${D.txt(X(A0/2),479,'m = 0 · label −100',{c:'t2',s:3,n:3,hot:[3]})}${D.txt(X(A0+NTR/2),479,'m = 1 · perda',{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.txt(249,508,'tokens treinados: '+NTR+' de '+TT+' ('+Math.round(FR*100)+'%)',{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.txt(249,528,'o gradiente ignora o prompt; só a resposta ensina',{c:'t2',s:3,n:3,hot:[3]})}

    <!-- 4 · perda mascarada -->
    ${D.edge([[464,428],[484,428]],{s:4,n:4})}
    ${D.plate({x:484,y:310,w:250,h:236,label:'PERDA MASCARADA',s:4,n:4,hot:[4]})}
    ${D.txt(500,350,'token da resposta',{c:'tm',a:'start',s:4,n:4,hot:[4]})}${D.txt(630,350,'p',{c:'tm',a:'end',s:4,n:4,hot:[4]})}${D.txt(718,350,'−log p',{c:'tm',a:'end',s:4,n:4,hot:[4]})}
    <line x1="498" y1="358" x2="720" y2="358" stroke="var(--bc)" stroke-opacity=".5" stroke-width="1" ${D.dat({s:4,n:4,hot:[]})}/>
    ${tE}
    ${D.txt(500,482,'prompt ('+NMASK+' tok): m = 0, fora',{c:'t2',a:'start',s:4,n:4,hot:[4]})}
    ${D.txt(609,504,'Σ = '+nf(SUM,3)+' · L = Σ / 5 = '+nf(L,3),{c:'tmb',s:4,n:4,hot:[4]})}
    ${D.txt(609,524,'amostra de 5 dos '+NTR+' tokens treinados',{c:'t2',s:4,n:4,hot:[4]})}

    <!-- 5 · EOS -->
    ${D.edge([[734,428],[754,428]],{s:5,n:5,flow:false})}
    ${D.plate({x:754,y:310,w:192,h:236,label:'EOS · PARADA',s:5,n:5,hot:[5]})}
    ${D.box({x:766,y:342,w:168,h:40,t:'EOS nos rótulos',sub:E('aprende p(<eot>) alto'),c:'dark',s:5,n:5,fs:12.5})}
    ${D.edge([[850,382],[850,396]],{s:5,n:5})}
    ${D.box({x:766,y:396,w:168,h:30,t:'para sozinho',s:5,n:5,badge:false,fs:12.5})}
    ${D.box({x:766,y:440,w:168,h:40,t:'sem EOS',sub:'nunca vê a hora de parar',c:'ghost',s:5,n:5,badge:false,fs:12.5})}
    ${D.edge([[850,480],[850,494]],{s:5,n:5,dash:true})}
    ${D.box({x:766,y:494,w:168,h:30,t:'roda até max_tokens',c:'ghost',s:5,n:5,badge:false,fs:12.5})}
    `;
  },
  onStep: pinPts,
  steps:[
    {t:'Papéis', d:'$m=[(r_i,c_i)]$', cap:'Uma conversa é uma lista de mensagens com papel (system, user, assistant) e conteúdo. Mas o modelo só vê uma sequência plana de tokens: alguém precisa decidir como isso vira texto.',
      sym:[['r_i','papel da mensagem i'],['c_i','conteúdo da mensagem i']]},
    {t:'Template', d:'$x=\\mathrm{template}(m)$', cap:'O chat template renderiza as mensagens num texto único com <b>tokens especiais</b> que marcam papel e fim de fala. No Llama 3: start_header_id, end_header_id e eot_id em volta de cada mensagem.',
      ex:'x=\\text{<|start\\_header\\_id|>}\\ldots\\text{<|eot\\_id|>}'},
    {t:'Famílias', d:'$\\mathrm{tpl}_{\\text{tr}}=\\mathrm{tpl}_{\\text{inf}}$', cap:'Cada família tem o seu formato: ChatML, Llama 3, Alpaca. O template errado não quebra o código, mas o modelo deixa de reconhecer onde começa a própria resposta, e a qualidade cai em silêncio.',
      sym:[['\\mathrm{tpl}_{\\text{tr}}','template do treino'],['\\mathrm{tpl}_{\\text{inf}}','template da inferência']]},
    {t:'Tokens e máscara', d:'$m_t=\\mathbf 1[x_t\\in\\text{resp.}]$', cap:'A sequência tem 100 tokens: system 22, user 33 e assistant 45. A máscara vale 1 só do token 59 em diante: 41 de 100 tokens (41%) entram na perda, e o resto recebe label −100.',
      ex:`${NTR}/${TT}=${nf(FR)}`},
    {t:'Perda mascarada', d:'$\\mathcal L=-\\frac{\\sum m_t\\log p}{\\sum m_t}$', cap:'A perda é a média de −log p só sobre os tokens com m = 1. Numa amostra de 5 tokens da resposta, a soma é 1,897 e L = 0,379; o modelo aprende a responder, sem aprender a repetir perguntas.',
      ex:`L=${nf(SUM,3)}/5=${nf(L,3)}`},
    {t:'EOS e parada', d:'$m_T=1$ em $x_T=\\mathrm{EOS}$', cap:'O token de fim precisa estar nos rótulos. Com o EOS treinado, p(eot) fica alto ao fim da resposta e o modelo para sozinho; sem ele, a geração só termina no limite de max_tokens.',
      ex:'x_T=\\text{<|eot\\_id|>},\\quad m_T=1', ms:5200}
  ],
  fm:[
    {n:0, tex:'m=\\big[(r_1,c_1),\\ldots,(r_n,c_n)\\big]', lbl:'conversa: papel e conteúdo de cada mensagem'},
    {n:1, tex:'x=\\operatorname{template}(m)', lbl:'texto único com tokens especiais'},
    {n:2, tex:'\\mathrm{template}_{\\text{treino}}=\\mathrm{template}_{\\text{inferência}}', lbl:'mesma família no treino e na inferência'},
    {n:3, tex:'m_t=\\mathbf 1\\big[x_t\\in\\text{resposta}\\big]', lbl:'máscara: 1 na resposta (e no EOS), 0 no resto'},
    {n:4, tex:'\\mathcal L=-\\dfrac{1}{\\sum_t m_t}\\sum_{t=1}^{T}m_t\\log p_\\theta(x_t\\mid x_{<t})', lbl:'perda de SFT com máscara (fórmula do atlas)'},
    {n:5, tex:'m_T=1\\ \\ \\text{quando}\\ \\ x_T=\\mathrm{EOS}', lbl:'o EOS precisa estar nos rótulos para o modelo parar'}
  ],
  charts:[
    {name:'O que entra na perda', prov:'sim', note:'Sequência tokenizada do exemplo (100 tokens, posições ilustrativas da página do atlas). Só a resposta e o EOS, do token 59 em diante, contribuem para o gradiente; o resto fica com label −100.',
      fn: gantt({xmax:100, xl:'posição do token', xt:[0,20,40,60,80,100], cols:[DL.SER[5], DL.SER[2], DL.SER[0], DL.SER[3]],
        legend:['token especial','prompt (ignorado)','resposta (treinada)','EOS (treinado)'], marks:[{x:A0, label:'início da resposta'}],
        rows:[{label:'tokens', segs:[[0,6,0,'<sys>'],[6,22,1,'system'],[22,26,0,'<user>'],[26,55,1,'instrução do usuário'],[55,59,0,'<asst>'],[59,97,2,'resposta (treinada)'],[97,100,3,'EOS']]},
              {label:'máscara m_t', segs:[[0,59,1,'m = 0: ignorado (label −100)'],[59,100,2,'m = 1: perda calculada']]}]})},
    {name:'Contribuição de cada token', prov:'calc', note:`Termos −log p dos 5 tokens da amostra e sua média L = ${nf(L,3)}. O "o" (p = 0,35) pesa 1,050 sozinho; o EOS, com p = 0,95, quase nada: já está aprendido.`,
      fn: api => DL.C.bars({cats:SAMP.map(s=>s.w), series:[{name:'−log p', vals:SAMP.map(s=>s.nll)}], dec:3, xl:'−log p(token | contexto)', catHead:'Token da resposta', ref:{v:L, label:'L = '+nf(L,3)}, hl:[2]})(api)}
  ],
  cards:{
    oque:'O <b>chat template</b> converte papéis em texto com tokens especiais, e a máscara de perda (completion-only) treina só nos tokens da resposta, incluindo o EOS.',
    intuicao:'Uma ata de reunião com formato fixo: cada fala tem cabeçalho e ponto final; na prova, só a resposta é corrigida, não o enunciado.',
    quando:'Em todo SFT e toda inferência de modelo de chat. Use sempre apply_chat_template do tokenizer do modelo base e confira o EOS nos labels.',
    limite:'Misturar templates no mesmo dataset confunde o modelo; mascarar demais ou de menos muda o que se aprende; o template errado falha em silêncio.',
    custo:'Praticamente nulo: é formatação. O custo está no erro silencioso (qualidade pior, respostas que não terminam) e em retrabalho de treino.'
  },
  refs:[
    {k:'read', t:'Hugging Face. Chat templates (transformers).', u:'https://huggingface.co/docs/transformers/main/en/chat_templating'},
    {k:'read', t:'Hugging Face. TRL: SFTTrainer (completion_only_loss, assistant_only_loss).', u:'https://huggingface.co/docs/trl/sft_trainer'},
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'}
  ],
  books:[]
});
})();
