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
  "use strict";
  const { D, T, Merger, lin, rnd, pick, scene } = V;
  const BUDGET = { baixa: 1200, media: 2600, alta: 4200 }[D.quality] ?? 2600;
  const CELL = 160;
  const RES = new Set(["vila", "costa", "mansao", "acor", "campeche", "hill", "praia", "sj-local", "sj-bairro", "estreito", "sj-main", "luxo"]);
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
  const PAL = {
    acor: [0xf1d36b, 0x8fb7d6, 0xf3b5a0, 0xa9cf9a, 0xf6f1e4, 0xe9a25b, 0xd6e3ee, 0xf0c3c8, 0x7fa7c9, 0xf2e2a8],
    casa: [0xf2e7d4, 0xe8d2b4, 0xf4dccb, 0xdedad2, 0xf6efe2, 0xcfd9c8, 0xe9c9a3, 0xd9cbbb, 0xf1f1ec, 0xc9d6df],
    roof: [0xb4553a, 0xa84a33, 0xc0663f, 0x9b4430],
    roofGray: [0x8e9094, 0x6f7276, 0xa1a29f],
    trim: 0xf8f6ef, shutter: [0x2e6b4a, 0x2a5a86, 0x7a3b2a, 0x3f7f86, 0x6b4a2a], door: [0x5a3a24, 0x704a2c, 0x2e5c46, 0x2d4f7c],
  };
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
    if (!chunks.has(k)) chunks.set(k, { M: Merger(), accents: D.quality === "baixa" ? null : Merger(), cx: (Math.floor(x / CELL) + .5) * CELL, cz: (Math.floor(z / CELL) + .5) * CELL, mesh: null, collisions: [], n: 0 });
    return chunks.get(k);
  }

  // casa em coordenadas locais (frente para +z), transformada para o mundo
  function house(M, accents, cx, cy, cz, ry, w, d, floors, style) {
    const c = Math.cos(ry), s = Math.sin(ry);
    const P = (x, y, z) => [cx + x * c + z * s, cy + y, cz - x * s + z * c];
    const box = (x, y, z, sx, sy, sz, col) => { const p = P(x, y, z); M.box(p[0], p[1], p[2], sx, sy, sz, col, ry); };
    const acor = style === "acor";
    const fh = acor ? 3.2 : 2.85;
    const H = floors * fh;
    const wall = C(pick(acor ? PAL.acor : PAL.casa));
    const trim = C(PAL.trim);
    // paredes sobre embasamento
    box(0, -.6 + (H + .6) / 2, 0, w, H + .6, d, wall);
    box(0, .18, d / 2 + .02, w + .04, .36, .05, C(acor ? 0x8c8a84 : 0xb9b2a6));
    if (acor) {
      for (const sx of [-1, 1]) box(sx * (w / 2 - .12), H / 2, d / 2 + .03, .26, H, .06, trim);   // cunhais
      box(0, H - .1, d / 2 + .06, w + .2, .26, .14, trim);                                         // cimalha
    }
    // janelas e porta na fachada
    const shutter = C(pick(PAL.shutter)), glass = C(0x2b3540), door = C(pick(PAL.door));
    const nWin = Math.max(1, Math.floor((w - 1.6) / (acor ? 2.1 : 2.6)));
    for (let f = 0; f < floors; f++) {
      const y = f * fh + (acor ? 1.75 : 1.55);
      for (let i = 0; i < nWin; i++) {
        const x = -w / 2 + (i + .5) * w / nWin;
        if (f === 0 && i === Math.floor(nWin / 2)) {
          box(x, (acor ? 1.25 : 1.1), d / 2 + .04, acor ? 1.1 : 1, acor ? 2.5 : 2.2, .06, door);
          box(x, (acor ? 2.62 : 2.32), d / 2 + .05, (acor ? 1.1 : 1) + .2, .14, .07, trim);
          continue;
        }
        const ww = acor ? .95 : 1.25, wh = acor ? 1.45 : 1.15;
        box(x, y, d / 2 + .035, ww, wh, .05, glass);
        box(x, y, d / 2 + .07, .042, wh, .026, trim);
        if (acor) box(x, y + wh * .16, d / 2 + .069, ww, .037, .025, trim);
        box(x, y + wh / 2 + .07, d / 2 + .05, ww + .22, .12, .08, trim);
        box(x, y - wh / 2 - .06, d / 2 + .06, ww + .26, .1, .12, trim);
        if (acor) for (const sx of [-1, 1]) box(x + sx * (ww / 2 + .22), y, d / 2 + .05, .42, wh, .04, shutter);
      }
      if (!acor && f === 0) { box(w / 2 - .5, 1.5, 0, .05, 1.1, 1.2, glass); box(-w / 2 + .5, 1.5, -d / 4, .05, 1.1, 1.2, glass); }
    }
    // telhado de duas águas (cumeeira paralela à rua) com beiral
    const roof = C(acor || Math.random() < .8 ? pick(PAL.roof) : pick(PAL.roofGray));
    const rh = acor ? 1.9 : 1.6, ov = acor ? .45 : .55, hw = w / 2 + ov * .5, hd = d / 2 + ov;
    const r0 = P(-hw, H, -hd), r1 = P(hw, H, -hd), r2 = P(hw, H + rh, 0), r3 = P(-hw, H + rh, 0);
    const r4 = P(-hw, H, hd), r5 = P(hw, H, hd);
    M.quad(r0, r3, r2, r1, roof); M.quad(r4, r5, r2, r3, roof);
    M.tri(P(-w / 2, H, -d / 2), P(-w / 2, H, d / 2), P(-w / 2, H + rh * .98, 0), wall);
    M.tri(P(w / 2, H, d / 2), P(w / 2, H, -d / 2), P(w / 2, H + rh * .98, 0), wall);
    if (acor) M.quad(P(-hw, H - .05, hd), P(hw, H - .05, hd), P(hw, H + .1, hd + .02), P(-hw, H + .1, hd + .02), trim);
    if (accents) {
      const gutter = C(acor ? 0x6f523d : 0x838477);
      const [gx, gy, gz] = P(w / 2 - .29, H * .52, d / 2 + .085);
      accents.box(gx, gy, gz, .079, H * .95, .079, gutter, ry);
      if (!acor) {
        const [px, py, pz] = P(-w / 2 + .48, .84, d / 2 + .088);
        accents.box(px, py, pz, .28, .43, .13, C(0x727976), ry);
      }
    }
    box(0, H + rh + .037, 0, hw * 2 + .04, .11, .17, roof);
    for (const side of [-1, 1]) box(0, H - .055, side * hd, hw * 2, .12, .14, C(acor ? 0x765341 : 0x726b60));
  }
  function apartment(M, accents, cx, cy, cz, ry, w, d, floors) {
    const c = Math.cos(ry), s = Math.sin(ry);
    const P = (x, y, z) => [cx + x * c + z * s, cy + y, cz - x * s + z * c];
    const box = (x, y, z, sx, sy, sz, col) => { const p = P(x, y, z); M.box(p[0], p[1], p[2], sx, sy, sz, col, ry); };
    const H = floors * 2.9, trim = C(0xdedbd2), recess = C(0x3d4146);
    const [wall, accent, rail] = [
      [0xded5c6, 0x9b604d, 0x363b3d],
      [0xe0ded2, 0x899797, 0x374444],
      [0xd3c7b5, 0x746957, 0x46403b],
    ][Math.floor(Math.abs(cx * 3 + cz * 5)) % 3].map(C);
    const glazing = [0x344955, 0x50646d, 0x76848a, 0x777768].map(C);
    box(0, -.6 + (H + .6) / 2, 0, w, H + .6, d, wall);
    box(0, .21, d / 2 + .04, w, .42, .08, recess);

    for (let f = 0; f < floors; f++) {
      const y = f * 2.9 + 1.57;
      box(0, f * 2.9 + .11, d / 2 + .047, w, .16, .10, trim);
      for (let i = 0; i < 3; i++) {
        const x = -w / 2 + (i + .5) * w / 3;
        const width = Math.min(1.63, w / 3 - .48);
        const balcony = f > 0 && i !== 1;
        const height = balcony ? 1.79 : 1.10;
        const glass = glazing[(i * 3 + f + Math.floor(Math.abs(cz))) % glazing.length];
        if (!f && i === 1) {
          box(x, 1.19, d / 2 + .031, width, 2.38, .06, recess);
          box(x, 1.16, d / 2 + .067, width * .75, 2.18, .02, glass);
          box(x, 2.43, d / 2 + .39, width + .45, .17, .80, accent);
          continue;
        }
        box(x, y, d / 2 + .023, width + .13, height + .12, .045, recess);
        box(x, y, d / 2 + .053, width, height, .021, glass);
        box(x + .16, y, d / 2 + .07, .043, height, .024, recess);
        box(x, y - height / 2 - .075, d / 2 + .075, width + .25, .1, .17, trim);
        if (balcony) {
          const depth = .88, base = y - .98;
          box(x, base, d / 2 + depth / 2, width + .43, .17, depth, trim);
          box(x, base + .93, d / 2 + depth - .025, width + .42, .055, .065, rail);
          for (const side of [-1, 1]) {
            box(x + side * (width / 2 + .17), base + .50, d / 2 + depth - .03, .047, .87, .055, rail);
            box(x + side * (width / 2 + .17), base + .93, d / 2 + depth / 2, .052, .055, depth, rail);
          }
          box(x, base + .43, d / 2 + depth - .04, width + .34, .65, .028, glazing[2]);
        }
      }
      if (accents && f > 0) {
        // Condensadora e venezianas em uma malha descartada a distância.
        const side = f % 2 ? 1 : -1;
        const az = f % 3 ? -d * .21 : d * .21;
        const [mx, my, mz] = P(side * (w / 2 + .13), y - .91, az);
        accents.box(mx, my, mz, .25, .36, .64, C(0xbfc4bd), ry);
        for (let l = -1; l <= 1; l++) {
          const [x, h, z] = P(side * (w / 2 + .262), y - .91 + l * .077, az);
          accents.box(x, h, z, .02, .037, .46, recess, ry);
        }
      }
      for (const side of [-1, 1]) {
        for (const z of [-d * .24, d * .26]) {
          box(side * (w / 2 + .026), y, z, .05, .92, 1.05, recess);
          box(side * (w / 2 + .059), y, z, .021, .81, .93, glazing[(f + (z > 0 ? 1 : 3)) % glazing.length]);
        }
      }
    }

    for (const side of [-1, 1]) {
      box(side * (w / 2 - .14), H / 2, d / 2 + .044, .28, H, .09, accent);
      box(side * (w / 2 - .2), H + .32, 0, .23, .62, d, trim);
    }
    box(0, H + .09, 0, w + .23, .23, d + .23, trim);
    for (const side of [-1, 1]) box(0, H + .31, side * (d / 2 - .16), w, .61, .23, trim);
    box(w / 4, H + .80, -d / 5, 1.47, 1.38, 1.42, accent);
    box(w / 4, H + 1.50, -d / 5, 1.56, .10, 1.54, recess);
  }
  function frontWall(M, cx, cy, cz, ry, w, setback, d) {
    const c = Math.cos(ry), s = Math.sin(ry);
    const P = (x, y, z) => [cx + x * c + z * s, cy + y, cz - x * s + z * c];
    const col = C(pick([0xe9e4da, 0xd8d2c6, 0xc8c3b8, 0xf2efe8])), gate = C(pick([0x2b2d31, 0x6e7378, 0x3b4c5e]));
    const z = d / 2 + setback - .1;
    const seg = (x0, x1, h, cc) => { const p = P((x0 + x1) / 2, h / 2, z); M.box(p[0], p[1], p[2], x1 - x0, h, .18, cc, ry); };
    seg(-w / 2 - .3, -1.4, 1.3, col); seg(1.4, w / 2 + .3, 1.3, col); seg(-1.4, 1.4, 1.5, gate);
  }

  function* processEdge(e) {
    if (!RES.has(e.st) || placed >= BUDGET) return;
    const nx = -e.dz, nz = e.dx;
    for (const side of [-1, 1]) {
      let s = rnd(3, 7);
      while (s < e.len - 5 && placed < BUDGET) {
        const ax = e.a.x + e.dx * s, azz = e.a.z + e.dz * s;
        const acor = e.st === "acor" || az(ax, azz);
        const tall = !acor && (e.st === "sj-main" || e.st === "estreito") && Math.random() < .35;
        const rows = acor || tall ? 1 : 2;
        let advance = 0;
        for (let row = 0; row < rows; row++) {
          if (row && Math.random() < .3) continue; // segunda fileira (lotes de fundo) nem sempre ocupada
          const w = acor ? rnd(6.5, 9.5) : tall ? rnd(11, 14) : rnd(7.5, 10.5);
          const d = acor ? rnd(7.5, 10) : tall ? rnd(10, 13) : rnd(7.5, 10);
          const setback = acor ? .2 : tall ? 2.2 : rnd(2.6, 4.2);
          const off = e.w / 2 + 2.3 + setback + d / 2 + (row ? rnd(12.5, 15) : 0);
          const cx = ax + nx * side * off, cz = azz + nz * side * off;
          const ry = Math.atan2(-side * nx, -side * nz);
          if (!row) advance = w + (acor ? rnd(.1, .6) : rnd(1.6, 3.4));
          if (Math.random() < (acor ? .04 : .12)) continue; // terreno vazio de vez em quando
          // terreno firme, pouco inclinado e fora d'água
          const c = Math.cos(ry), sn = Math.sin(ry);
          let gmin = 1e9, gmax = -1e9, wet = false;
          for (const [lx, lz] of [[0, 0], [-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) {
            const px = cx + lx * c + lz * sn, pz = cz - lx * sn + lz * c;
            let h; try { h = D.terrainAt(px, pz); } catch { h = 0; }
            if (h < .5) wet = true;
            const g = D.groundAt(px, pz, h + 30);
            gmin = Math.min(gmin, g); gmax = Math.max(gmax, g);
          }
          if (wet || gmax - gmin > 2.4) continue;
          const r = Math.hypot(w, d) / 2;
          if (!clearOfRoads(cx, cz, Math.max(w, d) / 2 * .9)) continue;
          if (occupied(cx, cz, r * .9)) continue;
          if (!clearOfBuildings(cx, cz, w / 2, d / 2, gmin)) continue;
          const ch = chunkFor(cx, cz);
          const floors = tall ? 3 + Math.floor(rnd(2)) : acor ? (Math.random() < .3 ? 2 : 1) : (Math.random() < .35 ? 2 : 1);
          if (tall) apartment(ch.M, ch.accents, cx, gmin, cz, ry, w, d, floors);
          else house(ch.M, ch.accents, cx, gmin, cz, ry, w, d, floors, acor ? "acor" : "casa");
          if (!acor && !row) frontWall(ch.M, cx, gmin, cz, ry, w, setback, d);
          const key = occKey(cx, cz); if (!occ.has(key)) occ.set(key, []); occ.get(key).push([cx, cz, r]);
          ch.collisions.push([cx, cz, w / 2, d / 2, -ry, gmin - 1, gmin + floors * 3.2 + 2]);
          ch.n++; placed++;
        }
        s += advance || 8;
        yield;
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
    if (ch.finish) ch.finish.visible = d < 215;
  }

  function publish(ch) {
    ch.mesh = new T.Mesh(ch.M.build(), material);
    ch.mesh.name = "casario";
    ch.mesh.receiveShadow = true;
    if (ch.accents?.count) {
      ch.finish = new T.Mesh(ch.accents.build(), material);
      ch.finish.name = "acabamentos do casario";
      ch.finish.receiveShadow = true;
    }
    setVisibility(ch);
    scene.add(ch.mesh);
    if (ch.finish) scene.add(ch.finish);
    for (const bounds of ch.collisions) D.col.addBox(...bounds, "casa");
    published += ch.n;
    ch.M = ch.accents = ch.collisions = null;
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
