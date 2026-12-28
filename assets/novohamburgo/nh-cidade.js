/* Novo Hamburgo GTA — o que Floripa não tem: Trensurb, arroios, postos e praças com pombas.
   Traçados e alturas em dados/marcos.js (scripts/novohamburgo/marcos_nh.py). As partes fixas entram pelo registro de
   nh-marcos.js, ladrilho por ladrilho; os trens e as pombas são atualizados por quadro(), chamado por nh-mundo.js. */
window.MTACidadeNH = (() => {
  "use strict";
  const D = window.MTAIlhaMarcosDados, R = window.MTAIlhaMarcos;
  if (!D || !R) return undefined;
  const { obra, lin, C, LISO, placa, totem } = R.pecas, OX = 20000, LADO = 500, PASSO = 10;
  const registrar = (x, z, erguer, caixas = [], pontos = [], nome = "") => {
    const c = Math.floor(x / LADO) + "_" + Math.floor(z / LADO), q = { nome, x, z, erguer, pontos, caixas };
    R.lista.push(q); (R.porLadrilho.get(c) ?? R.porLadrilho.set(c, []).get(c)).push(q);
  };

  // ---------------------------------------------------------------- eixo do Trensurb
  const E = D.trem.eixo, NE = E.length / 3, MEIA = 4.3, VIA = 2.05;
  const eixo = Array.from({ length: NE }, (_, k) => [E[k * 3], E[k * 3 + 1], E[k * 3 + 2]]);
  const nk = eixo.map((p, k) => { const a = eixo[Math.max(0, k - 1)], b = eixo[Math.min(NE - 1, k + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; });
  const comp = (NE - 1) * PASSO;
  /** Ponto a s metros do começo da linha: x, y, z e o rumo. */
  function noTrilho(s, lado = 0) {
    const f = Math.max(0, Math.min(NE - 1.001, s / PASSO)), k = f | 0, u = f - k, a = eixo[k], b = eixo[k + 1], n = nk[k], m = nk[k + 1];
    return { x: a[0] + (b[0] - a[0]) * u + (n[0] + (m[0] - n[0]) * u) * lado, z: a[1] + (b[1] - a[1]) * u + (n[1] + (m[1] - n[1]) * u) * lado, y: a[2] + (b[2] - a[2]) * u, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) };
  }
  const CONC = lin(0xbdb9ae), CONC2 = lin(0xa39f94), TRILHO = lin(0x6b5d52), AZUL = lin(0x1d4f91);
  const pilares = new Map(D.trem.pilares.map(q => [q[2], q]));
  const ESTACOES = D.trem.estacoes.map(([nome, k]) => ({ nome, s: Math.max(95, Math.min(comp - 95, k * PASSO)) }));
  /** Viga em caixão, guarda-corpos, trilhos e catenária do trecho k → k+1. */
  function trecho(o, k, solo) {
    const a = eixo[k], b = eixo[k + 1], n = nk[k], m = nk[k + 1], P = (q, w, l, h) => [q[0] + w[0] * l, q[2] + h, q[1] + w[1] * l], alto = a[2] - solo(a[0], a[1]) > 2.2;
    const faixa = (l0, h0, l1, h1, fora, cor, cel = [8, 0], u = 3) => o.face([P(a, n, l0, h0), P(b, m, l0, h0), P(b, m, l1, h1), P(a, n, l1, h1)], fora, cor, cel, [[0, 0], [PASSO / u, 0], [PASSO / u, 1], [0, 1]]);
    faixa(-MEIA, 0, MEIA, 0, [0, 1, 0], CONC2, LISO);
    for (const s of [-1, 1]) {
      const f = [n[0] * s, 0, n[1] * s];
      faixa(s * MEIA, alto ? -.9 : -1.6, s * MEIA, 1.05, f, CONC); faixa(s * (MEIA - .22), 0, s * (MEIA - .22), 1.05, f.map(q => -q), CONC); faixa(s * MEIA, 1.05, s * (MEIA - .22), 1.05, [0, 1, 0], CONC, LISO);
      if (alto) { faixa(s * MEIA, -.9, s * 2, -1.3, [0, -1, 0], CONC2, LISO); faixa(s * 2, -1.3, s * 1.6, -2.3, [f[0], -.3, f[2]], CONC2, LISO); }
      for (const t of [-.72, .72]) { faixa(s * VIA + t - .04, .3, s * VIA + t + .04, .3, [0, 1, 0], C.aco, LISO); faixa(s * VIA + t + .04, .12, s * VIA + t + .04, .3, [n[0], 0, n[1]], TRILHO, LISO); faixa(s * VIA + t - .04, .12, s * VIA + t - .04, .3, [-n[0], 0, -n[1]], TRILHO, LISO); }
      faixa(s * VIA - 1.2, .12, s * VIA + 1.2, .12, [0, 1, 0], lin(0x8b857a), [11, 4], 2);
      o.viga(P(a, n, s * VIA, 5.6), P(b, m, s * VIA, 5.6), .05, C.escuro);
    }
    if (alto) faixa(-1.6, -2.3, 1.6, -2.3, [0, -1, 0], CONC2, LISO);
    if (k % 4 === 0) { for (const s of [-1, 1]) o.viga(P(a, n, s * (MEIA - .1), .6), P(a, n, s * (MEIA - .1), 6.6), .18, C.acoE); o.viga(P(a, n, -MEIA + .1, 6.4), P(a, n, MEIA - .1, 6.4), .14, C.acoE); }
    const q = pilares.get(k);
    if (q) {
      const y = solo(q[0], q[1]), ang = Math.atan2(n[1], n[0]), h = a[2] - 2.3 - y;
      if (h > .5) { o.caixa(q[0], y - 1, q[1], 1.9, h + 1 - .9, 1.5, ang, CONC, LISO, 4); o.caixa(q[0], y + h - 1, q[1], 4.4, 1, 1.7, ang, CONC, LISO, 4); }
    }
  }
  /** Estação elevada ou de superfície: plataformas laterais, cobertura metálica curva e letreiro. */
  function estacao(e) {
    return k => {
      const o = obra(k), L = 88;
      for (let s = -L; s < L; s += PASSO) {
        const a = noTrilho(e.s + s), b = noTrilho(e.s + s + PASSO), na = [Math.cos(a.yaw), -Math.sin(a.yaw)], nb = [Math.cos(b.yaw), -Math.sin(b.yaw)], P = (q, w, l, h) => [q.x + w[0] * l, q.y + h, q.z + w[1] * l];
        const faixa = (l0, h0, l1, h1, fora, cor, cel = LISO, u = 3) => o.face([P(a, na, l0, h0), P(b, nb, l0, h0), P(b, nb, l1, h1), P(a, na, l1, h1)], fora, cor, cel, [[0, 0], [PASSO / u, 0], [PASSO / u, 1], [0, 1]]);
        for (const l of [-1, 1]) {
          const f = [na[0] * l, 0, na[1] * l];
          faixa(l * 3.75, 1.15, l * 8.2, 1.15, [0, 1, 0], lin(0xcfcbc0), [9, 7], 2); faixa(l * 3.75, .1, l * 3.75, 1.15, f.map(q => -q), CONC); faixa(l * 3.8, 1.16, l * 4.2, 1.16, [0, 1, 0], lin(0xf2c230));
          faixa(l * 8.2, -1, l * 8.2, 2.2, f, lin(0xe6e6e2), [8, 0]); faixa(l * 8.2, 2.2, l * 8.2, 4.4, f, C.um, [8, 3], 4); faixa(l * 8.05, 1.15, l * 8.05, 4.4, f.map(q => -q), C.um, [8, 3], 4); faixa(l * 8.2, -1, l * 4.2, -1.3, [0, -1, 0], CONC2);
          // cobertura em arco, em três panos por lado, vista por cima e por baixo
          let l0 = 8.9, h0 = 4.5; for (const [l1, h1] of [[6.4, 6], [3.4, 6.9], [0, 7.2]]) { faixa(l * l0, h0, l * l1, h1, [f[0], 2, f[2]], lin(0xdfe5ea), [7, 2], 4); faixa(l * l0, h0 - .12, l * l1, h1 - .12, [-f[0], -2, -f[2]], lin(0xf4f5f3)); l0 = l1; h0 = h1; }
          o.viga(P(a, na, l * 7.9, 1.1), P(a, na, l * 7.9, 5), .26, AZUL); o.viga(P(a, na, l * 7.9, 4.9), P(a, na, l * .2, 7), .18, AZUL);
          if (s % 40 === 0) { const q = P(a, na, l * 6.4, 1.15); o.caixa(q[0], q[1], q[2], .5, .45, 2.4, a.yaw * -1, lin(0x31506f), LISO, 4); }
        }
      }
      for (const s of [-50, 0, 50]) for (const l of [-1, 1]) { const p = noTrilho(e.s + s, l * 8.24), n = [Math.cos(p.yaw) * l, -Math.sin(p.yaw) * l]; placa(k, "ESTAÇÃO " + e.nome.toUpperCase(), p.x, p.y + 1.5, p.z, n, 14, 1.2, "#1d4f91", "#ffffff"); placa(k, e.nome, p.x - n[0] * .3, p.y + 3.4, p.z - n[1] * .3, [-n[0], -n[1]], 6, .8, "#ffffff", "#1d4f91"); }
      // torre da escada, da calçada à plataforma
      for (const l of [-1, 1]) { const p = noTrilho(e.s, l * 11), y = k.solo(p.x, p.z), h = p.y - y + 4.6; if (h > 5.5) { o.caixa(p.x, y - .5, p.z, 5, h, 9, -p.yaw, lin(0xe6e6e2), [8, 0], 4); placa(k, "TREM", p.x + Math.cos(p.yaw) * l * 2.52, y + 4.4, p.z - Math.sin(p.yaw) * l * 2.52, [Math.cos(p.yaw) * l, -Math.sin(p.yaw) * l], 3.4, 1, "#1d4f91", "#ffffff"); } }
      o.malha(k.material);
    };
  }
  { // trilhos por ladrilho e colisão dos pilares e dos guarda-corpos no chão
    const por = new Map();
    for (let k = 0; k < NE - 1; k++) { const c = Math.floor(eixo[k][0] / LADO) + "_" + Math.floor(eixo[k][1] / LADO); (por.get(c) ?? por.set(c, []).get(c)).push(k); }
    for (const ks of por.values()) registrar(eixo[ks[0]][0], eixo[ks[0]][1], k => { const o = obra(k); for (const i of ks) trecho(o, i, k.solo); o.malha(k.material); },
      ks.filter(k => pilares.has(k)).map(k => [eixo[k][0], eixo[k][1], 1, .85, Math.atan2(nk[k][1], nk[k][0]), -5, eixo[k][2] - 1]), [], "Trensurb");
    for (const e of ESTACOES) { const p = noTrilho(e.s); registrar(p.x, p.z, estacao(e), [], [], "Estação " + e.nome); }
  }
  /** Chão do elevado e das plataformas. Chamado uma vez pelo motor. */
  function pisos(OX, addSurface) {
    window.VSTunel?.pisos(OX, addSurface);
    for (let k = 0; k < NE - 1; k += 3) {
      const a = eixo[k], b = eixo[Math.min(NE - 1, k + 3)], hl = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
      addSurface({ name: "ilha:trem", cx: (a[0] + b[0]) / 2 + OX, cz: (a[1] + b[1]) / 2, ang: Math.atan2(b[1] - a[1], b[0] - a[0]), hl: hl + .4, hw: MEIA, h: u => a[2] + (b[2] - a[2]) * (u + 1) / 2 + .12, deck: true });
    }
    for (const e of ESTACOES) for (let s = -88; s < 88; s += 22) for (const l of [-1, 1]) {
      const a = noTrilho(e.s + s, l * 6), b = noTrilho(e.s + s + 22, l * 6);
      addSurface({ name: "ilha:plataforma", cx: (a.x + b.x) / 2 + OX, cz: (a.z + b.z) / 2, ang: Math.atan2(b.z - a.z, b.x - a.x), hl: Math.hypot(b.x - a.x, b.z - a.z) / 2 + .3, hw: 2.25, h: u => a.y + (b.y - a.y) * (u + 1) / 2 + 1.16, deck: true });
    }
  }

  // ---------------------------------------------------------------- trens
  const CARRO = 22.4, NCAR = 4, VMAX = 21, PARADA = 16;
  const trens = [0, 1, 2, 3].map(k => ({ s: 200 + k * comp / 4, v: 0, dir: k & 1 ? 1 : -1, espera: 0, parou: -1, grupo: null }));
  const paradaDe = t => ESTACOES.reduce((m, e, i) => { const d = (e.s - t.s) * t.dir; return d > -1 && i !== t.parou && (!m || d < m.d) ? { d, i } : m; }, null);
  function andar(t, dt) {
    if (t.espera > 0) { t.v = 0; t.espera -= dt; if (t.espera <= 0) { const fim = t.dir > 0 ? ESTACOES[t.parou].s >= ESTACOES[ESTACOES.length - 1].s : ESTACOES[t.parou].s <= ESTACOES[0].s; if (fim) t.dir *= -1; } return; }
    const p = paradaDe(t);
    if (!p) { t.dir *= -1; t.parou = -1; return; }
    const lim = Math.min(VMAX, Math.sqrt(2 * .9 * Math.max(0, p.d)) + .3);
    t.v = Math.min(lim, t.v + .9 * dt);
    t.s += t.v * t.dir * dt;
    if (p.d < .6) { t.s = ESTACOES[p.i].s; t.parou = p.i; t.espera = PARADA; }
  }
  let geoCarro = null, matTrem = null;
  /** Um carro do trem: caixa de aço escovado com janelas em fita, portas e faixa azul. */
  function carro(T) {
    if (geoCarro) return new T.Mesh(geoCarro, matTrem);
    const P = [], N = [], K = [], I = [], w = 1.45, L = CARRO / 2 - .3, face = (q, n, c) => { const v = P.length / 3; for (const p of q) { P.push(...p); N.push(...n); K.push(...c); } I.push(v, v + 1, v + 2, v, v + 2, v + 3); };
    const ACO = lin(0xc9ced2), VID = lin(0x10181f), FX = lin(0x1d4f91), TETO = lin(0x8d9398), AM = lin(0xf2b705);
    const lado = (s, z0, z1, y0, y1, c, x = w) => face(s > 0 ? [[x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1]] : [[-x, y0, z0], [-x, y0, z1], [-x, y1, z1], [-x, y1, z0]], [s, 0, 0], c);
    for (const s of [-1, 1]) {
      lado(s, -L, L, .55, 3.7, ACO); lado(s, -L, L, 1.05, 1.4, FX, w + .012); lado(s, -L + .5, L - .5, 1.95, 2.95, VID, w + .012);
      for (let i = 0; i < 4; i++) { const z = -L + 2.9 + i * (2 * L - 5.8) / 3; lado(s, z - .75, z + .75, .6, 3.15, lin(0xb4babf), w + .024); for (const e of [-.37, .37]) lado(s, z + e - .27, z + e + .27, 1.7, 2.9, VID, w + .034); }
      face(s > 0 ? [[-w, .55, L], [w, .55, L], [w, 3.7, L], [-w, 3.7, L]] : [[w, .55, -L], [-w, .55, -L], [-w, 3.7, -L], [w, 3.7, -L]], [0, 0, s], FX);
      const z = s * (L + .014); face(s > 0 ? [[-1.2, 1.9, z], [1.2, 1.9, z], [1.2, 3.1, z], [-1.2, 3.1, z]] : [[1.2, 1.9, z], [-1.2, 1.9, z], [-1.2, 3.1, z], [1.2, 3.1, z]], [0, 0, s], VID);
      for (const e of [-1, 1]) face(s > 0 ? [[e * 1.05 - .17, .9, z], [e * 1.05 + .17, .9, z], [e * 1.05 + .17, 1.15, z], [e * 1.05 - .17, 1.15, z]] : [[e * 1.05 + .17, .9, z], [e * 1.05 - .17, .9, z], [e * 1.05 - .17, 1.15, z], [e * 1.05 + .17, 1.15, z]], [0, 0, s], AM);
      face(s > 0 ? [[w, 3.7, L], [w, 3.7, -L], [.8, 4, -L], [.8, 4, L]] : [[-w, 3.7, -L], [-w, 3.7, L], [-.8, 4, L], [-.8, 4, -L]], [s * .4, .9, 0], TETO);
      lado(s, -L + 1.6, -L + 4.2, 0, .55, lin(0x22262a), 1.1); lado(s, L - 4.2, L - 1.6, 0, .55, lin(0x22262a), 1.1);
    }
    face([[-.8, 4, L], [.8, 4, L], [.8, 4, -L], [-.8, 4, -L]], [0, 1, 0], TETO);
    geoCarro = new T.BufferGeometry();
    for (const [n, a] of [["position", P], ["normal", N], ["color", K]]) geoCarro.setAttribute(n, new T.BufferAttribute(new Float32Array(a), 3));
    geoCarro.setIndex(I); geoCarro.computeBoundingSphere();
    matTrem = new T.StandardMaterial({ vertexColors: true, roughness: .42, metalness: .25 });
    return new T.Mesh(geoCarro, matTrem);
  }
  const DIST = 1100;
  function desenharTrem(t, dbg) {
    const p = dbg.player.pos, c = noTrilho(t.s), longe = Math.hypot(c.x + OX - p.x, c.z - p.z) > DIST;
    if (!t.grupo) {
      if (longe) return;
      const T = dbg.T3; t.grupo = new T.Group(); t.grupo.name = "trem";
      for (let k = 0; k < NCAR; k++) { const m = carro(T); m.castShadow = true; m.receiveShadow = true; t.grupo.add(m); }
      dbg.scene.add(t.grupo);
    }
    t.grupo.visible = !longe;
    if (longe) return;
    t.lado = t.dir > 0 ? VIA : -VIA;
    if (t.mao === undefined) t.mao = t.lado;
    t.mao += Math.max(-.02, Math.min(.02, t.lado - t.mao));
    t.grupo.children.forEach((m, k) => {
      const s = t.s + (k - (NCAR - 1) / 2) * CARRO, a = noTrilho(s - 7, t.mao), b = noTrilho(s + 7, t.mao);
      m.position.set((a.x + b.x) / 2 + OX, (a.y + b.y) / 2 + .3, (a.z + b.z) / 2);
      m.rotation.set(0, Math.atan2(b.x - a.x, b.z - a.z), 0);
    });
  }
  // viagem de trem: o jogador vai dentro do segundo carro, com a câmera solta
  let viagem = null;
  function embarcar(t) { viagem = { t, y: 0 }; window.__mtaDebug.hud()?.msg("Você está no <b>Trensurb</b>. Na próxima parada, aperte <b>E</b> para descer.", 4); }
  function descer() {
    const dbg = window.__mtaDebug, t = viagem.t, e = ESTACOES[t.parou], p = noTrilho(e.s, (t.mao > 0 ? 1 : -1) * 6);
    viagem = null;
    dbg.teleport(p.x + OX, p.z, p.yaw); dbg.player.pos.y = p.y + 1.2;
    dbg.hud()?.msg(`Estação <b>${e.nome}</b>`, 3);
  }
  function levar(dbg) {
    const p = noTrilho(viagem.t.s - CARRO / 2, viagem.t.mao), j = dbg.player;
    if (j.mode !== "foot") { viagem = null; return; }
    j.pos.set(p.x + OX, p.y + 1.4, p.z);
    j.vel?.set?.(0, 0, 0); j.onGround = true;
  }

  // ---------------------------------------------------------------- arroios: lâmina d'água turva no fundo da calha
  let matAgua = null;
  const aguaDe = T => matAgua ??= new T.StandardMaterial({ color: 0x5b5a44, roughness: .16, metalness: .05 });
  { const por = new Map(); // cada vértice: margem esquerda, margem direita e nível
    for (const [, c] of D.arroios) for (let k = 0; k < c.length / 5 - 1; k++) { const ch = Math.floor(c[k * 5] / LADO) + "_" + Math.floor(c[k * 5 + 1] / LADO); (por.get(ch) ?? por.set(ch, []).get(ch)).push([c, k]); }
    for (const l of por.values()) registrar(l[0][0][l[0][1] * 5], l[0][0][l[0][1] * 5 + 1], q => {
      const P = [], N = [], I = [];
      for (const [c, k] of l) { const v = P.length / 3; for (const i of [k * 5, k * 5 + 5]) { P.push(c[i + 2] - q.ox, c[i + 4], c[i + 3] - q.oz, c[i] - q.ox, c[i + 4], c[i + 1] - q.oz); N.push(0, 1, 0, 0, 1, 0); } I.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
      const g = new q.T.BufferGeometry(); g.setAttribute("position", new q.T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute("normal", new q.T.BufferAttribute(new Float32Array(N), 3)); g.setIndex(I); g.computeBoundingSphere();
      const m = new q.T.Mesh(g, aguaDe(q.T)); m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = "arroio"; q.grupo.add(m);
    }, [], [], "arroio"); }

  // ---------------------------------------------------------------- postos de combustível
  const BANDEIRAS = [[/ipiranga/i, 0x14509b, "#14509b", "#ffd400"], [/shell/i, 0xf7c600, "#f7c600", "#c8161d"], [/petrobr|\bbr\b/i, 0x0a7a3b, "#0a7a3b", "#ffd400"], [/\bale\b/i, 0xd8232a, "#d8232a", "#ffffff"], [/\bsim\b/i, 0xe4002b, "#e4002b", "#ffffff"], [/buffon/i, 0x123d7a, "#123d7a", "#ffffff"]];
  for (const [nome, x, z, ang] of D.postos) {
    const b = BANDEIRAS.find(q => q[0].test(nome)) ?? [0, 0x2f6b8a, "#2f6b8a", "#ffffff"], c = Math.cos(ang), s = Math.sin(ang), R2 = (u, v) => [x + c * u - s * v, z + s * u + c * v];
    const bombas = [-4.4, 4.4].flatMap(u => [-2.2, 2.2].map(v => R2(u, v)));
    registrar(x, z, k => {
      const o = obra(k), y = Math.max(...[[0, 0], [-7, -4], [7, 4], [-7, 4], [7, -4]].map(q => k.solo(...R2(...q)))), cor = lin(b[1]), H = y + 5.1;
      o.caixa(x, y - 1.2, z, 17, 1.24, 11, ang, lin(0x9b9a95), LISO, 4);
      for (const u of [-4.4, 4.4]) { let p = R2(u, 0); o.caixa(p[0], y, p[1], 1.3, .2, 7.4, ang, C.branco, LISO, 4); for (const v of [-3.4, 3.4]) { p = R2(u, v); o.caixa(p[0], y, p[1], .34, 5.2, .34, ang, C.branco, LISO, 4); } }
      for (const p of bombas) { o.caixa(p[0], y + .2, p[1], .62, 1.75, 1, ang, cor, LISO, 4); o.caixa(p[0], y + 1.2, p[1], .66, .5, .7, ang, C.escuro, LISO, 4); }
      o.caixa(x, H, z, 16.4, .85, 10.4, ang, cor, LISO, 4); o.caixa(x, H - .06, z, 16, .08, 10, ang, C.um, [10, 7], 4);
      for (const l of [-1, 1]) { const p = R2(0, l * 5.24); placa(k, nome, p[0], H + .43, p[1], [-s * l, c * l], Math.min(12, 2 + nome.length * .55), .72, b[2], b[3]); }
      const t = R2(9.6, 6.2); totem(k, o, t[0], t[1], [c, s], 7, 2.2, 2.4, nome.split(" ").slice(0, 2).join("\n"), b[2], b[3], C.branco);
      o.malha(k.material);
    }, bombas.map(p => [p[0], p[1], .4, .6, ang, -5, 400]), [], nome);
  }

  // ---------------------------------------------------------------- totens de entrada das universidades e dos estádios
  for (const [nome, x, z, a, fundo] of [["UNIVERSIDADE\nFEEVALE\nCampus II", 1389, -2207, -1.45, "#123f73"], ["UNIVERSIDADE\nFEEVALE\nCampus I", 2041, -831, .82, "#123f73"], ["UNISINOS", -2010, 11985, 0, "#8c1d2c"], ["ESTÁDIO\nDO VALE", -850, 4444, 0, "#22428a"], ["ESTÁDIO\nCRISTO REI", -1985, 10698, 0, "#0f3f8a"]])
    registrar(x, z, k => { const o = obra(k); totem(k, o, x, z, [Math.sin(a) || 0, Math.cos(a)], 5.4, 2.8, 3, nome, fundo, "#ffffff", C.branco); o.malha(k.material); }, [[x, z, .6, .6, 0, -5, 400]], [], "");

  // ---------------------------------------------------------------- praças: coreto, bancos e pombas
  // "Praça das Pombas" é nome popular que o mapa não traz: as pombas ficam nas três praças antigas do Centro
  const COM_POMBAS = [["Praça do Imigrante", 417, -53], ["Praça Vinte de Setembro", 587, -377], ["Calçadão Osvaldo Cruz", 546, -36], ["Praça da Matriz", 2117, -1068], ["Parcão", 2353, 273], ["Praça do Imigrante de São Leopoldo", -1288, 8217], ["Largo Irmãos Vetter", 7352, -836], ["Praça Emancipação de Ivoti", -2589, -10317]];
  function coreto(x, z) {
    return k => {
      const o = obra(k), y = k.solo(x, z), n = 8, r = 3.6, p = (a, R, h) => [x + Math.cos(a) * R, y + h, z + Math.sin(a) * R], VERDE = lin(0x2f5d4a);
      for (let i = 0; i < n; i++) {
        const a = i / n * 2 * Math.PI, b = a + 2 * Math.PI / n, m = [Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2)];
        o.face([p(a, r, -.6), p(b, r, -.6), p(b, r, 1), p(a, r, 1)], m, C.pedra, [11, 4], [[0, 0], [1, 0], [1, .6], [0, .6]]); o.face([p(a, r, 1), p(b, r, 1), [x, y + 1, z]], [0, 1, 0], lin(0xc9b99c), LISO, [[0, 0], [1, 0], [.5, 1]]);
        o.viga(p(a, r - .2, 1), p(a, r - .2, 4.2), .16, C.branco); if (i) { o.viga(p(a, r - .2, 1.95), p(b, r - .2, 1.95), .1, C.branco); for (let q = 1; q < 5; q++) o.viga([0, 1, 2].map(c => p(a, r - .2, 1)[c] * (1 - q / 5) + p(b, r - .2, 1)[c] * q / 5), [0, 1, 2].map(c => p(a, r - .2, 1.95)[c] * (1 - q / 5) + p(b, r - .2, 1.95)[c] * q / 5), .05, C.branco); }
        o.face([p(a, r + .5, 4.1), p(b, r + .5, 4.1), p(b, .3, 6.1), p(a, .3, 6.1)], [m[0], 1.4, m[2]], VERDE, [7, 2], [[0, 0], [1, 0], [.6, 1], [.4, 1]]); o.face([p(a, r + .5, 4.08), p(b, r + .5, 4.08), [x, y + 4.3, z]], [0, -1, 0], C.branco, LISO, [[0, 0], [1, 0], [.5, 1]]);
      }
      for (let i = 0; i < 4; i++) o.caixa(x + r + .3 + i * .32, y - .5, z, .34, 1.3 - i * .25, 2, 0, C.pedra, LISO, 4);
      o.malha(k.material);
    };
  }
  // ---- mobiliário das praças (clareiras já escolhidas por marcos_nh.py): placa com o nome, largo com bancos e luminárias, brinquedos e academia ao ar livre
  const dentroDe = (p, n, x, z) => { let d = false; for (let i = 0, j = n - 1; i < n; j = i++) { const a = p[i * 2], b = p[i * 2 + 1], c = p[j * 2], e = p[j * 2 + 1]; if (b > z !== e > z && x < (c - a) * (z - b) / (e - b) + a) d = !d; } return d; };
  const P_VERM = lin(0xc8342c), P_AMAR = lin(0xf0b429), P_AZUL = lin(0x2368a8), P_VERD = lin(0x2f8f4e), P_MADEIRA = lin(0x8a5f3a), P_FERRO = lin(0x33383c), P_AREIA = lin(0xd9c28f), P_SAIBRO = lin(0xc4a67c);
  function disco(o, k, x, z, r, cor) { const y = k.solo(x, z); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832, b = (i + 1) / 14 * 6.2832, p = t => { const u = x + Math.cos(t) * r, v = z + Math.sin(t) * r; return [u, k.solo(u, v) + .05, v]; }; o.face([p(a), p(b), [x, y + .06, z], [x, y + .06, z]], [0, 1, 0], cor, LISO); } }
  function banco(o, k, x, z, a) { const c = Math.cos(a), s = Math.sin(a), y = k.solo(x, z); for (const u of [-.7, .7]) o.caixa(x + c * u, y - .2, z + s * u, .1, .62, .45, a, P_FERRO, LISO, 4); o.caixa(x, y + .42, z, 1.8, .07, .48, a, P_MADEIRA, LISO, 4); o.caixa(x - s * .24, y + .58, z + c * .24, 1.8, .4, .06, a, P_MADEIRA, LISO, 4); }
  function luminaria(o, k, x, z) { const y = k.solo(x, z); o.viga([x, y - .3, z], [x, y + 3.6, z], .1, P_FERRO); o.caixa(x, y + 3.6, z, .5, .1, .5, 0, P_FERRO, LISO, 4); o.caixa(x, y + 3.7, z, .36, .36, .36, .78, lin(0xfff1c9), LISO, 4); }
  function brinquedos(o, k, x, z) {
    const y = k.solo(x, z); disco(o, k, x, z, 5.6, P_AREIA);
    // balanço
    for (const e of [-2, 2]) for (const s of [-.8, .8]) o.viga([x + e, y - .2, z - 3 + s], [x + e, y + 2.4, z - 3], .09, P_AZUL); o.viga([x - 2, y + 2.4, z - 3], [x + 2, y + 2.4, z - 3], .1, P_AZUL);
    for (const e of [-.9, .9]) { for (const s of [-.22, .22]) o.viga([x + e + s, y + 2.4, z - 3], [x + e + s, y + .55, z - 3], .025, P_FERRO); o.caixa(x + e, y + .5, z - 3, .56, .05, .24, 0, P_VERM, LISO, 4); }
    // escorregador com casinha
    for (const u of [-.6, .6]) for (const v of [-.6, .6]) o.viga([x - 2.4 + u, y - .2, z + 1.6 + v], [x - 2.4 + u, y + 2.7, z + 1.6 + v], .1, P_AMAR);
    o.caixa(x - 2.4, y + 1.4, z + 1.6, 1.4, .1, 1.4, 0, P_MADEIRA, LISO, 4); for (const l of [-1, 1]) o.face([[x - 3.3, y + 2.6, z + 1.6 + l * .9], [x - 1.5, y + 2.6, z + 1.6 + l * .9], [x - 1.5, y + 3.4, z + 1.6], [x - 3.3, y + 3.4, z + 1.6]], [0, .7, l * .7], P_VERM, LISO);
    o.face([[x - 1.8, y + 1.5, z + 1.2], [x - 1.8, y + 1.5, z + 2], [x + .9, y + .3, z + 2], [x + .9, y + .3, z + 1.2]], [.4, .9, 0], P_AMAR, LISO); for (const v of [1.2, 2]) o.viga([x - 1.8, y + 1.65, z + v], [x + .9, y + .45, z + v], .12, P_VERM);
    for (let i = 0; i < 5; i++) o.caixa(x - 3.2, y + .2 + i * .27, z + 1.6, .1, .06, .9, 0, P_FERRO, LISO, 4);
    // gangorra
    o.caixa(x + 2.8, y, z + .6, .3, .5, .3, 0, P_VERD, LISO, 4); o.viga([x + 2.8, y + .3, z - 1], [x + 2.8, y + .8, z + 2.2], .18, P_VERM);
  }
  function aoArLivre(o, k, x, z) {
    const y = k.solo(x, z); disco(o, k, x, z, 4.6, P_SAIBRO);
    for (let i = 0; i < 5; i++) { const a = i * 1.2566, u = x + Math.cos(a) * 2.7, v = z + Math.sin(a) * 2.7, cor = i % 2 ? P_AMAR : P_VERD; o.viga([u, y - .2, v], [u, y + 1.9, v], .13, cor); o.viga([u - .55, y + 1.55, v], [u + .55, y + 1.55, v], .07, cor); for (const e of [-.45, .45]) { o.viga([u + e, y + 1.55, v], [u + e * 1.3, y + .45, v + .5], .06, P_FERRO); o.caixa(u + e * 1.3, y + .36, v + .5, .3, .06, .42, 0, P_FERRO, LISO, 4); } }
  }
  function praca(q, L) {
    const m = q[4], n = m.n[0], P = m.p, [cx, cz, folga] = L[0], imig = Math.hypot(cx - 417, cz + 53) < 60 && /Imigrante/.test(q[0]);
    return k => {
      const o = obra(k);
      if (!imig) { const r = Math.min(7, folga - 1.5); disco(o, k, cx, cz, r, P_SAIBRO); for (let i = 0; i < 6; i++) { const a = i * 1.0472 + .4; banco(o, k, cx + Math.cos(a) * (r - .9), cz + Math.sin(a) * (r - .9), a - Math.PI / 2); } for (let i = 0; i < 3; i++) { const a = i * 2.0944; luminaria(o, k, cx + Math.cos(a) * r, cz + Math.sin(a) * r); } }
      if (L[1] && L[1][2] > 6.5) brinquedos(o, k, L[1][0], L[1][1]);
      if (L[2] && L[2][2] > 5.5) aoArLivre(o, k, L[2][0], L[2][1]);
      if (L[3]) for (const e of [-1.6, 1.6]) { banco(o, k, L[3][0], L[3][1] + e, e > 0 ? 0 : Math.PI); luminaria(o, k, L[3][0] + 2, L[3][1] + e); }
      // placa: no meio do lado mais longo, 2 m para dentro
      let b = 0, bl = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, l = Math.hypot(P[j * 2] - P[i * 2], P[j * 2 + 1] - P[i * 2 + 1]); if (l > bl) { bl = l; b = i; } }
      const j = (b + 1) % n, tx = (P[j * 2] - P[b * 2]) / bl, tz = (P[j * 2 + 1] - P[b * 2 + 1]) / bl, mx = (P[j * 2] + P[b * 2]) / 2, mz = (P[j * 2 + 1] + P[b * 2 + 1]) / 2; let nx = -tz, nz = tx; if (dentroDe(P, n, mx + nx * 2, mz + nz * 2)) { nx = -nx; nz = -nz; }
      const x = mx - nx * 2, z = mz - nz * 2, y = k.solo(x, z), nome = q[0].replace(/Parque Municipal Henrique Luis Roessler \(Parcão\)/, "Parcão"), w = Math.min(5, 1.4 + nome.length * .14), g = Math.atan2(tz, tx);
      o.caixa(x, y - .4, z, w + .5, 1.9, .34, g, C.pedra, [11, 4], 3); placa(k, nome, x + nx * .19, y + .95, z + nz * .19, [nx, nz], w, .8, "#1f5b3a", "#ffffff");
      o.malha(k.material);
    };
  }
  for (const q of D.pracas) { const L = q[5] ?? []; if (L.length && q[4]) registrar(L[0][0], L[0][1], praca(q, L), [], [], q[0]); }
  registrar(417, -53, coreto(417, -53), [[417, -53, 2.6, 2.6, 0, -5, 400]], [], "Coreto");
  let geoPomba = null, matPomba = null, Inst = null;
  const bandos = COM_POMBAS.map(([nome, x, z], b) => ({ nome, x: x + OX, z, malha: null, voo: 0, aves: Array.from({ length: 34 }, (_, i) => { const a = i * 2.399 + b, r = 2.5 + (i * 37 % 100) / 100 * 9; return { x: Math.cos(a) * r + 6, z: Math.sin(a) * r + 6, yaw: a * 3, fase: i * 1.7, alt: 4 + i % 7, raio: 8 + i % 9 }; }) }));
  function pomba(T) {
    const P = [], N = [], K = [], I = [], bola = (cx, cy, cz, rx, ry, rz, c) => { const g = new T.Sphere(1, 7, 5), p = g.attributes.position, v = P.length / 3; for (let k = 0; k < p.count; k++) { P.push(cx + p.getX(k) * rx, cy + p.getY(k) * ry, cz + p.getZ(k) * rz); N.push(p.getX(k), p.getY(k), p.getZ(k)); K.push(...c); } for (const q of g.index.array) I.push(q + v); g.dispose(); };
    bola(0, .13, 0, .075, .075, .15, lin(0x7d838d)); bola(0, .22, .12, .045, .06, .045, lin(0x4a5a5c)); bola(0, .28, .15, .036, .036, .042, lin(0x5f6670)); bola(0, .12, -.18, .04, .018, .1, lin(0x3a3e45)); bola(0, .27, .2, .01, .01, .025, lin(0x2a2422));
    for (const s of [-1, 1]) { bola(s * .07, .14, -.03, .02, .05, .13, lin(0x9aa0a8)); bola(s * .03, .03, .01, .008, .04, .008, lin(0xb4523c)); }
    geoPomba = new T.BufferGeometry(); for (const [n, a] of [["position", P], ["normal", N], ["color", K]]) geoPomba.setAttribute(n, new T.BufferAttribute(new Float32Array(a), 3)); geoPomba.setIndex(I); geoPomba.computeBoundingSphere();
    matPomba = new T.StandardMaterial({ vertexColors: true, roughness: .8 });
  }
  function pombas(dbg, dt, t) {
    const I = window.MTAIlha, p = dbg.player.pos;
    for (const b of bandos) {
      const d = Math.hypot(p.x - b.x, p.z - b.z);
      if (d > 130) { if (b.malha) b.malha.visible = false; continue; }
      if (!Inst) dbg.scene.traverse(o => { if (!Inst && o.isInstancedMesh) Inst = o.constructor; });
      if (!Inst) return;
      if (!geoPomba) pomba(dbg.T3);
      if (!b.malha) { b.malha = new Inst(geoPomba, matPomba, b.aves.length); b.malha.frustumCulled = false; b.malha.name = "pombas"; dbg.scene.add(b.malha); for (const a of b.aves) a.y = I.height(b.x + a.x, b.z + a.z); }
      b.malha.visible = true;
      // quem chega correndo ou de carro levanta o bando
      const perto = Math.hypot(p.x - b.x - 6, p.z - b.z - 6) < 9 && (dbg.player.mode === "car" || Math.hypot(dbg.player.vel?.x ?? 0, dbg.player.vel?.z ?? 0) > 4);
      b.voo = perto ? 1.6 : Math.max(0, b.voo - dt * .16);
      const v = Math.min(1, b.voo), e = b.malha.instanceMatrix.array;
      b.aves.forEach((a, k) => {
        const g = t * .9 + a.fase, anda = Math.sin(t * .3 + a.fase) * .8, x = a.x * (1 - v) + (Math.cos(g) * a.raio + 6) * v + anda * (1 - v), z = a.z * (1 - v) + (Math.sin(g) * a.raio + 6) * v, y = a.y + v * (a.alt + Math.sin(g * 2) * .7), yaw = v > .2 ? -g : a.yaw + Math.sin(t * .4 + a.fase) * .9, bate = v > .1 ? 1 + Math.abs(Math.sin(t * 16 + a.fase)) * 2.4 : 1, c = Math.cos(yaw) * 1.15, s = Math.sin(yaw) * 1.15;
        e.set([c * bate, 0, -s * bate, 0, 0, 1.15, 0, 0, s, 0, c, 0, b.x + x, y - (v < .1 && Math.sin(t * 3 + a.fase * 5) > .7 ? .03 : 0), b.z + z, 1], k * 16);
      });
      b.malha.instanceMatrix.needsUpdate = true;
    }
  }

  // ---------------------------------------------------------------- painéis verdes da BR-116 e da RS-239, com os destinos reais
  for (const [linhas, x, z, ang, larg] of D.paineis ?? []) {
    const c = Math.cos(ang), s = Math.sin(ang), h = Math.max(larg / 2, 3.5) + 1.2, L = l => [x - s * h * l, z + c * h * l], w = Math.min(h * 2 - .8, Math.max(4.4, Math.max(...linhas.map(t => t.length)) * .4 + 1)), alt = .5 + linhas.length * .82;
    registrar(x, z, k => {
      const o = obra(k), y = k.solo(x, z);
      for (const l of [-1, 1]) { const p = L(l); o.viga([p[0], k.solo(p[0], p[1]) - 1, p[1]], [p[0], y + 7.6, p[1]], .3, C.cinza); }
      const p = L(-1), q = L(1); for (const e of [6.9, 7.6]) o.viga([p[0], y + e, p[1]], [q[0], y + e, q[1]], .18, C.cinza);
      o.caixa(x, y + 5.6, z, w + .2, alt + .2, .12, ang + Math.PI / 2, lin(0xdfe5e2), LISO, 4);
      placa(k, linhas.join("\n"), x - c * .09, y + 5.7 + alt / 2, z - s * .09, [-c, -s], w, alt, "#0c6b3c", "#ffffff");
      o.malha(k.material);
    }, [-1, 1].map(l => [...L(l), .25, .25, 0, -5, 400]), [], "");
  }

  // ---------------------------------------------------------------- onde árvore não nasce: leito do arroio, viaduto do trem, postos, largos das praças e a Havan
  const LIMPO = new Set(), CEL = 3, limpar = (x, z, r) => { for (let i = Math.floor((x - r) / CEL); i <= Math.floor((x + r) / CEL); i++) for (let j = Math.floor((z - r) / CEL); j <= Math.floor((z + r) / CEL); j++) LIMPO.add(i * 100003 + j); };
  for (const [, c] of D.arroios) for (let k = 0; k < c.length; k += 5) limpar((c[k] + c[k + 2]) / 2, (c[k + 1] + c[k + 3]) / 2, Math.hypot(c[k] - c[k + 2], c[k + 1] - c[k + 3]) / 2);
  for (let s = ESTACOES[0].s; s < ESTACOES[ESTACOES.length - 1].s; s += 5) { const p = noTrilho(s); limpar(p.x, p.z, 5); }
  for (const [, x, z] of D.postos) limpar(x, z, 10);
  for (const q of D.pracas) for (const [x, z] of q[5] ?? []) limpar(x, z, 5);
  { const h = D.obras.havan; if (h) for (let u = -h.w / 2 - 16; u <= h.w / 2 + 16; u += 4) for (let v = -h.d / 2; v <= h.d / 2 + 20; v += 4) limpar(h.c[0] - h.n[1] * u + h.n[0] * v, h.c[1] + h.n[0] * u + h.n[1] * v, 2); }
  const semArvore = (x, z) => window.VSOnibus?.limpo(x, z) || (R.limpos ?? []).some(q => (x - q[0]) ** 2 + (z - q[1]) ** 2 < q[2] ** 2) || LIMPO.has(Math.floor(x / CEL) * 100003 + Math.floor(z / CEL));

  // ---------------------------------------------------------------- horizonte: morros em volta do Vale, com a serra ao norte; no litoral, planície e mar aberto a leste
  const REGS = window.MTAIlhaDados.regioes, UNI = { x0: Math.min(...REGS.map(r => r.x0)), z0: Math.min(...REGS.map(r => r.z0)), x1: Math.max(...REGS.map(r => r.x1)), z1: Math.max(...REGS.map(r => r.z1)) };
  const CELH = 250, FORA = 7000, HX = (UNI.x1 - UNI.x0 + 2 * FORA) / CELH + 1, HZ = (UNI.z1 - UNI.z0 + 2 * FORA) / CELH + 1, X0 = UNI.x0 - FORA, Z0 = UNI.z0 - FORA;
  const HOR = new Float32Array(HX * HZ);
  { const ruido = (x, z) => Math.sin(x * .0011 + 1.3) * Math.cos(z * .0013 - .4) + .5 * Math.sin(x * .0027 + z * .0019) + .28 * Math.sin(x * .0061 - z * .0053), lim = v => Math.max(0, Math.min(1, v));
    const borda = REGS.map(REG => { const [gx, , gp, gh] = REG.grosso; return (x, z) => { const cx = Math.max(REG.x0, Math.min(REG.x1, x)), cz = Math.max(REG.z0, Math.min(REG.z1, z)); return [Math.hypot(x - cx, z - cz), gh[Math.round((cz - REG.z0) / gp) * gx + Math.round((cx - REG.x0) / gp)] / 5]; }; });
    const VALE = REGS[0];
    for (let j = 0; j < HZ; j++) for (let i = 0; i < HX; i++) {
      const x = X0 + i * CELH, z = Z0 + j * CELH, q = borda.map(f => f(x, z)), k = q.length > 1 && q[1][0] < q[0][0] ? 1 : 0, [d, e] = q[k], f = 1 - Math.exp(-d / 1100);
      const serra = lim((VALE.z0 + 6000 - z) / 9000), leste = lim((x - VALE.x1 + 2000) / 8000), vale = 16 + 210 * serra + 60 * leste + ruido(x, z) * (14 + 90 * serra + 26 * leste);
      if (!k) { HOR[j * HX + i] = Math.max(d ? 1.5 : e, e * (1 - f) + vale * f); continue; }
      // litoral: onde a borda já é mar, segue mar; o resto é campo baixo, com o morro da divisa continuando para os lados
      const morro = 70 * lim((z - 14000) / 330) * (1 - lim((z - 14560) / 520));
      HOR[j * HX + i] = e < .2 && z > 15000 ? -9 : Math.max(d ? 1.5 : e, e * (1 - f) + (5 + ruido(x, z) * 2.2 + morro) * f);
    } }
  const dentro = (x, z) => REGS.some(r => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
  /** Altura do lado de fora do mapa, nos mesmos triângulos do desenho. */
  function fora(x, z) {
    const u = Math.max(0, Math.min(HX - 1.001, (x - X0) / CELH)), v = Math.max(0, Math.min(HZ - 1.001, (z - Z0) / CELH)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * HX + i;
    return a + b <= 1 ? HOR[k] + (HOR[k + 1] - HOR[k]) * a + (HOR[k + HX] - HOR[k]) * b : HOR[k + HX + 1] + (HOR[k + HX] - HOR[k + HX + 1]) * (1 - a) + (HOR[k + 1] - HOR[k + HX + 1]) * (1 - b);
  }
  let horizonte = null;
  function montarHorizonte(dbg) {
    const T = dbg.T3, P = new Float32Array(HX * HZ * 3), K = new Float32Array(HX * HZ * 3), I = [];
    for (let k = 0; k < HX * HZ; k++) { const i = k % HX, j = k / HX | 0, h = HOR[k], r = Math.abs(Math.sin(i * 12.9 + j * 78.2) * 43758.5) % 1, m = Math.min(1, h / 260); P.set([X0 + i * CELH + OX, h - .25, Z0 + j * CELH], k * 3); K.set([.13 - .05 * m + r * .05, .20 - .04 * m + r * .05, .06 + r * .02], k * 3); }
    for (let j = 0; j < HZ - 1; j++) for (let i = 0; i < HX - 1; i++) { const x = X0 + (i + .5) * CELH, z = Z0 + (j + .5) * CELH; if (dentro(x, z)) continue; const k = j * HX + i; I.push(k, k + HX, k + 1, k + 1, k + HX, k + HX + 1); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(P, 3)); g.setAttribute("color", new T.BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals();
    horizonte = new T.Mesh(g, new T.StandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }));
    horizonte.name = "horizonte"; horizonte.frustumCulled = false; horizonte.matrixAutoUpdate = false; horizonte.receiveShadow = false; dbg.scene.add(horizonte);
  }

  // ---------------------------------------------------------------- pontos de ação (tecla E), lidos por nh-lugares.js
  function pontos(p) {
    if (viagem) return viagem.t.espera > 0 ? [{ x: p.x, y: p.y, z: p.z, range: 6, rise: 6, label: "Descer · " + ESTACOES[viagem.t.parou].nome, use: descer }] : [];
    const r = [], K = window.MTACidadeKit?.world, I = window.MTAIlha;
    for (const e of ESTACOES) {
      const c = noTrilho(e.s);
      if (Math.hypot(c.x + OX - p.x, c.z - p.z) > 120) continue;
      for (const l of [-1, 1]) {
        const rua = noTrilho(e.s, l * 14.6), cima = noTrilho(e.s, l * 6), yr = I.height(rua.x + OX, rua.z), yaw = cima.yaw + (l > 0 ? Math.PI / 2 : -Math.PI / 2);
        r.push({ x: rua.x + OX, y: yr, z: rua.z, range: 3, rise: 3, label: "Subir à plataforma · " + e.nome, use: () => { window.__mtaDebug.teleport(cima.x + OX, cima.z, cima.yaw); window.__mtaDebug.player.pos.y = cima.y + 1.2; } });
        r.push({ x: cima.x + OX, y: cima.y + 1.16, z: cima.z, range: 2.6, rise: 2, label: "Descer à rua", use: () => window.__mtaDebug.teleport(rua.x + OX, rua.z, yaw) });
      }
      for (const t of trens) if (t.espera > 1 && Math.abs(t.s - e.s) < 2 && Math.abs(p.y - c.y - 1.2) < 2.5) r.unshift({ x: p.x, y: p.y, z: p.z, range: 5, rise: 5, label: "Embarcar no trem · R$ 5", use: () => { const s = K?.save; if (s) { s.money = Math.max(0, s.money - 5); K.saveProfile(); } embarcar(t); } });
    }
    for (const [nome, x, z] of D.postos) if (Math.hypot(x + OX - p.x, z - p.z) < 14) r.push({ x: x + OX, y: I.height(x + OX, z), z, range: 9, rise: 4, label: "Abastecer e revisar · R$ 40", use: () => revisar(nome) });
    return r;
  }
  function revisar(nome) {
    const dbg = window.__mtaDebug, c = dbg.player.car ?? dbg.player.lastCar, w = window.MTACidadeKit?.world;
    if (!c || Math.hypot(c.pos.x - dbg.player.pos.x, c.pos.z - dbg.player.pos.z) > 14) { w?.notify("Traga um veículo até a bomba.", 2.4); return; }
    if (w && w.save.money < 40) { w.notify("Saldo insuficiente.", 2.2); return; }
    if (w) { w.save.money -= 40; w.saveProfile(); }
    if (typeof c.hp === "number") c.hp = c.maxHp ?? Math.max(c.hp, 100);
    if (typeof c.health === "number") c.health = Math.max(c.health, 100);
    c.repair?.();
    w?.notify(`Tanque cheio e revisão feita · ${nome}`, 2.8);
  }

  let ultimo = 0;
  function quadro(dbg) {
    const agora = performance.now() / 1000, dt = Math.min(.1, agora - (ultimo || agora)); ultimo = agora;
    if (dbg.state !== "play" && dbg.state !== "title") return;
    if (!horizonte) montarHorizonte(dbg);
    for (const t of trens) { andar(t, dt); desenharTrem(t, dbg); }
    if (viagem) levar(dbg);
    pombas(dbg, dt, agora);
  }
  return Object.freeze({ pisos, pontos, quadro, fora, semArvore, trens, ESTACOES, noTrilho, bandos, embarcar, get viagem() { return viagem; } });
})();
