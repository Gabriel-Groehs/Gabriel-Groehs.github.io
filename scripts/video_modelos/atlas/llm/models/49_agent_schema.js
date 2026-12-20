/* Contratos e validação de saída. Conteúdo: architecture_ai.html, T('schema').
   Exemplo: contrato Pydantic Answer(summary ≤ 600 car., confidence ∈ [0,1], sources ≥ 1 item).
   Validade por técnica: valores ilustrativos da página (sim): 86; 93; 97; 99,5; 99,9%.
   Loop de correção (calc, fórmula da página): v = 0,86 por tentativa, retries = 2 (até 3 chamadas).
   Decodificação restrita (calc): logits ilustrativos de 5 tokens, máscara da gramática de número. */
(function(){
const TECH = [['só prompt',.86],['prompt + exemplos',.93],['function calling',.97],['structured outputs',.995],['+ validação e retry',.999]];
const V = .86, RET = 2, K = RET+1;
const pk = k => 1-Math.pow(1-V,k);
const ek = k => pk(k)/V;
const TOK = ['0.9','"alto"','high','1.2','{'], P = [.40,.25,.15,.12,.08], OKT = [1,0,0,1,0];
const Z = P.reduce((a,p,i)=>a+p*OKT[i],0), PT = P.map((p,i)=>p*OKT[i]/Z);
const f2 = v => v.toFixed(2).replace('.',','), f3 = v => v.toFixed(3).replace('.',','), f1 = v => v.toFixed(1).replace('.',',');
const pct1 = v => (v*100).toFixed(1).replace('.',',')+'%';
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);

DL.model({
  id:'schema', name:'Contratos de saída', full:'JSON Schema, decodificação restrita e loop de correção', year:2023,
  authors:'Brandon T. Willard & Rémi Louf', venue:'arXiv 2023 (Outlines)',
  fam:'agent', tipo:'agente', apps:['nlp','ctrl'],
  summary:'Quando a saída do LLM alimenta código, ela precisa obedecer a um contrato. Schema, decodificação restrita e um loop de correção levam a validade perto de 100%, mas forma não é verdade.',
  diaTitle:'validade por técnica, contrato Pydantic, máscara de tokens, loop de correção com k tentativas e validação semântica',
  vb:'0 0 960 580',
  legend:['box','edge'],
  diagram: D => {
    const E = edgeOf(D);
    /* ---------- A · níveis de garantia ---------- */
    let a = D.txt(176,68,'técnica',{c:'tm',a:'end',s:0,n:0,hot:[0],size:10.5})+D.txt(186,68,'inválidas em cada 1.000 · % válidas',{c:'tm',a:'start',s:0,n:0,hot:[0],size:10.5});
    TECH.forEach(([l,v],i)=>{
      const y = 80+i*34, bad = Math.round((1-v)*1000), w = Math.max(4,bad/140*190);
      a += D.txt(176,y+16,l,{c:i===4?'tmb':'t2',a:'end',s:0,n:0,hot:[0]});
      a += D.box({x:186,y,w,h:22,c:i===4?'gold':(i<2?'soft':'dark'),rx:4,s:0,n:0,badge:false});
      a += D.txt(186+w+6,y+16,bad+' · '+pct1(v),{c:i===4?'tmb':'t2',a:'start',s:0,n:0,hot:[0]});
    });
    a += D.txt(236,268,'validar e repetir com feedback leva a ~100%',{c:'t2',s:0,n:0,hot:[0]});
    /* ---------- B · contrato ---------- */
    let b = '';
    [['campo',488,'start'],['contrato',600,'start'],['saída do modelo',752,'start'],['ok',908,'middle']].forEach(([t,x,al])=>{ b += D.txt(x,66,t,{c:'tm',a:al,s:1,n:1,hot:[1],size:10.5}); });
    [['summary','str · máx. 600 car.','412 caracteres',1],['confidence','float em [0, 1]','1.2',0],['sources','list · mín. 1 item','[ ]',0]].forEach(([f,c,v,ok],i)=>{
      const y = 76+i*40;
      b += D.box({x:484,y,w:444,h:32,c:'ghost',rx:5,s:1,n:1,badge:i===0});
      b += D.txt(496,y+20,f,{c:'tmb',a:'start',s:1,n:1,hot:[1]})+D.txt(600,y+20,c,{c:'t2',a:'start',s:1,n:1,hot:[1]})+D.txt(752,y+20,v,{c:ok?'t2':'tmb',a:'start',s:1,n:1,hot:[1]});
      b += D.box({x:894,y:y+5,w:28,h:22,t:ok?'✓':'✗',fs:13,c:ok?'dark':'gold',rx:4,s:1,n:1,badge:false});
    });
    b += E([[706,196],[706,212]],{s:1,n:1});
    b += D.box({x:484,y:214,w:444,h:44,t:'ValidationError',sub:'confidence ≤ 1 · sources com ao menos 1 item',fs:13,c:'gold',s:1,n:1,badge:false});
    b += D.txt(706,278,'o contrato executável rejeita antes de o dado entrar no código',{c:'t2',s:1,n:1,hot:[1]});
    /* ---------- C · decodificação restrita ---------- */
    let c = D.txt(32,338,'próximo token após  "confidence":',{c:'t2',a:'start',s:2,n:2,hot:[2]});
    [['token',84,'end'],['p',92,'start'],['gram.',208,'start'],['p̃',246,'start']].forEach(([t,x,al])=>{ c += D.txt(x,360,t,{c:'tm',a:al,s:2,n:2,hot:[2],size:10.5}); });
    TOK.forEach((t,i)=>{
      const y = 370+i*30;
      c += D.txt(84,y+15,t,{c:'tmb',a:'end',s:2,n:2,hot:[2]});
      c += D.box({x:92,y,w:Math.max(3,P[i]*110),h:20,c:'soft',rx:3,s:2,n:2,badge:false});
      c += D.txt(92+P[i]*110+5,y+15,f2(P[i]),{c:'t2',a:'start',s:2,n:2,hot:[2]});
      c += D.box({x:214,y,w:22,h:20,t:String(OKT[i]),fs:12,c:OKT[i]?'dark':'ghost',rx:4,s:2,n:2,badge:false});
      if (OKT[i]){ c += D.box({x:246,y,w:Math.max(3,PT[i]*70),h:20,c:'gold',rx:3,s:2,n:2,badge:false}); c += D.txt(246+PT[i]*70+5,y+15,f2(PT[i]),{c:'tmb',a:'start',s:2,n:2,hot:[2]}); }
    });
    c += D.txt(176,534,'p̃ = p · 1[válido] / Z,  Z = '+f2(Z),{c:'tmb',s:2,n:2,hot:[2]});
    c += D.txt(176,553,'1.2 é número: passa na gramática, falha no contrato',{c:'t2',s:2,n:2,hot:[2]});
    /* ---------- D · loop de correção ---------- */
    let d = D.box({x:364,y:332,w:72,h:40,t:'LLM',sub:'structured',fs:13,c:'dark',s:3,n:3,badge:false});
    d += E([[436,352],[462,352]],{s:3,n:3});
    d += D.box({x:464,y:332,w:100,h:40,t:'validate()',sub:'Pydantic',fs:13,c:'gold',s:3,n:3});
    d += E([[564,352],[592,352]],{s:3,n:3,label:'ok',lx:578,ly:344});
    d += D.box({x:594,y:332,w:68,h:40,t:'válido',fs:13,c:'dark',s:3,n:3,badge:false});
    d += E([[514,372],[514,394],[400,394],[400,374]],{s:3,n:3});
    d += D.txt(457,411,'erro + “Corrija.”  (k ≤ '+K+')',{c:'t2',s:3,n:3,hot:[3]});
    d += D.bars({x:376,y:436,w:150,h:64,vals:[1,2,3].map(pk),max:1,gap:22,s:4,n:4,labels:['k = 1','k = 2','k = 3'],lsize:10.5});
    const bw = (150-22*2)/3;
    [1,2,3].forEach(k=>{ d += D.txt(376+(k-1)*(bw+22)+bw/2,430,pct1(pk(k)),{c:k===3?'tmb':'t2',s:4,n:4,hot:[4],size:10.5}); });
    d += D.txt(550,452,'v = '+f2(V)+' / tent.',{c:'t2',a:'start',s:4,n:4,hot:[4]});
    d += D.txt(550,474,'P(≤ 3) = '+pct1(pk(3)),{c:'tmb',a:'start',s:4,n:4,hot:[4]});
    d += D.txt(550,496,'E[tent.] = '+f2(ek(3)),{c:'tmb',a:'start',s:4,n:4,hot:[4]});
    d += D.txt(513,548,'retries = '+RET+' → até '+K+' chamadas, depois ContractViolation',{c:'t2',s:4,n:4,hot:[3,4]});
    /* ---------- E · semântica ---------- */
    let e = '';
    [['forma','JSON válido no schema · ok','dark'],['faixa','confidence 0,95 ∈ [0, 1] · ok','dark'],['evidência','fonte fora do contexto · falha','gold']].forEach(([t,s,cl],i)=>{
      e += D.box({x:706,y:334+i*48,w:222,h:40,t,sub:s,fs:13,c:cl,s:5,n:5,badge:i===0});
    });
    e += D.txt(817,502,'schema válido ≠ conteúdo correto',{c:'tmb',s:5,n:5,hot:[5]});
    e += D.txt(817,522,'falha semântica também volta ao loop',{c:'t2',s:5,n:5,hot:[5]});
    e += D.txt(817,542,'argumentos de ferramenta: validar antes',{c:'t2',s:5,n:5,hot:[5]});
    return `
    <!-- A -->
    ${D.plate({x:16,y:30,w:440,h:262,label:'VALIDADE DE SAÍDA POR TÉCNICA',s:0,n:0,hot:[0]})}
    ${a}
    <!-- B -->
    ${D.plate({x:468,y:30,w:476,h:262,label:'CONTRATO EXECUTÁVEL · Answer(BaseModel)',s:1,n:1,hot:[1]})}
    ${b}
    <!-- C -->
    ${D.plate({x:16,y:306,w:326,h:262,label:'DECODIFICAÇÃO RESTRITA',s:2,n:2,hot:[2]})}
    ${c}
    <!-- D -->
    ${D.plate({x:354,y:306,w:318,h:262,label:'LOOP DE CORREÇÃO',s:3,n:3,hot:[3,4]})}
    ${d}
    <!-- E -->
    ${D.plate({x:684,y:306,w:260,h:262,label:'VALIDAÇÃO SEMÂNTICA',s:5,n:5,hot:[5]})}
    ${e}
    `;
  },
  steps:[
    {t:'Níveis de garantia', d:'prompt → schema → retry', cap:'Pedir “responda em JSON” é frágil: 140 saídas inválidas a cada 1.000. <b>Structured outputs</b> baixam para 5, e validar com retry deixa só uma. Números ilustrativos, variam por modelo.',
      ex:'1000\\,(1-0{,}86)=140\\;\\to\\;1'},
    {t:'Contrato', d:'tipos, enums, limites', cap:'O contrato (Pydantic ou JSON Schema) vira código: tipos, campos obrigatórios e limites. A saída com <b>confidence = 1,2</b> e sources vazio é rejeitada antes de entrar no sistema.',
      ex:'\\text{confidence}=1{,}2>1\\Rightarrow\\text{rejeitar}'},
    {t:'Decodificação', d:'máscara de tokens', cap:'Na <b>decodificação restrita</b> a gramática zera os tokens que quebrariam o formato e renormaliza o resto. Sobram “0.9” e “1.2”: 0,77 e 0,23. Forma garantida, valor ainda não.',
      ex:'\\tilde p(0.9)=0{,}40/0{,}52=0{,}77'},
    {t:'Loop de correção', d:'erro volta ao modelo', cap:'Se a validação falha, o <b>erro de validação</b> volta ao modelo com “corrija” e ele tenta de novo, com limite. Com retries = 2 são no máximo 3 chamadas; depois, ContractViolation.',
      ex:'r=2\\Rightarrow k\\le3\\text{ chamadas}'},
    {t:'Validade com k', d:'$1-(1-v)^k$', cap:'Com v = 0,86 por tentativa, a validade acumulada sobe para 86%, 98,0% e <b>99,7%</b> em 3 tentativas, com 1,16 chamadas em média. Supõe tentativas independentes.',
      ex:'1-0{,}14^3=0{,}9973'},
    {t:'Validação semântica', d:'forma ≠ verdade', cap:'O schema garante forma, não verdade. A camada semântica checa faixas, <b>evidências citadas</b> e consistência entre campos; a falha também realimenta o loop de correção.',
      ex:'1\\cdot1\\cdot0=0'}
  ],
  fm:[
    {n:0, tex:'\\text{inválidas}=1000\\,(1-v)', lbl:'saídas inválidas por técnica (valores ilustrativos)'},
    {n:1, tex:'y\\in\\mathcal{S}\\iff\\forall f:\\ \\mathrm{tipo}(y_f)\\wedge\\mathrm{restr}_f(y_f)', lbl:'a saída pertence ao schema se todo campo cumpre tipo e restrição'},
    {n:2, tex:'\\tilde p(x_t)\\propto p(x_t\\mid x_{<t})\\cdot\\mathbf{1}\\big[x_{\\le t}\\in\\mathcal{G}\\big]', lbl:'máscara da gramática G sobre os tokens'},
    {n:3, tex:'x_{k+1}=\\mathrm{LLM}(\\text{prompt},\\,e_k),\\quad k\\le r', lbl:'o erro de validação e_k vira parte do próximo prompt'},
    {n:4, tex:'P(\\text{válido}\\le k)=1-(1-v)^{k}', lbl:'validade acumulada com k tentativas independentes'},
    {n:4, tex:'\\mathbb{E}[\\text{tent.}]=\\frac{1-(1-v)^{k}}{v}', lbl:'número esperado de chamadas'},
    {n:5, tex:'\\text{ok}=\\mathbf{1}_{\\text{forma}}\\cdot\\mathbf{1}_{\\text{faixa}}\\cdot\\mathbf{1}_{\\text{evidência}}', lbl:'a verdade exige checagens além do schema'}
  ],
  charts:[
    {name:'Validade de saída por técnica', prov:'sim', note:'Valores ilustrativos da página, não medidos: variam por modelo e schema. A ideia: validar e repetir com feedback leva a validade a ~100%.',
      fn: api => DL.C.bars({cats:TECH.map(t=>t[0]), series:[{name:'saídas válidas (%)', vals:TECH.map(t=>t[1]*100)}], dec:1, unit:'%', min:80, max:101, hl:[4], xl:'saídas válidas (%)', catHead:'Técnica'})(api)},
    {name:'Validade × tentativas', prov:'calc', note:'P(válido ≤ k) = 1 − (1 − v)<sup>k</sup> para três taxas v por tentativa. Supõe tentativas independentes; erros sistemáticos do modelo reduzem o ganho do retry.',
      fn: api => { const ks = [1,2,3,4];
        return DL.C.lines({xmin:1, xmax:4, ymin:.8, ymax:1, xl:'tentativas k', yl:'P(válido ≤ k)', xt:ks, yt:[.8,.85,.9,.95,1], yf:v=>Math.round(v*100)+'%', tf:v=>api.nf(v*100,2)+'%', endLabels:true,
          series:[{name:'v = 0,86', pts:ks.map(k=>[k,1-Math.pow(.14,k)]), ldy:8},{name:'v = 0,93', pts:ks.map(k=>[k,1-Math.pow(.07,k)]), ldy:-6},{name:'v = 0,97', pts:ks.map(k=>[k,1-Math.pow(.03,k)]), ldy:-12}]})(api); }}
  ],
  cards:{
    oque:'Um <b>contrato executável</b> para a saída do LLM: schema (tipos, campos, enums, limites), geração dentro do schema, validação e loop de correção com limite.',
    intuicao:'É a alfândega da saída: o modelo pode escrever o que quiser, mas só passa o que bate com o formulário. Se barrar, volta com o motivo e uma nova chance.',
    quando:'Sempre que a saída alimenta código: APIs, bancos, filas, argumentos de ferramentas, relatórios com campos fixos.',
    limite:'Schema válido não é conteúdo correto. A decodificação restrita pode degradar a qualidade se a gramática for rígida demais; os retries somam custo e latência.',
    custo:'Validar é quase de graça; cada retry é uma chamada a mais. Com v = 0,86 e até 3 tentativas, a média é 1,16 chamadas por resposta.'
  },
  refs:[
    {k:'paper', t:'Willard & Louf (2023). Efficient Guided Generation for Large Language Models (Outlines).', u:'https://arxiv.org/abs/2307.09702'},
    {k:'read', t:'OpenAI. Structured Outputs.', u:'https://platform.openai.com/docs/guides/structured-outputs'},
    {k:'soft', t:'Pydantic documentation.', u:'https://docs.pydantic.dev/'},
    {k:'soft', t:'JSON Schema.', u:'https://json-schema.org/'}
  ],
  books:[]
});
})();
