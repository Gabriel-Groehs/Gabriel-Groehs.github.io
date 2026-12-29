/* Vale dos Sinos GTA — ruas cheias de carros parados junto ao meio-fio.
   Longe, cada modelo é uma malha congelada e repetida como instância (poucos desenhos para centenas de carros).
   Perto do jogador a instância sai e entra o carro de verdade, que se pode abrir, dirigir e bater. Entra depois de nh-mundo.js. */
window.VSEstacionados = (() => {
  "use strict";
  const est = { vagas: 0, visiveis: 0, reais: 0, modelos: 0, desenhos: 0, vertices: 0, erro: "" }, RAIO = 210,  MAX = 110, DETALHE = 58;
  const MODELOS = [["cruze_ltz_2014", 4], ["vinish_sport_sedan", 5], ["mint_muscle", 2], ["grand_tourer", 2], ["muscle_coupe", 1]], CORES = [0xcfd1cf, 0xcfd1cf, 0xb0b4b7, 0xb9bdc0, 0x8b9095, 0x55595d, 0x1b1d1f, 0x1b1d1f, 0x7a1a1c, 0xa3161b, 0x1f3a63, 0x2c5b84, 0x6a5a48, 0x3c4b3a];
  const SENHA = 0xfe20fd;      // cor que nenhum carro usa: o material que a recebe é a lataria
  const I = window.MTAIlha; if (!I || new URLSearchParams(location.search).get("estacionados") === "0") return Object.freeze({ est });
  let d = null, T = null, Inst = null, modelos = [], pronto = false, grupo = null; const porLadrilho = new Map(), reais = new Map();
  const acaso = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };

  /** Congela o carro no nível de detalhe médio: junta as malhas por material e guarda qual delas é a lataria. */
  function congelar(key) {
    const c = d.traffic.addCar(key, d.player.pos.x, d.player.pos.z, 0, { color: SENHA }), r = [];
    try {
      c.setDetailed?.(false); c.setLOD?.(true); c.setFar2?.(false); c.group.position.set(0, 0, 0); c.group.rotation.set(0, 0, 0); c.group.updateMatrixWorld(true);
      const inv = c.group.matrixWorld.clone().invert(), por = new Map(), v = new T.Vector3();
      c.group.traverse(o => {
        if (!o.isMesh || o.isInstancedMesh || !o.geometry.attributes.position) return; for (let a = o; a && a !== c.group.parent; a = a.parent) if (!a.visible) return;
        const mats = [o.material].flat(), m = mats[0]; if (!m || m.transparent && m.blending !== 1 || m.opacity < .15) return;
        const tinta = m.color?.getHex() === SENHA || Boolean(c.special?.paint && [c.special.paint].flat().includes(m)), k = m.uuid, e = por.get(k) ?? por.set(k, { m, tinta, p: [], n: [], u: [], c: [], i: [] }).get(k), g = o.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, K = g.attributes.color, M = inv.clone().multiply(o.matrixWorld), b = e.p.length / 3, q = M.elements;
        for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); e.p.push(v.x, v.y, v.z); if (N) { const x = N.getX(i), y = N.getY(i), z = N.getZ(i), X = q[0] * x + q[4] * y + q[8] * z, Y = q[1] * x + q[5] * y + q[9] * z, Z = q[2] * x + q[6] * y + q[10] * z, L = Math.hypot(X, Y, Z); if (L > 1e-4) e.n.push(X / L, Y / L, Z / L); else e.n.push(0, 1, 0); } else e.n.push(0, 1, 0); e.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); e.c.push(...K ? [K.getX(i), K.getY(i), K.getZ(i)] : [1, 1, 1]); }
        if (g.index) for (let i = 0; i < g.index.count; i++) e.i.push(b + g.index.getX(i)); else for (let i = 0; i < P.count; i++) e.i.push(b + i);
      });
      for (const e of por.values()) { const g = new T.BufferGeometry(), A = (n, a, s) => g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), s)); A("position", e.p, 3); A("normal", e.n, 3); A("uv", e.u, 2); if (e.m.vertexColors) A("color", e.c, 3); g.setIndex(e.i); const mat = e.m.clone(); if (e.tinta) { mat.color?.setHex(0xffffff); } r.push({ g, m: mat, tinta: e.tinta, v: e.p.length / 3 }); }
    } finally { d.traffic.removeCar(c); }
    return r;
  }
  /** Versão de longe: vértices agrupados numa grade de 13 cm e só duas malhas, a lataria (que recebe a cor) e o resto. */
  function simples(ps) {
    const G = .13, r = [];
    for (const tinta of [true, false]) {
      const P = [], N = [], K = [], X = [], ch = new Map();
      for (const p of ps) {
        if (!!p.tinta !== tinta) continue; const a = p.g.attributes.position.array, n = p.g.attributes.normal.array, ix = p.g.index.array, cor = p.m.color ?? { r: .4, g: .4, b: .4 }, f = p.m.map ? .55 : 1, id = new Int32Array(a.length / 3), vidro = p.m.transparent;
        for (let i = 0; i < id.length; i++) { const x = a[i * 3], y = a[i * 3 + 1], z = a[i * 3 + 2], lado = Math.abs(n[i * 3]) > .7 ? 1 : n[i * 3 + 1] > .7 ? 2 : 0, k = Math.round(x / G) + "," + Math.round(y / G) + "," + Math.round(z / G) + "," + lado + (tinta ? "" : p.m.uuid); let q = ch.get(k); if (q === undefined) { q = P.length / 3; ch.set(k, q); P.push(x, y, z); N.push(0, 0, 0); K.push(...tinta ? [1, 1, 1] : vidro ? [.02, .03, .04] : [cor.r * f, cor.g * f, cor.b * f]); } N[q * 3] += n[i * 3]; N[q * 3 + 1] += n[i * 3 + 1]; N[q * 3 + 2] += n[i * 3 + 2]; id[i] = q; }
        for (let i = 0; i < ix.length; i += 3) { const u = id[ix[i]], v = id[ix[i + 1]], w = id[ix[i + 2]]; if (u !== v && v !== w && u !== w) X.push(u, v, w); }
      }
      if (!X.length) continue; for (let i = 0; i < N.length; i += 3) { const L = Math.hypot(N[i], N[i + 1], N[i + 2]); if (!(L > .01)) { N[i] = N[i + 2] = 0; N[i + 1] = 1; continue; } N[i] /= L; N[i + 1] /= L; N[i + 2] /= L; }   // normal nula vira NaN e apaga a tela no brilho
      const g = new T.BufferGeometry(), A = (k, a) => g.setAttribute(k, new T.BufferAttribute(new Float32Array(a), 3)); A("position", P); A("normal", N); A("color", K); g.setIndex(X); r.push({ g, m: new T.StandardMaterial({ vertexColors: true, roughness: tinta ? .34 : .6, metalness: tinta ? .25 : .1, side: 2 }), tinta, v: P.length / 3 });
    }
    return r;
  }
  async function preparar() {
    const ini = d.scene; ini.traverse(o => { if (!Inst && o.isInstancedMesh) Inst = o.constructor; }); if (!Inst) return false;
    grupo = new T.Group(); grupo.name = "estacionados"; d.scene.add(grupo);
    for (const [key, peso] of MODELOS) {
      if (!d.vehicle(key)) continue; await new Promise(r => setTimeout(r, 120)); const ps = congelar(key); if (!ps.length) continue;
      const monta = (l, n, longe) => l.map(p => { const m = new Inst(p.g, p.m, n); m.count = 0; m.frustumCulled = false; m.matrixAutoUpdate = false; m.castShadow = p.tinta; m.receiveShadow = false; if (p.tinta) { const c = m.instanceMatrix.constructor; m.instanceColor = new c(new Float32Array(n * 3).fill(1), 3); } grupo.add(m); est.desenhos++; est[longe ? "longe" : "vertices"] = (est[longe ? "longe" : "vertices"] ?? 0) + p.v; return m; });
      modelos.push({ key, peso, ms: monta(ps, 24), ml: monta(simples(ps), MAX, true), L: d.vehicle(key).L ?? 4.5, l: [] });
    }
    // os shaders compilam em segundo plano, com o mesmo alvo da cena, antes de a frota aparecer
    grupo.visible = false; const R = d.renderer, antes = R.getRenderTarget(), alvo = window.MTAPrecompile?.alvo?.() ?? null; let c;
    try { if (alvo) R.setRenderTarget(alvo); c = R.compileAsync(grupo, d.camera, d.scene); } finally { R.setRenderTarget(antes); }
    await Promise.race([c, new Promise(r => setTimeout(r, 12000))]); grupo.visible = true;
    est.modelos = modelos.length; return modelos.length > 0;
  }
  const dePasseio = e => /calçad|escadaria/i.test(e.name || ""); let pp = null; const paradas = () => pp ??= (window.VSParadasDados ?? []).map(q => [q[0] + I.OX, q[1]]);
  /** Vagas de um ladrilho: encostadas no meio-fio, longe das esquinas, mais cheias nas ruas de comércio. */
  function vagas(t) {
    const l = [], total = modelos.reduce((s, m) => s + m.peso, 0);
    for (const e of I.near(t.cx, t.cz)) {
      if (!(e.tipo > 0) || e.bridge || e.len < 46 || e.w < 6.4 || e.w > 15 || e.speed > 16 || e.median || dePasseio(e) || Math.floor(((e.a.x + e.b.x) / 2 - I.OX) / I.LADO) !== t.i || Math.floor((e.a.z + e.b.z) / 2 / I.LADO) !== t.j) continue;
      const loja = window.MTAIlhaLugares?.perto((e.a.x + e.b.x) / 2, (e.a.z + e.b.z) / 2, 45).length ?? 0, cheio = Math.min(.72, .22 + loja * .05);
      const um = e.w < 11.5, lados = um ? [acaso(e.a.x, e.b.z) < .5 ? 1 : -1] : [1, -1]; if (um) e.vsLado = lados[0];
      for (const lado of lados) for (let s = 19; s < e.len - 18; s += 6.1) {
        const h = acaso(e.a.x + s, e.a.z + lado * 7); if (h > cheio) continue;
        { const [px, pz] = I.noEixo(e, s); if (paradas().some(q => Math.hypot(q[0] - px, q[1] - pz) < 17)) continue; }
        const [x0, z0, dx, dz] = I.noEixo(e, s), n = e.w / 2 - 1.05, x = x0 - dz * lado * n, z = z0 + dx * lado * n; let q = acaso(x, z) * total, k = 0; while ((q -= modelos[k].peso) > 0 && k < modelos.length - 1) k++;
        const L = 1.9, yaw = Math.atan2(dx, dz) + ((e.oneway ? e.oneway < 0 : lado < 0) ? Math.PI : 0), ha = I.height(x + dx * L, z + dz * L), hb = I.height(x - dx * L, z - dz * L), y = (ha + hb) / 2; if (Math.abs(ha - hb) > 1) continue;
        l.push({ x, y, z, yaw, inc: Math.atan2(ha - hb, L * 2) * ((e.oneway ? e.oneway < 0 : lado < 0) ? -1 : 1), k, cor: CORES[acaso(z, x) * CORES.length | 0], real: null, levado: false });
      }
    }
    est.vagas += l.length; return l;
  }
  let ux = NaN, uz = NaN, sujo = true;
  function ciclo() {
    if (!d) { const g = window.__mtaDebug; if (!g?.scene || !g.traffic || g.state !== "play") return; d = g; T = d.T3; }
    if (d.state !== "play") return;
    if (!pronto) { if (pronto === null) return; pronto = null; preparar().then(v => { pronto = v; }).catch(e => { est.erro = String(e.stack ?? e).slice(0, 300); }); return; }
    const p = d.player.pos, roda = d.player.mode === "car", PERTO = roda ? 17 : 7, LONGE = PERTO + 11, REAIS = roda ? 3 : 2;      // o carro de verdade custa muitos desenhos: só os que dá para tocar
    for (const [k, l] of porLadrilho) if (!I.tiles.get(k)?.montado) { for (const v of l) if (v.real) { reais.delete(v); v.real = null; } est.vagas -= l.length; porLadrilho.delete(k); sujo = true; }
    for (const t of I.tiles.values()) if (t.montado && t.col && !porLadrilho.has(t.chave) && Math.hypot(t.cx - p.x, t.cz - p.z) < RAIO + 360) { porLadrilho.set(t.chave, vagas(t)); sujo = true; break; }
    // troca instância por carro de verdade, e devolve à vaga quem ficou parado no lugar
    for (const [v, c] of reais) {
      const longe = Math.hypot(v.x - p.x, v.z - p.z), mexeu = !d.traffic.cars.includes(c) || Math.hypot(c.pos.x - v.x, c.pos.z - v.z) > 1.2 || c.driver || c.dead || c.hp < (c.vsHp ?? 0) - 1;
      if (mexeu) { reais.delete(v); v.levado = true; v.real = null; c.persistent = false; } else if (longe > LONGE && d.player.car !== c && d.player.lastCar !== c) { d.traffic.removeCar(c); reais.delete(v); v.real = null; sujo = true; }
    }
    if (reais.size < REAIS) {
      let m = null, md = PERTO; for (const l of porLadrilho.values()) for (const v of l) if (!v.real && !v.levado) { const q = Math.hypot(v.x - p.x, v.z - p.z); if (q < md) { md = q; m = v; } }
      if (m) { const livre = !d.traffic.cars.some(c => Math.hypot(c.pos.x - m.x, c.pos.z - m.z) < 4.2); if (livre) { const t0 = performance.now(), c = d.traffic.addCar(modelos[m.k].key, m.x, m.z, m.yaw, { color: m.cor, persistent: true }); c.vsHp = c.hp; m.real = c; reais.set(m, c); est.trocaMs = Math.max(est.trocaMs ?? 0, Math.round(performance.now() - t0)); sujo = true; } }
    }
    est.reais = reais.size; if (!sujo && Math.hypot(p.x - ux, p.z - uz) < 18) return; sujo = false; ux = p.x; uz = p.z;
    const l = []; for (const a of porLadrilho.values()) for (const v of a) if (!v.real && !v.levado) { const q = Math.hypot(v.x - p.x, v.z - p.z); if (q < RAIO) l.push([q, v]); } l.sort((a, b) => a[0] - b[0]);
    for (const m of modelos) m.n = m.p = 0; let total = 0; const cor = modelos[0].ms[0].material.color.clone();
    const bx = Math.round(p.x), bz = Math.round(p.z); grupo.position.set(bx, 0, bz); grupo.updateMatrixWorld(true);
    for (const [q, v] of l) {
      const m = modelos[v.k], det = q < DETALHE && m.p < 24, i = det ? m.p : m.n; if (i >= (det ? 24 : MAX)) continue; const c = Math.cos(v.yaw), s = Math.sin(v.yaw), a = Math.cos(v.inc), b = Math.sin(v.inc);
      for (const o of det ? m.ms : m.ml) { o.instanceMatrix.array.set([c, 0, -s, 0, -s * b, a, -c * b, 0, s * a, b, c * a, 0, v.x - bx, v.y, v.z - bz, 1], i * 16); if (o.instanceColor) { cor.setHex(v.cor); o.instanceColor.array.set([cor.r, cor.g, cor.b], i * 3); } }
      if (det) m.p++; else m.n++; total++;
    }
    for (const m of modelos) for (const [l, n] of [[m.ms, m.p], [m.ml, m.n]]) for (const o of l) { o.count = n; o.visible = n > 0; o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; } est.visiveis = total;
  }
  setInterval(() => { try { ciclo(); } catch (e) { est.erro = String(e.stack ?? e).slice(0, 300); } }, 180);
  return Object.freeze({ est, reais, porLadrilho, get modelos() { return modelos; } });
})();
