/* Armas do Manezinho TA (19/12/2026).
   Helicóptero militar (Beija-Flor · Aviação do Exército):
     Q troca a arma: metralhadora → míssil guiado → bombas. Clique (ou J) dispara a arma escolhida.
     R ou botão direito: míssil guiado a qualquer momento. B: bomba a qualquer momento.
     A mira segue a câmera (retícula no centro): dá para atirar para cima, para baixo e para os lados.
     O míssil trava no veículo que estiver perto da retícula (quadro dourado) e persegue o alvo.
     Mísseis e bombas recarregam sozinhos com o tempo.
   Rifle de precisão com luneta (arma de mão "rifle", tecla Q para escolher):
     botão direito (ou V) liga a luneta; segurando, ela desliga ao soltar. Roda do mouse dá zoom.
     Tiro na cabeça estoura a cabeça; no corpo, derruba.
   O jogo chama este módulo pelos ganchos marcados MTAARMAS-PATCH em manezinhogta.html.
   ?armas=0 desliga tudo e o helicóptero volta ao disparo antigo. */
window.MTAArmas = (() => {
  "use strict";
  if (new URLSearchParams(location.search).get("armas") === "0") return null;

  const MODES = [
    { id: "gun", name: "Metralhadora" },
    { id: "missile", name: "Míssil guiado" },
    { id: "bomb", name: "Bombas" },
  ];
  const MAX_MISSILES = 8, MAX_BOMBS = 6;
  const GOLD = "#e0bd6a", NAVY = "rgba(23,37,50,.88)";
  let X = null, D = null, T = null, V3 = null;
  let time = 0, heliSeen = -9, lastHeli = null;
  const missiles = [], bombs = [], chunks = [], stains = [], tracers = [], beheaded = new Map();
  const stats = { gun: 0, missiles: 0, bombs: 0, headshots: 0 };

  function ready() {
    if (X) return true;
    X = window.__mtaArms; D = window.__mtaDebug;
    if (!X || !D?.T3) { X = null; return false; }
    T = D.T3; V3 = T.Vector3;
    return true;
  }
  const v = (x = 0, y = 0, z = 0) => new V3(x, y, z);
  const scene = () => D.scene;
  const explode = (p, k) => (D.world?.explode ?? X.explode)(p, k);

  /* ---------------- HUD ---------------- */
  let hud = null, lockBox = null, scopeEl = null, chips = [], hint = null;
  function makeHud() {
    if (hud) return;
    hud = document.createElement("div");
    hud.style.cssText = "position:fixed;left:50%;bottom:96px;transform:translateX(-50%);display:none;flex-direction:column;align-items:center;gap:5px;z-index:40;pointer-events:none;font:600 13px system-ui,sans-serif";
    const row = document.createElement("div"); row.style.cssText = "display:flex;gap:6px";
    chips = MODES.map(() => { const c = document.createElement("div"); row.append(c); return c; });
    hint = document.createElement("div");
    hint.style.cssText = `color:${GOLD};background:${NAVY};padding:3px 10px;border-radius:6px;font-weight:500;font-size:12px`;
    hint.textContent = "Q troca · clique dispara · R míssil · B bomba · a mira segue a câmera";
    hud.append(row, hint); document.body.append(hud);
    lockBox = document.createElement("div");
    lockBox.style.cssText = `position:fixed;width:54px;height:54px;margin:-27px 0 0 -27px;border:2px solid ${GOLD};border-radius:4px;display:none;z-index:40;pointer-events:none;box-shadow:0 0 0 1px rgba(23,37,50,.7)`;
    const tag = document.createElement("div");
    tag.style.cssText = `position:absolute;top:58px;left:50%;transform:translateX(-50%);color:${GOLD};font:700 11px system-ui;letter-spacing:.08em;white-space:nowrap;text-shadow:0 1px 2px #000`;
    tag.textContent = "ALVO TRAVADO"; lockBox.append(tag); document.body.append(lockBox);
    // luneta: círculo, retículo fino com marcas e o resto da tela escuro
    scopeEl = document.createElement("div");
    scopeEl.style.cssText = "position:fixed;inset:0;display:none;z-index:39;pointer-events:none;background:radial-gradient(circle at 50% 50%,transparent 0,transparent calc(min(42vw,42vh) - 2px),#05080b calc(min(42vw,42vh)),#000 100%)";
    scopeEl.innerHTML = `<svg viewBox="-100 -100 200 200" style="position:absolute;left:50%;top:50%;width:min(84vw,84vh);height:min(84vw,84vh);transform:translate(-50%,-50%)">
      <circle r="99" fill="none" stroke="#000" stroke-width="2.2"/>
      <g stroke="#0a0d10" stroke-width=".55">
        <line x1="-99" y1="0" x2="-5" y2="0"/><line x1="5" y1="0" x2="99" y2="0"/>
        <line x1="0" y1="-99" x2="0" y2="-5"/><line x1="0" y1="5" x2="0" y2="99"/>
      </g>
      <g stroke="#0a0d10" stroke-width="2.4">
        <line x1="-99" y1="0" x2="-60" y2="0"/><line x1="60" y1="0" x2="99" y2="0"/><line x1="0" y1="60" x2="0" y2="99"/>
      </g>
      <g fill="#0a0d10">${[-40, -30, -20, -10, 10, 20, 30, 40].map(k => `<circle cx="${k}" cy="0" r=".9"/><circle cx="0" cy="${k}" r=".9"/>`).join("")}</g>
      <circle r=".7" fill="#c0392b"/>
    </svg>
    <div data-zoom style="position:absolute;left:50%;bottom:5vh;transform:translateX(-50%);color:${GOLD};font:600 13px system-ui;background:${NAVY};padding:4px 12px;border-radius:6px">LUNETA</div>`;
    document.body.append(scopeEl);
  }
  function paintChips(S) {
    MODES.forEach((m, i) => {
      const on = S.mode === i;
      const count = m.id === "missile" ? ` ${S.missiles}/${MAX_MISSILES}` : m.id === "bomb" ? ` ${S.bombs}/${MAX_BOMBS}` : " ∞";
      const c = chips[i];
      c.textContent = m.name + count;
      c.style.cssText = `padding:5px 11px;border-radius:7px;border:1.5px solid ${on ? GOLD : "rgba(224,189,106,.35)"};` +
        `background:${on ? GOLD : NAVY};color:${on ? "#172532" : GOLD};`;
    });
  }

  /* ---------------- malhas ---------------- */
  let mats = null;
  function materials() {
    if (mats) return mats;
    mats = {
      body: new T.StandardMaterial({ color: 0xe6e3da, roughness: .45, metalness: .3 }),
      olive: new T.StandardMaterial({ color: 0x4d593d, roughness: .7, metalness: .2 }),
      dark: new T.StandardMaterial({ color: 0x2a2e30, roughness: .5, metalness: .6 }),
      flame: new T.BasicMaterial({ color: 0xffb04a, transparent: true, opacity: .95, blending: 2, depthWrite: false }),
      tracer: new T.BasicMaterial({ color: 0xffd48a, transparent: true, opacity: .9, blending: 2, depthWrite: false }),
      ring: new T.BasicMaterial({ color: 0xe0bd6a, transparent: true, opacity: .85, depthWrite: false }),
      blood: new T.StandardMaterial({ color: 0x5a0608, roughness: .35, metalness: 0, transparent: true, opacity: .92, depthWrite: false }),
      gore: [0x6e0a0c, 0x8c1414, 0xc99a84, 0x4a0507].map(c => new T.StandardMaterial({ color: c, roughness: .6 })),
    };
    return mats;
  }
  const geo = {};
  function g(name, make) { return geo[name] ??= make(); }
  function missileMesh() {
    const M = materials(), grp = new T.Group();
    const body = new T.Mesh(g("mb", () => new T.Cylinder(.085, .085, 1.35, 10)), M.body); body.rotation.x = Math.PI / 2; grp.add(body);
    const nose = new T.Mesh(g("mn", () => new T.Cone(.085, .3, 10)), M.olive); nose.rotation.x = Math.PI / 2; nose.position.z = .82; grp.add(nose);
    for (let k = 0; k < 4; k++) {
      const fin = new T.Mesh(g("mf", () => new T.Box(.02, .26, .24)), M.dark);
      fin.position.set(Math.cos(k * Math.PI / 2) * .12, Math.sin(k * Math.PI / 2) * .12, -.55); fin.rotation.z = k * Math.PI / 2; grp.add(fin);
    }
    const flame = new T.Mesh(g("mfl", () => new T.Sphere(.16, 8, 6)), M.flame); flame.position.z = -.78; flame.scale.set(1, 1, 2.2); grp.add(flame);
    grp.userData.flame = flame;
    return grp;
  }
  function bombMesh() {
    const M = materials(), grp = new T.Group();
    const body = new T.Mesh(g("bb", () => new T.Cylinder(.2, .2, .9, 12)), M.olive); grp.add(body);
    const nose = new T.Mesh(g("bn", () => new T.Sphere(.2, 12, 8)), M.olive); nose.position.y = -.45; grp.add(nose);
    for (let k = 0; k < 4; k++) {
      const fin = new T.Mesh(g("bf", () => new T.Box(.02, .3, .34)), M.dark);
      fin.position.y = .5; fin.rotation.y = k * Math.PI / 4; grp.add(fin);
    }
    return grp;
  }
  let ring = null;
  function impactRing() {
    if (ring) return ring;
    ring = new T.Mesh(new T.Torus(3.2, .14, 6, 48), materials().ring);
    ring.rotation.x = Math.PI / 2; ring.renderOrder = 8; ring.visible = false; scene().add(ring);
    return ring;
  }
  function tracer(from, to) {
    let t = tracers.find(x => x.life <= 0);
    if (!t) {
      if (tracers.length >= 14) return;
      const mesh = new T.Mesh(g("tr", () => new T.Box(1, 1, 1)), materials().tracer);
      mesh.renderOrder = 7; mesh.frustumCulled = false; scene().add(mesh);
      t = { mesh, life: 0 }; tracers.push(t);
    }
    const len = from.distanceTo(to);
    t.mesh.position.copy(from).lerp(to, .5); t.mesh.lookAt(to);
    t.mesh.scale.set(.06, .06, len); t.mesh.visible = true; t.life = .05;
  }

  /* ---------------- helicóptero ---------------- */
  function state(A) {
    return A.arm ??= { mode: 0, missiles: MAX_MISSILES, bombs: MAX_BOMBS, gunCD: 0, missileCD: 0, bombCD: 0, regenM: 0, regenB: 0, side: 1, lock: null, lockT: 0 };
  }
  const fwd = A => v(Math.sin(A.yaw), 0, Math.cos(A.yaw));
  const right = A => v(Math.cos(A.yaw), 0, -Math.sin(A.yaw));
  const camDir = () => { const d = v(); X.camera.getWorldDirection(d); return d; };
  function aimHit(A, range = 700) { return X.combat.castRay(X.camera.position.clone(), camDir(), range, A); }

  function findLock(A) {
    const cam = X.camera.position, dir = camDir();
    let best = null, bestScore = Math.cos(7 * Math.PI / 180);
    for (const car of X.traffic.cars) {
      if (car === A || car.sunk || !car.group?.parent) continue;
      const to = v(car.pos.x - cam.x, car.pos.y + .8 - cam.y, car.pos.z - cam.z), dist = to.length();
      if (dist < 12 || dist > 750) continue;
      const score = to.dot(dir) / dist;
      if (score > bestScore) { bestScore = score; best = car; }
    }
    return best;
  }

  function fireGun(A, aim) {
    const muzzle = A.pos.clone().addScaledVector(fwd(A), 3.4); muzzle.y += .05;
    const dir = aim.point.clone().sub(muzzle);
    if (dir.lengthSq() < 4) dir.copy(camDir()); dir.normalize();
    dir.x += (Math.random() - .5) * .016; dir.y += (Math.random() - .5) * .016; dir.z += (Math.random() - .5) * .016; dir.normalize();
    const hit = X.combat.castRay(muzzle, dir, 450, A);
    tracer(muzzle, hit.point);
    X.sparks.spawn(muzzle.x, muzzle.y, muzzle.z, dir.x * 30, dir.y * 30, dir.z * 30, .1, .35, .1, 1, .85, .45, 1, 0, .3);
    if (hit.kind !== "none") {
      for (let a = 0; a < 4; a++) X.sparks.spawn(hit.point.x, hit.point.y, hit.point.z, (Math.random() - .5) * 6, Math.random() * 5, (Math.random() - .5) * 6, .3, .4, .1, 1, .8, .4, 1, 14, .4);
      if (hit.kind === "car") {
        hit.v.addDamage(.12, 12);
        if (hit.v.dead && !hit.v.boomed) { hit.v.boomed = true; explode(hit.v.pos.clone(), .8); }
      } else if (hit.kind === "ped") X.traffic.knock(hit.p, dir.x * 9, dir.z * 9, 9, { down: 7, phrases: ["Ai!"], hit: true });
      else X.smoke.spawn(hit.point.x, hit.point.y, hit.point.z, 0, .8, 0, .8, .3, 1.4, .75, .72, .68, .5, 0, 1);
    }
    X.audio?.gunshot?.();
    if (Math.random() < .15) X.crime("shoot");
    stats.gun++;
  }

  function launchMissile(A, S, aim) {
    if (S.missileCD > 0) return;
    if (S.missiles <= 0) { X.msg("Sem mísseis: recarregando…", 1.2); S.missileCD = .6; return; }
    S.missiles--; S.missileCD = .45; S.side = -S.side;
    const pos = A.pos.clone().addScaledVector(right(A), 1.55 * S.side).addScaledVector(fwd(A), .8); pos.y -= .45;
    const target = S.lock;
    const goal = target ? v(target.pos.x, target.pos.y + .8, target.pos.z) : aim.point.clone();
    const dir = goal.clone().sub(pos).normalize();
    const vel = dir.multiplyScalar(48).add(v(A.vx || 0, A.vy || 0, A.vz || 0));
    const mesh = missileMesh(); mesh.position.copy(pos); mesh.lookAt(pos.clone().add(vel)); scene().add(mesh);
    missiles.push({ pos, vel, target, aim: aim.point.clone(), life: 0, mesh, owner: A });
    X.audio?.whoosh?.(.6); X.audio?.crash?.(4);
    X.crime("shoot"); stats.missiles++;
  }

  function dropBomb(A, S) {
    if (S.bombCD > 0) return;
    if (S.bombs <= 0) { X.msg("Sem bombas: recarregando…", 1.2); S.bombCD = .6; return; }
    S.bombs--; S.bombCD = .55;
    const pos = A.pos.clone(); pos.y -= 1.5;
    const vel = v(A.vx || 0, Math.min(0, A.vy || 0), A.vz || 0);
    const mesh = bombMesh(); mesh.position.copy(pos); scene().add(mesh);
    bombs.push({ pos, vel, life: 0, mesh, owner: A });
    X.audio?.whoosh?.(.3);
    stats.bombs++;
  }

  // onde a bomba cai, se soltar agora (simulação rápida da queda)
  function predictImpact(A) {
    const p = A.pos.clone(); p.y -= 1.5;
    const vel = v(A.vx || 0, Math.min(0, A.vy || 0), A.vz || 0);
    for (let k = 0; k < 260; k++) {
      vel.y -= 9.8 * .04; vel.multiplyScalar(1 - .02 * .04); p.addScaledVector(vel, .04);
      const ground = X.ground(p.x, p.z, p.y + 2);
      if (p.y <= ground || (p.y <= 0 && X.terrain(p.x, p.z) < 0)) { p.y = Math.max(ground, p.y <= 0 ? 0 : ground) + .15; return p; }
    }
    return null;
  }

  function heli(A, dt, keys) {
    if (!ready()) return false;
    makeHud();
    const S = state(A);
    heliSeen = time; lastHeli = A;
    S.gunCD -= dt; S.missileCD = Math.max(0, S.missileCD - dt); S.bombCD = Math.max(0, S.bombCD - dt);
    if (S.missiles < MAX_MISSILES && (S.regenM += dt) > 3.5) { S.regenM = 0; S.missiles++; }
    if (S.bombs < MAX_BOMBS && (S.regenB += dt) > 5) { S.regenB = 0; S.bombs++; }
    // trava de míssil: o veículo mais perto da retícula
    const lock = findLock(A);
    if (lock === S.lock) S.lockT += dt; else { S.lock = lock; S.lockT = 0; }
    const aim = aimHit(A);
    const mode = MODES[S.mode].id;
    if (mode === "gun" && (keys.trigger || keys.held) && S.gunCD <= 0) { S.gunCD = .075; fireGun(A, aim); }
    if (mode === "missile" && keys.trigger) launchMissile(A, S, aim);
    if (mode === "bomb" && keys.trigger) dropBomb(A, S);
    if (keys.missile) launchMissile(A, S, aim);
    if (keys.bomb) dropBomb(A, S);
    // marca da bomba no chão
    const r = impactRing();
    const showRing = mode === "bomb";
    if (showRing) { const p = predictImpact(A); r.visible = !!p; if (p) r.position.copy(p); }
    else r.visible = false;
    hud.style.display = "flex"; paintChips(S);
    paintLock(mode === "missile" ? S.lock : null);
    return true;
  }
  function paintLock(target) {
    if (!target) { lockBox.style.display = "none"; return; }
    const p = v(target.pos.x, target.pos.y + .8, target.pos.z).project(X.camera);
    if (p.z > 1) { lockBox.style.display = "none"; return; }
    lockBox.style.display = "block";
    lockBox.style.left = ((p.x + 1) / 2 * innerWidth) + "px";
    lockBox.style.top = ((1 - p.y) / 2 * innerHeight) + "px";
  }
  function cycle(A) {
    if (!ready()) return;
    const S = state(A); S.mode = (S.mode + 1) % MODES.length;
    X.msg(`Arma do helicóptero: <b>${MODES[S.mode].name}</b>`, 1.4);
    X.audio?.click?.();
  }

  /* ---------------- projéteis ---------------- */
  function hitsSomething(p, owner, target) {
    const ground = X.ground(p.x, p.z, p.y + 2);
    if (p.y <= ground + .1) return "ground";
    if (p.y <= .05 && X.terrain(p.x, p.z) < 0) return "water";
    if (X.blocked(p.x, p.z, p.y)) return "wall";
    for (const car of X.traffic.cars) {
      if (car === owner || car.sunk) continue;
      if (Math.abs(car.pos.x - p.x) < 3.2 && Math.abs(car.pos.z - p.z) < 3.2 && p.y > car.pos.y - .5 && p.y < car.pos.y + (car.t?.H ?? 1.6) + .6) return "car";
    }
    if (target && Math.hypot(target.pos.x - p.x, target.pos.y + .8 - p.y, target.pos.z - p.z) < 2.4) return "car";
    return null;
  }
  function splash(p) {
    for (let k = 0; k < 30; k++) {
      const a = Math.random() * Math.PI * 2, s = 2 + Math.random() * 6;
      X.smoke.spawn(p.x, .1, p.z, Math.cos(a) * s, 5 + Math.random() * 8, Math.sin(a) * s, 1.4, 1.2, 3.2, .85, .93, 1, .85, 14, .4);
    }
  }
  function updateMissiles(dt) {
    for (let i = missiles.length - 1; i >= 0; i--) {
      const m = missiles[i];
      m.life += dt;
      const alive = m.target && !m.target.sunk && m.target.group?.parent;
      const goal = alive ? v(m.target.pos.x, m.target.pos.y + .8, m.target.pos.z) : m.aim;
      const speed = Math.min(125, m.vel.length() + 70 * dt);
      const cur = m.vel.clone().normalize();
      if (m.life > .12) {
        const want = goal.clone().sub(m.pos).normalize();
        cur.lerp(want, Math.min(1, (alive ? 3.2 : 2.2) * dt)).normalize();
      }
      m.vel.copy(cur).multiplyScalar(speed);
      let boom = null;
      const steps = Math.max(1, Math.ceil(speed * dt / 1.5));
      for (let s = 0; s < steps && !boom; s++) {
        m.pos.addScaledVector(m.vel, dt / steps);
        boom = m.life > .05 ? hitsSomething(m.pos, m.owner, alive ? m.target : null) : null;
      }
      if (!boom && m.life > 8) boom = "air";
      m.mesh.position.copy(m.pos); m.mesh.lookAt(m.pos.clone().add(m.vel));
      m.mesh.userData.flame.scale.set(1, 1, 1.8 + Math.random() * .9);
      const tail = m.pos.clone().addScaledVector(cur, -.9);
      X.smoke.spawn(tail.x, tail.y, tail.z, (Math.random() - .5) * .4, .25, (Math.random() - .5) * .4, 1.3, .45, 1.4, .82, .82, .8, .6, -.1, .6);
      X.sparks.spawn(tail.x, tail.y, tail.z, -cur.x * 8, -cur.y * 8, -cur.z * 8, .12, .5, .15, 1, .62, .22, 1, 0, .4);
      if (boom) {
        scene().remove(m.mesh); missiles.splice(i, 1);
        if (boom === "water") { splash(m.pos); explode(v(m.pos.x, .2, m.pos.z), .9); }
        else explode(m.pos.clone(), 1.35);
        X.crime("shoot");
      }
    }
    for (let i = bombs.length - 1; i >= 0; i--) {
      const b = bombs[i];
      b.life += dt;
      b.vel.y -= 9.8 * dt; b.vel.multiplyScalar(1 - .02 * dt);
      let boom = null;
      const steps = Math.max(1, Math.ceil(b.vel.length() * dt / 1.2));
      for (let s = 0; s < steps && !boom; s++) { b.pos.addScaledVector(b.vel, dt / steps); boom = b.life > .15 ? hitsSomething(b.pos, b.owner, null) : null; }
      if (!boom && b.life > 14) boom = "air";
      b.mesh.position.copy(b.pos);
      const look = b.pos.clone().add(b.vel); b.mesh.lookAt(look); b.mesh.rotateX(Math.PI / 2);
      if (boom) {
        scene().remove(b.mesh); bombs.splice(i, 1);
        if (boom === "water") { splash(b.pos); explode(v(b.pos.x, .2, b.pos.z), 1.2); }
        else {
          explode(b.pos.clone(), 1.9);
          setTimeout(() => explode(b.pos.clone().add(v((Math.random() - .5) * 5, 0, (Math.random() - .5) * 5)), 1.1), 140);
        }
        X.crime("shoot"); X.crime("shoot");
      }
    }
    for (const t of tracers) if (t.life > 0 && (t.life -= dt) <= 0) t.mesh.visible = false;
  }

  /* ---------------- rifle de precisão ---------------- */
  let scope = { on: false, held: 0, pressed: false };
  function headNodes(H) {
    if (H._mtaHeads) return H._mtaHeads;
    const out = [];
    H.root.traverse(n => { if (/^head$/i.test(n.name)) out.push(n); });
    for (const k of ["head", "cabeca"]) { const n = H.rig?.[k] ?? H.parts?.[k]; if (n?.isObject3D && !out.includes(n)) out.push(n); }
    return H._mtaHeads = out;
  }
  function headCenter(p) {
    const body = v(p.pos.x, p.pos.y + 1.6 * (p.H.root.scale?.y || 1), p.pos.z);
    for (const n of headNodes(p.H)) {
      if (!n.isBone) continue;
      const w = v(); n.getWorldPosition(w); w.y += .09;
      if (w.distanceTo(body) < .9) return w; // osso atualizado (modelo visível)
    }
    return body;
  }
  function sniperShot(camera, hitInfo) {
    if (!ready()) return false;
    const origin = camera.position.clone(), dir = v(); camera.getWorldDirection(dir);
    let block = Infinity;
    if (hitInfo && hitInfo.kind !== "ped" && hitInfo.kind !== "none") block = origin.distanceTo(hitInfo.point) + .4;
    let best = null, bestT = Infinity;
    for (const p of X.traffic.allPeds()) {
      if (p.headless || !p.H?.root?.parent) continue;
      const h = headCenter(p);
      const t = h.clone().sub(origin).dot(dir);
      if (t < 0 || t > block || t > 950 || t > bestT) continue;
      const miss = origin.clone().addScaledVector(dir, t).distanceTo(h);
      if (miss < .21) { best = { p, h }; bestT = t; }
    }
    if (!best) return false;
    blowHead(best.p, best.h, dir);
    return true;
  }
  function blowHead(p, h, dir) {
    const feetY = p.pos.y;
    const saved = [];
    for (const n of headNodes(p.H)) { saved.push([n, n.scale.clone()]); n.scale.setScalar(.001); }
    beheaded.set(p, saved); p.headless = true;
    X.traffic.knock(p, dir.x * 11, dir.z * 11, 14, { down: 1e6, silent: true, hit: false });
    // névoa vermelha, respingos e lampejo do impacto
    for (let k = 0; k < 46; k++) {
      const s = 1.5 + Math.random() * 5;
      X.smoke.spawn(h.x, h.y, h.z, dir.x * 4 + (Math.random() - .5) * s, Math.random() * 3 + .5, dir.z * 4 + (Math.random() - .5) * s,
        .6 + Math.random() * .7, .22, .7, .45 + Math.random() * .15, .02, .03, 1, 6, 1.1);
    }
    for (let k = 0; k < 14; k++) X.sparks.spawn(h.x, h.y, h.z, (Math.random() - .5) * 7, Math.random() * 5, (Math.random() - .5) * 7, .2, .35, .08, 1, .28, .18, 1, 10, .6);
    const M = materials();
    for (let k = 0; k < 12; k++) {
      const mesh = new T.Mesh(g("chunk", () => new T.Box(.07, .05, .06)), M.gore[k % M.gore.length]);
      mesh.position.copy(h); scene().add(mesh);
      chunks.push({ mesh, vel: v(dir.x * 5 + (Math.random() - .5) * 6, 2 + Math.random() * 4, dir.z * 5 + (Math.random() - .5) * 6), spin: v(Math.random() * 9, Math.random() * 9, Math.random() * 9), life: 0 });
    }
    const stain = new T.Mesh(g("stain", () => new T.Cylinder(1, 1, .01, 18)), M.blood);
    const gy = Math.max(X.ground(p.pos.x, p.pos.z, feetY + 1), feetY);
    stain.position.set(p.pos.x + dir.x * 1.1, gy + .03, p.pos.z + dir.z * 1.1); stain.scale.set(.1, 1, .1);
    scene().add(stain); stains.push({ mesh: stain, life: 0 });
    X.audio?.crash?.(7); X.audio?.ricochet?.();
    X.crime("shoot");
    stats.headshots++;
    if (stats.headshots === 1) X.msg("<b>Tiro na cabeça!</b>", 1.4);
  }
  function updateGore(dt) {
    for (let i = chunks.length - 1; i >= 0; i--) {
      const c = chunks[i]; c.life += dt;
      c.vel.y -= 9.8 * dt; c.mesh.position.addScaledVector(c.vel, dt);
      c.mesh.rotation.x += c.spin.x * dt; c.mesh.rotation.y += c.spin.y * dt;
      const gy = X.ground(c.mesh.position.x, c.mesh.position.z, c.mesh.position.y + .5);
      if (c.mesh.position.y < gy + .03) { c.mesh.position.y = gy + .03; c.vel.multiplyScalar(.3); c.vel.y = Math.abs(c.vel.y) * .2; c.spin.multiplyScalar(.5); }
      if (c.life > 6) { scene().remove(c.mesh); chunks.splice(i, 1); }
    }
    for (let i = stains.length - 1; i >= 0; i--) {
      const s = stains[i]; s.life += dt;
      const r = Math.min(.85, .1 + s.life * .9); s.mesh.scale.set(r, 1, r * .8);
      if (s.life > 40) { scene().remove(s.mesh); stains.splice(i, 1); }
    }
    // pedestre que levantou ou sumiu: cabeça volta (o boneco pode ser reaproveitado)
    if ((time * 4 | 0) !== ((time - dt) * 4 | 0)) {
      const live = new Set(X.traffic.allPeds());
      for (const [p, saved] of beheaded) {
        if (p.state === "down" && live.has(p)) continue;
        for (const [n, s] of saved) n.scale.copy(s);
        p.headless = false; beheaded.delete(p);
      }
    }
  }
  function updateScope(dt) {
    const J = X.player, NA = X.input, rifle = J.mode === "foot" && X.combat.weapon === "rifle";
    if (!rifle) { if (scope.on) setScope(false); return; }
    const toggle = NA.hit("mouse2", "KeyV");
    if (toggle) { setScope(!scope.on); scope.held = 0; }
    else if (scope.on) {
      if (NA.mouseHeld[2]) scope.held += dt;
      else if (scope.held > .35) setScope(false);
    }
    if (scope.on) {
      const fov = Math.max(4.5, Math.min(22, 9.5 * X.cam.zoom));
      J.sniperScope = { fov };
      scopeEl.querySelector("[data-zoom]").textContent = `LUNETA ×${(62 / fov).toFixed(1)} · roda = zoom · clique = tiro`;
    }
  }
  function setScope(on) {
    makeHud();
    scope.on = on;
    if (!on) X.player.sniperScope = null;
    scopeEl.style.display = on ? "block" : "none";
    const cross = document.getElementById("cross"); if (cross) cross.style.visibility = on ? "hidden" : "";
    if (on) X.audio?.click?.();
  }

  /* ---------------- laço por quadro (via MTAVida) ---------------- */
  (window.MTAVidaExtras ??= []).push(function Armas() {
    return {
      name: "armas",
      update(dt) {
        if (!ready()) return;
        time += dt;
        makeHud();
        updateMissiles(dt);
        updateGore(dt);
        updateScope(dt);
        const inHeli = X.player.mode === "car" && X.player.car === lastHeli && time - heliSeen < .3;
        if (!inHeli) { hud.style.display = "none"; lockBox.style.display = "none"; if (ring) ring.visible = false; }
      },
    };
  });

  return { heli, cycle, sniperShot, stats, get missiles() { return missiles.length; }, get bombs() { return bombs.length; } };
})();
