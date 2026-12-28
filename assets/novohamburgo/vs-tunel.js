/* Vale dos Sinos GTA — o túnel entre São Leopoldo e o litoral. A estrada corta o morro a céu aberto no relevo (gerar_cidade.py);
   aqui entram a tampa de mato por cima, a abóbada de concreto, as luminárias, as placas e os dois portais. O túnel e o morro são
   invenção do jogo, inspirados na subida do Morro da Borússia: na vida real são 100 km de estrada. Entra depois de vs-centro.js. */
window.VSTunel = (() => {
  "use strict";
  const G = window.MTAIlhaDados?.tunel, M = window.MTAIlhaMarcos, X = M?.pecas?.vs, W0 = window.VSCentro;
  if (!G || !X || !W0) return null;
  const { obra, lin, C, LISO, local } = M.pecas, { novo, dizer } = X, { claro, painelCores, sorte } = W0.kit;
  const E = G.eixo, A = G.lados, T = G.tampa, N = E.length, W = 11, PE = 3.6, ALTO = 7.9, PEDRA = [11, 4];
  const tg = E.map((_, i) => { const a = E[Math.max(0, i - 1)], b = E[Math.min(N - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  const P = (i, l, h) => [E[i][0] - tg[i][1] * l, h, E[i][1] + tg[i][0] * l];
  // perfil da abóbada, da base esquerda à direita: [afastamento, altura]
  const ARCO = [[-W, -.3], [-W, 1.1], [-W, PE]]; for (let k = 1; k < 12; k++) { const a = Math.PI * (1 - k / 12); ARCO.push([Math.cos(a) * W, PE + Math.sin(a) * (ALTO - PE)]); } ARCO.push([W, PE], [W, 1.1], [W, -.3]);
  const VERDE = [0x4a6630, 0x55713a, 0x41592b, 0x5f7a3d].map(lin);

  function trecho(i0, i1) {
    return k => {
      const o = obra(k), c = claro(k, 1), CON = lin(0xb9b4a8), CON2 = lin(0x9d988c), AZ = lin(0x2f5f8c), TETO = lin(0x7f7b72), LUZ = [1, .93, .74];
      for (let i = i0; i < i1; i++) {
        // tampa: o mato do morro; a borda afunda um pouco para emendar no terreno
        for (let j = 0; j < A.length - 1; j++) {
          const h = (a, b) => T[a][b] + (b === 0 || b === A.length - 1 ? -.7 : .06), q = [P(i, A[j], h(i, j)), P(i + 1, A[j], h(i + 1, j)), P(i + 1, A[j + 1], h(i + 1, j + 1)), P(i, A[j + 1], h(i, j + 1))];
          const u = [q[2][0] - q[0][0], q[2][1] - q[0][1], q[2][2] - q[0][2]], v = [q[3][0] - q[1][0], q[3][1] - q[1][1], q[3][2] - q[1][2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) * (n[1] < 0 ? -1 : 1); n = n.map(t => t / l);
          o.face(q, n, VERDE[sorte(i, j) * 4 | 0], LISO);
        }
        // abóbada por dentro: rodapé escuro, faixa azul clara dos lados e teto
        for (let j = 0; j < ARCO.length - 1; j++) {
          const [a, y0] = ARCO[j], [b, y1] = ARCO[j + 1], m = [-(a + b) / 2, PE - (y0 + y1) / 2 + (Math.abs(a + b) > W * 1.99 ? (y0 + y1) / 2 - PE : 0)], n = [-tg[i][1] * m[0], m[1], tg[i][0] * m[0]], alto = Math.max(y0, y1), z = .92 + .08 * Math.cos(i * 1.7 + j);
          const cor = alto < 1.2 ? CON2.map(v => v * .55) : alto <= PE ? CON : TETO.map((v, q) => v * (1.15 - .35 * (alto - PE) / (ALTO - PE)) * (q ? 1 : 1.04));
          c.face([P(i, a, E[i][2] + y0), P(i + 1, a, E[i + 1][2] + y0), P(i + 1, b, E[i + 1][2] + y1), P(i, b, E[i][2] + y1)], n, cor.map(v => Math.min(1, v * 1.25 * z)), LISO);
        }
        for (const s of [-1, 1]) {
          const l = s * (W - .03), n = [tg[i][1] * s, 0, -tg[i][0] * s], tira = (h0, h1, cor, x = l) => c.face([P(i, x, E[i][2] + h0), P(i + 1, x, E[i + 1][2] + h0), P(i + 1, x, E[i + 1][2] + h1), P(i, x, E[i][2] + h1)], n, cor, LISO);
          tira(2.5, 2.75, AZ); tira(1.05, 1.15, lin(0xe8c22c));
          // luminárias em fileira, uma a cada 10 m de cada lado, e o clarão que deixam na parede
          const g = Math.atan2(tg[i][1], tg[i][0]), p = P(i, s * (W - 2.1), E[i][2] + PE + 2.55); c.caixa(p[0], p[1], p[2], 3.4, .16, .5, g, LUZ.map(v => v * 1.25), LISO, 4);
          const a = E[i], b = E[i + 1], f = (t, h) => { const q = P(i, l * .998, 0), r = P(i + 1, l * .998, 0); return [q[0] + (r[0] - q[0]) * t, a[2] + (b[2] - a[2]) * t + h, q[2] + (r[2] - q[2]) * t]; };
          c.face([f(-.0, 2.8), f(.42, 2.8), f(.34, PE), f(.0, PE)], n, [.86, .8, .64], LISO);
          if (i % 9 === 4) { const v = P(i, s * (W - .3), E[i][2]); c.caixa(v[0], v[1] + .9, v[2], .9, 1.5, .5, g, lin(0xb3261e), LISO, 4); c.caixa(v[0], v[1] + 2.9, v[2], 1.2, .45, .3, g, lin(0x1f8a4c).map(q => q * 1.5), LISO, 4); }
        }
        // moitas e pinheiros no alto do morro
        for (let q = 0; q < 3; q++) { const j = 1 + sorte(i, q + 9) * (A.length - 3) | 0, f = sorte(i, q + 3), l = A[j] + (A[j + 1] - A[j]) * f, y = T[i][j] + (T[i][j + 1] - T[i][j]) * f, b = P(i, l, y), L = local(o, b[0], b[2], [1, 0], y), a = 3 + sorte(i, q) * 4.5; if (i < 2 || i > N - 4) continue;
          L.gomo(0, 0, .16, -.5, .1, a * .5, C.marromE, LISO, 5); for (let e = 0; e < 3; e++) L.gomo(0, 0, a * (.36 - e * .09), a * (.22 + e * .24), .05, a * (.6 + e * .22), lin([0x2f4a22, 0x3a5a2a, 0x46682f][(q + e) % 3]), LISO, 7); }
      }
      if (i0 === 0) portal(k, o, 0, -1); if (i1 === N - 1) portal(k, o, N - 1, 1);
      o.malha(k.material); c.malha(painelCores(k), false);
    };
  }
  /** Boca do túnel: muro de concreto com o vão da abóbada, moldura, coroamento de pedra e o nome. */
  function portal(k, o, i, s) {
    const n = [tg[i][0] * s, tg[i][1] * s], y = E[i][2], L = local(o, E[i][0], E[i][1], n, y), F = [n[0], 0, n[1]], CO = lin(0xc9c3b4), H = (u) => { const l = u * (P(i, 1, 0)[0] - E[i][0]) * 0 + u, q = Math.max(A[0], Math.min(A[A.length - 1], l * sinal)); let j = 0; while (j < A.length - 2 && A[j + 1] < q) j++; const f = (q - A[j]) / (A[j + 1] - A[j]); return T[i][j] + (T[i][j + 1] - T[i][j]) * f - y; };
    const t = L.t, sinal = t[0] * -tg[i][1] + t[1] * tg[i][0] > 0 ? 1 : -1, V = 1.2, topo = Math.max(H(-W), H(0), H(W), 11) + 1.2;
    const face = (q, cel = PEDRA) => o.face(q.map(([u, h]) => L.P(u, V, h)), F, CO, cel, q.map(([u, h]) => [u / 4, h / 4]));
    for (let j = 0; j < ARCO.length - 1; j++) { const [a, y0] = ARCO[j], [b, y1] = ARCO[j + 1]; if (Math.abs(a - b) < .01) continue; face([[a, y0], [b, y1], [b, topo], [a, topo]], LISO);
      // moldura saliente e o miolo da boca
      const r = 1.09, m = v => [v[0] * r, PE + (v[1] - PE) * 1.16], A2 = m(ARCO[j]), B2 = m(ARCO[j + 1]); o.face([L.P(a, V + .35, y0), L.P(b, V + .35, y1), L.P(B2[0], V + .35, B2[1]), L.P(A2[0], V + .35, A2[1])], F, lin(0xe4dfd2), LISO); o.face([L.P(A2[0], V, A2[1]), L.P(B2[0], V, B2[1]), L.P(B2[0], V + .35, B2[1]), L.P(A2[0], V + .35, A2[1])], [0, 1, 0], lin(0xe4dfd2), LISO); o.face([L.P(a, -.4, y0), L.P(b, -.4, y1), L.P(b, V + .35, y1), L.P(a, V + .35, y0)], [-(a + b) * t[0], -4, -(a + b) * t[1]], lin(0xa39d90), LISO); }
    for (const l of [-1, 1]) {
      o.face([L.P(l * W, V + .35, -.3), L.P(l * W * 1.09, V + .35, -.3), L.P(l * W * 1.09, V + .35, PE), L.P(l * W, V + .35, PE)], F, lin(0xe4dfd2), LISO); o.face([L.P(l * W, -.4, -.3), L.P(l * W, V + .35, -.3), L.P(l * W, V + .35, PE), L.P(l * W, -.4, PE)], [-l * t[0], 0, -l * t[1]], lin(0xa39d90), LISO);
      // alas em degraus que seguram o morro
      for (let j = 0; j < 6; j++) { const u0 = l * (W + j * 5.2), u1 = l * (W + (j + 1) * 5.2), h = Math.min(topo - j * 1.4, Math.max(H(u0), H(u1)) + 1); L.bloco((u0 + u1) / 2, V - 1, -4, 5.22, Math.max(1, h + 4), 2, CO, PEDRA, 4); L.bloco((u0 + u1) / 2, V - 1, h, 5.5, .35, 2.5, lin(0xe4dfd2)); }
    }
    L.bloco(0, V - 1, topo, W * 2.1, .5, 2.8, lin(0xe4dfd2)); L.bloco(0, V - 1, H(0) - 2, W * 2, topo - H(0) + 2, 1.9, CO);
    const h = PE + (ALTO - PE) * 1.16 + .5; dizer(k, L, s < 0 ? "TÚNEL DO LITORAL" : "TÚNEL DO VALE", 0, V + .08, h, 13, 1.5, "#2b5a86", "#ffffff");
    dizer(k, L, s < 0 ? "TRAMANDAÍ · IMBÉ" : "SÃO LEOPOLDO · NOVO HAMBURGO", 0, V + .08, h - (s < 0 ? -1.75 : -1.75), s < 0 ? 8 : 12, .9, "#1f7a45", "#ffffff");
    for (const l of [-1, 1]) L.bloco(l * (W + 1.6), V + .3, 3.2, .5, .7, .5, [1, .95, .8]);
  }

  // um item por ladrilho: a colisão das paredes vai junto
  const LADO = 500, casa = i => Math.floor(E[i][0] / LADO) + "_" + Math.floor(E[i][1] / LADO);
  for (let a = 0; a < N - 1;) {
    let b = a + 1; while (b < N - 1 && b - a < 21 && casa(b) === casa(a)) b++;
    const cx = []; for (let i = a; i < b; i++) for (const s of [-1, 1]) { const p = P(i, s * (W + .55), 0), q = P(i + 1, s * (W + .55), 0); cx.push([(p[0] + q[0]) / 2, (p[2] + q[2]) / 2, 5.3, .5, Math.atan2(tg[i][1], tg[i][0]), E[i][2] - 3, E[i][2] + 11]); }
    novo(a === 0 ? "Túnel do Litoral" : "", { c: [E[a][0], E[a][1]], n: [-tg[a][0], -tg[a][1]], w: 24, d: 10 }, trecho(a, b), 0, cx); a = b;
  }
  for (let i = 0; i < N; i += 2) M.limpos.push([E[i][0], E[i][1], 47]);
  /** Dá para andar e pousar em cima do morro. */
  function pisos(OX, addSurface) {
    for (let i = 0; i < N - 1; i += 2) {
      const f = Math.min(N - 1, i + 2), a = E[i], b = E[f], hl = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
      const h = (u, x, z) => { const X = x - OX - a[0], Z = z - a[1], s = Math.max(0, Math.min(1, (X * tg[i][0] + Z * tg[i][1]) / (2 * hl))), l = Math.max(-46, Math.min(46, X * -tg[i][1] + Z * tg[i][0])); let j = 0; while (j < A.length - 2 && A[j + 1] < l) j++; const g = (l - A[j]) / (A[j + 1] - A[j]), v = q => T[q][j] + (T[q][j + 1] - T[q][j]) * g; return v(i) * (1 - s) + v(f) * s + .06; };
      addSurface({ name: "tunel:morro", cx: (a[0] + b[0]) / 2 + OX, cz: (a[1] + b[1]) / 2, ang: Math.atan2(b[1] - a[1], b[0] - a[0]), hl: hl + .2, hw: 40, tol: 2, h, deck: true });
    }
  }
  return Object.freeze({ pisos, eixo: E, dentro: (x, z) => z > E[0][1] && z < E[N - 1][1] && E.some(e => Math.abs(e[0] - x) < W + 1 && Math.abs(e[1] - z) < 8) });
})();
