/* FTI Pipelines — Iusztin & Labonne (2024), LLM Engineer's Handbook, cap. 1 (Figura 1.5: Feature, Training e Inference
   desacoplados por Feature Store e Model Registry). A separação em três pipelines vem de Jim Dowling (Hopsworks, 2021).
   Fórmulas: join ponto-no-tempo (point-in-time correctness), versionamento por hash, regra de promoção, soma de latências
   e lei de Little (N = λW). Todos os NÚMEROS do exemplo são ILUSTRATIVOS e vêm das constantes abaixo.
   Gráficos: CALC (frescor e custo, aritmética exata das fórmulas) e SIM (latência, 20.000 requisições, rng semeado). */
(function(){
const U = DL.util, nf = U.nf;
/* ---------- exemplo ---------- */
const RAW = [['u1','09:02','Medium'],['u1','09:40','GitHub'],['u2','10:15','LinkedIn'],['u2','11:30','Medium']];
const OFF = [['u1','09:02',812,.62],['u1','09:40',640,.55],['u2','10:15',455,.71],['u2','11:30',930,.48]];
const LABEL_T = '10:30';
const FEAT = {T:1, dur:10, vcpu:4, price:.17};          // feature pipeline: período (h), duração (min), vCPUs, U$/vCPU·h
const TRAIN = {gpuh:8, price:2.0, runs:4, ep:3};        // treino: GPU·h por rodada, U$/GPU·h, rodadas/mês, épocas
const INF = {lam:6, W:.2, u:.6, price:1.2, hmes:730};   // inferência: req/s, tempo por req (s), utilização alvo, U$/h, h/mês
const LAT = {fs:4, model:180, net:12};                  // medianas (ms)
const REG = [{v:'v1',s:.71,st:'arquivada'},{v:'v2',s:.78,st:'produção'},{v:'v3',s:.76,st:'rejeitada'}];
const SMIN = .75;
const costFeat = (730 / FEAT.T) * FEAT.vcpu * FEAT.price * FEAT.dur / 60;
const costTrain = TRAIN.gpuh * TRAIN.price * TRAIN.runs;
const NREP = Math.ceil(INF.lam * INF.W / INF.u);
const costInf = NREP * INF.price * INF.hmes;
const tot = LAT.fs + LAT.model + LAT.net;
const NCONC = INF.lam * INF.W;
/* ---------- simulação de latência ---------- */
const SIM = (function(){
  const r = U.rng(7731), g = () => U.gauss(r), N = 20000, ln = (med, sg) => med * Math.exp(sg * g());
  const a = [], b = [];
  for (let i = 0; i < N; i++){
    const m = ln(LAT.model, .25), n = ln(LAT.net, .4);
    a.push(ln(LAT.fs, .35) + m + n);       // com feature store online
    b.push(ln(120, .5) + m + n);            // recalculando as features na hora (sem store)
  }
  a.sort((x, y) => x - y); b.sort((x, y) => x - y);
  const q = (arr, p) => arr[Math.min(N - 1, Math.floor(p * N))];
  const cdf = arr => { const out = []; for (let ms = 100; ms <= 500; ms += 10){ let lo = 0, hi = N; while (lo < hi){ const mid = (lo + hi) >> 1; if (arr[mid] <= ms) lo = mid + 1; else hi = mid; } out.push([ms, 100 * lo / N]); } return out; };
  return {cdfA:cdf(a), cdfB:cdf(b), p50A:q(a,.5), p95A:q(a,.95), p99A:q(a,.99), p50B:q(b,.5), p95B:q(b,.95), p99B:q(b,.99)};
})();
const tw = s => Math.round(7.1 * s.length + 22);

DL.model({
  id:'fti', name:'FTI Pipelines', full:'Feature, Training e Inference: três pipelines desacoplados por Feature Store e Model Registry',
  year:2024, authors:'Paul Iusztin & Maxime Labonne', venue:"LLM Engineer's Handbook, cap. 1 (Packt)",
  tipo:'livro', apps:['dados','treino','serving'],
  summary:`Em vez de um pipeline monolítico, o sistema de ML é dividido em três: o feature pipeline transforma dados brutos em features, o training pipeline consome features e produz modelos versionados, e o inference pipeline junta features online e o modelo aprovado. Feature Store e Model Registry são os contratos entre eles. No exemplo, o custo mensal é de U$ ${nf(costFeat,0)} (features), U$ ${nf(costTrain,0)} (treino) e U$ ${nf(costInf,0)} (inferência 24/7).`,
  diaTitle:'dados brutos → feature pipeline → feature store → training pipeline → model registry → inference pipeline → predição',
  vb:'0 0 960 560',
  legend:['box','edge'],
  diagram: D => {
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'start',s:n,n,hot:[n],size:11},o||{}));
    const Bd = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const ln = (x1,y1,x2,y2,n,o={})=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.col||'#9aa7b5'}" stroke-width="${o.w||1}"${o.dash?` stroke-dasharray="${o.dash}"`:''} ${D.dat({s:n,n,hot:o.hot||[]})}/>`;
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||'var(--bc)'}" fill-opacity="${op||.85}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const chip = (x,y,w,t,n,o={})=>`<g ${D.dat({s:n,n,hot:o.hot||[n]})}><rect x="${x}" y="${y}" width="${w}" height="18" rx="9" fill="${o.fill||'#fff'}" stroke="var(--bc)" stroke-width="1.1"/><text class="tm" x="${x+w/2}" y="${y+12.5}" text-anchor="middle" style="font-size:10px">${t}</text></g>`;
    let g = '';
    /* 1 · dados brutos */
    g += D.plate({x:18,y:18,w:196,h:250,label:'DADOS BRUTOS',tw:tw('DADOS BRUTOS'),s:0,n:0,hot:[0]});
    g += T(32,50,'entidade',0,{c:'tmb',size:10}) + T(88,50,'ts',0,{c:'tmb',size:10}) + T(132,50,'fonte',0,{c:'tmb',size:10});
    RAW.forEach((r,i)=>{ const y = 60 + i * 24;
      g += rc(26,y,180,20,0,'var(--bc)',.10);
      g += T(32,y+14,r[0],0,{size:10.5}) + T(88,y+14,r[1],0,{size:10.5}) + T(132,y+14,r[2],0,{size:10.5}); });
    g += T(32,176,'registros imutáveis',0,{c:'t2',size:10}) + T(32,192,'chave = (entidade, timestamp)',0,{c:'t2',size:10});
    g += T(32,222,'append-only: o passado não muda,',0,{c:'t2',size:10}) + T(32,238,'só chegam registros novos',0,{c:'t2',size:10});
    g += Bd(18,18,0);
    /* 2 · feature pipeline */
    g += D.plate({x:232,y:18,w:236,h:250,label:'FEATURE PIPELINE',tw:tw('FEATURE PIPELINE'),s:1,n:1,hot:[1]});
    ['extrair e limpar','calcular x = φ(registro)','validar schema e nulos'].forEach((t,i)=>{ g += D.box({x:248,y:44+i*52,w:204,h:36,t,s:1,n:1,badge:false,fs:11.5}); if (i < 2) g += D.edge([[350,80+i*52],[350,96+i*52]],{s:1,n:1,flow:false}); });
    g += T(248,214,'uma só φ para treino e serving:',1,{c:'t1',size:10.5}) + T(248,230,'sem training-serving skew',1,{c:'t1',size:10.5});
    g += T(248,250,'custo: '+FEAT.vcpu+' vCPU · '+FEAT.dur+' min · a cada '+FEAT.T+' h',1,{c:'t2',size:10});
    g += D.edge([[214,143],[232,143]],{s:1,n:1});
    g += Bd(232,18,1);
    /* 3 · feature store */
    g += D.plate({x:486,y:18,w:456,h:250,label:'FEATURE STORE',tw:tw('FEATURE STORE'),s:2,n:2,hot:[2]});
    g += T(500,48,'OFFLINE · histórico',2,{c:'tmb',size:10.5});
    g += T(500,66,'ent',2,{c:'tmb',size:10}) + T(528,66,'ts',2,{c:'tmb',size:10}) + T(576,66,'comp.',2,{c:'tmb',size:10}) + T(626,66,'tom',2,{c:'tmb',size:10});
    OFF.forEach((r,i)=>{ const y = 72 + i * 22, fut = i === 3, hit = i === 2;
      if (hit) g += rc(494,y,196,19,2,'var(--bc)',.16);
      g += T(500,y+14,r[0],2,{size:10.5,c:fut?'t2':'tm'}) + T(528,y+14,r[1],2,{size:10.5,c:fut?'t2':'tm'}) + T(576,y+14,String(r[2]),2,{size:10.5,c:fut?'t2':'tm'}) + T(626,y+14,nf(r[3],2),2,{size:10.5,c:fut?'t2':'tm'});
      if (fut) g += ln(496,y+10,688,y+10,2,{col:'#c2416b',dash:'4 3'}); });
    g += T(500,176,'label de u2 em '+LABEL_T+' usa a linha 10:15;',2,{c:'t1',size:10}) + T(500,190,'a de 11:30 é futuro (vazamento)',2,{c:'t1',size:10});
    g += ln(706,44,706,206,2,{col:'#c9d1d9'});
    g += T(722,48,'ONLINE · último valor',2,{c:'tmb',size:10.5});
    g += T(722,66,'chave',2,{c:'tmb',size:10}) + T(776,66,'x (comp., tom)',2,{c:'tmb',size:10});
    [['u1',640,.55],['u2',930,.48]].forEach((r,i)=>{ const y = 72 + i * 22;
      g += rc(714,y,216,19,2,'var(--bc)',.10);
      g += T(722,y+14,r[0],2,{size:10.5}) + T(776,y+14,'('+r[1]+'; '+nf(r[2],2)+')',2,{size:10.5}); });
    g += T(722,134,'get(chave) ≈ '+LAT.fs+' ms · key-value',2,{c:'t2',size:10});
    g += T(722,150,'só a versão mais recente',2,{c:'t2',size:10});
    ['v1','v2','v3'].forEach((v,i)=>{ g += chip(500+i*70,212,62,'schema '+v,2,{fill:i===2?'#eaf1fb':'#fff'}); });
    g += T(500,248,'v = hash(código ‖ schema ‖ dados)',2,{c:'t2',size:10});
    g += D.edge([[468,143],[486,143]],{s:2,n:2});
    g += Bd(486,18,2);
    /* 4 · training pipeline */
    g += D.plate({x:18,y:292,w:300,h:250,label:'TRAINING PIPELINE',tw:tw('TRAINING PIPELINE'),s:3,n:3,hot:[3]});
    g += D.box({x:34,y:318,w:268,h:36,t:'lê x e y (offline, ponto-no-tempo)',sub:'snapshot versionado do dataset',s:3,n:3,badge:false,fs:11.5,fs2:9.5});
    g += D.edge([[168,354],[168,368]],{s:3,n:3,flow:false});
    g += D.box({x:34,y:368,w:268,h:36,t:'treinar θ  ('+TRAIN.ep+' épocas)',sub:TRAIN.gpuh+' GPU·h · U$ '+nf(TRAIN.gpuh*TRAIN.price,0)+' por rodada',s:3,n:3,badge:false,fs:11.5,fs2:9.5});
    const L0 = e => .9 * Math.exp(-e / 1.1) + .35, X0 = 44, Y0 = 500, WW = 120, HH = 60;
    let pts = ''; for (let i = 0; i <= 12; i++){ const e = i / 12 * TRAIN.ep; pts += (i ? ' L' : 'M') + nf(X0 + WW * e / TRAIN.ep, 1).replace(',','.') + ' ' + nf(Y0 - HH * (L0(e) - .3) / .95, 1).replace(',','.'); }
    g += ln(X0,Y0,X0+WW+6,Y0,3,{col:'#9aa7b5'}) + ln(X0,Y0,X0,Y0-HH-6,3,{col:'#9aa7b5'});
    g += D.curve(pts,{s:3,n:3,w:2.2});
    g += T(44,520,'época →',3,{c:'t2',size:10}) + T(40,424,'perda',3,{c:'t2',size:10});
    g += T(184,452,'saída:',3,{c:'tmb',size:10.5}) + T(184,468,'pesos θ (artefato)',3,{c:'t1',size:10.5}) + T(184,484,'métricas e curvas',3,{c:'t1',size:10.5}) + T(184,500,'ref. da versão das',3,{c:'t1',size:10.5}) + T(184,516,'features usadas',3,{c:'t1',size:10.5});
    g += D.edge([[600,268],[600,280],[168,280],[168,292]],{s:3,n:3});
    g += Bd(18,292,3);
    /* 5 · model registry */
    g += D.plate({x:336,y:292,w:300,h:250,label:'MODEL REGISTRY',tw:tw('MODEL REGISTRY'),s:4,n:4,hot:[4]});
    g += T(350,328,'versão',4,{c:'tmb',size:10}) + T(412,328,'score',4,{c:'tmb',size:10}) + T(470,328,'estágio',4,{c:'tmb',size:10});
    REG.forEach((r,i)=>{ const y = 336 + i * 26, prod = r.st === 'produção';
      g += rc(344,y,284,22,4,'var(--bc)',prod?.2:.07);
      g += T(350,y+15,r.v,4,{c:prod?'tmb':'tm',size:10.5}) + T(412,y+15,nf(r.s,2),4,{size:10.5}) + T(470,y+15,r.st,4,{c:prod?'tmb':'t2',size:10.5}); });
    g += ln(344,438,628,438,4,{col:'#5f6b78',dash:'3 3'});
    g += T(350,432,'limiar mínimo '+nf(SMIN,2),4,{c:'t2',size:9.5});
    g += T(350,456,'v3 ('+nf(REG[2].s,2)+') passa o mínimo, mas não bate v2 ('+nf(REG[1].s,2)+')',4,{c:'t1',size:10});
    g += T(350,478,'linhagem: θ + versão das features',4,{c:'t2',size:10}) + T(350,494,'+ commit do código + hash dos dados',4,{c:'t2',size:10});
    g += T(350,516,'rollback = apontar para outra versão',4,{c:'t2',size:10});
    g += D.edge([[318,417],[336,417]],{s:4,n:4});
    g += Bd(336,292,4);
    /* 6 · inference pipeline */
    g += D.plate({x:654,y:292,w:288,h:250,label:'INFERENCE PIPELINE',tw:tw('INFERENCE PIPELINE'),s:5,n:5,hot:[5,6]});
    g += D.box({x:672,y:314,w:252,h:32,t:'features online',sub:'get(chave) ≈ '+LAT.fs+' ms',s:5,n:5,badge:false,fs:11.5,fs2:9.5});
    g += D.edge([[798,346],[798,356]],{s:5,n:5,flow:false});
    g += D.box({x:672,y:356,w:252,h:32,t:'modelo v2 do registry',sub:'carregado uma vez por réplica',s:5,n:5,badge:false,fs:11.5,fs2:9.5});
    g += D.edge([[798,388],[798,398]],{s:5,n:5,flow:false});
    g += D.box({x:672,y:398,w:252,h:32,t:'ŷ = f(x)',sub:'≈ '+LAT.model+' ms',s:5,n:5,badge:false,c:'dark',fs:12.5,fs2:9.5});
    g += D.edge([[798,430],[798,442]],{s:6,n:6,flow:false});
    const sx = 252 / tot; let xx = 672;
    g += T(672,458,'orçamento de latência (mediana)',6,{c:'tmb',size:10});
    [['fs',LAT.fs,.95],['mod',LAT.model,.5],['rede',LAT.net,.8]].forEach(([k,v,o])=>{ const w = Math.max(3,v*sx); g += rc(xx,466,w,14,6,'var(--bc)',o); xx += w; });
    g += T(672,498,'store '+LAT.fs+' + modelo '+LAT.model+' + rede '+LAT.net+' = '+tot+' ms',6,{c:'t1',size:10});
    g += T(672,514,'N = λW = '+INF.lam+' × '+nf(INF.W,1)+' = '+nf(NCONC,1)+' → '+NREP+' réplicas (u = '+nf(INF.u,1)+')',6,{c:'t1',size:10});
    g += T(672,530,'U$ '+nf(costInf,0)+'/mês · sempre ligado',6,{c:'t2',size:10});
    g += D.edge([[636,417],[654,417]],{s:5,n:5});
    g += D.edge([[836,268],[836,292]],{s:5,n:5});
    g += Bd(654,292,5);
    return g;
  },
  steps:[
    {t:'Dados brutos', d:'$\\mathcal{D}=\\{(e_i,\\tau_i,r_i)\\}$', cap:`Todo sistema de ML começa com registros que carregam uma <b>entidade</b> e um <b>timestamp</b>. Eles são imutáveis (append-only): o passado não se reescreve, só se acrescenta. Essa chave (entidade, tempo) é o que permitirá, adiante, reconstruir o que se sabia em cada instante.`,
      sym:[['e_i','entidade (usuário, documento)'],['\\tau_i','instante em que o registro foi gerado'],['r_i','conteúdo bruto']]},
    {t:'Feature pipeline', d:'$x_i=\\phi(r_i)$', cap:`O <b>feature pipeline</b> extrai, limpa, calcula e valida. Ele é o único dono da função φ: treino e serving leem o que ele publica e nunca reimplementam a transformação, o que elimina o <b>training-serving skew</b>. Roda em lote (aqui, a cada ${FEAT.T} h, ${FEAT.dur} min em ${FEAT.vcpu} vCPUs) e pode usar outra tecnologia que os demais pipelines.`,
      sym:[['\\phi','transformação de features, única'],['x_i','vetor de features']], ex:`C_{feat}=\\tfrac{730}{${FEAT.T}}\\cdot${FEAT.vcpu}\\cdot${nf(FEAT.price,2).replace(',','{,}')}\\cdot\\tfrac{${FEAT.dur}}{60}\\approx${nf(costFeat,0)}\\ \\mathrm{U\\$/mes}`},
    {t:'Feature store', d:'$x=F(e,\\max\\{\\tau\\le t\\})$', cap:`A <b>feature store</b> tem duas faces. A <b>offline</b> guarda o histórico e responde a joins <b>ponto-no-tempo</b>: o label de u2 às ${LABEL_T} só pode ver a linha das 10:15, nunca a das 11:30, senão há vazamento do futuro. A <b>online</b> guarda só o último valor por chave, lido em ~${LAT.fs} ms. Cada alteração de código, schema ou dados gera uma <b>versão</b> por hash.`,
      sym:[['F(e,\\tau)','features da entidade e no instante τ'],['t','instante do label'],['v','versão (hash)']], ex:`\\max\\{\\tau\\le ${LABEL_T}\\}=10{:}15\\ \\Rightarrow\\ x=(${OFF[2][2]};\\,${nf(OFF[2][3],2).replace(',','{,}')})`},
    {t:'Training pipeline', d:'$\\theta^\\star=\\arg\\min_\\theta \\tfrac1N\\sum \\ell$', cap:`O <b>training pipeline</b> lê da feature store um snapshot versionado, treina e devolve um artefato: pesos, métricas e a referência exata às features usadas. Ele não calcula features por conta própria. Roda sob demanda (${TRAIN.runs} vezes por mês no exemplo), em GPU, e cada rodada custa ${TRAIN.gpuh} GPU·h.`,
      sym:[['\\theta','parâmetros do modelo'],['\\ell','perda por exemplo'],['N','tamanho do dataset']], ex:`C_{treino}=${TRAIN.gpuh}\\cdot${nf(TRAIN.price,1).replace(',','{,}')}\\cdot${TRAIN.runs}=${nf(costTrain,0)}\\ \\mathrm{U\\$/mes}`},
    {t:'Model registry', d:'$s_v\\ge\\max(s_{prod},s_{min})$', cap:`O <b>model registry</b> transforma um arquivo solto em uma versão governada: ela guarda o score, o estágio e a <b>linhagem</b> (qual código, quais features, quais dados). A regra de promoção compara o candidato com o modelo em produção e com um limiar mínimo. A v3 (${nf(REG[2].s,2)}) passa do mínimo (${nf(SMIN,2)}), mas não supera a v2 (${nf(REG[1].s,2)}), então é rejeitada. Voltar atrás é só apontar para outra versão.`,
      sym:[['s_v','score da versão v em dados de validação'],['s_{min}','limiar mínimo aceitável'],['s_{prod}','score da versão em produção']], ex:`s_{v3}=${nf(REG[2].s,2).replace(',','{,}')}<s_{v2}=${nf(REG[1].s,2).replace(',','{,}')}\\Rightarrow\\ \\text{rejeitar}`},
    {t:'Inference pipeline', d:'$\\hat y=f_{\\theta_v}(x_e)$', cap:`O <b>inference pipeline</b> junta os dois contratos: pede as features online da entidade à feature store e carrega a versão aprovada do registry. Como o código de features é o mesmo, o serving vê exatamente o que o treino viu. A latência é a soma de store, modelo e rede, e a concorrência média segue a <b>lei de Little</b>.`,
      sym:[['\\hat y','predição'],['\\lambda','requisições por segundo'],['W','tempo médio por requisição']], ex:`N=\\lambda W=${INF.lam}\\cdot${nf(INF.W,1).replace(',','{,}')}=${nf(NCONC,1).replace(',','{,}')}\\ \\Rightarrow\\ \\lceil N/u\\rceil=${NREP}\\ \\text{replicas}`},
    {t:'Latência e custo', d:'$L=L_{fs}+L_{mod}+L_{rede}$', cap:`Como a inferência atende a usuários, o que importa é a cauda. A mediana soma ${tot} ms, mas na simulação o <b>P95</b> é ${nf(SIM.p95A,0)} ms e o <b>P99</b> ${nf(SIM.p99A,0)} ms. O custo também é assimétrico: o feature pipeline em lote e o treino sob demanda custam U$ ${nf(costFeat+costTrain,0)} por mês juntos, e as ${NREP} réplicas da inferência, sempre ligadas, custam U$ ${nf(costInf,0)}. Daí a regra prática: otimize primeiro o pipeline que roda 24/7.`,
      sym:[['L_{fs}','leitura da feature store online'],['L_{mod}','execução do modelo'],['u','utilização alvo por réplica']], ex:`C_{inf}=${NREP}\\cdot${nf(INF.price,1).replace(',','{,}')}\\cdot${INF.hmes}=${nf(costInf,0)}\\ \\mathrm{U\\$/mes}`, ms:5200}
  ],
  fm:[
    {n:0, tex:'\\mathcal{D}=\\{(e_i,\\tau_i,r_i)\\}_{i=1}^{N},\\quad \\tau_i\\ \\text{crescente (append-only)}', lbl:'registros brutos com entidade e tempo'},
    {n:1, tex:'x_i=\\phi(r_i),\\qquad \\phi_{treino}\\equiv\\phi_{serving}\\ \\Rightarrow\\ \\mathrm{skew}=0', lbl:'uma única transformação de features'},
    {n:2, tex:'x_i=F\\big(e_i,\\ \\max\\{\\tau\\in\\mathcal{T}_{e_i}:\\ \\tau\\le t_i\\}\\big)', lbl:'join ponto-no-tempo (sem vazamento)'},
    {n:2, tex:'v=\\mathrm{hash}\\big(\\text{código}\\,\\|\\,\\text{schema}\\,\\|\\,\\text{dados}\\big)', lbl:'versão das features', hot:[2,3,4]},
    {n:3, tex:'\\theta^\\star=\\arg\\min_{\\theta}\\ \\frac1N\\sum_{i=1}^{N}\\ell\\big(f_\\theta(x_i),\\,y_i\\big)', lbl:'treino sobre o snapshot'},
    {n:4, tex:'\\text{promover}(m_v)\\iff s_v\\ge\\max\\big(s_{prod},\\,s_{min}\\big),\\quad m_v=(\\theta,\\,v_{feat},\\,\\text{commit})', lbl:'regra de promoção e linhagem'},
    {n:5, tex:'\\hat y=f_{\\theta_v}\\big(x_e^{online}\\big),\\qquad L=L_{fs}+L_{mod}+L_{rede}', lbl:'predição e latência'},
    {n:6, tex:'N=\\lambda W,\\quad n_{rep}=\\Big\\lceil\\frac{\\lambda W}{u}\\Big\\rceil,\\quad C_{mes}=\\sum_p n_p\\,h_p\\,\\pi_p', lbl:'lei de Little, réplicas e custo mensal', hot:[5,6]}
  ],
  charts:[
    {name:'Frescor × período', prov:'calc', note:`<b>Cálculo exato</b>. Com feature pipeline em lote de período T e duração d = ${FEAT.dur} min, a idade de uma feature no instante da leitura é uniforme em [0, T] mais d: média T/2 + d e P95 = 0,95·T + d. Com T = ${FEAT.T} h a idade média é ${nf(FEAT.T/2+FEAT.dur/60,2)} h; com T = 24 h chega a ${nf(12+FEAT.dur/60,2)} h. Rodar mais vezes reduz a defasagem, mas o custo cresce com 1/T (aba seguinte).`,
      fn: api => { const Ts = Array.from({length:24},(_,i)=>i+1), d = FEAT.dur / 60;
        return DL.C.lines({series:[
          {name:'idade média', pts:Ts.map(T=>[T, T/2 + d]), col:DL.SER[0], w:2.2},
          {name:'P95', pts:Ts.map(T=>[T, .95*T + d]), col:DL.SER[1], w:2.2}],
          xmin:1, xmax:24, ymin:0, ymax:25, xt:[1,6,12,18,24], xl:'período do feature pipeline T (h)', yl:'idade da feature (h)', xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>nf(v,2)+' h', marks:[{x:FEAT.T, label:'T = '+FEAT.T+' h'}]})(api); }},
    {name:'Custo mensal', prov:'calc', note:`<b>Cálculo exato</b> das fórmulas do passo 7 com as constantes do exemplo (valores ilustrativos, não de um provedor): feature pipeline em lote U$ ${nf(costFeat,0)}, treino U$ ${nf(costTrain,0)} e inferência U$ ${nf(costInf,0)}. A inferência custa ${nf(costInf/(costFeat+costTrain),1)} vezes os outros dois somados, porque é a única que não desliga.`,
      fn: api => DL.C.bars({cats:['Feature (lote)','Training','Inference'], series:[{name:'U$ por mês', vals:[costFeat,costTrain,costInf], col:DL.SER[0]}],
        horiz:true, dec:0, unit:'', catHead:'Pipeline', xl:'U$ por mês', thick:20})(api)},
    {name:'Latência (CDF)', prov:'sim', note:`<b>Simulação</b> com rng semeado: 20.000 requisições, cada componente log-normal em torno da mediana (store ${LAT.fs} ms, modelo ${LAT.model} ms, rede ${LAT.net} ms). Com feature store online: P50 ${nf(SIM.p50A,0)} ms, P95 ${nf(SIM.p95A,0)} ms, P99 ${nf(SIM.p99A,0)} ms. Se as features fossem recalculadas na hora (mediana de 120 ms, hipótese do exemplo), o P95 iria a ${nf(SIM.p95B,0)} ms.`,
      fn: api => DL.C.lines({series:[
        {name:'com feature store online', pts:SIM.cdfA, col:DL.SER[0], w:2.4},
        {name:'recalculando na hora', pts:SIM.cdfB, col:DL.SER[5], w:2.2, dash:[5,4]}],
        xmin:100, xmax:500, ymin:0, ymax:100, xt:[100,200,300,400,500], xl:'latência total (ms)', yl:'% das requisições', xf:v=>nf(v,0), yf:v=>nf(v,0)+'%', tf:v=>nf(v,1)+'%'})(api)}
  ],
  cards:{
    oque:'A arquitetura-mãe do livro: um sistema de ML em três pipelines independentes (feature, training, inference) que só se comunicam por dois contratos, a feature store e o model registry.',
    intuicao:'Cada pipeline muda por um motivo diferente e escala de um jeito diferente: features em lote e CPU, treino em GPU sob demanda, inferência sempre ligada. Separar permite trocar tecnologia, time e frequência de cada um sem quebrar os outros.',
    quando:'Em qualquer sistema de ML que precise de reprodutibilidade, de várias versões de modelo e de treino e serving consistentes. É o esqueleto do LLM Twin: dados do autor, features, fine-tuning e RAG em produção.',
    limite:'Exige disciplina de contratos (schemas, versões) e infraestrutura extra. Para um protótipo único, a feature store e o registry podem ser exagero. O join ponto-no-tempo errado vaza o futuro e infla as métricas.',
    custo:'O custo se concentra no que fica ligado: inferência online e feature store online. Lote e treino são pagos por uso. Reduzir T encurta a defasagem das features e multiplica as execuções do pipeline.'
  },
  refs:[
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook, cap. 1: Understanding the LLM Twin Concept and Architecture. Packt."},
    {k:'read', t:'Dowling, J. (2021). From MLOps to ML Systems with Feature/Training/Inference Pipelines. Hopsworks.', u:'https://www.hopsworks.ai/post/mlops-to-ml-systems-with-fti-pipelines'},
    {k:'paper', t:'Sculley, D. et al. (2015). Hidden Technical Debt in Machine Learning Systems. NeurIPS 2015.', u:'https://papers.nips.cc/paper/2015/hash/86df7dcfd896fcaf2674f757a2463eba-Abstract.html'},
    {k:'soft', t:'Repositório do livro: LLM Engineers Handbook (código do LLM Twin).', u:'https://github.com/PacktPublishing/LLM-Engineers-Handbook'}
  ],
  books:[['llmhb','Cap. 1 — Arquitetura FTI'],['dmls','Features, deploy e monitoramento de ML'],['imlops','Ciclo de vida e governança de modelos']],
  flow:'fti'
});
})();
