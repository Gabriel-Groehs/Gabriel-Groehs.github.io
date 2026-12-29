/* Floripa TA — fachadas de marca: testeira, pilares, vitrine, placa de bandeira e luz para bancos, redes de loja, mercado e academia.
   ilha-lugares.js diz quais endereços têm marca (marcaDe) e tira deles o letreiro comum. Só nome e cores; nenhum logotipo. */
window.MTAIlhaFachadas = (() => {
  "use strict";
  const MONTA = 210, SOLTA = 270, est = { montadas: 0, msMax: 0, erros: 0 };
  let d = null, T = null, I = null, L = null, mat = null, luz = null, vidro = null;
  const feitas = new Map(), telas = new Map();
  const num = h => parseInt((h.length === 4 ? "#" + [...h.slice(1)].map(c => c + c).join("") : h).slice(1), 16);
  const escuro = (h, f) => { const n = num(h); return (n >> 16 & 255) * f << 16 | (n >> 8 & 255) * f << 8 | (n & 255) * f; };
  /** Tela da marca: letreiro largo em cima; bandeira quadrada e cartaz embaixo. */
  function tela(q, [fundo, letra]) {
    const chave = q.nome + fundo;
    if (telas.has(chave)) return telas.get(chave);
    const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const g = c.getContext("2d"), nome = q.nome.toUpperCase();
    g.fillStyle = fundo; g.fillRect(0, 0, 1024, 512);
    const escreve = (t, x, y, larg, alto) => { const fonte = k => g.font = `800 ${k}px "Barlow Condensed","Arial Narrow",Arial,sans-serif`; fonte(alto); const w = g.measureText(t).width, k = w > larg ? Math.max(16, Math.floor(alto * larg / w)) : alto; if (k !== alto) fonte(k); g.textAlign = "center"; g.textBaseline = "middle"; if (y > 200) { g.fillStyle = "rgba(0,0,0,.38)"; g.fillText(t, x + 4, y + 6); } g.fillStyle = letra; g.fillText(t, x, y); return k; };
    g.clearRect(0, 0, 1024, 200);                      // só as letras: a chapa é a da testeira
    escreve(nome, 512, 98, 970, 150);
    const curto = nome.replace(/^(LOJAS?|ACADEMIA|SUPERMERCADOS?|BANCO|CAIXA ECON[OÔ]MICA) /, m => /CAIXA/.test(m) ? "CAIXA " : "").split(" ")[0];
    g.fillStyle = letra; g.fillRect(8, 208, 296, 296); g.fillStyle = fundo; g.fillRect(16, 216, 280, 280); escreve(curto, 156, 356, 256, 110);
    const txt = { banco: ["AGÊNCIA", "24 HORAS", "Conta · Crédito · Cartão"], academia: ["TREINE", "HOJE", "Musculação · Funcional"], mercado: ["OFERTA", "DO DIA", "Feira fresca toda manhã"], farmacia: ["FARMÁCIA", "POPULAR", "Aberta até meia-noite"] }[q.cat] ?? ["ATÉ 12X", "SEM JUROS", "Móveis · Eletro · Celular"];
    g.fillStyle = "#f6f3ea"; g.fillRect(320, 208, 296, 296); g.fillStyle = fundo; g.fillRect(320, 208, 296, 60); g.fillStyle = "#20262c"; g.textAlign = "center";
    g.font = '800 74px "Barlow Condensed",Arial,sans-serif'; g.fillText(txt[0], 468, 316); g.fillText(txt[1], 468, 388); g.font = '600 25px "Barlow Condensed",Arial,sans-serif'; g.fillText(txt[2], 468, 458);
    // vitrine vista de fora: interior claro atrás do vidro
    const v = g.createLinearGradient(0, 208, 0, 504); v.addColorStop(0, "#2b3f4d"); v.addColorStop(.45, "#6d8794"); v.addColorStop(1, "#39464d"); g.fillStyle = v; g.fillRect(632, 208, 384, 296);
    g.fillStyle = "rgba(255,246,220,.55)"; for (let k = 0; k < 6; k++) g.fillRect(650 + k * 62, 226, 40, 7);
    g.fillStyle = "rgba(20,26,30,.55)"; for (let k = 0; k < 9; k++) g.fillRect(640 + k * 42, 400 - (k * 37 % 60), 34, 104 + (k * 37 % 60));
    g.fillStyle = fundo; g.globalAlpha = .6; g.fillRect(632, 372, 384, 12); g.globalAlpha = 1;
    g.fillStyle = "rgba(255,255,255,.13)"; g.beginPath(); g.moveTo(700, 208); g.lineTo(780, 208); g.lineTo(690, 504); g.lineTo(610, 504); g.fill(); g.fillStyle = "#f6f3ea"; g.fillRect(612, 208, 20, 296);
    const t = L.textura(c, { mapa: true }); t.usos = 0; t.chave = chave; telas.set(chave, t);
    return t;
  }
  function malha(P, N, C, U, m) {
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute("normal", new T.BufferAttribute(new Float32Array(N), 3));
    if (C) g.setAttribute("color", new T.BufferAttribute(new Float32Array(C), 3)); if (U) g.setAttribute("uv", new T.BufferAttribute(new Float32Array(U), 2));
    const o = new T.Mesh(g, m); o.receiveShadow = true; o.matrixAutoUpdate = false; return o;
  }
  const sala = q => window.MTAIlhaTerreos?.abertos.find(m => m.q === q);
  function montar(q) {
    const t0 = performance.now(), M = L.marcaDe(q);
    if (!mat) { mat = new T.StandardMaterial({ vertexColors: true, roughness: .45, metalness: .18 }); luz = new T.BasicMaterial({ color: 0xfff4d8 }); }
    const P = [], N = [], C = [], LP = [], LN = [], S = { P: [], N: [], U: [] }, V = { P: [], N: [], U: [] };
    const lin = h => [16, 8, 0].map(k => { const v = (h >> k & 255) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
    const caixa = (x, y, z, l, h, w, cor, onde) => {
      const a = x - l / 2, b = x + l / 2, c = y, e = y + h, f = z - w / 2, g = z + w / 2, k = lin(cor), PP = onde ? LP : P, NN = onde ? LN : N;
      for (const [q4, n] of [[[[a, e, g], [b, e, g], [b, e, f], [a, e, f]], [0, 1, 0]], [[[a, c, f], [b, c, f], [b, c, g], [a, c, g]], [0, -1, 0]], [[[a, c, g], [b, c, g], [b, e, g], [a, e, g]], [0, 0, 1]], [[[b, c, g], [b, c, f], [b, e, f], [b, e, g]], [1, 0, 0]], [[[a, c, f], [a, c, g], [a, e, g], [a, e, f]], [-1, 0, 0]]])
        for (const i of [0, 1, 2, 0, 2, 3]) { PP.push(...q4[i]); NN.push(...n); if (!onde) C.push(...k); }
    };
    // u em px da tela; giro em quartos de volta
    const quadro = (o, x, y, z, l, h, giro, [u0, v0, u1, v1]) => { const c = [1, 0, -1, 0][giro], s = [0, 1, 0, -1][giro], p = [[-l / 2, 0, u0, v1], [l / 2, 0, u1, v1], [l / 2, h, u1, v0], [-l / 2, h, u0, v0]]; for (const i of [0, 1, 2, 0, 2, 3]) { const [a, b, u, v] = p[i]; o.P.push(x + a * c, y + b, z - a * s); o.N.push(s, 0, c); o.U.push(u / 1024, 1 - v / 512); } };
    const W = Math.max(q.w, (sala(q)?.w ?? 0) + .5) / 2, cor = num(M[0]), sombra = escuro(M[0], .55), letra = num(M[1]), grande = q.cat === "loja" || q.cat === "mercado" || q.cat === "academia";
    const y0 = 2.98, y1 = Math.max(y0 + .75, Math.min(q.alt - .12, grande ? 5.3 : 4.55)), H = y1 - y0, base = [0xdedad0, 0xcfd2d1, 0x3a3f44][q.cat === "academia" ? 2 : q.k % 2];
    // testeira em chapa, com juntas, friso e fio de luz por baixo
    caixa(0, y0, .17, W * 2, H, .34, cor); caixa(0, y1, .19, W * 2 + .08, .07, .44, sombra); caixa(0, y0 - .05, .19, W * 2 + .04, .06, .4, letra === 0xffffff ? 0xc9ced0 : letra);
    for (let x = -W + 1.4; x < W - .4; x += 1.4) caixa(x, y0 + .02, .341, .018, H - .04, .006, sombra);
    caixa(0, y0 - .075, .27, W * 2 - .7, .025, .06, 0, true);
    // pilares revestidos e soco de granito
    for (const s of [-1, 1]) { caixa(s * (W - .19), .32, .13, .38, y0 - .37, .26, base); caixa(s * (W - .19), -.3, .15, .42, .62, .3, 0x4b4744); caixa(s * (W - .19), 1.2, .262, .06, 1.5, .01, cor); }
    // letreiro: letras claras com luz própria
    const lh = Math.min(H - .14, (W * 2 - .5) * .2), ll = Math.min(W * 2 - .4, lh * 5.12);
    quadro(S, 0, y0 + (H - lh) / 2, .352, ll, lh, 0, [2, 4, 1022, 196]);
    // placa de bandeira, perpendicular à parede
    const bx = W - .12, by = Math.min(y0 + .1, y1 - 1.05);
    caixa(bx, by + .45, .42, .05, .06, .3, 0x6b7176); caixa(bx, by, 1.02, .13, .96, .96, sombra);
    quadro(S, bx + .068, by + .03, 1.02, .9, .9, 1, [8, 208, 304, 504]); quadro(S, bx - .068, by + .03, 1.02, .9, .9, 3, [8, 208, 304, 504]);
    // refletores
    for (const x of [-W * .55, W * .55]) { caixa(x, y1 + .08, .5, .05, .05, .5, 0x3a4046); caixa(x, y1 + .02, .74, .22, .12, .12, 0x2c3136); }
    if (q.cat === "banco") { caixa(-W + .6, 2.62, .36, .1, .1, .22, 0xeef0f0); caixa(-W + .6, 2.6, .5, .13, .13, .1, 0x20262b); }
    // de longe ou quando a sala não abre: vitrine fechada com cartazes
    const vw = W * 2 - .8, porta = Math.min(1.9, vw * .4), lado = (vw - porta) / 2;
    for (const s of [-1, 1]) { const x = s * (porta / 2 + lado / 2); quadro(V, x, .35, .07, lado, y0 - .42, 0, [632, 208, 1016, 504]); if (lado > 1.1) quadro(V, x, .95, .078, .85, .85 * 1.2, 0, [320, 208, 616, 504]); }
    quadro(V, 0, .05, .06, porta, y0 - .12, 0, [660, 230, 780, 504]);
    const F = { P: [], N: [], C: [] }, esq = [P, N, C]; P.f = 0;
    const antes = P.length; for (const x of [-vw / 2, -porta / 2, 0, porta / 2, vw / 2]) caixa(x, .05, .09, .055, y0 - .12, .06, 0x7d868c); caixa(0, .2, .08, vw, .16, .05, cor);
    F.P = P.splice(antes); F.N = N.splice(antes); F.C = C.splice(antes);
    const t = tela(q, M), G = new T.Group(), y = I.height(q.x + q.nx * 1.2, q.z + q.nz * 1.2); t.usos++;
    const ms = new T.StandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .3, roughness: .5, alphaTest: .45 });
    const corpo = malha(P, N, C, null, mat); corpo.castShadow = true;
    const fechada = new T.Group(); fechada.add(malha(F.P, F.N, F.C, null, mat), malha(V.P, V.N, null, V.U, ms));
    G.add(corpo, malha(LP, LN, null, null, luz), malha(S.P, S.N, null, S.U, ms), fechada);
    G.position.set(q.x, y, q.z); G.rotation.y = Math.atan2(q.nx, q.nz); G.name = "fachada:" + q.nome;
    d.scene.add(G); G.updateMatrixWorld(true);
    feitas.set(q, { G, fechada, t, ms, y, W }); est.montadas = feitas.size; est.msMax = Math.max(est.msMax, Math.round(performance.now() - t0));
  }
  function soltar(q, f) {
    d.scene.remove(f.G); f.G.traverse(o => o.geometry?.dispose()); f.ms.dispose();
    if (--f.t.usos <= 0) { f.t.dispose(); telas.delete(f.t.chave); }
    feitas.delete(q); est.montadas = feitas.size;
  }
  function varrer() {
    try {
      const p = d.player.pos;
      if (p.x < 1e4 || d.state === "title") return;
      for (const [q, f] of feitas) {
        if (Math.hypot(q.x - p.x, q.z - p.z) > SOLTA) { soltar(q, f); continue; }
        const m = sala(q);
        f.fechada.visible = !m;
        if (m && m.w + .5 > f.W * 2 + .05) { soltar(q, f); montar(q); }     // a vitrine aberta é mais larga: refaz na medida
      }
      if (I.fila > 6) return;
      let n = 0;
      for (const q of L.perto(p.x, p.z, MONTA)) {
        if (!q.fachada || q.noShopping || feitas.has(q) || !L.marcaDe(q)) continue;
        const t = I.tiles.get(Math.floor((q.x - I.OX) / I.LADO) + "_" + Math.floor(q.z / I.LADO));
        if (!t?.montado) continue;
        montar(q); if (++n === 1) return;
      }
    } catch (e) { if (est.erros++ < 3) console.error("ilha-fachadas", e); }
  }
  function ligar() {
    d = window.__mtaDebug; I = window.MTAIlha; L = window.MTAIlhaLugares;
    if (!d?.scene || !I || !L?.marcaDe) { setTimeout(ligar, 250); return; }
    T = d.T3; setInterval(varrer, 300);
  }
  setTimeout(ligar, 300);
  return Object.freeze({ est, feitas });
})();
