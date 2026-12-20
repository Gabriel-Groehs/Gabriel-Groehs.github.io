/* Fluxo de Caixa Descontado (DCF) — Fisher (1930), The Theory of Interest; perpetuidade de Gordon & Shapiro (1956); CAPM (Sharpe, 1964).
   Exemplo: valuation do patrimônio de um banco por fluxo ao acionista (FCFE), k_e pelo CAPM com r_f da curva DI. */
(function(){
const CF = [120,132,144,155,165], KE = .18, G = .06;
const DF = CF.map((_,i)=>1/Math.pow(1+KE,i+1));
const PV = CF.map((c,i)=>c*DF[i]);
const val = (k,g)=>CF.reduce((s,c,i)=>s+c/Math.pow(1+k,i+1),0) + CF[4]*(1+g)/(k-g)/Math.pow(1+k,5);
const nf = (v,d=1)=>new Intl.NumberFormat('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d}).format(v);

DL.model({
  id:'fluxo_de_caixa_descontado', name:'Fluxo de Caixa Desc.', full:'Fluxo de Caixa Descontado (DCF, discounted cash flow)', year:1930,
  authors:'Irving Fisher', venue:'The Theory of Interest (Macmillan)',
  fam:'alm', tipo:'sup', apps:['tab'],
  summary:'Um real amanhã vale menos que um real hoje. O DCF projeta os fluxos de caixa, desconta cada um pela taxa que remunera o seu risco e soma tudo em reais de hoje: é assim que se avalia um banco.',
  diaTitle:'valuation por FCFE: CAPM, fatores de desconto e perpetuidade',
  vb:'0 0 960 510',
  legend:['box','op','edge'],
  diagram: D => {
    const sb = D.sb, cx = [352,422,492,562,632], sc = 80/165, b0 = 150, b1 = 318;
    const bar = (x, base, v, o) => `<rect class="gr" x="${x-19}" y="${(base-v*sc).toFixed(1)}" width="38" height="${(v*sc).toFixed(1)}" rx="2" fill="var(--bc)" fill-opacity=".85" ${D.dat(o)}/>`;
    // mini curva DI (vértices 6m..10a)
    const vx = [48,82,116,150,184,218], vr = [14.9,14.6,13.9,13.5,13.2,13.0], vy = r => 128-(r-12.5)/2.5*60;
    const curve = 'M'+vx.map((x,i)=>`${x} ${vy(vr[i]).toFixed(1)}`).join(' L');
    // grade de sensibilidade
    const KS = [.17,.18,.19], GS = [.05,.06,.07], VV = GS.map(g=>KS.map(k=>val(k,g)));
    const vmin = 940, vmax = 1260;
    let grid = '';
    GS.forEach((g,i)=>KS.forEach((k,j)=>{
      const x = 92+j*84, y = 432+i*24, v = VV[i][j], op = .12+.7*(v-vmin)/(vmax-vmin);
      grid += `<rect class="gc" x="${x}" y="${y}" width="80" height="21" rx="3" fill="var(--bc)" fill-opacity="${op.toFixed(2)}"/>`;
      grid += `<text class="tmb" x="${x+40}" y="${y+15}" text-anchor="middle" style="font-size:11.5px${i===1&&j===1?';font-weight:800':''}">${nf(v,1)}</text>`;
    }));
    return `
    <!-- TAXA AJUSTADA AO RISCO -->
    ${D.plate({x:16,y:36,w:232,h:348,label:'TAXA AJUSTADA AO RISCO',s:1,n:1,hot:[1]})}
    ${D.edge([[40,132],[232,132]],{s:1,n:1,hot:[],noarrow:true,flow:false})}
    ${D.curve(curve,{s:1,n:1,hot:[1],w:2.4})}
    ${vx.map((x,i)=>`<g class="nu" ${D.dat({s:1,n:1,hot:i===5?[1]:[]})}><circle cx="${x}" cy="${vy(vr[i]).toFixed(1)}" r="${i===5?5:3.6}"/></g>`).join('')}
    ${['6m','1a','2a','3a','5a','10a'].map((t,i)=>D.txt(vx[i],147,t,{c:'t2',s:1,n:1,size:10.5})).join('')}
    ${D.txt(228,58,'curva DI pré, % a.a.',{c:'t2',a:'end',s:1,n:1,size:11})}
    ${D.txt(58,62,'14,9%',{c:'tm',a:'start',s:1,n:1,size:10.5})}
    ${D.txt(206,100,'13,0%',{c:'tmb',s:1,n:1,hot:[1],size:11})}
    ${D.box({x:28,y:160,w:208,h:40,t:'r'+'<tspan dy="3.6" font-size="74%">f</tspan><tspan dy="-3.6"> = 13,0%</tspan>',sub:'NTN-F de 10 anos (curva DI)',s:1,n:1})}
    ${D.op({x:132,y:214,r:10,t:'+',s:1,n:1})}
    ${D.box({x:28,y:228,w:208,h:40,t:'β · ERP = 5,0%',sub:'β = 1,0 × prêmio de mercado 5%',s:1,n:1,badge:false})}
    ${D.edge([[132,268],[132,292]],{s:1,n:1})}
    ${D.box({x:28,y:292,w:208,h:44,t:'k'+'<tspan dy="3.6" font-size="74%">e</tspan><tspan dy="-3.6"> = 18,0% a.a.</tspan>',sub:'custo do capital próprio',c:'dark',s:1,n:1,hot:[1,2],badge:false})}
    ${D.txt(132,360,'CAPM (Sharpe, 1964)',{c:'t2',s:1,n:1,size:11})}
    <!-- FLUXOS, DESCONTO E VALOR PRESENTE -->
    ${D.plate({x:262,y:36,w:414,h:348,label:'FLUXOS → DESCONTO → VALOR PRESENTE (R$ mi)',s:0,n:0,hot:[0]})}
    ${D.edge([[318,b0],[664,b0]],{s:0,n:0,noarrow:true,flow:false})}
    ${D.txt(294,104,sb('FCFE','t'),{c:'tmb',s:0,n:0,hot:[0],size:12.5})}
    ${CF.map((v,i)=>bar(cx[i],b0,v,{s:0,n:0})+D.txt(cx[i],(b0-v*sc-6).toFixed(1),nf(v,0),{c:'tmb',s:0,n:0,hot:[0],size:12})).join('')}
    ${D.txt(294,192,sb('DF','t'),{c:'tmb',s:2,n:2,hot:[2],size:12.5})}
    ${D.edge([[236,314],[252,314],[252,206],[323,206]],{s:2,n:2})}
    ${cx.map((x,i)=>D.edge([[x,b0+2],[x,180]],{s:2,n:2,flow:false})+D.box({x:x-29,y:180,w:58,h:28,t:'× '+nf(DF[i],3),fs:12.5,s:2,n:2,badge:i===0})+D.edge([[x,208],[x,244]],{s:3,n:3,flow:false})).join('')}
    ${D.txt(294,290,sb('PV','t'),{c:'tmb',s:3,n:3,hot:[3],size:12.5})}
    ${D.edge([[318,b1],[664,b1]],{s:3,n:3,noarrow:true,flow:false})}
    ${PV.map((v,i)=>bar(cx[i],b1,v,{s:3,n:3})+D.txt(cx[i],(b1-v*sc-6).toFixed(1),nf(v,1),{c:'tmb',s:3,n:3,hot:[3],size:12})).join('')}
    ${cx.map((x,i)=>D.txt(x,335,'ano '+(i+1),{c:'t2',s:0,n:0,size:11})).join('')}
    ${D.brace({x1:334,x2:650,y:342,label:'Σ PV = 436,2',c:'tmb',s:5,n:5,hot:[5]})}
    <!-- VALOR TERMINAL -->
    ${D.plate({x:690,y:36,w:254,h:348,label:'VALOR TERMINAL (GORDON)',s:4,n:4,hot:[4]})}
    ${[174.9,185.4,196.5,208.3,220.8,234.1,248.1].map((v,i)=>`<rect class="gr" x="${706+i*22}" y="${(110-v*.18).toFixed(1)}" width="16" height="${(v*.18).toFixed(1)}" rx="2" fill="var(--bc)" fill-opacity="${(.85-i*.09).toFixed(2)}" ${D.dat({s:4,n:4})}/>`).join('')}
    ${D.txt(884,104,'… ∞',{c:'t1',s:4,n:4,hot:[4],size:15})}
    ${D.txt(817,127,'anos 6, 7, 8 … crescendo g = 6% a.a.',{c:'t2',s:4,n:4,size:11})}
    ${D.box({x:704,y:138,w:226,h:40,t:'CF₆ = 174,9',sub:'165 × (1 + 6%)',s:4,n:4})}
    ${D.op({x:817,y:192,r:10,t:'÷',s:4,n:4})}
    ${D.box({x:704,y:206,w:226,h:40,t:'k'+'<tspan dy="3.6" font-size="74%">e</tspan><tspan dy="-3.6"> − g = 12,0%</tspan>',sub:'18,0% − 6,0%',s:4,n:4,badge:false})}
    ${D.edge([[817,246],[817,262]],{s:4,n:4})}
    ${D.box({x:704,y:262,w:226,h:40,t:'TV₅ = 1.457,5',sub:'valor no fim do ano 5',c:'gold',s:4,n:4,badge:false})}
    ${D.op({x:817,y:318,r:10,t:'×',s:4,n:4})}
    ${D.txt(834,322,'DF₅ = 0,437',{c:'tm',a:'start',s:4,n:4,hot:[4],size:11.5})}
    ${D.box({x:744,y:336,w:146,h:36,t:'PV(TV) = 637,1',fs:13,s:4,n:4,hot:[4,5],badge:false})}
    <!-- SOMA E VALOR -->
    ${D.edge([[492,380],[492,440],[645,440]],{s:5,n:5,flow:2})}
    ${D.edge([[817,372],[817,404],[660,404],[660,425]],{s:5,n:5,flow:2})}
    ${D.op({x:660,y:440,r:15,t:'Σ',s:5,n:5})}
    ${D.edge([[675,440],[700,440]],{s:5,n:5})}
    ${D.box({x:700,y:418,w:244,h:46,t:'V₀ = 1.073,3',sub:'valor do patrimônio · R$ milhões',c:'dark',s:5,n:5,fs:16})}
    ${D.txt(822,486,'59% do valor vem da perpetuidade',{c:'t2',s:5,n:5,hot:[5],size:11})}
    <!-- SENSIBILIDADE -->
    <g class="grd" ${D.dat({s:6,n:6})}>${grid}<rect class="gf" x="174" y="454" width="82" height="23" rx="3"/></g>
    ${D.txt(24,412,'SENSIBILIDADE DE V₀ (R$ mi)',{c:'tmb',a:'start',s:6,n:6,hot:[6],size:11.5})}
    ${['17%','18%','19%'].map((t,j)=>D.txt(132+j*84,426,'kₑ '+t,{c:'tm',s:6,n:6,size:11})).join('')}
    ${['g 5%','g 6%','g 7%'].map((t,i)=>D.txt(84,447+i*24,t,{c:'tm',a:'end',s:6,n:6,size:11})).join('')}
    ${D.txt(352,450,'kₑ +1 p.p.: −7,8%',{c:'tmb',a:'start',s:6,n:6,hot:[6],size:11})}
    ${D.txt(352,472,'kₑ −1 p.p.: +9,2%',{c:'tmb',a:'start',s:6,n:6,hot:[6],size:11})}
    `;
  },
  steps:[
    {t:'Fluxos ao acionista', d:'$FCFE_t$ projetado', cap:'O DCF começa pela projeção do fluxo de caixa livre ao acionista (FCFE, <i>free cash flow to equity</i>): o lucro do banco menos o capital que ele precisa reter para crescer a carteira sob Basileia. Aqui, de 120 a 165 milhões de reais por ano.',
      ex:'FCFE_1=120\\;\\to\\;FCFE_5=165\\;(\\text{R\\$ mi})'},
    {t:'Taxa de desconto', d:'$k_e=r_f+\\beta\\cdot ERP$', cap:'A taxa precisa remunerar o risco de quem recebe o fluxo. Pelo CAPM, o custo do capital próprio soma a taxa livre de risco da curva DI (NTN-F de 10 anos, 13%) ao beta vezes o prêmio de mercado: 18% ao ano.',
      ex:'k_e=13{,}0\\%+1{,}0\\times5{,}0\\%=18{,}0\\%'},
    {t:'Fator de desconto', d:'$DF_t=(1+k_e)^{-t}$', cap:'Cada ano recebe um fator de desconto, o valor hoje de um real recebido na data t. A 18% ao ano, um real do ano 5 vale só 0,437 hoje: juros são o preço do tempo (Fisher).',
      ex:'DF_5=1/1{,}18^{5}=0{,}437'},
    {t:'Valor presente', d:'$PV_t=CF_t\\cdot DF_t$', cap:'Multiplicar cada fluxo pelo seu fator põe reais de datas diferentes na mesma moeda, a de hoje. Os 165 do ano 5 viram 72,1, e os cinco anos somam 436,2 milhões.',
      ex:'PV_5=165\\times0{,}437=72{,}1'},
    {t:'Valor terminal', d:'Gordon: $CF_6/(k_e-g)$', cap:'Depois do horizonte explícito, o fluxo cresce a uma taxa estável g para sempre. A perpetuidade de Gordon resume esse infinito: 174,9 / (18% − 6%) = 1.457,5 no ano 5, ou 637,1 em reais de hoje.',
      ex:'TV_5=174{,}9/0{,}12=1.457{,}5'},
    {t:'Valor do banco', d:'$V_0=\\sum PV_t+PV(TV)$', cap:'O valor é a soma de tudo trazido a hoje: 436,2 do horizonte explícito mais 637,1 do terminal, 1.073,3 milhões. Quase 60% do valor mora na perpetuidade, por isso as premissas de longo prazo dominam o resultado.',
      ex:'V_0=436{,}2+637{,}1=1.073{,}3'},
    {t:'Sensibilidade', d:'grade $k_e\\times g$', cap:'Um DCF honesto mostra a faixa, não só o ponto. Um ponto percentual a mais em k<sub>e</sub> corta o valor em 7,8%; um a menos eleva em 9,2%, e o crescimento g empurra na direção oposta.',
      ex:'S=(989{,}7-1.172{,}1)/2=-91{,}2\\text{ por p.p.}'}
  ],
  fm:[
    {n:0, tex:'FCFE_t=LL_t-\\Delta K_t', lbl:'fluxo ao acionista: lucro líquido menos capital retido'},
    {n:1, tex:'k_e=r_f+\\beta\\,\\big(E[R_m]-r_f\\big)', lbl:'CAPM: custo do capital próprio'},
    {n:2, tex:'DF_t=\\frac{1}{(1+k_e)^{t}}', lbl:'fator de desconto: valor hoje de R$ 1 na data t'},
    {n:3, tex:'PV=\\sum_{t=1}^{N}\\frac{CF_t}{(1+r)^{t}}', lbl:'valor presente do horizonte explícito'},
    {n:4, tex:'TV_N=\\frac{CF_{N+1}}{k_e-g},\\quad k_e>g', lbl:'perpetuidade crescente de Gordon'},
    {n:5, tex:'V_0=\\sum_{t=1}^{N}CF_t\\,DF_t+TV_N\\,DF_N', lbl:'valor = horizonte explícito + terminal descontado'},
    {n:6, tex:'S\\approx\\frac{V_0(k_e+h)-V_0(k_e-h)}{2h}', lbl:'sensibilidade por diferença central (h = 1 p.p.)'}
  ],
  charts:[
    {name:'Valor × taxa de desconto', prov:'calc', note:'V₀ calculado pelas equações do DCF com os fluxos do exemplo (120 a 165, R$ mi) para k<sub>e</sub> de 14% a 26% e três crescimentos terminais. Quando k<sub>e</sub> se aproxima de g a perpetuidade explode: o valor é convexo na taxa.',
      fn: api => {
        const ks = Array.from({length:121},(_,i)=>.14+i*.001);
        const mk = g => ks.map(k=>[+(k*100).toFixed(1), val(k,g)]);
        return DL.C.lines({xmin:14, xmax:26, ymin:0, ymax:2100, xl:'kₑ (% a.a.)', yl:'V₀ (R$ milhões)', xt:[14,16,18,20,22,24,26], yt:[0,500,1000,1500,2000],
          yf:v=>api.nf(v,0), xf:v=>api.nf(v,0), tf:v=>api.nf(v,1), l:52, marks:[{x:18, label:'kₑ = 18%'}],
          points:[{x:18, y:val(.18,.06), col:DL.SER[0], label:'1.073,3'}],
          series:[{name:'g = 8%', pts:mk(.08), col:DL.SER[1]},{name:'g = 6%', pts:mk(.06), col:DL.SER[0]},{name:'g = 4%', pts:mk(.04), col:DL.SER[2]}]})(api);
      }},
    {name:'Composição do valor', prov:'calc', note:'Valor presente de cada fluxo e da perpetuidade (k<sub>e</sub> = 18%, g = 6%). A perpetuidade responde por 59% dos 1.073,3 milhões: no DCF de um banco, as premissas de longo prazo pesam mais que os cinco anos projetados.',
      fn: api => DL.C.bars({cats:['Ano 1','Ano 2','Ano 3','Ano 4','Ano 5','Perpetuidade'], series:[{name:'valor presente (R$ mi)', vals:[...PV, CF[4]*(1+G)/(KE-G)*DF[4]]}], dec:1, min:0, max:700, hl:[5], xl:'R$ milhões a valor de hoje', catHead:'Componente'})(api)}
  ],
  cards:{
    oque:'Método que converte fluxos de caixa futuros em <b>valor presente</b>, descontando cada um por uma taxa que remunera o tempo e o risco. Base de valuation, precificação, projetos e valor econômico de ativos e passivos.',
    intuicao:'Dinheiro tem preço no tempo: quem espera exige juros, e quem corre risco exige prêmio. Descontar é traduzir cada fluxo futuro para reais de hoje antes de somar.',
    quando:'Valuation de bancos e participações (FCFE ou dividendos), precificação de ativos e passivos a mercado, valor econômico do patrimônio (EVE) em IRRBB e análise de aquisições.',
    limite:'Muito sensível a k<sub>e</sub> e g (o terminal costuma pesar mais da metade); projeções otimistas contaminam tudo; taxa única ignora a estrutura a termo e mudanças de risco ao longo do tempo.',
    custo:'Planilha O(N) fluxos; o trabalho real está nas premissas: projeção de carteira, capital regulatório, payout, beta e prêmio de risco.'
  },
  refs:[
    {k:'paper', t:'Fisher, I. (1930). The Theory of Interest. New York: Macmillan.', u:'https://oll.libertyfund.org/title/fisher-the-theory-of-interest'},
    {k:'paper', t:'Williams, J. B. (1938). The Theory of Investment Value. Cambridge, MA: Harvard University Press.'},
    {k:'paper', t:'Gordon, M. J.; Shapiro, E. (1956). Capital equipment analysis: the required rate of profit. Management Science, 3(1), 102–110.', u:'https://doi.org/10.1287/mnsc.3.1.102'},
    {k:'paper', t:'Sharpe, W. F. (1964). Capital asset prices: a theory of market equilibrium under conditions of risk. The Journal of Finance, 19(3), 425–442.', u:'https://doi.org/10.1111/j.1540-6261.1964.tb02865.x'},
    {k:'read', t:'Damodaran, A. (2012). Investment Valuation: Tools and Techniques for Determining the Value of Any Asset, 3. ed. Hoboken: Wiley (cap. sobre instituições financeiras).'}
  ],
  books:[]
});
})();
