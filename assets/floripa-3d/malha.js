/* Fábrica de malhas georreferenciadas para o visualizador e futuras integrações.
 * EPSG:32722, uma unidade = um metro, X leste, Y para cima, Z sul.
 */
window.FloripaMalha = (() => {
  'use strict';
  const T = window.THREE;
  const clamp = T.MathUtils.clamp;
  const lerp = T.MathUtils.lerp;
  const points = flat => Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2], flat[i * 2 + 1]]);
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const hash = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453123; return v - Math.floor(v); };
  const material = options => new T.MeshStandardMaterial({ roughness: .91, side: T.DoubleSide, envMapIntensity: .27, ...options });

  function rasterHeight(raster, x, z) {
    const [left, top, step, cols, rows, values] = raster;
    const u = clamp((x - left) / step, 0, cols - 1.00001), v = clamp((z - top) / step, 0, rows - 1.00001);
    const i = Math.floor(u), j = Math.floor(v), a = j * cols + i, dx = u - i, dz = v - j;
    const h00 = values[a], h10 = values[a + 1], h01 = values[a + cols], h11 = values[a + cols + 1];
    return (dx >= dz ? h00 + dx * (h10 - h00) + dz * (h11 - h10) : h00 + dz * (h01 - h00) + dx * (h11 - h01)) / 10;
  }

  function makeElevation(data) {
    const [left, top, right, bottom] = data.bounds;
    return (x, z) => {
      const local = rasterHeight(data.terrain, x, z);
      const outside = Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - z, 0, z - bottom));
      if (outside < .001) return local;
      return lerp(local, rasterHeight(data.contextTerrain, x, z), T.MathUtils.smoothstep(outside, 0, 230));
    };
  }

  class Batch {
    constructor() { this.positions = []; this.colors = []; this.uvs = []; }
    triangle(a, b, c, color) {
      for (const p of [a, b, c]) {
        this.positions.push(p[0], p[1], p[2]);
        this.uvs.push(p[3] ?? p[0] / 12, p[4] ?? p[2] / 12);
        if (color) this.colors.push(color.r, color.g, color.b);
      }
    }
    quad(a, b, c, d, color) { this.triangle(a, b, c, color); this.triangle(a, c, d, color); }
    mesh(parent, mat, name, cast = false) {
      if (!this.positions.length) return null;
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3));
      geometry.setAttribute('uv', new T.Float32BufferAttribute(this.uvs, 2));
      if (this.colors.length) geometry.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
      const mesh = new T.Mesh(geometry, mat);
      mesh.name = name;
      mesh.castShadow = cast; mesh.receiveShadow = true;
      parent.add(mesh);
      this.positions = []; this.colors = []; this.uvs = [];
      return mesh;
    }
  }

  function polygon(batch, rings, elevation, color, uvScale = 12, uv = null) {
    const contours = rings.map(flat => points(flat).slice(0, -1).map(p => new T.Vector2(...p)));
    if (contours[0].length < 3) return;
    const triangles = T.ShapeUtils.triangulateShape(contours[0], contours.slice(1));
    const vertices = contours.flat();
    for (const face of triangles) {
      const [a, b, c] = face.map(i => {
        const p = vertices[i]; return [p.x, elevation(p.x, p.y), p.y, ...(uv ? uv(p.x, p.y) : [p.x / uvScale, p.y / uvScale])];
      });
      const cross = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]);
      if (cross < 0) batch.triangle(a, b, c, color); else batch.triangle(a, c, b, color);
    }
  }

  function seededCanvas(size, draw) {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    let index = 0;
    draw(ctx, size, () => hash(++index));
    return canvas;
  }

  function canvasMap(canvas, renderer, repeat = true) {
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    texture.wrapS = texture.wrapT = repeat ? T.RepeatWrapping : T.ClampToEdgeWrapping;
    texture.anisotropy = Math.min(8, renderer?.capabilities.getMaxAnisotropy() ?? 4);
    return texture;
  }

  function noiseTexture(renderer, base, kind) {
    const canvas = seededCanvas(256, (ctx, size, rnd) => {
      ctx.fillStyle = base; ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 13000; i++) {
        const v = rnd(), alpha = .03 + rnd() * .12;
        ctx.fillStyle = v > .46 ? `rgba(255,255,255,${alpha})` : `rgba(15,20,18,${alpha})`;
        ctx.fillRect(rnd() * size, rnd() * size, .5 + rnd() * 2.5, .5 + rnd() * 1.8);
      }
      if (kind === 'pavers') {
        ctx.strokeStyle = '#413d3939'; ctx.lineWidth = 1;
        for (let row = 0; row < 8; row++) for (let col = -1; col < 8; col++) {
          ctx.strokeRect(col * 32 + (row % 2) * 16, row * 32, 32, 32);
        }
      }
      if (kind === 'tile') {
        for (let y = 0; y < 256; y += 12) {
          ctx.fillStyle = '#21180e35'; ctx.fillRect(0, y, 256, 1.3);
          ctx.fillStyle = '#ffffff25'; ctx.fillRect(0, y + 2, 256, 1.5);
          for (let x = 0; x < 256; x += 8) {
            ctx.fillStyle = '#392f292f'; ctx.fillRect(x + (y % 24 ? 4 : 0), y, 1, 12);
          }
        }
      }
      if (kind === 'water') {
        for (let i = 0; i < 550; i++) {
          const x = rnd() * size, y = rnd() * size;
          ctx.fillStyle = `rgba(255,255,255,${.015 + rnd() * .07})`;
          ctx.fillRect(x, y, 3 + rnd() * 20, .4 + rnd());
        }
      }
      if (kind === 'leaf') {
        for (let i = 0; i < 2100; i++) {
          const value = Math.round(90 + rnd() * 125);
          ctx.fillStyle = `rgba(${value},${Math.min(255, value + 18)},${Math.max(0, value - 18)},${.12 + rnd() * .35})`;
          ctx.beginPath(); ctx.ellipse(rnd() * size, rnd() * size, 1.5 + rnd() * 4.5, .9 + rnd() * 2.3, rnd() * Math.PI, 0, 2 * Math.PI); ctx.fill();
        }
      }
    });
    return canvasMap(canvas, renderer);
  }

  async function loadPhoto(uri, renderer) {
    if (!uri) return null;
    const texture = await new T.TextureLoader().loadAsync(uri);
    texture.wrapS = texture.wrapT = T.ClampToEdgeWrapping;
    texture.colorSpace = T.SRGBColorSpace;
    const maximum = renderer?.capabilities.maxTextureSize ?? 8192;
    if (Math.max(texture.image.width, texture.image.height) > maximum) {
      const scale = maximum / Math.max(texture.image.width, texture.image.height), canvas = document.createElement('canvas');
      canvas.width = Math.round(texture.image.width * scale); canvas.height = Math.round(texture.image.height * scale);
      canvas.getContext('2d').drawImage(texture.image, 0, 0, canvas.width, canvas.height);
      texture.image = canvas; texture.needsUpdate = true;
    }
    texture.anisotropy = Math.min(12, renderer?.capabilities.getMaxAnisotropy() ?? 4);
    return texture;
  }

  function group(name, parent) {
    const item = new T.Group(); item.name = name; if (parent) parent.add(item); return item;
  }

  function groundNormalMap(renderer, bounds) {
    const size = 128, canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d'), image = ctx.createImageData(size, size);
    const h = (x, y) => hash(((x + size) % size) * 17 + ((y + size) % size) * 131) * .38 + Math.sin(x * .17) * Math.sin(y * .14) * .2;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const dx = (h(x - 1, y) - h(x + 1, y)) * .24, dy = (h(x, y - 1) - h(x, y + 1)) * .24;
      const norm = Math.hypot(dx, dy, 1), i = (y * size + x) * 4;
      image.data[i] = 127.5 + dx / norm * 127.5; image.data[i + 1] = 127.5 + dy / norm * 127.5;
      image.data[i + 2] = 127.5 + 127.5 / norm; image.data[i + 3] = 255;
    }
    ctx.putImageData(image, 0, 0); const map = canvasMap(canvas, renderer);
    map.colorSpace = T.NoColorSpace; map.repeat.set((bounds[2] - bounds[0]) / 3, (bounds[3] - bounds[1]) / 3); return map;
  }

  function terrainMesh(parent, data, bounds, ground, photo, name, renderer = null) {
    const [flat, indices] = data, [left, top, right, bottom] = bounds;
    const xyz = new Float32Array(flat.length * 1.5), uvs = new Float32Array(flat.length);
    const colors = new Float32Array(flat.length * 1.5), color = new T.Color();
    const low = new T.Color('#8a956f'), high = new T.Color('#566c50');
    for (let i = 0; i < flat.length; i += 2) {
      const x = flat[i], z = flat[i + 1], j = i * 1.5, h = ground(x, z);
      xyz[j] = x; xyz[j + 1] = h - .12; xyz[j + 2] = z;
      uvs[i] = (x - left) / (right - left); uvs[i + 1] = 1 - (z - top) / (bottom - top);
      color.copy(low).lerp(high, clamp(h / 190, 0, 1)).multiplyScalar(.96 + hash(x * .02 + z * .037) * .07);
      colors.set([color.r, color.g, color.b], j);
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.BufferAttribute(xyz, 3));
    geometry.setAttribute('uv', new T.BufferAttribute(uvs, 2));
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
    geometry.setIndex(indices); geometry.computeVertexNormals();
    // Os dados reaproveitados do piloto possuem faces orientadas nos dois sentidos.
    const normals = geometry.getAttribute('normal');
    for (let i = 0; i < normals.count; i++) if (normals.getY(i) < 0) normals.setXYZ(i, -normals.getX(i), -normals.getY(i), -normals.getZ(i));
    const mat = material({ color: photo ? '#ffffff' : '#ffffff', map: photo, vertexColors: !photo });
    if (renderer) { mat.normalMap = groundNormalMap(renderer, bounds); mat.normalScale.set(.52, .52); }
    mat.name = name + ' — ortofoto';
    const mesh = new T.Mesh(geometry, mat);
    mesh.name = name; mesh.receiveShadow = true; parent.add(mesh);
    return { mesh, photo };
  }

  function sea(parent, renderer, bounds) {
    const size = Math.max(bounds[2] - bounds[0], bounds[3] - bounds[1]) * 6;
    const geometry = new T.PlaneGeometry(size, size); geometry.rotateX(-Math.PI / 2);
    const map = noiseTexture(renderer, '#91b0b0', 'water'); map.repeat.set(size / 70, size / 70);
    const water = new T.Mesh(geometry, material({ color: '#427b89', map, roughness: .58, metalness: .06 }));
    water.position.y = -.45; water.name = 'Mar'; parent.add(water);
    return water;
  }

  function shallowWater(parent, data, renderer) {
    const [l, t, r, b] = data.bounds, shallows = new Batch(), foam = new Batch();
    const beaches = data.surfaces.filter(surface => surface[0] === 'sand').map(surface => surface[1][0]);
    for (const [ring] of data.land) {
      const line = points(ring).slice(0, -1), count = line.length;
      const edges = line.map((a, i) => {
        const c = line[(i + 1) % count], len = distance(a, c);
        if (len < .15 || a[0] === c[0] && (Math.abs(a[0] - l) < .15 || Math.abs(a[0] - r) < .15) ||
            a[1] === c[1] && (Math.abs(a[1] - t) < .15 || Math.abs(a[1] - b) < .15)) return null;
        const normal = new T.Vector2((c[1] - a[1]) / len, (a[0] - c[0]) / len);
        const center = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
        const beach = beaches.some(polygon => inRing(center[0] - normal.x * 2, center[1] - normal.y * 2, polygon));
        return { normal, beach };
      });
      const normals = line.map((_, i) => {
        const prev = edges[(i + count - 1) % count], next = edges[i];
        if (!prev && !next) return new T.Vector2();
        if (!prev || !next) return (prev || next).normal.clone();
        const n = prev.normal.clone().add(next.normal).normalize();
        return n.multiplyScalar(1 / Math.max(.72, n.dot(prev.normal)));
      });
      const widths = line.map((_, i) => edges[i]?.beach || edges[(i + count - 1) % count]?.beach ? 17 : 5.5);
      for (let i = 0; i < count; i++) {
        if (!edges[i]) continue;
        const j = (i + 1) % count;
        const edge = (index, width, y, v) => [line[index][0] + normals[index].x * width, y,
          line[index][1] + normals[index].y * width, 0.5, v];
        shallows.quad(edge(i, -.1, -.415, 0), edge(j, -.1, -.415, 0), edge(j, widths[j], -.415, 1), edge(i, widths[i], -.415, 1));
        if (edges[i].beach) foam.quad(edge(i, .3, -.39, 0), edge(j, .3, -.39, 0), edge(j, 2.3, -.39, 1), edge(i, 2.3, -.39, 1));
      }
    }
    const gradient = document.createElement('canvas'); gradient.width = 2; gradient.height = 128;
    const ctx = gradient.getContext('2d'), tint = ctx.createLinearGradient(0, 0, 0, 128);
    tint.addColorStop(0, '#ffffff00'); tint.addColorStop(.65, '#ffffff66'); tint.addColorStop(1, '#ffffffbf');
    ctx.fillStyle = tint; ctx.fillRect(0, 0, 2, 128);
    const map = canvasMap(gradient, renderer, false);
    shallows.mesh(parent, new T.MeshBasicMaterial({ color: '#8fc7b8', map, transparent: true, opacity: .42, side: T.DoubleSide, depthWrite: false }), 'Águas rasas junto à costa');
    foam.mesh(parent, new T.MeshBasicMaterial({ color: '#d0e5dc', map, transparent: true, opacity: .33, side: T.DoubleSide, depthWrite: false }), 'Arrebentação nas praias');
  }

  function landCover(parent, data, ground, hasPhoto) {
    const styles = { green: ['#72815a', .08], wood: ['#58744e', .045], sand: ['#d5c09b', .42],
      rock: ['#b1a596', .55], parking: ['#8d8d82', .5], water: ['#4c8b91', .92], pool: ['#62b9c7', .98], pitch: ['#658e5b', .65] };
    const batch = Object.fromEntries(Object.keys(styles).map(k => [k, new Batch()]));
    for (const [kind, rings] of data.surfaces) {
      if (batch[kind]) polygon(batch[kind], rings, (x, z) => ground(x, z) + .025);
    }
    for (const [kind, [color, opacity]] of Object.entries(styles)) {
      batch[kind].mesh(parent, material({ color, transparent: hasPhoto && opacity < .9, opacity: hasPhoto ? opacity : 1,
        depthWrite: !hasPhoto || opacity >= .9, polygonOffset: true, polygonOffsetFactor: -1 }), 'Cobertura — ' + kind);
    }
  }

  function sectionLine(flat, step = 7) {
    const line = points(flat), dense = [line[0]];
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i], count = Math.ceil(distance(a, b) / step);
      for (let j = 1; j <= count; j++) dense.push([lerp(a[0], b[0], j / count), lerp(a[1], b[1], j / count)]);
    }
    return dense;
  }

  function makeRoads(data, ground) {
    const roads = [], grid = new Map(), size = 70;
    function addToGrid(road, a, b) {
      const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz;
      if (d2 < .0001) return;
      const margin = road.width * .5 + 9;
      const segment = { road, a, b, dx, dz, d2 };
      for (let x = Math.floor((Math.min(a.x, b.x) - margin) / size); x <= Math.floor((Math.max(a.x, b.x) + margin) / size); x++) {
        for (let z = Math.floor((Math.min(a.z, b.z) - margin) / size); z <= Math.floor((Math.max(a.z, b.z) + margin) / size); z++) {
          const key = `${x},${z}`; if (!grid.has(key)) grid.set(key, []); grid.get(key).push(segment);
        }
      }
    }
    for (const record of data.roads) {
      const [id, nameIndex, kind, width, lanes, direction, bridge, open, flat, tags = {}] = record;
      const line = sectionLine(flat), stations = [0];
      if (line.length < 2) continue;
      for (let i = 1; i < line.length; i++) stations.push(stations[i - 1] + distance(line[i - 1], line[i]));
      const total = stations.at(-1); if (total < .2) continue;
      const ends = [ground(...line[0]), ground(...line.at(-1))];
      const nodes = line.map(([x, z], i) => {
        const t = stations[i] / total, g = ground(x, z);
        const deck = bridge === 2 ? 30.86 : Math.max(...ends, total > 60 ? 8 : Math.max(...ends) + 2);
        const level = bridge ? lerp(lerp(...ends, t), deck, T.MathUtils.smoothstep(Math.min(t, 1 - t), 0, .28)) : g;
        const prev = line[Math.max(0, i - 1)], next = line[Math.min(line.length - 1, i + 1)];
        const dirA = new T.Vector2(x - prev[0], z - prev[1]);
        const dirB = new T.Vector2(next[0] - x, next[1] - z);
        if (dirA.lengthSq() < .00001) dirA.copy(dirB); if (dirB.lengthSq() < .00001) dirB.copy(dirA);
        dirA.normalize(); dirB.normalize();
        const normal = dirA.clone().add(dirB).normalize();
        const stretch = 1 / Math.max(.7, normal.dot(dirA));
        return { x, z, y: level + .17, s: stations[i], nx: normal.y * stretch, nz: -normal.x * stretch };
      });
      const road = { id, name: data.names[nameIndex] || '', kind, width, lanes, direction, bridge, open, flat, tags, nodes, total };
      roads.push(road);
      if (open && kind < 4) for (let i = 1; i < nodes.length; i++) addToGrid(road, nodes[i - 1], nodes[i]);
    }
    function nearest(x, z, maxDistance = 300, filter = () => true) {
      let best = null, rank = maxDistance * maxDistance;
      const radius = Math.ceil(maxDistance / size), gx = Math.floor(x / size), gz = Math.floor(z / size);
      for (let i = gx - radius; i <= gx + radius; i++) for (let j = gz - radius; j <= gz + radius; j++) {
        for (const segment of grid.get(`${i},${j}`) || []) {
          const { road, a, b, dx, dz, d2 } = segment;
          if (!filter(road)) continue;
          const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / d2, 0, 1), px = a.x + dx * t, pz = a.z + dz * t;
          const gap = (x - px) ** 2 + (z - pz) ** 2;
          if (gap >= rank) continue;
          best = { road, x: px, z: pz, y: lerp(a.y, b.y, t), distance: Math.sqrt(gap), yaw: Math.atan2(dx, dz) };
          rank = gap;
        }
      }
      return best;
    }
    return { roads, nearest };
  }

  function slice(a, b, t) {
    return { x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), y: lerp(a.y, b.y, t),
      nx: lerp(a.nx, b.nx, t), nz: lerp(a.nz, b.nz, t), s: lerp(a.s, b.s, t) };
  }

  function ribbon(batch, a, b, left, right, offset, bridge, ground) {
    const edge = (n, w) => {
      const x = n.x + n.nx * w, z = n.z + n.nz * w;
      return [x, (bridge ? n.y : Math.max(n.y, ground(x, z) + .11)) + offset, z];
    };
    batch.quad(edge(a, left), edge(b, left), edge(b, right), edge(a, right));
  }

  function roadMeshes(parent, network, ground, data, renderer) {
    const layers = ['asfalto', 'intertravado', 'terra', 'trilha', 'pedestre', 'calcadas', 'branca', 'amarela', 'pontes'];
    const batch = Object.fromEntries(layers.map(k => [k, new Batch()]));
    const junction = new Set(points(data.junctions).map(p => p.join(',')));
    const materials = {
      asfalto: material({ color: '#77797b', map: noiseTexture(renderer, '#adada9', 'asphalt'), polygonOffset: true, polygonOffsetFactor: -1 }),
      intertravado: material({ color: '#a69c92', map: noiseTexture(renderer, '#c4bbb0', 'pavers') }),
      terra: material({ color: '#b4a58a', map: noiseTexture(renderer, '#c9bb9e', 'earth') }),
      trilha: material({ color: '#b5ab8b', transparent: true, opacity: .35, depthWrite: false }),
      pedestre: material({ color: '#adac9d', map: noiseTexture(renderer, '#c1b9aa', 'pavers') }),
      calcadas: material({ color: '#b2b1a6', map: noiseTexture(renderer, '#d4cbbf', 'pavers') }),
      branca: material({ color: '#e4dfd0' }), amarela: material({ color: '#e3bd62' }),
      pontes: material({ color: '#777a78' }),
    };
    materials.intertravado.map.repeat.set(5, 5); materials.pedestre.map.repeat.set(4, 4); materials.calcadas.map.repeat.set(4, 4);
    for (const road of network.roads) {
      const { kind, width, lanes, direction, nodes, bridge, total, tags } = road, half = width / 2;
      const paving = /paving_stones|sett|cobblestone|concrete/.test(tags.surface || '');
      const earth = /sand|unpaved|ground|dirt|gravel|fine_gravel|grass/.test(tags.surface || '') || tags.highway === 'track';
      const key = kind === 4 ? (earth || tags.highway === 'path' ? 'trilha' : 'pedestre') : bridge ? 'pontes' : earth ? 'terra' : paving ? 'intertravado' : 'asfalto';
      const junctions = nodes.filter(p => junction.has(`${p.x},${p.z}`)).map(p => p.s);
      for (let i = 1; i < nodes.length; i++) {
        const a = nodes[i - 1], b = nodes[i];
        if (b.s - a.s < .02) continue;
        if ((kind <= 2 && !earth && tags.sidewalk !== 'no') || bridge) {
          const sidewalk = kind === 0 ? .75 : 1.12;
          if (tags.sidewalk !== 'right') ribbon(batch.calcadas, a, b, -half - sidewalk, -half + .015, .055, bridge, ground);
          if (tags.sidewalk !== 'left') ribbon(batch.calcadas, a, b, half - .015, half + sidewalk, .055, bridge, ground);
        }
        const halfSurface = key === 'trilha' ? Math.min(half, .6) : half;
        ribbon(batch[key], a, b, -halfSurface, halfSurface, 0, bridge, ground);
        if ((!bridge && kind > 1) || earth || kind === 4) continue;
        const spacing = kind === 0 ? 11 : 8;
        for (let lane = 1; lane < lanes; lane++) {
          const w = width * lane / lanes - half, opposite = direction === 0 && lane === Math.floor(lanes / 2);
          for (let p = Math.floor(a.s / spacing) * spacing; p < b.s; p += spacing) {
            const start = Math.max(a.s, p, 2), end = Math.min(b.s, p + (opposite ? spacing : 3.5), total - 2);
            if (end <= start || junctions.some(j => Math.abs(j - (start + end) / 2) < 5)) continue;
            ribbon(opposite ? batch.amarela : batch.branca, slice(a, b, (start - a.s) / (b.s - a.s)),
              slice(a, b, (end - a.s) / (b.s - a.s)), w - .065, w + .065, .025, bridge, ground);
          }
        }
        if (kind === 0 || bridge) {
          ribbon(batch.branca, a, b, -half + .18, -half + .29, .023, bridge, ground);
          ribbon(batch.branca, a, b, half - .29, half - .18, .023, bridge, ground);
        }
      }
    }
    for (const [x, z] of points(data.junctions)) {
      const hit = network.nearest(x, z, 2.5, road => road.kind <= 2 && !road.bridge);
      if (!hit) continue;
      const tags = hit.road.tags, key = /paving_stones|sett|cobblestone|concrete/.test(tags.surface || '') ? 'intertravado' :
        /sand|unpaved|ground|dirt|gravel/.test(tags.surface || '') ? 'terra' : 'asfalto';
      const radius = Math.min(8.2, hit.road.width * .48), center = [x, ground(x, z) + .188, z];
      for (let i = 0; i < 12; i++) {
        const p = k => { const angle = k * Math.PI / 6, a = x + radius * Math.cos(angle), b = z + radius * Math.sin(angle); return [a, ground(a, b) + .188, b]; };
        batch[key].triangle(center, p(i + 1), p(i));
      }
    }
    for (const key of layers) {
      // A marcação fica sobre o pavimento em todos os níveis de terreno.
      const mesh = batch[key].mesh(parent, materials[key], 'Vias — ' + key);
      if (mesh) mesh.renderOrder = ['branca', 'amarela'].includes(key) ? 2 : 0;
    }
  }

  function facade(renderer, type) {
    const palettes = [ ['#d7cdb9', '#c9bba4', '#68767b'], ['#d9dbd5', '#acb7b6', '#506875'],
      ['#9baeb3', '#6d878d', '#374f67'], ['#cbb49a', '#a18e75', '#5b6d74'],
      ['#ece1c7', '#b7b8a2', '#596b72'], ['#bcb2a7', '#c3beb5', '#47575f'],
      ['#e6e6df', '#909b99', '#48606b'], ['#c5b19c', '#e6d4bd', '#536c69'] ];
    const [wall, trim, glass] = palettes[type];
    const canvas = seededCanvas(512, (ctx, size, rnd) => {
      ctx.fillStyle = wall; ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 10000; i++) {
        ctx.fillStyle = rnd() > .5 ? '#ffffff0d' : '#19140e0d'; ctx.fillRect(rnd() * size, rnd() * size, 1 + rnd() * 2, 1 + rnd() * 2);
      }
      for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
        const x = col * 128, y = row * 128, residential = [0, 4, 6, 7].includes(type), glazed = type === 2 || type === 6;
        const garage = residential && row === 3 && col % 3 === 0;
        const margin = garage ? 10 : glazed ? 8 : residential ? 23 : 14, top = garage ? 42 : residential ? 24 : 15;
        const width = 128 - margin * 2, height = garage ? 79 : glazed ? 83 : residential ? 60 : 79;
        ctx.fillStyle = '#554c4538'; ctx.fillRect(x + margin - 3, y + top - 3, width + 8, height + 10);
        ctx.fillStyle = trim; ctx.fillRect(x + margin - 2, y + top - 2, width + 4, height + 4);
        const g = ctx.createLinearGradient(x + margin, y + top, x + margin + width, y + top + height);
        g.addColorStop(0, '#a7b9be'); g.addColorStop(.25, glass); g.addColorStop(1, '#28383e');
        ctx.fillStyle = g; ctx.fillRect(x + margin + 2, y + top + 2, width - 4, height - 4);
        if (garage) {
          ctx.fillStyle = type === 6 ? '#777d7d' : '#9e9684'; ctx.fillRect(x + margin + 2, y + top + 2, width - 4, height - 4);
          ctx.fillStyle = '#4d514e40'; for (let line = y + top + 7; line < y + top + height; line += 8) ctx.fillRect(x + margin + 2, line, width - 4, 1.3);
          continue;
        }
        if (rnd() > .7) { ctx.fillStyle = '#dbd0af87'; ctx.fillRect(x + margin + 3, y + top + 3, width * .4, height - 6); }
        ctx.fillStyle = '#d7d4c6'; ctx.fillRect(x + 64 - 1, y + top, 2, height); ctx.fillRect(x + margin, y + top + height * .52, width, 2);
        if (type === 1 || type === 3) {
          ctx.fillStyle = '#797a7355'; ctx.fillRect(x + margin - 5, y + 100, width + 10, 9);
          ctx.fillStyle = '#d6d5cc'; ctx.fillRect(x + margin - 7, y + 91, width + 14, 3);
          ctx.fillStyle = '#39484b6b'; for (let k = margin; k < 128 - margin; k += 9) ctx.fillRect(x + k, y + 83, 2, 17);
        }
        ctx.fillStyle = '#6b675c27'; ctx.fillRect(x, y + 120, 128, 3);
        ctx.fillStyle = '#ffffff26'; ctx.fillRect(x, y + 123, 128, 2);
      }
    });
    const map = canvasMap(canvas, renderer);
    return material({ map, color: '#ffffff', vertexColors: true, roughness: type === 2 ? .62 : .92, metalness: type === 2 ? .12 : 0, envMapIntensity: type === 2 ? .48 : .24 });
  }

  function historicFacade(renderer, type) {
    const palette = { market: ['#d9b25b', '#f0e7d2', '#6b5b45'], palace: ['#d89486', '#fcf0de', '#465750'],
      cathedral: ['#cda76d', '#f4ebd9', '#50463b'], chapel: ['#e4dbc7', '#f4eee0', '#5e6a68'] };
    const [wall, trim, interior] = palette[type];
    const map = canvasMap(seededCanvas(512, (ctx, size, rnd) => {
      ctx.fillStyle = wall; ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 7000; i++) {
        ctx.fillStyle = rnd() > .5 ? '#fff1db16' : '#7c685519'; ctx.fillRect(rnd() * 512, rnd() * 512, 1.5, 1.5);
      }
      const bays = type === 'cathedral' ? 3 : 4, width = 512 / bays;
      for (let i = 0; i < bays; i++) {
        const x = i * width;
        ctx.fillStyle = '#9e866b40'; ctx.fillRect(x + 5, 0, 13, 512);
        ctx.fillStyle = trim; ctx.fillRect(x, 0, 10, 512); ctx.fillRect(x - 3, 28, 17, 9);
        const arch = (cx, y, w, h) => {
          ctx.beginPath(); ctx.moveTo(cx - w / 2, y + h); ctx.lineTo(cx - w / 2, y + w / 2);
          ctx.arc(cx, y + w / 2, w / 2, Math.PI, 0); ctx.lineTo(cx + w / 2, y + h); ctx.closePath();
        };
        for (const [y, h] of [[66, 155], [285, 191]]) {
          const w = width * (type === 'cathedral' ? .4 : .54), cx = x + width / 2;
          ctx.fillStyle = trim; arch(cx, y - 5, w + 12, h + 9); ctx.fill();
          ctx.fillStyle = interior; arch(cx, y, w, h); ctx.fill();
          const g = ctx.createLinearGradient(cx - w / 2, y, cx + w / 2, y + h);
          g.addColorStop(0, '#939c974d'); g.addColorStop(1, '#231f1c57'); ctx.fillStyle = g; arch(cx, y, w, h); ctx.fill();
          ctx.fillStyle = '#efe7d1c5'; ctx.fillRect(cx - 2, y + 22, 4, h - 23); ctx.fillRect(cx - w / 2, y + w / 2 + 5, w, 3);
          ctx.fillStyle = trim; ctx.fillRect(cx - w / 2 - 8, y + h, w + 16, 7);
          if (type === 'palace' && y < 100) {
            ctx.fillStyle = '#b39c8a'; ctx.fillRect(cx - w / 2 - 10, y + h - 15, w + 20, 5);
            ctx.fillStyle = trim; for (let j = -w / 2; j < w / 2; j += 12) ctx.fillRect(cx + j, y + h - 14, 4, 31);
            ctx.fillRect(cx - w / 2 - 10, y + h + 14, w + 20, 6);
          }
        }
      }
      ctx.fillStyle = trim; for (const y of [4, 36, 245, 260, 489]) ctx.fillRect(0, y, 512, 7);
      ctx.fillStyle = '#8b735455'; ctx.fillRect(0, 253, 512, 5); ctx.fillRect(0, 497, 512, 8);
    }), renderer);
    return material({ map });
  }

  function simpleRectangle(rings) {
    if (rings.length !== 1) return null;
    const ring = points(rings[0]).slice(0, -1);
    for (let i = ring.length - 1; i >= 0 && ring.length > 4; i--) {
      const p = ring[i], a = ring[(i + ring.length - 1) % ring.length], b = ring[(i + 1) % ring.length];
      const cross = Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / Math.max(.01, distance(a, b));
      if (cross < .28 && distance(a, p) + distance(p, b) < distance(a, b) + .38) ring.splice(i, 1);
    }
    if (ring.length !== 4) return null;
    for (let i = 0; i < 4; i++) {
      const p = ring[i], a = ring[(i + 3) % 4], b = ring[(i + 1) % 4];
      const dot = ((a[0] - p[0]) * (b[0] - p[0]) + (a[1] - p[1]) * (b[1] - p[1])) / (distance(p, a) * distance(p, b));
      if (Math.abs(dot) > .3) return null;
    }
    if (distance(ring[0], ring[1]) < distance(ring[1], ring[2])) ring.push(ring.shift());
    return ring;
  }

  function roofPoint(p, y, origin, ux, uz) {
    const dx = p[0] - origin[0], dz = p[1] - origin[1];
    return [p[0], y, p[1], (ux * dx + uz * dz) / 5.5, (-uz * dx + ux * dz) / 5.5];
  }

  function pitchedRoof(roof, endWalls, rect, eave, top, hip, color, wallColor = null) {
    const [a, b, c, d] = rect;
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    let left = mid(a, d), right = mid(b, c);
    if (hip) {
      const k = Math.min(.35, distance(a, d) / (2 * distance(a, b)));
      const p = left, q = right;
      left = [lerp(p[0], q[0], k), lerp(p[1], q[1], k)]; right = [lerp(p[0], q[0], 1 - k), lerp(p[1], q[1], 1 - k)];
    }
    const long = distance(a, b), ux = (b[0] - a[0]) / long, uz = (b[1] - a[1]) / long;
    const A = roofPoint(a, eave, a, ux, uz), B = roofPoint(b, eave, a, ux, uz), C = roofPoint(c, eave, a, ux, uz), D = roofPoint(d, eave, a, ux, uz);
    const L = roofPoint(left, top, a, ux, uz), R = roofPoint(right, top, a, ux, uz);
    roof.quad(A, L, R, B, color); roof.quad(D, C, R, L, color);
    if (hip) { roof.triangle(A, D, L, color); roof.triangle(B, R, C, color); }
    else {
      endWalls.triangle([a[0], eave, a[1], 0, .02], [d[0], eave, d[1], .45, .02], [left[0], top, left[1], .225, .15], wallColor);
      endWalls.triangle([b[0], eave, b[1], 0, .02], [right[0], top, right[1], .225, .15], [c[0], eave, c[1], .45, .02], wallColor);
    }
  }

  function imageSampler(photo, bounds) {
    if (!photo?.image) return null;
    const canvas = document.createElement('canvas'), scale = Math.min(1, 2048 / Math.max(photo.image.width, photo.image.height));
    canvas.width = Math.round(photo.image.width * scale); canvas.height = Math.round(photo.image.height * scale);
    const ctx = canvas.getContext('2d', { willReadFrequently: true }); ctx.drawImage(photo.image, 0, 0, canvas.width, canvas.height);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height), [l, t, r, b] = bounds;
    return (x, z) => {
      const u = clamp(Math.round((x - l) / (r - l) * (canvas.width - 1)), 0, canvas.width - 1);
      const v = clamp(Math.round((z - t) / (b - t) * (canvas.height - 1)), 0, canvas.height - 1);
      const c = new T.Color();
      const offset = (v * canvas.width + u) * 4;
      c.setRGB(data[offset] / 255, data[offset + 1] / 255, data[offset + 2] / 255, T.SRGBColorSpace);
      return c;
    };
  }

  function buildings(parent, data, ground, renderer, photo) {
    const chunks = new Map(), sampler = imageSampler(photo, data.bounds);
    const walls = Array.from({ length: 8 }, (_, i) => facade(renderer, i));
    const historic = ['market', 'palace', 'cathedral', 'chapel'];
    const historicMaterials = historic.map(type => historicFacade(renderer, type));
    const flatRoof = material({ vertexColors: true, map: noiseTexture(renderer, '#e8e6df', 'concrete') });
    const tileRoof = material({ vertexColors: true, map: noiseTexture(renderer, '#ddd5c7', 'tile') });
    const photoRoof = material({ map: photo, vertexColors: !photo, roughness: 1 });
    const [left, upper, right, lower] = data.bounds;
    const roofUv = (x, z) => [(x - left) / (right - left), 1 - (z - upper) / (lower - upper)];
    const colors = ['#ae7455', '#b7b4ad', '#8a979a', '#aa9b86', '#c0916b', '#98958c'].map(c => new T.Color(c));
    const footprintIndex = new Map(), landmarks = [];
    for (const entry of [...data.buildings, ...data.municipal]) {
      const [height, surveyed, style, rings, tags = {}] = entry;
      const outline = points(rings[0]).slice(0, -1); if (outline.length < 3) continue;
      const center = outline.reduce((p, q) => [p[0] + q[0] / outline.length, p[1] + q[1] / outline.length], [0, 0]);
      const [cx, cz] = center, seed = Math.abs(cx * .127 + cz * .321);
      const key = `${Math.floor(cx / 480)},${Math.floor(cz / 480)}`, indexKey = `${Math.floor(cx / 240)},${Math.floor(cz / 240)}`;
      if (!chunks.has(key)) chunks.set(key, { walls: Array.from({ length: 8 }, () => new Batch()), historic: Array.from({ length: 4 }, () => new Batch()), flat: new Batch(), tile: new Batch(), photo: new Batch() });
      const batch = chunks.get(key), wallType = height < 9 ? [0, 4, 6, 7][Math.floor(hash(seed) * 4)] : style === 2 ? 2 : [1, 3, 5][Math.floor(hash(seed) * 3)];
      const name = tags.name || '', special = tags.osmId === 2995576 ? 'market' : tags.osmId === 150819853 ? 'palace' :
        tags.osmId === 131337293 ? 'cathedral' : ['cathedral', 'church', 'chapel'].includes(tags.building) ? 'chapel' : null;
      const facadeBatch = special ? batch.historic[historic.indexOf(special)] : batch.walls[wallType];
      const base = ground(cx, cz), top = base + Math.max(2.5, height);
      const wallColor = special ? null : new T.Color().setHSL(.1 + hash(seed + 9) * .08, .025 + hash(seed + 3) * .095, .82 + hash(seed + 4) * .17);
      if (wallColor && /^#[0-9a-f]{6}$/i.test(tags['building:colour'] || '')) wallColor.lerp(new T.Color(tags['building:colour']), .48);
      const rect = simpleRectangle(rings), roofTag = tags['roof:shape'];
      const low = height < 10.6 && !['industrial', 'warehouse', 'commercial', 'garage', 'shed'].includes(tags.building);
      const pitched = !!rect && (roofTag === 'gabled' || roofTag === 'hipped' || roofTag === 'half-hipped' || roofTag === 'pyramidal' || !roofTag && low && hash(seed + 3) > .16);
      const rise = pitched ? clamp(parseFloat(tags['roof:height']) || Math.min(distance(rect[0], rect[3]) * .29, height * .29), .65, 4.2) : 0;
      const eave = top - rise;
      let roofColor = colors[style % colors.length].clone().multiplyScalar(.92 + hash(seed + 1) * .2);
      if (pitched) roofColor = colors[hash(seed + 6) < .7 ? 0 : hash(seed + 7) < .5 ? 4 : 5].clone().multiplyScalar(.92 + hash(seed + 4) * .22);
      let photoSuitable = false;
      if (sampler) {
        const sample = sampler(cx, cz), hsl = sample.getHSL({});
        // Evita usar a cor de uma árvore ou de uma sombra no telhado.
        photoSuitable = hsl.l > .075 && hsl.l < .9 && (hsl.s < .35 || hsl.h < .13 || hsl.h > .83);
        if (photoSuitable) roofColor.lerp(sample, .25);
      }
      const taggedColor = tags['roof:colour'];
      if (taggedColor && /^#[0-9a-f]{6}$/i.test(taggedColor)) roofColor.set(taggedColor);
      if (special === 'market') {
        polygon(batch.tile, rings, () => top - 2.2, new T.Color('#aa6e4f'), 6);
        landmarks.push({ type: special, name, rings, center, base, top, eave: top - 2.2 });
      } else if (special === 'cathedral') {
        polygon(batch.tile, rings, () => top - 2.1, new T.Color('#ae7958'), 6);
        landmarks.push({ type: special, name, rings, center, base, top, eave: top - 2.1 });
      } else if (special === 'palace') {
        polygon(batch.flat, rings, () => top, new T.Color('#c0b5aa'), 9);
        landmarks.push({ type: special, name, rings, center, base, top, eave: top });
      } else if (pitched) pitchedRoof(batch.tile, facadeBatch, rect, eave, top, roofTag === 'hipped' || roofTag === 'half-hipped' || roofTag === 'pyramidal' || hash(seed + 5) > .67, roofColor, wallColor);
      else if (photo && surveyed && photoSuitable && height > 6 && !special) polygon(batch.photo, rings, () => top, roofColor, 9, roofUv);
      else polygon(batch.flat, rings, () => top, roofColor, 9);
      const wallTop = special === 'market' ? top - 2.2 : special === 'cathedral' ? top - 2.1 : eave;
      const levels = special ? 2 : Math.max(1, Math.round(parseFloat(tags['building:levels']) || (wallTop - base) / 3.05));
      const vertical = special ? 1 : levels / 4, floor = Math.max(.8, wallTop - base);
      for (const ring of rings) {
        const border = points(ring);
        for (let i = 1; i < border.length; i++) {
          const [a, b] = [border[i - 1], border[i]], len = distance(a, b);
          if (len < .07) continue;
          const bays = Math.max(1, Math.round(len / (special ? 3.8 : height < 9 ? 3.2 : 3.8))), next = len < 1.6 ? .04 : bays / 4;
          const y0 = Math.min(ground(...a), base) - .7, y1 = Math.min(ground(...b), base) - .7;
          facadeBatch.quad([b[0], y1, b[1], next, (y1 - base) * vertical / floor], [a[0], y0, a[1], 0, (y0 - base) * vertical / floor],
            [a[0], wallTop, a[1], 0, vertical], [b[0], wallTop, b[1], next, vertical], wallColor);
        }
      }
      const entryInfo = { center, height, surveyed, name: tags.name || '', rings, tags };
      if (!footprintIndex.has(indexKey)) footprintIndex.set(indexKey, []); footprintIndex.get(indexKey).push(entryInfo);
    }
    for (const [key, chunk] of chunks) {
      const tile = group(`Edificações ${key}`, parent);
      chunk.flat.mesh(tile, flatRoof, 'Telhados planos', true); chunk.tile.mesh(tile, tileRoof, 'Telhados inclinados', true);
      chunk.photo.mesh(tile, photoRoof, 'Coberturas com textura aérea', true);
      chunk.walls.forEach((batch, index) => batch.mesh(tile, walls[index], `Fachadas ${index}`, true));
      chunk.historic.forEach((batch, index) => batch.mesh(tile, historicMaterials[index], `Fachadas históricas — ${historic[index]}`, true));
    }
    landmarkDetails(parent, landmarks, renderer);
    return { footprintIndex, photoRoof, flatRoof };
  }

  function landmarkDetails(parent, landmarks, renderer) {
    if (!landmarks.length) return;
    const cream = material({ color: '#eee6d0' }), ochre = material({ color: '#d1aa70' }), yellow = material({ color: '#d9b65d' });
    const dark = material({ color: '#55483a' }), stone = material({ color: '#bcb5a6' });
    const ceramic = material({ color: '#a97351', map: noiseTexture(renderer, '#d6ccc0', 'tile') });
    const box = (target, x, y, z, w, h, d, mat, angle = 0) => {
      if (h <= 0 || w <= 0 || d <= 0) return;
      const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), mat); mesh.position.set(x, y, z); mesh.rotation.y = -angle;
      mesh.castShadow = mesh.receiveShadow = true; target.add(mesh); return mesh;
    };
    const trimAlong = (target, a, b, y, thickness, height, mat) => box(target, (a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2,
      distance(a, b), height, thickness, mat, Math.atan2(b[1] - a[1], b[0] - a[0]));
    const roof = (target, rect, eave, top, color, hip = false) => {
      const batch = new Batch(), ends = new Batch(); pitchedRoof(batch, ends, rect, eave, top, hip, color);
      batch.mesh(target, ceramic, 'Cobertura cerâmica', true); ends.mesh(target, ochre, 'Frontões', true);
    };
    const archWindow = (target, x, y, z, width, height, angle, mat) => {
      const shape = new T.Shape(); shape.moveTo(-width / 2, 0); shape.lineTo(-width / 2, height - width / 2);
      shape.absarc(0, height - width / 2, width / 2, Math.PI, 0, true); shape.lineTo(width / 2, 0); shape.closePath();
      const mesh = new T.Mesh(new T.ShapeGeometry(shape, 12), mat); mesh.position.set(x, y, z); mesh.rotation.y = -angle; target.add(mesh);
    };
    for (const landmark of landmarks) {
      const target = group(landmark.name, parent), outline = points(landmark.rings[0]).slice(0, -1);
      const { base, top, eave, center, type } = landmark;
      for (let i = 0; i < outline.length; i++) {
        const a = outline[i], b = outline[(i + 1) % outline.length];
        trimAlong(target, a, b, base + .35, .48, .7, stone);
        trimAlong(target, a, b, eave - .25, .52, .45, cream);
        if (type === 'palace' || type === 'market') trimAlong(target, a, b, base + (eave - base) * .51, .28, .19, cream);
      }
      if (type === 'palace') {
        // A balaustrada e as molduras claras acompanham o contorno histórico.
        for (let i = 0; i < outline.length; i++) {
          const a = outline[i], b = outline[(i + 1) % outline.length], length = distance(a, b);
          trimAlong(target, a, b, top + .83, .4, .19, cream);
          for (let s = .5; s < length; s += 1.05) {
            const x = lerp(a[0], b[0], s / length), z = lerp(a[1], b[1], s / length);
            box(target, x, top + .42, z, .18, .77, .18, cream);
          }
          box(target, a[0], top + .55, a[1], .66, 1.2, .66, cream);
        }
      } else if (type === 'market') {
        const rect = simpleRectangle([landmark.rings[0]]);
        if (!rect) continue;
        const [a, b, c, d] = rect, length = distance(a, b), width = distance(a, d), ux = (b[0] - a[0]) / length, uz = (b[1] - a[1]) / length;
        const vx = (d[0] - a[0]) / width, vz = (d[1] - a[1]) / width;
        const local = (x, z) => [a[0] + ux * x + vx * z, a[1] + uz * x + vz * z];
        const inner = landmark.rings[1] ? points(landmark.rings[1]) : [];
        const inside = inner.map(p => (p[0] - a[0]) * vx + (p[1] - a[1]) * vz);
        const wing = Math.min(width * .4, Math.max(width * .19, inside.length ? Math.min(...inside) : width * .3));
        const tone = new T.Color('#b77951');
        roof(target, [local(0, 0), local(length, 0), local(length, wing), local(0, wing)], eave, top, tone);
        roof(target, [local(0, width - wing), local(length, width - wing), local(length, width), local(0, width)], eave, top, tone);
        const angle = Math.atan2(uz, ux);
        for (const [x, z] of [[3.4, 3.4], [length - 3.4, 3.4], [length - 3.4, width - 3.4], [3.4, width - 3.4]]) {
          const p = local(x, z), h = top - base + 3;
          box(target, p[0], base + h / 2, p[1], 6.5, h, 6.5, yellow, angle);
          box(target, p[0], base + h - .5, p[1], 7, .55, 7, cream, angle);
          const cap = new T.Mesh(new T.CylinderGeometry(.65, 4.6, 1.8, 4), ceramic);
          cap.position.set(p[0], base + h + .88, p[1]); cap.rotation.y = -angle + Math.PI / 4; cap.castShadow = true; target.add(cap);
          for (const sign of [-1, 1]) {
            archWindow(target, p[0] + vx * sign * 3.26, base + h - 4.6, p[1] + vz * sign * 3.26, 1.55, 2.5, angle, dark);
          }
        }
      } else if (type === 'cathedral') {
        const edges = outline.map((p, i) => [p, outline[(i + 1) % outline.length]]).filter(([a, b]) => distance(a, b) > 12);
        const [a, b] = edges.sort((p, q) => q[0][1] + q[1][1] - p[0][1] - p[1][1])[0];
        const width = distance(a, b), ux = (b[0] - a[0]) / width, uz = (b[1] - a[1]) / width;
        let vx = -uz, vz = ux;
        const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if ((center[0] - mid[0]) * vx + (center[1] - mid[1]) * vz < 0) { vx *= -1; vz *= -1; }
        const local = (x, z) => [mid[0] + ux * x + vx * z, mid[1] + uz * x + vz * z], angle = Math.atan2(uz, ux);
        const naveWidth = width * .72, naveEnd = Math.min(41, Math.max(26, distance(mid, center) * 1.55));
        roof(target, [local(-naveWidth / 2, 7), local(-naveWidth / 2, naveEnd), local(naveWidth / 2, naveEnd), local(naveWidth / 2, 7)], eave, top + 1, new T.Color('#ac7250'));
        for (const sign of [-1, 1]) {
          const p = local(sign * width * .35, 3.0), towerHeight = 30.6;
          box(target, p[0], base + towerHeight / 2, p[1], 5.1, towerHeight, 5.1, ochre, angle);
          for (const y of [14.3, 21.2, 26.8, 30.1]) box(target, p[0], base + y, p[1], 5.65, .45, 5.65, cream, angle);
          for (const side of [-1, 1]) archWindow(target, p[0] + vx * side * 2.56, base + 23.4, p[1] + vz * side * 2.56, 2.25, 3.4, angle, dark);
          const spire = new T.Mesh(new T.CylinderGeometry(.45, 2.55, 3.3, 8), cream); spire.position.set(p[0], base + 32.2, p[1]); spire.castShadow = true; target.add(spire);
          box(target, p[0], base + 34.2, p[1], .16, 1.6, .16, dark, angle);
          box(target, p[0], base + 34.35, p[1], 1.05, .14, .16, dark, angle);
        }
        const front = local(0, -.15), pediment = new T.Shape(); pediment.moveTo(-width * .28, 0); pediment.lineTo(-width * .28, 2);
        pediment.quadraticCurveTo(0, 7, width * .28, 2); pediment.lineTo(width * .28, 0); pediment.closePath();
        const frontMesh = new T.Mesh(new T.ExtrudeGeometry(pediment, { depth: .38, bevelEnabled: false }), cream);
        frontMesh.position.set(front[0], eave - .2, front[1]); frontMesh.rotation.y = -angle; target.add(frontMesh);
        const circle = new T.Mesh(new T.CircleGeometry(1.2, 32), dark); circle.position.set(front[0] - vx * .35, base + 11.5, front[1] - vz * .35); circle.rotation.y = -angle; target.add(circle);
      }
      // Os detalhes ornamentais são estáticos e compartilham poucos materiais. Agrupar
      // suas geometrias reduz centenas de chamadas de desenho durante a navegação.
      const merged = new Map();
      for (const item of [...target.children]) {
        if (!item.isMesh || Array.isArray(item.material)) continue;
        item.updateMatrix();
        const geometry = item.geometry.index ? item.geometry.toNonIndexed() : item.geometry.clone();
        geometry.applyMatrix4(item.matrix);
        if (!merged.has(item.material)) merged.set(item.material, { p: [], n: [], uv: [], shadow: false });
        const batch = merged.get(item.material), p = geometry.getAttribute('position'), n = geometry.getAttribute('normal'), uv = geometry.getAttribute('uv');
        for (let i = 0; i < p.count; i++) {
          batch.p.push(p.getX(i), p.getY(i), p.getZ(i)); batch.n.push(n.getX(i), n.getY(i), n.getZ(i));
          batch.uv.push(uv?.getX(i) ?? 0, uv?.getY(i) ?? 0);
        }
        batch.shadow ||= item.castShadow; geometry.dispose(); item.geometry.dispose(); target.remove(item);
      }
      for (const [mat, batch] of merged) {
        const geometry = new T.BufferGeometry(); geometry.setAttribute('position', new T.Float32BufferAttribute(batch.p, 3));
        geometry.setAttribute('normal', new T.Float32BufferAttribute(batch.n, 3)); geometry.setAttribute('uv', new T.Float32BufferAttribute(batch.uv, 2));
        const mesh = new T.Mesh(geometry, mat); mesh.castShadow = batch.shadow; mesh.receiveShadow = true; target.add(mesh);
      }
    }
  }

  function inRing(x, z, ring) {
    let inside = false;
    for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
      const ax = ring[i], az = ring[i + 1], bx = ring[j], bz = ring[j + 1];
      if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside;
    }
    return inside;
  }

  function insideFootprints(x, z, index) {
    const gx = Math.floor(x / 240), gz = Math.floor(z / 240);
    for (let i = gx - 1; i <= gx + 1; i++) for (let j = gz - 1; j <= gz + 1; j++) {
      for (const building of index.get(`${i},${j}`) || []) {
        if (Math.abs(x - building.center[0]) > 150 || Math.abs(z - building.center[1]) > 150) continue;
        if (inRing(x, z, building.rings[0]) && !building.rings.slice(1).some(ring => inRing(x, z, ring))) return true;
      }
    }
    return false;
  }

  function crownGeometry(width, height) {
    const geometry = new T.SphereGeometry(1, width, height), p = geometry.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const radius = 1 + .12 * Math.sin(x * 11.2 + y * 5.3) * Math.cos(z * 10.8 + y * 4.4) + .07 * Math.sin((x + z) * 15.2);
      p.setXYZ(i, x * radius, y * radius, z * radius);
    }
    geometry.computeVertexNormals(); geometry.computeBoundingSphere(); return geometry;
  }

  function landmarkTree(parent, landmark, ground, geometry, leafMat) {
    const [name, x, z, height, radius] = landmark, base = ground(x, z), target = group(name, parent);
    const trunkMat = material({ color: '#736550', roughness: 1 });
    const branch = (start, end, r0, r1) => {
      const a = new T.Vector3(...start), b = new T.Vector3(...end), mesh = new T.Mesh(new T.CylinderGeometry(r1, r0, a.distanceTo(b), 9), trunkMat);
      mesh.position.copy(a).add(b).multiplyScalar(.5); mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize());
      mesh.castShadow = mesh.receiveShadow = true; target.add(mesh);
    };
    branch([x, base - .15, z], [x + .3, base + height * .43, z - .4], 1.55, .94);
    const crownCount = 18, canopy = new T.InstancedMesh(geometry, leafMat, crownCount), object = new T.Object3D(), color = new T.Color();
    for (let i = 0; i < crownCount; i++) {
      const angle = i / crownCount * Math.PI * 2, spread = radius * (.26 + hash(i + 17) * .61);
      const px = x + Math.cos(angle) * spread, pz = z + Math.sin(angle) * spread, py = base + height * (.63 + hash(i + 1) * .12);
      if (i % 2 === 0) {
        branch([x, base + height * .34, z], [x + Math.cos(angle) * spread * .51, base + height * .47, z + Math.sin(angle) * spread * .51], .63, .39);
        branch([x + Math.cos(angle) * spread * .51, base + height * .47, z + Math.sin(angle) * spread * .51], [px, py - height * .15, pz], .39, .12);
      }
      if (i % 3 === 0) branch([px, py - height * .17, pz], [px + .35, base, pz + .15], .055, .13);
      object.position.set(px, py, pz); object.scale.set(radius * (.2 + hash(i + 4) * .15), height * (.22 + hash(i + 7) * .08), radius * (.21 + hash(i + 8) * .1));
      object.rotation.set(0, angle, .1); object.updateMatrix(); canopy.setMatrixAt(i, object.matrix);
      color.setHSL(.23 + hash(i + 2) * .045, .38, .43 + hash(i + 3) * .12); canopy.setColorAt(i, color);
    }
    for (let i = 0; i < 8; i++) {
      const angle = i / 8 * Math.PI * 2;
      branch([x + Math.cos(angle) * 1.1, base + .7, z + Math.sin(angle) * 1.1],
        [x + Math.cos(angle) * 3.6, base + .02, z + Math.sin(angle) * 3.6], .44, .025);
    }
    canopy.name = 'Copa ampla da figueira'; canopy.castShadow = canopy.receiveShadow = true; target.add(canopy);
  }

  function vegetation(parent, data, ground, network, footprints) {
    if (data.trees?.length) {
      const patches = new Map(), instances = [];
      const landmarkTrees = data.treeLandmarks || [];
      for (const tree of data.trees) {
        if (landmarkTrees.some(([, x, z, , radius]) => Math.hypot(tree[0] - x, tree[1] - z) < radius * .83)) continue;
        const key = `${Math.floor(tree[0] / 420)},${Math.floor(tree[1] / 420)}`;
        if (!patches.has(key)) patches.set(key, []); patches.get(key).push(tree);
      }
      const foliageGeometry = crownGeometry(14, 9), mediumGeometry = crownGeometry(9, 6), lobeGeometry = new T.IcosahedronGeometry(1, 0);
      const trunkGeometry = new T.CylinderGeometry(.15, .28, 1, 5), leafMat = material({ color: '#a3b68e', map: noiseTexture(null, '#b9c4ac', 'leaf'), roughness: 1 });
      const trunkMat = material({ color: '#82715b' }), object = new T.Object3D(), color = new T.Color();
      for (const [key, trees] of patches) {
        const trunks = new T.InstancedMesh(trunkGeometry, trunkMat, trees.length);
        const foliage = new T.InstancedMesh(foliageGeometry, leafMat, trees.length);
        const lobes = new T.InstancedMesh(lobeGeometry, leafMat, trees.length);
        for (let i = 0; i < trees.length; i++) {
          const [x, z, h, radius] = trees[i], base = ground(x, z), seed = x * .37 + z * .23, trunk = h * .61;
          object.position.set(x, base + trunk / 2, z); object.scale.set(radius * .55, trunk, radius * .55); object.rotation.set(0, 0, 0);
          object.updateMatrix(); trunks.setMatrixAt(i, object.matrix);
          object.position.set(x, base + h * .65, z); object.scale.set(radius, h * .35, radius * (.78 + hash(seed + 2) * .35));
          object.rotation.set(0, seed, .12); object.updateMatrix(); foliage.setMatrixAt(i, object.matrix);
          color.setHSL(.22 + hash(seed + 3) * .065, .31 + hash(seed) * .16, .42 + hash(seed + 2) * .18); foliage.setColorAt(i, color);
          object.position.set(x + radius * .42, base + h * .78, z - radius * .2); object.scale.set(radius * .73, h * .21, radius * .68);
          object.rotation.set(.08, seed + 1.2, -.1); object.updateMatrix(); lobes.setMatrixAt(i, object.matrix);
          color.multiplyScalar(.94 + hash(seed + 7) * .12); lobes.setColorAt(i, color);
        }
        foliage.name = `Copas ${key}`; lobes.name = `Folhagem complementar ${key}`; trunks.name = `Troncos ${key}`;
        foliage.castShadow = lobes.castShadow = trunks.castShadow = true; foliage.receiveShadow = lobes.receiveShadow = true;
        parent.add(trunks, foliage, lobes);
        const center = trees.reduce((p, tree) => [p[0] + tree[0] / trees.length, p[1] + tree[1] / trees.length], [0, 0]);
        instances.push({ center, trunks, foliage, lobes });
      }
      for (const landmark of landmarkTrees) landmarkTree(parent, landmark, ground, foliageGeometry, leafMat);
      const update = (position, full = false) => {
        for (const item of instances) {
          const range = Math.hypot(position.x - item.center[0], position.z - item.center[1], position.y - ground(...item.center));
          const close = full || range < 850, near = full || range < 360;
          item.foliage.geometry = near ? foliageGeometry : close ? mediumGeometry : lobeGeometry;
          item.lobes.geometry = near ? mediumGeometry : lobeGeometry;
          item.lobes.visible = item.trunks.visible = close;
          item.foliage.castShadow = close; item.lobes.castShadow = close; item.trunks.castShadow = close;
        }
      };
      return { count: data.trees.length, update, geometries: [foliageGeometry, mediumGeometry, lobeGeometry] };
    }
    const sample = [], max = 11000;
    // As massas de vegetação seguem polígonos mapeados; cada árvore é uma aproximação visual.
    for (const [kind, rings] of data.surfaces) {
      if (kind !== 'wood' && kind !== 'green') continue;
      const outline = points(rings[0]); if (outline.length < 4) continue;
      let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
      for (const [x, z] of outline) { left = Math.min(left, x); top = Math.min(top, z); right = Math.max(right, x); bottom = Math.max(bottom, z); }
      const step = kind === 'wood' ? 24 : 22;
      for (let x = left + step / 2; x < right && sample.length < max; x += step) for (let z = top + step / 2; z < bottom && sample.length < max; z += step) {
        const seed = x * .37 + z * .23, px = x + (hash(seed) - .5) * step * .7, pz = z + (hash(seed + 4) - .5) * step * .7;
        if (!inRing(px, pz, rings[0]) || rings.slice(1).some(r => inRing(px, pz, r))) continue;
        const road = network.nearest(px, pz, 10);
        if (road && road.distance < road.road.width / 2 + 1.2 || insideFootprints(px, pz, footprints)) continue;
        if (kind === 'green' && hash(seed + 8) > .47) continue;
        sample.push([px, pz, seed, kind]);
      }
    }
    const leaves = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), material({ color: '#70865b', roughness: 1 }), sample.length * 2);
    const trunks = new T.InstancedMesh(new T.CylinderGeometry(.16, .31, 1, 5), material({ color: '#786b53' }), sample.length);
    const object = new T.Object3D(), color = new T.Color();
    for (let i = 0; i < sample.length; i++) {
      const [x, z, seed, kind] = sample[i], h = ground(x, z), size = 2.1 + hash(seed + 2) * (kind === 'wood' ? 3.9 : 2.2);
      object.position.set(x, h + size * .57, z); object.scale.set(size * .09, size * 1.13, size * .09); object.rotation.set(0, 0, 0);
      object.updateMatrix(); trunks.setMatrixAt(i, object.matrix);
      for (let k = 0; k < 2; k++) {
        object.position.set(x + (k ? size * .45 : 0), h + size * (k ? 1.47 : 1.19), z + (k ? size * .2 : 0));
        const scale = k ? .72 : 1;
        object.scale.set(size * scale, size * .87 * scale, size * .85 * scale); object.rotation.set(0, seed, .1);
        object.updateMatrix(); leaves.setMatrixAt(i * 2 + k, object.matrix);
        color.setHSL(.23 + hash(seed + k + 3) * .065, .28 + hash(seed) * .16, .38 + hash(seed + k + 2) * .17);
        leaves.setColorAt(i * 2 + k, color);
      }
    }
    leaves.name = 'Copas de árvores'; trunks.name = 'Troncos';
    leaves.castShadow = true; leaves.receiveShadow = true; trunks.castShadow = true;
    parent.add(trunks, leaves);
    return { count: sample.length, update() {} };
  }

  function streetFurnishing(parent, data, network, ground, footprints, renderer) {
    const lamps = [], signals = [], stops = [], crossing = new Batch(), lampKeys = new Set();
    const fromRoad = (snap, side) => [snap.x + Math.cos(snap.yaw) * side, snap.z - Math.sin(snap.yaw) * side];
    function lamp(x, z, yaw, h = 7) {
      const key = `${Math.round(x / 11)},${Math.round(z / 11)}`;
      if (lampKeys.has(key) || insideFootprints(x, z, footprints)) return;
      lampKeys.add(key); lamps.push([x, ground(x, z), z, yaw, h]);
    }
    for (const [type, x, z, tag] of data.streetObjects || []) {
      const snap = network.nearest(x, z, 35), yaw = snap?.yaw ?? 0;
      if (type === 'street_lamp') lamp(x, z, yaw);
      else if (type === 'traffic_signals' && snap) {
        const p = fromRoad(snap, snap.road.width / 2 + .8);
        signals.push([p[0], ground(...p), p[1], yaw]);
      } else if (type === 'bus_stop' && snap) {
        const p = snap.distance < snap.road.width / 2 ? fromRoad(snap, snap.road.width / 2 + .9) : [x, z];
        stops.push([p[0], ground(...p), p[1], yaw]);
      } else if (type === 'crossing' && snap && snap.road.width >= 4 && tag !== 'unmarked' && tag !== 'no') {
        const half = snap.road.width * .43, along = [Math.sin(yaw), Math.cos(yaw)], normal = [Math.cos(yaw), -Math.sin(yaw)];
        const vertex = (u, v) => {
          const px = snap.x + normal[0] * u + along[0] * v, pz = snap.z + normal[1] * u + along[1] * v;
          return [px, Math.max(snap.y, ground(px, pz) + .13) + .037, pz];
        };
        for (let u = -half; u < half - .25; u += .78) crossing.quad(vertex(u, -1.35), vertex(u + .44, -1.35), vertex(u + .44, 1.35), vertex(u, 1.35));
      }
    }
    // Onde faltam postes individuais, o mobiliário das vias principais é uma aproximação.
    for (const road of network.roads) {
      if (road.kind > 1 || road.bridge || road.tags.lit === 'no' || road.total < 45 || road.tags.highway === 'motorway_link') continue;
      for (let s = 17; s < road.total - 8; s += 42) {
        const i = road.nodes.findIndex(n => n.s >= s); if (i < 1) continue;
        const a = road.nodes[i - 1], b = road.nodes[i], node = slice(a, b, (s - a.s) / (b.s - a.s));
        const offset = road.width / 2 + 1.15, yaw = Math.atan2(b.x - a.x, b.z - a.z), side = Math.floor(s / 42) % 2 ? -1 : 1;
        lamp(node.x + node.nx * offset * side, node.z + node.nz * offset * side, yaw + (side < 0 ? Math.PI : 0), road.kind === 0 ? 9 : 7);
      }
    }
    crossing.mesh(parent, material({ color: '#e9e4d5' }), 'Faixas de pedestres mapeadas');
    const poleMat = material({ color: '#727974', roughness: .7, metalness: .25 }), lampMat = material({ color: '#d2d4c7' });
    const darkMat = material({ color: '#363f3e' }), blueMat = material({ color: '#4a7896' });
    const object = new T.Object3D();
    function instances(name, geometry, mat, items, transform) {
      if (!items.length) { geometry.dispose(); return; }
      const mesh = new T.InstancedMesh(geometry, mat, items.length);
      for (let i = 0; i < items.length; i++) { transform(object, items[i]); object.updateMatrix(); mesh.setMatrixAt(i, object.matrix); }
      mesh.name = name; mesh.castShadow = true; parent.add(mesh);
    }
    instances('Postes de iluminação', new T.CylinderGeometry(.065, .105, 1, 6), poleMat, lamps, (o, [x, y, z, yaw, h]) => {
      o.position.set(x, y + h / 2, z); o.rotation.set(0, 0, 0); o.scale.set(1, h, 1);
    });
    instances('Braços dos postes', new T.BoxGeometry(.07, .1, 1.5), poleMat, lamps, (o, [x, y, z, yaw, h]) => {
      o.position.set(x - Math.cos(yaw) * .7, y + h, z + Math.sin(yaw) * .7); o.rotation.set(0, yaw - Math.PI / 2, 0); o.scale.set(1, 1, 1);
    });
    instances('Luminárias', new T.BoxGeometry(.33, .13, .56), lampMat, lamps, (o, [x, y, z, yaw, h]) => {
      o.position.set(x - Math.cos(yaw) * 1.32, y + h - .025, z + Math.sin(yaw) * 1.32); o.rotation.set(0, yaw - Math.PI / 2, 0); o.scale.set(1, 1, 1);
    });
    instances('Postes semafóricos', new T.CylinderGeometry(.07, .09, 3.2, 6), poleMat, signals, (o, [x, y, z]) => {
      o.position.set(x, y + 1.6, z); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1);
    });
    instances('Semáforos', new T.BoxGeometry(.25, .78, .24), darkMat, signals, (o, [x, y, z, yaw]) => {
      o.position.set(x, y + 3, z); o.rotation.set(0, yaw, 0); o.scale.set(1, 1, 1);
    });
    for (const [offset, color] of [[.24, '#8b3531'], [0, '#a99746'], [-.24, '#5da85d']]) {
      instances('Lentes semafóricas', new T.SphereGeometry(.09, 8, 6), material({ color }), signals, (o, [x, y, z, yaw]) => {
        o.position.set(x + Math.sin(yaw) * .13, y + 3 + offset, z + Math.cos(yaw) * .13); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1);
      });
    }
    instances('Postes de parada', new T.CylinderGeometry(.045, .055, 2.7, 6), poleMat, stops, (o, [x, y, z]) => {
      o.position.set(x, y + 1.35, z); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1);
    });
    instances('Placas de parada', new T.BoxGeometry(.36, .48, .06), blueMat, stops, (o, [x, y, z, yaw]) => {
      o.position.set(x, y + 2.55, z); o.rotation.set(0, yaw, 0); o.scale.set(1, 1, 1);
    });
    const masonry = new Batch(), historicWalls = new Batch();
    function wall(flat, height, width, batch) {
      const line = sectionLine(flat, 6);
      for (let i = 1; i < line.length; i++) {
        const a = line[i - 1], b = line[i], len = distance(a, b); if (len < .06) continue;
        const nx = (b[1] - a[1]) / len * width / 2, nz = (a[0] - b[0]) / len * width / 2;
        const vertex = (p, side, top) => {
          const x = p[0] + nx * side, z = p[1] + nz * side;
          return [x, ground(x, z) + (top ? height : -.25), z, p[0] * .22 + p[1] * .11, top ? height * .4 : 0];
        };
        batch.quad(vertex(a, -1, false), vertex(b, -1, false), vertex(b, -1, true), vertex(a, -1, true));
        batch.quad(vertex(b, 1, false), vertex(a, 1, false), vertex(a, 1, true), vertex(b, 1, true));
        batch.quad(vertex(a, -1, true), vertex(b, -1, true), vertex(b, 1, true), vertex(a, 1, true));
      }
    }
    for (const [flat, height, kind] of data.walls || []) wall(flat, height, kind === 'retaining_wall' ? .48 : .27, masonry);
    for (const [name, rings] of data.heritage || []) {
      if (name.includes('Ponta Grossa')) wall(rings[0], 2.8, 1.15, historicWalls);
      else if (name.includes('Santana')) wall(rings[0], 2.2, 1, historicWalls);
    }
    masonry.mesh(parent, material({ color: '#a6a396', map: noiseTexture(renderer, '#d5cec0', 'pavers') }), 'Muros mapeados', true);
    historicWalls.mesh(parent, material({ color: '#9b8c73', map: noiseTexture(renderer, '#d3c4af', 'pavers') }), 'Muralhas históricas reconstituídas', true);
    return { lamps: lamps.length, signals: signals.length, stops: stops.length };
  }

  function bridgeStructure(parent, network, ground) {
    const road = network.roads.find(r => r.bridge === 2);
    if (!road) return;
    const batch = new Batch(), steelDeck = new Batch(), [a, b] = [road.nodes[0], road.nodes.at(-1)];
    const at = d => {
      d = clamp(d, 0, road.total); const i = road.nodes.findIndex(n => n.s >= d);
      if (i <= 0) return a;
      return slice(road.nodes[i - 1], road.nodes[i], (d - road.nodes[i - 1].s) / (road.nodes[i].s - road.nodes[i - 1].s));
    };
    const place = (d, offset, y) => { const p = at(d); return new T.Vector3(p.x + p.nx * offset, y, p.z + p.nz * offset); };
    const bean = (p, q, width, depth = width) => {
      const len = p.distanceTo(q); if (len < .02) return;
      const matrix = new T.Matrix4().compose(p.clone().add(q).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), q.clone().sub(p).normalize()), new T.Vector3(width, len, depth));
      const v = (x, y, z) => new T.Vector3(x, y, z).applyMatrix4(matrix).toArray();
      for (const quad of [[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5]], [[.5,-.5,.5],[-.5,-.5,.5],[-.5,.5,.5],[.5,.5,.5]],
        [[-.5,-.5,.5],[-.5,-.5,-.5],[-.5,.5,-.5],[-.5,.5,.5]], [[.5,-.5,-.5],[.5,-.5,.5],[.5,.5,.5],[.5,.5,-.5]],
        [[-.5,.5,-.5],[.5,.5,-.5],[.5,.5,.5],[-.5,.5,.5]], [[-.5,-.5,.5],[.5,-.5,.5],[.5,-.5,-.5],[-.5,-.5,-.5]]]) batch.quad(...quad.map(p => v(...p)));
    };
    const west = Math.min(222.5, road.total * .28), east = Math.min(west + 339.47, road.total * .78), w = road.width / 2 + 1.6;
    for (let i = 1; i < road.nodes.length; i++) {
      const p = road.nodes[i - 1], q = road.nodes[i];
      const vertex = (node, sign, depth) => [node.x + node.nx * w * sign, node.y - depth, node.z + node.nz * w * sign];
      steelDeck.quad(vertex(p, -1, .105), vertex(q, -1, .105), vertex(q, 1, .105), vertex(p, 1, .105));
      steelDeck.quad(vertex(p, -1, .105), vertex(q, -1, .105), vertex(q, -1, .75), vertex(p, -1, .75));
      steelDeck.quad(vertex(p, 1, .105), vertex(p, 1, .75), vertex(q, 1, .75), vertex(q, 1, .105));
      steelDeck.quad(vertex(p, -1, .75), vertex(p, 1, .75), vertex(q, 1, .75), vertex(q, -1, .75));
    }
    steelDeck.mesh(parent, material({ color: '#777c7c', metalness: .28, roughness: .7 }), 'Ponte Hercílio Luz — tabuleiro contínuo', true);
    for (const d of [west, east]) {
      const base = at(d).y, top = base + 45;
      for (const s of [-w, w]) bean(place(d, s, -.5), place(d, s * .86, top), 2.1, 3.2);
      for (let y = base + 7; y < top; y += 9) {
        bean(place(d, -w * .9, y), place(d, w * .9, y), .88, 1.5);
        bean(place(d, -w * .9, y), place(d, w * .9, Math.min(top, y + 9)), .67);
        bean(place(d, w * .9, y), place(d, -w * .9, Math.min(top, y + 9)), .67);
      }
    }
    const cable = d => d < west ? lerp(a.y + 1, at(west).y + 45, d / west) : d > east ? lerp(at(east).y + 45, b.y + 1, (d - east) / (road.total - east)) : at(d).y + 4.7 + 40.3 * (2 * (d - west) / (east - west) - 1) ** 2;
    for (const s of [-w, w]) for (let d = 0; d < road.total - .15; d += 9) {
      const end = Math.min(road.total, d + 9);
      bean(place(d, s, cable(d)), place(end, s, cable(end)), .52);
      bean(place(d, s, at(d).y + 1.1), place(end, s, at(end).y + 1.1), .25);
      bean(place(d, s, at(d).y), place(d, s, cable(d)), .15);
      bean(place(d, s, at(d).y - 2.7), place(end, s, at(end).y - 2.7), .38);
      bean(place(d, s, at(d).y - 2.7), place(end, s, at(end).y - .4), .26);
    }
    for (let i = 25; i < road.total - 30; i += 48) {
      if (i > west - 10 && i < east + 10) continue;
      const p = at(i);
      for (const s of [-w * .75, w * .75]) bean(place(i, s, ground(p.x, p.z) - 1), place(i, s, p.y - 1), .8);
    }
    batch.mesh(parent, material({ color: '#a9a49a', metalness: .2, roughness: .68 }), 'Ponte Hercílio Luz — estrutura', true);
  }

  async function create(data, photos = {}, renderer = null) {
    const ground = makeElevation(data), network = makeRoads(data, ground);
    const root = group(`Florianópolis — ${data.title}`);
    const detail = group(`${data.id} — malhas locais`, root);
    detail.userData = { georeference: data.coordinateSystem, bounds: data.bounds, sources: data.sources,
      osmDate: data.osmDate, note: 'Geometria real, alturas medidas ou estimadas. Fachadas, telhados e vegetação reconstituídos.' };
    const layers = { terrain: group('Terreno', detail), context: group('Relevo de contexto', root),
      sea: group('Água', root), cover: group('Uso do solo', detail), roads: group('Ruas e calçadas', detail),
      buildings: group('Edificações', detail), trees: group('Vegetação', detail) };
    const [localImage, contextImage] = await Promise.all([loadPhoto(photos.local, renderer), loadPhoto(photos.context, renderer)]);
    const terrain = terrainMesh(layers.terrain, data.ground, data.bounds, ground, localImage, 'Terreno local', renderer);
    const context = terrainMesh(layers.context, data.contextGround, data.contextBounds, ground, contextImage, 'Terreno circundante');
    sea(layers.sea, renderer, data.contextBounds);
    shallowWater(layers.sea, data, renderer);
    landCover(layers.cover, data, ground, Boolean(localImage));
    roadMeshes(layers.roads, network, ground, data, renderer);
    const construction = buildings(layers.buildings, data, ground, renderer, localImage), footprintIndex = construction.footprintIndex;
    bridgeStructure(layers.roads, network, ground);
    const vegetationDetail = vegetation(layers.trees, data, ground, network, footprintIndex);
    const fixtures = streetFurnishing(layers.roads, data, network, ground, footprintIndex, renderer);
    function showPhotography(active) {
      for (const item of [terrain, context]) {
        item.mesh.material.map = active ? item.photo : null;
        item.mesh.material.vertexColors = !item.mesh.material.map;
        item.mesh.material.needsUpdate = true;
      }
      construction.photoRoof.map = active ? localImage : null;
      construction.photoRoof.vertexColors = !construction.photoRoof.map;
      construction.photoRoof.needsUpdate = true;
    }
    function showWireframe(active) {
      detail.traverse(node => {
        if (!node.isMesh) return;
        for (const mat of [].concat(node.material)) { mat.wireframe = active; mat.needsUpdate = true; }
      });
    }
    function dispose() {
      const mats = new Set(), geometries = new Set(vegetationDetail.geometries || []), textures = new Set([localImage, contextImage].filter(Boolean));
      root.traverse(node => {
        if (!node.isMesh) return;
        geometries.add(node.geometry);
        for (const mat of [].concat(node.material)) {
          mats.add(mat); for (const value of Object.values(mat)) if (value?.isTexture) textures.add(value);
        }
      });
      geometries.forEach(g => g.dispose()); mats.forEach(m => m.dispose()); textures.forEach(t => t.dispose()); root.removeFromParent();
    }
    const updateDetail = position => vegetationDetail.update(position);
    const prepareFullDetail = () => vegetationDetail.update(new T.Vector3(), true);
    return { root, detail, layers, ground, roads: network.roads, nearestRoad: network.nearest, footprintIndex, trees: vegetationDetail.count, fixtures,
      showPhotography, showWireframe, updateDetail, prepareFullDetail, dispose };
  }

  return { create, points, rasterHeight };
})();
