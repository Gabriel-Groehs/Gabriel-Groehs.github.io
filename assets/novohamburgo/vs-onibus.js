/* Vale dos Sinos GTA — linhas de ônibus de verdade, nos pontos reais do OpenStreetMap (dados/paradas.js).
   · no ponto, tecla E chama o ônibus: ele vem pela rua, encosta, você embarca, pede parada e desce;
   · ônibus vazios nos terminais podem ser dirigidos; a tecla B assume uma linha: parar no ponto, embarcar gente e receber a passagem;
   · de vez em quando passa um ônibus de linha sozinho pela cidade.
   O veículo é o "Ônibus Circular" do Manezinho. O de linha corre por um caminho calculado nas ruas, sempre na mão certa;
   o dirigido por quem joga usa a física normal. Nomes das ruas e pontos são reais; números das linhas são do jogo. */
window.VSOnibus = (() => {
  "use strict";
  const I = window.MTAIlha, C = window.MTACidadeNH, R = window.MTAIlhaMarcos, est = { chamados: 0, embarques: 0, descidas: 0, passageiros: 0, linhas: 0, ambiente: 0, rotaMs: 0, erro: "" };
  const OX = 20000, PASSO = 3, TARIFA = 5.5, hyp = Math.hypot, um = l => l[Math.floor(Math.random() * l.length)], cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const F = {
    sobe: ["Bom dia, motora!", "Boa tarde, tchê!", "Passa na Feevale?", "Bah, até que enfim!", "Guten Tag, motorista!", "Tem lugar na janela?", "Esse vai pro Centro?", "Danke, danke!"],
    dudu: ["Bah, é o Dudu News dirigindo!", "O Dudu virou motorista, gente!", "Isso vai dar notícia no Dudu News!"],
    desce: ["Valeu, motora!", "Tchau, até amanhã!", "Tschüss!", "Obrigada, viu?", "Vim em pé, mas cheguei!"],
    susto: ["Cuidado, motorista!", "Tem criança no ônibus!", "Mein Gott, segura!", "Tirou carteira onde, homem?"]
  };
  const NOMES = [[/hamburgo velho/i, "N08", 0xf08a1d], [/feevale campus ii$/i, "N17", 0xf08a1d], [/feevale/i, "N18", 0xf08a1d], [/canudos/i, "N12", 0xf08a1d], [/santo afonso/i, "N30", 0xf08a1d], [/rond/i, "N45", 0xf08a1d], [/boa sa/i, "N22", 0xf08a1d], [/rosel/i, "N61", 0xf08a1d], [/fenac/i, "N27", 0xf08a1d], [/campo bom/i, "CENTRAL", 0xf4f3ec], [/ivoti|est.ncia/i, "CITRAL", 0xf4f3ec], [/sapucaia|esteio/i, "SUL", 0x3c8d4f], [/leopoldo|unisinos|scharlau|feitoria|reus/i, "VALE", 0x2f6fae], [/tramanda|imb|barra|plataforma/i, "LITORAL", 0x2a9d8f]];
  const linhaDe = nome => { const q = NOMES.find(q => q[0].test(nome)); return { cod: q?.[1] ?? "CIRCULAR", cor: q?.[2] ?? 0xf08a1d }; };


  // ---------------------------------------------------------------- pontos reais
  const PONTOS = (window.VSParadasDados ?? []).map(([x, z, k, sentido, s, lado, abrigo], i) => ({ i, x: x + OX, z, k, sentido, s, lado, abrigo }));
  const grade = new Map(); for (const p of PONTOS) { const c = Math.floor(p.x / 250) + "_" + Math.floor(p.z / 250); (grade.get(c) ?? grade.set(c, []).get(c)).push(p); }
  const pertoDe = (x, z, r) => { const l = [], n = Math.ceil(r / 250), i = Math.floor(x / 250), j = Math.floor(z / 250); for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) for (const p of grade.get((i + a) + "_" + (j + b)) ?? []) { const e = hyp(p.x - x, p.z - z); if (e < r) l.push([e, p]); } return l.sort((a, b) => a[0] - b[0]).map(q => q[1]); };
  const limpo = (x, z) => { for (const p of grade.get(Math.floor((x + OX) / 250) + "_" + Math.floor(z / 250)) ?? []) if (hyp(p.x - OX - x, p.z - z) < 3.6) return true; return false; };
  const nomeDo = p => { const e = I.ruas[p.k], n = p.sentido > 0 ? e.b : e.a, o = n.edges.find(q => q.name && q.name !== e.name); return (e.name || "Ponto de ônibus") + (o ? " com " + o.name : ""); };

  // abrigos: cobertura curva de metal, vidro no fundo, banco e placa azul; um conjunto por ladrilho
  if (C && R) {
    const { obra, lin, C: COR, LISO, placa } = R.pecas, por = new Map(); for (const p of PONTOS) { if (window.VSCentro?.lugares.some(q => /Parad|Rodovi/.test(q.nome) && hyp(q.q.c[0] + OX - p.x, q.q.c[1] - p.z) < 48)) { p.abrigo = 0; continue; } const c = Math.floor((p.x - OX) / 500) + "_" + Math.floor(p.z / 500); (por.get(c) ?? por.set(c, []).get(c)).push(p); }
    const giro = p => { const [, , dx, dz] = I.noEixo(I.ruas[p.k], p.s); return { a: Math.atan2(dz, dx), n: [dz * p.lado, -dx * p.lado], t: [dx, dz] }; };
    for (const l of por.values()) {
      const f = l.map(p => ({ p, x: p.x - OX, z: p.z, ...giro(p) })), caixas = [];
      for (const q of f) { const em = (u, v) => [q.x + q.t[0] * u + q.n[0] * v, q.z + q.t[1] * u + q.n[1] * v]; q.em = em; if (!q.p.abrigo) { const c = em(0, .7); caixas.push([c[0], c[1], .1, .1, q.a, -5, 400]); continue; } const c = em(0, -1.05); caixas.push([c[0], c[1], 1.75, .1, q.a, -5, 400]); }
      const cs = "vs-onibus";
      const q0 = f[0], c0 = Math.floor(q0.x / 500) + "_" + Math.floor(q0.z / 500), item = { nome: "", x: q0.x, z: q0.z, pontos: [], caixas, tipo: cs, erguer: k => {
        const o = obra(k), AZ = lin(0x1f5fae), T = lin(0x33393e), CI = lin(0xc7ccce), V = lin(0x8fb0bd), MA = lin(0x9a6a3e);
        for (const { p, a, em, n } of f) {
          const y = k.solo(...em(0, 0)), B = (u, v, h, w, al, d, c) => { const e = em(u, v); o.caixa(e[0], y + h, e[1], w, al, d, a, c, LISO, 4); };
          if (p.abrigo) {
            B(0, -.35, -.3, 3.9, .34, 1.9, lin(0xa7a59f)); for (const u of [-1.7, 1.7]) { B(u, -1.05, 0, .09, 2.5, .09, T); B(u, .15, 0, .07, 2.42, .07, T); } B(0, -.42, 2.46, 4, .1, 1.7, AZ); B(0, -.42, 2.56, 3.8, .06, 1.5, CI); B(0, .42, 2.36, 4, .2, .05, AZ);
            B(0, -1.05, .5, 3.3, 1.75, .03, V); for (const h of [.45, 1.35, 2.26]) B(0, -1.05, h, 3.4, .05, .06, T); B(-.3, -.72, .45, 2.3, .06, .4, MA); for (const u of [-1.2, .6]) B(u, -.72, 0, .07, .45, .34, T); B(1.35, -.98, .7, .75, 1.3, .06, lin(0xf2f0e6));
          }
          B(p.abrigo ? 2.3 : 0, .7, 0, .08, 2.7, .08, T); const e = em(p.abrigo ? 2.3 : 0, .7), t = I.noEixo(I.ruas[p.k], p.s), d = [t[2], t[3]]; for (const s of [-1, 1]) placa(k, "ÔNIBUS", e[0] + d[0] * .03 * s, y + 2.45, e[1] + d[1] * .03 * s, [d[0] * s, d[1] * s], .62, .5, "#1f5fae", "#ffffff");
        }
        o.malha(k.material);
      } };
      R.lista.push(item); (R.porLadrilho.get(c0) ?? R.porLadrilho.set(c0, []).get(c0)).push(item);
    }
  }

  // ---------------------------------------------------------------- caminho nas ruas: A* por trecho e sentido, sem contramão nem meia-volta
  const pode = (e, dir) => e.tipo <= 2 && (!e.oneway || e.oneway === dir), fim = (e, dir) => dir > 0 ? e.b : e.a, comeco = (e, dir) => dir > 0 ? e.a : e.b;
  const rumo = (e, dir, s) => { const [, , dx, dz] = I.noEixo(e, dir > 0 ? s : e.len - s); return [dx * dir, dz * dir]; };
  function caminho(e0, d0, s0, alvo) {
    const PESO = [1, 1.1, 1.35], custo = new Map(), veio = new Map(), H = [], ch = (e, dir) => e.id + (dir > 0 ? "+" : "-"), ax = alvo.x, az = alvo.z;
    const sobe = v => { let k = H.push(v) - 1; while (k) { const p = k - 1 >> 1; if (H[p][0] <= H[k][0]) break; [H[p], H[k]] = [H[k], H[p]]; k = p; } };
    const tira = () => { const r = H[0], u = H.pop(); if (H.length) { H[0] = u; let k = 0; for (;;) { let q = 2 * k + 1; if (q >= H.length) break; if (q + 1 < H.length && H[q + 1][0] < H[q][0]) q++; if (H[k][0] <= H[q][0]) break;[H[k], H[q]] = [H[q], H[k]]; k = q; } } return r; };
    const h = n => hyp(n.x - ax, n.z - az), serve = (e, dir) => e === alvo.e && (!alvo.dir || alvo.dir === dir || e.oneway);
    if (serve(e0, d0) && (d0 > 0 ? alvo.s : e0.len - alvo.s) > s0 + 20) return [[e0, d0]];
    const c0 = ch(e0, d0); custo.set(c0, 0); veio.set(c0, null); sobe([0, e0, d0, e0.len - s0]); const pronto = new Set();
    while (H.length) {
      const [, e, dir, c] = tira(), k = ch(e, dir); if (pronto.has(k)) continue; pronto.add(k); if (pronto.size > 140000) return null;
      if (serve(e, dir) && k !== c0) { const r = []; for (let q = [e, dir]; q; q = veio.get(ch(...q))) r.unshift(q); return r; }
      const n = fim(e, dir), t = rumo(e, dir, e.len); let saidas = n.edges.filter(q => q !== e).map(q => [q, q.a === n ? 1 : -1]).filter(q => pode(...q)); if (!saidas.length) { if (!pode(e, -dir)) continue; saidas = [[e, -dir]]; }
      for (const [q, w] of saidas) { const u = rumo(q, w, 0), g = t[0] * u[0] + t[1] * u[1], v = c + q.len * PESO[q.tipo] + (g < -.5 ? 160 : g < .5 ? 18 : 0), j = ch(q, w); if (v < (custo.get(j) ?? 1e18)) { custo.set(j, v); veio.set(j, [e, dir]); sobe([v + h(fim(q, w)), q, w, v]); } }
    }
    return null;
  }
  /** Trecho que chega ao ponto: uns 150 m rua acima, o mais reto possível. */
  function chegada(e, dir, s, quanto = 150) {
    const r = []; let c = s, n = comeco(e, dir), t = rumo(e, dir, 0); const vistos = new Set([e]);
    while (c < quanto) { let m = null; for (const q of n.edges) { const w = q.b === n ? 1 : -1; if (vistos.has(q) || !pode(q, w)) continue; const u = rumo(q, w, q.len), g = u[0] * t[0] + u[1] * t[1]; if (g > -.3 && (!m || g > m[0])) m = [g, q, w]; } if (!m) break; const [, q, w] = m; vistos.add(q); r.unshift([q, w]); c += q.len; n = comeco(q, w); t = rumo(q, w, 0); }
    return { r, ini: Math.max(0, c - quanto) };
  }
  /** Transforma trechos em pontos a cada 3 m, na faixa da direita, com as curvas arredondadas e a velocidade de cada lugar. */
  function tracar(trechos, ini, ate, encosta, rapido) {
    const P = [], onde = []; let falta = ini;
    trechos.forEach(([e, dir], k) => {
      const a = k ? 0 : falta, b = k === trechos.length - 1 ? ate : e.len, base = Math.max(1.3, e.w / 4), guia = Math.max(base, e.w / 2 - 1.55), par = encosta.filter(p => p.k0 === e && p.sentido === dir).map(p => dir > 0 ? p.s : e.len - p.s);
      onde.push([P.length, e, dir, a]); for (let s = a; s < b; s += PASSO) { let l = base; for (const q of par) l = Math.max(l, base + (guia - base) * cl(1.7 - Math.abs(s - q) / 14, 0, 1)); const q = I.faixa(e, dir, s, l); P.push([q.x, q.z, e.tipo === 0 ? rapido ? 25 : 16 : e.tipo === 1 ? 13.5 : 10.5]); }
    });
    for (let v = 0; v < 7; v++) for (let par = 1; par < 3; par++) for (let i = par; i < P.length - 1; i += 2) { P[i][0] = P[i][0] * .5 + (P[i - 1][0] + P[i + 1][0]) * .25; P[i][1] = P[i][1] * .5 + (P[i - 1][1] + P[i + 1][1]) * .25; }
    const S = new Float64Array(P.length); for (let i = 1; i < P.length; i++) S[i] = S[i - 1] + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    const V = Float64Array.from(P, q => q[2]); for (let i = 3; i < P.length - 3; i++) { const a = P[i - 3], b = P[i], c = P[i + 3], g = Math.abs(Math.atan2((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]), (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]))), r = (S[i + 3] - S[i - 3]) / 2 / Math.max(g, 1e-4); V[i] = Math.min(V[i], Math.max(3.2, Math.sqrt(2.6 * r))); }
    for (let i = P.length - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * 1.7 * (S[i + 1] - S[i])));
    return { P, S, V, total: S[S.length - 1] ?? 0, onde };
  }
  const noCaminho = (t, s) => { const S = t.S; let a = 0, b = S.length - 1; s = cl(s, 0, t.total); while (b - a > 1) { const m = a + b >> 1; if (S[m] <= s) a = m; else b = m; } const f = (s - S[a]) / (S[b] - S[a] || 1), p = t.P[a], q = t.P[b]; return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, a, f]; };
  function maisPerto(t, x, z, de = 0) { let m = 1e9, k = 0; for (let i = de; i < t.P.length; i += 2) { const e = hyp(t.P[i][0] - x, t.P[i][1] - z); if (e < m) { m = e; k = i; } } return [m, t.S[k], k]; }
  /** Ponto oficial perto do destino ou, na falta dele, a rua mais próxima. */
  function alvoDe(dest) {
    const p = pertoDe(dest.x, dest.z, 420)[0]; if (p) return { e: I.ruas[p.k], dir: p.sentido, s: p.s, x: p.x, z: p.z, ponto: p, nome: dest.nome };
    let m = null; for (const e of I.near(dest.x, dest.z)) { if (e.tipo > 2 || e.len < 24) continue; const q = I.projetar(e, dest.x, dest.z); if (!m || q.d < m.d) m = { ...q, e }; } return m && { e: m.e, dir: 0, s: cl(m.s, 12, m.e.len - 12), x: m.x, z: m.z, nome: dest.nome };
  }
  /** Linha completa: e0/dir0/s0 é a posição de saída; aproximar põe o ônibus rua acima. */
  function planejar(e0, dir0, s0, dest, { aproximar = 0, vao = 330, primeiro = null } = {}) {
    const t0 = performance.now(), alvo = alvoDe(dest); if (!alvo) return null; const s1 = dir0 > 0 ? s0 : e0.len - s0, r = caminho(e0, dir0, s1, alvo) ?? (alvo.dir ? caminho(e0, dir0, s1, { ...alvo, dir: 0 }) : null); if (!r) return null;
    const c = aproximar ? chegada(e0, dir0, s1, aproximar) : { r: [], ini: s1 }, trechos = [...c.r, ...r], [eu, du] = trechos[trechos.length - 1], ate = Math.min(eu.len, (du > 0 ? alvo.s : eu.len - alvo.s) + 4), longe = hyp(alvo.x - (e0.a.x + e0.b.x) / 2, alvo.z - e0.a.z) > 6000, junto = new Map(trechos.map(q => [q[0], q[1]]));
    const enc = PONTOS.filter(p => junto.get(I.ruas[p.k]) === p.sentido).map(p => ({ ...p, k0: I.ruas[p.k], p })); if (primeiro) enc.push({ ...primeiro, k0: e0, sentido: dir0, p: primeiro });
    const t = tracar(trechos, c.ini, ate, enc, longe), par = []; if (t.P.length < 8) return null;
    const sDe = p => { for (let i = 0; i < trechos.length; i++) if (trechos[i][0] === p.k0 && trechos[i][1] === p.sentido) { const [k, e, dir, a] = t.onde[i], s = (dir > 0 ? p.s : e.len - p.s) - a; if (s < 0) continue; return t.S[Math.min(t.S.length - 1, k + Math.round(s / PASSO))]; } return -1; };
    const s00 = primeiro ? sDe(enc[enc.length - 1]) : 0; if (primeiro) par.push({ s: s00 + 3.6, nome: primeiro.nome, x: primeiro.x, z: primeiro.z, p: primeiro });
    let ult = s00; for (const [s, q] of enc.filter(q => q.p !== primeiro).map(q => [sDe(q), q]).sort((a, b) => a[0] - b[0])) if (s - ult > (longe ? Math.max(vao, 1300) : vao) && t.total - s > 150) { par.push({ s: s + 3.6, nome: nomeDo(q.p), x: q.x, z: q.z, p: q.p }); ult = s; }
    // sem ponto no mapa por muito tempo: parada na própria rua, com o nome dela
    if (!longe) { const l = [...par.map(q => q.s), t.total - 1], nova = []; for (let i = 0; i < l.length; i++) { const a = i ? l[i - 1] : 0, v = l[i] - a, n = Math.floor(v / 620); if (!i && primeiro) continue; for (let j = 1; j <= n; j++) { let q = a + v * j / (n + 1), o = null, m = 1e9; t.onde.forEach((w, i) => { const c = t.S[Math.min(t.S.length - 1, w[0])], e = i + 1 < t.onde.length ? t.S[Math.min(t.S.length - 1, t.onde[i + 1][0])] : t.total, g = (c + e) / 2; if (e - c > 42 && !w[1].bridge && Math.abs(g - q) < m) { m = Math.abs(g - q); o = [g, w[1]]; } }); if (!o || m > 260 || nova.some(p => Math.abs(p.s - o[0]) < 200)) continue; q = o[0]; const f = noCaminho(t, q); nova.push({ s: q, nome: o[1].name || "Parada", x: f[0], z: f[1] }); } } par.push(...nova); par.sort((a, b) => a.s - b.s); }
    const f = noCaminho(t, t.total - 3); par.push({ s: t.total - 1, nome: dest.nome, x: alvo.ponto?.x ?? f[0], z: alvo.ponto?.z ?? f[1], p: alvo.ponto, fim: true });
    est.rotaMs = Math.round(performance.now() - t0); return { t, par, nome: dest.nome, ...linhaDe(dest.nome) };
  }

  // ---------------------------------------------------------------- o veículo na linha
  let d = null, T = null, K = null, linhas = [], viagem = null, serviço = null, relogio = 0, tAnt = 0, proxAmb = 9, painel = null, menu = null, ultimoCarro = null, marca = null;
  const chao = (x, z, y) => d.groundAt(x, z, y + 1.4);
  const direita = b => [-Math.cos(b.yaw), Math.sin(b.yaw)];
  const porta = (b, f = 3.9, l = 1.9) => { const q = direita(b); return [b.pos.x + Math.sin(b.yaw) * f + q[0] * l, b.pos.z + Math.cos(b.yaw) * f + q[1] * l]; };
  /** Letreiro de LED na frente, na porta e atrás. */
  function letreiro(b, cod, nome) {
    enxugar(b);
    if (b.vsPlaca) { b.chassis.remove(b.vsPlaca); b.vsPlaca.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); }
    const c = document.createElement("canvas"); c.width = 1024; c.height = 128; const g = c.getContext("2d"), txt = (cod + "  " + nome.replace(/ · .*/, m => /centro/i.test(m) ? "" : m)).toUpperCase(); g.fillStyle = "#0b0c0e"; g.fillRect(0, 0, 1024, 128); let f = 92; do g.font = `700 ${f}px "Barlow Condensed","Arial Narrow",Arial,sans-serif`; while (g.measureText(txt).width > 980 && --f > 30); g.fillStyle = "#ffb52b"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 512, 68);
    g.globalCompositeOperation = "destination-out"; g.globalCompositeOperation = "source-over"; g.fillStyle = "rgba(0,0,0,.33)"; for (let x = 0; x < 1024; x += 5) g.fillRect(x, 0, 1, 128); for (let y = 0; y < 128; y += 5) g.fillRect(0, y, 1024, 1);
    const m = new K.Basic({ map: K.texture(c) }), G = new T.Group(), L = b.t.L / 2, H = b.t.H; for (const [w, h, x, y, z, r] of [[1.7, .22, 0, H - .44, L + .03, 0], [1.3, .18, -(b.t.Wd / 2 + .02), H - .42, 2.2, -Math.PI / 2], [1.3, .18, b.t.Wd / 2 + .02, H - .42, 2.2, Math.PI / 2], [1.1, .16, 0, H - .32, -L - .05, Math.PI]]) { const q = new K.Mesh(new K.Plane(w, h), m); q.position.set(x, y, z); q.rotation.y = r; G.add(q); }
    b.chassis.add(G); b.vsPlaca = G;
  }
  /** Só a carroceria e as rodas fazem sombra; bancos, barras e gente lá dentro, não. */
  function enxugar(b) { if (b.vsLeve) return; b.vsLeve = true; const fica = new Set(); b.group.traverse(o => { if (!o.isMesh || !o.castShadow) return; o.geometry.boundingSphere ?? o.geometry.computeBoundingSphere(); const r = o.geometry.boundingSphere.radius * Math.max(...o.getWorldScale(new T.Vector3()).toArray()); if (r > 3 || b.wheels?.some(w => { let p = o; while (p && p !== w) p = p.parent; return !!p; })) fica.add(o); else o.castShadow = false; }); if (Array.isArray(b.shList)) b.shList = b.shList.filter(o => fica.has(o)); est.sombras = fica.size; }
  const semSombra = r => r.traverse(o => { o.castShadow = false; });
  function gente(b, n) {
    b.vsGente ??= []; const LUG = [[.75, 1.6], [-.75, -.4], [.75, -2.2], [-.75, -3.4]]; while (b.vsGente.length < Math.min(n, 4)) { const k = b.vsGente.length, a = K.makePerson(9100 + (gente.n = (gente.n ?? 0) + 1) * 31, { prop: true, female: k % 2 === 0 }), s = .8; a.root.scale.setScalar(s); a.root.position.set(LUG[k][0], 1.1 - .78 * s, LUG[k][1]); a.pose(.1, { mode: "sit", speed: 0 }); semSombra(a.root); b.chassis.add(a.root); b.vsGente.push(a); }
    while (b.vsGente.length > n) { const a = b.vsGente.pop(); b.chassis.remove(a.root); a.dispose?.(); }
  }
  function motorista(b, sim) { if (sim && !b.vsMotora) { const a = K.makePerson(9031, { prop: true, female: false, shirt: 0x9fc0dd, hat: "cap" }), q = b.t.seat; a.root.scale.setScalar(q.s); a.root.position.set(q.x, q.y - .78 * q.s, q.z); a.pose(.1, { mode: "sit", speed: 0 }); semSombra(a.root); b.chassis.add(a.root); b.vsMotora = a; } else if (!sim && b.vsMotora) { b.chassis.remove(b.vsMotora.root); b.vsMotora.dispose?.(); b.vsMotora = null; } }
  function porNaLinha(plano, op = {}) {
    const p = noCaminho(plano.t, 6), q = noCaminho(plano.t, 9), y = d.groundAt(p[0], p[1], I.height(p[0], p[1]) + 2), b = d.traffic.addCar("onibus", p[0], p[1], Math.atan2(q[0] - p[0], q[1] - p[1]), { color: plano.cor, persistent: true }); b.pos.y = y;
    const l = { b, plano, s: 6, v: 7, k: 0, espera: 0, preso: 0, lot: 1 + Math.floor(Math.random() * 3), nasceu: relogio, ...op }; b.driver = "linha"; b.vsLinha = l; const dano = b.addDamage; b.addDamage = () => { }; l.soltar = () => { delete b.update; b.addDamage = dano; b.vsLinha = null; motorista(b, false); };
    b.update = dt => andar(l, dt); motorista(b, true); gente(b, l.lot); letreiro(b, plano.cod, plano.nome); linhas.push(l); est.linhas++; return l;
  }
  function andar(l, dt) {
    const { b, plano } = l, t = plano.t, par = plano.par[l.k], M = 3.1, ia = l.v;
    if (l.espera > 0) { l.espera -= dt; l.v = 0; if (l.espera <= 0) { l.k++; l.pediu = false; if (par?.fim) { l.fim = true; l.espera = 1e9; } } }
    else {
      const falta = par ? par.s - (l.s + 2.2) : 1e9, i = noCaminho(t, l.s + M)[2]; let alvo = Math.min(t.V[i], falta > 0 ? Math.sqrt(2 * 1.5 * falta) + .25 : 0), freia = false;
      // quem está na frente: carros e gente na faixa
      const sx = Math.sin(b.yaw), cz = Math.cos(b.yaw), vê = (x, z, r, larg, meu) => { const u = x - b.pos.x, w = z - b.pos.z, f = u * sx + w * cz, a = Math.abs(u * -cz + w * sx); if (f <= 0 || f > 14 + ia * 2 + r || a > 1.25 + larg) return; const g = f - b.t.L / 2 - r; const q = Math.max(0, (g - 1.8) * .9); if (q < alvo) { alvo = q; freia = true; l.meu = meu; } };
      if (l.preso < 7) { for (const c of d.traffic.cars) if (c !== b && !c.sunk && Math.abs(c.pos.y - b.pos.y) < 3) vê(c.pos.x, c.pos.z, c.t.L / 2, c.t.Wd / 2, c.driver === "player"); } if (d.player.mode === "foot" && Math.abs(d.player.pos.y - b.pos.y) < 2) vê(d.player.pos.x, d.player.pos.z, .5, .5, true);
      l.preso = freia && ia < .5 ? l.preso + dt : ia > 3 ? Math.max(0, l.preso - dt * .8) : l.preso;
      l.v += cl(alvo - l.v, -4.6 * dt, 1.7 * dt); l.v = Math.max(0, l.v); l.s += l.v * dt; b.braking = alvo < l.v - .3 || l.v < .1;
      if (par && falta < .45 && l.v < .9) { l.v = 0; l.espera = par.fim ? 9 : viagem?.l === l && !l.pediu ? 4.5 : l.chamado && l.k === 0 ? 40 : 6; l.parou = par; l.troca = false; }
      else if (par && !par.fim && !(l.chamado && l.k === 0) && !l.pediu && falta < 32 && falta > 26 && !querem(par, l)) { l.k++; }
    }
    const A = noCaminho(t, l.s + M), B = noCaminho(t, l.s - M), sx = A[0] - B[0], sz = A[1] - B[1], yaw = Math.atan2(sx, sz), px = (A[0] + B[0]) / 2, pz = (A[1] + B[1]) / 2, r = 1 - Math.exp(-dt * 14), ya = chao(A[0], A[1], b.pos.y), yb = chao(B[0], B[1], b.pos.y);
    let g = Math.atan2(Math.sin(yaw - b.yaw), Math.cos(yaw - b.yaw)); b.pos.x = px; b.pos.z = pz; b.pos.y += ((ya + yb) / 2 - b.pos.y) * r; b.yaw += g * Math.min(1, dt * 12); b.vx = Math.sin(b.yaw) * l.v; b.vz = Math.cos(b.yaw) * l.v; b.vy = 0; b.yawRate = 0; b.vf = b.speed = l.v; b.onGround = true; b.sunk = 0; b.slip = 0; b.pitch += (-Math.atan2(ya - yb, 2 * M) - b.pitch) * r; b.roll = 0; b.sP = cl((ia - l.v) / Math.max(dt, .001) * .004, -.03, .03) * .3 + (b.sP || 0) * .7; b.sR = 0; b.spin += l.v / b.t.wr * dt;
    const D = noCaminho(t, l.s + M + 4), dd = Math.atan2(D[0] - A[0], D[1] - A[1]) - b.yaw; b.steer += (cl(-Math.atan2(Math.sin(dd), Math.cos(dd)), -.5, .5) - b.steer) * Math.min(1, dt * 5); b.sync();
  }
  /** O ônibus só encosta onde alguém quer subir ou descer. */
  function querem(par, l) { if (viagem?.l === l) return par.quer ??= Math.random() < .3; const p = d.player.pos; if (hyp(par.x - p.x, par.z - p.z) < 14 && d.player.mode === "foot") return true; return par.quer ??= Math.random() < .55; }
  function tirar(l) { const i = linhas.indexOf(l); if (i >= 0) linhas.splice(i, 1); gente(l.b, 0); l.soltar(); if (d.traffic.cars.includes(l.b)) d.traffic.removeCar(l.b); }

  // ---------------------------------------------------------------- chamar, embarcar, descer
  /** De onde se espera: o ponto oficial mais perto ou a beira da rua. */
  function pontoDaqui(p) {
    const q = pertoDe(p.x, p.z, 30)[0]; if (q) return { ...q, nome: nomeDo(q), p: q };
    let m = null; for (const e of I.near(p.x, p.z)) { if (e.tipo > 2 || e.len < 30 || e.bridge) continue; const r = I.projetar(e, p.x, p.z); if (!m || r.d < m.d) m = { ...r, e }; } if (!m || m.d > 45) return null;
    const lado = (p.x - m.x) * -m.dz + (p.z - m.z) * m.dx >= 0 ? 1 : -1, dir = m.e.oneway || lado, s = cl(m.s, 13, m.e.len - 13), [x, z, dx, dz] = I.noEixo(m.e, s); return { k: I.ruas.indexOf(m.e), sentido: dir, s, x: x - dz * lado * (m.e.w / 2 + 1.5), z: z + dx * lado * (m.e.w / 2 + 1.5), nome: m.e.name || "Terminal" };
  }
  function chamar(dest, ponto) {
    const e = I.ruas[ponto.k], antes = linhas.find(l => l.chamado && !viagem); if (antes) tirar(antes); for (const l of linhas.slice()) if (l.solto && hyp(l.b.pos.x - ponto.x, l.b.pos.z - ponto.z) < 170) tirar(l);
    let plano = planejar(e, ponto.sentido, ponto.s, dest, { aproximar: 150, primeiro: ponto }); if (!plano && !e.oneway) plano = planejar(e, -ponto.sentido, ponto.s, dest, { aproximar: 150, primeiro: { ...ponto, sentido: -ponto.sentido } });
    if (!plano) { d.hud()?.msg("Nenhuma linha sai daqui para <b>" + dest.nome + "</b>. Tente o ponto do outro lado da rua.", 3.5); return null; }
    const l = porNaLinha(plano, { chamado: true, dest }); est.chamados++; d.hud()?.msg("O <b>" + plano.cod + " · " + dest.nome + "</b> já vem vindo. Espere no ponto.", 4); return l;
  }
  function embarcar(l) {
    const g = K.save, b = l.b; if (viagem || !b || g.money < TARIFA) { d.hud()?.msg("Saldo insuficiente para a passagem.", 2.4); return; } g.money -= TARIFA; K.saveProfile?.(); est.embarques++; l.solto = false; l.chamado = true; if (l.k === 0) l.espera = Math.min(l.espera, 2.2); else l.espera = Math.min(l.espera, 2.2);
    b.special.crewSeat = { x: -.62, y: 1.12, z: 2.4, s: .8 }; viagem = { l, cabine: b.special.roadCabin }; b.special.roadCabin = null; d.seat(b); d.player.cabinEntry = null; b.driver = "player"; d.camS.yaw = b.yaw; d.hud()?.msg("Você embarcou no <b>" + l.plano.cod + " · " + l.plano.nome + "</b>.<br><b>E</b> pede parada · <b>B</b> pula até o próximo ponto", 5);
  }
  function descer() {
    const { l, cabine } = viagem, b = l.b, onde = l.parou?.nome; viagem = null; d.exitCar(); delete b.special.crewSeat; b.special.roadCabin = cabine; b.driver = "linha"; d.player.lastCar = null; const q = porta(b, 3.4, 2.5), y = chao(q[0], q[1], b.pos.y); d.player.pos.set(q[0], y, q[1]); d.player.vel.set(0, 0, 0); d.player.onGround = true; l.chamado = false; l.solto = true; if (l.espera < 1e6) l.espera = Math.max(l.espera, 2.5); est.descidas++; d.hud()?.msg("Você desceu em <b>" + (onde ?? l.plano.nome) + "</b>.", 3.4);
  }
  function pular() { const l = viagem?.l; if (!l || l.espera > 0) return; const par = l.plano.par[l.k]; if (!par) return; l.pediu = true; if (par.s - l.s < 90) return; l.s = Math.max(l.s, par.s - 60); l.v = 9; const a = noCaminho(l.plano.t, l.s), c = noCaminho(l.plano.t, l.s + 3); l.b.pos.set(a[0], I.height(a[0], a[1]) + .4, a[1]); l.b.pos.y = d.groundAt(a[0], a[1], l.b.pos.y + 2); l.b.yaw = Math.atan2(c[0] - a[0], c[1] - a[1]); d.camS.yaw = l.b.yaw; I.foco && (I.foco.x = a[0], I.foco.z = a[1]); }

  // ---------------------------------------------------------------- quem joga dirige a linha
  function assumir(dest) {
    const b = d.player.car; if (!b) return; const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw); let m = null; for (const e of I.near(b.pos.x, b.pos.z)) { if (e.tipo > 2 || e.len < 12) continue; const r = I.projetar(e, b.pos.x, b.pos.z); for (const dir of [1, -1]) { if (!pode(e, dir)) continue; const v = r.d - (r.dx * fx + r.dz * fz) * dir * 9; if (!m || v < m.v) m = { ...r, v, e, dir }; } }
    const plano = m && planejar(m.e, m.dir, cl(m.s, 1, m.e.len - 1), dest, { vao: 420 }); if (!plano) { d.hud()?.msg("Não achei caminho até <b>" + dest.nome + "</b> daqui.", 3); return; }
    if (plano.par.length > 9) { const n = plano.par.length, f = plano.par[n - 1]; plano.par = [...plano.par.slice(0, n - 1).filter((q, i) => i % Math.ceil((n - 1) / 8) === 0), f]; }
    serviço = { b, plano, k: 0, t: 0, ganho: 0, lot: 0, dano: b.damage }; letreiro(b, plano.cod, plano.nome); gente(b, 0); mirar(); d.hud()?.msg("Linha <b>" + plano.cod + " · " + plano.nome + "</b>: " + plano.par.length + " paradas.<br>Encoste no círculo azul e espere o pessoal subir.", 6);
  }
  function mirar() { const p = serviço?.plano.par[serviço.k]; if (!p) { d.hud()?.setWaypoint?.(null); return; } const q = noCaminho(serviço.plano.t, p.s - 3); serviço.x = q[0]; serviço.z = q[1]; d.hud()?.setWaypoint?.({ x: q[0], z: q[1] }); }
  function largar(txt) { if (!serviço) return; const { b } = serviço; serviço = null; gente(b, 0); d.hud()?.setWaypoint?.(null); if (marca) marca.visible = false; if (txt) d.hud()?.msg(txt, 4.5); }
  function servir(dt) {
    const s = serviço, b = s.b, p = s.plano.par[s.k]; if (d.player.car !== b) { s.fora = (s.fora ?? 0) + dt; if (s.fora > 25 || b.sunk || b.dead) largar("Você largou a linha. Os passageiros foram a pé."); return; } s.fora = 0;
    if (b.damage > s.dano + .04) { s.dano = b.damage; if (s.lot) d.hud()?.say(b.pos, um(F.susto), 2.4); }
    if (!marca) { marca = new T.Mesh(new T.Torus(4.2, .16, 8, 40), new T.BasicMaterial({ color: 0x3f8fe0, transparent: true, opacity: .85, depthWrite: false })); marca.rotation.x = -Math.PI / 2; d.scene.add(marca); }
    marca.visible = true; marca.position.set(s.x, chao(s.x, s.z, b.pos.y + 1) + .3, s.z); const l = hyp(b.pos.x - s.x, b.pos.z - s.z); if (l < 9 && b.speed < 2.6 && !(d.player.throttle > 0)) b.vx = b.vz = 0;      // freio de estacionamento: não escorre na ladeira
    if (l > 9 || hyp(b.vx, b.vz) > .8) { s.t = 0; return; }
    if (!s.t) { s.sobem = p.fim ? 0 : 1 + Math.floor(Math.random() * 4); s.descem = p.fim ? s.lot : Math.min(s.lot, Math.floor(Math.random() * 3)); trocar(b, p, s.sobem, s.descem); } s.t += dt; if (s.t < 4.2) return;
    s.t = 0; s.lot += s.sobem - s.descem; s.ganho += s.sobem * TARIFA; K.save.money += s.sobem * TARIFA; est.passageiros += s.sobem; gente(b, s.lot); if (s.sobem) d.hud()?.msg("<b>+" + s.sobem + "</b> passageiro" + (s.sobem > 1 ? "s" : "") + " · R$ " + (s.sobem * TARIFA).toFixed(2).replace(".", ",") + " · a bordo: " + s.lot, 2.8); s.k++;
    if (p.fim) { const extra = 60 + s.plano.par.length * 20; K.save.money += extra; K.saveProfile?.(); est.completas = (est.completas ?? 0) + 1; largar("Fim da linha! Passagens R$ " + s.ganho.toFixed(2).replace(".", ",") + " + bônus <b>R$ " + extra + "</b>.<br><b>B</b> assume outra linha."); } else mirar();
  }

  // ---------------------------------------------------------------- gente nos pontos
  const vagos = { m: [], f: [] }; let povo = [], proxPovo = 0;
  function pessoa(x, z, y, giro) { const sx = Math.random() < .55 ? "f" : "m"; let g = vagos[sx].pop(); if (!g) { const k = 9400 + (pessoa.n = (pessoa.n ?? 0) + 1) * 7; g = K.makePerson(k, { female: sx === "f", dress: false }); d.scene.add(g.root); } g.root.visible = true; g.root.position.set(x, y, z); g.root.rotation.set(0, giro, 0); const a = { g, sx, pos: g.root.position, giro, t: 0, est: "espera" }; povo.push(a); return a; }
  function some(a) { a.g.root.visible = false; vagos[a.sx].push(a.g); povo.splice(povo.indexOf(a), 1); }
  function trocar(b, par, sobem, descem) {
    let n = 0; for (const a of povo) if (n < sobem && a.est === "espera" && hyp(a.pos.x - b.pos.x, a.pos.z - b.pos.z) < 26) { a.est = "sobe"; a.b = b; a.atraso = n++ * .7; }
    for (; n < Math.min(sobem, 3); n++) { const q = porta(b, 3.9, 4.5 + n), a = pessoa(q[0], q[1], chao(q[0], q[1], b.pos.y), b.yaw); a.est = "sobe"; a.b = b; a.atraso = n * .7; } if (sobem) { const q = porta(b); d.hud()?.say({ x: q[0], y: b.pos.y, z: q[1] }, um(b === d.player.car && !viagem && (K.save.char ?? "dudunews") === "dudunews" && Math.random() < .5 ? F.dudu : F.sobe), 2.6); }
    for (let i = 0; i < Math.min(descem, 2); i++) { const q = porta(b, -.4, 1.7), a = pessoa(q[0], q[1], chao(q[0], q[1], b.pos.y), b.yaw); a.est = "sai"; a.atraso = i * .8; const r = direita(b), u = Math.random() < .5 ? 1 : -1; a.x = q[0] + r[0] * 2.2 + Math.sin(b.yaw) * 14 * u; a.z = q[1] + r[1] * 2.2 + Math.cos(b.yaw) * 14 * u; if (!i) d.hud()?.say(a.pos, um(F.desce), 2.4); }
  }
  function povoar(dt) {
    const p = d.player.pos; if (relogio > proxPovo) { proxPovo = relogio + 1.2; if (!d.indoor && povo.filter(a => a.est === "espera").length < 3) for (const q of pertoDe(p.x, p.z, 75)) { if (hyp(q.x - p.x, q.z - p.z) < 22 || povo.some(a => a.ponto === q.i) || q.i * 7 % 10 < 3) continue; const [, , dx, dz] = I.noEixo(I.ruas[q.k], q.s), n = [dz * q.lado, -dx * q.lado], y = d.groundAt(q.x, q.z, I.height(q.x, q.z) + 1.2), u = (Math.random() - .5) * 2.4, a = pessoa(q.x + dx * u + n[0] * .1, q.z + dz * u + n[1] * .1, y, Math.atan2(n[0], n[1]) + (Math.random() - .5)); a.ponto = q.i; break; } }
    for (const a of povo.slice()) {
      const l = hyp(a.pos.x - p.x, a.pos.z - p.z); a.t += dt; a.g.setVisualDistance?.(l); if (l > 110) { some(a); continue; } if (a.atraso > 0) { a.atraso -= dt; a.g.pose(dt, { mode: "idle", speed: 0 }); continue; }
      let x, z; if (a.est === "sobe") { if (!d.traffic.cars.includes(a.b)) { a.est = "sai"; a.x = a.pos.x + 9; a.z = a.pos.z; continue; } [x, z] = porta(a.b, 3.9, 1.35); } else if (a.est === "sai") { x = a.x; z = a.z; } else { a.g.pose(dt, { mode: "idle", speed: 0 }); continue; }
      const dx = x - a.pos.x, dz = z - a.pos.z, e = hyp(dx, dz); if (e < .5 || a.t > 40) { some(a); continue; } const v = a.est === "sobe" ? 2.2 : 1.5, k = Math.min(e, v * dt); a.pos.x += dx / e * k; a.pos.z += dz / e * k; a.pos.y += (chao(a.pos.x, a.pos.z, a.pos.y) - a.pos.y) * Math.min(1, dt * 10); const al = Math.atan2(dx, dz); a.giro += Math.atan2(Math.sin(al - a.giro), Math.cos(al - a.giro)) * Math.min(1, dt * 8); a.g.root.rotation.y = a.giro; a.g.pose(dt, { mode: "walk", speed: v });
    }
  }

  // ---------------------------------------------------------------- ônibus parados que dá para dirigir
  const GARAGEM = []; let proxGar = 0;
  function montarGaragem() {
    const c = window.VSCentro; for (const [nome, u, v] of [["Paradão da Primeiro de Março", 43, 4.7], ["Rodoviária antiga", 14, 12.2]]) { const r = c?.lugares.find(q => q.nome === nome); if (!r) continue; const a = c.mundo(r.q, u, v), b = c.mundo(r.q, u + 1, v); GARAGEM.push({ x: a[0] + OX, z: a[1], yaw: Math.atan2(b[0] - a[0], b[1] - a[1]), cor: nome[0] === "P" ? 0xf08a1d : 0xf4f3ec }); }
    for (const q of I.destinos) { if (!/^(Tramandaí · Centro|São Leopoldo · Centro|Campo Bom · Largo|Ivoti · Centro|Estância Velha|Santo Afonso|Canudos|Imbé)/.test(q.nome)) continue; const p = pertoDe(q.x, q.z, 700).find(p => I.ruas[p.k].w >= 7 && !I.ruas[p.k].bridge && I.ruas[p.k].len > 40); if (!p) continue; const e = I.ruas[p.k], s = cl(p.sentido > 0 ? p.s : e.len - p.s, 10, e.len - 10), a = I.faixa(e, p.sentido, s, e.w / 2 - 1.2), r = rumo(e, p.sentido, s); GARAGEM.push({ x: a.x, z: a.z, yaw: Math.atan2(r[0], r[1]), cor: linhaDe(q.nome).cor }); }
  }
  function garagem() {
    if (relogio < proxGar) return; proxGar = relogio + 1; const p = d.player.pos; for (const g of GARAGEM) {
      const e = hyp(g.x - p.x, g.z - p.z); if (g.v && !d.traffic.cars.includes(g.v)) g.v = null; if (g.v && g.v !== d.player.car && hyp(g.v.pos.x - g.x, g.v.pos.z - g.z) > 25) { g.v.persistent = false; g.v = null; g.espera = relogio + 40; } if (g.v && e > 330 && g.v !== d.player.car) { d.traffic.removeCar(g.v); g.v = null; }
      if (!g.v && e < 200 && !(g.espera > relogio) && !d.traffic.cars.some(c => hyp(c.pos.x - g.x, c.pos.z - g.z) < 9)) { g.v = d.traffic.addCar("onibus", g.x, g.z, g.yaw, { color: g.cor, persistent: true }); g.v.pos.y = d.groundAt(g.x, g.z, I.height(g.x, g.z) + 2); g.v.sync(); letreiro(g.v, "RESERVADO", ""); }
    }
  }
  function passeando() {
    if (relogio < proxAmb) return; proxAmb = relogio + 6; const p = d.player.pos; if (linhas.some(l => l.solto) || viagem || serviço || d.indoor || I.fila > 6 || !(d.player.mode === "foot" || d.player.mode === "car")) return;
    for (const q of pertoDe(p.x, p.z, 170).filter(q => hyp(q.x - p.x, q.z - p.z) > 25).slice(0, 6).sort(() => Math.random() - .5).slice(0, 1)) { const dest = um(I.destinos.filter(o => { const e = hyp(o.x - q.x, o.z - q.z); return e > 900 && e < 5200; })); if (!dest) return; const pl = planejar(I.ruas[q.k], q.sentido, q.s, dest, { aproximar: 170, primeiro: { ...q, nome: nomeDo(q), p: q } }); if (!pl) continue; const a = noCaminho(pl.t, 6); if (hyp(a[0] - p.x, a[1] - p.z) < 95) continue; porNaLinha(pl, { solto: true }); est.ambiente++; proxAmb = relogio + 60; return; }
  }

  // ---------------------------------------------------------------- tela: painel da viagem e escolha da linha
  const CSS = "position:fixed;z-index:41;font-family:'Barlow Condensed','Arial Narrow',Arial,sans-serif;color:#f6f3ea;background:rgba(13,20,30,.88);border:1px solid rgba(255,255,255,.16);border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.4);";
  let textoPainel = "";
  function mostrar(html) { if (html === textoPainel) return; textoPainel = html; if (!painel) { painel = document.createElement("div"); painel.setAttribute("role", "status"); painel.style.cssText = CSS + "left:50%;top:14px;transform:translateX(-50%);padding:9px 18px;font-size:19px;line-height:1.25;text-align:center;pointer-events:none;max-width:min(620px,60vw)"; document.body.appendChild(painel); } painel.style.display = html ? "block" : "none"; painel.innerHTML = html; }
  const led = (c, n) => "<b style='color:#ffb52b;letter-spacing:.04em'>" + c + " · " + n + "</b>";
  function atualizarPainel() {
    if (viagem) { const l = viagem.l, p = l.plano.par[l.k], q = l.espera > 0; mostrar(led(l.plano.cod, l.plano.nome) + "<br>" + (q ? "Parado em <b>" + (l.parou?.nome ?? "") + "</b> · <b>E</b> desce" : "Próximo ponto: <b>" + (p?.nome ?? l.plano.nome) + "</b> · " + Math.max(0, Math.round((p?.s ?? 0) - l.s) / 10 | 0) * 10 + " m<br><span style='opacity:.85'>" + (l.pediu ? "Parada solicitada" : "<b>E</b> pede parada") + " · <b>B</b> pula até o ponto</span>")); }
    else if (serviço) { const s = serviço, p = s.plano.par[s.k]; mostrar(led(s.plano.cod, s.plano.nome) + "<br>Parada " + (s.k + 1) + " de " + s.plano.par.length + ": <b>" + p.nome + "</b><br><span style='opacity:.85'>a bordo " + s.lot + " · R$ " + s.ganho.toFixed(2).replace(".", ",") + " · <b>B</b> encerra a linha" + (s.t ? " · <b style='color:#8fd18f'>embarcando…</b>" : "") + "</span>"); }
    else mostrar("");
  }
  function opcoes() {
    const p = d.player.pos, mar = p.z > 19000, l = I.destinos.filter(q => !/túnel|Núcleo|Rua Grande|Parque do CEI/.test(q.nome)).map(q => ({ ...q, e: hyp(q.x - p.x, q.z - p.z) })).filter(q => q.e > 500), aqui = l.filter(q => q.z > 19000 === mar).sort((a, b) => a.e - b.e), fora = mar ? l.find(q => /Praça do Imigrante/.test(q.nome)) : l.find(q => /Tramandaí · Centro/.test(q.nome));
    const longe = ["São Leopoldo · Centro", "Sapucaia do Sul · Centro", "Campo Bom · Largo Irmãos Vetter", "Ivoti · Centro", "Estância Velha"].map(n => aqui.find(q => q.nome === n)).filter(Boolean), r = []; for (const q of [...aqui.slice(0, mar ? 6 : 4), ...longe, ...aqui.slice(4)]) if (!r.includes(q) && r.length < 9) r.push(q); if (fora) r.push(fora); return r;
  }
  function escolher(titulo, usar) {
    fecharMenu(); const l = opcoes(); menu = { l, usar, el: document.createElement("div") }; const el = menu.el; el.setAttribute("role", "dialog"); el.style.cssText = CSS + "left:50%;top:50%;transform:translate(-50%,-50%);padding:16px 20px;font-size:21px;min-width:min(430px,86vw)";
    el.innerHTML = "<div style='font-size:24px;font-weight:700;margin-bottom:8px'>" + titulo + "</div>" + l.map((q, i) => { const c = linhaDe(q.nome); return "<button data-i='" + i + "' style='display:flex;gap:10px;width:100%;align-items:baseline;background:rgba(255,255,255,.06);color:inherit;border:0;border-radius:7px;margin:4px 0;padding:6px 10px;font:inherit;text-align:left;cursor:pointer'><kbd>" + (i + 1) + "</kbd><b style='color:#ffb52b;min-width:88px'>" + c.cod + "</b><span style='flex:1'>" + q.nome + "</span><span style='opacity:.7'>" + (q.e / 1000).toFixed(1).replace(".", ",") + " km</span></button>"; }).join("") + "<div style='opacity:.75;font-size:17px;margin-top:8px'>Tecla do número escolhe · <b>E</b> fecha</div>";
    el.addEventListener("click", ev => { const b = ev.target.closest("button"); if (b) decidir(+b.dataset.i); }); document.body.appendChild(el);
  }
  function fecharMenu() { menu?.el.remove(); menu = null; }
  function decidir(i) { const m = menu, q = m?.l[i]; if (!q) return; fecharMenu(); try { m.usar(q); } catch (e) { est.erro = String(e.stack ?? e).slice(0, 500); } }
  function tecla(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || !d || d.state !== "play") return; const para = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (menu) { const n = /^(Digit|Numpad)([1-9])$/.exec(e.code); if (n) { para(); if (!e.repeat) decidir(+n[2] - 1); } else if (/^(KeyE|Escape|KeyB)$/.test(e.code)) { para(); if (!e.repeat) fecharMenu(); } return; }
    if (e.code !== "KeyB" || e.repeat) return; if (viagem) pular(); else if (serviço && d.player.car === serviço.b) largar("Linha encerrada."); else if (d.player.mode === "car" && d.player.car?.key === "onibus") escolher("Assumir qual linha?", assumir);
  }

  // ---------------------------------------------------------------- pontos de ação e quadro
  function pontos(p) {
    if (!d || d.player.mode !== "foot" || menu) return []; const r = [];
    for (const l of linhas) { if (!(l.espera > 0) || l.fim || l.parou?.fim) continue; const q = porta(l.b, 3.6, 2); if (hyp(q[0] - p.x, q[1] - p.z) < 7 && Math.abs(p.y - l.b.pos.y) < 2.4) r.push({ x: p.x, y: p.y, z: p.z, range: 4, rise: 3, label: "Embarcar · " + l.plano.cod + " " + l.plano.nome + " · R$ 5,50", use: () => { if (l.espera > 0 && linhas.includes(l)) embarcar(l); } }); }
    if (r.length) return r; if (linhas.some(l => l.chamado && !l.fim && hyp(l.b.pos.x - p.x, l.b.pos.z - p.z) < 260)) return r;
    const q = pertoDe(p.x, p.z, 5)[0]; if (q) r.push({ x: q.x, y: p.y, z: q.z, range: 4.6, rise: 3, label: "Pegar o ônibus · " + nomeDo(q), use: () => abrirPonto() }); return r;
  }
  function abrirPonto() { const p = pontoDaqui(d.player.pos); if (!p) { d.hud()?.msg("Não passa ônibus por aqui.", 2.4); return; } escolher("Para onde? · R$ 5,50", q => chamar(q, p)); }
  function noCarro() { if (!viagem) return null; const l = viagem.l; return l.espera > 0 && l.v < .2 ? { label: "Descer · " + (l.parou?.nome ?? l.plano.nome), use: descer } : l.pediu ? { label: "Parada solicitada", use: () => { } } : { label: "Pedir parada", use: () => { l.pediu = true; d.hud()?.msg("Parada solicitada: <b>" + (l.plano.par[l.k]?.nome ?? "") + "</b>.", 2.6); } }; }
  function quadro() {
    const t = performance.now(), dt = Math.min(.05, (t - tAnt) / 1000); tAnt = t; if (d.state !== "play") { if (menu) fecharMenu(); return; } relogio += dt; const p = d.player; if (p.pos.x < 1e4) { if (viagem) viagem = null; return; }
    if (menu && (p.mode !== "foot" && p.mode !== "car" || p.vel && hyp(p.vel.x, p.vel.z) > 3)) fecharMenu();
    if (viagem && p.car !== viagem.l.b) { const { l, cabine } = viagem; viagem = null; delete l.b.special.crewSeat; l.b.special.roadCabin = cabine; l.b.driver = "linha"; l.solto = true; }     // saiu por outro caminho (hospital, mapa, prisão)
    if (p.car !== ultimoCarro) { ultimoCarro = p.car; if (p.car?.key === "onibus" && !viagem) { const l = p.car.vsLinha; if (l) { linhas.splice(linhas.indexOf(l), 1); l.soltar(); p.car.driver = "player"; gente(p.car, 0); } if (serviço?.b !== p.car) setTimeout(() => { if (d.player.car?.key === "onibus" && !viagem && !serviço) d.hud()?.msg("<b>B</b> assume uma linha de ônibus: leve passageiros e receba a passagem.", 5); }, 1300); } }
    for (const l of linhas.slice()) {
      const e = hyp(l.b.pos.x - p.pos.x, l.b.pos.z - p.pos.z); if (viagem?.l !== l && (e > (l.chamado ? 700 : 430) || l.fim && e > 60 || !d.traffic.cars.includes(l.b))) { tirar(l); continue; }
      if (l.espera > 0 && !l.troca && l.parou && e < 90) { l.troca = true; const s = l.parou.fim ? 0 : Math.random() * 3 | 0, q = l.parou.fim ? Math.min(2, l.lot) : Math.random() * 2 | 0; trocar(l.b, l.parou, s, q); l.lot = cl(l.lot + s - q, 0, 4); gente(l.b, l.lot); }
      for (const a of [l.b.vsMotora, ...l.b.vsGente ?? []]) if (a) a.root.visible = e < 45;
      if (l.b.vsMotora && e < 40) for (const a of [l.b.vsMotora]) a.pose(dt, { mode: "sit", speed: 0 });
    }
    if (serviço) servir(dt); povoar(dt); garagem(); passeando(); atualizarPainel();
  }
  const espera = setInterval(() => {
    const g = window.__mtaDebug; if (!g?.scene || !g.camera || !g.T3 || !window.MTACidadeKit?.world?.makePerson || !g.world?.locations) return; clearInterval(espera); d = g; T = g.T3; K = window.MTACidadeKit.world; montarGaragem();
    const loc = g.world.locations; g.world.locations = Object.create(loc, { inCar: { value: () => noCarro() ?? loc.inCar() } });
    window.addEventListener("keydown", tecla, true); const antes = g.scene.onBeforeRender; let visto = -1; g.scene.onBeforeRender = function (r, s, cam) { antes?.apply(this, arguments); if (cam !== d.camera || visto === r.info.render.frame) return; visto = r.info.render.frame; try { quadro(); } catch (e) { est.erro = String(e.stack ?? e).slice(0, 500); } };
  }, 300);
  return Object.freeze({ est, limpo, PONTOS, pontos, abrirPonto, chamar, planejar, pontoDaqui, embarcar, descer, pular, assumir, opcoes, GARAGEM, linhas: () => linhas, povo: () => povo, get viagem() { return viagem; }, get servico() { return serviço; }, get menu() { return !!menu; }, decidir });
})();
