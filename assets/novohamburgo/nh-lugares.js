/* Novo Hamburgo GTA — endereços de verdade.
   Letreiros e portas dos endereços do mapa (dados/marcos.js), entrada nos prédios e terraços. Nasceu de ilha-lugares.js (Floripa).
   Só existe o que está perto: letreiros até 190 m, portas até 45 m, e cada interior é montado quando alguém entra.
   Interiores ficam a 900 m de altura, na vertical do prédio real, para não brigar com a fachada de verdade. */
window.MTAIlhaLugares = (() => {
  "use strict";
  const D = window.MTAIlhaMarcosDados, I0 = 900, LONGE = 190, VAGAS = 64;
  if (!D) return undefined;
  const OX = 20000, CAT = D.categorias;
  // [fundo, letra] por marca; só nome e cores predominantes, sem logotipo
  // [quem, fundo, letra, friso]: cores medidas nos sites e em fotos de fachada das redes (dezembro de 2026); Panvel, Capilé e Raia pelo que se vê na rua
  const MARCAS = [[/panvel/i, "#0a4fa3", "#ffffff", "#4db8e8"], [/s[aã]o jo[aã]o$/i, "#fbd00b", "#0a5fb4", "#d8232a"], [/agafarma/i, "#ffd600", "#0076b3", "#0076b3"], [/capil[eé]/i, "#d3202b", "#ffffff", "#1d4f9c"], [/droga ?raia/i, "#00857a", "#ffffff", "#e8505b"], [/mais econ[oô]mica/i, "#e2231a", "#ffffff", "#ffd400"], [/farm[aá]cias associadas/i, "#38b8a8", "#ffffff", "#f85818"],
    [/^(lojas )?colombo$/i, "#0b3f96", "#ffffff", "#ff8200"], [/lebes/i, "#d8142a", "#ffffff", "#7d0c18"], [/quero-quero/i, "#008d53", "#ffffff", "#ffd400"], [/benoit/i, "#b12124", "#ffffff", "#faa634"], [/taqi/i, "#e4002b", "#ffffff", "#ffc20e"], [/grazziotin/i, "#c8323a", "#ffffff", "#58a8a8"], [/tumelero/i, "#072bab", "#ffffff", "#e5793f"], [/rissul/i, "#c8070a", "#ffffff", "#f49e4a"], [/magazine luiza/i, "#0086ff", "#ffffff", "#ff3b7b"],
    [/petz/i, "#0a3f94", "#ffffff", "#ffd400"], [/cobasi/i, "#0b55a5", "#ffffff", "#e53a2f"], [/botic[aá]rio/i, "#0d4d3c", "#ffffff", "#c9a45c"], [/pomp[eé]ia/i, "#ec6839", "#ffffff", "#e94f35"], [/^gang$/i, "#001432", "#ffffff", "#e0e0e0"], [/superlegal/i, "#ed7203", "#ffffff", "#ff2b8c"], [/kopenhagen/i, "#a4161a", "#f3dfae", "#d2a95a"], [/^claro/i, "#da291c", "#ffffff", "#8e1710"], [/^vivo/i, "#660099", "#ffffff", "#a44fd0"], [/^tim$/i, "#004691", "#ffffff", "#eb0028"],
    [/correios/i, "#ffd400", "#00416b", "#00416b"], [/cvc/i, "#0a3d8f", "#ffffff", "#ffc700"], [/unisinos/i, "#214099", "#ffffff", "#d89828"], [/ponto frio/i, "#ffffff", "#d8142a", "#1a1a1a"], [/multisom/i, "#d8142a", "#ffffff", "#1a1a1a"], [/ampm/i, "#0d2d7a", "#ffffff", "#e4002b"], [/^nacional$/i, "#d8232a", "#ffffff", "#1c7a3a"], [/^dia$/i, "#d8142a", "#ffffff", "#ffffff"], [/swan/i, "#22334a", "#f0e2bd"],
    [/banco do brasil|^bb\b/i, "#f7dc1b", "#1f3c88"], [/caixa/i, "#1c60ab", "#ffffff"], [/bradesco/i, "#c4122f", "#ffffff"], [/ita[uú]/i, "#ec7000", "#1a2a6c"], [/santander/i, "#d8141c", "#ffffff"],
    [/mcdonald/i, "#c8161d", "#ffc72c"], [/burger king/i, "#d62300", "#f5ebdc"], [/subway/i, "#00713d", "#ffc20d"], [/bourbon|zaffari/i, "#7c1d2a", "#fff7e6"], [/feevale/i, "#009139", "#ffffff", "#82cb24"], [/carrefour/i, "#1a4f9c", "#ffffff"], [/atacad[aã]o/i, "#f58220", "#ffffff"], [/brigada militar/i, "#1f2a24", "#f4e6b0"],
    [/unicred/i, "#0b6b3a", "#ffffff", "#c9a24a"], [/sicoob/i, "#04474f", "#c9d200"], [/sicredi/i, "#33820d", "#ffffff", "#8cc63f"], [/banrisul/i, "#1261a6", "#ffffff"], [/havan/i, "#0b3f96", "#ffffff"], [/koerich/i, "#e3131b", "#ffffff"],
    [/milium/i, "#e2231a", "#ffe600"], [/angeloni/i, "#b7121f", "#ffffff"], [/bistek/i, "#c8102e", "#ffffff"], [/imperatriz/i, "#1f7a3a", "#ffffff"], [/fort atacad/i, "#f58220", "#ffffff"], [/unimed/i, "#00995d", "#ffffff"], [/amp[eé]/i, "#1a1a1a", "#ffffff"],
    [/koxixo/i, "#e9b52b", "#3b1d10"], [/pol[ií]cia militar|pmsc/i, "#1f2a24", "#f4e6b0"], [/pol[ií]cia/i, "#16233b", "#f3f3f3"], [/bombeiro/i, "#b3171d", "#ffffff"]];
  const CORES = { banco: ["#173a63", "#fff"], policia: ["#16233b", "#fff"], bombeiros: ["#b3171d", "#fff"], hospital: ["#f3f6f5", "#b3202c"], farmacia: ["#0f7a4d", "#fff"], mercado: ["#b5301f", "#fff3d6"], loja: ["#2c3140", "#f2e8d2"], restaurante: ["#5a2a1c", "#ffe7bd"],
    bar: ["#1d1b22", "#ffc45c"], cafe: ["#4a3223", "#f7e6cc"], posto: ["#145c39", "#ffe14a"], hotel: ["#23314d", "#f0d48c"], escola: ["#2b5a86", "#fff"], shopping: ["#efe9da", "#7a2c22"], publico: ["#3a4654", "#fff"], cultura: ["#5b2f59", "#ffe9c9"], escritorio: ["#353c44", "#e9edf0"], academia: ["#191b1e", "#f5c518"], predio: ["#2a3340", "#e9d8a6"], igreja: ["#8a6242", "#f3e3b4"], feira: ["#b8860b", "#fff"] };
  const marcaDe = q => q.marca === undefined ? q.marca = MARCAS.find(m => m[0].test(q.nome)) ?? null : q.marca;
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255].map(v => { v /= 255; return v < .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); };
  const lista = D.lugares.map(([nome, c, x, z, nx, nz, w, alt], k) => ({ k, nome, cat: CAT[c], x: x + OX, z, nx, nz, w, alt }))
    .concat((D.predios ?? []).map(([x, z, nx, nz, alt], k) => ({ k: 1e5 + k, nome: "Edifício", cat: "predio", x: x + OX, z, nx, nz, w: 4, alt })));
  // igrejas: a porta é a do modelo, sem letreiro; as históricas formam o roteiro
  for (const [k, q] of (D.igrejas ?? []).entries()) lista.push({ k: 2e5 + k, nome: q[0].replace(/^Paróquia (de )?/, "Igreja "), cat: "igreja", x: q[1] + q[5] * (q[4] / 2 + .4) + OX, z: q[2] + q[6] * (q[4] / 2 + .4), nx: q[5], nz: q[6], w: 4, alt: 8, semPlaca: true, historica: !!q[12], friso: q[9] });
  // lojas que o mapa põe dentro do Bourbon não ganham porta na rua: elas estão lá dentro (vs-bourbon.js)
  if (window.VSBourbon) for (let i = lista.length; i--;) if (lista[i].nome !== "Bourbon Shopping" && window.VSBourbon.contem(lista[i].x - OX, lista[i].z)) lista.splice(i, 1);
  // lugares com planta própria (vs-plantas.js): salas da Feevale, apartamentos da 5 de Abril, Faccentro, West Coast e casas da Rubem Berta
  for (const [k, q] of (window.VSPlantas?.lugares ?? []).entries()) { for (let i = lista.length; i--;) if (q.apaga?.test(lista[i].nome) && Math.hypot(lista[i].x - OX - q.x, lista[i].z - q.z) < 140) lista.splice(i, 1); lista.push({ k: 3e5 + k, w: 4, alt: 8, semPlaca: true, ...q, x: q.x + OX }); }
  const referencias = lista.filter(q => q.historica);
  for (const q of lista) if (q.cat === "shopping") q.grande = /bourbon/i.test(q.nome);
  // o Bourbon de Novo Hamburgo tem o interior de verdade no lugar (vs-bourbon.js): entra-se andando
  const noLugar = q => q.nome === "Bourbon Shopping" && !!window.VSBourbon;
  const CEL = 120, grade = new Map(), chave = (x, z) => Math.floor(x / CEL) + "_" + Math.floor(z / CEL);
  const naGrade = q => { const c = chave(q.x, q.z); (grade.get(c) ?? grade.set(c, []).get(c)).push(q); };
  lista.forEach(naGrade);
  // térreos comuns: cada loja pintada na fachada vira um endereço em que se entra (nh-motor.js avisa quando o ladrilho chega e quando sai)
  const terreos = new Map(); let kTerreo = 1e6;
  function chegaram(ch, l) {
    if (terreos.has(ch)) foram(ch);
    terreos.set(ch, l.filter(q => !perto(q.x, q.z, q.w * .5 + 3).some(o => o.nx * q.nx + o.nz * q.nz > .7)).map(q => { Object.assign(q, { k: kTerreo++, semPlaca: true, terreo: true }); naGrade(q); return q; }));
  }
  function foram(ch) { for (const q of terreos.get(ch) ?? []) { const l = grade.get(chave(q.x, q.z)), i = l?.indexOf(q) ?? -1; if (i >= 0) l.splice(i, 1); } terreos.delete(ch); }
  function perto(x, z, r) {
    const s = [];
    for (let i = Math.floor((x - r) / CEL); i <= Math.floor((x + r) / CEL); i++) for (let j = Math.floor((z - r) / CEL); j <= Math.floor((z + r) / CEL); j++)
      for (const q of grade.get(i + "_" + j) ?? []) { const d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < r * r) s.push([d, q]); }
    return s.sort((a, b) => a[0] - b[0]).map(q => q[1]);
  }

  // ---------------------------------------------------------------- letreiros e portas
  let ctx = null, tela = null, g = null, tex = null, placas = null, portas = null, px = NaN, pz = NaN, assinatura = "";
  const vaga = new Map(), livres = Array.from({ length: VAGAS }, (_, k) => k);
  function preparar(c) { ctx = c; }        // { T, V, textura, material, raiz, altura, pronto }
  function pintar(q, v) {
    const X = (v % 4) * 512, Y = (v / 4 | 0) * 64, m = marcaDe(q), [fundo, tinta] = m ? [m[1], m[2]] : CORES[q.cat] ?? CORES.loja;
    g.save(); g.beginPath(); g.rect(X, Y, 512, 64); g.clip();
    g.fillStyle = fundo; g.fillRect(X, Y, 512, 64);
    g.fillStyle = "rgba(255,255,255,.10)"; g.fillRect(X, Y, 512, 3); g.fillStyle = m?.[3] ?? "rgba(0,0,0,.25)"; g.fillRect(X, Y + (m ? 57 : 60), 512, m ? 7 : 4);
    g.fillStyle = tinta; g.textAlign = "center"; g.textBaseline = "middle";
    // a tela do letreiro tem 512 px para q.w metros: a letra é comprimida na mesma proporção da placa
    const prop = (q.w / altPlaca(q)) / 8, nome = q.nome;
    const fonte = t => { g.font = `700 ${t}px "Barlow Condensed","Arial Narrow",Arial,sans-serif`; };
    fonte(44); fonte(Math.max(15, Math.floor(44 * Math.min(1, 486 * prop / g.measureText(nome).width))));
    g.translate(X + 256, Y + 33); g.scale(Math.min(1 / prop, 486 / g.measureText(nome).width), 1);
    g.fillText(nome, 0, 0);
    g.restore();
  }
  const altPlaca = q => q.cat === "predio" ? .5 : marcaDe(q) ? Math.min(1.35, Math.max(.75, q.w * .2)) : Math.min(1, Math.max(.6, q.w * .16));
  function montarPlacas(x, z) {
    const { T, V, raiz, altura } = ctx;
    const aqui = perto(x, z, LONGE).filter(q => !q.semPlaca).slice(0, VAGAS), ids = new Set(aqui.map(q => q.k)), sig = aqui.map(q => q.k).sort().join();
    if (sig === assinatura) return;
    assinatura = sig;
    if (!tela) {
      tela = document.createElement("canvas"); tela.width = 2048; tela.height = 1024; g = tela.getContext("2d");
      tex = ctx.textura(tela);
      const mat = new T.BasicMaterial({ map: tex, vertexColors: false });
      placas = new T.Mesh(new T.BufferGeometry(), mat); portas = new T.Mesh(new T.BufferGeometry(), ctx.material);
      for (const m of [placas, portas]) { m.frustumCulled = false; m.matrixAutoUpdate = false; raiz.add(m); }
      placas.name = "letreiros"; portas.name = "portas"; portas.receiveShadow = true;
    }
    for (const [k, v] of vaga) if (!ids.has(k)) { vaga.delete(k); livres.push(v); }
    let mudou = false;
    for (const q of aqui) if (!vaga.has(q.k)) { const v = livres.pop(); vaga.set(q.k, v); pintar(q, v); mudou = true; }
    if (mudou) tex.needsUpdate = true;
    // caixas dos letreiros e folhas das portas, tudo relativo ao primeiro para não perder precisão
    const P = [], U = [], N = [], X = [], PP = [], PN = [], PU = [], PA = [], PC = [], PX = [], bx = Math.round(x), bz = Math.round(z);
    for (const q of aqui) {
      const h = altura(q.x + q.nx * 1.2, q.z + q.nz * 1.2), rx = q.nz, rz = -q.nx, ap = altPlaca(q), v = vaga.get(q.k), u0 = (v % 4) / 4, v1 = 1 - (v / 4 | 0) / 16;
      const y1 = h + (q.cat === "predio" ? 3.22 : Math.min(4.25, Math.max(3, q.alt - .3))), y0 = y1 - ap, W = (q.cat === "predio" ? 3.4 : q.w) / 2;
      const p = (l, y, f) => [q.x + rx * l + q.nx * f - bx, y, q.z + rz * l + q.nz * f - bz];
      const quad = (a, b, c, d, n, uv) => { const o = P.length / 3; P.push(...a, ...b, ...c, ...d); N.push(...n, ...n, ...n, ...n); U.push(...uv); X.push(o, o + 1, o + 2, o, o + 2, o + 3); };
      const e = .004, borda = [u0 + .002, v1 - .004, u0 + .002, v1 - .004, u0 + .002, v1 - .004, u0 + .002, v1 - .004];
      quad(p(-W, y0, .24), p(W, y0, .24), p(W, y1, .24), p(-W, y1, .24), [q.nx, 0, q.nz], [u0 + e, v1 - 1 / 16 + e, u0 + .25 - e, v1 - 1 / 16 + e, u0 + .25 - e, v1 - e, u0 + e, v1 - e]);
      quad(p(-W, y1, .24), p(W, y1, .24), p(W, y1, 0), p(-W, y1, 0), [0, 1, 0], borda);
      quad(p(-W, y0, 0), p(W, y0, 0), p(W, y0, .24), p(-W, y0, .24), [0, -1, 0], borda);
      quad(p(-W, y0, 0), p(-W, y0, .24), p(-W, y1, .24), p(-W, y1, 0), [-rx, 0, -rz], borda);
      quad(p(W, y0, .24), p(W, y0, 0), p(W, y1, 0), p(W, y1, .24), [rx, 0, rz], borda);
      // rede conhecida: pilares e marquise na cor da marca, e uma bandeira para quem vem pela calçada
      const m = marcaDe(q);
      if (m && q.w > 3) {
        const cf = rgb(m[1]), cd = rgb(m[3] ?? m[1]), pb = Math.min(.34, q.w * .05);
        const face = (a, b, c, d, n, cor) => { const o = PP.length / 3; PP.push(...a, ...b, ...c, ...d); for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { PU.push(i, j); PN.push(...n); PC.push(...cor); PA.push(8, 11, 6, 0); } PX.push(o, o + 1, o + 2, o, o + 2, o + 3); };
        for (const l of [-W, W - pb]) { face(p(l, h - .3, .13), p(l + pb, h - .3, .13), p(l + pb, y0, .13), p(l, y0, .13), [q.nx, 0, q.nz], cf); face(p(l, h - .3, 0), p(l, h - .3, .13), p(l, y0, .13), p(l, y0, 0), [-rx, 0, -rz], cf); face(p(l + pb, h - .3, .13), p(l + pb, h - .3, 0), p(l + pb, y0, 0), p(l + pb, y0, .13), [rx, 0, rz], cf); }
        face(p(-W, y0 - .02, .95), p(W, y0 - .02, .95), p(W, y0 + .1, .95), p(-W, y0 + .1, .95), [q.nx, 0, q.nz], cd); face(p(-W, y0 + .1, .95), p(W, y0 + .1, .95), p(W, y0 + .1, .24), p(-W, y0 + .1, .24), [0, 1, 0], cd); face(p(-W, y0 - .02, .24), p(W, y0 - .02, .24), p(W, y0 - .02, .95), p(-W, y0 - .02, .95), [0, -1, 0], [.8, .8, .78]);
        for (const s of [-1, 1]) face(p(s * W, y0 - .02, s < 0 ? .24 : .95), p(s * W, y0 - .02, s < 0 ? .95 : .24), p(s * W, y0 + .1, s < 0 ? .95 : .24), p(s * W, y0 + .1, s < 0 ? .24 : .95), [rx * s, 0, rz * s], cd);
        const l = W - .25, b0 = y1 + .12, b1 = b0 + .46, uv = [u0 + e, v1 - 1 / 16 + e, u0 + .25 - e, v1 - 1 / 16 + e, u0 + .25 - e, v1 - e, u0 + e, v1 - e];
        if (q.alt > b1 - h + .2) { quad(p(l + .04, b0, 1.75), p(l + .04, b0, .15), p(l + .04, b1, .15), p(l + .04, b1, 1.75), [rx, 0, rz], uv); quad(p(l - .04, b0, .15), p(l - .04, b0, 1.75), p(l - .04, b1, 1.75), p(l - .04, b1, .15), [-rx, 0, -rz], uv); }
      }
      // porta de vidro de duas folhas, onde dá para entrar
      const w = Math.min(1.5, q.w * .38), o = PP.length / 3, topo = Math.min(y0 - .06, h + 2.7);
      PP.push(...p(-w, h - .1, .09), ...p(w, h - .1, .09), ...p(w, topo, .09), ...p(-w, topo, .09));
      for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { PU.push(a, b); PN.push(q.nx, 0, q.nz); PC.push(1, 1, 1); PA.push(8, 8, 2, 0); }
      PX.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    const poe = (m, l, X) => { const geo = new T.BufferGeometry(); for (const [n, a, t] of l) geo.setAttribute(n, new T.BufferAttribute(new Float32Array(a), t)); geo.setIndex(X); m.geometry.dispose(); m.geometry = geo; m.position.set(bx, 0, bz); m.updateMatrix(); m.visible = X.length > 0; };
    poe(placas, [["position", P, 3], ["normal", N, 3], ["uv", U, 2]], X);
    poe(portas, [["position", PP, 3], ["normal", PN, 3], ["uv", PU, 2], ["color", PC, 3], ["aux", PA, 4]], PX);
  }

  // ---------------------------------------------------------------- entrar
  const pontos = [];                       // lido pelo jogo a cada tecla E (locais.js)
  const feitos = new Map();                // interiores já montados nesta sessão
  let dentro = null;
  const kit = () => window.MTACidadeKit;
  const frente = (q, d) => { const x = q.x + q.nx * d, z = q.z + q.nz * d; return { x, z, y: ctx.altura(x, z), yaw: Math.atan2(q.nx, q.nz) }; };
  const vista = v => { const c = window.__mtaDebug.scene.getObjectByName("ilha-real"); if (c) c.visible = v; };
  function entrar(q) {
    const K = kit();
    if (!K) return;
    let s = feitos.get(q.k);
    if (!s) { s = montar(q, K); feitos.set(q.k, s); }
    if (dentro) dentro.grupos.forEach(o => { o.visible = false; });
    dentro = s;
    s.grupos.forEach(o => { o.visible = true; });
    K.world.move(s.chegada);
    if (s.terraco) K.world.notify("Terraço · a cidade daqui de cima.", 2.5); else K.world.notify(q.nome === "Edifício" ? "Portaria" : q.nome, 2);
    if (q.historica) carimbar(q, K.world);
    atualizarPontos(true);
  }
  /** Roteiro das igrejas históricas: cada primeira visita vale um carimbo. */
  function carimbar(q, world) {
    const s = world.save, c = (s.ilhaIgrejas ??= {}), total = lista.filter(p => p.historica).length;
    if (c[q.nome]) return;
    c[q.nome] = 1; s.money += 100;
    const n = Object.keys(c).length;
    if (n >= total) s.money += 3000;
    world.saveProfile();
    setTimeout(() => world.notify(n >= total ? "Roteiro das igrejas históricas completo! R$ 3.100" : `Roteiro das igrejas históricas · ${n} de ${total} · R$ 100`, 4), 1800);
  }
  function sair(q) {
    const p = frente(q, 1.7);
    kit().world.move(p);
    if (dentro) dentro.grupos.forEach(o => { o.visible = false; });
    dentro = null;
    vista(true);
    atualizarPontos(true);
  }
  /** Monta com as peças do jogo antigo; o que elas registram em listas globais é recolhido para este interior. */
  function colher(K, q, fazer) {
    const n = K.points.length, p0 = K.places.length, r0 = K.world.rooms.length, h0 = K.hospitals.length;
    fazer();
    const pts = K.points.splice(n), lugares = K.places.splice(p0);
    K.hospitals.splice(h0);
    for (const r of K.world.rooms.slice(r0)) r.lightPower = 7;      // a luz do jogo segue o jogador; o padrão estoura em sala clara
    const s = { q, grupos: lugares.map(l => l.group), pontos: [], chegada: null };
    for (const p of pts) {
      if (p.label.startsWith("Entrar ·")) continue;
      if (/^Sair/.test(p.label)) { const a = q.cat === "terraco" ? 0 : 2.6; s.chegada = { x: p.x + Math.sin(p.yaw) * a, y: p.y, z: p.z + Math.cos(p.yaw) * a, yaw: p.yaw }; s.pontos.push({ ...p, use: () => sair(q) }); } else s.pontos.push(p);
    }
    return s;
  }
  function montar(q, K) {
    const y = ctx.altura(q.x, q.z), base = { id: "ilha-lugar-" + q.k, name: q.nome === "Edifício" ? "Edifício" : q.nome, street: "", yaw: Math.atan2(q.nx, q.nz), interno: true, y: y + I0 };
    const em = (w, d) => ({ ...base, x: q.x - q.nx * d / 2, z: q.z - q.nz * d / 2, w, d });
    if (q.cat === "shopping") return colher(K, q, () => K.mall({ ...em(q.grande ? 62 : 48, q.grande ? 42 : 32), andares: q.grande ? 4 : 2, street: "" }));
    if (q.cat === "hospital") return colher(K, q, () => K.hospital(em(38, 25)));
    return colher(K, q, () => sala(q, K, em));
  }
  /** O mesmo interior, na altura da calçada e atrás da fachada real: entra-se andando (vs-portas.js cuida do vão, da colisão e do carregamento). */
  const continuo = q => !noLugar(q);
  function montarRua(q) {
    const K = kit(), igreja = q.cat === "igreja", rec = igreja ? .7 : .3, y = q.terreo ? q.pe + .01 : ctx.altura(q.x + q.nx * .9, q.z + q.nz * .9) + .03, tam = {};
    if (q.terreo) q.planta ??= q.faz();
    const vao = q.semPlaca && !q.terreo ? 3 : q.terreo ? 2.75 + altPlaca(q) : Math.min(4.25, Math.max(3, q.alt - .3)) - altPlaca(q) - .08;
    const rua = { q, y, rec, igreja, presente: false, OW: igreja ? 1.35 : Math.max(1.5, Math.min(q.cat === "shopping" ? 12 : 7, q.w / 2 - .25)), OH: Math.max(2.3, Math.min(2.95, vao)), dw: 1.15, fila: [], etapas: [], giro: igreja || !!q.planta?.giro, piso2: q.planta?.piso2 ?? 0, tabua: q.planta?.piso };
    if (q.cat === "predio" && !q.planta) { q.planta = window.VSPlantas?.portaria?.(q); if (q.planta) { rua.giro = !!q.planta.giro; rua.piso2 = q.planta.piso2 ?? 0; rua.tabua = q.planta.piso; } }
    if (q.planta) { rua.OW = q.planta.OW ?? q.planta.dw ?? 1.15; rua.dw = q.planta.dw ?? 1.15; rua.OH = q.planta.OH ?? 2.5; }
    const base = { id: "vs-rua-" + q.k, name: q.nome, street: "", yaw: Math.atan2(q.nx, q.nz), interno: true, rua: true, fora: () => !rua.presente, y };
    const em = (w, d) => (tam.w = w, tam.d = d, { ...base, x: q.x - q.nx * (d / 2 + rec), z: q.z - q.nz * (d / 2 + rec), w, d });
    const col = K.world.colliders, c0 = col.all.length, r0 = K.world.rooms.length;
    const s = colher(K, q, () => {
      if (q.cat === "shopping") { rua.dw = 3.25; K.mall({ ...em(q.grande ? 62 : 48, q.grande ? 42 : 32), andares: q.grande ? 4 : 2 }); for (let a = 0; a < (q.grande ? 4 : 2); a++) rua.etapas.push(() => enfeitar(q, K, em, "shopping", a)); }
      else if (q.cat === "hospital") { rua.dw = 2.4; K.hospital(em(38, 25)); rua.etapas.push(() => enfeitar(q, K, em, "hospital", 0)); }
      else sala(q, K, em, rua);
    });
    rua.OW = Math.max(rua.OW, rua.dw + (rua.giro ? 0 : .1)); rua.OW = Math.min(rua.OW, tam.w / 2 - .5);
    s.colisores = col.all.slice(c0); s.salas = K.world.rooms.splice(r0); for (const r of s.salas) r.lightPower = q.planta?.luz ?? 2.6;
    s.pontos = s.pontos.filter(p => !/^Sair/.test(p.label));
    // a mobília pesada vem depois, uma etapa por vez (um andar do shopping, por exemplo)
    s.etapas = rua.etapas.map(f => () => { const n = col.all.length, e = colher(K, q, f); e.colisores = col.all.slice(n); return e; }); delete rua.etapas;
    return Object.assign(s, rua, { rua, W: tam.w / 2, prof: tam.d + rec, H: Math.max(...s.salas.map(r => r.y1)) - y });
  }
  /** Shopping e hospital vêm prontos do jogo; aqui entram luminárias, forro, pilares, vitrines e mobília. */
  function enfeitar(q, K, em, tipo, a) {
    const loja = tipo === "shopping", [w, d] = loja ? (q.grande ? [62, 42] : [48, 32]) : [38, 25], b = K.place({ ...em(w, d), id: "vs-enfeite-" + q.k + "-" + a }), { box, shape, W, D } = b, LUZ = 0xfffbe8, MET = 0x4b5660;
    const verde = (x, y, z) => { for (let k = 0; k < 9; k++) { const g = k * 2.4, r = .12 + (k % 4) * .08; shape("cone", x + Math.cos(g) * r, y + .3 + (k * .37 % 1) * .6, z + Math.sin(g) * r * .8, .24, .8, .24, [0x3f6b39, 0x4d7f42, 0x35592f][k % 3], g, Math.cos(g) * .5, Math.sin(g) * .5); } };
    if (!loja) {
      box(0, 5.2, 0, W * 2 - .4, .06, D * 2 - .4, 0xeef1ef);
      for (let x = -W + 3; x < W; x += 4) for (let z = -D + 2.5; z < D; z += 4) box(x, 5.14, z, 1.8, .05, .5, LUZ);
      for (const l of [-1, 1]) { for (let i = 0; i < 5; i++) { const x = l * (5.2 + i * .75); box(x, .44, D - 3.4, .6, .08, .55, 0x2f7f86, true); box(x, .8, D - 3.1, .6, .62, .07, 0x2f7f86); box(x, .2, D - 3.4, .06, .4, .06, MET); } box(l * 4, .3, D - 1.6, .6, .6, .6, 0xe4e0d6, true); verde(l * 4, .5, D - 1.6); }
      return b.finish();
    }
    const passo = (2 * D - 7) / 4, fundo = Math.min(7.1, W * .33), TONS = [0xb5483a, 0x35506e, 0xd9a441, 0x4f8a8b, 0x2a2d33, 0xe6dfcc, 0x8a4a6b];
    {
      const y = a * 4.35, teto = y + 4.35 - .24;
      for (let x = -W + 9.5; x < W - 9; x += 4.2) for (let z = -D + 2.4; z < D - 1; z += 4) if (Math.abs(x) > 2.6 || z > 10 || z < -11) box(x, teto, z, 1.7, .05, .42, LUZ);
      for (const l of [-1, 1]) {
        const f = l * (W - fundo) - l * .02;
        box(f - l * .9, teto - .12, 0, .5, .2, 2 * D - 2, 0xd8d2c4); box(f - l * .9, teto - .24, 0, .16, .04, 2 * D - 3, LUZ);
        for (let i = 0; i < 4; i++) {
          const z0 = -D + 3.6 + (i + .5) * passo;
          for (const e of [-1, 1]) {                             // vitrine: caixa clara, manequins e fita de luz
            const zv = z0 + e * (passo + 2.35) / 4, lar = (passo - 2.35) / 2 - .3;
            box(f - l * .06, y + 1.5, zv, .04, 2.2, lar, 0xf3efe4); box(f - l * .1, y + 2.62, zv, .06, .06, lar, LUZ); box(f - l * .3, y + .12, zv, .55, .24, lar, 0x6b5138, true);
            for (let k = -1; k <= 1; k++) { const zz = zv + k * lar * .3, t = TONS[(i * 5 + k + 1 + a * 3 + (e + 1)) % 7], x = f - l * .3; box(x, y + .62, zz, .2, .75, .26, TONS[(i * 3 + k + a + 4) % 7]); box(x, y + 1.27, zz, .24, .56, .4, t); shape("cylinder", x, y + 1.6, zz, .09, .12, .09, 0xe9ddcb); shape("sphere", x, y + 1.76, zz, .2, .25, .2, 0xe9ddcb); }
          }
        }
      }
      for (const l of [-1, 1]) for (const z of [-D + 5, D - 5]) { box(l * 10.4, y + 2.1, z, .62, 4.2, .62, 0xe9e4d8, true); box(l * 10.4, y + .16, z, .8, .32, .8, 0x8a7a64); }
      for (const l of [-1, 1]) { for (const z of [2, -5.3]) for (const e of [-.6, 0, .6]) verde(l * 6.3 + e, y + .4, z); box(l * 6.3, y + .42, D - 6, 1.8, .1, .6, 0x8a6242, true); box(l * 6.3, y + .2, D - 6, 1.5, .4, .1, MET); }
      if (a === 0) for (const l of [-1, 1]) { const x = l * 8, z = -D + 8; box(x, .55, z, 2.6, 1.1, 1.6, 0x7c1d2a, true); box(x, 1.13, z, 2.8, .07, 1.8, 0xe9e4d8); box(x, 2.6, z, 2.8, .4, 1.8, 0x7c1d2a); for (const [ex, ez] of [[-1.2, -.7], [1.2, -.7], [-1.2, .7], [1.2, .7]]) box(x + ex, 1.8, z + ez, .07, 1.4, .07, MET); box(x, 2.38, z, 2, .04, 1, LUZ); }
    }
    b.finish();
  }
  const visitou = q => { const w = kit().world; w.notify(q.nome, 2); if (q.historica) carimbar(q, w); atualizarPontos(); };
  function sala(q, K, em, rua) {
    const W2 = { banco: [15, 13], mercado: [24, 18], loja: [18, 15], hotel: [18, 14], policia: [18, 14], academia: [18, 14], escola: [16, 13], predio: [12, 11], igreja: [11, 21] }[q.cat] ?? [14, 13];
    const lanche = /mcdonald|burger king|subway/i.test(q.nome), unicred = /unicred/i.test(q.nome);
    const pl = q.planta, grande = /havan|koerich|milium|atacad|bistek|angeloni/i.test(q.nome), [w, d] = pl ? pl.tam : grande ? [36, 26] : lanche ? [20, 17] : unicred ? [18, 15] : W2, H = pl ? pl.H : grande ? 5.4 : q.cat === "igreja" ? 7 : lanche ? 4.2 : 3.7;
    const site = em(w, d), b = K.place(site), { box, slab, shape, label, pos, room, W, D } = b, { world, points } = K;
    const marca = MARCAS.find(m => m[0].test(q.nome)), cor = parseInt((marca?.[1] ?? (CORES[q.cat] ?? CORES.loja)[0]).slice(1), 16), CLARO = 0xe9e4d8, MAD = 0x8a6242, MET = 0x4b5660, PRETO = 0x24282d;
    const piso = { banco: 0xaeb0ac, bar: 0x6b4a33, restaurante: 0x9a7452, cafe: 0xa9835e, hospital: 0xe1e8e3, academia: 0x3b3f44, predio: 0xa89c86, igreja: 0x8f5f3e, hotel: 0xc9b99c }[q.cat] ?? 0xb9b5aa;
    K.frame(b, 0, H, pl?.parede ?? CLARO);
    slab(0, 0, W * 2, D * 2, 0, pl?.chao ?? piso);
    box(0, H - .08, 0, W * 2, .16, D * 2, 0xf1efe8);
    if (rua) {
      // frente aberta para a rua: porta no meio, vitrine de vidro dos lados, parede no resto
      const OW = rua.OW = Math.min(rua.OW, W - .5), OH = rua.OH, dw = rua.dw, f = D + rua.rec / 2;
      box(0, (H + OH) / 2, D, OW * 2, H - OH, .22, CLARO, true); box(0, OH + .06, f, OW * 2 + .2, .12, rua.rec + .1, MET);
      box(0, -.06, f, OW * 2, .12, rua.rec + .16, piso); slab(0, f, dw * 2, rua.rec + .5, 0, piso, .1);
      for (const l of [-1, 1]) {
        box(l * (W + OW) / 2, H / 2, D, W - OW, H, .22, CLARO, true); box(l * (OW + .05), OH / 2, f, .1, OH, rua.rec + .1, MET, true);
        const v = OW - dw; if (v < .15) continue;
        const cx = l * (dw + OW) / 2;
        box(cx, .2, D, v, .4, .16, cor, true); box(cx, (OH + .4) / 2, D, v, OH - .4, .05, null, true); box(l * dw, OH / 2, D, .09, OH, .14, MET);
        for (let k = 1; k < v / 1.6; k++) box(l * (dw + k * 1.6), OH / 2, D, .06, OH, .1, MET);
      }
      if (!pl?.semSaida) label("SAÍDA", 0, Math.min(H - .3, OH + .32), D - .13, 1.5, .28, Math.PI);
    } else {
      // frente: vitrine opaca clara (a rua de verdade está lá embaixo) e porta no meio
      for (const l of [-1, 1]) { box(l * (W / 2 + .75), H / 2, D, W - 1.5, H, .22, CLARO, true); box(l * (W / 2 + .75), 1.75, D - .13, W - 2.3, 2.1, .05, 0xbfd9e6); for (const t of [-.5, 0, .5]) box(l * (W / 2 + .75) + t * (W - 2.3), 1.75, D - .17, .07, 2.2, .06, MET); }
      box(0, H / 2, D, 3, H, .2, 0x9fb4c0, true); box(0, 1.25, D - .13, .06, 2.5, .05, MET); for (const l of [-1, 1]) box(l * 1.45, 1.35, D - .13, .1, 2.7, .08, MET);
      label("SAÍDA", 0, 2.95, D - .2, 1.7, .32, Math.PI);
    }
    const ponto = (lx, lz, texto, use, nivel = 0, range = 1.9) => points.push({ ...pos(lx, lz, nivel), range, label: texto, use });
    const planta = (lx, lz, y = 0) => { box(lx, y + .3, lz, .46, .6, .46, 0xd9d4c8, true); box(lx, y + .61, lz, .4, .03, .4, 0x4a3526); for (let k = 0; k < 11; k++) { const g = k * 2.4, r = .1 + (k % 4) * .06, h = y + .75 + (k * .37 % 1) * .75; shape("cone", lx + Math.cos(g) * r, h, lz + Math.sin(g) * r, .2, .75, .2, [0x3f6b39, 0x4d7f42, 0x35592f][k % 3], g, Math.cos(g) * .5, Math.sin(g) * .5); } };
    if (pl) {
      pl.monta({ q, b, K, world, points, box, slab, ramp: b.ramp, shape, label, pos, room, W, D, H, rua, ponto, planta, site, subir: () => subir(q) });
      points.push({ ...pos(0, D - 1.3), yaw: site.yaw + Math.PI, range: 1.5, label: "Sair · " + q.nome, use() { } });
      b.finish(); return;
    }
    box(0, .06, -D + .2, W * 2, .12, .06, cor); box(0, H - .55, -D + .2, W * 2 - .4, .7, .06, cor);
    label(q.nome.toUpperCase().slice(0, 34), 0, H - .55, -D + .27, Math.min(W * 1.5, 1 + q.nome.length * .3), .5);
    for (let x = -W + 2.2; x < W - 1; x += 3.4) for (let z = -D + 2; z < D - 1; z += 3.6) box(x, H - .19, z, 1.1, .05, .3, 0xfffbe8);
    room(0, 0, W * 2, D * 2, 0, H);
    const gente = (seed, lx, lz, giro = 0, o = {}) => { const criar = () => { const a = world.makePerson(seed, { prop: true, ...o }), p = pos(lx, lz); a.root.position.set(p.x, p.y, p.z); a.root.rotation.y = site.yaw + giro; a.pose(.016, { mode: "idle", speed: 0 }); b.group.add(a.root); return a.root; }; if (rua) rua.fila.push(criar); else criar(); };
    const balcao = (lx, lz, larg, c = cor) => { box(lx, .52, lz, larg, 1.04, .75, c, true); box(lx, 1.07, lz, larg + .12, .07, .9, CLARO); };
    const mesa = (lx, lz) => { box(lx, .72, lz, .85, .06, .85, MAD, true); box(lx, .36, lz, .1, .7, .1, MET); for (const l of [-1, 1]) { box(lx + l * .85, .44, lz, .44, .06, .44, MAD); box(lx + l * .85, .22, lz, .08, .44, .08, MET); box(lx + l * 1.05, .72, lz, .06, .5, .44, MAD); } };
    const paga = (preco, vida, msg) => () => { const s = world.save; if (s.money < preco) { world.notify("Saldo insuficiente.", 2.2); return; } s.money -= preco; world.player.health = Math.min(100, world.player.health + vida); world.saveProfile(); world.notify(`${msg} · R$ ${preco}`, 2.6); };
    const semente = q.k * 7 + 11;
    if (q.cat === "banco") {
      balcao(0, -D + 2.4, W * 1.3);
      for (let i = -1; i <= 1; i++) { box(i * 2.6, 1.65, -D + 2.4, .06, 1.1, .7, 0xa9c4d2); gente(semente + i, i * 2.6 + 1.2, -D + 1.5, 0, { shirt: cor }); }
      for (let i = 0; i < 4; i++) { const z = D - 2.2 - i * 1.5; box(-W + .55, .85, z, .8, 1.7, 1, MET, true); box(-W + .97, 1.25, z, .05, .42, .6, 0x5fb0d8); box(-W + .97, .85, z, .06, .12, .6, cor); }
      label("CAIXA ELETRÔNICO", -W + .22, 2.35, D - 4.4, 4, .4, Math.PI / 2);
      for (let i = 0; i < 4; i++) box(W - 1.2, .42, D - 2.2 - i * .9, .7, .12, .7, cor, true);
      ponto(-W + 1.9, D - 4.4, "Caixa eletrônico · " + q.nome, () => {
        const s = world.save, dia = new Date().toDateString(), c = (s.ilhaBancos ??= {});
        if (c[q.nome] !== dia) { c[q.nome] = dia; s.money += 150; world.saveProfile(); world.notify("Rendimento do dia creditado · R$ 150", 2.8); }
        world.bank({ name: q.nome });          // tela de banco do próprio jogo: depósito e saque
      });
      if (unicred) {
        // agência da cooperativa: painel verde, mesas de gerente, sala de espera e plantas
        label("COOPERATIVA DE CRÉDITO", 0, 2.35, -D + .27, 5.4, .36);
        for (const l of [-1, 1]) { box(l * (W - .2), 1.9, -1, .08, 2.2, 6, 0x0b6b3a); label("Bem-vindo, cooperado", l * (W - .27), 2.2, -1, 4.6, .4, -l * Math.PI / 2); }
        for (const z of [-1.8, .9]) { const x = W - 3; box(x, .74, z, 1.5, .06, .8, MAD, true); box(x, .37, z, 1.3, .7, .06, MAD); box(x - .2, 1.02, z, .55, .36, .05, PRETO); for (const l of [-1, 1]) box(x, .45, z + l * .95, .55, .1, .5, 0x0b6b3a, true); gente(semente + 20 + z * 3 | 0, x, z - 1, 0, { shirt: 0x0b6b3a }); }
        for (const l of [-1, 1]) { planta(l * (W - .9), D - 1); }
        ponto(W - 3, 2.6, "Falar com a gerente · Unicred", () => { const s = world.save, h = new Date().toDateString(); if (s.nhGerente === h) { world.notify("Sobras do ano já creditadas. Volte amanhã!", 2.6); return; } s.nhGerente = h; s.money += 250; world.saveProfile(); world.notify("Distribuição de sobras da cooperativa · R$ 250", 3); });
      }
    } else if (lanche) {
      const mc = /mcdonald/i.test(q.nome), bk = /burger/i.test(q.nome), c1 = cor, c2 = mc ? 0xffc72c : bk ? 0xf5ebdc : 0xffc20d, pedido = mc ? "Lanche, batata e refri" : bk ? "Grelhado, batata e refri" : "Baguete de 30 cm e refri";
      // balcão com caixas, painéis de cardápio acesos e cozinha de inox atrás
      balcao(-1.6, -D + 3.6, W * 1.1, c1);
      for (let i = 0; i < 3; i++) { const x = -5.4 + i * 3.2; box(x, 1.32, -D + 3.6, .42, .34, .3, PRETO); box(x, 1.32, -D + 3.78, .36, .26, .03, 0x7fc4ea); gente(semente + i, x + .7, -D + 2.7, 0, { shirt: c1 }); }
      for (let i = 0; i < 5; i++) { const x = -6.6 + i * 2.5; box(x, 2.75, -D + 1.9, 2.3, .95, .08, PRETO); box(x, 2.95, -D + 1.96, 2, .34, .02, [0xd98a3d, 0xe9c46a, 0xb5483a, 0xf0e2c0, 0x8a4a1c][i]); for (let k = 0; k < 3; k++) box(x - .3 + (k & 1) * .1, 2.62 - k * .11, -D + 1.96, 1.2, .04, .02, 0xffffff); }
      for (const x of [-6.8, -4.2, -1.6, 1]) { box(x, .55, -D + .7, 2.3, 1.1, .8, 0xb9c0c4, true); box(x, 1.14, -D + .7, 2.3, .06, .86, 0xd9dee0); } box(-3, 2, -D + .7, 6, .7, .9, 0xa9b0b4);
      // lanches prontos na estufa
      for (let k = 0; k < 9; k++) { box(-5 + k * .8, 1.24, -D + .8, .3, .1, .3, 0xc98a42); box(-5 + k * .8, 1.31, -D + .8, .32, .04, .32, 0x5b8a34); box(-5 + k * .8, 1.37, -D + .8, .28, .08, .28, 0xd99a52); }
      // totens de autoatendimento
      for (const z of [-.6, 1.2]) { box(-W + 1, 1, z, .3, 2, .8, c1, true); box(-W + 1.17, 1.35, z, .03, 1, .62, 0x9fd6f2); box(-W + 1.18, 1.72, z, .03, .18, .5, c2); }
      label("PEÇA AQUI", -W + 1.2, 2.25, .3, 1.8, .3, Math.PI / 2);
      // sofás de encosto alto junto à parede e mesas soltas
      for (const z of [-2.6, 0, 2.6]) { const x = W - 1.9; box(x, .72, z, 1.5, .06, .8, 0xefe6d4, true); box(x, .36, z, .1, .7, .1, MET); for (const l of [-1, 1]) { box(x, .3, z + l * .85, 1.6, .5, .5, c1, true); box(x, .85, z + l * 1.1, 1.6, .7, .12, c1); } box(x - .3, .77, z, .5, .03, .36, 0xb5483a); box(x - .3, .84, z, .16, .1, .16, 0xc98a42); box(x - .08, .86, z + .06, .1, .16, .1, 0xffffff); }
      for (const x of [-3.6, -.6, 2.4]) mesa(x, 2.2);
      gente(semente + 9, W - 1.9, -1.8, Math.PI); gente(semente + 11, -2.7, 2.2, -Math.PI / 2); gente(semente + 13, -3.6, -.9, Math.PI);
      for (let x = -W + 1; x < W; x += 2) for (let z = -D + 5; z < D; z += 2) box(x + (z & 2 ? 1 : 0), .012, z, .96, .02, .96, z & 2 ? c2 : 0xd9d3c6);
      box(0, H - 1.25, -D + .2, W * 2 - .4, .14, .08, c2);
      ponto(-1.6, -D + 5, `Pedir · ${pedido} · R$ 32`, paga(32, 70, pedido + " na bandeja"));
      ponto(-W + 2.1, .3, "Sobremesa no totem · R$ 9", paga(9, 20, mc ? "Casquinha de baunilha" : "Sorvete com calda"));
    } else if (["restaurante", "bar", "cafe"].includes(q.cat)) {
      balcao(0, -D + 2.1, W * 1.35, q.cat === "bar" ? 0x4a2f1f : cor);
      for (const h of [1.5, 2.05]) { box(0, h, -D + .45, W * 1.4, .06, .4, MAD); for (let i = 0; i < 16; i++) box(-W * .65 + i * W * 1.3 / 15, h + .18, -D + .45, .1, .3, .1, [0x3b6b35, 0x8a4a1c, 0xc9b25a, 0x7c1f22][i % 4]); }
      for (let i = -2; i <= 2; i++) { box(i * 1.5, .74, -D + 3.1, .36, .06, .36, MAD); box(i * 1.5, .37, -D + 3.1, .06, .74, .06, MET); }
      for (const x of [-W + 2.2, 0, W - 2.2]) for (const z of [-.2, 2.6]) if (x || z < 2) mesa(x, z);
      gente(semente, -1, -D + 1.3, 0, { shirt: cor }); gente(semente + 5, W - 3.05, -.2, Math.PI / 2);
      const c = { bar: [18, 14, "Porção de polenta e chope"], cafe: [12, 12, "Café com cuca"], restaurante: [38, 45, "À la minuta servido"] }[q.cat];
      ponto(0, -D + 3.6, `Pedir · ${c[2]} · R$ ${c[0]}`, paga(...c));
    } else if (["mercado", "loja", "farmacia"].includes(q.cat)) {
      const n = Math.max(2, Math.floor((W * 2 - 4) / 3.1));
      for (let i = 0; i < n; i++) {
        const x = -W + 2.4 + i * (W * 2 - 4.8) / (n - 1), L = D * 2 - 7.5, z = -.9;
        const cor2 = [cor, 0xd9a441, 0x4f8a8b, 0xb5483a, 0x6a7fb0, 0xe6dfcc, 0x7d9a4c, 0xc7ccd1], sorte = v => { const r = Math.sin(v * 127.1 + i * 31.7) * 43758.5; return r - Math.floor(r); };
        box(x, .85, z, .1, 1.7, L, 0xdfe1df, true); box(x, .09, z, .98, .18, L, 0x59626a, true); box(x, 1.74, z, .16, .08, L, cor);
        for (const e of [-1, 1]) box(x, .86, z + e * (L / 2 + .02), .96, 1.72, .05, 0xd3d6d4, true);
        for (const h of [.18, .62, 1.06, 1.46]) for (const l of [-1, 1]) {
          box(x + l * .27, h + .02, z, .42, .03, L, 0xeceeec); box(x + l * .49, h + .015, z, .015, .06, L, 0xf4e6a0);
          // frentes de produto: blocos do mesmo item, com altura e fundo próprios
          for (let u = -L / 2 + .12, k = 0; u < L / 2 - .2; k++) { const v = h * 17 + l * 5 + k, lar = .34 + sorte(v) * .5, alt = .16 + sorte(v + 9) * (h > 1.4 ? .12 : .2), c = cor2[sorte(v + 4) * 8 | 0]; if (u + lar > L / 2) break; if (sorte(v + 2) > .07) { box(x + l * .29, h + .035 + alt / 2, z + u + lar / 2, .32, alt, lar - .05, c); box(x + l * .452, h + .035 + alt * .55, z + u + lar / 2, .006, alt * .34, lar - .14, 0xf6f3ea); } u += lar; }
        }
        if (i % 2 === 0) { box(x, 2.62, z + L / 2 - .4, 1.5, .42, .06, cor); label(({ mercado: ["MERCEARIA", "BEBIDAS", "LIMPEZA", "PADARIA", "HORTIFRUTI", "FRIOS"], loja: ["CASA", "MODA", "ESPORTE", "INFANTIL", "CALÇADOS", "OFERTAS"], farmacia: ["REMÉDIOS", "HIGIENE", "BELEZA", "INFANTIL"] }[q.cat])[(i / 2 | 0) % 4], x, 2.62, z + L / 2 - .36, 1.3, .28); }
      }
      if (grande) for (let k = 0; k < 4; k++) { const x = -W + 4 + k * 3.2; box(x, .45, D - 2.6, .7, .9, 2.1, 0x59626a, true); box(x, .93, D - 2.6, .74, .05, 2.2, PRETO); box(x + .1, 1.2, D - 3.4, .34, .3, .06, PRETO); box(x - .3, 1.6, D - 3.5, .05, 1.4, .05, MET); box(x - .3, 2.35, D - 3.5, .34, .24, .1, cor); }
      balcao(W - 2.6, D - 1.9, 2.6); gente(semente, W - 2.6, D - 1, Math.PI, { shirt: cor });
      const c = { mercado: [22, 25, "Compras do mercado"], loja: [45, 5, "Compra feita"], farmacia: [28, 50, "Remédio e curativo"] }[q.cat];
      ponto(W - 2.6, D - 2.9, `Comprar · R$ ${c[0]}`, paga(...c));
    } else if (q.cat === "policia" || q.cat === "bombeiros") {
      balcao(0, -.6, W * 1.1, 0x2b3a52); gente(semente, 0, -1.7, 0, { shirt: q.cat === "policia" ? 0x2f3c33 : 0x9c2b22 });
      for (const l of [-1, 1]) for (const z of [-D + 2, -D + 4.3]) { box(l * (W - 2.5), .74, z, 1.7, .06, .8, MAD, true); box(l * (W - 2.5), 1.05, z, .6, .4, .06, PRETO); }
      if (q.cat === "policia") for (let i = 0; i < 12; i++) box(-1.8 + i * .33, 1.35, -D + 3, .05, 2.7, .05, MET, true);
      for (let i = 0; i < 4; i++) box(-W + 1, .42, D - 2 - i * .9, .7, .12, .7, 0x35506e, true);
      ponto(0, .5, "Falar com o plantão", () => { const p = window.__mtaDebug.police, n = p?.level ?? 0; if (!n) { world.notify("Tudo tranquilo por aqui, segue o baile.", 2.6); return; } const v = n * 120; if (world.save.money < v) { world.notify(`A fiança custa R$ ${v}.`, 2.6); return; } world.save.money -= v; p.clear?.(); world.saveProfile(); world.notify(`Fiança paga · R$ ${v}`, 2.8); });
    } else if (q.cat === "academia") {
      for (const x of [-W + 2, -W + 4.5, W - 4.5, W - 2]) for (const z of [-D + 2.5, 0]) { box(x, .2, z, .9, .3, 1.9, PRETO, true); box(x, 1.1, z - .85, .8, .5, .08, 0x5fb0d8); box(x - .42, .75, z - .5, .06, .9, .06, MET); box(x + .42, .75, z - .5, .06, .9, .06, MET); }
      for (let i = 0; i < 6; i++) box(-2 + i * .8, .55, -D + .7, .5, .22, .3, PRETO);
      balcao(W - 3, D - 1.8, 2.6); gente(semente, 0, 0, 1, { shirt: 0xf5c518 });
      ponto(0, -D + 1.7, "Treinar", () => { world.player.health = 100; world.notify("Treino feito. Vida cheia.", 2.5); });
    } else if (q.cat === "igreja") {
      const fr = q.friso ?? 0xd9a23c, AZ = 0x5fa8c4;
      for (let z = D - 4.2; z > -D + 6; z -= 1.35) for (const l of [-1, 1]) { box(l * 2.9, .45, z, 3.5, .08, .42, MAD, true); box(l * 2.9, .78, z + .24, 3.5, .62, .07, MAD); for (const e of [-1.7, 1.7]) box(l * 2.9 + e, .4, z + .06, .07, .8, .5, MAD); }
      box(0, .02, 0, 1.3, .03, D * 2 - 1, 0x8c1f2a);                      // passadeira
      slab(0, -D + 2.6, W * 2, 5.1, .22, 0xb9a98c, .3); box(0, .72, -D + 3, 2.6, 1, .9, 0xf4efe2, true); box(0, 1.25, -D + 3, 2.8, .07, 1.05, 0xffffff);
      // retábulo dourado com nicho, colunas e crucifixo
      box(0, 2.6, -D + .5, 5.4, 4.6, .4, 0xf4efe2, true); for (const l of [-1, 1]) { for (const e of [1.5, 2.4]) { box(l * e, 2.5, -D + .85, .24, 3.7, .24, fr); box(l * e, 4.4, -D + .85, .42, .18, .42, fr); box(l * e, .7, -D + .85, .42, .3, .42, fr); } box(l * 1.95, 2.3, -D + .73, .6, 1.7, .08, AZ); box(l * 1.95, 2.1, -D + .82, .22, .8, .16, 0xe8dccb); }
      box(0, 4.7, -D + .8, 5.8, .3, .5, fr); box(0, 5.1, -D + .75, 3.2, .5, .3, fr); box(0, 5.5, -D + .75, 1.4, .4, .3, fr); box(0, 2.9, -D + .74, 1.8, 2.6, .1, AZ); box(0, 2.9, -D + .84, .14, 1.9, .1, MAD); box(0, 3.35, -D + .84, 1, .14, .1, MAD);
      for (const l of [-1, 1]) { for (let i = 0; i < 6; i++) box(l * (.5 + i * .16), 1.42, -D + 3, .05, .3, .05, 0xfff3c9); for (let z = -D + 7; z < D - 2; z += 4) { box(l * (W - .13), 3.6, z, .06, 2.4, 1.2, 0xbfd9e6); for (const [h, a, e] of [[2.3, .2, 1.7], [4.9, .2, 1.7]]) box(l * (W - .16), h, z, .14, a, e, fr); for (const e of [-.7, .7]) box(l * (W - .16), 3.6, z + e, .14, 2.6, .16, fr); } box(l * (W - .14), .55, 0, .08, 1.1, D * 2, fr); }
      for (let z = -D + 5.5; z < D; z += 3.6) box(0, H - .35, z, W * 2, .3, .26, MAD);           // caibros do forro
      box(0, 3.6, D - 1.6, W * 2, .16, 2.8, MAD); for (let x = -W + .4; x < W; x += .5) box(x, 4.1, D - 3, .06, .9, .06, MAD); box(0, 4.56, D - 3, W * 2, .08, .1, MAD);   // coro
      gente(semente, 2.6, D - 6.9, Math.PI); gente(semente + 3, -3.4, D - 9.6, Math.PI);
      ponto(0, -D + 4.6, "Acender uma vela", () => { world.player.health = 100; world.notify("Vela acesa. Vida restaurada.", 2.5); });
    } else if (q.cat === "escola") {
      box(0, 1.8, -D + .3, W * 1.2, 1.3, .06, 0x24493a);
      for (const x of [-4.5, -1.5, 1.5, 4.5]) for (const z of [-1.8, .4, 2.6]) { box(x, .7, z, 1.1, .05, .6, MAD, true); box(x, .42, z + .7, .45, .05, .45, cor); }
      gente(semente, 2, -D + 1.3);
    } else {
      // portaria, hotel, escritório, repartição
      balcao(0, -D + 2.5, 4.6, q.cat === "predio" || q.cat === "hotel" ? MAD : cor); gente(semente, 0, -D + 1.6, 0, { shirt: 0x31415c });
      for (const l of [-1, 1]) { box(l * (W - 1.5), .3, .8, 1, .36, 2.4, 0x6a5648, true); box(l * (W - 1.02), .62, .8, .18, .6, 2.4, 0x6a5648); box(l * (W - 3), .22, .8, .7, .34, 1.2, MAD, true); planta(l * (W - .9), D - 1.2); }
    }
    // elevador para o terraço de verdade nos prédios altos
    if (q.alt >= 15 && ["predio", "hotel", "escritorio", "banco", "publico"].includes(q.cat)) {
      const lx = -W + 2.4;
      box(lx, 1.25, -D + .3, 1.7, 2.5, .12, 0xaab2b8); box(lx, 1.25, -D + .37, .04, 2.4, .04, PRETO); box(lx + 1.1, 1.2, -D + .32, .16, .3, .06, 0xf0c766);
      label("ELEVADOR", lx, 2.72, -D + .36, 1.7, .3);
      ponto(lx, -D + 1.3, "Subir ao terraço", () => subir(q));
    }
    points.push({ ...pos(0, D - 1.3), yaw: site.yaw + Math.PI, range: 1.5, label: "Sair · " + q.nome, use() { } });
    b.finish();
  }
  /** Terraço na altura real do prédio, com guarda-corpo, deque e espreguiçadeiras. */
  function subir(q) {
    const K = kit(), ch = "t" + q.k;
    let s = feitos.get(ch);
    if (!s) {
      const y = ctx.altura(q.x, q.z) + q.alt + 1.1, w = 9, d = 8;
      s = colher(K, q, () => {
        const b = K.place({ id: "ilha-terraco-" + q.k, name: "Terraço", street: "", yaw: Math.atan2(q.nx, q.nz), interno: true, y, x: q.x - q.nx * (d / 2 + .3), z: q.z - q.nz * (d / 2 + .3), w, d }), { box, slab, label, W, D, pos } = b;
        slab(0, 0, W * 2, D * 2, 0, 0x9c7650, .3);
        for (const [x, z, lx, lz] of [[0, D, W * 2, .12], [0, -D, W * 2, .12], [W, 0, .12, D * 2], [-W, 0, .12, D * 2]]) { box(x, .5, z, lx, 1, lz, 0xa9c8d6, true); box(x, 1.04, z, lx + .06, .08, lz + .06, 0x4b5660); }
        for (const x of [-2.6, 2.6]) { box(x, .28, D - 1.9, .75, .12, 1.9, 0xefeae0, true); box(x, .55, D - 2.8, .75, .55, .12, 0xefeae0); }
        box(-W + .8, .4, -D + .8, .6, .8, .6, 0x8f8a7c, true); box(-W + .8, 1.2, -D + .8, .9, .9, .9, 0x3f6b39);
        box(1.8, 1.3, -D + .5, 2.2, 2.6, .8, 0xd8d3c6, true); box(1.8, 1.1, -D + .93, 1.3, 2.2, .06, 0xaab2b8); label("ELEVADOR", 1.8, 2.4, -D + .95, 1.5, .26);
        K.points.push({ ...pos(1.8, -D + 1.8), yaw: Math.atan2(q.nx, q.nz), range: 1.4, label: "Sair · descer à rua", use() { } });
        b.finish();
      });
      s.terraco = true;
      feitos.set(ch, s);
    }
    dentro?.grupos.forEach(o => { o.visible = false; });
    dentro = s; s.grupos.forEach(o => { o.visible = true; });
    vista(true);
    K.world.move(s.chegada);
    K.world.notify("Terraço · a cidade daqui de cima.", 2.5);
    atualizarPontos(true);
  }
  function atualizarPontos() {
    pontos.length = 0;
    const porta = window.VSPortas;
    if (dentro) { pontos.push(...dentro.pontos); return; }
    if (porta?.dentro) { if (!window.VSPlantas?.aluno) pontos.push(...porta.dentro.pontos); return; }
    const p = window.__mtaDebug.player.pos;
    pontos.push(...window.MTACidadeNH?.pontos(p) ?? [], ...window.VSMissoes?.pontos(p) ?? [], ...window.VSBourbon?.pontos(p) ?? [], ...window.VSZoo?.pontos(p) ?? [], ...window.VSDudu?.pontos(p) ?? [], ...window.VSGente?.pontos(p) ?? [], ...window.VSOnibus?.pontos(p) ?? [], ...window.VSCentro?.pontos(p) ?? [], ...window.VSPlantas?.pontos?.(p) ?? [], ...window.VSPraca?.pontos(p) ?? []);
    if (window.MTACidadeNH?.viagem) return;
    for (const q of perto(p.x, p.z, 45)) {
      if (noLugar(q)) continue;
      if (porta?.aberta(q)) continue;       // esta porta já está aberta: é só entrar andando
      const f = frente(q, 1.3), l = Math.hypot(p.x - f.x, p.z - f.z);
      if (l < 30) pontos.push({ ...f, range: q.grande ? 5 : 2.4, rise: 3, label: "Entrar · " + (q.nome === "Edifício" ? "edifício" : q.nome), use: () => entrar(q) });
    }
  }
  let t = 0;
  function quadro(agora) {
    if (!ctx || agora < t) return;
    t = agora + 300;
    const d = window.__mtaDebug, p = d.player?.pos;
    if (!p || p.x < 10000 || d.state === "title") return;
    // saiu por outro caminho (viagem, hospital, prisão): desmonta a visita
    if (dentro && Math.hypot(p.x - dentro.q.x, p.z - dentro.q.z) + Math.max(0, Math.abs(p.y - dentro.chegada.y) - 22) > 90) { dentro.grupos.forEach(o => { o.visible = false; }); dentro = null; }
    if (dentro && !dentro.terraco) vista(false);
    atualizarPontos();
    if (!dentro && (Math.hypot(p.x - px, p.z - pz) > 22 || assinatura === "") && ctx.pronto(p.x, p.z)) { px = p.x; pz = p.z; montarPlacas(p.x, p.z); }
  }
  /** Ícones no mapa grande: só de perto, e primeiro os de serviço. */
  const LETRA = { banco: ["$", "#e8c468"], policia: ["P", "#8fb4ff"], bombeiros: ["B", "#ff9d7a"], hospital: ["H", "#ff8f86"], shopping: ["S", "#f3a6d0"], mercado: ["M", "#ffc78a"], bar: ["b", "#ffcf5a"], restaurante: ["r", "#ffb37c"], hotel: ["h", "#c7d3e6"], cultura: ["c", "#d8a8e8"], posto: ["g", "#8fe0a0"], igreja: ["✝", "#f6efd9"], feira: ["M", "#ffc78a"] };
  const icones = m => lista.filter(q => q.cat !== "predio" && LETRA[q.cat] && (m < 2 || m < 7 && ["banco", "policia", "bombeiros", "hospital", "shopping"].includes(q.cat) || q.cat === "shopping" || q.historica)).map(q => ({ nome: q.nome, x: q.x, z: q.z, letra: LETRA[q.cat][0], cor: LETRA[q.cat][1] }));
  return Object.freeze({ lista, referencias, pontos, preparar, quadro, perto, entrar, sair, subir, icones, feitos, continuo, montarRua, visitou, chegaram, foram, get dentro() { return dentro; } });
})();
