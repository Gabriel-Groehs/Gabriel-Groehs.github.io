/* ResNet — He, Zhang, Ren & Sun (2015/2016), CVPR 2016. Diagrama: bloco residual da Fig. 2 com atalho identidade e
   gradiente pelos dois caminhos, faixa da ResNet-34 (Tabela 1: 3, 4, 6, 3 blocos; 64–512 canais), projeções W_s,
   gargalo 1×1-3×3-1×1 (Fig. 5) e custo em FLOPs. Gráficos: CIFAR-10 (Tabela 6), plana × residual no ImageNet
   (Tabela 2) e contagem exata de caminhos (2^n) que o atalho cria. */
(function(){
const f1 = v => Math.round(v*10)/10;
const CY = 140;                                  /* eixo da faixa ResNet-34 */
const ST = [{n:3, c:64, h:40, sp:'56×56', k:'conv2_x'},{n:4, c:128, h:52, sp:'28×28', k:'conv3_x'},{n:6, c:256, h:64, sp:'14×14', k:'conv4_x'},{n:3, c:512, h:76, sp:'7×7', k:'conv5_x'}];
const BX0 = 430, PITCH = 28, BW = 18;
const FLOP = [['VGG-19',19.6],['ResNet-18',1.8],['ResNet-34',3.6],['ResNet-50',3.8],['ResNet-101',7.6],['ResNet-152',11.3]];
/* Tabela 6 (CIFAR-10, erro de teste %) */
const C10 = [{L:20,p:.27,e:8.75},{L:32,p:.46,e:7.51},{L:44,p:.66,e:7.17},{L:56,p:.85,e:6.97},{L:110,p:1.7,e:6.43,sd:'6,61 ± 0,16'},{L:1202,p:19.4,e:7.93}];
const C10R = [{t:'Maxout',e:9.38},{t:'NIN',e:8.81},{t:'DSN',e:8.22},{t:'Highway (19)',e:7.54}];
const C10X = [['FitNet (19 camadas, 2,5M)','8,39'],['Highway (32 camadas, 1,25M)','8,80']];

DL.model({
  id:'resnet', name:'ResNet', full:'Deep Residual Learning for Image Recognition', year:2015,
  authors:'Kaiming He, Xiangyu Zhang, Shaoqing Ren & Jian Sun', venue:'CVPR 2016 (arXiv:1512.03385)',
  fam:'cnn', tipo:'sup', apps:['vis'], parent:'alexnet',
  summary:'Em vez de pedir a cada bloco que aprenda o mapeamento inteiro, a ResNet pede só o resíduo F(x) e soma a entrada de volta por um atalho: y = F(x) + x. Com isso, redes de 152 camadas passaram a treinar melhor que as rasas, e um comitê delas venceu o ILSVRC-2015 com 3,57% de erro top-5.',
  diaTitle:'bloco residual, ResNet-34 e gargalo (Fig. 2, Tabela 1 e Fig. 5)',
  vb:'0 0 960 480',
  legend:['box','op','edge','grad'],
  diagram: D => {
    /* ---------- bloco residual (Fig. 2) ---------- */
    const blk = `
    ${D.plate({x:20,y:34,w:300,h:332,label:'BLOCO RESIDUAL · FIG. 2',s:0,n:0,hot:[0,1,2,3]})}
    ${D.op({x:130,y:72,r:14,t:'x',s:0,n:0})}
    ${D.txt(150,55,'56×56×64',{c:'tm',size:10,a:'start',s:0,n:0})}
    ${D.edge([[130,86],[130,103]],{s:0,n:0})}
    ${D.box({x:70,y:104,w:120,h:38,t:'camada de pesos',sub:'3×3, 64 · BN',fs:12.5,s:0,hot:[0,1]})}
    ${D.edge([[130,142],[130,155]],{s:0,n:0,flow:false})}
    ${D.box({x:100,y:156,w:60,h:22,t:'ReLU',fs:11,rx:5,s:0,hot:[0,1]})}
    ${D.edge([[130,178],[130,193]],{s:0,n:0,flow:false})}
    ${D.box({x:70,y:194,w:120,h:38,t:'camada de pesos',sub:'3×3, 64 · BN',fs:12.5,s:0,hot:[0,1]})}
    ${D.brace({y1:104,y2:232,x:196,label:'F(x)',c:'tmb',s:1,n:1})}
    ${D.edge([[130,232],[130,251]],{s:0,n:0,label:'F(x)',lx:136,ly:246,la:'start'})}
    ${D.op({x:130,y:266,r:14,t:'+',s:2,n:2})}
    ${D.edge([[130,280],[130,293]],{s:2,n:2,flow:false})}
    ${D.box({x:100,y:294,w:60,h:22,t:'ReLU',fs:11,rx:5,s:2,hot:[2]})}
    ${D.edge([[130,316],[130,338]],{s:2,n:2})}
    ${D.txt(130,356,'y = F(x) + x',{c:'tmb',s:2,n:2,hot:[2],size:12.5})}
    ${D.edge([[144,72],[262,72],[262,266],[144,266]],{s:2,n:2,thick:true,r:12,flow:2})}
    <g transform="rotate(90 280 170)">${D.txt(280,170,'atalho identidade: x',{c:'tmb',s:2,n:2,hot:[2],size:11.5})}</g>
    <!-- gradiente de volta: pelo atalho (×1) e pelas camadas (×∂F/∂x) -->
    ${D.edge([[146,256],[248,256],[248,84],[146,84]],{s:3,n:3,grad:true,r:10,flow:2})}
    ${D.txt(204,63,'× 1',{c:'tmb',s:3,n:3,hot:[3],size:12})}
    ${D.edge([[116,262],[46,262],[46,76],[116,76]],{s:3,n:3,grad:true,r:10})}
    <g transform="rotate(-90 36 170)">${D.txt(36,170,'× ∂F/∂x',{c:'tmb',s:3,n:3,hot:[3],size:11.5})}</g>
    ${D.txt(196,246,'∂L/∂y',{c:'tm',a:'start',s:3,n:3,hot:[3],size:10.5})}`;
    /* ---------- plana × residual (Tabela 2) ---------- */
    const tab2 = `
    ${D.plate({x:20,y:386,w:300,h:80,label:'PLANA × RESIDUAL · TABELA 2',s:0,n:0,hot:[0]})}
    ${D.txt(34,412,'erro top-1 no ImageNet (validação, 10 recortes), camadas',{c:'t2',a:'start',s:0,n:0,size:10})}
    ${D.txt(34,434,'plana',{c:'tmb',a:'start',s:0,n:0,size:11.5})}${D.txt(98,434,'18 → 34',{c:'t2',a:'start',s:0,n:0,size:10.5})}${D.txt(150,434,'27,94 → 28,54%',{c:'t1',a:'start',s:0,n:0,size:11})}${D.txt(306,434,'▲ pior',{c:'t1',a:'end',s:0,n:0,size:10.5,fill:'#b0413e',w:700})}
    ${D.txt(34,454,'residual',{c:'tmb',a:'start',s:0,n:0,size:11.5})}${D.txt(98,454,'18 → 34',{c:'t2',a:'start',s:0,n:0,size:10.5})}${D.txt(150,454,'27,88 → 25,03%',{c:'t1',a:'start',s:0,n:0,size:11})}${D.txt(306,454,'▼ melhor',{c:'t1',a:'end',s:0,n:0,size:10.5,fill:'#2e7d4f',w:700})}`;
    /* ---------- faixa ResNet-34 (Tabela 1) ---------- */
    let strip = `
    ${D.plate({x:340,y:34,w:604,h:200,label:'RESNET-34 · TABELA 1',s:4,n:4,hot:[4,5]})}
    ${D.edge([[392,CY],[900,CY]],{s:4,n:4,flow:3,r:0})}
    ${D.box({x:352,y:CY-36,w:38,h:72,t:'conv1',sub:'7×7',fs:10.5,fs2:9.5,rx:4,s:4,n:4})}
    ${D.box({x:400,y:CY-26,w:20,h:52,t:'',rx:3,s:4,hot:[4]})}
    ${D.txt(371,CY+52,'64, /2',{c:'tm',size:10,s:4,n:4})}${D.txt(371,CY+64,'112×112',{c:'tm',size:10,s:4,n:4})}
    ${D.txt(410,CY+52,'pool',{c:'tm',size:10,s:4,n:4})}${D.txt(410,CY+64,'/2',{c:'tm',size:10,s:4,n:4})}`;
    let i = 0;
    ST.forEach((S, si)=>{
      const x0 = BX0 + i*PITCH;
      for (let b=0; b<S.n; b++, i++){
        const x = BX0 + i*PITCH, top = CY - S.h/2, proj = b===0 && si>0;
        strip += `<rect class="grx" x="${x}" y="${top}" width="${BW}" height="${S.h}" rx="3" fill="var(--bc)" fill-opacity="${.22+.16*si}" stroke="var(--bc)" stroke-width="1.1" ${D.dat({s:4,n:4,hot:[4],style:`transition-delay:${i*40}ms`})}/>`;
        strip += D.arc([x-5, top+1], [x+BW+5, top+1], {bend:-15, s:proj?5:4, n:proj?5:4, op:.95, w:proj?2.4:1.4});
        if (proj) strip += D.txt(x+BW/2, top-15, 'W'+'<tspan dy="3" font-size="75%">s</tspan>', {c:'tmb', s:5, n:5, hot:[5], size:11});
      }
      const xm = (x0 + BX0 + (i-1)*PITCH + BW)/2;
      strip += D.txt(xm, CY+52, S.k, {c:'tmb', s:4, n:4, hot:[4], size:10.5}) + D.txt(xm, CY+65, `×${S.n} · ${S.c}`, {c:'tm',size:10, s:4, n:4}) + D.txt(xm, CY+77, S.sp, {c:'tm',size:10, s:4, n:4});
    });
    strip += `
    ${D.box({x:876,y:CY-20,w:16,h:40,t:'',rx:3,s:4,hot:[4]})}
    ${D.txt(884,CY+52,'média',{c:'tm',size:10,s:4,n:4})}
    ${D.edge([[892,CY],[903,CY]],{s:4,n:4,flow:false})}
    ${D.box({x:904,y:CY-40,w:30,h:80,t:'fc',sub:'1000',fs:11,fs2:9,rx:4,s:4,hot:[4]})}
    ${D.txt(600,58,'34 = conv1 + 2 × (3 + 4 + 6 + 3) + fc',{c:'tm',s:4,n:4,hot:[4],size:10.5})}
    ${D.txt(BX0+3*PITCH+BW/2,CY+92,'/2 por conv 3×3 de passo 2 no 1º bloco de cada estágio',{c:'tm',a:'start',s:5,n:5,hot:[5],size:10})}`;
    /* ---------- gargalo (Fig. 5, direita) ---------- */
    const bott = `
    ${D.plate({x:340,y:254,w:300,h:212,label:'GARGALO · RESNET-50/101/152',s:6,n:6,hot:[6]})}
    ${D.txt(430,281,'entrada 256-d',{c:'tmb',s:6,n:6,hot:[6],size:11})}
    ${D.edge([[430,286],[430,295]],{s:6,n:6,flow:false})}
    ${D.box({x:390,y:296,w:80,h:26,t:'1×1, 64',fs:12,rx:5,s:6,n:6})}
    ${D.edge([[430,322],[430,333]],{s:6,n:6,label:'ReLU',lx:436,ly:331,la:'start'})}
    ${D.box({x:390,y:334,w:80,h:26,t:'3×3, 64',fs:12,rx:5,s:6,hot:[6]})}
    ${D.edge([[430,360],[430,371]],{s:6,n:6,label:'ReLU',lx:436,ly:369,la:'start'})}
    ${D.box({x:378,y:372,w:104,h:26,t:'1×1, 256',fs:12,rx:5,s:6,hot:[6]})}
    ${D.edge([[430,398],[430,413]],{s:6,n:6})}
    ${D.op({x:430,y:426,r:12,t:'+',s:6,n:6})}
    ${D.edge([[430,438],[430,456]],{s:6,n:6})}
    ${D.edge([[476,281],[540,281],[540,426],[443,426]],{s:6,n:6,thick:true,r:10,flow:2})}
    <g transform="rotate(90 552 354)">${D.txt(552,354,'identidade',{c:'tmb',s:6,n:6,hot:[6],size:11})}</g>
    ${D.txt(476,312,'reduz',{c:'tm',a:'start',s:6,n:6,size:9.5})}
    ${D.txt(488,388,'restaura',{c:'tm',a:'start',s:6,n:6,size:9.5})}
    ${['pesos:','69 632','(1×1·3×3·1×1)','≈ bloco básico','64-d: 73 728'].map((t,j)=>D.txt(566,306+j*15,t,{c:j===1?'tmb':'t2',a:'start',s:6,n:6,hot:j===1?[6]:[],size:j===1?12:9.5})).join('')}`;
    /* ---------- custo em FLOPs ---------- */
    const fl = `
    ${D.plate({x:656,y:254,w:288,h:212,label:'CUSTO POR IMAGEM · FLOPs',s:4,n:4,hot:[4,6]})}
    ${FLOP.map((r,j)=>{ const y = 282+j*24, w = r[1]*7.4, gray = j===0;
      return D.txt(670,y+9,r[0],{c:gray?'t2':'t1',a:'start',s:4,n:4,size:10.5}) +
        `<rect class="grx" x="740" y="${y}" width="${f1(w)}" height="12" rx="2" fill="${gray?'#8a96a3':'var(--bc)'}" fill-opacity="${gray?.7:.85}" ${D.dat({s:4,n:4,hot:[],style:`transition-delay:${j*70}ms`})}/>` +
        D.txt(f1(746+w),y+10,(String(r[1]).replace('.',','))+' bi',{c:'tm',a:'start',s:4,n:4,size:10}); }).join('')}
    ${D.txt(670,438,'multiplica-somas por imagem 224×224 (Tabela 1).',{c:'t2',a:'start',s:4,n:4,size:10})}
    ${D.txt(670,453,'A ResNet-152 é 8× mais funda que a VGG-19 e mais barata.',{c:'t2',a:'start',s:4,n:4,size:10})}`;
    return blk + tab2 + strip + bott + fl;
  },
  onStep:(k,svg)=>{ svg.querySelectorAll('path.cv[data-s], g.ed[data-s]').forEach(e=>{ e.style.opacity = +e.dataset.s <= k ? '' : '0'; }); },
  steps:[
    {t:'O problema: degradação', d:'mais camadas, mais erro', cap:'Antes da ResNet, empilhar mais camadas numa rede “plana” piorava o resultado: a de 34 camadas erra mais que a de 18 <b>até no treino</b>. Logo não é sobreajuste. Também não é gradiente sumindo, já que há normalização em lote (BN) após cada convolução. Os autores chamam isso de <b>degradação</b>: o otimizador não consegue encontrar uma solução que, em tese, existe (as camadas extras poderiam ser a identidade).',
      sym:[['H(x)','mapeamento que um bloco deveria aprender'],['\\text{plain-}34','pilha simples de 34 camadas']], ex:'27{,}94\\%\\to28{,}54\\%\\;\\;(\\text{plana, }18\\to34)'},
    {t:'Aprender o resíduo', d:'$F(x)=H(x)-x$', cap:'A ideia: em vez de pedir às duas camadas que aprendam H(x) diretamente, pedir só a <b>diferença</b> F(x) = H(x) − x. Se a melhor coisa a fazer for não mexer na entrada, basta levar os pesos a zero (F = 0), o que é muito mais fácil do que fazer uma pilha não linear imitar a identidade. Cada “camada de pesos” é uma convolução 3×3 seguida de BN.',
      sym:[['F(x,\\{W_i\\})','resíduo aprendido pelas duas camadas'],['\\sigma','ReLU']], ex:'H(x)=x\\;\\Rightarrow\\;F(x)=0\\;\\;(W_i\\to0)'},
    {t:'Atalho identidade', d:'$y=F(x)+x$', cap:'A entrada x pula as duas camadas por um <b>atalho</b> e é somada à saída delas, elemento a elemento; a ReLU vem depois da soma. O atalho identidade <b>não tem parâmetros nem custo</b> (só a soma), então redes plana e residual de mesma profundidade têm o mesmo número de pesos, o que tornou a comparação da Tabela 2 justa.',
      sym:[['x','atalho: passa a entrada sem mudança'],['\\oplus','soma elemento a elemento']], ex:'y=\\sigma\\big(F(x)+x\\big)'},
    {t:'Gradiente pelo atalho', d:'$\\partial L/\\partial x$', cap:'Na volta, a regra da cadeia dá dois caminhos: pelas camadas (× ∂F/∂x) e <b>pelo atalho (× 1)</b>. O termo 1 garante que o sinal de erro chegue às camadas iniciais sem ser multiplicado por dezenas de jacobianos. Empilhando n blocos, o produto dos fatores (1 + ∂F/∂x) se abre numa soma de 2ⁿ caminhos (gráfico “Caminhos”). A forma limpa dessa conta é a do artigo seguinte dos mesmos autores, com a ReLU antes da soma.',
      sym:[['1','caminho direto pelo atalho'],['\\partial F/\\partial x','caminho pelas camadas do bloco']], ex:'(1+a_1)(1+a_2)(1+a_3)=1+\\textstyle\\sum a_i+\\sum a_ia_j+a_1a_2a_3'},
    {t:'ResNet-34', d:'3 + 4 + 6 + 3 blocos', cap:'A rede completa: <b>conv1 7×7 com passo 2</b> e 64 canais, max-pool 3×3 com passo 2, e quatro estágios de blocos residuais com <b>64, 128, 256 e 512 canais</b> (3, 4, 6 e 3 blocos), sobre mapas de 56, 28, 14 e 7 pixels. No fim, média global e uma camada densa de 1000 saídas. São 3,6 bilhões de FLOPs, 18% da VGG-19.',
      sym:[['\\times3,\\times4,\\times6,\\times3','blocos por estágio'],['/2','resolução cai à metade a cada estágio']], ex:'1+2\\,(3+4+6+3)+1=34\\text{ camadas com pesos}'},
    {t:'Atalho de projeção', d:'$y=F(x)+W_sx$', cap:'No primeiro bloco de cada estágio os canais dobram e o mapa encolhe, então x não pode ser somado direto. O artigo testa três opções: (A) identidade com zeros nos canais novos, (B) <b>projeção 1×1 com passo 2</b> só onde a dimensão muda e (C) projeção em todo atalho. Erro top-1 da ResNet-34: 25,03%, 24,52% e 24,19%. As diferenças são pequenas: projeções não são essenciais.',
      sym:[['W_s','convolução 1×1 (passo 2) no atalho'],['\\text{A, B, C}','opções da Tabela 3']], ex:'\\text{A: }25{,}03\\%\\;\\;\\text{B: }24{,}52\\%\\;\\;\\text{C: }24{,}19\\%'},
    {t:'Gargalo e 152 camadas', d:'$1\\times1\\to3\\times3\\to1\\times1$', cap:'Para ir mais fundo sem explodir o custo, ResNet-50, 101 e 152 usam o bloco <b>gargalo</b>: uma 1×1 reduz 256 canais a 64, a 3×3 trabalha nos 64 e outra 1×1 restaura 256. Custa quase o mesmo que um bloco básico em 64 canais. A ResNet-152 tem 11,3 bilhões de FLOPs, menos que a VGG-16 e a VGG-19, e um comitê de ResNets fez <b>3,57% de erro top-5</b>, vencendo o ILSVRC-2015.',
      sym:[['1\\times1','convolução que só mistura canais'],['256\\to64\\to256','reduz, processa, restaura']], ex:'256\\cdot64+9\\cdot64^{2}+64\\cdot256=69\\,632\\text{ pesos}', ms:5200}
  ],
  fm:[
    {n:0, tex:'x_{l+1}=\\sigma\\big(W_{l}\\,x_{l}\\big)\\quad\\Rightarrow\\quad H(x)\\text{ aprendido diretamente}', lbl:'rede plana: cada bloco precisa aprender o mapeamento inteiro'},
    {n:1, tex:'F(x,\\{W_i\\})=W_2\\,\\sigma(W_1x),\\qquad F(x)=H(x)-x', lbl:'resíduo de duas camadas (BN omitida)'},
    {n:2, tex:'y=F(x,\\{W_i\\})+x', lbl:'eq. (1) do artigo: atalho identidade, sem parâmetros'},
    {n:3, tex:'\\frac{\\partial L}{\\partial x}=\\frac{\\partial L}{\\partial y}\\Big(1+\\frac{\\partial F}{\\partial x}\\Big)', lbl:'regra da cadeia: o termo 1 é o atalho'},
    {n:3, tex:'x_L=x_l+\\sum_{i=l}^{L-1}F(x_i,W_i)', lbl:'com a ReLU antes da soma, os blocos se somam (He et al., 2016b)'},
    {n:4, tex:'n_{\\text{out}}=\\Big\\lfloor\\frac{n+2p-k}{s}\\Big\\rfloor+1:\\;\\;224\\to112\\to56\\to28\\to14\\to7', lbl:'resolução por estágio (conv1 e pool com passo 2, depois um passo 2 por estágio)'},
    {n:5, tex:'y=F(x,\\{W_i\\})+W_s\\,x', lbl:'eq. (2): projeção 1×1 quando as dimensões mudam'},
    {n:6, tex:'F(x)=W_3\\,\\sigma\\big(W_2\\,\\sigma(W_1x)\\big)', lbl:'gargalo: W₁ 1×1 (256→64), W₂ 3×3 (64→64), W₃ 1×1 (64→256)'}
  ],
  charts:[
    {name:'CIFAR-10 · Tabela 6', prov:'paper', note:'Erro de teste no CIFAR-10 (Tabela 6 do artigo; a ResNet-110 é a melhor de 5 execuções, média 6,61 ± 0,16). As linhas tracejadas são outros métodos da mesma tabela. Até 110 camadas, mais profundidade ajuda; com 1202 camadas (19,4M parâmetros) o erro de treino é parecido, mas o de teste sobe: os autores atribuem a sobreajuste num conjunto pequeno. Passe o mouse para ver cada profundidade (o ponto cresce com o número de parâmetros).',
      fn: api => {
        const {ctx, TOK, SER, nf} = api;
        const F = api.frame({l:40, r:12, t:14, b:38, xmin:12, xmax:6000, ymin:6, ymax:10, xlog:true, xt:[20,56,110,1202], xf:v=>String(v), yt:[6,7,8,9,10], yf:v=>v+'%', xl:'camadas (escala log)', xgrid:true});
        api.legend([{name:'ResNet (Tabela 6)', col:SER[0], type:'ln'},{name:'outros métodos', col:TOK.t2, type:'dash'}]);
        api.table(['Método','Camadas','Parâmetros','Erro (%)'], [...C10.map(d=>['ResNet', d.L, nf(d.p, d.p<1?2:1)+'M', nf(d.e,2)+(d.sd?` (${d.sd})`:'')]), ...C10R.map(r=>[r.t, '—', '—', nf(r.e,2)]), ...C10X.map(r=>[r[0], '—', '—', r[1]])]);
        const t0 = api.now(); let hv = -1;
        const pts = C10.map(d=>[d.L, d.e]);
        function draw(){
          const t = (api.now()-t0)/2000; api.clear(); F.draw();
          C10R.forEach((r,j)=>{ const q = api.ease((t-.1*j)*2); if (q<=0) return; ctx.save(); ctx.globalAlpha = q; ctx.strokeStyle = TOK.t2; ctx.setLineDash([4,4]); ctx.beginPath(); ctx.moveTo(F.x0, F.Y(r.e)); ctx.lineTo(F.x1, F.Y(r.e)); ctx.stroke(); ctx.restore();
            api.text(r.t+' '+nf(r.e,2), F.x1-2, F.Y(r.e)-4, {align:'right', size:10, col:TOK.t2}); });
          const p = api.easeIO(t*1.1);
          api.line(F, pts, {col:SER[0], w:2.2, prog:p});
          C10.forEach((d,j)=>{ if (p < j/(C10.length-1) - 1e-6) return; const x = F.X(d.L), y = F.Y(d.e), r = hv===j ? 3+Math.sqrt(d.p)*3 : 4;
            api.dot(x, y, r, j===4 ? '#1d3f6e' : SER[0]);
            if (j===0) api.text('20 camadas: '+nf(d.e,2)+'%', x+9, y+4, {size:10.5, weight:600, col:TOK.t1});
            if (j===4) api.text('110: '+nf(d.e,2)+'% (menor erro)', x+10, y+4, {size:10.5, weight:700, col:TOK.t1});
            if (j===5) api.text('1202: '+nf(d.e,2)+'%', x-9, y+4, {align:'right', size:10.5, weight:600, col:TOK.t1}); });
          return t < 1.4;
        }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null){ hv=-1; api.untip(); draw(); return; } let b=-1, bd=1e9; C10.forEach((d,j)=>{ const dd = Math.abs(F.X(d.L)-x); if (dd<bd){bd=dd; b=j;} }); if (bd>28){ hv=-1; api.untip(); draw(); return; }
          hv = b; draw(); const d = C10[b]; api.tip(`<b>ResNet-${d.L}</b><br>erro de teste: ${nf(d.e,2)}%${d.sd?`<br>média de 5: ${d.sd}`:''}<br>parâmetros: ${nf(d.p, d.p<1?2:1)} milhão${d.p>=2?'ões':''}`, x, y); });
        return {};
      }},
    {name:'Plana × residual', prov:'paper', note:'Erro top-1 no ImageNet (validação, teste com 10 recortes), Tabela 2 do artigo. As redes plana e residual têm o mesmo número de parâmetros. Na plana, ir de 18 para 34 camadas <b>piora</b> o erro (degradação, também visível nas curvas de treino da Fig. 4); na residual, melhora 2,85 pontos.',
      fn: api => DL.C.lines({xmin:14, xmax:38, ymin:24.5, ymax:29, xt:[18,34], xf:v=>v+' camadas', yt:[25,26,27,28,29], yf:v=>v+'%', yl:'erro top-1', endLabels:true, tf:v=>api.nf(v,2)+'%', dur:1800,
        series:[{name:'plana', pts:[[18,27.94],[34,28.54]], col:'#8a96a3', dash:[6,4], w:2.4},{name:'ResNet', pts:[[18,27.88],[34,25.03]], col:DL.SER[0], w:2.6}],
        points:[{x:18, y:27.94, col:'#8a96a3', label:'27,94', align:'right', dx:-8, dy:-6},{x:18, y:27.88, col:DL.SER[0], label:'27,88', align:'right', dx:-8, dy:12},{x:34, y:28.54, col:'#8a96a3', label:'28,54', dx:-4, dy:-10, align:'right'},{x:34, y:25.03, col:DL.SER[0], label:'25,03', dx:-4, dy:16, align:'right'}]})(api)},
    {name:'Caminhos', prov:'calc', note:'Contagem exata. Abrindo o produto Π(1 + ∂F/∂x) de n blocos, cada termo é um caminho que atravessa k blocos e pula os outros: há C(n, k) caminhos de comprimento k, 2ⁿ no total. A animação cresce até n = 54, o número de blocos da ResNet-110 do CIFAR-10. A maioria dos caminhos tem comprimento perto de n/2, bem menor que a profundidade; Veit, Wilber & Belongie (2016) mostram que o gradiente vem sobretudo de caminhos curtos.',
      fn: api => {
        const {ctx, TOK, SER, nf} = api, NMAX = 54;
        const lc = (n,k)=>{ let s=0; for (let i=1;i<=k;i++) s += Math.log((n-k+i)/i); return s; };
        const share = (n,k)=> Math.exp(lc(n,k) - n*Math.LN2);
        const F = api.frame({l:44, r:12, t:30, b:38, xmin:-.5, xmax:NMAX+.5, ymin:0, ymax:.5, xt:[0,9,18,27,36,45,54], yt:[0,.1,.2,.3,.4,.5], yf:v=>nf(v*100,0)+'%', xl:'comprimento do caminho k (blocos atravessados)'});
        api.legend([{name:'fração dos 2ⁿ caminhos', col:SER[0]}]);
        api.table(['k','caminhos C(54, k)','fração'], Array.from({length:NMAX+1},(_,k)=>[k, Math.exp(lc(NMAX,k)).toPrecision(4).replace('.',','), nf(share(NMAX,k)*100,3)+'%']));
        const t0 = api.now(); let hk = -1, nNow = 1;
        function draw(){
          const t = (api.now()-t0)/4200; nNow = api.STILL ? NMAX : Math.max(1, Math.min(NMAX, Math.round(1 + (NMAX-1)*api.easeIO(t))));
          api.clear(); F.draw();
          const bw = Math.max(2, (F.X(1)-F.X(0))*.78);
          for (let k=0;k<=nNow;k++){ const v = share(nNow,k), x = F.X(k)-bw/2; ctx.globalAlpha = hk>=0 && hk!==k ? .45 : 1; api.rbar(x, F.Y(v), bw, F.Y(0)-F.Y(v), SER[0]); }
          ctx.globalAlpha = 1;
          ctx.save(); ctx.strokeStyle = TOK.t1; ctx.setLineDash([4,3]); ctx.beginPath(); ctx.moveTo(F.X(nNow/2), F.y0); ctx.lineTo(F.X(nNow/2), F.y1); ctx.stroke(); ctx.restore();
          const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', e2 = Math.pow(2,nNow).toExponential(1).split('e+');
          api.text(`n = ${nNow} blocos · 2ⁿ ${nNow<=20 ? '= '+nf(Math.pow(2,nNow),0) : '≈ '+e2[0].replace('.',',')+' × 10'+[...e2[1]].map(c=>SUP[+c]).join('')} caminhos`, F.x0+4, 14, {size:11, weight:700, col:TOK.t1});
          api.text('média n/2', F.X(nNow/2)+5, F.y0+12, {size:10, col:TOK.t2});
          return t < 1.05;
        }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null){ hk=-1; api.untip(); draw(); return; } const k = Math.round(F.IX(x)); if (k<0||k>nNow){ hk=-1; api.untip(); draw(); return; }
          hk = k; draw(); api.tip(`<b>k = ${k} de ${nNow} blocos</b><br>caminhos: C(${nNow}, ${k}) = ${Math.exp(lc(nNow,k)).toPrecision(4).replace('.',',')}<br>fração: ${nf(share(nNow,k)*100,2)}%`, x, y); });
        return {};
      }}
  ],
  cards:{
    oque:'Rede convolucional feita de blocos residuais: cada bloco aprende um resíduo F(x) e soma a entrada de volta por um atalho, y = F(x) + x. Versões de 18, 34, 50, 101 e 152 camadas no ImageNet; até 1202 no CIFAR-10.',
    intuicao:'É mais fácil aprender uma correção do que o mapeamento inteiro. Se uma camada extra não ajuda, ela pode simplesmente “não fazer nada” (F = 0), então mais profundidade deixa de atrapalhar o otimizador.',
    quando:'Espinha dorsal padrão de visão computacional (classificação, detecção, segmentação) e base de transferência de aprendizado. O atalho residual virou peça de quase toda arquitetura profunda, inclusive o Transformer.',
    limite:'Muito profundas, as redes podem sobreajustar em conjuntos pequenos (ResNet-1202 no CIFAR-10). Parte da profundidade é “rasa na prática”: o gradiente vem sobretudo de caminhos curtos. Ainda depende de BN e de bastante dado.',
    custo:'ResNet-34: 3,6 bilhões de FLOPs; ResNet-50: 3,8 bi; ResNet-152: 11,3 bi, todas abaixo da VGG-19 (19,6 bi). O atalho identidade não acrescenta parâmetros.'
  },
  refs:[
    {k:'paper', t:'He, K.; Zhang, X.; Ren, S.; Sun, J. (2016). Deep residual learning for image recognition. CVPR 2016, 770–778. arXiv:1512.03385.', u:'https://doi.org/10.1109/CVPR.2016.90'},
    {k:'paper', t:'He, K.; Zhang, X.; Ren, S.; Sun, J. (2016b). Identity mappings in deep residual networks. ECCV 2016, LNCS 9908, 630–645.', u:'https://doi.org/10.1007/978-3-319-46493-0_38'},
    {k:'paper', t:'Ioffe, S.; Szegedy, C. (2015). Batch normalization: accelerating deep network training by reducing internal covariate shift. ICML 2015. arXiv:1502.03167.', u:'https://arxiv.org/abs/1502.03167'},
    {k:'paper', t:'Simonyan, K.; Zisserman, A. (2015). Very deep convolutional networks for large-scale image recognition. ICLR 2015. arXiv:1409.1556.', u:'https://arxiv.org/abs/1409.1556'},
    {k:'read', t:'Veit, A.; Wilber, M.; Belongie, S. (2016). Residual networks behave like ensembles of relatively shallow networks. NeurIPS 2016. arXiv:1605.06431.', u:'https://arxiv.org/abs/1605.06431'},
    {k:'read', t:'Li, H.; Xu, Z.; Taylor, G.; Studer, C.; Goldstein, T. (2018). Visualizing the loss landscape of neural nets. NeurIPS 2018. arXiv:1712.09913.', u:'https://arxiv.org/abs/1712.09913'}
  ],
  books:[['d2l','Modern Convolutional Neural Networks — Residual Networks (ResNet)'],['prince','Cap. 11 — Residual networks'],['bishop','Cap. 9 — Regularization (9.5 Residual connections)'],['geron','Cap. 14 — Deep Computer Vision Using Convolutional Neural Networks (ResNet)'],['goodfellow','Cap. 8 — Optimization for Training Deep Models']]
});
})();
