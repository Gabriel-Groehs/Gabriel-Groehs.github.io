/* Vale dos Sinos GTA — Bourbon Shopping Novo Hamburgo (Av. Nações Unidas, 2001), por fora e por dentro.
   Por fora: painéis claros, brises, painéis cor de vinho, cornija verde-acinzentada e o painel curvo do letreiro, como nas fotografias.
   Por dentro: os três andares seguem as plantas publicadas pela administradora (dados/bourbon.js), com escadas rolantes, escadas,
   elevador, praça de alimentação, cinema e estacionamento. Os nomes que a planta não traz vêm da lista pública de lojas e foram
   distribuídos em posições plausíveis. Tudo fica no lugar e na escala reais: não há tela de carregamento nem teletransporte.
   Coordenadas locais: X em metros ao longo da Nações Unidas a partir da esquina da 5 de Abril; Y da avenida para dentro. */
window.VSBourbon = (() => {
  "use strict";
  const D = window.MTAIlhaMarcosDados, M = window.MTAIlhaMarcos, PL = window.VSBourbonDados, V = M?.pecas?.vs;
  if (!D || !V || !PL) return null;
  const { obra, lin, C, LISO, local } = M.pecas, { novo, tira } = V;
  const O = [104.58, 46.9], EX = [-.3326, -.943], EY = [-.943, .3326], N = [-EY[0], -EY[1]];
  const mundo = (X, Y) => [O[0] + EX[0] * X + EY[0] * Y, O[1] + EX[1] * X + EY[1] * Y];
  const dentroDe = (x, z) => { const a = x - O[0], b = z - O[1]; return [a * EX[0] + b * EX[1], a * EY[0] + b * EY[1]]; };
  const BASE = 21.9, PISO = [22.15, 27.65, 33.15], ALTO = 4.55, TETO = 38.6, ANG = Math.atan2(EX[1], EX[0]);
  const FORA = [[0, 0], [171, 0], [171, 62.6], [81.8, 62.6], [81.8, 97], [33, 96.4], [-15.5, 94.3]];
  // vãos de porta: [x0, y0, x1, y1] no contorno, altura
  const PORTAS = [
    { nome: "Av. Nações Unidas", a: [63.6, 0], b: [76.4, 0], fora: [0, -1], fundo: 4.2, h: 3.1 },
    { nome: "Rua Joaquim Nabuco", a: [171, 28], b: [171, 38], fora: [1, 0], fundo: 7.6, h: 3.1 },
    { nome: "Av. Imperatriz Leopoldina", a: [82, 62.6], b: [84.2, 62.6], fora: [0, 1], fundo: .4, h: 2.9 },
    { nome: "Rua Cinco de Abril", a: [-4.93, 30], b: [-5.76, 35], fora: [-.9867, -.1623], fundo: 6.4, h: 2.9 },
  ];
  const VAZIOS2 = [[62.45, 28.4, 67.95, 42.6], [102.5, 18.2, 113, 23.8], [102.5, 47.05, 113, 52.5]], VAZIO3 = [[66.2, 64.4, 71, 73.3]];
  const noRet = (r, x, y) => x > r[0] && x < r[2] && y > r[1] && y < r[3];
  // rampas: escadas rolantes e escadas. eixo x ou y, de (a, piso) a (b, piso de cima), centro c e meia-largura
  const RAMPAS = [
    { eixo: 1, a: 30.4, b: 41, c: 64, w: .52, de: 0, rola: 1 }, { eixo: 1, a: 30.4, b: 41, c: 66.3, w: .52, de: 0, rola: -1 },
    { eixo: 1, a: 77.8, b: 66.6, c: 67.5, w: .52, de: 1, rola: 1 }, { eixo: 1, a: 77.8, b: 66.6, c: 69.8, w: .52, de: 1, rola: -1 },
    { eixo: 0, a: 103.6, b: 112.6, c: 21, w: 1.5, de: 0, rola: 0 }, { eixo: 0, a: 103.6, b: 112.6, c: 49.8, w: 1.5, de: 0, rola: 0 },
  ];
  const ELEV = { x: 47.2, y: 53.6, w: 1.25, d: 1.2 };

  // ================================================================ por fora
  const poli = p => { const n = []; for (let i = 0; i < p.length; i++) { const [a, b] = [p[i], p[(i + 1) % p.length]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); n.push({ a, b, l, d: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n: [(b[1] - a[1]) / l, -(b[0] - a[0]) / l] }); } return n; };
  const LADOS = poli(FORA);
  /** Triangulação por orelhas de um polígono simples. */
  function orelhas(p) {
    const s = p.reduce((q, a, i) => { const b = p[(i + 1) % p.length]; return q + a[0] * b[1] - b[0] * a[1]; }, 0), id = p.map((_, i) => i), r = []; if (s < 0) id.reverse();
    const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); let voltas = 0;
    while (id.length > 3 && voltas++ < 400) {
      let achou = false;
      for (let i = 0; i < id.length; i++) {
        const [a, b, c] = [id[(i + id.length - 1) % id.length], id[i], id[(i + 1) % id.length]], A = p[a], B = p[b], Q = p[c]; if (cr(A, B, Q) <= 1e-6) { if (cr(A, B, Q) > -1e-6) { id.splice(i, 1); achou = true; break; } continue; }
        if (id.some(j => j !== a && j !== b && j !== c && cr(A, B, p[j]) > 0 && cr(B, Q, p[j]) > 0 && cr(Q, A, p[j]) > 0)) continue;
        r.push([a, b, c]); id.splice(i, 1); achou = true; break;
      }
      if (!achou) break;
    }
    if (id.length === 3) r.push(id); return r;
  }

  const TIJOLO = [12, 0], METAL = [12, 4], PEDRA = [11, 4], TABUA = [12, 6], VIDRO = [8, 3];
  const cor = { painel: [1.0, .99, .96], brise: lin(0xc3c6c8), brise2: lin(0x7f8488), vinho: lin(0x9a3440), vinho2: lin(0x7c2430), cornija: lin(0xa3bdb5), cornija2: lin(0x87a29a), pedra: lin(0xb4b3af), tijolo: lin(0xf0d39a), curvo: [1, 1, .99], telha: lin(0xd4d7d9), marrom: lin(0x7a3326), cinza: lin(0x8d8f91) };
  function externo(k) {
    const o = obra(k), y0 = BASE - 2.4, L = local(o, O[0], O[1], N, BASE), P = (X, Y, h) => { const q = mundo(X, Y); return [q[0], BASE + h, q[1]]; };
    const dir = d => [EX[0] * d[0] + EY[0] * d[1], EX[1] * d[0] + EY[1] * d[1]];
    /** Painel numa face do prédio, de s0 a s1 ao longo do lado e com recuo para fora r. */
    const painel = (l, s0, s1, r, h0, h1, c, cel = LISO, px = 0, py = 0) => {
      const f = dir(l.n), q = s => [l.a[0] + l.d[0] * s + l.n[0] * r, l.a[1] + l.d[1] * s + l.n[1] * r], A = q(s0), B = q(s1), u = px ? (s1 - s0) / px : 1, v = py ? (h1 - h0) / py : 1;
      o.face([P(...A, h0), P(...B, h0), P(...B, h1), P(...A, h1)], [f[0], 0, f[1]], c, cel, [[0, 0], [u, 0], [u, v], [0, v]]);
    };
    /** Volume saliente: painel com topo, fundo e laterais. */
    const volume = (l, s0, s1, r0, r1, h0, h1, c, cel, px, py) => {
      painel(l, s0, s1, r1, h0, h1, c, cel, px, py);
      const q = (s, r) => [l.a[0] + l.d[0] * s + l.n[0] * r, l.a[1] + l.d[1] * s + l.n[1] * r], f = dir(l.d);
      for (const [h, s] of [[h1, 1], [h0, -1]]) o.face([P(...q(s0, r0), h), P(...q(s1, r0), h), P(...q(s1, r1), h), P(...q(s0, r1), h)], [0, s, 0], c, LISO);
      for (const [s, g] of [[s0, -1], [s1, 1]]) o.face([P(...q(s, r0), h0), P(...q(s, r1), h0), P(...q(s, r1), h1), P(...q(s, r0), h1)], [f[0] * g, 0, f[1] * g], c, LISO);
    };
    const F = LADOS[0];
    LADOS.forEach((l, i) => {
      const pt = PORTAS.find(p => Math.abs((p.a[0] - l.a[0]) * l.n[0] + (p.a[1] - l.a[1]) * l.n[1]) < .2 && (p.fora[0] * l.n[0] + p.fora[1] * l.n[1]) > .9), s = p => (p[0] - l.a[0]) * l.d[0] + (p[1] - l.a[1]) * l.d[1];
      const vp = pt ? [s(pt.a), s(pt.b)].sort((a, b) => a - b) : null, principal = i < 2 || i === 6;       // ruas principais: tratamento completo
      // térreo: pedra escura e tijolo amarelado, recuado do pano de cima
      const cheio = (a, b, h0, h1, f) => { if (vp && h0 < pt.h && b > vp[0] && a < vp[1]) { if (a < vp[0]) f(a, vp[0], h0, h1); if (b > vp[1]) f(vp[1], b, h0, h1); if (h1 > pt.h) f(Math.max(a, vp[0]), Math.min(b, vp[1]), pt.h, h1); } else f(a, b, h0, h1); };
      cheio(0, l.l, y0 - BASE, 2.7, (a, b, h0, h1) => painel(l, a, b, -.55, h0, h1, cor.pedra, PEDRA, 2.4, 2.4));
      cheio(0, l.l, 2.7, 4.7, (a, b, h0, h1) => painel(l, a, b, -.55, h0, h1, principal ? cor.tijolo : cor.brise, principal ? TIJOLO : LISO, 2.4, 2.4));
      // corpo: laje de sombra, painéis lisos, brises em cima, vinho entre os módulos
      const H1 = 4.7, H2 = 9.6, H3 = 16.7, mod = l.l > 40 ? 24.5 : l.l, n = Math.max(1, Math.round(l.l / mod)), w = l.l / n;
      const q = (sv, r) => [l.a[0] + l.d[0] * sv + l.n[0] * r, l.a[1] + l.d[1] * sv + l.n[1] * r];
      o.face([P(...q(0, -.55), H1), P(...q(l.l, -.55), H1), P(...q(l.l, 0), H1), P(...q(0, 0), H1)], [0, -1, 0], cor.brise, LISO);
      for (let j = 0; j < n; j++) {
        const a = j * w, b = a + w, vw = principal ? 5.2 : 0;
        painel(l, a, b - vw, 0, H1, H2, cor.painel, LISO); painel(l, a, b - vw, .02, H1 + 1, H1 + 1.06, cor.cinza, LISO);
        for (let g = 1; g < 4; g++) painel(l, a + (w - vw) * g / 4 - .02, a + (w - vw) * g / 4 + .02, .015, H1, H2, cor.cinza, LISO);
        if (principal) {
          painel(l, a, b - vw, -.35, H2, H3, cor.brise2, LISO); const nb = 24; for (let g = 0; g < nb; g++) { const h = H2 + .12 + (H3 - H2 - .1) * g / nb; o.face([P(...q(a + .15, -.2), h + .2), P(...q(b - vw - .15, -.2), h + .2), P(...q(b - vw - .15, .12), h), P(...q(a + .15, .12), h)], [dir(l.n)[0] * .6, 1, dir(l.n)[1] * .6], cor.brise, LISO); painel(l, a + .15, b - vw - .15, .12, h - .05, h, cor.brise, LISO); }
          for (const e of [a, b - vw]) volume(l, e - (e > a ? .16 : 0), e + (e > a ? 0 : .16), -.35, .15, H2, H3, cor.brise, LISO);
          painel(l, b - vw, b, -.14, H1, H3, cor.vinho, METAL, 1.2, 0); for (let g = 0; g <= 13; g++) painel(l, b - vw + vw * g / 13 - .035, b - vw + vw * g / 13 + .035, -.06, H1, H3, cor.vinho2, LISO); for (const h of [H1 + 4, H1 + 8]) painel(l, b - vw, b, -.05, h, h + .05, cor.vinho2, LISO);
          for (const e of [b - vw, b]) o.face([P(...q(e, -.36), H1), P(...q(e, 0), H1), P(...q(e, 0), H3), P(...q(e, -.36), H3)], [dir(l.d)[0] * (e < b ? 1 : -1), 0, dir(l.d)[1] * (e < b ? 1 : -1)], cor.painel, LISO);
        } else { // ruas de trás: mesmo desenho, mais simples (pano vinho estreito, faixa de brises e juntas)
          painel(l, a, b, 0, H2, H3, cor.painel, LISO); if (b - a < 4) continue; const f0 = a + .6, f1 = b - 2.6;
          painel(l, b - 2, b - .1, .05, H1, H3, cor.vinho, METAL, 1.2, 0); for (let g = 0; g <= 4; g++) painel(l, b - 2 + g * .475 - .03, b - 2 + g * .475 + .03, .1, H1, H3, cor.vinho2, LISO);
          painel(l, f0, f1, .04, H2 + 1.2, H3 - 1, cor.brise2, LISO); for (let g = 0; g < 12; g++) { const h = H2 + 1.3 + (H3 - H2 - 2.3) * g / 12; painel(l, f0, f1, .1, h, h + .3, cor.brise, LISO); } for (const e of [f0, f1]) volume(l, e - .12, e + .12, 0, .22, H2 + 1.1, H3 - .9, cor.brise, LISO); for (const h of [H2 + 1.1, H3 - 1]) volume(l, f0, f1, 0, .22, h, h + .14, cor.brise, LISO);
          for (const h of [H1 + 2.4, H2]) painel(l, a, b - 2, .02, h, h + .06, cor.cinza, LISO);
        }
      }
      // cornija em degraus
      const corte = i === 0 ? [57, 83] : i === 1 ? [23.5, 42.5] : null;
      for (const [u, v] of corte ? [[-1.5, corte[0]], [corte[1], l.l + 1.5]] : [[-1.5, l.l + 1.5]]) {
        volume(l, u < 0 ? -.9 : u, v > l.l ? l.l + .9 : v, -1, .9, H3, H3 + .85, cor.cornija, METAL, 3, 0); volume(l, u, v, -1, 1.5, H3 + .85, H3 + 1.95, cor.cornija, METAL, 3, 0); painel(l, u, v, 1.52, H3 + .85, H3 + .95, cor.cornija2, LISO);
        for (let g = Math.max(0, u); g < Math.min(l.l, v) - .3; g += 6.1) volume(l, g, g + .35, .9, 1.7, H3 + .2, H3 + 1.95, cor.cornija2, LISO);
      }
    });
    // telhado metálico, com a claraboia arqueada
    for (const t of orelhas(FORA)) o.face(t.map(i => P(...FORA[i], 17.2)), [0, 1, 0], cor.telha, METAL, t.map(i => [FORA[i][0] / 3, FORA[i][1] / 3]));
    for (let i = 0; i < 8; i++) { const g = i * Math.PI / 8, h = g + Math.PI / 8, Q = (a, y) => P(65.2 - Math.cos(a) * 4.6, y, 17.2 + Math.sin(a) * 2.6); o.face([Q(g, 24), Q(h, 24), Q(h, 60), Q(g, 60)], [EX[0] * -Math.cos(g + .2), Math.sin(g + .2), EX[1] * -Math.cos(g + .2)], lin(0xaecbd6), VIDRO, [[0, 0], [0, 1], [9, 1], [9, 0]]); }
    for (const [x, y, w, d] of [[30, 30, 7, 4], [110, 20, 8, 4], [140, 42, 7, 5], [20, 70, 8, 5], [120, 48, 6, 4]]) L.bloco(x, -y, 17.2, w, 1.8, d, cor.cinza, [10, 3], 3);
    // entrada principal: painel curvo com o letreiro, marquise branca, pilares e escadaria
    const curva = (x0, x1, prof, topo, base, s0) => {
      const n = 16, R = i => { const t = i / n; return [x0 + (x1 - x0) * t, -s0 + prof * 4 * t * (1 - t)]; };
      for (let i = 0; i < n; i++) { const a = R(i), b = R(i + 1), nx = -(b[1] - a[1]), ny = -(b[0] - a[0]), f = dir([-nx, ny]), h = x => topo + 1.2 * ((x - x0) / (x1 - x0)), uv = [[i / 2, 0], [i / 2 + .5, 0], [i / 2 + .5, 4], [i / 2, 4]]; for (const s of [1, -1]) o.face([P(a[0], a[1] + (s < 0 ? .3 : 0), base), P(b[0], b[1] + (s < 0 ? .3 : 0), base), P(b[0], b[1] + (s < 0 ? .3 : 0), h(b[0])), P(a[0], a[1] + (s < 0 ? .3 : 0), h(a[0]))], [f[0] * s, 0, f[1] * s], cor.curvo, LISO, uv); o.face([P(a[0], a[1], h(a[0])), P(b[0], b[1], h(b[0])), P(b[0], b[1] + .3, h(b[0])), P(a[0], a[1] + .3, h(a[0]))], [0, 1, 0], cor.curvo, LISO); }
      for (const [x, s] of [[x0, -1], [x1, 1]]) { const f = dir([s, 0]); o.face([P(x, -s0, base), P(x, .4, base), P(x, .4, topo + (s > 0 ? 1.2 : 0)), P(x, -s0, topo + (s > 0 ? 1.2 : 0))], [f[0], 0, f[1]], cor.curvo, LISO); }
    };
    curva(57, 83, 1.7, 20.2, 4.4, 2.1);
    const trevo = (E, cx, h, r) => { const c = (a, b, off) => E(cx + a, h + b, off), disco = (x, y, q, cr, off, n = 16) => { const p = []; for (let i = 0; i < n; i++) p.push(c(x + Math.cos(i / n * 2 * Math.PI) * q, y + Math.sin(i / n * 2 * Math.PI) * q, off)); o.face(p, E.n, cr, LISO, p.map(() => [.5, .5])); }; disco(0, 0, r, cor.marrom, .1, 28); for (let i = 0; i < 4; i++) { const g = i * Math.PI / 2, x = Math.cos(g) * r * .36, y = Math.sin(g) * r * .36; disco(x, y, r * .36, cor.curvo, .12); disco(x, y, r * .27, cor.marrom, .14); } disco(0, 0, r * .3, cor.curvo, .16); disco(0, 0, r * .2, cor.marrom, .18); };
    const E1 = Object.assign((a, h, off) => P(70 + a, -.45 - off, h), { n: [N[0], 0, N[1]] }); trevo(E1, 0, 14.7, 1.75);
    /** Letras soltas da parede: "BOURBON" cor de vinho e "shopping" cinza, sem placa em volta. */
    const dz = (X, Y, h, w, n) => {
      if (!externo.mat) { const c = document.createElement("canvas"); c.width = 1024; c.height = 400; const g = c.getContext("2d"); g.textAlign = "center"; g.fillStyle = "#7a3326"; g.font = '700 200px "Trebuchet MS", "Segoe UI", sans-serif'; g.fillText("BOURBON", 512, 175, 980); g.fillStyle = "#85888b"; g.font = '400 190px "Trebuchet MS", "Segoe UI", sans-serif'; g.fillText("shopping", 512, 335, 760); externo.mat = new k.T.StandardMaterial({ map: k.textura(c), transparent: true, alphaTest: .35, roughness: .6 }); }
      const g = new k.T.BufferGeometry(), a = w * .39, q = P(X, Y, h); g.setAttribute("position", new k.T.BufferAttribute(new Float32Array([-w / 2, -a / 2, 0, w / 2, -a / 2, 0, w / 2, a / 2, 0, -w / 2, a / 2, 0]), 3)); g.setAttribute("normal", new k.T.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3)); g.setAttribute("uv", new k.T.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeBoundingSphere();
      const m = new k.T.Mesh(g, externo.mat); m.position.set(q[0] - k.ox, q[1], q[2] - k.oz); m.rotation.y = Math.atan2(n[0], n[1]); m.updateMatrix(); m.matrixAutoUpdate = false; m.name = "letreiro"; k.grupo.add(m);
    };
    dz(70, -.78, 10.9, 10.4, N);
    volume(F, 52.5, 87.5, -.55, 2.7, 3.35, 4.75, cor.curvo, LISO); for (const x of [58.5, 81.5]) { const q = P(x, -2, 0); L.bloco(x, 2, -2, .8, 5.4, .8, cor.cinza, LISO); void q; }
    // Rua Joaquim Nabuco: painel reto do letreiro sobre a segunda entrada
    const G = LADOS[1], nN = dir(G.n); volume(G, 23.5, 42.5, 0, .8, 3.4, 20.6, cor.curvo, LISO); volume(G, 20, 46, -.55, 2.4, 3.2, 4.4, cor.curvo, LISO);
    const E2 = Object.assign((a, h, off) => P(171.8 + off, 33 + a, h), { n: [nN[0], 0, nN[1]] }); trevo(E2, 0, 15, 1.75); dz(171.88, 33, 11.2, 10.4, nN);
    for (let y = 3; y < 61; y += 7.2) if (Math.abs(y - 33) > 5.4) { const q = [172, y]; L.bloco(q[0], -q[1], -2, .8, 6.7, .8, cor.pedra, PEDRA, 2); }
    dz(85, 62.68, 5.9, 5.4, dir([0, 1])); dz(-5.62, 32.5, 6.2, 5.4, dir(PORTAS[3].fora));
    // degraus de cada entrada até o nível da calçada
    for (const p of PORTAS) { const m = [(p.a[0] + p.b[0]) / 2, (p.a[1] + p.b[1]) / 2], w = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]) + 1.2, d = dir(p.fora), f = mundo(m[0], m[1]); for (let i = 0; i < 6; i++) { const r = .2 + i * .36; o.caixa(f[0] + d[0] * r, BASE - 2.4, f[1] + d[1] * r, w, 2.65 - i * .22, .4, Math.atan2(-d[0], d[1]), cor.cinza, PEDRA, 2.4); } }
    // canteiros de cerca-viva na calçada da avenida
    for (const [a, b] of [[4, 18], [24, 40], [92, 108], [116, 136], [146, 164]]) { L.bloco((a + b) / 2, 1.3, -1, b - a, 1.7, 1.2, lin(0x37562c), [11, 6], 1.6); }
    o.malha(k.material);
  }

  // ================================================================ por dentro
  /** Marcas: [fundo do letreiro, tinta, tipo de loja, cor da parede]. */
  const LJ = {
    "C&A": ["#ffffff", "#1a5fa8", "moda", 0xf2f3f4], "Lojas Americanas": ["#d8102d", "#ffffff", "mercado", 0xf6f2f0], "Renner": ["#ffffff", "#d81828", "moda", 0xf3f1ee], "Paquetá": ["#e8452c", "#ffffff", "calcado", 0xf4efe8], "Panvel": ["#0a4fa3", "#ffffff", "farmacia", 0xeaf2fa],
    "Centauro": ["#c4161c", "#ffffff", "esporte", 0xd9dadc], "Youcom": ["#111111", "#ffffff", "moda", 0xd8cfc2], "McDonald's": ["#c8161d", "#ffc72c", "comida", 0x7c1f1f], "Burger King": ["#502314", "#f5ebdc", "comida", 0x7a4a2a], "Subway": ["#00713d", "#ffc20d", "comida", 0x2d6b45], "Cinemark": ["#8f1220", "#ffffff", "cinema", 0x2a1418], "Camicado": ["#3a3a3a", "#ffffff", "casa", 0xe9e2d6], "Magic Games": ["#4b1d8f", "#ffe14a", "jogos", 0x33205c],
  };
  const NOMES = {
    moda: ["Damyller|#1d1d1b|#fff", "Gang|#111|#ffe600", "Barred's|#fff|#222", "Rabusch|#2b2b2b|#e9dcc6", "Pitcheli|#fff|#8a2a5a", "Planeta Surf|#0c6fb5|#fff", "The Box|#222|#f28c1e", "Charbon|#161616|#d8d8d8", "Gussy|#f7e9ee|#a33a6b", "Boutique Majea|#efe6da|#5a3b2a", "Revel|#fff|#111", "Madalena|#7b2d43|#fff", "Hering|#fff|#c8102e", "Donna Ly|#f3dfe4|#7d2748"],
    calcado: ["Casa do Sapato|#5c3820|#fff", "World Tennis|#0b3b7a|#fff", "Athletic Shoes|#d9202a|#fff", "Borcatti|#2a211c|#d9b98a", "Physical Fitness|#133|#8fd14f"],
    esporte: ["Grêmio Mania|#0d80bf|#fff", "Inter Sport|#c8102e|#fff"],
    joia: ["Alberto Joalheria|#14213d|#e2c47a", "Gobbi Ótica|#0f3c5c|#fff", "Óptica Confiança|#fff|#1c5fa0", "Prata Fina|#dfe3e6|#33475b", "Safira|#1b3f8b|#fff", "Morana|#fff|#b0884a", "Brilho Especial|#5a2a6e|#f6e7b0"],
    casa: ["Casaria|#eee5d6|#6b4a2b", "Hauskorb|#2f4a3a|#fff", "Ortobom|#0a3d91|#fff", "Kuan Yin|#7a1f1f|#f0d9a0", "Wall Street Posters|#222|#fff"],
    livro: ["Letras & Cia.|#f4b400|#222", "CD 4 You|#222|#f05a28", "Tabacaria 41|#3b2416|#e6c98f", "Superlegal|#ffd400|#d81f3c", "Prawer|#5a1f12|#f3dcb0"],
    tec: ["Multisom|#e2001a|#fff", "Vivo|#660099|#fff", "DXD Informática|#0a5ea8|#fff", "Dataphoto|#ffcc00|#222", "Photoshop|#1c1c1c|#fff", "Claro|#da291c|#fff", "TIM|#00338d|#fff"],
    banco: ["Banrisul|#0057a8|#fff", "Itaú|#ec7000|#fff", "Santander|#ec0000|#fff", "Bradesco|#cc092f|#fff", "Banco 24Horas|#fff|#c8102e", "Good Câmbio|#0b6b3a|#fff"],
    doce: ["Cacau Show|#2a1a0c|#d7a84a", "Árabe Café|#7a4b1f|#fff", "Sweet Sweet Way|#e6338a|#fff", "Casa do Pão de Queijo|#f4b61e|#5a2a0c", "Sabor por Inteiro|#6a8f2a|#fff"],
    comida: ["Vivenda do Camarão|#c8102e|#fff", "Pica-Pau Lanches|#d7261e|#ffe14a", "Jefe Grill|#2a1a14|#f28c1e", "Mule Bule|#1f5f4a|#ffe9b0", "Subway|#00713d|#ffc20d"],
    beleza: ["O Boticário|#0b5a43|#fff", "Farmais|#1b5fae|#fff", "Salão|#222|#e9c6d2"],
  };
  const PAREDE = { moda: 0xefe9df, calcado: 0xe8e1d4, esporte: 0xdfe3e6, joia: 0x3b3340, casa: 0xeee6d8, livro: 0xe3d6bf, tec: 0xe6ebf0, banco: 0xe9edf0, doce: 0xe7cfa8, comida: 0xd9b98a, beleza: 0xf1e6ea };
  const sorte = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + 7.3) * 43758.5453; return v - Math.floor(v); };
  /** Dá nome, tipo e cores a cada loja das plantas. */
  const LOJAS = (() => {
    const uso = Object.fromEntries(Object.keys(NOMES).map(k => [k, 0])), saida = [], marca = (t, d) => { const [n, f, c] = d.split("|"); return { nome: n, fundo: f, tinta: c, tipo: t, parede: PAREDE[t] }; };
    const ciclo = ["moda", "joia", "calcado", "tec", "moda", "casa", "livro", "doce", "moda", "banco", "esporte", "beleza", "moda", "joia", "calcado", "tec"]; let g = 0;
    const livre = pref => { let t = pref; for (let i = 0; i <= ciclo.length && uso[t] >= NOMES[t].length; i++) t = ciclo[g++ % ciclo.length]; return uso[t] < NOMES[t].length ? marca(t, NOMES[t][uso[t]++]) : null; };
    PL.andares.forEach((A, a) => A.lojas.forEach((l, i) => {
      if (a === 0 && [4, 27, 33].includes(i) || a === 1 && [24, 26, 33, 34, 76].includes(i) || a === 2 && i > 8) return;                 // vazios de escada e ícones de carro
      const p = []; for (let j = 0; j < l.p.length; j += 2) p.push([l.p[j], l.p[j + 1]]);
      const s = { a, i, p, f: l.f, area: l.a, quiosque: a === 1 && (i === 77 || i === 78) };
      if (LJ[l.n]) { const [f, t, tipo, par] = LJ[l.n]; Object.assign(s, { nome: l.n, fundo: f, tinta: t, tipo, parede: par, ancora: l.a > 300 }); }
      else if (s.quiosque) Object.assign(s, { nome: "", tipo: "quiosque" });
      else if (l.f.length) { const praca = a === 1 && [41, 42, 43, 44, 52, 19, 15, 46, 66, 68, 63].includes(i); const q = livre(praca ? "comida" : a === 2 ? "doce" : ciclo[g++ % ciclo.length]); Object.assign(s, q ?? { nome: "", tipo: "tapume", parede: 0xe8e4dc }); if (praca && s.tipo !== "comida") { s.tipo = "comida"; } }
      else Object.assign(s, { nome: "", tipo: "deposito" });
      saida.push(s);
    }));
    return saida;
  })();
  const dentroPoli = (p, x, y) => { let d = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) d = !d; return d; };

  /** Texturas pintadas na hora: 0 piso, 1 teto, 2 superfícies (4 × 4), 3 letreiros. */
  function pintar(T, tex) {
    const nova = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
    const [p, g] = nova(512, 512); g.fillStyle = "#e9e4da"; g.fillRect(0, 0, 512, 512); // quatro placas de 1,2 m
    for (let i = 0; i < 16; i++) { const x = i % 4 * 128, y = (i >> 2) * 128, v = 226 + sorte(i) * 18 | 0; g.fillStyle = `rgb(${v + 6},${v + 1},${v - 8})`; g.fillRect(x + 1, y + 1, 126, 126); for (let j = 0; j < 90; j++) { g.fillStyle = `rgba(${sorte(i, j) < .5 ? "255,255,255" : "120,105,90"},.10)`; g.fillRect(x + 2 + sorte(j, i) * 120, y + 2 + sorte(j, i + 40) * 120, 3, 3); } }
    const [t, h] = nova(512, 512); h.fillStyle = "#f4f3ef"; h.fillRect(0, 0, 512, 512); h.strokeStyle = "#dcdad3"; h.lineWidth = 3; h.strokeRect(0, 0, 512, 512);
    const luz = h.createRadialGradient(256, 256, 10, 256, 256, 150); luz.addColorStop(0, "rgba(255,255,255,1)"); luz.addColorStop(1, "rgba(255,255,255,0)"); h.fillStyle = luz; h.fillRect(96, 96, 320, 320); h.fillStyle = "#c9c7c0"; h.fillRect(206, 206, 100, 100); h.fillStyle = "#ffffff"; h.fillRect(212, 212, 88, 88);
    const [s, k] = nova(1024, 1024), cel = (n, f) => { k.save(); k.translate(n % 4 * 256, (n >> 2) * 256); k.beginPath(); k.rect(0, 0, 256, 256); k.clip(); f(k); k.restore(); }, ret = (c, x, y, w, a) => { k.fillStyle = c; k.fillRect(x, y, w, a); };
    const CORES = ["#22303f", "#8a2b3a", "#e8e2d6", "#3f6f8f", "#c98a3a", "#5d6b4a", "#d8b7b0", "#1c1c1e", "#a9b8c4", "#7a4e8a", "#efe9dc", "#b7472a"];
    cel(0, () => ret("#fff", 0, 0, 256, 256));
    cel(1, () => { ret("#ece7dd", 0, 0, 256, 256); ret("#8c8f92", 0, 14, 256, 5); for (let i = 0; i < 44; i++) { const c = CORES[sorte(i, 3) * 12 | 0]; ret(c, 6 + i * 5.6, 20, 5, 150 + sorte(i, 5) * 70); ret("rgba(0,0,0,.18)", 10 + i * 5.6, 20, 1.4, 190); } });      // arara de roupas
    cel(2, () => { ret("#e9e2d5", 0, 0, 256, 256); for (let y = 0; y < 5; y++) { ret("#b99c78", 0, 44 + y * 50, 256, 6); for (let i = 0; i < 6; i++) { const x = 6 + i * 42, c = CORES[sorte(i, y + 9) * 12 | 0]; k.fillStyle = c; k.beginPath(); k.moveTo(x, 43 + y * 50); k.lineTo(x + 34, 43 + y * 50); k.lineTo(x + 34, 36 + y * 50); k.quadraticCurveTo(x + 16, 30 + y * 50, x + 12, 20 + y * 50); k.lineTo(x, 20 + y * 50); k.fill(); ret("#fff", x, 41 + y * 50, 34, 3); } } });      // sapatos
    cel(3, () => { ret("#f6f8fa", 0, 0, 256, 256); for (let y = 0; y < 6; y++) { ret("#c7d0d8", 0, 38 + y * 42, 256, 4); for (let i = 0; i < 15; i++) { const w = 13, a = 18 + sorte(i, y) * 14; ret(["#1d6fb8", "#e24b4b", "#fff", "#58a55c", "#f2b632", "#7a4e8a", "#e8eef3"][sorte(i, y + 20) * 7 | 0], 4 + i * 17, 38 + y * 42 - a, w, a); ret("rgba(0,0,0,.15)", 4 + i * 17 + w - 2, 38 + y * 42 - a, 2, a); } } });      // prateleira de caixas
    cel(4, () => { for (let i = 0; i < 4; i++) { ret(["#3a1d12", "#7a1f1f", "#23402c", "#40270f"][i], i * 64 + 1, 0, 62, 256); ret("#fff4d8", i * 64 + 8, 14, 46, 12); k.fillStyle = ["#e0a040", "#d8602a", "#e8d070", "#c87830"][i]; k.beginPath(); k.ellipse(i * 64 + 32, 74, 24, 15, 0, 0, 7); k.fill(); for (let y = 0; y < 8; y++) { ret("rgba(255,244,216,.75)", i * 64 + 8, 112 + y * 17, 30, 4); ret("#ffd257", i * 64 + 44, 112 + y * 17, 12, 5); } } });      // cardápio luminoso
    cel(5, () => { ret("#9a6b41", 0, 0, 256, 256); for (let i = 0; i < 8; i++) { ret(`rgba(${sorte(i) < .5 ? "255,220,170" : "50,25,8"},.14)`, 0, i * 32, 256, 31); ret("rgba(40,20,8,.5)", 0, i * 32, 256, 1.6); for (let j = 0; j < 14; j++) ret("rgba(60,30,12,.12)", sorte(i, j) * 200, i * 32 + sorte(j, i) * 30, 70, 1.2); } });      // madeira
    cel(6, () => { ret("#5b6066", 0, 0, 256, 256); for (let i = 0; i < 32; i++) ret(i & 1 ? "#3d4146" : "#8d939a", i * 8, 0, 4, 256); ret("#e8c22c", 0, 0, 256, 10); });      // degrau rolante
    cel(7, () => { const a = k.createLinearGradient(0, 0, 0, 256); a.addColorStop(0, "#f4f8fb"); a.addColorStop(1, "#b8c6cf"); k.fillStyle = a; k.fillRect(0, 0, 256, 256); for (let i = 0; i < 12; i++) { ret("#8f979d", 0, i * 21.4, 256, 9); } });      // brise visto de dentro
    cel(8, () => { ret("#fdfdfb", 0, 0, 256, 256); for (let i = 0; i < 4; i++) { const x = i * 64 + 32, c = CORES[i * 3 % 12]; k.fillStyle = "#d9c9b8"; k.beginPath(); k.arc(x, 40, 11, 0, 7); k.fill(); ret(c, x - 17, 56, 34, 76); ret(CORES[(i * 5 + 2) % 12], x - 15, 132, 13, 92); ret(CORES[(i * 5 + 2) % 12], x + 2, 132, 13, 92); ret("#d9c9b8", x - 24, 60, 7, 66); ret("#d9c9b8", x + 17, 60, 7, 66); } ret("#cfcac0", 0, 226, 256, 30); });      // manequins
    cel(9, () => { [["#7a1f2b", "#e9c27a", "BOURBON", "LIQUIDA"], ["#10243f", "#7fd0e8", "ESTREIA", "CINEMA"], ["#1d4d33", "#ffd257", "SABORES", "3 ANDARES"]].forEach(([f, c, t1, t2], i) => { const x = i * 85, a = k.createLinearGradient(x, 0, x, 256); a.addColorStop(0, f); a.addColorStop(1, "#0d0d10"); k.fillStyle = a; k.fillRect(x + 4, 4, 77, 248); k.fillStyle = c; for (let j = 0; j < 5; j++) { k.globalAlpha = .25 + j * .12; k.beginPath(); k.moveTo(x + 10 + j * 5, 170 - j * 12); k.quadraticCurveTo(x + 42, 40 + j * 16, x + 75 - j * 5, 170 - j * 12); k.fill(); } k.globalAlpha = 1; k.textAlign = "center"; k.fillStyle = "#fff"; k.font = "800 14px 'Segoe UI', Arial"; k.fillText(t1, x + 42, 205, 70); k.fillStyle = c; k.font = "700 11px 'Segoe UI', Arial"; k.fillText(t2, x + 42, 222, 70); }); });      // cartazes de cinema
    cel(10, () => { ret("#17181b", 0, 0, 256, 256); for (let i = 0; i < 6; i++) { const x = 8 + i % 3 * 82, y = 14 + (i / 3 | 0) * 120; ret("#050607", x, y, 74, 52); const a = k.createLinearGradient(x, y, x + 74, y + 52); a.addColorStop(0, ["#2a6fdb", "#e2574c", "#2fae7a", "#9a5bd0", "#f0b030", "#38b6d8"][i]); a.addColorStop(1, "#dfe8f0"); k.fillStyle = a; k.fillRect(x + 3, y + 3, 68, 46); ret("#6b7075", x, y + 62, 74, 34); } });      // telas
    cel(11, () => { ret("#2a2030", 0, 0, 256, 256); for (let i = 0; i < 40; i++) { k.fillStyle = ["#ffe9a8", "#ffffff", "#f0c860"][i % 3]; k.beginPath(); k.arc(18 + i % 8 * 31, 26 + (i >> 3) * 50, 4.5, 0, 7); k.fill(); ret("#6b5a70", 4 + i % 8 * 31, 34 + (i >> 3) * 50, 28, 3); } });      // vitrine de joias
    cel(12, () => { ret("#a2a3a3", 0, 0, 256, 256); for (let i = 0; i < 500; i++) ret(sorte(i) < .5 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.08)", sorte(i, 1) * 256, sorte(i, 2) * 256, 4, 4); });      // concreto do estacionamento
    cel(13, () => { const a = k.createLinearGradient(0, 0, 256, 0); a.addColorStop(0, "#a7adb2"); a.addColorStop(.5, "#e6e9eb"); a.addColorStop(1, "#9aa0a5"); k.fillStyle = a; k.fillRect(0, 0, 256, 256); ret("#6d7276", 126, 0, 3, 256); });      // porta de elevador
    cel(14, () => { for (let i = 0; i < 256; i++) ret(["#d9d4c8", "#6e5a4a", "#b7ad9c", "#3a332d", "#efeae0"][sorte(i, 8) * 5 | 0], i % 16 * 16, (i >> 4) * 16, 15, 15); });      // pastilha
    cel(15, () => { ret("#39683a", 0, 0, 256, 256); for (let i = 0; i < 420; i++) ret(["#2c5530", "#4c8245", "#6ba05a", "#234626"][i % 4], sorte(i, 11) * 250, sorte(i, 12) * 250, 9, 5); });      // folhagem
    const nomes = [...new Map(LOJAS.filter(l => l.nome).map(l => [l.nome, l])).values()], [le, m] = nova(2048, 2048), mapa = new Map();
    nomes.slice(0, 120).forEach((l, i) => { const x = i % 4 * 512, y = (i >> 2) * 64; mapa.set(l.nome, i); m.fillStyle = l.fundo; m.fillRect(x, y, 512, 64); m.fillStyle = l.tinta; m.textAlign = "center"; m.textBaseline = "middle"; let f = 50; do { m.font = `800 ${f}px "Segoe UI", Arial, sans-serif`; f -= 2; } while (m.measureText(l.nome).width > 480); m.fillText(l.nome, x + 256, y + 34); });
    ["SAÍDA · AV. NAÇÕES UNIDAS", "SAÍDA · R. JOAQUIM NABUCO", "SAÍDA · AV. IMPERATRIZ LEOPOLDINA", "SAÍDA · R. CINCO DE ABRIL", "PRAÇA DE ALIMENTAÇÃO", "ESTACIONAMENTO", "SANITÁRIOS", "ELEVADOR · ESCADA"].forEach((t, j) => { const i = 120 + j, x = i % 4 * 512, y = (i >> 2) * 64; mapa.set(t, i); m.fillStyle = "#3c4043"; m.fillRect(x, y, 512, 64); m.fillStyle = "#fff"; m.textAlign = "center"; m.textBaseline = "middle"; m.font = '700 30px "Segoe UI", Arial, sans-serif'; m.fillText(t, x + 256, y + 34); });
    const rep = c => { const q = tex(c); q.wrapS = q.wrapT = T.RepeatWrapping ?? 1000; q.needsUpdate = true; return q; };
    return { piso: rep(p), teto: rep(t), sup: tex(s), nomes: tex(le), mapa };
  }

  /** Malha simples com cor por vértice (luz já embutida) e uma textura. */
  function malha() {
    const P = [], K = [], U = [], I = [];
    return {
      // polígono convexo virado para "fora" (em coordenadas locais X, Y, altura)
      face(p, fora, c, uv, luz) {
        const a = p[0], b = p[1], d = p[2], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], v = P.length / 3;
        const vira = n[0] * fora[0] + n[1] * fora[1] + n[2] * fora[2] > 0;      // o par (X, Y, altura) é canhoto no mundo
        p.forEach((q, i) => { const m = mundo(q[0], q[1]), l = luz ? luz[i] : 1; P.push(m[0], q[2], m[1]); K.push(c[0] * l, c[1] * l, c[2] * l); U.push(...uv[i]); });
        for (let i = 1; i < p.length - 1; i++) vira ? I.push(v, v + i, v + i + 1) : I.push(v, v + i + 1, v + i);
      },
      get vazio() { return !I.length; }, get tri() { return I.length / 3; },
      malha(T, m, ox, oz) {
        const g = new T.BufferGeometry(), f = new Float32Array(P); for (let i = 0; i < f.length; i += 3) { f[i] = P[i] - ox; f[i + 2] = P[i + 2] - oz; }
        g.setAttribute("position", new T.BufferAttribute(f, 3)); g.setAttribute("color", new T.BufferAttribute(new Uint8Array(K.map(q => Math.max(0, Math.min(255, q * 255)))), 3, true)); g.setAttribute("uv", new T.BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); g.computeBoundingSphere();
        const o = new T.Mesh(g, m); o.matrixAutoUpdate = false; return o;
      },
    };
  }
  const caixas = [];                 // colisão: [x0, y0, x1, y1 (segmento), meia-espessura, piso, altura]
  /** Um andar inteiro em quatro malhas: piso, teto, superfícies e letreiros, mais os vidros. */
  function andar(a) {
    const G = { piso: malha(), teto: malha(), sup: malha(), nomes: malha(), vidro: malha() }, y = PISO[a], topo = y + ALTO, A = PL.andares[a], vazio = a === 1 ? VAZIOS2 : a === 2 ? VAZIO3 : [], acima = a === 0 ? VAZIOS2 : a === 1 ? VAZIO3 : [];
    const col = (p, q, e = .1, h0 = 0, h1 = ALTO) => caixas.push([p[0], p[1], q[0], q[1], e, y + h0, y + h1]);
    const uvS = (n, u, v) => [(n % 4 + .012 + u * .976) / 4, 1 - ((n >> 2) + .988 - v * .976) / 4];
    /** Parede vertical p→q, visível de quem está do lado "n" (vetor X, Y), textura n4 repetida por ladrilho de passo m. */
    const parede = (p, q, n, h0, h1, c, n4 = 0, passo = 0, l0 = .66, l1 = .9) => {
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < .02) return; const k = passo ? Math.max(1, Math.round(L / passo)) : 1;
      for (let i = 0; i < k; i++) { const s = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], A0 = s(i / k), B0 = s((i + 1) / k); G.sup.face([[...A0, y + h0], [...B0, y + h0], [...B0, y + h1], [...A0, y + h1]], [n[0], n[1], 0], c, [uvS(n4, 0, 0), uvS(n4, 1, 0), uvS(n4, 1, 1), uvS(n4, 0, 1)], [l0, l0, l1, l1]); }
    };
    /** Caixa com base em (cx, cy), eixo d (unitário), largura w ao longo de d e profundidade e. */
    const caixa = (cx, cy, d, w, e, h0, h1, c, face = 0, topoCor = c, passo = 0) => {
      const n = [-d[1], d[0]], q = (i, j) => [cx + d[0] * i * w / 2 + n[0] * j * e / 2, cy + d[1] * i * w / 2 + n[1] * j * e / 2];
      parede(q(-1, 1), q(1, 1), n, h0, h1, c, face, passo, .8, .97); parede(q(-1, -1), q(1, -1), [-n[0], -n[1]], h0, h1, c, face, passo, .8, .97);
      parede(q(1, -1), q(1, 1), d, h0, h1, c.map(v => v * .88), 0, 0, .8, .95); parede(q(-1, -1), q(-1, 1), [-d[0], -d[1]], h0, h1, c.map(v => v * .88), 0, 0, .8, .95);
      G.sup.face([q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)].map(p => [...p, y + h1]), [0, 0, 1], topoCor, [uvS(0, .5, .5), uvS(0, .5, .5), uvS(0, .5, .5), uvS(0, .5, .5)]);
    };
    const chao = (p, h, c, m = G.piso, esc = 4.8, sobe = 1, luz) => m.face(p.map(q => [...q, y + h]), [0, 0, sobe], c, p.map(q => [q[0] / esc, q[1] / esc]), luz);
    const letras = (p, q, n, h0, h1, nome) => { const i = MAPA.get(nome); if (i === undefined) return; const inv = (q[0] - p[0]) * n[1] - (q[1] - p[1]) * n[0] < 0, [e, d] = inv ? [p, q] : [q, p], x = i % 4 / 4, v = 1 - ((i >> 2) + 1) / 32, U = [[x, v], [x + .25, v], [x + .25, v + 1 / 32], [x, v + 1 / 32]]; G.nomes.face([[...e, y + h0], [...d, y + h0], [...d, y + h1], [...e, y + h1]], [n[0], n[1], 0], [1, 1, 1], U); };

    // ---- piso e teto do andar: grade de 4,8 m recortada pelos vazios
    const X = [], Y = [], juntar = (l, a0, b0, extra) => { for (let v = a0; v < b0; v += 4.8) l.push(v); l.push(b0, ...extra); return [...new Set(l.map(v => +v.toFixed(3)))].sort((p, q) => p - q); };
    const lim = a === 2 ? [-14, .4, 170.6, 96] : [-14, 4, 168, 97], furos = [...vazio, ...acima];
    const xs = juntar(X, lim[0], lim[2], furos.flatMap(r => [r[0], r[2]])), ys = juntar(Y, lim[1], lim[3], furos.flatMap(r => [r[1], r[3]]));
    const claro = lin(0xffffff), escuro = lin(0xc9b79d), estac = [1, 1, 1];
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
      const r = [xs[i], ys[j], xs[i + 1], ys[j + 1]], c = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], q = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]]; if (r[2] - r[0] < .02 || r[3] - r[1] < .02) continue;
      if (![c, ...q.map(p => [p[0] * .9 + c[0] * .1, p[1] * .9 + c[1] * .1])].some(p => dentroPoli(FORA, ...p))) continue;
      const garagem = a === 2 && !nucleo(c[0], c[1]);
      if (!vazio.some(v => noRet(v, ...c))) garagem ? G.sup.face(q.map(p => [...p, y]), [0, 0, 1], estac, [uvS(12, 0, 0), uvS(12, 1, 0), uvS(12, 1, 1), uvS(12, 0, 1)]) : chao(q, 0, claro);
      if (!acima.some(v => noRet(v, ...c))) garagem ? G.sup.face(q.map(p => [...p, y + ALTO]), [0, 0, -1], [1, 1, 1], [uvS(12, 0, 0), uvS(12, 1, 0), uvS(12, 1, 1), uvS(12, 0, 1)]) : chao(q, ALTO, claro, G.teto, 4.8, -1);
    }
    // bordas dos vazios: testeira da laje e guarda-corpo de vidro
    const guarda = (p, q, n) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < .1) return; G.vidro.face([[...p, y + .08], [...q, y + .08], [...q, y + 1.05], [...p, y + 1.05]], [n[0], n[1], 0], [1, 1, 1], [[0, 0], [1, 0], [1, 1], [0, 1]]); const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; caixa(m[0], m[1], d, L, .07, 1.05, 1.12, lin(0xb9bec2)); caixa(m[0], m[1], d, L, .12, 0, .08, lin(0x8d9296)); col(p, q, .07, -.2, 1.2); };
    for (const r of vazio) {
      const q = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]], sobe = RAMPAS.filter(s => s.de === a - 1 && noRet(r, ...(s.eixo ? [s.c, (s.a + s.b) / 2] : [(s.a + s.b) / 2, s.c])));
      q.forEach((p, i) => {
        const e = q[(i + 1) % 4], n = [[0, -1], [1, 0], [0, 1], [-1, 0]][i], s0 = sobe[0], frente = s0 && (s0.eixo ? (s0.b > s0.a ? 2 : 0) : 1) === i; parede(p, e, [-n[0], -n[1]], -.95, 0, lin(0xe9e6de));
        if (!frente) { guarda(p, e, n); return; }
        // lado por onde se sai da escada: abre só na largura dos lances
        const k = s0.eixo ? 0 : 1, ab = sobe.map(s => [s.c - s.w - .22, s.c + s.w + .22]).sort((u, v) => u[0] - v[0]), pt = v => k ? [p[0], v] : [v, p[1]]; let v0 = Math.min(p[k], e[k]); const v1 = Math.max(p[k], e[k]); for (const [u, w] of ab) { if (u - v0 > .12) guarda(pt(v0), pt(u), n); v0 = w; } if (v1 - v0 > .12) guarda(pt(v0), pt(v1), n);
        const s = s0, x0 = s.b, x1 = p[1 - k]; for (const z of sobe) { for (const g of [-1, 1]) { const w = z.c + g * (z.w + .2), u = z.eixo ? [[w, x0], [w, x1]] : [[x0, w], [x1, w]]; guarda(u[0], u[1], z.eixo ? [g, 0] : [0, g]); } const c = z.eixo ? [[z.c - z.w - .2, x0], [z.c + z.w + .2, x0], [z.c + z.w + .2, x1], [z.c - z.w - .2, x1]] : [[x0, z.c - z.w - .2], [x1, z.c - z.w - .2], [x1, z.c + z.w + .2], [x0, z.c + z.w + .2]]; G.sup.face(c.map(t => [...t, y + .004]), [0, 0, 1], lin(0xb5b9bc), c.map(() => uvS(0, .5, .5))); G.sup.face(c.map(t => [...t, y - .3]), [0, 0, -1], lin(0xb5b9bc), c.map(() => uvS(0, .5, .5))); }
      });
    }
    for (const r of acima) { const q = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]]; q.forEach((p, i) => parede(p, q[(i + 1) % 4], [[0, 1], [-1, 0], [0, -1], [1, 0]][i], ALTO, 5.5, lin(0xefede6))); }

    // ---- lojas
    const FA = 3.05;
    for (const l of LOJAS) if (l.a === a) {
      const giro = l.p.reduce((s, p, i) => { const q = l.p[(i + 1) % l.p.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1, ar = poli(l.p).map(e => ({ ...e, n: [e.n[0] * giro, e.n[1] * giro] })), par = lin(l.parede ?? 0xe6e2da);
      if (l.quiosque) { quiosque(l); continue; }
      const maior = l.f.reduce((m, i) => ar[i].l > (ar[m]?.l ?? 0) ? i : m, l.f[0]), fechada = l.tipo === "deposito" || l.tipo === "tapume";
      ar.forEach((e, i) => {
        const dn = [-e.n[0], -e.n[1]], pt = s => [e.a[0] + e.d[0] * s, e.a[1] + e.d[1] * s];
        if (!l.f.includes(i) || fechada) {
          const pr = PORTAS.find(p => { const m = [(p.a[0] + p.b[0]) / 2 - p.fora[0] * p.fundo, (p.a[1] + p.b[1]) / 2 - p.fora[1] * p.fundo], s = (m[0] - e.a[0]) * e.d[0] + (m[1] - e.a[1]) * e.d[1], d = (m[0] - e.a[0]) * e.n[0] + (m[1] - e.a[1]) * e.n[1]; return a === 0 && s > 1.5 && s < e.l - 1.5 && Math.abs(d) < 2.2 && e.n[0] * p.fora[0] + e.n[1] * p.fora[1] > .8 && l.ancora && (e.passa = s); });
          const px = { moda: 1, calcado: 2, esporte: 2, farmacia: 3, mercado: 3, livro: 3, casa: 3, tec: 10, joia: 11, comida: 14, doce: 5, beleza: 3 }[l.tipo], tramo = (u, v) => { parede(pt(u), pt(v), dn, 0, ALTO, par, 0, 0, .7, .96); if (px && v - u > 2.4 && !fechada) { const p = pt(u + .35), q = pt(v - .35), o = .03, k = r => [r[0] + dn[0] * o, r[1] + dn[1] * o]; parede(k(p), k(q), dn, .15, l.tipo === "comida" ? 2.9 : 2.5, lin(0xffffff), px, 2.7, .86, 1); } if (!fechada || l.f.includes(i)) parede(pt(u), pt(v), e.n, 0, ALTO, fechada ? lin(0xe9e6de) : lin(0xdedad1), 0, 0, .8, 1); col(pt(u), pt(v), .08); };
          if (pr) { const m = e.passa, h = 2.3; tramo(0, m - h); tramo(m + h, e.l); parede(pt(m - h), pt(m + h), dn, 2.9, ALTO, par); parede(pt(m - h), pt(m + h), e.n, 2.9, ALTO, par); letras(pt(m - 2.2), pt(m + 2.2), dn, 3.1, 3.65, "SAÍDA · " + { "Rua Joaquim Nabuco": "R. JOAQUIM NABUCO", "Rua Cinco de Abril": "R. CINCO DE ABRIL" }[pr.nome]); pr.sala = [pt(m - h), pt(m + h)]; }
          else tramo(0, e.l);
          return;
        }
        // frente da loja: vão de entrada na aresta maior, vidro no resto, testeira com letreiro
        const praca = l.tipo === "comida" || l.tipo === "cinema", abre = i === maior ? Math.min(praca ? e.l - .3 : e.l * .5, l.ancora ? 9 : 2.8) : 0, v0 = e.l / 2 - abre / 2, v1 = v0 + abre, r = q => [q[0] + e.n[0] * .06, q[1] + e.n[1] * .06];
        parede(r(pt(0)), r(pt(e.l)), e.n, FA, ALTO, lin(0xf0ede6), 0, 0, .95, 1); parede(pt(0), pt(e.l), dn, FA, ALTO, par); G.sup.face([pt(0), pt(e.l), r(pt(e.l)), r(pt(0))].map(q => [...q, y + FA]), [0, 0, -1], lin(0xd6d2c8), [0, 1, 2, 3].map(() => uvS(0, .5, .5)));
        const w = Math.min(e.l * .82, l.ancora ? 10 : 5.2), hl = Math.min(1.05, w / 8 * 1.25); if (l.nome && (i === maior || e.l > 6 && l.ancora)) { const m = e.l / 2, k = q => [q[0] + e.n[0] * .1, q[1] + e.n[1] * .1]; const faixa = lin(parseInt((l.fundo.length === 4 ? l.fundo.replace(/#(.)(.)(.)/, "$1$1$2$2$3$3") : l.fundo.slice(1)), 16)); parede(k(pt(.05)), k(pt(e.l - .05)), e.n, FA + .12, FA + .32 + hl, faixa, 0, 0, 1, 1); const z = q => [q[0] + e.n[0] * .115, q[1] + e.n[1] * .115]; letras(z(pt(m - w / 2)), z(pt(m + w / 2)), e.n, FA + .2, FA + .24 + hl, l.nome); }
        if (e.l > 1.2) { const z = (s, k) => { const q = pt(s); return [q[0] + e.n[0] * k, q[1] + e.n[1] * k]; }, qd = (k0, k1) => [z(0, k0), z(e.l, k0), z(e.l, k1), z(0, k1)]; chao(qd(.02, .85), .008, lin(0x8d7355)); chao(qd(.85, .95), .008, lin(0x4a3c30)); G.sup.face(qd(.06, .5).map(q => [...q, y + ALTO - .02]), [0, 0, -1], [1, .9, .7], [0, 1, 2, 3].map(() => uvS(0, .5, .5))); G.sup.face(qd(.5, .56).map((q, i) => [...(i < 2 ? q : qd(.5, .56)[3 - i]), y + ALTO - (i < 2 ? 0 : .22)]), [e.n[0], e.n[1], 0], lin(0xd8d2c4), [0, 1, 2, 3].map(() => uvS(0, .5, .5))); }
        for (const [u, v] of abre ? [[0, v0], [v1, e.l]] : [[0, e.l]]) if (v - u > .15) {
          G.vidro.face([[...pt(u), y + .1], [...pt(v), y + .1], [...pt(v), y + FA], [...pt(u), y + FA]], [e.n[0], e.n[1], 0], [1, 1, 1], [[0, 0], [1, 0], [1, 1], [0, 1]]); const m = pt((u + v) / 2); caixa(m[0], m[1], e.d, v - u, .1, 0, .12, lin(0x5b5f63)); for (const s of [u, v]) { const c = pt(s); caixa(c[0], c[1], e.d, .07, .12, 0, FA, lin(0x6d7276)); } col(pt(u), pt(v), .08);
          if (!praca && v - u > 1.3 && ["moda", "calcado", "esporte", "joia", "beleza"].includes(l.tipo)) { const c = [m[0] - e.n[0] * .7, m[1] - e.n[1] * .7], cel = l.tipo === "joia" ? 11 : l.tipo === "calcado" ? 2 : 8; caixa(c[0], c[1], e.d, Math.min(v - u - .5, 4), .5, 0, .35, lin(0xf2efe8)); const h = Math.min(v - u - .6, 3.6) / 2, z = [m[0] - e.n[0] * .75, m[1] - e.n[1] * .75]; for (const s of [1, -1]) parede([z[0] - e.d[0] * h, z[1] - e.d[1] * h], [z[0] + e.d[0] * h, z[1] + e.d[1] * h], [e.n[0] * s, e.n[1] * s], .35, 2.35, lin(0xffffff), cel, 1.9, 1, 1); }
        }
        if (abre && praca) { const c = pt(e.l / 2), z = [c[0] - e.n[0] * .7, c[1] - e.n[1] * .7]; if (l.tipo === "comida") { caixa(z[0], z[1], e.d, abre, .7, 0, 1.08, lin(l.parede), 0, lin(0xd9d4ca)); col([z[0] - e.d[0] * abre / 2, z[1] - e.d[1] * abre / 2], [z[0] + e.d[0] * abre / 2, z[1] + e.d[1] * abre / 2], .36, 0, 1.2); const t = [c[0] - e.n[0] * 2.6, c[1] - e.n[1] * 2.6], h = abre / 2 - .1; if (l.area > 25) parede([t[0] - e.d[0] * h, t[1] - e.d[1] * h], [t[0] + e.d[0] * h, t[1] + e.d[1] * h], e.n, 2.05, 3.0, lin(0xffffff), 4, 2.2, 1, 1); BALCOES.push([a, z[0] - e.n[0] * .9, z[1] - e.n[1] * .9, e.n]); } }
      });
      if (fechada) continue;
      if (!l.ancora && ["moda", "casa", "livro", "doce", "calcado"].includes(l.tipo)) { const m = l.tipo === "moda" && l.ancora ? 0xf0ece4 : 0xcaa57c; for (const t of orelhas(l.p)) G.sup.face(t.map(i => [...l.p[i], y + .012]), [0, 0, 1], lin(m), t.map(() => uvS(0, .5, .5))); }
      // mobília no meio da loja
      const bx = [Math.min(...l.p.map(p => p[0])), Math.max(...l.p.map(p => p[0]))], by = [Math.min(...l.p.map(p => p[1])), Math.max(...l.p.map(p => p[1]))], F = ar[maior], pa = l.ancora ? [5.2, 3.4] : [3.1, 2.5];
      if (l.tipo === "cinema") { cinema(l, F); continue; } if (l.tipo === "comida") continue;
      for (let x = bx[0] + pa[0] * .75; x < bx[1] - 1; x += pa[0]) for (let z = by[0] + pa[1] * .75; z < by[1] - 1; z += pa[1]) {
        const longe = ar.every(e => { const s = (x - e.a[0]) * e.d[0] + (z - e.a[1]) * e.d[1], d = Math.abs((x - e.a[0]) * e.n[0] + (z - e.a[1]) * e.n[1]); return s < -1.7 || s > e.l + 1.7 || d > 1.7; }); if (!longe || !dentroPoli(l.p, x, z)) continue;
        const cp = [(F.a[0] + F.b[0]) / 2, (F.a[1] + F.b[1]) / 2]; if (Math.hypot(x - cp[0], z - cp[1]) < 3) continue; if (PORTAS.some(p => p.sala && Math.abs((x - (p.sala[0][0] + p.sala[1][0]) / 2) * p.fora[1] - (z - (p.sala[0][1] + p.sala[1][1]) / 2) * p.fora[0]) < 2.8)) continue;
        const r = sorte(x * 3.1 + a, z * 1.7), t = l.tipo; let d = r < .5 ? [1, 0] : [0, 1], w = 1.9, e = .7, h = 1.35;
        if (t === "moda") r < .62 ? caixa(x, z, d, w, .55, .28, 1.45, lin(0xffffff), 1, lin(0xb9b3a8), 1.9) : (caixa(x, z, d, 1.5, .85, 0, .78, lin(0xb98a5c), 5), caixa(x, z, d, 1.2, .6, .78, .92, lin([0x33485f, 0xa8433f, 0xd8cdb8, 0x5d6b4a][r * 40 & 3])), h = .95);
        else if (t === "mercado" || t === "farmacia" || t === "livro" || t === "casa" || t === "beleza") { w = l.ancora ? 3.6 : 1.9; caixa(x, z, d = [1, 0], w, .8, 0, 1.6, lin(0xffffff), 3, lin(0xdadada), 1.9); h = 1.6; }
        else if (t === "calcado" || t === "esporte") r < .7 ? caixa(x, z, d, 1.7, .6, 0, 1.25, lin(0xffffff), 2, lin(0xd8d0c2), 1.7) : (caixa(x, z, d, 1.6, .55, 0, .45, lin(0x5a4a42)), h = .5);
        else if (t === "tec") { caixa(x, z, d, 1.7, .8, 0, .92, lin(0xf0f2f4), 0, lin(0xffffff)); caixa(x, z, d, 1.2, .05, .95, 1.35, lin(0xffffff), 10); }
        else if (t === "joia") { caixa(x, z, d, 1.7, .6, 0, 1.02, lin(0xffffff), 11, lin(0xe8dcc4)); h = 1.05; }
        else if (t === "jogos") { caixa(x, z, d, .9, .8, 0, 1.85, lin(0xffffff), 10, lin(0x3a1d6e)); h = 1.9; w = .9; }
        else if (t === "banco") { caixa(x, z, [1, 0], .8, .7, 0, 1.6, lin(0xffffff), 10, lin(0xc9ced2)); h = 1.6; w = .8; }
        else if (t === "doce") { caixa(x, z, d, .8, .8, .7, .76, lin(0x7a4b2a)); caixa(x, z, d, .1, .1, 0, .7, lin(0x333333)); w = .8; h = .8; }
        col([x - d[0] * w / 2, z - d[1] * w / 2], [x + d[0] * w / 2, z + d[1] * w / 2], e / 2, 0, h);
      }
      // caixa registradora ao lado da entrada
      if (l.area > 26 && l.tipo !== "jogos") { const c = [(F.a[0] + F.b[0]) / 2 - F.n[0] * (l.ancora ? 5 : 3.2) + F.d[0] * Math.min(F.l / 2 - .9, l.ancora ? 8 : 2.2), (F.a[1] + F.b[1]) / 2 - F.n[1] * (l.ancora ? 5 : 3.2) + F.d[1] * Math.min(F.l / 2 - .9, l.ancora ? 8 : 2.2)]; if (dentroPoli(l.p, ...c)) { caixa(c[0], c[1], F.d, 1.5, .6, 0, 1.04, lin(0xd9d2c6), 5, lin(0xf4f1ea)); caixa(c[0], c[1], F.d, .4, .1, 1.04, 1.4, lin(0x222222)); col([c[0] - F.d[0] * .75, c[1] - F.d[1] * .75], [c[0] + F.d[0] * .75, c[1] + F.d[1] * .75], .3, 0, 1.2); BALCOES.push([a, c[0] - F.n[0] * .8, c[1] - F.n[1] * .8, F.n]); } }
    }
    function quiosque(l) { const c = l.p.reduce((s, p) => [s[0] + p[0] / l.p.length, s[1] + p[1] / l.p.length], [0, 0]); caixa(c[0], c[1], [1, 0], 2.4, 1.5, 0, 1.08, lin(0x8a5a34), 5, lin(0xf0ece2)); caixa(c[0], c[1], [1, 0], 2.5, 1.6, 2.5, 2.75, lin(0x7a1f2b)); for (const s of [-1, 1]) caixa(c[0] + s * 1.1, c[1], [1, 0], .08, .08, 1.08, 2.5, lin(0x9aa0a5)); col([c[0] - 1.2, c[1]], [c[0] + 1.2, c[1]], .75, 0, 1.3); }
    function cinema(l, F) {
      const c = [(F.a[0] + F.b[0]) / 2, (F.a[1] + F.b[1]) / 2], at = (s, r) => [c[0] + F.d[0] * s - F.n[0] * r, c[1] + F.d[1] * s - F.n[1] * r];
      const p = at(-6, 9), q = at(6, 9); parede(p, q, F.n, 0, ALTO, lin(0x4a1018)); parede(at(-5.4, 8.9), at(5.4, 8.9), F.n, .7, 3, lin(0xffffff), 9, 3.6, 1, 1); col(p, q, .15);
      const b = at(0, 6.4); caixa(b[0], b[1], F.d, 6, .8, 0, 1.12, lin(0x8f1220), 0, lin(0xf0c860)); caixa(b[0], b[1], F.d, 5.4, .1, 2.4, 3.1, lin(0xffffff), 4, lin(0x222222), 1.8); col(at(-3, 6.4), at(3, 6.4), .4, 0, 1.3); BALCOES.push([a, ...at(0, 7.3), F.n]);
    }

    // ---- praça de alimentação: mesas e cadeiras
    if (a === 1) for (let x = 11.5; x < 27; x += 3) for (let z = 12; z < 60; z += 2.9) {
      if (!noCorredor(1, x, z) || !noCorredor(1, x - 1.4, z) || !noCorredor(1, x + 1.4, z) || x > 20 && z > 36 && z < 47 && 0) continue; if (z > 17.6 && z < 20.4) continue;
      caixa(x, z, [1, 0], 1.15, .75, .7, .75, lin(0xe9dcc6)); caixa(x, z, [1, 0], .12, .12, 0, .7, lin(0x3a3d40)); for (const s of [-1, 1]) { caixa(x, z + s * .72, [1, 0], .42, .4, .42, .47, lin(s > 0 ? 0xb5472a : 0x3f6f5a)); caixa(x, z + s * .92, [1, 0], .42, .05, .47, .9, lin(s > 0 ? 0xb5472a : 0x3f6f5a)); caixa(x, z + s * .72, [1, 0], .05, .05, 0, .42, lin(0x777777)); } col([x - .55, z], [x + .55, z], .4, 0, .9); MESAS.push([x, z]);
    }
    // ---- praça central do térreo: canteiros, bancos e jardim sob as escadas
    const vaso = (x, z, e = 1) => { caixa(x, z, [1, 0], 1.1 * e, 1.1 * e, 0, .55, lin(0x6b4a34)); for (let i = 0; i < 9; i++) { const g = i * 2.4, r = .35 + sorte(i, x) * .4, h = 1 + sorte(i, z) * .9, X0 = x + Math.cos(g) * r * e, Y0 = z + Math.sin(g) * r * e, d = [Math.cos(g + 1.5), Math.sin(g + 1.5)]; for (const s of [1, -1]) G.sup.face([[x, z, y + .5], [X0 + d[0] * .22, Y0 + d[1] * .22, y + .55 + h * .6 * e], [X0 * 1.0 + Math.cos(g) * .25, Y0 + Math.sin(g) * .25, y + .5 + h * e], [X0 - d[0] * .22, Y0 - d[1] * .22, y + .55 + h * .6 * e]], [Math.cos(g) * s * .3, Math.sin(g) * s * .3, s], lin(0xffffff), [uvS(15, 0, 0), uvS(15, 1, .4), uvS(15, 1, 1), uvS(15, 0, .4)]); } col([x - .5 * e, z], [x + .5 * e, z], .5 * e, 0, 1); };
    const banco = (x, z, d) => { caixa(x, z, d, 2.1, .55, .38, .47, lin(0xffffff), 5, lin(0xa8764a)); for (const s of [-.8, .8]) caixa(x + d[0] * s, z + d[1] * s, d, .1, .5, 0, .38, lin(0x55595d)); col([x - d[0], z - d[1]], [x + d[0], z + d[1]], .28, 0, .6); };
    if (a === 0) { for (const [x, z] of [[72.5, 25], [72.5, 43], [75, 34]]) vaso(x, z, 1.3); banco(72.4, 30, [0, 1]); banco(72.4, 38, [0, 1]); vaso(108, 21, 1.2); vaso(108, 49.8, 1.2); vaso(66, 9, .9); vaso(74, 9, .9); for (const [x, z] of [[37.5, 18.4], [128, 18.2], [92, 49.5], [45, 18.2]]) banco(x, z, [1, 0]); }
    if (a === 1) { for (const [x, z] of [[72, 33], [58.5, 32], [90, 21], [90, 50], [34.5, 47.5]]) vaso(x, z); banco(72, 38, [0, 1]); banco(92, 21, [1, 0]); }
    if (a === 2) { for (const [x, z] of [[63, 58], [64, 46], [84, 65]]) vaso(x, z); }
    // totens publicitários
    for (const [n, x, z] of [[0, 70, 14], [0, 60.4, 50], [1, 60.6, 45.4], [1, 98, 20.4], [2, 72.2, 47]]) if (n === a) { caixa(x, z, [1, 0], .9, .3, 0, 2.3, lin(0xffffff), 9, lin(0x8d9296)); col([x - .45, z], [x + .45, z], .16, 0, 2.3); }

    // ---- torre do elevador e da escada de serviço (nas três plantas, no mesmo lugar)
    { const x0 = 40.3, x1 = 49.4, z0 = 55.4, e = ELEV, c = lin(0xc9cdd0); parede([x0, z0], [x1, z0], [0, -1], 0, ALTO, c); parede([x0, 48.2], [x0, z0], [1, 0], 0, ALTO, c); parede([x1, 50.6], [x1, z0], [-1, 0], 0, ALTO, c); parede([x1, 50.6], [x1, z0], [1, 0], 0, ALTO, c);
      const zf = e.y - e.d - .12, la = e.x - e.w - .15, lb = e.x + e.w + .15; parede([la, zf], [e.x - .95, zf], [0, -1], 0, ALTO, c); parede([e.x + .95, zf], [lb, zf], [0, -1], 0, ALTO, c); parede([e.x - .95, zf], [e.x + .95, zf], [0, -1], 2.35, ALTO, c); for (const q of [la, lb]) for (const s of [1, -1]) parede([q, zf], [q, z0], [s, 0], 0, ALTO, c); col([la, zf], [e.x - .95, zf], .08); col([e.x + .95, zf], [lb, zf], .08); col([la, zf], [la, z0], .08); col([lb, zf], [lb, z0], .08); col([x0, z0], [x1, z0], .1);
      parede([42, z0 - .04], [44, z0 - .04], [0, -1], 0, 2.2, lin(0xa8382c)); letras([42, zf - .05], [49.2, zf - .05], [0, -1], 2.75, 3.4, "ELEVADOR · ESCADA"); }
    // ---- fechamento do corredor onde a planta não tem loja: parede no contorno do corredor
    const cc = []; for (let j = 0; j < A.corredor.length; j += 2) cc.push([A.corredor[j], A.corredor[j + 1]]);
    const gc = cc.reduce((s, p, i) => { const q = cc[(i + 1) % cc.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1;
    for (const e of poli(cc)) { const k = Math.max(1, Math.ceil(e.l / 1.2)), dn = [-e.n[0] * gc, -e.n[1] * gc]; let ini = -1; const pt = s => [e.a[0] + e.d[0] * s, e.a[1] + e.d[1] * s], fim = s1 => { if (ini < 0) return; const p = pt(ini), q = pt(s1); ini = -1; if (Math.hypot(p[0] - q[0], p[1] - q[1]) < .3) return; parede(p, q, dn, 0, ALTO, lin(0xe9e5dc)); parede(p, q, [-dn[0], -dn[1]], 0, ALTO, lin(0xc9c7c2)); col(p, q, .08); };
      for (let i = 0; i < k; i++) { const m = pt((i + .5) * e.l / k), livre = LOJAS.some(l => l.a === a && l.p.some((p, j) => { const q = l.p[(j + 1) % l.p.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), t = Math.max(0, Math.min(1, ((m[0] - p[0]) * (q[0] - p[0]) + (m[1] - p[1]) * (q[1] - p[1])) / (L * L))); return Math.hypot(p[0] + (q[0] - p[0]) * t - m[0], p[1] + (q[1] - p[1]) * t - m[1]) < .75; })) || passagem(a, ...m); if (livre) fim(i * e.l / k); else if (ini < 0) ini = i * e.l / k; }
      fim(e.l); }

    if (a === 0) entradas(); if (a === 1) sinais([[58, 18.6, "PRAÇA DE ALIMENTAÇÃO", [1, 0]], [36, 48.6, "SANITÁRIOS", [1, 0]]]); if (a === 2) estacionamento();
    if (a === 0) sinais([[70, 20.2, "SAÍDA · AV. NAÇÕES UNIDAS", [0, 1]], [82.6, 50.6, "SAÍDA · AV. IMPERATRIZ LEOPOLDINA", [0, -1]], [60, 48, "ELEVADOR · ESCADA", [1, 0]]]);
    function sinais(l) { for (const [x, z, t, n] of l) { const d = [-n[1], n[0]], w = 2.6; for (const s of [1, -1]) letras([x - d[0] * w + n[0] * s * .04, z - d[1] * w + n[1] * s * .04], [x + d[0] * w + n[0] * s * .04, z + d[1] * w + n[1] * s * .04], [n[0] * s, n[1] * s], 3.2, 3.85, t); for (const s of [-2, 2]) caixa(x + d[0] * s, z + d[1] * s, d, .04, .04, 3.85, ALTO, lin(0x9aa0a5)); } }
    /** Vestíbulos: do contorno do prédio até o corredor ou a loja-âncora. */
    function entradas() {
      for (const p of PORTAS) {
        const w = [p.b[0] - p.a[0], p.b[1] - p.a[1]], L = Math.hypot(...w), d = [w[0] / L, w[1] / L], n = p.fora, q = (s, r) => [p.a[0] + d[0] * s - n[0] * r, p.a[1] + d[1] * s - n[1] * r], c = lin(0xe6e1d6), F = p.fundo;
        for (const [s, g] of [[0, 1], [L, -1]]) { parede(q(s, -.05), q(s, F), [d[0] * g, d[1] * g], -.3, 3.4, c); col(q(s, .1), q(s, F), .12, -2); }
        if (p.sala) for (const [s, k] of [[0, 0], [L, 1]]) { const z = [...p.sala].sort((a2, b2) => (a2[0] - b2[0]) * d[0] + (a2[1] - b2[1]) * d[1])[k]; parede(q(s, F), z, [-n[0] * -1, -n[1] * -1], 0, 3.4, c); col(q(s, F), z, .1); }
        G.piso.face([q(0, -.1), q(L, -.1), q(L, F + 1), q(0, F + 1)].map(v => [...v, y + .006]), [0, 0, 1], escuro, [[0, 0], [L / 4.8, 0], [L / 4.8, F / 4.8], [0, F / 4.8]]); chao([q(0, -.1), q(L, -.1), q(L, F + 1), q(0, F + 1)], 3.38, claro, G.teto, 4.8, -1);
        const cp = [q(L * .28, 1.2), q(L * .72, 1.2)]; for (const v of cp) G.sup.face([[-.9, -.6], [.9, -.6], [.9, .6], [-.9, .6]].map(([s, r]) => [v[0] + d[0] * s + n[0] * r, v[1] + d[1] * s + n[1] * r, y + .012]), [0, 0, 1], lin(0x33363a), [0, 1, 2, 3].map(() => uvS(0, .5, .5)));
        // vidros laterais fixos; o vão do meio fica livre (portas automáticas em quadro())
        const vao = Math.min(L - .4, 4.4), m0 = (L - vao) / 2; p.vao = [q(m0, .7), q(L - m0, .7)]; for (const [u, v] of [[0, m0], [L - m0, L]]) if (v - u > .3) { G.vidro.face([[...q(u, .7), y], [...q(v, .7), y], [...q(v, .7), y + p.h], [...q(u, .7), y + p.h]], [n[0], n[1], 0], [1, 1, 1], [[0, 0], [1, 0], [1, 1], [0, 1]]); col(q(u, .7), q(v, .7), .08); for (const s of [u, v]) { const e = q(s, .7); caixa(e[0], e[1], d, .1, .14, 0, p.h, lin(0x4a4e52)); } }
        { const e = q(L / 2, .7); caixa(e[0], e[1], d, L, .16, 2.55, 2.75, lin(0x4a4e52)); parede(q(0, .7), q(L, .7), n, 2.75, 3.4, lin(0xdfe3e6)); parede(q(0, .7), q(L, .7), [-n[0], -n[1]], 2.75, 3.4, lin(0xdfe3e6)); }
      }
    }
    /** Estacionamento coberto do terceiro andar, em volta do miolo. */
    function estacionamento() {
      const cinza = lin(0xb9bbbd), am = lin(0xe8c22c), bc = lin(0xf2f2ee);
      for (const e of LADOS) { const g = 1, q = s => [e.a[0] + e.d[0] * s - e.n[0] * .6 * g, e.a[1] + e.d[1] * s - e.n[1] * .6 * g], k = Math.max(1, Math.round(e.l / 8)); for (let i = 0; i < k; i++) parede(q(i * e.l / k), q((i + 1) * e.l / k), [-e.n[0], -e.n[1]], .9, ALTO, lin(0xffffff), 7, 4, 1, 1); parede(q(0), q(e.l), [-e.n[0], -e.n[1]], 0, .9, cinza); col(q(0), q(e.l), .2); }
      const CV = [0x9aa3ab, 0x20242a, 0xd9dcdf, 0x7a1f24, 0x2b4f86, 0xf1f1ee, 0x4a5a4a]; let nc = 0;
      const vaga = (x, z, d) => { const n = [-d[1], d[0]], risco = s => G.sup.face([[s - .06, -2.4], [s + .06, -2.4], [s + .06, 2.4], [s - .06, 2.4]].map(([u, v]) => [x + d[0] * u + n[0] * v, z + d[1] * u + n[1] * v, y + .01]), [0, 0, 1], bc, [0, 1, 2, 3].map(() => uvS(0, .5, .5))); risco(-1.25); risco(1.25);
        if (sorte(x, z) < .5) { const c = lin(CV[sorte(z, x) * 7 | 0]); nc++; caixa(x, z, n, 4.1, 1.72, .28, .86, c); { // cabine com para-brisas inclinados
            const Q = (u, v, h) => [x + n[0] * u + d[0] * v, z + n[1] * u + d[1] * v, y + h], vd = lin(0x232c33), k = uvS(0, .5, .5), u4 = [k, k, k, k], B = [[-1.75, .86], [1.05, .86], [.35, 1.42], [-1.15, 1.42]];
            for (const s of [1, -1]) { G.sup.face(B.map(([u, h]) => Q(u, s * (h > 1 ? .66 : .84), h)), [d[0] * s, d[1] * s, .3], vd, u4); G.sup.face([Q(-1.5, s * .845, .84), Q(.95, s * .845, .84), Q(.95, s * .85, .87), Q(-1.5, s * .85, .87)], [d[0] * s, d[1] * s, 0], c, u4); }
            G.sup.face([Q(1.05, -.84, .86), Q(1.05, .84, .86), Q(.35, .66, 1.42), Q(.35, -.66, 1.42)], [n[0], n[1], 1], lin(0x33414b), u4); G.sup.face([Q(-1.75, -.84, .86), Q(-1.75, .84, .86), Q(-1.15, .66, 1.42), Q(-1.15, -.66, 1.42)], [-n[0], -n[1], 1], lin(0x2b363e), u4); G.sup.face([Q(.35, -.66, 1.42), Q(.35, .66, 1.42), Q(-1.15, .66, 1.42), Q(-1.15, -.66, 1.42)], [0, 0, 1], c, u4);
          } for (const [u, v] of [[-1.25, -.78], [1.25, -.78], [-1.25, .78], [1.25, .78]]) caixa(x + n[0] * u + d[0] * v, z + n[1] * u + d[1] * v, n, .62, .2, 0, .6, lin(0x141414)); for (const s of [1, -1]) caixa(x + n[0] * 2.05 * s, z + n[1] * 2.05 * s, d, 1.4, .04, .58, .7, lin(s > 0 ? 0xfff6dc : 0xa81818)); col([x - n[0] * 2, z - n[1] * 2], [x + n[0] * 2, z + n[1] * 2], .88, 0, 1.4); } };
      const pode = (x, z) => [[-1.4, -2.6], [1.4, -2.6], [-1.4, 2.6], [1.4, 2.6]].every(([u, v]) => dentroPoli(FORA, x + u, z + v) && !nucleo(x + u, z + v));
      for (const z of [4.4, 17, 22.2, 35, 40.2, 56.6]) for (let x = 2; x < 168; x += 2.55) if (pode(x, z)) vaga(x, z, [1, 0]); for (const z of [70, 88]) for (let x = -8; x < 21; x += 2.55) if (pode(x, z)) vaga(x, z, [1, 0]);
      for (let x = 6; x < 168; x += 10.2) for (const z of [11, 28.6, 46.4]) if (pode(x, z)) { caixa(x, z, [1, 0], .6, .6, 0, ALTO, cinza); for (const h of [.2, .6]) caixa(x, z, [1, 0], .62, .62, h, h + .2, am); col([x - .3, z], [x + .3, z], .3); caixa(x, z + 3, [1, 0], 1.3, .14, 3.9, 3.98, lin(0xffffff)); }
      // miolo: paredes do contorno onde a planta não tem loja, com as portas de vidro para a garagem
      letras([92.2, 47.2], [92.2, 51], [1, 0], 3, 3.7, "ESTACIONAMENTO"); letras([91.5, 47.2], [91.5, 51], [-1, 0], 3, 3.7, "ESTACIONAMENTO");
    }
    return G;
  }
  const BALCOES = [], MESAS = [];
  let MAPA = new Map();
  const CORR = PL.andares.map(A => { const c = []; for (let j = 0; j < A.corredor.length; j += 2) c.push([A.corredor[j], A.corredor[j + 1]]); return c; });
  const noCorredor = (a, x, y) => dentroPoli(CORR[a], x, y) && !LOJAS.some(l => l.a === a && dentroPoli(l.p, x, y));
  const NUC = LOJAS.filter(l => l.a === 2);
  const nucleo = (x, y) => dentroPoli(CORR[2], x, y) || NUC.some(l => dentroPoli(l.p, x, y));
  /** Trechos do contorno do corredor que ficam abertos: entradas e saídas para a garagem. */
  const passagem = (a, x, y) => a === 0 ? x > 62.5 && x < 77.8 && y < 5.5 || x > 80.8 && x < 85 && y > 52 : a === 2 ? x > 90 && y > 46.6 && y < 51.6 || x < 41 && y > 41.6 && y < 46.2 : false;

  /** Monta os três andares. Devolve { grupo, andares, degraus, … }; não mexe na física. */
  function montar(T, ox, oz) {
    const tex = c => { const t = new T.CanvasTexture(c); t.colorSpace = "srgb"; t.anisotropy = 8; return t; }, X = pintar(T, tex); MAPA = X.mapa;
    const basico = (map, o = {}) => new T.BasicMaterial({ map, vertexColors: true, ...o }), grupo = new T.Group(); grupo.name = "bourbon-dentro";
    const mat = { piso: basico(X.piso, { color: 0xb9b0a1 }), teto: basico(X.teto, { color: 0xd6d2c8 }), sup: basico(X.sup, { color: 0xe6e3dd }), nomes: basico(X.nomes), vidro: new T.BasicMaterial({ color: 0xcfe3ea, transparent: true, opacity: .13, depthWrite: false, side: T.DoubleSide ?? 2 }) };
    // piso polido: devolve a luz das luminárias do teto (grade de 4,8 m) por reflexão plana
    mat.piso.onBeforeCompile = p => {
      p.vertexShader = "varying vec3 vMu; varying vec2 vPl;\n" + p.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nvMu = (modelMatrix * vec4(transformed, 1.)).xyz; vPl = uv * 4.8;");
      p.fragmentShader = "varying vec3 vMu; varying vec2 vPl;\n" + p.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
        { vec3 d = vMu - cameraPosition; float a = max(-d.y, .05); vec2 e = vec2(${EX[0]}, ${EX[1]}), f = vec2(${EY[0]}, ${EY[1]}); vec2 r = vPl + vec2(dot(d.xz, e), dot(d.xz, f)) / a * 4.55;
          vec2 g = abs(fract(r / 4.8) - .5) * 4.8; float s = .45 + length(d) * .03, luz = (1. - smoothstep(.42, .42 + s, g.x)) * (1. - smoothstep(.42, .42 + s, g.y)), fr = .10 + .55 * pow(1. - a / length(d), 3.);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.66, .64, .60), fr * .5) + luz * fr * .8; }`);
    };
    caixas.length = BALCOES.length = MESAS.length = 0;
    let tri = 0; const andares = PISO.map((_, a) => { const g = new T.Group(), G = andar(a); for (const k of ["piso", "teto", "sup", "nomes", "vidro"]) if (!G[k].vazio) { const m = G[k].malha(T, mat[k], ox, oz); m.name = k; if (k === "vidro") m.renderOrder = 5; tri += G[k].tri; g.add(m); } grupo.add(g); return g; });
    // escadas: corpo, corrimãos e degraus (os rolantes andam)
    const fixo = malha(), deg = malha(), rolantes = [], cc = { y: 0 }; void cc;
    const uvS = (n, u, v) => [(n % 4 + .012 + u * .976) / 4, 1 - ((n >> 2) + .988 - v * .976) / 4], liso = uvS(0, .5, .5);
    for (const r of RAMPAS) {
      const y0 = PISO[r.de], y1 = PISO[r.de + 1], s = Math.sign(r.b - r.a), L = Math.abs(r.b - r.a), P = (t, w, h) => r.eixo ? [r.c + w, r.a + s * t, h] : [r.a + s * t, r.c + w, h], nv = (t, w) => r.eixo ? [w, s * t] : [s * t, w], H = t => y0 + (y1 - y0) * Math.max(0, Math.min(1, t / L)), pd = lin(r.rola ? 0xaeb4b9 : 0xd8d4ca);
      const lados = r.rola ? r.w + .2 : r.w + .08;
      for (const w of [-1, 1]) {
        const e = nv(0, w); for (const z of [1, -1]) { fixo.face([P(-.4, w * lados, y0), P(L + .4, w * lados, y1 - .45), P(L + .4, w * lados, y1 + .1), P(-.4, w * lados, y0 + .25)], [e[0] * z, e[1] * z, 0], pd, [liso, liso, liso, liso], [.8, .9, 1, .9]); }
        const c0 = P(-.4, w * lados, y0 + 1), c1 = P(L + .4, w * lados, y1 + 1.02), b = .06, cr = lin(r.rola ? 0x1c1d20 : 0x8d9296); for (const [q, f] of [[[0, b], [0, 0, 1]], [[0, -b], [0, 0, -1]]]) fixo.face([[...P(-.4, w * lados - .05, 0).slice(0, 2), c0[2] + q[1]], [...P(-.4, w * lados + .05, 0).slice(0, 2), c0[2] + q[1]], [...P(L + .4, w * lados + .05, 0).slice(0, 2), c1[2] + q[1]], [...P(L + .4, w * lados - .05, 0).slice(0, 2), c1[2] + q[1]]], f, cr, [liso, liso, liso, liso]);
        for (const z of [1, -1]) fixo.face([[...P(-.4, w * lados + z * .05, 0).slice(0, 2), c0[2] - b], [...P(L + .4, w * lados + z * .05, 0).slice(0, 2), c1[2] - b], [...P(L + .4, w * lados + z * .05, 0).slice(0, 2), c1[2] + b], [...P(-.4, w * lados + z * .05, 0).slice(0, 2), c0[2] + b]], [nv(0, z)[0], nv(0, z)[1], 0], cr, [liso, liso, liso, liso]);
      }
      fixo.face([P(-.2, -lados, y0 + .02), P(-.2, lados, y0 + .02), P(L + .4, lados, y1 - .45), P(L + .4, -lados, y1 - .45)], [0, 0, -1], pd, [liso, liso, liso, liso], [.7, .7, .85, .85]);
      const n = r.rola ? Math.round(L / .4) : 32, dl = L / n, dh = (y1 - y0) / n;
      if (!r.rola) for (let i = 0; i < n; i++) { const c = lin(0xcfc6b6), h = y0 + dh * (i + 1); fixo.face([P(i * dl, -r.w, h), P(i * dl, r.w, h), P((i + 1) * dl, r.w, h), P((i + 1) * dl, -r.w, h)], [0, 0, 1], c, [liso, liso, liso, liso]); const f = nv(-1, 0); fixo.face([P(i * dl, -r.w, h - dh), P(i * dl, r.w, h - dh), P(i * dl, r.w, h), P(i * dl, -r.w, h)], [f[0], f[1], 0], c, [liso, liso, liso, liso], [.6, .6, .8, .8]); }
      else rolantes.push({ r, n, dl, dh, y0, s });
      for (const w of [-1, 1]) if (!r.fora) { const a = P(0, w * lados, 0), b = P(L, w * lados, 0), k = 8; for (let i = 0; i < k; i++) { const u = i / k, v = (i + 1) / k, q = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; caixas.push([...q(u), ...q(v), .06, H(u * L) - 3.4 + (u > .55 ? 2.4 : 0), H(v * L) + 1.15]); } }
    }
    grupo.add(fixo.malha(T, mat.sup, ox, oz)); tri += fixo.tri;
    // degraus rolantes: uma malha instanciada
    const total = rolantes.reduce((s, q) => s + q.n, 0), box = new T.Box(1.04, .34, .4), sup = new T.BasicMaterial({ map: X.sup }), uv = box.attributes.uv; for (let i = 0; i < uv.count; i++) { const c = uvS(6, uv.getX(i), uv.getY(i)); uv.setXY(i, ...c); }
    const degraus = new T.InstancedMesh(box, sup, total); degraus.frustumCulled = false; grupo.add(degraus);
    const m4 = new T.Matrix4(), eu = new T.Euler(), qt = new T.Quaternion(), um = new T.Vector3(1, 1, 1), v3 = new T.Vector3();
    function girar(t) {
      let k = 0; for (const q of rolantes) { const f = ((t * VEL / q.dl * q.r.rola) % 1 + 1) % 1; qt.setFromEuler(eu.set(0, -Math.atan2(EX[1], EX[0]) + (q.r.eixo ? 0 : Math.PI / 2), 0)); for (let i = 0; i < q.n; i++) { const s = (i + f) * q.dl, p = q.r.eixo ? [q.r.c, q.r.a + q.s * s] : [q.r.a + q.s * s, q.r.c], m = mundo(p[0], p[1]), h = q.y0 + (i + f) * q.dh + .02; m4.compose(v3.set(m[0] - ox, h - .17, m[1] - oz), qt, um); degraus.setMatrixAt(k++, m4); } }
      degraus.instanceMatrix.needsUpdate = true;
    }
    girar(0);
    // cabine do elevador
    const cab = malha(), e = ELEV, inox = lin(0xc3c8cc); for (const [p, q, n] of [[[e.x - e.w, e.y - e.d], [e.x - e.w, e.y + e.d], [1, 0]], [[e.x + e.w, e.y - e.d], [e.x + e.w, e.y + e.d], [-1, 0]], [[e.x - e.w, e.y + e.d], [e.x + e.w, e.y + e.d], [0, -1]]]) cab.face([[...p, 0], [...q, 0], [...q, 2.5], [...p, 2.5]], [n[0], n[1], 0], inox, [uvS(13, 0, 0), uvS(13, 1, 0), uvS(13, 1, 1), uvS(13, 0, 1)], [.75, .75, 1, 1]);
    const ch = [[e.x - e.w, e.y - e.d], [e.x + e.w, e.y - e.d], [e.x + e.w, e.y + e.d], [e.x - e.w, e.y + e.d]]; cab.face(ch.map(q => [...q, .02]), [0, 0, 1], lin(0x8d8378), [liso, liso, liso, liso]); cab.face(ch.map(q => [...q, 2.5]), [0, 0, -1], lin(0xffffff), [liso, liso, liso, liso]);
    const cabine = cab.malha(T, mat.sup, ox, oz); cabine.position.y = PISO[0]; cabine.updateMatrix(); grupo.add(cabine);
    // portas: folhas do elevador nos três andares e folhas de vidro das quatro entradas
    const folhas = [], folha = (p, q, h, y, m, passo) => { const w = Math.hypot(q[0] - p[0], q[1] - p[1]), o = new T.Mesh(new T.Box(w, h, .05), m), c = mundo((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), a = mundo(...p), b = mundo(...q); o.position.set(c[0] - ox, y + h / 2, c[1] - oz); o.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); o.userData.base = o.position.clone(); o.userData.passo = [(b[0] - a[0]) * passo, (b[1] - a[1]) * passo]; grupo.add(o); return o; };
    const aco = new T.BasicMaterial({ color: 0xaab0b5 }), vd = new T.BasicMaterial({ color: 0x9fc0cc, transparent: true, opacity: .3, depthWrite: false }), zf = e.y - e.d - .16;
    const elev = PISO.map(y => [folha([e.x - .95, zf], [e.x, zf], 2.35, y, aco, -.94), folha([e.x, zf], [e.x + .95, zf], 2.35, y, aco, .94)]);
    for (const p of PORTAS) { const [a, b] = p.vao, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; folhas.push({ p, abre: 0, l: [folha(a, m, 2.5, PISO[0], vd, -.92), folha(m, b, 2.5, PISO[0], vd, .92)] }); }
    grupo.traverse(o => { o.updateMatrix(); }); tri += total * 12;
    return { grupo, andares, girar, cabine, elev, folhas, caixas: caixas.slice(), balcoes: BALCOES.slice(), mesas: MESAS.slice(), tri };
  }
  const VEL = .75;

  // ================================================================ no jogo
  const q = D.obras?.bourbon; tira("BOURBON SHOPPING"); tira("Bourbon Shopping");
  const segCaixa = (a, b, e, y0, y1) => { const p = mundo(...a), r = mundo(...b); return [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2, Math.hypot(r[0] - p[0], r[1] - p[1]) / 2, e, Math.atan2(r[1] - p[1], r[0] - p[0]), y0, y1]; };
  { // paredes externas, furadas nas quatro portas
    const cx = []; for (const l of LADOS) { const pt = PORTAS.find(p => Math.abs((p.a[0] - l.a[0]) * l.n[0] + (p.a[1] - l.a[1]) * l.n[1]) < .2 && (p.fora[0] * l.n[0] + p.fora[1] * l.n[1]) > .9), s = p => (p[0] - l.a[0]) * l.d[0] + (p[1] - l.a[1]) * l.d[1], z = v => [l.a[0] + l.d[0] * v - l.n[0] * .3, l.a[1] + l.d[1] * v - l.n[1] * .3]; const v = pt ? [s(pt.a), s(pt.b)].sort((a, b) => a - b) : null; for (const [a, b] of v ? [[0, v[0]], [v[1], l.l]] : [[0, l.l]]) cx.push(segCaixa(z(a), z(b), .3, -5, 41)); if (v) cx.push(segCaixa(z(v[0]), z(v[1]), .3, PISO[0] + 3.1, 41)); }
    for (const x of [58.5, 81.5]) cx.push(segCaixa([x - .4, -2], [x + .4, -2], .4, -5, 26)); for (let y = 3; y < 61; y += 7.2) if (Math.abs(y - 33) > 5.4) cx.push(segCaixa([171.6, y], [172.4, y], .4, -5, 26)); for (const [a, b] of [[4, 18], [24, 40], [92, 108], [116, 136], [146, 164]]) cx.push(segCaixa([a, -1.3], [b, -1.3], .6, -5, 22.7));
    if (q) novo("Bourbon Shopping", { ...q, c: mundo(70, 30) }, externo, 0, cx);
  }
  if (M.limpos) for (const [x, y] of [[-4, 20], [-4, 60], [10, 10], [30, -4], [55, -4], [85, -4], [110, -4], [140, -4], [165, -4], [175, 20], [175, 45], [140, 40], [83, 66]]) M.limpos.push([...mundo(x, y), 14]);

  const est = { pronto: false, erro: "", tri: 0, montarMs: 0, dentro: false, andar: -1, viagens: 0 };
  let d = null, B = null, OX = 0, tAnt = 0, dt = .016, relogio = 0, cab = { y: PISO[0], alvo: 0, abre: 1, em: 0 }, gente = [], fila = [], naRampa = null;
  const quina = () => { const p = d.player.pos; return dentroDe(p.x - OX, p.z); };
  /** O pacote do jogo não expõe a classe das malhas instanciadas: pega de uma que já está na cena. */
  const instanciada = () => { let c = null; d.scene.traverse(o => { if (!c && o.isInstancedMesh) c = o.constructor; }); return c; };
  function instalar() {
    const t0 = performance.now(), W = window.MTACidadeKit.world, g0 = new d.T3.Group(), T = { ...d.T3, Matrix4: g0.matrix.constructor, Quaternion: g0.quaternion.constructor, Euler: g0.rotation.constructor, CanvasTexture: W.texture(document.createElement("canvas")).constructor, InstancedMesh: instanciada() }; OX = window.MTAIlha.OX; const c = mundo(80, 40); B = montar(T, c[0], c[1]); B.grupo.position.set(c[0] + OX, 0, c[1]); B.grupo.updateMatrixWorld(true); d.scene.add(B.grupo); B.grupo.visible = false;
    for (const [x0, y0, x1, y1, e, h0, h1] of B.caixas) { const s = segCaixa([x0, y0], [x1, y1], e, h0, h1); d.col.addBox(s[0] + OX, s[1], Math.max(.05, s[2]), s[3], s[4], s[5], s[6], "parede"); }
    // um piso por andar, com os vazios das escadas; rampas à parte; degraus de cada entrada
    const ce = mundo(77, 48.5), em = (x, z) => dentroDe(x - OX, z);
    PISO.forEach((y, a) => d.addSurface({ name: "bourbon:" + (a + 1), cx: ce[0] + OX, cz: ce[1], ang: ANG, hl: 95, hw: 50, tol: .7, deck: true, h: (u, x, z) => { const [X, Y] = em(x, z); return dentroPoli(FORA, X, Y) && !(a === 1 ? VAZIOS2 : a === 2 ? VAZIO3 : []).some(r => noRet(r, X, Y)) && !(Math.abs(X - ELEV.x) < ELEV.w && Math.abs(Y - ELEV.y) < ELEV.d) ? y : -1e5; } }));
    for (const r of RAMPAS) { const s = Math.sign(r.b - r.a), L = Math.abs(r.b - r.a), m = (r.a + r.b) / 2, c2 = mundo(...(r.eixo ? [r.c, m] : [m, r.c])), y0 = PISO[r.de], y1 = PISO[r.de + 1]; d.addSurface({ name: "bourbon:escada", cx: c2[0] + OX, cz: c2[1], ang: r.eixo ? ANG + Math.PI / 2 : ANG, hl: L / 2 + 1.7, hw: r.w + .16, tol: .75, ramp: true, h: (u, x, z) => { const q2 = em(x, z), t = ((r.eixo ? q2[1] : q2[0]) - r.a) * s / L; return t > 1.17 ? -1e5 : y0 + (y1 - y0) * Math.max(0, Math.min(1, t)) + .02; } }); }
    { const c2 = mundo(ELEV.x, ELEV.y); d.addSurface({ name: "bourbon:elevador", cx: c2[0] + OX, cz: c2[1], ang: ANG, hl: ELEV.w, hw: ELEV.d + .15, tol: 1.1, deck: true, h: () => cab.y }); }
    for (const p of PORTAS) { const m = [(p.a[0] + p.b[0]) / 2 + p.fora[0] * 1.05, (p.a[1] + p.b[1]) / 2 + p.fora[1] * 1.05], c2 = mundo(...m), w = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]) / 2 + .6, g = mundo(...p.fora), ax = [g[0] - O[0], g[1] - O[1]]; d.addSurface({ name: "bourbon:degrau", cx: c2[0] + OX, cz: c2[1], ang: Math.atan2(ax[1], ax[0]), hl: 1.15, hw: w, tol: .9, ramp: true, h: u => PISO[0] - Math.max(0, u + .8) * .62 }); }
    // salas: a câmera do jogo passa a tratar o lugar como interior
    PISO.forEach((y, a) => d.INTERIORS.push({ bourbon: true, x: ce[0] + OX, z: ce[1], c: Math.cos(ANG), s: Math.sin(ANG), hx: 94, hz: 49, y0: y - .7, y1: y + 4.8, gf: y + ALTO, name: "Bourbon Shopping · " + (a + 1) + "º andar", big: true, camera(pos) { const [X, Y] = em(pos.x, pos.z); if (!dentroPoli(FORA, X, Y)) return null; const v = [VAZIOS2, VAZIO3][a]?.some(r => X > r[0] - 1.2 && X < r[2] + 1.2 && Y > r[1] - 1.8 && Y < r[3] + 1.8), r = !!naRampa || pos.y > y + .4; return { floor: r || v ? Math.max(PISO[0], Math.min(y, pos.y)) : y, ceiling: v || r ? y + ALTO + 5 : y + ALTO, stairs: r }; } }));
    // compila os quatro materiais antes de mostrar
    B.grupo.visible = true; try { d.renderer.compileAsync?.(B.grupo, d.camera, d.scene); } catch { /* compila no primeiro desenho */ } B.grupo.visible = false;
    fila = [...B.balcoes.filter((_, i) => i % 2 === 0).map(b => ({ t: "atende", a: b[0], x: b[1], y: b[2], n: b[3] })), ...B.mesas.filter((_, i) => i % 5 === 1).map((m, i) => ({ t: "senta", a: 1, x: m[0], y: m[1] + (i & 1 ? .72 : -.72), n: [0, i & 1 ? -1 : 1] })), ...ROTAS.flatMap((r, k) => [0, .2, .37, .55, .7, .87].map(f => ({ t: "anda", a: r.a, rota: k, s: f, v: .9 + sorte(k, f) * .5 })))];
    est.pronto = true; est.tri = B.tri; est.montarMs = Math.round(performance.now() - t0);
  }
  /** Voltas que as pessoas fazem pelos corredores: [andar, pontos]. */
  const ROTAS = [
    { a: 0, p: [[70, 12], [62.4, 18], [37.5, 17.4], [32.6, 26], [32.8, 42], [38, 45.6], [58, 47.2], [62.4, 40], [62, 24]] }, { a: 0, p: [[78.4, 20], [100, 19.8], [103.6, 24], [116, 24.2], [139, 20], [138.8, 48], [118, 50], [104, 45.6], [82, 48.4], [78.4, 40]] },
    { a: 1, p: [[59.6, 20], [40, 20], [24.6, 22], [24.4, 42], [36, 44.6], [57, 45.8], [59.5, 34]] }, { a: 1, p: [[72, 22], [98, 19.6], [116, 20.4], [134.6, 21], [135, 48], [116, 51], [98, 50.6], [73, 48], [72.4, 30]] }, { a: 1, p: [[64.6, 48], [64.4, 62], [64.2, 82], [72.4, 82], [72.6, 60]] }, { a: 2, p: [[46, 44], [62, 46], [64, 60], [73.4, 62], [73, 47], [86, 47.4], [73, 45]] },
  ];
  const naRota = (r, s) => { r.c ??= (() => { const l = [0]; r.p.forEach((p, i) => { const q2 = r.p[(i + 1) % r.p.length]; l.push(l[i] + Math.hypot(q2[0] - p[0], q2[1] - p[1])); }); return l; })(); const L = r.c[r.c.length - 1]; s = (s % L + L) % L; let i = 0; while (r.c[i + 1] < s) i++; const p = r.p[i], q2 = r.p[(i + 1) % r.p.length], t = (s - r.c[i]) / (r.c[i + 1] - r.c[i]); return [p[0] + (q2[0] - p[0]) * t, p[1] + (q2[1] - p[1]) * t, (q2[0] - p[0]), (q2[1] - p[1]), L]; };
  /** Gente perto de quem joga: cria aos poucos e recicla quem ficou longe. */
  function pessoas(X, Y, a) {
    const MAX = 22, dist = f => { const p = f.t === "anda" ? naRota(ROTAS[f.rota], f.s * naRota(ROTAS[f.rota], 0)[4]) : [f.x, f.y]; return f.a !== a ? 1e3 : Math.hypot(p[0] - X, p[1] - Y); };
    if (gente.length < MAX) { const livres = fila.filter(f => !f.usa && dist(f) < 34).sort((p, q2) => dist(p) - dist(q2))[0]; if (livres && relogio > (pessoas.prox ?? 0)) { pessoas.prox = relogio + .25; const k = gente.length + 1, g = window.MTACidadeKit?.world?.makePerson?.(7100 + k * 37, { prop: true, female: k % 2 === 0, shirt: [0x3f6f8f, 0xb5472a, 0xe8e2d6, 0x5d6b4a, 0x7a4e8a, 0x22303f, 0xd8b7b0][k % 7] }); if (g) { d.scene.add(g.root); gente.push({ g, f: livres }); livres.usa = true; } } }
    for (const p of gente) {
      if (!p.f || dist(p.f) > 44) { if (p.f) p.f.usa = false; p.f = fila.filter(f => !f.usa && dist(f) < 34).sort((u, v) => dist(u) - dist(v))[0] ?? null; if (p.f) p.f.usa = true; }
      p.g.root.visible = !!p.f; if (!p.f) continue; const f = p.f; let x = f.x, y = f.y, n = f.n;
      if (f.t === "anda") { const r = ROTAS[f.rota], L = naRota(r, 0)[4], perto = naRota(r, f.s * L), para = Math.hypot(perto[0] - X, perto[1] - Y) < .9; if (!para) f.s = (f.s + f.v * dt / L) % 1; const q2 = naRota(r, f.s * L); x = q2[0]; y = q2[1]; n = [q2[2], q2[3]]; const l = Math.hypot(...n), lado = (sorte(f.rota, f.v) - .5) * 1.2; x += -n[1] / l * lado; y += n[0] / l * lado; p.g.pose(dt, { mode: para ? "idle" : "walk", speed: para ? 0 : f.v }); } else p.g.pose(dt, { mode: f.t === "senta" ? "sit" : "idle", speed: 0 });
      const m = mundo(x, y), e = [EX[0] * n[0] + EY[0] * n[1], EX[1] * n[0] + EY[1] * n[1]], alvo = Math.atan2(e[0], e[1]), g0 = p.giro ?? alvo; p.giro = g0 + Math.atan2(Math.sin(alvo - g0), Math.cos(alvo - g0)) * Math.min(1, dt * 6); p.g.root.position.set(m[0] + OX, PISO[f.a] + (f.t === "senta" ? .02 : 0), m[1]); p.g.root.rotation.y = p.giro;
    }
  }
  function quadro() {
    const t = performance.now(); dt = Math.min(.05, (t - tAnt) / 1000); tAnt = t; relogio += dt;
    const p = d.player.pos, [X, Y] = dentroDe(p.x - OX, p.z), perto = X > -75 && X < 230 && Y > -60 && Y < 150; if (!perto) { if (B && B.grupo.visible) { B.grupo.visible = false; for (const g of gente) g.g.root.visible = false; } est.dentro = false; return; }
    if (!B) { if (d.state !== "play" || !instanciada()) return; try { instalar(); } catch (e) { est.erro = String(e.stack ?? e).slice(0, 500); B = { falhou: true }; } return; } if (B.falhou) return;
    const c = d.camera.position, [cx, cy] = dentroDe(c.x - OX, c.z), dentro = dentroPoli(FORA, X, Y) && p.y > 21.5 && p.y < 38, olho = dentroPoli(FORA, cx, cy) && c.y < 38.4, porta = Math.min(...PORTAS.map(q2 => Math.hypot((q2.a[0] + q2.b[0]) / 2 - cx, (q2.a[1] + q2.b[1]) / 2 - cy)));
    est.dentro = dentro; const a = p.y > PISO[2] - .8 ? 2 : p.y > PISO[1] - .8 ? 1 : 0; est.andar = dentro ? a : -1;
    B.grupo.visible = dentro || olho || porta < 60; const rampaPerto = [[65, 35], [108, 21], [108, 50], [68.6, 71]].some(q2 => Math.hypot(q2[0] - cx, q2[1] - cy) < 34);
    B.andares.forEach((g, k) => { g.visible = dentro ? k === a || rampaPerto && Math.abs(k - a) < 2 || Math.abs(c.y - PISO[k] - 1.5) < 2.6 : k === 0; });
    if (!B.grupo.visible) return;
    B.girar(relogio);
    // portas das entradas
    for (const f of B.folhas) { const m = [(f.p.vao[0][0] + f.p.vao[1][0]) / 2, (f.p.vao[0][1] + f.p.vao[1][1]) / 2], quer = Math.hypot(X - m[0], Y - m[1]) < 4.6 && a === 0 ? 1 : 0; if (f.abre !== quer) { f.abre += Math.sign(quer - f.abre) * Math.min(Math.abs(quer - f.abre), dt * 2.4); f.l.forEach(o => { o.position.set(o.userData.base.x + o.userData.passo[0] * f.abre, o.userData.base.y, o.userData.base.z + o.userData.passo[1] * f.abre); o.updateMatrix(); o.updateMatrixWorld(true); }); } }
    if (!dentro) { for (const g of gente) g.g.root.visible = false; return; }
    // escada rolante leva quem está em cima
    naRampa = null; if (d.player.mode === "foot") for (const r of RAMPAS) { const u = r.eixo ? Y : X, w = r.eixo ? X : Y, s = Math.sign(r.b - r.a), L = Math.abs(r.b - r.a), v = (u - r.a) * s; if (Math.abs(w - r.c) < r.w + .2 && v > -.4 && v < L + .3 && Math.abs(p.y - (PISO[r.de] + 5.5 * Math.max(0, Math.min(1, v / L)))) < .8) { naRampa = r; if (r.rola) { const e = r.eixo ? EY : EX, k = VEL * 1.5 * dt * r.rola * s; p.x += e[0] * k; p.z += e[1] * k; est.viagens += r.rola > 0 ? k * s : 0; } } }
    // elevador
    const naCab = Math.abs(X - ELEV.x) < ELEV.w && Math.abs(Y - ELEV.y) < ELEV.d + .1, alvo = PISO[cab.alvo], anda = Math.abs(cab.y - alvo) > .01; if (anda && cab.abre <= 0) { const k = Math.sign(alvo - cab.y) * Math.min(Math.abs(alvo - cab.y), dt * 2.1); cab.y += k; if (naCab && Math.abs(p.y - cab.y) < 1.4) p.y = cab.y; B.cabine.position.y = cab.y; B.cabine.updateMatrix(); B.cabine.updateMatrixWorld(true); } cab.abre += ((anda ? -1 : 1) * dt * 1.4); cab.abre = Math.max(0, Math.min(1, cab.abre)); if (!anda) cab.em = cab.alvo;
    B.elev.forEach((l, k) => { const v = k === cab.em && Math.abs(cab.y - PISO[k]) < .02 ? cab.abre : 0; l.forEach(o => { o.position.set(o.userData.base.x + o.userData.passo[0] * v, o.userData.base.y, o.userData.base.z + o.userData.passo[1] * v); o.updateMatrix(); o.updateMatrixWorld(true); }); }); travar(anda || cab.abre < .55);
    pessoas(X, Y, a);
  }
  /** Porta fechada do elevador também segura quem anda. */
  let trava = null; function travar(v) { if (!trava) { trava = PISO.map(y => { const s = segCaixa([ELEV.x - .95, ELEV.y - ELEV.d - .16], [ELEV.x + .95, ELEV.y - ELEV.d - .16], .08, y, y + 2.4); return d.col.addBox(s[0] + OX, s[1], s[2], s[3], s[4], s[5], s[6], "parede"); }); } trava.forEach((b, k) => { const f = v || k !== cab.em; b.y0 = f ? PISO[k] : -99; b.y1 = f ? PISO[k] + 2.4 : -98; }); }
  /** Botões do elevador, para a tecla E. */
  function pontos(p) {
    if (!B?.grupo || !est.dentro) return []; const [X, Y] = dentroDe(p.x - OX, p.z), a = est.andar, r = [];
    if (Math.abs(X - ELEV.x) < ELEV.w + .1 && Math.abs(Y - ELEV.y) < ELEV.d + .1) { if (Math.abs(cab.y - PISO[cab.alvo]) < .01) { const v = a === 2 || a === 1 && cab.desce ? a - 1 : a + 1; r.push({ x: p.x, y: p.y, z: p.z, range: 3, rise: 3, label: "Elevador · " + (v + 1) + "º andar", use: () => { cab.desce = v === 0 ? false : v === 2 ? true : cab.desce; cab.alvo = v; d.audio?.door?.(); } }); } }
    else if (Math.hypot(X - ELEV.x, Y - ELEV.y + 2.4) < 2.4 && cab.em !== a) { const m = mundo(ELEV.x, ELEV.y - 2.2); r.push({ x: m[0] + OX, y: p.y, z: m[1], range: 2.6, rise: 3, label: "Chamar o elevador", use: () => { cab.alvo = a; } }); }
    return r;
  }
  const espera = setInterval(() => { const g = window.__mtaDebug; if (!g?.scene || !g.camera || !g.T3 || !window.MTACidadeKit) return; clearInterval(espera); d = g; OX = window.MTAIlha.OX; const antes = g.scene.onBeforeRender; let visto = -1; g.scene.onBeforeRender = function (r, s, cam) { antes?.apply(this, arguments); if (cam !== d.camera || visto === r.info.render.frame) return; visto = r.info.render.frame; try { quadro(); } catch (e) { est.erro = String(e.stack ?? e).slice(0, 500); } }; }, 300);
  return Object.freeze({ est, montar, mundo, dentroDe, pontos, contem: (x, z, f = 3) => { const [X, Y] = dentroDe(x, z); return X > -17 - f && X < 171 + f && Y > -f && Y < 97 + f && (Y < 62.6 + f || X < 81.8 + f); }, PISO, PORTAS, RAMPAS, ELEV, LOJAS, get cab() { return cab; } });
})();
