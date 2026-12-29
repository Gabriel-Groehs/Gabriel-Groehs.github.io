/* Vale dos Sinos GTA — marcos refeitos a partir de fotografias (Wikimedia Commons, consultadas em dezembro de 2026).
   Cada modelo usa o contorno real do mapa (dados/marcos.js) e as proporções e cores vistas nas fotos. As fotos não vão no jogo.
   Entra depois de nh-marcos.js e substitui ou acrescenta marcos na lista dele. */
(() => {
  "use strict";
  const D = window.MTAIlhaMarcosDados, M = window.MTAIlhaMarcos;
  if (!D || !M) return;
  const { obra, lin, C, LISO, placa, local, casarao, coluna } = M.pecas, OB = D.obras ?? {}, S = D.soltos ?? {}, LADO = 500;
  // células da linha 12 do atlas (nh-visual.js)
  const TIJOLO = [12, 0], VITRAL = [12, 1], VENEZ_V = [12, 2], VENEZ_M = [12, 3], METAL = [12, 4], TABUA = [12, 6], VIDRO = [8, 3], TELHA = [7, 0], PEDRA = [11, 4], BALAUSTRE = [9, 3], RELOGIO = [9, 4], ROSACEA = [9, 6], PORTA = [11, 7], LAJE = [10, 6];

  // ---------------------------------------------------------------- peças
  /** Vão desenhado numa parede. l = 0 frente, 2 fundos, 1 e -1 lados (aí u é o plano da parede e v o centro). tipo: ret, arco, ogiva. */
  function vao(L, { u = 0, v = 0, l = 0, h0 = 0, w = 1, h = 2, tipo = "ret", cor = C.um, cel = VIDRO, off = .05 }) {
    const p = l === 0 ? (a, b) => L.P(u + a, v + off, b) : l === 2 ? (a, b) => L.P(u + a, v - off, b) : (a, b) => L.P(u + l * off, v + a, b);
    const n = l === 0 ? L.n : l === 2 ? L.n.map(q => -q) : L.t.map(q => q * l), r = w / 2, pts = [[-r, 0], [r, 0]];
    if (tipo === "ret") pts.push([r, h], [-r, h]);
    else if (tipo === "arco") for (let i = 0; i <= 8; i++) { const g = i * Math.PI / 8; pts.push([Math.cos(g) * r, h - r + Math.sin(g) * r]); }
    else { const s = h - w * .95; pts.push([r, s], [r * .86, s + w * .35], [r * .5, s + w * .68], [0, h], [-r * .5, s + w * .68], [-r * .86, s + w * .35], [-r, s]); }
    L.o.face(pts.map(([a, b]) => p(a, h0 + b)), [n[0], 0, n[1]], cor, cel, pts.map(([a, b]) => [a / w + .5, b / h * .98 + .01]));
  }
  /** Vão com moldura em volta. */
  function jan(L, p, moldura, e = .22) { vao(L, { ...p, w: p.w + 2 * e, h: p.h + e, cor: moldura, cel: LISO, off: (p.off ?? .05) }); vao(L, { ...p, off: (p.off ?? .05) + .05 }); }
  const serie = (n, a, b, f) => { for (let i = 0; i < n; i++) f(a + (b - a) * (i + .5) / n, i); };
  /** Duas águas com a cumeeira ao longo de v (frente a fundos) e empenas. */
  function aguasV(L, u0, u1, v0, v1, h, alto, cor, cel, parede, beira = .5, esc = 3.2) {
    const m = (u0 + u1) / 2, r = (u1 - u0) / 2, len = v1 - v0;
    for (const s of [-1, 1]) L.o.face([L.P(m + s * (r + beira), v0 - beira, h - beira * alto / r), L.P(m + s * (r + beira), v1 + beira, h - beira * alto / r), L.P(m, v1 + beira, h + alto), L.P(m, v0 - beira, h + alto)], [L.t[0] * s, 1, L.t[1] * s], cor, cel, [[0, 0], [len / esc, 0], [len / esc, Math.hypot(r, alto) / esc], [0, Math.hypot(r, alto) / esc]]);
    if (parede) for (const [v, s] of [[v1, 1], [v0, -1]]) L.o.face([L.P(u0, v, h), L.P(u1, v, h), L.P(m, v, h + alto)], [L.n[0] * s, 0, L.n[1] * s], parede, LISO, [[0, 0], [2, 0], [1, 1]]);
  }
  /** Duas águas com a cumeeira ao longo de u (paralela à fachada). */
  function aguasU(L, u0, u1, v0, v1, h, alto, cor, cel, parede, beira = .5, esc = 3.2) {
    const m = (v0 + v1) / 2, r = (v1 - v0) / 2, len = u1 - u0;
    for (const s of [-1, 1]) L.o.face([L.P(u0 - beira, m + s * (r + beira), h - beira * alto / r), L.P(u1 + beira, m + s * (r + beira), h - beira * alto / r), L.P(u1 + beira, m, h + alto), L.P(u0 - beira, m, h + alto)], [L.n[0] * s, 1, L.n[1] * s], cor, cel, [[0, 0], [len / esc, 0], [len / esc, Math.hypot(r, alto) / esc], [0, Math.hypot(r, alto) / esc]]);
    if (parede) for (const [u, s] of [[u1, 1], [u0, -1]]) L.o.face([L.P(u, v0, h), L.P(u, v1, h), L.P(u, m, h + alto)], [L.t[0] * s, 0, L.t[1] * s], parede, LISO, [[0, 0], [2, 0], [1, 1]]);
  }
  /** Quatro águas. */
  function aguas4(L, u0, u1, v0, v1, h, alto, cor, cel, b = .5, esc = 3.2) {
    u0 -= b; u1 += b; v0 -= b; v1 += b;
    const mu = (u0 + u1) / 2, mv = (v0 + v1) / 2, ru = (u1 - u0) / 2, rv = (v1 - v0) / 2, g = Math.min(ru, rv), eu = ru - g, ev = rv - g, a = [L.P(mu - eu, mv - ev, h + alto), L.P(mu + eu, mv + ev, h + alto)];
    const f = (p, q, c, d, nx, nz, len) => L.o.face([p, q, c, d], [nx, 1.2, nz], cor, cel, [[0, 0], [len / esc, 0], [(len / 2 + (len > 2 * g + .1 ? eu + ev : 0)) / esc, g * 1.2 / esc], [(len / 2 - (len > 2 * g + .1 ? eu + ev : 0)) / esc, g * 1.2 / esc]]);
    const alongaU = eu >= ev, A = a[0], B = a[1], [n, t] = [L.n, L.t];
    f(L.P(u0, v1, h), L.P(u1, v1, h), B, alongaU ? A : B, n[0], n[1], u1 - u0); f(L.P(u1, v0, h), L.P(u0, v0, h), A, alongaU ? B : A, -n[0], -n[1], u1 - u0);
    f(L.P(u1, v1, h), L.P(u1, v0, h), alongaU ? B : A, B, t[0], t[1], v1 - v0); f(L.P(u0, v0, h), L.P(u0, v1, h), alongaU ? A : B, A, -t[0], -t[1], v1 - v0);
  }
  const pinaculo = (L, u, v, h, e, alto, cor) => { L.bloco(u, v, h, e, alto * .45, e, cor); L.gomo(u, v, e * .72, h + alto * .45, .03, h + alto, cor, LISO, 4); };
  /** Escadaria reta da porta até o chão. */
  function escada(k, L, u, v, w, cor, x, z, passo = .34) {
    const p = L.P(u, v + 1), fim = L.P(u, v + 5), dif = L.y - k.solo(fim[0], fim[2]), n = Math.max(1, Math.min(26, Math.round(dif / .18)));
    for (let i = 0; i < n; i++) L.bloco(u, v + passo * (i + .5), -dif / n * (i + 1) - 1.4, w, 1.4, passo + .06, cor, PEDRA, 3);
    return [n * passo, dif, p];
  }
  /** Monta um prédio: pega o contorno (centro, frente, largura, fundo), nivela o piso e põe o embasamento. */
  const ergue = (q, f, op = {}) => k => {
    const o = obra(k), n = q.n, w = op.w ?? q.w, d = op.d ?? q.d, [x, z] = q.c, t = [n[1], -n[0]];
    const h = [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]].map(([a, b]) => k.solo(x + t[0] * a * w / 2 + n[0] * b * d / 2, z + t[1] * a * w / 2 + n[1] * b * d / 2)), fr = k.solo(x + n[0] * (d / 2 + 1), z + n[1] * (d / 2 + 1));
    const y = (op.piso === "rua" ? fr + .4 : op.piso === "frente" ? Math.max(fr, h[4]) : Math.max(...h)) + (op.alto ?? .2), y0 = Math.min(...h) - y - 1, L = local(o, x, z, n, y);
    L.o = o; L.y = y;
    if (!op.solto) L.bloco(0, 0, y0, w + .3, -y0, d + .3, op.base ?? C.pedra, PEDRA, 3);
    f(L, w, d, k, o, y0);
    o.malha(k.material);
  };
  const dizer = (k, L, texto, u, v, h, w, a, fundo, tinta) => { const p = L.P(u, v, h); placa(k, texto, p[0], p[1], p[2], L.n, w, a, fundo, tinta); };

  // ---------------------------------------------------------------- Novo Hamburgo
  /** Catedral São Luiz Gonzaga: azul-acinzentada, duas torres com lanternas cor de cobre, pórtico de cinco arcos. */
  const catedral = (L, w0, D) => {
    const W = Math.min(w0, 30), e = W / 26, F = D / 2, c = lin(0x9caac4), f = lin(0xced6e2), cu = lin(0xb5562f), tw = W * .205, H = 14 * e, es = lin(0x1b2130);
    L.bloco(0, -2, 0, W * .74, H, D - 4, c); aguasV(L, -W * .37, W * .37, -F, F - 3, H, 4.6 * e, lin(0xb9bcc0), METAL, c, .6);
    for (const l of [-1, 1]) {
      L.bloco(l * W * .43, -3, 0, W * .14, 8.4 * e, D - 9, c); L.o.face([L.P(l * (W * .5 + .4), -F + 1, 8.2 * e), L.P(l * (W * .5 + .4), F - 7.5, 8.2 * e), L.P(l * W * .37, F - 7.5, 10 * e), L.P(l * W * .37, -F + 1, 10 * e)], [L.t[0] * l, 2, L.t[1] * l], lin(0xb9bcc0), METAL, [[0, 0], [9, 0], [9, 1.2], [0, 1.2]]);
      serie(9, -F + 2, F - 8, v => { jan(L, { l, u: l * W * .37, v, h0: 10.6 * e, w: 1.2, h: 2.6 * e, tipo: "arco" }, f, .16); jan(L, { l, u: l * W * .5, v, h0: 3.2 * e, w: 1.4, h: 3.6 * e, tipo: "arco" }, f, .16); });
      L.bloco(l * W * .37, -2, H - .5, .7, .6, D - 4, f);
    }
    // frontispício entre as torres
    const b = W - 2 * tw; L.bloco(0, F - 1.4, 0, b, H, 2.8, c); L.bloco(0, F + .2, 7.9 * e, b, .5, .9, f);
    L.o.face([L.P(-b / 2, F + 1.3, 7.7 * e), L.P(b / 2, F + 1.3, 7.7 * e), L.P(b / 2, F, 9.1 * e), L.P(-b / 2, F, 9.1 * e)], [L.n[0], 1, L.n[1]], lin(0x5b606b), METAL, [[0, 0], [5, 0], [5, .5], [0, .5]]);
    vao(L, { v: F, h0: .1, w: b - .6, h: 7.4 * e, cor: es, cel: LISO });
    serie(5, -b / 2, b / 2, u => { const a = b / 5, r = a * .4; // arcos: painel claro com o vão escuro recortado
      for (const s of [-1, 1]) L.bloco(u + s * a / 2, F + .5, 0, a * .2, 5.2 * e, .8, f); vao(L, { u, v: F + .55, h0: 5.2 * e - r, w: a, h: r + 2.3 * e, cor: c, cel: LISO }); vao(L, { u, v: F + .6, h0: .1, w: r * 2, h: 5.2 * e + r * .9, tipo: "arco", cor: es, cel: LISO }); vao(L, { u, v: F + .1, h0: .1, w: r * 1.5, h: 3.6 * e, cor: lin(0x4a3527), cel: PORTA, off: .56 }); });
    serie(9, -b / 2 + .4, b / 2 - .4, u => jan(L, { u, v: F, h0: 10 * e, w: 1, h: 2.5 * e, tipo: "arco" }, f, .16));
    // frontão curvo com volutas e cruz
    L.bloco(0, F - .5, H, b, .6, 1.8, f); const pts = []; for (let i = 0; i <= 12; i++) { const g = Math.PI * i / 12; pts.push([-Math.cos(g) * b * .47, Math.sin(g) ** .8 * 3 * e]); }
    for (const [v, s] of [[F + .02, 1], [F - 1, -1]]) L.o.face(pts.map(([u, h]) => L.P(u, v, H + .6 + h)), [L.n[0] * s, 0, L.n[1] * s], c, LISO, pts.map(([u, h]) => [u / 4, h / 4]));
    for (let i = 1; i < pts.length; i++) L.o.viga(L.P(pts[i - 1][0], F - .4, H + .6 + pts[i - 1][1]), L.P(pts[i][0], F - .4, H + .6 + pts[i][1]), .4, f, 1.4);
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const g = i * .75, r = 1.05 * e * (1 - i * .09), g2 = g + .75, r2 = 1.05 * e * (1 - (i + 1) * .09), q = (a, b2) => L.P(s * (b * .2 + Math.cos(a) * b2), F + .12, H + 1.7 * e + Math.sin(a) * b2); L.o.viga(q(g, r), q(g2, r2), .24, f); }
    L.cruz(0, F - .3, H + .6 + 3 * e, 3.4 * e, f);
    // torres
    for (const l of [-1, 1]) {
      const u = l * (W / 2 - tw / 2), v = F - tw / 2 + .4; let h = 0;
      for (const [r, a] of [[1, 14.2], [.92, 8.6], [.8, 3.4]]) { L.bloco(u, v, h * e, tw * r, a * e, tw * r, c); h += a; L.bloco(u, v, h * e - .5, tw * r + .9, .55, tw * r + .9, f); if (r < 1) L.o.face([L.P(u - tw * r / 2 - .5, v + tw * r / 2 + .5, h * e), L.P(u + tw * r / 2 + .5, v + tw * r / 2 + .5, h * e), L.P(u + tw * r / 2 - .2, v + tw * r / 2 - .3, h * e + .6), L.P(u - tw * r / 2 + .2, v + tw * r / 2 - .3, h * e + .6)], [L.n[0], 1, L.n[1]], cu, METAL); }
      for (const g of [0, 1, -1]) {
        const at = (r, du, p) => jan(L, g ? { l: g, u: u + g * tw * r / 2, v: v + du, ...p } : { u: u + du, v: v + tw * r / 2, ...p }, f, .14);
        at(1, 0, { h0: 2.4 * e, w: .9, h: 2.6 * e, tipo: "arco" }); for (const s of [-1, 1]) at(1, s * .95 * e, { h0: 10 * e, w: .9, h: 2.6 * e, tipo: "arco" });
        for (const s of [-1, 0, 1]) at(.92, s * 1.3 * e, { h0: 15.4 * e, w: .62 * e, h: 6.4 * e, cor: es, cel: LISO });
        for (const s of [-1.5, -.5, .5, 1.5]) at(.8, s * .8 * e, { h0: 23.6 * e, w: .5 * e, h: 1.7 * e, tipo: "arco", cor: es, cel: LISO });
      }
      for (const [r0, a, r1, cor] of [[.42, 2.6, .36, c], [.44, .5, .3, cu], [.27, 2.2, .24, c], [.31, .35, .27, cu]]) { L.gomo(u, v, tw * r0, h * e, tw * r1, (h + a) * e, cor, LISO, 10); h += a; }
      L.gomo(u, v, tw * .27, h * e, tw * .17, (h + 1) * e, cu, LISO, 10); L.gomo(u, v, tw * .17, (h + 1) * e, .04, (h + 1.7) * e, cu, LISO, 10); L.cruz(u, v, (h + 1.6) * e, 1.5 * e, C.escuro);
      for (const [a, g] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) L.bloco(u + a * tw * .48, v + g * tw * .48, 0, .5, 14 * e, .5, f);
    }
  };

  /** Santuário das Mães: grande "A" branco com faixas de vidro azul e quatro pórticos de sinos ao lado. */
  const maes = (L, w, d) => {
    const B = lin(0xf4f4f0), A = lin(0x2f6f9c), W = 10, F = 11, H = 20, es = lin(0x22252b);
    for (const s of [-1, 1]) {
      // abas inclinadas, em lâminas com frestas de vidro
      const q = (u, v) => L.P(s * u, v, (1 - u / W) * H); let v = -F;
      L.o.face([q(W, -F), q(W, F), q(.9, F - 5), q(.9, -F)], [L.t[0] * s, .6, L.t[1] * s], B, LISO, [[0, 0], [5, 0], [4, 5], [0, 5]]);
      for (const g of [.24, .46]) { const a = W * (1 - g * .25), b = W * .34; L.o.face([q(a, F - 3 - g * 14), q(a, F - 3.9 - g * 14), q(b, F - 8 - g * 14 + 3), q(b, F - 7.1 - g * 14 + 3)].map(p => [p[0] + L.t[0] * s * .06, p[1] + .06, p[2] + L.t[1] * s * .06]), [L.t[0] * s, .6, L.t[1] * s], A, VIDRO); }
      // vigas da frente que se cruzam no alto
      L.o.viga(L.P(s * W, F, -.4), L.P(-s * 1.6, F - 4.4, H + 2.2), 1.5, B, .9); L.o.viga(L.P(s * W * .74, F - .5, -.4), L.P(s * .8, F - 4, H * .74), .9, B, .8);
      L.o.viga(L.P(s * W, -F, -.4), L.P(-s * 1.2, -F, H + 1.6), 1.2, B, .8);
    }
    L.o.face([L.P(-W * .72, F - 1.4, 0), L.P(W * .72, F - 1.4, 0), L.P(0, F - 4.2, H * .72)], [L.n[0], .2, L.n[1]], A, VIDRO, [[0, 0], [3, 0], [1.5, 3]]); L.o.face([L.P(-W, -F, 0), L.P(W, -F, 0), L.P(0, -F, H)], [-L.n[0], 0, -L.n[1]], B, LISO, [[0, 0], [3, 0], [1.5, 3]]);
    vao(L, { v: F - 1.1, w: 3, h: 4.2, cor: lin(0x7a1f1b), cel: PORTA }); L.bloco(0, F - 1.2, 4.2, 3.8, .3, .9, B); L.cruz(0, F - 4.4, H + 1.4, 8, B);
    // campanário: quatro quadros altos de concreto, cada um com seu sino
    [[-22, 15], [-18.4, 20], [-14.8, 18], [-11.4, 13.5]].forEach(([u, h], i) => {
      const v = F - 2 + (i % 2) * 1.6; for (const s of [-1, 1]) L.o.viga(L.P(u + s * 1.15, v, -.8), L.P(u + s * .95, v, h), .62, B); L.bloco(u, v, h - .3, 2.6, .62, .7, B); L.bloco(u, v, h - 4, 2.1, .45, .6, B);
      L.gomo(u, v, .7, h - 2.6, .32, h - 1.3, es, LISO, 10); L.gomo(u, v, .32, h - 1.3, .1, h - .9, es, LISO, 10);
    });
    L.bloco(-16.7, F - 1.2, -1, 15, 1.3, 5, lin(0x3f6a35), [7, 6], 2);
  };

  /** Igreja dos Três Reis Magos: torre creme com relógio e flecha, janelas em ogiva, telha vermelha e escadaria branca. */
  const reis = (L, w, d, k) => {
    const c = lin(0xeadfc4), f = lin(0xcdb58c), F = d / 2, H = 8, es = lin(0x34383c), tw = 5.4, v = F - tw / 2 + 1.4, fl = lin(0xcfc4a2);
    L.bloco(0, -.8, 0, w, H, d - 1.6, c); aguas4(L, -w / 2, w / 2, -F, F - 1.6, H, 4.6, C.telha, TELHA, .6); L.bloco(0, -.8, H - .5, w + .4, .5, d - 1.2, f);
    for (const l of [-1, 1]) { serie(5, -F + 1, F - 2, a => jan(L, { l, u: l * w / 2, v: a, h0: 2, w: 1.5, h: 4.6, tipo: "ogiva", cel: VITRAL }, f)); jan(L, { u: l * w * .34, v: F - 1.6, h0: 2, w: 1.5, h: 4.4, tipo: "ogiva", cel: VITRAL }, f); for (const s of [.18, .5]) L.bloco(l * w * s, F - 1.5, 0, .5, H, .4, f); }
    let h = 0; for (const [a, r] of [[9.4, 1], [4.2, .97], [9.2, .92]]) { L.bloco(0, v, h, tw * r, a, tw * r, c); h += a; L.bloco(0, v, h - .4, tw * r + .7, .45, tw * r + .7, f); }
    for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) L.bloco(a * tw * .45, v + b * tw * .45, 0, .55, h, .55, f);
    const fv = v + tw / 2; vao(L, { v: fv, h0: 0, w: 3.4, h: 7.2, tipo: "ogiva", cor: f, cel: LISO }); jan(L, { v: fv, h0: 4.4, w: 2.4, h: 2.5, tipo: "ogiva", cel: VITRAL, off: .1 }, c, .1); vao(L, { v: fv, h0: 0, w: 2.6, h: 4.1, cor: lin(0x6e4230), cel: PORTA, off: .12 }); vao(L, { v: fv, h0: 10.2, w: 1.7, h: 1.7, cor: c, cel: ROSACEA });
    for (const l of [0, 1, -1]) { const p = l ? { l, u: l * tw * .46, v } : { v: v + tw * .46 }; jan(L, { ...p, h0: 14.6, w: 1.5, h: 4.2, tipo: "ogiva", cor: es, cel: LISO }, f); vao(L, { ...p, h0: 19.3, w: 2.3, h: 2.3, cor: c, cel: RELOGIO, off: .08 }); L.o.face(l ? [L.P(l * (tw * .46 + .1), v - 2.6, h), L.P(l * (tw * .46 + .1), v + 2.6, h), L.P(l * (tw * .3), v, h + 2.6)] : [L.P(-2.6, v + tw * .46 + .1, h), L.P(2.6, v + tw * .46 + .1, h), L.P(0, v + tw * .3, h + 2.6)], l ? [L.t[0] * l, .4, L.t[1] * l] : [L.n[0], .4, L.n[1]], fl, LISO, [[0, 0], [1, 0], [.5, 1]]); }
    L.gomo(0, v, tw * .6, h, .05, h + 9, fl, LISO, 8); L.cruz(0, v, h + 8.8, 1.7, C.escuro); for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) pinaculo(L, a * tw * .45, v + b * tw * .45, h, .5, 1.6, f);
    const [len, dif] = escada(k, L, 0, fv + .6, 6.4, lin(0x6a4338)); for (const s of [-1, 1]) L.o.viga(L.P(s * 3.6, fv + .4, -.2), L.P(s * 3.6, fv + .6 + len, -dif - .2), 1.1, C.branco, .5);
  };

  /** Igreja da Ascensão: neogótica cinza-clara, telhado íngreme, contrafortes com pináculos e torre de 58 m no canto dos fundos. */
  const ascensao = (L, w, d) => {
    const c = lin(0xdcdfd6), f = lin(0xf1f2ec), F = d / 2, H = 13, t = lin(0xa7aa94), W = w * .8, u0 = -w * .08;
    L.bloco(u0, 0, 0, W, H, d, c); aguasV(L, u0 - W / 2, u0 + W / 2, -F, F, H, W * .82, t, METAL, c, .1, 2.6); L.placa(u0 - W / 2, u0 + W / 2, F + .4, H, H + 1.1, C.um, BALAUSTRE);
    for (const l of [-1, 1]) {
      L.lado(l, u0 + l * (W / 2 + .3), -F, F, H, H + 1.1, C.um, BALAUSTRE);
      for (let i = 0; i <= 7; i++) { const v = -F + .5 + i * (d - 1) / 7; L.bloco(u0 + l * (W / 2 + .5), v, 0, 1.4, H * .55, .9, c); L.bloco(u0 + l * (W / 2 + .3), v, H * .55, .9, H * .45, .8, c); pinaculo(L, u0 + l * (W / 2 + .35), v, H, .75, 3.4, f); }
      serie(7, -F + .5, F - .5, v => { jan(L, { l, u: u0 + l * W / 2, v, h0: 3.4, w: 1.7, h: 7.6, tipo: "ogiva", cel: VITRAL }, f, .25); });
      // torretas oitavadas da fachada
      const u = u0 + l * W * .36; L.gomo(u, F, 1.5, 0, 1.35, H + 6, c); jan(L, { u, v: F + 1.2, h0: H + 1.6, w: .8, h: 3.4, tipo: "ogiva", cor: C.escuro, cel: LISO }, f, .1); L.gomo(u, F, 1.6, H + 6, .04, H + 12, f); for (let g = 0; g < 8; g++) { const a = g * Math.PI / 4; pinaculo(L, u + Math.cos(a) * 1.4, F + Math.sin(a) * 1.4, H + 5.6, .3, 1.7, f); }
    }
    vao(L, { u: u0, v: F, h0: 0, w: 4.4, h: 7.4, tipo: "ogiva", cor: f, cel: LISO, off: .3 }); vao(L, { u: u0, v: F, h0: 0, w: 2.8, h: 5, tipo: "ogiva", cor: lin(0x5a3a26), cel: PORTA, off: .36 }); jan(L, { u: u0, v: F, h0: 8.2, w: 3.4, h: 7, tipo: "ogiva", cel: VITRAL, off: .2 }, f, .3); vao(L, { u: u0, v: F, h0: H + 4, w: 2.6, h: 2.6, cor: c, cel: ROSACEA, off: .1 });
    // torre
    const tw = 6.6, u = w / 2 - tw * .3, v = -F + tw * .4; let h = 0;
    for (const [a, r] of [[15, 1], [11, .92], [9, .8]]) {
      L.bloco(u, v, h, tw * r, a, tw * r, c); for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { L.bloco(u + x * tw * r * .5, v + z * tw * r * .5, h, .95, a, .95, f); pinaculo(L, u + x * tw * r * .5, v + z * tw * r * .5, h + a, .9, 4.4, f); }
      for (const l of [0, 1, -1, 2]) for (const s of h ? [-1, 1] : [0]) { const e = s * tw * r * .2, g = tw * r / 2; jan(L, { ...(l === 0 ? { u: u + e, v: v + g } : l === 2 ? { l, u: u + e, v: v - g } : { l, u: u + l * g, v: v + e }), h0: h + a * .2, w: h ? 1.1 : 1.8, h: a * .66, tipo: "ogiva", cel: h > 20 ? LISO : VITRAL, cor: h > 20 ? C.escuro : C.um }, f, .16); }
      h += a; L.bloco(u, v, h - .3, tw * r + .8, .5, tw * r + .8, f);
    }
    L.gomo(u, v, tw * .5, h, tw * .3, h + 8, c); L.gomo(u, v, tw * .3, h + 8, .05, 57, f); L.cruz(u, v, 56.8, 1.6, C.escuro); for (let g = 0; g < 8; g++) { const a = g * Math.PI / 4 + .39; pinaculo(L, u + Math.cos(a) * tw * .4, v + Math.sin(a) * tw * .4, h + 5, .35, 3.6, f); }
  };

  /** Nossa Senhora da Piedade: românica creme com frisos marrons, empenas laterais e torre com sineira oitavada. */
  const piedade = (L, w, d) => {
    const c = lin(0xf0ddaa), f = lin(0x7e4230), g = lin(0x9a9d9f), F = d / 2, W = w * .62, H = 11, tv = F * .12, tr = 11;
    L.bloco(0, 0, 0, W, H, d, c); aguasV(L, -W / 2, W / 2, -F, F, H, 6.4, g, METAL, c, .5); for (const l of [-1, 1]) { L.bloco(l * w * .4, -2, 0, w * .2, 5.6, d - 8, c); L.o.face([L.P(l * (w * .5 + .3), -F + 2, 5.4), L.P(l * (w * .5 + .3), F - 6, 5.4), L.P(l * W / 2, F - 6, 7.4), L.P(l * W / 2, -F + 2, 7.4)], [L.t[0] * l, 2, L.t[1] * l], g, METAL, [[0, 0], [9, 0], [9, 1], [0, 1]]); }
    aguasU(L, -w / 2, w / 2, tv - tr / 2, tv + tr / 2, H, 6.4, g, METAL, c, .45); L.bloco(0, tv, 0, w, H, tr, c);
    // cada empena: porta com frontãozinho, janelas baixas, cinco arcos e três frestas no alto
    const empena = p => {
      const b = (a, q, m = f, e = .16) => jan(L, p(a, q), m, e); for (const s of [-1, 1]) for (const a of [2.9, 4.1]) b(s * a, { h0: 1.4, w: .85, h: 2.6 - (a > 3 ? .5 : 0), tipo: "arco", cel: VITRAL });
      vao(L, p(0, { h0: 0, w: 2.8, h: 4.6, tipo: "ogiva", cor: f, cel: LISO })); vao(L, p(0, { h0: 0, w: 1.5, h: 2.9, tipo: "arco", cor: lin(0x8a5330), cel: PORTA, off: .12 }));
      for (const a of [-2.8, -1.4, 0, 1.4, 2.8]) b(a, { h0: 6.8, w: 1, h: 2.6, tipo: "arco", cel: VITRAL }); vao(L, p(0, { h0: 10.6, w: 9.6, h: .35, cor: f, cel: LISO, off: .1 })); for (let a = -4.4; a <= 4.4; a += .8) vao(L, p(a, { h0: 10.1, w: .35, h: .5, cor: f, cel: LISO, off: .1 }));
      for (const [a, h] of [[-2.2, 2], [0, 3.2], [2.2, 2]]) b(a, { h0: 11.4, w: .55, h, tipo: "arco", cor: C.escuro, cel: LISO });
    };
    for (const l of [-1, 1]) { empena((a, q) => ({ l, u: l * w / 2, v: tv + a, ...q })); L.o.viga(L.P(l * (w / 2 + .1), tv - tr / 2, H), L.P(l * (w / 2 + .1), tv, H + 6.4), .35, f); L.o.viga(L.P(l * (w / 2 + .1), tv + tr / 2, H), L.P(l * (w / 2 + .1), tv, H + 6.4), .35, f); L.cruz(l * w / 2, tv, H + 6.4, 1.4, f); for (const [a, b] of [[-F + 3, tv - tr / 2 - .5], [tv + tr / 2 + .5, F - 7]]) if (b - a > 3) serie(Math.max(1, Math.round((b - a) / 3.4)), a, b, v => { jan(L, { l, u: l * W / 2, v, h0: 7.8, w: 1.5, h: 2.6, tipo: "arco", cel: VITRAL }, f, .16); jan(L, { l, u: l * w / 2, v, h0: 1.8, w: .9, h: 2, tipo: "arco", cel: VITRAL }, f, .14); }); }
    empena((a, q) => ({ u: a, v: F, ...q })); L.cruz(0, F, H + 6.4, 1.8, f); for (const s of [-1, 1]) L.o.viga(L.P(s * W / 2, F + .1, H), L.P(0, F + .1, H + 6.4), .35, f);
    const tw = 5, u = W / 2 - .4, v = tv - tr / 2 - tw / 2 + .3; L.bloco(u, v, 0, tw, 19, tw, c); L.bloco(u, v, 18.6, tw + .8, .5, tw + .8, f); for (const l of [0, 1, -1]) { const p = l ? { l, u: u + l * tw / 2, v } : { u, v: v + tw / 2 }; vao(L, { ...p, h0: 14.6, w: 1.9, h: 1.9, cor: c, cel: RELOGIO }); for (let a = -2; a <= 2; a += .7) vao(L, l ? { ...p, v: v + a, h0: 17.9, w: .3, h: .6, cor: f, cel: LISO } : { ...p, u: u + a, h0: 17.9, w: .3, h: .6, cor: f, cel: LISO }); }
    L.gomo(u, v, 2.5, 19, 2.5, 24, c); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + L.ang, q = L.P(u, v), cs = Math.cos(a), sn = Math.sin(a), r = 2.34, m = (e, h) => [q[0] + cs * r - sn * e, L.y + h, q[2] + sn * r + cs * e]; L.o.face([m(-.5, 20.2), m(.5, 20.2), m(.5, 22.6), m(0, 23.3), m(-.5, 22.6)], [cs, 0, sn], C.escuro, LISO, [[0, 0], [1, 0], [1, .8], [.5, 1], [0, .8]]); }
    L.gomo(u, v, 2.9, 24, 2.4, 24.6, f); L.gomo(u, v, 2.4, 24.6, .05, 34, c); L.cruz(u, v, 33.8, 1.6, C.escuro);
  };

  /** Fundação Scheffel: casarão neoclássico laranja, sete vãos em arco, sacada corrida, frontão central e escada dupla. */
  const scheffel = (L, w, d, k, o, y0) => {
    const c = lin(0xd08a52), f = lin(0xe6c9a4), b = lin(0xa87667), F = d / 2, B = 2.7, A = 5.4, T = B + 2 * A, ferro = lin(0x3b352f);
    L.bloco(0, 0, 0, w, B, d, b); L.bloco(0, 0, B, w, 2 * A, d, c);
    for (const [h, e, a] of [[B - .2, .4, .3], [B + A - .25, .4, .5], [T - .3, .7, .9]]) L.bloco(0, 0, h, w + a, e, d + a, f);
    L.placa(-w / 2, w / 2, F + .3, T + .4, T + 1.6, C.um, BALAUSTRE); for (const l of [-1, 1]) L.lado(l, l * (w / 2 + .3), -F, F, T + .4, T + 1.6, C.um, BALAUSTRE); L.bloco(0, F + .2, T + 1.55, w + .4, .2, .5, f);
    const n = 7, a = w / n; for (let i = 0; i <= n; i++) if (!i || i === n || i === 2 || i === 5) { L.bloco(-w / 2 + i * a, F + .06, B, .7, 2 * A, .3, f); L.bloco(-w / 2 + i * a, F + .2, T + .4, .7, 1.7, .7, f); }
    serie(n, -w / 2, w / 2, (u, i) => {
      const m = i === 3; jan(L, { u, v: F, h0: B + (m ? .1 : .8), w: 1.5, h: m ? 4 : 3.4, tipo: "arco", cel: m ? PORTA : [9, 2], cor: C.branco }, f, .3); jan(L, { u, v: F, h0: B + A + .2, w: 1.5, h: 3.7, tipo: "arco", cel: [9, 2], cor: C.branco }, f, .3);
      for (const h of [B + 4.7, B + A + 4.4]) for (const s of [-1, 1]) L.o.viga(L.P(u + s * 1.15, F + .3, h - .4), L.P(u, F + .3, h + .1), .22, f);
      if (Math.abs(i - 3) > 1) vao(L, { u, v: F, h0: .6, w: 1, h: 1.4, cor: ferro, cel: LISO });
    });
    // sacada corrida do segundo piso
    L.bloco(0, F + .6, B + A - .1, w - .6, .22, 1.2, f); for (let u = -w / 2 + .3; u <= w / 2 - .3; u += .34) L.o.viga(L.P(u, F + 1.15, B + A + .1), L.P(u, F + 1.15, B + A + 1.1), .05, ferro); L.o.viga(L.P(-w / 2 + .3, F + 1.15, B + A + 1.1), L.P(w / 2 - .3, F + 1.15, B + A + 1.1), .09, ferro);
    // corpo central mais alto, com três janelas e frontão
    const m = a * 3.1; L.bloco(0, F - 1.6, T + .4, m, 3.3, 3.4, c); L.bloco(0, F - 1.6, T + 3.6, m + .7, .35, 4, f); for (const s of [-1, 0, 1]) jan(L, { u: s * a * .9, v: F + .1, h0: T + .9, w: 1.1, h: 2.3, tipo: "arco", cel: [9, 2], cor: C.branco }, f, .2);
    for (const [v, s] of [[F + .1, 1], [F - 3.2, -1]]) L.o.face([L.P(-m / 2, v, T + 3.9), L.P(m / 2, v, T + 3.9), L.P(0, v, T + 6)], [L.n[0] * s, 0, L.n[1] * s], c, LISO, [[0, 0], [2, 0], [1, 1]]); for (const s of [-1, 1]) { L.o.viga(L.P(s * (m / 2 + .4), F - 1.5, T + 3.9), L.P(0, F - 1.5, T + 6.2), .35, f, 3.7); L.gomo(s * (m / 2 + .7), F - .2, .4, T + 1.8, .1, T + 3, f); }
    // escada dupla com balaústres
    const sol = -y0 - 1; L.bloco(0, F + 1.5, -1.2, 4.6, B + 1.2, 3, b); for (const s of [-1, 1]) { for (let i = 0; i < 12; i++) L.bloco(s * (2.3 + (i + .5) * .42), F + 1.5, -1.2, .44, 1.2 + B * (1 - (i + 1) / 13), 2.6, C.pedra, PEDRA, 3); L.o.face([L.P(s * 2.3, F + 3, B), L.P(s * 7.4, F + 3, 0), L.P(s * 7.4, F + 3, 1.1), L.P(s * 2.3, F + 3, B + 1.1)], [L.n[0], 0, L.n[1]], C.um, BALAUSTRE, [[0, 0], [2, 0], [2, 1], [0, 1]]); L.o.viga(L.P(s * 2.3, F + 3, B + 1.15), L.P(s * 7.4, F + 3, 1.15), .3, f); L.bloco(s * 7.5, F + 3, -1.2, .6, 2.9, .6, b); }
    L.placa(-2.3, 2.3, F + 3.02, B, B + 1.1, C.um, BALAUSTRE); L.bloco(0, F + 3, B + 1.08, 4.8, .18, .34, f); L.bloco(0, -1, T + .3, w - 1, .3, d - 2, C.telha, TELHA, 3);
    void sol;
  };

  /** Enxaimel de fachada comprida, cumeeira paralela à rua. op: madeira, caiado, folhas (venezianas), andares, base. */
  const enxaimelU = op => (L, w, d) => {
    const c = lin(op.cal ?? 0xf6f4ee), m = lin(op.mad ?? 0x2a1c14), F = d / 2, A = 2.9, n = op.andares ?? 2, H = A * n, pau = (a, b, e = .2) => L.o.viga(a, b, e, m), nv = op.vaos ?? Math.max(3, Math.round(w / 3.4)), h0 = op.base ? A : 0;
    L.bloco(0, 0, 0, w, H, d, c, LISO, 4); if (op.base) L.bloco(0, 0, 0, w + .06, A, d + .06, lin(op.base), LISO, 4);
    aguasU(L, -w / 2, w / 2, -F, F, H, d * .36, lin(op.telha ?? 0x8a4c36), TELHA, c, .55);
    for (const s of [1, -1]) {
      const P = (u, h) => L.P(u, s * (F + .03), h), a = w / nv; for (let i = 0; i <= nv * 2; i++) pau(P(-w / 2 + i * a / 2, h0), P(-w / 2 + i * a / 2, H), i % 2 ? .15 : .2); for (let h = h0; h <= H + .01; h += A) { pau(P(-w / 2, h + .1), P(w / 2, h + .1), .24); }
      for (let j = h0 ? 1 : 0; j < n; j++) for (const [u, g] of [[-w / 2, 1], [w / 2, -1]]) pau(P(u + g * .1, (j + 1) * A), P(u + g * a * .48, j * A + .1), .17);
      for (let j = 0; j < n; j++) serie(nv, -w / 2, w / 2, (u, i) => { const pt = !j && i === (nv >> 1); vao(L, { u, v: s * F, l: s > 0 ? 0 : 2, h0: j * A + (pt ? .05 : .95), w: pt ? 1.05 : 1.15, h: pt ? 2.2 : 1.45, cel: pt ? PORTA : op.folhas ?? VENEZ_M, cor: pt ? lin(op.porta ?? 0x8a5328) : C.um, off: .16 }); });
      // empenas laterais: montantes, escoras e a cruz do oitão
      const Q = (v, h) => L.P(s * (w / 2 + .03), v, h), nl = Math.max(2, Math.round(d / 2.6)); for (let i = 0; i <= nl; i++) pau(Q(-F + i * d / nl, h0), Q(-F + i * d / nl, H), .19); for (let h = h0; h <= H + .01; h += A) pau(Q(-F, h + .1), Q(F, h + .1), .22);
      pau(Q(-F, h0 + .1), Q(-F + d / nl, H), .17); pau(Q(F, h0 + .1), Q(F - d / nl, H), .17); const t = d * .36; pau(Q(0, H), Q(0, H + t), .2); pau(Q(-F * .5, H + t * .5), Q(F * .5, H + t * .5), .18); for (const g of [-1, 1]) { pau(Q(g * F * .75, H), Q(g * F * .1, H + t * .5), .16); pau(Q(g * F, H + .02), Q(0, H + t), .2); }
      serie(Math.max(1, nl - 1), -F * .8, F * .8, v => vao(L, { l: s, u: s * w / 2, v, h0: H - A + .95, w: 1.1, h: 1.4, cel: op.folhas ?? VENEZ_M, off: .16 }));
    }
    L.bloco(0, 0, -.1, w + .4, .45, d + .4, lin(0x5b4a40), PEDRA, 3);
  };

  const casaArtes = (L, w, d, k) => {
    const c = lin(0xecb36a), r = lin(0xc06a5b), b = C.branco, F = d / 2, H = 7.6; L.bloco(0, 0, 0, w, H, d, c); L.bloco(0, 0, 0, w + .1, .8, d + .1, r); L.placa(w * .12, w / 2, F + .03, 0, 3.9, r, LISO); L.bloco(0, F, 3.9, w, .3, .4, lin(0xf1d9ab)); L.bloco(0, F, H - .2, w + .3, .35, .6, r);
    for (const [u, a, h] of [[-w * .3, 3.4, 1], [-w * .3, 2, 1.6], [w * .28, 3, .9], [w * .28, 1.8, 1.4]]) L.bloco(u, F - .3, H, a, h, .7, c); for (const u of [-w * .38, -w * .17, w * .1, w * .24, w * .4]) jan(L, { u, v: F, h0: 4.9, w: .95, h: 1.6, cel: [9, 2], cor: b }, b, .2);
    for (const u of [-w * .4, -w * .12]) jan(L, { u, v: F, h0: 0, w: 1.3, h: 2.9, cel: PORTA, cor: lin(0xe9e9e6) }, b, .2); jan(L, { u: -w * .26, v: F, h0: .8, w: 1.3, h: 2.1 }, b, .2); for (const [u, h] of [[w * .2, 0], [w * .32, .9], [w * .43, .9]]) jan(L, { u, v: F, h0: h, w: .95, h: 3 - h, tipo: "arco", cel: h ? [9, 2] : PORTA, cor: b }, b, .16);
    dizer(k, L, "CASA DAS ARTES", -w * .24, F + .05, 3.45, 4.6, .55, "#ecb36a", "#ffffff"); aguasU(L, -w / 2 + .3, w / 2 - .3, -F, F - .8, H - .1, 2, C.telha, TELHA, c, .1);
  };

  /** Centro Municipal de Cultura: painel branco abaulado com o relevo dourado, térreo de vidro azul e prédio laranja atrás. */
  const cultura = (L, w, d, k) => {
    const c = lin(0xc7623a), b = lin(0xeceff0), F = d / 2, H = 23, W = Math.min(w, 30), ou = lin(0xb08a45); L.bloco(0, -d * .15, 0, w, H, d * .7, c); for (let j = 0; j < 6; j++) serie(Math.max(3, Math.round(w / 4.4)), -w / 2, w / 2, u => jan(L, { u, v: d * .2, h0: 1 + j * 3.6, w: 3, h: 1.8 }, C.cinza, .08));
    L.bloco(0, F - d * .16, 0, W * .92, 5.2, d * .3, lin(0x33475c), VIDRO, 3); vao(L, { v: F - d * .01, h0: .1, w: W * .9, h: 5, cor: lin(0x9fb6d6), cel: VIDRO });
    for (let i = 0; i < 10; i++) { const a = -W / 2 + i * W / 10, e = a + W / 10, z = u => F + 1.6 - (u / W) ** 2 * 5, t = u => 11 - (u / W) ** 2 * 2.4; L.o.face([L.P(a, z(a), 5), L.P(e, z(e), 5), L.P(e, z(e), t(e)), L.P(a, z(a), t(a))], [L.n[0], 0, L.n[1]], b, METAL, [[i * .6, 0], [i * .6 + .6, 0], [i * .6 + .6, 1], [i * .6, 1]]); L.o.face([L.P(a, z(a), 5), L.P(e, z(e), 5), L.P(e, F - 3, 5), L.P(a, F - 3, 5)], [0, -1, 0], b, LISO); L.o.face([L.P(a, z(a), t(a)), L.P(e, z(e), t(e)), L.P(e, F - 3, t(e)), L.P(a, F - 3, t(a))], [0, 1, 0], b, LISO); }
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const g = .1 + i * .19, p = (r, z) => L.P(s * (1.1 + Math.cos(g) * r), F + z, 10.4 - Math.sin(g) * r * 1); L.o.viga(p(.6, 1.75), p(4.6 - i * .15, 1.6), .3, ou, .16); } for (const [h, a, e] of [[5.7, .9, 1.2], [6.8, 1.3, 2.2], [8.9, 1, 1.2], [10.1, .5, .6]]) L.bloco(0, F + 1.75, h, a, e, .4, lin(0x6e4a36));
    dizer(k, L, "CENTRO MUNICIPAL\nDE CULTURA", -W * .34, F + 1.15, 9.3, 5.4, 1.6, "#eceff0", "#8d6a2c"); for (const s of [-1, 1]) L.bloco(s * 2.6, F + 5.2, -.8, .22, 4, .22, C.branco); for (let i = 0; i < 6; i++) { const p = a => [-Math.cos(a) * 2.7, 3.1 + Math.sin(a) * 1], [a, g] = p(i * Math.PI / 6), [e, h] = p((i + 1) * Math.PI / 6); L.o.face([L.P(a, F, g), L.P(e, F, h), L.P(e, F + 5.6, h), L.P(a, F + 5.6, g)], [0, 1, 0], b, METAL); }
  };

  /** Swan Tower: duas alas de tijolo e o miolo de vidro escuro mais alto. */
  const swan = (L, w, d, k) => {
    const c = lin(0xa8523c), v = lin(0x6f8494), W = Math.min(40, w * .85), P = Math.min(17, d * .42), H = 50; L.bloco(0, 0, 0, w, 6.5, d, lin(0x8b4635), TIJOLO, 2); L.bloco(0, 0, 6.5, w + .5, .5, d + .5, C.pedra);
    for (const [u, a, h] of [[-W * .33, W * .34, H - 4], [W * .33, W * .34, H - 7]]) { L.bloco(u, 0, 0, a, h, P, c, TIJOLO, 2); for (let j = 0; j < Math.floor((h - 8) / 3.1); j++) { for (const l of [0, 2]) serie(5, u - a / 2, u + a / 2, e => vao(L, { l, u: e, v: l ? -P / 2 : P / 2, h0: 8 + j * 3.1, w: 1.5, h: 1.6 })); const s = Math.sign(u); serie(4, -P / 2, P / 2, e => vao(L, { l: s, u: u + s * a / 2, v: e, h0: 8 + j * 3.1, w: 1.5, h: 1.6 })); } L.bloco(u, 0, h, a + .3, .9, P + .3, c, TIJOLO, 2); }
    L.bloco(0, .6, 0, W * .34, H, P + 1.6, v, VIDRO, 6); L.gomo(0, P / 2 + .6, W * .17, 0, W * .17, H - 1.5, v, VIDRO, 12); L.bloco(0, .6, H, W * .36, 2.4, P + 2, lin(0x24282c)); L.bloco(0, d / 2 + 2, 4, 14, 1, 6, C.pedra); for (const s of [-1, 1]) L.bloco(s * 6, d / 2 + 4, -.5, .7, 4.6, .7, C.pedra); dizer(k, L, "SWAN TOWER", 0, d / 2 + 5, 4.5, 8, .8, "#b9b6ad", "#2a2a2a");
  };

  /** Monumento ao Sapateiro: figuras de aço escuro, dois montantes cada uma e disco no lugar da cabeça. */
  const sapateiro = (L, w, d, k) => {
    const c = lin(0x2f3338); [[-5, 0, 8.2, 0], [-2.8, .3, 8.4, 0], [-.6, .6, 8.4, .02], [3.4, 1, 9.6, -.05], [6.4, 1.6, 14.5, -.12]].forEach(([u, v, h, tomba]) => {
      const e = h / 8.4, p = (a, b, z = 0) => L.P(u + a + b * tomba, v + z, b); for (const s of [-1, 1]) L.o.viga(p(s * .72 * e, -1), p(s * .5 * e, h * .8), .5 * e, c, .8 * e); L.o.viga(p(0, -.6), p(0, h * .3), 1.5 * e, c, .6 * e); L.o.viga(p(-.8 * e, h * .8), p(.8 * e, h * .8), .5 * e, c, .8 * e);
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, b = a + Math.PI / 6, r = .85 * e, q = (g, z) => p(Math.cos(g) * r, h * .8 + r * 1.2 + Math.sin(g) * r, z); for (const z of [-.2, .2]) L.o.face([p(0, h * .8 + r * 1.2, z), q(a, z), q(b, z)], [L.n[0] * z, 0, L.n[1] * z], c, LISO, [[0, 0], [1, 0], [1, 1]]); L.o.face([q(a, -.2), q(b, -.2), q(b, .2), q(a, .2)], [Math.cos(a) * L.t[0], Math.sin(a), Math.cos(a) * L.t[1]], c, LISO); }
    });
    L.bloco(0, 4.2, -.4, 2.6, 1.3, .5, C.pedra, PEDRA, 3); dizer(k, L, "MONUMENTO\nAO SAPATEIRO", 0, 4.45, .55, 2.1, .7, "#3b2f22", "#e9d9a8");
  };

  // ---------------------------------------------------------------- São Leopoldo
  /** Matriz Nossa Senhora da Conceição: neogótica amarelo-clara com torre oitavada no eixo da fachada. */
  const matriz = (L, w, d, k) => {
    const c = lin(0xf0e4ae), f = lin(0xfaf5df), p = lin(0x7d7468), F = d / 2, H = 14.5, a = w / 2; L.bloco(0, 0, 0, w, H, d, c); L.bloco(0, 0, 0, w + .5, 2, d + .5, p, PEDRA, 3); L.bloco(0, 0, H - .3, w + .6, .5, d + .6, f); L.placa(-a, a, F + .25, H + .2, H + 1.5, C.um, BALAUSTRE); aguasV(L, -a + .6, a - .6, -F, F - 5, H, 4, lin(0x9b8f82), TELHA, c, .1);
    for (const l of [-1, 1]) { L.lado(l, l * (a + .25), -F, F, H + .2, H + 1.5, C.um, BALAUSTRE); for (let i = 0; i <= 8; i++) { const v = -F + i * d / 8; L.bloco(l * (a + .35), v, 0, .9, H * .8, .9, c); pinaculo(L, l * (a + .25), v, H + .2, .55, 2.8, f); } serie(8, -F, F, v => jan(L, { l, u: l * a, v, h0: 4, w: 1.5, h: 7.4, tipo: "ogiva", cel: VITRAL }, f, .24)); }
    for (const u of [-a, -a * .44, a * .44, a]) { L.bloco(u, F + .3, 0, 1, H * .82, 1, c); pinaculo(L, u, F + .2, H + .2, .6, 3, f); } for (const s of [-1, 1]) { jan(L, { u: s * a * .72, v: F, h0: 4, w: 1.9, h: 8, tipo: "ogiva", cel: VITRAL }, f, .28); for (const e of [.58, .86]) pinaculo(L, s * a * e, F + .2, H + .2, .5, 2.4, f); }
    vao(L, { v: F, h0: 8.6, w: 3.6, h: 3.6, cor: c, cel: ROSACEA, off: .1 }); L.o.viga(L.P(-2.4, F + .5, 5.4), L.P(0, F + .5, 9), .4, f, .6); L.o.viga(L.P(2.4, F + .5, 5.4), L.P(0, F + .5, 9), .4, f, .6); jan(L, { v: F, h0: 4.6, w: 2.4, h: 2.9, tipo: "ogiva", cel: VITRAL, off: .1 }, f, .3); for (const s of [-1, 1]) L.bloco(s * 1.9, F + .4, 0, .7, 5.6, .8, f); vao(L, { v: F, h0: 0, w: 2.4, h: 4.2, cor: lin(0xe9e4d4), cel: PORTA, off: .16 });
    // torre oitavada em dois andares, coroa de pináculos e flecha com nervuras
    const v = F - 4.6, R = 4.5, oit = (r, h0, h, w2, a2) => { for (let i = 0; i < 8; i++) { const g = i * Math.PI / 4 + L.ang, q = L.P(0, v), cs = Math.cos(g), sn = Math.sin(g), ap = r * .925, m = (e, y, z = .06) => [q[0] + cs * (ap + z) - sn * e, L.y + y, q[2] + sn * (ap + z) + cs * e], og = (e, hh, z, cor, cel) => L.o.face([m(-e, h0, z), m(e, h0, z), m(e, h0 + hh * .72, z), m(e * .6, h0 + hh * .9, z), m(0, h0 + hh, z), m(-e * .6, h0 + hh * .9, z), m(-e, h0 + hh * .72, z)], [cs, 0, sn], cor, cel, [[0, 0], [1, 0], [1, .72], [.8, .9], [.5, 1], [.2, .9], [0, .72]]); og(w2 / 2 + .2, h + .25, .05, f, LISO); og(w2 / 2, h, .1, a2, a2 === C.escuro ? LISO : VITRAL); } };
    L.bloco(0, v, H, R * 2.1, 2.2, R * 2.1, c); L.gomo(0, v, R, H, R, H + 9, c); L.gomo(0, v, R + .35, H + 8.6, R + .35, H + 9.2, f); oit(R, H + 3.2, 4.4, 1.5, C.um); L.gomo(0, v, R * .95, H + 9.2, R * .95, H + 17, c); oit(R * .95, H + 10.4, 4.8, 1.5, C.escuro); L.gomo(0, v, R + .5, H + 16.6, R + .5, H + 17.4, f);
    for (let i = 0; i < 8; i++) { const g = i * Math.PI / 4 + Math.PI / 8; for (const [r, h, e] of [[R, H + 9, .55], [R + .2, H + 17.2, .6]]) pinaculo(L, Math.cos(g) * r, v + Math.sin(g) * r, h, e, 3, f); const n1 = L.P(Math.cos(g) * R * .82, v + Math.sin(g) * R * .82, H + 17.4), n2 = L.P(0, v, H + 28.5); L.o.viga([n1[0], n1[1], n1[2]], n2, .22, f); }
    for (let i = 0; i < 8; i++) { const g = i * Math.PI / 4, b = g + Math.PI / 4, z = (q, r, h) => L.P(Math.cos(q) * r, v + Math.sin(q) * r, h); L.o.face([z(g, R + .4, H + 17.4), z(b, R + .4, H + 17.4), z(b, R + .4, H + 18.7), z(g, R + .4, H + 18.7)], [Math.cos(g) * L.t[0] + Math.sin(g) * L.n[0], 0, Math.cos(g) * L.t[1] + Math.sin(g) * L.n[1]], C.um, BALAUSTRE); }
    L.gomo(0, v, R * .86, H + 17.4, .06, H + 28.6, c); L.cruz(0, v, H + 28.4, 2, C.escuro); escada(k, L, 0, F + .5, 6, p);
  };

  /** Estação de 1874 (Museu do Trem): madeira clara com sarrafos, telhado de ardósia, frontão rendado no meio. */
  const estacao = (L, w, d, k) => {
    const c = lin(0xe5e2d2), m = lin(0x9b8354), F = d / 2, H = 4.4, g = lin(0x7d8587), j = lin(0x6e5230); L.bloco(0, 0, 0, w, H, d, c, TABUA, 1.6); L.bloco(0, 0, 0, w + .1, 1.25, d + .1, c, LISO, 4); aguasU(L, -w / 2, w / 2, -F, F, H, 2.6, g, METAL, c, 1.3, 1.6);
    const nv = Math.max(6, Math.round(w / 3.4)); for (const s of [1, -1]) { for (let i = 0; i <= nv; i++) { const u = -w / 2 + i * w / nv; L.o.viga(L.P(u, s * (F + .06), 0), L.P(u, s * (F + .06), H), .2, m); L.o.viga(L.P(u, s * (F + .1), H - 1), L.P(u, s * (F + 1.2), H - .15), .12, m); } for (const h of [1.25, H - .1]) L.o.viga(L.P(-w / 2, s * (F + .06), h), L.P(w / 2, s * (F + .06), h), .18, m); serie(nv, -w / 2, w / 2, (u, i) => { if (s > 0 && Math.abs(u) < 1.4) return; jan(L, { l: s > 0 ? 0 : 2, u, v: s * F, h0: 1.4, w: 1.4, h: 2.3, cel: [9, 2], cor: j }, m, .14); }); for (let u = -w / 2 - 1; u < w / 2 + 1; u += .5) L.o.face([L.P(u, s * (F + 1.28), H - .55), L.P(u + .5, s * (F + 1.28), H - .55), L.P(u + .25, s * (F + 1.28), H - .95)], [L.n[0] * s, 0, L.n[1] * s], c, LISO, [[0, 0], [1, 0], [.5, 1]]); }
    // corpo central com telhado de frente e renda
    aguasV(L, -4.6, 4.6, 0, F + 1.4, H - .5, 3, g, METAL, null, .5, 1.6); L.o.face([L.P(-4.2, F + .2, H - .3), L.P(4.2, F + .2, H - .3), L.P(0, F + .2, H + 2.5)], [L.n[0], 0, L.n[1]], c, TABUA, [[0, 0], [5, 0], [2.5, 2]]); jan(L, { v: F + .2, h0: H - .2, w: 3, h: 1.6, tipo: "arco", cor: lin(0xd8cfa8), cel: TABUA }, m, .16);
    for (const s of [-1, 1]) { L.o.face([L.P(s * 5, F + 1.9, H - 1), L.P(s * 5, F + 1.9, H + .1), L.P(s * .1, F + 1.9, H + 3), L.P(s * 1.4, F + 1.9, H + 1.2)], [L.n[0], 0, L.n[1]], c, TABUA, [[0, 0], [0, 1], [3, 1], [3, 0]]); L.o.viga(L.P(s * 5.1, F + 1.95, H - .7), L.P(0, F + 1.95, H + 2.6), .16, m); for (let i = 0; i < 7; i++) L.gomo(s * (4.4 - i * .55), F + 1.98, .12, H - .4 + i * .33, .12, H - .2 + i * .33, m, LISO, 6); } L.gomo(0, F + 1.9, .1, H + 2.6, .02, H + 4, m, LISO, 4);
    vao(L, { v: F, h0: 0, w: 2, h: 2.9, cor: lin(0x3a2c1e), cel: PORTA, off: .12 }); L.o.face([L.P(-1.7, F + 1.5, 2.8), L.P(1.7, F + 1.5, 2.8), L.P(1.5, F, 3.5), L.P(-1.5, F, 3.5)], [L.n[0], 1, L.n[1]], lin(0x5d7c96), METAL); for (let i = 0; i < 3; i++) L.bloco(0, F + .3 + i * .32, -.18 * (i + 1) - 1, 2.6, 1, .36, C.pedra); dizer(k, L, "MUSEU DO TREM", -w * .3, F + .12, H - .75, 4.4, .5, "#3b2f22", "#efe6c8");
  };

  /** Casa do Imigrante (Casa da Feitoria): térrea e comprida, caiada, madeira escura e telhado baixo. */
  const casaImigrante = (L, w, d, k) => { enxaimelU({ andares: 1, cal: 0xeeece4, mad: 0x57291f, telha: 0x8d6a55, folhas: VENEZ_M, vaos: Math.max(6, Math.round(w / 3)), porta: 0x5a2a1e })(L, w, d); dizer(k, L, "CASA DO IMIGRANTE", 0, d / 2 + .2, 2.62, 4.2, .42, "#57291f", "#f2ead6"); };

  /** Museu Visconde de São Leopoldo: caixa moderna bege com panos de vidro e pórtico verde de quatro arcos. */
  const visconde = (L, w, d, k) => {
    const c = lin(0xd9d2b8), v = lin(0x3d6a4c), F = d / 2, H = 9; L.bloco(0, 0, 0, w, H, d, c); L.bloco(0, 0, H, w + .3, .4, d + .3, lin(0xc7c0a6)); for (const s of [-1, 1]) { jan(L, { u: s * w * .32, v: F, h0: 4.9, w: w * .26, h: 3.2 }, C.cinza, .1); vao(L, { u: s * w * .32, v: F, h0: .5, w: w * .26, h: 2.9 }); serie(4, -F, F, a => jan(L, { l: s, u: s * w / 2, v: a, h0: 4.9, w: d * .18, h: 2.4 }, C.cinza, .1)); }
    vao(L, { v: F, h0: 0, w: 7.6, h: 3.6, cor: lin(0x181c1b), cel: LISO }); for (let i = 0; i < 4; i++) { const u = -2.85 + i * 1.9; vao(L, { u, v: F + 1.5, h0: 2.2, w: 1.95, h: 2.1, cor: v, cel: LISO }); vao(L, { u, v: F + 1.55, h0: 0, w: 1.55, h: 3.7, tipo: "arco", cor: lin(0x141816), cel: LISO }); } for (let i = 0; i <= 4; i++) L.bloco(-3.8 + i * 1.9, F + 1.3, -.5, .3, 4.6, .5, v); L.bloco(0, F + .8, 4.2, 8, .5, 2.2, v);
    dizer(k, L, "Museu Histórico\nVisconde de São Leopoldo", 0, F + .1, 5.7, 6.6, 1.4, "#f4f3ee", "#2a2a2a"); for (const [e, a, cor] of [[1.6, 1.8, 0xc9a64a], [1.3, 1.5, 0x2f63a5], [.6, 1.4, 0xb23a30]]) vao(L, { v: F, h0: 6.7, w: e, h: a, tipo: "arco", cor: lin(cor), cel: LISO, off: .1 + a * .01 + (1.6 - e) * .05 });
  };

  /** Centro Comunitário da Unisinos: três andares de concreto, cobertura em zigue-zague e a torre de tijolo com o letreiro. */
  const unisinos = (L, w, d, k) => {
    const c = lin(0x8e8a80), F = d / 2, A = 3.7; L.bloco(0, 0, 0, w, 3 * A, d, lin(0x3a4046), VIDRO, 4); for (let j = 1; j <= 3; j++) L.bloco(0, 0, j * A - .5, w + 3.2, .75, d + 3.2, c); for (let j = 1; j < 3; j++) for (const s of [-1, 1]) L.o.viga(L.P(-w / 2 - 1.5, s * (F + 1.55), j * A + 1.2), L.P(w / 2 + 1.5, s * (F + 1.55), j * A + 1.2), .08, lin(0x4b6275));
    const n = Math.max(6, Math.round(w / 6)); for (let i = 0; i <= n; i++) for (const s of [-1, 1]) L.bloco(-w / 2 + i * w / n, s * (F + .9), -.5, .55, 3 * A, .9, c); for (let i = 0; i < n; i++) { const a = -w / 2 - 1.2 + i * (w + 2.4) / n, e = (w + 2.4) / n; for (const s of [0, 1]) L.o.face([L.P(a + s * e / 2, -F - 2.2, 3 * A + .3 + s * 1.7), L.P(a + s * e / 2, F + 2.2, 3 * A + .3 + s * 1.7), L.P(a + (s + 1) * e / 2, F + 2.2, 3 * A + 2 - s * 1.7), L.P(a + (s + 1) * e / 2, -F - 2.2, 3 * A + 2 - s * 1.7)], [L.t[0] * (s ? 1 : -1) * .5, 1, L.t[1] * (s ? 1 : -1) * .5], lin(0xe2e2dc), LISO); for (const s of [-1, 1]) L.o.face([L.P(a, s * (F + 1.6), 3 * A + .2), L.P(a + e, s * (F + 1.6), 3 * A + .2), L.P(a + e / 2, s * (F + 1.6), 3 * A + 1.9)], [L.n[0] * s, 0, L.n[1] * s], lin(0x55524b), LISO, [[0, 0], [1, 0], [.5, 1]]); }
    const T = 14.6; L.bloco(0, F + 3, -.6, 7, T, 6, lin(0xb0573f), TIJOLO, 2); vao(L, { u: -1.4, v: F + 6, h0: .4, w: 3.6, h: 11, cor: C.um }); L.bloco(-1.4, F + 6.1, 11.4, 4.2, 2.6, .3, lin(0x1c2a4a)); dizer(k, L, "UNISINOS", -1.4, F + 6.28, 12.6, 3.9, 1.2, "#1c2a4a", "#ffffff");
  };

  /** Monumento do Centenário da Imigração (1824–1924): torre de tijolo e pedra escura com a figura de bronze. */
  const imigrante1924 = (L, w, d, k) => {
    const c = lin(0x7c3c2a), p = lin(0x6b5a52); for (const [a, h0, h] of [[7.4, -1, 1.6], [6.6, .6, 1.2], [5.8, 1.8, 1]]) L.bloco(0, 0, h0, a, h, a * .85, p, PEDRA, 2); L.gomo(0, 0, 3.5, 2.8, 3, 12.6, c, TIJOLO, 4); for (const s of [-1, 1]) L.o.viga(L.P(s * 2.2, 1.9, 2.8), L.P(s * 1.95, 1.75, 12.6), .8, p, .7); for (const [a, h0, h] of [[5.2, 12.4, .6], [5.8, 13, .7], [4.6, 13.7, .8], [3.2, 14.5, .6]]) L.bloco(0, 0, h0, a, h, a * .9, lin(0x4a2a22), PEDRA, 2);
    dizer(k, L, "DEN VÄTERN\nZUM\nGEDÄCHTNIS", 0, 2.5, 9.4, 2.4, 2.2, "#7c3c2a", "#f3ece0"); dizer(k, L, "1824        1924", 0, 2.62, 7.4, 3.8, .55, "#7c3c2a", "#f3ece0"); const b = lin(0x33403a); L.bloco(0, 3, 2.8, 1.5, .7, 1, p, PEDRA, 2); L.gomo(0, 3, .46, 3.5, .32, 5, b); L.gomo(0, 3, .4, 5, .26, 5.9, b); L.gomo(0, 3, .2, 5.9, .2, 6.35, b); for (const s of [-1, 1]) L.o.viga(L.P(s * .4, 3, 5.7), L.P(s * .15, 3.4, 5), .2, b);
  };

  // ---------------------------------------------------------------- Universidade Feevale, Câmpus II
  /** Prédios do câmpus: painéis de concreto lavado, faixas de janelas entre pilares e a platibanda na cor que dá nome ao prédio. Segue o contorno exato do mapa. */
  const campus = (nome, cor, andares, op = {}) => q => k => {
    const o = obra(k), m = q.m, n = m.n[0], P = Array.from({ length: n }, (_, i) => [m.p[i * 2], m.p[i * 2 + 1]]), hs = P.map(p => k.solo(p[0], p[1])), y = Math.max(...hs) + .15, y0 = Math.min(...hs) - 1, A = 3.7, H = y + andares * A;
    const pa = lin(op.parede ?? 0x9b8374), pi = lin(op.pilar ?? 0xb9b0a4), fx = lin(cor); let area = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    let maior = 0, ml = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, v = l + 12 * Math.max(0, ((x - q.c[0]) * q.n[0] + (z - q.c[1]) * q.n[1]) / 10); if (v > ml) { ml = v; maior = i; } }
    for (let i = 0; i < n; i++) {
      const a = P[i], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .3) continue;
      const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], s = Math.sign(area), N = [u[1] * s, -u[0] * s], ang = Math.atan2(u[1], u[0]), Q = (d, f, h) => [a[0] + u[0] * d + N[0] * f, h, a[1] + u[1] * d + N[1] * f];
      const pano = (d0, d1, f, h0, h1, c, cel, eu = 3, ev = 3) => o.face([Q(d0, f, h0), Q(d1, f, h0), Q(d1, f, h1), Q(d0, f, h1)], [N[0], 0, N[1]], c, cel, [[0, 0], [(d1 - d0) / eu, 0], [(d1 - d0) / eu, (h1 - h0) / ev], [0, (h1 - h0) / ev]]);
      pano(0, l, 0, y0, H + .1, pa, LISO); const np = Math.max(1, Math.round(l / 4.6)), e = l / np;
      if (l > 3) for (let j = 0; j < andares; j++) for (let g = 0; g < np; g++) { const d0 = g * e + .3, d1 = (g + 1) * e - .3, h = y + j * A; if (i === maior && !j && Math.abs(g - (np - 1) / 2) < .6) { pano(d0, d1, .07, h, h + 3, C.escuro, VIDRO, d1 - d0, 3); continue; } pano(d0, d1, .06, h + 1.05, h + 3.05, C.um, VIDRO, 2.3, 2); const w = Q((d0 + d1) / 2, .12, 0); o.caixa(w[0], h + .9, w[2], d1 - d0, .16, .36, ang, pi, LISO, 4); }
      if (l > 3) for (let g = 0; g <= np; g++) { const w = Q(Math.min(l - .2, Math.max(.2, g * e)), .14, 0); o.caixa(w[0], y0, w[2], .46, H - y0, .5, ang, pi, LISO, 4); }
      const c = Q(l / 2, .2, 0); o.caixa(c[0], H, c[2], l + .8, 1.7, .5, ang, fx, LISO, 4); if (op.faixas) for (let j = 1; j < andares; j++) o.caixa(c[0], y + j * A - .25, c[2], l + .5, .6, .4, ang, fx, LISO, 4);
      if (i === maior) { const w = Q(l / 2, 2.2, 0); o.caixa(w[0], y + 3.1, w[2], 6, .22, 4.6, ang, C.branco, METAL, 3); for (const g of [-2.6, 2.6]) { const t = Q(l / 2 + g, 4.1, 0); o.viga([t[0], y - 1, t[2]], [t[0], y + 3.1, t[2]], .16, lin(0x2f6b4c)); } const t = Q(l / 2, .5, 0); if (l > 9) placa(k, nome, t[0], H + .85, t[2], N, Math.min(9, 2 + nome.length * .5), 1, "#" + cor.toString(16).padStart(6, "0"), op.tinta ?? "#ffffff"); }
    }
    const t = m.t; for (let i = 0; i < t.length; i += 3) { const v = [t[i], t[i + 1], t[i + 2]].map(j => [m.p[j * 2], H + .6, m.p[j * 2 + 1]]); o.face([v[0], v[1], v[2], v[2]], [0, 1, 0], lin(0x8f8e88), LISO); }
    if (op.casa !== undefined) { const j = Math.floor(t.length / 6) * 3, x = (m.p[t[j] * 2] + m.p[t[j + 1] * 2] + m.p[t[j + 2] * 2]) / 3, z = (m.p[t[j] * 2 + 1] + m.p[t[j + 1] * 2 + 1] + m.p[t[j + 2] * 2 + 1]) / 3, g = Math.atan2(-q.n[0], q.n[1]); o.caixa(x, H + .4, z, 6, 3.4, 5, g, lin(op.casa), LISO, 4); o.caixa(x, H + 3.6, z, 2.4, 2.2, 2.4, g, lin(op.casa), LISO, 4); }
    o.malha(k.material);
  };
  /** Teatro Feevale: brise marrom, pele de vidro e a torre de pedra com o nome, com a caixa do palco ao fundo. */
  const teatro = (L, w, d, k) => {
    const H = 17, F = d / 2, cz = lin(0xd3d4d2), pd = lin(0xa3836c), br = lin(0x6a4234); L.bloco(0, -1.5, 0, w, H, d - 3, cz); L.bloco(0, -1.5, H, w + .4, .5, d - 2.6, lin(0xb8bab8)); L.bloco(w * .02, -d * .2, H, w * .5, 9, d * .42, lin(0xb4bcc0)); vao(L, { u: w * .02, v: -d * .2 + d * .21, h0: H + 1.2, w: w * .46, h: 5.4, cor: lin(0x9ed0ee) });
    const a = -w * .3, b = -w * .02, c = w * .14, e = w * .36; for (let h = .8; h < H - .6; h += .62) L.bloco((a + b) / 2, F + .8, h, b - a, .26, .5, br); for (let i = 0; i <= 5; i++) L.bloco(a + (b - a) * i / 5, F + .5, -.5, .4, H + .4, .4, br); L.bloco((a + b) / 2, F - .4, 0, b - a, H - .4, .8, lin(0x3b3230));
    for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) vao(L, { u: b + (c - b) * (i + .5) / 4, v: F - 1.5, h0: .2 + j * 3.3, w: (c - b) / 4 - .06, h: 3.24, cor: j % 2 ? C.um : lin(0xd9c2ee), off: .1 }); L.bloco((c + e) / 2, F - 1, -.5, e - c, H + 2.6, 5, pd, PEDRA, 1.6); dizer(k, L, "TEATRO FEEVALE", (c + e) / 2, F + 1.6, H - .9, (e - c) * .86, 1.5, "#a3836c", "#ffffff");
    L.bloco((a + b) / 2, F + 3, 4, b - a + 1, .3, 5, lin(0x8f9294), METAL, 3); for (let i = 0; i < 4; i++) L.bloco(a + (b - a) * (i + .5) / 4, F + 5.2, -.6, .26, 4.6, .26, lin(0x8f9294)); for (let i = 0; i < 4; i++) vao(L, { u: a + (b - a) * (i + .5) / 4, v: F + .1, h0: 0, w: (b - a) / 4 - .5, h: 3.4 });
    for (const [u, z] of [[-w * .41, 5], [w * .43, 3]]) serie(z, 1.6, H - 1, h => vao(L, { u, v: F - 1.5, off: .06, h0: h, w: w * .13, h: 1.5 }));
  };

  // ---------------------------------------------------------------- Campo Bom
  const AM = lin(0xd9981f), AZ = lin(0x1f4f8f), LJ = lin(0xc4552f);
  /** Mirante João Arlindo Hilgert: a chaminé de tijolo com plataforma e estrela no topo. */
  const mirante = (L, w, d, k) => {
    const c = lin(0xb9663d), H = 24; L.gomo(0, 0, 3.4, -1, 3.2, .8, C.pedra, PEDRA, 16); for (let i = 0; i < 8; i++) { const r = h => 3.05 - h / H * .95; L.gomo(0, 0, r(i * 3), i * 3 + .3, r(i * 3 + 3), i * 3 + 3.3, c, [12, 0], 16); }
    vao(L, { v: 2.95, h0: .2, w: 1.5, h: 2.6, tipo: "arco", cor: AZ, cel: PORTA, off: .12 }); L.gomo(0, 0, 2.2, H, 3.3, H + 1.1, c, LISO, 16); L.gomo(0, 0, 3.4, H + 1.1, 3.4, H + 1.4, C.pedra, LISO, 16); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, b = a + Math.PI / 12, p = (g, h) => L.P(Math.cos(g) * 3.25, Math.sin(g) * 3.25, H + h); L.o.viga(p(a, 1.4), p(a, 2.6), .07, AZ); for (const h of [2, 2.6]) L.o.viga(p(a, h), p(b, h), .08, AZ); }
    L.gomo(0, 0, 1.7, H + 1.4, 1.7, H + 4, lin(0x4f5f6c), VIDRO, 12); L.gomo(0, 0, 2.1, H + 4, 2.1, H + 4.3, c, LISO, 12); L.gomo(0, 0, 2, H + 4.3, .3, H + 5.2, c, LISO, 12); L.gomo(0, 0, .12, H + 5.2, .08, H + 7.6, C.aco, LISO, 6); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? 1.1 : 2; L.o.viga(L.P(0, 0, H + 7.2), L.P(Math.cos(a) * q, 0, H + 7.2 + Math.sin(a) * q), .1, C.branco); L.o.viga(L.P(0, 0, H + 7.2), L.P(0, Math.cos(a) * q, H + 7.2 + Math.sin(a) * q), .1, C.branco); }
  };

  /** Fachada da Fábrica de Calçados Vetter & Irmãos, 1918, com a colunata que corre atrás dela. */
  const portal = (L, w, d, k) => {
    const b = C.branco, W = 16, e = .7, muro = (u0, u1, h0, h1, cor = AM) => L.bloco((u0 + u1) / 2, 0, h0, u1 - u0, h1 - h0, e, cor);
    // lados: vão de janela; miolo: três portas e, acima, três janelas vazadas
    for (const s of [-1, 1]) { const m = (a, c2, h0, h1, cor) => muro(Math.min(s * a, s * c2), Math.max(s * a, s * c2), h0, h1, cor); m(4.4, 7.7, -.6, 1.5); m(4.4, 5.3, 1.5, 4.6); m(6.9, 7.7, 1.5, 4.6); m(4.4, 7.7, 4.6, 7.3); m(7.6, 8.1, -.6, 7.5, b); m(4, 4.6, -.6, 10.4, b); m(5.2, 7, .3, .9, b); m(5, 5.35, 1.5, 4.9, b); m(6.85, 7.2, 1.5, 4.9, b); m(4.9, 7.3, 4.6, 4.95, b); m(5, 7.2, 6.1, 6.8, b); for (let i = 0; i < 5; i++) L.bloco(s * (4.9 + i * .62), 0, 5.4, .3, .5, e + .1, b);
      // curva que desce do miolo para os lados
      const per = [[4.4, 10.2], [4.9, 9], [5.6, 8.2], [6.6, 7.7], [7.8, 7.5], [7.8, 7.3], [4.4, 7.3]]; for (const z of [-1, 1]) for (let i = 0; i < 4; i++) L.o.face([L.P(s * per[i][0], z * e / 2, per[i][1]), L.P(s * per[i + 1][0], z * e / 2, per[i + 1][1]), L.P(s * per[i + 1][0], z * e / 2, 7.3), L.P(s * per[i][0], z * e / 2, 7.3)], [L.n[0] * z, 0, L.n[1] * z], AM, LISO); for (let i = 0; i < 4; i++) L.o.viga(L.P(s * per[i][0], 0, per[i][1]), L.P(s * per[i + 1][0], 0, per[i + 1][1]), .32, b, e + .3); L.gomo(s * 7.85, 0, .3, 7.5, .3, 8.1, b); L.gomo(s * 4.3, 0, .3, 10.6, .3, 11.2, b);
      m(1.35, 1.9, -.6, 10.3, b); m(3.7, 4.1, -.6, 5, AM); }
    muro(-4.1, 4.1, 4.4, 7.7); muro(-4.1, 4.1, 9.3, 10.3); for (const u of [-2.85, 0, 2.85]) { for (const s of [-1, 1]) muro(u + s * 1.02 - .2, u + s * 1.02 + .2, 7.7, 9.3); L.bloco(u, 0, 5.5, 1.7, .2, e + .12, b); L.bloco(u, 0, 6.1, 1.7, .2, e + .12, b); for (const s of [-1, 1]) L.bloco(u + s * .8, 0, 5.5, .2, .8, e + .12, b); for (let i = 0; i < 4; i++) L.bloco(u - .75 + i * .5, 0, 6.8, .28, .55, e + .1, b); L.bloco(u, 0, 7.4, 2.2, .22, e + .14, b); } L.bloco(0, 0, 10.3, 9.2, .35, e + .4, b);
    // coroamento redondo com o letreiro
    const arco = r => { const q = [[-r, 0], [r, 0]]; for (let i = 0; i <= 10; i++) { const g = i * Math.PI / 10; q.push([Math.cos(g) * r, 1.1 + Math.sin(g) * r]); } return q; }; for (const [r, z, cor] of [[2, e / 2, b], [1.75, e / 2 + .04, AM]]) for (const s of [-1, 1]) { const q = arco(r); L.o.face(q.map(([u, h]) => L.P(u, s * z, 10.65 + h)), [L.n[0] * s, 0, L.n[1] * s], cor, LISO, q.map(([u, h]) => [u / 4 + .5, h / 4])); } for (let i = 0; i < 10; i++) { const g = i * Math.PI / 10, h = g + Math.PI / 10; L.o.viga(L.P(Math.cos(g) * 2, 0, 11.75 + Math.sin(g) * 2), L.P(Math.cos(h) * 2, 0, 11.75 + Math.sin(h) * 2), .24, b, e + .3); } for (const s of [-1, 1]) L.o.viga(L.P(s * 3.6, 0, 10.8), L.P(s * 2, 0, 11.9), .5, AM, e);
    dizer(k, L, "FÁBRICA DE CALÇADOS\n1918\nVETTER E IRMÃOS", 0, e / 2 + .06, 11.7, 2.9, 1.5, "#d9981f", "#fff6dc");
    // colunata: postes amarelos altos dos dois lados, tesouras e telhado baixo no meio
    const N = 9, V = i => -3 - i * 5; for (let i = 0; i < N; i++) { for (const s of [-1, 1]) L.gomo(s * 4.4, V(i), .42, -.6, .42, 10.6, AM, LISO, 10); for (const [a, h, c2, h2] of [[-4.4, 5, 4.4, 5], [-4.4, 5, 0, 7.2], [4.4, 5, 0, 7.2], [0, 5, 0, 7.2], [-2.2, 5, 0, 7.2], [2.2, 5, 0, 7.2]]) L.o.viga(L.P(a, V(i), h), L.P(c2, V(i), h2), .13, C.acoE); }
    aguasV(L, -4.8, 4.8, V(N - 1), V(0), 5.1, 2.3, lin(0xc9ccc9), METAL, null, .3);
  };

  /** Palco do Largo: paredão laranja com janelas vazadas, marquise preta redonda e o muro azul curvo com vãos. */
  const palco = (L, w, d) => {
    const pre = lin(0x22282e); L.bloco(0, -2, -.8, 15, 1.9, 8, pre); L.bloco(0, -6, 1, 15, 8.6, .5, lin(0x1c3a66)); for (const s of [-1, 1]) L.bloco(s * 7.5, -2.5, 0, .6, 9.2, 7.4, LJ);
    for (let i = 0; i < 10; i++) { const g = i * Math.PI / 10, h = g + Math.PI / 10, p = (a, y) => L.P(Math.cos(a) * 8.2, -2 + Math.sin(a) * 6, y); L.o.face([p(g, 8.4), p(h, 8.4), p(h, 10.2), p(g, 10.2)], [L.n[0] * Math.sin(g + .15) + L.t[0] * Math.cos(g + .15), 0, L.n[1] * Math.sin(g + .15) + L.t[1] * Math.cos(g + .15)], pre, LISO); for (const y of [8.4, 10.2]) L.o.face([L.P(0, -2, y), p(g, y), p(h, y)], [0, y > 9 ? 1 : -1, 0], pre, LISO, [[0, 0], [1, 0], [1, 1]]); }
    // paredão laranja que cresce para a direita
    const x0 = 7.8, seg = 6; for (let i = 0; i < seg; i++) { const a = x0 + i * 3.4, h = 9.4 + i * .75, v = [2.2, 2.2, 2.4, 2.6, 3, 4.6][i], hj = i === 5 ? 3.4 : 5.4; L.bloco(a + 1.7, 1.4, -.6, 3.45, hj + .6, .7, LJ); L.bloco(a + 1.7, 1.4, hj + v, 3.45, h - hj - v, .7, LJ); for (const s of [0, 1]) L.bloco(a + (s ? 3.05 : .35), 1.4, hj, .72, v, .7, LJ); }
    // muro azul curvo à esquerda
    for (let i = 0; i < 9; i++) { const g = Math.PI * .5 + i * .16, h = g + .16, R = 17, p = (a, y, r = R) => L.P(-7.8 + Math.cos(a) * r, -14 + Math.sin(a) * r, y), nn = [L.t[0] * Math.cos(g) + L.n[0] * Math.sin(g), 0, L.t[1] * Math.cos(g) + L.n[1] * Math.sin(g)], cor = lin(0x64799a); for (const s of [1, -1]) { const r = R + s * .25, nz = nn.map(q => q * s), fx = (a, b, y0, y1) => L.o.face([p(a, y0, r), p(b, y0, r), p(b, y1, r), p(a, y1, r)], nz, cor, LISO); if (i % 2) { fx(g, h, -.6, 4.2); fx(g, h, 6.8, 8.6); fx(g, g + .03, 4.2, 6.8); fx(h - .03, h, 4.2, 6.8); } else fx(g, h, -.6, 8.6); } L.o.viga(p(g, 8.6), p(h, 8.6), .5, cor); }
  };

  /** Resto do Largo: mandala no piso, bicicleta vermelha e o marco de pedra com o nome da cidade. */
  const largo = k => {
    const o = obra(k), cx = 7368, cz = -866, y = (x, z) => k.solo(x, z) + .045, R = 14, disco = (r0, r1, cor, h, a0 = 0, a1 = Math.PI * 2, n = 40) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, q = (g, r) => { const x = cx + Math.cos(g) * r, z = cz + Math.sin(g) * r; return [x, y(x, z) + h, z]; }; for (let r = r0; r < r1 - .01; r += 2) { const e = Math.min(r1, r + 2); o.face(r < .01 ? [q(a, e), q(b, e), q(b, 0)] : [q(a, r), q(b, r), q(b, e), q(a, e)], [0, 1, 0], cor, LISO, [[0, 0], [1, 0], [1, 1], [0, 1]]); } } };
    const bege = lin(0xd9cfae), verde = lin(0x7d9a86), azul = lin(0x3f74a8), lar = lin(0xc98a3f), vinho = lin(0x7a3b38), grafite = lin(0x54565a); disco(10, R, bege, 0); disco(3, 10, verde, 0); disco(0, 3, grafite, .012); for (const r of [1, 2]) disco(r, r + .3, bege, .02);
    for (let i = 0; i < 4; i++) { const g = i * Math.PI / 2 + .6, p = (a, r) => { const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; return [x, y(x, z) + .025, z]; }; o.face([p(g - .3, 3), p(g, 12.6), p(g + .3, 3)], [0, 1, 0], azul, LISO, [[0, 0], [1, 1], [1, 0]]); o.face([p(g, 3), p(g, 12.6), p(g + .3, 3)], [0, 1, 0], lin(0xa8c6de), LISO, [[0, 0], [1, 1], [1, 0]]); for (const s of [-1, 1]) o.face([p(g + s * .12, 10.3), p(g + s * .32, 11.2), p(g + s * .2, 13.2), p(g + s * .06, 12.8)], [0, 1, 0], lar, LISO); const h = g + Math.PI / 4; for (let j = 0; j < 10; j++) { const a = j * .628, b = a + .628, q = t => { const x = cx + Math.cos(h) * 12 + Math.cos(t) * 1.5, z = cz + Math.sin(h) * 12 + Math.sin(t) * 1.5; return [x, y(x, z) + .03, z]; }, x = cx + Math.cos(h) * 12, z = cz + Math.sin(h) * 12; o.face([[x, y(x, z) + .03, z], q(a), q(b)], [0, 1, 0], vinho, LISO, [[0, 0], [1, 0], [1, 1]]); } }
    // bicicleta de tubo vermelho
    const V = lin(0xc41f2a), bx = 7376, bz = -838, by = k.solo(bx, bz), dir = [.49, -.87], P = (a, h) => [bx + dir[0] * a, by + h, bz + dir[1] * a], arco = (c, h, r, a, b) => { for (let i = 0; i < 14; i++) { const g = a + (b - a) * i / 14, e = a + (b - a) * (i + 1) / 14; o.viga(P(c + Math.cos(g) * r, h + Math.sin(g) * r), P(c + Math.cos(e) * r, h + Math.sin(e) * r), .17, V); } };
    arco(-1.6, 1.25, 1.15, Math.PI, Math.PI * 2.35); arco(1.5, 2, 1.9, Math.PI * .5, Math.PI * 1.98); arco(1.4, 1.6, 3.2, Math.PI * .52, Math.PI * 1.02); for (const [a, b, c, d] of [[1.5, 1.9, 1.5, 5.6], [.2, 5.4, 2.6, 5.7], [-1.2, 5, -.2, 4.7], [-.6, 1.3, -1.8, 1.3], [.9, 4.7, 1.5, 4.7]]) o.viga(P(a, b), P(c, d), .17, V);
    // marco de pedra "CAMPO BOM"
    const mx = 7392, mz = -874, my = k.solo(mx, mz), g = [.87, .49], L = local(o, mx, mz, g, my); L.o = o; L.bloco(-1.6, 0, -.6, 1.7, 5, 1.2, lin(0x6d6a66), PEDRA, 1.6); L.bloco(.7, .1, 2, 4.6, 1.2, .8, lin(0x595653), PEDRA, 2); placa(k, "CAMPO BOM", ...L.P(.7, .52, 2.6), g, 4.2, .9, "#595653", "#d6d2c8");
    o.malha(k.material);
  };

  /** Cinema Imperial (1935): art déco creme, esquina arredondada e corpo comprido. */
  const cinema = (L, w, d) => {
    const c = lin(0xe7e2d4), f = lin(0xcfc8b6), F = d / 2, H = 9.6; L.bloco(0, 0, 0, w, H * .82, d, c); const r = Math.min(3.6, w * .3), u = -w / 2 + r, v = F - r; L.gomo(u, v, r * 1.04, 0, r * 1.04, H, c, LISO, 20); L.bloco(u + 3.4, F - 3, 0, 7, H - .5, 6, c); for (const h of [3.2, 6.2, H - .4]) { L.gomo(u, v, r * 1.09, h, r * 1.09, h + .28, f, LISO, 20); L.bloco(u + 3.4, F - 3, h, 7.1, .28, 6.2, f); } for (const h of [4.1, 7]) serie(3, u + .8, u + 6.6, a => jan(L, { u: a, v: F, h0: h, w: 1.3, h: 1.2 }, f, .1)); serie(Math.max(3, Math.round(w / 3.4)), -w / 2 + 7.5, w / 2, a => { jan(L, { u: a, v: F, h0: 4.6, w: 1.4, h: 1.6 }, f, .1); vao(L, { u: a, v: F, h0: .3, w: 2.2, h: 2.6 }); L.bloco(a + 1.6, F + .1, 0, .4, H * .82, .3, f); }); vao(L, { u: u + 2, v: F, h0: 0, w: 2.6, h: 2.8 });
  };

  /** Villa Ella: casa creme de dois pisos, frente arredondada, varanda com colunas e beiral escuro. */
  const villaElla = (L, w0, d0) => {
    const w = Math.min(w0, 13), d = Math.min(d0, 13), c = lin(0xeedfcb), f = lin(0xf8efe2), F = d / 2, H = 7.6, t = lin(0xb0452f); L.bloco(0, -1, 0, w, H, d - 2, c); L.gomo(-w * .24, F - 2, w * .27, 0, w * .27, H, c, LISO, 14); for (const h of [3.3, 4.4]) L.gomo(-w * .24, F - 2, w * .285, h, w * .285, h + .25, f, LISO, 14); aguas4(L, -w / 2, w / 2, -F, F - 1, H, 2.2, lin(0x6a3a2c), TELHA, .9); L.gomo(-w * .24, F - 2, w * .36, H - .1, w * .36, H + .25, lin(0x2d3237), LISO, 14); L.bloco(0, -.5, H - .15, w + 1.9, .28, d + .8, lin(0x2d3237)); for (const a of [-.35, 0, .35]) { const q = -w * .24 + a * w * .5; vao(L, { u: q, v: F - 2 + w * .255 - Math.abs(a) * .9, h0: 5, w: 1.15, h: 1.7 }); vao(L, { u: q, v: F - 2 + w * .255 - Math.abs(a) * .9, h0: 1, w: 1.15, h: 1.6 }); }
    L.bloco(w * .27, F - 1, 3.4, w * .42, .4, 2.6, f); L.placa(w * .06, w * .48, F + .32, 3.8, 4.7, f, LISO); for (const u of [w * .09, w * .45]) { L.gomo(u, F, .24, 0, .22, 3.4, f, LISO, 10); L.gomo(u, F, .22, 4.6, .2, H, f, LISO, 10); } vao(L, { u: w * .27, v: F - 2, h0: 3.8, w: 2.6, h: 2.6, cor: C.escuro, cel: LISO }); vao(L, { u: w * .27, v: F - 2, h0: 0, w: 1.6, h: 2.6 }); for (let i = 0; i < 4; i++) L.bloco(w * .27, F + .6 + i * .34, -.18 * (i + 1) - .8, 2.6, .8, .36, t);
  };

  // ---------------------------------------------------------------- Ivoti e Estância Velha
  /** Antiga igreja de São Pedro Apóstolo: reboco gasto, rosácea, porta em arco e torre única com flecha. */
  const saoPedro = (L, w0, d, k) => {
    const w = Math.min(w0, 15), c = lin(0xb08763), e = lin(0x7b5240), F = d / 2, H = 10, tw = 4.6, v = F - tw / 2 - .4, fl = lin(0x6a3f33); L.bloco(0, 0, 0, w, H, d, c); L.bloco(0, 0, 0, w + .4, 1.1, d + .4, lin(0x5e4a3d), PEDRA, 3); L.bloco(0, 0, H - .35, w + .7, .45, d + .7, e); aguasV(L, -w / 2, w / 2, -F, F - 1, H, 4.6, C.telha, TELHA, c, .3); L.o.face([L.P(-w / 2, F + .02, H), L.P(w / 2, F + .02, H), L.P(0, F + .02, H + 5)], [L.n[0], 0, L.n[1]], c, LISO, [[0, 0], [2, 0], [1, 1]]); for (const s of [-1, 1]) L.o.viga(L.P(s * (w / 2 + .3), F, H), L.P(0, F, H + 5.3), .5, e, .7);
    for (const l of [-1, 1]) { for (let i = 0; i <= 5; i++) { const a = -F + i * d / 5; L.bloco(l * w / 2, a, 0, .8, H + .4, .9, e); pinaculo(L, l * w / 2, a, H + .1, .8, 2, e); } serie(5, -F, F, (a, i) => jan(L, { l, u: l * w / 2, v: a, h0: 3, w: 1.7, h: 4.6, tipo: "arco", cor: i % 2 ? lin(0x3a2f28) : lin(0xb9c0c0), cel: i % 2 ? LISO : [9, 2] }, e, .28)); jan(L, { u: l * w * .33, v: F, h0: 3.2, w: 1.3, h: 3.4, tipo: "arco", cor: lin(0x3a2f28), cel: LISO }, e, .24); L.bloco(l * w * .2, F + .05, 0, .6, H + 1, .5, e); }
    vao(L, { v: F, h0: 8.1, w: 3, h: 3, cor: c, cel: ROSACEA, off: .12 }); jan(L, { v: F, h0: 0, w: 2.6, h: 6, tipo: "arco", cor: lin(0x2b2320), cel: LISO }, e, .4); vao(L, { v: F, h0: 0, w: 2.4, h: 3.4, cor: lin(0xe8e6e0), cel: LISO, off: .16 }); L.bloco(0, v, H, tw, 7, tw, c); L.bloco(0, v, H + 6.8, tw + .7, .5, tw + .7, e); L.bloco(0, v, H + 7.3, tw * .86, 5.6, tw * .86, c); L.bloco(0, v, H + 12.8, tw + .3, .5, tw + .3, e);
    for (const l of [0, 1, -1, 2]) for (const s of [-1, 1]) { const g = tw * .43, a = s * .85; jan(L, { ...(l === 0 ? { u: a, v: v + g } : l === 2 ? { l, u: a, v: v - g } : { l, u: l * g, v: v + a }), h0: H + 8.1, w: .95, h: 3.7, tipo: "arco", cor: C.escuro, cel: LISO }, e, .16); } for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { L.bloco(a * tw * .44, v + b * tw * .44, H, .6, 13, .6, e); pinaculo(L, a * tw * .5, v + b * tw * .5, H + 13.2, .6, 2.6, e); } L.gomo(0, v, tw * .52, H + 13.2, .05, H + 23, fl, METAL, 8); L.cruz(0, v, H + 22.8, 1.8, C.escuro); escada(k, L, 0, F + .5, 5, lin(0x7b5a48));
  };

  /** Monumento ao Curtidor: tronco de pirâmide branco com placas e a figura dourada em cima. */
  const curtidor = (L, w, d, k) => {
    const o = lin(0xc08a3c); L.bloco(0, 0, -.6, 5.4, .75, 5.4, lin(0x8a5b49), PEDRA, 2); L.gomo(0, 0, 3, .15, 1.9, 3.3, lin(0xe9ebec), LISO, 4); for (const s of [-1, 1]) vao(L, { u: s * .75, v: 1.72, h0: 1.3, w: 1, h: 1, cor: o, cel: LISO, off: .16 }); L.bloco(0, 0, 3.3, 2, .3, 1.5, o); L.gomo(-.2, 0, .42, 3.6, .34, 4.3, o); L.o.viga(L.P(-.2, 0, 4.2), L.P(.35, .1, 4.95), .55, o); L.gomo(.55, .15, .2, 4.95, .2, 5.4, o); for (const s of [-1, 1]) { L.o.viga(L.P(.3, s * .3, 4.8), L.P(.95, s * .25, 4), .2, o); L.o.viga(L.P(-.2, s * .25, 4), L.P(-.9, s * .3, 3.7), .26, o); } L.o.viga(L.P(.5, 0, 3.6), L.P(1, 0, 4.1), .5, o, .9); dizer(k, L, "AO CURTIDOR", 0, 2.75, .02, 2.2, .3, "#8a5b49", "#f2e3c2");
  };

  const belvedere = (L, w, d, k) => { const b = C.branco; L.bloco(0, 0, -.8, 9, 1, 6, C.pedra, PEDRA, 2); for (let i = -4; i <= 4; i++) L.o.viga(L.P(i * 1.1, -2.9, .2), L.P(i * 1.1, -2.9, 1.3), .09, C.escuro); L.o.viga(L.P(-4.4, -2.9, 1.3), L.P(4.4, -2.9, 1.3), .1, C.escuro); L.bloco(3, 2.2, .2, 2.6, 1.7, .16, b); dizer(k, L, "Belvedere", 3, 2.3, 1.2, 2.3, .8, "#f4f4f2", "#7a5a44"); };

  // ---------------------------------------------------------------- pontes históricas
  const passoPonte = q => { const p = []; for (let i = 0; i < q.eixo.length; i += 2) p.push([q.eixo[i], q.eixo[i + 1]]); const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { fim: s.at(-1), em(d) { let i = 1; while (i < p.length - 1 && s[i] < d) i++; const f = (d - s[i - 1]) / (s[i] - s[i - 1] || 1), u = [(p[i][0] - p[i - 1][0]) / (s[i] - s[i - 1] || 1), (p[i][1] - p[i - 1][1]) / (s[i] - s[i - 1] || 1)]; return { x: p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, z: p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f, u, n: [-u[1], u[0]] }; } }; };
  /** Altura do piso: a da rua nas cabeceiras e reta entre elas. */
  const tabuleiro = (k, e, [a, b]) => { const h = d => { const q = e.em(d); return k.solo(q.x, q.z); }, ya = h(Math.max(0, a - .5)), yb = h(Math.min(e.fim, b + .5)); return d => d <= a || d >= b ? h(d) : ya + (yb - ya) * (d - a) / (b - a); };
  /** Ponte 25 de Julho: guarda-corpo treliçado de ferro enferrujado, adutora do lado de fora e pilares de tijolo. */
  const ponte25 = q => k => {
    const o = obra(k), e = passoPonte(q), [a, b] = q.vao, y = tabuleiro(k, e, q.vao), fe = lin(0x7b4128), ci = lin(0x8f8a80), W = 5.2, P = (d, l, h) => { const c = e.em(d); return [c.x + c.n[0] * l, y(d) + h, c.z + c.n[1] * l]; }, N = Math.round((b - a) / 2.4), D2 = (b - a) / N;
    for (const s of [-1, 1]) {
      for (let i = 0; i < N; i++) { const d = a + i * D2, f = d + D2, l = s * W, c = e.em((d + f) / 2); o.viga(P(d, l, -.2), P(d, l, 1.55), .16, fe); o.viga(P(d, l, 1.55), P(f, l, 1.55), .2, fe); o.viga(P(d, l, .15), P(f, l, .15), .2, fe); o.viga(P(d, l, .15), P((d + f) / 2, l, 1.5), .11, fe); o.viga(P((d + f) / 2, l, 1.5), P(f, l, .15), .11, fe); o.viga(P(d, l, -.75), P(f, l, -.75), .3, fe, 1.1);
        // passarela de fora, com corrimão simples
        const l2 = s * (W + 2); o.face([P(d, l, -.02), P(f, l, -.02), P(f, l2, -.02), P(d, l2, -.02)], [0, 1, 0], ci, LISO); o.face([P(d, l, -.16), P(f, l, -.16), P(f, l2, -.16), P(d, l2, -.16)], [0, -1, 0], ci, LISO); o.viga(P(d, l2, -.1), P(d, l2, 1.15), .08, fe); for (const h of [.55, 1.15]) o.viga(P(d, l2, h), P(f, l2, h), .07, fe); void c; }
    }
    for (let d = a; d < b - .1; d += 3) { const f = Math.min(b, d + 3); for (let i = 0; i < 8; i++) { const g = i * Math.PI / 4, h = g + Math.PI / 4, c = (d2, t) => P(d2, W + 2.7 + Math.cos(t) * .45, -.9 + Math.sin(t) * .45), m = e.em(d).n; o.face([c(d, g), c(f, g), c(f, h), c(d, h)], [m[0] * Math.cos(g + .39), Math.sin(g + .39), m[1] * Math.cos(g + .39)], lin(0x5b4a40), LISO); } }
    const np = 4; for (let i = 1; i <= np; i++) { const d = a + (b - a) * i / (np + 1), c = e.em(d), t = y(d) - 1.3, ang = Math.atan2(c.n[1], c.n[0]), ch = Math.min(k.solo(c.x, c.z), 0) - 3; o.caixa(c.x, ch, c.z, 12.4, t - ch, 2, ang, lin(0x9c4f35), [12, 0], 2); o.caixa(c.x, t - .5, c.z, 13, .5, 2.4, ang, ci, LISO, 4); }
    o.malha(k.material);
  };
  /** Ponte do Imperador: três arcos romanos de pedra grés e muros baixos que acompanham a subida. */
  const imperador = q => k => {
    const o = obra(k), e = passoPonte(q), y = tabuleiro(k, e, q.vao), pe = lin(0x8d6a55), pd = lin(0x6f5a4d), W = 4, P = (d, l, h) => { const c = e.em(d); return [c.x + c.n[0] * l, h, c.z + c.n[1] * l]; }, m = (q.vao[0] + q.vao[1]) / 2, R = [3.6, 4.6, 3.6], CT = [m - 10, m, m + 10], ch = d => { const c = e.em(d); return Math.min(k.solo(c.x + c.n[0] * W, c.z + c.n[1] * W), k.solo(c.x - c.n[0] * W, c.z - c.n[1] * W)); };
    const base = Math.min(ch(m), ch(m - 6), ch(m + 6), y(m) - 4.8), topo = y(m), alto = topo - .9, sobe = d => { for (let i = 0; i < 3; i++) { const u = Math.abs(d - CT[i]); if (u < R[i]) { const r = Math.min(R[i], alto - base - .2); return alto - (i === 1 ? 0 : .7) - r + Math.sqrt(Math.max(0, 1 - (u / R[i]) ** 2)) * r; } } return base - 1.5; };
    for (let d = m - 17; d < m + 17 - .01; d += .5) { const f = d + .5, a = sobe(d + .001), b = sobe(f - .001); for (const s of [-1, 1]) { const n = e.em(d).n; o.face([P(d, s * W, a), P(f, s * W, b), P(f, s * W, y(f) + .05), P(d, s * W, y(d) + .05)], [n[0] * s, 0, n[1] * s], pe, PEDRA, [[d / 2.4, a / 2.4], [f / 2.4, b / 2.4], [f / 2.4, y(f) / 2.4], [d / 2.4, y(d) / 2.4]]); } if (a > base - 1) o.face([P(d, -W, a), P(f, -W, b), P(f, W, b), P(d, W, a)], [0, -1, 0], pd, PEDRA, [[0, d / 2.4], [0, f / 2.4], [3, f / 2.4], [3, d / 2.4]]); }
    // aduelas claras e faces internas dos pés dos arcos
    for (let i = 0; i < 3; i++) { for (const s of [-1, 1]) { const u = e.em(CT[i]).u; o.face([P(CT[i] + s * R[i], -W, base - 1.5), P(CT[i] + s * R[i], W, base - 1.5), P(CT[i] + s * R[i], W, sobe(CT[i] + s * (R[i] - .002))), P(CT[i] + s * R[i], -W, sobe(CT[i] + s * (R[i] - .002)))], [-u[0] * s, 0, -u[1] * s], pd, PEDRA, [[0, 0], [3, 0], [3, 1.4], [0, 1.4]]); } for (let j = 0; j < 14; j++) for (const s of [-1, 1]) { const a = CT[i] - R[i] * Math.cos(j * Math.PI / 14), b = CT[i] - R[i] * Math.cos((j + 1) * Math.PI / 14); o.viga(P(a, s * (W + .04), sobe(a + (a < CT[i] ? .01 : -.01)) + .2), P(b, s * (W + .04), sobe(b + (b < CT[i] ? .01 : -.01)) + .2), .5, lin(0xa98a72), .12); } }
    // muros baixos de pedra ao longo da pista e capa de laje
    for (let d = 1; d < e.fim - 1; d += 2) { const f = Math.min(e.fim, d + 2); for (const s of [-1, 1]) { const n = e.em(d).n, y0 = y(d), y1 = y(f); for (const [l, g] of [[W, 1], [W - .5, -1]]) o.face([P(d, s * l, y0 - 1), P(f, s * l, y1 - 1), P(f, s * l, y1 + .85), P(d, s * l, y0 + .85)], [n[0] * s * g, 0, n[1] * s * g], pe, PEDRA, [[d / 2, 0], [f / 2, 0], [f / 2, .9], [d / 2, .9]]); o.viga(P(d, s * (W - .25), y0 + .92), P(f, s * (W - .25), y1 + .92), .62, pd, .2); } }
    o.malha(k.material);
  };

  // ---------------------------------------------------------------- registro
  const novo = (nome, q, erguer, topo, caixas = []) => {
    // o modelo antigo com o mesmo contorno sai da lista
    const x = q.troca?.[0]?.[0] ?? q.c[0], z = q.troca?.[0]?.[1] ?? q.c[1], item = { nome, x, z, erguer, pontos: [], caixas }, onde = (px, pz) => Math.floor(px / LADO) + "_" + Math.floor(pz / LADO), c = onde(x, z);
    const poe = (l, it) => { M.lista.push(it); if (!M.porLadrilho.has(l)) M.porLadrilho.set(l, []); M.porLadrilho.get(l).push(it); };
    // prédio do mapa que cai no ladrilho vizinho sai por um item próprio de lá
    for (const p of q.troca ?? []) if (onde(p[0], p[1]) === c) item.pontos.push([p[0], p[1], topo]); else poe(onde(p[0], p[1]), { nome: "", x: p[0], z: p[1], erguer() { }, pontos: [[p[0], p[1], 0]], caixas: [] });
    poe(c, item);
  };
  const tira = nome => { for (const l of [M.lista, ...M.porLadrilho.values()]) for (let i = l.length; i--;) if (l[i].nome === nome) l.splice(i, 1); };
  const caixa = (q, w, d, topo = 900) => [q.c[0], q.c[1], w / 2, d / 2, Math.atan2(-q.n[0], q.n[1]), -5, topo];
  // para os módulos seguintes (vs-abril.js)
  M.pecas.vs = { vao, jan, serie, aguasU, aguasV, aguas4, ergue, dizer, novo, tira, caixa };
  const PREDIOS = {
    catedral: ["Catedral São Luiz Gonzaga", catedral, 14], reis: ["Igreja dos Três Reis Magos", reis, 9], ascensao: ["Igreja da Ascensão", ascensao, 14], piedade: ["Igreja Nossa Senhora da Piedade", piedade, 11], scheffel: ["Fundação Ernesto Frederico Scheffel", scheffel, 13], casaartes: ["Casa das Artes", casaArtes, 8], cultura: ["Centro Municipal de Cultura", cultura, 15], swan: ["Swan Tower", swan, 50],
    schmitt: ["Casa Schmitt-Presser", enxaimelU({ vaos: 4 }), 6], matrizsl: ["Igreja Matriz Nossa Senhora da Conceição", matriz, 15], museutrem: ["Museu do Trem", estacao, 5], visconde: ["Museu Histórico Visconde de São Leopoldo", visconde, 9], casaimigrante: ["Casa do Imigrante", casaImigrante, 3], unisinos: ["Unisinos · Centro Comunitário", unisinos, 11], cinema: ["Cinema Imperial", cinema, 9], villaella: ["Villa Ella", villaElla, 8, { w: 13, d: 13 }], ivotisp: ["Igreja São Pedro Apóstolo", saoPedro, 10],
    enx1: ["Museu Cláudio Oscar Becker", enxaimelU({ folhas: VENEZ_V, telha: 0x9a553c }), 6], enx2: ["Casa Amarela", enxaimelU({ cal: 0xe9bd55, folhas: VENEZ_V, porta: 0x2f5a3c }), 6], enx3: ["Casa Adoma", enxaimelU({ cal: 0xf3efe2, mad: 0x3b2618 }), 6], enx4: ["Núcleo Enxaimel de Ivoti", enxaimelU({ base: 0x8d6a55, folhas: VENEZ_V }), 6], enx5: ["Núcleo Enxaimel de Ivoti", enxaimelU({ andares: 1, folhas: VENEZ_M }), 3], enx6: ["Núcleo Enxaimel de Ivoti", enxaimelU({ andares: 1, cal: 0xe7dcc4 }), 3],
  };
  for (const [ch, [nome, f, topo, op]] of Object.entries(PREDIOS)) if (OB[ch]) novo(nome, OB[ch], ergue(OB[ch], f, op), topo);
  if (OB.maes) { const q = OB.maes, L0 = [q.c[0] + q.n[1] * -16.7 + q.n[0] * 9.8, q.c[1] - q.n[0] * -16.7 + q.n[1] * 9.8]; novo("Santuário das Mães", q, ergue(q, maes, { w: 21, d: 22 }), 0, [caixa(q, 19, 20), [...L0, 7.5, 2.6, Math.atan2(-q.n[0], q.n[1]), -5, 900]]); }
  for (const [ch, nome, cor, fr] of [["antigasede", "Antiga Sede da Unisinos", 0xd9d8d0, 0xf4f3ee], ["est", "Faculdades EST", 0xe39a83, 0xf6f1e8]]) if (OB[ch]) { const q = OB[ch]; novo(nome, q, casarao([nome, cor, fr, 3, 0, 0, 0, q.troca, q.m]), 13); }
  // Feevale: [prédio, cor da platibanda, andares, opções]
  for (const [ch, nome, cor, n, op] of [["lilas", "PRÉDIO LILÁS", 0xa48bd0, 4, { casa: 0x7d6bb0 }], ["rosa", "PRÉDIO ROSA", 0xe07fa8, 4, { parede: 0xc9c5c0, faixas: 1, casa: 0xb23434 }], ["bicolor", "PRÉDIO BICOLOR", 0x3a7ccc, 4, { casa: 0xc0392b }], ["conv", "CONVIVÊNCIA", 0x2f7f5a, 2, { parede: 0x7d5a48 }], ["verde", "PRÉDIO VERDE", 0x3f8f5f, 4, { casa: 0x2f7f5a }], ["amarelo", "PRÉDIO AMARELO", 0xe9c23a, 4, { tinta: "#3a3010", casa: 0xe9c23a }], ["azul", "PRÉDIO AZUL", 0x3a78c8, 4, { casa: 0x3a78c8 }], ["cinza", "PRÉDIO CINZA", 0x8b8f93, 2, {}], ["marrom", "PRÉDIO MARROM", 0x6e4a34, 2, {}], ["arenito", "PRÉDIO ARENITO", 0xc79a68, 3, { parede: 0xc7a079 }], ["vermelho", "PRÉDIO VERMELHO", 0xb2302c, 5, { casa: 0xb2302c }], ["branco", "PRÉDIO BRANCO", 0xf0f0ec, 4, { tinta: "#2f6b4c", parede: 0xd8d6d0 }]]) {
    const q = OB["fv_" + ch]; if (q) novo("Feevale · " + nome[0] + nome.slice(1).toLowerCase(), q, campus(nome, cor, n, op)(q), n * 3.7 + 1.5);
  }
  if (OB.teatro) { for (const l of [M.lista, ...M.porLadrilho.values()]) for (let i = l.length; i--;) if (/teatro feevale/i.test(l[i].nome)) l.splice(i, 1); novo("Teatro Feevale", OB.teatro, ergue(OB.teatro, teatro, { piso: "rua" }), 17); }
  const solto = (ch, nome, f, w, d, raio) => { const s = S[ch]; if (s) { const q = { c: [s[0], s[1]], n: [s[2], s[3]], w, d }; novo(nome, q, ergue(q, f, { w, d, solto: true, alto: .05 }), 0, raio ? [caixa(q, raio[0], raio[1])] : []); } };
  tira("Monumento ao Sapateiro"); solto("sapateiro", "Monumento ao Sapateiro", sapateiro, 12, 4, [14, 2]);
  solto("mirante", "Mirante João Arlindo Hilgert", mirante, 5, 5, [5.4, 5.4]); solto("imigrante1924", "Monumento do Centenário da Imigração", imigrante1924, 7, 6, [7, 6]); solto("curtidor", "Monumento ao Curtidor", curtidor, 5, 5, [5, 5]); solto("belvedere", "Belvedere de Ivoti", belvedere, 9, 6);
  if (S.largo) {
    // a colunata existe no mapa: a fachada vai na ponta sul dela
    const co = OB.colunata, g = co ? { c: [co.c[0] + co.n[0] * co.d / 2, co.c[1] + co.n[1] * co.d / 2], n: co.n, w: 16, d: 1, troca: co.troca } : { c: [7349.4, -796.6], n: [-.49, .87], w: 16, d: 1 }, P = (u, v) => [g.c[0] + g.n[1] * u + g.n[0] * v, g.c[1] - g.n[0] * u + g.n[1] * v], cx = [], ang = Math.atan2(-g.n[0], g.n[1]); for (const u of [-7, -4.1, -1.55, 1.55, 4.1, 7]) cx.push([...P(u, 0), Math.abs(u) > 5 ? 1.2 : .4, .4, ang, -5, 900]); for (let i = 0; i < 9; i++) for (const u of [-4.4, 4.4]) cx.push([...P(u, -3 - i * 5), .42, .42, ang, -5, 900]);
    novo("Largo Irmãos Vetter", g, ergue(g, portal, { solto: true, alto: .05 }), 0, cx); novo("Largo Irmãos Vetter", { c: [7368, -866] }, largo, 0);
    const p = { c: OB.palco?.c ?? [7329, -902], n: [.735, .678], w: 15, d: 8, troca: OB.palco?.troca }; novo("Palco do Largo", p, ergue(p, palco, { solto: true, alto: .05 }), 0, [caixa(p, 15.5, 8)]);
  }
  for (const [ch, nome, f] of [["julho25", "Ponte 25 de Julho", ponte25], ["imperador", "Ponte do Imperador", imperador]]) { const q = D.pontes?.[ch]; if (!q) continue; const p = []; for (let i = 0; i < q.eixo.length; i += 2) p.push([q.eixo[i], q.eixo[i + 1]]); const e = passoPonte(q).em((q.vao[0] + q.vao[1]) / 2); novo(nome, { c: [e.x, e.z] }, f(q), 0); const a = passoPonte(q).em(q.vao[0]), b = passoPonte(q).em(q.vao[1]); M.semPilar.push([Math.min(a.x, b.x) - 6, Math.min(a.z, b.z) - 6, Math.max(a.x, b.x) + 6, Math.max(a.z, b.z) + 6]); }

  // lugares em que árvore sorteada atrapalharia o modelo: [x, z, raio]
  M.limpos.push(...[[7368, -866, 17], [7349, -797, 11], [7362, -820, 9], [7372, -838, 6], [7403, -902, 8], [7336, -893, 24], [28, -283, 10], [-3675, -3775, 6], [-1288, 8217, 18], ...["maes"].filter(c => OB[c]).map(c => [...OB[c].c, 30])]);
})();
