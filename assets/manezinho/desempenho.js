/* Desempenho do Manezinho TA (19/12/2026): fazer mais com os mesmos recursos.
   Cada efeito pode ser ligado e desligado com o jogo rodando, para medir antes e depois:
     sombra      só faz sombra quem está perto do jogador e não é miúdo
     arvores     árvores-modelo dos parques desenhadas em lote, com versão leve de longe
     estaticos   prédios, navios e marcos nomeados: peças juntadas por material
     carros      veículos longe da câmera viram uma silhueta de 1 peça, com as cores do carro
     precompilar materiais compilados de uma vez, na entrada do jogo (evita engasgos)
     geometria   prédios-estampa com números mais compactos (menos memória)
     resolucao   a resolução dinâmica pode descer até 0,6 quando o quadro pesa
     matrizes    carro escondido ou parado longe não recalcula a posição das peças a cada quadro
     vidros      vidro transparente de dupla face desenhado numa passada só (não força o shader a se refazer)
   URL: ?perf=0 desliga tudo; ?perf=-carros,-sombra desliga só esses. F3 mostra o painel. */
window.MTAPerf = (() => {
  "use strict";
  const FEATURES = ["sombra", "arvores", "estaticos", "carros", "precompilar", "geometria", "resolucao", "matrizes", "vidros"];
  const query = new URLSearchParams(location.search).get("perf");
  /* ROLLBACK 19/12/2026 · "carros" (silhueta dos carros de longe) DESLIGADO por padrão.
     O usuário viu os carros de longe "meio bugados". O código continua aqui embaixo, intacto.
     Para religar: abrir o jogo com ?perf=carros, ou ligar no painel F3,
     ou apagar "carros" da lista DEFAULT_OFF abaixo. */
  const DEFAULT_OFF = new Set(["carros"]);
  const enabled = new Set(query === "0" ? [] : FEATURES.filter(name => !DEFAULT_OFF.has(name)));
  if (query && query !== "0") for (const token of query.split(",")) {
    const name = token.trim();
    if (name.startsWith("-")) enabled.delete(name.slice(1)); else if (FEATURES.includes(name)) enabled.add(name);
  }
  const on = name => enabled.has(name);
  const stats = { sombra: { off: 0 }, arvores: { trees: 0, meshes: 0, batches: 0, far: 0 },
    estaticos: { groups: 0, before: 0, after: 0, undone: 0 }, carros: { proxied: 0, models: 0 },
    precompilar: { ms: null, programs: null }, geometria: { savedMB: 0, geometries: 0 }, matrizes: { congelados: 0 }, vidros: { materiais: 0 }, tick: 0 };
  let d = null, started = false, root = null, ctor = null;

  /* ---------- utilidades ---------- */
  function ctors() {
    if (ctor) return ctor;
    const T = d.T3;
    let Inst = null, Mat4 = null, Mat3 = null;
    d.scene.traverse(o => { if (!Inst && o.isInstancedMesh) Inst = o.constructor; });
    Mat4 = d.scene.matrixWorld.constructor;
    Mat3 = d.scene.normalMatrix.constructor;
    ctor = { Mesh: T.Mesh, Group: T.Group, Geometry: T.BufferGeometry, Attribute: T.BufferAttribute,
      Vector: T.Vector3, Standard: T.StandardMaterial, Inst, Mat4, Mat3 };
    return ctor;
  }
  const visibleChain = (node, stop) => { for (let n = node; n && n !== stop; n = n.parent) if (!n.visible) return false; return true; };
  // posição real da câmera no mundo (a câmera do jogo pode estar presa a um suporte)
  const camWorld = { x: 0, y: 0, z: 0 };
  let renderCamera = null;   // a câmera que de fato desenhou o último quadro
  function cameraPosition() { const e = (renderCamera || d.camera).matrixWorld.elements; camWorld.x = e[12]; camWorld.y = e[13]; camWorld.z = e[14]; return camWorld; }
  function triCount(g) { return (g.index ? g.index.count : g.attributes.position.count) / 3; }

  /* ---------- 1. sombra ---------- */
  // miúdos (< 28 cm) nunca fazem sombra; objetos pequenos só até 45 m do jogador
  const SHADOW_BASE = 45, SHADOW_SMALL = .28;
  const shadowOff = new Set();
  const sphere = { x: 0, y: 0, z: 0, r: 0 };
  function worldSphere(o) {
    const s = o.isInstancedMesh ? (o.boundingSphere || (o.computeBoundingSphere(), o.boundingSphere))
      : (o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere));
    if (!s) return null;
    const e = o.matrixWorld.elements;
    sphere.x = e[0] * s.center.x + e[4] * s.center.y + e[8] * s.center.z + e[12];
    sphere.y = e[1] * s.center.x + e[5] * s.center.y + e[9] * s.center.z + e[13];
    sphere.z = e[2] * s.center.x + e[6] * s.center.y + e[10] * s.center.z + e[14];
    const scale = Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10]));
    sphere.r = s.radius * scale;
    return sphere;
  }
  function sweepShadows() {
    if (!on("sombra")) { restoreShadows(); return; }
    const p = d.player?.pos; if (!p) return;
    const visit = node => {
      if (!node.visible) return;
      if (node.isMesh && node !== root && (node.castShadow || shadowOff.has(node))) {
        const s = worldSphere(node);
        if (s) {
          // árvores e prédios (raio ≥ 2 m) sempre fazem sombra; pessoas, carros e postes só até 45 m
          const far = s.r < 2 && Math.hypot(s.x - p.x, s.z - p.z) - s.r > SHADOW_BASE;
          const small = !node.isInstancedMesh && s.r < SHADOW_SMALL;
          if ((far || small) && node.castShadow) { node.castShadow = false; shadowOff.add(node); }
          else if (!far && !small && shadowOff.has(node)) { node.castShadow = true; shadowOff.delete(node); }
        }
      }
      for (const child of node.children) visit(child);
    };
    for (const child of d.scene.children) visit(child);
    for (const node of shadowOff) if (!node.parent) shadowOff.delete(node);
    stats.sombra.off = shadowOff.size;
  }
  function restoreShadows() { for (const node of shadowOff) node.castShadow = true; shadowOff.clear(); stats.sombra.off = 0; }

  /* ---------- 2. árvores em lote ---------- */
  const NEAR_TREE = 95;
  const treeBatches = [], treeSeen = new WeakSet();
  let simplifier = null;
  (async () => { const m = window.MeshoptSimplifier; if (!m?.supported) return; try { await m.ready; simplifier = m; } catch {} })();
  function simplifiedGeometry(geometry, fraction) {
    if (!simplifier || !geometry.index) return null;
    const { Geometry, Attribute } = ctors();
    const position = geometry.attributes.position;
    if (position.itemSize !== 3 || position.array.constructor !== Float32Array || position.data) return null;
    const target = Math.max(60, Math.floor(geometry.index.count * fraction / 3) * 3);
    const [reduced] = simplifier.simplify(Uint32Array.from(geometry.index.array), position.array, 3, target, .05, ["Permissive"]);
    if (!reduced || reduced.length < 3 || reduced.length >= geometry.index.count) return null;
    const out = new Geometry();
    for (const [name, attribute] of Object.entries(geometry.attributes)) out.setAttribute(name, attribute);
    out.setIndex(new Attribute(position.count > 65535 ? reduced : Uint16Array.from(reduced), 1));
    return out;
  }
  function scanTrees() {
    const found = [];
    d.scene.traverse(o => { if (/^Árvore/.test(o.name) && !treeSeen.has(o)) found.push(o); });
    if (!found.length) return;
    const { Inst } = ctors();
    if (!Inst) return;
    const byKey = new Map();
    for (const tree of found) {
      treeSeen.add(tree);
      tree.updateMatrixWorld(true);
      tree.traverse(o => {
        if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || !visibleChain(o, tree.parent)) return;
        const key = o.geometry.uuid + "|" + o.material.uuid;
        if (!byKey.has(key)) byKey.set(key, { geometry: o.geometry, material: o.material, items: [] });
        byKey.get(key).items.push({ mesh: o, matrix: o.matrixWorld.clone() });
      });
      stats.arvores.trees++;
    }
    for (const batch of byKey.values()) {
      if (batch.items.length < 2) continue;
      const n = batch.items.length;
      const near = new Inst(batch.geometry, batch.material, n);
      near.name = "perf:arvores"; near.castShadow = true; near.receiveShadow = true;
      const farGeometry = simplifiedGeometry(batch.geometry, .18) || batch.geometry;
      const far = new Inst(farGeometry, batch.material, n);
      far.name = "perf:arvores-longe"; far.castShadow = false; far.receiveShadow = true;
      for (const it of batch.items) it.mesh.visible = false;
      root.add(near, far);
      treeBatches.push({ ...batch, near, far, farTris: triCount(farGeometry) });
      stats.arvores.meshes += n;
      stats.arvores.batches++;
    }
    layoutTrees(true);
  }
  let treeCam = { x: 1e9, z: 1e9 };
  function layoutTrees(force) {
    const c = cameraPosition();
    if (!force && Math.hypot(c.x - treeCam.x, c.z - treeCam.z) < 6) return;
    treeCam = { x: c.x, z: c.z };
    let farCount = 0;
    for (const b of treeBatches) {
      let ni = 0, fi = 0;
      for (const it of b.items) {
        const e = it.matrix.elements;
        if (Math.hypot(e[12] - c.x, e[14] - c.z) < NEAR_TREE) b.near.setMatrixAt(ni++, it.matrix);
        else b.far.setMatrixAt(fi++, it.matrix);
      }
      b.near.count = ni; b.far.count = fi; farCount += fi;
      b.near.instanceMatrix.needsUpdate = b.far.instanceMatrix.needsUpdate = true;
      b.near.computeBoundingSphere(); b.far.computeBoundingSphere();
      b.near.visible = ni > 0; b.far.visible = fi > 0;
    }
    stats.arvores.far = farCount;
  }
  function setTrees(active) {
    for (const b of treeBatches) {
      for (const it of b.items) it.mesh.visible = !active;
      if (!active) { b.near.visible = b.far.visible = false; }
    }
    if (active) layoutTrees(true);
  }

  /* ---------- 3. estáticos: juntar peças por material ---------- */
  const STATIC_SKIP = /^(perf:|vida-|ilha-|Group$|Points$)/;   // ilha-: os ladrilhos entram e saem; juntá-los travava e duplicava memória
  const DYNAMIC_PART = /Deise|pessoa|Pessoa|pedestre|morador|visual|Árvore|cão|Cão|gato|sirene|siren|fogo|fumaça|bandeira|hélice|rotor|radar|onda|água|agua|porta|door/;
  const merged = [];
  function signature(geometry) {
    return Object.entries(geometry.attributes).map(([k, a]) => k + a.itemSize + (a.normalized ? "n" : "") + a.array.constructor.name + (a.isInterleavedBufferAttribute ? "i" : "")).sort().join(",");
  }
  function mergeGroup(group) {
    const { Mesh, Geometry, Attribute, Mat4, Mat3 } = ctors();
    group.updateMatrixWorld(true);
    const inverse = new Mat4().copy(group.matrixWorld).invert();
    const buckets = new Map();
    let total = 0;
    group.traverse(o => {
      if (!o.isMesh) return;
      total++;
      if (o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || o.morphTargetInfluences || !o.geometry?.attributes.position) return;
      if (Object.values(o.geometry.attributes).some(x => x.isInterleavedBufferAttribute) || !visibleChain(o, group.parent)) return;
      for (let n = o; n && n !== group; n = n.parent) if (DYNAMIC_PART.test(n.name)) return;
      if (o.onBeforeRender && o.onBeforeRender.toString().length > 20 && !/^\s*(function\s*)?\(\)\s*\{\s*\}/.test(o.onBeforeRender.toString())) return;
      const key = o.material.uuid + "|" + signature(o.geometry) + "|" + o.castShadow + o.receiveShadow + o.renderOrder + o.frustumCulled;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(o);
    });
    const record = { group, parts: [], meshes: [], before: total, after: total };
    for (const list of buckets.values()) {
      if (list.length < 2) continue;
      let vertices = 0, indices = 0;
      for (const m of list) { vertices += m.geometry.attributes.position.count; indices += m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count; }
      const reference = list[0].geometry;
      const geometry = new Geometry();
      const arrays = {};
      for (const [name, a] of Object.entries(reference.attributes)) arrays[name] = new a.array.constructor(vertices * a.itemSize);
      const index = vertices > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
      let vo = 0, io = 0;
      const matrix = new Mat4(), normalMatrix = new Mat3();
      for (const m of list) {
        matrix.multiplyMatrices(inverse, m.matrixWorld);
        normalMatrix.getNormalMatrix(matrix);
        const flip = matrix.determinant() < 0;
        const g = m.geometry, count = g.attributes.position.count;
        for (const [name, a] of Object.entries(g.attributes)) {
          const target = arrays[name], size = a.itemSize, src = a.array;
          if (name === "position") {
            const e = matrix.elements;
            for (let i = 0; i < count; i++) {
              const x = src[i * 3], y = src[i * 3 + 1], z = src[i * 3 + 2], t = (vo + i) * 3;
              target[t] = e[0] * x + e[4] * y + e[8] * z + e[12];
              target[t + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
              target[t + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
            }
          } else if ((name === "normal" || name === "tangent") && !a.normalized && src instanceof Float32Array) {
            const e = normalMatrix.elements;
            for (let i = 0; i < count; i++) {
              const x = src[i * size], y = src[i * size + 1], z = src[i * size + 2], t = (vo + i) * size;
              let nx = e[0] * x + e[3] * y + e[6] * z, ny = e[1] * x + e[4] * y + e[7] * z, nz = e[2] * x + e[5] * y + e[8] * z;
              const l = Math.hypot(nx, ny, nz) || 1;
              target[t] = nx / l; target[t + 1] = ny / l; target[t + 2] = nz / l;
              if (size === 4) target[t + 3] = src[i * size + 3];
            }
          } else target.set(src.subarray(0, count * size), vo * size);
        }
        if (g.index) {
          const src = g.index.array;
          for (let i = 0; i < g.index.count; i += 3) {
            index[io + i] = src[i] + vo;
            index[io + i + 1] = src[flip ? i + 2 : i + 1] + vo;
            index[io + i + 2] = src[flip ? i + 1 : i + 2] + vo;
          }
          io += g.index.count;
        } else {
          for (let i = 0; i < count; i += 3) {
            index[io + i] = vo + i; index[io + i + 1] = vo + (flip ? i + 2 : i + 1); index[io + i + 2] = vo + (flip ? i + 1 : i + 2);
          }
          io += count;
        }
        vo += count;
      }
      for (const [name, a] of Object.entries(reference.attributes)) geometry.setAttribute(name, new Attribute(arrays[name], a.itemSize, a.normalized));
      geometry.setIndex(new Attribute(index, 1));
      geometry.computeBoundingSphere(); geometry.computeBoundingBox();
      const mesh = new Mesh(geometry, list[0].material);
      mesh.name = "perf:juntado"; mesh.castShadow = list[0].castShadow; mesh.receiveShadow = list[0].receiveShadow;
      mesh.renderOrder = list[0].renderOrder; mesh.frustumCulled = list[0].frustumCulled;
      for (const m of list) {
        const e = m.matrix.elements;
        record.parts.push({ mesh: m, parent: m.parent, visible: m.visible, material: m.material, geometry: m.geometry,
          matrix: Array.from(e), position: m.position.clone(), quaternion: m.quaternion.clone(), scale: m.scale.clone() });
        m.parent.remove(m);
      }
      group.add(mesh);
      record.meshes.push(mesh);
      record.after -= list.length - 1;
    }
    if (!record.meshes.length) return null;
    return record;
  }
  function unmerge(record) {
    for (const mesh of record.meshes) { mesh.parent?.remove(mesh); mesh.geometry.dispose(); }
    for (const p of record.parts) if (!p.mesh.parent && p.parent) p.parent.add(p.mesh);
    record.meshes = [];
  }
  function changed(record) {
    for (const p of record.parts) {
      const m = p.mesh;
      if (m.parent || m.visible !== p.visible || m.material !== p.material || m.geometry !== p.geometry ||
          !m.position.equals(p.position) || !m.quaternion.equals(p.quaternion) || !m.scale.equals(p.scale)) return true;
    }
    return false;
  }
  const mergedGroups = new WeakSet();
  function scanStatics() {
    for (const group of d.scene.children) {
      if (mergedGroups.has(group) || !group.name || STATIC_SKIP.test(group.name) || group.isMesh || group.isLight) continue;
      if (d.traffic?.cars?.some(c => c.group === group)) continue;
      mergedGroups.add(group);
      let meshes = 0; group.traverse(o => { if (o.isMesh) meshes++; });
      if (meshes < 6) continue;
      const record = mergeGroup(group);
      if (!record) continue;
      merged.push(record);
    }
    updateStaticStats();
  }
  function checkStatics() {
    for (const record of merged) {
      if (!record.meshes.length) continue;
      if (changed(record)) { unmerge(record); record.undone = true; stats.estaticos.undone++; }
    }
    updateStaticStats();
  }
  function updateStaticStats() {
    let groups = 0, before = 0, after = 0;
    for (const r of merged) if (r.meshes.length) { groups++; before += r.before; after += r.after; }
    Object.assign(stats.estaticos, { groups, before, after });
  }
  function setStatics(active) {
    if (!active) { for (const r of merged) if (r.meshes.length) { unmerge(r); r.toggled = true; } updateStaticStats(); return; }
    for (const r of merged) if (r.toggled && !r.meshes.length) {
      // juntar de novo a partir do estado atual
      r.toggled = false;
      const again = mergeGroup(r.group);
      if (again) Object.assign(r, again, { undone: false });
    }
    updateStaticStats();
  }

  /* ---------- 4. carros longe: silhueta de 1 peça ----------
     DESLIGADO POR PADRÃO (rollback de 19/12/2026, ver DEFAULT_OFF no topo). Nada daqui roda
     enquanto on("carros") for falso: sweepCars() só libera e beforeRender() não esconde nenhum carro. */
  const FAR_CAR = 110;
  const proxyCache = new Map(), proxied = new Map(), buildQueue = [];
  const avgColor = new WeakMap();
  let proxyMaterial = null;
  function textureColor(texture) {
    if (!texture?.image) return null;
    if (avgColor.has(texture)) return avgColor.get(texture);
    let rgb = null;
    try {
      const canvas = document.createElement("canvas"); canvas.width = canvas.height = 4;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      context.drawImage(texture.image, 0, 0, 4, 4);
      const data = context.getImageData(0, 0, 4, 4).data;
      let r = 0, g = 0, b = 0;
      for (let i = 0; i < 64; i += 4) { r += data[i]; g += data[i + 1]; b += data[i + 2]; }
      const lin = v => { v /= 16 * 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
      rgb = [lin(r), lin(g), lin(b)];
    } catch { rgb = null; }
    avgColor.set(texture, rgb);
    return rgb;
  }
  const samplers = new WeakMap();
  function textureSampler(texture) {
    if (!texture?.image) return null;
    if (samplers.has(texture)) return samplers.get(texture);
    let sampler = null;
    try {
      const size = 48, canvas = document.createElement("canvas"); canvas.width = canvas.height = size;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      context.drawImage(texture.image, 0, 0, size, size);
      const data = context.getImageData(0, 0, size, size).data, rgb = new Float32Array(size * size * 3);
      const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
      for (let i = 0, j = 0; i < data.length; i += 4, j += 3) { rgb[j] = lin(data[i]); rgb[j + 1] = lin(data[i + 1]); rgb[j + 2] = lin(data[i + 2]); }
      sampler = { size, rgb, flipY: !!texture.flipY };
    } catch { sampler = null; }
    samplers.set(texture, sampler);
    return sampler;
  }
  function buildProxy(car) {
    const { Mesh, Geometry, Attribute, Mat4, Mat3, Standard } = ctors();
    const group = car.group;
    group.updateMatrixWorld(true);
    const inverse = new Mat4().copy(group.matrixWorld).invert();
    const parts = [];
    group.traverse(o => {
      if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || !visibleChain(o, group.parent)) return;
      const material = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!material || material.blending === 2 || (material.transparent && material.opacity < .2) || !o.geometry?.attributes.position) return;
      if (o.geometry.attributes.position.isInterleavedBufferAttribute) return;
      parts.push({ mesh: o, material });
    });
    if (!parts.length) return null;
    let vertices = 0, indices = 0;
    for (const p of parts) { vertices += p.mesh.geometry.attributes.position.count; indices += p.mesh.geometry.index ? p.mesh.geometry.index.count : p.mesh.geometry.attributes.position.count; }
    if (vertices > 400000) return null;
    const position = new Float32Array(vertices * 3), normal = new Float32Array(vertices * 3), color = new Float32Array(vertices * 3);
    const index = new Uint32Array(indices);
    const matrix = new Mat4(), nm = new Mat3();
    let vo = 0, io = 0;
    for (const { mesh, material } of parts) {
      matrix.multiplyMatrices(inverse, mesh.matrixWorld); nm.getNormalMatrix(matrix);
      const g = mesh.geometry, count = g.attributes.position.count, src = g.attributes.position;
      const nsrc = g.attributes.normal;
      let r = material.color ? material.color.r : .6, gg = material.color ? material.color.g : .6, b = material.color ? material.color.b : .6;
      // cor tirada do ponto certo da textura (muitos carros usam uma paleta de cores numa imagem só)
      const sampler = textureSampler(material.map), uv = g.attributes.uv;
      const tex = sampler && !uv ? textureColor(material.map) : null;
      if (tex) { r *= tex[0]; gg *= tex[1]; b *= tex[2]; }
      if (material.transparent) { r *= .35; gg *= .38; b *= .42; }
      if (material.emissive && material.emissiveIntensity) { r += material.emissive.r * .25; gg += material.emissive.g * .25; b += material.emissive.b * .25; }
      const e = matrix.elements, n = nm.elements;
      for (let i = 0; i < count; i++) {
        const x = src.getX(i), y = src.getY(i), z = src.getZ(i), t = (vo + i) * 3;
        position[t] = e[0] * x + e[4] * y + e[8] * z + e[12];
        position[t + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
        position[t + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        if (nsrc) {
          const a = nsrc.getX(i), bb = nsrc.getY(i), c = nsrc.getZ(i);
          let nx = n[0] * a + n[3] * bb + n[6] * c, ny = n[1] * a + n[4] * bb + n[7] * c, nz = n[2] * a + n[5] * bb + n[8] * c;
          const l = Math.hypot(nx, ny, nz) || 1; normal[t] = nx / l; normal[t + 1] = ny / l; normal[t + 2] = nz / l;
        } else normal[t + 1] = 1;
        if (sampler && uv) {
          let u = uv.getX(i) % 1, v = uv.getY(i) % 1; if (u < 0) u += 1; if (v < 0) v += 1;
          if (sampler.flipY) v = 1 - v;
          const k = (Math.min(sampler.size - 1, Math.floor(v * sampler.size)) * sampler.size + Math.min(sampler.size - 1, Math.floor(u * sampler.size))) * 3;
          color[t] = r * sampler.rgb[k]; color[t + 1] = gg * sampler.rgb[k + 1]; color[t + 2] = b * sampler.rgb[k + 2];
        } else { color[t] = r; color[t + 1] = gg; color[t + 2] = b; }
      }
      if (g.index) { for (let i = 0; i < g.index.count; i++) index[io + i] = g.index.array[i] + vo; io += g.index.count; }
      else { for (let i = 0; i < count; i++) index[io + i] = vo + i; io += count; }
      vo += count;
    }
    let finalIndex = index;
    if (simplifier && index.length > 3000) {
      try {
        const target = Math.max(1200, Math.floor(index.length * .2 / 3) * 3);
        const [reduced] = simplifier.simplify(index, position, 3, target, .03, ["Permissive"]);
        if (reduced && reduced.length >= 3 && reduced.length < index.length) finalIndex = reduced;
      } catch {}
    }
    const geometry = new Geometry();
    geometry.setAttribute("position", new Attribute(position, 3));
    geometry.setAttribute("normal", new Attribute(normal, 3));
    geometry.setAttribute("color", new Attribute(color, 3));
    geometry.setIndex(new Attribute(vertices > 65535 ? finalIndex : Uint16Array.from(finalIndex), 1));
    geometry.computeBoundingSphere();
    proxyMaterial ??= new Standard({ vertexColors: true, roughness: .55, metalness: 0 });
    return { geometry, tris: geometry.index.count / 3, parts: parts.length };
  }
  function carKey(car) { return car.key + "|" + (car.color ?? 0); }
  function sweepCars() {
    const cars = d.traffic?.cars; if (!cars) return;
    if (!on("carros")) { releaseProxies(); return; }
    const c = cameraPosition(), mine = d.player?.car;
    const keep = new Set();
    for (const car of cars) {
      if (car === mine || car.driver === "player" || car.dead || !car.group?.parent) continue;
      const dist = Math.hypot(car.pos.x - c.x, car.pos.y - c.y, car.pos.z - c.z);
      const current = proxied.get(car);
      if (dist < FAR_CAR - (current ? 12 : 0)) continue;
      const key = carKey(car);
      const entry = proxyCache.get(key);
      if (entry === undefined) { if (!buildQueue.includes(car)) buildQueue.push(car); continue; }
      if (!entry) continue;
      keep.add(car);
      if (!current) {
        const { Mesh } = ctors();
        const mesh = new Mesh(entry.geometry, proxyMaterial);
        mesh.name = "perf:carro-longe"; mesh.matrixAutoUpdate = false; mesh.castShadow = false; mesh.receiveShadow = true;
        root.add(mesh);
        proxied.set(car, mesh);
      }
    }
    for (const [car, mesh] of proxied) if (!keep.has(car)) { root.remove(mesh); proxied.delete(car); }
    // constrói no máximo uma silhueta por vez, quando o carro já está longe
    const next = buildQueue.shift();
    if (next && next.group?.parent && !proxyCache.has(carKey(next))) {
      try { proxyCache.set(carKey(next), buildProxy(next)); } catch (error) { proxyCache.set(carKey(next), null); console.warn("Silhueta de carro:", next.key, error.message); }
      stats.carros.models = [...proxyCache.values()].filter(Boolean).length;
    }
    buildQueue.length = Math.min(buildQueue.length, 40);
    stats.carros.proxied = proxied.size;
  }
  function releaseProxies() { for (const mesh of proxied.values()) root.remove(mesh); proxied.clear(); stats.carros.proxied = 0; }
  const hidden = [];
  function beforeRender(camera) {
    const e = camera.matrixWorld.elements, cx = e[12], cy = e[13], cz = e[14];
    for (const [car, mesh] of proxied) {
      const g = car.group;
      // conferência a cada quadro, com a câmera que está desenhando: carro perto nunca vira silhueta
      const w = g.matrixWorld.elements;
      if (Math.hypot(w[12] - cx, w[13] - cy, w[14] - cz) < FAR_CAR - 12) { mesh.visible = false; continue; }
      hidden.push(g, g.visible);
      mesh.visible = g.visible && !!g.parent;
      g.visible = false;
      mesh.matrix.copy(g.matrixWorld);
      mesh.matrixWorldNeedsUpdate = true;
    }
  }
  function afterRender() { for (let i = 0; i < hidden.length; i += 2) hidden[i].visible = hidden[i + 1]; hidden.length = 0; }

  /* ---------- 4b. matrizes: carro escondido ou parado longe não recalcula as peças ----------
     Medido em 19/12/2026: a cena tem ~13 mil objetos e recalcular a posição de todos custava ~10 ms por quadro;
     58% eram peças de carro (125 carros, 50 escondidos). O carro "congelado" pula esse recálculo até
     aparecer de novo ou se mexer. ?perf=-matrizes desliga. */
  const NEAR_STILL = 35;
  function freezeCars(camera) {
    const cars = d.traffic?.cars;
    if (!cars) return;
    const active = on("matrizes");
    const e = camera.matrixWorld.elements, cx = e[12], cz = e[14];
    let frozen = 0;
    for (const car of cars) {
      const g = car.group;
      if (!g) continue;
      if (!g.__mtaUMW) {
        const base = g.updateMatrixWorld;
        // a cena (pai) nunca se move, mas manda "forçar" todo quadro; carro congelado e filho direto da cena pode ignorar
        g.updateMatrixWorld = function (force) { if (this.__mtaFrozen) return; base.call(this, force); };
        g.__mtaUMW = true;
      }
      const p = g.position, q = g.quaternion, st = car.__mtaStill ??= { x: NaN, n: 0 };
      const same = p.x === st.x && p.y === st.y && p.z === st.z && q.x === st.qx && q.y === st.qy && q.z === st.qz && q.w === st.qw;
      st.n = same ? st.n + 1 : 0;
      st.x = p.x; st.y = p.y; st.z = p.z; st.qx = q.x; st.qy = q.y; st.qz = q.z; st.qw = q.w;
      let freeze = false;
      if (active && g.parent === d.scene) {
        if (!g.visible) freeze = true;
        else if (st.n > 20 && !car.isHeli && !car.isJet && !car.isBoat && car.driver !== "player" && Math.hypot(p.x - cx, p.z - cz) > NEAR_STILL) freeze = true;
      }
      if (freeze && !g.__mtaFrozen) { g.__mtaFrozen = false; g.updateMatrixWorld(); }
      g.__mtaFrozen = freeze;
      if (freeze) frozen++;
    }
    stats.matrizes.congelados = frozen;
  }

  /* ---------- 4c. vidros numa passada só ----------
     O three.js desenha material transparente de dupla face em duas passadas (verso e frente) e, a cada uma,
     marca o material para refazer o shader. Medido: 46 materiais assim (vidros e lentes dos carros).
     forceSinglePass = uma passada, sem refazer nada. ?perf=-vidros desliga. */
  const singlePass = new Set();
  function sweepGlass() {
    const active = on("vidros");
    if (!active) { for (const m of singlePass) m.forceSinglePass = false; singlePass.clear(); stats.vidros.materiais = 0; return; }
    d.scene.traverse(o => {
      const list = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : null;
      if (!list) return;
      for (const m of list) if (m.transparent && m.side === 2 && !m.forceSinglePass) { m.forceSinglePass = true; singlePass.add(m); }
    });
    stats.vidros.materiais = singlePass.size;
  }

  /* ---------- 5. pré-compilar ---------- */
  async function precompile() {
    if (!on("precompilar") || !d.renderer.compileAsync) return;
    const t0 = performance.now();
    try { await (window.MTAPrecompile ? window.MTAPrecompile(d.scene, d.camera) : d.renderer.compileAsync(d.scene, d.camera)); } catch (error) { console.warn("Pré-compilação:", error.message); }
    stats.precompilar.ms = Math.round(performance.now() - t0);
    stats.precompilar.programs = d.renderer.info.programs?.length ?? null;
  }

  /* ---------- 6. geometria compacta das estampas ---------- */
  function compactGeometry(geometry, keepUv) {
    let saved = 0;
    const attrs = geometry.attributes;
    const replace = (name, attribute, old) => { saved += old.array.byteLength - attribute.array.byteLength; geometry.setAttribute(name, attribute); };
    const { Attribute } = ctors();
    const color = attrs.color;
    if (color && color.array instanceof Float32Array && !color.normalized && !color.isInterleavedBufferAttribute) {
      let max = 0; for (let i = 0; i < color.array.length; i++) if (color.array[i] > max) max = color.array[i];
      if (max <= 1.0001) {
        const packed = new Uint8Array(color.array.length);
        for (let i = 0; i < packed.length; i++) packed[i] = Math.round(Math.min(1, Math.max(0, color.array[i])) * 255);
        replace("color", new Attribute(packed, color.itemSize, true), color);
      }
    }
    const normal = attrs.normal;
    if (normal && normal.array instanceof Float32Array && !normal.isInterleavedBufferAttribute) {
      const packed = new Int8Array(normal.array.length);
      for (let i = 0; i < packed.length; i++) packed[i] = Math.round(Math.max(-1, Math.min(1, normal.array[i])) * 127);
      replace("normal", new Attribute(packed, normal.itemSize, true), normal);
    }
    if (!keepUv && attrs.uv && !attrs.uv.isInterleavedBufferAttribute) { saved += attrs.uv.array.byteLength; geometry.deleteAttribute("uv"); }
    const index = geometry.index;
    if (index && index.array instanceof Uint32Array && attrs.position.count <= 65535) {
      const packed = Uint16Array.from(index.array);
      saved += index.array.byteLength - packed.byteLength;
      geometry.setIndex(new Attribute(packed, 1));
    }
    if (saved) geometry.dispose();
    return saved;
  }
  const usesUv = m => !!(m.map || m.normalMap || m.roughnessMap || m.metalnessMap || m.aoMap || m.emissiveMap || m.alphaMap || m.bumpMap || m.lightMap || m.onBeforeCompile?.toString().includes("vUv"));
  function compactStamps() {
    if (!on("geometria")) return;
    const seen = new Set();
    let saved = 0, n = 0;
    for (const o of d.scene.children) {
      if (!o.isMesh || o.name || Array.isArray(o.material) || o.material?.type !== "MeshStandardMaterial" || seen.has(o.geometry)) continue;
      seen.add(o.geometry);
      const s = compactGeometry(o.geometry, usesUv(o.material));
      if (s) { saved += s; n++; }
    }
    stats.geometria.savedMB = +(saved / 1e6).toFixed(1);
    stats.geometria.geometries = n;
  }

  /* ---------- painel F3 ---------- */
  let panel = null, frames = 0, fpsT = performance.now(), fps = 0;
  function togglePanel() {
    if (panel) { panel.remove(); panel = null; return; }
    panel = document.createElement("div");
    panel.style.cssText = "position:fixed;right:10px;top:70px;z-index:99;background:rgba(18,30,52,.9);color:#f2ead8;font:12px/1.45 ui-monospace,monospace;padding:10px 12px;border:1px solid #c9a34a;border-radius:6px;min-width:250px;pointer-events:none;white-space:pre";
    document.body.append(panel);
  }
  function paintPanel() {
    if (!panel) return;
    const i = d.renderer.info, mem = performance.memory;
    const s = stats, flag = n => on(n) ? "●" : "○";
    panel.textContent = `ORÇAMENTO · F3\n${fps.toFixed(0)} fps   ${i.render.calls} chamadas\n${(i.render.triangles / 1e6).toFixed(2)} mi triângulos\n` +
      `${i.memory.geometries} geometrias · ${i.memory.textures} texturas\n` + (mem ? `memória JS ${Math.round(mem.usedJSHeapSize / 1e6)} MB\n` : "") +
      `resolução ${(window.__mtaRes?.ct.pr ?? d.renderer.getPixelRatio()).toFixed(2)}\n\n` +
      `${flag("sombra")} sombra: ${s.sombra.off} sem sombra\n${flag("arvores")} árvores: ${s.arvores.meshes} em ${s.arvores.batches} lotes\n` +
      `${flag("estaticos")} estáticos: ${s.estaticos.before}→${s.estaticos.after} peças\n${flag("carros")} carros longe: ${s.carros.proxied}\n` +
      `${flag("geometria")} estampas: −${s.geometria.savedMB} MB\n${flag("precompilar")} pré-compilação: ${s.precompilar.ms ?? "—"} ms\n` +
      `${flag("matrizes")} carros congelados: ${s.matrizes.congelados}\n${flag("vidros")} vidros numa passada: ${s.vidros.materiais}`;
  }
  addEventListener("keydown", event => { if (event.code === "F3") { event.preventDefault(); togglePanel(); } });

  /* ---------- ciclo ---------- */
  function install() {
    d = window.__mtaDebug;
    if (!d?.scene || !d.renderer || !d.camera || d.state !== "play") return false;
    started = true;
    root = new (ctors().Group)(); root.name = "perf:raiz"; d.scene.add(root);
    const renderer = d.renderer, render = renderer.render;
    renderer.render = function (scene, camera) {
      if (scene === d.scene && camera?.isCamera) renderCamera = camera;
      const main = scene === d.scene && proxied.size;
      if (scene === d.scene && camera?.isCamera) freezeCars(camera);
      if (main) beforeRender(camera);
      try { return render.call(this, scene, camera); } finally { if (main) afterRender(); }
    };
    const timed = (name, fn) => { const t0 = performance.now(); fn(); stats.install[name] = Math.round(performance.now() - t0); };
    stats.install = {};
    // uma etapa por vez, espaçadas, para não concentrar o trabalho num quadro só
    const steps = [() => on("geometria") && timed("geometria", compactStamps), () => on("arvores") && timed("arvores", scanTrees),
      () => on("estaticos") && timed("estaticos", scanStatics), () => timed("vidros", sweepGlass), () => window.MTAIlhaMundo || timed("precompilarSincrono", precompile)];   // na ilha tudo já foi compilado antes do título
    steps.forEach((step, i) => setTimeout(step, 400 + i * 450));
    return true;
  }
  let slow = 0;
  setInterval(() => {
    if (!started && !install()) return;
    stats.tick++;
    sweepCars();
    if (on("arvores")) layoutTrees(false);
    if (++slow % 2 === 0) sweepShadows();
    if (slow % 8 === 0) {
      if (on("arvores")) scanTrees();
      if (on("estaticos")) { scanStatics(); checkStatics(); }
      if (on("vidros")) sweepGlass();
    }
    paintPanel();
  }, 250);
  (function count() { frames++; const now = performance.now(); if (now - fpsT > 1000) { fps = frames * 1000 / (now - fpsT); frames = 0; fpsT = now; } requestAnimationFrame(count); })();

  /* liga/desliga em tempo real (para medir antes e depois) */
  function set(name, active) {
    if (!FEATURES.includes(name)) return;
    if (active) enabled.add(name); else enabled.delete(name);
    if (!started) return;
    if (name === "sombra") { if (active) sweepShadows(); else restoreShadows(); }
    if (name === "arvores") { if (active && !treeBatches.length) scanTrees(); setTrees(active); }
    if (name === "estaticos") { if (active && !merged.length) scanStatics(); else setStatics(active); }
    if (name === "carros") sweepCars();
    if (name === "vidros") sweepGlass();
  }
  function refresh() { if (!started) install(); sweepShadows(); for (let i = 0; i < 60; i++) sweepCars(); if (on("arvores")) layoutTrees(true); }
  return { on, set, refresh, stats, FEATURES, get enabled() { return [...enabled]; } };
})();
