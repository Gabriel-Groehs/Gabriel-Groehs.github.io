/* Modelos locais CC0 carregados sob demanda. Os arquivos de dados também funcionam com file://. */
window.MTALocalModels = (() => {
  "use strict";
  const requests = new Map(), sources = new Map();
  let loader, decode;

  function define(name, payload) {
    sources.set(name, payload);
  }

  async function loadPayload(name) {
    if (!sources.has(name)) {
      await new Promise((resolve, reject) => {
        const script = document.createElement("script");
        const revised=new Set(["exp-police-helicopter","exp-cyberpunk-sports-car","exp-electric-pickup-truck",
          "exp-futuristic-electric-pickup","exp-electric-convertible","exp-armored-black-suv","exp-gt-race-car",
          "arq-apartamento","arq-escritorio","arq-oficina","arq-sobrado_grafite","arq-vila"]);
        const revision=revised.has(name)?"?v=20261212":"";
        script.src = "assets/manezinho/modelos-extras/" + name + "-v1.js" + revision;
        script.onload = () => { script.remove(); resolve(); };
        script.onerror = () => { script.remove(); reject(new Error("Arquivo de modelo indisponível")); };
        document.head.append(script);
      });
    }
    const payload = sources.get(name);
    sources.delete(name);
    if (!payload) throw new Error("Arquivo de modelo vazio");
    const scenes = typeof payload === "string"
      ? (await loader.parseAsync(decode(payload).buffer, "")).scene
      : await Promise.all(payload.map(async source => (await loader.parseAsync(decode(source).buffer, "")).scene));
    if (window.MTAPaint?.local.has(name)) window.MTAPaint.bake(scenes);
    if (!name.startsWith("thumb-")) track(name, scenes);
    return scenes;
  }

  /* Zelador de memória: malhas e texturas que não aparecem há um tempo saem da placa de vídeo.
     O modelo continua guardado; se voltar à cena, o three.js envia os dados de novo sozinho. */
  const IDLE_MS = 45000, SWEEP_MS = 8000;
  const tracked = new Map();
  const stats = { tracked: 0, released: 0, sweeps: 0, lastSweepMs: 0 };
  const slots = ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap", "aoMap", "alphaMap",
    "bumpMap", "clearcoatNormalMap", "specularColorMap", "specularIntensityMap", "sheenColorMap"];

  function texturesOf(material, out) {
    for (const slot of slots) {
      const texture = material[slot];
      if (texture?.isTexture && !texture.isRenderTargetTexture) out.add(texture);
    }
  }

  function track(name, roots) {
    const entry = { geometries: new Set(), textures: new Set(), seen: performance.now(), released: false };
    for (const root of [].concat(roots)) root?.traverse?.(node => {
      if (node.geometry) entry.geometries.add(node.geometry);
      for (const material of [].concat(node.material || [])) texturesOf(material, entry.textures);
    });
    tracked.set(name, entry);
    stats.tracked = tracked.size;
  }

  function sweep() {
    const scene = window.__mtaDebug?.scene;
    if (!scene || document.hidden || !tracked.size) return;
    const started = performance.now();
    const geometries = new Set(), textures = new Set();
    scene.traverseVisible(node => {
      if (!node.geometry) return;
      geometries.add(node.geometry);
      for (const material of [].concat(node.material || [])) texturesOf(material, textures);
    });
    const now = performance.now();
    for (const entry of tracked.values()) {
      let used = false;
      for (const geometry of entry.geometries) if (geometries.has(geometry)) { used = true; break; }
      if (!used) for (const texture of entry.textures) if (textures.has(texture)) { used = true; break; }
      if (used) { entry.seen = now; entry.released = false; continue; }
      if (entry.released || now - entry.seen < IDLE_MS) continue;
      for (const geometry of entry.geometries) geometry.dispose();
      for (const texture of entry.textures) texture.dispose();
      entry.released = true;
      stats.released++;
    }
    stats.sweeps++;
    stats.lastSweepMs = Math.round((performance.now() - started) * 10) / 10;
  }
  setInterval(sweep, SWEEP_MS);

  function load(name) {
    if (!loader) return Promise.resolve(null);
    if (!requests.has(name)) requests.set(name, loadPayload(name).catch(error => {
      console.warn("Modelo local indisponível:", name, error.message);
      return null;
    }));
    return requests.get(name);
  }

  return Object.freeze({
    define, load, track, sweep, stats,
    configure(glbLoader, decodeBytes) { loader = glbLoader; decode = decodeBytes; },
  });
})();

/* Tinta no lugar da textura: cada vértice recebe a cor que a textura tinha naquele ponto,
   brilho e metal viram valores médios, e as imagens saem da memória. Mesmo princípio da Ferrari. */
window.MTAPaint = (() => {
  "use strict";
  const local = new Set([
    "armored-black-suv", "electric-pickup-truck", "electric-convertible", "futuristic-electric-pickup",
    "gt-race-car", "police-helicopter", "cyberpunk-sports-car", "street-motorcycle", "jdm-tuner-sports-car",
    "aerial-ladder-fire-truck", "armored-security-van", "armored-personnel-carrier", "army-cargo-truck",
    "cafe-racer-motorcycle", "green-utility-atv", "chopper-motorcycle", "fishing-trawler", "white-sailboat",
    "japanese-style-police-car", "fire-chief-suv", "military-utility-truck", "1970s-two-door-suv",
    "1990s-luxury-sedan", "1990s-pop-up-headlight-car", "all-terrain-station-wagon", "blue-sedan-car",
    "brown-sedan-car", "four-door-soft-top-4x4",
  ].map(id => "exp-" + id));
  const fleet = new Set(["mint-modern-muscle", "family-sedan", "galleon", "police-car"]);
  const slots = ["map", "normalMap", "roughnessMap", "metalnessMap", "aoMap", "emissiveMap", "bumpMap",
    "clearcoatMap", "clearcoatNormalMap", "clearcoatRoughnessMap", "specularColorMap", "specularIntensityMap",
    "sheenColorMap", "sheenRoughnessMap", "transmissionMap", "thicknessMap", "iridescenceMap"];
  const SIZE = 512;
  const stats = { models: 0, materials: 0, textures: 0, ms: 0 };
  let context = null;

  function pixels(texture, cache) {
    if (cache.has(texture)) return cache.get(texture);
    let data = null;
    try {
      context ??= Object.assign(document.createElement("canvas"), { width: SIZE, height: SIZE })
        .getContext("2d", { willReadFrequently: true });
      context.clearRect(0, 0, SIZE, SIZE);
      context.drawImage(texture.image, 0, 0, SIZE, SIZE);
      data = context.getImageData(0, 0, SIZE, SIZE).data;
    } catch { data = null; }
    cache.set(texture, data);
    return data;
  }

  function average(data, channel) {
    let sum = 0, count = 0;
    for (let i = channel; i < data.length; i += 64) { sum += data[i]; count++; }
    return count ? sum / count / 255 : 1;
  }

  function baseAttribute(geometry) {
    const sample = geometry.index?.isBufferAttribute ? geometry.index
      : Object.values(geometry.attributes).find(attribute => attribute.isBufferAttribute);
    if (!sample) return null;
    let proto = Object.getPrototypeOf(sample);
    while (Object.getPrototypeOf(proto) !== Object.prototype) proto = Object.getPrototypeOf(proto);
    return proto.constructor;
  }

  function bake(roots) {
    const started = performance.now();
    const cache = new Map(), meshes = [], materials = new Set(), baked = new Set(), keep = new Set();
    for (const root of [].concat(roots)) root?.traverse?.(node => {
      if (!node.isMesh) return;
      meshes.push(node);
      for (const material of [].concat(node.material)) materials.add(material);
    });
    for (const material of materials) {
      if (!material.map) continue;
      const data = pixels(material.map, cache);
      let translucent = false;
      if (data && (material.transparent || material.alphaTest > 0))
        for (let i = 3; i < data.length; i += 16) if (data[i] < 245) { translucent = true; break; }
      if (!data || translucent) keep.add(material);
      else baked.add(material);
    }
    for (const mesh of meshes) {
      const list = [].concat(mesh.material);
      if (!list.some(material => baked.has(material))) continue;
      const geometry = mesh.geometry, count = geometry.attributes.position.count;
      const Attribute = baseAttribute(geometry);
      if (!Attribute) { for (const material of list) if (baked.delete(material)) keep.add(material); continue; }
      const owner = new Uint16Array(count);
      if (Array.isArray(mesh.material) && geometry.groups.length) {
        for (const group of geometry.groups) {
          const end = Math.min(group.start + group.count, geometry.index ? geometry.index.count : count);
          for (let i = group.start; i < end; i++) owner[geometry.index ? geometry.index.getX(i) : i] = group.materialIndex;
        }
      }
      const colors = new Float32Array(count * 3).fill(1);
      const color = list[0].color.clone(), uv = { x: 0, y: 0 };
      for (let v = 0; v < count; v++) {
        const material = list[owner[v]] || list[0];
        if (!baked.has(material)) continue;
        const texture = material.map, data = pixels(texture, cache);
        const coords = geometry.attributes[texture.channel ? "uv" + texture.channel : "uv"];
        let r, g, b;
        if (coords) {
          uv.x = coords.getX(v); uv.y = coords.getY(v);
          if (texture.matrixAutoUpdate) texture.updateMatrix();
          const e = texture.matrix.elements, x0 = uv.x, y0 = uv.y;
          uv.x = e[0] * x0 + e[3] * y0 + e[6]; uv.y = e[1] * x0 + e[4] * y0 + e[7];
          uv.x -= Math.floor(uv.x); uv.y -= Math.floor(uv.y);
          if (texture.flipY) uv.y = 1 - uv.y;
          const px = Math.min(SIZE - 1, uv.x * SIZE | 0), py = Math.min(SIZE - 1, uv.y * SIZE | 0);
          const o = (py * SIZE + px) * 4;
          r = data[o] / 255; g = data[o + 1] / 255; b = data[o + 2] / 255;
        } else {
          r = average(data, 0); g = average(data, 1); b = average(data, 2);
        }
        color.setRGB(r, g, b, "srgb");
        colors[v * 3] = color.r; colors[v * 3 + 1] = color.g; colors[v * 3 + 2] = color.b;
      }
      geometry.setAttribute("color", new Attribute(colors, 3));
    }
    const kept = new Set();
    for (const material of keep) for (const slot of slots) if (material[slot]) kept.add(material[slot]);
    const dropped = new Set();
    for (const material of materials) {
      if (keep.has(material)) continue;
      const roughMetal = material.metalnessMap || material.roughnessMap;
      const data = roughMetal && pixels(roughMetal, cache);
      if (data) {
        if (material.roughnessMap) material.roughness *= average(data, 1);
        if (material.metalnessMap) material.metalness *= average(data, 2);
      }
      if (material.emissiveMap && material.emissive) {
        const glow = pixels(material.emissiveMap, cache);
        if (glow) material.emissive.multiply(material.emissive.clone().setRGB(average(glow, 0), average(glow, 1), average(glow, 2), "srgb"));
      }
      let changed = false;
      for (const slot of slots) {
        const texture = material[slot];
        if (!texture) continue;
        material[slot] = null;
        if (!kept.has(texture)) dropped.add(texture);
        changed = true;
      }
      if (baked.has(material)) { material.vertexColors = true; material.userData.mtaPainted = true; changed = true; }
      if (changed) { material.needsUpdate = true; stats.materials++; }
    }
    for (const texture of dropped) { texture.dispose(); texture.image?.close?.(); }
    stats.textures += dropped.size;
    stats.models++;
    stats.ms += Math.round(performance.now() - started);
    return roots;
  }

  return Object.freeze({ local, fleet, bake, stats });
})();
