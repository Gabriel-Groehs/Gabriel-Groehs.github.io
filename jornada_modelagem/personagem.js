(() => {
  "use strict";

  const canvas = document.getElementById("iris");
  const portrait = document.getElementById("iris-lab");
  const ctx = canvas.getContext("2d");
  const faceCtx = portrait.getContext("2d");
  if (!ctx || !faceCtx) return;

  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const mesh = [];
  const TAU = 2 * Math.PI;
  const palette = {
    pele: [168, 105, 77], sombra: [119, 67, 54], cabelo: [43, 34, 49],
    mecha: [65, 44, 51], linho: [180, 143, 104], capa: [39, 111, 119],
    dobra: [28, 73, 89], agua: [79, 172, 164], ouro: [220, 154, 68],
    creme: [255, 228, 150], couro: [101, 63, 63], bota: [55, 46, 58],
    calca: [65, 76, 98], prata: [174, 192, 206], aco: [105, 141, 161], acoEscuro: [68, 91, 112], escuro: [32, 29, 42], olho: [83, 190, 169]
  };
  const sub = (a, b) => a.map((n, i) => n - b[i]);
  const scale = (a, k) => a.map(n => n * k);
  const dot = (a, b) => a.reduce((sum, n, i) => sum + n * b[i], 0);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = a => scale(a, 1 / Math.max(.000001, Math.hypot(...a)));

  function face(vertices, color, glow = false) {
    const normal = unit(cross(sub(vertices[1], vertices[0]), sub(vertices[2], vertices[0])));
    const center = [0, 1, 2].map(axis => vertices.reduce((sum, v) => sum + v[axis], 0) / vertices.length);
    mesh.push({ vertices, color: palette[color] || color, normal, center, glow });
  }

  function ball(center, radii, color, sides = 10, rings = 5, glow = false) {
    const get = (i, j) => {
      const angle = i * TAU / sides;
      const lat = Math.PI * (j / rings - .5);
      return [center[0] + radii[0] * Math.cos(lat) * Math.cos(angle),
        center[1] + radii[1] * Math.sin(lat), center[2] + radii[2] * Math.cos(lat) * Math.sin(angle)];
    };
    for (let j = 0; j < rings; j++) {
      for (let i = 0; i < sides; i++) {
        const a = get(i, j), b = get(i, j + 1), c = get(i + 1, j + 1), d = get(i + 1, j);
        face(j === 0 ? [a, b, c] : j === rings - 1 ? [a, b, d] : [a, b, c, d], color, glow);
      }
    }
  }

  function tube(a, b, r1, r2, color, sides = 8, depth = 1) {
    const axis = unit(sub(b, a));
    const u = unit(cross(axis, Math.abs(axis[1]) > .9 ? [0, 0, 1] : [0, 1, 0]));
    const v = cross(u, axis);
    const ring = (p, r) => Array.from({ length: sides }, (_, i) => {
      const angle = i * TAU / sides;
      return p.map((n, k) => n + r * (u[k] * Math.cos(angle) + depth * v[k] * Math.sin(angle)));
    });
    const first = ring(a, r1);
    const last = ring(b, r2);
    for (let i = 0; i < sides; i++) {
      const next = (i + 1) % sides;
      face([first[i], last[i], last[next], first[next]], color);
      face([a, first[i], first[next]], color);
      face([b, last[next], last[i]], color);
    }
  }

  // Bota, polaina e pernas em leve contrapposto.
  for (const [x, z, tilt] of [[-.22, .06, -.02], [.24, -.11, .045]]) {
    ball([x, .20, z + .105], [.18, .16, .275], "bota");
    tube([x, .18, z], [x + tilt, .68, z], .145, .145, "couro", 8, .86);
    tube([x + tilt, .57, z], [x + tilt, .67, z], .154, .166, "bota");
    tube([x + tilt, .63, z], [x * .72, 1.38, z - .025], .128, .186, "calca");
    ball([x + tilt, .63, z + .12], [.09, .045, .04], "ouro", 8, 4);
    face([[x - .10, .63, z + .131], [x + .10, .63, z + .131],
      [x + .072, .29, z + .15], [x - .069, .27, z + .15]], "acoEscuro");
  }

  // Capa com costura dourada e dobras em geometria.
  const ombros = [[-.59, 1.98, -.19], [-.35, 2.12, -.32], [0, 2.15, -.42], [.36, 2.11, -.32], [.54, 1.94, -.19]];
  const barra = [[-.77, .52, -.27], [-.57, .42, -.70], [-.14, .55, -.59], [.25, .38, -.76], [.62, .71, -.42]];
  ombros.slice(0, -1).forEach((p, i) => {
    face([p, ombros[i + 1], barra[i + 1], barra[i]], i % 2 ? "dobra" : "capa");
    face([p.map((n, k) => n * .1 + barra[i][k] * .9),
      ombros[i + 1].map((n, k) => n * .1 + barra[i + 1][k] * .9), barra[i + 1], barra[i]], "ouro");
  });

  tube([0, 1.02, 0], [0, 1.46, 0], .49, .38, "capa", 10, .68);
  tube([0, 1.39, 0], [0, 2.0, -.01], .365, .50, "capa", 10, .65);
  ball([0, 1.97, 0], [.51, .25, .335], "dobra");
  ball([-.42, 1.99, .01], [.225, .16, .24], "agua", 8);
  ball([.42, 1.99, .01], [.225, .16, .24], "agua", 8);
  ball([-.49, 2.04, .045], [.225, .15, .233], "aco", 8, 4);
  ball([.51, 2.041, .037], [.242, .161, .232], "prata", 8, 4);
  ball([.568, 1.953, .053], [.159, .07, .175], "acoEscuro", 8, 4);
  face([[-.28, 1.41, .287], [.24, 1.41, .295], [.19, 1.095, .332], [0, .99, .341], [-.188, 1.086, .323]], "dobra");
  face([[-.047, 1.31, .309], [0, 1.34, .31], [.047, 1.31, .309], [0, 1.22, .324]], "ouro");
  tube([0, 1.40, 0], [0, 1.52, 0], .404, .390, "couro", 10, .71);
  ball([0, 1.465, .275], [.098, .075, .038], "ouro", 8, 4);
  ball([0, 1.465, .311], [.047, .043, .025], "escuro", 8, 4);
  tube([-.3, 2.07, .25], [.30, 1.49, .25], .046, .045, "linho", 6);
  ball([.38, 1.305, .19], [.196, .215, .105], "couro");
  ball([.38, 1.36, .28], [.159, .095, .038], "linho");
  ball([.38, 1.31, .31], [.038, .052, .023], "ouro", 8, 4);

  // Braço da espada e braço de descanso.
  tube([-.43, 1.98, 0], [-.69, 1.63, .09], .16, .122, "capa");
  tube([-.69, 1.63, .09], [-.82, 1.83, .33], .127, .093, "linho");
  tube([-.76, 1.73, .24], [-.81, 1.81, .30], .122, .108, "couro");
  ball([-.84, 1.87, .37], [.13, .078, .119], "pele");
  tube([.48, 1.96, 0], [.66, 1.61, .03], .145, .114, "capa");
  tube([.66, 1.61, .03], [.58, 1.36, .17], .115, .085, "linho");
  tube([.61, 1.45, .12], [.58, 1.37, .16], .103, .093, "couro");
  ball([.56, 1.29, .19], [.085, .104, .074], "pele");

  // Cabeça, cachos, lenço dobrado e brinco.
  tube([0, 2.02, .015], [0, 2.40, .015], .145, .14, "sombra");
  ball([0, 2.13, .02], [.322, .118, .255], "ouro");
  ball([.02, 2.22, .025], [.289, .092, .226], "ouro");
  face([[.13, 2.18, .23], [.235, 2.15, .20], [.31, 1.68, .20], [.11, 1.78, .34]], "ouro");
  ball([0, 2.64, -.07], [.43, .48, .336], "cabelo");
  ball([0, 2.60, .105], [.356, .399, .272], "pele", 14, 8);
  ball([0, 2.45, .222], [.238, .207, .153], "pele", 12, 7);
  for (const sign of [-1, 1]) {
    ball([sign * .342, 2.58, .063], [.078, .125, .082], "pele", 8);
    ball([sign * .375, 2.505, .108], [.027, .046, .027], "ouro", 8, 4);
    ball([sign * .137, 2.624, .343], [.08, .044, .03], "escuro", 10, 6);
    ball([sign * .128, 2.626, .367], [.029, .029, .016], "olho", 8, 5);
    ball([sign * .13 - .006, 2.64, .380], [.009, .008, .007], "creme", 6, 4);
    tube([sign * .065, 2.719, .352], [sign * .21, 2.736, .318], .026, .019, "cabelo", 6);
    for (let i = 0; i < 3; i++) ball([sign * (.16 + i * .029), 2.55 - i * .011, .358 - i * .017], [.011, .008, .008], "sombra", 6, 4);
  }
  ball([0, 2.55, .38], [.067, .079, .07], "pele", 9, 5);
  ball([.012, 2.415, .364], [.071, .013, .011], "sombra", 8, 4);
  [
    [-.34, 2.80, .13, .15], [-.27, 2.93, .17, .19], [-.09, 3.02, .15, .21], [.12, 3.02, .105, .19],
    [.30, 2.91, .065, .18], [.36, 2.77, .065, .134], [-.39, 2.59, -.025, .108],
    [.40, 2.63, -.045, .123], [.28, 2.94, -.218, .18], [.25, 3.03, -.30, .137], [.19, 3.12, -.33, .115],
    [-.24, 2.84, .28, .124], [-.085, 2.914, .29, .138], [.072, 2.946, .24, .13]
  ].forEach(([x, y, z, r], i) => ball([x, y, z], [r, r * 1.04, r * .89], i % 3 ? "cabelo" : "mecha", 9));
  tube([.16, 3.02, -.33], [.25, 3.11, -.33], .13, .13, "ouro", 8, .83);

  // A espada se move em torno do punho, com lâmina, gume e guarda em volumes separados.
  const swordPivot = [-.84, 1.875, .37];
  const swordStart = mesh.length;
  const local = ([x, y, z]) => [swordPivot[0] + x, swordPivot[1] + y, swordPivot[2] + z];
  const swordFace = (vertices, color, glow = false) => face(vertices.map(local), color, glow);
  tube(local([0, -.22, 0]), local([0, .21, 0]), .068, .062, "couro");
  for (const y of [-.19, -.11, -.035, .045, .127]) {
    tube(local([0, y, 0]), local([0, y + .027, 0]), .071, .069, "acoEscuro");
  }
  ball(local([0, -.25, 0]), [.098, .071, .069], "ouro", 8, 4);
  tube(local([-.29, .25, 0]), local([.29, .25, 0]), .061, .061, "ouro", 8);
  ball(local([-.29, .235, .005]), [.081, .061, .06], "ouro", 8, 4);
  ball(local([.29, .235, .005]), [.081, .061, .06], "ouro", 8, 4);
  ball(local([0, .275, .032]), [.105, .103, .047], "acoEscuro", 8, 5);
  swordFace([[-.035, .275, .079], [0, .316, .087], [.035, .275, .079], [0, .237, .087]], "agua", true);
  for (const z of [-1, 1]) {
    swordFace([[-.12, .33, .012 * z], [-.087, 1.36, .009 * z], [0, 1.58, .002 * z],
      [0, 1.33, .043 * z], [0, .33, .052 * z]], "prata");
    swordFace([[0, .33, .052 * z], [0, 1.33, .043 * z], [0, 1.58, .002 * z],
      [.087, 1.36, .009 * z], [.12, .33, .012 * z]], "aco");
    swordFace([[-.014, .39, .054 * z], [-.011, 1.14, .047 * z],
      [0, 1.25, .047 * z], [.011, 1.14, .047 * z], [.014, .39, .054 * z]], "agua", true);
  }
  for (const sign of [-1, 1]) {
    swordFace([[sign * .12, .33, -.012], [sign * .087, 1.36, -.009], [0, 1.58, 0],
      [sign * .087, 1.36, .009], [sign * .12, .33, .012]], "prata");
  }
  const source = mesh.slice();
  mesh.length = 0;
  tube([0, -.14, 0], [0, .055, 0], .99, .86, [69, 82, 104], 12);
  tube([0, -.025, 0], [0, .005, 0], .93, .91, [106, 103, 111], 12);
  const stage = mesh.slice();
  const keyLight = unit([-.6, .82, .47]);

  function matrix(angle, tilt) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const q = Math.cos(tilt), r = Math.sin(tilt);
    return ([x, y, z]) => {
      const depth = -x * s + z * c;
      return [x * c + z * s, y * q - depth * r, y * r + depth * q];
    };
  }

  function draw(context, angle, time, isGuide, phase = 0) {
    const { width: w, height: h } = context.canvas;
    const tilt = .135;
    const rotation = matrix(angle, tilt);
    const size = isGuide ? h * .226 : 125;
    const cx = w * .55;
    const cy = isGuide ? h * .875 : h * .865;
    const screen = ([x, y]) => [cx + size * x, cy - size * y];
    context.clearRect(0, 0, w, h);
    if (!isGuide) {
      const haze = context.createRadialGradient(cx, 293, 34, cx, 293, 200);
      haze.addColorStop(0, "#a6b5bd29");
      haze.addColorStop(1, "#a6b5bd00");
      context.fillStyle = haze;
      context.fillRect(0, 0, w, h);
      context.save();
      context.translate(cx, cy + 9);
      context.scale(1, .26);
      for (const [rad, color] of [[207, "#edc5874d"], [175, "#b7dacc38"], [135, "#f6ce9133"]]) {
        context.beginPath();
        context.arc(0, 0, rad, 0, TAU);
        context.strokeStyle = color;
        context.lineWidth = 1.8;
        context.stroke();
      }
      context.restore();
      for (let i = 0; i < 24; i++) {
        const x = 64 + ((i * 137) % 497) + 2.5 * Math.sin(time + i);
        const y = 49 + ((i * 79) % 373) + 4 * Math.cos(time + i);
        context.fillStyle = i % 3 ? "#f9d99660" : "#bbf0df9a";
        context.fillRect(x, y, i % 3 ? 2 : 3, i % 3 ? 2 : 3);
      }
    }

    const swordAngle = (isGuide ? [.24, .43, .11][phase] : .3) + .029 * Math.sin(time * 2.6);
    const c = Math.cos(swordAngle), s = Math.sin(swordAngle);
    const sword = point => {
      const [x, y, z] = sub(point, swordPivot);
      return rotation([swordPivot[0] + x * c - y * s, swordPivot[1] + x * s + y * c, swordPivot[2] + z]);
    };
    const swordNormal = ([x, y, z]) => rotation([x * c - y * s, x * s + y * c, z]);
    const shapes = source.map((shape, i) => {
      const armed = i >= swordStart;
      const transform = armed ? sword : rotation;
      return { shape, transform, normalize: armed ? swordNormal : rotation, z: transform(shape.center)[2] };
    });
    const ground = matrix(-.25, tilt);
    shapes.push(...stage.map(shape => ({ shape, transform: ground, normalize: ground, z: ground(shape.center)[2] })));
    shapes.sort((a, b) => a.z - b.z);
    for (const { shape, transform, normalize } of shapes) {
      const normal = normalize(shape.normal);
      const intensity = shape.glow ? 1.28 : .67 + .48 * Math.max(0, dot(normal, keyLight));
      const material = isGuide && shape.glow ? [[95, 223, 205], [252, 190, 94], [199, 174, 250]][phase] : shape.color;
      const color = material.map((n, i) => Math.min(255, Math.round(n * intensity + 7 * i)));
      context.beginPath();
      shape.vertices.forEach(([x, y, z], i) => {
        const p = screen(transform([x, y, z]));
        if (i === 0) context.moveTo(...p);
        else context.lineTo(...p);
      });
      context.closePath();
      context.fillStyle = "rgb(" + color.join(",") + ")";
      context.fill();
      context.strokeStyle = context.fillStyle;
      context.lineWidth = .5;
      context.stroke();
    }
  }

  let angle = .26;
  let aim = .26;
  let drag = null;
  let visible = true;
  let guideVisible = false;
  let phase = 0;
  let frame = 0;
  let lastDraw = -100;
  const still = () => draw(ctx, aim, 0, false);
  const companion = (time = 0) => draw(faceCtx, [-.22, .05, -.12][phase] + .035 * Math.sin(time), time, true, phase);
  function tick(ms) {
    if (ms - lastDraw >= 30) {
      const time = ms / 1000;
      if (visible) {
        angle += (aim - angle) * .22;
        draw(ctx, angle + .055 * Math.sin(time * 1.35), time, false);
      }
      if (guideVisible) companion(time);
      lastDraw = ms;
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    if ((visible || guideVisible) && !reduce.matches && !document.hidden) {
      if (!frame) frame = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      if (visible) still();
      if (guideVisible) companion();
    }
  }
  function turn(value) {
    aim = (aim + value) % TAU;
    if (reduce.matches) still();
  }
  document.getElementById("girar-esq").addEventListener("click", () => turn(-.45));
  document.getElementById("girar-dir").addEventListener("click", () => turn(.45));
  canvas.addEventListener("pointerdown", e => {
    if (!e.isPrimary || e.button !== 0) return;
    drag = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", e => {
    if (drag === null || !e.isPrimary) return;
    turn((e.clientX - drag) * .012);
    drag = e.clientX;
  });
  canvas.addEventListener("lostpointercapture", () => { drag = null; });
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.target === canvas) visible = entry.isIntersecting;
        else guideVisible = entry.isIntersecting;
      }
      sync();
    });
    observer.observe(canvas);
    observer.observe(portrait);
  }
  reduce.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  window.JornadaIris = {
    setStage(index) {
      phase = index;
      companion();
    }
  };
  companion();
  still();
  sync();
})();
