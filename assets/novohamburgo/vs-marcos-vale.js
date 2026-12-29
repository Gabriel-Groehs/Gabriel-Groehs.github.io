/* Vale dos Sinos GTA — marcos refeitos a partir de fotos livres do Wikimedia Commons (só como referência): em São Leopoldo, a torre de vidro e a torre amarela e vinho da
   esquina da Presidente Roosevelt com a Bento Gonçalves (fotos de setembro de 2026, com a posição da câmera); em Campo Bom, a rodoviária azul, o dinossauro-escorregador do
   Largo, o túnel de brincar e a fonte da espiral (Monumento ao Voluntariado). A Praça Fernando Ferrari como lugar do túnel e da fonte é suposição. Entra depois de vs-campus1.js. */
window.VSMarcosVale = (() => {
  "use strict";
  const M = window.MTAIlhaMarcos, OB = window.MTAIlhaMarcosDados?.obras ?? {}, X = M?.pecas?.vs, S = window.VSMarcosSul; if (!X || !S) return null;
  const { lin, C, LISO } = M.pecas, { ergue, dizer, vao, serie } = X, { feito, cx, poe, moita, mundo } = S.util, VIDRO = [8, 3], REBOCO = [8, 0];
  const cxs = L => (u0, u1, v0, v1, h0, h1, cor, cel = REBOCO, esc = 3) => L.bloco((u0 + u1) / 2, (v0 + v1) / 2, h0, u1 - u0, h1 - h0, v1 - v0, cor, cel, esc);

  // ================================================================ São Leopoldo: torre de vidro sobre a garagem branca, com o bloco preto ao lado
  if (OB.slvidro) {
    const q = { ...OB.slvidro, n: [.9852, -.1712], c: [-1303.3 - .9852 * 11.5, 8826.3 + .1712 * 11.5], w: 36.3, d: 23 };
    feito("Torre de vidro · Rua Presidente Roosevelt", q, (L, w, d, k, o, y0) => {
      const F = d / 2, W = w / 2, B = cxs(L), br = lin(0xeceae6), pr = lin(0x454b52), co = lin(0x8f8d88), sa = lin(0xe2b9a4), az = lin(0x86bcd2), es = lin(0x2b3a44), H = 13.2, A = 3.1, N = 11, T = H + A * N, a = -6.5, b = 12.3, f = F - .8;
      B(-W, -9.5, -F, F - .3, y0, H + 3.6, pr); for (const h of [H - 1, H + 1.6]) serie(3, -W + 1, -10.5, u => vao(L, { u, v: F - .3, h0: h, w: 1, h: .8 })); for (let i = 0; i < 4; i++) vao(L, { u: -16.5 + i * 1.9, v: F - .3, h0: 3.2, w: 1.5, h: .9 }); L.placa(-W + 1, -10.5, F - .27, .05, 2.7, lin(0x4a4e54), LISO); for (let i = 0; i < 9; i++) L.bloco((-W - 9.5) / 2, F - .24, .25 + i * .29, 7.2, .04, .05, pr);
      B(-9.5, W, -F, F - 1.6, y0, H, br); for (let p = 0; p < 3; p++) { const h = 4.6 + p * 2.9; L.bloco((W - 9.5) / 2, F - .5, h + .55, W + 9.5, 2.1, 1, br); L.placa(-9.4, W - .1, F - 1.55, h - .3, h + .56, es, LISO); for (let i = 0; i <= 4; i++) L.bloco(-9.3 + i * (W + 9.1) / 4, F - .55, h - .4, .5, 1, .9, br); } L.bloco((W - 9.5) / 2, F - .5, H - .25, W + 9.5, .35, 1.1, br);
      L.placa(-9.3, W - .2, F - 1.57, .05, 4.2, C.um, VIDRO); for (let i = 0; i <= 12; i++) L.bloco(-9.3 + i * (W + 9.1) / 12, F - 1.5, 0, .1, 4.2, .12, es); for (let i = 0; i <= 4; i++) L.bloco(-9.2 + i * (W + 8.9) / 4, F - .45, 0, .55, 4.4, .55, br); L.placa(-9.2, -4.6, F - .1, 3.1, 4.1, lin(0xe9e7e2), LISO); dizer(k, L, "CENTRO EMPRESARIAL", .95, F - .12, 3.75, 6.6, .62, "#23272c", "#eceae6");
      // torre: pele de vidro azul na frente, laterais salmão com sacadas, caixa de concreto em cima
      B(a, b, f - 17.6, f - .1, H, T + .6, sa); L.placa(a + .35, b - .1, f, H + .2, T - .5, az, VIDRO); const nc = 13, nl = N * 2; for (let i = 0; i <= nc; i++) L.bloco(a + .35 + i * (b - a - .45) / nc, f + .02, H + .2, .1, T - H - .7, .1, es); for (let i = 0; i <= nl; i++) L.bloco((a + b) / 2, f + .02, H + .2 + i * (T - H - .8) / nl, b - a - .4, .09, .1, es); L.bloco((a + b) / 2, f - 8.8, T - .5, b - a + .3, 1.2, 18, br); L.bloco(a + .1, f - .1, H, .35, T - H, .5, br);
      for (const [u, v, h] of [[a + 3, f, T - 3.4], [a + 8.6, f, H + 21], [b - 1.6, f, H + 26]]) L.o.face([L.P(u - .6, v + .06, h + 1.4), L.P(u + .6, v + .06, h + 1.4), L.P(u + .6, v + .6, h), L.P(u - .6, v + .6, h)], [L.n[0], .5, L.n[1]], lin(0xbfe0ee), VIDRO);
      for (const l of [-1, 1]) for (let p = 0; p < N; p++) { const h = H + p * A; for (const v of [f - 14.4, f - 8.6, f - 3.2]) vao(L, { l, u: l < 0 ? a : b, v, h0: h + .9, w: 1.5, h: 1.4 }); for (const v of [f - 11.6, f - 5.8]) { L.bloco((l < 0 ? a : b) + l * .55, v, h + .02, 1.1, .14, 2.2, br); L.bloco((l < 0 ? a : b) + l * 1.06, v, h + .16, .07, .95, 2.2, lin(0x5a5048)); vao(L, { l, u: l < 0 ? a : b, v, h0: h + .1, w: 1.6, h: 2.2 }); } }
      for (let p = 0; p < N; p++) serie(5, a + 1, b - 1, u => vao(L, { l: 2, u, v: f - 17.6, h0: H + p * A + .9, w: 1.7, h: 1.4 })); B(a - 1.4, b - 5.4, f - 15.5, f - 2.4, T + .6, T + 6, co); B(a + 6, a + 7.8, f - 9, f - 7, T + 6, T + 7.4, co); B(a - 1.9, a + .4, f - 5, f - 1.4, T - 5, T + .9, br); L.lado(-1, a - 1.93, f - 4.6, f - 1.8, T - 4.6, T + .4, az, VIDRO); for (let i = 0; i < 12; i++) L.bloco(b - 4.9 + i * .42, f - .6, T + .7, .04, .9, .04, es); L.bloco(b - 2.6, f - .6, T + 1.6, 5, .05, .05, es);
    }, [cx(q, -18.1, 18.1, -11.5, 9.9), cx(q, -18.1, -9.5, 9.9, 11.2)], { piso: "rua", alto: -.36 });
    poe("Centro empresarial · Rua Presidente Roosevelt", "escritorio", q, .95, q.d / 2 - 1.42, 4, 3);
  }

  // ================================================================ São Leopoldo: torre amarela com faixas vinho sobre a garagem de frestas, na esquina
  if (OB.slamarela) {
    const q = { ...OB.slamarela, n: [.9852, -.1712], c: [-1296.7 - .9852 * 12, 8863 + .1712 * 12], w: 36, d: 24 };
    feito("Torre amarela · Rua Bento Gonçalves", q, (L, w, d, k, o, y0) => {
      const F = d / 2, W = w / 2, B = cxs(L), am = lin(0xe6cd92), vi = lin(0x9b4a5c), v2 = lin(0x86303f), br = lin(0xf2efe6), es = lin(0x26282c), oc = lin(0xcf9f45), H = 14, A = 3.05, N = 9, T = H + A * N, a = -15.8, b = 11.4, f = F - 1, t = f - 15.5;
      B(-W, W, -F, F, y0, H, am); for (const h of [4.4, 7, 9.6, 12.2]) { for (let i = 0; i < 5; i++) { const u = -W + 3.7 + i * 7.15; L.placa(u - 3, u + 3, F + .02, h + 1.1, h + 1.55, es, LISO); L.placa(u - 3.1, u + 3.1, F + .015, h + .2, h + .32, lin(0xcbb072), LISO); } for (let i = 0; i < 3; i++) for (const l of [-1, 1]) L.lado(l, l * (W + .02), -F + 1 + i * 7.6, -F + 7.4 + i * 7.6, h + 1.1, h + 1.55, es, LISO); }
      B(-W - .2, W + .2, -F - .2, F + .35, H, H + 1.1, vi);
      // térreo de lojas com o toldo vinho em curva
      L.placa(-W + .5, W - .5, F + .03, .05, 3.2, C.um, VIDRO); L.lado(-1, -W - .03, -F + 1, F - .6, .05, 3.2, C.um, VIDRO); for (let i = 0; i <= 10; i++) L.bloco(-W + .4 + i * (w - .8) / 10, F + .06, 0, .5, 3.4, .16, i % 2 ? am : v2); for (let i = 0; i < 24; i++) { const u = -W + (i + .5) * w / 24, e = .35 * Math.abs(Math.sin((i + .5) / 24 * Math.PI * 3)); L.bloco(u, F + .75, 3.2 + e, w / 24 + .02, .75, 1.5, v2, LISO); } for (let i = 0; i < 14; i++) L.bloco(-W - .7, -F + 1 + i * (d - 1) / 14 + .8, 3.25, 1.4, .7, (d - 1) / 14 + .02, v2, LISO);
      // torre
      B(a, b, t, f, H, T, am); B(-2.2, 3.6, f - .2, f + 1, H, T + 1.5, vi); B(-1.9, 3.3, f + .8, f + 1.02, T - .2, T + 1.5, vi); B(b - 1.6, b + .5, t + 3, f + .1, H, T + 1.6, vi); B(a - .3, a + 1.5, f - 2.4, f + .3, T - 2.6, T + 1.8, vi); B(a - .3, a + 1.5, t, t + 2.4, T - 2.6, T + 1.8, vi);
      for (let p = 0; p < N; p++) { const h = H + p * A + 1; if (p < N - 1) { for (const [u, l] of [[a + 3.1, 2.3], [a + 9.9, 2]]) { L.placa(u - l / 2 - .12, u + l / 2 + .12, f + .02, h - .12, h + 1.42, C.branco, LISO); L.placa(u - l / 2, u + l / 2, f + .04, h, h + 1.3, sortePersiana(p, u) ? br : es, LISO); L.bloco(u - l * .2, f + .3, h - .6, .8, .5, .5, lin(0xd9d9d4)); } for (const u of [a + 6.9, 5.2]) { L.placa(u - .5, u + .5, f + .03, h, h + 1.1, es, LISO); L.placa(u - .42, u + .42, f + .05, h + .08, h + 1.02, C.um, VIDRO); } } else { L.placa(a + 1.8, -2.4, f + .03, h - .7, h + 1.4, es, LISO); L.bloco((a - .5) / 2, f + .7, h - 1, -a - 2, .16, 1.4, br); for (let i = 0; i < 30; i++) L.bloco(a + 1.7 + i * .39, f + 1.3, h - .84, .03, .9, .03, es); L.bloco((a - .5) / 2, f + 1.3, h + .06, -a - 2, .06, .06, es); L.placa(4, b - 1.8, f + .03, h + .1, h + 1.4, es, LISO); }
        L.placa(-1.4, 2.8, f + 1.03, h - .1, h + 1.35, es, LISO); L.placa(-1.3, .6, f + 1.05, h, h + 1.25, C.um, VIDRO); L.placa(.8, 2.7, f + 1.05, h, h + 1.25, C.um, VIDRO); for (const l of [-1, 1]) for (const v of [t + 4, t + 8.4, t + 12.4]) vao(L, { l, u: l < 0 ? a : b + .5, v, h0: h, w: 1.5, h: 1.3 }); serie(6, a + 1, b - 1, u => vao(L, { l: 2, u, v: t, h0: h, w: 1.5, h: 1.3 })); }
      B(a, b, t, f, T, T + .9, am); B(a + 5.4, a + 13.4, t + 4, f - 3, T + .9, T + 6.2, oc); vao(L, { u: a + 11, v: f - 3, h0: T + 3, w: 1.5, h: 1.2 }); for (const [u, v] of [[a + .6, f - 1], [a + .6, t + 1.2], [.7, f - .4], [b - .5, f - 1.2]]) for (const e of [-.35, .35]) { L.gomo(u + e, v, .24, T + 1.5, .24, T + 3, es, LISO, 10); L.gomo(u + e, v, .36, T + 3, .36, T + 3.3, es, LISO, 10); } L.bloco(a + 10, f - 7, T + 6.2, .07, 5, .07, es);
      dizer(k, L, "EDIFÍCIO DA ESQUINA", 0, F + 1.52, 3.72, 5.4, .46, "#86303f", "#f2efe6");
    }, [cx(q, -18, 18, -12, 11.9)], { piso: "rua", alto: -.36 });
    poe("Edifício da esquina · Rua Bento Gonçalves", "predio", q, 0, q.d / 2 + .12, 3, 3);
  }
  function sortePersiana(p, u) { return Math.sin(p * 12.9898 + u * 78.233) * 43758.5453 % 1 > -.35; }

  // ================================================================ Campo Bom: estação rodoviária
  if (OB.cbrodo) {
    const q = { ...OB.cbrodo, n: [-.306, -.952], c: [8512.55 + .306 * 4.75, -443.15 + .952 * 4.75], w: 35.6, d: 9.5 };
    feito("Estação Rodoviária de Campo Bom", q, (L, w, d, k, o, y0) => {
      const F = d / 2, W = w / 2, B = cxs(L), az = lin(0x3f93c8), a2 = lin(0x3585b8), ci = lin(0xb9bcbd), es = lin(0x1f2429), am = lin(0xe6b422), H = 4.7;
      const solo = (u, v) => { const p = L.P(u, v); return k.solo(p[0], p[2]) - L.y; };
      B(-W + 2.6, W, -F, F, y0, H, az); for (let i = 1; i < 14; i++) for (const v of [F + .01, -F - .01]) L.bloco(1.3, v, i * H / 14, w - 2.6, .03, .03, a2); L.bloco(0, 0, H - .75, w, .8, d + .1, az); L.bloco(0, 0, H, w - .5, .06, d - .5, lin(0x9aa0a3)); for (const v of [-F + .25, F - .25]) L.bloco(-W + .3, v, y0, .6, H - y0, .5, az); L.bloco(-W + 1.3, 0, y0, 2.6, -y0 + .02, d, ci);
      // cabeceira envidraçada, recuada na moldura azul, com as travessas pretas
      L.lado(-1, -W + 2.56, -F + .5, F - .5, .05, H - .75, C.um, VIDRO); for (let i = 0; i <= 5; i++) L.bloco(-W + 2.5, -F + .5 + i * (d - 1) / 5, 0, .1, H - .75, .1, es); for (let i = 1; i < 8; i++) L.bloco(-W + 2.5, 0, i * .49, .1, .09, d - 1, es);
      // frente: frestas altas, porta e o nome em letras brancas
      for (const u of [-W + 4.6, -W + 8.6, 3.6, 6.6, 9.6, 12.6, 15.2]) for (const v of [F, -F]) { const s = v > 0 ? 1 : -1, l = v > 0 ? 0 : 2; vao(L, { u, v, l, h0: .5, w: .75, h: 3.3 }); for (let i = 0; i < 6; i++) L.bloco(u, v + s * .1, .8 + i * .5, .75, .06, .06, es); }
      for (const [v, s] of [[F, 1], [-F, -1]]) { const l = s > 0 ? 0 : 2; vao(L, { u: -4.4, v, l, h0: .02, w: 4.2, h: 3.5, cor: es, cel: LISO }); vao(L, { u: -4.4, v, l, h0: .06, w: 3.9, h: 3.3, off: .06 }); for (const e of [-1, 0, 1]) L.bloco(-4.4 + e, v + s * .12, 0, .08, 3.4, .06, es); }
      dizer(k, L, "ESTAÇÃO RODOVIÁRIA DE CAMPO BOM", -1.6, F + .1, H - .36, 11.5, .5, "#3f93c8", "#ffffff");
      // cobertura dos ônibus: laje cinza de bordas arredondadas, sobre pilares escuros
      const c0 = -W - 1.5, c1 = W - 2.5, v0 = -F - 19.5, v1 = -F - .1, hc = 5.3; L.bloco((c0 + c1) / 2, (v0 + v1) / 2, hc, c1 - c0, .75, v1 - v0, ci); for (const u of [c0, c1]) for (let j = 0; j < 6; j++) { const g = -Math.PI / 2 + j * Math.PI / 6, h = g + Math.PI / 6, s = u === c0 ? -1 : 1, r = .375, m = g + Math.PI / 12; L.o.face([L.P(u + s * Math.cos(g) * r, v0, hc + r + Math.sin(g) * r), L.P(u + s * Math.cos(g) * r, v1, hc + r + Math.sin(g) * r), L.P(u + s * Math.cos(h) * r, v1, hc + r + Math.sin(h) * r), L.P(u + s * Math.cos(h) * r, v0, hc + r + Math.sin(h) * r)], [L.t[0] * s * Math.cos(m), Math.sin(m), L.t[1] * s * Math.cos(m)], ci, LISO); }
      for (let i = 0; i < 9; i++) L.bloco(c0 + 2 + i * (c1 - c0 - 4) / 8, (v0 + v1) / 2, hc - .16, .14, .16, v1 - v0 - 1, lin(0x7e8588)); for (let i = 0; i < 5; i++) for (const v of [v0 + 3.4, v1 - 4.2]) { const u = c0 + 3 + i * (c1 - c0 - 6) / 4, h = solo(u, v); L.gomo(u, v, .2, h - .3, .2, hc, es, LISO, 12); }
      // plataforma, faixas dos boxes e bancos
      for (let i = 0; i < 12; i++) { const u = c0 + 2 + (i + .5) * (c1 - c0 - 4) / 12, h = solo(u, -F - 3); L.bloco(u, -F - 3, h - .5, (c1 - c0 - 4) / 12 + .02, .64, 6, lin(0xa9a49a)); L.bloco(u, -F - 6.1, h - .5, (c1 - c0 - 4) / 12 + .02, .65, .25, am); if (i % 3 === 1) { L.bloco(u, -F - 1.6, h + .5, 1.8, .08, .5, a2); for (const s of [-.7, .7]) L.bloco(u + s, -F - 1.6, h + .1, .1, .42, .4, es); } }
      for (let i = 0; i <= 6; i++) { const u = c0 + 3 + i * (c1 - c0 - 6) / 6, h = solo(u, v0 + 5); for (let j = 0; j < 4; j++) { const v = v0 + 1 + j * 2.6, a = solo(u, v), b = solo(u, v + 2.6); L.o.face([L.P(u - .08, v, a + .05), L.P(u + .08, v, a + .05), L.P(u + .08, v + 2.6, b + .05), L.P(u - .08, v + 2.6, b + .05)], [0, 1, 0], am, LISO); } }
    }, [cx(q, -15.2, 17.8, -4.7, 4.7), ...Array.from({ length: 5 }, (_, i) => [-16.3 + i * 7.15, -20.85]).map(([u, v]) => cx(q, u - .25, u + .25, v - .25, v + .25))], { piso: "rua", alto: -.34, solto: true });
    poe("Estação Rodoviária de Campo Bom", "publico", q, -4.4, q.d / 2 + .14, 3.6, 3.3); M.limpos.push([...mundo(q, 0, -14), 20]);
  }

  // ================================================================ Campo Bom: brinquedos e fonte
  const chapa = (L, p, cor) => { const a = p[0], b = p[1], c = p[2], u = b.map((x, i) => x - a[i]), w = c.map((x, i) => x - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; if (Math.hypot(...n) < 1e-5) return; const uv = p.map((_, i) => [[0, 0], [1, 0], [1, 1], [0, 1], [.5, .5], [.5, 0]][i]); L.o.face(p, n, cor, LISO, uv); L.o.face(p, n.map(x => -x), cor, LISO, uv); };
  if (window.MTAIlhaMarcosDados?.soltos?.largo) {
    const q = { c: [7315.7, -883.9], n: [.95, .3], w: 9, d: 3 };
    feito("Dinossauro-escorregador · Largo Irmãos Vetter", q, (L, w, d, k) => {
      const ve = lin(0x2f7a45), v2 = lin(0x3f9558), es = lin(0x1f4a2c), P = (u, v, h) => L.P(u, v, h), arco = t => [-3 + 5.2 * t, 1.1 + Math.sin(Math.PI * (.12 + t * .8)) * 1.75]; L.gomo(0, 0, 7, .02, 7, .07, lin(0xd8c39a), LISO, 18);
      for (const v of [-.55, .55]) { const T = 10; for (let i = 0; i < T; i++) { const [a, h] = arco(i / T), [b, g] = arco((i + 1) / T); chapa(L, [P(a, v, Math.max(.7, h - 1.5)), P(b, v, Math.max(.7, g - 1.5)), P(b, v * .55, g), P(a, v * .55, h)], i % 2 ? ve : v2); } } for (let i = 0; i < 10; i++) { const [a, h] = arco(i / 10), [b, g] = arco((i + 1) / 10); chapa(L, [P(a, -.3, h), P(b, -.3, g), P(b, .3, g), P(a, .3, h)], ve); }
      for (const v of [-.42, 0, .42]) for (let i = 0; i < 12; i++) { const [a, h] = arco((i + .1) / 12), [b, g] = arco((i + .95) / 12), e = .32 + Math.sin(Math.PI * i / 11) * .42, x = (a + b) / 2 - (g - h) * .5; chapa(L, [P(a, v * .6, h), P(b, v * .6, g), P(x, v * 1.5, (h + g) / 2 + e)], v ? v2 : ve); }
      for (const [u, s] of [[-1.7, -1], [-1.7, 1], [1.1, -1], [1.1, 1]]) { chapa(L, [P(u - .45, s * .56, 1.7), P(u + .55, s * .56, 1.7), P(u + .35, s * .75, .05), P(u - .3, s * .75, .05)], ve); L.bloco(u, s * .75, 0, .85, .12, .5, es); L.bloco(u, s * .7, .05, .3, 1.5, .12, ve); }
      // cauda larga, que também é rampa, e o pescoço com o escorregador de metal
      chapa(L, [P(-2.9, -.5, 1.6), P(-2.9, .5, 1.6), P(-5.2, .12, .08), P(-5.2, -.12, .08)], ve); for (const v of [-.5, .5]) chapa(L, [P(-2.9, v, 1.6), P(-5.2, v * .25, .08), P(-2.9, v, .8)], v2); for (let i = 0; i < 6; i++) { const t = i / 6, u = -2.9 - 2.2 * t; chapa(L, [P(u, 0, 1.6 - 1.5 * t), P(u - .4, 0, 1.33 - 1.5 * t), P(u - .1, 0, 2 - 1.4 * t)], v2); }
      chapa(L, [P(2.1, -.32, 1.75), P(2.1, .32, 1.75), P(4.6, .32, .2), P(4.6, -.32, .2)], lin(0xb9c0c4)); for (const s of [-1, 1]) { chapa(L, [P(2.1, s * .36, 2.1), P(4.6, s * .36, .5), P(4.6, s * .36, .15), P(2.1, s * .36, 1.5)], ve); for (let i = 0; i < 6; i++) chapa(L, [P(3.4 + i * .2, s * .37, .95 - i * .124), P(3.6 + i * .2, s * .37, .83 - i * .124), P(3.48 + i * .2, s * .37, .66 - i * .124)], C.branco); L.bloco(2.9, s * .38, 1.45, .26, .26, .06, lin(0xc22a2a)); }
    }, [cx(q, -2.2, 1.7, -.8, .8)], { solto: true, piso: "frente", alto: .02 });
    // túnel de brincar: três cores, com os recortes de losango, círculo e triângulo
    const t = { c: [7152.5, -763.2], n: [-.09, -.996], w: 8, d: 2 };
    feito("Túnel de brincar · Praça Fernando Ferrari", t, (L) => {
      const am = lin(0xe9cf2f), ve = lin(0xc9242c), az = lin(0x1f4fae), r = 1.05, casca = (a, b, cor, furo) => { const n = 12; for (let i = 0; i < n; i++) { const g = Math.PI * i / n, h = Math.PI * (i + 1) / n, p = (x, u) => L.P(u, Math.cos(x) * r, .35 + Math.sin(x) * 1.2); if (furo && (i >= 1 && i <= 3 || i >= 8 && i <= 10)) { const m = (a + b) / 2, j = i < 6 ? i - 1 : 10 - i, e = furo[j]; chapa(L, [p(g, a), p(g, m - e), p(h, m - e), p(h, a)], cor); chapa(L, [p(g, m + e), p(g, b), p(h, b), p(h, m + e)], cor); } else chapa(L, [p(g, a), p(g, b), p(h, b), p(h, a)], cor); } for (const s of [-1, 1]) chapa(L, [L.P(a, s * r, -.1), L.P(b, s * r, -.1), L.P(b, s * r, .36), L.P(a, s * r, .36)], cor); };
      casca(-4, -2.4, am, [.25, .5, .25]); casca(-2.4, -.6, ve, [.35, .45, .4]); casca(1.6, 4, az, [.75, .5, .22]); for (const s of [-1, 1]) L.bloco(.5, s * 1.05, -.1, 2.2, 1.95, .08, ve); L.bloco(.5, 0, 1.8, 2.2, .1, 2.18, ve); for (const u of [-.55, 1.55]) for (const s of [-1, 1]) L.bloco(u, s * 1.02, 1.9, .07, .95, .07, az); for (const s of [-1, 1]) for (const h of [2.3, 2.8]) L.bloco(.5, s * 1.02, h, 2.1, .05, .05, az);
      for (const u of [.15, .85]) L.o.viga(L.P(u, 1.9, .02), L.P(u, 1.1, 1.95), .07, az); for (let i = 1; i < 6; i++) L.bloco(.5, 1.9 - i * .135, i * .32, .7, .05, .05, az);
    }, [cx(t, -4, 4, -1.1, 1.1)], { solto: true, piso: "frente", alto: .05 });
    // fonte da espiral: bacia de pastilha azul, a fita em caracol e as duas figuras que a sustentam
    const e = { c: [7170, -764.6], n: [-.09, -.996], w: 8, d: 8 };
    feito("Monumento ao Voluntariado", e, (L, w, d, k) => {
      const az = lin(0x3fa9e0), a2 = lin(0x7fc4e2), pe = lin(0xb9b2a4), fi = lin(0x3a4048); L.gomo(0, 0, 4, -.5, 4, .75, pe, LISO, 22); L.gomo(0, 0, 4.1, .75, 4.1, .85, lin(0xd0cabd), LISO, 22); L.gomo(0, 0, 3.6, .86, 3.6, .87, a2, LISO, 22); L.bloco(0, 0, .8, 1.5, .5, 1.5, pe); L.gomo(0, 0, .07, 1.2, .07, 4.4, fi, LISO, 8);
      const n = 44, g = i => i / n * Math.PI * 4.6, R = i => .75 + i / n * 1, y = i => 1.35 + i / n * 3.5, b = i => i > n - 8 ? .85 * (n - i) / 8 + .05 : .85; for (let i = 0; i < n; i++) { const p = (j, s) => L.P(Math.cos(g(j)) * R(j), Math.sin(g(j)) * R(j), y(j) + s * b(j)); chapa(L, [p(i, 0), p(i + 1, 0), p(i + 1, 1), p(i, 1)], az); }
      for (const s of [-1, 1]) { const u = s * 2.1; L.bloco(u, 0, .8, 1, .35, .8, pe); L.gomo(u, 0, .42, 1.1, .16, 2.4, fi, LISO, 8); L.gomo(u, 0, .16, 2.4, .3, 3.2, fi, LISO, 8); L.gomo(u, 0, .3, 3.2, .1, 3.5, fi, LISO, 8); L.gomo(u + s * .1, 0, .22, 3.5, .22, 3.9, fi, LISO, 8); for (const v of [-.2, .2]) L.o.viga(L.P(u, v, 3.2), L.P(u - s * .75, v, 4.3), .13, fi); }
      L.bloco(0, 4.4, 0, .9, 1, .5, fi); dizer(k, L, "MONUMENTO AO\nVOLUNTARIADO", 0, 4.67, .68, .8, .42, "#e6e6e2", "#26282c"); for (const [u, v] of [[-5.6, 2], [5.6, 2], [-5.6, -2], [5.6, -2]]) { L.bloco(u, v, .4, 1.8, .08, .5, lin(0x1f5fae)); L.bloco(u, v - .25, .5, 1.8, .5, .06, lin(0x1f5fae)); for (const s of [-.75, .75]) L.bloco(u + s, v, 0, .1, .75, .5, lin(0x1f5fae)); }
    }, [cx(e, -2.9, 2.9, -2.9, 2.9)], { solto: true, piso: "frente", alto: .03 });
    M.limpos.push([7315.7, -883.9, 9], [7152.5, -763.2, 7], [7170, -764.6, 8]);
  }
  return Object.freeze({});
})();
