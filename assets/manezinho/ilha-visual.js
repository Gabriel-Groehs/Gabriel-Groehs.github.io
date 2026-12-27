/* Manezinho GTA — Ilha real: aparência (fachadas, telhados, asfalto, chão, placas e painel de rua).
   Usado só por ilha-motor.js. Texturas de asfalto, calçada e grama: Tevy, CC0 (ruas-texturas.js). */
window.MTAIlhaVisual = (() => {
  "use strict";
  const CEL = 256, GRADE = 8;             // atlas 2048×2048: linhas = tipo de fachada, colunas = variações
  const noite = { value: 0 };

  // ---------------------------------------------------------------- atlas de fachadas
  // cor: pintura em claro (a cor da parede entra depois); máscara: R vidro, G pode acender, B recebe a cor da parede
  function atlas() {
    const cor = document.createElement("canvas"), masc = document.createElement("canvas");
    cor.width = cor.height = CEL * GRADE;
    masc.width = masc.height = CEL * GRADE / 2;
    const c = cor.getContext("2d"), m = masc.getContext("2d");
    m.scale(.5, .5);
    let s = 7;
    const rnd = () => { s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6D2B79F5 | 0; return ((s ^ s >>> 14) >>> 0) / 4294967296; };
    const R = (x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
    const Q = (x, y, w, h, f) => { m.fillStyle = f; m.fillRect(x, y, w, h); };
    const solido = (x, y, w, h, f) => { R(x, y, w, h, f); Q(x, y, w, h, "#000"); };
    function grad(x, y, w, h, ...cores) { const g = c.createLinearGradient(x, y, x, y + h); cores.forEach((k, i) => g.addColorStop(i / (cores.length - 1), k)); R(x, y, w, h, g); }
    function reboco(forca = 1) {
      R(0, 0, CEL, CEL, "#f4f2ee"); Q(0, 0, CEL, CEL, "#00f");
      for (let k = 0; k < 900; k++) R(rnd() * CEL, rnd() * CEL, 1 + rnd() * 3, 1 + rnd() * 3, `rgba(${rnd() < .5 ? "255,255,255" : "70,64,52"},${.05 * forca * rnd() + .01})`);
      for (let k = 0; k < 5; k++) { const x = rnd() * CEL; grad(x, 0, 2 + rnd() * 9, CEL, `rgba(80,72,58,${.07 * forca})`, "rgba(80,72,58,0)"); }
    }
    function vidro(x, y, w, h, o = {}) {
      grad(x, y, w, h, o.a ?? "#6f8694", o.b ?? "#2c3a45", o.c ?? "#1d2830");
      Q(x, y, w, h, o.apaga ? "#f00" : "#ff0");
      c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
      if (o.cortina) { const l = w * (.25 + rnd() * .35), dx = rnd() < .5 ? x : x + w - l; R(dx, y, l, h, "rgba(232,226,210,.62)"); for (let k = 3; k < l; k += 7) R(dx + k, y, 2, h, "rgba(120,112,96,.18)"); }
      if (o.persiana) for (let k = 0; k < h * .55; k += 5) R(x, y + k, w, 3, "rgba(225,226,222,.55)");
      c.fillStyle = "rgba(255,255,255,.10)"; c.beginPath(); c.moveTo(x + w * .1, y); c.lineTo(x + w * .42, y); c.lineTo(x + w * .16, y + h); c.lineTo(x - w * .16, y + h); c.fill();
      c.restore();
    }
    function janela(x, y, w, h, o = {}) {
      const e = o.moldura ?? "#e9e9e6", g = o.g ?? 5;
      R(x - 5, y - 5, w + 10, h + 10, "rgba(60,55,45,.20)");
      solido(x, y, w, h, e);
      vidro(x + g, y + g, w - 2 * g, h - 2 * g, o);
      const n = o.folhas ?? 2;
      for (let k = 1; k < n; k++) solido(x + w * k / n - 3, y + g, 5, h - 2 * g, e);
      if (o.travessa) solido(x + g, y + h * .3, w - 2 * g, 4, e);
      grad(x + g, y + g, w - 2 * g, 13, "rgba(0,0,0,.55)", "rgba(0,0,0,0)");
      R(x + g, y + g, 5, h - 2 * g, "rgba(0,0,0,.25)");
      if (o.grade) for (let k = 12; k < w - 6; k += 13) solido(x + k, y + g, 2, h - 2 * g, "#d9d8d2");
      solido(x - 8, y + h, w + 16, 7, "#d6d2c8");
      R(x - 8, y + h + 7, w + 16, 4, "rgba(0,0,0,.28)");
      for (const q of [x - 5, x + w]) grad(q, y + h + 11, 5, 46, "rgba(70,62,46,.26)", "rgba(70,62,46,0)");
      if (o.venez) for (const q of [x - w * .5 - 3, x + w + 3]) { solido(q, y - 2, w * .5, h + 4, o.venez); for (let k = 5; k < h - 4; k += 7) R(q + 5, y + k, w * .5 - 10, 3, "rgba(0,0,0,.28)"); }
    }
    const ar = (x, y) => { solido(x, y, 50, 32, "#e4e4df"); c.strokeStyle = "#8b8d8c"; c.lineWidth = 2; c.beginPath(); c.arc(x + 18, y + 16, 12, 0, 7); c.stroke(); R(x, y + 32, 50, 4, "rgba(0,0,0,.35)"); };
    const laje = () => { R(0, 0, CEL, 9, "#dedad1"); R(0, 9, CEL, 6, "rgba(0,0,0,.22)"); };
    const porta = (x, w, h, f) => { solido(x - 5, CEL - h - 5, w + 10, h + 5, "#e8e4da"); solido(x, CEL - h, w, h, f); for (let k = 0; k < 3; k++) { R(x + 9, CEL - h + 12 + k * h / 3, w - 18, h / 3 - 20, "rgba(0,0,0,.16)"); R(x + 9, CEL - h + 12 + k * h / 3, w - 18, 3, "rgba(0,0,0,.3)"); } solido(x + w - 13, CEL - h / 2, 5, 10, "#c9b27a"); };
    const portao = (x, w, h, f, passo) => { solido(x, CEL - h, w, h, f); for (let k = 0; k < h; k += passo) R(x, CEL - h + k, w, 2, "rgba(0,0,0,.25)"); grad(x, CEL - h, w, 20, "rgba(0,0,0,.45)", "rgba(0,0,0,0)"); };
    const calda = () => grad(0, CEL - 44, CEL, 44, "rgba(74,66,50,0)", "rgba(74,66,50,.30)");
    const des = {
      // 0 casa
      "0,0": () => { reboco(); porta(34, 74, 172, "#7a4a2c"); janela(150, 92, 76, 80, { cortina: 1, grade: 1 }); calda(); },
      "0,1": () => { reboco(); portao(22, 212, 178, "#cfcfc9", 14); calda(); },
      "0,2": () => { reboco(); janela(78, 82, 100, 92, { cortina: 1 }); calda(); },
      "0,3": () => { reboco(); janela(86, 82, 84, 92, { venez: "#8a5a35", cortina: 1 }); calda(); },
      "0,4": () => { reboco(); janela(62, 78, 132, 98, { folhas: 4, persiana: 1 }); calda(); },
      "0,5": () => { reboco(); janela(80, 82, 96, 92, { grade: 1, moldura: "#4c4f52" }); calda(); },
      // 1 residencial com sacada
      "1,0": () => { reboco(); vidro(14, 52, 228, 204); for (const x of [14, 88, 164, 238]) solido(x, 52, 6, 204, "#3b4247"); solido(0, 30, CEL, 20, "#6b5a48"); },
      "1,1": () => { reboco(); solido(18, 44, 220, 212, "#1c1f22"); grad(18, 44, 220, 212, "#0e1012", "#3a3d3f"); solido(118, 44, 26, 212, "#c9c5bb"); },
      "1,2": () => { reboco(); laje(); janela(34, 44, 188, 200, { folhas: 3, cortina: 1, moldura: "#3f464b" }); },
      "1,3": () => { reboco(); laje(); janela(34, 44, 188, 200, { folhas: 4, persiana: 1, moldura: "#f0f0ee" }); },
      "1,4": () => { reboco(); laje(); janela(66, 76, 124, 108, { cortina: 1, moldura: "#3f464b" }); },
      "1,5": () => { reboco(); laje(); janela(30, 76, 110, 108, { persiana: 1 }); janela(178, 78, 44, 50, { folhas: 1 }); ar(172, 170); },
      // 2 residencial simples
      "2,0": () => { reboco(1.6); portao(16, 224, 184, "#8f9598", 9); },
      "2,1": () => { reboco(1.6); porta(40, 84, 178, "#4b5459"); janela(164, 78, 66, 84, { grade: 1 }); calda(); },
      "2,2": () => { reboco(1.6); janela(56, 72, 144, 110, { cortina: 1 }); },
      "2,3": () => { reboco(1.6); janela(56, 72, 144, 110, { persiana: 1 }); ar(178, 204); },
      "2,4": () => { reboco(1.6); janela(26, 74, 104, 106, { cortina: 1 }); janela(178, 76, 46, 52, { folhas: 1 }); },
      "2,5": () => { reboco(1.6); janela(70, 72, 116, 110, { moldura: "#9a7a55", cortina: 1 }); ar(18, 196); },
      // 3 comercial
      ...Object.fromEntries([0, 1, 2, 3, 4, 5].map(k => ["3," + k, () => {
        reboco(.7); laje();
        if (k < 2) { vidro(0, 40, CEL, 216, { b: "#33454f" }); for (const x of [0, 126, 250]) solido(x, 40, 6, 216, "#50585d"); solido(0, 30, CEL, 14, "#50585d"); return; }
        janela(-8, 66, CEL + 16, 128, { folhas: 3 + (k & 1), g: 6, moldura: k & 1 ? "#c9ccce" : "#474e53", persiana: k === 3, cortina: k === 5 });
        if (k === 4) ar(100, 208);
      }])),
      // 4 pele de vidro
      ...Object.fromEntries([0, 1, 2, 3, 4, 5].map(k => ["4," + k, () => {
        R(0, 0, CEL, CEL, "#20303a"); Q(0, 0, CEL, CEL, "#000");
        vidro(0, 0, CEL, 170, { a: "#7e9bab", b: "#456070", c: "#30444f", persiana: k === 3 });
        vidro(0, 174, CEL, 82, { a: "#3a5160", b: "#2c404c", c: "#273841", apaga: 1 });
        for (const x of [0, 84, 168]) solido(x, 0, 4, CEL, "#8f999e");
        for (const y of [0, 170]) solido(0, y, CEL, 5, "#8f999e");
      }])),
      // 5 galpão
      ...Object.fromEntries([0, 1, 2, 3, 4, 5].map(k => ["5," + k, () => {
        R(0, 0, CEL, CEL, "#e7e8e6"); Q(0, 0, CEL, CEL, "#00f");
        for (let x = 0; x < CEL; x += 16) { R(x, 0, 6, CEL, "rgba(0,0,0,.14)"); R(x + 6, 0, 3, CEL, "rgba(255,255,255,.7)"); }
        if (k === 0) portao(20, 216, 226, "#7b8488", 18); else if (k === 1) porta(80, 84, 176, "#59636a"); else if (k & 1) janela(0, 40, CEL, 56, { folhas: 4, apaga: 1 });
        calda();
      }])),
      // 6 lojas no térreo
      ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map(k => ["6," + k, () => {
        const f = ["#1f4e79", "#a3322c", "#e0a526", "#2f6b46", "#32363a", "#7a3f7d", "#d9d4c7", "#c4571f"][k];
        reboco(.7); solido(0, 26, CEL, 50, f); grad(0, 26, CEL, 50, "rgba(255,255,255,.18)", "rgba(0,0,0,.18)"); R(0, 76, CEL, 8, "rgba(0,0,0,.45)");
        // letreiro: barras claras no lugar de letras, sem marca
        for (let x = 44 + k * 4; x < 200; ) { const w = 7 + rnd() * 15; R(x, 42, w, 18, k === 2 || k === 6 ? "rgba(40,40,40,.8)" : "rgba(255,255,255,.88)"); x += w + 5; }
        if (k === 3 || k === 7) { portao(12, 232, 170, "#b9bdbd", 8); return; }
        vidro(12, 86, 232, 150, { a: "#8fa0a8", b: "#59666c", c: "#3b454a" });
        for (let q = 0; q < 9; q++) R(22 + q * 24, 170 + rnd() * 30, 15, 40, `hsla(${rnd() * 360},40%,52%,.6)`);
        solido(12, 236, 232, 20, "#6d6a63"); for (const x of [10, 128, 240]) solido(x, 84, 6, 172, "#d5d6d3");
        solido(134, 92, 50, 164, "#9fb0b7"); vidro(138, 96, 42, 156);
      }])),
      // 7 coberturas e detalhes
      "7,0": () => { R(0, 0, CEL, CEL, "#e6ddd6"); Q(0, 0, CEL, CEL, "#00f"); for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) { const g = c.createLinearGradient(x * 16, 0, x * 16 + 16, 0), v = .86 + rnd() * .14; g.addColorStop(0, `rgba(0,0,0,.42)`); g.addColorStop(.45, `rgba(255,255,255,${.35 * v})`); g.addColorStop(1, "rgba(0,0,0,.38)"); R(x * 16, y * 32, 16, 32, `rgba(${rnd() < .12 ? "60,50,44" : "255,240,230"},${.10 + rnd() * .16})`); R(x * 16, y * 32, 16, 32, g); R(x * 16, y * 32 + 28, 16, 4, "rgba(0,0,0,.40)"); } },
      "7,1": () => { R(0, 0, CEL, CEL, "#dcdad5"); Q(0, 0, CEL, CEL, "#00f"); for (let k = 0; k < 1400; k++) R(rnd() * CEL, rnd() * CEL, 1 + rnd() * 5, 1 + rnd() * 4, `rgba(${rnd() < .5 ? "255,255,255" : "50,48,44"},${rnd() * .10})`); R(0, 0, CEL, 3, "rgba(0,0,0,.2)"); R(0, 0, 3, CEL, "rgba(0,0,0,.2)"); },
      "7,2": () => { R(0, 0, CEL, CEL, "#dddddb"); Q(0, 0, CEL, CEL, "#00f"); for (let x = 0; x < CEL; x += 16) { R(x, 0, 8, CEL, "rgba(0,0,0,.20)"); } for (let y = 0; y < CEL; y += 128) R(0, y, CEL, 4, "rgba(0,0,0,.3)"); },
      "7,3": () => { vidro(0, 0, CEL, CEL, { a: "#a9c3c4", b: "#7d9a9c", c: "#6c898c", apaga: 1 }); solido(0, 0, CEL, 26, "#8f9799"); solido(0, 0, 10, CEL, "#8f9799"); },
      "7,4": () => { for (let x = 0; x < 8; x++) { R(x * 32, 0, 32, CEL, x & 1 ? "#f3efe5" : "#fff"); Q(x * 32, 0, 32, CEL, x & 1 ? "#000" : "#00f"); } },
    };
    for (let l = 0; l < GRADE; l++) for (let k = 0; k < GRADE; k++) {
      for (const g of [c, m]) { g.save(); g.translate(k * CEL, l * CEL); g.beginPath(); g.rect(0, 0, CEL, CEL); g.clip(); }
      (des[l + "," + k] ?? (() => reboco(k === 7 ? 2.4 : 1)))();
      c.restore(); m.restore();
    }
    return [cor, masc];
  }

  // ---------------------------------------------------------------- materiais
  const RUIDO = `
    float mtaH(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float mtaN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mtaH(i),mtaH(i+vec2(1,0)),f.x),mix(mtaH(i+vec2(0,1)),mtaH(i+vec2(1,1)),f.x),f.y); }
  `;
  const REBATE = "totalEmissiveRadiance += diffuseColor.rgb * uRebate;";
  const rebate = { value: .1 };
  const comRebate = p => { p.uniforms.uRebate = rebate; p.fragmentShader = troca("uniform float uRebate;\n" + p.fragmentShader, [["#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + REBATE]]); };
  const troca = (codigo, pares) => pares.reduce((t, [a, b]) => { if (!t.includes(a)) console.warn("Ilha visual: trecho ausente", a); return t.replace(a, b); }, codigo);

  function predio(T, tex) {
    const [cor, masc] = atlas(), uCor = { value: tex(cor, { mapa: true }) }, uMasc = { value: tex(masc, { mapa: true, linear: true }) };
    const m = new T.StandardMaterial({ vertexColors: true, roughness: .88, metalness: 0, side: 2 });
    m.onBeforeCompile = p => {
      comRebate(p);
      Object.assign(p.uniforms, { uCor, uMasc, uNoite: noite });
      p.vertexShader = troca("attribute vec4 aux; varying vec4 vAux; varying vec2 vBaia; varying vec3 vLoc;\n" + p.vertexShader, [["#include <begin_vertex>", "#include <begin_vertex>\nvAux = aux; vBaia = uv; vLoc = position;"]]);
      p.fragmentShader = troca(`varying vec4 vAux; varying vec2 vBaia; varying vec3 vLoc; uniform sampler2D uCor, uMasc; uniform float uNoite;${RUIDO}\nvec3 mtaMasc; float mtaSorte;\n` + p.fragmentShader, [
        ["#include <color_fragment>", `{
          vec4 a = floor(vAux + .5); vec2 b = floor(vBaia), f = clamp(fract(vBaia), .006, .994);
          float h = mtaH(b + a.y * 1.37), h2 = mtaH(b.yx * 1.7 + a.y * 2.11); mtaSorte = h2;
          vec2 cel;                                             // coluna, linha
          if (a.x > 6.5) cel = vec2(a.z, 7.);
          else if (b.y > a.w - .5) cel = vec2(6. + step(.7, h), a.x);
          else if (b.y < .5) cel = a.z > .5 ? vec2(floor(mtaH(vec2(floor(b.x / 3.), a.y * 1.9)) * 7.99), 6.) : a.x < .5 ? vec2(h < .22 ? 0. : h < .34 ? 1. : 2. + floor(h2 * 3.99), 0.) : vec2(floor(h * 1.99), a.x);
          else cel = vec2(2. + floor((a.x > .5 && a.x < 1.5 ? mtaH(vec2(b.x, a.y)) : h) * 3.99), a.x);
          vec2 o = vec2(cel.x, 7. - cel.y), dx = dFdx(vBaia) * .125, dy = dFdy(vBaia) * .125, q = (o + f) * .125;
          vec3 t = textureGrad(uCor, q, dx, dy).rgb; mtaMasc = textureGrad(uMasc, q, dx, dy).rgb;
          float suja = mtaN(vLoc.xz * .35 + vLoc.y * .22) * .6 + mtaN(vec2(vLoc.x + vLoc.z, vLoc.y * .3) * 1.7) * .4;
          t *= mix(vec3(1.), vColor.rgb, mtaMasc.b) * mix(1., .80 + .28 * suja, mtaMasc.b);
          diffuseColor.rgb *= t;
        }`],
        ["#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .16, mtaMasc.r);"],
        ["#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          { vec3 v = normalize(vViewPosition), r = inverseTransformDirection(reflect(-v, normal), viewMatrix);
            float fr = .10 + .75 * pow(1. - clamp(dot(v, normal), 0., 1.), 4.), ceu = smoothstep(-.08, .55, r.y);
            float nuvem = mtaN(r.xz / (abs(r.y) + .25) * 2.3 + vLoc.xz * .01);
            vec3 sky = mix(vec3(.60,.64,.66), vec3(.24,.42,.68), ceu) + .22 * nuvem * ceu; if (r.y < 0.) sky = vec3(.16,.17,.17);
            totalEmissiveRadiance += mtaMasc.r * fr * sky * (1. - uNoite) * .9;
            totalEmissiveRadiance += mtaMasc.g * step(.60, mtaSorte) * uNoite * mix(vec3(1.,.66,.32), vec3(.85,.9,1.), step(.9, mtaSorte)) * diffuseColor.rgb * 5.5; }`],
      ]);
    };
    return m;
  }

  function rua(T, tex, img, desvio) {
    const m = new T.StandardMaterial({ vertexColors: true, roughness: .93, metalness: 0, map: tex(img["asphalt-color"]), normalMap: tex(img["asphalt-normal"], { linear: true }), ...desvio });
    m.normalScale.set(.55, .55);
    const uLaje = { value: tex(img["paving-slabs-color"]) };
    m.onBeforeCompile = p => {
      comRebate(p);
      p.uniforms.uLaje = uLaje;
      p.vertexShader = troca("attribute vec4 aux; varying vec4 vAux; varying vec2 vPista; varying vec2 vChao;\n" + p.vertexShader, [["#include <uv_vertex>", "#include <uv_vertex>\nvAux = aux; vPista = uv; vChao = position.xz; vMapUv = position.xz * .25; vNormalMapUv = position.xz * .25;"]]);
      p.fragmentShader = troca(`varying vec4 vAux; varying vec2 vPista; varying vec2 vChao; uniform sampler2D uLaje;${RUIDO}\n` + p.fragmentShader, [["#include <map_fragment>", `{
        vec3 a = texture2D(map, vMapUv).rgb, a2 = texture2D(map, mat2(.8,.6,-.6,.8) * vMapUv * .37).rgb;
        float l = dot(a, vec3(.33)) * .62 + dot(a2, vec3(.33)) * .38, piso = floor(vAux.x + .5);
        float g = mtaN(vChao * .11) * .6 + mtaN(vChao * .47) * .4, peso = vPista.y, x = fract(vPista.x) - .5;
        vec3 c = vec3(.94,.97,1.02) * (.085 + l * .42);                       // betume e brita
        c *= .84 + .34 * g;
        float trilha = exp(-pow((abs(x) - .27) / .09, 2.)), oleo = exp(-x * x / .006);
        c *= 1. + peso * (.16 * trilha - .20 * oleo * (.5 + g));                // trilha das rodas e óleo no eixo
        vec2 rem = floor(vChao / vec2(7.3, 5.1)); vec2 fr = fract(vChao / vec2(7.3, 5.1));
        float r1 = step(.93, mtaH(rem)) * step(.12, fr.x) * step(fr.x, .72) * step(.2, fr.y) * step(fr.y, .8);
        c *= 1. - .26 * r1;                                                     // remendos
        float t = abs(mtaN(vChao * .55 + 3.) - .5), t2 = mtaN(vChao * .06 + 9.);
        c *= 1. - .20 * (1. - smoothstep(.0, .008, t)) * smoothstep(.62, .75, t2);  // trincas
        if (piso > .5 && piso < 1.5) { c = texture2D(uLaje, vChao * .8).rgb * vec3(.62,.60,.57) * (.75 + .4 * g); }
        else if (piso > 1.5) { c = mix(vec3(.36,.27,.18), vec3(.50,.41,.29), g) * (.72 + l * .9); c *= 1. - .18 * trilha; }
        diffuseColor.rgb *= c;
      }`]]);
    };
    return m;
  }

  function calcada(T, tex, img, desvio) {
    const m = new T.StandardMaterial({ vertexColors: true, roughness: .92, metalness: 0, map: tex(img["paving-slabs-color"]), normalMap: tex(img["paving-slabs-normal"], { linear: true }), side: 2, ...desvio });
    m.normalScale.set(.5, .5);
    m.onBeforeCompile = p => {
      comRebate(p);
      p.vertexShader = troca("varying vec2 vChao;\n" + p.vertexShader, [["#include <uv_vertex>", "#include <uv_vertex>\nvChao = position.xz; vMapUv = position.xz * .5; vNormalMapUv = position.xz * .5;"]]);
      p.fragmentShader = troca(`varying vec2 vChao;${RUIDO}\n` + p.fragmentShader, [["#include <map_fragment>", "vec3 mtaL = texture2D(map, vMapUv).rgb; diffuseColor.rgb *= (.35 + mtaL * 1.05) * (.80 + .30 * mtaN(vChao * .23) + .10 * mtaN(vChao * 1.9));"]]);
    };
    return m;
  }

  /** Chão: a foto aérea manda na cor; de perto entram grama, terra ou piso com textura. */
  function chao(T, tex, img) {
    const uGrama = { value: tex(img["fairway-grass-color"]) }, uTerra = { value: tex(img["asphalt-color"]) };
    const compila = p => {
      comRebate(p);
      Object.assign(p.uniforms, { uGrama, uTerra });
      p.vertexShader = troca("varying vec2 vChao;\n" + p.vertexShader, [["#include <begin_vertex>", "#include <begin_vertex>\nvChao = position.xz;"]]);
      p.fragmentShader = troca(`varying vec2 vChao; uniform sampler2D uGrama, uTerra;${RUIDO}\n` + p.fragmentShader, [["#include <map_fragment>", `{
        vec3 f = texture2D(map, vMapUv).rgb, borrada = texture2D(map, vMapUv, 3.).rgb;
        float d = length(vViewPosition), perto = 1. - smoothstep(25., 170., d);
        float verde = smoothstep(-.012, .035, borrada.g - max(borrada.r * .96, borrada.b));
        vec3 g = texture2D(uGrama, vChao * .31).rgb, g2 = texture2D(uGrama, vChao * .083).rgb, t = texture2D(uTerra, vChao * .23).rgb;
        float n = mtaN(vChao * .16) * .6 + mtaN(vChao * .9) * .4;
        vec3 grama = mix(g, g2, .4) * vec3(1.25,1.32,.92) * (.65 + .7 * n), seco = (borrada * .85 + .09) * (.55 + dot(t, vec3(.33)) * 1.5) * (.82 + .3 * n);
        vec3 det = mix(seco, mix(grama, borrada * (.5 + g.g * 2.2), .45), verde);
        diffuseColor.rgb *= mix(f, det, perto * .88);
      }`]]);
    };
    return mapa => { const m = new T.StandardMaterial({ roughness: 1, metalness: 0, map: mapa }); m.onBeforeCompile = compila; m.color.setScalar(1.45); return m; };
  }

  function copa(T) {
    const m = new T.StandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
    m.onBeforeCompile = p => {
      p.vertexShader = troca("varying vec3 vFolha;\n" + p.vertexShader, [["#include <begin_vertex>", "#include <begin_vertex>\nvFolha = position * vec3(4.,9.,4.) + instanceMatrix[3].xyz * .7;"]]);
      p.fragmentShader = troca(`varying vec3 vFolha;${RUIDO}\n` + p.fragmentShader, [["#include <color_fragment>", "#include <color_fragment>\nfloat mtaF = mtaN(vFolha.xy * 1.9 + vFolha.z) * .5 + mtaN(vFolha.zy * 4.3 + vFolha.x) * .5; diffuseColor.rgb *= .45 + 1.15 * mtaF; diffuseColor.rg *= vec2(.85 + .3 * mtaN(vFolha.xz * .13), 1.);"]]);
    };
    return m;
  }

  async function imagens() {
    const lidas = {};
    await Promise.all(Object.entries(window.MTASurfaceData ?? {}).map(async ([k, url]) => { const i = new Image(); i.src = url; await i.decode(); lidas[k] = i; }));
    return lidas;
  }

  // ---------------------------------------------------------------- placas de esquina
  const TIPOS = /^(Avenida|Rua|Rodovia|Servidão|Travessa|Alameda|Estrada|Praça|Beco|Largo|Passarela|Ponte|Via|Viela|Elevado|Acesso|Caminho|Escadaria|Marginal)\s+(.+)$/;
  /** Placas dos cruzamentos: lista de {x, z, y, faces: [[nome, dx, dz], …]}. Devolve malha pronta ou null. */
  function placas(T, tex, lista) {
    const nomes = [...new Set(lista.flatMap(q => q.faces.map(f => f[0])))].slice(0, 47);
    if (!nomes.length) return null;
    const cols = 3, lin = 16, W = 340, H = 64, cv = document.createElement("canvas");
    cv.width = cv.height = 1024;
    const g = cv.getContext("2d");
    g.fillStyle = "#8d9296"; g.fillRect(0, 0, 1024, 1024);        // célula 0: metal do poste
    g.textBaseline = "middle";
    nomes.forEach((nome, k) => {
      const n = k + 1, x = n % cols * W, y = Math.floor(n / cols) * H, p = TIPOS.exec(nome);
      g.fillStyle = "#f2f2ee"; g.fillRect(x, y, W, H);
      g.fillStyle = "#123a7c"; g.fillRect(x + 4, y + 4, W - 8, H - 8);
      g.fillStyle = "#fff"; g.textAlign = "center";
      if (p) { g.font = "600 15px Arial, sans-serif"; g.fillText(p[1].toUpperCase(), x + W / 2, y + 16); }
      const txt = p ? p[2] : nome;
      let t = p ? 32 : 36;
      do g.font = `700 ${t}px "Arial Narrow", Arial, sans-serif`; while (g.measureText(txt).width > W - 24 && --t > 11);
      g.fillText(txt, x + W / 2, y + (p ? 40 : 32));
    });
    const P = [], N = [], U = [], I = [];
    const quad = (v, n, uv) => { const b = P.length / 3; for (const q of v) { P.push(...q); N.push(...n); } U.push(...uv); I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    const metal = [.02, .99, .02, .99, .02, .99, .02, .99];
    for (const q of lista) {
      const r = .035, alto = 2.62 + q.faces.length * .4;
      for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) quad([[q.x + a * r - b * r, q.y, q.z + b * r + a * r], [q.x + a * r + b * r, q.y, q.z + b * r - a * r], [q.x + a * r + b * r, q.y + alto, q.z + b * r - a * r], [q.x + a * r - b * r, q.y + alto, q.z + b * r + a * r]], [a, 0, b], metal);
      q.faces.forEach(([nome, dx, dz], k) => {
        const n = nomes.indexOf(nome) + 1;
        if (!n) return;
        const u0 = n % cols * W / 1024, u1 = u0 + W / 1024, v1 = 1 - Math.floor(n / cols) * H / 1024, v0 = v1 - H / 1024, L = .85, y0 = q.y + 2.6 + k * .4, y1 = y0 + .34;
        for (const s of [1, -1]) {
          const nx = -dz * s, nz = dx * s, tx = nz, tz = -nx, a = .045;       // tx,tz: esquerda→direita para quem lê
          quad([[q.x - tx * L + nx * a, y0, q.z - tz * L + nz * a], [q.x + tx * L + nx * a, y0, q.z + tz * L + nz * a], [q.x + tx * L + nx * a, y1, q.z + tz * L + nz * a], [q.x - tx * L + nx * a, y1, q.z - tz * L + nz * a]], [nx, 0, nz], [u0, v0, u1, v0, u1, v1, u0, v1]);
        }
      });
    }
    const geo = new T.BufferGeometry(), at = (n, v, k) => geo.setAttribute(n, new T.BufferAttribute(new Float32Array(v), k));
    at("position", P, 3); at("normal", N, 3); at("uv", U, 2);
    geo.setIndex(I);
    geo.computeBoundingSphere();
    const mapa = tex(cv, { mapa: true });
    const malha = new T.Mesh(geo, new T.StandardMaterial({ map: mapa, emissive: 0xffffff, emissiveMap: mapa, emissiveIntensity: .16, roughness: .55, metalness: 0 }));
    malha.matrixAutoUpdate = false;
    return malha;
  }
  function soltarPlacas(m) { m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); }

  // ---------------------------------------------------------------- nome da rua, sempre na tela
  let painel = null;
  function mostrarRua(info) {
    if (!painel) {
      if (!info) return;
      const css = document.createElement("style");
      css.textContent = `#ilha-rua{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:6;pointer-events:none;min-width:200px;max-width:min(560px,60vw);padding:7px 20px 8px;text-align:center;
        background:rgba(10,24,48,.86);border:1px solid rgba(212,175,85,.75);border-radius:8px;color:#fff;font-family:Arial,"Segoe UI",sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.35)}
        #ilha-rua b{display:block;font-size:19px;line-height:1.2;font-weight:700;color:#f3d68a}#ilha-rua span{display:block;font-size:12.5px;line-height:1.35;color:#dfe6f0}
        #ilha-rua.fora{display:none}body.na-ilha #nome-via{display:none!important}body.touch #ilha-rua{bottom:auto;top:8px;padding:4px 12px}body.touch #ilha-rua b{font-size:14px}body.touch #ilha-rua span{font-size:11px}`;
      document.head.append(css);
      const e = document.createElement("div");
      e.id = "ilha-rua";
      e.append(document.createElement("b"), document.createElement("span"));
      document.body.append(e);
      painel = { e, nome: e.firstChild, sub: e.lastChild };
    }
    painel.e.classList.toggle("fora", !info);
    document.body.classList.toggle("na-ilha", Boolean(info));
    if (!info) return;
    if (painel.nome.textContent !== info.nome) painel.nome.textContent = info.nome;
    if (painel.sub.textContent !== info.sub) painel.sub.textContent = info.sub;
  }

  return Object.freeze({ noite, rebate, predio, rua, calcada, chao, copa, imagens, placas, soltarPlacas, mostrarRua });
})();
