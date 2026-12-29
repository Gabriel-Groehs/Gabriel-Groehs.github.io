/* Vale dos Sinos GTA — Avenida Dr. Maurício Cardoso: as torres mais altas, com jardim, piscina e quadra, e o canteiro central arborizado.
   Lugar, planta, cor, altura e desenho das fachadas que aparecem na vista aérea oblíqua (Esri World Imagery, só como referência) e alturas do Google Open Buildings.
   A foto é inclinada: a base de cada torre foi achada descontando 0,69 m de desvio por metro de altura. Suposições: fachadas que a foto não mostra, saguões, cores exatas e as
   espécies das árvores (a foto mostra ipês-rosa floridos no canteiro). Entra depois de nh-cidade.js e antes de vs-avenidas.js, que não mexe no que já está aqui. */
window.VSMauricio = (() => {
  "use strict";
  const M = window.MTAIlhaMarcos, D = window.MTAIlhaMarcosDados, X = M?.pecas?.vs; if (!X || new URLSearchParams(location.search).get("mauricio") === "0") return null;
  const { obra, lin, C, LISO } = M.pecas, { ergue, novo, vao } = X, VIDRO = [8, 3], REBOCO = [8, 0], TIJOLO = [12, 0], PEDRA = [11, 4], METAL = [12, 4];
  const portas = [], est = { torres: 0, arvores: 0, msMax: 0 }, sorte = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  const mundo = (q, u, v) => [q.c[0] + q.n[1] * u + q.n[0] * v, q.c[1] - q.n[0] * u + q.n[1] * v], para = (q, x, z) => { const a = x - q.c[0], b = z - q.c[1]; return [a * q.n[1] - b * q.n[0], a * q.n[0] + b * q.n[1]]; };
  const cx = (q, u, v, w, d) => [...mundo(q, u, v), w / 2, d / 2, Math.atan2(-q.n[0], q.n[1]), -5, 900];
  const BR = lin(0xf1efe8), CZ = lin(0xb9bbb9), ES = lin(0x2c3338), GRAMA = [0x4e6232, 0x526634, 0x4b5f30, 0x556836].map(lin);

  // ================================================================ peças de torre
  /** Uma face do corpo s: 0 frente, 2 fundo, ±1 lados. a corre ao longo da face, o é a distância para fora. */
  function face(L, s, l) {
    const W = s.w / 2, F = s.d / 2, t = L.t, n = L.n, lado = l === 1 || l === -1, m = lado ? F : W;
    const P = l === 0 ? (a, o, h) => L.P(s.u + a, s.v + F + o, h) : l === 2 ? (a, o, h) => L.P(s.u - a, s.v - F - o, h) : (a, o, h) => L.P(s.u + l * (W + o), s.v + a, h), nn = l === 0 ? [n[0], 0, n[1]] : l === 2 ? [-n[0], 0, -n[1]] : [t[0] * l, 0, t[1] * l];
    return { P, m, nn,
      placa(a, b, h0, h1, cor, cel = LISO, o = .05) { L.o.face([P(a, o, h0), P(b, o, h0), P(b, o, h1), P(a, o, h1)], nn, cor, cel, cel === REBOCO || cel === TIJOLO ? [[0, 0], [(b - a) / 4, 0], [(b - a) / 4, (h1 - h0) / 4], [0, (h1 - h0) / 4]] : undefined); },
      laje(a, b, h, e, o, cor, o0 = 0) { L.o.face([P(a, o, h), P(b, o, h), P(b, o, h + e), P(a, o, h + e)], nn, cor); L.o.face([P(a, o0, h + e), P(b, o0, h + e), P(b, o, h + e), P(a, o, h + e)], [0, 1, 0], cor); L.o.face([P(a, o0, h), P(b, o0, h), P(b, o, h), P(a, o, h)], [0, -1, 0], cor.map(c => c * .8)); for (const [x, g] of [[a, -1], [b, 1]]) { const p = P(x, 0, 0), q = P(x + g, 0, 0); L.o.face([P(x, o0, h), P(x, o, h), P(x, o, h + e), P(x, o0, h + e)], [q[0] - p[0], 0, q[2] - p[2]], cor); } } };
  }
  /** Desenhos de fachada vistos na foto. */
  const FACHADA = {
    janelas(f, s, x) { const n = x.n ?? Math.max(1, Math.round(f.m * 2 / (x.passo ?? 3.1))), e = f.m * 2 / n; for (let i = 0; i < n; i++) { const a = -f.m + (i + .5) * e; for (let j = 0; j < s.n; j++) { const h = s.h0 + j * s.p + (x.pe ?? .9), w = x.w ?? 1.5; f.placa(a - w / 2 - .1, a + w / 2 + .1, h - .1, h + (x.a ?? 1.35) + .08, x.friso ?? s.faixa, LISO, .04); f.placa(a - w / 2, a + w / 2, h, h + (x.a ?? 1.35), C.um, VIDRO, .07); } } },
    furada(f, s, x) { const n = Math.round(f.m * 2 / (x.passo ?? 2.4)), e = f.m * 2 / n; for (let j = 0; j < s.n; j++) for (let i = 0; i < n; i++) { if ((i + j * 3) % 5 === 4) continue; const a = -f.m + (i + .5) * e + (j & 1 ? e * .16 : -e * .16), h = s.h0 + j * s.p + 1; f.placa(a - .42, a + .42, h, h + 1, x.cor ?? ES, LISO, .04); f.placa(a - .34, a + .34, h + .06, h + .94, lin(0x5d7482), VIDRO, .06); } },
    prumos(f, s, x) { const n = x.n ?? Math.round(f.m * 2 / 3.6), e = f.m * 2 / n, H = s.h0 + s.n * s.p; for (let i = 0; i < n; i++) { const a = -f.m + i * e; f.placa(a + e * .22, a + e * .78, s.h0, H, x.fundo ?? ES, LISO, .03); for (let j = 0; j < s.n; j++) { const h = s.h0 + j * s.p; f.placa(a + e * .25, a + e * .75, h + .85, h + 2.4, C.um, VIDRO, .06); } } for (let i = 0; i <= n; i++) { const a = -f.m + i * e, w = e * .1; f.placa(Math.max(-f.m, a - w), Math.min(f.m, a + w), s.h0, H, x.cor ?? BR, LISO, .1); } },
    sacadas(f, s, x) { const g = x.guarda ?? lin(0x9fb7c0), k = x.trechos ?? [[-1, 1]]; for (const [a0, b0] of k) { const a = a0 * f.m, b = b0 * f.m; f.placa(a, b, s.h0, s.h0 + s.n * s.p, x.fundo ?? lin(0x4a545a), LISO, .03); for (let j = 0; j < s.n; j++) { const h = s.h0 + j * s.p; f.placa(a + .3, b - .3, h + .1, h + 2.4, C.um, VIDRO, .06); f.laje(a, b, h - .12, .2, x.sai ?? 1.5, x.laje ?? BR); f.placa(a + .05, b - .05, h + .08, h + 1.1, g, x.liso ? LISO : VIDRO, (x.sai ?? 1.5) - .04); } } },
    vidro(f, s, x) { const H = s.h0 + s.n * s.p, n = Math.round(f.m * 2 / 1.6), c = x.cor ?? lin(0x7f97a3); f.placa(-f.m + .2, f.m - .2, s.h0, H, c, VIDRO, .05); for (let i = 0; i <= n; i++) { const a = -f.m + .2 + i * (f.m * 2 - .4) / n; f.placa(a - .05, a + .05, s.h0, H, ES, LISO, .09); } for (let j = 0; j < s.n; j++) f.placa(-f.m + .2, f.m - .2, s.h0 + j * s.p - .25, s.h0 + j * s.p + .25, x.verga ?? ES, LISO, .08); },
    /** Sacadas em arco: g(a) de -1 a 1 dá o quanto a laje avança. */
    curva(f, s, x) {
      const N = x.seg ?? 9, g = x.g, a0 = (x.de ?? -1) * f.m, a1 = (x.ate ?? 1) * f.m, A = i => a0 + (a1 - a0) * i / N, O = i => g(i / N * 2 - 1), la = x.laje ?? BR, gu = x.guarda ?? lin(0x8fa3ac);
      f.placa(a0, a1, s.h0, s.h0 + s.n * s.p, x.fundo ?? lin(0x3d464c), LISO, .03);
      for (let j = 0; j < s.n; j++) { const h = s.h0 + j * s.p; f.placa(a0 + .2, a1 - .2, h + .15, h + 2.45, C.um, VIDRO, .06);
        for (let i = 0; i < N; i++) { const p = f.P(A(i), O(i), 0), q = f.P(A(i + 1), O(i + 1), 0), dx = q[0] - p[0], dz = q[2] - p[2]; let nx = dz, nz = -dx; if (nx * f.nn[0] + nz * f.nn[2] < 0) { nx = -nx; nz = -nz; }
          const v = (h0, h1, c, cel, r = 0) => f.L.o.face([f.P(A(i), O(i) - r, h0), f.P(A(i + 1), O(i + 1) - r, h0), f.P(A(i + 1), O(i + 1) - r, h1), f.P(A(i), O(i) - r, h1)], [nx, 0, nz], c, cel);
          v(h - .16, h + .12, la, LISO); v(h + .12, h + 1.1, gu, x.liso ? LISO : VIDRO, .05); f.L.o.face([f.P(A(i), 0, h + .1), f.P(A(i + 1), 0, h + .1), f.P(A(i + 1), O(i + 1), h + .1), f.P(A(i), O(i), h + .1)], [0, 1, 0], la, LISO); f.L.o.face([f.P(A(i), 0, h - .16), f.P(A(i + 1), 0, h - .16), f.P(A(i + 1), O(i + 1), h - .16), f.P(A(i), O(i), h - .16)], [0, -1, 0], la.map(c => c * .75), LISO); } }
    },
  };
  /** Corpo com fachadas: s = { u, v, w, d, h0, n, p, cor, faixa, cel, f: {0:[tipo, opções], ...} } */
  function corpo(L, s) {
    s.p ??= 3; s.h0 ??= 0; s.u ??= 0; s.v ??= 0; s.faixa ??= BR; const H = s.h0 + s.n * s.p, ini = s.y0 ?? s.h0;
    L.bloco(s.u, s.v, ini, s.w, H - ini + (s.plat ?? 1), s.d, s.cor, s.cel ?? REBOCO, s.cel === TIJOLO ? 2 : 5);
    for (const l of [0, 1, -1, 2]) { const t = s.f?.[l] ?? s.f?.lados; if (!t) continue; const f = face(L, s, l); f.L = L; for (const [tipo, x] of Array.isArray(t[0]) ? t : [t]) FACHADA[tipo](f, s, x ?? {}); }
    L.bloco(s.u, s.v, H + (s.plat ?? 1), s.w + .3, .18, s.d + .3, s.faixa); return H + (s.plat ?? 1) + .18;
  }
  /** Coroamento: casa de máquinas, caixa d'água, pérgola. */
  function coroa(L, u, v, w, d, h, a, cor, beira = BR) { L.bloco(u, v, h, w, a, d, cor, REBOCO, 4); L.bloco(u, v, h + a, w + .35, .22, d + .35, beira); }
  /** Térreo recuado com pilares, vidro e porta em "u". */
  function saguao(L, w, F, h, u, cor, pil = BR) {
    L.placa(-w / 2 + .4, w / 2 - .4, F + .04, .05, h - .3, lin(0x51606a), VIDRO); const n = Math.max(2, Math.round(w / 4)); for (let i = 0; i <= n; i++) L.bloco(-w / 2 + .25 + i * (w - .5) / n, F + .12, 0, .5, h, .5, pil); L.bloco(0, F + .1, h - .4, w, .5, .5, cor);
    L.bloco(u, F + 1.5, 2.75, 4.4, .16, 3, pil); for (const s of [-2, 2]) L.gomo(u + s, F + 2.7, .09, -.4, .09, 2.75, ES, LISO, 8); for (const s of [-1.3, 1.3]) L.bloco(u + s, F + .14, 0, .12, 2.7, .14, ES);
  }

  // ================================================================ peças de jardim (tudo no chão do lote)
  const jardim = (L, k, q) => {
    L.k = k;
    const so = (u, v) => { const p = L.P(u, v); return k.solo(p[0], p[2]) - L.y; }, de = (x, z) => para(q, x, z);
    const J = {
      so, de,
      gramado(pts, i0 = 0) { // quadrilátero no mundo, em malha que acompanha o terreno
        const [a, b, c, d] = pts.map(p => de(...p)), n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)), m = Math.max(1, Math.round(Math.hypot(d[0] - a[0], d[1] - a[1]) / 4)), P = (i, j) => { const s = i / n, t = j / m, u = (a[0] * (1 - s) + b[0] * s) * (1 - t) + (d[0] * (1 - s) + c[0] * s) * t, v = (a[1] * (1 - s) + b[1] * s) * (1 - t) + (d[1] * (1 - s) + c[1] * s) * t; return L.P(u, v, so(u, v) + .16); };
        for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) L.o.face([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], [0, 1, 0], typeof i0 === "number" ? GRAMA[(i * 3 + j * 5 + i0) % 4] : i0, LISO); },
      piscina(x, z, w, d, ang = 0, deck = 0xe6dccb) { const [u, v] = de(x, z), h = Math.max(so(u, v), so(u + w / 2, v), so(u - w / 2, v), so(u, v + d / 2), so(u, v - d / 2)) + .22, g = ang + Math.atan2(L.t[1], L.t[0]), p = L.P(u, v); L.o.caixa(p[0], L.y + h - 2.4, p[2], w + 3, 2.4, d + 3, g, lin(deck), PEDRA, 3); const c = Math.cos(g), s = Math.sin(g), Q = (a, b, y) => [p[0] + c * a - s * b, L.y + h + y, p[2] + s * a + c * b]; for (const [e, cor, y] of [[.18, 0xf4f3ee, .03], [0, 0x3fa9cf, .05]]) L.o.face([Q(-w / 2 - e, -d / 2 - e, y), Q(w / 2 + e, -d / 2 - e, y), Q(w / 2 + e, d / 2 + e, y), Q(-w / 2 - e, d / 2 + e, y)], [0, 1, 0], lin(cor), LISO);
        for (let i = 0; i < 4; i++) { const a = -w / 2 + 1 + i * (w - 2) / 3, f = Q(a, d / 2 + .9, .1); L.o.caixa(f[0], f[1], f[2], .6, .22, 1.3, g, i & 1 ? BR : lin(0x3f7fb0)); } },
      quadra(x, z, w, d, ang) { const [u, v] = de(x, z), g = ang + Math.atan2(L.t[1], L.t[0]), c = Math.cos(g), s = Math.sin(g), p = L.P(u, v), h = Math.max(...[[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => k.solo(p[0] + c * a * w / 2 - s * b * d / 2, p[2] + s * a * w / 2 + c * b * d / 2))) + .2, Q = (a, b, y = 0) => [p[0] + c * a - s * b, h + y, p[2] + s * a + c * b], r = (a, b, e, f, cor, y) => L.o.face([Q(a, e, y), Q(b, e, y), Q(b, f, y), Q(a, f, y)], [0, 1, 0], lin(cor), LISO);
        L.o.caixa(p[0], h - 3, p[2], w, 3, d, g, lin(0xd99a86), PEDRA, 3); const a = w / 2 - 3, b = d / 2 - 4; r(-a, a, -b, b, 0x5f9a78, .03); for (const e of [-a, a]) r(e - .06, e + .06, -b, b, 0xffffff, .05); for (const e of [-b, -b * .5, b * .5, b]) r(-a, a, e - .06, e + .06, 0xffffff, .05); r(-.05, .05, -b * .5, b * .5, 0xffffff, .05); L.o.face([Q(-a - .5, 0, .05), Q(a + .5, 0, .05), Q(a + .5, 0, 1), Q(-a - .5, 0, 1)], [-s, 0, c], lin(0xdfe4e2), LISO); L.o.face([Q(-a - .5, 0, .05), Q(a + .5, 0, .05), Q(a + .5, 0, 1), Q(-a - .5, 0, 1)], [s, 0, -c], lin(0xdfe4e2), LISO); },
      muro(l, alto, cor, grade = 0) { for (let i = 1; i < l.length; i++) { const a = de(...l[i - 1]), b = de(...l[i]), S = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(S / 4)), g = Math.atan2(b[1] - a[1], b[0] - a[0]); for (let j = 0; j < n; j++) { const e = (j + .5) / n, u = a[0] + (b[0] - a[0]) * e, v = a[1] + (b[1] - a[1]) * e, h = so(u, v), p = L.P(u, v), w = S / n + .04, ang = Math.atan2(L.t[1] * Math.cos(g) + L.n[1] * Math.sin(g), L.t[0] * Math.cos(g) + L.n[0] * Math.sin(g)); L.o.caixa(p[0], L.y + h - .8, p[2], w, alto + .8, .2, ang, lin(cor), REBOCO, 3); L.o.caixa(p[0], L.y + h + alto, p[2], w, .08, .3, ang, BR); if (grade) { L.o.caixa(p[0], L.y + h + alto + grade, p[2], w, .05, .05, ang, ES); for (let r = 0; r < w / .3; r++) { const s = -w / 2 + r * .3; L.o.caixa(p[0] + Math.cos(ang) * s, L.y + h + alto, p[2] + Math.sin(ang) * s, .03, grade, .03, ang, ES); } } } } },
      moita(x, z, r, i = 0) { const [u, v] = de(x, z); tufo(L, u, v, so(u, v) + .1, r, i); },
      arvore(x, z, r, cor, i = 0) { const [u, v] = de(x, z); copa(L, u, v, so(u, v), r, lin(cor), i); },
      palmeira(x, z, h = 7) { const [u, v] = de(x, z), y = so(u, v), t = lin(0x8a7a66), f = lin(0x5d8a3a); L.gomo(u, v, .2, y - .3, .14, y + h, t, LISO, 7); for (let i = 0; i < 9; i++) { const g = i * .698, c = Math.cos(g), s = Math.sin(g), p = (r, e, dy) => L.P(u + c * r - s * e, v + s * r + c * e, y + h + dy); for (const w of [1, -1]) L.o.face([p(0, 0, .1), p(1.3, .28 * w, .55), p(2.6, 0, -.35)], [0, 1, 0], f, LISO, [[0, 0], [1, 0], [0, 1]]); for (const w of [1, -1]) L.o.face([p(0, 0, .1), p(1.3, .28 * w, .55), p(2.6, 0, -.35)], [0, -1, 0], f.map(c => c * .7), LISO, [[0, 0], [1, 0], [0, 1]]); } },
    };
    return J;
  };
  /** Folhagem de verdade: a árvore de folhas recortadas do jogo, em três versões (verde, ipê florido e moita). Vai para a cena junta, logo depois da torre. */
  const geos = {}; function geoDe(k, tipo) {
    if (geos[tipo]) return geos[tipo]; const g = geos[tipo] = k.V.geoArvore(k.T), p = g.attributes.position, c = g.attributes.color;
    for (let i = 0; i < c.count; i++) { const folha = c.getY(i) > c.getX(i), l = c.getY(i) / .235; if (!folha) { if (tipo === "moita") p.setXYZ(i, 0, .3, 0); continue; } if (tipo === "ipe") c.setXYZ(i, .98 * l, .37 * l, 1.12 * l); if (tipo === "moita") p.setY(i, (p.getY(i) - .42) * 1.7); }
    g.computeBoundingSphere(); return g;
  }
  const folha = (L, tipo, u, v, h, r, alt, i) => { const k = L.k; if (!k?.Inst) return; if (!k.folhas) { k.folhas = {}; queueMicrotask(() => { for (const [t, l] of Object.entries(k.folhas)) { const m = new k.Inst(geoDe(k, t), k.planta, l.length); l.forEach((e, n) => m.instanceMatrix.array.set(e, n * 16)); m.computeBoundingSphere(); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; k.grupo.add(m); } k.folhas = null; }); } const p = L.P(u, v, h), c = Math.cos(i * 2.4) * r, s = Math.sin(i * 2.4) * r; (k.folhas[tipo] ??= []).push([c, 0, -s, 0, 0, alt, 0, 0, s, 0, c, 0, p[0] - k.ox, p[1], p[2] - k.oz, 1]); };
  const tufo = (L, u, v, h, r, i) => folha(L, "moita", u, v, h - .1, r * 1.1, r * 1.5, i);
  const copa = (L, u, v, h, r, c, i) => folha(L, c ? "arvore" : "ipe", u, v, h - .1, r * 1.15, r * 1.2 + 3.4, i);

  // ================================================================ registro
  const uni = (x, z) => { const l = Math.hypot(x, z); return [x / l, z / l]; };
  function torre(nome, q, caixas, f, porta) {
    q.n = uni(...q.n); const g = ergue(q, (L, w, d, k, o, y0) => f(L, w, d, jardim(L, k, q), y0, k), { piso: "rua", alto: -.36, solto: true });
    novo(nome, q, k => { const t0 = performance.now(); g(k); est.torres++; est.msMax = Math.max(est.msMax, performance.now() - t0); }, 0, caixas.map(c => cx(q, ...c)));
    if (porta) { const p = mundo(q, porta[0], q.d / 2 + .12); portas.push({ nome, cat: "predio", x: p[0], z: p[1], nx: q.n[0], nz: q.n[1], w: 2.4, alt: 2.7 }); }
    M.limpos.push([...q.c, Math.max(q.w, q.d) * .62 + 2]); return q;
  }
  const NOME = "Edifício · Av. Dr. Maurício Cardoso", muda = (nome, x, z, nx, nz) => { const g = D.lugares.find(l => l[0] === nome && l[2] > 1100 && l[2] < 2300 && l[3] < 400 && l[3] > -1400); if (g) { const n = uni(nx, nz); g[2] = x; g[3] = z; g[4] = n[0]; g[5] = n[1]; } };

  // ---------------------------------------------------------------- 1. torre cinza de prumos claros, no trecho reto do começo (esquina com a Rua Itaporanga)
  torre(NOME + " (prumos)", { c: [1241, 70], n: [-.86, .51], w: 17, d: 17, troca: [[1245.1, 63.5]] }, [[0, 0, 17, 17]], (L, w, d, J, y0) => {
    const a = lin(0x9a9d98), b = lin(0xd5d6d0); L.bloco(0, 0, y0, w, 3.8 - y0, d, lin(0x7f827f), REBOCO, 4); saguao(L, w, d / 2, 3.8, 0, b, b);
    const H = corpo(L, { w, d, h0: 3.8, n: 12, cor: a, faixa: b, f: { 0: ["prumos", { n: 5, cor: b }], 1: ["prumos", { n: 5, cor: b }], [-1]: ["prumos", { n: 5, cor: b }], 2: ["janelas", {}] } });
    coroa(L, -3, 2, 7, 6, H, 3, BR); coroa(L, 4, -4, 6, 6, H, 2.4, b); coroa(L, -3, 2, 3, 3, H + 3.2, 1.6, a);
  }, [0]);
  // ---------------------------------------------------------------- 2. torre azul-acinzentada de caixilhos brancos na cobertura, com jardim, piscina redonda e quiosque
  torre(NOME + " (caixilhos brancos)", { c: [1249, 29], n: [-1, -.06], w: 29, d: 15, troca: [[1256.2, 21.3], [1244.3, 38.7], [1254.5, 39.5], [1238.3, 23.1]] }, [[0, 0, 29, 15]], (L, w, d, J, y0) => {
    const a = lin(0x8f9aa1), b = lin(0xe9e9e4); L.bloco(0, 0, y0, w, 4 - y0, d, lin(0x6f7a80), REBOCO, 4); saguao(L, w, d / 2, 4, 0, a, b);
    const H = corpo(L, { w, d, h0: 4, n: 18, cor: a, faixa: b, f: { 0: [["janelas", { n: 8, w: 1.7 }], ["sacadas", { trechos: [[-.36, -.06], [.06, .36]], sai: 1.3 }]], 1: ["janelas", { n: 4 }], [-1]: ["janelas", { n: 4 }], 2: ["janelas", { n: 8 }] } });
    // pergolado branco em volta dos dois terraços
    for (const [u, W, D2] of [[-6.8, 14, 14], [8, 11, 14]]) { L.bloco(u, 0, H, W - 3, 2.8, D2 - 4, lin(0xa9583f), REBOCO, 4); for (const v of [-D2 / 2, D2 / 2]) { for (const e of [0, 1.5]) L.bloco(u, v - Math.sign(v) * e, H + 2.7, W, .3, .3, b); for (let i = 0; i <= W / 1.6; i++) L.bloco(u - W / 2 + i * 1.6, v - Math.sign(v) * .75, H + 2.75, .2, .2, 1.6, b); for (const s of [-1, 0, 1]) L.bloco(u + s * (W / 2 - .2), v, H, .3, 2.7, .3, b); } for (const s of [-1, 1]) L.bloco(u + s * W / 2, 0, H + 2.7, .3, .3, D2, b); }
    J.gramado([[1221.5, 6], [1239, 6], [1239, 50], [1221.5, 50]]); J.piscina(1226, 37, 6.5, 6.5); J.piscina(1233, 41, 5, 9);
    { const [u, v] = J.de(1229, 14), h = J.so(u, v); for (const a of [-1, 1]) for (const c of [-1, 1]) L.bloco(u + a * 2.6, v + c * 2.6, h - .3, .2, 3, .2, lin(0x6a4a34)); L.gomo(u, v, 4.6, h + 2.7, .1, h + 4.6, lin(0xb79a72), TIJOLO, 4); }
    J.muro([[1221.2, 5], [1221.2, 26]], .7, 0xd9d5c8, 1.3); J.muro([[1221.2, 32], [1221.2, 51]], .7, 0xd9d5c8, 1.3); for (let i = 0; i < 6; i++) J.moita(1223, 7 + i * 3.4, .6, i); J.palmeira(1226, 21); J.palmeira(1235, 9, 8); J.arvore(1237, 46, 2.2, 0x4c6a34, 1); J.arvore(1224.5, 47, 2, 0x557538, 2);
  }, [0]);
  // ---------------------------------------------------------------- 3. torre escura de 12 andares girada em relação à rua, com o anexo branco do Zarô
  torre(NOME + " (esquina da Rua Itaporanga)", { c: [1243, -54], n: [-.87, .49], w: 14, d: 17, troca: [[1236, -62.5]] }, [[0, 0, 14, 17]], (L, w, d, J, y0) => {
    const a = lin(0x5d666d), b = lin(0xd8d8d2); L.bloco(0, 0, y0, w, 3.6 - y0, d, lin(0x4c5358), REBOCO, 4); saguao(L, w, d / 2, 3.6, -2, a, b);
    const H = corpo(L, { w, d, h0: 3.6, n: 11, cor: a, faixa: b, f: { 0: [["janelas", { n: 4, w: 1.8, friso: a }], ["sacadas", { trechos: [[-.95, -.45], [.45, .95]], sai: 1.2 }]], 1: ["prumos", { n: 4, cor: lin(0x7b858c), fundo: lin(0x343b40) }], [-1]: ["prumos", { n: 4, cor: lin(0x7b858c), fundo: lin(0x343b40) }], 2: ["janelas", { n: 4 }] } });
    coroa(L, 0, 0, 11, 13, H, .5, b); coroa(L, 2, -2, 6, 7, H + .7, 3.2, BR); for (let i = 0; i < 9; i++) L.bloco(-4.6, -5 + i * 1.2, H + .7, 3.4, .16, .25, b);
  }, [-2]);
  {
    const q = { c: [1239, -77.5], n: uni(-1, -.13), w: 13, d: 19, troca: [] };
    novo("Zarô · Maurício Cardoso", q, ergue(q, (L, w, d, k, o, y0) => { const F = d / 2; L.bloco(0, 0, y0, w, 5.6 - y0, d, BR, REBOCO, 4); L.bloco(0, 0, 5.6, w + .3, .3, d + .3, CZ); L.placa(-w / 2 + .6, w / 2 - .6, F + .04, .1, 3.3, C.um, VIDRO); for (let i = 0; i <= 5; i++) L.bloco(-w / 2 + .6 + i * (w - 1.2) / 5, F + .08, .1, .1, 3.2, .12, ES); L.bloco(0, F + .8, 3.5, w, .2, 1.7, CZ); }, { piso: "rua", alto: -.36, solto: true }), 0, [cx(q, 0, 0, 13, 19)]);
    const p = mundo(q, 0, 9.62); muda("Zarô", p[0], p[1], q.n[0], q.n[1]);
  }
  // ---------------------------------------------------------------- 4. marrom de prumos claros, 12 andares
  torre(NOME + " (marrom)", { c: [1208, -205], n: [.24, .97], w: 38, d: 15, troca: [[1211.2, -206.5]] }, [[0, 0, 38, 15]], (L, w, d, J, y0) => {
    const a = lin(0x7a604c), b = lin(0xb8a48c), es = lin(0x3f352d); L.bloco(0, 0, y0, w, 3.8 - y0, d, es, REBOCO, 4); saguao(L, w, d / 2, 3.8, 8, a, b);
    const H = corpo(L, { w, d, h0: 3.8, n: 12, cor: a, faixa: b, f: { 0: ["prumos", { n: 10, cor: b, fundo: es }], 1: ["prumos", { n: 3, cor: b, fundo: es }], [-1]: ["prumos", { n: 3, cor: b, fundo: es }], 2: ["prumos", { n: 9, cor: a, fundo: es }] } });
    for (const u of [-13, -4.4, 4.4, 13]) coroa(L, u, (u > 0 ? 1 : -1), 6.4, 9, H, 2.6, lin(0xc9c4b8)); coroa(L, 0, -2, 4, 5, H, 4.8, b);
    J.piscina(1236, -216, 5, 4); J.arvore(1231, -186, 2.6, 0x4c6a34, 0); J.arvore(1222, -184, 2.2, 0x587739, 3);
  }, [8]);
  // ---------------------------------------------------------------- 5. torre de tijolo com a quina de vidro azul e os terraços redondos
  torre(NOME + " (vidro azul)", { c: [1178, -157], n: [.88, .47], w: 27, d: 15, troca: [[1181.7, -159.3], [1174.9, -163]] }, [[0, 0, 27, 15]], (L, w, d, J, y0) => {
    const a = lin(0x6e5748), b = lin(0xcfc4b4), g = lin(0x8fa3ac); L.bloco(0, 0, y0, w, 4 - y0, d, lin(0x54443a), REBOCO, 4); saguao(L, w, d / 2, 4, 0, a, b);
    const s = { w, d, h0: 4, n: 21, cor: a, faixa: b, f: { 0: [["prumos", { n: 8, cor: lin(0x8a6f5c), fundo: lin(0x3b3029) }], ["curva", { de: .28, ate: .96, seg: 8, laje: b, guarda: g, g: x => 2.6 * Math.sqrt(Math.max(0, 1 - x * x)) + .2 }], ["curva", { de: -.96, ate: -.28, seg: 8, laje: b, guarda: g, g: x => 2.6 * Math.sqrt(Math.max(0, 1 - x * x)) + .2 }]], 1: ["janelas", { n: 4, friso: a }], [-1]: ["vidro", { cor: lin(0x6fa0d0), verga: lin(0x2f4a68) }], 2: ["janelas", { n: 7, friso: a }] } }, H = corpo(L, s);
    coroa(L, -6, 0, 11, 11, H, 2.8, BR); coroa(L, 7, 0, 10, 10, H, 2.2, b); L.gomo(-6, 0, 4, H + 3, 4, H + 4.4, BR, LISO, 14); L.gomo(-6, 0, 4, H + 4.4, .1, H + 4.8, CZ, LISO, 14);
    J.gramado([[1196, -172], [1219, -176], [1217, -150], [1196, -146]], 2); J.piscina(1206, -169, 9, 5, .4, 0xead9bd); for (let i = 0; i < 7; i++) J.palmeira(1199 + i * 3, -152 - (i % 3) * 3, 5 + i % 3); for (let i = 0; i < 8; i++) J.moita(1217, -174 + i * 3, .7, i);
  }, [0]);
  // ---------------------------------------------------------------- 6. par de torres cinza com a fenda escura no meio, sobre a garagem com a piscina azul na laje
  torre(NOME + " (torres gêmeas)", { c: [1244, -264], n: [.21, .978], w: 36, d: 32, troca: [[1263.5, -288.3], [1258.8, -301.3], [1262.8, -275.6], [1245.7, -281.9], [1238.2, -267.4], [1232.4, -257.2]] }, [[0, 0, 36, 32]], (L, w, d, J, y0) => {
    const a = lin(0x87909a), b = lin(0xc9ced1), v = -d / 2 + 7; L.bloco(0, 0, y0, w, 8.4 - y0, d, lin(0x8d9396), REBOCO, 4); L.bloco(0, 0, 8.4, w + .3, .9, d + .3, BR); L.bloco(0, 0, 9.31, w - .6, .04, d - .6, lin(0x9da3a4)); saguao(L, w, d / 2, 3.8, 6, b, BR); L.placa(-w / 2 + .6, w / 2 - .6, d / 2 + .04, 4.9, 6.9, lin(0x51606a), VIDRO);
    L.bloco(0, v, 9.3, 5, 47, 11, lin(0x3a4147), REBOCO, 4); for (const u of [-9.6, 9.6]) { const H = corpo(L, { u, v, w: 14.4, d: 13.4, h0: 9.3, n: 15, cor: a, faixa: b, f: { 0: ["janelas", { n: 5, w: 1.7, friso: b }], [u > 0 ? 1 : -1]: [["janelas", { n: 4, w: 1.5 }]], 2: ["janelas", { n: 5 }] } }); coroa(L, u, v, 9, 8, H, 2.8, lin(0xcfccc2)); }
    // piscina e solário em cima da garagem
    L.bloco(4, 9, 9.3, 11, .3, 8, lin(0xd9d0c0), PEDRA, 3); L.o.face([L.P(-.5, 6, 9.64), L.P(8.5, 6, 9.64), L.P(8.5, 12, 9.64), L.P(-.5, 12, 9.64)], [0, 1, 0], lin(0x2f6fc0)); for (let i = 0; i < 5; i++) L.bloco(-11, 4 + i * 2.2, 9.3, 7, .5, 1.6, lin(0x39424c), VIDRO, 0);
  }, [6]);
  // ---------------------------------------------------------------- 7. torre clara de sacadas em arco com as colunas cor de tijolo
  torre(NOME + " (sacadas em arco)", { c: [1279, -333], n: [.89, .456], w: 33, d: 15, troca: [[1279.9, -336.9], [1277.7, -323.4], [1273.4, -353.8]] }, [[0, 0, 33, 15]], (L, w, d, J, y0) => {
    const a = lin(0xb4b7b6), b = lin(0xe6e4dd), t = lin(0x8a5a4a); L.bloco(0, 0, y0, w, 4 - y0, d, lin(0x9a9a94), REBOCO, 4); saguao(L, w, d / 2, 4, 0, a, b);
    const arco = x => .5 + 1.9 * Math.sqrt(Math.max(0, 1 - x * x)), op = (de, ate) => ["curva", { de, ate, seg: 7, g: arco, laje: b, guarda: lin(0xc9cdcb), liso: 1 }], s = { w, d, h0: 4, n: 16, cor: a, faixa: b, f: { 0: [op(-.97, -.55), op(-.45, -.04), op(.04, .45), op(.55, .97)], 1: [["curva", { de: -.8, ate: .8, seg: 8, g: arco, laje: b, guarda: lin(0xc9cdcb), liso: 1 }]], [-1]: ["janelas", { n: 4 }], 2: ["janelas", { n: 9 }] } }, H = corpo(L, s);
    for (const u of [-.5, .5, 0]) L.bloco(u * w / 2 * (u ? 1 : 0), d / 2 + .15, 4, 1.4, H - 4.6, .5, t); coroa(L, -9, 0, 9, 9, H, 2.6, lin(0xcfccc2)); coroa(L, 8, 0, 12, 11, H, 2.6, lin(0xcfccc2)); L.gomo(8, 3, 5, H + 2.8, 5, H + 3.6, BR, LISO, 14);
    J.gramado([[1292, -318], [1303, -326], [1296, -342], [1284, -336]].map(p => [p[0] + 3, p[1]]), 1); J.moita(1300, -323, .9, 1); J.palmeira(1301, -331, 6); { const [u, v] = J.de(1298.5, -322); L.gomo(u, v, 2.4, J.so(u, v) - .4, 2.4, J.so(u, v) + .6, lin(0xa9674f), TIJOLO, 14); tufo(L, u, v, J.so(u, v) + .5, 1.2, 2); }
  }, [-6]);
  // ---------------------------------------------------------------- 8. torre octogonal com coroa branca, muro salmão, piscina e quadra de tênis
  torre(NOME + " (octogonal)", { c: [1321, -255], n: [-.88, -.47], w: 21, d: 21, troca: [[1327, -255.9]] }, [[0, 0, 21, 14], [0, 0, 14, 21]], (L, w, d, J, y0) => {
    const a = lin(0x838b8f), b = lin(0xe9e7e0), N = 16, h0 = 4, H = h0 + N * 3, R = 10.5, c = 6.4; // oito faces: quatro largas e quatro chanfros
    const P8 = [[-c, R], [c, R], [R, c], [R, -c], [c, -R], [-c, -R], [-R, -c], [-R, c]]; const face8 = (i, h, g, cor, cel, o = 0, uv, f = 0) => { const p = P8[i], q = P8[(i + 1) % 8], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], l = Math.hypot(...m), n = [m[0] / l, m[1] / l], e = (s, y) => L.P(p[0] + (q[0] - p[0]) * s + n[0] * o, p[1] + (q[1] - p[1]) * s + n[1] * o, y); L.o.face([e(f, h), e(1 - f, h), e(1 - f, g), e(f, g)], [L.t[0] * n[0] + L.n[0] * n[1], 0, L.t[1] * n[0] + L.n[1] * n[1]], cor, cel, uv); };
    const tampa = (r, y, cor) => { const v = P8.map(p => L.P(p[0] * r, p[1] * r, y)); for (let i = 1; i < 7; i++) L.o.face([v[0], v[i], v[i + 1]], [0, 1, 0], cor, LISO, [[0, 0], [1, 0], [0, 1]]); };
    for (let i = 0; i < 8; i++) { const lg = i % 2 === 0; face8(i, y0, h0, lin(0x6d7478), REBOCO, 0, [[0, 0], [2, 0], [2, 1], [0, 1]]); face8(i, h0, H + 1.4, a, REBOCO, 0, [[0, 0], [lg ? 3 : 1.5, 0], [lg ? 3 : 1.5, 12], [0, 12]]); for (let j = 0; j < N; j++) { const h = h0 + j * 3; if (lg) { face8(i, h + .1, h + 2.4, C.um, VIDRO, .05, undefined, .24); face8(i, h - .1, h + .1, b, LISO, 1.2, undefined, .2); face8(i, h + .1, h + 1.1, lin(0x9fb0b8), VIDRO, 1.18, undefined, .2); const p = P8[i], q = P8[i + 1], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], g = Math.hypot(...m), e = (s, o) => L.P(p[0] + (q[0] - p[0]) * s + m[0] / g * o, p[1] + (q[1] - p[1]) * s + m[1] / g * o, h + .1); L.o.face([e(.2, 0), e(.8, 0), e(.8, 1.2), e(.2, 1.2)], [0, 1, 0], b); L.o.face([e(.2, 0), e(.8, 0), e(.8, 1.2), e(.2, 1.2)].map(v => [v[0], v[1] - .2, v[2]]), [0, -1, 0], CZ); for (const s of [.02, .82]) { const f = (x, y, o) => { const r = L.P(p[0] + (q[0] - p[0]) * x + m[0] / g * o, p[1] + (q[1] - p[1]) * x + m[1] / g * o, y); return r; }; L.o.face([f(s + .02, h + .9, .05), f(s + .14, h + .9, .05), f(s + .14, h + 2.2, .05), f(s + .02, h + 2.2, .05)], [L.t[0] * m[0] / g + L.n[0] * m[1] / g, 0, L.t[1] * m[0] / g + L.n[1] * m[1] / g], C.um, VIDRO); } } else { face8(i, h + .8, h + 2.3, b, LISO, .03, undefined, .26); face8(i, h + .9, h + 2.2, C.um, VIDRO, .06, undefined, .3); } } face8(i, H + .3, H + 1.6, BR, LISO, .15); }
    tampa(1, H + .4, lin(0xcfccc2)); for (let i = 0; i < 8; i++) { const p = P8[i], q = P8[(i + 1) % 8]; L.o.face([L.P(p[0], p[1], H + 1.6), L.P(q[0], q[1], H + 1.6), L.P(q[0] * .94, q[1] * .94, H + 1.6), L.P(p[0] * .94, p[1] * .94, H + 1.6)], [0, 1, 0], BR); } coroa(L, 0, 0, 9, 8, H + .4, 4, BR); coroa(L, -3, 4, 5, 4, H + .4, 2.6, lin(0x7a7f86)); L.gomo(4, -5, 2.2, H + .4, 2.2, H + 2.8, lin(0x4a6fb0), LISO, 12); saguao(L, 10, R - .1, 3.8, 0, b, b);
    J.gramado([[1283, -232], [1305, -276], [1313, -272], [1294, -229]], 3); J.piscina(1312, -281, 8, 5, .0); J.quadra(1342, -254, 17, 30, .02); J.muro([[1281, -231], [1289.5, -247.5]], 1.9, 0xd99a7c); J.muro([[1291.5, -251.5], [1307.5, -287]], 1.9, 0xd99a7c); for (let i = 0; i < 9; i++) J.moita(1286 + i * 2.1, -236 - i * 4.2, .8, i); J.palmeira(1303, -262, 8); J.arvore(1296, -240, 2.4, 0x4a6833, 1); J.arvore(1311, -268, 1.9, 0x587739, 4);
  }, [0]);
  // ---------------------------------------------------------------- 9. torre grafite de lâminas verticais
  torre(NOME + " (grafite)", { c: [1361, -366], n: [-.89, -.456], w: 20, d: 14, troca: [[1356.1, -375.9]] }, [[0, 0, 20, 14]], (L, w, d, J, y0) => {
    const a = lin(0x5f686c), b = lin(0xa9afaf); L.bloco(0, 0, y0, w, 3.8 - y0, d, lin(0x4a5256), REBOCO, 4); saguao(L, w, d / 2, 3.8, -4, a, b);
    const H = corpo(L, { w, d, h0: 3.8, n: 10, cor: a, faixa: b, f: { 0: [["vidro", { cor: lin(0x71838b) }]], 1: ["prumos", { n: 5, cor: b }], [-1]: ["prumos", { n: 5, cor: b }], 2: ["janelas", { n: 5 }] } }); coroa(L, 2, 0, 7, 6, H, 2.8, lin(0xc4c0b4)); L.bloco(-5, 0, H, 7, .3, 9, lin(0xb9bcb9), METAL, 3);
  }, [-4]);
  // ---------------------------------------------------------------- 10. a grande de sacadas côncavas em leque, de 23 andares, com a piscina ao lado
  torre(NOME + " (sacadas em leque)", { c: [1335, -447], n: [.3, .954], w: 38, d: 17, troca: [[1342.5, -440.7], [1347.6, -445.5], [1361.1, -434.2]] }, [[0, 0, 38, 17], [0, 9.5, 22, 3]], (L, w, d, J, y0) => {
    const a = lin(0x8b9090), b = lin(0xdcdbd4), es = lin(0x2b2f33); L.bloco(0, 0, y0, w, 4.4 - y0, d, lin(0x5b6063), REBOCO, 4); L.bloco(0, 0, 4.2, w + .4, .3, d + .4, b); saguao(L, w, d / 2, 4.2, -14, a, b);
    const s = { w, d, h0: 4.5, n: 22, cor: a, faixa: b, f: { 0: [["curva", { de: -.62, ate: .62, seg: 14, laje: b, guarda: lin(0x9aa3a6), g: x => .7 + 3 * Math.sqrt(Math.max(0, 1 - x * x * .92)) }]], 1: ["janelas", { n: 4, w: 1.4, friso: b }], [-1]: ["janelas", { n: 4, w: 1.4, friso: b }], 2: ["janelas", { n: 10, w: 1.5 }] } }, H = corpo(L, s), f = face(L, s, 0); f.L = L;
    for (const l of [-1, 1]) { L.bloco(l * w * .335, d / 2 + .25, 4.5, 1.9, H - 4.5, .7, es); for (let j = 0; j < 22; j++) for (const u of [.42, .47]) f.placa(l * w * u - .55, l * w * u + .55, 5.4 + j * 3, 6.9 + j * 3, C.um, VIDRO, .06); }
    for (const [u, W] of [[-13, 10], [13, 10]]) { coroa(L, u, 0, W, 12, H, 3.4, BR); coroa(L, u, -2, W * .5, 6, H + 3.6, 2, BR); } coroa(L, 0, -3, 8, 9, H, 5.6, lin(0xb3aa9a));
    J.piscina(1309, -457, 11, 5, -.3, 0xf0ece2); J.piscina(1306, -451.5, 3, 3, 0, 0xf0ece2); J.gramado([[1352, -428], [1373, -440], [1378, -432], [1356, -418]].map(p => [p[0], p[1] - 4]), 0); { const [u, v] = J.de(1361, -434); L.gomo(u, v, 3.2, J.so(u, v) - .4, 3.2, J.so(u, v) + .7, lin(0xa5654e), TIJOLO, 18); for (let i = 0; i < 5; i++) tufo(L, u + Math.cos(i * 1.26) * 1.7, v + Math.sin(i * 1.26) * 1.7, J.so(u, v) + .55, .9, i); } for (let i = 0; i < 5; i++) J.arvore(1366 + i * 2.6, -441 - i * 3.6, 1.9, i & 1 ? 0x4c6a34 : 0x40592c, i);
  }, [-14]);
  // ---------------------------------------------------------------- 11. a torre caramelo, com a piscina de borda em degraus e o gramado
  torre(NOME + " (caramelo)", { c: [1464, -439], n: [-.707, -.707], w: 15, d: 20, troca: [[1478.1, -461.7], [1471.1, -473.4], [1494.6, -478.1], [1487.6, -487.7]] }, [[0, 0, 15, 20]], (L, w, d, J, y0) => {
    const a = lin(0xb48a5e), b = lin(0xf0eadc); L.bloco(0, 0, y0, w, 4 - y0, d, lin(0x8a6a4a), REBOCO, 4); saguao(L, w, d / 2, 4, 0, a, b);
    const H = corpo(L, { w, d, h0: 4, n: 20, cor: a, faixa: b, f: { 0: [["janelas", { n: 5, w: 1.3, friso: lin(0x8a643f) }], ["sacadas", { trechos: [[-.3, .3]], sai: 1.3, laje: b }]], 1: ["janelas", { n: 7, w: 1.1, friso: lin(0x7c5a3a) }], [-1]: ["janelas", { n: 7, w: 1.1, friso: lin(0x7c5a3a) }], 2: ["janelas", { n: 5 }] } });
    for (const [u, v, W, D2] of [[0, -9.6, 15, .5], [0, 9.6, 15, .5], [-7.1, 0, .5, 19.6], [7.1, 0, .5, 19.6], [0, 3, 15, .4]]) L.bloco(u, v, H, W, 1.5, D2, BR); coroa(L, 0, -2.5, 8, 8, H, 3.4, BR);
    J.piscina(1470, -466, 11, 6, 1.57, 0xe9e2d4); J.piscina(1465.5, -460.5, 4, 4, 1.57, 0xe9e2d4); J.gramado([[1448, -452], [1458, -459], [1450, -441], [1441, -446]].map(p => [p[0] + 4, p[1]]), 2); for (let i = 0; i < 6; i++) J.moita(1451 + i * 3.2, -461 - i * 2.3, .7, i); J.muro([[1449, -459.5], [1464, -470]], .6, 0xcfc6b4, 1.3); J.muro([[1467, -472], [1482, -482.5]], .6, 0xcfc6b4, 1.3); J.palmeira(1486, -466, 7); J.palmeira(1491, -470, 8); J.gramado([[1478, -480], [1497, -492], [1503, -482], [1485, -470]], 1);
  }, [0]);
  // ---------------------------------------------------------------- 12. a torre "furadinha": paredão cinza-claro com janelinhas desencontradas e o outro lado em vidro escuro
  torre(NOME + " (janelinhas)", { c: [1522, -497], n: [-.48, -.877], w: 25, d: 21, troca: [[1528.2, -495.4], [1513.8, -500.5], [1538.8, -495.6]] }, [[0, 0, 25, 21]], (L, w, d, J, y0) => {
    const a = lin(0xb4b6b4), b = lin(0xd9d9d4); L.bloco(0, 0, y0, w, 4.6 - y0, d, lin(0x787c7e), REBOCO, 4); saguao(L, w, d / 2, 4.6, 5, a, b);
    const H = corpo(L, { w, d, h0: 4.6, n: 20, cor: a, faixa: b, f: { 0: ["furada", {}], 1: ["furada", {}], [-1]: ["vidro", { cor: lin(0x55636c), verga: lin(0x22282c) }], 2: ["vidro", { cor: lin(0x55636c), verga: lin(0x22282c) }] } });
    for (const u of [-w / 6, w / 6]) L.bloco(u, 0, H, .5, 1, d - .5, b); L.bloco(0, 0, H, w - .6, .1, d - .6, lin(0xd4c9b6), PEDRA, 3); coroa(L, 0, -d / 2 + 3.4, 9, 6, H, 2.6, a);
    J.muro([[1488, -497], [1505, -508.5]], .5, 0xd6cfc0); for (let i = 0; i < 6; i++) J.moita(1490 + i * 2.6, -495.6 - i * 1.8, .6, i);
  }, [5]);
  { const n = uni(.48, .877); muda("Mais Pastel", 1522 + n[0] * 10.7, -497 + n[1] * 10.7, ...n); }
  // ---------------------------------------------------------------- 13. o branco da cobertura ondulada
  torre(NOME + " (cobertura ondulada)", { c: [1567, -506], n: [-.56, -.83], w: 15, d: 15, troca: [[1564.9, -521.3]] }, [[0, 0, 15, 15]], (L, w, d, J, y0) => {
    const a = lin(0xe4e4df), b = lin(0x59656c); L.bloco(0, 0, y0, w, 4 - y0, d, lin(0xb5b5ae), REBOCO, 4); saguao(L, w, d / 2, 4, 0, a, BR);
    const H = corpo(L, { w, d, h0: 4, n: 9, cor: a, faixa: BR, f: { 0: [["curva", { de: -.9, ate: .9, seg: 10, laje: BR, guarda: lin(0x9fb0b8), g: x => 1.1 + .8 * Math.sin(x * 3) }]], 1: ["janelas", { n: 4, friso: b }], [-1]: ["janelas", { n: 4, friso: b }], 2: ["janelas", { n: 4 }] } });
    for (let i = 0; i < 12; i++) { const x0 = -7.4 + i * 1.23, y = x => H + 3.2 + Math.sin(x * .55) * .7, x1 = x0 + 1.23, f = x => 7.8 + Math.sin(x * .8) * .9; L.o.face([L.P(x0, -2, y(x0)), L.P(x1, -2, y(x1)), L.P(x1, f(x1), y(x1)), L.P(x0, f(x0), y(x0))], [0, 1, 0], BR); L.o.face([L.P(x0, -2, y(x0) - .3), L.P(x1, -2, y(x1) - .3), L.P(x1, f(x1), y(x1) - .3), L.P(x0, f(x0), y(x0) - .3)], [0, -1, 0], CZ); L.o.face([L.P(x0, f(x0), y(x0) - .3), L.P(x1, f(x1), y(x1) - .3), L.P(x1, f(x1), y(x1)), L.P(x0, f(x0), y(x0))], [L.n[0], 0, L.n[1]], BR); } coroa(L, 0, -3.5, 10, 6, H, 2.4, a); for (const u of [-6, 0, 6]) L.gomo(u, 5.6, .16, H, .16, H + 3, BR, LISO, 8);
    J.gramado([[1547, -531], [1560, -523], [1556, -517], [1543, -524]], 3); J.arvore(1551, -524, 2.2, 0x557538, 1);
  }, [0]);
  // ---------------------------------------------------------------- 14. a torre sinuosa de sacadas, com o jardim de caminhos curvos e o canteiro redondo de tijolo
  torre(NOME + " (sinuosa)", { c: [1520, -583], n: [.56, .83], w: 34, d: 15, troca: [[1526.9, -586.9], [1509.2, -561.4]] }, [[0, 0, 34, 15]], (L, w, d, J, y0) => {
    const a = lin(0x9a938a), b = lin(0xd9d3c6), es = lin(0x4b474a); L.bloco(0, 0, y0, w, 4 - y0, d, lin(0x7d766d), REBOCO, 4); saguao(L, w, d / 2, 4, 0, a, b);
    const s = { w, d, h0: 4, n: 18, cor: a, faixa: b, f: { 0: [["curva", { de: -.98, ate: .98, seg: 18, laje: b, guarda: es, liso: 1, g: x => 1.5 + 1.1 * Math.sin(x * 4.4) }]], 1: ["janelas", { n: 4, friso: b }], [-1]: ["janelas", { n: 4, friso: b }], 2: ["janelas", { n: 9 }] } }, H = corpo(L, s);
    coroa(L, -9, 0, 13, 10, H, 3, lin(0xc4bcae)); coroa(L, 9, 0, 13, 10, H, 3, lin(0xc4bcae)); for (const u of [-1.4, 1.4]) coroa(L, u, -2, 1.8, 7, H, 4.6, BR);
    J.gramado([[1524, -566], [1552, -585], [1560, -574], [1532, -556]], 0); J.gramado([[1536, -590], [1550, -599], [1556, -588], [1544, -581]], 2);
    // caminho claro em curva e o canteiro de tijolo
    for (let i = 0; i < 12; i++) { const g = t => { const x = 1530 + t * 26, z = -572 - Math.sin(t * 3) * 7 - t * 4; return [x, z]; }, [x0, z0] = g(i / 12), [x1, z1] = g((i + 1) / 12), p = J.de(x0, z0), q = J.de(x1, z1), l = Math.hypot(q[0] - p[0], q[1] - p[1]), m = [-(q[1] - p[1]) / l * .9, (q[0] - p[0]) / l * .9], e = (u, v) => L.P(u, v, J.so(u, v) + .2); L.o.face([e(p[0] - m[0], p[1] - m[1]), e(q[0] - m[0], q[1] - m[1]), e(q[0] + m[0], q[1] + m[1]), e(p[0] + m[0], p[1] + m[1])], [0, 1, 0], lin(0xe3d3c0), PEDRA, [[0, 0], [1, 0], [1, 1], [0, 1]]); }
    { const [u, v] = J.de(1557, -577); L.gomo(u, v, 3.4, J.so(u, v) - .4, 3.4, J.so(u, v) + .7, lin(0x9a6a55), TIJOLO, 18); for (let i = 0; i < 5; i++) tufo(L, u + Math.cos(i * 1.26) * 1.8, v + Math.sin(i * 1.26) * 1.8, J.so(u, v) + .55, .9, i); } for (let i = 0; i < 6; i++) J.arvore(1529 + i * 4.6, -561 - i * 3 - (i & 1) * 6, 1.8 + (i % 3) * .4, [0x647a34, 0x4c6a34, 0x6f7f3c][i % 3], i);
  }, [0]);
  // ---------------------------------------------------------------- 15. torre prata colada na calçada
  torre(NOME + " (prata)", { c: [1587, -601], n: [.6, .8], w: 17, d: 20, troca: [[1591.1, -608.2]] }, [[0, 0, 17, 20]], (L, w, d, J, y0) => {
    const a = lin(0x9ea4a8), b = lin(0xdddcd6); L.bloco(0, 0, y0, w, 4 - y0, d, lin(0x7d8387), REBOCO, 4); saguao(L, w, d / 2, 4, 3, a, b);
    const H = corpo(L, { w, d, h0: 4, n: 13, cor: a, faixa: b, f: { 0: [["janelas", { n: 5, w: 1.5 }], ["sacadas", { trechos: [[-.98, -.42], [.42, .98]], sai: 1.3, laje: b }]], 1: ["prumos", { n: 6, cor: b, fundo: lin(0x5b646a) }], [-1]: ["prumos", { n: 6, cor: b, fundo: lin(0x5b646a) }], 2: ["janelas", { n: 5 }] } }); coroa(L, -3, 3, 8, 8, H, 2.8, lin(0xcfc9bb)); coroa(L, 4, -4, 7, 8, H, 2.8, lin(0xcfc9bb)); coroa(L, 0, 0, 4, 4, H, 4.8, a);
  }, [3]);
  // ---------------------------------------------------------------- 16. a comprida de aletas claras, atrás das lojas
  torre(NOME + " (aletas)", { c: [1615, -540], n: [-.56, -.83], w: 32, d: 14, troca: [[1615.4, -543.2]] }, [[0, 0, 32, 14]], (L, w, d, J, y0) => {
    const a = lin(0x59616a), b = lin(0xd6d6d0); L.bloco(0, 0, y0, w, 7.5 - y0, d, lin(0x4b5258), REBOCO, 4);
    const s = { w, d, h0: 7.5, n: 19, cor: a, faixa: b, f: { 0: ["vidro", { cor: lin(0x66757e), verga: lin(0x3b4349) }], 1: ["janelas", { n: 4 }], [-1]: ["janelas", { n: 4 }], 2: ["sacadas", { trechos: [[-.96, -.5], [-.46, 0], [.04, .5], [.54, .96]], sai: 1.4, laje: b }] } }, H = corpo(L, s);
    for (let i = 0; i <= 12; i++) L.bloco(-w / 2 + .3 + i * (w - .6) / 12, d / 2 + .5, 7.5, .22, H - 7.5, 1, b); L.bloco(0, 0, H, w - 6, 2.6, .5, b); coroa(L, 9, 0, 8, 8, H, 3.6, a); L.placa(-w / 2 + 1, w / 2 - 1, d / 2 + .04, .3, 6.6, lin(0x51606a), VIDRO);
  });
  // ---------------------------------------------------------------- 17. o conjunto bege de janelas quadradas, com as claraboias em grelha
  torre(NOME + " (bege)", { c: [1729, -738], n: [.68, .733], w: 17, d: 20, troca: [[1729.3, -736.1], [1739.8, -743.5], [1713.5, -752.5], [1726.3, -764.8]] }, [[0, 0, 17, 20], [-3, -22, 27, 24]], (L, w, d, J, y0) => {
    const a = lin(0xd8cdb8), b = lin(0xefe9dc), es = lin(0x4a4640); L.bloco(0, 0, y0, w, 4.4 - y0, d, lin(0xa89d8a), REBOCO, 4); saguao(L, w, d / 2, 4.4, 0, a, b);
    const qd = n => ["janelas", { n, w: 1.15, a: 1.15, pe: 1, friso: es }], H = corpo(L, { w, d, h0: 4.4, n: 11, cor: a, faixa: b, f: { 0: ["vidro", { cor: lin(0x5b6a72), verga: es }], 1: qd(5), [-1]: qd(5) } });
    const grelha = (u, v, W, D2, h) => { L.bloco(u, v, h, W, .25, D2, lin(0x6d6a63), VIDRO, 0); for (let i = 0; i <= 9; i++) L.bloco(u - W / 2 + i * W / 9, v, h + .2, .16, .35, D2, b); for (let i = 0; i <= 8; i++) L.bloco(u, v - D2 / 2 + i * D2 / 8, h + .2, W, .35, .16, b); }; grelha(0, 0, 14, 16, H);
    const s2 = { u: -3, v: -22, w: 27, d: 24, y0, h0: .6, n: 8, cor: lin(0xe6e2d8), faixa: BR, f: { 1: qd(6), [-1]: qd(6), 2: qd(7) } }, H2 = corpo(L, s2); grelha(3, -24, 11, 12, H2); coroa(L, -10, -20, 7, 9, H2, 3, b);
    J.arvore(1742, -728, 2.6, 0x587739, 1); J.gramado([[1738, -735], [1749, -746], [1754, -741], [1743, -729]], 2);
  }, [0]);

  // ================================================================ canteiro central: duas tiras de grama com árvores e o passeio livre no meio
  const TROCO = 15, verdes = []; let copas = 0;
  for (const linha of window.VSCanteiro ?? []) for (let i0 = 0; i0 < linha.length - 1; i0 += TROCO) {
    const l = linha.slice(i0, i0 + TROCO + 1); if (l.length < 2) continue; const m = l[l.length >> 1], ladr = new Set(l.map(p => Math.floor(p[0] / 500) + "_" + Math.floor(p[1] / 500)));
    const ipes = [];
    l.forEach((p, i) => { const j = i0 + i; if (i === l.length - 1 || p[2] < .75 || j % 5 !== 2 || j < 2 || j > linha.length - 3) return; const q = l[i + 1], g = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, s = p[2] < 1.4 ? 0 : (j / 5 | 0) % 2 ? .62 : -.62, x = p[0] - (q[1] - p[1]) / g * p[2] * s, z = p[1] + (q[0] - p[0]) / g * p[2] * s; copas++; if ((j / 5 | 0) % 3 === 1) ipes.push([x, z, 1.9 + sorte(j, 3) * .7, j]); else verdes.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10, 6 + sorte(j, 1) * 2.4, 2.1 + sorte(j, 2) * .8]); });
    novo("", { c: [m[0], m[1]], n: [0, 1] }, k => {
      const o = obra(k), T = l.map((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], g = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / g, (b[0] - a[0]) / g]; }), GUIA = lin(0xb9b6ac), LAJE = [0xa39f95, 0x9b978d, 0xa8a49a].map(lin);
      // corte do canteiro, de guia a guia: grama nas duas beiradas e o passeio de placas no meio, no nível em que se anda
      const P = (j, w, h) => { const p = l[j], x = p[0] + T[j][0] * w, z = p[1] + T[j][1] * w; return [x, k.solo(x, z) + h, z]; }, faixa = (i, a, b, h, cor) => o.face([P(i, a(l[i][2]), h), P(i + 1, a(l[i + 1][2]), h), P(i + 1, b(l[i + 1][2]), h), P(i, b(l[i][2]), h)], [0, 1, 0], cor), beira = m => m - .12, GUIAS = .16;
      for (let i = 0; i < l.length - 1; i++) {
        if (l[i][2] < .5 || l[i + 1][2] < .5) continue; const largo = Math.min(l[i][2], l[i + 1][2]) >= 1.4;
        if (!largo) faixa(i, m => -beira(m) + GUIAS, m => beira(m) - GUIAS, .08, GRAMA[i % 4]);
        else { for (const s of [-1, 1]) faixa(i, () => s * .78, m => s * (beira(m) - GUIAS), .08, GRAMA[(i0 + i) % 4]); faixa(i, () => -.7, () => .7, .085, LAJE[(i0 + i) % 3]); for (const s of [-1, 1]) faixa(i, () => s * .7, () => s * .78, .1, GUIA); }
        for (const s of [-1, 1]) { faixa(i, m => s * (beira(m) - GUIAS), m => s * beira(m), .1, GUIA); const w = j => s * beira(l[j][2]); o.face([P(i, w(i), -.35), P(i + 1, w(i + 1), -.35), P(i + 1, w(i + 1), .1), P(i, w(i), .1)], [T[i][0] * s, 0, T[i][1] * s], GUIA); }
      }
      const L = { k, P: (u, v, h = 0) => [u, h, v], n: [0, 1], t: [1, 0], o, gomo(u, v, r0, h0, r1, h1, cor, cel = LISO, n8 = 8) { for (let i = 0; i < n8; i++) { const g = i * 2 * Math.PI / n8, e = g + 2 * Math.PI / n8, q = (a, r, h) => [u + Math.cos(a) * r, h, v + Math.sin(a) * r], m = (g + e) / 2; o.face([q(g, r0, h0), q(e, r0, h0), q(e, r1, h1), q(g, r1, h1)], [Math.cos(m), (r0 - r1) / Math.max(.2, h1 - h0), Math.sin(m)], cor, cel); } } };
      for (const [x, z, r, i] of ipes) copa(L, x, z, k.solo(x, z) + .1, r, null, i);
      l.forEach((p, i) => { if (i % 2 || p[2] < 1.5 || i === l.length - 1) return; for (const s of [-1, 1]) if (sorte(i0 + i, s + 5) < .5) { const x = p[0] + T[i][0] * s * p[2] * .62, z = p[1] + T[i][1] * s * p[2] * .62; tufo(L, x, z, k.solo(x, z) + .16, .42, i0 + i); } });
      if (o.cheio()) o.malha(k.material);
    }, 0, []);
  }
  est.arvores = copas; window.VSPraca?.plantar(verdes);
  return Object.freeze({ portas, est });
})();
