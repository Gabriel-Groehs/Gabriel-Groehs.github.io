/* Floripa TA — caminho de quem atende chamado (bombeiros, SAMU e polícia) pelas ruas de verdade, com as curvas.
   vida.js pede daqui os trechos em volta; a polícia usa trilha() pelo gancho posto por scripts/manezinho/ilha/separar.py. */
window.MTAIlhaSocorro = (() => {
  "use strict";
  const I = () => window.MTAIlha, deCarro = e => !e.soGente && (e.tipo ?? 0) <= 3;
  /** Trechos de carro a até `r` metros. */
  function trechos(x, z, r = 340) {
    const s = new Set(), v = Math.ceil(r / 90);
    for (let a = -v; a <= v; a++) for (let b = -v; b <= v; b++) for (const e of I().near(x + a * 90, z + b * 90)) if (!s.has(e) && deCarro(e) && I().projetar(e, x, z).d < r) s.add(e);
    return [...s];
  }
  /** Rua de carro mais próxima: { e, s, d }. */
  function rua(x, z) {
    let m = null;
    for (const e of I().near(x, z)) if (deCarro(e)) { const p = I().projetar(e, x, z); if (!m || p.d < m.d) m = { e, s: p.s, d: p.d }; }
    return m;
  }
  /** Cruzamentos viram pontos a cada 8 m pela faixa da direita, a partir de onde o carro está. */
  function trilha(nos, pos) {
    if (!nos || nos.length < 2) return nos;
    const p = [];
    for (let k = 1; k < nos.length; k++) {
      const a = nos[k - 1], b = nos[k], e = a.edges.find(e => e.a === a && e.b === b || e.b === a && e.a === b);
      if (!e) { p.push(b); continue; }
      const dir = e.a === a ? 1 : -1, lado = e.oneway ? 0 : e.w / 4;
      for (let s = 3; s < e.len - 3; s += 8) p.push(I().faixa(e, dir, s, lado));
    }
    p.push(nos[nos.length - 1]);
    let m = 0, d = 1e9; for (let k = 0; k < p.length; k++) { const q = Math.hypot(p[k].x - pos.x, p[k].z - pos.z); if (q < d) { d = q; m = k; } }
    return p.slice(Math.min(m + (d < 12 ? 1 : 0), p.length - 1));
  }
  // sirene ligada: passa no sinal vermelho e quem está na frente encosta à direita
  const est = { cedeu: 0, liberou: 0 };
  function abrirCaminho(t, c, dt) {
    const s = Math.sin(c.yaw), o = Math.cos(c.yaw);
    for (const q of t.cars) {
      if (q === c || q.driver !== "npc" || q.boatAI || !q.ai || q.persistent && !q.ai.posto || Math.abs(q.pos.y - c.pos.y) > 3) continue;
      const a = q.pos.x - c.pos.x, b = q.pos.z - c.pos.z, f = a * s + b * o, l = Math.abs(b * s - a * o);
      if (f < -3 || f > 32 || l > 4.2) continue;
      q.ai.wait = Math.max(q.ai.wait, .8); q.ai.stuck = 0; est.cedeu++;
      if (l > 2.9) continue;
      const rx = -Math.cos(q.yaw), rz = Math.sin(q.yaw), k = 2.2 * dt, y = q.pos.y + .8, m = q.t.Wd / 2 + .25;
      if (!window.__mtaDebug.col.pointBlocked(q.pos.x + rx * (m + k), q.pos.z + rz * (m + k), y)) { q.pos.x += rx * k; q.pos.z += rz * k; }
    }
  }
  /** Carro parado esperando o pedestre e pedestre parado esperando o carro: depois de 1,2 s o pedestre atravessa. */
  function destravar(t, c, dt) {
    const a = c.ai;
    if (!a || c.speed > .6) { if (a) a.parado = 0; return; }
    a.parado = (a.parado || 0) + dt; if (a.parado < 1.2) return;
    a.parado = .6;
    const s = Math.sin(c.yaw), o = Math.cos(c.yaw);
    for (const p of t.peds) {
      const x = p.pos.x - c.pos.x, z = p.pos.z - c.pos.z, f = x * s + z * o; if (f < 0 || f > 14 || Math.abs(z * s - x * o) > c.t.Wd / 2 + 1.4 || p.state !== "walk") continue;
      const q = p.path[0]?.crossing; if (q && p.activeCrosswalk !== q) { p.activeCrosswalk = q; est.liberou++; }
    }
  }
  const espera = setInterval(() => {
    const t = window.__mtaDebug?.traffic, em = window.MTAVida?.emergency; if (!t?.driveAI || !em?.units || !window.MTAIlhaMoveis) return; clearInterval(espera);
    const outros = t.driveAI, base = Object.getPrototypeOf(t).driveAI;
    // a mais de 120 m do jogador o pedestre fica parado (economia do jogo): não pode segurar o trânsito
    let ativos = [], vale = 0;
    t.driveAI = function (c, dt, ...r) {
      if (!(c.pos.x > 1e4)) return outros.call(this, c, dt, ...r);
      const agora = performance.now(), P = window.__mtaDebug.player.pos, gente = this.peds;
      if (agora > vale) { vale = agora + 120; ativos = gente.filter(p => Math.hypot(p.pos.x - P.x, p.pos.z - P.z) < 119); }
      destravar(this, c, dt);
      this.peds = ativos;
      try {
        if (!em.units.some(u => u.car === c && u.state === "go")) { outros.call(this, c, dt, ...r); return; }
        abrirCaminho(this, c, dt); c.ai.wait = Math.min(c.ai.wait, .3);
        const todos = this.cars; this.cars = todos.filter(q => q.driver === "player");   // quem cedeu não segura a sirene
        try { base.call(this, c, dt, ...r); } finally { this.cars = todos; }
      } finally { this.peds = gente; }
    };
  }, 500);
  return Object.freeze({ trechos, rua, trilha, est });
})();
