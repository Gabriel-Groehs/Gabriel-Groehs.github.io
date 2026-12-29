/* Floripa TA — por dentro das torres: portaria na calçada, elevador com painel, corredor e apartamento na altura real de cada andar.
   O trabalhador de ilha-motor.js diz onde está a portaria, a largura e a fundura da frente e quantos pavimentos o prédio tem (r.torres).
   A portaria entra na lista de ilha-lugares.js e quem abre é ilha-terreos.js. O andar é montado só quando se chega nele: a fachada
   daquele pavimento é recortada, a colisão do prédio sai enquanto se está lá em cima e volta na saída. Planta e móveis são inventados. */
window.MTAIlhaTorres = (() => {
  "use strict";
  let d = null, K = null, col = null, I = null, L = null, TE = null;
  const torres = new Map(), andares = new Map(), est = { torres: 0, ligadas: 0, andares: 0, ms: 0 };
  const fixos = [];      // elevadores de prédios com módulo próprio (Majestic)
  let aqui = null, foraCol = [], painel = null, trava = 0;

  /** Ladrilho montado: registra as portarias dele. */
  function chegou(t) {
    L ??= window.MTAIlhaLugares; if (!L?.incluir) return;
    for (const [x, z, nx, nz, larg, c0, pe, topo, n, aberta, fundo, tipo, guarda, cor, det, vid, nome] of t.torres ?? []) {
      const gx = t.x + x, gz = t.z + z, ch = Math.round(gx) + "_" + Math.round(gz);
      if (torres.has(ch)) continue;
      const r = { ch, tile: t.chave, x: gx, z: gz, nx, nz, larg, c0, pe, topo, n, fundo, tipo, guarda, cor, det, vid, nome: /^Torre /.test(nome) ? "" : nome };      // "Torre bege…" é só a descrição do projeto
      let q = L.perto(gx, gz, larg / 2 + 5).find(q => ["predio", "hotel", "escritorio"].includes(q.cat) && !q.torre && !q.beiramar && q.nx * nx + q.nz * nz > .8 && Math.abs((q.x - gx) * nx + (q.z - gz) * nz) < 2.5);
      if (q) { q.torre = r; est.ligadas++; }
      else if (aberta) q = L.incluir({ k: 6e5 + torres.size, nome: r.nome || "Edifício", cat: "predio", x: gx, z: gz, nx, nz, w: 5.2, alt: topo - pe, semPlaca: true, torre: r });
      else continue;
      r.q = q; torres.set(ch, r); est.torres++;
    }
  }

  // ---------------------------------------------------------------- medidas
  const PORTA_Z = 1.9;
  function medidas(r) {
    if (r.m !== undefined) return r.m;
    const W = Math.min(r.larg / 2 - .25, 6), prof = Math.min(r.fundo - .4, 12);
    if (W < 2.9 || prof < 7 || r.n < 3) return r.m = null;
    // o meio do apartamento fica o mais perto da portaria que a parede deixar
    const cl = Math.max(W + .2, Math.min(r.larg - W - .2, r.c0)), dl = r.c0 - cl, D = prof / 2, pav = (r.topo - r.pe) / r.n;      // lx corre ao contrário da parede
    return r.m = { W, D, pav, H: pav - .3, x: r.x + r.nz * dl - r.nx * D, z: r.z - r.nx * dl - r.nz * D };
  }
  const nivel = (r, f) => r.pe + f * r.m.pav + .06, F = r => /^(faixa|bow|sacada|)$/.test(r.tipo) ? 1.45 : 0;

  // ---------------------------------------------------------------- colisão do prédio: sai enquanto se está no andar
  function soltarCol() {
    for (const [b, t] of foraCol) if (I.tiles.get(t)?.col?.includes(b)) col._insert(b, Math.hypot(b.hx, b.hz));
    foraCol = [];
  }
  function tirar(b) {
    const r = Math.hypot(b.hx, b.hz), k = col.cell;
    for (let i = Math.floor((b.x - r) / k); i <= Math.floor((b.x + r) / k); i++) for (let j = Math.floor((b.z - r) / k); j <= Math.floor((b.z + r) / k); j++) { const l = col.map.get(col._key(i, j)), n = l?.indexOf(b) ?? -1; if (n >= 0) l.splice(n, 1); }
    const n = col.all.indexOf(b); if (n >= 0) col.all.splice(n, 1);
  }
  function abrirCol(r, y) {
    const m = r.m, alvo = [], f = F(r) + .4, meio = f / 2;
    col.query(m.x, m.z, Math.hypot(m.W, m.D + f) + .5, b => { if (b.t === 0 && !b.recorte && (b.tag === "bld" || b.tag === "parede") && b.y0 < y + 2.5 && b.y1 > y + .1) alvo.push(b); });
    for (const b of alvo) {
      let dentro = false;
      for (let u = -1; u <= 1.001 && !dentro; u += .125) for (let v = -1; v <= 1.001; v += .125) {      // amostras na sala e na caixa: paredes finas pedem os dois lados
        const lx = u * (m.W + .1), lz = v * (m.D + meio) + meio, a = m.x + lx * r.nz + lz * r.nx - b.x, c = m.z - lx * r.nx + lz * r.nz - b.z;
        if (Math.abs(a * b.c + c * b.s_) < b.hx + .3 && Math.abs(-a * b.s_ + c * b.c) < b.hz + .3) { dentro = true; break; }
        const p = u * b.hx, q = v * b.hz, x = b.x + p * b.c - q * b.s_ - m.x, z = b.z + p * b.s_ + q * b.c - m.z, l = x * r.nz - z * r.nx, w = x * r.nx + z * r.nz;
        if (Math.abs(l) < m.W + .1 && w > -m.D - .1 && w < m.D + f) { dentro = true; break; }
      }
      const dono = dentro && [...I.tiles.values()].find(t => t.col?.includes(b));
      if (dono) { tirar(b); foraCol.push([b, dono.chave]); }
    }
  }

  // ---------------------------------------------------------------- o andar
  const PRETO = 0x24272b, INOX = 0xb6bdc1, BR = 0xf6f4ee, PEDRA = 0xd6d1c6;
  const ESTILOS = [{ mad: 0xb08d66, tec: 0x8a7a68, tom: 0x35576b, par: 0xf3eee4, piso: 0xa98663 }, { mad: 0x7a5a42, tec: 0x5c6670, tom: 0x8a3a34, par: 0xeceae4, piso: PEDRA }, { mad: 0xcfb48e, tec: 0xb9ab94, tom: 0x4f7a5a, par: 0xf4efe4, piso: PEDRA }, { mad: 0x5f4a3a, tec: 0x3f4850, tom: 0xc79a3a, par: 0xe9e6df, piso: 0x8a6b50 }, { mad: 0xc9a77c, tec: 0xd9d2c4, tom: 0x1d2b4a, par: 0xf7f5ef, piso: 0xb89468 }];
  function andar(r, f) {
    const ch = r.ch + "/" + f; if (andares.has(ch)) return andares.get(ch);
    const t0 = performance.now(), m = r.m, { W, D, H } = m, y = nivel(r, f), nome = (r.nome || "Edifício") + " · " + f + "º andar", n = K.places.length, r0 = K.world.rooms.length, { world } = K, pontos = [];
    const b = K.place({ id: "torre-" + ch, name: nome, street: "", yaw: Math.atan2(r.nx, r.nz), interno: true, x: m.x, z: m.z, y, w: W * 2, d: D * 2 }), { box, slab, shape, label, room, pos } = b;
    const s = (Math.round(r.x + r.z) & 1) ? 1 : -1, E = ESTILOS[(Math.round(Math.abs(r.x * 3 + r.z)) + f) % 5], Zc = -D + PORTA_Z, A = 2 * D - PORTA_Z, BAL = F(r), num = f * 100 + 1;
    /** Parede com vãos: "x" corre em lx na posição lz = onde; "z" ao contrário. furos: [de, até, y0, y1], sem se cruzarem. */
    const parede = (eixo, onde, a0, a1, furos, cor, e = .12) => {
      const p = (a, c, y0, y1) => { if (c - a > .02 && y1 - y0 > .02) eixo === "x" ? box((a + c) / 2, (y0 + y1) / 2, onde, c - a, y1 - y0, e, cor, true) : box(onde, (y0 + y1) / 2, (a + c) / 2, e, y1 - y0, c - a, cor, true); };
      let a = a0; for (const [u, v, y0, y1] of [...furos].sort((p, q) => p[0] - q[0])) { p(a, u, 0, H); p(u, v, 0, y0); p(u, v, y1, H); a = v; } p(a, a1, 0, H);
    };
    const faixa = (a, c) => a < c ? [a, c] : [c, a], ponto = (lx, lz, texto, use, range = 1.3) => pontos.push({ ...pos(lx, lz), range, rise: 1.2, label: texto, use });
    slab(0, 0, W * 2, D * 2, 0, E.piso, .24); box(0, H - .03, 0, W * 2, .06, D * 2, 0xfbfaf6); room(0, 0, W * 2 - .2, D * 2 - .2, 0, H);
    // corredor: piso de pedra, dois elevadores, portas dos vizinhos, extintor
    box(0, .006, -D + PORTA_Z / 2, W * 2 - .1, .012, PORTA_Z - .1, PEDRA); parede("x", -D + .06, -W, W, [], E.par); for (const l of [-1, 1]) parede("z", l * (W - .06), -D, D, [], E.par);
    for (const x of [-.8, .8]) { box(x, 1.12, -D + .14, 1.2, 2.24, .05, 0x8d969c); for (const l of [-1, 1]) box(x + l * .25, 1.06, -D + .175, .48, 2.08, .03, 0xcfd5d8); box(x, 1.06, -D + .195, .015, 2.08, .01, PRETO); box(x, 2.34, -D + .17, .32, .12, .03, 0xc8402a); }
    box(0, 1.15, -D + .15, .14, .3, .03, INOX); box(0, 1.2, -D + .17, .05, .05, .02, 0xf0c766); label(f + "º ANDAR", 0, 2.56, -D + .15, 1.3, .2);
    ponto(0, -D + .95, "Elevador · escolher andar", () => chamar(r), 1.25);
    for (const l of [-1, 1]) if (W > 3.6) { box(l * (W - 1), 1.05, -D + .14, .9, 2.1, .05, BR); for (const e of [-.49, .49]) box(l * (W - 1) + e, 1.07, -D + .15, .08, 2.16, .1, E.mad); box(l * (W - 1) + .32, 1.02, -D + .19, .12, .03, .04, INOX); label(String(num + (l < 0 ? 1 : 2)), l * (W - 1), 1.6, -D + .175, .34, .16); }
    for (let x = -W + 1.2; x < W - .5; x += 2.4) box(x, H - .08, -D + PORTA_Z / 2, .4, .04, .4, 0xfffdf2); box(s * (W - .5), .9, Zc - .12, .2, .46, .12, 0xc8322a);
    // apartamento: a sala abre para a baía; do outro lado, quarto e banheiro
    const COM = /^(fitas|prumada|brise)$/.test(r.tipo), largo = !COM && W > 4.1, X1 = largo ? s * W * .22 : s * (W - .06), XS = -s * (W - .12), [sa, sc] = faixa(XS, X1), SL = sc - sa, SM = (sa + sc) / 2, porta = -s * Math.min(1.7, W * .45), Vb = Math.min(2.5, A * .32);
    parede("x", Zc, -W + .1, W - .1, [[porta - .48, porta + .48, 0, 2.12]], E.par); for (const e of [-.52, .52]) box(porta + e, 1.07, Zc, .08, 2.16, .2, E.mad); box(porta, 2.17, Zc, 1.12, .08, .2, E.mad); box(porta + s * .5, 1.05, Zc + .5, .05, 2.06, .86, BR); label(String(num), porta - s * .78, 1.6, Zc - .075, .36, .17, Math.PI); box(porta, .02, Zc - .42, .8, .02, .46, 0x5a4632);
    const VJ = [];      // vãos da fachada: [de, até, y0, y1, aberto]
    if (BAL) { const pe = Math.min(1.15, SL * .3), m0 = Math.max(sa + .2, SM - 2), m1 = Math.min(sc - .2, SM + 2); VJ.push([m0, m1, 0, 2.3, SM - pe / 2, SM + pe / 2]); } else VJ.push([sa + .25, sc - .25, .12, H - .15]);
    if (largo) { const [a, c] = faixa(X1, s * W); VJ.push([a + .5, c - .45, BAL ? .85 : .12, BAL ? 2.25 : H - .15]); }
    parede("x", D - .08, -W, W, VJ, E.par, .16);
    for (const [a, c, y0, y1, p0, p1] of VJ) {
      for (const [u, v] of p0 === undefined ? [[a, c]] : [[a, p0], [p1, c]]) { box((u + v) / 2, (y0 + y1) / 2, D - .06, v - u, y1 - y0, .02, null, true); box((u + v) / 2, y1 - .03, D - .06, v - u, .06, .06, INOX); box((u + v) / 2, y0 + .03, D - .06, v - u, .06, .06, INOX); }
      for (const u of [a, c, ...p0 === undefined ? [(a + c) / 2] : [p0, p1]]) box(u, (y0 + y1) / 2, D - .06, .05, y1 - y0, .07, INOX);
      for (const u of [a - .1, c + .1]) for (let i = 0; i < 4; i++) box(u + (i - 1.5) * .07, y0 < .3 ? 1.2 : 1.5, D - .24 - (i & 1) * .03, .06, y0 < .3 ? 2.3 : 1.7, .03, 0xf2eee4);
    }
    if (BAL) {
      const bw = r.tipo === "faixa" ? W - .05 : SL / 2 + .15, bm = r.tipo === "faixa" ? 0 : SM, Z = D + BAL, g = r.tipo === "faixa" ? 1 : r.guarda ?? 0, GC = r.vid ?? r.det;
      slab(bm, D + BAL / 2 - .02, bw * 2, BAL + .06, 0, 0xcfcabf, .16); box(bm, -.16, Z, bw * 2, .3, .12, r.det);
      const lado = (lx, lz, w, p) => { const cheio = g === 1 ? .86 : g === 4 ? .45 : 0; if (cheio) box(lx, cheio / 2, lz, w, cheio, p, GC, true); if (g !== 1 && g !== 2) box(lx, (cheio + 1.05) / 2, lz, w > .2 ? w : .02, 1.05 - cheio, p > .2 ? p : .02, null, true); if (g === 2) { box(lx, .5, lz, w > .2 ? w : .02, .02, p > .2 ? p : .02, PRETO, true); const q = Math.max(w, p); for (let i = -q / 2; i <= q / 2; i += .13) box(lx + (w > p ? i : 0), .52, lz + (w > p ? 0 : i), .02, 1, .02, PRETO); } box(lx, 1.08, lz, w > .2 ? w : .06, .05, p > .2 ? p : .06, INOX); };
      lado(bm, Z - .05, bw * 2, .1); for (const l of [-1, 1]) { lado(bm + l * (bw - .05), D + BAL / 2, .1, BAL); const p = pos(bm + l * bw, D + BAL / 2); col.addBox(p.x, p.z, .06, BAL / 2, -Math.atan2(r.nx, r.nz), y, y + 1.3, "móvel"); } const p = pos(bm, Z); col.addBox(p.x, p.z, bw, .06, -Math.atan2(r.nx, r.nz), y, y + 1.3, "móvel");
      const cx = sa + .6; box(cx, .4, D + .7, .55, .06, .5, E.mad, true); box(cx, .72, D + .48, .55, .6, .05, E.mad); for (const [e, h] of [[-.22, -.2], [.22, -.2], [-.22, .2], [.22, .2]]) box(cx + e, .2, D + .7 + h, .05, .4, .05, E.mad); shape("cylinder", sc - .5, .22, D + .55, .4, .44, .4, 0xe9e4da); shape("sphere", sc - .5, .75, D + .55, .7, .8, .7, 0x3f6b39);
      ponto(SM, Z - .55, "Olhar a vista", () => { world.player.health = 100; world.notify(f + "º andar, de frente para a baía. Vida cheia.", 2.6); }, 1);
    }
    const sz = D - 1.95;
    if (COM) {      // sala comercial: recepção, mesas dos dois lados do corredor, reunião junto à janela
      const cx = SM - s * 1.05, C2 = [0x2f5d86, 0x7a2f36, 0x3d6b52, 0x8a6a2f, 0x3b3f58][(f + Math.round(Math.abs(r.x))) % 5];
      const mesa = (x, z, v) => { box(x, .74, z, 1.3, .04, .66, E.mad, true); for (const e of [-.6, .6]) box(x + e, .37, z, .04, .72, .6, 0x6e757a); box(x, 1.08, z + v * .16, .54, .32, .03, PRETO); box(x, 1.08, z + v * .14, .5, .28, .01, 0x3f6f8f); box(x, .84, z + v * .18, .06, .16, .05, PRETO); box(x, .775, z - v * .1, .42, .02, .14, 0xd9dcde); box(x + .48, .78, z - v * .02, .2, .03, .28, 0xf6f4ee); box(x, .45, z - v * .62, .48, .07, .46, C2); box(x, .82, z - v * .84, .46, .56, .06, C2); box(x, .22, z - v * .62, .07, .42, .07, PRETO); };
      box(SM, .012, (Zc + D) / 2, SL - .1, .016, A - .2, 0x8d9296); box(cx, .02, (Zc + D) / 2, 1.05, .016, A - .2, 0x6d747a);
      for (const l of [-1, 1]) { const borda = l < 0 ? sa : sc, larg = Math.abs(borda - cx) - .62, n = Math.floor(larg / 1.45); for (let z = Zc + 3, i = 0; z < D - 1.2; z += 2, i++) for (let q = 0; q < n; q++) mesa(borda - l * (.78 + q * 1.45), z, i & 1 ? -1 : 1); if (larg > .5) { box(borda - l * .24, .65, Zc + .9, .42, 1.3, 1.1, 0xb9bfc3, true); for (let i = 0; i < 3; i++) box(borda - l * .46, .3 + i * .4, Zc + .9, .012, .02, .5, PRETO); } }
      const bx = porta + s * 1.75; if (Math.abs(bx) < W - 1) { box(bx, .54, Zc + 1.25, 1.5, 1.08, .5, BR, true); box(bx, 1.1, Zc + 1.25, 1.6, .05, .6, E.mad); box(bx, .6, Zc + 1.51, 1.3, .1, .02, C2); label(r.nome || "RECEPÇÃO", bx, 2.05, Zc + .08, 1.5, .24); ponto(bx, Zc + 2, "Recepção", () => { world.player.health = Math.min(100, world.player.health + 25); world.notify("Café e água na recepção. Vida +25.", 2.4); }, 1.1); }
      for (let z = Zc + 1.4; z < D - .4; z += 1.9) for (let x = sa + 1; x < sc - .4; x += 2.2) box(x, H - .06, z, 1.1, .03, .28, 0xfffdf4);
      for (let z = Zc + .6; z < D; z += .62) box(SM, H - .035, z, SL, .004, .012, 0xc9c9c4); shape("cylinder", sc - .35, .25, D - .5, .4, .5, .4, 0xe9e4da); shape("sphere", sc - .35, .95, D - .5, .6, .9, .6, 0x3f6b39);
      ponto(SM, D - .75, "Olhar a cidade", () => { world.player.health = 100; world.notify(f + "º andar, com o Centro lá embaixo. Vida cheia.", 2.6); }, 1);
    } else {
    // cozinha na parede do lado, perto da entrada
    const kx = XS + s * .34, k0 = Zc + .25, kl = Math.min(2.9, A * .36), kz = k0 + kl / 2, granito = [0x3a3d42, 0xd9d4c8, 0x6b5a4a][f % 3];
    box(kx, .44, kz, .58, .88, kl, BR, true); box(kx + s * .01, .905, kz, .64, .05, kl + .04, granito); box(kx - s * .11, 1.85, kz + .35, .36, .7, kl - .75, E.mad); box(kx - s * .28, 1.2, kz, .02, .5, kl, 0xf1f1ec); box(kx + s * .02, 1, k0 + .36, .68, 2, .7, INOX, true); box(kx + s * .37, 1.3, k0 + .36, .01, .015, .66, PRETO); box(kx + s * .38, 1, k0 + .62, .03, .5, .03, 0x59636b);
    for (let v = k0 + 1.2; v < k0 + kl; v += .55) { box(kx + s * .295, .45, v, .01, .78, .012, 0xb9ae9a); box(kx + s * .3, .78, v - .27, .02, .02, .3, INOX); } box(kx, .94, k0 + kl - .55, .46, .02, .56, PRETO); shape("cylinder", kx, 1.03, k0 + kl - .42, .2, .16, .2, 0xb23a2e); box(kx, .935, k0 + 1.25, .4, .015, .5, INOX); box(kx - s * .2, 1.1, k0 + 1.25, .03, .32, .03, INOX);
    ponto(kx + s * .75, kz, "Passar um café", () => { world.player.health = Math.min(100, world.player.health + 25); world.notify("Café passado na hora. Vida +25.", 2.4); }, 1);
    // jantar e sala: mesa, sofá, tapete, televisão, quadros
    const mz = Math.min(k0 + kl + .55, D - 4.1), mx = SM + s * .35;
    if (A > 7.6 && SL > 3.6) { shape("cylinder", mx, .74, mz, 1.15, .04, 1.15, E.mad); shape("cylinder", mx, .37, mz, .12, .72, .12, PRETO); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78, x = mx + Math.cos(a) * .82, z = mz + Math.sin(a) * .82; box(x, .45, z, .42, .06, .42, E.tec); box(x + Math.cos(a) * .2, .72, z + Math.sin(a) * .2, .3, .5, .3, E.tec); box(x, .22, z, .05, .42, .05, PRETO); } const p = pos(mx, mz); col.addBox(p.x, p.z, .5, .5, 0, y, y + .8, "móvel"); shape("cylinder", mx, 2.0, mz, .5, .2, .5, 0xffeec2); box(mx, H - .3, mz, .02, .5, .02, PRETO); shape("sphere", mx, .84, mz, .3, .16, .3, 0xe0a52a); }
    const sx = XS + s * .55, tx = X1 - s * .1; box(SM, .012, sz, Math.min(2.6, SL - 1), .02, 2, E.tom); box(sx, .24, sz, .85, .3, 2, E.tec, true); box(sx - s * .34, .58, sz, .2, .62, 2, E.tec); for (const e of [-1, 1]) { box(sx, .42, sz + e * 1, .85, .5, .16, E.tec); box(sx - s * .18, .56, sz + e * .55, .16, .38, .42, e > 0 ? E.tom : BR); }
    box(SM, .34, sz, .6, .05, 1, E.mad, true); box(SM, .17, sz, .4, .3, .7, PRETO); box(tx - s * .12, .3, sz, .36, .5, 1.9, E.mad, true); box(tx - s * .03, 1.35, sz, .05, .78, 1.36, PRETO); box(tx - s * .06, 1.35, sz, .01, .7, 1.28, 0x24435a);
    box(XS + s * .03, 1.6, sz, .03, .7, 1.1, E.tom); box(XS + s * .05, 1.6, sz, .02, .5, .9, BR); shape("cylinder", XS + s * .4, .2, D - .55, .36, .4, .36, 0x8a5f3a); shape("sphere", XS + s * .4, .8, D - .55, .6, .9, .6, 0x3f6b39);
    for (const [x, z] of [[SM, sz], [SM, Zc + 1.4], [SM, mz]]) box(x, H - .07, z, .34, .04, .34, 0xfffdf0); if (E.piso !== PEDRA) for (let z = Zc + .3; z < D; z += .32) box(SM, .013, z, SL, .003, .01, 0x5e4029);
    if (largo) {      // quarto na frente, banheiro atrás
      const [qa, qc] = faixa(X1, s * (W - .12)), QM = (qa + qc) / 2, QL = qc - qa, zq = Zc + Vb;
      parede("z", X1, Zc, D - .16, [[zq + .25, zq + 1.1, 0, 2.1], [Zc + 1.1, Zc + 1.85, 0, 2.1]].filter(([a, c]) => c < D && a > Zc), E.par); parede("x", zq, qa, qc, [], E.par); for (const v of [zq + .25, zq + 1.1, Zc + 1.1, Zc + 1.85]) box(X1, 1.06, v, .2, 2.14, .06, E.mad);
      const bz = D - 1.65; box(s * (W - 1.16), .26, bz, 2, .3, 1.5, E.mad, true); box(s * (W - 1.16), .5, bz, 1.94, .2, 1.44, BR); box(s * (W - 1.5), .61, bz, 1.2, .06, 1.48, E.tom); box(s * (W - .16), .8, bz, .1, 1.1, 1.8, E.mad); for (const e of [-.36, .36]) box(s * (W - .5), .66, bz + e, .4, .14, .6, 0xfdfcf8);
      box(QM + s * .5, 1.15, zq + .36, Math.max(.8, QL - 1.35), 2.3, .55, E.mad, true); box(QM + s * .5, 1.15, zq + .64, .02, 2.2, .01, PRETO); for (const l of [-.06, .06]) box(QM + s * .5 + l, 1.1, zq + .66, .02, .4, .03, INOX); box(QM, H - .07, D - 1.8, .34, .04, .34, 0xfffdf0);
      box(QM, .008, (Zc + zq) / 2, QL - .1, .014, Vb - .1, 0xdfe3e2); box(s * (W - .5), .42, Zc + .42, .62, .84, .5, E.mad, true); box(s * (W - .5), .86, Zc + .42, .66, .05, .54, BR); box(s * (W - .5), 1.6, Zc + .1, .7, .9, .03, 0xc7d6da); shape("cylinder", s * (W - 1.35), .2, Zc + .42, .4, .4, .5, 0xfafafa); box(s * (W - 1.35), .6, Zc + .2, .42, .4, .2, 0xfafafa); box(QM, 1, zq - .85, QL - .3, 2, .02, null, true);
      ponto(s * (W - 2.4), bz, "Descansar", () => { world.player.health = 100; world.notify("Um cochilo com a janela aberta. Vida cheia.", 2.4); }, 1.1);
    }
    }
    b.finish(); for (const q of K.world.rooms.slice(r0)) q.lightPower = 2.5; K.places.splice(n);
    const c = b.group.children.find(o => o.isMesh && o.name === nome); if (c) { c.material = TE.material(); c.castShadow = c.receiveShadow = false; }
    const casa = { r, f, y, b, pontos, rota: [[porta, Zc - .7], [porta, Zc + .9], [SM - s * 1.05, Zc + 2.2], [SM - s * 1.05, D - 1.1], [SM, D - .7], ...BAL ? [[SM, D + .65]] : []].map(([a, c]) => pos(a, c)), chegada: { ...pos(0, -D + 1.15), y, yaw: Math.atan2(r.nx, r.nz) }, gente: (f + Math.round(r.x)) % 3 ? COM ? pos(porta + s * .75, Zc + 2.1) : pos(SM + s * .2, sz - 1.45) : null };
    andares.set(ch, casa); est.andares = andares.size; est.ms = Math.max(est.ms, Math.round(performance.now() - t0));
    return casa;
  }
  function sairDoAndar() {
    if (!aqui) return; aqui.b.group.visible = false; aqui = null; soltarCol(); TE.recortar([]);
  }
  /** Leva ao pavimento f: 0 é a portaria, n é o terraço. */
  function ir(r, f) {
    trava = performance.now() + 2500; sairDoAndar();
    if (f === 0) {
      const p = TE.elevador(r.q);
      if (!p) { const x = r.x + r.nx * 2, z = r.z + r.nz * 2; K.world.move({ x, z, y: I.height(x, z), yaw: Math.atan2(r.nx, r.nz) }); return; }
      K.world.move(p); TE.garantir(r.q); K.world.notify("Portaria", 1.6); return;
    }
    if (f >= r.n) { L.subir(r.q); return; }
    const a = andar(r, f), m = r.m, ex = F(r) + .75; aqui = a; a.b.group.visible = true; abrirCol(r, a.y);
    K.world.move(a.chegada);
    TE.recortar([[m.x + r.nx * ex / 2, m.z + r.nz * ex / 2, m.W, m.D + ex / 2, a.y - .3, a.y + m.pav - .3, { c: r.nz, s: r.nx }, r.tile]]);
    K.world.notify((r.nome ? r.nome + " · " : "") + f + "º andar", 2);
    if (a.gente && !a.gente.feito) { const g = a.gente; g.feito = true; const q = K.world.makePerson(Math.round(Math.abs(r.x * 7 + f * 131)), { prop: true, hat: null }); q.root.position.set(g.x, g.y, g.z); q.root.rotation.y = Math.atan2(-r.nx, -r.nz); q.pose(.016, { mode: "idle", speed: 0 }); a.b.group.add(q.root); }
  }
  /** Painel de elevador em azul e ouro. paradas: [{ t: rótulo, f: número, largo }]. */
  function abrirPainel(titulo, paradas, atual, vai) {
    K ??= window.MTACidadeKit; trava = performance.now() + 2500;
    if (!painel) {
      painel = document.createElement("dialog"); painel.setAttribute("aria-label", "Painel do elevador"); painel.id = "ilha-elevador";
      painel.style.cssText = "width:min(92vw,400px);max-height:86vh;overflow:auto;padding:18px;border:1px solid #c9a24a;border-radius:14px;background:#14213d;color:#fff;font:16px system-ui";
      painel.append(document.createElement("h2"), document.createElement("div")); painel.firstChild.style.margin = "0 0 10px"; painel.lastChild.style.cssText = "display:grid;grid-template-columns:repeat(4,1fr);gap:6px";
      painel.addEventListener("close", () => { trava = performance.now() + 2500; K.world.focusGame(); }); document.body.append(painel);
    }
    painel.firstChild.textContent = titulo;
    painel.lastChild.replaceChildren(...paradas.map(({ t, f, largo }) => { const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.textContent = t; b.dataset.andar = f; if (largo) b.style.gridColumn = "1 / -1"; if (f === atual) b.style.borderColor = "#e8c468"; b.onclick = () => { painel.close(); trava = performance.now() + 2500; vai(f); }; return b; }));
    K.world.releaseControls(); if (!painel.open) painel.showModal();
  }
  function chamar(r) {
    if (r.chamar) { trava = performance.now() + 2500; return r.chamar(); }
    const sobe = medidas(r), l = [{ t: "Terraço", f: r.n, largo: true }]; if (sobe) for (let f = r.n - 1; f > 0; f--) l.push({ t: f + "º", f }); l.push({ t: "Portaria", f: 0, largo: true });
    abrirPainel("Elevador · " + (r.nome || r.q.nome), l, aqui?.r === r ? aqui.f : 0, f => ir(r, f));
  }

  // ---------------------------------------------------------------- quadro a quadro: encostar na porta do elevador chama, sem tecla
  let ax = 0, az = 0;
  setInterval(() => {
    d ??= window.__mtaDebug; const p = d?.player?.pos;
    if (!p || p.x < 1e4 || d.state === "title" || !window.MTACidadeKit || !d.world?.col) return;
    K = window.MTACidadeKit; col = d.world.col; I = window.MTAIlha; L ??= window.MTAIlhaLugares; TE = window.MTAIlhaTerreos;
    if (aqui && (Math.abs(p.y - aqui.y) > 2 || Math.hypot(p.x - aqui.r.m.x, p.z - aqui.r.m.z) > 16)) sairDoAndar();
    const vx = p.x - ax, vz = p.z - az, agora = performance.now(); ax = p.x; az = p.z;
    if (agora < trava || d.state !== "play" || d.player.mode !== "foot" || painel?.open || Math.hypot(vx, vz) < .004) return;
    for (const e of aqui ? [{ ...aqui.chegada, r: aqui.r, larg: 1.5 }] : [...TE.elevadores(), ...fixos]) {
      const a = p.x - e.x, b = p.z - e.z, n = e.r, f = a * n.nx + b * n.nz, l = Math.abs(a * n.nz - b * n.nx);
      if (Math.abs(p.y - e.y) < 1 && f < -.35 && f > -1.4 && l < (e.larg ?? .75) && vx * n.nx + vz * n.nz < -.003) { trava = agora + 2500; chamar(n); return; }
    }
  }, 50);
  return Object.freeze({ torres, andares, est, chegou, medidas, ir, chamar, fixos, painel: abrirPainel, pontos: () => aqui ? aqui.pontos : [], get aqui() { return aqui; }, get fora() { return foraCol.length; } });
})();
