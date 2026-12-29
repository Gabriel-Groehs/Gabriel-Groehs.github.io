/* Mansão dos Açores: torre de vidro na Praia dos Açores.
   Térreo com garagem de supercarros e Fórmula 1, biblioteca de pé-direito duplo,
   sala com vista para o mar, arsenal e suíte, cobertura com heliponto e piscina,
   trapiche próprio com barcos, a Deise e os cães (maltês e lulu da Pomerânia).
   Ligação: o pacote chama prepare(...) ao aplainar o terreno; locais.js chama mount(world, style). */
window.MTAMansao = (() => {
  "use strict";

  // Lote no platô de areia dos Açores, de frente para o mar (leste e sul).
  // Em floripa_gta.html o prédio fica na praia de verdade; o terreno vem de ilha-obras.js.
  const ILHA = document.documentElement.dataset.jogo === "floripa";
  const C = ILHA ? { x: 21636, z: 20925, y: 6.6, W: 13, D: 15 } : { x: 672, z: 1398, y: 5.2, W: 13, D: 15 };
  const LEVELS = [
    { name: "Térreo · Garagem e recepção", y: 0, h: 5.0 },
    { name: "1º · Biblioteca", y: 5.35, h: 6.65 },
    { name: "2º · Sala com vista", y: 12.35, h: 4.45 },
    { name: "3º · Arsenal e suíte", y: 17.15, h: 4.45 },
    { name: "4º · Cinema e adega", y: 21.95, h: 4.45 },
    { name: "5º · Spa e academia", y: 26.75, h: 4.45 },
  ];
  const ROOF = 31.55, SLAB = .35;
  const PIER = ILHA ? { x0: 21690, x1: 21852, z: 20963, y: 2.0, hw: 1.7, head: 12 } : { x0: 692, x1: 812, z: 1436, y: 2.0, hw: 1.7, head: 12 };
  const lerp = (a, b, t) => a + (b - a) * t;
  const near = (p, q, range, rise = 2) => Math.hypot(p.x - q.x, p.z - q.z) <= range && Math.abs(p.y - q.y) <= rise;

  function prepare(flatten, circles, rects) {
    if (ILHA) return;
    // platô do prédio e do terraço; a borda desce em rampa natural até a areia
    flatten({ name: "mansão dos Açores", cx: C.x + 5, cz: C.z, hl: C.W + 10, hw: C.D + 3, h: C.y - .05, blend: 16 });
    circles.push([C.x + 4, C.z, 27], [PIER.x0 - 2, (C.z + C.D + PIER.z) / 2, 9]);
    rects?.push([584, 660, 1386, 1398]); // acesso desde a Estrada da Praia da Solidão
  }

  function bookTexture(world) {
    const canvas = document.createElement("canvas");
    canvas.width = 1024; canvas.height = 512;
    const g = canvas.getContext("2d");
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const leather = ["#6e1f24", "#1d2b4a", "#23452f", "#8a5a2b", "#2a2a2e", "#5b3b28", "#7d6a4a", "#3c2f4f", "#9a3b2c", "#e8dcc2", "#164a5c", "#4a1c1c"];
    g.fillStyle = "#3b2618"; g.fillRect(0, 0, 1024, 512);
    for (let row = 0; row < 4; row++) {
      const top = row * 128, base = top + 118;
      g.fillStyle = "#2a1a10"; g.fillRect(0, top, 1024, 128);
      g.fillStyle = "#5e3d25"; g.fillRect(0, base, 1024, 10);
      let x = 4;
      while (x < 1016) {
        if (rnd() < .035) { // vaso, globo pequeno ou pilha deitada
          const w = 40 + rnd() * 30;
          if (rnd() < .5) {
            g.fillStyle = "#c9a24a"; g.beginPath(); g.ellipse(x + w / 2, base - 26, w * .32, 26, 0, 0, Math.PI * 2); g.fill();
          } else {
            for (let k = 0; k < 4; k++) { g.fillStyle = leather[Math.floor(rnd() * leather.length)]; g.fillRect(x, base - 12 - k * 12, w, 11); }
          }
          x += w + 6; continue;
        }
        const w = 9 + rnd() * 17, h = 74 + rnd() * 40;
        const color = leather[Math.floor(rnd() * leather.length)];
        g.fillStyle = color; g.fillRect(x, base - h, w, h);
        g.fillStyle = "rgba(255,255,255,.10)"; g.fillRect(x + 1, base - h, 2, h);
        g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(x + w - 2, base - h, 2, h);
        g.fillStyle = "#d8b45a";
        g.fillRect(x + 1, base - h + 8, w - 2, 2); g.fillRect(x + 1, base - 12, w - 2, 2);
        if (w > 14) g.fillRect(x + 3, base - h * .62, w - 6, 9);
        x += w + (rnd() < .1 ? 3 : .6);
      }
    }
    return world.texture(canvas);
  }

  function wineTexture(world) {
    const canvas = document.createElement("canvas");
    canvas.width = 256; canvas.height = 512;
    const g = canvas.getContext("2d");
    g.fillStyle = "#3a2416"; g.fillRect(0, 0, 256, 512);
    for (let r = 0; r < 16; r++) for (let c = 0; c < 8; c++) {
      const x = 16 + c * 32, y = 16 + r * 32;
      g.fillStyle = "#24150c"; g.fillRect(x - 15, y - 15, 30, 30);
      g.fillStyle = (r * 7 + c * 3) % 5 ? "#1f3a26" : "#4a1820"; g.beginPath(); g.arc(x, y, 11, 0, Math.PI * 2); g.fill();
      g.fillStyle = (r + c) % 3 ? "#c9a24a" : "#e8dcc2"; g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill();
    }
    return world.texture(canvas);
  }

  function mount(world, style) {
    const { scene, Builder, Mesh, Group, Material, Basic, box, matrix, tint, ground, colliders, surface,
      player, traffic, notify, move, mapPoints, parked, rooms, catalog, makePerson, checkpoint } = world;
    const sphere = world.sphere ?? box, cylinder = world.cylinder ?? box;
    const { placeBox, title } = style;
    const X = C.x, Z = C.z, Y0 = C.y, W = C.W, D = C.D;
    const root = new Group(); root.name = "Mansão dos Açores"; root.userData.ilhaMar = ILHA; scene.add(root);
    const parts = { shell: new Builder(), solid: new Builder(), gold: new Builder(), glass: new Builder(), glow: new Builder(), books: new Builder(), wine: new Builder(), water: new Builder(), leaf: new Builder() };
    const cameraBoxes = [], footPoints = [];

    const put = (lx, ly, lz, w, h, d, color, part = "solid", yaw = 0, pitch = 0, roll = 0) =>
      placeBox(parts[part], X + lx, Y0 + ly, Z + lz, w, h, d, color, yaw, pitch, roll);
    const shape = (geo, lx, ly, lz, w, h, d, color, part = "solid") =>
      parts[part].add(geo, matrix(X + lx, Y0 + ly, Z + lz, 0, w, h, d), tint(color));
    function solid(lx, ly, lz, w, h, d, color, tag = "parede da mansão", part = "solid") {
      put(lx, ly, lz, w, h, d, color, part);
      colliders.addBox(X + lx, Z + lz, w / 2, d / 2, 0, Y0 + ly - h / 2, Y0 + ly + h / 2, tag);
      cameraBoxes.push([X + lx, Y0 + ly, Z + lz, w / 2, h / 2, d / 2]);
    }
    function pane(lx, ly, lz, w, h, d) {
      put(lx, ly, lz, w, h, d, 0xbfe0ec, "glass");
      colliders.addBox(X + lx, Z + lz, w / 2, d / 2, 0, Y0 + ly - h / 2, Y0 + ly + h / 2, "vidro da mansão");
    }
    const floorAt = (name, lx, lz, hl, hw, ly) =>
      surface({ name, cx: X + lx, cz: Z + lz, ang: 0, hl, hw, h: () => Y0 + ly, tol: .42 });

    const stone = 0xe9e0cf, white = 0xf6f3ec, gold = 0xf0c968, charcoal = 0x2f3338, navy = 0x1d2b4a,
      walnut = 0x5b3b28, oak = 0xa47a52, leather = 0x5a3524, cream = 0xefe6d6, green = 0x4f8a4a;

    // ---------------------------------------------------------------- estrutura
    put(0, -.18, 0, 2 * W + 1, .36, 2 * D + 1, 0xd9d1c2, "shell");
    floorAt("térreo da mansão", 0, 0, W + .4, D + .4, 0);
    put(17.5, -.2, 0, 9, .32, 2 * D + 1, 0xcfc3ad, "shell");               // terraço para o mar
    floorAt("terraço da mansão", 17.5, 0, 4.5, D + .4, 0);
    put(-16, -.2, 0, 6, .32, 2 * D + 1, 0x9a9a96, "shell");               // pátio de chegada
    floorAt("pátio da mansão", -16, 0, 3, D + .4, 0);
    for (let lz = -D + 1; lz <= D - 1; lz += 2.2) put(17.5, .005, lz, 8.6, .012, .05, 0xb8aa92, "shell"); // juntas do deck

    const levelTop = i => i + 1 < LEVELS.length ? LEVELS[i + 1].y : ROOF;
    for (let i = 1; i < LEVELS.length; i++) {
      const y = LEVELS[i].y;
      put(0, y - SLAB / 2, 0, 2 * W + .6, SLAB, 2 * D + .6, white);
      floorAt("piso da mansão " + i, 0, 0, W, D, y);
      put(0, y - SLAB - .02, 0, 2 * W - .4, .04, 2 * D - .4, 0xfbf8f1); // forro
    }
    put(0, ROOF - SLAB / 2, 0, 2 * W + .6, SLAB, 2 * D + .6, white, "shell");
    put(0, ROOF - SLAB - .02, 0, 2 * W - .4, .04, 2 * D - .4, 0xfbf8f1);
    floorAt("cobertura da mansão", 0, 0, W, D, ROOF);
    // acabamento de piso de cada andar e revestimento interno das paredes
    const finish = [0xd3ccbf, 0xa67c55, 0xdccfb7, 0xb3926e, 0x3b302a, 0xdcd6cb];
    LEVELS.forEach((L, i) => {
      put(0, L.y + .004, 0, 2 * W - .7, .008, 2 * D - .7, finish[i]);
      const h = levelTop(i) - SLAB - L.y;
      if (i > 0) put(-W + .31, L.y + h / 2, 0, .01, h, 2 * D - .65, 0xf1ebe0);
      put(0, L.y + h / 2, -D + .31, 2 * W - .65, h, .01, 0xf1ebe0);
    });

    // núcleo do elevador (sobe até a casa de máquinas da cobertura)
    solid(0, (ROOF + 3.2) / 2, -13, 6, ROOF + 3.2, 4, 0x7a5a40, "núcleo do elevador");
    put(0, ROOF + 3.3, -13, 6.4, .2, 4.4, gold, "gold");
    for (const L of [...LEVELS, { y: ROOF }]) {
      put(0, L.y + 1.25, -10.96, 2.2, 2.5, .08, 0xb9a46a, "gold");
      put(0, L.y + 1.25, -10.93, .04, 2.4, .06, 0x6b5a30);
    }

    // fachadas oeste e norte: pedra e brises dourados; leste e sul: vidro do piso ao teto
    for (let i = 0; i < LEVELS.length; i++) {
      const L = LEVELS[i], top = levelTop(i) - SLAB, h = top - L.y, cy = L.y + h / 2;
      if (i === 0) {
        solid(0, cy, -D + .15, 2 * W, h, .3, stone, "parede da mansão", "shell");
        solid(-7.6, cy, D - .15, 10.8, h, .3, stone, "parede da mansão", "shell");
        solid(7.6, cy, D - .15, 10.8, h, .3, stone, "parede da mansão", "shell");
        put(0, h - .6, D - .15, 4.4, 1.2, .3, stone, "shell");           // porta de vidro do lobby para a praia
        pane(0, (h - 1.2) / 2, D - .1, 4.4, h - 1.2, .08);
        for (const lz of [-D + .3, -9, -3, 3, 9, D - .3]) for (const s of [-1, 1]) solid(s * (W - .3), cy, lz, .6, h, .6, white, "pilar da mansão", "shell");
        continue;
      }
      solid(-W + .15, cy, 0, .3, h, 2 * D, stone, "parede da mansão", "shell");
      solid(0, cy, -D + .15, 2 * W, h, .3, stone, "parede da mansão", "shell");
      pane(W - .08, cy, -8.25, .08, h, 13.5);
      pane(W - .08, cy, 8.25, .08, h, 13.5);
      put(W - .08, cy, -2.6, .1, h, 2.2, 0x9ab4bf, "glass");      // porta de correr aberta para a sacada
      put(W - .08, h + L.y - .06, 0, .12, .12, 3, charcoal);
      pane(0, cy, D - .08, 2 * W, h, .08);
      for (let lz = -D + 3; lz < D; lz += 3) put(W - .05, cy, lz, .1, h, .1, charcoal); // caixilhos
      for (let lx = -W + 3; lx < W; lx += 3) put(lx, cy, D - .05, .1, h, .1, charcoal);
      // sacada leste com guarda-corpo de vidro
      put(W + 1.9, L.y - SLAB / 2, 0, 3.8, SLAB, 2 * D - 2, white, "shell");
      floorAt("sacada da mansão " + i, W + 1.9, 0, 1.9, D - 1, L.y);
      pane(W + 3.75, L.y + .55, 0, .06, 1.1, 2 * D - 2);
      for (const s of [-1, 1]) pane(W + 1.9, L.y + .55, s * (D - 1.03), 3.8, 1.1, .06);
      put(W + 3.75, L.y + 1.12, 0, .1, .05, 2 * D - 2, gold, "gold");
      put(W + 3.4, L.y - SLAB - .04, 0, .1, .04, 2 * D - 2.4, 0xffe2b0, "glow");
    }
    // bordas das lajes e brises
    for (const L of [...LEVELS.slice(1), { y: ROOF }]) {
      put(-W - .15, L.y - .2, 0, .5, .5, 2 * D + .9, white, "shell");
      put(0, L.y - .2, -D - .15, 2 * W + .9, .5, .5, white, "shell");
      put(0, L.y - .2, D + .15, 2 * W + .9, .5, .5, white, "shell");
      put(0, L.y - .48, D + .32, 2 * W, .04, .1, 0xffe2b0, "glow");
    }
    for (let lz = -D + 1.5; lz <= D - 1.5; lz += 4.5) put(-W - .45, (ROOF + 1.4) / 2, lz, .1, ROOF + 1.4, .55, gold, "gold");
    for (let lx = -W + 1.5; lx <= W - 1.5; lx += 4.5) if (Math.abs(lx) > 3.6) put(lx, (ROOF + 1.4) / 2, -D - .45, .55, ROOF + 1.4, .1, gold, "gold");

    // ---------------------------------------------------------------- térreo: garagem e recepção
    // Mesma coleção da Casa do Manezinho (19/12/2026): os 5 carros da garagem, os 5 Fórmula 1,
    // a Ferrari dourada e as motos. O GT de competição e o conversível texturizados saíram.
    const fleet = window.MTAMoradias?.parkingFleet ?? [];
    const showroom = fleet.length >= 5 ? fleet.slice(0, 5) : [["ferrari_458", 0xad151c], ["muscle_coupe", 0xe46624],
      ["grand_tourer", 0x6e2439], ["vinish_sport_sedan", 0x858d97], ["vinish_supercar", 0xf3c329]];
    const formulas = ["formula_ferrari", "formula_mclaren", "formula_red_bull", "formula_mercedes", "formula_ouro"];
    const bays = [-7.5, -2.5, 2.5, 7.5, 12.2];
    // vaga extra a oeste, junto à parede norte: a Ferrari 458 dourada da coleção
    put(-8.2, .012, -12.5, 5.6, .02, 4.6, 0x3a3f45);
    for (const e of [-1, 1]) put(-8.2, .03, -12.5 + e * 2.3, 5.4, .02, .07, gold, "gold");
    if (catalog.ferrari_458) parked.push({ key: "ferrari_458", x: X - 8.2, z: Z - 12.5, yaw: -Math.PI / 2,
      color: window.MTAFleet?.garageGold ?? 0xd9ad4f, level: Y0, near: 75, v: null });
    // motos no saguão, entre as fileiras de carros (fora do caminho da porta e do balcão)
    const bikes = [...fleet.slice(5), ["chopper-motorcycle", 0x22282c], ["chopper-motorcycle", 0x733c34],
      ["cafe-racer-motorcycle", 0x516283], ["cafe-racer-motorcycle", 0x2c7988]].slice(0, 7);
    const bikeBays = [[-4.3, -2.6], [-4.3, 4.6], [-4.3, 8.4], [-4.3, 12.2], [4.3, -2.6], [4.3, 7.5], [4.3, 12.2]];
    for (const [i, [key, color]] of bikes.entries()) {
      const [lx, lz] = bikeBays[i];
      put(lx, .012, lz, 2.6, .02, 1.5, 0x3a3f45);
      if (catalog[key]) parked.push({ key, x: X + lx, z: Z + lz, yaw: lx < 0 ? -Math.PI / 2 : Math.PI / 2, color, level: Y0, near: 75, v: null });
    }
    for (const [i, lz] of bays.entries()) {
      for (const s of [-1, 1]) {
        put(s * 8.2, .012, lz, 5.6, .02, 4.6, 0x3a3f45);
        for (const e of [-1, 1]) put(s * 8.2, .03, lz + e * 2.3, 5.4, .02, .07, gold, "gold");
        put(s * 8.2, LEVELS[1].y - SLAB - .08, lz, 4.4, .06, .5, 0xffe9c4, "glow");
      }
      const [key, color] = showroom[i];
      if (catalog[key]) parked.push({ key, x: X - 8.2, z: Z + lz, yaw: -Math.PI / 2, color, level: Y0, near: 75, v: null });
      if (catalog[formulas[i]]) parked.push({ key: formulas[i], x: X + 8.2, z: Z + lz, yaw: Math.PI / 2, level: Y0, near: 75, v: null });
    }
    // lobby: espelho d'água com escultura dourada, balcão e tapete
    shape(cylinder, 0, .25, 2, 4.2, .5, 4.2, 0xcfc6b6);
    shape(cylinder, 0, .52, 2, 3.8, .04, 3.8, 0x3c9cbc, "water");
    put(0, 1.6, 2, .5, 2.2, .5, gold, "gold", .6);
    shape(sphere, 0, 2.9, 2, .9, .9, .9, gold, "gold");
    colliders.addBox(X, Z + 2, 2.1, 2.1, 0, Y0, Y0 + .5, "espelho d'água");
    solid(-3.2, .55, -8.6, 3.2, 1.1, .8, walnut, "balcão");
    put(-3.2, 1.13, -8.6, 3.4, .06, 1, 0x1b1c1f);
    put(0, .01, 2, 9, .015, 12, 0x6b5844);
    title(root, "MANSÃO DOS AÇORES", X, Y0 + 4.35, Z + D + .2, 7.6, 1.2);
    title(root, "MANSÃO DOS AÇORES", X - W - .9, Y0 + 4.2, Z - 2, 6.4, 1.05, -Math.PI / 2);
    title(root, "GARAGEM · SUPERCARROS E FÓRMULA 1", X, Y0 + 4.45, Z - 10.95, 5.4, .62);

    // ---------------------------------------------------------------- 1º: biblioteca
    {
      const y = LEVELS[1].y, h = LEVELS[1].h - SLAB;
      const bay = (x0, z0, x1, z1, y0, y1, normal) =>
        parts.books.quad([X + x0, Y0 + y0, Z + z0], [X + x1, Y0 + y0, Z + z1], [X + x1, Y0 + y1, Z + z1], [X + x0, Y0 + y1, Z + z0], [1, 1, 1],
          [[0, 0], [1, 0], [1, 1], [0, 1]], normal);
      const tiers = [[.15, 2.75], [3.4, 6.0]];
      for (let lz = -10.2; lz < D - .4; lz += 2.4) {           // parede oeste inteira de livros
        for (const [a, b] of tiers) bay(-W + .42, lz, -W + .42, lz + 2.3, y + a, y + b, [1, 0, 0]);
        put(-W + .4, y + h / 2, lz - .05, .5, h, .08, walnut);
      }
      for (const [from, to] of [[-W + .6, -3.4], [3.4, W - .6]]) for (let lx = from; lx + 2.2 <= to + .01; lx += 2.4) {
        for (const [a, b] of tiers) bay(lx, -D + .42, lx + 2.3, -D + .42, y + a, y + b, [0, 0, 1]);
        put(lx - .05, y + h / 2, -D + .4, .08, h, .5, walnut);
      }
      for (const [a, b] of tiers) {
        put(-W + .45, y + a - .05, 1.5, .55, .1, 2 * D - 3.4, walnut);
        put(-W + .45, y + b + .05, 1.5, .55, .1, 2 * D - 3.4, walnut);
      }
      // galeria com guarda-corpo dourado e escada de livreiro
      put(-W + 1.55, y + 3.1, 1.6, 2.1, .16, 2 * D - 3.6, oak);
      put(-W + 2.6, y + 3.65, 1.6, .05, .05, 2 * D - 3.6, gold, "gold");
      for (let lz = -9.8; lz < D - .5; lz += 1.3) put(-W + 2.6, y + 3.4, lz, .04, .55, .04, gold, "gold");
      for (let k = 0; k < 9; k++) {
        const t = k / 8, lx = -W + 2.3 - t * 1.2, ly = y + .2 + t * 2.75;
        for (const s of [-1, 1]) put(lx, ly, 5.2 + s * .28, .07, .38, .07, oak, "solid", 0, 0, .4);
        put(lx, ly, 5.2, .05, .05, .56, gold, "gold");
      }
      // estantes-ilha duplas
      for (const lz of [-6, 0.5, 7]) {
        put(-6.2, y + 1.15, lz, .45, 2.3, 3.2, walnut);
        for (const s of [-1, 1]) bay(-6.2 + s * .24, lz - 1.5, -6.2 + s * .24, lz + 1.5, y + .1, y + 2.2, [s, 0, 0]);
        colliders.addBox(X - 6.2, Z + lz, .3, 1.65, 0, Y0 + y, Y0 + y + 2.3, "estante");
      }
      // sala de leitura de frente para o mar
      put(4, y + .012, 2, 11, .02, 14, 0x7a2e2a);
      put(4, y + .016, 2, 10, .02, 13, 0x8d3b33);
      for (const [lx, lz, yaw] of [[1.8, -1.2, .4], [1.8, 5.2, -.4], [6.6, -1.2, -.4], [6.6, 5.2, .4]]) {
        put(lx, y + .32, lz, 1.1, .5, 1.0, leather, "solid", yaw);
        put(lx, y + .8, lz + (lz < 2 ? -.42 : .42), 1.1, .9, .22, leather, "solid", yaw);
      }
      put(4.2, y + .42, 2, 1.6, .08, 1.6, 0x1b1c1f);
      put(4.2, y + .2, 2, .3, .4, .3, gold, "gold");
      // mesa de trabalho, globo e piano de cauda
      solid(-1.4, y + .42, -6.5, 3.2, .84, 1.4, walnut, "mesa");
      put(-1.4, y + .88, -6.5, 3.3, .06, 1.5, 0x3b2618);
      put(-.6, y + 1.15, -6.7, .05, .5, .05, gold, "gold"); put(-.6, y + 1.4, -6.6, .32, .12, .25, 0x2f6d4f);
      put(-1.4, y + 1.0, -6.3, .7, .02, .5, cream);
      shape(cylinder, 9.4, y + .5, -7.5, .12, 1.0, .12, gold, "gold");
      shape(sphere, 9.4, y + 1.35, -7.5, .8, .8, .8, 0x2c6f9c);
      put(9.4, y + 1.35, -7.5, .9, .04, .9, gold, "gold", .4, .4);
      put(7.2, y + .78, 10.6, 1.5, .32, 2.1, 0x111215, "solid", .25);
      put(7.2, y + 1.28, 10.2, 1.4, .04, 1.6, 0x111215, "solid", .25, -.5);
      for (const [a, b] of [[-.55, -.8], [.55, -.8], [0, .8]]) put(7.2 + a, y + .3, 10.6 + b, .1, .6, .1, 0x111215);
      put(7.0, y + .45, 9.0, .9, .08, .4, 0x111215, "solid", .25);
      // lustres
      for (const lz of [-5, 2, 9]) {
        put(3.5, y + h - .4, lz, .03, .8, .03, gold, "gold");
        shape(sphere, 3.5, y + h - 1.0, lz, 1.2, .55, 1.2, 0xfff0cc, "glow");
        for (let k = 0; k < 8; k++) {
          const a = k * Math.PI / 4;
          shape(sphere, 3.5 + Math.cos(a) * .9, y + h - 1.15, lz + Math.sin(a) * .9, .18, .22, .18, 0xffe8b8, "glow");
        }
      }
      title(root, "BIBLIOTECA", X - 1.4, Y0 + y + h - .8, Z - D + .5, 3.4, .5);
    }

    // ---------------------------------------------------------------- 2º: sala com vista
    const sala = LEVELS[2].y;
    {
      const y = sala;
      put(5, y + .012, 0, 12, .02, 11, 0xd8cdb8);
      put(5.6, y + .35, -2.5, 1.0, .6, 7, 0xf1ece2); put(5.1, y + .75, -2.5, .25, .9, 7, 0xf1ece2);   // sofá em L
      put(3.1, y + .35, 1.4, 3.8, .6, 1.0, 0xf1ece2); put(3.1, y + .75, 1.85, 3.8, .9, .25, 0xf1ece2);
      for (const lz of [-5.2, -3.4, -1.6, .2]) put(5.5, y + .74, lz, .25, .45, .7, lz % 2 ? navy : gold, lz % 2 ? "solid" : "gold");
      put(8.6, y + .38, -1, 2.2, .06, 1.4, 0x1b1c1f); put(8.6, y + .18, -1, .4, .36, .4, gold, "gold");
      // jantar e cozinha gourmet
      put(-5.5, y + .78, 7, 4.6, .08, 1.6, 0xf4f2ee); put(-5.5, y + .38, 7, .5, .76, .5, charcoal);
      for (let k = 0; k < 4; k++) for (const s of [-1, 1]) put(-7.2 + k * 1.15, y + .48, 7 + s * 1.15, .5, .96, .5, 0xd9cdb6);
      solid(-5.5, y + .5, 1, 5, 1.0, 1.2, 0xf4f2ee, "ilha da cozinha");
      put(-5.5, y + 1.03, 1, 5.2, .06, 1.4, 0x2b2c30);
      put(-W + .7, y + 1.3, -4, .8, 2.6, 9, 0xe9e4da);
      for (let k = 0; k < 3; k++) put(-5.5 + (k - 1) * 1.6, y + 3.4, 1, .5, .3, .5, 0xffe9c4, "glow");
      // obra de arte e TV
      put(-W + .33, y + 2.0, -10.5, .05, 1.8, 3.0, 0x2b4d7a);
      put(-W + .32, y + 2.0, -10.5, .04, 1.95, 3.15, gold, "gold");
      for (const [lx, lz] of [[11.5, -12], [11.5, 12.5], [-11.2, 12.5]]) {     // plantas
        shape(cylinder, lx, y + .35, lz, .7, .7, .7, 0xe7e0d2);
        shape(sphere, lx, y + 1.3, lz, 1.2, 1.6, 1.2, green, "leaf");
      }
      put(7.5, y + 4.0, 0, 9, .05, .2, 0xffe9c4, "glow");
    }

    // ---------------------------------------------------------------- 3º: arsenal e suíte
    const arsenal = LEVELS[3].y;
    {
      const y = arsenal;
      solid(-7.85, y + 2.05, -1.2, 9.7, 4.1, .2, 0x262a30, "parede do arsenal");
      solid(5.85, y + 2.05, -1.2, 13.7, 4.1, .2, 0x262a30, "parede do arsenal");
      put(-2, y + 3.45, -1.2, 2, 1.3, .2, 0x262a30);
      put(-4.1, y + 1.4, -1.06, 2.1, 2.8, .05, 0x5b6470);  // porta de correr aberta
      for (let k = 0; k < 7; k++) {
        const lx = -W + 2.6 + k * 2.1;
        put(lx, y + 1.7, -D + .38, 1.7, 2.6, .06, 0x1a2638);
        put(lx, y + 3.05, -D + .42, 1.7, .04, .05, 0x9fd9ff, "glow");
        for (let r = 0; r < 4; r++) {
          const ly = y + .8 + r * .58;
          put(lx, ly, -D + .45, r % 2 ? 1.1 : 1.35, .09, .07, 0x15171a);
          put(lx + .18, ly - .1, -D + .45, .1, .18, .06, 0x15171a);
          put(lx - .45, ly - .04, -D + .45, .32, .12, .06, r === 3 ? 0x6b4a2e : 0x2b2e33);
        }
      }
      solid(0, y + .5, -7.5, 5, 1, 1.6, 0x2b2e33, "mesa do arsenal");
      put(0, y + 1.25, -7.5, 4.8, .5, 1.4, 0xbfe0ec, "glass");
      put(0, y + 1.04, -7.5, 1.3, .1, .3, 0x15171a); put(1.4, y + 1.04, -7.6, .6, .12, .3, 0x15171a);
      title(root, "ARSENAL", X - 2, Y0 + y + 3.5, Z - 1.42, 2.6, .42, Math.PI);
      // suíte: cama king de frente para o mar, banheira junto ao vidro
      put(5.5, y + .3, 7, 2.4, .6, 2.6, 0xf6f2ea); put(4.25, y + .9, 7, .2, 1.2, 2.8, oak);
      put(5.4, y + .64, 7, 2.3, .08, 2.5, 0xe6d8c2); put(6.0, y + .66, 7, 1.0, .1, 2.4, navy);
      for (const s of [-1, 1]) put(4.55, y + .76, 7 + s * .6, .35, .25, .5, white);
      put(10.5, y + .3, 12.2, 1.8, .6, 1.0, white); put(10.5, y + .58, 12.2, 1.6, .02, .8, 0x7fc3d8, "water");
      put(-8, y + 1.3, 8, .6, 2.6, 6, oak);
      for (const [lx, lz] of [[11.5, 2], [-11.2, 12.5]]) { shape(cylinder, lx, y + .35, lz, .7, .7, .7, 0xe7e0d2); shape(sphere, lx, y + 1.3, lz, 1.1, 1.5, 1.1, green, "leaf"); }
    }

    // ---------------------------------------------------------------- 4º: cinema e adega
    {
      const y = LEVELS[4].y;
      const film = document.createElement("canvas"); film.width = 512; film.height = 256;
      const f = film.getContext("2d"), sky = f.createLinearGradient(0, 0, 0, 256);
      sky.addColorStop(0, "#1d2b4a"); sky.addColorStop(.55, "#e0a25a"); sky.addColorStop(.56, "#2a6f8f"); sky.addColorStop(1, "#14213d");
      f.fillStyle = sky; f.fillRect(0, 0, 512, 256);
      f.fillStyle = "#ffd98a"; f.beginPath(); f.arc(256, 140, 34, Math.PI, 0); f.fill();
      f.fillStyle = "rgba(255,217,138,.35)"; for (let k = 0; k < 9; k++) f.fillRect(206 + k * 3, 146 + k * 9, 100 - k * 6, 3);
      f.fillStyle = "#f6efe0"; f.font = "bold 26px system-ui"; f.textAlign = "center"; f.fillText("SESSÃO DA DEISE · 21h", 256, 236);
      const screen = new Mesh(new world.Plane(11, 4.6), new Basic({ map: world.texture(film), toneMapped: false }));
      screen.position.set(X - W + .5, Y0 + y + 2.35, Z - 4); screen.rotation.y = Math.PI / 2; root.add(screen);
      put(-W + .42, y + 2.35, -4, .1, 4.9, 11.3, 0x111215);
      for (let r = 0; r < 3; r++) for (let k = 0; k < 5; k++) {
        const lx = -6 + r * 2.6, lz = -8.6 + k * 1.3;
        put(lx, y + .32, lz, 1.0, .46, 1.1, 0x7a1f24); put(lx + .45, y + .78, lz, .22, .9, 1.1, 0x7a1f24);
        for (const e of [-1, 1]) put(lx, y + .62, lz + e * .52, .9, .14, .1, 0x5a161a);
      }
      put(-W + 5.8, y + .1, -4, 1.4, .2, 11, 0x2b1e1e);
      put(4.5, y + .9, -9.5, .9, 1.8, .7, 0xb3261e); put(4.5, y + 1.5, -9.14, .7, .6, .04, 0xbfe0ec, "glass");
      // adega
      for (let lz = 4.6; lz < D - 1; lz += 2.4) {
        put(-W + .7, y + 1.5, lz + 1.1, .8, 3, .1, 0x4a2f1f);
        parts.wine.quad([X - W + .75, Y0 + y + .2, Z + lz], [X - W + .75, Y0 + y + .2, Z + lz + 2.2],
          [X - W + .75, Y0 + y + 2.8, Z + lz + 2.2], [X - W + .75, Y0 + y + 2.8, Z + lz], [1, 1, 1], [[0, 0], [1, 0], [1, 1], [0, 1]], [1, 0, 0]);
      }
      put(-W + .7, y + 2.95, 9.5, .9, .1, 10.4, 0x4a2f1f);
      solid(-6, y + .52, 9.5, 1.4, 1.04, 4.4, walnut, "mesa de degustação"); put(-6, y + 1.06, 9.5, 1.5, .05, 4.5, 0x2b1d14);
      for (const lz of [8, 9.5, 11]) for (const e of [-1, 1]) put(-6 + e * 1.1, y + .4, lz, .42, .8, .42, 0x2b2e33);
      for (const lz of [6.2, 12.8]) shape(cylinder, -3.4, y + .55, lz, 1.0, 1.1, 1.0, 0x7a5233);
      title(root, "CINEMA · ADEGA", X + 1, Y0 + y + 3.6, Z - D + .45, 3.2, .45);
    }

    // ---------------------------------------------------------------- 5º: spa e academia
    {
      const y = LEVELS[5].y;
      shape(cylinder, 8.5, y + .35, 8.5, 4.2, .7, 4.2, 0xe6ddcc);
      shape(cylinder, 8.5, y + .71, 8.5, 3.7, .03, 3.7, 0x49c2de, "water");
      colliders.addBox(X + 8.5, Z + 8.5, 2.1, 2.1, 0, Y0 + y, Y0 + y + .7, "jacuzzi");
      solid(-8.5, y + 1.3, 9.5, 5, 2.6, 4.4, 0xb07a4a, "sauna");
      put(-8.5, y + 1.15, 7.27, 1, 2.1, .06, 0xffd7a0, "glow");
      for (const lz of [1, 3.5]) { put(-4, y + .45, lz, 2.1, .14, .8, 0xf5efe5); put(-4, y + .22, lz, .5, .45, .5, oak); }
      for (let k = 0; k < 3; k++) {                         // esteiras de frente para o mar
        const lz = -8.5 + k * 2.4;
        put(7.5, y + .12, lz, 2.2, .24, .9, 0x24272b); put(8.5, y + .75, lz, .12, 1.3, .7, 0x24272b);
        put(8.45, y + 1.35, lz, .3, .2, .6, 0x9fd9ff, "glow");
      }
      put(1.5, y + .9, -9.6, 3.2, 1.8, .5, 0x2b2e33);
      for (let k = 0; k < 6; k++) shape(cylinder, .2 + k * .52, y + 1.1, -9.3, .26, .3, .26, 0x15171a);
      put(1.5, y + .3, -6.5, 1.8, .14, .55, 0x2b2e33);
      [0x6aa89a, 0xc9a24a, 0x2b4d7a].forEach((color, k) => put(3.8, y + .015, -2.5 + k * 1.3, 1.8, .02, .7, color));
      for (const [lx, lz] of [[11.5, -12.5], [-11.2, 1]]) { shape(cylinder, lx, y + .35, lz, .7, .7, .7, 0xe7e0d2); shape(sphere, lx, y + 1.3, lz, 1.1, 1.5, 1.1, green, "leaf"); }
      title(root, "SPA · ACADEMIA", X + 1, Y0 + y + 3.6, Z - D + .45, 3.2, .45);
    }

    // ---------------------------------------------------------------- cobertura: heliponto, piscina, lounge
    {
      const y = ROOF;
      for (const s of [-1, 1]) {
        pane(s * (W + .05), y + .55, 0, .06, 1.1, 2 * D);
        pane(0, y + .55, s * (D + .05), 2 * W, 1.1, .06);
      }
      style.pad?.(root, X, Y0 + y + .02, Z + 7.6, 12.6, 13.2);
      for (const s of [-1, 1]) for (const e of [-1, 1]) shape(sphere, s * 6, y + .12, 7.6 + e * 6.2, .25, .12, .25, 0x9efbd7, "glow");
      // piscina de borda infinita voltada para o leste
      put(7.5, y + .2, -6, 10.6, .4, 8.6, 0xe2dccd);
      put(7.5, y + .41, -6, 10, .03, 8, 0x37aed0, "water");
      put(1.2, y + .03, -6, 1.6, .05, 8, 0xd9cfbc);
      for (let k = 0; k < 4; k++) {
        put(-2.4, y + .3, -9 + k * 2, 1.9, .3, .8, white); put(-1.6, y + .5, -9 + k * 2, .4, .4, .8, white);
      }
      // pergolado com brises dourados
      for (const [lx, lz] of [[-12, -10.5], [-12, -1.5], [-5.5, -10.5], [-5.5, -1.5]]) solid(lx, y + 1.4, lz, .2, 2.8, .2, white, "pilar do pergolado");
      for (let lz = -10.8; lz <= -1.2; lz += .8) put(-8.75, y + 2.85, lz, 6.9, .08, .18, gold, "gold");
      put(-8.75, y + .35, -6, 4.5, .7, 1.2, 0xe9e4da); put(-8.75, y + .72, -6, 4.6, .06, 1.3, 0x2b2c30);
      for (const lx of [-11, -6.5]) { shape(cylinder, lx, y + .35, -12.3, .7, .7, .7, 0xe7e0d2); shape(sphere, lx, y + 1.25, -12.3, 1.1, 1.5, 1.1, green, "leaf"); }
      title(root, "HELIPONTO", X - 4, Y0 + y + 1.4, Z + 14.9, 2.4, .36, Math.PI);
      parked.push({ key: catalog.beijaflor_militar ? "beijaflor_militar" : "beijaflor", x: X, z: Z + 7.6, yaw: Math.PI / 2, level: Y0 + y + .02, near: 260, v: null });
      mapPoints.push({ id: "mansao-heliponto", label: "Heliponto da Mansão dos Açores", icon: "H", x: X, z: Z + 7.6,
        color: "#e0bd6a", size: 4, edge: false, arrival: 7 });
    }

    // ---------------------------------------------------------------- acesso, jardim e trapiche
    const lane = new Builder();
    function jardim() {
    const strip = (points, width, color, lift = .05) => {
      for (let i = 0; i + 1 < points.length; i++) {
        const [ax, az] = points[i], [bx, bz] = points[i + 1];
        const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, nx = -dz / l * width / 2, nz = dx / l * width / 2;
        const ya = ground(ax, az, Y0 + 2) + lift, yb = ground(bx, bz, Y0 + 2) + lift;
        lane.quad([ax + nx, ya, az + nz], [bx + nx, yb, bz + nz], [bx - nx, yb, bz - nz], [ax - nx, ya, az - nz], tint(color), undefined, [0, 1, 0]);
      }
    };
    const drive = [];
    /** Linha quebrada em passos de 2 m, para acompanhar o relevo. */
    const passos = (cantos, l = []) => { cantos.forEach(([x, z], i) => { const [u, v] = cantos[i - 1] ?? [x, z], n = Math.ceil(Math.hypot(x - u, z - v) / 2); for (let k = 1; k <= n; k++) l.push([u + (x - u) * k / n, v + (z - v) * k / n]); if (!n) l.push([x, z]); }); return l; };
    if (ILHA) drive.push(...passos([[21634, 20806], [21629, 20835], [21621, 20870], [21617, 20890], [21617, 20909]]));
    else for (let x = 586; x <= 660; x += 3) drive.push([x, 1392]);
    strip(drive, ILHA ? 6.4 : 8, 0x8e8f8c);
    const walk = ILHA ? passos([[X + 19.5, Z + D + .4], [X + 19.5, Z + D + 6], [PIER.x0 - 8, PIER.z], [PIER.x0 + 1, PIER.z]]) : []; if (!ILHA) for (let z = Z + D + .6; z <= PIER.z - PIER.hw; z += 2) walk.push([X + 19.5, z]);
    strip(walk, 2.6, 0xd9cdb6, .06);
    const luzes = []; if (ILHA) for (let k = 3; k < drive.length; k += 6) luzes.push([drive[k][0] - 4.2, drive[k][1]], [drive[k][0] + 4.2, drive[k][1]]); else for (let x = 590; x <= 656; x += 9) for (const s of [-1, 1]) luzes.push([x, 1392 + s * 5.2]);
    for (const [x, pz] of luzes) {
      const py = ground(x, pz, Y0 + 2);
      lane.add(cylinder, matrix(x, py + 1.6, pz, 0, .12, 3.2, .12), tint(charcoal));
      lane.add(sphere, matrix(x, py + 3.25, pz, 0, .34, .34, .34), tint(0xfff0cc));
    }
    for (const [lx, lz] of [[-17.5, -12], [-17.5, 12], [21.5, -13.5], [21.5, 12.5], [22, -4], [22, 4]]) {   // palmeiras
      const px = X + lx, pz = Z + lz, py = ground(px, pz, Y0 + 2);
      lane.add(cylinder, matrix(px, py + 3, pz, 0, .35, 6, .35), tint(0x8a7356));
      for (let k = 0; k < 7; k++) {
        const a = k * Math.PI * 2 / 7;
        lane.add(box, matrix(px + Math.cos(a) * 1.3, py + 6, pz + Math.sin(a) * 1.3, -a, 2.8, .08, .7, 0, -.35), tint(0x3f7d3c));
      }
    }

    }
    if (!ILHA) jardim();
    const pier = new Builder();
    const pierBox = (x, y, z, w, h, d, color, yaw = 0) => placeBox(pier, x, y, z, w, h, d, color, yaw);
    const len = PIER.x1 - PIER.x0, mid = (PIER.x0 + PIER.x1) / 2;
    pierBox(mid, PIER.y - .12, PIER.z, len, .24, PIER.hw * 2, 0x9a7650);
    pierBox(PIER.x1 - 6, PIER.y - .12, PIER.z, 12, .24, PIER.head * 2, 0x9a7650);
    for (let x = PIER.x0 + .45; x < PIER.x1; x += .9) pierBox(x, PIER.y + .005, PIER.z, .03, .01, PIER.hw * 2 - .05, 0x6e5034);
    for (let z = PIER.z - PIER.head + .45; z < PIER.z + PIER.head; z += .9) pierBox(PIER.x1 - 6, PIER.y + .006, z, 11.9, .01, .03, 0x6e5034);
    for (let x = PIER.x0 + 4; x <= PIER.x1; x += 6) for (const s of [-1, 1]) {
      const pz = PIER.z + s * (PIER.hw - .15), base = Math.min(0, ground(x, pz, 0)) - 1.5;
      pier.add(cylinder, matrix(x, (base + PIER.y) / 2, pz, 0, .32, PIER.y - base, .32), tint(0x4a3a2a));
    }
    for (let z = PIER.z - PIER.head + 1; z <= PIER.z + PIER.head - 1; z += 5.5) for (const x of [PIER.x1 - 11.5, PIER.x1 - .5])
      pier.add(cylinder, matrix(x, PIER.y / 2 - 1, z, 0, .32, PIER.y + 2, .32), tint(0x4a3a2a));
    for (let x = PIER.x0 + 2; x < PIER.x1 - 12; x += 14) {
      pier.add(cylinder, matrix(x, PIER.y + 1.6, PIER.z - PIER.hw + .15, 0, .1, 3.2, .1), tint(charcoal));
      parts.glow.add(sphere, matrix(x, PIER.y + 3.3, PIER.z - PIER.hw + .15, 0, .32, .32, .32), tint(0xfff0cc));
      for (const s of [-1, 1]) pier.add(cylinder, matrix(x + 5, PIER.y + .2, PIER.z + s * (PIER.hw - .25), 0, .22, .4, .22), tint(0x2b2e33));
    }
    for (const s of [-1, 1]) pierBox(PIER.x0 + 1, PIER.y + 1.6, PIER.z + s * (PIER.hw + .1), .22, 3.2, .22, oak);
    title(root, "TRAPICHE DA MANSÃO", PIER.x0 + 1, PIER.y + 3.0, PIER.z, 3.6, .5, -Math.PI / 2);
    pierBox(PIER.x0 + 1, PIER.y + 3.0, PIER.z, .2, .65, 3.8, oak);
    surface({ name: "trapiche da mansão", cx: mid, cz: PIER.z, ang: 0, hl: len / 2, hw: PIER.hw, h: () => PIER.y, tol: .6 });
    surface({ name: "cabeça do trapiche", cx: PIER.x1 - 6, cz: PIER.z, ang: 0, hl: 6, hw: PIER.head, h: () => PIER.y, tol: .6 });
    for (const [key, x, z] of [["jetski", -70, 5.5], ["lancha", -48, 7.5], ["luxury-motor-yacht", -20, 11],
      ["red-speedboat", -52, -6.5], ["iate", -24, -9]]) {
      if (catalog[key]) parked.push({ key, x: PIER.x1 + x, z: PIER.z + z, yaw: Math.PI / 2, near: 260, v: null });
    }

    // ---------------------------------------------------------------- malhas
    const mats = {
      shell: new Material({ vertexColors: true, roughness: .62, metalness: .04 }),
      solid: lit(new Material({ vertexColors: true, roughness: .7, metalness: .02 }), .34),
      gold: new Material({ vertexColors: true, roughness: .36, metalness: .38, emissive: 0x241a06 }),
      glass: new Material({ vertexColors: true, roughness: .04, metalness: .35, transparent: true, opacity: .26, depthWrite: false }),
      glow: new Basic({ vertexColors: true, toneMapped: false }),
      books: new Material({ map: bookTexture(world), roughness: .78 }),
      wine: new Material({ map: wineTexture(world), roughness: .5 }),
      water: window.MTAAgua?.pool(new Material({ vertexColors: true, roughness: .05, metalness: .1, transparent: true, opacity: .88 })) ?? new Material({ vertexColors: true, roughness: .05, metalness: .1, transparent: true, opacity: .88 }),
      leaf: new Material({ vertexColors: true, roughness: .85 }),
    };
    // iluminação interna: a cor de cada superfície interna soma um brilho próprio (luz ambiente da casa)
    function lit(material, k) {
      material.onBeforeCompile = shader => {
        shader.fragmentShader = shader.fragmentShader.replace("#include <emissivemap_fragment>",
          "#include <emissivemap_fragment>\n#ifdef USE_COLOR\ntotalEmissiveRadiance += vColor.rgb * " + k.toFixed(2) + ";\n#endif");
      };
      material.customProgramCacheKey = () => "mansao-interior-" + k;
      return material;
    }
    const meshes = [];
    const emit = (builder, material, name, shadow = true) => {
      if (!builder.n) return null;
      const mesh = new Mesh(builder.build(), material);
      mesh.name = name; mesh.castShadow = shadow; mesh.receiveShadow = true;
      root.add(mesh); meshes.push(mesh); return mesh;
    };
    for (const [key, builder] of Object.entries(parts)) emit(builder, mats[key], "Mansão · " + key, key === "shell" || key === "gold");
    if (!ILHA) emit(lane, mats.shell, "Mansão · acesso e jardim", false);
    emit(pier, mats.shell, "Mansão · trapiche", true);
    const glowMesh = meshes.find(m => m.name === "Mansão · glow");

    // ---------------------------------------------------------------- câmera e cômodos
    const trace = (eye, forward, distance) => window.MTAArchitecture?.traceCamera(cameraBoxes, eye, forward, distance) ?? distance;
    LEVELS.forEach((L, i) => rooms?.push({ x: X, z: Z, c: 1, s: 0, hx: W - .3, hz: D - .3, y0: Y0 + L.y - .08,
      y1: Y0 + levelTop(i) - SLAB + .04, gf: Y0 + levelTop(i), name: "Mansão dos Açores · " + L.name }));
    function cameraBounds(point) {
      const x = point.x - X, z = point.z - Z, y = point.y - Y0;
      if (Math.abs(x) > W - .2 || Math.abs(z) > D - .2) return null;
      for (let i = 0; i < LEVELS.length; i++) {
        const L = LEVELS[i], top = levelTop(i) - SLAB;
        if (y >= L.y - .3 && y < top - .1) return { floor: Y0 + L.y, ceiling: Y0 + top - .12, trace };
      }
      return null;
    }

    // ---------------------------------------------------------------- elevador
    const stops = [...LEVELS.map(L => ({ name: L.name, y: L.y })), { name: "Cobertura · Heliponto e piscina", y: ROOF }]
      .map(s => ({ ...s, x: X, z: Z - 10.2, yaw: 0, y: Y0 + s.y }));
    const lift = document.createElement("dialog");
    lift.setAttribute("aria-label", "Elevador da Mansão dos Açores");
    lift.style.cssText = "max-width:min(88vw,420px);padding:20px;border:1px solid #c9a24a;border-radius:14px;background:#14213d;color:#fff;font:16px system-ui";
    const liftTitle = document.createElement("h2"); liftTitle.textContent = "Elevador · Mansão dos Açores"; liftTitle.style.margin = "0 0 10px";
    lift.append(liftTitle);
    for (const stop of stops) {
      const button = document.createElement("button");
      button.type = "button"; button.className = "chip"; button.textContent = stop.name;
      button.style.cssText = "display:block;width:100%;text-align:left;margin-top:6px";
      button.onclick = () => { lift.close(); move(stop); notify(stop.name, 2); };
      lift.append(button);
      footPoints.push({ ...stop, range: 1.4, rise: .7, label: "Elevador da mansão", use() { world.releaseControls(); if (!lift.open) lift.showModal(); } });
    }
    lift.addEventListener("close", () => world.focusGame());
    document.body.append(lift);

    // ---------------------------------------------------------------- garagem: todos os carros
    const garage = document.createElement("dialog");
    garage.setAttribute("aria-label", "Garagem da Mansão dos Açores");
    garage.style.cssText = lift.style.cssText;
    const gTitle = document.createElement("h2"); gTitle.textContent = "Garagem da mansão"; gTitle.style.margin = "0 0 10px";
    const select = document.createElement("select"); select.setAttribute("aria-label", "Escolha um veículo");
    select.style.cssText = "width:100%;min-height:40px;border-radius:7px;font:inherit";
    const groups = [["Fórmula 1", ([, v]) => v.formula], ["Supercarros e esportivos", ([, v]) => ["super", "sport", "conv"].includes(v.kind)],
      ["Motos", ([, v]) => v.kind === "moto"], ["Outros carros", ([, v]) => !["boat", "heli", "jet", "tank"].includes(v.kind)]];
    const used = new Set();
    for (const [label, test] of groups) {
      const group = document.createElement("optgroup"); group.label = label;
      for (const entry of Object.entries(catalog).filter(([key]) => !window.MTAAposentados?.has(key))) {
        if (used.has(entry[0]) || !test(entry)) continue;
        used.add(entry[0]);
        const option = document.createElement("option"); option.value = entry[0]; option.textContent = entry[1].name ?? entry[0]; group.append(option);
      }
      if (group.children.length) select.append(group);
    }
    const row = document.createElement("div"); row.style.cssText = "display:flex;gap:8px;margin-top:12px";
    const pull = document.createElement("button"), close = document.createElement("button");
    for (const b of [pull, close]) { b.type = "button"; b.className = "chip"; row.append(b); }
    pull.textContent = "Retirar veículo"; close.textContent = "Fechar";
    const feedback = document.createElement("output"); feedback.style.cssText = "display:block;margin-top:8px;min-height:18px";
    garage.append(gTitle, select, row, feedback); document.body.append(garage);
    close.onclick = () => garage.close();
    garage.addEventListener("close", () => world.focusGame());
    const bay = { x: X - 18, z: Z - 6 };
    let issued = null;
    pull.onclick = () => {
      const key = select.value;
      if (traffic.cars.some(car => car !== issued && Math.hypot(car.pos.x - bay.x, car.pos.z - bay.z) < 4.7)) { feedback.textContent = "A vaga do pátio está ocupada."; return; }
      if (Math.hypot(player.pos.x - bay.x, player.pos.z - bay.z) < 3) { feedback.textContent = "Afaste-se da vaga do pátio."; return; }
      if (issued && traffic.cars.includes(issued) && !issued.driver) traffic.removeCar(issued);
      issued = traffic.addCar(key, bay.x, bay.z, -Math.PI / 2, { persistent: true });
      garage.close(); notify((catalog[key]?.name ?? key) + " está no pátio de chegada, a oeste da mansão.", 3);
    };
    footPoints.push({ x: X - 3.2, y: Y0, z: Z - 7.4, range: 1.8, rise: .9, label: "Garagem da mansão · escolher carro",
      use() { feedback.textContent = ""; world.releaseControls(); if (!garage.open) garage.showModal(); } });

    // ---------------------------------------------------------------- arsenal, leitura e descanso
    footPoints.push(
      { x: X, y: Y0 + arsenal, z: Z - 6.3, range: 2.2, rise: .9, label: "Arsenal · recarregar armas e vida", use() {
        const combat = window.__mtaDebug?.combat;
        if (combat?.gun) { combat.ammo = combat.gun.mag; combat.reload = 0; }
        player.health = 100; checkpoint?.();
        notify("Arsenal: armas recarregadas e vida cheia.", 2.6);
      } },
      { x: X + 4.2, y: Y0 + LEVELS[1].y, z: Z + 2, range: 2.6, rise: .9, get label() { return "Ler um livro na biblioteca"; }, use() {
        const books = ["Dom Casmurro", "Grande Sertão: Veredas", "Capitães da Areia", "Memórias Póstumas de Brás Cubas", "O Cortiço", "Iracema", "Vidas Secas"];
        player.health = Math.min(100, player.health + 15);
        notify("Leu um capítulo de \"" + books[Math.floor(Math.random() * books.length)] + "\". +15 de vida.", 3);
      } },
      { x: X + 5.5, y: Y0 + arsenal, z: Z + 7, range: 2.2, rise: .9, label: "Descansar na suíte", use() {
        player.health = 100; checkpoint?.(); notify("Descansou na suíte com vista para o mar. Jogo salvo.", 2.8);
      } },
      { x: X - .5, y: Y0 + LEVELS[4].y, z: Z - 4, range: 2.6, rise: .9, label: "Assistir a um filme com a Deise", use() {
        player.health = 100; notify("Sessão da Deise: pipoca, filme e vida cheia.", 3);
      } },
      { x: X + 8.5, y: Y0 + LEVELS[5].y, z: Z + 5.6, range: 2.2, rise: .9, label: "Relaxar na jacuzzi", use() {
        player.health = 100; notify("Jacuzzi com vista para o mar dos Açores. Vida cheia.", 3);
      } }
    );
    mapPoints.push({ id: "mansao-acores", label: "Mansão dos Açores", icon: "M", x: X, z: Z, color: "#e0bd6a", size: 6, edge: true, arrival: 14 });

    // ---------------------------------------------------------------- Deise e os cães
    const deiseHome = { x: X + 11, y: Y0 + sala, z: Z + 2.2 };
    const deise = { actor: null, x: deiseHome.x, z: deiseHome.z, yaw: Math.PI / 2, t: 0, wave: 0, greeted: false, styled: false };
    const deiseLines = [
      "Deise: Oi, amor! Olha essa vista hoje.",
      "Deise: Os maltês e as lulus já comeram, fica tranquilo.",
      "Deise: Vai pilotar a Ferrari de novo? Volta pra jantar, hein.",
      "Deise: Te amo! Cuidado lá na rua.",
      "Deise: Separei um livro novo pra ti na biblioteca.",
      "Deise: Bora ver o pôr do sol no trapiche?",
    ];
    let lineIndex = 0;
    footPoints.push({
      get x() { return deise.x; }, get z() { return deise.z; }, y: Y0 + sala, range: 2.4, rise: .9,
      label: "Conversar com a Deise",
      use() {
        deise.wave = 2.2;
        player.health = 100;
        notify(deiseLines[lineIndex++ % deiseLines.length] + " (vida cheia)", 3.6);
      },
    });
    function styleDeise(actor) {
      // corpo texturizado de cabelo curto (short01) pintado de loiro; roupa champanhe
      let hair = false;
      actor.root.traverse(node => {
        const material = node.material;
        if (!node.isMesh || !material || Array.isArray(material)) return;
        if (/short01|hair/i.test(material.name) && !/eyebrow|eyelash/i.test(material.name)) {
          const copy = material.clone(); copy.color.setRGB(2.4, 1.98, 1.25); node.material = copy; hair = true;
        } else if (/^skin/i.test(material.name)) {
          const copy = material.clone(); copy.color.setHex(0xf6d9c8); node.material = copy;
        } else if (/^face/i.test(material.name)) {
          const copy = material.clone(); copy.color.setRGB(2.9, 4.5, 6.1); node.material = copy;
        } else if (/business fabric|dress/i.test(material.name)) {
          const copy = material.clone(); copy.map = null; copy.color.setHex(0xf8f5ef); copy.roughness = .7; copy.needsUpdate = true; node.material = copy;
        }
      });
      if (hair && !deise.slim) {                 // silhueta mais magra
        deise.slim = true; actor.root.scale.x *= .93; actor.root.scale.z *= .93;
      }
      deise.head = actor.root.getObjectByName("head") ?? null;
      return hair;
    }
    // cabelo longo: mechas loiras presas à cabeça, caindo além dos ombros
    const hairMat = new Material({ color: 0xf4e6bd, roughness: .5, metalness: .04 });
    const silver = new Material({ color: 0xe8ecef, roughness: .2, metalness: .9 });
    const longHair = new Group(); longHair.name = "Cabelo da Deise"; longHair.visible = false; root.add(longHair);
    // loiro platinado, liso e comprido (até o meio das costas), mechas na frente dos ombros
    for (const [x, y, z, sx, sy, sz, rx, mat] of [
      [0, .06, -.025, .106, .1, .112, 0],
      [0, -.08, -.07, .104, .21, .05, .05],
      [0, -.33, -.095, .098, .16, .042, .14],
      [-.082, -.06, .0, .034, .15, .056, .02], [.082, -.06, .0, .034, .15, .056, .02],
      [-.1, -.27, .035, .034, .17, .045, -.12], [.1, -.27, .035, .034, .17, .045, -.12],
      [-.074, -.075, .045, .009, .009, .009, 0, silver], [.074, -.075, .045, .009, .009, .009, 0, silver],
      [-.074, -.1, .045, .012, .018, .012, 0, silver], [.074, -.1, .045, .012, .018, .012, 0, silver],
    ]) {
      const lock = new Mesh(sphere, mat ?? hairMat);
      lock.position.set(x, y, z); lock.scale.set(sx, sy, sz); lock.rotation.x = rx; lock.castShadow = !mat;
      longHair.add(lock);
    }
    const headPos = new world.Vector();
    function spawnDeise() {
      if (deise.actor || !makePerson) return;
      const actor = makePerson(4241, { female: true, dress: true, hat: null, shirt: 0xf8f5ef });
      actor.root.name = "Deise";
      actor.root.position.set(deise.x, deiseHome.y, deise.z);
      root.add(actor.root);
      deise.actor = actor;
    }
    const dogs = [];
    const dogHomes = [
      ["Maltês", 5.5, sala, 4.5], ["Lulu da Pomerânia", 7.2, sala, -2.5], ["Maltês", 3.6, sala, 8.2], ["Lulu da Pomerânia", 9.5, sala, 6.2],
      ["Maltês", 2.4, LEVELS[1].y, 6.5], ["Lulu da Pomerânia", -2.5, LEVELS[1].y, 2.5],
      ["Maltês", 17.5, 0, -6], ["Lulu da Pomerânia", 17.5, 0, 6],
    ];
    function spawnDogs() {
      const pets = window.MTAVida?.pets;
      if (dogs.length || !pets?.resident) return;
      for (const [breed, lx, ly, lz] of dogHomes) {
        const dog = pets.resident(breed, X + lx, Y0 + ly, Z + lz, 2.8);
        if (dog) dogs.push(dog);
      }
    }

    let welcomed = false;
    function update(dt) {
      const dx = player.pos.x - X, dz = player.pos.z - Z, distance = Math.hypot(dx, dz);
      root.visible = distance < 1700;
      // na ilha o jardim espera o relevo fino da praia carregar
      if (ILHA && !lane.pronto && distance < 260 && window.MTAIlha.cercado(X, Z)) { lane.pronto = true; jardim(); emit(lane, mats.shell, "Mansão · acesso e jardim", false); }
      if (distance < 230) { spawnDeise(); spawnDogs(); }
      if (!welcomed && distance < 40 && player.mode === "foot") { welcomed = true; notify("Mansão dos Açores · bem-vindo em casa!", 3); }
      if (distance > 90) welcomed = false;
      const actor = deise.actor;
      if (!actor) return;
      actor.root.visible = distance < 260;
      if (!actor.root.visible) return;
      if (!deise.styled) deise.styled = styleDeise(actor);
      deise.t += dt;
      const close = Math.hypot(player.pos.x - deise.x, player.pos.z - deise.z) < 6 && Math.abs(player.pos.y - deiseHome.y) < 2;
      if (close && !deise.greeted) { deise.greeted = true; deise.wave = 2.4; notify("Deise: Oi, amor! Chegou cedo hoje.", 3); }
      if (!close && Math.hypot(player.pos.x - deise.x, player.pos.z - deise.z) > 30) deise.greeted = false;
      let speed = 0;
      if (close) {
        const target = Math.atan2(player.pos.x - deise.x, player.pos.z - deise.z);
        let diff = ((target - deise.yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
        deise.yaw += diff * Math.min(1, dt * 4);
      } else {
        // passeia devagar junto ao vidro, olhando o mar
        const phase = Math.sin(deise.t * .16);
        const nz = deiseHome.z + phase * 3.2;
        speed = Math.abs(nz - deise.z) / Math.max(dt, 1e-3);
        if (speed > .05) deise.yaw = Math.atan2(0, nz - deise.z);
        else deise.yaw += (Math.PI / 2 - deise.yaw) * Math.min(1, dt * 1.5);
        deise.z = nz;
      }
      deise.wave = Math.max(0, deise.wave - dt);
      actor.root.position.set(deise.x, deiseHome.y, deise.z);
      actor.root.rotation.set(0, deise.yaw, 0);
      actor.pose(dt, { mode: deise.wave > 0 ? "wave" : speed > .05 ? "walk" : "idle", speed: deise.wave > 0 ? 0 : Math.min(.6, speed) });
      if (deise.head && deise.longHair) {
        actor.root.updateMatrixWorld(true);
        deise.head.getWorldPosition(headPos);
        longHair.visible = true;
        longHair.position.copy(headPos).add({ x: 0, y: deise.hairLift ?? .0, z: 0 });
        longHair.rotation.set(0, deise.yaw, 0);
      }
    }

    return { footPoints, cameraBounds, update, center: { ...C }, stops, deise, dogs, pier: PIER };
  }

  return Object.freeze({ prepare, mount, center: C, levels: LEVELS, roof: ROOF });
})();
