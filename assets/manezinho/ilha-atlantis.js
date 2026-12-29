/* Floripa TA — Atlantis Residence, Rua Santo Antônio 775, Barreiros, São José.
   Fachada, pórtico, hall, salão, brinquedoteca, garagem e planta dos apartamentos feitos a partir de fotos públicas de anúncio;
   medidas do terreno e da torre lidas no satélite. Geometria própria. Tudo se percorre a pé: garagem, hall, 12 andares e terraço.
   Os andares são montados quando alguém chega neles; de fora, o vidro só tem a face da rua, então por dentro se vê a cidade.
   No 10º andar, de frente para o mar, fica o 1005: casa do jogador, com a Deise, a Sol e a Luna. */
window.MTAIlhaAtlantis = (() => {
  "use strict";
  const P = window.MTAIlhaPredios;
  if (!P) return undefined;
  const OX = 32000, O = [-5809.84, -2204.61], S = [-.4743, .8804], V = [.8804, .4743];      // eixo da rua: s ao longo, v para dentro do lote
  const mapa = (s, v) => [O[0] + S[0] * s + V[0] * v, O[1] + S[1] * s + V[1] * v], C = mapa(-1, 19.75), YAW = Math.atan2(-V[0], -V[1]);
  const HALL = 36, GAR = 32.4, A1 = 39.45, PE = 2.95, NA = 12, TOPO = A1 + NA * PE, W = 10.5, D = 10.25, MURO = 13.55;
  const CREME = 0xead9c0, OCRE = 0xc6862f, BR = 0xf6f3ea, VERDE = 0x2f7f78, INOX = 0xb9c0c4, PRETO = 0x1d1f22, MADEIRA = 0xa98a68, ESC = 0x5f4a38, GRAN = 0x22252a, PORC = 0xe9e4da, FOLHA = 0x3f7a3a;
  const yDe = w => A1 + (w - 1) * PE;
  // vãos por andar: [de, até, base, topo] na medida da parede; frente e fundos são simétricos
  const VF = [-1, 1].flatMap(l => [[2.3, 5.1, 0, 2.3], [6, 7.7, .95, 2.15], [9, 10, .95, 2.15]].map(([a, b, c, d]) => l < 0 ? [-b, -a, c, d] : [a, b, c, d])).sort((a, b) => a[0] - b[0]);
  const VL = [[-8.8, -8, 1.5, 2.15], [-4.85, -3.45, .95, 2.15], [-1.05, .15, .95, 2.15], [2.8, 4.2, .95, 2.15], [7.8, 8.6, 1.5, 2.15]];
  // face norte (a do mar): duas colunas de sacadas, uma para cada apartamento de canto. SN: [onde a sacada começa, onde acaba chanfrada]
  const VN = [[-9.3, -7.9, .95, 2.15], [-6.55, -3.75, 0, 2.3], [-1.05, .15, .95, 2.15], [2.85, 5.65, 0, 2.3], [7.2, 8.6, .95, 2.15]], SN = [[-2.95, -7.05], [2.05, 6.15]];
  const VH = { frente: [[-9.8, -6.9, .1, 2.5], [-6.5, -4.1, .1, 2.5], [-2.8, 2.8, 0, 2.6], [5.2, 9, 1.2, 2.4]], fundos: [[-9.8, -7.6, .9, 2.4], [-7, -5.8, 0, 2.15], [-5.2, -3.8, .9, 2.4]], esq: [[2.5, 4.6, .9, 2.4], [6, 8.2, .9, 2.4]], dir: [[2.4, 4.4, 1.2, 2.4], [6, 8.4, 1.2, 2.4]] };
  const PORTAO = [.4, 5.5], GF = 5.9;                                 // entrada da garagem na parede da esquerda
  /** Retângulo a0–a1 × y0–y1 sem os furos: lista de pedaços. */
  function pedacos(a0, a1, y0, y1, furos) {
    const l = [], f = furos.filter(q => q[1] > a0 && q[0] < a1).sort((p, q) => p[0] - q[0]); let a = a0;
    for (const [b, c, d, e] of f) { if (b > a) l.push([a, b, y0, y1]); if (d > y0) l.push([b, c, y0, d]); if (e < y1) l.push([b, c, e, y1]); a = c; }
    if (a < a1) l.push([a, a1, y0, y1]);
    return l.filter(q => q[1] - q[0] > .01 && q[3] - q[2] > .01);
  }

  // ---------------------------------------------------------------- por fora: torre, embasamento, pórtico e muro
  const LADOS = { frente: { p: (a, y, e) => [a, y, D + e], n: [0, 0, 1], m: W }, fundos: { p: (a, y, e) => [a, y, -D - e], n: [0, 0, -1], m: W }, esq: { p: (a, y, e) => [-W - e, y, a], n: [-1, 0, 0], m: D }, dir: { p: (a, y, e) => [W + e, y, a], n: [1, 0, 0], m: D } };
  function erguer(k) {
    const M = P.materiais(k), o = P.obra(k, C, S, [-V[0], -V[1]]);
    const q4 = (m, L, a, b, y0, y1, e, cor) => o.face(m, [L.p(a, y0, e), L.p(b, y0, e), L.p(b, y1, e), L.p(a, y1, e)], L.n, cor);
    /** Volume saliente da parede: frente, topo, baixo e lados. */
    const vol = (m, L, a, b, y0, y1, e0, e1, cor) => { q4(m, L, a, b, y0, y1, e1, cor); for (const [y, s] of [[y0, -1], [y1, 1]]) o.face(m, [L.p(a, y, e0), L.p(b, y, e0), L.p(b, y, e1), L.p(a, y, e1)], [0, s, 0], cor); for (const [c, s] of [[a, -1], [b, 1]]) { const d = L.p(1, 0, 0).map((v, i) => (v - L.p(0, 0, 0)[i]) * s); o.face(m, [L.p(c, y0, e0), L.p(c, y0, e1), L.p(c, y1, e1), L.p(c, y1, e0)], d, cor); } };
    const parede = (L, y0, y1, base, furos, cor) => { for (const [a, b, c, d] of pedacos(-L.m, L.m, y0, y1, furos.map(([a, b, c, d]) => [a, b, base + c, base + d]))) q4(M.clara, L, a, b, c, d, 0, cor); };
    /** Janela: vidro recuado (só a face de fora), requadros, caixa de persiana e peitoril. */
    const janela = (L, a, b, y0, y1, persiana, acesa) => {
      for (const [c, s] of [[a, 1], [b, -1]]) { const d = L.p(1, 0, 0).map((v, i) => (v - L.p(0, 0, 0)[i]) * s); o.face(M.clara, [L.p(c, y0, -.12), L.p(c, y0, 0), L.p(c, y1, 0), L.p(c, y1, -.12)], d, BR); }
      for (const [y, s] of [[y0, 1], [y1, -1]]) o.face(M.clara, [L.p(a, y, -.12), L.p(b, y, -.12), L.p(b, y, 0), L.p(a, y, 0)], [0, s, 0], BR);
      q4(M.vidro, L, a, b, y0, y1, -.12, VERDE); if (persiana) q4(M.clara, L, a + .03, b - .03, y1 - (y1 - y0) * persiana, y1, -.1, 0xefece2);
      for (const c of [a + .03, (a + b) / 2, b - .03]) vol(M.chapa, L, c - .03, c + .03, y0, y1, -.12, -.07, 0xe9e9e4); vol(M.clara, L, a - .08, b + .08, y0 - .08, y0, 0, .08, BR);
      if (acesa && !persiana) q4(M.luz, L, a + .05, b - .05, y0 + .05, y1 - .05, -.115, 0xffffff);
    };
    const sorte = (w, i) => Math.abs(Math.sin(w * 12.9898 + i * 78.233) * 43758.5453) % 1;
    /** Sacada de a0 (canto reto) até a1 (chanfrado): laje, peitoril, moldura branca, vidro verde, fechamento de vidro em algumas e a porta de correr. */
    const sacada = (L, a0, a1, [pa, pb], y, fechada, acesa) => {
      const l = Math.sign(a1 - a0), B = [[a0, 0], [a0, 1.5], [a1 - l * .9, 1.5], [a1, .55], [a1, 0]], p3 = ([a, e], h, f = 0) => L.p(a, h, Math.max(0, e + f));
      for (const [h, s, cr] of [[y, 1, 0xd9cfbd], [y - .25, -1, BR]]) o.face(M.clara, B.map(q => p3(q, h)), [0, s, 0], cr);
      for (let j = 0; j < 4; j++) {
        const a = B[j], b = B[j + 1], n0 = L.p(0, 0, 0), ta = b[0] - a[0], te = b[1] - a[1], len = Math.hypot(ta, te), na = -te / len * l, ne = ta / len * l, d = L.p(na, 0, ne).map((v, i) => v - n0[i]);
        const g = (m, h0, h1, cor, f = 0) => o.face(m, [[a[0] + na * f, h0, a[1] + ne * f], [b[0] + na * f, h0, b[1] + ne * f], [b[0] + na * f, h1, b[1] + ne * f], [a[0] + na * f, h1, a[1] + ne * f]].map(([u, h, e]) => L.p(u, h, Math.max(0, e))), d, cor);
        g(M.clara, y - .25, y + .62, CREME); g(M.clara, y - .25, y - .1, BR, .05); g(M.clara, y + .56, y + .68, BR, .05); g(M.vidro, y + .68, y + 1, VERDE); g(M.clara, y + 1, y + 1.08, BR, .03);
        const dentro = d.map(v => -v); for (const [h0, h1, cr] of [[y, y + .68, CREME], [y + 1, y + 1.08, BR]]) o.face(M.clara, [p3(a, h0, -.02), p3(b, h0, -.02), p3(b, h1, -.02), p3(a, h1, -.02)], dentro, cr);
        if (fechada) { g(M.vidro, y + 1.08, y + PE - .3, 0x3f8f88); for (const q of [a, b]) o.face(M.chapa, [L.p(q[0] - .03, y + 1.08, q[1] + .02), L.p(q[0] + .03, y + 1.08, q[1] + .02), L.p(q[0] + .03, y + PE - .3, q[1] + .02), L.p(q[0] - .03, y + PE - .3, q[1] + .02)], L.n, 0xdfe3e1); }
      }
      q4(M.vidro, L, pa, pb, y, y + 2.3, -.1, VERDE); for (const c of [pa, (pa + pb) / 2, pb - .06]) vol(M.chapa, L, c, c + .06, y, y + 2.3, -.1, -.03, 0xe9e9e4); if (acesa) q4(M.luz, L, pa + .06, pb - .1, y + .06, y + 2.2, -.095, 0xffffff);
    };
    // ---- andares
    for (let w = 1; w <= NA; w++) {
      const y = yDe(w), y0 = y - .25, y1 = y + PE - .25;
      for (const [nl, L] of Object.entries(LADOS)) {
        const cara = nl === "frente" || nl === "fundos", fs = cara ? VF : nl === "esq" ? VN : VL; parede(L, y0, y1, y, fs, CREME);
        if (nl === "esq") SN.forEach(([a, b], i) => { const nossa = w === 10 && !i; sacada(L, a, b, VN[i * 2 + 1], y, !nossa && sorte(w, i + 70) < .5, !nossa && sorte(w, i + 80) < .5); });
        if (!cara) { fs.forEach(([a, b, c, d], i) => c && janela(L, a, b, y + c, y + d, sorte(w, i + 40) < .3 ? .5 : 0, sorte(w, i + 60) < .4)); q4(M.massa, L, -L.m, L.m, y0 - .02, y0 + .02, .01, 0xc9b896); continue; }
        // faixa branca frisada no eixo
        q4(M.clara, L, -1.3, 1.3, y0, y1, .06, BR); for (let j = 0; j < 6; j++) q4(M.massa, L, -1.3, 1.3, y0 + j * PE / 6, y0 + j * PE / 6 + .03, .065, 0xc9c3b4);
        for (const l of [-1, 1]) {
          const A = (a, b) => l < 0 ? [-b, -a] : [a, b], minha = nl === "fundos" && w === 10 && l < 0;
          janela(L, ...A(6, 7.7), y + .95, y + 2.15, !minha && sorte(w, l + 3) < .35 ? 1 : 0, !minha && sorte(w, l + 9) < .5); vol(M.clara, L, ...A(5.95, 7.75), y + 2.15, y + 2.4, 0, .06, BR);
          janela(L, ...A(9, 10), y + .95, y + 2.15, 0, sorte(w, l + 21) < .3);
          // jardineira ocre com o ar-condicionado
          vol(M.clara, L, ...A(8.72, 10.28), y - .2, y + .66, 0, .62, OCRE); vol(M.clara, L, ...A(8.66, 10.34), y + .66, y + .76, 0, .68, BR); if (sorte(w, l + 5) < .6) vol(M.chapa, L, ...A(9.1, 9.9), y + .76, y + 1.3, .1, .45, 0xe4e6e4);
          sacada(L, 1.35 * l, 5.3 * l, A(2.3, 5.1), y, !minha && sorte(w, l * 2 + (nl === "frente" ? 30 : 33)) < .55, sorte(w, l + 14) < .5 && !minha);
        }
      }
    }
    // ---- cobertura: platibanda, telhado cinza-azulado e casa de máquinas
    const cont = [[-W, -D], [W, -D], [W, D], [-W, D]];
    o.friso(M.clara, cont, TOPO - .25, TOPO + 1, .12, CREME, undefined, -.2); o.friso(M.clara, cont, TOPO + .95, TOPO + 1.12, .2, BR, undefined, -.3); o.tampa(M.massa, cont, TOPO, 1, 0x66747c);
    for (const l of [-1, 1]) { o.face(M.clara, [[-W, TOPO, l * (D - .2)], [W, TOPO, l * (D - .2)], [W, TOPO + 1, l * (D - .2)], [-W, TOPO + 1, l * (D - .2)]], [0, 0, -l], CREME); o.face(M.clara, [[l * (W - .2), TOPO, -D], [l * (W - .2), TOPO, D], [l * (W - .2), TOPO + 1, D], [l * (W - .2), TOPO + 1, -D]], [-l, 0, 0], CREME); }
    o.caixa(M.clara, -2.6, 2.6, TOPO, TOPO + 2.9, -4.6, -.05, 0xdcc49a); o.caixa(M.clara, -1.9, 1.9, TOPO + 2.9, TOPO + 5.4, -4.2, -.8, 0xdcc49a); o.tubo(M.chapa, 1.2, -2, .05, TOPO + 5.4, TOPO + 8, 0xd9dcdd, 6);
    // ---- hall: paredes creme, base de vidro verde, molduras
    for (const [nl, L] of Object.entries(LADOS)) {
      parede(L, HALL - .3, A1 - .25, HALL, VH[nl], CREME); for (const [a, b, c, d] of VH[nl]) if (nl !== "frente" || a !== -2.8) { q4(M.vidro, L, a, b, HALL + c, HALL + d, -.1, VERDE); for (let x = a; x <= b + .01; x += (b - a) / Math.max(1, Math.round((b - a) / 1.3))) vol(M.chapa, L, x - .03, x + .03, HALL + c, HALL + d, -.1, -.04, 0xe9e9e4); vol(M.clara, L, a - .08, b + .08, HALL + d, HALL + d + .1, 0, .08, BR); }
      vol(M.clara, L, -L.m - .1, L.m + .1, A1 - .42, A1 - .25, 0, .12, BR);
      // garagem: base com frestas de ventilação no alto
      const fr = []; for (let a = -L.m + 1.2; a < L.m - 2; a += 3.4) if (nl !== "esq" || a > PORTAO[1] || a + 2.2 < PORTAO[0]) fr.push([a, a + 2.2, 2.45, 2.85]); if (nl === "esq") fr.push([...PORTAO, 0, 2.7]);
      if (nl !== "frente") { parede(L, GAR - 1.5, HALL - .3, GAR, fr, 0xdccab0); vol(M.clara, L, -L.m, L.m, HALL - .42, HALL - .28, 0, .1, BR); }
    }
    // fascia ocre em volta do primeiro andar, como na foto
    vol(M.clara, LADOS.frente, -5.6, 5.6, A1 - 1.15, A1 - .3, 0, 1.62, OCRE); vol(M.clara, LADOS.frente, -5.7, 5.7, A1 - .3, A1 - .18, 0, 1.72, BR); vol(M.clara, LADOS.frente, -5.7, 5.7, A1 - 1.25, A1 - 1.15, 0, 1.7, BR);
    // ---- pórtico: pilares frisados, vidros verdes, testeira ocre com o nome
    const cal = k.solo(...mapa(-2.5, 5.4)), Z = MURO, pil = [[-3.6, -3.25], [-2.45, -2.1], [-.85, -.5], [1.55, 1.9], [3.85, 4.2]], F = HALL + 1.75;
    for (const [a, b] of pil) { o.caixa(M.clara, a, b, cal - 1.2, F, Z - .45, Z, CREME); for (let h = .5; h < F - cal; h += .78) o.caixa(M.massa, a - .015, b + .015, cal + h, cal + h + .05, Z - .46, Z + .015, OCRE); }
    o.caixa(M.clara, -3.75, 4.35, F, F + 1.05, D, Z + .12, OCRE); o.caixa(M.clara, -3.9, 4.5, F + 1.05, F + 1.2, D, Z + .27, BR); o.caixa(M.clara, -3.85, 4.45, F - .1, F, D, Z + .2, BR);
    const nome = P.texto(k, ["ATLANTIS RESIDENCE"], null, "#4d4a46", 2048, 200, "'Trebuchet MS',Arial,sans-serif"); o.face(nome, [[-2.9, F + .16, Z + .14], [3.7, F + .16, Z + .14], [3.7, F + .86, Z + .14], [-2.9, F + .86, Z + .14]], [0, 0, 1], 0xffffff, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    o.face(M.chapa, [[-2.5, F + .06, Z], [-.5, F + .06, Z], [-.5, F - .06, Z + 1.1], [-2.5, F - .06, Z + 1.1]], [0, 1, .1], 0xdfe6e6); o.face(M.chapa, [[-2.5, F + .05, Z], [-.5, F + .05, Z], [-.5, F - .07, Z + 1.1], [-2.5, F - .07, Z + 1.1]], [0, -1, -.1], 0xdfe6e6);
    for (const [a, b, base] of [[-3.25, -2.45, .55], [-.5, 1.55, .75], [1.9, 3.85, .75]]) { o.caixa(M.clara, a, b, cal - 1.2, cal + base, Z - .3, Z - .02, BR); o.caixa(M.clara, a, b, cal + base, cal + base + .06, Z - .34, Z + .03, 0xb9b2a4); for (const s of [1, -1]) o.face(M.vidro, [[a, cal + base + .06, Z - .16], [b, cal + base + .06, Z - .16], [b, F - .1, Z - .16], [a, F - .1, Z - .16]], [0, 0, s], 0x3f8f88); }
    const num = P.texto(k, ["775"], "#20343a", "#f3f3ee", 256, 128, "Georgia,serif"); o.face(num, [[-3.08, cal + 1.25, Z - .1], [-2.62, cal + 1.25, Z - .1], [-2.62, cal + 1.5, Z - .1], [-3.08, cal + 1.5, Z - .1]], [0, 0, 1], 0xffffff, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    // ---- muro de pastilha branca com vidro em cima e portão da garagem
    const muro = (a, b) => { o.caixa(M.clara, a, b, cal - 2.4, HALL - .1, Z - .2, Z, BR); o.caixa(M.clara, a, b, HALL - .1, HALL - .04, Z - .24, Z + .04, 0xb9b2a4); for (const s of [1, -1]) o.face(M.vidro, [[a, HALL, Z - .1], [b, HALL, Z - .1], [b, HALL + 1, Z - .1], [a, HALL + 1, Z - .1]], [0, 0, s], 0x5fa59c); for (let x = a + .3; x < b; x += 2.4) o.caixa(M.chapa, x - .03, x + .03, HALL, HALL + 1.7, Z - .14, Z - .08, 0xf1f1ec); };
    muro(-10.4, -3.6); muro(4.2, 12); for (const x of [6.6, 9.2, 11.9]) o.caixa(M.clara, x - .18, x + .18, cal - 1, HALL + 1.15, Z - .3, Z + .03, CREME);
    o.caixa(M.clara, 11.85, 12.05, GAR - 1, HALL - .1, -D - 3.9, Z, 0xdccab0); o.caixa(M.clara, -13.5, -13.3, GAR - 1, GAR + 3.4, -D - 3.9, 8, 0xdccab0); o.caixa(M.clara, -13.5, 12.05, GAR - 1, HALL + 1.5, -D - 4.1, -D - 3.9, 0xcdb79a); o.caixa(M.clara, -10.6, -10.4, GAR - 1, HALL - .1, D, Z, BR);
    for (let x = -13.3; x < -10.7; x += .14) o.caixa(M.chapa, x, x + .05, cal - 1.4, HALL + .2, Z - 1, Z - .95, 0xe9ebe8);
    // laje do parquinho e do jardim da frente
    o.caixa(M.clara, -11.9, 11.85, HALL - .35, HALL - .06, -D - 3.9, -D, BR); o.caixa(M.clara, -10.4, -3.6, cal - 1, HALL - .14, D, Z - .2, 0x8a7350); o.caixa(M.clara, 4.2, 11.85, cal - 1, HALL - .3, D, Z - .2, 0x8a7350);
    const G = o.fim(), luzes = G.children.filter(q => q.name === "luz"); for (const l of luzes) { l.castShadow = false; l.visible = false; } P.noturnos.push(h => { for (const l of luzes) l.visible = h > .35; });
    calcada(k); vizinhos(k, M);
  }
  /** Piso tátil vermelho, meio-fio claro e as faixas pintadas na beira da rua. */
  function calcada(k) {
    const M = P.materiais(k), o = P.obra(k, O, S, V), alt = window.MTAIlha.height, h = (s, v) => { const [x, z] = mapa(s, v); return alt(x + OX, z); };
    const fita = (v0, v1, cor, sobe) => { for (let s = -58; s < 60; s += 2) o.face(M.massa, [[s, h(s, v0) + sobe, v0], [s + 2, h(s + 2, v0) + sobe, v0], [s + 2, h(s + 2, v1) + sobe, v1], [s, h(s, v1) + sobe, v1]], [0, 1, 0], cor); };
    const w = window.MTAIlha.near(O[0] + OX, O[1]).find(e => /Santo Ant/.test(e.name ?? ""))?.w ?? 7, b = w / 2;
    fita(b - .62, b - .5, 0xe8e6de, .035); fita(b - .45, b - .28, 0xa5382c, .035); fita(b + .95, b + 1.35, 0xa5443a, .05);
    for (const x of o.fim().children) x.castShadow = false;
  }
  /** O vizinho curvo, branco e verde, à direita de quem olha o Atlantis, e a loja entre os dois. */
  function vizinhos(k, M) {
    const c0 = mapa(50, 6), o = P.obra(k, c0, S, [-V[0], -V[1]]), g = k.solo(...mapa(50, 8)), H = 42, PV = 3, L = 12, F = 20.5, arco = (n, e = 0, a0 = -L, a1 = L) => Array.from({ length: n + 1 }, (_, i) => { const s = a0 + (a1 - a0) * i / n; return [s * (1 + e / 30), 3.4 * (1 - (s / L) ** 2) - 2 + e]; });
    const fila = (m, pts, y0, y1, cor, n = 1) => { for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]]; o.face(m, [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], [(a[1] - b[1]) * n, 0, (b[0] - a[0]) * n], cor); } };
    const cr = arco(14), VC = 0xdfe9cf, corpo = [...cr.slice().reverse(), [-L, -F], [L, -F]];
    fila(M.clara, cr, g - 2, g + H, 0xf1f1ea); for (const l of [-1, 1]) o.face(M.clara, [[l * L, g - 3, -F], [l * L, g - 3, -2], [l * L, g + H, -2], [l * L, g + H, -F]], [l, 0, 0], VC); o.face(M.clara, [[-L, g - 5, -F], [L, g - 5, -F], [L, g + H, -F], [-L, g + H, -F]], [0, 0, -1], VC);
    for (let w = 0; w < 14; w++) {
      const y = g + w * PV; fila(M.vidro, arco(14, .03, -L + .4, L - .4), y + .9, y + 2.4, VERDE);
      if (w) for (const [a, b] of [[-11.4, -6.4], [-3.6, 3.6], [6.4, 11.4]]) { const p = arco(6, 1.15, a, b), q = arco(6, .05, a, b); fila(M.clara, p, y - .15, y + .95, BR); fila(M.clara, p.map(([s, f]) => [s, f - .1]), y - .1, y + .95, BR, -1); for (let i = 1; i < p.length; i++) for (const [h, s] of [[y - .15, -1], [y, 1]]) o.face(M.clara, [[q[i - 1][0], h, q[i - 1][1]], [q[i][0], h, q[i][1]], [p[i][0], h, p[i][1]], [p[i - 1][0], h, p[i - 1][1]]], [0, s, 0], BR); }
      // fundos: janelas, sacada de serviço e friso por andar
      for (const s of [-10, -7.2, -1.3, 1.3, 7.2, 10]) { const m = Math.abs(s) < 2 ? .4 : .75, b = Math.abs(s) < 2 ? 1.5 : 1; o.face(M.vidro, [[s - m, y + b, -F - .03], [s + m, y + b, -F - .03], [s + m, y + 2.3, -F - .03], [s - m, y + 2.3, -F - .03]], [0, 0, -1], VERDE); o.caixa(M.clara, s - m - .1, s + m + .1, y + b - .1, y + b, -F - .12, -F, BR); }
      if (w) { o.caixa(M.clara, -L, L, y - .1, y + .06, -F - .05, -F, BR); for (const s of [-4.3, 4.3]) { o.caixa(M.clara, s - 1.5, s + 1.5, y - .1, y + .95, -F - 1.1, -F, BR); o.face(M.vidro, [[s - 1.2, y + .95, -F - .03], [s + 1.2, y + .95, -F - .03], [s + 1.2, y + 2.4, -F - .03], [s - 1.2, y + 2.4, -F - .03]], [0, 0, -1], VERDE); } }
      for (const l of [-1, 1]) for (const f of [-17, -13, -9, -5]) { o.face(M.vidro, [[l * (L + .03), y + 1, f - .6], [l * (L + .03), y + 1, f + .6], [l * (L + .03), y + 2.2, f + .6], [l * (L + .03), y + 2.2, f - .6]], [l, 0, 0], VERDE); if (f === -9 && w) o.caixa(M.clara, l > 0 ? L : -L - 1, l > 0 ? L + 1 : -L, y - .1, y + .9, f - 1.3, f + 1.3, BR); }
    }
    for (const s of [-5, 5]) fila(M.clara, arco(2, .35, s - 1, s + 1), g, g + H + 1.5, 0x7da05a);
    o.tampa(M.massa, corpo, g + H, 1, 0x9a978f); fila(M.clara, arco(14, .3), g + H, g + H + 1.4, 0x5f8f9a); o.caixa(M.clara, -5, 5, g + H, g + H + 4.2, -14, -6, VC);
    o.caixa(M.clara, -L, L, g - 2, g + 1.1, 2.4, 2.65, BR); o.fim();
    // loja: letreiro preto e porta de enrolar
    const [lx, lz] = mapa(30.4, 5.9), l = P.obra(k, [lx, lz], S, [-V[0], -V[1]]), y = k.solo(lx, lz); l.caixa(M.clara, -4, 4, y - 1.5, y + 3.3, -1.4, 0, 0xe6e0d0); l.caixa(M.chapa, -3.8, 1.4, y + 2.3, y + 3.5, 0, .25, PRETO);
    l.face(M.chapa, [[-3.4, y, .03], [.6, y, .03], [.6, y + 2.3, .03], [-3.4, y + 2.3, .03]], [0, 0, 1], 0x8b9094); for (let h = .2; h < 2.3; h += .22) l.caixa(M.chapa, -3.4, .6, y + h, y + h + .03, .02, .05, 0x6f7478); l.fim();
  }

  // ---------------------------------------------------------------- por dentro
  let b0 = null, K = null, d = null, col = null, blocos = [];
  const andares = new Map(), pontos = [], gente = [], est = { andares: 0, ms: 0 };
  function tirar(b) { const r = Math.hypot(b.hx, b.hz), k = col.cell; for (let i = Math.floor((b.x - r) / k); i <= Math.floor((b.x + r) / k); i++) for (let j = Math.floor((b.z - r) / k); j <= Math.floor((b.z + r) / k); j++) { const l = col.map.get(col._key(i, j)), n = l?.indexOf(b) ?? -1; if (n >= 0) l.splice(n, 1); } const n = col.all.indexOf(b); if (n >= 0) col.all.splice(n, 1); }
  /** Abre um pavimento no kit do jogo: y é a altura do piso. */
  function pavimento(id, nome, y) {
    const n = K.places.length, r0 = K.world.rooms.length, b = K.place({ id: "atlantis-" + id, name: nome, street: "", yaw: YAW, interno: true, x: C[0] + OX, z: C[1], y, w: W * 2, d: D * 2 });
    b.fecha = () => { b.finish(); for (const r of K.world.rooms.slice(r0)) r.lightPower = 2.5; K.places.splice(n); const c = b.group.children.find(o => o.isMesh && o.name === nome); if (c) { c.material = window.MTAIlhaTerreos.material(); c.castShadow = c.receiveShadow = false; } };      // por dentro não há sol direto: a sombra do prédio só manchava as paredes
    /** Parede reta com vãos: eixo "x" corre em lx na posição lz = onde; "z" ao contrário. */
    b.parede = (eixo, onde, a0, a1, y0, y1, furos, cor, esp = .14) => { for (const [a, c, e, f] of pedacos(a0, a1, y0, y1, furos)) eixo === "x" ? b.box((a + c) / 2, (e + f) / 2, onde, c - a, f - e, esp, cor, true) : b.box(onde, (e + f) / 2, (a + c) / 2, esp, f - e, c - a, cor, true); };
    b.ponto = (lx, lz, label, use, range = 1.6, level = 0) => pontos.push({ ...b.pos(lx, lz, level), range, rise: 1.2, label, use });
    b.pessoa = (seed, lx, lz, giro, o = {}, level = 0) => gente.push({ b, seed, lx, lz, giro, o, level });
    b.planta = (lx, lz, alt = 1.2, vaso = 0xe9e4da, y0 = 0) => { b.box(lx, y0 + .2, lz, .36, .4, .36, vaso); for (let i = 0; i < 7; i++) { const a = i * .9, r = .12 + (i % 3) * .07; b.shape("sphere", lx + Math.cos(a) * r, y0 + .4 + alt * (.35 + (i % 4) * .13), lz + Math.sin(a) * r, .16, alt * .55, .3, i % 2 ? FOLHA : 0x5a9448, a, .25); } };
    return b;
  }
  /** Os dois elevadores na parede do poço (lz = 0) e o painel do andar. */
  function elevador(b, nome, y = 0) {
    for (const x of [-.95, .95]) { b.box(x, y + 1.1, -.06, 1.3, 2.24, .06, 0x8d969c); for (const l of [-1, 1]) b.box(x + l * .26, y + 1.06, -.02, .5, 2.08, .03, 0xcfd5d8); b.box(x, y + 1.06, 0, .015, 2.08, .02, PRETO); b.box(x, y + 2.32, -.03, .34, .12, .03, 0xc8402a); }
    b.box(0, y + 1.15, -.03, .14, .3, .03, INOX); b.box(0, y + 1.2, -.01, .05, .05, .02, 0xf0c766); b.label(nome, 0, y + 2.52, -.01, 1.5, .2);
    pontos.push({ ...b.pos(0, .75, y), range: 1.25, rise: .9, label: "Elevador · escolher andar", use: chamar });
  }
  const PARADAS = [["Garagem", GAR + .05], ["Hall · Salão de festas e academia", HALL], ...Array.from({ length: NA }, (_, i) => [i + 1 + "º andar" + (i === 9 ? " · 1005, nossa casa" : ""), yDe(i + 1)]), ["Terraço", TOPO]];
  let painel = null, trava = 0;
  function ir(i) {
    const [nome, y] = PARADAS[i]; if (i > 1 && i <= NA + 1) andar(i - 1);
    const x = 0, z = 1.05; K.world.move({ x: C[0] + OX + S[0] * x - V[0] * z, z: C[1] + S[1] * x - V[1] * z, y, yaw: YAW }); K.world.notify(nome, 2); trava = performance.now() + 2500; visiveis();
  }
  function chamar() {
    if (!painel) {
      painel = document.createElement("dialog"); painel.setAttribute("aria-label", "Elevador do Atlantis Residence");
      painel.style.cssText = "max-width:min(92vw,460px);max-height:86vh;overflow:auto;padding:18px;border:1px solid #c9a24a;border-radius:14px;background:#14213d;color:#fff;font:16px system-ui";
      const h = document.createElement("h2"), g = document.createElement("div"); h.textContent = "Elevador · Atlantis Residence"; h.style.margin = "0 0 10px"; g.style.cssText = "display:grid;grid-template-columns:1fr 1fr;gap:6px"; painel.append(h, g);
      [...PARADAS.keys()].reverse().forEach(i => { const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.textContent = PARADAS[i][0]; b.style.textAlign = "left"; if (i < 2 || i === 11 || i > NA + 1) b.style.gridColumn = "1 / -1"; if (i === 11) b.style.borderColor = "#e8c468"; b.onclick = () => { painel.close(); ir(i); }; g.append(b); });
      painel.addEventListener("close", () => { trava = performance.now() + 2500; K.world.focusGame(); }); document.body.append(painel);
    }
    K.world.releaseControls(); if (!painel.open) painel.showModal();
  }

  /** Garagem, hall, salão, brinquedoteca, academia, parquinho e a entrada pela rua. */
  function terreo() {
    const b = b0 = pavimento("terreo", "Atlantis Residence", HALL), { box, slab, shape, label, room, ponto, pessoa, planta, parede } = b, { world } = K, H = A1 - .25 - HALL, G = GAR - HALL + .05, HG = -.3;
    const alt = window.MTAIlha.height, CAL = alt(...(p => [p[0] + OX, p[1]])(mapa(-2.5, 5.4))) - HALL, dentroX = [-W + .12, W - .12];
    // casca do hall, com os mesmos vãos da fachada
    slab(0, 0, W * 2 - .1, D * 2 - .1, 0, PORC, .3); box(0, H - .04, 0, W * 2 - .2, .08, D * 2 - .2, 0xf7f5ef);
    parede("x", D - .1, ...dentroX, 0, H, VH.frente, 0xf1ece2, .18); parede("x", -D + .1, ...dentroX, 0, H, VH.fundos, 0xf1ece2, .18); parede("z", -W + .1, -D + .1, D - .1, 0, H, VH.esq, 0xf1ece2, .18); parede("z", W - .1, -D + .1, D - .1, 0, H, VH.dir, 0xf1ece2, .18);
    for (const [e, f, l] of [["x", D - .1, VH.frente], ["x", -D + .1, VH.fundos], ["z", -W + .1, VH.esq], ["z", W - .1, VH.dir]]) for (const [a, c, y0, y1] of l) if (y0 > .05) e === "x" ? box((a + c) / 2, (y0 + y1) / 2, f, c - a, y1 - y0, .03, null, true) : box(f, (y0 + y1) / 2, (a + c) / 2, .03, y1 - y0, c - a, null, true);
    room(0, 0, W * 2 - .4, D * 2 - .4, 0, H);
    for (let x = -W + 1.2; x < W; x += 1.2) box(x, .003, 0, .012, .006, D * 2 - .4, 0xcfc9bd); for (let z = -D + 1.2; z < D; z += 1.2) box(0, .003, z, W * 2 - .4, .006, .012, 0xcfc9bd);
    // ---- hall: paredes cinza, painel de madeira, sofás e os dois elevadores
    const CZ = 0xa9a6a0, X0 = 3.4;
    parede("z", -X0, 0, D - .2, 0, H, [[7.4, 8.9, 0, 2.2]], CZ); parede("z", X0, 0, D - .2, 0, H, [[7.4, 8.9, 0, 2.2]], CZ); box(0, H / 2, -1.35, 4.2, H, 2.6, CZ, true); for (const l of [-1, 1]) parede("x", 0, Math.min(l * 2.1, l * X0), Math.max(l * 2.1, l * X0), 0, H, [], CZ);
    elevador(b, "HALL"); for (const l of [-1, 1]) for (const z of [2, 5]) box(l * 1.4, H - .1, z, .5, .04, .5, 0xfffdf2); box(0, H - .35, 4.2, 6.6, .3, .5, ESC);
    for (const l of [-1, 1]) { const z = l < 0 ? 3.2 : 3.6; box(l * 2.85, .24, z, .85, .3, 2.1, 0x5c5f63, true); box(l * 3.18, .58, z, .2, .66, 2.1, 0x54575b); for (const e of [-1, 1]) { box(l * 2.85, .42, z + e * 1.05, .85, .5, .16, 0x54575b); box(l * 2.95, .55, z + e * .55, .16, .4, .42, e > 0 ? 0xf1f0ec : 0x2b2d31); } planta(l * 2.95, z - 1.7, 1.3, 0x2b2d31); }
    shape("cylinder", -2.9, .45, 5.6, .6, .05, .6, 0xc9ab82); shape("cylinder", -2.9, .22, 5.6, .06, .44, .06, ESC); shape("sphere", -2.9, .66, 5.6, .34, .34, .34, 0xc98f96);
    box(2.35, .52, 6.5, 1.9, 1.04, .55, MADEIRA, true); box(2.35, 1.06, 6.5, 2.05, .05, .7, 0xe9e4da); box(1.9, 1.22, 6.4, .4, .28, .05, PRETO); planta(3, 6.5, .35, 0x8a5f3a, .9); pessoa(911, 2.4, 5.75, 0, { shirt: 0x31415c });
    box(3.31, 1.5, 5.8, .05, 2.4, 2.6, ESC); box(3.27, 1.5, 5.8, .03, 1.7, 1.8, 0xb9d2d6); box(1.9, .5, 8.7, .1, 1, .1, INOX);
    for (const [x, c] of [[.35, 1.5], [1.95, 1.7]]) { box(x, 1.3, D - .1, c, 2.55, .03, null, true); box(x - c / 2 + .02, 1.3, D - .1, .05, 2.55, .06, 0xe9e9e4); }
    ponto(2.2, 7.4, "Falar com a portaria", () => world.notify("Portaria: boa! Encomenda do 1005 tá no armário. A Deise já subiu com a Sol e a Luna.", 3.6));
    // ---- salão de festas (esquerda, na frente): balcão de granito, mesas de vidro com cadeiras de vime
    const X = -W + .2, VIME = 0xa0683a, mesaV = (x, z, r = .62) => { shape("cylinder", x, .74, z, r * 2, .025, r * 2, 0xb8d3cf); shape("cylinder", x, .7, z, r * 1.5, .05, r * 1.5, VIME); shape("cylinder", x, .36, z, .5, .7, .5, VIME); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .4, cx = x + Math.cos(a) * (r + .3), cz = z + Math.sin(a) * (r + .3); box(cx, .43, cz, .46, .08, .46, 0xd8c39a); for (const [e, f] of [[-.18, -.18], [.18, .18], [-.18, .18], [.18, -.18]]) box(cx + e, .2, cz + f, .04, .4, .04, VIME); shape("cylinder", cx + Math.cos(a) * .22, .72, cz + Math.sin(a) * .22, .48, .5, .12, VIME, Math.PI / 2 - a); } b.solido(x, z, r, r, 0, .8); };
    b.solido = (x, z, hx, hz, y0, y1) => { const p = b.pos(x, z); col.addBox(p.x, p.z, hx, hz, -YAW, p.y + y0, p.y + y1, "móvel"); };
    parede("x", 1.2, X, -X0, 0, H, [[-5.4, -4, 0, 2.2]], BR); label("SALÃO DE FESTAS", -X0 + .09, 2.4, 8.15, 1.5, .2, Math.PI / 2);
    for (const [x, z] of [[-8.6, 7.9], [-5.6, 7.6], [-8.6, 5.3]]) mesaV(x, z); box(-5.6, .5, 4.6, 2.9, 1, .75, 0xf3f2ee, true); box(-5.6, 1.04, 4.6, 3.2, .07, 1, GRAN); for (const e of [-1, 0, 1]) { shape("cylinder", -5.6 + e, .66, 5.55, .42, .08, .42, VIME); box(-5.6 + e, .33, 5.55, .06, .66, .06, PRETO); }
    box(-7, .45, 1.62, 5.6, .9, .6, 0xf3f2ee, true); box(-7, .93, 1.62, 5.7, .06, .66, GRAN); box(-7, 1.75, 1.32, 5.6, 1.5, .03, 0xfafaf7); for (let x = -9.6; x < -4.4; x += .3) box(x, 1.75, 1.34, .01, 1.5, .01, 0xd9d8d2); box(-9.9, 1, 3, .7, 2, .75, INOX, true); box(-9.53, 1.2, 3, .02, .02, .7, PRETO); box(-4.7, 1.5, 1.66, .7, 1.1, .5, PRETO); for (const y of [1.25, 1.75]) box(-4.7, y, 1.92, .56, .36, .02, 0x8b9094);
    box(-7.4, 1.1, 1.62, .9, .3, .5, 0x8a4a2a); box(-7.4, 2, 1.55, 1, 1.4, .4, 0xe9e4da);
    for (const [a, c] of [[-9.8, -6.9], [-6.5, -4.1]]) for (let x = a; x < c; x += .2) box(x, 1.45, D - .28 - (Math.round(x * 5) % 2) * .04, .16, 2.6, .03, 0xf4f0e6);
    box(-7, H - .12, 6, 4.6, .12, 5, 0xe6e2d8); box(-7, H - .2, 6, 4, .04, 4.4, 0xfbfaf5); for (const [x, z] of [[-8.6, 7.4], [-5.4, 7.4], [-8.6, 4.6], [-5.4, 4.6]]) box(x, H - .23, z, .5, .04, .5, 0xfffdf2);
    ponto(-5.6, 6.2, "Churrasco com os vizinhos · R$ 30", () => { const v = world.save; if (v.money < 30) { world.notify("Saldo insuficiente.", 2.2); return; } v.money -= 30; world.player.health = 100; world.saveProfile(); world.notify("Costela no ponto, pão de alho e boa prosa. Vida cheia · R$ 30", 3); });
    pessoa(915, -8.6, 6.95, Math.PI, {}); pessoa(916, -5, 3.7, 0, { shirt: 0x7a2c2c });
    // ---- brinquedoteca (atrás do salão): azul, amarelo, piscina de bolinhas e pufes
    const AZ = 0x1f6fb2, AM = 0xe9c22c, zb = -4.6; parede("z", -X0, -D + .2, 0, 0, H, [[-1.6, -.4, 0, 2.2]], AM); box(-9.7, H / 2, -D + .22, 1.2, H, .04, AZ); box(-5.6, H / 2 + .9, -D + .22, 2, H - 1.8, .04, AZ); box(X + .04, H / 2, zb - 2, .04, H, 5, AZ);
    box(-8.7, .12, zb - 3.6, 2, .24, 2, 0xc8262a, true); for (const [e, f] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(-8.7 + e, .95, zb - 3.6 + f, .1, 1.7, .1, [0xc8262a, AM, AZ, 0x2f8f4a][(e + 1) + (f + 1) / 2]); for (let i = 0; i < 8; i++) box(-8.7 - .88 + i * .25, 1.95 - Math.abs(i - 3.5) * .09, zb - 3.6, .25, .06, 2.2, [0xc8262a, AM, 0x2f8f4a, AZ][i % 4]);
    for (let i = 0; i < 46; i++) shape("sphere", -8.7 + Math.sin(i * 7.3) * .85, .3 + (i % 3) * .06, zb - 3.6 + Math.cos(i * 4.1) * .85, .15, .15, .15, [0xc8262a, AM, 0x2f8f4a, AZ, 0xe8622c][i % 5]); box(-8.7, .015, zb - 3.6, 3, .02, 3, 0x2f6b3a);
    for (const [x, z, c] of [[-4.5, zb - 3.4, 0xb5304a], [-5.4, zb - 4.4, 0x7fae3a]]) shape("sphere", x, .3, z, .95, .7, .95, c); box(-6, .4, zb + 1, 1, .06, .7, 0xe9c22c, true); for (const e of [-.7, .7]) box(-6 + e, .25, zb + 1, .32, .5, .32, e > 0 ? AZ : 0xc8262a); box(-4, .6, zb - .6, .5, 1.2, 1.6, 0xf3f2ee, true); for (let i = 0; i < 6; i++) shape("sphere", -4.28, .4 + (i % 3) * .36, zb - 1.1 + (i / 3 | 0) * .8, .24, .28, .24, [0xb5803a, 0xd98fa4, 0x6b8fb2][i % 3]);
    label("BRINQUEDOTECA", -4.7, 2.45, 1.1, 1.8, .22, Math.PI); box(-6.4, 1.08, -D - .5, .06, 2.1, .95, AZ);
    // ---- parquinho sobre a laje dos fundos
    slab(0, -D - 2, W * 2 + 2.6, 3.8, 0, 0xe3ddd0, .3); for (let x = -11.6; x < 11.6; x += .8) box(x, .004, -D - 2, .012, .008, 3.7, 0xbdb6a6); for (const l of [-1, 1]) box(l * 11.8, .55, -D - 2, .1, 1.1, 3.8, l < 0 ? 0xf1f1ec : 0xcdb79a, true); b.solido(0, -D - 3.95, 12, .12, 0, 1.6);
    const zq = -D - 2.3; for (const [x, c, g] of [[-9.6, 0xb5304a, -1], [-7, 0x2456b8, 1]]) { box(x + g * -.0, .62, zq, 1.7, .06, .5, c, false); for (let i = 0; i < 8; i++) box(x + g * (i - 3.5) * .2, 1.18 - i * .15, zq, .24, .05, .5, c); }
    for (const [e, f] of [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]]) box(-8.3 + e, .95, zq + f, .14, 1.9, .14, 0xd9703a); box(-8.3, 1.15, zq, 1.1, .08, 1.1, 0x6b3fa0); box(-8.3, 1.95, zq, 1.2, .1, 1.2, 0x1f9a8a); b.solido(-8.3, zq, .6, .6, 0, 2);
    for (const e of [-1.3, 1.3]) for (const f of [-.5, .5]) box(-3.6 + e, 1, zq + f * .6, .07, 2.05, .07, 0x1f4a78, false, f * .25); box(-3.6, 2, zq, 2.7, .08, .08, 0x1f4a78); for (const e of [-.6, .6]) { for (const f of [-.18, .18]) box(-3.6 + e + f, 1.25, zq, .02, 1.5, .02, INOX); box(-3.6 + e, .5, zq, .42, .1, .34, e > 0 ? AZ : 0x1f9a8a); }
    // ---- academia (direita)
    parede("x", 1.2, X0, W - .2, 0, H, [], BR); label("ACADEMIA", X0 - .09, 2.4, 8.15, 1.1, .2, -Math.PI / 2); box(7, .012, 5.6, 6.6, .015, 8.4, 0x3a3d42); box(7, 1.35, 1.3, 6, 1.9, .03, 0xbfd2d8);
    for (const x of [4.9, 6.4, 7.9]) { box(x, .16, 8.6, .8, .2, 1.8, PRETO, true); box(x, .85, 9.35, .7, 1.2, .08, 0x59636b); box(x, 1.45, 9.32, .7, .36, .1, 0x2f8fc4); for (const e of [-.38, .38]) box(x + e, .95, 8.9, .05, .05, .9, INOX); }
    for (const x of [5.2, 8.2]) { box(x, .45, 4, .34, .1, 1.3, 0x9c1f24, true); for (const e of [-.55, .55]) box(x + e, .7, 3.4, .06, 1.4, .06, INOX); box(x, 1.2, 3.4, 1.9, .05, .05, INOX); for (const e of [-.8, .8]) shape("cylinder", x + e, 1.2, 3.4, .42, .06, .42, PRETO, Math.PI / 2, 0, Math.PI / 2); }
    for (let i = 0; i < 7; i++) for (const h of [.4, .8]) for (const e of [-.1, .1]) box(4.3 + i * .5, h, 1.55 + e, .24, .2, .08, PRETO); box(5.8, .28, 1.5, 3.6, .05, .4, 0x59636b); box(5.8, .68, 1.5, 3.6, .05, .4, 0x59636b);
    ponto(5.2, 4.9, "Treinar", () => { world.player.health = 100; world.notify("Treino no prédio, sem desculpa. Vida cheia.", 2.6); }); pessoa(918, 6.4, 8.4, 0, { shirt: 0x1f5fa8 });
    // depósito e apartamento do zelador: fechado
    box((X0 + W) / 2, H / 2, -5, W - X0 - .3, H, 9.9, 0xe9e2d4, true); box(X0 - .02, 1.05, -4, .06, 2.1, .9, 0xd9d2c4); box(0, H / 2, -6.4, 6.6, H, 7.4, 0xe9e2d4, true);
    // ---- escada e rampa do pórtico
    const zi = D + .1, zf = MURO - .55, ang = -YAW, p = b.pos(-1.48, (zi + zf) / 2), c = Math.cos(YAW), s = Math.sin(YAW), OXg = C[0] + OX, OZ = C[1];
    d.addSurface({ name: "Atlantis · escada", cx: p.x, cz: p.z, ang, hl: 1.05, hw: (zf - zi) / 2, ramp: true, tol: 1, h: (_, gx, gz) => { const f = (gx - OXg) * s + (gz - OZ) * c; return HALL + CAL * Math.max(0, Math.min(1, (f - zi - .15) / (zf - zi - .3))); } });
    for (let i = 0; i < 8; i++) { const z = zi + (i + .5) * (zf - zi) / 8, h = CAL * i / 8; box(-1.48, h - .55, z, 2.1, 1.1, (zf - zi) / 8 + .01, 0xd9d6cc); box(-1.48, h - .02, z + (zf - zi) / 16, 2.1, .04, .04, 0x9c978a); }
    for (const l of [-2.5, -.45]) { box(l, CAL / 2 + .92, (zi + zf) / 2, .05, .05, Math.hypot(zf - zi, CAL), INOX, false, Math.atan2(-CAL, zf - zi)); for (const t of [0, .5, 1]) box(l, CAL * t + .45, zi + (zf - zi) * t, .04, .95, .04, INOX); }
    slab(-1.48, MURO - .2, 2.2, .9, CAL + .03, 0xd9d6cc, .3); box(1.7, CAL + .5, D + .4, 4.4, -CAL + .6, .1, BR); slab(1.75, D + 1.7, 4.4, 2.9, CAL + .05, 0xd9d6cc, .3); box(1.7, CAL + .42, D + 1.2, 4.2, .5, .9, 0xe9e4da, false, 0); for (const h of [.85, 1.05]) box(1.7, CAL + h, D + 1.75, 4.2, .04, .04, INOX);
    planta(.6, D + 2.6, 1.9, 0x3a3d42, CAL); planta(2.6, D + 2.6, 1.7, 0x3a3d42, CAL); for (const l of [-3.55, 4.15]) b.solido(l, (D + MURO) / 2, .1, 1.7, CAL - .5, 1.7); for (const [a, e] of [[-3.6, -2.1], [-.85, 4.2]]) b.solido((a + e) / 2, MURO - .2, (e - a) / 2, .2, CAL - .5, 1.7);
    box(-1.05, CAL + 1.1, MURO - .75, .62, 2.1, .04, null); box(-2, CAL + 1.1, MURO - .75, .1, 2.1, .06, INOX); slab(0, D + .05, 5.6, .5, 0, PORC, .3); box(-.6, CAL + 1.35, MURO + .03, .1, .24, .05, 0x4a4d50); box(-2.28, CAL + 2.3, MURO + .02, .26, .34, .02, 0x35a04a);
    for (const [a, e] of [[-10.4, -3.6], [4.2, 12]]) b.solido((a + e) / 2, MURO - .1, (e - a) / 2, .12, CAL - 1.5, 1); b.solido(11.95, -.4, .12, 14, -4.5, .9); b.solido(-13.4, -3, .12, 11, -4.5, -.2); b.solido(0, -D - 4, 13.4, .14, -4.5, 0);
    // jardim da frente: cerca viva, palmeiras e o canteiro da direita
    slab(-7, D + 1.5, 6.8, 3, -.12, 0x6f8f4a, .2); slab(8, D + 1.5, 7.6, 3, -.28, 0x6f8f4a, .2); for (let x = -10; x < -3.9; x += .42) shape("sphere", x, .28, MURO - .75, .62, .8 + (Math.round(x * 9) % 3) * .1, .66, x * 5 % 2 > 0 ? FOLHA : 0x2f6330); for (let x = 5; x < 11.4; x += .7) { shape("sphere", x, 0, MURO - 1, .8, .7, .8, FOLHA); if (Math.round(x * 3) % 2) shape("sphere", x + .1, .34, MURO - .9, .12, .12, .12, 0xf4f1e8); }
    for (const [x, z, t] of [[-9, D + 1.7, 1.15], [-6.4, D + 1.5, 1.5], [-4.7, D + 1.9, 1.62]]) b.tree(x, z, t, false, "tropical-coconut-palm");
    // ---- garagem: piso cerâmico claro, pilares com faixa preta e amarela
    slab(0, (GF - D) / 2, W * 2 - .3, D + GF - .1, G, 0xd3d0c8, .12); for (let x = -W + .9; x < W; x += .9) box(x, G + .004, (GF - D) / 2, .014, .008, D + GF - .4, 0xa9a69c); for (let z = -D + .9; z < GF; z += .9) box(0, G + .004, z, W * 2 - .4, .008, .014, 0xa9a69c); box(0, HG - .05, 0, W * 2 - .3, .06, D * 2 - .3, 0xf1efe9);
    const faixa = (x, z, w, e) => { box(x, G + 1.02, z, w + .03, .12, e + .03, 0xe0a82a); box(x, G + .9, z, w + .03, .12, e + .03, 0x22242a); };
    for (const [e, f, a0, a1, v] of [["x", GF, -W, W, []], ["x", -D + .12, -W, W, []], ["z", W - .12, -D, D, []], ["z", -W + .12, -D, D, [[...PORTAO, G, G + 2.7]]]]) parede(e, f, a0 + .1, a1 - .1, G, HG, v, 0xf1efe9, .16);
    faixa(0, GF - .1, W * 2 - .5, .02); faixa(0, -D + .22, W * 2 - .5, .02); for (const x of [-6, 0, 6]) for (const z of [-6, 4.2]) { if (x === 0 && z > 0) continue; box(x, (G + HG) / 2, z, .4, HG - G, .4, 0xf1efe9, true); faixa(x, z, .4, .4); }
    box(0, (G + HG) / 2, -1.35, 4.2, HG - G, 2.6, 0xe3ddd0, true); elevador(b, "GARAGEM", G); room(0, 0, W * 2 - .4, D * 2 - .4, G, HG - G);
    for (const x of [-7.6, -3, 3, 7.6]) for (const z of [-7, -1, 4]) box(x, HG - .1, z, 1.2, .05, .22, 0xfffdf2); for (let i = 0; i < 6; i++) { const x = -8.8 + i * 3.4; for (const e of [-1.35, 1.35]) box(x + e, G + .008, -7.6, .08, .01, 4.6, 0xe0c23a); label(String(100 + i * 5), x, G + 1.6, -D + .24, .6, .24); } label("1005", W - .26, G + 1.6, 2.6, .9, .34, -Math.PI / 2);
    const { parked } = world; for (const [key, lx, lz, giro] of [["porsche", 7.4, 2.6, Math.PI / 2], ["camaro_ss", -5.4, -7.4, 0], ["electric-convertible", 1.4, -7.4, 0]]) if (world.catalog?.[key] ?? true) { const q = b.pos(lx, lz, G); parked.push({ ...q, key, yaw: YAW + giro, level: q.y, near: 60, color: null, v: null }); }
    // ---- terraço
    const T0 = TOPO - HALL; slab(0, 0, W * 2 - .4, D * 2 - .4, T0 + .02, 0x66747c, .02); for (const l of [-1, 1]) { b.solido(0, l * (D - .1), W, .12, T0, T0 + 1.1); b.solido(l * (W - .1), 0, .12, D, T0, T0 + 1.1); } b.solido(0, -2.33, 2.6, 2.28, T0, T0 + 5); elevador(b, "TERRAÇO", T0 + .02);
    box(-6.5, T0 + .06, 4.5, 6, .08, 5.4, 0x9c7650); for (const x of [-8, -5.4]) { box(x, T0 + .34, 4, .7, .1, 1.9, BR, true); box(x, T0 + .62, 3.1, .7, .5, .1, BR); } planta(-3.9, 6.6, 1.3, 0x8f8a7c, T0 + .1); planta(-9.1, 6.6, 1.3, 0x8f8a7c, T0 + .1);
    ponto(-6.5, 6.4, "Ver a cidade do terraço", () => { world.player.health = 100; world.notify("Barreiros, a Baía Norte e a Ilha inteira lá na frente. Vida cheia.", 3); }, 2, T0);
    b.fecha();
    blocos = Array.from({ length: NA }, (_, i) => { const y = yDe(i + 1); return col.addBox(C[0] + OX, C[1], W, D, -YAW, y - .25, y + PE - .25, "bld"); });
  }

  /** Um andar inteiro: corredor, elevadores e quatro apartamentos abertos; os do meio ficam fechados. */
  function andar(w) {
    if (andares.has(w)) return andares.get(w);
    const t0 = performance.now(), y = yDe(w), b = pavimento("andar-" + w, "Atlantis · " + w + "º andar", y), { box, slab, label, room, parede } = b, H = PE - .28, CL = 0xf4f0e8;
    b.w = w; b.y0 = y; b.solido = b0.solido && ((x, z, hx, hz, y0, y1) => { const p = b.pos(x, z); col.addBox(p.x, p.z, hx, hz, -YAW, p.y + y0, p.y + y1, "móvel"); });
    tirar(blocos[w - 1]);
    slab(0, 0, W * 2 - .02, D * 2 + .2, 0, PORC, .24); box(0, H - .03, 0, W * 2 - .2, .06, D * 2 - .2, 0xfbfaf6); room(0, 0, W * 2 - .4, D * 2 - .4, 0, H);
    for (const [e, f, v] of [["x", D - .1, VF], ["x", -D + .1, VF], ["z", W - .1, VL], ["z", -W + .1, VN]]) parede(e, f, e === "x" ? -W + .02 : -D + .02, e === "x" ? W - .02 : D - .02, 0, H, v, CL, .16);
    // vidro das janelas: impede de cair e deixa ver a rua
    for (const l of [-1, 1]) { for (const [a, c, y0, y1] of VF) if (y0) box((a + c) / 2, (y0 + y1) / 2, l * (D - .1), c - a, y1 - y0, .02, null, true); for (const [a, c, y0, y1] of l < 0 ? VN : VL) if (y0) box(l * (W - .1), (y0 + y1) / 2, (a + c) / 2, .02, y1 - y0, c - a, null, true); }
    // corredor
    const PC = 0xe6dccb, porta = (lx, lz, eixo, num) => { const g = eixo === "x"; box(lx, 1.05, lz, g ? .9 : .06, 2.1, g ? .06 : .9, 0xf6f4ee, true); for (const e of [-.49, .49]) box(g ? lx + e : lx, 1.07, g ? lz : lz + e, g ? .08 : .2, 2.16, g ? .2 : .08, MADEIRA); label(String(num), g ? lx : lx - Math.sign(lx) * .06, 1.55, lz, .34, .16, g ? 0 : -Math.sign(lx) * Math.PI / 2); };
    parede("x", 1.8, -W + .1, W - .1, 0, H, [[-1.95, -1.05, 0, 2.12], [1.05, 1.95, 0, 2.12]], PC); parede("x", -2.7, -W + .1, W - .1, 0, H, [[-3.2, -2.3, 0, 2.12], [2.3, 3.2, 0, 2.12]], PC);
    box(0, H / 2, -1.36, 4, H, 2.6, PC, true); elevador(b, w + "º ANDAR");
    for (const l of [-1, 1]) { const m = (a, c) => l < 0 ? [-c, -a] : [a, c]; parede("z", l * 4.4, 0, 1.8, 0, H, [], PC); parede("x", 0, ...m(3.5, 4.4), 0, H, [], PC); parede("z", l * 3.5, -2.7, 0, 0, H, [], PC); porta(l * 4.32, .9, "z", w * 100 + (l < 0 ? 3 : 4)); box(l * 1.6, H - .08, .9, .4, .04, .4, 0xfffdf2); box(l * 2.75, H - .08, -1.4, .3, .04, .3, 0xfffdf2); }
    b.planta(3.95, 1.4, 1); box(-3.9, 1.2, 1.7, .22, .5, .12, 0xc8322a);
    aptoMar(b, 1, D - 1.8, w * 100 + 1, H); apto(b, 1, 1, D - 1.8, w * 100 + 2, H); aptoMar(b, -1, D - 2.7, w * 100 + 5, H); apto(b, 1, -1, D - 2.7, w * 100 + 6, H);
    b.fecha(); andares.set(w, b); est.andares = andares.size; est.ms = Math.max(est.ms, Math.round(performance.now() - t0));
    return b;
  }
  const ESTILOS = [{ mad: 0xb89a78, tec: 0x8a7a68, tom: 0x35576b, par: 0xf1ece2, piso: 0xa98663 }, { mad: 0x7a5a42, tec: 0x5c6670, tom: 0x8a3a34, par: 0xeceae4, piso: PORC }, { mad: 0xcfb48e, tec: 0xb9ab94, tom: 0x4f7a5a, par: 0xf4efe4, piso: PORC }, { mad: 0x5f4a3a, tec: 0x3f4850, tom: 0xc79a3a, par: 0xe9e6df, piso: 0x8a6b50 }];
  /** Apartamento de canto. sx: lado; sz: 1 = frente (rua), -1 = fundos (mar). u cresce do eixo para a empena; v da porta para a sacada. */
  function apto(b, sx, sz, dep, num, H) {
    const E = ESTILOS[(num * 7 + (num / 100 | 0)) % 4], Z = v => sz > 0 ? 1.8 + v : -2.7 - v, { world } = K;
    const bx = (u, y, v, w, h, p, cor, sol) => b.box(sx * u, y, Z(v), w, h, p, cor, sol), sh = (f, u, y, v, w, h, p, cor, r = 0, q = 0, t = 0) => b.shape(f, sx * u, y, Z(v), w, h, p, cor, r, q, t);
    const pa = (eixo, onde, a0, a1, furos, cor = E.par) => { for (const [a, c, y0, y1] of pedacos(a0, a1, 0, H, furos)) eixo === "u" ? bx((a + c) / 2, (y0 + y1) / 2, onde, c - a, y1 - y0, .12, cor, true) : bx(onde, (y0 + y1) / 2, (a + c) / 2, .12, y1 - y0, c - a, cor, true); };
    const para = sz > 0 ? 0 : Math.PI, entrada = sz > 0 ? 1.5 : 2.75, h0 = sz > 0 ? 3.4 : 2.95, h1 = h0 + 1, U1 = 5.6, U2 = W - .2, F = dep - .2;
    const planta = (u, v, a, c, y) => b.planta(sx * u, Z(v), a, c, y), ponto = (u, v, t, f, r) => b.ponto(sx * u, Z(v), t, f, r), letra = (t, u, y, v, w, h, g = 0) => b.label(t, sx * u, y, Z(v), w, h, g);
    // batentes e a porta aberta com o número do lado de fora
    for (const e of [-.49, .49]) bx(entrada + e, 1.07, 0, .08, 2.16, .22, MADEIRA); bx(entrada, 2.16, 0, 1.06, .08, .22, MADEIRA); bx(entrada + .47, 1.05, .52, .05, 2.08, .88, 0xf6f4ee); bx(entrada + .42, 1.02, .86, .05, .04, .12, INOX); letra(String(num), entrada - .72, 1.6, -.09, .4, .18, sz > 0 ? Math.PI : 0); 
    // divisas
    pa("v", .06, 0, F, []); pa("v", U1, 0, F, [[h0, h1, 0, 2.12]]); pa("u", h0, U1, 8.6, [[6.1, 6.9, 0, 2.12], [7.7, 8.45, 0, 2.12]]); pa("v", 7.4, 0, h0, []); pa("u", h1, U1, U2, [[6, 6.85, 0, 2.12]]); pa("v", 8.7, h1, F, [[h1 + .3, h1 + 1.05, 0, 2.12]]); bx((8.6 + U2) / 2, H / 2, (h0 + h1) / 2, U2 - 8.6, H, h1 - h0, E.mad, true);
    for (const [u, v, g] of [[6.5, h0, 0], [8.07, h0, 0], [6.42, h1, 0], [U1, (h0 + h1) / 2, 1], [8.7, h1 + .67, 1]]) for (const e of [-.42, .42]) g ? bx(u, 1.06, v + e * (u === U1 ? 1.16 : .92), .2, 2.14, .06, MADEIRA) : bx(u + e, 1.06, v, .06, 2.14, .2, MADEIRA);
    // pisos: madeira na área social e nos quartos, cerâmica nos banheiros
    bx(2.8, .006, F / 2, 5.4, .012, F, E.piso); bx(9, .006, h0 / 2, 3, .012, h0, E.piso); bx(7.1, .006, (h1 + F) / 2, 3, .012, F - h1, E.piso); bx(7.1, .006, (h0 + h1) / 2, 2.9, .012, 1, E.piso); if (E.piso !== PORC) for (let u = .4; u < 8.6; u += .36) bx(u, .013, u < 5.5 ? F / 2 : (h1 + F) / 2, .01, .003, u < 5.5 ? F : F - h1, ESC);
    // sanca com luz embutida
    bx(3.6, H - .1, F * .6, 3.2, .1, F * .62, 0xfffef9); for (const [u, v] of [[1.1, 1.2], [1.1, F * .55], [3.6, F * .85], [4.6, .9], [7.1, (h0 + h1) / 2], [9, h0 / 2], [7.1, F - 1.4], [6.5, 1.4], [9.6, F - 1.2]]) bx(u, H - .07, v, .34, .04, .34, 0xfffdf0);
    // ---- jantar
    const uj = 4.15, vj = 1.45, tampo = E.mad; bx(uj, .73, vj, 1.7, .06, .9, tampo, true); for (const e of [-.6, .6]) bx(uj + e, .36, vj, .1, .7, .6, E.mad);
    for (const e of [-.5, .5]) for (const f of [-1, 1]) { bx(uj + e, .45, vj + f * .7, .44, .08, .44, E.tec); bx(uj + e, .78, vj + f * .92, .44, .62, .06, E.tec); for (const [a, c] of [[-.17, -.17], [.17, -.17], [-.17, .17], [.17, .17]]) bx(uj + e + a, .21, vj + f * .7 + c, .04, .42, .04, ESC); }
    bx(U1 - .08, 1.55, vj, .03, 1, 1.9, 0xc9dade); for (const e of [-.98, .98]) bx(U1 - .09, 1.55, vj + e, .04, 1.08, .05, E.mad);
    bx(uj, 2.3, vj, .02, .7, .02, PRETO); sh("sphere", uj, 1.95, vj, .4, .28, .4, 0xffeec2); sh("sphere", uj, .85, vj, .26, .2, .26, [0xc98f96, 0x7fae3a, 0xd9a23c][num % 3]);
    // ---- cozinha, separada da sala por ripas de madeira
    const vk = 3.1, comp = F - vk - .3, vm = vk + comp / 2; bx(.45, .44, vm + .5, .58, .88, comp - 1.1, 0xf3f2ee, true); bx(.46, .905, vm + .5, .64, .05, comp - 1.06, GRAN); bx(.3, 1.8, vm + .5, .36, .7, comp - 1.1, [0xf3f2ee, 0x9c1f24, E.mad][num % 3]); bx(.14, 1.2, vm + .5, .02, .5, comp - 1.1, 0xf1f1ec);
    for (let v = vk + 1.4; v < F - .5; v += .6) { bx(.745, .45, v, .01, .78, .012, 0xb9ae9a); bx(.485, 1.8, v, .01, .66, .012, 0xb9ae9a); bx(.76, .8, v + .3, .02, .02, .34, INOX); }
    bx(.45, 1, vk + .5, .7, 2, .72, INOX, true); bx(.81, 1.3, vk + .5, .01, .015, .7, PRETO); bx(.83, 1.05, vk + .22, .03, .5, .03, 0x59636b); bx(.45, 1.1, vk + 1.18, .62, 2.2, .6, E.mad, true); for (const y of [1, 1.5]) { bx(.77, y, vk + 1.18, .02, .36, .5, PRETO); bx(.79, y + .12, vk + 1.18, .02, .03, .4, INOX); }
    bx(.46, .94, vm + .3, .46, .02, .6, PRETO); for (const [a, c] of [[-.12, -.17], [.12, -.17], [-.12, .17], [.12, .17]]) sh("cylinder", .46 + a, .96, vm + .3 + c, .15, .03, .15, 0x3a3d42); sh("cylinder", .36, 1.05, vm + .13, .2, .16, .2, 0xb23a2e); bx(.46, .935, vm + 1.5, .4, .015, .56, INOX); bx(.24, 1.1, vm + 1.5, .03, .32, .03, INOX); bx(.34, 1.25, vm + 1.5, .2, .03, .03, INOX);
    for (let v = vk + .1; v < vk + 1.7; v += .13) bx(2.12, H / 2, v, .06, H, .05, E.mad); b.solido(sx * 2.12, Z(vk + .9), .05, .85, 0, H); bx(2.1, .5, vk + 2.5, .5, 1, 1.4, E.mad, true); bx(2.1, 1.02, vk + 2.5, .6, .05, 1.5, GRAN); sh("sphere", 2.1, 1.12, vk + 2.3, .32, .16, .32, 0xe0a52a); sh("cylinder", 2.1, 1.14, vk + 2.9, .14, .2, .14, 0xf1f1ec);
    ponto(1.3, vm + .4, "Tomar um café", () => { world.player.health = Math.min(100, world.player.health + 25); world.notify("Café passado na hora. Vida +25.", 2.6); });
    // ---- estar: sofá de costas para a cozinha, painel com tevê
    const vs = (h1 + F) / 2 + .1; bx(2.95, .22, vs, .95, .3, 2.2, E.tec, true); bx(2.55, .56, vs, .22, .62, 2.2, E.tec); for (const e of [-1, 1]) { bx(2.95, .42, vs + e * 1.12, .95, .42, .18, E.tec); bx(3.02, .42, vs + e * .53, .8, .14, 1, E.tec); bx(2.72, .66, vs + e * .6, .16, .4, .42, e > 0 ? 0xf1ede2 : E.tom); }
    bx(4.15, .016, vs, 1.5, .02, 2.3, E.tom); bx(4.05, .34, vs, .55, .05, .95, E.mad, true); bx(4.05, .16, vs, .3, .3, .6, PRETO);
    bx(U1 - .1, 1.35, vs, .05, 2.3, 2.5, E.mad); for (let e = -1.2; e < 1.25; e += .2) bx(U1 - .13, 1.35, vs + e, .02, 2.3, .02, ESC); bx(U1 - .16, 1.4, vs, .06, .82, 1.45, PRETO); bx(U1 - .195, 1.4, vs, .01, .74, 1.36, 0x16283a); bx(U1 - .28, .4, vs, .4, .24, 2.3, 0xf3f2ee, true);
    planta(5.1, F - .45, 1.5, 0xf1f0ec); for (const e of [2.42, 5.2]) for (let i = 0; i < 4; i++) bx(e + (e < 3 ? 1 : -1) * i * .09, 1.25, F - .12 - i % 2 * .05, .08, 2.45, .04, 0xe9e0d0);
    ponto(3.75, vs, "Descansar no sofá", () => { world.player.health = 100; world.notify("Um descanso no sofá. Vida cheia.", 3); });
    // ---- banheiro social e o da suíte
    const banho = (u0, u1, v0, v1, dir) => { const um = (u0 + u1) / 2, vb = v0 + .55; bx(um, .01, (v0 + v1) / 2, u1 - u0, .015, v1 - v0, 0xf0eee8); bx(um, 1.2, dir > 0 ? v0 + .95 : v1 - .95, u1 - u0 - .1, 1.9, .02, null); const vd = dir > 0 ? v0 : v1; bx(um, 1.85, vd + dir * .14, .24, .03, .24, INOX); bx(u1 - .2, .24, vd + dir * 1.35, .38, .4, .5, 0xfbfbf8, true); bx(u1 - .12, .62, vd + dir * 1.35, .16, .4, .4, 0xfbfbf8); bx(u1 - .28, .8, vd + dir * 2.1, .5, .06, .8, 0xc9b99c, true); sh("sphere", u1 - .28, .88, vd + dir * 2.1, .4, .16, .5, 0xffffff); bx(u1 - .28, .5, vd + dir * 2.1, .44, .5, .74, E.mad); bx(u1 - .08, 1.55, vd + dir * 2.1, .02, .8, .7, 0xc9dade); };
    banho(U1 + .1, 7.3, .1, h0 - .1, 1); banho(8.8, U2, h1 + .1, F, -1);
    // ---- quarto dois: cama, guarda-roupa e escritório na janela
    const q2 = 8.95, vb = 1.15; bx(q2 - .55, .24, vb, 1.3, .3, 1.95, ESC, true); bx(q2 - .55, .47, vb + .02, 1.26, .2, 1.88, 0xffffff); bx(q2 - .55, .55, vb + .35, 1.32, .1, 1.25, E.tom); bx(q2 - .55, .75, .14, 1.4, 1, .08, E.mad); bx(q2 - .55, .64, vb - .65, .9, .14, .34, 0xffffff); bx(U2 - .32, .74, 1.6, .56, .05, 1.5, E.mad, true); bx(U2 - .2, 1.03, 1.6, .04, .36, .6, PRETO); bx(U2 - .95, .48, 1.6, .5, .1, .5, PRETO); bx(U2 - 1.18, .85, 1.6, .08, .66, .48, PRETO); bx(U2 - .95, .22, 1.6, .08, .42, .08, INOX); bx(7.72, 1.3, h0 - .6, .5, 2.4, .06, 0xf3f2ee);
    // ---- suíte
    const vq = F - 1.45, L2 = 1.75; bx(6.75, .24, vq, 2.05, .32, L2, ESC, true); bx(6.78, .5, vq, 2, .22, L2 - .05, 0xffffff); bx(7.1, .59, vq, 1.38, .1, L2 + .06, E.tom); bx(7.55, .66, vq, .4, .06, L2 + .1, 0xe9e0d0); bx(U1 + .1, .85, vq, .08, 1.2, 2.3, E.mad); for (const e of [-1, 1]) { bx(6.05, .68, vq + e * .43, .36, .16, .62, 0xffffff); const vn = vq + e * 1.12; if (vn < F - .1) { bx(5.92, .28, vn, .42, .5, .4, E.mad); sh("sphere", 5.92, .72, vn, .22, .26, .22, 0xffe9b8); } }
    bx(8.6, 1.5, vq, .05, .7, 1.2, PRETO); bx(8.35, H / 2 - .1, h1 + 1.5 > vq - 1 ? h1 + .18 : h1 + 1.4, .01, .01, .01, E.mad); for (let u = 5.95; u < 7.8; u += .15) if (u < 6.35 || u > 7.4) bx(u, 1.45, F - .1, .1, 2.1, .03, 0xe9e0d0);
    ponto(6.75, vq - 1.2, "Descansar até de manhã", () => { world.player.health = 100; d.setHours(8); world.saveProfile(); world.notify("São 8 da manhã.", 3); });
    // ---- sacada: piso, churrasqueira, tanque e o vidro da porta
    const fv = dep, SV = dep + .75; b.slab(sx * 3.33, Z(SV), 3.9, 1.5, 0, 0xd9cfbd, .22); bx(3, 1.15, fv - .1, 1.35, 2.25, .03, null, true); bx(3.7, 1.15, fv - .1, .06, 2.3, .07, 0xe9e9e4); b.solido(sx * 3.33, Z(fv + 1.5), 2, .07, 0, 1.1); for (const u of [1.35, 5.3]) b.solido(sx * u, Z(SV), .07, .75, 0, 1.1); b.solido(sx * 1.32, Z(SV), .06, .75, 0, 2.6);
    bx(1.68, .45, SV - .1, .58, .9, 1.1, 0xe9e0d0, true); bx(1.68, 1.6, SV - .35, .58, 2.1, .6, 0xe9e0d0); bx(1.99, 1.15, SV - .35, .02, .5, .46, 0x2b2320); bx(1.98, 1.02, SV - .35, .03, .03, .5, INOX); bx(1.69, .92, SV + .22, .6, .04, .46, 0xb9b2a4);
    if (num % 2) { bx(4.4, .42, SV, .5, .07, .5, E.mad); planta(4.9, SV - .3, .8); }

  }
  /** Apartamento do lado do mar. u vai do eixo do prédio até a face norte; v, da porta para a frente ou os fundos.
      Entrada, cozinha americana e a sala corrida até a sacada; suíte e segundo quarto atrás. */
  function aptoMar(b, sz, dep, num, H) {
    const sx = -1, casa = num === 1005, E = casa ? { mad: 0xb08d66, tec: 0x6a5c52, tom: 0x1d2b4a, par: 0xf5f1e8, piso: 0x9d7650 } : ESTILOS[(num * 7 + (num / 100 | 0)) % 4], Z = v => sz > 0 ? 1.8 + v : -2.7 - v, { world } = K, F = dep - .2, U = W - .2;
    const bx = (u, y, v, w, h, p, cor, sol) => b.box(sx * u, y, Z(v), w, h, p, cor, sol), sh = (f, u, y, v, w, h, p, cor, r = 0, q = 0, t = 0) => b.shape(f, sx * u, y, Z(v), w, h, p, cor, r, q, t);
    const pa = (eixo, onde, a0, a1, furos, cor = E.par) => { for (const [a, c, y0, y1] of pedacos(a0, a1, 0, H, furos)) eixo === "u" ? bx((a + c) / 2, (y0 + y1) / 2, onde, c - a, y1 - y0, .12, cor, true) : bx(onde, (y0 + y1) / 2, (a + c) / 2, .12, y1 - y0, c - a, cor, true); };
    const planta = (u, v, a, c, y) => b.planta(sx * u, Z(v), a, c, y), ponto = (u, v, t, f, r) => b.ponto(sx * u, Z(v), t, f, r), letra = (t, u, y, v, w, h, g = 0) => b.label(t, sx * u, y, Z(v), w, h, g);
    const entra = sz > 0 ? 1.5 : 2.75, US = 5.28, VS = 3.1, VQ = 4.6, inox = INOX;
    // porta aberta com o número
    for (const e of [-.49, .49]) bx(entra + e, 1.07, 0, .08, 2.16, .22, MADEIRA); bx(entra, 2.16, 0, 1.06, .08, .22, MADEIRA); bx(entra - .47, 1.05, .46, .05, 2.08, .84, 0xf6f4ee); letra(String(num), entra - .72, 1.6, -.09, .4, .18, sz > 0 ? Math.PI : 0); if (casa) bx(entra, .015, -.45, .8, .02, .5, 0x5a4632);
    // divisas: banheiro social ao lado da entrada, suíte e quarto dois atrás
    pa("v", .06, 0, F, []); pa("v", 1.72, 1.3, VS, []); pa("u", 1.3, .1, 1.72, [[.5, 1.25, 0, 2.12]]); pa("u", VS, .1, US, []); pa("v", US, VS, F, [[3.35, 4.2, 0, 2.12]]); pa("v", 1.85, VS, F, [[F - 1.7, F - .95, 0, 2.12]]); pa("u", VQ, US, U + .1, [[5.55, 6.4, 0, 2.12]]);
    for (const [u, v, g] of [[.875, 1.3, 0], [5.975, VQ, 0], [US, 3.775, 1], [1.85, F - 1.325, 1]]) for (const e of [-.44, .44]) g ? bx(u, 1.06, v + e, .2, 2.14, .06, MADEIRA) : bx(u + e, 1.06, v, .06, 2.14, .2, MADEIRA);
    // pisos, sanca e luz
    bx(U / 2 + .05, .006, VS / 2, U, .012, VS, E.piso); bx((US + U) / 2, .006, (VS + VQ) / 2, U - US, .012, VQ - VS, E.piso); bx(3.55, .006, (VS + F) / 2, 3.4, .012, F - VS, E.piso); bx((US + U) / 2, .006, (VQ + F) / 2, U - US, .012, F - VQ, E.piso);
    if (E.piso !== PORC) for (let v = .3; v < F; v += .36) bx(U / 2, .013, v, U - .1, .003, .01, ESC);
    bx(8, H - .1, 2.3, 4.2, .1, 3.4, 0xfffef9); for (const [u, v] of [[1, .7], [3.4, .7], [6, 2], [7.6, 2.3], [9.4, 2.3], [2.6, 2.1], [4.4, 2.1], [3.5, 5], [7.4, 6], [.9, 2.2], [1, 5]]) bx(u, H - (u > 5.9 && v < 4 ? .16 : .07), v, .34, .04, .34, 0xfffdf0);
    // ---- cozinha americana: armários na parede do fundo, ilha com bancos virada para a sala
    const mv = casa ? 0xe2d3bb : [0xf3f2ee, 0x9c1f24, E.mad][num % 3]; bx(3.75, .44, VS - .36, 2.7, .88, .58, casa ? 0xe2d3bb : 0xf3f2ee, true); bx(3.75, .905, VS - .37, 2.74, .05, .64, GRAN); bx(3.75, 1.8, VS - .25, 2.7, .7, .36, mv); bx(3.75, 1.2, VS - .08, 2.7, .5, .02, 0xf1f1ec);
    for (let u = 2.7; u < 5.1; u += .6) { bx(u, .45, VS - .655, .012, .78, .01, 0xb9ae9a); bx(u, 1.8, VS - .435, .012, .66, .01, 0xb9ae9a); bx(u - .3, .8, VS - .67, .34, .02, .02, inox); }
    bx(2.1, 1, VS - .42, .68, 2, .7, inox, true); bx(2.1, 1.3, VS - .775, .66, .015, .01, PRETO); bx(2.36, 1.05, VS - .79, .03, .5, .03, 0x59636b);
    bx(3.2, .94, VS - .36, .6, .02, .46, PRETO); for (const [a, c] of [[-.17, -.12], [-.17, .12], [.17, -.12], [.17, .12]]) sh("cylinder", 3.2 + a, .96, VS - .36 + c, .15, .03, .15, 0x3a3d42); sh("cylinder", 3.03, 1.05, VS - .24, .2, .16, .2, 0xb23a2e); bx(4.5, .935, VS - .36, .56, .015, .4, inox); bx(4.5, 1.1, VS - .14, .03, .32, .03, inox); bx(4.5, 1.25, VS - .24, .03, .03, .2, inox);
    bx(3.7, .5, 1.62, 1.9, 1, .5, E.mad, true); bx(3.7, 1.02, 1.62, 2.05, .05, .62, GRAN); sh("sphere", 3.2, 1.12, 1.62, .32, .16, .32, 0xe0a52a); sh("cylinder", 4.2, 1.14, 1.62, .14, .2, .14, 0xf1f1ec); for (const u of [3.1, 3.7, 4.3]) bx(u, H - .55, 1.62, .02, 1, .02, PRETO), sh("sphere", u, 1.95, 1.62, .22, .2, .22, 0xffeec2);
    ponto(3.7, 2.2, casa ? "Passar um café para a Deise" : "Tomar um café", () => { world.player.health = Math.min(100, world.player.health + 25); world.notify(casa ? "Café passado, do jeito que ela gosta. Vida +25." : "Café passado na hora. Vida +25.", 2.6); }, 1);
    // ---- jantar, entre a cozinha e a sala
    const uj = 6, vj = 2.05; bx(uj, .73, vj, 1.25, .06, .85, casa ? 0xf4f2ec : E.mad, true); bx(uj, .36, vj, .5, .7, .4, E.mad);
    for (const e of [-.34, .34]) for (const f of [-1, 1]) { const cc = casa ? 0x9a5a34 : E.tec; bx(uj + e, .45, vj + f * .62, .42, .08, .42, cc); bx(uj + e, .78, vj + f * .82, .42, .62, .06, cc); for (const [a, c] of [[-.16, -.16], [.16, -.16], [-.16, .16], [.16, .16]]) bx(uj + e + a, .21, vj + f * .62 + c, .04, .42, .04, ESC); }
    if (casa) { bx(uj, .765, vj, .5, .012, .5, 0xe9dcc4); shape_orquidea(sh, uj, vj); for (const [q, y] of [[.44, 2.05], [.32, 1.92], [.2, 2.16]]) for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832; bx(uj + Math.cos(a) * q, y, vj + Math.sin(a) * q, q * .39, .035, q * .39, 0xfff2cc); } bx(uj, 2.38, vj, .02, .55, .02, 0xd9b45a); } else { sh("sphere", uj, .85, vj, .26, .2, .26, [0xc98f96, 0x7fae3a, 0xd9a23c][num % 3]); bx(uj, 2.3, vj, .02, .6, .02, PRETO); sh("sphere", uj, 1.95, vj, .38, .28, .38, 0xffeec2); }
    // ---- estar: sofá na divisa, tevê em frente e o mar do lado
    const us = 8.65; bx(us, .22, .62, 2.3, .3, .92, E.tec, true); bx(us, .56, .24, 2.3, .62, .22, E.tec); for (const e of [-1, 1]) { bx(us + e * 1.16, .42, .62, .18, .42, .92, E.tec); bx(us + e * .54, .42, .7, 1.02, .14, .78, casa ? 0x7a6a5e : E.tec); bx(us + e * .62, .66, .42, .42, .4, .16, e > 0 ? 0xf1ede2 : E.tom); }
    bx(us, .016, 2.05, 2.5, .02, 1.6, casa ? 0xb9a2a0 : E.tom); if (!casa) { bx(us, .34, 2, .95, .05, .55, E.mad, true); bx(us, .16, 2, .6, .3, .3, PRETO); }
    bx(us, 1.35, VQ - .09, 2.5, 2.3, .05, E.mad); for (let e = -1.2; e < 1.25; e += .2) bx(us + e, 1.35, VQ - .12, .02, 2.3, .02, ESC); bx(us, 1.4, VQ - .15, 1.45, .82, .06, PRETO); bx(us, 1.4, VQ - .185, 1.36, .74, .01, 0x16283a); bx(us, .4, VQ - .27, 2.3, .24, .4, 0xf3f2ee, true);
    const quadro = (u, y, v, w, h, m) => { const q = (a, c, e, f, g, cor) => bx(u + a, y + c, v + g * m, e, f, .02, cor); q(0, 0, w + .1, h + .1, 0, 0xd9b45a); q(0, h * .25, w, h * .5, .012, 0xf2c58a); q(0, -.02, w, h * .22, .014, 0x3f86a8); q(0, -h * .33, w, h * .34, .015, 0xe2cfa0); q(w * .2, h * .2, h * .2, h * .2, .02, 0xffe7a8); }; quadro(us, 1.75, .13, 1.3, .7, 1);
    for (const v of [.42, 4.28]) for (let i = 0; i < 3; i++) bx(U - .1 - i % 2 * .05, 1.25, v + (v < 2 ? 1 : -1) * i * .09, .04, 2.45, .08, 0xe9e0d0); planta(9.95, 4.3, casa ? 1.3 : 1, 0xf1f0ec);
    ponto(us, 1.5, casa ? "Ver um filme no sofá" : "Descansar no sofá", () => { world.player.health = 100; world.notify(casa ? "Filme com a Deise, a Sol no colo e a Luna no pé. Vida cheia." : "Um descanso no sofá. Vida cheia.", 3); }, 1.1);
    // ---- sacada da sala: churrasqueira num canto, mesa para dois, mar em frente
    const [n0, n1] = sz > 0 ? SN[1] : SN[0], vv = q => sz > 0 ? q - 1.8 : -2.7 - q, a0 = vv(n0), a1 = vv(n1), am = (a0 + a1) / 2, por = sz > 0 ? VN[3] : VN[1], p0 = Math.min(vv(por[0]), vv(por[1])), UB = W + .75;
    b.slab(sx * UB, Z(am), 1.5, a1 - a0, 0, 0xd9cfbd, .22); b.solido(sx * (W + 1.5), Z(am), .07, (a1 - a0) / 2, 0, 1.1); for (const v of [a0, a1]) b.solido(sx * UB, Z(v), .75, .07, 0, v === a0 ? 2.6 : 1.1); bx(W - .1, 1.15, p0 + .7, .03, 2.25, 1.35, null, true); bx(W - .1, 1.15, p0 + 1.4, .07, 2.3, .06, 0xe9e9e4);
    bx(UB - .1, .45, a0 + .36, 1.1, .9, .58, 0xe9e0d0, true); bx(UB - .35, 1.6, a0 + .36, .6, 2.1, .58, 0xe9e0d0); bx(UB - .35, 1.15, a0 + .67, .46, .5, .02, 0x2b2320); bx(UB - .35, 1.02, a0 + .66, .5, .03, .03, inox); bx(UB + .22, .92, a0 + .37, .46, .04, .6, 0xb9b2a4);
    bx(UB + .28, .4, a1 - 2.5, .5, .06, .5, MADEIRA); for (const e of [-.55, .55]) { bx(UB + .1, .4, a1 - 2.5 + e, .46, .07, .46, 0xf1ede2); bx(UB + .1, .66, a1 - 2.5 + e * 1.35, .46, .5, .06, 0xf1ede2); }
    // ---- suíte, com a sacada da fachada, e o banheiro dela
    const L2 = 1.75, vq = VS + 1.25, uc = 2.98; bx(uc, .24, vq + .05, L2, .32, 2.05, ESC, true); bx(uc, .5, vq + .08, L2 - .05, .22, 2, 0xffffff); bx(uc, .59, vq + .4, L2 + .06, .1, 1.38, casa ? 0xcfc4b4 : E.tom); bx(uc, .66, vq + .85, L2 + .1, .06, .4, casa ? 0x1d2b4a : 0xe9e0d0); bx(uc, .85, VS + .12, 2.1, 1.2, .08, E.mad); for (const e of [-.43, .43]) bx(uc + e, .68, VS + .5, .62, .16, .36, 0xffffff);
    bx(uc + 1.12, .28, VS + .34, .4, .5, .4, E.mad); sh("sphere", uc + 1.12, .72, VS + .34, .22, .26, .22, 0xffe9b8); bx(US - .4, H / 2, F - .75, .6, H - .1, 1.2, casa ? 0xe2d3bb : E.mad, true);
    ponto(uc + 1.35, vq + .7, casa ? "Dormir em casa · salvar" : "Descansar até de manhã", () => { world.player.health = 100; d.setHours(casa ? 7 : 8); world.saveProfile(); world.notify(casa ? "Dormiu em casa. São 7 da manhã, com a Baía Norte na janela." : "São 8 da manhã.", 3); }, 1.1);
    const SV = dep + .75; b.slab(sx * 3.33, Z(SV), 3.9, 1.5, 0, 0xd9cfbd, .22); bx(3, 1.15, dep - .1, 1.35, 2.25, .03, null, true); bx(3.7, 1.15, dep - .1, .06, 2.3, .07, 0xe9e9e4); b.solido(sx * 3.33, Z(dep + 1.5), 2, .07, 0, 1.1); for (const u of [1.35, 5.3]) b.solido(sx * u, Z(SV), .07, .75, 0, 1.1); planta(1.75, SV + .3, .8, 0xa65c3c); bx(4.4, .42, SV + .2, .5, .07, .5, E.mad);
    /** Banheiro na faixa u .1–u1, com o boxe em v0 (dir 1) ou v1 (-1). */
    const banho = (u1, v0, v1, dir) => { const um = (.1 + u1) / 2, vd = dir > 0 ? v0 : v1; bx(um, .013, (v0 + v1) / 2, u1 - .1, .015, v1 - v0, 0xf0eee8); bx(um, 1.1, vd + dir * .85, u1 - .2, 1.9, .02, null); bx(um, 1.95, vd + dir * .16, .24, .03, .24, inox); };
    banho(1.66, 1.36, VS - .06, -1); bx(.3, .8, 1.75, .4, .06, .55, 0xc9b99c, true); sh("sphere", .3, .88, 1.75, .36, .14, .4, 0xffffff); bx(.13, 1.55, 1.75, .02, .8, .55, 0xc9dade);
    banho(1.78, VS + .06, F, 1); bx(.36, .24, VS + 1.45, .5, .4, .38, 0xfbfbf8, true); bx(.17, .62, VS + 1.45, .16, .4, .4, 0xfbfbf8); bx(.36, .8, VS + 2.4, .5, .06, .9, 0xc9b99c, true); sh("sphere", .36, .88, VS + 2.4, .36, .16, .5, 0xffffff); bx(.36, .5, VS + 2.4, .44, .5, .84, E.mad); bx(.13, 1.55, VS + 2.4, .02, .8, .8, 0xc9dade);
    // ---- quarto dois, na quina: cama, escritório e a janela do mar
    const q0 = VQ + 1.12; bx(7.9, .24, q0, 1.95, .3, 1.3, ESC, true); bx(7.92, .47, q0, 1.88, .2, 1.26, 0xffffff); bx(8.25, .55, q0, 1.25, .1, 1.32, E.tom); bx(6.86, .75, q0, .08, 1, 1.4, E.mad); bx(7.2, .64, q0, .34, .14, .9, 0xffffff); bx(6.85, .74, F - .4, 1.5, .05, .56, E.mad, true); bx(6.85, 1.03, F - .28, .6, .36, .04, PRETO); bx(6.85, .48, F - .95, .5, .1, .5, PRETO); bx(6.85, .85, F - 1.18, .48, .66, .08, PRETO); bx(6.85, .22, F - .95, .08, .42, .08, inox); bx(9.7, H / 2, VQ + .4, 1, H - .1, .6, casa ? 0xe2d3bb : E.mad, true); for (const v of [5.35, 7.15]) if (v < F - .1) for (let i = 0; i < 2; i++) bx(U - .1, 1.45, v + i * .1 - .05, .03, 2.1, .08, 0xe9e0d0);
    if (!casa) return;

    // ---------------- 1005: o que é nosso
    for (let i = 0; i < 3; i++) { const a = i * 2.094; bx(UB + .42 + Math.cos(a) * .16, .5, a1 - .8 + Math.sin(a) * .16, .03, 1, .03, ESC); } bx(UB + .5, 1.12, a1 - .8, .6, .1, .1, 0xd9b45a); planta(W + 1.2, a1 - 3.35, .7, 0xa65c3c);
    for (const y of [1.06, 1.72]) bx(4.55, y, .2, 1.3, .05, .26, E.mad); for (let i = 0; i < 9; i++) bx(4 + i * .13, 1.24, .18, .1, .3 - i % 3 * .04, .2, [0x1d2b4a, 0x8a3a34, 0xd9b45a, 0x4f7a5a, 0xf1ede2][i % 5]); planta(4.9, .22, .4, 0xf1f0ec, 1.72); sh("sphere", 4.2, 1.86, .22, .2, .24, .2, 0xc98f96);
    // as camas da Sol e da Luna, ao lado da porta da sacada
    const CS = [7, 3.98], CL = [6.95, .45]; for (const [[u, v], c, nome] of [[CS, 0xe9b94a, "SOL"], [CL, 0xaab8d9, "LUNA"]]) { sh("cylinder", u, .09, v, .66, .16, .66, c); sh("cylinder", u, .14, v, .46, .12, .46, 0xfaf6ec); letra(nome, u, .36, v < 2 ? .14 : VQ - .1, .4, .13, (v < 2) === (sz < 0) ? Math.PI : 0); }
    for (const [e, c] of [[0, 0xe9b94a], [.26, 0xaab8d9]]) { sh("cylinder", 5.05, .05, .3 + e, .2, .07, .2, c); sh("cylinder", 5.05, .075, .3 + e, .15, .03, .15, 0x8a5a34); }
    ponto(UB, am + .3, "Ver o mar da sacada", () => { world.player.health = 100; world.notify("A Baía Norte e a Ilha inteira na nossa sacada. Vida cheia.", 3.2); });
    familia(b, q => b.pos(sx * q[0], Z(q[1])), [7.5, 3.1], [9.3, 2.9], [8.9, 2.4], [7.4, 2.6]);
  }
  function shape_orquidea(sh, u, v) { sh("cylinder", u, .84, v, .2, .16, .2, 0xf4f2ec); for (let i = 0; i < 7; i++) sh("sphere", u + Math.sin(i * 2.1) * .1, 1 + i * .07, v + Math.cos(i * 1.7) * .09, .12, .1, .12, i % 2 ? 0xb0307a : 0xd05a9a); }

  // ---------------------------------------------------------------- a Deise, a Sol e a Luna
  let lar = null;
  function familia(b, em, daqui, ate, luna, sol) {
    const { world } = K, p = em(daqui);
    lar = { b, x: p.x, z: p.z, y: p.y, casa: { x: p.x, z: p.z }, volta: em(ate), yaw: YAW, t: 0, aceno: 0, oi: false, ator: null, bichos: [], sol: em(sol), luna: em(luna) };
    const FALAS = ["Oi, amor! Chegou cedo hoje.", "Vem ver o mar da sacada, tá lindo.", "A Sol dormiu no teu lugar do sofá de novo.", "A Luna ficou te esperando na porta.", "Bora pros Açores no fim de semana?", "Te amo! Cuidado lá na rua.", "Tem café fresquinho na cozinha."]; let i = 0;
    pontos.push({ get x() { return lar.x; }, get z() { return lar.z; }, y: p.y, range: 1.7, rise: .9, label: "Conversar com a Deise", use() { lar.aceno = 2.2; world.player.health = 100; world.notify("Deise: " + FALAS[i++ % FALAS.length] + " (vida cheia)", 3.6); } });
    for (const [nome, k] of [["Sol", 0], ["Luna", 1]]) pontos.push({ get x() { return lar.bichos[k]?.x ?? -1e6; }, get z() { return lar.bichos[k]?.z ?? -1e6; }, y: p.y, range: 1.1, rise: .9, label: "Fazer carinho na " + nome, use() { world.player.health = Math.min(100, world.player.health + 30); world.notify(nome === "Sol" ? "A Sol virou de barriga para cima. Vida +30." : "A Luna abanou o rabinho e pediu mais. Vida +30.", 2.8); } });
  }
  function vestir(ator) {        // mesma aparência da mansão dos Açores (mansao-acores.js)
    let ok = false;
    ator.root.traverse(n => {
      const m = n.material; if (!n.isMesh || !m || Array.isArray(m) || m.daDeise) return;
      const c = () => { const q = n.material = m.clone(); q.daDeise = true; return q; };
      if (/short01|hair/i.test(m.name) && !/eyebrow|eyelash/i.test(m.name)) { c().color.setRGB(2.4, 1.98, 1.25); ok = true; }
      else if (/^skin/i.test(m.name)) c().color.setHex(0xf6d9c8); else if (/^face/i.test(m.name)) { const q = c(); q.color.setRGB(2.9, 4.5, 6.1); q.emissiveMap = q.map; q.emissive.setRGB(.5, .78, 1.05); q.needsUpdate = true; }
      else if (/business fabric|dress/i.test(m.name)) { const q = c(); q.map = null; q.color.setHex(0xf8f5ef); q.roughness = .7; q.needsUpdate = true; }
    });
    if (ok) { if (!lar.pronta) { ator.root.scale.x *= .93; ator.root.scale.z *= .93; } lar.cabeca = ator.root.getObjectByName("head") ?? null; }
    return ok;
  }
  function cabelo() {
    const { Material, Mesh, Group } = K.world, esfera = K.world.sphere ?? K.world.box, loiro = new Material({ color: 0xf4e6bd, roughness: .5, metalness: .04 }), g = new Group(); g.visible = false; g.name = "Cabelo da Deise";
    for (const [x, y, z, a, b, c, r] of [[0, .06, -.025, .106, .1, .112, 0], [0, -.08, -.07, .104, .21, .05, .05], [0, -.33, -.095, .098, .16, .042, .14], [-.082, -.06, 0, .034, .15, .056, .02], [.082, -.06, 0, .034, .15, .056, .02], [-.1, -.27, .035, .034, .17, .045, -.12], [.1, -.27, .035, .034, .17, .045, -.12]]) { const m = new Mesh(esfera, loiro); m.position.set(x, y, z); m.scale.set(a, b, c); m.rotation.x = r; g.add(m); }
    lar.b.group.add(g); return g;
  }
  let olho = null;
  function vida(dt) {
    if (!lar || !lar.b.group.visible) return;
    const { world } = K, p = world.player.pos;
    if (!lar.ator) { lar.ator = world.makePerson(4241, { female: true, dress: true, hat: null, shirt: 0xf8f5ef }); lar.ator.root.name = "Deise"; lar.b.group.add(lar.ator.root); lar.cachos = cabelo(); olho = new world.Vector(); }
    if (!lar.bichos.length && window.MTAVida?.pets?.resident) for (const [raca, q] of [["Lulu da Pomerânia", lar.sol], ["Maltês", lar.luna]]) { const c = window.MTAVida.pets.resident(raca, q.x, lar.y, q.z, .5); if (c) lar.bichos.push(c); }
    if ((lar.revê = (lar.revê ?? 0) - dt) < 0) { lar.revê = .6; if (vestir(lar.ator)) lar.pronta = true; }      // o corpo definitivo chega depois do provisório
    for (const c of lar.bichos) if (c.y < lar.y - .4 || Math.hypot(c.x - c.hx, c.z - c.hz) > 1.4) { c.x = c.hx; c.z = c.hz; c.y = lar.y; }
    lar.t += dt; const perto = Math.hypot(p.x - lar.x, p.z - lar.z) < 4.5 && Math.abs(p.y - lar.y) < 1.5; let v = 0;
    if (perto && !lar.oi) { lar.oi = true; lar.aceno = 2.4; world.notify("Deise: oi, amor! A Sol e a Luna já sentiram teu cheiro no elevador.", 3.4); }
    const vira = a => { lar.yaw += (((a - lar.yaw + Math.PI) % 6.28319 + 6.28319) % 6.28319 - Math.PI) * Math.min(1, dt * 4); };
    if (perto) vira(Math.atan2(p.x - lar.x, p.z - lar.z));
    else { const f = .5 - .5 * Math.cos(lar.t * .22), x = lar.casa.x + (lar.volta.x - lar.casa.x) * f, z = lar.casa.z + (lar.volta.z - lar.casa.z) * f; v = Math.hypot(x - lar.x, z - lar.z) / Math.max(dt, .001); if (v > .06 && v < 3) vira(Math.atan2(x - lar.x, z - lar.z)); lar.x = x; lar.z = z; }
    lar.aceno = Math.max(0, lar.aceno - dt); const r = lar.ator.root; r.position.set(lar.x, lar.y, lar.z); r.rotation.set(0, lar.yaw, 0);
    lar.ator.pose(dt, { mode: lar.aceno > 0 ? "wave" : v > .06 ? "walk" : "idle", speed: lar.aceno > 0 ? 0 : Math.min(.6, v) });
    if (lar.cabeca) { r.updateMatrixWorld(true); lar.cabeca.getWorldPosition(olho); lar.cachos.visible = true; lar.cachos.position.copy(olho); lar.cachos.rotation.set(0, lar.yaw, 0); }
  }

  // ---------------------------------------------------------------- a vista do alto: mar limpo e o perfil da Ilha no horizonte
  let vista = null, claro = 0;
  /** Silhueta tirada do relevo do próprio mapa: o ponto mais alto visto em cada grau, em duas distâncias. */
  function horizonte() {
    const { Material, Mesh, Group } = K.world, T = d.T3, alt = window.MTAIlha.height, E = yDe(10) + 1.7, R = 2780, g = new Group(); g.name = "Horizonte da Ilha";
    for (const [d0, d1, cor] of [[6200, 15000, 0x8fa9bb], [2700, 6200, 0x6f8b98]]) {
      const pos = [], topo = []; for (let a = -40; a <= 200; a += .5) { const r = a * Math.PI / 180, sx = Math.sin(r), sz = -Math.cos(r); let m = -1; for (let s = d0; s < d1; s += 110) { const h = alt(C[0] + OX + sx * s, C[1] + sz * s); if (h > .5) m = Math.max(m, (h + (h < 45 ? 8 + Math.abs(Math.sin(a * 37.7 + s)) * 34 : 6) - E - s * s / 1.27e7) / s); } topo.push([sx * R, m > -1 ? Math.max(1, E + m * R) : 0, sz * R]); }
      for (let i = 1; i < topo.length; i++) { const p = topo[i - 1], q = topo[i]; if (!p[1] && !q[1]) continue; pos.push(p[0], -2, p[2], q[0], -2, q[2], q[0], q[1], q[2], p[0], -2, p[2], q[0], q[1], q[2], p[0], p[1], p[2]); }
      const f = new T.BufferGeometry(); f.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3)); const m = new Mesh(f, new T.BasicMaterial({ color: cor, fog: false, side: 2 })); m.userData.cor = cor; m.frustumCulled = false; m.castShadow = m.receiveShadow = false; g.add(m);
    }
    g.position.set(C[0] + OX, 0, C[1]); g.visible = false; d.scene.add(g); vista = g;
    const antes = d.scene.onBeforeRender, cena = d.scene; cena.onBeforeRender = function (...a) { antes?.apply(this, a); const f = cena.fog; if (claro > .01 && f?.far) { f.near *= 1 + 1.6 * claro; f.far *= 1 + .95 * claro; for (const m of vista.children) m.material.color.setHex(m.userData.cor).lerp(f.color, .3); } };
  }

  // ---------------------------------------------------------------- quadro a quadro
  /** Só o andar em que se está (e o de cima ou de baixo, já montados) fica desenhado. */
  function visiveis() { const p = d.player.pos, longe = Math.hypot(p.x - C[0] - OX, p.z - C[1]); b0.group.visible = longe < 140; for (const b of andares.values()) b.group.visible = longe < 40 && Math.abs(p.y - b.y0) < 2.2; }
  function povoar() {
    const i = gente.findIndex(g => g.b.group.visible); if (i < 0 || Math.hypot(d.player.pos.x - C[0] - OX, d.player.pos.z - C[1]) > 45) return;
    const [g] = gente.splice(i, 1), a = K.world.makePerson(g.seed, { prop: true, hat: null, ...g.o }), p = g.b.pos(g.lx, g.lz, g.level); a.root.position.set(p.x, p.y, p.z); a.root.rotation.y = YAW + g.giro; a.pose(.016, { mode: "idle", speed: 0 }); g.b.group.add(a.root);
  }
  let antes = 0, vez = 0, ax = 0, az = 0;
  setInterval(() => {
    d ??= window.__mtaDebug; const p = d?.player?.pos; if (!p || p.x < 1e4 || d.state === "title") return;
    const longe = Math.hypot(p.x - C[0] - OX, p.z - C[1]);
    if (!b0) { if (longe > 120 || !window.MTACidadeKit || !window.MTAIlha?.cercado(C[0] + OX, C[1]) || !d.world?.col) return; K = window.MTACidadeKit; col = d.world.col; terreo(); visiveis(); return; }
    if (longe > 260) { claro = 0; if (vista) vista.visible = false; if (b0.group.visible) visiveis(); return; }
    const agora = performance.now(), dt = Math.min(.1, (agora - antes) / 1000); antes = agora; if (d.state !== "play") return;
    if (++vez % 12 === 0) { visiveis(); povoar(); }
    const alto = longe < 30 && p.y > 48; if (alto && !vista) horizonte(); claro += ((alto ? 1 : 0) - claro) * Math.min(1, dt * 2); if (vista) vista.visible = claro > .3;
    vida(dt);
    // encostar na porta do elevador já chama, sem tecla
    const x = p.x - C[0] - OX, z = p.z - C[1], lx = x * S[0] + z * S[1], lz = -(x * V[0] + z * V[1]), indo = lz < az - .004; ax = lx; az = lz;
    if (agora > trava && indo && Math.abs(lx) < 1.6 && lz > 0 && lz < .62 && d.player.mode === "foot" && !painel?.open) { trava = agora + 2500; chamar(); }
  }, 33);

  { const cx = (lx, lz, hx, hz, y0, y1) => [C[0] + S[0] * lx - V[0] * lz, C[1] + S[1] * lx - V[1] * lz, hx, hz, Math.atan2(S[1], S[0]), y0, y1], t = mapa(50, 17);
    P.por({ nome: "Atlantis Residence", x: C[0], z: C[1], erguer, pontos: [[C[0], C[1], 15.5]], caixas: [[...t, 12, 10.5, Math.atan2(S[1], S[0]), 25, 78], cx(0, 0, .01, .01, TOPO + 60, TOPO + 60.1)] }); }
  return Object.freeze({ centro: C, est, andares, andar: w => andar(w), ir, pontos: () => { if (!b0 || !b0.group.visible) return []; const y = d.player.pos.y; return pontos.filter(q => Math.abs(q.y - y) < 2.4); }, get lar() { return lar; }, mapa });
})();
