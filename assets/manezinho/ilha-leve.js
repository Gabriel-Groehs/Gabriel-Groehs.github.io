/* Floripa TA — carros e pedestres distantes mais leves, com a mesma aparência.
   Carro a mais de 62 m: as peças sem textura viram uma malha só, com cor, metal, brilho e luz própria guardados em cada vértice
   (não é a silhueta de 19/12/2026, que trocava a cor e simplificava a forma). Lanternas e peças com textura continuam sendo as originais.
   Pedestre a mais de 34 m: cílios, sobrancelha, dentes, olhos e forro do tornozelo deixam de ser desenhados.
   ROLLBACK: MTAIlhaLeve.ligar(false) no console, ou ?inteiros na URL. Nada do carro original é alterado, só a camada de desenho. */
window.MTAIlhaLeve = (() => {
  "use strict";
  const LONGE = 62, VOLTA = 54, MIUDO = 34, FORA = 31, MAX = 70, DETALHE = /eyebrow|eyelash|low-poly|teeth|tongue|ankle_lining|hairline|scalp_roots/i;
  const est = { carros: 0, modelos: 0, pessoas: 0, msMax: 0, erros: 0, pecas: 0 };
  let ligado = !new URLSearchParams(location.search).has("inteiros"), d = null, T = null, rodada = 0;
  const modelos = new Map(), juntos = new Map(), mats = new Map(), pessoas = new Map();

  function material(transp, side, ref) {
    const k = +transp + "|" + side + "|" + (ref.envMap?.uuid ?? "") + "|" + (ref.envMapIntensity ?? 1).toFixed(1);
    if (mats.has(k)) return mats.get(k);
    const m = new T.StandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 1, metalness: 1, side, transparent: transp, depthWrite: !transp });
    m.name = "carro junto"; if (ref.envMap) m.envMap = ref.envMap; m.envMapIntensity = ref.envMapIntensity ?? 1;
    m.onBeforeCompile = p => {
      p.vertexShader = "attribute vec2 brilho; attribute vec3 acesa; varying vec2 vBrilho; varying vec3 vAcesa;\n" + p.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvBrilho = brilho; vAcesa = acesa;");
      p.fragmentShader = "varying vec2 vBrilho; varying vec3 vAcesa;\n" + p.fragmentShader.replace("#include <roughnessmap_fragment>", "float roughnessFactor = vBrilho.x;").replace("#include <metalnessmap_fragment>", "float metalnessFactor = vBrilho.y;").replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += vAcesa;");
    };
    mats.set(k, m); return m;
  }
  const visivel = (o, ate) => { for (let q = o; q && q !== ate; q = q.parent) if (!q.visible) return false; return true; };
  /** Peças que podem entrar na malha única: visíveis, sem textura, sem animação própria. */
  function pecas(car) {
    const l = [];
    car.group.traverse(o => {
      if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o.__mtaJunto || !visivel(o, car.group)) return;
      const m = o.material, g = o.geometry;
      if (Array.isArray(m) || !m || m === car.tailMat || m === car.poolMat || !(m.isMeshStandardMaterial) || m.map || m.alphaMap || m.emissiveMap || m.normalMap || m.blending === 2 || !g?.attributes.position || !g.attributes.normal || g.drawRange.start || Object.keys(g.morphAttributes).length) return;
      l.push(o);
    });
    return l;
  }
  const assina = (car, l) => { let s = car.key + "|" + (car.color ?? 0) + "|" + !!car.lightsOn + "|" + l.length; let n = 0; for (const o of l) n += o.geometry.attributes.position.count; return s + "|" + n; };
  /** Monta aos poucos: devolve o controle a cada 2.000 vértices, para nunca travar um quadro. */
  function* constroi(car, l) {
    const base = car.group; base.updateMatrixWorld(true);
    const M4 = base.matrixWorld.constructor, inv = new M4().copy(base.matrixWorld).invert(), rel = new Map(l.map(o => [o, new M4().multiplyMatrices(inv, o.matrixWorld)])), v = new T.Vector3(), lotes = new Map();
    for (const o of l) {
      const q = o.material, k = +!!(q.transparent && q.opacity < 1) + "|" + (q.side ?? 0) + "|" + (q.envMapIntensity ?? 1).toFixed(1);
      (lotes.get(k) ?? lotes.set(k, []).get(k)).push(o);
    }
    const saida = [], esf = l[0].geometry.boundingSphere?.clone() ?? (l[0].geometry.computeBoundingSphere(), l[0].geometry.boundingSphere.clone()); esf.center.set(0, .7, 0); esf.radius = 6.5; if (/bus|onibus|truck|caminh|carreta/i.test(car.key)) esf.radius = 14;
    for (const [k, os] of lotes) {
      let nv = 0, ni = 0;
      for (const o of os) { nv += o.geometry.attributes.position.count; ni += (o.geometry.index ?? o.geometry.attributes.position).count; }
      if (nv > 260000) return null;
      const transp = k[0] === "1", P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), C = new Uint16Array(nv * 4), B = new Uint8Array(nv * 2), A = new Float32Array(nv * 3), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
      let a = 0, b = 0;
      for (const o of os) {
        const m = rel.get(o), g = o.geometry, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, q = o.material, e = m.elements, vira = m.determinant() < 0, usaCor = q.vertexColors && c;
        // normal pela matriz de cofatores: certa mesmo com escala diferente em cada eixo
        const c0 = [e[5] * e[10] - e[6] * e[9], e[6] * e[8] - e[4] * e[10], e[4] * e[9] - e[5] * e[8]], c1 = [e[2] * e[9] - e[1] * e[10], e[0] * e[10] - e[2] * e[8], e[1] * e[8] - e[0] * e[9]], c2 = [e[1] * e[6] - e[2] * e[5], e[2] * e[4] - e[0] * e[6], e[0] * e[5] - e[1] * e[4]], sg = vira ? -1 : 1;
        const cor = q.color, op = transp ? q.opacity : 1, em = q.emissive, ei = q.emissiveIntensity ?? 1, r = Math.round(q.roughness * 255), t = Math.round(q.metalness * 255);
        for (let i = 0; i < p.count; i++) {
          if (i % 1000 === 999) yield; const w = a + i; v.set(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(m); P[w * 3] = v.x; P[w * 3 + 1] = v.y; P[w * 3 + 2] = v.z;
          const x = n.getX(i), y = n.getY(i), z = n.getZ(i), X = sg * (c0[0] * x + c1[0] * y + c2[0] * z), Y = sg * (c0[1] * x + c1[1] * y + c2[1] * z), Z = sg * (c0[2] * x + c1[2] * y + c2[2] * z), h = Math.hypot(X, Y, Z) || 1;
          N[w * 4] = X / h * 127; N[w * 4 + 1] = Y / h * 127; N[w * 4 + 2] = Z / h * 127;
          C[w * 4] = Math.min(1, cor.r * (usaCor ? c.getX(i) : 1)) * 65535; C[w * 4 + 1] = Math.min(1, cor.g * (usaCor ? c.getY(i) : 1)) * 65535; C[w * 4 + 2] = Math.min(1, cor.b * (usaCor ? c.getZ(i) : 1)) * 65535; C[w * 4 + 3] = op * 65535;
          B[w * 2] = r; B[w * 2 + 1] = t; if (em) { A[w * 3] = em.r * ei; A[w * 3 + 1] = em.g * ei; A[w * 3 + 2] = em.b * ei; }
        }
        const ix = g.index, q3 = (ix ?? p).count;
        for (let i = 0; i < q3; i += 3) { if (i % 12000 === 11997) yield; const f = j => (ix ? ix.getX(i + j) : i + j) + a; I[b + i] = f(0); I[b + i + 1] = f(vira ? 2 : 1); I[b + i + 2] = f(vira ? 1 : 2); }
        a += p.count; b += q3;
      }
      const G = new T.BufferGeometry(), at = (x, s, y) => new T.BufferAttribute(x, s, y);
      G.setAttribute("position", at(P, 3)); G.setAttribute("normal", at(N, 4, true)); G.setAttribute("color", at(C, 4, true)); G.setAttribute("brilho", at(B, 2, true)); G.setAttribute("acesa", at(A, 3)); G.setIndex(at(I, 1)); G.boundingSphere = esf.clone(); yield;
      saida.push([G, material(transp, +k.split("|")[1], os[0].material), transp]);
    }
    return saida;
  }
  function solta(car) {
    const j = juntos.get(car); if (!j) return;
    for (const m of j.malhas) m.parent?.remove(m);
    for (const [o, mask] of j.fora) if (o.layers.mask === 1 << FORA) o.layers.mask = mask;
    juntos.delete(car);
  }
  let obra = null;
  function trabalha() {
    if (!obra) return;
    const t = performance.now(); let r = null;
    try { do r = obra.passos.next(); while (!r.done && performance.now() - t < 2.5); if (r.done) { modelos.set(obra.s, r.value); est.modelos++; obra = null; } }
    catch (e) { est.erros++; console.warn("Carro junto:", obra.key, e.message); modelos.set(obra.s, null); obra = null; }
    est.obraMax = Math.max(est.obraMax ?? 0, performance.now() - t);
    if (obra) setTimeout(trabalha, 8);
  }
  function carros(c) {
    const vivos = new Set(d.traffic.cars), dono = d.player?.car;
    for (const car of juntos.keys()) if (!vivos.has(car)) solta(car);
    for (const car of vivos) {
      const j = juntos.get(car), dist = Math.hypot(car.pos.x - c.x, car.pos.y - c.y, car.pos.z - c.z);
      if (car === dono || car.driver === "player" || car.dead || car.sunk || car.isHeli || car.isJet || car.isBoat || !car.group?.parent || dist < (j ? VOLTA : LONGE)) { if (j) solta(car); continue; }
      const l = pecas(car), s = assina(car, l);
      if (j?.s === s) continue;
      if (l.length < 4) { if (j) solta(car); continue; }
      let mod = modelos.get(s);
      if (mod === undefined) { if (!obra) { obra = { s, key: car.key, passos: constroi(car, l) }; trabalha(); } if (j) solta(car); continue; }
      modelos.delete(s); modelos.set(s, mod);
      if (j) solta(car);
      if (!mod) continue;
      const malhas = mod.map(([g, m, t]) => { const o = new T.Mesh(g, m); o.name = "carro junto"; o.__mtaJunto = true; o.castShadow = false; o.receiveShadow = !t; o.matrixAutoUpdate = false; car.group.add(o); o.matrixWorld.copy(car.group.matrixWorld); return o; /* carro parado não recalcula as peças: a malha já nasce no lugar */ });
      juntos.set(car, { s, malhas, fora: l.map(o => { const m = o.layers.mask === 1 << FORA ? 1 : o.layers.mask; o.layers.mask = 1 << FORA; return [o, m]; }) });
    }
    if (modelos.size > MAX) { const uso = new Set([...juntos.values()].map(j => j.s)); for (const [s, mod] of modelos) { if (modelos.size <= MAX) break; if (uso.has(s)) continue; mod?.forEach(q => q[0].dispose()); modelos.delete(s); } }
    est.carros = juntos.size;
  }
  let V = null;
  function gente(c) {
    if (rodada % 8 === 0) {
      const achados = new Set(); d.scene.traverse(o => { if (o.name === "pedestre-texturizado") achados.add(o); });
      for (const o of pessoas.keys()) if (!achados.has(o)) pessoas.delete(o);
      for (const o of achados) { const l = []; o.traverse(m => { if (m.isMesh && DETALHE.test(m.name + "|" + (m.material?.name ?? ""))) l.push(m); }); pessoas.set(o, l); }
    }
    let n = 0; V ??= new T.Vector3();
    for (const [o, l] of pessoas) { if (!l.length) continue; V.setFromMatrixPosition(o.matrixWorld); const longe = V.distanceTo(c) > MIUDO; if (longe) n++; for (const m of l) m.layers.mask = longe ? 1 << FORA : 1; }
    est.pessoas = n;
  }
  function varre() {
    if (!d?.traffic?.cars || d.state === "title") return;
    const t = performance.now(); rodada++;
    try { const c = d.camera.position; if (ligado) { carros(c); gente(c); } } catch (e) { if (est.erros++ < 3) console.warn("Leve:", e.message); }
    est.msMax = Math.max(est.msMax, performance.now() - t);
  }
  function ligar(v) { ligado = !!v; if (!ligado && d) { for (const car of [...juntos.keys()]) solta(car); for (const l of pessoas.values()) for (const m of l) m.layers.mask = 1; est.carros = est.pessoas = 0; } }
  const espera = setInterval(() => { d = window.__mtaDebug; if (!d?.T3 || !d.scene || document.documentElement.dataset.jogo !== "floripa") return; clearInterval(espera); T = d.T3; setInterval(varre, 130); }, 300);
  return Object.freeze({ est, ligar, get ligado() { return ligado; }, juntos });
})();
