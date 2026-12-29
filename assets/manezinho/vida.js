/* Manezinho TA — Vida da cidade (plano de 48 h).
   Destruição de veículos, vitrines quebráveis, Bombeiros e SAMU, gaivotas e urubus,
   gatos e cães, golfinhos e baleia-franca, navios, skatistas, corredores, militares
   e gangues fictícias. Cada sistema respeita um orçamento por preset gráfico e o
   governador de quadro reduz a densidade quando o FPS cai. */
window.MTAVida = (() => {
  "use strict";

  let D, W, T, B, scene, ready = false, time = 0, failures = new Set();
  const systems = [];
  const TAU = Math.PI * 2;
  const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lin = hex => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255].map(c => Math.pow(c, 2.2));

  // Orçamentos por preset (ver PLANO_48H_MANEZINHO.md, seção 4).
  const BUDGET = {
    baixa: { debris: 40, shards: 90, fires: 1, gulls: 110, vultures: 14, pets: 5, skaters: 3, runners: 3, soldiers: 4, gang: 3, whales: 1, dolphins: 4, panes: 120 },
    media: { debris: 120, shards: 260, fires: 2, gulls: 260, vultures: 26, pets: 9, skaters: 6, runners: 7, soldiers: 8, gang: 4, whales: 2, dolphins: 6, panes: 260 },
    alta: { debris: 220, shards: 520, fires: 4, gulls: 440, vultures: 40, pets: 14, skaters: 9, runners: 10, soldiers: 12, gang: 5, whales: 3, dolphins: 8, panes: 460 },
  };
  let density = 1; // ajustado pelo governador de quadro

  const P = () => D.player.pos;
  const dist2 = (ax, az, bx, bz) => (ax - bx) * (ax - bx) + (az - bz) * (az - bz);
  const near = (x, z, r) => dist2(x, z, P().x, P().z) < r * r;
  const ground = (x, z, y = 60) => { try { return D.groundAt(x, z, y); } catch { return 0; } };
  const sea = (x, z) => { try { return D.terrainAt(x, z); } catch { return 0; } };
  const hud = () => { try { return D.hud(); } catch { return null; } };
  const msg = (text, s = 3) => hud()?.msg?.(text, s);
  const say = (pos, text, s = 2) => { try { W.say?.(pos, text, s); } catch {} };
  const camPos = () => D.camera.position;
  const inView = (x, y, z) => { try { return D.traffic.visible(x, y, z, D.camera); } catch { return true; } };

  /* ---------- geometria utilitária ---------- */
  function Merger() {
    const pos = [], nor = [], col = [];
    const api = {
      tri(a, b, c, color, n) {
        if (!n) {
          const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
          const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
          let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
          const l = Math.hypot(nx, ny, nz) || 1; n = [nx / l, ny / l, nz / l];
        }
        for (const p of [a, b, c]) { pos.push(p[0], p[1], p[2]); nor.push(n[0], n[1], n[2]); col.push(color[0], color[1], color[2]); }
        return api;
      },
      quad(a, b, c, d, color, n) { api.tri(a, b, c, color, n); api.tri(a, c, d, color, n); return api; },
      box(cx, cy, cz, sx, sy, sz, color, ry = 0) {
        const c = Math.cos(ry), s = Math.sin(ry), hx = sx / 2, hy = sy / 2, hz = sz / 2;
        const v = (x, y, z) => [cx + x * c + z * s, cy + y, cz - x * s + z * c];
        const p = [v(-hx, -hy, -hz), v(hx, -hy, -hz), v(hx, hy, -hz), v(-hx, hy, -hz), v(-hx, -hy, hz), v(hx, -hy, hz), v(hx, hy, hz), v(-hx, hy, hz)];
        const f = [[4, 5, 6, 7], [1, 0, 3, 2], [5, 1, 2, 6], [0, 4, 7, 3], [7, 6, 2, 3], [0, 1, 5, 4]];
        for (const q of f) api.quad(p[q[0]], p[q[1]], p[q[2]], p[q[3]], color);
        return api;
      },
      // casco afilado: proa em ponta, popa reta
      hull(len, beam, depth, freeboard, colorLow, colorHigh, colorDeck) {
        const st = [];
        for (let i = 0; i <= 10; i++) {
          const t = i / 10, z = -len / 2 + t * len;
          const w = beam / 2 * (t < .72 ? 1 - .05 * (1 - t / .72) : Math.sqrt(Math.max(0, 1 - Math.pow((t - .72) / .28, 2))) * .98 + .02);
          st.push({ z, w });
        }
        for (let i = 0; i < 10; i++) {
          const a = st[i], b = st[i + 1];
          for (const s of [-1, 1]) {
            const q = s > 0 ? (p0, p1, p2, p3, c) => api.quad(p0, p1, p2, p3, c) : (p0, p1, p2, p3, c) => api.quad(p3, p2, p1, p0, c);
            q([s * a.w * .8, -depth, a.z], [s * b.w * .8, -depth, b.z], [s * b.w, 0, b.z], [s * a.w, 0, a.z], colorLow);
            q([s * a.w, 0, a.z], [s * b.w, 0, b.z], [s * b.w, freeboard, b.z], [s * a.w, freeboard, a.z], colorHigh);
          }
          api.quad([-a.w, freeboard, a.z], [a.w, freeboard, a.z], [b.w, freeboard, b.z], [-b.w, freeboard, b.z], colorDeck, [0, 1, 0]);
        }
        const s0 = st[0];
        api.quad([-s0.w, freeboard, s0.z], [-s0.w * .8, -depth, s0.z], [s0.w * .8, -depth, s0.z], [s0.w, freeboard, s0.z], colorHigh);
        return api;
      },
      build() {
        const g = new T.BufferGeometry();
        g.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3));
        g.setAttribute("normal", new T.BufferAttribute(new Float32Array(nor), 3));
        g.setAttribute("color", new T.BufferAttribute(new Float32Array(col), 3));
        g.computeBoundingSphere();
        return g;
      },
      get count() { return pos.length / 3; },
    };
    return api;
  }

  const matCache = new Map();
  function mat(key, opts) {
    if (!matCache.has(key)) matCache.set(key, new T.StandardMaterial(opts));
    return matCache.get(key);
  }
  const vcMat = (key = "vc", extra = {}) => mat(key, { vertexColors: true, roughness: .75, metalness: .05, ...extra });

  /* ---------- áudio sintetizado ---------- */
  function audioOut() {
    const A = D.audio;
    if (!A?.ctx || A.muted) return null;
    return { ctx: A.ctx, out: A.sfx || A.master || A.ctx.destination };
  }
  function noiseBurst(dur, freq, gain, q = 1, type = "highpass") {
    const a = audioOut(); if (!a) return;
    const { ctx, out } = a, n = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.2);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.value = gain;
    src.connect(f); f.connect(g); g.connect(out); src.start();
  }
  function ping(freq, dur, gain, delay = 0) {
    const a = audioOut(); if (!a) return;
    const { ctx, out } = a, t0 = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "triangle"; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + dur + .05);
  }
  const distGain = (x, z, r = 90) => clamp(1 - Math.sqrt(dist2(x, z, camPos().x, camPos().z)) / r, 0, 1);

  /* =====================================================================
     1. Destruição: fumaça → fogo → explosão → destroços → casco queimado
     ===================================================================== */
  function Destruction() {
    const state = new WeakMap();
    const debris = [];
    let burnt = null, boxGeo = null, wheelGeo = null;
    const burning = new Set();

    function burntMat() {
      return burnt ??= new T.StandardMaterial({ color: 0x1d1a18, roughness: 1, metalness: .15 });
    }
    function eligible(car) {
      return car && !car.isBoat && !car.isHeli && !car.isJet && !car.t?.skate && !car.t?.bike && !car.t?.scooter && !car.sunk;
    }
    function spawnDebris(mesh, x, y, z, vx, vy, vz, life) {
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      scene.add(mesh);
      debris.push({ mesh, vx, vy, vz, ax: rnd(-8, 8), ay: rnd(-8, 8), az: rnd(-8, 8), life, t: 0, rest: false });
      while (debris.length > B.debris * Math.max(.4, density)) removeDebris(0);
    }
    function removeDebris(i) {
      const d = debris[i];
      scene.remove(d.mesh);
      if (d.own) d.mesh.geometry.dispose?.();
      debris.splice(i, 1);
    }
    function explodeCar(car, st) {
      const p = car.pos.clone ? car.pos.clone() : new T.Vector3(car.pos.x, car.pos.y, car.pos.z);
      p.y += .6;
      const big = car.t.L > 6 ? 1.5 : car.isMoto ? .7 : 1.1;
      if (car.driver === "player") {
        try { D.exitCar(); } catch {}
        msg("<em>BUM!</em> O carro explodiu!", 3);
      }
      try { W.explode(p, big); } catch {}
      st.stage = 3; st.t = 0;
      car.dead = true; car.damage = 1;
      car.vy = (car.vy || 0) + 5.5 + rnd(2); car.yawRate = (car.yawRate || 0) + rnd(-2, 2);
      car.onGround = false;
      // peças da própria carroceria: rodas e painéis soltam e voam
      boxGeo ??= new T.Box(1, 1, 1);
      wheelGeo ??= new T.Cylinder(.34, .34, .24, 14);
      const yaw = car.yaw || 0, fx = Math.sin(yaw), fz = Math.cos(yaw), rx = fz, rz = -fx;
      const paint = mat("paint-" + (car.color ?? 0), { color: car.color ?? 0x777777, roughness: .45, metalness: .5 });
      const dark = mat("deb-dark", { color: 0x222326, roughness: .9 });
      const L = car.t.L, Wd = car.t.Wd;
      const pieces = car.isMoto ? 4 : 9;
      for (let i = 0; i < pieces; i++) {
        const m = new T.Mesh(boxGeo, i % 3 === 2 ? dark : paint);
        const kind = i % 3;
        m.scale.set(kind === 0 ? Wd * .7 : rnd(.3, .9), kind === 0 ? .06 : rnd(.05, .35), kind === 0 ? L * .28 : rnd(.3, 1));
        const ang = rnd(TAU), sp = rnd(5, 13) * big;
        spawnDebris(m, p.x + rnd(-1, 1), p.y + .6, p.z + rnd(-1, 1), Math.cos(ang) * sp, rnd(7, 15) * big, Math.sin(ang) * sp, rnd(10, 18));
      }
      if (!car.isMoto) {
        for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
          if (Math.random() < .35) continue;
          const m = new T.Mesh(wheelGeo, dark);
          m.rotation.z = Math.PI / 2;
          m.scale.setScalar((car.t.wr || .33) / .34);
          const x = p.x + rx * a * Wd * .5 + fx * b * L * .32, z = p.z + rz * a * Wd * .5 + fz * b * L * .32;
          spawnDebris(m, x, p.y, z, rx * a * rnd(5, 10) + rnd(-2, 2), rnd(5, 11), rz * a * rnd(5, 10) + rnd(-2, 2), rnd(14, 22));
        }
      }
      // casco carbonizado
      const bm = burntMat();
      car.group.traverse(o => {
        if (!o.isMesh || o.userData.vidaBurnt) return;
        o.userData.vidaBurnt = true;
        if (Array.isArray(o.material)) o.material = o.material.map(m => m.transparent || m.emissive?.getHex?.() > 0 && m.emissiveIntensity > 1 ? m : bm);
        else if (!o.material?.transparent) o.material = bm;
      });
      try { car.setLights?.(false, false); } catch {}
      ping(55, 1.6, .5 * distGain(p.x, p.z, 260));
      noiseBurst(1.4, 180, .9 * distGain(p.x, p.z, 260), .7, "lowpass");
    }
    function flame(x, y, z, k, dark) {
      W.sparks?.spawn(x + rnd(-.5, .5) * k, y, z + rnd(-.5, .5) * k, rnd(-.4, .4), rnd(1.5, 3.5), rnd(-.4, .4), rnd(.35, .7), rnd(.9, 1.6) * k, .2, 1, rnd(.38, .6), .12, 1, -2.5, .8);
      if (Math.random() < .5) W.smoke?.spawn(x, y + .8, z, rnd(-.3, .3), rnd(1.6, 2.8), rnd(-.3, .3), rnd(2.5, 4.5), 1.1 * k, 4.5 * k, dark, dark * .95, dark * .9, .62, -.3, .5);
    }
    function update(dt) {
      const cars = D.traffic.cars;
      const px = P().x, pz = P().z;
      let fires = 0;
      for (const car of cars) {
        if (!eligible(car)) continue;
        const d2 = dist2(car.pos.x, car.pos.z, px, pz);
        if (d2 > 260 * 260) continue;
        let st = state.get(car);
        if (!st) {
          if (car.damage < .92 || car.dead && car.damage < 1) continue;
          st = { stage: 1, t: 0, fuse: car.driver === "player" ? 7 : rnd(4, 7) };
          state.set(car, st);
          burning.add(car);
          if (car.driver === "player") msg("<em>Tá pegando fogo!</em> Sai do carro, ó! (<b>E</b>)", 3.5);
          Emergency.report?.("fogo", car.pos.x, car.pos.z, car);
        }
        st.t += dt;
        const yaw = car.yaw || 0, hx = car.pos.x + Math.sin(yaw) * car.t.L * .33, hz = car.pos.z + Math.cos(yaw) * car.t.L * .33;
        const y = car.pos.y + (car.t.yb || 1) + .2;
        if (st.stage === 1) {
          fires++;
          if (d2 < 140 * 140 && Math.random() < dt * 30) flame(hx, y, hz, .9 + st.t / st.fuse, .16);
          if (st.extinguished) { st.stage = 4; car.damage = .8; car.dead = false; burning.delete(car); continue; }
          if (st.t > st.fuse) explodeCar(car, st);
        } else if (st.stage === 3) {
          // casco ancorado: sem rolar ladeira abaixo depois do impacto
          if (st.t > 1.6 && car.onGround) {
            st.ax ??= car.pos.x; st.az ??= car.pos.z;
            car.pos.x = st.ax; car.pos.z = st.az;
            car.vx = 0; car.vz = 0; car.yawRate = 0;
          } else if (st.t > .9 && car.onGround) {
            const k = Math.exp(-dt * 7);
            car.vx *= k; car.vz *= k; car.yawRate = (car.yawRate || 0) * k;
            if (car.speed !== undefined) car.speed *= k;
          }
          // casco queimando e depois só fumegando
          if (st.t < 22 && !st.extinguished) { fires++; if (d2 < 150 * 150 && Math.random() < dt * 22) flame(car.pos.x, car.pos.y + 1, car.pos.z, 1.4, .1); }
          else if (st.t < 70 && d2 < 150 * 150 && Math.random() < dt * 4) W.smoke?.spawn(car.pos.x, car.pos.y + 1.2, car.pos.z, rnd(-.2, .2), rnd(1, 2), rnd(-.2, .2), 4, 1, 5, .3, .3, .3, .45, -.2, .4);
          if (st.t > 22 || st.extinguished) burning.delete(car);
        }
      }
      // física simples dos destroços
      for (let i = debris.length - 1; i >= 0; i--) {
        const d = debris[i], m = d.mesh;
        d.t += dt;
        if (!d.rest) {
          d.vy -= 20 * dt;
          m.position.x += d.vx * dt; m.position.y += d.vy * dt; m.position.z += d.vz * dt;
          m.rotation.x += d.ax * dt; m.rotation.y += d.ay * dt; m.rotation.z += d.az * dt;
          const g = ground(m.position.x, m.position.z, m.position.y + 1) + .08;
          if (m.position.y < g) {
            m.position.y = g;
            if (Math.abs(d.vy) < 2.2) { d.rest = d.t > .5; d.vx *= .5; d.vz *= .5; d.ax *= .3; d.az *= .3; }
            d.vy = -d.vy * .32; d.vx *= .62; d.vz *= .62; d.ax *= .6; d.ay *= .6; d.az *= .6;
          }
        }
        if (d.t > d.life) {
          const k = 1 - (d.t - d.life) / 1.5;
          if (k <= 0) { removeDebris(i); continue; }
          m.position.y -= dt * .3;
        }
      }
      return fires;
    }
    return { name: "destruicao", update, debris, burning, state, explodeCar };
  }

  /* =====================================================================
     2. Vitrines de loja quebráveis (uma chamada de desenho para todas)
     ===================================================================== */
  const Glass = {};
  function GlassSystem() {
    const panes = [];
    const grid = new Map();
    const cell = 24;
    let mesh, frame, geo;
    const shardsMax = B.shards;
    const sh = { pos: new Float32Array(shardsMax * 9), n: 0, list: [] };
    let shardGeo, shardMesh;

    const shopTypes = new Set(["bar", "farmacia", "lanches", "padaria", "mercado", "loja", "roupas", "cafe", "restaurante", "sorveteria", "pastel", "banco", "otica", "livraria", "pet", "academia", "conveniencia", "floricultura", "barbearia", "moda", "calcados", "eletro", "joalheria", "presentes", "doceria", "bistro", "pizzaria"]);
    function isShop(r) {
      if (!r || !r.shop) return false;
      if (/igreja|church|casa|res|museu|teatro|theatro/i.test(r.shop)) return false;
      return true;
    }
    function build() {
      const rows = Array.isArray(D.INTERIORS) ? D.INTERIORS : Object.values(D.INTERIORS || {});
      const M = Merger(), F = Merger();
      const glassC = [1, 1, 1], frameC = lin(0x2f3338), displayC = [lin(0xd8c7a3), lin(0x9c5a4a), lin(0x4b6a8a), lin(0xe9e2d0), lin(0x6b8a5a)];
      let count = 0;
      for (const r of rows) {
        if (!isShop(r) || count >= B.panes) continue;
        if (!(r.hx > 3 && r.hz > 2)) continue;
        const fs = r.fs || 1, nx = fs * r.s, nz = fs * r.c;     // normal da fachada
        const tx = nz, tz = -nx;                                 // tangente
        const fx = r.x + nx * (r.hz + .06), fz = r.z + nz * (r.hz + .06);
        const half = Math.min(r.hx - .4, 9);
        const door = 1.1;
        for (const side of [-1, 1]) {
          const w = Math.min(half - door, 4.2);
          if (w < 1.2) continue;
          const c0 = side * (door + .15), c1 = side * (door + .15 + w);
          const ax = fx + tx * c0, az = fz + tz * c0, bx = fx + tx * c1, bz = fz + tz * c1;
          const gy = Math.max(ground(ax, az, (r.y0 || 0) + 3), ground(bx, bz, (r.y0 || 0) + 3));
          if (!Number.isFinite(gy)) continue;
          const y0 = gy + .32, y1 = gy + 2.55;
          const id = panes.length;
          const vStart = M.count;
          M.quad([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], glassC, [nx, 0, nz]);
          // moldura de alumínio e balcão de exposição atrás do vidro
          const mx = (ax + bx) / 2, mz = (az + bz) / 2, ry = Math.atan2(tx, tz);
          F.box(mx, y0 - .12, mz, .1, .24, w + .1, frameC, ry);
          F.box(mx, y1 + .06, mz, .1, .12, w + .1, frameC, ry);
          F.box(ax, (y0 + y1) / 2, az, .1, y1 - y0, .08, frameC, ry);
          F.box(bx, (y0 + y1) / 2, bz, .1, y1 - y0, .08, frameC, ry);
          for (let k = 0; k < 3; k++) {
            const u = (k + .5) / 3, px = ax + (bx - ax) * u - nx * .5, pz = az + (bz - az) * u - nz * .5;
            F.box(px, y0 + .25 + rnd(.4), pz, .5, rnd(.4, 1.1), w / 3 * .6, pick(displayC), ry);
          }
          const pane = { id, ax, az, bx, bz, y0, y1, nx, nz, tx, tz, w, broken: false, brokenT: 0, v0: vStart, vN: 6, name: r.name };
          panes.push(pane);
          const k1 = Math.floor(ax / cell) + "," + Math.floor(az / cell), k2 = Math.floor(bx / cell) + "," + Math.floor(bz / cell);
          for (const k of new Set([k1, k2])) { if (!grid.has(k)) grid.set(k, []); grid.get(k).push(pane); }
          count++;
        }
      }
      geo = M.build();
      const glassMat = new T.StandardMaterial({ color: 0xa9cfe0, roughness: .06, metalness: .35, transparent: true, opacity: .32, depthWrite: false, envMapIntensity: 1.4, side: 2 });
      mesh = new T.Mesh(geo, glassMat);
      mesh.renderOrder = 2;
      mesh.name = "vida-vitrines";
      scene.add(mesh);
      frame = new T.Mesh(F.build(), vcMat("vc-frame", { roughness: .5, metalness: .4 }));
      frame.receiveShadow = true;
      frame.name = "vida-vitrines-molduras";
      scene.add(frame);
      shardGeo = new T.BufferGeometry();
      shardGeo.setAttribute("position", new T.BufferAttribute(sh.pos, 3));
      shardGeo.setDrawRange(0, 0);
      const sm = new T.StandardMaterial({ color: 0xcfe6f0, roughness: .05, metalness: .5, transparent: true, opacity: .7, side: 2, depthWrite: false });
      shardMesh = new T.Mesh(shardGeo, sm);
      shardMesh.frustumCulled = false;
      shardMesh.name = "vida-cacos";
      scene.add(shardMesh);
    }
    function setPane(p, visible) {
      const a = geo.attributes.position;
      if (!p.orig) p.orig = Array.from(a.array.slice(p.v0 * 3, (p.v0 + p.vN) * 3));
      for (let i = 0; i < p.vN; i++) {
        const j = (p.v0 + i) * 3;
        if (visible) { a.array[j] = p.orig[i * 3]; a.array[j + 1] = p.orig[i * 3 + 1]; a.array[j + 2] = p.orig[i * 3 + 2]; }
        else { a.array[j] = p.orig[0]; a.array[j + 1] = -50; a.array[j + 2] = p.orig[2]; }
      }
      a.needsUpdate = true;
    }
    function breakPane(p, push = 6, fromX, fromZ) {
      if (p.broken) return;
      p.broken = true; p.brokenT = 0;
      setPane(p, false);
      const n = Math.min(70, Math.round(p.w * 14));
      let dir = 1;
      if (fromX !== undefined) dir = ((fromX - p.ax) * p.nx + (fromZ - p.az) * p.nz) > 0 ? -1 : 1;
      for (let i = 0; i < n; i++) {
        const u = Math.random(), y = p.y0 + Math.random() * (p.y1 - p.y0);
        const x = p.ax + (p.bx - p.ax) * u, z = p.az + (p.bz - p.az) * u;
        const s = rnd(.06, .22);
        sh.list.push({ x, y, z, vx: p.nx * dir * rnd(1, push) + rnd(-1, 1), vy: rnd(-.5, 2.5), vz: p.nz * dir * rnd(1, push) + rnd(-1, 1),
          a: rnd(TAU), b: rnd(TAU), sa: rnd(-12, 12), sb: rnd(-12, 12), s, t: 0, life: rnd(5, 9), rest: false });
      }
      while (sh.list.length > shardsMax) sh.list.shift();
      const g = distGain(p.ax, p.az, 110);
      noiseBurst(.55, 2600, .55 * g, .6);
      for (let k = 0; k < 6; k++) ping(rnd(2400, 5200), rnd(.15, .5), .07 * g, rnd(.25));
      if (Math.random() < .7) say({ x: p.ax, y: p.y1, z: p.az }, pick(["Ó a vitrine!", "Tás tolo? Quebrou tudo!", "Chama a polícia, ó!", "Meu Deus do céu!", "Ixtepô, a loja!"]), 2.2);
    }
    function breakNear(x, z, r) {
      for (const p of panes) {
        if (p.broken) continue;
        const mx = (p.ax + p.bx) / 2, mz = (p.az + p.bz) / 2;
        if (dist2(mx, mz, x, z) < r * r) breakPane(p, 9, x, z);
      }
    }
    Glass.breakNear = breakNear;
    function update(dt) {
      if (!mesh) return;
      // colisão de veículos rápidos com as vitrines
      for (const car of D.traffic.cars) {
        if (car.isBoat || car.isHeli || car.isJet || car.speed < 5.5) continue;
        if (!near(car.pos.x, car.pos.z, 180)) continue;
        const yaw = car.yaw || 0, fx = Math.sin(yaw), fz = Math.cos(yaw);
        const L = car.t.L / 2, Wd = car.t.Wd / 2 + .25;
        const key = Math.floor(car.pos.x / cell) + "," + Math.floor(car.pos.z / cell);
        const cx = Math.floor(car.pos.x / cell), cz = Math.floor(car.pos.z / cell);
        for (let gx = cx - 1; gx <= cx + 1; gx++) for (let gz = cz - 1; gz <= cz + 1; gz++) {
          const list = grid.get(gx + "," + gz); if (!list) continue;
          for (const p of list) {
            if (p.broken) continue;
            // distância de pontos do carro ao segmento da vitrine
            for (const k of [1, 0, -1]) {
              const qx = car.pos.x + fx * L * k, qz = car.pos.z + fz * L * k;
              const vx = p.bx - p.ax, vz = p.bz - p.az, l2 = vx * vx + vz * vz;
              const u = clamp(((qx - p.ax) * vx + (qz - p.az) * vz) / l2, 0, 1);
              const ex = p.ax + vx * u - qx, ez = p.az + vz * u - qz;
              if (ex * ex + ez * ez < Wd * Wd && car.pos.y < p.y1 + 1) {
                breakPane(p, 4 + car.speed * .35, car.pos.x, car.pos.z);
                if (car.driver === "player") { try { D.hud()?.say?.(D.player.pos, pick(["Credo, a vitrine!", "Ó-lhó-lhó!", "Ixtepô!"]), 1.6); } catch {} }
                car.speed *= .86; car.vx *= .86; car.vz *= .86;
                break;
              }
            }
          }
        }
      }
      // cacos
      const out = sh.pos;
      let n = 0;
      for (let i = sh.list.length - 1; i >= 0; i--) {
        const s = sh.list[i];
        s.t += dt;
        if (s.t > s.life) { sh.list.splice(i, 1); continue; }
        if (!s.rest) {
          s.vy -= 14 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
          s.a += s.sa * dt; s.b += s.sb * dt;
          const g = ground(s.x, s.z, s.y + 1) + .02;
          if (s.y < g) { s.y = g; s.vy *= -.25; s.vx *= .4; s.vz *= .4; if (Math.abs(s.vy) < .5) { s.rest = true; s.a = Math.PI / 2; } }
        }
      }
      for (const s of sh.list) {
        if (n >= shardsMax) break;
        const ca = Math.cos(s.a), sa = Math.sin(s.a), cb = Math.cos(s.b), sb = Math.sin(s.b), k = s.s;
        const v = [[0, k, 0], [k * .8, -k * .5, 0], [-k * .7, -k * .6, 0]];
        for (const [x0, y0, z0] of v) {
          const x1 = x0 * cb + z0 * sb, z1 = -x0 * sb + z0 * cb;
          const y2 = y0 * ca - z1 * sa, z2 = y0 * sa + z1 * ca;
          out[n * 3] = s.x + x1; out[n * 3 + 1] = s.y + y2; out[n * 3 + 2] = s.z + z2; n++;
        }
      }
      shardGeo.setDrawRange(0, n);
      shardGeo.attributes.position.needsUpdate = n > 0 || sh.wasActive;
      sh.wasActive = n > 0;
      if (n) shardGeo.computeVertexNormals();
      // vitrine reposta pela loja quando ninguém está olhando
      for (const p of panes) {
        if (!p.broken) continue;
        p.brokenT += dt;
        if (p.brokenT > 50 && !near(p.ax, p.az, 70)) { p.broken = false; setPane(p, true); }
      }
    }
    build();
    return { name: "vitrines", update, panes, breakNear, breakPane };
  }

  /* =====================================================================
     3. Emergência: Bombeiros e SAMU com rota pelo grafo de vias
     ===================================================================== */
  const Emergency = {};
  function EmergencySystem() {
    const units = [];
    let lastAmb = -99;
    const lightMats = { r: null, b: null };

    function edgePoint(e, dir, s, off) {
      if (e.eixo) return window.MTAIlha.faixa(e, dir, s, off);   // ruas com curva (Floripa)
      if (dir > 0) return { x: e.a.x + e.dx * s - e.dz * off, z: e.a.z + e.dz * s + e.dx * off };
      const r = e.len - s;
      return { x: e.a.x + e.dx * r + e.dz * off, z: e.a.z + e.dz * r - e.dx * off };
    }
    function nearestEdge(x, z, drivable = true) {
      if (x > 1e4 && window.MTAIlhaSocorro) return window.MTAIlhaSocorro.rua(x, z);
      let best = null, bd = 1e18;
      for (const e of D.EDGES) {
        if (drivable && e.st === "calcadao") continue;
        const vx = e.b.x - e.a.x, vz = e.b.z - e.a.z, l2 = vx * vx + vz * vz || 1;
        const u = clamp(((x - e.a.x) * vx + (z - e.a.z) * vz) / l2, 0, 1);
        const d = dist2(x, z, e.a.x + vx * u, e.a.z + vz * u);
        if (d < bd) { bd = d; best = { e, s: u * e.len, d: Math.sqrt(d) }; }
      }
      return best;
    }
    // Dijkstra a partir do incidente: distância real pela via até cada nó
    function field(target) {
      const dist = new Map(), next = new Map(), open = [];
      const seed = (n, d) => { dist.set(n, d); next.set(n, null); open.push(n); };
      seed(target.e.a, target.s); seed(target.e.b, target.e.len - target.s);
      while (open.length) {
        let bi = 0;
        for (let i = 1; i < open.length; i++) if (dist.get(open[i]) < dist.get(open[bi])) bi = i;
        const n = open.splice(bi, 1)[0], dn = dist.get(n);
        if (dn > 900) continue;
        for (const e of n.edges || []) {
          if (e.st === "calcadao") continue;
          const m = e.a === n ? e.b : e.a, dm = dn + e.len;
          if (!dist.has(m) || dm < dist.get(m)) { dist.set(m, dm); next.set(m, { n, e }); if (!open.includes(m)) open.push(m); }
        }
      }
      return { dist, next };
    }
    function lane(e) { if (e.eixo) return e.oneway ? 0 : Math.min(.8, e.w / 4); return e.median ? 5.4 : e.w / 4; }
    function buildPath(spawn, target, F) {
      const path = [];
      const add = (e, dir, s0, s1) => {
        const off = lane(e), v = Math.min(e.speed * 1.35, 22);
        for (let s = s0; s < s1; s += 7) { const p = edgePoint(e, dir, s, off); p.v = v; path.push(p); }
      };
      const sameEdge = spawn.e === target.e;
      let n = spawn.dir > 0 ? spawn.e.b : spawn.e.a;
      if (!sameEdge) {
        add(spawn.e, spawn.dir, spawn.s, spawn.e.len - 4);
        let guard = 0;
        while (F.next.get(n) && guard++ < 80) {
          const { n: m, e } = F.next.get(n);
          add(e, e.a === n ? 1 : -1, 4, e.len - 4);
          n = m;
        }
      }
      const dirT = sameEdge ? spawn.dir : n === target.e.a ? 1 : -1;
      const sT = dirT > 0 ? target.s : target.e.len - target.s;
      add(target.e, dirT, sameEdge ? spawn.s : 4, Math.max(5, sT - 6));
      const n0 = path.length;
      for (let k = 1; k <= 5 && n0 - k >= 0; k++) path[n0 - k].v = Math.min(path[n0 - k].v, 1.5 + k * 1.8);
      return { path, e: target.e, dir: dirT, s: sT, goal: path[n0 - 1] };
    }
    function lightBar(car, colors) {
      lightMats.r ??= new T.StandardMaterial({ color: 0x400000, emissive: 0xff1010, emissiveIntensity: 2.5 });
      lightMats.b ??= new T.StandardMaterial({ color: 0x000040, emissive: 0x2050ff, emissiveIntensity: 2.5 });
      const fire = car.t.fire;
      const g = new T.Box(fire ? .237 : .42, fire ? .077 : .14, fire ? .208 : .2);
      const bars = [];
      const H = car.t.H, L = car.t.L;
      for (const [i, c] of colors.entries()) {
        const m = new T.Mesh(g, c === "r" ? lightMats.r.clone() : lightMats.b.clone());
        m.position.set((i - (colors.length - 1) / 2) * (fire ? .251 : .46), H + (fire ? .128 : .08), fire ? car.t.cab.zFT - .24 : L * .12);
        car.chassis.add(m);
        bars.push(m);
      }
      return bars;
    }
    function decorateAmbulance(car) {
      const M = Merger();
      const L = car.t.L, Wd = car.t.Wd, H = car.t.H;
      const red = lin(0xd8261f), org = lin(0xf28c1c);
      for (const s of [-1, 1]) {
        M.box(s * (Wd / 2 + .012), H * .5, 0, .02, .16, L * .92, red);
        M.box(s * (Wd / 2 + .014), H * .38, 0, .02, .06, L * .92, org);
        M.box(s * (Wd / 2 + .016), H * .7, -L * .12, .02, .42, .12, red);
        M.box(s * (Wd / 2 + .016), H * .7, -L * .12, .02, .12, .42, red);
      }
      const deco = new T.Mesh(M.build(), vcMat("vc-emerg", { roughness: .5 }));
      deco.position.y = 0;
      car.chassis.add(deco);
    }
    function spawnUnit(kind, x, z, info) {
      const target = nearestEdge(x, z);
      if (!target) return null;
      // ponto de partida: 110–280 m do incidente pela via, fora da vista
      const F = field(target);
      const cands = (x > 1e4 && window.MTAIlhaSocorro ? window.MTAIlhaSocorro.trechos(x, z) : D.EDGES).filter(e => e.st !== "calcadao" && e.len > 20 && (F.dist.has(e.a) || F.dist.has(e.b)));
      let spawn = null;
      for (let i = 0; i < 120 && !spawn; i++) {
        const e = pick(cands); if (!e) break;
        const s = rnd(6, e.len - 6);
        // segue no sentido que leva ao incidente
        const viaB = (e.len - s) + (F.dist.get(e.b) ?? 1e9), viaA = s + (F.dist.get(e.a) ?? 1e9);
        const dir = viaB < viaA ? 1 : -1, road = Math.min(viaA, viaB);
        const sd = dir > 0 ? s : e.len - s;
        const p = edgePoint(e, dir, sd, lane(e));
        if (road < 110 || road > 280) continue;
        if (near(p.x, p.z, 60)) continue;
        if (inView(p.x, ground(p.x, p.z) + 1, p.z) && near(p.x, p.z, 150)) continue;
        spawn = { e, s: sd, dir, p };
      }
      if (!spawn) return null;
      const plan = buildPath(spawn, target, F);
      if (!plan || plan.path.length < 2) return null;
      const key = kind === "fogo" ? "bombeiros" : "samu";
      const e = spawn.e, yaw = Math.atan2(spawn.dir * e.dx, spawn.dir * e.dz);
      const car = D.traffic.addCar(key, spawn.p.x, spawn.p.z, yaw, { persistent: true });
      car.pos.y = ground(spawn.p.x, spawn.p.z) + .5;
      car.driver = "npc";
      car.ai = { e: plan.e, dir: plan.dir, s: plan.s + 20, off: lane(plan.e), path: plan.path, cruise: 14, stuck: 0, rev: 0, honk: 0, wait: 0, angry: 0 };
      if (kind === "samu") decorateAmbulance(car);
      const bars = lightBar(car, kind === "fogo" ? Array(7).fill("r") : ["r", "b", "r"]);
      const u = { kind, car, bars, tx: x, tz: z, info, state: "go", t: 0, crew: [], siren: null, goal: plan.goal };
      units.push(u);
      msg(kind === "fogo" ? "🚒 <b>Bombeiros</b> a caminho!" : "🚑 <b>SAMU 192</b> a caminho!", 2.5);
      return u;
    }
    function siren(u, volume) {
      const a = volume > 0 ? audioOut() : null;
      if (!a) {
        if (!u.siren) return;
        const { o, g, lfo, lg, f } = u.siren;
        o.stop(); lfo.stop();
        for (const node of [o, g, lfo, lg, f]) node.disconnect();
        u.siren = null;
        return;
      }
      if (!u.siren) {
        const o = a.ctx.createOscillator(), g = a.ctx.createGain(), lfo = a.ctx.createOscillator(), lg = a.ctx.createGain();
        o.type = "sawtooth"; o.frequency.value = 900; lfo.frequency.value = u.kind === "fogo" ? .35 : 1.6; lg.gain.value = u.kind === "fogo" ? 380 : 260;
        const f = a.ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 1800;
        lfo.connect(lg); lg.connect(o.frequency); o.connect(f); f.connect(g); g.connect(a.out); g.gain.value = 0;
        o.start(); lfo.start();
        u.siren = { o, g, lfo, lg, f };
      }
      u.siren.g.gain.setTargetAtTime(volume, a.ctx.currentTime, .07);
    }
    function deployCrew(u) {
      const car = u.car;
      const look = u.kind === "fogo" ? { shirt: 0x2f2b25, hat: "cap", athletic: true } : { shirt: 0xf07e1c, hat: null };
      for (let i = 0; i < 2; i++) {
        try {
          const H = D.makeActor(4200 + Math.floor(rnd(9999)), look);
          const side = i ? 1 : -1;
          const yaw = car.yaw || 0;
          const x = car.pos.x + Math.cos(yaw) * side * 1.8 + Math.sin(yaw) * (2 - i * 1.5);
          const z = car.pos.z - Math.sin(yaw) * side * 1.8 + Math.cos(yaw) * (2 - i * 1.5);
          H.root.position.set(x, ground(x, z), z);
          scene.add(H.root);
          u.crew.push({ H, x, z });
        } catch {}
      }
    }
    function report(kind, x, z, info) {
      if (!near(x, z, 320)) return;
      if (units.some(u => u.kind === kind && u.state !== "leave" && dist2(u.tx, u.tz, x, z) < 40 * 40)) return;
      if (units.filter(u => u.kind === kind).length >= (kind === "fogo" ? Math.max(1, B.fires - 1) : 1)) return;
      if (kind === "samu") { if (time - lastAmb < 45) return; lastAmb = time; }
      spawnUnit(kind, x, z, info);
    }
    Emergency.report = report;
    function update(dt) {
      const flash = Math.sin(time * 14) > 0;
      for (let i = units.length - 1; i >= 0; i--) {
        const u = units[i], car = u.car;
        u.t += dt;
        if (!D.traffic.cars.includes(car)) { siren(u, 0); for (const c of u.crew) { scene.remove(c.H.root); c.H.dispose?.(); } units.splice(i, 1); continue; }
        for (const [k, m] of u.bars.entries()) m.material.emissiveIntensity = (k % 2 === 0) === flash ? 3.2 : .15;
        const d = Math.sqrt(dist2(car.pos.x, car.pos.z, u.tx, u.tz));
        if (u.state === "go") {
          const dg = u.goal ? Math.sqrt(dist2(car.pos.x, car.pos.z, u.goal.x, u.goal.z)) : 1e9;
          u.stuckT = Math.abs(car.speed || 0) < .6 && u.t > 4 ? (u.stuckT || 0) + dt : 0;
          // travado atrás de carros: ultrapassa pela faixa contrária com a sirene ligada
          if (u.stuckT > 1.8 && !u.overtook && car.ai?.path?.length > 2 && d > 30) {
            u.overtook = true; u.stuckT = 0;
            const P0 = car.ai.path;
            for (let k = 0; k < P0.length; k++) {
              const a = P0[Math.max(0, k - 1)], b = P0[Math.min(P0.length - 1, k + 1)];
              const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
              const lado = u.tx > 1e4 ? 2.6 : 6.2;
              P0[k].x += dz / l * lado; P0[k].z -= dx / l * lado;
            }
            car.ai.angry = 0; car.ai.wait = 0;
          }
          if (d < 15 || dg < 9 || (u.stuckT > 2.5 && d < (u.tx > 1e4 ? 45 : 120)) || (u.t > 70 && d < 60)) {
            u.state = "work"; u.t = 0;
            car.ai = null; car.driver = null;
            deployCrew(u);
          } else if (u.t > 95) { u.state = "leave"; }
        } else if (u.state === "work") {
          car.speed *= .9; car.vx *= .9; car.vz *= .9;
          let ready = 0;
          for (const [ci, c] of u.crew.entries()) {
            const yaw = Math.atan2(u.tx - c.x, u.tz - c.z);
            const dc = Math.sqrt(dist2(c.x, c.z, u.tx, u.tz));
            c.H.root.rotation.set(0, yaw, 0);
            const stop = (u.kind === "fogo" ? 6.5 : 1.6) + ci * 1.2;
            if (dc > stop) {
              const v = 3.4;
              c.x += Math.sin(yaw) * v * dt; c.z += Math.cos(yaw) * v * dt;
              c.H.root.position.set(c.x, ground(c.x, c.z), c.z);
              c.H.pose(dt, { mode: "walk", speed: v });
              continue;
            }
            ready++;
            c.H.pose(dt, { mode: u.kind === "fogo" ? "fish" : "talk", speed: 0 });
            if (u.kind === "fogo" && Math.random() < dt * 40) {
              const hx = c.x + Math.sin(yaw) * .7, hz = c.z + Math.cos(yaw) * .7, hy = ground(c.x, c.z) + 1.1;
              const dx = u.tx - hx, dz = u.tz - hz, l = Math.hypot(dx, dz) || 1;
              W.smoke?.spawn(hx, hy, hz, dx / l * 11 + rnd(-.6, .6), 3.2 + rnd(-.4, .4), dz / l * 11 + rnd(-.6, .6), rnd(.8, 1.2), .25, 1.3, .8, .9, 1, .75, 9, .2);
            }
          }
          if (ready === u.crew.length) u.workT = (u.workT || 0) + dt;
          if (u.workT > 6.5 || u.t > 60) {
            if (u.kind === "fogo" && u.info) {
              const st = Vida.destruction?.state.get(u.info);
              if (st) st.extinguished = true;
              say(car.pos, pick(["Fogo apagado, ó!", "Tá controlado!", "Ninguém se machucou, graças a Deus!"]), 2.4);
            } else if (u.kind === "samu") say(car.pos, pick(["Vamo levar pro Regional!", "Tá respirando, calma!", "Segura firme, meu filho!"]), 2.4);
            u.state = "leave"; u.t = 0;
            for (const c of u.crew) { scene.remove(c.H.root); c.H.dispose?.(); }
            u.crew = [];
          }
        } else if (u.state === "leave") {
          if (!car.ai && car.driver !== "player") {
            const ne = nearestEdge(car.pos.x, car.pos.z);
            if (ne) {
              car.driver = "npc";
              const dir = !ne.e.eixo || ne.e.oneway === 1 || Math.sin(car.yaw) * ne.e.dx + Math.cos(car.yaw) * ne.e.dz >= 0 ? 1 : -1;
              car.ai = { e: ne.e, dir, s: dir > 0 ? ne.s : ne.e.len - ne.s, off: ne.e.eixo ? ne.e.w / 4 : lane(ne.e), path: [], cruise: 10, stuck: 0, rev: 0, honk: 0, wait: 0, angry: 0 };
              try { D.traffic.extendPath(car.ai); } catch {}
            }
          }
          car.persistent = false;
        }
        const range = u.kind === "samu" ? 65 : 105;
        const gain = u.kind === "samu" ? .034 : .05;
        const falloff = u.state === "go" ? distGain(car.pos.x, car.pos.z, range) : 0;
        siren(u, gain * falloff * falloff);
      }
      // atropelamento de pedestres chama o SAMU
      for (const p of D.traffic.peds) {
        if (p.state === "down" && !p.vidaSamu && p.t < .3 && near(p.pos.x, p.pos.z, 120)) {
          p.vidaSamu = true;
          if (D.player.mode === "car" && Math.sqrt(dist2(p.pos.x, p.pos.z, P().x, P().z)) < 14) report("samu", p.pos.x, p.pos.z);
        }
      }
    }
    return { name: "emergencia", update, units, report };
  }

  /* =====================================================================
     4. Aves: gaivotas (andam, bicam, voam em bando) e urubus planando
     ===================================================================== */
  function Birds() {
    // modelo de ave: corpo em losango, cauda, asa interna e externa
    function template(sp) {
      const s = sp.size;
      const T0 = [];
      const add = (a, b, c, col, seg) => T0.push({ v: [a, b, c], col, seg });
      const n = [0, .02, .36 * s], tl = [0, .03, -.3 * s], l = [-.07 * s, 0, .02], r = [.07 * s, 0, .02], up = [0, .085 * s, .03], dn = [0, -.07 * s, .02];
      const body = sp.body, belly = sp.belly, wing = sp.wing, tip = sp.tip, beak = sp.beak;
      add(n, l, up, body, 0); add(n, up, r, body, 0); add(n, dn, l, belly, 0); add(n, r, dn, belly, 0);
      add(tl, up, l, body, 0); add(tl, r, up, body, 0); add(tl, l, dn, belly, 0); add(tl, dn, r, belly, 0);
      add([0, .01, .36 * s], [-.025, .0, .45 * s], [.025, .0, .45 * s], beak, 0);
      add([0, .03, -.26 * s], [-.09 * s, .02, -.42 * s], [.09 * s, .02, -.42 * s], sp.tail, 0);
      for (const side of [-1, 1]) {
        const sh0 = [side * .05 * s, .03, .1 * s], sh1 = [side * .05 * s, .03, -.08 * s];
        const el0 = [side * .36 * s, .03, .06 * s], el1 = [side * .36 * s, .03, -.12 * s];
        const tipP = [side * .7 * s, .03, -.16 * s];
        add(sh0, el0, el1, wing, 1); add(sh0, el1, sh1, wing, 1);
        add(el0, tipP, el1, tip, 2);
      }
      for (const t of T0) if (t.v[0][0] < 0 && t.seg) { /* lado esquerdo já orientado */ }
      return T0;
    }
    const species = {
      gull: { size: 1.25, body: lin(0xf4f4f1), belly: lin(0xffffff), wing: lin(0xaab3bb), tip: lin(0x1c1d20), beak: lin(0xf2c230), tail: lin(0xf0f0ee), speed: 9, flap: 7, glide: .55 },
      vulture: { size: 1.75, body: lin(0x141416), belly: lin(0x1d1d20), wing: lin(0x19191b), tip: lin(0x8f9094), beak: lin(0x5a5a5e), tail: lin(0x151517), speed: 7, flap: 3.2, glide: .9 },
    };
    const sys = {};
    for (const [key, sp] of Object.entries(species)) {
      const tpl = template(sp);
      const max = key === "gull" ? B.gulls : B.vultures;
      const vpb = tpl.length * 3;
      const pos = new Float32Array(max * vpb * 3), col = new Float32Array(max * vpb * 3), nor = new Float32Array(max * vpb * 3);
      for (let b = 0; b < max; b++) for (let i = 0; i < tpl.length; i++) for (let k = 0; k < 3; k++) {
        const j = ((b * tpl.length + i) * 3 + k) * 3;
        col[j] = tpl[i].col[0]; col[j + 1] = tpl[i].col[1]; col[j + 2] = tpl[i].col[2];
        nor[j + 1] = 1;
      }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(pos, 3));
      g.setAttribute("color", new T.BufferAttribute(col, 3));
      g.setAttribute("normal", new T.BufferAttribute(nor, 3));
      g.setDrawRange(0, 0);
      const m = new T.Mesh(g, new T.StandardMaterial({ vertexColors: true, roughness: .9, side: 2 }));
      m.frustumCulled = false; m.castShadow = false; m.name = "vida-aves-" + key;
      scene.add(m);
      sys[key] = { sp, tpl, max, vpb, pos, g, m, birds: [] };
    }
    // pontos de pouso: faixa de areia e calçadas da orla perto da água
    function sandSpots(anchors, minH = .12, maxH = 3) {
      const out = [];
      for (const [x, z] of anchors) {
        let found = 0;
        for (let r = 6; r < 220 && found < 3; r += 9) for (let a = 0; a < 18 && found < 3; a++) {
          const px = x + Math.cos(a / 18 * TAU + r) * r, pz = z + Math.sin(a / 18 * TAU + r) * r;
          const h = sea(px, pz);
          if (h > minH && h < maxH) {
            let wet = false;
            for (let b = 0; b < 6; b++) if (sea(px + Math.cos(b) * 22, pz + Math.sin(b) * 22) < -.3) wet = true;
            if (wet && !out.some(o => dist2(o[0], o[1], px, pz) < 30 * 30)) { out.push([px, pz]); found++; }
          }
        }
      }
      return out;
    }
    const mk = W.markers || {};
    const beach = [[-20, -420], [-100, -420], [-130, -300], [265, -1130], [690, -1460], [300, -1395], [905, 120], [900, 0], [860, 860], [1060, 860],
      [-417, 384], [-560, 502], [720, 1210], [760, 1180], [862, 1236], [700, 1350], [333, 1005], [32, -678], [1007, -1093], [982, -392], [635, -300], [108, -1342]];
    let gullSpots = sandSpots(beach);
    if (mk.mercado) gullSpots.push([mk.mercado.x, mk.mercado.z]);
    if (mk.trapiche) gullSpots.push([mk.trapiche.x, mk.trapiche.z]);
    if (!gullSpots.length) gullSpots = beach;
    const thermals = [[300, 140], [476, -66], [212, 742], [600, 600], [-760, 640], [150, -900], [760, 1100], mk.mercado ? [mk.mercado.x, mk.mercado.z] : [55, 200]];
    const perches = [mk.mercado, mk.pantano, mk.armacao, mk.ribeirao, mk.trapiche].filter(Boolean).map(m => [m.x, m.z]);

    function newBird(kind, home) {
      const sp = sys[kind].sp;
      const [hx, hz] = home;
      const ground0 = ground(hx, hz);
      const walking = kind === "gull" ? Math.random() < .55 : Math.random() < .25;
      const b = {
        kind, hx, hz, x: hx + rnd(-14, 14), z: hz + rnd(-14, 14), y: 0, yaw: rnd(TAU), pitch: 0, roll: 0,
        state: walking ? "walk" : "fly", t: rnd(10), phase: rnd(TAU), fold: walking ? 1 : 0,
        cx: hx + rnd(-30, 30), cz: hz + rnd(-30, 30), rad: kind === "gull" ? rnd(14, 38) : rnd(30, 70),
        alt: kind === "gull" ? rnd(7, 24) : rnd(45, 95), dirSpin: Math.random() < .5 ? 1 : -1, speed: sp.speed * rnd(.85, 1.15),
        wx: 0, wz: 0, wt: 0, peck: 0, ang: rnd(TAU),
      };
      b.y = walking ? ground(b.x, b.z) : ground0 + b.alt;
      if (walking && sea(b.x, b.z) < .05) { b.state = "fly"; b.fold = 0; b.y = ground0 + b.alt; }
      return b;
    }
    function ensure(kind, want, spots) {
      const S = sys[kind];
      const px = P().x, pz = P().z;
      for (let i = S.birds.length - 1; i >= 0; i--) {
        const b = S.birds[i];
        if (dist2(b.hx, b.hz, px, pz) > 420 * 420) S.birds.splice(i, 1);
      }
      if (S.birds.length >= want) return;
      const nearSpots = spots.filter(([x, z]) => dist2(x, z, px, pz) < 400 * 400);
      if (!nearSpots.length) return;
      for (let k = 0; k < 12 && S.birds.length < want; k++) S.birds.push(newBird(kind, pick(nearSpots)));
    }
    function scare(b) {
      const p = P();
      const d2 = dist2(b.x, b.z, p.x, p.z);
      const car = D.player.mode === "car" && D.player.car;
      const r = car ? 16 + Math.abs(car.speed || 0) * .6 : 7.5;
      return d2 < r * r;
    }
    let cryT = 0;
    function step(b, dt, kind) {
      const sp = sys[kind].sp;
      b.t += dt;
      if (b.state === "walk") {
        b.fold = Math.min(1, b.fold + dt * 2);
        b.wt -= dt;
        if (b.wt <= 0) { b.wt = rnd(1.5, 4.5); b.ang = rnd(TAU); b.wv = Math.random() < .35 ? 0 : rnd(.35, .8); }
        const v = b.wv || 0;
        let nx = b.x + Math.sin(b.ang) * v * dt, nz = b.z + Math.cos(b.ang) * v * dt;
        if (dist2(nx, nz, b.hx, b.hz) > 26 * 26) b.ang = Math.atan2(b.hx - b.x, b.hz - b.z);
        else if (sea(nx, nz) > .02 || kind === "vulture") { b.x = nx; b.z = nz; }
        else b.ang += Math.PI;
        b.yaw += ((b.ang - b.yaw + Math.PI * 3) % TAU - Math.PI) * Math.min(1, dt * 4);
        b.y = ground(b.x, b.z, b.y + 2) + (v ? Math.abs(Math.sin(b.t * 9)) * .03 : 0);
        b.peck = v ? 0 : Math.max(0, Math.sin(b.t * 2.3 + b.phase)) ** 6 * .7;
        b.pitch = b.peck; b.roll = 0;
        if (scare(b)) { b.state = "takeoff"; b.t = 0; b.alt = rnd(8, 22) + (kind === "vulture" ? 30 : 0); b.ang = Math.atan2(b.x - P().x, b.z - P().z); if (kind === "gull" && cryT <= 0) { cryT = 1.2; D.audio?.gull?.(.12 * distGain(b.x, b.z, 60) + .02); } }
        else if (Math.random() < dt * (kind === "gull" ? .012 : .006)) { b.state = "takeoff"; b.t = 0; }
        b.phase += dt * 2;
      } else if (b.state === "takeoff") {
        b.fold = Math.max(0, b.fold - dt * 5);
        b.phase += dt * sp.flap * 1.8;
        b.x += Math.sin(b.ang) * 6 * dt; b.z += Math.cos(b.ang) * 6 * dt;
        b.y += 4.5 * dt; b.yaw = b.ang; b.pitch = -.35;
        if (b.t > 2.4) { b.state = "fly"; b.t = 0; b.cx = b.x + rnd(-25, 25); b.cz = b.z + rnd(-25, 25); }
      } else if (b.state === "fly") {
        b.fold = Math.max(0, b.fold - dt * 3);
        const omega = b.speed / b.rad * b.dirSpin;
        const a = Math.atan2(b.x - b.cx, b.z - b.cz) + omega * dt;
        const tx = b.cx + Math.sin(a) * b.rad, tz = b.cz + Math.cos(a) * b.rad;
        const vx = (tx - b.x) / dt, vz = (tz - b.z) / dt;
        const yawT = Math.atan2(vx, vz);
        b.yaw += ((yawT - b.yaw + Math.PI * 3) % TAU - Math.PI) * Math.min(1, dt * 5);
        b.x = tx; b.z = tz;
        const gy = ground(b.cx, b.cz) + b.alt + Math.sin(b.t * .4 + b.phase) * 3;
        b.y += (Math.max(gy, sea(b.x, b.z) > 0 ? ground(b.x, b.z, b.y) + 4 : 2) - b.y) * Math.min(1, dt * .8);
        b.roll = -b.dirSpin * clamp(b.speed * b.speed / b.rad / 25, 0, .6);
        b.pitch = 0;
        const flapping = Math.sin(b.t * .35 + b.phase) > sp.glide - .5;
        b.phase += dt * (flapping ? sp.flap : 0);
        // centro do círculo deriva; às vezes pousa
        b.cx += (b.hx - b.cx) * dt * .02 + Math.sin(b.t * .05) * dt * 1.5;
        b.cz += (b.hz - b.cz) * dt * .02 + Math.cos(b.t * .05) * dt * 1.5;
        if (kind === "gull" && b.t > 25 && Math.random() < dt * .05) { b.state = "land"; b.t = 0; b.lx = b.hx + rnd(-15, 15); b.lz = b.hz + rnd(-15, 15); }
        if (kind === "vulture" && b.perch && b.t > 40 && Math.random() < dt * .02) { b.state = "land"; b.t = 0; b.lx = b.hx + rnd(-6, 6); b.lz = b.hz + rnd(-6, 6); }
      } else if (b.state === "land") {
        const gy = ground(b.lx, b.lz);
        const dx = b.lx - b.x, dz = b.lz - b.z, d = Math.hypot(dx, dz);
        const v = Math.max(2, Math.min(b.speed, d));
        b.yaw = Math.atan2(dx, dz);
        b.x += dx / (d || 1) * v * dt; b.z += dz / (d || 1) * v * dt;
        b.y += (gy - b.y) * Math.min(1, dt * (d < 8 ? 2.5 : .6));
        b.phase += dt * sp.flap * (d < 6 ? 1.6 : .4);
        b.pitch = .25;
        if (d < .6 && b.y - gy < .3) { b.state = sea(b.x, b.z) > .02 || kind === "vulture" ? "walk" : "fly"; b.t = 0; b.hx = b.x; b.hz = b.z; }
        if (b.t > 14) { b.state = "fly"; b.t = 0; }
      }
    }
    function write(S, i, b) {
      const tpl = S.tpl, out = S.pos;
      const cy = Math.cos(b.yaw), sy = Math.sin(b.yaw), cp = Math.cos(b.pitch), spp = Math.sin(b.pitch), cr = Math.cos(b.roll), sr = Math.sin(b.roll);
      const flap = Math.sin(b.phase) * .75 * (1 - b.fold), flap2 = Math.sin(b.phase - .6) * .9 * (1 - b.fold);
      const cf = Math.cos(flap), sf = Math.sin(flap), cf2 = Math.cos(flap2), sf2 = Math.sin(flap2);
      const sc = S.sp.size;
      let j = i * S.vpb * 3;
      for (const t of tpl) for (const v of t.v) {
        let x = v[0], y = v[1], z = v[2];
        if (t.seg) {
          const side = Math.sign(x), ax = Math.abs(x), xe = .36 * sc;
          if (t.seg === 1 || ax <= xe + 1e-4) { y += ax * sf; x = side * ax * cf; }
          else { const o = ax - xe; y += xe * sf + o * sf2; x = side * (xe * cf + o * cf2); }
          if (b.fold > 0) { const k = b.fold; x *= 1 - .86 * k; z -= ax * .45 * k; y = y * (1 - k) + (.07 * sc) * k; }
        }
        // rolagem (z), arfagem (x), guinada (y)
        let x1 = x * cr - y * sr, y1 = x * sr + y * cr;
        let y2 = y1 * cp - z * spp, z2 = y1 * spp + z * cp;
        out[j++] = b.x + x1 * cy + z2 * sy;
        out[j++] = b.y + y2;
        out[j++] = b.z - x1 * sy + z2 * cy;
      }
    }
    let ensureT = 0;
    function update(dt) {
      cryT -= dt;
      ensureT -= dt;
      if (ensureT <= 0) {
        ensureT = 1.5;
        ensure("gull", Math.round(B.gulls * density), gullSpots);
        ensure("vulture", Math.round(B.vultures * density), [...thermals, ...perches]);
        for (const b of sys.vulture.birds) if (b.perch === undefined) { b.perch = perches.some(([x, z]) => dist2(x, z, b.hx, b.hz) < 50 * 50); if (!b.perch) { b.state = "fly"; b.fold = 0; } }
      }
      const cx = camPos().x, cz = camPos().z;
      for (const S of Object.values(sys)) {
        let n = 0;
        const kind = S === sys.gull ? "gull" : "vulture";
        for (const b of S.birds) {
          const d2 = dist2(b.x, b.z, cx, cz);
          if (d2 > 380 * 380) continue;
          step(b, d2 > 200 * 200 ? dt : dt, kind);
          if (n < S.max) write(S, n++, b);
        }
        S.g.setDrawRange(0, n * S.vpb);
        S.g.attributes.position.needsUpdate = true;
        S.m.visible = n > 0;
      }
    }
    return { name: "aves", update, sys, gullSpots };
  }

  /* =====================================================================
     5. Gatos e cães de rua (quadrúpedes articulados com marcha diagonal)
     ===================================================================== */
  function Pets() {
    const list = [];
    const geos = {};
    function g(key, make) { return geos[key] ??= make(); }
    const catCoats = [[0xe8ad6c, 0xf6e6cf], [0x2c2c2f, 0x2c2c2f], [0xaeb0b4, 0xe8e8e6], [0xf4f1ea, 0xf4f1ea], [0x333335, 0xf4f4f2], [0xb08a64, 0x4a3a2c]];
    const breeds = [
      { name: "Vira-lata caramelo", shoulder: .48, length: .52, width: .98, head: .96, muzzle: .94, ears: "fold", tail: .32, coat: [0xad6a35, 0xe8b67b, 0x774726] },
      { name: "Labrador", shoulder: .56, length: .62, width: 1.28, head: 1.18, muzzle: .95, ears: "drop", tail: .40, coat: [0xd7a668, 0xf0d6a4, 0xb88445] },
      { name: "Pastor-alemão", shoulder: .62, length: .65, width: 1.04, head: 1.06, muzzle: 1.25, ears: "point", tail: .43, saddle: true, coat: [0xb78351, 0xd6a374, 0x302924] },
      { name: "Beagle", shoulder: .36, length: .46, width: .94, head: .88, muzzle: .72, ears: "long", tail: .25, saddle: true, whiteTip: true, coat: [0xa85f32, 0xf4e8d4, 0x342921] },
      { name: "Dachshund", shoulder: .23, length: .59, width: .74, head: .76, muzzle: 1.0, ears: "long", tail: .30, coat: [0x66351f, 0xa9663b, 0x40241a] },
      { name: "Lulu da Pomerânia", shoulder: .254, length: .312, width: .82, head: .73, muzzle: .58, ears: "point", tail: .28, groom: "ruff", coat: [0xc77738, 0xf1c593, 0x9a542c] },
      { name: "Maltês", shoulder: .222, length: .318, width: .69, head: .67, muzzle: .57, ears: "long", tail: .255, groom: "silky", coat: [0xf1ece1, 0xfff9ed, 0xded2c1] },
    ];
    let nextBreed = Math.floor(rnd(breeds.length));
    const detailedBreeds = {
      "Labrador": "cao-labrador", "Pastor-alemão": "cao-pastor", "Beagle": "cao-beagle",
      "Dachshund": "cao-dachshund", "Lulu da Pomerânia": "cao-lulu", "Maltês": "cao-maltes",
    };

    function build(kind) {
      const cat = kind === "cat";
      const breed = cat ? null : breeds[nextBreed++ % breeds.length];
      const s = cat ? rnd(.95, 1.08) : rnd(.94, 1.07);
      const [main, light, accent = main] = cat ? pick(catCoats) : breed.coat;
      const fur = color => {
        const key = "pet-coat-" + color;
        if (!matCache.has(key)) {
          const material = mat(key, { color, roughness: .93 });
          if (window.MTAPeople) window.MTAPeople.coatMaterial(material);
        }
        return matCache.get(key);
      };
      const mMain = fur(main), mLight = fur(light), mAccent = fur(accent);
      const mDark = mat("pet-dark", { color: 0x121212, roughness: .35 });
      const mNose = mat(cat ? "cat-nose" : "dog-nose", { color: cat ? 0xd99a9a : 0x241b19, roughness: .45 });
      const root = new T.Group();
      const body = new T.Group();
      root.name = breed?.name ?? "Gato";
      root.add(body);
      const sph = g("sph", () => new T.Sphere(.5, 14, 10));
      const cyl = g("cyl", () => new T.Cylinder(.42, .5, 1, 9));
      const cone = g("cone", () => new T.Cone(.5, 1, 8));
      const detail = [];
      const coat = g("fur-tuft", () => window.MTAPeople?.furTuft(T.Sphere) ?? sph);
      const add = (parent, geo, material, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => {
        const mesh = new T.Mesh(geo, material);
        mesh.position.set(x, y, z);
        mesh.scale.set(sx, sy, sz);
        mesh.rotation.set(rx, ry, rz);
        mesh.castShadow = true;
        parent.add(mesh);
        return mesh;
      };
      const k = cat ? .52 : breed.width;
      const H = cat ? .25 : breed.shoulder, len = cat ? .27 : breed.length;
      const chest = cat ? .33 * k : Math.min(.34 * k, H * .91);
      const neck = cat ? .26 * k : H * .47;
      body.position.y = H;
      add(body, sph, mMain, 0, .01, len * .28, .27 * k, chest, len * .69);
      add(body, sph, breed?.saddle ? mAccent : mMain, 0, .035, -len * .1, .235 * k, chest * .82, len * 1.13);
      add(body, sph, mMain, 0, .02, -len * .38, .245 * k, chest * .81, len * .57);
      add(body, sph, mLight, 0, -chest * .24, len * .29, .205 * k, chest * .65, len * .65);
      add(body, sph, mMain, 0, neck * .45, len * .52, .20 * k, neck * 1.35, .20 * k, -.7);
      const head = new T.Group();
      head.position.set(0, neck * .96, len * .68);
      body.add(head);
      if (breed?.groom === "ruff") {
        add(body, coat, mMain, 0, .038, -.015, .226, .226, .34, Math.PI / 2);
        add(body, coat, mLight, 0, .094, len * .48, .235, .253, .212, -.40);
        for (const side of [-1, 1]) {
          add(body, coat, mMain, side * .083, .04, .115, .115, .245, .188, -.32, 0, -side * .19);
          add(head, coat, mLight, side * .062, -.006, .012, .100, .129, .127, -.21, 0, side * .22);
        }
      } else if (breed?.groom === "silky") {
        add(body, coat, mMain, 0, -.014, -.03, .192, .165, .38, Math.PI / 2);
        for (const side of [-1, 1]) {
          for (let i = 0; i < 4; i++) {
            add(body, coat, i % 2 ? mMain : mLight, side * (.067 + i % 2 * .006), -.046,
              -.149 + i * .098, .084, .186 - i * .011, .127, -.14, 0, side * .17);
          }
          add(head, coat, mLight, side * .068, -.032, .083, .099, .166, .123, -.12, 0, side * .20);
        }
      }
      if (cat) {
        add(head, sph, mMain, 0, 0, 0, .105, .095, .1);
        add(head, sph, mMain, 0, -.012, .035, .085, .06, .06);
        add(head, sph, mLight, 0, -.022, .052, .05, .036, .03);
        add(head, sph, mNose, 0, -.006, .06, .012, .009, .008);
        for (const sd of [-1, 1]) {
          add(head, cone, mMain, sd * .032, .055, -.005, .036, .055, .016, -.12, 0, sd * -.28);
          add(head, cone, mat("cat-ear-in", { color: 0xd6a4a0, roughness: .8 }), sd * .032, .052, .001, .02, .035, .004, -.12, 0, sd * -.28);
          add(head, sph, mat("cat-eye", { color: 0xa9c43c, roughness: .15, emissive: 0x141e00 }), sd * .026, .012, .045, .018, .016, .01);
          add(head, sph, mDark, sd * .026, .012, .049, .006, .013, .005);
        }
      } else {
        head.scale.setScalar(breed.head);
        const muzzle = breed.muzzle;
        const mask = breed.ears === "point" && breed.saddle ? mAccent : mMain;
        const iris = mat("dog-iris", { color: 0x65432a, roughness: .28 });
        add(head, sph, mMain, 0, .014, 0, .189, .177, .201);
        add(head, sph, mask, 0, -.031, .104 * muzzle, .114, .102, .21 * muzzle);
        add(head, sph, mLight, 0, -.077, .117 * muzzle, .092, .035, .157 * muzzle);
        add(head, sph, mNose, 0, -.019, .208 * muzzle, .062, .039, .023);
        for (const side of [-1, 1]) {
          if (breed.ears === "point") {
            add(head, cone, mAccent, side * .067, .122, -.036, .081, .136, .039, -.11, 0, side * -.24);
            detail.push(add(head, cone, mLight, side * .067, .118, -.019, .047, .091, .012, -.11, 0, side * -.24));
          } else {
            const silky = breed.groom === "silky";
            const earLength = silky ? .208 : breed.ears === "long" ? .185 : breed.ears === "drop" ? .137 : .091;
            add(head, silky ? coat : sph, silky ? mMain : mAccent, side * .09, .063 - earLength * .35, -.006, silky ? .080 : .05, earLength, .085, .14, 0, -side * .16);
          }
          add(head, sph, mDark, side * .058, .033, .078, .028, .023, .020, 0, side * .34);
          detail.push(add(head, sph, iris, side * .059, .033, .087, .017, .015, .007));
          detail.push(add(head, sph, mDark, side * .059, .033, .090, .008, .011, .004));
          detail.push(add(head, sph, mAccent, side * .046, -.065, .132 * muzzle, .01, .012, .067 * muzzle, -.1, -side * .14));
        }
      }

      const legs = [];
      for (const [lx, lz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
        const hip = new T.Group();
        const front = lz > 0;
        hip.position.set(lx * .087 * k, -.029 * k, lz * len * .38);
        body.add(hip);
        if (!front) add(hip, sph, mMain, 0, -.05 * k, 0, .122 * k, Math.min(H * .55, .21 * k), .18 * k, -.35);
        add(hip, cyl, mMain, 0, -H * .28, front ? 0 : .018 * k, .077 * k, H * .52, .081 * k, front ? 0 : -.16);
        add(hip, cyl, cat || breed?.whiteTip ? mLight : mMain, 0, -H * .70, front ? .009 : -.015 * k, .052 * k, H * .49, .055 * k, front ? 0 : .14);
        add(hip, sph, cat || breed?.whiteTip ? mLight : mMain, 0, -H + .045 * k, .029 * k, .069 * k, .065 * k, .112 * k);
        legs.push({ hip, lz, lx });
      }
      const tail = new T.Group();
      tail.position.set(0, .072 * k, -len * .55);
      body.add(tail);
      const segment = cat ? .17 : breed.tail * .50;
      add(tail, cyl, mMain, 0, segment / 2, 0, .051 * k + .009, segment, .054 * k + .009);
      const tip = new T.Group();
      tip.position.y = segment;
      tail.add(tip);
      if (breed?.groom) {
        const fluffy = breed.groom === "ruff";
        add(tip, coat, mLight, 0, segment * .24, 0, fluffy ? .118 : .074, segment * 1.59, fluffy ? .124 : .068);
        add(tip, coat, mMain, 0, segment * .72, -.025, fluffy ? .101 : .048, segment, fluffy ? .100 : .065, -.50);
      } else add(tip, cyl, breed?.whiteTip ? mLight : mMain, 0, segment * .46, 0, .037 * k + .006, segment, .039 * k + .006);
      tip.rotation.x = cat ? .5 : breed.groom ? 1.58 : .41;
      tail.rotation.x = cat ? -.25 : breed.groom ? -.19 : breed.whiteTip ? -.36 : -1.85;
      root.scale.setScalar(s);
      if (breed) root.userData.breed = breed.name;
      return { root, body, head, legs, tail, cat, detail, addedDetail: true, visualProfile: detailedBreeds[breed?.name], H: H * s };
    }
    function spawnPoint() {
      const edges = D.EDGES.filter(e => e.walk && e.len > 15);
      if (!edges.length) return null;
      for (let i = 0; i < 40; i++) {
        const e = pick(edges);
        const sd = Math.random() < .5 ? 1 : -1, off = sd * (e.w / 2 + 2.2 + rnd(1.5));
        const s = rnd(4, e.len - 4);
        const x = e.a.x + e.dx * s - e.dz * off, z = e.a.z + e.dz * s + e.dx * off;
        const d2 = dist2(x, z, P().x, P().z);
        if (d2 < 30 * 30 || d2 > 130 * 130) continue;
        if (inView(x, ground(x, z) + .3, z) && d2 < 70 * 70) continue;
        const terrain = sea(x, z);
        const y = ground(x, z, terrain + 1.5);
        if (terrain < .1 || D.col.pointBlocked(x, z, y + .34)) continue;
        return { x, z, y, e };
      }
      return null;
    }
    function spawn() {
      const sp = spawnPoint(); if (!sp) return;
      const kind = !window.MTAAposentados?.has("caes-geometria") && Math.random() < .55 ? "cat" : "dog";
      const a = build(kind);
      const p = { ...a, kind, x: sp.x, z: sp.z, y: sp.y, yaw: rnd(TAU), state: "idle", t: 0, wt: rnd(1, 4), speed: 0, phase: 0, hx: sp.x, hz: sp.z };
      a.root.position.set(p.x, p.y, p.z);
      scene.add(a.root);
      list.push(p);
    }
    // cães moradores (mansão etc.): não somem de longe, ficam perto de casa e recebem o jogador
    function resident(breedName, x, y, z, radius = 3) {
      const index = breeds.findIndex(b => b.name === breedName);
      if (index < 0) return null;
      nextBreed = index;
      const a = build("dog");
      const p = { ...a, kind: "dog", x, z, y, yaw: rnd(TAU), state: "idle", t: 0, wt: rnd(1, 4), speed: 0, phase: 0, hx: x, hz: z, resident: true, hr: radius };
      a.root.position.set(x, y, z);
      scene.add(a.root);
      list.push(p);
      return p;
    }
    // os cães novos substituem os cães antigos de geometria simples
    try {
      const dk = D.critters?.kinds?.find(k => k.key === "dog");
      if (dk) for (const key of ["bodyIM", "legIM", "shinIM", "pawIM", "tailIM"]) if (dk[key]) dk[key].visible = false;
      for (const part of dk?.parts || []) if (part?.isObject3D) part.visible = false;
    } catch {}
    let spawnT = 0;
    function update(dt) {
      const want = Math.round(B.pets * density);
      spawnT -= dt;
      const strays = list.reduce((n, p) => n + (p.resident ? 0 : 1), 0);
      if (spawnT <= 0) { spawnT = .6; if (strays < want) spawn(); }
      const px = P().x, pz = P().z;
      let detailBudget = D.quality === "baixa" ? 1 : D.quality === "media" ? 2 : 4;
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        const d2 = dist2(p.x, p.z, px, pz);
        if (!p.resident && (d2 > 170 * 170 || strays > want + 2 && d2 > 60 * 60)) {
          p.visual?.dispose();
          scene.remove(p.root); list.splice(i, 1); continue;
        }
        // moradores: só aparecem de perto e no mesmo andar (cada cão de geometria tem ~80 peças)
        if (d2 > 110 * 110 || p.resident && (d2 > 45 * 45 || Math.abs(p.y - (D.player.pos?.y ?? p.y)) > 3.6)) { p.root.visible = false; continue; }
        p.root.visible = true;
        // Cães e gatos de geometria aposentados (19/12/2026): na rua só aparece o cão texturizado, de 1 peça.
        const noGeometry = !p.resident && window.MTAAposentados?.has("caes-geometria");
        const showDetail = d2 < (p.resident ? 45 * 45 : noGeometry ? 40 * 40 : 23 * 23);
        if (showDetail && p.visualProfile && !p.visualTask && window.MTAActors) {
          p.visualTask = window.MTAActors.animalVisual(p.visualProfile).then(visual => {
            if (!visual) return;
            if (!list.includes(p)) { visual.dispose(); return; }
            p.visual = visual;
            visual.root.visible = false;
            p.root.add(visual.root);
          }).catch(error => console.warn("Cão texturizado:", p.visualProfile, error.message));
        }
        const showTextured = !!p.visual && showDetail && (p.resident || noGeometry || detailBudget > 0);
        p.body.visible = !showTextured;
        if (noGeometry && !showTextured) p.root.visible = false;
        if (p.visual) p.visual.root.visible = showTextured;
        if (showTextured && !p.resident) detailBudget--;
        if (showDetail !== p.addedDetail) {
          p.addedDetail = showDetail;
          for (const mesh of p.detail) mesh.visible = showDetail;
          p.body.traverse(node => { if (node.isMesh) node.castShadow = showDetail; });
        }
        p.t += dt; p.wt -= dt;
        if (p.resident && d2 < 3.2 * 3.2 && p.state !== "walk") { p.yaw += (Math.atan2(px - p.x, pz - p.z) - p.yaw) * Math.min(1, dt * 3); if (Math.random() < dt * .08) say({ x: p.x, y: p.y + .8, z: p.z }, "Au!", .9); }
        const scared = !p.resident && d2 < (p.cat ? 6 * 6 : 3.5 * 3.5) || (D.player.mode === "car" && d2 < 12 * 12 && Math.abs(D.player.car?.speed || 0) > 3);
        if (scared && p.state !== "flee") { p.state = "flee"; p.wt = rnd(2, 3.5); p.yaw = Math.atan2(p.x - px, p.z - pz) + rnd(-.5, .5); if (!p.cat && Math.random() < .5) say({ x: p.x, y: p.y + 1, z: p.z }, "Au! Au!", 1.2); else if (p.cat && Math.random() < .3) say({ x: p.x, y: p.y + .6, z: p.z }, "Miau!", 1); }
        if (p.wt <= 0) {
          p.wt = rnd(2, 6);
          const r = Math.random();
          p.state = r < .35 ? "idle" : r < .55 && p.cat ? "sit" : "walk";
          if (p.state === "walk") p.yaw = dist2(p.x, p.z, p.hx, p.hz) > (p.hr ?? 20) ** 2 ? Math.atan2(p.hx - p.x, p.hz - p.z) : p.yaw + rnd(-1.4, 1.4);
          if (!p.cat && p.state !== "walk" && Math.random() < .3) p.state = "sniff";
        }
        if (p.resident && dist2(p.x, p.z, p.hx, p.hz) > (p.hr + .6) ** 2) p.yaw = Math.atan2(p.hx - p.x, p.hz - p.z);
        const target = p.state === "walk" ? (p.cat ? .55 : p.resident ? .6 : .9) : p.state === "flee" ? (p.cat ? 4.2 : 3.8) : 0;
        p.speed += (target - p.speed) * Math.min(1, dt * 4);
        const nx = p.x + Math.sin(p.yaw) * p.speed * dt, nz = p.z + Math.cos(p.yaw) * p.speed * dt;
        if (sea(nx, nz) > .1) { p.x = nx; p.z = nz; } else p.yaw += Math.PI * .7;
        p.y += (ground(p.x, p.z, p.y + 1.5) - p.y) * Math.min(1, dt * 10);
        p.root.position.set(p.x, p.y, p.z);
        p.root.rotation.y = p.yaw;
        // marcha diagonal: pares opostos sincronizados
        const run = p.speed > 2;
        p.phase += dt * (p.speed * (p.cat ? 9 : 6.5) + .001);
        const amp = clamp(p.speed * .45, 0, run ? .9 : .5);
        for (const l of p.legs) {
          const diag = (l.lx * l.lz > 0) ? 0 : Math.PI;
          const ph = run ? (l.lz > 0 ? 0 : Math.PI * .6) + (l.lx > 0 ? .25 : 0) : diag;
          l.hip.rotation.x = Math.sin(p.phase + ph) * amp;
        }
        const sitK = p.state === "sit" ? 1 : 0;
        p.body.rotation.x += ((sitK ? -.55 : run ? Math.sin(p.phase * 2) * .06 : 0) - p.body.rotation.x) * Math.min(1, dt * 6);
        p.body.position.y = p.H / p.root.scale.x - sitK * .06 + (run ? Math.abs(Math.sin(p.phase)) * .03 : 0);
        if (sitK) { p.legs[2].hip.rotation.x = -1.1; p.legs[3].hip.rotation.x = -1.1; }
        p.head.rotation.x = p.state === "sniff" ? .55 + Math.sin(p.t * 7) * .08 : sitK ? .45 : Math.sin(p.t * 1.7) * .05;
        p.head.rotation.y = Math.sin(p.t * .7 + p.x) * (p.state === "idle" ? .5 : .12);
        p.tail.rotation.z = Math.sin(p.t * (p.cat ? 2.2 : 11)) * (p.cat ? .35 : .55 + (p.state === "idle" ? .25 : 0));
        if (showTextured) p.visual.update(dt, p.speed, p.state);
        if (p.state === "flee" && p.wt < .1) p.state = "idle";
      }
    }
    return { name: "gatos-caes", update, list, resident };
  }

  /* =====================================================================
     6. Mar: baleia-franca e golfinhos saltando
     ===================================================================== */
  function SeaLife() {
    const items = [];
    function whaleMesh() {
      const M = Merger();
      const body = lin(0x6a7580), belly = lin(0xc4ccd2), callo = lin(0xf0eadc);
      // corpo por anéis (fuso), sem nadadeira dorsal, como a baleia-franca
      const rings = 14, segs = 12, L = 13, R = 1.9;
      const pts = [];
      for (let i = 0; i <= rings; i++) {
        const t = i / rings, z = -L / 2 + t * L;
        const r = R * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.08)), .7) * (t > .7 ? 1.05 : 1) + .05;
        const row = [];
        for (let j = 0; j <= segs; j++) { const a = j / segs * TAU; row.push([Math.cos(a) * r * 1.05, Math.sin(a) * r * .9 + (t > .78 ? (t - .78) * 1.6 : 0), z]); }
        pts.push(row);
      }
      for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
        const a = pts[i][j], b = pts[i + 1][j], c = pts[i + 1][j + 1], d = pts[i][j + 1];
        const under = (a[1] + c[1]) / 2 < -R * .35;
        M.quad(a, d, c, b, under ? belly : body);
      }
      // calosidades na cabeça
      for (let k = 0; k < 7; k++) {
        const z = L / 2 - .6 - rnd(2.2), x = rnd(-.6, .6), y = R * .75 + rnd(.15);
        M.box(x, y, z, rnd(.25, .5), .12, rnd(.25, .5), callo, rnd(TAU));
      }
      // nadadeiras peitorais largas e cauda
      for (const s of [-1, 1]) {
        M.tri([s * R * .9, -R * .5, L * .22], [s * R * 2.6, -R * 1.1, L * .02], [s * R * .9, -R * .5, L * .02], body);
        M.tri([s * R * .9, -R * .5, L * .02], [s * R * 2.6, -R * 1.1, L * .02], [s * R * .9, -R * .5, L * .22], body);
      }
      return M.build();
    }
    function flukeMesh() {
      const M = Merger(), c = lin(0x5f6a75);
      for (const s of [-1, 1]) {
        M.tri([0, 0, 0], [s * 2.4, 0, -1.4], [s * .9, 0, -.6], c);
        M.tri([0, 0, 0], [s * .9, 0, -.6], [s * 2.4, 0, -1.4], c);
        M.tri([0, 0, 0], [s * 2.4, 0, -1.4], [0, 0, -.4], c);
        M.tri([0, 0, 0], [0, 0, -.4], [s * 2.4, 0, -1.4], c);
      }
      return M.build();
    }
    function dolphinMesh() {
      const M = Merger(), top = lin(0x6f7b86), bel = lin(0xd2d8dc);
      const rings = 8, segs = 8, L = 2.4, R = .32, pts = [];
      for (let i = 0; i <= rings; i++) {
        const t = i / rings, z = -L / 2 + t * L, r = R * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), .8) + .02;
        const row = []; for (let j = 0; j <= segs; j++) { const a = j / segs * TAU; row.push([Math.cos(a) * r, Math.sin(a) * r, z]); }
        pts.push(row);
      }
      for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
        const a = pts[i][j], b = pts[i + 1][j], c = pts[i + 1][j + 1], d = pts[i][j + 1];
        M.quad(a, d, c, b, a[1] < -R * .2 ? bel : top);
      }
      M.tri([0, R, .05], [0, R + .38, -.25], [0, R, -.35], top); M.tri([0, R, -.35], [0, R + .38, -.25], [0, R, .05], top);
      M.tri([0, 0, L / 2], [0, -.04, L / 2 + .3], [.06, 0, L / 2], top);
      for (const s of [-1, 1]) { M.tri([0, 0, -L / 2], [s * .45, 0, -L / 2 - .3], [0, 0, -L / 2 - .1], top); M.tri([0, 0, -L / 2], [0, 0, -L / 2 - .1], [s * .45, 0, -L / 2 - .3], top); }
      return M.build();
    }
    const vc = vcMat("vc-sea", { roughness: .45, metalness: .1, side: 2 });
    // baleias-francas no Sul da Ilha (temporada de julho a novembro na vida real)
    const whaleGeo = whaleMesh(), flukeGeo = flukeMesh();
    const whaleZones = [[600, 1490, 90], [1150, 1080, 110], [880, 1420, 70]];
    for (let i = 0; i < B.whales; i++) {
      const [cx, cz, r] = whaleZones[i % whaleZones.length];
      const g = new T.Group();
      const m = new T.Mesh(whaleGeo, vc); m.castShadow = true; g.add(m);
      const tail = new T.Group(); tail.position.set(0, .6, -6.6); const f = new T.Mesh(flukeGeo, vc); tail.add(f); g.add(tail);
      g.name = "vida-baleia";
      scene.add(g);
      items.push({ type: "whale", g, tail, cx, cz, r, a: rnd(TAU), dir: Math.random() < .5 ? 1 : -1, phase: "swim", t: rnd(10), y: -1, spoutT: 0, calf: i === 0 });
    }
    // golfinhos na Baía Norte e no Sul
    const dGeo = dolphinMesh();
    const pods = [[-240, -330], [-200, -600], [620, 1470], [1000, -1150]];
    for (let i = 0; i < B.dolphins; i++) {
      const [cx, cz] = pods[Math.floor(i / 2) % pods.length];
      const m = new T.Mesh(dGeo, vc); m.castShadow = true; m.name = "vida-golfinho"; m.visible = false;
      scene.add(m);
      items.push({ type: "dolphin", m, cx: cx + rnd(-10, 10), cz: cz + rnd(-10, 10), a: rnd(TAU), r: rnd(18, 40), t: rnd(6), jump: -1, dir: 1, off: i * .7 });
    }
    function splash(x, z, k = 1) {
      for (let i = 0; i < 24 * k; i++) W.smoke?.spawn(x + rnd(-2, 2) * k, .2, z + rnd(-2, 2) * k, rnd(-3, 3) * k, rnd(3, 9) * k, rnd(-3, 3) * k, rnd(1, 2), .8 * k, 2.6 * k, .92, .96, 1, .85, 9, .3);
      noiseBurst(.8, 500, .35 * distGain(x, z, 220), .5, "lowpass");
    }
    function update(dt) {
      const px = P().x, pz = P().z;
      for (const it of items) {
        if (dist2(it.cx, it.cz, px, pz) > 700 * 700) { if (it.g) it.g.visible = false; if (it.m) it.m.visible = false; continue; }
        it.t += dt;
        if (it.type === "whale") {
          const g = it.g; g.visible = true;
          it.a += dt * .035 * it.dir;
          const x = it.cx + Math.sin(it.a) * it.r, z = it.cz + Math.cos(it.a) * it.r;
          const yaw = it.a + it.dir * Math.PI / 2;
          let y = -1.1, pitch = 0, roll = 0;
          if (it.phase === "swim") {
            y = -1.4 + Math.sin(it.t * .5) * .35;
            if (it.t > 6 && Math.random() < dt * .35) { it.spoutT = 1.3; }
            if (it.t > 18) { it.phase = Math.random() < .45 ? "breach" : Math.random() < .5 ? "tail" : "dive"; it.t = 0; }
          } else if (it.phase === "dive") {
            y = -1.4 - Math.min(10, it.t * 1.6); pitch = .25;
            if (it.t > 14) { it.phase = "swim"; it.t = 0; }
          } else if (it.phase === "breach") {
            const k = it.t / 3.2;
            if (k < .5) { y = -6 + k * 2 * 13; pitch = -1.15; roll = k * 2.4; }
            else if (k < 1) { y = 7 - (k - .5) * 2 * 13; pitch = -1.15 + (k - .5) * 2 * 1.7; roll = 1.2 + (k - .5) * 2.2; }
            else { it.phase = "swim"; it.t = 0; splash(x, z, 2.4); if (near(x, z, 260)) msg("🐋 Uma <b>baleia-franca</b> saltou! Que espetáculo, ó!", 3); }
            if (it.t < dt * 1.5) splash(x, z, 1.4);
          } else if (it.phase === "tail") {
            y = -2.4; pitch = .55;
            it.tail.rotation.x = -1.1 + Math.sin(it.t * 2.4) * .6;
            if (Math.sin(it.t * 2.4) < -.95 && Math.random() < .5) splash(x - Math.sin(yaw) * 7, z - Math.cos(yaw) * 7, 1);
            if (it.t > 7) { it.phase = "swim"; it.t = 0; }
          }
          if (it.phase !== "tail") it.tail.rotation.x = Math.sin(it.t * 1.1) * .25;
          g.position.set(x, y, z);
          g.rotation.set(pitch, yaw, roll, "YXZ");
          if (it.spoutT > 0) {
            it.spoutT -= dt;
            const hx = x + Math.sin(yaw) * 5.6, hz = z + Math.cos(yaw) * 5.6;
            for (let s = -1; s <= 1; s += 2) W.smoke?.spawn(hx + s * .4, y + 1.6, hz, s * .6 + rnd(-.3, .3), rnd(6, 9), rnd(-.3, .3), rnd(1.2, 2), .5, 2.4, .95, .97, 1, .7, 3, .5);
          }
        } else if (it.type === "dolphin") {
          const m = it.m;
          it.a += dt * (5.5 / it.r) * it.dir;
          const x = it.cx + Math.sin(it.a) * it.r, z = it.cz + Math.cos(it.a) * it.r;
          const yaw = it.a + it.dir * Math.PI / 2;
          if (it.jump < 0 && Math.random() < dt * .25) it.jump = 0;
          let y = -.6, pitch = 0;
          if (it.jump >= 0) {
            it.jump += dt / 1.3;
            const k = it.jump;
            y = -.5 + Math.sin(k * Math.PI) * 2.6; pitch = -Math.cos(k * Math.PI) * .9;
            if (k >= 1) { it.jump = -1; for (let i = 0; i < 8; i++) W.smoke?.spawn(x, .2, z, rnd(-1.5, 1.5), rnd(2, 4), rnd(-1.5, 1.5), .9, .4, 1.3, .92, .96, 1, .8, 9, .3); }
          } else y = -.55 + Math.sin(it.t * 1.7 + it.off) * .3;
          m.visible = y > -1.1;
          m.position.set(x, y, z); m.rotation.set(pitch, yaw, 0, "YXZ");
        }
      }
    }
    return { name: "mar", update, items };
  }

  /* =====================================================================
     7. Rua: skatistas, corredores e patrulhas militares
     ===================================================================== */
  function Street() {
    const crew = [];
    const patrols = [];
    let boardGeo = null;
    const Vec = D.player.pos.constructor;
    function walkEdges(filter) { return D.EDGES.filter(e => e.walk && e.len > 18 && (!filter || filter(e))); }
    function sidewalkPoint(edges, minD = 40, maxD = 150) {
      for (let i = 0; i < 30; i++) {
        const e = pick(edges); if (!e) return null;
        const side = e.calcadao || Math.random() < .5 ? -1 : 1;
        const off = e.calcadao ? -(e.w / 2 + 5 + rnd(6)) : side * (e.w / 2 + 1.7);
        const s = rnd(8, e.len - 8);
        const x = e.a.x + e.dx * s - e.dz * off, z = e.a.z + e.dz * s + e.dx * off;
        const d2 = dist2(x, z, P().x, P().z);
        if (d2 < minD * minD || d2 > maxD * maxD) continue;
        if (d2 < 100 * 100 && inView(x, ground(x, z) + 1, z)) continue;
        return { e, s, off, x, z };
      }
      return null;
    }
    function addPed(H, sp, speed, extra = {}) {
      scene.add(H.root);
      const dir = Math.random() < .5 ? 1 : -1;
      const ped = { H, pos: new Vec(sp.x, ground(sp.x, sp.z), sp.z), vel: new Vec(), yaw: Math.atan2(dir * sp.e.dx, dir * sp.e.dz), e: sp.e, dir, s: sp.s, off: sp.off, path: [], speed, state: "walk", t: 0, talkT: 1e9, flee: 0, jog: speed > 2.5, ...extra };
      D.traffic.extendPedPath(ped);
      D.traffic.peds.push(ped);
      return ped;
    }
    function board(H, color) {
      boardGeo ??= (() => {
        const M = Merger();
        M.box(0, .09, 0, .22, .025, .8, [1, 1, 1]);
        M.box(0, .1, .37, .2, .02, .1, [1, 1, 1], 0);
        for (const z of [-.26, .26]) { M.box(0, .055, z, .2, .03, .04, lin(0xb0b4b8)); for (const x of [-.09, .09]) M.box(x, .03, z, .05, .055, .055, lin(0xf0eee6)); }
        return M.build();
      })();
      const m = new T.Mesh(boardGeo, mat("skate-" + color, { color, roughness: .6, vertexColors: true }));
      m.castShadow = true;
      H.root.add(m);
      return m;
    }
    function spawnSkater() {
      const bm = walkEdges(e => e.calcadao || e.st === "bm");
      const sp = sidewalkPoint(bm.length && Math.random() < .7 ? bm : walkEdges(e => e.urban)); if (!sp) return;
      const H = D.makeActor(7000 + Math.floor(rnd(1e5)), { hat: Math.random() < .5 ? "cap" : null, athletic: true, female: Math.random() < .3 });
      board(H, pick([0x1b1b1d, 0xe8452c, 0x2fb48a, 0xf2c230, 0x4b5fd0]));
      const orig = H.pose.bind(H);
      const ped = addPed(H, sp, rnd(4, 5.8), { vidaSkater: true });
      let carve = 0;
      H.pose = (dt, o) => {
        if (o && (o.mode === "walk" || o.mode === "run") && ped.state !== "flee") { carve = Math.sin(ped.t * 1.1) * .22; return orig(dt, { mode: "surf", speed: 0, carve }); }
        return orig(dt, o);
      };
      crew.push(ped);
    }
    function spawnRunner() {
      const bm = walkEdges(e => e.calcadao || e.st === "bm");
      const sp = sidewalkPoint(bm.length && Math.random() < .6 ? bm : walkEdges()); if (!sp) return;
      const H = D.makeActor(9000 + Math.floor(rnd(1e5)), { jog: true, female: Math.random() < .5, hat: Math.random() < .3 ? "cap" : null });
      crew.push(addPed(H, sp, rnd(3.1, 4.3), { vidaRunner: true }));
    }
    // patrulha: líder no passeio e colegas seguindo a trilha em fila
    function spawnPatrol() {
      const mk = W.markers || {};
      const bases = [mk.quartel, mk.marinha, mk.praca, mk.rodoviaria, mk.catedral].filter(Boolean);
      const nearBase = bases.some(b => near(b.x, b.z, 420));
      if (!nearBase && Math.random() < .6) return;
      const sp = sidewalkPoint(walkEdges(e => e.urban)); if (!sp) return;
      const H = D.makeActor(11000 + Math.floor(rnd(1e5)), { army: true, female: Math.random() < .12 });
      const leader = addPed(H, sp, 1.45, { vidaSoldier: true });
      const n = 1 + Math.floor(rnd(3));
      const mates = [];
      for (let k = 0; k < n; k++) {
        const M = D.makeActor(12000 + Math.floor(rnd(1e5)), { army: true, female: Math.random() < .12 });
        M.root.position.copy(leader.pos);
        scene.add(M.root);
        mates.push({ H: M, lag: (k + 1) * 1.6 });
      }
      patrols.push({ leader, mates, trail: [], t: 0, shoutT: rnd(4, 9) });
    }
    let t0 = 0;
    function update(dt) {
      const peds = D.traffic.peds;
      for (let i = crew.length - 1; i >= 0; i--) if (!peds.includes(crew[i])) crew.splice(i, 1);
      for (let i = patrols.length - 1; i >= 0; i--) {
        const p = patrols[i];
        if (!peds.includes(p.leader)) { for (const m of p.mates) { scene.remove(m.H.root); m.H.dispose?.(); } patrols.splice(i, 1); continue; }
        const L = p.leader;
        p.trail.unshift({ x: L.pos.x, y: L.pos.y, z: L.pos.z, yaw: L.yaw });
        if (p.trail.length > 400) p.trail.pop();
        let acc = 0, idx = 0;
        for (const m of p.mates) {
          while (idx < p.trail.length - 1 && acc < m.lag) { const a = p.trail[idx], b = p.trail[idx + 1]; acc += Math.hypot(a.x - b.x, a.z - b.z); idx++; }
          const q = p.trail[idx] || p.trail[0];
          m.H.root.position.set(q.x, q.y, q.z);
          m.H.root.rotation.set(0, q.yaw, 0);
          const moving = L.state === "walk";
          if (near(q.x, q.z, 110)) { m.H.root.visible = true; m.H.pose(dt, { mode: moving ? "walk" : "idle", speed: moving ? L.speed : 0 }); }
          else m.H.root.visible = false;
        }
        p.shoutT -= dt;
        if (p.shoutT <= 0 && near(L.pos.x, L.pos.z, 45)) { p.shoutT = rnd(8, 16); say(L.pos, pick(["Um, dois! Um, dois!", "Patrulha na área, ó!", "Bom dia, cidadão!", "Tudo tranquilo por aqui?", "Atenção, pelotão!"]), 2); }
      }
      t0 -= dt;
      if (t0 <= 0) {
        t0 = .8;
        const k = density;
        const sk = crew.filter(c => c.vidaSkater).length, rn = crew.filter(c => c.vidaRunner).length;
        const so = patrols.reduce((n, p) => n + 1 + p.mates.length, 0);
        if (sk < Math.round(B.skaters * k)) spawnSkater();
        else if (rn < Math.round(B.runners * k)) spawnRunner();
        else if (so < Math.round(B.soldiers * k)) spawnPatrol();
      }
    }
    return { name: "rua", update, crew, patrols };
  }

  /* Pelotão em marcha no quartel: duas colunas indo e voltando num trecho livre */
  function Platoon() {
    const base = W.markers?.quartel || { x: -503, z: 706 };
    const free = (x, z) => { try { const g = ground(x, z); return sea(x, z) > .3 && !D.col.pointBlocked(x, z, g + 1); } catch { return false; } };
    let line = null;
    for (let r = 0; r <= 90 && !line; r += 6) for (let a = 0; a < 16 && !line; a++) {
      const cx = base.x + Math.cos(a / 16 * TAU) * r, cz = base.z + Math.sin(a / 16 * TAU) * r;
      for (const ang of [0, Math.PI / 2]) {
        const dx = Math.cos(ang), dz = Math.sin(ang);
        let ok = true;
        for (let k = -19; k <= 19 && ok; k += 2) for (const o of [-2.2, 0, 2.2]) if (!free(cx + dx * k - dz * o, cz + dz * k + dx * o)) ok = false;
        if (ok) { line = { cx, cz, dx, dz }; break; }
      }
    }
    const men = [];
    let u = -15, dir = 1, pause = 0, shout = 2;
    return {
      name: "pelotao", line,
      get men() { return men; },
      update(dt) {
        if (!line) return;
        const d2 = dist2(line.cx, line.cz, P().x, P().z);
        if (d2 > 220 * 220) { for (const m of men) { scene.remove(m.root); m.dispose?.(); } men.length = 0; return; }
        if (d2 > 160 * 160) return;
        if (!men.length) for (let i = 0; i < 8; i++) { const H = D.makeActor(51000 + i * 13, { army: true, female: i === 5 }); scene.add(H.root); men.push(H); }
        if (pause > 0) pause -= dt;
        else { u += dir * 1.35 * dt; if (Math.abs(u) > 15) { u = Math.sign(u) * 15; dir *= -1; pause = 1.2; say({ x: line.cx, y: ground(line.cx, line.cz) + 2, z: line.cz }, "Meia-volta, volver!", 1.6); } }
        shout -= dt;
        if (shout <= 0 && d2 < 70 * 70) { shout = rnd(5, 8); say({ x: line.cx + line.dx * u, y: ground(line.cx, line.cz) + 2.2, z: line.cz + line.dz * u }, pick(["Um, dois! Um, dois!", "Esquerda, direita!", "Pelotão, marche!", "Brasil!"]), 1.6); }
        const yaw = Math.atan2(line.dx * dir, line.dz * dir);
        men.forEach((H, i) => {
          const col = i % 2, row = Math.floor(i / 2);
          const k = u - dir * row * 1.6, o = (col - .5) * 1.5;
          const x = line.cx + line.dx * k - line.dz * o, z = line.cz + line.dz * k + line.dx * o;
          H.root.position.set(x, ground(x, z), z);
          H.root.rotation.set(0, yaw, 0);
          H.pose(dt, pause > 0 ? { mode: "idle", speed: 0 } : { mode: "walk", speed: 1.35 });
        });
      },
    };
  }

  function StreetPolice() {
    const officers = [], special = [], arrested = new Map(), streaks = [];
    const posts = [
      [43,49], [88,153], [20,-156], [35,-303], [-542,103], [-704,144],
      [-814,64], [-885,719], [588,29], [892,835], [686,-1380],
    ];
    const maxOfficers = D.quality === "baixa" ? 3 : D.quality === "media" ? 5 : 6;
    const Vec = D.player.pos.constructor;
    let spawnTime = 0, captureTime = 0, shotCount = 0, arrestCount = 0;
    let specialSpawn = 0, specialIndex = 0, specialShots = 0, activeAlert = false, shotAudio = 0;
    const traffic = D.traffic;
    const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
    const visible = (a,b) => Math.abs(a.y-b.y)<2.8 && D.police.clearLine(a,b);

    function streetPoint(x,z) {
      let best=null, range=Infinity;
      for(const edge of D.EDGES){
        if(!edge.walk||edge.bridge||edge.len<11)continue;
        const along=clamp((x-edge.a.x)*edge.dx+(z-edge.a.z)*edge.dz,4,edge.len-4);
        for(const side of edge.calcadao?[-1]:[-1,1]){
          const off=side*(edge.w/2+1.9);
          const px=edge.a.x+edge.dx*along-edge.dz*off, pz=edge.a.z+edge.dz*along+edge.dx*off;
          const d=Math.hypot(px-x,pz-z);
          if(d>=range||W.streetLayout?.clear(px,pz,.3)===false)continue;
          const y=ground(px,pz);
          if(y<.2||D.col.pointBlocked(px,pz,y+1))continue;
          best={x:px,y,z:pz,edge,along,off};range=d;
        }
      }
      return best;
    }

    function spawn(point,post=null,unit=null) {
      const H=D.makeActor(47200+Math.floor(rnd(16000)),unit?{
        army:unit==="Exército",police:unit==="SWAT",tactical:true,athletic:true,prop:true,
        shirt:unit==="SWAT"?0x252d38:0x556343, pants:unit==="SWAT"?0x222a32:0x56634a,
      }:{police:true,female:officers.length%3===2,hat:"cap",athletic:true});
      const pos=new Vec(point.x,point.y,point.z);
      const edge=point.edge;
      const officer={H,pos,vel:new Vec(),yaw:Math.atan2(edge.dx,edge.dz),e:edge,dir:1,s:point.along,
        off:point.off,path:[],speed:1.5,state:"walk",t:0,talkT:1e9,flee:0,streetOfficer:true,
        post,fireAfter:time+.1,aimUntil:0,target:null,unit,burst:0};
      if(unit)H.root.name=unit+" · resposta de 4 estrelas";
      H.root.position.copy(pos);scene.add(H.root);
      const pose=H.pose.bind(H);
      H.pose=(dt,options)=>{
        if(officer.state==="walk"&&officer.aimUntil>time){
          return pose(dt,{...options,hold:"revolver",aim:true,action:{kind:"shoot",p:clamp(1-(officer.aimUntil-time)/.22,0,1)}});
        }
        return pose(dt,options);
      };
      traffic.extendPedPath(officer);
      traffic.peds.push(officer);
      (unit?special:officers).push(officer);
      return officer;
    }

    function patrol(officer) {
      if(!officer.target)return;
      officer.target=null;
      officer.speed=1.5;
      officer.H.setWeapon?.("punho");
      const point=streetPoint(officer.pos.x,officer.pos.z);
      if(!point)return;
      officer.e=point.edge;officer.s=point.along;officer.off=point.off;
      officer.path.length=0;traffic.extendPedPath(officer);
    }

    function approach(officer,target,pace) {
      officer.target=target;
      officer.path.length=0;
      for(let index=0;index<4;index++)officer.path.push({x:target.pos.x,z:target.pos.z});
      officer.speed=pace;officer.state="walk";officer.activeCrosswalk=null;
      officer.yaw=Math.atan2(target.pos.x-officer.pos.x,target.pos.z-officer.pos.z);
    }

    function suspectFor(officer) {
      let result=null, range=38;
      for(const gang of Vida.gangs?.gangs??[]){
        if(gang.hostile<=0)continue;
        for(const member of gang.members){
          if(member.state==="detained"||arrested.has(member)||!traffic.peds.includes(member))continue;
          const d=distance(officer.pos,member.pos);
          if(d<range&&visible(officer.pos,member.pos)){result=member;range=d;}
        }
      }
      return result;
    }

    function fireAt(officer,suspect) {
      const origin=officer.pos.clone();origin.y+=1.27;
      const direction=suspect.pos.clone();direction.y+=1.08;direction.sub(origin).normalize();
      const hit=D.combat.castRay(origin,direction,39,null);
      if(hit.p!==suspect)return;
      officer.fireAfter=time+1.3+rnd(.45);
      officer.aimUntil=time+.22;officer.H.setWeapon?.("revolver");
      officer.yaw=Math.atan2(direction.x,direction.z);
      traffic.knock(suspect,direction.x*3.2,direction.z*3.2,3.2,{down:6,silent:true});
      if(distance(officer.pos,P())<47)D.audio.gunshot?.();
      shotCount++;
    }

    function cuff(officer,suspect) {
      suspect.state="detained";suspect.vel.set(0,0,0);suspect.t=0;
      arrested.set(suspect,{officer,until:time+2.4});
      say(officer.pos,"Imobilizado. Mãos onde eu possa ver!",2);
      arrestCount++;
    }

    function arrestPlayer(officer,dt) {
      const player=D.player;
      if(player.detainedBy!==officer){
        player.detainedBy=officer;captureTime=0;
        say(officer.pos,"Parado. Mãos onde eu possa ver!",2);
      }
      player.vel.set(0,0,0);
      captureTime+=dt;D.hud().bustBar(Math.min(1,captureTime/1.2));
      if(captureTime<1.2)return;
      const level=D.police.level,fine=Math.min(D.save.money,100+level*120);
      D.police.clear(false);D.police.cool=6;W.onBusted?.(fine,level);
      player.detainedBy=null;captureTime=0;
    }

    const lineAxis=new Vec(0,0,1);
    const tracerGeometry=new T.Box(.020,.020,1);
    const tracerMaterial=new T.BasicMaterial({color:0xffdea5,transparent:true,opacity:.76,depthWrite:false});
    function showTracer(origin,direction,length){
      if(length<.15)return;
      let streak=streaks.find(item=>item.until<=time);
      if(!streak&&streaks.length<18){
        const mesh=new T.Mesh(tracerGeometry,tracerMaterial);
        scene.add(mesh);streak={mesh,until:0};streaks.push(streak);
      }
      if(!streak)return;
      const {mesh}=streak;
      mesh.visible=true;
      mesh.position.copy(origin).addScaledVector(direction,Math.min(length,27)*.5);
      mesh.quaternion.setFromUnitVectors(lineAxis,direction);
      mesh.scale.z=Math.min(length,27);
      streak.until=time+.071;
    }

    function specialTarget(officer,player){
      if(specialShots%4!==3)return player;
      return traffic.allPeds().find(person=>person!==officer&&!person.unit&&!person.streetOfficer
        &&person.state!=="down"&&person.state!=="detained"&&distance(officer.pos,person.pos)<20
        &&visible(officer.pos,person.pos))??player;
    }

    function specialFire(officer,target,player){
      const pos=target.pos,origin=officer.pos.clone();origin.y+=1.37;
      const aim=pos.clone();aim.x+=rnd(-.33,.33);aim.z+=rnd(-.28,.28);aim.y+=target===player&&player.car?.isMoto?1.15:1.02;
      const max=origin.distanceTo(aim);
      const direction=aim.sub(origin).normalize();
      origin.addScaledVector(direction,.82);
      const shot=D.combat.castRay(origin,direction,max+.48,null);
      officer.aimUntil=time+.22;
      officer.yaw=Math.atan2(direction.x,direction.z);
      officer.H.setWeapon?.("metralhadora");
      showTracer(origin,direction,shot.t);
      if(time>=shotAudio){
        D.audio.gunshot?.();
        traffic.panic(officer.pos.x,officer.pos.z,38,true);
        shotAudio=time+.095;
      }
      if(shot.p&&!shot.p.unit&&!shot.p.streetOfficer&&shot.p.state!=="down"){
        traffic.knock(shot.p,direction.x*2.2,direction.z*2.2,2.6,{down:3.4,silent:true});
      }else if(shot.kind==="car"&&!shot.v.cop){
        shot.v.addDamage?.(.014,4);
      }else if(target===player&&!player.car&&shot.kind==="none"&&max<37){
        D.hurtPlayer(2.4);
      }
      specialShots++;
    }

    function updateSpecial(dt,player){
      for(const streak of streaks)if(streak.until<=time)streak.mesh.visible=false;
      D.police.specialSeen=false;
      if(!D.police.specialResponse||player.mode==="dead"||player.mode==="busted"){
        for(const officer of special)if(traffic.peds.includes(officer))traffic.removePed(officer);
        special.length=0;activeAlert=false;specialSpawn=0;specialIndex=0;
        return;
      }
      if(!activeAlert){
        activeAlert=true;
        msg("<b>4 estrelas</b> · SWAT e Exército em operação.",3.2);
      }
      for(let i=special.length-1;i>=0;i--){
        const officer=special[i];
        if(traffic.peds.includes(officer)&&distance(officer.pos,player.pos)<155)continue;
        if(traffic.peds.includes(officer))traffic.removePed(officer);
        special.splice(i,1);
      }
      specialSpawn-=dt;
      if(specialSpawn<=0&&special.length<(D.quality==="baixa"?4:6)){
        specialSpawn=.68;
        const a=specialIndex*2.39996,range=25+(specialIndex%3)*6;
        const point=streetPoint(player.pos.x+Math.cos(a)*range,player.pos.z+Math.sin(a)*range);
        if(point&&distance(point,player.pos)>12&&distance(point,player.pos)<74&&Math.abs(point.y-player.pos.y)<10
          &&special.every(officer=>distance(point,officer.pos)>2)){
          const officer=spawn(point,null,specialIndex%2?"Exército":"SWAT");
          officer.fireAfter=time+15+specialIndex%3*1.25;
        }
        specialIndex++;
      }
      for(const officer of special){
        if(officer.state==="down"||officer.state==="detained"||officer.state==="dive")continue;
        const range=distance(officer.pos,player.pos),seen=range<47&&visible(officer.pos,player.pos);
        if(seen)D.police.specialSeen=true;
        if(!seen||range>34){approach(officer,player,4.7);continue;}
        const target=specialTarget(officer,player);
        approach(officer,target,range>21?2.1:0);
        if(time<officer.fireAfter)continue;
        if(!officer.burst)officer.burst=3+(specialShots+officer.unit.length)%2;
        officer.burst--;
        officer.fireAfter=time+(officer.burst ? .14 : 1.30+rnd(.95));
        specialFire(officer,target,player);
      }
    }

    function update(dt) {
      const player=D.player;
      updateSpecial(dt,player);
      for(let i=officers.length-1;i>=0;i--) if(!traffic.peds.includes(officers[i]))officers.splice(i,1);
      spawnTime-=dt;
      if(spawnTime<=0&&officers.length<maxOfficers){
        spawnTime=.65;
        const wanted=player.mode==="foot"&&D.police.responding;
        const cruiser=wanted&&!officers.some(p=>distance(p.pos,player.pos)<20)
          &&D.police.cops.find(car=>car.speed<3.2&&distance(car.pos,player.pos)<26&&!car.footOfficer);
        if(cruiser){
          const door=cruiser.doorPos(1),point=streetPoint(door.x,door.z);
          if(point){cruiser.footOfficer=spawn(point);}
        }else{
          const post=posts.find(p=>near(p[0],p[1],155)&&!near(p[0],p[1],17)&&!officers.some(o=>o.post===p));
          const point=post&&streetPoint(...post);
          if(point)spawn(point,post);
        }
      }

      let captor=null;
      const wanted=player.mode==="foot"&&D.police.responding;
      for(const officer of officers){
        if(officer.state==="down"||officer.state==="detained"||officer.state==="dive")continue;
        const dist=distance(officer.pos,player.pos);
        if(wanted&&dist<38&&visible(officer.pos,player.pos)){
          approach(officer,player,dist<1.6?0:4.3);
          if(D.police.level<4&&!captor&&dist<1.55&&(player.detainedBy===officer||Math.hypot(player.vel.x,player.vel.z)<2.9))captor=officer;
          continue;
        }
        const member=suspectFor(officer);
        if(!member){patrol(officer);continue;}
        const gap=distance(officer.pos,member.pos);
        if(gap<1.7){approach(officer,member,0);cuff(officer,member);}
        else if(member.state==="down"||gap>25){approach(officer,member,3.8);}
        else{approach(officer,member,0);if(time>=officer.fireAfter)fireAt(officer,member);}
      }
      if(captor)arrestPlayer(captor,dt);
      else if(player.detainedBy){
        player.detainedBy=null;captureTime=0;D.hud().bustBar(0);
      }
      for(const [member,record] of arrested){
        if(time<record.until&&traffic.peds.includes(record.officer)&&record.officer.state!=="down")continue;
        arrested.delete(member);
        if(!traffic.peds.includes(member))continue;
        if(time>=record.until)traffic.removePed(member);
        else{member.state="flee";member.flee=3;}
      }
    }
    return {name:"patrulha a pé",update,officers,special,get shots(){return shotCount},get specialShots(){return specialShots},get arrests(){return arrestCount}};
  }

  /* =====================================================================
     8. Gangues fictícias com território, carros e hostilidade
     ===================================================================== */
  function Gangs() {
    const defs = [
      { name: "Bonde do Berbigão", color: 0x1f8f5a, car: "moreia", carColor: 0x1f8f5a, at: [-706, 120], lines: ["Aqui é Capoeiras, mermão!", "Tá olhando o quê, ó?", "Some daqui, tainha!", "Bonde do Berbigão na área!"] },
      { name: "Turma da Tainha", color: 0x6a2fb3, car: "moreia", carColor: 0x6a2fb3, at: [-540, 75], lines: ["A Turma da Tainha manda no Estreito!", "Vaza, mané!", "Tás tolo de entrar aqui?", "Ó o forasteiro!"] },
      { name: "Crew da Bernúncia", color: 0xd36b13, car: "tubarao", carColor: 0xd36b13, at: [-820, 30], lines: ["Campinas é da Crew!", "Aqui não, parceiro!", "Bernúncia te pega, ó!", "Circulando, circulando!"] },
    ];
    const gangs = defs.map(d => ({ ...d, members: [], hostile: 0, announced: false, car: null, x: d.at[0], z: d.at[1] }));
    const Vec = D.player.pos.constructor;
    function placeNear(g) {
      let best = null, bd = 1e18;
      for (const e of D.EDGES) {
        if (!e.walk) continue;
        const vx = e.b.x - e.a.x, vz = e.b.z - e.a.z, l2 = vx * vx + vz * vz || 1;
        const u = clamp(((g.x - e.a.x) * vx + (g.z - e.a.z) * vz) / l2, .1, .9);
        const qx = e.a.x + vx * u, qz = e.a.z + vz * u;
        const d = dist2(g.x, g.z, qx, qz);
        if (d < bd) { bd = d; best = { e, s: u * e.len }; }
      }
      return best;
    }
    function spawn(g) {
      const pl = placeNear(g); if (!pl) return;
      const e = pl.e, off = e.w / 2 + 2.4;
      const bx = e.a.x + e.dx * pl.s - e.dz * off, bz = e.a.z + e.dz * pl.s + e.dx * off;
      g.x = bx; g.z = bz;
      const n = Math.round(B.gang * Math.max(.6, density));
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU;
        const x = bx + Math.cos(a) * 1.3, z = bz + Math.sin(a) * 1.3;
        const H = D.makeActor(31000 + i * 17 + defs.indexOf(defs.find(d => d.name === g.name)) * 400, { shirt: g.color, hat: i % 2 ? "cap" : null, athletic: true, female: i === 3 });
        scene.add(H.root);
        const ped = { H, pos: new Vec(x, ground(x, z), z), vel: new Vec(), yaw: Math.atan2(bx - x, bz - z), e, dir: 1, s: pl.s, off, path: [{ x, z }, { x, z }, { x, z }, { x, z }], speed: 0, state: "walk", t: rnd(5), talkT: 1e9, flee: 0, vidaGang: g, hx: x, hz: z, punchT: 0 };
        const orig = H.pose.bind(H);
        H.pose = (dt, o) => {
          if (ped.state === "walk" && g.hostile <= 0) return orig(dt, { mode: (Math.floor(ped.t / 3 + i) % 3 === 0) ? "talk" : "idle", speed: 0 });
          if (ped.state === "walk" && g.hostile > 0) return orig(dt, ped.punchT > .7 ? { mode: "talk", speed: 0 } : { mode: "walk", speed: ped.chase || 0 });
          return orig(dt, o);
        };
        D.traffic.peds.push(ped);
        g.members.push(ped);
      }
      // carro da gangue estacionado
      if (!g.car || !D.traffic.cars.includes(g.car)) {
        const cx = e.a.x + e.dx * (pl.s + 9) - e.dz * (e.w / 2 - 1.2), cz = e.a.z + e.dz * (pl.s + 9) + e.dx * (e.w / 2 - 1.2);
        try { g.car = D.traffic.addCar(g.car_key || defsCar(g), cx, cz, Math.atan2(e.dx, e.dz), { color: g.carColor, persistent: true }); g.car.pos.y = ground(cx, cz) + .4; g.car.driver = null; } catch {}
      }
    }
    function defsCar(g) { return defs.find(d => d.name === g.name).car; }
    function update(dt) {
      const p = P();
      for (const g of gangs) {
        g.members = g.members.filter(m => D.traffic.peds.includes(m));
        const d2 = dist2(g.x, g.z, p.x, p.z);
        if (!g.members.length && d2 < 150 * 150 && d2 > 50 * 50) spawn(g);
        if (d2 < 55 * 55 && !g.announced) { g.announced = true; msg(`Território da <b style="color:#${g.color.toString(16).padStart(6, "0")}">${g.name}</b>. Cuidado, ó!`, 3.2); }
        if (d2 > 90 * 90) g.announced = false;
        // agressão contra a gangue: alguém caído ou fugindo vira guerra
        if (g.members.some(m => m.state === "down" || m.state === "dive" || m.state === "flee" && m.flee > 0)) {
          if (g.hostile <= 0) say(g.members[0]?.pos || p, "Pega ele, bonde!", 2);
          g.hostile = 35;
        }
        if (g.hostile > 0) {
          g.hostile -= dt;
          if (d2 > 160 * 160) g.hostile = 0;
        }
        for (const m of g.members) {
          m.t += dt;
          if (m.state !== "walk") continue;
          m.path.length = 0; m.path.push({ x: m.pos.x, z: m.pos.z }, { x: m.pos.x, z: m.pos.z }, { x: m.pos.x, z: m.pos.z }, { x: m.pos.x, z: m.pos.z });
          if (g.hostile > 0 && D.player.mode !== "dead") {
            const dx = p.x - m.pos.x, dz = p.z - m.pos.z, d = Math.hypot(dx, dz);
            m.yaw = Math.atan2(dx, dz);
            m.punchT = Math.max(0, m.punchT - dt);
            if (d > 1.3) { m.chase = D.player.mode === "car" ? 5.2 : 4.4; m.pos.x += dx / d * m.chase * dt; m.pos.z += dz / d * m.chase * dt; m.pos.y = ground(m.pos.x, m.pos.z, m.pos.y + 1); }
            else {
              m.chase = 0;
              if (m.punchT <= 0) {
                m.punchT = 1.1 + rnd(.4);
                if (D.player.mode === "foot" || D.player.mode === "surf") { D.hurtPlayer(rnd(5, 9)); W.shake?.(.3); }
                else if (D.player.car) D.player.car.addDamage?.(.03, 5);
                if (Math.random() < .4) say(m.pos, pick(g.lines), 1.6);
              }
            }
          } else {
            m.chase = 0;
            m.pos.x += (m.hx - m.pos.x) * Math.min(1, dt * .8); m.pos.z += (m.hz - m.pos.z) * Math.min(1, dt * .8);
            m.yaw += ((Math.atan2(g.x - m.pos.x, g.z - m.pos.z) - m.yaw + Math.PI * 3) % TAU - Math.PI) * Math.min(1, dt * 2);
            if (dist2(m.pos.x, m.pos.z, p.x, p.z) < 5 * 5 && Math.random() < dt * .25) say(m.pos, pick(g.lines), 2);
          }
          m.H.root.position.copy(m.pos);
          m.H.root.rotation.set(0, m.yaw, 0);
        }
      }
    }
    return { name: "gangues", update, gangs };
  }

  /* =====================================================================
     9. Governador de quadro: densidade e resolução reagem ao FPS
     ===================================================================== */
  function Wildlife() {
    const spots = [
      { key: "fauna-cavalo", name: "Cavalo · Ribeirão da Ilha", x: 412, z: 1118, period: 34, walk: 12, radius: 6.1, orient: .8, rest: "graze" },
      { key: "fauna-tigre", name: "Tigre · reserva fictícia do Campeche", x: 825, z: 877, period: 33, walk: 16, radius: 7.0, orient: 2.1, rest: "sit" },
    ];
    for (const [x, z, yaw] of [[99, 94, -.25], [688, -1390, Math.PI], [891, 852, Math.PI],
      [602, 30, Math.PI], [-509, 28, -Math.PI / 2]]) {
      W.locals?.add({ x, z, yaw, kind: "policial", pose: "idle", r: 8 });
    }
    function update(dt) {
      for (const spot of spots) {
        const distance = dist2(spot.x, spot.z, P().x, P().z);
        if (distance > 180 * 180) {
          if (spot.visual) spot.visual.root.visible = false;
          if (spot.fence) spot.fence.visible = false;
          continue;
        }
        if (!spot.visual && !spot.task && window.MTAActors) {
          spot.task = window.MTAActors.animalVisual(spot.key).then(visual => {
            if (!visual) return;
            spot.visual = visual;
            visual.root.name = spot.name;
            visual.root.visible = false;
            scene.add(visual.root);
            if (spot.key === "fauna-tigre") {
              const fence = Merger(), wood = lin(0x735744), metal = lin(0x58666a);
              for (const [dx, dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
                for (let offset = -9; offset < 10; offset += 3) {
                  const x = spot.x + dx * 9 + dz * offset;
                  const z = spot.z + dz * 9 + dx * offset;
                  const h = ground(x, z, sea(x, z) + 1.7);
                  fence.box(x, h + .78, z, .17, 1.56, .17, wood);
                  if (offset < 9) for (const height of [.52,1.12]) fence.box(x + dz * 1.5, h + height, z + dx * 1.5, dz ? 3 : .065, .077, dx ? 3 : .065, metal);
                }
              }
              const outline = new T.Mesh(fence.build(), vcMat("vc-reserva", { roughness: .88 }));
              outline.name = "Reserva fictícia do Campeche";
              outline.receiveShadow = true;
              scene.add(outline);
              spot.fence = outline;
            }
          }).catch(error => console.warn("Fauna:", spot.key, error.message));
        }
        if (!spot.visual) continue;
        const { root } = spot.visual;
        root.visible = distance < 130 * 130;
        if (spot.fence) spot.fence.visible = root.visible;
        if (!root.visible) continue;
        spot.clock = ((spot.clock ?? 0) + dt) % spot.period;
        if (spot.clock < spot.walk) spot.angle = ((spot.angle ?? spot.orient) + dt * .18) % TAU;
        const angle = spot.angle ?? spot.orient;
        const px = spot.x + Math.cos(angle) * spot.radius, pz = spot.z + Math.sin(angle) * spot.radius;
        const py = ground(px, pz, sea(px, pz) + 1.6);
        const open = !D.col.pointBlocked(px, pz, py + .48);
        const walking = open && spot.clock < spot.walk;
        if (open || !root.userData.placed) {
          root.position.set(open ? px : spot.x, open ? py : ground(spot.x, spot.z, sea(spot.x, spot.z) + 1.6), open ? pz : spot.z);
          root.rotation.y = -angle;
          root.userData.placed = true;
        }
        spot.visual.update(dt, walking ? spot.radius * .18 : 0, walking ? "walk" : spot.rest);
      }
    }
    return { name: "cavalo-e-tigre", update, spots };
  }

  function Governor() {
    let slow = 0, fast = 0;
    const base = D.traffic.lodK || 1;
    return {
      name: "governador",
      update(dt) {
        const dyn = D.dyn; if (!dyn) return;
        const fps = dyn.fps || 60;
        slow = fps < 30 ? slow + dt : Math.max(0, slow - dt * 2);
        fast = fps > 52 ? fast + dt : 0;
        if (slow > 3) {
          slow = 0;
          density = Math.max(.35, density - .15);
          D.traffic.lodK = Math.max(.55, (D.traffic.lodK || 1) - .1);
          if (dyn.min > .75) dyn.min = .75; // libera a resolução dinâmica abaixo de 1×
        } else if (fast > 8) {
          fast = 0;
          density = Math.min(1, density + .1);
          D.traffic.lodK = Math.min(base, (D.traffic.lodK || 1) + .05);
        }
      },
    };
  }

  const Vida = {};
  function init() {
    D = window.__mtaDebug; W = D.world; T = D.T3; scene = D.scene;
    B = BUDGET[D.quality] || BUDGET.media;
    const make = [["destruction", Destruction], ["glass", GlassSystem], ["emergency", EmergencySystem], ["birds", Birds], ["pets", Pets], ["sea", SeaLife], ["street", Street], ["gangs", Gangs], ["streetPolice", StreetPolice], ["platoon", Platoon], ["wildlife", Wildlife], ["governor", Governor]];
    for (const [key, fn] of make) {
      try { const s = fn(); s.key = key; Vida[key] = s; systems.push(s); }
      catch (e) { console.warn("Vida: sistema indisponível", key, e); failures.add(key + ": " + e.message); }
    }
    // módulos extras (casario etc.) recebem as mesmas ferramentas
    for (const make of window.MTAVidaExtras || []) {
      try { const s = make({ D, W, T, B, Merger, lin, rnd, pick, scene, mat, vcMat }); s.key = s.name; Vida[s.name] = s; systems.push(s); }
      catch (e) { console.warn("Vida: extra indisponível", e); failures.add("extra: " + e.message); }
    }
    // explosões vindas de outros sistemas (tanque, avião) também quebram vitrines
    const ex = W.explode;
    if (ex && !ex.vida) {
      W.explode = (p, k = 1) => { const r = ex(p, k); try { Vida.glass?.breakNear(p.x, p.z, 9 * k); } catch {} return r; };
      W.explode.vida = true;
    }
    ready = true;
  }
  const timing = {};
  function update(dt) {
    if (!ready) {
      const d = window.__mtaDebug;
      if (!d || !d.world || !d.T3 || d.state !== "play") return;
      init();
    }
    time += dt;
    for (const s of systems) {
      const t0 = performance.now();
      try { s.update(dt); }
      catch (e) { if (!failures.has(s.key)) { failures.add(s.key); console.warn("Vida:", s.key, e); } }
      timing[s.key] = (timing[s.key] || 0) * .9 + (performance.now() - t0) * .1;
    }
  }
  Object.assign(Vida, { update, timing, failures, get density() { return density; }, set density(v) { density = v; }, get budget() { return B; } });
  return Vida;
})();
