/* Floripa TA — gente na rua: quantas pessoas e em que calçada depende do comércio de verdade em volta.
   Substitui só a escolha do lugar (traffic.spawnPed) quando o jogador está na ilha; o andar continua o do jogo. */
window.MTAIlhaGente = (() => {
  "use strict";
  const est = { alvo: 0, criados: 0, duplas: 0, rodas: 0, msMax: 0 }, sorte = Math.random;
  const pesos = new Map();
  let d = null, t = null, base = 0, vez = 0, ate = 0, alvoEm = 0, px = NaN, pz = NaN, semente = 70100;
  const noite = () => { const h = d.hours ?? 12; return h < 6 || h > 22.5; };
  /** Movimento da rua: endereços a até 45 m do meio de cada pedaço. */
  function peso(e) {
    let p = pesos.get(e);
    if (p === undefined) {
      p = e.soGente ? 5 : 0;
      for (let s = Math.min(25, e.len / 2); s < e.len; s += 50) { const q = window.MTAIlha.faixa(e, 1, s, 0); p += window.MTAIlhaLugares.perto(q.x, q.z, 45).length; }
      p = 1 + Math.min(40, p * 1.6);
      pesos.set(e, p);
      if (pesos.size > 6000) pesos.clear();
    }
    return p;
  }
  // calçadões do Centro: viram trechos só de gente, ligados pelas pontas
  const calcadoes = [];
  function lerCalcadoes() {
    const nos = new Map(), no = (x, z) => { const k = Math.round(x / 6) + "," + Math.round(z / 6); return nos.get(k) ?? nos.set(k, { x, z, edges: [] }).get(k); };
    for (const [nome, w, c] of window.MTAIlhaMarcosDados?.calcadoes ?? []) {
      const eixo = []; let s = 0;
      for (let k = 0; k < c.length; k += 2) { const x = c[k] + window.MTAIlha.OX, z = c[k + 1]; if (k) s += Math.hypot(x - eixo[eixo.length - 1][0], z - eixo[eixo.length - 1][1]); eixo.push([x, z, s]); }
      if (s < 14) continue;
      const a = no(eixo[0][0], eixo[0][1]), b = no(eixo[eixo.length - 1][0], eixo[eixo.length - 1][1]), l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      const e = { a, b, w: Math.max(3, w), len: s, dx: (b.x - a.x) / l, dz: (b.z - a.z) / l, eixo, walk: true, name: nome, tipo: 4, sides: [], soGente: true };
      a.edges.push(e); b.edges.push(e); calcadoes.push(e);
    }
  }
  const ruasDe = (x, z) => window.MTAIlha.near(x, z).concat(calcadoes.filter(e => e.eixo.some(p => Math.abs(p[0] - x) < 170 && Math.abs(p[1] - z) < 170)));
  function calcular(x, z) {
    const n = window.MTAIlhaLugares.perto(x, z, 170).length, teto = Math.round(base * 2.1);
    est.alvo = Math.round(Math.min(teto, base * .45 + n * .8) * (noite() ? .45 : 1));
    t.opt.peds = est.alvo;
  }
  function criar(e, s, off, x, z, o, extra) {
    const H = d.makeActor(semente++, o), y = window.MTAIlha.height(x, z), V = d.T3.Vector3;
    d.scene.add(H.root);
    H.root.position.set(x, y, z);
    const p = { H, pos: new V(x, y, z), vel: new V(), yaw: Math.atan2(extra.dir * e.dx, extra.dir * e.dz), e, dir: 1, s, off, path: [], speed: 1.2, state: "walk", t: sorte() * 5, talkT: 3 + sorte() * 10, flee: 0, jog: false, ...extra };
    t.peds.push(p); est.criados++;
    return p;
  }
  /** Duas ou três pessoas conversando na porta de um comércio. */
  function roda(q) {
    const cx = q.x + q.nx * 1.9 - q.nz * 2.2, cz = q.z + q.nz * 1.9 + q.nx * 2.2, I = window.MTAIlha;
    if (I.road(cx, cz) || d.world.col.pointBlocked(cx, cz, I.height(cx, cz) + 1)) return null;
    const e = I.near(cx, cz).filter(e => e.walk).map(e => [I.projetar(e, cx, cz).d, e]).sort((a, b) => a[0] - b[0])[0]?.[1];
    if (!e) return null;
    const n = sorte() < .4 ? 3 : 2, giro = sorte() * 6.28; let u = null;
    for (let i = 0; i < n; i++) {
      const a = giro + i / n * Math.PI * 2, x = cx + Math.cos(a) * .55, z = cz + Math.sin(a) * .55, ponto = { x, z };
      u = criar(e, 6, 0, x, z, {}, { dir: 1, speed: 0, talkT: 12 + sorte() * 30, path: [ponto, ponto, ponto, ponto], rodaEm: q.k });
      const p = u, pose = p.H.pose.bind(p.H), olha = Math.atan2(cx - x, cz - z);
      p.yaw = olha;
      p.H.pose = (dt, o) => p.state === "walk" && o.mode !== "wave" ? (p.yaw = olha, pose(dt, { mode: Math.floor(p.t / 3 + i) % n === 0 ? "talk" : "idle", speed: 0 })) : pose(dt, o);
    }
    est.rodas++;
    return u;
  }
  function nascer(x, z, cam) {
    const agora = performance.now();
    if (agora < vez) return null;
    // chegou de longe: povoa já o que está à vista por alguns segundos
    if (!(Math.hypot(x - px, z - pz) < 140)) ate = agora + 6000;
    px = x; pz = z;
    const cheio = agora < ate, I = window.MTAIlha;
    vez = agora + (cheio ? 60 : 160);
    if (agora > alvoEm) { alvoEm = agora + 1500; calcular(x, z); if (t.peds.length >= est.alvo) return null; }
    const visto = (a, y, b, D) => !cheio && D < 95 && t.visible(a, y, b, cam);
    if (!noite() && sorte() < .14) {
      const l = window.MTAIlhaLugares.perto(x, z, 120).filter(q => !q.noShopping && !t.peds.some(p => p.rodaEm === q.k));
      const q = l[Math.floor(sorte() * l.length)];
      if (q) { const D = Math.hypot(q.x - x, q.z - z); if (D > 9 && !visto(q.x, I.height(q.x, q.z), q.z, D)) { const u = roda(q); if (u) return u; } }
    }
    const l = ruasDe(x, z).filter(e => e.walk && e.len > 12 && !e.bridge);
    let soma = 0; for (const e of l) soma += peso(e) * Math.min(e.len, 160);
    for (let k = 0; k < 14 && soma; k++) {
      let r = sorte() * soma, e = l[0];
      for (const q of l) { r -= peso(q) * Math.min(q.len, 160); if (r <= 0) { e = q; break; } }
      const lado = sorte() < .5 ? -1 : 1, off = e.soGente ? lado * sorte() * (e.w / 2 - .7) : lado * (e.w / 2 + 1.7), s = 5 + sorte() * (e.len - 10), q = I.faixa(e, 1, s, off), D = Math.hypot(q.x - x, q.z - z);
      if (D < (cheio ? 9 : 24) || D > 150) continue;
      const y = I.height(q.x, q.z);
      if (y < .7 || visto(q.x, y, q.z, D) || d.world.col.pointBlocked(q.x, q.z, y + 1)) continue;
      const corre = e.st === "bm" && sorte() < .45, f = sorte() < .5, dir = sorte() < .5 ? 1 : -1, t0 = performance.now();
      const p = criar(e, s, off, q.x, q.z, corre ? { jog: true, female: f } : {}, { dir, speed: corre ? 3.1 + sorte() : 1.1 + sorte() * .5, jog: corre, talkT: corre ? 1e9 : 3 + sorte() * 10 });
      t.extendPedPath(p);
      if (!corre && sorte() < .24) {               // anda acompanhado, lado a lado
        const a = -e.dz * .8, b = e.dx * .8;
        criar(e, s, off, q.x + a, q.z + b, {}, { dir, speed: p.speed, par: p, parX: a, parZ: b, talkT: 1e9 });
        est.duplas++;
      }
      est.msMax = Math.max(est.msMax, Math.round(performance.now() - t0));
      return p;
    }
    return null;
  }
  /** Mesma marcha do jogo, por dentro do calçadão, virando nas pontas. */
  function calcadao(p) {
    const I = window.MTAIlha;
    for (let g = 0; p.path.length < 6 && g < 4; g++) {
      const e = p.e, fim = p.dir > 0 ? e.len - 2 : 2;
      for (let s = p.s; p.dir > 0 ? s < fim : s > fim; s += 6 * p.dir) p.path.push(I.faixa(e, 1, s, p.off));
      p.path.push(I.faixa(e, 1, fim, p.off));
      const no = p.dir > 0 ? e.b : e.a, l = no.edges.filter(q => q !== e), q = l[Math.floor(sorte() * l.length)];
      if (!q) { p.dir = -p.dir; p.s = fim; p.off = -p.off; continue; }
      p.e = q; p.dir = q.a === no ? 1 : -1; p.s = p.dir > 0 ? 2 : q.len - 2; p.off = Math.max(-q.w / 2 + .7, Math.min(q.w / 2 - .7, p.off));
    }
  }
  /** Ponto do caminho dentro de parede, poste ou banca: chega para o lado da rua. */
  function desviar(p, q) {
    const I = window.MTAIlha, y = I.height(q.x, q.z) + 1, preso = (x, z) => d.world.col.pointBlocked(x, z, y) || [[.3, 0], [-.3, 0], [0, .3], [0, -.3]].some(([a, b]) => d.world.col.pointBlocked(x + a, z + b, y));
    if (q.crossing || !preso(q.x, q.z)) return;
    let m = null;
    for (const e of p.e.soGente ? [p.e] : I.near(q.x, q.z)) { if (!e.walk) continue; const r = I.projetar(e, q.x, q.z); if (r.d < e.w / 2 + 4 && (!m || r.d - e.w / 2 < m.f)) m = { r, f: r.d - e.w / 2 }; }
    if (!m || m.r.d < .5) return;
    const ux = (m.r.x - q.x) / m.r.d, uz = (m.r.z - q.z) / m.r.d;
    for (let s = .4; s < 2.1; s += .4) if (!preso(q.x + ux * s, q.z + uz * s)) { q.x += ux * s; q.z += uz * s; return; }
  }
  function ligar() {
    d = window.__mtaDebug; t = d?.traffic;
    if (!t?.spawnPed || !d.makeActor || !window.MTAIlha || !window.MTAIlhaLugares) { setTimeout(ligar, 250); return; }
    base = t.opt.peds; lerCalcadoes();
    const antes = t.spawnPed, caminho = t.extendPedPath;
    t.spawnPed = function (x, z, ...r) { return x > 1e4 ? nascer(x, z, r[0]) : antes.call(this, x, z, ...r); };
    t.extendPedPath = function (p) {
      const l = p.par;
      if (l && l.state === "walk" && l.path.length && t.peds.includes(l)) { p.path = l.path.map(q => ({ ...q, x: q.x + p.parX, z: q.z + p.parZ })); p.e = l.e; p.s = l.s; p.dir = l.dir; p.off = l.off; return; }
      p.par = null;
      if (p.speed === 0) { p.path = Array(4).fill(p.path[0] ?? { x: p.pos.x, z: p.pos.z }); return; }
      const n = p.path.length;
      if (p.e.soGente) calcadao(p); else caminho.call(this, p);
      for (let k = n; k < p.path.length; k++) desviar(p, p.path[k]);
    };
    // sair do comércio para o mato: o alvo cai mesmo sem ninguém novo para criar
    setInterval(() => { if (d.player.pos.x > 1e4 && performance.now() > alvoEm && base) { alvoEm = performance.now() + 1500; calcular(d.player.pos.x, d.player.pos.z); } }, 1500);
  }
  setTimeout(ligar, 300);
  return Object.freeze({ est, peso });
})();
