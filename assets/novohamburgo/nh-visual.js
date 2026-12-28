/* Manezinho GTA — Ilha real: aparência (fachadas, telhados, asfalto, chão, placas e painel de rua).
   Usado por ilha-motor.js e ilha-marcos.js. Texturas de asfalto, calçada e grama: Tevy, CC0 (ruas-texturas.js). */
window.MTAIlhaVisual = (() => {
  "use strict";
  const CEL = 256, GRADE = 8, LINHAS = 13;   // atlas 2048×3328: linhas = tipo de fachada (8 a 12: marcos), colunas = variações
  const noite = { value: 0 };

  // ---------------------------------------------------------------- atlas de fachadas
  // cor: pintura em claro (a cor da parede entra depois); máscara: R vidro, G pode acender, B recebe a cor da parede
  function atlas() {
    const cor = document.createElement("canvas"), masc = document.createElement("canvas");
    cor.width = CEL * GRADE; cor.height = CEL * LINHAS;
    masc.width = CEL * GRADE / 2; masc.height = CEL * LINHAS / 2;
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
      for (let k = 0; k < 3; k++) { const x = rnd() * CEL; grad(x, 0, 24 + rnd() * 50, CEL * (.2 + rnd() * .3), `rgba(80,72,58,${.018 * forca})`, "rgba(80,72,58,0)"); }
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
    const disco = (x, y, r, f, aceso) => { for (const [g, q] of [[c, f], [m, aceso ? "#ff0" : "#000"]]) { g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } };
    const arco = (x, y, w, h, f, soco = 0, aceso = 0) => { for (const [g, q] of [[c, f], [m, aceso ? "#ff0" : "#000"]]) { g.fillStyle = q; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.fill(); } if (soco) R(x, y + h - 4, w, 4, "rgba(0,0,0,.2)"); };
    // texto largo dividido em quatro células vizinhas; as letras acendem à noite
    function letreiro(linha, coluna, texto, fundo, tinta) {
      return Object.fromEntries([0, 1, 2, 3].map(k => [`${linha},${coluna + k}`, () => {
        R(0, 0, CEL, CEL, fundo); Q(0, 0, CEL, CEL, "#000");
        for (const [g, f] of [[c, tinta], [m, "#0f0"]]) { g.save(); g.translate(-k * CEL, 0); g.fillStyle = f; g.textAlign = "center"; g.textBaseline = "middle"; let t = 200; do g.font = `700 ${t}px Georgia, "Times New Roman", serif`; while (g.measureText(texto).width > CEL * 4 - 40 && --t); g.fillText(texto, CEL * 2, CEL / 2 + 6); g.restore(); }
      }]));
    }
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
      // a coluna diz o ramo (0 moda, 1 calçados, 2 comida, 3 e 7 porta de aço, 4 prateleiras, 5 salão, 6 escritório); o letreiro vem de letreiros()
      ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map(k => ["6," + k, () => {
        reboco(.7); solido(0, 26, CEL, 50, "#3a3d40"); R(0, 76, CEL, 8, "rgba(0,0,0,.45)");
        if (k === 3 || k === 7) { portao(12, 232, 170, k === 3 ? "#b9bdbd" : "#7d868b", 8); solido(118, 240, 20, 5, "#43484b"); return; }
        const dentro = [["#cfc3b0", "#a59984"], ["#d8cdb8", "#9a8a70"], ["#e2cfa4", "#a87f4c"], 0, ["#e6ebec", "#b4bfc3"], ["#d9cbd2", "#94808c"], ["#cfd8dc", "#8d9aa1"]][k];
        solido(10, 84, 236, 172, "#c9cbc9"); grad(16, 90, 224, 146, ...dentro); Q(16, 90, 224, 146, "#ff0"); R(16, 90, 224, 12, "rgba(255,248,225,.75)");
        for (let q = 0; q < 5; q++) R(34 + q * 44, 93, 20, 5, "#fffdf2");
        const tom = () => ["#a8322c", "#274b73", "#2f6b52", "#d9a63a", "#e8e4da", "#33363b", "#7c4a6c", "#c77b4a"][rnd() * 8 | 0], bola = (x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
        if (k === 0) for (const x of [34, 66, 98, 212]) { const f = tom(), g = tom(); bola(x, 128, 6, "#e9d9c6"); R(x - 3, 133, 6, 6, "#e9d9c6"); c.fillStyle = f; c.beginPath(); c.moveTo(x - 13, 139); c.lineTo(x + 13, 139); c.lineTo(x + 9, 176); c.lineTo(x - 9, 176); c.fill(); R(x - 16, 141, 5, 32, f); R(x + 11, 141, 5, 32, f); c.fillStyle = g; c.beginPath(); c.moveTo(x - 9, 176); c.lineTo(x + 9, 176); c.lineTo(x + (rnd() < .5 ? 14 : 8), 214); c.lineTo(x - 11, 214); c.fill(); R(x - 1, 214, 2, 16, "#6b655c"); R(x - 9, 229, 18, 4, "#57524b"); }
        if (k === 1) for (let l = 0; l < 4; l++) { const y = 132 + l * 27; for (const [a, b] of [[20, 126], [192, 236]]) { R(a, y, b - a, 3, "#7a6144"); for (let x = a + 3; x < b - 14; x += 18) { const f = tom(); R(x, y - 6, 13, 5, f); R(x, y - 11, 5, 6, f); R(x, y - 1, 14, 2, "#2b2723"); } } }
        if (k === 2) { for (let q = 0; q < 3; q++) { R(26 + q * 34, 110, 26, 22, "#33291f"); for (let l = 0; l < 3; l++) R(29 + q * 34, 114 + l * 6, 12 + rnd() * 8, 2, "#f3e6c4"); } R(20, 176, 106, 56, "#8a5a33"); R(20, 170, 106, 7, "#d9c7a4"); R(24, 180, 98, 24, "rgba(255,244,214,.75)"); for (let x = 28; x < 118; x += 11) bola(x + 3, 198, 5, ["#c98a45", "#e0b064", "#7b4425", "#d8604f"][rnd() * 4 | 0]); for (const x of [204, 226]) { R(x - 8, 190, 16, 3, "#5b4632"); R(x - 1, 193, 2, 38, "#5b4632"); } }
        if (k === 4) for (let l = 0; l < 5; l++) { const y = 128 + l * 22; for (const [a, b] of [[20, 126], [192, 236]]) { R(a, y, b - a, 2, "#8b989d"); for (let x = a + 2; x < b - 6; x += 8) { const h = 7 + rnd() * 8; R(x, y - h, 6, h, tom()); } } }
        if (k === 5) { for (const x of [28, 78]) { R(x, 112, 34, 50, "#8c7a5c"); R(x + 3, 115, 28, 44, "#dfe9ee"); R(x + 6, 118, 7, 36, "rgba(255,255,255,.7)"); R(x + 5, 196, 24, 8, "#2a2c30"); R(x + 7, 176, 20, 22, "#34373c"); R(x + 15, 204, 4, 24, "#a9adb0"); } R(196, 150, 36, 80, "#b06a86"); }
        if (k === 6) { R(22, 188, 100, 6, "#8b6a48"); R(26, 194, 5, 38, "#6f5439"); R(112, 194, 5, 38, "#6f5439"); R(40, 168, 26, 18, "#23272b"); R(43, 171, 20, 12, "#7fa9c9"); R(84, 172, 24, 28, "#2f3338"); for (let l = 0; l < 4; l++) R(16, 130 + l * 8, 112, 4, "rgba(255,255,255,.42)"); R(200, 176, 26, 54, "#3f6b3a"); }
        solido(134, 92, 54, 164, "#9fb0b7"); vidro(139, 97, 44, 155, { a: "#a7b4ba", b: "#6b787e", c: "#4d585d" }); solido(175, 170, 4, 26, "#e9ebec");
        c.save(); c.globalAlpha = .16; c.fillStyle = "#fff"; for (const x of [30, 200]) { c.beginPath(); c.moveTo(x, 90); c.lineTo(x + 24, 90); c.lineTo(x - 4, 236); c.lineTo(x - 28, 236); c.fill(); } c.restore();
        solido(10, 236, 124, 20, "#77736b"); solido(188, 236, 58, 20, "#77736b"); for (const x of [10, 128, 186, 242]) solido(x, 84, 5, 172, "#d5d6d3");
      }])),
      // 7 coberturas e detalhes
      "7,0": () => { R(0, 0, CEL, CEL, "#e6ddd6"); Q(0, 0, CEL, CEL, "#00f"); for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) { const g = c.createLinearGradient(x * 16, 0, x * 16 + 16, 0), v = .86 + rnd() * .14; g.addColorStop(0, `rgba(0,0,0,.42)`); g.addColorStop(.45, `rgba(255,255,255,${.35 * v})`); g.addColorStop(1, "rgba(0,0,0,.38)"); R(x * 16, y * 32, 16, 32, `rgba(${rnd() < .12 ? "60,50,44" : "255,240,230"},${.10 + rnd() * .16})`); R(x * 16, y * 32, 16, 32, g); R(x * 16, y * 32 + 28, 16, 4, "rgba(0,0,0,.40)"); } },
      "7,1": () => { R(0, 0, CEL, CEL, "#dcdad5"); Q(0, 0, CEL, CEL, "#00f"); for (let k = 0; k < 1400; k++) R(rnd() * CEL, rnd() * CEL, 1 + rnd() * 5, 1 + rnd() * 4, `rgba(${rnd() < .5 ? "255,255,255" : "50,48,44"},${rnd() * .10})`); R(0, 0, CEL, 3, "rgba(0,0,0,.2)"); R(0, 0, 3, CEL, "rgba(0,0,0,.2)"); },
      "7,2": () => { R(0, 0, CEL, CEL, "#dddddb"); Q(0, 0, CEL, CEL, "#00f"); for (let x = 0; x < CEL; x += 16) { R(x, 0, 8, CEL, "rgba(0,0,0,.20)"); } for (let y = 0; y < CEL; y += 128) R(0, y, CEL, 4, "rgba(0,0,0,.3)"); },
      "7,3": () => { vidro(0, 0, CEL, CEL, { a: "#a9c3c4", b: "#7d9a9c", c: "#6c898c", apaga: 1 }); solido(0, 0, CEL, 26, "#8f9799"); solido(0, 0, 10, CEL, "#8f9799"); },
      "7,5": () => { R(0, 0, CEL, CEL, "#fff"); Q(0, 0, CEL, CEL, "#000"); const barra = (x, y, w, h) => { R(x, y, w, h, "#fff"); Q(x, y, w, h, "#00f"); }; for (let x = 4; x < CEL; x += 18) barra(x, 14, 6, CEL); barra(0, 26, CEL, 10); barra(0, 222, CEL, 12); },     // grade: vão é recortado
      "7,6": () => { R(0, 0, CEL, CEL, "#1d3312"); Q(0, 0, CEL, CEL, "#000"); for (let k = 0; k < 2600; k++) { const v = .5 + rnd() * .8, x = rnd() * CEL, y = rnd() * CEL; c.fillStyle = `rgb(${46 * v | 0},${84 * v | 0},${28 * v | 0})`; c.beginPath(); c.ellipse(x, y, 3 + rnd() * 6, 2 + rnd() * 3, rnd() * 3, 0, 7); c.fill(); } },
      "7,7": () => { R(0, 0, CEL, CEL, "#efefec"); Q(0, 0, CEL, CEL, "#00f"); for (let x = 0; x < CEL; x += 16) { R(x, 0, 2, CEL, "rgba(0,0,0,.42)"); R(x + 2, 0, 2, CEL, "rgba(255,255,255,.7)"); } for (const y of [0, 120, 244]) R(0, y, CEL, 12, "rgba(0,0,0,.16)"); R(236, 124, 9, 26, "rgba(20,20,20,.8)"); },
      // 8 shopping
      "8,0": () => { reboco(.5); for (const y of [0, 128]) { R(0, y, CEL, 3, "rgba(60,50,40,.34)"); R(0, y + 3, CEL, 2, "rgba(255,255,255,.5)"); } for (const x of [0, 128]) R(x, 0, 3, CEL, "rgba(60,50,40,.28)"); },
      "8,1": () => { R(0, 0, CEL, CEL, "#4a4f52"); Q(0, 0, CEL, CEL, "#000"); vidro(8, 8, 240, 236, { a: "#c9b48c", b: "#8a7350", c: "#4d4436" }); for (let k = 0; k < 6; k++) { const x = 24 + k * 38; R(x, 40 + rnd() * 20, 22, 6, "rgba(255,244,214,.9)"); R(x + 4, 120 + rnd() * 30, 14, 92, `hsla(${rnd() * 360},38%,${30 + rnd() * 35}%,.85)`); c.fillStyle = "rgba(225,196,170,.9)"; c.beginPath(); c.arc(x + 11, 112, 8, 0, 7); c.fill(); } for (const x of [0, 124, 248]) solido(x, 0, 8, CEL, "#c9cdce"); solido(0, 0, CEL, 8, "#c9cdce"); solido(0, 244, CEL, 12, "#6c655a"); },
      "8,2": () => { R(0, 0, CEL, CEL, "#383d40"); Q(0, 0, CEL, CEL, "#000"); vidro(6, 6, 244, 60, { a: "#e2cf9f", b: "#b99b63" }); for (const x of [6, 68, 130, 192]) { vidro(x, 72, 58, 184, { a: "#d8c08d", b: "#94784b", c: "#5a4a34" }); solido(x + (x === 68 || x === 192 ? 4 : 50), 150, 4, 46, "#e8eaea"); } },
      "8,3": () => { vidro(0, 0, CEL, CEL, { a: "#5d86a3", b: "#355a78", c: "#28465f" }); for (let k = 0; k < CEL; k += 32) { solido(k, 0, 4, CEL, "#cfd5d8"); solido(0, k, CEL, 4, "#cfd5d8"); } },
      ...letreiro(8, 4, "BOURBON SHOPPING", "#efe9da", "#7c1d2a"),
      // 9 igreja
      "9,0": () => { reboco(.6); arco(78, 40, 100, 176, "#fbfaf6", 12); arco(90, 54, 76, 160, "#26303a", 0, 1); for (const y of [100, 150]) solido(90, y, 76, 4, "#e9e6dc"); solido(126, 60, 4, 154, "#e9e6dc"); },
      "9,1": () => { reboco(.6); arco(40, 14, 176, 242, "#fbfaf6", 14); arco(56, 34, 144, 222, "#4a2d1a"); for (let x = 62; x < 196; x += 22) solido(x, 96, 3, 160, "#2c190d"); solido(126, 40, 4, 216, "#1f1209"); },
      "9,2": () => { reboco(.6); solido(66, 46, 124, 160, "#fbfaf6"); vidro(80, 62, 96, 130, {}); for (const y of [104, 148]) solido(80, y, 96, 4, "#f1efe8"); for (const x of [110, 142]) solido(x, 62, 4, 130, "#f1efe8"); solido(56, 34, 144, 14, "#fbfaf6"); R(56, 48, 144, 5, "rgba(0,0,0,.25)"); solido(56, 204, 144, 10, "#fbfaf6"); },
      "9,3": () => { solido(0, 0, CEL, CEL, "#57524a"); for (let x = 6; x < CEL; x += 32) { solido(x, 40, 18, 176, "#f6f4ed"); solido(x - 3, 110, 24, 40, "#fffdf6"); } solido(0, 0, CEL, 42, "#f8f6ef"); solido(0, 212, CEL, 44, "#f1eee5"); R(0, 42, CEL, 6, "rgba(0,0,0,.3)"); },
      "9,4": () => { reboco(.5); disco(128, 128, 96, "#fbfaf6"); disco(128, 128, 78, "#eceadf"); for (let k = 0; k < 12; k++) { c.save(); c.translate(128, 128); c.rotate(k * .5236); c.fillStyle = "#222"; c.fillRect(-3, -72, 6, 16); c.restore(); } solido(125, 74, 6, 56, "#1d1d1d"); solido(126, 125, 40, 6, "#1d1d1d"); },
      "9,5": () => { reboco(.5); arco(60, 20, 136, 236, "#fbfaf6", 12); arco(76, 40, 104, 216, "#14161a"); c.fillStyle = "#4c4433"; c.beginPath(); c.moveTo(104, 150); c.quadraticCurveTo(128, 60, 152, 150); c.lineTo(162, 166); c.lineTo(94, 166); c.fill(); },
      "9,6": () => { reboco(.5); disco(128, 128, 118, "#fbfaf6"); disco(128, 128, 92, "#e4dfd0"); disco(128, 128, 78, "#1f2b3a", 1); for (let k = 0; k < 8; k++) { c.save(); c.translate(128, 128); c.rotate(k * .7854); c.fillStyle = k & 1 ? "#6d4a3a" : "#a99b6e"; c.fillRect(-2, -76, 4, 76); c.restore(); } disco(128, 128, 16, "#a99b6e"); },
      "9,7": () => { R(0, 0, CEL, CEL, "#fbfaf6"); Q(0, 0, CEL, CEL, "#00f"); for (let y = 0; y < CEL; y += 42) { R(0, y, CEL, 4, "rgba(60,56,48,.35)"); R(0, y + 4, CEL, 2, "#fff"); } },
      // 10 mercado, garagem, aço, painéis
      "10,0": () => { reboco(.6); arco(44, 30, 168, 226, "#fbfaf4", 14); arco(60, 48, 136, 208, "#23583f"); for (let x = 60; x < 196; x += 17) R(x, 112, 3, 144, "rgba(0,0,0,.35)"); solido(60, 106, 136, 7, "#e9e6d8"); for (let k = -3; k < 4; k++) { c.save(); c.translate(128, 108); c.rotate(k * .42); c.fillStyle = "#e9e6d8"; c.fillRect(-2, -60, 4, 60); c.restore(); } },
      "10,1": () => { reboco(.6); solido(0, 214, CEL, 14, "#fbfaf4"); R(0, 228, CEL, 5, "rgba(0,0,0,.25)"); solido(84, 60, 88, 120, "#fbfaf4"); solido(94, 70, 68, 102, "#23583f"); for (let y = 76; y < 168; y += 8) R(98, y, 60, 3, "rgba(0,0,0,.4)"); },
      "10,2": () => { grad(0, 0, CEL, CEL, "#0b0c0d", "#1f2123", "#33363a"); Q(0, 0, CEL, CEL, "#000"); for (let k = 0; k < 2; k++) { const x = 18 + k * 122 + rnd() * 16, f = `hsl(${rnd() * 360},${rnd() * 40}%,${24 + rnd() * 34}%)`; R(x, 176, 92, 44, f); c.fillStyle = f; c.beginPath(); c.moveTo(x + 14, 178); c.lineTo(x + 26, 140); c.lineTo(x + 70, 140); c.lineTo(x + 82, 178); c.fill(); R(x + 26, 146, 42, 26, "#0e1418"); } solido(0, 0, 16, CEL, "#8d877c"); R(0, 26, CEL, 5, "rgba(255,250,220,.55)"); m.fillStyle = "#0f0"; m.fillRect(40, 26, 170, 5); },
      "10,3": () => { R(0, 0, CEL, CEL, "#f4f5f4"); Q(0, 0, CEL, CEL, "#00f"); for (let k = 0; k < 260; k++) R(rnd() * CEL, rnd() * CEL, 1 + rnd() * 5, 1 + rnd() * 9, `rgba(${rnd() < .3 ? "120,70,36" : "40,44,46"},${rnd() * .16})`); for (let x = 12; x < CEL; x += 40) for (const y of [10, 240]) { c.fillStyle = "rgba(30,34,36,.4)"; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); } },
      "10,4": () => { solido(0, 0, CEL, CEL, "#d8d6cf"); grad(10, 10, 236, 236, "#f3b14a", "#d9553d", "#7e2d58"); Q(10, 10, 236, 236, "#0f0"); disco(170, 96, 46, "rgba(255,240,205,.85)"); c.fillStyle = "rgba(255,255,255,.92)"; for (const [y, w] of [[168, 150], [196, 110], [220, 70]]) c.fillRect(28, y, w, 12); },
      "10,5": () => { for (let y = 0; y < CEL; y += 21) { const v = 118 + rnd() * 40; R(0, y, CEL, 21, `rgb(${v | 0},${v * .83 | 0},${v * .66 | 0})`); for (let k = 0; k < 12; k++) R(rnd() * CEL, y + rnd() * 20, 30 + rnd() * 90, 1, "rgba(50,34,20,.25)"); R(0, y, CEL, 3, "rgba(20,14,8,.75)"); } Q(0, 0, CEL, CEL, "#000"); },
      "10,6": () => { R(0, 0, CEL, CEL, "#77756f"); Q(0, 0, CEL, CEL, "#000"); for (let k = 0; k < 900; k++) R(rnd() * CEL, rnd() * CEL, 1 + rnd() * 4, 1 + rnd() * 4, `rgba(${rnd() < .5 ? "255,255,255" : "20,20,20"},${rnd() * .12})`); for (const x of [0, 128]) for (const y of [0, 176]) R(x, y, 5, 80, "#dcd9cc"); },
      "10,7": () => { R(0, 0, CEL, CEL, "#fff3d2"); Q(0, 0, CEL, CEL, "#0f0"); },
      ...letreiro(11, 0, "NOVO HAMBURGO", "#f3e3b4", "#3b2a1a"),
      "11,4": () => { R(0, 0, CEL, CEL, "#d9d3c7"); Q(0, 0, CEL, CEL, "#00f"); for (let y = 0, l = 0; y < CEL; y += 43, l++) for (let x = -(l & 1) * 40; x < CEL; x += 80) { R(x, y, 78, 41, `rgba(${rnd() < .5 ? "255,255,255" : "70,60,48"},${rnd() * .18})`); R(x, y, 80, 3, "rgba(40,34,26,.45)"); R(x, y, 3, 43, "rgba(40,34,26,.45)"); } },
      "11,5": () => { R(0, 0, CEL, CEL, "#fdfdfb"); Q(0, 0, CEL, CEL, "#00f"); vidro(0, 96, CEL, 74, { a: "#40637c", b: "#1d3446" }); for (const x of [60, 124, 188, 252]) solido(x, 96, 5, 74, "#f2f3f1"); solido(0, 214, CEL, 12, "#1c4f7d"); },     // casco e cabine de barco
      "11,6": () => { reboco(.5); },                                                    // parede caiada, sem juntas
      "11,7": () => { R(0, 0, CEL, CEL, "#f2f2f2"); Q(0, 0, CEL, CEL, "#00f"); for (const x of [10, 134]) for (const [y, h] of [[14, 96], [124, 60], [198, 48]]) { R(x, y, 112, h, "rgba(0,0,0,.30)"); R(x + 7, y + 7, 98, h - 14, "rgba(255,255,255,.55)"); R(x + 7, y + 7, 98, 5, "rgba(0,0,0,.22)"); } solido(125, 0, 6, CEL, "#1c1c1c"); solido(112, 128, 9, 16, "#b9a15a"); },     // porta almofadada, na cor da peça
      // 12 marcos do Vale dos Sinos (vs-modelos.js): tijolo, vitral em ogiva, venezianas, telha metálica, tábua
      "12,0": () => { R(0, 0, CEL, CEL, "#cfc3b4"); Q(0, 0, CEL, CEL, "#00f"); for (let y = 0, l = 0; y < CEL; y += 16, l++) for (let x = -(l & 1) * 32; x < CEL; x += 64) { const v = .82 + rnd() * .3; R(x + 2, y + 2, 60, 12, `rgb(${Math.min(255, 238 * v) | 0},${Math.min(255, 226 * v) | 0},${Math.min(255, 216 * v) | 0})`); R(x + 2, y + 12, 60, 2, "rgba(0,0,0,.25)"); } },
      "12,1": () => { R(0, 0, CEL, CEL, "#2a3a4c"); Q(0, 0, CEL, CEL, "#ff0"); const cs = ["#3f6d8e", "#5d8aa0", "#8c5a3c", "#9d8a4a", "#4a6a55", "#30506e"]; for (let y = 0; y < CEL; y += 32) for (let x = 0; x < CEL; x += 32) R(x + 2, y + 2, 28, 28, cs[rnd() * 6 | 0]); for (const x of [0, 122, 246]) solido(x, 0, 12, CEL, "#efece2"); for (const x of [62, 186]) solido(x, 0, 5, CEL, "#dcd8cc"); for (const y of [80, 150, 220]) solido(0, y, CEL, 6, "#dcd8cc"); },
      ...Object.fromEntries([["12,2", "#1f5a43", "#17462f"], ["12,3", "#8d5a2e", "#6d4320"]].map(([ch, f, e]) => [ch, () => { solido(0, 0, CEL, CEL, e); for (const x of [10, 132]) { R(x, 10, 114, CEL - 20, f); for (let y = 24; y < CEL - 26; y += 13) { R(x + 12, y, 90, 9, "rgba(255,255,255,.10)"); R(x + 12, y + 8, 90, 4, "rgba(0,0,0,.38)"); } } R(124, 0, 8, CEL, "rgba(0,0,0,.55)"); }])),
      "12,4": () => { R(0, 0, CEL, CEL, "#f0f0ee"); Q(0, 0, CEL, CEL, "#00f"); for (let x = 0; x < CEL; x += 32) { R(x, 0, 4, CEL, "rgba(0,0,0,.30)"); R(x + 4, 0, 4, CEL, "rgba(255,255,255,.85)"); } for (let k = 0; k < 160; k++) R(rnd() * CEL, rnd() * CEL, 2 + rnd() * 6, 10 + rnd() * 50, `rgba(70,60,50,${rnd() * .08})`); },
      // laje de grés irregular, com rejunte claro (corredor e calçada da 5 de Abril, 200); emenda nas bordas
      "12,5": () => { const n = 13, g = 256 / 4, pts = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) pts.push([(i + .15 + rnd() * .7) * g, (j + .15 + rnd() * .7) * g, ["#c9b196", "#b79f88", "#a98f7c", "#d3bfa6", "#b8a48f", "#9f8a7b", "#c6a98a"][rnd() * 7 | 0]]); Q(0, 0, CEL, CEL, "#00f"); void n; for (let y = 0; y < CEL; y += 2) for (let x = 0; x < CEL; x += 2) { let a = 1e9, b = 1e9, q = null; for (const p of pts) { const dx = Math.abs(x - p[0]), dy = Math.abs(y - p[1]), d = Math.hypot(Math.min(dx, 256 - dx), Math.min(dy, 256 - dy)); if (d < a) { b = a; a = d; q = p; } else if (d < b) b = d; } R(x, y, 2, 2, b - a < 3.2 ? "#ddd2bf" : q[2]); if (b - a > 3.2 && rnd() < .3) R(x, y, 2, 2, `rgba(60,40,25,${rnd() * .16})`); } },
      // folha de veneziana, na cor da peça
      "12,7": () => { R(0, 0, CEL, CEL, "#f4f2ee"); Q(0, 0, CEL, CEL, "#00f"); R(0, 0, 8, CEL, "rgba(0,0,0,.42)"); R(CEL - 8, 0, 8, CEL, "rgba(0,0,0,.30)"); for (const [y0, y1] of [[22, 118], [138, 236]]) for (let y = y0; y < y1; y += 12) { R(30, y, 196, 7, "rgba(255,255,255,.9)"); R(30, y + 7, 196, 5, "rgba(30,24,18,.55)"); } },
      "12,6": () => { R(0, 0, CEL, CEL, "#f6f3ea"); Q(0, 0, CEL, CEL, "#00f"); for (let x = 0; x < CEL; x += 32) { R(x, 0, 32, CEL, `rgba(90,76,50,${rnd() * .07})`); R(x, 0, 3, CEL, "rgba(40,32,20,.42)"); R(x + 3, 0, 2, CEL, "rgba(255,255,255,.8)"); } },
      "7,4": () => { for (let x = 0; x < 8; x++) { R(x * 32, 0, 32, CEL, x & 1 ? "#f3efe5" : "#fff"); Q(x * 32, 0, 32, CEL, x & 1 ? "#000" : "#00f"); } },
    };
    for (let l = 0; l < LINHAS; l++) for (let k = 0; k < GRADE; k++) {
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
  // relevo a partir de uma altura em metros e juntas de piso que somem com a distância
  const PISO = `
    vec3 mtaRelevo(vec3 n, float h){ vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, n), r2 = cross(n, px); float det = dot(px, r1); return normalize(abs(det) * n - sign(det) * (dFdx(h) * r1 + dFdy(h) * r2)); }
    float mtaJunta(vec2 p, vec2 lado, float larg){ vec2 q = p / lado, g = (.5 - abs(fract(q) - .5)) * lado, w = fwidth(p) * .75 + .0005; vec2 j = 1. - smoothstep(vec2(larg) - w, vec2(larg) + w, g); return max(j.x, j.y) * clamp(1.3 - max(w.x / lado.x, w.y / lado.y) * 4., 0., 1.); }
  `;
  const REBATE = "totalEmissiveRadiance += diffuseColor.rgb * uRebate;";
  const rebate = { value: .1 };
  const comRebate = p => { p.uniforms.uRebate = rebate; p.fragmentShader = troca("uniform float uRebate;\n" + p.fragmentShader, [["#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + REBATE]]); };
  const troca = (codigo, pares) => pares.reduce((t, [a, b]) => { if (!t.includes(a)) console.warn("Ilha visual: trecho ausente", a); return t.replace(a, b); }, codigo);

  /** Letreiros das lojas comuns: 64 nomes inventados, 1024 × 64 cada, em 2 colunas × 32 linhas. O resto da divisão por 8 é o ramo (coluna da vitrine). */
  function letreiros() {
    const L = document.createElement("canvas"); L.width = L.height = 2048; const g = L.getContext("2d");
    const N = [["BELLA MODA", "CALÇADOS DO VALE", "PADARIA KOLONIE", "CHAVEIRO 24 H", "DROGARIA SAÚDE", "SALÃO DA CLÁU", "IMOBILIÁRIA VALE", "AUTO PEÇAS"], ["ATELIÊ DA OMA", "SAPATARIA IMIGRANTE", "CAFÉ COM CUCA", "ELETRÔNICA SINOS", "ÓTICA VISÃO", "BARBEARIA DO ALEMÃO", "CONTABILIDADE", "OFICINA DO JUCA"],
      ["VESTE BEM", "PÉ QUENTE CALÇADOS", "CONFEITARIA DA VÓ", "VIDRAÇARIA LUZ", "PERFUMARIA FLOR", "STUDIO DE UNHAS", "ADVOCACIA", "BORRACHARIA"], ["MALHAS & TRICÔ", "CASA DO SAPATO", "PASTELARIA CENTRAL", "ESTOFARIA CONFORTO", "PAPELARIA ARCO-ÍRIS", "ESPAÇO BELEZA", "DENTISTA", "FERRAGEM CENTRAL"],
      ["LOJA DA ESQUINA", "BOLSAS & COUROS", "XIS DO GAÚCHO", "GRÁFICA RÁPIDA", "BAZAR TEM TUDO", "ESTÉTICA E SPA", "DESPACHANTE", "MADEIREIRA"], ["JEANS & CIA", "PONTA DE CALÇADO", "MERCADO BOM PREÇO", "BICICLETARIA PEDAL", "CASA DAS TINTAS", "CABELEIREIRO", "SEGUROS", "ALUGA-SE"],
      ["MODA INFANTIL KINDER", "TÊNIS MANIA", "FRUTEIRA DA PRAÇA", "CONSERTO DE CELULAR", "PET AMIGO", "TATTOO & ARTE", "INFORMÁTICA", "DISTRIBUIDORA"], ["BRECHÓ CHIQUE", "COURO & ARTE", "SORVETERIA GELATTO", "CONSERTO DE CALÇADO", "FLORICULTURA ROSA", "PILATES E SAÚDE", "AUTOESCOLA", "ELÉTRICA E LUZ"]];
    const PAR = [["#f4f1ea", "#1f2328"], ["#7a1f2b", "#fff4e0"], ["#f0c23c", "#3a1d10"], ["#1f4e79", "#ffffff"], ["#ffffff", "#0f7a43"], ["#2a2a2e", "#e7c27a"], ["#17324f", "#f2f4f6"], ["#c4571f", "#ffffff"], ["#2f6b46", "#fdf7e3"], ["#a3322c", "#ffffff"], ["#efe6d2", "#7a4320"], ["#d9dcde", "#a3221c"], ["#ffffff", "#1d5fa8"], ["#e9d7e0", "#7a2f5a"], ["#e8ecef", "#22384c"], ["#f6d23a", "#1c1c1c"]];
    const TIPO = ["700 # Georgia, serif", "700 # Arial, sans-serif", "italic 700 # Georgia, serif", "900 # Impact, 'Arial Black', sans-serif", "700 # Verdana, sans-serif", "600 # 'Trebuchet MS', sans-serif"];
    N.flat().forEach((t, i) => {
      const x = i % 2 * 1024, y = (i >> 1) * 64, [f, k] = PAR[(i * 7 + (i >> 3) * 3) % 16]; g.fillStyle = f; g.fillRect(x, y, 1024, 64);
      const s = g.createLinearGradient(0, y, 0, y + 64); s.addColorStop(0, "rgba(255,255,255,.16)"); s.addColorStop(.5, "rgba(255,255,255,0)"); s.addColorStop(1, "rgba(0,0,0,.2)"); g.fillStyle = s; g.fillRect(x, y, 1024, 64);
      if (i % 3 === 0) { g.fillStyle = k; g.globalAlpha = .75; g.fillRect(x, y + 3, 1024, 2); g.fillRect(x, y + 59, 1024, 2); g.globalAlpha = 1; }
      let c = 46; const fonte = () => g.font = TIPO[(i * 5 + 1) % 6].replace("#", c + "px"); fonte(); while (g.measureText(t).width > 590 && --c) fonte();
      g.fillStyle = k; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t, x + 512, y + 34);
    });
    return L;
  }

  let folhas = null;
  /** recorta: malha de detalhes, em que o vão das grades é furado. */
  function predio(T, tex, recorta = false) {
    if (!folhas) { const [cor, masc] = atlas(); folhas = [{ value: tex(cor, { mapa: true }) }, { value: tex(masc, { mapa: true, linear: true }) }, { value: tex(letreiros(), { mapa: true }) }]; }
    const [uCor, uMasc, uLet] = folhas;
    const m = new T.StandardMaterial({ vertexColors: true, roughness: .88, metalness: 0, side: 2 });
    m.onBeforeCompile = p => {
      comRebate(p);
      Object.assign(p.uniforms, { uCor, uMasc, uLet, uNoite: noite });
      p.vertexShader = troca("attribute vec4 aux; varying vec4 vAux; varying vec2 vBaia; varying vec3 vLoc;\n" + p.vertexShader, [["#include <begin_vertex>", "#include <begin_vertex>\nvAux = aux; vBaia = uv; vLoc = position;"]]);
      p.fragmentShader = troca(`varying vec4 vAux; varying vec2 vBaia; varying vec3 vLoc; uniform sampler2D uCor, uMasc, uLet; uniform float uNoite;${RUIDO}\nvec3 mtaMasc; float mtaSorte;\n` + p.fragmentShader, [
        ["#include <color_fragment>", `{
          vec4 a = floor(vAux + .5); vec2 b = floor(vBaia), f = clamp(fract(vBaia), .006, .994);
          float h = mtaH(b + a.y * 1.37), h2 = mtaH(b.yx * 1.7 + a.y * 2.11); mtaSorte = h2;
          vec2 cel;                                             // coluna, linha
          // lojas do térreo: a.z = vãos da fachada, repartidos em lojas de uns três vãos; cada uma com o seu letreiro
          float vz = max(1., a.z), lq = max(1., floor(vz / 3. + .5)), lk = floor((b.x + .5) * lq / vz), l0 = ceil(lk * vz / lq - .5), lw = max(1., ceil((lk + 1.) * vz / lq - .5) - l0), nome = floor(mtaH(vec2(lk, a.y * 1.9 + 3.)) * 63.99);
          if (a.x > 6.5) cel = vec2(a.z, 7.);
          else if (b.y > a.w - .5) cel = vec2(6. + step(.7, h), a.x);
          else if (b.y < .5) cel = a.z > .5 ? vec2(mod(nome, 8.), 6.) : a.x < .5 ? vec2(h < .22 ? 0. : h < .34 ? 1. : 2. + floor(h2 * 3.99), 0.) : vec2(floor(h * 1.99), a.x);
          else cel = vec2(2. + floor((a.x > .5 && a.x < 1.5 ? mtaH(vec2(b.x, a.y)) : h) * 3.99), a.x);
          if (a.x < 6.5 && vBaia.y < -.012) cel = vec2(6., 11.);   // embasamento liso abaixo do piso do térreo
          if (a.x > 7.5) { cel = vec2(a.z, a.y); mtaSorte = .8; }
          vec2 o = vec2(cel.x, 12. - cel.y), esc = vec2(.125, 1. / 13.), dx = dFdx(vBaia) * esc, dy = dFdy(vBaia) * esc, q = (o + f) * esc;
          vec3 t = textureGrad(uCor, q, dx, dy).rgb; mtaMasc = textureGrad(uMasc, q, dx, dy).rgb;
          float lx = 1. - (vBaia.x - l0) / lw, ly = (f.y - .705) / .193, le = max(lw, 2.) / 3.;
          if (a.x < 6.5 && a.z > .5 && b.y > -.5 && b.y < .5 && ly > 0. && ly < 1. && a.w > .5) {
            vec2 lp = vec2((mod(nome, 2.) + clamp(.5 + (lx - .5) * le, .004, .996)) * .5, 1. - (floor(nome * .5) + clamp(1. - ly, .03, .97)) / 32.), ls = vec2(le / lw * .5, 1. / (.193 * 32.));
            t = textureGrad(uLet, lp, dFdx(vBaia) * ls, dFdy(vBaia) * ls).rgb * smoothstep(0., .012, min(lx, 1. - lx)); mtaMasc = vec3(.06, .22, 0.); mtaSorte = .7;
          }
          float suja = mtaN(vLoc.xz * .35 + vLoc.y * .22) * .6 + mtaN(vec2(vLoc.x + vLoc.z, vLoc.y * .3) * 1.7) * .4;
          t *= mix(vec3(1.), vColor.rgb, mtaMasc.b) * mix(1., .80 + .28 * suja, mtaMasc.b);
          if (a.x < 6.5) t *= .66 + .34 * smoothstep(0., .22, vBaia.y);   // sombra de contato e respingo no pé da parede
          ${recorta ? "if (a.x > 6.5 && a.z > 4.5 && a.z < 5.5 && mtaMasc.b < .4) discard;" : ""}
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
    m.customProgramCacheKey = () => "ilha-predio" + recorta;
    return m;
  }

  /** aux: piso (0 asfalto, 1 lajota, 2 terra), faixas, tipo da via, meia-largura em dm. */
  function rua(T, tex, img, desvio) {
    const m = new T.StandardMaterial({ vertexColors: true, roughness: .95, metalness: 0, map: tex(img["asphalt-color"]), normalMap: tex(img["asphalt-normal"], { linear: true }), ...desvio });
    m.normalScale.set(1.5, 1.5);
    const uLaje = { value: tex(img["paving-slabs-color"]) };
    m.onBeforeCompile = p => {
      comRebate(p);
      p.uniforms.uLaje = uLaje;
      p.vertexShader = troca("attribute vec4 aux; varying vec4 vAux; varying vec2 vPista; varying vec2 vChao;\n" + p.vertexShader, [["#include <uv_vertex>", "#include <uv_vertex>\nvAux = aux; vPista = uv; vChao = position.xz; vMapUv = position.xz * .4; vNormalMapUv = position.xz * .5;"]]);
      p.fragmentShader = troca(`varying vec4 vAux; varying vec2 vPista; varying vec2 vChao; uniform sampler2D uLaje;${RUIDO}float mtaAlt;\n` + p.fragmentShader, [
        ["void main() {", PISO + "void main() {"],
        ["#include <map_fragment>", `{
        float d = length(vViewPosition), perto = 1. - smoothstep(8., 45., d);
        vec4 A = floor(vAux + .5); float piso = A.x, F = max(1., A.y), mw = max(.5, A.w * .1), x = fract(vPista.x) - .5, beira = min(vPista.x, F - vPista.x) / F * 2. * mw, peso = vPista.y;
        float g = mtaN(vChao * .11) * .6 + mtaN(vChao * .47) * .4, g2 = mtaN(vChao * .021 + 7.);
        vec3 a = texture2D(map, vMapUv).rgb, b = texture2D(map, mat2(.8,.6,-.6,.8) * vMapUv * .31).rgb;
        float brita = mix(.5, mtaN(vChao * 95.) * .55 + mtaN(vChao * 210.) * .45, perto);
        vec3 det = mix(a, b, .4) / .088;
        float velho = A.z > 1.5 ? .62 + .5 * g2 : .25 + .35 * g2;                 // rua de bairro é mais gasta e clara
        vec3 c = mix(vec3(.050,.052,.056), vec3(.128,.124,.116), velho) * pow(det, vec3(1.5)) * (.42 + 1.16 * brita) * (.80 + .40 * g);
        float trilha = exp(-pow((abs(x) - .26) / .10, 2.)), oleo = exp(-x * x / .008);
        c *= 1. + peso * (.22 * trilha - .30 * oleo * (.35 + g));                // rodas alisam e clareiam; óleo escurece o eixo
        vec2 rem = floor(vChao / vec2(9.3, 6.1)), fr = fract(vChao / vec2(9.3, 6.1)) * vec2(9.3, 6.1), lr = vec2(1.4 + 4. * mtaH(rem + 5.), 1. + 2.2 * mtaH(rem + 9.));
        float dr = max(abs(fr.x - 4.6) - lr.x * .5, abs(fr.y - 3.) - lr.y * .5), tem = step(A.z > 1.5 ? .80 : .92, mtaH(rem));
        c *= 1. - tem * (.34 * step(dr, 0.) + .45 * (1. - smoothstep(.02, .06, abs(dr))));   // remendo com selo de piche
        float t = abs(mtaN(vChao * .55 + 3.) + .16 * mtaN(vChao * 4.) - .58), zona = smoothstep(.50, .66, mtaN(vChao * .06 + 9.) + (A.z > 1.5 ? .1 : 0.)), trinca = (1. - smoothstep(.0, .011 + d * .0006, t)) * zona;
        c *= 1. - .62 * trinca;
        mtaAlt = (brita - .5) * .006 * perto - trinca * .006;
        // poço de visita
        vec2 pv = floor(vChao / 23.), cp = (pv + .25 + .5 * vec2(mtaH(pv + 2.), mtaH(pv + 4.))) * 23.; float rp = length(vChao - cp);
        if (mtaH(pv + 11.) > .45 && rp < .42 && beira > .8) { float gr = .5 + .5 * sin(vChao.x * 95.) * sin(vChao.y * 95.); c = rp > .33 ? vec3(.17,.165,.155) : vec3(.055,.052,.05) * (.6 + .9 * gr); mtaAlt = rp > .33 ? 0. : gr * .004; }
        if (piso < .5 && A.z < 2.5) {                                              // sarjeta de concreto e sujeira junto ao meio-fio
          float sj = 1. - smoothstep(.34, .37, beira); c = mix(c, vec3(.235,.225,.205) * (.65 + .5 * g) * (.8 + .4 * brita), sj * .85);
          c = mix(c, vec3(.17,.145,.105), (1. - smoothstep(.1, 1.1, beira)) * .5 * smoothstep(.35, .75, mtaN(vChao * .8)));
        }
        if (piso > .5 && piso < 1.5) {                                             // lajota sextavada ou paralelepípedo
          vec2 q = vChao * mat2(.9, .43, -.43, .9), l = vec2(.25, .22); q.x += .125 * mod(floor(q.y / l.y), 2.); float j = mtaJunta(q, l, .010), h = mtaH(floor(q / l));
          c = vec3(.215,.205,.19) * (.72 + .5 * mix(.5, h, perto)) * (.75 + .5 * g) * (.8 + .4 * brita); c = mix(c, vec3(.075,.068,.055), j * .8); mtaAlt = -j * .010 + h * .004;
        } else if (piso > 1.5) { c = mix(vec3(.20,.135,.080), vec3(.36,.27,.17), g * .7 + brita * .3) * (.7 + .5 * dot(det, vec3(.33))); c *= 1. - .22 * trilha; c = mix(c, vec3(.10,.13,.045), .7 * smoothstep(.55, .7, mtaN(vChao * .9)) * (1. - smoothstep(.0, .9, beira))); }
        diffuseColor.rgb *= c;
      }`],
        ["#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = mtaRelevo(normal, mtaAlt);"]]);
    };
    return m;
  }

  /** Tinta de sinalização gasta pelo trânsito. */
  function tinta(T, desvio) {
    const m = new T.StandardMaterial({ vertexColors: true, roughness: .75, metalness: 0, ...desvio });
    m.onBeforeCompile = p => {
      p.vertexShader = troca("varying vec2 vChao;\n" + p.vertexShader, [["#include <begin_vertex>", "#include <begin_vertex>\nvChao = position.xz;"]]);
      p.fragmentShader = troca(`varying vec2 vChao;${RUIDO}\n` + p.fragmentShader, [["#include <color_fragment>", `#include <color_fragment>
        { float g = mtaN(vChao * .35), f = mtaN(vChao * 9.) * .5 + mtaN(vChao * 37.) * .5; if (f > .84 - .26 * g && length(vViewPosition) < 60.) discard; diffuseColor.rgb *= .66 + .30 * g + .14 * f; }`]]);
    };
    return m;
  }

  /** uv: metros ao longo da rua e desde o meio-fio. aux: tipo da via, peça (0 piso, 1 guia, 2 rampa ou base). Cada lote tem o seu piso. */
  function calcada(T, tex, img, desvio) {
    const m = new T.StandardMaterial({ vertexColors: true, roughness: .93, metalness: 0, map: tex(img["paving-slabs-color"]), side: 2, ...desvio });
    m.onBeforeCompile = p => {
      comRebate(p);
      p.vertexShader = troca("attribute vec4 aux; varying vec4 vAux; varying vec2 vPasso; varying vec2 vChao;\n" + p.vertexShader, [["#include <uv_vertex>", "#include <uv_vertex>\nvAux = aux; vPasso = uv; vChao = position.xz; vMapUv = position.xz * .5;"]]);
      p.fragmentShader = troca(`varying vec4 vAux; varying vec2 vPasso; varying vec2 vChao;${RUIDO}float mtaAlt;\n` + p.fragmentShader, [
        ["void main() {", PISO + "void main() {"],
        ["#include <map_fragment>", `{
        vec4 A = floor(vAux + .5); vec2 q = vPasso; float d = length(vViewPosition), perto = 1. - smoothstep(8., 40., d);
        float g = mtaN(vChao * .23) * .6 + mtaN(vChao * 1.3) * .4, fino = mix(.5, mtaN(vChao * 70.), perto);
        vec3 laje = texture2D(map, vMapUv).rgb / .375; vec3 c; float j = 0., h = .5; mtaAlt = 0.;
        float lote = floor(q.x / 11.5), s = A.x < 1.5 ? .30 : mtaH(vec2(lote, A.z + 3.));
        if (A.y > 2.5 && A.y < 3.5 && A.x > 38.) {   // calçadão de orla: paver em espinha de peixe, com tarja clara nas bordas (como na Beira-Mar Norte)
          vec2 r = mat2(.7071, -.7071, .7071, .7071) * q / .105, i = floor(r); float m = mod(i.x - i.y, 4.);
          vec2 o = m < .5 ? vec2(0.) : m < 1.5 ? vec2(1., 0.) : m < 2.5 ? vec2(0., 0.) : vec2(0., 1.), b = (m < 1.5) ? vec2(2., 1.) : vec2(1., 2.);
          vec2 u = m < 1.5 ? vec2(fract(r.x) + o.x, fract(r.y)) : vec2(fract(r.x), fract(r.y) + 1. - o.y);
          vec2 e = min(u, b - u); j = (1. - smoothstep(.02, .07, min(e.x, e.y))) * perto; h = mix(.5, mtaH(floor(r - u + .5)), perto);
          float larg = A.x * .1, borda = step(min(q.y, larg - q.y), .32); c = mix(mix(vec3(.21,.145,.11), vec3(.29,.20,.15), h), vec3(.36,.34,.30), borda); }
        else if (A.y > 2.5 && A.y < 3.5) { vec2 l = vec2(.09); j = mtaJunta(q, l, .004) * .7; h = mix(.5, mtaH(floor(q / l)), perto); c = vec3(.30,.285,.26); }   // passeio comum
        else if (A.y > 4.5) {   // calçadão do Centro: petit-pavé claro com faixas e losangos escuros
          vec2 l = vec2(.07); j = mtaJunta(q + .015 * vec2(mtaN(q * 9.), mtaN(q * 9. + 7.)), l, .006) * .8; h = mix(.5, mtaH(floor(q / l)), perto);
          float m = A.x * .05, u = abs(q.y - m), los = abs(fract(q.x / 3.2) - .5) * 3.2 + u; float f = max(step(abs(los - 1.25), .16), step(los, .42)); f = max(f, step(abs(u - m + .75), .11));
          c = mix(vec3(.43,.41,.37), vec3(.07,.068,.066), f); }
        else if (A.y > .5 && A.y < 2.5) c = vec3(.30,.295,.28) * (.70 + .45 * g), j = A.y < 1.5 ? mtaJunta(vec2(q.x, .5), vec2(1., 1.), .008) : 0.;                     // guia
        else if (A.y > 3.5 && A.y < 4.5) { c = vec3(.235,.085,.055) * (.8 + .4 * fino); float mw = A.x * .05; c = mix(c, vec3(.55), step(abs(q.y - mw), .05) * step(fract(q.x / 3.), .5)); c = mix(c, vec3(.55), step(mw - .14, abs(q.y - mw)) * step(abs(q.y - mw), mw - .05)); }   // ciclovia
        else if (s < .22) { j = mtaJunta(q + vec2(0., .4), vec2(1.5, 1.4), .008); c = vec3(.30,.29,.27); }                                                // cimentado
        else if (s < .58) { vec2 l = vec2(.20, .10), z = q; z.x += .10 * mod(floor(z.y / l.y), 2.); j = mtaJunta(z, l, .003); h = mix(.5, mtaH(floor(z / l)), perto); c = s < .46 ? vec3(.285,.28,.27) : vec3(.27,.135,.095); }   // paver cinza ou vermelho
        else if (s < .80) { vec2 l = vec2(.20); j = max(mtaJunta(q, l, .003), .45 * mtaJunta(q, vec2(.0667), .006)); h = mix(.5, mtaH(floor(q / l)), perto * .5); c = s < .70 ? vec3(.33,.31,.26) : vec3(.36,.355,.34); }        // ladrilho hidráulico
        else { j = mtaJunta(q, vec2(.45), .005); h = mix(.5, mtaH(floor(q / .45)), perto * .6); c = vec3(.25,.245,.235); }                             // placa de concreto
        c *= (.74 + .5 * h) * mix(1., dot(laje, vec3(.333)), .8) * (.86 + .28 * fino) * (.66 + .62 * g);
        if (A.y < .5 && A.x < 1.5) { float f = step(abs(q.y - 1.12), .125); vec2 r = fract(q / .0625) - .5; float bola = (1. - smoothstep(.16, .30, length(r))) * perto; c = mix(c, vec3(.30,.155,.045) * (.75 + .4 * g + .5 * bola), f); mtaAlt += f * bola * .004; j *= 1. - f; }   // piso tátil
        if (A.y < .5) { float divisa = 1. - smoothstep(.0, .02 + d * .001, abs(fract(q.x / 11.5) - .5) * 11.5 - 5.73); c *= A.x < 1.5 ? 1. : .55 + .45 * divisa; c = mix(c, vec3(.085,.105,.04), (1. - smoothstep(.0, .16, 2. - q.y)) * .75 * smoothstep(.45, .7, mtaN(vChao * 1.1))); }     // mato junto ao muro
        c = mix(c, c * vec3(.36,.34,.29), j); mtaAlt += h * .002 - j * .005 + (fino - .5) * .0015;
        c *= 1. - .35 * smoothstep(.70, .82, mtaN(vChao * .75 + 40.));
        diffuseColor.rgb *= c;
      }`],
        ["#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = mtaRelevo(normal, mtaAlt);"]]);
    };
    return m;
  }

  /** Chão: de longe manda a foto aérea; de perto, o tipo de chão (R areia, G grama, B piso; 2 m por ponto) com textura e borda nítida. */
  function chao(T, tex, img) {
    const uGrama = { value: tex(img["fairway-grass-color"]) }, uTerra = { value: tex(img["asphalt-color"]) }, uLaje = { value: tex(img["paving-slabs-color"]) };
    const compila = (p, uTipo) => {
      comRebate(p);
      Object.assign(p.uniforms, { uGrama, uTerra, uLaje, uTipo });
      p.vertexShader = troca("varying vec2 vChao; varying vec2 vAlto;\n" + p.vertexShader, [["#include <begin_vertex>", "#include <begin_vertex>\nvChao = position.xz; vAlto = vec2(position.y, normal.y);"]]);
      p.fragmentShader = troca(`varying vec2 vChao; varying vec2 vAlto; uniform sampler2D uGrama, uTerra, uLaje, uTipo;${RUIDO}float mtaAlt;\n` + p.fragmentShader, [
        ["void main() {", PISO + "void main() {"],
        ["#include <map_fragment>", `{
        vec3 f = texture2D(map, vMapUv).rgb, borrada = texture2D(map, vMapUv, 3.).rgb, k = texture2D(uTipo, vMapUv).rgb;
        float d = length(vViewPosition), perto = 1. - smoothstep(70., 420., d), colado = 1. - smoothstep(10., 55., d);
        float n = mtaN(vChao * .16) * .6 + mtaN(vChao * .9) * .4, n2 = mtaN(vChao * 4.3), n3 = mtaN(vChao * 23.);
        float borda = (n - .5) * .55 + (n2 - .5) * .35;
        float vaga = smoothstep(.45, .55, min(k.r, k.b)), areia = smoothstep(.44, .56, k.r + borda) * (1. - vaga), verde = smoothstep(.44, .56, k.g + borda + (n3 - .5) * .25 * colado) * (1. - areia), piso = smoothstep(.47, .53, k.b + borda * .25) * (1. - areia) * (1. - verde);
        float lum = dot(borrada, vec3(.3,.5,.2));
        vec3 t = texture2D(uTerra, vChao * .37).rgb / .088, g = texture2D(uGrama, vChao * .42).rgb, g2 = texture2D(uGrama, mat2(.8,.6,-.6,.8) * vChao * .11).rgb;
        vec3 terra = mix(vec3(.150,.108,.066), vec3(.25,.19,.125), n) * (.45 + .55 * dot(t, vec3(.33))) * (.8 + .4 * n3);
        float seca = smoothstep(.42, .75, mtaN(vChao * .055 + 5.));
        vec3 grama = pow(mix(g, g2, .35) / vec3(.075,.115,.031), vec3(1.35)) * mix(vec3(.052,.092,.020), vec3(.120,.125,.042), seca * .75) * (.62 + .72 * n) * (.75 + .5 * n3);
        float onda = sin((vChao.x * .8 + vChao.y * .6 + 1.7 * mtaN(vChao * .5)) * 14.) * .5 + .5, molhada = 1. - smoothstep(.10, .42, vAlto.x + (n - .5) * .16);
        vec3 duna = vec3(.56,.475,.335) * (.80 + .22 * n + .12 * mix(.5, n3, colado)) * (1. - .07 * onda * colado); duna = mix(duna, vec3(.225,.175,.115), molhada * .85);
        float j = mtaJunta(vChao * mat2(.8,.6,-.6,.8), vec2(2.4), .009); vec3 cim = mix(vec3(.205,.20,.188), vec3(lum) * .8 + .055, .45) * dot(texture2D(uLaje, vChao * .5).rgb / .375, vec3(.333)) * (.62 + .66 * n) * (.88 + .24 * n3) * (1. - .5 * j);
        vec3 det = mix(mix(mix(terra, cim, piso), grama, verde), duna, areia);
        det = mix(det, vec3(.082,.081,.079) * pow(t, vec3(1.4)) * (.72 + .55 * n) * (.8 + .4 * n3), vaga); verde *= 1. - vaga;
        float barranco = smoothstep(.80, .66, vAlto.y) * (1. - areia); det = mix(det, vec3(.17,.155,.135) * (.35 + 1.1 * n * n2 + .4 * n3), barranco * .75);
        det *= mix(1., clamp((lum + .06) / .17, .7, 1.35), .5 * (1. - piso) * (1. - areia));
        mtaAlt = (verde * n3 * .035 + (1. - verde) * (1. - piso) * n3 * .012 + areia * onda * .006 * (1. - molhada) - piso * j * .006) * colado;
        diffuseColor.rgb = mix(f * diffuse, det, perto * .94);
      }`],
        ["#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = mtaRelevo(normal, mtaAlt);"]]);
    };
    return (mapa, tipo) => { const m = new T.StandardMaterial({ roughness: 1, metalness: 0, map: mapa }), u = { value: tipo }; m.onBeforeCompile = p => compila(p, u); m.customProgramCacheKey = () => "ilha-chao"; m.color.setScalar(1.45); m.userData.tipo = tipo; return m; };
  }

  // ---------------------------------------------------------------- plantas: cartões com folhas recortadas
  function telaFolhas() {
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 256;       // esquerda: ramo de folhas; direita: folha de palmeira, capim e um quadro cheio (tronco)
    const g = cv.getContext("2d");
    let s = 11;
    const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let k = 0; k < 520; k++) {
      const a = r() * 6.283, d = Math.sqrt(r()) * 108 * (.72 + .28 * Math.sin(a * 5 + 1) * Math.cos(a * 3)), v = 90 + 150 * r() * (.45 + .55 * k / 520);
      g.save(); g.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); g.rotate(a + (r() - .5) * 2.2);
      g.fillStyle = `rgb(${v * .92 | 0},${v | 0},${v * .72 | 0})`; g.beginPath(); g.ellipse(0, 0, 9 + r() * 7, 3.4 + r() * 2.6, 0, 0, 7); g.fill();
      g.strokeStyle = "rgba(20,30,10,.35)"; g.lineWidth = 1; g.beginPath(); g.moveTo(-9, 0); g.lineTo(9, 0); g.stroke(); g.restore();
    }
    // palma: 256..512 × 0..96, nervura no meio
    g.strokeStyle = "#b9a96a"; g.lineWidth = 4; g.beginPath(); g.moveTo(256, 48); g.lineTo(508, 48); g.stroke();
    for (let x = 262; x < 508; x += 3.4) for (const l of [1, -1]) { const f = (x - 256) / 256, c = 44 * Math.sin(Math.min(1, f * 5) * 1.57) * (1 - f * f * .72), v = 120 + 110 * r(); g.strokeStyle = `rgb(${v * .85 | 0},${v | 0},${v * .6 | 0})`; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, 48); g.lineTo(Math.min(511, x + 16), 48 + l * c); g.stroke(); }
    // capim: 256..448 × 100..256
    for (let k = 0; k < 70; k++) { const x = 266 + r() * 172, h = 60 + r() * 92, v = 110 + 130 * r(), dx = (r() - .5) * 40; g.fillStyle = `rgb(${v * .95 | 0},${v | 0},${v * .6 | 0})`; g.beginPath(); g.moveTo(x - 2.6, 256); g.quadraticCurveTo(x + dx * .3 - 1, 256 - h * .6, x + dx, 256 - h); g.quadraticCurveTo(x + dx * .3 + 2, 256 - h * .6, x + 2.6, 256); g.fill(); }
    g.fillStyle = "#c8c8c8"; g.fillRect(456, 100, 56, 156); for (let y = 100; y < 256; y += 5) { g.fillStyle = `rgba(40,30,20,${.1 + r() * .35})`; g.fillRect(456, y, 56, 1 + r() * 3); }
    return cv;
  }
  let matPlanta = null;
  function planta(T, tex) {
    if (matPlanta) return matPlanta;
    const m = matPlanta = new T.StandardMaterial({ vertexColors: true, roughness: .9, metalness: 0, map: tex(telaFolhas(), { mapa: true }), alphaTest: .36, side: 2 });
    m.onBeforeCompile = p => {
      comRebate(p);
      p.vertexShader = troca("varying float vSorte;\n" + p.vertexShader, [["#include <begin_vertex>", "#include <begin_vertex>\nvSorte = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);"]]);
      // a normal vem da copa inteira: os dois lados do cartão recebem a mesma luz
      p.fragmentShader = troca("varying float vSorte;\n" + p.fragmentShader, [["#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= mix(vec3(.80,.86,.80), vec3(1.22,1.10,.86), vSorte);"], ["#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;"]]);
    };
    return m;
  }
  /** Árvore: x e z em raios da copa, y em alturas. */
  function geoArvore(T) {
    const P = [], N = [], C = [], U = [], I = [];
    let s = 5;
    const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    const v = (p, n, c, u) => { P.push(...p); N.push(...n); C.push(...c); U.push(...u); return P.length / 3 - 1; };
    const tubo = (a, b, ra, rb, lados, cor) => { const o = P.length / 3; for (let k = 0; k <= lados; k++) { const t = k / lados * 6.2832, c = Math.cos(t), q = Math.sin(t); v([a[0] + c * ra, a[1], a[2] + q * ra], [c, .1, q], cor, [.9 + .09 * (k / lados), .02]); v([b[0] + c * rb, b[1], b[2] + q * rb], [c, .1, q], cor, [.9 + .09 * (k / lados), .58]); } for (let k = 0; k < lados; k++) I.push(o + k * 2, o + k * 2 + 1, o + k * 2 + 2, o + k * 2 + 2, o + k * 2 + 1, o + k * 2 + 3); };
    const tronco = [.20, .155, .11];
    tubo([0, -.03, 0], [.03, .40, .02], .068, .045, 6, tronco);
    for (const [x, y, z] of [[.42, .62, .2], [-.38, .66, .28], [.02, .70, -.45]]) tubo([.03, .36, .02], [x, y, z], .036, .014, 4, tronco);
    // copa: lóbulos com cartões na casca, virados para fora
    const lobos = [[.40, .60, .18, .52], [-.40, .63, .26, .50], [.04, .66, -.46, .50], [-.04, .82, .02, .50], [.50, .72, -.36, .36], [-.52, .70, -.24, .36]], K = 3;   // K: altura média ÷ raio
    lobos.forEach(([x, y, z, raio], q) => {
      const n = q < 4 ? 8 : 5;
      for (let k = 0; k < n; k++) {
        const h = 1 - 2 * (k + .5) / n, a = k * 2.4 + q, c = Math.sqrt(1 - h * h), d = [c * Math.cos(a), h, c * Math.sin(a)], e = raio * (.62 + .2 * r()), t = raio * (.74 + .26 * r()), giro = r() * 6.28;
        const pc = [x + d[0] * e, y + d[1] * e / K, z + d[2] * e];
        let u = [d[2], 0, -d[0]]; const Lu = Math.hypot(...u) || 1; u = u.map(i => i / Lu);
        const w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], cs = Math.cos(giro), sn = Math.sin(giro), uu = u.map((i, j) => i * cs + w[j] * sn), ww = u.map((i, j) => -i * sn + w[j] * cs);
        const luz = .50 + .5 * Math.max(0, (pc[1] - .45) / .5) + .14 * r(), cor = [.135 * luz, .235 * luz, .060 * luz], o = P.length / 3;
        for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          const pt = [pc[0] + (uu[0] * i + ww[0] * j) * t, pc[1] + (uu[1] * i + ww[1] * j) * t / K, pc[2] + (uu[2] * i + ww[2] * j) * t], nn = [pt[0], (pt[1] - .52) * K * .9 + .25, pt[2]], L = Math.hypot(...nn) || 1;
          v(pt, nn.map(g => g / L), cor, [(i + 1) / 4 * .98 + .005, (j + 1) / 2 * .98 + .01]);
        }
        I.push(o, o + 1, o + 2, o, o + 2, o + 3);
      }
    });
    return montarGeo(T, P, N, C, U, I);
  }
  /** Coqueiro ou jerivá, na mesma escala (x e z em raios, y em alturas). */
  function geoPalmeira(T) {
    const P = [], N = [], C = [], U = [], I = [], v = (p, n, c, u) => { P.push(...p); N.push(...n); C.push(...c); U.push(...u); };
    const eixo = t => [.16 * t * t, t * .86, .05 * t], K = 3, cor = [.27, .23, .175];
    for (let j = 0; j <= 5; j++) { const [x, y, z] = eixo(j / 5), ra = .058 - .022 * j / 5 + (j ? 0 : .025); for (let k = 0; k <= 6; k++) { const a = k / 6 * 6.2832; v([x + Math.cos(a) * ra, y - (j ? 0 : .03), z + Math.sin(a) * ra], [Math.cos(a), 0, Math.sin(a)], cor, [.9 + .09 * k / 6, (j % 2) * .55 + .02]); } }
    for (let j = 0; j < 5; j++) for (let k = 0; k < 6; k++) { const o = j * 7 + k; I.push(o, o + 7, o + 1, o + 1, o + 7, o + 8); }
    const [tx, ty, tz] = eixo(1);
    for (let f = 0; f < 15; f++) {
      const a = f * 2.4, sobe = .62 - .09 * f, L = 1.0 + .12 * Math.sin(f * 3), c = Math.cos(a), q = Math.sin(a), o = P.length / 3, luz = 1.05 - .035 * f;
      for (let k = 0; k <= 4; k++) { const t = k / 4, d = L * t * (1 - .12 * t), y = ty + (sobe * t - 1.15 * t * t) * L / K, larg = .21, cai = .05 * (k ? 1 : 0); for (const l of [1, -1]) v([tx + c * d - q * larg * l, y - cai, tz + q * d + c * larg * l], [c * .3 * t, .95, q * .3 * t], [.150 * luz, .225 * luz, .060 * luz], [.502 + .494 * t, l > 0 ? .995 : .63]); }
      for (let k = 0; k < 4; k++) I.push(o + k * 2, o + k * 2 + 1, o + k * 2 + 2, o + k * 2 + 2, o + k * 2 + 1, o + k * 2 + 3);
    }
    return montarGeo(T, P, N, C, U, I);
  }
  /** Touceira de capim de 1 m, três cartões cruzados. */
  function geoCapim(T) {
    const P = [], N = [], C = [], U = [], I = [];
    for (let k = 0; k < 3; k++) { const a = k * 1.047, c = Math.cos(a) * .5, q = Math.sin(a) * .5, o = P.length / 3; for (const [i, j] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(c * i, j, q * i); N.push(0, 1, 0); const l = j ? 1.15 : .42; C.push(.155 * l, .205 * l, .058 * l); U.push(.506 + (i + 1) / 2 * .365, j ? .58 : .004); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    return montarGeo(T, P, N, C, U, I);
  }
  function montarGeo(T, P, N, C, U, I) {
    const g = new T.BufferGeometry();
    for (const [n, a, k] of [["position", P, 3], ["normal", N, 3], ["color", C, 3], ["uv", U, 2]]) g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), k));
    g.setIndex(I);
    g.computeBoundingSphere();
    return g;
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

  return Object.freeze({ noite, rebate, predio, rua, tinta, calcada, chao, planta, geoArvore, geoPalmeira, geoCapim, imagens, placas, soltarPlacas, mostrarRua });
})();
