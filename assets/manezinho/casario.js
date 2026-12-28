/* Manezinho TA — Casario: preenche lotes livres ao longo das vias residenciais.
   Sul da Ilha e Centro Histórico de São José: casario açoriano no alinhamento da rua.
   Continente e bairros: casas térreas, sobrados com muro e portão e predinhos.
   As casas de cada quadrante viram uma única malha e recebem colisão. */
/* Acabamentos de fachada compartilhados pelo atlas e pelas quadras residenciais. */
window.MTABuildingFinishes = (() => {
  "use strict";

  function windows(ctx, kind, rng) {
    for (let row = 0; row < 8; row++) for (let column = 0; column < 8; column++) {
      if (row === 0 && column === 0) continue;
      const x = column * 64, y = row * 64;
      const residential = kind === "res", glass = kind === "glass";
      const left = x + (residential ? 12 : 3), top = y + (residential ? 14 : glass ? 6 : 9);
      const width = residential ? 41 : 58, height = residential ? 32 : glass ? 52 : 46;
      const shadow = ctx.createLinearGradient(left, top, left, top + 8);
      shadow.addColorStop(0, "rgba(13,23,29,.47)");
      shadow.addColorStop(1, "rgba(13,23,29,0)");
      ctx.fillStyle = shadow;
      ctx.fillRect(left, top, width, 8);
      ctx.fillStyle = "rgba(193,212,215,.53)";
      ctx.fillRect(left + 1, top + height - 1, width - 2, 1);
      const yBar = Math.round(height * (.48 + .15 * rng()));
      ctx.fillStyle = residential ? "rgba(207,213,207,.7)" : "rgba(49,65,77,.58)";
      ctx.fillRect(left + width / 2 - .7, top, 1.4, height);
      ctx.fillRect(left, top + yBar, width, residential ? 1 : .7);
      const shade = rng();
      if (shade < .25) {
        const curtain = ctx.createLinearGradient(left, top, left + width, top);
        curtain.addColorStop(0, "rgba(233,222,188,.39)");
        curtain.addColorStop(.45, "rgba(252,240,200,.10)");
        curtain.addColorStop(1, "rgba(220,205,169,.29)");
        ctx.fillStyle = curtain;
        ctx.fillRect(left + 2, top + 2, width - 4, height * .63);
      } else if (!residential && shade > .66) {
        ctx.fillStyle = "rgba(226,238,240,.13)";
        for (let h = 5; h < height * .6; h += 3) ctx.fillRect(left + 2, top + h, width - 4, 1);
      }
      ctx.fillStyle = "rgba(12,20,22,.12)";
      ctx.fillRect(left - 2, top + height + 1, width + 4, 3);
      if (residential) {
        const drip = ctx.createLinearGradient(left, top + height, left, y + 63);
        drip.addColorStop(0, "rgba(73,68,50,.18)");
        drip.addColorStop(1, "rgba(73,68,50,0)");
        ctx.fillStyle = drip;
        ctx.fillRect(left + (column % 2 ? 2 : width - 4), top + height + 1, 2, 10);
      }
    }
  }

  function plaster(material) {
    material.onBeforeCompile = program => {
      program.vertexShader = "varying vec3 vMtaWall;\n" + program.vertexShader.replace(
        "#include <begin_vertex>", "#include <begin_vertex>\nvMtaWall = position;");
      program.fragmentShader = "varying vec3 vMtaWall;\n" + program.fragmentShader.replace(
        "#include <color_fragment>", `
        #include <color_fragment>
        vec3 mortar = vMtaWall * vec3(6.8,8.2,7.7);
        float lod = 1.0 - smoothstep(.25,1.2,length(fwidth(mortar)));
        float grit = sin(mortar.x + sin(mortar.y*2.9)) * cos(mortar.z + mortar.y*1.3);
        float wear = sin(dot(vMtaWall,vec3(.29,.91,.35))) * cos(dot(vMtaWall,vec3(.64,.31,.51)));
        float mineral = smoothstep(.08,.30,dot(diffuseColor.rgb,vec3(.21,.71,.08)));
        diffuseColor.rgb *= 1.0 + mineral*(.085*wear + .073*lod*grit);
      `);
    };
  }

  return Object.freeze({ windows, plaster });
})();

(window.MTAVidaExtras ??= []).push(function Casario(V) {
  // na ilha real as casas vêm do cadastro da cidade; aqui só se preenchem lotes do mapa antigo
  if (window.MTAIlhaMundo) return { name: "casario", placed: 0, published: 0, chunks: new Map(), update() {} };
  "use strict";
  const { D, T, Merger, lin, rnd, scene } = V;
  const BUDGET = { baixa: 780, media: 1250, alta: 1800 }[D.quality] ?? 1250;
  const CELL = 160;
  const RES = new Set(["vila", "costa", "mansao", "acor", "campeche", "hill", "praia", "sj-local", "sj-bairro", "estreito", "sj-main", "luxo", "city-local", "city-main", "orla-local", "orla-main"]);
  const edges = D.EDGES;
  const egrid = new Map();
  for (const e of edges) {
    const x0 = Math.min(e.a.x, e.b.x) - 30, x1 = Math.max(e.a.x, e.b.x) + 30, z0 = Math.min(e.a.z, e.b.z) - 30, z1 = Math.max(e.a.z, e.b.z) + 30;
    for (let gx = Math.floor(x0 / 60); gx <= Math.floor(x1 / 60); gx++) for (let gz = Math.floor(z0 / 60); gz <= Math.floor(z1 / 60); gz++) {
      const k = gx + "," + gz; if (!egrid.has(k)) egrid.set(k, []); egrid.get(k).push(e);
    }
  }
  const occ = new Map();
  const occKey = (x, z) => Math.floor(x / 12) + "," + Math.floor(z / 12);
  const chunks = new Map();
  let placed = 0;

  const az = (x, z) => x > 180 && z > 780 || x < -760 && z > 640 || x > -140 && x < 140 && z < -1250;
  const C = hex => lin(hex);

  function segDist(px, pz, e) {
    const vx = e.b.x - e.a.x, vz = e.b.z - e.a.z, l2 = vx * vx + vz * vz || 1;
    const u = Math.max(0, Math.min(1, ((px - e.a.x) * vx + (pz - e.a.z) * vz) / l2));
    return Math.hypot(e.a.x + vx * u - px, e.a.z + vz * u - pz);
  }
  function clearOfRoads(x, z, r) {
    const list = egrid.get(Math.floor(x / 60) + "," + Math.floor(z / 60)) || [];
    for (const e of list) if (segDist(x, z, e) < e.w / 2 + 1.6 + r) return false;
    return true;
  }
  function clearOfBuildings(x, z, hx, hz, y) {
    let hit = false;
    D.col.query(x, z, Math.hypot(hx, hz) + 1, b => {
      if (hit || b.t !== 0 || y + 1 < b.y0 || y > b.y1) return;
      const dx = x - b.x, dz = z - b.z;
      const u = Math.abs(dx * b.c + dz * b.s_), v = Math.abs(-dx * b.s_ + dz * b.c);
      if (u < b.hx + Math.max(hx, hz) + .4 && v < b.hz + Math.max(hx, hz) + .4) hit = true;
    });
    return !hit;
  }
  function occupied(x, z, r) {
    for (let gx = -2; gx <= 2; gx++) for (let gz = -2; gz <= 2; gz++) {
      const list = occ.get((Math.floor(x / 12) + gx) + "," + (Math.floor(z / 12) + gz));
      if (list) for (const o of list) if (Math.hypot(o[0] - x, o[1] - z) < o[2] + r) return true;
    }
    return false;
  }
  function chunkFor(x, z) {
    const k = Math.floor(x / CELL) + "," + Math.floor(z / CELL);
    if (!chunks.has(k)) chunks.set(k, { M: Merger(), cx: (Math.floor(x / CELL) + .5) * CELL, cz: (Math.floor(z / CELL) + .5) * CELL, mesh: null, n: 0 });
    return chunks.get(k);
  }

  function* processEdge(e) {
    if (!RES.has(e.st) || placed >= BUDGET) return;
    const nx = -e.dz, nz = e.dx;
    for (const side of [-1, 1]) {
      let along = rnd(6, 10);
      while (along < e.len - 9 && placed < BUDGET) {
        const ax = e.a.x + e.dx * along, azz = e.a.z + e.dz * along;
        const acor = e.st === "acor" || az(ax, azz);
        const tall = !acor && (e.st === "sj-main" || e.st === "estreito") && Math.random() < .27;
        const w = acor ? rnd(7.4, 9.9) : tall ? rnd(11, 14) : rnd(8.4, 11.6);
        const d = tall ? rnd(10, 13) : rnd(8.1, 10.5);
        const setback = tall ? 6.4 : rnd(5.4, 6.2);
        const off = e.w / 2 + setback + d / 2;
        const x = ax + nx * side * off, z = azz + nz * side * off;
        const yaw = Math.atan2(-side * nx, -side * nz);
        along += w + rnd(3.8, 6.6);
        yield;
        if (Math.random() < .12) continue;

        const c = Math.cos(yaw), sn = Math.sin(yaw), r = Math.hypot(w, d) / 2;
        if (window.MTAOrla.reserved(x,z,r+2) || window.MTACidadeVisitavel.reserved(x, z, r + 2) ||
            window.MTAHeritage?.reserved(x, z, r + 2, Boolean(window.MTAMainland)) ||
            window.MTALocations?.trackReserved(x, z, r + 2) ||
            window.MTAArchitecture?.reserved(x, z, r + 2) ||
            !clearOfRoads(x, z, Math.max(w, d) / 2 * .94) || occupied(x, z, r)) continue;

        let gmin = Infinity, gmax = -Infinity, wet = false;
        for (const [lx, lz] of [[0,0],[-w/2,-d/2],[w/2,-d/2],[-w/2,d/2],[w/2,d/2],[0,d/2+3]]) {
          const px = x + lx * c + lz * sn, pz = z - lx * sn + lz * c;
          const terrain = D.terrainAt(px, pz);
          if (terrain < .55) wet = true;
          const ground = D.groundAt(px, pz, terrain+1);
          gmin = Math.min(gmin, ground);
          gmax = Math.max(gmax, ground);
        }
        if (wet || gmax - gmin > 1.12 || !clearOfBuildings(x, z, w/2, d/2, gmin)) continue;

        const ch = chunkFor(x, z), floors = tall ? 3 + Math.floor(rnd(2)) : acor && Math.random() < .4 ? 1 : 2;
        const variant = Math.abs(Math.floor(x*.7+z*.31));
        const y = gmax + .045;
        window.MTAMoradias.add({x,z,y,yaw,w,d,floors,variant,bottom:gmin-.30,pool:!acor||variant%3!==0}, {
          box(lx,ly,lz,width,height,depth,color) {
            ch.M.box(x+lx*c+lz*sn,y+ly,z-lx*sn+lz*c,width,height,depth,C(color),yaw);
          },
          colliders:D.col,surface:D.addSurface,ground:D.groundAt,
        });
        const key = occKey(x, z);
        if (!occ.has(key)) occ.set(key, []);
        occ.get(key).push([x,z,r]);
        ch.n++; placed++;
      }
    }
  }

  const material = new T.StandardMaterial({ vertexColors: true, roughness: .86, metalness: .02, side: 2 });
  if (D.quality !== "baixa") window.MTABuildingFinishes.plaster(material);

  const remainingByChunk = new Map();
  const queue = [];
  for (const edge of edges) {
    if (!RES.has(edge.st)) continue;
    // As vias podem alimentar quadras vizinhas. O centro do lote fica a até
    // meia largura da via mais 28 m do eixo, incluindo a segunda fileira.
    const reach = edge.w / 2 + 30;
    const west = Math.floor((Math.min(edge.a.x, edge.b.x) - reach) / CELL);
    const east = Math.floor((Math.max(edge.a.x, edge.b.x) + reach) / CELL);
    const north = Math.floor((Math.min(edge.a.z, edge.b.z) - reach) / CELL);
    const south = Math.floor((Math.max(edge.a.z, edge.b.z) + reach) / CELL);
    const keys = [];
    for (let x = west; x <= east; x++) for (let z = north; z <= south; z++) {
      const key = x + "," + z;
      remainingByChunk.set(key, (remainingByChunk.get(key) ?? 0) + 1);
      keys.push(key);
    }
    queue.push({ edge, keys, distance: 0 });
  }
  const ready = [];
  let priorityX = Infinity, priorityZ = Infinity;
  let active = null, published = 0, shadowT = 0;

  function prioritize(x, z) {
    if (!queue.length || Math.hypot(x - priorityX, z - priorityZ) < CELL * .6) return;
    priorityX = x;
    priorityZ = z;
    for (const task of queue) task.distance = segDist(x, z, task.edge);
    queue.sort((a, b) => b.distance - a.distance);
  }

  function finish(task) {
    for (const key of task.keys) {
      const remaining = remainingByChunk.get(key) - 1;
      if (remaining > 0) {
        remainingByChunk.set(key, remaining);
      } else {
        remainingByChunk.delete(key);
        const chunk = chunks.get(key);
        if (chunk?.n) ready.push(chunk);
      }
    }
  }

  function setVisibility(ch) {
    const cp = D.camera.position;
    const d = Math.hypot(ch.cx - cp.x, ch.cz - cp.z);
    ch.mesh.visible = d < 620;
    ch.mesh.castShadow = d < 170;
  }

  function publish(ch) {
    ch.mesh = new T.Mesh(ch.M.build(), material);
    ch.mesh.name = "casario";
    ch.mesh.receiveShadow = true;
    setVisibility(ch);
    scene.add(ch.mesh);
    published += ch.n;
    ch.M = null;
  }

  function buildNearby() {
    const deadline = performance.now() + (D.quality === "baixa" ? 2.2 : 3.5);
    const { x, z } = D.player.pos;
    prioritize(x, z);
    if (ready.length) {
      let nearest = 0, distance = Infinity;
      for (let i = 0; i < ready.length; i++) {
        const ch = ready[i];
        const candidate = (ch.cx - x) ** 2 + (ch.cz - z) ** 2;
        if (candidate >= distance) continue;
        nearest = i;
        distance = candidate;
      }
      publish(ready.splice(nearest, 1)[0]);
    }
    while ((active || queue.length) && performance.now() < deadline) {
      if (!active) {
        if(queue[queue.length-1].distance>740)break;
        active = queue.pop();
        active.lots = processEdge(active.edge);
      }
      if (!active.lots.next().done) continue;
      finish(active);
      active = null;
    }
  }

  return {
    name: "casario",
    get placed() { return placed; },
    get published() { return published; },
    chunks,
    update(dt) {
      if (active || queue.length || ready.length) buildNearby();
      shadowT -= dt;
      if (shadowT > 0) return;
      shadowT = .7;
      for (const ch of chunks.values()) if (ch.mesh) setVisibility(ch);
    },
  };
});
