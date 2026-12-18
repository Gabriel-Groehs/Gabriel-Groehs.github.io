/* GERADO por scripts/fin_atlas/build.py — não edite; mude ATLASES no build.py. Atlas: Atlas de FP&A */
/* Atlas FP&A, M&A e Contabilmetria — famílias, tipos e aplicações (página) e VCONF (estúdio de vídeo).
   Regra do atlas: todo modelo traz um exemplo concreto de risco bancário (crédito, covenants, provisões, margem). */
window.VCONF = {atlas:'FP&A, M&A e Contabilmetria', page:'atlas_fpa_ma_contabilmetria.html', urlShort:'gabriel-groehs.github.io/<b>atlas_fpa_ma_contabilmetria</b>', hash:true, unit:'Modelo', unitEN:'Model', partLabel:'Parte'};
DL.FAMS = [
  {k:'fpa', n:'I', t:'FP&A: planejamento e desempenho', c:'#2f6db5'},
  {k:'ma', n:'II', t:'M&A, valuation e financiamento', c:'#c2416b'},
  {k:'cont', n:'III', t:'Contabilmetria', c:'#13917f'},
  {k:'alm', n:'IV', t:'ALM, liquidez e capital', c:'#8a5cc7'}
];
DL.TIPOS = [
  {k:'plan', t:'Planejamento, orçamento e variações'},
  {k:'val', t:'Valuation e estrutura de capital'},
  {k:'emp', t:'Contabilidade empírica'},
  {k:'det', t:'Detecção de risco e manipulação'},
  {k:'bal', t:'Balanço, juros, liquidez e capital'}
];
DL.APPS = [
  {k:'banco', t:'Gestão do próprio banco'},
  {k:'credito', t:'Análise de crédito corporativo'},
  {k:'transacao', t:'Transações e financiamento estruturado'},
  {k:'supervisao', t:'Auditoria, supervisão e compliance'}
];

window.VCONF = {"atlas": "Atlas de FP&A", "page": "atlas_fpa.html", "urlShort": "gabriel-groehs.github.io/<b>atlas_fpa</b>", "hash": true, "unit": "Modelo", "unitEN": "Model", "partLabel": "Parte"};
DL.FAMS = [{"k": "orc", "n": "I", "t": "Orçamento e variações", "c": "#2f6db5"}, {"k": "rent", "n": "II", "t": "Rentabilidade e alavancagem", "c": "#d9822b"}, {"k": "caixa", "n": "III", "t": "Caixa, projeção e risco do plano", "c": "#13917f"}];
(function(){ const SUB = {"pvm": "orc", "cvp": "orc", "obz": "orc", "rolling": "orc", "dupont": "rent", "alavancagem": "rent", "unit_econ": "rent", "ebitda_bridge": "rent", "ccc": "caixa", "tres_dem": "caixa", "tornado": "caixa", "mc_orcamento": "caixa"}, add = DL.model;
  DL.model = def => { if (!SUB[def.id]) return; def.fam = SUB[def.id]; add(def); }; })();
