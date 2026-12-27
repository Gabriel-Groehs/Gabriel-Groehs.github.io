/* Direct Preference Optimization (Rafailov et al., 2023). Exemplo: beta = 0,1 (TRL DPOTrainer do livro); log-probabilidades de sequência
   chosen/rejected sob a referência (−42,0 e −38,0) e sob a política em treino (−39,5 e −41,0); 8 pares com margens ilustrativas (sim). */
(function(){
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);
const pt = (v,d=2) => v.toFixed(d).replace('.',',').replace('-','−');
const sg = x => 1/(1+Math.exp(-x)), lg = x => Math.log(1+Math.exp(-x));      // −ln σ(x)
/* fonte única dos números */
const BETA = .1, RW0 = -42.0, RL0 = -38.0, PW = -39.5, PL = -41.0;
const RHOW = PW-RW0, RHOL = PL-RL0, DRHO = RHOW-RHOL;                          // 2,5 ; −3,0 ; 5,5
const RW = BETA*RHOW, RL = BETA*RHOL, M = RW-RL, LOSS = lg(M), GW = sg(-M);    // 0,25 ; −0,30 ; 0,55 ; 0,456 ; 0,366
const MARG = [.55,.31,-.12,.9,.42,.08,-.2,.63], ACC = MARG.filter(v=>v>0).length/MARG.length;
const BETAS = [.05,.1,.5];

DL.model({
  id:'dpo', name:'DPO', full:'Direct Preference Optimization: alinhamento sem reward model e sem PPO', year:2023,
  authors:'Rafael Rafailov, Archit Sharma, Eric Mitchell, Stefano Ermon, Christopher Manning & Chelsea Finn', venue:'NeurIPS 2023',
  fam:'ft', tipo:'sup', apps:['nlp','gen'],
  summary:'A política ótima do RLHF com restrição KL tem forma fechada, e isso permite treinar preferências com uma perda de classificação simples: sem reward model separado e sem PPO.',
  diaTitle:'RLHF × DPO, reparametrização, log-razões, perda, efeito de β e métricas',
  vb:'0 0 960 580',
  legend:['box','edge'],
  diagram: D => {
    const E = edgeOf(D);
    const rect = (x,y,w,h,s,op,o={}) => `<rect class="grx" x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx||3}" fill="var(--bc)" fill-opacity="${op}" ${D.dat({s,n:s,hot:o.hot})}/>`;
    const line = (x1,y1,x2,y2,s,o={}) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--bc)" stroke-width="${o.w||1.4}"${o.dash?' stroke-dasharray="5 4"':''} ${D.dat({s,n:s,hot:o.hot})}/>`;
    const path = (f,n) => 'M'+Array.from({length:n+1},(_,i)=>f(i/n)).map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' L');
    /* perda × margem m ∈ [−3,3]: x 406..640, y 516..376 (0..3,2) */
    const mx = m => 523+m*39, my = l => 516-l/3.2*140;
    /* perda × Δρ ∈ [−6,6] para três β: x 706..926, y 516..376 (0..3,4) */
    const dx = d => 816+d*18.3, dy = l => 516-l/3.4*140;
    return `
    <!-- 0 · RLHF × DPO -->
    ${D.plate({x:16,y:30,w:344,h:262,label:'RLHF CLÁSSICO × DPO',s:0,n:0,hot:[0]})}
    ${D.txt(30,64,'RLHF · 3 estágios',{c:'tmb',a:'start',s:0,n:0,hot:[0]})}
    ${D.box({x:30,y:74,w:70,h:34,t:'SFT',fs:13,s:0,n:0})}${E([[100,91],[118,91]],{s:0,n:0})}
    ${D.box({x:120,y:74,w:104,h:34,t:'reward model',fs:12.5,s:0,n:0,badge:false})}${E([[224,91],[242,91]],{s:0,n:0})}
    ${D.box({x:244,y:74,w:102,h:34,t:'PPO + KL',fs:13,s:0,n:0,badge:false})}
    ${D.txt(188,130,'4 modelos: política, ref., RM e crítico',{c:'t2',s:0,n:0,hot:[0],size:11})}
    ${line(30,150,346,150,0,{w:1})}
    ${D.txt(30,176,'DPO · 1 estágio',{c:'tmb',a:'start',s:0,n:0,hot:[0]})}
    ${D.box({x:30,y:186,w:70,h:34,t:'SFT',fs:13,s:0,n:0,badge:false})}${E([[100,203],[118,203]],{s:0,n:0})}
    ${D.box({x:120,y:186,w:226,h:34,t:'perda de classificação (DPO)',fs:12.5,s:0,n:0,badge:false,c:'dark'})}
    ${D.txt(188,242,'2 modelos: política e referência',{c:'t2',s:0,n:0,hot:[0],size:11})}
    ${D.txt(188,270,'sem reward model e sem PPO',{c:'tmb',s:0,n:0,hot:[0]})}
    <!-- 1 · reparametrização -->
    ${E([[360,150],[376,150]],{s:1,n:1,flow:false})}
    ${D.plate({x:376,y:30,w:320,h:262,label:'REPARAMETRIZAÇÃO',s:1,n:1,hot:[1]})}
    ${D.box({x:392,y:50,w:288,h:42,t:'objetivo RLHF',sub:'max E[r(x,y)] − β·KL(π ‖ π_ref)',fs:13,s:1,n:1})}
    ${E([[536,92],[536,108]],{s:1,n:1})}
    ${D.box({x:392,y:108,w:288,h:42,t:'política ótima (forma fechada)',sub:'π*(y|x) = π_ref(y|x)·e^(r/β) / Z(x)',fs:13,s:1,n:1,badge:false})}
    ${E([[536,150],[536,166]],{s:1,n:1})}
    ${D.box({x:392,y:166,w:288,h:42,t:'inverter para a recompensa',sub:'r(x,y) = β·log π*/π_ref + β·log Z(x)',fs:13,s:1,n:1,badge:false})}
    ${E([[536,208],[536,224]],{s:1,n:1})}
    ${D.box({x:392,y:224,w:288,h:42,t:'Z(x) cancela na diferença',sub:'r_w − r_l = β(ρ_w − ρ_l),  ρ = log π/π_ref',fs:13,s:1,n:1,badge:false,c:'dark'})}
    ${D.txt(536,284,'a política já é o reward model',{c:'t2',s:1,n:1,hot:[1],size:10.5})}
    <!-- 5 · métricas -->
    ${E([[696,150],[712,150]],{s:5,n:5,flow:false})}
    ${D.plate({x:712,y:30,w:232,h:262,label:'MÉTRICAS',s:5,n:5,hot:[5]})}
    ${D.box({x:726,y:50,w:98,h:50,t:'+'+pt(RW),sub:'rewards/chosen',fs:16,s:5,n:5})}
    ${D.box({x:832,y:50,w:98,h:50,t:pt(RL),sub:'rewards/rejected',fs:16,s:5,n:5,badge:false,fs2:10.5,c:'ghost'})}
    ${D.box({x:726,y:108,w:98,h:50,t:pt(M),sub:'margins',fs:16,s:5,n:5,badge:false,c:'dark'})}
    ${D.box({x:832,y:108,w:98,h:50,t:pt(ACC),sub:'accuracies',fs:16,s:5,n:5,badge:false,c:'dark'})}
    ${line(730,216,926,216,5,{w:1})}
    ${MARG.map((v,i)=>rect(736+i*24,v>=0?216-v*34:216,17,Math.max(1,Math.abs(v)*34),5,v>=0?.85:.3,{rx:2})).join('')}
    ${D.txt(828,248,Math.round(ACC*8)+' de 8 pares com margem &gt; 0',{c:'tmb',s:5,n:5,hot:[5]})}
    ${D.txt(828,268,'perto de 100% cedo: overfitting',{c:'t2',s:5,n:5,hot:[5],size:10.5})}
    ${D.txt(828,284,'ou pares triviais',{c:'t2',s:5,n:5,hot:[5],size:10.5})}
    <!-- 2 · log-razões -->
    ${D.plate({x:16,y:314,w:344,h:252,label:'LOG-RAZÕES IMPLÍCITAS',s:2,n:2,hot:[2]})}
    ${D.txt(346,336,'β = '+pt(BETA,1),{c:'tmb',a:'end',s:2,n:2,hot:[2]})}
    ${D.txt(30,360,'sequência',{c:'tm',a:'start',s:2,n:2,hot:[2]})}${D.txt(168,360,'log π_ref',{c:'tm',a:'end',s:2,n:2,hot:[2]})}${D.txt(240,360,'log π_θ',{c:'tm',a:'end',s:2,n:2,hot:[2]})}${D.txt(300,360,'ρ',{c:'tm',a:'end',s:2,n:2,hot:[2]})}${D.txt(348,360,'β·ρ',{c:'tm',a:'end',s:2,n:2,hot:[2]})}
    ${line(28,368,348,368,2,{w:1})}
    ${D.txt(30,392,'chosen y_w',{c:'tmb',a:'start',s:2,n:2,hot:[2]})}${D.txt(168,392,pt(RW0,1),{c:'t2',a:'end',s:2,n:2,hot:[2]})}${D.txt(240,392,pt(PW,1),{c:'t2',a:'end',s:2,n:2,hot:[2]})}${D.txt(300,392,'+'+pt(RHOW,1),{c:'tmb',a:'end',s:2,n:2,hot:[2]})}${D.txt(348,392,'+'+pt(RW),{c:'tmb',a:'end',s:2,n:2,hot:[2]})}
    ${D.txt(30,420,'rejected y_l',{c:'tmb',a:'start',s:2,n:2,hot:[2]})}${D.txt(168,420,pt(RL0,1),{c:'t2',a:'end',s:2,n:2,hot:[2]})}${D.txt(240,420,pt(PL,1),{c:'t2',a:'end',s:2,n:2,hot:[2]})}${D.txt(300,420,pt(RHOL,1),{c:'tmb',a:'end',s:2,n:2,hot:[2]})}${D.txt(348,420,pt(RL),{c:'tmb',a:'end',s:2,n:2,hot:[2]})}
    ${line(28,432,348,432,2,{w:1})}
    ${D.txt(30,452,'diferença',{c:'tmb',a:'start',s:2,n:2,hot:[2]})}${D.txt(300,452,pt(DRHO,1),{c:'tmb',a:'end',s:2,n:2,hot:[2]})}${D.txt(348,452,pt(M),{c:'tmb',a:'end',s:2,n:2,hot:[2]})}
    ${line(188,468,188,512,2,{w:1.2})}
    ${D.txt(30,486,'y_w',{c:'t2',a:'start',s:2,n:2,hot:[2]})}${rect(188,476,RHOW*20,14,2,.9)}${D.txt(188+RHOW*20+6,487,'+'+pt(RHOW,1),{c:'t2',a:'start',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(30,508,'y_l',{c:'t2',a:'start',s:2,n:2,hot:[2]})}${rect(188+RHOL*20,498,-RHOL*20,14,2,.35)}${D.txt(188+RHOL*20-6,509,pt(RHOL,1),{c:'t2',a:'end',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(188,540,'a política sobe a chosen e desce a rejected',{c:'t2',s:2,n:2,hot:[2]})}
    ${D.txt(188,558,'ρ = log π_θ(y|x) − log π_ref(y|x)',{c:'tmb',s:2,n:2,hot:[2],size:11})}
    <!-- 3 · perda -->
    ${D.plate({x:376,y:314,w:284,h:252,label:'PERDA DPO',s:3,n:3,hot:[3]})}
    ${D.txt(518,348,'L(m) = −ln σ(m),  m = β·Δρ',{c:'tmb',s:3,n:3,hot:[3]})}
    ${line(406,516,640,516,3)}${line(406,372,406,516,3)}
    ${D.curve(path(f=>[mx(-3+6*f),my(lg(-3+6*f))],60),{col:'var(--bc)',s:3,n:3,w:3})}
    ${line(mx(M),my(LOSS),mx(M),516,3,{dash:true,w:1.2})}
    <circle cx="${mx(0).toFixed(1)}" cy="${my(lg(0)).toFixed(1)}" r="4.5" fill="var(--bc)" fill-opacity=".45" ${D.dat({s:3,n:3})}/>
    <circle cx="${mx(M).toFixed(1)}" cy="${my(LOSS).toFixed(1)}" r="5.5" fill="var(--bc)" ${D.dat({s:3,n:3})}/>
    ${D.txt(mx(0)-8,my(lg(0))-8,'início 0,69',{c:'t2',a:'end',s:3,n:3,hot:[3],size:10.5})}
    ${D.txt(mx(M)+10,my(LOSS)-12,'agora '+pt(LOSS),{c:'tmb',a:'start',s:3,n:3,hot:[3]})}
    ${[-3,0,3].map(m=>D.txt(mx(m),530,m<0?'−'+(-m):String(m),{c:'t2',s:3,n:3,hot:[3],size:10.5})).join('')}
    ${D.txt(518,550,'L = −ln σ('+pt(M)+') = '+pt(LOSS),{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.txt(518,565,'peso do gradiente σ(−m) = '+pt(GW),{c:'t2',s:3,n:3,hot:[3],size:10.5})}
    <!-- 4 · efeito de beta -->
    ${D.plate({x:676,y:314,w:268,h:252,label:'EFEITO DE β',s:4,n:4,hot:[4]})}
    ${D.txt(810,348,'perda × Δρ = ρ_w − ρ_l (nats)',{c:'t2',s:4,n:4,hot:[4]})}
    ${line(706,516,926,516,4)}${line(816,372,816,516,4,{w:1})}
    ${[2,1,0].map(i=>D.curve(path(f=>[dx(-6+12*f),dy(lg(BETAS[i]*(-6+12*f)))],60),{col:'var(--bc)',s:4,n:4,w:i===1?3:1.8,op:i===1?1:.75,c:i===2?'dash':''})).join('')}
    ${[-6,0,6].map(d=>D.txt(dx(d),530,d<0?'−'+(-d):String(d),{c:'t2',s:4,n:4,hot:[4],size:10.5})).join('')}
    ${BETAS.map((b,i)=>D.txt(926,384+i*17,'β = '+String(b).replace('.',',')+['  (fina)','  (grossa)','  (pontilhada)'][i],{c:i===1?'tmb':'t2',a:'end',s:4,n:4,hot:[4],size:11})).join('')}
    ${D.txt(810,548,'β alto: conservador (perto da referência)',{c:'t2',s:4,n:4,hot:[4],size:10.5})}
    ${D.txt(810,563,'β baixo: agressivo, pode perder fluência',{c:'t2',s:4,n:4,hot:[4],size:10.5})}
    `;
  },
  steps:[
    {t:'RLHF × DPO', d:'3 estágios → 1', cap:'O RLHF clássico treina um reward model e depois otimiza a política com PPO, mantendo-a perto da referência por uma penalidade KL. O <b>DPO</b> resolve o mesmo problema com uma só perda e 2 modelos.',
      sym:[['\\pi_{\\text{ref}}','modelo SFT congelado'],['\\beta','força da restrição KL']]},
    {t:'Reparametrização', d:'$r=\\beta\\log\\tfrac{\\pi}{\\pi_{\\text{ref}}}$', cap:'A política ótima do RLHF com KL tem <b>forma fechada</b>, e invertê-la dá a recompensa em função da política. O termo Z(x) cancela na diferença entre chosen e rejected: a política vira o reward model.',
      sym:[['Z(x)','normalizador, cancela no par'],['\\rho','log-razão π_θ sobre π_ref']]},
    {t:'Log-razões', d:'$\\rho=\\log\\pi_\\theta/\\pi_{\\text{ref}}$', cap:'Para cada par, mede-se quanto a política já se afastou da referência em cada resposta. Aqui a chosen sobe de −42,0 para −39,5 (ρ = +2,5) e a rejected cai de −38,0 para −41,0 (ρ = −3,0).',
      ex:'\\Delta\\rho=2{,}5-(-3{,}0)=5{,}5'},
    {t:'Perda DPO', d:'$-\\ln\\sigma(\\beta\\Delta\\rho)$', cap:'A <b>perda</b> é uma classificação binária: −ln σ(β·Δρ). Com β = 0,1 a margem é 0,55 e a perda cai de ln 2 = 0,69 (política igual à referência) para 0,46; o gradiente pesa σ(−m) = 0,37.',
      ex:'-\\ln\\sigma(0{,}55)=0{,}46'},
    {t:'O papel de β', d:'$\\beta$ baixo × alto', cap:'O <b>β</b> controla o quanto a política pode se afastar da referência. β alto satura a perda cedo e mantém o modelo conservador; β baixo permite mudanças agressivas, com risco de perder fluência.',
      ex:'\\beta=0{,}5:\\ -\\ln\\sigma(2{,}75)=0{,}06'},
    {t:'Métricas', d:'rewards, margins, acc.', cap:'Acompanhe <i>rewards/chosen</i> (+0,25), <i>rewards/rejected</i> (−0,30), <i>margins</i> (0,55) e <i>accuracies</i> (fração de pares com margem positiva: 6 de 8). Accuracy perto de 100% cedo indica overfitting.',
      ex:'\\text{acc}=\\tfrac{6}{8}=0{,}75', ms:5200}
  ],
  fm:[
    {n:0, tex:'\\max_\\pi\\ \\mathbb{E}[r(x,y)]-\\beta\\,\\mathrm{KL}\\big[\\pi\\,\\|\\,\\pi_{\\text{ref}}\\big]', lbl:'objetivo do RLHF (restrição KL)'},
    {n:1, tex:'r(x,y)=\\beta\\log\\tfrac{\\pi^*(y|x)}{\\pi_{\\text{ref}}(y|x)}+\\beta\\log Z(x)', lbl:'recompensa implícita da política ótima'},
    {n:2, tex:'\\rho(y)=\\log\\pi_\\theta(y|x)-\\log\\pi_{\\text{ref}}(y|x)', lbl:'log-razão em relação à referência'},
    {n:3, tex:'\\mathcal{L}_{\\text{DPO}}=-\\log\\sigma\\big(\\beta\\rho_w-\\beta\\rho_l\\big)', lbl:'perda DPO por par (média sobre o dataset)'},
    {n:4, tex:'\\nabla\\mathcal{L}\\propto-\\beta\\,\\sigma(-\\beta\\,\\Delta\\rho)', lbl:'peso do gradiente: pares errados pesam mais'},
    {n:5, tex:'\\text{acc}=\\tfrac1N\\sum_i\\mathbb{1}\\big[\\hat r_w^{(i)}>\\hat r_l^{(i)}\\big]', lbl:'accuracies: fração de pares ordenados certo'}
  ],
  charts:[
    {name:'Perda × margem e β', prov:'calc', note:'−ln σ(β·Δρ) para Δρ de −10 a 10 nats. Com β maior a perda satura mais cedo; no exemplo (Δρ = 5,5), β = 0,05, 0,1 e 0,5 dão 0,57, 0,46 e 0,06.',
      fn: api => { const ds = Array.from({length:81},(_,i)=>-10+i*.25);
        return DL.C.lines({xmin:-10, xmax:10, ymin:0, ymax:5.2, xl:'Δρ = ρ_w − ρ_l (nats)', yl:'perda DPO', xt:[-10,-5,0,5,10], yt:[0,1,2,3,4,5], xf:v=>String(v).replace('-','−'), yf:v=>String(v), tf:v=>api.nf(v,3),
          series:BETAS.map((b,i)=>({name:'β = '+String(b).replace('.',','), pts:ds.map(d=>[d,lg(b*d)]), col:DL.SER[[2,0,1][i]], w:i===1?3:2})),
          marks:[{x:DRHO, label:'exemplo Δρ = 5,5'}]})(api); }},
    {name:'Peso do gradiente', prov:'calc', note:'σ(−β·Δρ): quanto cada par ainda empurra o modelo. Pares já ordenados com folga (Δρ grande) quase não contribuem; os errados, sim. No exemplo, β = 0,1 dá 0,37.',
      fn: api => { const ds = Array.from({length:81},(_,i)=>-10+i*.25);
        return DL.C.lines({xmin:-10, xmax:10, ymin:0, ymax:1, xl:'Δρ = ρ_w − ρ_l (nats)', yl:'σ(−β·Δρ)', xt:[-10,-5,0,5,10], yt:[0,.25,.5,.75,1], xf:v=>String(v).replace('-','−'), yf:v=>String(v).replace('.',','), tf:v=>api.nf(v,3),
          series:BETAS.map((b,i)=>({name:'β = '+String(b).replace('.',','), pts:ds.map(d=>[d,sg(-b*d)]), col:DL.SER[[2,0,1][i]], w:i===1?3:2})),
          marks:[{x:DRHO, label:'exemplo Δρ = 5,5'}]})(api); }}
  ],
  cards:{
    oque:'Treinar preferências com uma perda de classificação: a própria política, comparada à referência congelada, funciona como reward model implícito. Sem reward model e sem PPO.',
    intuicao:'Em vez de montar um juiz e depois treinar o aluno contra ele, o aluno aprende direto dos pares: sobe a resposta boa, desce a ruim e uma coleira (β) o impede de se afastar demais.',
    quando:'Depois de um bom SFT, com pares de preferência filtrados e poucas épocas; lr bem menor que no SFT (5e-7 a 5e-6) e β entre 0,1 e 0,5.',
    limite:'Accuracy de preferência ~100% muito cedo indica overfitting ou pares triviais; viés de comprimento nos pares vira verbosidade.',
    custo:'Dois modelos na memória (política e referência) e sequências chosen e rejected por exemplo; bem menos pesado que o PPO, que exige quatro.'
  },
  refs:[
    {k:'paper', t:'Rafailov, R. et al. (2023). Direct Preference Optimization: Your Language Model Is Secretly a Reward Model. NeurIPS 2023. arXiv:2305.18290.', u:'https://arxiv.org/abs/2305.18290'},
    {k:'paper', t:'Schulman, J. et al. (2017). Proximal Policy Optimization Algorithms. arXiv:1707.06347.', u:'https://arxiv.org/abs/1707.06347'},
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'},
    {k:'soft', t:'Hugging Face. TRL: DPOTrainer.', u:'https://huggingface.co/docs/trl/dpo_trainer'}
  ],
  books:[]
});
})();
