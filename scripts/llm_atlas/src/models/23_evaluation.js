/* LLM & RAG Evaluation — Iusztin & Labonne (2024), cap. 7. Fórmulas: intervalo de Wilson (Wilson, 1927); LLM-as-a-judge e viés de
   posição (Zheng et al., 2023, arXiv:2306.05685); Elo e Bradley–Terry (Bradley & Terry, 1952; Chiang et al., 2024, Chatbot Arena,
   arXiv:2403.04132); métricas de RAG no estilo Ragas (Es et al., 2023, arXiv:2309.15217). Todos os números são ILUSTRATIVOS: as
   contagens de acerto são hipotéticas e as curvas de juiz e de Elo são simulações com gerador semeado (DL.util.rng). */
(function(){
const U = DL.util, nf = U.nf, rng = U.rng, gauss = U.gauss;
const tx = (v, d = 2) => nf(v, d).replace(/\./g, '\\,').replace(',', '{,}').replace('−', '-');
const tw = s => Math.round(7.1 * s.length + 22);
const Z = 1.96;
const wilson = (k, n) => { const p = k / n, den = 1 + Z*Z/n, c = (p + Z*Z/(2*n)) / den, h = Z * Math.sqrt(p*(1-p)/n + Z*Z/(4*n*n)) / den; return [c - h, c + h]; };
const wald = (k, n) => { const p = k / n, h = Z * Math.sqrt(p*(1-p)/n); return [p - h, p + h]; };
/* ---------- benchmarks (contagens hipotéticas) ---------- */
const TIERS = [['Geral (conhecimento amplo)', 640, 1000], ['Domínio (bancário)', 107, 150], ['Tarefa-alvo (extração)', 148, 200]];
TIERS.forEach(t => { t.p = t[1] / t[2]; t.ci = wilson(t[1], t[2]); });
const TK = TIERS[2], THR = 0.70;
const NBIG = 800, KBIG = Math.round(TK.p * NBIG), CIBIG = wilson(KBIG, NBIG);
let NNEED = 20; while (wilson(Math.round(TK.p * NNEED), NNEED)[0] < THR && NNEED < 5000) NNEED++;
/* ---------- juiz: simulação de concordância e viés de posição ---------- */
const NJ = 4000, BIAS = 0.6;
function judge(b, seed = 11){
  const r = rng(seed); let a1 = 0, a2 = 0, f = 0;
  for (let i = 0; i < NJ; i++){
    const d = gauss(r) - gauss(r), e1 = gauss(r), e2 = gauss(r);
    const s1 = d + e1 + b, s2 = -d + e2 + b;           // escore do "1º slot" na ordem (A,B) e na ordem (B,A)
    if ((s1 > 0) === (d > 0)) a1++;
    if (((s1 + (d - e2 - b)) / 2 > 0) === (d > 0)) a2++;
    f += ((s1 > 0 ? 1 : 0) + (s2 > 0 ? 1 : 0)) / 2;
  }
  return {one: a1 / NJ, two: a2 / NJ, first: f / NJ};
}
const J0 = judge(0), J1 = judge(BIAS);
const KAPPA = 2 * J1.one - 1;
/* ---------- Elo ---------- */
const EA = (ra, rb) => 1 / (1 + Math.pow(10, (rb - ra) / 400));
const RA = 1000, RB = 1050, KF = 32, EAX = EA(RA, RB), RA2 = RA + KF * (1 - EAX), RB2 = RB + KF * (0 - (1 - EAX));
const NAMES = ['Modelo A', 'Modelo B', 'Modelo C', 'Modelo D'], TRUE = [1125, 1025, 975, 875], NG = 600, K16 = 16;
const ELO = (() => { const r = rng(5), R = [1000, 1000, 1000, 1000], hist = [R.slice()];
  for (let g = 1; g <= NG; g++){ let i = Math.floor(r() * 4), j = Math.floor(r() * 3); if (j >= i) j++;
    const s = r() < EA(TRUE[i], TRUE[j]) ? 1 : 0, e = EA(R[i], R[j]);
    R[i] += K16 * (s - e); R[j] += K16 * ((1 - s) - (1 - e)); if (g % 10 === 0) hist.push(R.slice()); }
  return hist; })();
const ELOF = ELO[ELO.length - 1];
/* ---------- RAG ---------- */
const KR = 5, REL = [1, 0, 1, 0, 0], CLM = 5, SUP = 4, GT = 4, GTC = 3;
const FAITH = SUP / CLM, GTR = GTC / GT;
const CP = (() => { let h = 0, s = 0; REL.forEach((v, k) => { h += v; if (v) s += h / (k + 1); }); return s / REL.reduce((a, b) => a + b, 0); })();
const n0 = v => String(Math.round(v));
const pc = v => nf(v * 100, 1) + '%';

DL.model({
  id:'evaluation', name:'LLM & RAG Evaluation', full:'Avaliação de LLMs e de RAG: benchmarks, incerteza estatística, LLM-as-a-judge, Elo e métricas de retrieval',
  year:2024, authors:'Paul Iusztin & Maxime Labonne', venue:"LLM Engineer's Handbook, cap. 7 (Packt, 2024)",
  tipo:'livro', apps:['gov','treino'],
  summary:`Avaliar um LLM é medir com incerteza: ${TK[1]} acertos em ${TK[2]} dão ${pc(TK.p)}, mas o intervalo de Wilson a 95% vai de ${pc(TK.ci[0])} a ${pc(TK.ci[1])}. O laboratório cobre benchmarks (geral, domínio, tarefa), juiz de LLM com correção do viés de posição, ranking Elo e métricas de RAG, e termina num gate de promoção baseado no limite inferior do intervalo.`,
  diaTitle:'benchmarks (k/n) → intervalo de Wilson → juiz de LLM → viés de posição → Elo → métricas de RAG → gate de promoção',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'start',s:n,n,hot:[n],size:11},o||{}));
    const Bd = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const ln = (x1,y1,x2,y2,n,o={})=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.col||'#9aa7b5'}" stroke-width="${o.w||1}"${o.dash?` stroke-dasharray="${o.dash}"`:''} ${D.dat({s:n,n,hot:o.hot||[]})}/>`;
    const rc = (x,y,w,h,n,fill,op)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill}" fill-opacity="${op||.85}" ${D.dat({s:n,n,hot:[n]})}/>`;
    const dot = (x,y,n,col)=>`<circle cx="${x}" cy="${y}" r="4.2" fill="${col||'var(--bc)'}" ${D.dat({s:n,n,hot:[n]})}/>`;
    const sb = D.sb;
    let g = '';
    /* 1-2 · benchmarks e IC */
    g += D.plate({x:18,y:18,w:282,h:250,label:'BENCHMARKS E INCERTEZA',tw:tw('BENCHMARKS E INCERTEZA'),s:0,n:0,hot:[0,1]});
    const X1 = v => 38 + (v - .4) / .6 * 236;
    [.4,.6,.8,1].forEach(v => { g += ln(X1(v),58,X1(v),236,0,{dash:'2 4',col:'#cfd6de',hot:[]}) + T(X1(v),252,Math.round(v*100)+'%',0,{a:'middle',c:'t2',size:9.5,hot:[]}); });
    TIERS.forEach((t,i)=>{ const y0 = 48 + i*68, yw = y0 + 34;
      g += T(30,y0,t[0],0,{c:'tmb',size:10.5});
      g += T(30,y0+16,`${nf(t[1],0)}/${nf(t[2],0)} = ${pc(t.p)}`,0,{c:'t1',size:10});
      g += T(288,y0+16,`IC 95%: [${nf(t.ci[0]*100,1)}; ${nf(t.ci[1]*100,1)}]`,1,{a:'end',c:'t1',size:10});
      g += ln(X1(t.ci[0]),yw,X1(t.ci[1]),yw,1,{w:3,col:'var(--bc)'}) + ln(X1(t.ci[0]),yw-5,X1(t.ci[0]),yw+5,1,{w:1.5,col:'var(--bc)'}) + ln(X1(t.ci[1]),yw-5,X1(t.ci[1]),yw+5,1,{w:1.5,col:'var(--bc)'}) + dot(X1(t.p),yw,1); });
    g += Bd(18,18,0) + Bd(300,66,1);
    g += D.edge([[300,143],[330,143]],{s:2,n:2});
    g += D.edge([[159,268],[159,292]],{s:5,n:5,flow:false});
    /* 3 · juiz */
    g += D.plate({x:330,y:18,w:300,h:250,label:'LLM-AS-A-JUDGE',tw:tw('LLM-AS-A-JUDGE'),s:2,n:2,hot:[2]});
    g += T(346,44,'prompt do juiz (comparação de pares)',2,{c:'t2',size:10});
    const L = ['Pergunta: {q}','Resposta A: {a}  |  Resposta B: {b}','Critérios: correção, fundamentação, clareza','Saída: {"vencedor": "A" | "B" | "empate",','        "justificativa": "..."}'];
    g += `<g ${D.dat({s:2,n:2,hot:[2]})}><rect x="346" y="52" width="268" height="82" rx="4" fill="#fbfaf7" stroke="var(--bc)" stroke-dasharray="3 3"/>${L.map((t,i)=>`<text class="tm" xml:space="preserve" x="353" y="${67+i*13}" style="font-size:9.5px">${t}</text>`).join('')}</g>`;
    g += T(346,158,`concordância com humanos (${nf(NJ,0)} pares)`,2,{c:'tmb',size:10.5});
    g += T(346,178,'uma ordem (A, B), com viés',2,{c:'t1',size:10}) + rc(346,183,J1.one*180,12,2,'#c2416b') + T(346+J1.one*180+6,193,pc(J1.one),2,{c:'tmb'});
    g += T(346,214,'média das duas ordens',2,{c:'t1',size:10}) + rc(346,219,J1.two*180,12,2,'#13917f') + T(346+J1.two*180+6,229,pc(J1.two),2,{c:'tmb'});
    g += T(346,252,`κ de Cohen (uma ordem) = ${nf(KAPPA,2)}`,2,{c:'t2',size:10});
    g += Bd(330,18,2);
    g += D.edge([[630,143],[660,143]],{s:4,n:4});
    g += D.edge([[480,268],[480,292]],{s:3,n:3,flow:false});
    /* 4 · Elo / Bradley–Terry */
    g += D.plate({x:660,y:18,w:282,h:250,label:'ELO · BRADLEY–TERRY',tw:tw('ELO · BRADLEY–TERRY'),s:4,n:4,hot:[4]});
    g += T(676,44,'duelo A × B; o juiz escolhe A (S = 1)',4,{c:'t2',size:10});
    g += T(676,62,`R${sb('','A')} = ${RA}, R${sb('','B')} = ${RB}, K = ${KF}`,4,{c:'t1',size:10.5});
    g += T(676,80,`E${sb('','A')} = 1 / (1 + 10^((R${sb('','B')}−R${sb('','A')})/400)) = ${nf(EAX,3)}`,4,{c:'t1',size:10});
    g += T(676,98,`R${sb('','A')}′ = ${RA} + ${KF}(1 − ${nf(EAX,3)}) = ${nf(RA2,1)}`,4,{c:'tmb',size:10.5});
    g += T(676,114,`R${sb('','B')}′ = ${RB} − ${nf(KF*(1-EAX),1)} = ${nf(RB2,1)}`,4,{c:'tmb',size:10.5});
    g += ln(672,126,930,126,4);
    g += T(676,144,`ranking após ${NG} duelos (simulação)`,4,{c:'tmb',size:10.5});
    const X4 = v => 740 + (v - 850) * .44;
    NAMES.forEach((nm,i)=>{ const y = 156 + i*24;
      g += T(676,y+12,nm,4,{c:'t1',size:10}) + rc(740,y,(ELOF[i]-850)*.44,15,4,'var(--bc)',.8) + T(Math.max(740+(ELOF[i]-850)*.44,X4(TRUE[i]))+8,y+12,n0(ELOF[i]),4,{c:'tmb'})
        + ln(X4(TRUE[i]),y-2,X4(TRUE[i]),y+17,4,{w:2,col:'#1d2733'}); });
    g += T(676,256,'traço preto: força verdadeira usada na simulação',4,{c:'t2',size:9.5});
    g += Bd(660,18,4);
    /* 5 · RAG */
    g += D.plate({x:18,y:292,w:282,h:250,label:'AVALIAÇÃO DE RAG',tw:tw('AVALIAÇÃO DE RAG'),s:5,n:5,hot:[5]});
    g += T(30,320,`trechos recuperados (K = ${KR}): relevante?`,5,{c:'t2',size:10});
    g += D.tokens({x:30,y:328,words:REL.map((_,i)=>'c'+(i+1)),w:44,h:22,gap:6,s:5,n:5});
    REL.forEach((v,i)=>{ g += T(52+i*50,368,v?'✓':'✗',5,{a:'middle',c:'tmb',size:13,fill:v?'#13917f':'#c2416b'}); });
    const rows = [[`fidelidade: ${SUP} de ${CLM} afirmações apoiadas`,FAITH,'#2f6db5'],[`precisão do contexto@${KR}: ordem dos relevantes`,CP,'#d9822b'],[`recall do contexto: ${GTC} de ${GT} frases do gabarito`,GTR,'#13917f']];
    rows.forEach((r,i)=>{ const y = 398 + i*36; g += T(30,y,r[0],5,{c:'t1',size:10}) + rc(30,y+6,r[1]*150,12,5,r[2]) + T(30+r[1]*150+6,y+16,nf(r[1],3),5,{c:'tmb'}); });
    g += T(30,520,'Ragas e ARES: um juiz de LLM extrai afirmações',5,{c:'t2',size:10});
    g += Bd(18,292,5);
    /* 6 · viés de posição */
    g += D.plate({x:330,y:292,w:300,h:250,label:'VIÉS DE POSIÇÃO',tw:tw('VIÉS DE POSIÇÃO'),s:3,n:3,hot:[3]});
    g += T(346,320,'o mesmo par, com a ordem trocada',3,{c:'t2',size:10});
    g += D.box({x:346,y:328,w:80,h:26,t:'(A, B)',s:3,n:3,badge:false,fs:11}) + D.box({x:440,y:328,w:80,h:26,t:'1ª posição',s:3,n:3,badge:false,fs:10.5,c:'gold'}) ;
    g += D.box({x:346,y:362,w:80,h:26,t:'(B, A)',s:3,n:3,badge:false,fs:11}) + D.box({x:440,y:362,w:80,h:26,t:'1ª posição',s:3,n:3,badge:false,fs:10.5,c:'gold'});
    g += T(530,345,'→ “A”',3,{c:'t1',size:10.5}) + T(530,379,'→ “B”',3,{c:'t1',size:10.5}) + T(346,404,'as duas ordens escolhem o 1º slot: empate',3,{c:'tmb',size:10});
    g += T(346,428,'% em que o juiz escolhe a 1ª posição',3,{c:'tmb',size:10.5});
    g += T(346,446,'sem viés (b = 0)',3,{c:'t1',size:10}) + rc(346,451,J0.first*200,12,3,'#9aa7b5') + T(346+J0.first*200+6,461,pc(J0.first),3,{c:'tmb'});
    g += T(346,482,`com viés (b = ${nf(BIAS,1)})`,3,{c:'t1',size:10}) + rc(346,487,J1.first*200,12,3,'#c2416b') + T(346+J1.first*200+6,497,pc(J1.first),3,{c:'tmb'});
    g += T(346,522,`média das ordens: ${pc(J1.one)} → ${pc(J1.two)} de concordância`,3,{c:'t2',size:10});
    g += Bd(330,292,3);
    g += D.edge([[630,417],[660,417]],{s:6,n:6});
    /* 7 · gate */
    g += D.plate({x:660,y:292,w:282,h:250,label:'GATE DE PROMOÇÃO',tw:tw('GATE DE PROMOÇÃO'),s:6,n:6,hot:[6]});
    const X6 = v => 690 + (v - .5) / .4 * 230;
    g += T(676,320,`tarefa-alvo, p̂ = ${pc(TK.p)}, limiar τ = ${Math.round(THR*100)}%`,6,{c:'tmb',size:10.5});
    g += T(676,344,`n = ${TK[2]}: LB = ${pc(TK.ci[0])} < τ`,6,{c:'t1',size:10}) + ln(X6(TK.ci[0]),360,X6(TK.ci[1]),360,6,{w:3,col:'#c2416b'}) + dot(X6(TK.p),360,6,'#c2416b');
    g += T(676,392,`n = ${NBIG}: LB = ${pc(CIBIG[0])} ≥ τ`,6,{c:'t1',size:10}) + ln(X6(CIBIG[0]),408,X6(CIBIG[1]),408,6,{w:3,col:'#13917f'}) + dot(X6(TK.p),408,6,'#13917f');
    g += ln(X6(THR),334,X6(THR),420,6,{dash:'4 3',col:'#1d2733',w:1.2});
    [.5,.7,.9].forEach(v => { g += T(X6(v),436,Math.round(v*100)+'%',6,{a:'middle',c:'t2',size:9.5,hot:[]}); });
    g += T(676,458,'promover se LB de Wilson ≥ τ e sem regressão',6,{c:'t1',size:10});
    g += D.box({x:676,y:470,w:250,h:56,t:'ship · iterar · rejeitar',sub:`com p̂ fixo, LB ≥ τ pede n ≈ ${nf(NNEED,0)}`,s:6,n:6,badge:false,c:'dark',fs:14,fs2:10});
    g += Bd(660,292,6);
    return g;
  },
  steps:[
    {t:'Benchmarks', d:'$\\hat p=k/n$', cap:`O capítulo separa três perguntas: capacidade <b>geral</b> (benchmarks amplos, comparáveis entre modelos), de <b>domínio</b> (conhecimento especializado) e da <b>tarefa-alvo</b> (o que o produto realmente executa). Um benchmark geral não prova que o modelo serve ao seu caso. Cada um vira uma acurácia p̂ = k/n; no exemplo, ${TIERS.map(t=>`${t[1]}/${t[2]} = ${pc(t.p)}`).join(', ')}.`,
      sym:[['k','acertos'],['n','itens avaliados'],['\\hat p','acurácia observada']], ex:`\\hat p=\\dfrac{${TK[1]}}{${TK[2]}}=${tx(TK.p,3)}`},
    {t:'Intervalo de Wilson', d:'$\\hat p\\pm z\\,\\mathrm{EP}$', cap:`Uma acurácia medida em n itens é uma estimativa, não um valor exato. O <b>intervalo de Wilson</b> a 95% (z = 1,96) é mais confiável que o de Wald perto de 0 e 1 e com n pequeno. Na tarefa-alvo (n = ${TK[2]}) o intervalo é [${pc(TK.ci[0])}; ${pc(TK.ci[1])}], largo; no benchmark geral (n = ${nf(TIERS[0][2],0)}) é bem mais estreito. Diferenças menores que a largura do intervalo não são evidência.`,
      sym:[['z','quantil normal (1,96 para 95%)'],['\\mathrm{LB}','limite inferior do intervalo']], ex:`\\mathrm{IC}=[${tx(TK.ci[0]*100,1)};\\,${tx(TK.ci[1]*100,1)}]\\%`, ms:5200},
    {t:'LLM-as-a-judge', d:'$v=J(q,a,b)$', cap:`Para respostas abertas, um LLM forte atua como <b>juiz</b>: recebe pergunta, duas respostas e critérios, e devolve um veredito estruturado. Mede-se a <b>concordância</b> com rótulos humanos (Zheng et al., 2023). Na simulação, o juiz com viés concorda com o rótulo em ${pc(J1.one)} dos ${nf(NJ,0)} pares (κ de Cohen = ${nf(KAPPA,2)}); sem calibrar o juiz contra humanos, o número não tem significado.`,
      sym:[['J','modelo juiz com prompt e rubrica'],['\\kappa','concordância além do acaso']], ex:`\\kappa=2p_o-1=${tx(KAPPA,2)}`},
    {t:'Viés de posição', d:'$\\bar s=\\tfrac12[s_{AB}+s_{BA}]$', cap:`Juízes tendem a favorecer a resposta que aparece <b>primeiro</b>. Na simulação, um viés b = ${nf(BIAS,1)} faz o juiz escolher a primeira posição em ${pc(J1.first)} dos casos, quando o esperado seria 50% (${pc(J0.first)} sem viés). A correção é julgar cada par <b>nas duas ordens</b> e usar a média: o termo b entra com sinais opostos e cancela, e a concordância sobe de ${pc(J1.one)} para ${pc(J1.two)}.`,
      sym:[['b','viés a favor do 1º slot'],['s(a|x,y)','escore do juiz para a resposta a']], ex:`\\Phi(b/\\sigma)\\approx${tx(J1.first*100,1)}\\%`},
    {t:'Elo e Bradley–Terry', d:'$E_A=\\sigma\\big(\\tfrac{\\ln10}{400}\\Delta R\\big)$', cap:`Comparações de pares viram um ranking pelo modelo de <b>Bradley–Terry</b>, que o <b>Elo</b> atualiza online. Com R<sub>A</sub> = ${RA} e R<sub>B</sub> = ${RB}, a chance esperada de A é E<sub>A</sub> = ${nf(EAX,3)}; se A vence, ganha K(1 − E<sub>A</sub>) = ${nf(KF*(1-EAX),1)} pontos e B perde o mesmo. Após ${NG} duelos simulados, os ratings já ordenam os quatro modelos, mas ainda oscilam em torno da força verdadeira.`,
      sym:[['R','rating (escala Elo)'],['K','passo de atualização'],['S','resultado: 1 vitória, 0 derrota']], ex:`E_A=${tx(EAX,3)},\\ R_A'=${tx(RA2,1)}`},
    {t:'Métricas de RAG', d:'fidelidade, precisão, recall', cap:`No RAG avalia-se o sistema, não só o modelo. <b>Fidelidade</b> (faithfulness): fração das afirmações da resposta apoiadas pelo contexto, aqui ${SUP}/${CLM} = ${nf(FAITH,2)}. <b>Precisão do contexto</b>: relevantes bem ranqueados entre os K = ${KR} trechos, aqui (1/1 + 2/3)/2 = ${nf(CP,3)}. <b>Recall do contexto</b>: frases do gabarito cobertas, ${GTC}/${GT} = ${nf(GTR,2)}. Ragas e ARES usam um juiz de LLM para extrair e verificar as afirmações.`,
      sym:[['P@k','precisão entre os k primeiros trechos'],['v_k','1 se o trecho k é relevante']], ex:`CP@${KR}=\\dfrac{1+2/3}{2}=${tx(CP,3)}`, ms:5200},
    {t:'Gate de promoção', d:'$\\mathrm{LB}\\ge\\tau$', cap:`A avaliação termina numa <b>decisão</b>: promover, iterar ou rejeitar. Regra usada aqui: o limite inferior do intervalo de Wilson da tarefa-alvo deve passar o limiar τ = ${Math.round(THR*100)}%, sem regressão nas demais métricas. Com p̂ = ${pc(TK.p)} e n = ${TK[2]}, LB = ${pc(TK.ci[0])} e o gate manda iterar; com o mesmo p̂ e n = ${NBIG}, LB = ${pc(CIBIG[0])} e passa. Pelo cálculo, o limiar exige n ≈ ${nf(NNEED,0)}.`,
      sym:[['\\tau','limiar mínimo de acurácia'],['\\varepsilon','regressão tolerada nas outras métricas']], ex:`\\mathrm{LB}(${TK[2]})=${tx(TK.ci[0]*100,1)}\\%<70\\%`, ms:5200}
  ],
  fm:[
    {n:0, tex:'\\hat p=\\dfrac{k}{n}=\\dfrac{1}{n}\\sum_{i=1}^{n}\\mathbb{1}[\\text{acerto}_i]', lbl:'acurácia no benchmark'},
    {n:1, tex:'\\mathrm{IC}_W=\\dfrac{\\hat p+\\frac{z^2}{2n}\\pm z\\sqrt{\\frac{\\hat p(1-\\hat p)}{n}+\\frac{z^2}{4n^2}}}{1+\\frac{z^2}{n}}', lbl:'intervalo de Wilson (z = 1,96)', hot:[1]},
    {n:2, tex:'v_i=J(q_i,a_i,b_i),\\qquad \\mathrm{acc}_J=\\dfrac1N\\sum_i\\mathbb{1}[v_i=h_i],\\qquad \\kappa=\\dfrac{p_o-p_e}{1-p_e}', lbl:'concordância do juiz com humanos'},
    {n:3, tex:'\\bar s(a)=\\tfrac12\\big[s(a\\mid a,b)+s(a\\mid b,a)\\big]', lbl:'média das duas ordens cancela o viés de posição'},
    {n:4, tex:"E_A=\\dfrac{1}{1+10^{(R_B-R_A)/400}},\\qquad R_A'=R_A+K\\,(S_A-E_A)", lbl:'Elo'},
    {n:4, tex:'P(i\\succ j)=\\dfrac{e^{\\beta_i}}{e^{\\beta_i}+e^{\\beta_j}}=\\sigma(\\beta_i-\\beta_j)', lbl:'Bradley–Terry (Elo é sua atualização online)'},
    {n:5, tex:'\\mathrm{Fid}=\\dfrac{N_{apoiadas}}{N_{afirm}},\\qquad \\mathrm{CP@}K=\\dfrac{\\sum_{k=1}^{K}P@k\\;v_k}{\\sum_{k=1}^{K}v_k}', lbl:'fidelidade e precisão do contexto'},
    {n:6, tex:'\\text{promover}\\iff \\mathrm{LB}_W(\\hat p_{tarefa})\\ge\\tau\\ \\wedge\\ \\min_g\\Delta_g\\ge-\\varepsilon', lbl:'gate de promoção'}
  ],
  charts:[
    {name:'IC de Wilson × n', prov:'calc', note:`<b>Cálculo exato</b> da meia-largura do intervalo de 95% em pontos percentuais em função do número de itens n, para três acurácias. Para p̂ = 74%, n = 200 dá ±${nf((wilson(148,200)[1]-wilson(148,200)[0])/2*100,1)} pp; para ±3 pp pelo intervalo de Wald seriam necessários n ≈ ${nf(Z*Z*.74*.26/.0009,0)}. A curva tracejada é o intervalo de Wald (p̂ = 74%), que subestima a incerteza com n pequeno.`,
      fn: api => { const ns = Array.from({length:48},(_,i)=>Math.round(20*Math.pow(250,i/47)));
        const hw = (p, f) => ns.map(n => { const ci = f(p*n, n); return [n, (ci[1]-ci[0])/2*100]; });
        return DL.C.lines({series:[{name:'Wilson, p̂ = 50%', pts:hw(.5,wilson), col:DL.SER[2], w:2.2},{name:'Wilson, p̂ = 74%', pts:hw(.74,wilson), col:DL.SER[0], w:2.4},{name:'Wilson, p̂ = 90%', pts:hw(.9,wilson), col:DL.SER[1], w:2.2},{name:'Wald, p̂ = 74%', pts:hw(.74,wald), col:DL.SER[0], w:1.6, dash:[5,4]}],
          xmin:20, xmax:5000, ymin:0, ymax:22, xlog:true, xt:[20,50,100,200,500,1000,2000,5000], xl:'itens avaliados n', yl:'meia-largura (pontos percentuais)', xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>'±'+nf(v,1)+' pp', marks:[{x:200,label:'n = 200'}]})(api); }},
    {name:'Convergência do Elo', prov:'sim', note:`<b>Simulação didática</b> com gerador semeado: 4 modelos de força verdadeira ${TRUE.join(', ')} (média 1000), ${NG} duelos entre pares aleatórios, resultado sorteado pela probabilidade verdadeira, K = ${K16}. Rating final: ${NAMES.map((n,i)=>n.slice(-1)+' '+n0(ELOF[i])).join(' · ')}. O Elo online ordena corretamente mas oscila; o ajuste de Bradley–Terry em lote (Chatbot Arena) dá estimativas mais estáveis.`,
      fn: api => DL.C.lines({series:NAMES.map((nm,i)=>({name:nm, pts:ELO.map((r,j)=>[j*10, r[i]]), col:DL.SER[i], w:2.2})),
        xmin:0, xmax:NG, ymin:750, ymax:1250, xl:'duelos', yl:'rating Elo', xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>nf(v,1), endLabels:true})(api)},
    {name:'Viés de posição do juiz', prov:'sim', note:`<b>Simulação didática</b> (${nf(NJ,0)} pares, semente fixa): a qualidade latente de cada resposta é N(0,1), o juiz vê a diferença com ruído N(0,1) mais um bônus b ao 1º slot, e o rótulo humano é o sinal da diferença verdadeira. Com b = ${nf(BIAS,1)}, a concordância cai a ${pc(J1.one)} numa ordem só e fica em ${pc(J1.two)} com a média das duas ordens, independente de b.`,
      fn: api => { const bs = Array.from({length:21},(_,i)=>i/10), rs = bs.map(b => judge(b));
        return DL.C.lines({series:[{name:'concordância, uma ordem', pts:bs.map((b,i)=>[b, rs[i].one*100]), col:DL.SER[4], w:2.4},{name:'concordância, média das duas ordens', pts:bs.map((b,i)=>[b, rs[i].two*100]), col:DL.SER[2], w:2.4},{name:'% da 1ª posição escolhida', pts:bs.map((b,i)=>[b, rs[i].first*100]), col:DL.SER[1], w:2, dash:[6,4]}],
          xmin:0, xmax:2, ymin:40, ymax:100, xl:'viés b (em desvios do ruído do juiz)', yl:'%', xf:v=>nf(v,1), yf:v=>nf(v,0), tf:v=>nf(v,1)+'%', marks:[{x:BIAS, label:'b = 0,6'}]})(api); }}
  ],
  cards:{
    oque:'Avaliação em duas frentes: do modelo (benchmarks gerais, de domínio e da tarefa-alvo, mais um juiz de LLM para respostas abertas) e do sistema RAG (retrieval, fidelidade e relevância), terminando num gate de promoção.',
    intuicao:'Toda métrica é uma média sobre uma amostra, então tem incerteza: antes de comparar dois modelos, pergunte se a diferença é maior que a largura do intervalo. E um juiz de LLM é um instrumento de medida que precisa ser calibrado contra humanos e corrigido de vieses.',
    quando:'Antes de promover qualquer versão (modelo, prompt ou índice) e continuamente em produção, como teste de regressão. É o cap. 7 do livro, aplicado ao TwinLlama e ao RAG do LLM Twin.',
    limite:'Benchmarks públicos vazam para o treino e saturam; juízes de LLM favorecem a 1ª posição, respostas longas e o próprio estilo; métricas de RAG dependem de um juiz que também erra. Intervalos de Wilson supõem itens independentes.',
    custo:'Barato para benchmarks de múltipla escolha; mais caro com juiz de LLM, que chama um modelo forte por par, e dobra ao julgar nas duas ordens. Rótulos humanos para calibrar o juiz são o item mais caro.'
  },
  refs:[
    {k:'paper', t:'Zheng, L. et al. (2023). Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena. NeurIPS 2023. arXiv:2306.05685.', u:'https://arxiv.org/abs/2306.05685'},
    {k:'paper', t:'Chiang, W.-L. et al. (2024). Chatbot Arena: An Open Platform for Evaluating LLMs by Human Preference. arXiv:2403.04132.', u:'https://arxiv.org/abs/2403.04132'},
    {k:'paper', t:'Es, S.; James, J.; Espinosa-Anke, L.; Schockaert, S. (2023). RAGAS: Automated Evaluation of Retrieval Augmented Generation. arXiv:2309.15217.', u:'https://arxiv.org/abs/2309.15217'},
    {k:'paper', t:'Saad-Falcon, J. et al. (2023). ARES: An Automated Evaluation Framework for Retrieval-Augmented Generation Systems. arXiv:2311.09476.', u:'https://arxiv.org/abs/2311.09476'},
    {k:'read', t:'Wilson, E. B. (1927). Probable Inference, the Law of Succession, and Statistical Inference. Journal of the American Statistical Association, 22(158), 209–212.', u:'https://doi.org/10.1080/01621459.1927.10502953'}
  ],
  books:[['llmhb','Cap. 7 — Evaluating LLMs'],['aieng','Metodologia de avaliação e AI as a judge'],['dmls','Avaliação offline e calibração']],
  flow:'evaluation'
});
})();
