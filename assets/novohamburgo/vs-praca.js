/* Vale dos Sinos GTA — Praça do Imigrante, a "Praça das Pombas" do povo: as oito Bancas, o calçamento em ondas, o chafariz de piso, os ombrelones,
   o chimarródromo, a faixa elevada que liga ao Calçadão, a canaleta de concreto dos ônibus e as pombas.
   Medidas: contorno da praça e caminhos do OpenStreetMap, telhado das Bancas e ondas na vista aérea. Bancas (balcão de lajota, portas de enrolar
   numeradas, beiral branco, cobertura azul de policarbonato, 28 mesas e 56 cadeiras, divisórias, lixeiras de concreto, ponta curva com tijolo de
   vidro) por fotos de jornal de 2019 e 2023. O que cada banca vende e os preços são inventados. As fotos não vão no jogo. Entra depois de vs-centro.js. */
window.VSPraca = (() => {
  "use strict";
  const D = window.MTAIlhaMarcosDados, M = window.MTAIlhaMarcos, X = M?.pecas?.vs, S = window.VSCentro;
  if (!D || !X || !S || !D.pracas?.some(p => p[0] === "Praça do Imigrante")) return null;
  const { obra, lin, C, LISO, local } = M.pecas, { novo, dizer } = X, { claro, painel, naParede, cx, sorte, painelCores, fonte } = S.kit, { mundo } = S;
  const METAL = [12, 4], GRES = [12, 5], TABUA = [12, 6], VIDRO = [8, 3], REBOCO = [8, 0], PEDRA = [11, 4], TELHA = [7, 0], PORTA = [11, 7];
  const est = { aves: 0, voando: 0, gente: 0, erro: "" }, OX = () => window.MTAIlha.OX;

  // ================================================================ as Bancas
  const BANCAS = [["CACHORRO-QUENTE", 0xd8301f, [["Cachorro-quente especial", 13], ["Copo de refri", 5], ["Açaí 400 ml", 16], ["Torrada", 12]], "Cachorro-quente especial", 13, 35], ["PASTEL", 0xe9a21c, [["Pastel de carne", 9], ["Pastel de queijo", 9], ["Pastel de banana", 10], ["Caldo de cana", 8]], "Pastel de carne", 9, 25],
    ["XIS", 0x2f7f4a, [["Xis salada", 22], ["Xis coração", 29], ["Xis galinha", 24], ["Batata frita", 18]], "Xis coração", 29, 60], ["CAFÉ E CUCA", 0x6b4527, [["Café passado", 5], ["Cuca de uva", 8], ["Pão com linguiça", 12], ["Torta de bolacha", 10]], "Café com cuca", 13, 30],
    ["SUCOS", 0xe8641c, [["Laranja natural", 9], ["Vitamina de fruta", 12], ["Salada de fruta", 11], ["Água de coco", 9]], "Suco de laranja natural", 9, 25], ["SALGADOS", 0x35506e, [["Coxinha", 7], ["Risole", 7], ["Enroladinho", 6], ["Bolinho de batata", 8]], "Coxinha e bolinho", 15, 32],
    ["LANCHES NA CHAPA", 0x5a3a22, [["Bauru", 24], ["Misto quente", 13], ["À la minuta", 27], ["Chope 300 ml", 9]], "À la minuta", 27, 70], ["AÇAÍ", 0x5a2f7a, [["Açaí 300 ml", 13], ["Açaí 500 ml", 19], ["Milk-shake", 15], ["Sorvete", 8]], "Açaí 500 ml", 19, 40]];
  const qB = { c: [447.3, 28.9], n: [.989, -.15], w: 39, d: 10, troca: [] };
  {
    const q = qB, W = q.w / 2, VP = -1.4, FB = -5, BE = 1.6, CO = 5, U0 = -W + 2.2, PA = (2 * W - 4.4) / 8, H = 3.1;
    const r = { nome: "Bancas da Praça do Imigrante", q, y: 0, piso: [-W, W, VP, CO + .1], rampas: [], gente: [], pontos: [], solto: true, tol: .62 };
    const mesas = []; for (let i = 0; i < 14; i++) for (const v of [2.55, 4.05]) mesas.push([-W + 1.6 + i * 2.76 + (v > 3 ? .3 : 0), v]);
    BANCAS.forEach((b, i) => { const u = U0 + (i + .5) * PA; r.pontos.push({ u, v: VP + .75, t: b[3], p: b[4], vida: b[5] }); if (i % 2 === 0) r.gente.push([u + .6, VP - .95, 0, 1, "idle"]); if (i % 3 === 1) r.gente.push([u - .5, VP + .75, 0, -1, "idle"]); });
    r.gente.push([-W + 2, 1.1, 1, 0, "walk", 0, [W - 2, 1.1, 1.1]], [W - 4, .5, -1, 0, "walk", 0, [-W + 5, .5, .9]]);
    const peca = (L, k) => { // o que se vê por cima do balcão
      const br = lin(0xf2f1ea), PT = lin(0x24282c), IN = lin(0xc9cfd2);
      return i => {
        const u = U0 + (i + .5) * PA, a = PA - .5, b = BANCAS[i], cor = lin(b[1]), bar = i === 6, pa = bar ? lin(0x6b4128) : br, B = (x, v, h, w, al, d, c) => L.bloco(u + x, v, h, w, al, d, c);
        L.placa(u - PA / 2, u + PA / 2, FB + .14, 0, H, pa, LISO); for (const s of [-1, 1]) L.lado(-s, u + s * (PA / 2 - .05), FB + .1, VP, 0, H, pa, LISO); L.o.face([L.P(u - PA / 2, FB, H - .04), L.P(u + PA / 2, FB, H - .04), L.P(u + PA / 2, VP, H - .04), L.P(u - PA / 2, VP, H - .04)], [0, -1, 0], lin(0xf4f3ee), LISO);
        L.o.face([L.P(u - PA / 2, FB, .03), L.P(u + PA / 2, FB, .03), L.P(u + PA / 2, VP, .03), L.P(u - PA / 2, VP, .03)], [0, 1, 0], lin(0x8f8d86), LISO);
        if (!bar) { for (let h = 1; h < 12; h++) L.placa(u - PA / 2, u + PA / 2, FB + .15, h * .26, h * .26 + .008, lin(0xcfd2cc), LISO); for (let x = -7; x <= 7; x++) L.placa(u + x * .3, u + x * .3 + .008, FB + .15, 0, H, lin(0xcfd2cc), LISO); }
        else for (let x = -9; x <= 9; x++) L.placa(u + x * .22, u + x * .22 + .012, FB + .15, 0, H, lin(0x4a2a18), LISO);
        // basculante, geladeiras, estante, máquina de suco, estufa de salgados, chapa e cafeteira
        if (!bar) { L.placa(u - 1.75, u - .75, FB + .17, 2.15, 2.75, lin(0xdcebf0), LISO); for (let g = 0; g < 5; g++) L.placa(u - 1.75 + g * .245, u - 1.73 + g * .245, FB + .18, 2.15, 2.75, PT, LISO); }
        for (const [x, c] of [[-1.35, 0x1d3f7a], [-.6, 0xc8161d]].slice(0, i % 3 ? 1 : 2)) { B(x, FB + .55, 0, .68, 1.95, .7, lin(c)); L.placa(u + x - .27, u + x + .27, FB + .92, .3, 1.6, lin(0xeaf3f5), LISO); for (let l = 0; l < 5; l++) for (let g = 0; g < 5; g++) B(x - .2 + g * .1, FB + .93, .36 + l * .25, .07, .18, .02, lin([0xc8161d, 0x2f7f4a, 0xf0a020, 0x24282c, 0x3a78c8][(l * 2 + g + i) % 5])); }
        for (let l = 0; l < 4; l++) { B(1, FB + .4, 1 + l * .42, 1.7, .03, .4, bar ? lin(0x4a2a18) : IN); for (let g = 0; g < 9; g++) { const s = sorte(g + l * 9, i); if (s > .16) L.gomo(u + .3 + g * .18, FB + .42, .055, 1.03 + l * .42, .05, 1.17 + l * .42 + s * .12, lin([0xd8c7a0, 0xc8161d, 0x3f8f5f, 0xe9e4d8, 0x8a5a34, 0xe0a030][(g * 3 + l + i) % 6]), LISO, 6); } }
        B(0, VP - .02, 1.12, a, .05, .62, PT); B(0, FB + 1.9, 0, a - 1.3, .9, .6, IN); B(-.4, FB + 1.9, .9, .9, .07, .5, PT);
        B(-a / 2 + .42, VP - .1, 1.17, .42, .18, .34, lin(0x3a4046)); B(-a / 2 + .42, VP - .1, 1.35, .4, .34, .32, lin(i === 7 ? 0x7a3f8f : 0xf09a1c)); B(-a / 2 + .42, VP - .1, 1.69, .42, .06, .34, IN);
        const es = a / 2 - .75; B(es, VP - .1, 1.17, 1.1, .05, .42, IN); for (let l = 0; l < 2; l++) { B(es, VP - .1, 1.17 + l * .24, 1.08, .02, .4, IN); for (let g = 0; g < 7; g++) L.gomo(u + es - .45 + g * .15, VP - .08, .055, 1.2 + l * .24, .035, 1.28 + l * .24, lin([0xd59a4f, 0xb5703a, 0xe5c07a][(g + i + l) % 3]), LISO, 6); } for (const s of [-1, 1]) B(es + s * .54, VP - .1, 1.17, .03, .52, .42, IN); B(es, VP - .1, 1.69, 1.12, .04, .44, IN);
        B(.1, VP - .25, 1.17, .34, .36, .3, PT); B(.1, VP - .1, 1.3, .2, .05, .04, lin(0xe9b01c)); for (let g = 0; g < 3; g++) L.gomo(u + .5 + g * .1, VP, .035, 1.17, .03, 1.34, lin([0xc8161d, 0xe9b01c, 0xf4f1e8][g]), LISO, 6);
        L.bloco(u, VP - .7, H - .16, 1.7, .07, .12, lin(0xfffdf2)); 
      };
    };
    const erguer = k => {
      const hs = []; for (let a = -4; a <= 4; a++) for (const v of [FB, 0, CO]) { const p = mundo(q, a * W / 4, v); hs.push(k.solo(p[0], p[1])); }
      const y = Math.max(...hs) + .03, o = obra(k), i = claro(k, .8), t = claro(k, 1.05), L = local(o, q.c[0], q.c[1], q.n, y), Li = local(i, q.c[0], q.c[1], q.n, y); L.o = o; Li.o = i; r.y = y;
      const PE = lin(0xeec08a), LJ = lin(0xb9b4aa), AC = lin(0x4d5a63), CA = lin(0x9aa3a6), PT = lin(0x22262a), MD = lin(0xb4692c), CZ = lin(0xaaa79e), br = lin(0xeceae3);
      L.bloco(0, 0, -2, 2 * W + .1, 2, 10.1, CZ); for (let g = 1; g < 65; g++) L.bloco(-W + g * .6, 1.8, 0, .014, .004, 6.4, lin(0x5e5c56)); for (let g = 0; g < 11; g++) L.bloco(0, VP + .3 + g * .6, 0, 2 * W, .004, .014, lin(0x5e5c56)); L.bloco(0, CO + .25, -2.2, 2 * W, 2.02, .5, lin(0xb5b1a7)); L.placa(-W, W, 1.35, .012, .02, PT, LISO); L.bloco(0, 1.35, 0, 2 * W, .012, .22, PT, METAL, 2);
      // corpo: fundo, pontas curvas com tijolo de vidro, pilares, balcão e beiral
      L.bloco(0, FB + .06, 0, 2 * W - 3.4, H, .12, PE); for (const s of [-1, 1]) { const u = s * (W - 1.85); L.gomo(u, (FB + VP) / 2, 1.8, 0, 1.8, H, PE, LISO, 20); L.gomo(u, (FB + VP) / 2, 1.83, 2.1, 1.83, 2.62, lin(0x9fb4bb), VIDRO, 20); for (const h of [2.08, 2.34, 2.62]) L.gomo(u, (FB + VP) / 2, 1.85, h, 1.85, h + .035, PE, LISO, 20); for (let g = 0; g < 20; g++) { const a = g * .314; L.bloco(u + Math.cos(a) * 1.83, (FB + VP) / 2 + Math.sin(a) * 1.83, 2.08, .05, .56, .05, PE); } }
      L.bloco(0, VP, 0, 2 * W - 4.4, 1.12, .3, LJ); for (let g = 0; g < 58; g++) L.bloco(U0 + g * .6, VP + .15, 0, .012, 1.12, .012, lin(0x918d84)); L.bloco(0, VP + .15, .56, 2 * W - 4.4, .012, .012, lin(0x918d84)); L.bloco(0, VP + .05, 1.12, 2 * W - 4.3, .06, .62, PT); L.bloco(0, VP, 2.95, 2 * W - 4.4, H - 2.95, .3, PE);
      for (let j = 0; j <= 8; j++) L.bloco(U0 + j * PA, VP, 1.18, .5, H - 1.18, .32, PE);
      for (let j = 0; j < 8; j++) { const u = U0 + (j + .5) * PA, fecha = j === 1 ? .55 : 0; L.bloco(u, VP + .1, 2.62 - fecha, PA - .5, .36 + fecha, .2, lin(0x7f8589), METAL, 1.4); L.bloco(u, VP + .2, 2.6 - fecha, PA - .5, .05, .05, CA); for (const s of [-1, 1]) L.bloco(u + s * (PA / 2 - .27), VP + .14, 1.18, .07, 1.5, .1, CA); dizer(k, L, String(j + 1), u, VP + .14, 3.02, .26, .2, "#eec08a", "#3a3a38"); peca(Li, k)(j); }
      L.bloco(0, (FB + BE) / 2, H, 2 * W + .2, .36, BE - FB + .3, br, REBOCO, 4); L.bloco(0, (FB + BE) / 2, H + .36, 2 * W - .6, .12, BE - FB - .5, lin(0x8b857a), REBOCO, 4); for (const u of [-13, -4, 6, 14]) { L.gomo(u, -3.4, .62, H + .4, .55, H + 1.3, lin(0x3f7fc0), LISO, 10); L.gomo(u, -3.4, .6, H + 1.3, .1, H + 1.42, lin(0x35699c), LISO, 10); }
      L.o.viga(L.P(-W + .4, .5, H - .1), L.P(W - .4, .5, H - .1), .06, CA); { const T = local(t, q.c[0], q.c[1], q.n, y); for (let j = 0; j < 12; j++) T.bloco(-W + 2 + j * 3.2, .5, H - .2, 1.3, .05, .06, lin(0xffffff)); t.malha(painelCores(k), false); }
      // cobertura: treliça chumbo, placas azuis e pilaretes de tubo
      const h0 = H + .28, h1 = H + .02, NB = 26, hv = v => h0 + (h1 - h0) * (v - BE) / (CO - BE); for (let j = 0; j <= NB; j++) { const u = -W + j * 2 * W / NB; L.o.viga(L.P(u, BE - .1, h0), L.P(u, CO, h1), .09, AC, .14); if (j % 2 === 0) L.bloco(u, BE + .12, H + .05, .12, .24, .26, PT); } for (const v of [BE + .15, 2.75, 3.9, CO - .05]) L.o.viga(L.P(-W, v, hv(v) + .01), L.P(W, v, hv(v) + .01), .08, AC, .12);
      for (let j = 0; j <= 8; j++) { const u = -W + .3 + j * (2 * W - .6) / 8; L.gomo(u, CO - .15, .085, -.4, .07, h1, CA, LISO, 10); L.gomo(u, CO - .15, .13, 0, .11, .3, AC, LISO, 10); L.gomo(u, CO - .15, .12, 2.1, .12, 2.2, CA, LISO, 10); }
      L.o.viga(L.P(-W, CO + .06, h1 - .05), L.P(W, CO + .06, h1 - .05), .14, CA);
      azul ??= new k.T.BasicMaterial({ color: 0x2c63c4, transparent: true, opacity: .5, depthWrite: false }); { const P = []; for (let j = 0; j < NB; j++) P.push([L.P(-W + j * 2 * W / NB + .05, BE + .1, h0 + .05), L.P(-W + (j + 1) * 2 * W / NB - .05, BE + .1, h0 + .05), L.P(-W + (j + 1) * 2 * W / NB - .05, CO, h1 + .05), L.P(-W + j * 2 * W / NB + .05, CO, h1 + .05)]); folhas(k, P, azul); }
      // mesas de tampo branco, cadeiras de ferro, divisórias de madeira e lixeiras de concreto
      for (const [u, v] of mesas) { L.bloco(u, v, .72, .78, .035, .78, lin(0xf3f2ee)); L.gomo(u, v, .035, 0, .035, .72, PT, LISO, 6); L.bloco(u, v, 0, .5, .03, .5, PT); for (const s of [-1, 1]) { const x = u + s * .72; L.gomo(x, v, .2, .42, .2, .47, lin(0xe9e7e0), LISO, 10); L.o.face([L.P(x - .15, v - .15, .47), L.P(x + .15, v - .15, .47), L.P(x + .15, v + .15, .47), L.P(x - .15, v + .15, .47)], [0, 1, 0], lin(0xe9e7e0), LISO); for (const [g, e] of [[-.15, -.15], [.15, -.15], [-.15, .15], [.15, .15]]) L.bloco(x + g, v + e, 0, .025, .43, .025, PT); const e = x + s * .18; for (const g of [-.16, .16]) L.bloco(e, v + g, .45, .025, .42, .025, PT); L.bloco(e, v, .84, .03, .04, .34, PT); L.bloco(e, v, .62, .02, .16, .03, PT); } }
      for (let j = 0; j < 7; j++) { const u = -W + 3 + j * 5.52; L.bloco(u, 1.78, .1, 2.3, .86, .05, lin(0x6d8296)); L.bloco(u, 1.78, .98, 2.5, .1, .16, MD); for (const g of [-1.17, 0, 1.17]) L.bloco(u + g, 1.78, 0, .12, 1, .12, MD); L.bloco(u, 1.78, .08, 2.4, .1, .1, MD); L.gomo(u + 2.7, 1.5, .27, 0, .29, .78, lin(0xb9b4a8), LISO, 14); L.gomo(u + 2.7, 1.5, .3, .56, .3, .64, CA, LISO, 14); L.gomo(u + 2.7, 1.5, .29, .78, .2, .8, PT, LISO, 14); }
      // cardápios pendurados e faixas das pontas
      BANCAS.forEach((b, j) => { const u = U0 + (j + .5) * PA, hx = "#" + b[1].toString(16).padStart(6, "0"), m = painel(k, "banca" + j, 512, 320, (g, w, h) => { g.fillStyle = "#fbf7ea"; g.fillRect(0, 0, w, h); g.fillStyle = hx; g.fillRect(0, 0, w, 84); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; let t = 62; do fonte(g, t); while (g.measureText(b[0]).width > w - 30 && --t); g.fillText(b[0], w / 2, 46); b[2].forEach(([n, p], l) => { const Y = 122 + l * 52; fonte(g, 38, 700); g.textAlign = "left"; g.fillStyle = "#26282b"; g.fillText(n, 18, Y); g.textAlign = "right"; g.fillStyle = "#c8161d"; fonte(g, 42); g.fillText("R$ " + p, w - 16, Y); }); }); naParede(k, L, m, u + (j & 1 ? -.9 : .9), FB + .2, 1.75 - (j % 3 ? 0 : -.5), 1.5, .94); });
      for (const s of [-1, 1]) { const m = painel(k, "bancas", 768, 192, (g, w, h) => { g.fillStyle = "#1f3f6b"; g.fillRect(0, 0, w, h); g.fillStyle = "#f0a22e"; g.fillRect(0, h - 16, w, 16); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fonte(g, 118); g.fillText("BANCAS", w / 2, 74); fonte(g, 38, 600); g.fillText("PRAÇA DO IMIGRANTE", w / 2, 146); }); S.kit.doLado(k, L, m, s, s * (W + .13), 0, H + .02, 2.6, .34); }
      o.malha(k.material); i.malha(painelCores(k), false); S.kit.registrar(r); fixar(q, y, mesas.filter((_, j) => sorte(j, 3) < .42).flatMap(([u, v], j) => [[u - .72, v, 1, 0, "sit"], ...(sorte(j, 8) < .5 ? [[u + .72, v, -1, 0, "sit"]] : [])]).concat(BANCAS.flatMap((b, j) => { const u = U0 + (j + .5) * PA; return [...(j % 2 ? [[u + .6, VP - .95, 0, 1, "idle"]] : []), ...(sorte(j, 1) < .6 ? [[u + .75, VP + .78, 0, -1, "idle"]] : [])]; })), k);
    };
    const cs = [cx(q, -W, W, FB, VP + .32, 33)]; for (let j = 0; j < 7; j++) { const u = -W + 3 + j * 5.52; cs.push(cx(q, u - 1.2, u + 1.2, 1.7, 1.86, 30.4)); } for (let j = 0; j <= 8; j++) { const u = -W + .3 + j * (2 * W - .6) / 8; cs.push(cx(q, u - .1, u + .1, CO - .25, CO - .05)); } for (const [u, v] of mesas) cs.push(cx(q, u - .36, u + .36, v - .36, v + .36, 30.1));
    novo(r.nome, q, erguer, 0, cs); S.lugares.push(r); for (const u of [-18, -9, 0, 9, 18]) M.limpos.push([...mundo(q, u, .4), 6.4]);
  }
  let azul = null;
  function folhas(k, quads, mat, dois = true) { // quadriláteros soltos numa malha só, com as duas faces
    const P = [], N = [], I = []; for (const q of quads) for (const s of dois ? [1, -1] : [1]) { const v = P.length / 3; for (const p of q) { P.push(p[0] - k.ox, p[1], p[2] - k.oz); N.push(0, s, 0); } const [a, b, c] = q, up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0; (up === s > 0) ? I.push(v, v + 1, v + 2, v, v + 2, v + 3) : I.push(v, v + 2, v + 1, v, v + 3, v + 2); }
    const g = new k.T.BufferGeometry(); g.setAttribute("position", new k.T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute("normal", new k.T.BufferAttribute(new Float32Array(N), 3)); g.setIndex(I); g.computeBoundingSphere(); const m = new k.T.Mesh(g, mat); m.matrixAutoUpdate = false; k.grupo.add(m); return m;
  }

  // ================================================================ gente parada ("assada"): muitos corpos em poucos desenhos
  /** l: [u, v, du, dv, modo] no plano da obra q; y = piso (ou null para seguir o chão). */
  function fixar(q, y, l, k) {
    const por = new Map(); l.forEach((f, i) => { const c = f[4] + "|" + (i * 5 + Math.floor(sorte(f[0], f[1]) * 6)) % 6; (por.get(c) ?? por.set(c, []).get(c)).push(f); });
    const g = new k.T.Group(); k.grupo.add(g); grupos.add([g, q.c[0], q.c[1]]);
    for (const [c, fs] of por) (async () => {
      for (let n = 0; n < 200 && !(window.VSPlantas?.assar && window.VSPlantas.instancia()); n++) await new Promise(r => setTimeout(r, 300));
      const ps = await window.VSPlantas.assar(c + "|leve"), I = window.VSPlantas.instancia(); if (!ps || !I) return;
      for (const [geo, mat] of ps) { const m = new I(geo, mat, fs.length); fs.forEach((f, i) => { const p = mundo(q, f[0], f[1]), a = Math.atan2(q.n[1] * f[2] + q.n[0] * f[3], -q.n[0] * f[2] + q.n[1] * f[3]), s = .97 + sorte(f[1], f[0]) * .07, x = Math.cos(a) * s, z = Math.sin(a) * s; m.instanceMatrix.array.set([x, 0, -z, 0, 0, s, 0, 0, z, 0, x, 0, p[0] - k.ox, (y ?? k.solo(p[0], p[1]) + .1) + (f[5] ?? (f[4] === "sit" ? -.33 : 0)), p[1] - k.oz, 1], i * 16); }); m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); m.castShadow = true; g.add(m); }
      est.gente += fs.length;
    })().catch(e => { est.erro = String(e.stack ?? e).slice(0, 300); });
  }
  const grupos = new Set();

  // ================================================================ calçamento
  const materiais = new Map();
  /** Piso fino deitado no terreno: cada quadrilátero [A, B, C, D] é dividido de 2 em 2 metros; a estampa repete a cada `metro` metros. */
  function piso(k, chave, quads, metro, desenha, sobe = .1, giro = 0) {
    if (!materiais.has(chave)) { const c = document.createElement("canvas"); c.width = c.height = 512; desenha(c.getContext("2d"), 512); const t = k.textura(c); t.wrapS = t.wrapT = 1000; t.anisotropy = 8; materiais.set(chave, new k.T.StandardMaterial({ map: t, roughness: .92, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); }
    const P = [], N = [], U = [], I = [], cg = Math.cos(giro), sg = Math.sin(giro);
    for (const [a, b, c, d] of quads) {
      const nu = Math.max(1, Math.ceil(Math.max(Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(c[0] - d[0], c[1] - d[1])) / 2)), nv = Math.max(1, Math.ceil(Math.max(Math.hypot(d[0] - a[0], d[1] - a[1]), Math.hypot(c[0] - b[0], c[1] - b[1])) / 2)), v0 = P.length / 3;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const s = i / nu, t = j / nv, x = (a[0] * (1 - s) + b[0] * s) * (1 - t) + (d[0] * (1 - s) + c[0] * s) * t, z = (a[1] * (1 - s) + b[1] * s) * (1 - t) + (d[1] * (1 - s) + c[1] * s) * t; P.push(x - k.ox, k.solo(x, z) + sobe, z - k.oz); N.push(0, 1, 0); U.push((x * cg - z * sg) / metro, (x * sg + z * cg) / metro); }
      const cima = (b[1] - a[1]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[1] - a[1]) > 0; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const p = v0 + j * (nu + 1) + i, q = p + 1, r = p + nu + 1, w = r + 1; cima ? I.push(p, q, w, p, w, r) : I.push(p, w, q, p, r, w); }
    }
    const g = new k.T.BufferGeometry(); g.setAttribute("position", new k.T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute("normal", new k.T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute("uv", new k.T.BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); g.computeBoundingSphere(); const m = new k.T.Mesh(g, materiais.get(chave)); m.receiveShadow = true; m.matrixAutoUpdate = false; k.grupo.add(m); return m;
  }
  const graos = (g, S0, n, f) => { for (let i = 0; i < n; i++) { g.fillStyle = f(i); g.fillRect(sorte(i, 1) * S0, sorte(i, 2) * S0, 2, 2); } };
  const placas = (g, S0) => { g.fillStyle = "#a5a196"; g.fillRect(0, 0, S0, S0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 150 + sorte(i, j) * 22 | 0; g.fillStyle = `rgb(${v},${v - 3},${v - 11})`; g.fillRect(i * 128 + 2, j * 128 + 2, 124, 124); } graos(g, S0, 5200, i => `rgba(${i & 1 ? "60,58,52" : "225,222,210"},.16)`); };
  const ondas = (g, S0) => { // mosaico português: onda preta e onda branca, pedrinha por pedrinha
    g.fillStyle = "#77746c"; g.fillRect(0, 0, S0, S0); const n = 40, e = S0 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = (i + .5) / n, y = (j + .5) / n, o = ((x + .085 * Math.sin(y * 6.2832)) % 1 + 1) % 1, preta = o < .5, s = sorte(i, j) * 26 | 0; g.fillStyle = preta ? `rgb(${40 + s},${41 + s},${44 + s})` : `rgb(${206 + s},${202 + s},${190 + s})`; g.fillRect(i * e + 1, j * e + 1, e - 1.6 - sorte(j, i), e - 1.6); } };
  const rosa = (g, S0) => { g.fillStyle = "#a89a90"; g.fillRect(0, 0, S0, S0); const n = 16, e = S0 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n / 2; j++) { const s = sorte(i, j) * 24 | 0; g.fillStyle = `rgb(${176 + s},${128 + s},${116 + s})`; g.fillRect(((i & 1) * e + j * e * 2) % S0 + 1, i * e + 1, e * 2 - 2, e - 2); } };
  const canaleta = (g, S0) => { g.fillStyle = "#b7b2a5"; g.fillRect(0, 0, S0, S0); graos(g, S0, 9000, i => `rgba(${i % 3 ? "70,66,58" : "235,232,220"},.15)`); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(50,46,40,${.04 + sorte(i, 5) * .07})`; const x = sorte(i, 7) < .5 ? 150 : 350; g.fillRect(x + sorte(i, 8) * 40 - 20, 0, 18, S0); } g.fillStyle = "#7f7a6e"; g.fillRect(0, 0, S0, 5); g.fillRect(254, 0, 4, S0); };
  /** Faixa ao longo de uma linha quebrada. */
  const fita = (l, w, desl = 0) => { const n = l.map((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]; }), r = []; for (let i = 1; i < l.length; i++) r.push([[l[i - 1][0] + n[i - 1][0] * (desl - w / 2), l[i - 1][1] + n[i - 1][1] * (desl - w / 2)], [l[i - 1][0] + n[i - 1][0] * (desl + w / 2), l[i - 1][1] + n[i - 1][1] * (desl + w / 2)], [l[i][0] + n[i][0] * (desl + w / 2), l[i][1] + n[i][1] * (desl + w / 2)], [l[i][0] + n[i][0] * (desl - w / 2), l[i][1] + n[i][1] * (desl - w / 2)]]); return r; };
  // caminhos da praça e canaleta, do OpenStreetMap
  const CAMINHOS = [[[399, -97], [410, -38], [418, 2], [424, 34], [427, 46]], [[430, -102], [438, -42], [441, -17], [443, -1]], [[409, -38], [438, -42]], [[409, 3], [418, 2], [443, -1]], [[392, -96], [399, -97]], [[403, -37], [410, -38]], [[424, 34], [436, 36]]];
  const LARGO = [[388, -153], [423, -157], [430, -104], [396, -101]], ONDA = [[393, -103], [418, -104.5], [420, -88.5], [396, -86]], CANAL = [[368.5, -169], [382.6, -95], [388.6, -61], [391.2, -49], [393.4, -35.5], [399.6, 0], [407.3, 45], [410.6, 66]];
  const dentroQ = (p, x, z) => { let d = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) d = !d; return d; };
  const naFita = (l, w, x, z) => { for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < w) return true; } return false; };
  /** Onde capim e árvore não nascem (coordenadas do mapa). */
  function limpo(x, z) { if (x < 360 || x > 462 || z < -172 || z > 72) return false; return dentroQ(LARGO, x, z) || dentroQ(ONDA, x, z) || CAMINHOS.some(l => naFita(l, 2.2, x, z)) || naFita(CANAL, 4.4, x, z) || Math.abs((x - qB.c[0]) * qB.n[1] - (z - qB.c[1]) * qB.n[0]) < 20.5 && Math.abs((x - qB.c[0]) * qB.n[0] + (z - qB.c[1]) * qB.n[1]) < 6; }

  // ================================================================ mobiliário da praça
  const BANCOS = [], put = (x, z, a) => BANCOS.push([x, z, a]);       // a: para onde olha quem senta
  for (const [l, passo, lado] of [[CAMINHOS[0], 13, 2.3], [CAMINHOS[1], 13, -2.3], [CAMINHOS[2], 11, 2.2]]) { let s = 5; for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L; for (; s < L; s += passo) for (const e of [1, -1]) if (e > 0 || (s | 0) % 2) put(a[0] + dx * s - dz * lado * e, a[1] + dz * s + dx * lado * e, Math.atan2(dz * lado * e, -dx * lado * e)); s -= L; } }
  for (let i = 0; i < 5; i++) { put(393 + i * 7, -152.2 - i * .9, 0); put(391.2 + i * .4, -146 + i * 9, Math.PI / 2); }
  const OMBRE = [[399, -101], [404, -99.4], [414, -91.2], [409.6, -89.8], [397.6, -91.6]], CHIMA = [423, -22], CARRO = [411, -112], CHAFARIZ = [408, -131];
  function mobilia(k) {
    const o = obra(k), G = (x, z, r0, h0, r1, h1, c, n = 8) => { const y = k.solo(x, z); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, m = (a + b) / 2, q = (t, r, h) => [x + Math.cos(t) * r, y + h, z + Math.sin(t) * r]; o.face([q(a, r0, h0), q(b, r0, h0), q(b, r1, h1), q(a, r1, h1)], [Math.cos(m), (r0 - r1) / Math.max(.2, h1 - h0), Math.sin(m)], c, LISO); } };
    const MD = lin(0x8a5230), FE = lin(0x3a4046), CO = lin(0xb9b4a8), AZ = lin(0x2f4fb5), VE = lin(0x2f6b3a), LU = lin(0xf4ead0), sent = [];
    piso(k, "placas", [LARGO, ...CAMINHOS.slice(0, 4).flatMap(l => fita(l, 3.6)), ...CAMINHOS.slice(4).flatMap(l => fita(l, 3))], 4.8, placas, .09, .14); piso(k, "ondas", [ONDA], 2.6, ondas, .12, .12);
    for (const [x, z, a] of BANCOS) { // pés de concreto, ripas de madeira, encosto
      const y = k.solo(x, z) + .1, c = Math.cos(a), s = Math.sin(a), R = Math.atan2(-s, c), p = (u, v) => [x + c * u + s * v, z - s * u + c * v]; for (const u of [-.72, .72]) { const e = p(u, 0); o.caixa(e[0], y - .3, e[1], .12, .72, .46, R, CO); } for (let i = 0; i < 4; i++) { const e = p(0, -.18 + i * .12); o.caixa(e[0], y + .42, e[1], 1.9, .045, .1, R, MD); } for (let i = 0; i < 3; i++) { const e = p(0, -.25 - i * .02); o.caixa(e[0], y + .56 + i * .13, e[1], 1.9, .1, .04, R, MD); } for (const u of [-.72, .72]) { const e = p(u, -.27); o.caixa(e[0], y + .4, e[1], .06, .52, .05, R, FE); }
      if (sorte(x, z) < .5) { const e = p(sorte(z, x) * 1 - .5, .02); sent.push([e[0], e[1], a]); }
    }
    // postes de luz do calçadão (haste clara e luminária em cone), lixeiras
    for (const [x, z] of [[401.4, -84], [406, -62], [412.6, -26], [417.4, -8], [423, 16], [427.6, -84], [431.4, -62], [436, -34], [392, -128], [398.6, -147], [420, -150], [425.6, -121], [402, -112]]) { G(x, z, .11, -.3, .075, 4.4, lin(0xcdd2d4), 8); G(x, z, .04, 4.4, .34, 5, lin(0xcdd2d4), 6); G(x, z, .36, 5, .36, 5.1, FE, 10); G(x, z, .3, 4.96, .05, 4.95, LU, 10); }
    for (const [x, z] of [[396, -119], [418, -127], [403.4, -76], [434, -52], [414.4, 3.4], [426, 30]]) { G(x, z, .27, 0, .29, .8, CO, 14); G(x, z, .3, .58, .3, .66, lin(0x9aa3a6), 14); G(x, z, .29, .8, .2, .82, FE, 14); }
    // ombrelones azuis com mesa
    for (const [x, z] of OMBRE) { const y = k.solo(x, z); G(x, z, .035, 0, .035, 2.7, CO, 6); G(x, z, .3, .1, .24, .2, CO, 10); G(x, z, 1.75, 2.28, .04, 2.95, AZ, 8); for (let i = 0; i < 8; i++) { const a = i * .7854, b = a + .7854, q = (t, r, h) => [x + Math.cos(t) * r, y + h, z + Math.sin(t) * r]; o.face([q(a, 1.75, 2.27), q(b, 1.75, 2.27), q(b, .04, 2.92), q(a, .04, 2.92)], [0, -1, 0], lin(0x24408f), LISO); o.face([q(a, 1.75, 2.28), q(b, 1.75, 2.28), q(b, 1.77, 2.12), q(a, 1.77, 2.12)], [Math.cos(a + .39), 0, Math.sin(a + .39)], AZ, LISO); } G(x, z, .45, .74, .45, .78, lin(0xf3f2ee), 14); o.face([0, 1, 2, 3, 4, 5, 6, 7].map(i => [x + Math.cos(i * .7854) * .45, y + .785, z + Math.sin(i * .7854) * .45]), [0, 1, 0], lin(0xf3f2ee), LISO, Array(8).fill([0, 0])); for (let i = 0; i < 3; i++) { const a = i * 2.09 + x, u = x + Math.cos(a) * .85, v = z + Math.sin(a) * .85; G(u, v, .19, .42, .19, .47, lin(0xe9e7e0), 10); G(u, v, .03, 0, .03, .42, FE, 5); if (sorte(u, v) < .6) sent.push([u, v, Math.atan2(x - u, z - v)]); } }
    // chimarródromo: quiosque de madeira com a cuia gigante e as torneiras de água quente
    { const [x, z] = CHIMA, y = k.solo(x, z) + .1, q = { c: CHIMA, n: [-.99, .13] }, L = local(o, x, z, q.n, y); L.o = o; L.bloco(0, 0, -.6, 4.6, .66, 3, CO); for (const u of [-2, 2]) for (const v of [-1.2, 1.2]) L.bloco(u, v, 0, .2, 2.7, .2, MD); X.aguasU(L, -2.3, 2.3, -1.5, 1.5, 2.7, .9, lin(0xa8512f), TELHA, lin(0xe9dcc0), .3, 2.4); L.bloco(0, -.9, .06, 3.4, 1, .6, lin(0xe9dcc0), REBOCO, 2); L.bloco(0, -.9, 1.06, 3.5, .06, .7, lin(0x3a3f42)); for (const u of [-1, 0, 1]) { L.gomo(u, -1, .16, 1.12, .16, 1.62, lin(0xc7ccd0), LISO, 10); L.bloco(u, -.8, 1.24, .04, .04, .14, FE); L.gomo(u + .3, -.75, .05, 1.12, .075, 1.26, lin(0x7a4a26), LISO, 8); } dizer(k, L, "CHIMARRÓDROMO", 0, 1.53, 2.62, 3.2, .42, "#2f6b3a", "#fff3d0"); L.gomo(2.9, 1.6, .5, 0, .5, .5, CO, LISO, 14); L.gomo(2.9, 1.6, .2, .5, .52, 1, lin(0x7a4a26), LISO, 14); L.gomo(2.9, 1.6, .52, 1, .44, 1.5, lin(0x7a4a26), LISO, 14); L.gomo(2.9, 1.6, .46, 1.5, .46, 1.6, lin(0xc7ccd0), LISO, 14); L.gomo(2.9, 1.6, .4, 1.6, .05, 1.78, lin(0x5d8f3a), LISO, 12); o.viga(L.P(2.8, 1.6, 1.4), L.P(3.3, 1.9, 2.4), .06, lin(0xd9dcde)); }
    // carrinho de pipoca e milho
    { const [x, z] = CARRO, y = k.solo(x, z) + .1, L = local(o, x, z, [-.6, .8], y); L.o = o; L.bloco(0, 0, .45, 1.3, .5, .75, lin(0xc8161d)); L.placa(-.62, .62, .385, .5, .9, lin(0xf4ead0), LISO); for (let i = 0; i < 4; i++) L.placa(-.55 + i * .32, -.4 + i * .32, .39, .5, .9, lin(0xc8161d), LISO); L.bloco(0, 0, .95, 1.2, .55, .7, lin(0xdfeaf0), VIDRO); for (let i = 0; i < 14; i++) L.gomo(-.5 + (i % 7) * .16, -.15 + (i > 6) * .3, .09, .97, .04, 1.12, lin(0xf7e9b8), LISO, 6); for (const u of [-.6, .6]) for (const v of [-.33, .33]) L.bloco(u, v, .95, .04, 1.05, .04, FE); L.gomo(0, 0, 1, 2, .05, 2.4, lin(0xf0b429), LISO, 8); for (const u of [-.45, .45]) { L.gomo(u, .3, .26, .14, .26, .2, FE, LISO, 12); L.bloco(u, .4, .02, .5, .5, .05, FE); } dizer(k, L, "PIPOCA · MILHO", 0, .4, 1.02, 1.1, .16, "#f0b429", "#8c1216"); }
    // chafariz de piso: grade escura com bicos
    { const [x, z] = CHAFARIZ; o.caixa(x, k.solo(x, z) - .02, z, 8.6, .16, 5.6, .14, lin(0x6d6a63), GRES, 2); }
    // marca elevada de pedra rosa ligando o Calçadão à praça
    piso(k, "rosa", [[[440.6, -25.4], [441.8, -13.6], [447.2, -14.4], [446, -26.2]], [[455.4, -27.6], [456.8, -15.8], [461.5, -16.4], [460.4, -28.2]]], 3.2, rosa, .13, .14);
    piso(k, "rosa", [[[445.2, -26], [446.8, -14.3], [457.4, -15.8], [455.9, -27.4]]], 3.2, rosa, .115, .14); for (let i = 0; i < 9; i++) { const t = i / 9 + .03, a = [446 + t * 10.6, -25.4 - t * 1.5], b = [447.4 + t * 10.6, -15.2 - t * 1.5], w = .28; faixas.push([[a[0] - w, a[1]], [a[0] + w, a[1]], [b[0] + w, b[1]], [b[0] - w, b[1]]]); } piso(k, "tinta", faixas.splice(0), 2, (g, s) => { g.fillStyle = "#e9e6dc"; g.fillRect(0, 0, s, s); graos(g, s, 3000, () => "rgba(120,115,105,.2)"); }, .135);
    // canaleta de concreto dos ônibus, com linha amarela e meio-fio
    piso(k, "canal", fita(CANAL, 7), 7, canaleta, .1, .16); piso(k, "amarelo", [...fita(CANAL, .16, 3.1), ...fita(CANAL, .16, -3.1)], 2, (g, s) => { g.fillStyle = "#d9a21c"; g.fillRect(0, 0, s, s); graos(g, s, 5000, () => "rgba(150,140,110,.25)"); }, .115);
    o.malha(k.material); fixar({ c: [0, 0], n: [0, 1] }, null, sent.map(([x, z, a]) => [x, z, Math.sin(a), Math.cos(a), "sit"]), k);
  }
  const faixas = [];
  novo("Mobiliário da Praça do Imigrante", { c: [412, -60] }, mobilia, 0, [[...CHIMA, 2.2, 1.4, -.13, -5, 400], [...CARRO, .7, .5, 0, -5, 400], ...OMBRE.map(p => [...p, .3, .3, 0, -5, 400])]);

  // Café do Largo (casa que era da Faixa Nobre) e sanitários, atrás das Bancas
  const qC = { c: [428.6, 50.4], n: [.2, .98], w: 14.8, d: 7, troca: [[430.2, 49.9]] };
  novo("Café do Largo", qC, X.ergue(qC, (L, w, d, k) => {
    const F = d / 2, W = w / 2, cr = lin(0xefe2c4), vd = lin(0x3f7a5a); L.bloco(0, 0, 0, w, 3, d, cr, REBOCO, 3); X.aguasU(L, -W, W, -F, F, 3, 1.5, lin(0xb9cfae), METAL, cr, .8, 3); L.placa(-W, W, F + .02, 0, .8, vd, LISO); for (const u of [-4.6, -1.6]) { L.placa(u - 1.1, u + 1.1, F + .04, .9, 2.5, C.um, VIDRO); L.bloco(u, F + .1, .82, 2.4, .08, .22, C.branco); } L.placa(.4, 1.6, F + .04, 0, 2.3, lin(0x7a4a2a), PORTA); for (const [u, t] of [[3.6, "FEMININO"], [5.8, "MASCULINO"]]) { L.placa(u - .5, u + .5, F + .04, 0, 2.1, vd, PORTA); dizer(k, L, t, u, F + .06, 2.4, 1.3, .24, "#ffffff", "#24405f"); } dizer(k, L, "CAFÉ DO LARGO", -2.4, F + .06, 2.76, 5, .44, "#3f7a5a", "#fff3d0"); for (const u of [-5.4, -2.6, .2]) { L.gomo(u, F + 1.6, .42, .72, .42, .76, lin(0xf3f2ee), LISO, 12); L.gomo(u, F + 1.6, .04, 0, .04, .72, lin(0x22262a), LISO, 6); for (const s of [-1, 1]) { L.bloco(u + s * .7, F + 1.6, .42, .38, .05, .38, vd); L.bloco(u + s * .88, F + 1.6, .45, .04, .42, .38, vd); L.bloco(u + s * .7, F + 1.6, 0, .06, .42, .06, C.escuro); } }
  }, { piso: "rua", alto: -.36 }), 0, [[qC.c[0], qC.c[1], 7.4, 3.5, Math.atan2(-qC.n[0], qC.n[1]), -5, 400]]); M.limpos.push([428, 56, 8]);

  // ================================================================ copa fechada: o "túnel verde"
  const ARV = []; { const cand = []; for (let i = 0; i < 260; i++) { const x = 384 + sorte(i, 11) * 78, z = -96 + sorte(i, 12) * 150; if (!dentroQ([[393, -94], [431, -100], [458, 20], [455, 52], [424, 44], [414, 20]], x, z) || limpo(x, z) || Math.hypot(x - 417, z + 53) < 7 || Math.hypot(x - CHIMA[0], z - CHIMA[1]) < 4.5 || x > 436 && z > 4) continue; if (cand.every(c => Math.hypot(c[0] - x, c[1] - z) > 6.4)) cand.push([x, z, 9 + sorte(i, 13) * 6, 3.4 + sorte(i, 14) * 2]); } ARV.push(...cand, [392, -112, 11, 4.4], [389.6, -140, 13, 5], [399, -158, 13, 5], [425.6, -140, 14, 5.4], [426, -112, 12, 4.6], [413, -161, 14, 5]); }
  /** Árvores do ladrilho com as da praça trocadas pelas da vista aérea (nh-motor.js chama antes de plantar). */
  function arvores(t, a, altura, unid) {
    const x0 = t.x - OX(), z0 = t.z, minhas = ARV.filter(q => q[0] >= x0 && q[0] < x0 + 500 && q[1] >= z0 && q[1] < z0 + 500); if (!minhas.length) return a;
    const r = []; for (let k = 0; k < (a?.length ?? 0); k += 5) { const x = x0 + a[k] * .05, z = z0 + a[k + 1] * .05; if (!dentroQ([[384, -160], [430, -168], [462, 56], [424, 64], [408, 20]], x, z)) for (let i = 0; i < 5; i++) r.push(a[k + i]); }
    for (const [x, z, h, c] of minhas) r.push(Math.round((x - x0) * 20), Math.round((z - z0) * 20), altura(x + OX(), z) / unid, h * 10, c * 10); return r;
  }

  // ================================================================ pombas
  // Cada ave tem vida própria: anda, bica, para, foge de quem chega e pousa adiante. Com milho no chão, o bando inteiro vem.
  const NA = 320, POUSOS = [[404, -118, 9, 7], [410, -140, 9, 6], [405, -95, 9, 5], [415, -70, 7, 5], [420, -40, 7, 4], [414, -10, 7, 5], [424, 14, 6, 5], [446.5, 12, 2.4, 3], [449.5, 32, 2, 3], [438, -20, 4, 4], [434, -70, 4, 5]], TELHADO = [[444.6, 16], [445.8, 26], [447.4, 36], [448.6, 44]];
  const aves = []; let mCorpo = null, mAsa = null, d = null, milho = null, tAnt = 0, soa = 0; const R = Math.random;
  const pesos = POUSOS.reduce((s, p) => s + p[2] * p[3], 0), pouso = () => { let s = R() * pesos; for (const p of POUSOS) if ((s -= p[2] * p[3]) < 0) return p; return POUSOS[0]; };
  const chao = (x, z) => { const b = (x - qB.c[0]) * qB.n[0] + (z - qB.c[1]) * qB.n[1], a = (x - qB.c[0]) * qB.n[1] - (z - qB.c[1]) * qB.n[0], y = S.lugares.find(r => r.q === qB)?.y; return y && Math.abs(a) < 19.5 ? b > -1.2 && b < 5 ? y + .01 : b > -5 && b <= -1.2 ? y + 3.6 : window.MTAIlha.height(x + OX(), z) + .1 : window.MTAIlha.height(x + OX(), z) + .1; };
  function lugarNovo(a, longe) { for (let n = 0; n < 12; n++) { let x, z; if (R() < .1) { const t = TELHADO[R() * 4 | 0]; x = t[0] - 2 + R() * 4; z = t[1] - 4 + R() * 8; } else { const p = pouso(), g = R() * 6.283, r = Math.sqrt(R()); x = p[0] + Math.cos(g) * r * p[2]; z = p[1] + Math.sin(g) * r * p[3]; } if (!longe || Math.hypot(x - longe[0], z - longe[1]) > 11) { a.tx = x; a.tz = z; return; } } a.tx = a.x + 10; a.tz = a.z - 12; }
  function nascer() { for (let i = 0; i < NA; i++) { const a = { x: 0, z: 0, y: 0, yaw: R() * 6.283, st: 0, t: R() * 3, tx: 0, tz: 0, v: .35 + R() * .3, pit: 0, e: .92 + R() * .22, f: R() * 9 }; lugarNovo(a); a.x = a.tx; a.z = a.tz; a.y = chao(a.x, a.z); a.tx = a.x; a.tz = a.z; aves.push(a); } est.aves = NA; }
  function modelos(I) {
    const T = d.T3, junta = (bolas, extra = []) => { const P = [], N = [], K = [], J = []; for (const [cx0, cy, cz, rx, ry, rz, c, s = 7] of bolas) { const g = new T.Sphere(1, s, 5), p = g.attributes.position, v = P.length / 3; for (let k = 0; k < p.count; k++) { P.push(cx0 + p.getX(k) * rx, cy + p.getY(k) * ry, cz + p.getZ(k) * rz); const n = [p.getX(k) / rx, p.getY(k) / ry, p.getZ(k) / rz], l = Math.hypot(...n) || 1; N.push(n[0] / l, n[1] / l, n[2] / l); K.push(...c); } for (const q of g.index.array) J.push(q + v); g.dispose(); } for (const [tri, c] of extra) for (const s of [1, -1]) { const v = P.length / 3; for (const p of tri) { P.push(...p); N.push(0, s, 0); K.push(...c); } for (let i = 1; i < tri.length - 1; i++) s > 0 ? J.push(v, v + i + 1, v + i) : J.push(v, v + i, v + i + 1); } const g = new T.BufferGeometry(); for (const [n, a] of [["position", P], ["normal", N], ["color", K]]) g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), 3)); g.setIndex(J); g.computeBoundingSphere(); return g; };
    const cz = lin(0x9aa0aa), ec = lin(0x5b626d), pe = lin(0x4f6f68), ca = lin(0x565d68), pa = lin(0xc4553c);
    const corpo = junta([[0, .135, -.01, .072, .072, .135, cz, 9], [0, .185, .085, .05, .062, .055, pe], [0, .245, .115, .034, .038, .038, ca], [0, .24, .158, .009, .009, .024, lin(0x2a2422), 5], [0, .125, -.175, .036, .012, .085, ec], [-.062, .14, -.035, .018, .05, .115, lin(0xb4b9c1)], [.062, .14, -.035, .018, .05, .115, lin(0xb4b9c1)], [-.064, .128, -.085, .02, .016, .06, ec, 5], [.064, .128, -.085, .02, .016, .06, ec, 5], [-.028, .035, .012, .007, .04, .007, pa, 5], [.028, .035, .012, .007, .04, .007, pa, 5], [-.028, .006, .025, .016, .005, .024, pa, 5], [.028, .006, .025, .016, .005, .024, pa, 5]]);
    const asa = junta([], [-1, 1].flatMap(s => [[[[s * .04, 0, .06], [s * .19, .11, .075], [s * .2, .115, -.07], [s * .04, 0, -.09]], cz], [[[s * .19, .11, .075], [s * .36, .2, -.03], [s * .33, .19, -.08], [s * .2, .115, -.07]], ec]]));
    const mat = new T.StandardMaterial({ vertexColors: true, roughness: .75 }); mCorpo = new I(corpo, mat, NA); mAsa = new I(asa, mat, NA); const AT = mCorpo.instanceMatrix.constructor, cor = new Float32Array(NA * 3); aves.forEach((a, i) => { const s = R(), c = s < .07 ? [1.9, 1.85, 1.75] : s < .15 ? [1.25, .92, .74] : s < .3 ? [.55, .57, .62] : [.9 + R() * .25, .92 + R() * .22, .95 + R() * .22]; cor.set(c, i * 3); }); for (const m of [mCorpo, mAsa]) { m.instanceColor = new AT(cor.slice(), 3); m.frustumCulled = false; m.name = "pombas da praça"; d.scene.add(m); } mCorpo.castShadow = false;
  }
  function pombas(dt, t) {
    const p = d.player.pos, px = p.x - OX(), pz = p.z, longe = Math.hypot(px - 418, pz + 50); if (longe > 230 || window.VSPortas?.dentro) { if (mCorpo) mCorpo.visible = mAsa.visible = false; return; }
    if (!aves.length) nascer(); if (!mCorpo) { const I = window.VSPlantas?.instancia?.(); if (!I) return; modelos(I); } mCorpo.visible = mAsa.visible = true;
    const vel = Math.hypot(d.player.vel?.x ?? 0, d.player.vel?.z ?? 0), carro = d.player.mode === "car", raio = carro ? 9 + vel * .3 : vel > 4 ? 5.5 : vel > .6 ? 2.1 : 1, B = mCorpo.instanceMatrix.array, A = mAsa.instanceMatrix.array, OXv = OX(); let voando = 0, susto = null;
    if (milho && (milho.t -= dt) < 0) milho = null;
    aves.forEach((a, i) => {
      a.t -= dt; const dx = a.x - px, dz = a.z - pz, dj = Math.hypot(dx, dz);
      if (a.st !== 3) {
        if (dj < (milho ? raio * .35 : raio) && Math.abs(a.y - p.y) < 2.5 || a.alerta) { if (!a.alerta) susto = a; a.alerta = 0; a.st = 3; a.t0 = 0; a.x0 = a.x; a.z0 = a.z; a.y0 = a.y; if (carro || vel > .6) lugarNovo(a, [px, pz]); a.y1 = chao(a.tx, a.tz); a.dur = 1.6 + Math.hypot(a.tx - a.x, a.tz - a.z) / 9; a.alt = 2.5 + R() * 5; a.cur = (R() - .5) * 16; }
        else if (milho && Math.hypot(a.x - milho.x, a.z - milho.z) > 22 && a.t < 0) { const g = R() * 6.283, r = 1 + R() * 3; a.tx = milho.x + Math.cos(g) * r; a.tz = milho.z + Math.sin(g) * r; a.st = 3; a.t0 = 0; a.x0 = a.x; a.z0 = a.z; a.y0 = a.y; a.y1 = chao(a.tx, a.tz); a.dur = 1.4 + Math.hypot(a.tx - a.x, a.tz - a.z) / 9.5; a.alt = 2 + R() * 3; a.cur = (R() - .5) * 8; }
        else if (a.t < 0) { // decide o que fazer agora
          const s = R(); if (milho) { const g = R() * 6.283, r = .5 + R() * 2.6; if (s < .45) { a.st = 0; a.tx = milho.x + Math.cos(g) * r; a.tz = milho.z + Math.sin(g) * r; a.t = 1 + R() * 2; } else { a.st = 1; a.t = .8 + R() * 1.8; } }
          else if (s < .5) { const g = a.yaw + (R() - .5) * 2.6, r = .6 + R() * 2.2; a.st = 0; a.tx = a.x + Math.sin(g) * r; a.tz = a.z + Math.cos(g) * r; a.t = 1.2 + R() * 2.6; } else if (s < .86) { a.st = 1; a.t = .9 + R() * 2.4; } else if (s < .997) { a.st = 2; a.t = .8 + R() * 2.6; } else { a.alerta = 1; lugarNovo(a); }
        }
      }
      let bate = 0, pit = 0, alt = 0;
      if (a.st === 0) { const ex = a.tx - a.x, ez = a.tz - a.z, l = Math.hypot(ex, ez); if (l > .06) { const v = Math.min(l, a.v * (milho ? 2.6 : 1) * dt), g = Math.atan2(ex, ez); let q = g - a.yaw; q = Math.atan2(Math.sin(q), Math.cos(q)); a.yaw += q * Math.min(1, dt * 8); a.x += ex / l * v; a.z += ez / l * v; if ((a.q = (a.q ?? 0) + 1) % 4 === 0) a.y = chao(a.x, a.z); pit = Math.sin(t * 11 + a.f) * .07; } else a.st = 2; }
      else if (a.st === 1) pit = .5 + Math.max(0, Math.sin(t * 9 + a.f)) * .55;
      else if (a.st === 2) pit = Math.sin(t * 1.4 + a.f) * .05;
      else { a.t0 += dt; const k = Math.min(1, a.t0 / a.dur), s = k * k * (3 - 2 * k), o = Math.sin(k * Math.PI), ux = a.tx - a.x0, uz = a.tz - a.z0, l = Math.hypot(ux, uz) || 1, nx = a.x0 + ux * s - uz / l * a.cur * o, nz = a.z0 + uz * s + ux / l * a.cur * o; if (k < 1) { const g = Math.atan2(nx - a.x, nz - a.z); a.yaw = g; } a.x = nx; a.z = nz; a.y = a.y0 + (a.y1 - a.y0) * s + o * a.alt * (k < .5 ? 1 : .8 + .2 * o); pit = k < .25 ? -.45 : k > .85 ? -.35 : -.05; bate = 1; voando++; if (k >= 1) { a.st = 2; a.t = .4 + R(); a.y = a.y1; a.tx = a.x; a.tz = a.z; } }
      a.pit += (pit - a.pit) * Math.min(1, dt * 14); const e = a.e, c = Math.cos(a.yaw) * e, s = Math.sin(a.yaw) * e, cp = Math.cos(a.pit), sp = Math.sin(a.pit), X0 = a.x + OXv, Y0 = a.y + alt, w = i * 16;
      B[w] = c; B[w + 1] = 0; B[w + 2] = -s; B[w + 3] = 0; B[w + 4] = s * sp; B[w + 5] = e * cp; B[w + 6] = c * sp; B[w + 7] = 0; B[w + 8] = s * cp; B[w + 9] = -e * sp; B[w + 10] = c * cp; B[w + 11] = 0; B[w + 12] = X0; B[w + 13] = Y0; B[w + 14] = a.z; B[w + 15] = 1;
      if (bate) { const f = Math.sin(t * 34 + a.f * 3) * 1.15; for (let j = 0; j < 12; j++) A[w + j] = B[w + j]; A[w + 4] *= f; A[w + 5] *= f; A[w + 6] *= f; A[w + 12] = X0; A[w + 13] = Y0 + .17 * e; A[w + 14] = a.z; A[w + 15] = 1; } else { A.fill(0, w, w + 15); A[w + 13] = -900; A[w + 15] = 1; }
    });
    if (susto && voando < 220) for (const a of aves) if (a.st !== 3 && Math.hypot(a.x - susto.x, a.z - susto.z) < 5.5 && R() < .75) { a.alerta = 1; lugarNovo(a, [px, pz]); }
    est.voando = voando; mCorpo.instanceMatrix.needsUpdate = mAsa.instanceMatrix.needsUpdate = true;
  }

  // ================================================================ água do chafariz
  let jatos = null; const BICOS = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) BICOS.push([(i - 2) * 1.7, (j - 1) * 1.7, (i * 3 + j) * .7]);
  function agua(t) {
    const p = d.player.pos, longe = Math.hypot(p.x - OX() - CHAFARIZ[0], p.z - CHAFARIZ[1]); if (longe > 160) { if (jatos) jatos.visible = false; return; }
    if (!jatos) { const I = window.VSPlantas?.instancia?.(); if (!I) return; const g = new d.T3.Cylinder(.035, .075, 1, 7, 1, true), q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) + .5); jatos = new I(g, new d.T3.BasicMaterial({ color: 0xe4f2fa, transparent: true, opacity: .62, depthWrite: false }), BICOS.length * 3); jatos.frustumCulled = false; d.scene.add(jatos); }
    jatos.visible = true; const y = window.MTAIlha.height(CHAFARIZ[0] + OX(), CHAFARIZ[1]) + .13, c = Math.cos(.14), s = Math.sin(.14), A = jatos.instanceMatrix.array;
    BICOS.forEach(([u, v, f], i) => { const h = Math.max(.12, 1.25 + Math.sin(t * 1.1 + f) * .95 + Math.sin(t * 13 + f * 5) * .05), x = CHAFARIZ[0] + c * u - s * v + OX(), z = CHAFARIZ[1] + s * u + c * v; [[1, 1], [2.1, .62], [3.4, .16]].forEach(([r, k], j) => A.set([r, 0, 0, 0, 0, h * k, 0, 0, 0, 0, r, 0, x, y, z, 1], (i * 3 + j) * 16)); }); jatos.instanceMatrix.needsUpdate = true;
  }

  // ================================================================ no jogo
  const w = () => window.MTACidadeKit?.world;
  function pontos(p) {
    const x = p.x - OX(), z = p.z, l = [], poe = (q, r, label, use) => { if (Math.hypot(q[0] - x, q[1] - z) < r + 2) l.push({ x: q[0] + OX(), y: p.y, z: q[1], range: r, rise: 3, label, use }); };
    if (Math.hypot(x - 418, z + 50) > 140) return l;
    poe(CARRO, 2.6, "Comprar milho para as pombas · R$ 3", () => { const k = w(), g = k.save; if (g.money < 3) { k.notify("Saldo insuficiente.", 2); return; } g.money -= 3; k.saveProfile(); const yaw = d.player.yaw ?? 0; milho = { x: d.player.pos.x - OX(), z: d.player.pos.z, t: 26 }; void yaw; for (const a of aves) a.t = Math.min(a.t, R() * 1.4); k.notify("Milho no chão! Lá vem o bando inteiro.", 3); });
    poe(CHIMA, 3.2, "Encher a cuia no chimarródromo", () => { const k = w(); k.player.health = Math.min(100, k.player.health + 25); k.notify("Chimarrão cevado, água no ponto. Mais 25 de vida.", 2.8); });
    poe(mundo(qC, 0, 4.7), 3.6, "Café do Largo · café e pão de queijo · R$ 12", () => { const k = w(), g = k.save; if (g.money < 12) { k.notify("Saldo insuficiente.", 2); return; } g.money -= 12; k.player.health = Math.min(100, k.player.health + 30); k.saveProfile(); k.notify("Café e pão de queijo na mesinha do Largo · R$ 12", 2.6); });
    return l;
  }
  const espera = setInterval(() => {
    const g = window.__mtaDebug; if (!g?.scene || !g.camera || !g.T3 || !window.MTACidadeKit) return; clearInterval(espera); d = g; const antes = g.scene.onBeforeRender; let visto = -1;
    g.scene.onBeforeRender = function (r, s, cam) { antes?.apply(this, arguments); if (cam !== d.camera || visto === r.info.render.frame) return; visto = r.info.render.frame; const t = performance.now(), dt = Math.min(.05, (t - tAnt) / 1000); tAnt = t; if (d.state !== "play") return; try { pombas(dt, t / 1000); agua(t / 1000); if ((soa++ & 31) === 0) for (const [q, x, z] of grupos) { const l = x ? Math.hypot(d.player.pos.x - OX() - x, d.player.pos.z - z) : Math.min(Math.hypot(d.player.pos.x - OX() - 415, d.player.pos.z + 50), Math.hypot(d.player.pos.x - OX() - 541, d.player.pos.z + 38)); q.visible = l < 170; const s = l < 60; for (const m of q.children) m.castShadow = s; }; } catch (e) { est.erro = String(e.stack ?? e).slice(0, 500); } };
  }, 300);
  return Object.freeze({ est, plantar: l => { ARV.push(...l); }, naPraca: (x, z) => x > 380 && x < 465 && z > -170 && z < 66, limpo, arvores, pontos, fixar, piso, fita, aves, jogar(x, z) { milho = { x, z, t: 26 }; for (const a of aves) a.t = Math.min(a.t, R() * 1.4); } });
})();
