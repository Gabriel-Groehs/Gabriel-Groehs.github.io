/* Vale dos Sinos GTA — Centro de Novo Hamburgo: Paradão da Primeiro de Março, rodoviária antiga, King's Kão e Kachurrasco.
   Posição, contorno e telhados medidos na vista aérea; plataforma, pilares, treliça e ônibus do Paradão vistos em fotos de jornal; o mascote
   (cachorro coroado de camisa vermelha) é um desenho próprio inspirado no das lancherias. Não há foto pública do interior nem da fachada das
   lancherias e da rodoviária: essas partes são reconstrução plausível. As fotos não vão no jogo. Entra depois de vs-modelos.js. */
window.VSCentro = (() => {
  "use strict";
  const D = window.MTAIlhaMarcosDados, M = window.MTAIlhaMarcos, X = M?.pecas?.vs;
  if (!D || !X) return null;
  const { obra, lin, C, LISO, local } = M.pecas, { novo, dizer, vao, aguasU, aguas4 } = X;
  const TIJOLO = [12, 0], METAL = [12, 4], GRES = [12, 5], TABUA = [12, 6], VIDRO = [8, 3], REBOCO = [8, 0], TELHA = [7, 0], PORTA = [11, 7], PEDRA = [11, 4];
  const est = { pisos: 0, gente: 0, erro: "" }, fonte = (g, t, p = 800) => { g.font = `${p} ${t}px "Barlow Condensed","Arial Narrow",Arial,sans-serif`; };
  const sorte = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

  // ================================================================ peças
  const lugares = [];       // onde se anda: { nome, q, y, piso:[u0,u1,v0,v1], rampas, salas, gente, pontos }
  const mundo = (q, u, v) => [q.c[0] + q.n[1] * u + q.n[0] * v, q.c[1] - q.n[0] * u + q.n[1] * v];
  const para = (q, x, z) => { const a = x - q.c[0], b = z - q.c[1]; return [a * q.n[1] - b * q.n[0], a * q.n[0] + b * q.n[1]]; };
  const cx = (q, u0, u1, v0, v1, alto = 900) => { const p = mundo(q, (u0 + u1) / 2, (v0 + v1) / 2); return [p[0], p[1], Math.abs(u1 - u0) / 2, Math.abs(v1 - v0) / 2, Math.atan2(-q.n[0], q.n[1]), -5, alto]; };
  /** Obra com a luz já calculada na cor: os interiores não dependem do sol. */
  function claro(k, brilho = 1) {
    const o = obra(k), f0 = o.face;
    o.face = (p, f, cor, cel, uv) => { const l = Math.hypot(...f) || 1, y = f[1] / l, s = (y > .6 ? .96 : y < -.6 ? .7 : .8 + .1 * (f[0] * .7 + f[2] * .7) / l) * brilho; f0(p, f, cor.map(v => v * s), LISO, uv); };
    return o;
  }
  const telas = new Map();
  /** Painel desenhado (cardápio, mascote, piso): a tela é criada uma vez só e reaproveitada quando o ladrilho volta. */
  function painel(k, chave, w, h, desenha, repete = false) {
    if (!telas.has(chave)) {
      const c = document.createElement("canvas"); c.width = w; c.height = h; desenha(c.getContext("2d"), w, h);
      const t = k.textura(c); if (repete) { t.wrapS = t.wrapT = 1000; }
      telas.set(chave, new k.T.BasicMaterial({ map: t, transparent: /^masc/.test(chave), alphaTest: /^masc/.test(chave) ? .4 : 0 }));
    }
    return telas.get(chave);
  }
  function quadro(k, pts, n, mat, uv = [[0, 0], [1, 0], [1, 1], [0, 1]]) {
    const g = new k.T.BufferGeometry(), at = (q, a, d) => g.setAttribute(q, new k.T.BufferAttribute(new Float32Array(a), d));
    at("position", pts.flatMap(p => [p[0] - k.ox, p[1], p[2] - k.oz]), 3); at("normal", pts.flatMap(() => n), 3); at("uv", uv.flat(), 2);
    const [a, b, c] = pts, u = [0, 1, 2].map(i => b[i] - a[i]), w = [0, 1, 2].map(i => c[i] - a[i]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    g.setIndex(m[0] * n[0] + m[1] * n[1] + m[2] * n[2] > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]); g.computeBoundingSphere();
    const q = new k.T.Mesh(g, mat); q.matrixAutoUpdate = false; k.grupo.add(q); return q;
  }
  /** Quadro na parede, de frente para a rua (s = 1) ou de costas (s = -1). */
  let vidroMat = null; const vidro = k => vidroMat ??= new k.T.BasicMaterial({ color: 0xbfd8e2, transparent: true, opacity: .16, depthWrite: false });      // uma face por quadro: com side = 2 a imagem inteira ficava branca no jogo
  const envidraca = (k, pts, n) => { quadro(k, pts, n, vidro(k)); quadro(k, pts, n.map(v => -v), vidro(k)); };
  const naParede = (k, L, mat, u, v, h, w, a, s = 1) => quadro(k, [L.P(u - s * w / 2, v, h), L.P(u + s * w / 2, v, h), L.P(u + s * w / 2, v, h + a), L.P(u - s * w / 2, v, h + a)], [L.n[0] * s, 0, L.n[1] * s], mat);
  const doLado = (k, L, mat, l, u, v, h, w, a) => quadro(k, [L.P(u, v + l * w / 2, h), L.P(u, v - l * w / 2, h), L.P(u, v - l * w / 2, h + a), L.P(u, v + l * w / 2, h + a)], [L.t[0] * l, 0, L.t[1] * l], mat);

  /** Muitas placas numa malha só: cada linha é { txt, fundo, tinta, pts, n }, numa folha de 4 × 12 células. */
  function estampar(k, chave, linhas) {
    const NC = 4, NL = 12, mat = painel(k, "folha" + chave, 2048, 1536, (g, W, H) => linhas.forEach((q, i) => { const a = W / NC, b = H / NL, x = i % NC * a, y = (i / NC | 0) * b; g.save(); g.beginPath(); g.rect(x, y, a, b); g.clip(); g.fillStyle = q.fundo; g.fillRect(x, y, a, b); g.fillStyle = q.tinta; g.textAlign = "center"; g.textBaseline = "middle"; fonte(g, 84, q.peso ?? 700); const s = Math.min(1, a * .9 / g.measureText(q.txt).width); g.translate(x + a / 2, y + b * .54); g.scale(s, Math.min(1, s * 1.25)); g.fillText(q.txt, 0, 0); g.restore(); }));
    const P = [], N = [], U = [], I = []; linhas.forEach((q, i) => { const o = P.length / 3, x = i % NC / NC, y = 1 - (i / NC | 0) / NL, e = .002; q.pts.forEach(p => { P.push(p[0] - k.ox, p[1], p[2] - k.oz); N.push(...q.n); }); U.push(x + e, y - 1 / NL + e, x + 1 / NC - e, y - 1 / NL + e, x + 1 / NC - e, y - e, x + e, y - e); I.push(o, o + 1, o + 2, o, o + 2, o + 3); });
    const g = new k.T.BufferGeometry(), at = (q, a, d) => g.setAttribute(q, new k.T.BufferAttribute(new Float32Array(a), d)); at("position", P, 3); at("normal", N, 3); at("uv", U, 2); g.setIndex(I); g.computeBoundingSphere(); const m = new k.T.Mesh(g, mat); m.matrixAutoUpdate = false; k.grupo.add(m);
  }

  // ---------------------------------------------------------------- mascote
  function cachorro(g, x, y, e, letras) {
    const VM = "#d8141f", AM = "#ffe000", P = "#141414"; g.save(); g.translate(x, y); g.scale(e, e); g.lineWidth = 5; g.lineJoin = g.lineCap = "round"; g.strokeStyle = P;
    const forma = (cor, f) => { g.beginPath(); f(); g.closePath(); g.fillStyle = cor; g.fill(); g.stroke(); };
    forma(VM, () => { g.moveTo(-62, 95); g.quadraticCurveTo(-120, 175, -96, 200); g.lineTo(98, 200); g.quadraticCurveTo(118, 170, 62, 95); });                            // manto
    for (const s of [-1, 1]) forma("#fff", () => g.ellipse(s * 38, 196, 38, 15, 0, 0, 7));
    forma("#fff", () => { g.moveTo(-58, 20); g.quadraticCurveTo(-112, 60, -96, 118); g.quadraticCurveTo(-84, 130, -76, 112); g.quadraticCurveTo(-80, 70, -46, 52); });     // braço baixo
    forma("#fff", () => { g.moveTo(52, 30); g.quadraticCurveTo(100, 0, 92, -62); g.lineTo(98, -100); g.quadraticCurveTo(108, -112, 112, -98); g.lineTo(112, -62); g.quadraticCurveTo(126, 18, 62, 66); });
    forma(VM, () => { g.moveTo(-62, 14); g.quadraticCurveTo(0, 34, 62, 14); g.lineTo(58, 150); g.quadraticCurveTo(0, 172, -58, 150); });
    for (const u of [-46, -14, 18]) forma(AM, () => { g.moveTo(u, 182); g.lineTo(u + 15, 126); g.lineTo(u + 31, 182); });
    forma("#fff", () => { g.moveTo(-44, -70); g.quadraticCurveTo(0, -98, 44, -70); g.quadraticCurveTo(62, -20, 40, 6); g.quadraticCurveTo(0, 32, -40, 6); g.quadraticCurveTo(-62, -20, -44, -70); });
    for (const s of [-1, 1]) forma(VM, () => { g.moveTo(s * 40, -74); g.quadraticCurveTo(s * 92, -98, s * 100, -46); g.quadraticCurveTo(s * 104, 0, s * 78, -2); g.quadraticCurveTo(s * 66, -28, s * 46, -44); });
    for (const s of [-1, 1]) { forma("#fff", () => g.ellipse(s * 15, -46, 13, 18, 0, 0, 7)); g.beginPath(); g.ellipse(s * 13, -42, 5, 8, 0, 0, 7); g.fillStyle = P; g.fill(); }
    forma(VM, () => { g.moveTo(-22, -24); g.quadraticCurveTo(0, -36, 22, -24); g.quadraticCurveTo(10, -2, 0, -2); g.quadraticCurveTo(-10, -2, -22, -24); }); g.beginPath(); g.arc(0, -8, 24, .35, 2.8); g.stroke();
    forma(AM, () => { g.moveTo(-36, -78); g.lineTo(-46, -128); g.lineTo(-20, -102); g.lineTo(0, -138); g.lineTo(20, -102); g.lineTo(46, -128); g.lineTo(36, -78); }); for (const [a, b] of [[-46, -130], [0, -142], [46, -130]]) forma(AM, () => g.arc(a, b, 8, 0, 7));
    g.fillStyle = P; g.textAlign = "center"; g.textBaseline = "middle"; fonte(g, 72, 900); g.fillText(letras, 0, 82); g.restore();
  }
  const mascote = (k, letras) => painel(k, "masc" + letras, 512, 640, (g, w, h) => cachorro(g, w / 2 - 6, 290, 1.62, letras));
  function letreiroMarca(k, e) {
    return painel(k, "marca" + e.nome + e.sub, 2048, 384, (g, w, h) => {
      const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, "#d3131d"); f.addColorStop(1, "#a50d15"); g.fillStyle = f; g.fillRect(0, 0, w, h); g.fillStyle = "#ffe000"; g.fillRect(0, h - 26, w, 12); g.fillRect(0, 14, w, 8);
      cachorro(g, 200, 180, .82, e.letras); cachorro(g, w - 200, 180, .82, e.letras);
      g.textAlign = "center"; g.textBaseline = "middle"; g.font = `italic 700 230px "Brush Script MT","Segoe Script",Georgia,serif`; g.lineWidth = 22; g.lineJoin = "round"; g.strokeStyle = "#1a0606"; const s = Math.min(1, 1240 / g.measureText(e.nome).width); g.save(); g.translate(w / 2, h * .43); g.scale(s, 1); g.strokeText(e.nome, 0, 0); g.fillStyle = "#ffe000"; g.fillText(e.nome, 0, 0); g.restore();
      fonte(g, 62, 700); g.fillStyle = "#fff"; g.fillText(e.sub, w / 2, h * .84);
    });
  }
  function cardapio(k, e, i) {
    return painel(k, "menu" + e.letras + i, 512, 384, (g, w, h) => {
      g.fillStyle = "#1b1310"; g.fillRect(0, 0, w, h); g.fillStyle = "#c8121b"; g.fillRect(0, 0, w, 62); g.fillStyle = "#ffe000"; g.textAlign = "center"; g.textBaseline = "middle"; fonte(g, 46); g.fillText(e.menus[i][0], w / 2, 34);
      e.menus[i].slice(1).forEach(([a, p], j) => { const y = 100 + j * 46; g.fillStyle = "#fff4dc"; g.textAlign = "left"; fonte(g, 36, 700); g.fillText(a, 22, y); g.textAlign = "right"; g.fillStyle = "#ffcf3a"; g.fillText(p, w - 22, y); g.fillStyle = "rgba(255,255,255,.14)"; g.fillRect(22, y + 21, w - 44, 2); });
    });
  }
  const pisoXadrez = (k, a, b, ch) => painel(k, "piso" + ch, 256, 256, (g, w) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * 64, j * 64, 64, 64); g.fillStyle = `rgba(0,0,0,${sorte(i, j) * .06})`; g.fillRect(i * 64, j * 64, 64, 64); g.strokeStyle = "rgba(60,40,30,.35)"; g.strokeRect(i * 64 + .5, j * 64 + .5, 63, 63); } }, true);
  const piso = (k, L, mat, u0, u1, v0, v1, h, passo = 2) => quadro(k, [L.P(u0, v0, h), L.P(u1, v0, h), L.P(u1, v1, h), L.P(u0, v1, h)], [0, 1, 0], mat, [[u0 / passo, v0 / passo], [u1 / passo, v0 / passo], [u1 / passo, v1 / passo], [u0 / passo, v1 / passo]]);

  // ================================================================ lancherias
  /** Lancheria de dois tipos: "casa" (telhado de quatro águas, varanda) e "predio" (andares em cima). A sala é aberta: entra-se andando. */
  function lancheria(q, e) {
    const w = q.w, F = q.d / 2, S = e.sala, H = 3.6, pu = e.porta, dw = 1.5, V = e.varanda ?? 0, VM = lin(0xb9121b), VE = lin(0x7f0d13), AM = lin(0xf6c800), CR = lin(0xf1e6cf), MD = lin(0x6f4526), PT = lin(0x201c1b), IN = lin(0xbfc4c6), FR = F - V;
    const r = { nome: e.titulo, q, y: 0, piso: [-w / 2 + .15, w / 2 - .15, F - S, F], rampas: [], gente: [], pontos: [], sala: [-w / 2, w / 2, F - S, FR, H], tom: e.tom };
    // quem está lá dentro: atendentes, gente nas mesas
    const mesas = [], cab = [];
    for (let v = FR - 2.1; v > F - S + 4.2; v -= 2.5) { mesas.push([-w / 2 + 1.75, v, 0]); mesas.push([w / 2 - 1.75, v, 0]); }
    for (let u = -w / 2 + 5.4; u < w / 2 - 5; u += 3.3) if (Math.abs(u - pu) > 1.7) for (let v = FR - 2.4; v > F - S + 4.4; v -= 2.9) mesas.push([u, v, 1]);
    if (e.kids) for (let i = mesas.length; i--;) if (mesas[i][0] > w / 2 - 6.6 && mesas[i][1] > FR - 6.4) mesas.splice(i, 1);
    if (V > 1.5) for (let u = -w / 2 + 2; u < w / 2 - 1.5; u += 3.1) if (Math.abs(u - pu) > 2.1) cab.push([u, F - V / 2 + .15]);
    mesas.forEach(([u, v, t], i) => { if (sorte(i, w) < .62) r.gente.push([u - (t ? .82 : .95), v, 1, 0, "sit"]); if (sorte(i, w + 3) < .5) r.gente.push([u + (t ? .82 : .95), v, -1, 0, "sit"]); });
    cab.forEach(([u, v], i) => { if (sorte(i, 9) < .7) r.gente.push([u - .82, v, 1, 0, "sit"]); if (sorte(i, 5) < .6) r.gente.push([u + .82, v, -1, 0, "sit"]); });
    const bl = Math.min(w * .62, 13), bu = e.balcao ?? 0, bv = F - S + 2.5; for (const s of [-.3, .05, .34]) r.gente.push([bu + s * bl, bv - 1.05, 0, 1, "idle", lin ? e.camisa : 0]);
    r.gente.push([bu + bl * .1, bv + 1.2, 0, -1, "idle"]);
    r.pontos = e.pedidos.map(([t, p, vida], i) => ({ u: bu + (i - (e.pedidos.length - 1) / 2) * 2.3, v: bv + 1.05, t, p, vida }));
    const erguer = k => {
      const topoChao = Math.max(...[-1, -.5, 0, .5, 1].flatMap(a => [0, .5, 1].map(b => { const p = mundo(q, a * w / 2, F - b * S); return k.solo(p[0], p[1]); }))) + .06, o = obra(k), L = local(o, q.c[0], q.c[1], q.n, topoChao), y0 = -4.2, i = claro(k, e.brilho), Li = local(i, q.c[0], q.c[1], q.n, topoChao);
      r.y = topoChao; L.o = o;
      // ---- embasamento e volume do fundo
      L.bloco(0, 0, y0, w + .1, -y0 - .02, q.d, e.base ?? C.pedra, PEDRA, 3);
      const HB = e.alto, fundo = q.d - S; if (fundo > .6) L.bloco(0, -F + fundo / 2, 0, w, HB, fundo, e.parede, REBOCO, 3);
      for (const s of [-1, 1]) { L.lado(s, s * w / 2, F - S, FR, 0, HB, e.parede, REBOCO); if (HB > 5) for (let v = F - S + 2; v < FR - 1; v += 3.6) for (let h = H + 1.4; h < HB - 1.5; h += 3.1) vao(L, { l: s, u: s * w / 2, v, h0: h, w: 1.5, h: 1.3 }); }
      // ---- laje sobre a sala e o que vai em cima
      L.bloco(0, (F - S + FR) / 2, H + .02, w, .3, S - V, CR);
      if (e.tipo === "casa") {
        const hb = 4.3; for (const s of [-1, 1]) L.bloco(s * (w / 2 - .9), -.4, H, 1.8, 1.3, q.d - .4, lin(0xd9d4c6));
        L.bloco(0, FR - .1, H, w + .3, 1.1, .5, VM); L.bloco(0, FR - .1, H + 1.1, w + .5, .14, .7, AM);
        aguas4(L, -w / 2 + 1.8, w / 2 - 1.8, -F + .8, FR - .4, hb + .1, 5.4, lin(0xa8714f), TELHA, .35);
        // lucarnas da vista aérea: duas faixas claras em cada água da frente
        for (const s of [-1, 1]) { const a = L.P(s * 3.1, FR - 2.4, hb + 1.3), b = L.P(s * 1.3, .9 + (FR - F) / 2, hb + 4.7); o.viga(a, b, .9, lin(0xc79a75), .3); }
        // torre do letreiro na esquina
        L.bloco(pu, FR + .1, H, 7.4, 2.7, .7, VM); naParede(k, L, letreiroMarca(k, e), pu, FR + .47, H + .25, 7.1, 1.75 * .76 + .9); L.bloco(pu, FR + .1, H + 2.7, 7.7, .16, .95, AM);
        naParede(k, L, mascote(k, e.letras), pu, FR + .5, H + 2.75, 2.5, 3.1); L.bloco(pu, FR + .1, H + 2.7, 1.1, 2.6, .5, VE);
      } else {
        const nj = Math.max(3, Math.round(w / 3.1));
        L.bloco(0, F - S / 2, H + .3, w, HB - H - .3, S, e.parede, REBOCO, 3); L.bloco(0, F - .02, HB, w + .3, .7, .4, e.friso); L.bloco(0, F - q.d / 2, HB, w, .3, q.d - .3, C.cinza, LISO);
        for (let h = H + 2.6; h < HB - 1.6; h += 3.1) for (let j = 0; j < nj; j++) { const u = -w / 2 + w * (j + .5) / nj; vao(L, { u, v: F, h0: h, w: 1.9, h: 1.5, cor: e.friso, cel: LISO, off: .04 }); vao(L, { u, v: F, h0: h + .1, w: 1.7, h: 1.3, off: .08 }); if (sorte(j, h) < .5) L.bloco(u + .7, F + .22, h - .62, .8, .5, .4, lin(0xe7e5de)); }
        // testeira de chapa vermelha com o letreiro
        L.bloco(0, F + .22, H - .35, w + .1, 2.35, .5, VM); L.bloco(0, F + .24, H - .43, w + .16, .1, .56, AM); L.bloco(0, F + .24, H + 2, w + .16, .1, .56, AM);
        const lw = Math.min(w - .8, 11.5); naParede(k, L, letreiroMarca(k, e), 0, F + .49, H - .2, lw, lw * .1875);
        if (HB > 9) { L.bloco(-w / 2 + 1.5, F + .16, H + 2.6, 2.6, 3.3, .2, C.branco); naParede(k, L, mascote(k, e.letras), -w / 2 + 1.5, F + .29, H + 2.65, 2.5, 3.15); }
        // toldo e placa em bandeira, lida por quem vem pela calçada
        for (const s of [-1, 1]) doLado(k, L, mascote(k, e.letras), s, w / 2 - .5 + s * .1, F + 1.35, H + .1, 1.35, 1.7); L.bloco(w / 2 - .5, F + 1.35, H + .05, .14, 1.8, 1.45, AM); L.bloco(w / 2 - .5, F + .6, H + 1.6, .08, .08, .9, PT);
      }
      // ---- frente: pilares, vidro e porta aberta
      for (const s of [-1, 1]) { L.bloco(s * (w / 2 - .17), FR - .15, 0, .34, H, .3, VE); L.bloco(pu + s * (dw + .08), FR - .12, 0, .16, H, .2, PT); }
      for (let u = -w / 2 + .34; u < w / 2 - .4;) { const p = Math.min(u + 2.4, w / 2 - .34); if (p > pu - dw - .1 && u < pu + dw + .1) { if (u < pu - dw - .3) { L.placa(u, pu - dw - .16, FR - .1, 0, .5, VE, LISO); } u = Math.max(p, pu + dw + .16); if (u > p) { L.bloco(u, FR - .1, 0, .07, H, .1, PT); } continue; } L.bloco((u + p) / 2, FR - .12, 0, p - u, .5, .16, VE); L.bloco(p, FR - .1, .5, .07, H - .5, .1, PT); u = p; }
      L.bloco(0, FR - .1, 2.85, w - .5, .1, .12, PT); L.bloco(pu, FR - .1, H - .75, 2 * dw, .75, .14, VM); dizer(k, L, e.porta0, pu, FR, H - .38, 2.7, .5, "#b9121b", "#ffe000");
      for (const [a, b] of [[-w / 2 + .3, pu - dw - .1], [pu + dw + .1, w / 2 - .3]]) if (b - a > .5) envidraca(k, [L.P(a, FR - .1, .5), L.P(b, FR - .1, .5), L.P(b, FR - .1, H), L.P(a, FR - .1, H)], [L.n[0], 0, L.n[1]]);
      // ---- varanda elevada com mesas
      if (V > 1.5) {
        piso(k, L, pisoXadrez(k, "#8d5a35", "#7d4d2c", "deck"), -w / 2, w / 2, FR - .2, F, .01, 1.6); L.bloco(0, F - .06, -.5, w, .5, .12, MD);
        for (let u = -w / 2 + .1; u <= w / 2; u += (w - .2) / 6) { if (Math.abs(u - pu) < 1.6) continue; L.bloco(u, F - .1, 0, .13, H - .1, .13, PT); }
        for (const [a, b] of [[-w / 2, pu - 1.5], [pu + 1.5, w / 2]]) if (b - a > .4) for (const h of [.35, .65, .95]) L.bloco((a + b) / 2, F - .1, h, b - a, .05, .06, PT);
        L.o.face([L.P(-w / 2 - .1, F + .3, H - .25), L.P(w / 2 + .1, F + .3, H - .25), L.P(w / 2 + .1, FR, H + .35), L.P(-w / 2 - .1, FR, H + .35)], [L.n[0], 3, L.n[1]], VM, METAL, [[0, 0], [w / 2, 0], [w / 2, 1], [0, 1]]);
        L.o.face([L.P(-w / 2 - .1, F + .3, H - .3), L.P(w / 2 + .1, F + .3, H - .3), L.P(w / 2 + .1, FR, H + .3), L.P(-w / 2 - .1, FR, H + .3)], [0, -1, 0], CR, LISO);
        for (const [u, v] of cab) mesa(L, u, v, 1);
      }
      // ---- degraus até a calçada
      for (const s of r.rampas) { const n = Math.max(1, Math.round(s.dif / .17)); for (let j = 0; j < n; j++) L.bloco(s.u, F + .3 * (j + .5), -s.dif / n * (j + 1) - 1.6 + .02, 2 * s.w, 1.6, .32, C.pedra, PEDRA, 3); }
      // ================ sala
      const zf = F - S + .12, mv = (zf + FR) / 2, prof = FR - zf;
      piso(k, L, e.xadrez(k), -w / 2 + .1, w / 2 - .1, zf - .1, FR, .02, 2.4);
      quadro(k, [Li.P(-w / 2, zf, H), Li.P(w / 2, zf, H), Li.P(w / 2, FR - .1, H), Li.P(-w / 2, FR - .1, H)], [0, -1, 0], painel(k, "teto" + e.letras, 256, 256, (g, a) => { g.fillStyle = e.teto; g.fillRect(0, 0, a, a); g.fillStyle = "#fffbe9"; g.shadowColor = "#fff2c0"; g.shadowBlur = 30; g.fillRect(100, 20, 56, 216); }, true), [[0, 0], [w / 3, 0], [w / 3, prof / 3], [0, prof / 3]]);
      Li.placa(-w / 2, w / 2, zf, 0, H, e.dentro, LISO); Li.placa(-w / 2, w / 2, zf + .02, 0, 1.05, VM, LISO);
      for (const s of [-1, 1]) { Li.lado(-s, s * (w / 2 - .12), zf, FR - .2, 0, H, e.dentro, LISO); Li.lado(-s, s * (w / 2 - .14), zf, FR - .2, 0, 1.05, VM, LISO); Li.bloco(s * (w / 2 - .16), mv, 1.05, .08, .08, prof, AM); }
      // cozinha atrás do balcão
      Li.bloco(bu, zf + .45, 0, bl, .92, .8, IN); Li.bloco(bu - bl * .22, zf + .45, .92, 2, .1, .7, PT); Li.bloco(bu - bl * .22, zf + .5, 2.05, 2.4, .5, 1, IN); for (let j = 0; j < 5; j++) Li.bloco(bu - bl * .22 - .7 + j * .35, zf + .45, 1.02, .22, .06, .22, lin([0x6b3a1e, 0xd9a35a][j % 2]));
      for (const s of [0, 1]) { Li.bloco(bu + bl * .5 + .9 + s * 1, zf + .45, 0, .92, 2.05, .75, lin([0xc8121b, 0x1c1c1f][s])); Li.placa(bu + bl * .5 + .52 + s, bu + bl * .5 + 1.28 + s, zf + .84, .25, 1.75, lin(0xdff0f5), LISO); for (let h = 0; h < 4; h++) for (let j = 0; j < 5; j++) Li.bloco(bu + bl * .5 + .6 + s + j * .15, zf + .87, .3 + h * .37, .08, .26, .03, lin([0xc8121b, 0x2f8f3f, 0xe8a51c, 0x5b2a12, 0x2a62b5][(h + j + s) % 5])); }
      e.menus.forEach((m, j) => naParede(k, Li, cardapio(k, e, j), bu + (j - (e.menus.length - 1) / 2) * 2.35, zf + .06, 2.1, 2.2, 1.4));
      // balcão
      Li.bloco(bu, bv, 0, bl, 1, .7, VM); Li.bloco(bu, bv + .02, 1, bl + .1, .07, .86, e.tampo); Li.bloco(bu, bv + .37, .12, bl, .1, .03, AM); naParede(k, Li, letreiroMarca(k, e), bu, bv + .38, .3, 3.2, .6); Li.bloco(bu + bl * .3, bv, 1.07, .45, .36, .3, PT); Li.bloco(bu - bl * .1, bv, 1.07, .7, .3, .4, lin(0xdfeef2));
      if (e.chopp) { for (const j of [-1, 0, 1]) { Li.gomo(bu + bl * .12 + j * .28, bv, .05, 1.07, .05, 1.62, AM, LISO, 8); Li.bloco(bu + bl * .12 + j * .28, bv, 1.62, .07, .2, .07, PT); } Li.bloco(bu + bl * .12, bv, 1.48, .8, .1, .12, AM); for (const s of [-1, 1]) { const u = s * (w / 2 - 1), v = F - S + 5.2; Li.gomo(u, v, .33, 0, .42, .5, MD, LISO, 12); Li.gomo(u, v, .42, .5, .33, 1, MD, LISO, 12); for (const h of [.18, .8]) Li.gomo(u, v, .4, h, .4, h + .06, PT, LISO, 12); } }
      for (const [u, v, t] of mesas) t ? mesa(Li, u, v, 0) : booth(Li, u, v);
      // televisões, quadros e o mascote na parede
      for (const s of [-1, 1]) { const u = s * (w / 2 - .2); Li.bloco(u, mv, 2.15, .1, .85, 1.45, PT); doLado(k, Li, painel(k, "tv", 256, 144, (g, a, b) => { g.fillStyle = "#1d6b2c"; g.fillRect(0, 0, a, b); g.strokeStyle = "#e9f5ea"; g.lineWidth = 3; g.strokeRect(8, 8, a - 16, b - 16); g.beginPath(); g.moveTo(a / 2, 8); g.lineTo(a / 2, b - 8); g.stroke(); g.beginPath(); g.arc(a / 2, b / 2, 24, 0, 7); g.stroke(); for (let j = 0; j < 16; j++) { g.fillStyle = j % 2 ? "#d3131d" : "#2456b8"; g.fillRect(20 + sorte(j, 1) * 210, 16 + sorte(j, 2) * 105, 6, 10); } g.fillStyle = "#10151c"; g.fillRect(12, 12, 92, 22); g.fillStyle = "#fff"; fonte(g, 18); g.fillText("AIM 2 x 2 NOVO", 16, 29); }), -s, u - s * .06, mv, 2.2, 1.35, .75); doLado(k, Li, mascote(k, e.letras), -s, s * (w / 2 - .17), F - S + 3.9, 1.25, 1.5, 1.85); }
      if (e.kids) { // cantinho das crianças: piscina de bolinhas, escorregador e cerca colorida
        const u0 = w / 2 - 6, u1 = w / 2 - .5, v0 = FR - 5.8, v1 = FR - .8, CO = [0xe23b3b, 0x2f7fd1, 0xf5c518, 0x37a34a, 0xe07a1f]; piso(k, L, pisoXadrez(k, "#58b0d8", "#f3d34a", "kids"), u0, u1, v0, v1, .04, 4);
        for (let j = 0; j <= 12; j++) { Li.bloco(u0, v0 + (v1 - v0) * j / 12, 0, .08, .9, .1, lin(CO[j % 5])); if (j < 9) Li.bloco(u0 + (u1 - u0) * j / 12, v0, 0, .1, .9, .08, lin(CO[(j + 2) % 5])); }
        Li.bloco(u1 - 1.2, v1 - 1.2, .04, 2.3, .55, 2.3, lin(0x2f7fd1)); for (let j = 0; j < 90; j++) { const a = u1 - 2.2 + sorte(j, 1) * 2, b = v1 - 2.2 + sorte(j, 2) * 2; Li.bloco(a, b, .52 + sorte(j, 3) * .08, .14, .13, .14, lin(CO[j % 5])); }
        const T = lin(0xe23b3b), A = (a, b, h) => Li.P(a, b, h); Li.bloco(u1 - .7, v0 + 1, 0, 1, 1.5, 1, lin(0x37a34a)); i.face([A(u1 - 1.2, v0 + .6, 1.5), A(u1 - 1.2, v0 + 1.4, 1.5), A(u1 - 3.6, v0 + 1.4, .1), A(u1 - 3.6, v0 + .6, .1)], [0, 1, 0], T, LISO); for (const s of [.6, 1.4]) i.viga(A(u1 - 1.2, v0 + s, 1.6), A(u1 - 3.6, v0 + s, .22), .08, lin(0xf5c518), .25); dizer(k, Li, "ÁREA KIDS", (u0 + u1) / 2, v0 + .1, 3, 2.6, .5, "#2f7fd1", "#ffffff");
      }
      if (e.varal) for (let v = zf + 4; v < FR - .5; v += 2.6) for (let j = 0; j < 22; j++) { const t = j / 21, u = -w / 2 + .4 + (w - .8) * t; Li.bloco(u, v, H - .35 - Math.sin(t * Math.PI) * .35, .09, .11, .09, lin(0xfff0b0)); }
      // mascote de fibra na calçada
      const mu = pu + (e.estatua ?? 2.9), mv2 = F + (e.tipo === "casa" ? .9 : .55), base = -((r.rampas[0]?.dif) ?? 0); estatua(L, mu, mv2, base, e.letras, k);
      o.malha(k.material); i.malha(painelCores(k), false);
      registrar(r);
    };
    const mesa = (L, u, v, fora) => { const c = fora ? MD : lin(0xe9dcc0), a = fora ? PT : VM; L.bloco(u, v, .7, .95, .05, .85, c); L.bloco(u, v, 0, .1, .7, .1, PT); L.bloco(u, v, 0, .5, .04, .5, PT); L.gomo(u + .2, v + .1, .035, .75, .03, .95, VM, LISO, 6); L.gomo(u + .3, v + .1, .035, .75, .03, .95, AM, LISO, 6); for (const s of [-1, 1]) { L.bloco(u + s * .82, v, .42, .42, .06, .42, a); L.bloco(u + s * 1.01, v, .48, .05, .5, .42, a); for (const [g, h] of [[-.17, -.17], [.17, -.17], [-.17, .17], [.17, .17]]) L.bloco(u + s * .82 + g, v + h, 0, .04, .42, .04, PT); } };
    const booth = (L, u, v) => { L.bloco(u, v, .7, 1, .05, 1.35, lin(0xe9dcc0)); L.bloco(u, v, 0, .12, .7, .12, PT); for (const s of [-1, 1]) { L.bloco(u + s * .95, v, 0, .55, .45, 1.5, VM); L.bloco(u + s * 1.23, v, 0, .14, 1.12, 1.5, VM); L.bloco(u + s * 1.23, v, 1.12, .18, .06, 1.54, AM); } L.gomo(u, v - .45, .035, .75, .03, .95, VM, LISO, 6); L.gomo(u + .1, v - .45, .035, .75, .03, .95, AM, LISO, 6); L.bloco(u - .15, v + .2, .75, .3, .03, .22, lin(0xf4efe4)); L.gomo(u - .15, v + .2, .1, .78, .08, .88, lin(0xc98a45), LISO, 8); };
    // colisões: paredes, vidro da frente, balcão, mesas
    const cs = [cx(q, -w / 2, w / 2, -F, F - S + .1), cx(q, -w / 2 - .05, -w / 2 + .15, F - S, FR), cx(q, w / 2 - .15, w / 2 + .05, F - S, FR), cx(q, -w / 2, pu - dw, FR - .2, FR), cx(q, pu + dw, w / 2, FR - .2, FR), cx(q, bu - bl / 2, bu + bl / 2, bv - .36, bv + .42, e.yMesa), cx(q, bu + bl / 2 + .4, bu + bl / 2 + 2.4, F - S, F - S + 1), ...mesas.map(([u, v, t]) => cx(q, u - (t ? .5 : 1.25), u + (t ? .5 : 1.25), v - .5, v + .5, e.yMesa)), ...cab.map(([u, v]) => cx(q, u - .5, u + .5, v - .45, v + .45, e.yMesa))];
    if (V > 1.5) for (const [a, b] of [[-w / 2, pu - 1.5], [pu + 1.5, w / 2]]) if (b - a > .4) cs.push(cx(q, a, b, F - .14, F - .04, e.yMesa + .3));
    if (e.kids) cs.push(cx(q, w / 2 - 2.6, w / 2 - .5, FR - 2.9, FR - .8, e.yMesa), cx(q, w / 2 - 2, w / 2 - .5, FR - 5.8, FR - 4.2, e.yMesa));
    r.rampas.push({ u: pu, v: F, w: e.escada ?? 1.7, dif: e.dif });
    novo(e.titulo, q, erguer, 0, cs); lugares.push(r);
    M.limpos.push([q.c[0], q.c[1], Math.max(w, q.d) * .62], [...mundo(q, pu, F + 5), 6]);
    return r;
  }
  let coresMat = null; const painelCores = k => coresMat ??= new k.T.BasicMaterial({ vertexColors: true });
  /** O cachorro coroado em pé na calçada, de fibra de vidro. */
  function estatua(L, u, v, h, letras, k) {
    const B = lin(0xf6f4ee), V = lin(0xc8121b), A = lin(0xf6c800), P = lin(0x181818), G = (du, dv, r0, a, r1, b, c, n = 12) => L.gomo(u + du, v + dv, r0, h + a, r1, h + b, c, LISO, n);
    G(0, 0, .5, -.6, .48, .16, lin(0x5b5148)); for (const s of [-1, 1]) { G(s * .16, .1, .15, .16, .11, .3, B); G(s * .14, 0, .1, .28, .1, .7, B); }
    G(0, -.02, .36, .5, .27, .75, V); G(0, 0, .27, .75, .3, 1.05, V); G(0, 0, .3, 1.05, .2, 1.32, V); G(0, 0, .13, 1.3, .13, 1.42, B); G(0, .02, .2, 1.4, .29, 1.56, B); G(0, .02, .29, 1.56, .25, 1.82, B); G(0, .02, .25, 1.82, .12, 1.94, B); G(0, .26, .1, 1.52, .13, 1.62, B, 8); G(0, .33, .06, 1.6, .03, 1.68, V, 8);
    for (const s of [-1, 1]) { L.bloco(u + s * .32, v, h + 1.48, .1, .38, .2, V); L.bloco(u + s * .27, v, h + 1.8, .16, .09, .18, V); L.bloco(u + s * .09, v + .265, h + 1.7, .07, .1, .02, P); }
    G(0, .02, .17, 1.9, .21, 2.06, A, 10); for (let i = 0; i < 5; i++) { const g = i * 1.2566; G(Math.cos(g) * .19, .02 + Math.sin(g) * .19, .05, 2.04, .012, 2.2, A, 5); }
    L.o.viga(L.P(u - .24, v, h + 1.24), L.P(u - .42, v + .06, h + .86), .11, B); L.o.viga(L.P(u + .22, v, h + 1.24), L.P(u + .46, v + .04, h + 1.5), .11, B); L.o.viga(L.P(u + .46, v + .04, h + 1.5), L.P(u + .44, v + .08, h + 1.95), .09, B);
    dizer(k, L, letras, u, v + .27, h + 1.02, .34, .24, "#c8121b", "#141414");
  }

  const contorno = p => { const f = [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2], w = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]); return { f, w }; };
  const deFrente = (a, b, d, troca) => { const { f, w } = contorno([a, b]), m = [(b[0] - a[0]) / w, (b[1] - a[1]) / w], n = [-m[1], m[0]]; return { c: [f[0] - n[0] * d / 2, f[1] - n[1] * d / 2], n, w, d, troca }; };
  const KK = { nome: "King's Kão", letras: "KK", sub: "LANCHES · DESDE OS ANOS 70", porta0: "KING'S KÃO", dentro: lin(0xf3e8cf), parede: lin(0xeadfc8), friso: lin(0xb9a98a), teto: "#efe7d6", brilho: 1, tampo: lin(0xd9d4c8), camisa: 0xc8121b, xadrez: k => pisoXadrez(k, "#d9d2c2", "#a8262a", "kk"),
    menus: [["CACHORRO-QUENTE", ["King's Kão", "18"], ["Duplo", "24"], ["Coração", "26"], ["Calabresa", "24"], ["Vegetariano", "20"]], ["XIS", ["Xis salada", "28"], ["Xis coração", "36"], ["Xis bacon", "34"], ["Xis tudo", "42"], ["Xis galinha", "31"]], ["PORÇÕES", ["Batata frita", "26"], ["Tábua mista", "68"], ["Polenta", "22"], ["Sopa de capeletti", "29"], ["Refri 600", "9"]]],
    pedidos: [["King's Kão completo", 18, 35], ["Xis coração", 36, 70], ["Sopa de capeletti", 29, 55]] };
  // Av. Dr. Maurício Cardoso, 680
  lancheria(deFrente([1884, -816], [1864.2, -799.8], 21, [[1880.5, -791.9]]), { ...KK, tipo: "casa", titulo: "King's Kão · Maurício Cardoso", sala: 14.5, alto: 4.4, porta: -7.6, balcao: -1.5, kids: true, dif: .5, yMesa: 87.7, base: lin(0x8a7a66) });
  // Av. Pedro Adams Filho, 5050
  lancheria(deFrente([488, 264], [485.2, 248], 27, [[473.1, 257.9]]), { ...KK, tipo: "predio", titulo: "King's Kão · Pedro Adams", sala: 14.5, alto: 12.3, porta: 0, balcao: -1.2, dif: .2, yMesa: 29.1 });
  // Av. Pedro Adams Filho, 4467
  lancheria(deFrente([525, 787], [519.2, 811.6], 14, [[529.8, 798.7]]), { nome: "Kachurrasco", letras: "KA", sub: "BAR & CHOPERIA · CACHORRO-QUENTE NA BRASA", porta0: "KACHURRASCO", tipo: "predio", titulo: "Kachurrasco", dentro: lin(0x5d4030), parede: lin(0x3a3432), friso: lin(0x171514), teto: "#2b2522", brilho: .92, tampo: lin(0x2a211c), camisa: 0x1a1a1a, xadrez: k => pisoXadrez(k, "#8a8178", "#736b63", "ka"),
    sala: 13.2, varanda: 3.2, alto: 9.6, porta: 1.4, chopp: true, varal: true, dif: .8, yMesa: 26.3, estatua: 2.6,
    menus: [["KACHURRASCO", ["Ka na brasa", "22"], ["Ka duplo", "29"], ["Ka coração", "31"], ["Ka picanha", "36"], ["Ka frango", "27"]], ["DA CHURRASQUEIRA", ["Espetinho", "14"], ["Salsichão", "16"], ["Pão com alho", "12"], ["Costela", "54"], ["Queijo", "15"]], ["CHOPE", ["Pilsen 300", "11"], ["Pilsen 500", "16"], ["IPA 500", "22"], ["Weizen 500", "21"], ["Caneco 1 L", "30"]], ["TÁBUAS", ["Mista", "72"], ["Fritas", "34"], ["Alemã", "79"], ["Polenta", "24"], ["Coração", "48"]]],
    pedidos: [["Kachurrasco na brasa", 22, 45], ["Tábua alemã", 79, 100], ["Espetinho", 14, 20]] });

  // ================================================================ ônibus
  /** Ônibus urbano parado: carroceria, vidros, letreiro do destino, rodas e para-choque. dir = 1 aponta para +u. */
  function onibus(k, L, u, v, dir, cor, faixa, linha, empresa, h0 = 0) {
    const l = 11.6, w = 2.5, P = lin(0x15181b), V = lin(0x27343d), c = lin(cor), f = lin(faixa), b = (a, x, h, lw, hh, d, co, cel) => L.bloco(u + dir * a, v + x, h0 + h, lw, hh, d, co, cel);
    b(0, 0, .42, l, 1.02, w, c); b(0, 0, .3, l - .3, .16, w - .1, P); b(0, 0, 1.44, l - .02, 1.12, w - .04, P); b(0, 0, 2.52, l, .5, w, c); b(-.4, 0, 3.02, l - 1.8, .1, w - .5, lin(0xe5e5e0)); b(-2.4, 0, 3.1, 2.4, .22, 1.6, lin(0xdadad4)); b(0, 0, .72, l + .02, .24, w + .02, f);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = -l / 2 + .95 + i * 1.62; if (i < 6) L.o.face([[a - .72, 1.5], [a + .72, 1.5], [a + .72, 2.46], [a - .72, 2.46]].map(([p, h]) => L.P(u + dir * p, v + s * (w / 2 + .005), h0 + h)), [L.n[0] * s, 0, L.n[1] * s], lin(0x3f525e), LISO); }
    // frente
    const t = [L.t[0] * dir, L.t[1] * dir], X1 = l / 2 + .012; L.o.face([[-1.14, 1.12], [1.14, 1.12], [1.14, 2.5], [-1.14, 2.5]].map(([p, h]) => L.P(u + dir * X1, v + p, h0 + h)), [t[0], 0, t[1]], lin(0x4a5f6b), LISO);
    { const m = L.P(u + dir * (l / 2 + .02), v, h0 + 2.77); M.pecas.placa(k, linha, m[0], m[1], m[2], t, 2.1, .36, "#14110c", "#ffb92e"); } for (const s of [-1, 1]) { b(l / 2, s * .92, .62, .05, .2, .42, lin(0xf7f4e4)); b(-l / 2, s * 1.02, .8, .05, .5, .2, lin(0xb3171d)); b(l / 2 + .2, s * 1.36, 1.7, .1, .5, .16, P); }
    for (const s of [-1, 1]) naParede(k, L, painel(k, "masc-" + empresa, 512, 112, (g, a, h) => { g.clearRect(0, 0, a, h); g.fillStyle = "#23272b"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `italic 800 92px "Barlow Condensed","Arial Narrow",Arial,sans-serif`; g.fillText(empresa, a / 2, h / 2 + 4); }), u - dir * 1.4, v + s * (w / 2 + .02), h0 + 1, 2, .42, s);
    for (const s of [-1, 1]) for (const a of [-3.3, 3.6]) roda(L, u + dir * a, v + s * (w / 2 - .12), h0, .5, .28);
    // porta aberta do lado da plataforma
    for (const a of [4.7, -.2]) { L.o.face([[-.5, .35], [.5, .35], [.5, 2.45], [-.5, 2.45]].map(([p, h]) => L.P(u + dir * a + p, v - (w / 2 + .012), h0 + h)), [-L.n[0], 0, -L.n[1]], lin(0x3a3128), LISO); b(a, -(w / 2 - .1), .34, 1, .06, .4, lin(0xf0c419)); }
  }
  function roda(L, u, v, h, r, e) {
    const P = lin(0x17181a), A = lin(0xb9bdc0), N = 14; for (let i = 0; i < N; i++) { const g = i / N * 6.2832, f = (i + 1) / N * 6.2832, q = (a, s, R = r) => L.P(u + Math.cos(a) * R, v + s * e / 2, h + r + Math.sin(a) * R), m = (g + f) / 2; L.o.face([q(g, -1), q(f, -1), q(f, 1), q(g, 1)], [L.t[0] * Math.cos(m), Math.sin(m), L.t[1] * Math.cos(m)], P, LISO); for (const s of [-1, 1]) { L.o.face([L.P(u, v + s * e / 2, h + r), q(g, s), q(f, s)], [L.n[0] * s, 0, L.n[1] * s], P, LISO, [[0, 0], [1, 0], [1, 1]]); L.o.face([L.P(u, v + s * (e / 2 + .012), h + r), q(g, s, r * .52), q(f, s, r * .52)].map((p, j) => j ? [p[0] + L.n[0] * s * .012, p[1], p[2] + L.n[1] * s * .012] : p), [L.n[0] * s, 0, L.n[1] * s], A, LISO, [[0, 0], [1, 0], [1, 1]]); } }
  }

  // ================================================================ Paradão (Terminal João Correia da Silveira)
  {
    const q = { c: [379.3, -131.7], n: [-.982, .191], w: 47, d: 5.6 }, W = q.w / 2, F = q.d / 2;
    const r = { nome: "Paradão da Primeiro de Março", q, y: 0, piso: [-W, W, -F, F], rampas: [], gente: [], pontos: [], solto: true, tol: .5 };
    for (let i = 0; i < 9; i++) r.gente.push([-W + 3 + i * 5.1 + sorte(i, 2) * 1.6, sorte(i, 4) < .5 ? -1.9 : 1.2 + sorte(i, 6), 0, sorte(i, 4) < .5 ? 1 : 1, sorte(i, 4) < .5 ? "sit" : "idle"]);
    const D0 = [["Hamburgo Velho", 2178, -1313], ["Feevale", 1410, -2177], ["Fenac", -409, 1690]]; D0.forEach((t, i) => r.pontos.push({ u: -13 + i * 13, v: F - .5, bus: t, p: 5.5 }));
    const erguer = k => {
      const o = obra(k), hs = []; for (let a = -4; a <= 4; a++) for (const b of [-1, 1]) { const p = mundo(q, a * W / 4, b * F); hs.push(k.solo(p[0], p[1])); } const y = Math.max(...hs) + .06, L = local(o, q.c[0], q.c[1], q.n, y), P = lin(0x9b9a94), T = lin(0x1d2023), AZ = lin(0x26337d), TE = lin(0x8f959a), HV = 3.5, HC = 4.7;
      L.o = o; r.y = y;
      L.bloco(0, 0, -1.6, 2 * W, 1.6, 2 * F, lin(0x8c8a86), GRES, 2.4); L.bloco(0, F - .1, -1.6, 2 * W + .1, 1.62, .24, lin(0xd9a900));     // piso de basalto e meio-fio amarelo
      { const m = painel(k, "tatil", 128, 128, (g, a) => { g.fillStyle = "#d8ab1e"; g.fillRect(0, 0, a, a); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(16 + i * 32, 16 + j * 32, 9, 0, 7); g.fillStyle = "#f3cb4a"; g.fill(); g.strokeStyle = "#a07c10"; g.stroke(); } }, true), b = painel(k, "basalto", 512, 512, (g, a) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const v = 92 + sorte(i, j) * 34; g.fillStyle = `rgb(${v + 6},${v + 2},${v - 4})`; g.fillRect(i * 64, j * 64, 64, 64); g.strokeStyle = "rgba(30,28,26,.6)"; g.lineWidth = 2; g.strokeRect(i * 64, j * 64, 64, 64); } for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${sorte(i, 1) < .5 ? "0,0,0" : "255,255,255"},.06)`; g.fillRect(sorte(i, 2) * a, sorte(i, 3) * a, 5, 4); } }, true); b.color.setHex(0xbdb8b0); m.color.setHex(0xd0ccc0); piso(k, L, b, -W, W, -F, F - .2, .012, 4); piso(k, L, m, -W, W, F - 1.05, F - .65, .02, .4); }
      // pilares redondos de concreto e tesouras pretas a cada 5,2 m
      const n = 9; for (let i = 0; i <= n; i++) { const u = -W + .6 + i * (2 * W - 1.2) / n; for (const v of [.55]) { L.gomo(u, v, .23, 0, .23, HV + .1, P, LISO, 14); L.gomo(u, v, .3, 0, .3, .14, lin(0xc9a21c), LISO, 14); }
        const a = L.P(u, -F - .5, HV), b = L.P(u, F + .9, HV), c = L.P(u, .2, HC); o.viga(a, b, .09, T, .07); o.viga(a, c, .09, T, .07); o.viga(c, b, .09, T, .07); for (const t of [.25, .5, .75]) { const x = -F - .5 + (2 * F + 1.4) * t, h = HV + (HC - HV) * (x < .2 ? (x + F + .5) / (F + .7) : (F + .9 - x) / (F + .7)); o.viga(L.P(u, x, HV), L.P(u, x, h), .05, T, .05); o.viga(L.P(u, x, HV), L.P(u, x + (x < .2 ? .7 : -.7), HV + (HC - HV) * .7), .045, T, .045); } }
      for (const v of [-F - .3, -1.4, .2, 1.8, F + .7]) { const h = HV + (HC - HV) * (v < .2 ? (v + F + .5) / (F + .7) : (F + .9 - v) / (F + .7)) + .06; o.viga(L.P(-W - .4, v, h), L.P(W + .4, v, h), .07, T, .07); }
      // telha azul por fora e cinza por baixo
      for (const s of [0, 1]) for (const [e, cor, ny] of [[.17, AZ, 1], [.12, TE, -1]]) { const v0 = s ? .2 : -F - .6, v1 = s ? F + 1 : .2, h0 = s ? HC : HV - .03, h1 = s ? HV - .03 : HC; o.face([L.P(-W - .5, v0, h0 + e), L.P(W + .5, v0, h0 + e), L.P(W + .5, v1, h1 + e), L.P(-W - .5, v1, h1 + e)], [L.n[0] * (s ? .4 : -.4) * ny, ny, L.n[1] * (s ? .4 : -.4) * ny], cor, METAL, [[0, 0], [W, 0], [W, 1.1], [0, 1.1]]); }
      L.bloco(0, F + .95, HV - .05, 2 * W + 1, .3, .08, AZ); L.bloco(0, -F - .55, HV - .05, 2 * W + 1, .3, .08, AZ);
      // fundo de vidro com painéis azuis e bancos
      for (let i = 0; i < 12; i++) { const u = -W + 2.2 + i * (2 * W - 4.4) / 11; if (i % 4 === 3) continue; L.bloco(u, -F + .2, 0, .08, 2.5, .08, T); L.bloco(u + 1.9, -F + .2, .25, 3.7, .85, .05, lin(0x2f55a5)); L.bloco(u + 1.9, -F + .2, 2.45, 3.8, .08, .08, T); envidraca(k, [L.P(u + .1, -F + .2, 1.1), L.P(u + 3.7, -F + .2, 1.1), L.P(u + 3.7, -F + .2, 2.45), L.P(u + .1, -F + .2, 2.45)], [L.n[0], 0, L.n[1]]); L.bloco(u + 1.9, -F + .2, 1.1, .05, 1.35, .05, T); L.bloco(u + 1.9, -F + .72, .42, 3.2, .07, .42, lin(0x2f4f96)); L.bloco(u + 1.9, -F + .5, .55, 3.2, .4, .05, lin(0x2f4f96)); for (const s of [-1.3, 0, 1.3]) L.bloco(u + 1.9 + s, -F + .7, 0, .07, .42, .4, T); }
      // placas de plataforma, lixeiras, painel de linhas
      [[-15.5, "PLATAFORMA 1"], [0, "PLATAFORMA 2"], [15.5, "PLATAFORMA 3"]].forEach(([u, t]) => { for (const s of [-1, 1]) { const p = L.P(u, F - .3 + s * .06, 2.9); M.pecas.placa(k, t, p[0], p[1], p[2], [L.n[0] * s, L.n[1] * s], 1.9, .42, "#f4f4f0", "#1c2a5c"); } for (const s of [-.7, .7]) L.bloco(u + s, F - .3, 3.1, .04, .5, .04, T); L.gomo(u + 2.4, .55, .2, 0, .24, .8, lin(0x2f6b3a), LISO, 10); });
      for (const [u, t] of [[-6.4, "LINHAS\nN61A KEPHAS\nN12 CANUDOS\nN30 SANTO AFONSO\nN45 RONDÔNIA\nN08 HAMBURGO VELHO\nN17 FEEVALE"], [9, "INTEGRAÇÃO TEU\nTARIFA R$ 5,50\nPAGUE COM CARTÃO"]]) { L.bloco(u, .55, .5, 1.5, 1.9, .1, T); for (const s of [-1, 1]) { const p = L.P(u, .55 + s * .03, 1.45); M.pecas.placa(k, t, p[0], p[1], p[2], [L.n[0] * s, L.n[1] * s], 1.36, 1.74, "#f7b21c", "#1b1b1b"); } }
      for (const s of [-1, 1]) for (const [t, a] of [["TERMINAL JOÃO CORREIA DA SILVEIRA", 5.2]]) { const p = L.P(s * (W + .52), .2, HV + .32); M.pecas.placa(k, t, p[0], p[1], p[2], [L.t[0] * s, L.t[1] * s], a, .5, "#1f2b6e", "#ffffff"); }
      // grade do lado da praça
      for (const h of [.5, .8, 1.08]) L.bloco(0, -F - .02, h, 2 * W, .05, .05, lin(0x9aa0a4));
      // ônibus encostados: laranja e, no fim da fila, o verde e branco antigo
      const ch = u => { const p = mundo(q, u, F + 1.75); return k.solo(p[0], p[1]) - y + .02; }; onibus(k, L, -15.3, F + 1.72, 1, 0xf08a1d, 0xd9d9d6, "N61A KEPHAS", "MixMob", ch(-15.3)); onibus(k, L, -1.6, F + 1.72, 1, 0xf08a1d, 0xd9d9d6, "N17 FEEVALE", "MixMob", ch(-1.6)); onibus(k, L, 13.4, F + 1.72, 1, 0xf2f2ee, 0x2f8a45, "N08 H. VELHO", "Hamburguesa", ch(13.4));
      o.malha(k.material); registrar(r);
    };
    const cs = []; for (let i = 0; i <= 9; i++) cs.push(cx(q, -W + .6 + i * (2 * W - 1.2) / 9 - .22, -W + .6 + i * (2 * W - 1.2) / 9 + .22, .33, .77)); for (let i = 0; i < 12; i++) if (i % 4 !== 3) { const u = -W + 2.2 + i * (2 * W - 4.4) / 11; cs.push(cx(q, u, u + 3.8, -F + .1, -F + .3)); }
    for (const u of [-15.3, -1.6, 13.4]) cs.push(cx(q, u - 5.8, u + 5.8, F + .47, F + 2.97)); cs.push(cx(q, -7.1, -5.7, .5, .6), cx(q, 8.3, 9.7, .5, .6));
    novo(r.nome, q, erguer, 0, cs); lugares.push(r); for (const u of [-18, -6, 6, 18]) M.limpos.push([...mundo(q, u, 0), 7.5]);
  }

  // ================================================================ rodoviária antiga
  {
    const q = { c: [-124, -110], n: [-.94, .342], w: 69.6, d: 12.2, troca: [[-123.7, -109.8]] }, W = q.w / 2, F = q.d / 2, H = 4.5, s0 = -9, s1 = 9;
    const r = { nome: "Rodoviária antiga", q, y: 0, piso: [-W, W, -F, F + 4.6], rampas: [], gente: [], pontos: [], sala: [s0, s1, -F, F, H], tol: .6, solto: true };
    for (let i = 0; i < 6; i++) r.gente.push([s0 + 2.6 + i * 2.7, [1.1, -.9][i % 2], 0, i % 2 ? -1 : 1, "sit"]); r.gente.push([-26, F + 1.7, 1, 0, "walk", 0, [26, F + 1.7, 1.2]], [-3.4, -F + 1, 0, 1, "idle", 0x23508f], [3.4, -F + 1, 0, 1, "idle", 0x23508f], [-24, F + 2.6, 0, 1, "idle"], [-14, F + 1.2, 0, 1, "idle"], [16, F + 2.8, 1, 0, "idle"], [23, F + 1.4, 0, 1, "idle"]);
    [["São Leopoldo", -1312, 8286], ["Campo Bom", 7380, -850], ["Estância Velha", -3664, -3764], ["Ivoti", -2540, -10449]].forEach((t, i) => r.pontos.push({ u: -20 + i * 14, v: F + 3.6, bus: t, p: 9 })); r.pontos.push({ u: 0, v: -F + 2.9, t: "Café com pastel no guichê", p: 14, vida: 25 });
    const nomes = ["BOX 1 · REVISTARIA", "BOX 2 · LANCHES", "BOX 3 · CHAVEIRO", "BOX 4 · CELULARES", "BOX 5 · CALÇADOS", "", "", "", "BOX 6 · BARBEARIA", "BOX 7 · PASTELARIA", "BOX 8 · ENCOMENDAS", "BOX 9 · FERRAGENS", "BOX 10 · BRECHÓ"];
    const erguer = k => {
      const o = obra(k), i = claro(k, 1), hs = []; for (let a = -4; a <= 4; a++) for (const b of [-1, 0, 1.6]) { const p = mundo(q, a * W / 4, b * F); hs.push(k.solo(p[0], p[1])); } const y = Math.max(...hs) + .06, L = local(o, q.c[0], q.c[1], q.n, y), Li = local(i, q.c[0], q.c[1], q.n, y);
      L.o = o; r.y = y; const cr = lin(0xe9ddbf), am = lin(0xefd98a), ma = lin(0x7a4a31), az = lin(0x2f4d78), T = lin(0x4a4438), pe = lin(0x8b8781);
      L.bloco(0, 2.3, -1.8, 2 * W, 1.8, 2 * F + 4.6, pe, GRES, 2.4); L.bloco(0, F + 4.55, -1.8, 2 * W, 1.82, .2, lin(0xe0b81e));
      // dois braços fechados e o saguão no meio
      for (const [a, b] of [[-W, s0], [s1, W]]) { const m = (a + b) / 2; L.bloco(m, 0, 0, b - a, H, 2 * F, cr, REBOCO, 3); L.bloco(m, F + .03, 0, b - a, 1, .08, ma); L.bloco(m, F + .02, 3.45, b - a, .16, .1, am); }
      L.bloco(0, -F + .1, 0, s1 - s0, H, .2, cr, REBOCO); L.bloco(0, F - .15, 3.5, s1 - s0, H - 3.5, .3, cr, REBOCO); for (const u of [-6, -3, 0, 3, 6]) L.bloco(u, F - .2, 0, .4, 3.5, .4, cr, REBOCO);
      aguas4(L, -W, W, -F, F, H, 2.9, lin(0x8d5238), TELHA, .7); L.bloco(0, F + .1, H - .12, 2 * W + 1, .22, 1.2, lin(0xd9c9a4));
      // boxes: porta de enrolar, vitrine e placa
      for (let j = 0; j < 13; j++) { const u = -W + (j + .5) * 2 * W / 13; if (u > s0 - 2 && u < s1 + 2 || !nomes[j]) continue; const ab = sorte(j, 3) < .72, c0 = lin([0x2f6b4a, 0x9b2f2a, 0x31507d, 0xb8791f, 0x5a3f73][j % 5]); L.placa(u - 2, u + 2, F + .06, 0, 2.7, ab ? lin(0x2b2f31) : lin(0xa9adae), ab ? LISO : METAL); if (ab) { L.placa(u - 1.95, u + .45, F + .1, .7, 2.6, C.um, VIDRO); L.placa(u - 1.95, u + .45, F + .1, 0, .7, c0, LISO); L.placa(u + .55, u + 1.9, F + .1, 0, 2.5, lin(0x6a4a30), PORTA); } L.bloco(u, F + .16, 2.72, 4.1, .6, .22, c0); dizer(k, L, nomes[j], u, F + .24, 3.02, 3.8, .46, "#" + [0x2f6b4a, 0x9b2f2a, 0x31507d, 0xb8791f, 0x5a3f73][j % 5].toString(16), "#fff6dc"); }
      for (const s of [-1, 1]) for (const v of [-3.4, 0, 3.4]) { vao(L, { l: s, u: s * W, v, h0: 1.4, w: 1.5, h: 1.5 }); }
      // marquises amarelas compridas: a da rua e a que segue o prédio vizinho na Teixeira de Freitas
      const marquise = (a, b, v0, v1, h) => { L.bloco((a + b) / 2, (v0 + v1) / 2, h, b - a, .16, v1 - v0, am, METAL, 3); L.bloco((a + b) / 2, v1, h - .2, b - a, .5, .1, am); L.bloco((a + b) / 2, v1 + .04, h - .06, b - a, .1, .06, az); const n = Math.round((b - a) / 5.6); for (let j = 0; j <= n; j++) { const u = a + .5 + (b - a - 1) * j / n; L.bloco(u, (v0 + v1) / 2 + .5, 0, .2, h, .2, am); L.bloco(u, (v0 + v1) / 2 + .5, 0, .34, .3, .34, T); o.viga(L.P(u, (v0 + v1) / 2 + .5, h - .8), L.P(u, v1 - .3, h - .05), .1, am, .1); o.viga(L.P(u, (v0 + v1) / 2 + .5, h - .8), L.P(u, v0 + .3, h - .05), .1, am, .1); } };
      marquise(-W + 5, W - 6, F + .8, F + 4.7, 3.75);
      for (let j = 0; j < 8; j++) { const u = -W + 9 + j * 7.4; for (const s of [-1, 1]) { const p = L.P(u + s * .05, F + 3.4, 3.2); M.pecas.placa(k, String(j + 1), p[0], p[1], p[2], [L.t[0] * s, L.t[1] * s], .6, .6, "#2f4d78", "#ffffff"); } L.bloco(u, F + 3.4, 3.4, .05, .4, .05, T); if (j % 2) { L.bloco(u, F + 1.6, .42, 2.2, .08, .45, ma); for (const s of [-.9, .9]) L.bloco(u + s, F + 1.6, 0, .1, .42, .4, T); } }
      { const v = lin(0xefd98a), Q = [[-149, -156.6], [-106.5, -171.7]], l = Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]), a = Math.atan2(Q[1][1] - Q[0][1], Q[1][0] - Q[0][0]), nx = -Math.sin(a), nz = Math.cos(a); for (let j = 0; j < 8; j++) { const t = (j + .5) / 8, x = Q[0][0] + (Q[1][0] - Q[0][0]) * t, z = Q[0][1] + (Q[1][1] - Q[0][1]) * t, g = k.solo(x, z); o.caixa(x + nx * .9, y + 3.9, z + nz * .9, l / 8 + .02, .16, 2.6, a, v, METAL, 3); o.caixa(x + nx * 2.15, y + 3.7, z + nz * 2.15, l / 8 + .02, .46, .1, a, v); o.caixa(x + nx * .35, g - .3, z + nz * .35, .2, y + 4 - g + .2, .2, a, v); o.viga([x + nx * .35, y + 3.1, z + nz * .35], [x + nx * 1.9, y + 3.9, z + nz * 1.9], .1, v, .1); } }
      // letreiro no telhado, na boca do saguão
      L.bloco(0, F + .5, H + .1, 13, 1.35, .25, az); dizer(k, L, "ESTAÇÃO RODOVIÁRIA · NOVO HAMBURGO", 0, F + .65, H + .78, 12.6, 1.15, "#2f4d78", "#fff3c9"); for (const s of [-5, 0, 5]) L.bloco(s, F + .2, H - .1, .14, 1, .5, T);
      // ---- saguão
      const zf = -F + .24; piso(k, L, painel(k, "granilha", 256, 256, (g, a) => { g.fillStyle = "#b9ae9a"; g.fillRect(0, 0, a, a); for (let j = 0; j < 1500; j++) { const v = sorte(j, 5) * 90 + 90 | 0; g.fillStyle = `rgba(${v},${v - 8},${v - 20},.5)`; g.fillRect(sorte(j, 1) * a, sorte(j, 2) * a, 3, 3); } g.strokeStyle = "#7d6a48"; g.lineWidth = 3; g.strokeRect(0, 0, a, a); }, true), s0, s1, zf, F, .015, 2.4);
      quadro(k, [L.P(s0, zf, H - .3), L.P(s1, zf, H - .3), L.P(s1, F - .3, H - .3), L.P(s0, F - .3, H - .3)], [0, -1, 0], painel(k, "forro", 256, 256, (g, a) => { g.fillStyle = "#e6dcc4"; g.fillRect(0, 0, a, a); g.strokeStyle = "rgba(90,70,40,.35)"; for (let j = 0; j < 8; j++) { g.beginPath(); g.moveTo(0, j * 32); g.lineTo(a, j * 32); g.stroke(); } g.fillStyle = "#fffdf0"; g.fillRect(96, 40, 64, 176); }, true), [[0, 0], [5, 0], [5, 3], [0, 3]]);
      Li.placa(s0, s1, zf, 0, H, lin(0xf0e6cd), LISO); for (const s of [-1, 1]) { Li.lado(-s, s * (s1 - .02), zf, F, 0, H, lin(0xf0e6cd), LISO); Li.lado(-s, s * (s1 - .04), zf, F, 0, 1.2, lin(0x2f4d78), LISO); }
      ["CITRAL", "CENTRAL", "UNESUL", "INFORMAÇÕES"].forEach((t, j) => { const u = -6.3 + j * 4.2; Li.bloco(u, -F + 2, 0, 3.8, 1.05, .5, lin(0x7a4a31)); Li.bloco(u, -F + 2.02, 1.05, 3.9, .06, .66, lin(0xd9cdb2)); for (const s of [-1.85, 0, 1.85]) Li.bloco(u + s, -F + 2, 1.1, .07, 1.35, .07, lin(0xb9bcbd)); Li.bloco(u, -F + 2, 2.45, 3.9, .6, .3, lin(0x2f4d78)); dizer(k, Li, t, u, -F + 2.12, 2.75, 3.4, .46, "#2f4d78", "#ffe9a8"); });
      naParede(k, L, painel(k, "partidas", 768, 256, (g, a, b) => { g.fillStyle = "#0d1014"; g.fillRect(0, 0, a, b); g.fillStyle = "#ffd23a"; fonte(g, 34); g.fillText("PARTIDAS", 18, 36); [["08:10", "Porto Alegre", "1"], ["08:30", "Tramandaí", "4"], ["09:00", "Gramado", "2"], ["09:15", "Ivoti", "6"], ["09:40", "Caxias do Sul", "3"]].forEach(([h, d, p], j) => { const y1 = 78 + j * 38; g.fillStyle = "#7fe08a"; fonte(g, 32, 700); g.fillText(h, 18, y1); g.fillStyle = "#f4efdf"; g.fillText(d, 150, y1); g.fillStyle = "#ffd23a"; g.fillText("BOX " + p, a - 130, y1); }); }), 0, zf + .03, 3.12, 3.3, 1.1);
      for (const v of [.1]) for (let u = s0 + 2.6; u < s1 - 2; u += 2.7) { Li.bloco(u, v, .4, 2.3, .08, 1.5, lin(0xc77a2b)); Li.bloco(u, v, .48, 2.3, .45, .1, lin(0xc77a2b)); for (const s of [-1, 1]) Li.bloco(u + s, v, 0, .08, .4, 1.2, lin(0x33363a)); }
      const ch = u => { const p = mundo(q, u, F + 6.1); return k.solo(p[0], p[1]) - y + .02; }; onibus(k, L, -20, F + 6.1, 1, 0xf4f3ec, 0x1f5fae, "IVOTI", "Citral", ch(-20)); onibus(k, L, 14, F + 6.1, 1, 0xf4f3ec, 0xb3202a, "CAMPO BOM", "Central", ch(14));
      o.malha(k.material); i.malha(painelCores(k), false); registrar(r);
    };
    const cs = [cx(q, -W, s0, -F, F + .1), cx(q, s1, W, -F, F + .1), cx(q, s0, s1, -F, -F + .24), cx(q, s0, s1, -F + 1.7, -F + 2.4, 23)]; for (const u of [-6, -3, 0, 3, 6]) cs.push(cx(q, u - .2, u + .2, F - .4, F)); for (let u = s0 + 2.6; u < s1 - 2; u += 2.7) cs.push(cx(q, u - 1.15, u + 1.15, -.65, .85, 22)); for (const u of [-20, 14]) cs.push(cx(q, u - 5.8, u + 5.8, F + 4.85, F + 7.35)); const n = Math.round((2 * W - 11) / 5.6); for (let j = 0; j <= n; j++) { const u = -W + 5.5 + (2 * W - 12) * j / n; cs.push(cx(q, u - .17, u + .17, F + 3.08, F + 3.42)); }
    novo(r.nome, q, erguer, 0, cs); lugares.push(r); for (const u of [-28, -14, 0, 14, 28]) M.limpos.push([...mundo(q, u, 4), 8]);
  }

  // endereços que ficaram dentro dos modelos: o letreiro antigo sai, e o vizinho de porta muda para o prédio do lado
  for (let i = D.lugares.length; i--;) if (/^king.?s c[ãa]o$/i.test(D.lugares[i][0])) D.lugares.splice(i, 1); else if (D.lugares[i][0] === "Cremolato") { D.lugares[i][2] = 527; D.lugares[i][3] = 778.6; }

  // ================================================================ no jogo: chão, salas, gente e pontos de ação
  let d = null, OX = 0, dt = .016, tAnt = 0, prox = 0; const pend = [], feitos = new Set(), gente = [];
  function registrar(r) { if (!feitos.has(r.nome)) { feitos.add(r.nome); pend.push(r); } }
  function assentar(r) {
    const { q, y } = r, [u0, u1, v0, v1] = r.piso, ang = Math.atan2(-q.n[0], q.n[1]), m = mundo(q, (u0 + u1) / 2, (v0 + v1) / 2);
    d.addSurface({ name: "centro:" + r.nome, cx: m[0] + OX, cz: m[1], ang, hl: (u1 - u0) / 2, hw: (v1 - v0) / 2, tol: r.tol ?? .7, deck: true, h: () => y });
    for (const s of r.rampas) { const L = Math.max(.6, s.dif / .17 * .3) + .5, p = mundo(q, s.u, s.v + L / 2 - .25); d.addSurface({ name: "centro:degrau", cx: p[0] + OX, cz: p[1], ang: Math.atan2(q.n[1], q.n[0]), hl: L / 2 + .25, hw: s.w, tol: .9, ramp: true, h: (u, x, z) => { const v = para(q, x - OX, z)[1] - s.v; return y - Math.max(0, Math.min(1, v / (L - .5))) * s.dif; } }); }
    if (r.sala) { const [a, b, c, e, H] = r.sala, p = mundo(q, (a + b) / 2, (c + e) / 2); d.INTERIORS.push({ centro: true, x: p[0] + OX, z: p[1], c: Math.cos(ang), s: Math.sin(ang), hx: (b - a) / 2 - .1, hz: (e - c) / 2 - .15, y0: y - .6, y1: y + H, gf: y + H - .1, name: r.nome, big: false }); }
    est.pisos++;
  }
  function pessoas(p) {
    const perto = []; for (const r of lugares) { if (!r.y) continue; const [u, v] = para(r.q, p.x - OX, p.z); if (Math.abs(u) > r.q.w / 2 + 34 || Math.abs(v) > r.q.d / 2 + 34) continue; for (const f of r.gente) { const e = Math.hypot(f[0] - u, f[1] - v); if (e < 32) perto.push([e, r, f]); } }
    perto.sort((a, b) => a[0] - b[0]); const quer = new Set(perto.slice(0, 12).map(q => q[2]));
    for (const g of gente) if (g.f && !quer.has(g.f)) { g.f = null; g.g.root.visible = false; }
    if (performance.now() > prox) for (const [, r, f] of perto.slice(0, 12)) {
      if (gente.some(g => g.f === f)) continue; let g = gente.find(q => !q.f);
      if (!g) { if (gente.length >= 12) break; const n = gente.length, c = window.MTACidadeKit?.world?.makePerson?.(8300 + n * 41, { prop: true, female: n % 2 === 1, shirt: [0x8c2f2a, 0x34618c, 0xe4ddcf, 0x4f6a47, 0x2c2c33, 0xc99a3a][n % 6] }); if (!c) break; d.scene.add(c.root); g = { g: c }; gente.push(g); prox = performance.now() + 220; }
      g.f = f; g.r = r; const m = mundo(r.q, f[0], f[1]), n = [r.q.n[1] * f[2] + r.q.n[0] * f[3], -r.q.n[0] * f[2] + r.q.n[1] * f[3]]; g.g.root.position.set(m[0] + OX, r.y + (f[4] === "sit" ? .02 : 0), m[1]); g.g.root.rotation.y = Math.atan2(n[0], n[1]); g.g.root.visible = true; break;
    }
    est.gente = 0; const agora = performance.now() / 1000;
    for (const g of gente) if (g.f) {
      est.gente++; const f = g.f, a = f[6]; if (!a) { g.g.pose(dt, { mode: f[4], speed: 0 }); continue; }
      const l = Math.hypot(a[0] - f[0], a[1] - f[1]), s = (agora * a[2] + f[0] * 7 + f[1] * 3) % (2 * l), ida = s < l, k = (ida ? s : 2 * l - s) / l, U = f[0] + (a[0] - f[0]) * k, V = f[1] + (a[1] - f[1]) * k, m = mundo(g.r.q, U, V), e = ida ? 1 : -1, du = (a[0] - f[0]) * e, dv = (a[1] - f[1]) * e, n = g.r.q.n;
      const para = Math.hypot(m[0] + OX - p.x, m[1] - p.z) < .9; if (para) { g.g.pose(dt, { mode: "idle", speed: 0 }); continue; }
      g.g.root.position.set(m[0] + OX, g.r.y, m[1]); g.g.root.rotation.y = Math.atan2(n[1] * du + n[0] * dv, -n[0] * du + n[1] * dv); g.g.pose(dt, { mode: "walk", speed: a[2] });
    }
  }
  function quadroJogo() {
    const t = performance.now(); dt = Math.min(.05, (t - tAnt) / 1000); tAnt = t; while (pend.length) assentar(pend.pop()); if (d.state === "play") pessoas(d.player.pos);
  }
  const w = () => window.MTACidadeKit?.world;
  function pontos(p) {
    const s = [];
    for (const r of lugares) { if (!r.y || Math.abs(p.y - r.y) > 1.6) continue; const [u, v] = para(r.q, p.x - OX, p.z); if (Math.abs(u) > r.q.w / 2 + 6 || Math.abs(v) > r.q.d / 2 + 8) continue;
      for (const t of r.pontos) { const e = Math.hypot(t.u - u, t.v - v); if (e > (t.bus ? 3.4 : 1.7)) continue; const m = mundo(r.q, t.u, t.v), preco = "R$ " + String(t.p).replace(".", ",") + (t.p % 1 ? "0" : "");
        s.push({ e, x: m[0] + OX, y: p.y, z: m[1], range: 3.6, rise: 2, label: (t.bus ? "Ônibus para " + t.bus[0] : t.t) + " · " + preco, use: () => { const k = w(), g = k?.save; if (!g) return; if (g.money < t.p) { k.notify("Saldo insuficiente.", 2.2); return; } g.money -= t.p; if (t.bus) { d.audio?.door?.(); d.teleport(t.bus[1] + OX, t.bus[2], d.player.yaw ?? 0); d.hud()?.msg("Você desceu do ônibus em <b>" + t.bus[0] + "</b>.", 3.4); } else { k.player.health = Math.min(100, k.player.health + t.vida); k.notify(t.t + " saindo! · " + preco, 2.6); } k.saveProfile(); } }); } }
    return s.sort((a, b) => a.e - b.e).slice(0, 1);
  }
  const espera = setInterval(() => { const g = window.__mtaDebug; if (!g?.scene || !g.camera || !g.T3 || !window.MTACidadeKit) return; clearInterval(espera); d = g; OX = window.MTAIlha.OX; const antes = g.scene.onBeforeRender; let visto = -1; g.scene.onBeforeRender = function (r, s, cam) { antes?.apply(this, arguments); if (cam !== d.camera || visto === r.info.render.frame) return; visto = r.info.render.frame; try { quadroJogo(); } catch (e) { est.erro = String(e.stack ?? e).slice(0, 500); } }; }, 300);
  return Object.freeze({ est, lugares, mundo, para, pontos, kit: { claro, painel, quadro, naParede, doLado, piso, envidraca, registrar, cx, sorte, fonte, painelCores, estampar } });
})();
