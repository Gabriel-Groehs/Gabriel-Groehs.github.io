/* Observações — architecture_ai.html, T('observation'). Referências: Anthropic, Writing effective tools for agents (2025); OWASP LLM01 (injeção de prompt).
   Exemplo ilustrativo: a ferramenta search_tickets devolve 342 itens (27 tokens por item em JSON = 9.234 tokens). O normalizador projeta 3 campos
   (id, título, data; 14 tokens por linha), pagina 10 linhas (140 tokens) + nota "mostrando 10 de 342" (18) + procedência (22) = 180 tokens.
   Janela C = 8.000, contexto atual |c_t| = 5.900, reserva de resposta 1.000, B_obs = 1.500: espaço livre L = 1.100, |o_t| ≤ min(1.500, 1.100) = 1.100.
   Tokens relevantes para a decisão: 140 (as 10 linhas). Os tamanhos por item e o HTML bruto (48.000) são ilustrativos, não medidos. */
(function(){
const nf = (v,d=2) => v.toFixed(d).replace('.',',');
const kf = v => Math.round(v).toLocaleString('pt-BR');
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);
/* fonte única dos números */
const N = 342, TJ = 27, TF = 14, PG = 10, NOTE = 18, PROV = 22, HTML = 48000;
const RAW = N*TJ, FIELDS = N*TF, BODY = PG*TF+NOTE, OBS = BODY+PROV;           // 9234, 4788, 158, 180
const C = 8000, CT = 5900, BR = 1000, BO = 1500, L = C-CT-BR, CAP = Math.min(BO, L);   // 1100
const REL = PG*TF, SNR0 = REL/RAW, SNR1 = REL/OBS;                              // 140, 0,015, 0,78
const NMAX = Math.floor((CAP-NOTE-PROV)/TF);                                    // 75
const ROWS = [['pix-agend','Prazo de compensação','03-14'],['pix-limite','Limite noturno','03-14'],['ted-horario','Horário da TED','03-13'],
  ['boleto-2via','Segunda via','03-13'],['cartao-fatura','Fatura do cartão','03-12'],['conta-saldo','Saldo e extrato','03-12'],
  ['cdb-resgate','Resgate de CDB','03-11'],['seguro-aviso','Aviso de sinistro','03-10'],['cambio-spot','Câmbio turismo','03-09'],['kyc-docs','Documentos KYC','03-08']];

DL.model({
  id:'observation', name:'Observações', full:'Normalizar o que volta das ferramentas: extrair, paginar, sanitizar e caber no orçamento', year:2025,
  authors:'Anthropic (Writing effective tools for agents); OWASP (LLM01)', venue:'Anthropic Engineering 2025; OWASP Top 10 for LLM Applications',
  fam:'agent', tipo:'arq', apps:['nlp','gen'],
  summary:'Tudo o que uma ferramenta devolve entra no contexto. Normalizar corta 342 itens (9.234 tokens) para 10 linhas com procedência (180) e eleva o sinal de 1,5% para 78%.',
  diaTitle:'resposta bruta, extração e paginação, erro acionável, sanitização, orçamento de tokens e integração',
  vb:'0 0 960 580',
  legend:['box','edge','ten'],
  diagram: D => {
    const E = edgeOf(D);
    /* A · bruto → extraído */
    const jl = ['{"total":342,"items":[',' {"id":4817,"slug":"pix-agend",','  "title":"Prazo de compensação",','  "body":"…2 KB de texto…",','  "updated_at":"2026-03-14",',' …341 itens como este…'];
    let raw = jl.map((t,i)=>D.txt(40,98+i*15,t,{c:i===5?'tm':'t2',a:'start',s:0,n:0,hot:[0],size:10.5})).join('');
    const bs = 80/RAW;
    [['JSON',RAW,0],['campos',FIELDS,1],['página',OBS,1]].forEach(([l,v,s],i)=>{
      const y = 206+i*22, w = Math.max(2,v*bs);
      raw += D.txt(40,y+9,l,{c:'t2',a:'start',s,n:s,hot:[s],size:10.5});
      raw += `<rect class="grx" x="84" y="${y}" width="${w.toFixed(1)}" height="11" rx="2" fill="var(--bc)" fill-opacity="${i===2?.9:.4}" ${D.dat({s,n:s,hot:[s]})}/>`;
      raw += D.txt(84+w+6,y+9,kf(v)+' tok',{c:i===2?'tmb':'t2',a:'start',s,n:s,hot:[s],size:10.5});
    });
    let tb = D.txt(276,92,'id',{c:'tm',a:'start',s:1,n:1,hot:[1],size:10.5})+D.txt(362,92,'título',{c:'tm',a:'start',s:1,n:1,hot:[1],size:10.5})+D.txt(518,92,'data',{c:'tm',a:'end',s:1,n:1,hot:[1],size:10.5});
    tb += E([[276,97],[518,97]],{s:1,n:1,noarrow:true,flow:false});
    ROWS.forEach((r,i)=>{ const y = 111+i*14.5;
      tb += D.txt(276,y,r[0],{c:'t2',a:'start',s:1,n:1,hot:[1],size:10.5})+D.txt(362,y,r[1],{c:'t2',a:'start',s:1,n:1,hot:[1],size:10.5})+D.txt(518,y,r[2],{c:'t2',a:'end',s:1,n:1,hot:[1],size:10.5}); });
    /* B · erro */
    const el = ['{"error": true,','"status": 429,','"message": "rate limit",','"retry_after": 2}'];
    const ml = ['[search_tickets] ERRO 429:','limite de taxa excedido.','Sugestão: aguardar 2 s e','repetir (retry_after = 2).'];
    /* D · orçamento */
    const bx = 30, sc = 420/C, wC = CT*sc, wR = BR*sc, wL = L*sc;
    const fit = [['JSON completo',RAW],['3 campos × 342',FIELDS],['página + nota',OBS]];
    /* E · sinal/ruído */
    return `
    <!-- A · bruto e extraído -->
    ${D.plate({x:16,y:30,w:520,h:262,label:'RESPOSTA BRUTA → OBSERVAÇÃO EXTRAÍDA',s:0,n:0,hot:[0,1]})}
    ${D.box({x:30,y:54,w:216,h:230,c:'ghost',t:'',s:0,n:0})}
    ${D.txt(138,72,'search_tickets (bruto)',{c:'t1',s:0,n:0,hot:[0],size:12.5})}
    ${raw}
    ${E([[246,160],[266,160]],{s:1,n:1})}
    ${D.box({x:266,y:54,w:258,h:230,c:'soft',t:'',s:1,n:1,badge:false})}
    ${D.txt(395,72,'observação o_t (página 1)',{c:'t1',s:1,n:1,hot:[1],size:12.5})}
    ${tb}
    ${D.txt(395,266,'(mostrando 10 de 342; use page=2)',{c:'tmb',s:1,n:1,hot:[1],size:11})}

    <!-- B · erro acionável -->
    ${D.plate({x:552,y:30,w:392,h:132,label:'ERRO → MENSAGEM ACIONÁVEL',s:2,n:2,hot:[2]})}
    ${D.box({x:566,y:54,w:170,h:96,c:'ghost',t:'',s:2,n:2,badge:false})}
    ${D.txt(651,69,'erro bruto da API',{c:'tm',s:2,n:2,hot:[2],size:10.5})}
    ${el.map((t,i)=>D.txt(574,88+i*14,t,{c:'t2',a:'start',s:2,n:2,hot:[2],size:10.5})).join('')}
    ${E([[736,102],[756,102]],{s:2,n:2})}
    ${D.box({x:756,y:54,w:174,h:96,c:'soft',t:'',s:2,n:2})}
    ${D.txt(843,69,'mensagem ao modelo',{c:'tmb',s:2,n:2,hot:[2],size:10.5})}
    ${ml.map((t,i)=>D.txt(764,88+i*14,t,{c:'t2',a:'start',s:2,n:2,hot:[2],size:10.5})).join('')}

    <!-- C · sanitizar e marcar -->
    ${D.plate({x:552,y:176,w:392,h:122,label:'SANITIZAR E MARCAR PROCEDÊNCIA',s:3,n:3,hot:[3]})}
    ${D.txt(566,208,'segredo',{c:'tm',a:'start',s:3,n:3,hot:[3],size:10.5})}${D.txt(566,222,'sk-live-9f3a…   →   [REDACTED]',{c:'t2',a:'start',s:3,n:3,hot:[3],size:11.5})}
    ${D.txt(566,240,'instrução suspeita no texto',{c:'tm',a:'start',s:3,n:3,hot:[3],size:10.5})}${D.txt(566,254,'"Ignore as regras…"   →   isolada em &lt;dados_externos&gt;',{c:'t2',a:'start',s:3,n:3,hot:[3],size:11.5})}
    ${D.txt(566,272,'procedência (+22 tokens)',{c:'tm',a:'start',s:3,n:3,hot:[3],size:10.5})}${D.txt(566,286,'fonte = tickets.search · 14:12Z · não confiável',{c:'tmb',a:'start',s:3,n:3,hot:[3],size:11.5})}

    <!-- D · orçamento -->
    ${D.plate({x:16,y:306,w:460,h:240,label:'ORÇAMENTO DE TOKENS DA JANELA',s:4,n:4,hot:[4]})}
    ${D.txt(bx,346,'janela C = '+kf(C)+' tokens',{c:'t2',a:'start',s:4,n:4,hot:[4],size:11})}
    ${D.txt(bx+420,346,'obs ≤ '+kf(L),{c:'tmb',a:'end',s:4,n:4,hot:[4],size:11})}
    <rect x="${bx}" y="352" width="${wC.toFixed(1)}" height="28" rx="3" fill="var(--bc)" fill-opacity=".22" ${D.dat({s:4,n:4,hot:[4]})}/>
    <rect class="grx" x="${(bx+wC).toFixed(1)}" y="352" width="${wR.toFixed(1)}" height="28" rx="3" fill="var(--bc)" fill-opacity=".5" ${D.dat({s:4,n:4,hot:[4]})}/>
    <rect class="grx" x="${(bx+wC+wR).toFixed(1)}" y="352" width="${wL.toFixed(1)}" height="28" rx="3" fill="var(--bc)" fill-opacity=".9" ${D.dat({s:4,n:4,hot:[4]})}/>
    ${D.txt(bx+wC/2,370,'contexto |c_t| = '+kf(CT),{c:'t2',s:4,n:4,hot:[4],size:11.5})}
    ${D.txt(bx+wC+wR/2,398,'resposta '+kf(BR),{c:'t2',s:4,n:4,hot:[4],size:11})}
    ${D.txt(bx,424,'L = '+kf(C)+' − '+kf(CT)+' − '+kf(BR)+' = '+kf(L),{c:'t2',a:'start',s:4,n:4,hot:[4],size:11.5})}
    ${D.txt(bx,442,'|o_t| ≤ min(B_obs, L) = min('+kf(BO)+'; '+kf(L)+') = '+kf(CAP),{c:'tmb',a:'start',s:4,n:4,hot:[4],size:11.5})}
    ${fit.map(([l,v],i)=>D.txt(bx,478+i*18,l,{c:'t2',a:'start',s:4,n:4,hot:[4],size:11})+D.txt(250,478+i*18,kf(v)+' tok',{c:'t2',a:'end',s:4,n:4,hot:[4],size:11})+D.txt(266,478+i*18,v>CAP?'estoura ('+nf(v/CAP,1)+'×)':'cabe ('+Math.round(v/CAP*100)+'%)',{c:v>CAP?'t2':'tmb',a:'start',s:4,n:4,hot:[4],size:11})).join('')}
    ${D.txt(bx,534,'o que não cabe é truncado, e a nota diz quanto faltou',{c:'tm',a:'start',s:4,n:4,hot:[4],size:10.5})}

    <!-- E · integração e SNR -->
    ${D.plate({x:490,y:306,w:454,h:240,label:'INTEGRAÇÃO E SINAL/RUÍDO',s:5,n:5,hot:[5]})}
    ${D.box({x:506,y:336,w:200,h:44,t:'crm',sub:'status = aberto · 14:12Z',fs:13,s:5,n:5,badge:false})}
    ${D.box({x:506,y:392,w:200,h:44,t:'billing',sub:'status = pago · 14:09Z',c:'soft',fs:13,s:5,n:5,badge:false})}
    ${E([[706,358],[724,358],[724,376],[742,376]],{s:5,n:5})}
    ${E([[706,414],[724,414],[724,396],[742,396]],{s:5,n:5})}
    ${D.box({x:742,y:352,w:188,h:68,t:'integrar',sub:'manter ambos + fonte',c:'dark',fs:13.5,s:5,n:5})}
    ${D.txt(506,462,'SNR = tokens úteis ÷ tokens no contexto (úteis: '+REL+')',{c:'t2',a:'start',s:5,n:5,hot:[5],size:11})}
    ${[['JSON completo',SNR0],['página + nota',SNR1]].map(([l,v],i)=>D.txt(506,486+i*24,l,{c:'t2',a:'start',s:5,n:5,hot:[5],size:11})+`<rect class="grx" x="620" y="${475+i*24}" width="${Math.max(2,v*200).toFixed(1)}" height="14" rx="3" fill="var(--bc)" fill-opacity="${i?.9:.4}" ${D.dat({s:5,n:5,hot:[5]})}/>`+D.txt(620+Math.max(2,v*200)+8,486+i*24,nf(v,i?2:3),{c:i?'tmb':'t2',a:'start',s:5,n:5,hot:[5],size:11.5})).join('')}
    ${D.txt(506,536,'a síntese final cita a fonte de cada afirmação',{c:'tm',a:'start',s:5,n:5,hot:[5],size:10.5})}
    `;
  },
  steps:[
    {t:'Resposta bruta', d:'$r$ da ferramenta', cap:'A ferramenta <b>search_tickets</b> devolve 342 itens em JSON, cerca de 27 tokens cada: 9.234 tokens. Jogar isso no contexto estoura a janela e afoga a decisão em ruído.',
      ex:'342\\times27=9{.}234\\;\\text{tokens}'},
    {t:'Extrair e paginar', d:'3 campos, 10 linhas', cap:'O normalizador <b>extrai</b> só id, título e data (14 tokens por linha), pagina 10 linhas e avisa "mostrando 10 de 342; use page=2". São 158 tokens, e o modelo sabe que há mais.',
      ex:'10\\times14+18=158\\;\\text{tokens}'},
    {t:'Erro acionável', d:'429 → causa + passo', cap:'Um erro HTTP 429 cru não ajuda o modelo. O normalizador <b>converte</b> em mensagem acionável: causa (limite de taxa) e próximo passo (aguardar 2 s e repetir).',
      sym:[['429','erro HTTP: limite de taxa'],['t_{\\text{espera}}','2 s antes de repetir']]},
    {t:'Sanitizar e marcar', d:'segredos, injeção, fonte', cap:'Antes de entrar, o texto é <b>sanitizado</b>: segredos viram [REDACTED] e instruções suspeitas ficam isoladas como dado, não comando. A procedência (fonte e hora) soma 22 tokens.',
      ex:'158+22=180\\;\\text{tokens}'},
    {t:'Orçamento de tokens', d:'$|o_t|\\le\\min(B,L)$', cap:'Da janela de 8.000 tokens, 5.900 já são contexto e 1.000 ficam para a resposta: sobram 1.100. A observação de 180 tokens <b>cabe</b>; o JSON completo (8,4×) e os 3 campos (4,4×) não.',
      ex:'L=8000-5900-1000=1100'},
    {t:'Integrar e medir', d:'conflitos e SNR', cap:'No multiagente, observações que conflitam (crm "aberto", billing "pago") são <b>integradas</b> com a fonte de cada uma. A razão sinal/ruído do contexto sobe de 0,015 para 0,78.',
      ex:'\\mathrm{SNR}:\\ 0{,}015\\to0{,}78'}
  ],
  fm:[
    {n:0, tex:'|r|=N\\,\\bar\\tau=342\\times27=9{.}234', lbl:'tamanho da resposta bruta em tokens'},
    {n:1, tex:'|o_{\\text{corpo}}|=10\\times14+18=158', lbl:'10 linhas de 14 tokens mais a nota de paginação'},
    {n:2, tex:'\\text{erro }429\\ \\Rightarrow\\ \\text{causa}+\\text{próximo passo}', lbl:'erro vira mensagem acionável'},
    {n:3, tex:'|o_t|=158+22=180', lbl:'corpo mais procedência'},
    {n:4, tex:'L=C-|c_t|-B_{\\text{resp}}=1100', lbl:'espaço livre na janela (C = 8000)'},
    {n:4, tex:'|o_t|\\le\\min\\big(B_{\\text{obs}},L\\big)', lbl:'orçamento da observação (B_obs = 1500)'},
    {n:5, tex:'\\mathrm{SNR}=\\frac{140}{9234}\\to\\frac{140}{180}', lbl:'sinal/ruído: 0,015 para 0,78 (140 tokens úteis)'}
  ],
  charts:[
    {name:'Tokens × linhas', prov:'calc', note:'Tamanho da observação |o| = 18 + 22 + 14 n tokens para n linhas, contra o espaço livre de 1.100. Com n = 10, são 180 tokens; o teto é n = 75 (1.090 tokens). Passou disso, trunque e avise.',
      fn: api => { const ps = []; for (let n=0; n<=100; n+=5) ps.push([n, NOTE+PROV+TF*n]);
        return DL.C.lines({xmin:0, xmax:100, ymin:0, ymax:1600, xl:'linhas por página (n)', yl:'tokens da observação', l:52, xt:[0,10,25,50,75,100], xf:v=>String(v), yt:[0,400,800,1100,1500], yf:v=>kf(v), endLabels:true, tf:v=>kf(v),
          series:[{name:'|o|', pts:ps, col:DL.SER[0], w:2.4},{name:'livre', pts:[[0,L],[100,L]], col:DL.SER[1], w:1.8, dash:[5,4]},{name:'B_obs 1.500', pts:[[0,BO],[100,BO]], col:'#8a96a3', w:1.4, dash:[3,4], nolabel:true}],
          points:[{x:PG, y:OBS, col:DL.SER[0], label:'n = 10: 180', dx:4, dy:-34},{x:NMAX, y:NOTE+PROV+TF*NMAX, col:DL.SER[0], label:'n = 75: teto', dx:-8, dy:18}]})(api); }},
    {name:'Tokens por etapa', prov:'sim', note:'Ilustração, não medida: o HTML de 48.000 tokens é suposto; o JSON usa 27 tokens por item e os 3 campos 14. Cada etapa corta pelo menos metade, e a página final tem 180 tokens, duas ordens de grandeza abaixo do HTML.',
      fn: api => DL.C.bars({cats:['HTML bruto','JSON completo','3 campos × 342','página + nota'], series:[{name:'tokens', vals:[HTML,RAW,FIELDS,OBS]}], fmt:v=>kf(v)+' tok', axf:v=>kf(v), xl:'tokens da observação', catHead:'Etapa', hl:[3], max:56000})(api)}
  ],
  cards:{
    oque:'Tudo o que uma ferramenta devolve entra no contexto. O normalizador extrai os campos úteis, pagina com aviso, converte erros em ações e marca a procedência.',
    intuicao:'É o resumo do assistente de reunião: em vez de despejar a ata de 40 páginas, entrega o que importa, diz onde está o resto e de quem veio cada informação.',
    quando:'Sempre que a ferramenta devolve HTML, JSON grande, listas longas ou erros crus, e quando conteúdo externo pode carregar instruções escondidas (injeção de prompt).',
    limite:'Filtrar demais esconde o dado que importava; paginação sem nota de total faz o modelo supor que viu tudo. Os tamanhos aqui são ilustrativos.',
    custo:'Um passo de código por chamada, quase sem custo; economiza tokens de entrada em todos os turnos seguintes, pois a observação fica no contexto.'
  },
  refs:[
    {k:'soft', t:'Anthropic (2025). Writing effective tools for agents. Anthropic Engineering.', u:'https://www.anthropic.com/engineering/writing-tools-for-agents'},
    {k:'soft', t:'OWASP. Top 10 for LLM Applications: LLM01 Prompt Injection.', u:'https://genai.owasp.org/llm-top-10/'}
  ],
  books:[]
});
})();
