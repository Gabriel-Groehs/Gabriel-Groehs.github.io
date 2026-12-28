/* Vale dos Sinos GTA — Tramandaí e Imbé: orla com guaritas, guarda-sóis e veranistas, Plataforma Marítima com pescadores, letreiros,
   monumentos, Pórtico, parque eólico e os botos da barra. Lugares, traçado da plataforma, costa e aerogeradores vêm do mapa; a guarita segue
   fotos do Wikimedia Commons. Farol, Iemanjá, Peixe, Janela e Pórtico são interpretação: não houve foto livre de perto. Entra depois de vs-tunel.js. */
window.VSLitoral = (() => {
  "use strict";
  const D = window.MTAIlhaMarcosDados, M = window.MTAIlhaMarcos, X = M?.pecas?.vs, W0 = window.VSCentro, Q = D?.litoral;
  if (!Q || !X || !W0) return null;
  const { obra, lin, C, LISO } = M.pecas, local = (o, ...a) => Object.assign({}, M.pecas.local(o, ...a), { o }), { novo, dizer, aguas4 } = X, { sorte, registrar, cx } = W0.kit, S = D.soltos;
  const LADO = 500, PEDRA = [11, 4], TELHA = [7, 0], BR = lin(0xf4f1ea), VM = lin(0xc4261d), AM = lin(0xf0bc28), AZ = lin(0x2a6fb0), MAD = lin(0xb99a6c);
  const c = Q.costa, NC = c.length / 4, costa = k => [c[k * 4], c[k * 4 + 1], c[k * 4 + 2], c[k * 4 + 3]], terra = (k, d) => { const q = costa(k); return [q[0] - q[2] * d, q[1] - q[3] * d]; };
  const urbana = z => z > 17150 && z < 18200 || z > 19750 && z < 22300;

  // ---------------------------------------------------------------- letras de bloco, 5 × 7
  const F = { A: "01110100011000111111100011000110001", B: "11110100011000111110100011000111110", D: "11110100011000110001100011000111110", E: "11111100001000011110100001000011111", I: "11111001000010000100001000010011111", M: "10001110111010110101100011000110001", N: "10001110011010110011100011000110001", R: "11110100011000111110101001001010001", T: "11111001000010000100001000010000100", U: "10001100011000110001100011000101110", "♥": "00000010101111111111111110111000100" };
  const largura = (t, e) => [...t].reduce((s, l) => s + (l === " " ? 3 : 6) * e, 0) - e;
  function letras(L, texto, u0, v, h, e, fundo, cor) {
    let u = u0 - largura(texto, e) / 2;
    for (const l0 of texto) {
      if (l0 === " ") { u += 3 * e; continue; } const base = l0.normalize("NFD"), l = base[0], f = F[l] ?? F[l0], co = l0 === "♥" ? VM : cor;
      for (let j = 0; j < 7; j++) for (let i = 0; i < 5;) { if (f[j * 5 + i] !== "1") { i++; continue; } let b = i; while (b < 5 && f[j * 5 + b] === "1") b++; L.bloco(u + (i + b) / 2 * e, v, h + (6 - j) * e, (b - i) * e, e, fundo, co); i = b; }
      if (base.length > 1) L.bloco(u + 2.9 * e, v, h + 7.4 * e, 1.4 * e, .8 * e, fundo, co); u += 6 * e;
    }
  }
  /** Modelo solto no chão: base na altura média do terreno sob ele. */
  const solto = (x, z, n, w, d, erguer, nome, caixas) => novo(nome, { c: [x, z], n, w, d }, k => { const o = obra(k), h = [[0, 0], [w / 2, 0], [-w / 2, 0], [0, d / 2], [0, -d / 2]].map(([a, b]) => k.solo(x + n[1] * a + n[0] * b, z - n[0] * a + n[1] * b)), L = local(o, x, z, n, h.reduce((s, q) => s + q, 0) / 5); erguer(L, k); o.malha(k.material); }, 0, caixas ?? [cx({ c: [x, z], n }, -w / 2, w / 2, -d / 2, d / 2)]);
  const mar = [.93, .367];
  for (let k = 0; k < NC; k += 2) M.limpos.push([...terra(k, 28), 34]); for (const p of [S.letreiro, S.letreiroimbe, S.amar, S.janela, S.iemanja, S.farol, S.peixe, S.portico, S.obelisco]) M.limpos.push([p[0], p[1], 17]);

  // ---------------------------------------------------------------- letreiros, monumentos, Pórtico
  const PLAT = [[-.6, 1, 0x2a6fb0], [.4, 1, 0xe9dcc0]];
  { const [x, z] = S.letreiro; solto(x, z, [-mar[0], -mar[1]], 27, 2.4, L => { L.bloco(0, 0, -.9, 27, 1.3, 2.6, lin(0xe5dcc7), PEDRA, 3); L.bloco(0, 0, .4, 26.6, .12, 2.3, AZ); letras(L, "EU ♥ TRAMANDAÍ", 0, 0, .5, .33, .55, BR); }, "Letreiro Eu ♥ Tramandaí"); }
  { const [x, z] = S.letreiroimbe; solto(x, z, [S.letreiroimbe[2], S.letreiroimbe[3]], 12, 2.4, L => { L.bloco(0, 0, -.9, 12, 1.3, 2.6, lin(0xe5dcc7), PEDRA, 3); letras(L, "IMBÉ", 0, 0, .42, .42, .6, AZ); }, "Letreiro de Imbé"); }
  { const [x, z] = S.amar; solto(x, z, [-mar[0], -mar[1]], 11, 2, L => { L.bloco(0, 0, -.8, 11, 1.1, 2.2, BR); letras(L, "AMAR", 0, 0, .34, .4, .6, VM); }, "AMAR"); }
  { const [x, z] = S.janela; solto(x, z, [-mar[0], -mar[1]], 6, 1.4, L => { L.bloco(0, 0, -.8, 6.6, 1, 2.2, lin(0xd8cdb6), PEDRA, 2); for (const s of [-1, 1]) L.bloco(s * 2.4, 0, .2, .5, 4.4, .6, BR); for (const h of [.2, 4.2]) L.bloco(0, 0, h, 5.3, .5, .6, BR); L.bloco(0, 0, .7, .1, 3.5, .16, AZ); L.bloco(0, 0, 2.4, 4.3, .1, .16, AZ); for (const s of [-1, 1]) { L.bloco(s * 3.9, .4, .7, 2, 3.5, .1, lin(0x3f86c2)); for (let j = 0; j < 7; j++) L.bloco(s * 3.9, .47, .95 + j * .46, 1.7, .08, .08, lin(0x2f6ea8)); } }, "Uma Janela para o Futuro"); }
  { const [x, z] = S.obelisco; solto(x, z, [S.obelisco[2], S.obelisco[3]], 3, 3, L => { L.bloco(0, 0, -.6, 3, .9, 3, C.pedra, PEDRA, 2); L.gomo(0, 0, .85, .3, .5, 4.5, BR, LISO, 4); L.gomo(0, 0, .5, 4.5, .02, 5.1, BR, LISO, 4); L.bloco(0, .66, 1.3, .7, .7, .1, AM); }, "Obelisco Lions Clube"); }
  { const [x, z] = S.iemanja; solto(x, z, [-mar[0], -mar[1]], 6, 6, L => {
    const MA = lin(0x6fb2d9), MC = lin(0xa9d6ee), PE = lin(0xd9b08c); L.gomo(0, 0, 3.4, -.8, 3.1, .5, lin(0xe8eef0), LISO, 14); L.gomo(0, 0, 1.6, .5, 1.3, 1.9, lin(0x3a80b5), LISO, 12); for (let j = 0; j < 9; j++) { const a = j * .7; L.gomo(Math.cos(a) * 1.8, Math.sin(a) * 1.8, .4, .5, .1, 1 + (j % 3) * .15, BR, LISO, 6); }
    L.gomo(0, 0, 1, 1.9, .5, 4, MA, LISO, 12); L.gomo(0, 0, .5, 4, .62, 5, MC, LISO, 12); L.gomo(0, 0, .62, 5, .2, 5.35, MC, LISO, 12); L.gomo(0, 0, .16, 5.3, .25, 5.6, PE, LISO, 10); L.gomo(0, 0, .25, 5.6, .16, 5.95, PE, LISO, 10); L.gomo(0, -.1, .3, 5.2, .28, 5.95, lin(0x2a1d16), LISO, 10); L.gomo(0, 0, .3, 5.92, .36, 6.2, AM, LISO, 8);
    for (const s of [-1, 1]) { L.o.viga(L.P(s * .5, 0, 4.95), L.P(s * 1.05, .55, 4.1), .2, MC); L.o.viga(L.P(s * 1.05, .55, 4.1), L.P(s * 1.15, .95, 4), .13, PE); } }, "Monumento a Iemanjá"); }
  { const [x, z] = S.farol; solto(x, z, [S.farol[2], S.farol[3]], 7, 7, L => {
    L.bloco(0, 0, -1, 7, 1.4, 7, C.pedra, PEDRA, 3); const r = h => 2.5 - h * .055; for (let j = 0; j < 6; j++) L.gomo(0, 0, r(j * 3.6), .4 + j * 3.6, r((j + 1) * 3.6), 4 + j * 3.6, j & 1 ? VM : BR, LISO, 14); L.gomo(0, 0, 2.1, 22, 2.1, 22.3, C.escuro, LISO, 14); for (let j = 0; j < 14; j++) { const a = j * .4488, b = a + .4488, p = (q, h) => L.P(Math.cos(q) * 2, Math.sin(q) * 2, h); L.o.viga(p(a, 22.3), p(a, 23.3), .05, BR); L.o.viga(p(a, 23.3), p(b, 23.3), .05, BR); }
    L.gomo(0, 0, 1.05, 22.3, 1.05, 24.6, C.um, [8, 3], 8); L.gomo(0, 0, .45, 22.6, .45, 24.2, [1, .92, .6], LISO, 8); L.gomo(0, 0, 1.4, 24.6, .1, 25.8, VM, LISO, 10); L.bloco(0, 2.45, .4, 1.1, 2.3, .4, lin(0x4a3a2a)); for (let j = 1; j < 5; j++) L.bloco(0, r(j * 4) - .05, j * 4.2, .5, .9, .14, C.escuro); }, "Farol de Tramandaí"); }
  { const [x, z] = S.peixe; solto(x, z, [S.peixe[2], S.peixe[3]], 5, 5, L => {
    const PX = lin(0x9fb2b8), PC = lin(0xd9e2e2); L.gomo(0, 0, 3, -.6, 2.8, .35, lin(0x2f7fb0), LISO, 16); L.gomo(0, 0, 1.2, .35, .8, 1.4, C.pedra, PEDRA, 10); const R = [[1.4, .15, -.3], [2.2, .55, 0], [3.2, .85, .18], [4.3, .8, .1], [5.2, .5, -.15], [5.8, .22, -.35]];
    for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < 10; i++) { const a = i * .6283, b = a + .6283, p = (q, g) => L.P(q[2] + Math.cos(g) * q[1], Math.sin(g) * q[1] * .5, q[0]), m = (a + b) / 2, t = L.t, n = L.n, u = Math.cos(m) * .5, v = Math.sin(m); L.o.face([p(R[j], a), p(R[j], b), p(R[j + 1], b), p(R[j + 1], a)], [t[0] * u + n[0] * v, .1, t[1] * u + n[1] * v], Math.cos(m) < -.2 ? PC : PX, LISO); }
    for (const f of [1, -1]) for (const [q, s] of [[[[-.35, 5.7], [-1.3, 6.8], [-.35, 6.4]], 0], [[[-.35, 5.7], [.7, 6.9], [-.35, 6.4]], 0], [[[1, 3.2], [1.75, 3.9], [.85, 4.5]], 0]]) L.o.face(q.map(([u, h]) => L.P(u, .02 * f, h)), [L.n[0] * f, 0, L.n[1] * f], PX, LISO); for (const s of [-1, 1]) L.bloco(.12, s * .26, 1.95, .14, .14, .06, C.escuro); }, "Monumento ao Peixe"); }
  { const n = [-.79, -.613], x = -905.2, z = 20171.6; solto(x, z, n, 27, 2, (L, k) => {
    const TE = lin(0xa9573a); for (const s of [-1, 1]) { L.bloco(s * 12.2, 0, -1.5, 2.6, 9, 2.6, BR); L.bloco(s * 12.2, 0, -1.5, 3, 2.3, 3, C.pedra, PEDRA, 2); aguas4(L, s * 12.2 - 1.6, s * 12.2 + 1.6, -1.6, 1.6, 7.5, 1.5, TE, TELHA, .3); } L.bloco(0, 0, 5.6, 22, 1.7, 1.2, BR); L.bloco(0, 0, 7.3, 23, .25, 1.7, TE); for (const [m, t] of [[1, "BEM-VINDO A TRAMANDAÍ"], [-1, "BOA VIAGEM · VOLTE SEMPRE"]]) { const L2 = m > 0 ? L : local(L.o, x, z, [-n[0], -n[1]], L.P(0, 0, 0)[1]); dizer(k, L2, t, 0, .63, 5.75, 15, 1.4, "#2a6fb0", "#ffffff"); } }, "Pórtico de Tramandaí", [-1, 1].map(s => cx({ c: [x, z], n }, s * 12.2 - 1.3, s * 12.2 + 1.3, -1.3, 1.3))); }

  // ---------------------------------------------------------------- Plataforma Marítima: 346 m de passarela e o T na ponta
  { const [ax, az, bx, bz] = Q.pieres.find(p => Math.abs(p[0] - 4622) < 4) ?? [4622, 21488, 4943, 21616], l = Math.hypot(bx - ax, bz - az), n = [(ax - bx) / l, (az - bz) / l], q = { c: [(ax + bx) / 2, (az + bz) / 2], n, w: 60, d: l + 20 }, V = l / 2, W = 2.6, r = { nome: "Plataforma Marítima de Tramandaí", q, y: 0, piso: [-W, W, -V - 1, V], rampas: [{ u: 0, v: V, w: 4.6, dif: 2 }], gente: [], pontos: [], tol: .9 };
    const t = { nome: "Ponta da plataforma", q: { c: W0.mundo(q, 0, -V - 3), n, w: 50, d: 7 }, y: 0, piso: [-24, 24, -3.4, 3.4], rampas: [], gente: [], pontos: [], tol: .9 };
    for (let i = 0; i < 26; i++) { const s = i & 1 ? 1 : -1; r.gente.push([s * 2.1, 40 - i * 8, s, 0, i % 5 === 4 ? "sit" : "idle"]); } r.gente.push([0, V - 8, 0, -1, "walk", 0, [0, 0, 1.1]], [.8, 0, 0, 1, "walk", 0, [.8, -V + 6, .9]]);
    for (let i = 0; i < 12; i++) t.gente.push([-22 + i * 4, -2.7, 0, -1, "idle"]); for (const u of [-18, -6, 6, 18]) t.pontos.push({ u, v: -2.4, t: "Pescar com caniço alugado", p: 20, vida: 25 }); r.pontos.push({ u: 1.6, v: V - 9, t: "Milho verde", p: 12, vida: 25 }, { u: -1.6, v: V - 9, t: "Água de coco", p: 14, vida: 20 });
    W0.lugares.push(r, t);
    const parede = [-1, 1].map(s => cx(q, s * W, s * (W + .2), -V + 1, V, 900)), erguer = k => {
      const o = obra(k), e = W0.mundo(q, 0, V + 1), y = Math.max(5.2, k.solo(e[0], e[1]) + 1.2), L = local(o, q.c[0], q.c[1], n, y), CO = lin(0xb7b1a4), CE = lin(0x928c80); r.y = t.y = y; r.rampas[0].dif = Math.max(.2, y - k.solo(...W0.mundo(q, 0, V + 5)));
      L.bloco(0, -.5, -.55, W * 2 + .4, .55, l + 1, CO); L.bloco(0, -V - 3, -.6, 48.6, .6, 7, CO); for (let v = V - 3; v > -V; v -= 3) L.bloco(0, v, -.02, W * 2, .03, .05, CE); for (let u = -21; u <= 21; u += 3) L.bloco(u, -V - 3, -.02, .05, .03, 6.8, CE);
      for (let v = V - 6; v > -V; v -= 12) { for (const s of [-1, 1]) { const p = W0.mundo(q, s * 1.7, v), h = Math.min(-9, k.solo(p[0], p[1]) - y - 1.5); L.bloco(s * 1.7, v, h, .55, -.5 - h, .55, CE); } L.bloco(0, v, -1.1, W * 2, .55, .7, CE); }
      for (let u = -22; u <= 22; u += 8.8) for (const s of [-1, 1]) L.bloco(u, -V - 3 + s * 2.4, -16, .6, 15.5, .6, CE);
      const grade = (u0, v0, u1, v1) => { const m = Math.hypot(u1 - u0, v1 - v0), N = Math.round(m / 2.4); for (let i = 0; i <= N; i++) { const u = u0 + (u1 - u0) * i / N, v = v0 + (v1 - v0) * i / N; o.viga(L.P(u, v, 0), L.P(u, v, 1.05), .09, BR); } for (const h of [.55, 1.05]) o.viga(L.P(u0, v0, h), L.P(u1, v1, h), .08, BR); };
      for (const s of [-1, 1]) { grade(s * W, V, s * W, -V + .6); grade(s * W, -V + .6, s * 24, -V + .6); grade(s * 24, -V + .6, s * 24, -V - 6.4); } grade(-24, -V - 6.4, 24, -V - 6.4);
      for (let v = V - 12; v > -V; v -= 24) { o.viga(L.P(W - .1, v, 0), L.P(W - .1, v, 5), .13, CE); o.viga(L.P(W - .1, v, 5), L.P(.6, v, 5.3), .09, CE); L.bloco(.8, v, 5.1, .7, .14, .3, [1, .95, .75]); }
      // caniços apoiados na grade, baldes e bancos
      for (let i = 0; i < 26; i++) { const s = i & 1 ? 1 : -1, v = 40 - i * 8; o.viga(L.P(s * 2.3, v + .5, .9), L.P(s * 5.2, v + .5, 2.6), .035, C.escuro); L.gomo(s * 1.9, v + 1, .16, 0, .2, .34, [AZ, VM, BR][i % 3], LISO, 8); } for (let i = 0; i < 12; i++) { const u = -22 + i * 4 + .5; o.viga(L.P(u, -V - 6.2, .9), L.P(u, -V - 9.4, 2.7), .035, C.escuro); L.gomo(u + .4, -V - 5.6, .16, 0, .2, .34, [AM, AZ, VM][i % 3], LISO, 8); }
      for (const u of [-12, 0, 12]) { for (const s of [-1, 1]) for (const v of [-V - 4, -V - 2]) o.viga(L.P(u + s * 2, v, 0), L.P(u + s * 2, v, 2.6), .12, MAD); aguas4(L, u - 2.3, u + 2.3, -V - 4.5, -V - 1.5, 2.6, .9, lin(0xb98b4a), TELHA, .3); L.bloco(u, -V - 3, .4, 3, .08, .45, MAD); for (const s of [-1.2, 1.2]) L.bloco(u + s, -V - 3, 0, .1, .4, .4, MAD); }
      // casa da bilheteria, com o nome
      for (const s of [-1, 1]) L.bloco(s * 5.2, V - 5, -5, 4.8, 8.2, 7, BR); L.bloco(0, V - 5, 3.2, 16, 1.6, 7.4, AZ); aguas4(L, -8.2, 8.2, V - 9, V - 1, 4.8, 1.7, lin(0xa9573a), TELHA, .6); dizer(k, L, "PLATAFORMA MARÍTIMA DE TRAMANDAÍ", 0, V - 1.24, 3.35, 14, 1.2, "#1f5d96", "#ffffff"); for (const s of [-1, 1]) L.placa(s * 5.2 - 1.3, s * 5.2 + 1.3, V - 1.46, 1, 2.4, C.um, [8, 3]);
      { const d = r.rampas[0].dif, N = Math.max(1, Math.round(d / .17)); for (let j = 0; j < N; j++) L.bloco(0, V + .3 * (j + .5), -d / N * (j + 1) - 2, 4.6, 2, .32, CO, LISO, 3); }
      o.malha(k.material); registrar(r); registrar(t);
    };
    novo(r.nome, q, erguer, 0, [...parede, cx(q, -24, -W, -V + .5, -V + .7), cx(q, W, 24, -V + .5, -V + .7), cx(q, -24, 24, -V - 6.6, -V - 6.4), cx(q, -24.2, -24, -V - 6.5, -V + .6), cx(q, 24, 24.2, -V - 6.5, -V + .6), cx(q, -7.7, -2.7, V - 8.5, V - 1.5), cx(q, 2.7, 7.7, V - 8.5, V - 1.5)]); for (let v = V; v > 60; v -= 12) M.limpos.push([...W0.mundo(q, 0, v), 9]); }

  // ---------------------------------------------------------------- orla: guaritas, guarda-sóis, cadeiras, quiosques e gente
  const CORES = [0xd8352b, 0xf2c230, 0x2f8fd0, 0x3fa65a, 0xf07f2c, 0xffffff, 0xd9487a, 0x35b5b0].map(lin), COR2 = CORES.map(v => v.map(q => Math.min(1, q * .55 + .4))), porCasa = new Map();
  const junta = (x, z, f) => { const h = Math.floor(x / LADO) + "_" + Math.floor(z / LADO); (porCasa.get(h) ?? porCasa.set(h, []).get(h)).push([x, z, f]); };
  const longeDoPier = (x, z) => { const a = [4622, 21488], n = [.929, .37], u = (x - a[0]) * n[0] + (z - a[1]) * n[1]; return Math.abs((x - a[0]) * -n[1] + (z - a[1]) * n[0]) > 9 || u > 350; };
  const guarita = (num, e) => (L, k) => {
    for (const u of [-1.2, 1.2]) for (const v of [-1.1, 1.1]) L.o.viga(L.P(u * 1.15, v * 1.15, -.8), L.P(u, v, 2.9), .16, AM); for (const v of [-1.15, 1.15]) { L.o.viga(L.P(-1.3, v, .4), L.P(1.2, v, 2.7), .09, AM); L.o.viga(L.P(1.3, v, .4), L.P(-1.2, v, 2.7), .09, AM); }
    L.bloco(0, .3, 2.9, 3.7, .16, 3.9, VM); L.bloco(0, -.2, 3.05, 2.4, 2.3, 2.3, VM); L.bloco(0, 0, 5.35, 3.2, .16, 3.4, AM); L.bloco(0, 1.9, 5.2, 3.4, .1, 1.1, VM); L.placa(-.95, .95, .97, 3.9, 5, C.um, [8, 3]);
    for (const s of [-1, 1]) { L.lado(s, s * 1.22, -1, .6, 3.9, 4.9, C.um, [8, 3]); for (const h of [3.6, 4.1]) L.o.viga(L.P(s * 1.8, -1.5, h), L.P(s * 1.8, 2.2, h), .07, AM); L.o.viga(L.P(s * 1.8, 2.2, 3), L.P(s * 1.8, 2.2, 4.1), .08, AM); } for (const h of [3.6, 4.1]) L.o.viga(L.P(-1.8, 2.2, h), L.P(1.8, 2.2, h), .07, AM);
    for (const s of [-.35, .35]) L.o.viga(L.P(s, -3.6, -.3), L.P(s, -1.7, 3), .09, MAD); for (let j = 1; j < 9; j++) L.o.viga(L.P(-.35, -3.6 + j * .21, -.3 + j * .36), L.P(.35, -3.6 + j * .21, -.3 + j * .36), .06, MAD);
    const L2 = local(L.o, L.P(0, -.2)[0], L.P(0, -.2)[2], [-L.n[0], -L.n[1]], L.P(0, 0, 0)[1]); dizer(k, L2, String(num), 0, 1.17, 4.3, 1.2, .8, "#c4261d", "#ffffff"); L.o.viga(L.P(1.4, -1.2, 5.4), L.P(1.4, -1.2, 7.4), .06, BR); L.bloco(1.4, -.7, 6.7, .04, .65, 1, [lin(0x3fa65a), AM, VM][e]);
  };
  const cadeira = (L, u, v, cor) => { L.bloco(u, v, .3, .52, .05, .46, cor); L.o.viga(L.P(u - .24, v - .22, .32), L.P(u - .24, v - .5, .92), .05, C.aco); L.o.viga(L.P(u + .24, v - .22, .32), L.P(u + .24, v - .5, .92), .05, C.aco); L.o.face([L.P(u - .24, v - .22, .34), L.P(u + .24, v - .22, .34), L.P(u + .24, v - .48, .9), L.P(u - .24, v - .48, .9)], [L.n[0], .5, L.n[1]], cor, LISO); L.o.face([L.P(u - .24, v - .23, .34), L.P(u + .24, v - .23, .34), L.P(u + .24, v - .49, .9), L.P(u - .24, v - .49, .9)], [-L.n[0], -.5, -L.n[1]], cor, LISO); for (const s of [-.24, .24]) for (const w of [-.2, .2]) L.bloco(u + s, v + w, -.1, .04, .42, .04, C.aco); };
  const sol = (i) => L => { const a = CORES[i % 8], b = i % 3 ? BR : COR2[(i * 5 + 3) % 8]; L.o.viga(L.P(0, 0, -.3), L.P(0, 0, 2.25), .05, C.aco);
    for (let j = 0; j < 8; j++) { const g = j * .7854, e = g + .7854, m = g + .39, p = (q, r, h) => L.P(Math.cos(q) * r, Math.sin(q) * r, h), n = [L.t[0] * Math.cos(m) + L.n[0] * Math.sin(m), 1.6, L.t[1] * Math.cos(m) + L.n[1] * Math.sin(m)], c2 = j & 1 ? a : b; L.o.face([p(g, 1.25, 1.85), p(e, 1.25, 1.85), L.P(0, 0, 2.4)], n, c2, LISO, [[0, 0], [1, 0], [.5, 1]]); L.o.face([p(g, 1.25, 1.84), p(e, 1.25, 1.84), L.P(0, 0, 2.38)], n.map(q => -q), c2.map(q => q * .7), LISO, [[0, 0], [1, 0], [.5, 1]]); }
    cadeira(L, -.75, .5, CORES[(i * 3 + 1) % 8]); if (i % 4) cadeira(L, .75, .55, CORES[(i * 7 + 2) % 8]); if (i % 3 === 0) L.bloco(0, -.75, -.1, .6, .5, .4, [AZ, VM, BR][i % 9 / 3 | 0]); if (i % 3 === 1) L.bloco(1.9, .3, -.02, .9, .05, 1.8, COR2[(i * 11) % 8]); };
  const quiosque = i => (L, k) => { const w = 6; L.bloco(0, 0, -1, w + 3, 1.15, 7, lin(0xb99a6c)); L.bloco(0, -1.2, .15, w, 2.7, 3.4, [AZ, lin(0x2f9a72), lin(0xe08a2c)][i % 3]); L.bloco(0, .62, 1.1, w - .6, .1, .8, MAD); L.placa(-w / 2 + .4, w / 2 - .4, .52, 1.2, 2.5, lin(0x2b2622), LISO); aguas4(L, -w / 2 - .5, w / 2 + .5, -3.2, 2.6, 2.85, 1.3, lin(0xb98b4a), TELHA, .2); for (const s of [-1, 1]) L.o.viga(L.P(s * w / 2, 2.4, .1), L.P(s * w / 2, 2.4, 2.9), .12, MAD); dizer(k, L, ["QUIOSQUE DA BARRA", "MILHO & CIA", "PASTEL DO PESCADOR", "CAIPIRA DO NONO", "SORVETE MARISOL"][i % 5], 0, 2.72, 2.35, 4.6, .6, ["#1f5d96", "#e0a21c", "#b3261e"][i % 3], "#ffffff"); };
  const ITENS = [["Milho verde", 12, 25], ["Pastel de camarão", 18, 35], ["Água de coco", 14, 20], ["Picolé de uva", 8, 12], ["Casquinha de siri", 22, 35]];
  let nG = 0, nS = 0, nQ = 0; const colG = new Map();
  for (let k = 6; k < NC - 4; k++) {
    const [x, z, nx, nz] = costa(k), n = [nx, nz], cidade = urbana(z); if (z > 18150 && z < 19700 || nx < .75) continue;
    if (k % (cidade ? 15 : 40) === 0) { const p = terra(k, 30); if (longeDoPier(...p)) { nG++; const L0 = guarita(100 + nG, nG % 3); junta(...p, (o, kk) => { L0(local(o, p[0], p[1], n, kk.solo(...p)), kk); }); const h = Math.floor(p[0] / LADO) + "_" + Math.floor(p[1] / LADO); (colG.get(h) ?? colG.set(h, []).get(h)).push(cx({ c: p, n }, -1.4, 1.4, -1.3, 1.3)); } }
    if (cidade && k % 14 === 7) { const p = terra(k, 58), i = nQ++, it = ITENS[i % 5], it2 = ITENS[(i + 2) % 5]; if (longeDoPier(...p)) { const f = quiosque(i), q = { c: p, n, w: 9, d: 8 }, r = { nome: "Quiosque " + i, q, y: 0, piso: [-4.5, 4.5, -3.5, 3.5], rampas: [{ u: 0, v: 3.5, w: 8, dif: .3 }], gente: [[0, -.2, 0, 1, "idle"], [1.6, 2, 0, -1, "idle"], [-1.9, 1.8, 1, .3, "idle"]], pontos: [{ u: -1.4, v: 1.6, t: it[0], p: it[1], vida: it[2] }, { u: 1.4, v: 1.6, t: it2[0], p: it2[1], vida: it2[2] }], tol: .8 };
      W0.lugares.push(r); junta(...p, (o, kk) => { const e = W0.mundo(q, 0, 5), y = kk.solo(...p); r.y = y + .16; r.rampas[0].dif = Math.max(.1, r.y - kk.solo(...e)); f(local(o, p[0], p[1], n, y), kk); registrar(r); }); const h = Math.floor(p[0] / LADO) + "_" + Math.floor(p[1] / LADO); (colG.get(h) ?? colG.set(h, []).get(h)).push(cx(q, -3, 3, -2.9, .5)); } }
    if (!cidade) continue;
    const dens = z > 19750 && z < 21300 ? 4 : 2; let r = null;
    for (let j = 0; j < dens; j++) { const i = nS++, d = 13 + sorte(k, j) * 32, a = (sorte(k, j + 7) - .5) * 19, b = terra(k, d), p = [b[0] - nz * a, b[1] + nx * a]; if (!longeDoPier(...p) || k % 15 < 1 && Math.abs(d - 30) < 5) continue; const f = sol(i), g = (sorte(i, 3) - .5) * .7, m = [nx * Math.cos(g) - nz * Math.sin(g), nx * Math.sin(g) + nz * Math.cos(g)]; junta(...p, (o, kk) => f(local(o, p[0], p[1], m, kk.solo(...p))));
      if (!j && k % 2 === 0) { r = { nome: "", q: { c: p, n: m, w: 6, d: 6 }, y: 0, piso: [0, 0, 0, 0], rampas: [], gente: [[-.75, .42, 0, 1, "sit"], ...(i % 4 ? [[.75, .47, 0, 1, "sit"]] : []), [2.6, 2.2, -.4, 1, "idle"], [-3, 5, 0, 1, "walk", 0, [6, 5.6, 1]]], pontos: [] }; W0.lugares.push(r); const r0 = r; junta(...p, (o, kk) => { r0.y = kk.solo(...p) + .02; }); } }
  }
  for (const [h, l] of porCasa) novo("", { c: [l[0][0], l[0][1]], n: mar, w: 1, d: 1 }, k => { const o = obra(k); for (const [, , f] of l) f(o, k); o.malha(k.material); }, 0, colG.get(h) ?? []);

  // ---------------------------------------------------------------- parque eólico e botos: só quando se está no litoral
  const est = { eolicas: Q.eolicas.length, guaritas: nG, sois: nS, quiosques: nQ, botos: 0, erro: "" }; let d = null, T = null, OX = 0, vento = null, botos = null, visto = -1, tAnt = 0, tempo = 0;
  /** Longe demais para a névoa do jogo: cada torre é desenhada a 2,3 km, na direção certa e encolhida na mesma proporção, então parece do tamanho real. */
  function montarVento() {
    const g = new T.Group(), mt = new T.StandardMaterial({ color: 0xdfe5e8, roughness: .7 }), n = Q.eolicas.length, torre = new T.InstancedMesh(new T.Cylinder(1.6, 2.7, 98, 8), mt, n), nav = new T.InstancedMesh(new T.Box(3.6, 3.6, 10), mt, n), pg = new T.BufferGeometry(), P = [], I = []; mt.fog = false;
    for (let q = 0; q < 3; q++) { const a = q * 2.0944, f = (r, l) => [Math.cos(a) * r - Math.sin(a) * l, Math.sin(a) * r + Math.cos(a) * l]; const v = P.length / 3; for (const [r, l, e] of [[1, -1, 0], [1, 1, .4], [9, 2.2, .3], [9, -1.6, 0], [41, -.5, 0], [41, .7, 0]]) P.push(...f(r, l), e); for (const [i, j, k] of [[0, 1, 2], [0, 2, 3], [3, 2, 5], [3, 5, 4]]) I.push(v + i, v + j, v + k, v + i, v + k, v + j); }
    pg.setAttribute("position", new T.BufferAttribute(new Float32Array(P), 3)); pg.setIndex(I); pg.setAttribute("normal", new T.BufferAttribute(new Float32Array(P.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    const pas = new T.InstancedMesh(pg, mt, n), m = new T.Matrix4(), q0 = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), um = new T.Vector3(), giro = 1.15, LIM = 2300;
    for (const o of [torre, nav, pas]) { o.frustumCulled = false; o.castShadow = o.receiveShadow = false; g.add(o); } d.scene.add(g);
    const base = Q.eolicas.map(([x, z]) => window.MTAIlha.height(x + OX, z));
    vento = { g, gira(t) { const c0 = d.camera.position;
      Q.eolicas.forEach(([x, z], i) => { const dx = x + OX - c0.x, dz = z - c0.z, l = Math.hypot(dx, dz), k = Math.min(1, LIM / l), X = c0.x + dx * k, Z = c0.z + dz * k, Y = h => c0.y + (base[i] + h - c0.y) * k; um.set(k, k, k);
        q0.setFromEuler(e.set(0, 0, 0)); torre.setMatrixAt(i, m.compose(v.set(X, Y(48), Z), q0, um)); q0.setFromEuler(e.set(0, giro, 0)); nav.setMatrixAt(i, m.compose(v.set(X, Y(98), Z), q0, um));
        q0.setFromEuler(e.set(0, giro, t * (.9 + sorte(i, 1) * .25) + i, "YXZ")); pas.setMatrixAt(i, m.compose(v.set(X + Math.sin(giro) * 5.4 * k, Y(98), Z + Math.cos(giro) * 5.4 * k), q0, um)); });
      torre.instanceMatrix.needsUpdate = nav.instanceMatrix.needsUpdate = pas.instanceMatrix.needsUpdate = true; } };
  }
  /** Os botos que ajudam na pesca da tainha, na barra do Rio Tramandaí. */
  function montarBotos() {
    const mt = new T.StandardMaterial({ color: 0x5d6a72, roughness: .35 }); botos = { g: new T.Group(), l: [] }; const c0 = [5235, 18640];
    for (let i = 0; i < 4; i++) { const b = new T.Group(), c1 = new T.Mesh(new T.Sphere(1, 14, 10), mt); c1.scale.set(.34, .36, 1.35); b.add(c1); const f = new T.Mesh(new T.Cylinder(.02, .2, .42, 4), mt); f.scale.z = 1.6; f.position.set(0, .42, -.15); f.rotation.x = -.5; b.add(f); const r = new T.Mesh(new T.Sphere(.16, 8, 6), mt); r.scale.z = 2.2; r.position.set(0, -.04, 1.4); b.add(r); const a = new T.Mesh(new T.Box(.9, .05, .32), mt); a.position.set(0, 0, -1.4); b.add(a); botos.g.add(b); botos.l.push({ b, f: i * 1.7, r: 9 + i * 5, w: (i & 1 ? -1 : 1) * (.16 - i * .015) }); }
    botos.c = c0; d.scene.add(botos.g); est.botos = 4;
  }
  function quadro() {
    const t = performance.now() / 1000, dt = Math.min(.1, t - tAnt); tAnt = t; const p = d.player.pos, aqui = p.z > 14000 && p.x > 1e4; tempo += dt;
    if (!aqui) { if (vento) vento.g.visible = botos.g.visible = false; return; }
    if (!vento) { montarVento(); montarBotos(); } vento.g.visible = true; vento.gira(tempo);
    const c0 = botos.c, perto = Math.hypot(p.x - OX - c0[0], p.z - c0[1]) < 260; botos.g.visible = perto; if (perto) for (const b of botos.l) { const a = tempo * b.w + b.f, s = Math.sin(tempo * .9 + b.f * 2), x = c0[0] + Math.cos(a) * b.r * 1.5 + OX, z = c0[1] + Math.sin(a) * b.r, g = Math.sign(b.w); b.b.position.set(x, -.45 + Math.max(-.8, s) * .75, z); b.b.rotation.set(-Math.cos(tempo * .9 + b.f * 2) * .5, Math.atan2(-Math.sin(a) * 1.5 * g, Math.cos(a) * g), 0); }
  }
  const espera = setInterval(() => {
    const g = window.__mtaDebug; if (!g?.scene || !g.camera || !g.T3 || !window.MTAIlha?.height) return; let Inst = null; g.scene.traverse(o => { if (!Inst && o.isInstancedMesh) Inst = o.constructor; }); if (!Inst) return; clearInterval(espera); const g0 = new g.T3.Group(); d = g; T = { ...g.T3, InstancedMesh: Inst, Matrix4: g0.matrix.constructor, Quaternion: g0.quaternion.constructor, Euler: g0.rotation.constructor }; OX = window.MTAIlha.OX;
    const antes = g.scene.onBeforeRender; g.scene.onBeforeRender = function (r, s, cam) { antes?.apply(this, arguments); if (cam !== d.camera || visto === r.info.render.frame) return; visto = r.info.render.frame; try { quadro(); } catch (e) { est.erro = String(e.stack ?? e).slice(0, 400); } };
  }, 300);
  return Object.freeze({ est, costa });
})();
