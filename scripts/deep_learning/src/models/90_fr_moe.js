/* Mixture of Experts esparso — Shazeer et al. (2017, ICLR), GShard (Lepikhin et al., 2020) e Switch Transformer (Fedus, Zoph & Shazeer, 2021/JMLR 2022).
   Gráficos: roteamento simulado com e sem perda de balanceamento, parâmetros × custo (cálculo) e Tabela 9 do Switch Transformer. */
(function(){
const LG = [1.2,.3,2.1,.6,.9,1.7,.2,.5], LGM = 2.2;            /* logits do roteador para o token de exemplo */
const GV = [0,0,.62,0,0,.38,0,0];                               /* G(x) depois do top-2 + softmax */
const LOAD = [1,2,3,2,0,3,1,2];                                 /* ocupação das vagas (capacidade 3) */
const FC = [.04,.03,.46,.04,.02,.33,.04,.04], FB = [.13,.12,.13,.12,.12,.13,.12,.13];
const PC = [.06,.05,.38,.06,.04,.29,.06,.06], PB = [.13,.12,.13,.12,.12,.13,.12,.13];
const EY = i => 64+i*42;                                         /* topo do especialista i */
const bh = (v,max,h) => Math.max(1, h*Math.min(1, v/max));

DL.model({
  id:'moe', name:'Mixture of Experts', full:'Sparsely-Gated Mixture-of-Experts · Switch Transformer', year:2017,
  authors:'Noam Shazeer, Azalia Mirhoseini, Krzysztof Maziarz, Andy Davis, Quoc Le, Geoffrey Hinton & Jeff Dean', venue:'ICLR 2017 · Switch Transformer: JMLR 23 (2022)',
  fam:'fr', tipo:'sup', apps:['nlp'], parent:'transformer',
  summary:'Em vez de uma rede feed-forward densa, E especialistas e um roteador que envia cada token só aos k melhores. O número de parâmetros cresce com E, mas o custo por token fica quase constante: capacidade enorme com computação esparsa, desde que a carga entre especialistas seja equilibrada.',
  diaTitle:'camada MoE no lugar do FFN: roteador, top-k, especialistas, capacidade e balanceamento',
  vb:'0 0 960 470',
  legend:['box','op','edge'],
  diagram: D => {
    const sb = D.sb;
    let mini = '';
    for (let j=0;j<8;j++) mini += `<rect x="${55+j*21}" y="240" width="16" height="16" rx="3" fill="${j===2||j===5?'var(--bc)':'#fff'}" stroke="${j===2||j===5?'var(--bc)':'#b6c4d3'}" stroke-width="1.1"/>`;
    let lg = '';
    const bw = (80-7*3)/8;
    LG.forEach((v,i)=>{ const h = bh(v,LGM,48); lg += `<rect class="gr" id="moeLg${i}" x="${(426+i*(bw+3)).toFixed(1)}" y="${(198-h).toFixed(1)}" width="${bw.toFixed(2)}" height="${h.toFixed(1)}" rx="1.5" fill="var(--bc)" fill-opacity="${i===2||i===5?.95:.55}" ${D.dat({s:1,n:1,hot:[1,2],style:`transition-delay:${i*50}ms`})}/>`; });
    let gv = '';
    const gw = (40-7*2)/8;
    GV.forEach((v,i)=>{ const h = v ? bh(v,.62,48) : 1.2; gv += `<rect class="gr" x="${(660+i*(gw+2)).toFixed(1)}" y="${(198-h).toFixed(1)}" width="${gw.toFixed(2)}" height="${h.toFixed(1)}" rx="1" fill="var(--bc)" fill-opacity=".9" ${D.dat({s:3,n:3,style:`transition-delay:${i*50}ms`})}/>`; });
    let ex = '';
    for (let i=0;i<8;i++){
      const y = EY(i), cy = y+17, sel = i===2||i===5;
      ex += D.box({x:724,y,w:110,h:34,t:'',c:sel?'':'ghost',s:1,n:4,hot:sel?[4,5]:[],badge:false});
      ex += `<text class="t1" ${D.dat({s:1,n:4},[])} x="734" y="${cy+4.6}" style="font-size:12.5px${sel?'':';fill:#8a96a3'}">${sb('E',String(i+1))} · FFN</text>`;
      ex += `<g ${D.dat({s:5,n:5,hot:[5],style:`transition-delay:${i*45}ms`})}>` + [0,1,2].map(j=>`<rect x="${800+j*10}" y="${cy-4}" width="8" height="8" rx="1.5" fill="${j<LOAD[i]?'var(--bc)':'#fff'}" fill-opacity="${j<LOAD[i]?.85:1}" stroke="${j<LOAD[i]?'var(--bc)':'#b6c4d3'}"/>`).join('') + `</g>`;
    }
    const grp = (vals, x0, id) => { const w = (170-7*4)/8; return vals.map((v,i)=>{ const h = bh(v,.5,62); return `<rect class="gr" id="${id}${i}" x="${(x0+i*(w+4)).toFixed(1)}" y="${(414-h).toFixed(1)}" width="${w.toFixed(2)}" height="${h.toFixed(1)}" rx="2" fill="var(--bc)" fill-opacity="${id==='moeP'?.5:.85}" ${D.dat({s:6,n:6,style:`transition-delay:${i*45}ms`})}/>`; }).join(''); };
    const uni = 414-62*(1/8)/.5;
    return `
    <!-- BLOCO TRANSFORMER -->
    ${D.plate({x:20,y:36,w:230,h:420,label:'BLOCO TRANSFORMER',rep:'× N',s:0,n:0,hot:[0]})}
    ${D.tokens({x:36,y:414,words:['o','gato','dorme'],w:60,h:26,gap:8,s:0,n:0})}
    ${D.edge([[135,414],[135,390]],{s:0,n:0})}
    ${D.box({x:40,y:346,w:190,h:44,t:'Atenção multi-cabeça',sub:'autoatenção',fs:13,s:0,n:0,badge:false})}
    ${D.edge([[135,346],[135,332]],{s:0,n:0})}
    ${D.box({x:40,y:306,w:190,h:26,t:'Add & Norm',c:'gold',fs:12.5,s:0,n:0,badge:false})}
    ${D.edge([[135,306],[135,284]],{s:0,n:0})}
    ${D.box({x:40,y:180,w:190,h:104,t:'',s:0,n:0,hot:[0,1],id:'moeBlk'})}
    ${D.txt(135,206,'Camada MoE',{c:'t1',s:0,n:0,hot:[0,1]})}
    ${D.txt(135,223,'no lugar do FFN denso',{c:'t2',s:0,n:0})}
    <g ${D.dat({s:0,n:0,hot:[]})}>${mini}</g>
    ${D.txt(135,274,'roteador escolhe k = 2 de E = 8',{c:'tm',s:0,n:0,size:10})}
    ${D.edge([[135,180],[135,162]],{s:0,n:0})}
    ${D.box({x:40,y:136,w:190,h:26,t:'Add & Norm',c:'gold',fs:12.5,s:0,n:0,badge:false})}
    ${D.edge([[135,136],[135,66]],{s:0,n:0,label:'próximo bloco',lx:143,ly:104,la:'start'})}
    ${D.edge([[135,402],[30,402],[30,319],[40,319]],{s:0,n:0,dash:true,flow:false})}
    ${D.edge([[135,296],[30,296],[30,149],[40,149]],{s:0,n:0,dash:true,flow:false,label:'residual',lx:36,ly:173,la:'start'})}
    <g class="lbl" ${D.dat({s:1,n:1},[])}><path d="M230 180 L272 40 M230 284 L272 452" stroke="#9aa7b5" stroke-width="1" stroke-dasharray="3 3" fill="none"/></g>
    <!-- ZOOM -->
    ${D.plate({x:272,y:36,w:672,h:420,label:'CAMADA MoE · ZOOM',s:1,n:1,hot:[]})}
    ${D.txt(520,64,'E = 8 especialistas · k = 2 ativos por token',{c:'t2',s:1,n:1,hot:[1,4]})}
    ${D.vec({x:288,y:150,len:6,cell:13,gap:1,vals:[.8,.3,.6,.2,.9,.4],s:1,n:1,hot:[1]})}
    ${D.txt(283,196,'x',{c:'tx',a:'end',size:16,s:1,n:1})}
    ${D.edge([[303,174],[322,174]],{s:1,n:1})}
    ${D.box({x:322,y:150,w:92,h:48,t:'Roteador',sub:'x·'+sb('W','g'),fs:13,s:1,n:1})}
    ${D.edge([[414,174],[426,174]],{s:1,n:1,flow:false})}
    ${lg}
    ${D.txt(466,212,'logits s(x)',{c:'tm',s:1,n:1,size:10})}
    <!-- ruído -->
    ${D.edge([[294.5,235],[294.5,258],[322,258]],{s:2,n:2})}
    ${D.box({x:322,y:236,w:110,h:44,t:'Ruído',sub:'N(0,1) · softplus',fs:13,s:2,n:2})}
    ${D.edge([[506,174],[519,174]],{s:2,n:2,flow:false})}
    ${D.edge([[432,258],[532,258],[532,187]],{s:2,n:2,label:'x·'+sb('W','noise'),lx:482,ly:251})}
    ${D.op({x:532,y:174,r:13,t:'+',s:2,n:2})}
    <!-- top-k -->
    ${D.edge([[545,174],[566,174]],{s:3,n:3,label:'H(x)',lx:556,ly:166})}
    ${D.box({x:566,y:150,w:84,h:48,t:'Top-k',sub:'k = 2 · softmax',fs:13,fs2:10,s:3,n:3})}
    ${D.edge([[650,174],[660,174]],{s:3,n:3,flow:false})}
    ${gv}
    ${D.txt(680,212,'G(x)',{c:'tm',s:3,n:3,size:10})}
    <!-- especialistas -->
    ${ex}
    ${D.edge([[702,174],[712,174],[712,165],[724,165]],{s:4,n:4,r:4})}
    ${D.edge([[702,174],[712,174],[712,291],[724,291]],{s:4,n:4,r:4,label:'x',lx:706,ly:236,la:'end'})}
    ${D.edge([[834,165],[872,165],[872,215]],{s:4,n:4,label:'G'+sb('','3')+' = 0,62',lx:838,ly:157,la:'start'})}
    ${D.edge([[834,291],[872,291],[872,241]],{s:4,n:4,label:'G'+sb('','6')+' = 0,38',lx:838,ly:309,la:'start'})}
    ${D.op({x:872,y:228,r:13,t:'+',s:4,n:4})}
    ${D.edge([[885,228],[916,228]],{s:4,n:4})}
    ${D.txt(922,233,'y',{c:'tx',a:'start',size:17,s:4,n:4,hot:[4]})}
    <!-- capacidade -->
    ${D.txt(800,58,'vagas',{c:'tm',a:'start',s:5,n:5,hot:[5],size:10})}
    ${D.txt(820,414,'capacidade = T/E × fator (ex.: 1,25)',{c:'tm',s:5,n:5,hot:[5],size:10.5})}
    <g class="tok mask" ${D.dat({s:5,n:5,hot:[]})}><rect x="726" y="424" width="58" height="20" rx="4"/><text x="755" y="438" text-anchor="middle">token</text></g>
    ${D.txt(792,438,'excedente: descartado',{c:'t2',a:'start',s:5,n:5,size:10.5})}
    <!-- balanceamento -->
    ${D.box({x:288,y:304,w:400,h:140,t:'',s:6,n:6})}
    ${D.txt(300,324,'Perda de balanceamento (Switch)',{c:'t1',a:'start',size:12.5,s:6,n:6,hot:[6]})}
    ${D.txt(300,341,'L = α · N · Σ fᵢ · Pᵢ, α = 10⁻²',{c:'tm',a:'start',size:10.5,s:6,n:6})}
    ${grp(FB,304,'moeF')}${grp(PB,500,'moeP')}
    <g ${D.dat({s:6,n:6,hot:[]})}><path d="M300 ${uni.toFixed(1)} L478 ${uni.toFixed(1)} M496 ${uni.toFixed(1)} L674 ${uni.toFixed(1)}" stroke="#5f6b78" stroke-width="1" stroke-dasharray="3 3" fill="none"/></g>
    ${D.txt(389,431,'fᵢ: fração de tokens',{c:'tm',s:6,n:6,size:10})}${D.txt(585,431,'Pᵢ: prob. média do roteador',{c:'tm',s:6,n:6,size:10})}
    ${D.txt(682,uni+4,'1/N',{c:'tm',a:'end',s:6,n:6,size:9.5})}
    `;
  },
  tick:(t,k,svg)=>{
    if (k===2){
      svg.__lj = 1;
      const bw = (80-7*3)/8;
      LG.forEach((v,i)=>{ const r = svg.querySelector('#moeLg'+i); if (!r) return; const h = bh(Math.max(.05, v + .32*Math.sin(t/140+i*1.9) + .18*Math.sin(t/63+i*4.1)), LGM, 48); r.setAttribute('y', (198-h).toFixed(1)); r.setAttribute('height', h.toFixed(1)); });
    } else if (svg.__lj){ svg.__lj = 0; LG.forEach((v,i)=>{ const r = svg.querySelector('#moeLg'+i); if (!r) return; const h = bh(v,LGM,48); r.setAttribute('y', (198-h).toFixed(1)); r.setAttribute('height', h.toFixed(1)); }); }
    if (k===6){
      if (svg.__t6 == null) svg.__t6 = t;
      const u = DL.util.easeIO(Math.min(1, Math.max(0, (t-svg.__t6-600)/2600)));
      for (let i=0;i<8;i++){ [['moeF',FC,FB],['moeP',PC,PB]].forEach(([id,A,B])=>{ const r = svg.querySelector('#'+id+i); if (!r) return; const h = bh(A[i]+(B[i]-A[i])*u, .5, 62); r.setAttribute('y', (414-h).toFixed(1)); r.setAttribute('height', h.toFixed(1)); }); }
    } else svg.__t6 = null;
  },
  steps:[
    {t:'Onde fica', d:'MoE no lugar do FFN', cap:'Num Transformer, a rede feed-forward (FFN) de cada bloco concentra a maior parte dos parâmetros. A camada <b>Mixture of Experts</b> (MoE) troca esse FFN denso por E cópias independentes, os <b>especialistas</b> (<i>experts</i>), mais um roteador. No artigo original (2017) a camada ficava entre LSTMs; GShard e Switch Transformer a colocaram no lugar do FFN, a forma usada hoje.',
      sym:[['E','número de especialistas'],['k','especialistas ativos por token'],['\\operatorname{FFN}','rede feed-forward por posição']]},
    {t:'Roteador', d:'$s(x)=xW_g$', cap:'Para cada token, o roteador (<i>gating network</i>) é uma simples projeção linear x·W<sub>g</sub>: um escore por especialista. É a única parte que vê todos os especialistas; o resto da camada só será calculado para os escolhidos.',
      sym:[['W_g\\in\\mathbb{R}^{d\\times E}','pesos do roteador'],['s_i(x)','afinidade do token com o especialista i']], ex:'s(x)=(1{,}2;\\,0{,}3;\\,\\mathbf{2{,}1};\\,0{,}6;\\,0{,}9;\\,\\mathbf{1{,}7};\\,0{,}2;\\,0{,}5)'},
    {t:'Ruído', d:'$H(x)=xW_g+\\epsilon\\cdot\\operatorname{softplus}(xW_{\\text{noise}})$', cap:'Shazeer et al. somam um <b>ruído gaussiano treinável</b> aos escores (<i>noisy top-k gating</i>): a amplitude, softplus(x·W<sub>noise</sub>), é aprendida por token. O ruído faz especialistas “perdedores” ganharem tokens de vez em quando, o que ajuda o balanceamento no início do treino. Veja os escores tremerem.',
      sym:[['\\epsilon\\sim\\mathcal{N}(0,1)','ruído padrão'],['\\operatorname{softplus}(u)=\\ln(1+e^u)','amplitude positiva']]},
    {t:'Top-k + softmax', d:'$G(x)=\\operatorname{softmax}(\\operatorname{KeepTopK}(H,k))$', cap:'Só os k maiores escores sobrevivem; os demais viram −∞ e, depois da softmax, peso exatamente zero. Com k = 2 (GShard, Mixtral) o token vai a dois especialistas com pesos 0,62 e 0,38; o Switch Transformer simplifica para k = 1.',
      sym:[['\\operatorname{KeepTopK}','zera (−∞) fora do top-k'],['G(x)_i','peso do especialista i']], ex:'\\operatorname{softmax}(2{,}1;\\,1{,}7)=(0{,}60;\\,0{,}40)'},
    {t:'Especialistas', d:'$y=\\sum_i G_i(x)\\,E_i(x)$', cap:'O token é enviado (<i>dispatch</i>) só aos especialistas escolhidos; cada um é um FFN comum. A saída é a soma das respostas ponderada por G. Os outros seis especialistas nem são calculados: é isso que deixa o custo por token fixo enquanto o total de parâmetros cresce com E.',
      sym:[['E_i(x)','saída do especialista i (um FFN)'],['G_i(x)=0','especialista não calculado']], ex:'y=0{,}62\\,E_3(x)+0{,}38\\,E_6(x)'},
    {t:'Capacidade', d:'vagas por especialista', cap:'Em hardware, cada especialista recebe um <b>número fixo de vagas</b> por lote: capacidade = (tokens do lote / E) × fator de capacidade. Se um especialista lotar, o token excedente é descartado nessa camada e segue apenas pela conexão residual. Um fator maior desperdiça memória; menor descarta mais tokens.',
      sym:[['\\text{fator de capacidade}','folga sobre a divisão uniforme'],['T','tokens no lote']], ex:'\\tfrac{256}{8}\\times1{,}25=40\\text{ vagas}'},
    {t:'Balanceamento', d:'$\\alpha N\\sum_i f_iP_i$', cap:'Sem controle, o roteador entra num ciclo vicioso: especialistas que recebem mais tokens treinam mais, ficam melhores e recebem ainda mais (colapso). A <b>perda auxiliar de balanceamento</b> do Switch Transformer multiplica a fração de tokens f<sub>i</sub> pela probabilidade média P<sub>i</sub>; ela é mínima quando ambas valem 1/N. As barras mostram a carga se equilibrando.',
      sym:[['f_i','fração de tokens enviados a i'],['P_i','probabilidade média do roteador para i'],['\\alpha=10^{-2}','peso da perda auxiliar']], ex:'\\text{uniforme: }N\\sum_i\\tfrac1N\\cdot\\tfrac1N=1', ms:5200}
  ],
  fm:[
    {n:0, tex:'h\'=\\operatorname{LN}\\big(h+\\operatorname{MoE}(h)\\big)\\quad\\text{em vez de}\\quad\\operatorname{LN}\\big(h+\\operatorname{FFN}(h)\\big)', lbl:'a camada MoE ocupa o lugar do FFN do bloco'},
    {n:1, tex:'s(x)=x\\,W_g\\in\\mathbb{R}^{E}', lbl:'escores do roteador'},
    {n:2, tex:'H(x)_i=(xW_g)_i+\\mathcal{N}(0,1)\\cdot\\operatorname{softplus}\\big((xW_{\\text{noise}})_i\\big)', lbl:'noisy top-k gating (Shazeer et al., 2017)'},
    {n:3, tex:'G(x)=\\operatorname{softmax}\\big(\\operatorname{KeepTopK}(H(x),k)\\big)', lbl:'só k pesos não nulos'},
    {n:4, tex:'y=\\sum_{i=1}^{E}G(x)_i\\,E_i(x)', lbl:'soma ponderada só dos especialistas ativos', hot:[4,5]},
    {n:5, tex:'\\text{capacidade}=\\frac{\\text{tokens por lote}}{E}\\times\\text{fator de capacidade}', lbl:'vagas fixas por especialista (Switch)'},
    {n:6, tex:'\\mathcal{L}_{\\text{aux}}=\\alpha\\,N\\sum_{i=1}^{N}f_i\\,P_i,\\quad f_i=\\tfrac1T\\sum_{x}\\mathbb{1}\\{\\arg\\max p(x)=i\\},\\quad P_i=\\tfrac1T\\sum_x p_i(x)', lbl:'perda de balanceamento do Switch Transformer (N = número de especialistas)'}
  ],
  charts:[
    {name:'Roteamento ao vivo', prov:'sim', note:'Simulação estilizada: 256 tokens por lote, 8 especialistas, roteamento top-1, capacidade = 256/8 × 1,25 = 40 vagas. Cada especialista melhora com os tokens que já processou e o roteador passa a preferi-lo (reforço com retorno decrescente); sem a perda auxiliar, a carga colapsa em poucos especialistas e muitos tokens são descartados (parte clara acima da linha). Com a perda auxiliar, a carga se equilibra. ↻ recomeça.',
      fn: api => {
        const {ctx} = api, E = 8, T = 256, d = 6, CAP = Math.floor(1.25*T/E), MAX = 150, r = api.rng(3);
        const mu = Array.from({length:E},()=>Array.from({length:d},()=>api.gauss(r)));
        const pc = [1.5,1.25,1.1,1,.95,.85,.75,.6], ps = pc.reduce((a,b)=>a+b,0);
        const W0 = Array.from({length:d},()=>Array.from({length:E},()=>api.gauss(r)*.35));
        const mk = aux => ({aux, W:W0.map(row=>row.slice()), cum:new Array(E).fill(0), ba:new Array(E).fill(0), load:new Array(E).fill(0), drop:0});
        const A = mk(false), B = mk(true); let it = 0;
        function sample(){ const X = []; for (let n=0;n<T;n++){ let u = r()*ps, c = 0; while (u>pc[c]){ u -= pc[c]; c++; } X.push(mu[c].map(m=>m+.5*api.gauss(r))); } return X; }
        function route(R, X){
          const cnt = new Array(E).fill(0), P = new Array(E).fill(0);
          const bb = R.cum.map((c,i)=>.5*Math.log1p(c)+R.ba[i]);
          X.forEach(x=>{ const z = bb.map((b,i)=>b+x.reduce((s,v,j)=>s+v*R.W[j][i],0)); const m = Math.max(...z), e = z.map(v=>Math.exp(v-m)), s = e.reduce((a,c)=>a+c,0); e.forEach((v,i)=>P[i]+=v/s/T); cnt[z.indexOf(m)]++; });
          const f = cnt.map(c=>c/T);
          for (let i=0;i<E;i++){ R.cum[i] += f[i]; if (R.aux) R.ba[i] -= .5*(E*f[i]*P[i]*E - 1)/E; }
          R.load = cnt; R.drop = cnt.reduce((s,c)=>s+Math.max(0,c-CAP),0)/T;
        }
        function iter(){ const X = sample(); route(A, X); route(B, X); it++; }
        const F = api.frame({l:40, r:12, t:26, b:34, xmin:0, xmax:E, ymin:0, ymax:160, xticks:false, yt:[0,40,80,120,160], yl:'tokens por lote'});
        api.legend([{name:'sem perda auxiliar', col:DL.SER[1]},{name:'com perda auxiliar', col:DL.SER[0]},{name:'capacidade (40 vagas)', col:'#5f6b78', type:'dash'}]);
        let hov = null;
        function draw(){
          api.clear(); F.draw();
          const band = (F.x1-F.x0)/E, bw = Math.min(16, band*.36);
          for (let i=0;i<E;i++){
            const cx = F.x0+band*i+band/2;
            [[A,DL.SER[1],-1],[B,DL.SER[0],1]].forEach(([R,col,s])=>{
              const v = R.load[i], x = cx+s*(bw/2+1)-bw/2, vis = Math.min(v,160), y0 = F.Y(0), yc = F.Y(Math.min(vis,CAP)), yt = F.Y(vis);
              ctx.globalAlpha = hov!=null&&hov!==i?.45:1;
              if (vis>CAP){ ctx.save(); ctx.globalAlpha *= .35; api.rbar(x, yt, bw, yc-yt+2, col, false); ctx.restore(); ctx.fillStyle = col; ctx.fillRect(x, yc, bw, y0-yc); }
              else api.rbar(x, yt, bw, y0-yt, col, false);
              if (v>160){ ctx.fillStyle = '#fff'; ctx.fillRect(x-1, F.Y(150), bw+2, 3); }
              ctx.globalAlpha = 1;
            });
            api.text('E'+(i+1), cx, F.y1+14, {align:'center', size:10.5, col:hov===i?DL.TOK.t1:DL.TOK.t2, weight:hov===i?700:500});
          }
          ctx.save(); ctx.strokeStyle = '#5f6b78'; ctx.setLineDash([4,3]); ctx.beginPath(); ctx.moveTo(F.x0, Math.round(F.Y(CAP))+.5); ctx.lineTo(F.x1, Math.round(F.Y(CAP))+.5); ctx.stroke(); ctx.restore();
          api.text(`iteração ${it} · descartados: sem aux ${api.nf(A.drop*100,0)}% · com aux ${api.nf(B.drop*100,0)}%`, F.x0, 13, {size:10.5, col:DL.TOK.t1, weight:700});
        }
        api.loop(()=>{
          if (it>=MAX){ draw(); return false; }
          const n = api.STILL ? MAX : 1; for (let q=0;q<n && it<MAX;q++) iter();
          draw();
          if (it>=MAX) api.table(['Especialista','sem perda auxiliar','com perda auxiliar','capacidade'], A.load.map((v,i)=>['E'+(i+1), String(v), String(B.load[i]), String(CAP)]));
          return it<MAX;
        });
        api.table(['Especialista','sem perda auxiliar','com perda auxiliar','capacidade'], []);
        api.hover((x,y)=>{ const band = (F.x1-F.x0)/E, i = x==null?-1:Math.floor((x-F.x0)/band); hov = i>=0&&i<E ? i : null; draw(); if (hov!=null) api.tip(`<b>Especialista ${hov+1}</b><br>sem perda auxiliar: ${A.load[hov]} tokens${A.load[hov]>CAP?` (${A.load[hov]-CAP} descartados)`:''}<br>com perda auxiliar: ${B.load[hov]} tokens${B.load[hov]>CAP?` (${B.load[hov]-CAP} descartados)`:''}<br>capacidade: ${CAP}`, x, y); else api.untip(); });
        return {stop(){ it = MAX; }};
      }},
    {name:'Parâmetros × custo', prov:'calc', note:'Camada MoE com especialistas do tamanho do FFN do T5-Base (d = 768, d<sub>ff</sub> = 3 072, 2·d·d<sub>ff</sub> ≈ 4,7 milhões de pesos cada) mais o roteador (d·E). Os parâmetros totais crescem linearmente com E; os ativos por token, que determinam os FLOPs (≈ 2 por peso ativo), quase não mudam. Escalas logarítmicas.',
      fn: api => {
        const d = 768, dff = 3072, P = 2*d*dff, Es = [1,2,4,8,16,32,64,128,256,512,1024,2048];
        const fm = v => v>=1e9 ? api.nf(v/1e9, v>=1e10?0:1)+' bi' : api.nf(v/1e6, v>=1e7?0:1)+' mi';
        return DL.C.lines({xmin:1, xmax:2048, ymin:1e6, ymax:2e10, xlog:true, ylog:true, xl:'número de especialistas E', yl:'parâmetros', l:52, endLabels:false,
          xt:[1,4,16,64,256,1024], xf:v=>String(v), yt:[1e6,1e7,1e8,1e9,1e10], yf:v=>v>=1e9?(v/1e9)+' bi':(v/1e6)+' mi', tf:fm, dur:2000,
          marks:[{x:128, label:'Switch-Base: E = 128'}],
          series:[{name:'parâmetros totais da camada', pts:Es.map(E=>[E, E*P+d*E]), col:DL.SER[3]},
                  {name:'ativos por token, k = 2', pts:Es.filter(E=>E>=2).map(E=>[E, 2*P+d*E]), col:DL.SER[1]},
                  {name:'ativos por token, k = 1 (Switch)', pts:Es.map(E=>[E, P+d*E]), col:DL.SER[0]}]})(api);
      }},
    {name:'Switch × T5 (Tabela 9)', prov:'paper', note:'Parâmetros e FLOPs por sequência dos modelos densos T5 e dos Switch Transformers (Tabela 9 de Fedus, Zoph & Shazeer, 2022). Com o mesmo custo por sequência, o Switch tem cerca de 35 vezes mais parâmetros; o Switch-C chega a 1,6 trilhão de parâmetros com 2 048 especialistas e foi 4× mais rápido que o T5-XXL para atingir a mesma perplexidade.',
      fn: api => {
        const {ctx} = api;
        const T5 = [['T5-Base',124e9,.2e9],['T5-Large',425e9,.7e9],['T5-XXL',6.3e12,11e9]];
        const SW = [['Switch-Base',124e9,7e9],['Switch-Large',425e9,26e9],['Switch-XXL',6.3e12,395e9],['Switch-C',890e9,1571e9]];
        const big = v => v>=1e12 ? api.nf(v/1e12, v%1e12?1:0)+' tri' : v>=1e9 ? api.nf(v/1e9, v<1e10&&v%1e9?1:0)+' bi' : api.nf(v/1e6,0)+' mi';
        const F = api.frame({l:52, r:14, t:14, b:36, xmin:5e10, xmax:2e13, ymin:1e8, ymax:1e13, xlog:true, ylog:true, xt:[1e11,1e12,1e13], xf:v=>big(v), yt:[1e8,1e9,1e10,1e11,1e12,1e13], yf:v=>big(v), xl:'FLOPs por sequência (custo)', yl:'parâmetros', xgrid:true});
        api.legend([{name:'T5 (denso)', col:DL.SER[0], type:'dt'},{name:'Switch Transformer (MoE)', col:DL.SER[1], type:'dt'}]);
        api.table(['Modelo','Parâmetros','FLOPs/seq'], [...T5, ...SW].map(m=>[m[0], big(m[2]), big(m[1])]));
        const t0 = api.now(); let hp = null; const geo = [];
        function draw(){
          const t = (api.now()-t0)/1600, p = api.STILL?1:api.easeIO(t); api.clear(); F.draw(); geo.length = 0;
          T5.forEach((m,i)=>{ const s = SW[i], x = F.X(m[1]), y0 = F.Y(m[2]), y1 = F.Y(m[2]*Math.pow(s[2]/m[2], p));
            ctx.save(); ctx.strokeStyle = '#9aa7b5'; ctx.setLineDash([3,3]); ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke(); ctx.restore();
            if (p>=1) api.text('×'+api.nf(s[2]/m[2],0), x+6, (y0+y1)/2+4, {size:10.5, col:DL.TOK.t2, weight:700}); });
          [[T5,DL.SER[0]],[SW,DL.SER[1]]].forEach(([G,col],gi)=>G.forEach(m=>{
            const isSw = gi===1, yv = isSw ? m[2] : m[2], tx = F.X(m[1]);
            let ty; if (isSw && m[0]!=='Switch-C'){ const b = T5.find(q=>q[1]===m[1]); ty = F.Y(b[2]*Math.pow(m[2]/b[2], p)); } else ty = F.Y(yv);
            if (!isSw || m[0]!=='Switch-C' || p>=1){ api.dot(tx, ty, hp&&hp.m===m?5.5:4.5, col); geo.push({x:tx, y:ty, m, col}); }
            if (p>=1) api.text(m[0], tx+(m[0]==='T5-XXL'||m[0]==='Switch-XXL'?-7:7), ty+4, {size:10.5, col:DL.TOK.t1, weight:600, align:m[0]==='T5-XXL'||m[0]==='Switch-XXL'?'right':'left'});
          }));
          return t<1.1;
        }
        api.loop(draw);
        api.hover((x,y)=>{ let b = null, bd = 196; if (x!=null) geo.forEach(g=>{ const dd = (g.x-x)**2+(g.y-y)**2; if (dd<bd){ bd = dd; b = g; } }); hp = b; draw(); if (b) api.tip(`<b>${b.m[0]}</b><br>parâmetros: ${big(b.m[2])}<br>FLOPs por sequência: ${big(b.m[1])}`, x, y); else api.untip(); });
        return {};
      }}
  ],
  cards:{
    oque:'Camada com E redes especialistas e um <b>roteador</b> que ativa só k delas por token (computação condicional). Nos Transformers, substitui o FFN de cada bloco ou de blocos alternados.',
    intuicao:'Um hospital com muitos especialistas e uma triagem: cada paciente (token) passa só pelos dois médicos mais indicados. O hospital pode ter centenas de especialistas sem que cada atendimento fique mais caro, desde que a triagem não mande todo mundo para o mesmo consultório.',
    quando:'Modelos de linguagem muito grandes em que o orçamento de computação por token é o limite, mas há memória para muitos parâmetros: Switch Transformer, GShard, Mixtral 8×7B (47 bilhões de parâmetros, 13 bilhões ativos por token).',
    limite:'Treino instável e sensível ao balanceamento; comunicação entre dispositivos (cada especialista em uma GPU) vira gargalo; todos os parâmetros precisam ficar em memória; tokens descartados e roteamento difícil de interpretar.',
    custo:'Parâmetros ≈ E × (parâmetros de um FFN); FLOPs por token ≈ k × FLOPs de um FFN + roteador (d·E). Memória total cresce com E, computação não.'
  },
  refs:[
    {k:'paper', t:'Shazeer, N.; Mirhoseini, A.; Maziarz, K.; Davis, A.; Le, Q.; Hinton, G.; Dean, J. (2017). Outrageously large neural networks: the sparsely-gated mixture-of-experts layer. ICLR. arXiv:1701.06538.', u:'https://arxiv.org/abs/1701.06538'},
    {k:'paper', t:'Fedus, W.; Zoph, B.; Shazeer, N. (2022). Switch Transformers: scaling to trillion parameter models with simple and efficient sparsity. JMLR, 23(120), 1–39. arXiv:2101.03961.', u:'https://arxiv.org/abs/2101.03961'},
    {k:'paper', t:'Lepikhin, D. et al. (2021). GShard: scaling giant models with conditional computation and automatic sharding. ICLR. arXiv:2006.16668.', u:'https://arxiv.org/abs/2006.16668'},
    {k:'paper', t:'Jacobs, R. A.; Jordan, M. I.; Nowlan, S. J.; Hinton, G. E. (1991). Adaptive mixtures of local experts. Neural Computation, 3(1), 79–87.', u:'https://doi.org/10.1162/neco.1991.3.1.79'},
    {k:'paper', t:'Jiang, A. Q. et al. (2024). Mixtral of experts. arXiv:2401.04088.', u:'https://arxiv.org/abs/2401.04088'}
  ],
  books:[['goodfellow','Cap. 12 — Applications (12.1.5 Dynamic Structure)'],['murphy1','Cap. 13 — Neural Networks for Tabular Data (mixtures of experts)'],['prince','Cap. 12 — Transformers']]
});
})();
