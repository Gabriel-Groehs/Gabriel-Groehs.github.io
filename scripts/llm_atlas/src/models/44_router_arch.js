/* Router Architecture — roteamento de requisições entre modelos e workflows. Fórmulas e métricas de RouteLLM (Ong et al., 2024,
   arXiv:2406.18665: roteador estima a chance de o modelo forte vencer o fraco e envia ao forte se o score passa do limiar;
   métricas de fração de chamadas ao modelo forte e Performance Gap Recovered, PGR) e de FrugalGPT (Chen, Zaharia & Zou, 2023,
   arXiv:2305.05176: cascata de modelos com função de pontuação g(q, a) e limiar de aceitação). A fronteira de Pareto é a
   do conjunto de pontos (custo, acurácia) não dominados. SIMULAÇÃO com rng semeado: dificuldade latente d ~ N(0,1);
   acerto do modelo m se u < σ(a_m − b·d), com u ~ U(0,1) comum aos modelos; roteador observa r = d + σ_r·ε. Preços, acurácias e ruídos são ILUSTRATIVOS e todos
   os números do texto saem das constantes e da simulação abaixo. */
(function(){
const U = DL.util, nf = U.nf;
const tx = (v, d = 2) => nf(v, d).replace(/\./g, '\\,').replace(',', '{,}').replace('−', '-');
const sig = z => 1 / (1 + Math.exp(-z));
/* ---------- modelos ---------- */
const MOD = [['fraco', .3, .0003], ['médio', 1.3, .002], ['forte', 2.6, .01]], BSL = 3, N = 6000;
const ROUT = [['heurística de regras', 1.4, 0], ['embedding + kNN', 1.0, .00001], ['classificador treinado', .6, .00003], ['LLM-juiz', .4, .0008]];
const INTENT = [['Q&A', .62], ['pesquisa', .21], ['código', .09], ['ação', .08]], DHAT = .71, RISK = .18, NRT = 20, NALLOW = 17, NTOKQ = 14;
const SIGG = .12, F0 = .4, TAU0 = .6, TAUC = .6, PCONF = .78;
const rg = U.rng(44), gs = () => U.gauss(rg);
const Q = Array.from({length: N}, () => { const d = gs(), u = rg(), p = MOD.map(m => sig(m[1] - BSL * d)); return {d, p, ok: p.map(pp => u < pp ? 1 : 0), g: p.map(pp => Math.min(1, Math.max(0, pp + SIGG * gs())))}; });
const ACC = MOD.map((_, m) => Q.reduce((a, q) => a + q.ok[m], 0) / N), CW = MOD[0][2], CM = MOD[1][2], CS = MOD[2][2];
/* roteador: fração f dos scores mais altos vai ao forte */
function frontier(sg, oh, seed){
  const rr = U.rng(seed), r = Q.map(q => q.d + sg * U.gauss(rr)), idx = r.map((_, i) => i).sort((a, b) => r[b] - r[a]);
  const pts = []; let cumS = 0, base = Q.reduce((a, q) => a + q.ok[0], 0);
  for (let i = 0; i <= N; i++){ if (i % (N / 40) === 0){ const f = i / N; pts.push({f, acc: (base + cumS) / N, cost: CW * (1 - f) + CS * f + oh}); }
    if (i < N){ const q = Q[idx[i]]; cumS += q.ok[2] - q.ok[0]; } }
  return {pts, r, idx};
}
const RT = ROUT.map(([, sg, oh], i) => frontier(sg, oh, 100 + i)), ORA = frontier(0, 0, 99);
const at = (fr, f) => fr.pts.find(p => Math.abs(p.f - f) < 1e-9);
const pgr = p => (p.acc - ACC[0]) / (ACC[2] - ACC[0]);
const RAND = f => ({f, acc: ACC[0] + f * (ACC[2] - ACC[0]), cost: CW * (1 - f) + CS * f});
/* cascata */
function cascade(tau){
  let ok = 0, c = 0; const sh = [0, 0, 0];
  Q.forEach(q => { let m = 0; c += MOD[0][2]; if (q.g[0] < tau){ m = 1; c += MOD[1][2]; if (q.g[1] < tau){ m = 2; c += MOD[2][2]; } } sh[m]++; ok += q.ok[m]; });
  return {tau, acc: ok / N, cost: c / N, sh: sh.map(v => v / N)};
}
const CASC = Array.from({length: 41}, (_, i) => cascade(i / 40)), C0 = cascade(TAU0);
/* operação escolhida e histograma */
const R2 = RT[2], k0 = Math.floor(F0 * N), THETA = R2.r[R2.idx[k0]], OP = at(R2, F0);
const HB = 28, HLO = -3.5, HW = .25, HCNT = new Array(HB).fill(0); R2.r.forEach(v => { const b = Math.floor((v - HLO) / HW); if (b >= 0 && b < HB) HCNT[b]++; });
const HMAX = Math.max(...HCNT);
/* fronteira de Pareto */
const ALLP = [...MOD.map((m, i) => ({fam: m[0], acc: ACC[i], cost: m[2]})), ...RT.flatMap((fr, i) => fr.pts.map(p => ({fam: ROUT[i][0], acc: p.acc, cost: p.cost}))), ...CASC.map(p => ({fam: 'cascata', acc: p.acc, cost: p.cost}))];
const PAR = ALLP.filter(a => !ALLP.some(b => b !== a && b.cost <= a.cost && b.acc >= a.acc && (b.cost < a.cost || b.acc > a.acc)));
const FAMC = {}; PAR.forEach(p => FAMC[p.fam] = (FAMC[p.fam] || 0) + 1);
const cheapest95 = (pts, tag) => { const t = .95 * ACC[2], c = pts.filter(p => p.acc >= t).sort((a, b) => a.cost - b.cost)[0]; return c ? Object.assign({tag}, c) : null; };
const BEST = [...RT.map((fr, i) => cheapest95(fr.pts.map(p => ({acc: p.acc, cost: p.cost, f: p.f})), ROUT[i][0])), cheapest95(CASC.map(p => ({acc: p.acc, cost: p.cost, tau: p.tau})), 'cascata')].filter(Boolean);
const mu = v => nf(v * 1000, 2);
const tw = s => Math.round(7.1 * s.length + 22);

DL.model({
  id:'router_arch', name:'Router Architecture', full:'Roteamento de requisições entre modelos e workflows: sinais, política, limiar de custo × qualidade, cascata e fronteira de Pareto',
  year:2024, authors:'Ong et al. (RouteLLM), Chen, Zaharia & Zou (FrugalGPT)', venue:'Expansão moderna (fora do livro)',
  tipo:'exp', apps:['serving','agentes'],
  summary:`O roteador escolhe, antes de gastar tokens caros, qual modelo e qual workflow atendem cada requisição. Na simulação, o modelo forte acerta ${nf(ACC[2]*100,0)}% e custa ${nf(CS/CW,0)} vezes o fraco (${nf(ACC[0]*100,0)}%); enviar só ${nf(F0*100,0)}% das consultas ao forte, escolhidas por um classificador, entrega ${nf(OP.acc*100,1)}% de acerto, com PGR de ${nf(pgr(OP)*100,0)}% do ganho, por ${nf(OP.cost/CS*100,0)}% do custo.`,
  diaTitle:'requisição → normalização → sinais (intenção, dificuldade, risco) → policy → roteador com limiar θ → cascata → fronteira custo × qualidade → decisão e trace',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'start',s:n,n,hot:[n],size:11},o||{}));
    const Bd = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const rc = (x,y,w,h,n,fill,op,st)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||'var(--bc)'}" fill-opacity="${op||.85}"${st?` stroke="${st}"`:''} ${D.dat({s:n,n,hot:[n]})}/>`;
    const ln = (x1,y1,x2,y2,n,o={})=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.col||'#9aa7b5'}" stroke-width="${o.w||1}"${o.dash?` stroke-dasharray="${o.dash}"`:''} ${D.dat({s:n,n,hot:o.hot||[]})}/>`;
    const pl = (n,x,y,w,h,label)=>D.plate({x,y,w,h,label,tw:tw(label),s:n,n,hot:[n]})+Bd(x,y,n);
    let g = '';
    /* 1 · requisição */
    g += pl(0,18,22,296,168,'REQUISIÇÃO E NORMALIZAÇÃO');
    g += D.tokens({x:32,y:42,words:['Qual','o','risco','deste','crédito?'],w:52,h:22,gap:2,s:0,n:0});
    g += T(32,88,'features extraídas (normalizador)',0,{c:'tmb',size:10});
    g += T(32,105,`idioma: pt-BR · ${nf(NTOKQ,0)} tokens`,0,{size:9.5}) + T(32,120,'estrutura: pergunta, sem código',0,{size:9.5}) + T(32,135,'metadados: tenant B1 · SLA 2 s',0,{size:9.5}) + T(32,150,'anexo: 1 PDF (38 páginas)',0,{size:9.5});
    g += T(32,172,'o roteador decide antes de gastar tokens caros',0,{c:'t2',size:10});
    /* 2 · sinais */
    g += pl(1,332,22,296,168,'SINAIS');
    g += T(346,44,'intenção  p(c | x)',1,{c:'tmb',size:10});
    INTENT.forEach(([n,p],i)=>{ const y = 50 + i*13; g += T(346,y+9,n,1,{size:9.5}) + rc(410,y,p*150,9,1,'var(--bc)',.4+.5*p) + T(410+p*150+5,y+9,nf(p,2),1,{size:9.5,c:'t1'}); });
    g += T(346,120,'dificuldade d̂',1,{size:9.5,c:'tmb'}) + `<rect x="430" y="111" width="150" height="9" rx="2" fill="none" stroke="#c3ccd6" ${D.dat({s:1,n:1,hot:[1]})}/>` + rc(430,111,150*DHAT,9,1,'var(--bc)',.85) + T(586,120,nf(DHAT,2),1,{size:9.5,c:'t1'});
    g += T(346,138,'risco',1,{size:9.5,c:'tmb'}) + `<rect x="430" y="129" width="150" height="9" rx="2" fill="none" stroke="#c3ccd6" ${D.dat({s:1,n:1,hot:[1]})}/>` + rc(430,129,150*RISK,9,1,'#13917f',.85) + T(586,138,nf(RISK,2),1,{size:9.5,c:'t1'});
    g += T(346,162,'d̂: média da dificuldade dos k vizinhos em',1,{c:'t2',size:9.5}) + T(346,176,'embeddings de consultas já avaliadas',1,{c:'t2',size:9.5});
    /* 3 · policy */
    g += pl(2,646,22,296,168,'POLICY ENGINE');
    [['risco ≥ 0,8','modelo forte + humano'],['dado pessoal (PII)','só modelo interno'],['SLA &lt; 1 s','só modelos rápidos'],['orçamento esgotado','modelo barato']].forEach(([a,b],i)=>{ const y = 48 + i*17; g += T(660,y,a,2,{size:9.5,c:'t1'}) + T(930,y,b,2,{a:'end',size:9.5}); });
    g += ln(658,120,930,120,2);
    g += T(660,138,'allow(r) = ∧ regra_j(r)   (determinística)',2,{size:9.5,c:'tmb'});
    g += T(660,155,`rotas: 4 modelos × 5 workflows = ${nf(NRT,0)}`,2,{size:9.5,c:'t1'}) + T(660,171,`para esta requisição: ${nf(NALLOW,0)} permitidas`,2,{size:9.5,c:'t2'});
    g += D.edge([[314,106],[332,106]],{s:1,n:1,flow:false}) + D.edge([[628,106],[646,106]],{s:2,n:2,flow:false});
    /* 4 · roteadores */
    g += pl(3,18,210,296,168,'ROTEADORES');
    g += T(32,236,'roteador',3,{size:9.5,c:'tmb'}) + T(224,236,'US$/req',3,{a:'end',size:9.5,c:'tmb'}) + T(300,236,'PGR@50%',3,{a:'end',size:9.5,c:'tmb'});
    g += ln(30,241,302,241,3);
    const rows = [['aleatório',0,pgr(RAND(.5))],...ROUT.map(([n,,oh],i)=>[n,oh,pgr(at(RT[i],.5))]),['oráculo',0,pgr(at(ORA,.5))]];
    rows.forEach(([n,oh,p],i)=>{ const y = 256 + i*16; g += T(32,y,n,3,{size:9.5,c:i===3?'t1':'t1'}) + T(224,y,nf(oh,5),3,{a:'end',size:9.5}) + T(300,y,nf(p*100,0)+'%',3,{a:'end',size:9.5,c:'tmb'}); });
    g += T(32,360,'PGR = (A_r − A_fraco) / (A_forte − A_fraco)',3,{size:9.5,c:'tmb'});
    g += T(32,374,'medido com 50% das chamadas ao forte',3,{size:9.5,c:'t2'});
    /* 5 · limiar θ */
    g += pl(4,332,210,296,168,'LIMIAR θ');
    g += T(346,236,'distribuição do score do roteador ŝ(q)',4,{size:9.5,c:'t2'});
    const hx = 348, hw = 264 / HB, hy = 332, hk = 62 / HMAX;
    HCNT.forEach((c,i)=>{ const strong = HLO + (i + .5) * HW >= THETA; g += rc(hx+i*hw+.5,hy-c*hk,hw-1,c*hk,4,strong?'var(--bc)':'#c7ced6',strong?.85:.9); });
    const tx0 = hx + (THETA - HLO) / HW * hw;
    g += ln(hx,hy,hx+264,hy,4) + ln(tx0,hy-70,tx0,hy+4,4,{dash:'3 3',col:'#15202c',w:1.3});
    g += T(tx0-4,hy-70+8,'fraco',4,{a:'end',size:9.5,c:'t2'}) + T(tx0+4,hy-70+8,'forte',4,{a:'start',size:9.5,c:'tmb'});
    g += T(tx0,hy+13,'θ',4,{a:'middle',size:9.5,c:'t1'});
    g += T(346,356,`θ = ${nf(THETA,2)} → ${nf(F0*100,0)}% fortes · acerto ${nf(OP.acc*100,1)}%`,4,{size:9.5,c:'tmb'});
    g += T(346,371,`custo ${mu(OP.cost)} mUS$/req (forte puro: ${mu(CS)})`,4,{size:9.5,c:'t1'});
    g += D.edge([[314,294],[332,294]],{s:4,n:4,flow:false}) + D.edge([[628,294],[646,294]],{s:5,n:5,flow:false});
    /* 6 · cascata */
    g += pl(5,646,210,296,168,'CASCATA (FRUGALGPT)');
    MOD.forEach((m,i)=>{ const x = 660 + i*98; g += D.box({x,y:232,w:72,h:38,t:m[0],sub:'US$ '+nf(m[2],4),s:5,n:5,badge:false,fs:10.5,fs2:9.5,c:i===2?'dark':'ghost'}); if (i) g += D.edge([[x-26,251],[x,251]],{s:5,n:5,flow:false,r:0}); });
    g += T(660,290,`se g(q, a) ≥ τ aceita; senão sobe (τ = ${nf(TAU0,1)})`,5,{size:9.5,c:'t2'});
    g += T(660,310,'respondido por',5,{size:9.5,c:'tmb'});
    MOD.forEach((m,i)=>{ const y = 316 + i*13; g += T(660,y+8,m[0],5,{size:9.5}) + rc(704,y,C0.sh[i]*150,8,5,'var(--bc)',.4+.2*i) + T(704+C0.sh[i]*150+5,y+8,nf(C0.sh[i]*100,0)+'%',5,{size:9.5,c:'t1'}); });
    g += T(660,372,`acerto ${nf(C0.acc*100,1)}% · custo ${mu(C0.cost)} mUS$/req`,5,{size:9.5,c:'tmb'});
    /* 7 · Pareto */
    g += pl(6,18,398,456,168,'FRONTEIRA DE PARETO: CUSTO × ACURÁCIA');
    const PX0 = 66, PX1 = 456, PY0 = 424, PY1 = 520, CMAX = .0125, AMIN = .5, AMAX = .9;
    const X = c => PX0 + c / CMAX * (PX1 - PX0), Y = a => PY1 - (a - AMIN) / (AMAX - AMIN) * (PY1 - PY0);
    const path = pts => pts.map((p,i)=>(i?'L':'M')+X(p.cost).toFixed(1)+' '+Y(p.acc).toFixed(1)).join(' ');
    [.6,.7,.8].forEach(a=>{ g += ln(PX0,Y(a),PX1,Y(a),6,{dash:'2 3',col:'#d6dde5'}) + T(PX0-5,Y(a)+3,nf(a*100,0)+'%',6,{a:'end',size:9,c:'t2'}); });
    [0,.005,.01].forEach(c=>{ g += T(X(c),PY1+13,nf(c*1000,0),6,{a:'middle',size:9,c:'t2'}); });
    g += ln(PX0,PY1,PX1,PY1,6) + ln(PX0,PY0,PX0,PY1,6);
    g += T(PX1,PY1+25,'custo médio (mUS$ por requisição)',6,{a:'end',size:9.5,c:'t2'}) + T(34,420,'acurácia',6,{size:9.5,c:'t2'});
    const lines = [['aleatório',[0,1].map(f=>RAND(f)),'#8a96a3',true],['embedding + kNN',RT[1].pts,D.hue(3),false],['classificador',RT[2].pts,D.hue(1),false],['cascata',CASC,D.hue(2),false]];
    lines.forEach(([n,pts,col,dash],i)=>{ g += D.curve(path(pts),{s:6,n:6,col,w:2.2,c:dash?'dash':''}); const ly = 470 + i*13;
      g += ln(330,ly-3,350,ly-3,6,{col,w:2.4,dash:dash?'4 3':''}) + T(356,ly,n,6,{size:9.5,c:'t1'}); });
    MOD.forEach((m,i)=>{ g += `<circle cx="${X(m[2]).toFixed(1)}" cy="${Y(ACC[i]).toFixed(1)}" r="4" fill="#15202c" ${D.dat({s:6,n:6,hot:[6]})}/>` + T(X(m[2])+7,Y(ACC[i])+(i===0?10:4),m[0],6,{size:9.5,c:'tmb'}); });
    g += `<circle cx="${X(OP.cost).toFixed(1)}" cy="${Y(OP.acc).toFixed(1)}" r="6.5" fill="none" stroke="#c2416b" stroke-width="1.6" ${D.dat({s:6,n:6,hot:[6]})}/>`;
    g += D.edge([[474,482],[492,482]],{s:7,n:7,flow:false});
    /* 8 · decisão */
    g += pl(7,492,398,450,168,'DECISÃO E TRACE');
    g += D.box({x:508,y:420,w:200,h:36,t:'Workflow Selector',sub:'direto · RAG · tool · agente',s:7,n:7,badge:false,fs:11,fs2:9.5});
    g += D.box({x:722,y:420,w:206,h:36,t:'Model Selector',sub:'rápido · médio · forte',s:7,n:7,badge:false,fs:11,fs2:9.5,c:'ghost'});
    g += T(508,478,`confiança ${nf(PCONF,2)} ≥ τ_c ${nf(TAUC,2)}  →  executa; senão fallback ou pergunta`,7,{size:10,c:'tmb'});
    ['{ "route": {"workflow": "rag", "model": "médio"},','  "signals": {"intent": "qa", "d": '+DHAT.toFixed(2)+', "risk": '+RISK.toFixed(2)+'},','  "confidence": '+nf(PCONF,2).replace(',','.')+', "policy": ["pii=0", "sla=ok"],','  "cost_est_usd": '+(CM+ROUT[2][2]).toFixed(5)+', "trace_id": "rt-19c2" }'].forEach((t,i)=>{ g += T(508,498+i*14,t,7,{size:9.5,c:'t1'}); });
    g += T(508,558,'a decisão guarda sinais, política, confiança e custo',7,{c:'t2',size:9.5});
    return g;
  },
  steps:[
    {t:'Requisição e normalização', d:'$\\phi(x)=[\\text{idioma},|x|,\\text{código},\\text{meta}]$', cap:`A requisição chega bruta (mensagem, evento ou chamada de outro agente) e o <b>normalizador</b> a converte em features comparáveis: idioma, tamanho (${nf(NTOKQ,0)} tokens), estrutura (pergunta, sem código), metadados do tenant e SLA, anexos. Tudo isso é barato e roda <b>antes</b> de qualquer modelo caro.`,
      sym:[['x','requisição de entrada'],['\\phi(x)','vetor de features normalizadas']]},
    {t:'Sinais: intenção, dificuldade, risco', d:'$p(c\\mid x),\\ \\hat d(x),\\ \\hat r(x)$', cap:`Em vez de um único rótulo, o roteador mede sinais separados: <b>intenção</b> (${INTENT[0][0]} com p = ${nf(INTENT[0][1],2)}), <b>dificuldade</b> d̂ = ${nf(DHAT,2)} (média da dificuldade dos k vizinhos mais próximos em embeddings de consultas já avaliadas) e <b>risco</b> = ${nf(RISK,2)} (sensibilidade e efeito colateral). Sinais independentes permitem decidir caminhos diferentes para cada um.`,
      sym:[['c','classe de intenção'],['\\hat d','estimativa de dificuldade (0 a 1)'],['\\hat r','sinal de risco (0 a 1)']], ex:`\\hat d=\\tfrac1k\\sum_{j\\in\\mathrm{kNN}}d_j=${tx(DHAT,2)}`},
    {t:'Policy engine', d:'$\\mathrm{allow}(r)=\\bigwedge_j\\mathrm{regra}_j(r)$', cap:`Regras determinísticas eliminam rotas que não podem ser usadas: risco alto exige o modelo forte com aprovação humana, dados pessoais restringem a modelos internos, o SLA exclui modelos lentos e o orçamento esgotado força o modelo barato. Das ${nf(NRT,0)} combinações (4 modelos × 5 workflows), ${nf(NALLOW,0)} seguem permitidas para esta requisição.`,
      sym:[['r','rota: par (modelo, workflow)'],['\\mathrm{regra}_j','restrição j (segurança, SLA, orçamento)']]},
    {t:'Roteadores e PGR', d:`$\\mathrm{PGR}=\\frac{A_r-A_{fraco}}{A_{forte}-A_{fraco}}$`, cap:`O roteador estima o quanto a consulta <b>precisa</b> do modelo forte. Quanto melhor a estimativa, mais ganho com o mesmo número de chamadas caras. Com 50% das chamadas ao forte, o PGR simulado é ${nf(pgr(RAND(.5))*100,0)}% sem roteador, ${nf(pgr(at(RT[0],.5))*100,0)}% (regras), ${nf(pgr(at(RT[1],.5))*100,0)}% (embedding), ${nf(pgr(at(RT[2],.5))*100,0)}% (classificador), ${nf(pgr(at(RT[3],.5))*100,0)}% (LLM-juiz) e ${nf(pgr(at(ORA,.5))*100,0)}% com oráculo. O LLM-juiz acerta mais, mas soma US$ ${nf(ROUT[3][2],4)} de overhead por requisição.`,
      sym:[['A_r','acurácia do sistema com roteador'],['A_{fraco},A_{forte}','acurácias dos modelos isolados']], ex:`\\mathrm{PGR}=\\tfrac{${tx(OP.acc,3)}-${tx(ACC[0],3)}}{${tx(ACC[2],3)}-${tx(ACC[0],3)}}=${tx(pgr(OP),2)}`},
    {t:'Limiar θ', d:`$\\text{rota}(x)=\\mathbb{1}[\\hat s(x)\\ge\\theta]$`, cap:`O <b>limiar</b> θ converte o score em decisão e é o botão de custo × qualidade: acima de θ vai ao modelo forte, abaixo ao fraco. Com θ = ${nf(THETA,2)} no classificador, ${nf(F0*100,0)}% das consultas vão ao forte: acerto ${nf(OP.acc*100,1)}% contra ${nf(ACC[2]*100,1)}% do forte puro, a ${mu(OP.cost)} mUS$ por requisição contra ${mu(CS)}. O RouteLLM calibra θ para uma fração de chamadas ao forte.`,
      sym:[['\\hat s(x)','score do roteador (dificuldade ou P(forte vence))'],['\\theta','limiar de custo']], ex:`\\bar c=c_f+p\\,(c_F-c_f)+c_{rot}=${tx(OP.cost,5)}\\ \\text{US\\$}`},
    {t:'Cascata', d:`$\\text{aceita }M_i\\iff g(q,a_i)\\ge\\tau$`, cap:`Na <b>cascata</b> do FrugalGPT o roteamento é feito depois de ver a resposta: o modelo barato responde, uma função de pontuação g(q, a) estima a confiança e, se ficar abaixo de τ, a consulta sobe ao próximo. Com τ = ${nf(TAU0,1)}: ${MOD.map((m,i)=>nf(C0.sh[i]*100,0)+'% no '+m[0]).join(', ')}; acerto ${nf(C0.acc*100,1)}%, custo ${mu(C0.cost)} mUS$. Quem sobe paga também os modelos anteriores.`,
      sym:[['g(q,a)','pontuação de confiança da resposta'],['\\tau','limiar de aceitação']], ex:`\\bar c=c_1+P(\\text{rej}_1)\\,c_2+P(\\text{rej}_2)\\,c_3=${tx(C0.cost,5)}`},
    {t:'Fronteira de Pareto', d:`$\\max_r\\ A(r)-\\lambda\\,c(r)$`, cap:`Cada configuração (modelo isolado, roteador com um θ, cascata com um τ) é um ponto (custo, acurácia). A <b>fronteira de Pareto</b> reúne os pontos não dominados: nenhum outro é mais barato e mais preciso ao mesmo tempo. Aqui ${nf(PAR.length,0)} pontos a compõem (${Object.entries(FAMC).map(([k,v])=>k+': '+v).join('; ')}). O ponto de operação escolhido é onde a curva deixa de compensar o custo extra.`,
      sym:[['A(r),c(r)','acurácia e custo da configuração r'],['\\lambda','preço de uma unidade de acurácia']]},
    {t:'Decisão, confiança e trace', d:`$\\max_r p(r\\mid x)\\ge\\tau_c$`, cap:`A saída do roteador não é um rótulo, e sim uma decisão executável que <b>separa duas escolhas</b>: o workflow (direto, RAG, tool, agente) e o modelo (rápido, médio, forte). Um <b>gate de confiança</b> (${nf(PCONF,2)} ≥ ${nf(TAUC,2)}) libera a execução; abaixo do limiar o sistema pede esclarecimento ou usa uma rota conservadora. Tudo vai ao <b>trace</b>, para auditar e melhorar o roteador.`,
      sym:[['p(r\\mid x)','probabilidade da rota r dada a requisição'],['\\tau_c','limiar de confiança do gate']], ms:5200}
  ],
  fm:[
    {n:1, tex:'p(c\\mid x)=\\mathrm{softmax}\\big(W\\,z(x)\\big),\\qquad \\hat d(x)=\\dfrac1k\\sum_{j\\in\\mathrm{kNN}_k(x)}d_j', lbl:'intenção e dificuldade por vizinhos em embeddings'},
    {n:2, tex:'\\mathrm{allow}(r)=\\bigwedge_{j}\\mathrm{regra}_j(r),\\qquad \\mathcal{R}_x=\\{r:\\mathrm{allow}(r)\\}', lbl:'espaço de rotas permitidas'},
    {n:3, tex:'\\mathrm{rota}(x)=\\begin{cases}\\text{forte}&\\hat s(x)\\ge\\theta\\\\ \\text{fraco}&\\text{caso contrário}\\end{cases}', lbl:'roteador com limiar (RouteLLM)', hot:[3,4]},
    {n:3, tex:'\\mathrm{PGR}=\\dfrac{A_r-A_{fraco}}{A_{forte}-A_{fraco}}', lbl:'Performance Gap Recovered'},
    {n:4, tex:'\\bar c(p)=c_{f}+p\\,(c_{F}-c_{f})+c_{rot},\\qquad A_{aleat}(p)=A_f+p\\,(A_F-A_f)', lbl:'custo com fração p ao forte; linha de base aleatória'},
    {n:5, tex:'\\mathrm{aceita}\\ M_i\\iff g(q,a_i)\\ge\\tau,\\qquad \\bar c=\\sum_{i}c_i\\,P(\\text{chegar em }M_i)', lbl:'cascata (FrugalGPT)'},
    {n:6, tex:'\\mathcal{P}=\\{r:\\nexists\\,r\'\\ \\text{com}\\ c(r\')\\le c(r)\\ \\land\\ A(r\')\\ge A(r)\\ \\text{(um estrito)}\\}', lbl:'fronteira de Pareto'},
    {n:7, tex:'\\text{executa}\\iff \\max_{r\\in\\mathcal{R}_x}p(r\\mid x)\\ge\\tau_c,\\qquad \\text{senão: fallback ou perguntar}', lbl:'gate de confiança'}
  ],
  charts:[
    {name:'Acurácia × chamadas ao forte', prov:'sim', note:`<b>Simulação</b> com rng semeado (${nf(N,0)} consultas; dificuldade d ~ N(0, 1); acerto do modelo m quando u &lt; σ(a<sub>m</sub> − ${nf(BSL,1)}·d), com u ~ U(0, 1) compartilhado: o que o fraco acerta o forte em geral também acerta). Acurácias isoladas: fraco ${nf(ACC[0]*100,1)}%, médio ${nf(ACC[1]*100,1)}%, forte ${nf(ACC[2]*100,1)}%. O roteador envia ao forte as f mais difíceis segundo r = d + σ<sub>r</sub>·ε. Com 50% das chamadas: aleatório ${nf(RAND(.5).acc*100,1)}%, classificador ${nf(at(RT[2],.5).acc*100,1)}%, oráculo ${nf(at(ORA,.5).acc*100,1)}%. O ganho do roteador cresce com a qualidade do score.`,
      fn: api => DL.C.lines({series:[
          {name:'aleatório', pts:[0,1].map(f=>[f*100,RAND(f).acc*100]), col:'#8a96a3', w:1.6, dash:[5,4]},
          ...ROUT.map(([n],i)=>({name:n, pts:RT[i].pts.map(p=>[p.f*100,p.acc*100]), col:DL.SER[i], w:2.2})),
          {name:'oráculo', pts:ORA.pts.map(p=>[p.f*100,p.acc*100]), col:DL.SER[4], w:2, dash:[2,3]}],
          xmin:0, xmax:100, ymin:50, ymax:90, xt:[0,20,40,60,80,100], xl:'% das chamadas ao modelo forte', yl:'acurácia', xf:v=>nf(v,0)+'%', yf:v=>nf(v,0)+'%', tf:v=>nf(v,1)+'%'})(api)},
    {name:'Custo × acurácia (Pareto)', prov:'sim', note:`<b>Simulação</b> (mesmo conjunto de consultas): custo médio por requisição (mUS$) e acurácia de cada configuração; os pontos são os modelos isolados (fraco ${mu(CW)}, médio ${mu(CM)}, forte ${mu(CS)} mUS$). A fronteira de Pareto tem ${nf(PAR.length,0)} pontos (${Object.entries(FAMC).map(([k,v])=>k+': '+v).join('; ')}). Para atingir 95% da acurácia do forte (${nf(.95*ACC[2]*100,1)}%), o menor custo é ${BEST.map(b=>b.tag+' '+mu(b.cost)).join(' · ')} mUS$, contra ${mu(CS)} do forte puro. O overhead do LLM-juiz o afasta da fronteira.`,
      fn: api => DL.C.lines({series:[
          {name:'aleatório', pts:[0,1].map(f=>({x:RAND(f).cost*1000,y:RAND(f).acc*100})).map(p=>[p.x,p.y]), col:'#8a96a3', w:1.6, dash:[5,4]},
          {name:'embedding + kNN', pts:RT[1].pts.map(p=>[p.cost*1000,p.acc*100]), col:DL.SER[1], w:2.2},
          {name:'classificador treinado', pts:RT[2].pts.map(p=>[p.cost*1000,p.acc*100]), col:DL.SER[2], w:2.2},
          {name:'LLM-juiz', pts:RT[3].pts.map(p=>[p.cost*1000,p.acc*100]), col:DL.SER[3], w:2.2},
          {name:'cascata (τ de 0 a 1)', pts:CASC.map(p=>[p.cost*1000,p.acc*100]), col:DL.SER[0], w:2.4}],
          xmin:0, xmax:12.5, ymin:50, ymax:90, xt:[0,2.5,5,7.5,10,12.5], xl:'custo médio (mUS$ por requisição)', yl:'acurácia', xf:v=>nf(v,1), yf:v=>nf(v,0)+'%', tf:v=>nf(v,2)+' mUS$',
          points:MOD.map((m,i)=>({x:m[2]*1000, y:ACC[i]*100, col:'#15202c', label:m[0], dx:8, dy:i===0?12:4}))})(api)},
    {name:'Cascata: quem responde', prov:'sim', note:`<b>Simulação</b> da cascata fraco → médio → forte com função de pontuação g = p<sub>acerto</sub> + ruído (σ<sub>g</sub> = ${nf(SIGG,2)}): fração das consultas respondidas por cada modelo em função do limiar τ. Com τ baixo o modelo fraco responde quase tudo; com τ alto quase tudo chega ao forte, e o custo passa do forte puro (${mu(CASC[40].cost)} contra ${mu(CS)} mUS$ em τ = 1), porque o forte paga também as tentativas anteriores. Em τ = ${nf(TAU0,1)}: ${MOD.map((m,i)=>nf(C0.sh[i]*100,0)+'% '+m[0]).join(', ')}.`,
      fn: api => DL.C.lines({series:MOD.map((m,i)=>({name:'responde o '+m[0], pts:CASC.map(p=>[p.tau,p.sh[i]*100]), col:DL.SER[i], w:2.3})),
          xmin:0, xmax:1, ymin:0, ymax:100, xt:[0,.2,.4,.6,.8,1], xl:'limiar de aceitação τ', yl:'% das consultas', xf:v=>nf(v,1), yf:v=>nf(v,0)+'%', tf:v=>nf(v,1)+'%', endLabels:true, marks:[{x:TAU0, label:'τ = '+nf(TAU0,1)}]})(api)}
  ],
  cards:{
    oque:'A camada que decide, para cada requisição, qual modelo e qual workflow a atenderão: extrai sinais (intenção, dificuldade, risco), aplica políticas, estima se o modelo forte é necessário, pode usar cascata e registra a decisão com custo e confiança.',
    intuicao:'Quase ninguém precisa do modelo mais caro o tempo todo: a maioria das consultas é fácil. O roteador é um classificador de dificuldade, e o limiar θ move o ponto de operação ao longo de uma curva de custo × qualidade que ele mesmo desenha.',
    quando:'Quando há modelos com preços muito diferentes e uma carga heterogênea de consultas. Se todas as consultas são difíceis, ou o custo já é desprezível, o roteador só acrescenta complexidade e latência.',
    limite:'O roteador erra: consulta difícil mandada ao modelo fraco vira resposta ruim sem aviso. Precisa de dados rotulados de preferência, reavaliação quando os modelos mudam e cuidado com distribuição diferente em produção. Cascatas pagam os modelos anteriores e somam latência.',
    custo:'Overhead do próprio roteador (de zero nas regras a US$ 0,0008 por requisição num LLM-juiz) mais a latência de cada camada; na cascata, o custo de todas as tentativas. A economia vem de enviar ao modelo caro só o necessário.'
  },
  refs:[
    {k:'paper', t:'Ong, I. et al. (2024). RouteLLM: Learning to Route LLMs with Preference Data. arXiv:2406.18665.', u:'https://arxiv.org/abs/2406.18665'},
    {k:'paper', t:'Chen, L.; Zaharia, M.; Zou, J. (2023). FrugalGPT: How to Use Large Language Models While Reducing Cost and Improving Performance. arXiv:2305.05176.', u:'https://arxiv.org/abs/2305.05176'},
    {k:'paper', t:'Chiang, W.-L. et al. (2024). Chatbot Arena: An Open Platform for Evaluating LLMs by Human Preference. ICML 2024. arXiv:2403.04132.', u:'https://arxiv.org/abs/2403.04132'},
    {k:'soft', t:'OpenAI Agents SDK — Agents e orquestração (roteamento por handoffs).', u:'https://openai.github.io/openai-agents-python/agents/'}
  ],
  books:[['aieng','Seleção de modelos, custo e arquitetura de sistemas'],['agentsapps','Orquestração e roteamento em sistemas de agentes'],['aima','Decisão sob incerteza e utilidade esperada'],['sre','Capacidade, custo e degradação controlada']],
  flow:'router_arch'
});
})();
