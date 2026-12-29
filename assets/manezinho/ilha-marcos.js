/* Manezinho GTA — Ilha real: marcos com modelo próprio (?ilha).
   Beiramar Shopping, Ponte Hercílio Luz, Catedral Metropolitana, Mercado Público e trapiche da Beira-Mar com o catamarã.
   Contornos vindos do cadastro (ilha/marcos.js); alturas do levantamento de relevo. A geometria usa as células 8 a 11
   do atlas de ilha-visual.js. O motor chama erguer() quando o ladrilho do marco é montado. */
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
    const P = [], N = [], K = [], U = [], A = [], I = [];
    let v = 0;
    const o = {
      // polígono convexo; "fora" diz para que lado olha; cel = [linha, coluna]
      face(pts, fora, cor, cel, uv) {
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

  // ---------------------------------------------------------------- Beiramar Shopping
  // base clara com vitrines, quatro andares de garagem com peitoril marrom recuando em degraus, esplanada e bloco central
  const S = D.shopping;
  function shopping(k) {
    const o = obra(k), [y0, yb] = chaoDe(S.base, k.solo), terreo = yb + 4.7, B = yb + 8.4, AND = 3.05;
    // portas principais: a quina da Bocaiúva e a fachada sudoeste
    // a porta principal fica onde está o endereço (Rua Bocaiúva)
    const lb = D.lugares.find(q => /^beira ?mar shopping$/i.test(q[0])), portas = [lb ? [lb[2], lb[3]] : [322, -1437], [300, -1364], [392, -1415]];
    const perto = (a, b) => portas.some(([x, z]) => { const L2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, t = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / L2)); return Math.hypot(a[0] + (b[0] - a[0]) * t - x, a[1] + (b[1] - a[1]) * t - z) < 9; });
    let q = 0, letreiros = 0;
    o.contorno(S.base, y0 - 1, B, C.creme, [8, 0], 0, 0, (L, a, b, n) => {
      const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, P = (d, f = 0) => [a[0] + tx * d + n[0] * f, a[1] + tz * d + n[1] * f], porta = L > 4.5 && perto(a, b), yr = Math.max(k.solo(...P(L * .1, 1)), k.solo(...P(L * .5, 1)), k.solo(...P(L * .9, 1))) + .12, alto = Math.min(terreo - .5, yr + 4.6);
      o.parede(a, b, y0 - 1, yr + .4, n, C.pedra, [11, 4], 3, 3);
      if (L < 4.5) { o.parede(a, b, yr + .4, B, n, C.creme, [8, 0], 3, 3); return true; }
      // térreo: vitrines entre pilares; a porta toma o meio do trecho
      const nv = Math.max(1, Math.round(L / 5.2)), vao = L / nv;
      for (let i = 0; i < nv; i++) {
        const m = porta && Math.abs(i - (nv - 1) / 2) < 1.1, d0 = i * vao, d1 = d0 + vao;
        o.parede(P(d0 + .35, m ? .12 : -.18), P(d1 - .35, m ? .12 : -.18), yr + (m ? -.1 : .4), alto, n, C.um, m ? [8, 2] : (q++ % 5 === 3 ? [8, 0] : [8, 1]), 0, 0);
        const [px, pz] = P(d0); o.caixa(px, yr - .8, pz, .75, alto - yr + .8, .7, Math.atan2(tz, tx), C.branco, [8, 0], 4);
      }
      // marquise
      if (terreo - alto > .55) o.parede(a, b, alto, terreo, n, C.creme, [8, 0], 3.2, 3.2);
      const [mx, mz] = P(L / 2, porta ? 2.1 : .8);
      o.caixa(mx, alto - .05, mz, porta ? Math.min(L, 22) : L, .6, porta ? 4.6 : 2, Math.atan2(tz, tx), porta ? C.marrom : C.branco, [8, 0], 4);
      if (porta) for (const l of [-1, 1]) { const [cx, cz] = P(L / 2 + l * Math.min(L, 21) / 2 * .92, 3.9); o.caixa(cx, yr - .8, cz, .55, alto - yr + .8, .55, Math.atan2(tz, tx), C.branco, [8, 0], 4); }
      // andar das lojas: painéis claros, anúncios e o nome
      o.parede(P(0), P(L), terreo, B, n, C.creme, [8, 0], 3.2, 3.2);
      if (L > 15) {
        const w = Math.min(L * .8, 26), h = w / 8.4;
        if (letreiros++ < 5) o.letras(P, L / 2 - w / 2, L / 2 + w / 2, .22, terreo + .45, terreo + .45 + Math.min(h, 3), n, [8, 4]);
      } else if (L > 7 && q % 2) o.parede(P(L / 2 - 1.5, .2), P(L / 2 + 1.5, .2), terreo + .4, terreo + 3.3, n, C.um, [10, 4]);
      return true;
    });
    o.tampa(S.base, B, 1, C.cinza, [8, 0], 4);
    for (let a = 0; a < 4; a++) {
      const p = S["p" + a], r = S["r" + a], y = B + a * AND;
      o.contorno(p, y - .35, y + 1.05, C.marrom, [8, 0], 3.2, 3.2);
      o.contorno(p, y + 1.05, y + 1.2, C.marromE, [8, 0], 3.2, 3.2);
      o.tampa(p, y - .35, -1, C.cinza, [8, 0], 4);
      if (a < 3) { o.tampa(p, y + 1.0, 1, C.marromE, [8, 0], 4); }
      o.contorno(r, y + 1, y + AND - .3, C.um, [10, 2], 5, 0);
    }
    // esplanada com vagas, bloco central chanfrado, claraboia e casas de máquinas
    const yd = B + 4 * AND - .3, yn = yd + 6.2, yt = yd + 9;
    o.contorno(S.p3, yd - .4, yd + 1.1, C.marrom, [8, 0], 3.2, 3.2);
    o.contorno(S.p3, yd, yd + 1.1, C.cinza, [8, 0], 3.2, 3.2, null, -1);
    o.tampa(S.p3, yd, 1, C.um, [10, 6], 5.2);
    o.contorno(S.nucleo, yd, yn, C.creme, [8, 0], 4, 3.1);
    const n = S.nucleo.n[0], c = (m, i) => [m.p[i * 2], m.p[i * 2 + 1]];
    if (S.topo.n[0] === n) for (let i = 0; i < n; i++) {
      // chanfro: liga cada vértice do bloco ao vértice mais próximo do topo
      const prox = q => { let m = 0, md = 1e9; for (let j = 0; j < n; j++) { const t = c(S.topo, j), d = Math.hypot(t[0] - q[0], t[1] - q[1]); if (d < md) { md = d; m = j; } } return c(S.topo, m); };
      const a = c(S.nucleo, i), b = c(S.nucleo, (i + 1) % n), ta = prox(a), tb = prox(b), [mx, mz] = meio(S.nucleo);
      o.face([[a[0], yn, a[1]], [b[0], yn, b[1]], [tb[0], yt, tb[1]], [ta[0], yt, ta[1]]], [(a[0] + b[0]) / 2 - mx, 20, (a[1] + b[1]) / 2 - mz], C.branco, [8, 0], [[0, 0], [8, 0], [8, 1], [0, 1]]);
    }
    o.tampa(S.topo, yt, 1, C.teto, [8, 0], 9);
    const cl = S.claraboia, cx = (cl[0] + cl[2] + cl[4] + cl[6]) / 4, cz = (cl[1] + cl[3] + cl[5] + cl[7]) / 4;
    for (let i = 0; i < 4; i++) { const a = [cl[i * 2], cl[i * 2 + 1]], b = [cl[(i * 2 + 2) % 8], cl[(i * 2 + 3) % 8]], f = [(a[0] + b[0]) / 2 - cx, 0, (a[1] + b[1]) / 2 - cz]; o.parede(a, b, yt, yt + .9, [f[0], f[2]], C.branco, [8, 0], 4, 4); o.face([[a[0], yt + .9, a[1]], [b[0], yt + .9, b[1]], [cx, yt + 5.4, cz]], [f[0], 20, f[2]], C.um, [8, 3], [[0, 0], [4, 0], [2, 3]]); }
    o.caixa(374, yt, -1414, 8, 3.2, 6, .9, C.marrom, [8, 0], 3); o.caixa(331, yt, -1366, 7, 3.6, 5, .9, C.marrom, [8, 0], 3); o.caixa(336, yt, -1350, 5, 2, 9, .9, C.cinza, [8, 0], 3);
    // painel de luz: postes da esplanada
    for (const [x, z] of [[310, -1422], [286, -1396], [306, -1362], [336, -1440], [398, -1412]]) { o.viga([x, yd, z], [x, yd + 5, z], .14, C.escuro); o.caixa(x, yd + 5, z, .9, .12, .4, .6, C.um, [10, 7], 0); }
    o.malha(k.material);
    // floreiras nos degraus
    const f = obra(k);
    for (let a = 0; a < 3; a++) f.contorno(S["p" + a], 0, 0, C.um, [7, 6], 0, 0, (L, p, q2, nn) => { if (L > 6) { const y = B + a * AND + 1; f.parede([p[0] - nn[0] * .25, p[1] - nn[1] * .25], [q2[0] - nn[0] * .25, q2[1] - nn[1] * .25], y, y + .65, nn, [.9, .85, .7], [7, 6], 1.6, 0); } return true; });
    f.malha(k.material, false);
  }

  // ---------------------------------------------------------------- Ponte Hercílio Luz
  // eixo do tabuleiro (OSM): s em metros a partir da cabeceira insular
  const H = { a: [-1330.8, -502.5, 23.74], b: [-2056.1, -347.6, 24.35] };
  H.L = Math.hypot(H.b[0] - H.a[0], H.b[1] - H.a[1]); H.t = [(H.b[0] - H.a[0]) / H.L, (H.b[1] - H.a[1]) / H.L]; H.n = [-H.t[1], H.t[0]];
  H.torre = [252, 591.5]; H.alto = 50;
  function hercilio(k) {
    const o = obra(k), W = 5.7, y = s => H.a[2] + (H.b[2] - H.a[2]) * s / H.L, p = (s, d, h) => [H.a[0] + H.t[0] * s + H.n[0] * d, y(s) + h, H.a[1] + H.t[1] * s + H.n[1] * d], abs = (s, d, h) => { const q = p(s, d, 0); q[1] = h; return q; };
    const [s0, s1] = H.torre, V = s1 - s0, luz = [];
    // vão central: corrente de barras de olhal que vira a corda de cima da treliça na metade do meio
    const u = s => (s - (s0 + s1) / 2) / (V / 2), corrente = s => 6.5 + (H.alto - 6.5) * Math.abs(u(s)) ** 2.7, corda = s => { const q = Math.abs(u(s)); return q > .5 ? Math.min(corrente(s), 5 + 8.2 * (1 - q) / .5) : corrente(s); };
    const NP = 32, S1 = i => s0 + V * i / NP;
    for (const d of [-W, W]) {
      for (let i = 0; i < NP; i++) {
        const a = S1(i), b = S1(i + 1);
        for (const e of [-.22, .22]) o.viga(p(a, d + e, corrente(a)), p(b, d + e, corrente(b)), .16, C.aco, .42);
        o.viga(p(a, d, corda(a)), p(b, d, corda(b)), .42);
        o.viga(p(a, d, -.5), p(b, d, -.5), .5);
        o.viga(p(a, d, i % 2 ? corda(a) : -.4), p(b, d, i % 2 ? -.4 : corda(b)), .24);
        if (i) { o.viga(p(a, d, -.4), p(a, d, corda(a)), .22); if (corrente(a) - corda(a) > 1) o.viga(p(a, d, corda(a)), p(a, d, corrente(a)), .17, C.aco); }
        luz.push(p(a, d, corrente(a) + .5));
      }
      // estais de trás: retos do topo da torre até as ancoragens
      for (const [de, ate, fim] of [[s0, 24, 1.5], [s1, H.L - 14, 1.5]]) {
        const n = 16, g = i => { const t = i / n, s = de + (ate - de) * t; return p(s, d, H.alto + (fim - H.alto) * t - 3 * 4 * t * (1 - t)); };
        for (let i = 0; i < n; i++) { for (const e of [-.22, .22]) { const a = g(i), b = g(i + 1); for (const q of [a, b]) { q[0] += H.n[0] * e; q[2] += H.n[1] * e; } o.viga(a, b, .16, C.aco, .42); } if (i) luz.push(g(i)); }
      }
    }
    for (let i = 0; i <= NP; i++) o.viga(p(S1(i), -W, -.9), p(S1(i), W, -.9), .5, C.acoE, .8);
    for (let i = 10; i <= 22; i++) if (corda(S1(i)) > 5.6) o.viga(p(S1(i), -W, corda(S1(i))), p(S1(i), W, corda(S1(i))), .2);
    // torres: duas pernas treliçadas, inclinadas para dentro, sobre blocos de concreto
    for (const s of H.torre) {
      const base = 5.2, topo = y(s) + H.alto, lat = h => 7.4 - 2.3 * (h - base) / (topo - base), pe = (d, l, h) => abs(s + l, d * lat(h), h), niveis = [base, 13.5, y(s) - 2, y(s) + 12, y(s) + 24.5, y(s) + 36.5, topo];
      for (const d of [-1, 1]) {
        const [bx, , bz] = abs(s, d * 7.4, 0); o.caixa(bx, -6, bz, 5.4, 11.4, 5.4, Math.atan2(H.t[1], H.t[0]), C.pedra, [11, 4], 4);
        for (const l of [-1.15, 1.15]) for (let i = 0; i < niveis.length - 1; i++) o.viga(pe(d, l, niveis[i]), pe(d, l, niveis[i + 1]), .62, C.aco, .5);
        for (let h = base, i = 0; h < topo - 2.4; h += 2.4, i++) { o.viga(pe(d, i % 2 ? -1.15 : 1.15, h), pe(d, i % 2 ? 1.15 : -1.15, h + 2.4), .16, C.acoE); o.viga(pe(d, -1.15, h), pe(d, 1.15, h), .16, C.acoE); }
      }
      for (let i = 0; i < niveis.length - 1; i++) {
        const a = niveis[i], b = niveis[i + 1];
        if (i !== 2) for (const l of [-1.1, 1.1]) { o.viga(pe(-1, l, a), pe(1, l, b), .26); o.viga(pe(1, l, a), pe(-1, l, b), .26); }
        for (const l of [-1.1, 1.1]) { o.viga(pe(-1, l, b), pe(1, l, b), .5); o.viga(pe(-1, l, b - 1.8), pe(1, l, b - 1.8), .3); for (let q = -4; q < 4; q++) o.viga(pe(q / 4, l, b - (q & 1 ? 0 : 1.8)), pe((q + 1) / 4, l, b - (q & 1 ? 1.8 : 0)), .12, C.acoE); }
      }
      const [tx, , tz] = abs(s, 0, 0); o.caixa(tx, topo, tz, 3.4, .5, 12, Math.atan2(H.t[1], H.t[0]), C.aco, [10, 3], 4);
      for (const d of [-1, 1]) { const q = pe(d, 0, topo + .5); o.caixa(q[0], q[1], q[2], 2.6, 1.3, 1.6, Math.atan2(H.t[1], H.t[0]), C.acoE, [10, 3], 4); luz.push([q[0], topo + 2.2, q[2]]); }
    }
    // viadutos de acesso: treliça sob o tabuleiro e cavaletes de aço até o chão
    for (const [de, ate] of [[s0 - 1.5, 26], [s1 + 1.5, H.L - 16]]) {
      const sent = Math.sign(ate - de), n = Math.round(Math.abs(ate - de) / 7), g = i => de + (ate - de) * i / n;
      for (let i = 0; i < n; i++) {
        const a = g(i), b = g(i + 1), fundo = Math.min(6.4, Math.max(1.2, y(a) - k.solo(p(a, 0, 0)[0], p(a, 0, 0)[2]) - 2));
        for (const d of [-4.6, 4.6]) {
          o.viga(p(a, d, -1.1), p(b, d, -1.1), .5); o.viga(p(a, d, -1.1 - fundo), p(b, d, -1.1 - fundo), .42);
          o.viga(p(a, d, -1.1 - (i % 2 ? 0 : fundo)), p(b, d, -1.1 - (i % 2 ? fundo : 0)), .32);
          o.viga(p(a, d, -1.1), p(a, d, -1.1 - fundo), .24);
        }
        o.viga(p(a, -5.4, -1), p(a, 5.4, -1), .3, C.acoE, .7); o.viga(p(a, -4.6, -1.1 - fundo), p(a, 4.6, -1.1 - fundo), .24); o.viga(p(a, -4.6, -1.1), p(a, 4.6, -1.1 - fundo), .16, C.acoE);
        if (i && i % 6 === 0) {
          const [x, , z] = p(a, 0, 0), chao = Math.min(k.solo(x, z), y(a) - 9) , topo = y(a) - 1.1 - fundo, H2 = topo - chao, perna = (d, l, t) => abs(a + l * (1.6 + 1.5 * t), d * (4.6 + 1.7 * t), topo - H2 * t);
          if (H2 > 3) {
            for (const d of [-1, 1]) for (const l of [-1, 1]) { o.viga(perna(d, l, 0), perna(d, l, 1), .46); const f = perna(d, l, 1); o.caixa(f[0], chao - 3.4, f[2], 1.8, 3.9, 1.8, 0, C.pedra, [11, 4], 4); }
            const m = Math.max(1, Math.round(H2 / 7));
            for (let q = 0; q < m; q++) { const t0 = q / m, t1 = (q + 1) / m; for (const d of [-1, 1]) { o.viga(perna(d, -1, t0), perna(d, 1, t1), .2); o.viga(perna(d, 1, t0), perna(d, -1, t1), .2); o.viga(perna(d, -1, t1), perna(d, 1, t1), .2); } for (const l of [-1, 1]) { o.viga(perna(-1, l, t0), perna(1, l, t1), .2); o.viga(perna(1, l, t0), perna(-1, l, t1), .2); o.viga(perna(-1, l, t1), perna(1, l, t1), .2); } }
          }
        }
      }
      // encontro de concreto na margem
      const [x, , z] = p(ate + sent * 3, 0, 0); o.caixa(x, k.solo(x, z) - 3, z, 9, y(ate) - 1 - k.solo(x, z) + 3, 13, Math.atan2(H.t[1], H.t[0]), C.pedra, [11, 4], 5);
    }
    // guarda-corpo e postes de luz do tabuleiro inteiro
    for (let s = 4; s < H.L - 4; s += 4) for (const d of [-4.95, 4.95]) { const e = Math.min(H.L, s + 4); o.viga(p(s, d, 0), p(s, d, 1.3), .11, C.aco); for (const h of [.35, .8, 1.3]) o.viga(p(s, d, h), p(e, d, h), h > 1 ? .13 : .07, C.aco); o.viga(p(s, d * 1.04, -.55), p(e, d * 1.04, -.55), .2, C.aco, 1.1); }
    for (let s = 16; s < H.L; s += 32) for (const d of [-5.1, 5.1]) { if (Math.abs(s - s0) < 5 || Math.abs(s - s1) < 5) continue; o.viga(p(s, d, 1), p(s, d, 6.4), .13, C.acoE); luz.push(p(s, d, 6.5)); }
    for (const [x, h, z] of luz) o.caixa(x, h - .16, z, .34, .34, .34, 0, C.um, [10, 7], 0);
    o.malha(k.material);
  }

  // ---------------------------------------------------------------- Catedral Metropolitana
  function catedral(k) {
    const o = obra(k), m = D.catedral, a = [-129.1, -86.6], b = [-108, -76.6], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], f = [-t[1], t[0]], [, y1] = chaoDe(m, k.solo), y = y1 + .15, ang = Math.atan2(t[1], t[0]);
    const P = (d, q) => [(a[0] + b[0]) / 2 + t[0] * d + f[0] * q, (a[1] + b[1]) / 2 + t[1] * d + f[1] * q], bloco = (d, q, h0, w, h, p, cor, cel, esc) => { const [x, z] = P(d, q); o.caixa(x, y + h0, z, w, h, p, ang, cor, cel, esc); };
    const frente = (d0, d1, q, h0, h1, cor, cel, n = 1) => { for (let i = 0; i < n; i++) o.parede(P(d0 + (d1 - d0) * i / n, q), P(d0 + (d1 - d0) * (i + 1) / n, q), y + h0, y + h1, f, cor, cel); };
    // corpo: contorno do cadastro, com janelas em arco, cornija branca e telhado
    o.contorno(m, y - 3, y, C.pedra, [11, 4], 3, 3);
    o.contorno(m, y, y + 10.5, C.amarelo, [9, 0], 5, 0, (L2, p, q, n) => { o.parede(p, q, y, y + 1.1, n, C.branco, [9, 7], 3, 1.4); if (L2 > 4) o.parede(p, q, y + 1.1, y + 9.8, n, C.amarelo, [9, 0], 5); else o.parede(p, q, y + 1.1, y + 9.8, n, C.amarelo, [8, 0], 4, 4); o.parede([p[0] + n[0] * .3, p[1] + n[1] * .3], [q[0] + n[0] * .3, q[1] + n[1] * .3], y + 9.8, y + 10.8, n, C.branco, [9, 3], 4); return true; });
    o.tampa(m, y + 10.6, 1, C.cinza, [8, 0], 4);
    const telhado = (d0, d1, q0, q1, h, alto) => { const c = (d, q, e) => { const [x, z] = P(d, q); return [x, y + e, z]; }, md = (d0 + d1) / 2; for (const l of [d0, d1]) o.face([c(l, q0, h), c(l, q1, h), c(md, q1, h + alto), c(md, q0, h + alto)], [t[0] * (l - md), 9, t[1] * (l - md)], C.telha, [7, 0], [[0, 0], [Math.abs(q1 - q0) / 3.2, 0], [Math.abs(q1 - q0) / 3.2, 2.2], [0, 2.2]]); for (const q of [q0, q1]) o.face([c(d0, q, h), c(d1, q, h), c(md, q, h + alto)], [f[0] * (q - (q0 + q1) / 2), 0, f[1] * (q - (q0 + q1) / 2)], C.amarelo, [8, 0], [[0, 0], [3, 0], [1.5, 1]]); };
    telhado(-8.6, 8.6, -7, -48, 10.8, 4.6);
    // bloco das torres
    const W = 17.6, F = 1.6;
    { const [cx, cz] = P(0, 0); naves.set("cat", { x: cx, z: cz, n: f, t: [f[1], -f[0]], y, W: 7.7, tras: -45, dentro: F - .3, fora: F + 1.9, pw: 4.4, ph: 5.8, H: 9.6, face: F + 1.7, bloco: 0, patio: 9.8, degraus: 12, passo: .42, queda: .381, rampa: 24, friso: 0xd9a23c, chave: Math.floor(-108 / LADO) + "_" + Math.floor(-100 / LADO) }); }
    bloco(0, F - 4.6, 0, W, 27, 9.2, C.amarelo, [8, 0], 4);
    for (const l of [-1, 1]) { for (const x of [W / 2 - .7, W / 2 - 5.6]) frente(l * x - .7, l * x + .7, F + .16, 0, 27, C.branco, [9, 7]); frente(l * 5.6 - 1.5, l * 5.6 + 1.5, F + .1, 17, 24.6, C.amarelo, [9, 0]); frente(l * 5.6 - 1.1, l * 5.6 + 1.1, F + .1, 12, 16, C.amarelo, [9, 0]); }
    frente(-3.6, 3.6, F + .1, 15.2, 24, C.amarelo, [9, 5]); frente(-1.9, 1.9, F + .12, 23.4, 27, C.amarelo, [9, 4]);
    for (const h of [16.4, 26.4]) bloco(0, F - 4.6, h, W + .9, .7, 10.1, C.branco, [8, 0], 4);
    bloco(0, F - 4.6, 27.1, W + .5, 1.3, 9.7, C.um, [9, 3], 3);
    // frontão triangular com rosácea
    { const q = F + 1.7, c = (d, e, g = q) => { const [x, z] = P(d, g); return [x, y + e, z]; }; bloco(0, F + .8, 0, W - .8, 11.6, 1.8, C.amarelo, [8, 0], 4); o.face([c(-8.4, 11.6), c(8.4, 11.6), c(0, 17.6)], [f[0], 0, f[1]], C.amarelo, [8, 0], [[0, 0], [4, 0], [2, 1.5]]); for (const l of [-1, 1]) { o.face([c(l * 8.9, 11.5, q + .35), c(0, 17.9, q + .35), c(0, 17.9, q - 2.4), c(l * 8.9, 11.5, q - 2.4)], [t[0] * l, 3, t[1] * l], C.branco, [8, 0]); o.viga(c(l * 8.8, 11.4, q + .1), c(0, 17.6, q + .1), .7, C.branco); }
      frente(-2.4, 2.4, q + .08, 10.4, 15.2, C.amarelo, [9, 6]); for (const l of [-1, 1]) { frente(l * 6.2 - 1, l * 6.2 + 1, q + .08, 6, 10, C.amarelo, [9, 0]); frente(l * 7.8 - .6, l * 7.8 + .6, q + .1, 0, 11.6, C.branco, [9, 7]); }
      // pórtico de colunas
      frente(-2.4, 2.4, q + .1, 0, 6.2, C.amarelo, [9, 1]); bloco(0, q + 1.7, 6.4, 10.6, 1.5, 3.8, C.um, [9, 3], 3); bloco(0, q + 1.7, 7.9, 10, .5, 3.4, C.branco, [8, 0], 4); bloco(0, q + 1.7, 8.4, 7, .5, 2.6, C.branco, [8, 0], 4);
      for (const l of [-1, 1]) for (const x of [3.1, 4.7]) coluna(o, ...P(l * x, q + 3), y, 6.4, .52, C.branco); }
    // campanários oitavados com cúpula e cruz
    for (const l of [-1, 1]) {
      const [x, z] = P(l * 5.6, F - 4.6), oct = (r, h0, h1, cor, cel, r2 = r) => { for (let i = 0; i < 8; i++) { const g = i * .7854 + ang + .3927, e = g + .7854, n = [Math.cos(g + .3927), 0, Math.sin(g + .3927)]; o.face([[x + Math.cos(g) * r, y + h0, z + Math.sin(g) * r], [x + Math.cos(e) * r, y + h0, z + Math.sin(e) * r], [x + Math.cos(e) * r2, y + h1, z + Math.sin(e) * r2], [x + Math.cos(g) * r2, y + h1, z + Math.sin(g) * r2]], [n[0], r > r2 ? .6 : 0, n[2]], cor, cel); } };
      oct(2.9, 27.8, 34.4, C.amarelo, [9, 5]); oct(3.3, 34.4, 35.2, C.branco, [8, 0]); oct(3.3, 35.2, 35.3, C.branco, [8, 0], 2.9);
      let r0 = 2.9, h0 = 35.3; for (const [r, h] of [[2.75, 36.4], [2.25, 37.6], [1.4, 38.6], [.75, 39.1], [.7, 40.4], [.95, 40.6], [.1, 41.8]]) { oct(r0, h0, h, C.domo, [8, 0], r); r0 = r; h0 = h; }
      o.viga([x, y + 41.6, z], [x, y + 44, z], .16, C.escuro); o.viga([x - t[0] * .65, y + 43.1, z - t[1] * .65], [x + t[0] * .65, y + 43.1, z + t[1] * .65], .16, C.escuro);
    }
    // escadaria
    for (let i = 0; i < 12; i++) { const [x, z] = P(0, F + 5.4 + i * .42 + 3); o.caixa(x, y - 3.2, z, 25 + i * .3, 3.2 - i * .16, 6.4, ang, C.pedra, [11, 4], 4); }
    for (const l of [-1, 1]) bloco(l * 13.4, F + 6.6, -2, .9, 3, 11, C.um, [9, 3], 3);
    o.malha(k.material);
  }
  function coluna(o, x, z, y, h, r, cor) { for (let i = 0; i < 10; i++) { const a = i * .6283, b = a + .6283; o.face([[x + Math.cos(a) * r, y, z + Math.sin(a) * r], [x + Math.cos(b) * r, y, z + Math.sin(b) * r], [x + Math.cos(b) * r * .86, y + h, z + Math.sin(b) * r * .86], [x + Math.cos(a) * r * .86, y + h, z + Math.sin(a) * r * .86]], [Math.cos(a + .31), 0, Math.sin(a + .31)], cor, [8, 0], [[0, 0], [.2, 0], [.2, 1], [0, 1]]); } }

  // ---------------------------------------------------------------- Mercado Público
  function mercado(k) {
    const o = obra(k), m = D.mercado, [y0, yb] = chaoDe(m, k.solo), y = yb + .1, topo = y + 6.6;
    let nome = 0;
    o.contorno(m, 0, 0, C.mercado, [10, 0], 4.2, 0, (L, a, b, n, i) => {
      const P = (d, f) => { const s = d / L; return [a[0] + (b[0] - a[0]) * s + n[0] * f, a[1] + (b[1] - a[1]) * s + n[1] * f]; };
      o.parede(a, b, y0 - 1, y + .5, n, C.pedra, [11, 4], 3, 3);
      if (L > 3.5) { o.parede(a, b, y + .5, y + 4.6, n, C.mercado, [10, 0], 4.2); o.parede(a, b, y + 4.6, topo, n, C.mercado, [10, 1], 4.2); } else o.parede(a, b, y + .5, topo, n, C.mercado, [8, 0], 3, 3);
      const [x, z] = P(L / 2, .15), g = Math.atan2(b[1] - a[1], b[0] - a[0]);
      o.caixa(x, topo, z, L + .3, .5, .7, g, C.branco, [8, 0], 4); o.caixa(x, topo + .5, z, L, .7, .35, g, C.mercado, [8, 0], 4);
      if (L > 36 && nome++ < 2) o.letras(P, L / 2 - 8, L / 2 + 8, .32, topo - 1.9, topo - .1, n, [11, 0]);
      return true;
    });
    // telhado de telha em anel, com cumeeira a meia largura das alas
    const fo = [], de = [], n0 = m.n[0], caixa = retangulo(m, 0, n0), dentro = retangulo(m, n0, m.n[1] ?? 0);
    if (dentro) for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, a = caixa[i], b = caixa[j], c = perto(dentro, a), d = perto(dentro, b), h = 2.9, ma = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], mb = [(b[0] + d[0]) / 2, (b[1] + d[1]) / 2], L = Math.hypot(b[0] - a[0], b[1] - a[1]) / 3.2, n = [(a[0] + b[0] - c[0] - d[0]), (a[1] + b[1] - c[1] - d[1])];
      o.face([[a[0], topo + .9, a[1]], [b[0], topo + .9, b[1]], [mb[0], topo + h, mb[1]], [ma[0], topo + h, ma[1]]], [n[0], 30, n[1]], C.telha, [7, 0], [[0, 0], [L, 0], [L, 2.2], [0, 2.2]]);
      o.face([[c[0], topo + .9, c[1]], [d[0], topo + .9, d[1]], [mb[0], topo + h, mb[1]], [ma[0], topo + h, ma[1]]], [-n[0], 30, -n[1]], C.telha, [7, 0], [[0, 0], [L, 0], [L, 2.2], [0, 2.2]]);
    }
    if (dentro) for (const q of window.MTAIlhaLugares?.lista ?? []) if (q.cat === "feira" && q.k >= 3e5 && q.k < 3e5 + 2) {
      const px = q.x - (window.MTAIlha?.OX ?? 32000), pz = q.z; let f = .5; while (f < 30 && dentroDe(m, px - q.nx * f, pz - q.nz * f)) f += .1;
      let vao = .5; while (vao < 40 && !dentroDe(m, px - q.nx * (f + vao), pz - q.nz * (f + vao))) vao += .1;
      let meio = 0; while (meio < 34 && [-1, 1].every(l => !dentroDe(m, px - q.nx * (f + vao / 2) + q.nz * l * (meio + .3), pz - q.nz * (f + vao / 2) - q.nx * l * (meio + .3)))) meio += .3;
      if (f > 6 && f < 30) naves.set("m" + (q.k - 3e5), { x: px, z: pz, n: [q.nx, q.nz], t: [q.nz, -q.nx], y, W: Math.max(12, meio), patio2: vao, tras: -f + .35, dentro: -.35, fora: .2, face: 0, bloco: 0, pw: 3.4, ph: 3.5, H: 5.2, degraus: Math.ceil(Math.max(0, y - k.solo(px + q.nx * 2, pz + q.nz * 2)) / .17), rampa: 5, friso: 0xf6f4ec, fundos: true, chave: Math.floor(-451 / LADO) + "_" + Math.floor(-12 / LADO) });
    }
    // torreões nos quatro cantos
    const g = Math.atan2(caixa[1][1] - caixa[0][1], caixa[1][0] - caixa[0][0]), [mx, mz] = meio(m);
    for (const [x, z] of caixa) { const px = x + (mx - x) * .07, pz = z + (mz - z) * .07; o.caixa(px, topo, pz, 5, 4.2, 5, g, C.mercado, [10, 1], 4.4); o.caixa(px, topo + 4.2, pz, 5.7, .5, 5.7, g, C.branco, [8, 0], 4); for (let i = 0; i < 4; i++) { const e = g + i * 1.5708, q = l => [px + Math.cos(e + l * .7854) * 4, topo + 4.7, pz + Math.sin(e + l * .7854) * 4]; o.face([q(-1), q(1), [px, topo + 7.6, pz]], [Math.cos(e), 1, Math.sin(e)], C.telha, [7, 0], [[0, 0], [1.8, 0], [.9, 1.5]]); } }
    // vão central coberto por arcos brancos
    if (dentro) { const [a, b, c, d] = dentro, L1 = Math.hypot(b[0] - a[0], b[1] - a[1]), L2 = Math.hypot(d[0] - a[0], d[1] - a[1]), [u, v, w] = L1 > L2 ? [a, b, d] : [a, d, b], n = 9;
      for (let i = 0; i <= n; i++) { const s = i / n, p = q => { const t = q / 8; return [u[0] + (v[0] - u[0]) * s + (w[0] - u[0]) * t, topo + .6 + 3.4 * Math.sin(t * Math.PI), u[1] + (v[1] - u[1]) * s + (w[1] - u[1]) * t]; }; for (let q = 0; q < 8; q++) o.viga(p(q), p(q + 1), .24, C.branco); } }
    o.malha(k.material);
  }
  function retangulo(m, ini, n) { // quatro cantos extremos de um contorno quase retangular
    if (!n) return null;
    let cx = 0, cz = 0; const p = []; for (let i = ini; i < ini + n; i++) { p.push([m.p[i * 2], m.p[i * 2 + 1]]); cx += m.p[i * 2] / n; cz += m.p[i * 2 + 1] / n; }
    let l = 0, ux = 1, uz = 0; p.forEach((a, i) => { const b = p[(i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d > l) { l = d; ux = (b[0] - a[0]) / d; uz = (b[1] - a[1]) / d; } });
    const canto = (i, j) => p.reduce((s, q) => { const v = i * ((q[0] - cx) * ux + (q[1] - cz) * uz) + j * ((q[1] - cz) * ux - (q[0] - cx) * uz); return v > s[0] ? [v, q] : s; }, [-1e9, null])[1];
    return [canto(-1, -1), canto(1, -1), canto(1, 1), canto(-1, 1)];
  }
  const perto = (l, q) => l.reduce((m, p) => Math.hypot(p[0] - q[0], p[1] - q[1]) < Math.hypot(m[0] - q[0], m[1] - q[1]) ? p : m);

  // ---------------------------------------------------------------- trapiche da Beira-Mar e catamarã
  const TR = { y: 1.75, a: [-846.5, -1163.5], b: [-867, -1221.5], c: [-861, -1231], d: [-886.4, -1221.8] };
  function trapiche(k) {
    const o = obra(k), y = TR.y;
    const pista = (a, b, w) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-t[1], t[0]], g = Math.atan2(t[1], t[0]);
      o.caixa((a[0] + b[0]) / 2, y - .3, (a[1] + b[1]) / 2, L, .3, w, g, C.um, [10, 5], 3);
      for (let s = 2; s < L; s += 4.5) for (const l of [-1, 1]) { const x = a[0] + t[0] * s + n[0] * l * (w / 2 - .4), z = a[1] + t[1] * s + n[1] * l * (w / 2 - .4); coluna(o, x, z, -3.5, y + 3.2, .24, C.pedra); }
      for (let s = 0; s < L; s += 2.2) for (const l of [-1, 1]) { const e = (q, h) => [a[0] + t[0] * q + n[0] * l * (w / 2 - .12), y + h, a[1] + t[1] * q + n[1] * l * (w / 2 - .12)]; if (s > L - 7 && l > 0) continue; o.viga(e(s, 0), e(s, 1.05), .1, C.branco); for (const h of [.4, .72, 1.05]) o.viga(e(s, h), e(Math.min(L, s + 2.2), h), h > 1 ? .1 : .05, C.branco); }
      for (let s = 6; s < L; s += 14) { const x = a[0] + t[0] * s + n[0] * (w / 2 - .5), z = a[1] + t[1] * s + n[1] * (w / 2 - .5); o.viga([x, y, z], [x, y + 4.2, z], .12, C.escuro); o.caixa(x, y + 4.2, z, .42, .5, .42, g, C.um, [10, 7], 0); }
    };
    pista(TR.a, TR.b, 6.4); pista(TR.c, TR.d, 8.4);
    // catamarã de passeio atracado na ponta
    const g = Math.atan2(TR.d[1] - TR.c[1], TR.d[0] - TR.c[0]), cx = (TR.c[0] + TR.d[0]) / 2 - Math.sin(g) * -9.6, cz = (TR.c[1] + TR.d[1]) / 2 + Math.cos(g) * -9.6, c = Math.cos(g), s = Math.sin(g), Q = (u, v, h) => [cx + c * u - s * v, h, cz + s * u + c * v];
    for (const l of [-1, 1]) for (const [u0, u1, w0, w1] of [[-10.5, 7, 1.7, 1.7], [7, 12.4, 1.7, .12]]) for (const m of [-1, 1]) { const v0 = l * 3.1 + m * w0 / 2, v1 = l * 3.1 + m * w1 / 2; o.face([Q(u0, v0, -.7), Q(u1, v1, -.5), Q(u1, v1, 1.7), Q(u0, v0, 1.5)], [-s * m, 0, c * m], C.branco, [8, 0], [[0, 0], [2, 0], [2, .5], [0, .5]]); o.face([Q(u0, v0, .55), Q(u1, v1, .7), Q(u1, v1, .95), Q(u0, v0, .8)].map(p => [p[0] - s * m * .02, p[1], p[2] + c * m * .02]), [-s * m, 0, c * m], C.azul, [8, 0]); }
    const cx2 = (u, h, w, a, d, cor, cel, e) => { const p = Q(u, 0, 0); o.caixa(p[0], h, p[2], w, a, d, g, cor, cel, e); };
    cx2(-1, 1.45, 21, .3, 8.2, C.branco, [8, 0], 4); cx2(-1.5, 1.75, 15, 2.5, 7, C.um, [11, 5], 4); cx2(-1.8, 4.25, 17, .22, 8, C.branco, [8, 0], 4); cx2(3.6, 4.45, 4.2, 2.1, 4.4, C.um, [11, 5], 3); cx2(3.4, 6.55, 5, .16, 5, C.branco, [8, 0], 4);
    for (const u of [-9.6, -6.6, -3.6, -.6]) for (const v of [-3.8, 3.8]) o.viga(Q(u, v, 4.4), Q(u, v, 6.7), .09, C.branco);
    { const p = Q(-5, 0, 0); o.caixa(p[0], 6.7, p[2], 10.4, .1, 8, g, C.azul, [8, 0], 4); }
    for (const v of [-3.9, 3.9]) for (const h of [4.85, 5.3]) o.viga(Q(-10.2, v, h), Q(1.4, v, h), .06, C.branco);
    for (let u = -8.6; u < 0; u += 1.7) for (const v of [-2.4, 0, 2.4]) { const p = Q(u, v, 0); o.caixa(p[0], 4.47, p[2], .5, .48, 1.7, g, C.azul, [8, 0], 4); }
    o.viga(Q(5, 0, 6.6), Q(5, 0, 10), .1, C.escuro); o.caixa(...Q(5, 0, 10), .3, .3, .3, g, C.um, [10, 7], 0);
    o.malha(k.material);
  }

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
  /** Nave visitável de cada igreja, na ordem de D.igrejas ("cat" é a Catedral): ilha-terreos.js abre a porta e mobília por estas medidas. */
  const naves = new Map();
  function igreja(q, indice) {
    const [nome, x, z, w, d, nx, nz, feitio, torres, cFriso, cPorta, voluta] = q;
    return k => {
      const o = obra(k), n = [nx, nz], t = [nz, -nx], canto = (a, b) => k.solo(x + t[0] * a * w / 2 + nx * b * d / 2, z + t[1] * a * w / 2 + nz * b * d / 2);
      const hs = [canto(-1, -1), canto(1, -1), canto(-1, 1), canto(1, 1), canto(0, 1)], y0 = Math.min(...hs), y = Math.max(...hs) + .25, L = local(o, x, z, n, y), F = d / 2, friso = lin(cFriso), porta = lin(cPorta), pared = C.branco;
      L.o = o;
      const nave = (u, larg, tras, dentro, fora, pw, ph, alto, degraus, face, bloco = 0) => naves.set(indice, { face, bloco, x: x + t[0] * u, z: z + t[1] * u, n, t, y, W: larg / 2 - .3, tras: tras + .35, dentro, fora, pw, ph, H: alto, degraus, rampa: Math.min(w * .7, 7), friso: cFriso, chave: Math.floor(q[13][0][0] / LADO) + "_" + Math.floor(q[13][0][1] / LADO) });
      // escadaria da frente até o chão, pela diferença de nível
      const frente = k.solo(x + nx * (F + 4), z + nz * (F + 4)), degraus = Math.max(2, Math.min(16, Math.round((y - frente) / .17)));
      for (let i = 0; i < degraus; i++) L.bloco(0, F + .5 + i * .34, -.17 * (i + 1) - 1.2, Math.min(w * .7, 7) + i * .12, 1.2, .9, C.pedra, [11, 4], 3);
      L.bloco(0, 0, y0 - y - 1, w + .5, y - y0 + 1, d + .5, C.pedra, [11, 4], 3);
      if (feitio === 1) {
        // neogótica: torre única no eixo, com flecha
        const c = lin(cFriso), H = Math.min(8.5, 4 + w * .4), tw = Math.min(4.4, w * .42);
        nave(0, w, -F, F - 1.8, F + .55, 2.3, 3.7, H, degraus, F + .5, tw);
        L.bloco(0, -.8, 0, w, H, d - 1.6, c); L.telhado(-w / 2, w / 2, -F, F - 1.6, H, w * .62);
        o.face([L.P(-w / 2, F - 1.6, H), L.P(w / 2, F - 1.6, H), L.P(0, F - 1.6, H + w * .62)], [nx, 0, nz], c, LISO, [[0, 0], [2, 0], [1, 1]]); o.face([L.P(-w / 2, -F, H), L.P(w / 2, -F, H), L.P(0, -F, H + w * .62)], [-nx, 0, -nz], c, LISO, [[0, 0], [2, 0], [1, 1]]);
        for (let v = -F + 2.4; v < F - 3; v += 3.4) for (const l of [-1, 1]) { L.lado(l, l * (w / 2 + .04), v - 1, v + 1, 1.4, H - .8, c, [9, 0]); L.bloco(l * (w / 2 + .25), v + 1.7, 0, .7, H * .82, .5, c); }
        const v = F - tw / 2 + .5, T = H + w * .62 + 3;
        L.bloco(0, v, 0, tw, T, tw, c); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { L.bloco(a * tw / 2, v + b * tw / 2, 0, .6, T + .8, .6, C.branco); L.gomo(a * tw / 2, v + b * tw / 2, .42, T + .8, .02, T + 2.6, C.branco, LISO, 4); }
        const fv = v + tw / 2 + .05; L.placa(-1.2, 1.2, fv, 0, 4.2, c, [9, 1]); L.placa(-1.1, 1.1, fv, 5.2, 7.4, c, [9, 6]);
        for (const h of [T * .55, T - 3.6]) { L.placa(-1.3, 1.3, fv, h, h + 3.2, c, h > T * .6 ? [9, 5] : [9, 0]); for (const l of [-1, 1]) L.lado(l, l * (tw / 2 + .05), v - 1.3, v + 1.3, h, h + 3.2, c, h > T * .6 ? [9, 5] : [9, 0]); }
        L.placa(-.9, .9, fv + .03, T - 5.6, T - 3.8, c, [9, 4]); L.bloco(0, v, T, tw + .5, .4, tw + .5, C.branco);
        L.gomo(0, v, tw * .56, T + .4, .06, T + .4 + tw * 2.6, C.cinza); L.cruz(0, v, T + tw * 2.6, 1.7, C.escuro);
        o.malha(k.material); return;
      }
      if (feitio === 2) {
        // moderna: nave larga de duas águas, fachada com vitral e campanário solto
        const H = Math.min(8, 4 + w * .12), A = Math.min(7, w * .26), c = lin(0xe8e1d1), tu = torres * (w / 2 - 1.6);
        nave(0, w, -F, F - .3, F + .12, 3.7, 3.2, H, degraus, F);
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
      const pw = Math.min(2.2, Math.max(1.5, un * .26)), ph = Math.min(3.7, H * .46);
      nave(uc, un, -F, F - .3, F + .14, pw, ph, H, degraus, F);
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
  const dentroDe = (m, x, z) => { let d = false, ini = 0; for (const n of m.n) { for (let i = 0, j = n - 1; i < n; j = i++) { const a = (ini + i) * 2, b = (ini + j) * 2; if (m.p[a + 1] > z !== m.p[b + 1] > z && x < (m.p[b] - m.p[a]) * (z - m.p[a + 1]) / (m.p[b + 1] - m.p[a + 1]) + m.p[a]) d = !d; } ini += n; } return d; };
  /** Porta visitável do casarão: o vão da fachada da rua com menos degraus e sala de bom tamanho atrás. */
  function portaDoCasarao(m, y, larg, solo, lado, indice) {
    const lugar = window.MTAIlhaLugares?.lista.find(l => l.casarao === indice && !l.criado), OX = window.MTAIlha?.OX ?? 32000;
    let melhor = null;
    for (let i = 0, n = m.n[0]; i < n; i++) {
      const j = (i + 1) % n, a = [m.p[i * 2], m.p[i * 2 + 1]], b = [m.p[j * 2], m.p[j * 2 + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 5) continue;
      const nn = [(b[1] - a[1]) / L * lado, -(b[0] - a[0]) / L * lado], t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nv = Math.floor(L / larg);
      let rua = 0;
      if (lugar) rua = nn[0] * lugar.nx + nn[1] * lugar.nz > .9 ? Math.abs((lugar.x - OX - a[0]) * nn[0] + (lugar.z - a[1]) * nn[1]) : 60;
      else { const c = [a[0] + t[0] * L / 2 + nn[0] * 5, a[1] + t[1] * L / 2 + nn[1] * 5], l = window.MTAIlha?.near?.(c[0] + OX, c[1]) ?? []; rua = Math.min(40, ...l.map(e => window.MTAIlha.projetar?.(e, c[0] + OX, c[1])?.d ?? 40)); }
      for (let v = 0; v < nv; v++) {
        const e = (v + .5) * L / nv, P = (s, f) => [a[0] + t[0] * (e + s) + nn[0] * f, a[1] + t[1] * (e + s) + nn[1] * f], fora = solo(...P(0, 1.3)), queda = y - fora;
        if (queda > 2 || dentroDe(m, ...P(0, 1.2))) continue;
        let sala = null;
        for (let D = 5; D <= 12; D += 1) { let W = 0; while (W < 6.6 && [-.5, -D * .35, -D * .7, -D].every(f => dentroDe(m, ...P(W + .5, f)) && dentroDe(m, ...P(-W - .5, f)))) W += .25; if (W > 2.1 && (!sala || W * D > sala.W * sala.D)) sala = { W, D }; }
        if (!sala) continue;
        const nota = Math.min(sala.W * sala.D, 60) - rua * 2.5 - Math.max(0, queda - .35) * 14 - Math.abs(e - L / 2) * .6;
        if (!melhor || nota > melhor.nota) melhor = { nota, i, v, n: nn, t, P: P(0, 0), queda, ...sala };
      }
    }
    return melhor;
  }
  function casarao(q, indice) {
    const [nome, cParede, cFriso, andares, telha, balaustre, arco, , m] = q;
    return k => {
      const o = obra(k), [y0, y1] = chaoDe(m, k.solo), y = y1 + .1, cor = lin(cParede), friso = lin(cFriso), nobre = /Palácio/.test(nome), AL = nobre ? 5.2 : andares > 1 ? 4.1 : 4.6, topo = y + andares * AL, porta = lin([0x23583f, 0x2c5c8c, 0x5a3a22][nome.length % 3]);
      // de que lado do contorno fica o lado de fora
      let ar = 0; for (let i = 0, n = m.n[0]; i < n; i++) { const j = (i + 1) % n; ar += m.p[i * 2] * m.p[j * 2 + 1] - m.p[j * 2] * m.p[i * 2 + 1]; }
      const lado = ar > 0 ? 1 : -1, pt = portaDoCasarao(m, y, nobre ? 3 : 2.8, k.solo, lado, indice);
      if (pt) {
        const deg = pt.queda > .3 ? Math.ceil(pt.queda / .17) : 0, tt = [pt.n[1], -pt.n[0]], ag = Math.atan2(tt[1], tt[0]);
        for (let i = 0; i < deg; i++) o.caixa(pt.P[0] + pt.n[0] * (.5 + i * .34), y - .17 * (i + 1) - 1, pt.P[1] + pt.n[1] * (.5 + i * .34), 2.6 + i * .1, 1, .9, ag, C.pedra, [11, 4], 3);
        naves.set("h" + indice, { x: pt.P[0], z: pt.P[1], n: pt.n, t: tt, y, W: pt.W, tras: -pt.D, dentro: -.3, fora: .16, face: 0, bloco: 0, pw: nobre ? 1.7 : 1.5, ph: AL - 1.1, H: AL - .15, degraus: deg, rampa: 2.6, friso: cFriso, parede: cParede, chave: Math.floor(q[7][0][0] / LADO) + "_" + Math.floor(q[7][0][1] / LADO) });
      }
      o.contorno(m, 0, 0, cor, LISO, 0, 0, (L, a, b, n, ia) => {
        const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], P = (e, f = 0) => [a[0] + t[0] * e + n[0] * f, a[1] + t[1] * e + n[1] * f], ang = Math.atan2(t[1], t[0]), faixa = (h, e, s, c = friso) => { const [x, z] = P(L / 2, 0); o.caixa(x, h, z, L + s, e, s * 2, ang, c, LISO, 4); };
        o.parede(a, b, y0 - 1, y + .7, n, C.pedra, [11, 4], 3, 3); o.parede(a, b, y + .7, topo + .4, n, cor, LISO, 4, 4);
        faixa(y + .55, .22, .1); faixa(topo, .5, .38); for (let i = 1; i < andares; i++) faixa(y + i * AL - .1, .34, .18);
        const nv = Math.floor(L / (nobre ? 3 : 2.8));
        for (let i = 0; i < nv; i++) for (let j = 0; j < andares; j++) {
          const e = (i + .5) * L / nv, h = y + j * AL + (j ? .55 : 0), terreo = j === 0, visita = terreo && pt && pt.i === ia && pt.v === i, w = visita ? (nobre ? 1.7 : 1.5) : nobre ? 1.5 : 1.25, ab = visita || terreo && (i % 3 === 1 || nv < 3) && y - k.solo(...P(e, 1.3)) < .9, hj = AL - (terreo ? 1.1 : 1.5), h0 = ab ? h : h + (terreo ? 1 : .1), h1 = h + hj;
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

  // ---------------------------------------------------------------- registro
  // pontos: [x, z, topo] dentro dos prédios que o modelo substitui; caixas: colisão extra [x, z, meia-largura, meia-profundidade, ângulo, base, topo]
  const angN = Math.atan2(-1390 + 1437, 400 - 364), angC = Math.atan2(10, 21.1);
  const lista = [
    { nome: "Beiramar Shopping", x: 338, z: -1380, erguer: shopping, pontos: [[338, -1380, 22.3], [352.6, -1298.8, 14]], caixas: [[347, -1384, 29, 34, angN, 18, 33]] },
    { nome: "Ponte Hercílio Luz", x: -1577, z: -450, erguer: hercilio, sempre: true, pontos: [], caixas: H.torre.flatMap(s => [-1, 1].map(d => [H.a[0] + H.t[0] * s + H.n[0] * d * 6.6, H.a[1] + H.t[1] * s + H.n[1] * d * 6.6, 1.6, 1.2, Math.atan2(H.t[1], H.t[0]), -4, 74])) },
    { nome: "Catedral Metropolitana", x: -108, z: -100, erguer: catedral, pontos: [[-108, -98, 14]], caixas: [[-116.4, -85, 8.8, 5, angC, 0, 46]] },
    { nome: "Mercado Público", x: -451, z: -12, erguer: mercado, pontos: [[-451.5, -11.6, 7.5]], caixas: [] },
    { nome: "Trapiche da Beira-Mar", x: -860, z: -1200, erguer: trapiche, pontos: [], caixas: [] },
  ];
  for (const [i, q] of (D.igrejas ?? []).entries()) lista.push({ nome: q[0], x: q[13][0][0], z: q[13][0][1], erguer: igreja(q, i), pontos: q[13].map(p => [...p, Math.min(22, 6 + q[3] * .8)]), caixas: [] });
  for (const [i, q] of (D.historicos ?? []).entries()) lista.push({ nome: q[0], x: q[7][0][0], z: q[7][0][1], erguer: casarao(q, i), pontos: q[7].map(p => [...p, q[3] * 4.6 + 1]), caixas: [] });
  const porLadrilho = new Map();
  for (const q of lista) {
    const c = Math.floor(q.x / LADO) + "_" + Math.floor(q.z / LADO);
    if (!porLadrilho.has(c)) porLadrilho.set(c, []);
    porLadrilho.get(c).push(q);
  }
  /** Pisos em que se anda: esplanada do shopping e trapiche. Chamado uma vez pelo motor. */
  function pisos(OX, addSurface, altura) {
    const faixa = (nome, a, b, w, y) => addSurface({ name: "ilha:" + nome, cx: (a[0] + b[0]) / 2 + OX, cz: (a[1] + b[1]) / 2, ang: Math.atan2(b[1] - a[1], b[0] - a[0]), hl: Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, hw: w / 2, h: () => y, deck: true });
    faixa("trapiche", TR.a, TR.b, 6.4, TR.y); faixa("trapiche", TR.c, TR.d, 8.4, TR.y);
  }
  return Object.freeze({ lista, naves, dentroDe, porLadrilho, pisos, semPilar: [[-2160, -640, -1300, -300]] });
})();
