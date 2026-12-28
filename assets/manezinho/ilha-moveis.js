/* Floripa TA — mobiliário das ruas: semáforos que o trânsito respeita, pontos de ônibus, placas, lixeiras, bueiros e lombofaixas.
   Semáforos, pontos e lombofaixas vêm do OSM (ilha/moveis.js); placas, lixeiras e bueiros saem do próprio traçado das ruas.
   Tudo é instanciado em volta do jogador: um desenho por tipo. Placa e lixeira caem quando um carro bate. */
window.MTAIlhaMoveis = (() => {
  "use strict";
  const D = window.MTAIlhaMoveisDados ?? { sinais: [], onibus: [], lombadas: [] }, OX = 20000, RAIO = 230;
  const est = { sinais: 0, itens: 0, caidos: 0, msMax: 0, erros: 0, paradas: 0 };
  let d = null, I = null, T = null, L = null, Inst = null, raiz = null, mat = null, matLuz = null, matVidro = null;
  const CEL = 160, ck = (x, z) => Math.floor(x / CEL) + "_" + Math.floor(z / CEL), sorte = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  function emGrade(l) { const g = new Map(); for (const q of l) { const c = ck(q.x, q.z); (g.get(c) ?? g.set(c, []).get(c)).push(q); } return g; }
  function* perto(g, x, z, r) { for (let i = Math.floor((x - r) / CEL); i <= Math.floor((x + r) / CEL); i++) for (let j = Math.floor((z - r) / CEL); j <= Math.floor((z + r) / CEL); j++) yield* g.get(i + "_" + j) ?? []; }
  const sinais = D.sinais.map(([x, z, dx, dz, esq, dir, grupo, fase], k) => ({ k, x: x + OX, z, dx, dz, esq, dir, grupo, fase }));
  const gSinais = emGrade(sinais), gOnibus = emGrade(D.onibus.map(([x, z, nx, nz, abrigo, nome], k) => ({ k, x: x + OX, z, nx, nz, abrigo, nome }))), gLomb = emGrade(D.lombadas.map(([x, z, dx, dz, w], k) => ({ k, x: x + OX, z, dx, dz, w })));

  // ---------------------------------------------------------------- semáforo: verde 15 s, amarelo 3 s, vermelho geral 1,5 s; de madrugada pisca
  const VERDE = 15, AMARELO = 3, FASE = VERDE + AMARELO + 1.5;
  /** 0 verde, 1 amarelo, 2 vermelho, 3 amarelo piscante. */
  function cor(s, t = performance.now() / 1000) {
    const h = d?.hours ?? 12;
    if (h >= 23.5 || h < 5) return 3;
    const q = (t + s.grupo * 7.3) % (FASE * 2) - s.fase * FASE;
    return q < 0 || q >= FASE ? 2 : q < VERDE ? 0 : q < VERDE + AMARELO ? 1 : 2;
  }
  /** Velocidade máxima deste carro por causa de semáforo fechado ou lombofaixa. */
  function limite(c) {
    const hx = Math.sin(c.yaw), hz = Math.cos(c.yaw), x = c.pos.x, z = c.pos.z, v = c.speed, meio = c.t.L / 2;
    let m = 99;
    for (const s of perto(gSinais, x, z, 46)) {
      if (s.dx * hx + s.dz * hz < .72) continue;
      const a = s.x - x, b = s.z - z, frente = a * s.dx + b * s.dz - meio, lado = a * s.dz - b * s.dx;
      if (frente < -1.2 || frente > 44 || lado < -s.esq - .4 || lado > s.dir + .4) continue;
      const q = cor(s);
      if (q === 0 || q === 3 || q === 1 && frente < v * v / 9) continue;
      m = Math.min(m, Math.max(0, (frente - .7) * .9));
      if (frente < 3) est.paradas++;
    }
    for (const l of perto(gLomb, x, z, 20)) { const a = l.x - x, b = l.z - z, f = Math.abs(a * hx + b * hz); if (f < 16 && Math.abs(a * hz - b * hx) < l.w + 1) m = Math.min(m, 4.5 + f * .35); }
    return m;
  }

  // ---------------------------------------------------------------- formas: +x é o sentido de quem dirige, +z a direita dele
  const lin = h => [16, 8, 0].map(s => { const v = (h >> s & 255) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  const POSTE = 0x8f9599, PRETO = 0x17191b;
  function forma() {
    const P = [], N = [], C = [], U = [], ix = [];
    const uv = (c, u, v) => [(c % 4 + .03 + u * .94) / 4, 1 - ((c / 4 | 0) + 1 - .03 - v * .94) / 4];
    const poli = (pts, n, cor, uvs) => { const o = P.length / 3, k = lin(cor), a = pts[0], b = pts[1], c = pts[2], u = [0, 1, 2].map(i => b[i] - a[i]), w = [0, 1, 2].map(i => c[i] - a[i]), vira = (u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2] < 0; pts.forEach((p, i) => { P.push(...p); N.push(...n); C.push(...k); U.push(...(uvs?.[i] ?? uv(0, .5, .5))); }); for (let i = 1; i < pts.length - 1; i++) vira ? ix.push(o, o + i + 1, o + i) : ix.push(o, o + i, o + i + 1); };
    const f = {
      caixa(x, y, z, a, b, c, cor) { const [x0, x1, y0, y1, z0, z1] = [x - a / 2, x + a / 2, y - b / 2, y + b / 2, z - c / 2, z + c / 2]; poli([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1], cor); poli([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], cor); poli([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], cor); poli([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [1, 0, 0], cor); poli([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0], cor); poli([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], cor); },
      tubo(x, z, r, y0, y1, cor, n = 7) { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; poli([[x + Math.cos(a) * r, y0, z + Math.sin(a) * r], [x + Math.cos(b) * r, y0, z + Math.sin(b) * r], [x + Math.cos(b) * r, y1, z + Math.sin(b) * r], [x + Math.cos(a) * r, y1, z + Math.sin(a) * r]], [Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2)], cor); } poli(Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.2832) * r, y1, z + Math.sin(i / n * 6.2832) * r]), [0, 1, 0], cor); },
      /** Chapa de n lados virada para quem vem (-x), com o quadro `c` do atlas; verso cinza. */
      chapa(y, z, r, n, giro, c, dx = 0) { const p = Array.from({ length: n }, (_, i) => { const a = giro + i / n * 6.2832; return [Math.cos(a) * r, Math.sin(a) * r]; }); poli(p.map(q => [-.05 + dx, y + q[1], z + q[0]]), [-1, 0, 0], 0xffffff, p.map(q => uv(c, .5 + q[0] / r / 2, .5 + q[1] / r / 2))); poli(p.map(q => [-.035 + dx, y + q[1], z + q[0]]), [1, 0, 0], 0x7c8286); },
      quadro(x, y, z, larg, alt, c, l) { poli([[x, y, z - larg / 2], [x, y, z + larg / 2], [x, y + alt, z + larg / 2], [x, y + alt, z - larg / 2]], [l, 0, 0], 0xffffff, [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => uv(c, l < 0 ? u : 1 - u, v))); },
      cartaz(x0, x1, y0, y1, z, c, l) { poli([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [0, 0, l], 0xffffff, [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => uv(c, l > 0 ? u : 1 - u, v))); },
      chao(x0, x1, z0, z1, y, cor) { poli([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, 1, 0], cor); },
      rampa(x0, y0, x1, y1, z0, z1, cor) { poli([[x0, y0, z0], [x1, y1, z0], [x1, y1, z1], [x0, y0, z1]], [0, 1, 0], cor); },
      fim() { const g = new T.BufferGeometry(); for (const [n, a, t] of [["position", P, 3], ["normal", N, 3], ["color", C, 3], ["uv", U, 2]]) g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), t)); g.setIndex(ix); return g; },
    };
    return f;
  }
  function atlas() {
    const c = document.createElement("canvas"); c.width = c.height = 1024; const g = c.getContext("2d"), q = k => [(k % 4) * 256, (k / 4 | 0) * 256];
    const F = (t, x, y, px, cor, peso = 800) => { g.fillStyle = cor; g.font = `${peso} ${px}px "Barlow Condensed","Arial Narrow",Arial,sans-serif`; g.fillText(t, x, y); };
    g.fillStyle = "#fff"; g.fillRect(0, 0, 1024, 1024); g.textAlign = "center"; g.textBaseline = "middle";
    { const [x, y] = q(1); g.fillStyle = "#b3141c"; g.fillRect(x, y, 256, 256); g.strokeStyle = "#fff"; g.lineWidth = 9; g.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; g[i ? "lineTo" : "moveTo"](x + 128 + Math.cos(a) * 108, y + 128 + Math.sin(a) * 108); } g.closePath(); g.stroke(); F("PARE", x + 128, y + 134, 92, "#fff"); }
    [[2, "40"], [3, "60"], [4, "80"]].forEach(([k, t]) => { const [x, y] = q(k); g.fillStyle = "#b3141c"; g.fillRect(x, y, 256, 256); g.fillStyle = "#fff"; g.beginPath(); g.arc(x + 128, y + 128, 92, 0, 7); g.fill(); F(t, x + 128, y + 126, 118, "#111"); F("km/h", x + 128, y + 188, 34, "#111"); });
    { const [x, y] = q(5); g.fillStyle = "#12508f"; g.fillRect(x, y, 256, 256); g.fillStyle = "#fff"; g.fillRect(x + 48, y + 34, 160, 128); g.fillStyle = "#12508f"; g.fillRect(x + 62, y + 50, 132, 56); g.fillStyle = "#fff"; g.beginPath(); g.arc(x + 82, y + 164, 16, 0, 7); g.arc(x + 174, y + 164, 16, 0, 7); g.fill(); F("ÔNIBUS", x + 128, y + 218, 52, "#fff"); }
    [[6, "#0c6a72", "VEM PRA", "ILHA"], [7, "#c4562b", "FESTA DA", "TAINHA"], [8, "#1d2a4d", "PONTE", "HERCÍLIO"], [9, "#e7b23c", "FEIRA DO", "PESCADOR"]].forEach(([k, f, a, b]) => { const [x, y] = q(k); g.fillStyle = f; g.fillRect(x, y, 256, 256); g.fillStyle = "rgba(255,255,255,.18)"; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(x + 40 + i * 46, y + 214, 40, 12, 0, 0, 7); g.fill(); } g.fillStyle = "#f7d774"; g.beginPath(); g.arc(x + 196, y + 56, 28, 0, 7); g.fill(); F(a, x + 116, y + 104, 52, "#fff"); F(b, x + 122, y + 156, 62, "#fff"); });
    { const [x, y] = q(10); g.fillStyle = "#f0b41c"; g.fillRect(x, y, 256, 256); g.fillStyle = "#111"; g.beginPath(); g.arc(x + 132, y + 74, 15, 0, 7); g.fill(); g.lineWidth = 15; g.strokeStyle = "#111"; g.lineCap = "round"; for (const l of [[132, 92, 126, 138], [126, 138, 104, 182], [126, 138, 152, 180], [130, 100, 104, 124], [130, 100, 158, 120]]) { g.beginPath(); g.moveTo(x + l[0], y + l[1]); g.lineTo(x + l[2], y + l[3]); g.stroke(); } }
    return L.textura(c);
  }
  const tipos = {};      // nome → { m, n, itens }
  function tipo(nome, geo, max, material, sombra = true) {
    const m = new Inst(geo, material, max);
    m.count = 0; m.frustumCulled = false; m.matrixAutoUpdate = false; m.castShadow = sombra; m.receiveShadow = true; m.name = "móveis · " + nome;
    raiz.add(m); tipos[nome] = { m, max, itens: [] };
  }
  function montarTipos() {
    raiz = new T.Group(); raiz.name = "Mobiliário das ruas"; d.scene.add(raiz);
    const tex = atlas();
    mat = new T.StandardMaterial({ map: tex, vertexColors: true, roughness: .62, metalness: .12 });
    matVidro = new T.StandardMaterial({ color: 0x9fc3cc, roughness: .1, metalness: .2, transparent: true, opacity: .32, depthWrite: false });
    matLuz = new T.BasicMaterial({ color: 0xffffff });
    const mastro = (f, alto) => f.tubo(0, 0, .035, -.4, alto, POSTE, 6);
    let f = forma(); mastro(f, 2.75); f.chapa(2.4, 0, .4, 8, Math.PI / 8, 1); tipo("pare", f.fim(), 90, mat);
    [[40, 2], [60, 3], [80, 4]].forEach(([v, c]) => { f = forma(); mastro(f, 2.8); f.chapa(2.45, 0, .36, 18, 0, c); tipo("v" + v, f.fim(), 24, mat); });
    f = forma(); mastro(f, 2.8); f.chapa(2.4, 0, .44, 4, 0, 10); tipo("pedestre", f.fim(), 24, mat);
    f = forma(); mastro(f, 2.9); f.caixa(0, 2.5, .3, .03, .66, .56, 0x7c8286); f.quadro(-.02, 2.19, .3, .54, .62, 5, -1); f.quadro(.02, 2.19, .3, .54, .62, 5, 1); tipo("parada", f.fim(), 50, mat);
    // abrigo: +x para a rua, 4 m ao longo de z
    f = forma();
    for (const z of [-1.9, 0, 1.9]) { f.tubo(-.55, z, .05, -.4, 2.5, 0x4b5257); f.caixa(0, 2.5, z, 1.5, .07, .07, 0x4b5257); }
    f.caixa(.05, 2.58, 0, 1.75, .07, 4.4, 0xdfe3e2); f.caixa(.93, 2.56, 0, .05, .16, 4.4, 0x12508f); f.caixa(-.25, .46, -.4, .42, .06, 2.5, 0x9a6b42); for (const z of [-1.4, .6]) f.caixa(-.3, .21, z, .08, .46, .08, 0x4b5257);
    f.caixa(-.05, 1.25, 1.95, 1.15, 1.9, .12, 0x33393d);
    f.caixa(-.55, 1.32, .55, .03, .7, .9, 0xf4f4f0); tipo("abrigo", f.fim(), 30, mat);
    f = forma(); f.caixa(-.55, 1.35, 0, .03, 1.7, 3.7, 0xffffff); tipo("vidro", f.fim(), 30, matVidro, false);
    // cartaz na lateral do abrigo, um desenho por ponto
    for (const c of [6, 7, 8, 9]) { f = forma(); f.cartaz(-.5, .4, .42, 2.08, 2.015, c, 1); f.cartaz(-.5, .4, .42, 2.08, 1.885, c, -1); tipo("cartaz" + c, f.fim(), 12, mat, false); }
    f = forma(); f.tubo(0, 0, .035, -.3, 1.05, 0x4b5257, 6); for (const [z, c] of [[-.26, 0xd9711f], [.26, 0x2c7a48]]) { f.caixa(0, .72, z, .34, .52, .4, c); f.caixa(0, .99, z, .38, .04, .44, PRETO); f.caixa(-.175, .88, z, .01, .1, .28, PRETO); } tipo("lixeira", f.fim(), 90, mat);
    f = forma(); f.chao(-.46, .46, -.46, .46, .098, 0x55534f); f.chao(-.36, .36, -.36, .36, .102, 0x2f3032); for (let i = -2; i <= 2; i++) f.chao(-.3, .3, i * .13 - .02, i * .13 + .02, .105, 0x45474a); tipo("bueiro", f.fim(), 160, mat, false);
    // semáforo: coluna na direita, braço de 3,8 m sobre a faixa e dois focos
    f = forma(); f.tubo(0, 0, .1, -.5, 5.9, 0x5d6468, 9); f.tubo(0, 0, .2, -.5, .25, 0x3d4245, 9); f.caixa(0, 5.72, -1.9, .11, .11, 3.9, 0x5d6468);
    for (const [y, z] of [[5.35, -3.75], [2.75, -.02]]) { const x = y > 4 ? -.1 : -.24; f.caixa(x, y, z, .2, 1.02, .34, PRETO); f.caixa(x - .02, y, z, .03, 1.16, .48, PRETO); for (const k of [-1, 0, 1]) f.caixa(x - .2, y + k * .31 + .13, z, .2, .02, .26, PRETO); }
    tipo("sinal", f.fim(), 48, mat);
    { const n = 12, P = [], N = [], ix = []; for (let i = 0; i < n; i++) { P.push(0, Math.sin(i / n * 6.2832) * .115, Math.cos(i / n * 6.2832) * .115); N.push(-1, 0, 0); } for (let i = 1; i < n - 1; i++) ix.push(0, i + 1, i, 0, i, i + 1); const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute("normal", new T.BufferAttribute(new Float32Array(N), 3)); g.setIndex(ix); tipo("foco", g, 48 * 6, matLuz, false); const m = tipos.foco.m; m.instanceColor = new m.instanceMatrix.constructor(new Float32Array(48 * 18), 3); m.receiveShadow = false; }
    f = forma(); f.chao(-.2, .2, -.5, .5, .106, 0xe9e8e2); tipo("retencao", f.fim(), 48, mat, false);
    f = forma(); f.rampa(-3.1, .08, -2.1, .19, -.5, .5, 0x8a3b32); f.rampa(2.1, .19, 3.1, .08, -.5, .5, 0x8a3b32); f.chao(-2.1, 2.1, -.5, .5, .19, 0x55565a); for (let i = 0; i < 8; i++) f.chao(-1.9, 1.9, -.47 + i * .125, -.47 + i * .125 + .062, .194, 0xeceae2); tipo("lombofaixa", f.fim(), 24, mat, false);
  }

  // ---------------------------------------------------------------- onde cada coisa fica
  let ruas = null;
  function gradeRuas() {
    ruas = new Map();
    for (const e of I.ruas) { if (e.tipo > 2 || e.bridge || e.calcadao) continue; const v = new Set(); for (let s = 0; s <= e.len; s += Math.min(80, e.len || 1)) { const [x, z] = I.noEixo(e, s); v.add(ck(x, z)); } for (const c of v) (ruas.get(c) ?? ruas.set(c, []).get(c)).push(e); }
  }
  const ruaLivre = (x, z) => !I.near(x, z).some(e => !e.calcadao && I.projetar(e, x, z).d < e.w / 2 + .3);
  const comSinal = (x, z) => { for (const s of perto(gSinais, x, z, 34)) if (Math.hypot(s.x - x, s.z - z) < 34) return true; return false; };
  const paradaPerto = (x, z) => { for (const o of perto(gOnibus, x, z, 5)) if (Math.hypot(o.x - x, o.z - z) < 4.6) return true; return false; };
  const paresDe = new WeakMap();
  /** Placas, lixeiras e bueiros de um trecho; a conta é feita uma vez. */
  function doTrecho(e) {
    let l = paresDe.get(e);
    if (l) return l;
    paresDe.set(e, l = []);
    const w = e.w / 2, id = Math.round(e.a.x * 3 + e.a.z * 7), por = (nome, dir, s, lado, extra) => { const p = I.faixa(e, dir, s, lado), q = I.noEixo(e, dir > 0 ? s : e.len - s); l.push({ nome, x: p.x, z: p.z, dx: q[2] * dir, dz: q[3] * dir, ...extra }); };
    const calcada = (nome, dir, s, lado) => { const p = I.faixa(e, dir, s, lado); if (ruaLivre(p.x, p.z) && !paradaPerto(p.x, p.z)) por(nome, dir, s, lado, { leve: true }); };
    for (const [n, dir] of [[e.b, 1], [e.a, -1]]) {
      if (e.oneway && dir < 0 || n.edges.length < 3 || e.len < 16) continue;
      const maior = n.edges.some(q => q !== e && q.tipo < e.tipo), t = !maior && n.edges.length === 3 && n.edges.filter(q => q !== e && q.name && q.name !== e.name).length === 2;
      if (!(maior || t) || comSinal(n.x, n.z)) continue;
      const larg = Math.max(...n.edges.filter(q => q !== e).map(q => q.w)) / 2;
      calcada("pare", dir, Math.max(4, e.len - larg - 2.6), w + .75);
      por("retencao", dir, Math.max(4, e.len - larg - 1.6), e.oneway ? 0 : w / 2, { larg: e.oneway ? w * 2 - .3 : w - .25 });
    }
    if (e.tipo < 2) {
      for (let s = 24 + sorte(id, 1) * 30; s < e.len - 12; s += 88) { const dir = sorte(id, s) < .5 ? 1 : -1; calcada("lixeira", dir, s, w + .7); }
      if (e.len > 130) for (const dir of e.oneway ? [1] : [1, -1]) calcada(e.oneway && e.lanes > 2 ? "v80" : e.tipo ? "v40" : "v60", dir, 46, w + .7);
    }
    if (e.w > 5.4 && e.tipo < 2) for (let s = 14 + sorte(id, 2) * 26; s < e.len - 6; s += 57) por("bueiro", 1, s, (sorte(id, s + 3) < .5 ? -1 : 1) * w * .45);
    return l;
  }
  const solidos = new Map(), caidos = new Map();
  let col = null;
  function tirar(b) {
    const r = b.r ?? Math.hypot(b.hx, b.hz), k = col.cell;
    for (let i = Math.floor((b.x - r) / k); i <= Math.floor((b.x + r) / k); i++) for (let j = Math.floor((b.z - r) / k); j <= Math.floor((b.z + r) / k); j++) { const l = col.map.get(col._key(i, j)), n = l?.indexOf(b) ?? -1; if (n >= 0) l.splice(n, 1); }
    const n = col.all.indexOf(b); if (n >= 0) col.all.splice(n, 1);
  }
  let px = NaN, pz = NaN;
  function arrumar(x, z) {
    const t0 = performance.now(), listas = {}, novos = new Map();
    const por = (nome, q) => { (listas[nome] ??= []).push(q); };
    for (const s of perto(gSinais, x, z, 330)) { const l = Math.hypot(s.x - x, s.z - z); if (l > 330) continue; const lado = s.dir + .75, q = { x: s.x - s.dz * lado, z: s.z + s.dx * lado, dx: s.dx, dz: s.dz, d: l, sinal: s, chave: "s" + s.k }; por("sinal", q); por("retencao", { x: s.x + -s.dz * (s.dir - s.esq) / 2, z: s.z + s.dx * (s.dir - s.esq) / 2, dx: s.dx, dz: s.dz, larg: s.dir + s.esq - .3, d: l }); }
    for (const o of perto(gOnibus, x, z, RAIO)) { const l = Math.hypot(o.x - x, o.z - z); if (l > RAIO) continue; if (o.abrigo) { const q = { x: o.x, z: o.z, dx: o.nx, dz: o.nz, d: l, chave: "a" + o.k }; por("abrigo", q); por("vidro", { ...q }); por("cartaz" + (6 + o.k % 4), { ...q }); } const u = o.abrigo ? 2.7 : 0; por("parada", { x: o.x - o.nz * u + o.nx * .5, z: o.z + o.nx * u + o.nz * .5, dx: -o.nz, dz: o.nx, d: l, leve: true, chave: "p" + o.k }); }
    for (const q of perto(gLomb, x, z, RAIO)) { const l = Math.hypot(q.x - x, q.z - z); if (l > RAIO) continue; por("lombofaixa", { x: q.x, z: q.z, dx: q.dx, dz: q.dz, larg: q.w * 2 + .1, d: l }); for (const s of [1, -1]) { const u = { x: q.x - q.dx * 5 * s - q.dz * s * (q.w + .75), z: q.z - q.dz * 5 * s + q.dx * s * (q.w + .75), dx: q.dx * s, dz: q.dz * s, d: l, leve: true }; if (ruaLivre(u.x, u.z)) por("pedestre", u); } }
    const vistos = new Set();
    for (let i = Math.floor((x - RAIO) / CEL); i <= Math.floor((x + RAIO) / CEL); i++) for (let j = Math.floor((z - RAIO) / CEL); j <= Math.floor((z + RAIO) / CEL); j++) for (const e of ruas.get(i + "_" + j) ?? []) {
      if (vistos.has(e)) continue; vistos.add(e);
      for (const q of doTrecho(e)) { const l = Math.hypot(q.x - x, q.z - z); if (l < (q.nome === "bueiro" ? 130 : RAIO)) { q.d = l; por(q.nome, q); } }
    }
    est.itens = 0;
    // o que cairia dentro de uma parede não aparece
    const naParede = q => { const y = I.height(q.x, q.z) + 1; for (const l of [-.3, 0, .35, .8]) if (col.pointBlocked(q.x + q.dz * l, q.z - q.dx * l, y)) return true; return false; };
    for (const nome of LEVES) if (listas[nome]) listas[nome] = listas[nome].filter(q => q.d > 170 || !naParede(q));
    for (const nome in tipos) {
      if (nome === "foco") continue;
      const t = tipos[nome], l = (listas[nome] ?? []).sort((a, b) => a.d - b.d).slice(0, t.max);
      t.itens = l; t.m.count = l.length; est.itens += l.length;
      l.forEach((q, k) => { q.y = I.height(q.x, q.z); q.ch ??= q.chave ?? nome[0] + Math.round(q.x * 4) + "_" + Math.round(q.z * 4); por16(t.m, k, q); if (q.chave && (nome === "sinal" || nome === "abrigo") && q.d < 150) novos.set(q.chave, q); });
      t.m.instanceMatrix.needsUpdate = true;
    }
    for (const [k, l] of solidos) if (!novos.has(k)) { l.forEach(tirar); solidos.delete(k); }
    for (const [k, q] of novos) if (!solidos.has(k)) solidos.set(k, q.sinal ? [col.addCircle(q.x, q.z, .15, q.y - .5, q.y + 5.8, "poste")] : [[-.55, 0, .06, 1.95], [-.05, 1.95, .58, .08]].map(([a, b, h, w]) => col.addBox(q.x + q.dx * a - q.dz * b, q.z + q.dz * a + q.dx * b, h, w, Math.atan2(q.dz, q.dx), q.y - .4, q.y + 2.3, "abrigo")));
    // focos dos semáforos
    const F = tipos.foco, S = tipos.sinal.itens; F.m.count = S.length * 6; est.sinais = S.length;
    S.forEach((q, k) => { let n = 0; for (const [a, y, b] of [[-.215, 5.35, -3.75], [-.355, 2.75, -.02]]) for (const c of [.31, 0, -.31]) por16(F.m, k * 6 + n++, { x: q.x + q.dx * a - q.dz * b, y: q.y + y + c, z: q.z + q.dz * a + q.dx * b, dx: q.dx, dz: q.dz }); });
    F.m.instanceMatrix.needsUpdate = true; acender(true);
    est.msMax = Math.max(est.msMax, Math.round(performance.now() - t0));
  }
  /** Matriz da peça: gira para o sentido, segue a rampa da rua quando é pintura e deita quando caiu. */
  function por16(m, k, q) {
    const a = m.instanceMatrix.array, w = q.larg ?? 1;
    let X = [q.dx, 0, q.dz], Y = [0, 1, 0], Z = [-q.dz * w, 0, q.dx * w];
    if (q.larg) { const s = (I.height(q.x + q.dx * 2, q.z + q.dz * 2) - I.height(q.x - q.dx * 2, q.z - q.dz * 2)) / 4, t = (I.height(q.x - q.dz * w / 2, q.z + q.dx * w / 2) - I.height(q.x + q.dz * w / 2, q.z - q.dx * w / 2)); X = [q.dx, s, q.dz]; Z[1] = t; }
    const c = caidos.get(q.ch);
    if (c) { const f = Math.min(1, c.f) * 1.5, s = Math.sin(f), o = 1 - Math.cos(f), gira = v => { const p = v[0] * c.x + v[2] * c.z; return [v[0] + c.x * (v[1] * s - p * o), v[1] * Math.cos(f) - p * s, v[2] + c.z * (v[1] * s - p * o)]; }; X = gira(X); Y = gira(Y); Z = gira(Z); }
    a.set([...X, 0, ...Y, 0, ...Z, 0, q.x, q.y + (c ? .1 : 0), q.z, 1], k * 16);
  }
  const LUZ = [[2.2, .06, .04], [2.1, 1.15, .05], [.08, 1.9, .55]], APAGADA = [[.07, .01, .01], [.07, .05, .01], [.01, .06, .03]];
  let sig = "";
  function acender(forca) {
    const t = performance.now() / 1000, S = tipos.sinal.itens, e = S.map(q => { const c = cor(q.sinal, t); return c === 3 ? (t % 1.2 < .6 ? 4 : 5) : c; }), s = e.join("");
    if (!forca && s === sig) return;
    sig = s;
    const a = tipos.foco.m.instanceColor.array;
    e.forEach((c, k) => { for (let n = 0; n < 6; n++) { const l = n % 3, on = c === 2 ? l === 0 : c === 1 || c === 4 ? l === 1 : c === 0 ? l === 2 : false; a.set(on ? LUZ[l] : APAGADA[l], (k * 6 + n) * 3); } });
    tipos.foco.m.instanceColor.needsUpdate = true;
  }
  /** Placas, paradas e lixeiras são leves: o carro derruba e segue, um pouco mais devagar. */
  const LEVES = ["pare", "v40", "v60", "v80", "pedestre", "parada", "lixeira"];
  function derrubar() {
    const c = d.player.car, agora = performance.now();
    if (c && !c.isHeli && !c.isBoat && c.speed > 2.5) for (const nome of LEVES) { const t = tipos[nome]; t.itens.forEach((q, k) => {
      const a = q.x - c.pos.x, b = q.z - c.pos.z; if (Math.abs(a) > 5 || Math.abs(b) > 5 || caidos.has(q.ch) || Math.abs(c.pos.y - q.y) > 2) return;
      const s = Math.sin(c.yaw), o = Math.cos(c.yaw), f = a * s + b * o, l = a * o - b * s;
      if (Math.abs(f) > c.t.L / 2 + .25 || Math.abs(l) > c.t.Wd / 2 + .15) return;
      caidos.set(q.ch, { x: s, z: o, f: 0, t: agora, nome, k, q }); est.caidos++; if (c.vf) c.vf *= .94;
    }); }
    for (const [ch, c2] of caidos) {
      if (c2.f < 1) { c2.f = (agora - c2.t) / 380; const t = tipos[c2.nome], k = t.itens.indexOf(c2.q); if (k >= 0) { por16(t.m, k, c2.q); t.m.instanceMatrix.needsUpdate = true; } }
      else if (agora - c2.t > 90000 && Math.hypot(c2.q.x - d.player.pos.x, c2.q.z - d.player.pos.z) > 260) caidos.delete(ch);
    }
  }
  let quadros = 0;
  function animar() {
    requestAnimationFrame(animar);
    try {
      const p = d.player?.pos;
      if (!p || p.x < 1e4 || d.state === "title") { if (raiz) raiz.visible = false; return; }
      raiz.visible = p.y < I.height(p.x, p.z) + 220;
      if (++quadros % 6) { if (caidos.size) derrubar(); return; }
      derrubar(); acender();
      if (!(Math.hypot(p.x - px, p.z - pz) <= 38) && I.fila < 8) { px = p.x; pz = p.z; arrumar(p.x, p.z); }
    } catch (e) { if (est.erros++ < 3) console.error("ilha-moveis", e); }
  }
  function ligar() {
    d = window.__mtaDebug; I = window.MTAIlha; L = window.MTAIlhaLugares;
    if (!d?.traffic?.driveAI || !d.world?.col || !I?.ruas || !L?.textura || !window.MTACidadeKit) { setTimeout(ligar, 250); return; }
    T = d.T3; col = d.world.col;
    d.scene.traverse(o => { if (!Inst && o.isInstancedMesh) Inst = o.constructor; });
    if (!Inst) { setTimeout(ligar, 250); return; }
    try { montarTipos(); } catch (e) { if (/null|undefined/.test(e.message) && est.erros++ < 20) { setTimeout(ligar, 500); return; } throw e; }
    gradeRuas();
    const dirige = d.traffic.driveAI;
    d.traffic.driveAI = function (c, ...r) {
      const a = c.ai, m = c.pos.x > 1e4 && a ? limite(c) : 99;
      if (m >= 99 || m >= a.cruise) return dirige.call(this, c, ...r);
      const antes = a.cruise; a.cruise = m;
      try { dirige.call(this, c, ...r); } finally { a.cruise = antes; }
    };
    requestAnimationFrame(animar);
  }
  setTimeout(ligar, 400);
  return Object.freeze({ est, sinais, cor, tipos, caidos, limite, refazer: () => { px = NaN; } });
})();
