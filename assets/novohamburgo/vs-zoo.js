/* Vale dos Sinos GTA — Parque Zoológico de Sapucaia do Sul. O lugar e o contorno de cada recinto são os do OpenStreetMap (dados/zoo.js); o pavilhão da
   entrada segue foto do Wikimedia Commons (marquise de concreto, placa verde, três bandeiras). Cercas, abrigos e a divisão entre os felinos são
   reconstrução. As espécies são as fotografadas no parque; os bichos são modelos próprios, desenhados por instâncias. Entra depois de vs-praca.js. */
window.VSZoo = (() => {
  "use strict";
  const Z = window.VSZooDados, M = window.MTAIlhaMarcos, X = M?.pecas?.vs, S = window.VSCentro, PR = window.VSPraca;
  if (!Z || !X || !S || !PR) return null;
  const { obra, lin, C, LISO, local } = M.pecas, { novo, dizer } = X, { sorte, claro } = S.kit, OX = () => window.MTAIlha.OX, R = Math.random;
  const VIDRO = [8, 3], est = { bichos: 0, vistos: 0, erro: "" }, pares = a => { const r = []; for (let i = 0; i < a.length; i += 2) r.push([a[i], a[i + 1]]); return r; };
  const dentro = (P, x, z) => { let s = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, e] = P[j]; if (b > z !== e > z && x < (c - a) * (z - b) / (e - b) + a) s = !s; } return s; };
  const beira = (P, x, z) => { let m = 1e9, r = null; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v))), p = [a[0] + u * t, a[1] + v * t], d = Math.hypot(p[0] - x, p[1] - z); if (d < m) { m = d; r = p; } } return [m, r]; };
  // recinto → [nome da placa, nome científico, frase, tipo de cerca, chão, [espécie, quantos]…]
  const FICHA = {
    elefantes: ["Elefante-asiático", "Elephas maximus", "Come mais de cem quilos por dia. E tu reclamando do rodízio.", "mureta", 1, ["elefante", 2]],
    hipos: ["Hipopótamo", "Hippopotamus amphibius", "Passa o dia na água e mesmo assim corre mais que tu.", "mureta", 1, ["hipo", 2]],
    rinos: ["Rinoceronte-branco", "Ceratotherium simum", "Duas toneladas e uma cara de poucos amigos.", "mureta", 1, ["rino", 2]],
    felinos: ["Leões, tigres e onça-pintada", "Panthera leo · P. tigris · P. onca", "Dorme vinte horas por dia. O resto do tempo, boceja.", "alta", 0, ["leao", 1], ["leoa", 2], ["tigre", 2], ["onca", 2]],
    zebras: ["Zebra-de-Grant", "Equus quagga boehmi", "Nenhuma tem as listras iguais às da outra.", "tela", 1, ["zebra", 3]],
    camelos: ["Camelo-bactriano", "Camelus bactrianus", "Duas corcovas. Com uma só é dromedário.", "tela", 1, ["camelo", 3]],
    cervos: ["Cervo-vermelho e antílope", "Cervus elaphus · Antilope cervicapra", "Só os machos têm galhada, e trocam todo ano.", "tela", 0, ["cervo", 3], ["corca", 5]],
    lhamas: ["Lhama e alpaca", "Lama glama · Lama pacos", "Cospe quando não gosta. Fica a dica.", "tela", 0, ["lhama", 3], ["alpaca", 2]],
    avestruzes: ["Avestruz e emu", "Struthio camelus · Dromaius novaehollandiae", "As maiores aves do mundo, e nenhuma voa.", "tela", 1, ["avestruz", 2], ["emu", 2]],
    javalis: ["Cateto", "Pecari tajacu", "Anda em bando e sente cheiro de longe.", "tela", 1, ["cateto", 5]],
    capivaras: ["Capivara", "Hydrochoerus hydrochaeris", "O maior roedor do mundo e o mais tranquilo do parque.", "tela", 0, ["capivara", 9]],
    macacos: ["Babuíno-sagrado", "Papio hamadryas", "Se sumir teu lanche, já sabe quem foi.", "alta", 0, ["macaco", 6]],
    repteis: ["Jacaré-de-papo-amarelo", "Caiman latirostris", "Parece estátua. Não é estátua.", "mureta", 0, ["jacare", 4]],
    aves: ["Arara-vermelha e arara-canindé", "Ara chloropterus · Ara ararauna", "Escuta tudo e repete na pior hora.", "viveiro", 0, ["arara", 5]],
    aquaticas: ["Cisne-negro e cisne-de-pescoço-preto", "Cygnus atratus · C. melancoryphus", "Elegância em cima, pata trabalhando embaixo.", "baixa", 0, ["cisnepreto", 4], ["cisne", 5], ["marreco", 7]],
  };

  // ================================================================ bichos: elipsoides coloridos, em metros, de frente para +z
  // [corpo, [pivô da cabeça y, z], cabeça, [quadris x, y, z], perna, pintura, passo, velocidade, abaixa a cabeça?]
  const E = (x, y, z, a, b, c, cor, s = 9) => [x, y, z, a, b, c, lin(cor), s], par = (x, ...r) => [E(-x, ...r), E(x, ...r)], quatro = (x, y, za, zb) => [[-x, y, za], [x, y, za], [-x, y, zb], [x, y, zb]];
  const PATA = (h, r, cor, pe = cor) => [E(0, -h * .28, 0, r * 1.25, h * .36, r * 1.35, cor, 7), E(0, -h * .7, 0, r * .8, h * .32, r * .85, cor, 7), E(0, -h * .955, r * .3, r * 1, h * .06, r * 1.35, pe, 7)];
  const felino = (cor, claroC, extra = [], pinta, e = 1) => [[E(0, .82 * e, .1, .25 * e, .27 * e, .55 * e, cor, 16), E(0, .8 * e, -.38 * e, .23 * e, .25 * e, .36 * e, cor, 14), E(0, .7 * e, .05, .19 * e, .2 * e, .5 * e, claroC), E(0, .92 * e, .55 * e, .17 * e, .2 * e, .26 * e, cor, 12), E(0, .74 * e, -.86 * e, .045, .16, .16, cor, 7), E(0, .52 * e, -1.02 * e, .035, .22, .07, cor, 7)], [1.03 * e, .74 * e], [...extra, E(0, .06, .1, .16 * e, .155 * e, .17 * e, cor, 12), E(0, 0, .25 * e, .095 * e, .08 * e, .11 * e, claroC), E(0, .03, .355 * e, .035, .025, .02, 0x3a2420, 5), ...par(.115 * e, .19 * e, .06, .045 * e, .055 * e, .03, cor, 6), ...par(.068 * e, .09 * e, .235 * e, .018, .018, .014, 0x1a1410, 5)], quatro(.15 * e, .78 * e, .42 * e, -.5 * e), PATA(.78 * e, .068 * e, cor), pinta, 1.5, .8, .12];
  const casco = (h, cor, claroC, e, extra, cab, pinta, pescoco = [.62, .34]) => { const y = h, l = e; return [[E(0, y, .1 * l, .24 * l, .27 * l, .5 * l, cor, 16), E(0, y + .01, -.36 * l, .235 * l, .265 * l, .34 * l, cor, 14), E(0, y - .1 * l, 0, .17 * l, .2 * l, .44 * l, claroC, 10), E(0, y + .2 * l, .56 * l, .115 * l, .3 * l, .19 * l, cor, 10), E(0, y - .05, -.7 * l, .03, .2 * l, .04, cor, 6), ...extra], [y + pescoco[0] * l, pescoco[1] * l + .3 * l], cab, quatro(.13 * l, y - .04, .4 * l, -.45 * l), PATA(y - .04, .05 * l, cor, 0x2a2420), pinta, 1.9, .9, .75]; };
  const cabecaDe = (e, cor, foc, orelha = .1, extra = []) => [E(0, .02, .06 * e, .085 * e, .1 * e, .14 * e, cor, 10), E(0, -.05 * e, .23 * e, .055 * e, .06 * e, .13 * e, foc, 8), ...par(.075 * e, .14 * e, 0, .025 * e, orelha * e, .035 * e, cor, 6), ...par(.075 * e, .05 * e, .1 * e, .016, .018, .016, 0x14100e, 5), E(0, -.18 * e, -.1 * e, .08 * e, .24 * e, .11 * e, cor, 9), ...extra];
  const listra = (f, esc, claroC, lim) => (x, y, z, c, onde) => Math.sin(z * f + Math.sin(y * 7 + Math.abs(x) * 5) * .9 + (onde ? y * f * .8 : 0)) > lim ? lin(esc) : claroC ? lin(claroC) : c;
  const galhada = [[.05, .2, 0, .02, .16, .02], [.12, .36, -.05, .02, .14, .02], [.18, .52, 0, .018, .12, .02], [.12, .3, .09, .016, .04, .1], [.2, .44, .07, .016, .04, .09]].flatMap(q => par(q[0], q[1], q[2], q[3], q[4], q[5], 0x8a6a48, 5));
  const ave = (cor, pes, alt, e, bico, cab) => [[E(0, alt, 0, .27 * e, .28 * e, .44 * e, cor, 14), E(0, alt + .02, -.42 * e, .16 * e, .17 * e, .24 * e, pes, 9), E(0, alt + .16 * e, .4 * e, .07 * e, .24 * e, .09 * e, cab, 8), E(0, alt + .48 * e, .46 * e, .045 * e, .3 * e, .05 * e, cab, 8)], [alt + .78 * e, .48 * e], [E(0, .03, .03, .06 * e, .065 * e, .085 * e, cab, 9), E(0, .015, .15 * e, .03 * e, .02 * e, .08 * e, bico, 6), ...par(.05 * e, .05, .06, .014, .016, .014, 0x15110e, 5)], [[-.12 * e, alt - .12, 0], [.12 * e, alt - .12, 0]], [E(0, -.18 * e, 0, .075 * e, .2 * e, .085 * e, 0xb59a86, 7), E(0, -(alt - .12) * .62, 0, .03 * e, (alt - .12) * .36, .032 * e, 0x9a8470, 6), E(0, -(alt - .12) * .97, .06, .06 * e, .025, .11 * e, 0x9a8470, 6)], null, 2, 1.2, 1.1];
  const nada = (cor, cab, e, bico, pesc = 1) => [[E(0, .1 * e, 0, .2 * e, .17 * e, .36 * e, cor, 12), E(0, .2 * e, -.3 * e, .09 * e, .09 * e, .16 * e, cor, 7), E(0, .24 * e * pesc, .3 * e, .05 * e, .2 * e * pesc, .065 * e, cab, 8), E(0, .52 * e * pesc, .32 * e, .038 * e, .2 * e * pesc, .042 * e, cab, 8)], [.7 * e * pesc, .33 * e], [E(0, 0, .02, .045 * e, .045 * e, .07 * e, cab, 8), E(0, -.015, .11 * e, .02 * e, .016 * e, .055 * e, bico, 6)], [], [], null, 0, .35, .5];
  const BICHOS = {
    elefante: () => { const c = 0x7f7a74, d = 0x6f6a65; return [[E(0, 1.95, .1, .82, .88, 1.15, c, 18), E(0, 1.85, -.7, .78, .85, .78, c, 14), E(0, 1.55, 0, .62, .66, 1.05, d, 10), E(0, 1.55, -1.45, .05, .5, .06, d, 6), E(0, 1.02, -1.5, .06, .12, .06, 0x3a3430, 5)], [2.25, 1.1], [E(0, .12, .28, .44, .52, .46, c, 14), E(0, .5, .22, .3, .2, .3, c, 10), ...par(.55, .05, .02, .07, .46, .4, d, 10), E(0, -.22, .68, .22, .34, .22, c, 9), E(0, -.68, .8, .16, .34, .17, c, 9), E(0, -1.12, .83, .125, .32, .135, d, 8), E(0, -1.5, .9, .1, .24, .12, d, 8), E(0, -1.68, 1.02, .08, .09, .12, d, 7), ...par(.2, -.35, .74, .045, .05, .26, 0xe8dfc8, 6), ...par(.34, .16, .6, .035, .035, .03, 0x17120f, 5)], quatro(.42, 1.5, .78, -.85), [E(0, -.5, 0, .29, .62, .32, c, 10), E(0, -1.05, 0, .235, .45, .25, c, 10), E(0, -1.44, .03, .25, .07, .28, d, 9)], null, 1.1, .7, .16]; },
    hipo: () => { const c = 0x7c686a, r = 0xa07f7c; return [[E(0, .85, 0, .6, .56, 1.05, c, 16), E(0, .7, 0, .52, .48, .95, r, 10), E(0, .85, -1.05, .05, .2, .05, c, 5)], [.98, .85], [E(0, .02, .3, .3, .3, .42, c, 12), E(0, -.08, .72, .34, .24, .26, c, 12), E(0, -.24, .62, .3, .1, .3, r, 8), ...par(.22, .28, .12, .05, .07, .035, r, 5), ...par(.2, .22, .34, .05, .05, .05, c, 6), ...par(.23, .235, .37, .022, .022, .022, 0x120e0d, 5), ...par(.12, .14, .82, .035, .025, .04, 0x4a3a3a, 5)], quatro(.33, .6, .6, -.65), PATA(.6, .13, c), null, 1.4, .5, .12]; },
    rino: () => { const c = 0x8f8b84, d = 0x7b7770; return [[E(0, 1.15, 0, .62, .62, 1.05, c, 16), E(0, 1.3, .7, .5, .5, .5, c, 12), E(0, 1.12, -.75, .55, .58, .5, c, 12), E(0, .98, -1.2, .04, .3, .05, d, 5)], [1.2, 1.15], [E(0, -.08, .3, .26, .28, .5, c, 12), E(0, -.24, .72, .21, .18, .24, d, 9), E(0, .14, .82, .06, .26, .07, 0x5c564c, 7), E(0, .12, .56, .05, .12, .05, 0x5c564c, 6), ...par(.2, .26, .02, .06, .14, .05, d, 6), ...par(.24, .02, .38, .022, .025, .025, 0x120e0d, 5)], quatro(.36, .85, .65, -.75), PATA(.85, .15, c, d), null, 1.3, .6, .3]; },
    leao: () => felino(0xc89a58, 0xe2c593, [E(0, .02, -.04, .3, .33, .2, 0x7a4a24, 14), E(0, -.12, -.1, .26, .32, .24, 0x5f3a1e, 12)], null, 1.12), leoa: () => felino(0xc9a064, 0xe4cba0),
    tigre: () => felino(0xd07c2c, 0xf0e4d0, [], (x, y, z, c) => c[0] > c[2] * 1.6 && Math.sin(z * 26 + Math.sin(y * 9) * 1.2) > .55 ? lin(0x1c1511) : c, 1.1),
    onca: () => felino(0xcf9a48, 0xeedcb4, [], (x, y, z, c) => Math.sin(z * 34 + x * 9) * Math.sin(y * 36 + z * 7) > .32 ? lin(0x211812) : c, .88),
    zebra: () => { const p = listra(20, 0x1d1b1a, 0, .1); return casco(.98, 0xf0ece4, 0xf0ece4, 1.2, [E(0, 1.42, .52, .025, .3, .16, 0x1d1b1a, 6)], cabecaDe(1.2, 0xf0ece4, 0x3a3533, .09), p, [.42, .36]); },
    camelo: () => { const c = 0xa9804f, e = 1.5, y = 1.35; const b = casco(y, c, 0xb8935f, e, [E(0, y + .5, .32, .19, .36, .26, 0x8e683c, 11), E(0, y + .5, -.42, .19, .36, .27, 0x8e683c, 11), E(0, y + .16, .98, .13, .2, .34, c, 9), E(0, y + .42, 1.25, .11, .34, .13, c, 9)], cabecaDe(1.35, c, 0x9a7446, .06), null, [.5, .57]); return b; },
    cervo: () => casco(.95, 0x8f5f38, 0xb58a5e, 1.05, [E(0, .97, -.74, .07, .1, .05, 0xe8d8bc, 6)], cabecaDe(1.05, 0x8f5f38, 0x6b4a30, .11, galhada), null, [.5, .36]),
    corca: () => casco(.72, 0xa87644, 0xe6d4b4, .8, [E(0, .74, -.56, .06, .08, .04, 0xf4ecdc, 6)], cabecaDe(.85, 0xa87644, 0x7a5636, .12), (x, y, z, c) => y > .72 && Math.sin(z * 31) * Math.sin(x * 40 + y * 22) > .62 ? lin(0xf0e6d2) : c, [.5, .36]),
    lhama: () => casco(.98, 0xe9dfce, 0xf4eee2, 1.05, [E(0, 1.0, 0, .3, .31, .56, 0xe9dfce, 12), E(0, 1.42, .62, .1, .36, .11, 0xe9dfce, 9)], cabecaDe(.95, 0xe9dfce, 0xb9a894, .13), null, [.78, .36]),
    alpaca: () => casco(.8, 0x6e4a33, 0x7d573d, .95, [E(0, .84, 0, .32, .32, .52, 0x6e4a33, 12), E(0, 1.15, .55, .14, .32, .15, 0x6e4a33, 9)], [E(0, .12, .02, .13, .12, .13, 0x7d573d, 9), ...cabecaDe(.85, 0x6e4a33, 0x4d3425, .1)], null, [.72, .36]),
    avestruz: () => ave(0x1f1c1b, 0xf0ece2, 1.3, 1.15, 0xc9a08a, 0xc4a692), emu: () => ave(0x6b5846, 0x5a4a3c, 1.02, .98, 0x3a3532, 0x8fa0a8),
    cateto: () => [[E(0, .42, 0, .15, .19, .34, 0x4a423b, 12), E(0, .46, .2, .155, .17, .1, 0xa79f90, 9)], [.46, .3], [E(0, 0, .06, .1, .11, .15, 0x4a423b, 9), E(0, -.04, .22, .05, .05, .1, 0x3a332e, 7), ...par(.07, .11, 0, .025, .045, .02, 0x3a332e, 5)], quatro(.08, .3, .2, -.22), PATA(.3, .03, 0x3a332e), null, 3, .8, .4],
    capivara: () => [[E(0, .42, 0, .2, .22, .42, 0x8a623c, 13), E(0, .42, -.26, .2, .22, .22, 0x80592f, 9)], [.52, .36], [E(0, .02, .08, .115, .13, .17, 0x8a623c, 10), E(0, -.02, .24, .09, .1, .09, 0x6d4a2c, 8), ...par(.08, .15, -.01, .02, .035, .015, 0x5f4126, 5), ...par(.1, .07, .12, .013, .015, .013, 0x120e0c, 5)], quatro(.11, .26, .24, -.27), PATA(.26, .04, 0x6d4a2c), null, 2.6, .5, .35],
    macaco: () => { const c = 0xa39a90, p = 0x8a7e72; return [[E(0, .5, .02, .17, .17, .28, c, 12), E(0, .54, .17, .2, .22, .17, 0xb9b1a7, 11), E(0, .5, -.26, .11, .12, .08, 0xc98a80, 8), E(0, .52, -.42, .022, .12, .14, p, 6)], [.66, .28], [E(0, .02, .02, .15, .15, .12, 0xc4bdb3, 11), E(0, 0, .1, .075, .08, .08, 0xc58f80, 9), E(0, -.03, .19, .05, .045, .09, 0xc58f80, 8), ...par(.03, .035, .165, .012, .012, .012, 0x120e0c, 5)], quatro(.1, .46, .17, -.2), PATA(.46, .036, p), null, 3, .9, .4]; },
    jacare: () => [[E(0, .2, 0, .24, .13, .6, 0x4a4e34, 12), E(0, .14, 0, .2, .1, .55, 0xb9ac6c, 8), E(0, .19, -.75, .14, .1, .42, 0x4a4e34, 9), E(0, .17, -1.25, .07, .07, .42, 0x43472f, 8), ...[-.4, -.2, 0, .2, .4].flatMap(z => par(.09, .32, z, .03, .035, .06, 0x3a3e2a, 5))], [.2, .55], [E(0, .02, .12, .16, .09, .2, 0x4a4e34, 9), E(0, 0, .42, .11, .055, .26, 0x4a4e34, 9), E(0, -.05, .35, .1, .04, .3, 0xc9bb78, 7), ...par(.09, .1, .1, .03, .03, .035, 0x3a3e2a, 5)], [[-.24, .16, .35], [.24, .16, .35], [-.24, .16, -.4], [.24, .16, -.4]], [E(0, -.05, .02, .07, .09, .09, 0x43472f, 7), E(0, -.14, .07, .06, .02, .09, 0x43472f, 6)], null, 2, .22, .05],
    arara: () => [[E(0, .2, 0, .075, .13, .085, 0xc0281e, 10), E(0, .0, -.12, .035, .25, .04, 0x9c1f1a, 7), E(0, -.1, -.17, .025, .2, .03, 0x1f4fa8, 6), ...par(.075, .17, -.03, .025, .15, .075, 0x1f5fc0, 8), ...par(.08, .25, -.02, .024, .05, .06, 0x2f9a4a, 7)], [.34, .02], [E(0, .02, .01, .06, .065, .07, 0xc0281e, 9), E(0, .005, .075, .025, .04, .035, 0xe9dcc0, 6), ...par(.045, .025, .035, .02, .025, .022, 0xf4efe6, 6), E(0, -.03, .085, .018, .03, .018, 0x26211f, 5)], [], [], null, 0, 0, .3],
    cisnepreto: () => nada(0x23211f, 0x23211f, 1.15, 0xc2352a), cisne: () => nada(0xf4f3ee, 0x1d1b1a, 1.1, 0xc2352a), marreco: () => nada(0x8a6a4a, 0x1f5f3f, .55, 0xd9a02c, .5),
  };

  // ================================================================ recintos
  const cerca = new Map();
  function tela(k) { // alambrado: losangos recortados, sem transparência
    if (!cerca.has("t")) { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"); g.clearRect(0, 0, 128, 128); g.strokeStyle = "#5d6660"; g.lineWidth = 7; for (const a of [-64, 0, 64, 128]) { g.beginPath(); g.moveTo(a, 0); g.lineTo(a + 128, 128); g.moveTo(a + 64, 0); g.lineTo(a - 64, 128); g.stroke(); } const t = k.textura(c); t.wrapS = t.wrapT = 1000; t.anisotropy = 4; cerca.set("t", new k.T.StandardMaterial({ map: t, alphaTest: .35, roughness: .7, metalness: .2 })); }
    return cerca.get("t");
  }
  function panos(k, l, mat) { // l: [a, b, altura]; as duas faces, seguindo o chão
    const P = [], N = [], U = [], I = []; for (const [a, b, h, h0 = 0] of l) { const c = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(b[1] - a[1]) / c, -(b[0] - a[0]) / c], ya = k.solo(...a) + h0, yb = k.solo(...b) + h0; for (const s of [1, -1]) { const v = P.length / 3; P.push(a[0] - k.ox, ya, a[1] - k.oz, b[0] - k.ox, yb, b[1] - k.oz, b[0] - k.ox, yb + h, b[1] - k.oz, a[0] - k.ox, ya + h, a[1] - k.oz); for (let i = 0; i < 4; i++) N.push(n[0] * s, 0, n[1] * s); U.push(0, 0, c / .5, 0, c / .5, h / .5, 0, h / .5); s < 0 ? I.push(v, v + 1, v + 2, v, v + 2, v + 3) : I.push(v, v + 2, v + 1, v, v + 3, v + 2); } }
    const g = new k.T.BufferGeometry(), at = (n, a, d) => g.setAttribute(n, new k.T.BufferAttribute(new Float32Array(a), d)); at("position", P, 3); at("normal", N, 3); at("uv", U, 2); g.setIndex(I); g.computeBoundingSphere(); const m = new k.T.Mesh(g, mat); m.matrixAutoUpdate = false; k.grupo.add(m); return m;
  }
  /** Cobre o contorno com quadriláteros de `e` metros; o vértice que cai fora encosta na beira. */
  function cobre(P, e) { const xs = P.map(p => p[0]), zs = P.map(p => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), r = [], V = new Map(), v = (i, j) => { const c = i + "_" + j; if (!V.has(c)) { const x = x0 + i * e, z = z0 + j * e; V.set(c, dentro(P, x, z) ? [x, z, 1] : [...beira(P, x, z)[1], 0]); } return V.get(c); }; for (let i = -1; i * e < Math.max(...xs) - x0; i++) for (let j = -1; j * e < Math.max(...zs) - z0; j++) { const q = [v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1)]; if (q.some(p => p[2])) r.push(q); } return r; }
  const terra = (g, s) => { g.fillStyle = "#a08a66"; g.fillRect(0, 0, s, s); for (let i = 0; i < 9000; i++) { const v = sorte(i, 3); g.fillStyle = v < .4 ? "rgba(122,102,70,.35)" : v < .8 ? "rgba(196,176,138,.3)" : "rgba(96,110,58,.4)"; const t = 1 + sorte(i, 4) * 4; g.fillRect(sorte(i, 1) * s, sorte(i, 2) * s, t, t); } };
  const aguaP = (g, s) => { g.fillStyle = "#3f5a4c"; g.fillRect(0, 0, s, s); for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(${sorte(i, 5) < .5 ? "120,150,140" : "30,48,42"},.22)`; g.lineWidth = 2; const x = sorte(i, 1) * s, y = sorte(i, 2) * s; g.beginPath(); g.ellipse(x, y, 14 + sorte(i, 3) * 30, 3 + sorte(i, 4) * 4, 0, 0, 6.3); g.stroke(); } };
  const agua = (k, P, sobe) => { const m = PR.piso(k, "zooagua", cobre(P, 4), 9, aguaP, sobe); m.material.roughness = .12; m.material.metalness = .1; return m; };

  const ZOO = Z.recintos.map(([tipo, a, c, v, area], i) => ({ i, tipo, P: pares(a), c, cerca: [v[0], v[1]], ver: [v[2], v[3]], area, f: FICHA[tipo], pocas: [] })).filter(r => r.f);
  const TAM = { mureta: 1.15, alta: 4.2, tela: 1.9, viveiro: 4.6, baixa: .7 };
  // divisões internas: cada espécie de felino no seu pedaço, cortado ao longo do eixo maior
  function partes(r) {
    if (r.tipo !== "felinos") return [{ P: r.P, l: r.f.slice(5) }];
    const p = r.P, m = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length]; let sxx = 0, sxz = 0, szz = 0; for (const [x, z] of p) { sxx += (x - m[0]) ** 2; sxz += (x - m[0]) * (z - m[1]); szz += (z - m[1]) ** 2; } const g = .5 * Math.atan2(2 * sxz, sxx - szz), u = [Math.cos(g), Math.sin(g)], t = q => (q[0] - m[0]) * u[0] + (q[1] - m[1]) * u[1], lo = Math.min(...p.map(t)), hi = Math.max(...p.map(t));
    const corta = (Q, h, s) => { const o = []; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], ta = (t(a) - h) * s, tb = (t(b) - h) * s; if (ta >= 0) o.push(a); if (ta * tb < 0) { const f = ta / (ta - tb); o.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); } } return o; };
    const h1 = lo + (hi - lo) * .36, h2 = lo + (hi - lo) * .68, L = r.f.slice(5); r.div = [h1, h2].map(h => { const q = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], ta = t(a) - h, tb = t(b) - h; if (ta * tb < 0) { const f = ta / (ta - tb); q.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); } } return q; }).filter(q => q.length === 2);
    return [{ P: corta(p, h1, -1), l: L.slice(0, 2) }, { P: corta(corta(p, h1, 1), h2, -1), l: L.slice(2, 3) }, { P: corta(p, h2, 1), l: L.slice(3) }];
  }
  for (const r of ZOO) {
    const [nome, latim, , tipo, chao] = r.f, H = TAM[tipo], q = { c: r.c, n: [0, 1], w: 1, d: 1 }, cx = []; r.partes = partes(r);
    const bordas = r.P.map((a, i) => [a, r.P[(i + 1) % r.P.length]]).concat(r.div ?? []);
    for (const [a, b] of bordas) cx.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, .14, Math.atan2(b[1] - a[1], b[0] - a[0]), -5, 900]);
    // poça ou abrigo no fundo, longe de quem olha
    for (const p of r.partes) { let m = null; for (let i = 0; i < 260; i++) { const x = r.c[0] + (sorte(i, r.i) - .5) * 160, z = r.c[1] + (sorte(r.i, i) - .5) * 160; if (!dentro(p.P, x, z)) continue; const b = beira(p.P, x, z)[0], v = Math.hypot(x - r.cerca[0], z - r.cerca[1]); if (b > 4.2 && (!m || v + b * 2 > m[2])) m = [x, z, v + b * 2, b]; } if (m && !["aves", "aquaticas"].includes(r.tipo)) { p.abrigo = [m[0], m[1]]; cx.push([m[0], m[1], 2.6, 2, Math.atan2(-(r.cerca[0] - m[0]), r.cerca[1] - m[1]), -5, 900]); } }
    if (["elefantes", "hipos", "repteis", "capivaras", "rinos"].includes(r.tipo)) { let m = null; for (let i = 0; i < 300; i++) { const x = r.c[0] + (sorte(i, r.i + 7) - .5) * 110, z = r.c[1] + (sorte(r.i + 7, i) - .5) * 110; if (!dentro(r.P, x, z)) continue; const b = beira(r.P, x, z)[0], a = r.partes[0].abrigo; if (a && Math.hypot(x - a[0], z - a[1]) < 11) continue; if (!m || b > m[2]) m = [x, z, b]; } if (m && m[2] > 3.5) r.pocas.push([m[0], m[1], Math.min(m[2] - 1.2, r.tipo === "rinos" ? 3.5 : 8)]); }
    const n0 = [r.ver[0] - r.cerca[0], r.ver[1] - r.cerca[1]], l0 = Math.hypot(...n0) || 1, n = [n0[0] / l0, n0[1] / l0]; r.n = n; r.placa = [r.cerca[0] + n[0] * 1.3, r.cerca[1] + n[1] * 1.3];
    novo("Zoológico · " + nome, q, k => {
      const o = obra(k), CON = lin(0xb3aea2), MAD = lin(0x6b4c32), VD = lin(0x2f6b4c);
      if (chao) PR.piso(k, "zooterra", cobre(r.P, 4), 7, terra, .05);
      if (r.tipo === "aquaticas") agua(k, r.P, .1);
      for (const [x, z, e] of r.pocas) { agua(k, Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 6.2832, f = e * (.82 + sorte(i, r.i) * .18); return [x + Math.cos(a) * f, z + Math.sin(a) * f]; }), .13); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, f = e * .98, px = x + Math.cos(a) * f, pz = z + Math.sin(a) * f, s = .3 + sorte(i, 9 + r.i) * .35; o.caixa(px, k.solo(px, pz) - .15, pz, s * 1.7, s, s * 1.3, a + i, CON, LISO, 2); } }
      const red = [];
      bordas.forEach(([a, b], j) => {
        const c = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(c / 3)), at = i => [a[0] + (b[0] - a[0]) * i / m, a[1] + (b[1] - a[1]) * i / m], ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
        for (let i = 0; i < m; i++) {
          const p = at(i), e = at(i + 1), y = k.solo(...p), y2 = k.solo(...e), pm = [(p[0] + e[0]) / 2, (p[1] + e[1]) / 2];
          if (tipo === "mureta") { o.caixa(pm[0], Math.min(y, y2) - .5, pm[1], c / m + .02, Math.abs(y2 - y) + 1.45, .28, ang, CON, LISO, 3); o.caixa(pm[0], Math.max(y, y2) + .95, pm[1], c / m + .04, .1, .42, ang, lin(0x8f8a7e)); o.viga([p[0], y + 1.42, p[1]], [e[0], y2 + 1.42, e[1]], .05, VD); o.viga([p[0], y + .9, p[1]], [p[0], y + 1.44, p[1]], .05, VD); }
          else if (tipo === "baixa") { o.viga([p[0], y - .2, p[1]], [p[0], y + .7, p[1]], .09, MAD); for (const h of [.35, .62]) o.viga([p[0], y + h, p[1]], [e[0], y2 + h, e[1]], .055, MAD); }
          else { o.viga([p[0], y - .3, p[1]], [p[0], y + H + .05, p[1]], tipo === "tela" ? .11 : .09, tipo === "tela" ? CON : VD); for (const h of tipo === "tela" ? [H] : [.08, H / 2, H]) o.viga([p[0], y + h, p[1]], [e[0], y2 + h, e[1]], .035, VD); red.push([p, e, H]); }
        }
      });
      if (tipo === "viveiro") for (let i = 0; i < 5; i++) for (const s of [0, 1]) { const m = beira(r.P, r.c[0] + Math.cos(i * 1.2566 + s * .6) * 60, r.c[1] + Math.sin(i * 1.2566 + s * .6) * 60)[1]; o.viga([m[0], k.solo(...m) + H, m[1]], [r.c[0], k.solo(...r.c) + H + 2, r.c[1]], .05, VD); }
      for (const p of r.partes) if (p.abrigo) { const [x, z] = p.abrigo, L = local(o, x, z, [(r.cerca[0] - x) / (Math.hypot(r.cerca[0] - x, r.cerca[1] - z) || 1), (r.cerca[1] - z) / (Math.hypot(r.cerca[0] - x, r.cerca[1] - z) || 1)], k.solo(x, z)), a = /elef|rino|camel|zebr|aves/.test(r.tipo) ? 3.4 : 2.3; L.bloco(0, -1.8, -.6, 5.2, a + .6, .3, CON); for (const s of [-1, 1]) L.bloco(s * 2.5, 0, -.6, .25, a + .6, 3.8, CON); L.bloco(0, .1, a, 6, .22, 4.8, lin(0x8a5a40)); L.bloco(0, 0, -.5, 5, .56, 3.6, lin(0xa89060)); L.bloco(1.2, .9, .05, 1.8, .4, .7, MAD); }
      // tronco, pedras e poleiros
      for (let i = 0; i < 40 && i < r.area / 260; i++) { const x = r.c[0] + (sorte(i, r.i + 21) - .5) * 120, z = r.c[1] + (sorte(r.i + 21, i) - .5) * 120; if (!dentro(r.P, x, z) || beira(r.P, x, z)[0] < 2.5 || r.tipo === "aquaticas") continue; const y = k.solo(x, z), a = sorte(i, 4) * 6.28; if (r.tipo === "aves" || r.tipo === "macacos") { const h = 1.6 + sorte(i, 5) * 1.6; o.viga([x, y - .3, z], [x, y + h, z], .1, MAD); o.viga([x - Math.cos(a) * 1.3, y + h, z - Math.sin(a) * 1.3], [x + Math.cos(a) * 1.3, y + h + .1, z + Math.sin(a) * 1.3], .06, MAD); (r.polos ??= []).push([x, y + h + .03, z, a]); } else if (sorte(i, 6) < .5) o.viga([x, y + .18, z], [x + Math.cos(a) * 2.6, y + .22, z + Math.sin(a) * 2.6], .32, MAD); else { const s = .5 + sorte(i, 7) * .8; o.caixa(x, y - .2, z, s * 1.6, s * .8, s, a, lin(0x8f8b80), LISO, 2); o.caixa(x + .3, y - .2, z + .3, s, s * 1.05, s * .8, a + .7, lin(0x99958a), LISO, 2); } }
      if (red.length) panos(k, red, tela(k));
      // placa do recinto, virada para o caminho
      const L = local(o, r.placa[0], r.placa[1], n, k.solo(...r.placa)); for (const s of [-.95, .95]) L.bloco(s, 0, -.4, .1, 2.1, .1, MAD); L.bloco(0, 0, .85, 2.2, .95, .07, VD); dizer(k, L, nome, 0, .05, 1.52, 2.05, .38, "#2f6b4c", "#ffffff"); dizer(k, L, latim, 0, .05, 1.12, 2.05, .26, "#2f6b4c", "#d9e8c9");
      o.malha(k.material);
      const t = [n[1], -n[0]], g = []; for (let i = 0; i < 4; i++) if (sorte(r.i, i + 30) < .62) g.push([(i - 1.5) * 1.5 + (Math.abs(i - 1.5) < 1 ? Math.sign(i - 1.5) * .9 : .3), 2.3 + sorte(i, r.i) * .8, sorte(i, 3) * .4 - .2, -1, "idle"]); if (g.length) PR.fixar({ c: r.cerca, n }, null, g, k); void t;
    }, 0, cx);
    M.lista[M.lista.length - 1].pontos = []; M.limpos.push([r.placa[0], r.placa[1], 4]); for (const p of r.partes) if (p.abrigo) M.limpos.push([...p.abrigo, 5]); for (const p of r.pocas) M.limpos.push([p[0], p[1], p[2] + 1]); 
  }

  // ---------------------------------------------------------------- pavilhão da entrada, bilheteria, lanche e o portão da BR-116
  const qP = { c: Z.pavilhao.slice(0, 2), n: Z.pavilhao.slice(2), w: 20, d: 11, troca: [[-3608, 12175]] };
  novo("Parque Zoológico", qP, k => {
    const o = obra(k), y = Math.max(...[[-9, -5], [9, -5], [9, 5], [-9, 5], [0, 0]].map(p => k.solo(...S.mundo(qP, ...p)))) + .12, L = local(o, qP.c[0], qP.c[1], qP.n, y), CON = lin(0xa8a398), ESC = lin(0x2a2826), VI = lin(0x6e2f28), VD = lin(0x2a7a5c), PIS = lin(0x9a6a5c), c = claro(k, 1);
    L.bloco(0, 0, -1.6, 20, 1.6, 11, PIS); for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const p = S.mundo(qP, -8 + i * 2 + (j & 1), 7 + j * 1.35); o.caixa(p[0], k.solo(...p) - .1, p[1], 1.7, .17, 1.05, Math.atan2(-qP.n[0], qP.n[1]), lin(sorte(i, j) < .5 ? 0x9f7468 : 0x8f665c), LISO, 2); }
    // marquise plana sobre vigas de concreto que passam da borda, em colunas finas de aço
    L.bloco(0, 0, 3.5, 20.6, .16, 11.6, CON); for (let i = 0; i < 6; i++) { L.bloco(-9 + i * 3.6, .3, 3.12, .3, .42, 12.6, CON); for (const v of [4.4, -.6]) L.bloco(-9 + i * 3.6, v, 0, .13, 3.14, .13, ESC); } L.bloco(0, 5.85, 3.42, 20.6, .34, .14, lin(0x8f8a80));
    L.bloco(0, -5.2, 0, 19.4, 3.2, .3, VI); L.bloco(-9.6, -2.6, 0, .3, 3.2, 5.4, VI); L.bloco(9.6, -2.6, 0, .3, 3.2, 5.4, VI);
    for (const u of [-6, -2]) { L.bloco(u, -3.4, 0, 3, 1.05, 3.2, VI); L.bloco(u, -1.75, 1.05, 3.2, .08, .7, CON); L.bloco(u, -3.6, 2.5, 3, .65, 2.8, VI); L.placa(u - 1.35, u + 1.35, -1.98, 1.15, 2.5, C.um, VIDRO); dizer(k, L, "BILHETERIA", u, -1.9, 2.82, 2, .36, "#6e2f28", "#ffffff"); }
    L.bloco(5, -4, 0, 7, 1.1, .7, lin(0x7a4a34)); L.bloco(5, -4, 1.1, 7.2, .07, .9, CON); L.placa(1.8, 8.2, -5.02, 1.5, 2.9, lin(0xf2ead8), LISO); dizer(k, L, "LANCHERIA DO ZOO", 5, -4.98, 2.6, 4.6, .5, "#f2ead8", "#6e2f28"); dizer(k, L, "pastel · xis · picolé · água", 5, -4.98, 2.05, 4.2, .34, "#f2ead8", "#3a2a20");
    for (const u of [-6, 0, 6]) { L.bloco(u, 1.5, 3.42, 2.4, .05, .3, [1, 1, .96]); } void c;
    for (const s of [-3.4, 3.4]) L.bloco(s + 3.6, 5.6, 3.6, .1, .6, .1, ESC); L.bloco(3.6, 5.6, 4.1, 8.4, 1.55, .16, VD); dizer(k, L, "PARQUE ZOOLÓGICO", 3.6, 5.72, 5.08, 8, .86, "#2a7a5c", "#ffffff"); dizer(k, L, "SAPUCAIA DO SUL · RS", 3.6, 5.72, 4.42, 7.4, .42, "#2a7a5c", "#ffffff");
    // canteiro com as três bandeiras
    const B = [-6.4, 11.4]; const pb = S.mundo(qP, ...B), yb = k.solo(...pb) - y; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; L.bloco(B[0] + Math.cos(a) * 2.3, B[1] + Math.sin(a) * 1.5, yb - .2, .95, .85, .7, lin(i % 3 ? 0x8f9a3a : 0x6f8a34)); }
    [[0x1f8a4c, 0xf2d13a], [0x2a7a4a, 0xc42f2a], [0xf4f4ee, 0x2f6b4c]].forEach(([a, b], i) => { const u = B[0] - 1.3 + i * 1.3; L.gomo(u, B[1], .05, yb, .035, yb + 8.4 - Math.abs(i - 1) * -.3, lin(0xc9cdd0), LISO, 6); L.bloco(u + .72, B[1], yb + 7, 1.35, .95, .03, lin(a)); L.bloco(u + .72, B[1], yb + 7.3, .7, .4, .05, lin(b)); });
    o.malha(k.material); PR.fixar(qP, y, [[-6, -1, 0, -1, "idle"], [-2.3, -.9, 0, -1, "idle"], [4, -3.2, 0, -1, "idle"], [-1, 3, 1, .3, "idle"], [-.2, 3.2, -1, -.2, "idle"]], k);
  }, 0, [[...S.mundo(qP, 0, -4.4), 9.7, 1.2, Math.atan2(-qP.n[0], qP.n[1]), -5, 900], ...[-6, -2].map(u => [...S.mundo(qP, u, -3.2), 1.6, 1.6, Math.atan2(-qP.n[0], qP.n[1]), -5, 900])]);
  M.limpos.push([...qP.c, 13], [...S.mundo(qP, 0, 11), 9]);
  const qG = { c: [-3066, 12846], n: [.1, .995], w: 16, d: 2 };
  novo("Portão do Zoológico", qG, k => { const o = obra(k), L = local(o, qG.c[0], qG.c[1], qG.n, k.solo(...qG.c)), T = lin(0x8a4a38), VD = lin(0x2a7a5c); for (const s of [-1, 1]) { L.bloco(s * 7.6, 0, -1, 1.5, 6.6, 1.5, T, [12, 0], 2); L.bloco(s * 7.6, 0, 5.6, 1.8, .3, 1.8, lin(0xb3aea2)); } L.bloco(0, 0, 5.9, 17, 1.5, .4, VD); for (const s of [1, -1]) { const Q = s > 0 ? L : local(o, qG.c[0], qG.c[1], qG.n.map(v => -v), k.solo(...qG.c)); dizer(k, Q, s > 0 ? "PARQUE ZOOLÓGICO" : "VOLTE SEMPRE", 0, .24, 6.65, 12, 1.1, "#2a7a5c", "#ffffff"); } o.malha(k.material); }, 0, [-1, 1].map(s => [...S.mundo(qG, s * 7.6, 0), .8, .8, Math.atan2(-qG.n[0], qG.n[1]), -5, 900]));
  M.lista[M.lista.length - 1].pontos = [];

  // gramado aparado em volta dos recintos e no câmpus da Unisinos: sem o capim alto
  const GRAMA = new Set(); for (const r of ZOO) { const xs = r.P.map(p => p[0]), zs = r.P.map(p => p[1]); for (let x = Math.min(...xs) - 18; x < Math.max(...xs) + 18; x += 5) for (let z = Math.min(...zs) - 18; z < Math.max(...zs) + 18; z += 5) if ((r.f[4] || r.tipo === "aquaticas") && dentro(r.P, x, z) || beira(r.P, x, z)[0] < 17) GRAMA.add(Math.floor(x / 5) + "_" + Math.floor(z / 5)); }
  const limpo = (x, z) => x > -4900 && x < -1740 && z > 11500 && z < 13300 && (x > -2260 && z > 11770 && z < 12340 || GRAMA.has(Math.floor(x / 5) + "_" + Math.floor(z / 5)) || Math.hypot(x - qP.c[0], z - qP.c[1]) < 26);

  // ================================================================ bichos vivos
  let d = null, partesDe = null, vivos = null, tAnt = 0;
  const altura = (x, z) => window.MTAIlha.height(x + OX(), z);
  function geometria(T, bolas, pinta, onde) {
    const P = [], N = [], K = [], J = []; for (const [cx0, cy, cz, rx, ry, rz, c, s] of bolas) { const g = new T.Sphere(1, s, Math.max(4, Math.round(s * .7))), p = g.attributes.position, v = P.length / 3; for (let k = 0; k < p.count; k++) { const q = [cx0 + p.getX(k) * rx, cy + p.getY(k) * ry, cz + p.getZ(k) * rz], n = [p.getX(k) / rx, p.getY(k) / ry, p.getZ(k) / rz], l = Math.hypot(...n) || 1; P.push(...q); N.push(n[0] / l, n[1] / l, n[2] / l); K.push(...(pinta ? pinta(q[0], q[1], q[2], c, onde) : c)); } for (const q of g.index.array) J.push(q + v); g.dispose(); }
    const g = new T.BufferGeometry(); for (const [n, a] of [["position", P], ["normal", N], ["color", K]]) g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), 3)); g.setIndex(J); g.computeBoundingSphere(); return g;
  }
  function criar(Inst) {
    const T = d.T3, mat = new T.StandardMaterial({ vertexColors: true, roughness: .85 }), por = new Map(); vivos = [];
    for (const r of ZOO) for (const p of r.partes) for (const [esp, n] of p.l) { if (!por.has(esp)) por.set(esp, []); for (let i = 0; i < n; i++) { const a = { r, p, esp, x: r.c[0], z: r.c[1], yaw: R() * 6.283, st: 0, t: R() * 6, tx: 0, tz: 0, f: R() * 9, cab: 0, e: .92 + R() * .16, i, y: 0 }; por.get(esp).push(a); vivos.push(a); } }
    partesDe = []; for (const [esp, l] of por) { const [corpo, piv, cab, quadris, perna, pinta, passo, vel, baixa] = BICHOS[esp](), mk = (g, n) => { const m = new Inst(g, mat, n); m.frustumCulled = false; m.castShadow = true; m.name = "zoo " + esp; m.visible = false; d.scene.add(m); return m; }; partesDe.push({ esp, l, piv, quadris, passo, vel, baixa, corpo: mk(geometria(T, corpo, pinta, 0), l.length), cab: mk(geometria(T, cab, pinta, 0), l.length), perna: quadris.length ? mk(geometria(T, perna, pinta, 1), l.length * quadris.length) : null }); }
    for (const a of vivos) { alvo(a); a.x = a.tx; a.z = a.tz; a.st = 0; } est.bichos = vivos.length;
  }
  function alvo(a) { // destino dentro do pedaço dele, com o caminho reto todo por dentro e fora do abrigo
    if (a.esp === "arara") { const l = a.r.polos; if (l?.length) { const q = l[a.i % l.length], s = ((a.i / l.length | 0) % 3 - 1) * .8 + .3; a.tx = q[0] + Math.cos(q[3]) * s; a.tz = q[2] + Math.sin(q[3]) * s; a.yp = q[1]; } return; }
    const P = a.p.P, m = a.esp === "elefante" ? 2.6 : /cisne|marreco/.test(a.esp) ? 1 : 1.7; for (let i = 0; i < 30; i++) { const e = i < 18 ? 14 : 60, b = a.pronto ? [a.x, a.z] : a.p.abrigo ?? a.r.c, x = b[0] + (R() - .5) * e * 2, z = b[1] + (R() - .5) * e * 2; if (!dentro(P, x, z) || beira(P, x, z)[0] < m) continue; const q = a.p.abrigo; if (q && Math.hypot(x - q[0], z - q[1]) < 4.6 + m) continue; let ok = true; if (a.pronto) for (let s = 1; s < 6 && ok; s++) { const u = a.x + (x - a.x) * s / 6, v = a.z + (z - a.z) * s / 6; ok = dentro(P, u, v) && beira(P, u, v)[0] > m * .7 && !(q && Math.hypot(u - q[0], v - q[1]) < 3.4 + m * .6); } if (ok) { a.tx = x; a.tz = z; a.pronto = true; return; } }
    if (!a.pronto) { a.tx = a.r.c[0]; a.tz = a.r.c[1]; a.pronto = true; } else { a.tx = a.x; a.tz = a.z; }
  }
  const mat4 = (o, i, x, y, z, yaw, pit, s) => { const c = Math.cos(yaw) * s, n = Math.sin(yaw) * s, cp = Math.cos(pit), sp = Math.sin(pit); o.set([c, 0, -n, 0, n * sp, cp * s, c * sp, 0, n * cp, -sp * s, c * cp, 0, x, y, z, 1], i * 16); };
  function quadro(dt, t) {
    const p = d.player.pos, px = p.x - OX(), pz = p.z, perto = px > -4900 && px < -2850 && pz > 11500 && pz < 13300 && !window.VSPortas?.dentro;
    if (!perto) { if (partesDe && partesDe.on) { for (const q of partesDe) q.corpo.visible = q.cab.visible = false, q.perna && (q.perna.visible = false); partesDe.on = false; } return; }
    if (!partesDe) { const I = window.VSPlantas?.instancia?.(); if (!I) return; criar(I); } partesDe.on = true;
    for (const q of partesDe) {
      const v = q.l.some(a => Math.hypot(a.x - px, a.z - pz) < 190) && !!window.MTAIlha.tiles; q.corpo.visible = q.cab.visible = v; if (q.perna) q.perna.visible = v; if (!v) continue;
      const nada = q.esp === "marreco" || q.esp.startsWith("cisne"), bc = q.corpo.instanceMatrix.array, bh = q.cab.instanceMatrix.array, bp = q.perna?.instanceMatrix.array;
      q.l.forEach((a, i) => {
        a.t -= dt; const dx = a.tx - a.x, dz = a.tz - a.z, l = Math.hypot(dx, dz); let anda = 0;
        if (q.esp === "arara") { if (!a.yp) alvo(a); a.x = a.tx; a.z = a.tz; if (a.t < 0) { a.yaw += (R() - .5) * 1.2; a.t = 1.5 + R() * 5; } }
        else if (a.st === 0) { if (a.t < 0) { alvo(a); a.st = 1; a.come = R() < .6; } }
        else if (l < .3) { a.st = 0; a.t = 3 + R() * (/leao|leoa|tigre|onca|jacare/.test(q.esp) ? 26 : 11); }
        else { let g = Math.atan2(dx, dz) - a.yaw; g = Math.atan2(Math.sin(g), Math.cos(g)); a.yaw += Math.max(-1.3 * dt, Math.min(1.3 * dt, g)); anda = Math.abs(g) < .9 ? 1 : .15; const s = q.vel * anda * dt; a.x += Math.sin(a.yaw) * s; a.z += Math.cos(a.yaw) * s; if (Math.abs(g) >= .9 && l < 1.2) { a.tx = a.x; a.tz = a.z; } }
        a.f += dt * q.passo * 3.1 * anda * (q.vel > 1 ? 1.3 : 1);
        // o chão: cabeça e ancas acompanham a subida
        const e = a.e, fx = Math.sin(a.yaw), fz = Math.cos(a.yaw); let y, pit = 0; if (a.yp) y = a.yp - .06; else if (nada) y = altura(a.x, a.z) + .12 + Math.sin(t * 1.3 + a.i) * .012; else { const m = q.esp === "elefante" ? .9 : .45, ya = altura(a.x + fx * m, a.z + fz * m), yb = altura(a.x - fx * m, a.z - fz * m); y = (ya + yb) / 2 + (a.r.f[4] ? .06 : 0); pit = -Math.atan2(ya - yb, 2 * m); }
        const X0 = a.x + OX(), bal = anda ? Math.abs(Math.sin(a.f)) * .02 : Math.sin(t * 1.6 + a.i * 2) * .006; mat4(bc, i, X0, y + bal, a.z, a.yaw, pit, e);
        const quer = anda ? .04 : a.come ? q.baixa : .05 * Math.sin(t * .7 + a.i); a.cab += (quer - a.cab) * Math.min(1, dt * 1.6); const vira = anda ? 0 : Math.sin(t * .45 + a.i * 1.7) * .35 * (a.come ? .3 : 1), cp = Math.cos(pit), sp = Math.sin(pit), at = (u, h, v) => { const v2 = v * cp + h * sp, h2 = h * cp - v * sp; return [X0 + (fz * u + fx * v2) * e, y + bal + h2 * e, a.z + (-fx * u + fz * v2) * e]; };
        const c = at(0, q.piv[0], q.piv[1]); mat4(bh, i, c[0], c[1], c[2], a.yaw + vira, pit + a.cab + Math.sin(a.f * 2) * .03 * anda, e);
        if (bp) q.quadris.forEach((h, j) => { const g = at(h[0], h[1], h[2]), dois = q.quadris.length === 2, fase = dois ? j * Math.PI : (j === 0 || j === 3 ? 0 : Math.PI); mat4(bp, i * q.quadris.length + j, g[0], g[1], g[2], a.yaw, Math.sin(a.f + fase) * .42 * anda, e); });
      });
      q.corpo.instanceMatrix.needsUpdate = q.cab.instanceMatrix.needsUpdate = true; if (q.perna) q.perna.instanceMatrix.needsUpdate = true;
    }
  }

  // ================================================================ o que fazer: safári fotográfico e lancheria
  const w = () => window.MTACidadeKit.world, fotos = () => { const s = w().save; return Array.isArray(s.vsZoo) ? s.vsZoo : s.vsZoo = []; }, TIPOS = [...new Set(ZOO.map(r => r.tipo))];
  function fotografar(r) {
    const k = w(), f = fotos(), nova = !f.includes(r.tipo); if (nova) { f.push(r.tipo); k.save.money += 40; } k.saveProfile(); est.vistos = f.length;
    if (nova && f.length === TIPOS.length) { k.save.money += 1500; k.saveProfile(); d.hud()?.big("SAFÁRI COMPLETO!", `${TIPOS.length} recintos fotografados · +R$ 1.500`, "", 5); }
    else k.notify(`📷 <b>${r.f[0]}</b> · ${r.f[2]}${nova ? ` <br>Foto ${f.length} de ${TIPOS.length} · +R$ 40` : ""}`, 5);
  }
  function pontos(p) {
    const x = p.x - OX(), z = p.z, l = []; if (x < -4900 || x > -2850 || z < 11500 || z > 13300 || !d) return l; const poe = (q, r, label, use) => { if (Math.hypot(q[0] - x, q[1] - z) < r + 2) l.push({ x: q[0] + OX(), y: p.y, z: q[1], range: r, rise: 3, label, use }); };
    for (const r of ZOO) poe([r.cerca[0] + r.n[0] * 2.2, r.cerca[1] + r.n[1] * 2.2], 4.4, `Fotografar · ${r.f[0]}`, () => fotografar(r));
    poe(S.mundo(qP, 5, -2.9), 2.4, "Lancheria do Zoo · pastel e picolé · R$ 18", () => { const k = w(), g = k.save; if (g.money < 18) { k.notify("Saldo insuficiente.", 2); return; } g.money -= 18; k.player.health = Math.min(100, k.player.health + 40); k.saveProfile(); k.notify("Pastel de carne e picolé de uva · R$ 18", 2.6); });
    poe(S.mundo(qP, -4, -1), 2.6, "Bilheteria · roteiro do safári", () => { const f = fotos(), falta = ZOO.filter((r, i) => !f.includes(r.tipo) && ZOO.findIndex(o => o.tipo === r.tipo) === i); w().notify(falta.length ? `Faltam ${falta.length} recintos: ${falta.slice(0, 4).map(r => r.f[0].split(/[ ,]/)[0]).join(", ")}${falta.length > 4 ? "…" : "."}` : "Tu já fotografou o parque inteiro. Volta quando nascer filhote!", 4.5); if (falta[0]) d.setWaypointAt(falta[0].ver[0] + OX(), falta[0].ver[1]); });
    return l;
  }
  const espera = setInterval(() => {
    const g = window.__mtaDebug; if (!g?.scene || !g.camera || !g.T3 || !window.MTACidadeKit) return; clearInterval(espera); d = g; const antes = g.scene.onBeforeRender; let visto = -1;
    g.scene.onBeforeRender = function (r, s, cam) { antes?.apply(this, arguments); if (cam !== d.camera || visto === r.info.render.frame) return; visto = r.info.render.frame; const t = performance.now(), dt = Math.min(.05, (t - tAnt) / 1000); tAnt = t; if (d.state !== "play") return; try { quadro(dt, t / 1000); } catch (e) { est.erro = String(e.stack ?? e).slice(0, 400); } };
  }, 300);
  return Object.freeze({ est, pontos, recintos: ZOO, pavilhao: qP, limpo, get vivos() { return vivos; } });
})();
