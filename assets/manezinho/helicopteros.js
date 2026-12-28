/* Manezinho GTA — helicópteros e lugar de nascer, nos dois jogos.
   1. Todo bairro onde o jogador nasce ou chega tem um Beija-Flor pousado por perto (ícone no mapa e no radar).
   2. Alguns helicópteros voam em volta do jogador; dá para derrubá-los.
   3. A tela de título (ou ?nascer=lagoa / ?ilha=lagoa, vindo da entrada) deixa escolher o bairro em que se nasce. */
window.MTAHelicopteros = (() => {
  "use strict";
  const ilha = () => window.MTAIlhaMundo, dbg = () => window.__mtaDebug, plano = v => v.normalize("NFD").replace(/[^a-zA-Z]/g, "").toLowerCase();
  const CORES = [0xf2f2ee, 0x1f4f8f, 0xc9a24a, 0xb3261e, 0x23282e], est = { pousados: 0, semLugar: [], voando: 0 };

  // ---------------------------------------------------------------- pouso livre: plano, seco, sem rua, parede ou poste
  const chao = (x, z) => ilha() ? window.MTAIlha.height(x, z) : dbg().terrainAt(x, z);
  function naRua(x, z, folga) {
    if (ilha()) return !!window.MTAIlha.road(x, z);
    for (const e of dbg().EDGES) {
      const u = Math.max(0, Math.min(e.len, (x - e.a.x) * e.dx + (z - e.a.z) * e.dz));
      if (Math.hypot(e.a.x + e.dx * u - x, e.a.z + e.dz * u - z) < e.w / 2 + folga) return true;
    }
    return false;
  }
  const ANEL = [[0, 0, 0]];
  for (const r of [.5, 1]) for (let k = 0; k < 8; k++) ANEL.push([Math.sin(k * Math.PI / 4) * r, Math.cos(k * Math.PI / 4) * r, r]);
  function livre(x, z, raio, desnivel) {
    const y = chao(x, z), col = dbg().col;
    if (y < .55) return false;
    // debaixo de mata fechada não se pousa (só na cidade completa)
    if (ilha()) for (const [a, b] of ANEL) if (window.MTAIlha.copaEm(x + a * (raio + 5), z + b * (raio + 5))) return false;
    for (const [a, b] of ANEL) {
      const px = x + a * raio, pz = z + b * raio, h = chao(px, pz);
      if (Math.abs(h - y) > desnivel || naRua(px, pz, .4)) return false;
      for (const alto of [.8, 2.4, 4.2]) if (col.pointBlocked(px, pz, y + alto)) return false;
    }
    return !dbg().spots.some(v => Math.hypot(v.x - x, v.z - z) < raio + 4) && !dbg().traffic.cars.some(c => Math.hypot(c.pos.x - x, c.pos.z - z) < raio + 3);
  }
  /** Lugar de pouso mais perto de (x, z), a pelo menos 13 m dele. */
  function pouso(x, z, alcance = 230) {
    for (const [raio, desnivel, ate] of [[6.2, .6, alcance * .55], [4.6, 1, alcance]])
      for (let d = 13; d < ate; d += 5) {
        const n = Math.max(10, Math.round(d * 6.283 / 7));
        for (let k = 0; k < n; k++) {
          const a = k / n * 6.283, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d;
          if (livre(px, pz, raio, desnivel)) return [px, pz];
        }
      }
    return null;
  }
  const ehHeli = v => /^beijaflor/.test(v.key);
  /** Garante um helicóptero a pé do ponto; devolve a vaga (nova ou a que já existia). */
  function garantir(x, z, nome, key = "beijaflor") {
    const d = dbg(), ja = d.spots.find(v => ehHeli(v) && Math.hypot(v.x - x, v.z - z) < 150);
    if (ja) return ja;
    const p = pouso(x, z) ?? (ilha() ? pouso(x, z, 420) : null);
    if (!p) { est.semLugar.push(nome ?? [Math.round(x), Math.round(z)]); return null; }
    const v = { key, x: p[0], z: p[1], yaw: Math.atan2(x - p[0], z - p[1]) + Math.PI / 2, color: CORES[est.pousados % CORES.length], near: 480, v: null };
    d.spots.push(v);
    d.world.placeBlips.push(v.blip = { id: "heli-" + (nome ?? est.pousados), label: (key === "beijaflor" ? "Helicóptero" : "Helicóptero militar") + (nome ? " · " + nome : ""), icon: "🚁", x: v.x, z: v.z, color: "#e8c468", size: 5, edge: false, arrival: 12 });
    est.pousados++;
    return v;
  }
  function esquecer(v) {
    const b = dbg().world.placeBlips, k = b.indexOf(v.blip);
    if (k >= 0) b.splice(k, 1);
  }

  // ---------------------------------------------------------------- helicópteros no ar
  const voo = [];
  const acaso = (a, b) => a + Math.random() * (b - a);
  function rumo(o, p) {
    const a = Math.random() * 6.283, r = acaso(120, 520);
    o.alvo = [p.x + Math.sin(a) * r, p.z + Math.cos(a) * r];
    o.vel = acaso(24, 44);
  }
  function decolar(trafego, p) {
    const a = Math.random() * 6.283, r = acaso(480, 640), x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r;
    const c = trafego.addCar(Math.random() < .2 ? "beijaflor_militar" : "beijaflor", x, z, a + Math.PI, { color: CORES[Math.random() * CORES.length | 0], persistent: true });
    if (!c) return;
    c.driver = "race";                      // o trânsito não conduz nem recolhe este veículo
    c.spool = 1; c.onGround = false;
    c.pos.y = Math.max(0, chao(x, z)) + acaso(75, 120);
    const o = { c, folga: acaso(70, 125), t: 0 };
    rumo(o, p);
    voo.push(o);
  }
  function voar(o, dt, p) {
    const c = o.c;
    o.t += dt;
    if (Math.hypot(o.alvo[0] - c.pos.x, o.alvo[1] - c.pos.z) < 70 || o.t > 26) { o.t = 0; rumo(o, p); }
    let g = Math.atan2(o.alvo[0] - c.pos.x, o.alvo[1] - c.pos.z) - c.yaw;
    g = Math.atan2(Math.sin(g), Math.cos(g));
    c.yawRate += (Math.max(-.55, Math.min(.55, g * .8)) - c.yawRate) * (1 - Math.exp(-dt * 1.6));
    c.yaw += c.yawRate * dt;
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), v = o.vel * (Math.abs(g) > 1.2 ? .6 : 1), k = 1 - Math.exp(-dt * .9);
    c.vx += (fx * v - c.vx) * k; c.vz += (fz * v - c.vz) * k;
    // olha o relevo à frente, para passar por cima dos morros
    const y = Math.max(0, chao(c.pos.x, c.pos.z), chao(c.pos.x + c.vx * 3, c.pos.z + c.vz * 3), chao(c.pos.x + c.vx * 6, c.pos.z + c.vz * 6)) + o.folga;
    c.vy += (Math.max(-7, Math.min(11, (y - c.pos.y) * .5)) - c.vy) * k;
    c.pos.x += c.vx * dt; c.pos.y += c.vy * dt; c.pos.z += c.vz * dt;
    c.speed = Math.hypot(c.vx, c.vz);
    c.spool = 1; c.rotorAng = (c.rotorAng || 0) + 30 * dt;
    c.pitch += (c.speed * .0045 - c.pitch) * k; c.roll += (-c.yawRate * .5 - c.roll) * k;
    c.onGround = false;
    c.sync();
  }
  let espera = 3, ux = 0, uz = 0;
  function quadro(dt, p, trafego) {
    // chegou de ônibus, do hospital ou da tela de título: o helicóptero do lugar já aparece pousado
    if (!ilha() && Math.hypot(p.pos.x - ux, p.pos.z - uz) > 60)
      for (const v of dbg().spots) if (ehHeli(v) && Math.hypot(v.x - p.pos.x, v.z - p.pos.z) < 260) window.MTAParadas.estacionar(v);
    ux = p.pos.x; uz = p.pos.z;
    for (let i = voo.length - 1; i >= 0; i--) {
      const o = voo[i], c = o.c;
      if (!trafego.cars.includes(c)) { voo.splice(i, 1); continue; }
      if (c.dead || c.driver !== "race") { if (c.driver === "race") c.driver = null; c.persistent = false; voo.splice(i, 1); espera = 12; continue; }
      if (Math.hypot(c.pos.x - p.pos.x, c.pos.z - p.pos.z) > 1100) { trafego.removeCar(c); voo.splice(i, 1); continue; }
      voar(o, dt, p.pos);
    }
    est.voando = voo.length;
    if ((espera -= dt) > 0) return;
    espera = 2.5;
    if (voo.length < (dbg().quality === "baixa" ? 2 : 4) && p.mode !== "dead") decolar(trafego, p.pos);
  }

  // ---------------------------------------------------------------- onde nascer
  const params = new URLSearchParams(location.search);
  let escolhido = null, seletor = null;
  const lugares = () => ilha() ? window.MTAIlha.destinos.map(q => [q.nome, q.x, q.z]) : window.MTAParadas?.lista ?? [];
  function escolher(nome) {
    escolhido = lugares().find(q => q[0] === nome) ?? null;
    if (ilha() && escolhido) ilha().nascer(window.MTAIlha.destinos.find(q => q.nome === nome), document.getElementById("play"));
    const novo = document.getElementById("play-new");
    if (!ilha() && novo && document.getElementById("play").dataset.antes) document.getElementById("play").textContent = escolhido ? "JOGAR" : document.getElementById("play").dataset.antes;
  }
  function prepararTitulo() {
    const jogar = document.getElementById("play");
    if (!jogar || seletor) return;
    jogar.dataset.antes = jogar.textContent;
    const novas = document.getElementById("news");
    if (novas) novas.open = false;            // o botão Jogar cabe na tela sem rolar
    const linha = document.createElement("label");
    linha.id = "nascer";
    linha.style.cssText = "display:flex;gap:.6em;align-items:center;justify-content:center;margin:0 auto .15em;font-weight:700;color:#fff;text-shadow:0 1px 4px #0009";
    linha.append("Nascer em");
    seletor = document.createElement("select");
    seletor.style.cssText = "font:inherit;padding:.45em .8em;border-radius:.6em;border:1px solid #c9a24a;background:#0f1c2e;color:#f6efd9;max-width:60vw";
    if (!ilha()) seletor.add(new Option(/CONTINUAR/i.test(jogar.textContent) ? "Onde eu parei" : "Cobertura no Centro", ""));
    for (const [nome] of lugares()) seletor.add(new Option(nome, nome));
    seletor.onchange = () => escolher(seletor.value);
    linha.append(seletor);
    jogar.before(linha);
    if (ilha()) seletor.value = window.MTAIlha.partida.nome;
    const pedido = plano(params.get("nascer") ?? ""), q = pedido && lugares().find(q => plano(q[0]).includes(pedido));
    if (q) { seletor.value = q[0]; escolher(q[0]); }
    // no mapa reduzido o jogador é levado ao bairro assim que o jogo começa
    if (!ilha()) for (const id of ["play", "play-new"]) document.getElementById(id)?.addEventListener("click", () => {
      if (!escolhido) return;
      const [nome, x, z] = escolhido, p = window.MTAParadas.beira(x, z);
      setTimeout(() => {
        if (dbg().state !== "play") return;
        const h = dbg().spots.find(v => ehHeli(v) && Math.hypot(v.x - p.x, v.z - p.z) < 160);
        dbg().teleport(p.x, p.z, h ? Math.atan2(h.x - p.x, h.z - p.z) : 0);
        setTimeout(() => dbg().hud()?.msg(`Você está em <b>${nome}</b>. O <b>helicóptero</b> está logo ali 🚁`, 5), 1600);
      }, 0);
    });
  }

  // ---------------------------------------------------------------- começo: espera o título, sem gancho no jogo
  function comecar() {
    const d = dbg();
    if (!d || d.state === "loading" || !d.traffic) { setTimeout(comecar, 150); return; }
    if (!ilha()) for (const [nome, x, z] of lugares()) { const p = window.MTAParadas.beira(x, z); garantir(p.x, p.z, nome); }
    prepararTitulo();
    const t = d.traffic, barcos = t.updateBoats.bind(t);
    t.updateBoats = (dt, p, camera) => { barcos(dt, p, camera); quadro(dt, p, t); };
  }
  setTimeout(comecar, 300);
  return Object.freeze({ garantir, esquecer, pouso, voo, est, escolher });
})();
