/* Vale dos Sinos GTA — marcos refeitos no segundo plano: em Sapucaia do Sul, a Igreja Nossa Senhora da Conceição, o Banrisul e o Banco do Brasil, a partir de fotos do
   Wikimedia Commons (usadas só como referência); em Hamburgo Velho, o Hospital Regina e o Colégio Santa Catarina, sem foto livre da frente: contorno e altura
   são os do mapa e a fachada é reconstrução. A posição da igreja foi deduzida da foto (esquina da praça) e da altura de 22 m da torre. Entra depois de vs-sapucaia.js. */
window.VSMarcosSul = (() => {
  "use strict";
  const M = window.MTAIlhaMarcos, OB = window.MTAIlhaMarcosDados?.obras ?? {}, X = M?.pecas?.vs; if (!X) return null;
  const { lin, C, LISO } = M.pecas, { ergue, novo, aguasV, aguas4, dizer, vao, serie } = X, VIDRO = [8, 3], REBOCO = [8, 0], TIJOLO = [12, 0], VITRAL = [12, 1], METAL = [12, 4], TELHA = [7, 0], PORTA = [11, 7];
  const portas = [], est = { predios: 0 }, mundo = (q, u, v) => [q.c[0] + q.n[1] * u + q.n[0] * v, q.c[1] - q.n[0] * u + q.n[1] * v];
  const cx = (q, u0, u1, v0, v1) => [...mundo(q, (u0 + u1) / 2, (v0 + v1) / 2), Math.abs(u1 - u0) / 2, Math.abs(v1 - v0) / 2, Math.atan2(-q.n[0], q.n[1]), -5, 900];
  const poe = (nome, cat, q, u, v, w, alt) => { const p = mundo(q, u, v); portas.push({ nome, cat, x: p[0], z: p[1], nx: q.n[0], nz: q.n[1], w, alt }); };
  const grade = (L, u0, u1, v, h, cor) => { const n = Math.round(Math.abs(u1 - u0) / .16); L.bloco((u0 + u1) / 2, v, h - .06, Math.abs(u1 - u0), .05, .05, cor); L.bloco((u0 + u1) / 2, v, .15, Math.abs(u1 - u0), .05, .05, cor); for (let i = 0; i <= n; i += 1) L.bloco(u0 + (u1 - u0) * i / n, v, 0, i % 14 ? .025 : .09, h, i % 14 ? .025 : .09, cor); };
  const moita = (L, u, v, r, i) => { const c = lin([0x3f7a35, 0x4f8a3c, 0x356b30][i % 3]); L.gomo(u, v, r * .75, 0, r, r * .6, c, LISO, 7); L.gomo(u, v, r, r * .6, r * .72, r * 1.15, c.map(x => x * 1.12), LISO, 7); L.gomo(u, v, r * .72, r * 1.15, .03, r * 1.45, c.map(x => x * 1.25), LISO, 7); };
  const feito = (nome, q, f, caixas, op) => { const g = ergue(q, f, op); novo(nome, q, k => { g(k); est.predios++; }, 0, caixas); };

  // ================================================================ Igreja Nossa Senhora da Conceição: torre quadrada com cruz, marquise comprida e vitrais estreitos
  if (OB.igrejasap) {
    const q = { ...OB.igrejasap, n: [-.942, .336], w: 21.4, d: 27 }; q.c = [-1329.7 - q.n[0] * 13.5, 15415.9 - q.n[1] * 13.5];
    feito("Igreja Nossa Senhora da Conceição · Sapucaia", q, (L, w, d, k) => {
      const F = d / 2, W = w / 2, cr = lin(0xe3d6c8), cl = lin(0xeee6da), ro = lin(0xd3bdb3), ma = lin(0x5b3324), H = 10.4, T = -W + 2.5;
      L.bloco(0, -.6, 0, w, 8.2, d - 1.2, cr, REBOCO, 4); aguasV(L, -W, W, -F, F - .6, 8.2, 2, lin(0x7b6a62), METAL, cr, .4); L.bloco(1.4, F - .35, 0, w - 2.8, H, .7, cr, REBOCO, 4); L.bloco(1.4, F - .35, H, w - 2.6, .18, .95, ma);
      // torre: faixas claras e o pano rosado, com o combogó marrom lá em cima
      L.bloco(T, F - 1.6, 0, 4.8, 17, 5, cl, REBOCO, 4); L.bloco(T, F - 1.6, 17, 5, .16, 5.2, ma); L.placa(T - .85, T + .85, F + .93, 0, 16.9, ro, LISO); for (const l of [-1, 1]) L.lado(l, T + l * 2.43, F - 2.7, F - .5, 0, 16.9, ro, LISO);
      const combogo = (a, b) => { L.placa(T - .85, T + .85, F + .96, a, b, ma, LISO); for (let i = 0; i < 5; i++) for (let j = 0; j < 9; j++) L.bloco(T - .68 + i * .34, F + .98, a + .1 + j * .33, .2, .2, .05, lin(0x9a5f45)); for (const l of [-1, 1]) L.lado(l, T + l * 2.46, F - 2.7, F - .5, a, b, ma, LISO); }; combogo(13.3, 16.4);
      L.bloco(T, F - 1.6, 17.1, .42, 4, .42, C.branco); L.bloco(T, F - 1.6, 19.5, 2.3, .42, .42, C.branco);
      // marquise que atravessa a torre, muro do alpendre, faixa de vidro escuro e as portas almofadadas
      const u0 = T + 2.4, u1 = 3.1; L.bloco((u1 - W - 2.6) / 2, F + 1.7, 5.7, u1 + W + 2.6, .22, 3.7, lin(0xb8aba0)); L.bloco(u1, F + 1.65, 0, .4, 5.7, 3.4, cl, REBOCO, 4); L.placa(u0, u1 - .2, F + .03, 3.45, 5.5, C.um, VIDRO); for (let i = 0; i <= 4; i++) L.bloco(u0 + i * (u1 - .2 - u0) / 4, F + .08, 3.45, .12, 2.05, .12, cl); L.bloco((u0 + u1) / 2, F + .3, 3.22, u1 - u0, .22, .7, ro);
      for (const u of [-3.4, -.4]) { L.placa(u - 1.3, u + 1.3, F + .02, 0, 3.05, cl, LISO); L.placa(u - 1.15, u + 1.15, F + .04, .02, 2.9, ma, LISO); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) L.bloco(u - .94 + i * .376, F + .06, .16 + j * .4, .22, .24, .04, lin(0xa8713f)); L.placa(u - 1.1, u + 1.1, F + .07, 2.5, 2.86, C.um, VIDRO); }
      // vitral da frente, a cruz fina de ferro e as frestas do lado da rua
      vao(L, { u: 6.1, v: F, h0: .5, w: .85, h: 7.6, cel: VITRAL }); L.bloco(7.9, F + .5, 0, .16, 5, .16, ma); L.bloco(7.9, F + .5, 3.7, 1.7, .16, .16, ma);
      for (const l of [-1, 1]) serie(7, -F + 6, F - 1.4, v => { L.lado(l, l * (W + .02), v - .5, v + .5, 2.6, 7.4, ma, LISO); vao(L, { l, u: l * W, v, h0: 2.7, w: .8, h: 4.6, cel: VITRAL, off: .05 }); });
      L.bloco(W + 1.2, -3.4, 0, 2.6, 3, 11, cr, REBOCO, 4); L.bloco(W + 1.2, -3.4, 3, 2.9, .16, 11.3, ma); vao(L, { l: 1, u: W + 2.5, v: 0, h0: 1.1, w: .7, h: 1.1, tipo: "arco" });
      // canteiro gradeado da direita e a placa
      grade(L, 4, W + 2, F + 3.4, 1.3, lin(0x2d4a38)); for (let i = 0; i < 9; i++) moita(L, 4.8 + i * .85, F + 2.4, .3 + (i % 3) * .08, i); dizer(k, L, "PARÓQUIA N. SRA. DA CONCEIÇÃO", 5.6, F + .1, 9.4, 7.6, .7, "#e3d6c8", "#5b3324");
    }, [cx(q, -q.w / 2, q.w / 2, -13.5, 13.2), cx(q, 2.9, 3.3, 13.3, 16.8), cx(q, 4, q.w / 2 + 2, 16.8, 17)], { piso: "rua", alto: -.36 });
    poe("Igreja N. Sra. da Conceição · Sapucaia", "igreja", q, -3.4, 13.55, 2.6, 9); M.limpos.push([...mundo(q, 0, 20), 11]);
  }

  // ================================================================ Banrisul: arcada branca, vidro escuro e a testeira preta com o nome por extenso
  if (OB.banrisulsap) {
    const q = OB.banrisulsap;
    feito("Banrisul · Sapucaia do Sul", q, (L, w, d, k) => {
      const F = d / 2, W = w / 2, br = lin(0xe6e6e2), pr = lin(0x2c2f33), H = 8.4, n = 7, p = w / n, r = p * .4, S = 3.1;
      L.bloco(0, -1.4, 0, w, H - .4, d - 2.8, lin(0xb9bab6), REBOCO, 4); L.placa(-W + .3, W - .3, F - 1.36, .05, 5.6, C.um, VIDRO); for (let i = 0; i <= n * 3; i++) L.bloco(-W + .3 + i * (w - .6) / (n * 3), F - 1.3, 0, .07, 5.6, .1, pr);
      for (const l of [-1, 1]) L.bloco(l * (W - .2), F - .7, 0, .4, H - .4, 1.4, br);
      for (let i = 0; i < n; i++) { // arco: um painel claro recortado em fatias
        const c = -W + (i + .5) * p; for (const v of [F, F - .5]) { let a = [-r, S]; for (let j = 1; j <= 10; j++) { const g = Math.PI * (1 - j / 10), b = [Math.cos(g) * r, S + Math.sin(g) * r]; L.o.face([L.P(c + a[0], v, a[1]), L.P(c + b[0], v, b[1]), L.P(c + b[0], v, 6), L.P(c + a[0], v, 6)], [L.n[0] * (v === F ? 1 : -1), 0, L.n[1] * (v === F ? 1 : -1)], br, LISO); if (v === F) L.o.face([L.P(c + a[0], F, a[1]), L.P(c + b[0], F, b[1]), L.P(c + b[0], F - .5, b[1]), L.P(c + a[0], F - .5, a[1])], [-L.t[0] * Math.cos(g), -Math.sin(g), -L.t[1] * Math.cos(g)], lin(0xcfcfca), LISO); a = b; } }
        L.bloco(c - p / 2, F - .25, 0, p - 2 * r, 6, .5, br); if (i === n - 1) L.bloco(c + p / 2 - (p / 2 - r) / 2, F - .25, 0, p / 2 - r, 6, .5, br);
      }
      L.bloco(0, F - .5, 6, w + .5, 2.4, 1.5, pr); L.bloco(0, F - .5, 8.4, w + .7, .16, 1.7, lin(0x50555b)); dizer(k, L, "BANCO DO ESTADO DO RIO GRANDE DO SUL S.A.", 0, F + .29, 7.2, w * .82, 1.5, "#2c2f33", "#c9ccd0"); L.placa(-3.4, 3.4, F + .3, 6.1, 6.5, lin(0x1f6fb5), LISO);
      dizer(k, L, "banrisul", W - 3, F + .08, 4.9, 3.4, .8, "#1f6fb5", "#ffffff"); for (let i = 0; i < 10; i++) if (i < 3 || i > 5) moita(L, -W + 1.8 + i * (w - 3.6) / 9, F + .5, .32, i); for (const u of [-W + 1.2, W - 1.2]) L.bloco(u, F + .5, 0, 1.8, .3, .8, lin(0x8d8f8c));
    }, [cx(q, -q.w / 2, q.w / 2, -q.d / 2, q.d / 2 - .1)], { piso: "rua", alto: -.36 });
    poe("Banrisul · Sapucaia do Sul", "banco", q, 0, q.d / 2 + .1, 4, 5.4);
  }

  // ================================================================ Banco do Brasil: brises de alumínio, tijolo laranja, lâmina de concreto e a pele de vidro curva na esquina
  if (OB.bbsap) {
    const q = OB.bbsap;
    feito("Banco do Brasil · Sapucaia do Sul", q, (L, w, d, k) => {
      const F = d / 2, W = w / 2, la = lin(0xc4562f), al = lin(0xb9bcbb), co = lin(0x9b9689), pr = lin(0x25282b), am = lin(0xf6d118), H = 7.6, R = 6.4, u0 = -W + R;
      L.bloco(R / 2, -.5, 0, w - R, H, d - 1, la, TIJOLO, 2); L.bloco(R / 2, -.5, H, w - R + .3, .22, d - .7, co); L.placa(u0 + .4, W - 2.4, F - .47, .05, 2.75, C.um, VIDRO); for (let i = 0; i <= 11; i++) L.bloco(u0 + .4 + i * (w - R - 2.8) / 11, F - .4, 0, .08, 2.8, .1, pr);
      for (let i = 0; i < 9; i++) L.bloco((u0 + W - 1.6) / 2, F - .1, 2.9 + i * .37, W - 1.6 - u0, .24, .5, i & 1 ? al : lin(0xa7aaa9), LISO); L.bloco(W - .7, F - .3, 0, 1.4, H, .7, la, TIJOLO, 2);
      // esquina de vidro em quarto de círculo, com a cobertura fina que avança
      L.bloco(-W + R / 2, -R / 2 - .4, 0, R, 6, d - R - .8, lin(0xd9d6cc), REBOCO, 3); L.lado(-1, -W - .02, -F + .6, F - R - .4, .4, 5.6, C.um, VIDRO); for (let i = 0; i <= 10; i++) L.bloco(-W - .04, -F + .6 + i * (d - R - 1) / 10, .3, .1, 5.4, .1, pr); L.bloco(-W + R / 2, -R / 2 - .4, 6, R + .5, .25, d - R - .5, co); const cu = u0, cv = F - R - .3; let a = [cu - R, cv]; const topo = [L.P(cu, cv, 7.5)];
      for (let j = 0; j <= 9; j++) { const g = Math.PI * (1 - j / 18), b = [cu + Math.cos(g) * R, cv + Math.sin(g) * R]; if (j) { const g0 = Math.PI * (1 - (j - .5) / 18), N = [L.t[0] * Math.cos(g0) + L.n[0] * Math.sin(g0), 0, L.t[1] * Math.cos(g0) + L.n[1] * Math.sin(g0)]; L.o.face([L.P(...a, 0), L.P(...b, 0), L.P(...b, 6), L.P(...a, 6)], N, C.um, VIDRO, [[0, 0], [.55, 0], [.55, 3], [0, 3]]); L.bloco(b[0], b[1], 0, .1, 6, .1, pr); for (const h of [2, 4, 5.95]) L.o.viga(L.P(...a, h), L.P(...b, h), .09, pr); } a = b; const e = [cu + Math.cos(g) * (R + 1.2), cv + Math.sin(g) * (R + 1.2)]; topo.push(L.P(...e, 7.1 - j * .02)); }
      for (let j = 1; j < topo.length - 1; j++) { L.o.face([topo[0], topo[j], topo[j + 1], topo[j + 1]], [0, 1, 0], co, LISO); const f = topo.map(p => [p[0], p[1] - .3, p[2]]); L.o.face([f[0], f[j + 1], f[j], f[j]], [0, -1, 0], lin(0x7d796e), LISO); L.o.face([f[j], f[j + 1], topo[j + 1], topo[j]], [(topo[j][0] - topo[0][0]), 0, (topo[j][2] - topo[0][2])], co, LISO); }
      L.bloco(u0, F - 2.4, 0, .55, 9, 6.6, co, REBOCO, 3); L.placa(-W + .3, u0 - .3, -F - .02, 0, 5.8, pr, LISO);
      L.bloco(2.2, F + .3, 3.6, 8.4, 1.15, .3, am); dizer(k, L, "BANCO DO BRASIL", 2.2, F + .48, 4.18, 7.6, .9, "#f6d118", "#1c3f94"); L.bloco(-W - .2, F + 1.4, 0, .16, 4.4, .16, pr); L.bloco(-W - .2, F + 1.4, 3.2, 1.8, 1.7, .3, am); dizer(k, L, "BB", -W - .2, F + 1.57, 4.05, 1.5, 1.2, "#f6d118", "#1c3f94");
      // rampa com corrimão, grade preta e o jardim da esquina
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) L.bloco(6.4 + i * 1.1, F + 1 + s * .5, 0, .05, .95, .05, al); for (const s of [-1, 1]) L.bloco(8.6, F + 1 + s * .5, .92, 4.6, .06, .06, al); grade(L, -W - .4, u0 - .4, F + 1.1, 2, pr); for (let i = 0; i < 7; i++) moita(L, -W + .5 + i * .85, F + .45, .34, i);
    }, [cx(q, -q.w / 2 + 6.4, q.w / 2, -q.d / 2, q.d / 2 - .45), cx(q, -q.w / 2, -q.w / 2 + 6.4, -q.d / 2, q.d / 2 - 1.8), cx(q, -q.w / 2 + 6.1, -q.w / 2 + 6.7, 0, q.d / 2 + .9)], { piso: "rua", alto: -.36 });
    poe("Banco do Brasil · Sapucaia do Sul", "banco", q, 2.2, q.d / 2 - .4, 4, 2.7);
  }

  // ================================================================ Hospital Regina: bloco claro de quatro pisos com a marquise da entrada (reconstrução)
  if (OB.regina) {
    const q = OB.regina;
    feito("Hospital Regina", q, (L, w, d, k) => {
      const F = d / 2, W = w / 2, br = lin(0xf1ede3), be = lin(0xd9cdb6), vi = lin(0x7b2f3f), pr = lin(0x3a3f44), A = 3.6, H = A * 4 + .5;
      L.bloco(0, -.1, 0, w, H, d - .2, br, REBOCO, 3); L.bloco(0, -.1, H, w + .4, .55, d + .2, be); L.bloco(W - 11.5, -F - 4.6, 0, 23, H, 9.4, br, REBOCO, 3); L.bloco(W - 11.5, -F - 4.6, H, 23.3, .5, 9.6, be); L.bloco(W - 6, -1.5, H + .5, 7, 2.6, 7, be, REBOCO, 3); L.bloco(-W + 2.6, F + .05, 0, 4.4, H + 1.6, .7, vi); L.bloco(-W + 2.6, F + .44, 6.4, .7, 5, .1, C.branco); L.bloco(-W + 2.6, F + .44, 8.9, 2.6, .7, .1, C.branco);
      for (let p = 0; p < 4; p++) { const h = p * A; if (p) { L.bloco(2.4, F + .06, h - .2, w - 4.8, .24, .3, be); serie(12, -W + 5.4, W - .6, u => { L.placa(u - 1.1, u + 1.1, F + .02, h + .75, h + 2.75, pr, LISO); L.placa(u - 1, u + 1, F + .04, h + .85, h + 2.65, C.um, VIDRO); L.bloco(u, F + .08, h + .85, .07, 1.8, .06, C.branco); if ((u * 7 | 0) % 3 === 0) L.bloco(u + .6, F + .28, h + .2, .8, .5, .4, lin(0xd6d6d0)); }); } for (const s of [0, 2]) if (s) serie(5, -W + 1, W - 23.5, u => vao(L, { u, v: -F, l: 2, h0: h + .9, w: 1.6, h: 1.6 })); for (const l of [-1, 1]) serie(4, -F + .8, F - .8, v => vao(L, { l, u: l * W, v, h0: h + .9, w: 1.7, h: 1.6 })); }
      L.placa(-W + 5.2, W - .5, F + .03, .05, 2.9, C.um, VIDRO); for (let i = 0; i <= 20; i++) L.bloco(-W + 5.2 + i * (w - 5.7) / 20, F + .08, 0, .09, 2.95, .12, C.branco);
      L.bloco(1.6, F + 2.6, 3.05, 12, .4, 5.2, C.branco); L.placa(-4.4, 7.6, F + 5.22, 3.07, 3.43, vi, LISO); for (const u of [-3.8, 7]) L.gomo(u, F + 4.7, .16, 0, .16, 3.05, pr, LISO, 10); dizer(k, L, "HOSPITAL REGINA", 5, F + .3, H - .5, 14, 1.3, "#f1ede3", "#7b2f3f"); dizer(k, L, "RECEPÇÃO", 1.6, F + 5.25, 3.26, 3.4, .32, "#7b2f3f", "#ffffff");
      L.bloco(W - 4, F + 5, 0, 1.5, 3.6, .3, vi); dizer(k, L, "HOSPITAL\nREGINA\nEMERGÊNCIA", W - 4, F + 5.17, 2.5, 1.4, 1.5, "#7b2f3f", "#ffffff"); for (let i = 0; i < 6; i++) moita(L, -W + .8 + i * .75, F + 1.1, .3, i);
    }, [cx(q, -q.w / 2, q.w / 2, -q.d / 2, q.d / 2 - .1), cx(q, q.w / 2 - 23, q.w / 2, -q.d / 2 - 9.3, -q.d / 2)], { piso: "rua", alto: -.36 });
    poe("Hospital Regina", "hospital", q, 1.6, q.d / 2 + .12, 7, 3);
  }

  // ================================================================ Colégio Santa Catarina: casarão de colégio de freiras, dois pisos, telha de barro e a cruz no frontão (reconstrução)
  if (OB.santacatarina) {
    const q = OB.santacatarina;
    feito("Colégio Santa Catarina", q, (L, w, d, k) => {
      const F = d / 2, W = w / 2, cr = lin(0xf0dfb4), br = lin(0xfaf6ea), ma = lin(0x6b3a26), T = lin(0xa8512f), A = 3.9, H = A * 2 + .3;
      const janela = (u, v, l, h) => { vao(L, { l, u: l === 1 || l === -1 ? u : u, v, h0: h - .12, w: 1.6, h: 2.42, tipo: "arco", cor: br, cel: LISO, off: .03 }); vao(L, { l, u, v, h0: h, w: 1.25, h: 2.15, tipo: "arco", off: .06 }); };
      L.bloco(0, 0, 0, w, H, d, cr, REBOCO, 3); aguas4(L, -W, W, -F, F, H, 4.4, T, TELHA, .7); L.bloco(0, 0, H - .34, w + .7, .34, d + .7, br); L.bloco(0, 0, A - .1, w + .16, .3, d + .16, br); L.bloco(0, 0, 0, w + .12, .7, d + .12, lin(0xb08a5a));
      // corpo central com frontão e a cruz
      L.bloco(0, F + .5, 0, 8, H + .6, 1.2, cr, REBOCO, 3); L.o.face([L.P(-4.2, F + 1.12, H + .6), L.P(4.2, F + 1.12, H + .6), L.P(0, F + 1.12, H + 3.2)], [L.n[0], 0, L.n[1]], cr, LISO); for (const s of [-1, 1]) { L.o.viga(L.P(s * 4.4, F + 1.1, H + .5), L.P(0, F + 1.1, H + 3.3), .32, br); L.bloco(s * 3.85, F + 1.14, 0, .4, H + .6, .12, br); } L.bloco(0, F + 1.1, H + .4, 8.6, .3, .5, br); L.cruz(0, F + 1.1, H + 3.3, 1.6, br); vao(L, { u: 0, v: F + 1.12, h0: H + 1, w: 1.1, h: 1.2, tipo: "arco", cel: VITRAL });
      for (const u of [-2.4, 0, 2.4]) janela(u, F + 1.1, 0, A + .9); for (const u of [-2.5, 2.5]) janela(u, F + 1.1, 0, .95); vao(L, { u: 0, v: F + 1.1, h0: 0, w: 2.9, h: 3.4, tipo: "arco", cor: br, cel: LISO, off: .03 }); L.placa(-1.2, 1.2, F + 1.16, .02, 2.8, ma, PORTA);
      for (const s of [-1, 1]) serie(3, 4.6, W - .3, u => { janela(s * u, F, 0, .95); janela(s * u, F, 0, A + .9); }); for (const l of [-1, 1]) serie(13, -F + .8, F - .8, v => { janela(l * W, v, l, .95); janela(l * W, v, l, A + .9); }); serie(7, -W + .8, W - .8, u => { janela(u, -F, 2, .95); janela(u, -F, 2, A + .9); });
      dizer(k, L, "COLÉGIO SANTA CATARINA", 0, F + 1.18, A + .05, 7, .5, "#6b3a26", "#ffffff"); dizer(k, L, "DESDE 1900", 0, F + 1.18, H - .1, 2.6, .34, "#f0dfb4", "#6b3a26"); for (const s of [-1, 1]) { grade(L, s * 5, s * W, F + 3.2, 1.5, lin(0x2d4a38)); for (let i = 0; i < 9; i++) moita(L, s * (5 + i * .9), F + 1.4, .36, i); }
    }, [cx(q, -q.w / 2, q.w / 2, -q.d / 2, q.d / 2 - .1), cx(q, -4, 4, q.d / 2 - .2, q.d / 2 + 1)], { piso: "rua", alto: -.36 });
    poe("Colégio Santa Catarina", "escola", q, 0, q.d / 2 + 1.14, 2.4, 3);
  }
  // ================================================================ Colégio São José (Monte Alverne, São Leopoldo): creme, venezianas verdes, alpendre em arco com sacada, escadaria dupla e o letreiro ♥CSJ.
  // Cores, alpendre, balaústres e letreiro são da foto; o contorno é o do mapa; número de pisos, telhado e posição do alpendre na fachada são reconstrução.
  if (OB.saojose) {
    const q = { ...OB.saojose, n: [-.98016, -.1982], c: [-369.27, 8873.7], w: 133, d: 17 }, B = 2.9, A = 4.1, H = B + A * 3 + .4, PV = 4.4;
    const alas = [[-66.6, -53.3, -84.6, -18], [12.8, 29.4, -50, -18], [51, 66.5, -51, -18], [66.4, 80.6, -51, 17.3]];
    feito("Colégio São José · São Leopoldo", q, (L, w, d, k, o, y0) => {
      const F = d / 2, W = w / 2, cr = lin(0xefdfb8), br = lin(0xf7f3e8), ve = lin(0x2f5d3a), T = lin(0x9d4f32), pe = lin(0xc9bb97), es = lin(0x2a2320), fundo = y0 - 5;
      const janela = (u, v, l, h, simples) => { if (!simples) vao(L, { l, u, v, h0: h - .14, w: 1.66, h: 2.6, cor: br, cel: LISO, off: .03 }); vao(L, { l, u, v, h0: h, w: 1.36, h: 2.3, cor: ve, cel: LISO, off: .045 }); vao(L, { l, u, v, h0: h + .04, w: .78, h: 2.22, off: .06 }); };
      const corpo = (u0, u1, v0, v1, dv) => { const u = (u0 + u1) / 2, v = (v0 + v1) / 2, a = u1 - u0, b = v1 - v0; L.bloco(u, v, fundo, a, H - fundo, b, cr, REBOCO, 3); L.bloco(u, v, fundo, a + .16, B - .35 - fundo, b + .16, pe, REBOCO, 3); for (const h of [B - .35, B + A - .2, B + A * 2 - .2]) L.bloco(u, v, h, a + .24, .2, b + .24, br); L.bloco(u, v, H - .3, a + .8, .34, b + .8, br); aguas4(L, u0, u1, v0, v1, H, Math.min(a, b) * .24, T, TELHA, .7); };
      corpo(-W, W, -F, F); for (const [a, b, c, e] of alas) corpo(a, b, F + c, F + e);
      for (let p = 0; p < 3; p++) { const h = B + p * A + .75;
        serie(38, -W + .8, W - .8, u => { if (Math.abs(u) > 3.3 || p === 2) janela(u, F, 0, h); }); serie(28, -W + 14, W - 16, u => { if (u < 12 || u > 30.4) janela(u, -F, 2, h, 1); }); serie(4, -F + 1, F - 1, v => janela(-W, v, -1, h));
        for (const [a, b, c, e] of alas) { const n = Math.round((e - c) / 4.2); serie(n, F + c + 1, F + e - 1, v => { if (b < 60) janela(b, v, 1, h, 1); if (a < 60) janela(a, v, -1, h, a > -60); if (b > 70) { janela(b, v, 1, h); if (v > F + 1) janela(a, v, -1, h); } }); serie(3, a + 1, b - 1, u => { janela(u, F + c, 2, h, 1); if (b > 70) janela(u, F + e, 0, h); }); }
      }
      serie(38, -W + .8, W - .8, u => { if (Math.abs(u) > 12.5) { vao(L, { u, v: F + .08, h0: 1, w: 1.2, h: .95, cor: br, cel: LISO, off: .03 }); vao(L, { u, v: F + .08, h0: 1.08, w: 1.04, h: .79, off: .05 }); } });
      for (const u of [-40, -14, 14, 40]) L.bloco(u, F + .1, 0, .14, H - .3, .14, br);
      // alpendre: arcos na frente e nos lados, sacada com balaústres em cima
      const P = 3.1, r = 1.95, S = B + 1.75, topo = B + A, fv = F + PV;
      L.bloco(0, F + PV / 2, fundo, P * 2, B - fundo, PV, cr, REBOCO, 3); L.bloco(0, F + PV / 2, B - .12, P * 2 + .24, .16, PV + .2, br); L.bloco(0, F + PV / 2, topo - .3, P * 2 + .3, .34, PV + .3, br);
      const arco = (pt, N, lado) => { let a = [-r, S]; for (let j = 1; j <= 12; j++) { const g = Math.PI * (1 - j / 12), b = [Math.cos(g) * r, S + Math.sin(g) * r], R = 1.16, x = q => [q[0] * R, S + (q[1] - S) * R]; for (const [e, s] of [[0, 1], [-.4, -1]]) L.o.face([pt(a[0], a[1], e), pt(b[0], b[1], e), pt(b[0], topo - .3, e), pt(a[0], topo - .3, e)], N.map(v => v * s), cr, LISO); L.o.face([pt(...a, .05), pt(...b, .05), pt(...x(b), .05), pt(...x(a), .05)], N, br, LISO); const T2 = lado ? L.n : L.t; L.o.face([pt(...a, .05), pt(...b, .05), pt(...b, -.4), pt(...a, -.4)], [-T2[0] * Math.cos(g), -Math.sin(g), -T2[1] * Math.cos(g)], br, LISO); a = b; } };
      arco((u, h, e) => L.P(u, fv + e, h), [L.n[0], 0, L.n[1]], 0); for (const l of [-1, 1]) arco((v, h, e) => L.P(l * (P + e), F + PV / 2 + v, h), [L.t[0] * l, 0, L.t[1] * l], 1);
      for (const l of [-1, 1]) { L.bloco(l * (P + r) / 2, fv - .2, S, P - r, topo - .3 - S, .4, cr); L.gomo(l * (P - .42), fv - .42, .3, B, .25, S - .2, br, LISO, 12); L.bloco(l * (P - .42), fv - .42, S - .22, .78, .24, .78, br); L.gomo(l * (P - .42), F + .4, .3, B, .25, S - .2, br, LISO, 12); L.bloco(l * (P - .42), F + .4, S - .22, .78, .24, .78, br); for (const v of [F + .13, fv - .13]) L.bloco(l * (P - .2), v, S, .4, topo - .3 - S, .27, cr); }
      L.placa(-1.1, 1.1, F + .05, B, B + 3.1, es, PORTA); for (const u of [-1.2, 1.2]) L.bloco(u, F + .08, B, .2, 3.2, .14, br); L.bloco(0, F + .08, B + 3.1, 2.6, .2, .14, br); L.bloco(0, F + PV / 2, topo - 1, .05, .7, .05, es); L.gomo(0, F + PV / 2, .1, topo - 1.35, .26, topo - 1, lin(0xe9c96a), LISO, 8);
      const bal = (u0, v0, h0, u1, v1, h1, capa) => { const n = Math.round(Math.hypot(u1 - u0, v1 - v0) / .32); for (let i = 0; i <= n; i++) { const t = i / n, h = h0 + (h1 - h0) * t, gr = i % 12 === 0 || i === n; L.bloco(u0 + (u1 - u0) * t, v0 + (v1 - v0) * t, h, gr ? .3 : .12, .86, gr ? .3 : .12, br); } L.o.viga(L.P(u0, v0, h0 + .92), L.P(u1, v1, h1 + .92), .26, capa); L.o.viga(L.P(u0, v0, h0 + .06), L.P(u1, v1, h1 + .06), .2, br); };
      bal(-P, fv, topo, P, fv, topo, br); for (const l of [-1, 1]) bal(l * P, F + .2, topo, l * P, fv, topo, br); bal(-r, fv - .1, B, r, fv - .1, B, ve); L.placa(-.9, .9, F + .05, topo + .05, topo + 2.7, ve, LISO); L.placa(-.6, .6, F + .07, topo + .15, topo + 2.5, C.um, VIDRO);
      // escadaria dupla encostada na fachada, com o corrimão verde
      const N = 16, C0 = P, C1 = P + 8; for (const l of [-1, 1]) { for (let i = 0; i < N; i++) L.bloco(l * (C0 + (i + .5) * (C1 - C0) / N), F + PV - 1.4, fundo, (C1 - C0) / N + .02, B * (1 - i / N) - fundo, 2.4, i & 1 ? pe : lin(0xd5c8a6), LISO); bal(l * C0, fv - .25, B, l * C1, fv - .25, .1, ve); bal(l * C0, fv - 2.55, B, l * C1, fv - 2.55, .1, ve); }
      // passagem do térreo, embaixo do alpendre
      vao(L, { u: 0, v: fv, h0: 0, w: 2.5, h: 2.5, tipo: "arco", cor: br, cel: LISO, off: .03 }); vao(L, { u: 0, v: fv, h0: 0, w: 2.1, h: 2.3, tipo: "arco", cor: es, cel: LISO, off: .05 }); dizer(k, L, "COLÉGIO SÃO JOSÉ", 0, fv + .1, topo - .85 + .3, 3.4, .42, "#efdfb8", "#2f5d3a");
      for (const l of [-1, 1]) for (let i = 0; i < 14; i++) moita(L, l * (3.4 + i * .85), fv + .9, .42, i);
      // letreiro: coração vermelho e as letras brancas sobre a faixa verde
      const sv = fv + 7, s0 = 8, sol = k.solo(L.P(s0, sv)[0], L.P(s0, sv)[2]) - L.y, traco = (p, e, c) => { const m = p.length - 1; for (let i = 1; i <= m; i++) { const a = p[i - 1], b = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = Math.min(.045, l * .3) / l, x0 = i > 1 ? x : 0, x1 = i < m ? x : 0; L.o.viga(L.P(a[0] - (b[0] - a[0]) * x0, sv, sol + .45 + a[1] - (b[1] - a[1]) * x0), L.P(b[0] + (b[0] - a[0]) * x1, sv, sol + .45 + b[1] + (b[1] - a[1]) * x1), e, c); } };
      L.bloco(s0 + .2, sv, sol - .8, 8.6, 1.2, 1.3, lin(0x3f8a3c)); const cor = []; for (let i = 0; i <= 28; i++) { const t = i / 28 * Math.PI * 2; cor.push([s0 - 2.7 + 1.02 * Math.sin(t) ** 3, 1.24 + (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * .066]); } traco(cor, .36, lin(0xc3122c));
      const arc = (u, h, r1, r2, a, b, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const g = (a + (b - a) * i / n) * Math.PI / 180; return [u + Math.cos(g) * r1, h + Math.sin(g) * r2]; });
      traco(arc(s0 - .35, 1.12, .72, .95, 50, 310, 24), .4, C.branco); traco([...arc(s0 + 1.5, 1.6, .55, .47, 30, 270), ...arc(s0 + 1.5, .65, .58, .48, 90, -150)], .4, C.branco); traco([[s0 + 3.5, 2.07], [s0 + 3.5, .75], ...arc(s0 + 2.95, .72, .55, .55, 0, -165, 8)], .4, C.branco);
    }, [cx(q, -66.5, 66.5, -8.5, 8.4), ...alas.map(([a, b, c, e]) => cx(q, a, b, 8.5 + c, 8.5 + e)), cx(q, -3.1, 3.1, 8.4, 12.8), cx(q, -11, -3.1, 10.2, 12.8), cx(q, 3.1, 11, 10.2, 12.8), cx(q, 4, 12.4, 19.3, 20.5)], { piso: "rua", alto: -.36 });
    poe("Colégio São José · São Leopoldo", "escola", q, 0, q.d / 2 + PV + .14, 2.1, 2.4); M.limpos.push([...mundo(q, 6, 24), 11]);
  }
  return Object.freeze({ est, portas, util: { feito, cx, poe, grade, moita, mundo } });
})();
