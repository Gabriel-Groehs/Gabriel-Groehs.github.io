/* Liquidity Gap Ladder — escada de gaps de liquidez (BCBS, 2008: Principles for Sound Liquidity Risk Management and Supervision).
   Diagrama: tabela de fluxos por banda (contratual + comportamental), escada de gaps marginais e acumulados,
   colchão de HQLA com haircuts (CBC) e horizonte de sobrevivência. Números ilustrativos, em R$ bilhões. */
(function(){
const B = ['O/N','2–7d','8–30d','1–3m','3–6m','6–12m'];
const DAYS = [1,7,30,90,180,365];
const R1 = [1.2,1.8,3.0,5.0,6.0,8.5], R2 = [0.8,1.2,2.0,3.0,3.0,3.5];   /* entradas: crédito, títulos */
const R3 = [0.5,2.0,3.5,4.5,5.0,6.5], R4 = [1.0,1.5,2.5,2.5,2.5,2.5];   /* saídas contratuais: CDB, atacado */
const R5 = [1.5,1.0,1.2,1.5,0.6,0.6], R6 = [0.5,0.5,0.8,1.0,0.4,0.4];   /* comportamentais: à vista, linhas */
const IN = B.map((_,j)=>R1[j]+R2[j]), OC = B.map((_,j)=>R3[j]+R4[j]), BH = B.map((_,j)=>R5[j]+R6[j]);
const OUT = B.map((_,j)=>OC[j]+BH[j]), GAP = B.map((_,j)=>IN[j]-OUT[j]);
const cum = a => a.reduce((o,v,i)=>(o.push((i?o[i-1]:0)+v), o), []);
const CG = cum(GAP);
const HQ = [[7.0,0],[2.0,.15],[1.6,.5]], CBC = HQ.reduce((s,q)=>s+q[0]*(1-q[1]),0);      /* 9,5 */
const stressCG = (m, fin) => cum(B.map((_,j)=>IN[j]*fin-OC[j]-BH[j]*m));
const horizon = cg => { for (let j=0;j<cg.length;j++) if (CBC+cg[j]<0){ const d0 = j?DAYS[j-1]:0, c0 = j?cg[j-1]:0; return d0+(DAYS[j]-d0)*(CBC+c0)/(c0-cg[j]); } return null; };
const fx = (v,d=1) => (v<-1e-9?'−':v>1e-9&&d<0?'+':'')+Math.abs(v).toFixed(Math.abs(d)).replace('.',',');
const CS = stressCG(1.8,.95);

DL.model({
  id:'liquidity_gap_ladder', name:'Liquidity Gap Ladder', full:'Escada de gaps de liquidez por banda de vencimento', year:2008,
  authors:'Comitê de Basileia (BCBS)', venue:'BIS · Principles for Sound Liquidity Risk Management',
  fam:'liq', tipo:'rep', apps:['ts','tab'],
  summary:'A escada distribui cada entrada e saída de caixa por banda de vencimento, soma os gaps e compara o buraco acumulado com o colchão de ativos líquidos. O resultado é quantos dias o banco aguenta.',
  diaTitle:'fluxos por banda, gaps, colchão HQLA e horizonte',
  vb:'0 0 960 540',
  legend:['box','op','edge'],
  diagram: D => {
    const cx = j => 190 + j*42, bx = j => 540 + j*72;
    const rect = (x,y,w,h,op,o,extra) => `<rect class="grx" x="${x}" y="${y}" width="${w}" height="${h}" rx="2.5" fill="var(--bc)" fill-opacity="${op}" ${extra||''} ${D.dat(o)}/>`;
    const line = (x1,y1,x2,y2,o,dash) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--bc)" stroke-opacity=".75" stroke-width="1.3"${dash?' stroke-dasharray="5 4"':''} ${D.dat(o)}/>`;
    const row = (y, lab, vals, o) => D.txt(28, y+4, lab, {c:'t2', a:'start', size:11, s:o.s, n:o.n, hot:o.hot})
      + vals.map((v,j)=>rect(cx(j)-19, y-9, 38, 18, (.12+.5*v/8.5).toFixed(2), Object.assign({}, o, {style:`transition-delay:${j*50}ms`})) + D.txt(cx(j), y+4, fx(v), {c:'tm', size:10.5, s:o.s, n:o.n})).join('');
    const sum = (y, lab, vals, o) => line(150, y-13, 422, y-13, {s:o.s, n:o.n, hot:[]}) + D.txt(28, y+4, lab, {c:'tmb', a:'start', size:11.5, s:o.s, n:o.n, hot:o.hot})
      + vals.map((v,j)=>D.txt(cx(j), y+4, fx(v), {c:'tmb', size:11.5, s:o.s, n:o.n, hot:o.hot})).join('');
    /* escada (painel B) */
    const Z1 = 112, Z2 = 224, K = 6;
    let lad = '';
    B.forEach((b,j)=>{
      const x = bx(j), dl = `transition-delay:${j*70}ms`;
      lad += rect(x-13, Z1-K*IN[j], 12, K*IN[j], .8, {s:2, n:2, style:dl});
      lad += rect(x+1, Z1, 12, K*OC[j], .8, {s:2, n:0, hot:[2], style:dl});
      lad += rect(x+1, Z1+K*OC[j], 12, K*BH[j], .45, {s:2, n:1, hot:[2], style:dl});
      lad += D.txt(x, 192, fx(GAP[j]), {c:'tmb', size:11.5, s:2, n:2, hot:[2]});
      lad += D.txt(x, 210, fx(CG[j]), {c:'tmb', size:11.5, s:3, n:3, hot:[3]});
      lad += rect(x-11, Z2, 22, K*Math.abs(CG[j]), .5, {s:3, n:3, style:dl});
      lad += D.txt(x, 318, b, {c:'tm', size:11, s:2, n:2});
    });
    const cgPath = 'M'+B.map((_,j)=>`${bx(j)} ${(Z2+K*Math.abs(CG[j])).toFixed(1)}`).join(' L');
    const fr = (CBC+CS[1])/(CS[1]-CS[2]), xh = bx(1)+(bx(2)-bx(1))*fr, yC = Z2+K*CBC;
    const stPath = 'M'+[0,1,2].map(j=>`${bx(j)} ${(Z2+K*Math.abs(CS[j])).toFixed(1)}`).join(' L');
    return `
    ${D.plate({x:16,y:28,w:420,h:300,label:'FLUXOS POR BANDA · R$ BI',s:0,n:0,hot:[0,1]})}
    ${B.map((b,j)=>D.txt(cx(j), 56, b, {c:'tmb', size:11, s:0, n:0})).join('')}
    ${D.txt(28,78,'ENTRADAS',{c:'tmb',a:'start',size:10.5,s:0,n:0})}
    ${row(96,'Crédito · amortização',R1,{s:0,n:0,hot:[0]})}
    ${row(118,'Títulos que vencem',R2,{s:0,n:0,hot:[0]})}
    ${sum(142,'Σ entradas',IN,{s:0,n:0,hot:[0]})}
    ${D.txt(28,166,'SAÍDAS CONTRATUAIS',{c:'tmb',a:'start',size:10.5,s:0,n:0})}
    ${row(184,'CDB e depósito a prazo',R3,{s:0,n:0,hot:[0]})}
    ${row(206,'Captação de atacado',R4,{s:0,n:0,hot:[0]})}
    ${D.txt(28,230,'COMPORTAMENTAL (PREMISSAS)',{c:'tmb',a:'start',size:10.5,s:1,n:1,hot:[1]})}
    ${row(248,'À vista · runoff NMD',R5,{s:1,n:1,hot:[1]})}
    ${row(270,'Linhas comprometidas',R6,{s:1,n:1,hot:[1]})}
    ${sum(296,'Σ saídas',OUT,{s:1,n:1,hot:[1]})}

    ${D.plate({x:456,y:28,w:488,h:300,label:'ESCADA DE GAPS · R$ BI',s:2,n:2,hot:[2,3,5]})}
    ${line(476,Z1,932,Z1,{s:2,n:2,hot:[]})}
    ${D.txt(472,100,'↑ entra',{c:'t2',a:'start',size:10.5,s:2,n:2})}
    ${D.txt(472,132,'↓ sai',{c:'t2',a:'start',size:10.5,s:2,n:2})}
    ${D.txt(472,196,'gap',{c:'tmb',a:'start',size:11,s:2,n:2,hot:[2]})}
    ${D.txt(472,214,'acum.',{c:'tmb',a:'start',size:11,s:3,n:3,hot:[3]})}
    ${line(476,Z2,932,Z2,{s:3,n:3,hot:[]})}
    ${lad}
    ${D.curve(cgPath,{s:3,n:3,hot:[3],w:2})}
    ${line(476,yC,932,yC,{s:5,n:5,hot:[5]},true)}
    ${D.txt(932,yC+16,'−CBC = −9,5',{c:'tmb',a:'end',size:11,s:5,n:5,hot:[5]})}
    ${D.curve(stPath,{s:5,n:4,hot:[5],c:'dash',w:2})}
    ${D.txt(bx(2)+18,Z2+K*Math.abs(CS[2])-2,'estresse',{c:'t2',a:'start',size:10.5,s:5,n:4,hot:[5]})}
    <g class="bx" ${D.dat({s:5,n:5})}><circle cx="${xh.toFixed(1)}" cy="${yC}" r="6"/></g>
    ${D.txt(xh-8,yC+18,'h* ≈ 21 dias',{c:'tmb',a:'end',size:11.5,s:5,n:5,hot:[5]})}

    ${D.plate({x:16,y:350,w:420,h:178,label:'COLCHÃO · CBC = Σ (1 − hc) · HQLA',s:4,n:4,hot:[4]})}
    ${[['Nível 1','caixa · soberanos','7,0','(1 − 0%)','7,0'],['Nível 2A','corporativos AA−','2,0','(1 − 15%)','1,7'],['Nível 2B','ações · RMBS','1,6','(1 − 50%)','0,8']].map((r,i)=>{ const y = 392+i*46;
      return `${D.box({x:28,y:y-18,w:124,h:36,t:r[0],sub:r[1],s:4,n:4,badge:i===0?undefined:false,fs:13})}
      ${D.txt(184,y+4,'R$ '+r[2],{c:'tmb',size:12,s:4,n:4})}
      ${D.op({x:230,y:y,r:12,t:'×',s:4,n:4})}
      ${D.txt(248,y+4,r[3],{c:'tm',a:'start',size:11,s:4,n:4})}
      ${D.txt(326,y+4,r[4],{c:'tmb',size:12.5,s:4,n:4,hot:[4]})}`; }).join('')}
    ${D.brace({y1:374,y2:502,x:342,s:4,n:4})}
    ${D.box({x:364,y:416,w:64,h:44,t:'CBC',sub:'R$ 9,5',c:'dark',s:4,n:4,badge:false,fs:13})}

    ${D.plate({x:456,y:350,w:488,h:178,label:'HORIZONTE DE SOBREVIVÊNCIA',s:5,n:5,hot:[5]})}
    ${D.txt(700,386,'h* = min { h : CBC + CGₕ < 0 }',{c:'tmb',size:12.5,s:5,n:5,hot:[5]})}
    ${D.txt(470,420,'base',{c:'t2',a:'start',size:11,s:5,n:5})}
    ${rect(520,410,320,12,.35,{s:5,n:2,hot:[5]})}
    ${D.txt(848,420,'sobrevive',{c:'tmb',a:'start',size:11,s:5,n:5,hot:[5]})}
    ${D.txt(470,448,'estresse',{c:'t2',a:'start',size:11,s:5,n:5})}
    ${rect(520,438,171,12,.55,{s:5,n:4,hot:[5]})}
    ${rect(691,438,149,12,.08,{s:5,n:4,hot:[]},'stroke="var(--bc)" stroke-dasharray="3 3"')}
    ${D.op({x:691,y:444,r:9,t:'✕',fs:11,s:5,n:4,hot:[5]})}
    ${D.txt(848,448,'h* ≈ 21 d',{c:'tmb',a:'start',size:11,s:5,n:5,hot:[5]})}
    ${[[0,'0'],[1,'1d'],[7,'7d'],[30,'30d'],[90,'90d']].map(([d,l])=>{ const X = [520,560,630,730,840][[0,1,7,30,90].indexOf(d)]; return line(X,456,X,462,{s:5,n:5,hot:[]})+D.txt(X,474,l,{c:'tm',size:10.5,s:5,n:5}); }).join('')}
    ${D.box({x:470,y:486,w:222,h:30,t:'LCR = HQLA / NCO₃₀ ≥ 100%',fs:12.5,s:5,n:5,badge:false})}
    ${D.box({x:706,y:486,w:226,h:30,t:'limite: CG₃₀ ≥ −10% do ativo',fs:12.5,s:5,n:5,badge:false,c:'ghost'})}
    `;
  },
  steps:[
    {t:'Fluxos contratuais', d:'entradas e saídas por $h$', cap:'Cada fluxo do balanço vai para a banda de vencimento (time bucket) em que entra ou sai do caixa. Amortizações de crédito e títulos são entradas; CDB e captação de atacado são saídas contratuais.',
      ex:'8\\text{–}30\\text{d}:\\ In=5{,}0\\quad Out^{c}=6{,}0', sym:[['In_h','entradas na banda h'],['Out^{c}_h','saídas contratuais']]},
    {t:'Comportamental', d:'runoff e saques de linhas', cap:'Depósitos à vista não têm vencimento, então a saída vem de premissas de runoff por banda. Saques de linhas comprometidas e não renovação de atacado também entram como fluxos comportamentais.',
      ex:'O/N:\\ 20\\text{ bi}\\times7{,}5\\%=1{,}5\\text{ bi}', sym:[['\\rho_h','taxa de runoff da banda'],['u_h','uso de linhas']]},
    {t:'Gap por banda', d:'$Gap_h=In_h-Out_h$', cap:'Em cada banda, o gap é a diferença entre entradas e saídas, contratuais mais comportamentais. Gap negativo significa que o banco precisa arrumar caixa naquela janela de tempo.',
      ex:'Gap_{8\\text{–}30d}=5{,}0-8{,}0=-3{,}0', sym:[['Gap_h<0','déficit na banda'],['Gap_h>0','sobra na banda']]},
    {t:'Gap acumulado', d:'$CG_h=\\sum_{j\\le h}Gap_j$', cap:'Somando os gaps desde hoje, o gap acumulado mostra a necessidade líquida de caixa até cada horizonte. O buraco mais fundo é de R$ 8,0 bi em três meses, antes das bandas longas superavitárias.',
      ex:'CG_{3m}=-1{,}5-2{,}0-3{,}0-1{,}5=-8{,}0', sym:[['CG_h','gap acumulado'],['\\min_h CG_h','pior ponto da escada']]},
    {t:'Colchão (CBC)', d:'HQLA após haircut', cap:'A capacidade de contrapartida (counterbalancing capacity) é o estoque de ativos líquidos de alta qualidade (HQLA) após os descontos de Basileia. Nível 1 vale 100%, Nível 2A 85% e Nível 2B 50%.',
      ex:'7{,}0+2{,}0\\cdot0{,}85+1{,}6\\cdot0{,}5=9{,}5', sym:[['hc_k','haircut do nível k'],['HQLA','ativos líquidos de alta qualidade']]},
    {t:'Horizonte', d:'sobrevivência $h^*$', cap:'O horizonte de sobrevivência é a primeira banda em que o colchão não cobre o gap acumulado. No base sobra R$ 1,5 bi em três meses; no estresse o caixa acaba em cerca de 21 dias, antes dos 30 do LCR.',
      ex:'CBC+CG^{s}_{7d}=2{,}95\\quad CBC+CG^{s}_{30d}=-1{,}9', sym:[['h^*','horizonte de sobrevivência'],['NCO_{30}','saída líquida em 30 dias']]}
  ],
  fm:[
    {n:0, tex:'In_h=\\sum_{i\\in A}CF_{i,h},\\quad Out^{c}_h=\\sum_{j\\in P}CF_{j,h}', lbl:'fluxos contratuais de ativos A e passivos P na banda h'},
    {n:1, tex:'Out_h=Out^{c}_h+\\rho_h\\,D_{NMD}+u_h\\,L', lbl:'runoff ρ dos depósitos à vista e saque u das linhas L'},
    {n:2, tex:'Gap_h=In_h-Out_h', lbl:'gap marginal da banda'},
    {n:3, tex:'CG_h=\\sum_{j\\le h}Gap_j', lbl:'gap acumulado até o horizonte h'},
    {n:4, tex:'CBC=\\sum_k\\,(1-hc_k)\\,HQLA_k', lbl:'colchão após haircuts (Nível 1, 2A, 2B)'},
    {n:5, tex:'h^*=\\min\\{\\,h:\\ CBC+CG_h<0\\,\\}', lbl:'horizonte de sobrevivência'},
    {n:5, tex:'LCR=\\frac{HQLA}{NCO_{30d}}\\ge100\\%', lbl:'índice de cobertura de liquidez (Basileia III)'}
  ],
  charts:[
    {name:'Escada e sobrevivência', prov:'calc', note:'Escada do diagrama em R$ bi: barras são os gaps por banda e linhas, o gap acumulado no base e no estresse (runoff comportamental × 1,8 e entradas × 0,95). O estresse fura o colchão de 9,5 em cerca de 21 dias. Passe o mouse para ler os valores.',
      fn: api => {
        const {ctx} = api;
        const F = api.frame({l:46, r:14, t:14, b:40, xmin:0, xmax:6, ymin:-17, ymax:4, xticks:false, yt:[-16,-12,-8,-4,0,4], yl:'R$ bilhões', yf:v=>api.nf(v,0)});
        api.legend([{name:'gap da banda (base)', col:DL.SER[0]},{name:'acumulado · base', col:DL.SER[2], type:'ln'},{name:'acumulado · estresse', col:DL.SER[4], type:'ln'},{name:'− colchão (CBC)', col:'#8a96a3', type:'dash'}]);
        api.table(['Banda','Gap base','Acumulado base','Acumulado estresse','CBC + acum. estresse'], B.map((b,j)=>[b, api.nf(GAP[j],2), api.nf(CG[j],2), api.nf(CS[j],2), api.nf(CBC+CS[j],2)]));
        const P = cg => [[0,0], ...cg.map((v,j)=>[j+1, v])];
        const fr = (CBC+CS[1])/(CS[1]-CS[2]), xh = 2+fr, hd = horizon(CS);
        const t0 = api.now(); let hv = null;
        function draw(){
          const t = (api.now()-t0)/2600, p = api.STILL?1:api.easeIO(t);
          api.clear(); F.draw();
          B.forEach((b,j)=>api.text(b, F.X(j+.5), F.y1+15, {align:'center', size:10.5, col:hv===j?DL.TOK.t1:DL.TOK.t2, weight:hv===j?700:500}));
          GAP.forEach((g,j)=>{ const q = api.clamp(p*1.5-j*.08), x = F.X(j+.5)-12, y0 = F.Y(0), y1 = F.Y(g*q);
            ctx.fillStyle = DL.SER[0]; ctx.globalAlpha = hv==null||hv===j ? .8 : .35; ctx.fillRect(x, Math.min(y0,y1), 24, Math.abs(y1-y0)); ctx.globalAlpha = 1;
            if (q>=1) api.text(api.nf(g,1), x+12, g<0 ? y0-5 : y1-5, {align:'center', size:10, col:DL.TOK.t1, weight:600}); });
          ctx.save(); ctx.strokeStyle = '#8a96a3'; ctx.setLineDash([5,4]); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(F.x0, F.Y(-CBC)); ctx.lineTo(F.x1, F.Y(-CBC)); ctx.stroke(); ctx.restore();
          api.text('− CBC = −9,5', F.x1-4, F.Y(-CBC)-6, {align:'right', size:10.5, col:DL.TOK.t2, weight:600});
          api.line(F, P(CG), {col:DL.SER[2], w:2.4, prog:p});
          api.line(F, P(CS), {col:DL.SER[4], w:2.4, prog:p});
          if (p>=1){
            P(CG).slice(1).forEach(q=>api.dot(F.X(q[0]), F.Y(q[1]), 3, DL.SER[2]));
            P(CS).slice(1).forEach(q=>api.dot(F.X(q[0]), F.Y(q[1]), 3, DL.SER[4]));
            api.dot(F.X(xh), F.Y(-CBC), 5.5, DL.SER[4]);
            api.text(`estresse: h* ≈ ${api.nf(hd,0)} dias`, F.X(xh)+9, F.Y(-CBC)+16, {size:11, col:DL.TOK.t1, weight:700});
            api.text('base: folga mínima de 1,5 em 1–3m', F.X(3.3), F.Y(-5.3), {size:10.5, col:DL.TOK.t1, weight:600});
          }
          return t < 1.05;
        }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null || x<F.x0 || x>F.x1){ hv = null; api.untip(); draw(); return; } const j = Math.max(0, Math.min(5, Math.floor((x-F.x0)/(F.x1-F.x0)*6))); hv = j; draw();
          api.tip(`<b>${B[j]}</b><br>entradas ${api.nf(IN[j],1)} · saídas ${api.nf(OUT[j],1)}<br>gap ${api.nf(GAP[j],1)} · acum. base ${api.nf(CG[j],1)}<br>acum. estresse ${api.nf(CS[j],2)}`, x, y); });
        return {};
      }},
    {name:'Horizonte × estresse', prov:'calc', note:'Horizonte de sobrevivência h* (interpolado em dias entre os fins de banda) quando o runoff comportamental é multiplicado por m, com entradas a 95%. Acima de m ≈ 1,2 o banco já não atravessa 90 dias; a linha tracejada marca os 30 dias do LCR.',
      fn: api => {
        const ms = Array.from({length:81},(_,i)=>1+i*.025), pts = [];
        ms.forEach(m=>{ const h = horizon(stressCG(m,.95)); pts.push([+m.toFixed(3), h==null?365:Math.min(365,h)]); });
        return DL.C.lines({xmin:1, xmax:3, ymin:0, ymax:370, xl:'multiplicador do runoff comportamental m', yl:'h* (dias)', yt:[0,30,90,180,365], xt:[1,1.5,2,2.5,3], xf:v=>api.nf(v,1), tf:v=>api.nf(v,0),
          series:[{name:'h*(m)', pts, col:DL.SER[4], w:2.4},{name:'30 dias (LCR)', pts:[[1,30],[3,30]], col:'#8a96a3', dash:[5,4], w:1.4}],
          marks:[{x:1.8, label:'cenário do diagrama'}]})(api);
      }}
  ],
  cards:{
    oque:'Tabela de fluxos de caixa projetados por banda de vencimento, com gaps marginais e acumulados comparados à capacidade de contrapartida (HQLA após haircuts).',
    intuicao:'É a agenda do caixa: em cada janela de tempo, quanto entra, quanto sai e se o colchão de ativos líquidos cobre o buraco acumulado até ali.',
    quando:'ALM e tesouraria no dia a dia, limites por horizonte, plano de contingência de liquidez e base para LCR, NSFR e testes de estresse.',
    limite:'É determinística: depende de premissas comportamentais para depósitos sem vencimento e linhas, e mostra cenários, não probabilidades.',
    custo:'Linear no número de fluxos, O(N·H). O custo real está nos dados por contrato e na governança das premissas.'
  },
  refs:[
    {k:'paper', t:'Basel Committee on Banking Supervision (2008). Principles for Sound Liquidity Risk Management and Supervision. Bank for International Settlements.', u:'https://www.bis.org/publ/bcbs144.htm'},
    {k:'paper', t:'Basel Committee on Banking Supervision (2013). Basel III: The Liquidity Coverage Ratio and liquidity risk monitoring tools. Bank for International Settlements.', u:'https://www.bis.org/publ/bcbs238.htm'},
    {k:'read', t:'Matz, L.; Neu, P. (orgs.) (2007). Liquidity Risk Measurement and Management: A Practitioner’s Guide to Global Best Practices. Wiley.'}
  ],
  books:[]
});
})();
