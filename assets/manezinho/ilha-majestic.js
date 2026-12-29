/* Floripa TA — Hotel Majestic Palace por dentro: recepção sob a rotunda, elevadores, terraço da piscina, 15 andares de quartos e a suíte da ponta redonda.
   A casca vem de ilha-predios.js, com as faces voltadas para fora: de dentro só se vê o que é montado aqui. Eixos (s, f) iguais aos do modelo:
   s corre ao longo da torre até a ponta redonda, f vai da rua dos fundos para a avenida. A planta interna é inventada. */
window.MTAIlhaMajestic = (() => {
  "use strict";
  const P = window.MTAIlhaPredios; if (!P?.majestic) return undefined;
  const { HA, HT, HN, T0, PE, N } = P.majestic, OX = 32000, C = [22, 8.4], YAW = Math.atan2(HN[0], HN[1]);
  const no = (s, f) => [HA[0] + HT[0] * s + HN[0] * f + OX, HA[1] + HT[1] * s + HN[1] * f];
  const OCRE = 0xdcb067, CREME = 0xf4ecdc, MARM = 0xe9e2d4, ESC = 0x2b2a2e, PRETO = 0x1b1c1f, MAD = 0x6b4630, INOX = 0xb9bfc2, OURO = 0xc9a24a, VINHO = 0x6e1f2a, BR = 0xf8f6f0, FOLHA = 0x3f6b39, LUZ = 0xfffdf0;
  let d = null, K = null, col = null, TE = null, g = 0, base = null;
  const andares = new Map(), pontos = [], gente = [], est = { andares: 0, ms: 0 };

  function tirar(b) { const r = Math.hypot(b.hx, b.hz), k = col.cell; for (let i = Math.floor((b.x - r) / k); i <= Math.floor((b.x + r) / k); i++) for (let j = Math.floor((b.z - r) / k); j <= Math.floor((b.z + r) / k); j++) { const l = col.map.get(col._key(i, j)), n = l?.indexOf(b) ?? -1; if (n >= 0) l.splice(n, 1); } const n = col.all.indexOf(b); if (n >= 0) col.all.splice(n, 1); }
  /** Pavimento no kit do jogo, com as peças em (s, f). */
  function pavimento(id, nome, y) {
    const n = K.places.length, r0 = K.world.rooms.length, [x, z] = no(...C), b = K.place({ id: "majestic-" + id, name: nome, street: "", yaw: YAW, interno: true, x, z, y, w: 44, d: 28 }), o = { b, y, world: K.world };
    o.cx = (s, h, f, ls, lh, lf, cor, sol, inc) => b.box(C[0] - s, h, f - C[1], ls, lh, lf, cor, sol, inc);
    o.fm = (t, s, h, f, ls, lh, lf, cor, giro = 0, p = 0, q = 0) => b.shape(t, C[0] - s, h, f - C[1], ls, lh, lf, cor, giro, p, q);
    o.laje = (s0, s1, f0, f1, h, cor, e = .2) => b.slab(C[0] - (s0 + s1) / 2, (f0 + f1) / 2 - C[1], s1 - s0, f1 - f0, h, cor, e);
    o.sala = (s0, s1, f0, f1, h0, h) => b.room(C[0] - (s0 + s1) / 2, (f0 + f1) / 2 - C[1], s1 - s0, f1 - f0, h0, h);
    o.letra = (t, s, h, f, w, a, giro = 0) => b.label(t, C[0] - s, h, f - C[1], w, a, giro);
    o.em = (s, f, h = 0) => b.pos(C[0] - s, f - C[1], h);
    o.ponto = (s, f, label, use, range = 1.6) => pontos.push({ ...o.em(s, f), range, rise: 1.2, label, use });
    o.pessoa = (seed, s, f, giro, q = {}) => gente.push({ o, seed, s, f, giro, q });
    o.muro = (s, f, hs, hf, h0, h1, giro = 0) => { const [px, pz] = no(s, f); col.addBox(px, pz, hs, hf, Math.atan2(HT[1], HT[0]) - giro, y + h0, y + h1, "móvel"); };
    /** Parede reta com vãos [de, até, y0, y1]; "s" corre em s na posição f = onde; "f" ao contrário. */
    o.parede = (eixo, onde, a0, a1, H, furos, cor, e = .12) => {
      const p = (a, c, y0, y1) => { if (c - a > .02 && y1 - y0 > .02) eixo === "s" ? o.cx((a + c) / 2, (y0 + y1) / 2, onde, c - a, y1 - y0, e, cor, true) : o.cx(onde, (y0 + y1) / 2, (a + c) / 2, e, y1 - y0, c - a, cor, true); };
      let a = a0; for (const [u, v, y0, y1] of [...furos].sort((p, q) => p[0] - q[0])) { p(a, u, 0, H); p(u, v, 0, y0); p(u, v, y1, H); a = v; } p(a, a1, 0, H);
    };
    /** Fila de elevadores numa parede: eixo "s", olhando para +f; ou "f", olhando para +s. */
    o.elevadores = (eixo, onde, meio, quantos, nome) => {
      for (let i = 0; i < quantos; i++) { const u = meio + (i - (quantos - 1) / 2) * 1.75, q = (v, h, sai, l, a, p, cor) => eixo === "s" ? o.cx(v, h, onde + sai, l, a, p, cor) : o.cx(onde + sai, h, v, p, a, l, cor); q(u, 1.18, .03, 1.36, 2.36, .06, OURO); for (const l of [-1, 1]) q(u + l * .27, 1.1, .07, .52, 2.18, .03, 0xd8d2c0); q(u, 1.1, .09, .015, 2.18, .01, PRETO); q(u, 2.46, .06, .36, .13, .04, 0xc8402a); if (i) q(u - .875, 1.15, .05, .13, .28, .03, INOX), q(u - .875, 1.2, .07, .05, .05, .02, 0xf0c766); }
      eixo === "s" ? o.letra(nome, meio, 2.76, onde + .06, 1.9, .24) : o.letra(nome, onde + .06, 2.76, meio, 1.9, .24, -Math.PI / 2);
      const p = eixo === "s" ? o.em(meio, onde + 1.05) : o.em(onde + 1.05, meio), n = eixo === "s" ? HN : HT;
      pontos.push({ ...p, range: 1.5, rise: 1, label: "Elevador · escolher andar", use: chamar }); window.MTAIlhaTorres.fixos.push({ ...p, larg: quantos * .875, r: { nx: n[0], nz: n[1], chamar } });
      return { ...p, yaw: Math.atan2(n[0], n[1]) };
    };
    o.poltrona = (s, f, giro, cor, l = .85) => { const cs = Math.cos(giro), sn = Math.sin(giro), v = (a, c) => [s - (a * cs + c * sn), f + (-a * sn + c * cs)]; const [a, c] = v(0, 0); o.fm("box", a, .26, c, l, .32, .8, cor, giro); const [e, h] = v(0, -.34); o.fm("box", e, .62, h, l, .56, .16, cor, giro); for (const k of [-1, 1]) { const [u, w] = v(k * l / 2, 0); o.fm("box", u, .42, w, .14, .5, .8, cor, giro); } o.muro(s, f, l / 2, .4, 0, .8, 0); };
    o.vaso = (s, f, h = 1) => { o.fm("cylinder", s, .24, f, .46, .48, .46, ESC); for (let i = 0; i < 5; i++) o.fm("sphere", s + Math.sin(i * 2.4) * .16, .62 + h * i * .17, f + Math.cos(i * 2.4) * .16, .6 - i * .06, .5, .6 - i * .06, i & 1 ? 0x35602f : FOLHA); };
    o.fecha = potencia => { b.finish(); for (const r of K.world.rooms.slice(r0)) r.lightPower = potencia; K.places.splice(n); const c = b.group.children.find(q => q.isMesh && q.name === nome); if (c) { c.material = TE.material(); c.castShadow = c.receiveShadow = false; } return o; };
    return o;
  }

  // ---------------------------------------------------------------- recepção: vidro da rotunda, balcão, elevadores, estar e bar
  const S0 = 24, S1 = 43.3, F0 = 1.4, F1 = 25.5, RC = [36.4, 18.6], RR = 7;
  function recepcao() {
    const o = base = pavimento("recepcao", "Hotel Majestic Palace", g + .06), { cx, fm, laje, letra, ponto, pessoa, vaso, poltrona } = o, H = 4.5, world = o.world;
    // o piso segue a curva em fatias; o forro também
    const lim = f => f <= RC[1] ? S1 : RC[0] + Math.sqrt(Math.max(0, RR * RR - (f - RC[1]) ** 2));
    laje(S0, S1, F0, RC[1], 0, MARM, .12); for (let f = RC[1]; f < F1; f += .5) { const s1 = lim(f + .25); laje(S0, s1, f, Math.min(F1, f + .5), 0, MARM, .12); cx((S0 + s1) / 2, H, f + .25, s1 - S0, .08, .5, BR); } cx((S0 + S1) / 2, H, (F0 + RC[1]) / 2, S1 - S0, .08, RC[1] - F0, BR);
    for (let f = F0 + 1.5; f < F1; f += 1.5) cx((S0 + lim(f)) / 2, .003, f, lim(f) - S0, .006, .02, 0xb9ac94); for (let s = S0 + 1.5; s < S1; s += 1.5) { const f1 = s < RC[0] ? F1 : RC[1] + Math.sqrt(Math.max(0, RR * RR - (s - RC[0]) ** 2)); cx(s, .003, (F0 + f1) / 2, .02, .006, f1 - F0, 0xb9ac94); }
    o.sala(S0, S1, F0, F1, 0, H);
    cx(S0 + .05, H / 2, (F0 + F1) / 2, .1, H, F1 - F0, CREME, true); cx((S0 + S1) / 2, H / 2, F0 + .05, S1 - S0, H, .1, CREME, true);
    // capacho da entrada, no rumo da porta da rotunda, e as duas colunas pretas de dentro
    fm("box", 40.2, .012, 22.4, 2.6, .02, 2, 0x4a2a2e, -Math.PI / 4); for (const [s, f] of [[37, 17.6], [33, 21.6], [33, 9.6]]) { fm("cylinder", s, H / 2, f, 1, H, 1, PRETO); fm("cylinder", s, .1, f, 1.16, .2, 1.16, OURO); o.muro(s, f, .46, .46, 0, H); }
    // balcão de granito com painel iluminado, na parede do fundo
    cx(S0 + .14, 1.9, 19, .08, 3.4, 8.2, MAD); for (let f = 15; f <= 23; f += .4) cx(S0 + .2, 1.9, f, .04, 3.4, .05, 0x55361f); cx(S0 + .24, 2.35, 19, .05, 1.1, 5.4, PRETO); letra("HOTEL MAJESTIC PALACE", S0 + .3, 2.35, 19, 5, .62, -Math.PI / 2);
    cx(S0 + 2.4, .53, 19, .7, 1.06, 6.6, PRETO, true); cx(S0 + 2.42, 1.08, 19, .9, .06, 6.8, 0xd9cfba); cx(S0 + 2.77, .12, 19, .02, .06, 6.5, 0xffd9a0); for (const f of [17, 19, 21]) { cx(S0 + 2.2, 1.27, f, .05, .32, .5, 0x24272b); cx(S0 + 2.2, 1.12, f, .16, .03, .2, INOX); } fm("sphere", S0 + 2.45, 1.32, 22, .42, .42, .42, 0xb03a5a); fm("cylinder", S0 + 2.45, 1.16, 22, .18, .16, .18, BR);
    for (const [k, f] of [[1, 17.4], [2, 20.6]]) pessoa(7000 + k, S0 + 1.3, f, -Math.PI / 2, { shirt: 0x1f2430 });
    ponto(S0 + 3.6, 19, "Fazer o check-in · R$ 180", () => { const v = world.save; if (v.money < 180) { world.notify("Saldo insuficiente.", 2.2); return; } v.money -= 180; world.player.health = 100; world.saveProfile(); world.notify("Bem-vindo ao Majestic. A suíte da ponta fica no andar que você escolher. Vida cheia · R$ 180", 4); });
    o.chegada = o.elevadores("f", S0 + .1, 10.4, 3, "ELEVADORES");
    cx(S0 + 4.6, .012, 10.4, 7, .02, 2.2, VINHO);
    // estar junto ao vidro da avenida: tapete, sofás, mesas baixas, lustre
    cx(31.5, .012, 23, 6, .02, 3.4, 0x35404e); for (const s of [29.4, 31.4, 33.4]) poltrona(s, 24.2, Math.PI, 0x8a6a4a); for (const s of [30.4, 32.4]) poltrona(s, 21.9, 0, 0xc9b28c); cx(31.4, .36, 23.05, 1.6, .06, .6, MAD, true); cx(31.4, .17, 23.05, 1.2, .3, .3, ESC);
    cx(40.4, .012, 12.8, 3.6, .02, 5.4, 0x35404e); for (const f of [10.8, 12.8, 14.8]) poltrona(42.3, f, Math.PI / 2, 0x8a6a4a); for (const f of [11.8, 13.8]) poltrona(39, f, -Math.PI / 2, 0xc9b28c); cx(40.6, .36, 12.8, .7, .06, 1.8, MAD, true);
    for (let i = 0; i < 46; i++) { const a = i * 2.4, r = .28 * Math.sqrt(i); fm("sphere", 34.6 + Math.cos(a) * r, 3.75 - (r < 1 ? .5 * (1 - r) : 0) - (i % 4) * .1, 15 + Math.sin(a) * r, .13, .13, .13, 0xfff0c4); } fm("cylinder", 34.6, H - .1, 15, 2.4, .1, 2.4, OURO);
    for (let s = S0 + 2; s < S1 - 1; s += 3.2) for (let f = F0 + 2; f < 23; f += 3.4) cx(s, H - .06, f, .5, .04, .5, LUZ);
    // bar do lobby, no canto da rua dos fundos
    cx(30, .55, 4.2, 7, 1.1, .6, MAD, true); cx(30, 1.12, 4.22, 7.2, .06, .8, PRETO); cx(30, 1.9, F0 + .3, 7, 2.6, .4, 0x4a2f20, true); for (const h of [1.3, 1.9, 2.5]) { cx(30, h, F0 + .54, 6.8, .04, .3, OURO); for (let i = 0; i < 26; i++) fm("cylinder", 26.8 + i * .26, h + .17, F0 + .54, .085, .28, .085, [0x1f4a2a, 0x7a3b12, 0xc9a24a, 0xe8e2d2, 0x5a1420][i % 5]); }
    for (let s = 27; s < 33.6; s += 1.1) { fm("cylinder", s, .72, 5.1, .4, .08, .4, VINHO); fm("cylinder", s, .36, 5.1, .07, .72, .07, INOX); } letra("BAR", 30, 3.45, F0 + .16, 1.4, .4); pessoa(7011, 30.5, 3, 0, { shirt: BR });
    ponto(30, 5.6, "Café e vista para a avenida · R$ 22", () => { const v = world.save; if (v.money < 22) { world.notify("Saldo insuficiente.", 2.2); return; } v.money -= 22; world.player.health = Math.min(100, world.player.health + 50); world.saveProfile(); world.notify("Espresso servido no balcão. Vida +50 · R$ 22", 2.8); });
    for (const [s, f] of [[36.4, 5.6], [39.6, 5.6], [38, 8.2]]) { fm("cylinder", s, .74, f, .9, .04, .9, MAD); fm("cylinder", s, .37, f, .1, .72, .1, ESC); o.muro(s, f, .35, .35, 0, .8); for (const e of [-1, 1]) { cx(s + e * .75, .45, f, .44, .07, .44, VINHO); cx(s + e * .95, .75, f, .06, .56, .44, VINHO); cx(s + e * .75, .22, f, .06, .44, .06, ESC); } }
    vaso(S0 + .8, 14.2, 1.2); vaso(S0 + .8, 24.6, 1.2); vaso(42.6, 17.4, 1.2); vaso(42.6, 2.2, 1.2); pessoa(7021, 31.4, 20.9, 0); pessoa(7022, 40.4, 9.8, Math.PI / 2);
    // na calçada coberta: o púlpito do manobrista, como na foto
    cx(39.3, .56, 26.2, .62, 1.12, .62, PRETO, true); cx(39.3, 1.13, 26.2, .72, .04, .72, OURO); pessoa(7031, 38.9, 27.4, 0, { shirt: 0x1f2430 });
    o.fecha(2.5);
    // terraço da piscina: o modelo já desenha; aqui entram o chão que se pisa, a guarda e a volta
    const t = piscina = pavimento("piscina", "Majestic · Terraço da piscina", g + 15.32);
    t.laje(1, 44, 15.45, RC[1], .02, 0xc9bda6, .02); t.laje(1, 37, RC[1], 26.6, .02, 0xc9bda6, .02); t.laje(37, 42.2, RC[1], 24.4, .02, 0xc9bda6, .02); t.laje(41.55, 44, 1, 15.45, .02, 0xc9bda6, .02);
    for (const [s, f, hs, hf, a] of [[18.5, 27.1, 18.5, .15, 0], [44.5, 9.5, .15, 9.8, 0], [.5, 21.4, .15, 6, 0], [42.6, 24.9, 3.9, .15, -Math.PI / 4], [18.5, 22, 8.6, 3.3, 0]]) t.muro(s, f, hs, hf, 0, 1.4, a);
    t.muro(43, .5, 1.6, .15, 0, 1.4); t.chegada = t.elevadores("s", 16.42, 21.9, 2, "TERRAÇO");
    for (const s of [6, 32, 36]) { t.cx(s, .36, 21, .8, .08, 1.9, BR, true); t.cx(s, .6, 20.2, .8, .5, .1, BR); } t.cx(4.6, .55, 17, 4, 1.1, .7, MAD, true); t.cx(4.6, 1.13, 17, 4.2, .06, .9, 0xd9cfba); t.cx(4.6, 2.6, 17, 5, .1, 2.6, 0xf3ead8); for (const s of [2.4, 6.8]) t.cx(s, 1.3, 18, .1, 2.6, .1, MAD); t.pessoa(7041, 4.6, 16, 0, { shirt: BR });
    t.ponto(12, 26.2, "Dar um mergulho na piscina", () => { world.player.health = 100; world.notify("Água morna e a Beira-Mar lá embaixo. Vida cheia.", 2.8); }, 2.4); t.ponto(28, 19.8, "Dar um mergulho na piscina", () => { world.player.health = 100; world.notify("Água morna e a Beira-Mar lá embaixo. Vida cheia.", 2.8); }, 2.2);
    t.fecha(1);
  }
  let piscina = null;

  // ---------------------------------------------------------------- andar de quartos
  const TOM = [0x35576b, 0x8a3a34, 0x4f6b4a, 0xb98a3a];
  /** O bloco maciço daquele andar sai da colisão: lá dentro valem as paredes montadas aqui. */
  function semBloco(q) { const l = [], [x, z] = no(23, 8.4); col.query(x, z, 2, b => { if (b.tag === "bld" && Math.abs(b.y0 - P.majestic.piso(q)) < .02 && Math.hypot(b.x - x, b.z - z) < 1) l.push(b); }); l.forEach(tirar); }
  function andar(q) {
    if (andares.has(q)) return andares.get(q);
    const t0 = performance.now(), w = q + 1, o = pavimento("andar-" + w, "Majestic · " + (w + 3) + "º andar", g + T0 + q * PE + .12), { cx, fm, laje, letra, ponto, parede, world } = o, H = PE - .34, CR = 0xefe6d6, tom = TOM[q % 4], num = (w + 3) * 100;
    semBloco(q);
    laje(4.6, 34.7, 1.5, 15.3, 0, 0xcbb894, .16); fm("cylinder", 34.6, -.08, 8.4, 12.2, .16, 12.2, 0xcbb894); laje(34.7, 40.8, 2.3, 14.5, 0, 0xcbb894, .02); cx(19.65, H, 8.4, 30.1, .06, 13.8, BR); fm("cylinder", 34.6, H + .01, 8.4, 12.2, .06, 12.2, BR);
    o.sala(4.6, 40.8, 1.5, 15.3, 0, H);
    // corredor com tapete, arandelas e portas numeradas; hall dos elevadores aberto para o vidro da torre
    cx(19.8, .012, 8.4, 29.4, .02, 1.5, VINHO); for (const f of [7.72, 9.08]) cx(19.8, .014, f, 29.4, .022, .06, OURO);
    const A = 25.1, B = 30.7, PQ = 26.1;      // quarto aberto entre A e B; porta em PQ
    parede("s", 7.4, 4.6, 34.7, H, [], CR); parede("s", 9.4, 4.6, 18.9, H, [], CR); parede("s", 9.4, A, 34.7, H, [[PQ - .48, PQ + .48, 0, 2.12]], CR); parede("f", 4.7, 7.4, 9.4, H, [], CR); parede("f", 34.7, 1.5, 15.3, H, [[7.9, 8.9, 0, 2.12]], CR);
    for (const s of [18.9, A]) parede("f", s, 9.4, 15.3, H, [], CR);
    cx(22, H / 2, 15.22, 6, H, .02, null, true); for (let s = 19.2; s < 25; s += 1.45) cx(s, H / 2, 15.2, .06, H, .06, INOX); cx(22, .5, 15.16, 6, .05, .05, INOX); cx(22, .012, 12.4, 4, .02, 3.4, 0x35404e); o.poltrona(20, 13.4, Math.PI / 2 * 3, 0xc9b28c); o.poltrona(20, 12, Math.PI / 2 * 3, 0xc9b28c); o.vaso(24.4, 14.4, .9); cx(18.99, 1.6, 12.6, .03, .9, 1.4, OURO); cx(19.02, 1.6, 12.6, .03, .74, 1.24, tom);
    o.chegada = o.elevadores("s", 7.46, 22, 3, (w + 3) + "º ANDAR"); ponto(22, 14.3, "Olhar a vista", () => { world.player.health = 100; world.notify("A Beira-Mar inteira pela janela do hotel. Vida cheia.", 2.6); }, 1.1);
    const porta = (s, f, l, n) => { cx(s, 1.06, f + l * .07, .92, 2.12, .05, 0x7a5236, true); for (const e of [-.5, .5]) cx(s + e, 1.08, f + l * .08, .08, 2.18, .08, 0x55361f); cx(s - .34, 1.02, f + l * .12, .06, .2, .03, INOX); letra(String(n), s, 1.62, f + l * .1, .36, .17, l > 0 ? 0 : Math.PI); };
    let n = 1; for (const s of [6.6, 10.3, 14, 17.6, 26.6, 30.3, 33.6]) porta(s, 7.4, 1, num + n++); for (const s of [6.6, 10.3, 14, 17.6, 32.6]) porta(s, 9.4, -1, num + n++);
    for (let s = 6; s < 34; s += 4) { cx(s, H - .06, 8.4, .4, .04, .4, LUZ); cx(s + 1.8, 1.85, 7.5, .16, .34, .1, 0xffe9b8); }
    // quarto: cama de casal, escrivaninha, televisão, banheiro de vidro, janela em fita para a baía
    const J0 = 27.8, J1 = 30.5; parede("s", 15.24, A, B, H, [[J0, J1, .9, 2.35]], CR); parede("f", B, 9.4, 15.3, H, [], CR); cx((J0 + J1) / 2, 1.62, 15.24, J1 - J0, 1.45, .02, null, true); cx((J0 + J1) / 2, 1.62, 15.2, .05, 1.45, .06, 0x39474b); for (const s of [J0 - .15, J1 + .02]) for (let i = 0; i < 4; i++) cx(s + (i - 1.5) * .08, 1.35, 15.08 - (i & 1) * .03, .07, 2.6, .03, 0xe9dfc9);
    for (const e of [-.52, .52]) cx(PQ + e, 1.08, 9.4, .08, 2.18, .2, 0x55361f); cx(PQ, 2.18, 9.4, 1.12, .08, .2, 0x55361f); cx(PQ - .5, 1.05, 9.9, .05, 2.08, .86, 0x7a5236); letra(String(num + 20), PQ + .8, 1.62, 9.31, .36, .17, Math.PI);
    cx(27.9, .012, 12.6, 5.4, .02, 5.4, 0x6e6558); cx(B - 1.15, .28, 13.3, 2.05, .34, 1.7, MAD, true); cx(B - 1.15, .54, 13.3, 2, .22, 1.66, BR); cx(B - 1.62, .67, 13.3, .8, .04, 1.7, tom); cx(B - .1, .95, 13.3, .08, 1.3, 2.4, 0x7a5236); for (const e of [-.4, .4]) cx(B - .46, .72, 13.3 + e, .4, .16, .62, BR); for (const e of [-1.15, 1.15]) { cx(B - .35, .28, 13.3 + e, .45, .56, .42, MAD); fm("cylinder", B - .35, .74, 13.3 + e, .26, .3, .26, 0xffeec2); }
    cx(A + .32, .74, 13.2, .5, .05, 2, MAD, true); cx(A + .1, 1.45, 13.2, .05, .72, 1.25, PRETO); cx(A + .13, 1.45, 13.2, .01, .64, 1.17, 0x24435a); cx(A + .9, .45, 13.8, .44, .08, .44, tom); cx(A + 1.1, .76, 13.8, .06, .56, .44, tom); cx(A + .32, .36, 12.5, .48, .68, .5, 0x3a3d42);
    parede("f", 28.1, 9.4, 11.9, H, [[10.5, 11.3, 0, 2.1]], CR); parede("s", 11.9, 28.1, B, H, [], CR); cx(29.4, .02, 10.65, 2.5, .03, 2.4, 0xdfe3e2); cx(B - .4, .42, 10, .56, .84, .9, MAD, true); cx(B - .4, .86, 10, .6, .05, 1, BR); cx(B - .1, 1.6, 10, .03, .9, .9, 0xc7d6da); cx(29.3, 1, 11.2, .02, 2, 1.3, null, true); fm("cylinder", 29.1, .2, 9.85, .42, .4, .5, BR);
    cx(28, H - .06, 13, .4, .04, .4, LUZ); cx(29.4, H - .06, 10.6, .3, .04, .3, LUZ);
    ponto(B - 2.7, 13.3, "Descansar", () => { world.player.health = 100; world.notify("Soneca de hotel com vista para a baía. Vida cheia.", 2.6); }, 1.2);
    // suíte da ponta: janelão em meia-lua
    const R = 6, seg = 14; for (let i = 0; i <= seg; i++) { const a = -Math.PI / 2 + i * Math.PI / seg, s = 34.75 + Math.cos(a) * R, f = 8.4 + Math.sin(a) * R; fm("box", s, H / 2, f, .07, H, .07, 0x86a4a8, a); if (i < seg) { const m = a + Math.PI / seg / 2, L = R * Math.PI / seg, S = 34.75 + Math.cos(m) * R, F = 8.4 + Math.sin(m) * R; o.muro(S, F, .08, L / 2 + .05, 0, H, m); fm("box", S, .06, F, .1, .12, L, 0x86a4a8, m); fm("box", S, H - .1, F, .1, .16, L, ESC, m); } }
    for (const [f0, f1] of [[1.5, 2.4], [14.4, 15.3]]) cx(34.8, H / 2, (f0 + f1) / 2, .1, H, f1 - f0, CR, true);
    for (const e of [-.54, .54]) cx(34.7, 1.08, 8.4 + e, .2, 2.18, .08, 0x55361f); cx(35.2, 1.05, 7.86, .9, 2.08, .05, 0x7a5236); letra("SUÍTE " + num, 34.62, 1.62, 9.35, .7, .17, Math.PI / 2);
    fm("cylinder", 37.4, .012, 7.9, 6.4, .02, 6.4, 0x55504a); cx(36, .3, 4.9, 2, .36, 2.1, MAD, true); cx(36, .58, 4.9, 1.94, .24, 2.04, BR); cx(36.4, .72, 4.9, .9, .04, 2.08, tom); cx(34.95, 1, 4.9, .1, 1.5, 3.2, 0x7a5236); for (const e of [-.5, .5]) cx(35.3, .78, 4.9 + e, .42, .18, .74, BR); for (const e of [-1.35, 1.35]) { cx(35.2, .28, 4.9 + e, .45, .56, .42, MAD); fm("cylinder", 35.2, .74, 4.9 + e, .28, .32, .28, 0xffeec2); }
    o.poltrona(38.7, 11, Math.PI * .75, 0xc9b28c, 1.7); o.poltrona(37.2, 12.6, Math.PI * .95, 0xc9b28c); fm("cylinder", 38, .4, 10.1, .8, .05, .8, MAD); fm("cylinder", 38, .2, 10.1, .1, .4, .1, OURO); fm("sphere", 38, .52, 10.1, .26, .18, .26, 0xb03a5a); cx(35.1, .45, 12.4, .5, .9, 2, MAD, true); cx(34.86, 1.55, 12.4, .05, .8, 1.4, PRETO); cx(34.9, 1.55, 12.4, .01, .72, 1.32, 0x24435a); fm("cylinder", 35.1, 1.02, 13.1, .18, .24, .18, 0xc8d6d8); fm("cylinder", 35.1, 1.05, 13.1, .07, .4, .07, 0x1f4a2a); o.vaso(36, 13.6, .8);
    fm("cylinder", 37.4, H - .06, 8.4, 2, .06, 2, OURO); fm("cylinder", 37.4, H - .1, 8.4, 1.7, .05, 1.7, LUZ);
    ponto(39.6, 8.4, "Ver a baía da suíte", () => { world.player.health = 100; world.notify("Da ponta do Majestic dá para ver as pontes e a Beira-Mar inteira. Vida cheia.", 3.2); }, 1.2);
    o.fecha(2.5); if (q % 2) { o.pessoa(7100 + q, 15, 8.4, Math.PI / 2, {}); }
    andares.set(q, o); est.andares = andares.size; est.ms = Math.max(est.ms, Math.round(performance.now() - t0)); return o;
  }

  // ---------------------------------------------------------------- elevador
  let atual = 0, corte = false;
  /** O terreno sobe para a rua dos fundos: sai de dentro da recepção. */
  const vao = (s0, s1, f0, f1) => { const [x, z] = no((s0 + s1) / 2, (f0 + f1) / 2); return [x, z, (s1 - s0) / 2, (f1 - f0) / 2, g - 2, g + 4.4, { c: HN[1], s: HN[0] }, "0_-4"]; };
  function ir(i) {
    const o = i === 0 ? base : i === 1 ? piscina : andar(i - 2); atual = i; K.world.move(o.chegada); K.world.notify(i === 0 ? "Recepção" : i === 1 ? "Terraço da piscina" : (i + 2) + "º andar · suíte na ponta", 2.2); visiveis();
  }
  function chamar() { window.MTAIlhaTorres.painel("Elevador · Hotel Majestic", [...Array.from({ length: N }, (_, q) => ({ t: (N - q + 3) + "º", f: N - q + 1 })), { t: "Terraço da piscina", f: 1, largo: true }, { t: "Recepção", f: 0, largo: true }], atual, ir); }
  function visiveis() {
    const p = d.player.pos, [x, z] = no(...C), longe = Math.hypot(p.x - x, p.z - z);
    const v = longe < 90 && p.y < g + 6; if (v !== corte && window.MTAIlha.tiles.get("0_-4")?.montado) { corte = v; TE.recortar(v ? [vao(S0, S1, F0, RC[1]), vao(S0, 40.6, RC[1], F1)] : [], "majestic"); }
    base.b.group.visible = v; piscina.b.group.visible = longe < 90 && Math.abs(p.y - piscina.y) < 14; for (const o of andares.values()) o.b.group.visible = longe < 40 && Math.abs(p.y - o.y) < 2.2;
  }
  setInterval(() => {
    d ??= window.__mtaDebug; const p = d?.player?.pos; if (!p || p.x < 1e4 || d.state === "title") return;
    const [x, z] = no(...C), longe = Math.hypot(p.x - x, p.z - z);
    if (!base) { if (longe > 130 || !P.majestic.g || !window.MTACidadeKit || !window.MTAIlha?.cercado(x, z) || !d.world?.col || !window.MTAIlhaTorres) return; K = window.MTACidadeKit; col = d.world.col; TE = window.MTAIlhaTerreos; g = P.majestic.g; recepcao(); visiveis(); return; }
    if (longe > 200) return; visiveis();
    // ladrilho recarregado: o bloco dos andares já abertos volta e precisa sair de novo
    if (p.y > g + 10 && longe < 40) for (const q of andares.keys()) semBloco(q);
    const i = gente.findIndex(q => q.o.b.group.visible); if (i < 0 || longe > 45) return;
    const [q] = gente.splice(i, 1), a = K.world.makePerson(q.seed, { prop: true, hat: null, ...q.q }), e = q.o.em(q.s, q.f); a.root.position.set(e.x, e.y, e.z); a.root.rotation.y = YAW + q.giro; a.pose(.016, { mode: "idle", speed: 0 }); q.o.b.group.add(a.root);
  }, 300);
  return Object.freeze({ est, andares, ir, chamar, no, get base() { return base; }, get piscina() { return piscina; }, pontos: () => { if (!base || !d) return []; const p = d.player.pos, [x, z] = no(...C); if (Math.hypot(p.x - x, p.z - z) > 45) return []; return pontos.filter(q => Math.abs(q.y - p.y) < 2.4); } });
})();
