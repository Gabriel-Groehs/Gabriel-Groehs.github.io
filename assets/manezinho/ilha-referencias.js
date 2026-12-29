/* Floripa TA — lugares de referência com modelo próprio: estádios, aeroporto, rodoviária, terminal do Centro, CentroSul,
   Assembleia, Hospital de Caridade, fortaleza da Ponta Grossa e lojas Havan.
   Plantas do OSM (ilha/referencias.js), volumes feitos aqui, letreiros em texto simples, sem logotipo.
   O terreno e a retirada do prédio genérico ficam em ilha-obras.js; o motor chama erguer() quando o ladrilho chega. */
window.MTAIlhaReferencias = (() => {
  "use strict";
  const P = window.MTAIlhaPredios, dados = window.MTAIlhaReferenciasDados;
  if (!P || !dados) return undefined;
  const { obra, contorno, afasta, por, no, materiais, texto, noturnos } = P, TAU = Math.PI * 2, UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const BRANCO = 0xf1efe8, CONC = 0xa9a49a, CONCE = 0x7d7970, VID = 0x2c6476, VIDE = 0x1b4350, ESC = 0x2b2d31, TELHA = 0xa8512f, CHAO = 0xb4afa4;
  const eixo = q => { const t = [Math.cos(q.ang), Math.sin(q.ang)]; return [[q.x, q.z], t, [-t[1], t[0]]]; };
  const lista = dados.map(([id, x, z, hl, hw, ang, y, desnivel, c, alto]) => ({ id, x, z, hl, hw, ang, y, desnivel, alto, c: c[0], furo: c[1], furos: c.slice(1) }));
  const caixa = (q, s0, s1, f0, f1, y0, y1) => { const [O, t, n] = eixo(q); return [...no(O, t, n, (s0 + s1) / 2, (f0 + f1) / 2), Math.abs(s1 - s0) / 2, Math.abs(f1 - f0) / 2, q.ang, q.y + y0, q.y + y1]; };
  const arestas = (c, f) => c.forEach((a, i) => { const b = c[(i + 1) % c.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > .3) f(a, [(b[0] - a[0]) / L, (b[1] - a[1]) / L], [(b[1] - a[1]) / L, (a[0] - b[0]) / L], L, i); });
  /** Placa vertical sobre uma aresta: de d0 a d1 ao longo dela, afastada `e`. */
  const placa = (o, m, a, u, n, d0, d1, y0, y1, e, cor, uv) => { const p = d => [a[0] + u[0] * d + n[0] * e, a[1] + u[1] * d + n[1] * e], q = p(d0), r = p(d1); o.face(m, [[q[0], y0, q[1]], [r[0], y0, r[1]], [r[0], y1, r[1]], [q[0], y1, q[1]]], [n[0], 0, n[1]], cor, uv); };
  /** Barra (pilar, montante) saliente de uma aresta. */
  const barra = (o, m, a, u, n, d, l, y0, y1, e, cor) => { placa(o, m, a, u, n, d - l, d + l, y0, y1, e, cor); for (const k of [-1, 1]) { const p = [a[0] + u[0] * (d + k * l), a[1] + u[1] * (d + k * l)]; o.face(m, [[p[0], y0, p[1]], [p[0] + n[0] * e, y0, p[1] + n[1] * e], [p[0] + n[0] * e, y1, p[1] + n[1] * e], [p[0], y1, p[1]]], [u[0] * k, 0, u[1] * k], cor); } };
  /** Tubo entre dois pontos quaisquer (s, y, f). */
  function cano(o, m, a, b, r0, r1, cor, lados = 10) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, w = d.map(v => v / L), x = Math.abs(w[1]) < .9 ? [0, 1, 0] : [1, 0, 0], cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], n1 = cr(w, x), l1 = Math.hypot(...n1), u = n1.map(v => v / l1), v = cr(w, u);
    for (let i = 0; i < lados; i++) { const p = k => { const g = k / lados * TAU; return [0, 1, 2].map(j => u[j] * Math.cos(g) + v[j] * Math.sin(g)); }, c = p(i), e = p(i + 1), at = (q, k, r) => q.map((z, j) => z + k[j] * r); o.face(m, [at(a, c, r0), at(a, e, r0), at(b, e, r1), at(b, c, r1)], [0, 1, 2].map(j => c[j] + e[j]), cor); }
  }
  /** Letreiro de texto na frente (f+), centrado em s. */
  function letreiro(k, o, linhas, s, f, y0, y1, larg, fundo, tinta) { const h = y1 - y0, m = texto(k, linhas, fundo, tinta, 2048, Math.max(64, Math.round(2048 * h / larg / 8) * 8), "Arial,sans-serif"); o.face(m, [[s - larg / 2, y0, f], [s + larg / 2, y0, f], [s + larg / 2, y1, f], [s - larg / 2, y1, f]], [0, 0, 1], 0xffffff, UV); }
  const acende = (G, piso = .35) => { const l = G.children.filter(q => q.name === "luz"); for (const m of l) { m.castShadow = false; m.visible = false; } noturnos.push(h => { for (const m of l) m.visible = h > piso; }); };
  function onibus(o, M, g, s, f, aoLongo, cor) {
    const c = (a0, a1, y0, y1, b0, b1, m, k) => aoLongo ? o.caixa(m, s + a0, s + a1, g + y0, g + y1, f + b0, f + b1, k) : o.caixa(m, s + b0, s + b1, g + y0, g + y1, f + a0, f + a1, k);
    c(-6, 6, .42, 3.2, -1.25, 1.25, M.massa, cor); c(-5.9, 6.03, 1.45, 2.65, -1.27, 1.27, M.vidro, 0x16242b); c(-5.6, 5.4, 3.2, 3.42, -1, 1, M.massa, 0xe9e9e6); c(-6.02, 6.02, .42, .7, -1.27, 1.27, M.massa, 0x33363a);
    for (const a of [-3.6, 3.7]) for (const b of [-1.28, 1.02]) c(a - .48, a + .48, 0, .96, b, b + .26, M.massa, 0x141416);
  }

  // ---------------------------------------------------------------- estádio: arquibancada em degraus, campo marcado, cobertura e refletores
  const RAIOS = 96;
  function raioAte(c, g) { const dx = Math.cos(g), dy = Math.sin(g); let r = 0; c.forEach((a, i) => { const b = c[(i + 1) % c.length], ex = b[0] - a[0], ey = b[1] - a[1], D = dx * ey - dy * ex; if (Math.abs(D) < 1e-9) return; const t = (a[0] * ey - a[1] * ex) / D, w = (a[0] * dy - a[1] * dx) / D; if (t > 0 && w >= -.001 && w <= 1.001) r = Math.max(r, t); }); return r; }
  const vao = i => { const g = (i % RAIOS + .5) / RAIOS; return Math.min(Math.abs(g), Math.abs(g - .5), Math.abs(g - 1)) < .013; };
  function anel(q) { const l = []; for (let i = 0; i <= RAIOS; i++) { const g = i / RAIOS * TAU, a = raioAte(q.furo, g) + 1.2, b = raioAte(q.c, g); l.push([Math.cos(g), Math.sin(g), a, Math.max(a + 3, b)]); } return l; }
  function estadio(q, { alt, cores, nome, faixa }) {
    const A = anel(q), DEG = 13;
    const caixas = [];
    for (let i = 0; i < RAIOS; i += 2) { if (vao(i) || vao(i + 1)) continue; const [cx, cy, a, b] = A[i + 1], g = (i + 1) / RAIOS * TAU, larg = b * Math.tan(TAU / RAIOS) * 1.02, [O, t, n] = eixo(q); for (let j = 0; j < 3; j++) { const r0 = a + (b - a) * j / 3, r1 = a + (b - a) * (j + 1) / 3, r = (r0 + r1) / 2; caixas.push([...no(O, t, n, cx * r, cy * r), (r1 - r0) / 2, larg, q.ang + g, q.y - 1, q.y + 1.2 + (alt - 1.2) * (j + .55) / 3]); } }
    return { caixas, erguer(k) {
      const B = materiais(k), M = { ...B, massa: B.clara }, [O, t, n] = eixo(q), o = obra(k, O, t, n), g = q.y;
      const pt = (i, r, y) => [A[i][0] * r, y, A[i][1] * r];
      for (let i = 0; i < RAIOS; i++) {
        const a = A[i], b = A[i + 1], fora = [a[0] + b[0], 0, a[1] + b[1]], R = (w, j) => w[2] + (w[3] - w[2]) * j / DEG;
        if (vao(i)) { for (const [w, l] of [[i, -1], [i + 1, 1]]) { const v = A[w]; if (vao(w === i ? i - 1 + RAIOS : i + 1)) continue; o.face(M.massa, [pt(w, v[2], g), pt(w, v[3], g), pt(w, v[3], g + alt), pt(w, v[2], g + 1.2)], [v[1] * l, 0, -v[0] * l], CONCE); } o.face(M.massa, [pt(i, a[2], g + .1), pt(i + 1, b[2], g + .1), pt(i + 1, b[3], g + .1), pt(i, a[3], g + .1)], [0, 1, 0], 0x6f6b64); continue; }
        const escada = i % 8 === 3, cor = cores[Math.floor(i / 8) % cores.length];
        for (let j = 0; j < DEG; j++) {
          const y0 = g + (j ? 1.2 + (alt - 1.2) * j / DEG : 0), y1 = g + 1.2 + (alt - 1.2) * (j + 1) / DEG, r0 = [R(a, j), R(b, j)], r1 = [R(a, j + 1), R(b, j + 1)];
          o.face(M.massa, [pt(i, r0[0], y0), pt(i + 1, r0[1], y0), pt(i + 1, r0[1], y1), pt(i, r0[0], y1)], [-fora[0], 0, -fora[2]], j === 0 ? faixa : escada ? CONC : cor);
          o.face(M.massa, [pt(i, r0[0], y1), pt(i + 1, r0[1], y1), pt(i + 1, r1[1], y1), pt(i, r1[0], y1)], [0, 1, 0], escada ? 0xc9b34a : CONC);
        }
        // parede de fora: portões embaixo, concreto, faixa do clube em cima
        const pf = (y0, y1, m, c, e = 0) => o.face(m, [pt(i, a[3] + e, g + y0), pt(i + 1, b[3] + e, g + y0), pt(i + 1, b[3] + e, g + y1), pt(i, a[3] + e, g + y1)], fora, c);
        pf(-5, 3.4, M.massa, i % 4 === 1 ? 0x2e3033 : CONC); pf(3.4, alt - 1.2, M.massa, i % 2 ? 0xb9b4a9 : CONC); pf(alt - 1.2, alt + 1.1, M.massa, faixa, .12);
        o.face(M.massa, [pt(i, a[3], g + alt + 1.1), pt(i + 1, b[3], g + alt + 1.1), pt(i + 1, b[3], g + alt), pt(i, a[3], g + alt)], [-fora[0], 0, -fora[2]], faixa);
        if (i % 3 === 0) cano(o, M.massa, pt(i, a[3] + .35, g - 5), pt(i, a[3] + .35, g + alt - 1), .42, .42, 0x8f8b82, 6);
      }
      // cobertura do setor social (lado f-)
      const c0 = Math.round(RAIOS * .62), c1 = Math.round(RAIOS * .88), T = alt + 7.5;
      for (let i = c0; i < c1; i++) { const a = A[i], b = A[i + 1], m = w => w[2] + (w[3] - w[2]) * .22; o.face(M.massa, [pt(i, m(a), g + T + 1.6), pt(i + 1, m(b), g + T + 1.6), pt(i + 1, b[3] + 1, g + T), pt(i, a[3] + 1, g + T)], [0, 1, 0], 0xdfe3e4); o.face(M.chapa, [pt(i, m(a), g + T + 1.4), pt(i + 1, m(b), g + T + 1.4), pt(i + 1, b[3] + 1, g + T - .2), pt(i, a[3] + 1, g + T - .2)], [0, -1, 0], 0x8b9093); o.face(M.chapa, [pt(i, m(a), g + T + .9), pt(i + 1, m(b), g + T + .9), pt(i + 1, m(b), g + T + 1.7), pt(i, m(a), g + T + 1.7)], [-a[0], 0, -a[1]], faixa); if ((i - c0) % 3 === 0) { cano(o, M.chapa, pt(i, a[3] - .4, g + alt - .5), pt(i, a[3] - .4, g + T), .28, .28, 0x6d7275, 6); cano(o, M.chapa, pt(i, a[3] - .4, g + T - 3), pt(i, m(a) + 2, g + T + 1.3), .16, .12, 0x6d7275, 5); } o.face(M.vidro, [pt(i, a[3] - 2.5, g + alt), pt(i + 1, b[3] - 2.5, g + alt), pt(i + 1, b[3] - 2.5, g + alt + 2.6), pt(i, a[3] - 2.5, g + alt + 2.6)], [-a[0], 0, -a[1]], VIDE); }
      // campo: gramado listrado, linhas, traves
      o.tampa(M.massa, q.furo.slice().reverse(), g + .05, 1, 0x3f5a2c);
      let hs = 99, hf = 99; for (let i = 0; i < RAIOS; i++) { const w = A[i]; if (Math.abs(w[1]) < .2) hs = Math.min(hs, w[2] * Math.abs(w[0])); if (Math.abs(w[0]) < .2) hf = Math.min(hf, w[2] * Math.abs(w[1])); }
      const L = Math.min(52.5, hs - 4), W = Math.min(34, hf - 4), y = g + .09, yl = g + .12;
      for (let i = 0; i < 14; i++) { const a = -L + i * L / 7; o.face(M.massa, [[a, y, -W], [a + L / 7, y, -W], [a + L / 7, y, W], [a, y, W]], [0, 1, 0], i & 1 ? 0x3d7a2a : 0x4f9136); }
      const ln = (s0, s1, f0, f1) => o.face(M.massa, [[s0, yl, f0], [s1, yl, f0], [s1, yl, f1], [s0, yl, f1]], [0, 1, 0], 0xffffff), ret = (s0, s1, f0, f1) => { ln(s0, s1, f0 - .07, f0 + .07); ln(s0, s1, f1 - .07, f1 + .07); ln(s0 - .07, s0 + .07, f0, f1); ln(s1 - .07, s1 + .07, f0, f1); };
      ret(-L + 1, L - 1, -W + 1, W - 1); ln(-.07, .07, -W + 1, W - 1);
      for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, b = (i + 1) / 28 * TAU, c = (r, x) => [Math.cos(x) * r, yl, Math.sin(x) * r]; o.face(M.massa, [c(9.08, a), c(9.08, b), c(9.22, b), c(9.22, a)], [0, 1, 0], 0xffffff); }
      for (const d of [-1, 1]) { const e = d * (L - 1); ret(Math.min(e, e - d * 16.5), Math.max(e, e - d * 16.5), -20.15, 20.15); ret(Math.min(e, e - d * 5.5), Math.max(e, e - d * 5.5), -9.16, 9.16); for (const f of [-3.66, 3.66]) { cano(o, M.massa, [e, g, f], [e, g + 2.5, f], .07, .07, 0xffffff, 6); cano(o, M.massa, [e, g + 2.45, f], [e + d * 1.8, g + .1, f], .03, .03, 0xdedede, 4); } cano(o, M.massa, [e, g + 2.48, -3.7], [e, g + 2.48, 3.7], .07, .07, 0xffffff, 6); }
      // refletores
      for (const i of [12, 36, 60, 84]) { const r = A[i][3] - 1.2, a = pt(i, r, g + alt), b = pt(i, r, g + alt + 24), d = [-A[i][0], -A[i][1]], v = [-d[1], d[0]]; cano(o, M.chapa, a, b, .5, .3, 0x9aa0a3, 8); const ch = (m, e, y0, y1, w, cor) => o.face(m, [[b[0] + v[0] * w + d[0] * e, y0, b[2] + v[1] * w + d[1] * e], [b[0] - v[0] * w + d[0] * e, y0, b[2] - v[1] * w + d[1] * e], [b[0] - v[0] * w + d[0] * e, y1, b[2] - v[1] * w + d[1] * e], [b[0] + v[0] * w + d[0] * e, y1, b[2] + v[1] * w + d[1] * e]], [d[0], -.2, d[1]], cor); ch(M.chapa, .3, b[1] - 1, b[1] + 3.6, 4, 0x5d6265); for (let l = 0; l < 3; l++) ch(M.luz, .4, b[1] - .7 + l * 1.4, b[1] + .2 + l * 1.4, 3.7, 0xffffff); }
      letreiro(k, o, [nome], 0, raioAte(q.c, Math.PI / 2) + 1.1, g + alt - 4.6, g + alt - 1.5, 42, "#14181d", "#f5f3ea");
      acende(o.fim());
    } };
  }

  // ---------------------------------------------------------------- aeroporto: saguão e píer envidraçados, coberturas brancas, pontes de embarque e aviões
  function aviao(o, M, g, s, f, cor) {      // nariz virado para f+ (terminal)
    const y = g + 3.5, r = 1.95, A = [[17.6, .15, -.5], [16.4, 1.1, -.25], [14.2, 1.75, 0], [11, r, 0], [-10, r, 0], [-15.5, 1.25, .55], [-19.5, .3, 1.2]];
    for (let i = 0; i < A.length - 1; i++) cano(o, M.chapa, [s, y + A[i][2], f + A[i][0]], [s, y + A[i + 1][2], f + A[i + 1][0]], A[i][1], A[i + 1][1], i > 3 ? cor : 0xf4f5f5, 14);
    const lam = (p, e, c) => { o.face(M.chapa, p, [0, 1, 0], c); o.face(M.chapa, p.map(v => [v[0], v[1] - e, v[2]]), [0, -1, 0], c); };
    for (const d of [-1, 1]) { lam([[s + d * 1.6, y - .8, f + 3.5], [s + d * 1.6, y - .8, f - 3], [s + d * 16.8, y + .5, f - 6.8], [s + d * 16.8, y + .5, f - 5.3]], .28, 0xd8dcde); lam([[s + d * .6, y + 1, f - 15.5], [s + d * .6, y + 1, f - 18.6], [s + d * 6.2, y + 1.3, f - 19.6], [s + d * 6.2, y + 1.3, f - 18.4]], .16, 0xd8dcde); cano(o, M.chapa, [s + d * 5.6, y - 1.7, f + 4.2], [s + d * 5.6, y - 1.6, f + .2], 1.05, .75, cor, 12); for (const e of [.35, .55]) o.face(M.chapa, [[s + d * 16.8, y + .5, f - 5.4], [s + d * 16.8, y + .5, f - 6.8], [s + d * 17, y + 2.4, f - 7.4]], [d * (e > .5 ? -1 : 1), 0, 0], cor); cano(o, M.massa, [s + d * 2.4, g, f - 1.2], [s + d * 2.4, y - 1, f - 1.2], .2, .2, 0x55585a, 6); cano(o, M.massa, [s + d * 2.1, g + .55, f - 1.2], [s + d * 2.8, g + .55, f - 1.2], .55, .55, 0x17181a, 10);
      o.face(M.vidro, [[s + d * (r + .02), y + .35, f + 11], [s + d * (r + .02), y + .35, f - 10], [s + d * (r - .04), y + .72, f - 10], [s + d * (r - .04), y + .72, f + 11]], [d, 0, 0], 0x1c2a33); }
    for (const d of [-1, 1]) o.face(M.chapa, [[s + d * .13, y + 1.5, f - 13.4], [s + d * .13, y + 1.2, f - 18.6], [s + d * .13, y + 7.4, f - 20.4], [s + d * .13, y + 7.4, f - 18.2]], [d, 0, 0], cor);
    o.face(M.vidro, [[s - 1.1, y + .75, f + 15], [s + 1.1, y + .75, f + 15], [s + .8, y + 1.45, f + 13.9], [s - .8, y + 1.45, f + 13.9]], [0, .5, 1], 0x10181d); cano(o, M.massa, [s, g + .1, f + 12.6], [s, y - 1.5, f + 12.6], .24, .24, 0x2b2d2f, 6);
  }
  function aeroporto(q) {
    const c = q.c, alto = 9.6, caixas = [], jatos = [-150, -105, -58, -8, 46, 98, 150].map((s, i) => [s, i]);
    const fundo = s => { let m = 99; arestas(c, (a, u, n, L) => { const b = [a[0] + u[0] * L, a[1] + u[1] * L]; if ((a[0] - s) * (b[0] - s) <= 0 && Math.abs(b[0] - a[0]) > .5) m = Math.min(m, a[1] + (b[1] - a[1]) * (s - a[0]) / (b[0] - a[0])); }); return m; };
    // colisão por fatias de 12 m, seguindo a planta
    for (let s = -q.hl + 6; s < q.hl; s += 12) { let a = 99, b = -99; for (const e of [-5, 0, 5]) { const f0 = fundo(s + e); let f1 = -99; arestas(c, (p, u, n, L) => { const r = [p[0] + u[0] * L, p[1] + u[1] * L]; if ((p[0] - s - e) * (r[0] - s - e) <= 0 && Math.abs(r[0] - p[0]) > .5) f1 = Math.max(f1, p[1] + (r[1] - p[1]) * (s + e - p[0]) / (r[0] - p[0])); }); a = Math.min(a, f0); b = Math.max(b, f1); } if (b > a) caixas.push(caixa(q, s - 6, s + 6, a, b, -1, alto + 1.6)); }
    for (const [s] of jatos) { const f = fundo(s) - 27; caixas.push(caixa(q, s - 2, s + 2, f - 18, f + 17, -1, 5.4)); }
    return { caixas, erguer(k) {
      const M = materiais(k), [O, t, n] = eixo(q), o = obra(k, O, t, n), g = q.y;
      o.faixa(M.vidro, c, g - .5, g + alto, 0, VID); o.friso(M.massa, c, g + 4.7, g + 5.5, .35, BRANCO); o.friso(M.massa, c, g - .5, g + .5, .15, CONCE);
      arestas(c, (a, u, nn, L) => { const m = Math.max(1, Math.round(L / 3.6)); for (let i = 0; i <= m; i++) barra(o, M.chapa, a, u, nn, i / m * L, .07, g + .5, g + alto, .22, 0xd9dddd); if (L > 30) for (let i = 0; i <= L / 14.4; i++) { const p = [a[0] + u[0] * i * 14.4 + nn[0] * 3.4, a[1] + u[1] * i * 14.4 + nn[1] * 3.4]; cano(o, M.massa, [p[0], g, p[1]], [p[0], g + alto, p[1]], .3, .22, BRANCO, 8); } });
      // cobertura branca com forro de madeira no beiral
      o.friso(M.massa, c, g + alto + .25, g + alto + 1.6, 4.6, 0xf6f7f6); o.aba(M.massa, c, g + alto + .22, 0, 4.5, -1, 0x9a6a3e); o.tampa(M.massa, c, g + alto + 1.6, 1, 0xd9dcdc, 0);
      // pátio de concreto com faixas de táxi
      { const f = -q.hw - 62, e = -q.hw + 34; for (let s = -q.hl; s < q.hl - 1; s += q.hl / 12) for (let r = 0; r < 5; r++) o.face(M.massa, [[s, g + .03, f + (e - f) * r / 5], [s + q.hl / 12, g + .03, f + (e - f) * r / 5], [s + q.hl / 12, g + .03, f + (e - f) * (r + 1) / 5], [s, g + .03, f + (e - f) * (r + 1) / 5]], [0, 1, 0], (Math.round(s / 16.7) + r) % 2 ? 0x9b9890 : 0xa5a29a); o.face(M.massa, [[-q.hl, g + .06, f + 8], [q.hl, g + .06, f + 8], [q.hl, g + .06, f + 8.3], [-q.hl, g + .06, f + 8.3]], [0, 1, 0], 0xe0b52c); for (const [s] of jatos) o.face(M.massa, [[s - .12, g + .06, f + 8], [s + .12, g + .06, f + 8], [s + .12, g + .06, fundo(s) - 12], [s - .12, g + .06, fundo(s) - 12]], [0, 1, 0], 0xe0b52c); }
      for (let s = -q.hl + 9; s < q.hl - 6; s += 18) { const f = fundo(s) + 9; o.caixa(M.vidro, s - 5, s + 5, g + alto + 1.6, g + alto + 2.7, f - 2, f + 2, VIDE); o.caixa(M.chapa, s - 5.3, s + 5.3, g + alto + 2.7, g + alto + 2.95, f - 2.3, f + 2.3, 0xf6f7f6); }
      // pontes de embarque e aviões no pátio
      jatos.forEach(([s, i]) => { const f0 = fundo(s + 5.5), f = f0 - 27; o.caixa(M.massa, s + 4.2, s + 6.8, g + 3.9, g + 6.5, f0 - 14, f0 + .5, 0xe8eaea); o.caixa(M.vidro, s + 4.15, s + 6.85, g + 4.9, g + 5.9, f0 - 13.6, f0 - .5, VID); cano(o, M.massa, [s + 5.5, g, f0 - 9], [s + 5.5, g + 3.9, f0 - 9], .45, .45, CONCE, 8); o.caixa(M.massa, s + 1.7, s + 6.9, g + 3.8, g + 6.6, f0 - 17, f0 - 14, 0xcfd3d4); aviao(o, M, g, s, f, [0x1c4f9c, 0xd8632a, 0xb52a33, 0x1c4f9c, 0xd8632a, 0x23707c, 0xb52a33][i]); });
      // letreiro na fachada da rua
      let m = null; arestas(c, (a, u, nn, L) => { if (nn[1] > .95 && (!m || L > m[3])) m = [a, u, nn, L]; }); if (m) { const s = m[0][0] + m[1][0] * m[3] / 2, f = m[0][1] + m[1][1] * m[3] / 2; letreiro(k, o, ["FLORIPA AIRPORT"], s, f + 4.72, g + alto + .32, g + alto + 1.55, Math.min(m[3] * .8, 26), "#f6f7f6", "#1d3a4d"); }
      for (let s = -q.hl + 8; s < q.hl; s += 7) { const f = fundo(s); o.face(M.luz, [[s, g + 7.4, f - .05], [s + 2.6, g + 7.4, f - .05], [s + 2.6, g + 8.3, f - .05], [s, g + 8.3, f - .05]], [0, 0, -1], 0xffffff); }
      acende(o.fim());
    } };
  }

  // ---------------------------------------------------------------- rodoviária: cobertura de 144 blocos de concreto (18 x 8) sobre pilares, vidro recuado, ônibus nas plataformas
  function rodoviaria(q) {
    const NS = 18, NF = 8, ds = q.hl * 2 / NS, df = q.hw * 2 / NF, H = 8.6, frotas = []; for (let i = 1; i < 17; i++) if ((i * 7) % 5 !== 1) frotas.push(-q.hl + (i + .5) * ds);
    const caixas = [caixa(q, -q.hl + ds, q.hl - ds, -q.hw + df * 3, q.hw - df, -1, H + 1.6), caixa(q, -q.hl, q.hl, -q.hw, q.hw, H - 1, H + 1.4), ...frotas.map(s => caixa(q, s - 1.3, s + 1.3, -q.hw + 1, -q.hw + 13, -1, 3.4))];
    return { caixas, erguer(k) {
      const M = materiais(k), [O, t, n] = eixo(q), o = obra(k, O, t, n), g = q.y;
      for (let i = 0; i < NS; i++) for (let j = 0; j < NF; j++) {
        const s0 = -q.hl + i * ds + .18, s1 = s0 + ds - .36, f0 = -q.hw + j * df + .18, f1 = f0 + df - .36, sm = (s0 + s1) / 2, fm = (f0 + f1) / 2, e = 1.1, Y = g + H, cor = (i * 3 + j * 5) % 4 ? 0xa39e93 : 0x989388, m0 = [sm - e, fm - e], m1 = [sm + e, fm + e];
        // bandeja invertida: aba reta na borda, fundo em pirâmide para baixo
        for (const [a, b, d] of [[[s0, f0], [s1, f0], [0, 0, -1]], [[s1, f0], [s1, f1], [1, 0, 0]], [[s1, f1], [s0, f1], [0, 0, 1]], [[s0, f1], [s0, f0], [-1, 0, 0]]]) {
          o.face(M.massa, [[a[0], Y, a[1]], [b[0], Y, b[1]], [b[0], Y + 1.3, b[1]], [a[0], Y + 1.3, a[1]]], d, cor);
          const c = p => [p[0] < sm ? m0[0] : m1[0], p[1] < fm ? m0[1] : m1[1]], p = c(a), r = c(b);
          o.face(M.massa, [[a[0], Y, a[1]], [b[0], Y, b[1]], [r[0], Y - 1.5, r[1]], [p[0], Y - 1.5, p[1]]], [d[0] * .4, -1, d[2] * .4], 0x8b867c); o.face(M.massa, [[a[0], Y + 1.3, a[1]], [b[0], Y + 1.3, b[1]], [r[0], Y - .1, r[1]], [p[0], Y - .1, p[1]]], [-d[0] * .4, 1, -d[2] * .4], cor);
        }
        o.face(M.massa, [[m0[0], Y - 1.5, m0[1]], [m1[0], Y - 1.5, m0[1]], [m1[0], Y - 1.5, m1[1]], [m0[0], Y - 1.5, m1[1]]], [0, -1, 0], 0x8b867c); o.face(M.vidro, [[m0[0], Y - .1, m0[1]], [m1[0], Y - .1, m0[1]], [m1[0], Y - .1, m1[1]], [m0[0], Y - .1, m1[1]]], [0, 1, 0], VIDE);
        if (i % 2 === 0 && (j === 0 || j === NF - 1 || j % 2 === 1)) o.caixa(M.massa, sm - .55, sm + .55, g - 1, Y - 1.4, fm - .55, fm + .55, 0x918c82);
      }
      const sala = contorno(-q.hl + ds, q.hl - ds, -q.hw + df * 3, q.hw - df, [0, 0, 0, 0]);
      o.faixa(M.vidro, sala, g, g + H, 0, VID); o.friso(M.massa, sala, g + 3.5, g + 4.1, .12, 0x8b867c); o.friso(M.massa, sala, g - .8, g + .45, .1, 0x6e6a62); arestas(sala, (a, u, nn, L) => { for (let d = 0; d <= L; d += 2.98) barra(o, M.chapa, a, u, nn, d, .06, g + .4, g + H, .14, ESC); });
      o.face(M.massa, [[-q.hl, g + .12, -q.hw], [q.hl, g + .12, -q.hw], [q.hl, g + .12, q.hw], [-q.hl, g + .12, q.hw]], [0, 1, 0], CHAO);
      frotas.forEach((s, i) => onibus(o, M, g + .1, s, -q.hw + 7, false, [0xf2f2ef, 0x1f5fa8, 0xd9442f, 0xf2f2ef, 0x2f7d4a, 0xe8b13a][i % 6]));
      letreiro(k, o, ["TERMINAL RODOVIÁRIO RITA MARIA"], 0, q.hw + .02, g + H + .1, g + H + 1.25, 34, "#8d887e", "#fbfaf4");
      for (let s = -q.hl + ds + 2; s < q.hl - ds - 2; s += 6) for (const [f, d] of [[q.hw - df + .06, 1], [-q.hw + df * 3 - .06, -1]]) o.face(M.luz, [[s, g + 5, f], [s + 3.4, g + 5, f], [s + 3.4, g + 6.2, f], [s, g + 6.2, f]], [0, 0, d], 0xffffff);
      acende(o.fim());
    } };
  }

  // ---------------------------------------------------------------- plataforma do TICEN: cobertura metálica em arco baixo, pilares, bancos e ônibus encostados
  function plataforma(q, letra) {
    const L = q.hl - 1, W = q.hw, bus = []; for (let s = -L + 9, i = 0; s < L - 8; s += 17, i++) for (const d of [-1, 1]) if ((i * 5 + (d > 0 ? 2 : 0) + letra.charCodeAt(0)) % 3) bus.push([s, d * (W + 1.7)]);
    return { caixas: bus.map(([s, f]) => caixa(q, s - 6, s + 6, f - 1.25, f + 1.25, -1, 3.4)), erguer(k) {
      const M = materiais(k), [O, t, n] = eixo(q), o = obra(k, O, t, n), g = q.y;
      o.caixa(M.massa, -L, L, g - .6, g + .2, -W + 1, W - 1, CHAO); for (const f of [-W + 1, W - 1.35]) o.caixa(M.massa, -L, L, g + .2, g + .22, f, f + .35, 0xe0b52c);
      const N = 8, arco = i => { const f = -W + i * W * 2 / N; return [f, g + 4.6 + 1.5 * (1 - (f / W) ** 2)]; };
      for (let i = 0; i < N; i++) { const [f0, y0] = arco(i), [f1, y1] = arco(i + 1), m = (f0 + f1) / 2; for (const [e, d] of [[.12, 1], [0, -1]]) o.face(M.massa, [[-L, y0 + e, f0], [L, y0 + e, f0], [L, y1 + e, f1], [-L, y1 + e, f1]], [0, d, m / W * .4 * d], d > 0 ? (i % 2 ? 0xdde1e2 : 0xd2d7d8) : 0x9ca2a4); }
      for (const f of [-W, W]) o.caixa(M.chapa, -L, L, g + 4.3, g + 4.75, f - .06, f + .06, 0x274b73);
      for (let s = -L + 3; s < L; s += 8) { for (const f of [-W * .42, W * .42]) { cano(o, M.chapa, [s, g, f], [s, g + 5.6, f], .13, .13, 0x274b73, 8); cano(o, M.chapa, [s, g + 3.9, f], [s, g + 4.65, f * 2.1], .07, .07, 0x274b73, 5); } if (Math.round(s / 8) % 2) { o.caixa(M.massa, s + 1.4, s + 5, g + .55, g + .65, -.3, .3, 0x6f747a); o.caixa(M.massa, s + 1.6, s + 1.8, g + .2, g + .55, -.2, .2, ESC); o.caixa(M.massa, s + 4.6, s + 4.8, g + .2, g + .55, -.2, .2, ESC); } else o.face(M.luz, [[s + 2, g + 5.9, -.12], [s + 5, g + 5.9, -.12], [s + 5, g + 5.9, .12], [s + 2, g + 5.9, .12]], [0, -1, 0], 0xffffff); }
      bus.forEach(([s, f], i) => onibus(o, M, g, s, f, true, i % 3 ? 0xf0f1ee : 0x2a62a8));
      const m = texto(k, [letra.length > 1 ? letra : "PLATAFORMA " + letra], "#274b73", "#ffffff", 1024, 160, "Arial,sans-serif"); for (const s of [-L * .5, L * .5]) for (const d of [1, -1]) { const a = d > 0 ? [s - 3, s + 3] : [s + 3, s - 3]; o.face(m, [[a[0], g + 3.3, d * .06], [a[1], g + 3.3, d * .06], [a[1], g + 4.2, d * .06], [a[0], g + 4.2, d * .06]], [0, 0, d], 0xffffff, UV); }
      acende(o.fim());
    } };
  }

  // ---------------------------------------------------------------- CentroSul: pavilhão branco de cobertura curva com frente de vidro
  function centrosul(q) {
    const L = q.hl, W = q.hw, H = 9.5;
    return { caixas: [caixa(q, -L, L, -W, W, -1, H), caixa(q, -L, L, -W * .7, W * .7, H, H + 4)], erguer(k) {
      const M = materiais(k), [O, t, n] = eixo(q), o = obra(k, O, t, n), g = q.y, c = contorno(-L, L, -W, W, [0, 0, 0, 0]);
      o.faixa(M.massa, c, g - 1, g + H, 0, BRANCO, i => i !== 2); o.faixa(M.vidro, c, g - 1, g + H, 0, VID, i => i === 2);
      arestas(c, (a, u, nn, S, i) => { for (let d = 0; d <= S; d += i === 2 ? 2.65 : 6.63) barra(o, i === 2 ? M.chapa : M.massa, a, u, nn, d, i === 2 ? .07 : .3, g - 1, g + H, i === 2 ? .2 : .4, i === 2 ? 0xe6eaea : 0xd8d5cb); if (i !== 2) for (let d = 9; d < S - 8; d += 19.9) placa(o, M.chapa, a, u, nn, d, d + 4.4, g, g + 4.6, .06, 0x8e959a); });
      o.friso(M.massa, c, g + 4.5, g + 5.1, .3, BRANCO, i => i === 2);
      const N = 14, arco = i => { const f = -W - 2 + i * (W * 2 + 4) / N; return [f, g + H + 6 * (1 - (f / (W + 2)) ** 2)]; };
      for (let i = 0; i < N; i++) { const [f0, y0] = arco(i), [f1, y1] = arco(i + 1), m = (f0 + f1) / 2 / W; for (let j = 0; j < 12; j++) { const a = -L - 1.5 + j * (L * 2 + 3) / 12, b = a + (L * 2 + 3) / 12; o.face(M.massa, [[a, y0 + .3, f0], [b, y0 + .3, f0], [b, y1 + .3, f1], [a, y1 + .3, f1]], [0, 1, m * .35], (i + j) % 2 ? 0xe9eced : 0xdfe3e4); } o.face(M.chapa, [[-L - 1.5, y0, f0], [L + 1.5, y0, f0], [L + 1.5, y1, f1], [-L - 1.5, y1, f1]], [0, -1, 0], 0xb9bebf); for (const s of [-1, 1]) o.face(M.massa, [[s * L, g + H, f0], [s * L, g + H, f1], [s * L, y1, f1], [s * L, y0, f0]], [s, 0, 0], BRANCO); }
      o.caixa(M.massa, -13, 13, g + 5.1, g + 5.7, W, W + 7, BRANCO); for (const s of [-12, -4, 4, 12]) o.tubo(M.massa, s, W + 6, .35, g - .5, g + 5.1, BRANCO, 12);
      letreiro(k, o, ["CENTROSUL"], 0, W + 7.05, g + 5.12, g + 6.9, 17, "#1c3c5c", "#ffffff");
      for (let s = -L + 3; s < L - 4; s += 5.3) o.face(M.luz, [[s, g + 1, W + .06], [s + 3.6, g + 1, W + .06], [s + 3.6, g + 3.8, W + .06], [s, g + 3.8, W + .06]], [0, 0, 1], 0xffffff);
      acende(o.fim());
    } };
  }

  // ---------------------------------------------------------------- Assembleia Legislativa: laje solta sobre pilotis e fachada de lâminas verticais
  function alesc(q) {
    const L = q.hl, W = q.hw;
    return { caixas: [caixa(q, -L + 4, L - 4, -W + 4, W - 4, -1, 4.6), caixa(q, -L, L, -W, W, 4.4, 16.4)], erguer(k) {
      const M = materiais(k), [O, t, n] = eixo(q), o = obra(k, O, t, n), g = q.y, c = contorno(-L, L, -W, W, [0, 0, 0, 0]), d = afasta(c, -4);
      o.faixa(M.vidro, d, g - .5, g + 4.5, 0, VID); arestas(d, (a, u, nn, S) => { for (let e = 0; e <= S; e += 3) barra(o, M.chapa, a, u, nn, e, .06, g, g + 4.5, .15, ESC); });
      arestas(afasta(c, -1), (a, u, nn, S) => { const m = Math.round(S / 9); for (let i = 0; i <= m; i++) { const p = [a[0] + u[0] * S * i / m, a[1] + u[1] * S * i / m]; o.tubo(M.massa, p[0], p[1], .45, g - 1, g + 4.5, BRANCO, 12); } });
      o.tampa(M.massa, c, g + 4.5, -1, 0xc8c4b9); o.faixa(M.vidro, afasta(c, -.9), g + 4.5, g + 15.2, 0, VIDE); for (const y of [4.5, 8.1, 11.7, 15.2]) o.friso(M.massa, c, g + y, g + y + .7, y > 15 ? .8 : .15, BRANCO, undefined, -1); o.tampa(M.massa, c, g + 15.9, 1, 0xb9b5ab);
      arestas(c, (a, u, nn, S) => { for (let e = .7; e < S; e += 1.45) { barra(o, M.massa, a, u, nn, e, .09, g + 5.2, g + 15.2, .1, 0xe4e1d7); const p = [a[0] + u[0] * e, a[1] + u[1] * e]; for (const z of [-1, 1]) o.face(M.massa, [[p[0] + u[0] * z * .09, g + 5.2, p[1] + u[1] * z * .09], [p[0] + u[0] * z * .09 - nn[0] * .85, g + 5.2, p[1] + u[1] * z * .09 - nn[1] * .85], [p[0] + u[0] * z * .09 - nn[0] * .85, g + 15.2, p[1] + u[1] * z * .09 - nn[1] * .85], [p[0] + u[0] * z * .09, g + 15.2, p[1] + u[1] * z * .09]], [u[0] * z, 0, u[1] * z], 0xd3cfc4); } });
      o.caixa(M.massa, -12, 8, g + 15.9, g + 18.6, -9, 7, 0xd8d4c9); for (let i = 0; i < 4; i++) o.caixa(M.massa, -11 - i * .1, 11 + i * .1, g - .6, g + .55 - i * .16, W - 4, W - 1 + i * .5, CHAO);
      letreiro(k, o, ["ASSEMBLEIA LEGISLATIVA"], 0, W + .84, g + 15.25, g + 15.86, 18, "#f1efe8", "#2b2d31");
      [["#1f8a3b", -6], ["#c22c2c", -3], ["#2b5fb0", 0]].forEach(([cor, e]) => { cano(o, M.chapa, [L - 8 + e, g, W + 6], [L - 8 + e, g + 11, W + 6], .07, .05, 0xd9dcdd, 6); const v = parseInt(cor.slice(1), 16); for (const z of [-1, 1]) o.face(M.massa, [[L - 8 + e, g + 9.2, W + 6 + z * .01], [L - 5.8 + e, g + 9, W + 6 + z * .01], [L - 5.8 + e, g + 10.6, W + 6 + z * .01], [L - 8 + e, g + 10.8, W + 6 + z * .01]], [0, 0, z], v); });
      for (let s = -L + 6; s < L - 8; s += 6) o.face(M.luz, [[s, g + 1, W - 3.94], [s + 3.6, g + 1, W - 3.94], [s + 3.6, g + 3.6, W - 3.94], [s, g + 3.6, W - 3.94]], [0, 0, 1], 0xffffff);
      acende(o.fim());
    } };
  }

  // ---------------------------------------------------------------- casarão: paredes caiadas, janelas com moldura, telhado de barro em quatro águas
  function casarao(q, { andares, pe = 3.7, cor, moldura, nome, cruz, beiral = .7, sobe = 2.6 }) {
    const c = q.c, base = q.y - q.desnivel / 2 - 1, alto = andares * pe, topo = q.y + alto, caixas = [];
    { // colisão: uma caixa por aresta grossa da planta, ou o retângulo inteiro quando é simples
      if (c.length <= 5) caixas.push(caixa(q, -q.hl, q.hl, -q.hw, q.hw, base - q.y, alto + 1)); else { const [O, t, n] = eixo(q); arestas(c, (a, u, nn, L) => { const w = Math.min(6, L / 2), m = [a[0] + u[0] * L / 2 - nn[0] * w / 2, a[1] + u[1] * L / 2 - nn[1] * w / 2]; caixas.push([...no(O, t, n, m[0], m[1]), L / 2, w / 2, q.ang + Math.atan2(u[1], u[0]), base, topo + 1]); }); }
    }
    return { caixas, erguer(k) {
      const M = materiais(k), [O, t, n] = eixo(q), o = obra(k, O, t, n), acesas = [];
      o.faixa(M.massa, c, base, topo, 0, cor); o.friso(M.massa, c, base, q.y - q.desnivel / 2 + .9, .08, CONCE);
      for (let i = 1; i <= andares; i++) o.friso(M.massa, c, q.y + i * pe - .22, q.y + i * pe + .08, i === andares ? .4 : .14, moldura);
      const pisos = Math.ceil(q.desnivel / 2 / pe);
      arestas(c, (a, u, nn, L, e) => {
        for (const d of [.3, L - .3]) if (L > 3) barra(o, M.massa, a, u, nn, d, .3, base, topo, .1, moldura);
        const m = Math.floor((L - 1.6) / 3.1); if (m < 1) return; const p = (L - 1.2) / m;
        for (let i = 0; i < m; i++) for (let w = -pisos; w < andares; w++) {
          const d = .6 + (i + .5) * p, y = q.y + w * pe, W = k.solo(O[0] + t[0] * (a[0] + u[0] * d) + n[0] * (a[1] + u[1] * d), O[1] + t[1] * (a[0] + u[0] * d) + n[1] * (a[1] + u[1] * d)); if (y + .9 < W) continue;
          const porta = y < W + pe && i === m >> 1 && w <= 0 && L > 6, y0 = porta ? Math.max(W, y) : y + 1.05, y1 = y + 2.75;
          placa(o, M.massa, a, u, nn, d - .75, d + .75, y0 - (porta ? 0 : .12), y1 + .18, .07, moldura); placa(o, porta ? M.massa : M.vidro, a, u, nn, d - .56, d + .56, y0, y1, .09, porta ? 0x3b5a45 : 0x233a42); barra(o, M.massa, a, u, nn, d, .035, y0, y1, .12, moldura); if (!porta) barra(o, M.massa, a, u, nn, d, .56, y0 + 1, y0 + 1.06, .115, moldura);
          if (!porta && (i * 7 + w * 5 + e * 3) % 4 === 0) acesas.push(() => placa(o, M.luz, a, u, nn, d - .54, d + .54, y0 + .02, y1 - .02, .105, 0xffffff));
        }
      });
      // telhado: beiral e águas até a cumeeira recuada
      const f0 = afasta(c, beiral), rec = Math.min(q.hw * .92, 7.5), f1 = afasta(c, -rec);
      o.aba(M.massa, c, topo + .05, 0, beiral, -1, moldura);
      c.forEach((_, i) => { const j = (i + 1) % c.length, a = f0[i], b = f0[j], d = f1[j], e = f1[i], N = [b[1] - a[1], 0, a[0] - b[0]], l = Math.hypot(N[0], N[2]) || 1, F = 6; for (let r = 0; r < F; r++) { const mix = (p, w, z) => [p[0] + (w[0] - p[0]) * z, topo + .1 + sobe * z, p[1] + (w[1] - p[1]) * z]; o.face(M.massa, [mix(a, e, r / F), mix(b, d, r / F), mix(b, d, (r + 1) / F), mix(a, e, (r + 1) / F)], [N[0] / l * sobe / rec, 1, N[2] / l * sobe / rec], r % 2 ? TELHA : 0x9a4829); } });
      o.tampa(M.massa, f1, topo + .1 + sobe, 1, 0x9a4829);
      if (cruz) { const s = q.hl - .2; o.face(M.massa, [[s + .1, topo, -q.hw], [s + .1, topo, q.hw], [s + .1, topo + 2.9, 0]], [1, 0, 0], cor); o.caixa(M.massa, s, s + .16, topo + 2.8, topo + 4.3, -.08, .08, moldura); o.caixa(M.massa, s, s + .16, topo + 3.6, topo + 3.78, -.42, .42, moldura); }
      acesas.forEach(f => f());
      if (nome) letreiro(k, o, [nome], 0, q.hw + .5, topo + .3, topo + 1.7, Math.min(30, q.hl * 1.2), "#f3efe3", "#3a3126");
      acende(o.fim());
    } };
  }

  // ---------------------------------------------------------------- fortaleza: muralha seguindo o morro, guaritas nas quinas, canhões para o mar e portada
  function muralha(q) {
    const c = q.c, quinas = []; arestas(c, (a, u, n, L, i) => { const p = c[(i + c.length - 1) % c.length], v = [a[0] - p[0], a[1] - p[1]], l = Math.hypot(...v), g = v[0] / l * u[1] - v[1] / l * u[0]; if (g > .55 && L > 5 && l > 5) quinas.push(a); });
    let portao = 0, melhor = 0; arestas(c, (a, u, n, L, i) => { const m = [a[0] + u[0] * L / 2, a[1] + u[1] * L / 2], [, t, w] = eixo(q), z = n[0] * t[1] + n[1] * w[1]; if (L > 8 && L * (1 + z) > melhor) { melhor = L * (1 + z); portao = i; } });
    const [O, t, n] = eixo(q), caixas = [];
    // o muro acompanha o morro: a colisão vai do pé mais baixo ao topo mais alto, com o vão da portada livre
    arestas(c, (a, u, nn, L, i) => { for (const [d0, d1] of i === portao ? [[0, L / 2 - 1.6], [L / 2 + 1.6, L]] : [[0, L]]) { const m = (d0 + d1) / 2; caixas.push([...no(O, t, n, a[0] + u[0] * m - nn[0] * .4, a[1] + u[1] * m - nn[1] * .4), (d1 - d0) / 2, .45, q.ang + Math.atan2(u[1], u[0]), q.y - 14, q.y + 11]); } });
    return { caixas, erguer(k) {
      const M = materiais(k), o = obra(k, O, t, n), so = (s, f) => { const p = no(O, t, n, s, f); return k.solo(p[0], p[1]); };
      arestas(c, (a, u, nn, L, i) => {
        const m = Math.max(1, Math.round(L / 2.5));
        for (let j = 0; j < m; j++) {
          const d0 = j / m * L, d1 = (j + 1) / m * L, p = d => [a[0] + u[0] * d, a[1] + u[1] * d], A = p(d0), B = p(d1), y0 = Math.min(so(A[0] + nn[0], A[1] + nn[1]), so(B[0] + nn[0], B[1] + nn[1])) - 1.2, top = Math.max(so(...A), so(...B), so(A[0] - nn[0] * 2, A[1] - nn[1] * 2)) + 1.25;
          if (i === portao && Math.abs((d0 + d1) / 2 - L / 2) < 2.2) { for (const e of [d0, d1]) barra(o, M.massa, a, u, nn, e, .5, y0, top + 2.6, .5, 0xc9bfa6); placa(o, M.massa, a, u, nn, d0, d1, top + 1.6, top + 2.9, .4, BRANCO); placa(o, M.massa, a, u, [-nn[0], -nn[1]], d0, d1, top + 1.6, top + 2.9, .4, BRANCO); continue; }
          placa(o, M.massa, a, u, nn, d0, d1, y0, top - .5, 0, (j * 7 + i * 3) % 3 ? 0xa79c86 : 0x968b76); placa(o, M.massa, a, u, nn, d0, d1, top - .5, top, .06, BRANCO);
          const e = .8, I = [-nn[0], -nn[1]]; placa(o, M.massa, a, u, I, d0, d1, y0, top, e, BRANCO); o.face(M.massa, [[A[0], top, A[1]], [B[0], top, B[1]], [B[0] - nn[0] * e, top, B[1] - nn[1] * e], [A[0] - nn[0] * e, top, A[1] - nn[1] * e]], [0, 1, 0], 0xcfc8b6);
        }
      });
      for (const a of quinas) { const y = so(...a) + 1.1; o.tubo(M.massa, a[0], a[1], .5, y - 1.6, y, 0xb3a88f, 10, 1.1); o.tubo(M.massa, a[0], a[1], 1.05, y, y + 2.2, BRANCO, 10); o.tubo(M.massa, a[0], a[1], 1.25, y + 2.2, y + 2.4, 0xc9bfa6, 10); o.tubo(M.massa, a[0], a[1], 1.1, y + 2.4, y + 3.6, BRANCO, 10, .12); o.tubo(M.massa, a[0], a[1], .16, y + 3.5, y + 4, 0xc9bfa6, 6); for (let i = 0; i < 4; i++) { const g = i * Math.PI / 2 + .4; o.caixa(M.massa, a[0] + Math.cos(g) * 1.02 - .1, a[0] + Math.cos(g) * 1.02 + .1, y + .9, y + 1.6, a[1] + Math.sin(g) * 1.02 - .1, a[1] + Math.sin(g) * 1.02 + .1, 0x1c1d1f); } }
      // canhões nos trechos que olham para o mar (norte e oeste)
      arestas(c, (a, u, nn, L) => { const z = nn[0] * t[1] + nn[1] * n[1], x = nn[0] * t[0] + nn[1] * n[0]; if (z > .3 || L < 7) return; for (let d = 3.5; d < L - 2; d += 6) { const p = [a[0] + u[0] * d - nn[0] * 2.6, a[1] + u[1] * d - nn[1] * 2.6], y = so(...p); cano(o, M.chapa, [p[0] - nn[0] * 1.2, y + .85, p[1] - nn[1] * 1.2], [p[0] + nn[0] * 1.6, y + 1.2, p[1] + nn[1] * 1.6], .26, .17, 0x24272a, 10); for (const e of [-.45, .45]) { const w = [p[0] + u[0] * e, p[1] + u[1] * e]; cano(o, M.massa, [w[0] - u[0] * .08, y + .42, w[1] - u[1] * .08], [w[0] + u[0] * .08, y + .42, w[1] + u[1] * .08], .42, .42, 0x5a3b24, 10); } } });
      const mastro = no([0, 0], [1, 0], [0, 1], q.c.reduce((s, p) => s + p[0], 0) / c.length, q.c.reduce((s, p) => s + p[1], 0) / c.length), y = so(...mastro); cano(o, M.massa, [mastro[0], y, mastro[1]], [mastro[0], y + 11, mastro[1]], .1, .06, BRANCO, 8); for (const z of [-1, 1]) { o.face(M.massa, [[mastro[0], y + 9, mastro[1] + z * .01], [mastro[0] + 2.8, y + 9, mastro[1] + z * .01], [mastro[0] + 2.8, y + 10.9, mastro[1] + z * .01], [mastro[0], y + 10.9, mastro[1] + z * .01]], [0, 0, z], 0x1f8a3b); o.face(M.massa, [[mastro[0] + .2, y + 9.95, mastro[1] + z * .02], [mastro[0] + 1.4, y + 9.15, mastro[1] + z * .02], [mastro[0] + 2.6, y + 9.95, mastro[1] + z * .02], [mastro[0] + 1.4, y + 10.75, mastro[1] + z * .02]], [0, 0, z], 0xe9c52f); }
      o.fim();
    } };
  }

  // ---------------------------------------------------------------- Havan: frontão branco com colunas, letreiro azul e estátua no estacionamento
  function havan(q, estatua) {
    const L = q.hl, W = q.hw, H = Math.min(12, 9 + L * .06), ps = -L - 1, pf = W + 11, caixas = [caixa(q, -L, L, -W, W, -1, H + 1)];
    if (estatua) caixas.push(caixa(q, ps - 2.6, ps + 2.6, pf - 2.6, pf + 2.6, -2, 27));
    return { caixas, erguer(k) {
      const M = materiais(k), [O, t, n] = eixo(q), o = obra(k, O, t, n), g = q.y, c = contorno(-L, L, -W, W, [0, 0, 0, 0]), AZ = 0x17408b, X = Math.min(L - 1, 21);
      o.faixa(M.massa, c, g - 1.5, g + H, 0, BRANCO); o.friso(M.massa, c, g + H - 2.6, g + H - .8, .12, AZ); o.friso(M.massa, c, g + H, g + H + .7, .5, BRANCO); o.tampa(M.massa, c, g + H + .2, 1, 0xc3c5c4); for (let s = -L + 6; s < L - 5; s += 9) o.caixa(M.chapa, s, s + 3, g + H + .2, g + H + 1.6, -4, -1, 0x9ea4a7);
      arestas(c, (a, u, nn, S, i) => { if (i === 2) return; for (let d = 0; d <= S; d += S / Math.round(S / 6)) barra(o, M.massa, a, u, nn, d, .35, g - 1.5, g + H, .3, 0xe2dfd5); });
      // vitrines e portas
      o.face(M.vidro, [[-X + 1, g, W + .05], [X - 1, g, W + .05], [X - 1, g + 4.4, W + .05], [-X + 1, g + 4.4, W + .05]], [0, 0, 1], VID); for (let s = -X + 1; s <= X - .9; s += (X * 2 - 2) / 14) o.caixa(M.chapa, s - .05, s + .05, g, g + 4.4, W, W + .14, 0xe8ecec); for (let s = -L + 1.5; s < L - 3; s += 5) if (Math.abs(s + 1.7) > X) { o.caixa(M.massa, s - .15, s + 3.5, g + .7, g + 4.5, W, W + .1, 0xe2dfd5); o.face(M.vidro, [[s, g + .85, W + .12], [s + 3.35, g + .85, W + .12], [s + 3.35, g + 4.35, W + .12], [s, g + 4.35, W + .12]], [0, 0, 1], VID); }
      // pórtico
      const F = W + 3.4, Y = g + H - 1.6, nC = X > 15 ? 8 : 6;
      for (let i = 0; i < nC; i++) { const s = -X + .9 + i * (X * 2 - 1.8) / (nC - 1); o.caixa(M.massa, s - .72, s + .72, g - 1, g + .5, F - 1.32, F + .12, BRANCO); o.tubo(M.massa, s, F - .6, .52, g + .5, Y - .5, BRANCO, 14, .44); o.caixa(M.massa, s - .7, s + .7, Y - .5, Y, F - 1.3, F + .1, BRANCO); }
      o.caixa(M.massa, -X, X, Y, Y + 2.2, W, F + .2, BRANCO); o.caixa(M.massa, -X - .3, X + .3, Y + 2.2, Y + 2.5, W - 1, F + .5, BRANCO);
      const T = Y + 2.5, S = X * .24; o.face(M.massa, [[-X, T, F + .1], [X, T, F + .1], [0, T + S, F + .1]], [0, 0, 1], BRANCO); o.face(M.massa, [[-X, T, W - 1], [X, T, W - 1], [0, T + S, W - 1]], [0, 0, -1], BRANCO); for (const d of [-1, 1]) o.face(M.massa, [[d * (X + .3), T, W - 1.2], [d * (X + .3), T, F + .6], [0, T + S + .15, F + .6], [0, T + S + .15, W - 1.2]], [d * S / X, 1, 0], 0xdcd9cf);
      letreiro(k, o, ["HAVAN"], 0, F + .24, Y + .15, Y + 2.05, 11, "#17408b", "#ffffff");
      o.caixa(M.massa, -X, X, g - .8, g + .12, W, F + .4, CHAO); for (let s = -X + 2; s < X - 3; s += 4) o.face(M.luz, [[s, g + 1, W + .08], [s + 2.6, g + 1, W + .08], [s + 2.6, g + 3.8, W + .08], [s, g + 3.8, W + .08]], [0, 0, 1], 0xffffff);
      if (estatua) {
        const V = 0x6fa890, VE = 0x5c9480, z = g, v = (r0, r1, y0, y1, cor = V, l = 14) => o.tubo(M.massa, ps, pf, r0, z + y0, z + y1, cor, l, r1);
        o.caixa(M.massa, ps - 2.6, ps + 2.6, z - 2, z + 1.4, pf - 2.6, pf + 2.6, CONC); o.caixa(M.massa, ps - 2, ps + 2, z + 1.4, z + 8, pf - 2, pf + 2, 0xc6bfae); o.caixa(M.massa, ps - 2.4, ps + 2.4, z + 8, z + 8.8, pf - 2.4, pf + 2.4, CONC);
        v(1.95, 1.6, 8.8, 13); v(1.6, 1.35, 13, 17); v(1.35, 1.5, 17, 19); v(1.5, .55, 19, 20.1); v(.42, .42, 20.1, 20.6); v(.62, .68, 20.6, 21.4); v(.68, .3, 21.4, 22.3); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; cano(o, M.massa, [ps + Math.cos(a) * 1.9, z + 8.9, pf + Math.sin(a) * 1.9], [ps + Math.cos(a) * 1.36, z + 18, pf + Math.sin(a) * 1.36], .2, .13, VE, 5); }
        v(.86, .86, 21.5, 21.75, VE); for (let i = 0; i < 7; i++) { const a = Math.PI * (i / 6); cano(o, M.massa, [ps + Math.cos(a) * .8, z + 21.7, pf + Math.sin(a) * .8], [ps + Math.cos(a) * 1.8, z + 22.7, pf + Math.sin(a) * 1.8], .1, .02, V, 4); }
        cano(o, M.massa, [ps - 1.2, z + 19, pf], [ps - 1.9, z + 21.6, pf + .3], .46, .36, V, 8); cano(o, M.massa, [ps - 1.9, z + 21.6, pf + .3], [ps - 1.8, z + 24, pf + .4], .34, .24, V, 8); cano(o, M.massa, [ps - 1.8, z + 24, pf + .4], [ps - 1.8, z + 24.9, pf + .4], .2, .55, 0xb58f35, 8); cano(o, M.chapa, [ps - 1.8, z + 24.9, pf + .4], [ps - 1.8, z + 26, pf + .4], .42, .05, 0xf0b93a, 8);
        cano(o, M.massa, [ps + 1.2, z + 18.8, pf], [ps + 1.7, z + 16.6, pf + .7], .44, .34, V, 8); o.caixa(M.massa, ps + 1.1, ps + 2, z + 16, z + 18.2, pf + .7, pf + 1, VE);
      }
      acende(o.fim());
    } };
  }

  // ---------------------------------------------------------------- registro
  const NOMES = { scarpelli: "Estádio Orlando Scarpelli", ressacada: "Estádio da Ressacada", aeroporto: "Floripa Airport", rodoviaria: "Terminal Rita Maria", centrosul: "CentroSul", alesc: "Assembleia Legislativa", caridade: "Imperial Hospital de Caridade", forte: "Fortaleza de São José da Ponta Grossa" };
  const feito = q => {
    switch (q.id) {
      case "scarpelli": return estadio(q, { alt: 9, cores: [0x1d1e20, 0xe9e8e3], faixa: 0x1d1e20, nome: "ESTÁDIO ORLANDO SCARPELLI" });
      case "ressacada": return estadio(q, { alt: 11, cores: [0x1f4fa0, 0xe9ecef], faixa: 0x1f4fa0, nome: "ESTÁDIO DA RESSACADA" });
      case "aeroporto": return aeroporto(q);
      case "rodoviaria": return rodoviaria(q);
      case "centrosul": return centrosul(q);
      case "alesc": return alesc(q);
      case "caridade": return casarao(q, { andares: 4, cor: 0xefe3c2, moldura: 0xfaf8f0, nome: "IMPERIAL HOSPITAL DE CARIDADE" });
      case "caridade2": return casarao(q, { andares: 3, cor: 0xefe3c2, moldura: 0xfaf8f0 });
      case "forte-capela": return casarao(q, { andares: 1, pe: 4.4, cor: 0xf4f1e6, moldura: 0xb9a98a, cruz: true, sobe: 2 });
      case "forte-casa": return casarao(q, { andares: 2, pe: 3.3, cor: 0xf4f1e6, moldura: 0xb9a98a, sobe: 2.2 });
      case "forte-quartel": return casarao(q, { andares: 1, pe: 3.6, cor: 0xf4f1e6, moldura: 0xb9a98a, sobe: 1.6 });
      case "forte": return muralha(q);
      default: return q.id.startsWith("ticen") ? plataforma(q, q.id.slice(-1).toUpperCase()) : havan(q, q.id !== "havan-3");
    }
  };
  for (const q of lista) { if (/^(sj|ic|sh|vi|tt)-/.test(q.id)) continue; const m = feito(q);     // esses ficam em ilha-sao-jose.js
    por({ nome: NOMES[q.id] ?? (q.id.startsWith("havan") ? "Havan" : q.id), x: q.x, z: q.z, erguer: m.erguer, pontos: [], caixas: m.caixas }); }
  // estes endereços já têm fachada própria: a placa genérica de loja não entra por cima
  const TEM = /^(Havan|Terminal de Integração da (Trindade|Lagoa)|Terminal de Integração de Canasvieiras|Terminal Rodoviário Rita Maria|Assembleia Legislativa de Santa Catarina|Estádio (Orlando|Aderbal)|Imperial Hospital de Caridade|Fortaleza de São José)/;
  const t = setInterval(() => { const l = window.MTAIlhaLugares?.lista; if (!l?.length) return; clearInterval(t); for (const q of l) if (TEM.test(q.nome) && lista.some(r => Math.hypot(r.x + window.MTAIlha.OX - q.x, r.z - q.z) < 150)) q.fachada = true; }, 400);
  return Object.freeze({ lista, eixo, caixa, arestas, placa, barra, cano, letreiro, acende, casarao, plataforma });
})();
