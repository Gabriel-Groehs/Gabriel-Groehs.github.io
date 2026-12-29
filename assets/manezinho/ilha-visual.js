/* Manezinho GTA — Ilha real: aparência (fachadas, telhados, asfalto, chão, placas e painel de rua).
   Usado por ilha-motor.js e ilha-marcos.js. Texturas de asfalto, calçada e grama: Tevy, CC0 (ruas-texturas.js). */
window.MTAIlhaVisual = (() => {
  "use strict";
  const CEL = 256, GRADE = 8, LINHAS = 15;   // atlas 2048×3840: linhas = tipo de fachada (8 a 11: marcos; 12 torres; 13 mais lojas; 14 sobrados), colunas = variações
  const noite = { value: 0 }, relevo = { value: 1 };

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
        for (const [g, f] of [[c, tinta], [m, "#0f0"]]) { g.save(); g.translate(-k * CEL, 0); g.fillStyle = f; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `700 200px Georgia, "Times New Roman", serif`; const w = g.measureText(texto).width, x = CEL * 4 - 40; if (w > x) g.font = `700 ${Math.floor(200 * x / w)}px Georgia, "Times New Roman", serif`; g.fillText(texto, CEL * 2, CEL / 2 + 6); g.restore(); }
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
      // 6 e 13 lojas no térreo: dezesseis ramos, cada um com a sua vitrine
      ...Object.fromEntries([["PADARIA", "#7a4a1f", "#fff3d6", 0], ["MODAS", "#1c1c1f", "#f4ead8", 1], ["FARMÁCIA", "#b3231f", "#fff", 2], ["PAPELARIA", "#1f4e79", "#fff", 3], ["ÓTICA", "#e9e6dd", "#1d3b52", 1], ["CAFÉ", "#3b2a20", "#f0d9a8", 0], ["CALÇADOS", "#8a2f45", "#fff", 1], ["CHAVEIRO", "#e0a526", "#2a2118", 4],
        ["PET SHOP", "#2f7f79", "#fff", 3], ["BARBEARIA", "#22262b", "#d9b46a", 1], ["CELULARES", "#263a7a", "#fff", 2], ["LANCHES", "#c4571f", "#fff6dc", 0], ["PRESENTES", "#7a3f7d", "#fff", 3], ["CONFEITARIA", "#f0dfe2", "#7a2f45", 0], ["IMÓVEIS", "#2f6b46", "#fff", 5], ["ALUGA-SE", "#b9b6ad", "#3a3a38", 4]].map(([nome, f, letra, vit], k) => [(k < 8 ? "6," : "13,") + k % 8, () => {
        reboco(.7); solido(0, 22, CEL, 56, f); grad(0, 22, CEL, 56, "rgba(255,255,255,.14)", "rgba(0,0,0,.20)"); R(0, 78, CEL, 8, "rgba(0,0,0,.45)");
        for (const [g, q] of [[c, letra], [m, "#0f0"]]) { g.fillStyle = q; g.textAlign = "center"; g.textBaseline = "middle"; g.font = '700 38px "Barlow Condensed","Arial Narrow",Arial,sans-serif'; g.fillText(nome, 128, 51, 216); }
        if (vit === 4) { portao(12, 232, 170, k === 15 ? "#a9adad" : "#8d9496", 8); if (k === 15) { R(84, 130, 88, 58, "#f6f1e2"); R(94, 142, 68, 8, "#a3322c"); R(94, 158, 68, 5, "#555"); R(94, 170, 50, 5, "#555"); } return; }
        vidro(12, 86, 232, 150, { a: "#8c8f86", b: "#5f5d55", c: "#3b3a36" });
        R(14, 92, 116, 5, "rgba(255,243,210,.85)"); R(190, 92, 50, 5, "rgba(255,243,210,.85)");
        const x0 = 20, larg = 104;
        if (vit === 0) { for (let q = 0; q < 3; q++) { R(x0, 126 + q * 34, larg, 4, "#c9b48c"); for (let w = 0; w < 7; w++) { c.fillStyle = `hsl(${24 + rnd() * 20},${50 + rnd() * 20}%,${38 + rnd() * 26}%)`; c.beginPath(); c.ellipse(x0 + 9 + w * 14.4, 121 + q * 34, 6.5, 5, 0, 0, 7); c.fill(); } } }
        else if (vit === 1) for (let q = 0; q < 4; q++) { const x = x0 + 6 + q * 26, h = rnd() * 360; c.fillStyle = "#d9c2a8"; c.beginPath(); c.arc(x + 8, 118, 5, 0, 7); c.fill(); c.fillStyle = `hsl(${h},${20 + rnd() * 40}%,${24 + rnd() * 45}%)`; c.beginPath(); c.moveTo(x, 126); c.lineTo(x + 16, 126); c.lineTo(x + 19, 184); c.lineTo(x - 3, 184); c.fill(); R(x + 3, 184, 3, 40, "#2b2b2b"); R(x + 10, 184, 3, 40, "#2b2b2b"); }
        else if (vit === 5) for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { R(x0 + 4 + x * 34, 108 + y * 38, 28, 30, "#f4f2ea"); R(x0 + 6 + x * 34, 110 + y * 38, 24, 15, `hsl(${190 + rnd() * 60},35%,${50 + rnd() * 20}%)`); R(x0 + 7 + x * 34, 129 + y * 38, 18, 3, "#777"); }
        else for (let q = 0; q < 4; q++) { R(x0, 124 + q * 30, larg, 3, "#d5d6d3"); for (let x = x0 + 2; x < x0 + larg - 8;) { const w = 5 + rnd() * 9, a = 11 + rnd() * 12; R(x, 124 + q * 30 - a, w, a, vit === 2 ? `hsl(${rnd() * 360},${10 + rnd() * 40}%,${60 + rnd() * 30}%)` : `hsl(${rnd() * 360},48%,${36 + rnd() * 26}%)`); x += w + 2; } }
        solido(12, 236, 120, 20, "#6d6a63"); for (const x of [10, 130, 240]) solido(x, 84, 6, 172, "#d5d6d3");
        solido(136, 90, 52, 166, "#9fb0b7"); vidro(140, 94, 44, 158, { a: "#7e7a6a", b: "#4d4a40", c: "#2e2d29" }); solido(178, 164, 3, 30, "#eee"); vidro(188, 98, 52, 138, { a: "#8c8f86", b: "#5f5d55", c: "#3b3a36" }); solido(188, 236, 52, 20, "#6d6a63");
      }])),
      // 12 torres: portaria, garagem, porta de sacada, janelas de dormitório, basculante e pedra
      "12,0": () => { solido(0, 0, CEL, CEL, "#5a5148"); for (let y = 0; y < CEL; y += 64) for (let x = 0; x < CEL; x += 64) { const v = 74 + rnd() * 26; R(x + 1, y + 1, 62, 62, `rgb(${v | 0},${v * .92 | 0},${v * .84 | 0})`); for (let k = 0; k < 16; k++) R(x + rnd() * 60, y + rnd() * 60, 1 + rnd() * 3, 1 + rnd() * 2, `rgba(${rnd() < .5 ? "210,200,190" : "20,18,16"},.35)`); } },
      "12,1": () => { solido(0, 0, CEL, CEL, "#2b2f32"); vidro(8, 6, 240, 250, { a: "#cbb68a", b: "#8f7850", c: "#4c4335" }); R(20, 20, 60, 8, "rgba(255,246,220,.95)"); R(170, 20, 60, 8, "rgba(255,246,220,.95)"); R(150, 150, 74, 8, "#d9c7a0"); R(154, 158, 66, 60, "#6e4f33"); c.fillStyle = "#2f5a2c"; c.beginPath(); c.ellipse(40, 176, 20, 34, 0, 0, 7); c.fill(); R(30, 206, 20, 26, "#c9c3b5"); for (const x of [0, 62, 125, 188, 250]) solido(x, 0, 6, CEL, "#c9cdce"); for (const x of [112, 138]) solido(x, 110, 4, 60, "#eceeee"); solido(0, 60, CEL, 5, "#c9cdce"); },
      "12,2": () => { solido(0, 0, CEL, CEL, "#6b7074"); for (let y = 0; y < CEL; y += 32) { R(0, y, CEL, 3, "rgba(0,0,0,.4)"); R(0, y + 3, CEL, 2, "rgba(255,255,255,.16)"); } for (let x = 0; x < CEL; x += 85) R(x, 0, 3, CEL, "rgba(0,0,0,.22)"); grad(0, 0, CEL, 60, "rgba(0,0,0,.45)", "rgba(0,0,0,0)"); },
      "12,3": () => { reboco(); solido(10, 34, 236, 222, "#3b4247"); vidro(16, 40, 226, 216, { cortina: 1, a: "#7d929c", b: "#34444e", c: "#1c252b" }); for (const x of [72, 128, 184]) solido(x, 40, 5, 216, "#3b4247"); grad(10, 34, 236, 46, "rgba(0,0,0,.6)", "rgba(0,0,0,0)"); },
      "12,4": () => { reboco(); solido(10, 34, 236, 222, "#eceae4"); vidro(17, 41, 222, 215, { persiana: 1, a: "#8b9ca2", b: "#46555d", c: "#252e33" }); for (const x of [90, 162]) solido(x, 41, 5, 215, "#eceae4"); grad(10, 34, 236, 46, "rgba(0,0,0,.55)", "rgba(0,0,0,0)"); },
      "12,5": () => { reboco(); janela(52, 70, 152, 118, { folhas: 3, persiana: 1, moldura: "#d8d8d4" }); },
      "12,6": () => { reboco(); janela(24, 74, 118, 112, { cortina: 1, moldura: "#3f464b" }); janela(184, 74, 44, 44, { folhas: 1, moldura: "#3f464b" }); ar(180, 176); },
      "12,7": () => { reboco(); janela(88, 74, 80, 60, { folhas: 1, travessa: 1 }); janela(88, 158, 80, 40, { folhas: 2, apaga: 1 }); },
      // 14 sobrados: porta em arco, loja em arco, porta de verga reta, janela térrea; em cima porta-balcão em arco e reta, guilhotina e janela em arco
      ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map(k => ["14," + k, () => {
        reboco(1.3); const M = "#f7f4ec", som = (x, y, w) => R(x, y, w, 6, "rgba(40,34,26,.34)"), folha = (x, y, w, h, f) => { solido(x, y, w, h, f); for (let q = 0; q < 3; q++) { R(x + 8, y + 10 + q * h / 3, w - 16, h / 3 - 18, "rgba(0,0,0,.20)"); R(x + 8, y + 10 + q * h / 3, w - 16, 3, "rgba(0,0,0,.35)"); } };
        const caixilho = (x, y, w, h) => { solido(x + w / 2 - 3, y, 6, h, M); for (let q = 1; q < 4; q++) solido(x, y + h * q / 4 - 2, w, 4, M); };
        if (k === 0) { arco(58, 18, 140, 238, M, 14); arco(74, 34, 108, 222, "#2b4a3a"); for (const x of [78, 131]) folha(x, 98, 47, 158, "#345a46"); solido(74, 90, 108, 7, M); for (let q = -3; q < 4; q++) { c.save(); c.translate(128, 90); c.rotate(q * .44); c.fillStyle = M; c.fillRect(-2, -54, 4, 54); c.restore(); } }
        else if (k === 1) { arco(34, 10, 188, 246, M, 14); arco(50, 26, 156, 230, "#8d7a58", 0, 1); R(56, 112, 144, 5, "rgba(255,240,205,.9)"); for (let q = 0; q < 3; q++) { solido(58, 150 + q * 34, 54, 4, "#6b4a30"); for (let x = 0; x < 5; x++) R(61 + x * 10, 134 + q * 34, 8, 16, `hsl(${rnd() * 360},42%,${34 + rnd() * 26}%)`); } solido(122, 100, 5, 156, "#4b3322"); solido(50, 100, 156, 6, "#4b3322"); solido(128, 112, 74, 144, "#3b3026"); vidro(134, 118, 62, 130, { a: "#9a8c6c", b: "#5e5340", c: "#352e24" }); }
        else if (k === 2) { solido(56, 40, 144, 216, M); som(56, 34, 144); solido(46, 26, 164, 12, M); solido(70, 54, 116, 202, "#4a2f1e"); for (const x of [72, 129]) folha(x, 92, 55, 164, "#6d4327"); vidro(74, 58, 108, 30, { a: "#8fa0a6" }); }
        else if (k === 3) { solido(66, 62, 124, 132, M); vidro(78, 74, 100, 108, { cortina: 1 }); caixilho(78, 74, 100, 108); solido(56, 192, 144, 12, M); som(56, 204, 144); solido(60, 50, 136, 12, M); R(20, 224, 216, 3, "rgba(60,50,38,.25)"); }
        else if (k === 4 || k === 5) { if (k === 4) { arco(62, 12, 132, 244, M, 12); arco(76, 26, 104, 230, "#26313a", 0, 1); solido(76, 78, 104, 6, M); for (const x of [94, 128, 162]) solido(x - 2, 34, 4, 46, M); } else { solido(60, 26, 136, 230, M); solido(48, 12, 160, 14, M); som(48, 26, 160); vidro(74, 40, 108, 216, { cortina: 1 }); solido(74, 74, 108, 6, M); }
          for (const x of [78, 131]) { vidro(x, 84, 47, 104, { cortina: 1 }); solido(x + 21, 84, 4, 104, M); solido(x, 134, 47, 4, M); solido(x, 188, 47, 68, "#efe9da"); R(x + 8, 198, 31, 46, "rgba(0,0,0,.14)"); } solido(126, 84, 5, 172, M); }
        else if (k === 6) { solido(62, 44, 132, 160, M); solido(52, 30, 152, 14, M); som(52, 44, 152); vidro(76, 56, 104, 136, { cortina: 1 }); caixilho(76, 56, 104, 136); solido(52, 200, 152, 12, M); som(52, 212, 152); }
        else { arco(62, 30, 132, 178, M, 12); arco(76, 44, 104, 152, "#33434d", 0, 1); solido(76, 96, 104, 5, M); solido(125, 50, 5, 146, M); solido(76, 146, 104, 4, M); solido(52, 200, 152, 12, M); som(52, 212, 152); }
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
      ...letreiro(8, 4, "BEIRAMAR SHOPPING", "#efe9da", "#7a2c22"),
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
      ...letreiro(11, 0, "MERCADO PÚBLICO", "#f3e3b4", "#3b2a1a"),
      "11,4": () => { R(0, 0, CEL, CEL, "#d9d3c7"); Q(0, 0, CEL, CEL, "#00f"); for (let y = 0, l = 0; y < CEL; y += 43, l++) for (let x = -(l & 1) * 40; x < CEL; x += 80) { R(x, y, 78, 41, `rgba(${rnd() < .5 ? "255,255,255" : "70,60,48"},${rnd() * .18})`); R(x, y, 80, 3, "rgba(40,34,26,.45)"); R(x, y, 3, 43, "rgba(40,34,26,.45)"); } },
      "11,5": () => { R(0, 0, CEL, CEL, "#fdfdfb"); Q(0, 0, CEL, CEL, "#00f"); vidro(0, 96, CEL, 74, { a: "#40637c", b: "#1d3446" }); for (const x of [60, 124, 188, 252]) solido(x, 96, 5, 74, "#f2f3f1"); solido(0, 214, CEL, 12, "#1c4f7d"); },     // casco e cabine de barco
      "11,6": () => { reboco(.5); },                                                    // parede caiada, sem juntas
      "11,7": () => { R(0, 0, CEL, CEL, "#f2f2f2"); Q(0, 0, CEL, CEL, "#00f"); for (const x of [10, 134]) for (const [y, h] of [[14, 96], [124, 60], [198, 48]]) { R(x, y, 112, h, "rgba(0,0,0,.30)"); R(x + 7, y + 7, 98, h - 14, "rgba(255,255,255,.55)"); R(x + 7, y + 7, 98, 5, "rgba(0,0,0,.22)"); } solido(125, 0, 6, CEL, "#1c1c1c"); solido(112, 128, 9, 16, "#b9a15a"); },     // porta almofadada, na cor da peça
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

  /** Térreo aberto (ilha-terreos.js): some com a fachada e o chão dentro das salas abertas. Só nos ladrilhos que têm sala. */
  const furos = p => {
    const u = window.MTAIlhaTerreos?.uniformes;
    if (!u) return;
    Object.assign(p.uniforms, u);
    p.vertexShader = troca("uniform vec3 uAbO; varying vec3 vAb;\n" + p.vertexShader, [["#include <project_vertex>", "vAb = (modelMatrix * vec4(transformed, 1.)).xyz - uAbO;\n#include <project_vertex>"]]);
    p.fragmentShader = troca("uniform int uAbN; uniform vec4 uAbA[12], uAbB[12]; varying vec3 vAb;\n" + p.fragmentShader, [["#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
      for (int i = 0; i < 12; i++) { if (i >= uAbN) break; vec2 q = vAb.xz - uAbA[i].xy; float a = q.x * uAbA[i].z - q.y * uAbA[i].w, b = q.x * uAbA[i].w + q.y * uAbA[i].z; if (abs(a) < uAbB[i].x && abs(b) < uAbB[i].y && vAb.y > uAbB[i].z && vAb.y < uAbB[i].w) discard; }`]]);
  };
  /** Cor de destaque de cada torre: prumadas, peitoris, coroamento ou pilares, sorteados pelo número do prédio (o motor usa a mesma conta). */
  const DESTAQUE = `
    vec3 mtaCorDois(float id){ float k = mod(id, 8.); return k < 1. ? vec3(.30,.11,.06) : k < 2. ? vec3(.62,.47,.28) : k < 3. ? vec3(.10,.17,.25) : k < 4. ? vec3(.23,.25,.27) : k < 5. ? vec3(.55,.30,.17) : k < 6. ? vec3(.80,.77,.70) : k < 7. ? vec3(.28,.35,.30) : vec3(.42,.36,.30); }
    vec3 mtaDestaque(vec3 cor, float id, float n, vec2 b, vec2 f, float tipo){
      float m = mod(floor(id / 8.), 6.), s = 0.; if (tipo > 2.5 && (m < 1. || m > 2.5 && m < 4.)) m = 1.;
      if (m < 1.) s = step(mod(b.x + id, 3.), .5);
      else if (m < 2.) s = step(f.y, .27);
      else if (m < 3.) s = step(n - 2.5, b.y);
      else if (m < 4.) s = max(step(f.x, .10), step(.90, f.x));
      else if (m < 5.) s = max(step(.93, f.y), step(f.y, .05));
      return mix(cor, mtaCorDois(id), s);
    }`;
  let folhas = null;
  /** recorta: malha de detalhes, em que o vão das grades é furado. */
  function predio(T, tex, recorta = false, furado = false) {
    if (!folhas) { const [cor, masc] = atlas(); folhas = [{ value: tex(cor, { mapa: true }) }, { value: tex(masc, { mapa: true, linear: true }) }]; }
    const [uCor, uMasc] = folhas;
    const m = new T.StandardMaterial({ vertexColors: true, roughness: .88, metalness: 0, side: 2 });
    m.onBeforeCompile = p => {
      comRebate(p);
      if (furado) furos(p);
      Object.assign(p.uniforms, { uCor, uMasc, uNoite: noite, uRelevo: relevo });
      p.vertexShader = troca("attribute vec4 aux; varying vec4 vAux; varying vec2 vBaia; varying vec3 vLoc;\n" + p.vertexShader, [["#include <begin_vertex>", "#include <begin_vertex>\nvAux = aux; vBaia = uv; vLoc = position;"]]);
      p.fragmentShader = troca(`varying vec4 vAux; varying vec2 vBaia; varying vec3 vLoc; uniform sampler2D uCor, uMasc; uniform float uNoite, uRelevo;${RUIDO}${DESTAQUE}\nvec3 mtaMasc; float mtaSorte;\n` + p.fragmentShader, [
        ["#include <color_fragment>", `{
          vec4 a = floor(vAux + .5); vec2 b = floor(vBaia), f = clamp(fract(vBaia), .006, .994);
          float h = mtaH(b + a.y * 1.37), h2 = mtaH(b.yx * 1.7 + a.y * 2.11); mtaSorte = h2;
          vec2 cel; float vira = 1.;                            // coluna, linha
          if (a.x > 6.5) cel = vec2(a.z, 7.);
          else if (a.x > 5.5) {                                  // sobrado: portas alternadas embaixo, um só tipo de janela em cima
            float s1 = mtaH(vec2(a.y, 3.7)), s2 = mtaH(vec2(a.y, 8.3)), par = mod(b.x, 2.);
            cel = b.y > a.w - .5 ? vec2(6., 2.) : b.y < .5 ? vec2(a.z > 1.5 ? 3. : a.z > .5 ? (par < .5 ? 1. : s1 < .6 ? 0. : 2.) : (mod(b.x + floor(s1 * 3.), 3.) < .5 ? (s2 < .5 ? 0. : 2.) : 3.), 14.) : vec2(4. + floor(s2 * 3.99), 14.);
          }
          else if (b.y > a.w - .5) cel = vec2(6. + step(.7, h), a.x);
          else if (b.y < .5) { float lj = floor(mtaH(vec2(floor(b.x / 2.), a.y * 1.9)) * 15.99); cel = a.z > .5 ? vec2(mod(lj, 8.), lj < 7.5 ? 6. : 13.) : a.x < .5 ? vec2(h < .22 ? 0. : h < .34 ? 1. : 2. + floor(h2 * 3.99), 0.) : a.x < 1.5 && h > .5 ? vec2(2., 12.) : vec2(h < .5 ? 0. : 1., a.x);
            if (a.z > .5) { f.x = 1. - f.x; vira = -1.; if (mod(b.x, 2.) > .5 && f.y > .69 && f.y < .92) f.x = .03; } }     // a parede corre da direita para a esquerda de quem olha; um letreiro por loja de dois vãos
          else if (a.x > .5 && a.x < 1.5) {                     // torre: coluna de sacada e coluna de dormitório, sempre alinhadas de cima a baixo
            float col = mtaH(vec2(b.x, a.y * 1.31)), par = mod(b.x + a.y, 2.), t1 = mod(a.y, 4.);
            cel = par < .5 ? (t1 < 2. ? vec2(3. + t1, 12.) : vec2(t1, 1.)) : col < .34 ? vec2(5., 12.) : col < .62 ? vec2(6., 12.) : col < .78 ? vec2(7., 12.) : vec2(4. + step(.9, col), 1.);
          }
          else { float t1 = floor(mtaH(vec2(a.y, 5.3)) * 3.99), t2 = floor(mtaH(vec2(a.y, 9.1)) * 3.99); cel = a.x < .5 ? vec2(2. + floor(h * 3.99), 0.) : vec2(2. + (mtaH(vec2(b.x, a.y)) < .6 ? t1 : t2), a.x); }
          if (a.x > 7.5) { cel = vec2(a.z, a.y); mtaSorte = .8; }
          vec2 esc = vec2(.125, 1. / ${LINHAS}.), dx = dFdx(vBaia) * esc * vec2(vira, 1.), dy = dFdy(vBaia) * esc * vec2(vira, 1.), o = vec2(cel.x, ${LINHAS - 1}. - cel.y);
          vec3 tinta = vColor.rgb;
          if (a.x > .5 && a.x < 3.5 && a.w > 3.5 && vBaia.y > 1.) tinta = mtaDestaque(tinta, a.y, a.w, b, f, a.x);
          mtaMasc = textureGrad(uMasc, (o + f) * esc, dx, dy).rgb;
          // esquadria recuada: o vidro fica atrás do plano da parede e a quina do vão aparece de lado
          float perto = 1. - smoothstep(45., 75., length(vViewPosition)); bool quina = false;
          if (uRelevo > .5 && perto > 0. && a.x < 6.5 && vBaia.y > 0. && mtaMasc.b < .5) {
            vec3 N = normalize(vNormal) * (gl_FrontFacing ? 1. : -1.), V = normalize(vViewPosition), U = (viewMatrix * vec4(0., 1., 0., 0.)).xyz, H = cross(U, N); H /= max(.05, length(H));     // face deitada não tem lado
            float lado = dFdx(vBaia.x) * dot(dFdx(vViewPosition), H) + dFdy(vBaia.x) * dot(dFdy(vViewPosition), H);
            float fundo = (b.y < .5 && a.z > .5 ? .30 : .20) * perto / max(.28, dot(V, N));
            vec2 g = f + clamp(vec2(dot(V, H) * sign(lado) * vira / 3.2, -dot(V, U) / 3.05) * fundo, -.22, .22);
            vec3 k = textureGrad(uMasc, (o + clamp(g, .006, .994)) * esc, dx, dy).rgb;
            if (k.b > .5) quina = true; else { f = clamp(g, .006, .994); mtaMasc = k; }
          }
          vec3 t = textureGrad(uCor, (o + f) * esc, dx, dy).rgb;
          float suja = mtaN(vLoc.xz * .35 + vLoc.y * .22) * .6 + mtaN(vec2(vLoc.x + vLoc.z, vLoc.y * .3) * 1.7) * .4;
          if (quina) { t = tinta * .46; mtaMasc = vec3(0.); }
          else t *= mix(vec3(1.), tinta, mtaMasc.b) * mix(1., .80 + .28 * suja, mtaMasc.b);
          if (a.x < 6.5 && vBaia.y < 0.) { t = mix(vec3(.46, .44, .41), vColor.rgb * .62, .35) * (.8 + .4 * suja); mtaMasc = vec3(0., 0., 1.); mtaSorte = 0.; }     // embasamento
          else if (a.x < 6.5) t *= .66 + .34 * smoothstep(0., .22, vBaia.y);   // sombra de contato e respingo no pé da parede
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
            float acesa = fract(mtaSorte * 7.31); totalEmissiveRadiance += mtaMasc.g * step(.64, mtaSorte) * uNoite * mix(mix(vec3(1.,.55,.22), vec3(1.,.74,.42), acesa), vec3(.78,.88,1.), step(.93, mtaSorte)) * (.55 + .75 * acesa) * mix(diffuseColor.rgb, vec3(.42), .5) * 4.2; }`],
      ]);
    };
    m.customProgramCacheKey = () => "ilha-predio" + recorta + furado;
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
        if (A.y > 5.5) c = vec3(.72);          // banco, floreira, lixeira e poste baixo: a cor vem do vértice
        else if (A.y > 2.5 && A.y < 3.5 && A.x > 38.) {   // calçadão de orla: paver em espinha de peixe, com tarja clara nas bordas (como na Beira-Mar Norte)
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
    const compila = (p, uTipo, furado) => {
      comRebate(p);
      if (furado) furos(p);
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
        // planície do litoral: chão nu claro na foto é areia, não barro
        float arenosa = smoothstep(.09, .26, lum + (n - .5) * .08) * smoothstep(1.0, 1.18, borrada.r / max(borrada.b, .01)) * (1. - smoothstep(16., 34., vAlto.x)); terra = mix(terra, duna * vec3(.86,.85,.82) * (.72 + .28 * smoothstep(.12, .4, lum)), arenosa * .88);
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
    return (mapa, tipo) => { const m = new T.StandardMaterial({ roughness: 1, metalness: 0, map: mapa }), u = { value: tipo }; m.onBeforeCompile = p => compila(p, u, m.userData.furado); m.customProgramCacheKey = () => m.userData.furado ? "ilha-chao-furado" : "ilha-chao"; m.color.setScalar(1.45); m.userData.tipo = tipo; return m; };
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
      p.uniforms.uNoite = noite;
      // folha deixa passar luz: a sombra da copa não fica preta e o lado do sol não estoura
      p.fragmentShader = troca("varying float vSorte; uniform float uNoite;\n" + p.fragmentShader, [["#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(.17,.19,.11) * (1. - uNoite);"], ["#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.directSpecular *= .12;"], ["#include <opaque_fragment>", "{ float L = dot(outgoingLight, vec3(.3,.6,.1)); if (L > .16) outgoingLight *= (.16 + (L - .16) * .5) / L; }\n#include <opaque_fragment>"], ["#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= mix(vec3(.80,.86,.80), vec3(1.22,1.10,.86), vSorte);"], ["#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;"]]);
    };
    return m;
  }
  /** Copa contínua da mata vista de longe: coroas de árvore por ruído celular. Perto da câmera some e dá lugar às árvores de verdade. */
  let matMata = null;
  function mata(T) {
    if (matMata) return matMata;
    const m = matMata = new T.StandardMaterial({ color: 0xffffff, roughness: .95, metalness: 0, side: 2 });
    m.onBeforeCompile = p => {
      comRebate(p);
      p.vertexShader = troca("varying vec2 vMata;\n" + p.vertexShader, [["#include <begin_vertex>", "#include <begin_vertex>\nvMata = (modelMatrix * vec4(position, 1.)).xz;"]]);
      p.fragmentShader = troca(`varying vec2 vMata; ${RUIDO}vec2 mtaCoroa; float mtaFundo;\n` + p.fragmentShader, [
        ["#include <color_fragment>", `{
        float d = length(vViewPosition), corte = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
        if (smoothstep(66., 92., d) <= corte) discard;
        vec2 pm = mod(vMata, 4096.), torto = vec2(mtaN(pm * .55), mtaN(pm * .55 + 31.)) + .5 * vec2(mtaN(pm * 1.7), mtaN(pm * 1.7 + 17.)) - .75; vec2 w = pm / 5.2 + torto * .55, g = floor(w); float a = 9., b = 9., id = 0.; vec2 v = vec2(0.);
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 c = g + vec2(i, j); vec2 q = w - c - .5 - .72 * (vec2(mtaH(c), mtaH(c + 37.)) - .5); float r = .82 + .4 * mtaH(c + 11.), l = dot(q, q) / (r * r); if (l < a) { b = a; a = l; v = q / r; id = mtaH(c + 71.); } else b = min(b, l); }
        float longe = smoothstep(500., 1800., d), folha = mtaN(vMata * 1.9) * .6 + mtaN(vMata * 5.3) * .4, mancha = mtaN(vMata / 46.) * .6 + mtaN(vMata / 170.) * .4;
        mtaFundo = mix(1., smoothstep(-.12, .62, b - a), .62 * (1. - longe)); mtaCoroa = v * .62 * (1. - longe * .7);
        // tufos de folha dentro de cada coroa, só até onde dá para ver
        float perto = 1. - smoothstep(170., 420., d), tufo = .55;
        if (perto > 0.) { vec2 u = pm / 1.35 + torto * .9, h = floor(u); float e = 9.; vec2 r = vec2(0.); for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 c = h + vec2(i, j), q = u - c - vec2(mtaH(c + 5.), mtaH(c + 53.)); float l = dot(q, q); if (l < e) { e = l; r = q; } } tufo = mix(.55, 1. - min(1., e * 1.15), perto); mtaCoroa += r * .55 * perto; }
        vec3 c = mix(vec3(.030,.066,.017), vec3(.088,.135,.034), clamp(id * .65 + mancha * .5 - .08, 0., 1.)); c = mix(c, vec3(.115,.125,.045), step(.93, id) * .6); c = mix(c, vec3(.20,.13,.17), step(.988, id) * .5);
        diffuseColor.rgb = c * (.5 + .7 * folha) * (.6 + .85 * tufo) * (.42 + .58 * mtaFundo) * (1.12 - .3 * min(a, 1.)); }`],
        ["#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n{ vec3 n = normalize((vec4(normal, 0.) * viewMatrix).xyz); if (n.y < 0.) n = -n; n = normalize(n + vec3(mtaCoroa.x, .15, mtaCoroa.y) * 1.05); normal = normalize((viewMatrix * vec4(n, 0.)).xyz); }"]]);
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
      const t = p ? 32 : 36; g.font = `700 ${t}px "Arial Narrow", Arial, sans-serif`; const larg = g.measureText(txt).width;
      if (larg > W - 24) g.font = `700 ${Math.max(11, Math.floor(t * (W - 24) / larg))}px "Arial Narrow", Arial, sans-serif`;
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

  return Object.freeze({ noite, relevo, rebate, predio, rua, tinta, calcada, chao, planta, mata, geoArvore, geoPalmeira, geoCapim, imagens, placas, soltarPlacas, mostrarRua });
})();
