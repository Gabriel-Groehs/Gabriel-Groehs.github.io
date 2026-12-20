/* Manezinho TA — Centro 2.0 (manezinhogta.html?v2).
   Ruas, costa e pontes reais do Centro de Florianópolis em escala 1:1, numa região
   a leste da ilha do jogo. As ruas entram no mesmo grafo do jogo: prédios-padrão,
   calçadas, casario, tráfego e pedestres saem delas como no resto do mapa.
   Dados © OpenStreetMap contributors (ODbL), em centro-v2.js. */
window.MTAV2 = (() => {
  "use strict";
  const D = window.MTAV2Data;
  if (!D) return undefined;
  const F = D.frame;
  const joined = window.MTACentroIntegrado;
  const toWorld = (lon, lat) => [F.x0 + (lon - F.lon) * F.kx, F.zc + (F.lat - lat) * F.kz];
  const toGeo = (x, z) => [F.lon + (x - F.x0) / F.kx, F.lat - (z - F.zc) / F.kz];
  const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

  // Morro da Cruz, suavizado para não engolir as ruas da encosta
  const [hillX, hillZ] = toWorld(-48.5352, -27.5905);
  const HILL = 34, HILL_R = 360;

  // pontes reais (tabuleiro sobre a água): Hercílio Luz, Colombo Salles e Pedro Ivo.
  // Cada ponte segue a polilinha do OSM; o tabuleiro é um arco suave de ponta a ponta.
  const bridges = D.bridges.map(b => {
    const segs = [];
    let total = 0;
    for (let i = 0; i < b.path.length - 1; i++) {
      const [ax, az] = b.path[i], [bx, bz] = b.path[i + 1], len = Math.hypot(bx - ax, bz - az);
      if (len < .5) continue;
      segs.push({ ax, az, bx, bz, len, ux: (bx - ax) / len, uz: (bz - az) / len, s0: total, ang: Math.atan2(bz - az, bx - ax) });
      total += len;
    }
    const hl = /Herc/.test(b.name);
    const first = segs[0], last = segs.at(-1);
    const start = first && joined?.survey(first.ax, first.az);
    const end = last && joined?.survey(last.bx, last.bz);
    return { name: b.name, segs, len: total, hl, start: start ? Math.max(5, start + .45) : 9.4,
      end: end ? Math.max(5, end + .45) : 9.4, top: hl ? (joined ? 30.86 : 20) : 17, hw: 8.2 };
  }).filter(b => b.segs.length);
  const deckHeight = (b, s) => {
    const t = Math.min(1, Math.max(0, s / b.len));
    const base = b.start + (b.end - b.start) * t;
    return base + Math.max(0, b.top - (b.start + b.end) / 2) * 4 * t * (1 - t);
  };
  function pointAt(b, s) {
    for (const g of b.segs) if (s <= g.s0 + g.len || g === b.segs[b.segs.length - 1]) {
      const t = Math.min(g.len, Math.max(0, s - g.s0));
      return { x: g.ax + g.ux * t, z: g.az + g.uz * t, ux: g.ux, uz: g.uz, ang: g.ang };
    }
  }
  // distância lateral e posição ao longo da ponte (null se fora do tabuleiro)
  function onBridge(b, x, z, margin) {
    for (const g of b.segs) {
      const rx = x - g.ax, rz = z - g.az, al = rx * g.ux + rz * g.uz;
      if (al < -1 || al > g.len + 1) continue;
      if (Math.abs(-rx * g.uz + rz * g.ux) < b.hw + margin) return g.s0 + al;
    }
    return null;
  }
  const RAMP = 55;

  function register(profiles, node, edge, tools = {}) {
    const P = profiles;
    P["v2-orla"] = { ...P.bm, w: 11.5, speed: 16, median: false, sides: [1] };
    P["v2-av"] = { ...P.centro, w: 11, speed: 14, hmin: 14, hmax: 46, density: .6 };
    P["v2-rua"] = { ...P.centro, w: 9, speed: 11, hmin: 9, hmax: 30, density: .65 };
    P["v2-via"] = { ...P.rodovia, w: 12, speed: 18 };
    P["v2-alca"] = { ...P.rodovia, w: 8, speed: 12 };
    P["v2-ponte"] = { ...P.bridge, w: 12, speed: 16 };
    // ruas de bairro: o casario preenche as quadras perto do jogador (orçamento fixo)
    P["sj-bairro"] ??= { ...P.estreito, w: 8.4, speed: 8, hmin: 5, hmax: 15, style: "vila", sides: [], sparse: true };
    if (joined) P["v2-local"] = { ...P["sj-bairro"] };
    for (const [id, x, z] of D.nodes) node(id, x, z);
    for (const [a, b, style, nameIndex, bridge, sides] of D.edges) {
      const st = bridge && style !== "v2-local" ? "v2-ponte" : style === "v2-local" && !joined ? "sj-bairro" : style;
      const opts = { smooth: 4 };
      if (nameIndex) opts.name = D.names[nameIndex];
      if (joined) opts.sides = [];
      else if (sides && st !== "sj-bairro") opts.sides = sides;
      try { edge(a, b, st, opts); } catch (error) { console.warn("Centro 2.0: trecho ignorado", a, b, error.message); }
    }
    if (tools.deck) for (const b of bridges) for (const g of b.segs) {
      // um tabuleiro por trecho, com meia sobreposição nas juntas
      tools.deck({ name: "V2:" + b.name, cx: (g.ax + g.bx) / 2, cz: (g.az + g.bz) / 2, ang: g.ang, hl: g.len / 2 + .6, hw: b.hw,
        h: u => deckHeight(b, g.s0 + (u + 1) / 2 * g.len), deck: true });
    }
  }

  function elevation(x, z, height, coast) {
    if (x < D.x0 - 260) return height;
    if (coast <= 0) return height; // água: fundo do jogo
    const edge = Math.min(x - D.x0, D.x1 - x, z - D.z0, D.z1 - z);
    // aterro urbano a ~9,5 m: abaixo disso o motor pinta areia de praia
    let h = 1.3 + 8.3 * smooth(2, 30, coast);
    const d = Math.hypot(x - hillX, z - hillZ);
    if (d < HILL_R * 2.4) h += HILL * Math.exp(-(d * d) / (HILL_R * HILL_R)) * smooth(10, 160, coast);
    const measured = joined?.survey(x, z);
    if (measured != null) h = Math.max(.35, measured + .3);
    for (const b of bridges) for (const [g, back] of [[b.segs[0], true], [b.segs[b.segs.length - 1], false]]) {
      // rampas de acesso nas cabeceiras, no prolongamento do primeiro e do último trecho
      const ox = back ? g.ax : g.bx, oz = back ? g.az : g.bz, dx = back ? -g.ux : g.ux, dz = back ? -g.uz : g.uz;
      const rx = x - ox, rz = z - oz, out = rx * dx + rz * dz, side = Math.abs(-rx * dz + rz * dx);
      const deck = back ? b.start : b.end;
      if (side < b.hw + 4 && out >= 0 && out < RAMP) {
        h = joined ? deck + (h - deck) * smooth(0, RAMP, out) : Math.max(h, deck - (deck - 6) * smooth(0, RAMP, out));
      }
    }
    return edge < 160 ? -6 + (h + 6) * smooth(0, 160, edge) : h;
  }

  // chão urbano (cinza de calçamento) no Centro; o alto do Morro da Cruz fica verde
  function urban(x, z) {
    const edge = Math.min(x - D.x0, D.x1 - x, z - D.z0, D.z1 - z);
    if (edge < 0) return 0;
    return smooth(0, 120, edge) * smooth(HILL_R * .45, HILL_R * .9, Math.hypot(x - hillX, z - hillZ));
  }

  const NAMES = [
    ["Praça XV de Novembro", -48.5489, -27.5966, 70],
    ["Mercado Público", -48.5528, -27.5973, 55],
    ["Catedral Metropolitana", -48.5484, -27.5958, 35],
  ];
  function zone(x, z, height = 0) {
    if (x < D.x0 - 200) return null;
    for (const b of bridges) if (onBridge(b, x, z, 2) != null) return b.name;
    const [lon, lat] = toGeo(x, z);
    for (const [name, nlon, nlat, r] of NAMES) {
      const [px, pz] = toWorld(nlon, nlat);
      if (Math.hypot(x - px, z - pz) < r) return name;
    }
    if (lon < -48.5672) return "Estreito · Continente";
    if (Math.hypot(x - hillX, z - hillZ) < HILL_R && lon > -48.541) return "Morro da Cruz";
    if (lat > -27.5895 && lon > -48.5515) return lon > -48.536 ? "Agronômica · Beira-Mar Norte" : "Beira-Mar Norte";
    if (lat < -27.5985) return "Prainha · Centro";
    return "Centro · Florianópolis";
  }

  const labels = [
    ["Centro 2.0", ...toWorld(-48.5505, -27.5955)],
    ["Beira-Mar Norte", ...toWorld(-48.5440, -27.5862)],
    ["Estreito", ...toWorld(-48.5710, -27.5900)],
    ["Ponte Hercílio Luz", ...toWorld(-48.5672, -27.5935)],
  ];

  // início do jogo: rua mais próxima da Praça XV
  function spawnPoint() {
    const [px, pz] = toWorld(-48.5493, -27.5972);
    let best = null, bd = 1e9;
    for (const [, x, z] of D.nodes) {
      const d = Math.hypot(x - px, z - pz);
      if (d < bd) { bd = d; best = [x, z]; }
    }
    return best;
  }

  // tabuleiro visível das pontes: laje, guarda-corpos e pilares até o fundo
  function mountDecks(dbg) {
    const T = dbg.T3, scene = dbg.scene;
    if (!T || !scene || !T.Box) return;
    const slab = new T.StandardMaterial({ color: 0x8d8f8c, roughness: .9 });
    const rail = new T.StandardMaterial({ color: 0xc9ccc8, roughness: .6, metalness: .3 });
    const steel = new T.StandardMaterial({ color: 0x4f5358, roughness: .55, metalness: .5 });
    const root = new T.Group();
    root.name = "centro-v2-pontes";
    // junta as peças de cada material numa única malha (poucas chamadas de desenho)
    const parts = new Map();
    const add = mesh => {
      mesh.updateMatrix();
      mesh.geometry.applyMatrix4(mesh.matrix);
      if (!parts.has(mesh.material)) parts.set(mesh.material, []);
      parts.get(mesh.material).push(mesh.geometry);
    };
    for (const b of bridges) {
      const n = Math.max(8, Math.round(b.len / 20)), seg = b.len / n;
      for (let i = 0; i < n; i++) {
        const s0 = i * seg, s1 = s0 + seg, sm = s0 + seg / 2;
        const h0 = deckHeight(b, s0), h1 = deckHeight(b, s1), P = pointAt(b, sm);
        const pitch = Math.atan2(h1 - h0, seg);
        const piece = (w, h, y, off, mat) => {
          const m = new T.Mesh(new T.Box(seg + .4, h, w), mat);
          m.position.set(P.x - P.uz * off, (h0 + h1) / 2 + y, P.z + P.ux * off);
          m.rotation.order = "YZX";
          m.rotation.y = -P.ang;
          m.rotation.z = pitch;
          add(m);
        };
        piece(b.hw * 2 + .8, 1.1, -.75, 0, slab);
        for (const side of [-1, 1]) piece(.3, 1.1, .4, side * (b.hw + .2), rail);
        if (i % 2 === 1 && i < n - 1) {
          const y0 = (h0 + h1) / 2 - 1.2;
          const pier = new T.Mesh(new T.Box(2.4, y0 + 16, b.hw * 1.3), slab);
          pier.position.set(P.x, y0 - (y0 + 16) / 2, P.z);
          pier.rotation.y = -P.ang;
          add(pier);
        }
      }
      if (b.hl) {
        // pênsil simplificada: torres a 29% e 71% do vão, cabo alto nas torres e baixo no meio
        const TOP = 72, um = .414;
        for (const t of [.293, .707]) {
          const P = pointAt(b, t * b.len);
          for (const side of [-1, 1]) {
            const tw = new T.Mesh(new T.Box(2.6, TOP + 4, 2.6), steel);
            tw.position.set(P.x - P.uz * side * (b.hw + 1.2), (TOP + 4) / 2 - 4, P.z + P.ux * side * (b.hw + 1.2));
            add(tw);
          }
          const beam = new T.Mesh(new T.Box(2, 2.2, b.hw * 2 + 4.8), steel);
          beam.position.set(P.x, TOP - 3, P.z);
          beam.rotation.y = -P.ang;
          add(beam);
        }
        const cableAt = s => {
          const u = 2 * s / b.len - 1, deck = deckHeight(b, s);
          return Math.abs(u) <= um ? deck + 2 + (TOP - 3 - deck - 2) * (u / um) ** 2
            : deck + 1 + (TOP - 3 - deck - 1) * (1 - (Math.abs(u) - um) / (1 - um));
        };
        const N = 72, ds = b.len / N;
        for (let i = 0; i < N; i++) {
          const s0 = i * ds, s1 = s0 + ds, sm = s0 + ds / 2, P = pointAt(b, sm);
          const c0 = cableAt(s0), c1 = cableAt(s1), deck = deckHeight(b, sm), len = (c0 + c1) / 2 - deck;
          for (const side of [-1, 1]) {
            const ox = P.x - P.uz * side * (b.hw + 1.2), oz = P.z + P.ux * side * (b.hw + 1.2);
            const c = new T.Mesh(new T.Box(Math.hypot(ds, c1 - c0) + .2, .55, .55), steel);
            c.position.set(ox, (c0 + c1) / 2, oz);
            c.rotation.order = "YZX";
            c.rotation.y = -P.ang;
            c.rotation.z = Math.atan2(c1 - c0, ds);
            add(c);
            if (len > 1.5 && i % 2 === 0) {
              const h = new T.Mesh(new T.Box(.22, len, .22), steel);
              h.position.set(ox, deck + len / 2, oz);
              add(h);
            }
          }
        }
      }
    }
    for (const [material, list] of parts) {
      let vertices = 0, indices = 0;
      for (const g of list) { vertices += g.attributes.position.count; indices += g.index.count; }
      const pos = new Float32Array(vertices * 3), nor = new Float32Array(vertices * 3), idx = new Uint32Array(indices);
      let v = 0, k = 0;
      for (const g of list) {
        pos.set(g.attributes.position.array, v * 3);
        nor.set(g.attributes.normal.array, v * 3);
        const ia = g.index.array;
        for (let i = 0; i < ia.length; i++) idx[k++] = ia[i] + v;
        v += g.attributes.position.count;
        g.dispose();
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.BufferAttribute(pos, 3));
      geo.setAttribute("normal", new T.BufferAttribute(nor, 3));
      geo.setIndex(new T.BufferAttribute(idx, 1));
      geo.computeBoundingSphere();
      const mesh = new T.Mesh(geo, material);
      mesh.castShadow = mesh.receiveShadow = true;
      root.add(mesh);
    }
    scene.add(root);
    return root;
  }

  // RAM: a geometria estática da região (prédios, calçadas, relevo) sobe para a placa
  // de vídeo em lotes durante a tela de título e a cópia em JavaScript é liberada.
  // O jogo não lê esses vértices depois (colisão e altura usam estruturas próprias).
  const freed = { meshes: 0, bytes: 0 };
  function releaseGeometry(dbg) {
    const { renderer, scene, camera } = dbg;
    if (!renderer || !scene || !camera) return;
    const list = [], seen = new Set();
    scene.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.morphTargetInfluences) return;
      const g = o.geometry;
      if (!g || seen.has(g) || g.userData.mtaKeep || !g.attributes.position || g.attributes.position.count < 1500) return;
      if (g.morphAttributes && Object.keys(g.morphAttributes).length) return;
      if (!g.boundingSphere) g.computeBoundingSphere();
      if (!g.boundingBox) g.computeBoundingBox();
      o.updateMatrixWorld();
      const c = g.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);
      if (c.x < D.x0 - 150 || g.boundingSphere.radius > 1200) return; // malhas do mapa inteiro ficam como estão
      seen.add(g);
      list.push(g);
    });
    const free = function () {
      const arr = this.array;
      if (!arr || !arr.length) return;
      freed.bytes += arr.byteLength;
      this.array = new arr.constructor(0);
    };
    for (const g of list) {
      for (const k in g.attributes) { const at = g.attributes[k]; if (!at.isInterleavedBufferAttribute && !at.isInstancedBufferAttribute) at.onUpload(free); }
      if (g.index) g.index.onUpload(free);
    }
    // força o envio em lotes, desenhando cada malha uma vez numa cena de apoio
    const T = dbg.T3, tmp = new scene.constructor(), cam = camera.clone(), mat = new T.BasicMaterial({ color: 0 });
    let i = 0;
    const step = () => {
      const batch = list.slice(i, i + 24);
      i += batch.length;
      const proxies = batch.map(g => { const m = new T.Mesh(g, mat); m.frustumCulled = false; tmp.add(m); return m; });
      const auto = renderer.autoClear, shadows = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;
      try { renderer.render(tmp, cam); } catch (error) { console.warn("Centro 2.0: envio de geometria", error.message); }
      renderer.autoClear = auto;
      renderer.shadowMap.autoUpdate = shadows;
      for (const m of proxies) tmp.remove(m);
      freed.meshes += batch.length;
      if (i < list.length) requestAnimationFrame(step);
    };
    if (list.length) requestAnimationFrame(step);
  }

  // ao começar a jogar: vai para o Centro 2.0 (o jogo ainda reposiciona o jogador
  // logo depois de começar, então confere e repete) e monta as pontes
  let decks = null, playSince = 0, tries = 0, done = Boolean(joined) || new URLSearchParams(location.search).has("v2stay");
  const timer = setInterval(() => {
    const dbg = window.__mtaDebug;
    if (!dbg) return;
    if (!decks && dbg.scene && (dbg.state === "title" || dbg.state === "play")) {
      decks = mountDecks(dbg) || true;
      if (!joined && !new URLSearchParams(location.search).has("v2ram")) setTimeout(() => releaseGeometry(dbg), 1500);
    }
    if (!done && dbg.state === "play" && typeof dbg.teleport === "function") {
      playSince ||= performance.now();
      const pos = dbg.player?.pos;
      if (pos && pos.x > D.x0 - 100) { if (performance.now() - playSince > 4000) done = true; }
      else if (performance.now() - playSince > 600 && tries < 8) {
        tries++;
        const p = spawnPoint();
        if (p) dbg.teleport(p[0], p[1], 0);
      }
    }
    if (done && decks) clearInterval(timer);
  }, 300);

  const worldX1 = Math.ceil(D.x1 + 300);
  return Object.freeze({ freed, x0: D.x0, x1: D.x1, worldX1, land: D.land, register, elevation, urban, zone, labels, toWorld, toGeo, spawnPoint, bridges, onBridge });
})();
