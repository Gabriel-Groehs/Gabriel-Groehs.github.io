/* Asfalto e concreto CC0 combinados com a sinalização do mapa. */
window.MTASurfaces = (() => {
  "use strict";

  const decoded = new Map();

  async function load(payload) {
    await Promise.all(Object.entries(payload || {}).map(([name, url]) => new Promise(resolve => {
      const image = new Image();
      image.onload = () => { decoded.set(name, image); resolve(); };
      image.onerror = resolve;
      image.src = url;
    })));
  }

  function paintRoad(context, width, height) {
    const source = decoded.get("asphalt-color");
    if (!source) return;
    const side = width / 3;
    const length = height / 4;
    context.save();
    context.globalAlpha = .61;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 3; x++) {
        context.drawImage(source, x * side, y * length, Math.ceil(side), Math.ceil(length));
      }
    }
    context.globalAlpha = .30;
    context.fillStyle = "#252834";
    context.fillRect(0, 0, width, height);
    context.restore();
  }

  function terrain(base) {
    const material = decoded.get("fairway-grass-color");
    if (!material) return base;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 512;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.drawImage(material, 0, 0, 512, 512);
    const image = context.getImageData(0, 0, 512, 512);
    const pixels = image.data;
    let total = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      total += pixels[i] * .2126 + pixels[i + 1] * .7152 + pixels[i + 2] * .0722;
    }
    const average = total / (pixels.length / 4);
    for (let i = 0; i < pixels.length; i += 4) {
      const luminance = pixels[i] * .2126 + pixels[i + 1] * .7152 + pixels[i + 2] * .0722;
      const shade = 217 + (luminance - average) * 1.16;
      pixels[i] = shade;
      pixels[i + 1] = shade;
      pixels[i + 2] = shade;
      pixels[i + 3] = 255;
    }
    context.putImageData(image, 0, 0);
    context.globalAlpha = .24;
    context.drawImage(base, 0, 0, 512, 512);
    return canvas;
  }

  function textures(makeTexture, aniso) {
    const detail = name => {
      const image = decoded.get(name);
      if (!image) return null;
      const texture = makeTexture(image, { srgb: false, aniso });
      texture.channel = 1;
      return texture;
    };
    const paving = decoded.get("paving-slabs-color");
    const walk = paving ? makeTexture(paving, { aniso }) : null;
    if (walk) walk.repeat.set(2, 2);
    return {
      walk,
      roadRelief: detail("asphalt-normal"),
      walkRelief: detail("paving-slabs-normal"),
    };
  }

  function addDetailUV(geometry, Attribute, tileSize) {
    const position = geometry.getAttribute("position");
    const coordinates = new Float32Array(position.count * 2);
    for (let index = 0; index < position.count; index++) {
      coordinates[2 * index] = position.getX(index) / tileSize;
      coordinates[2 * index + 1] = position.getZ(index) / tileSize;
    }
    geometry.setAttribute("uv1", new Attribute(coordinates, 2));
  }

  function clipAcross(points, limit, direction) {
    if (!points.length) return points;
    const clipped = [];
    let previous = points.at(-1);
    for (const point of points) {
      const inside = direction * (point[1] - limit) >= 0;
      const wasInside = direction * (previous[1] - limit) >= 0;
      if (inside !== wasInside) {
        const mix = (limit - previous[1]) / (point[1] - previous[1]);
        clipped.push([previous[0] + mix * (point[0] - previous[0]), limit]);
      }
      if (inside) clipped.push(point);
      previous = point;
    }
    return clipped;
  }

  function roadPoint(edge, along, across) {
    return [edge.a.x + edge.dx * along - edge.dz * across,
      edge.a.z + edge.dz * along + edge.dx * across];
  }

  function streetLayout(edges, junctionSize) {
    const cells = new Map(), cellSize = 40;
    const junctions = new Set(), medians = new Map();
    function visitBounds(points, margin, visit) {
      const xs = points.map(point => point[0]), zs = points.map(point => point[1]);
      const minX = Math.floor((Math.min(...xs) - margin) / cellSize);
      const minZ = Math.floor((Math.min(...zs) - margin) / cellSize);
      const maxX = Math.floor((Math.max(...xs) + margin) / cellSize);
      const maxZ = Math.floor((Math.max(...zs) + margin) / cellSize);
      for (let x = minX; x <= maxX; x++) for (let z = minZ; z <= maxZ; z++) visit(x + "," + z);
    }
    function index(footprint) {
      visitBounds(footprint.points, 0, cell => {
        if (!cells.has(cell)) cells.set(cell, []);
        cells.get(cell).push(footprint);
      });
    }
    function nearby(points, margin) {
      const found = new Set();
      visitBounds(points, margin, cell => {
        for (const footprint of cells.get(cell) ?? []) found.add(footprint);
      });
      return found;
    }
    const local = (edge, x, z) => {
      const dx = x - edge.a.x, dz = z - edge.a.z;
      return [dx * edge.dx + dz * edge.dz, dz * edge.dx - dx * edge.dz];
    };
    for (const edge of edges) {
      junctions.add(edge.a);
      junctions.add(edge.b);
      const half = edge.w / 2;
      const points = [roadPoint(edge, 0, -half), roadPoint(edge, 0, half),
        roadPoint(edge, edge.len, half), roadPoint(edge, edge.len, -half)];
      index({ edge, points, contains(x, z, margin) {
        const [along, across] = local(edge, x, z);
        return along >= -margin && along <= edge.len + margin && Math.abs(across) <= half + margin;
      } });
    }
    for (const junction of junctions) {
      if (junction.edges.length < 2) continue;
      const radius = junctionSize(junction) + .8;
      const points = Array.from({ length: 22 }, (_, i) => {
        const angle = i / 22 * 2 * Math.PI;
        return [junction.x + Math.cos(angle) * radius, junction.z + Math.sin(angle) * radius];
      });
      index({ junction, points, contains(x, z, margin) {
        return Math.hypot(x - junction.x, z - junction.z) <= radius + margin;
      } });
    }

    function sections(edge, left, right, start, end) {
      if (end - start <= .5) return [];
      const low = Math.min(left, right), high = Math.max(left, right), gap = .15;
      const corners = [roadPoint(edge, start, low), roadPoint(edge, start, high),
        roadPoint(edge, end, low), roadPoint(edge, end, high)];
      const blocked = [];
      for (const footprint of nearby(corners, gap)) {
        if (footprint.edge === edge) continue;
        const connected = footprint.junction === edge.a || footprint.junction === edge.b
          || (footprint.edge && [edge.a, edge.b].some(node => node === footprint.edge.a || node === footprint.edge.b));
        const sameDeck = footprint.edge ? !!footprint.edge.bridge === !!edge.bridge
          : footprint.junction.edges.some(road => !!road.bridge === !!edge.bridge);
        const projected = footprint.points.map(([x, z]) => local(edge, x, z));
        const overlap = clipAcross(clipAcross(projected, low + .04, 1), high - .04, -1);
        if (!overlap.length) continue;
        if (!connected && !sameDeck) {
          const bridge = edge.bridge ? edge : footprint.edge;
          if (!bridge) continue;
          const approach = bridge.w / 2 + 6;
          const joinsRoad = overlap.some(([along, across]) => {
            const position = local(bridge, ...roadPoint(edge, along, across))[0];
            return position <= approach || position >= bridge.len - approach;
          });
          if (!joinsRoad) continue;
        }
        const along = overlap.map(point => point[0]);
        const from = Math.max(start, Math.min(...along) - gap);
        const to = Math.min(end, Math.max(...along) + gap);
        if (to > from) blocked.push([from, to]);
      }
      blocked.sort((a, b) => a[0] - b[0]);
      const result = [];
      let cursor = start;
      for (const [from, to] of blocked) {
        if (from - cursor > .5) result.push([cursor, from]);
        cursor = Math.max(cursor, to);
      }
      if (end - cursor > .5) result.push([cursor, end]);
      return result;
    }

    function clear(x, z, margin, medianEdge) {
      if (medianEdge) {
        const [along] = local(medianEdge, x, z);
        if (!medians.get(medianEdge)?.some(([from, to]) => along - margin >= from && along + margin <= to)) return false;
      }
      for (const footprint of nearby([[x, z]], margin)) {
        if (medianEdge && footprint.edge === medianEdge) continue;
        if (footprint.contains(x, z, margin)) return false;
      }
      return true;
    }

    return { sections, clear, setMedian: (edge, ranges) => medians.set(edge, ranges) };
  }

  function addCrosswalks(edges, builder, groundAt, junctionSize, paint) {
    for (const edge of edges) {
      if (!edge.urban || !edge.walk || edge.calcadao || edge.median || edge.bridge || edge.len < 29) continue;
      const sides = [[edge.a,1],[edge.b,-1]];
      for (const [junction,direction] of sides) {
        if (junction.edges.filter(street => street.urban || street.walk).length < 3) continue;
        const inset = Math.max(6.8,junctionSize(junction)+2);
        if (inset > edge.len*.38) continue;
        const center = direction > 0 ? inset : edge.len-inset;
        const x = edge.a.x+edge.dx*center, z = edge.a.z+edge.dz*center;
        const half = edge.w*.5;
        (edge.crosswalks ??= {})[-direction] = { center,x,z,dx:edge.dx,dz:edge.dz,half };
        const point = (along,across) => {
          const px=x+edge.dx*along-edge.dz*across, pz=z+edge.dz*along+edge.dx*across;
          return [px,groundAt(px,pz)+.142,pz];
        };
        for (let across=-half+.31; across+.55<half-.18; across+=1.03) {
          builder.quad(point(-1.52,across),point(-1.52,across+.55),
            point(1.52,across+.55),point(1.52,across),paint,
            [[0,0],[0,1],[1,1],[1,0]],[0,1,0]);
        }
      }
    }
  }

  function crossingIsClear(pedestrian, crossing, vehicles) {
    if (pedestrian.activeCrosswalk === crossing) return true;
    for (const car of vehicles) {
      if (car.isBoat || car.isHeli || car.isJet || Math.abs(car.pos.y-pedestrian.pos.y)>2.5) continue;
      const x=car.pos.x-crossing.x, z=car.pos.z-crossing.z;
      const across=Math.abs(z*crossing.dx-x*crossing.dz);
      if (across>crossing.half+car.t.Wd*.5) continue;
      const along=x*crossing.dx+z*crossing.dz;
      if (Math.abs(along)>54) continue;
      const alignment=Math.abs(Math.sin(car.yaw)*crossing.dx+Math.cos(car.yaw)*crossing.dz);
      if (alignment<.62) continue;
      const clearance=car.t.L*.5+1.7;
      if (Math.abs(along)<clearance) return false;
      const speed=car.vx*crossing.dx+car.vz*crossing.dz;
      if (along*speed<0 && (Math.abs(along)-clearance)/Math.abs(speed)<2.65) return false;
    }
    pedestrian.activeCrosswalk=crossing;
    return true;
  }

  function crossingSpeedLimit(car, pedestrian, forwardX, forwardZ) {
    const crossing=pedestrian.activeCrosswalk;
    if(!crossing || pedestrian.state!=="walk" || Math.abs(car.pos.y-pedestrian.pos.y)>2.5) return Infinity;
    const alignment=Math.abs(forwardX*crossing.dx+forwardZ*crossing.dz);
    if(alignment<.79) return Infinity;
    const x=crossing.x-car.pos.x,z=crossing.z-car.pos.z;
    const along=x*forwardX+z*forwardZ, across=Math.abs(z*forwardX-x*forwardZ);
    if(along<0 || along>44 || across>crossing.half+1.45) return Infinity;
    const distance=Math.max(0,along-car.t.L*.5-2.25);
    return Math.sqrt(7.2*distance);
  }

  return Object.freeze({ load, paintRoad, terrain, textures, addDetailUV, streetLayout, addCrosswalks, crossingIsClear, crossingSpeedLimit });
})();
