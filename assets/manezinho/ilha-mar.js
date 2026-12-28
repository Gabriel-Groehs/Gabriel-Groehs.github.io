/* Manezinho GTA — vida nas praias da ilha real: guarda-sóis, cadeiras, postos de guarda-vidas e barcos ao longo da costa.
   Dados em ilha/mar.js (gerado por scripts/manezinho/ilha/mar.py). */
window.MTAIlhaPraia = (() => {
  "use strict";
  const D = window.MTAIlhaMar, I = window.MTAIlha;
  if (!D || !I) return undefined;
  const PERTO = 420, est = { sois: 0, ladrilhos: 0 };

  // barcos que circulam, por região: lagoa, norte da ilha, baías, mar aberto
  const FROTA = [
    ["lagoa", ["canoa", "baleeira", "jetski", "jetski", "passeio", "lancha", "catamara"]],
    ["norte", ["jetski", "jetski", "jetski", "lancha", "lancha", "catamara", "catamara", "iate", "passeio", "pirata_escuna", "pirata_brigue"]],
    ["baías", ["lancha", "lancha", "jetski", "jetski", "catamara", "iate", "baleeira", "traineira", "passeio", "pirata_escuna", "pirata_brigue"]],
    ["mar aberto", ["traineira", "traineira", "lancha", "jetski", "jetski", "catamara", "baleeira", "iate", "pirata_escuna"]]];
  const rotas = D.circuitos.map(([tipo, c]) => {
    const pts = [];
    for (let k = 0; k < c.length; k += 2) pts.push([c[k], c[k + 1]]);
    return { name: FROTA[tipo][0], types: FROTA[tipo][1], pts };
  });
  if (window.MTARotasBarco) window.MTARotasBarco.splice(0, Infinity, ...rotas);
  else window.MTARotasIlha = rotas;

  // ---------------------------------------------------------------- peças
  let T = null, Inst = null, pano = null, base = null, posto = null, matPano = null, matBase = null;
  const COR = [0xc8102e, 0xf2b705, 0x1b6ca8, 0x1f9d8b, 0xef7d32, 0xe75480, 0x2e8b57, 0x274b8f];
  function juntar(pecas) {
    const pos = [], nor = [], cor = [];
    for (const [g0, m, c] of pecas) {
      const g = g0.index ? g0.toNonIndexed() : g0;
      g.rotateX(m[3] ?? 0); g.rotateY(m[4] ?? 0); g.translate(m[0], m[1], m[2]);
      pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
      const r = (c >> 16) / 255, v = (c >> 8 & 255) / 255, b = (c & 255) / 255;
      for (let k = 0; k < g.attributes.position.count; k++) cor.push(r * r, v * v, b * b);
    }
    const g = new T.BufferGeometry();
    for (const [n, a] of [["position", pos], ["normal", nor], ["color", cor]]) g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), 3));
    return g;
  }
  function gomos(par) {                       // gomos alternados da cobertura do guarda-sol
    const g = new T.Cone(1.28, .46, 10, 1, true).toNonIndexed(), p = g.attributes.position.array, pos = [];
    for (let k = 0; k < p.length; k += 9) {
      const a = Math.atan2(p[k] + p[k + 3] + p[k + 6], p[k + 2] + p[k + 5] + p[k + 8]);
      if ((Math.floor((a + 6.2832) / .62832 + 1e-3) & 1) === par) pos.push(...p.subarray(k, k + 9));
    }
    const h = new T.BufferGeometry();
    h.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3));
    h.computeVertexNormals();
    return h;
  }
  function preparar(d) {
    T = d.T3;
    d.scene.traverse(o => { if (!Inst && o.isInstancedMesh) Inst = o.constructor; });
    pano = gomos(0).translate(0, 2.2, 0);
    const claro = gomos(1).translate(0, 2.2, 0), lona = 0x2f6f9f, branco = 0xf4f1e8, madeira = 0xa87b4b, cx = (l, a, p) => new T.Box(l, a, p);
    const cadeira = (x, c) => [[cx(.52, .04, .5), [x, .3, .55, -.12], c], [cx(.52, .05, .72), [x, .6, .92, .95], c], [cx(.04, .5, .04), [x - .27, .25, .4], 0xc9ced2], [cx(.04, .5, .04), [x + .27, .25, .4], 0xc9ced2], [cx(.04, .5, .04), [x - .27, .25, .8, .5], 0xc9ced2], [cx(.04, .5, .04), [x + .27, .25, .8, .5], 0xc9ced2]];
    base = juntar([[claro, [0, 0, 0], branco], [new T.Cylinder(.025, .025, 2.3, 6), [0, 1.15, 0], 0xe8e8e8], ...cadeira(-.72, lona), ...cadeira(.62, 0xd7ddd9),
      [cx(.95, .015, 1.85), [-2.1, .03, .3], 0xe9a23b], [cx(.95, .017, .28), [-2.1, .032, .85], branco], [cx(.48, .34, .32), [.1, .17, -.5], branco], [cx(.5, .06, .34), [.1, .37, -.5], 0xc8102e]]);
    const pes = [];
    for (const a of [-.95, .95]) for (const b of [-.95, .95]) pes.push([cx(.14, 4.6, .14), [a, 2.3, b], madeira]);
    posto = juntar([...pes, [cx(2.5, .12, 2.5), [0, 2.3, 0], madeira], [cx(2.9, .12, 2.9), [0, 4.65, 0], 0xc8102e], [cx(2.2, 1, .06), [0, 2.85, -1.05], 0xf2b705], [cx(.06, 1, 2.2), [-1.05, 2.85, 0], 0xf2b705], [cx(.06, 1, 2.2), [1.05, 2.85, 0], 0xf2b705],
      [cx(.7, .06, 2.6), [0, 1.2, 1.95, .98], madeira], [cx(.05, 1.6, .05), [1.2, 5.4, 1.2], branco], [cx(.03, .5, .8), [1.2, 5.9, .8], 0x2e9e57]]);
    matPano = new T.StandardMaterial({ roughness: .85, side: 2 });
    matBase = new T.StandardMaterial({ roughness: .85, side: 2, vertexColors: true });
    window.MTAIlhaBanhistas?.preparar(T, Inst, d);
  }
  const cheias = new Set();                    // praias com gente à vista
  function montar(t, sois) {
    const n = sois.length / 2, g = new T.Group(), a = new Inst(pano, matPano, n), b = new Inst(base, matBase, n);
    const M4 = new a.matrix.constructor(), cor = new matPano.color.constructor();
    let k = 0, torre = null;
    const postos = [];
    for (let i = 0; i < n; i++) {
      const x = t.x + sois[i * 2], z = t.z + sois[i * 2 + 1], y = I.height(x, z);
      if (!torre && n >= 10 && i > n / 2) { torre = [x, y, z]; continue; }
      // de frente para o mar: na direção em que o chão desce
      const yaw = Math.atan2(I.height(x - 14, z) - I.height(x + 14, z), I.height(x, z - 14) - I.height(x, z + 14)) + Math.sin(x * 3.1) * .25;
      postos.push([x, z, yaw]);
      M4.makeRotationY(yaw + Math.PI).setPosition(x - t.x, y - .04, z - t.z);
      a.setMatrixAt(k, M4); b.setMatrixAt(k, M4);
      a.setColorAt(k, cor.setHex(COR[Math.abs(Math.round(x * 7 + z * 13)) % COR.length]));
      k++;
    }
    a.count = b.count = k; a.castShadow = true; a.receiveShadow = b.receiveShadow = true;
    g.add(a, b);
    if (torre) {
      const c = new Inst(posto, matBase, 1), yaw = Math.atan2(I.height(torre[0] - 14, torre[2]) - I.height(torre[0] + 14, torre[2]), I.height(torre[0], torre[2] - 14) - I.height(torre[0], torre[2] + 14));
      c.setMatrixAt(0, M4.makeRotationY(yaw + Math.PI).setPosition(torre[0] - t.x, torre[1] - .1, torre[2] - t.z));
      c.castShadow = c.receiveShadow = true;
      g.add(c);
    }
    g.name = "guarda-sóis";
    for (const o of g.children) o.computeBoundingSphere?.();
    t.grupo.add(g);
    t.sois = g;
    t.postosDeSol = postos;
    est.ladrilhos++; est.sois += k;
  }
  let varre = 0;
  function quadro(d) {
    const agora = performance.now();
    for (const g of cheias) window.MTAIlhaBanhistas.animar(g, agora);
    if (agora < varre || I.fila > 6) return;
    varre = agora + 500;
    const dia = d.hours > 6.5 && d.hours < 19;
    cheias.clear();
    if (!T) preparar(d);
    for (const t of I.tiles.values()) {
      const s = D.sois[t.chave];
      if (!s || !t.montado || !t.grupo) continue;
      const longe = Math.hypot(Math.max(t.x - I.foco.x, 0, I.foco.x - t.x - I.LADO), Math.max(t.z - I.foco.z, 0, I.foco.z - t.z - I.LADO));
      if (!t.sois) { if (longe < PERTO) { montar(t, s); return; } } else {
        t.sois.visible = longe < PERTO + 80;
        if (!t.banhistas && window.MTAIlhaBanhistas && dia && longe < 260) { t.sois.add(t.banhistas = window.MTAIlhaBanhistas.montar(t, t.postosDeSol, I.height)); return; }
        if (t.banhistas && (t.banhistas.visible = dia && longe < 300)) cheias.add(t.banhistas);
      }
    }
  }
  return Object.freeze({ quadro, rotas, est, sois: D.sois });
})();
