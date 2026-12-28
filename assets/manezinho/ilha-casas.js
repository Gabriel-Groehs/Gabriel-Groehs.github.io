/* Floripa TA — casas em que se entra andando: uma por quadra, em toda a ilha (lista em ilha/casas.js).
   Quem abre e recorta é ilha-terreos.js; aqui ficam a lista, a fachada com porta e janelas e a planta: sala, cozinha e quarto. */
window.MTAIlhaCasas = (() => {
  "use strict";
  const OX = 20000, CEL = 120, grade = new Map();
  // mesma paleta de paredes das casas em ilha-motor.js
  const PAREDE = [0xf4eee0, 0xeadfc6, 0xf1efe9, 0xe3cfa8, 0xdcd9d0, 0xecc9a0, 0xc6d4d2, 0xf7f5ef, 0xe0b48e, 0xc9d6bd, 0xe9d38f, 0xd99f86, 0xb9cad8, 0xf0e3d0, 0xf6f4ee, 0xefece4, 0xf8f6f0];
  const lista = (window.MTAIlhaCasasDados ?? []).map(([x, z, nx, nz, w, alt, cor], k) => ({ k: 5e5 + k, nome: "Casa", cat: "casa", x: x + OX, z, nx, nz, w, alt, cor: PAREDE[cor], fachada: true, numero: 12 + (k * 37) % 1480 }));
  for (const q of lista) { const c = Math.floor(q.x / CEL) + "_" + Math.floor(q.z / CEL); (grade.get(c) ?? grade.set(c, []).get(c)).push(q); }
  function perto(x, z, r) {
    const s = [];
    for (let i = Math.floor((x - r) / CEL); i <= Math.floor((x + r) / CEL); i++) for (let j = Math.floor((z - r) / CEL); j <= Math.floor((z + r) / CEL); j++)
      for (const q of grade.get(i + "_" + j) ?? []) { const d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < r * r) s.push([d, q]); }
    return s.sort((a, b) => a[0] - b[0]).map(q => q[1]);
  }
  const FALAS = ["Ô de casa! Entra, que o café tá no bule.", "Dazumbanda, visita boa! Senta aí, ó.", "Ontem deu tainha na praia, tu perdesse.", "Tás tolo, com esse vento sul ninguém sai de casa.", "Leva um pão de queijo, istepô, tás magro.", "Aqui a gente deixa a porta aberta mesmo."];
  const MAD = 0x9a6b42, ESC = 0x5a3d28, BR = 0xf4f2ec, INOX = 0xb9c0c4, PRETO = 0x1d1f22;

  /** Frente de alvenaria: porta de madeira aberta e janelas com cortina. */
  function fachada({ q, W, D, ALT, box, label }) {
    const vao = 1.2, esq = [0x6b4a30, 0xf2efe8, 0x35556b, 0x4a5c42][q.k % 4], tom = (h, f) => [16, 8, 0].reduce((v, d) => v | Math.min(255, (h >> d & 255) * f | 0) << d, 0), c = tom(q.cor, .84);
    for (const l of [-1, 1]) {
      const larg = W - vao / 2, jan = larg > 1.55 ? Math.min(1.7, larg - .8) : 0, cx = l * (vao / 2 + larg / 2), J0 = .95, J1 = 2.2, z = D - .06;
      if (!jan) { box(cx, ALT / 2, z, larg, ALT, .2, c, true); continue; }
      box(cx, J0 / 2, z, larg, J0, .2, c, true); box(cx, (J1 + ALT) / 2, z, larg, ALT - J1, .2, c);
      const lado = (larg - jan) / 2; for (const e of [-1, 1]) box(cx + e * (jan + lado) / 2, (J0 + J1) / 2, z, lado, J1 - J0, .2, c, true);
      box(cx, (J0 + J1) / 2, z, jan, J1 - J0, .03, null, true); box(cx, (J0 + J1) / 2, z, .05, J1 - J0, .07, esq);
      for (const y of [J0 + .03, J1 - .03]) box(cx, y, z + .03, jan, .06, .2, esq);
      box(cx, J0 - .04, z + .12, jan + .24, .07, .16, 0xd8d3c8);
      for (const e of [-1, 1]) { box(cx + e * jan / 2, (J0 + J1) / 2, z + .03, .06, J1 - J0, .2, esq); if (lado > .42) box(cx + e * (jan / 2 + Math.min(.4, lado) / 2), (J0 + J1) / 2, z + .13, Math.min(.38, lado - .03), J1 - J0 + .06, .04, esq); box(cx + e * (jan / 2 - .2), (J0 + J1) / 2 + .02, z - .17, .34, J1 - J0 + .3, .03, 0xe9e2d2); }
    }
    box(0, (2.15 + ALT) / 2, D - .06, vao, ALT - 2.15, .2, c); box(0, 2.13, D - .04, vao, .08, .26, esq); for (const l of [-1, 1]) box(l * (vao / 2 - .03), 1.06, D - .04, .07, 2.12, .26, esq);
    box(-vao / 2 + .05, 1.05, D - .66, .05, 2.06, 1.06, esq); box(-vao / 2 + .1, 1, D - 1.08, .05, .04, .12, 0xd9b45a);
    box(vao / 2 + .18, 1.95, D + .09, .12, .2, .1, 0xffe0a0); box(vao / 2 + .18, 2.08, D + .1, .18, .04, .16, PRETO);
    // varanda de telha: cobre a emenda da fachada e dá sombra à porta
    const F = 1.75, telha = [0xa2512f, 0xb0603f, 0x8f5a45][q.k % 3], inc = .26, comp = F / Math.cos(inc), y0 = ALT + .02, alt0 = F * Math.tan(inc), pil = q.k % 2 ? 0xbdb8ab : tom(esq, .85);
    box(0, y0 - alt0 / 2 + .02, D + F / 2, W * 2 + .5, .07, comp, telha, false, inc); for (let x = -W - .2; x <= W + .21; x += .3) box(x, y0 - alt0 / 2 + .07, D + F / 2, .1, .06, comp, tom(telha, .82), false, inc);
    box(0, y0 - alt0 - .1, D + F - .16, W * 2 + .3, .14, .12, esq);
    for (const l of [-1, 1]) { box(l * (W - .08), (y0 - alt0 - .17 - .5) / 2, D + F - .16, .16, y0 - alt0 + .33, .16, pil, true); box(l * (W + .02), ALT / 2, D + .05, .16, ALT, .1, 0xc4bfb2); }
    box(0, -.3, D + .055, W * 2, 1.3, .03, tom(q.cor, .6)); box(0, -.32, D + .06, vao, 1.36, .05, 0xb9b2a4);
    const vasoP = l => { box(l * (W - .45), .14, D + .35, .34, .42, .34, 0xa65c3c); }; vasoP(1); vasoP(-1);
    box(0, .012, D - .7, .85, .02, .5, 0x6d5a3c); label(String(q.numero), -vao / 2 - .24, 1.75, D + .06, .34, .2);
  }

  function mobiliar(o) {
    const { q, W, D, ALT, box, shape, foto, gente, ponto, world, vaso, mesa, sorte, d } = o;
    const plano = D * 2 >= 6.6 && W * 2 >= 5.6, zp = plano ? -D + Math.min(3.7, D * .95) : -D, parede = [0xf3ead8, 0xe9efe9, 0xf4f0ea, 0xefe0cb][q.k % 4], tec = [0x3f5d73, 0x7b4a3a, 0x5c6b4a, 0xb08a55, 0x6a6470][q.k % 5];
    // sala: sofá na parede da esquerda, tevê na direita
    const zs = (zp + D) / 2 + .1, L = Math.min(2.1, (D - zp) - 1.7);
    box(-W + .55, .26, zs, .86, .34, L, tec, true); box(-W + .24, .62, zs, .24, .62, L, tec); for (const e of [-1, 1]) { box(-W + .55, .42, zs + e * (L / 2 + .07), .86, .5, .14, tec); box(-W + .5, .58, zs + e * L * .27, .2, .36, .4, [0xe8c468, 0xd9d2c0, 0xb5533c][(q.k + e + 1) % 3]); }
    box(-W + 1.75, .012, zs, 1.9, .02, L + .5, [0x8c3b3b, 0x4d6479, 0x9b8a6b][q.k % 3]); box(-W + 1.72, .36, zs, .6, .05, 1, MAD, true); for (const [a, b] of [[-.24, -.42], [.24, -.42], [-.24, .42], [.24, .42]]) box(-W + 1.72 + a, .17, zs + b, .05, .34, .05, MAD); box(-W + 1.72, .41, zs + .15, .22, .04, .3, 0x4c86b8); shape("cylinder", -W + 1.7, .43, zs - .25, .09, .1, .09, BR);
    box(W - .32, .26, zs, .42, .5, 1.7, ESC, true); box(W - .22, 1.12, zs, .06, .78, 1.35, PRETO); foto("tv", W - .26, 1.12, zs, 1.24, .68, -1); box(W - .3, .53, zs, .2, .04, .5, PRETO);
    foto("painel", -W + .12, 1.75, zs, Math.min(1.5, L), .7, 1); vaso(W - .4, D - .62);
    box(W * .35, ALT - .3, zs, .02, .5, .02, PRETO); shape("sphere", W * .35, ALT - .6, zs, .42, .3, .42, 0xffe9bd);
    if (plano) { const cq = -W * .05; foto("livros", cq, 1.62, zp + .08, Math.min(1.5, W * .55), .8); box(cq, 1.18, zp + .13, Math.min(1.7, W * .62), .05, .18, MAD); box(cq, .42, zp + .24, Math.min(1.6, W * .6), .84, .36, MAD, true); shape("sphere", cq - .5, .98, zp + .24, .2, .26, .2, 0xd9893f); box(cq + .4, .95, zp + .24, .26, .2, .04, BR); shape("cylinder", W * .72 - .35, 2.4, zp + .08, .34, .04, .34, BR, 0, Math.PI / 2); }
    let cama = null, fogao;
    if (plano) {
      // divisória com dois vãos: cozinha à esquerda, quarto à direita
      const xd = W * .08, v0 = [-W + .5 + .5, W - 1.1], gl = .55, H = ALT;
      const trechos = [[-W, v0[0] - gl], [v0[0] + gl, v0[1] - gl], [v0[1] + gl, W]]; for (const [a, b] of trechos) if (b - a > .05) box((a + b) / 2, H / 2, zp, b - a, H, .12, parede, true);
      for (const v of v0) { box(v, (2.12 + H) / 2, zp, gl * 2, H - 2.12, .12, parede); for (const e of [-1, 1]) box(v + e * gl, 1.06, zp, .06, 2.12, .18, BR); box(v, 2.12, zp, gl * 2 + .06, .06, .18, BR); }
      box(xd, H / 2, (zp - D) / 2, .12, H, zp + D, parede, true);
      // quarto
      const cx = (xd + W) / 2, lq = Math.min(1.5, W - xd - 1.3); cama = [cx, -D + 1.15];
      box(cx, .25, -D + 1.15, lq, .3, 1.95, ESC, true); box(cx, .48, -D + 1.18, lq - .04, .2, 1.88, BR); box(cx, .56, -D + 1.55, lq + .02, .08, 1.2, tec); box(cx, .8, -D + .17, lq + .1, .95, .08, ESC); for (const e of lq > 1.2 ? [-1, 1] : [0]) box(cx + e * lq * .25, .64, -D + .5, .5, .14, .34, 0xffffff);
      box(xd + .3, .26, -D + .4, .4, .5, .4, MAD, true); shape("sphere", xd + .3, .72, -D + .4, .24, .24, .24, 0xffe6b0); foto("livros", cx, 1.75, -D + .13, .9, .55); if (W - xd > 2.7) box(W - .36, 1.05, -D + 2.2, .55, 2.1, 1.1, MAD, true);
      // cozinha
      const ck = (-W + xd) / 2, lk = xd + W - .2; bancada(ck, lk);
    } else bancada(0, W * 2 - .3);
    function bancada(cx, larg) {
      const z = -D + .4, n = Math.max(2, Math.floor((larg - .75) / .6));
      box(cx + .36, .43, z, larg - .74, .86, .56, BR, true); box(cx + .36, .885, z + .01, larg - .72, .05, .6, 0x4a4d50); for (let i = 1; i < n; i++) box(cx + .36 - (larg - .74) / 2 + i * (larg - .74) / n, .45, z + .285, .012, .76, .01, 0xb9b4a8);
      box(cx - larg / 2 + .34, .92, z, .64, 1.84, .62, INOX, true); box(cx - larg / 2 + .34, 1.28, z + .315, .62, .015, .01, PRETO); box(cx - larg / 2 + .56, 1.05, z + .33, .03, .5, .03, PRETO);
      fogao = [cx + larg / 2 - .5, z]; box(fogao[0], .47, z + .01, .56, .92, .6, INOX, true); box(fogao[0], .42, z + .32, .44, .4, .01, PRETO); for (const [a, b] of [[-.14, -.13], [.14, -.13], [-.14, .13], [.14, .13]]) shape("cylinder", fogao[0] + a, .945, z + b, .17, .02, .17, PRETO); shape("cylinder", fogao[0] - .14, 1.03, z + .13, .2, .15, .2, 0xb23a2e);
      const px = cx + .2; box(px, .915, z + .02, .46, .02, .36, INOX); box(px, 1.08, z - .16, .03, .3, .03, INOX); box(px, 1.2, z - .08, .03, .03, .18, INOX);
      box(cx + .36, 1.85, z - .1, larg - .74, .62, .34, [MAD, BR, 0x7d9a94][q.k % 3]); for (let i = 1; i < n; i++) box(cx + .36 - (larg - .74) / 2 + i * (larg - .74) / n, 1.85, z + .075, .012, .58, .01, 0x8f8a80); box(cx + .36, 1.27, -D + .115, larg - .74, .7, .02, 0xdfe7e6);
      if (plano && zp + D > 3) mesa(cx + .1, -D + 2.1, MAD);
    }
    gente(1, -W + .62, zs + .3, Math.PI / 2, { sentado: true }); if (sorte(5) < .6) gente(2, fogao[0] - .1, fogao[1] + .72, Math.PI);
    let f = q.k % FALAS.length;
    ponto(-W + 1.35, zs + .35, "Conversar", () => world.notify("“" + FALAS[f++ % FALAS.length] + "”", 3.4));
    ponto(fogao[0] - .2, fogao[1] + 1.15, "Tomar um café", () => { world.player.health = Math.min(100, world.player.health + 20); world.notify("Café passado na hora. Vida +20.", 2.4); });
    if (cama) ponto(cama[0], cama[1] + 1.35, "Descansar até de manhã", () => { world.player.health = 100; d().setHours(8); world.saveProfile(); world.notify("Dormiste que é uma beleza. São 8 da manhã.", 3); });
  }
  return Object.freeze({ lista, perto, fachada, mobiliar, PAREDE });
})();
