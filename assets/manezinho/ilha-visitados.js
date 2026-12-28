/* Floripa TA — os mais visitados com feitio próprio: Centro Integrado de Cultura, Reitoria da UFSC e a Figueira da Praça XV.
   Plantas do OSM (ilha/referencias.js, itens "vi-"); volumes feitos aqui, sem logotipo. Cores e detalhes são aproximação. */
window.MTAIlhaVisitados = (() => {
  "use strict";
  const P = window.MTAIlhaPredios, R = window.MTAIlhaReferencias, S = window.MTAIlhaSaoJose;
  if (!P || !R) return undefined;
  const { obra, por, no, materiais } = P, { eixo, caixa, arestas, placa, barra, cano, letreiro, acende } = R;
  const BRANCO = 0xf1efe8, CONC = 0xb4afa4, VID = 0x2c6476, ESC = 0x2b2d31;
  const PV = 1.8, PH = 3.3;       // vão da porta: meia-largura e altura
  const lista = R.lista.filter(q => q.id.startsWith("vi-"));
  /** Colisão em faixas ao longo da planta, com os furos dos pátios. */
  function fatias(q, y0, y1, passo = 5) {
    const l = [], aneis = [q.c, ...(q.furos ?? [])], s0 = Math.min(...q.c.map(p => p[0])), s1 = Math.max(...q.c.map(p => p[0])), n = Math.ceil((s1 - s0) / passo);
    for (let i = 0; i < n; i++) {
      const a = s0 + (s1 - s0) * i / n, b = s0 + (s1 - s0) * (i + 1) / n, m = (a + b) / 2, x = [];
      for (const c of aneis) c.forEach((p, k) => { const r = c[(k + 1) % c.length]; if (p[0] > m !== r[0] > m) x.push(p[1] + (r[1] - p[1]) * (m - p[0]) / (r[0] - p[0])); });
      x.sort((u, v) => u - v);
      for (let k = 0; k + 1 < x.length; k += 2) if (x[k + 1] - x[k] > .4) l.push(caixa(q, a, b, x[k], x[k + 1], y0, y1));
    }
    return l;
  }

  // ---------------------------------------------------------------- CIC: blocos baixos e brancos, vigas aparentes e marquise com o nome
  function cic(q) {
    const H = 7.4;
    return { caixas: fatias(q, -3, H), erguer(k) {
      const M = materiais(k), [O, t, n] = eixo(q), o = obra(k, O, t, n), g = q.y, acesas = [];
      for (const c of [q.c, ...(q.furos ?? [])]) arestas(c, (a, u, nn, L, i) => {
        const pt = q.porta.i === i && c === q.c, m0 = L / 2 - PV, m1 = L / 2 + PV;
        for (const [d0, d1] of pt ? [[0, m0], [m1, L]] : [[0, L]]) { placa(o, M.clara, a, u, nn, d0, d1, g - 3, g + H, 0, BRANCO); placa(o, M.massa, a, u, nn, d0, d1, g - 3, g + .5, .08, 0x7d7970); } if (pt) placa(o, M.clara, a, u, nn, m0, m1, g + PH, g + H, 0, BRANCO); placa(o, M.massa, a, u, nn, 0, L, g + H - 1.5, g + H + .3, .35, CONC);
        o.face(M.massa, [[a[0], g + H - 1.5, a[1]], [a[0] + u[0] * L, g + H - 1.5, a[1] + u[1] * L], [a[0] + u[0] * L + nn[0] * .35, g + H - 1.5, a[1] + u[1] * L + nn[1] * .35], [a[0] + nn[0] * .35, g + H - 1.5, a[1] + nn[1] * .35]], [0, -1, 0], CONC);
        if (L < 6) return;
        const m = Math.max(1, Math.round(L / 6.5));
        for (let j = 0; j <= m; j++) if (!pt || Math.abs(L * j / m - L / 2) > PV + .4) barra(o, M.massa, a, u, nn, Math.min(L - .3, Math.max(.3, L * j / m)), .28, g - 1, g + H - 1.5, .5, CONC);
        for (let j = 0; j < m; j++) { const d0 = L * j / m + .7, d1 = L * (j + 1) / m - .7; if ((j + i) % 3 === 1 || pt && d0 < m1 + .3 && d1 > m0 - .3) continue; placa(o, M.vidro, a, u, nn, d0, d1, g + .9, g + 4.4, .06, VID); for (const d of [d0, (d0 + d1) / 2, d1]) barra(o, M.chapa, a, u, nn, d, .04, g + .9, g + 4.4, .1, ESC); if ((j * 5 + i) % 3 === 0) acesas.push(() => placa(o, M.luz, a, u, nn, d0, d1, g + 1, g + 4.3, .08, 0xffffff)); }
      });
      o.friso(M.clara, q.c, g + H + .3, g + H + .8, .2, BRANCO, undefined, -.4); laje(o, M, q, g + H + .1);
      for (let i = 0; i < 7; i++) { const s = -q.hl * .7 + i * q.hl * .23, f = (i % 3 - 1) * q.hw * .55; if (dentro(q, s, f) && dentro(q, s + 5, f + 3) && dentro(q, s - 5, f - 3)) o.caixa(M.clara, s - 4, s + 4, g + H, g + H + 2.2, f - 2.4, f + 2.4, i % 2 ? CONC : BRANCO); }
      acesas.forEach(f => f());
      const F = frente(q); o.caixa(M.massa, F.s - 11, F.s + 11, g + 3.9, g + 4.7, F.f - .5, F.f + 7, CONC); for (const s of [-10, -3.4, 3.4, 10]) o.caixa(M.massa, F.s + s - .3, F.s + s + .3, g - 1, g + 3.9, F.f + 6, F.f + 6.6, CONC); o.caixa(M.massa, F.s - 12, F.s + 12, g - 1, g + .08, F.f, F.f + 8, 0xbdb7a9);
      letreiro(k, o, ["CENTRO INTEGRADO DE CULTURA"], F.s, F.f + 7.04, g + 4.72, g + 6.1, 19, "#e9e6dc", "#2b2d31");
      acende(o.fim());
    } };
  }
  const dentro = (q, s, f) => { let d = false; for (const c of [q.c, ...(q.furos ?? [])]) c.forEach((p, i) => { const r = c[(i + 1) % c.length]; if (p[1] > f !== r[1] > f && s < (r[0] - p[0]) * (f - p[1]) / (r[1] - p[1]) + p[0]) d = !d; }); return d; };
  /** Meio do maior trecho de fachada que olha para f+. */
  function frente(q) { let m = null; arestas(q.c, (a, u, nn, L, i) => { if (nn[1] > .8 && (!m || L > m.L)) m = { i, a, u, nn, L, s: a[0] + u[0] * L / 2, f: a[1] + u[1] * L / 2 }; }); return m ?? { s: 0, f: q.hw, L: q.hl * 2 }; }
  /** Cobertura com pátios: em faixas, como a colisão. */
  function laje(o, M, q, y) {
    if (!q.furos?.length) { o.tampa(M.massa, q.c, y, 1, 0x9a978f); return; }
    const aneis = [q.c, ...q.furos], X = [...new Set(aneis.flat().map(p => p[0]))].sort((a, b) => a - b);
    for (let i = 1; i < X.length; i++) {
      const a = X[i - 1] + 1e-3, b = X[i] - 1e-3; if (b - a < .02) continue;
      const corta = s => { const x = []; for (const c of aneis) c.forEach((p, k) => { const r = c[(k + 1) % c.length]; if (p[0] > s !== r[0] > s) x.push(p[1] + (r[1] - p[1]) * (s - p[0]) / (r[0] - p[0])); }); return x.sort((u, v) => u - v); }, A = corta(a), B = corta(b);
      for (let j = 0; j + 1 < Math.min(A.length, B.length); j += 2) o.face(M.massa, [[a, y, A[j]], [b, y, B[j]], [b, y, B[j + 1]], [a, y, A[j + 1]]], [0, 1, 0], 0x9a978f);
    }
  }

  // ---------------------------------------------------------------- Reitoria da UFSC: três andares sobre pilotis, brises e o grande mosaico colorido
  function reitoria(q) {
    const PE = 3.7, H = PE * 3 + 1;
    return { caixas: fatias(q, -3, H), erguer(k) {
      const M = materiais(k), [O, t, n] = eixo(q), o = obra(k, O, t, n), g = q.y, acesas = [];
      arestas(q.c, (a, u, nn, L, i) => {
        const pt = q.porta.i === i, m0 = L / 2 - PV, m1 = L / 2 + PV;
        for (const [d0, d1] of pt ? [[0, m0], [m1, L]] : [[0, L]]) { placa(o, M.clara, a, u, nn, d0, d1, g - 3, g + H, 0, 0xe9e4d6); placa(o, M.massa, a, u, nn, d0, d1, g - 3, g + .5, .1, 0x7d7970); } if (pt) placa(o, M.clara, a, u, nn, m0, m1, g + PH, g + H, 0, 0xe9e4d6);
        if (L < 4) return;
        const curta = Math.abs(nn[0]) > .7;
        if (curta) {       // empena: painel de mosaico em cacos, do chão ao topo
          const D = 1.15, nx = Math.max(2, Math.floor((L - 1) / D)), ny = Math.floor((H - 1.4) / D), C = [0x1f5f8b, 0xd9a23c, 0xb5392b, 0x2f7f5f, 0xe9d9b0, 0x6b3f7a, 0x20314a, 0xe07b3a];
          for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) { const h = Math.abs(Math.sin(x * 12.9898 + y * 78.233 + i) * 43758.5453) % 1, r = Math.hypot(x - nx * .35, y - ny * .6), c = r < 2.2 ? C[r < 1.1 ? 1 : 7] : y < ny * .3 ? C[h < .6 ? 0 : 6] : Math.abs(y - ny * .45 - Math.sin(x * .7) * 1.4) < .9 ? C[3] : h < .25 ? C[2] : h < .4 ? C[5] : C[4], d = .5 + x * (L - 1) / nx; placa(o, M.clara, a, u, nn, d, d + (L - 1) / nx - .05, g + .8 + y * D, g + .8 + (y + 1) * D - .05, .06, c); }
          return;
        }
        for (let w = 0; w < 3; w++) {
          const y = g + w * PE, y0 = w ? y + .9 : y + .4, y1 = y + 3, vao = pt && !w; for (const [d0, d1] of vao ? [[.6, m0 - .3], [m1 + .3, L - .6]] : [[.6, L - .6]]) placa(o, M.vidro, a, u, nn, d0, d1, y0, y1, .06, VID); placa(o, M.massa, a, u, nn, 0, L, y1 + .1, y1 + .5, .5, CONC);
          o.face(M.massa, [[a[0], y1 + .5, a[1]], [a[0] + u[0] * L, y1 + .5, a[1] + u[1] * L], [a[0] + u[0] * L + nn[0] * .5, y1 + .5, a[1] + u[1] * L + nn[1] * .5], [a[0] + nn[0] * .5, y1 + .5, a[1] + nn[1] * .5]], [0, 1, 0], CONC);
          const m = Math.round(L / 1.6); for (let j = 0; j <= m; j++) { const d = .6 + (L - 1.2) * j / m; if (vao && d > m0 - 1.8 && d < m1 + .4) continue; barra(o, M.clara, a, u, nn, d, .05, y0, y1 + .1, w ? .45 : .12, w ? BRANCO : ESC); if (j < m && (j * 5 + w * 3) % 7 < 3) acesas.push(() => placa(o, M.luz, a, u, nn, d + .1, d + (L - 1.2) / m - .1, y0 + .1, y1 - .1, .075, 0xffffff)); }
        }
      });
      o.friso(M.clara, q.c, g + H, g + H + .8, .3, BRANCO, undefined, -.3); laje(o, M, q, g + H + .1); acesas.forEach(f => f());
      const F = frente(q); o.caixa(M.massa, F.s - 7, F.s + 7, g + 3.5, g + 4, F.f, F.f + 6, CONC); for (const s of [-6.2, 6.2]) o.tubo(M.massa, F.s + s, F.f + 5.2, .3, g - 1, g + 3.5, CONC, 12); o.caixa(M.massa, F.s - 8, F.s + 8, g - 1, g + .08, F.f, F.f + 7, 0xbdb7a9);
      letreiro(k, o, ["REITORIA · UFSC"], F.s, F.f + 6.04, g + 4.02, g + 5.3, 11, "#f1efe8", "#1f3f6b");
      acende(o.fim());
    } };
  }
  const FEITOS = { "vi-cic": ["Centro Integrado de Cultura", cic], "vi-reitoria": ["Reitoria da UFSC", reitoria] };
  /** Saguão visitável: porta no meio da fachada, medida pela planta; ilha-terreos.js mobília como museu ou repartição. */
  function saguao(q, nome, cat) {
    const L = window.MTAIlhaLugares, N = window.MTAIlhaMarcos?.naves, OX = 32000, F = q.porta, [O, t, n] = eixo(q);
    if (!L?.incluir || !N) return;
    const cabe = (w, d) => [-1, 0, 1].every(l => [.6, d * .5, d].every(f => dentro(q, F.s + F.u[0] * l * w - F.nn[0] * f, F.f + F.u[1] * l * w - F.nn[1] * f)));
    let W = 9, D = 15; while (D > 6 && !cabe(3, D)) D -= .5; while (W > 3 && !cabe(W + .3, D)) W -= .3;
    const [x, z] = no(O, t, n, F.s, F.f), nx = t[0] * F.nn[0] + n[0] * F.nn[1], nz = t[1] * F.nn[0] + n[1] * F.nn[1];
    for (const l of L.lista) { const a = l.x - OX - q.x, b = l.z - q.z, s = a * t[0] + b * t[1], f = a * n[0] + b * n[1]; if (Math.abs(s) < q.hl + 3 && Math.abs(f) < q.hw + 3) l.noShopping = true; }      // os endereços de dentro ficam por conta do saguão
    N.set("h" + q.id, { x, z, n: [nx, nz], t: [nz, -nx], y: q.y + .08, W, tras: -D, dentro: -.3, fora: .16, face: 0, bloco: 0, pw: PV * 2, ph: PH, H: 5.2, degraus: 0, rampa: 4, friso: 0x8a7a5a, parede: 0xf1efe8, chave: Math.floor(q.x / 500) + "_" + Math.floor(q.z / 500) });
    L.incluir({ k: 4.2e5 + lista.indexOf(q), nome, cat, x: x + nx * .3 + OX, z: z + nz * .3, nx, nz, w: 4, alt: 5, semPlaca: true, casarao: q.id, criado: true, museu: cat === "cultura" });
  }
  for (const q of lista) q.porta = frente(q);
  saguao(lista.find(q => q.id === "vi-cic"), "Centro Integrado de Cultura", "cultura"); saguao(lista.find(q => q.id === "vi-reitoria"), "Reitoria da UFSC", "publico");
  for (const q of lista) { const m = FEITOS[q.id][1](q); por({ nome: FEITOS[q.id][0], x: q.x, z: q.z, erguer: m.erguer, pontos: [], caixas: m.caixas }); }

  // ---------------------------------------------------------------- Figueira da Praça XV: copa de quase 30 m, galhos longos apoiados em escoras de ferro e canteiro com bancos
  const FIG = { x: -160, z: 21 }, RAIOS = 9;
  por({ nome: "Figueira centenária", x: FIG.x, z: FIG.z, pontos: [], caixas: [[FIG.x, FIG.z, 1.2, 1.2, 0, -5, 30], [FIG.x, FIG.z, 1.2, 1.2, Math.PI / 4, -5, 30]], erguer(k) {
    const M = materiais(k), o = obra(k, [FIG.x, FIG.z], [1, 0], [0, 1]), g = k.solo(FIG.x, FIG.z), CASCA = 0x6f6252, FERRO = 0x3f4a44, e = [];
    const so = (s, f) => k.solo(FIG.x + s, FIG.z + f);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832, r = 1.5 + (i % 3) * .3; cano(o, M.massa, [Math.cos(a) * r, g - .4, Math.sin(a) * r], [Math.cos(a) * .55, g + 3.4, Math.sin(a) * .55], .55, .5, CASCA, 8); }      // raízes e fustes colados
    o.tubo(M.massa, 0, 0, 1.15, g - .5, g + 3.6, CASCA, 14, .95);
    for (let i = 0; i < RAIOS; i++) {
      const a = i / RAIOS * 6.2832 + (i % 2) * .16, c = Math.cos(a), s = Math.sin(a), R1 = 11 + (i * 7 % 4), p = (r, y) => [c * r + s * Math.sin(r * .5 + i) * .5, g + y, s * r - c * Math.sin(r * .5 + i) * .5];
      cano(o, M.massa, p(.5, 3), p(4.2, 5), .55, .4, CASCA, 8); cano(o, M.massa, p(4.2, 5), p(8, 5.4), .4, .28, CASCA, 8); cano(o, M.massa, p(8, 5.4), p(R1, 6), .28, .14, CASCA, 7);
      const q = p(7.4, 5.2), h = so(q[0], q[2]); o.tubo(M.massa, q[0], q[2], .09, h - .2, g + 5.2, FERRO, 8); o.caixa(M.massa, q[0] - .35, q[0] + .35, g + 5.05, g + 5.2, q[2] - .1, q[2] + .1, FERRO);
      e.push([...p(8.6, 0), 5.2, 6.6, 4.2], [...p(4.4, 0), 4.6, 7.4, 5]);
    }
    e.push([0, g, 0, 6, 8.4, 5.2]);
    // canteiro redondo e bancos em volta
    for (let i = 0; i < 28; i++) { const a = i / 28 * 6.2832, b = (i + 1) / 28 * 6.2832, P2 = (r, w, y) => [Math.cos(w) * r, y, Math.sin(w) * r], y = Math.max(so(Math.cos(a) * 3.4, Math.sin(a) * 3.4), so(Math.cos(b) * 3.4, Math.sin(b) * 3.4)) + .45; o.face(M.massa, [P2(3.4, a, y - 1.2), P2(3.4, b, y - 1.2), P2(3.4, b, y), P2(3.4, a, y)], [Math.cos(a), 0, Math.sin(a)], 0xa9a294); o.face(M.massa, [P2(3.4, a, y), P2(3.4, b, y), P2(3.05, b, y), P2(3.05, a, y)], [0, 1, 0], 0xc4bca9); }
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832 + .3, x = Math.cos(a) * 6.2, z = Math.sin(a) * 6.2, y = so(x, z); o.caixa(M.massa, x - .8, x + .8, y + .4, y + .48, z - .24, z + .24, 0x5e4029); for (const d of [-.6, .6]) o.caixa(M.massa, x + d - .06, x + d + .06, y - .1, y + .4, z - .2, z + .2, FERRO); }
    o.fim();
    // copa: folhagem do jogo, sem o tronco (base encolhida), em volta dos galhos
    const c = copaSemTronco(k), m = new k.Inst(c, k.planta, e.length), A = m.instanceMatrix.array;
    e.forEach(([x, , z, raio, topo, base], i) => { const gi = i * 2.4, co = Math.cos(gi) * raio, si = Math.sin(gi) * raio, alt = topo - base + 3.4; A.set([co, 0, -si, 0, 0, alt, 0, 0, si, 0, co, 0, FIG.x + x - k.ox, g + base - .6, FIG.z + z - k.oz, 1], i * 16); });
    m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.frustumCulled = false; k.grupo.add(m);
  } });
  /** Só as folhas da árvore do jogo, rebatidas para y de 0 a 1. */
  let copa = null;
  function copaSemTronco(k) {
    if (copa) return copa;
    const b = k.geoArvore, p = b.getAttribute("position"), ix = b.index ? [...b.index.array] : [...Array(p.count).keys()], fica = [];
    const u = b.getAttribute("uv"), y0 = .34;
    for (let i = 0; i < ix.length; i += 3) if (u.getX(ix[i]) < .6) fica.push(ix[i], ix[i + 1], ix[i + 2]);
    copa = b.clone(); copa.setIndex(fica);
    const q = copa.getAttribute("position").clone(); for (let i = 0; i < q.count; i++) q.setY(i, Math.max(0, (q.getY(i) - y0) / (1 - y0))); copa.setAttribute("position", q); copa.computeBoundingSphere();
    return copa;
  }
  return Object.freeze({ lista });
})();
