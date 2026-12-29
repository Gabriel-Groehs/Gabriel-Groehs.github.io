/* Floripa TA — túnel Deputada Antonieta de Barros: dois tubos dentro do morro, com abóbada, luminárias, ventiladores e bocas de concreto.
   A pista e a pintura vêm do mapa (via elevada). Aqui ficam o que envolve a pista e a física:
   piso(x, z, y) responde pelo chão só a quem está na altura da pista; quem está no morro continua pisando no morro.
   O gancho na função de chão do jogo é posto por scripts/manezinho/ilha/separar.py. */
window.MTAIlhaTunel = (() => {
  "use strict";
  const P = window.MTAIlhaPredios, dados = window.MTAIlhaTuneisDados;
  if (!P || !dados) return undefined;
  const OX = 32000, ALT = 6.5, PAREDE = 3.1, CEL = 16, grade = new Map(), BOCA = 9;
  const tubos = dados.map(([nome, w, c], k) => {
    const p = []; for (let i = 0; i < c.length; i += 3) p.push([c[i], c[i + 1], c[i + 2]]);
    const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    // normal em cada ponto (média dos dois lances), para as paredes não abrirem fresta na curva
    const n = p.map((_, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    return { k, nome, w, meia: w / 2 + 1.9, p, s, n, L: s[s.length - 1] };
  });
  for (const t of tubos) for (let i = 1; i < t.p.length; i++) { const a = t.p[i - 1], b = t.p[i], r = t.meia + 8; for (let u = Math.floor((Math.min(a[0], b[0]) - r) / CEL); u <= Math.floor((Math.max(a[0], b[0]) + r) / CEL); u++) for (let v = Math.floor((Math.min(a[1], b[1]) - r) / CEL); v <= Math.floor((Math.max(a[1], b[1]) + r) / CEL); v++) { const c = u + "_" + v; (grade.get(c) ?? grade.set(c, []).get(c)).push([t, i]); } }
  /** Lance do túnel sob o ponto: { t, s, d, y } ou null. `folga` alarga a faixa. */
  function lance(x, z, folga = 0) {
    const l = grade.get(Math.floor(x / CEL) + "_" + Math.floor(z / CEL)); if (!l) return null;
    let m = null;
    for (const [t, i] of l) { const a = t.p[i - 1], b = t.p[i], ux = b[0] - a[0], uz = b[1] - a[1], q = ux * ux + uz * uz, f = ((x - a[0]) * ux + (z - a[1]) * uz) / q; if (f < (i === 1 ? -1.1 : -.02) || f > (i === t.p.length - 1 ? 2.1 : 1.02)) continue; /* 6 m para fora da boca: ali o relevo sobe em degrau */ const d = Math.abs((x - a[0]) * uz - (z - a[1]) * ux) / Math.sqrt(q); if (d < t.meia + folga && (!m || d < m.d)) m = { t, d, s: t.s[i - 1] + (t.s[i] - t.s[i - 1]) * f, y: a[2] + (b[2] - a[2]) * f }; }
    return m;
  }
  function piso(X, z, y) { if (!(y < 40)) return null; const m = lance(X - OX, z); return m && y < m.y + ALT ? m.y + .08 : null; }

  // ---------------------------------------------------------------- relevo aberto nas bocas
  const boca = (x, z) => { for (const u of tubos) for (const [i, j] of [[0, 1], [u.p.length - 1, u.p.length - 2]]) { const a = u.p[i], b = u.p[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]), c = (b[0] - a[0]) / l, e = (b[1] - a[1]) / l, s = (x - a[0]) * c + (z - a[1]) * e, d = Math.abs((x - a[0]) * e - (z - a[1]) * c); if (Math.abs(s) < 5.2 && d < u.meia + 2.6) return { y: a[2] }; } return null; };
  /** O relevo das bocas já vem moldado (tuneis.py): sobra tirar o degrau vertical na linha da testa. Devolve o índice sem essas células ou null. t: { x, z } na escala do jogo. */
  function abrir(t, h, unid, indice, N, passo) {
    const x0 = t.x - OX, a = indice.array, q = N - 1, fora = new Set();
    if (!tubos.some(u => [u.p[0], u.p[u.p.length - 1]].some(p => p[0] > x0 - 40 && p[0] < x0 + 540 && p[1] > t.z - 40 && p[1] < t.z + 540))) return null;
    for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) {
      const m = boca(x0 + (i + .5) * passo, t.z + (j + .5) * passo); if (!m) continue;
      const k = j * N + i, baixo = Math.min(h[k], h[k + 1], h[k + N], h[k + N + 1]) * unid, alto = Math.max(h[k], h[k + 1], h[k + N], h[k + N + 1]) * unid;
      if (alto > m.y + .4 && baixo < m.y + ALT + 1) fora.add(j * q + i);
    }
    if (!fora.size) return null;
    const l = []; for (let c = 0; c < q * q; c++) if (!fora.has(c)) for (let e = 0; e < 6; e++) l.push(a[c * 6 + e]); for (let e = q * q * 6; e < a.length; e++) l.push(a[e]);
    return new indice.constructor(new a.constructor(l), 1);
  }

  // ---------------------------------------------------------------- desenho
  const arco = m => { const l = [[-m, 0], [-m, PAREDE]]; for (let i = 1; i < 12; i++) { const g = Math.PI * (1 - i / 12); l.push([Math.cos(g) * m, PAREDE + Math.sin(g) * (ALT - PAREDE)]); } l.push([m, PAREDE], [m, 0]); return l; };
  let forro = null, luz = null;
  function erguer(u, k) {
    const T = k.T, M = P.materiais(k), o = P.obra(k, [0, 0], [1, 0], [0, 1]), A = arco(u.meia), n = u.p.length;
    if (!forro) {
      forro = Object.assign(new T.StandardMaterial({ vertexColors: true, roughness: .7, metalness: 0, side: 2 }), { nomeParte: "forro" });
      // luz do próprio túnel: não depende do sol nem da hora
      forro.onBeforeCompile = p => { p.fragmentShader = p.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight = diffuseColor.rgb * .62;\n#include <opaque_fragment>"); };
      luz = Object.assign(new T.BasicMaterial({ color: 0xfff0cf }), { nomeParte: "luzes" });
    }
    const pt = (i, a) => [u.p[i][0] + u.n[i][0] * a[0], u.p[i][2] + a[1], u.p[i][1] + u.n[i][1] * a[0]];
    for (let i = 1; i < n; i++) for (let j = 1; j < A.length; j++) {
      const a = A[j - 1], b = A[j], c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], N = [-u.n[i][0] * c[0], PAREDE - Math.max(PAREDE, c[1]), -u.n[i][1] * c[0]], lado = j === 1 || j === A.length - 1;
      if (lado) { const h = [0, .9, 2.5, PAREDE], cor = [0x8d8a83, 0xe3e1d8, 0xb9b5aa], m = a[0] || b[0]; for (let q = 0; q < 3; q++) o.face(forro, [pt(i - 1, [m, h[q]]), pt(i, [m, h[q]]), pt(i, [m, h[q + 1]]), pt(i - 1, [m, h[q + 1]])], N, q === 1 && i % 2 ? 0xdad8ce : cor[q]); }
      else o.face(forro, [pt(i - 1, a), pt(i, a), pt(i, b), pt(i - 1, b)], N, i % 2 ? 0x7c7971 : 0x75726b);
    }
    for (let i = 1; i < n; i++) for (const d of [-1, 1]) if (i % 2) { const x = d * u.meia * .52, y = PAREDE + Math.sqrt(1 - .52 * .52) * (ALT - PAREDE) - .12; o.face(luz, [pt(i - 1, [x - .16, y]), pt(i, [x - .16, y]), pt(i, [x + .16, y]), pt(i - 1, [x + .16, y])], [0, -1, 0], 0xffffff); }
    // faixa refletiva, ventiladores e placas de saída
    for (let i = 1; i < n; i++) for (const d of [-1, 1]) o.face(forro, [pt(i - 1, [d * (u.meia - .03), .95]), pt(i, [d * (u.meia - .03), .95]), pt(i, [d * (u.meia - .03), 1.08]), pt(i - 1, [d * (u.meia - .03), 1.08])], [-u.n[i][0] * d, 0, -u.n[i][1] * d], 0xe0b52c);
    for (let i = 12; i < n - 8; i += 15) for (const x of [-1.3, 1.3]) for (let q = 0; q < 10; q++) { const g = q / 10 * 6.2832, e = (q + 1) / 10 * 6.2832, r = .52, y = ALT - 1.05; o.face(forro, [pt(i, [x + Math.cos(g) * r, y + Math.sin(g) * r]), pt(i + 1, [x + Math.cos(g) * r, y + Math.sin(g) * r]), pt(i + 1, [x + Math.cos(e) * r, y + Math.sin(e) * r]), pt(i, [x + Math.cos(e) * r, y + Math.sin(e) * r])], [u.n[i][0] * Math.cos(g), Math.sin(g), u.n[i][1] * Math.cos(g)], 0x9aa0a3); }
    // bocas: testa de concreto com o vão em arco, laje por cima e muros de ala
    for (const [i, d] of [[0, 1], [n - 1, -1]]) {
      const v = i ? [u.p[i][0] - u.p[i - 1][0], u.p[i][1] - u.p[i - 1][1]] : [u.p[1][0] - u.p[0][0], u.p[1][1] - u.p[0][1]], l = Math.hypot(...v), D = [v[0] / l * d, v[1] / l * d], B = u.meia + 7, H = ALT + 2.9, C = 0xb1aca0, CE = 0x8f8a7f, y0 = u.p[i][2];
      const q = (a, y, f) => [u.p[i][0] + u.n[i][0] * a + D[0] * f, y0 + y, u.p[i][1] + u.n[i][1] * a + D[1] * f], F = [-D[0], 0, -D[1]];
      for (const e of [-.6, 0]) { const N = e ? F : D.length && [D[0], 0, D[1]]; for (let j = 1; j < A.length; j++) { const a = A[j - 1], b = A[j]; if (j === 1 || j === A.length - 1) continue; o.face(M.massa, [q(a[0], a[1], e), q(b[0], b[1], e), q(b[0], H, e), q(a[0], H, e)], N, C); } for (const w of [-1, 1]) o.face(M.massa, [q(w * u.meia, -1.5, e), q(w * B, -1.5, e), q(w * B, H, e), q(w * u.meia, H, e)], N, C); }
      for (let j = 1; j < A.length; j++) { const a = A[j - 1], b = A[j]; o.face(M.massa, [q(a[0], a[1], -.6), q(b[0], b[1], -.6), q(b[0], b[1], 0), q(a[0], a[1], 0)], [-u.n[i][0] * (a[0] + b[0]), -(a[1] + b[1] > 7 ? 5 : 0), -u.n[i][1] * (a[0] + b[0])], CE); }
      o.face(M.massa, [q(-B, H, -.9), q(B, H, -.9), q(B, H, BOCA), q(-B, H, BOCA)], [0, 1, 0], CE); o.face(M.massa, [q(-B, H - .7, -.9), q(B, H - .7, -.9), q(B, H, -.9), q(-B, H, -.9)], F, 0xc7c2b6); o.face(M.massa, [q(-B, H - .7, -.9), q(B, H - .7, -.9), q(B, H - .7, -.6), q(-B, H - .7, -.6)], [0, -1, 0], CE);
      o.face(M.massa, [q(-B, -.62, -8), q(B, -.62, -8), q(B, -.62, 1), q(-B, -.62, 1)], [0, 1, 0], 0x9a958a);
      for (const w of [-1, 1]) o.face(M.massa, [q(w * B, -2, -.9), q(w * B, -2, BOCA), q(w * B, H, BOCA), q(w * B, H, -.9)], [u.n[i][0] * w, 0, u.n[i][1] * w], CE);
      // o nome lê da esquerda para a direita de quem chega
      const letra = P.texto(k, ["TÚNEL DEPUTADA ANTONIETA DE BARROS"], "#2f6b46", "#ffffff", 2048, 128, "Arial,sans-serif"), g = d > 0 ? 1 : -1, W = Math.min(7.5, u.meia), UV = [[0, 0], [1, 0], [1, 1], [0, 1]]; o.face(letra, [q(-W * g, ALT + .55, -.63), q(W * g, ALT + .55, -.63), q(W * g, ALT + 1.45, -.63), q(-W * g, ALT + 1.45, -.63)], F, 0xffffff, UV);
    }
    const G = o.fim(); for (const m of G.children) if (m.name === "luzes" || m.name === "forro") { m.castShadow = m.name === "forro"; m.receiveShadow = false; }
  }
  for (const u of tubos) { const m = u.p[u.p.length >> 1]; P.por({ nome: "Túnel Antonieta de Barros", x: m[0], z: m[1], erguer: k => erguer(u, k), pontos: [], caixas: [] }); }

  // ---------------------------------------------------------------- paredes sólidas
  const espera = setInterval(() => {
    const d = window.__mtaDebug, col = d?.world?.col; if (!col) return; clearInterval(espera);
    for (const u of tubos) for (let i = 1; i < u.p.length; i++) { const a = u.p[i - 1], b = u.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (const e of [-1, 1]) { const w = e * (u.meia + .1), n = u.n[i]; col.addBox((a[0] + b[0]) / 2 + n[0] * w + OX, (a[1] + b[1]) / 2 + n[1] * w, L / 2 + .3, .3, Math.atan2(b[1] - a[1], b[0] - a[0]), Math.min(a[2], b[2]) - 1, Math.max(a[2], b[2]) + ALT, "túnel"); } }
  }, 300);
  return Object.freeze({ tubos, lance, piso, abrir });
})();
