/* Vale dos Sinos GTA — condomínio da Rua Cinco de Abril, 200 (Rio Branco, Novo Hamburgo), refeito a partir de fotografias da
   fachada, do corredor e da portaria publicadas em anúncio de imóvel e da vista aérea (consultadas em dezembro de 2026).
   Oito garagens de madeira na frente, dois blocos paralelos de quatro pisos, sacadas em ponte no meio e o corredor de pedra
   por onde se anda até o fundo. As fotos não vão no jogo. Entra depois de vs-modelos.js. */
(() => {
  "use strict";
  const D = window.MTAIlhaMarcosDados, M = window.MTAIlhaMarcos, q = D?.obras?.abril200, X = M?.pecas?.vs;
  if (!q || !X) return;
  const { lin, C, LISO } = M.pecas, { ergue, novo, aguasV, aguasU, dizer } = X;
  const TABUA = [12, 6], GRES = [12, 5], FOLHA = [12, 7], METAL = [12, 4], TIJOLO = [12, 0], VIDRO = [8, 3], PORTA = [11, 7], REBOCO = [8, 0];
  const PISO = 2.75, TETO = PISO * 4, W2 = 9.5, VAO = 2, REC = 9.3;       // metros: pé-direito, topo das paredes, meia-largura, meio corredor, recuo dos blocos
  const cor = { frente: lin(0xdccfb4), friso: lin(0xb3a487), marquise: lin(0xd9c3a2), pilar: lin(0xc0a685), reboco: lin(0xc6ab8d), liso: lin(0xb08f6b), base: lin(0x8f7458), junta: lin(0x4d4033), folha: lin(0xefe9df), escuro: lin(0x1c1f22),
    grade: lin(0xe8dfcd), laje: lin(0x9c8c76), gres: [1, 1, 1], telha: lin(0x8d8579), madeira: lin(0x7a3c1c), verde: lin(0x3f7a35), verde2: lin(0x5b9a45), vaso: lin(0xa98f73) };
  const sorte = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

  /** Folhagem em vaso: palmeirinha (longa) ou folha larga. */
  function planta(L, u, v, e, larga = 0) {
    L.gomo(u, v, .2 * e, 0, .27 * e, .42 * e, cor.vaso, LISO, 10);
    for (let i = 0; i < 11; i++) {
      const g = i * 2.4, c = Math.cos(g), s = Math.sin(g), r = e * (.55 + sorte(i, u) * .35), h = e * (.95 + sorte(i, v) * .5), w = e * (larga ? .13 : .1), P = (a, b, y) => L.P(u + c * a - s * b, v + s * a + c * b, y), k = i & 1 ? cor.verde : cor.verde2;
      for (const f of [1, -1]) { L.o.face([P(.04, -.02, .4 * e), P(.04, .02, .4 * e), P(r * .55, w, h), P(r * .55, -w, h)], [0, f, 0], k, LISO); L.o.face([P(r * .55, -w, h), P(r * .55, w, h), P(r, .01, h * .72), P(r, -.01, h * .72)], [0, f, 0], k, LISO); }
    }
  }
  /** Janela de quatro (ou duas) folhas de veneziana creme numa parede lateral em u; l = para onde olha. */
  function janela(L, u, l, v, h, w, n, sd) {
    const x = u + l * .02, abre = sorte(sd, 3) < .34, dw = w / n, lado = (a, b, y0, y1, c, cel, off) => L.lado(l, x + l * off, a, b, y0, y1, c, cel);
    lado(v - w / 2, v + w / 2, h, h + 1.32, abre ? cor.escuro : cor.folha, abre ? VIDRO : LISO, 0);
    for (let i = 0; i < n; i++) {
      const a = v - w / 2 + i * dw;
      if (!abre || n > 2 && i > 0 && i < n - 1 && sorte(sd, i) < .5) { lado(a + .015, a + dw - .015, h, h + 1.32, cor.folha, FOLHA, .03); continue; }
      if (i > 0 && i < n - 1) continue;
      const e = i ? v + w / 2 : v - w / 2; // folha aberta, em pé contra a parede
      for (const f of [1, -1]) L.o.face([L.P(x, e, h), L.P(x + l * dw, e + (i ? .1 : -.1), h), L.P(x + l * dw, e + (i ? .1 : -.1), h + 1.32), L.P(x, e, h + 1.32)], [L.n[0] * f, 0, L.n[1] * f], cor.folha, FOLHA);
    }
    L.bloco(x + l * .05, v, h - .08, .16, .08, w + .16, cor.reboco);
  }
  const ar = (L, u, l, v, h) => { L.bloco(u + l * .24, v, h, .3, .56, .8, lin(0xe6e4dc)); L.lado(l, u + l * .4, v - .34, v + .16, h + .06, h + .5, lin(0x55595a), [10, 3]); for (const s of [-.3, .3]) L.bloco(u + l * .2, v + s, h - .07, .4, .06, .05, C.escuro); };

  /** Parede comprida de um bloco: painéis de reboco grosso, vãos lisos com venezianas e a porta de cada escada. */
  function parede(L, u, l, v0, v1, dentro) {
    const TR = [[1.2, 0], [2, 4], [1.5, 0], [1.6, 2], [2.7, 9], [1.6, 2], [1.5, 0], [2, 4], [1.2, 0]], total = 15.3, seg = (v1 - v0) / 3, e = seg / total;
    L.lado(l, u, v0, v1, .34, TETO + .6, cor.liso, REBOCO);
    L.bloco(u, (v0 + v1) / 2, 0, .14, .36, v1 - v0, cor.base);
    for (let b = 0; b < 3; b++) {
      let v = v1 - b * seg;
      TR.forEach(([a, tipo], i) => {
        const w = a * e, m = v - w / 2; v -= w;
        if (!tipo) L.bloco(u + l * .05, m, .36, .12, TETO + .24, w, cor.reboco, REBOCO, 3);
        else if (tipo < 9) for (let p = 0; p < 4; p++) {
          const sd = b * 100 + i * 10 + p + (u + 20) * 7 + (dentro ? 0 : 500); janela(L, u, l, m, p * PISO + .95, w * .92, tipo, sd);
          if (sorte(sd, 7) < (dentro ? .42 : .2)) ar(L, u + l * .1, l, m + (tipo === 4 ? -1.35 : 1.3) * e, p * PISO + 1.5 + sorte(sd, 9) * .5);
        } else {
          for (let p = 1; p < 4; p++) { L.lado(l, u + l * .03, m - .55, m + .55, p * PISO - .5, p * PISO + .7, lin(0xb9c4c2), VIDRO); for (const s of [-.6, .6]) L.bloco(u + l * .04, m + s, p * PISO - .55, .1, 1.3, .1, cor.reboco); }
          if (dentro) { // porta de madeira sob o toldo em arco
            L.lado(l, u + l * .04, m - .6, m + .6, .02, 2.2, cor.madeira, PORTA); for (const s of [-.68, .68]) L.bloco(u + l * .06, m + s, 0, .16, 2.3, .14, cor.reboco); L.bloco(u + l * .06, m, 2.2, .16, .14, 1.5, cor.reboco);
            const r = .85, B = lin(0x7d5f45), Q = (g, a) => L.P(u + l * a, m + Math.cos(g) * r, 2.3 + Math.sin(g) * r * .8);
            for (let j = 0; j < 8; j++) { const g = j * Math.PI / 8, h = g + Math.PI / 8; for (const f of [1, -1]) L.o.face([Q(g, .08), Q(g, .85), Q(h, .85), Q(h, .08)], [L.n[0] * Math.cos(g + .2) * f, Math.sin(g + .2) * f, L.n[1] * Math.cos(g + .2) * f], B, METAL, [[0, 0], [1, 0], [1, .3], [0, .3]]); L.o.viga(Q(g, .85), Q(h, .85), .05, C.escuro); }
          }
        }
      });
      if (b) { L.bloco(u + l * .09, v1 - b * seg, 0, .1, TETO + .6, .1, cor.friso); } // tubo de queda na emenda dos blocos
    }
    for (let p = 1; p < 4; p++) L.bloco(u + l * .08, (v0 + v1) / 2, p * PISO - .03, .08, .06, v1 - v0, cor.junta);
    L.bloco(u + l * .03, (v0 + v1) / 2, TETO + .55, .2, .5, v1 - v0, cor.friso);
  }

  /** Poltrona da portaria: estofado claro e armação de madeira. */
  function poltrona(L, u, v, g) {
    const c = Math.cos(g), s = Math.sin(g), P = (a, b, h) => L.P(u + c * a - s * b, v + s * a + c * b, h), md = lin(0xa8683a), est = lin(0xe9e2da);
    for (const l of [-.36, .36]) { L.o.viga(P(l, .34, 0), P(l, .3, .62), .05, md); L.o.viga(P(l, -.36, 0), P(l, -.3, .62), .05, md); L.o.viga(P(l, .36, .62), P(l, -.36, .62), .06, md); L.o.viga(P(l, .32, .3), P(l, -.34, .26), .05, md); }
    L.o.viga(P(0, .32, .38), P(0, -.3, .34), .64, est, .16); L.o.viga(P(0, -.3, .36), P(0, -.42, .88), .64, est, .14);
  }

  function predio(L, w, d, k) {
    const F = d / 2, T = F - REC, B = -F, W = w / 2, HG = 2.36, HM = 3.36;
    // ---- garagens: oito portões de madeira, pilares e a testeira comprida
    const PORTOES = [[-12.2, -9.8, 0x54290f], [-9.4, -6.95, 0x56351a], [-6.46, -4.4, 0x552612], [-3.95, -1.7, 0x7b3617], [3.35, 5.5, 0x7c3d1c], [5.78, 7.85, 0x2b1d1a], [8.15, 10.2, 0x6b3c20], [10.5, 12.6, 0x573319]];
    for (const [a, b, c] of PORTOES) {
      const m = (a + b) / 2; L.placa(a, b, F - .62, .03, HG - .12, lin(c), TABUA); L.bloco(m, F - .6, HG - .14, b - a, .16, .1, cor.pilar); for (const u of [a, b]) L.bloco(u, F - .58, 0, .1, HG, .14, lin(c).map(q => q * .75));
      L.placa(m - .13, m + .13, F - .56, 1.55, 1.95, C.branco, LISO); L.placa(m - .09, m + .09, F - .555, 1.7, 1.9, lin(0xc8362f), LISO); L.bloco(m + .5, F - .57, .95, .12, .05, .05, C.escuro);
    }
    const P0 = [-W, ...PORTOES.flatMap(p => [p[0], p[1]]), W]; for (let i = 0; i < P0.length; i += 2) if (i !== 8) L.bloco((P0[i] + P0[i + 1]) / 2, F - .5, 0, P0[i + 1] - P0[i], HG, .5, cor.pilar, REBOCO, 3);
    for (const u of [-1.5, 3.2]) L.bloco(u, F - .5, 0, .32, HG, .5, cor.pilar, REBOCO, 3);
    L.bloco(-7.5, (F - .66 + T) / 2, 0, 11.7, HG, F - .66 - T, cor.pilar, REBOCO, 3); L.bloco(8.25, F - 2.9, 0, 9.9, HG, 4.5, cor.pilar, REBOCO, 3); L.bloco(10.05, (F - 5.15 + T) / 2, 0, 6.7, HG, F - 5.15 - T, cor.pilar, REBOCO, 3);
    L.bloco(0, (F + .55 + T) / 2, HG, w + .1, HM - HG, F + .55 - T, cor.marquise); L.bloco(0, F + .2, HM, w + .2, .07, .8, cor.friso); for (let i = 1; i < 6; i++) L.placa(-W, W, F + .556, HG + i * .165 - .008, HG + i * .165 + .008, cor.friso, LISO);
    for (const u of [-3.1, 4.65]) { L.bloco(u, F + .3, HM - .2, .3, .22, .05, lin(0xb5784f)); L.o.viga(L.P(u, F + .4, HM + .05), L.P(u + .3, F + .8, HM + .22), .06, C.escuro); L.bloco(u + .32, F + .85, HM + .16, .34, .12, .26, C.cinza); }
    L.gomo(1, F + .6, .07, HM - .42, .07, HM - .3, C.branco, LISO, 8);
    // ---- entrada: portão aberto do corredor, parede clara com a janela gradeada e a porta de madeira da portaria
    const br = lin(0xefe7da), u0 = .3, u1 = 3.05, vp = F - 1.6;
    L.bloco(1.18, vp, 0, 1.75, HG, .14, br); L.placa(.72, 1.72, vp + .09, .95, 1.95, cor.escuro, VIDRO); for (let i = 0; i <= 6; i++) L.bloco(.72 + i / 6, vp + .12, .9, .03, 1.1, .03, C.branco); for (const h of [.95, 1.45, 1.95]) L.bloco(1.22, vp + .12, h, 1.04, .03, .03, C.branco);
    L.bloco(3.02, vp, 0, .12, HG, .14, br); L.bloco(2.5, vp, 2.14, 1, HG - 2.14, .14, br); // vão da porta da portaria
    const folha = (u, v, h, a, b) => { for (const f of [1, -1]) L.o.face([L.P(u, v, 0.03), L.P(u + a, v + b, .03), L.P(u + a, v + b, h), L.P(u, v, h)], [L.n[0] * f + L.t[0] * f * .3, 0, L.n[1] * f + L.t[1] * f * .3], cor.madeira, TABUA, [[0, 0], [0, .5], [1, .5], [1, 0]]); };
    folha(2.96, vp - .08, 2.12, -.12, -.9); folha(-1.22, F - .8, 2.2, .06, -1.1);
    planta(L, 1.35, F - .95, .95, 1); dizer(k, L, "200", 1.95, F - .245 - 1.27, 2.1, .34, .18, "#3a2a1c", "#f4ead6");
    // ---- corredor: laje de grés da calçada ao fundo
    const chao = (a, b, v0, v1, h = .03) => L.o.face([L.P(a, v0, h), L.P(b, v0, h), L.P(b, v1, h), L.P(a, v1, h)], [0, 1, 0], cor.gres, GRES, [[a / 2.6, v0 / 2.6], [b / 2.6, v0 / 2.6], [b / 2.6, v1 / 2.6], [a / 2.6, v1 / 2.6]]);
    chao(-1.34, 3.2, vp, F + .6); chao(-1.34, .24, T, vp); chao(-VAO, VAO, B, T);
    // ---- portaria
    const teto = lin(0xb0662c), ripa = lin(0x5a3f2d), clara = lin(0xf0ebe0);
    L.o.face([L.P(.36, T + .1, .02), L.P(6.65, T + .1, .02), L.P(6.65, vp, .02), L.P(.36, vp, .02)], [0, 1, 0], lin(0x6f625a), [9, 7], [[0, 0], [8, 0], [8, 9], [0, 9]]);
    L.o.face([L.P(.36, T + .1, HG - .06), L.P(6.65, T + .1, HG - .06), L.P(6.65, vp, HG - .06), L.P(.36, vp, HG - .06)], [0, -1, 0], teto, TABUA, [[0, 0], [0, 1], [2, 1], [2, 0]]);
    L.bloco(.3, (vp + T + 2.2) / 2, 0, .12, HG, vp - T - 2.2, clara); L.bloco(.3, T + .4, 0, .12, HG, .8, clara); L.bloco(.3, T + 1.5, 2.14, .12, HG - 2.14, 1.4, clara); // passagem para o corredor
    L.bloco(3.5, T + .06, 0, 6.4, HG, .12, clara);
    L.o.face([L.P(.4, T + .14, 0), L.P(3.4, T + .14, 0), L.P(3.4, T + .14, HG - .06), L.P(.4, T + .14, HG - .06)], [L.n[0], 0, L.n[1]], ripa, TABUA, [[0, 0], [4, 0], [4, 1], [0, 1]]);
    L.o.face([L.P(3.4, T + .14, 0), L.P(6.65, T + .14, 0), L.P(6.65, T + .14, HG - .06), L.P(3.4, T + .14, HG - .06)], [L.n[0], 0, L.n[1]], lin(0xd07a34), TIJOLO, [[0, 0], [2.4, 0], [2.4, 1.7], [0, 1.7]]);
    L.lado(-1, 6.66, T + .12, F - 5.2, 0, HG - .06, clara, REBOCO); L.placa(3.2, 6.65, F - 5.17, 0, HG - .06, clara, REBOCO); L.o.face([L.P(3.2, F - 5.2, 0), L.P(6.65, F - 5.2, 0), L.P(6.65, F - 5.2, HG - .06), L.P(3.2, F - 5.2, HG - .06)], [-L.n[0], 0, -L.n[1]], clara, REBOCO); L.lado(-1, 3.12, F - 5.2, vp, 0, HG - .06, clara, REBOCO);
    L.bloco(1.9, T + .2, 1.25, 1.15, .66, .06, C.escuro); L.placa(1.36, 2.44, T + .24, 1.29, 1.87, lin(0x4f9ae0), VIDRO);
    for (let i = 0; i < 4; i++) { const u = 3.95 + i * .55; L.bloco(u, T + .2, 1.5, .09, .18, .09, C.escuro); for (const [a, b] of [[1.68, 2.05], [1.5, 1.12]]) L.o.face([L.P(u - .04, T + .16, a), L.P(u + .04, T + .16, a), L.P(u + .2, T + .16, b), L.P(u - .2, T + .16, b)], [L.n[0], 0, L.n[1]], lin(0xffd98a), LISO); }
    for (const [v, c1, c2] of [[T + 1.4, 0xe0a94a, 0x3f8f9c], [T + 2.7, 0x4d9aa8, 0xd98a3c]]) { L.bloco(6.6, v, .95, .05, 1.1, .9, C.escuro); L.lado(-1, 6.56, v - .4, v + .4, 1, 2, lin(c1), LISO); L.lado(-1, 6.555, v - .2, v + .38, 1.2, 1.75, lin(c2), VIDRO); }
    L.o.face([L.P(1.2, T + .6, .035), L.P(5.4, T + .6, .035), L.P(5.4, T + 3.4, .035), L.P(1.2, T + 3.4, .035)], [0, 1, 0], lin(0xcfc8bb), METAL, [[0, 0], [5, 0], [5, 1], [0, 1]]);
    poltrona(L, 2, T + 1.1, 0); poltrona(L, 4, T + 1, .25); poltrona(L, 5.4, T + 2.3, 1.7); poltrona(L, 3.4, T + 3.1, Math.PI);
    L.gomo(3, T + .8, .22, .5, .22, .54, C.escuro, LISO, 12); L.gomo(3, T + .8, .03, .03, .03, .5, C.escuro, LISO, 6); planta(L, 6.1, T + .75, 1.25, 1);
    // ---- os dois blocos
    for (const s of [-1, 1]) {
      const a = s * VAO, b = s * W2, m = (a + b) / 2, lw = W2 - VAO, vm = (T + B) / 2;
      L.placa(Math.min(a, b), Math.max(a, b), T, 0, TETO, cor.frente, LISO); L.o.face([L.P(a, B, 0), L.P(b, B, 0), L.P(b, B, TETO + 1), L.P(a, B, TETO + 1)], [-L.n[0], 0, -L.n[1]], cor.frente, REBOCO, [[0, 0], [2.5, 0], [2.5, 4], [0, 4]]);
      for (const h of [PISO * 2, PISO * 3]) L.bloco(m, T + .01, h - .035, lw, .07, .04, cor.junta);
      L.bloco(m, T - .1, TETO, lw + .06, 1, .32, cor.friso); L.bloco(m, T, TETO - .06, lw + .06, .08, .1, cor.junta); L.bloco(m, T - .08, TETO + 1, lw + .16, .07, .44, cor.laje);
      parede(L, a, -s, B, T, true); parede(L, b, s, B, T, false);
      for (const [v, e] of [[B + .15, .3]]) L.bloco(m, v, TETO, lw, 1, e, cor.friso);
      aguasV(L, Math.min(a, b) + .05, Math.max(a, b) - .05, B + .3, T - .25, TETO + .62, .75, cor.telha, METAL, null, .0, 3.4);
      const seg = (T - B) / 3; for (const i of [1, 2]) { L.bloco(b + s * .5, T - i * seg, 0, 1.4, TETO + 1.9, 2.6, cor.reboco, REBOCO, 3); L.bloco(b + s * .5, T - i * seg, TETO + 1.9, 1.7, .12, 2.9, C.branco); L.bloco(m, T - i * seg, TETO + .6, lw, .5, .25, cor.friso); }
    }
    L.gomo(-W2 + .3, T - .5, .12, TETO + 1, .12, TETO + 1.5, C.cinza, LISO, 10); L.gomo(-W2 + .3, T - .5, .22, TETO + 1.5, .2, TETO + 1.62, C.cinza, LISO, 10);
    // ---- sacadas em ponte: lajes entre os blocos, guarda-corpos de três réguas e o pilar do meio
    const SW = 4.8, SP = 1.3, tras = 3.1;
    for (const p of [1, 2, 3, 4]) {
      const h = p * PISO + (p === 4 ? .12 : 0), e = p === 4 ? .3 : .34;
      L.bloco(0, T - tras / 2, h - e, 2 * VAO, e, tras, cor.laje); L.bloco(0, T + SP / 2, h - e, 2 * SW, e, SP, p === 4 ? cor.friso : cor.laje);
      if (p === 4) { L.bloco(0, T + SP / 2, h, 2 * SW, .5, SP, cor.friso); L.bloco(0, T - tras / 2, h, 2 * VAO, .5, tras, cor.friso); continue; }
      for (const [y, a] of [[.02, .2], [.42, .11], [.8, .13]]) { L.bloco(0, T + SP - .05, h + y, 2 * SW, a, .09, cor.grade); for (const s of [-1, 1]) L.bloco(s * (SW - .05), T + SP / 2, h + y, .09, a, SP, cor.grade); L.bloco(0, T - tras + .05, h + y, 2 * VAO, a, .09, cor.grade); }
      for (const u of [-SW + .06, -3.1, -1.6, 1.6, 3.1, SW - .06]) L.bloco(u, T + SP - .05, h, .09, .92, .1, cor.grade);
      for (const s of [-1, 1]) L.placa(s > 0 ? VAO + .3 : -VAO - 1.2, s > 0 ? VAO + 1.2 : -VAO - .3, T + .03, h, h + 2.1, cor.liso, PORTA);
      for (let i = 0; i < 4; i++) if (sorte(p, i + 11) < .7) { const u = [-4.4, -3.4, 3.7, 4.4][i], c = L.P(u, T + SP - .35, h); void c; const Q = { ...L, P: (a, b, y = 0) => L.P(a, b, y + h), gomo: (a, b, r0, h0, r1, h1, ...z) => L.gomo(a, b, r0, h0 + h, r1, h1 + h, ...z) }; planta(Q, u, T + SP - .4, .6); }
    }
    L.bloco(0, T + SP - .1, HM, .26, TETO - HM, .26, cor.frente);
    // ---- coisas do corredor: vasos, gaiola do gás, ralo e o muro do fundo
    for (const [u, v, e] of [[-1.45, T - 3.6, 1.15], [-1.5, T - 8.2, .9], [1.55, T - 9.4, .95], [-1.55, T - 12.6, .8], [1.5, T - 17, 1], [-1.5, T - 21, .9], [1.55, T - 24.5, .8], [-1.5, T - 30, 1], [1.5, T - 33, .9], [-1.5, T - 38, .8]]) planta(L, u, v, e);
    { const g = lin(0x8a5b49), v = T - 5.6; L.bloco(-1.5, v, .03, .8, .18, 1.5, g); for (let i = 0; i <= 7; i++) for (const u of [-1.9, -1.1]) L.bloco(u, v - .72 + i * .206, .2, .025, .75, .025, g); for (let i = 1; i < 4; i++) for (const s of [-.74, .74]) L.bloco(-1.9 + i * .2, v + s, .2, .025, .75, .025, g); L.bloco(-1.5, v, .94, .84, .04, 1.54, g); L.gomo(-1.5, v + .2, .13, .2, .13, .75, lin(0x3b6fa8), LISO, 10); }
    L.o.face([L.P(1, T - 1.6, .045), L.P(1.45, T - 1.6, .045), L.P(1.45, T - 1.15, .045), L.P(1, T - 1.15, .045)], [0, 1, 0], lin(0x9aa39c), [10, 3]);
    L.bloco(0, B + .15, 0, 2 * VAO, 2.5, .25, lin(0xcfae7e), TIJOLO, 2.4); for (const u of [-1.2, 0, 1.2]) planta(L, u, B + .8, 1.1, 1);
    // caçamba bege da calçada
    L.bloco(5.8, F + 1.7, .12, 2, .92, .8, cor.pilar); for (const [a, b] of [[-.85, -.3], [.85, -.3], [-.85, .3], [.85, .3]]) L.gomo(5.8 + a, F + 1.7 + b, .07, 0, .07, .13, C.escuro, LISO, 6);

    // ---- vizinho da esquerda: sobrado branco de faixa azul, com o galpão de tijolo atrás
    { const a = -W - 10.4, b = -W - .06, m = (a + b) / 2, fw = b - a, bz = lin(0x8a9db0), az = lin(0x3f5468), D1 = 13;
      L.bloco(m, F - D1 / 2 - .2, -.5, fw, 6.7, D1, lin(0xeef1ee), REBOCO, 3); L.lado(1, b + .02, F - D1 - .2, F - .2, 0, 6.2, lin(0xd9bd8b), REBOCO); L.placa(a, b, F - .17, 3.4, 4, bz, LISO); L.placa(a, b, F - .16, 0, .35, bz, LISO);
      for (const u of [b - 2.4, b - 5.4, b - 8.4]) { L.placa(u - .85, u + .85, F - .14, 4.35, 5.5, az, [12, 7]); L.bloco(u, F - .1, 4.25, 1.9, .1, .2, bz); }
      L.placa(b - 3.7, b - 1.1, F - .14, .05, 2.6, az, PORTA); L.placa(b - 8.6, b - 5.6, F - .14, .8, 2.5, az, VIDRO);
      for (let j = 0; j < 5; j++) { const g = j * Math.PI / 10, h = g + Math.PI / 10, Q = (t, u) => L.P(u, F - .2 + Math.sin(t) * 1.1, 2.75 + Math.cos(t) * .65); L.o.face([Q(g, b - 4.4), Q(g, b - .5), Q(h, b - .5), Q(h, b - 4.4)], [L.n[0] * Math.sin(g + .1), Math.cos(g + .1), L.n[1] * Math.sin(g + .1)], lin(0xa9adb2), METAL, [[0, 0], [3, 0], [3, .3], [0, .3]]); }
      aguasU(L, a, b, F - D1 - .2, F - .2, 6.2, 1, lin(0x6d6f73), METAL, lin(0xeef1ee), .55, 3.2);
      L.bloco(b - 3.2, F - D1 - 11.5, -.5, 6.3, 4.9, 22, lin(0xc8a873), TIJOLO, 2.4); L.bloco(b - 3.2, F - D1 - 11.5, 4.4, 6.6, .14, 22.3, cor.telha, METAL, 3); }
  }

  const n = q.n, ang = Math.atan2(-n[0], n[1]), F = q.d / 2, T = F - REC, W = q.w / 2;
  const cx = (u0, u1, v0, v1, topo) => { const u = (u0 + u1) / 2, v = (v0 + v1) / 2; return [q.c[0] + n[1] * u + n[0] * v, q.c[1] - n[0] * u + n[1] * v, Math.abs(u1 - u0) / 2, Math.abs(v1 - v0) / 2, ang, -5, topo]; };
  novo("Rua Cinco de Abril, 200", q, ergue(q, predio, { piso: "rua", alto: -.36, solto: true }), 0, [
    cx(-W, -1.34, T, F - .3, 25), cx(3.05, W, F - 5.2, F - .3, 25), cx(6.65, W, T, F - 5.2, 25),   // garagens
    cx(.3, 2.02, F - 1.7, F - 1.5, 24), cx(.24, .36, T + 2.2, F - 1.6, 24), cx(.24, .36, T, T + .8, 24), cx(.3, 6.7, T, T + .12, 24),    // portaria
    cx(-W2 - .1, -VAO, -F, T, 34), cx(VAO, W2 + .1, -F, T, 34), cx(-VAO, VAO, -F, -F + .3, 25),   // blocos e muro do fundo
    cx(-W - 10.4, -W - .06, F - 13.2, F - .2, 28), cx(-W - 6.4, -W - .06, F - 35, F - 13.2, 26), cx(4.8, 6.8, F + 1.3, F + 2.1, 22.6),
  ]);
  M.limpos.push([q.c[0], q.c[1], 31], [q.c[0] + n[0] * 24, q.c[1] + n[1] * 24, 17]);
})();
