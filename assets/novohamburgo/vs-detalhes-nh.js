/* Vale dos Sinos GTA — detalhes de Novo Hamburgo refeitos a partir de fotos livres do Wikimedia Commons (só como referência): os pilares pintados do Trensurb, o coreto da
   Praça da Bandeira, o obelisco e os marcos da Praça 20 de Setembro, a rosa de Lutero da Igreja dos Três Reis Magos, o Monumento ao Imigrante da Sociedade Aliança e a
   entrada do Grupo Sinos. Suposições: quais pilares são pintados (a curva depois da estação), o ponto do coreto na praça, o lugar do monumento no quarteirão do clube
   (Rua Oscar Emílio Müller, 49) e a posição da marquise do Grupo Sinos. Entra depois de vs-marcos-vale.js. */
window.VSDetalhesNH = (() => {
  "use strict";
  const M = window.MTAIlhaMarcos, D = window.MTAIlhaMarcosDados, OB = D?.obras ?? {}, X = M?.pecas?.vs, S = window.VSMarcosSul; if (!X || !S || !D.trem) return null;
  const { lin, C, LISO } = M.pecas, { dizer, vao } = X, { feito, cx, poe, mundo } = S.util, VIDRO = [8, 3], REBOCO = [8, 0], PEDRA = [11, 4];
  const cxs = L => (u0, u1, v0, v1, h0, h1, cor, cel = REBOCO, esc = 3) => L.bloco((u0 + u1) / 2, (v0 + v1) / 2, h0, u1 - u0, h1 - h0, v1 - v0, cor, cel, esc);
  const pontos = {};
  const UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
  /** Arbusto de vários tufos, em vez de uma bola só. */
  const moita = (L, u, v, r, i) => { for (let j = 0; j < 6; j++) { const g = j * 2.4 + i, e = j ? r * .55 : 0, q = r * (j ? .5 + (j * .37 % 1) * .22 : .72), x = u + Math.cos(g) * e, y = v + Math.sin(g) * e, h = j ? r * (.1 + (j * .61 % 1) * .3) : r * .45, c = lin([0x3f7a35, 0x4a8439, 0x356b30][(i + j) % 3]); for (const [a, b, d, f, t] of [[.7, -.6, 1, 0, .85], [1, 0, .8, .55, 1], [.8, .55, .03, .95, 1.2]]) L.gomo(x, y, q * a, h + q * b, q * d, h + q * f, c.map(z => z * t), LISO, 9); } };
  /** Polígono convexo de qualquer número de lados, em leque de triângulos. */
  const leque = (o, p, fora, cor) => { for (let i = 1; i < p.length - 1; i++) { const a = p[0], b = p[i], c = p[i + 1], x = [0, 1, 2].map(q => b[q] - a[q]), y = [0, 1, 2].map(q => c[q] - a[q]); if (Math.hypot(x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]) > 1e-5) o.face([a, b, c], fora, cor, LISO, UV); } };
  /** Recorta um polígono convexo [s, t] pelo retângulo 0..w × 0..h. */
  const recorta = (p, w, h) => { for (const [e, lim, sin] of [[0, 0, 1], [0, w, -1], [1, 0, 1], [1, h, -1]]) { const r = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], da = (a[e] - lim) * sin, db = (b[e] - lim) * sin; if (da >= 0) r.push(a); if (da >= 0 !== db >= 0) { const f = da / (da - db); r.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); } } p = r; if (p.length < 3) return []; } return p; };
  const disco = (r, n = 24, x = 0, y = 0, ry = r) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 2 * Math.PI) * r, y + Math.sin(i / n * 2 * Math.PI) * ry]);

  // ================================================================ pilares pintados do Trensurb
  {
    const P = D.trem.pilares.filter(q => q[2] >= 31 && q[2] <= 60), E = D.trem.eixo, W = 2.12, F = 1.7;
    const FAIXAS = [[0x1b2350, [[.2, 0x2f7fd0], [.5, 0x6cc0ee], [.8, 0xffffff], [1.1, 0xf2c62c], [1.4, 0xf08a24]]], [0xe4502e, [[-.4, 0x7a2458], [.1, 0x3a2a66], [.6, 0xc22a3a], [1.2, 0xf08a24]]], [0x274fae, [[0, 0x2f7fd0], [.45, 0xffffff], [.8, 0xf2c62c], [1.3, 0x1b2350]]], [0xf2c62c, [[0, 0xffffff], [.4, 0x2f7fd0], [.9, 0x1b2350], [1.5, 0x6cc0ee]]],
      [0x3a2a66, [[0, 0x7a2458], [.45, 0xc22a3a], [.9, 0xf08a24], [1.35, 0xf2c62c]]], [0xe4502e, [[0, 0xf08a24], [.4, 0xf2c62c], [.8, 0xffffff], [1.2, 0x6cc0ee]]], [0x1b2350, [[0, 0x2f7fd0], [.5, 0xf2c62c], [.9, 0xe4502e]]]];
    P.forEach((q, i) => {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], topo = E[q[2] * 3 + 2] - 3.32;
      feito("Pilares pintados do Trensurb", { c: [q[0], q[1]], n, w: W, d: F }, (L, w, d, k) => {
        const H = topo - L.y, o = L.o; if (H < 1.5) return;
        for (const [m, larg, lado] of [[[0, 1], W, 0], [[1, 0], F, 1], [[0, -1], W, 0], [[-1, 0], F, 1]]) {
          // s anda da esquerda para a direita de quem olha a face; e é a camada de tinta
          const pt = (s, t, e = 0) => { const x = (s - larg / 2), f = (lado ? W : F) / 2 + e; return L.P(m[1] * x + m[0] * f, -m[0] * x + m[1] * f, t); }, fora = [L.t[0] * m[0] + L.n[0] * m[1], 0, L.t[1] * m[0] + L.n[1] * m[1]];
          const tinta = (p, cor, e) => { const r = recorta(p, larg, H); if (r.length > 2) leque(o, r.map(([s, t]) => pt(s, t, e)), fora, lin(cor)); }, ret = (s0, t0, s1, t1, cor, e) => tinta([[s0, t0], [s1, t0], [s1, t1], [s0, t1]], cor, e);
          if (i < 2) {
            const c = larg / 2; ret(0, 0, larg, H, 0x8fd0ee, 0); ret(0, H * .62, larg, H, 0x6fbfe8, .008); ret(0, 0, larg, H * .28, 0x4fae3a, .008); for (let j = 0; j < 7; j++) { const s = larg * (j + .5) / 7; tinta([[s - .16, H * .27], [s + .16, H * .27], [s, H * .31]], 0x3d9a2e, .012); }
            if (!i) { const cores = [0xd9a21c, 0xc9302c, 0x2f8f6a, 0xe8dfc8, 0xb5272c]; cores.forEach((cor, j) => { const t = H * .3 + j * H * .062, x = c + (j % 2 ? .05 : -.06); ret(x - .62, t, x + .62, t + H * .056, cor, .016); ret(x - .56, t + H * .012, x + .64, t + H * .044, 0xf6efdc, .02); ret(x - .62, t + H * .008, x - .5, t + H * .05, cor, .024); }); const b0 = H * .61; ret(c - .06, b0, c + .06, b0 + H * .05, 0x6b4527, .016); for (let j = 0; j < 3; j++) { const t = b0 + H * (.04 + j * .075), g = .52 - j * .12; tinta([[c - g, t], [c, t], [c, t + H * .13]], 0x2f9a4a, .02 + j * .004); tinta([[c, t], [c + g, t], [c, t + H * .13]], 0x1f7a3a, .02 + j * .004); } }
            else { tinta([[c - .42, H * .2], [c + .42, H * .2], [c + .55, H * .44], [c - .55, H * .44]], 0xd23a6a, .016); ret(c - .6, H * .43, c + .6, H * .48, 0xe85a86, .02); for (const s of [-1, 1]) for (let j = 0; j < 3; j++) tinta([[c + s * .1 * j, H * .48], [c + s * (.3 + j * .12), H * .54], [c + s * (.22 + j * .1), H * .58 - j * .04]], j % 2 ? 0x2f9a4a : 0x4fae3a, .02); ret(c - .13, H * .5, c + .13, H * .62, 0x7f8a94, .024); tinta(disco(.46, 18, c, H * .72, .52), 0xf6cf3a, .028); tinta(disco(.3, 14, c - .06, H * .735, .34), 0xfbe58a, .032); for (let j = 0; j < 6; j++) { const g = (j + .5) / 6 * Math.PI, x = Math.cos(g), y = Math.sin(g); tinta([[c + x * .6 - y * .03, H * .72 + y * .66 + x * .03], [c + x * .6 + y * .03, H * .72 + y * .66 - x * .03], [c + x * .82, H * .72 + y * .9]], 0xffffff, .03); } }
          } else {
            // faixas diagonais que dobram a quina, uma face sobe e a outra desce
            const [fundo, L0] = FAIXAS[(i - 2) % FAIXAS.length], m0 = (lado ? -1 : 1) * (i % 2 ? 1 : -1) * 1.05, base = H * .12 + (m0 < 0 ? larg * 1.05 : 0); ret(0, 0, larg, H, fundo, 0);
            for (const rep of [0, 1]) for (const [t, cor] of L0) { const y = base + t * 1.5 + rep * H * .52, g = .62; tinta([[0, y], [larg, y + m0 * larg], [larg, y + g + m0 * larg], [0, y + g]], cor, .01 + (t + .5) * .006); }
          }
        }
      }, [], { solto: true, piso: "frente", alto: 0 });
    });
  }

  // ================================================================ coreto da Praça da Bandeira
  {
    const q = { c: [1107, -628], n: [-.45, -.893], w: 7, d: 7 };
    feito("Coreto da Praça da Bandeira", q, (L, w, d, k, o, y0) => {
      const br = lin(0xf3f2ec), be = lin(0xdedcd3), R = 3, H = 3.35, N = 8; L.gomo(0, 0, 3.5, y0, 3.5, .34, br, LISO, 16); L.gomo(0, 0, 3.5, .34, .02, .35, lin(0xb9b3a6), LISO, 16);
      L.bloco(0, 3.75, y0, 1.8, .18 - y0, .7, be); L.gomo(0, 0, .02, H, 3.95, H + .01, be, LISO, 24); L.gomo(0, 0, 3.95, H, 4, H + .3, br, LISO, 24); L.gomo(0, 0, 4, H + .3, 3.7, H + .42, br, LISO, 24); L.gomo(0, 0, 3.7, H + .42, .02, H + .5, be, LISO, 24);
      const pt = i => { const g = (i + .5) / N * 2 * Math.PI + Math.PI / 2 - Math.PI / N * 2; return [Math.cos(g) * R, Math.sin(g) * R]; };
      for (let i = 0; i < N; i++) { const [a, b] = pt(i), [c, e] = pt(i + 1); L.gomo(a, b, .17, .34, .15, H, br, LISO, 4); if ((b + e) / 2 > R * .8) continue; for (const h of [.46, 1.12]) o.viga(L.P(a, b, h), L.P(c, e, h), .09, br); const p = (f, h) => L.P(a + (c - a) * f, b + (e - b) * f, h); for (let j = 0; j < 5; j++) { o.viga(p(j / 5, .46), p((j + 1) / 5, 1.12), .035, br); o.viga(p(j / 5, 1.12), p((j + 1) / 5, .46), .035, br); } }
      for (const [u, v, r] of [[-5.6, 1.5, .8], [5.4, 2.4, .7], [5.8, -2.6, .9], [-5, -3.6, .75]]) moita(L, u, v, r, u + 9 | 0);
    }, Array.from({ length: 7 }, (_, i) => { const g = (i + 1) / 8 * 2 * Math.PI + Math.PI / 2, u = Math.cos(g) * 2.8, v = Math.sin(g) * 2.8; return cx(q, u - .5, u + .5, v - .5, v + .5); }), { solto: true, piso: "frente", alto: .05 });
    M.limpos.push([1107, -628, 9]); pontos.coreto = q;
  }

  // ================================================================ Praça 20 de Setembro: obelisco, calçada portuguesa, globo do Lions e pedra do Rotary
  {
    const q = { c: [599, -365.6], n: [-.24, -.971], w: 12, d: 12 };
    feito("Obelisco da Praça 20 de Setembro", q, (L, w, d, k, o, y0) => {
      const ro = lin(0xa9604f), r2 = lin(0x96513f), ci = lin(0x9a9a96), br = lin(0xc9c5b8), pr = lin(0x3c3f42), solo = (u, v) => { const p = L.P(u, v); return k.solo(p[0], p[2]) - L.y; };
      // calçada em ondas brancas e pretas, colada no terreno
      const N = 32, RS = Array.from({ length: 13 }, (_, i) => 5.6 + i * .7); for (let j = 0; j < 12; j++) for (let i = 0; i < N; i++) { const p = (a, r) => { const g = a / N * 2 * Math.PI, u = Math.cos(g) * r, v = Math.sin(g) * r; return L.P(u, v, solo(u, v) + .13); }, onda = x => Math.sin(x * .75) * 1.1, g0 = onda(j), g1 = onda(j + 1), cor = (i >> 2) % 2 ? br : pr; o.face([p(i + g0, RS[j]), p(i + 1 + g0, RS[j]), p(i + 1 + g1, RS[j + 1]), p(i + g1, RS[j + 1])], [0, 1, 0], cor, PEDRA, [[0, 0], [1, 0], [1, .7], [0, .7]]); }
      // canteiro redondo cortado pelos dois acessos
      const M2 = 28; for (let i = 0; i < M2; i++) { const g = (i + .5) / M2 * 2 * Math.PI, u = Math.cos(g), v = Math.sin(g); if (Math.abs(u) * 5 < .95) continue; const a = i / M2 * 2 * Math.PI, b = (i + 1) / M2 * 2 * Math.PI, p = (x, r, h) => L.P(Math.cos(x) * r, Math.sin(x) * r, h), f = [L.t[0] * u + L.n[0] * v, 0, L.t[1] * u + L.n[1] * v];
        o.face([p(a, 5.6, y0), p(b, 5.6, y0), p(b, 5.6, .55), p(a, 5.6, .55)], f, ci, PEDRA); o.face([p(a, 5.6, .55), p(b, 5.6, .55), p(b, 5.15, .55), p(a, 5.15, .55)], [0, 1, 0], ci); o.face([p(a, 5.15, .46), p(b, 5.15, .46), p(b, 1.9, .5), p(a, 1.9, .5)], [0, 1, 0], lin(0x3f6a2c));
        for (let j = 0; j < 7; j++) { const x = a + (b - a) * ((j * .37) % 1), r = 2.4 + (j * .618 % 1) * 2.6, U = Math.cos(x) * r, V = Math.sin(x) * r; if (Math.abs(U) < 1.1) continue; L.gomo(U, V, .22, .46, .08, .74, lin(j % 2 ? 0x4b7d33 : 0x3d6d2c), LISO, 5); L.gomo(U, V, .1, .72, .02, .84, lin([0xf08a24, 0xf2c62c, 0xe4502e][(i + j) % 3]), LISO, 5); } }
      for (const s of [-1, 1]) for (const e of [-1, 1]) L.bloco(s * 1.05, e * 3.5, y0, .22, .55 - y0, 4, ci); for (const e of [-1, 1]) L.bloco(0, e * 3.6, y0, 1.9, .06 - y0, 4.2, lin(0xb58a78), PEDRA);
      // pedestal em degraus, pedestal com placas, moldura e agulha
      L.bloco(0, 0, y0, 3, .42 - y0, 3, r2); L.bloco(0, 0, .42, 2.4, .36, 2.4, ro); L.bloco(0, 0, .78, 1.9, .36, 1.9, r2); L.bloco(0, 0, 1.14, 1.3, 1.5, 1.3, ro); L.bloco(0, 0, 2.64, 1.6, .16, 1.6, r2); L.bloco(0, 0, 2.8, 1.36, .22, 1.36, ro); L.gomo(0, 0, .62, 3.02, .38, 8.6, ro, LISO, 4); L.gomo(0, 0, .38, 8.6, .01, 9.3, r2, LISO, 4);
      L.placa(-.4, .4, .66, 1.6, 2.2, lin(0xc9c3b4), LISO); for (let i = 0; i < 4; i++) L.placa(-.32, .32, .665, 1.7 + i * .12, 1.73 + i * .12, lin(0x55504a), LISO);
      // globo do Lions: esfera de arcos presa em três hastes
      { const gu = -11, gv = 9, g0 = solo(gu, gv), az = lin(0x8f9aa2), am = lin(0xe0b52a), R = 1.05, y = g0 + 2.5, e = (a, b) => L.P(gu + Math.cos(a) * Math.cos(b) * R, gv + Math.sin(a) * Math.cos(b) * R, y + Math.sin(b) * R); for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) o.viga(e(i * Math.PI / 3, -Math.PI / 2 + j * Math.PI / 8), e(i * Math.PI / 3, -Math.PI / 2 + (j + 1) * Math.PI / 8), .05, az); for (const b of [-.6, 0, .6]) for (let j = 0; j < 14; j++) o.viga(e(j * Math.PI / 7, b), e((j + 1) * Math.PI / 7, b), .05, b ? az : am); for (let i = 0; i < 3; i++) { const g = i * 2 * Math.PI / 3; o.viga(L.P(gu + Math.cos(g) * 1.5, gv + Math.sin(g) * 1.5, g0 - .2), L.P(gu + Math.cos(g) * .7, gv + Math.sin(g) * .7, y - .4), .11, az); } L.bloco(gu, gv + 2.1, g0 - .3, 1.1, 1.3, .4, C.branco); dizer(k, L, "LIONS CLUBE\n50 ANOS", gu, gv + 2.32, g0 + .65, .9, .45, "#f3f2ec", "#1d3f8f"); }
      { const ru = 11, rv = 9, r0 = solo(ru, rv); L.bloco(ru, rv, r0 - .3, 1.5, 1.75, .5, lin(0xc08a80), PEDRA); L.bloco(ru, rv, r0 - .3, 2, .5, 1, ci); dizer(k, L, "ROTARY\nINTERNACIONAL\n100 ANOS", ru, rv + .27, r0 + .85, 1.2, .75, "#c08a80", "#2b2320"); }
      for (let i = 0; i < 6; i++) { const g = (i + .5) / 6 * 2 * Math.PI + .26, u = Math.cos(g) * 15.2, v = Math.sin(g) * 15.2, h = solo(u, v), c = Math.cos(g), s = Math.sin(g), P = (a, b, e) => L.P(u - s * a + c * b, v + c * a + s * b, h + e); for (const e of [-.7, .7]) o.viga(P(e, 0, -.1), P(e, 0, .42), .1, C.escuro); for (const b of [-.18, 0, .18]) o.viga(P(-.9, b, .45), P(.9, b, .45), .12, lin(0xb0633a)); for (const e of [.65, .85]) o.viga(P(-.9, .28, e), P(.9, .28, e), .11, lin(0xb0633a)); }
    }, [cx(q, -1.5, 1.5, -1.5, 1.5), cx(q, 1.1, 5, -2.6, 2.6), cx(q, -5, -1.1, -2.6, 2.6), cx(q, -11.7, -10.3, 8.4, 11.3), cx(q, 10, 12, 8.6, 9.4)], { solto: true, piso: "frente", alto: .04 });
    pontos.obeliscosetembro = q; M.limpos.push([599, -365.6, 15.5], [...mundo(q, -11, 10), 3], [...mundo(q, 11, 9), 3]);
  }

  // ================================================================ rosa de Lutero, no gramado da Igreja dos Três Reis Magos
  if (OB.reis) {
    const q = { c: [2178.5, -1318], n: [.08, -.997], w: 7, d: 6.4 };
    feito("Rosa de Lutero · Igreja dos Três Reis Magos", q, (L, w, d, k, o) => {
      const R = 3.35, ti = .4, h0 = .28 + Math.sin(ti) * R, solo = (u, v) => { const p = L.P(u, v); return k.solo(p[0], p[2]) - L.y; }, P = (x, y, e = 0) => L.P(x, -y * Math.cos(ti) + e * Math.sin(ti), h0 + y * Math.sin(ti) + e * Math.cos(ti)), fora = [L.n[0] * Math.sin(ti), Math.cos(ti), L.n[1] * Math.sin(ti)], tinta = (p, cor, e) => leque(o, p.map(([x, y]) => P(x, y, e)), fora, lin(cor));
      const N = 36, borda = disco(R, N); for (let i = 0; i < N; i++) { const a = borda[i], b = borda[(i + 1) % N], A = P(...a), B = P(...b), m = [(a[0] + b[0]) / 2 / R, -(a[1] + b[1]) / 2 / R], f = [L.t[0] * m[0] + L.n[0] * m[1], .3, L.t[1] * m[0] + L.n[1] * m[1]], pe = ([x, y]) => { const u = x * 1.28, v = -y * Math.cos(ti) * 1.28; return L.P(u, v, solo(u, v) - .1); }; o.face([A, B, pe(b), pe(a)], f, lin(0x4f7d35), [9, 0], [[0, 0], [.3, 0], [.3, .5], [0, .5]]); }
      tinta(borda, 0xf2e04a, 0); tinta(disco(R * .88, N), 0x3f8fd6, .02); const gira = (g, l) => l.map(([x, y]) => [x * Math.cos(g) - y * Math.sin(g), x * Math.sin(g) + y * Math.cos(g)].map(z => z * R));
      for (let i = 0; i < 5; i++) { const g = i * 2 * Math.PI / 5; for (const s of [-1, 1]) tinta(gira(g, [[0, .2], [s * .3, .36], [s * .46, .58], [s * .4, .72], [s * .2, .8], [0, .72]]), 0xf6f6f2, .04); tinta(gira(g + Math.PI / 5, [[-.05, .5], [.05, .5], [.02, .84], [-.02, .84]]), 0x4fae5a, .05); } tinta(disco(R * .42, 20), 0xf6f6f2, .045);
      for (const s of [-1, 1]) tinta([[0, -.36], [s * .17, -.2], [s * .32, .02], [s * .34, .16], [s * .26, .28], [s * .13, .29], [0, .19]].map(p => p.map(z => z * R)), 0xb5202c, .06); tinta([[-.035, -.17], [.035, -.17], [.035, .18], [-.035, .18]].map(p => p.map(z => z * R)), 0x17181a, .08); tinta([[-.12, .03], [.12, .03], [.12, .1], [-.12, .1]].map(p => p.map(z => z * R)), 0x17181a, .08);
    }, [cx(q, -2.6, 2.6, -2.8, 1.6)], { solto: true, piso: "frente", alto: .02 });
    M.limpos.push([2178.5, -1318, 7]);
  }

  // ================================================================ Monumento ao Imigrante (1927), na Sociedade Aliança: torre-mirante sobre a colunata de oito colunas
  {
    const q = { c: [2071, -1609], n: [.11, -.994], w: 13, d: 13 };
    feito("Monumento ao Imigrante · Sociedade Aliança", q, (L, w, d, k, o, y0) => {
      const br = lin(0xefece2), ro = lin(0xdb7f74), r2 = lin(0xc56a60), ol = lin(0x9b9f7e), ci = lin(0xb9bcae), ju = lin(0xa85a52), H = 6.1, T = 15.6;
      L.gomo(0, 0, 6.6, y0, 6.6, .8, ci, LISO, 8); L.gomo(0, 0, 6.6, .8, .02, .81, lin(0xa7a99b), LISO, 8); for (let i = 0; i < 4; i++) L.bloco(0, 6.05 + (4 - i) * .32, y0, 3.8, .16 + i * .16 - y0, .66, ci);
      L.gomo(0, 0, 3.75, .8, 3.75, H, br, LISO, 8); for (let i = 0; i < 8; i++) { const g = (i + .5) / 8 * 2 * Math.PI, u = Math.cos(g) * 5.65, v = Math.sin(g) * 5.65; L.bloco(u, v, .8, .95, .16, .95, r2); L.gomo(u, v, .44, .96, .4, 1.14, ro, LISO, 14); L.gomo(u, v, .39, 1.14, .31, H - .42, ro, LISO, 14); L.gomo(u, v, .31, H - .42, .5, H - .18, ro, LISO, 14); L.bloco(u, v, H - .18, .98, .18, .98, r2); }
      L.gomo(0, 0, .02, H, 6.6, H + .01, lin(0xcfccc0), LISO, 8); L.gomo(0, 0, 6.6, H, 6.6, H + 1.45, ci, LISO, 8); L.gomo(0, 0, 6.6, H + 1.45, 6.2, H + 1.6, ol, LISO, 8); L.gomo(0, 0, 6.2, H + 1.6, .02, H + 1.75, ol, LISO, 8);
      // porta branca de duas folhas na moldura rosa, com as duas placas em alemão
      const f = 3.75 * Math.cos(Math.PI / 8), B = cxs(L); B(-1.35, 1.35, f - .2, f + .16, .8, 4.55, ro); o.face([L.P(-1.5, f + .17, 4.55), L.P(1.5, f + .17, 4.55), L.P(0, f + .17, 5.35)], [L.n[0], 0, L.n[1]], r2, LISO, UV); for (const s of [-1, 1]) { o.viga(L.P(s * 1.55, f + .12, 4.55), L.P(0, f + .12, 5.4), .14, ro); B(s * 1.02 - .17, s * 1.02 + .17, f + .16, f + .2, 1.2, 3.8, br); } B(-1.5, 1.5, f, f + .24, 4.45, 4.6, r2);
      B(-.75, .75, f + .16, f + .2, .82, 3.45, br); L.placa(-.62, .62, f + .21, .84, 3.3, lin(0xe4e1d6), LISO); for (const s of [-1, 1]) { L.placa(s * .32 - .2, s * .32 + .2, f + .22, 2.55, 3.1, lin(0x2b3238), LISO); L.placa(s * .32 - .2, s * .32 + .2, f + .22, 1, 2.3, br, LISO); } L.placa(-.012, .012, f + .23, .84, 3.3, lin(0x8b887c), LISO);
      dizer(k, L, "DEUTSCHE SIEDELUNG", 0, f + .22, 4.08, 2.1, .36, "#efece2", "#3a3530"); dizer(k, L, "100 JAHRE", 0, f + .23, 4.86, 1.1, .3, "#efece2", "#3a3530");
      // corpo da torre: quadrado de cantos arredondados que afina para cima, com painéis de almofadas rosa
      const anel = (m, r, h) => { const p = []; for (let c = 0; c < 4; c++) for (let j = 0; j <= 4; j++) { const g = c * Math.PI / 2 + j * Math.PI / 8, s = [[1, 1], [-1, 1], [-1, -1], [1, -1]][c]; p.push([s[0] * (m - r) + Math.cos(g) * r, s[1] * (m - r) + Math.sin(g) * r, h]); } return p; };
      const pele = (a, b, cor) => { for (let i = 0; i < a.length; i++) { const j = (i + 1) % a.length, u = (a[i][0] + a[j][0]) / 2, v = (a[i][1] + a[j][1]) / 2; o.face([L.P(...a[i]), L.P(...a[j]), L.P(...b[j]), L.P(...b[i])], [L.t[0] * u + L.n[0] * v, a[i][0] ** 2 + a[i][1] ** 2 - b[i][0] ** 2 - b[i][1] ** 2 > 0 ? .4 * (b[i][2] - a[i][2] < .3 ? 40 : 1) : 0, L.t[1] * u + L.n[1] * v], cor); } };
      const h1 = H + 1.6, m0 = 4.1, m1 = 3.35, meio = h => m0 + (m1 - m0) * (h - h1) / (T - h1); pele(anel(m0, 1.2, h1), anel(m1, 1.1, T), br);
      for (let l = 0; l < 4; l++) { const P = (u, h, e) => { const v = meio(h) + e; return l === 0 ? L.P(u, v, h) : l === 1 ? L.P(v, -u, h) : l === 2 ? L.P(-u, -v, h) : L.P(-v, u, h); }, n = [[0, 1], [1, 0], [0, -1], [-1, 0]][l], fora = [L.t[0] * n[0] + L.n[0] * n[1], .1, L.t[1] * n[0] + L.n[1] * n[1]], F = (u0, u1, a, b, e, cor, c0 = u0, c1 = u1) => o.face([P(u0, a, e), P(u1, a, e), P(c1, b, e), P(c0, b, e)], fora, cor);
        for (const s of [-1, 1]) { const a = s * 2.35, b = s * 1.9, g = .5; F(a - g, a + g, h1 + .05, T - .1, .06, ro, b - g, b + g); for (let i = 0; i < 11; i++) { const h = h1 + .5 + i * .66, c = a + (b - a) * (h - h1) / (T - h1); F(c - g, c + g, h, h + .05, .075, ju); const z = c + (i % 2 ? .16 : -.16); F(z - .025, z + .025, h, h + .66 > T ? T - .1 : h + .66, .075, ju); } }
        F(-.62, .62, T - 3.2, T - 1.7, .06, C.branco); F(-.5, .5, T - 3.08, T - 1.82, .075, lin(0x2b3238)); for (const u of [-.17, .17]) F(u - .025, u + .025, T - 3.08, T - 1.82, .09, br); F(-.5, .5, T - 2.35, T - 2.3, .09, br); for (let i = 0; i < 4; i++) F(-1.3, 1.3, T - .8 + i * .18, T - .72 + i * .18, .07, ci); }
      pele(anel(m1 + .2, 1.2, T), anel(m1 + .25, 1.2, T + .25), ol); pele(anel(m1 + .12, 1.2, T + .25), anel(m1 + .05, 1.2, T + 1.5), ol); pele(anel(m1 + .25, 1.2, T + 1.5), anel(m1 + .25, 1.2, T + 1.7), ol); L.gomo(0, 0, 4.1, T + 1.6, 1.9, T + 1.95, ol, LISO, 12); L.gomo(0, 0, 1.95, T + 1.9, 1.75, T + 2.7, br, LISO, 12); L.gomo(0, 0, 1.75, T + 2.7, 1.2, T + 2.9, br, LISO, 12);
      L.bloco(0, 0, T + 2.9, 1.9, .5, 1.9, br); for (const [u, v] of [[-.75, -.75], [.75, -.75], [-.75, .75], [.75, .75]]) L.gomo(u, v, .16, T + 3.4, .14, T + 4.1, ro, LISO, 10); L.bloco(0, 0, T + 4.1, 2.1, .22, 2.1, r2); L.bloco(0, 0, T + 4.32, 1.8, .14, 1.8, ro); L.gomo(0, 0, .035, T + 4.4, .02, T + 7, C.escuro, LISO, 6);
      for (const [u, v, r] of [[-8.4, 5, 1], [-8.8, 2.4, 1.1], [8.4, 5, .9]]) moita(L, u, v, r, u + 9 | 0);
      // cadeiras brancas do clube
      for (const [u, v, g] of [[8.6, -3.2, .4], [9.6, -4.6, 1.8], [-8.6, -3.8, 2.6]]) { const h = k.solo(...[L.P(u, v)[0], L.P(u, v)[2]]) - L.y; L.bloco(u, v, h + .4, .5, .06, .5, C.branco, LISO); L.bloco(u, v - .24, h + .44, .5, .5, .05, C.branco, LISO); for (const a of [-.2, .2]) for (const b of [-.2, .2]) L.bloco(u + a, v + b, h - .05, .05, .47, .05, C.branco, LISO); }
    }, [cx(q, -3.6, 3.6, -3.6, 3.3), ...Array.from({ length: 8 }, (_, i) => { const g = (i + .5) / 8 * 2 * Math.PI, u = Math.cos(g) * 5.65, v = Math.sin(g) * 5.65; return cx(q, u - .35, u + .35, v - .35, v + .35); })], { solto: true, piso: "frente", alto: .1 });
    M.limpos.push([2071, -1609, 11]); pontos.monimigrante = q;
  }

  // ================================================================ Grupo Sinos: marquise cinza com o 99, rotunda de vidro e o totem no gramado
  {
    const q = { c: [-973.4, 2032.2], n: [-.2221, .975], w: 26, d: 4 };
    feito("Grupo Sinos · Jornal NH", q, (L, w, d, k, o, y0) => {
      const ci = lin(0xb7babb), c2 = lin(0x9da1a3), es = lin(0x33383c), pe = lin(0x82888b), B = cxs(L), H = 3.7, solo = (u, v) => { const p = L.P(u, v); return k.solo(p[0], p[2]) - L.y; };
      // piso e fechamento de vidro sob a marquise
      B(-12.6, 6, -2, 7.4, y0 - .6, .03, lin(0xc9c7bf), PEDRA); B(-12.5, 4.5, -2, .2, .03, H, c2); L.placa(-11.6, 4.4, .22, .05, H - .05, C.um, VIDRO); for (let i = 0; i <= 8; i++) L.bloco(-11.6 + i * 2, .26, .03, .09, H, .12, es);
      const cu = 7.2, cv = 2.6, N = 28; L.gomo(cu, cv, 5.2, y0 - .6, 5.2, .1, lin(0xc9c7bf), LISO, N); for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI, b = (i + 1) / N * 2 * Math.PI, p = (g, r, h) => L.P(cu + Math.cos(g) * r, cv + Math.sin(g) * r, h), m = (a + b) / 2, f = [L.t[0] * Math.cos(m) + L.n[0] * Math.sin(m), 0, L.t[1] * Math.cos(m) + L.n[1] * Math.sin(m)]; o.face([p(a, 4.7, .1), p(b, 4.7, .1), p(b, 4.7, H), p(a, 4.7, H)], f, C.um, VIDRO); if (i % 2 === 0) o.viga(p(a, 4.74, .1), p(a, 4.74, H), .08, es); o.face([p(a, 6.4, H), p(b, 6.4, H), p(b, 6.4, H + 1.35), p(a, 6.4, H + 1.35)], f, ci); if (i % 4 === 0) o.viga(p(a, 6.41, H), p(a, 6.41, H + 1.35), .03, pe); }
      L.gomo(cu, cv, .02, H - .01, 6.4, H, lin(0xd9d9d4), LISO, N); L.gomo(cu, cv, 6.4, H + 1.35, .02, H + 1.4, pe, LISO, N);
      // braço da marquise, de borda inclinada, que sobe até o pilar alto
      const A = [[-13, -1.8], [cu, -1.8], [cu, cv + 6.35], [2.6, 6.6], [-4, 7.4], [-13, 9.4]], hb = [0, 0, 0, .3, .6, .9], sobe = (i, h) => L.P(A[i][0], A[i][1], h + (h > H + .5 ? hb[i] : hb[i] * .5)); leque(o, A.map((_, i) => sobe(i, H)), [0, -1, 0], lin(0xd9d9d4)); leque(o, A.map((_, i) => sobe(i, H + 1.35)), [0, 1, 0], pe); for (let i = 2; i < 6; i++) { const j = (i + 1) % 6, a = A[i], b = A[j], nx = -(b[1] - a[1]), ny = b[0] - a[0], s = nx * ((a[0] + b[0]) / 2 + 3) + ny * ((a[1] + b[1]) / 2 - 3) < 0 ? -1 : 1; o.face([sobe(i, H), sobe(j, H), sobe(j, H + 1.35), sobe(i, H + 1.35)], [(L.t[0] * nx + L.n[0] * ny) * s, 0, (L.t[1] * nx + L.n[1] * ny) * s], ci); }
      B(-12.6, -11.4, 6.6, 8.2, solo(-12, 7.4) - .4, 10.5, pe); dizer(k, L, "99", -10.4, 8.98, H + 1.2, 1.7, 1.1, "#b7babb", "#f6f6f2");
      for (const u of [-9, -7.4, -2.4, -.8, 2.6]) { L.gomo(u, 5.4, .22, .03, .36, .95, C.branco, LISO, 4); L.gomo(u, 5.4, .34, .9, .42, 1.3, lin(0x3f7a35), LISO, 7); L.gomo(u, 5.4, .42, 1.3, .03, 1.8, lin(0x4f8a3c), LISO, 7); }
      // totem: painel grafite com o nome e o polígono colorido atrás
      const tu = -2.5, tv = 14.6, h = solo(tu, tv); for (const u of [-2.6, 1.7]) L.bloco(tu + u, tv, h - .3, .16, 1.6, .16, es); B(tu - 3.3, tu + 2.3, tv - .14, tv + .14, h + 1.2, h + 2.9, lin(0x4b5054)); dizer(k, L, "GRUPO SINOS", tu - .5, tv + .16, h + 2.05, 5.2, 1.1, "#4b5054", "#ffffff");
      const T = [[1.3, .5, 0xf0a030], [2.5, .5, 0xe4602e], [3.1, 1.6, 0xd23a6a], [2.7, 2.2, 0x8a5ab0], [3.4, 3.3, 0x3f7fd0], [2.3, 3.7, 0x3fb0c0], [1.5, 2.9, 0x4fae5a]]; for (const s of [-1, 1]) T.forEach((p, i) => { const r = T[(i + 1) % T.length]; leque(o, [[2.2, 2.1], p, r].map(([x, y]) => L.P(tu + x, tv - .2 + s * .04, h + y)), L.n[0] || L.n[1] ? [L.n[0] * s, 0, L.n[1] * s] : [0, 0, s], lin(p[2])); });
    }, [cx(q, -12.5, -4.6 - 1.6, -2, .2), cx(q, -4.6 + 1.6, 3, -2, .2), cx(q, 3.6, 10.8, -1, 6.2), cx(q, -12.6, -11.4, 6.6, 8.2), cx(q, -5.8, .7, 14.3, 14.9)], { solto: true, piso: "frente", alto: .1 });
    poe("Redação do Jornal NH · Grupo Sinos", "escritorio", q, -4.6, .3, 3.2, 3); S.portas[S.portas.length - 1].planta = "redacao"; pontos.gruposinos = q; M.limpos.push([...mundo(q, -3, 6), 13], [...mundo(q, -2, 14.6), 5], [...mundo(q, 6, -12), 17], [...mundo(q, -8, -12), 17]);
  }
  return Object.freeze({ pontos });
})();
