/* Corrida da Ilha · pistas. Gera traçado, relevo, pontes, barreiras e cenário de cada pista.
 * Unidades em metros. Convenção: frente do carro = (sin h, cos h) no plano x,z; direita = (-cos h, sin h). */
window.CorridaUtil = (() => {
  "use strict";
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash2(i, j, s) {
    let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function vnoise(x, z, s) {
    const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
    const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
    const a = hash2(i, j, s), b = hash2(i + 1, j, s), c = hash2(i, j + 1, s), d = hash2(i + 1, j + 1, s);
    const top = a + (b - a) * u, bot = c + (d - c) * u;
    return top + (bot - top) * v;
  }
  function fbm(x, z, s, oct = 4) {
    let sum = 0, amp = .5, f = 1, n = 0;
    for (let k = 0; k < oct; k++) { sum += amp * vnoise(x * f, z * f, s + k * 17); n += amp; amp *= .5; f *= 2.03; }
    return sum / n;
  }
  const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
  return { clamp, lerp, smooth, rng, fbm, vnoise, angDiff };
})();

window.CorridaPistas = (() => {
  "use strict";
  const T = THREE;
  const { clamp, lerp, smooth, rng, fbm, angDiff } = window.CorridaUtil;
  const gauss = (x, z, cx, cz, r) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (2 * r * r));

  /* ---------- Definições ---------- */
  const PISTAS = {
    centro: {
      nome: "Circuito do Centro", sub: "Noite na Ilha · ruas fechadas, muros e a ponte ao fundo",
      clima: "noite", largura: 13, escape: 1.2, barreira: "muro", faixa: "cidade", seed: 11,
      cantos: [[-300, 0, 0, 40], [300, 0, 0, 40], [300, -150, 2, 34], [450, -150, 3, 36], [450, 180, 5, 46],
        [150, 180, 4, 34], [150, 330, 3, 36], [-120, 330, 2, 42], [-120, 200, 1, 34], [-300, 200, 0, 40]],
      zebras: true, mar: true,
      base(x, z) {
        let h = .2 + 1.6 * (fbm(x / 160, z / 160, 3) - .5);
        if (z > 470) h -= smooth(470, 560, z) * 9;
        h += 300 * gauss(x, z, 150, -760, 210) + 180 * gauss(x, z, -500, -650, 190);
        const r = Math.hypot(x - 75, z - 165);
        if (z < 470) h += smooth(900, 2200, r) * 260 * fbm(x / 500, z / 500, 9);
        return h;
      },
    },
    autodromo: {
      nome: "Autódromo da Ilha", sub: "Meio-dia · reta longa, grampo, S e zebras",
      clima: "dia", largura: 15, escape: 9, barreira: "pneus", faixa: "autodromo", seed: 23, escala: 1.3,
      cantos: [[-300, 0, 0, 30], [300, 0, 0, 45], [430, -60, 0, 55], [410, -180, 1, 40], [300, -200, 2, 22],
        [240, -130, 2, 18], [165, -160, 2, 22], [110, -250, 3, 40], [0, -275, 3, 45], [-90, -215, 2, 28],
        [-170, -255, 2, 24], [-270, -275, 1, 40], [-390, -225, 1, 45], [-445, -120, 0, 40], [-400, -20, 0, 35]],
      zebras: true, cascalho: true,
      base(x, z) {
        const r = Math.hypot(x, z + 175);
        return -.1 + 1.5 * (fbm(x / 120, z / 120, 5) - .5) + smooth(800, 2100, r) * 230 * fbm(x / 420, z / 420, 2);
      },
    },
    serra: {
      nome: "Serra do Morro da Cruz", sub: "Manhã de neblina · subida, grampos e viaduto sobre a reta",
      clima: "nevoa", largura: 11, escape: 1, barreira: "guardrail", faixa: "serra", seed: 37, suaveY: 44, relevoSegue: [5, 170],
      cantos: [[-200, 10, 9, 40], [250, 0, 12, 40], [420, -80, 22, 60], [430, -260, 38, 50], [300, -340, 52, 22],
        [180, -250, 60, 18], [270, -160, 68, 22], [150, -90, 76, 30], [0, -150, 84, 40], [-150, -170, 84, 40],
        [-260, -90, 70, 45], [-70, -60, 46, 40], [100, 60, 28, 40], [220, 180, 22, 45], [175, 235, 26, 0],
        [100, 300, 13, 40], [-150, 270, 7, 50], [-330, 150, 5, 50]],
      largada: .2,
      base(x, z) {
        const dome = 92 * gauss(x, z, 60, -160, 215);
        const rough = 26 * (fbm(x / 170, z / 170, 41) - .45);
        const r = Math.hypot(x - 50, z + 60);
        return 4 + dome + rough + smooth(700, 2000, r) * 420 * fbm(x / 520, z / 520, 7);
      },
    },
    praia: {
      nome: "Praia da Joaquina", sub: "Pôr do sol · beira-mar, dunas, costão e ponte na Lagoa",
      clima: "por", largura: 13, escape: 4, barreira: "mureta", faixa: "praia", seed: 53, suaveY: 30, relevoSegue: [6, 80],
      cantos: [[-200, 200, 2.4, 40], [300, 200, 2.4, 50], [480, 140, 4, 60], [525, 0, 12, 50], [430, -125, 26, 45],
        [250, -140, 20, 40], [120, -60, 9, 35], [-50, -100, 6, 40], [-270, -205, 6, 40], [-430, -120, 11, 50],
        [-480, 40, 19, 45], [-380, 175, 5, 45]],
      mar: true,
      base(x, z) {
        let h = 4 + 3 * (fbm(x / 90, z / 90, 61) - .5);
        // Mar ao sul: praia em rampa até abaixo d'água.
        h = lerp(h, -4, smooth(190, 300, z + 18 * Math.sin(x / 90)));
        // Dunas a oeste e costão a leste.
        const dunas = smooth(-180, -380, x) * (1 - smooth(150, 240, z));
        h += dunas * 26 * fbm(x / 70, z / 70, 3);
        h += 42 * gauss(x, z, 520, -60, 120) + 30 * gauss(x, z, 430, -170, 90);
        // Lagoa.
        const lago = Math.hypot((x + 165) / 1.25, z + 160);
        h = lerp(h, -5, 1 - smooth(95, 150, lago));
        const r = Math.hypot(x, z + 20);
        if (z < 150) h += smooth(800, 2000, r) * 380 * fbm(x / 500, z / 500, 13);
        return h;
      },
    },
  };

  const PALETAS = {
    noite: { topo: 0x111a44, horiz: 0x5a4890, chao: 0x2a2238, sol: [-.35, .6, -.7], solCor: 0xc4d0ff, solI: 1.8,
      hemi: [0xa8b4f4, 0x6a5c7a, 2.4], neblina: [0x40366a, 320, 2000], exp: 1.3, luzes: true, lua: true },
    dia: { topo: 0x2b74d6, horiz: 0xc7e4f6, chao: 0x6f8a52, sol: [.45, .85, .3], solCor: 0xfff4e0, solI: 2.6,
      hemi: [0xbfdcff, 0x6b7a4a, .9], neblina: [0xc7e4f6, 500, 3200], exp: 1.0 },
    nevoa: { topo: 0x6d93c4, horiz: 0xdfe6e8, chao: 0x5a6e4a, sol: [.6, .55, -.55], solCor: 0xffe7c4, solI: 2.0,
      hemi: [0xdfe8f2, 0x4e5a3c, .95], neblina: [0xd5dde0, 160, 1500], exp: 1.0 },
    por: { topo: 0x3a2d78, horiz: 0xffa05a, chao: 0x7a5a48, sol: [-.15, .3, .95], solCor: 0xffb070, solI: 2.4,
      hemi: [0xffc6a0, 0x5d4a52, .8], neblina: [0xf0a070, 420, 2600], exp: 1.0 },
  };

  /* ---------- Traçado ---------- */
  function poligono(def) {
    const e = def.escala || 1;
    const C = def.cantos.map(c => [c[0] * e, c[1] * e, c[2], (c[3] ?? 20) * Math.sqrt(e)]), n = C.length;
    const arcs = C.map((c, i) => {
      const p = C[(i - 1 + n) % n], q = C[(i + 1) % n];
      const ax = p[0] - c[0], az = p[1] - c[1], la = Math.hypot(ax, az);
      const bx = q[0] - c[0], bz = q[1] - c[1], lb = Math.hypot(bx, bz);
      const cut = Math.min(c[3] ?? 20, la * .45, lb * .45);
      return { A: [c[0] + ax / la * cut, c[1] + az / la * cut], B: [c[0] + bx / lb * cut, c[1] + bz / lb * cut], c, cut };
    });
    const pts = [];
    const push = (x, z, y) => pts.push(new T.Vector3(x, y, z));
    const edge = (i, from, to) => {
      const a = arcs[i], b = arcs[(i + 1) % n];
      const x0 = lerp(a.B[0], b.A[0], from), z0 = lerp(a.B[1], b.A[1], from);
      const x1 = lerp(a.B[0], b.A[0], to), z1 = lerp(a.B[1], b.A[1], to);
      const len = Math.hypot(x1 - x0, z1 - z0), k = Math.max(1, Math.ceil(len / 22));
      for (let j = 0; j < k; j++) {
        const t = j / k, f = lerp(from, to, t);
        push(lerp(x0, x1, t), lerp(z0, z1, t), lerp(a.c[2], b.c[2], f));
      }
    };
    const arc = i => {
      const a = arcs[i];
      if (a.cut < .5) { push(a.c[0], a.c[1], a.c[2]); return; }
      for (let j = 0; j <= 6; j++) {
        const t = j / 6, u = 1 - t;
        push(u * u * a.A[0] + 2 * u * t * a.c[0] + t * t * a.B[0], u * u * a.A[1] + 2 * u * t * a.c[1] + t * t * a.B[1], a.c[2]);
      }
    };
    const start = def.largada ?? .5;
    edge(0, start, 1);
    for (let i = 1; i < n; i++) { arc(i); edge(i, 0, 1); }
    arc(0);
    edge(0, 0, start);
    // Remove pontos coincidentes.
    return pts.filter((p, i) => p.distanceTo(pts[(i + 1) % pts.length]) > .5);
  }

  function construirTracado(def) {
    const curve = new T.CatmullRomCurve3(poligono(def), true, "centripetal", .5);
    const len = curve.getLength();
    const N = Math.round(len / 2);
    const raw = curve.getSpacedPoints(N);
    raw.pop();
    const px = new Float32Array(N), py = new Float32Array(N), pz = new Float32Array(N);
    raw.forEach((p, i) => { px[i] = p.x; py[i] = p.y; pz[i] = p.z; });
    // Suaviza o perfil vertical (curvas verticais limpas).
    const win = Math.max(2, Math.round((def.suaveY ?? 34) / 2 / 2));
    for (let pass = 0; pass < 3; pass++) {
      const src = py.slice();
      for (let i = 0; i < N; i++) {
        let s = 0;
        for (let k = -win; k <= win; k++) s += src[(i + k + N) % N];
        py[i] = s / (2 * win + 1);
      }
    }
    const tx = new Float32Array(N), tz = new Float32Array(N), rx = new Float32Array(N), rz = new Float32Array(N);
    const head = new Float32Array(N), dist = new Float32Array(N), curv = new Float32Array(N), slope = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const a = (i - 1 + N) % N, b = (i + 1) % N;
      const dx = px[b] - px[a], dz = pz[b] - pz[a], l = Math.hypot(dx, dz) || 1;
      tx[i] = dx / l; tz[i] = dz / l; rx[i] = -tz[i]; rz[i] = tx[i];
      head[i] = Math.atan2(tx[i], tz[i]);
      slope[i] = (py[b] - py[a]) / l;
    }
    let acc = 0;
    for (let i = 0; i < N; i++) { dist[i] = acc; const j = (i + 1) % N; acc += Math.hypot(px[j] - px[i], pz[j] - pz[i]); }
    const total = acc, ds = total / N;
    for (let i = 0; i < N; i++) {
      const a = (i - 2 + N) % N, b = (i + 2) % N;
      curv[i] = angDiff(head[b], head[a]) / (4 * ds);
    }
    const cs = curv.slice();
    for (let i = 0; i < N; i++) { let s = 0; for (let k = -3; k <= 3; k++) s += cs[(i + k + N) % N]; curv[i] = s / 7; }
    // Curvatura vertical (y''), suavizada: decide quando uma lombada lança o carro.
    const curvV = new Float32Array(N);
    for (let i = 0; i < N; i++) curvV[i] = (py[(i + 1) % N] - 2 * py[i] + py[(i - 1 + N) % N]) / (ds * ds);
    const cv = curvV.slice();
    for (let i = 0; i < N; i++) { let s = 0; for (let k = -4; k <= 4; k++) s += cv[(i + k + N) % N]; curvV[i] = s / 9; }
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < N; i++) { x0 = Math.min(x0, px[i]); x1 = Math.max(x1, px[i]); z0 = Math.min(z0, pz[i]); z1 = Math.max(z1, pz[i]); }
    return { N, total, ds, px, py, pz, tx, tz, rx, rz, head, dist, curv, curvV, slope, bbox: { x0, x1, z0, z1 } };
  }

  /* Grade espacial (CSR) de amostras para busca rápida da pista mais próxima. */
  function grade(trk, incluir) {
    const cs = 16, m = 120, b = trk.bbox;
    const gx0 = b.x0 - m, gz0 = b.z0 - m;
    const nx = Math.ceil((b.x1 + m - gx0) / cs) + 1, nz = Math.ceil((b.z1 + m - gz0) / cs) + 1;
    const cnt = new Int32Array(nx * nz + 1);
    const cell = new Int32Array(trk.N).fill(-1);
    for (let i = 0; i < trk.N; i++) {
      if (!incluir(i)) continue;
      const c = Math.floor((trk.px[i] - gx0) / cs) + Math.floor((trk.pz[i] - gz0) / cs) * nx;
      cell[i] = c; cnt[c + 1]++;
    }
    for (let c = 0; c < nx * nz; c++) cnt[c + 1] += cnt[c];
    const items = new Int32Array(cnt[nx * nz]), fill = cnt.slice();
    for (let i = 0; i < trk.N; i++) if (cell[i] >= 0) items[fill[cell[i]]++] = i;
    function perto(x, z, R, y) {
      const cx = Math.floor((x - gx0) / cs), cz = Math.floor((z - gz0) / cs), k = Math.ceil(R / cs);
      let best = y == null ? R * R : Infinity, bi = -1;
      for (let j = Math.max(0, cz - k); j <= Math.min(nz - 1, cz + k); j++) {
        for (let i = Math.max(0, cx - k); i <= Math.min(nx - 1, cx + k); i++) {
          const c = i + j * nx;
          for (let q = cnt[c]; q < cnt[c + 1]; q++) {
            const s = items[q], dx = trk.px[s] - x, dz = trk.pz[s] - z;
            let d = dx * dx + dz * dz;
            if (d > R * R) continue;
            if (y != null) d += ((trk.py[s] - y) * 4) ** 2;
            if (d < best) { best = d; bi = s; }
          }
        }
      }
      return bi < 0 ? null : { i: bi, d: Math.hypot(trk.px[bi] - x, trk.pz[bi] - z) };
    }
    return { perto };
  }

  /* Campo grosso (células de 20 m) com a distância até a estrada e a altura dela; no cruzamento vale a pista de baixo. */
  function campoEstrada(trk) {
    const cs = 20, m = 800, b = trk.bbox;
    const x0 = b.x0 - m, z0 = b.z0 - m;
    const nx = Math.ceil((b.x1 - b.x0 + 2 * m) / cs) + 1, nz = Math.ceil((b.z1 - b.z0 + 2 * m) / cs) + 1;
    const D = new Float32Array(nx * nz), Y = new Float32Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + i * cs, z = z0 + j * cs;
      let dmin = Infinity;
      for (let s = 0; s < trk.N; s += 2) { const dx = trk.px[s] - x, dz = trk.pz[s] - z, d = dx * dx + dz * dz; if (d < dmin) dmin = d; }
      dmin = Math.sqrt(dmin);
      const lim = (dmin + 15) ** 2;
      let y = Infinity;
      for (let s = 0; s < trk.N; s += 2) { const dx = trk.px[s] - x, dz = trk.pz[s] - z; if (dx * dx + dz * dz <= lim && trk.py[s] < y) y = trk.py[s]; }
      D[j * nx + i] = dmin; Y[j * nx + i] = y;
    }
    const amostra = A => (x, z) => {
      const fx = clamp((x - x0) / cs, 0, nx - 1.001), fz = clamp((z - z0) / cs, 0, nz - 1.001);
      const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * nx + i;
      return lerp(lerp(A[k], A[k + 1], u), lerp(A[k + nx], A[k + nx + 1], u), v);
    };
    return { d: amostra(D), y: amostra(Y) };
  }

  /* ---------- Texturas em canvas ---------- */
  function canvas(w, h, draw) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    return c;
  }
  function textura(c, { repeat = true, srgb = true, aniso = 8 } = {}) {
    const t = new T.CanvasTexture(c);
    if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = aniso;
    return t;
  }
  function ruido(ctx, w, h, base, amp, n, r, seed) {
    const R = rng(seed);
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      const v = Math.floor(R() * amp * 2 - amp);
      ctx.fillStyle = v > 0 ? `rgba(255,255,255,${v / 255})` : `rgba(0,0,0,${-v / 255})`;
      ctx.fillRect(R() * w, R() * h, r * (.5 + R()), r * (.5 + R()));
    }
  }
  function asfalto(estilo, aniso) {
    const c = canvas(256, 512, (g, w, h) => {
      ruido(g, w, h, estilo === "praia" ? "#4a4643" : "#3a3b3f", 26, 9000, 2, 7);
      // manchas de óleo / remendos
      const R = rng(9);
      for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(0,0,0,${.025 + R() * .04})`; g.beginPath(); g.ellipse(w * (.3 + R() * .4), h * R(), 4 + R() * 10, 12 + R() * 30, 0, 0, 7); g.fill(); }
      g.fillStyle = "#e9e6dc";
      const borda = (u0, u1) => g.fillRect(w * u0, 0, w * (u1 - u0), h);
      if (estilo === "autodromo") { borda(.012, .04); borda(.96, .988); }
      else { borda(.025, .045); borda(.955, .975); }
      if (estilo === "serra") { g.fillStyle = "#e7b92e"; borda(.484, .494); borda(.506, .516); }
      if (estilo === "praia" || estilo === "cidade") { g.fillStyle = "#e9e6dc"; g.fillRect(w * .494, 0, w * .012, h * .5); }
      if (estilo === "praia") {
        // Areia soprada nas bordas, contínua ao longo da pista.
        for (const [u0, u1] of [[0, .16], [1, .84]]) {
          const gr = g.createLinearGradient(w * u0, 0, w * u1, 0);
          gr.addColorStop(0, "rgba(214,186,140,.42)"); gr.addColorStop(1, "rgba(214,186,140,0)");
          g.fillStyle = gr; g.fillRect(Math.min(u0, u1) * w, 0, Math.abs(u1 - u0) * w, h);
        }
      }
    });
    return textura(c, { aniso });
  }
  function zebra() {
    return textura(canvas(64, 128, (g, w, h) => {
      g.fillStyle = "#d8262d"; g.fillRect(0, 0, w, h / 2); g.fillStyle = "#f4f1ea"; g.fillRect(0, h / 2, w, h / 2);
    }));
  }
  function xadrez() {
    return textura(canvas(128, 32, (g, w, h) => {
      for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? "#111" : "#f5f5f5"; g.fillRect(i * 8, j * 8, 8, 8); }
    }));
  }
  function textoPlaca(txt, fundo, cor) {
    return textura(canvas(512, 96, (g, w, h) => {
      g.fillStyle = fundo; g.fillRect(0, 0, w, h);
      g.fillStyle = cor; g.font = "bold 58px 'Barlow Condensed', 'Arial Narrow', sans-serif";
      g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, w / 2, h / 2 + 3);
    }), { repeat: false });
  }
  function fachada(estilo, seed) {
    const R = rng(seed);
    const cores = { bege: ["#b9ab95", "#8fa3b8"], vidro: ["#5b7087", "#89b4d4"], tijolo: ["#8c5a46", "#9db0c0"], branco: ["#d8d6cf", "#7f97ad"] }[estilo];
    const cor = canvas(256, 256, (g, w, h) => {
      ruido(g, w, h, cores[0], 14, 1500, 3, seed);
      for (let fy = 0; fy < 4; fy++) for (let fx = 0; fx < 4; fx++) {
        g.fillStyle = cores[1]; g.fillRect(fx * 64 + 10, fy * 64 + 14, 44, 36);
        g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(fx * 64 + 10, fy * 64 + 14, 44, 6);
      }
    });
    const luz = canvas(256, 256, (g, w, h) => {
      g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
      for (let fy = 0; fy < 4; fy++) for (let fx = 0; fx < 4; fx++) {
        if (R() < .42) continue;
        const k = R();
        g.fillStyle = k < .7 ? "#ffcf86" : k < .9 ? "#fff0d0" : "#9fd0ff";
        g.globalAlpha = .55 + R() * .45; g.fillRect(fx * 64 + 10, fy * 64 + 14, 44, 36);
      }
      g.globalAlpha = 1;
    });
    return { map: textura(cor), emissive: textura(luz) };
  }
  function normalAgua() {
    const S = 256;
    const c = canvas(S, S, (g) => {
      const img = g.createImageData(S, S), hgt = new Float32Array(S * S);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        let h = 0;
        for (let k = 1; k <= 5; k++) {
          const a = k * 1.7, fx = Math.round(Math.cos(a) * (k + 1)), fy = Math.round(Math.sin(a) * (k + 2));
          h += Math.sin(2 * Math.PI * (fx * x + fy * y) / S + k) / k;
        }
        hgt[y * S + x] = h;
      }
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const hx = hgt[y * S + (x + 1) % S] - hgt[y * S + (x - 1 + S) % S];
        const hy = hgt[((y + 1) % S) * S + x] - hgt[((y - 1 + S) % S) * S + x];
        const nx = -hx * 1.2, ny = -hy * 1.2, l = Math.hypot(nx, ny, 1), o = (y * S + x) * 4;
        img.data[o] = (nx / l * .5 + .5) * 255; img.data[o + 1] = (ny / l * .5 + .5) * 255; img.data[o + 2] = (1 / l * .5 + .5) * 255; img.data[o + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    });
    return textura(c, { srgb: false });
  }
  function detalheChao() {
    return textura(canvas(256, 256, (g, w, h) => ruido(g, w, h, "#d6d6d6", 40, 6000, 3, 21)), { srgb: true });
  }
  function torcida() {
    const R = rng(77);
    const cs = ["#ff4f7b", "#ffd166", "#1fb7b3", "#f2f2f2", "#d0202a", "#3a6ee8", "#ff8a3d", "#2b2b2b", "#7cd97c"];
    return textura(canvas(256, 64, (g, w, h) => {
      g.fillStyle = "#3a3540"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 700; i++) { g.fillStyle = cs[Math.floor(R() * cs.length)]; g.beginPath(); g.arc(R() * w, R() * h, 2 + R() * 2, 0, 7); g.fill(); }
    }));
  }
  function pneus() {
    return textura(canvas(128, 64, (g, w, h) => {
      g.fillStyle = "#1b1b1e"; g.fillRect(0, 0, w, h);
      const cs = ["#e8e8e8", "#d8262d", "#1d1d22", "#1d1d22"];
      for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) {
        g.fillStyle = cs[(i + row) % cs.length]; g.beginPath(); g.arc(i * 22 + 11 + (row % 2) * 6, row * 21 + 11, 10, 0, 7); g.fill();
        g.fillStyle = "#0a0a0c"; g.beginPath(); g.arc(i * 22 + 11 + (row % 2) * 6, row * 21 + 11, 4, 0, 7); g.fill();
      }
    }));
  }

  /* ---------- Malhas ---------- */
  function geom(pos, uv, idx, cols) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    if (uv) g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    if (cols) g.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  /* Extruda um perfil (pares [lateral, altura]) ao longo das amostras i0..i1 (com volta). */
  function extrudar(trk, i0, i1, perfil, { lado = 1, offset = 0, texLen = 10, dy = 0, uScale = 1 } = {}) {
    const pos = [], uv = [], idx = [];
    const K = perfil.length;
    const cnt = i1 - i0 === trk.N ? trk.N + 1 : ((i1 - i0 + trk.N) % trk.N) + 1;
    let ulen = [0];
    for (let k = 1; k < K; k++) ulen.push(ulen[k - 1] + Math.hypot(perfil[k][0] - perfil[k - 1][0], perfil[k][1] - perfil[k - 1][1]));
    let vAcc = 0;
    for (let n = 0; n < cnt; n++) {
      const i = (i0 + n) % trk.N;
      if (n > 0) { const j = (i - 1 + trk.N) % trk.N; vAcc += Math.hypot(trk.px[i] - trk.px[j], trk.pz[i] - trk.pz[j]); }
      for (let k = 0; k < K; k++) {
        const l = lado * (offset + perfil[k][0]);
        pos.push(trk.px[i] + trk.rx[i] * l, trk.py[i] + dy + perfil[k][1], trk.pz[i] + trk.rz[i] * l);
        uv.push(ulen[k] * uScale, vAcc / texLen);
      }
    }
    for (let n = 0; n < cnt - 1; n++) for (let k = 0; k < K - 1; k++) {
      const a = n * K + k, b = a + 1, c = a + K, d = c + 1;
      if (lado > 0) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
    }
    return geom(pos, uv, idx);
  }
  function corridas(N, flag) {
    // Retorna trechos contínuos [i0,i1] onde flag(i) é verdadeiro (considera a volta).
    const out = [];
    let start = -1;
    for (let k = 0; k < N; k++) if (!flag(k)) { start = k; break; }
    if (start < 0) return [[0, N]];
    let run = -1;
    for (let n = 1; n <= N; n++) {
      const i = (start + n) % N;
      if (flag(i)) { if (run < 0) run = i; }
      else if (run >= 0) { out.push([run, (i - 1 + N) % N]); run = -1; }
    }
    return out;
  }

  /* ---------- Construção completa ---------- */
  function construir(id, ctx) {
    const def = PISTAS[id];
    const pal = PALETAS[def.clima];
    const trk = construirTracado(def);
    Object.assign(trk, { id, def, pal, W: def.largura, escape: def.escape });
    const N = trk.N, W = def.largura, half = W / 2;
    const R = rng(def.seed);
    const grupo = new T.Group();
    const aniso = ctx.aniso;
    // Relevo que acompanha a estrada (encostas da serra, dunas da praia); água continua água.
    const natural = def.base;
    let base = natural;
    if (def.relevoSegue) {
      const campo = campoEstrada(trk);
      const [a0, a1] = def.relevoSegue;
      base = (x, z) => {
        const n = natural(x, z);
        if (n < 0) return n;
        return lerp(campo.y(x, z) - .4, n, smooth(a0, a1, campo.d(x, z)));
      };
    }
    trk.base = base;

    // Pontes: cruzamentos sobre a própria pista e trechos muito acima do relevo natural.
    const ponte = new Uint8Array(N);
    const todos = grade(trk, () => true);
    for (let i = 0; i < N; i++) {
      const b = base(trk.px[i], trk.pz[i]);
      if (b < trk.py[i] - 5 || (b < 0 && trk.py[i] > 1)) ponte[i] = 1;
    }
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j += 1) {
        const dij = Math.min(Math.abs(i - j), N - Math.abs(i - j));
        if (dij < 40) continue;
        const dx = trk.px[i] - trk.px[j], dz = trk.pz[i] - trk.pz[j];
        if (dx * dx + dz * dz < (W + 10) ** 2 && trk.py[i] > trk.py[j] + 4) { ponte[i] = 1; break; }
      }
    }
    // Remove trechos de ponte curtos demais e alarga as pontas.
    for (const [a, b] of corridas(N, i => ponte[i])) {
      const len = ((b - a + N) % N) + 1;
      if (len < 8) for (let n = 0; n < len; n++) ponte[(a + n) % N] = 0;
    }
    const p2 = ponte.slice();
    for (let i = 0; i < N; i++) if (p2[i]) for (let k = -4; k <= 4; k++) ponte[(i + k + N) % N] = 1;
    trk.ponte = ponte;

    const chaoGrade = grade(trk, i => !ponte[i]);
    const inner = half + def.escape + 1.5, blend = id === "centro" ? 12 : id === "autodromo" ? 30 : 34;
    function altura(x, z) {
      const b = base(x, z);
      const q = chaoGrade.perto(x, z, inner + blend);
      if (!q) return b;
      const flat = trk.py[q.i] - .3;
      return lerp(flat, b, smooth(inner, inner + blend, q.d));
    }
    trk.altura = altura;
    trk.perto = (x, z, R) => todos.perto(x, z, R);

    // Superfície por amostra: zebras e caixas de brita nas curvas.
    const zebraLado = new Int8Array(N);
    const brita = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      const k = Math.abs(trk.curv[i]);
      if (def.zebras && k > 1 / 140) zebraLado[i] = trk.curv[i] > 0 ? -1 : 1; // lado de dentro
      if (def.cascalho && k > 1 / 75) brita[i] = 1;
    }
    trk.brita = brita;

    // Asfalto.
    const texLen = trk.total / Math.round(trk.total / 16);
    const asf = asfalto(def.faixa, aniso);
    const pista = new T.Mesh(extrudar(trk, 0, 0 + N, [[-half, 0], [half, 0]], { texLen, uScale: 1 / W }),
      new T.MeshStandardMaterial({ map: asf, roughness: .86, metalness: 0, color: 0xffffff }));
    // extrudar com cnt=N+1 fecha a volta: i0=0,i1=N → mesma amostra 0 ao fim.
    pista.receiveShadow = true;
    grupo.add(pista);

    // Acostamento / escape.
    const corEscape = { cidade: 0x77736d, autodromo: 0x4f8a3a, serra: 0x6a6a64, praia: 0xd9c08a }[def.faixa];
    const detalhe = detalheChao();
    for (const lado of [-1, 1]) {
      const g = extrudar(trk, 0, N, [[0, 0], [def.escape + .6, 0]], { lado, offset: half, dy: -.03, texLen: 8, uScale: .25 });
      const cols = [];
      for (let n = 0; n <= N; n++) {
        const i = n % N;
        const c = new T.Color(brita[i] ? 0xd8c49a : corEscape);
        if (ponte[i]) c.set(0x8a8a86);
        cols.push(c.r, c.g, c.b, c.r, c.g, c.b);
      }
      g.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
      const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: detalhe, vertexColors: true, roughness: 1 }));
      m.receiveShadow = true;
      grupo.add(m);
    }

    // Zebras.
    if (def.zebras) {
      const zt = zebra();
      const zm = new T.MeshStandardMaterial({ map: zt, roughness: .7 });
      for (const lado of [-1, 1]) {
        for (const [a, b] of corridas(N, i => zebraLado[i] === lado || (def.faixa === "autodromo" && zebraLado[i] !== 0))) {
          const g = extrudar(trk, a, b, [[-.35, .02], [.9, .06], [1.3, .02]], { lado, offset: half, texLen: 2 });
          grupo.add(new T.Mesh(g, zm));
        }
      }
    }

    // Barreiras.
    const off = half + def.escape + .6;
    trk.limite = half + def.escape + .45;
    const matBarreira = {
      muro: new T.MeshStandardMaterial({ color: 0xcfcac0, roughness: .9, map: detalhe, side: T.DoubleSide }),
      pneus: new T.MeshStandardMaterial({ map: pneus(), roughness: .95, side: T.DoubleSide }),
      guardrail: new T.MeshStandardMaterial({ color: 0xc8ccd2, roughness: .35, metalness: .75, side: T.DoubleSide }),
      mureta: new T.MeshStandardMaterial({ color: 0xf2efe6, roughness: .85, side: T.DoubleSide }),
    };
    const perfis = {
      muro: [[0, -.3], [0, 1.15], [.35, 1.15], [.35, -.3]],
      pneus: [[0, -.2], [0, .95], [.9, .95], [.9, -.2]],
      guardrail: [[0, .42], [.05, .6], [0, .78]],
      mureta: [[0, -.2], [0, .62], [.3, .62], [.3, -.2]],
    };
    const ponteMat = new T.MeshStandardMaterial({ color: 0xbdb8ae, roughness: .9, map: detalhe, side: T.DoubleSide });
    for (const lado of [-1, 1]) {
      for (const [a, b] of corridas(N, i => !ponte[i])) {
        const tipo = def.barreira;
        grupo.add(new T.Mesh(extrudar(trk, a, b, perfis[tipo], { lado, offset: off, texLen: tipo === "pneus" ? 2.6 : 6, uScale: tipo === "pneus" ? .9 : .5 }), matBarreira[tipo]));
      }
      for (const [a, b] of corridas(N, i => ponte[i])) {
        grupo.add(new T.Mesh(extrudar(trk, a, b, [[0, -.2], [0, 1.05], [.4, 1.05], [.4, -1.6], [-.2, -1.6]], { lado, offset: off, texLen: 6 }), ponteMat));
      }
    }
    // Postes do guardrail.
    if (def.barreira === "guardrail") {
      const postes = [];
      for (let i = 0; i < N; i += 2) if (!ponte[i]) for (const lado of [-1, 1]) postes.push([trk.px[i] + trk.rx[i] * lado * (off + .12), trk.py[i], trk.pz[i] + trk.rz[i] * lado * (off + .12)]);
      const inst = new T.InstancedMesh(new T.BoxGeometry(.12, .85, .12), new T.MeshStandardMaterial({ color: 0x8a8f96, metalness: .6, roughness: .5 }), postes.length);
      const m4 = new T.Matrix4();
      postes.forEach((p, k) => inst.setMatrixAt(k, m4.makeTranslation(p[0], p[1] + .4, p[2])));
      grupo.add(inst);
    }

    // Tabuleiro e pilares das pontes.
    const pilares = [];
    for (const [a, b] of corridas(N, i => ponte[i])) {
      grupo.add(new T.Mesh(extrudar(trk, a, b, [[-off - .4, -.05], [-off - .4, -1.6], [off + .4, -1.6], [off + .4, -.05]], { texLen: 8 }), ponteMat));
      const cnt = ((b - a + N) % N) + 1;
      for (let n = 4; n < cnt - 2; n += 8) {
        const i = (a + n) % N;
        for (const l of [-W * .28, W * .28]) {
          const x = trk.px[i] + trk.rx[i] * l, z = trk.pz[i] + trk.rz[i] * l;
          // Não planta pilar em cima da pista de baixo.
          const baixo = chaoGrade.perto(x, z, half + def.escape + 2.5);
          if (baixo && trk.py[baixo.i] < trk.py[i] - 3) continue;
          const chao = Math.min(altura(x, z), base(x, z));
          pilares.push([x, chao - 3, z, trk.py[i] - 1.5]);
        }
      }
    }
    if (pilares.length) {
      const inst = new T.InstancedMesh(new T.CylinderGeometry(.75, .9, 1, 10), ponteMat, pilares.length);
      const m4 = new T.Matrix4();
      pilares.forEach(([x, y0, z, y1], k) => {
        const h = Math.max(1, y1 - y0);
        inst.setMatrixAt(k, m4.compose(new T.Vector3(x, y0 + h / 2, z), new T.Quaternion(), new T.Vector3(1, h, 1)));
      });
      inst.castShadow = true;
      grupo.add(inst);
    }

    // Linha de chegada, grid e pórtico.
    const lc = new T.Mesh(extrudar(trk, N - 1, 1, [[-half, .015], [half, .015]], { texLen: 4, uScale: 1 / W }), new T.MeshStandardMaterial({ map: xadrez(), roughness: .8 }));
    grupo.add(lc);
    const gridMat = new T.MeshBasicMaterial({ color: 0xf2f0e8 });
    for (let k = 0; k < 8; k++) {
      const d = 10 + k * 8, i = (N - Math.round(d / trk.ds)) % N, l = (k % 2 ? 1 : -1) * W * .24;
      const m = new T.Mesh(new T.PlaneGeometry(2.6, .25).rotateX(-Math.PI / 2), gridMat);
      m.rotation.y = trk.head[i];
      m.position.set(trk.px[i] + trk.rx[i] * l + trk.tx[i] * 2.6, trk.py[i] + .02, trk.pz[i] + trk.rz[i] * l + trk.tz[i] * 2.6);
      grupo.add(m);
    }
    const portico = construirPortico(trk, off);
    grupo.add(portico.grupo);
    trk.semaforo = portico.luzes;

    // Relevo.
    const chao = construirRelevo(trk, altura, ctx);
    grupo.add(chao);

    // Mar / água.
    let agua = null;
    if (def.mar || id === "praia") {
      const nm = normalAgua();
      nm.repeat.set(220, 220);
      const mat = new T.MeshStandardMaterial({ color: id === "centro" ? 0x0e2a44 : 0x1d6f8f, roughness: .12, metalness: .2, normalMap: nm, normalScale: new T.Vector2(.45, .45), envMapIntensity: 1.2 });
      agua = new T.Mesh(new T.PlaneGeometry(9000, 9000), mat);
      agua.rotation.x = -Math.PI / 2;
      agua.position.y = id === "centro" ? -.6 : 0;
      agua.receiveShadow = true;
      grupo.add(agua);
      trk.agua = agua;
    }

    // Cenário específico.
    const cen = { centro: cenarioCentro, autodromo: cenarioAutodromo, serra: cenarioSerra, praia: cenarioPraia }[id];
    const extra = cen(trk, altura, R, ctx, off);
    grupo.add(extra.grupo);
    trk.animar = extra.animar || (() => {});

    // Placas de patrocínio na barreira.
    if (def.barreira !== "guardrail") {
      const textos = [["MANEZINHO TA", "#140d22", "#ffd166"], ["ILHA DA MAGIA", "#ff4f7b", "#fff3dc"], ["TAINHA FRITA", "#1fb7b3", "#140d22"],
        ["RENDA DE BILRO", "#fff3dc", "#d0202a"], ["PONTE HERCÍLIO LUZ", "#241634", "#ff8a3d"], ["OSTRA DO RIBEIRÃO", "#ffd166", "#140d22"]];
      const mats = textos.map(([t, f, c]) => new T.MeshBasicMaterial({ map: textoPlaca(t, f, c), fog: true }));
      const altura0 = def.barreira === "mureta" ? .62 : def.barreira === "pneus" ? .95 : 1.15;
      for (let i = 20, k = 0; i < N; i += 38, k++) {
        if (ponte[i]) continue;
        const lado = k % 2 ? 1 : -1;
        const m = new T.Mesh(new T.PlaneGeometry(6, 1.1), mats[k % mats.length]);
        m.position.set(trk.px[i] + trk.rx[i] * lado * (off - .03), trk.py[i] + altura0 + .55, trk.pz[i] + trk.rz[i] * lado * (off - .03));
        m.rotation.y = Math.atan2(-trk.rx[i] * lado, -trk.rz[i] * lado);
        grupo.add(m);
      }
    }

    trk.grupo = grupo;
    trk.minimapa = minimapa(trk);
    return trk;
  }

  function construirPortico(trk, off) {
    const g = new T.Group();
    const i = 0, mat = new T.MeshStandardMaterial({ color: 0x2b2733, roughness: .5, metalness: .6 });
    const alt = 7.2;
    for (const l of [-off - .6, off + .6]) {
      const p = new T.Mesh(new T.BoxGeometry(.5, alt, .5), mat);
      p.position.set(trk.px[i] + trk.rx[i] * l, trk.py[i] + alt / 2, trk.pz[i] + trk.rz[i] * l);
      p.castShadow = true;
      g.add(p);
    }
    const viga = new T.Mesh(new T.BoxGeometry(2 * off + 1.7, 1.1, .7), mat);
    viga.position.set(trk.px[i], trk.py[i] + alt, trk.pz[i]);
    viga.rotation.y = trk.head[i];
    g.add(viga);
    const placa = new T.Mesh(new T.PlaneGeometry(9, 1.05), new T.MeshBasicMaterial({ map: textoPlaca("CORRIDA DA ILHA", "#140d22", "#ffd166") }));
    placa.position.set(trk.px[i] - trk.tx[i] * .37, trk.py[i] + alt + .02, trk.pz[i] - trk.tz[i] * .37);
    placa.rotation.y = trk.head[i] + Math.PI;
    g.add(placa);
    const luzes = [];
    for (let k = 0; k < 5; k++) {
      const m = new T.Mesh(new T.SphereGeometry(.28, 14, 10), new T.MeshStandardMaterial({ color: 0x220808, emissive: 0xff1a1a, emissiveIntensity: 0 }));
      const l = (k - 2) * 1.1;
      m.position.set(trk.px[i] + trk.rx[i] * l - trk.tx[i] * .4, trk.py[i] + alt - 1.0, trk.pz[i] + trk.rz[i] * l - trk.tz[i] * .4);
      g.add(m);
      luzes.push(m);
    }
    return { grupo: g, luzes };
  }

  function corChao(trk, x, z, h, inc) {
    const id = trk.id;
    const c = new T.Color();
    const v = fbmCor(x, z);
    if (id === "centro") {
      if (h < -.2) c.setRGB(.36, .33, .27); else c.setRGB(.24 + v * .05, .25 + v * .06, .24 + v * .04);
      if (h > 12) c.setRGB(.1 + v * .06, .2 + v * .08, .1);
    } else if (id === "autodromo") {
      c.setRGB(.22 + v * .08, .42 + v * .1, .16 + v * .04);
      if (h > 25) c.lerp(new T.Color(.25, .32, .18), .6);
    } else if (id === "serra") {
      c.setRGB(.17 + v * .06, .33 + v * .1, .14 + v * .03);
      if (inc > .55) c.lerp(new T.Color(.45, .43, .4), clamp((inc - .55) * 2.5, 0, 1));
    } else {
      // praia
      const areia = new T.Color(.86, .74, .52), molhada = new T.Color(.58, .48, .34), verde = new T.Color(.3, .42, .2);
      c.copy(areia);
      if (h < 1.1) c.lerp(molhada, smooth(1.1, -.2, h));
      const vege = (1 - smooth(-260, -150, x)) * 0 + smooth(-150, -60, x) * (1 - smooth(150, 200, z));
      c.lerp(verde, clamp(vege * (.45 + v * .4) * smooth(2, 5, h), 0, .85));
      if (inc > .6) c.lerp(new T.Color(.42, .4, .36), clamp((inc - .6) * 2.5, 0, 1));
      if (x > 360 && h > 8) c.lerp(new T.Color(.25, .38, .18), .7);
    }
    return c;
  }
  const fbmCor = (x, z) => fbm(x / 60, z / 60, 101, 3);

  function construirRelevo(trk, altura, ctx) {
    const b = trk.bbox, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
    const S = Math.max(b.x1 - b.x0, b.z1 - b.z0) / 2 + 260, FAR = 2800, q = .8;
    const K = ctx.qualidade === "baixa" ? 200 : 300;
    const map = u => { const a = Math.abs(u); return Math.sign(u) * (a <= q ? S * a / q : S + ((a - q) / (1 - q)) ** 2 * FAR); };
    const pos = new Float32Array((K + 1) * (K + 1) * 3), uv = new Float32Array((K + 1) * (K + 1) * 2), col = new Float32Array((K + 1) * (K + 1) * 3);
    const hs = new Float32Array((K + 1) * (K + 1));
    for (let j = 0; j <= K; j++) for (let i = 0; i <= K; i++) {
      const x = cx + map(i / K * 2 - 1), z = cz + map(j / K * 2 - 1), k = j * (K + 1) + i;
      const h = altura(x, z);
      hs[k] = h;
      pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z;
      uv[k * 2] = x / 24; uv[k * 2 + 1] = z / 24;
    }
    for (let j = 0; j <= K; j++) for (let i = 0; i <= K; i++) {
      const k = j * (K + 1) + i;
      const i1 = Math.min(K, i + 1), i0 = Math.max(0, i - 1), j1 = Math.min(K, j + 1), j0 = Math.max(0, j - 1);
      const dx = pos[(j * (K + 1) + i1) * 3] - pos[(j * (K + 1) + i0) * 3] || 1;
      const dz = pos[(j1 * (K + 1) + i) * 3 + 2] - pos[(j0 * (K + 1) + i) * 3 + 2] || 1;
      const gx = (hs[j * (K + 1) + i1] - hs[j * (K + 1) + i0]) / dx, gz = (hs[j1 * (K + 1) + i] - hs[j0 * (K + 1) + i]) / dz;
      const c = corChao(trk, pos[k * 3], pos[k * 3 + 2], hs[k], Math.hypot(gx, gz));
      col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
    }
    const idx = new Uint32Array(K * K * 6);
    let o = 0;
    for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) {
      const a = j * (K + 1) + i, b2 = a + 1, c = a + K + 1, d = c + 1;
      idx[o++] = a; idx[o++] = c; idx[o++] = b2; idx[o++] = b2; idx[o++] = c; idx[o++] = d;
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(pos, 3));
    g.setAttribute("uv", new T.BufferAttribute(uv, 2));
    g.setAttribute("color", new T.BufferAttribute(col, 3));
    g.setIndex(new T.BufferAttribute(idx, 1));
    g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, map: detalheChao(), roughness: .97 }));
    m.receiveShadow = true;
    return m;
  }

  /* ---------- Vegetação e objetos ---------- */
  function instanciar(geo, mat, lista, { sombra = false } = {}) {
    const inst = new T.InstancedMesh(geo, mat, lista.length);
    const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
    lista.forEach((it, k) => {
      e.set(it.rx || 0, it.ry || 0, it.rz || 0);
      q.setFromEuler(e);
      m4.compose(new T.Vector3(it.x, it.y, it.z), q, new T.Vector3(it.sx ?? it.s ?? 1, it.sy ?? it.s ?? 1, it.sz ?? it.s ?? 1));
      inst.setMatrixAt(k, m4);
      if (it.cor != null) inst.setColorAt(k, new T.Color(it.cor));
    });
    inst.castShadow = sombra;
    inst.receiveShadow = false;
    return inst;
  }
  function espalhar(trk, altura, R, n, { area = 1, dMin = 10, dMax = 1e9, hMin = .8, hMax = 1e9, filtro } = {}) {
    const b = trk.bbox, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
    const sx = (b.x1 - b.x0) / 2 + 300 * area, sz = (b.z1 - b.z0) / 2 + 300 * area;
    const out = [];
    for (let t = 0; t < n * 12 && out.length < n; t++) {
      const x = cx + (R() * 2 - 1) * sx, z = cz + (R() * 2 - 1) * sz;
      const q = trk.perto(x, z, Math.min(dMax, 200));
      const d = q ? q.d : 999;
      if (d < trk.W / 2 + trk.escape + dMin || d > dMax) continue;
      const y = altura(x, z);
      if (y < hMin || y > hMax) continue;
      if (filtro && !filtro(x, z, y)) continue;
      out.push({ x, y, z });
    }
    return out;
  }
  function arvores(trk, altura, R, n, opts) {
    const g = new T.Group();
    const pts = espalhar(trk, altura, R, n, opts);
    const tronco = new T.MeshStandardMaterial({ color: 0x5a4030, roughness: 1 });
    const folha = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .95, flatShading: true });
    const tipo = opts.tipo || "copa";
    const L1 = [], L2 = [];
    for (const p of pts) {
      const s = .75 + R() * .7;
      const verde = new T.Color().setHSL(.25 + R() * .1, .45 + R() * .2, .22 + R() * .1);
      L1.push({ ...p, y: p.y - .3, s, ry: R() * 6 });
      if (tipo === "araucaria") L2.push({ ...p, y: p.y + 19.5 * s, s, sy: s * .55, ry: R() * 6, cor: verde.getHex() });
      else if (tipo === "pinheiro") L2.push({ ...p, y: p.y + 6.5 * s, s, ry: R() * 6, cor: verde.getHex() });
      else L2.push({ ...p, y: p.y + 5 * s, s: s * (1 + R() * .3), ry: R() * 6, cor: verde.getHex() });
    }
    const troncoGeo = tipo === "araucaria" ? new T.CylinderGeometry(.25, .45, 26, 6).translate(0, 7, 0) : new T.CylinderGeometry(.25, .4, 6, 6).translate(0, 3, 0);
    const copaGeo = tipo === "araucaria" ? new T.CylinderGeometry(6, 2.5, 3, 9) : tipo === "pinheiro" ? new T.ConeGeometry(2.8, 9, 8) : new T.IcosahedronGeometry(3.2, 1);
    g.add(instanciar(troncoGeo, tronco, L1));
    g.add(instanciar(copaGeo, folha, L2, { sombra: false }));
    return g;
  }
  function palmeiras(trk, altura, R, pts) {
    const g = new T.Group();
    const geoT = new T.CylinderGeometry(.18, .3, 9, 6).translate(0, 4.5, 0);
    const folhaGeo = (() => {
      const gs = [];
      for (let k = 0; k < 7; k++) {
        const f = new T.PlaneGeometry(1.1, 5.2, 1, 4).translate(0, 2.6, 0);
        const p = f.attributes.position;
        for (let v = 0; v < p.count; v++) { const y = p.getY(v); p.setZ(v, -y * y * .09); }
        f.rotateX(-1.05); f.rotateY(k / 7 * Math.PI * 2);
        gs.push(f);
      }
      return THREE.mergeGeometries(gs).translate(0, 9, 0);
    })();
    const L = pts.map(p => ({ ...p, y: p.y - .2, s: .8 + R() * .5, rx: (R() - .5) * .25, rz: (R() - .5) * .25, ry: R() * 6 }));
    g.add(instanciar(geoT, new T.MeshStandardMaterial({ color: 0x8a6d4e, roughness: 1 }), L));
    g.add(instanciar(folhaGeo, new T.MeshStandardMaterial({ color: 0x3f7a2e, roughness: .9, side: T.DoubleSide }), L));
    return g;
  }
  function pedras(trk, altura, R, n, opts) {
    const pts = espalhar(trk, altura, R, n, opts);
    return instanciar(new T.DodecahedronGeometry(1.6, 0), new T.MeshStandardMaterial({ color: 0x8b8880, roughness: 1, flatShading: true }),
      pts.map(p => ({ ...p, y: p.y + .3, s: .6 + R() * 1.8, sy: .4 + R() * .8, ry: R() * 6 })));
  }

  /* ---------- Cenários ---------- */
  function cenarioCentro(trk, altura, R, ctx, off) {
    const g = new T.Group();
    // Prédios em lotes ao redor da pista.
    const estilos = ["bege", "vidro", "tijolo", "branco"];
    const fach = estilos.map((e, k) => fachada(e, 31 + k));
    const listas = estilos.map(() => ({ pos: [], uv: [], idx: [] }));
    const b = trk.bbox;
    for (let x = b.x0 - 320; x <= b.x1 + 320; x += 30) {
      for (let z = b.z0 - 320; z <= b.z1 + 200; z += 30) {
        if (R() < .12) continue;
        const w = 14 + R() * 12, d = 14 + R() * 12;
        const bx = x + (R() - .5) * 6, bz = z + (R() - .5) * 6;
        const q = trk.perto(bx, bz, 60);
        if (q && q.d < trk.W / 2 + trk.escape + Math.hypot(w, d) / 2 + 4) continue;
        if (bz > 450) continue;
        const centro = Math.hypot(bx - 75, bz - 165);
        const hmax = 18 + 80 * (1 - smooth(150, 620, centro));
        const h = 9 + R() * hmax;
        const y0 = altura(bx, bz) - 1;
        const L = listas[Math.floor(R() * 4)];
        caixa(L, bx, y0, bz, w, h, d, R() * .25);
      }
    }
    listas.forEach((L, k) => {
      if (!L.pos.length) return;
      const geo = geom(L.pos, L.uv, L.idx);
      const mat = new T.MeshStandardMaterial({ map: fach[k].map, emissiveMap: fach[k].emissive, emissive: 0xffffff, emissiveIntensity: 1.25, roughness: .8 });
      g.add(new T.Mesh(geo, mat));
    });
    // Postes de luz com lâmpadas acesas.
    const postes = [], lamps = [];
    for (let i = 0; i < trk.N; i += 16) {
      const lado = (i / 16) % 2 ? 1 : -1, l = lado * (off + 1.2);
      const x = trk.px[i] + trk.rx[i] * l, z = trk.pz[i] + trk.rz[i] * l, y = trk.py[i];
      postes.push({ x, y, z, ry: trk.head[i] });
      lamps.push({ x: x - trk.rx[i] * lado * 2.2, y: y + 8.1, z: z - trk.rz[i] * lado * 2.2 });
    }
    g.add(instanciar(new T.CylinderGeometry(.12, .16, 8.4, 6).translate(0, 4.2, 0), new T.MeshStandardMaterial({ color: 0x3a3a44, metalness: .5, roughness: .5 }), postes));
    g.add(instanciar(new T.BoxGeometry(1.4, .25, .6), new T.MeshStandardMaterial({ color: 0x222222, emissive: 0xffd9a0, emissiveIntensity: 2.2 }), lamps));
    const poca = textura(canvas(128, 128, (c2, w, h) => {
      const gr = c2.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      gr.addColorStop(0, "rgba(255,214,150,.7)"); gr.addColorStop(.5, "rgba(255,200,130,.28)"); gr.addColorStop(1, "rgba(255,190,120,0)");
      c2.fillStyle = gr; c2.fillRect(0, 0, w, h);
    }), { repeat: false });
    const pocas = [];
    for (let i = 0; i < trk.N; i += 16) {
      const lado = (i / 16) % 2 ? 1 : -1, l = lado * (off - 1.6);
      pocas.push({ x: trk.px[i] + trk.rx[i] * l, y: trk.py[i] + .04, z: trk.pz[i] + trk.rz[i] * l, s: 1 });
    }
    const pm = instanciar(new T.PlaneGeometry(18, 18).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: poca, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }), pocas);
    pm.renderOrder = 2;
    g.add(pm);
    // Árvores de calçada.
    g.add(arvores(trk, altura, R, 160, { dMin: 3, dMax: 9, tipo: "copa" }));
    // Ponte Hercílio Luz ao fundo, sobre a baía.
    g.add(ponteHercilio(-200, 760));
    // Morro da Cruz com antenas piscando.
    const antenas = [];
    for (let k = 0; k < 4; k++) {
      const x = 150 + (k - 1.5) * 40, z = -760 + (k % 2) * 30, y = altura(x, z);
      const a = new T.Mesh(new T.CylinderGeometry(.4, 1.2, 60, 4).translate(0, 30, 0), new T.MeshStandardMaterial({ color: 0x777777 }));
      a.position.set(x, y, z);
      g.add(a);
      const luz = new T.Mesh(new T.SphereGeometry(1.4, 8, 6), new T.MeshBasicMaterial({ color: 0xff2020 }));
      luz.position.set(x, y + 61, z);
      g.add(luz);
      antenas.push(luz);
    }
    let t = 0;
    return { grupo: g, animar(dt) { t += dt; antenas.forEach((a, k) => { a.visible = Math.sin(t * 3 + k) > -.2; }); } };
  }
  function caixa(L, x, y, z, w, h, d, rot) {
    const c = Math.cos(rot), s = Math.sin(rot);
    const P = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    const cantos = [P(-w / 2, -d / 2), P(w / 2, -d / 2), P(w / 2, d / 2), P(-w / 2, d / 2)];
    const andar = 3.4, col = 4.2;
    for (let k = 0; k < 4; k++) {
      const a = cantos[k], b = cantos[(k + 1) % 4], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const o = L.pos.length / 3;
      L.pos.push(a[0], y, a[1], b[0], y, b[1], b[0], y + h, b[1], a[0], y + h, a[1]);
      const u = len / col / 4, v = h / andar / 4;
      L.uv.push(0, 0, u, 0, u, v, 0, v);
      L.idx.push(o, o + 2, o + 1, o, o + 3, o + 2);
    }
    const o = L.pos.length / 3;
    for (const p of cantos) L.pos.push(p[0], y + h, p[1]);
    L.uv.push(.02, .02, .03, .02, .03, .03, .02, .03);
    L.idx.push(o, o + 2, o + 1, o, o + 3, o + 2);
  }
  function ponteHercilio(x0, z) {
    const g = new T.Group();
    const aco = new T.MeshStandardMaterial({ color: 0xd9d4c8, roughness: .6, metalness: .4 });
    const span = 820, deck = 32, alto = 110;
    const tabuleiro = new T.Mesh(new T.BoxGeometry(span, 2.4, 14), aco);
    tabuleiro.position.set(x0, deck, z);
    g.add(tabuleiro);
    const torres = [x0 - 170, x0 + 170];
    for (const tx of torres) for (const dz of [-6, 6]) {
      const t = new T.Mesh(new T.BoxGeometry(2.2, alto, 2.2), aco);
      t.position.set(tx, alto / 2 - 4, z + dz);
      g.add(t);
    }
    const luzes = [];
    for (const dz of [-6, 6]) {
      const pts = [];
      const ancoras = [x0 - span / 2, torres[0], torres[1], x0 + span / 2];
      for (let k = 0; k <= 60; k++) {
        const x = lerp(ancoras[0], ancoras[3], k / 60);
        let y;
        if (x < torres[0]) y = lerp(deck + 2, alto - 4, ((x - ancoras[0]) / (torres[0] - ancoras[0])) ** 1.6);
        else if (x > torres[1]) y = lerp(alto - 4, deck + 2, ((x - torres[1]) / (ancoras[3] - torres[1])) ** .62);
        else { const u = (x - torres[0]) / (torres[1] - torres[0]); y = alto - 4 - (1 - (2 * u - 1) ** 2) * (alto - deck - 12); }
        pts.push(new T.Vector3(x, y, z + dz));
      }
      const curva = new T.CatmullRomCurve3(pts);
      g.add(new T.Mesh(new T.TubeGeometry(curva, 120, .9, 6), aco));
      for (let k = 0; k <= 40; k++) luzes.push(curva.getPoint(k / 40));
    }
    const lm = new T.InstancedMesh(new T.SphereGeometry(.9, 6, 4), new T.MeshBasicMaterial({ color: 0xffe2a8 }), luzes.length);
    luzes.forEach((p, k) => lm.setMatrixAt(k, new T.Matrix4().makeTranslation(p.x, p.y + 1, p.z)));
    g.add(lm);
    return g;
  }

  function cenarioAutodromo(trk, altura, R, ctx, off) {
    const g = new T.Group();
    // Arquibancadas na reta principal (lado direito) e no grampo.
    const tex = torcida();
    const matT = new T.MeshStandardMaterial({ map: tex, roughness: .9 });
    const matC = new T.MeshStandardMaterial({ color: 0xe9e4da, roughness: .8 });
    const arquibancada = (i, comp, lado) => {
      const grp = new T.Group();
      const deg = 8;
      for (let k = 0; k < deg; k++) {
        const s = new T.Mesh(new T.BoxGeometry(comp, .8 + k * .8, 1.6), k % 2 ? matT : matT);
        s.position.set(0, (.8 + k * .8) / 2, k * 1.6);
        s.castShadow = false;
        grp.add(s);
      }
      const teto = new T.Mesh(new T.BoxGeometry(comp + 2, .4, deg * 1.6 + 3), matC);
      teto.position.set(0, deg * .8 + 5.5, deg * .8 - 1);
      teto.rotation.x = -.08;
      grp.add(teto);
      for (let x = -comp / 2; x <= comp / 2; x += comp / 6) {
        const c = new T.Mesh(new T.BoxGeometry(.4, deg * .8 + 5.5, .4), matC);
        c.position.set(x, (deg * .8 + 5.5) / 2, deg * 1.6);
        grp.add(c);
      }
      const l = lado * (off + 4);
      grp.position.set(trk.px[i] + trk.rx[i] * l, trk.py[i] - .2, trk.pz[i] + trk.rz[i] * l);
      grp.rotation.y = trk.head[i] + (lado > 0 ? -Math.PI / 2 : Math.PI / 2);
      return grp;
    };
    const N = trk.N;
    g.add(arquibancada(Math.round(N * .02), 140, -1));
    g.add(arquibancada(N - Math.round(90 / trk.ds), 110, -1));
    // Boxes do outro lado.
    const iBox = N - Math.round(30 / trk.ds);
    const box = new T.Mesh(new T.BoxGeometry(160, 9, 14), new T.MeshStandardMaterial({ color: 0xf3efe6, roughness: .7 }));
    const lb = off + 9;
    box.position.set(trk.px[iBox] + trk.rx[iBox] * lb, trk.py[iBox] + 4.5, trk.pz[iBox] + trk.rz[iBox] * lb);
    box.rotation.y = trk.head[iBox] + Math.PI / 2;
    g.add(box);
    const faixa = new T.Mesh(new T.PlaneGeometry(160, 2.2), new T.MeshBasicMaterial({ map: textoPlaca("BOXES · AUTÓDROMO DA ILHA", "#140d22", "#ffd166") }));
    faixa.position.copy(box.position).add(new T.Vector3(-trk.rx[iBox] * 7.05, 2.5, -trk.rz[iBox] * 7.05));
    faixa.rotation.y = trk.head[iBox] + Math.PI / 2;
    g.add(faixa);
    g.add(arvores(trk, altura, R, 380, { dMin: 16, tipo: "copa" }));
    g.add(arvores(trk, altura, R, 160, { dMin: 20, tipo: "pinheiro" }));
    // Torre de controle.
    const torre = new T.Mesh(new T.CylinderGeometry(3, 3.5, 22, 12), matC);
    const it = Math.round(N * .06), lt = -(off + 30);
    torre.position.set(trk.px[it] + trk.rx[it] * lt, trk.py[it] + 11, trk.pz[it] + trk.rz[it] * lt);
    g.add(torre);
    const cab = new T.Mesh(new T.CylinderGeometry(5.5, 4.5, 4.5, 12), new T.MeshStandardMaterial({ color: 0x5c86b0, roughness: .15, metalness: .5 }));
    cab.position.copy(torre.position).add(new T.Vector3(0, 13, 0));
    g.add(cab);
    return { grupo: g };
  }

  function cenarioSerra(trk, altura, R) {
    const g = new T.Group();
    g.add(arvores(trk, altura, R, 900, { dMin: 4, tipo: "araucaria", area: 1.4 }));
    g.add(arvores(trk, altura, R, 900, { dMin: 4, tipo: "pinheiro", area: 1.4 }));
    g.add(arvores(trk, altura, R, 500, { dMin: 4, tipo: "copa", area: 1.2 }));
    g.add(pedras(trk, altura, R, 160, { dMin: 2, dMax: 40 }));
    // Mirante com placa no topo.
    let melhor = 0;
    for (let i = 0; i < trk.N; i++) if (trk.py[i] > trk.py[melhor]) melhor = i;
    const placa = new T.Mesh(new T.PlaneGeometry(8, 1.5), new T.MeshBasicMaterial({ map: textoPlaca("MIRANTE · MORRO DA CRUZ", "#2f5d34", "#f4f1e6"), side: T.DoubleSide }));
    const l = trk.W / 2 + trk.escape + 3;
    placa.position.set(trk.px[melhor] + trk.rx[melhor] * l, trk.py[melhor] + 3, trk.pz[melhor] + trk.rz[melhor] * l);
    placa.rotation.y = trk.head[melhor] + Math.PI / 2;
    g.add(placa);
    return { grupo: g };
  }

  function cenarioPraia(trk, altura, R, ctx, off) {
    const g = new T.Group();
    const praiaFiltro = (x, z, y) => z > 120 && y > .9 && y < 4.5;
    g.add(palmeiras(trk, altura, R, espalhar(trk, altura, R, 120, { dMin: 3, dMax: 60, filtro: (x, z, y) => y > 1 && (z > 100 || x < -150) })));
    // Guarda-sóis coloridos na areia.
    const sombrinhas = espalhar(trk, altura, R, 90, { dMin: 6, dMax: 70, filtro: praiaFiltro });
    const cores = [0xff4f7b, 0xffd166, 0x1fb7b3, 0xff8a3d, 0xffffff, 0x3a6ee8];
    g.add(instanciar(new T.ConeGeometry(1.6, .7, 10).translate(0, 2.4, 0), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .8 }),
      sombrinhas.map(p => ({ ...p, cor: cores[Math.floor(R() * cores.length)], rz: (R() - .5) * .3 }))));
    g.add(instanciar(new T.CylinderGeometry(.04, .04, 2.4, 4).translate(0, 1.2, 0), new T.MeshStandardMaterial({ color: 0xdddddd }), sombrinhas));
    // Quiosques.
    const quiosques = espalhar(trk, altura, R, 8, { dMin: 8, dMax: 30, filtro: (x, z, y) => z > 150 && y > 1.2 });
    g.add(instanciar(new T.BoxGeometry(6, 3, 5).translate(0, 1.5, 0), new T.MeshStandardMaterial({ color: 0xf3e3c4 }), quiosques.map(p => ({ ...p, ry: R() * 3 }))));
    g.add(instanciar(new T.ConeGeometry(5, 2.2, 4).translate(0, 4.1, 0), new T.MeshStandardMaterial({ color: 0xc9553a }), quiosques.map(p => ({ ...p, ry: Math.PI / 4 }))));
    // Restinga e pedras no costão.
    g.add(arvores(trk, altura, R, 260, { dMin: 6, tipo: "copa", filtro: (x, z, y) => y > 4 && z < 150 && x > -200 }));
    g.add(pedras(trk, altura, R, 120, { dMin: 3, filtro: (x, z, y) => x > 380 }));
    // Farol no costão.
    const fx = 560, fz = -70, fy = altura(fx, fz);
    const farol = new T.Mesh(new T.CylinderGeometry(2, 3, 18, 14).translate(0, 9, 0), new T.MeshStandardMaterial({ color: 0xf6f2ea }));
    farol.position.set(fx, fy - .5, fz);
    g.add(farol);
    for (let k = 0; k < 3; k++) {
      const faixa = new T.Mesh(new T.CylinderGeometry(2.6 - k * .2, 2.7 - k * .2, 2.2, 14), new T.MeshStandardMaterial({ color: 0xd0202a }));
      faixa.position.set(fx, fy + 3.5 + k * 5, fz);
      g.add(faixa);
    }
    const luz = new T.Mesh(new T.SphereGeometry(1.6, 12, 8), new T.MeshBasicMaterial({ color: 0xfff1b0 }));
    luz.position.set(fx, fy + 19.5, fz);
    g.add(luz);
    // Veleiros e surfistas no mar.
    const barcos = [];
    for (let k = 0; k < 9; k++) barcos.push({ x: -600 + R() * 1400, y: 0, z: 330 + R() * 600, ry: R() * 6, s: .8 + R() * .6 });
    g.add(instanciar(new T.BoxGeometry(2.4, .8, 7).translate(0, .3, 0), new T.MeshStandardMaterial({ color: 0xf5f5f5 }), barcos));
    g.add(instanciar(new T.ConeGeometry(2.4, 9, 3).translate(0, 5.3, 0).scale(.25, 1, 1), new T.MeshStandardMaterial({ color: 0xfff8ee, side: T.DoubleSide }), barcos));
    let t = 0;
    return { grupo: g, animar(dt) { t += dt; luz.material.color.setHSL(.14, 1, .6 + .3 * Math.max(0, Math.sin(t * 2))); } };
  }

  /* ---------- Mini mapa ---------- */
  function minimapa(trk) {
    const b = trk.bbox, w = b.x1 - b.x0, h = b.z1 - b.z0, s = 1 / Math.max(w, h);
    const pts = [];
    for (let i = 0; i < trk.N; i += 2) pts.push([(trk.px[i] - b.x0) * s + (1 - w * s) / 2, (trk.pz[i] - b.z0) * s + (1 - h * s) / 2]);
    return { pts, para: (x, z) => [(x - b.x0) * s + (1 - w * s) / 2, (z - b.z0) * s + (1 - h * s) / 2] };
  }

  /* Céu em degradê com sol, usado por todas as pistas. */
  function ceu(pal) {
    const sol = new T.Vector3(...pal.sol).normalize();
    const mat = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { topo: { value: new T.Color(pal.topo) }, horiz: { value: new T.Color(pal.horiz) }, chao: { value: new T.Color(pal.chao) },
        sol: { value: sol }, solCor: { value: new T.Color(pal.solCor) }, lua: { value: pal.lua ? 1 : 0 } },
      vertexShader: "varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*p; gl_Position.z = gl_Position.w; }",
      fragmentShader: `uniform vec3 topo, horiz, chao, solCor, sol; uniform float lua; varying vec3 vDir;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
        void main(){ vec3 d = normalize(vDir); float y = d.y;
          vec3 c = y > 0. ? mix(horiz, topo, pow(clamp(y,0.,1.), .55)) : mix(horiz, chao, clamp(-y*6.,0.,1.));
          float s = max(dot(d, normalize(sol)), 0.);
          c += solCor * (pow(s, 900.) * (lua > .5 ? 1.2 : 4.) + pow(s, 12.) * (lua > .5 ? .08 : .35));
          if (lua > .5 && y > .05) { vec2 g = floor(d.xz / (d.y + .2) * 220.); float st = step(.9965, h(g)); c += st * .8 * smoothstep(.05,.3,y); }
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }`,
    });
    const m = new T.Mesh(new T.SphereGeometry(5000, 32, 16), mat);
    m.frustumCulled = false;
    m.renderOrder = -1;
    return m;
  }

  return { PISTAS, PALETAS, construir, construirTracado, ceu };
})();
