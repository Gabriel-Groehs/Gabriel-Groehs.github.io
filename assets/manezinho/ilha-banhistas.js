/* Floripa TA — gente na praia: tomando sol nas cadeiras e toalhas, na beira da água, jogando frescobol e no banho de mar.
   Tudo instanciado por ladrilho; ilha-mar.js chama montar() com a matriz de cada guarda-sol. */
window.MTAIlhaBanhistas = (() => {
  "use strict";
  const est = { pessoas: 0 };
  const PELE = [0xf0c6a4, 0xe2ae86, 0xcf9468, 0xb0744b, 0x8a5636, 0x5f3a25, 0xe8b995], ROUPA = [0xc8102e, 0x1b6ca8, 0xf2b705, 0x1f9d8b, 0x232a3a, 0xe8622c, 0x6b3fa0, 0xf4f1e8, 0x0f7f5a, 0xd8447a], CABELO = [0x1d1511, 0x2f1f16, 0x5a3a22, 0xa9793f, 0x8c8a86];
  let T = null, Inst = null, V3 = null, M4 = null, Cor = null, mats = null, bola = null;
  const POSE = {};

  // ---------------------------------------------------------------- um corpo a partir dos pontos das juntas
  function corpo(q, mulher) {
    const pele = [], roupa = [], cabelo = [], v = p => new V3(...p);
    const liga = (lista, a, b, r0, r1) => {
      const p = v(a), d = v(b).sub(p), l = d.length(), g = new T.Cylinder(r1, r0, l, 8, 1, true), m = new M4(), y = d.clone().normalize(), x = Math.abs(y.x) > .9 ? new V3(0, 0, 1) : new V3(1, 0, 0), z = x.clone().cross(y).normalize();
      x.copy(y).cross(z).normalize();
      g.translate(0, l / 2, 0);
      lista.push(g.applyMatrix4(m.makeBasis(x, y, z).setPosition(p)));
      for (const [c, r] of [[a, r0], [b, r1]]) lista.push(new T.Sphere(r, 8, 6).translate(...c));
    };
    const eixo = v(q.pescoco).sub(v(q.quadril)), alto = eixo.length(), cima = eixo.clone().normalize(), lado = v(q.ombros[1]).sub(v(q.ombros[0])).normalize(), frente = lado.clone().cross(cima).normalize();
    lado.copy(cima).cross(frente).normalize();
    const bojo = (lista, f, a, b, c, avanco = 0) => {
      const p = v(q.quadril).addScaledVector(cima, alto * f).addScaledVector(frente, avanco);
      lista.push(new T.Sphere(1, 12, 9).applyMatrix4(new M4().makeBasis(lado.clone().multiplyScalar(a), cima.clone().multiplyScalar(b), frente.clone().multiplyScalar(c)).setPosition(p)));
    };
    const tronco = mulher ? roupa : pele;
    if (mulher) { bojo(tronco, .7, .145, .17, .118, .012); bojo(tronco, .36, .122, .17, .095); bojo(roupa, .04, .168, .13, .125); }
    else { bojo(tronco, .74, .182, .19, .122); bojo(tronco, .36, .15, .2, .108); bojo(roupa, .04, .165, .125, .128); }
    bojo(pele, .97, mulher ? .13 : .16, .06, .07);
    for (const s of [0, 1]) {
      const m = mulher ? .88 : 1;
      liga(pele, q.ombros[s], q.cotovelos[s], .047 * m, .038 * m);
      liga(pele, q.cotovelos[s], q.maos[s], .037 * m, .027 * m);
      pele.push(new T.Sphere(.042 * m, 7, 5).translate(...q.maos[s]));
      liga(pele, q.coxas[s], q.joelhos[s], mulher ? .079 : .076, .05);
      liga(pele, q.joelhos[s], q.pes[s], .049, .034);
      const meio = [0, 1, 2].map(k => q.coxas[s][k] + (q.joelhos[s][k] - q.coxas[s][k]) * .5);
      if (!mulher) liga(roupa, q.coxas[s], meio, .094, .083);
      const dedo = q.dedos?.[s] ?? [q.pes[s][0], q.pes[s][1] - .03, q.pes[s][2] - .17];
      liga(pele, [q.pes[s][0], q.pes[s][1] - .02, q.pes[s][2]], dedo, .037, .03);
    }
    liga(pele, q.pescoco, q.cabeca, .05, .05);
    const topo = v(q.cabeca).sub(v(q.pescoco)).normalize(), c = v(q.cabeca);
    const face = q.olhar ? v(q.olhar) : frente.clone();
    face.addScaledVector(topo, -face.dot(topo)).normalize();
    const orelha = topo.clone().cross(face).normalize(), cab = (a, b, d, p, m) => p.push(new T.Sphere(1, 12, 10).applyMatrix4(new M4().makeBasis(orelha.clone().multiplyScalar(a), topo.clone().multiplyScalar(b), face.clone().multiplyScalar(d)).setPosition(m)));
    cab(.083, .115, .1, pele, c.clone().addScaledVector(topo, .05));
    cab(.017, .02, .02, pele, c.clone().addScaledVector(topo, .035).addScaledVector(face, .1));
    cab(.092, .1, .1, cabelo, c.clone().addScaledVector(topo, .085).addScaledVector(face, -.025));
    if (mulher) cab(.08, .15, .05, cabelo, c.clone().addScaledVector(topo, -.05).addScaledVector(face, -.085));
    if (q.raquete) { const [a, b] = q.raquete; liga(cabelo, a, b, .012, .012); roupa.push(new T.Cylinder(.095, .095, .012, 12).rotateX(Math.PI / 2).translate(b[0], b[1] + .08, b[2])); }
    return { pele: unir(pele), roupa: unir(roupa), cabelo: unir(cabelo) };
  }
  function unir(lista) {
    const pos = [], nor = [];
    for (const g0 of lista) { const g = g0.index ? g0.toNonIndexed() : g0; for (const n of g.attributes.position.array) pos.push(n); for (const n of g.attributes.normal.array) nor.push(n); }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute("normal", new T.BufferAttribute(new Float32Array(nor), 3));
    return g;
  }
  // de frente para −z; x é o lado; chão em y = 0
  const par = (x, y, z, x2 = -x, y2 = y, z2 = z) => [[-x, y, z], [-x2, y2, z2]];
  const DESENHO = {
    cadeira: { quadril: [0, .44, .72], pescoco: [0, .92, 1.1], cabeca: [0, 1.02, 1.15], ombros: par(.17, .87, 1.06), cotovelos: par(.25, .6, .86), maos: par(.2, .53, .6), coxas: par(.09, .43, .68), joelhos: par(.12, .52, .28), pes: par(.13, .1, .1) },
    costas: { quadril: [0, .15, .16], pescoco: [0, .17, .68], cabeca: [0, .18, .8], ombros: par(.18, .14, .62), cotovelos: par(.27, .1, .36), maos: par(.24, .08, .1), coxas: par(.09, .13, .1), joelhos: par(.1, .16, -.33), pes: par(.12, .08, -.75), dedos: par(.16, .2, -.8), olhar: [0, 1, 0] },
    brucos: { quadril: [0, .15, .16], pescoco: [0, .18, .68], cabeca: [0, .2, .8], ombros: par(.18, .14, .62), cotovelos: par(.32, .08, .8), maos: par(.1, .08, .92), coxas: par(.09, .13, .1), joelhos: par(.1, .1, -.33), pes: [[-.11, .1, -.75], [.09, .42, -.55]], dedos: [[-.11, .05, -.9], [.09, .5, -.45]], olhar: [.5, -.6, 0] },
    pe: { quadril: [0, .95, 0], pescoco: [0, 1.46, .01], cabeca: [0, 1.57, 0], ombros: par(.185, 1.39, .01), cotovelos: [[-.25, 1.12, .04], [.27, 1.13, .05]], maos: [[-.23, .87, -.05], [.15, .98, -.08]], coxas: par(.09, .92, 0), joelhos: [[-.1, .5, -.02], [.12, .5, -.05]], pes: [[-.11, .08, .03], [.15, .08, -.02]] },
    andando: { quadril: [0, .94, 0], pescoco: [0, 1.45, -.02], cabeca: [0, 1.56, -.03], ombros: par(.185, 1.38, -.01), cotovelos: [[-.24, 1.13, -.12], [.24, 1.12, .13]], maos: [[-.2, .96, -.3], [.22, .88, .12]], coxas: par(.085, .91, 0), joelhos: [[-.09, .5, .08], [.09, .53, -.2]], pes: [[-.09, .14, .4], [.09, .08, -.28]] },
    frescobol: { quadril: [0, .9, .03], pescoco: [0, 1.38, -.05], cabeca: [0, 1.49, -.08], ombros: par(.185, 1.31, -.04), cotovelos: [[-.27, 1.08, -.05], [.3, 1.12, -.2]], maos: [[-.22, 1.05, -.3], [.27, 1.2, -.46]], raquete: [[.27, 1.2, -.46], [.24, 1.36, -.52]], coxas: par(.1, .87, .03), joelhos: par(.2, .5, -.1), pes: par(.26, .08, .05) },
    nado: { quadril: [0, .94, 0], pescoco: [0, 1.45, 0], cabeca: [0, 1.56, 0], ombros: par(.185, 1.38, 0), cotovelos: par(.42, 1.22, -.1), maos: par(.5, 1.05, -.34), coxas: par(.09, .91, 0), joelhos: par(.12, .5, -.05), pes: par(.14, .08, 0) },
  };
  function preparar(t3, inst, d) {
    T = t3; Inst = inst; V3 = T.Vector3; M4 = d.scene.matrix.constructor; 
    const m = o => new T.StandardMaterial(o);
    mats = { pele: m({ roughness: .62 }), roupa: m({ roughness: .8 }), cabelo: m({ roughness: .75 }) };
    Cor = mats.pele.color.constructor;
    for (const [nome, q] of Object.entries(DESENHO)) POSE[nome] = [corpo(q, false), corpo(q, true)];
    bola = new T.Sphere(.05, 8, 6);
  }

  // ---------------------------------------------------------------- quem está em cada trecho de areia
  const sorte = (x, z, k) => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
  /** guardaSois: [x, z, rumo do mar] no mundo; devolve o grupo já povoado, com origem no ladrilho t. */
  function montar(t, guardaSois, altura) {
    const quem = new Map(), seca = new T.Group(), agua = new T.Group(), jogos = [];
    const por = (pose, x, y, z, giro, k, molhado = false) => {
      const s = sorte(x, z, k), mulher = +(sorte(x, z, k + 1) < .5), c = pose + mulher + +molhado;
      if (!quem.has(c)) quem.set(c, { pose, mulher, molhado, l: [] });
      quem.get(c).l.push([new M4().makeRotationY(giro).setPosition(x - t.x, y, z - t.z), PELE[s * PELE.length | 0], ROUPA[sorte(x, z, k + 2) * ROUPA.length | 0], CABELO[sorte(x, z, k + 3) * CABELO.length | 0]]);
      est.pessoas++;
    };
    /** Anda na direção do mar até o chão ter a altura alvo. */
    const descer = (x, z, rumo, alvo, ate) => { const s = Math.sin(rumo), c = Math.cos(rumo); for (let d = 4; d < ate; d += 1.5) if (altura(x + s * d, z + c * d) <= alvo) return [x + s * d, z + c * d]; return null; };
    for (const [x, z, rumo] of guardaSois) {
      const giro = rumo + Math.PI, c = Math.cos(giro), s = Math.sin(giro), r = k => sorte(x, z, k), y = altura(x, z), local = (a, b) => [x + a * c + b * s, z - a * s + b * c];
      if (r(1) < .55) { const p = local(-.72, 0); por("cadeira", p[0], y - .04, p[1], giro, 11); }
      if (r(2) < .4) { const p = local(.62, 0); por("cadeira", p[0], y - .04, p[1], giro, 21); }
      if (r(3) < .5) { const p = local(-2.1, .2); por(r(4) < .6 ? "costas" : "brucos", p[0], altura(...p) - .02, p[1], giro, 31); }
      if (r(5) < .22) { const p = descer(x, z, rumo + (r(6) - .5) * .5, .32, 70); if (p) { const a = rumo + (r(7) < .5 ? 1 : -1) * Math.PI / 2; por("andando", p[0], altura(...p), p[1], a + Math.PI, 41); if (r(8) < .5) por("andando", p[0] + Math.sin(rumo) * -.8, altura(p[0], p[1]) + .02, p[1] - Math.cos(rumo) * .8, a + Math.PI, 51); } }
      if (r(9) < .16) { const p = descer(x, z, rumo, .55, 60); if (p) por("pe", p[0], altura(...p), p[1], giro + (r(10) - .5), 61); }
      if (r(12) < .1) {
        const p = descer(x, z, rumo, .42, 70);
        if (p) {
          const a = rumo + Math.PI / 2, dx = Math.sin(a) * 3.6, dz = Math.cos(a) * 3.6, A = [p[0] + dx, p[1] + dz], B = [p[0] - dx, p[1] - dz], ya = altura(...A), yb = altura(...B);
          if (Math.abs(ya - yb) < .6 && Math.min(ya, yb) > .15) { por("frescobol", A[0], ya, A[1], a, 71); por("frescobol", B[0], yb, B[1], a + Math.PI, 81); jogos.push([A[0] - t.x, ya + 1.3, A[1] - t.z, B[0] - t.x, yb + 1.3, B[1] - t.z, r(13)]); }
        }
      }
      for (let n = 0; n < 2; n++) if (r(14 + n) < .34) {
        const p = descer(x + (r(16 + n) - .5) * 16, z + (r(18 + n) - .5) * 16, rumo + (r(20 + n) - .5) * .6, -.75 - r(22 + n) * .45, 130), h = p && altura(...p);
        if (p && h > -1.35) por(r(24 + n) < .7 ? "nado" : "pe", p[0], h, p[1], r(26 + n) * 6.283, 91 + n * 10, true);
      }
    }
    const cor = new Cor();
    for (const { pose, mulher, molhado, l } of quem.values()) for (const [parte, k] of [["pele", 1], ["roupa", 2], ["cabelo", 3]]) {
      const m = new Inst(POSE[pose][mulher][parte], mats[parte], l.length);
      l.forEach((q, i) => { m.setMatrixAt(i, q[0]); m.setColorAt(i, cor.setHex(q[k])); });
      m.castShadow = !molhado && parte !== "cabelo"; m.receiveShadow = true;
      m.computeBoundingSphere();
      (molhado ? agua : seca).add(m);
    }
    const g = new T.Group();
    g.name = "banhistas";
    g.add(seca, agua);
    if (jogos.length) {
      const m = new Inst(bola, mats.roupa, jogos.length);
      jogos.forEach((_, i) => m.setColorAt(i, cor.setHex(0xe8622c)));
      m.frustumCulled = false;
      g.add(m);
      g.userData.jogo = { m, jogos };
    }
    g.userData.agua = agua;
    return g;
  }
  let M = null;
  /** Balanço de quem está na água e a bola do frescobol; só para os ladrilhos à vista. */
  function animar(g, agora) {
    const s = agora / 1000, a = g.userData.agua, j = g.userData.jogo;
    a.position.set(Math.sin(s * .7) * .06, Math.sin(s * 1.15) * .07, Math.cos(s * .6) * .06);
    a.updateMatrix();
    a.updateMatrixWorld(true);
    if (!j) return;
    M ??= new M4();
    j.jogos.forEach((q, i) => {
      const f = (s * .62 + q[6]) % 1 * 2, ida = f < 1, u = ida ? f : f - 1, k = ida ? u : 1 - u;
      j.m.setMatrixAt(i, M.makeRotationY(0).setPosition(q[0] + (q[3] - q[0]) * k, q[1] + (q[4] - q[1]) * k + 4 * .55 * u * (1 - u), q[2] + (q[5] - q[2]) * k));
    });
    j.m.instanceMatrix.needsUpdate = true;
  }
  return Object.freeze({ preparar, montar, animar, est });
})();
