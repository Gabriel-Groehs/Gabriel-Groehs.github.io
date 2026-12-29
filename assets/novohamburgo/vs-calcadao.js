/* Vale dos Sinos GTA — Calçadão Osvaldo Cruz, as duas sedes da Escola Oswaldo Cruz e os quarteirões da Primeiro de Março e da Pedro Adams.
   Contornos medidos na vista aérea; fachadas do Calçadão, da sede de 1929 e do portão da IENH seguem fotos publicadas (só como referência: nenhuma foto
   vai no jogo). Onde não há foto (Royal Park, Aldo, lojas da Primeiro de Março e da Pedro Adams) a frente é reconstrução plausível, e os nomes sem
   fonte são inventados. Entra depois de vs-praca.js. */
window.VSCalcadao = (() => {
  "use strict";
  const M = window.MTAIlhaMarcos, X = M?.pecas?.vs, S = window.VSCentro, Z = window.VSPraca, TR = window.VSTerreos;
  if (!X || !S || !Z || !TR) return null;
  const { obra, lin, C, LISO, local } = M.pecas, { novo, jan, serie, vao, aguasU, aguasV, aguas4 } = X, { mundo } = S, { cx, sorte, fonte, painel, naParede, doLado } = S.kit;
  const METAL = [12, 4], TABUA = [12, 6], FOLHA = [12, 7], VIDRO = [8, 3], REBOCO = [8, 0], TELHA = [7, 0], PORTA = [11, 7], TIJOLO = [12, 0];
  const PT = lin(0x23272b), BR = lin(0xf1efe8), CZ = lin(0x9a9b98), CC = lin(0x85878a);
  const est = { predios: 0, lojas: 0, erro: "" }, portas = [];

  // ================================================================ peças
  /** Frente de a (esquerda de quem olha da rua) até b (direita), com d de fundo. */
  const deFrente = (a, b, d, troca) => { const w = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / w, (b[1] - a[1]) / w], n = [-t[1], t[0]]; return { c: [(a[0] + b[0]) / 2 - n[0] * d / 2, (a[1] + b[1]) / 2 - n[1] * d / 2], n, w, d, troca }; };
  /** Prédio com o piso na cota mais alta da calçada; lojas: [{u0,u1,i,t,f,c,…}] viram portas em que se entra. */
  function predio(nome, a, b, d, troca, lojas, f, caixas) {
    const q = deFrente(a, b, d, troca), W = q.w / 2, F = d / 2; q.lojas = lojas;
    for (const s of lojas) if (!s.fecha) { const p = mundo(q, s.ud ?? (s.u0 + s.u1) / 2, F + (s.v ?? -.3)), l = TR.lugar(p[0], p[1], q.n[0], q.n[1], Math.min(8, s.u1 - s.u0 - .7), 0, 3.4, s.i ?? 0); s.t ??= TR.N[s.i]; const t = s.nome ?? s.t.toLowerCase().replace(/(^|\s|')(\S)/g, (m, x, y) => x + y.toUpperCase()).replace(/\s(Do|Da|De|E|Com)\s/g, m => m.toLowerCase()); portas.push({ nome: t, cat: s.cat ?? l.cat, x: p[0], z: p[1], nx: q.n[0], nz: q.n[1], w: l.w, alt: 3.2, planta: s.planta ?? l.faz(), apaga: s.apaga }); est.lojas++; }
    novo(nome, q, k => {
      const o = obra(k), B = montar(k, o, q);
      f(B); for (let i = 0; i < B.placas.length; i += 48) S.kit.estampar(k, "calc" + nome + i, B.placas.slice(i, i + 48));
      o.malha(k.material); est.predios++;
    }, 0, caixas ? caixas(q) : [cx(q, -W, W, -F, F, 900)]);
    return q;
  }
  /** Base de um prédio: piso na cota mais alta da calçada, embasamento até o ponto mais baixo do lote. */
  function montar(k, o, q) {
      const W = q.w / 2, F = q.d / 2, d = q.d, so = (u, v) => { const p = mundo(q, u, v); return k.solo(p[0], p[1]); }, us = [-1, -.5, 0, .5, 1].map(s => s * W);
      const y = Math.max(...us.map(u => so(u, F + .8))) + .1, y0 = Math.min(...us.flatMap(u => [so(u, F + .8), so(u, -F), so(u, 0)])) - y - 1.2, L = local(o, q.c[0], q.c[1], q.n, y); L.o = o; L.y = y;
      return { k, o, L, q, W, F, d, y0, y, placas: [], solo: u => so(u, F + .8) + .1 - y };
  }
  const letra = (B, txt, u, v, h, w, a, fundo, tinta) => B.placas.push({ txt, fundo, tinta, peso: 800, pts: [B.L.P(u - w / 2, v, h), B.L.P(u + w / 2, v, h), B.L.P(u + w / 2, v, h + a), B.L.P(u - w / 2, v, h + a)], n: [B.L.n[0], 0, B.L.n[1]] });
  /** Letreiro de canto, preso na parede e lido por quem vem andando pela calçada. */
  const bandeira = (B, txt, u, v, h, w, a, fundo, tinta) => { const L = B.L; L.bloco(u, v, h - .04, .14, a + .08, w + .08, PT); for (const s of [-1, 1]) B.placas.push({ txt, fundo, tinta, peso: 800, pts: [L.P(u + s * .08, v + s * w / 2, h), L.P(u + s * .08, v - s * w / 2, h), L.P(u + s * .08, v - s * w / 2, h + a), L.P(u + s * .08, v + s * w / 2, h + a)], n: [L.t[0] * s, 0, L.t[1] * s] }); };
  /** O que se vê na vitrine: manequins, sapatos, doces, prateleiras. */
  function mostra(L, a, b, v, h, i, m) {
    if (m) { // eletro: televisores e geladeiras; celular: mesas com aparelhos; móveis: sofá, abajur e quadro
      const w = b - a, P = (x0, x1, y0, y1, c, z = .03) => L.placa(Math.max(a, x0), Math.min(b, x1), v + z, h + y0, h + y1, lin(c), LISO); L.placa(a, b, v, h, h + 2.3, lin(m === "moveis" ? 0xb9a78f : 0xc9d0d4), LISO); P(a, b, 2.12, 2.2, 0xfff6dc, .01); P(a, b, 0, .06, 0x8a8378, .02);
      const n = Math.max(1, Math.floor(w / 1.25)), e = w / n; for (let j = 0; j < n; j++) { const u = a + (j + .5) * e, s = sorte(j, i + 5);
        if (m === "eletro") { if ((j + i) % 3 === 1) { P(u - .36, u + .36, .06, 1.75, s < .5 ? 0xf2f3f3 : 0xaab1b5); P(u - .36, u + .36, 1.2, 1.22, 0x6d7478, .04); P(u + .24, u + .28, .7, 1.1, 0x6d7478, .04); } else { P(u - .5, u + .5, .06, .55, 0x5a4636); for (const y of [.62, 1.36]) { P(u - .54, u + .54, y, y + .62, 0x15181b); P(u - .5, u + .5, y + .04, y + .58, [0x2f7fc0, 0x3f9a5a, 0xc05a2f, 0x7a3fa0][(j + (y > 1 ? 2 : 0) + i) % 4], .04); P(u - .5, u + .1, y + .04, y + .22, [0xe9c46a, 0xbfe0ea][j & 1], .05); } } }
        else if (m === "fone") { P(u - .5, u + .5, .06, .85, 0xf4f4f2); P(u - .5, u + .5, .85, .9, 0x9aa2a6, .04); for (const x of [-.34, -.1, .14, .36]) { P(u + x - .05, u + x + .05, .9, 1.12, 0x15181b, .04); P(u + x - .042, u + x + .042, .915, 1.1, [0x4aa0e0, 0xe06a9a, 0x6ac08a][(j + (x > 0)) % 3], .05); } P(u - .42, u + .42, 1.32, 1.98, [0x7a3fa0, 0xe8402c, 0x2f7fc0][(j + i) % 3]); P(u - .16, u + .16, 1.4, 1.9, 0xf4f4f2, .04); }
        else if (j % 2 === 0) { const c = [0x7a8a94, 0xa9583a, 0x5f7f6a][(j + i) % 3]; P(u - .55, u + .55, .12, .45, c); P(u - .55, u + .55, .45, .85, c, .025); for (const x of [-.55, .43]) P(u + x, u + x + .12, .12, .62, 0x4a4038, .04); P(u - .35, u + .35, 1.2, 1.75, 0x3a3a38); P(u - .3, u + .3, 1.25, 1.7, 0xd9c49a, .04); } else { P(u - .42, u + .42, .55, .62, 0x7d5535); for (const x of [-.38, .32]) P(u + x, u + x + .06, .06, .55, 0x7d5535); P(u - .02, u + .02, .62, 1.05, 0x3a3a38); P(u - .18, u + .18, 1.05, 1.35, 0xffeec0, .04); } }
      return;
    }
    const r = i & 7, w = b - a, T = [0xb5483a, 0x35506e, 0xd9a441, 0x4f8a8b, 0xe9e4d8, 0x7a3f5f, 0x2f7f5a];
    L.placa(a, b, v, h, h + 2.3, lin([0x7d6f62, 0x8a7a64, 0x8a6a44, 0x5e666c, 0x74807c, 0x86747c, 0x666c72, 0x5a5f64][r]), LISO); L.placa(a, b, v + .01, h + 2.12, h + 2.2, lin(0xfff6dc), LISO);
    if (r === 0 || r === 5) { const n = Math.max(1, Math.floor(w / .85)); for (let j = 0; j < n; j++) { const u = a + (j + .5) * w / n, c = lin(T[(i + j * 3) % 7]), c2 = lin(T[(i + j * 5 + 2) % 7]), y = h + .12, q = (pts, cor) => L.o.face(pts.map(([x, z]) => L.P(u + x, v + .03, y + z)), [L.n[0], 0, L.n[1]], cor, LISO); q([[-.13, 0], [.13, 0], [.16, .85], [-.16, .85]], c2); q([[-.15, .8], [.15, .8], [.23, 1.38], [-.23, 1.38]], c); q([[-.07, 1.42], [.07, 1.42], [.08, 1.64], [-.08, 1.64]], lin(0xe5cdb4)); } }
    else { const n = r === 1 ? 5 : 4, m = Math.max(2, Math.floor(w / (r === 1 ? .34 : .28))); for (let l = 0; l < n; l++) { const y = h + .25 + l * (r === 1 ? .36 : .44); L.placa(a + .05, b - .05, v + .02, y - .03, y, lin(0xd9d3c4), LISO); for (let j = 0; j < m; j++) { const s = sorte(j + l * 7, i); if (s < .14) continue; const u = a + (j + .5) * w / m, e = w / m * .34; L.placa(u - e, u + e, v + .03, y, y + (r === 1 ? .1 : .12 + s * .2), lin(r === 2 ? [0xd59a4f, 0xb5703a, 0xe5c07a, 0x8c4a24][(j + l) % 4] : T[(j * 3 + l + i) % 7]), LISO); } } }
  }
  /** Loja no térreo: vitrine iluminada, porta de vidro, faixa com o nome e toldo ou marquise. A = altura do forro do térreo. */
  function loja(B, s, A) {
    const { L, F } = B, u = (s.u0 + s.u1) / 2, w = s.u1 - s.u0, h = B.solo(u), v = F - .34, dw = Math.min(1.9, w * .4), ud = s.ud ?? u, topo = h + 2.72, cor = lin(s.esq ?? 0x3a3f44), fh = Math.min(1, A - topo - .12);
    if (s.fecha) { L.placa(s.u0 + .3, s.u1 - .3, v + .02, h, topo, lin(0xa9adae), METAL); for (let i = 1; i < 14; i++) L.placa(s.u0 + .3, s.u1 - .3, v + .03, h + i * .19, h + i * .19 + .03, lin(0x7d8285), LISO); }
    else {
      for (const [a, b] of [[s.u0 + .28, ud - dw / 2], [ud + dw / 2, s.u1 - .28]]) if (b - a > .4) { L.bloco((a + b) / 2, v + .04, h - .3, b - a, .62, .1, lin(s.base ?? 0x4a4744)); mostra(L, a, b, v + .01, h + .32, s.i ?? 0, s.m); for (const e of [a + .04, b - .04]) L.bloco(e, v + .06, h, .07, 2.72, .1, cor); if (b - a > 2.2) L.bloco((a + b) / 2, v + .06, h + .32, .05, 2.4, .08, cor); }
      L.placa(ud - dw / 2, ud + dw / 2, v + .02, h, h + 2.3, C.um, VIDRO); L.bloco(ud, v + .06, h, .05, 2.3, .08, cor); for (const e of [-.12, .12]) L.bloco(ud + e, v + .1, h + .85, .035, .5, .05, lin(0xc9ced1)); L.bloco(ud, v + .06, h + 2.3, dw, .08, .1, cor); L.placa(ud - dw / 2, ud + dw / 2, v + .02, h + 2.38, topo, lin(0x59666c), VIDRO); L.bloco(ud, F + .1, h - .2, dw + .2, .2, .7, lin(0x77726a));
    }
    L.bloco(u, v + .1, topo, w - .4, .1, .26, cor);
    if (fh > .3 && !s.real) { const fw = Math.min(w - .5, s.fw ?? 99); L.bloco(s.uf ?? u, F - .12, topo + .1, fw, fh, .3, lin(parseInt((s.f ?? "#2c3140").slice(1), 16))); letra(B, s.t, s.uf ?? u, F + .045, topo + .14, fw - .1, fh - .08, s.f ?? "#2c3140", s.c ?? "#f7f3e8"); }
    if (s.tol) { const a = lin(s.tol), n = Math.max(3, Math.round(w / .5)), h1 = topo + .06; for (let i = 0; i < n; i++) { const x0 = s.u0 + .25 + i * (w - .5) / n, x1 = x0 + (w - .5) / n, c = i & 1 && s.tol2 !== 0 ? lin(s.tol2 ?? 0xf3efe4) : a; L.o.face([L.P(x0, F + 1.15, h1 - .5), L.P(x1, F + 1.15, h1 - .5), L.P(x1, F, h1), L.P(x0, F, h1)], [L.n[0] * .4, 1, L.n[1] * .4], c, LISO); L.o.face([L.P(x0, F + 1.15, h1 - .5), L.P(x1, F + 1.15, h1 - .5), L.P(x1, F, h1), L.P(x0, F, h1)], [0, -1, 0], c, LISO); L.placa(x0, x1, F + 1.15, h1 - .72, h1 - .5, c, LISO); } }
    if (s.lado) bandeira(B, s.lado === true ? s.t : s.lado, s.u1 - .3, F + .55, topo + .35, .9, .55, s.f ?? "#2c3140", s.c ?? "#f7f3e8");
  }
  /** Janela com caixilho, peitoril e montantes. */
  function janela(L, u, v, h, w, a, cor, mont = 2, sombra = 0) {
    if (mont === 0) { L.placa(u - w / 2 - .09, u + w / 2 + .09, v + .02, h - .16, h + a + .09, cor, LISO); L.placa(u - w / 2, u + w / 2, v + .04, h, h + a, C.um, VIDRO); return; }
    L.placa(u - w / 2 - .09, u + w / 2 + .09, v + .02, h - .09, h + a + .09, cor, LISO); L.placa(u - w / 2, u + w / 2, v + .035, h, h + a, C.um, VIDRO); for (let i = 1; i < mont; i++) L.bloco(u - w / 2 + i * w / mont, v + .05, h, .05, a, .05, cor); L.bloco(u, v + .07, h - .15, w + .3, .08, .22, cor); if (sombra) L.placa(u - w / 2, u + w / 2, v + .045, h + a * (1 - sombra), h + a, lin(0xd9d4c6), LISO);
  }
  const ar = (L, u, v, h) => { L.bloco(u, v + .18, h, .78, .52, .34, lin(0xe4e4de)); L.placa(u - .3, u + .3, v + .355, h + .06, h + .46, lin(0x8d9294), METAL); };
  /** Um trecho de quarteirão: térreo com lojas recuado, andares em cima, platibanda, telhado e fundos. */
  function trecho(B, s) {
    const { L, F, y0 } = B, { u0, u1, and = 2, A = 4.1, p = 3.1, cor = BR, friso = BR, lojas = [], tipo = "jan" } = s, u = (u0 + u1) / 2, w = u1 - u0, dd = s.d ?? B.d, vm = F - dd / 2, H = A + (and - 1) * p, d2 = lin(s.barra ?? 0x6f6a62);
    L.bloco(u, vm - .17, y0, w, A - y0, dd - .34, cor, REBOCO, 4); if (and > 1) L.bloco(u, vm, A, w, H - A, dd, cor, REBOCO, 4);
    for (const x of [u0 + .14, u1 - .14, ...lojas.slice(1).map(l => l.u0)]) { L.bloco(x, F - .17, y0, .28, A - y0, .36, s.pilar ?? cor); L.bloco(x, F - .15, y0, .3, B.solo(x) + .5 - y0, .36, d2); }
    for (const l of lojas) loja(B, l, A);
    if (s.marquise) { const m = s.marquise === true ? 1.7 : s.marquise; L.bloco(u, F + m / 2 - .1, A - .16, w, .2, m + .2, friso); L.bloco(u, F + m / 2 - .1, A - .2, w - .2, .04, m, lin(0xdad7ce)); }
    else L.bloco(u, F + .06, A - .12, w, .2, .24, friso);
    for (let f = 1; f < and; f++) {
      const h = A + (f - 1) * p, n = s.n ?? Math.max(1, Math.round(w / 2.6)), jw = s.jw ?? Math.min(1.6, w / n * .62), ja = s.ja ?? 1.5, hj = h + (s.pe ?? .95);
      if (tipo === "jan") serie(n, u0 + .3, u1 - .3, (x, i) => { janela(L, x, F, hj, jw, ja, friso, s.leve && f > 3 ? 0 : s.mont ?? 2, sorte(x, f) < .35 ? .3 + sorte(f, x) * .5 : 0); if (sorte(x * 3, f + 2) < (s.ar ?? .22)) ar(L, x + jw * .1, F, h + .22); });
      else if (tipo === "faixa" || tipo === "grade") { L.placa(u0 + .3, u1 - .3, F + .03, hj, hj + ja, C.um, VIDRO); const m = Math.round((w - .6) / 1.2); for (let i = 0; i <= m; i++) L.bloco(u0 + .3 + i * (w - .6) / m, F + .05, hj, .06, ja, .08, friso); L.bloco(u, F + .06, hj - .12, w - .4, .12, .22, friso); L.bloco(u, F + .06, hj + ja, w - .4, .12, .22, friso);
        if (tipo === "grade") { L.bloco(u, F + .3, hj - .4, w, .16, .7, lin(0xb9b5aa)); const g = Math.round(w / .19); for (let i = 0; i <= g; i++) L.bloco(u0 + .3 + i * (w - .6) / g, F + .32, hj - .2, .022, ja + .35, .022, s.ferro ?? PT); for (const e of [0, .5, 1]) L.bloco(u, F + .32, hj - .2 + e * (ja + .33), w - .5, .035, .03, s.ferro ?? PT); } }
      else if (tipo === "pele") { L.placa(u0 + .2, u1 - .2, F + .04, h + .1, h + p, lin(s.vidro ?? 0xbfd6e2), VIDRO); const m = Math.round(w / 1.5); for (let i = 0; i <= m; i++) L.bloco(u0 + .2 + i * (w - .4) / m, F + .07, h, .06, p, .08, PT); for (const e of [.1, p * .4]) L.bloco(u, F + .07, h + e, w - .3, .05, .08, PT); }
      else if (tipo === "brise") { L.placa(u0 + .3, u1 - .3, F + .03, h + .5, h + p - .3, C.um, VIDRO); const m = Math.round(w / .62); for (let i = 0; i <= m; i++) L.bloco(u0 + .25 + i * (w - .5) / m, F + .28, h + .3, .07, p - .35, .5, friso); for (const e of [.25, p - .1]) L.bloco(u, F + .28, h + e, w, .1, .56, friso); }
      else if (tipo === "cega") { const m = Math.round(w / 1.6); L.placa(u0, u1, F + .02, h, h + p, lin(s.placa ?? 0xe9e7e0), METAL); for (let i = 0; i <= m; i++) L.placa(u0 + i * w / m - .012, u0 + i * w / m + .012, F + .03, h, h + p, lin(0x6b6f72), LISO); L.placa(u0, u1, F + .03, h + p / 2, h + p / 2 + .02, lin(0x6b6f72), LISO); }
      if (f > 1 && tipo !== "pele" && tipo !== "cega") L.bloco(u, F + .04, h - .1, w, .16, .16, friso);
    }
    // platibanda, telha metálica, caixa d'água, fundos
    const pl = s.plat ?? .9; L.bloco(u, F - .12, H, w, pl, .26, s.corPlat ?? cor, REBOCO, 4); L.bloco(u, F - .1, H + pl, w + .06, .12, .42, friso); for (const x of [u0 + .1, u1 - .1]) L.bloco(x, vm, H, .2, pl * .7, dd, cor); L.bloco(u, F - dd + .1, H, w, pl * .5, .2, cor);
    L.o.face([L.P(u0 + .2, F - dd + .2, H + .12), L.P(u1 - .2, F - dd + .2, H + .12), L.P(u1 - .2, F - .3, H + .42), L.P(u0 + .2, F - .3, H + .42)], [0, 1, 0], lin(s.telha ?? 0x9b9d9b), METAL, [[0, 0], [w / 3, 0], [w / 3, dd / 3], [0, dd / 3]]);
    if (and > 1 && w > 5) { L.gomo(u + w * .22, vm - dd * .18, .85, H + .3, .95, H + 1.5, lin(0x3f7fc0), LISO, 12); L.gomo(u + w * .22, vm - dd * .18, .95, H + 1.5, .2, H + 1.75, lin(0x35699c), LISO, 12); L.bloco(u + w * .22, vm - dd * .18, H, 1.4, .34, 1.4, CZ); }
    for (let f = 0; f < and; f++) serie(Math.max(1, Math.round(w / 3.4)), u0 + .5, u1 - .5, x => vao(L, { l: 2, u: x, v: F - dd, h0: (f ? A + (f - 1) * p : 0) + 1.1, w: 1.2, h: 1.2 }));
    // empenas das pontas: janelas pequenas e faixa pintada
    for (const [x, l] of [[u0, -1], [u1, 1]]) if (Math.abs(Math.abs(x) - B.W) < .1) { const q = Math.max(1, Math.round(dd / 5)); L.lado(l, x + l * .02, F - dd + .3, F - .3, A - .1, A + .5, friso, LISO); for (let f = 1; f < and; f++) for (let i = 0; i < q; i++) if (sorte(i + f, x) < .7) { const z = F - dd + (i + .5) * dd / q, h = A + (f - 1) * p + 1; L.lado(l, x + l * .03, z - .75, z + .75, h - .1, h + 1.3, friso, LISO); L.lado(l, x + l * .05, z - .62, z + .62, h, h + 1.2, C.um, VIDRO); } }
    for (const x of [u0, u1]) if (s.suja !== false) L.placa(x + (x === u0 ? .36 : -.44), x + (x === u0 ? .44 : -.36), F + .05, A, H, lin(0x9da09f), LISO);
    return { H, u, w };
  }

  // ================================================================ Calçadão, lado norte
  predio("Galeria Hamburguesa", [508, -41.9], [529.2, -44.7], 37, [[516, -62]], [
    { u0: -10.6, u1: -4.2, i: 6 + 8, t: "QUEEN PHONES", m: "fone", f: "#6b2f8a", c: "#ffffff", lado: true }, { u0: -4.2, u1: 2.8, i: 3, t: "GALERIA HAMBURGUESA · 54", f: "#22304a", c: "#f0d48c" }, { u0: 2.8, u1: 10.6, i: 2, t: "PONTO DA AMIZADE", f: "#e8781c", c: "#fff7e0", lado: true, tol2: 0 }],
    B => trecho(B, { u0: -10.6, u1: 10.6, and: 3, A: 4.3, p: 3.7, cor: lin(0xe9e7e1), friso: lin(0xcbc7bd), tipo: "grade", ja: 2, pe: 1, marquise: 1.9, plat: .5, lojas: B.q.lojas }));
  predio("Amarelo e Rosa do Calçadão", [529.2, -44.7], [543.3, -46.6], 26, [[533.5, -65.6]], [
    { u0: -7.1, u1: -3, i: 0, t: "COSMÉTICOS", f: "#5a2a1c", c: "#fff3e4" }, { u0: -3, u1: 1, i: 2, t: "LANCHES DO CALÇADÃO", f: "#23365f", c: "#ffffff", tol: 0x3a3f44, tol2: 0 }, { u0: 1, u1: 7.1, i: 8, t: "ROSA ROSA", f: "#d8559b", c: "#ffffff", cat: "loja" }],
    B => {
      const { L, F, k } = B, am = lin(0xf3e39a), ve = lin(0xc23a3f), ro = lin(0xe79ad0);
      const a = trecho(B, { u0: -7.1, u1: 1, and: 2, A: 3.9, p: 3.2, cor: am, friso: lin(0x7c3030), n: 3, jw: 1.15, ja: 1.6, plat: .3, lojas: B.q.lojas.slice(0, 2), ar: 0 }); L.bloco(-3.05, F - .06, a.H + .1, 8.1, .95, .4, ve); L.bloco(-3.05, F - .02, a.H + 1.05, 8.2, .1, .5, lin(0xa83036));
      const b = trecho(B, { u0: 1, u1: 7.1, and: 2, A: 3.9, p: 3.3, cor: ro, friso: BR, n: 2, jw: 1, ja: 1.9, pe: .7, mont: 2, plat: .7, lojas: B.q.lojas.slice(2), ar: 0 });
      // molduras brancas, balaústres sob as janelas e frontão em degraus com medalhão
      for (const x of [2.45, 5.65]) { L.bloco(x, F + .1, 6.75, 1.6, .2, .3, BR); L.bloco(x, F + .06, 6.95, 1.2, .16, .2, BR); for (const e of [-.68, .68]) L.bloco(x + e, F + .07, 4.4, .14, 2.3, .16, BR); for (let g = -3; g <= 3; g++) L.gomo(x + g * .17, F + .1, .05, 4.12, .05, 4.5, BR, LISO, 6); }
      for (const x of [1.2, 4.05, 6.9]) L.bloco(x, F + .06, 3.9, .3, b.H - 3.2, .16, BR); L.bloco(4.05, F + .02, b.H + .7, 3.2, .75, .3, ro); L.bloco(4.05, F + .05, b.H + 1.45, 3.4, .12, .42, BR); L.gomo(4.05, F - .1, .9, b.H + 1.5, .5, b.H + 2.1, ro, LISO, 16); L.gomo(4.05, F - .1, .6, b.H + 2.1, .1, b.H + 2.3, BR, LISO, 16);
      { const n = [L.n[0], 0, L.n[1]], P = (r, z) => Array.from({ length: 14 }, (_, i) => L.P(4.05 + Math.cos(i * .4488) * r * .7, F + z, b.H + .95 + Math.sin(i * .4488) * r)); for (const [r, z, c] of [[.46, .2, BR], [.34, .22, ro]]) L.o.face(P(r, z), n, c, LISO, Array(14).fill([0, 0])); }
      // placa vertical com a rosa
      const m = painel(k, "rosaRosa", 256, 512, (g, w, h) => { g.fillStyle = "#fff7fb"; g.fillRect(0, 0, w, h); g.fillStyle = "#c8357f"; g.fillRect(0, h * .56, w, h * .44); g.strokeStyle = "#c8357f"; g.lineWidth = 7; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(w / 2 + Math.cos(i * 2.2) * i * 3, 138 + Math.sin(i * 2.2) * i * 3, 14 + i * 15, i * 1.3, i * 1.3 + 4.7); g.stroke(); } g.fillStyle = "#fff"; g.textAlign = "center"; fonte(g, 88); g.fillText("rosa", w / 2, 390); g.fillText("rosa", w / 2, 468); }); L.bloco(1.25, F + .75, 3.95, .1, 2.1, 1.1, PT); for (const s of [-1, 1]) doLado(k, L, m, s, 1.25 + s * .06, F + .75, 4, 1, 2);
    });
  // casarão rosado: dois pisos, janelas altas em arco, pilastras, painéis creme, ático e pórtico com sacada
  predio("Casarão do Calçadão", [542.8, -50.1], [589.7, -56.4], 14, [[552.2, -67.9], [575.1, -70.9]], [{ u0: -3.6, u1: 3.6, i: 6, t: "CASARÃO", nome: "Casarão do Calçadão", v: -.05 }],
    B => {
      const { L, F, W, d, y0, k } = B, c = lin(0xe0c6bd), e = lin(0xcbaaa1), br = lin(0xf4efe8), cr = lin(0xf0dfb4), A = 4.6, H = 9.6;
      L.bloco(0, 0, y0, 2 * W, H - y0, d, c, REBOCO, 4); L.bloco(0, .04, y0, 2 * W + .1, .7 - y0, d + .12, e); L.bloco(0, .05, A - .1, 2 * W + .1, .3, d + .3, br); L.bloco(0, .08, H - .35, 2 * W + .2, .2, d + .5, e); L.bloco(0, .12, H - .15, 2 * W + .4, .28, d + .8, br);
      L.bloco(0, F - .15, H + .1, 2 * W, 1.35, .32, c); L.bloco(0, F - .12, H + 1.45, 2 * W + .1, .16, .5, br); for (const s of [-1, 1]) L.bloco(s * (W - .15), 0, H + .1, .3, 1.2, d, c); L.bloco(0, -F + .15, H + .1, 2 * W, 1, .3, c); aguas4(L, -W + .5, W - .5, -F + .5, F - .6, H + .15, 2.1, lin(0x8f5a44), TELHA, .1);
      const N = 16, passo = (2 * W - 1) / N, U = i => -W + .5 + (i + .5) * passo;
      for (let i = 0; i <= N; i++) { const u = -W + .5 + i * passo; if (Math.abs(u) < 4 && i % 2) continue; L.bloco(u, F + .08, .7, .42, H - 1.1, .24, c); L.bloco(u, F + .1, .7, .56, .3, .3, br); L.bloco(u, F + .1, H - .7, .56, .34, .32, br); L.bloco(u, F + .1, A - .5, .54, .22, .3, br); L.bloco(u, F + .04, H + .1, .5, 1.36, .3, br); }
      for (let i = 0; i < N; i++) {
        const u = U(i), h = B.solo(u); if (Math.abs(u) > 4.2) { janela(L, u, F, 1.35, 1.15, 2.3, br, 3); for (let g = -3; g <= 3; g++) L.bloco(u + g * .17, F + .13, 1.35, .025, 2.3, .025, br); for (const g of [.3, 1.1, 1.9]) L.bloco(u, F + .13, 1.35 + g, 1.15, .03, .03, br); L.placa(u - .7, u + .7, F + .03, A + .3, A + .95, cr, LISO); }
        else if (Math.abs(u) > 1) L.placa(u - .8, u + .8, F + .03, .2, 3.4, C.um, VIDRO);
        jan(L, { u, v: F, h0: A + 1.15, w: 1.25, h: 2.75, tipo: "arco" }, br, .2); L.bloco(u, F + .14, A + 3.75, .24, .5, .22, br); L.bloco(u, F + .13, A + 1.02, 1.7, .13, .3, br); L.bloco(u, F + .12, A + 1.15, .06, 2.6, .05, br); L.bloco(u, F + .12, A + 2.5, 1.2, .06, .05, br);
        for (const e2 of [-.42, .42]) L.placa(u + e2 - .3, u + e2 + .3, F + .02, H + .4, H + 1.15, cr, LISO);
      }
      // pórtico: colunas, laje curva da sacada, balaustrada
      L.bloco(0, F + 1.5, A - .35, 8.6, .4, 3, c); L.bloco(0, F + 1.55, A - .5, 8.9, .18, 3.2, br); L.bloco(0, F + 1.5, -.35, 8.6, .35, 3, lin(0xb9b1a4)); for (const u of [-3.7, -1.5, 1.5, 3.7]) { L.gomo(u, F + 2.6, .24, -.4, .2, A - .5, br, LISO, 14); L.bloco(u, F + 2.6, -.4, .6, .5, .6, br); L.bloco(u, F + 2.6, A - .75, .56, .25, .56, br); }
      for (let i = 0; i <= 42; i++) L.gomo(-4.15 + i * 8.3 / 42, F + 2.85, .05, A + .1, .05, A + .85, br, LISO, 6); for (const s of [-1, 1]) for (let i = 0; i < 13; i++) L.gomo(s * 4.15, F + .25 + i * .2, .05, A + .1, .05, A + .85, br, LISO, 6); L.bloco(0, F + 2.85, A + .85, 8.6, .12, .24, br); for (const s of [-1, 1]) L.bloco(s * 4.15, F + 1.5, A + .85, .24, .12, 2.9, br);
      L.placa(-1.1, 1.1, F + .06, 0, 3.1, C.um, PORTA); L.bloco(0, F + .1, 3.1, 2.6, .22, .3, br); L.o.face([L.P(-3.4, F + .16, H + 1.6), L.P(3.4, F + .16, H + 1.6), L.P(0, F + .16, H + 2.7)], [L.n[0], 0, L.n[1]], c, LISO); L.bloco(0, F - .05, H + 1.6, 6.8, .1, .3, br);
      // dois galpões compridos nos fundos
      for (const [u, w] of [[-12, 20], [12, 21]]) { L.bloco(u, -F - 11, y0, w, 6.5 - y0, 22, lin(0xd3cec2), REBOCO, 4); aguasV(L, u - w / 2, u + w / 2, -F - 22, -F, 6.5, 2.6, lin(0xa39d92), METAL, lin(0xd3cec2), .3); }
    }, q => [cx(q, -23.7, 23.7, -7, 7), cx(q, -22, -2, -29, -7), cx(q, 1.5, 22.5, -29, -7), ...[-3.7, -1.5, 1.5, 3.7].map(u => cx(q, u - .25, u + .25, 9.35, 9.85))]);

  // ================================================================ Calçadão, lado sul
  predio("Torre do Calçadão", [594.5, -39.6], [557, -33.4], 20, [[566.4, -24.7], [585.1, -28.3]], [
    { u0: -19, u1: -9.5, i: 6, t: "FACTA", f: "#8193a8", c: "#ffffff", lado: true }, { u0: -9.5, u1: -3, i: 4, t: "PONTO 10", f: "#1c3f8f", c: "#ffd21f" }, { u0: -3, u1: 3.4, i: 8, tol: 0x2f3438, tol2: 0, f: "#e9e6dc", c: "#26282b" }, { u0: 3.4, u1: 11, i: 3, t: "VIVO", m: "fone", f: "#5f1f8f", c: "#ffffff", lado: true }, { u0: 11, u1: 19, i: 1, t: "CALÇADOS DO VALE", f: "#7a2c22", c: "#fff3d6" }],
    B => {
      const { L, F, W } = B, bg = lin(0xdcc3ae), fr = lin(0xc7a790), t = trecho(B, { u0: -W, u1: W, and: 2, A: 4.4, p: 3.3, cor: bg, friso: fr, marquise: 1.4, plat: .7, lojas: B.q.lojas, n: 13, ar: .3 }), H0 = t.H, a = -7, b = 11.4, u = (a + b) / 2, N = 9, p = 3, H = H0 + N * p;
      L.placa(-W + .3, -W + 9, F + .13, 4.8, 8.2, lin(0x8193a8), LISO); L.placa(-W + .3, -W + 9, F + .14, 4.8, 5.6, lin(0x7a3036), LISO); letra(B, "FACTA · EMPRÉSTIMO", -W + 4.65, F + .16, 6, 8, 1.7, "#8193a8", "#ffffff");
      L.bloco(u, -1, H0, b - a, H - H0, 17.4, bg, REBOCO, 4); L.bloco(u, -1, H, b - a + .4, .9, 17.8, fr); L.bloco(u - 1, -2, H + .9, 6, 2.6, 6, bg); L.bloco(u - 1, -2, H + 3.5, 6.4, .2, 6.4, fr);
      for (let f = 0; f < N; f++) { const h = H0 + f * p, v = 7.7;
        for (const x of [a + 3, b - 3]) { L.gomo(x, v - .15, 1.75, h + .05, 1.75, h + .2, fr, LISO, 18); L.gomo(x, v - .15, 1.72, h + .2, 1.78, h + 1.1, bg, LISO, 18); L.gomo(x, v - .15, 1.84, h + 1.06, 1.84, h + 1.16, fr, LISO, 18); janela(L, x, v, h + .25, 1.9, 2.1, BR, 2, sorte(x, f) < .4 ? .4 : 0); if (sorte(f, x) < .5) for (let g = 0; g < 5; g++) L.gomo(x - .9 + g * .4, v + 1.2, .16, h + 1.05, .02, h + 1.5 + sorte(g, f) * .3, lin(0x3f6b35), LISO, 6); }
        for (const x of [u - 1.9, u + 1.9]) { janela(L, x, v, h + 1, 1.1, 1.4, BR, 2); if (sorte(x, f * 3) < .5) ar(L, x, v, h + .3); L.bloco(x - .8, v + .08, h + .95, .42, 1.5, .05, lin(0xb99c86)); }
        for (const l of [-1, 1]) for (const z of [-7, -3, 1, 5]) vao(L, { l, u: l > 0 ? b : a, v: z, h0: h + 1, w: 1.3, h: 1.4 }); for (const x of [a + 2.5, u, b - 2.5]) vao(L, { l: 2, u: x, v: -9.7, h0: h + 1, w: 1.4, h: 1.4 }); L.bloco(u, v + .03, h - .06, b - a, .12, .1, fr); }
    });
  predio("Loja branca e vinho do Calçadão", [548.2, -30.9], [529.3, -28.3], 17.5, [[540.1, -20.5]], [{ u0: -9.5, u1: -3, i: 16, t: "MODA CENTRO", f: "#ffffff", c: "#7a1c2c", lado: true }, { u0: -3, u1: 3.5, i: 9, f: "#7a1c2c", c: "#ffffff" }, { u0: 3.5, u1: 9.5, i: 4, f: "#1f6b45", c: "#ffffff" }],
    B => { const { L, F, W } = B, vi = lin(0x7a1c2c), t = trecho(B, { u0: -W, u1: W, and: 3, A: 4.3, p: 3.4, cor: BR, friso: lin(0xd9d5cb), tipo: "cega", plat: .8, lojas: B.q.lojas }); for (const [x, w] of [[-W + 2.2, 1.9], [W - 3.6, 1.1]]) { L.bloco(x, F + .12, 4.3, w + .3, t.H - 3.4, .2, BR); for (let i = 0; i < 9; i++) L.placa(x - w / 2, x + w / 2, F + .235, 4.45 + i * .82, 5.22 + i * .82, vi, LISO); } L.bloco(1.2, F + .1, 5.2, 5.6, 4.2, .1, lin(0xcfe0ea)); L.placa(-1.4, 3.8, F + .16, 5.4, 9.2, C.um, VIDRO); for (let i = 0; i <= 4; i++) L.bloco(-1.4 + i * 1.3, F + .18, 5.4, .07, 3.8, .06, BR); L.bloco(1.2, F + .18, 7.3, 5.2, .07, .06, BR); });
  // galpão grande de duas águas atrás das lojas (só o telhado aparece do alto e das ruas laterais)
  predio("Galpão do miolo da quadra", [536, -16.4], [513.4, -13], 42, [], [], ({ L, W, F, y0 }) => { const c = lin(0xe5e2da); L.bloco(0, 0, y0, 2 * W, 7 - y0, 2 * F, c, REBOCO, 4); aguasV(L, -W, W, -F, F, 7, 2.8, lin(0xd9dcdc), METAL, c, .4); for (const l of [-1, 1]) serie(7, -F + 2, F - 2, v => vao(L, { l, u: l * W, v, h0: 4.6, w: 2.6, h: 1.1 })); });
  // casa com telhado de quatro águas entre o K-Pasteis e o Calçadão
  predio("Lojas da quadra sul do Calçadão", [528.6, -28.2], [508.4, -25.2], 11, [], [{ u0: -10, u1: -3.4, i: 10, f: "#f3e6c8", c: "#6b3a1f", tol: 0x8c2f28 }, { u0: -3.4, u1: 3.4, i: 12, f: "#ffffff", c: "#1c5f9f" }, { u0: 3.4, u1: 10, i: 13, f: "#26282b", c: "#f0c12c" }],
    B => { const { L, W, F } = B, c = lin(0xe8dcc3), t = trecho(B, { u0: -W, u1: W, and: 2, A: 4, p: 3.2, cor: c, friso: lin(0xf4efe4), n: 7, plat: .25, lojas: B.q.lojas, marquise: 1.3 }); aguas4(L, -W, W, -F, F, t.H + .3, 2.2, lin(0xe2e4e3), METAL, .4); });

  // ================================================================ Escola Oswaldo Cruz, sede de 1929 (esquina do Calçadão com a Bento Gonçalves)
  const FRASE = "MAXIMA REVERENTIA IUVENTUTI";
  const velha = predio("Escola Oswaldo Cruz · sede de 1929", [621.6, -60.6], [618.6, -83.2], 12, [[598.3, -69], [614.3, -71.1]], [], B => {
    const { L, F, W, d, y0, k } = B, v = lin(0xb0b7a8), vs = lin(0x989f91), br = lin(0xefe9da), md = lin(0x5a3323), te = lin(0x8a4b36), A = 4.7, H = 8.7;
    // corpo, embasamento, cornija entre pisos e beiral
    L.bloco(0, 0, y0, 2 * W, H - y0, d, v, REBOCO, 4); L.bloco(0, .03, y0, 2 * W + .14, .95 - y0, d + .16, vs, REBOCO, 3); for (const h of [A, H - .28]) { L.bloco(0, .04, h, 2 * W + .24, .16, d + .3, v); L.bloco(0, .06, h + .16, 2 * W + .4, .12, d + .48, br); }
    aguasU(L, -W, W, -F, F, H, 4.7, te, TELHA, v, .35, 2.6);
    const folhas = (u, h, w, a, vf, arco) => { // moldura clara, caixilho marrom em duas folhas com bandeira e grade em cima
      if (arco) jan(L, { u, v: vf, h0: h, w, h: a, tipo: "arco", cor: C.um }, br, .2); else { L.placa(u - w / 2 - .22, u + w / 2 + .22, vf + .03, h - .1, h + a + .22, br, LISO); L.placa(u - w / 2, u + w / 2, vf + .05, h, h + a, C.um, VIDRO); }
      L.bloco(u, vf + .1, h - .24, w + .7, .15, .3, br); for (const s of [-1, 0, 1]) L.bloco(u + s * (w / 2 - .05), vf + .13, h, s ? .1 : .09, arco ? a - w / 2 : a, .07, md); for (const t of arco ? [.02, .5] : [.01, .34, .64, .95]) L.bloco(u, vf + .13, h + a * t, w, .08, .07, md); if (!arco) for (const s of [-1, 1]) L.bloco(u + s * w / 4, vf + .125, h + a * .64, .035, a * .32, .04, md);
    };
    // pavilhão central com frontão, frase no friso, porta e janela em arco
    const cu = -1.6, cw = 7.2, vf = F + .55; L.bloco(cu, F - 2, y0, cw, H + 2.2 - y0, 5.1, v, REBOCO, 4); L.bloco(cu, F - 1.98, y0, cw + .14, .95 - y0, 5.2, vs, REBOCO, 3);
    for (const s of [-1, 1]) { L.bloco(cu + s * (cw / 2 - .3), vf + .06, .9, .6, A - 1.2, .3, v); L.bloco(cu + s * (cw / 2 - .3), vf + .06, A + .3, .5, H + 1.7 - A, .22, v); L.bloco(cu + s * (cw / 2 - .1), vf - .05, H + 2.2, .55, .95, .55, v); L.bloco(cu + s * (cw / 2 - .1), vf - .05, H + 3.15, .7, .14, .7, br); } L.bloco(cu, vf + .1, .9, .5, A - 1.2, .36, v);
    L.bloco(cu, vf + .08, A - .25, cw + .1, .75, .3, v); L.bloco(cu, vf + .12, A + .5, cw + .3, .14, .46, br); L.bloco(cu, vf + .1, H + 2.05, cw + .2, .16, .4, br);
    const h0 = H + 2.2, hf = 2.9; L.o.face([L.P(cu - cw / 2, vf, h0), L.P(cu + cw / 2, vf, h0), L.P(cu + .5, vf, h0 + hf), L.P(cu - .5, vf, h0 + hf)], [L.n[0], 0, L.n[1]], v, LISO); for (const s of [-1, 1]) L.o.viga(L.P(cu + s * (cw / 2 + .1), vf + .04, h0 + .05), L.P(cu + s * .45, vf + .04, h0 + hf + .05), .24, br); L.bloco(cu, vf + .04, h0 + hf, 1.2, .16, .3, br); aguasV(L, cu - cw / 2, cu + cw / 2, -1, vf, h0, hf, te, TELHA, null, 0, 2.6); L.o.face([L.P(cu + cw / 2, -1, h0), L.P(cu - cw / 2, -1, h0), L.P(cu, -1, h0 + hf)], [-L.n[0], 0, -L.n[1]], v, LISO);
    for (let i = 0; i < 9; i++) { const a = i * .698; L.gomo(cu + Math.cos(a) * .75, vf + .02, .16, h0 + .85 + Math.sin(a) * .38, .1, h0 + 1 + Math.sin(a) * .38, br, LISO, 8); }
    const m = painel(k, "maxima", 1024, 96, (g, w, h) => { g.fillStyle = "#96a68e"; g.fillRect(0, 0, w, h); g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 60px Georgia,'Times New Roman',serif"; g.fillStyle = "#55614f"; g.fillText(FRASE, w / 2 + 3, h / 2 + 5, w - 40); g.fillStyle = "#e6e4d2"; g.fillText(FRASE, w / 2, h / 2 + 2, w - 40); }); naParede(k, L, m, cu, vf + .24, A - .16, cw - .5, .56);
    folhas(cu + 1.75, 1.55, 1.35, 2.55, vf, true); // janela em arco
    { const u = cu - 1.75, h = B.solo(u); jan(L, { u, v: vf, h0: h + .1, w: 1.7, h: 4 - h, tipo: "arco", cor: lin(0x4a2a1c), cel: LISO }, br, .22); for (const s of [-1, 1]) for (const [a, b] of [[.35, 1.15], [1.35, 2.5]]) { L.placa(u + s * .42 - .3, u + s * .42 + .3, vf + .115, h + a, h + b, lin(0x6b4029), LISO); L.placa(u + s * .42 - .22, u + s * .42 + .22, vf + .12, h + a + .09, h + b - .09, lin(0x54301f), LISO); } L.bloco(u, vf + .14, h + .1, .06, 2.8, .05, md); for (let i = 0; i < 2; i++) L.bloco(u, vf + .45 - i * .15, h - .25 + i * .14, 2.4 - i * .3, .28, .8 - i * .3, lin(0xb9b4a6)); }
    for (const s of [-1.5, 1.5]) { folhas(cu + s, A + 1.05, 1.3, 2.3, vf); folhas(cu + s, H + .45, .95, 1.2, vf); }
    // alas: à esquerda duas janelas juntas; à direita duas mais largas e afastadas
    for (const u of [-9.6, -7]) { folhas(u, 1.55, 1.25, 2.5, F); folhas(u, A + 1.05, 1.25, 2.4, F); } for (const u of [4.4, 8.6]) { folhas(u, 1.5, 1.65, 2.6, F); folhas(u, A + 1, 1.65, 2.5, F); } L.bloco(8.5, F + .3, 2.9, .85, .55, .5, lin(0xc79a6b));
    for (const l of [-1, 1]) for (const z of [-3.6, .2, 3.6]) for (const h of [1.5, A + 1]) { L.lado(l, l * (W + .04), z - .8, z + .8, h - .1, h + 2.5, br, LISO); L.lado(l, l * (W + .06), z - .6, z + .6, h, h + 2.3, C.um, VIDRO); L.bloco(l * (W + .08), z, h, .05, 2.3, .07, md); L.bloco(l * (W + .08), z, h + 1.5, .05, .07, 1.2, md); } for (const l of [-1, 1]) vao(L, { l, u: l * W, v: 0, h0: H + 1, w: 1, h: 1.4 });
    L.bloco(3, F + .12, .9, .09, H - .9, .12, lin(0x7d8478)); for (let i = 0; i < 9; i++) L.gomo(2.75 + sorte(i, 1) * .5, F + .15, .2, 4.2 + i * .28, .05, 4.6 + i * .28, lin(0x3f6b35), LISO, 6);
    // ala dos fundos (salão) e quintal com grade do lado norte
    L.bloco(-1.5, -F - 9, y0, 13, 7.4 - y0, 18, lin(0xcfc6a8), REBOCO, 4); aguasV(L, -8, 5, -F - 18, -F, 7.4, 3.4, te, TELHA, lin(0xcfc6a8), .4, 2.6); for (const l of [-1, 1]) serie(5, -F - 17, -F - 1.5, z => { L.lado(l, l > 0 ? 5.04 : -8.04, z - .85, z + .85, 1.6, 5, br, LISO); L.lado(l, l > 0 ? 5.06 : -8.06, z - .65, z + .65, 1.8, 4.8, C.um, VIDRO); });
    for (let i = 0; i < 22; i++) L.bloco(W + .3 + i * .16, F - .4, B.solo(W) - .2, .03, 2.1, .03, PT); L.bloco(W + 2, F - .4, 1.55, 3.6, .05, .05, PT);
    // placa do patrimônio e lixeira laranja da calçada
    letra(B, "ESCOLA OSWALDO CRUZ · 1929", 6.5, F + .06, .98 + .1, 1.7, .4, "#5a4a2a", "#f3e3b4"); { const h = B.solo(-10); L.bloco(-10.4, F + 1.4, h, 1.3, .95, .8, lin(0xe0531c)); L.bloco(-10.4, F + 1.4, h + .95, 1.4, .12, .9, lin(0xc24314)); }
  }, q => [cx(q, -11.4, 11.4, -6, 6), cx(q, -5.2, 2, 6, 6.55), cx(q, -8, 5, -24, -6), cx(q, -11.1, -9.7, 7, 7.8, 60)]);
  { const p = mundo(velha, -3.35, 6.6); portas.push({ nome: "Escola Oswaldo Cruz · sede de 1929", cat: "escola", x: p[0], z: p[1], nx: velha.n[0], nz: velha.n[1], w: 1.9, alt: 4, planta: sede1929() }); }
  function sede1929() {
    return { tam: [21, 17], H: 4, luz: 1.8, dw: .8, OW: .84, OH: 2.7, chao: 0x9a6a42, parede: 0xeee6d2, piso: 0, monta(c) {
      const m = window.VSPlantas.moveis(c), { box, shape, W, D, H, room, label, ponto, world } = c, P = 0xeee6d2, MD = 0x6b4128, LZ = 0xfffbe8, V = window.VSPlantas; room(0, 0, W * 2, D * 2, 0, H);
      m.muro(-W, 3, W, 3, 0, H, P, [[W - 6.2, W - 5, 2.6], [W + 3.6, W + 5.4, 2.7]]); m.muro(-1.6, -D, -1.6, 3, 0, H, P);
      for (const [x, z, w, d] of [[0, 3.08, W * 2, .04], [0, 2.92, W * 2, .04], [0, D - .06, W * 2, .04]]) box(x, .1, z, w, .2, d, MD); for (const z of [-D + .05, 2.9, 3.1]) box(0, 1.25, z, W * 2 - .2, .06, .05, MD);
      // saguão: linha do tempo e vitrine
      label(FRASE, -.9, 3.45, 3.1, 5.2, .42); [["1896", "NASCE A ESCOLA", "da comunidade evangélica"], ["1929", "8 DE SETEMBRO", "inaugurado este prédio"], ["OBRA", "JOÃO FRANKE", "construtor"], ["PORTAS", "KARL VON HOLLEN", "marcenaria"]].forEach(([a, b, d], i) => { const x = [-W + 1.6, -W + 7.2, 1.2, W - 2.6][i]; box(x, 1.95, 3.1, 1.9, 1.15, .05, MD); box(x, 1.95, 3.13, 1.76, 1.02, .02, 0xf6efda); label(a, x, 2.24, 3.16, 1.2, .34); label(b, x, 1.92, 3.16, 1.6, .22); label(d, x, 1.68, 3.16, 1.6, .16); });
      box(W - 2.4, .45, 5.6, 2.6, .9, .8, MD, true); box(W - 2.4, .93, 5.6, 2.5, .04, .7, 0xf1e7cc); for (let i = 0; i < 6; i++) box(W - 3.4 + i * .4, 1, 5.6, .26, .06 + i % 2 * .05, .34, [0x7a2c22, 0x35506e, 0x6b7f4a][i % 3]); m.sofa(-W + 1.3, 5.6, 1, 1.9, 0x5a3a2a); c.planta(-W + .7, D - .8); c.planta(W - .7, D - .8);
      for (const x of [-7, -2.4, 2.4, 7]) { m.pendente(x, 5.8, 2.9, H); m.luz(x, 5.8, H - .02, .8, .8); }
      V.pessoa(c, 9100 * 7, -W + 4.6, 4.4, 0, { female: true, old: true }); V.turma(c, [[.8, 5.2, 2.2], [1.6, 5.4, 2], [-1.6, 4.4, 1]], "idle");
      // sala de aula de 1929: carteiras de madeira, quadro-negro, mapa e globo
      { const xq = -W + .1, zm = -2.75; box(xq + .05, 1.75, zm, .08, 1.5, 4.2, 0x1f3a2c); for (const s of [-1, 1]) box(xq + .05, 1.75, zm + s * 2.14, .1, 1.64, .1, MD); for (const h of [.97, 2.53]) box(xq + .05, h, zm, .1, .1, 4.36, MD); label("NOVO HAMBURGO, 8 DE SETEMBRO DE 1929", xq + .11, 2.25, zm, 3.6, .3, Math.PI / 2); label("DAS HAUS · A CASA    DIE SCHULE · A ESCOLA", xq + .11, 1.75, zm, 3.7, .26, Math.PI / 2); label("7 × 8 = 56", xq + .11, 1.3, zm - .9, 1.2, .26, Math.PI / 2);
        box(xq + .75, .09, zm, 1.5, .18, 5.6, 0x7d5535); box(xq + 1.1, .62, zm + 1.9, .7, .9, 1.3, MD, true); shape("cylinder", xq + 1.05, 1.12, zm + 1.6, .16, .1, .16, MD); shape("sphere", xq + 1.05, 1.32, zm + 1.6, .32, .32, .32, 0x4a86b0); shape("cylinder", xq + 1.05, 1.1, zm + 2.2, .05, .14, .05, 0xc9a24a);
        for (let i = 0; i < 4; i++) for (const z of [-1.9, 0, 1.9]) { const x = xq + 3.1 + i * 1.25, y = zm + z; box(x, .74, y, .46, .04, 1.1, 0x8a5a34, true); box(x - .02, .6, y, .4, .24, 1.04, 0x6f4526); for (const s of [-1, 1]) box(x + .16, .38, y + s * .5, .7, .76, .04, 0x3a2a20); box(x + .5, .43, y, .3, .04, 1.04, 0x8a5a34); box(x + .66, .66, y, .04, .4, 1.04, 0x8a5a34); shape("cylinder", x - .16, .78, y, .05, .04, .05, 0x20242a); }
        box(-5.6, 1.9, -D + .1, 1.7, 1.2, .04, 0xe6d9b0); box(-5.6, 1.95, -D + .13, 1, .7, .01, 0x7fa06a); box(-5.3, 1.75, -D + .14, .5, .4, .01, 0xc9895a); label("RIO GRANDE DO SUL", -5.6, 2.38, -D + .14, 1.4, .18); for (const x of [-7.6, -3.6]) m.pendente(x, zm, 2.8, H); m.luz(-7, zm, H - .02, 1.4, .3); m.luz(-3.8, zm, H - .02, 1.4, .3);
        V.pessoa(c, 9800 * 7 + 4, xq + 1.5, zm - .7, 1, { old: true }, null, .18); V.turma(c, [[xq + 3.62, zm - 1.65, 3, 0], [xq + 4.87, zm + 2.1, 3, 0], [xq + 6.1, zm - .2, 3, 0]]);
        ponto(-4.4, .9, "Ouvir a aula de 1929", () => { const l = ["Guten Morgen, Kinder! Bom dia, crianças.", "O professor dita: das Haus, a casa.", "Tabuada do 7, em coro e em pé.", "No recreio, bolinha de gude no pátio."]; world.notify(l[Math.floor(Math.random() * l.length)], 3.4); }); label("SALA DE 1929", -5.6 + .0, 2.86, 3.09, 1.4, .24); }
      // salão nobre: palco, cortina, bandeiras, cadeiras azuis
      { const xm = (W - 1.6) / 2, zp = -D + 1.7; box(xm, .3, zp, W + 1.4, .6, 3.2, 0x7d5535, true); box(xm, .62, zp, W + 1.4, .03, 3.2, 0xa9784a); for (let i = 0; i < 26; i++) for (const s of [-1, 1]) if (i < 6) box(xm + s * (W / 2 + .5 - i * .24), 2.2, zp + 1.3, .2, 3.1, .12 + (i & 1) * .08, 0x7a1c2c); box(xm, 3.65, zp + 1.35, W + 1.2, .6, .1, 0x7a1c2c); box(xm, 2.15, -D + .12, 4.2, 2.1, .05, 0xf7f7f3); label("OSWALDO CRUZ", xm, 2.6, -D + .16, 3.4, .5); label("médico e sanitarista · 1872 a 1917", xm, 2.05, -D + .16, 3.2, .26);
        [[0x1f8f4a, 0xf0c12c, 0x2a4fa0], [0x1f8f4a, 0xc8161d, 0xf0c12c], [0xf3f3ee, 0x2a4fa0, 0xc8161d]].forEach((q, i) => { const x = W - 2.6 + i * .55; shape("cylinder", x, 1.7, zp - .7, .04, 2.2, .04, 0xc9a24a); q.forEach((h, j) => box(x + .05, 2.5 - j * .28, zp - .7, .3, .28, .06, h)); }); box(xm - 2.6, 1.15, zp + .5, .6, 1.1, .45, MD, true);
        for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) m.cadeira(xm - 3.3 + j * 1.1, -3.4 + i * 1.35, 2, 0, 0x2f5f9f, 0x4b5660); V.turma(c, [[xm - 3.3, -3.4, 2], [xm - 1.1, -3.4, 2], [xm + 1.1, -2.05, 2], [xm + 2.2, -.7, 2], [xm - 2.2, -.7, 2]]); V.pessoa(c, 9200 * 7 + 2, xm - 2.6, zp - .1, 0, { female: true }, null, .6); for (const z of [-4, -.6]) for (const x of [xm - 2.6, xm + 2.6]) { m.pendente(x, z, 3, H); m.luz(x, z, H - .02, 1.2, .3); }
        ponto(xm + 3.9, 1.2, "Assistir ao coral no salão nobre", () => { world.player.health = 100; world.notify("O coral canta de improviso. Vida cheia.", 3); }); label("SALÃO NOBRE", 4.5, 3.05, 3.09, 1.9, .3); }
      box(0, 3.9, D - .3, 3, .02, .02, LZ);
    } };
  }

  // ================================================================ Escola Oswaldo Cruz hoje (IENH, Bento Gonçalves, 2391)
  const VC = [667, -62], VN = [-.991, .131], VT = [VN[1], -VN[0]], ponta = u => [VC[0] + VT[0] * u + VN[0] * 12, VC[1] + VT[1] * u + VN[1] * 12];
  const nova = predio("IENH · Unidade Oswaldo Cruz", ponta(-11), ponta(11), 24, [[669.1, -60.3]], [], B => {
    const { L, F, W, d, y0, k } = B, v = lin(0xcfe3d2), vs = lin(0x9fc4a8), br = lin(0xf2f3ee), am = lin(0xf0c81e), cz = lin(0x8d9396), p = 3.4, H = p * 3 + .3;
    L.bloco(0, 0, y0, 2 * W, H - y0, d, v, REBOCO, 4); L.bloco(0, 0, H, 2 * W + .5, .4, d + .5, br); L.bloco(0, 0, H + .4, 2 * W - 1, .1, d - 1, CC, METAL, 3); L.bloco(0, .03, y0, 2 * W + .1, .6 - y0, d + .12, cz);
    for (let f = 0; f < 3; f++) { const h = f * p; for (const [a, b] of f ? [[-W + .5, W - .5]] : [[-W + .5, -3.4], [3.4, W - .5]]) { const m = Math.round((b - a) / 1.5), u = (a + b) / 2; L.placa(a, b, F + .03, h + 1.2, h + 2.9, C.um, VIDRO); for (let i = 0; i <= m; i++) L.bloco(a + i * (b - a) / m, F + .06, h + 1.2, .07, 1.7, .1, br); L.bloco(u, F + .06, h + 2.2, b - a, .06, .08, br); L.bloco(u, F + .1, h + 1.08, b - a + .3, .12, .3, br); L.bloco(u, F + .35, h + 3, b - a + .4, .1, .8, br); L.placa(a, b, F + .02, h + .62, h + 1.08, vs, LISO); }
      for (const l of [-1, 1]) for (const z of [-8, -4, 0, 4, 8]) vao(L, { l, u: l * W, v: z, h0: h + 1.2, w: 2.4, h: 1.6 }); for (const u of [-8, -4, 0, 4, 8]) vao(L, { l: 2, u, v: -F, h0: h + 1.2, w: 2.4, h: 1.6 }); if (f) for (const u of [-7.5, 2, 7]) ar(L, u, F, h + .1); }
    for (const u of [-W + .1, -3.3, 3.3, W - .1]) L.bloco(u, F + .12, y0, .34, H - y0, .3, br);
    L.placa(-3.1, 3.1, F + .04, 0, 2.9, C.um, VIDRO); for (const u of [-3.1, -1.6, 0, 1.6, 3.1]) L.bloco(u, F + .08, 0, .08, 2.9, .1, cz); L.bloco(0, F + 1.4, 3.02, 7.4, .24, 3, am); for (const u of [-3.4, 3.4]) L.gomo(u, F + 2.6, .09, -.6, .09, 3.02, cz, LISO, 10); letra(B, "UNIDADE OSWALDO CRUZ", 0, F + 2.91, 3.05, 5.2, .18, "#f0c81e", "#1c1e20");
    letra(B, "IENH", 0, F + .1, p * 2 + 3.02 - .02, 2.6, .5, "#cfe3d2", "#1c1e20");
  }, q => [cx(q, -11, 11, -12, 12), ...[-3.4, 3.4].map(u => cx(q, u - .12, u + .12, 14.5, 14.75))]);
  { const p = mundo(nova, 0, 12.1); portas.push({ nome: "IENH · Unidade Oswaldo Cruz", cat: "escola", x: p[0], z: p[1], nx: nova.n[0], nz: nova.n[1], w: 6, alt: 11, planta: "oswaldo" }); }
  // portão da rua: testeira amarela curva com IENH em relevo, portão cinza de correr, jardim e pátio coberto
  const qP = { c: [642.6, -62], n: [-.991, .131], w: 20, d: 1, troca: [] };
  novo("Portão da IENH · Unidade Oswaldo Cruz", qP, k => {
    const o = obra(k), p0 = mundo(qP, 0, 1), y = k.solo(...p0) + .1, L = local(o, qP.c[0], qP.c[1], qP.n, y), am = lin(0xf0c81e), cz = lin(0x7d858a), br = lin(0xe9ebe8), PTX = lin(0x1c1e20); L.o = o;
    // a testeira sobe da esquerda (baixa, com o nome da unidade) até o arco sobre o portão
    const H = u => u < -3 ? 2.75 + .12 * Math.sin((u + 9) * .5) : 2.95 + 1.55 * Math.sin(Math.min(1, (u + 3) / 7) * 1.571), V = u => .35 * Math.sin((u + 9) * .35);
    for (let i = 0; i < 40; i++) { const a = -9.6 + i * .48, b = a + .48, e = .95, q = (u, h, d) => L.P(u, V(u) + d, H(u) + h); for (const s of [1, -1]) o.face([q(a, 0, s * .14), q(b, 0, s * .14), q(b, e, s * .14), q(a, e, s * .14)], [L.n[0] * s, 0, L.n[1] * s], am, LISO); o.face([q(a, e, -.14), q(b, e, -.14), q(b, e, .14), q(a, e, .14)], [0, 1, 0], lin(0x2f7a4a), LISO); o.face([q(a, 0, -.14), q(b, 0, -.14), q(b, 0, .14), q(a, 0, .14)], [0, -1, 0], lin(0xc9a51a), LISO); }
    const m = painel(k, "mascIENH", 640, 200, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = g.fillStyle = "#1c1e20"; g.lineWidth = 11; g.beginPath(); g.arc(98, 100, 66, 0, 7); g.stroke(); g.lineWidth = 7; for (const [x, z] of [[78, 78], [118, 78], [98, 116]]) { g.beginPath(); g.arc(x, z, 27, 0, 7); g.stroke(); } g.textBaseline = "middle"; g.font = "800 190px 'Arial Black',Arial,sans-serif"; g.fillText("IENH", 186, 108, 440); }); naParede(k, L, m, 4.4, V(4.4) + .24, H(4.4) + .06, 2.7, .84);
    const m2 = painel(k, "mascUOC", 1024, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = "#1c1e20"; g.textBaseline = "middle"; g.textAlign = "center"; g.font = "800 92px Arial,sans-serif"; g.fillText("UNIDADE OSWALDO CRUZ", w / 2, 68, w - 30); }); naParede(k, L, m2, -6.2, V(-6.2) + .32, H(-6.2) + .2, 4.8, .6);
    for (const u of [-9.6, -3.1, 8.9]) L.bloco(u, V(u), -.8, .5, H(u) + .85, .5, cz);
    // portão recolhido à direita (a entrada fica aberta) e gradil com jardim à esquerda
    L.bloco(6, -.35, .06, 5.4, 2.5, .08, lin(0xaab1b4)); for (let i = 0; i < 34; i++) L.bloco(3.36 + i * .16, -.28, .06, .05, 2.5, .05, cz); for (const h of [.1, 1.3, 2.5]) L.bloco(6, -.27, h, 5.4, .1, .07, cz);
    for (let i = 0; i < 40; i++) L.bloco(-9.3 + i * .155, .05, 0, .03, 2.2, .03, cz); for (const h of [.15, 2.1]) L.bloco(-6.3, .05, h, 6.2, .05, .05, cz); for (let i = 0; i < 26; i++) { const u = -9.2 + i * .23, h = .9 + sorte(i, 4) * .9; for (const s of [-1, 1]) o.face([L.P(u - .06, -.7, 0), L.P(u + .06, -.7, 0), L.P(u + s * .35, -.7 + s * .2, h)], [L.n[0], .4, L.n[1]], lin(i & 1 ? 0x3f7a3a : 0x5a9a48), LISO, [[0, 0], [1, 0], [.5, 1]]); } L.bloco(-6.3, -.8, -.4, 6.2, .5, 1.1, lin(0x5a4632));
    // muros laterais e cobertura metálica do pátio até o prédio
    for (const u of [-9.8, 9.4]) L.bloco(u, -6.4, -1, .2, 3.1, 12, br); const yf = 0; for (let j = 0; j < 4; j++) { const v = -2 - j * 3; for (const u of [-2.6, 8.4]) L.gomo(u, v, .09, yf - .8, .09, 4, cz, LISO, 8); L.o.viga(L.P(-2.8, v, 4), L.P(8.6, v, 4.7), .12, cz); } L.o.face([L.P(-3, -1.4, 4.1), L.P(8.8, -1.4, 4.8), L.P(8.8, -11.6, 4.8), L.P(-3, -11.6, 4.1)], [0, 1, 0], lin(0xb9bfc2), METAL, [[0, 0], [4, 0], [4, 3.4], [0, 3.4]]); L.o.face([L.P(-3, -1.4, 4.08), L.P(8.8, -1.4, 4.78), L.P(8.8, -11.6, 4.78), L.P(-3, -11.6, 4.08)], [0, -1, 0], lin(0xd9dcdc), LISO);
    o.malha(k.material);
    Z.piso(k, "patio", [[[643.5, -70.5], [642, -53.6], [655.3, -52], [657.5, -72.3]]], 3, patio, .1, .13);
    Z.fixar(qP, null, [[-6, -4, .6, .8, "idle"], [-5.1, -4.4, -.7, .7, "idle"], [.4, -3.2, 0, 1, "idle"], [5.4, -6, 1, 0, "idle"], [6.5, -6.2, -1, .1, "idle"], [-6.4, -8.4, 1, .3, "idle"], [1.6, -8.2, .2, -1, "idle"]], k);
  }, 0, [cx(qP, -9.85, -2.85, -.3, .5, 60), cx(qP, 3.3, 9.6, -.55, .3, 60), cx(qP, -9.95, -9.65, -12, 0, 60), cx(qP, 9.3, 9.5, -12, 0, 60)]);
  M.limpos.push([649, -62, 9], [612, -52, 7], [640, -56, 6]);
  const pedrisco = (g, s, n, f) => { for (let i = 0; i < n; i++) { g.fillStyle = f(); g.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 2, 1 + Math.random() * 2); } };
  function patio(g, s) { g.fillStyle = "#b9b3a6"; g.fillRect(0, 0, s, s); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const v = 172 + Math.random() * 18 | 0; g.fillStyle = `rgb(${v},${v - 5},${v - 14})`; g.fillRect(i * s / 8 + 2, j * s / 8 + 2, s / 8 - 4, s / 8 - 4); } pedrisco(g, s, 5000, () => "rgba(60,55,45,.16)"); }

  // ================================================================ piso e mobília do Calçadão
  /** Paver cinza em espinha de peixe, como nas fotos. */
  function paver(cores, junta) {
    return (g, s) => { g.fillStyle = junta; g.fillRect(0, 0, s, s); const n = 16, u = s / n, cor = () => { const [r, v, b] = cores[Math.random() * cores.length | 0], e = Math.random() * 12 - 6; return `rgb(${r + e},${v + e},${b + e})`; };
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const m = ((x - y) % 4 + 4) % 4; if (m === 0) for (const dx of [0, -n]) { g.fillStyle = cor(); g.fillRect((x + dx) * u + 1, y * u + 1, 2 * u - 2, u - 2); } if (m === 2) for (const dy of [0, -n]) { g.fillStyle = cor(); g.fillRect(x * u + 1, (y + dy) * u + 1, u - 2, 2 * u - 2); } } pedrisco(g, s, 7000, () => Math.random() < .5 ? "rgba(40,38,34,.16)" : "rgba(235,230,220,.1)"); };
  }
  const cinza = paver([[150, 147, 140], [160, 156, 148], [142, 140, 134]], "#6f6c66"), roxo = paver([[142, 98, 92], [150, 106, 98], [132, 92, 88]], "#5f4a46");
  const tatil = (g, s) => { g.fillStyle = "#cda02a"; g.fillRect(0, 0, s, s); for (let i = 0; i < 4; i++) { g.fillStyle = "#e3bb48"; g.fillRect(i * s / 4 + s * .07, s * .03, s * .1, s * .94); } g.fillStyle = "#8f7020"; g.fillRect(0, 0, s, 5); pedrisco(g, s, 3000, () => "rgba(80,60,20,.2)"); };
  // linhas medidas: fachadas do norte e do sul
  const NO = [[464, -36.6], [508, -42], [543, -47], [592, -56.8], [627, -61.4]], SU = [[464, -17.4], [508, -25.1], [543, -30.4], [592, -39.4], [629.5, -45.9]], meio = (t, l = [NO, SU]) => NO.map((p, i) => [p[0] + (SU[i][0] - p[0]) * t, p[1] + (SU[i][1] - p[1]) * t]);
  const noEixo = (x, t) => { const l = meio(t); let i = 1; while (i < l.length - 1 && l[i][0] < x) i++; const f = (x - l[i - 1][0]) / (l[i][0] - l[i - 1][0]); return [x, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * f]; };
  const POSTES = [474, 490, 506, 522, 538, 554, 570, 586, 602].map((x, i) => noEixo(x, i & 1 ? .7 : .3)), FLOR = [[482, .52], [514, .5], [546, .52], [578, .5], [606, .52]].map(([x, t]) => noEixo(x, t)), LIX = [477, 498, 530, 562, 594].map((x, i) => noEixo(x, i & 1 ? .28 : .72));
  const lado = [.983, -.186];
  novo("Mobiliário do Calçadão", { c: [541, -38] }, k => {
    const o = obra(k), quads = NO.slice(1).map((p, i) => [NO[i], p, SU[i + 1], SU[i]]), DIR = [-lado[1], lado[0]], MD = lin(0x8a6a4c), MU = lin(0xe9e7df), FE = lin(0x3a4046), CO = lin(0xb9b4a8), sent = [];
    Z.piso(k, "paverCinza", quads, 2, cinza, .1, .19); Z.piso(k, "paverRoxo", [...Z.fita(meio(.4), 1.6), ...Z.fita(meio(.62), 1.6)], 2, roxo, .115, .19); Z.piso(k, "tatil", Z.fita(meio(.2), .42), .42, tatil, .125, .19);
    for (const [x, z] of POSTES) { const L = local(o, x, z, DIR, k.solo(x, z) + .1), P = lin(0xc3c8ca); L.gomo(0, 0, .13, -.3, .085, 4.5, P, LISO, 10); L.gomo(0, 0, .2, 0, .15, .25, P, LISO, 10); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .4; o.viga(L.P(0, 0, 4.4), L.P(Math.cos(a) * .46, Math.sin(a) * .46, 5.35), .04, FE); } L.gomo(0, 0, .52, 5.35, .5, 5.47, FE, LISO, 16); L.gomo(0, 0, .46, 5.34, .1, 5.33, lin(0xf4ead0), LISO, 16); L.gomo(0, 0, .5, 5.47, .05, 5.53, FE, LISO, 16); }
    FLOR.forEach(([x, z], j) => { // floreira branca com capim, bancos de ripa encostados
      const L = local(o, x, z, DIR, k.solo(x, z) + .1); L.o = o; const W = 3.3, V = 1.05; for (const s of [-1, 1]) { L.bloco(0, s * V, -.5, 2 * W, 1.16, .16, MU); L.bloco(s * W, 0, -.5, .16, 1.16, 2 * V + .16, MU); L.bloco(0, s * V, .66, 2 * W + .1, .07, .24, lin(0xd5d2c8)); L.bloco(s * W, 0, .66, .24, .07, 2 * V + .2, lin(0xd5d2c8)); } L.bloco(0, 0, 0, 2 * W - .1, .52, 2 * V, lin(0x4a3a2a));
      for (let i = 0; i < 190; i++) { const u = -W + .2 + sorte(i, j) * (2 * W - .4), v = -V + .15 + sorte(i, j + 9) * (2 * V - .3), h = .55 + sorte(i, j + 4) * .5, a = sorte(i, j + 7) * 6.283, dx = Math.cos(a), dv = Math.sin(a), c = lin([0x4f7a35, 0x6a9448, 0x3f6630, 0x86a458][i & 3]); for (const s of [1, -1]) o.face([L.P(u - dv * .035, v + dx * .035, .5), L.P(u + dv * .035, v - dx * .035, .5), L.P(u + dx * .3, v + dv * .3, .5 + h)], [dx * s, .5, dv * s], c, LISO, [[0, 0], [1, 0], [.5, 1]]); }
      for (const s of [-1, 1]) { const u = s * 1.4, v = s * (V + .42); for (const e of [-.8, .8]) L.bloco(u + e, v, -.2, .1, .62, .44, FE); for (let i = 0; i < 4; i++) L.bloco(u, v - .16 + i * .115, .42, 2, .045, .09, MD); for (let i = 0; i < 3; i++) L.bloco(u, v - s * (.22 + i * .02), .58 + i * .13, 2, .09, .04, MD); if (sorte(j, s + 3) < .75) { const p = L.P(u + .4 * s, v + s * .02); sent.push([p[0], p[2], DIR[0] * s, DIR[1] * s, "sit"]); } }
    });
    for (const [x, z] of LIX) { const L = local(o, x, z, DIR, k.solo(x, z) + .1); L.gomo(0, 0, .28, -.2, .3, .84, CO, LISO, 16); L.gomo(0, 0, .31, .5, .31, .6, lin(0xc3c8ca), LISO, 16); L.gomo(0, 0, .3, .84, .22, .87, CO, LISO, 16); L.gomo(0, 0, .22, .85, .02, .845, FE, LISO, 12); }
    // tampas de ferro e grelhas
    for (const [x, t] of [[486, .3], [519, .8], [552, .3], [583, .78]]) { const [a, z] = noEixo(x, t), L = local(o, a, z, DIR, k.solo(a, z) + .14); L.gomo(0, 0, .42, 0, .4, .012, lin(0x6d6a64), LISO, 18); }
    o.malha(k.material);
    Z.fixar({ c: [0, 0], n: [0, 1] }, null, sent.concat([[497, .2], [498.1, .24], [526, .78], [527, .72], [559, .2], [574, .8], [575.2, .76], [599, .26], [604, .8]].map(([x, t], i) => { const p = noEixo(x, t), a = i % 2 ? 3.1 : i * .9; return [p[0], p[1], Math.cos(a), Math.sin(a), "idle"]; })), k);
  }, 0, [...FLOR.map(p => [...p, 3.45, 1.7, Math.atan2(-.186, .983), -5, 33 + (p[0] - 466) * .035]), ...POSTES.map(p => [...p, .13, .13, 0, -5, 400]), ...LIX.map(p => [...p, .28, .28, 0, -5, 37])]);
  Z.plantar?.([[512, -31.5, 11, 5], [498, -35.4, 9, 4], [530, -38, 8.5, 3.6], [562, -42.8, 8, 3.4], [594, -49, 9, 4], [470, -31, 10, 4.4], [610, -47, 9, 4]]);

  // ================================================================ Avenida Primeiro de Março
  /** Torre de apartamentos com faixas verticais e sacadas. */
  function torre(B, u, v, w, d, h0, n, p, c1, c2, vidro = 0xb9cdd6) {
    const { L } = B, H = h0 + n * p, a = lin(c1), b = lin(c2), F = v + d / 2; L.bloco(u, v, h0, w, H - h0, d, a, REBOCO, 5); L.bloco(u, v, H, w + .3, 1.1, d + .3, b); L.bloco(u, v, H + 1.1, w * .4, 3.4, d * .4, a); L.bloco(u, v, H + 4.5, w * .43, .3, d * .43, b);
    const m = Math.round(w / 3.2), e = w / m; for (let i = 0; i < m; i++) { const x = u - w / 2 + (i + .5) * e, sac = i % 3 === 1; if (i & 1) for (const s of [1, -1]) L.bloco(x, v + s * d / 2, h0, e * .98, H - h0 + .6, .24, b); for (let f = 0; f < n; f++) { const h = h0 + f * p; if (sac) { L.placa(x - 1.1, x + 1.1, F + .14, h + .1, h + 2.3, C.um, VIDRO); L.bloco(x, F + .75, h - .08, e * .9, .16, 1.4, b); L.placa(x - e * .45, x + e * .45, F + 1.45, h + .08, h + 1.1, lin(vidro), VIDRO); L.bloco(x, F + 1.45, h + 1.1, e * .9, .06, .08, CZ); } else { L.placa(x - .75, x + .75, F + .14, h + .95, h + 2.35, C.um, VIDRO); L.bloco(x, F + .16, h + .82, 1.7, .1, .2, BR); if (sorte(i, f) < .3) ar(L, x, F + .12, h + .2); } L.o.face([L.P(x + .7, v - d / 2 - .14, h + 1), L.P(x - .7, v - d / 2 - .14, h + 1), L.P(x - .7, v - d / 2 - .14, h + 2.3), L.P(x + .7, v - d / 2 - .14, h + 2.3)], [-L.n[0], 0, -L.n[1]], C.um, VIDRO); } }
    const q = Math.round(d / 4); for (const l of [-1, 1]) for (let i = 0; i < q; i++) { const z = v - d / 2 + (i + .5) * d / q; for (let f = 0; f < n; f++) vao(L, { l, u: u + l * w / 2, v: z, h0: h0 + f * p + .95, w: 1.4, h: 1.4 }); if (i & 1) L.bloco(u + l * (w / 2 + .02), v - d / 2 + i * d / q, h0, .1, H - h0, .5, b); }
    return H;
  }
  predio("Royal Park", [374, -50], [365.5, -105], 34, [[354, -75], [356, -55], [349, -96]], [
    { u0: -27.8, u1: -20, i: 5, f: "#efe9da", c: "#5a2a5f" }, { u0: -20, u1: -12, i: 14, f: "#1f3f6b", c: "#ffffff" }, { u0: -12, u1: -4, i: 4, f: "#1f6b45", c: "#ffffff", tol: 0x1f6b45 }, { u0: -4, u1: 4, i: 6, t: "EDIFÍCIO ROYAL PARK · 81", nome: "Edifício Royal Park", f: "#26282b", c: "#e9d8a6", cat: "predio" }, { u0: 4, u1: 11, i: 3, f: "#f0c12c", c: "#26282b" }, { u0: 11, u1: 27.8, i: 4 + 24, t: "MÓVEIS VENEZA", m: "moveis", f: "#8c1c24", c: "#ffffff", lado: true, apaga: /veneza/i }],
    B => { const { L, W } = B, t = trecho(B, { u0: -W, u1: W, and: 2, A: 4.5, p: 3.6, cor: lin(0xd9d3c6), friso: lin(0x8f8a80), tipo: "faixa", ja: 1.7, marquise: 2, plat: .7, lojas: B.q.lojas }); torre(B, 0, -1.2, 31, 30, t.H, 18, 3, 0xd8d0bf, 0x8e9194); });
  predio("Aldo · Primeiro de Março, 33", [356, -116], [351.3, -142.6], 23, [[342, -128]], [{ u0: -13.5, u1: -5.4, i: 7, f: "#ffffff", c: "#1c4f9f" }, { u0: -5.4, u1: 6, i: 1, t: "ALDO", f: "#c8161d", c: "#ffffff", lado: true, apaga: /^aldo$/i }, { u0: 6, u1: 13.5, i: 5 + 16, f: "#2f2a3a", c: "#f3d9e8" }],
    B => { const { W } = B; trecho(B, { u0: -W, u1: -5.4, and: 3, A: 4.3, p: 3.2, cor: lin(0xe7e2d5), friso: lin(0xc9c2b1), lojas: B.q.lojas.slice(0, 1), ar: .4 }); const t = trecho(B, { u0: -5.4, u1: 6, and: 4, A: 4.5, p: 3.1, cor: lin(0xf4f4f0), friso: lin(0xdadbd6), tipo: "brise", lojas: B.q.lojas.slice(1, 2) }); letra(B, "ALDO", .3, B.F + .62, t.H - 1.2, 5, 1.3, "#f4f4f0", "#c8161d"); trecho(B, { u0: 6, u1: W, and: 2, A: 4.2, p: 3.2, cor: lin(0xc9b7a0), friso: lin(0xf1e9da), lojas: B.q.lojas.slice(2), marquise: 1.4 }); });
  predio("Lojas da Primeiro de Março, frente à praça", [379.4, 20], [372.3, -29], 22, [[364, 10], [377, 2]], [{ u0: -24.7, u1: -17.4, i: 10, f: "#7a2c22", c: "#ffe7bd", tol: 0xa8322a }, { u0: -17.4, u1: -10.6, i: 11, f: "#1c6fb0", c: "#ffffff" }, { u0: -10.6, u1: -3.8, i: 17, f: "#f3efe4", c: "#7a1c2c", lado: true }, { u0: -3.8, u1: 4.6, i: 18, f: "#d8301f", c: "#fff3d6", tol: 0xd8301f }, { u0: 4.6, u1: 10.6, i: 21, f: "#1a1c1f", c: "#e9c46a" }, { u0: 10.6, u1: 17.6, i: 20, f: "#0f7a4d", c: "#ffffff" }, { u0: 17.6, u1: 24.7, i: 24, f: "#46306b", c: "#ffffff", lado: true }],
    B => { const s = B.q.lojas, W = B.W; trecho(B, { u0: -W, u1: -10.6, and: 2, A: 4.2, p: 3.3, cor: lin(0xe9c98f), friso: lin(0xf6efdc), lojas: s.slice(0, 2), ja: 1.7 }); trecho(B, { u0: -10.6, u1: -3.8, and: 3, A: 4.3, p: 3.1, cor: lin(0xb9c6c9), friso: lin(0xf1f1ec), lojas: s.slice(2, 3), tipo: "faixa", marquise: 1.4 }); trecho(B, { u0: -3.8, u1: 4.6, and: 2, A: 4.4, p: 3, cor: lin(0xf0ede4), friso: lin(0xa8322a), lojas: s.slice(3, 4), tipo: "cega", placa: 0xc93a2c }); trecho(B, { u0: 4.6, u1: 10.6, and: 4, A: 4.3, p: 3, cor: lin(0x9a5a44), friso: lin(0xe9e2d2), lojas: s.slice(4, 5), n: 2, ar: .5 }); trecho(B, { u0: 10.6, u1: W, and: 2, A: 4.1, p: 3.4, cor: lin(0xdcd6e2), friso: lin(0xffffff), lojas: s.slice(5), n: 5, marquise: 1.5 }); });
  predio("Galpões da Primeiro de Março", [398, 105], [391.6, 61], 60, [[357, 88]], [{ u0: -22.2, u1: -11.2, i: 7, f: "#f3f1ea", c: "#1d3f7a" }, { u0: -11.2, u1: 0, i: 16 + 15, f: "#e9b01c", c: "#26282b" }, { u0: 0, u1: 11.2, i: 32 + 3, f: "#55595d", c: "#f0c12c" }, { u0: 11.2, u1: 22.2, i: 4 + 40, f: "#1f6b45", c: "#ffffff" }],
    B => { const { L, F } = B, s = B.q.lojas; [[0xeceae3, 0xffffff], [0xe9b93a, 0xf3d56a], [0xa9adb0, 0xe9c02c], [0xe7e5de, 0xcfd2d0]].forEach(([c, f], i) => { const l = s[i], u = (l.u0 + l.u1) / 2, t = trecho(B, { u0: l.u0, u1: l.u1, and: 2, A: 4.6, p: 3.2, cor: lin(c), friso: lin(f), lojas: [l], tipo: i % 2 ? "cega" : "faixa", placa: c, plat: 1.2, d: 24, ja: 1.2, pe: 1.1 }); L.bloco(u, F - 42, B.y0, l.u1 - l.u0, 6.4 - B.y0, 36, lin(0xcfccc2), REBOCO, 4); aguasV(L, l.u0, l.u1, F - 60, F - 24, 6.4, 1.9, lin(0xb9bcbc), METAL, lin(0xcfccc2), .1); }); });

  // ================================================================ Avenida Pedro Adams Filho, em volta da praça
  predio("Magazine Luiza · Pedro Adams, 5224", [460, 77.5], [458.7, 67.5], 30, [[444, 76]], [{ u0: -5, u1: 5, i: 28, t: "MAGAZINE LUIZA", m: "eletro", nome: "Magazine Luiza", f: "#0a86ff", c: "#ffffff", apaga: /magazine luiza/i }],
    B => { const { L, F, W } = B, t = trecho(B, { u0: -W, u1: W, and: 2, A: 4.3, p: 4, cor: BR, friso: lin(0x0a6fd8), tipo: "cega", placa: 0x1590ee, lojas: B.q.lojas, plat: .6 }); L.placa(-W, W, F + .05, 4.6, 5.1, lin(0xf08a1c), LISO); for (let i = 0; i < 7; i++) L.placa(-W + i * 1.43, -W + i * 1.43 + 1.43, F + .055, 7.7, 8.1, lin([0xf4c20d, 0xf08a1c, 0xe8402c, 0xd0217f, 0x7a2fa0, 0x1c9f5a, 0x0a86ff][i]), LISO); letra(B, "magalu", 0, F + .07, 5.5, 6.4, 1.9, "#1590ee", "#ffffff"); });
  predio("Benoit · Pedro Adams, 5204", [461.5, 90.5], [460, 77.6], 30, [[446, 85]], [{ u0: -6.5, u1: 6.5, i: 4, t: "BENOIT", m: "eletro", nome: "Benoit", f: "#d8161f", c: "#ffffff", apaga: /^benoit$/i }],
    B => { const { W } = B, t = trecho(B, { u0: -W, u1: W, and: 3, A: 4.4, p: 3.3, cor: lin(0xf0efea), friso: lin(0xc9161f), tipo: "pele", lojas: B.q.lojas, marquise: 1.5 }); letra(B, "BENOIT", 0, B.F + .16, t.H + .08, 7, .8, "#d8161f", "#ffffff"); });
  predio("Quadra da Claro · Pedro Adams, 5182", [463, 117], [461.5, 91], 26, [[445, 97], [447, 109]], [{ u0: -13, u1: -6, ud: -7.6, i: 9, f: "#f3efe4", c: "#5a2a1c", tol: 0x5a2a1c }, { u0: -6, u1: 0, i: 3, t: "CLARO", m: "fone", nome: "Claro", f: "#da1f26", c: "#ffffff", lado: true, apaga: /^claro$/i }, { u0: 0, u1: 6.5, i: 26, f: "#46301f", c: "#ffe7bd" }, { u0: 6.5, u1: 13, i: 8 + 24, f: "#1a1c1f", c: "#f5c518" }],
    B => { const s = B.q.lojas, W = B.W; trecho(B, { u0: -W, u1: 0, and: 3, A: 4.3, p: 3.1, cor: lin(0xe0cda4), friso: lin(0x8f6b3f), lojas: s.slice(0, 2), ar: .4 }); trecho(B, { u0: 0, u1: W, and: 4, A: 4.4, p: 3.05, cor: lin(0xc9cdd0), friso: lin(0xf4f4f0), lojas: s.slice(2), tipo: "faixa", marquise: 1.5 }); });
  predio("Lojas da Pedro Adams, frente às Bancas", [463.1, .5], [469.5, 49], 32, [], [{ u0: -24.4, u1: -18.2, i: 0, f: "#f3f3ee", c: "#26282b" }, { u0: -18.2, u1: -12.4, i: 5, f: "#7a3f5f", c: "#ffffff", lado: true }, { u0: -12.4, u1: -2.9, i: 1, f: "#8c1c24", c: "#ffffff" }, { u0: -2.9, u1: 4, i: 2, f: "#f0b429", c: "#7a1c12", tol: 0xc8161d }, { u0: 4, u1: 11.1, i: 4, f: "#0f5fa8", c: "#ffffff" }, { u0: 11.1, u1: 24.4, i: 36, t: "COLOMBO", m: "eletro", nome: "Lojas Colombo", f: "#e8a200", c: "#1c2f6b", lado: true, apaga: /^colombo$/i }],
    B => { const s = B.q.lojas, W = B.W; trecho(B, { u0: -W, u1: -12.4, and: 3, A: 4.3, p: 3.2, cor: lin(0xefe6d2), friso: lin(0xb99a66), lojas: s.slice(0, 2), marquise: 1.5 }); trecho(B, { u0: -12.4, u1: -2.9, and: 5, A: 4.4, p: 3, cor: lin(0xa9b7bd), friso: lin(0xf1f1ec), lojas: s.slice(2, 3), tipo: "faixa" }); trecho(B, { u0: -2.9, u1: 11.1, and: 2, A: 4.2, p: 3.5, cor: lin(0xf1d9a6), friso: lin(0xffffff), lojas: s.slice(3, 5), n: 5, ja: 1.8, plat: 1.2, marquise: 1.4 }); const t = trecho(B, { u0: 11.1, u1: W, and: 3, A: 4.6, p: 3.5, cor: BR, friso: lin(0x1c2f6b), lojas: s.slice(5), tipo: "cega", placa: 0xf2f1ea }); letra(B, "COLOMBO", (11.1 + W) / 2, B.F + .07, 6.4, 9, 2.6, "#1c2f6b", "#f5b81c"); });

  return Object.freeze({ est, portas, pecas: { montar, trecho, torre, loja, janela, ar, letra, deFrente }, semPiso: /osvaldo cruz/i });
})();
