/* Inference Optimization — Iusztin & Labonne (2024), cap. 8. Fórmulas: KV-cache em bytes (2·L·H_kv·d_h·b); modelo de desempenho por
   banda de memória × computação (roofline); continuous batching (Yu et al., 2022, Orca); PagedAttention (Kwon et al., 2023,
   arXiv:2309.06180); quantização assimétrica uniforme; decodificação especulativa (Leviathan et al., 2023, arXiv:2211.17192);
   FlashAttention (Dao et al., 2022, arXiv:2205.14135). Exemplo: Llama-3-8B (32 camadas, 8 cabeças KV, d_h = 128) numa GPU de 80 GB com
   3,35 TB/s e 989 TFLOP/s em bf16 (valores de catálogo do tipo H100 SXM). Os números são ILUSTRATIVOS e todos saem das constantes abaixo. */
(function(){
const U = DL.util, nf = U.nf;
const tx = (v, d = 2) => nf(v, d).replace(/\./g, '\\,').replace(',', '{,}').replace('−', '-');
const tw = s => Math.round(7.1 * s.length + 22);
/* ---------- modelo e hardware ---------- */
const NL = 32, HKV = 8, HQ = 32, DH = 128, BKV = 2, P = 8.03e9;
const KVTOK = 2 * NL * HKV * DH * BKV, KVTOK_MHA = 2 * NL * HQ * DH * BKV, KVTOK_I8 = KVTOK / 2;
const BW = 3.35e12, FL = 989e12, MFU = 0.5, MEM = 80e9, USE = 0.9, WBF = 2 * P;
const GIB = Math.pow(2, 30);
const wBytes = bits => P * bits / 8;
const BITS8 = 8, BITS4 = 4 + 32 / 128;
/* prefill e decode */
const TP = 1024, NDEC = 8;
const T_PRE = 2 * P * TP / (FL * MFU) * 1e3;                                    // ms
const stepMs = (B, T, wb = WBF, kv = KVTOK) => Math.max((wb + B * T * kv) / BW, 2 * P * B / (FL * MFU)) * 1e3;
const T_DEC = stepMs(1, TP);
const AI = (B, T) => 2 * P * B / (WBF + B * T * KVTOK);
const RIDGE = FL / BW;
/* continuous batching */
const LENS = [5, 12, 3, 8, 4, 9, 6, 2], SLOTS = 4;
const SUMLEN = LENS.reduce((a, b) => a + b, 0);
const STATIC = (() => { const out = []; let t0 = 0; for (let b = 0; b < LENS.length; b += SLOTS){ const grp = LENS.slice(b, b + SLOTS), mk = Math.max(...grp);
  grp.forEach((l, j) => out.push({id: b + j, row: j, s: t0, e: t0 + l})); t0 += mk; } return {jobs: out, span: t0}; })();
const CONT = (() => { const free = new Array(SLOTS).fill(0), out = []; LENS.forEach((l, id) => { let r = 0; for (let j = 1; j < SLOTS; j++) if (free[j] < free[r]) r = j;
  out.push({id, row: r, s: free[r], e: free[r] + l}); free[r] += l; }); return {jobs: out, span: Math.max(...free)}; })();
const UST = SUMLEN / (SLOTS * STATIC.span), UCO = SUMLEN / (SLOTS * CONT.span);
/* PagedAttention */
const TSEQ = 1000, TMAXC = 4096, BLK = 16, NBLK = Math.ceil(TSEQ / BLK);
const W_CONT = (TMAXC - TSEQ) / TMAXC, W_PAG = (NBLK * BLK - TSEQ) / (NBLK * BLK);
const PHYS = [7, 2, 9, 4, 11];
/* quantização */
const WQ = [-0.80, 0.10, 0.50, 1.20], QB = 4, QS = (Math.max(...WQ) - Math.min(...WQ)) / (Math.pow(2, QB) - 1), QZ = Math.round(-Math.min(...WQ) / QS);
const QQ = WQ.map(w => Math.round(w / QS) + QZ), QD = QQ.map(q => QS * (q - QZ));
const ms = wb => wb / BW * 1e3;
/* speculative decoding */
const G = 4, ALPHA = 0.8, CC = 0.1;
const etok = (a, g) => (1 - Math.pow(a, g + 1)) / (1 - a), spd = (a, g, c = CC) => etok(a, g) / (g * c + 1);
const gib = v => nf(v / GIB, v / GIB < 1 ? 2 : 1) + ' GiB';
/* lote máximo que cabe na memória */
const bmax = (T, wb, kv) => Math.floor((MEM * USE - wb) / (T * kv));

DL.model({
  id:'inference_opt', name:'Inference Optimization', full:'Otimização de inferência: KV-cache, batching contínuo, PagedAttention, quantização e decodificação especulativa',
  year:2024, authors:'Paul Iusztin & Maxime Labonne', venue:"LLM Engineer's Handbook, cap. 8 (Packt, 2024)",
  tipo:'livro', apps:['serving'],
  summary:`A geração é limitada pela banda de memória: cada token relê os ${nf(WBF/1e9,1)} GB de pesos (${nf(T_DEC,1)} ms) e o KV-cache cresce ${nf(KVTOK/1024,0)} KiB por token. Batching contínuo (utilização de ${nf(UST*100,0)}% para ${nf(UCO*100,0)}% no exemplo), PagedAttention, quantização e decodificação especulativa (até ${nf(spd(ALPHA,G),2)}× com α = ${nf(ALPHA,1)}) atacam esses dois custos.`,
  diaTitle:'prefill (computação) × decode (memória) → KV-cache → batching contínuo → PagedAttention → quantização → decodificação especulativa → engine',
  vb:'0 0 960 620',
  legend:['box','op','edge'],
  diagram: D => {
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'start',s:n,n,hot:[n],size:11},o||{}));
    const Bd = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const ln = (x1,y1,x2,y2,n,o={})=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.col||'#9aa7b5'}" stroke-width="${o.w||1}"${o.dash?` stroke-dasharray="${o.dash}"`:''} ${D.dat({s:n,n,hot:o.hot||[]})}/>`;
    const rc = (x,y,w,h,n,fill,op)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill}" fill-opacity="${op||.85}" ${D.dat({s:n,n,hot:[n]})}/>`;
    const sb = D.sb, hue = D.hue;
    let g = '';
    /* 1 · prefill × decode */
    g += D.plate({x:18,y:18,w:282,h:250,label:'PREFILL × DECODE',tw:tw('PREFILL × DECODE'),s:0,n:0,hot:[0]});
    const kx = 232 / (T_PRE + NDEC * T_DEC);
    g += T(30,44,`prompt de ${nf(TP,0)} tokens + ${NDEC} gerados`,0,{c:'t2',size:10});
    g += rc(30,52,T_PRE*kx,26,0,'#2f6db5') + T(30+T_PRE*kx/2,69,'prefill',0,{a:'middle',c:'t1',size:10.5,fill:'#fff'});
    for (let i = 0; i < NDEC; i++) g += rc(30+T_PRE*kx+i*T_DEC*kx,52,T_DEC*kx-1.5,26,0,'#d9822b',.9);
    g += T(30,96,`TTFT ≈ ${nf(T_PRE,1)} ms`,0,{c:'tmb',size:10.5}) + T(150,96,`TPOT ≈ ${nf(T_DEC,2)} ms/token`,0,{c:'tmb',size:10.5});
    g += T(30,122,'intensidade aritmética (FLOP/byte)',0,{c:'tmb',size:10.5});
    const rows = [['decode, B = 1',AI(1,TP),'#d9822b'],['decode, B = 64',AI(64,TP),'#d9822b'],['equilíbrio da GPU',RIDGE,'#5f6b78'],['prefill 1.024',TP,'#2f6db5']];
    rows.forEach((r,i)=>{ const y = 134 + i*22, w = (1 + Math.log10(r[1])) * 26;
      g += T(30,y+11,r[0],0,{c:'t1',size:10}) + rc(128,y,w,14,0,r[2]) + T(128+w+6,y+11,nf(r[1],r[1]<10?1:0),0,{c:'tmb'}); });
    g += T(30,236,'decode lê todos os pesos a cada token:',0,{c:'t2',size:10}) + T(30,251,'limitado pela banda, não pelos FLOP',0,{c:'t2',size:10});
    g += Bd(18,18,0);
    g += D.edge([[300,143],[330,143]],{s:1,n:1});
    /* 2 · KV-cache */
    g += D.plate({x:330,y:18,w:300,h:250,label:'KV-CACHE',tw:tw('KV-CACHE'),s:1,n:1,hot:[1]});
    g += T(346,44,'cada token guarda K e V em todas as camadas',1,{c:'t2',size:10});
    g += T(346,64,'KV/token = 2 · L · H'+sb('','kv')+' · d'+sb('','h')+' · b',1,{c:'tmb',size:10.5});
    g += T(346,82,`= 2 · ${NL} · ${HKV} · ${DH} · ${BKV} B = ${nf(KVTOK,0)} B`,1,{c:'t1',size:10});
    g += T(346,108,`KV de uma sequência de ${nf(TMAXC,0)} tokens`,1,{c:'tmb',size:10.5});
    [['MHA, 32 cab.',KVTOK_MHA,'#c2416b'],['GQA, 8 cab.',KVTOK,'#2f6db5'],['GQA + KV int8',KVTOK_I8,'#13917f']].forEach((r,i)=>{ const y = 120 + i*24, v = r[1]*TMAXC, w = v / (KVTOK_MHA*TMAXC) * 130;
      g += T(346,y+11,r[0],1,{c:'t1',size:10}) + rc(436,y,w,14,1,r[2]) + T(436+w+6,y+11,gib(v),1,{c:'tmb'}); });
    g += T(346,206,'lote 16 × 4.096 tokens, GQA em bf16:',1,{c:'tmb',size:10.5});
    g += T(346,224,`KV = ${gib(16*TMAXC*KVTOK)}  ·  pesos = ${nf(WBF/1e9,1)} GB`,1,{c:'t1',size:10.5});
    g += T(346,242,'cresce linear em T e em B',1,{c:'t2',size:10}) + T(346,256,'e compete com os pesos pela memória',1,{c:'t2',size:10});
    g += Bd(330,18,1);
    g += D.edge([[630,143],[660,143]],{s:2,n:2});
    /* 3 · continuous batching */
    g += D.plate({x:660,y:18,w:282,h:250,label:'CONTINUOUS BATCHING',tw:tw('CONTINUOUS BATCHING'),s:2,n:2,hot:[2]});
    const cw = 11, gx = 678;
    const grid = (y0, S, label, n) => { let r = T(gx,y0-8,label,n,{c:'tmb',size:10.5});
      for (let j = 0; j < SLOTS; j++) r += `<rect x="${gx}" y="${y0+j*12}" width="${STATIC.span*cw}" height="10" rx="2" fill="#eef1f5" ${D.dat({s:n,n,hot:[n]})}/>`;
      S.jobs.forEach(q => { r += rc(gx+q.s*cw,y0+q.row*12,(q.e-q.s)*cw-1,10,n,hue(q.id),.85); }); return r; };
    g += grid(58,STATIC,`estático: ${STATIC.span} passos · uso ${nf(UST*100,0)}%`,2);
    g += grid(134,CONT,`contínuo: ${CONT.span} passos · uso ${nf(UCO*100,0)}%`,2);
    g += T(gx,206,`${LENS.length} pedidos de ${LENS.join(', ')} tokens, ${SLOTS} slots`,2,{c:'t2',size:10});
    g += T(gx,222,'cor = pedido · cinza = slot ocioso',2,{c:'t2',size:10});
    g += T(gx,242,`vazão: ${STATIC.span} / ${CONT.span} = ${nf(STATIC.span/CONT.span,2)}× mais rápido`,2,{c:'tmb',size:10.5});
    g += Bd(660,18,2);
    g += D.edge([[159,268],[159,292]],{s:3,n:3,flow:false});
    /* 4 · PagedAttention */
    g += D.plate({x:18,y:292,w:282,h:250,label:'PAGEDATTENTION',tw:tw('PAGEDATTENTION'),s:3,n:3,hot:[3]});
    g += T(30,320,`sequência lógica (blocos de ${BLK} tokens)`,3,{c:'t2',size:10});
    g += `<g ${D.dat({s:3,n:3,hot:[3]})}>${PHYS.map((_,i)=>`<rect x="${30+i*46}" y="328" width="40" height="22" rx="5" fill="${hue(i)}" fill-opacity=".85"/><text x="${50+i*46}" y="343" text-anchor="middle" style="font-size:10.5px;fill:#fff;font-weight:600">L${i}</text>`).join('')}</g>`;
    g += T(30,372,'tabela de blocos → memória física (pool da GPU)',3,{c:'t2',size:10});
    for (let c = 0; c < 12; c++){ const x = 30 + (c % 6) * 40, y = 382 + Math.floor(c / 6) * 30, li = PHYS.indexOf(c);
      g += `<g ${D.dat({s:3,n:3,hot:[3]})}><rect x="${x}" y="${y}" width="36" height="24" rx="4" fill="${li>=0?hue(li):'#eef1f5'}" fill-opacity="${li>=0?.85:1}" stroke="#c7ced6"/><text x="${x+18}" y="${y+16}" text-anchor="middle" style="font-size:10px;fill:${li>=0?'#fff':'#7a8694'}">${li>=0?'L'+li+' · '+c:c}</text></g>`; }
    g += T(30,462,`contíguo: ${nf(W_CONT*100,1)}% perdido (${nf(TSEQ,0)} de ${nf(TMAXC,0)})`,3,{c:'t1',size:10});
    g += T(30,480,`paginado: ${NBLK} blocos, ${nf(W_PAG*100,1)}% perdido`,3,{c:'tmb',size:10});
    g += T(30,502,'blocos não precisam ser contíguos e',3,{c:'t2',size:10}) + T(30,516,'podem ser compartilhados entre pedidos',3,{c:'t2',size:10});
    g += Bd(18,292,3);
    g += D.edge([[300,417],[330,417]],{s:4,n:4});
    g += D.edge([[480,268],[480,292]],{s:4,n:4,flow:false});
    /* 5 · quantização */
    g += D.plate({x:330,y:292,w:300,h:250,label:'QUANTIZAÇÃO',tw:tw('QUANTIZAÇÃO'),s:4,n:4,hot:[4]});
    g += T(346,320,`assimétrica de ${QB} bits: q = round(w/s) + z`,4,{c:'tmb',size:10.5});
    const cxs = [420,466,512,558];
    [['w',WQ.map(v=>nf(v,2))],['q',QQ.map(String)],['ŵ',QD.map(v=>nf(v,3))],['erro',WQ.map((v,i)=>nf(Math.abs(v-QD[i]),3))]].forEach((r,j)=>{ const y = 340 + j*17;
      g += T(346,y,r[0],4,{c:'t1',size:10}); r[1].forEach((v,i)=>{ g += T(cxs[i],y,v,4,{a:'middle',c:j===1?'tmb':'tm',size:10}); }); });
    g += T(346,422,`s = (${nf(Math.max(...WQ),1)} − (${nf(Math.min(...WQ),1)}))/${Math.pow(2,QB)-1} = ${nf(QS,3)}  ·  z = ${QZ}`,4,{c:'t2',size:10});
    g += T(346,442,'pesos do Llama-3-8B e limite do decode',4,{c:'tmb',size:10.5});
    [['bf16',WBF,'#c2416b'],['int8',wBytes(BITS8),'#d9822b'],['int4 g128',wBytes(BITS4),'#13917f']].forEach((r,i)=>{ const y = 452 + i*24, w = r[1]/WBF*90;
      g += T(346,y+11,r[0],4,{c:'t1',size:10}) + rc(410,y,w,14,4,r[2]) + T(410+w+6,y+11,`${nf(r[1]/1e9,1)} GB · ${nf(ms(r[1]),2)} ms`,4,{c:'tmb',size:10}); });
    g += T(346,532,`4 bits + escala e zero em fp16 por 128 pesos = ${nf(BITS4,2)} bits`,4,{c:'t2',size:9.5});
    g += Bd(330,292,4);
    g += D.edge([[630,417],[660,417]],{s:5,n:5});
    /* 6 · especulativa */
    g += D.plate({x:660,y:292,w:282,h:250,label:'DECODIFICAÇÃO ESPECULATIVA',tw:tw('DECODIFICAÇÃO ESPECULATIVA'),s:5,n:5,hot:[5]});
    g += T(676,320,`rascunho: γ = ${G} tokens (modelo pequeno)`,5,{c:'t2',size:10});
    g += D.tokens({x:676,y:328,words:['x₁','x₂','x₃','x₄'],w:44,h:22,gap:6,s:5,n:5});
    ['✓','✓','✓','✗'].forEach((m,i)=>{ g += T(698+i*50,368,m,5,{a:'middle',c:'tmb',size:13,fill:i<3?'#13917f':'#c2416b'}); });
    g += T(676,390,`o alvo verifica γ + 1 = ${G+1} posições de uma vez`,5,{c:'t1',size:10});
    g += T(676,406,'aceita o prefixo; reamostra no 1º rejeitado',5,{c:'t2',size:10});
    g += T(676,430,'E[tokens] = (1 − '+sb('α','','γ+1')+') / (1 − α)',5,{c:'tmb',size:10.5});
    g += T(676,448,`α = ${nf(ALPHA,1)}: (1 − ${nf(Math.pow(ALPHA,G+1),3)}) / ${nf(1-ALPHA,1)} = ${nf(etok(ALPHA,G),2)}`,5,{c:'t1',size:10.5});
    g += T(676,466,`custo da passada: γc + 1 = ${nf(G*CC+1,1)}  (c = ${nf(CC,1)})`,5,{c:'t1',size:10.5});
    g += D.box({x:676,y:480,w:250,h:44,t:`ganho esperado ≈ ${nf(spd(ALPHA,G),2)}×`,sub:`${nf(etok(ALPHA,G),2)} tokens por passada do alvo`,s:5,n:5,badge:false,c:'gold',fs:14,fs2:10});
    g += Bd(660,292,5);
    /* 7 · engine */
    g += D.plate({x:18,y:568,w:924,h:40,label:'ENGINE DE INFERÊNCIA',tw:tw('ENGINE DE INFERÊNCIA'),s:6,n:6,hot:[6]});
    g += T(34,593,'FlashAttention: atenção em blocos na SRAM, sem N×N',6,{c:'t1',size:10.5});
    g += T(360,593,'paralelismo: tensor, pipeline e dados',6,{c:'t1',size:10.5});
    g += T(620,593,'vLLM · TGI · TensorRT-LLM · llama.cpp (GGUF)',6,{c:'t1',size:10.5});
    g += Bd(18,568,6);
    return g;
  },
  steps:[
    {t:'Prefill × decode', d:'$t_{tok}\\approx\\max(\\text{mem},\\text{comp})$', cap:`A geração tem duas fases. No <b>prefill</b>, os ${nf(TP,0)} tokens do prompt passam juntos: muita computação por byte lido, então manda o FLOP/s (aqui ${nf(T_PRE,1)} ms a ${nf(MFU*100,0)}% do pico). No <b>decode</b>, cada token novo relê todos os ${nf(WBF/1e9,1)} GB de pesos e faz pouca conta: ${nf(T_DEC,2)} ms por token com lote 1, ditados pela banda de ${nf(BW/1e12,2)} TB/s. A intensidade aritmética do decode com lote 1 é ≈ ${nf(AI(1,TP),1)} FLOP/byte, contra um ponto de equilíbrio da GPU de ${nf(RIDGE,0)}: por isso <b>agrupar pedidos</b> é a otimização mais valiosa.`,
      sym:[['B','tamanho do lote (sequências simultâneas)'],['BW','banda da memória da GPU'],['F','FLOP/s de pico em bf16']], ex:`t_{tok}=\\dfrac{${tx(WBF/1e9,1)}\\,\\mathrm{GB}}{${tx(BW/1e12,2)}\\,\\mathrm{TB/s}}=${tx(T_DEC,2)}\\,\\mathrm{ms}`, ms:5200},
    {t:'KV-cache', d:'$2LH_{kv}d_hb$ por token', cap:`Sem cache, cada token novo recalcularia K e V de todo o passado. O <b>KV-cache</b> guarda esses tensores: 2 (K e V) × ${NL} camadas × ${HKV} cabeças KV × ${DH} dimensões × ${BKV} bytes = <b>${nf(KVTOK,0)} B</b> (${nf(KVTOK/1024,0)} KiB) por token. Uma sequência de ${nf(TMAXC,0)} tokens ocupa ${gib(TMAXC*KVTOK)}; com 32 cabeças KV (MHA) seriam ${gib(TMAXC*KVTOK_MHA)}. O <b>GQA</b> do Llama-3 já reduz 4×; guardar o cache em int8 corta mais 2×.`,
      sym:[['H_{kv}','cabeças de chave/valor (GQA: menos que as de consulta)'],['d_h','dimensão por cabeça'],['b','bytes por elemento']], ex:`2\\cdot${NL}\\cdot${HKV}\\cdot${DH}\\cdot${BKV}=${tx(KVTOK,0)}\\,\\mathrm{B}`},
    {t:'Continuous batching', d:'repõe slots a cada passo', cap:`No batching estático, o lote só termina quando o pedido mais longo acaba, e os slots dos curtos ficam ociosos. No <b>continuous batching</b>, o scheduler troca pedidos a cada iteração de decode: assim que um termina, outro entra. No exemplo, ${LENS.length} pedidos (${LENS.join(', ')} tokens) em ${SLOTS} slots levam ${STATIC.span} passos no modo estático (${nf(UST*100,0)}% de uso) e ${CONT.span} no contínuo (${nf(UCO*100,0)}%): ${nf(STATIC.span/CONT.span,2)}× mais vazão.`,
      sym:[['\\ell_i','tokens a gerar do pedido i'],['U','fração dos slots ocupada']], ex:`U=\\dfrac{${SUMLEN}}{${SLOTS}\\cdot${CONT.span}}=${tx(UCO,3)}`},
    {t:'PagedAttention', d:'KV em blocos de 16', cap:`Reservar um bloco contíguo de ${nf(TMAXC,0)} slots por pedido desperdiça memória: uma sequência de ${nf(TSEQ,0)} tokens deixa <b>${nf(W_CONT*100,1)}%</b> ocioso. O <b>PagedAttention</b> (vLLM) divide o KV em blocos de ${BLK} tokens alocados sob demanda em qualquer lugar da memória e guarda só uma <b>tabela de blocos</b> por sequência, como a paginação de um sistema operacional: ${NBLK} blocos, ${nf(W_PAG*100,1)}% de desperdício, no máximo ${BLK-1} slots na última página. Blocos de prefixo podem ser compartilhados.`,
      sym:[['T_{max}','tamanho reservado no esquema contíguo'],['b_{bloco}','tokens por bloco']], ex:`\\dfrac{${tx(TMAXC,0)}-${tx(TSEQ,0)}}{${tx(TMAXC,0)}}=${tx(W_CONT*100,1)}\\%`},
    {t:'Quantização', d:'$q=\\mathrm{round}(x/s)+z$', cap:`A <b>quantização</b> guarda pesos com menos bits. Em 4 bits, os valores de ${WQ.map(v=>nf(v,2)).join(', ')} viram os inteiros ${QQ.join(', ')} (s = ${nf(QS,3)}, z = ${QZ}) e voltam com erro máximo de ${nf(Math.max(...WQ.map((v,i)=>Math.abs(v-QD[i]))),3)}, metade do passo s. Como o decode é limitado pela banda, menos bytes por token significam <b>menos tempo</b>: ${nf(ms(WBF),2)} ms (bf16), ${nf(ms(wBytes(BITS8)),2)} ms (int8), ${nf(ms(wBytes(BITS4)),2)} ms (int4 com grupos de 128). Formatos como GGUF, GPTQ e EXL2 diferem em como escolhem s e z; a perda de qualidade deve ser medida.`,
      sym:[['s','passo de quantização'],['z','ponto zero (inteiro)'],['\\hat x','valor reconstruído s(q−z)']], ex:`s=\\dfrac{2}{15}=${tx(QS,3)},\\ z=${QZ}`},
    {t:'Decodificação especulativa', d:'$\\tfrac{1-\\alpha^{\\gamma+1}}{1-\\alpha}$', cap:`Um modelo pequeno <b>rascunha</b> γ = ${G} tokens; o modelo grande os <b>verifica</b> em uma só passada (as ${G+1} posições em paralelo, o custo de um token no decode limitado por banda). Se cada token é aceito com probabilidade α = ${nf(ALPHA,1)}, o número esperado de tokens por passada é (1 − α<sup>γ+1</sup>)/(1 − α) = <b>${nf(etok(ALPHA,G),2)}</b>. A saída tem exatamente a distribuição do modelo grande (Leviathan et al., 2023). Com o rascunho custando c = ${nf(CC,1)} do alvo, cada passada custa γc + 1 = ${nf(G*CC+1,1)} e o ganho é <b>${nf(spd(ALPHA,G),2)}×</b>.`,
      sym:[['\\alpha','probabilidade de aceitar um token rascunhado'],['\\gamma','tokens rascunhados por passada'],['c','custo do rascunho relativo ao alvo']], ex:`S=\\dfrac{${tx(etok(ALPHA,G),2)}}{${tx(G*CC+1,1)}}=${tx(spd(ALPHA,G),2)}`, ms:5200},
    {t:'Engine de inferência', d:'kernels, paralelismo, formato', cap:`A <b>engine</b> (vLLM, TGI, TensorRT-LLM, llama.cpp) reúne as peças. A <b>FlashAttention</b> calcula a atenção em blocos na SRAM, sem gravar a matriz N×N na HBM, e reduz os acessos à memória. O <b>paralelismo</b> divide o trabalho: tensor (cada matriz entre GPUs), pipeline (camadas entre GPUs) e dados (réplicas). O resultado se mede em latência (TTFT e TPOT), vazão e custo por token, não em teoria.`,
      sym:[['\\mathrm{TTFT}','tempo até o primeiro token'],['\\mathrm{TPOT}','tempo por token de saída']]}
  ],
  fm:[
    {n:0, tex:'t_{tok}\\approx\\max\\Big(\\dfrac{b_wP+B\\,T\\,\\mathrm{KV}_{tok}}{BW},\\ \\dfrac{2PB}{F}\\Big)', lbl:'tempo por passo de decode: memória ou computação'},
    {n:1, tex:'\\mathrm{KV}_{tok}=2\\,L\\,H_{kv}\\,d_h\\,b,\\qquad \\mathrm{KV}=B\\,T\\,\\mathrm{KV}_{tok}', lbl:'KV-cache em bytes', hot:[1]},
    {n:2, tex:'U=\\dfrac{\\sum_i \\ell_i}{S\\cdot T_{total}}', lbl:'utilização dos S slots: o batching contínuo reduz T_total'},
    {n:3, tex:'w_{cont}=\\dfrac{T_{max}-T}{T_{max}},\\qquad w_{pag}\\le\\dfrac{b_{bloco}-1}{T}', lbl:'desperdício de KV: contíguo × paginado'},
    {n:4, tex:'s=\\dfrac{x_{max}-x_{min}}{2^{b}-1},\\quad z=\\mathrm{round}\\Big(\\dfrac{-x_{min}}{s}\\Big),\\quad q=\\mathrm{round}\\Big(\\dfrac{x}{s}\\Big)+z,\\quad \\hat x=s\\,(q-z)', lbl:'quantização assimétrica uniforme'},
    {n:4, tex:'\\text{bits}_{ef}=b+\\dfrac{32}{g},\\qquad M=P\\,\\dfrac{\\text{bits}_{ef}}{8}', lbl:'bits efetivos com escala e zero em fp16 por grupo de g pesos'},
    {n:5, tex:'\\mathbb{E}[\\text{tokens}]=\\dfrac{1-\\alpha^{\\gamma+1}}{1-\\alpha},\\qquad S=\\dfrac{1-\\alpha^{\\gamma+1}}{(1-\\alpha)(\\gamma c+1)}', lbl:'decodificação especulativa: tokens por passada e ganho', hot:[5]},
    {n:6, tex:'\\mathrm{HBM}_{flash}=\\Theta\\!\\big(N^2d^2M^{-1}\\big)\\ \\ \\text{contra}\\ \\ \\Theta(Nd+N^2)\\ \\text{da atenção padrão}', lbl:'acessos à HBM da FlashAttention (M = tamanho da SRAM)'}
  ],
  charts:[
    {name:'Vazão × lote', prov:'calc', note:`<b>Cálculo exato</b> do modelo de desempenho acima, com contexto T = 2.048 e GPU de 80 GB (90% utilizáveis): vazão = B / max(tempo de memória, tempo de computação). Com lote 1, bf16 rende ${nf(1000/stepMs(1,2048),0)} tokens/s; em int4, ${nf(1000/stepMs(1,2048,wBytes(BITS4)),0)}. A curva sobe quase linear até o ponto de equilíbrio e satura na computação; cada série para no maior lote cujo KV cabe na memória (bf16: ${bmax(2048,WBF,KVTOK)}; int4: ${bmax(2048,wBytes(BITS4),KVTOK)}).`,
      fn: api => { const Bs = [1,2,3,4,6,8,12,16,24,32,48,64,96,128,192,256], T = 2048;
        const mk = (wb, name, col, dash) => { const bm = bmax(T, wb, KVTOK); return {name, pts:Bs.filter(B=>B<=bm).map(B=>[B, B/stepMs(B,T,wb)*1e3]), col, w:2.3, dash}; };
        return DL.C.lines({series:[mk(WBF,'bf16',DL.SER[4]), mk(wBytes(BITS8),'int8',DL.SER[1]), mk(wBytes(BITS4),'int4 (g128)',DL.SER[2])],
          xmin:1, xmax:256, ymin:0, ymax:16000, xlog:true, xt:[1,2,4,8,16,32,64,128,256], xl:'tamanho do lote B', yl:'tokens/s (total)', xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>nf(v,0)+' tok/s'})(api); }},
    {name:'Lote máximo × contexto', prov:'calc', note:`<b>Cálculo exato</b>: maior número de sequências cujo KV-cache cabe nos 72 GB livres (90% de 80 GB) depois dos pesos em bf16 (${nf(WBF/1e9,1)} GB). Com T = 4.096: MHA ${bmax(4096,WBF,KVTOK_MHA)}, GQA ${bmax(4096,WBF,KVTOK)} e GQA com KV int8 ${bmax(4096,WBF,KVTOK_I8)} sequências; com T = 32.768, ${bmax(32768,WBF,KVTOK_MHA)}, ${bmax(32768,WBF,KVTOK)} e ${bmax(32768,WBF,KVTOK_I8)}. Sem ativações nem fragmentação; o PagedAttention aproxima esse limite em vez de reservar T<sub>max</sub> por pedido.`,
      fn: api => { const Ts = [512,768,1024,1536,2048,3072,4096,6144,8192,12288,16384,24576,32768];
        return DL.C.lines({series:[{name:'GQA + KV int8', pts:Ts.map(T=>[T,bmax(T,WBF,KVTOK_I8)]), col:DL.SER[2], w:2.3},{name:'GQA, 8 cabeças KV (Llama-3)', pts:Ts.map(T=>[T,bmax(T,WBF,KVTOK)]), col:DL.SER[0], w:2.4},{name:'MHA, 32 cabeças KV', pts:Ts.map(T=>[T,bmax(T,WBF,KVTOK_MHA)]), col:DL.SER[4], w:2.3, dash:[6,4]}],
          xmin:512, xmax:32768, ymin:1, ymax:2000, xlog:true, ylog:true, xt:[512,1024,2048,4096,8192,16384,32768], xl:'contexto T (tokens)', yl:'sequências simultâneas', xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>nf(v,0)})(api); }},
    {name:'Ganho da especulação', prov:'calc', note:`<b>Cálculo exato</b> de S = (1 − α<sup>γ+1</sup>)/((1 − α)(γc + 1)) com c = ${nf(CC,1)}. Com α = ${nf(ALPHA,1)} e γ = ${G}: ${nf(spd(ALPHA,G),2)}×. O ganho tem máximo em γ intermediário: rascunhar demais custa mais do que os tokens extras aceitos compensam, e quanto menor α, mais cedo isso acontece (α = 0,6: máximo ${nf(Math.max(...Array.from({length:12},(_,i)=>spd(.6,i+1))),2)}×; α = 0,9: ${nf(Math.max(...Array.from({length:12},(_,i)=>spd(.9,i+1))),2)}×).`,
      fn: api => { const gs = Array.from({length:12},(_,i)=>i+1);
        return DL.C.lines({series:[.6,.8,.9].map((a,i)=>({name:'α = '+nf(a,1), pts:gs.map(g=>[g,spd(a,g)]), col:DL.SER[[4,0,2][i]], w:2.3})),
          xmin:1, xmax:12, ymin:1, ymax:4, xt:[1,2,4,6,8,10,12], xl:'tokens rascunhados γ', yl:'ganho S (×)', xf:v=>nf(v,0), yf:v=>nf(v,1), tf:v=>nf(v,2)+'×', marks:[{x:G,label:'γ = '+G}]})(api); }}
  ],
  cards:{
    oque:'Conjunto de técnicas que reduzem latência, aumentam a vazão e cortam memória na geração autorregressiva: KV-cache, batching contínuo, atenção otimizada, paralelismo, quantização e decodificação especulativa, reunidas numa engine de inferência.',
    intuicao:'O decode é limitado pela banda de memória: cada token relê os pesos e o KV-cache, e a GPU passa a maior parte do tempo esperando dados. Agrupar pedidos reaproveita a mesma leitura de pesos; quantizar e rascunhar reduzem o que se lê por token entregue.',
    quando:'Sempre que o modelo é servido a muitos usuários, ou com orçamento de GPU, memória ou latência. É o cap. 8 do livro, com vLLM/TGI no serving e formatos GGUF, GPTQ e EXL2.',
    limite:'A quantização perde qualidade e precisa de avaliação; a decodificação especulativa só ajuda com um bom modelo de rascunho (α alto) e pouco lote; o batching contínuo troca latência individual por vazão; o KV-cache domina a memória em contextos longos.',
    custo:`Para o Llama-3-8B em bf16, ${nf(WBF/1e9,1)} GB de pesos e ${nf(KVTOK/1024,0)} KiB de KV por token; o custo por token cai com o tamanho do lote até a saturação de computação (ponto de equilíbrio em ${nf(RIDGE,0)} FLOP/byte nesta GPU).`
  },
  refs:[
    {k:'paper', t:'Kwon, W. et al. (2023). Efficient Memory Management for Large Language Model Serving with PagedAttention. SOSP 2023. arXiv:2309.06180.', u:'https://arxiv.org/abs/2309.06180'},
    {k:'paper', t:'Leviathan, Y.; Kalman, M.; Matias, Y. (2023). Fast Inference from Transformers via Speculative Decoding. ICML 2023. arXiv:2211.17192.', u:'https://arxiv.org/abs/2211.17192'},
    {k:'paper', t:'Dao, T.; Fu, D. Y.; Ermon, S.; Rudra, A.; Ré, C. (2022). FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness. NeurIPS 2022. arXiv:2205.14135.', u:'https://arxiv.org/abs/2205.14135'},
    {k:'paper', t:'Dettmers, T.; Pagnoni, A.; Holtzman, A.; Zettlemoyer, L. (2023). QLoRA: Efficient Finetuning of Quantized LLMs. NeurIPS 2023. arXiv:2305.14314.', u:'https://arxiv.org/abs/2305.14314'},
    {k:'soft', t:'vLLM — high-throughput LLM serving engine.', u:'https://github.com/vllm-project/vllm'}
  ],
  books:[['llmhb','Cap. 8 — Inference Optimization'],['aieng','Otimização de inferência'],['nlpt','Eficiência em produção: destilação e quantização']],
  flow:'inference_opt'
});
})();
