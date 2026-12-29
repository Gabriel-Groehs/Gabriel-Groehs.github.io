/* Vale dos Sinos GTA — Unisinos, Sapucaia do Sul e Esteio. Os prédios da Unisinos seguem o contorno e o número de andares do OpenStreetMap; a fachada vem de
   fotos do Wikimedia Commons: Setor B com pilares fundos de concreto, Setor E com peitoris brancos e torre de tijolo, biblioteca branca com faixas de vidro escuro, e o
   esqueleto da baleia. As duas prefeituras não têm foto livre: são reconstrução. Entra depois de vs-calcadao.js. */
window.VSSapucaia = (() => {
  "use strict";
  const M = window.MTAIlhaMarcos, D = window.MTAIlhaMarcosDados, X = M?.pecas?.vs, S = window.VSCentro; if (!X || !S || !D) return null;
  const { obra, lin, C, LISO, local } = M.pecas, { novo, dizer, tira } = X, { mundo } = S, OB = D.obras ?? {}, SO = D.soltos ?? {}, VIDRO = [8, 3], REBOCO = [8, 0], est = { predios: 0 };
  /** Dá a volta no contorno do prédio: f(Q, comprimento, ângulo, pano, aresta principal?). Q(d, fora, h) = ponto na aresta. */
  function volta(k, q, f) {
    const m = q.m, n = m.n[0], P = Array.from({ length: n }, (_, i) => [m.p[i * 2], m.p[i * 2 + 1]]), hs = P.map(p => k.solo(p[0], p[1])), y = Math.max(...hs) + .15, y0 = Math.min(...hs) - 1, o = obra(k); let area = 0, maior = 0, ml = 0;
    for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]), v = l + 1.2 * Math.max(0, ((a[0] + b[0]) / 2 - q.c[0]) * q.n[0] + ((a[1] + b[1]) / 2 - q.c[1]) * q.n[1]); if (v > ml) { ml = v; maior = i; } }
    const s = Math.sign(area);
    for (let i = 0; i < n; i++) {
      const a = P[i], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .3) continue; const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], N = [u[1] * s, -u[0] * s], ang = Math.atan2(u[1], u[0]), Q = (d, g, h) => [a[0] + u[0] * d + N[0] * g, h, a[1] + u[1] * d + N[1] * g];
      f({ o, y, y0, l, N, Q, ang, i, frente: i === maior, pano: (d0, d1, g, h0, h1, c, cel = LISO, eu = 3, ev = 3) => o.face([Q(d0, g, h0), Q(d1, g, h0), Q(d1, g, h1), Q(d0, g, h1)], [N[0], 0, N[1]], c, cel, [[0, 0], [(d1 - d0) / eu, 0], [(d1 - d0) / eu, (h1 - h0) / ev], [0, (h1 - h0) / ev]]), barra: (d, g, h0, w, h, e, c, cel = LISO) => { const p = Q(d, g, 0); o.caixa(p[0], h0, p[2], w, h, e, ang, c, cel, 4); }, L: g => { const p = Q(l / 2, 0, 0), t = local(o, p[0] + N[0] * g, p[2] + N[1] * g, N, y); return t; } });
    }
    return { o, y, y0, teto: (h, c) => { const t = m.t; for (let i = 0; i < t.length; i += 3) { const v = [t[i], t[i + 1], t[i + 2]].map(j => [m.p[j * 2], h, m.p[j * 2 + 1]]); o.face([v[0], v[1], v[2], v[2]], [0, 1, 0], c, LISO); } } };
  }
  /** Bloco de aulas de concreto: pilares que saltam da parede em toda a altura, com as janelas no fundo. */
  const bloco = (nome, q, n, t) => k => {
    const A = 3.5, CON = lin(t.pilar), PEI = lin(t.peitoril), FU = lin(t.fundo), PL = lin(t.platibanda), v = volta(k, q, e => {
      const { l, y, y0, pano, barra } = e, H = y + n * A, m = Math.max(1, Math.round(l / t.vao)), p = l / m; pano(0, l, 0, y0, H, FU, REBOCO, 4, 4);
      if (l > 2.4) for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const d0 = i * p + .22, d1 = (i + 1) * p - .22, h = y + j * A; if (e.frente && !j && i === m >> 1) continue; pano(d0, d1, .05, h + 1.05, h + 3, C.um, VIDRO, 2.1, 1.95); pano(d0, d1, .06, h + .1, h + 1.02, PEI); barra((d0 + d1) / 2, .08, h + 2, d1 - d0, .05, .06, lin(0x3a3d3e)); if (t.ar && (i * 7 + j * 3 + e.i) % 5 === 0) barra(d0 + .7, .34, h + .25, .85, .62, .4, lin(0xd9d8d2)); }
      if (l > 2.4) for (let i = 0; i <= m; i++) { const d = Math.min(l - .13, Math.max(.13, i * p)); barra(d, t.fora / 2, y0, .24, H - y0, t.fora, CON); }
      for (let j = 1; j < n; j++) barra(l / 2, t.fora * .35, y + j * A - .2, l, .36, t.fora * .7, CON); barra(l / 2, t.fora / 2, H - .05, l + t.fora * 1.6, 1.05, t.fora + .3, PL);
      if (e.frente) { const L = e.L(0), w = p - .5; L.placa(-w / 2, w / 2, .07, 0, 2.7, lin(0x2a3034), VIDRO); L.bloco(0, 1.8, 2.9, Math.max(4.6, p + 1.6), .22, 3.8, CON); for (const s of [-1, 1]) L.bloco(s * 2, 3.4, -.8, .28, 3.72, .28, CON); L.bloco(0, 3.55, 3.12, 4.4, .62, .08, lin(0x1c2a4a)); dizer(k, L, nome, 0, 3.62, 3.43, 4.2, .5, "#1c2a4a", "#ffffff"); }
    }); v.teto(v.y + n * A + .5, lin(0x8d8b84)); const L = local(v.o, q.c[0], q.c[1], q.n, v.y + n * A + .5); L.bloco(0, 0, 0, 4.4, 1.9, 3, lin(t.caixa)); if (t.torre && n > 1) { const T = local(v.o, q.c[0], q.c[1], q.n, v.y), a = q.w > q.d; T.bloco(a ? q.w / 2 + .6 : 0, a ? 0 : -q.d / 2 - .6, -1, a ? 3.4 : 5, n * A + 4.6, a ? 5 : 3.4, lin(t.torre), [12, 0], 2); T.bloco(a ? q.w / 2 + .6 : 0, a ? 0 : -q.d / 2 - .6, n * A + 3.6, a ? 3.6 : 5.2, .4, a ? 5.2 : 3.6, lin(0xe9e6de)); } v.o.malha(k.material); est.predios++;
  };
  const B = { pilar: 0x9a968c, peitoril: 0xd9d6cc, fundo: 0xb5b0a4, platibanda: 0x8a867b, caixa: 0xa8603c, vao: 2.5, fora: .95, ar: 1 }, E = { pilar: 0xcfcabd, peitoril: 0xf0efe9, fundo: 0xb0623f, platibanda: 0x9d978a, caixa: 0xb8683f, vao: 3.4, fora: 1.15, torre: 0xc0693f }, Dd = { pilar: 0xc9bda6, peitoril: 0x9a5a40, fundo: 0xd3c8b2, platibanda: 0xa8644a, caixa: 0x8a867b, vao: 3, fora: .8, ar: 1 };
  /** Biblioteca: panos brancos cegos entre faixas de vidro escuro de cima a baixo, térreo recuado, torre de tijolo na frente e a claraboia do pátio. */
  const biblioteca = q => k => {
    const n = 6, A = 3.7, AR = lin(0x9b9076), BR = lin(0xf2f2ee), ES = lin(0x2a3036), TI = lin(0xc0693f), TIJ = [12, 0], v = volta(k, q, e => {
      const { l, y, y0, pano, barra } = e, H = y + n * A, m = Math.max(1, Math.round(l / 13)), p = l / m; pano(0, l, -.02, y0, H, BR, LISO); if (l < 1.5) return;
      barra(l / 2, .5, y + 3.3, l + 1, .5, 1.1, lin(0x8b8169)); pano(0, l, .03, y, y + 3.3, ES, VIDRO, 3, 3.3); for (let i = 0; i <= m * 2; i++) barra(Math.min(l - .3, Math.max(.3, i * p / 2)), .5, y0, .5, y + 3.4 - y0, .9, lin(0x8b8169));
      for (let i = 0; i < m; i++) { const d0 = i * p, c = d0 + p / 2, w = Math.min(p * .36, 5); barra(d0 + (p - w) / 4, .5, y + 3.6, (p - w) / 2, H - y - 2.8, 1, BR); barra(d0 + p - (p - w) / 4, .5, y + 3.6, (p - w) / 2, H - y - 2.8, 1, BR); pano(c - w / 2, c + w / 2, .3, y + 3.6, H + .5, lin(0x4a5560), VIDRO, 1.5, 1.85); for (let j = 1; j < n; j++) barra(c, .36, y + j * A + .8, w, .12, .1, lin(0x15181a)); }
      barra(l / 2, .5, H + .3, l + 1.1, .7, 1.2, lin(0xb9b6ab));
      if (e.frente) { const L = e.L(1.2), T = H - y + 4.6; L.bloco(0, .8, -1, 11, T + 1, 4.4, TI, TIJ, 2); L.bloco(0, .8, T, 11.3, .5, 4.7, lin(0xb9b6ab)); for (let j = 1; j < 7; j++) for (const u of [-3.3, 0, 3.3]) L.placa(u - .9, u + .9, 3.04, j * 3.5 + .8, j * 3.5 + 2.1, C.um, VIDRO); L.placa(-2.6, 2.6, 3.05, 0, 3, lin(0x39444a), VIDRO); L.bloco(0, 4.8, 3.3, 11, .28, 4.4, AR); for (const s of [-1, 1]) L.bloco(s * 4.8, 6.4, -.8, .4, 4.1, .4, AR); L.bloco(0, 7.02, 3.4, 7, .8, .08, lin(0x1c2a4a)); dizer(k, L, "BIBLIOTECA UNISINOS", 0, 7.09, 3.8, 6.8, .62, "#1c2a4a", "#ffffff"); }
    }), H = v.y + n * A + 1; v.teto(H - .4, lin(0x86806f)); const L = local(v.o, q.c[0], q.c[1], q.n, H); L.gomo(0, 0, 13, -.6, 13, 1.1, AR, LISO, 8); L.gomo(0, 0, 12.6, 1.1, .3, 4.2, lin(0x9fc9c4), VIDRO, 8); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832 + Math.PI / 8; v.o.viga(L.P(Math.cos(a) * 12.6, Math.sin(a) * 12.6, 1.15), L.P(0, 0, 4.3), .16, BR); } v.o.malha(k.material); est.predios++;
  };
  const caixas = q => { const w = q.w, d = q.d; return [[q.c[0], q.c[1], w / 2, d / 2, Math.atan2(-q.n[0], q.n[1]), -5, 900]]; };
  /** Colisão pelas arestas do contorno: serve também para os prédios em L ou em anel. */
  const muros = q => { const m = q.m, n = m.n[0], r = []; for (let i = 0; i < n; i++) { const a = [m.p[i * 2], m.p[i * 2 + 1]], j = (i + 1) % n, b = [m.p[j * 2], m.p[j * 2 + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 1) r.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, l / 2, .3, Math.atan2(b[1] - a[1], b[0] - a[0]), -5, 900]); } return r; };
  const ANDARES = { a02: 6, b09: 3, c01: 3, e11: 3, e07: 3, d1: 5, b02: 1, b03: 1, b04: 1, b05: 1, b06: 1, b10: 1, b11: 1, b12: 1 };
  for (const [ch, q] of Object.entries(OB)) { if (!ch.startsWith("un_")) continue; const c = ch.slice(3), n = ANDARES[c] ?? 2; novo("Unisinos · " + c.toUpperCase(), q, c === "a02" ? biblioteca(q) : bloco("SETOR " + c[0].toUpperCase() + " · " + c.toUpperCase(), q, Math.max(c[0] === "b" ? 2 : 1, n), c[0] === "e" ? E : c[0] === "b" ? B : Dd), 0, c === "a02" ? muros(q) : caixas(q)); }

  // ---------------------------------------------------------------- a baleia: esqueleto de verdade dentro de meia casca escura, sobre estacas
  if (SO.baleia) {
    tira("Baleia"); const s = SO.baleia, q = { c: [s[0], s[1]], n: [s[2], s[3]], w: 16, d: 5 };
    novo("Baleia da Unisinos", q, k => {
      const o = obra(k), L = local(o, q.c[0], q.c[1], q.n, Math.max(k.solo(...mundo(q, -6, 0)), k.solo(...mundo(q, 6, 0)))), OS = lin(0xe6dfce), O2 = lin(0xcfc5ae), CA = lin(0x2b2c2f), FE = lin(0x26292b), eixo = u => 2.5 - (u > 2 ? (u - 2) ** 2 * .012 : 0) - (u < -3 ? (u + 3) ** 2 * .035 : 0), raio = u => u > 6.6 ? .9 * (8 - u) / 1.4 + .1 : u > -1 ? 1.35 : Math.max(.16, 1.35 + (u + 1) * .19);
      L.bloco(0, 0, -.6, 16.5, .66, 5, lin(0x8f7a68)); for (let i = 0; i < 26; i++) { const u = -7.6 + i * .52; L.bloco(u, 0, eixo(u) + raio(u) * .55, .36, .3, .3, OS); L.bloco(u, 0, eixo(u) + raio(u) * .55 + .26, .1, .34, .24, O2); }
      for (let i = 0; i < 13; i++) { const u = -2.6 + i * .46, r = raio(u); for (const l of [-1, 1]) { let a = [u, l * .1, eixo(u) + r * .6]; for (let j = 1; j <= 5; j++) { const g = j / 5 * 2.5, b = [u - j * .07, l * Math.sin(g) * r * .92, eixo(u) - .1 + Math.cos(g) * r * .72]; o.viga(L.P(...a), L.P(...b), .085, j < 3 ? OS : O2); a = b; } } }
      // crânio: maxilas em arco e a mandíbula aberta
      for (const l of [-1, 1]) { let a = [3.6, l * .5, 3.1]; for (let j = 1; j <= 6; j++) { const f = j / 6, b = [3.6 + f * 4.1, l * (.5 + Math.sin(f * 3.1) * .42) * (1 - f * .55), 3.1 + Math.sin(f * 2.4) * .55 - f * .7]; o.viga(L.P(...a), L.P(...b), .34 - f * .14, OS); a = b; } a = [3.5, l * .75, 1.7]; for (let j = 1; j <= 6; j++) { const f = j / 6, b = [3.5 + f * 4.3, l * (.75 + Math.sin(f * 3.14) * .75) * (1 - f * .6), 1.7 - Math.sin(f * 3) * .25]; o.viga(L.P(...a), L.P(...b), .24 - f * .08, OS); a = b; } o.viga(L.P(2.4, l * 1.1, 1.7), L.P(1.3, l * 2.2, .95), .22, OS); o.viga(L.P(1.3, l * 2.2, .95), L.P(-.5, l * 2.9, .5), .16, O2); }
      L.bloco(3.3, 0, 2.2, 1.1, 1.2, 1.2, OS);
      // casca escura por cima e por trás
      for (let i = 0; i < 16; i++) { const u0 = -7.8 + i, u1 = u0 + 1.02, f = (u, g) => { const r = raio(u) + .34; return [u, -Math.sin(g) * r * 1.15, eixo(u) + Math.cos(g) * r * 1.02 + .1]; }; for (let j = 0; j < 7; j++) { const g0 = -.35 + j * .36, g1 = g0 + .36, P = [f(u0, g0), f(u1, g0), f(u1, g1), f(u0, g1)].map(p => L.P(...p)), m = (g0 + g1) / 2, a = L.P(0, 0, 0), b = L.P(0, -Math.sin(m), Math.cos(m)), N = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; o.face(P, N, CA); o.face([P[3], P[2], P[1], P[0]], N.map(v => -v), lin(0x3a3c40)); } }
      for (const l of [-1, 1]) o.face([L.P(-7.6, 0, eixo(-7.6)), L.P(-8.4, l * 1.7, eixo(-7.6) + .2), L.P(-9, l * 1.6, eixo(-7.6) + .25), L.P(-8.2, 0, eixo(-7.6))], [0, 1, 0], CA);
      for (const u of [-6.4, -3.6, -.6, 2.4, 4.8]) for (const l of [-.55, .55]) o.viga(L.P(u, l, -.1), L.P(u, l, eixo(u) - raio(u) * .3), .1, FE); const W = local(o, ...mundo(q, 4.5, 4), q.n, k.solo(...mundo(q, 4.5, 4))); W.bloco(0, 0, -.3, 1.7, 1.25, .12, FE); dizer(k, W, "BALEIA DA\nUNISINOS", 0, .08, .62, 1.6, .56, "#1c2a4a", "#ffffff"); o.malha(k.material);
    }, 0, [[...q.c, 8, 1.7, Math.atan2(-q.n[0], q.n[1]), -5, 900]]);
    M.limpos.push([...q.c, 11]);
  }
  // ---------------------------------------------------------------- prefeituras (sem foto livre)
  for (const [ch, nome, n, t] of [["prefsapucaia", "PREFEITURA DE SAPUCAIA DO SUL", 3, { pilar: 0xf0eee6, peitoril: 0x2f6b9a, fundo: 0xdedbd0, platibanda: 0x2f6b9a, caixa: 0x8a867b, vao: 3.2, fora: .6, ar: 1 }], ["prefesteio", "PREFEITURA DE ESTEIO", 3, { pilar: 0xe9e4d6, peitoril: 0x3f7a4c, fundo: 0xd9d3c4, platibanda: 0x3f7a4c, caixa: 0x8a867b, vao: 3.2, fora: .6, ar: 1 }]]) if (OB[ch]) novo(nome.replace("PREFEITURA DE", "Prefeitura de").replace(/ ([A-Z])([A-Z]+)/g, (_, a, b) => " " + a + b.toLowerCase()), OB[ch], bloco(nome.replace("PREFEITURA DE ", "PREFEITURA · "), OB[ch], n, t), 0, caixas(OB[ch]));
  /** Nome dos dois parques sem rua por perto: sem isto o letreiro mostra o bairro vizinho. */
  const cerca = window.VSZooDados?.limite ?? [];
  function zona(x, z) {
    if (x > -2260 && x < -1740 && z > 11770 && z < 12340) return "Unisinos";
    return x > -5200 && x < -2850 && z > 11300 && z < 13600 && dentro(x, z) ? "Parque Zoológico" : null;
  }
  function dentro(x, z) { let d = false; for (let i = 0, j = cerca.length - 2; i < cerca.length; j = i, i += 2) if (cerca[i + 1] > z !== cerca[j + 1] > z && x < (cerca[j] - cerca[i]) * (z - cerca[i + 1]) / (cerca[j + 1] - cerca[i + 1]) + cerca[i]) d = !d; return d; }
  return Object.freeze({ est, volta, bloco, zona });
})();
