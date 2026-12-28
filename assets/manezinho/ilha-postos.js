/* Floripa TA — postos de gasolina: cobertura, bombas, totem, frentistas e carros que entram, abastecem e voltam para a rua.
   Os lotes vêm de ilha/postos.js (coberturas do OSM); ilha-obras.js aplaina o terreno e tira a caixa que o mapa punha no lugar.
   Bandeiras só com nome em letra comum e cores; nenhum logotipo. */
window.MTAIlhaPostos = (() => {
  "use strict";
  const D = window.MTAIlhaPostosDados, OX = 32000, MONTA = 330, SOLTA = 430, VIVE = 170, ALTO = 4.7;
  if (!D) return undefined;
  // cor principal, segunda cor, letra, filete
  const MARCA = { galo: ["#c4161c", "#ffd21f", "#ffffff", "#ffd21f"], primos: ["#123a78", "#f28c1e", "#ffffff", "#f28c1e"], shell: ["#f7c600", "#d8141c", "#c4121a", "#d8141c"], ipiranga: ["#0b4ea2", "#f7d117", "#f7d117", "#f58220"],
    br: ["#0a7a3c", "#f7d117", "#ffffff", "#f7d117"], angeloni: ["#a5121d", "#ffffff", "#ffffff", "#e8e2d2"], livre: ["#2b5c4a", "#e9c46a", "#ffffff", "#e9c46a"] };
  const est = { montados: 0, abastecidos: 0, chegaram: 0, presos: 0, erros: 0, msMax: 0 };
  let matRampa = null, d = null, T = null, I = null, matCor = null, matLuz = null, matForro = null;
  const postos = D.map(([nome, marca, x, z, hl, hw, ang, folga, y, borda], k) => ({ k, nome, marca, x: x + OX, z, hl, hw, ang, c: Math.cos(ang), s: Math.sin(ang), folga, y, borda, grupo: null, vagas: [], gente: [] }));

  // ---------------------------------------------------------------- malha: caixas e cilindros com cor por vértice, em metros do lote
  function obra() {
    const P = [], N = [], C = [], cor = new Float32Array(3);
    const tinta = h => { const v = [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255]; for (let k = 0; k < 3; k++) cor[k] = v[k] <= .04045 ? v[k] / 12.92 : ((v[k] + .055) / 1.055) ** 2.4; };
    const quad = (a, b, c, e, n) => { for (const p of [a, b, c, a, c, e]) { P.push(...p); N.push(...n); C.push(cor[0], cor[1], cor[2]); } };
    return {
      caixa(x, y, z, l, h, w, h0) {
        tinta(h0); const a = x - l / 2, b = x + l / 2, c = y, e = y + h, f = z - w / 2, g = z + w / 2;
        quad([a, e, g], [b, e, g], [b, e, f], [a, e, f], [0, 1, 0]); quad([a, c, f], [b, c, f], [b, c, g], [a, c, g], [0, -1, 0]);
        quad([a, c, g], [b, c, g], [b, e, g], [a, e, g], [0, 0, 1]); quad([b, c, f], [a, c, f], [a, e, f], [b, e, f], [0, 0, -1]);
        quad([b, c, g], [b, c, f], [b, e, f], [b, e, g], [1, 0, 0]); quad([a, c, f], [a, c, g], [a, e, g], [a, e, f], [-1, 0, 0]);
      },
      tubo(x, y, z, r, h, h0, n = 12) {
        tinta(h0);
        for (let k = 0; k < n; k++) { const a = k / n * 6.2832, b = (k + 1) / n * 6.2832, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), o = P.length;
          quad([x + ca * r, y, z + sa * r], [x + ca * r, y + h, z + sa * r], [x + cb * r, y + h, z + sb * r], [x + cb * r, y, z + sb * r], [ca, 0, sa]);
          for (let q = 3; q < 18; q += 3) if (q >= 6 && q !== 9) { N[o + q] = cb; N[o + q + 2] = sb; }
          for (const p of [[x, y + h, z], [x + cb * r, y + h, z + sb * r], [x + ca * r, y + h, z + sa * r]]) { P.push(...p); N.push(0, 1, 0); C.push(cor[0], cor[1], cor[2]); } }
      },
      /** Cano fino por uma lista de pontos (mangueiras). */
      cano(pts, r, h0) {
        tinta(h0);
        for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i];
          for (const [u, v] of [[[r, 0, 0], [0, r, 0]], [[0, r, 0], [-r, 0, 0]], [[-r, 0, 0], [0, -r, 0]], [[0, -r, 0], [r, 0, 0]]]) quad([a[0] + u[0], a[1] + u[1], a[2] + u[2]], [b[0] + u[0], b[1] + u[1], b[2] + u[2]], [b[0] + v[0], b[1] + v[1], b[2] + v[2]], [a[0] + v[0], a[1] + v[1], a[2] + v[2]], [(u[0] + v[0]) / r * .7, (u[1] + v[1]) / r * .7, 0]); }
      },
      malha(mat, sombra = true) {
        const g = new T.BufferGeometry(); for (const [n, v] of [["position", P], ["normal", N], ["color", C]]) g.setAttribute(n, new T.BufferAttribute(new Float32Array(v), 3));
        g.computeBoundingSphere(); const m = new T.Mesh(g, mat); m.castShadow = sombra; m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
      },
    };
  }
  const num = h => parseInt(h.slice(1), 16);
  /** Nome na testeira (em cima) e totem de preços (embaixo), numa tela só por posto. */
  function letreiro(p, [fundo, dois, letra, filete]) {
    const c = document.createElement("canvas"); c.width = 1024; c.height = 1024; const g = c.getContext("2d");
    g.fillStyle = fundo; g.fillRect(0, 0, 1024, 128); g.fillStyle = filete; g.fillRect(0, 108, 1024, 10);
    g.fillStyle = letra; g.textAlign = "center"; g.textBaseline = "middle"; const nome = p.nome.toUpperCase(); const fonte = t => g.font = `800 ${t}px "Barlow Condensed","Arial Narrow",Arial,sans-serif`; fonte(78);
    { const w = g.measureText(nome).width; if (w > 960) fonte(Math.max(30, Math.floor(78 * 960 / w))); }
    g.fillText(nome, 512, 58);
    g.translate(0, 128); g.fillStyle = "#f3f3ef"; g.fillRect(0, 0, 448, 896); g.fillStyle = fundo; g.fillRect(0, 0, 448, 250); g.fillStyle = dois; g.fillRect(0, 250, 448, 14);
    g.fillStyle = letra; const l = nome.split(" "), partes = l.length > 1 ? [l[0], l.slice(1).join(" ")] : [nome];
    partes.forEach((q, i) => { let u = i || partes.length === 1 ? 112 : 58; do g.font = `800 ${u}px "Barlow Condensed","Arial Narrow",Arial,sans-serif`; while (g.measureText(q).width > 410 && --u > 24); g.fillText(q, 224, partes.length === 1 ? 128 : i ? 162 : 70); });
    [["GASOLINA", 6.29], ["ADITIVADA", 6.49], ["ETANOL", 4.59], ["DIESEL S10", 6.09]].forEach(([n, v], i) => {
      const y = 290 + i * 146, preco = (v + ((p.k * 7 + i * 3) % 9) * .03).toFixed(2).replace(".", ",");
      g.fillStyle = "#1d2228"; g.fillRect(16, y, 416, 132); g.fillStyle = "#e9e6da"; g.textAlign = "left"; g.font = "700 38px \"Barlow Condensed\",Arial,sans-serif"; g.fillText(n, 34, y + 30);
      g.fillStyle = "#ffd54a"; g.font = "700 86px \"Barlow Condensed\",Arial,sans-serif"; g.textAlign = "right"; g.fillText(preco, 414, y + 88); g.textAlign = "center";
    });
    return window.MTAIlhaLugares.textura(c, { mapa: true });
  }
  function materiais() {
    if (matCor) return;
    matCor = new T.StandardMaterial({ vertexColors: true, roughness: .62, metalness: .05 });
    matLuz = new T.BasicMaterial({ color: 0xfff8e8 });
    matForro = new T.StandardMaterial({ vertexColors: true, roughness: .8, emissive: 0xffffff, emissiveIntensity: .34 });
  }
  /** Rua de carro que serve o posto e o sentido em que ele fica à direita. */
  function acesso(p) {
    let m = null;
    for (const e of I.near(p.x, p.z)) { if (e.tipo > 2 || e.bridge || e.len < 30) continue; const q = I.projetar(e, p.x, p.z); if (q.d < 45 && (!m || q.d + e.tipo * 2 < m.q.d + m.e.tipo * 2)) m = { e, q }; }
    if (!m) return null;
    const { e, q } = m, direita = (p.x - q.x) * -q.dz + (p.z - q.z) * q.dx > 0, dir = e.oneway || (direita ? 1 : -1);
    return { e, dir, s: dir > 0 ? q.s : e.len - q.s, off: e.median ? 5.4 : e.w / 4, dx: q.dx * dir, dz: q.dz * dir, d: q.d, x: q.x, z: q.z };
  }
  /** Ponto da faixa a `ds` metros do posto (negativo = antes), seguindo em frente pelas esquinas. */
  function adiante(v, ds) {
    let { e, dir, s } = v; s += ds;
    for (let k = 0; k < 6; k++) {
      if (s >= 3 && s <= e.len - 3) { const q = I.faixa(e, dir, s, e.median ? 5.4 : e.w / 4); return { x: q.x, z: q.z, e, dir, s, off: e.median ? 5.4 : e.w / 4 }; }
      const frente = s > e.len - 3, no = (dir > 0) === frente ? e.b : e.a, [, , ux, uz] = I.noEixo(e, no === e.b ? e.len : 0), sg = dir;
      let m = null;
      for (const q of no.edges) {
        if (q === e || q.tipo > 2 || q.bridge) continue;
        const r = (q.a === no) === frente ? 1 : -1;               // sentido em que se anda nela
        if (q.oneway && q.oneway !== r) continue;
        const [, , x, z] = I.noEixo(q, q.a === no ? 0 : q.len), c = (x * ux + z * uz) * r * sg;
        if (c > .5 && (!m || c > m.c)) m = { q, r, c };
      }
      if (!m) return null;
      s = frente ? s - e.len : s + m.q.len; if (frente) s = Math.max(s, 3.5); else s = Math.min(s, m.q.len - 3.5);
      e = m.q; dir = m.r;
    }
    return null;
  }
  const mundo = (p, a, b) => [p.x + a * p.c - b * p.s, p.z + a * p.s + b * p.c];

  // ---------------------------------------------------------------- construir
  function montar(p) {
    const t0 = performance.now(), M = MARCA[p.marca], cor = num(M[0]), dois = num(M[1]), { hl, hw } = p, col = d.world.col, o = obra(), luz = obra(), forro = obra();
    materiais();
    p.y0 = p.y ?? I.height(p.x, p.z); p.via = acesso(p);
    // pistas ao longo do lado que acompanha a rua
    const v = p.via, aoLongo = !v || Math.abs(v.dx * p.c + v.dz * p.s) > .7, A = aoLongo ? hl : hw, B = aoLongo ? hw : hl, sg = !v ? 1 : (aoLongo ? v.dx * p.c + v.dz * p.s : -v.dx * p.s + v.dz * p.c) < 0 ? -1 : 1;
    const loc = (a, b) => aoLongo ? [a * sg, b * sg] : [-b * sg, a * sg];           // (no sentido da pista, para a direita dela) → lote
    const cx = (a, b, y, l, h, w, c, onde = o) => { const [x, z] = loc(a, b); onde.caixa(x, y, z, aoLongo ? l : w, h, aoLongo ? w : l, c); };
    const F = p.folga, piso = .035;
    o.caixa(0, piso - .5, 0, (hl + F) * 2, .5, (hw + F) * 2, 0xa9a69c);
    for (let a = -hl - F + 4; a < hl + F; a += 4) o.caixa(a, piso, 0, .035, .004, (hw + F) * 2, 0x807d74);
    for (let b = -hw - F + 4; b < hw + F; b += 4) o.caixa(0, piso, b, (hl + F) * 2, .004, .035, 0x807d74);
    for (const s of [-1, 1]) { o.caixa(0, piso, s * (hw - .1), hl * 2 - .4, .006, .14, 0x4a4c4d); o.caixa(s * (hl - .1), piso, 0, .14, .006, hw * 2 - .4, 0x4a4c4d); }       // canaleta
    // ilhas de bombas
    const filas = Math.max(1, Math.floor(B * 2 / 6.6)), porFila = Math.max(1, Math.floor((A * 2 - 2.4) / 7)); p.vagas = []; p.ilhas = [];
    for (let f = 0; f < filas; f++) {
      const b = (f + .5) * 2 * B / filas - B;
      for (let k = 0; k < porFila; k++) {
        const a = porFila === 1 ? 0 : -A + 3.2 + k * (A * 2 - 6.4) / (porFila - 1);
        cx(a, b, 0, 4.2, .2, 1.05, 0xd8d5cb); cx(a, b, .2, 4.05, .015, .9, 0xc3bfb3);
        for (const s of [-1, 1]) { const [x, z] = loc(a + s * 1.95, b); o.tubo(x, .2, z, .07, .8, 0xf2c21a, 8); }
        { const [x, z] = loc(a, b); o.caixa(x, 0, z, .42, ALTO, .42, 0xe9e8e2); o.caixa(x, .2, z, .47, 1.1, .47, cor); }
        for (const s of [-1, 1]) {
          const u = a + s * 1.02;
          cx(u, b, .21, .78, 1.62, .52, 0xf4f4f0); cx(u, b, 1.5, .8, .36, .54, cor); cx(u, b, .21, .8, .14, .54, 0x33383c); cx(u, b, 1.86, .66, .05, .44, dois);
          for (const l of [-1, 1]) {
            cx(u, b + l * .275, 1.16, .5, .26, .012, 0x10161c); cx(u - .12, b + l * .283, 1.2, .2, .07, .008, 0x9fe8c0); cx(u - .12, b + l * .283, 1.31, .2, .07, .008, 0x9fe8c0);
            for (const [q, c] of [[-.22, 0x1c8a4a], [0, 0xc4161c], [.22, 0xf2c21a]]) cx(u + q, b + l * .3, .78, .09, .26, .09, c);
            const h = [[.3, 1.42, .3], [.4, 1.2, .46], [.38, .7, .52], [.3, .42, .46], [.22, .66, .34], [.22, .84, .31]].map(([q, y, w]) => { const [x, z] = loc(u + q, b + l * w); return [x, y, z]; }); o.cano(h, .017, 0x15181b);
          }
        }
        { const [x, z] = loc(a + .42, b); o.tubo(x, .2, z, .11, .5, 0xb3171d, 9); const [u, w] = loc(a - .45, b); o.tubo(u, .2, w, .17, .62, 0x3a4147, 9); }
        const [X, Z] = mundo(p, ...loc(a, b));
        p.ilhas.push([X, Z, a, b]);
        for (const s of [-1, 1]) p.vagas.push({ a: a + s * .3, b: b + s * 2.05, fila: f * 2 + (s > 0), ilha: b, car: null });
      }
    }
    // cobertura: testeira da marca, forro claro com luminárias, borda chanfrada
    o.caixa(0, ALTO + .06, 0, hl * 2 - .1, .8, hw * 2 - .1, 0xdfded8); forro.caixa(0, ALTO - .005, 0, hl * 2 - .3, .07, hw * 2 - .3, 0xdeddd6);
    for (const s of [-1, 1]) { o.caixa(0, ALTO - .06, s * hw, hl * 2 + .1, .98, .1, cor); o.caixa(s * hl, ALTO - .06, 0, .1, .98, hw * 2 + .1, cor); o.caixa(0, ALTO + .1, s * (hw + .055), hl * 2 + .16, .09, .03, dois); o.caixa(s * (hl + .055), ALTO + .1, 0, .03, .09, hw * 2 + .16, dois); }
    for (let a = -hl + 2; a <= hl - 1.8; a += 3.6) for (let b = -hw + 1.6; b <= hw - 1.4; b += 3.2) luz.caixa(a, ALTO - .035, b, .95, .03, .5, 0xffffff);
    const G = p.grupo = new T.Group(); G.position.set(p.x, p.y0, p.z); G.rotation.y = -p.ang;
    G.add(o.malha(matCor), luz.malha(matLuz, false), forro.malha(matForro, false));
    // letreiros
    const tex = letreiro(p, M), matT = new T.StandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: .14, roughness: .5 }), PP = [], NN = [], UU = [];
    const face = (x, y, z, l, h, giro, u0, v0, u1, v1) => { const c = Math.cos(giro), s = Math.sin(giro), q = [[-l / 2, -h / 2, u0, v0], [l / 2, -h / 2, u1, v0], [l / 2, h / 2, u1, v1], [-l / 2, h / 2, u0, v1]]; for (const k of [0, 1, 2, 0, 2, 3]) { const [a, b, u, w] = q[k]; PP.push(x + a * c, y + b, z - a * s); NN.push(s, 0, c); UU.push(u, w); } };
    const l1 = Math.min(hl * 1.5, 7.2), l2 = Math.min(hw * 1.6, 7.2);
    for (const s of [1, -1]) { face(0, ALTO + .47, s * (hw + .075), l1, l1 / 8 > .72 ? .72 : l1 / 8, s > 0 ? 0 : Math.PI, 0, .91, 1, 1); face(s * (hl + .075), ALTO + .47, 0, l2, l2 / 8 > .72 ? .72 : l2 / 8, s * Math.PI / 2, 0, .91, 1, 1); }
    // totem perto da rua, fora da passagem
    p.totem = null;
    if (v) for (const [a, recuo] of [[-A - 2.4, 1.5], [A + 2.4, 1.5], [-A - 2.4, 2.8], [A + 2.4, 2.8], [-A - 5, 1.6], [A + 5, 1.6], [0, 1.2]]) {
      const x = v.x + v.dx * a - v.dz * (v.e.w / 2 + recuo) * (v.lado = Math.sign((p.x - v.x) * -v.dz + (p.z - v.z) * v.dx) || 1), z = v.z + v.dz * a + v.dx * (v.e.w / 2 + recuo) * v.lado, y = I.height(x, z);
      if (I.road(x, z) || Math.abs(y - p.y0) > 1.6 || [.4, 1.4, 3].some(h => [[0, 0], [.8, 0], [-.8, 0], [0, .8], [0, -.8]].some(([i, j]) => col.pointBlocked(x + i, z + j, y + h)))) continue;
      const lx = (x - p.x) * p.c + (z - p.z) * p.s, lz = -(x - p.x) * p.s + (z - p.z) * p.c, giro = Math.atan2(v.dx * p.c + v.dz * p.s, -v.dx * p.s + v.dz * p.c), y1 = y - p.y0;
      const tt = obra(); tt.caixa(0, -.4, 0, 1.9, .6, .7, 0xc9c6bc); tt.caixa(0, .2, 0, 1.6, 5.4, .34, 0x4a5157); tt.caixa(0, 5.6, 0, 1.7, .12, .42, cor);
      const mt = tt.malha(matCor); mt.position.set(lx, y1, lz); mt.rotation.y = giro; mt.updateMatrix(); G.add(mt);
      for (const s of [1, -1]) { const g2 = giro + (s > 0 ? 0 : Math.PI); face(lx + Math.sin(g2) * .185, y1 + 3.65, lz + Math.cos(g2) * .185, 1.6, 3.2 * 1.17, g2, 0, 0, .4375, .875); }
      p.totem = [x, z];
      if (!p.solido) col.addBox(x, z, .9, .4, p.ang - giro, y - .5, y + 5.7, "poste");
      break;
    }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(PP), 3)); g.setAttribute("normal", new T.BufferAttribute(new Float32Array(NN), 3)); g.setAttribute("uv", new T.BufferAttribute(new Float32Array(UU), 2));
    const ml = new T.Mesh(g, matT); ml.matrixAutoUpdate = false; G.add(ml);
    p.tex = tex; p.matT = matT;
    if (!p.solido) {
      p.solido = true;
      const q = Math.atan2(p.s, p.c) + (aoLongo ? 0 : Math.PI / 2);
      for (const [X, Z] of p.ilhas) { col.addBox(X, Z, 1.95, .42, q, p.y0 - .3, p.y0 + 1.95, "wall"); col.addBox(X, Z, .23, .23, q, p.y0, p.y0 + ALTO, "wall"); }
      col.addBox(p.x, p.z, hl, hw, p.ang, p.y0 + ALTO, p.y0 + ALTO + .86, "bld");
    }
    d.scene.add(G); G.updateMatrixWorld(true);
    // caminho de cada pista: entrada na rua, faixa das bombas e volta à rua
    p.A = A; p.loc = loc;
    const livre = (x, z) => { const y = Math.max(p.y0, I.height(x, z)) + .7; return ![[0, 0], [.85, 0], [-.85, 0], [0, .85], [0, -.85]].some(([i, j]) => col.pointBlocked(x + i, z + j, y)); };
    const reta = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])); for (let k = 0; k <= n; k++) if (!livre(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n)) return false; return true; };
    for (const w of p.vagas) {
      const P = a => mundo(p, ...loc(a, w.b)), ini = P(-A - 3), fim = P(A + 3);
      w.pos = P(w.a); w.yaw = Math.atan2(...(([x, z], [u, r]) => [u - x, r - z])(ini, fim));
      w.pista = reta(ini, fim);
      if (!v || !w.pista) continue;
      for (const f of [12, 8, 17]) { const q = w.ent ? null : adiante(v, -A - f); if (q && reta([q.x, q.z], ini)) { q.ds = -A - f; w.ent = q; w.ini = ini; } }
      for (const f of [12, 8, 17]) { const q = w.sai ? null : adiante(v, A + f); if (q && reta(fim, [q.x, q.z])) { w.sai = q; w.fim = fim; } }
    }
    acessos(p);
    p.nasceu = false; p.proximo = 0;
    est.montados++; est.msMax = Math.max(est.msMax, Math.round(performance.now() - t0));
  }
  /** Rampas de concreto da rua até as pistas, coladas no terreno. */
  function acessos(p) {
    const o = obra(), LARGO = 2.3, pista = (x, z) => I.near(x, z).some(e => !e.calcadao && I.projetar(e, x, z).d < e.w / 2 + .05); p.rampas = [];
    const meio = p.vagas.filter(w => w.ent || w.sai), porB = (a, b) => a.b - b.b, usa = [];
    for (const [q, f] of [["ent", "ini"], ["sai", "fim"]]) { const l = meio.filter(w => w[q]).sort(porB); if (l.length) for (const w of new Set([l[0], l[l.length - 1]])) usa.push([w[q], w[f]]); }
    const P = [], N = [], C = [];
    for (const [r, f] of usa) {
      const dx = f[0] - r.x, dz = f[1] - r.z, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, n = Math.ceil(l / 1.2);
      p.rampas.push([r.x, r.z, f[0], f[1]]);
      let ant = null;
      for (let k = 0; k <= n; k++) {
        const x = r.x + dx * k / n, z = r.z + dz * k / n, q = I.projetar(r.e, x, z);
        if (q.d < r.e.w / 2 - .1) { ant = null; continue; }
        const linha = [-1, -.33, .33, 1].map(s => { const X = x - uz * LARGO * s, Z = z + ux * LARGO * s; return [X - p.x, I.height(X, Z) + .045 - p.y0, Z - p.z]; });
        if (ant) for (let i = 0; i < 3; i++) if (!pista((ant[i][0] + linha[i + 1][0]) / 2 + p.x, (ant[i][2] + linha[i + 1][2]) / 2 + p.z)) for (const v of [ant[i], linha[i + 1], linha[i], ant[i], ant[i + 1], linha[i + 1]]) { P.push(...v); N.push(0, 1, 0); const t = .36 + (k * 7 % 5) * .006; C.push(t, t * .98, t * .92); }
        ant = linha;
      }
    }
    if (!P.length) return;
    const g = new T.BufferGeometry(); for (const [n, v] of [["position", P], ["normal", N], ["color", C]]) g.setAttribute(n, new T.BufferAttribute(new Float32Array(v), 3));
    matRampa ??= new T.StandardMaterial({ vertexColors: true, roughness: .9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    const m = new T.Mesh(g, matRampa); m.receiveShadow = true; m.rotation.y = p.ang; p.grupo.add(m); m.updateMatrixWorld(true);
  }
  /** Laje ou rampa de posto neste ponto: o capim não nasce ali. */
  function calcado(x, z) {
    for (const p of postos) {
      if (!p.grupo) continue;
      const a = x - p.x, b = z - p.z;
      if (Math.abs(a) + Math.abs(b) > 70) continue;
      if (Math.abs(a * p.c + b * p.s) < p.hl + p.folga + .3 && Math.abs(b * p.c - a * p.s) < p.hw + p.folga + .3) return true;
      for (const [x0, z0, x1, z1] of p.rampas ?? []) { const u = x1 - x0, v = z1 - z0, f = Math.max(0, Math.min(1, ((x - x0) * u + (z - z0) * v) / (u * u + v * v))); if (Math.hypot(x - x0 - u * f, z - z0 - v * f) < 2.6) return true; }
    }
    return false;
  }
  function soltar(p) {
    for (const h of p.gente) { d.scene.remove(h.root); h.dispose?.(); }
    p.gente = [];
    for (const w of p.vagas) if (w.car) { if (w.car.ai) w.car.ai.posto = null; if (d.traffic.cars.includes(w.car) && w.car.driver === "npc") d.traffic.removeCar(w.car); w.car = null; }
    d.scene.remove(p.grupo); p.grupo.traverse(o => o.geometry?.dispose()); p.tex.dispose(); p.matT.dispose(); p.grupo = null; est.montados--;
  }

  // ---------------------------------------------------------------- movimento: quem chega, quem abastece, quem sai
  const MODELOS = ["garoupa", "garoupa"];
  const vagaLivre = (p, com) => { const l = p.vagas.filter(w => !w.car && w.pista && com(w) && !p.vagas.some(q => q.car && q.fila === w.fila)); return l[Math.random() * l.length | 0]; };
  function nascerNaBomba(p, w) {
    const t = d.traffic, npc = t.cars.filter(c => c.driver === "npc" && !c.boatAI && !c.isMoto && !c.special?.siren && c.t.L < 5.4 && c.t.L > 3), key = npc.length ? npc[Math.random() * npc.length | 0].key : MODELOS[0];
    if (t.cars.some(c => Math.hypot(c.pos.x - w.pos[0], c.pos.z - w.pos[1]) < 5)) return;
    const c = t.addCar(key, w.pos[0], w.pos[1], w.yaw), v = p.via;
    c.pos.y = p.y0 + .05; c.driver = "npc";
    c.ai = { e: v?.e ?? I.near(p.x, p.z)[0], dir: v?.dir ?? 1, s: v ? v.s : 0, off: v?.off ?? 2, path: [{ x: w.pos[0], z: w.pos[1], v: 1 }], cruise: (v?.e.speed ?? 9) * (.85 + Math.random() * .3), stuck: 0, rev: 0, honk: 0, wait: 1, angry: 0, posto: { p, w, fase: 1, ate: performance.now() + 4000 + Math.random() * 22000 } };
    c.sync?.(); w.car = c;
  }
  function chamar(p, w) {
    const r = w.ent, cam = [];
    for (let ds = r.ds - 77; ds < r.ds - 4; ds += 7) { const q = adiante(p.via, ds); if (q) { q.v = 9; cam.push(q); } }
    let m = null;
    for (const c of d.traffic.cars) {
      if (c.driver !== "npc" || !c.ai || c.ai.posto || c.boatAI || c.isMoto || c.t.L > 5.6 || Math.hypot(c.pos.x - r.x, c.pos.z - r.z) > 95) continue;
      // está na faixa que leva à entrada, andando para lá?
      for (let k = cam.length - 2; k >= 0; k--) {
        const a = cam[k], b = cam[k + 1], dx = b.x - a.x, dz = b.z - a.z;
        if (Math.hypot(c.pos.x - a.x, c.pos.z - a.z) > 4.6 || dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw) < 4) continue;
        if (!m || k > m.k) m = { c, k };
        break;
      }
    }
    if (!m) {                                                     // ninguém na rua: vem um de longe, fora da vista
      const t = d.traffic, k = cam.findIndex(q => Math.hypot(q.x - d.player.pos.x, q.z - d.player.pos.z) > 45 && !t.visible(q.x, I.height(q.x, q.z), q.z) && !t.cars.some(c => Math.hypot(c.pos.x - q.x, c.pos.z - q.z) < 12));
      if (k < 0 || k > cam.length - 2) return;
      const npc = t.cars.filter(c => c.driver === "npc" && !c.boatAI && !c.isMoto && !c.special?.siren && c.t.L < 5.4 && c.t.L > 3), a = cam[k], b = cam[k + 1], c = t.addCar(npc.length ? npc[Math.random() * npc.length | 0].key : "garoupa", a.x, a.z, Math.atan2(b.x - a.x, b.z - a.z));
      c.pos.y = I.height(a.x, a.z) + .05; c.driver = "npc"; c.ai = { e: a.e, dir: a.dir, s: a.s, off: a.off, path: [], cruise: (a.e.speed ?? 9) * (.85 + Math.random() * .3), stuck: 0, rev: 0, honk: 0, wait: 0, angry: 0 };
      c.vx = Math.sin(c.yaw) * 6; c.vz = Math.cos(c.yaw) * 6; c.sync?.();
      m = { c, k };
    }
    const ai = m.c.ai;
    cam.splice(0, m.k + 1);
    cam.push({ x: r.x, z: r.z, v: 6 }, { x: w.ini[0], z: w.ini[1], v: 4 }, { x: w.pos[0], z: w.pos[1], v: 2.5 });
    ai.path = cam; ai.posto = { p, w, fase: 0, ate: performance.now() + 45000 };
    w.car = m.c; est.chegaram++;
  }
  function sair(c) {
    const { w } = c.ai.posto, ai = c.ai;
    if (!w.sai) { if (!d.traffic.visible(c.pos.x, c.pos.y, c.pos.z) || Math.hypot(c.pos.x - d.player.pos.x, c.pos.z - d.player.pos.z) > 90) { d.traffic.removeCar(c); w.car = null; } else ai.wait = 2; return; }
    if (d.traffic.cars.some(q => q !== c && Math.hypot(q.pos.x - w.sai.x, q.pos.z - w.sai.z) < 9 && !q.ai?.posto && q.speed > 1)) { ai.wait = .8; return; }  // espera a vez de entrar na rua
    ai.wait = 0; ai.stuck = 0; ai.e = w.sai.e; ai.dir = w.sai.dir; ai.off = w.sai.off; ai.s = w.sai.s + 7;
    ai.path = [{ x: w.fim[0], z: w.fim[1], v: 4 }, { x: w.sai.x, z: w.sai.z, v: 7 }];
    ai.posto.fase = 2; ai.posto.ate = performance.now() + 14000; est.abastecidos++;
  }
  /** Um passo do carro que está no posto; devolve false quando ele volta a ser trânsito comum. */
  function guiar(c) {
    const h = c.ai.posto, { w } = h, agora = performance.now();
    if (h.fase === 0) {
      const f = Math.hypot(c.pos.x - w.pos[0], c.pos.z - w.pos[1]);
      if (f < 1.6 || f < 3.4 && c.speed < .5) { h.fase = 1; h.ate = agora + 11000 + Math.random() * 16000; }
      else if (agora > h.ate) { est.presos++; h.fase = 3; }
    }
    if (h.fase === 1) { c.ai.wait = Math.max(c.ai.wait, .4); c.ai.stuck = 0; if (agora > h.ate) sair(c); }
    if (h.fase === 2 && (agora > h.ate || Math.hypot(c.pos.x - w.sai.x, c.pos.z - w.sai.z) < 5)) h.fase = 3;
    if (h.fase === 3) { w.car = null; c.ai.posto = null; }
  }
  function cuidar(p, dist) {
    const agora = performance.now(), noite = d.hours < 6 || d.hours > 22;
    for (const w of p.vagas) if (w.car && (!d.traffic.cars.includes(w.car) || w.car.driver !== "npc")) w.car = null;
    if (dist > VIVE + 40) return;
    const filas = new Set(p.vagas.map(w => w.fila)).size, usados = p.vagas.filter(w => w.car).length, quer = noite ? 1 : Math.max(1, Math.round(filas * .7));
    if (!p.nasceu) { p.nasceu = true; for (let k = 0; k < Math.ceil(quer * .7); k++) { const w = vagaLivre(p, () => true); if (w) nascerNaBomba(p, w); } p.proximo = agora + 4000; }
    else if (agora > p.proximo && usados < quer) {
      p.proximo = agora + 2500 + Math.random() * 5000;
      const w = p.via && vagaLivre(p, w => w.ent && w.sai);
      if (w) chamar(p, w);
      else { const u = vagaLivre(p, () => true); if (u && dist > 70 && !d.traffic.visible(u.pos[0], p.y0, u.pos[1])) nascerNaBomba(p, u); }
    }
    // frentistas: um por carro parado, no máximo três
    if (dist < 75) {
      if (!p.gente.length && p.vagas.some(w => w.pista)) { const M = MARCA[p.marca], n = Math.min(3, Math.max(1, Math.ceil(filas / 2))); for (let k = 0; k < n; k++) { const H = d.makeActor(81000 + p.k * 7 + k, { prop: true, shirt: num(M[0]), hat: "cap" }); d.scene.add(H.root); H.root.position.set(...lugarDe(p, k)); p.gente.push(H); } }
    } else if (p.gente.length && dist > 100) { for (const h of p.gente) { d.scene.remove(h.root); h.dispose?.(); } p.gente = []; }
  }
  function lugarDe(p, k, w) {
    if (w) { const [x, z] = mundo(p, ...p.loc(w.a - 1.55, w.b + (w.ilha - w.b) * .5)); return [x, p.y0 + .035, z, w.yaw + (w.ilha > w.b ? -1 : 1) * 1.57]; }
    const q = p.ilhas[k % p.ilhas.length], [x, z] = mundo(p, ...p.loc(q[2] - 2.6, q[3] + (k % 2 ? .3 : -.3))); return [x, p.y0 + .035, z, 0];
  }
  let ult = 0;
  function animar(agora) {
    requestAnimationFrame(animar);
    const dt = Math.min(.05, (agora - ult) / 1000); ult = agora;
    if (!d || d.player.pos.x < 1e4) return;
    for (const p of postos) if (p.grupo && p.gente.length) {
      const parados = p.vagas.filter(w => w.car?.ai?.posto?.fase === 1);
      p.gente.forEach((h, k) => {
        const w = parados[k], [x, y, z, yaw] = lugarDe(p, k, w), q = h.root.position, dx = x - q.x, dz = z - q.z, l = Math.hypot(dx, dz);
        if (l > 14) q.set(x, y, z);
        else if (l > .12) { const v = Math.min(l, 1.5 * dt); q.x += dx / l * v; q.z += dz / l * v; q.y = y; h.root.rotation.y = Math.atan2(dx, dz); h.pose(dt, { mode: "walk", speed: 1.5 }); return; }
        if (w) h.root.rotation.y = yaw + Math.PI;
        h.pose(dt, { mode: w && Math.floor(agora / 2600 + k) % 3 === 0 ? "talk" : "idle", speed: 0 });
      });
    }
  }
  function varrer() {
    try {
      const P = d.player.pos;
      if (P.x < 1e4 || d.state === "title") return;
      let fez = false;
      for (const p of postos) {
        const l = Math.hypot(p.x - P.x, p.z - P.z);
        if (p.grupo) { if (l > SOLTA) soltar(p); else cuidar(p, l); continue; }
        if (l > MONTA || fez) continue;
        const t = I.tiles.get(Math.floor((p.x - I.OX) / I.LADO) + "_" + Math.floor(p.z / I.LADO));
        if (!t?.montado || !t.col) continue;
        montar(p); fez = true;
      }
    } catch (e) { if (est.erros++ < 3) console.error("ilha-postos", e); }
  }
  function ligar() {
    d = window.__mtaDebug; I = window.MTAIlha;
    if (!d?.traffic?.extendPath || !d.makeActor || !I || !window.MTAIlhaLugares) { setTimeout(ligar, 250); return; }
    T = { ...d.T3 };
    const t = d.traffic, estende = t.extendPath, dirige = t.driveAI;
    t.extendPath = function (ai) { if (ai.posto && ai.posto.fase < 2) return; estende.call(this, ai); };
    t.driveAI = function (c, ...r) { if (c.ai.posto) guiar(c); if (c.ai) dirige.call(this, c, ...r); };
    // o endereço do mapa vira o posto novo: mesmo nome, sem placa solta nem porta no ar
    for (const p of postos) for (const q of window.MTAIlhaLugares.perto(p.x, p.z, Math.hypot(p.hl, p.hw) + 14)) {
      const a = q.x - p.x, b = q.z - p.z, sob = Math.abs(a * p.c + b * p.s) < p.hl + p.folga + .8 && Math.abs(b * p.c - a * p.s) < p.hw + p.folga + .8;
      if (q.cat === "posto") { q.nome = p.nome; q.noShopping = true; } else if (sob) q.noShopping = true;       // a parede em que ela ficava era a cobertura
    }
    setInterval(varrer, 350); requestAnimationFrame(animar);
  }
  setTimeout(ligar, 300);
  return Object.freeze({ lista: postos, est, calcado });
})();
