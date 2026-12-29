/* Floripa TA — aquecimento da placa de vídeo: evita telas paradas na primeira vez que algo aparece.
   1. Programa compilado não é jogado fora: o reflexo do céu, por exemplo, descartava o seu e compilava de novo a cada troca de hora.
      A quantidade é limitada pelas variantes que existem (cerca de cem).
   2. As sombras de pessoas e objetos têm variantes próprias (com pele, com textura, com recorte), que só compilavam
      quando a primeira pessoa chegava perto. Aqui cada uma é desenhada uma vez na tela de título, num triângulo sem área.
   3. Vidro de dupla face é desenhado em uma passada (desempenho.js, "vidros"), mas era preparado para duas: aqui já é marcado antes.
   4. Vidro com "transmissão" (cabine de helicóptero) obrigava a desenhar a cena opaca inteira mais uma vez por quadro, só para
      aparecer através dele. Vira vidro translúcido, como o dos carros. ?transmissao mantém o original.
   ROLLBACK: ?semaquecer na URL. */
window.MTAIlhaAquece = (() => {
  "use strict";
  const est = { guardados: 0, variantes: 0, erro: "" };
  if (new URLSearchParams(location.search).has("semaquecer")) return est;
  let d = null;
  function guardar() {
    const l = d.renderer.info.programs;
    if (!l || l.__guarda) return;
    l.__guarda = true;
    for (const p of l) { p.usedTimes++; est.guardados++; }
    l.push = function (...ps) { for (const p of ps) { p.usedTimes++; est.guardados++; } return Array.prototype.push.apply(this, ps); };
  }
  const original = new URLSearchParams(location.search).has("transmissao");
  function vidroComum(m) {
    if (original || !(m.transmission > 0)) return;
    const t = m.transmission; est.transmissao = (est.transmissao ?? 0) + 1;
    m.transmission = 0; m.transparent = true; m.opacity = Math.min(m.opacity, 1 - .62 * t); m.depthWrite = false; m.roughness = Math.min(m.roughness, .12);
    m.color.multiplyScalar(.45);
  }
  function vidros() {
    const R = d.renderer, compila = R.compile;
    if (R.__vidros || /[?&]perf=[^&]*-vidros/.test(location.search)) return;
    R.__vidros = true;
    d.scene.traverse(o => { for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) vidroComum(m); });
    R.compile = function (cena, ...resto) {
      cena.traverse(o => { for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) { vidroComum(m); if (m.transparent && m.side === 2) m.forceSinglePass = true; } });
      return compila.call(this, cena, ...resto);
    };
  }
  function sombras() {
    const T = d.T3; let pele = null, inst = null;
    d.scene.traverse(o => { if (o.isSkinnedMesh && o.skeleton?.bones.length) pele ??= o; else if (o.isInstancedMesh) inst ??= o; });
    if (!pele) return false;
    const g = new T.BufferGeometry(), at = (n, v, k) => g.setAttribute(n, new T.BufferAttribute(new v(3 * k), k));
    at("position", Float32Array, 3); at("normal", Float32Array, 3); at("uv", Float32Array, 2); at("skinIndex", Uint16Array, 4); at("skinWeight", Float32Array, 4);
    for (let i = 0; i < 3; i++) g.attributes.skinWeight.array[i * 4] = 1;
    const c = document.createElement("canvas"); c.width = c.height = 4;
    let mapa = null; d.scene.traverse(o => { if (!mapa && o.material?.map?.isTexture) mapa = o.material.map; });
    const grupo = new T.Group(); grupo.name = "aquece:sombras";
    for (const lado of [0, 2]) for (const [m, corte] of [[null, 0], [mapa, 0], [mapa, .5]]) for (const tipo of ["pele", "solta", "inst"]) {
      const mat = new T.BasicMaterial({ side: lado, map: m, alphaTest: corte }), o = tipo === "pele" ? new pele.constructor(g, mat) : tipo === "inst" ? inst && new inst.constructor(g, mat, 1) : new T.Mesh(g, mat);
      if (!o) continue;
      if (tipo === "pele") o.bind(pele.skeleton, pele.bindMatrix);
      o.castShadow = true; o.frustumCulled = false; grupo.add(o); est.variantes++;
    }
    d.scene.add(grupo);
    // some depois de alguns segundos de tela; os programas ficam
    setTimeout(() => { d.scene.remove(grupo); g.dispose(); for (const o of grupo.children) o.material.dispose(); }, 7000);
    return true;
  }
  const t = setInterval(() => {
    try {
      d = window.__mtaDebug;
      if (!d?.renderer?.info?.programs || !d.scene) return;
      guardar(); vidros();
      if (d.state && sombras()) clearInterval(t);
    } catch (e) { est.erro = e.message; clearInterval(t); console.warn("ilha-aquece:", e.message); }
  }, 120);
  return est;
})();
