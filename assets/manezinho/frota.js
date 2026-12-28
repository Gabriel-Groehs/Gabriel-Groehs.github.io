/* Manezinho TA — modelos originais da frota e embarcações da Ilha. */
window.MTAFleet = (() => {
  "use strict";

  const colors = {
    street: [0x972c31, 0x48515d, 0x223e5c, 0xd4d8dc, 0x17191e],
    ltz: [0xf6f4f1, 0xaebcc4, 0x282e35, 0x155a78, 0x8e273c, 0xa48758, 0x3c695e, 0x675386, 0x236293, 0xb6a9a2],
    ferrari458: [0xad151c, 0xf3ad2b, 0xecebea, 0x292b37, 0x115983, 0xd8742c, 0x632840, 0x438074, 0x8b949d, 0xca603d, 0x363963, 0xbfac82],
    gt3: [0xe8eaed, 0x1d5c92, 0xcc3343, 0x9fa72c, 0xd8aa31, 0x46576e, 0x42444a],
    skyline: [0x175ba5, 0xd4d9db, 0x3e2c60, 0xa7b4bf, 0x23272e, 0x526a64],
    regera: [0x26786e, 0x7f233f, 0x163f72, 0xc9d1da, 0xc18f42, 0x24262b],
    mintMuscle: [0xb9bdc2],
    muscleCoupe: [0xe46624, 0x9d292c, 0x326186, 0x252831, 0x7f813b, 0xcdd1d5],
    grandTourer: [0x6e2439, 0x254760, 0x397767, 0x262931, 0xbca488, 0xceced3],
    sportSedan: [
      0x858d97, 0x215575, 0xdad7d2, 0x932e36, 0x23262d, 0x396159,
      0xc5cbd2, 0x174b87, 0x63293d, 0x58a4a8, 0x977762, 0x514664,
    ],
    midSupercar: [
      0xf3c329, 0xc2262e, 0xef6c22, 0x236ba1, 0xc6ccd3, 0x442b62,
      0xf3f0ed, 0x212229, 0x62ae3c, 0x167c75, 0x933560, 0xd3a569,
    ],
    muscle: [0xf8ae25, 0xc83732, 0x212329, 0x414b60, 0xd8dbe2, 0x71846a],
    super: [0x95a93d, 0xf27729, 0xe4ba36, 0xa02731, 0x292b37, 0xe6e5df],
    truck: [0x65746a, 0x29485d, 0xddd9cb, 0x9f5532, 0x4e5057, 0x262b2f],
  };

  // Dimensions are in meters. Cab points are fractions of overall length.
  const fascia = {
    cruze: { nose: .83, tail: .89, grille: .48, lamp: "swept", rear: "swept" },
    eq: { nose: .9, tail: .94, grille: .63, lamp: "swept", rear: "swept" },
    compass: { nose: .92, tail: .93, grille: .59, slots: 7, lamp: "square", rear: "square" },
    camaro: { nose: .96, tail: .92, grille: .85, lamp: "square", rear: "round" },
    mustang: { nose: .91, tail: .89, grille: .69, lamp: "triple", rear: "triple" },
    raptor: { nose: .96, tail: .96, grille: .83, lamp: "bracket", rear: "bracket", offroad: true },
    ranger: { nose: .94, tail: .95, grille: .78, lamp: "bracket", rear: "bracket", offroad: true },
    aventador: { nose: .72, tail: .86, grille: .64, lamp: "fork", rear: "fork" },
    huracan: { nose: .79, tail: .89, grille: .57, lamp: "swept", rear: "line" },
    urus: { nose: .87, tail: .89, grille: .79, lamp: "fork", rear: "line" },
    ferrari: { nose: .77, tail: .88, grille: .58, lamp: "swept", rear: "round" },
    ferrari_458: { nose: .77, tail: .88, grille: .58, lamp: "swept", rear: "round" },
    regera: { nose: .80, tail: .89, grille: .64, lamp: "swept", rear: "line" },
    porsche: { nose: .81, tail: .88, grille: .64, lamp: "round", rear: "line" },
    porsche_cayman: { nose: .83, tail: .85, grille: .62, lamp: "round", rear: "swept" },
    skyline: { nose: .94, tail: .93, grille: .62, lamp: "square", rear: "round" },
    audi: { nose: .92, tail: .9, grille: .72, lamp: "swept", rear: "line" },
    bmw: { nose: .91, tail: .91, grille: .52, slots: 2, lamp: "bracket", rear: "swept" },
    mercedes: { nose: .91, tail: .86, grille: .63, slots: 9, lamp: "swept", rear: "line" },
  };

  const cars = [
    // key, badge shown in-game, base physics class, fascia, length, width, height,
    // wheelbase, wheel radius, kg, acceleration, top speed (m/s), paint, rear wing.
    ["cruze", "Chevrolet Cruze · sedã", "garoupa", "cruze", 4.60, 1.79, 1.48, 2.68, .322, 1390, 12.5, 48, "street"],
    ["cruze_ltz_2014", "Chevrolet Cruze LTZ 2014 · com faixas", "garoupa", "cruze", 4.60, 1.797, 1.475, 2.685, .3285, 1427, 12.5, 54, "ltz"],
    ["equinox", "Chevrolet Equinox · SUV", "marlim", "eq", 4.65, 1.84, 1.66, 2.73, .36, 1640, 13.6, 51, "street"],
    ["compass", "Jeep Compass · SUV", "marlim", "compass", 4.40, 1.82, 1.64, 2.64, .35, 1570, 13.2, 49, "truck"],
    ["camaro_ss", "Chevrolet Camaro SS · V8", "tubarao", "camaro", 4.84, 1.92, 1.38, 2.85, .365, 1760, 20, 72, "muscle"],
    ["mint_muscle", "Modern Muscle Car", "tubarao", "camaro", 4.90, 1.98, 1.46, 2.86, .345, 1660, 19, 73, "mintMuscle"],
    ["muscle_coupe", "Muscle Coupe", "tubarao", "camaro", 4.87, 1.96, 1.37, 2.79, .355, 1700, 21, 76, "muscleCoupe"],
    ["grand_tourer", "Grand Tourer", "tubarao", "mercedes", 4.78, 1.94, 1.33, 2.80, .360, 1630, 21, 78, "grandTourer"],
    ["vinish_sport_sedan", "Sport Sedan", "garoupa", "audi", 4.81, 1.94, 1.45, 2.86, .345, 1640, 16.5, 64, "sportSedan"],
    ["vinish_supercar", "Mid-Engine Supercar", "espadarte", "ferrari", 4.46, 1.98, 1.16, 2.64, .343, 1470, 25, 86, "midSupercar", .22],
    ["camaro_z28", "Chevrolet Camaro Z/28 · pista", "tubarao", "camaro", 4.85, 1.94, 1.36, 2.85, .35, 1740, 22, 77, "muscle", .09],
    ["f150_raptor", "Ford F-150 Raptor · 4×4", "siri", "raptor", 5.91, 2.20, 2.03, 3.70, .444, 2680, 15, 47, "truck"],
    ["huracan", "Lamborghini Huracán · V10", "espadarte", "huracan", 4.57, 1.93, 1.17, 2.62, .354, 1500, 27, 87, "super", .07],
    ["urus", "Lamborghini Urus SE · SUV", "marlim", "urus", 5.123, 2.022, 1.638, 3.003, .39, 2500, 21, 81, "super"],
    ["ferrari_458", "Ferrari 458 · conversível", "espadarte", "ferrari_458", 4.527, 1.937, 1.213, 2.65, .35, 1485, 25, 87, "ferrari458"],
  ];

  const moorings = [
    ["pirata_escuna", -124, 49, -Math.PI / 2, 0x683f29],
    ["pirata_brigue", -210, -261, -Math.PI / 2, 0x332d29],
    // Frota de galeões no canal, em água funda e longe dos outros barcos.
    ["pirata_brigue", -250, -221, -Math.PI / 2, 0x332d29],
    ["pirata_brigue", -170, -221, -Math.PI / 2, 0x4a3426],
    ["pirata_brigue", -290, -261, -Math.PI / 2, 0x332d29],
    ["pirata_brigue", -210, -181, -Math.PI / 2, 0x3b2f2a],
    ["pirata_brigue", -250, -341, -Math.PI / 2, 0x332d29],
    ["pirata_escuna", 628, -1539, Math.PI, 0x753e2e],
  ];

  function register(catalog) {
    for (const [key, name, baseKey, design, length, width, height,
      wheelbase, radius, mass, accel, top, palette, wing = 0] of cars) {
      const base = catalog[baseKey];
      const lift = Math.max(0, radius - base.wr);
      const belt = (base.yb / base.H) * height + lift * .25;
      catalog[key] = {
        ...base, name, model: key,
        muscle: false, jdm: false, gtr: false, wedge: false,
        L: length, Wd: width, H: height, yb: belt,
        wb: wheelbase, wr: radius, mass, accel, top,
        seat: { ...base.seat, y: base.seat.y + lift },
        colors: colors[palette],
        customBody: { ...fascia[design], design, wing },
        paintClearcoat: true,
      };
    }
    for (const key of ["tubarao", "marlim", "bernuncia", "taxi", "berbigao"]) {
      catalog[key].legacyPaint = true;
    }
    catalog.formula_ilha = {
      ...catalog.espadarte, name: "Fórmula da Ilha · monoposto", formula: true,
      L:5.5, Wd:2.01, H:.95, wb:3.6, wr:.36, mass:800, accel:23, brake:28, top:80, steer:.53,
      seat:{x:0,y:.44,z:.36,s:.65}, colors:[0x1d51a0], detailRange:18,
    };
    for(const team of garageFormulas)catalog[team.key]={...catalog.formula_ilha,
      name:team.key==="formula_ouro"?"Fórmula dourado":`Fórmula · ${team.name}`,colors:[team.primary],livery:team};
    {
      // A viatura agora é o Grand Tourer branco; mantém sirene, polícia e comportamento da viatura.
      const gt = catalog.grand_tourer;
      Object.assign(catalog.viatura, { L: gt.L, Wd: gt.Wd, H: gt.H, yb: gt.yb, wb: gt.wb, wr: gt.wr,
        seat: { ...gt.seat }, mirrorWidth: 2.08, colors: [0xf4f3ef], detailRange: 17 });
    }
    catalog.viatura_classica = {
      ...catalog.viatura,
      name: "Viatura da Polícia da Ilha · clássica",
      legacyPaint: true,
    };
    catalog.cruze_ltz_2014.mirrorWidth = 2.098;
    catalog.cruze_ltz_2014.headlightGlow = .80;
    catalog.cruze_ltz_2014.detailRange = 20;
    Object.assign(catalog.ferrari_458, {
      seat: { x:.365, y:.265, z:-.055, s:.590 }, detailRange: 9, headlightGlow: .79,
    });
    Object.assign(catalog.mint_muscle, { mirrorWidth: 2.12, detailRange: 17 });
    Object.assign(catalog.muscle_coupe, { mirrorWidth: 2.11, detailRange: 17 });
    Object.assign(catalog.grand_tourer, { mirrorWidth: 2.08, detailRange: 17 });
    Object.assign(catalog.vinish_sport_sedan, { mirrorWidth: 2.10, detailRange: 17 });
    Object.assign(catalog.vinish_supercar, {
      mirrorWidth: 2.15, detailRange: 17, seat: { x: .35, y: .265, z: .02, s: .59 },
    });
    catalog.boeing_737 = {
      ...catalog.tecoteco, name: "Boeing 737 · jato comercial", prop: false, airliner: true,
      L: 35, Wd: 3.8, H: 11.1, wb: 11.7, wr: .475,
      mass: 42000, accel: 9.6, top: 105, brake: 18, steer: .44, engine: .83, tough: 3.5,
      stall: 28, vr: 35, cam: 35,
      seat: { x: .62, y: 4.15, z: 12.3, s: .78 },
      colors: [0xf7f5f0],
    };
    catalog.jumbo_ilha = {
      ...catalog.boeing_737, name: "Jumbo da Ilha · quadrimotor", jumbo: true,
      L: 48.3, Wd: 5.25, H: 13.6, wb: 16.1, wr: .655,
      mass: 71600, accel: 8.8, top: 102, brake: 17, steer: .37, cam: 45,
      seat: { x: .85, y: 5.72, z: 16.97, s: .78 },
    };
    catalog.pirata_escuna = {
      ...catalog.traineira, name: "Escuna Pirata da Ilha", model: "pirata_escuna",
      pirate: 2, L: 15.8, Wd: 4.5, H: 9, mass: 18500, accel: 3.1,
      top: 11.5, brake: 3.8, steer: .48, cam: 21,
      seat: { x: .54, y: 1.9, z: -4.6, s: .86 },
      colors: [0x683f29, 0x753e2e, 0x4a3429],
    };
    catalog.pirata_brigue = {
      ...catalog.traineira, name: "Galeão Corsário das Baías", model: "pirata_brigue",
      pirate: 3, L: 22, Wd: 6.15, H: 13, mass: 36000, accel: 2.6,
      top: 10.4, brake: 3.2, steer: .36, cam: 28,
      seat: { x: .48, y: 2.4, z: -7.4, s: .88 },
      colors: [0x332d29, 0x53372c],
    };
    catalog.bicicleta_urbana = {
      ...catalog.bicicleta, name: "Bicicleta urbana · quadro de aço",
      mass: 91, top: 10.5, colors: [0x40395b, 0x4b746d, 0xab4f3c, 0xbca58c],
    };
    catalog.patinete = {
      ...catalog.bicicleta, name: "Patinete elétrico urbano", bike: false, scooter: true,
      L: 1.19, Wd: .48, H: 1.15, yb: .48, wb: .87, wr: .126,
      mass: 94, accel: 4.8, top: 7.5, brake: 10, grip: 8.5, steer: .85,
      engine: .06, cam: 4.9, seat: { x: 0, y: .815, z: -.13, s: .86 },
      colors: [0x5b646a, 0x4e807b, 0x615184, 0xe2973d],
    };
    // Plano 48h: jet ski, cruiser V-twin e viaturas de emergência.
    catalog.jetski = {
      ...catalog.lancha, name: "Jet ski Tainha 300 · 3 lugares", model: "jetski", customHull: "jetski",
      speed: true, L: 3.35, Wd: 1.22, H: 1.15, yb: .62, wb: 2.1, mass: 420,
      accel: 27, top: 37, brake: 13, grip: 1.9, steer: 1.3, engine: 2.6, tough: 1.2,
      seat: { x: 0, y: .66, z: -.42, s: .86 }, cam: 7.2,
      colors: [0xf2f2ee, 0xe8452c, 0x1f8fd0, 0xf2c230, 0x21252b, 0x2fb48a],
    };
    catalog.harley = {
      ...catalog.gaivota, name: "Harley-Davidson Fat Boy · cruiser V-twin", sport: false, cruiser: true,
      L: 2.42, Wd: .96, H: 1.12, yb: .72, wb: 1.66, wr: .345, mass: 317,
      accel: 17, top: 52, brake: 27, grip: 10.5, steer: .55, engine: 1.05, tough: 1.2,
      seat: { x: 0, y: .78, z: -.2, s: .86 }, cam: 6.4,
      colors: [0x111214, 0x5e0d12, 0x1d2d44, 0xc9ccd1, 0x2d3a2c, 0xd9d4c7],
    };
    catalog.bombeiros = {
      ...catalog.caminhao, name: "Auto Bomba dos Bombeiros", army: false, tarp: false, fire: true,
      tough: 7, top: 34, accel: 10, colors: [0xc41d18],
    };
    catalog.samu = {
      ...catalog.bernuncia, name: "Ambulância do SAMU 192", ambulance: true, tough: 2.2,
      colors: [0xf4f4f1],
    };
    // The selected F-150 and supercars have already copied these base physics classes.
    delete catalog.siri;
    delete catalog.espadarte;
    window.MTAExpansion?.register(catalog);
    return catalog;
  }

  const preferredTraffic = {
    grand_tourer: 60, muscle_coupe: 70, mint_muscle: 60, ferrari_458: 70,
    cruze_ltz_2014: 60, vinish_sport_sedan: 60, vinish_supercar: 60,
    // na Ilha real há o dobro de Ferraris
    ...(new URLSearchParams(location.search).has("ilha") ? { ferrari_458: 140 } : {}),
    // Os carros-vitrine da expansão ficam só no estacionamento (locais.js), fora do trânsito.
  };
  const featuredPaint = {
    grand_tourer: 0x6e2439, muscle_coupe: 0xe46624, mint_muscle: 0xb9bdc2,
    ferrari_458: 0xad151c, cruze_ltz_2014: 0xf6f4f1,
    vinish_sport_sedan: 0x858d97, vinish_supercar: 0xf3c329,
  };

  function choosePaint(key, palette, random) {
    const featured = palette.indexOf(featuredPaint[key]);
    if (featured < 0 || palette.length < 2) return palette[Math.floor(random * palette.length)];
    const probability = .72;
    if (random < probability) return palette[featured];
    const other = Math.min(palette.length - 2, Math.floor((random - probability) / (1 - probability) * (palette.length - 1)));
    return palette[other < featured ? other : other + 1];
  }
  const secondaryTraffic = {
    camaro_ss: 30, cruze: 15, golfinho: 15, huracan: 20,
    robalo: 15, tubarao: 10, moreia: 10, bernuncia: 5, berbigao: 5, garoupa: 5,
    taxi: 5, onibus: 5, marlim: 5, equinox: 5, viatura_classica: 5,
  };

  function normalizeTraffic(pool) {
    const total = pool.reduce((sum, [, weight]) => sum + weight, 0);
    return pool.map(([key, weight]) => [key, weight / total]);
  }

  function traffic(regular, premium) {
    regular.push(["compass", 1.25], ["camaro_z28", .23], ["f150_raptor", .72],
      ["urus", .22], ["harley", .55]);
    premium.push(["f150_raptor", .45], ["urus", .82]);
    for (const key of window.MTAExpansion?.publicRoad??[]) {
      regular.push([key, .7]);
      premium.push([key, .45]);
    }
    const favorites = Object.entries(preferredTraffic);
    return [regular, premium].map(pool => {
      const extras = pool.filter(([key]) =>
        !Object.hasOwn(preferredTraffic, key) && !Object.hasOwn(secondaryTraffic, key));
      const others = [...Object.entries(secondaryTraffic), ...normalizeTraffic(extras)];
      // Todos os demais veículos dividem uma ocorrência.
      pool.splice(0, pool.length, ...favorites, ...normalizeTraffic(others));
      return [...favorites, ...normalizeTraffic(others.filter(([key]) => key !== "onibus"))];
    });
  }


  // Stations describe the body from tail to nose: length, width, shoulder and crown.
  const sportBodies = {
    porsche: {
      cabin: [.43,.028,-.30,-.79], glass: [.77,.73,.79,.62], round: .186, porsche: true,
      stations: [[-1,.826,.542,.014],[-.89,.947,.589,.050],[-.65,1.029,.649,.040],
        [-.20,.977,.629,.028],[.24,.932,.615,.026],[.53,1.004,.644,-.049],[.76,1.003,.593,-.078],[1,.815,.456,.012]],
    },
    porsche_cayman: {
      cabin: [.36,.010,-.41,-.805], glass: [.745,.70,.75,.57], round: .213, porsche: true,
      stations: [[-1,.782,.535,.018],[-.865,.908,.597,.041],[-.59,1.032,.640,.035],
        [-.25,.924,.613,.039],[.20,.932,.608,.032],[.55,1.015,.625,-.038],[.80,.956,.565,-.053],[1,.822,.451,.024]],
      intake: [[-.23,.43],[-.426,.91],[-.462,.88],[-.443,.20],[-.37,.16],[-.29,.29]],
    },
    regera: {
      cabin: [.434,.146,-.265,-.715], glass: [.784,.706,.865,.638], round: .276, canopy: true,
      stations: [[-1,.857,.553,.024],[-.86,.991,.618,.035],[-.58,1.035,.676,.035],
        [-.23,.944,.643,.062],[.24,.940,.619,.029],[.54,1.031,.683,-.042],[.78,.967,.593,-.048],[1,.806,.425,.025]],
      intake: [[-.18,.495],[-.375,.889],[-.437,.884],[-.486,.335],[-.401,.222],[-.27,.278]],
    },
    aventador: {
      cabin: [.49,.17,-.22,-.75], glass: [.67,.71,.80,.66], round: .248,
      stations: [[-1,.83,.55,.026],[-.86,.98,.61,.042],[-.57,1.022,.694,.024],
        [-.21,.936,.650,.028],[.26,.926,.613,.037],[.55,1.023,.666,-.019],[.78,.976,.566,-.019],[1,.758,.421,.022]],
      intake: [[-.22,.54],[-.45,.91],[-.491,.89],[-.475,.25],[-.29,.26]],
    },
    ferrari: {
      cabin: [.39,.04,-.31,-.80], glass: [.74,.705,.80,.59], round: .228,
      stations: [[-1,.782,.564,.037],[-.845,.932,.644,.068],[-.57,1.026,.693,.035],
        [-.20,.921,.615,.052],[.24,.919,.605,.060],[.58,1.017,.646,-.010],[.82,.939,.566,-.028],[1,.767,.459,.029]],
      intake: [[-.12,.58],[-.37,.89],[-.48,.88],[-.47,.47],[-.31,.36]],
    },
    skyline: {
      cabin: [.395,.034,-.415,-.748], glass: [.805,.769,.835,.698], round: .111, skyline: true,
      stations: [[-1,.908,.608,.020],[-.88,.981,.644,.036],[-.62,1.030,.664,.030],[-.24,.973,.648,.031],
        [.22,.955,.630,.046],[.56,1.018,.635,.039],[.815,.989,.603,.029],[1,.900,.542,.022]],
    },
    audi: {
      cabin: [ .46, .09, -.35, -.82 ], glass: [.80, .73, .80, .65], round: .113,
      stations: [[-1,.820,.593,.033],[-.85,.936,.628,.056],[-.59,1.011,.647,.058],
        [-.17,.960,.628,.043],[.27,.956,.622,.048],[.60,1,.604,.037],[.85,.938,.557,.058],[1,.849,.503,.034]],
    },
    bmw: {
      cabin: [ .37, -.075, -.40, -.77 ], glass: [.80, .72, .80, .69], round: .095,
      stations: [[-1,.865,.613,.033],[-.85,.955,.637,.042],[-.60,1.016,.650,.052],
        [-.17,.955,.638,.046],[.28,.956,.637,.056],[.60,1.006,.628,.067],[.84,.952,.579,.066],[1,.846,.511,.040]],
    },
    mercedes: {
      cabin: [ .215, -.20, -.475, -.88 ], glass: [.76, .72, .75, .61], round: .172,
      stations: [[-1,.746,.548,.028],[-.87,.891,.600,.071],[-.59,1.018,.640,.077],
        [-.20,.938,.635,.053],[.27,.949,.613,.045],[.60,1,.587,.043],[.84,.945,.532,.064],[1,.768,.470,.039]],
    },
  };

  function sampleBody(stations, progress, field) {
    const end = stations.length - 1;
    let hi = 1;
    while (hi < end && progress > stations[hi][0]) hi++;
    const a = stations[hi - 1], b = stations[hi];
    const p = stations[Math.max(0, hi - 2)], n = stations[Math.min(end, hi + 1)];
    const interval = b[0] - a[0];
    const t = (progress - a[0]) / interval;
    const m0 = (b[field] - p[field]) / (b[0] - p[0]) * interval;
    const m1 = (n[field] - a[field]) / (n[0] - a[0]) * interval;
    return a[field] + t * (m0 + t * (3 * (b[field] - a[field]) - 2 * m0 - m1
      + t * (2 * (a[field] - b[field]) + m0 + m1)));
  }

  function surfacePolygon(builder, points, project, color, steps = 4) {
    const [origin, ...rim] = points;
    for (let i = 1; i < rim.length; i++) {
      const a = rim[i - 1], b = rim[i];
      const pointAt = (u, v) => project(
        origin[0] + ((a[0] - origin[0]) * u + (b[0] - origin[0]) * v) / steps,
        origin[1] + ((a[1] - origin[1]) * u + (b[1] - origin[1]) * v) / steps);
      for (let u = 0; u < steps; u++) for (let v = 0; v < steps - u; v++) {
        const first = pointAt(u, v), second = pointAt(u + 1, v), third = pointAt(u, v + 1);
        builder.tri(first, second, third, color);
        if (u + v < steps - 1) builder.tri(second, pointAt(u + 1, v + 1), third, color);
      }
    }
  }

  function buildRoadGeometry(car, tools) {
    const { Builder, box, cyl8, cyl12, cyl16, matrix, tint } = tools;
    const paint = new Builder(), glass = new Builder(), trim = new Builder(), wheel = new Builder();
    const length = car.L, beam = car.Wd, half = length * .5;
    const roof = car.H, belt = car.yb, tire = car.wr, arch = tire + .061;
    const design = car.customBody;
    const sport = sportBodies[design.design];
    const porsche = sport?.porsche;
    const canopy = porsche || sport?.canopy;
    const refined = canopy || sport?.skyline;
    const gt3 = porsche && design.wing > 0;
    if (sport) {
      const [zFB, zFT, zRT, zRB] = sport.cabin.map(value => value * half);
      car.cab = { zFB, zFT, zRT, zRB, yr: roof };
    }
    const warmWhite = [1, 1, 1];
    const dark = tint(0x1b2025), soft = tint(0x323840), chrome = tint(0x9aa2a7);
    const plate = tint(0xd5d6cf);
    const pickup = car.kind === "pickup";
    const suv = car.kind === "suv";
    const low = car.kind === "super";
    const roofWidth = beam * (sport ? sport.glass[0] * .5 : pickup || suv ? .433 : low ? .359 : .383);
    const axles = [-car.wb * .5, car.wb * .5];
    const mix = (a, b, t) => a + (b - a) * t;
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

    function section(z) {
      const p = z / half;
      const f = Math.max(0, (Math.abs(p) - .48) / .52);
      const nearest = Math.min(...axles.map(at => Math.abs(at - z)));
      const flare = .011 * Math.exp(-((nearest / .34) ** 2));
      const width = beam * .5 * (sport ? sampleBody(sport.stations, p, 1)
        : 1 - (1 - (p > 0 ? design.nose : design.tail)) * f ** 2 + flare);
      const gt3Fender = gt3 ? .061 * Math.exp(-(((p - .665) / .184) ** 2)) : 0;
      const shoulder = sport ? roof * sampleBody(sport.stations, p, 2) + gt3Fender
        : belt - (p > 0 ? (low ? .18 : .1) : .067) * f ** 1.6;
      const crown = sport ? roof * sampleBody(sport.stations, p, 3) - gt3Fender * 1.16 : .064 * (low ? 1.1 : 1);
      const sill = Math.max(.18, tire * (pickup ? .79 : .68));
      const entry = nearest < arch ? tire + Math.sqrt(arch ** 2 - nearest ** 2) : sill;
      return { width, shoulder, sill, crown, archY: clamp(entry, sill, shoulder - .031) };
    }

    const steps = new Set();
    for (let i = 0; i <= 44; i++) steps.add(-half + length * i / 44);
    if (sport) for (const point of sport.stations) steps.add(point[0] * half);
    for (const axle of axles) {
      for (let i = 0; i <= 14; i++) {
        const z = axle + arch * Math.cos(i / 14 * Math.PI);
        if (z > -half && z < half) steps.add(z);
      }
      for (const side of [-1, 1]) if (Math.abs(axle + side * (arch + .012)) < half) {
        steps.add(axle + side * (arch + .012));
      }
    }
    const stations = [...steps].sort((a, b) => a - b);
    const sillAt = (s, q) => q < .06 ? s.archY : mix(s.archY, s.shoulder, q);
    const roundedEnd = (z, fraction) => {
      if (!sport) return z;
      const p = z / half;
      return z - Math.sign(p) * sport.round * fraction ** 2 * Math.max(0, (Math.abs(p) - .76) / .24) ** 2;
    };
    const sidePoint = (z, sign, q) => {
      const s = section(z);
      const flare = .897 + .095 * Math.sin(Math.PI * q * .82);
      return [sign * s.width * flare, sillAt(s, q), roundedEnd(z, 1)];
    };
    const deckPoint = (z, fraction) => {
      const s = section(z);
      return [
        fraction * sidePoint(z, 1, 1)[0],
        s.shoulder + s.crown * (1 - fraction ** 2),
        roundedEnd(z, fraction),
      ];
    };
    const endPoint = (sign, fraction, level, lift = 0) => {
      const z = sign * half;
      const end = section(z);
      const top = deckPoint(z, fraction);
      return [top[0] * mix(.94, 1, level), mix(end.sill, top[1], level),
        top[2] + sign * (lift - .065 * (1 - level))];
    };

    for (let i = 1; i < stations.length; i++) {
      const a = stations[i - 1], b = stations[i];
      for (const sign of [-1, 1]) {
        for (let j = 1; j <= 5; j++) {
          const lo = (j - 1) / 5, hi = j / 5;
          const p = [sidePoint(a, sign, lo), sidePoint(b, sign, lo),
            sidePoint(b, sign, hi), sidePoint(a, sign, hi)];
          paint.quad(...(sign === 1 ? p.slice().reverse() : p), warmWhite);
        }
      }
      if (sport) {
        const inner = (z, sign) => [section(z).width * .63 * sign, section(z).sill - .026, z];
        trim.quad(inner(a, -1), inner(b, -1), inner(b, 1), inner(a, 1), dark);
        trim.quad(inner(a, 1), inner(b, 1), inner(b, -1), inner(a, -1), dark);
        for (const sign of [-1, 1]) {
          const outerA = sidePoint(a, sign, 0), outerB = sidePoint(b, sign, 0);
          const edgeA = [outerA[0] * .67, outerA[1] - .025, outerA[2]];
          const edgeB = [outerB[0] * .67, outerB[1] - .025, outerB[2]];
          const archLiner = [outerA, outerB, edgeB, edgeA];
          const wall = [edgeA, edgeB, inner(b, sign), inner(a, sign)];
          trim.quad(...(sign > 0 ? archLiner : archLiner.slice().reverse()), dark);
          trim.quad(...(sign > 0 ? wall : wall.slice().reverse()), dark);
        }
      }
      // The cabin covers the center of the belt, while exposed sections form the hood and deck.
      const midpoint = (a + b) / 2;
      for (let j = 1; j <= 12; j++) {
        const left = (j - 1) / 6 - 1, right = j / 6 - 1;
        if (midpoint < car.cab.zFB && midpoint > car.cab.zRB && Math.abs(left) < .68 && Math.abs(right) < .68) continue;
        if (pickup && midpoint < car.cab.zRB && Math.abs(left) < .73 && Math.abs(right) < .73) continue;
        paint.quad(deckPoint(a, left), deckPoint(b, left),
          deckPoint(b, right), deckPoint(a, right), warmWhite);
      }
    }
    for (const side of [-1, 1]) {
      const z = side * half;
      for (let j = 1; j <= 10; j++) {
        const a = (j - 1) / 5 - 1, b = j / 5 - 1;
        const topA = deckPoint(z, a), topB = deckPoint(z, b);
        const lowA = endPoint(side, a, 0), lowB = endPoint(side, b, 0);
        const panel = [lowA, lowB, topB, topA];
        paint.quad(...(side === 1 ? panel : panel.slice().reverse()), warmWhite);
      }
    }

    const fg = car.cab.zFB, rg = car.cab.zRB;
    const fRoof = car.cab.zFT, rRoof = car.cab.zRT;
    const baseY = belt + .015;
    const glassY = roof - .059;
    const innerFront = section(fg).width * (sport ? sport.glass[2] : .86);
    const innerRear = section(rg).width * (sport ? sport.glass[3] : .86);
    const roofPoint = (z, f) => {
      const t = (z - rRoof) / (fRoof - rRoof);
      const width = sport ? mix(roofWidth * sport.glass[1] / sport.glass[0], roofWidth, t) : roofWidth;
      const shape = sport ? f ** 2 * mix(-.038, -.060, t) : 0;
      if (canopy) {
        const arch = Math.sin(Math.PI * t);
        return [f * width * (1 + .038 * arch),
          roof - .093 + .065 * (1 - f * f) + .028 * arch * (1 - .70 * f * f),
          z + f * f * mix(-.065, -.089, t)];
      }
      return [f * width, glassY + .058 * (1 - f ** 2) + shape * .21, z + shape];
    };
    const topCorner = (sign, z) => roofPoint(z, sign);
    const baseCorner = (sign, z, width) => {
      if (!canopy) return [sign * width, sport ? section(z).shoulder + .014 : baseY, z];
      const point = deckPoint(z, sign * width / sidePoint(z, 1, 1)[0]);
      point[1] += .011;
      return point;
    };
    const roofRows = canopy ? 9 : 1;
    for (let row = 0; row < roofRows; row++) {
      const back = mix(rRoof, fRoof, row / roofRows);
      const front = mix(rRoof, fRoof, (row + 1) / roofRows);
      for (let k = 1; k <= 8; k++) {
        const a = (k - 1) / 4 - 1, b = k / 4 - 1;
        paint.quad(roofPoint(back, a), roofPoint(front, a), roofPoint(front, b), roofPoint(back, b), warmWhite);
      }
    }

    const bottomFrontL = baseCorner(-1, fg, innerFront), bottomFrontR = baseCorner(1, fg, innerFront);
    const bottomRearL = baseCorner(-1, rg, innerRear), bottomRearR = baseCorner(1, rg, innerRear);
    function windscreen(edge, roofEdge, width, direction) {
      const at = (f, t) => {
        const top = roofPoint(roofEdge, f), base = baseCorner(f, edge, width);
        const curve = sport ? (1 - f * f) * .072 : 0;
        const swell = canopy ? Math.sin(Math.PI * t) * curve : curve;
        return [mix(base[0], top[0], t), mix(base[1], top[1], t) + swell * (canopy ? .55 : .38),
          mix(base[2], top[2], t) + direction * swell];
      };
      const span = sport ? 10 : 1, rows = sport ? 4 : 1;
      for (let j = 0; j < span; j++) {
        const left = -direction + direction * j * 2 / span;
        const right = -direction + direction * (j + 1) * 2 / span;
        for (let row = 0; row < rows; row++) {
          glass.quad(at(left, row / rows), at(right, row / rows),
            at(right, (row + 1) / rows), at(left, (row + 1) / rows), warmWhite);
        }
      }
    }
    windscreen(fg, fRoof, innerFront, 1);
    windscreen(rg, rRoof, innerRear, -1);

    const bar = (a, b, radius, color) =>
      trim.add(cyl8, tools.between(...a, ...b, radius), color);
    const lowerSide = (side, t) => baseCorner(side, mix(rg, fg, t), mix(innerRear, innerFront, t));
    const upperSide = (side, t) => roofPoint(mix(rRoof, fRoof, t), side);
    for (const sign of [-1, 1]) {
      const frontCorner = baseCorner(sign, fg, innerFront);
      const rearCorner = baseCorner(sign, rg, innerRear);
      const topFront = topCorner(sign, fRoof);
      const topRear = topCorner(sign, rRoof);
      if (canopy) {
        for (let i = 0; i < 8; i++) {
          const back = i / 8, front = (i + 1) / 8;
          const lowA = lowerSide(sign, back), lowB = lowerSide(sign, front);
          const highA = upperSide(sign, back), highB = upperSide(sign, front);
          const points = [lowB, highB, highA, lowA];
          if (sign < 0) points.reverse();
          glass.quad(points[0], points[1], points[2], points[3], warmWhite);
          bar(lowA, lowB, .010, dark);
          bar(highA, highB, .009, dark);
        }
        paint.add(cyl8, tools.between(...frontCorner, ...topFront, .025), warmWhite);
        paint.add(cyl8, tools.between(...rearCorner, ...topRear, .042), warmWhite);
        const divider = design.design === "regera" ? .24 : design.design === "porsche_cayman" ? .30 : .35;
        bar(lowerSide(sign, divider), upperSide(sign, divider + .045), .018, dark);
      } else {
        const points = [frontCorner, topFront, topRear, rearCorner];
        glass.quad(...(sign === 1 ? points : points.slice().reverse()), warmWhite);
        bar(frontCorner, topFront, pickup ? .042 : .026, soft);
        bar(rearCorner, topRear, .031, soft);
        bar(frontCorner, rearCorner, .014, dark);
        bar(topFront, topRear, .016, soft);
        const pillarBottom = frontCorner.map((value, axis) => mix(value, rearCorner[axis], .53));
        const pillarTop = topFront.map((value, axis) => mix(value, topRear[axis], .47));
        bar(pillarBottom, pillarTop, .019, dark);
      }
      const mirrorX = innerFront * sign;
      const mirrorY = frontCorner[1] + .087;
      if (sport?.intake || refined) {
        const mirror = [mirrorX + sign * .157, mirrorY, fg - .22];
        bar([mirrorX, mirrorY - .057, fg - .158], mirror, .015, dark);
        trim.add(cyl16, matrix(...mirror, sign * .24, .164, .097, .068, Math.PI / 2), soft);
        trim.add(cyl16, matrix(mirror[0], mirror[1], mirror[2] - .046,
          sign * .24, .133, .009, .048, Math.PI / 2), chrome);
      } else {
        trim.add(box, matrix(mirrorX * 1.15, mirrorY, fg - .14, sign * .22, .17, .083, .12), soft);
        trim.add(box, matrix(mirrorX * 1.15, mirrorY, fg - .201, sign * .22, .128, .052, .016), chrome);
      }

      const seatX = sign * beam * .20, seatZ = car.seat.z - .12;
      trim.add(box, matrix(seatX, car.seat.y - .01, seatZ, 0, beam * .236, .105, .47), soft);
      trim.add(box, matrix(seatX, car.seat.y + .27, seatZ - .24, 0, beam * .221, .52, .11, -.17), soft);
      trim.add(box, matrix(seatX, car.seat.y + .58, seatZ - .28, 0, .17, .14, .091), dark);
    }
    bar(bottomFrontL, bottomFrontR, .019, dark);
    bar(bottomRearL, bottomRearR, .017, dark);

    let steeringGeo = null, steeringPivot = null;
    if (sport) {
      const dashboardY = section(fg).shoulder - .033;
      trim.add(box, matrix(0, dashboardY, fg - .135, 0, innerFront * 1.94, .138, .255, -.105), dark);
      trim.add(box, matrix(0, dashboardY - .09, -.27, 0, .177, .18, (fg - rg) * .55), soft);
      trim.add(box, matrix(car.seat.x, dashboardY + .038, fg - .223, 0, .31, .075, .111), soft);
      trim.add(box, matrix(car.seat.x, dashboardY + .017, fg - .29, 0, .263, .025, .009), tint(0x797e76));
      steeringPivot = [car.seat.x, dashboardY - .017, Math.min(fg - .30, car.seat.z + .30)];
      bar([car.seat.x, dashboardY - .080, fg - .174], steeringPivot, .028, dark);
      const wheelBuilder = new Builder();
      const rim = [];
      for (let i = 0; i <= 16; i++) {
        const phase = i / 16 * Math.PI * 2;
        rim.push([Math.sin(phase) * .142, Math.cos(phase) * .124, 0]);
      }
      for (let i = 1; i < rim.length; i++) {
        wheelBuilder.add(cyl8, tools.between(...rim[i - 1], ...rim[i], .016), dark);
      }
      for (const spoke of [4, 8, 12]) {
        wheelBuilder.add(cyl8, tools.between(0, 0, 0, ...rim[spoke], .015), soft);
      }
      wheelBuilder.add(box, matrix(0, -.004, -.007, 0, .105, .062, .030), dark);
      steeringGeo = wheelBuilder.build();
    }

    if (pickup) {
      const bedEnd = -half + .11;
      const bedStart = rg - .13;
      trim.add(box, matrix(0, belt - .31, (bedEnd + bedStart) * .5, 0, beam * .78, .083, bedStart - bedEnd), dark);
      for (let i = -3; i <= 3; i++) {
        trim.add(box, matrix(i * beam * .102, belt - .26, (bedEnd + bedStart) * .5,
          0, .014, .022, bedStart - bedEnd - .1), soft);
      }
      trim.add(box, matrix(0, belt - .20, bedEnd, 0, beam * .78, .25, .045), soft);
    }
    for (const sign of sport ? [] : [-1, 1]) {
      const y = Math.max(.41, tire + .096);
      trim.add(box, matrix(0, y, sign * (half + .036), 0, .40, .092, .022), plate);
      trim.add(box, matrix(0, y + .04, sign * (half + .048), 0, .39, .017, .004), tint(0x244873));
    }
    const tw = refined ? (sport.canopy ? .298 : gt3 ? .293 : .272) : pickup || low || sport?.intake ? .29 : .227;
    if (refined) {
      buildSportAlloy(wheel, car, tw, tools, 32);
    } else {
      const rim = tire * .695;
      const wheelPart = (r, h, color) =>
        wheel.add(cyl16, matrix(0, 0, 0, 0, 2 * r, h, 2 * r, 0, Math.PI / 2), color);
      wheelPart(tire, tw, tint(0x1c1f23));
      wheelPart(rim, tw + .014, chrome);
      wheelPart(rim * .83, tw + .029, soft);
      const sportSpokes = { aventador: 10, huracan: 5, ferrari: 5, audi: 5, bmw: 10, mercedes: 7 };
      const spokes = sportSpokes[design.design] ?? (pickup ? 6 : design.design === "mustang" ? 5 : 9);
      for (let j = 0; j < spokes; j++) {
        const angle = j / spokes * Math.PI * 2;
        wheel.add(box, matrix(0, rim * .53 * Math.cos(angle), rim * .53 * Math.sin(angle),
          0, tw + .045, rim * .81, .027, angle), chrome);
      }
      wheelPart(rim * .26, tw + .053, soft);
    }
    if (sport) {
      addSportDetails(trim, paint, car, sport, { box, cyl8, cyl16, matrix, tint, between: tools.between }, section, sidePoint);
    } else {
      addRoadTrim(trim, car, { box, cyl8, matrix, tint });
    }

    // Weld shading normals along shared samples while keeping true panel edges.
    const geometry = paint.build();
    const pos = geometry.attributes.position, normals = geometry.attributes.normal;
    const groups = new Map();
    for (let j = 0; j < pos.count; j++) {
      const key = [pos.getX(j), pos.getY(j), pos.getZ(j)].map(v => Math.round(v * 10000)).join("/");
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(j);
    }
    for (const indices of groups.values()) {
      const originals = indices.map(j => [normals.getX(j), normals.getY(j), normals.getZ(j)]);
      for (let j = 0; j < indices.length; j++) {
        let x = 0, y = 0, z = 0;
        const [a, b, c] = originals[j];
        for (const [nx, ny, nz] of originals) {
          if (a * nx + b * ny + c * nz < .65) continue;
          x += nx;
          y += ny;
          z += nz;
        }
        const size = Math.hypot(x, y, z) || 1;
        normals.setXYZ(indices[j], x / size, y / size, z / size);
      }
    }
    const lights = sport ? sportLights(trim, car, { Builder, box, cyl16, matrix, tint }, endPoint, deckPoint)
      : buildLights(car, { Builder, box, cyl16, matrix, tint });
    const activeWing = sport?.canopy ? buildRegeraWing(car, tools, section) : null;
    const assembly = {
      paintGeo: geometry, glassGeo: glass.build(), trimGeo: trim.build(), ...lights, activeWing,
      wheelGeo: wheel.build(), tw, steeringGeo, steeringPivot,
      matteTrim: Boolean(sport?.intake || refined), curvedGlass: Boolean(refined),
    };
    if (!refined) return assembly;
    const distantWheel = new Builder();
    buildSportAlloy(distantWheel, car, tw, tools, 14);
    const wheelGeo = distantWheel.build();
    const reduce = (geometry, error, fraction) => {
      if (!roadSimplifier) return geometry;
      const reduced = geometry.clone();
      simplifyRoadBatch(reduced, error, tools, true, fraction);
      if (reduced.index.count >= geometry.index.count) {
        reduced.dispose();
        return geometry;
      }
      reduced.computeBoundingSphere();
      return reduced;
    };
    const middle = {
      ...assembly, wheelGeo,
      paintGeo: reduce(assembly.paintGeo, .020, .73),
      trimGeo: reduce(assembly.trimGeo, .026, .61),
    };
    const far = {
      ...middle,
      paintGeo: reduce(middle.paintGeo, .033, .66),
      trimGeo: reduce(middle.trimGeo, .043, .65),
    };
    return { ...assembly, lods: [assembly, middle, far] };
  }

  function buildSportAlloy(out, car, width, { cyl16, matrix, tint }, segments) {
    const radius = car.wr, rim = radius * .752;
    const skyline = car.customBody.design === "skyline";
    const regera = car.customBody.design === "regera";
    const track = car.customBody.wing > 0;
    const cayman = car.customBody.design === "porsche_cayman";
    const rubber = tint(0x181b1f), tread = tint(0x24272a), edge = tint(0x30373d);
    const alloy = tint(regera ? 0x838992 : skyline ? 0x9da7b0 : track ? 0x8e795b : cayman ? 0xabb4bd : 0xc3b7a1);
    const tau = Math.PI * 2;
    const point = (x, r, angle) => [x, r * Math.cos(angle), r * Math.sin(angle)];
    function ring(x0, r0, x1, r1, color) {
      for (let i = 0; i < segments; i++) {
        const a = i * tau / segments, b = (i + 1) * tau / segments;
        out.quad(point(x0, r0, a), point(x0, r0, b), point(x1, r1, b), point(x1, r1, a), color);
      }
    }

    const profile = segments >= 24
      ? [[-.45,.75],[-.52,.86],[-.494,.955],[-.349,1],[.349,1],[.494,.955],[.52,.86],[.45,.75]]
      : [[-.49,.75],[-.49,.947],[-.349,1],[.349,1],[.49,.947],[.49,.75]];
    for (let i = 1; i < profile.length; i++) {
      const [x0, r0] = profile[i - 1], [x1, r1] = profile[i];
      ring(width * x0, radius * r0, width * x1, radius * r1, r0 === 1 && r1 === 1 ? tread : rubber);
    }
    out.add(cyl16, matrix(0, 0, 0, 0, rim * 1.7, width * .51, rim * 1.7, Math.PI / 2), edge);
    out.add(cyl16, matrix(0, 0, 0, 0, rim * .48, width * 1.04, rim * .48, Math.PI / 2), alloy);

    const spokes = regera ? 9 : track ? 6 : 5;
    for (const side of [-1, 1]) {
      const face = width * .51 * side;
      if (side > 0) ring(face, rim * 1.04, face, rim * .89, alloy);
      else ring(face, rim * .89, face, rim * 1.04, alloy);
      const forks = skyline || regera ? [0] : [-1, 1];
      for (let i = 0; i < spokes; i++) for (const fork of forks) {
        const base = i * tau / spokes;
        const a = base + fork * .071, b = base + fork * .207 + (regera ? .118 : 0);
        const innerSpan = regera ? .141 : skyline ? .166 : .153;
        const outerSpan = regera ? .045 : skyline ? .078 : .052;
        const q = [
          point(face, rim * .23, a - innerSpan), point(face, rim * .93, b - outerSpan),
          point(face, rim * .93, b + outerSpan), point(face, rim * .23, a + innerSpan),
        ];
        if (side < 0) q.reverse();
        out.quad(q[0], q[1], q[2], q[3], alloy);
      }
    }
  }

  function addSportDetails(out, paint, car, sport, tools, section, sidePoint) {
    const { box, cyl8, cyl16, matrix, tint, between } = tools;
    const { design, wing } = car.customBody;
    const edge = car.L * .5;
    const beam = car.Wd;
    const satin = tint(0x525962), rubber = tint(0x191d22), silver = tint(0x9fa7b1);
    const exhausts = {
      porsche: [-.09, .09], porsche_cayman: [-.065, .065],
      aventador: [-.08,.08], huracan: [-.65,-.49,.49,.65],
      ferrari: [-.56,.56], regera: [-.24,.24], skyline: [.51], audi: [-.62, .62],
      bmw: [-.62, -.49, .49, .62], mercedes: [-.63, -.50, .50, .63],
    };
    for (const sign of [-1, 1]) {
      const doorEnd = car.cab.zRT * .82 + car.cab.zRB * .18;
      const doorStart = car.cab.zFB - .055;
      const behind = (doorEnd + doorStart) * .5 - .19;
      const handle = sidePoint(behind, sign, .83);
      out.add(box, matrix(handle[0] + .011 * sign, handle[1], behind, 0, .024, .028, .143), satin);
      for (const z of [doorEnd, doorStart]) {
        const shape = [.06, .35, .67, .95].map(level => {
          const p = sidePoint(z, sign, level);
          p[0] += .0055 * sign;
          return p;
        });
        for (let i = 1; i < shape.length; i++) {
          out.add(cyl8, between(...shape[i - 1], ...shape[i], .0039), rubber);
        }
      }
      if (sport.intake) {
        const outline = sign > 0 ? sport.intake.slice().reverse() : sport.intake;
        surfacePolygon(out, outline, (z, height) => {
          const p = sidePoint(z * edge, sign, height);
          p[0] += sign * .028;
          return p;
        }, rubber, 3);
      }
      const trimAt = section(doorEnd);
      const rockerY = car.wr * .71;
      out.add(box, matrix(sign * trimAt.width * .934, rockerY, 0, 0, .092, .056,
        car.wb - car.wr * 2.45), rubber);
      if (design === "bmw" || design === "mercedes") {
        const z = car.wb * .5 - car.wr - .19;
        const vent = sidePoint(z, sign, .74);
        out.add(box, matrix(vent[0] + .004 * sign, vent[1], z, sign * .085, .022, .074, .194), rubber);
        out.add(box, matrix(vent[0] + .018 * sign, vent[1] - .012, z, sign * .085, .01, .009, .144), silver);
      }
    }
    if (wing && sport.porsche) {
      const z = -edge + .244, base = section(z + .17).shoulder;
      const height = base + wing + .068;
      for (const side of [-1, 1]) {
        const x = side * beam * .255;
        const foot = [x, base - .016, z + .245];
        const bend = [x, height + .062, z + .15];
        const end = [x, height + .019, z - .034];
        for (const [a, b] of [[foot, bend], [bend, end]]) {
          out.add(cyl8, between(...a, ...b, .019), rubber);
        }
        out.add(box, matrix(side * beam * .44, height + .013, z - .037,
          side * .09, .037, .087, .267, -.10), satin);
      }
      out.add(box, matrix(0, height, z - .035, 0, beam * .894, .027, .258, -.145), rubber);
      paint.add(box, matrix(0, height + .018, z - .04, 0, beam * .872, .012, .231, -.145), [1, 1, 1]);
    } else if (wing && sport.skyline) {
      const z = -edge + .257, base = section(z).shoulder;
      const height = base + wing + .037;
      for (const side of [-1, 1]) {
        const x = side * beam * .32;
        paint.add(box, matrix(x, base + wing * .37, z + .029, 0, .076, wing * .92, .153, -.21), [1, 1, 1]);
        paint.add(box, matrix(side * beam * .416, height + .012, z - .008, side * .11,
          .041, .093, .293, -.13), [1, 1, 1]);
      }
      paint.add(box, matrix(0, height, z, 0, beam * .86, .038, .241, -.10), [1, 1, 1]);
      out.add(box, matrix(0, height - .014, z + .011, 0, beam * .80, .013, .162, -.11), rubber);
    } else if (wing) {
      const z = -edge + .25, supportY = section(z).shoulder;
      for (const sign of [-1, 1]) {
        const x = sign * beam * .26;
        out.add(cyl8, between(x, supportY - .015, z + .06,
          x, supportY + wing, z - .055, .026), rubber);
        if (wing > .15) {
          out.add(box, matrix(sign * beam * .413, supportY + wing, z - .033,
            0, .030, .104, .295, -.13), satin);
        }
      }
      out.add(box, matrix(0, supportY + wing, z - .052,
        0, beam * .83, .040, .248, -.09), rubber);
    }
    for (const offset of exhausts[design]) {
      const x = offset * beam * .5;
      const y = section(-edge).sill + .032;
      const diameter = sport.skyline ? .139 : design === "audi" ? .113 : .085;
      out.add(cyl16, matrix(x, y, -edge + .013, 0, diameter, .115, diameter * .79, Math.PI / 2), silver);
      out.add(cyl16, matrix(x, y, -edge - .048, 0, diameter * .79, .006, diameter * .68, Math.PI / 2), rubber);
    }
  }

  function buildRegeraWing(car, { Builder, cyl8, tint, between }, section) {
    const out = new Builder();
    const carbon = tint(0x232930), edge = tint(0x4c565b);
    const beam = car.Wd, z = -car.L * .5 + .237;
    const blade = (span, trailing, bottom) => [
      span * beam * .438,
      .017 * span * span + (trailing ? -.012 : .010) - (bottom ? .022 : 0),
      (trailing ? -.127 : .106) + .049 * span * span,
    ];
    for (let i = 0; i < 10; i++) {
      const a = i / 5 - 1, b = (i + 1) / 5 - 1;
      out.quad(blade(a, true, false), blade(a, false, false), blade(b, false, false), blade(b, true, false), carbon);
      out.quad(blade(a, true, true), blade(b, true, true), blade(b, false, true), blade(a, false, true), carbon);
      out.quad(blade(a, true, false), blade(b, true, false), blade(b, true, true), blade(a, true, true), edge);
      out.quad(blade(a, false, false), blade(a, false, true), blade(b, false, true), blade(b, false, false), carbon);
    }
    for (const side of [-1, 1]) {
      const x = side * beam * .237;
      out.add(cyl8, between(x, -.305, .114, x, -.006, -.035, .016), carbon);
    }
    return { geometry: out.build(), y: section(z).shoulder + .035, z };
  }

  // Faróis seguem o capô em profundidade e largura. As outras formas seguem os para-choques.
  const supercarFascia = {
    regera: {
      housing: [[.438,.912],[.572,.967],[.796,.895],[.919,.671],[.804,.624],[.603,.786]],
      beams: [
        [[.501,.896],[.569,.905],[.629,.854],[.573,.868]],
        [[.649,.877],[.688,.881],[.71,.851],[.672,.847]],
        [[.717,.827],[.744,.828],[.767,.798],[.741,.795]],
        [[.770,.775],[.799,.774],[.812,.742],[.784,.743]],
        [[.812,.726],[.839,.722],[.852,.692],[.822,.695]],
        [[.645,.810],[.779,.742],[.798,.704],[.679,.774]],
      ],
      inlet: [[.365,.155],[.874,.151],[.951,.444],[.807,.642],[.486,.497]],
      rear: [
        [[.326,.762],[.615,.833],[.932,.893],[.95,.845],[.644,.763],[.354,.713]],
        [[.617,.769],[.904,.830],[.898,.799],[.645,.738]],
      ],
    },
    aventador: {
      housing: [[.51,.91],[.82,.92],[.95,.68],[.76,.62]],
      beams: [
        [[.57,.896],[.69,.859],[.833,.722],[.871,.738],[.72,.891],[.594,.924]],
        [[.676,.862],[.796,.90],[.829,.881],[.713,.837]],
      ],
      inlet: [[.47,.15],[.88,.13],[.96,.51],[.66,.64],[.49,.47]],
      rear: [
        [[.44,.74],[.57,.83],[.70,.755],[.69,.70],[.57,.775],[.45,.69]],
        [[.68,.74],[.80,.84],[.94,.79],[.93,.73],[.81,.78],[.70,.69]],
      ],
    },
    ferrari: {
      housing: [[.496,.94],[.788,.92],[.943,.706],[.834,.68],[.59,.804]],
      beams: [
        [[.548,.916],[.767,.883],[.9,.745],[.891,.715],[.751,.843],[.572,.880]],
        [[.809,.816],[.869,.759],[.902,.785],[.85,.838]],
      ],
      inlet: [[.41,.16],[.87,.14],[.92,.44],[.73,.59],[.48,.52]],
      rear: [
        [[.55,.763],[.60,.852],[.71,.897],[.826,.865],[.882,.781],[.847,.686],[.728,.641],[.612,.669]],
      ],
    },
  };

  function sportLights(trim, car, { Builder, tint }, endPoint, deckPoint) {
    const front = new Builder(), back = new Builder();
    const dark = tint(0x15191d), frame = tint(0x333940), silver = tint(0x66707a);
    const white = tint(0xeaf3ff), red = tint(0xc9232f);
    const style = car.customBody.design;
    const signature = supercarFascia[style];
    const porsche = sportBodies[style]?.porsche;
    const skyline = style === "skyline";
    const lampOutlines = {
      audi: [[.56,.91],[.95,.96],[.99,.73],[.80,.66],[.60,.79]],
      bmw: [[.49,.89],[.89,.97],[.98,.81],[.91,.72],[.64,.67],[.50,.73]],
      mercedes: [[.51,.88],[.77,.98],[.97,.89],[.97,.72],[.68,.70],[.50,.79]],
    };
    const rearOutlines = {
      audi: [[.30,.79],[.65,.84],[.94,.92],[.96,.76],[.67,.66],[.32,.67]],
      bmw: [[.35,.80],[.70,.88],[.96,.94],[.95,.72],[.78,.67],[.37,.69]],
      mercedes: [[.22,.85],[.94,.92],[.98,.78],[.83,.74],[.23,.77]],
    };

    function shape(builder, sign, points, paint, lift = .016) {
      const area = points.reduce((sum, p, i) => {
        const n = points[(i + 1) % points.length];
        return sum + p[0] * n[1] - p[1] * n[0];
      }, 0);
      if (signature || porsche || skyline) {
        const outline = Math.sign(area) === sign ? points : points.slice().reverse();
        surfacePolygon(builder, outline, (x, y) => endPoint(sign, x, y, lift), paint, 3);
        return;
      }
      const nodes = points.map(([x, y]) => endPoint(sign, x, y, lift));
      if (Math.sign(area) !== sign) nodes.reverse();
      const center = nodes.reduce((sum, p) => sum.map((n, i) => n + p[i] / nodes.length), [0, 0, 0]);
      for (let i = 0; i < nodes.length; i++) builder.tri(center, nodes[i], nodes[(i + 1) % nodes.length], paint);
    }
    function two(builder, sign, points, paint, lift) {
      for (const side of [-1, 1]) shape(builder, sign, points.map(([x, y]) => [x * side, y]), paint, lift);
    }
    function strip(builder, sign, left, right, y, thick, paint, lift) {
      shape(builder, sign, [[left,y],[right,y],[right,y+thick],[left,y+thick]], paint, lift);
    }

    if (signature) {
      function hood(builder, side, outline, color, offset) {
        const [a, b, c] = outline;
        const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        const points = area * side > 0 ? outline : outline.slice().reverse();
        surfacePolygon(builder, points, (z, x) => {
          const p = deckPoint(z * car.L * .5, x * side);
          p[1] += offset;
          return p;
        }, color);
      }
      for (const side of [-1, 1]) {
        hood(trim, side, signature.housing, dark, .014);
        for (const beam of signature.beams) hood(front, side, beam, white, .025);
        for (let i = 0; i < 4; i++) {
          const z = -.82 - i * .027;
          hood(trim, side, [[z, .27],[z - .015, .28],[z - .019, .64],[z - .004, .67]], dark, .014);
        }
      }

      shape(trim, 1, [[-.40,.09],[.40,.09],[.46,.31],[.31,.39],[-.31,.39],[-.46,.31]], dark, .022);
      two(trim, 1, signature.inlet, dark, .024);
      for (let y = .16; y < .30; y += .065) strip(trim, 1, -.33, .33, y, .014, frame, .032);
      strip(trim, 1, -.56, .56, .058, .018, dark, .023);
      if (style === "regera") {
        two(trim, 1, [[.467,.244],[.864,.235],[.881,.283],[.487,.301]], frame, .037);
        two(trim, 1, [[.527,.364],[.916,.363],[.902,.400],[.536,.401]], frame, .039);
        shape(trim, -1, [[-.88,.103],[.88,.103],[.94,.367],[.64,.493],[-.64,.493],[-.94,.367]], dark, .027);
        for (const x of [-.66,-.46,-.24,.24,.46,.66]) {
          const tip = endPoint(-1,x,.097,.103);
          const base = endPoint(-1,x,.097,.034);
          const backEdge = endPoint(-1,x,.292,.043);
          trim.tri(base, backEdge, tip, frame);
          trim.tri(base, tip, backEdge, frame);
        }
        two(trim, -1, [[.301,.698],[.637,.764],[.947,.829],[.97,.900],[.666,.889],[.326,.773]], dark, .026);
      } else {
        strip(trim, -1, -.88, .88, .21, .18, dark, .018);
      }
      const lampTint = style === "regera" ? tint(0xffa1a2) : red;
      for (const tail of signature.rear) two(back, -1, tail, lampTint, .037);
      strip(trim, -1, -.17, .17, .44, .11, tint(0xd5d6cf), .041);
      return { lampGeo: front.build(), tailGeo: back.build() };
    }
    if (skyline) {
      const reflector = tint(0x8597a8), coldWhite = tint(0xd8e9f7);
      const lamp = [[.37,.718],[.43,.913],[.94,.942],[.98,.818],[.873,.674],[.45,.682]];
      two(trim, 1, lamp, dark, .019);
      two(trim, 1, [[.42,.725],[.469,.882],[.925,.907],[.943,.814],[.846,.713]], reflector, .034);
      two(front, 1, [[.47,.764],[.555,.765],[.604,.854],[.498,.854]], coldWhite, .045);
      two(front, 1, [[.647,.751],[.816,.772],[.875,.846],[.627,.864]], white, .047);
      two(trim, 1, [[.859,.723],[.934,.794],[.914,.836],[.835,.755]], tint(0x8f5b28), .049);
      shape(trim, 1, [[-.352,.702],[.352,.702],[.365,.897],[-.365,.897]], dark, .023);
      strip(trim, 1, -.325, .325, .746, .018, frame, .034);
      strip(trim, 1, -.318, .318, .823, .014, frame, .036);
      strip(trim, 1, .08, .136, .769, .047, tint(0xbb2f32), .044);
      shape(trim, 1, [[-.62,.13],[.62,.13],[.61,.47],[.5,.58],[-.5,.58],[-.61,.47]], dark, .023);
      for (const y of [.235,.298,.361,.424,.487]) strip(trim, 1, -.489,.489,y,.014,frame,.034);
      two(trim, 1, [[.69,.176],[.94,.207],[.96,.463],[.71,.507]], dark, .025);
      two(trim, 1, [[.72,.248],[.917,.265],[.918,.289],[.72,.275]], frame, .037);
      strip(trim, 1, -.81,.81,.091,.033,dark,.026);
      strip(trim, -1, -.95,.95,.57,.324,dark,.022);
      const tailLens = tint(0xff8b89);
      for (const side of [-1, 1]) for (const [x, radius] of [[.452,.117],[.769,.148]]) {
        const circle = (w,h) => Array.from({length:20},(_,i)=>{
          const angle=i*Math.PI/10;
          return [side*(x+w*Math.cos(angle)),.734+h*Math.sin(angle)];
        });
        shape(trim, -1, circle(radius,.161), frame, .033);
        shape(back, -1, circle(radius*.80,.128), tailLens, .043);
        shape(trim, -1, circle(radius*.27,.048), tint(0x67282b), .051);
      }
      strip(trim, -1, -.30,.30,.376,.163,tint(0xc8cdd0),.026);
      strip(trim, -1, -.275,.275,.504,.024,tint(0x304666),.034);
      strip(trim, -1, -.86,.86,.115,.105,dark,.021);
      return { lampGeo: front.build(), tailGeo: back.build() };
    }
    if (porsche) {
      const cayman = style === "porsche_cayman";
      const track = car.customBody.wing > 0;
      const lensColor = tint(0x263545), projector = tint(0x8499a5);
      const tailLens = tint(0xffa7a5);
      const half = car.L * .5;
      function deckOval(builder, side, z, x, length, width, height, color, segments = 20, dome = 0) {
        const points = Array.from({ length: segments }, (_, index) => {
          const angle = side * index * 2 * Math.PI / segments;
          return [z + length * Math.cos(angle), x + width * Math.sin(angle)];
        });
        surfacePolygon(builder, points, (along, across) => {
          const p = deckPoint(along * half, across * side);
          const inside = 1 - ((along-z)/length) ** 2 - ((across-x)/width) ** 2;
          p[1] += height + dome * Math.max(0, inside);
          return p;
        }, color, 2);
      }
      function deckSlat(z, left, right, width, color) {
        const corners = [[z,left],[z+width,left],[z+width,right],[z,right]];
        surfacePolygon(trim, corners, (along, across) => {
          const p = deckPoint(along * half, across);
          p[1] += .022;
          return p;
        }, color, 3);
      }
      for (const side of [-1, 1]) {
        const z = track ? .716 : .733, x = cayman ? .794 : track ? .755 : .764;
        const length = cayman ? .122 : track ? .117 : .103;
        const width = cayman ? .144 : track ? .173 : .166;
        const dome = track ? .025 : 0;
        deckOval(trim, side, z, x, length, width, .017, dark);
        deckOval(trim, side, z, x, length * .91, width * .89, .023, projector, 20, dome);
        deckOval(trim, side, z, x, length * .83, width * .80, .031, lensColor, 20, dome);
        deckOval(trim, side, z, x, length * .36, width * .34, .039 + dome, silver, 12);
        for (const row of [-1, 1]) for (const col of [-1, 1]) {
          deckOval(front, side, z + row * length * .46, x + col * width * .46,
            length * .136, width * .123, .047 + dome * .54, white, 8);
        }
        if (track) {
          const contour = [[.473,.571],[.579,.541],[.716,.489],[.809,.443],[.926,.389]];
          for (let i = 1; i < contour.length; i++) {
            const [a, b] = [contour[i - 1], contour[i]];
            const outline = [a,b,[b[0],b[1]+.008],[a[0],a[1]+.008]];
            if (side < 0) outline.reverse();
            surfacePolygon(trim, outline, (along, across) => {
              const p = deckPoint(along * half, across * side);
              p[1] += .011;
              return p;
            }, frame, 3);
          }
          deckOval(trim, side, .856, .299, .052, .093, .016, dark, 16);
          deckOval(trim, side, .849, .299, .038, .073, .021, frame, 12);
        }
      }

      if (track) deckSlat(.927,-.026,.026,.021,tint(0xaa7932));
      const center = cayman ? .37 : track ? .456 : .41;
      shape(trim, 1, [[-center,.105],[center,.105],[center+.053,.41],
        [center-.029,.49],[-center+.029,.49],[-center-.053,.41]], dark, .027);
      for (const y of [.197,.266,.335,.404]) strip(trim, 1, -center*.91, center*.91, y, .022, frame, .037);
      const inlet = cayman
        ? [[.45,.19],[.90,.20],[.94,.43],[.66,.59],[.52,.48]]
        : track
          ? [[.526,.148],[.918,.162],[.957,.477],[.723,.653],[.555,.485]]
          : [[.50,.15],[.91,.19],[.94,.47],[.67,.58],[.55,.45]];
      two(trim, 1, inlet, dark, .027);
      two(trim, 1, [[.56,.335],[.89,.355],[.88,.387],[.57,.369]], frame, .038);
      strip(trim, 1, -.69, .69, .056, .026, dark, .023);

      strip(trim, -1, -.87, .87, .18, .215, dark, .027);
      for (const x of [-.67,-.52,-.38,.38,.52,.67]) {
        strip(trim, -1, x - .016, x + .016, .14, .142, frame, .041);
        if (!track) continue;
        const bottom = endPoint(-1,x,.105,.038), top = endPoint(-1,x,.30,.039);
        const tip = [top[0], bottom[1] + .02, bottom[2] - .081];
        trim.tri(bottom,top,tip,dark);
        trim.tri(bottom,tip,top,dark);
      }
      strip(trim, -1, -.19, .19, .458, .13, tint(0xc7cdd0), .037);
      if (cayman) {
        strip(trim, -1, -.58, .58, .728, .102, dark, .021);
        two(trim, -1, [[.40,.725],[.94,.77],[.97,.871],[.65,.897],[.45,.851]], dark, .032);
        two(back, -1, [[.46,.771],[.925,.810],[.909,.851],[.54,.840]], tailLens, .043);
        deckSlat(-.845,-.67,.67,.014,frame);
      } else {
        strip(trim, -1, -.971, .971, .739, .131, dark, .027);
        strip(back, -1, -.929, .929, .796, .038, tailLens, .040);
        two(back, -1, [[.64,.777],[.933,.77],[.917,.818],[.66,.820]], tailLens, .044);
        for (let row = 0; row < 4; row++) {
          const z = -.846 - row * .018;
          deckSlat(z, -.53 - row * .025, .53 + row * .025, .011, dark);
        }
      }
      return { lampGeo: front.build(), tailGeo: back.build() };
    } else {
      const lights = lampOutlines[style];
      two(trim, 1, lights, dark, .018);
      const center = lights.reduce((sum, [x, y]) => [sum[0] + x / lights.length, sum[1] + y / lights.length], [0, 0]);
      two(front, 1, lights.map(([x, y]) => [center[0] + (x - center[0]) * .86,
        center[1] + (y - center[1]) * .62]), white, .027);
      if (style === "audi") {
        shape(trim, 1, [[-.44,.15],[.44,.15],[.65,.57],[.50,.82],[-.50,.82],[-.65,.57]], silver);
        shape(trim, 1, [[-.41,.183],[.41,.183],[.611,.57],[.479,.77],[-.479,.77],[-.611,.57]], dark, .023);
        for (let row = 0; row < 5; row++) {
          const y = .24 + .099 * row;
          for (let j = -4; j <= 4; j++) {
            const x = j * .105 + (row % 2) * .032;
            shape(trim, 1, [[x-.046,y],[x-.032,y+.021],[x+.023,y+.021],[x+.040,y]], frame, .031);
          }
        }
      } else if (style === "bmw") {
        two(trim, 1, [[.025,.72],[.10,.87],[.39,.84],[.46,.69],[.41,.25],[.25,.12],[.065,.15]], silver);
        two(trim, 1, [[.047,.71],[.116,.82],[.37,.79],[.43,.68],[.38,.28],[.24,.17],[.09,.19]], dark, .024);
        for (let y = .25; y < .75; y += .083) {
          const w = .29 + y * .15;
          two(trim, 1, [[.063,y],[w,y],[w,y+.016],[.063,y+.016]], frame, .032);
        }
      } else if (style === "mercedes") {
        shape(trim, 1, [[-.45,.13],[.45,.13],[.66,.65],[.52,.79],[-.52,.79],[-.66,.65]], silver);
        shape(trim, 1, [[-.43,.17],[.43,.17],[.615,.65],[.49,.74],[-.49,.74],[-.615,.65]], dark, .025);
        for (let j = -5; j <= 5; j++) {
          const x = j * .09;
          shape(trim, 1, [[x-.008,.21],[x+.008,.21],[x*1.27+.010,.70],[x*1.27-.010,.70]], silver, .034);
        }
      }

      const outline = rearOutlines[style];
      two(trim, -1, outline, dark, .015);
      two(back, -1, outline.map(([x,y]) => [.64 + (x-.64) * .93, .78 + (y-.78) * .65]), red, .024);
    }
    two(trim, 1, [[.70,.20],[.92,.20],[.96,.52],[.74,.56]], dark, .018);
    two(trim, -1, [[.23,.10],[.84,.11],[.87,.29],[.25,.27]], dark, .018);
    // The plate is modeled as part of the bumper so its curvature follows the face.
    for (const sign of [-1, 1]) {
      strip(trim, sign, -.24, .24, .34, .135, tint(0xd5d6cf), .033);
      strip(trim, sign, -.23, .23, .441, .027, tint(0x244873), .036);
    }
    return { lampGeo: front.build(), tailGeo: back.build() };
  }

  function addRoadTrim(out, car, tools) {
    const { box, cyl8, matrix, tint } = tools;
    const profile = car.customBody;
    const front = car.L / 2;
    const halfWidth = car.Wd / 2;
    const bumper = Math.max(.44, car.wr + .13);
    const top = Math.max(bumper + .08, car.yb - (car.kind === "super" ? .25 : .28));
    const low = car.kind === "super" || car.kind === "sport";
    const dark = tint(0x191c20);
    const satin = tint(0x4a4d51);
    const grilleWidth = car.Wd * profile.grille;

    out.add(box, matrix(0, top, front + .022, 0, grilleWidth, low ? .15 : .25, .055), dark);
    if (profile.slots) {
      for (let i = 0; i < profile.slots; i++) {
        const x = grilleWidth * ((i + .5) / profile.slots - .5);
        out.add(box, matrix(x, top, front + .057, 0, profile.slots === 2 ? .048 : .013, .16, .025), satin);
      }
    } else {
      for (let i = -1; i <= 1; i++) {
        out.add(box, matrix(0, top + i * .036, front + .056, 0, grilleWidth * .96, .008, .015), satin);
      }
    }

    for (const side of [-1, 1]) {
      const doorZ = car.cab.zFT * .42 + car.cab.zRT * .58;
      out.add(box, matrix(side * (halfWidth * .976), car.yb - .11, doorZ, 0, .02, .038, .135), satin);
      const lowerLip = car.wr * .71;
      out.add(box, matrix(side * (halfWidth * .92), lowerLip, 0, 0,
        profile.offroad ? .19 : .08, .06, car.wb - car.wr * 2.2), dark);
      if (!profile.offroad) continue;
      out.add(box, matrix(side * (halfWidth * .90), car.yb + .005, -front * .60, 0, .13, .07, front * .63), dark);
      out.add(cyl8, matrix(side * (halfWidth * .70), bumper - .13, -front - .04, 0, .117, .13, .117, Math.PI / 2), satin);
      for (const axle of [-1, 1]) {
        // Thin arch lips leave most of the wheel and its suspension visible.
        for (let i = 0; i <= 10; i++) {
          const angle = .14 + i * (Math.PI - .28) / 10;
          const radius = car.wr + .085;
          out.add(box, matrix(side * (halfWidth * .935), car.wr + radius * Math.sin(angle),
            axle * car.wb / 2 + radius * Math.cos(angle), 0, .12, .083, .16, angle - Math.PI / 2), dark);
        }
      }
    }
    if (profile.offroad) {
      for (const x of [-.19, 0, .19]) {
        out.add(box, matrix(x, top + .12, front + .063, 0, .039, .022, .015), tint(0xe39846));
      }
    }
    if (profile.wing) {
      const z = -front + .27;
      const height = car.yb + profile.wing + .09;
      for (const side of [-1, 1]) {
        out.add(box, matrix(side * halfWidth * .54, car.yb + profile.wing / 2, z, 0,
          .042, profile.wing + .10, .11), dark);
      }
      out.add(box, matrix(0, height, z, 0, car.Wd * .86, .047, .25, -.08), dark);
    }
  }

  function buildLights(car, tools) {
    const { Builder, box, cyl16, matrix, tint } = tools;
    const front = new Builder();
    const back = new Builder();
    const profile = car.customBody;
    const d = car.L / 2;
    const w = car.Wd / 2;
    const h = Math.max(car.wr + .23, car.yb - (car.kind === "super" ? .27 : .25));
    const white = tint(0xfff1d6);
    const red = tint(0xc92630);

    function bar(builder, side, x, y, z, length, thickness, angle, color) {
      builder.add(box, matrix(side * x, y, z, 0, length, thickness, .046, 0, side * angle), color);
    }

    function signature(builder, style, side, z, y, color, inset) {
      const x = w * inset;
      if (style === "round") {
        for (const offset of [-.077, .077]) {
          builder.add(cyl16, matrix(side * (x + offset), y, z, 0, .136, .035, .136, Math.PI / 2), color);
        }
        return;
      }
      if (style === "triple") {
        for (const offset of [-.095, 0, .095]) bar(builder, side, x + offset, y, z, .043, .105, -.14, color);
        return;
      }
      if (style === "fork") {
        bar(builder, side, x + .052, y + .025, z, .185, .029, .37, color);
        bar(builder, side, x - .032, y + .013, z, .105, .028, -.34, color);
        return;
      }
      if (style === "bracket") {
        for (const offset of [-.052, .052]) bar(builder, side, x, y + offset, z, .23, .028, 0, color);
        bar(builder, side, x + .10, y, z, .028, .12, 0, color);
        return;
      }
      bar(builder, side, x, y, z, style === "line" ? w * .58 : .25,
        style === "square" ? .095 : .047, style === "swept" ? .18 : 0, color);
    }

    for (const side of [-1, 1]) {
      signature(front, profile.lamp, side, d + .044, h, white, profile.nose * .69);
      signature(back, profile.rear, side, -d - .059, h + .018, red, profile.tail * .69);
    }
    if (profile.rear === "line") bar(back, 1, 0, h + .018, -d - .048, w * .94, .024, 0, red);
    return { lampGeo: front.build(), tailGeo: back.build() };
  }

  function buildJetSki(out, ship, paint, tools) {
    const { hull, box, cyl8, matrix, tint, between } = tools;
    const sph = tools.sph || box;
    const L = ship.L, W = ship.Wd;
    const body = tint(paint), white = tint(0xf4f5f2), dark = tint(0x1b1d21);
    const accent = tint(paint === 0xf2f2ee ? 0xe8452c : 0xf4f5f2), chrome = tint(0xb9bec4);
    hull(out, L, W, .3, .36, .26, body, white, dark, tint(0x2a2d33));
    // casco superior arredondado e capô do motor
    out.add(sph, matrix(0, .5, .5, 0, W * .74, .36, L * .52), body);
    out.add(sph, matrix(0, .62, .92, 0, W * .46, .24, L * .26), accent);
    // assento escalonado para 3 pessoas, estreito e baixo
    out.add(sph, matrix(0, .6, -.45, 0, .44, .2, 1.3), dark);
    out.add(sph, matrix(0, .66, -.62, 0, .4, .14, .66), dark);
    for (const s of [-1, 1]) {
      out.add(box, matrix(s * (W * .36), .5, -.35, 0, W * .22, .05, 1.55), tint(0x30343a));
      out.add(box, matrix(s * (W * .47), .46, .15, 0, .04, .12, L * .62), accent);
    }
    // guidão e coluna
    out.add(cyl8, between(0, .78, .38, 0, 1.0, .18, .06), dark);
    out.add(cyl8, between(-.34, 1.02, .2, .34, 1.02, .2, .022), chrome);
    for (const s of [-1, 1]) out.add(cyl8, between(s * .34, 1.02, .2, s * .42, 1.03, .2, .032), dark);
    out.add(box, matrix(0, 1.0, .3, 0, .22, .08, .14), tint(0x0e1013));
    // popa, bocal do jato e alça de reboque
    out.add(box, matrix(0, .32, -L / 2 + .08, 0, W * .5, .3, .2), dark);
    out.add(cyl8, matrix(0, .2, -L / 2 - .02, 0, .14, .22, .14, Math.PI / 2), tint(0x3b3f45));
    out.add(box, matrix(0, .62, -L / 2 + .2, 0, .5, .05, .32), tint(0x2a2d33));
  }

  function buildShipHull(out, ship, paint, tools) {
    if (ship.customHull === "jetski") return buildJetSki(out, ship, paint, tools);
  }

  // Cruiser V-twin no estilo Fat Boy: tanque em gota, cilindros cromados,
  // guidão largo, para-lamas cheios e alforjes. Interpretação sem logotipo.
  function buildCruiser(car, tools) {
    const { Builder, box, cylinder, cyl8, sphere, matrix, tint, between, wheel } = tools;
    const paint = new Builder(), trim = new Builder(), lamp = new Builder();
    const fork = new Builder(), forkLamp = new Builder();
    const m = car.wb / 2, r = car.wr;
    const chrome = tint(0x8e959c), black = tint(0x15161a), leather = tint(0x2b1d15);
    const rubber = tint(0x111111), steel = tint(0x5c6168);
    // tanque em gota e para-lamas na cor da pintura
    paint.add(sphere, matrix(0, .9, .22, 0, .38, .26, .78), [1, 1, 1]);
    paint.add(sphere, matrix(0, r + .22, -m - .02, 0, .3, .22, .88), [1, 1, 1]);
    paint.add(box, matrix(0, .66, -.62, 0, .34, .08, .5, -.12), [1, 1, 1]);
    // banco baixo de dois níveis e encosto do garupa
    trim.add(sphere, matrix(0, .8, -.22, 0, .36, .1, .62), leather);
    trim.add(sphere, matrix(0, .86, -.56, 0, .28, .1, .32), leather);
    trim.add(box, matrix(0, 1.06, -.78, 0, .26, .32, .04), leather);
    for (const s of [-1, 1]) {
      trim.add(cyl8, between(s * .13, .76, -.8, s * .13, 1.18, -.8, .014), chrome);
      // alforjes de couro
      trim.add(box, matrix(s * .3, .58, -.62, 0, .16, .3, .48), leather);
      trim.add(box, matrix(s * .385, .62, -.62, 0, .02, .05, .4), chrome);
      // cilindros em V (dianteiro e traseiro) com aletas
      const head = s > 0 ? [0, .7, .36] : [0, .7, -.12];
      const base = [0, .4, .12];
      trim.add(cylinder, between(...base, ...head, .075), chrome);
      for (let k = 1; k <= 4; k++) {
        const t = .25 + k * .15, u = t + .035;
        const p = base.map((v, i) => v + (head[i] - v) * t), q = base.map((v, i) => v + (head[i] - v) * u);
        trim.add(cylinder, between(...p, ...q, .1), steel);
      }
      trim.add(sphere, matrix(...head, 0, .12, .07, .12), chrome);
      // escapamentos duplos sobrepostos do lado direito
      trim.add(cyl8, between(.2, .3 + (s > 0 ? .11 : 0), .3, .24, .3 + (s > 0 ? .11 : 0), -m - .12, .042), chrome);
      // pedaleiras de plataforma
      trim.add(box, matrix(s * .3, .3, .32, 0, .14, .03, .32), steel);
    }
    trim.add(sphere, matrix(0, .45, .16, 0, .3, .26, .32), chrome); // carter primário e cabeçote
    trim.add(box, matrix(0, .28, -.1, 0, .26, .16, .6), black);     // transmissão
    trim.add(cylinder, matrix(.17, .5, .26, 0, .17, .06, .17, 0, Math.PI / 2), chrome); // filtro de ar
    trim.add(cyl8, between(0, .36, -.3, 0, r, -m, .05), black);    // balança
    trim.add(box, matrix(0, .96, .32, 0, .18, .05, .22), chrome);  // console do painel
    trim.add(cylinder, matrix(0, .99, .36, 0, .07, .02, .07), black);
    lamp.add(box, matrix(0, .86, -m - .32, 0, .2, .05, .03), tint(0xff2a1a));
    // garfo largo com farol redondo e guidão alto
    for (const s of [-1, 1]) {
      fork.add(cyl8, between(s * .13, .1, .1, s * .12, r - 1, .16, .05), chrome);
      fork.add(cyl8, between(s * .12, .26, .02, s * .43, .38, -.16, .02), chrome);
      fork.add(cyl8, between(s * .43, .38, -.16, s * .48, .38, -.2, .03), black);
      fork.add(sphere, matrix(s * .24, .02, .22, 0, .07, .07, .07), chrome); // piscas
    }
    fork.add(cyl8, between(-.12, .26, .02, .12, .26, .02, .02), chrome);
    fork.add(sphere, matrix(0, r - 1 + .16, .16, 0, .32, .2, .74), black);
    fork.add(cylinder, matrix(0, -.02, .26, 0, .2, .14, .2, Math.PI / 2), chrome);
    forkLamp.add(cylinder, matrix(0, -.02, .34, 0, .17, .02, .17, Math.PI / 2), tint(0xfff6dd));
    const wheelGeo = wheel ? wheel({ ...car, wr: r }) : null;
    return { paint: paint.build(), trim: trim.build(), lamp: lamp.build(), fork: fork.build(),
      forkLamp: forkLamp.build(), wheel: wheelGeo };
  }

  function buildPirate(out, ship, paint, tools) {
    if (ship.customHull) return buildShipHull(out, ship, paint, tools);
    const { hull, box, cyl8, matrix, tint, between } = tools;
    const length = ship.L;
    const beam = ship.Wd;
    const deck = ship.pirate === 3 ? 1.6 : 1.3;
    const wood = tint(paint);
    const shadow = tint(0x2c211b);
    const brass = tint(0xa68b54);
    const canvas = tint(0xded1aa);
    const rope = tint(0x594a32);
    const planks = [0x675039, 0x7b6144, 0x8a704d, 0x715742].map(tint);
    hull(out, length, beam, ship.pirate === 3 ? 1.6 : 1.15,
      deck + .33, 1.1, wood, tint(0x38291e), shadow, planks[2]);

    function prism(x, y, z, w, h, d, color) {
      out.add(box, matrix(x, y, z, 0, w, h, d), color);
    }

    function pole(a, b, radius, color) {
      out.add(cyl8, between(...a, ...b, radius), color);
    }

    for (let i = 0; i < 10; i++) {
      const x = (i - 4.5) * beam * .077;
      prism(x, deck - .035, -.40, beam * .068, .085, length * .69, planks[i % 4]);
    }
    for (const side of [-1, 1]) {
      const x = side * beam * .417;
      for (let i = 0; i < 10; i++) {
        const z = -.43 * length + i * length * .071;
        const railX = x * (z > 0 ? 1 - (z / length) ** 2 * 2 : 1);
        pole([railX, deck, z], [railX, deck + .56, z], .055, wood);
        if (i > 0) pole([railX, deck + .54, z - length * .071], [railX, deck + .54, z], .058, brass);
      }
      pole([x, deck + .28, -length * .40], [x * .66, deck + .90, length * .37], .044, wood);
    }

    const bridgeZ = -length * .355;
    prism(0, deck + .46, bridgeZ, beam * .71, 1.0, length * .15, wood);
    prism(0, deck + 1, bridgeZ, beam * .78, .14, length * .171, shadow);
    for (const x of [-.86, 0, .86]) prism(x, deck + .64, bridgeZ - length * .077, .32, .37, .025, brass);
    pole([0, deck + .36, length * .36], [0, deck + 2.45, length * .59], .096, wood);
    pole([0, deck + 2.45, length * .59], [0, deck + 5.3, length * .12], .022, rope);
    pole([.54, deck + .25, bridgeZ + 1.1], [.54, deck + 1.19, bridgeZ + 1.1], .076, wood);

    const mastZ = ship.pirate === 3 ? [.24, .02, -.22] : [.17, -.16];
    for (const [index, fraction] of mastZ.entries()) {
      const z = fraction * length;
      const top = ship.H * (index === 1 ? 1 : .82);
      pole([0, deck-.1, z], [0, top, z], .115, wood);
      pole([0, top, z], [beam * .39, deck + .46, z - .9], .027, rope);
      pole([0, top, z], [-beam * .39, deck + .46, z - .9], .027, rope);
      for (let level = 0; level < 2; level++) {
        const y = top - .78 - level * (top - deck) * .36;
        const spread = beam * (level ? .46 : .32);
        const drop = (top - deck) * (level ? .32 : .27);
        pole([-spread, y, z], [spread, y, z], .066, wood);
        const point = (u, v) => [spread * u * (1 + .12 * v), y - drop * v + .12 * u * u,
          z + .04 + Math.sin(Math.PI * v) * (1 - u * u) * beam * .17];
        for (let row = 0; row < 4; row++) {
          for (let col = 0; col < 10; col++) {
            const a = col / 5 - 1;
            const b = a + .2;
            const upper = row / 4;
            const lower = upper + .25;
            const p = [point(a, upper), point(b, upper), point(b, lower), point(a, lower)];
            out.quad(...p, canvas);
            out.quad(p[3], p[2], p[1], p[0], canvas);
          }
        }
        pole([-spread, y, z], [-spread, y - drop, z + .04], .017, rope);
        pole([spread, y, z], [spread, y - drop, z + .04], .017, rope);
      }
      if (index !== 1) continue;
      const flag = [[0, top, z], [0, top - .8, z], [1.29, top - .92, z - .2], [1.29, top - .12, z - .2]];
      out.quad(...flag, tint(0x17181c));
      out.quad(flag[3], flag[2], flag[1], flag[0], tint(0x17181c));
      for (const side of [-1, 1]) {
        const pos = z - .104 + side * .018;
        const mark = tint(0xe3d6ad);
        const a = [.47, top - .31, pos], b = [.81, top - .62, pos];
        const c = [.76, top - .31, pos], d = [.42, top - .62, pos];
        pole(a, b, .034, mark);
        pole(c, d, .034, mark);
      }
    }
  }

  function buildScooter(vehicle, tools) {
    const { Builder, box, cylinder, matrix, tint, between } = tools;
    const paint = new Builder(), trim = new Builder(), lamp = new Builder();
    const fork = new Builder(), forkLamp = new Builder(), wheel = new Builder();
    const dark = tint(0x21252a), silver = tint(0x8a9296);
    const white = tint(0xf0f6ff), red = tint(0xa7202a);
    const axle = vehicle.wb * .5;
    const localWheelY = vehicle.wr - 1;
    const localWheelZ = .12;
    const part = (out, x, y, z, w, h, d, color) =>
      out.add(box, matrix(x, y, z, 0, w, h, d), color);

    part(paint, 0, .117, -.07, .17, .078, .66, [1, 1, 1]);
    part(trim, 0, .162, -.07, .159, .012, .627, dark);
    part(trim, 0, .22, -axle, .127, .037, .18, dark);
    part(lamp, 0, .22, -axle - .095, .065, .021, .012, red);
    fork.add(cylinder, between(0, localWheelY + .02, localWheelZ, 0, .102, -.07, .028), silver);
    fork.add(cylinder, between(-.235, .105, -.066, .235, .105, -.066, .018), silver);
    part(fork, 0, .123, -.06, .12, .05, .09, dark);
    for (const side of [-1, 1]) part(fork, side * .19, .105, -.066, .11, .048, .048, dark);
    part(forkLamp, 0, .097, -.002, .066, .035, .013, white);
    for (const [radius, depth, color] of [[vehicle.wr, .058, dark], [vehicle.wr * .69, .067, silver],
      [vehicle.wr * .28, .077, dark]]) {
      wheel.add(cylinder, matrix(0, 0, 0, 0, radius * 2, depth, radius * 2, 0, Math.PI / 2), color);
    }
    return { paint: paint.build(), trim: trim.build(), lamp: lamp.build(), fork: fork.build(),
      forkLamp: forkLamp.build(), wheel: wheel.build() };
  }

  const parked = [
    ...(window.MTAExpansion?.parked??[]),
    ["bicicleta_urbana", 24.4, 13, 0, 0x4b746d],
    ["patinete", 24.4, 22, Math.PI, 0x4e807b],
    ["patinete", -529, 26, 0, 0xe2973d],
    ["camaro_ss", 16.9, 31, Math.PI, 0xf8ae25],
    ["cruze_ltz_2014", 170, 726, Math.PI / 2, 0xf6f4f1],
    ["grand_tourer", -546, 46.5, 0, 0x6e2439],
    ["vinish_sport_sedan", 638, -1400, 0, 0x858d97],
    ["vinish_supercar", 878, 37, 0, 0xf3c329],
    ["vinish_supercar", 380, -1343, -Math.PI / 2, 0xf3c329],
    ["ferrari_458", 174, 719, Math.PI / 2, 0xad151c],
    // Vagas adicionais perto dos pontos onde estes carros já aparecem.
    ["ferrari_458", 153, 719, Math.PI / 2, 0xad151c],
    ["camaro_ss", 162, 726, Math.PI / 2, 0xf8ae25],
    ["cruze_ltz_2014", 154, 726, Math.PI / 2, 0xf6f4f1],
    ["ferrari_458", -546, 60.2, 0, 0xad151c],
    ["grand_tourer", -546, 67.4, 0, 0x6e2439],
    ["muscle_coupe", -546, 74.6, 0, 0xe46624],
    ["ferrari_458", 300, -1422, Math.PI / 2, 0xad151c],
    ["vinish_sport_sedan", 300, -1406, Math.PI / 2, 0x858d97],
    ["vinish_sport_sedan", 300, -1414, Math.PI / 2, 0x858d97],
    ["ferrari_458", 631, -1400, Math.PI / 2, 0xad151c],
    ["muscle_coupe", 624, -1400, Math.PI / 2, 0xe46624],
    ["vinish_supercar", 617, -1400, Math.PI / 2, 0xf3c329],
    ["ferrari_458", 878, 45.5, 0, 0xad151c],
    ["vinish_supercar", 878, 53, 0, 0xf3c329],
    ["vinish_supercar", 878, 60.4, 0, 0xf3c329],
    ["ferrari_458", 388, 1000, Math.PI, 0xad151c],
    ["muscle_coupe", 396, 1000, Math.PI, 0xe46624],
    ["muscle_coupe", 404, 1000, Math.PI, 0xe46624],
    ["viatura_classica", 108, 97, 0],
    ["viatura_classica", 712, -1404, Math.PI / 2],
    ["viatura_classica", 884, 836, Math.PI],
    ["viatura_classica", 586, 34, 0],
    ["viatura_classica", -513, 20, 0],
    // Vagas dos favoritos em áreas que já têm acesso pela rua.
    ["ferrari_458", 145, 719, Math.PI / 2, 0xad151c, 320],
    ["ferrari_458", 137, 719, Math.PI / 2, 0xf3ad2b, 320],
    ["ferrari_458", 129, 719, Math.PI / 2, 0xad151c, 320],
    ["ferrari_458", 145, 726, Math.PI / 2, 0x292b37, 320],
    ["ferrari_458", 137, 726, Math.PI / 2, 0xad151c, 320],
    ["ferrari_458", -555, 67.4, 0, 0xad151c, 320],
    ["ferrari_458", -546, 89, 0, 0xf6f4f1, 320],
    ["ferrari_458", 300, -1430, Math.PI / 2, 0xad151c, 320],
    ["ferrari_458", 292, -1422, Math.PI / 2, 0xf3ad2b, 320],
    ["ferrari_458", 610, -1400, Math.PI / 2, 0xad151c, 320],
    ["ferrari_458", 603, -1400, Math.PI / 2, 0x292b37, 320],
    ["ferrari_458", 878, 67.8, 0, 0xad151c, 320],
    ["ferrari_458", 887, 53.5, 0, 0xad151c, 320],
    ["ferrari_458", 412, 1000, Math.PI, 0xf3ad2b, 320],
    ["ferrari_458", 420, 1000, Math.PI, 0xad151c, 320],
    ["cruze_ltz_2014", 129, 726, Math.PI / 2, 0xf6f4f1, 320],
    ["vinish_supercar", -546, 96.2, 0, 0xf3c329, 320],
    ["grand_tourer", 595, -1400, Math.PI / 2, 0x6e2439, 320],
  ];


  for (const [key, palette] of [["cruze_ltz_2014", colors.ltz], ["ferrari_458", colors.ferrari458]]) {
    let index = 0;
    for (const spot of parked) {
      if (spot[0] !== key) continue;
      spot[4] = index % 4 === 3 ? palette[1 + Math.floor(index / 4) % (palette.length - 1)] : featuredPaint[key];
      index++;
    }
  }

  const visualKeys = {
    cruze_ltz_2014: "cruze-ltz-2014",
    camaro_ss: "camaro-modern",
    mint_muscle: "mint-modern-muscle",
    muscle_coupe: "vinish-muscle-coupe",
    grand_tourer: "vinish-grand-tourer",
    vinish_sport_sedan: "vinish-sport-sedan",
    vinish_supercar: "vinish-supercar",
    f150_raptor: "pickup-truck",
    ferrari_458: "ferrari-458-italia",
    equinox: "suv",
    compass: "suv",
    urus: "suv",
    onibus: "city-bus",
    // Viatura da Polícia da Ilha: Grand Tourer branco com sirene (19/12/2026).
    viatura: "vinish-grand-tourer",
  };
  const originalShapeModels = new Set([
    "cruze-ltz-2014", "mint-modern-muscle", "vinish-muscle-coupe", "vinish-grand-tourer",
    "vinish-sport-sedan", "vinish-supercar",
  ]);
  const models = new Map();
  const formulaTeams = [
    {key:"formula_ferrari",name:"Ferrari",primary:0xcf1627,secondary:0x272426,accent:0xf6ca45},
    {key:"formula_mclaren",name:"McLaren",primary:0xf68a20,secondary:0x242832,accent:0x5ec4ed},
    {key:"formula_red_bull",name:"Red Bull",primary:0x1a315e,secondary:0xb82336,accent:0xf8c63b},
    {key:"formula_mercedes",name:"Mercedes",primary:0xaec4cd,secondary:0x292d32,accent:0x25c6b5},
  ];
  const garageGold=0xd9ad4f;
  const garageFormulas=[...formulaTeams,
    {key:"formula_ouro",name:"Dourado",primary:garageGold,secondary:0xa9752e,accent:0xffe4a0}];
  const formulaWheels = ["wheel_FL","wheel_FR","wheel_RL","wheel_RR"];
  let formulaLods=null;

  async function loadFormula() {
    if(formulaLods)return true;
    const levels=await window.MTALocalModels?.load("formula-pista");
    if(!levels?.every(model=>formulaWheels.every(wheel=>model.getObjectByName(wheel))))return false;
    formulaLods=levels;
    for(const model of levels)model.traverse(node=>{
      if(!node.isMesh)return;
      for(const material of Array.isArray(node.material)?node.material:[node.material])addReflection(material);
    });
    return true;
  }
  const paints = new WeakMap();
  const reflective = new Set();
  let environment = null;

  function addReflection(material) {
    if (!material?.isMeshStandardMaterial || reflective.has(material)) return;
    reflective.add(material);
    material.envMap = environment;
    material.envMapIntensity = /glass|mirror|chrome/i.test(material.name) ? .74 : .69;
    if (environment) material.needsUpdate = true;
  }

  function setEnvironment(texture) {
    if (texture === environment) return;
    const compile = !environment || !texture;
    environment = texture;
    for (const material of reflective) {
      material.envMap = texture;
      if (compile) material.needsUpdate = true;
    }
  }
  // Scooter e moto esportiva Tevy aposentadas em 19/12/2026: motos usam a carroceria própria do jogo.
  const twoWheeled = new Set(["city-bicycle", "electric-kick-scooter"]);

  async function loadModels(loader, payload, diagnostics, bytesFromBase64) {
    const simplifyReady = prepareRoadSimplifier();
    const used = new Set([...Object.values(visualKeys), ...twoWheeled, ...Object.values(specialKeys)]);
    const sources = Object.entries(payload || {}).filter(([key]) => used.has(key));
    await Promise.all(sources.map(async ([key, source]) => {
      try {
        const { scene } = await loader.parseAsync(bytesFromBase64(source).buffer, "");
        if (window.MTAPaint?.fleet.has(key)) window.MTAPaint.bake(scene);
        const slots = twoWheeled.has(key) ? ["F", "R"] : ["FL", "FR", "RL", "RR"];
        const required = specialParts[key] ?? slots.map(slot => "wheel_" + slot);
        if (!required.every(name => scene.getObjectByName(name))) {
          throw new Error("partes articuladas ausentes");
        }
        scene.traverse(node => {
          if (!node.isMesh) return;
          const slots = Array.isArray(node.material) ? node.material : [node.material];
          for (const material of slots) addReflection(material);
        });
        models.set(key, scene);
        diagnostics.ok.push("frota:" + key);
      } catch (error) {
        diagnostics.fail.push("frota:" + key + ": " + error.message);
      }
    }));
    await simplifyReady;
  }

  // The imported vehicles share a rig. These proportions give each design a distinct silhouette.
  const profiles = {
    cruze: { roof: .025, rear: .043, nose: .049, fender: .014, cabinForward: .058, noseTaper: .063 },
    eq: { roof: .031, rear: .093, nose: .043, fender: .026,
      cabinForward: .044, noseTaper: .020, equinox: true },
    compass: { roof: -.045, rear: -.085, nose: -.032, fender: .027 },
    urus: { roof: .095, rear: .115, nose: .045, fender: .032 },
    camaro: { roof: .07, rear: .045, nose: -.012, fender: .038 },
    mustang: { roof: -.025, rear: .065, nose: .021, fender: .013 },
    raptor: { roof: -.03, rear: -.021, nose: -.026, fender: .049 },
    ranger: { roof: .015, rear: .011, nose: .019, fender: .023 },
    huracan: { roof: .026, rear: .041, nose: .049, fender: .014 },
  };
  const camaroSSProfile = { roof: .013, rear: .043, nose: .024, fender: .041,
    cabinForward: .018, noseTaper: .046, sculptedHood: true };
  const revisedGeometry = new Map();

  function adaptSheetMetal(root, label, car, bounds, size, center, tools) {
    const design = car.customBody?.design;
    const profile = label === "camaro-modern" ? camaroSSProfile : profiles[design];
    if (!profile) return;
    const cacheKey = label + "/" + design;
    if (!revisedGeometry.has(cacheKey)) revisedGeometry.set(cacheKey, []);
    const cache = revisedGeometry.get(cacheKey);
    const { Vector, Attribute } = tools;
    const point = new Vector();
    const clamp = value => Math.min(1, Math.max(0, value));
    const fade = value => {
      const t = clamp(value);
      return t * t * (3 - 2 * t);
    };
    let meshIndex = 0;
    root.traverse(mesh => {
      if (!mesh.isMesh) return;
      const index = meshIndex++;
      for (let node = mesh; node && node !== root; node = node.parent) {
        if (/^(wheel|steer)_/i.test(node.name)) return;
      }
      if (cache[index]) {
        mesh.geometry = cache[index];
        return;
      }

      const source = mesh.geometry.getAttribute("position");
      const position = new Float32Array(source.count * 3);
      const inverse = mesh.matrixWorld.clone().invert();
      for (let i = 0; i < source.count; i++) {
        point.fromBufferAttribute(source, i).applyMatrix4(mesh.matrixWorld);
        const height = (point.y - bounds.min.y) / size.y;
        const along = (point.z - center.z) / (size.z * .5);
        const greenhouse = fade((height - .55) / .40);
        const rear = fade((-along - .10) / .90);
        const nose = fade((along - .52) / .48);
        const side = Math.exp(-(((height - .43) * 7) ** 2))
          * fade((Math.abs(along) - .28) / .52);
        point.x = center.x + (point.x - center.x)
          * (1 - profile.roof * greenhouse - profile.nose * nose * .45 + profile.fender * side);
        point.y -= size.y * (profile.rear * rear * greenhouse + profile.nose * nose * fade((height - .29) / .32));
        if (profile.cabinForward) {
          const travel = (1 - Math.min(.86, Math.abs(along))) * fade((height - .45) / .38);
          point.z += size.z * profile.cabinForward * travel;
          const lateral = Math.min(1, Math.abs(point.x - center.x) / (size.x * .5));
          point.z -= size.z * profile.noseTaper * lateral ** 2.75 * nose;
        }
        if (profile.equinox) {
          const across = Math.min(1, Math.abs(point.x-center.x)/(size.x*.5));
          const movingRearGlass = fade((-along-.43)/.42)*fade((height-.58)/.29);
          const cowl = fade((along+.10)/.28)*fade((.54-along)/.20);
          const nearBelt = fade((height-.45)/.13)*(1-fade((height-.70)/.20));
          point.z += size.z*(.061*movingRearGlass + .071*cowl*nearBelt);
          const hood = fade((along-.24)/.22)*fade((.96-along)/.27)*fade((height-.37)/.18)*(1-greenhouse);
          const ridge = Math.exp(-(((across-.72)/.14)**2));
          point.y += size.y*hood*(.028*(1-across*across)+.014*ridge);
          const tailShoulder = fade((-along-.48)/.4)*fade((height-.33)/.23)*(1-greenhouse);
          point.y += size.y*.024*tailShoulder;
        }
        if (profile.sculptedHood && height > .40) {
          const lateral = Math.abs(point.x - center.x) / (size.x * .5);
          const onHood = fade((along - .26) / .19) * fade((.94 - along) / .21);
          const centerBulge = fade((.60 - lateral) / .32);
          const rim = Math.exp(-Math.pow((lateral - .82) / .16, 2));
          point.y += size.y * onHood * (.038 * centerBulge + .022 * rim);
        }
        point.applyMatrix4(inverse).toArray(position, i * 3);
      }
      const geometry = mesh.geometry.clone();
      geometry.setAttribute("position", new Attribute(position, 3));
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
      mesh.geometry = geometry;
      cache[index] = geometry;
    });
  }

  function cabinControls(original, tools) {
    const { Group, Box, Vector } = tools;
    const steering = original.getObjectByName("steering_wheel");
    const leftDoor = original.getObjectByName("door_FL") || original.getObjectByName("door_L");
    const door = leftDoor || original.getObjectByName("door_FR") || original.getObjectByName("door_R");
    const hinge = door?.rotation.y ?? 0;
    const home = steering?.rotation.z ?? 0;
    let doorAmount = 0;
    let doorAnimation = 0;
    let timeline = null;
    let grips = null;
    if (steering) {
      const span = new Box().setFromObject(steering);
      const center = span.getCenter(new Vector());
      const size = span.getSize(new Vector());
      if (size.x > .14 && size.y > .07) {
        grips = {};
        for (const [side, direction] of [["L", 1], ["R", -1]]) {
          const handle = new Group();
          const point = center.clone();
          point.x += direction * size.x * .41;
          point.y += size.y * .09;
          handle.position.copy(steering.worldToLocal(point));
          steering.add(handle);
          grips[side] = handle;
        }
      }
    }
    function poseDoor(amount) {
      doorAmount = amount;
      door.rotation.y = hinge + amount * (leftDoor ? -1.02 : 1.02);
    }
    function setDoor(amount) {
      if (!door) return;
      doorAnimation++;
      timeline = null;
      poseDoor(amount);
    }
    function finishDoor(openForExit) {
      if (!door) return;
      const motion = ++doorAnimation;
      const started = performance.now();
      const opening = openForExit ? .18 : 0;
      const hold = openForExit ? .27 : 0;
      const from = doorAmount;
      const close = .30;
      function apply(elapsed) {
        const open = elapsed < opening
          ? from + (1 - from) * elapsed / opening
          : elapsed < opening + hold ? 1
          : Math.max(0, 1 - (elapsed - opening - hold) / close) * (openForExit ? 1 : from);
        poseDoor(open);
        return elapsed < opening + hold + close;
      }
      if(tools.simulatedDoor){
        timeline={elapsed:0,apply};
        return;
      }
      function frame(now) {
        if (motion === doorAnimation && apply((now-started)/1000)) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }
    return {
      grips, door, setDoor, finishDoor,
      advanceDoor(dt){if(timeline&&!timeline.apply(timeline.elapsed+=dt))timeline=null;},
      steer(value) { if (steering) steering.rotation.z = home - value * 3.25; },
    };
  }

  function positionEspadartePlate(geometry, front) {
    const source = geometry.getAttribute("position");
    const color = geometry.getAttribute("color");
    if (!source || !color) return geometry;
    const plate = [];
    for (let i = 0; i < source.count; i++) {
      const [x,y,z] = [source.getX(i),source.getY(i),source.getZ(i)];
      if (Math.abs(x) > .202 || y < .449 || y > .568 || z < 1.855 || z > 2.25) continue;
      const [r,g,b] = [color.getX(i),color.getY(i),color.getZ(i)];
      const field = Math.min(r,g,b) > .83;
      const header = r < .040 && g > .048 && g < .105 && b > .32 && b < .42;
      if (field || header) plate.push(i);
    }
    if (!plate.length) return geometry;
    const stations = plate.map(i => source.getZ(i));
    const tip = Math.max(...stations), depth = tip - Math.min(...stations);
    if (depth < .1) return geometry;
    const corrected = geometry.clone();
    const position = corrected.getAttribute("position");
    const normal = corrected.getAttribute("normal");
    for (const i of plate) {
      const x = source.getX(i);
      const y = .255 + .102 * (tip - source.getZ(i)) / depth;
      position.setXYZ(i,x,y,front + .021 - x*x*.035);
      normal?.setXYZ(i,0,0,1);
    }
    corrected.computeBoundingBox();
    corrected.computeBoundingSphere();
    return corrected;
  }

  function attachRoadCabin(geometry, chassis, trim, tools) {
    if (!geometry.steeringGeo) return null;
    const { Group, Mesh } = tools;
    const column = new Group();
    const wheel = new Mesh(geometry.steeringGeo, trim);
    wheel.name = "steering_wheel";
    column.position.set(...geometry.steeringPivot);
    column.rotation.x = .31;
    column.userData.roadCabin = true;
    column.add(wheel);
    chassis.add(column);
    chassis.updateWorldMatrix(true, true);
    return cabinControls(column, tools);
  }

  function attachRoadAero(assembly, chassis, material, Mesh) {
    const wing = assembly.activeWing;
    if (!wing) return null;
    const mesh = new Mesh(wing.geometry, material);
    mesh.name = "aerofólio ativo";
    mesh.position.set(0, wing.y, wing.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    chassis.add(mesh);
    return {
      set(speed, braking) {
        const progress = Math.max(0, Math.min(1, (speed - 18) / 21));
        const extension = progress * progress * (3 - 2 * progress);
        mesh.position.y = wing.y + .235 * extension;
        mesh.rotation.x = -.072 - extension * (braking ? .32 : .11);
      },
    };
  }

  const roadBatches = new Map();
  let roadSimplifier = null;

  async function prepareRoadSimplifier() {
    const candidate = window.MeshoptSimplifier;
    if (!candidate?.supported) return;
    try {
      await candidate.ready;
      roadSimplifier = candidate;
    } catch (error) {
      console.warn("Simplificador da frota indisponível", error);
    }
  }

  function simplifyRoadBatch(geometry, limit, tools, dense = false, fraction = dense ? .31 : .46) {
    const current = geometry.getIndex();
    const optimizer = roadSimplifier;
    if (!optimizer || current.count < 720) return;
    const position = geometry.getAttribute("position");
    const normal = geometry.getAttribute("normal");
    const uv = geometry.getAttribute("uv");
    const width = uv ? 5 : 3;
    const weights = uv ? [.16,.16,.16,.35,.35] : [.16,.16,.16];
    const attributes = new Float32Array(position.count * width);
    for (let i = 0; i < position.count; i++) {
      const at = i * width;
      if (normal) attributes.set(normal.array.subarray(i * 3, i * 3 + 3), at);
      if (uv) attributes.set(uv.array.subarray(i * 2, i * 2 + 2), at + 3);
    }

    const target = Math.max(216, Math.floor(current.count * fraction / 3) * 3);
    const flags = dense ? ["Permissive", "Prune", "ErrorAbsolute"] : ["LockBorder", "ErrorAbsolute"];
    const [reduced] = optimizer.simplifyWithAttributes(Uint32Array.from(current.array), position.array, 3,
      attributes, width, weights, null, target, limit, flags);
    if (reduced.length >= current.count || reduced.length < 3) return;
    const [remap, remaining] = optimizer.compactMesh(reduced);
    for (const [name, source] of Object.entries(geometry.attributes)) {
      const packed = new Float32Array(remaining * source.itemSize);
      for (let i = 0; i < remap.length; i++) {
        if (remap[i] >= remaining) continue;
        const offset = i * source.itemSize;
        packed.set(source.array.subarray(offset, offset + source.itemSize), remap[i] * source.itemSize);
      }
      geometry.setAttribute(name,new tools.Attribute(packed,source.itemSize));
    }
    const indices = remaining > 65535 ? reduced : Uint16Array.from(reduced);
    geometry.setIndex(new tools.Attribute(indices,1));
  }
  const cabinBits = /^(bays|belt|belts|card_|dashboard|headliner|interior|pedal|pillar_lining|seat|screen|steering_wheel)/i;

  function roadMeshBatch(group, toHolder, tools, dense = false) {
    const { Geometry, Attribute, Vector, NormalMatrix } = tools;
    const definition = [["position",3],["normal",3],["uv",2],["uv1",2],["color",3]];
    const count = group.reduce((total, mesh) => total + mesh.geometry.getAttribute("position").count, 0);
    const indexCount = group.reduce((total, mesh) => total + (mesh.geometry.index?.count
      ?? mesh.geometry.getAttribute("position").count), 0);
    const geometry = new Geometry();
    const arrays = new Map();
    for (const [name, components] of definition) {
      if (!group.some(mesh => mesh.geometry.hasAttribute(name))) continue;
      const width = Math.max(components, ...group.map(mesh => mesh.geometry.getAttribute(name)?.itemSize ?? 0));
      arrays.set(name, { width, values: new Float32Array(count * width) });
    }
    const indices = count > 65535 ? new Uint32Array(indexCount) : new Uint16Array(indexCount);
    const normalMatrix = new NormalMatrix();
    const point = new Vector();
    let vertexStart = 0, indexStart = 0;
    for (const mesh of group) {
      const original = mesh.geometry;
      const transform = toHolder.clone().multiply(mesh.matrixWorld);
      const reflect = transform.determinant() < 0;
      normalMatrix.getNormalMatrix(transform);
      const vertices = original.getAttribute("position").count;
      for (const [name, {width,values}] of arrays) {
        const source = original.getAttribute(name);
        for (let i = 0; i < vertices; i++) {
          const at = (vertexStart + i) * width;
          if (name === "position") {
            point.fromBufferAttribute(source, i).applyMatrix4(transform).toArray(values, at);
          } else if (name === "normal") {
            if (source) point.fromBufferAttribute(source, i).applyNormalMatrix(normalMatrix).toArray(values, at);
            else values[at + 1] = 1;
          } else {
            for (let n = 0; n < width; n++) {
              values[at + n] = source && n < source.itemSize ? source.getComponent(i,n) : name === "color" ? 1 : 0;
            }
          }
        }
      }
      const source = original.getIndex();
      const elements = source?.count ?? vertices;
      for (let i = 0; i < elements; i += 3) {
        const a = source ? source.getX(i) : i;
        const b = source ? source.getX(i + 1) : i + 1;
        const c = source ? source.getX(i + 2) : i + 2;
        indices[indexStart++] = vertexStart + a;
        indices[indexStart++] = vertexStart + (reflect ? c : b);
        indices[indexStart++] = vertexStart + (reflect ? b : c);
      }
      vertexStart += vertices;
    }
    for (const [name, {width,values}] of arrays) geometry.setAttribute(name,new Attribute(values,width));
    geometry.setIndex(new Attribute(indices,1));
    const material = group[0].material;
    if (!material.transparent && !/light|lamp|projector|lens|grille-radiator/i.test(material.name)) {
      simplifyRoadBatch(geometry, dense ? .008 : .019, tools, dense);
    }
    geometry.computeBoundingSphere();
    return geometry;
  }

  const mediumWheelGeometry = new WeakMap();

  function buildWheelDetails(wheels, tools) {
    const parts = [];
    for (const wheel of wheels) wheel.traverse(node => {
      if (!node.isMesh || !node.geometry.index || Array.isArray(node.material)) return;
      const near = node.geometry;
      if (!mediumWheelGeometry.has(near)) {
        const packed = roadMeshBatch([node], node.matrixWorld.clone().invert(), tools);
        const usePacked = packed.index.count < near.index.count;
        mediumWheelGeometry.set(near, usePacked ? packed : near);
        if (!usePacked) packed.dispose();
      }
      const medium = mediumWheelGeometry.get(near);
      if (medium !== near) parts.push({ node, near, medium });
    });
    return parts;
  }

  const mediumReflectiveMaterials = new WeakMap();

  function mediumRoadMaterial(key, source, tools) {
    if (!["cruze_ltz_2014","ferrari_458"].includes(key) || !source.isMeshPhysicalMaterial ||
        /light|lamp|projector|lens/i.test(source.name)) return source;
    if (!mediumReflectiveMaterials.has(source)) {
      const material = new tools.Material({
        name: source.name, color: source.color, roughness: source.roughness,
        metalness: source.metalness, transparent: source.transparent, opacity: source.opacity,
        side: source.side, depthWrite: source.depthWrite, alphaTest: source.alphaTest,
        map: source.map, normalMap: source.normalMap, normalScale: source.normalScale,
        alphaMap: source.alphaMap, roughnessMap: source.roughnessMap, metalnessMap: source.metalnessMap,
      });
      addReflection(material);
      mediumReflectiveMaterials.set(source, material);
    }
    return mediumReflectiveMaterials.get(source);
  }

  function mountMediumRoadBody(key, original, holder, tools) {
    const visible = [];
    let unsupported = false;
    original.traverse(node => {
      if (!node.isMesh || !node.visible) return;
      if (Array.isArray(node.material) || !node.geometry.hasAttribute("position")) {
        unsupported = true;
        return;
      }
      for (let ancestor = node; ancestor && ancestor !== original; ancestor = ancestor.parent) {
        if (cabinBits.test(ancestor.name) ||
            (key === "ferrari_458" && /^(carpet|interior_(dark|light)|carbon_fibre_trim)$/.test(ancestor.name))) return;
      }
      visible.push(node);
    });
    if (unsupported || !visible.length) return null;
    if (!roadBatches.has(key)) {
      holder.updateWorldMatrix(true, true);
      const transform = holder.matrixWorld.clone().invert();
      const perMaterial = new Map();
      for (let index = 0; index < visible.length; index++) {
        const mesh = visible[index];
        const material = mesh.material;
        if (!perMaterial.has(material)) perMaterial.set(material, { reference: index, meshes: [] });
        perMaterial.get(material).meshes.push(mesh);
      }
      const batches = [];
      for (const {reference,meshes} of perMaterial.values()) {
        const geometry = roadMeshBatch(meshes,transform,tools,key==="ferrari_458");
        let far = null;
        if ((key==="ferrari_458" || key==="cruze_ltz_2014") && geometry.index.count>=720) {
          const reduced = geometry.clone();
          const ferrari=key==="ferrari_458";
          simplifyRoadBatch(reduced,ferrari?.075:.052,tools,true,ferrari?.16:.22);
          if (reduced.index.count < geometry.index.count) {
            reduced.computeBoundingSphere();
            far = reduced;
          } else {
            reduced.dispose();
          }
        }
        batches.push({ reference, geometry, far });
      }
      roadBatches.set(key,batches);
    }
    const shell = new tools.Group();
    shell.name = "carroceria-media:" + key;
    shell.visible = false;
    const distanceParts = [];
    for (const {reference,geometry,far} of roadBatches.get(key)) {
      const material = mediumRoadMaterial(key, visible[reference].material, tools);
      const mesh = new tools.Mesh(geometry,material);
      mesh.receiveShadow = true;
      mesh.castShadow = !material.transparent;
      shell.add(mesh);
      if (far) distanceParts.push({node:mesh,medium:geometry,far});
    }
    shell.userData.distanceParts = distanceParts;
    holder.add(shell);
    return shell;
  }

  const formulaPaints=new WeakMap();

  function attachFormula(car, color, root, chassis, {Group,Box,Vector}) {
    if(!formulaLods)return null;
    const holder=new Group();
    holder.name="carroceria-glb:tevy-formula";
    const bodies=formulaLods.map(source=>source.clone(true));
    const bounds=new Box().setFromObject(bodies[0]);
    const size=bounds.getSize(new Vector()),center=bounds.getCenter(new Vector());
    holder.scale.set(car.Wd/size.x,car.H/size.y,car.L/size.z);
    holder.position.set(-center.x*holder.scale.x,-bounds.min.y*holder.scale.y,-center.z*holder.scale.z);
    for(const body of bodies){
      holder.add(body);
      body.traverse(node=>{
        if(!node.isMesh)return;
        node.castShadow=true;node.receiveShadow=true;
        const base=node.material;
        const channel=base.name.replace(/_body$/,""),livery=car.livery;
        const target={paint_primary:color,paint_secondary:livery?.secondary,
          paint_accent:livery?.accent,helmet:livery?.accent,suit:livery?.primary}[channel];
        if(target==null||!livery&&color===0x1d51a0)return;
        let palette=formulaPaints.get(base);
        if(!palette)formulaPaints.set(base,palette=new Map());
        if(!palette.has(target)){
          const tinted=base.clone();tinted.color.setHex(target);
          if(livery?.key==="formula_ouro"&&channel.startsWith("paint_")){
            tinted.metalness=.57;tinted.roughness=.27;
          }
          addReflection(tinted);
          palette.set(target,tinted);
        }
        node.material=palette.get(target);
      });
    }
    chassis.add(holder);
    root.updateMatrixWorld(true);
    const wheels=formulaWheels.map((name,index)=>{
      const joint=new Group();
      joint.rotation.order="YXZ";
      joint.userData.front=index<2;
      joint.position.copy(root.worldToLocal(bodies[0].getObjectByName(name).getWorldPosition(new Vector())));
      root.add(joint);root.updateMatrixWorld(true);
      for(const body of bodies)joint.attach(body.getObjectByName(name));
      return joint;
    });
    const controls=bodies.map(body=>body.getObjectByName("steering_wheel"));
    const level=selected=>{
      bodies.forEach((body,index)=>{body.visible=index===selected;});
      for(const joint of wheels)joint.children.forEach((wheel,index)=>{wheel.visible=index===selected;});
      holder.userData.lod=selected;
    };
    level(0);
    return {holder,wheels,formula:true,level,brakes:[],headlights:[],setDoor(){},finishDoor(){},
      steer(value){for(const control of controls)if(control)control.rotation.z=-value*2.5;}};
  }

  function attachModel(key, car, color, root, chassis, tools) {
    if(car.formula)return attachFormula(car,color,root,chassis,tools);
    const label = visualKeys[key];
    const source = models.get(label);
    if (!source) return null;
    const { Group, Box, Vector } = tools;
    const original = source.clone(true);
    const adjustment = new Group();
    const holder = new Group();
    adjustment.add(original);
    holder.add(adjustment);
    original.updateMatrixWorld(true);

    const midpoint = (left, right) => original.getObjectByName(left).getWorldPosition(new Vector())
      .add(original.getObjectByName(right).getWorldPosition(new Vector())).multiplyScalar(.5);
    const front = midpoint("wheel_FL", "wheel_FR");
    const rear = midpoint("wheel_RL", "wheel_RR");
    adjustment.rotation.y = -Math.atan2(front.x - rear.x, front.z - rear.z);
    adjustment.updateMatrixWorld(true);
    const bounds = new Box().setFromObject(adjustment);
    const size = bounds.getSize(new Vector());
    const center = bounds.getCenter(new Vector());
    if (![size.x, size.y, size.z].every(v => Number.isFinite(v) && v > .05)) return null;
    if (!originalShapeModels.has(label)) adaptSheetMetal(original, label, car, bounds, size, center, tools);
    adjustment.position.set(-center.x, -bounds.min.y, -center.z);
    holder.scale.set((car.mirrorWidth ?? car.Wd) / size.x, car.H / size.y, car.L / size.z);

    const brakes = new Map();
    const headlights = new Map();
    original.traverse(node => {
      if (!node.isMesh) return;
      node.castShadow = true;
      node.receiveShadow = true;
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      const recolored = materials.map(material => {
        if (/^(light_front|lamp_front|headlight|headlamp)(_|$)/i.test(material.name) && material.emissive) {
          if (!headlights.has(material)) {
            const lens = material.clone();
            lens.emissiveIntensity = .05;
            headlights.set(material, lens);
          }
          return headlights.get(material);
        }
        if (/^lamp_red(_body)?$/i.test(material.name) && material.emissive) {
          if (!brakes.has(material)) {
            const lens = material.clone();
            lens.emissive.setHex(0x9a1409);
            lens.emissiveIntensity = .12;
            brakes.set(material, lens);
          }
          return brakes.get(material);
        }
        const stripe = label === "cruze-ltz-2014" && material.name === "faixa-preta-LTZ";
        if (!stripe && !/^paint(_body)?(\.\d+)?$/i.test(material.name)) return material;
        if (!paints.has(material)) paints.set(material, new Map());
        const variants = paints.get(material);
        const isFamilySedan = label === "family-sedan";
        const rgb = color & 0xffffff;
        const lightness = (rgb >> 16) * .2126 + (rgb >> 8 & 255) * .7152 + (rgb & 255) * .0722;
        const tint = stripe ? (lightness < 92 ? 0xe8e7df : 0x191b20) : color;
        const tintKey = isFamilySedan ? "sedan/" + tint : tint;
        if (!variants.has(tintKey)) {
          const copy = material.clone();
          copy.color.setHex(tint);
          if (isFamilySedan) {
            // The source sedan's base-color image already contains deep blue paint.
            copy.map = null;
            copy.vertexColors = false;
            copy.metalness = .30;
            copy.roughness = .29;
          }
          if(key==="ferrari_458"&&color===garageGold){
            copy.metalness=.57;copy.roughness=.27;
          }
          addReflection(copy);
          variants.set(tintKey, copy);
        }
        return variants.get(tintKey);
      });
      node.material = Array.isArray(node.material) ? recolored : recolored[0];
    });

    chassis.add(holder);
    root.updateMatrixWorld(true);
    const originalWheels = ["FL","FR","RL","RR"].map(slot => original.getObjectByName("wheel_" + slot));
    const wheels = originalWheels.map((mesh, index) => {
      const joint = new Group();
      const center = root.worldToLocal(mesh.getWorldPosition(new Vector()));
      joint.position.copy(center);
      joint.rotation.order = "YXZ";
      joint.userData.front = index < 2;
      root.add(joint);
      root.updateMatrixWorld(true);
      joint.attach(mesh);
      return joint;
    });
    const grille = window.MTAFronts?.mount(key, car, original, tools);
    if (grille) {
      chassis.add(grille);
      holder.attach(grille);
    }
    const equinoxPanels = window.MTAFronts?.mountEquinox(key, car, original, tools) ?? [];
    const tailPanel = equinoxPanels.find(part => part.name==="eq-rear");
    if (tailPanel) {
      const paint = original.getObjectByName("body_1")?.material;
      if (paint?.name==="paint_body") {
        original.traverse(node => {
          if (node.isMesh && /^(lamp_red_body|light_rear_body)$/.test(node.material?.name)) node.material=paint;
        });
        brakes.clear();
      }
      brakes.set(tailPanel.material,tailPanel.material);
    }
    for (const part of [...equinoxPanels, ...(window.MTAFronts?.mountCamaroSides(key, car, original, tools) ?? [])]) {
      chassis.add(part);
      holder.attach(part);
    }
    const rearLens = window.MTAFronts?.mountCamaroTail(key, car, original, tools);
    if (rearLens) {
      chassis.add(rearLens);
      holder.attach(rearLens);
      brakes.set(rearLens.material, rearLens.material);
    }
    holder.name = "carroceria-glb:" + label;
    holder.userData.design = car.customBody?.design ?? label;
    const cabin = cabinControls(original, tools);
    const medium = mountMediumRoadBody(key, original, holder, tools);
    const wheelDetails = medium && ["cruze_ltz_2014","ferrari_458"].includes(key) ? buildWheelDetails(wheels, tools) : [];
    return { holder, near: adjustment, medium, wheels, wheelDetails, distanceParts:medium?.userData.distanceParts,
      brakes: [...brakes.values()],
      headlights: [...headlights.values()], ...cabin };
  }


  function attachBike(car, chassis, steering, tools) {
    if (car.skate || car.cruiser) return null;
    const label = car.bike ? "city-bicycle" : car.scooter ? "electric-kick-scooter"
      : car.sport ? "sport-motorcycle" : "motor-scooter";
    const source = models.get(label);
    if (!source) return null;
    const { Group, Box, Vector } = tools;
    const body = source.clone(true);
    const adjust = new Group();
    const holder = new Group();
    adjust.add(body);
    holder.add(adjust);
    holder.name = "duas-rodas-glb:" + label;

    const front = body.getObjectByName("wheel_F");
    const rear = body.getObjectByName("wheel_R");
    const axle = front.getWorldPosition(new Vector()).sub(rear.getWorldPosition(new Vector()));
    adjust.rotation.y = -Math.atan2(axle.x, axle.z);
    adjust.updateMatrixWorld(true);
    const bounds = new Box().setFromObject(adjust);
    const size = bounds.getSize(new Vector());
    const center = bounds.getCenter(new Vector());
    if (![size.x, size.y, size.z].every(v => Number.isFinite(v) && v > .05)) return null;
    adjust.position.set(-center.x, -bounds.min.y, -center.z);
    holder.scale.set(car.Wd / size.x, car.H / size.y, car.L / size.z);
    body.traverse(node => {
      if (!node.isMesh) return;
      node.castShadow = true;
      node.receiveShadow = true;
    });

    chassis.add(holder);
    chassis.updateWorldMatrix(true, true);
    const handlebar = body.getObjectByName("handlebar") || body.getObjectByName("steering") || body.getObjectByName("fork");
    if (handlebar) steering.attach(handlebar);
    const wheels = [front, rear].map((wheel, index) => {
      const parent = index === 0 ? steering : chassis;
      const pivot = new Group();
      parent.add(pivot);
      pivot.position.copy(parent.worldToLocal(wheel.getWorldPosition(new Vector())));
      pivot.attach(wheel);
      return pivot;
    });
    const cranks = body.getObjectByName("cranks");
    const bar = handlebar?.getObjectByName("handlebar_mesh") || handlebar;
    let grips = null;
    if (bar) {
      const limits = new Box().setFromObject(bar);
      const width = limits.max.x - limits.min.x;
      const y = limits.max.y - .025;
      const z = limits.min.z + (limits.max.z - limits.min.z) * .28;
      grips = {};
      for (const [side, x] of [["L", limits.max.x - width * .10], ["R", limits.min.x + width * .10]]) {
        const pick = new Group();
        pick.name = "guidão-" + side;
        pick.position.copy(steering.worldToLocal(new Vector(x, y, z)));
        steering.add(pick);
        grips[side] = pick;
      }
    }
    return { holder, wheels, cranks, grips, kickstand: body.getObjectByName("kickstand") };
  }

  const specialParts = {
    speedboat: ["propeller_L", "propeller_R"],
    "light-aircraft": ["propeller"],
    "light-helicopter": ["main_rotor", "tail_rotor"],
    galleon: ["rudder", "wheel", "sails_furled"],
  };
  const specialKeys = { lancha: "speedboat", tecoteco: "light-aircraft", beijaflor: "light-helicopter",
    beijaflor_militar: "light-helicopter", pirata_brigue: "galleon" };
  const militaryHeliPaints=new WeakMap();
  function paintMilitaryHeli(material){
    const colors={skin:0x556249,paint_navy:0x384536,paint_white:0x637053};
    const color=colors[material.name];
    if(!color)return material;
    let paint=militaryHeliPaints.get(material);
    if(!paint){
      paint=material.clone();paint.color.setHex(color);paint.map=null;paint.metalness=.10;paint.roughness=.86;
      militaryHeliPaints.set(material,paint);
    }
    return paint;
  }

  function attachSpecial(key, car, assembly, tools) {
    const label = specialKeys[key];
    const source = models.get(label);
    if (!source) return;
    const { Group, Box, Vector } = tools;
    const original = source.clone(true);
    const shape = new Group();
    shape.add(original);
    shape.name = "veiculo-especial-glb:" + label;
    const bounds = new Box().setFromObject(original);
    const size = bounds.getSize(new Vector());
    const center = bounds.getCenter(new Vector());
    if (![size.x, size.y, size.z].every(value => Number.isFinite(value) && value > .05)) return;
    const pirate = key === "pirata_brigue";
    const vertical = car.H / size.y;
    const draft = pirate ? 1.08 : key === "lancha" ? .25 : 0;
    original.position.set(-center.x, -bounds.min.y - draft / vertical, -center.z);
    const lengthScale = car.L / size.z;
    shape.scale.set(key === "lancha" ? car.Wd / size.x : lengthScale, vertical, lengthScale);
    const moving = specialParts[label].map(part => original.getObjectByName(part));
    const preserved = new Set([assembly.flame, assembly.disc, assembly.gear]);
    for (const piece of assembly.chassis.children) {
      if (piece.isMesh && !preserved.has(piece)) piece.visible = false;
    }
    original.traverse(node => {
      if (!node.isMesh) return;
      node.castShadow = true;
      node.receiveShadow = true;
      if(car.armedHeli)node.material=Array.isArray(node.material)?node.material.map(paintMilitaryHeli):paintMilitaryHeli(node.material);
    });
    assembly.chassis.add(shape);
    assembly.specialVisual = shape;
    if (label === "light-helicopter") {
      [assembly.rotor, assembly.tailR] = moving;
      const rotor = assembly.rotor.getWorldPosition(new Vector());
      assembly.disc.position.copy(assembly.chassis.worldToLocal(rotor));
      assembly.disc.scale.setScalar(lengthScale * .86);
    } else if (key === "tecoteco") {
      assembly.prop = moving[0];
      const prop = assembly.prop.getWorldPosition(new Vector());
      assembly.disc.position.copy(assembly.chassis.worldToLocal(prop));
    } else if (pirate) {
      const [rudder, wheel, furled] = moving;
      furled.visible = false;
      assembly.helm = { rudder, wheel };
      const position = assembly.chassis.worldToLocal(wheel.getWorldPosition(new Vector()));
      assembly.crewSeat = { x: position.x, y: position.y - .30, z: position.z - .38, s: car.seat.s };
    } else {
      assembly.boatProps = moving;
    }
  }

  function addFireBody(paint, trim, vehicle, { box, cylinder, matrix, tint }) {
    const { L, H, Wd, cab } = vehicle;
    const rear = -L / 2 + .055, front = L / 2;
    const equipmentFront = cab.zRB - .14;
    const bay = (rear + equipmentFront) / 2, length = equipmentFront - rear;
    const steel = tint(0xc0c4c5), dark = tint(0x272c30), rubber = tint(0x181d20);
    const shadow = tint(0x63302a), reflector = tint(0xf4c54d), pale = tint(0xffefe0);
    const red = tint(0x9c2024), redLens = tint(0xce2429);
    const boxAt = (target, x, y, z, sx, sy, sz, color) =>
      target.add(box, matrix(x, y, z, 0, sx, sy, sz), color);
    const panel = (...args) => boxAt(trim, ...args);
    const painted = (...args) => boxAt(paint, ...args, [1, 1, 1]);

    painted(0, (H + 1.08) / 2, bay, Wd - .055, H - 1.08, length);
    painted(0, H + .035, bay, Wd - .11, .10, length - .075);
    panel(0, H + .1, bay, Wd - .18, .045, length - .17, steel);
    panel(0, .91, rear - .036, Wd + .12, .25, .25, steel);
    panel(0, .72, front + .10, Wd + .03, .25, .20, steel);
    panel(0, 1.19, front + .16, Wd * .55, .65, .085, dark);
    for (let j = 0; j < 7; j++) panel(0, .924 + j * .081, front + .207, Wd * .53, .015, .027, steel);
    panel(0, 1.24, front + .223, Wd * .09, .10, .022, shadow);
    for (const side of [-1, 1]) {
      const x = side * (Wd / 2 + .006);
      panel(x, 1.15, bay, .047, .11, length + .04, reflector);
      panel(x, 1.24, bay, .048, .035, length + .04, pale);
      panel(x, H - .17, bay, .049, .15, length - .10, shadow);
      for (let j = 0; j < 3; j++) {
        const z = rear + (j + .5) * length / 3;
        const width = length / 3 - .14;
        panel(x, 1.96, z, .045, 1.18, width, dark);
        panel(x + side * .025, 1.96, z, .030, 1.10, width - .075, steel);
        for (let rib = 0; rib < 15; rib++) {
          panel(x + side * .046, 1.45 + rib * .069, z, .012, .017, width - .095, tint(rib % 2 ? 0x838d94 : 0x9da5a9));
        }
        panel(x + side * .071, 1.49, z, .039, .060, .29, dark);
      }
      const doorZ = (cab.zFB + cab.zRB) / 2;
      panel(x - side * .04, 1.47, doorZ, .06, .045, 1.18, shadow);
      panel(x, 1.35, doorZ - .43, .06, .12, .30, rubber);
      panel(x, .89, doorZ, .14, .083, 1.28, steel);
      panel(x, .66, doorZ, .14, .075, .93, steel);
      panel(side * (Wd / 2 + .14), 1.83, cab.zFB + .08, .31, .062, .065, dark);
      panel(side * (Wd / 2 + .28), 1.87, cab.zFB + .07, .13, .37, .14, rubber);
      panel(side * (Wd / 2 + .28), 1.87, cab.zFB - .009, .10, .31, .019, steel);
      panel(side * (Wd / 2 - .27), 1.06, front + .16, .38, .23, .083, rubber);
      panel(side * (Wd / 2 - .27), 1.08, front + .205, .29, .11, .030, pale);
      panel(side * (Wd / 2 - .19), 1.22, front + .20, .13, .085, .030, reflector);
      panel(side * (Wd / 2 - .16), 1.40, rear - .045, .25, .37, .050, dark);
      panel(side * (Wd / 2 - .16), 1.49, rear - .075, .19, .12, .024, redLens);
      panel(side * (Wd / 2 - .16), 1.34, rear - .076, .19, .083, .024, reflector);
      panel(side * .39, H + .22, bay, .057, .09, length * .96, steel);
      panel(side * .24, H + .35, bay + .18, .045, .06, length * .76, steel);
      panel(side * (Wd / 2 - .15), H + .15, bay, .10, .10, length - .17, dark);
    }
    for (let j = 0; j < 13; j++) panel(0, H + .21, rear + .19 + j * (length - .39) / 12, .80, .038, .055, steel);

    const rearFace = rear - .083;
    const stripeHeight = .13;
    for (let j = 0; j < 8; j++) {
      const y = 1.47 + j * stripeHeight;
      const color = j % 2 ? red : reflector;
      for (const side of [-1, 1]) {
        const end = side * (Wd / 2 - .32);
        trim.quad([0, y, rearFace], [end, y + .23, rearFace], [end, y + .23 + stripeHeight, rearFace], [0, y + stripeHeight, rearFace],
          color, undefined, [0, 0, -1]);
      }
    }
    const cap = (x, y, z, radius, depth, color) =>
      trim.add(cylinder, matrix(x, y, z, 0, radius * 2, depth, radius * 2, Math.PI / 2), color);
    panel(0, 1.79, rearFace - .041, .88, .38, .11, dark);
    for (const x of [-.29, 0, .29]) {
      cap(x, 1.79, rearFace - .125, .082, .076, steel);
      cap(x, 1.79, rearFace - .172, .049, .027, x === 0 ? redLens : dark);
    }
    panel(0, H + .01, cab.zFT - .24, Wd * .79, .103, .29, rubber);
    panel(0, H + .078, cab.zFT - .24, Wd * .75, .070, .238, red);
  }

  return Object.freeze({ register, traffic, preferredTraffic, choosePaint, buildRoadGeometry, addFireBody, loadModels, loadFormula, attachModel, cabinControls, attachRoadCabin, attachRoadAero, attachBike, attachSpecial, setEnvironment,
    buildPirate, buildScooter, buildCruiser, positionEspadartePlate, moorings, parked, formulaTeams, garageFormulas, garageGold });
})();
