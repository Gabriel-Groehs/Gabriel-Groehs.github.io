/* Vale dos Sinos GTA — Feevale Câmpus I, em Hamburgo Velho: o antigo Colégio São Jacó (1915), com as alas dos anos 1950, o pátio e o ginásio de cobertura curva.
   Contorno do mapa; brises, bloco antigo com alpendre, galerias, torre do elevador, quadras e quaresmeiras vêm das fotos do livro "Feevale 50 anos" (só como referência).
   São suposição: a cor do lado da avenida (as fotos dessa face são em preto e branco), os vãos dos fundos e o interior. Entra depois de vs-marcos-sul.js. */
window.VSCampus1 = (() => {
  "use strict";
  const M = window.MTAIlhaMarcos, OB = window.MTAIlhaMarcosDados?.obras ?? {}, X = M?.pecas?.vs, S = window.VSMarcosSul; if (!X || !S || !OB.campus1) return null;
  const { lin, C, LISO } = M.pecas, { ergue, aguasU, aguasV, aguas4, dizer, vao, serie } = X, { feito, cx, poe, grade, moita, mundo } = S.util, VIDRO = [8, 3], REBOCO = [8, 0], METAL = [12, 4], TELHA = [7, 0], GRAMA = [8, 0];
  const q = { ...OB.campus1, c: [1981.19, -903.88], n: [-.67115, -.74132], w: 57, d: 2, troca: [...OB.campus1.troca, ...OB.campus1g?.troca ?? []] }, A = 3.6, H = A * 4 + .3;
  feito("Feevale · Câmpus I", q, (L, w, d, k, o, y0) => {
    const br = lin(0xf1efe9), cr = lin(0xeadfcf), ro = lin(0xcfa79f), be = lin(0xd8c3ae), ma = lin(0xa98a78), T = lin(0x8d5a45), fc = lin(0xc4c2ba), es = lin(0x24282c), ve = lin(0x009139), fundo = y0 - 6;
    const solo = (u, v) => { const p = L.P(u, v); return k.solo(p[0], p[2]) - L.y; };
    /** Piso que acompanha o terreno. */
    const tapete = (u0, u1, v0, v1, cor, alto = .05, p = 4) => { const n = Math.max(1, Math.ceil((u1 - u0) / p)), m = Math.max(1, Math.ceil((v1 - v0) / p)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = u0 + (u1 - u0) * i / n, b = u0 + (u1 - u0) * (i + 1) / n, c = v0 + (v1 - v0) * j / m, e = v0 + (v1 - v0) * (j + 1) / m; for (const t of [[[a, c], [b, c], [b, e]], [[a, c], [b, e], [a, e]]]) L.o.face(t.map(([x, y]) => L.P(x, y, solo(x, y) + alto)), [0, 1, 0], cor, LISO, [[0, 0], [1, 0], [1, 1]]); } };
    const caixa = (u0, u1, v0, v1, h0, h1, cor) => L.bloco((u0 + u1) / 2, (v0 + v1) / 2, h0, u1 - u0, h1 - h0, v1 - v0, cor, REBOCO, 3);

    // ---------------- ala da avenida (e a cabeceira da ala dos fundos): grelha branca de brises
    const u0 = -42.6, u1 = 14.6, n = 33, p = (u1 - u0) / n;
    caixa(u0, u1, -14.4, -.55, fundo, H, cr); caixa(u0, -28.1, -20.2, -14.4, fundo, H, br); aguasU(L, u0, u1, -14.4, 0, H + .1, 2.3, T, TELHA, br, .5); L.bloco((u0 + u1) / 2, -7.2, H - .1, u1 - u0 + .5, .3, 15, br);
    for (let f = 0; f < 4; f++) { const h = f * A; L.placa(u0 + .3, u1 - .3, -.52, h + .95, h + 3.3, C.um, VIDRO); L.bloco((u0 + u1) / 2, -.28, h + .55, u1 - u0, .4, .56, br); L.bloco((u0 + u1) / 2, -.2, h + A - .3, u1 - u0, .3, .75, br); for (let j = 0; j < 4; j++) L.bloco((u0 + u1) / 2, -.12, h + 1.95 + j * .33, u1 - u0, .05, .46, br); }
    for (let i = 0; i <= n; i++) L.bloco(u0 + i * p, -.14, 0, .12, H - .1, .62, br); for (let i = 0; i <= n; i += 11) L.bloco(u0 + i * p, -.1, 0, .34, H, .8, br);
    for (const [v0, v1] of [[-14.4, -1]]) for (let f = 0; f < 4; f++) serie(5, v0 + .5, v1, v => vao(L, { l: -1, u: u0, v, h0: f * A + 1, w: 1.7, h: 1.5 }));
    // fundos, para o pátio: último piso branco com janelas em dupla, embaixo creme
    L.placa(-13.8, 14.4, -14.36, A * 3 - .1, H, br, LISO); L.bloco(0, -14.5, A * 3 - .15, 28.6, .2, .3, br); for (let f = 0; f < 4; f++) for (let i = 0; i < 6; i++) for (const s of [-.95, .95]) vao(L, { l: 2, u: -10.4 + i * 4.5 + s, v: -14.45, h0: f * A + 1, w: 1.6, h: 1.65 });
    // marquise da entrada e o nome
    const ue = u0 + p * 13; L.bloco(ue, 2, 3, 7.4, .3, 4.4, br); for (const s of [-3.1, 3.1]) L.bloco(ue + s, 3.8, Math.min(0, solo(ue + s, 3.8)) - .2, .3, 3.3 - Math.min(0, solo(ue + s, 3.8)), .3, br); L.placa(ue - 3, ue + 3, .32, 0, 2.95, es, LISO); L.placa(ue - 2.9, ue + 2.9, .34, .1, 2.85, C.um, VIDRO); L.placa(ue - 3.7, ue + 3.7, 4.22, 3, 3.3, ve, LISO);
    dizer(k, L, "FEEVALE · CÂMPUS I", ue, 4.26, 3.62, 6.4, .62, "#009139", "#ffffff"); dizer(k, L, "Escola de Aplicação", ue + 12, .5, A * 2 - .16, 5.4, .5, "#f1efe9", "#00793a");

    // ---------------- bloco antigo, de 1915: rosado, telhado de quatro águas com águas-furtadas e o alpendre em arco no segundo piso
    caixa(14.5, 35.5, -14.4, 0, fundo, H + .4, ro); caixa(20.5, 35.5, -.1, 5.2, fundo, H + .4, ro); aguas4(L, 14.5, 35.5, -14.4, 5.2, H + .4, 5, T, TELHA, .8);
    for (const [a, b, v] of [[20.4, 35.6, 5.24], [14.5, 20.5, .04]]) { for (const h of [.1, A * 2 - .2, H]) L.bloco((a + b) / 2, v, h, b - a, .26, .16, br); L.placa(a, b, v + .01, Math.min(-.2, solo(28, 6)), .1, ma, LISO); }
    for (const [u, v] of [[25, 1.6], [31, 1.6]]) { L.bloco(u, v, H + 1, 1.8, 1.7, 2.6, ro); aguasV(L, u - .9, u + .9, v - 1.3, v + 1.3, H + 2.7, .8, T, TELHA, ro, .25); vao(L, { u, v: v + 1.3, h0: H + 1.4, w: 1, h: .95 }); }
    for (let f = 0; f < 4; f++) { for (const u of [17.5]) vao(L, { u, v: 0, h0: f * A + 1, w: 1.3, h: 1.9, cor: br }); for (const u of f === 1 || f === 2 ? [28.4, 30.9, 33.4] : [22.6, 25, 28.4, 30.9, 33.4]) { vao(L, { u, v: 5.2, h0: f * A + .88, w: 1.6, h: 2.14, cor: br, cel: LISO, off: .03 }); vao(L, { u, v: 5.2, h0: f * A + 1, w: 1.25, h: 1.9, off: .06 }); } serie(5, -13.8, 4.8, v => { vao(L, { l: 1, u: 35.5, v, h0: f * A + .88, w: 1.6, h: 2.14, cor: br, cel: LISO, off: .03 }); vao(L, { l: 1, u: 35.5, v, h0: f * A + 1, w: 1.25, h: 1.9, off: .06 }); }); }
    { const c = 23.4, r = 1.35, s0 = A * 2, v = 6.5; caixa(c - 2, c + 2, 5.2, v, A - .4, A - .1, br); for (const s of [-1, 1]) { L.bloco(c + s * 1.75, v - .25, A - .1, .5, A + .2, .5, ro); L.bloco(c + s * 1.75, v - .25, s0 - .7, .66, .16, .66, br); } let a = [-r, s0 - .6]; for (let j = 1; j <= 10; j++) { const g = Math.PI * (1 - j / 10), b = [Math.cos(g) * r, s0 - .6 + Math.sin(g) * r]; L.o.face([L.P(c + a[0], v, a[1]), L.P(c + b[0], v, b[1]), L.P(c + b[0], v, s0 + 1.1), L.P(c + a[0], v, s0 + 1.1)], [L.n[0], 0, L.n[1]], ro, LISO); a = b; }
      for (const s of [-1, 1]) L.bloco(c + s * 1.68, v - .06, s0 - .6, .66, 1.7, .12, ro); aguasV(L, c - 2.2, c + 2.2, 5.1, v + .1, s0 + 1.1, 1.1, T, TELHA, ro, .3); grade(L, c - 1.6, c + 1.6, v - .1, 0, es); L.bloco(c, v - .12, A - .1, 3, .95, .16, br); L.placa(c - 1.1, c + 1.1, 5.26, A, A + 2.6, es, LISO); L.placa(c - 1, c + 1, 5.28, A + .1, A + 2.5, C.um, VIDRO); }

    // ---------------- alas dos fundos: último piso fechado e branco, galerias com guarda-corpo nos de baixo
    const ala = (a, b, v0, v1, l) => { // l = lado da galeria
      const g = 2.3, i0 = l > 0 ? a : a + g, i1 = l > 0 ? b - g : b, ug = l > 0 ? b : a, len = v1 - v0, m = Math.round(len / 4.1), par = l > 0 ? i1 : i0;
      caixa(i0, i1, v0, v1, fundo, A * 3, cr); caixa(a, b, v0, v1, A * 3 - .25, H, br); aguasV(L, a, b, v0, v1, H, 2.1, fc, METAL, br, .5); caixa(ug - (l > 0 ? g : 0), ug + (l > 0 ? 0 : g), v0, v1, fundo, .02, lin(0xb9b4aa));
      for (let f = 0; f < 3; f++) { const h = f * A; if (f) { L.bloco(ug - l * g / 2, (v0 + v1) / 2, h - .22, g, .24, len, br); for (let j = 0; j <= len / .16; j++) L.bloco(ug - l * .12, v0 + j * .16, h, .025, 1, .025, ma); for (const y of [.12, .98]) L.bloco(ug - l * .12, (v0 + v1) / 2, h + y, .06, .06, len, ma); } L.lado(l, par + l * .02, v0, v1, h, h + 1.15, ma, LISO); L.lado(l, par + l * .021, v0, v1, h + 1.15, h + A - .25, be, LISO);
        for (let j = 0; j < m; j++) { const v = v0 + (j + .5) * len / m; if (j % 2) { L.lado(l, par + l * .05, v - .55, v + .55, h, h + 2.3, br, LISO); L.lado(l, par + l * .06, v - .35, v + .35, h + 1.4, h + 2.1, C.um, VIDRO); } else vao(L, { l, u: par, v, h0: h + 1.1, w: 2.3, h: 1.5, off: .06 }); } }
      for (let j = 0; j <= m; j++) { const v = v0 + .15 + j * (len - .3) / m; L.bloco(ug - l * .16, v, Math.min(0, solo(ug, v)) - .4, .3, H + .4 - Math.min(0, solo(ug, v)), .3, br); }
      for (let j = 0; j < m; j++) { const v = v0 + (j + .5) * len / m; for (const s of [-.8, .8]) vao(L, { l, u: ug, v: v + s, h0: A * 3 + 1.1, w: 1.45, h: 1.35 }); for (let f = 0; f < 4; f++) vao(L, { l: -l, u: l > 0 ? a : b, v, h0: f * A + 1.1, w: 2.4, h: 1.5 }); }
      for (let f = 0; f < 4; f++) for (const s of [-1, 1]) vao(L, { l: 2, u: (i0 + i1) / 2 + s * 2.6, v: v0, h0: f * A + 1.1, w: 1.6, h: 1.4 });
    };
    ala(-28.1, -13.9, -43.5, -14.4, 1); ala(20.5, 35.2, -52.8, -14.4, 1);
    // torre do elevador no canto do pátio: branca em cima, vidro escuro embaixo
    caixa(-14, -10.4, -17.6, -14.3, fundo, H + 2.6, br); L.placa(-14, -10.4, -14.28, 0, .1, br, LISO); L.lado(1, -10.37, -17.5, -14.5, .1, A * 3, C.um, VIDRO); vao(L, { l: 2, u: -12.2, v: -17.6, h0: .1, w: 3.3, h: A * 3 - .2 });
    // escada aberta na ponta da galeria
    for (let f = 0; f < 3; f++) { const h = f * A, a = [-41.8, -36.6], g = (i, y) => L.P(-12.6 + (i ? 1.05 : 0), a[i], y); L.bloco(-12.6, -39.2, h + .001, .01, .01, .01, br); for (let s = 0; s < 10; s++) { L.bloco(-13.1, a[0] + (s + .5) * .52, h + s * A / 20, 1.15, .2, .54, br); L.bloco(-11.9, a[1] - (s + .5) * .52, h + A / 2 + s * A / 20, 1.15, .2, .54, br); } L.bloco(-12.5, a[1] + .6, h + A / 2 - .1, 2.4, .2, 1.3, br); L.bloco(-12.5, a[0] - .6, h + A - .22, 2.8, .2, 1.3, br); L.o.viga(L.P(-11.3, a[0], h + A + .75), L.P(-11.3, a[1], h + A / 2 + .75), .07, ma); L.o.viga(L.P(-12.45, a[0], h + .85), L.P(-12.45, a[1], h + A / 2 + .85), .07, ma); }
    for (const [u, v] of [[-11.2, -42.6], [-11.2, -35.7]]) L.bloco(u, v, Math.min(0, solo(u, v)) - .3, .3, H - 2, .3, br);

    // ---------------- ginásio de cobertura curva, salão de atos e o anexo do museu
    if (OB.campus1g) {
      const g0 = -28, g1 = -2.2, R = 14, hp = 7.6; caixa(g0, g1, -86.6, -47.5, fundo, hp, cr); let a = null; const cu = (g0 + g1) / 2, al = (g1 - g0) / 2 + .4, fl = 4.2; for (let j = 0; j <= R; j++) { const s = -1 + 2 * j / R, b = [cu + s * al, hp + fl * (1 - s * s)]; if (a) { const nx = -(b[1] - a[1]), ny = b[0] - a[0]; L.o.face([L.P(a[0], -87, a[1]), L.P(b[0], -87, b[1]), L.P(b[0], -47.1, b[1]), L.P(a[0], -47.1, a[1])], [L.t[0] * nx, ny, L.t[1] * nx], fc, METAL, [[0, 0], [1, 0], [1, 13], [0, 13]]); for (const [v, e] of [[-47.5, 1], [-86.6, -1]]) L.o.face([L.P(a[0], v, hp - .1), L.P(b[0], v, hp - .1), L.P(b[0], v, b[1] - .02), L.P(a[0], v, a[1] - .02)], [L.n[0] * e, 0, L.n[1] * e], cr, LISO); } a = b; }
      for (let j = 0; j < 9; j++) { const v = -84.5 + j * 4.35; for (const [l, u] of [[-1, g0], [1, g1]]) { L.bloco(u + l * .15, v - 2.1, 0, .4, hp, .5, br); if (l < 0 || v < -72.5) vao(L, { l, u, v, h0: 4.4, w: 3, h: 2.1 }); } } for (const u of [-22, -8]) { L.placa(u - 1.3, u + 1.3, -47.46, Math.max(0, solo(u, -47)), Math.max(0, solo(u, -47)) + 2.6, lin(0x3d5a78), LISO); }
      caixa(-2.1, 13.3, -72.1, -47.6, fundo, 9.4, br); aguasV(L, -2.1, 13.3, -72.1, -47.6, 9.4, 2.4, T, TELHA, br, .5); for (let j = 0; j < 5; j++) vao(L, { l: 1, u: 13.3, v: -69.6 + j * 4.9, h0: 3, w: 1.4, h: 4 }); L.bloco(5.6, -46.5, 3, 7, .25, 2.4, br); L.placa(3.4, 7.8, -47.56, Math.min(0, solo(5.6, -47)), 2.7, es, LISO); L.placa(3.5, 7.7, -47.54, Math.min(0, solo(5.6, -47)), 2.6, C.um, VIDRO); dizer(k, L, "SALÃO DE ATOS", 5.6, -45.27, 3.55, 4.6, .55, "#f1efe9", "#00793a");
      caixa(-2.2, 11.6, -85.7, -72.1, fundo, 6, cr); L.bloco(4.7, -78.9, 6, 14.2, .3, 14, br); for (let j = 0; j < 3; j++) vao(L, { l: 1, u: 11.6, v: -83 + j * 2.6, h0: 2, w: 1.7, h: 1.5 }); L.lado(1, 11.66, -76.4, -73.6, solo(12.5, -75), solo(12.5, -75) + 2.6, es, LISO);
    }

    // ---------------- pátio: calçada de tijolo, gramado, duas quadras verdes, pergolado e as quaresmeiras roxas
    const tij = lin(0xb9a996), gr = lin(0x76a84e), qd = lin(0x4c9a68); tapete(-13.9, 20.4, -46.4, -14.5, tij, .05); tapete(5, 19.6, -30, -16.5, gr, .08);
    for (const [a, b, c, e] of [[-9.5, 3.5, -44, -36], [6.5, 19.5, -44, -36]]) { tapete(a, b, c, e, qd, .09, 3); for (const [x0, x1, z0, z1] of [[a, b, c, c + .1], [a, b, e - .1, e], [a, a + .1, c, e], [b - .1, b, c, e], [(a + b) / 2 - .05, (a + b) / 2 + .05, c, e]]) tapete(x0, x1, z0, z1, C.branco, .11, 3); const m = (a + b) / 2, hs = solo(m, (c + e) / 2); for (const v of [c - .3, e + .3]) L.gomo(m, v, .05, hs - .4, .05, hs + 2.4, es, LISO, 8); for (let i = 0; i <= 5; i++) L.o.viga(L.P(m, c - .3, hs + 1.45 + i * .18), L.P(m, e + .3, hs + 1.45 + i * .18), i === 5 ? .06 : .018, i === 5 ? C.branco : es); }
    { const h = solo(-4, -28); for (const u of [-7, -4, -1]) for (const v of [-30, -26.4]) L.bloco(u, v, h - .3, .16, 2.9, .16, lin(0x4a3a2e)); for (const v of [-30, -26.4]) L.bloco(-4, v, h + 2.55, 7, .18, .12, lin(0x4a3a2e)); for (let i = 0; i < 12; i++) L.bloco(-7.2 + i * .58, -28.2, h + 2.72, .07, .12, 4.6, lin(0x5a4636)); for (let i = 0; i < 9; i++) moita(L, -7 + i * .75, -26.4 - (i % 3) * 1.6, .34, i); for (const [u, c] of [[-5.6, 0x3d7fc4], [-2.6, 0xe9b92f]]) { L.bloco(u, -28.2, h + .1, 1.7, .08, .5, lin(c)); L.bloco(u, -28.45, h + .5, 1.7, .4, .06, lin(c)); for (const s of [-.7, .7]) L.bloco(u + s, -28.2, h - .2, .08, .35, .45, es); } }
    const arvore = (u, v, r, cor, i) => { const h = solo(u, v), c = lin(cor); L.gomo(u, v, .2, h - .3, .13, h + 2.2, lin(0x5a463a), LISO, 8); for (let j = 0; j < 12; j++) { const a = j * 2.4 + i, e = j ? r * (.42 + (j % 3) * .16) : 0, x = u + Math.cos(a) * e, z = v + Math.sin(a) * e, y = h + 2.6 + (j ? (j % 4) * r * .2 : r * .5), s = r * (j ? .42 : .55), t = c.map(m => m * (.82 + (j % 4) * .12)); L.gomo(x, z, s * .5, y - s * .6, s, y, t.map(m => m * .7), LISO, 7); L.gomo(x, z, s, y, s * .55, y + s * .62, t, LISO, 7); L.gomo(x, z, s * .55, y + s * .62, .04, y + s * .86, t.map(m => m * 1.15), LISO, 7); } };
    arvore(16, -24, 2.7, 0xa06ae0, 0); arvore(9, -20.5, 1.9, 0xb07ae8, 1); arvore(12.5, -29, 2.1, 0x5f9a48, 2); arvore(2.5, -21, 2.2, 0x6aa850, 3); arvore(-9, -22, 1.6, 0xb07ae8, 4); for (let i = 0; i < 9; i++) moita(L, 5.6 + i * 1.6, -30.8, .3, i);

    // ---------------- muro da avenida: pilares brancos e grade
    for (let i = 0; i < 26; i++) { const u = -42 + i * 3, v = 8.2, h = solo(u, v), livre = Math.abs(u + 1.5 - ue) < 3.2; L.bloco(u, v, h - .4, .42, 2.5, .42, br); L.bloco(u, v, h + 2.1, .58, .12, .58, br); if (i < 25 && !livre) { const g = Math.min(h, solo(u + 3, v)); L.bloco(u + 1.5, v, g - .5, 2.6, 1, .2, br); for (let j = 1; j < 16; j++) L.bloco(u + .2 + j * .163, v, g + .5, .025, 1.35, .025, es); L.bloco(u + 1.5, v, g + 1.8, 2.6, .05, .05, es); if (i % 2) moita(L, u + 1.5, v - 1.2, .4, i); } }
  }, [cx(q, -42.6, 14.6, -14.4, 0), cx(q, 14.5, 35.5, -14.4, 0), cx(q, 20.5, 35.5, 0, 5.2), cx(q, -42.8, -28, -20.2, -14.4), cx(q, -28.1, -16.3, -43.5, -14.4), cx(q, 20.5, 32.9, -52.8, -14.4), cx(q, -14, -10.4, -17.6, -14.3), cx(q, -28.2, -2.1, -86.6, -47.5), cx(q, -2.1, 13.3, -72.1, -47.6), cx(q, -2.2, 11.6, -85.7, -72.1), cx(q, -13.8, -11.2, -42.5, -36), cx(q, -42.2, -26.5, 8.1, 8.3), cx(q, -14.8, 33, 8.1, 8.3)], { solto: true, piso: "rua", alto: -.36 });
  const ue = -42.6 + 57.2 / 33 * 13;
  poe("Feevale · Câmpus I · Escola de Aplicação", "escola", q, ue, .38, 5, 2.9); S.portas[S.portas.length - 1].planta = "campus1";
  if (OB.campus1g) poe("Salão de Atos · Câmpus I", "cultura", q, 5.6, -47.4, 3.6, 2.7);
  { const p = mundo(q, 11.74, -75); S.portas.push({ nome: "Museu Nacional do Calçado", cat: "cultura", x: p[0], z: p[1], nx: q.n[1], nz: -q.n[0], w: 2.4, alt: 2.6 }); }
  M.limpos.push([...mundo(q, 3, -30), 17], [...mundo(q, ue, 4), 6]);
  return Object.freeze({ q });
})();
