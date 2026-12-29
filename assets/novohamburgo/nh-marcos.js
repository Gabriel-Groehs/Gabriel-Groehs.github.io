/* Vale dos Sinos GTA — marcos com modelo próprio (os refeitos a partir de fotos estão em vs-modelos.js).
   Bourbon, Teatro Feevale, Fenac, casas de Hamburgo Velho e lanchonetes.
   Contornos vindos do mapa (dados/marcos.js). A geometria usa as células 8 a 11 do atlas de nh-visual.js.
   Nasceu de assets/manezinho/ilha-marcos.js (Floripa): mesmas peças, outros prédios. */
window.MTAIlhaMarcos = (() => {
  "use strict";
  const D = window.MTAIlhaMarcosDados;
  if (!D) return undefined;
  const LADO = 500;
  const lin = h => [16, 8, 0].map(s => { const v = (h >> s & 255) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  const C = { creme: lin(0xe9dfc6), branco: lin(0xf6f4ec), marrom: lin(0x8f6d53), marromE: lin(0x6e523d), cinza: lin(0xb9b6ad), teto: lin(0xd5d3cb), aco: lin(0xd3d8da), acoE: lin(0xb0b7ba), pedra: lin(0xa89f90),
    amarelo: lin(0xe9b963), mercado: lin(0xecc65f), telha: lin(0xa9573a), um: [1, 1, 1], domo: lin(0xcfd0cb), escuro: lin(0x23262a), azul: lin(0x3f7fae), verde: lin(0x4f7a3f) };

  /** Peças montadas em coordenadas da ilha; o resultado sai relativo ao grupo. */
  function obra(k) {
    let P = [], N = [], K = [], U = [], A = [], I = [];
    let v = 0;
    const o = {
      // polígono convexo; "fora" diz para que lado olha; cel = [linha, coluna]
      face(pts, fora, cor, cel = LISO, uv) {
        // normal somada em todo o leque: três pontos em linha não estragam a face
        const a = pts[0]; let n = [0, 0, 0];
        for (let i = 1; i < pts.length - 1; i++) { const u = [0, 1, 2].map(q => pts[i][q] - a[q]), w = [0, 1, 2].map(q => pts[i + 1][q] - a[q]); n[0] += u[1] * w[2] - u[2] * w[1]; n[1] += u[2] * w[0] - u[0] * w[2]; n[2] += u[0] * w[1] - u[1] * w[0]; }
        const L = Math.hypot(...n) || 1, vira = n[0] * fora[0] + n[1] * fora[1] + n[2] * fora[2] < 0;
        n = n.map(q => (vira ? -q : q) / L);
        uv ??= [[0, 0], [1, 0], [1, 1], [0, 1]];
        pts.forEach((q, i) => { P.push(q[0] - k.ox, q[1], q[2] - k.oz); N.push(...n); K.push(...cor); U.push(...uv[i]); cel[0] < 8 ? A.push(cel[0], 0, cel[1], 0) : A.push(8, cel[0], cel[1], 0); });
        for (let i = 1; i < pts.length - 1; i++) vira ? I.push(v, v + i + 1, v + i) : I.push(v, v + i, v + i + 1);
        v += pts.length;
      },
      // parede vertical de a até b (x, z), "n" para fora; passo = metros por repetição (0 estica)
      parede(a, b, y0, y1, n, cor, cel, px = 0, py = 0, u0 = 0) {
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = px ? Math.max(1, Math.round(L / px)) : 1, t = py ? (y1 - y0) / py : 1;
        o.face([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], [n[0], 0, n[1]], cor, cel, [[u0, 0], [u0 + u, 0], [u0 + u, t], [u0, t]]);
      },
      // letreiro de quatro células, lido da esquerda para a direita por quem olha a fachada
      letras(P, d0, d1, f, y0, y1, n, cel) {
        const a = P(d0, f), b = P(d1, f), inv = (b[0] - a[0]) * n[1] - (b[1] - a[1]) * n[0] < 0, D = i => P(inv ? d1 + (d0 - d1) * i / 4 : d0 + (d1 - d0) * i / 4, f);
        for (let i = 0; i < 4; i++) o.parede(D(i), D(i + 1), y0, y1, n, C.um, [cel[0], cel[1] + i]);
      },
      // caixa girada: centro na base, eixos t (largura) e f (profundidade)
      caixa(x, y, z, w, h, d, ang, cor, cel = [8, 0], esc = 3) {
        const c = Math.cos(ang), s = Math.sin(ang), p = (i, j, q) => [x + c * i * w / 2 - s * j * d / 2, y + q, z + s * i * w / 2 + c * j * d / 2];
        for (const [i, j, L] of [[0, 1, w], [0, -1, w], [1, 0, d], [-1, 0, d]]) {
          const a = i ? p(i, -1, 0) : p(-1, j, 0), b = i ? p(i, 1, 0) : p(1, j, 0), u = esc ? L / esc : 1, t = esc ? h / esc : 1;
          o.face([a, b, [b[0], y + h, b[2]], [a[0], y + h, a[2]]], [c * i - s * j, 0, s * i + c * j], cor, cel, [[0, 0], [u, 0], [u, t], [0, t]]);
        }
        for (const [q, l] of [[h, 1], [0, -1]]) o.face([p(-1, -1, q), p(1, -1, q), p(1, 1, q), p(-1, 1, q)], [0, l, 0], cor, esc ? cel : [8, 0], esc ? [[0, 0], [w / esc, 0], [w / esc, d / esc], [0, d / esc]] : undefined);
      },
      // barra de aço entre dois pontos
      viga(a, b, e, cor = C.aco, e2 = e) {
        const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d);
        if (L < .05) return;
        const f = d.map(q => q / L), h = Math.abs(f[1]) > .95 ? [1, 0, 0] : [0, 1, 0];
        let r = [f[1] * h[2] - f[2] * h[1], f[2] * h[0] - f[0] * h[2], f[0] * h[1] - f[1] * h[0]]; const Lr = Math.hypot(...r); r = r.map(q => q / Lr);
        const s = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
        for (const [n, w, x, y] of [[r, s, e, e2], [r.map(q => -q), s, e, e2], [s, r, e2, e], [s.map(q => -q), r, e2, e]]) {
          const q = (p, l) => [0, 1, 2].map(i => p[i] + n[i] * x / 2 + w[i] * l * y / 2);
          o.face([q(a, -1), q(b, -1), q(b, 1), q(a, 1)], n, cor, [10, 3], [[0, .2], [L / 4, .2], [L / 4, .8], [0, .8]]);
        }
      },
      // paredes ao longo do contorno; feitio(L, a, b, n, i) pode desenhar o trecho por conta própria
      contorno(m, y0, y1, cor, cel, px, py, feitio, dentro = 1) {
        let ini = 0;
        for (const n of m.n) {
          for (let i = 0; i < n; i++) {
            const a = ini + i, b = ini + (i + 1) % n, pa = [m.p[a * 2], m.p[a * 2 + 1]], pb = [m.p[b * 2], m.p[b * 2 + 1]], L = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]);
            if (L < .05) continue;
            const nn = [(pb[1] - pa[1]) / L * dentro, -(pb[0] - pa[0]) / L * dentro];
            if (!feitio?.(L, pa, pb, nn, i)) o.parede(pa, pb, y0, y1, nn, cor, cel, px, py);
          }
          ini += n;
        }
      },
      tampa(m, y, sobe, cor, cel, esc) {
        for (let t = 0; t < m.t.length; t += 3) { const q = [0, 1, 2].map(i => [m.p[m.t[t + i] * 2], y, m.p[m.t[t + i] * 2 + 1]]); o.face(q, [0, sobe, 0], cor, cel, q.map(p => [p[0] / esc, p[2] / esc])); }
      },
      cheio: () => I.length > 0,
      /** Divide o que já foi desenhado em pedaços de até "max" vértices (a face nunca é cortada), para subir à placa aos poucos. */
      reparte(max) {
        const r = []; let i0 = 0;
        while (i0 < I.length) {
          const v0 = I[i0]; let i1 = i0, v1 = v0; while (i1 < I.length && I[i1] - v0 < max) i1 += 3; v1 = i1 < I.length ? I[i1] : v;
          const q = obra(k); q.poe(P.slice(v0 * 3, v1 * 3), N.slice(v0 * 3, v1 * 3), K.slice(v0 * 3, v1 * 3), U.slice(v0 * 2, v1 * 2), A.slice(v0 * 4, v1 * 4), I.slice(i0, i1).map(x => x - v0)); r.push(q); i0 = i1;
        }
        return r;
      },
      poe(p, n, c, u, a, i) { P = p; N = n; K = c; U = u; A = a; I = i; v = p.length / 3; },
      malha(material, sombra = true) {
        const g = new k.T.BufferGeometry(), at = (n, V, a, q, norm) => g.setAttribute(n, new k.T.BufferAttribute(new V(a), q, norm));
        at("position", Float32Array, P, 3); at("normal", Int8Array, N.map(q => Math.round(q * 127)), 3, true); at("color", Uint8Array, K.map(q => Math.min(255, Math.round(q * 255))), 3, true); at("uv", Float32Array, U, 2); at("aux", Uint8Array, A, 4);
        g.setIndex(I);
        g.computeBoundingSphere();
        const m = new k.T.Mesh(g, material);
        m.castShadow = sombra; m.receiveShadow = true; m.matrixAutoUpdate = false;
        k.grupo.add(m);
        return m;
      },
    };
    return o;
  }
  const meio = m => { const n = m.n[0]; let x = 0, z = 0; for (let i = 0; i < n; i++) { x += m.p[i * 2]; z += m.p[i * 2 + 1]; } return [x / n, z / n]; };
  const chaoDe = (m, solo) => { let a = 1e9, b = -1e9; for (let i = 0; i < m.n[0]; i++) { const h = solo(m.p[i * 2], m.p[i * 2 + 1]); a = Math.min(a, h); b = Math.max(b, h); } return [a, b]; };

  function retangulo(m, ini, n) { // quatro cantos extremos de um contorno quase retangular
    if (!n) return null;
    let cx = 0, cz = 0; const p = []; for (let i = ini; i < ini + n; i++) { p.push([m.p[i * 2], m.p[i * 2 + 1]]); cx += m.p[i * 2] / n; cz += m.p[i * 2 + 1] / n; }
    let l = 0, ux = 1, uz = 0; p.forEach((a, i) => { const b = p[(i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d > l) { l = d; ux = (b[0] - a[0]) / d; uz = (b[1] - a[1]) / d; } });
    const canto = (i, j) => p.reduce((s, q) => { const v = i * ((q[0] - cx) * ux + (q[1] - cz) * uz) + j * ((q[1] - cz) * ux - (q[0] - cx) * uz); return v > s[0] ? [v, q] : s; }, [-1e9, null])[1];
    return [canto(-1, -1), canto(1, -1), canto(1, 1), canto(-1, 1)];
  }
  function coluna(o, x, z, y, h, r, cor) { for (let i = 0; i < 10; i++) { const a = i * .6283, b = a + .6283; o.face([[x + Math.cos(a) * r, y, z + Math.sin(a) * r], [x + Math.cos(b) * r, y, z + Math.sin(b) * r], [x + Math.cos(b) * r * .86, y + h, z + Math.sin(b) * r * .86], [x + Math.cos(a) * r * .86, y + h, z + Math.sin(a) * r * .86]], [Math.cos(a + .31), 0, Math.sin(a + .31)], cor, [8, 0], [[0, 0], [.2, 0], [.2, 1], [0, 1]]); } }

  // ---------------------------------------------------------------- igrejas
  // eixo local: u para a direita de quem olha a fachada, v para a frente
  const LISO = [11, 6];
  function local(o, x, z, n, y) {
    const t = [-n[1] * -1, -n[0]];       // direita de quem olha de fora para a fachada
    const P = (u, v, h = 0) => [x + t[0] * u + n[0] * v, y + h, z + t[1] * u + n[1] * v], ang = Math.atan2(t[1], t[0]);
    return { t, n, P, ang,
      bloco(u, v, h0, w, h, d, cor, cel = LISO, esc = 4) { const p = P(u, v); o.caixa(p[0], y + h0, p[2], w, h, d, ang, cor, cel, esc); },
      placa(u0, u1, v, h0, h1, cor, cel) { o.face([P(u0, v, h0), P(u1, v, h0), P(u1, v, h1), P(u0, v, h1)], [n[0], 0, n[1]], cor, cel); },
      lado(l, u, v0, v1, h0, h1, cor, cel) { o.face([P(u, v0, h0), P(u, v1, h0), P(u, v1, h1), P(u, v0, h1)], [t[0] * l, 0, t[1] * l], cor, cel); },
      cruz(u, v, h, e, cor) { o.viga(P(u, v, h), P(u, v, h + e), e * .11, cor); o.viga(P(u - e * .3, v, h + e * .66), P(u + e * .3, v, h + e * .66), e * .11, cor); },
      telhado(u0, u1, v0, v1, h, alto, beira = .5) { const m = (u0 + u1) / 2, L = Math.abs(v1 - v0) / 3.2; for (const u of [u0, u1]) { const s = Math.sign(u - m); o.face([P(u + s * beira, v0, h - beira * alto / Math.abs(u - m)), P(u + s * beira, v1, h - beira * alto / Math.abs(u - m)), P(m, v1, h + alto), P(m, v0, h + alto)], [t[0] * s, 1.2, t[1] * s], C.telha, [7, 0], [[0, 0], [L, 0], [L, 2.4], [0, 2.4]]); } },
      gomo(u, v, r0, h0, r1, h1, cor, cel = LISO, n8 = 8) { const c = P(u, v); for (let i = 0; i < n8; i++) { const g = i * 2 * Math.PI / n8 + ang + Math.PI / n8, e = g + 2 * Math.PI / n8, m = (g + e) / 2, q = (a, r, h) => [c[0] + Math.cos(a) * r, y + h, c[2] + Math.sin(a) * r]; o.face([q(g, r0, h0), q(e, r0, h0), q(e, r1, h1), q(g, r1, h1)], [Math.cos(m), (r0 - r1) / Math.max(.2, h1 - h0), Math.sin(m)], cor, cel); } },
    };
  }
  /** Janela com moldura em relevo na cor dos frisos. */
  function janela(L, u, v, h0, w, h, friso, cel = [9, 2], verga = 0) {
    L.placa(u - w / 2, u + w / 2, v + .05, h0, h0 + h, C.branco, cel);
    for (const s of [-1, 1]) L.bloco(u + s * (w / 2 + .11), v + .06, h0 - .1, .24, h + .2, .24, friso);
    L.bloco(u, v + .1, h0 - .3, w + .8, .24, .36, friso); L.bloco(u, v + .1, h0 + h, w + .7, .26, .34, friso);
    if (verga) for (const s of [-1, 1]) { /* frontãozinho triangular sobre a verga */ const a = L.P(u + s * (w / 2 + .4), v + .16, h0 + h + .3), b = L.P(u, v + .16, h0 + h + .3 + w * .42); L.o.viga(a, b, .2, friso); }
  }
  function igreja(q) {
    const [nome, x, z, w, d, nx, nz, feitio, torres, cFriso, cPorta, voluta, , , altura] = q;
    return k => {
      const o = obra(k), n = [nx, nz], t = [nz, -nx], canto = (a, b) => k.solo(x + t[0] * a * w / 2 + nx * b * d / 2, z + t[1] * a * w / 2 + nz * b * d / 2);
      const hs = [canto(-1, -1), canto(1, -1), canto(-1, 1), canto(1, 1), canto(0, 1)], y0 = Math.min(...hs), y = Math.max(...hs) + .25, L = local(o, x, z, n, y), F = d / 2, friso = lin(cFriso), porta = lin(cPorta), pared = C.branco;
      L.o = o;
      // escadaria da frente até o chão, pela diferença de nível
      const frente = k.solo(x + nx * (F + 4), z + nz * (F + 4)), degraus = Math.max(2, Math.min(16, Math.round((y - frente) / .17)));
      for (let i = 0; i < degraus; i++) L.bloco(0, F + .5 + i * .34, -.17 * (i + 1) - 1.2, Math.min(w * .7, 7) + i * .12, 1.2, .9, C.pedra, [11, 4], 3);
      L.bloco(0, 0, y0 - y - 1, w + .5, y - y0 + 1, d + .5, C.pedra, [11, 4], 3);
      if (feitio === 1) {
        // neogótica: torre única no eixo, com flecha
        const c = lin(cFriso), H = altura ? Math.max(6, altura * .22) : Math.min(8.5, 4 + w * .4), tw = altura ? w * .36 : Math.min(4.4, w * .42);
        L.bloco(0, -.8, 0, w, H, d - 1.6, c); L.telhado(-w / 2, w / 2, -F, F - 1.6, H, w * .62);
        o.face([L.P(-w / 2, F - 1.6, H), L.P(w / 2, F - 1.6, H), L.P(0, F - 1.6, H + w * .62)], [nx, 0, nz], c, LISO, [[0, 0], [2, 0], [1, 1]]); o.face([L.P(-w / 2, -F, H), L.P(w / 2, -F, H), L.P(0, -F, H + w * .62)], [-nx, 0, -nz], c, LISO, [[0, 0], [2, 0], [1, 1]]);
        for (let v = -F + 2.4; v < F - 3; v += 3.4) for (const l of [-1, 1]) { L.lado(l, l * (w / 2 + .04), v - 1, v + 1, 1.4, H - .8, c, [9, 0]); L.bloco(l * (w / 2 + .25), v + 1.7, 0, .7, H * .82, .5, c); }
        const v = F - tw / 2 + .5, T = altura ? altura * .6 : H + w * .62 + 3, flecha = altura ? altura - T : tw * 2.6;
        L.bloco(0, v, 0, tw, T, tw, c); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { L.bloco(a * tw / 2, v + b * tw / 2, 0, .6, T + .8, .6, C.branco); L.gomo(a * tw / 2, v + b * tw / 2, .42, T + .8, .02, T + 2.6, C.branco, LISO, 4); }
        const fv = v + tw / 2 + .05; L.placa(-1.2, 1.2, fv, 0, 4.2, c, [9, 1]); L.placa(-1.1, 1.1, fv, 5.2, 7.4, c, [9, 6]);
        for (const h of [T * .55, T - 3.6]) { L.placa(-1.3, 1.3, fv, h, h + 3.2, c, h > T * .6 ? [9, 5] : [9, 0]); for (const l of [-1, 1]) L.lado(l, l * (tw / 2 + .05), v - 1.3, v + 1.3, h, h + 3.2, c, h > T * .6 ? [9, 5] : [9, 0]); }
        L.placa(-.9, .9, fv + .03, T - 5.6, T - 3.8, c, [9, 4]); L.bloco(0, v, T, tw + .5, .4, tw + .5, C.branco);
        L.gomo(0, v, tw * .56, T + .4, .06, T + .4 + flecha, C.cinza); L.cruz(0, v, T + flecha, 1.7, C.escuro);
        o.malha(k.material); return;
      }
      if (feitio === 3) {
        // catedral: nave alta de alvenaria clara, arcos nas laterais, rosácea e duas torres quadradas com coroamento em pirâmide
        const c = lin(cFriso), H = altura * .36, A = w * .24, tw = w * .24, T = altura * .74, v = F - tw / 2 + .5;
        L.bloco(0, -.8, 0, w * .62, H, d - 1.6, c); L.telhado(-w * .31, w * .31, -F, F - 1.6, H, A, .8);
        for (const l of [-1, 1]) { L.bloco(l * w * .4, -2, 0, w * .19, H * .5, d - 6, c); o.face([L.P(l * w * .5, -F + 1, H * .5), L.P(l * w * .5, F - 5, H * .5), L.P(l * w * .31, F - 5, H * .66), L.P(l * w * .31, -F + 1, H * .66)], [L.t[0] * l, 1.6, L.t[1] * l], C.telha, [7, 0], [[0, 0], [d / 3.2, 0], [d / 3.2, 1.4], [0, 1.4]]); }
        for (const s of [1, -1]) o.face([L.P(-w * .31, s > 0 ? F - 1.6 : -F, H), L.P(w * .31, s > 0 ? F - 1.6 : -F, H), L.P(0, s > 0 ? F - 1.6 : -F, H + A)], [nx * s, 0, nz * s], c, LISO, [[0, 0], [3, 0], [1.5, 1]]);
        for (let e = -F + 4; e < F - 7; e += 5) for (const l of [-1, 1]) { L.lado(l, l * (w * .495 + .06), e - 1.2, e + 1.2, 1.6, H * .5 - .8, c, [9, 0]); L.lado(l, l * (w * .31 + .06), e - 1.1, e + 1.1, H * .68, H - .7, c, [9, 0]); L.bloco(l * (w * .5 + .2), e + 2.5, 0, .6, H * .44, .8, C.branco); }
        // frontispício entre as torres
        L.bloco(0, F - 1, 0, w * .5, H + 2, 2, c); L.bloco(0, F - .9, H + 2, w * .52, .7, 2.4, C.branco); o.face([L.P(-w * .25, F + .02, H + 2.7), L.P(w * .25, F + .02, H + 2.7), L.P(0, F + .02, H + 2.7 + A * .8)], [nx, 0, nz], c, LISO, [[0, 0], [2, 0], [1, 1]]); L.cruz(0, F - .6, H + 2.4 + A * .8, 3, C.escuro);
        for (const i of [-1, 0, 1]) { const e = i ? 1.3 : 1.9; L.placa(i * w * .15 - e, i * w * .15 + e, F + .06, 0, i ? 4.4 : 6, c, [9, 1]); }
        L.placa(-2.8, 2.8, F + .07, H * .5, H * .5 + 5.6, c, [9, 6]); for (const i of [-1, 1]) L.placa(i * w * .17 - 1, i * w * .17 + 1, F + .06, H * .5, H * .5 + 5, c, [9, 0]);
        for (const l of [-1, 1]) {
          const u = l * (w * .37); L.bloco(u, v, 0, tw, T, tw, c); for (const h of [H * .5, H, T - 6.2, T]) L.bloco(u, v, h, tw + .5, .5, tw + .5, C.branco);
          for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) L.bloco(u + a * tw * .46, v + b * tw * .46, 0, .9, T + .6, .9, C.branco);
          for (const h of [3, H * .58, H + 1.2]) { L.placa(u - 1, u + 1, v + tw / 2 + .06, h, h + 4, c, [9, 0]); L.lado(l, u + l * (tw / 2 + .06), v - 1, v + 1, h, h + 4, c, [9, 0]); }
          const s = tw * .3; for (const e of [-1, 1]) { L.placa(u + e * s * .75 - s * .6, u + e * s * .75 + s * .6, v + tw / 2 + .07, T - 5.6, T - .3, c, [9, 5]); for (const g of [-1, 1]) L.lado(g, u + g * (tw / 2 + .07), v + e * s * .75 - s * .6, v + e * s * .75 + s * .6, T - 5.6, T - .3, c, [9, 5]); }
          L.placa(u - 1.4, u + 1.4, v + tw / 2 + .1, T - 9.6, T - 6.8, c, [9, 4]);
          L.gomo(u, v, tw * .72, T + .5, .08, altura, C.telha, [7, 0], 4); L.cruz(u, v, altura - .3, 2.4, C.escuro);
        }
        o.malha(k.material); return;
      }
      if (feitio === 2) {
        // moderna: nave larga de duas águas, fachada com vitral e campanário solto
        const H = altura ? altura * .34 : Math.min(8, 4 + w * .12), A = altura ? altura * .36 : Math.min(7, w * .26), c = lin(0xe8e1d1), tu = torres * (w / 2 - 1.6);
        L.bloco(0, 0, 0, w, H, d, c); L.telhado(-w / 2, w / 2, -F - .3, F + .9, H, A);
        for (const [v, s] of [[F, 1], [-F, -1]]) o.face([L.P(-w / 2, v, H), L.P(w / 2, v, H), L.P(0, v, H + A)], [nx * s, 0, nz * s], c, LISO, [[0, 0], [3, 0], [1.5, 1]]);
        for (let i = -2; i <= 2; i++) if (i) L.placa(i * w * .16 - .9, i * w * .16 + .9, F + .05, 1.2, H + A * (1 - Math.abs(i) * .34) - .8, C.um, [8, 3]);
        L.placa(-1.9, 1.9, F + .06, 0, 3.3, porta, [11, 7]); L.bloco(0, F + 1.4, 3.4, 6, .3, 2.8, friso); L.cruz(0, F + .3, H + A * .35, A * .5, friso);
        for (let v = -F + 2.5; v < F - 2; v += 4) for (const l of [-1, 1]) L.lado(l, l * (w / 2 + .05), v - .8, v + .8, 1, H - .8, C.um, [8, 3]);
        for (const s of [-.8, .8]) L.bloco(tu + s, F + 1.2, 0, .5, H + A + 6, 1.6, c); for (const h of [.72, .86, 1]) L.bloco(tu, F + 1.2, (H + A + 6) * h - .4, 2.1, .4, 1.6, c); L.cruz(tu, F + 1.2, H + A + 6, 2, C.escuro);
        o.malha(k.material); return;
      }
      // colonial açoriana: parede caiada, frisos coloridos, frontão, óculo, coro com três janelas e torre sineira
      const duas = torres === 2, tw = Math.max(2.3, Math.min(3.8, w * (duas ? .27 : .3))), un = duas ? w - 2 * tw : w - tw, uc = duas ? 0 : -torres * tw / 2, H = Math.max(5.2, Math.min(9.6, 2.6 + un * .72)), A = Math.min(3.7, un * .34);
      L.bloco(uc, -.6, 0, un, H, d - 1.2, pared); L.telhado(uc - un / 2, uc + un / 2, -F, F - .9, H + .1, A * .82);
      o.face([L.P(uc - un / 2, -F + .02, H), L.P(uc + un / 2, -F + .02, H), L.P(uc, -F + .02, H + A * .8)], [-nx, 0, -nz], pared, LISO, [[0, 0], [2, 0], [1, 1]]);
      L.bloco(uc, F - .6, 0, un, H, 1.2, pared);
      // frontão recortado
      const per = voluta ? [[1, 0], [1, .16], [.84, .22], [.74, .52], [.54, .62], [.42, .92], [.2, 1.02], [.12, 1.24], [0, 1.3]] : [[1, 0], [1, .12], [0, 1.08]], pts = [...per.map(([a, b]) => [-a, b]), ...per.slice(0, -1).reverse()].map(([a, b]) => [uc + a * un / 2, H + b * A]);
      for (const [v, s] of [[F, 1], [F - 1, -1]]) o.face([[uc, H], ...pts].map(([a, b]) => L.P(a, v, b)), [nx * s, 0, nz * s], pared, LISO, [[uc, H], ...pts].map(([a, b]) => [a / 4, b / 4]));
      for (let i = 1; i < pts.length - 2 + 1; i++) if (i < pts.length - 1) o.viga(L.P(pts[i][0], F - .42, pts[i][1]), L.P(pts[i + 1][0], F - .42, pts[i + 1][1]), .42, friso, 1.4);
      const cume = H + per[per.length - 1][1] * A; L.bloco(uc, F - .5, cume, .8, .6, .8, friso); L.cruz(uc, F - .5, cume + .6, 1.7, C.escuro);
      for (const s of [-1, 1]) { L.bloco(uc + s * (un / 2 - .32), F + .08, 0, .64, H, .34, friso); L.bloco(uc + s * (un / 2 - .3), F - .4, H + A * .16, .5, .5, .5, friso); L.gomo(uc + s * (un / 2 - .3), F - .4, .26, H + A * .16 + .5, .03, H + A * .16 + 1.5, friso, LISO, 4); }
      for (const [h, e, a] of [[0, .85, .2], [H - .1, .42, .6]]) L.bloco(uc, F + .04, h, un + .3, e, a, friso);
      // óculo, porta e coro
      if (!voluta) { L.placa(uc - .95, uc + .95, F + .06, H - 2.3 + (H > 7.5 ? 2.2 : 1), H - .4 + (H > 7.5 ? 2.2 : 1), pared, [9, 6]); }
      const pw = Math.min(2.2, un * .26), ph = Math.min(3.7, H * .46);
      L.placa(uc - pw / 2, uc + pw / 2, F + .07, 0, ph, porta, [11, 7]); for (const s of [-1, 1]) L.bloco(uc + s * (pw / 2 + .17), F + .12, 0, .36, ph + .1, .4, friso); L.bloco(uc, F + .16, ph, pw + 1.2, .36, .5, friso);
      for (const s of [-1, 1]) o.viga(L.P(uc + s * (pw / 2 + .5), F + .26, ph + .36), L.P(uc, F + .26, ph + .36 + pw * .4), .24, friso);
      const jh = H - ph - 1.9; if (jh > 1.1) for (const i of un > 7 ? [-1, 0, 1] : [-1, 1]) janela(L, uc + i * un * .3, F, ph + 1.25, 1.05, Math.min(1.9, jh), friso, [9, 2], voluta);
      // laterais
      for (let v = -F + 2.6; v < F - 3; v += 4.2) for (const l of [-1, 1]) { const u = uc + l * (un / 2 + .05); L.lado(l, u, v - .6, v + .6, H * .45, H * .45 + 1.9, C.branco, [9, 2]); for (const s of [-1, 1]) L.bloco(u, v + s * .72, H * .45 - .1, .2, 2.1, .24, friso); for (const h of [H * .45 - .3, H * .45 + 1.9]) L.bloco(u, v, h, .3, .24, 1.8, friso); }
      for (const l of [-1, 1]) { L.bloco(uc + l * un / 2, -.6, H - .1, .5, .36, d - 1.2, friso); L.bloco(uc + l * un / 2, -.6, 0, .16, .85, d - 1.2, friso); }
      // torre
      for (const s of duas ? [-1, 1] : [torres]) {
        const u = s * (w / 2 - tw / 2), v = F - tw / 2 + .06, T = H + .4, B = 3.1;
        L.bloco(u, v, 0, tw, T, tw, pared); for (const a of [-1, 1]) for (const b of [-1, 1]) L.bloco(u + a * (tw / 2 - .2), v + b * (tw / 2 - .2), 0, .52, T + B, .52, friso);
        L.bloco(u, v, 0, tw + .2, .85, tw + .2, friso); L.bloco(u, v, T - .3, tw + .6, .4, tw + .6, friso); L.bloco(u, v, T, tw - .1, B, tw - .1, pared); L.bloco(u, v, T + B, tw + .6, .42, tw + .6, friso);
        const a = tw / 2 - .02, q2 = tw * .34; L.placa(u - q2, u + q2, v + a, T + .3, T + B - .15, pared, [9, 5]); for (const l of [-1, 1]) L.lado(l, u + l * a, v - q2, v + q2, T + .3, T + B - .15, pared, [9, 5]);
        janela(L, u, v + tw / 2, H * .52, .8, 1.5, friso);
        let r0 = tw * .52, h0 = T + B + .42; for (const [r, h] of [[.5, .5], [.4, 1.05], [.22, 1.5], [.1, 1.75], [.1, 2.3]]) { L.gomo(u, v, r0, h0, tw * r, T + B + .42 + h, pared); r0 = tw * r; h0 = T + B + .42 + h; }
        L.gomo(u, v, tw * .1, h0, .02, h0 + .9, friso); L.cruz(u, v, h0 + .7, 1.1, C.escuro);
        for (const a2 of [-1, 1]) for (const b of [-1, 1]) L.gomo(u + a2 * (tw / 2), v + b * (tw / 2), .24, T + B + .42, .03, T + B + 1.7, friso, LISO, 4);
      }
      o.malha(k.material);
    };
  }

  // ---------------------------------------------------------------- casario e palácios históricos
  function casarao(q) {
    const [nome, cParede, cFriso, andares, telha, balaustre, arco, , m] = q;
    return k => {
      const o = obra(k), [y0, y1] = chaoDe(m, k.solo), y = y1 + .1, cor = lin(cParede), friso = lin(cFriso), nobre = /Palácio/.test(nome), AL = nobre ? 5.2 : andares > 1 ? 4.1 : 4.6, topo = y + andares * AL, porta = lin([0x23583f, 0x2c5c8c, 0x5a3a22][nome.length % 3]);
      // de que lado do contorno fica o lado de fora
      let ar = 0; for (let i = 0, n = m.n[0]; i < n; i++) { const j = (i + 1) % n; ar += m.p[i * 2] * m.p[j * 2 + 1] - m.p[j * 2] * m.p[i * 2 + 1]; }
      o.contorno(m, 0, 0, cor, LISO, 0, 0, (L, a, b, n) => {
        const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], P = (e, f = 0) => [a[0] + t[0] * e + n[0] * f, a[1] + t[1] * e + n[1] * f], ang = Math.atan2(t[1], t[0]), faixa = (h, e, s, c = friso) => { const [x, z] = P(L / 2, 0); o.caixa(x, h, z, L + s, e, s * 2, ang, c, LISO, 4); };
        o.parede(a, b, y0 - 1, y + .7, n, C.pedra, [11, 4], 3, 3); o.parede(a, b, y + .7, topo + .4, n, cor, LISO, 4, 4);
        faixa(y + .55, .22, .1); faixa(topo, .5, .38); for (let i = 1; i < andares; i++) faixa(y + i * AL - .1, .34, .18);
        const nv = Math.floor(L / (nobre ? 3 : 2.8));
        for (let i = 0; i < nv; i++) for (let j = 0; j < andares; j++) {
          const e = (i + .5) * L / nv, h = y + j * AL + (j ? .55 : 0), w = nobre ? 1.5 : 1.25, terreo = j === 0, ab = terreo && (i % 3 === 1 || nv < 3), hj = AL - (terreo ? 1.1 : 1.5), h0 = ab ? h : h + (terreo ? 1 : .1), h1 = h + hj;
          o.parede(P(e - w / 2, .05), P(e + w / 2, .05), h0, h1, n, ab ? porta : arco ? cor : C.branco, ab ? [11, 7] : arco ? [9, 0] : [9, 2]);
          for (const s of [-1, 1]) { const [x, z] = P(e + s * (w / 2 + .1), .06); o.caixa(x, h0, z, .2, h1 - h0, .2, ang, friso, LISO, 4); }
          const [x, z] = P(e, .1); o.caixa(x, h1, z, w + .6, .24, .32, ang, friso, LISO, 4); if (!ab) o.caixa(x, h0 - .2, z, w + .5, .2, .34, ang, friso, LISO, 4);
          if (nobre && j) { const [bx, bz] = P(e, .5); o.caixa(bx, h - .1, bz, w + .7, .16, .8, ang, friso, LISO, 4); o.parede(P(e - w / 2 - .3, .88), P(e + w / 2 + .3, .88), h, h + .95, n, C.um, [9, 3]); o.caixa(P(e, .88)[0], h + .9, P(e, .88)[1], w + .75, .12, .16, ang, friso, LISO, 4); }
        }
        for (const e of [.3, L - .3]) if (L > 4) { const [x, z] = P(e, .04); o.caixa(x, y, z, .6, topo - y, .24, ang, friso, LISO, 4); }
        if (balaustre) {
          o.parede(P(0, .02), P(L, .02), topo + .5, topo + 1.6, n, C.um, [9, 3], 2.6); o.parede(P(0, -.18), P(L, -.18), topo + .4, topo + 1.6, [-n[0], -n[1]], C.um, [9, 3], 2.6); const [x, z] = P(L / 2, -.08); o.caixa(x, topo + 1.55, z, L + .3, .16, .42, ang, friso, LISO, 4);
          // estátuas e vasos na platibanda
          const ne = Math.max(1, Math.round(L / 5.5)); if (L > 3) for (let i = 0; i <= ne; i++) { const [px, pz] = P(i * L / ne, -.08); o.caixa(px, topo + .4, pz, .6, 1.5, .6, ang, friso, LISO, 4); if (nobre) { o.caixa(px, topo + 1.9, pz, .46, 1, .36, ang, C.cinza, LISO, 4); o.caixa(px, topo + 2.9, pz, .34, .55, .3, ang, C.cinza, LISO, 4); o.caixa(px, topo + 3.5, pz, .22, .28, .22, ang, C.cinza, LISO, 4); } else coluna(o, px, pz, topo + 1.9, .6, .22, friso); }
        }
        return true;
      }, ar > 0 ? 1 : -1);
      if (telha) { // quatro águas sobre o retângulo do contorno
        const r = retangulo(m, 0, m.n[0]), [cx, cz] = r.reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4], [0, 0]), e = 1.05, R = r.map(p => [cx + (p[0] - cx) * e, cz + (p[1] - cz) * e]), L1 = Math.hypot(R[1][0] - R[0][0], R[1][1] - R[0][1]), L2 = Math.hypot(R[2][0] - R[1][0], R[2][1] - R[1][1]);
        const Q = L1 >= L2 ? R : [R[1], R[2], R[3], R[0]], lo = Math.max(L1, L2), cu = Math.min(L1, L2), alto = cu * .27, u = [(Q[1][0] - Q[0][0]) / lo, (Q[1][1] - Q[0][1]) / lo], g = (lo - cu) / 2, h = topo + (balaustre ? .7 : .45), c1 = [cx - u[0] * g, cz - u[1] * g], c2 = [cx + u[0] * g, cz + u[1] * g];
        const V = (p, a) => [p[0], h + a, p[1]], ag = (l, base) => { const mx = (l[0][0] + l[1][0]) / 2 - cx, mz = (l[0][1] + l[1][1]) / 2 - cz; o.face(l.map((p, i) => V(p, i > 1 ? alto : 0)), [mx, 9, mz], C.telha, [7, 0], base); }, T = lo / 3.2, S = cu / 6 + .4;
        ag([Q[0], Q[1], c2, c1], [[0, 0], [T, 0], [T * .75, S], [T * .25, S]]); ag([Q[2], Q[3], c1, c2], [[0, 0], [T, 0], [T * .75, S], [T * .25, S]]); ag([Q[1], Q[2], c2], [[0, 0], [cu / 3.2, 0], [cu / 6.4, S]]); ag([Q[3], Q[0], c1], [[0, 0], [cu / 3.2, 0], [cu / 6.4, S]]);
      }
      o.tampa(m, topo + .42, 1, C.cinza, LISO, 4);
      o.malha(k.material);
    };
  }


  // ---------------------------------------------------------------- letreiros de fachada (só nome e cores, sem logotipo)
  const folhas = new Map();
  function letreiro(k, texto, fundo, tinta, prop) {
    const ch = [texto, fundo, tinta, prop].join("|");
    if (!folhas.has(ch)) {
      const c = document.createElement("canvas"); c.width = 1024; c.height = Math.max(64, Math.min(1024, Math.round(1024 / prop)));
      const g = c.getContext("2d"), linhas = texto.split("\n"), al = c.height / linhas.length;
      g.fillStyle = fundo; g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = tinta; g.textAlign = "center"; g.textBaseline = "middle";
      const fonte = t => { g.font = `800 ${t}px "Barlow Condensed","Arial Narrow",Arial,sans-serif`; };
      // a largura é proporcional ao corpo da letra: uma medida basta
      linhas.forEach((l, i) => { fonte(100); fonte(Math.max(10, Math.floor(Math.min(al * .82, 96000 / Math.max(1, g.measureText(l).width))))); g.fillText(l, 512, al * (i + .54)); });
      folhas.set(ch, new k.T.BasicMaterial({ map: k.textura(c) }));
    }
    return folhas.get(ch);
  }
  /** Placa com texto: centro (x, y, z), normal (nx, nz), largura e altura em metros. */
  function placa(k, texto, x, y, z, n, w, h, fundo, tinta) {
    const g = new k.T.BufferGeometry(), at = (q, a, d) => g.setAttribute(q, new k.T.BufferAttribute(new Float32Array(a), d));
    at("position", [-w / 2, -h / 2, 0, w / 2, -h / 2, 0, w / 2, h / 2, 0, -w / 2, h / 2, 0], 3); at("normal", [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3); at("uv", [0, 0, 1, 0, 1, 1, 0, 1], 2); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeBoundingSphere();
    const m = new k.T.Mesh(g, letreiro(k, texto, fundo, tinta, w / h));
    m.position.set(x - k.ox + n[0] * .06, y, z - k.oz + n[1] * .06);
    m.rotation.y = Math.atan2(n[0], n[1]);
    m.updateMatrix(); m.matrixAutoUpdate = false; m.name = "letreiro";
    k.grupo.add(m);
    return m;
  }
  const giroDe = m => { let a = 0; for (let i = 0, n = m.n[0]; i < n; i++) { const j = (i + 1) % n; a += m.p[i * 2] * m.p[j * 2 + 1] - m.p[j * 2] * m.p[i * 2 + 1]; } return a > 0 ? 1 : -1; };
  /** Totem de beira de rua: poste duplo com placa dos dois lados. */
  function totem(k, o, x, z, n, alto, w, h, texto, fundo, tinta, cor) {
    const y = k.solo(x, z), t = [-n[1], n[0]];
    for (const s of [-1, 1]) o.caixa(x + t[0] * s * w * .3, y - .5, z + t[1] * s * w * .3, .3, alto - h + .6, .3, Math.atan2(t[1], t[0]), cor, LISO, 4);
    o.caixa(x, y + alto - h, z, w + .2, h, .42, Math.atan2(t[1], t[0]), cor, LISO, 4);
    for (const s of [-1, 1]) placa(k, texto, x + n[0] * s * .22, y + alto - h / 2, z + n[1] * s * .22, [n[0] * s, n[1] * s], w, h - .2, fundo, tinta);
  }

  // ---------------------------------------------------------------- shopping, outlet e pavilhão
  /** Volume grande com vitrine no térreo da frente, painel em cima, faixa de cor e casa de máquinas na laje. */
  function volume(q, e) {
    return k => {
      const o = obra(k), m = q.m, [y0, y1] = chaoDe(m, k.solo), y = y1 + .1, H = y + e.alto, [px, pz, nx, nz] = q.porta, cor = lin(e.parede), faixa = lin(e.faixa), giro = giroDe(m);
      o.contorno(m, 0, 0, cor, [8, 0], 0, 0, (L, a, b, n) => {
        const frente = n[0] * nx + n[1] * nz > .6 && L > 9, t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], P = (u, f = 0) => [a[0] + t[0] * u + n[0] * f, a[1] + t[1] * u + n[1] * f], ang = Math.atan2(t[1], t[0]);
        o.parede(a, b, y0 - 1.5, y + .35, n, C.pedra, [11, 4], 3, 3);
        if (frente) { o.parede(a, b, y + .35, y + 4.4, n, C.um, [8, 1], 4.5, 0); const c = P(L / 2, .9); o.caixa(c[0], y + 4.4, c[1], L, .35, 1.9, ang, faixa, LISO, 4); }
        else o.parede(a, b, y + .35, y + 4.4, n, cor, e.galpao ? [7, 2] : [8, 0], 5, 4);
        o.parede(a, b, y + 4.4, H, n, cor, e.galpao ? [7, 2] : [8, 0], 5, 4);
        const c = P(L / 2, 0); o.caixa(c[0], H - 1.1, c[1], L + .3, .8, .36, ang, faixa, LISO, 4); o.caixa(c[0], H, c[1], L + .2, .5, .3, ang, cor, LISO, 4);
        const np = Math.floor(L / 9); if (L > 14) for (let i = 1; i < np; i++) { const p = P(i * L / np, .06); o.caixa(p[0], y, p[1], .5, e.alto - 1.1, .3, ang, C.branco, LISO, 4); }
        if (e.vidro && frente) o.parede(P(L * .15, .1), P(L * .85, .1), y + 5.4, H - 1.6, n, C.um, [8, 3], 6, 6);
        return true;
      }, giro);
      o.tampa(m, H, 1, C.teto, LISO, 6);
      // pórtico da entrada
      const t = [-nz, nx], ang = Math.atan2(t[1], t[0]), w = Math.min(16, q.porta[4] * .8), R = (u, f) => [px + t[0] * u + nx * f, pz + t[1] * u + nz * f];
      o.parede(R(-w / 2, .16), R(w / 2, .16), y, y + 4.2, [nx, nz], C.um, [8, 2], 4, 0);
      let c = R(0, 1.9); o.caixa(c[0], y + 4.6, c[1], w + 1.4, .9, 4.2, ang, faixa, LISO, 4);
      for (const u of [-w / 2, w / 2]) { c = R(u, 3.4); o.caixa(c[0], y - 1, c[1], .55, 5.6, .55, ang, C.branco, LISO, 4); }
      placa(k, e.nome, R(0, .5)[0], Math.min(H - 2.6, y + 8), R(0, .5)[1], [nx, nz], Math.min(w * 1.3, 20), Math.min(3.4, e.alto * .24), e.fundo, e.tinta);
      // laje: ar-condicionado e claraboia
      const [mx, mz] = q.c; for (const [a, b, l, h, d] of [[-14, -8, 9, 2.4, 5], [13, 6, 7, 2, 4], [2, -14, 6, 1.8, 4], [-6, 12, 12, 1.3, 6]]) if (Math.min(q.w, q.d) > 50) o.caixa(mx + t[0] * a + nx * b, H, mz + t[1] * a + nz * b, l, h, d, ang, C.cinza, LISO, 4);
      e.mais?.(k, o, { y, H, R, t, n: [nx, nz], ang, w });
      o.malha(k.material);
    };
  }
  const OB = D.obras;
  const GRANDES = {
    bourbon: { alto: 13.4, parede: 0xe9e1d0, faixa: 0x7c1d2a, nome: "BOURBON SHOPPING", fundo: "#7c1d2a", tinta: "#fff7e6", vidro: true },
    bourbonsl: { alto: 11, parede: 0xe6ded0, faixa: 0x7c1d2a, nome: "BOURBON SHOPPING", fundo: "#7c1d2a", tinta: "#fff7e6", vidro: true },
    outlet: { alto: 10.5, parede: 0xf1ede4, faixa: 0x2b2f36, nome: "I FASHION OUTLET", fundo: "#22262c", tinta: "#ffffff", vidro: true },
    // caixa cênica mais alta atrás da plateia
    teatro: { alto: 17, parede: 0xf2f1ec, faixa: 0x35424d, nome: "TEATRO FEEVALE", fundo: "#22384d", tinta: "#ffffff", vidro: true,
      mais(k, o, { y, H, t, n, ang }) { const [x, z] = OB.teatro.c; o.caixa(x - n[0] * 12, H, z - n[1] * 12, 30, 9.5, 22, ang, lin(0xcfd3d4), [8, 0], 5); } },
    // fachada de colunas brancas com frontão e a estátua no estacionamento
    havan: { alto: 11.5, parede: 0xf4f5f3, faixa: 0x0b3f96, nome: "HAVAN", fundo: "#0b3f96", tinta: "#ffffff", solta: true,
      mais(k, o, { y, H, R, n, ang }) {
        const B = C.branco, W = Math.min(46, OB.havan.w * .62), at = (u, f, y0, w, h, d, cor = B) => { const c = R(u, f); o.caixa(c[0], y0, c[1], w, h, d, ang, cor, LISO, 4); };
        for (let i = 0; i < 8; i++) { const u = -W / 2 + W * i / 7; if (Math.abs(u) < 4) continue; const c = R(u, 5.2); at(u, 5.2, y - 1, 1.7, 1.5, 1.7); coluna(o, c[0], c[1], y + .5, H - y - 1.4, .55, B); at(u, 5.2, H - .9, 1.6, .5, 1.6); }
        at(0, 3.2, H - .4, W + 3, 1.3, 6.4); at(0, 6.3, H - .2, W + 3.6, .3, .5, lin(0x0b3f96));
        const p = (u, f, h) => { const c = R(u, f); return [c[0], h, c[1]]; }, t = H + .9, m = W / 2 + 1.5;
        for (const f of [6.3, .2]) { const q = [p(-m, f, t), p(m, f, t), p(0, f, t + 5.2)]; o.face([q[0], q[1], q[2], q[2]], [n[0], 0, n[1]], B, LISO); }
        for (const l of [-1, 1]) o.face([p(l * m, .2, t), p(l * m, 6.3, t), p(0, 6.3, t + 5.2), p(0, .2, t + 5.2)], [n[1] * -l * .3, .9, n[0] * l * .3], lin(0xdfe3e6), LISO);
        // estátua com tocha: pedestal de pedra e figura verde-cobre
        const V = lin(0x6fa391), E = R(W / 2 + 12, 14), b = k.solo(E[0], E[1]);
        o.caixa(E[0], b - 1, E[1], 6.4, 3, 6.4, ang, C.pedra, [11, 4], 3); o.caixa(E[0], b + 2, E[1], 4.4, 8, 4.4, ang, C.pedra, [11, 4], 3); o.caixa(E[0], b + 10, E[1], 5, .6, 5, ang, C.pedra, LISO, 4);
        for (const [r, h0, h] of [[1.55, 10.6, 2.6], [1.38, 13.2, 2.4], [1.2, 15.6, 2.2], [1.3, 17.8, 1.5], [.4, 19.3, .5], [.58, 19.8, 1.3]]) coluna(o, E[0], E[1], b + h0, h, r, V);
        for (let i = 0; i < 7; i++) { const a = -1.2 + i * .4; o.viga([E[0], b + 21, E[1]], [E[0] + Math.sin(a) * 1.5 * Math.cos(ang), b + 21 + Math.cos(a) * 1.1, E[1] + Math.sin(a) * 1.5 * Math.sin(ang)], .14, V); }
        const q = u => [E[0] + Math.cos(ang) * u, E[1] + Math.sin(ang) * u]; let c = q(1.1), d = q(1.7);
        o.viga([c[0], b + 18.8, c[1]], [d[0], b + 23.2, d[1]], .55, V); o.caixa(d[0], b + 23.1, d[1], .9, .3, .9, ang, V, LISO, 4); coluna(o, d[0], d[1], b + 23.4, .9, .3, lin(0xffc65a));
        c = q(-1.2); o.caixa(c[0] + n[0] * .9, b + 16.6, c[1] + n[1] * .9, 1, 1.5, .3, ang, V, LISO, 4);
      } },
    // o telhado dos pavilhões é em arcos ao longo do comprimento
    fenac: { alto: 9.4, parede: 0xeef0f0, faixa: 0x1f5fa8, nome: "FENAC", fundo: "#1f5fa8", tinta: "#ffffff", galpao: true,
      mais(k, o, { y, H, R, n }) {
        for (let i = -2; i <= 2; i++) { const p = R(i * 5, 16), b = k.solo(p[0], p[1]); o.caixa(p[0], b, p[1], .14, 10, .14, 0, C.aco, LISO, 4); o.face([[p[0], b + 8, p[1]], [p[0] + n[1] * 2.6, b + 8, p[1] - n[0] * 2.6], [p[0] + n[1] * 2.6, b + 9.8, p[1] - n[0] * 2.6], [p[0], b + 9.8, p[1]]], [n[0], 0, n[1]], lin([0x1f5fa8, 0xc8102e, 0x2f8f46, 0xf2c230, 0xffffff][i + 2]), LISO); }
      } },
  };

  // ---------------------------------------------------------------- lanchonetes de esquina, com totem
  function lanchonete(q, nome, parede, faixa, fundo, tinta) {
    return k => {
      const o = obra(k), m = q.m, [y0, y1] = chaoDe(m, k.solo), y = y1 + .1, H = y + 5.2, cor = lin(parede), fx = lin(faixa), giro = giroDe(m);
      o.contorno(m, 0, 0, cor, LISO, 0, 0, (L, a, b, n) => {
        const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], P = (u, f = 0) => [a[0] + t[0] * u + n[0] * f, a[1] + t[1] * u + n[1] * f], ang = Math.atan2(t[1], t[0]), c = P(L / 2, 0);
        o.parede(a, b, y0 - 1, y + .6, n, C.pedra, [11, 4], 3, 3); o.parede(a, b, y + .6, H, n, cor, LISO, 4, 4);
        if (L > 5) { o.parede(P(.8, .07), P(L - .8, .07), y + .6, y + 3.1, n, C.um, [8, 1], 4, 0); placa(k, nome, P(L / 2, .3)[0], y + 4.3, P(L / 2, .3)[1], n, Math.min(L * .6, 6.4), 1.1, fundo, tinta); }
        o.caixa(c[0], y + 3.4, c[1], L + .4, .28, .9, ang, fx, LISO, 4); o.caixa(c[0], H, c[1], L + .3, .7, .36, ang, fx, LISO, 4);
        return true;
      }, giro);
      o.tampa(m, H + .1, 1, C.teto, LISO, 5);
      o.caixa(q.c[0], H, q.c[1], 3.4, 1.5, 2.2, Math.atan2(q.n[0], -q.n[1]), C.cinza, LISO, 4);
      totem(k, o, q.c[0] + q.n[0] * (q.d / 2 + 2.6) - q.n[1] * q.w * .3, q.c[1] + q.n[1] * (q.d / 2 + 2.6) + q.n[0] * q.w * .3, q.n, 11.5, 3.6, 3.4, nome.replace(" ", "\n"), fundo, tinta, fx);
      o.malha(k.material);
    };
  }

  // ---------------------------------------------------------------- enxaimel de Hamburgo Velho
  function enxaimel(q) {
    return k => {
      const o = obra(k), n = q.n, y0 = Math.min(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => k.solo(q.c[0] - n[1] * a * q.w / 2 + n[0] * b * q.d / 2, q.c[1] + n[0] * a * q.w / 2 + n[1] * b * q.d / 2))), y = k.solo(q.c[0] + n[0] * q.d / 2, q.c[1] + n[1] * q.d / 2) + .5;
      const L = local(o, q.c[0], q.c[1], n, y), w = q.w / 2, d = q.d / 2, H = 5.6, MAD = lin(0x3b2618), CAL = lin(0xf3eee0), A = d * 1.15; L.o = o;
      L.bloco(0, 0, y0 - y - 1, q.w + .3, y - y0 + 1, q.d + .3, C.pedra, [11, 4], 3); L.bloco(0, 0, 0, q.w, H, q.d, CAL, [11, 6], 4);
      const pau = (a, b, e = .2) => o.viga(a, b, e, MAD);
      // montantes, travessas e escoras nas quatro faces
      for (const s of [-1, 1]) {
        const nv = Math.max(4, Math.round(q.w / 2)), F = (u, h) => L.P(u, s * (d + .03), h), nl = Math.max(3, Math.round(q.d / 2)), S = (v, h) => L.P(s * (w + .03), v, h);
        for (let i = 0; i <= nv; i++) pau(F(-w + i * q.w / nv, 0), F(-w + i * q.w / nv, H)); for (const h of [.1, 1.2, 2.8, 4, H]) pau(F(-w, h), F(w, h));
        for (const [u, g] of [[-w, 1], [w, -1]]) { pau(F(u, 0), F(u + g * q.w / nv, 2.8)); pau(F(u, 2.8), F(u + g * q.w / nv, H)); }
        for (let i = 0; i <= nl; i++) pau(S(-d + i * q.d / nl, 0), S(-d + i * q.d / nl, H)); for (const h of [.1, 1.2, 2.8, 4, H]) pau(S(-d, h), S(d, h));
        for (let i = 0; i < nv; i++) { const u = -w + (i + .5) * q.w / nv, porta = i === (nv >> 1) && s > 0; o.face([L.P(u - .45, s * (d + .05), porta ? 0 : 1.25), L.P(u + .45, s * (d + .05), porta ? 0 : 1.25), L.P(u + .45, s * (d + .05), 2.6), L.P(u - .45, s * (d + .05), 2.6)], [n[0] * s, 0, n[1] * s], porta ? lin(0x23583f) : C.branco, porta ? [11, 7] : [9, 2]); }
        // telhado íngreme, com as empenas nas laterais
        o.face([L.P(-w - .5, s * (d + .7), H - .8), L.P(w + .5, s * (d + .7), H - .8), L.P(w + .5, 0, H + A), L.P(-w - .5, 0, H + A)], [n[0] * s, 1, n[1] * s], C.telha, [7, 0], [[0, 0], [q.w / 3.2, 0], [q.w / 3.2, 2.6], [0, 2.6]]);
        o.face([L.P(s * w, -d, H), L.P(s * w, d, H), L.P(s * w, 0, H + A)], [L.t[0] * s, 0, L.t[1] * s], CAL, [11, 6], [[0, 0], [2, 0], [1, 1]]); pau(S(-d * .5, H), S(-d * .5, H + A * .5)); pau(S(d * .5, H), S(d * .5, H + A * .5)); pau(S(0, H), S(0, H + A)); pau(S(-d * .5, H + A * .5), S(d * .5, H + A * .5));
      }
      o.malha(k.material);
    };
  }

  // ---------------------------------------------------------------- Monumento ao Sapateiro
  function sapateiro(x, z) {
    return k => {
      const o = obra(k), y = k.solo(x, z), BR = lin(0x5c4a33), n = [0, 1], L = local(o, x, z, n, y); L.o = o;
      for (const [w, h0, h] of [[5, -1, 1.35], [4, .35, .35], [2.4, .7, 2.1]]) L.bloco(0, 0, h0, w, h, w, C.pedra, [11, 4], 3);
      // artesão sentado, com o sapato na mão
      L.bloco(0, -.25, 2.8, .7, .6, .6, BR); L.bloco(0, -.2, 3.4, .72, .95, .42, BR); L.gomo(0, -.2, .2, 4.4, .24, 4.62, BR); L.gomo(0, -.2, .24, 4.62, .14, 4.86, BR);
      for (const s of [-1, 1]) { o.viga(L.P(s * .22, 0, 3.45), L.P(s * .24, .62, 3.4), .26, BR); o.viga(L.P(s * .24, .62, 3.4), L.P(s * .24, .66, 2.8), .22, BR); o.viga(L.P(s * .42, -.15, 4.15), L.P(s * .3, .45, 3.75), .18, BR); }
      L.bloco(0, .6, 3.62, .5, .16, .24, BR); placa(k, "AO SAPATEIRO", x, y + 1.9, z + 1.22, n, 2, .5, "#3b2f22", "#e9d9a8");
      o.malha(k.material);
    };
  }

  // ---------------------------------------------------------------- registro
  // pontos: [x, z, topo] dentro dos prédios que o modelo substitui; caixas: colisão extra [x, z, meia-largura, meia-profundidade, ângulo, base, topo]
  const lista = [], troca = (q, topo) => q.troca.map(p => [p[0], p[1], topo]);
  for (const [ch, e] of Object.entries(GRANDES)) if (OB[ch]?.porta) lista.push({ nome: e.nome, x: OB[ch].troca[0]?.[0] ?? OB[ch].c[0], z: OB[ch].troca[0]?.[1] ?? OB[ch].c[1], erguer: volume(OB[ch], e), pontos: troca(OB[ch], e.alto), caixas: e.solta ? [[...OB[ch].c, OB[ch].w / 2, OB[ch].d / 2, Math.atan2(OB[ch].n[0], -OB[ch].n[1]), -1, 200]] : [] });
  const LANCHES = { mc1: ["McDonald's", 0xf3efe6, 0xb3161d, "#c8161d", "#ffc72c"], mc2: ["McDonald's", 0xf3efe6, 0xb3161d, "#c8161d", "#ffc72c"], bk1: ["Burger King", 0xe9dcc4, 0x7a3a1c, "#d62300", "#f5ebdc"] };
  for (const [ch, e] of Object.entries(LANCHES)) if (OB[ch]) lista.push({ nome: e[0], x: OB[ch].troca[0]?.[0] ?? OB[ch].c[0], z: OB[ch].troca[0]?.[1] ?? OB[ch].c[1], erguer: lanchonete(OB[ch], ...e), pontos: troca(OB[ch], 5.6), caixas: [] });
  const casa = OB["Casa Schmitt-Presser"]; if (casa) lista.push({ nome: "Casa Schmitt-Presser", x: casa.troca[0]?.[0] ?? casa.c[0], z: casa.troca[0]?.[1] ?? casa.c[1], erguer: enxaimel(casa), pontos: troca(casa, 6), caixas: [] });
  lista.push({ nome: "Monumento ao Sapateiro", x: 28, z: -283, erguer: sapateiro(28, -283), pontos: [], caixas: [[28, -283, 2.5, 2.5, 0, -1, 200]] });
  for (const q of D.igrejas ?? []) lista.push({ nome: q[0], x: q[13][0][0], z: q[13][0][1], erguer: igreja(q), pontos: q[13].map(p => [p[0], p[1], q[14] ? q[14] * .35 : Math.min(22, 6 + q[3] * .8)]), caixas: [] });
  for (const q of D.historicos ?? []) lista.push({ nome: q[0], x: q[7][0][0], z: q[7][0][1], erguer: casarao(q), pontos: q[7].map(p => [p[0], p[1], q[3] * 4.6 + 1]), caixas: [] });
  // prédios que o mapa tem no caminho do trem e debaixo da cobertura dos postos, e os que não existem (canteiro e asfalto, dados/falsos.js): saem, sem colisão
  for (const p of [...D.trem.troca, ...D.postos.flatMap(q => q[4]), ...(window.VSFalsos ?? [])]) lista.push({ nome: "", x: p[0], z: p[1], erguer() { }, pontos: [[p[0], p[1], 0]], caixas: [] });
  const porLadrilho = new Map();
  for (const q of lista) {
    const c = Math.floor(q.x / LADO) + "_" + Math.floor(q.z / LADO);
    if (!porLadrilho.has(c)) porLadrilho.set(c, []);
    porLadrilho.get(c).push(q);
  }
  const pisos = (OX, addSurface) => window.MTACidadeNH?.pisos?.(OX, addSurface);
  return Object.freeze({ lista, porLadrilho, pisos, semPilar: [], limpos: [], pecas: { obra, lin, C, LISO, placa, totem, local, casarao, coluna } });
})();
