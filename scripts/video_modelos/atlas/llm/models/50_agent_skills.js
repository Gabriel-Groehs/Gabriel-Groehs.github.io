/* Skills: conhecimento procedural sob demanda. Conteúdo: architecture_ai.html, T('skills').
   Exemplo (calc, fórmula da página): 50 skills instaladas, 100 tokens de metadados cada; SKILL.md de 3.000 tokens e uma referência de 4.000
   (premissas nossas). Carga total ingênua = 50 × 5.000 = 250.000 tok; progressiva = 5.000 + 3.000 + 4.000 = 12.000 tok. */
(function(){
const NS = 50, TM = 100, TMD = 3000, TR = 4000, TFULL = 5000;
const T_META = NS*TM, T_FULL = NS*TFULL, T2 = T_META+TMD, T3 = T2+TR;
const ink = v => Math.round(v).toLocaleString('pt-BR');
const f1 = v => v.toFixed(1).replace('.',',');
const HI = 26;
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);

DL.model({
  id:'skills', name:'Skills', full:'Divulgação progressiva: conhecimento procedural sob demanda', year:2025,
  authors:'Anthropic', venue:'Agent Skills (documentação técnica)',
  fam:'agent', tipo:'agente', apps:['nlp','ctrl'],
  summary:'Uma skill empacota como fazer algo: instruções, referências e scripts. Só os metadados ficam no contexto; o resto abre sob demanda, então 50 skills custam 5.000 tokens em vez de 250.000.',
  diaTitle:'registro de 50 skills, seleção pela descrição, três níveis, custo de contexto, scripts executados e contrato',
  vb:'0 0 960 580',
  legend:['box','edge'],
  diagram: D => {
    const E = edgeOf(D);
    /* ---------- A · registro + seleção ---------- */
    let a = D.grid({x:32,y:62,rows:5,cols:10,cell:18,gap:3,vals:(i,j)=>i*10+j===HI?1:.28,s:0,n:0,dims:NS+' skills × '+TM+' tok',ly:16});
    a += D.box({x:262,y:58,w:178,h:112,c:'ghost',rx:6,s:0,n:0,badge:false});
    ['name: pdf-forms','description:','Preenche e valida','formulários PDF. Use','quando o usuário pedir','para preencher…'].forEach((l,i)=>{ a += D.txt(272,78+i*17,l,{c:i===0?'tmb':'t2',a:'start',s:0,n:0,hot:[0]}); });
    a += D.box({x:32,y:200,w:116,h:44,t:'tarefa',sub:'“preencher este PDF”',fs:13,c:'ghost',s:1,n:1,badge:true});
    a += E([[148,222],[176,222]],{s:1,n:1});
    a += D.box({x:178,y:200,w:130,h:44,t:'seleção',sub:'casa com a descrição',fs:13,c:'gold',s:1,n:1,badge:false});
    a += E([[308,222],[334,222]],{s:1,n:1});
    a += D.box({x:336,y:200,w:104,h:44,t:'ativa 1',sub:'pdf-forms',fs:13,c:'dark',s:1,n:1,badge:false});
    a += D.txt(236,272,'sempre no contexto: '+NS+' × '+TM+' = '+ink(T_META)+' tok',{c:'tmb',s:0,n:0,hot:[0,1]});
    /* ---------- B · níveis + custo ---------- */
    let b = '';
    [['Nível 1 · metadados',NS+' × '+TM+' = '+ink(T_META)+' tok · sempre','dark'],['Nível 2 · SKILL.md',ink(TMD)+' tok · quando casa','soft'],['Nível 3 · refs + scripts',ink(TR)+' tok · só se preciso','gold']].forEach(([t,s,c],i)=>{
      b += D.box({x:484,y:62+i*56,w:214,h:46,t,sub:s,fs:12.5,c,s:2,n:2,badge:i===0});
    });
    b += D.txt(486,246,'Σ = '+ink(T_META)+' + '+ink(TMD)+' + '+ink(TR)+' = '+ink(T3),{c:'tmb',a:'start',s:3,n:3,hot:[3]});
    const R4 = [['50 skills completas',T_FULL],['50 metadados',T_META],['+ 1 SKILL.md',T2],['+ 1 referência',T3]];
    const sc = 150/T_FULL;
    R4.forEach(([l,v],i)=>{
      const y = 76+i*42;
      b += D.txt(722,y-6,l,{c:'t2',a:'start',s:3,n:3,hot:[3],size:11});
      b += D.box({x:722,y,w:Math.max(3,v*sc),h:16,c:i===0?'ghost':(i===3?'gold':'soft'),rx:3,s:3,n:3,badge:false});
      b += D.txt(722+Math.max(3,v*sc)+6,y+13,ink(v/1000)+'k tok',{c:i===3?'tmb':'t2',a:'start',s:3,n:3,hot:[3]});
    });
    b += D.txt(722,246,f1(T3/T_FULL*100)+'% da carga total',{c:'t2',a:'start',s:3,n:3,hot:[3]});
    /* ---------- C · scripts ---------- */
    let c = '';
    ['SKILL.md','reference/mapping.md','scripts/extract_fields.py','scripts/fill.py','scripts/validate.py'].forEach((t,i)=>{
      c += D.box({x:32,y:326+i*36,w:196,h:28,t,fs:12,c:i===0?'dark':(i===1?'soft':'ghost'),rx:5,s:4,n:4,badge:i===0});
    });
    [['extract_fields.py','lista os campos do PDF'],['mapear dados','mapping.md: dados → campos'],['fill.py','preenche o formulário'],['validate.py','valida o resultado']].forEach(([t,s],i)=>{
      const y = 324+i*44;
      c += D.box({x:256,y,w:184,h:34,t,sub:s,fs:12.5,c:i===1?'soft':'gold',rx:6,s:4,n:4,badge:false});
      if (i<3) c += E([[348,y+34],[348,y+44]],{s:4,n:4,flow:false});
    });
    c += D.txt(236,514,'se a validação falha: corrige e repete (≤ 3 vezes)',{c:'t2',s:4,n:4,hot:[4]});
    c += D.txt(236,534,'o código roda; o modelo só lê a saída, não reescreve',{c:'t2',s:4,n:4,hot:[4]});
    /* ---------- D · contrato ---------- */
    let d = '';
    [['entradas','arquivo .pdf + dados do usuário (JSON)'],['saídas','PDF preenchido + relatório de campos'],['permissões','ler e escrever em ./workspace, sem rede'],['versão','1.2.0 · com testes de regressão']].forEach(([k,v],i)=>{
      const y = 330+i*44;
      d += D.box({x:484,y,w:444,h:34,c:i===2?'gold':'ghost',rx:6,s:5,n:5,badge:i===0});
      d += D.txt(498,y+21,k,{c:'tmb',a:'start',s:5,n:5,hot:[5]})+D.txt(590,y+21,v,{c:'t2',a:'start',s:5,n:5,hot:[5]});
    });
    d += D.txt(706,530,'o contrato torna a skill testável e governável',{c:'tmb',s:5,n:5,hot:[5]});
    d += D.txt(706,550,'skill de terceiros: auditar antes de instalar',{c:'t2',s:5,n:5,hot:[5]});
    return `
    <!-- A -->
    ${D.plate({x:16,y:30,w:440,h:262,label:'REGISTRO E SELEÇÃO · NÍVEL 1',s:0,n:0,hot:[0,1]})}
    ${a}
    <!-- B -->
    ${D.plate({x:468,y:30,w:476,h:262,label:'TRÊS NÍVEIS · CUSTO DE CONTEXTO',s:2,n:2,hot:[2,3]})}
    ${b}
    <!-- C -->
    ${D.plate({x:16,y:306,w:440,h:262,label:'SCRIPTS DA SKILL · pdf-forms/',s:4,n:4,hot:[4]})}
    ${c}
    <!-- D -->
    ${D.plate({x:468,y:306,w:476,h:262,label:'CONTRATO DA SKILL',s:5,n:5,hot:[5]})}
    ${d}
    `;
  },
  steps:[
    {t:'Metadados', d:'nome + descrição', cap:'Das 50 skills instaladas, só o <b>nome e a descrição</b> (100 tokens cada) ficam sempre no contexto, 5.000 no total. O agente sabe que a skill existe sem pagar pelo conteúdo.',
      ex:'50\\cdot100=5000\\text{ tokens}'},
    {t:'Seleção', d:'tarefa casa com a descrição', cap:'Ao receber “preencher este PDF”, o modelo compara a tarefa com as descrições e ativa <b>pdf-forms</b>. Por isso a descrição precisa dizer quando usar a skill, não só o que ela é.',
      ex:'|\\mathcal{A}|=1\\ll|\\mathcal{S}|=50'},
    {t:'Três níveis', d:'divulgação progressiva', cap:'Metadados sempre; <b>SKILL.md</b> só quando a tarefa casa (3.000 tokens); referências e scripts só se preciso (4.000). Cada nível só é pago se for usado.',
      ex:'5000\\to8000\\to12000'},
    {t:'Custo de contexto', d:'$T_{ctx}=\\Sigma$ níveis', cap:'Carregar tudo custaria 50 × 5.000 = 250.000 tokens. Com divulgação progressiva o contexto fica em <b>12.000</b> tokens, 4,8% da carga total.',
      ex:'12000/250000=4{,}8\\%'},
    {t:'Scripts', d:'determinístico vira código', cap:'Operações determinísticas, como listar campos e validar o formulário, viram <b>scripts executados</b>: o modelo não reescreve o código a cada vez, só lê a saída. Mais confiável e mais barato.',
      ex:'\\text{custo}=|\\text{saída}|\\ne|\\text{código}|'},
    {t:'Contrato', d:'entradas, saídas, permissões', cap:'Um <b>contrato</b> com entradas, saídas, permissões e versão torna a skill testável e governável. Skills de terceiros podem trazer código malicioso: audite antes de instalar.',
      ex:'(\\text{in},\\text{out},\\text{perm},v)'}
  ],
  fm:[
    {n:0, tex:'T_{\\text{meta}}=\\sum_{s\\in\\mathcal{S}}t^{\\text{meta}}_s', lbl:'metadados de todas as skills instaladas ficam no contexto'},
    {n:1, tex:'\\mathcal{A}=\\{s:\\ \\mathrm{desc}_s\\ \\text{casa com a tarefa}\\}', lbl:'skills ativadas pela descrição, com |A| muito menor que |S|'},
    {n:2, tex:'T_{\\text{ctx}}=T_{\\text{meta}}+\\sum_{s\\in\\mathcal{A}}\\Big(t^{\\text{md}}_s+\\sum_{r\\in\\mathcal{U}_s}t_r\\Big)', lbl:'custo de contexto com divulgação progressiva'},
    {n:3, tex:'T_{\\text{ctx}}=5000+3000+4000=12000', lbl:'contra 50 · 5.000 = 250.000 com tudo carregado'},
    {n:4, tex:'y=\\mathrm{script}(x),\\quad \\text{tokens}=|y|', lbl:'o código roda fora do contexto; só a saída entra'},
    {n:5, tex:'\\text{skill}=(\\text{in},\\ \\text{out},\\ \\text{perm},\\ v)', lbl:'contrato: entradas, saídas, permissões e versão'}
  ],
  charts:[
    {name:'Tokens no contexto', prov:'calc', note:'Cálculo das fórmulas com as premissas do exemplo: 50 skills de 5.000 tokens se carregadas, 100 de metadados, SKILL.md de 3.000 e uma referência de 4.000. Valores reais variam por skill.',
      fn: api => DL.C.bars({cats:R4n(), series:[{name:'tokens no contexto (mil)', vals:[T_FULL/1000,T_META/1000,T2/1000,T3/1000]}], dec:0, unit:'k', max:300, hl:[3], xl:'mil tokens no contexto', catHead:'Estratégia'})(api)},
    {name:'Custo × skills instaladas', prov:'calc', note:'Carga total = 5.000 · |S| contra divulgação progressiva = 100 · |S| + 7.000 (um SKILL.md e uma referência ativos). A diferença cresce com o catálogo.',
      fn: api => { const ss = [10,25,50,100,150,200];
        return DL.C.lines({xmin:10, xmax:200, ymin:0, ymax:1000, xl:'skills instaladas |S|', yl:'tokens no contexto (mil)', xt:[10,50,100,150,200], yt:[0,250,500,750,1000], tf:v=>api.nf(v,0)+'k', endLabels:true,
          series:[{name:'tudo carregado', pts:ss.map(s=>[s,s*TFULL/1000])},{name:'progressiva', pts:ss.map(s=>[s,(s*TM+TMD+TR)/1000])}]})(api); }}
  ],
  cards:{
    oque:'Pacote de <b>conhecimento procedural</b>: instruções (SKILL.md), referências, templates e scripts, carregado em três níveis conforme a tarefa pede.',
    intuicao:'É uma estante de manuais com só as lombadas à vista. Você lê a lombada, abre o manual se a tarefa pedir e só consulta o anexo se precisar.',
    quando:'Fluxos repetidos com passos determinísticos: preencher formulários, converter arquivos, seguir um padrão de relatório ou de revisão.',
    limite:'Descrição vaga faz a skill nunca ser ativada ou ser ativada à toa. Skills de terceiros podem trazer instruções ou código maliciosos.',
    custo:'Quase só os metadados: 100 tokens por skill instalada. O resto é pago por ativação, no tamanho do SKILL.md e das referências abertas.'
  },
  refs:[
    {k:'paper', t:'Anthropic. Equipping agents for the real world with Agent Skills.', u:'https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills'},
    {k:'read', t:'Anthropic. Agent Skills overview (documentação).', u:'https://docs.anthropic.com/en/docs/agents-and-tools/agent-skills/overview'},
    {k:'soft', t:'Anthropic. Effective context engineering for AI agents.', u:'https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents'}
  ],
  books:[]
});
function R4n(){ return ['50 skills completas','50 metadados','+ 1 SKILL.md','+ 1 referência']; }
})();
