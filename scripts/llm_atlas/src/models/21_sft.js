/* Supervised Fine-Tuning (SFT) com LoRA/QLoRA — Iusztin & Labonne (2024), cap. 5.
   Fórmulas: NLL com máscara de prompt (Ouyang et al., 2022; implementada nos "completion-only" collators);
   LoRA W = W0 + (α/r)·B·A (Hu et al., 2021, arXiv:2106.09685); QLoRA com NF4 e dupla quantização (Dettmers et al., 2023, arXiv:2305.14314).
   Exemplo numérico: uma sequência de 9 tokens com probabilidades ILUSTRATIVAS; dimensões de um Llama-3-8B (d = 4096, 32 camadas,
   GQA com 1024 nos projetores k/v, MLP 14336). Parâmetros e memória são calculados exatamente a partir dessas constantes;
   a memória não inclui ativações nem KV-cache. */
(function(){
const U = DL.util, nf = U.nf;
const tx = (v, d = 2) => nf(v, d).replace(/\./g, '\\,').replace(',', '{,}').replace('−', '-');
const tw = s => Math.round(7.1 * s.length + 22);
/* ---------- dimensões do modelo e do adaptador ---------- */
const NL = 32, P = 8.03e9, R = 16, ALPHA = 32, DM = 4096;
const MODS = [['q_proj',4096,4096],['k_proj',4096,1024],['v_proj',4096,1024],['o_proj',4096,4096],['gate_proj',4096,14336],['up_proj',4096,14336],['down_proj',14336,4096]];
const perLayer = (r, n = 7) => MODS.slice(0, n).reduce((s, m) => s + r * (m[1] + m[2]), 0);
const nLora = (r, n = 7) => perLayer(r, n) * NL;
const N_LORA = nLora(R), PCT = N_LORA / P * 100;
const GB = 1e9;
/* memória (bytes/parâmetro): bf16 = 2; AdamW: m e v em fp32 = 8; adaptador em fp32: peso 4 + grad 4 + Adam 8 = 16; NF4 + dupla quantização = 4,127 bits */
const BYTES_NF4 = (4 + 0.127) / 8;
const M_FULL = {w: 2 * P / GB, o: (2 + 8) * P / GB};
const M_LORA = {w: 2 * P / GB, o: 16 * N_LORA / GB};
const M_QLORA = {w: BYTES_NF4 * P / GB, o: 16 * N_LORA / GB};
const TOT = m => m.w + m.o;
/* ---------- sequência de exemplo ---------- */
const TOK = ['⟨user⟩','Defina','RAG','⟨fim⟩','⟨assist⟩','Recupera','e','gera','⟨fim⟩'];
const NPROMPT = 5;
const PR = [null, .08, .20, .60, .85, .42, .61, .35, .88];            // p(y_t | x, y_<t); posição 0 não é prevista
const NLL = PR.map(p => p == null ? null : -Math.log(p));
const RESP = NLL.slice(NPROMPT), NR = RESP.length;
const L_MASK = RESP.reduce((a, b) => a + b, 0) / NR;
const ALLP = NLL.filter(v => v != null), L_ALL = ALLP.reduce((a, b) => a + b, 0) / ALLP.length;
/* ---------- curadoria ---------- */
const CUR = [120000, 96000, 54000, 50000];

DL.model({
  id:'sft', name:'Supervised Fine-Tuning', full:'SFT: ajuste fino supervisionado de instruções com LoRA e QLoRA',
  year:2024, authors:'Paul Iusztin & Maxime Labonne', venue:"LLM Engineer's Handbook, cap. 5 (Packt, 2024)",
  tipo:'livro', apps:['treino'],
  summary:`O SFT ensina o comportamento de seguir instruções com pares (instrução, resposta) formatados no chat template do modelo. A perda é a NLL só nos tokens da resposta, e o LoRA treina apenas ${nf(N_LORA/1e6,1)} M parâmetros (${nf(PCT,2)}% de 8,03 B) em vez de todos os pesos: a memória cai de ${nf(TOT(M_FULL),1)} GB para ${nf(TOT(M_LORA),1)} GB, e para ${nf(TOT(M_QLORA),1)} GB com QLoRA.`,
  diaTitle:'dataset curado → chat template → máscara de prompt → NLL → LoRA W = W0 + BA → parâmetros e memória → gate de avaliação',
  vb:'0 0 960 580',
  legend:['box','op','edge','grad'],
  diagram: D => {
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'start',s:n,n,hot:[n],size:11},o||{}));
    const Bd = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const ln = (x1,y1,x2,y2,n,o={})=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.col||'#9aa7b5'}" stroke-width="${o.w||1}"${o.dash?` stroke-dasharray="${o.dash}"`:''} ${D.dat({s:n,n,hot:o.hot||[]})}/>`;
    const rc = (x,y,w,h,n,fill,op)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill}" fill-opacity="${op||.85}" ${D.dat({s:n,n,hot:[n]})}/>`;
    const sb = D.sb, W0 = sb('W','0');
    let g = '';
    /* 1 · dataset */
    g += D.plate({x:18,y:18,w:282,h:170,label:'DATASET DE INSTRUÇÕES',tw:tw('DATASET DE INSTRUÇÕES'),s:0,n:0,hot:[0]});
    g += T(30,44,'um par instrução → resposta por linha (JSONL)',0,{c:'t2',size:10});
    g += `<g ${D.dat({s:0,n:0,hot:[0]})}><rect x="30" y="50" width="258" height="42" rx="4" fill="#fbfaf7" stroke="var(--bc)" stroke-dasharray="3 3"/><text class="tm" x="37" y="66" style="font-size:9.5px">{"instruction": "Defina RAG em uma frase",</text><text class="tm" x="44" y="82" style="font-size:9.5px">"output": "Recupera trechos e cita"}</text></g>`;
    g += T(30,110,'curadoria: quantos exemplos sobram',0,{c:'tmb',size:10.5});
    g += D.bars({x:30,y:120,w:258,h:34,vals:CUR,max:CUR[0]*1.3,gap:10,labels:['bruto','dedup.','qualidade','descont.'],vlabels:CUR.map(v=>nf(v,0)),s:0,n:0,lsize:9.5});
    g += Bd(18,18,0);
    g += D.edge([[300,100],[330,100]],{s:1,n:1});
    /* 2 · chat template e máscara */
    g += D.plate({x:330,y:18,w:612,h:170,label:'CHAT TEMPLATE E MÁSCARA DO PROMPT',tw:tw('CHAT TEMPLATE E MÁSCARA DO PROMPT'),s:1,n:1,hot:[1,2,3]});
    g += T(346,44,'sequência formatada pelo template do modelo  x  (tokens)',1,{c:'tmb',size:10.5});
    g += D.tokens({x:356,y:52,words:TOK,w:60,h:24,gap:4,s:1,n:1});
    g += T(346,94,'labels y  (−100 = ignorado pela perda)',2,{c:'tmb',size:10.5});
    g += D.tokens({x:356,y:100,words:TOK.map((t,i)=>i<NPROMPT?'−100':t),w:60,h:24,gap:4,mask:[0,1,2,3,4],s:2,n:2});
    g += T(346,146,'p(y'+sb('','t')+' | x, y'+sb('','&lt;t')+')',3,{c:'t1',size:10.5});
    g += T(346,164,'−log p',3,{c:'t1',size:10.5});
    for (let i = NPROMPT; i < TOK.length; i++){
      const cx = 356 + 64*i + 30;
      g += T(cx,146,nf(PR[i],2),3,{a:'middle',c:'tmb'}) + T(cx,164,nf(NLL[i],2),3,{a:'middle',c:'tm'});
    }
    g += T(356+64*2+30,182,'prompt: máscara (não entra na perda)',2,{a:'middle',c:'t2',size:10,hot:[2]});
    g += T(356+64*7+2,182,'resposta: entra na perda',3,{a:'middle',c:'t2',size:10});
    g += Bd(330,100,1);
    g += D.edge([[560,188],[560,200],[159,200],[159,212]],{s:3,n:3,flow:false});
    /* 3 · NLL */
    g += D.plate({x:18,y:212,w:282,h:190,label:'PERDA SFT (NLL)',tw:tw('PERDA SFT (NLL)'),s:3,n:3,hot:[3]});
    g += T(30,244,'L = −(1/|R|) Σ'+sb('','t∈R')+' log p(y'+sb('','t')+' | x, y'+sb('','&lt;t')+')',3,{c:'tmb',size:10.5});
    g += T(30,262,`R = posições da resposta: |R| = ${NR}`,3,{c:'t2',size:10});
    const k = 120;
    g += T(30,290,'média só da resposta (com máscara)',3,{c:'t1',size:10});
    g += rc(30,296,L_MASK*k,14,3,'#13917f') + T(30+L_MASK*k+6,308,nf(L_MASK,3),3,{c:'tmb'});
    g += T(30,332,`média de todos os tokens (sem máscara)`,3,{c:'t1',size:10});
    g += rc(30,338,L_ALL*k,14,3,'#9aa7b5') + T(30+L_ALL*k+6,350,nf(L_ALL,3),3,{c:'tmb'});
    g += T(30,376,'sem máscara, parte do gradiente vai',3,{c:'t2',size:10}) + T(30,390,'para “aprender” a prever o prompt',3,{c:'t2',size:10});
    g += Bd(18,212,3);
    g += D.edge([[159,402],[159,426]],{s:7,n:7,flow:false});
    /* 4 · avaliação */
    g += D.plate({x:18,y:426,w:282,h:136,label:'AVALIAÇÃO (GATE)',tw:tw('AVALIAÇÃO (GATE)'),s:7,n:7,hot:[7]});
    g += T(30,456,'perda de validação e tarefas-alvo × baseline',7,{c:'t1',size:10.5});
    g += T(30,474,'sem regressão nas capacidades gerais',7,{c:'t2',size:10});
    g += D.box({x:30,y:492,w:258,h:54,t:'LLM ajustado (adaptador)',sub:'segue para DPO, registry ou deploy',s:7,n:7,badge:false,c:'dark',fs:14,fs2:10});
    g += Bd(18,426,7);
    /* 5 · LoRA */
    g += D.plate({x:330,y:212,w:300,h:350,label:'LoRA: W = W₀ + BA',tw:tw('LoRA: W = W₀ + BA'),s:4,n:4,hot:[4]});
    g += T(346,248,'h = '+W0+'x + (α/r) · B · A · x',4,{c:'tmb',size:11});
    g += D.box({x:346,y:296,w:40,h:28,t:'x',s:4,n:4,badge:false,fs:13});
    g += D.box({x:400,y:262,w:132,h:36,t:W0,sub:'4096×4096 · congelado',s:4,n:4,badge:false,c:'ghost',fs:14,fs2:10});
    g += D.box({x:400,y:322,w:60,h:36,t:'A',sub:'r×k',s:4,n:4,badge:false,fs:14,fs2:10});
    g += D.box({x:472,y:322,w:60,h:36,t:'B',sub:'d×r',s:4,n:4,badge:false,fs:14,fs2:10});
    g += D.op({x:566,y:310,t:'+',s:4,n:4});
    g += D.edge([[386,310],[393,310],[393,280],[400,280]],{s:4,n:4}) + D.edge([[386,310],[393,310],[393,340],[400,340]],{s:4,n:4});
    g += D.edge([[460,340],[472,340]],{s:4,n:4,grad:true}) + D.edge([[532,280],[566,280],[566,297]],{s:4,n:4}) + D.edge([[532,340],[566,340],[566,323]],{s:4,n:4,grad:true});
    g += T(594,314,'h',4,{c:'tmb',size:13});
    g += D.edge([[300,310],[330,310]],{s:4,n:4,grad:true});
    g += T(346,386,'B = 0 e A ~ N(0, σ²): ΔW = 0 no passo 0',4,{c:'t1',size:10.5});
    g += T(346,404,`escala α/r = ${ALPHA}/${R} = ${ALPHA/R}`,4,{c:'t2',size:10.5});
    g += T(346,422,`posto de ΔW ≤ r = ${R}, contra ${DM} do W`+sb('','0'),4,{c:'t2',size:10.5});
    g += T(346,440,'só A e B recebem gradiente (∇)',4,{c:'t2',size:10.5});
    g += T(346,466,'QLoRA: W'+sb('','0')+' guardado em NF4 (4 bits),',4,{c:'tmb',size:10.5});
    g += T(346,482,'dequantizado em bf16 no matmul',4,{c:'tmb',size:10.5});
    g += D.box({x:346,y:496,w:268,h:50,t:'merge: W = '+W0+' + (α/r)·BA',sub:'sem latência extra na inferência',s:4,n:4,badge:false,c:'gold',fs:13,fs2:10});
    g += Bd(330,212,4);
    g += D.edge([[630,330],[660,330]],{s:5,n:5});
    /* 6 · parâmetros e memória */
    g += D.plate({x:660,y:212,w:282,h:350,label:'PARÂMETROS E MEMÓRIA',tw:tw('PARÂMETROS E MEMÓRIA'),s:5,n:5,hot:[5,6]});
    g += T(676,244,`r(d${sb('','ent')}+d${sb('','saí')}) por módulo, r = ${R}`,5,{c:'tmb',size:10.5});
    MODS.forEach((m,i)=>{ const y = 266 + i*16;
      g += T(676,y,m[0],5,{c:'t1',size:10}) + T(752,y,m[1]+'→'+m[2],5,{c:'t2',size:10}) + T(926,y,nf(R*(m[1]+m[2]),0),5,{a:'end',c:'tmb',size:10}); });
    g += ln(672,376,930,376,5);
    g += T(676,392,`por camada ${nf(perLayer(R),0)}  ×  ${NL} camadas`,5,{c:'t1',size:10});
    g += T(676,408,`= ${nf(N_LORA,0)}  (${nf(PCT,2)}% de 8,03 B)`,5,{c:'tmb',size:10.5});
    g += ln(672,420,930,420,6);
    g += T(676,438,'memória (pesos + gradientes + Adam)',6,{c:'tmb',size:10.5});
    const mk = 130 / TOT(M_FULL);
    [['Full FT',M_FULL,'#c2416b'],['LoRA',M_LORA,'#2f6db5'],['QLoRA',M_QLORA,'#13917f']].forEach((r,i)=>{ const y = 452 + i*28;
      g += T(676,y+13,r[0],6,{c:'t1',size:10.5}) + rc(738,y,r[1].w*mk,18,6,r[2],.55) + rc(738+r[1].w*mk,y,Math.max(r[1].o*mk,1.5),18,6,r[2],.95)
         + T(738+TOT(r[1])*mk+6,y+13,nf(TOT(r[1]),1)+' GB',6,{c:'tmb'}); });
    g += T(676,550,'claro: pesos do modelo · escuro: grad. e Adam',6,{c:'t2',size:9.5});
    g += Bd(660,420,6);
    return g;
  },
  steps:[
    {t:'Dataset de instruções', d:'$\\mathcal{D}=\\{(x^{(i)},y^{(i)})\\}$', cap:`O SFT não ensina fatos novos em escala: ele ensina o <b>formato do comportamento</b> (seguir instruções) com pares instrução → resposta. No livro, o dataset nasce de documentos limpos do feature store e passa por <b>curadoria</b>: filtro de qualidade, deduplicação e descontaminação (remover o que aparece nos benchmarks). Na ilustração, ${nf(CUR[0],0)} exemplos brutos viram ${nf(CUR[3],0)} (${nf(CUR[3]/CUR[0]*100,0)}%). Poucos exemplos bons valem mais que muitos ruins (Zhou et al., 2023).`,
      sym:[['x','instrução (e contexto)'],['y','resposta desejada']], ex:`${tx(CUR[0],0)}\\to${tx(CUR[1],0)}\\to${tx(CUR[2],0)}\\to${tx(CUR[3],0)}`},
    {t:'Chat template', d:'$\\mathrm{tmpl}(x)\\oplus y$', cap:`Cada modelo foi treinado com um <b>chat template</b> próprio: tokens especiais marcam quem fala (usuário, assistente) e onde o turno termina. O SFT precisa usar exatamente o template do modelo base, senão o ajuste ensina um formato que a inferência nunca produz. A sequência do exemplo tem ${TOK.length} tokens: ${NPROMPT} de prompt e ${NR} de resposta.`,
      sym:[['\\oplus','concatenação de prompt formatado e resposta'],['\\langle\\text{fim}\\rangle','token de fim de turno: ensina o modelo a parar']], ex:`T=${TOK.length},\\ |R|=${NR}`},
    {t:'Máscara do prompt', d:'$\\ell_t=-100$ no prompt', cap:`Os <b>labels</b> são cópia da entrada, mas as posições do prompt recebem −100, valor que a entropia cruzada ignora. A perda só mede se o modelo reproduz a <b>resposta</b>. O prompt continua visível na atenção, apenas não é alvo de previsão.`,
      sym:[['m_t','1 se t pertence à resposta, 0 no prompt'],['-100','índice ignorado pela perda']], ex:`m=(0,0,0,0,0,1,1,1,1)`},
    {t:'Perda NLL', d:'$-\\tfrac1{|R|}\\sum\\log p$', cap:`Para cada token da resposta, a perda é o negativo do log da probabilidade que o modelo deu ao token correto, dado o prefixo. Aqui as probabilidades ${PR.slice(NPROMPT).map(p=>nf(p,2)).join(', ')} dão NLL ${RESP.map(v=>nf(v,2)).join(', ')} e <b>média ${nf(L_MASK,3)}</b>. Sem a máscara, a média sobre todas as ${ALLP.length} posições previstas seria ${nf(L_ALL,3)}, misturando o erro de prever o prompt.`,
      sym:[['p(y_t|x,y_{<t})','probabilidade do token correto'],['|R|','número de tokens da resposta']], ex:`\\bar L=${tx(L_MASK,3)}`, ms:5200},
    {t:'LoRA', d:'$W=W_0+\\tfrac{\\alpha}{r}BA$', cap:`Em vez de atualizar W<sub>0</sub> (d×k), o <b>LoRA</b> congela W<sub>0</sub> e treina uma atualização de posto baixo ΔW = (α/r)·B·A, com B (d×r) e A (r×k). B começa em zero, então o modelo inicial é idêntico ao base. Só A e B recebem gradiente. Depois do treino, o produto é somado a W<sub>0</sub> (merge) e a inferência não ganha latência. No <b>QLoRA</b>, W<sub>0</sub> fica em NF4 (4 bits, com dupla quantização) e é dequantizado a bf16 apenas no cálculo.`,
      sym:[['r','posto do adaptador (aqui '+R+')'],['\\alpha','fator de escala (aqui '+ALPHA+')'],['B,A','matrizes treináveis, B inicia em 0']], ex:`\\alpha/r=${ALPHA}/${R}=${ALPHA/R}`},
    {t:'Parâmetros treináveis', d:'$r(d+k)$ por módulo', cap:`Um módulo d×k tem dk pesos, mas o adaptador só r(d+k). Em todos os 7 projetores lineares de uma camada do Llama-3-8B com r = ${R}, são <b>${nf(perLayer(R),0)}</b> parâmetros; nas ${NL} camadas, <b>${nf(N_LORA,0)}</b> (${nf(PCT,2)}% de 8,03 B). Dobrar o posto dobra o número de parâmetros: a relação é linear em r.`,
      sym:[['d,k','dimensões de saída e entrada do módulo'],['N_{LoRA}','total de parâmetros do adaptador']], ex:`N=${tx(N_LORA,0)}\\approx${tx(PCT,2)}\\%\\,P`, ms:5200},
    {t:'Memória', d:'pesos + grad. + Adam', cap:`No ajuste completo, cada parâmetro carrega peso bf16 (2 B), gradiente (2 B) e dois momentos do Adam em fp32 (8 B): <b>${nf(TOT(M_FULL),1)} GB</b>, sem ativações. No LoRA, os pesos base (${nf(M_LORA.w,1)} GB) são só leitura e o estado do otimizador existe apenas para o adaptador (${nf(M_LORA.o,2)} GB): <b>${nf(TOT(M_LORA),1)} GB</b>. No QLoRA, os pesos caem para ${nf(M_QLORA.w,1)} GB (4,127 bits por parâmetro): <b>${nf(TOT(M_QLORA),1)} GB</b>. Ativações e KV-cache ficam de fora desta conta.`,
      sym:[['2P','pesos em bf16'],['8P','momentos m e v do Adam em fp32']], ex:`12\\cdot8{,}03\\,\\mathrm{B}=${tx(TOT(M_FULL),1)}\\,\\mathrm{GB}`},
    {t:'Gate de avaliação', d:'$\\Delta_g\\ge-\\varepsilon$', cap:`O SFT só vale se a versão nova <b>supera o baseline</b> nas tarefas-alvo sem regredir nas gerais (esquecimento catastrófico). O gate compara perda de validação, benchmarks e um juiz de LLM (laboratório de avaliação) e decide entre seguir para alinhamento (DPO), registrar ou iterar nos dados. Sem essa comparação objetiva, o ajuste fino é só um experimento caro.`,
      sym:[['\\Delta_g','variação da métrica g contra o baseline'],['\\varepsilon','regressão máxima tolerada']], ms:5200}
  ],
  fm:[
    {n:0, tex:'\\mathcal{D}=\\{(x^{(i)},\\,y^{(i)})\\}_{i=1}^{N}', lbl:'dataset de instruções curado'},
    {n:1, tex:'s=\\mathrm{tmpl}(x)\\,\\oplus\\,y=(s_1,\\dots,s_T)', lbl:'sequência formatada pelo chat template'},
    {n:2, tex:'m_t=\\mathbb{1}[\\,t\\in R\\,],\\qquad \\ell_t=\\begin{cases}s_t & m_t=1\\\\ -100 & m_t=0\\end{cases}', lbl:'máscara: só a resposta gera rótulo'},
    {n:3, tex:'\\mathcal{L}_{SFT}=-\\dfrac{1}{\\sum_t m_t}\\sum_{t=2}^{T} m_t\\,\\log p_\\theta(s_t\\mid s_{<t})', lbl:'NLL média dos tokens da resposta', hot:[3]},
    {n:4, tex:'W=W_0+\\dfrac{\\alpha}{r}\\,BA,\\quad B\\in\\mathbb{R}^{d\\times r},\\ A\\in\\mathbb{R}^{r\\times k},\\ r\\ll\\min(d,k)', lbl:'LoRA: atualização de posto baixo', hot:[4]},
    {n:5, tex:'N_{LoRA}=L\\sum_{m}r\\,(d^{(m)}+k^{(m)}),\\qquad \\dfrac{r(d+k)}{dk}\\ \\text{por módulo}', lbl:'parâmetros treináveis'},
    {n:6, tex:'M_{full}\\approx(2+2+8)P,\\quad M_{LoRA}\\approx 2P+16N_{LoRA},\\quad M_{QLoRA}\\approx\\tfrac{4{,}127}{8}P+16N_{LoRA}', lbl:'bytes de pesos, gradientes e Adam (sem ativações)'}
  ],
  charts:[
    {name:'Parâmetros × posto', prov:'calc', note:`<b>Cálculo exato</b> de r(d+k) somado nos módulos e nas ${NL} camadas, com as dimensões do Llama-3-8B. Com r = ${R}: ${nf(nLora(R)/1e6,1)} M em todos os 7 projetores lineares e ${nf(nLora(R,4)/1e6,1)} M só na atenção (q, k, v, o); isso é ${nf(nLora(R)/P*100,2)}% e ${nf(nLora(R,4)/P*100,2)}% de 8,03 B. A relação é linear em r.`,
      fn: api => { const rs = Array.from({length:128},(_,i)=>i+1);
        return DL.C.lines({series:[{name:'7 projetores (atenção + MLP)', pts:rs.map(r=>[r,nLora(r)/1e6]), col:DL.SER[0], w:2.4},{name:'só atenção (q, k, v, o)', pts:rs.map(r=>[r,nLora(r,4)/1e6]), col:DL.SER[1], w:2.2, dash:[6,4]}],
          xmin:1, xmax:128, ymin:0, ymax:340, xt:[1,16,32,64,96,128], xl:'posto r', yl:'parâmetros treináveis (milhões)', xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>nf(v,1)+' M',
          points:[{x:R, y:nLora(R)/1e6, col:DL.SER[0], label:`r = ${R}: ${nf(nLora(R)/1e6,1)} M`, dx:8, dy:-10}]})(api); }},
    {name:'Memória: Full × LoRA × QLoRA', prov:'calc', note:`<b>Cálculo exato</b> em GB (10<sup>9</sup> bytes) para 8,03 B de parâmetros: ajuste completo ${nf(TOT(M_FULL),1)} GB (pesos ${nf(M_FULL.w,1)} + gradientes e Adam ${nf(M_FULL.o,1)}); LoRA ${nf(TOT(M_LORA),1)} GB; QLoRA ${nf(TOT(M_QLORA),1)} GB. O adaptador (${nf(N_LORA/1e6,1)} M) entra em fp32 com gradiente e Adam, 16 B por parâmetro. Ativações, KV-cache e fragmentação não estão incluídos.`,
      fn: api => DL.C.bars({cats:['Ajuste completo','LoRA','QLoRA (NF4)'], series:[{name:'pesos do modelo base', vals:[M_FULL.w,M_LORA.w,M_QLORA.w], col:'#b9c3ce'},{name:'gradientes + estado do Adam', vals:[M_FULL.o,M_LORA.o,M_QLORA.o], col:DL.SER[1]},{name:'total', vals:[TOT(M_FULL),TOT(M_LORA),TOT(M_QLORA)], col:DL.SER[0]}],
        horiz:false, dec:1, unit:' GB', max:105, labelAll:true, catHead:'Método', yl:'GB', thick:22, axf:v=>nf(v,0)})(api)},
    {name:'NLL por token', prov:'calc', note:`<b>Cálculo exato</b> de −log p para a sequência do diagrama, com probabilidades <b>ilustrativas</b>. Barras cinzas são o prompt (rótulo −100 com a máscara); azuis, a resposta. Média da resposta: ${nf(L_MASK,3)}; média de todas as posições previstas: ${nf(L_ALL,3)}. O primeiro token não tem prefixo e não é previsto.`,
      fn: api => DL.C.bars({cats:TOK.map((t,i)=>i<NPROMPT?'prompt '+(i+1):'resp. '+(i-NPROMPT+1)), series:[{name:'−log p(token)', vals:NLL, colf:i=>i<NPROMPT?'#b9c3ce':DL.SER[0]}],
        horiz:false, dec:2, max:2.9, catHead:'Posição', yl:'NLL (nats)', thick:26, axf:v=>nf(v,1), cb:46})(api)}
  ],
  cards:{
    oque:'Ajuste fino supervisionado de um modelo base com pares instrução → resposta, formatados pelo chat template do modelo, treinando só os tokens da resposta. Em geral usa LoRA ou QLoRA, que adaptam o modelo com uma fração pequena dos parâmetros.',
    intuicao:'O modelo base já sabe muita coisa; o SFT mostra o formato do que se espera dele. O LoRA parte da hipótese de que a mudança de pesos necessária para isso tem posto baixo (Hu et al., 2021), então basta aprender duas matrizes finas B e A.',
    quando:'Para fixar estilo, formato e domínio quando o prompt engineering não basta, e como base do alinhamento (DPO). É o cap. 5 do livro, feito com Unsloth/TRL e um dataset de instruções curado.',
    limite:'O comportamento é limitado pelo dataset: ruído e vazamento de benchmark são aprendidos. Posto baixo demais subajusta; ajuste excessivo causa esquecimento. Ensinar conhecimento factual novo por SFT é pouco confiável, e para isso o RAG costuma servir melhor.',
    custo:`Memória dominada pelo modelo base: ${nf(TOT(M_LORA),1)} GB com LoRA e ${nf(TOT(M_QLORA),1)} GB com QLoRA (sem ativações), contra ${nf(TOT(M_FULL),1)} GB no ajuste completo. O QLoRA troca memória por tempo, porque dequantiza os pesos a cada passada.`
  },
  refs:[
    {k:'paper', t:'Hu, E. J. et al. (2021). LoRA: Low-Rank Adaptation of Large Language Models. ICLR 2022. arXiv:2106.09685.', u:'https://arxiv.org/abs/2106.09685'},
    {k:'paper', t:'Dettmers, T.; Pagnoni, A.; Holtzman, A.; Zettlemoyer, L. (2023). QLoRA: Efficient Finetuning of Quantized LLMs. NeurIPS 2023. arXiv:2305.14314.', u:'https://arxiv.org/abs/2305.14314'},
    {k:'read', t:'Ouyang, L. et al. (2022). Training language models to follow instructions with human feedback. NeurIPS 2022. arXiv:2203.02155.', u:'https://arxiv.org/abs/2203.02155'},
    {k:'read', t:'Zhou, C. et al. (2023). LIMA: Less Is More for Alignment. NeurIPS 2023. arXiv:2305.11206.', u:'https://arxiv.org/abs/2305.11206'},
    {k:'soft', t:'Hugging Face TRL — SFTTrainer.', u:'https://huggingface.co/docs/trl/sft_trainer'}
  ],
  books:[['llmhb','Cap. 5 — Supervised Fine-Tuning'],['buildllm','Fine-tuning por instruções e LoRA (apêndice)'],['holm','Ajuste fino de modelos generativos']],
  flow:'sft'
});
})();
