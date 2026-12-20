/* Cartografia do piloto conectada ao motor do Manezinho TA. */
window.MTACentroIntegrado = (() => {
  'use strict';
  const sector = window.MTAV2Data;
  const data = window.MTAGeografiaPiloto;
  if (!sector || !data) return;

  const frame = sector.frame;
  // Jacobiana UTM 22S na origem usada por gerar_piloto_geografico.py.
  const eastLon = 98744.477, eastLat = 2195.700;
  const southLon = 1956.369, southLat = -110826.762;
  const originLon = -48.5505, originLat = -27.5895;
  const originX = frame.x0 + (originLon - frame.lon) * frame.kx;
  const originZ = frame.zc + (frame.lat - originLat) * frame.kz;
  const xx = eastLon / frame.kx, xz = -eastLat / frame.kz;
  const zx = southLon / frame.kx, zz = -southLat / frame.kz;
  const determinant = xx * zz - xz * zx;
  const [west, north, east, south] = data.bounds;

  function toGame(x, z) {
    return [originX + (zz * x - xz * z) / determinant, originZ + (-zx * x + xx * z) / determinant];
  }

  function survey(x, z) {
    const gx = x - originX, gz = z - originZ;
    const px = gx * xx + gz * xz, pz = gx * zx + gz * zz;
    if (px < west || px > east || pz < north || pz > south) return null;
    const [left, top, step, columns, , heights] = data.terrain;
    const u = (px - left) / step, v = (pz - top) / step;
    const i = Math.floor(u), j = Math.floor(v), at = j * columns + i;
    const dx = u - i, dz = v - j;
    const a = heights[at], b = heights[at + 1], c = heights[at + 1 + columns], d = heights[at + columns];
    return (dx > dz ? a + dx * (b - a) + dz * (c - b) : a + dz * (d - a) + dx * (c - d)) / 10;
  }

  function photoMaterial(material, makeTexture) {
    const source = window.MTAOrtofotos?.aerea;
    if (!source) return;
    const image = new Image();
    const photo = makeTexture(image, { repeat: false, aniso: 4 });
    const ready = { value: 0 };
    image.onload = () => { photo.needsUpdate = true; ready.value = 1; };
    image.src = source;
    const literal = value => Number(value).toFixed(8);
    material.onBeforeCompile = shader => {
      shader.uniforms.mtaAerialPhoto = { value: photo };
      shader.uniforms.mtaPhotoReady = ready;
      shader.vertexShader = 'varying vec3 vMtaTerra;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nvMtaTerra = position;');
      shader.fragmentShader = `varying vec3 vMtaTerra;
        uniform sampler2D mtaAerialPhoto;
        uniform float mtaPhotoReady;
      ` + shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        vec2 geo = vMtaTerra.xz - vec2(${literal(originX)}, ${literal(originZ)});
        vec2 metric = mat2(${literal(xx)}, ${literal(zx)}, ${literal(xz)}, ${literal(zz)}) * geo;
        vec2 boundsMin = vec2(${literal(west)}, ${literal(north)});
        vec2 boundsMax = vec2(${literal(east)}, ${literal(south)});
        vec2 uvPhoto = (metric - boundsMin) / (boundsMax - boundsMin);
        uvPhoto.y = 1.0 - uvPhoto.y;
        float margin = min(min(metric.x - boundsMin.x, boundsMax.x - metric.x), min(metric.y - boundsMin.y, boundsMax.y - metric.y));
        float blend = smoothstep(0.0, 45.0, margin) * smoothstep(0.05, 0.65, vMtaTerra.y) * mtaPhotoReady;
        if (blend > 0.0) {
          vec3 aerial = texture2D(mtaAerialPhoto, uvPhoto).rgb;
          diffuseColor.rgb = mix(diffuseColor.rgb, aerial * 1.18, blend * .93);
        }
      `);
    };
  }

  function mountBuildings({ scene, ground, colliders, edges, Texture, Material, Mesh, Geometry, Attribute, Vector2, triangulate }) {
    const chunks = new Map(), tileSize = 160;
    const roadTiles = new Map();
    const cell = 48;
    for (const edge of edges) {
      if (edge.a.x < sector.x0 || edge.b.x < sector.x0) continue;
      const margin = edge.w / 2 + 4;
      for (let x = Math.floor((Math.min(edge.a.x, edge.b.x) - margin) / cell); x <= Math.floor((Math.max(edge.a.x, edge.b.x) + margin) / cell); x++) {
        for (let z = Math.floor((Math.min(edge.a.z, edge.b.z) - margin) / cell); z <= Math.floor((Math.max(edge.a.z, edge.b.z) + margin) / cell); z++) {
          const key = `${x},${z}`;
          if (!roadTiles.has(key)) roadTiles.set(key, []);
          roadTiles.get(key).push(edge);
        }
      }
    }
    function onStreet(x, z) {
      for (const { a, dx, dz, len, w } of roadTiles.get(`${Math.floor(x / cell)},${Math.floor(z / cell)}`) || []) {
        const run = Math.min(len, Math.max(0, (x - a.x) * dx + (z - a.z) * dz));
        if (Math.hypot(x - a.x - run * dx, z - a.z - run * dz) < Math.min(8, w / 2 + .3)) return true;
      }
      return false;
    }

    for (const [height, , style, rings] of [...data.buildings, ...data.municipal]) {
      const paths = rings.map(flat => {
        const ring = [];
        for (let i = 0; i < flat.length - 2; i += 2) ring.push(toGame(flat[i], flat[i + 1]));
        return ring;
      });
      const outer = paths[0];
      const [x, z] = outer.reduce(([u, v], p) => [u + p[0] / outer.length, v + p[1] / outer.length], [0, 0]);
      if (x < sector.x0 + 42 || x > sector.x1 - 42 || z < sector.z0 + 42 || z > sector.z1 - 42 || onStreet(x, z)) continue;
      const tx = Math.floor(x / tileSize), tz = Math.floor(z / tileSize), key = `${tx},${tz}`;
      if (!chunks.has(key)) chunks.set(key, { x: (tx + .5) * tileSize, z: (tz + .5) * tileSize, buildings: [] });
      chunks.get(key).buildings.push({ x, z, height, style, paths });
    }

    const wall = ['#b5a789', '#d4cfc0', '#9ba8ab', '#b29e8d'].map((paint, style) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 512;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = paint;
      ctx.fillRect(0, 0, 512, 512);
      const residential = style < 2;
      for (let y = 0; y < 512; y += 64) for (let x = 0; x < 512; x += 64) {
        ctx.fillStyle = style === 2 ? '#344b58' : '#4f6369';
        ctx.fillRect(x + (residential ? 11 : 3), y + (residential ? 13 : 7), residential ? 43 : 58, residential ? 34 : 46);
        ctx.fillStyle = '#e3dac7';
        ctx.fillRect(x, y + 60, 64, style ? 4 : 2);
      }
      let seed = 20071 + style;
      window.MTABuildingFinishes?.windows(ctx, residential ? 'res' : style === 2 ? 'glass' : 'office', () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
      });
      const map = Texture(canvas);
      map.needsUpdate = true;
      const material = new Material({ map, roughness: .86, side: 2 });
      window.MTABuildingFinishes?.plaster(material);
      return material;
    });
    const roofs = [0x946f57, 0xb3a996, 0x899899, 0xa39586].map(value => new Material({ color: value, roughness: .92, side: 2 }));
    let published = 0;
    function renderTile(tile) {
      const sides = Array.from({ length: 4 }, () => ({ points: [], uv: [] }));
      const tops = Array.from({ length: 4 }, () => []);
      for (const { x, z, height, style, paths } of tile.buildings) {
        const base = ground(x, z), top = base + height;
        const rings = paths.map(path => path.map(([x, z]) => new Vector2(x, z)));
        const faces = triangulate(rings[0], rings.slice(1)), rim = rings.flat();
        for (const face of faces) for (const i of [face[0], face[2], face[1]]) tops[style].push(rim[i].x, top, rim[i].y);
        for (const path of paths) for (let i = 0; i < path.length; i++) {
          const [ax, az] = path[i], [bx, bz] = path[(i + 1) % path.length];
          const len = Math.hypot(bx - ax, bz - az);
          if (len < .16) continue;
          const a = Math.min(base, ground(ax, az)) - .65, b = Math.min(base, ground(bx, bz)) - .65;
          sides[style].points.push(bx,b,bz, ax,a,az, ax,top,az, bx,b,bz, ax,top,az, bx,top,bz);
          const u = len / 24;
          sides[style].uv.push(u,0, 0,0, 0,(top-a)/24, u,0, 0,(top-a)/24, u,(top-b)/24);
          if (!onStreet((ax + bx) / 2, (az + bz) / 2)) colliders.addBox((ax + bx) / 2, (az + bz) / 2,
            len / 2, .18, Math.atan2(bz - az, bx - ax), Math.min(a, b), top, 'bld');
        }
      }
      for (let type = 0; type < 4; type++) {
        for (const [points, uv, material] of [[sides[type].points, sides[type].uv, wall[type]], [tops[type], null, roofs[type]]]) {
          if (!points.length) continue;
          const geometry = new Geometry();
          geometry.setAttribute('position', new Attribute(new Float32Array(points), 3));
          if (uv) geometry.setAttribute('uv', new Attribute(new Float32Array(uv), 2));
          geometry.computeVertexNormals();
          const mesh = new Mesh(geometry, material);
          mesh.receiveShadow = true;
          scene.add(mesh);
        }
      }
      published += tile.buildings.length;
      tile.buildings = null;
    }

    return {
      get published() { return published; },
      update({ x, z }, budget = 1) {
        if (x < sector.x0 - 340) return;
        const queue = [];
        for (const tile of chunks.values()) {
          if (!tile.buildings) continue;
          const distance = Math.hypot(x - tile.x, z - tile.z);
          if (distance < 1200) queue.push({ tile, distance });
        }
        queue.sort((a, b) => a.distance - b.distance);
        for (const { tile } of queue.slice(0, budget)) renderTile(tile);
      },
    };
  }

  // Aproveita o fim do percurso georreferenciado, na pista em direção à Agronômica.
  const coordinates = data.legs[0][1];
  const path = [];
  for (let i = 0; i < coordinates.length; i += 2) path.push(toGame(coordinates[i], coordinates[i + 1]));
  const length = ([x, z], [ox, oz]) => Math.hypot(x - ox, z - oz);
  const fromEnd = [0];
  for (let i = path.length - 1; i > 0; i--) fromEnd.push(fromEnd.at(-1) + length(path[i], path[i - 1]));
  function pointBack(meters) {
    const index = fromEnd.findIndex(distance => distance >= meters);
    if (index <= 0) return path.at(-1);
    const end = path.at(-index), start = path.at(-index - 1);
    const portion = (meters - fromEnd[index - 1]) / (fromEnd[index] - fromEnd[index - 1]);
    return [end[0] + portion * (start[0] - end[0]), end[1] + portion * (start[1] - end[1])];
  }
  const race = Array.from({ length: 10 }, (_, index) => pointBack(810 - index * 90));
  const [lineX, lineZ] = pointBack(813), [aheadX, aheadZ] = pointBack(807);
  const yaw = Math.atan2(aheadX - lineX, aheadZ - lineZ);
  const sideX = -Math.cos(yaw), sideZ = Math.sin(yaw);
  const car = { key: 'cruze_ltz_2014', x: lineX + sideX * 1.7, z: lineZ + sideZ * 1.7, yaw, color: 0xededed, near: 180 };
  const start = { x: car.x + sideX * 2.05, z: car.z + sideZ * 2.05, yaw };

  return Object.freeze({ survey, photoMaterial, mountBuildings, race, car, start });
})();
