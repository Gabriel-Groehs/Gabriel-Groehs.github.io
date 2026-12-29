/* Floripa TA — carros e pedestres distantes mais leves, com a mesma aparência.
   Carro a mais de 62 m: as peças sem textura viram uma malha só, com cor, metal, brilho e luz própria guardados em cada vértice
   (não é a silhueta de 19/12/2026, que trocava a cor e simplificava a forma). Lanternas e peças com textura continuam sendo as originais.
   Pedestre a mais de 34 m: cílios, sobrancelha, dentes, olhos e forro do tornozelo deixam de ser desenhados.
   Pedestre a mais de 60 m: pele, roupa e cabelo viram uma malha só, com a cor da textura guardada em cada vértice, no mesmo esqueleto;
   os ossos são recalculados em um de cada dois quadros (um de cada quatro além de 110 m).
   ROLLBACK: MTAIlhaLeve.ligar(false) no console, ou ?inteiros na URL. Nada do carro original é alterado, só a camada de desenho. */
window.MTAIlhaLeve = (() => {
  "use strict";
  const LONGE = 62, VOLTA = 54, MIUDO = 34, FORA = 31, MAX = 70, DETALHE = /eyebrow|eyelash|low-poly|teeth|tongue|ankle_lining|hairline|scalp_roots/i;
  const est = { carros: 0, modelos: 0, pessoas: 0, msMax: 0, erros: 0, pecas: 0 };
  let ligado = !new URLSearchParams(location.search).has("inteiros"), d = null, T = null, rodada = 0;
  const modelos = new Map(), juntos = new Map(), mats = new Map(), pessoas = new Map();

  function material(transp, side, ref, dono = "") {      // dono: pessoas têm o seu, para o programa com esqueleto ser preparado antes de aparecer
    const k = dono + +transp + "|" + side + "|" + (ref.envMap?.uuid ?? "") + "|" + (ref.envMapIntensity ?? 1).toFixed(1);
    if (mats.has(k)) return mats.get(k);
    const m = new T.StandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 1, metalness: 1, side, transparent: transp, depthWrite: !transp });
    m.name = "carro junto"; if (ref.envMap) m.envMap = ref.envMap; m.envMapIntensity = ref.envMapIntensity ?? 1;
    m.onBeforeCompile = p => {
      p.vertexShader = "attribute vec2 brilho; attribute vec3 acesa; varying vec2 vBrilho; varying vec3 vAcesa;\n" + p.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvBrilho = brilho; vAcesa = acesa;");
      p.fragmentShader = "varying vec2 vBrilho; varying vec3 vAcesa;\n" + p.fragmentShader.replace("#include <roughnessmap_fragment>", "float roughnessFactor = vBrilho.x;").replace("#include <metalnessmap_fragment>", "float metalnessFactor = vBrilho.y;").replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += vAcesa;");
    };
    mats.set(k, m); if (!aquecido && ref.envMap) aquecer(ref); return m;
  }
  /** As três variantes do carro junto são compiladas de uma vez, com um triângulo sem área cada. */
  let aquecido = false;
  function aquecer(ref) {
    aquecido = true;
    const g = new T.BufferGeometry(); for (const [n, k] of [["position", 3], ["normal", 3], ["color", 4], ["brilho", 2], ["acesa", 3]]) g.setAttribute(n, new T.BufferAttribute(new Float32Array(3 * k), k));
    const l = [[true, 2], [true, 0], [false, 2], [false, 0]].map(([t, s]) => { const o = new T.Mesh(g, material(t, s, ref)); o.frustumCulled = false; o.receiveShadow = !t; d.scene.add(o); return o; });
    setTimeout(() => { for (const o of l) d.scene.remove(o); }, 6000);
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
  /* ---------- pedestre distante numa peça só ---------- */
  const LONGE_G = 60, VOLTA_G = 52, FUNDO_G = 110, modelosG = new Map(), juntosG = new Map(), telas = new Map(), ritmo = new Map();
  let obraG = null, esferaBase = null, juntar = true;
  const linear = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
  function tela(map) {
    if (telas.has(map)) return telas.get(map);
    let r = null;
    try { const L = 128, k = document.createElement("canvas"); k.width = k.height = L; const x = k.getContext("2d", { willReadFrequently: true }); x.drawImage(map.image, 0, 0, L, L); r = { L, p: x.getImageData(0, 0, L, L).data }; } catch { /* imagem ilegível: a pessoa fica como está */ }
    telas.set(map, r); return r;
  }
  function pecasG(o) {
    const l = []; let sk = null, serve = true;
    o.traverse(m => {
      if (!m.isSkinnedMesh || m.__mtaJunto || !visivel(m, o) || DETALHE.test(m.name + "|" + (m.material?.name ?? ""))) return;
      const k = m.material, g = m.geometry;
      if (Array.isArray(k) || !k?.isMeshStandardMaterial || k.transparent || k.alphaTest || k.alphaMap || Object.keys(g.morphAttributes).length || !g.attributes.normal || !g.attributes.skinIndex || k.map && !g.attributes.uv) return;
      sk ??= m;
      if (!m.bindMatrix.equals(sk.bindMatrix) || m.bindMode !== sk.bindMode) { serve = false; return; }
      l.push(m);
    });
    return serve && l.length > 1 ? l : null;
  }
  /** Cada peça pode trazer o seu esqueleto com os mesmos ossos: faz a lista única e diz para onde vai cada índice. */
  function ossos(l) {
    const bones = [], inv = [], onde = new Map(), mapas = l.map(m => m.skeleton.bones.map((b, i) => {
      const e = m.skeleton.boneInverses[i], q = onde.get(b) ?? onde.set(b, []).get(b); let k = q.find(j => inv[j].equals(e));
      if (k === undefined) { k = bones.push(b) - 1; inv.push(e); q.push(k); }
      return k;
    }));
    return { bones, inv, mapas };
  }
  const assinaG = l => l.map(m => m.geometry.uuid + m.material.uuid + (m.material.color?.getHexString() ?? "")).join("|");
  function* constroiG(l) {
    let nv = 0, ni = 0; for (const m of l) { nv += m.geometry.attributes.position.count; ni += (m.geometry.index ?? m.geometry.attributes.position).count; }
    const P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), C = new Uint16Array(nv * 4), B = new Float32Array(nv * 2), SI = new Uint16Array(nv * 4), SW = new Float32Array(nv * 4), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let a = 0, b = 0, dois = false; const { mapas } = ossos(l);
    for (const m of l) {
      const O = mapas[l.indexOf(m)], g = m.geometry, A = g.attributes, p = A.position, n = A.normal, u = A.uv, si = A.skinIndex, sw = A.skinWeight, k = m.material, cor = k.color, r = k.roughness ?? 1, mt = k.metalness ?? 0;
      let img = null, e = null; if (k.map) { img = tela(k.map); if (!img) return null; k.map.updateMatrix(); e = k.map.matrix.elements; }
      dois ||= k.side === 2;
      for (let i = 0; i < p.count; i++) {
        if (i % 1500 === 1499) yield;
        const w = a + i; P[w * 3] = p.getX(i); P[w * 3 + 1] = p.getY(i); P[w * 3 + 2] = p.getZ(i);
        N[w * 4] = n.getX(i) * 127; N[w * 4 + 1] = n.getY(i) * 127; N[w * 4 + 2] = n.getZ(i) * 127;
        let R = 1, G = 1, Z = 1;
        if (img) { const x = u.getX(i), y = u.getY(i); let s = e[0] * x + e[3] * y + e[6], v = e[1] * x + e[4] * y + e[7]; if (k.map.flipY) v = 1 - v; s -= Math.floor(s); v -= Math.floor(v); const q = ((v * img.L | 0) * img.L + (s * img.L | 0)) * 4; R = linear(img.p[q]); G = linear(img.p[q + 1]); Z = linear(img.p[q + 2]); }
        C[w * 4] = Math.min(1, R * cor.r) * 65535; C[w * 4 + 1] = Math.min(1, G * cor.g) * 65535; C[w * 4 + 2] = Math.min(1, Z * cor.b) * 65535; C[w * 4 + 3] = 65535;
        B[w * 2] = r; B[w * 2 + 1] = mt;
        SI[w * 4] = O[si.getX(i)]; SI[w * 4 + 1] = O[si.getY(i)]; SI[w * 4 + 2] = O[si.getZ(i)]; SI[w * 4 + 3] = O[si.getW(i)];
        SW[w * 4] = sw.getX(i); SW[w * 4 + 1] = sw.getY(i); SW[w * 4 + 2] = sw.getZ(i); SW[w * 4 + 3] = sw.getW(i);
      }
      const ix = g.index, q = (ix ?? p).count; for (let i = 0; i < q; i++) { if (i % 12000 === 11999) yield; I[b + i] = (ix ? ix.getX(i) : i) + a; }
      a += p.count; b += q;
    }
    const G = new T.BufferGeometry(), at = (x, s, y) => new T.BufferAttribute(x, s, y);
    G.setAttribute("position", at(P, 3)); G.setAttribute("normal", at(N, 4, true)); G.setAttribute("color", at(C, 4, true)); G.setAttribute("brilho", at(B, 2)); G.setAttribute("skinIndex", at(SI, 4)); G.setAttribute("skinWeight", at(SW, 4)); G.setIndex(at(I, 1));
    return [G, material(false, dois ? 2 : 0, l[0].material, "g")];
  }
  function trabalhaG() {
    if (!obraG) return;
    const t = performance.now(); let r = null;
    try { do r = obraG.passos.next(); while (!r.done && performance.now() - t < 2); if (r.done) { modelosG.set(obraG.s, r.value ?? null); obraG = null; } }
    catch (e) { est.erros++; console.warn("Pessoa junta:", e.message); modelosG.set(obraG.s, null); obraG = null; }
    if (obraG) setTimeout(trabalhaG, 8);
  }
  function soltaG(o) { const j = juntosG.get(o); if (!j) return; j.malha.parent?.remove(j.malha); j.malha.skeleton.dispose(); for (const m of j.fora) if (m.layers.mask === 1 << FORA) m.layers.mask = 1; juntosG.delete(o); }
  function juntaG(o, dist) {
    const j = juntosG.get(o);
    if (!juntar || dist < (j ? VOLTA_G : LONGE_G)) { if (j) soltaG(o); return; }
    if (j) return;
    const l = pecasG(o); if (!l) return;
    if (!esferaBase) { const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(3), 3)); g.computeBoundingSphere(); esferaBase = g.boundingSphere; }
    const s = assinaG(l), mod = modelosG.get(s);
    if (mod === undefined) { if (!obraG) { obraG = { s, passos: constroiG(l) }; trabalhaG(); } return; }
    if (!mod) return;
    const z = l[0], m = new z.constructor(mod[0], mod[1]);
    m.name = "pessoa junta"; m.__mtaJunto = true; m.castShadow = false; m.receiveShadow = z.receiveShadow; m.bindMode = z.bindMode;
    m.position.copy(z.position); m.quaternion.copy(z.quaternion); m.scale.copy(z.scale); z.parent.add(m); m.updateWorldMatrix(true, false);
    const { bones, inv } = ossos(l), sk = new z.skeleton.constructor(bones, inv), r = ritmo.get(o), anda = sk.update; sk.update = function () { if (!r?.pula) anda.call(this); };
    m.bind(sk, z.bindMatrix);
    // fora da câmera não se desenha: esfera de 1,5 m em volta do corpo, no espaço da peça
    const M4 = m.matrixWorld.constructor, meio = new T.Vector3().setFromMatrixPosition(o.matrixWorld); meio.y += .9;
    const esc = Math.min(...[0, 4, 8].map(k => Math.hypot(m.matrixWorld.elements[k], m.matrixWorld.elements[k + 1], m.matrixWorld.elements[k + 2]))) || 1;
    m.boundingSphere = esferaBase.clone(); m.boundingSphere.center.copy(meio.applyMatrix4(new M4().copy(m.matrixWorld).invert())); m.boundingSphere.radius = 1.5 / esc; m.frustumCulled = true;
    for (const q of l) q.layers.mask = 1 << FORA;
    juntosG.set(o, { malha: m, fora: l });
  }
  /** De longe os ossos andam em um de cada dois (ou quatro) quadros. */
  function compasso(o, dist) {
    let r = ritmo.get(o);
    if (!r) {
      const normal = o.updateMatrixWorld; let n = Math.random() * 4 | 0;
      r = { cada: 1, pula: false }; ritmo.set(o, r);
      o.updateMatrixWorld = function (f) { r.pula = r.cada > 1 && ++n % r.cada !== 0; if (!r.pula) normal.call(this, r.cada > 1 || f); };
      const sks = new Set(); o.traverse(m => { if (m.isSkinnedMesh) sks.add(m.skeleton); });
      for (const sk of sks) { const u = sk.update; sk.update = function () { if (!r.pula) u.call(this); }; }
    }
    r.cada = !ligado || !juntar || dist < LONGE_G ? 1 : dist < FUNDO_G ? 2 : 4;
  }
  let V = null;
  function gente(c) {
    if (rodada % 8 === 0) {
      const achados = new Set(); d.scene.traverse(o => { if (o.name === "pedestre-texturizado") achados.add(o); });
      for (const o of pessoas.keys()) if (!achados.has(o)) { pessoas.delete(o); soltaG(o); const r = ritmo.get(o); if (r) r.cada = 1; }
      for (const o of achados) { const l = []; o.traverse(m => { if (m.isMesh && DETALHE.test(m.name + "|" + (m.material?.name ?? ""))) l.push(m); }); pessoas.set(o, l); }
    }
    let n = 0; V ??= new T.Vector3();
    for (const [o, l] of pessoas) { V.setFromMatrixPosition(o.matrixWorld); const dist = V.distanceTo(c), longe = dist > MIUDO; compasso(o, dist); juntaG(o, dist); if (!l.length) continue; if (longe) n++; for (const m of l) m.layers.mask = longe ? 1 << FORA : 1; }
    est.pessoas = n; est.pessoasJuntas = juntosG.size;
  }
  function varre() {
    if (!d?.traffic?.cars || d.state === "title") return;
    // programa de placa de vídeo já compilado fica até o fim da sessão: refazê-lo parava a tela por até 0,7 s
    for (const p of d.renderer.info.programs) if (!p.preso) { p.preso = true; p.usedTimes++; }
    const t = performance.now(); rodada++;
    try { const c = d.camera.position; if (ligado) { carros(c); gente(c); } } catch (e) { if (est.erros++ < 3) console.warn("Leve:", e.message); }
    est.msMax = Math.max(est.msMax, performance.now() - t);
  }
  function ligar(v) { ligado = !!v; if (!ligado && d) { for (const car of [...juntos.keys()]) solta(car); for (const o of [...juntosG.keys()]) soltaG(o); for (const r of ritmo.values()) r.cada = 1; for (const l of pessoas.values()) for (const m of l) m.layers.mask = 1; est.carros = est.pessoas = 0; } }
  const espera = setInterval(() => { d = window.__mtaDebug; if (!d?.T3 || !d.scene || document.documentElement.dataset.jogo !== "floripa") return; clearInterval(espera); T = d.T3; setInterval(varre, 130); }, 300);
  return Object.freeze({ est, ligar, pessoasJuntas: v => { juntar = !!v; }, get ligado() { return ligado; }, juntos });
})();
