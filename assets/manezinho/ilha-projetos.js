/* Floripa TA — projeto de cada torre conhecida: cor, frente, sacadas e coroamento tirados de fotos públicas (Wikimedia Commons).
   A posição, a planta e a altura vêm do mapa; quem desenha é o trabalhador de ilha-motor.js (função casas).
   x, z: um ponto dentro do prédio, no mapa da ilha. n: para onde olha a frente. c: parede; e: parede da frente; d: faixas, muretas e lajes; v: guarda-corpo.
   t (frente): faixa (sacada corrida com mureta), bow (sacada curva), sacada (colunas de sacadas), vidro (pele de vidro), janela
   g (guarda): 0 vidro, 1 mureta, 2 grade, 4 mureta e vidro. topo: frontao, arco, pergola, coroa, caixa, telhado. l (lado): 0 cego, 2 janelas, 3 fitas
   nivel: A = conferido com foto; B = medidas reais, aparência aproximada */
window.MTAIlhaProjetos = (() => {
  "use strict";
  const SO = [-.36, -.93], S2 = [-.34, -.94], O = [-.97, -.24], N1 = [-.55, -.83];      // a avenida acompanha a baía e vai virando para o norte
  const l = (x, z, n, nivel, nome, q) => ({ x, z, n, nivel, nome, ...q });
  const lista = [
    // Novotel e vizinhos (fotos 32183164, 54893232, 58632400 e 58632402)
    l(-208, -1221, SO, "A", "Novotel", { t: "vidro", c: 0x8f9296, e: 0x5f6f7c, d: 0x6d7276, topo: "pergola", l: 3 }),
    l(-186, -1225, SO, "A", "Torre bege ao lado do Novotel", { t: "faixa", c: 0xb9a58c, e: 0x3a3430, d: 0xa8937a, topo: "caixa", l: 2 }),
    l(-159, -1237, SO, "A", "Torre branca de sacadas verdes", { t: "sacada", g: 1, c: 0xf4f4f0, d: 0x4f8577, v: 0x4f8577, topo: "caixa", l: 2 }),
    l(-85, -1262, SO, "A", "Torre cinza-azulada", { t: "bow", g: 0, c: 0xaab6bc, d: 0x8b9aa2, topo: "coroa", l: 3 }),
    l(-53, -1280, SO, "A", "Torre branca de prumadas", { t: "sacada", g: 1, c: 0xf6f5f1, d: 0xe9e7e0, topo: "caixa", l: 2 }),
    l(7, -1301, SO, "A", "Torre branca de lateral cega", { t: "faixa", c: 0xf7f7f5, e: 0x4a3b34, d: 0x5d4a42, topo: "caixa", l: 0 }),
    l(31, -1310, SO, "A", "Torre bege de sacadas curvas", { t: "bow", g: 1, c: 0xcdbfa8, d: 0xbcab90, topo: "coroa", l: 2 }),
    l(100, -1333, SO, "A", "Torre pêssego de quina escura", { t: "vidro", c: 0xe6c9a6, e: 0x33302e, d: 0x3a322c, topo: "caixa", l: 0 }),
    l(163, -1383, N1, "B", "", { t: "sacada", g: 0, c: 0xf5f4f0, d: 0xe3e0d8, topo: "coroa", l: 2 }),
    l(239, -1420, N1, "A", "Torre branca de sacadas verde-água", { t: "bow", g: 0, c: 0xfafaf8, d: 0xeef2f0, topo: "frontao", l: 2 }),
    l(270, -1436, N1, "B", "", { t: "sacada", g: 1, c: 0xe9dcc0, d: 0xd9c8a4, topo: "caixa", l: 2 }),
    // Didge, WK e a quadra da Othon Gama d'Eça
    l(-259, -1193, SO, "A", "Torre marrom do Didge", { t: "faixa", c: 0xe8e4da, e: 0x2a2320, d: 0xb59c80, topo: "caixa", l: 2 }),
    l(-277, -1189, SO, "A", "WK Design Hotel", { t: "faixa", c: 0xc4b099, e: 0x2a2320, d: 0xb59c80, topo: null, l: 3 }),
    l(-335, -1176, SO, "A", "Torre pêssego da Othon Gama d'Eça", { t: "sacada", g: 2, c: 0xf0dcc0, e: 0xe6c49c, d: 0xf3e6d2, topo: "caixa", l: 2 }),
    l(-326, -1145, SO, "B", "", { t: "sacada", g: 1, c: 0xf0ece2, d: 0xded6c6, topo: "caixa", l: 2 }),
    l(-356, -1153, SO, "A", "Torre branca de sacadas corridas", { t: "faixa", c: 0xf2f1ec, e: 0x8d989c, d: 0xf0efea, topo: null, l: 2 }),
    l(-409, -1142, SO, "A", "Torre branca de faixas pretas", { t: "faixa", c: 0xf7f6f2, e: 0x26292c, d: 0xf3f2ee, topo: "frontao", l: 3 }),
    l(-425, -1134, SO, "A", "Torre cinza de vidro", { t: "sacada", g: 0, c: 0xb8c0c3, d: 0xa7b0b4, topo: null, l: 3 }),
    l(-443, -1132, SO, "A", "Torre cinza-clara", { t: "bow", g: 0, c: 0xc5c8c6, d: 0xb4b8b6, topo: "coroa", l: 2 }),
    l(-471, -1125, SO, "A", "Torre marrom de topo em arco", { t: "bow", g: 1, c: 0x55423a, e: 0xc9b69c, d: 0xc3ae92, topo: "arco", l: 0 }),
    // da Praça Esteves Júnior para o oeste (foto 58632455)
    l(-561, -1103, SO, "A", "Torre branca de frontão e vidro azul", { t: "sacada", g: 0, c: 0xf8f8f6, d: 0xdfe6ea, topo: "frontao", l: 2 }),
    l(-611, -1078, SO, "A", "Torre bege-acinzentada", { t: "janela", c: 0xc2b7a4, d: 0xa99d8a, topo: "caixa", l: 2 }),
    l(-673, -1058, SO, "A", "Torre creme", { t: "sacada", g: 1, c: 0xf0e6d0, d: 0xe4d8be, topo: "caixa", l: 2 }),
    l(-693, -1050, SO, "A", "Torre branca de grelha", { t: "janela", c: 0xf6f5f0, d: 0xfbfbf9, topo: "caixa", l: 2 }),
    l(-714, -1043, SO, "A", "Torre marrom de sacadas curvas", { t: "bow", g: 4, c: 0x7a5d49, e: 0x4a3a31, d: 0x8d6b54, topo: "caixa", l: 2 }),
    l(-735, -1035, SO, "A", "Torre marrom-escura", { t: "faixa", c: 0x6d574a, e: 0x2c2522, d: 0x7d6351, topo: "coroa", l: 2 }),
    l(-754, -1029, SO, "A", "Torre bronze", { t: "faixa", c: 0xa58a6d, e: 0x3a2f28, d: 0x9c7d5f, topo: "telhado", l: 2 }),
    l(-787, -1018, SO, "A", "Torre bege de varandas", { t: "sacada", g: 4, c: 0xd9c8ab, d: 0xb89f7f, topo: "telhado", l: 2 }),
    l(-834, -1003, SO, "A", "Torre bege e cinza", { t: "bow", g: 0, c: 0xcfc7b8, d: 0xb3a998, topo: "caixa", l: 2 }),
    l(-960, -963, S2, "B", "", { t: "sacada", g: 0, c: 0xf1efe9, d: 0xd5d8d8, topo: "coroa", l: 2 }),
    l(-990, -944, S2, "B", "", { t: "faixa", c: 0xe9dfce, e: 0x40464a, d: 0xe2d6c2, topo: "caixa", l: 2 }),
    l(-1022, -934, S2, "B", "", { t: "bow", g: 1, c: 0xf3f1ec, d: 0xe5e1d8, topo: "caixa", l: 2 }),
    l(-1069, -934, S2, "B", "", { t: "sacada", g: 1, c: 0xd8c3a2, d: 0xc3a983, topo: "coroa", l: 2 }),
    l(-1088, -920, S2, "B", "", { t: "sacada", g: 0, c: 0xf5f3ee, d: 0x8a99a3, topo: "caixa", l: 2 }),
    // trecho norte, depois do Majestic (fotos 64209405 e 143841687)
    l(429, -1610, O, "A", "Torre branca e preta isolada", { t: "faixa", c: 0xf6f6f4, e: 0x25282b, d: 0xf4f4f1, topo: "caixa", l: 3 }),
    l(433, -1556, O, "A", "Torre de empena clara", { t: "sacada", g: 1, c: 0xefeeea, d: 0xe2e0da, topo: "caixa", l: 0 }),
    l(461, -1614, O, "A", "Torre marrom de sacadas", { t: "bow", g: 1, c: 0x9a7d66, e: 0x5a463a, d: 0xa58a72, topo: "caixa", l: 2 }),
    l(507, -1655, O, "A", "Torre branca de sacadas escuras", { t: "faixa", c: 0xf6f5f2, e: 0x3a3f42, d: 0xe8e7e2, topo: "coroa", l: 2 }),
    l(506, -1685, O, "A", "Torre verde e branca", { t: "sacada", g: 1, c: 0xf3f4f0, d: 0x5d8a75, v: 0x5d8a75, topo: "caixa", l: 2 }),
    l(503, -1707, O, "A", "Torre branca de faixas tijolo", { t: "faixa", c: 0xf2efe9, e: 0x8a5a48, d: 0xf0ede6, topo: "caixa", l: 2 }),
    l(509, -1722, O, "B", "", { t: "sacada", g: 1, c: 0xf5f4f0, d: 0xe6e3db, topo: "caixa", l: 2 }),
    l(509, -1750, O, "B", "", { t: "bow", g: 0, c: 0xe9e4d8, d: 0xd3ccbc, topo: "coroa", l: 2 }),
    l(518, -1784, O, "B", "", { t: "sacada", g: 2, c: 0xf0e7d6, d: 0xe0d2b8, topo: "caixa", l: 2 }),
    l(523, -1802, O, "B", "", { t: "janela", c: 0xefe9dc, d: 0xd9d0bd, topo: "caixa", l: 2 }),
    l(529, -1857, O, "B", "", { t: "bow", g: 1, c: 0xf4f1ea, d: 0xdcd6c8, topo: "caixa", l: 2 }),
  ];
  // sobrados do Centro Histórico: cor, tipo de janela de cima (4 arco com balcão, 5 reta com balcão, 6 guilhotina, 7 arco) e telhado, das fotos públicas
  const s = (x, z, c, jan, telha, nivel, nome) => lista.push({ x, z, nivel, nome, t: "sobrado", c, jan, telha });
  s(-13, -45, 0xcfe2cb, 5, false, "A", "Esquina verde-menta da barbearia"); s(-18, -47, 0xb8452f, 5, false, "A", "Sobrado vermelho"); s(-23, -49, 0xf1ede2, 5, false, "A", "Sobrado branco");      // foto 37662449
  s(-105, 37, 0xe6dcc4, 5, true, "A", "Esquina creme de balcões de ferro"); s(-111, 65, 0xb4a596, 4, false, "A", "Sobrado pardo de portas em arco"); s(-90, 54, 0xd9dcae, 4, false, "A", "Sobrado amarelo-claro de arcos");      // foto 58652172
  s(-49, -24, 0xe9c9b4, 5, false, "A", "Casa de Teatro Armação");      // fotos 143833469 a 143833472
  s(45, -24, 0xe8cf8a, 6, false, "B", "Casarão da esquina"); s(48, -33, 0xecd9a6, 6, false, "B", "");      // fotos 149566868 e 149566886
  s(-307, -7, 0x9c4f38, 7, true, "B", "Casarão marrom-avermelhado do Largo"); s(-306, -12, 0xc9607c, 5, false, "B", ""); s(-308, -29, 0xe9e2cf, 4, false, "B", ""); s(-315, -36, 0x86a8c6, 5, false, "B", "");      // fotos 28378128 e 149566725
  s(-335, -29, 0xb49ac4, 5, false, "B", ""); s(-343, -48, 0xeee6d3, 4, false, "B", ""); s(-360, -43, 0xe4c877, 4, false, "B", "");      // fotos 58652179 e 149566725
  s(-40, 17, 0x9fb0bd, 5, true, "B", ""); s(-61, 4, 0x8c7563, 5, true, "B", "");      // foto 168519902
  // núcleos históricos, onde prédio baixo é sobrado: Praça XV e João Pinto, Conselheiro Mafra e Felipe Schmidt, Hercílio Luz, São José, Santo Antônio de Lisboa, Ribeirão, Lagoa, Sambaqui
  const antigos = [[-90, 40, 150], [-330, -40, 150], [-470, -120, 130], [40, 10, 120], [-215, -150, 90], [-7872, 1905, 260], [3044, -9925, 220], [-1700, 13500, 230], [-1853, 13558, 160]];
  const antigo = (x, z) => antigos.some(q => Math.hypot(x - q[0], z - q[1]) < q[2]);
  // comerciais e públicos do Centro. Nome, lugar, planta e número de andares vêm do mapa; t: fitas (peitoril corrido), prumada (pilares), brise (quebra-sol)
  const c = (x, z, nivel, nome, t, cor, d, q) => lista.push({ x, z, nivel, nome, t, c: cor, d, topo: "caixa", ...q });
  c(-437, -241, "A", "Biblioteca Pública de Santa Catarina", "fitas", 0x9fb0a8, 0xe3e6e3, { todos: 1, topo: null });      // foto 37299917
  c(-413, -265, "A", "Edifício Carlos Taulois", "vidro", 0x4b5459, 0x3b4347, { e: 0x2c6ba6, l: 3 });      // ao fundo na foto 37299917
  c(-74, -84, "A", "Banco do Brasil", "brise", 0x6f6259, 0x9a8f86, { l: 2, todos: 1 });      // foto 97292401
  c(-176, -105, "A", "Secretaria da Fazenda", "janela", 0xcdb887, 0xbda673, { l: 2, topo: null });      // fotos 58652235 e 58652202
  c(-214, -15, "A", "Prédio do mural", "fitas", 0xe9e8e4, 0xf3f2ee, { mural: [.54, -.84], topo: null });      // foto 128548220; o desenho da empena é próprio
  c(-247, -31, "A", "Edifício art déco amarelo", "bow", 0xe9cf86, 0xe6cc84, { g: 1, topo: null, l: 2 });      // foto 149566796
  c(-474, -132, "B", "", "prumada", 0xe6e8e6, 0x3568b0); c(-464, -147, "B", "", "prumada", 0xeceeec, 0x3568b0);      // foto 64209433: pilares azuis na Felipe Schmidt
  c(-215, -145, "B", "Comercial Constância Nandi", "fitas", 0xd9d6cc, 0xe9e3cd); c(-218, -129, "B", "Edifício Schweidson", "fitas", 0xe4dcc0, 0xf0ead6);      // foto 168519893
  c(-647, -306, "B", "Hotel Valerim Center", "prumada", 0x4a3b34, 0xe9e2d4); c(-115, -170, "B", "Cecomtur", "janela", 0xe9e6dd, 0xd3cec2); c(24, -196, "B", "Florianópolis Palace Hotel", "janela", 0xe2d8c4, 0xcabd9f);
  c(5, 28, "B", "BRDE", "prumada", 0x6b757b, 0xd9d8d2); c(-77, -641, "B", "Tribunal Regional do Trabalho", "fitas", 0x7f8a90, 0xe4e4df); c(-388, -403, "B", "Tribunal Regional Eleitoral", "vidro", 0xd4d6d4, 0xb7bcbd, { e: 0x4f7488 });
  c(-268, -174, "B", "Edifício das Diretorias", "brise", 0xa9a294, 0xc9c2b2); c(-366, -188, "B", "Edifício Hércules", "fitas", 0xa7a6a0, 0xdcd9cf); c(-340, -328, "B", "Ceisa Center", "fitas", 0x8b8378, 0xd2c6b0); c(-511, -227, "B", "Edifício Florêncio Costa", "fitas", 0x8f959a, 0xe6e5e0);
  c(-267, -458, "B", "Royal Business Center", "vidro", 0xc9cdce, 0x9aa3a7, { e: 0x3f6a86 }); c(-372, -378, "B", "Top Tower", "vidro", 0xdadcda, 0xa9b0b3, { e: 0x4a6f7c }); c(-381, -548, "B", "Comercial Dom Jaime Câmara", "fitas", 0x7a8287, 0xe0ddd4); c(-409, -470, "B", "Secretaria de Estado da Saúde", "brise", 0xb7b2a6, 0xd8d3c6, { topo: null });
  c(-10, -71, "B", "Edifício Aplub", "prumada", 0x7d776d, 0xded8ca); c(-140, -126, "B", "Edifício Praça XV", "fitas", 0x9b958a, 0xe2dccd); c(-178, -656, "B", "Centro Comercial Alexandre Carioni", "fitas", 0x6f7b83, 0xe8e6e0); c(105, -139, "B", "Centro Executivo Velloso", "prumada", 0x707a80, 0xe5e1d6);
  const caixa = 520;
  /** Projetos que caem no ladrilho de canto (x, z), já nas coordenadas dele. */
  const no = (x, z, lado = 500) => lista.filter(q => q.x > x - caixa + lado && q.x < x + caixa && q.z > z - caixa + lado && q.z < z + caixa).map(q => ({ ...q, x: q.x - x, z: q.z - z }));
  return Object.freeze({ lista, no, antigos, antigo });
})();
