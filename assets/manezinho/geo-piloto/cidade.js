/* A mesma geometria geográfica alimenta a cena, a colisão viária e o mapa. */
window.MTACidadePiloto = (() => {
  'use strict';
  const T = window.THREE;
  const data = window.MTAGeografiaPiloto;
  const [x0, z0, x1, z1] = data.bounds;
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const mix = (a, b, t) => a + (b - a) * t;
  const points = flat => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i], flat[2 * i + 1]]);
  const indexKey = (x, z) => `${Math.floor(x / 48)},${Math.floor(z / 48)}`;
  const roads = [];
  const grid = new Map();
  const roadAtVertex = new Set(points(data.junctions).map(p => p.join(',')));
  const hasRoad = (x, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1;

  function elevation(x, z, raster) {
    const [originX, originZ, step, columns, rows, heights] = raster;
    const u = clamp((x - originX) / step, 0, columns - 1.0001);
    const v = clamp((z - originZ) / step, 0, rows - 1.0001);
    const i = Math.floor(u), j = Math.floor(v), at = j * columns + i;
    const dx = u - i, dz = v - j;
    const a = heights[at], c = heights[at + columns + 1];
    const b = heights[at + 1], d = heights[at + columns];
    return (dx > dz ? a + dx * (b - a) + dz * (c - b) : a + dz * (d - a) + dx * (c - d)) / 10;
  }

  function ground(x, z) {
    const local = elevation(x, z, data.terrain);
    if (hasRoad(x, z)) return local;
    const distant = elevation(x, z, data.contextTerrain);
    const transition = T.MathUtils.smoothstep(Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)), 0, 190);
    return mix(local, distant, transition);
  }

  function distance(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }

  function sectioned(line, step) {
    const out = [line[0]];
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i], count = Math.ceil(distance(a, b) / step);
      for (let j = 1; j <= count; j++) out.push(j === count ? b : [mix(a[0], b[0], j / count), mix(a[1], b[1], j / count)]);
    }
    return out;
  }

  function makeRoad(record) {
    const [id, nameIndex, kind, width, lanes, direction, bridge, open, flat] = record;
    const line = sectioned(points(flat), 8);
    let total = 0;
    const stations = line.map((p, i) => total += i > 0 ? distance(line[i - 1], p) : 0);
    const low = ground(...line[0]), high = ground(...line.at(-1));
    const level = (p, t) => {
      const base = ground(...p);
      if (!bridge) return base;
      const slope = T.MathUtils.smoothstep(Math.min(t, 1 - t), 0, bridge === 2 ? .27 : .28);
      return mix(mix(low, high, t), bridge === 2 ? 30.86 : Math.max(low, high, 11), slope);
    };
    const nodes = line.map(([x, z], i) => ({ x, z, s: stations[i], y: level([x, z], stations[i] / total) + .25 }));
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      const arm = (a, b) => new T.Vector2(b.z - a.z, a.x - b.x).normalize();
      const previous = i > 0 ? arm(nodes[i - 1], node) : arm(node, nodes[i + 1]);
      const next = i + 1 < nodes.length ? arm(node, nodes[i + 1]) : previous;
      const normal = previous.clone().add(next).normalize();
      normal.multiplyScalar(1 / Math.max(.65, previous.dot(normal)));
      node.nx = normal.x;
      node.nz = normal.y;
    }
    return { id, name: data.names[nameIndex], kind, width, lanes, direction, bridge, open, nodes, total };
  }

  function register(road, a, b) {
    const dx = b.x - a.x, dz = b.z - a.z, length = dx * dx + dz * dz;
    if (length < .001) return;
    const margin = road.width * .5 + 4;
    const item = { road, a, b, dx, dz, length };
    for (let x = Math.floor((Math.min(a.x, b.x) - margin) / 48); x <= Math.floor((Math.max(a.x, b.x) + margin) / 48); x++) {
      for (let z = Math.floor((Math.min(a.z, b.z) - margin) / 48); z <= Math.floor((Math.max(a.z, b.z) + margin) / 48); z++) {
        const key = `${x},${z}`;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(item);
      }
    }
  }

  for (const entry of data.roads) {
    const road = makeRoad(entry);
    roads.push(road);
    if (road.open && road.kind < 4) for (let i = 1; i < road.nodes.length; i++) register(road, road.nodes[i - 1], road.nodes[i]);
  }

  function surface(x, z, elevation, margin = 0, way = null) {
    if (!hasRoad(x, z)) return null;
    let best = null;
    let rank = Infinity;
    for (const { road, a, b, dx, dz, length } of grid.get(indexKey(x, z)) || []) {
      if (way !== null && road.id !== way) continue;
      const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / length, 0, 1);
      const d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
      if (d > road.width / 2 + margin) continue;
      const y = mix(a.y, b.y, t);
      const gap = elevation === null ? 0 : Math.abs(y - elevation);
      if (gap > 3.4) continue;
      const score = (d / road.width) + 1.5 * gap;
      if (score < rank) {
        best = { y, road };
        rank = score;
      }
    }
    return best;
  }

  class MeshBatch {
    constructor() {
      this.positions = [];
      this.uvs = [];
      this.colors = [];
    }
    triangle(a, b, c, color) {
      for (const p of [a, b, c]) {
        this.positions.push(p[0], p[1], p[2]);
        this.uvs.push(p[3] ?? p[0] / 12, p[4] ?? p[2] / 12);
        if (color) this.colors.push(color.r, color.g, color.b);
      }
    }
    quad(a, b, c, d, color) {
      this.triangle(a, b, c, color);
      this.triangle(a, c, d, color);
    }
    add(scene, material, order = 0) {
      if (!this.positions.length) return;
      const mesh = new T.Mesh(new T.BufferGeometry(), material);
      mesh.geometry.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3));
      mesh.geometry.setAttribute('uv', new T.Float32BufferAttribute(this.uvs, 2));
      if (this.colors.length) mesh.geometry.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
      mesh.geometry.computeVertexNormals();
      mesh.renderOrder = order;
      mesh.receiveShadow = true;
      scene.add(mesh);
      return mesh;
    }
  }

  const mat = options => new T.MeshStandardMaterial({ roughness: .85, side: T.DoubleSide, ...options });

  function fillPolygon(batch, flatRings, y, color) {
    const rings = flatRings.map(flat => points(flat).slice(0, -1).map(p => new T.Vector2(...p)));
    const facets = T.ShapeUtils.triangulateShape(rings[0], rings.slice(1));
    const vertices = rings.flat();
    for (const face of facets) {
      const [a, b, c] = face.map(i => {
        const p = vertices[i];
        return [p.x, y(p.x, p.y), p.y];
      });
      batch.triangle(a, c, b, color);
    }
  }

  function texture(source, renderer) {
    if (!source) return null;
    const map = new T.TextureLoader().load(source);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return map;
  }

  function coastAndTerrain(scene, renderer) {
    const parks = new MeshBatch(), wall = new MeshBatch();
    const height = (x, z) => ground(x, z) - .42;
    const photos = window.MTAOrtofotos;
    const landTexture = key => {
      const map = texture(photos?.[key], renderer);
      if (map) map.wrapS = map.wrapT = T.ClampToEdgeWrapping;
      return map;
    };
    function drape([flat, faces], [left, top, right, bottom], map, context) {
      const xyz = new Float32Array(flat.length * 1.5);
      const uvs = new Float32Array(flat.length);
      for (let i = 0; i < flat.length; i += 2) {
        const x = flat[i], z = flat[i + 1], j = i * 1.5;
        xyz[j] = x;
        xyz[j + 1] = height(x, z);
        xyz[j + 2] = z;
        uvs[i] = (x - left) / (right - left);
        uvs[i + 1] = 1 - (z - top) / (bottom - top);
      }
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.BufferAttribute(xyz, 3));
      geometry.setAttribute('uv', new T.BufferAttribute(uvs, 2));
      geometry.setIndex(faces);
      geometry.computeVertexNormals();
      const material = mat({ color: map ? (context ? '#cccfbe' : '#e9eadb') : '#87957d', map, roughness: 1 });
      const mesh = new T.Mesh(geometry, material);
      mesh.receiveShadow = true;
      scene.add(mesh);
    }
    drape(data.ground, data.bounds, landTexture('aerea'), false);
    drape(data.contextGround, data.contextBounds, landTexture('contexto'), true);
    for (const park of data.parks) fillPolygon(parks, park, (x, z) => height(x, z) + .35);
    const grass = parks.add(scene, mat({ color: '#72865a', polygonOffset: true, polygonOffsetFactor: -1, transparent: true, opacity: .44, depthWrite: false }));
    for (const polygon of data.land) for (const ring of polygon) {
      const line = points(ring);
      for (let i = 1; i < line.length; i++) {
        const [x, z] = line[i - 1], [nx, nz] = line[i];
        if ((x === nx && (x === x0 || x === x1)) || (z === nz && (z === z0 || z === z1))) continue;
        wall.quad([x, -.85, z], [nx, -.85, nz], [nx, height(nx, nz) + .15, nz], [x, height(x, z) + .15, z]);
      }
    }
    wall.add(scene, mat({ color: '#87897d' }));
    return grass;
  }

  function ribbon(batch, a, b, left, right, h, bridge) {
    const edge = (node, offset) => {
      const x = node.x + node.nx * offset, z = node.z + node.nz * offset;
      return [x, (bridge ? node.y : Math.max(node.y, ground(x, z) + .18)) + h, z];
    };
    batch.quad(edge(a, left), edge(b, left), edge(b, right), edge(a, right));
  }

  function slice(a, b, t) {
    return { x: mix(a.x, b.x, t), z: mix(a.z, b.z, t), y: mix(a.y, b.y, t),
      nx: mix(a.nx, b.nx, t), nz: mix(a.nz, b.nz, t), s: mix(a.s, b.s, t) };
  }

  function drawRoads(scene, renderer) {
    const batches = () => ({ paving: new MeshBatch(), pedestrian: new MeshBatch(), asphalt: new MeshBatch(), paint: new MeshBatch(), yellow: new MeshBatch() });
    const streets = batches(), decks = batches();
    const asphaltMap = texture(window.MTASurfaceData?.['asphalt-color'], renderer);
    const pavingMap = texture(window.MTASurfaceData?.['paving-slabs-color'], renderer);
    for (const road of roads) {
      const { kind, width, lanes, direction, nodes, bridge, total } = road;
      const { paving, pedestrian, asphalt, paint, yellow } = bridge ? decks : streets;
      const half = width / 2;
      let junction = nodes.filter(p => roadAtVertex.has(`${p.x},${p.z}`)).map(p => p.s);
      if (junction.length === 0) junction = [-1000];
      for (let i = 1; i < nodes.length; i++) {
        const a = nodes[i - 1], b = nodes[i];
        if (kind === 4) {
          ribbon(pedestrian, a, b, -half, half, -.06, bridge);
          continue;
        }
        if (kind <= 2 || bridge) ribbon(paving, a, b, -half - 1.12, half + 1.12, -.13, bridge);
        ribbon(asphalt, a, b, -half, half, kind === 3 ? -.021 : 0, bridge);
        if (kind > 1 && !bridge) continue;
        const spacing = kind === 0 ? 10 : 7;
        for (let mark = 1; mark < lanes; mark++) {
          const offset = width * mark / lanes - half;
          const opposite = direction === 0 && mark === Math.floor(lanes / 2);
          const target = opposite ? yellow : paint;
          for (let p = Math.floor(a.s / spacing) * spacing; p + .01 < b.s; p += spacing) {
            const start = Math.max(a.s, p, 2), end = Math.min(b.s, p + (opposite ? spacing : 2.75), total - 2);
            if (end <= start || junction.some(j => Math.abs(j - (start + end) / 2) < 5)) continue;
            ribbon(target, slice(a, b, (start - a.s) / (b.s - a.s)), slice(a, b, (end - a.s) / (b.s - a.s)), offset - .06, offset + .06, .035, bridge);
          }
        }
        if (kind === 0 || bridge) {
          ribbon(paint, a, b, -half + .13, -half + .24, .032, bridge);
          ribbon(paint, a, b, half - .24, half - .13, .032, bridge);
        }
      }
    }
    const groundRoads = new T.Group();
    const materials = {
      pedestrian: mat({ color: '#9a8f7c' }), paving: mat({ color: '#9b9990', map: pavingMap }),
      asphalt: mat({ color: '#9fa3a5', map: asphaltMap, polygonOffset: true, polygonOffsetFactor: -.2 }),
      paint: mat({ color: '#d2d2c1' }), yellow: mat({ color: '#c5a064' }),
    };
    for (const type of Object.keys(materials)) {
      streets[type].add(groundRoads, materials[type]);
      decks[type].add(scene, materials[type]);
    }
    scene.add(groundRoads);
    return groundRoads;
  }

  function facadeTexture(type, renderer) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const colors = ['#b7a590', '#c7c3b4', '#83949a', '#a69583'];
    const kind = ['res', 'res', 'glass', 'office'][type];
    ctx.fillStyle = colors[type];
    ctx.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 8; row++) for (let column = 0; column < 8; column++) {
      const x = column * 64, y = row * 64, glass = kind === 'glass';
      ctx.fillStyle = glass ? '#384e5a' : row % 4 === 1 ? '#50636c' : '#5b747a';
      ctx.fillRect(x + (kind === 'res' ? 11 : 3), y + (kind === 'res' ? 13 : glass ? 6 : 9), kind === 'res' ? 43 : 58, kind === 'res' ? 34 : glass ? 52 : 46);
      ctx.fillStyle = '#e4dbc4';
      ctx.fillRect(x, y + 60, 64, type === 0 ? 2 : 4);
    }
    let randomState = 30271 + type;
    window.MTABuildingFinishes?.windows(ctx, kind, () => {
      randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0;
      return randomState / 4294967296;
    });
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return map;
  }

  function drawBuildings(scene, renderer) {
    const chunks = new Map();
    const rooftops = ['#9f6f54', '#c2bdb1', '#829095', '#a4917d'].map(color => new T.Color(color));
    const color = new T.Color();
    const materials = rooftops.map((_, type) => {
      const material = mat({ map: facadeTexture(type, renderer) });
      window.MTABuildingFinishes?.plaster(material);
      return material;
    });
    const roofs = mat({ vertexColors: true, roughness: .94 });
    for (const [height, , style, footprint] of [...data.buildings, ...data.municipal]) {
      const outline = points(footprint[0]);
      const reference = outline.slice(0, -1).reduce(([x, z], p) => [x + p[0], z + p[1]], [0, 0]);
      const [cx, cz] = reference.map(v => v / (outline.length - 1));
      const key = `${Math.floor(cx / 370)},${Math.floor(cz / 370)}`;
      if (!chunks.has(key)) chunks.set(key, { walls: Array.from({ length: 4 }, () => new MeshBatch()), roof: new MeshBatch() });
      const { walls, roof } = chunks.get(key);
      const base = ground(cx, cz);
      const y = base + height;
      color.copy(rooftops[style]).multiplyScalar(.92 + .12 * (Math.sin(reference[0] * .084) * .5 + .5));
      fillPolygon(roof, footprint, () => y, color);
      for (const ring of footprint) {
        const border = points(ring);
        let length = 0;
        for (let i = 1; i < border.length; i++) {
          const [a, b] = [border[i - 1], border[i]];
          const next = length + distance(a, b) / 25;
          const lower = Math.min(ground(...a), base) - 1.2, lowerB = Math.min(ground(...b), base) - 1.2;
          const va = [a[0], lower, a[1], length, 0], vb = [b[0], lowerB, b[1], next, 0];
          walls[style].quad(vb, va, [a[0], y, a[1], length, (y - lower) / 24], [b[0], y, b[1], next, (y - lowerB) / 24]);
          length = next;
        }
      }
    }
    const buildings = new T.Group();
    for (const { walls, roof } of chunks.values()) {
      roof.add(buildings, roofs);
      walls.forEach((group, type) => group.add(buildings, materials[type]));
    }
    for (const mesh of buildings.children) mesh.castShadow = true;
    scene.add(buildings);
    return buildings;
  }

  function decorateBridge(scene) {
    const road = roads.find(r => r.bridge === 2);
    const beams = new MeshBatch();
    const material = mat({ color: '#a9a5a0', metalness: .25 });
    const box = new T.BoxGeometry(1, 1, 1);
    const [start, end] = [road.nodes[0], road.nodes.at(-1)];
    const middle = d => {
      const i = road.nodes.findIndex(n => n.s >= d);
      const [a, b] = [road.nodes[Math.max(0, i - 1)], road.nodes[Math.max(0, i)]];
      return slice(a, b, a === b ? 0 : (d - a.s) / (b.s - a.s));
    };
    const place = (d, side, height) => {
      const p = middle(d);
      return new T.Vector3(p.x + p.nx * side, height, p.z + p.nz * side);
    };
    const beam = (a, b, w, depth = w) => {
      const length = a.distanceTo(b);
      if (length < .05) return;
      const mesh = new T.Mesh(box, material);
      mesh.position.addVectors(a, b).multiplyScalar(.5);
      mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      mesh.scale.set(w, length, depth);
      mesh.updateMatrix();
      const vertex = (x, y, z) => new T.Vector3(x, y, z).applyMatrix4(mesh.matrix).toArray();
      for (const face of [
        [[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5]],
        [[.5,-.5,.5],[-.5,-.5,.5],[-.5,.5,.5],[.5,.5,.5]],
        [[-.5,-.5,.5],[-.5,-.5,-.5],[-.5,.5,-.5],[-.5,.5,.5]],
        [[.5,-.5,-.5],[.5,-.5,.5],[.5,.5,.5],[.5,.5,-.5]],
        [[-.5,.5,-.5],[.5,.5,-.5],[.5,.5,.5],[-.5,.5,.5]],
        [[-.5,-.5,.5],[.5,-.5,.5],[.5,-.5,-.5],[-.5,-.5,-.5]],
      ]) beams.quad(...face.map(p => vertex(...p)));
    };
    const west = Math.min(222.5, road.total * .28), east = west + 339.47;
    const width = road.width / 2 + 1.6;
    for (const d of [west, east]) {
      const base = middle(d).y, l = -width, r = width;
      const top = base + 45;
      for (const side of [l, r]) {
        beam(place(d, side, -.7), place(d, side * .86, top), 2.1, 3.2);
        beam(place(d - 8, side, base - 3), place(d + 8, side, base - 3), 2, 1.9);
      }
      for (let y = base + 8; y < top; y += 9) {
        beam(place(d, l * .9, y), place(d, r * .9, y), .88, 1.5);
        beam(place(d, l * .9, y), place(d, r * .9, Math.min(y + 9, top)), .69);
        beam(place(d, r * .9, y), place(d, l * .9, Math.min(y + 9, top)), .69);
      }
    }
    const cable = s => {
      if (s < west) return mix(start.y + 1, middle(west).y + 45, s / west);
      if (s > east) return mix(middle(east).y + 45, end.y + 1, (s - east) / (road.total - east));
      const t = (s - west) / (east - west);
      return middle(s).y + 4.7 + 40.3 * (2 * t - 1) ** 2;
    };
    for (const side of [-width, width]) {
      for (let d = 0; d < road.total - .12; d += 10) {
        const next = Math.min(d + 10, road.total - .1);
        beam(place(d, side, cable(d)), place(next, side, cable(next)), .58);
        beam(place(d, side, middle(d).y + 1.15), place(next, side, middle(next).y + 1.15), .23);
        if (d > 11 && next < road.total - 1) beam(place(d, side, middle(d).y), place(d, side, cable(d)), .16);
        beam(place(d, side, middle(d).y - 3.1), place(next, side, middle(next).y - .35), .34);
      }
    }
    for (let d = 32; d < road.total - 30; d += 46) {
      if (d > west - 9 && d < east + 10) continue;
      for (const side of [-width * .7, width * .7]) beam(place(d, side, ground(middle(d).x, middle(d).z) - 1), place(d, side, middle(d).y - 1), .86);
    }
    beams.add(scene, material).castShadow = true;
    box.dispose();
  }

  function parkTrees(scene) {
    const treeMeshes = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), mat({ color: '#698361' }), 840);
    const tree = new T.Object3D();
    const shade = new T.Color();
    let count = 0;
    for (const [ring] of data.parks) {
      const outline = points(ring);
      const x = outline.map(p => p[0]), z = outline.map(p => p[1]);
      for (let i = Math.min(...x) + 6; i < Math.max(...x) - 4 && count < treeMeshes.count; i += 15) {
        for (let j = Math.min(...z) + 6; j < Math.max(...z) - 4 && count < treeMeshes.count; j += 15) {
          const px = i + 3.5 * Math.sin(j), pz = j + 3.5 * Math.sin(i);
          let inside = false;
          for (let k = 1; k < outline.length; k++) {
            const [a, b] = [outline[k - 1], outline[k]];
            if ((a[1] > pz) !== (b[1] > pz) && px < (b[0] - a[0]) * (pz - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
          }
          if (!inside || surface(px, pz, ground(px, pz), 3)) continue;
          const size = 2.1 + (Math.sin(i * j) + 1) * 1.2;
          tree.position.set(px, ground(px, pz) + size, pz);
          tree.scale.set(size, size * 1.5, size);
          tree.rotation.y = i;
          tree.updateMatrix();
          shade.setRGB(.65 + .22 * Math.sin(i), .77 + .16 * Math.cos(j), .65);
          treeMeshes.setMatrixAt(count, tree.matrix);
          treeMeshes.setColorAt(count++, shade);
        }
      }
    }
    treeMeshes.count = count;
    treeMeshes.castShadow = true;
    treeMeshes.receiveShadow = true;
    scene.add(treeMeshes);
  }

  function ocean(scene) {
    const plane = new T.PlaneGeometry(42000, 42000);
    plane.rotateX(-Math.PI / 2);
    const material = new T.ShaderMaterial({
      uniforms: { time: { value: 0 } },
      vertexShader: `varying vec2 water;
        void main() { water = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float time; varying vec2 water;
        void main() {
          float bands = sin(water.x*.005+water.y*.01)*.008 + sin(water.y*.018-water.x*.011)*.006;
          float waves = sin(water.y*.71+sin(water.x*.31)*1.4+time*.55)*sin(water.x*.19+water.y*.13-time*.25);
          float detail = 1.0-smoothstep(.4,2.5,length(fwidth(water)));
          float glint = .016*waves*detail;
          float farWater = smoothstep(4200.0, 16500.0, length(water));
          vec3 color = mix(vec3(.17,.36,.38)+vec3(bands+glint),vec3(.45,.59,.65),farWater);
          gl_FragColor=vec4(color,1.0);
        }`,
    });
    const mesh = new T.Mesh(plane, material);
    mesh.position.y = -.5;
    scene.add(mesh);
    return material.uniforms.time;
  }

  function make(scene, renderer) {
    const time = ocean(scene);
    const grass = coastAndTerrain(scene, renderer);
    const surfaces = drawRoads(scene, renderer);
    const buildings = drawBuildings(scene, renderer);
    decorateBridge(scene);
    parkTrees(scene);
    return { time, grass, surfaces, buildings };
  }

  return { ground, make, points, roads, surface };
})();
