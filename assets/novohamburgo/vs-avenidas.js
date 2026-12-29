/* Vale dos Sinos GTA — fachadas das avenidas: Pedro Adams, Maurício Cardoso, Primeiro de Março, Bento Gonçalves, Independência (São Leopoldo),
   Sapucaia e João Pereira de Vargas (Sapucaia do Sul), Presidente Vargas e Padre Claret (Esteio),
   Brasil (Campo Bom) e outras. Contorno, altura e nome das lojas vêm dos dados (dados/avenidas.js, scripts/novohamburgo/avenidas.py); a fachada em si
   é sorteada de um repertório de tipos comuns no Vale, sempre a mesma para o mesmo prédio: é reconstrução plausível, não cópia de foto.
   De longe cada quadra é uma malha simples; a menos de PERTO metros entra a detalhada, montada um prédio por quadro. Entra depois de nh-cidade.js. */
window.VSAvenidas = (() => {
  "use strict";
  const M = window.MTAIlhaMarcos, D = window.MTAIlhaMarcosDados, C0 = window.VSCalcadao, S = window.VSCentro, TR = window.VSTerreos, AV = window.VSAvenidasDados, I = window.MTAIlha;
  if (!M?.pecas?.vs || !C0?.pecas || !S || !TR || !AV || new URLSearchParams(location.search).get("avenidas") === "0") return null;
  const { obra, lin, C, LISO } = M.pecas, { novo, aguas4, aguasU, serie } = M.pecas.vs, { montar, trecho, torre, janela, deFrente } = C0.pecas, { mundo, para } = S, { cx, sorte, fonte } = S.kit;
  const METAL = [12, 4], VIDRO = [8, 3], REBOCO = [8, 0], TELHA = [7, 0], PORTA = [11, 7], TIJOLO = [12, 0], OX = () => window.MTAIlha.OX;
  const PERTO = 210, SOLTA = 290, QUADRA = 110, LADO = 500;
  const est = { predios: 0, pulados: 0, reais: 0, quadras: 0, detalhadas: 0, msMax: 0, erro: "" }, portas = [], quadras = [];
  const COMERCIO = /Pedro Adams|Primeiro de Março|Independência|Lima e Silva|Cinco de Abril|Joaquim Nabuco|Brasil|David Canabarro|Sapucaia|Lúcio Bittencourt|Nossa Senhora|Sete|7 de Setembro|Presidente Vargas|Padre Claret|24 de Agosto|Coronel Serafim/, FINA = /Maurício Cardoso|Nicolau Becker/;
  const PAREDES = [0xefe6d4, 0xe9d9b8, 0xd9d6cd, 0xc9d3d6, 0xe3c9a6, 0xd9b9a0, 0xf1efe8, 0xcfd6c4, 0xe6d3cf, 0xb9bfc2, 0xdcc48f, 0xc7a58a, 0xa9b4ba, 0xead9a0, 0xbfae9a, 0xe9e4da], FRISOS = [0xffffff, 0xf3efe4, 0x8a5a44, 0x6d7478, 0xb99a66, 0x7a3030, 0x3f4a52, 0xd9d4c8], TOLDOS = [0xa8322a, 0x1f6b45, 0x23365f, 0xd98a1c, 0x5a2a5f, 0x3a3f44];
  const LETRAS = [["#2c3140", "#f2e8d2"], ["#7a2c22", "#fff3d6"], ["#f3e6c8", "#6b3a1f"], ["#1c5f9f", "#ffffff"], ["#0f7a4d", "#ffffff"], ["#46306b", "#f3d9e8"], ["#e9e6dc", "#26282b"], ["#26282b", "#f0c12c"], ["#b5301f", "#ffffff"], ["#f0b429", "#3a1c12"], ["#ffffff", "#8c1c24"]];

  // ================================================================ o que cada prédio é
  const nas = (q, x, z, f = 0) => { const [u, v] = para(q, x, z); return Math.abs(u) < q.w / 2 + f && Math.abs(v) < q.d / 2 + f; };
  /** Prédio que já tem modelo próprio, posto, igreja ou praça em cima fica como está. */
  function ocupado(q) {
    for (const i of M.lista) {
      if (Math.abs(i.x - q.c[0]) > 160 || Math.abs(i.z - q.c[1]) > 160 || i.avenida) continue;
      for (const p of i.pontos ?? []) if (nas(q, p[0], p[1], .5)) return true;
      for (const c of i.caixas ?? []) { if (c[2] < .6 && c[3] < .6) continue; const s = Math.cos(c[4]), t = Math.sin(c[4]); for (const a of [-1, -.5, 0, .5, 1]) for (const b of [-1, -.5, 0, .5, 1]) { if (nas(q, c[0] + s * a * c[2] - t * b * c[3], c[1] + t * a * c[2] + s * b * c[3])) return true; const p = mundo(q, a * q.w / 2, b * q.d / 2), x = p[0] - c[0], z = p[1] - c[1]; if (Math.abs(x * s + z * t) < c[2] && Math.abs(z * s - x * t) < c[3]) return true; } }
    }
    for (const g of D.igrejas ?? []) if (nas(q, g[1], g[2], 6)) return true;
    for (const o of Object.values(D.obras ?? {})) for (const p of o.troca ?? []) if (nas(q, p[0], p[1], .5)) return true;      // marcos dos módulos que carregam depois deste
    return false;
  }
  function plano(k, [ax, az, bx, bz, d, h, px, pz, rua, nomes]) {
    const q = deFrente([ax, az], [bx, bz], d, [[px, pz]]), r = n => sorte(k * 1.37 + n, n * 7.1 + 3), nr = AV.ruas[rua], com = COMERCIO.test(nr), fina = FINA.test(nr), and = Math.max(1, Math.min(22, Math.round((h - 1.1) / 3.1))), P = { k, q, h, and, r, com, fina, lojas: [] };
    P.cor = PAREDES[r(1) * 16 | 0]; P.friso = FRISOS[r(2) * 8 | 0];
    P.tipo = !nomes.length && and <= 2 && q.w < 15 && r(3) < (com ? .08 : fina ? .3 : .45) ? "casa" : and >= 7 && q.w > 9 && d > 8 ? "torre" : "loja";
    if (P.tipo === "casa") return P;
    // lojas do térreo: as de nome real no lugar delas, o resto sorteado; prédio residencial tem portaria
    const n = Math.max(nomes.length, Math.min(9, Math.round(q.w / (com ? 6 : 7.4))) || 1), e = q.w / n, vaga = Array(n).fill(null);
    for (const g of nomes) { let i = Math.max(0, Math.min(n - 1, Math.floor((g[0] + q.w / 2) / e))); for (let s = 1; vaga[i] && s < 2 * n; s++) i = (i + (s & 1 ? s : -s) + 2 * n) % n; if (!vaga[i]) vaga[i] = g; }
    for (let i = 0; i < n; i++) {
      const u0 = -q.w / 2 + i * e, l = { u0, u1: u0 + e, i: Math.floor(r(20 + i) * 64) }; if (l.i === 47) l.i = 40;
      if (vaga[i]) l.real = vaga[i];
      else { const vazia = r(40 + i) < (com ? .07 : .2); if (vazia && n > 1) l.fecha = true; const c = LETRAS[l.i % 11]; l.t = TR.N[l.i]; l.f = c[0]; l.c = c[1]; if (r(60 + i) < .28) { l.tol = TOLDOS[r(61 + i) * 6 | 0]; if (r(62 + i) < .4) l.tol2 = 0; } }
      if (l.fecha) { l.t = TR.N[l.i]; const c = LETRAS[l.i % 11]; l.f = c[0]; l.c = c[1]; }
      P.lojas.push(l);
    }
    return P;
  }

  // ================================================================ desenho
  /** De longe: corpo, faixas de janelas e friso; sem recuos nem vitrines. */
  function simples(P, B) {
    const { L, W, F, d, y0 } = B, cor = lin(P.cor), H = altura(P); L.bloco(0, 0, y0, 2 * W, H - y0, d, cor, REBOCO, 4);
    if (P.tipo === "casa") { aguas4(L, -W, W, -F, F, H, Math.min(W, F) * .55, lin(0x8f5a44), TELHA, .5); return; }
    L.placa(-W + .3, W - .3, F + .03, .4, 2.9, lin(0x4a5054), VIDRO); L.placa(-W + .2, W - .2, F + .05, 3, 3.8, lin(P.friso), LISO); L.bloco(0, F - .1, H, 2 * W, .7, .3, cor);
    const n = Math.max(1, Math.round(W / 1.4)), e = 2 * W / n; for (let f = 1; f < P.and; f++) { const h = 4.2 + (f - 1) * 3.05 + .95; for (let i = 0; i < n; i++) { const u = -W + (i + .5) * e; L.placa(u - e * .31, u + e * .31, F + .04, h, h + 1.5, C.um, VIDRO); } for (const l of [-1, 1]) L.lado(l, l * (W + .03), -F + 1, F - 1, h, h + 1.3, C.um, VIDRO); }
  }
  const altura = P => P.tipo === "casa" ? 3.2 + (P.and - 1) * 2.9 : 4.2 + (P.and - 1) * 3.05;
  function casa(P, B) {
    const { L, W, F, d, y0 } = B, r = P.r, H = altura(P), cor = lin(P.cor), fr = lin(P.friso), tj = r(5) < .25, te = lin([0x9a5a40, 0x8a4a36, 0xa8684a, 0x6d5a50][r(6) * 4 | 0]);
    L.bloco(0, 0, y0, 2 * W, H - y0, d, tj ? lin(0xb06a4c) : cor, tj ? TIJOLO : REBOCO, tj ? 2 : 4); L.bloco(0, 0, y0, 2 * W + .1, .5 - y0, d + .1, lin(0x8a8378)); r(7) < .6 ? aguas4(L, -W, W, -F, F, H, Math.min(W, F) * .55, te, TELHA, .6) : aguasU(L, -W, W, -F, F, H, F * .5, te, TELHA, cor, .6);
    const up = (r(8) - .5) * W, n = Math.max(2, Math.round(W / 1.7)); serie(n, -W + .5, W - .5, u => { if (Math.abs(u - up) > 1.5) { janela(L, u, F, 1.05, 1.5, 1.35, fr, 2); for (const s of [-1, 1]) if (r(9) < .5) L.bloco(u + s * 1.08, F + .05, 1, .5, 1.45, .06, lin(0x5a4030)); } if (P.and > 1) janela(L, u, F, 4.1, 1.4, 1.3, fr, 2, sorte(u, P.k) < .4 ? .5 : 0); });
    const h = B.solo(up); L.placa(up - .55, up + .55, F + .05, h + .02, h + 2.2, C.um, PORTA); L.bloco(up, F + .06, h + 2.2, 1.4, .12, .2, fr); L.bloco(up, F + 1, h + 2.55, 3, .14, 2, fr); for (const s of [-1.35, 1.35]) L.gomo(up + s, F + 1.8, .09, h - .3, .08, h + 2.55, fr, LISO, 8); L.bloco(up, F + .5, h - .25, 2, .27, 1, lin(0x9a948a));
    for (const l of [-1, 1]) for (const z of [-F * .5, F * .3]) for (let f = 0; f < P.and; f++) { L.lado(l, l * (W + .03), z - .75, z + .75, 1 + f * 2.95, 2.4 + f * 2.95, fr, LISO); L.lado(l, l * (W + .05), z - .62, z + .62, 1.1 + f * 2.95, 2.3 + f * 2.95, C.um, VIDRO); }
  }
  /** Prédio comercial: dividido em um ou mais trechos, com o mesmo repertório do Centro. */
  function comercial(P, B) {
    const { W } = B, r = P.r, l = P.lojas, n = l.length, corta = P.and < 6 && n > 3 && r(10) < .55 ? 1 + Math.floor(r(11) * (n - 2)) : 0, T = ["jan", "jan", "jan", "faixa", "faixa", "brise", "pele", "cega", "jan", "grade"];
    const faz = (a, b, j) => { const x = l.slice(a, b), and = Math.max(1, P.and - (j ? (r(12) < .5 ? 1 : 0) : 0)), tipo = P.fina && r(13 + j) < .4 ? "pele" : T[r(13 + j) * 10 | 0]; trecho(B, { u0: x[0].u0, u1: x[x.length - 1].u1, and, A: 4.2, p: 3.05, cor: lin(j ? PAREDES[r(14) * 16 | 0] : P.cor), friso: lin(j ? FRISOS[r(15) * 8 | 0] : P.friso), tipo, placa: [0xe9e7e0, 0xc9ccce, 0x8a9296, 0xb5483a, 0x35506e][r(16 + j) * 5 | 0], lojas: x, marquise: r(17 + j) < .45 ? 1.4 : 0, plat: .3 + r(18 + j) * .9, ar: P.fina ? .06 : .24, ja: 1.4 + r(19) * .4, telha: r(4) < .3 ? 0x8f5a44 : 0x9b9d9b, leve: and > 4 }); };
    if (corta) { faz(0, corta, 0); faz(corta, n, 1); } else faz(0, n, 0);
  }
  function edificio(P, B) {
    const { W, F, d } = B, r = P.r, pod = r(5) < .5 ? 2 : 1, t = trecho(B, { u0: -W, u1: W, and: pod, A: 4.3, p: 3.1, cor: lin(P.cor), friso: lin(P.friso), tipo: "faixa", marquise: r(6) < .6 ? 1.6 : 0, plat: .6, lojas: P.lojas }), c = [[0xe4dccb, 0xb5a58c], [0xf0eee8, 0x8e9aa2], [0xd9c3ad, 0x9a6a50], [0xc9ced1, 0x55626b], [0xefe6d4, 0x7a4a3a], [0xdfe3e0, 0x5f7f73]][r(7) * 6 | 0];
    torre(B, 0, -.6, 2 * W - (pod > 1 ? 2 : .3), d - 1.4, t.H, Math.max(3, P.and - pod), 3, c[0], c[1]);
  }

  // ---------------------------------------------------------------- letreiros sorteados: uma folha só para a cidade toda
  let folha = null, tela = null;
  /** Pinta mais n letreiros; feito um por quadro, porque a folha inteira de uma vez travava o jogo por mais de um décimo de segundo. */
  function pinta(n) {
    if (!tela) { const c = document.createElement("canvas"); c.width = 2048; c.height = 2048; tela = { c, g: c.getContext("2d"), i: 0 }; tela.g.textAlign = "center"; tela.g.textBaseline = "middle"; }
    for (const g = tela.g; n-- > 0 && tela.i < TR.N.length; tela.i++) { const i = tela.i, t = TR.N[i], x = i % 4 * 512, y = (i >> 2) * 128, [f, tinta] = LETRAS[i % 11]; g.fillStyle = f; g.fillRect(x, y, 512, 128); g.fillStyle = tinta; fonte(g, 92, 800); const w = g.measureText(t).width; if (w > 470) fonte(g, Math.floor(92 * 470 / w), 800); g.fillText(t, x + 256, y + 68); }
    return tela.i >= TR.N.length;
  }
  function letreiros(k, l) {
    folha ??= (() => { pinta(99); const c = tela.c; const t = k.textura(c); t.anisotropy = 4; return new k.T.BasicMaterial({ map: t }); })();
    const P = [], N = [], U = [], X = []; for (const q of l) { const i = TR.N.indexOf(q.txt); if (i < 0) continue; const o = P.length / 3, x = i % 4 / 4, y = 1 - (i >> 2) / 16, e = .0015; for (const p of q.pts) { P.push(p[0] - k.ox, p[1], p[2] - k.oz); N.push(...q.n); } U.push(x + e, y - 1 / 16 + e, x + .25 - e, y - 1 / 16 + e, x + .25 - e, y - e, x + e, y - e); X.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    if (!X.length) return null; const g = new k.T.BufferGeometry(), at = (n, a, d) => g.setAttribute(n, new k.T.BufferAttribute(new Float32Array(a), d)); at("position", P, 3); at("normal", N, 3); at("uv", U, 2); g.setIndex(X); g.computeBoundingSphere(); const m = new k.T.Mesh(g, folha); m.matrixAutoUpdate = false; k.grupo.add(m); return m;
  }
  const malhar = (k, o) => { const n = k.grupo.children.length; if (o.cheio()) o.malha(k.material); return k.grupo.children.slice(n); };

  // ================================================================ registro
  const porQuadra = new Map(), donos = new Map();
  AV.predios.forEach((a, k) => {
    const q0 = deFrente([a[0], a[1]], [a[2], a[3]], a[4]); if (ocupado(q0)) { est.pulados++; return; }
    const P = plano(k, a), q = P.q, W = q.w / 2, F = q.d / 2; est.predios++;
    novo("", q, () => { }, 0, [cx(q, -W, W, -F, F, 900)]); M.lista[M.lista.length - 1].avenida = true;
    for (const l of P.lojas) {
      const u = (l.u0 + l.u1) / 2, p = mundo(q, u, F + (l.real ? .1 : -.3));
      if (l.real) { const g = D.lugares.find(o => o[0] === l.real[1] && Math.abs(o[2] - l.real[2]) < .06 && Math.abs(o[3] - l.real[3]) < .06); if (g) { g[2] = p[0]; g[3] = p[1]; g[4] = q.n[0]; g[5] = q.n[1]; g[6] = Math.min(9, l.u1 - l.u0); g[7] = Math.max(4.1, Math.min(g[7], 8)); est.reais++; } l.m = /colombo|benoit|luiza|taqi|ponto frio|lebes/i.test(l.real[1]) ? "eletro" : /móveis|todeschini|design/i.test(l.real[1]) ? "moveis" : /claro|vivo|^tim|oi$/i.test(l.real[1]) ? "fone" : 0; continue; }
      if (l.fecha) continue; const L = TR.lugar(p[0], p[1], q.n[0], q.n[1], Math.min(8, l.u1 - l.u0 - .7), 0, 3.4, l.i); portas.push({ nome: L.nome, cat: L.cat, x: p[0], z: p[1], nx: q.n[0], nz: q.n[1], w: L.w, alt: 3.2, get planta() { return L.faz(); } }); donos.set(portas[portas.length - 1], l);
    }
    const f = mundo(q, 0, F), ch = Math.floor(q.troca[0][0] / LADO) + "_" + Math.floor(q.troca[0][1] / LADO) + "|" + Math.floor(f[0] / QUADRA) + "_" + Math.floor(f[1] / QUADRA); (porQuadra.get(ch) ?? porQuadra.set(ch, []).get(ch)).push(P);
  });
  // porta que daria na parede do vizinho fica de grade baixada
  { const G = new Map(), cel = v => Math.floor(v / 40), em = (x, z) => (G.get(cel(x) + "_" + cel(z)) ?? []).filter(c => { const s = Math.cos(c[4]), t = Math.sin(c[4]), a = x - c[0], b = z - c[1]; return Math.abs(a * s + b * t) < c[2] + .3 && Math.abs(b * s - a * t) < c[3] + .3; }).length;
    for (const i of M.lista) for (const c of i.caixas ?? []) { const r = Math.hypot(c[2], c[3]); for (let x = cel(c[0] - r); x <= cel(c[0] + r); x++) for (let z = cel(c[1] - r); z <= cel(c[1] + r); z++) { const k = x + "_" + z; (G.get(k) ?? G.set(k, []).get(k)).push(c); } }
    for (let k = portas.length; k--;) { const p = portas[k]; if (em(p.x - p.nx * .4, p.z - p.nz * .4) === 1 && !em(p.x + p.nx * 1.6, p.z + p.nz * 1.6)) continue; donos.get(p).fecha = true; portas.splice(k, 1); est.fechadas = (est.fechadas ?? 0) + 1; } }
  for (const l of porQuadra.values()) {
    const x = l.reduce((s, P) => s + P.q.c[0], 0) / l.length, z = l.reduce((s, P) => s + P.q.c[1], 0) / l.length; est.quadras++;
    novo("", { c: [x, z], troca: [[l[0].q.troca[0][0], l[0].q.troca[0][1]]] }, k => { const o = obra(k); for (const P of l) simples(P, montar(k, o, P.q)); quadras.push({ x, z, l, k, longe: malhar(k, o), perto: null, fazendo: null, r: Math.max(...l.map(P => Math.hypot(P.q.c[0] - x, P.q.c[1] - z))) }); }, 0, []);
    M.lista[M.lista.length - 1].avenida = true; M.lista[M.lista.length - 1].pontos = [];
  }

  // ================================================================ troca de detalhe
  let d = null, atual = null, passo = 0;
  const some = (Q, l) => { for (const m of l) { Q.k.grupo.remove(m); m.geometry.dispose(); } };
  function quadro() {
    if (!d.player || d.player.pos.x < 10000) return; const x = d.player.pos.x - OX(), z = d.player.pos.z, t0 = performance.now(); if (!folha && !(tela?.i >= TR.N.length)) { pinta(1); conta("folha", t0); return; }
    if (atual && (!vivo(atual) || dist(atual, x, z) > SOLTA)) { if (atual.fazendo) some(atual, atual.fazendo.malhas); atual.fazendo = null; atual = null; }
    if (!atual) { if (passo++ % 6) return; let m = PERTO; for (let i = quadras.length; i--;) { const Q = quadras[i]; if (!vivo(Q)) { quadras.splice(i, 1); continue; } const e = dist(Q, x, z); if (Q.perto && e > SOLTA) { some(Q, Q.perto); Q.perto = null; for (const q of Q.longe) q.visible = true; est.detalhadas--; } else if (!Q.perto && e < m) { m = e; atual = Q; } } if (!atual) return; atual.fazendo = { i: 0, o: obra(atual.k), placas: [], malhas: [] }; return; }
    const Q = atual, f = Q.fazendo; if (f.i < Q.l.length) { const P = Q.l[f.i++], B = montar(Q.k, f.o, P.q); (P.tipo === "casa" ? casa : P.tipo === "torre" ? edificio : comercial)(P, B); f.placas.push(...B.placas); conta("predio", t0); }
    // malha em pedaços: juntar a quadra inteira num quadro só dava um tranco de até 0,1 s
    else if (f.partes === undefined || f.partes.length) { f.partes ??= f.o.reparte(9000); const o = f.partes.shift(); if (o) for (const m of malhar(Q.k, o)) { m.visible = false; f.malhas.push(m); } conta("malha", t0); }
    else { Q.perto = f.malhas; const s = letreiros(Q.k, f.placas); if (s) Q.perto.push(s); for (const q of Q.perto) q.visible = true; for (const q of Q.longe) q.visible = false; conta("fim", t0); Q.fazendo = null; atual = null; est.detalhadas++; }
    est.msMax = Math.max(est.msMax, performance.now() - t0);
  }
  const conta = (n, t0) => { const m = performance.now() - t0; if (m > (est["ms_" + n] ?? 0)) est["ms_" + n] = Math.round(m); };
  const vivo = Q => !!Q.k.grupo.parent, dist = (Q, x, z) => Math.hypot(Q.x - x, Q.z - z) - Q.r;
  const espera = setInterval(() => {
    const g = window.__mtaDebug; if (!g?.scene || !g.camera) return; clearInterval(espera); d = g; const antes = g.scene.onBeforeRender; let visto = -1;
    g.scene.onBeforeRender = function (r, s, cam) { antes?.apply(this, arguments); if (cam !== d.camera || visto === r.info.render.frame) return; visto = r.info.render.frame; try { quadro(); } catch (e) { est.erro = String(e.stack ?? e).slice(0, 400); atual = null; } };
  }, 300);
  return Object.freeze({ est, portas, quadras });
})();
