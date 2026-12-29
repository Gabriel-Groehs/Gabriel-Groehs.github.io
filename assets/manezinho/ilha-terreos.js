/* Floripa TA — térreos abertos: o comércio e as portarias perto do jogador têm o térreo de verdade, no lugar, e se entra andando.
   A fachada, o chão e a colisão do prédio são recortados na medida da sala (uniformes uAb* em ilha-visual.js); a sala é
   montada com o kit do jogo e fica guardada. Onde o prédio não deixa recortar, ilha-lugares.js usa o interior antigo. */
window.MTAIlhaTerreos = (() => {
  "use strict";
  const MAX = 8, CORTES = 12, ABRE = 62, FECHA = 80, ALT = 2.95, VAO = 2.62;
  const est = { abertos: 0, montadas: 0, trocas: 0, negados: {}, msMax: 0 };
  let I = null, V = null, L = null, col = null, T = null, d = null;
  const abertos = [], salas = new Map(), bases = new Map(), negado = new Map();

  // ---------------------------------------------------------------- medir: quanto cabe atrás da porta sem sair do prédio
  const TAM = { hospital: [17, 14], shopping: [18, 16], banco: [11, 10], mercado: [18, 16], loja: [14, 12], hotel: [12, 9], policia: [11, 9], bombeiros: [11, 9], academia: [15, 13], escola: [11, 9], predio: [6.4, 6], farmacia: [10, 9], restaurante: [11, 11], bar: [9, 9], cafe: [9, 8], escritorio: [9, 8], publico: [11, 9], cultura: [11, 9], casa: [8.4, 9] };
  const FORA = new Set(["posto"]);
  function medir(q) {
    const nega = m => { est.negados[m] = (est.negados[m] ?? 0) + 1; return null; };
    if (q.cat === "igreja" || q.cat === "feira" && q.k >= 3e5 || q.casarao !== undefined) return medirNave(q) ?? nega("sem nave");
    if (FORA.has(q.cat) || q.semPlaca && !q.torre || q.noShopping || q.beiramar) return nega("tipo");
    const rx = q.nz, rz = -q.nx, y = I.height(q.x + q.nx * 1.3, q.z + q.nz * 1.3) + .03, em = (l, f) => [q.x + rx * l + q.nx * f, q.z + rz * l + q.nz * f];
    if (y < .4 || Math.abs(I.height(...em(-2, 1.3)) - I.height(...em(2, 1.3))) > .75) return nega("rua inclinada");
    const perto = [];
    col.query(...em(0, -4), 14, b => { if (b.t === 0 && !b.recorte && (b.tag === "bld" || b.tag === "parede") && (b._y0 ?? b.y0) < y + 2.4 && b.y1 > y + .4) perto.push(b); });
    const local = (b, x, z) => { const a = x - b.x, c = z - b.z; return [a * b.c + c * b.s_, -a * b.s_ + c * b.c]; };
    const alinhado = b => { const p = Math.abs(b.c * rx + b.s_ * rz); return p > .97 ? 1 : p < .242 ? 2 : 0; };
    const p1 = em(0, -1), cheio = perto.find(b => b.hx > 1.4 && b.hz > 1.4 && (([u, v]) => Math.abs(u) < b.hx && Math.abs(v) < b.hz)(local(b, ...p1)));
    let esq, dir, fundo;
    if (cheio) {
      const o = alinhado(cheio);
      if (!o) return nega("torto");
      const [mr, mn] = o === 1 ? [cheio.hx, cheio.hz] : [cheio.hz, cheio.hx], a = (cheio.x - q.x) * rx + (cheio.z - q.z) * rz, f = (cheio.x - q.x) * q.nx + (cheio.z - q.z) * q.nz;
      esq = a - mr; dir = a + mr; fundo = mn - f;
      if (Math.abs(f + mn) > 1.1) return nega("porta fora da parede");
    } else {
      const bate = (l, f) => { const [x, z] = em(l, f); return perto.some(b => { const [u, v] = local(b, x, z); return Math.abs(u) < b.hx + .12 && Math.abs(v) < b.hz + .12; }); };
      const solta = ![.5, .25, 0, -.25, -.5].some(f => bate(0, f)), meia = Math.max(2.4, (q.w ?? 4) / 2);
      // fachada que ficou sem colisão (parede longa cruzada por uma rua de serviço): vale a largura do endereço, se atrás está livre
      if (solta && (q.alt < 4 || [-1.5, -4, -7].some(f => [-meia + .4, 0, meia - .4].some(l => bate(l, f))) || I.near(...em(0, -3)).some(e => !e.bridge && I.projetar(e, ...em(0, -3)).d < e.w / 2 + 1))) return nega("sem parede");
      const anda = f => { let s = 0; while (Math.abs(s) < 11 && ![-1.2, -2.6, -4].some(v => bate(s + f, v))) s += f; return s; };
      esq = solta ? -meia - .3 : anda(-.3); dir = solta ? meia + .3 : anda(.3);
      for (fundo = 1; fundo < 18 && ![-1.6, 0, 1.6].some(l => bate(l, -fundo)); fundo += .3);
      if (fundo >= 18) { if (q.alt < 4) return nega("aberto atrás"); fundo = 14; }      // prédio grande é oco: só as paredes de fora têm colisão
    }
    // o vizinho de porta divide a fachada ao meio
    for (const v of L.perto(q.x, q.z, 14)) if (v !== q && (!v.semPlaca || v.torre) && v.nx * q.nx + v.nz * q.nz > .9) { const a = (v.x - q.x) * rx + (v.z - q.z) * rz; if (Math.abs((v.x - q.x) * q.nx + (v.z - q.z) * q.nz) > 3) continue; if (Math.abs(a) < .8) { if (v.k < q.k) return nega("mesma porta"); } else if (a > 0) dir = Math.min(dir, a / 2 + .2); else esq = Math.max(esq, a / 2 - .2); }
    const [tw, td] = TAM[q.cat] ?? [9, 8], w = 2 * Math.min(-esq - .3, dir - .3, tw / 2), prof = Math.min(fundo - .35, td);
    if (w < 3.1 || prof < 3.4) return nega("estreito");
    // outro prédio dentro da sala?
    for (const b of perto) if (b !== cheio && b.hx > 1.4 && b.hz > 1.4) for (const [l, f] of [[0, -prof / 2], [-w * .4, -prof * .85], [w * .4, -prof * .85]]) { const [u, v] = local(b, ...em(l, f)); if (Math.abs(u) < b.hx && Math.abs(v) < b.hz && !alinhado(b)) return nega("prédio cruzado"); }
    if (q.alt < 2.9) return nega("baixo");
    const [cx, cz] = em(0, -prof / 2);
    // prédio em L com uma só caixa de colisão: a porta fica dentro dela, então o corte vai até a calçada livre
    let fora = .7; if (q.torre) for (let f = 1; f < 9 && perto.some(b => { const [u, v] = local(b, ...em(0, f)); return Math.abs(u) < b.hx + .3 && Math.abs(v) < b.hz + .3; }); f += .4) fora = f + .8;
    const sobrado = !q.torre && !q.fachada && q.cat !== "casa" && L.antiga(q), [ax, az] = em(0, -.05);      // sobrado: a parede da rua fica, e só o vão da porta é recortado
    return { q, fora, sobrado, ...sobrado ? { alt: ALT, recuo: .16, corte: [ax, az, .74, .5, y - .02, y + 2.5] } : {}, x: cx, z: cz, y, w, prof, c: q.nz, s: q.nx, cos: rx, sen: rz, tile: q.torre?.tile ?? Math.floor((q.x - I.OX) / I.LADO) + "_" + Math.floor(q.z / I.LADO) };
  }

  /** Igreja: a sala é a nave do modelo (ilha-marcos.js), com porta estreita na fachada e escadaria em que se sobe. */
  function medirNave(q) {
    const g = window.MTAIlhaMarcos?.naves.get(q.casarao !== undefined ? "h" + q.casarao : q.cat === "feira" ? "m" + (q.k - 3e5) : q.k >= 2e5 && q.k < 3e5 ? q.k - 2e5 : "cat");
    if (g && q.casarao !== undefined) Object.assign(q, { x: g.x + g.n[0] * .3 + I.OX, z: g.z + g.n[1] * .3, nx: g.n[0], nz: g.n[1] });
    if (!g || Math.hypot(g.x + I.OX - q.x, g.z - q.z) > 60) return null;
    const [nx, nz] = g.n, W = Math.min(g.W, g.fundos ? 32 : 10.5), tras = Math.max(g.tras, g.dentro - 38), prof = g.dentro - tras, y = g.y + .03, em = f => [g.x + I.OX + nx * f, g.z + nz * f];
    if (W < 1.9 || prof < 4) return null;
    const [cx, cz] = em((g.dentro + tras) / 2), tunel = g.fora - g.dentro, [px, pz] = em(g.dentro + tunel / 2 + .1);
    if (g.degraus) {
      const patio = g.patio ?? .9, comp = patio + g.degraus * (g.passo ?? .34) + .5, [sx, sz] = em(g.fora - .3 + comp / 2);
      d.addSurface({ name: "ilha:escadaria", cx: sx, cz: sz, ang: Math.atan2(nz, nx), hl: comp / 2, hw: g.rampa / 2, h: u => y - Math.max(0, u + comp / 2 - patio) * (g.queda ?? .5), tol: 1.2, deck: true });
    }
    const [bx, bz] = em(g.tras - .15);
    return { q, igreja: g, atras: g.fundos ? g.patio2 / 2 + .5 : 0, corte2: g.fundos ? [bx, bz, g.pw / 2, .6, y - .02, y + g.ph] : null, x: cx, z: cz, y, w: W * 2, prof, alt: Math.min(g.H - .3, 9.4), tunel, fora: tunel + (q.casarao !== undefined ? 1.6 : .6), corte: [px - nx * .1, pz - nz * .1, g.pw / 2, tunel / 2 + .35, y - .02, y + g.ph], c: nz, s: nx, cos: nz, sen: -nx, tile: g.chave };
  }

  // ---------------------------------------------------------------- colisão: tira a sala do volume do prédio
  function tirar(b) {
    const r = Math.hypot(b.hx, b.hz), k = col.cell;
    for (let i = Math.floor((b.x - r) / k); i <= Math.floor((b.x + r) / k); i++) for (let j = Math.floor((b.z - r) / k); j <= Math.floor((b.z + r) / k); j++) { const l = col.map.get(col._key(i, j)), n = l?.indexOf(b) ?? -1; if (n >= 0) l.splice(n, 1); }
    const n = col.all.indexOf(b);
    if (n >= 0) col.all.splice(n, 1);
  }
  function refazer(b) {
    const e = bases.get(b);
    e.pecas.forEach(tirar); e.pecas = [];
    if (!e.salas.size) { b.y0 = b._y0; delete b._y0; bases.delete(b); return; }
    let ret = [[-b.hx, b.hx, -b.hz, b.hz]], topo = -1e9;
    for (const m of e.salas) {
      topo = Math.max(topo, m.y + (m.alt ?? ALT));
      const at = m.atras ?? 0, fora = ((m.fora ?? .7) - at) / 2, meia = ((m.fora ?? .7) + at) / 2;
      // a sala avança 70 cm para fora, para abrir a porta e a vitrine
      const a = m.x + m.s * fora - b.x, c = m.z + m.c * fora - b.z, u = a * b.c + c * b.s_, v = -a * b.s_ + c * b.c, reto = Math.abs(b.c * m.cos + b.s_ * m.sen) > .7, hu = reto ? m.w / 2 : m.prof / 2 + meia, hv = reto ? m.prof / 2 + meia : m.w / 2, vies = Math.abs(reto ? b.c * m.sen - b.s_ * m.cos : b.c * m.cos + b.s_ * m.sen), folga = vies > .063 ? vies : 0;      // parede um pouco torta: o corte cresce até caber a sala
      const [u0, u1, v0, v1] = [u - hu - folga * hv, u + hu + folga * hv, v - hv - folga * hu, v + hv + folga * hu], novo = [];
      for (const [a0, a1, c0, c1] of ret) {
        if (a1 <= u0 || a0 >= u1 || c1 <= v0 || c0 >= v1) { novo.push([a0, a1, c0, c1]); continue; }
        if (a0 < u0) novo.push([a0, u0, c0, c1]);
        if (a1 > u1) novo.push([u1, a1, c0, c1]);
        if (c0 < v0) novo.push([Math.max(a0, u0), Math.min(a1, u1), c0, v0]);
        if (c1 > v1) novo.push([Math.max(a0, u0), Math.min(a1, u1), v1, c1]);
      }
      ret = novo;
    }
    b.y0 = topo > b.y1 - .4 ? 1e6 : topo;            // prédio mais baixo que a sala: não sobra lasca de colisão
    const ang = Math.atan2(b.s_, b.c);
    for (const [a0, a1, c0, c1] of ret) if (a1 - a0 > .06 && c1 - c0 > .06) {
      const u = (a0 + a1) / 2, v = (c0 + c1) / 2, p = col.addBox(b.x + u * b.c - v * b.s_, b.z + u * b.s_ + v * b.c, (a1 - a0) / 2, (c1 - c0) / 2, ang, b._y0, Math.min(topo, b.y1), b.tag);
      p.recorte = true; e.pecas.push(p);
    }
  }
  function furar(m) {
    m.bases = [];
    const alvo = [], fora = m.fora ?? .7, at = m.atras ?? 0;
    col.query(m.x, m.z, Math.hypot(m.w, m.prof) / 2 + .3 + Math.max(fora, at), b => { if (b.t === 0 && !b.recorte && (b.tag === "bld" || b.tag === "parede") && (b._y0 ?? b.y0) < m.y + 2.4 && b.y1 > m.y + .4) alvo.push(b); });
    for (const b of alvo) {
      // só o que de fato entra no retângulo da sala
      const hw = m.w / 2 - .02, hp = m.prof / 2 + (fora + at) / 2 - .05, dentro = [-1, -.5, 0, .5, 1].some(i => [-1, -.5, 0, .5, 1].some(j => { const l = i * hw, f = j * hp + (fora - at) / 2 - .05, x = m.x + m.cos * l + m.s * f - b.x, z = m.z + m.sen * l + m.c * f - b.z; return Math.abs(x * b.c + z * b.s_) < b.hx + .05 && Math.abs(-x * b.s_ + z * b.c) < b.hz + .05; }))
        || (() => { const x = b.x - m.x, z = b.z - m.z, l = x * m.cos + z * m.sen, f = x * m.s + z * m.c, n = Math.max(b.hx, b.hz), ax = b.hx > b.hz ? [b.c, b.s_] : [-b.s_, b.c]; for (let k = -n; k <= n; k += .4) { const a = l + (ax[0] * m.cos + ax[1] * m.sen) * k, c = f + (ax[0] * m.s + ax[1] * m.c) * k; if (Math.abs(a) < hw && c > -m.prof / 2 - at && c < m.prof / 2 + fora - .1) return true; } return false; })();
      if (!dentro) continue;
      if (!bases.has(b)) { b._y0 = b.y0; bases.set(b, { salas: new Set(), pecas: [] }); }
      bases.get(b).salas.add(m); m.bases.push(b); refazer(b);
    }
  }

  // ---------------------------------------------------------------- produtos e cartazes: um atlas pintado, 4 × 3 quadros
  const QUADRO = { mercado: 0, farmacia: 1, tv: 2, roupa: 3, bar: 4, padaria: 5, calcado: 6, livros: 7, menu: 8, bebidas: 9, frutas: 10, painel: 11 };
  let matSala = null, matProd = null, matVidro = null;
  function atlas() {
    const c = document.createElement("canvas"); c.width = 2048; c.height = 1152;
    const g = c.getContext("2d"), LW = 512, LH = 384;
    let s = 77;
    const r = () => (s = s * 16807 % 2147483647) / 2147483647, um = l => l[r() * l.length | 0];
    const quadro = (n, fundo, f) => { g.save(); g.translate(n % 4 * LW, (n / 4 | 0) * LH); g.beginPath(); g.rect(0, 0, LW, LH); g.clip(); g.fillStyle = fundo; g.fillRect(0, 0, LW, LH); f(); g.restore(); };
    const prateleira = (y, cor = "#d9dcd8") => { g.fillStyle = cor; g.fillRect(0, y, LW, 9); g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(0, y + 9, LW, 6); for (let x = 8; x < LW; x += 46) { g.fillStyle = um(["#fff36b", "#fff", "#fff"]); g.fillRect(x, y + 1, 22, 7); g.fillStyle = "#b3202c"; g.fillRect(x + 3, y + 3, 13, 3); } };
    const CORES = ["#c8102e", "#0f5fa8", "#f2b705", "#1c8a4a", "#e8622c", "#f4f1e8", "#6b3fa0", "#0f8f8a", "#d8447a", "#4a2c1a"];
    const caixas = (y, h, minimo, maximo, cores) => { for (let x = 4; x < LW - 8;) { const w = minimo + r() * (maximo - minimo), a = h * (.62 + r() * .34), cor = um(cores), n = 1 + (r() * 3 | 0); for (let k = 0; k < n && x < LW - w; k++, x += w + 1.5) { g.fillStyle = cor; g.fillRect(x, y - a, w, a); g.fillStyle = "rgba(255,255,255,.20)"; g.fillRect(x, y - a, 2.5, a); g.fillStyle = "rgba(0,0,0,.22)"; g.fillRect(x + w - 2, y - a, 2, a); g.fillStyle = um(["#fff", "#ffe27a", "#1b1b1b", "#fff"]); g.fillRect(x + w * .14, y - a * .72, w * .7, a * .22); g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(x + w * .2, y - a * .38, w * .55, 2); } x += 3; } };
    const garrafas = (y, h, cores) => { for (let x = 8; x < LW - 14; x += 15 + r() * 3) { const cor = um(cores), a = h * (.8 + r() * .18); g.fillStyle = cor; g.fillRect(x, y - a * .66, 12, a * .66); g.beginPath(); g.moveTo(x, y - a * .64); g.quadraticCurveTo(x + 4, y - a * .8, x + 4, y - a); g.lineTo(x + 8, y - a); g.quadraticCurveTo(x + 8, y - a * .8, x + 12, y - a * .64); g.fill(); g.fillStyle = um(["#f4ecd4", "#fff", "#e6c25a"]); g.fillRect(x + 1, y - a * .46, 10, a * .24); g.fillStyle = "rgba(255,255,255,.32)"; g.fillRect(x + 1.5, y - a * .62, 1.8, a * .58); } };
    quadro(0, "#6f746f", () => { for (const y of [90, 182, 274, 370]) { caixas(y, 82, 14, 34, CORES); prateleira(y); } });
    quadro(1, "#e6ece9", () => { for (const y of [72, 146, 220, 294, 370]) { caixas(y, 62, 10, 26, ["#ffffff", "#dff0ea", "#0f7a4d", "#2f7fc4", "#f3f3f0", "#e87a3a", "#ffffff", "#c9dcec"]); prateleira(y, "#ffffff"); } });
    quadro(2, "#2a2e35", () => { for (const [x, y, w, h] of [[14, 20, 236, 138], [262, 20, 236, 138], [14, 178, 156, 92], [180, 178, 156, 92], [346, 178, 152, 92]]) { g.fillStyle = "#050608"; g.fillRect(x, y, w, h); const f = g.createLinearGradient(x, y, x + w, y + h), a = um([["#0b3d6b", "#38b6c9"], ["#5b1e5e", "#f08a4b"], ["#0f5132", "#b9d94a"], ["#0a1f4d", "#e84d6a"]]); f.addColorStop(0, a[0]); f.addColorStop(1, a[1]); g.fillStyle = f; g.fillRect(x + 4, y + 4, w - 8, h - 8); g.fillStyle = "rgba(255,255,255,.28)"; g.beginPath(); g.moveTo(x + 4, y + h * .72); g.quadraticCurveTo(x + w * .4, y + h * .3, x + w - 4, y + h * .66); g.lineTo(x + w - 4, y + h - 4); g.lineTo(x + 4, y + h - 4); g.fill(); g.fillStyle = "#ffe24a"; g.fillRect(x + w - 44, y + h - 24, 38, 18); g.fillStyle = "#b3202c"; g.fillRect(x + w - 40, y + h - 18, 28, 5); } for (let k = 0; k < 9; k++) { const x = 12 + k * 56; g.fillStyle = um(["#e9ebec", "#b9c0c4", "#2d3136"]); g.fillRect(x, 292, 46, 86); g.fillStyle = "#1a1d20"; g.beginPath(); g.arc(x + 23, 342, 16, 0, 7); g.fill(); g.fillStyle = "#6d8794"; g.beginPath(); g.arc(x + 23, 342, 11, 0, 7); g.fill(); g.fillStyle = "#4b5358"; g.fillRect(x + 5, 298, 36, 8); } });
    quadro(3, "#e9e3d8", () => { for (const y of [22, 206]) { g.fillStyle = "#8b9094"; g.fillRect(0, y, LW, 6); for (let x = 6; x < LW - 12; x += 13 + r() * 5) { const cor = um(["#1f2a44", "#c8102e", "#f4f1e8", "#7a8f6a", "#d9a441", "#4c86b8", "#2a2a2c", "#d98fa4", "#8a5a3c", "#eee"]), h = 112 + r() * 40; g.fillStyle = cor; g.beginPath(); g.moveTo(x, y + 26); g.lineTo(x + 8, y + 12); g.lineTo(x + 19, y + 26); g.lineTo(x + 20, y + h); g.lineTo(x - 1, y + h); g.fill(); g.fillStyle = "rgba(0,0,0,.20)"; g.fillRect(x + 14, y + 26, 5, h - 26); } } });
    quadro(4, "#3a2417", () => { for (const y of [120, 246, 372]) { garrafas(y, 104, ["#1f4a2a", "#7a3b12", "#c9a24a", "#e8e2d2", "#5a1420", "#2f5f7a", "#3f6b2a"]); g.fillStyle = "#8a5d38"; g.fillRect(0, y, LW, 10); } });
    quadro(5, "#f3e6cc", () => { for (const y of [118, 244, 370]) { for (let x = 10; x < LW - 40; x += 44) { const t = r() * 4 | 0; g.fillStyle = ["#c98a3f", "#d9a45a", "#8a4a22", "#e8c98a"][t]; g.beginPath(); g.ellipse(x + 20, y - 18, 20, 14, 0, 0, 7); g.fill(); g.fillStyle = ["#e8b870", "#f0cf92", "#f4e6d6", "#c8102e"][t]; g.beginPath(); g.ellipse(x + 18, y - 24, 12, 6, 0, 0, 7); g.fill(); } g.fillStyle = "#e9e9e6"; g.fillRect(0, y - 4, LW, 8); g.fillStyle = "rgba(0,0,0,.15)"; g.fillRect(0, y + 4, LW, 5); } });
    quadro(6, "#d8cbb8", () => { for (const y of [88, 182, 276, 370]) { for (let x = 12; x < LW - 50; x += 58) { const cor = um(["#1b1b1d", "#8a5a3c", "#f4f1e8", "#c8102e", "#274b8f", "#d9a441"]); for (const o of [0, 9]) { g.fillStyle = cor; g.beginPath(); g.moveTo(x + o, y - 24); g.quadraticCurveTo(x + 14 + o, y - 26, x + 20 + o, y - 14); g.lineTo(x + 40 + o, y - 7); g.lineTo(x + 40 + o, y); g.lineTo(x + o, y); g.fill(); g.fillStyle = "#fff"; g.fillRect(x + o, y - 3, 40, 3); } } prateleira(y, "#a98a66"); } });
    quadro(7, "#5b3b28", () => { for (const y of [90, 182, 274, 370]) { caixas(y, 80, 7, 15, CORES); g.fillStyle = "#8a6242"; g.fillRect(0, y, LW, 10); } });
    quadro(8, "#1e2a26", () => { g.fillStyle = "#f4ecd4"; g.font = "700 40px Georgia,serif"; g.textAlign = "center"; g.fillText("CARDÁPIO", 256, 56); g.font = "600 25px Arial"; g.textAlign = "left"; ["Prato do dia", "Tainha na brasa", "Pastel de berbigão", "Camarão à milanesa", "Porção de fritas", "Caldo de cana", "Café coado"].forEach((t, i) => { g.fillStyle = "#f4ecd4"; g.fillText(t, 40, 110 + i * 39); g.fillStyle = "#f2c94c"; g.fillText("R$ " + [38, 72, 14, 64, 28, 12, 7][i], 392, 110 + i * 39); }); });
    quadro(9, "#dfeaf0", () => { for (const y of [94, 188, 282, 374]) { garrafas(y, 82, ["#c8102e", "#1c8a4a", "#0f5fa8", "#f2b705", "#e8622c", "#f4f4f4", "#111"]); g.fillStyle = "#b9c6cc"; g.fillRect(0, y, LW, 7); } for (const x of [0, 168, 338, 504]) { g.fillStyle = "#2b3034"; g.fillRect(x, 0, 8, LH); } g.fillStyle = "rgba(255,255,255,.16)"; g.beginPath(); g.moveTo(40, 0); g.lineTo(110, 0); g.lineTo(20, LH); g.lineTo(0, LH); g.lineTo(0, 120); g.fill(); });
    quadro(10, "#6b4a2c", () => { const f = ["#d9302a", "#f2a52a", "#7fae3a", "#f2d32a", "#8a3a7a", "#e8622c"]; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = i * 128 + 5, y = j * 128 + 5; g.fillStyle = "#3a2616"; g.fillRect(x, y, 118, 118); const cor = f[(i * 5 + j * 2) % 6]; for (let k = 0; k < 46; k++) { const a = x + 13 + r() * 92, b = y + 13 + r() * 92; g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.arc(a + 1.5, b + 2.5, 11, 0, 7); g.fill(); g.fillStyle = cor; g.beginPath(); g.arc(a, b, 11, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,.32)"; g.beginPath(); g.arc(a - 3, b - 4, 3.4, 0, 7); g.fill(); } } });
    quadro(11, "#17324f", () => { const f = g.createLinearGradient(0, 0, LW, LH); f.addColorStop(0, "#0e2238"); f.addColorStop(1, "#2f6d8f"); g.fillStyle = f; g.fillRect(0, 0, LW, LH); g.fillStyle = "#c9a24a"; g.fillRect(30, 300, 200, 6); g.fillStyle = "#e9c46a"; g.beginPath(); g.arc(380, 120, 54, 0, 7); g.fill(); g.fillStyle = "#10263c"; g.beginPath(); g.moveTo(0, 270); g.quadraticCurveTo(130, 170, 250, 250); g.quadraticCurveTo(380, 160, 512, 240); g.lineTo(512, 384); g.lineTo(0, 384); g.fill(); g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 5; for (const y of [310, 336]) { g.beginPath(); g.moveTo(40, y); g.bezierCurveTo(150, y - 24, 260, y + 24, 470, y); g.stroke(); } });
    return c;
  }
  function materiais() {
    if (matSala) return;
    // luz própria da sala: o prédio faz sombra lá dentro, então cada cor soma um pouco de brilho
    const luz = (m, k, com) => { m.onBeforeCompile = p => { p.fragmentShader = p.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * ${k.toFixed(2)};`).replace("vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;", "totalEmissiveRadiance *= 1. - smoothstep(.04, .4, dot(reflectedLight.directDiffuse, vec3(.333)) / max(.02, dot(diffuseColor.rgb, vec3(.333)))); vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;"); }; m.customProgramCacheKey = () => "terreo" + com + k; return m; };
    matSala = luz(new T.StandardMaterial({ vertexColors: true, roughness: .72, metalness: .02 }), .5, "a");
    const tex = L.textura(atlas(), { mapa: true });
    matProd = luz(new T.StandardMaterial({ map: tex, roughness: .7, metalness: 0 }), .6, "b");
  }

  // ---------------------------------------------------------------- mobiliar
  const CLARO = 0xefeae0, MAD = 0x8a6242, MADE = 0x5e4029, MET = 0x59636b, PRETO = 0x22262b, VERDE = 0x3f6b39, BRANCO = 0xf6f4ee;
  function mobiliar(m) {
    const { q } = m, K = window.MTACidadeKit, W = m.w / 2, D = m.prof / 2, n0 = K.points.length, r0 = K.world.rooms.length, p0 = K.places.length;
    const b = K.place({ id: "ilha-terreo-" + q.k, name: q.nome === "Edifício" ? "Edifício" : q.nome, street: "", yaw: Math.atan2(q.nx, q.nz), interno: true, x: m.x, z: m.z, y: m.y, w: m.w, d: m.prof }), { box, slab, label, room, pos, shape } = b, { world } = K;
    const cor = parseInt(L.corDe(q)[0].slice(1), 16), vivo = parseInt(L.corDe(q)[1].replace(/^#(.)(.)(.)$/, "#$1$1$2$2$3$3").slice(1), 16), sorte = k => { const v = Math.sin(q.k * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
    const PP = [], PN = [], PU = [], PX = [];
    /** Quadro do atlas numa parede ou prateleira; giro 0 olha para a porta (+z), em quartos de volta. rep: repetições na largura. */
    const foto = (qual, lx, ly, lz, w, h, giro = 0, rep = 1) => {
      const a = giro * Math.PI / 2, ux = Math.cos(a), uz = -Math.sin(a), nx = Math.sin(a), nz = Math.cos(a), i = QUADRO[qual], u0 = i % 4 / 4, v1 = 1 - (i / 4 | 0) / 3;
      for (let k = 0; k < rep; k++) {
        const x0 = -w / 2 + w * k / rep, x1 = x0 + w / rep, o = PP.length / 3;
        for (const [x, y] of [[x0, -h / 2], [x1, -h / 2], [x1, h / 2], [x0, h / 2]]) { const p = pos(lx + ux * x, lz + uz * x, ly + y); PP.push(p.x - m.x, p.y - m.y, p.z - m.z); PN.push(nx * m.c + nz * m.s, 0, -nx * m.s + nz * m.c); }
        PU.push(u0 + .003, v1 - 1 / 3 + .004, u0 + .247, v1 - 1 / 3 + .004, u0 + .247, v1 - .004, u0 + .003, v1 - .004);
        PX.push(o, o + 1, o + 2, o, o + 2, o + 3);
      }
    };
    const piso = { hospital: 0xdfe8e6, banco: 0xb9bab5, bar: 0x6e4c34, restaurante: 0x9d7551, casa: 0xa97c52, cafe: 0xab8660, academia: 0x33373b, predio: 0xb3a58c, hotel: 0xcbbb9e, farmacia: 0xe4e8e5, mercado: 0xd4d2ca, loja: 0xcfc8ba }[q.cat] ?? 0xc4bfb3, parede = { bar: 0x7a4a34, restaurante: 0xe8d3b0, cafe: 0xe6d6bd, academia: 0x4a4f55, predio: 0xe5dccb, casa: 0xf3ead8 }[q.cat] ?? CLARO, lar = q.cat === "casa";
    const pontos = [], ponto = (lx, lz, texto, use) => pontos.push({ ...pos(lx, lz), range: 1.6, rise: 1.2, label: texto, use });
    const gente = (k, lx, lz, giro = 0, o = {}) => { m.gente.push([q.k * 7 + k, lx, lz, giro, o]); };
    const solidos = m.mesas = [];
    const semCasca = m.igreja && q.cat !== "igreja" && q.cat !== "feira" && !q.museu && !q.tema;
    if (m.igreja) {
      const g = m.igreja, H = m.alt, CAL = g.fundos ? 0xf1e3bd : g.parede !== undefined && q.cat !== "igreja" ? 0xf3ecdc : 0xf6f1e6, IG = q.cat === "igreja", PEDRA = g.fundos || /^(galeria|evento|reparticao)$/.test(q.tema), PISO = IG ? 0x9a6a46 : g.fundos ? 0xb9b2a2 : PEDRA ? 0xc6c1b5 : 0xa9794f, P2 = g.pw / 2, TU = m.tunel, FC = g.face - g.dentro - .04, LB = g.bloco ? g.bloco / 2 : W;
      slab(0, 0, W * 2, D * 2, 0, PISO, .3); slab(0, D + TU / 2, g.pw, TU + .2, .005, 0xb9b0a0, .3);
      for (let z = -D + .5; z < D; z += PEDRA ? 1.2 : .5) box(0, .003, z, W * 2, .006, .014, PEDRA ? 0x8f897b : MADE);
      if (PEDRA && !g.fundos) for (let x = -W + 1.2; x < W; x += 1.2) box(x, .003, 0, .014, .006, D * 2, 0x8f897b);
      for (const l of [-1, 1]) { box(l * (W - .05), H / 2, 0, .1, H, D * 2, CAL, true); const a = LB - P2; if (a > .05) box(l * (P2 + a / 2), H / 2, D + FC / 2, a, H, FC, CAL, true); if (LB < W) box(l * (LB + W) / 2, H / 2, D - .05, W - LB, H, .1, CAL, true); box(l * (P2 + .1), g.ph / 2, D - .04, .22, g.ph, .1, g.friso); box(l * (P2 - .05), g.ph / 2, D - g.pw / 4, .07, g.ph - .1, g.pw / 2 - .1, MADE); }
      box(0, (H + g.ph) / 2, D + FC / 2, g.pw, H - g.ph, FC, CAL); box(0, g.ph + .1, D - .04, g.pw + .5, .22, .1, g.friso);
      if (g.fundos) { for (const l of [-1, 1]) { box(l * (P2 + (W - P2) / 2), H / 2, -D + .05, W - P2, H, .1, CAL, true); box(l * (P2 + .1), g.ph / 2, -D + .12, .22, g.ph, .1, g.friso); } box(0, (H + g.ph) / 2, -D + .05, g.pw, H - g.ph, .1, CAL); slab(0, -D - .5, g.pw, 1.1, .005, 0xb9b0a0, .3); } else box(0, H / 2, -D + .05, W * 2, H, .1, CAL, true);
      box(0, H - .04, 0, W * 2, .08, D * 2, IG ? MAD : 0xf4f2ec);
      room(0, 0, W * 2, D * 2, 0, H);
      if (IG) altar({ box, slab, gente, ponto, world, W, D, H, friso: g.friso, coro: H > 5.6 && W > 2.6 });
      else if (g.fundos) alaDoMercado({ q, box, label, gente, ponto, world, W, D, H, foto, vao: g.pw, patio: g.patio2, slab });
      else if (q.tema) TEMAS[q.tema]({ q, box, shape, label, gente, ponto, world, W, D, H, foto, sorte });
      else if (q.museu) museu({ q, box, shape, label, gente, ponto, world, W, D, H, foto, sorte, friso: g.friso });
      else { box(0, H - .2, 0, .2, .2, D * 2, MADE); }
    }
    if (!m.igreja) {
    // casca: piso com juntas, paredes, forro com luminárias
    slab(0, 0, W * 2, D * 2, 0, piso, .3);
    const juntaCor = ["bar", "restaurante", "cafe", "casa"].includes(q.cat) ? [.32, MADE] : [1.2, 0xa9a69c];
    for (let z = -D + juntaCor[0]; z < D; z += juntaCor[0]) box(0, .003, z, W * 2, .006, .014, juntaCor[1]);
    if (juntaCor[0] > 1) for (let x = -W + 1.2; x < W; x += 1.2) box(x, .003, 0, .014, .006, D * 2, juntaCor[1]);
    for (const l of [-1, 1]) { box(l * (W - .05), ALT / 2, 0, .1, ALT, D * 2, parede, true); box(l * (W - .11), .06, 0, .03, .12, D * 2, MET); }
    box(0, ALT / 2, -D + .05, W * 2, ALT, .1, parede, true); box(0, .06, -D + .11, W * 2, .12, .03, MET);
    box(0, ALT - .04, 0, W * 2, .08, D * 2, q.cat === "bar" ? 0x3a2c22 : 0xf4f2ec);
    if (!lar) for (let x = -W + 1.5; x < W - .8; x += 2.6) for (let z = -D + 1.5; z < D - .6; z += 2.6) box(x, ALT - .09, z, .6, .03, .6, 0xfffdf2);
    // frente de vidro com porta de correr aberta
    const vao = Math.min(2.3, W * 1.05);
    if (lar) window.MTAIlhaCasas.fachada({ q, W, D, ALT, box, label });
    else if (m.sobrado) {      // porta de madeira de duas folhas, moldura branca e janelas por dentro
      const pw = .74, folha = [0x345a46, 0x5b3a26, 0x2f4a63, 0x6b2a2a][q.k % 4], RV = 0xf7f4ec;
      for (const l of [-1, 1]) {
        const larg = W - pw, cx = l * (pw + larg / 2); box(cx, ALT / 2, D - .24, larg, ALT, .12, parede, true); box(cx, .06, D - .32, larg, .12, .03, MADE);
        if (larg > 1.3) { box(cx, 1.55, D - .31, 1.1, 1.5, .03, RV); box(cx, 1.55, D - .325, .94, 1.34, .02, 0xcfe0ea); for (const y of [1.2, 1.6, 2]) box(cx, y, D - .34, .94, .03, .02, RV); box(cx, 1.55, D - .34, .04, 1.34, .02, RV); }
        box(l * (pw + .1), 1.3, D + .05, .2, 2.62, .16, RV); box(l * (pw - .03), 1.22, D - .62, .05, 2.4, .7, folha); for (const y of [.7, 1.75]) box(l * (pw - .06), y, D - .62, .02, .75, .46, 0x1f2a24);
      }
      box(0, 2.72, D + .05, pw * 2 + .4, .24, .16, RV); box(0, 2.88, D + .08, pw * 2 + .62, .08, .26, RV); box(0, 2.72, D - .24, pw * 2, ALT - 2.48, .12, parede); box(0, .01, D - .1, pw * 2, .03, .8, 0xb9b0a0);
    }
    else for (const l of [-1, 1]) {
      const larg = W - vao / 2, cx = l * (vao / 2 + larg / 2);
      if (larg > .12) { box(cx, .2, D - .06, larg, .4, .14, cor, true); box(cx, .4 + (VAO - .4) / 2, D - .06, larg, VAO - .4, .03, null, true); for (let x = 0; x <= larg; x += Math.max(1.1, larg / 2)) box(l * (vao / 2 + x), VAO / 2 + .1, D - .06, .06, VAO - .2, .09, MET); }
      box(l * (vao / 2 + .5), VAO / 2, D - .2, .9, VAO - .1, .025, null); box(l * (vao / 2 + .06), VAO / 2, D - .2, .05, VAO - .1, .05, MET);
      box(l * (W - .03), ALT / 2, D - .06, .1, ALT, .2, cor);
    }
    if (!lar && !m.sobrado) box(0, (VAO + ALT) / 2, D - .06, W * 2, ALT - VAO, .18, cor); if (!lar && !m.sobrado) { box(0, VAO + .01, D - .2, vao + 2, .06, .1, MET);
    box(0, .012, D - .75, Math.min(1.8, vao), .02, 1, PRETO); }                   // capacho
    room(0, 0, W * 2, D * 2, 0, ALT);
    if (q.nome !== "Edifício" && !lar) label(q.nome.toUpperCase().slice(0, 30), 0, ALT - .42, -D + .13, Math.min(W * 1.7, .8 + q.nome.length * .2), .36);
    }
    if (!m.igreja || semCasca) {

    const balcao = (lx, lz, larg, prof = .6, c = cor) => { box(lx, .5, lz, larg, 1, prof, c, true); box(lx, 1.02, lz, larg + .08, .05, prof + .1, 0xe9e6de); box(lx, .08, lz + prof / 2 + .01, larg, .12, .02, PRETO); };
    const caixa = (lx, lz) => { box(lx, 1.17, lz, .34, .24, .06, PRETO); box(lx, 1.06, lz + .02, .12, .1, .1, MET); box(lx + .34, 1.07, lz, .14, .06, .2, 0x3a7ca5); };
    const mesa = (lx, lz, c = MAD) => { box(lx, .72, lz, .72, .045, .72, c); box(lx, .36, lz, .07, .7, .07, MET); box(lx, .02, lz, .42, .03, .42, MET); box(lx, .77, lz, .09, .06, .09, 0xf4ecd4); for (const l of [-1, 1]) { box(lx + l * .68, .45, lz, .4, .05, .4, c); box(lx + l * .87, .72, lz, .04, .5, .4, c); for (const [a, e] of [[-.16, -.16], [.16, -.16], [-.16, .16], [.16, .16]]) box(lx + l * .68 + a, .22, lz + e, .035, .44, .035, MET); } world.colliders?.addBox; const p = pos(lx, lz); solidos.push([p.x, p.z]); };
    const vaso = (lx, lz) => { box(lx, .22, lz, .38, .44, .38, 0xd9d2c4, true); shape("sphere", lx, .85, lz, .62, .95, .62, VERDE); shape("sphere", lx + .1, 1.15, lz, .4, .6, .4, 0x557f45); };
    const paga = (preco, vida, msg) => () => { const s = world.save; if (s.money < preco) { world.notify("Saldo insuficiente.", 2.2); return; } s.money -= preco; world.player.health = Math.min(100, world.player.health + vida); world.saveProfile(); world.notify(`${msg} · R$ ${preco}`, 2.6); };
    /** Gôndola de dois lados, ao longo de z. */
    const gondola = (x, z, comp, qual, alta = 1.55) => { box(x, .1, z, .82, .2, comp, MET, true); box(x, alta / 2, z, .1, alta, comp, 0xd7dad7, true); for (const l of [-1, 1]) { foto(qual, x + l * .37, alta / 2 + .1, z, comp, alta - .2, l, Math.max(1, Math.round(comp / 2.2))); for (const h of [.2, .62, 1.05]) box(x + l * .22, h, z, .34, .03, comp, 0xc9cdca); } box(x, alta + .02, z, .84, .05, comp, cor); for (const e of [-1, 1]) box(x, alta / 2, z + e * comp / 2, .8, alta, .04, 0xe6e8e5); };
    /** Estante rasa encostada na parede lateral (l) ou do fundo (l = 0). */
    const estante = (l, a, comp, qual, alta = 2.05) => { if (l) { box(l * (W - .28), alta / 2, a, .36, alta, comp, 0xdfe1dd, true); foto(qual, l * (W - .47), alta / 2 + .05, a, comp - .06, alta - .16, -l, Math.max(1, Math.round(comp / 2.4))); box(l * (W - .3), alta + .07, a, .42, .14, comp, cor); } else { box(a, alta / 2, -D + .28, comp, alta, .36, 0xdfe1dd, true); foto(qual, a, alta / 2 + .05, -D + .47, comp - .06, alta - .16, 0, Math.max(1, Math.round(comp / 2.4))); box(a, alta + .07, -D + .3, comp, .14, .42, cor); } };
    const poltrona = (lx, lz, l, c = 0x6a5648) => { box(lx, .24, lz, .8, .28, .8, c, true); box(lx + l * .34, .55, lz, .16, .5, .8, c); for (const e of [-1, 1]) box(lx, .42, lz + e * .36, .8, .16, .12, c); };
    const F = D - 1.5, T0 = -D + 1.55;      // começo e fim da área livre
    const nome = q.nome.toLowerCase(), eletro = /koerich|havan|magazine|casas bahia|colombo|eletro|celular|info|digital|tech/.test(nome), roupa = /moda|roupa|boutique|renner|c&a|riachuelo|surf|wear|confec|hering|fashion|modas|jeans|store/.test(nome), pes = /cal[cç]ad|sapat|havaianas|tenis|tênis|arezzo/.test(nome), livro = /livr|papel|copi|gr[aá]fic|xerox/.test(nome), pao = /padar|panif|confeit|doce|caf[eé]|bolo/.test(nome);
    if (lar) window.MTAIlhaCasas.mobiliar({ q, W, D, ALT, box, shape, foto, gente, ponto, world, vaso, mesa, sorte, d: () => d });
    else if (q.cat === "banco") {
      const n = Math.min(4, Math.max(2, Math.floor((D * 2 - 3) / 1.1)));
      for (let i = 0; i < n; i++) { const z = D - 1.7 - i * 1.1; box(-W + .42, .8, z, .62, 1.6, .86, 0xd5d9dc, true); box(-W + .74, 1.2, z, .03, .34, .46, 0x4aa3d0); box(-W + .76, .88, z, .12, .05, .5, MET); box(-W + .74, 1.52, z, .03, .14, .8, cor); box(-W + .5, .8, z + .54, .5, 1.5, .03, 0xb9c9d1); }
      label("CAIXA ELETRÔNICO", -W + .13, 2.05, D - 1.7 - (n - 1) * .55, Math.min(3, n), .26, Math.PI / 2);
      balcao(W * .12, T0 + .5, W * 1.45); for (let x = -W * .5; x <= W * .8; x += 1.5) { box(x, 1.5, T0 + .5, .03, .9, .55, 0xa9c4d2); caixa(x + .7, T0 + .4); }
      foto("painel", W * .12, 1.9, -D + .12, Math.min(3.4, W * 1.2), 1.1);
      for (let i = 0; i < Math.min(4, D); i++) { box(W - .55, .42, D - 1.6 - i * .72, .5, .07, .56, cor, true); box(W - .3, .7, D - 1.6 - i * .72, .06, .5, .56, cor); }
      if (W > 3.4) for (let i = 0; i < 3; i++) { box(-W * .2 + i * 1.1, .48, .2, .06, .95, .06, MET); if (i < 2) box(-W * .2 + .55 + i * 1.1, .9, .2, 1.1, .05, .02, cor); }
      gente(1, W * .1, T0 - .15, 0, { shirt: cor }); if (W > 4) gente(2, W * .55, T0 - .15, 0, { shirt: BRANCO }); gente(3, -W + 1.45, D - 1.7, -Math.PI / 2);
      ponto(-W + 1.35, D - 1.7 - (n - 1) * 1.1 + .3, "Caixa eletrônico · " + q.nome, () => { const s = world.save, dia = new Date().toDateString(), c = (s.ilhaBancos ??= {}); if (c[q.nome] !== dia) { c[q.nome] = dia; s.money += 150; world.saveProfile(); world.notify("Rendimento do dia creditado · R$ 150", 2.8); } world.bank({ name: q.nome }); });
    } else if (["restaurante", "bar", "cafe"].includes(q.cat)) {
      balcao(-W * .12, T0 + .55, W * 1.5, .6, q.cat === "bar" ? MADE : cor);
      if (q.cat === "bar") foto("bar", -W * .12, 1.75, -D + .13, W * 1.45, 1.45, 0, Math.max(1, Math.round(W * .7))); else if (q.cat === "cafe" || pao) { foto("padaria", -W * .3, 1.75, -D + .13, W * 1.05, 1.1, 0, Math.max(1, Math.round(W * .5))); foto("menu", W * .5, 1.8, -D + .13, Math.min(1.6, W * .7), 1.15); foto("padaria", -W * .12, .55, T0 + .87, W * 1.3, .72, 0, Math.max(1, Math.round(W * .6))); } else { foto("menu", -W * .35, 1.8, -D + .13, Math.min(1.9, W * .8), 1.25); box(W * .45, 1.55, -D + .16, W * .7, .9, .12, 0x2a2420); box(W * .45, 1.45, -D + .24, W * .62, .05, .1, 0xffb15c); }
      caixa(W * .42, T0 + .5); foto("bebidas", W - .52, 1, T0 + .2, 1, 1.9, -1); box(W - .3, 1, T0 + .2, .42, 2, 1.04, PRETO, true);
      if (q.cat === "bar") for (let x = -W * .75; x < W * .55; x += .85) { box(x, .72, T0 + 1.2, .34, .06, .34, 0x7c1f22); box(x, .36, T0 + 1.2, .05, .72, .05, MET); box(x, .02, T0 + 1.2, .34, .03, .34, MET); }
      // movimento pela hora: bar à noite, restaurante no almoço e no jantar, café de manhã e à tarde
      const hora = d?.hours ?? 13, entre = (a, b) => a < b ? hora >= a && hora < b : hora >= a || hora < b, pico = q.cat === "bar" ? entre(17.5, 2) : q.cat === "cafe" ? entre(7, 10) || entre(15, 18) : entre(11.5, 14.5) || entre(19, 22.5), morto = q.cat === "bar" ? entre(4, 11) : entre(0, 6);
      const cheio = pico ? .72 : morto ? .06 : .24, lota = pico ? 9 : 4;
      let k = 0; const m0 = T0 + (q.cat === "bar" ? 2.5 : 2.2);
      for (let z = m0; z < D - 1.1; z += 1.75) for (let x = -W + 1.25; x < W - 1.1; x += 2.35) { if (Math.abs(x) < .55 && W > 2.6) continue; mesa(x, z, q.cat === "cafe" ? 0xb98a5a : MAD); for (const l of [1, -1]) if (sorte(k++) < cheio && m.gente.length < lota) gente(10 + k, x + l * .68, z, -l * Math.PI / 2, { sentado: true }); }
      for (let x = -W + 1.25; x < W; x += 2.35) { box(x, ALT - .4, 0, .02, .75, .02, PRETO); shape("sphere", x, ALT - .82, 0, .3, .2, .3, 0xffe2a8); }
      gente(1, -W * .2, T0 - .1, 0, { shirt: cor });
      const c = { bar: [18, 14, "Porção de berbigão e chope"], cafe: [12, 12, "Café com pão de queijo"], restaurante: [38, 45, "Prato do dia servido"] }[q.cat];
      ponto(-W * .12, T0 + 1.35, `Pedir · ${c[2]} · R$ ${c[0]}`, paga(...c));
    } else if (["mercado", "loja", "farmacia", "shopping"].includes(q.cat)) {
      const merc = q.cat === "mercado", far = q.cat === "farmacia", par = merc ? "mercado" : far ? "farmacia" : eletro ? "tv" : roupa ? "roupa" : pes ? "calcado" : livro ? "livros" : pao ? "padaria" : ["mercado", "roupa", "calcado", "livros"][q.k % 4];
      const comp = D * 2 - 2.6;
      estante(-1, -.35, comp, par); if (merc) { box(W - .32, 1.05, -.35, .5, 2.1, comp, PRETO, true); foto("bebidas", W - .58, 1.05, -.35, comp - .06, 1.95, -1, Math.max(1, Math.round(comp / 2))); } else estante(1, -.6, comp - .5, eletro ? "tv" : par);
      const meio = 2 * W - 1.9, filas = Math.max(0, Math.floor((meio - .9) / (merc ? 1.95 : 2.2))), L0 = D * 2 - (far ? 4.6 : 4.2);
      if (L0 > 1.2) for (let i = 0; i < filas; i++) {
        const x = (i - (filas - 1) / 2) * (meio / Math.max(1, filas)) || 0;
        if (eletro) for (let z = -L0 / 2 - .2; z < L0 / 2 - .4; z += 1.05) { const t = (i * 3 + (z * 2 | 0) + 9) % 3; if (t === 0) { box(x, .9, z, .72, 1.8, .7, 0xdadedf, true); box(x + .1, 1.05, z + .36, .04, .7, .03, MET); box(x, 1.25, z + .355, .7, .02, .01, MET); } else if (t === 1) { box(x, .44, z, .62, .86, .62, BRANCO, true); shape("cylinder", x, .46, z + .32, .4, .02, .4, 0x33424c, 0, Math.PI / 2); box(x, .82, z + .32, .5, .06, .02, MET); } else { box(x, .44, z, .74, .88, .6, 0x2c3034, true); box(x, .9, z, .76, .03, .62, PRETO); for (const [a, e] of [[-.18, -.14], [.18, -.14], [-.18, .14], [.18, .14]]) box(x + a, .925, z + e, .18, .02, .18, MET); } box(x, 1.92 - (t ? .82 : 0), z + .33, .2, .12, .01, 0xffe24a); }
        else if (roupa) for (let z = -L0 / 2 + .4; z < L0 / 2; z += 1.9) { box(x, 1.35, z, .05, .05, 1.5, MET); for (const e of [-.72, .72]) box(x, .67, z + e, .05, 1.35, .05, MET, true); for (let k = 0; k < 13; k++) box(x, .92, z - .64 + k * .107, .5, .8, .05, [0x1f2a44, 0xc8102e, 0xf4f1e8, 0x7a8f6a, 0xd9a441, 0x4c86b8, 0x2a2a2c, 0xd98fa4][(k * 3 + i + q.k) % 8]); }
        else gondola(x, -.35, L0, par, far ? 1.35 : 1.55);
      }
      if (merc) { box(-W * .25, .42, D - 1.25, Math.min(2.4, W * .7), .84, .8, 0x6b4a2c, true); foto("frutas", -W * .25, .62, D - .84, Math.min(2.4, W * .7), .4); }
      const bx = W - Math.min(1.9, W * .55), bz = far ? T0 + .5 : D - 1.75;
      if (far) balcao(0, bz, W * 1.5); else balcao(bx, bz, Math.min(2.2, W * .8), .55);
      caixa(far ? W * .3 : bx, bz); gente(1, far ? W * .2 : bx, bz - .62, 0, { shirt: cor }); if (W > 3.2) gente(2, -W + 1.35, -D * .2, -Math.PI / 2);
      if (far) foto("farmacia", 0, 1.55, -D + .13, W * 1.7, 1.75, 0, Math.max(1, Math.round(W * .7))); else estante(0, 0, W * 2 - 1.2, eletro ? "tv" : par);
      const c = merc ? [22, 25, "Compras do mercado"] : far ? [28, 50, "Remédio e curativo"] : [45, 5, "Compra feita"];
      ponto(far ? 0 : bx, bz + .8, `Comprar · R$ ${c[0]}`, paga(...c));
    } else if (q.cat === "academia") {
      box(-W + .13, 1.4, -.3, .03, 1.9, D * 2 - 2.2, 0xa9bcc6);                 // espelho
      for (let z = T0 + .4; z < D - 1.6; z += 1.15) { const x = W - 1.2; box(x, .14, z, 1.75, .16, .72, PRETO, true); box(x + .75, .8, z, .06, 1.2, .06, MET); box(x + .72, 1.35, z, .1, .28, .6, 0x2f8fc4); for (const e of [-.34, .34]) box(x + .35, 1, z + e, .85, .05, .05, MET); }
      for (let i = 0; i < Math.floor(W * 2 - 2); i++) for (const h of [.35, .7, 1.05]) { const x = -W + 1 + i; box(x, h, -D + .45, .1, .1, .34, MET); for (const e of [-.13, .13]) box(x, h, -D + .45 + e, .22, .22, .1, i % 3 ? PRETO : cor); } for (const h of [.27, .62, .97]) box(0, h, -D + .42, W * 2 - 1.2, .05, .45, MET);
      for (let z = T0 + 1.4; z < D - 2; z += 2.2) { const x = -W + 1.6; box(x, .44, z, .32, .1, 1.25, 0x9c1f24, true); for (const e of [-.5, .5]) box(x, .2, z + e, .3, .4, .06, MET); for (const e of [-.6, .6]) box(x + e, .75, z - .55, .06, 1.5, .06, MET); box(x, 1.2, z - .55, 1.9, .04, .04, 0xd5d9dc); for (const e of [-.8, .8]) shape("cylinder", x + e, 1.2, z - .55, .44, .09, .44, PRETO, 0, 0, Math.PI / 2); }
      balcao(Math.min(W - 1.2, W * .45), D - 1.5, 1.6); caixa(W * .4, D - 1.55); gente(1, W * .42, D - 2.1, 0, { shirt: cor }); gente(2, -W + 2.6, T0 + 1.5, -Math.PI / 2, { shirt: vivo });
      ponto(-W + 2.5, T0 + 2.4, "Treinar", () => { world.player.health = 100; world.notify("Treino feito. Vida cheia.", 2.5); });
    } else if (q.cat === "policia" || q.cat === "bombeiros") {
      balcao(0, T0 + .7, W * 1.35, .6, 0x2b3a52); caixa(-W * .3, T0 + .65); foto("painel", 0, 1.85, -D + .12, Math.min(2.6, W), 1); gente(1, 0, T0 + .05, 0, { shirt: q.cat === "policia" ? 0x2f3c33 : 0x9c2b22 });
      for (let i = 0; i < Math.min(5, D * 1.4); i++) box(-W + .5, .42, D - 1.4 - i * .7, .5, .08, .58, 0x35506e, true); vaso(W - .5, D - .9);
      ponto(0, T0 + 1.5, "Falar com o plantão", () => { const p = d.police, n = p?.level ?? 0; if (!n) { world.notify("Tudo tranquilo por aqui, segue o baile.", 2.6); return; } const v = n * 120; if (world.save.money < v) { world.notify(`A fiança custa R$ ${v}.`, 2.6); return; } world.save.money -= v; p.clear?.(); world.saveProfile(); world.notify(`Fiança paga · R$ ${v}`, 2.8); });
    } else if (q.cat === "hospital") {
      // recepção, espera, triagem e leitos com cortina
      const AG = 0x9ed0c8, bx = W * .3, larg = Math.min(4.6, W * .95);
      balcao(bx, T0 + .55, larg, .65, 0x2f8f86); caixa(bx - .6, T0 + .5); caixa(bx + .9, T0 + .5); gente(1, bx - .4, T0 - .1, 0, { shirt: BRANCO }); if (W > 3.4) gente(2, bx + 1.1, T0 - .1, 0, { shirt: AG });
      label("RECEPÇÃO", bx, 2.2, -D + .13, Math.min(2.6, larg), .3); box(bx - larg / 2 - .2, 1.9, -D + .13, .12, .5, .03, 0xc8322a); box(bx - larg / 2 - .2, 1.9, -D + .13, .5, .12, .03, 0xc8322a);
      for (let f = 0; f < 2; f++) for (let i = 0; i < Math.min(5, Math.floor(W * .8 / .62)); i++) { const x = W - .7 - i * .62, z = D - 1.5 - f * 1.5; if (x < 1.5) break; box(x, .43, z, .54, .06, .5, 0x3f7fa6, true); box(x, .72, z + .24, .54, .5, .05, 0x3f7fa6); box(x, .2, z, .05, .4, .05, MET); if ((i + f) % 3 === 1) gente(20 + f * 5 + i, x, z, Math.PI, { sentado: true }); }
      const n = Math.max(1, Math.min(4, Math.floor((D * 2 - 4.2) / 2.4)));
      for (let i = 0; i < n; i++) {
        const z = -D + 1.5 + i * 2.4, x = -W + 1.25;
        box(x, .52, z, 2, .14, .9, BRANCO, true); box(x, .3, z, 1.9, .08, .8, MET); for (const a of [-.9, .9]) for (const e of [-.38, .38]) box(x + a, .15, z + e, .05, .3, .05, MET);
        box(x - .75, .65, z, .42, .12, .6, 0xe3ecee); box(x + .3, .61, z, 1.3, .05, .92, AG); box(x - 1, .8, z, .05, .6, .9, 0xc9d2d4);
        box(x - .85, 1.05, z + .75, .04, 2.1, .04, MET); box(x - .85, 1.95, z + .75, .16, .3, .1, 0xdff0f4); box(-W + .14, 1.65, z, .06, .4, .55, PRETO); box(-W + .175, 1.65, z, .01, .3, .45, 0x2aa86a);
        box(x + .1, 1.45, z + 1.2, 2.3, 1.7, .04, AG); box(x + .1, 2.32, z + 1.2, 2.4, .04, .05, MET);
      }
      if (W > 3) gente(3, -W + 2.7, -D + 1.6, Math.PI / 2, { shirt: BRANCO });
      vaso(W - .45, -D + .6); ponto(bx - .3, T0 + 1.5, "Ser atendido · R$ 40", paga(40, 100, "Atendimento feito. Vida cheia"));
    } else if (q.cat === "escola") {
      box(0, 1.75, -D + .13, W * 1.3, 1.15, .04, 0x24493a); box(0, 1.15, -D + .2, W * 1.3, .05, .12, MAD);
      for (let x = -W + 1.2; x < W - .8; x += 1.5) for (let z = T0 + 1.2; z < D - 1.2; z += 1.4) { box(x, .7, z, .7, .04, .5, 0xd8b98a, true); box(x, .35, z, .04, .7, .04, MET); box(x, .42, z + .5, .4, .04, .4, cor); box(x, .66, z + .68, .4, .4, .04, cor); }
      gente(1, 0, T0 + .1);
    } else {
      // portaria, hotel, escritório e repartição: balcão, elevadores, caixas de correio, sofá e plantas
      const bx = W > 2.6 ? W * .3 : 0, larg = Math.min(2.6, W * 1.05);
      balcao(bx, T0 + .55, larg, .6, q.cat === "predio" || q.cat === "hotel" ? MADE : cor); caixa(bx + .3, T0 + .5); gente(1, bx, T0 - .05, 0, { shirt: 0x31415c });
      box(bx, 1.6, -D + .12, larg + .5, 1.7, .04, 0x9c7650); for (let i = 0; i < 9; i++) box(bx - larg / 2 + i * (larg / 8), 1.6, -D + .16, .03, 1.7, .04, MADE);
      if (W > 2.6) { const ex = -W + 1.05; box(ex, 1.12, -D + .13, 1.25, 2.24, .06, 0x8d969c); box(ex, 1.08, -D + .17, 1.02, 2.1, .03, 0xc3cace); box(ex, 1.08, -D + .19, .02, 2.1, .01, PRETO); box(ex + .8, 1.15, -D + .13, .12, .22, .04, 0xf0c766); box(ex, 2.36, -D + .13, .4, .12, .04, 0xc8402a); if (q.alt >= 15 || q.torre) { m.elevador = pos(ex, -D + 1.3); label("ELEVADOR", ex, 2.56, -D + .15, 1.2, .2); ponto(ex, T0 - .2, q.torre ? "Elevador · escolher andar" : "Subir ao terraço", () => q.torre ? window.MTAIlhaTorres.chamar(q.torre) : L.subir(q)); } }
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { box(W - .16, 1 + j * .3, -.2 + i * .36, .12, .27, .33, 0xb9bfc3); box(W - .225, 1.06 + j * .3, -.2 + i * .36, .01, .03, .2, PRETO); }
      if (W > 2.4) { poltrona(-W + .65, D - 1.5, -1); if (D > 2.6) poltrona(-W + .65, D - 2.5, -1); box(-W + 1.5, .2, D - 1.95, .5, .05, .8, MAD); }
      vaso(W - .45, D - .75); box(0, .008, .3, Math.min(1.8, W), .012, D * 1.1, 0x7a2a2e);
      if (q.cat === "hotel") for (let i = 0; i < 4; i++) shape("cylinder", bx - .9 + i * .6, 2.15, -D + .18, .26, .04, .26, BRANCO, 0, Math.PI / 2);
    }
    }
    b.finish();
    const casa = b.group.children.find(o => o.isMesh && o.name === b.site.name);
    if (casa) { casa.material = matSala; casa.castShadow = false; }
    if (PX.length) {
      const g = new T.BufferGeometry();
      for (const [n, a, t] of [["position", PP, 3], ["normal", PN, 3], ["uv", PU, 2]]) g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), t));
      g.setIndex(PX);
      const p = new T.Mesh(g, matProd); p.position.set(m.x, m.y, m.z); p.name = "produtos"; b.group.add(p);
    }
    K.points.splice(n0); K.places.splice(p0);
    for (const r of K.world.rooms.slice(r0)) r.lightPower = 5;
    m.grupo = b.group; m.pontos = pontos; m.pos = pos;
    est.montadas++;
  }
  /** Interior de igreja, para qualquer largura: bancos em blocos, passadeira, presbitério, retábulo, janelas altas e coro. */
  function altar({ box, slab, gente, ponto, world, W, D, H, friso, coro }) {
    const fr = friso ?? 0xd9a23c, AZ = 0x5fa8c4, k = Math.min(1.5, (W * 2 - .5) / 6, (H - .4) / 5.7), frente = -D + 5.4, blocos = W > 6.4 ? 2 : 1, livre = W - .65 - .55, larg = (livre - (blocos - 1) * .9) / blocos;
    let fila = 0;
    for (let z = D - 2.6; z > frente + .6; z -= 1.35, fila++) for (const l of [-1, 1]) for (let b = 0; b < blocos; b++) {
      const x = l * (.65 + larg / 2 + b * (larg + .9));
      box(x, .45, z, larg, .07, .42, MAD, true); box(x, .78, z + .24, larg, .6, .06, MAD); box(x, .2, z - .42, larg, .06, .18, MADE); for (const e of [-1, 1]) box(x + e * (larg / 2 - .03), .42, z + .06, .06, .84, .5, MADE);
      if (fila > 1 && (fila * 7 + b * 3 + (l > 0 ? 2 : 0)) % 9 === 0) gente(fila * 4 + b, x + (fila % 3 - 1) * larg * .25, z, Math.PI, { sentado: true });
    }
    box(0, .012, (D + frente) / 2 - .4, 1.1, .012, D - frente - .8, 0x8c1f2a);
    slab(0, -D + 2.3, W * 2 - .2, 4.4, .2, 0xb9a98c, .3); box(0, .1, -D + 4.52, W * 2 - .2, .2, .08, 0xd8ccb2);
    box(0, .7, -D + 2.9, 2.2, 1, .8, 0xf4efe2, true); box(0, 1.22, -D + 2.9, 2.5, .06, .95, 0xffffff); for (const e of [-.95, .95]) { box(e, 1.4, -D + 2.9, .05, .3, .05, 0xfff3c9); box(e, 1.27, -D + 2.9, .12, .05, .12, fr); } box(0, .7, -D + 3.32, .5, .5, .03, fr);
    { const x = -Math.min(W - .9, 2.6); box(x, .75, -D + 3.9, .55, 1.1, .4, MAD, true); box(x, 1.32, -D + 3.95, .7, .05, .5, MADE); }
    // retábulo com nicho, colunas e crucifixo
    const R = (x, y, z, a, b, c, cor) => box(x * k, .2 + y * k, -D + z, a * k, b * k, c, cor);
    R(0, 2.6, .3, 5.4, 4.9, .3, 0xf4efe2);
    for (const l of [-1, 1]) { for (const e of [1.5, 2.4]) { R(l * e, 2.5, .6, .24, 3.7, .24, fr); R(l * e, 4.4, .6, .42, .18, .4, fr); R(l * e, .7, .6, .42, .3, .4, fr); } R(l * 1.95, 2.3, .48, .6, 1.7, .08, AZ); R(l * 1.95, 2.1, .56, .22, .8, .16, 0xe8dccb); R(l * 1.95, 2.62, .56, .15, .2, .15, 0xd8b592); }
    R(0, 4.7, .55, 5.8, .3, .5, fr); R(0, 5.05, .5, 3.2, .4, .3, fr); R(0, 2.9, .49, 1.8, 2.6, .1, AZ); R(0, 2.9, .6, .14, 1.9, .1, MADE); R(0, 3.35, .6, 1, .14, .1, MADE); R(0, 3, .67, .16, .8, .08, 0xd8b592); R(0, 3.36, .67, .84, .1, .07, 0xd8b592);
    // janelas altas, via-sacra e rodapé
    const hj = Math.min(2.4, H * .34), yj = Math.min(H - 1.9, H * .58);
    let n = 0;
    for (let z = -D + 6.4; z < D - 1.6; z += 3.6, n++) for (const l of [-1, 1]) {
      box(l * (W - .13), yj, z, .05, hj, 1.1, 0xcfe6ef); box(l * (W - .15), yj, z, .05, hj, .05, 0xf6f4ee); box(l * (W - .15), yj, z, .05, .05, 1.1, 0xf6f4ee);
      for (const e of [-.62, .62]) box(l * (W - .15), yj, z + e, .12, hj + .24, .14, fr); for (const h of [-1, 1]) box(l * (W - .15), yj + h * (hj / 2 + .07), z, .14, .16, 1.5, fr);
      if (z + 1.8 < D - 1) { box(l * (W - .14), 1.9, z + 1.8, .06, .62, .46, MADE); box(l * (W - .175), 1.9, z + 1.8, .02, .5, .34, [0xb58a5a, 0x7d8f9a, 0xa46a52][n % 3]); }
    }
    for (const l of [-1, 1]) box(l * (W - .12), .5, 0, .06, 1, D * 2, 0xd9cdb4);
    for (let z = -D + 3; z < D; z += 3.6) { box(0, H - .2, z, W * 2, .26, .24, MADE); if (z > frente) { box(0, H - .75, z, .03, .9, .03, MADE); box(0, H - 1.22, z, .9, .05, .9, fr); for (const [a, e] of [[-.38, -.38], [.38, -.38], [-.38, .38], [.38, .38]]) box(a, H - 1.12, z + e, .1, .16, .1, 0xfff6d8); } }
    if (coro) { const yc = H * .56; box(0, yc, D - 1.3, W * 2, .16, 2.6, MAD); for (let x = -W + .3; x < W; x += .42) box(x, yc + .5, D - 2.55, .06, .86, .06, MAD); box(0, yc + .95, D - 2.55, W * 2, .08, .12, MADE); }
    ponto(0, -D + 5, "Acender uma vela", () => { world.player.health = 100; world.notify("Vela acesa. Vida restaurada.", 2.5); });
  }
  /** Casarão aberto à visita: exposição, loja de rendas (Alfândega) ou teatro. */
  function museu({ q, box, shape, label, gente, ponto, world, W, D, H, foto, sorte, friso }) {
    const TINTA = [[0x6f8fa3, 0xcdb98a, 0x4d6b46], [0xb98a5a, 0x6b3a2a, 0xe4d2a8], [0x3f5f74, 0xd8c7a6, 0x8a4a3a], [0x8a9a6a, 0xe9dcb8, 0x5a4632]], AO = 0x5a2230;
    for (const l of [-1, 1]) box(l * (W - .12), .12, 0, .05, .24, D * 2, MADE); box(0, .12, -D + .12, W * 2, .24, .05, MADE);
    for (let z = -D + 2; z < D; z += 3.2) { box(0, H - .14, z, W * 2, .12, .16, MADE); box(0, H - .5, z, .03, .6, .03, PRETO); shape("sphere", 0, H - .85, z, .34, .3, .34, 0xfff3d0); }
    const quadro = (l, a, k, larg = 1.15, alt = .85) => {        // pintura emoldurada: céu, terra e figura
      const c = TINTA[k % 4], em = (d, y, w, h, e, cor) => l ? box(l * (W - .1 - e), y, a + d, .03, h, w, cor) : box(a + d, y, -D + .1 + e, w, h, .03, cor);
      em(0, 1.7, larg + .16, alt + .16, .02, friso ?? 0xb08a3a); em(0, 1.7, larg, alt, .045, c[0]); em(0, 1.7 - alt * .3, larg, alt * .4, .06, c[2]); em(larg * .16, 1.7 - alt * .08, larg * .3, alt * .42, .075, c[1]); em(-larg * .28, 1.7 + alt * .1, larg * .12, alt * .5, .075, c[2]); em(0, 1.1, .34, .16, .03, BRANCO);
    };
    if (/teatro|theatro/i.test(q.nome)) {
      const P0 = -D + 2.6;
      box(0, .45, -D + 1.35, W * 2 - .2, .9, 2.5, MADE, true); for (const l of [-1, 1]) for (let i = 0; i < 4; i++) box(l * (W - .3 - i * .22), H / 2 + .4, P0 - .1 - i % 2 * .1, .2, H - .9, .1, i % 2 ? 0x8c1f2a : 0xa52a34);
      box(0, H - .5, P0 - .05, W * 2 - .2, .7, .12, 0x8c1f2a); box(0, 2.1, -D + .16, W * 1.4, 1.9, .03, 0x35506e); box(0, 1.6, -D + .19, W * 1.4, .7, .02, 0x4d6b46);
      let f = 0; for (let z = P0 + 1.5; z < D - 1.4; z += 1.05, f++) for (const l of [-1, 1]) for (let x = .75; x < W - .5; x += .62) { box(l * x, .44, z, .5, .1, .48, 0x8c1f2a, true); box(l * x, .78, z + .24, .5, .6, .08, 0xa52a34); if ((f * 5 + Math.round(x * 3) + l) % 7 === 0) gente(40 + f * 9 + Math.round(x), l * x, z, Math.PI, { sentado: true }); }
      gente(1, -.8, P0 + .5, 0); box(0, .012, D / 2, 1, .012, D, 0x6a1a22);
      ponto(0, P0 + .7, "Assistir à peça · R$ 20", () => { const v = world.save; if (v.money < 20) { world.notify("Saldo insuficiente.", 2.2); return; } v.money -= 20; world.player.health = 100; world.saveProfile(); world.notify("Bela apresentação. Vida cheia · R$ 20", 2.8); });
      return;
    }
    const renda = /alf[aâ]ndega/i.test(q.nome);
    // balcão de entrada, ao lado da porta
    const bx = Math.max(1.5, W - 1.15); box(bx, .5, D - 1.1, 1.3, 1, .55, MADE, true); box(bx, 1.02, D - 1.1, 1.4, .05, .65, 0xe9dcc0); gente(1, bx, D - .6, Math.PI, { shirt: 0x31415c }); box(bx - .4, 1.12, D - 1.1, .3, .16, .2, BRANCO);
    box(0, .012, 0, 1, .012, D * 1.7, renda ? 0x2f5f7a : AO);
    let k = Math.floor(sorte(3) * 4);
    for (let z = -D + 1.5; z < D - 2; z += 2) for (const l of [-1, 1]) quadro(l, z, k++);
    if (W > 2.6) for (const l of [-1, 1]) quadro(0, l * W * .55, k++, 1.4, 1);
    label(q.nome.toUpperCase().slice(0, 34), 0, Math.min(H - .7, 2.9), -D + .14, Math.min(W * 1.5, .8 + q.nome.length * .17), .32);
    for (let z = -D + 2.1, n = 0; z < D - 2.4; z += 2.3, n++) for (const l of W > 3 ? [-1, 1] : [n % 2 ? 1 : -1]) {
      const x = l * Math.min(W - 1.5, Math.max(1.35, W * .45));
      if (renda) { box(x, .38, z, 1.5, .76, .8, MAD, true); box(x, .79, z, 1.6, .05, .9, 0xf6f4ee); for (let i = 0; i < 4; i++) { shape("cylinder", x - .5 + i * .33, .9, z - .15, .2, .16, .2, [0xb5653a, 0xd9c9a0, 0x3f7fa6, 0xa33b2e][(i + n) % 4]); box(x - .5 + i * .33, .84, z + .25, .24, .05, .24, i % 2 ? BRANCO : 0xe6dcc6); } }
      else if ((n + (l > 0 ? 1 : 0)) % 3 === 2) { box(x, .45, z, .6, .9, .6, 0xe7e2d6, true); shape("sphere", x, 1.32, z, .34, .42, .34, 0xcfc6b4); box(x, 1.02, z, .42, .26, .26, 0xcfc6b4); }
      else { box(x, .42, z, 1.3, .84, .7, MADE, true); box(x, 1.02, z, 1.24, .34, .64, null); for (let i = 0; i < 3; i++) box(x - .36 + i * .36, .92, z, .2, .1 + i % 2 * .08, .24, [0xb08a3a, 0x7a8a92, 0x8a4a2a, 0xd8cbb0][(i + n) % 4]); box(x, .7, z + .36, .5, .14, .02, BRANCO); }
    }
    gente(2, W > 3 ? -.9 : .5, 0, Math.PI / 2); gente(3, .6, -D + 1.7, 0, {});
    ponto(0, -D + 1.9, renda ? "Comprar renda de bilro · R$ 35" : "Ver a exposição", () => { const v = world.save; if (renda) { if (v.money < 35) { world.notify("Saldo insuficiente.", 2.2); return; } v.money -= 35; } const c = (v.ilhaMuseus ??= {}), novo = !renda && !c[q.nome]; if (novo) { c[q.nome] = 1; v.money += 50; } world.saveProfile(); world.notify(renda ? "Renda de bilro feita à mão, da Ilha · R$ 35" : novo ? q.nome + " visitado · R$ 50" : "Exposição vista.", 2.8); });
  }
  // ---------------------------------------------------------------- saguões dos prédios visitados (q.tema)
  const paga = (world, preco, texto) => { const v = world.save; if (v.money < preco) { world.notify("Saldo insuficiente.", 2.2); return false; } v.money -= preco; world.player.health = 100; world.saveProfile(); world.notify(texto, 2.8); return true; };
  /** Forro com luminárias, rodapé, passadeira e o nome da casa ao fundo. */
  function base({ q, box, label, W, D, H }, tapete, nome = q.nome) {
    for (const l of [-1, 1]) box(l * (W - .12), .08, 0, .05, .16, D * 2, 0x59636b);
    for (let z = -D + 2; z < D - .5; z += 3.4) for (const x of W > 5 ? [-W * .55, 0, W * .55] : [0]) box(x, H - .1, z, 1.5, .05, .3, 0xfffbe8);
    if (tapete) box(0, .012, 0, 1.5, .012, D * 2 - .6, tapete);
    label(nome.toUpperCase().slice(0, 40), 0, Math.min(H - .7, 3.4), -D + .14, Math.min(W * 1.5, .8 + nome.length * .19), .36);
  }
  const mastros = ({ box, shape }, x, z) => [[0x2f7d4a, 0xe8c53a], [0xb3171d, 0xf6f4ee], [0xf6f4ee, 0x1f3f6b]].forEach(([a, c], i) => { const e = x + i * .5; shape("cylinder", e, 1.25, z, .04, 2.5, .04, MET); shape("cylinder", e, .04, z, .3, .08, .3, PRETO); box(e + .13, 1.85, z, .24, 1.05, .05, a); box(e + .13, 1.85, z + .03, .14, .34, .02, c); });
  const elevadores = ({ box, label, W, D }, x) => { for (const e of [x - .85, x + .85]) { box(e, 1.12, -D + .13, 1.25, 2.24, .06, 0x8d969c); box(e, 1.08, -D + .17, 1.02, 2.1, .03, 0xc3cace); box(e, 1.08, -D + .19, .02, 2.1, .01, PRETO); } label("ELEVADORES", x, 2.5, -D + .15, 1.9, .22); };
  const recepcao = ({ box, gente }, x, z, cor = MAD) => { box(x, .52, z, 2.6, 1.04, .6, cor, true); box(x, 1.06, z, 2.75, .05, .7, 0xe9e4d6); box(x + .5, 1.24, z, .46, .32, .05, PRETO); gente(1, x - .4, z - .6, 0, { shirt: 0x31415c }); };
  const TEMAS = {
    biblioteca(a) {
      const { box, gente, ponto, world, W, D, foto } = a; base(a, 0x2f4f5f);
      recepcao(a, Math.max(2, W - 1.9), D - 2.4);
      // estantes dos dois lados, em fileiras, com livros nas duas faces
      const L0 = 1.3, la = Math.min(5.5, W - .5 - L0); let n = 0;
      for (let z = -D + 1.7; z < D - 7.6; z += 2.3, n++) for (const l of [-1, 1]) { const x = l * (L0 + la / 2); box(x, 1, z, la, 2, .5, MADE, true); foto("livros", x, 1.02, z + .27, la - .1, 1.86, 0, Math.max(1, Math.round(la / 1.8))); foto("livros", x, 1.02, z - .27, la - .1, 1.86, 2, Math.max(1, Math.round(la / 1.8))); if (n % 3 === 1) gente(20 + n * 2 + l, x + l * .4, z + .95, Math.PI); }
      // mesas de leitura na frente
      for (let z = D - 6.4, k = 0; z < D - 3.6; z += 2.4) for (const l of [-1, 1]) for (let x = 2.1; x < W - 1; x += 2.9, k++) { if (l > 0 && z > D - 4.4) continue; box(l * x, .72, z, 1.9, .06, .9, 0xc89a62, true); for (const e of [-.8, .8]) box(l * x + e, .35, z, .06, .7, .7, MET); box(l * x, .98, z, .06, .4, .06, MET); box(l * x, 1.18, z, .5, .08, .18, 0x2f7d4a); box(l * x - .4, .77, z + .15, .34, .04, .26, BRANCO); for (const e of [-.45, .45]) { box(l * x + e, .42, z + .85, .44, .06, .44, 0x31415c); box(l * x + e, .7, z + 1.05, .44, .5, .05, 0x31415c); } if (k % 2 === 0) gente(60 + k, l * x - .45, z + .85, Math.PI, { sentado: true }); }
      ponto(0, D - 5, "Ler um livro", () => { world.player.health = 100; world.notify("Uma hora de leitura. Vida cheia.", 2.4); });
    },
    plenario(a) {
      const { q, box, gente, ponto, world, W, D, label } = a; base(a, 0x1f3f6b, "Plenário");
      box(0, .15, -D + 1.7, W * 1.7, .3, 3, MADE, true); box(0, .8, -D + 1.7, Math.min(6, W * 1.3), 1, .7, MAD, true); box(0, 1.33, -D + 1.7, Math.min(6.2, W * 1.35), .06, .85, 0xe9dcc0); for (const e of [-1, 0, 1]) gente(3 + e, e * 1.5, -D + 1, 0, { shirt: 0x26324a });
      mastros(a, -W + .8, -D + .9);
      // bancadas dos vereadores, em dois lados, e cadeiras do público
      let k = 0; for (let z = -D + 4.6; z < 0; z += 1.9) for (const l of [-1, 1]) { const larg = Math.min(3.2, W - 1.6), x = l * (1.1 + larg / 2); box(x, .42, z, larg, .84, .5, MAD, true); box(x, .87, z, larg + .1, .05, .6, 0xe9dcc0); for (const e of [-.25, .25]) { box(x + e * larg, .98, z, .3, .2, .03, PRETO); if (k++ % 3 !== 2) gente(20 + k, x + e * larg, z + .75, Math.PI, { sentado: true, shirt: 0x26324a }); } }
      box(0, .45, .6, W * 2 - 3, .9, .08, 0x9c7650); for (let z = 1.9; z < D - 2.4; z += 1.15) for (const l of [-1, 1]) for (let x = 1.15; x < W - .5; x += .66) { box(l * x, .44, z, .54, .08, .48, 0x1f3f6b, true); box(l * x, .76, z + .24, .54, .6, .06, 0x28508a); if ((k++ * 5) % 13 === 0) gente(80 + k, l * x, z, Math.PI, { sentado: true }); }
      ponto(0, 1.4, "Acompanhar a sessão", () => { const v = world.save, c = (v.ilhaMuseus ??= {}), novo = !c[q.nome]; if (novo) { c[q.nome] = 1; v.money += 50; world.saveProfile(); } world.notify(novo ? "Primeira sessão acompanhada · R$ 50" : "A sessão segue em debate.", 2.6); });
    },
    galeria(a) {
      const { box, gente, ponto, world, W, D, H, label, foto } = a; base(a, 0);
      const LJ = [["CAFÉ", 0x4a3223, "padaria"], ["LIVRARIA", 0x31415c, "livros"], ["MODA", 0x7a2a4a, "roupa"], ["CALÇADOS", 0x5a4632, "calcado"], ["ELETRÔNICOS", 0x22262b, "tv"], ["FARMÁCIA", 0x0f7a4d, "farmacia"], ["LANCHES", 0xa8431f, "menu"], ["PRESENTES", 0x2f5f7a, "bebidas"]], pf = Math.min(2.6, W * .4), xv = W - pf; let n = 0;
      for (let z = -D + 3.4; z < D - 2.4; z += 4.4) for (const l of [-1, 1]) {       // lojas dos dois lados do corredor
        const [nome, cor, f] = LJ[n++ % LJ.length], x = l * (xv + pf / 2);
        box(x, 1.45, z - 2.2, pf, 2.9, .1, BRANCO, true); if (z + 4.4 >= D - 2.4) box(x, 1.45, z + 2.2, pf, 2.9, .1, BRANCO, true);
        box(l * xv, 2.75, z, .14, .6, 4.3, cor); label(nome, l * (xv - .09), 2.75, z, 2.6, .4, -l * Math.PI / 2); foto(f, l * (W - .14), 1.45, z, 4.1, 2.2, l > 0 ? 3 : 1, 2);
        box(l * (xv + .5), .5, z - 1.1, .6, 1, 1.5, cor, true); box(l * (xv + .5), 1.03, z - 1.1, .7, .05, 1.6, 0xe9e4d6); gente(10 + n, l * (xv + 1.25), z - 1, l > 0 ? -Math.PI / 2 : Math.PI / 2, { shirt: cor });
        if (n % 3 === 0) gente(40 + n, l * (xv - 1), z + .6, l > 0 ? Math.PI / 2 : -Math.PI / 2);
        box(l * xv, 3.05, z, .2, .08, 4.3, 0xfff3d0);
      }
      elevadores(a, 0); for (let z = -D + 5; z < D - 4; z += 7) { box(0, .3, z, 1.5, .6, .7, 0x8f897b, true); box(0, .78, z, 1.2, .4, .5, VERDE); }
      gente(2, -.9, -D + 2.4, Math.PI); ponto(0, D - 4, "Tomar um café · R$ 8", () => paga(world, 8, "Café coado na hora. Vida cheia · R$ 8"));
    },
    evento(a) {
      const { box, gente, ponto, world, W, D, H, label } = a; base(a, 0x1f3f6b);
      recepcao(a, Math.max(2.4, W * .5), D - 2.6, 0x1f3f6b); label("CREDENCIAMENTO", Math.max(2.4, W * .5), 1.5, D - 2.62, 1.9, .22);
      const C = [0x1f5f8b, 0xc98a2b, 0x2f7f5f, 0xb5392b, 0x5a4a8a, 0x20314a], NM = ["TURISMO", "TECNOLOGIA", "GASTRONOMIA", "SURFE", "CULTURA", "MARICULTURA"]; let n = 0;
      for (let z = -D + 2.6; z < D - 5.4; z += 3.9) for (const l of [-1, 1]) {        // estandes
        const x = l * (W - 1.5), c = C[n % 6]; box(l * (W - .3), 1.25, z, .1, 2.5, 3, c); for (const e of [-1.5, 1.5]) box(x, 1.25, z + e, 2.4, 2.5, .08, BRANCO, true); box(l * (W - 2.7), 2.35, z, .08, .4, 3.1, c); label(NM[n % 6], l * (W - 2.75), 2.35, z, 2, .3, -l * Math.PI / 2);
        box(l * (W - 2.1), .5, z, .5, 1, 1.6, c, true); box(l * (W - 2.1), 1.03, z, .62, .05, 1.7, 0xf6f4ee); gente(10 + n, l * (W - 1.2), z, l > 0 ? -Math.PI / 2 : Math.PI / 2, { shirt: c }); if (n % 2) gente(40 + n, l * (W - 3.4), z + .3, l > 0 ? Math.PI / 2 : -Math.PI / 2); n++;
      }
      if (H > 4) for (let z = -D + 3; z < D - 3; z += 4) box(0, H - .9, z, 1.4, 1.1, .04, C[Math.abs(Math.round(z)) % 6]);
      gente(4, -.8, 0, .4); gente(5, .2, .5, Math.PI + .4); ponto(0, D - 4.6, "Participar do evento · R$ 40", () => paga(world, 40, "Palestras, café e bons contatos. Vida cheia · R$ 40"));
    },
    reparticao(a) {
      const { box, gente, ponto, world, W, D, label } = a; base(a, 0x4a5563); mastros(a, -W + .8, -D + .8); elevadores(a, Math.min(W - 2, 4));
      // guichês de um lado, espera do outro
      let n = 0; for (let z = -D + 3.2; z < D - 3; z += 2.1, n++) { const x = -W + 1.7; box(x, .5, z, .6, 1, 1.7, MAD, true); box(x, 1.03, z, .72, .05, 1.8, 0xe9e4d6); box(x, 1.4, z + .92, .6, .8, .04, 0xb9ccd2); box(-W + 1.55, 1.2, z - .3, .05, .32, .46, PRETO); box(-W + .13, 2.2, z, .04, .34, .5, 0x1f3f6b); label(String(n + 1), -W + .16, 2.2, z, .3, .26, Math.PI / 2); gente(10 + n, -W + .95, z, Math.PI / 2, { shirt: 0x31415c }); if (n % 2 === 0) gente(30 + n, x + .95, z, -Math.PI / 2); }
      for (let z = -D + 4; z < D - 3.4; z += 1.5) for (let x = 1.6; x < W - .6; x += .7) { box(x, .44, z, .56, .07, .5, 0x31415c, true); box(x, .74, z + .25, .56, .52, .05, 0x3f5578); if ((n++ * 7) % 11 < 3) gente(60 + n, x, z, Math.PI, { sentado: true }); }
      recepcao(a, Math.max(2, W * .5), D - 2.1); ponto(0, D - 3, "Pedir informação", () => world.notify("Retire a senha e aguarde nos guichês.", 2.4));
    },
  };
  /** Uma ala do Mercado Público: boxes dos dois lados do corredor, com passagem da rua ao vão central. */
  function alaDoMercado({ q, box, label, gente, ponto, world, W, D, H, vao, patio, slab }) {
    // metade do vão central, com piso, mesas e gente
    slab(0, -D - .4 - patio / 4, W * 2, patio / 2 + .1, 0, 0xc4bca9, .3);
    for (let x = -W + 3, n = 0; x < W - 2; x += 3.4, n++) if (Math.abs(x) > vao / 2 + .6) for (let r = 0; r < Math.max(1, Math.floor((patio / 2 - 1.6) / 2.6)); r++) {
      const z = -D - 2.2 - r * 2.6; box(x, .72, z, .8, .05, .8, 0xecc65f, true); box(x, .36, z, .08, .7, .08, MET);
      for (const l of [-1, 1]) { box(x + l * .78, .45, z, .42, .05, .42, MADE); box(x + l * .97, .72, z, .04, .5, .42, MADE); for (const a of [-.17, .17]) box(x + l * .78 + a, .22, z, .04, .44, .36, MET); if ((n * 3 + r + (l > 0 ? 1 : 0)) % 4 === 0) gente(60 + n * 4 + r, x + l * .78, z, l * Math.PI / 2, { sentado: true }); }
      box(x - .18, .82, z + .1, .09, .16, .09, 0xe0a52a); box(x + .15, .76, z - .1, .3, .03, .22, BRANCO);
    }
    const N = ["Peixaria", "Box 32 · Pastel e chope", "Frutas da Ilha", "Rendas e crivos", "Empório do mel", "Peixe fresco", "Cachaças", "Cestaria", "Ostras", "Temperos", "Queijos da serra", "Camarão e lula"], lado = q.k % 2 ? 6 : 0;
    const PAL = [[0x9fb2bd, 0xc98f86, 0x7d929d], [0xc9a24c, 0x7a4a24, 0xe6dfcc], [0xc23b2a, 0xe0a52a, 0x4f8a3b], [0xf6f4ec, 0xe8d9c9, 0xffffff], [0xd99a2b, 0x8a4a1c, 0xe9c46a], [0x9fb2bd, 0xdfe6ea, 0xc98f86]], larg = 4.6, fundoBox = Math.min(3, D * .62);
    let i = 0;
    for (const e of [-1, 1]) for (let x = vao / 2 + .4 + larg / 2; x + larg / 2 < W - .1; x += larg + .15) for (const l of [-1, 1]) {
      const n = (i * 5 + lado) % 12, cor = [0x2f6b52, 0xd9a23c, 0xb5483a, 0x4c86b8, 0x8a5a3c][n % 5], pal = PAL[n % 6], X = e * x, zf = l * (D - fundoBox), z = l * (D - .2); i++;
      for (const a of [-1, 1]) box(X + a * larg / 2, 1.4, l * (D - fundoBox / 2), .1, 2.8, fundoBox, 0xecc65f, true);
      box(X, .5, zf, larg - 1, 1, .7, 0xf4efe2, true); box(X, 1.03, zf, larg - .9, .07, .85, cor); box(X, 2.95, zf - l * .06, larg, .5, .12, cor); label(N[n], X, 2.95, zf - l * .14, larg * .82, .36, l > 0 ? Math.PI : 0);
      box(X, 2.55, zf - l * .5, larg - .1, .06, 1, i % 2 ? 0xf6f4ec : cor);
      for (let k = 0; k < 7; k++) for (const r of [-.2, .2]) box(X - 1.5 + k * .5, 1.14, zf + r, .38, .15, .3, pal[(k + (r > 0 ? 1 : 0)) % 3]);
      for (const h of [1.4, 2, 2.55]) { box(X, h, z, larg - .3, .05, .34, MAD); for (let k = 0; k < 8; k++) box(X - 1.9 + k * .54, h + .17, z, .24, .28, .22, pal[k % 3]); }
      if (i % 2) gente(10 + i, X + .4, zf + l * .8, l > 0 ? 0 : Math.PI, { shirt: cor }); else if (i % 4 === 0) gente(30 + i, X - .6, zf - l * 1, l > 0 ? Math.PI : 0);
    }
    for (let x = -W + 2; x < W; x += 4) { box(x, H - .3, 0, .16, .3, D * 2, 0xf6f4ec); box(x, H - .75, 0, 1.2, .06, .16, 0xfffdf0); }
    const paga = (preco, vida, msg) => () => { const v = world.save; if (v.money < preco) { world.notify("Saldo insuficiente.", 2.2); return; } v.money -= preco; world.player.health = Math.min(100, world.player.health + vida); world.saveProfile(); world.notify(msg + " · R$ " + preco, 2.6); };
    if (q.k % 2) ponto(vao / 2 + 2.8, 0, "Comprar tainha fresca · R$ 30", paga(30, 60, "Tainha escalada, embrulhada no jornal")); else ponto(vao / 2 + 2.8, 0, "Pastel de berbigão e chope · R$ 24", paga(24, 50, "Pastel de berbigão no Box 32"));
  }
  /** Os funcionários e clientes só entram em cena com o jogador perto. */
  function povoar(m) {
    const { world } = window.MTACidadeKit;
    for (const [seed, lx, lz, giro, { sentado, ...o }] of m.gente) {
      const a = world.makePerson(seed, { prop: true, hat: null, ...o }), p = m.pos(lx, lz);
      a.root.position.set(p.x, p.y + (sentado ? -.44 : 0), p.z); a.root.rotation.y = Math.atan2(m.s, m.c) - giro;   // no mundo o giro local corre ao contrário
      a.pose(.016, { mode: sentado ? "sit" : "idle", speed: 0 });
      m.grupo.add(a.root);
    }
    m.povoado = true;
  }

  // ---------------------------------------------------------------- abrir e fechar
  const N = { value: 0 }, A = { value: new Float32Array(CORTES * 4) }, B = { value: new Float32Array(CORTES * 4) }, O = { value: new Float32Array(3) };
  /** Passa as salas abertas ao recorte dos materiais; a origem anda com o jogador para não perder precisão. */
  function uniformes() {
    const o = O.value, p = d.player.pos;
    o[0] = Math.round(p.x); o[1] = 0; o[2] = Math.round(p.z);
    est.trocas++;
    const cortes = [...extras];
    for (const m of [...abertos].sort((a, b) => dist(a) - dist(b))) {
      if (m.corte) cortes.push([m.x - m.s * (m.recuo ?? 0), m.z - m.c * (m.recuo ?? 0), m.w / 2, m.prof / 2 - (m.recuo ?? 0), m.y - .02, m.y + m.alt, m], [...m.corte, m], ...m.corte2 ? [[...m.corte2, m]] : []);      // nave por dentro e só o vão da porta na fachada
      else cortes.push([m.x + m.s * .15, m.z + m.c * .15, m.w / 2, m.prof / 2 + .15, m.y - 1.2, m.y + ALT, m]);
    }
    cortes.length = Math.min(cortes.length, CORTES); N.value = cortes.length;
    cortes.forEach(([x, z, a, b, y0, y1, m], k) => { A.value.set([x - o[0], z - o[2], m.c, m.s], k * 4); B.value.set([a, b, y0, y1], k * 4); });
    const donos = new Set([...abertos.map(m => m.tile), ...extras.map(e => e[7])]);
    for (const t of I.tiles.values()) if (t.montado && Boolean(t.furado) !== donos.has(t.chave)) V.furar(t, donos.has(t.chave));
  }
  function abrir(m) {
    const t0 = performance.now();
    if (!m.grupo) { materiais(); m.gente = []; mobiliar(m); }
    furar(m);
    m.grupo.visible = true; m.aberto = true;
    abertos.push(m); uniformes();
    est.abertos = abertos.length; est.msMax = Math.max(est.msMax, Math.round(performance.now() - t0));
    L.redesenhar();
  }
  function fechar(m) {
    m.aberto = false; m.grupo.visible = false;
    abertos.splice(abertos.indexOf(m), 1);
    for (const b of m.bases) { bases.get(b)?.salas.delete(m); if (bases.has(b)) refazer(b); }
    est.abertos = abertos.length; uniformes(); L.redesenhar();
  }
  // ilha-torres.js: recorte do andar em que se está, elevadores das portarias abertas e a reabertura de quem desce
  let extras = []; const porDono = new Map();
  const recortar = (l, dono = "torre") => { if (!l.length && !porDono.get(dono)?.length) return; porDono.set(dono, l); extras = [...porDono.values()].flat(); uniformes(); }, elevsAbertos = () => abertos.filter(m => m.q.torre && m.elevador).map(m => ({ ...m.elevador, r: m.q.torre }));
  const elevDe = q => { const m = salas.get(q.k); return m?.elevador ? { ...m.elevador, yaw: Math.atan2(q.nx, q.nz) } : null; }, garantir = q => { const m = salas.get(q.k); if (m && !m.aberto) abrir(m); };
  const dist = m => Math.hypot(m.q.x - d.player.pos.x, m.q.z - d.player.pos.z);
  let t = 0;
  /** Chamado por ilha-lugares.js a cada varredura (0,3 s). */
  function quadro() {
    d ??= window.__mtaDebug; I ??= window.MTAIlha; L ??= window.MTAIlhaLugares; V ??= window.MTAIlhaRecorte;
    if (!d?.world?.col || !window.MTACidadeKit || !V) return;
    col = d.world.col; T = d.T3;
    const p = d.player.pos, c = d.player.car, rapido = c && Math.hypot(c.vx || 0, c.vz || 0) > 24, alto = p.y > I.height(p.x, p.z) + 40;
    for (const m of [...abertos]) if (dist(m) > FECHA || alto || !I.tiles.get(m.tile)?.col) fechar(m);
    for (const m of abertos) if (!m.povoado && m.gente.length && dist(m) < 26) { povoar(m); break; }
    for (const m of abertos) if (m.igreja && m.q.historica && !c && Math.hypot(p.x - m.x, p.z - m.z) < Math.max(m.w, m.prof) / 2 && piso(p.x, p.z) !== null) L.carimbar(m.q, window.MTACidadeKit.world);
    if (rapido || alto || I.fila > 3) return;
    const longeDe = q => (q.x - p.x) ** 2 + (q.z - p.z) ** 2;
    for (const q of [...L.perto(p.x, p.z, ABRE), ...window.MTAIlhaCasas?.perto(p.x, p.z, 48) ?? []].filter(q => negado.get(q.k) !== true && !salas.get(q.k)?.aberto).sort((a, b) => longeDe(a) - longeDe(b))) {      // a porta mais próxima abre primeiro
      const s = salas.get(q.k);
      if (s?.aberto) continue;
      if (negado.get(q.k) === true) continue;
      const tile = I.tiles.get(q.torre?.tile ?? Math.floor((q.x - I.OX) / I.LADO) + "_" + Math.floor(q.z / I.LADO));
      if (!tile?.montado || !tile.col) continue;
      const m = s ?? medir(q);
      if (!m) { negado.set(q.k, true); continue; }
      if (abertos.length >= MAX) { const longe = abertos.reduce((a, b) => dist(a) > dist(b) ? a : b); if (dist(longe) < dist(m) + 9) return; fechar(longe); }
      salas.set(q.k, m); abrir(m);
      return;                                    // uma por vez
    }
  }
  /** Piso da sala aberta neste ponto, ou null: o relevo do jogo não passa por cima dele. */
  function piso(x, z) {
    for (const m of abertos) { const a = x - m.x, b = z - m.z; if (Math.abs(a * m.cos + b * m.sen) < m.w / 2 && Math.abs(a * m.s + b * m.c) < m.prof / 2) return m.y - .02; }
    return null;
  }
  return Object.freeze({ material: () => { T ??= window.__mtaDebug.T3; L ??= window.MTAIlhaLugares; materiais(); return matSala; }, altar, recortar, elevadores: elevsAbertos, elevador: elevDe, garantir, rever: q => { negado.delete(q.k); }, quadro, piso, abertos, est, medir, uniformes: { uAbN: N, uAbA: A, uAbB: B, uAbO: O }, aberto: q => salas.get(q.k)?.aberto === true, pontos: () => abertos.flatMap(m => m.pontos) });
})();
