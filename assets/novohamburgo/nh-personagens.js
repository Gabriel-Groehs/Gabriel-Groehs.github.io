/* Vale dos Sinos GTA — os três protagonistas: o Dudu News, o Frederico Groehs Neto e um homem comum.
   Partem do modelo "realistic-young-man" (Mint, CC0), já com braços e pernas articulados por expansao.js.
   O Dudunews é o mesmo corpo com barriga, rosto mais cheio e uma camisa própria, com o nome no peito e nas costas.
   O Frederico é o "Homem de terno" (Mint, CC0) com a cabeça grisalha do modelo "elderly-man-character" (Mint, CC0): um senhor de terno e gravata.
   O rosto é o do modelo pronto, não um retrato. */
(() => {
  "use strict";
  const E = window.MTAExpansion;
  if (!E) return;
  const BASE = "realistic-young-man", ESTILO = { mane: null, dudunews: { camisa: "#d3202a", faixa: "#ffffff", texto: "DUDU NEWS" }, frederico: { base: "man-in-business-suit", cabeca: "elderly-man-character" } };
  let tela = null;
  function desenharCamisa(c) {
    if (tela) return tela;
    tela = document.createElement("canvas"); tela.width = 1024; tela.height = 512;
    const g = tela.getContext("2d");
    g.fillStyle = c.camisa; g.fillRect(0, 0, 1024, 512);
    for (let k = 0; k < 5000; k++) { g.fillStyle = `rgba(${k & 1 ? "255,255,255" : "0,0,0"},.035)`; g.fillRect(Math.random() * 1024, Math.random() * 512, 2, 2); }
    // metade esquerda: frente; metade direita: costas
    for (const x of [256, 768]) {
      g.fillStyle = c.faixa; g.fillRect(x - 256, 178, 512, 84); g.fillStyle = "#101418"; g.textAlign = "center"; g.textBaseline = "middle";
      g.font = "800 78px 'Barlow Condensed','Arial Narrow',Arial,sans-serif"; g.fillText(c.texto, x, 223, 250);
      g.fillStyle = c.faixa; g.font = "700 28px 'Barlow Condensed','Arial Narrow',Arial,sans-serif"; g.fillText("NOVO HAMBURGO", x, 290, 190);
    }
    return tela;
  }
  /** Lê a cor do modelo em cada vértice: é assim que se separa a camiseta da pele e da calça. */
  function lerCor(material, uv) {
    const im = material.map?.image;
    if (!im || !uv) return null;
    const c = document.createElement("canvas"); c.width = c.height = 512;
    const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(im, 0, 0, 512, 512);
    const d = g.getImageData(0, 0, 512, 512).data, vira = material.map.flipY;
    return k => { const f = v => ((v % 1) + 1) % 1, x = Math.min(511, f(uv.getX(k)) * 512 | 0), y = Math.min(511, f(vira ? 1 - uv.getY(k) : uv.getY(k)) * 512 | 0), o = (y * 512 + x) * 4; return [d[o], d[o + 1], d[o + 2]]; };
  }
  /** Normais suaves mesmo onde a malha tem vértices repetidos: sem isso a camisa abre nas costuras. */
  function normais(P, idx, alt) {
    const n = P.length / 3, N = new Float32Array(n * 3), dono = new Map(), de = new Uint32Array(n), q = 4000 / alt;
    for (let k = 0; k < n; k++) { const c = Math.round(P[k * 3] * q) + "," + Math.round(P[k * 3 + 1] * q) + "," + Math.round(P[k * 3 + 2] * q); de[k] = dono.get(c) ?? (dono.set(c, k), k); }
    for (let t = 0; t < idx.length; t += 3) {
      const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3], u = [0, 1, 2].map(i => P[b + i] - P[a + i]), v = [0, 1, 2].map(i => P[c + i] - P[a + i]), m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      for (const e of [a, b, c]) for (let i = 0; i < 3; i++) N[de[e / 3] * 3 + i] += m[i];
    }
    for (let k = 0; k < n; k++) if (de[k] === k) { const L = Math.hypot(N[k * 3], N[k * 3 + 1], N[k * 3 + 2]) || 1; for (let i = 0; i < 3; i++) N[k * 3 + i] /= L; }
    for (let k = 0; k < n; k++) for (let i = 0; i < 3; i++) N[k * 3 + i] = N[de[k] * 3 + i];
    return N;
  }
  const suave = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  /** Engorda a malha e veste a camisa. Alturas em fração do corpo: 0 no pé, 1 no topo da cabeça. */
  function encorpar(raiz, estilo, tools) {
    const { Box, Vector } = tools, malhas = [];
    raiz.updateMatrixWorld(true);
    raiz.traverse(o => { if (o.isMesh) malhas.push(o); });
    for (const m of malhas) {
      const g = m.geometry = m.geometry.clone(), p = g.attributes.position, cx = new Box().setFromBufferAttribute(p), t = cx.getSize(new Vector()), o = cx.min, n = p.count, alt = t.y, mx = o.x + t.x / 2, mz = o.z + t.z / 2, novo = new Float32Array(n * 3), corpo = new Float32Array(n), cor = lerCor([m.material].flat()[0], g.attributes.uv);
      // largura do tronco sem os braços, medida na altura do peito
      for (let k = 0; k < n; k++) {
        const x = p.getX(k) - mx, y = p.getY(k), z = p.getZ(k) - mz, h = (y - o.y) / alt, ax = Math.abs(x) / alt, barriga = suave(.40, .53, h) * (1 - suave(.66, .82, h)), tronco = 1 - suave(.105, .15, ax), coxa = suave(.18, .42, h) * (1 - suave(.46, .54, h)), rosto = suave(.85, .9, h);
        let X = x * (1 + .34 * barriga * tronco + .2 * coxa + .13 * rosto) + Math.sign(x) * alt * .036 * (1 - tronco) * suave(.36, .5, h), Z = z * (1 + .5 * barriga * tronco + .22 * coxa + .1 * rosto);
        if (z > 0) Z += alt * .062 * barriga * tronco * (1 - (ax / .15) ** 2 > 0 ? 1 - (ax / .15) ** 2 : 0);
        novo[k * 3] = X + mx; novo[k * 3 + 1] = y; novo[k * 3 + 2] = Z + mz;
        if (h > .472 && h < .846) { const [r, , b] = cor?.(k) ?? [80, 80, 80]; corpo[k] = r - b < 14 && (h > .5 || b - r < 30) ? 1 : 0; }
      }
      const idx = g.index?.array ?? Uint32Array.from({ length: n }, (_, k) => k), NS = normais(novo, idx, alt);
      g.setAttribute("position", new p.constructor(novo, 3)); g.setAttribute("normal", new p.constructor(NS, 3)); g.computeBoundingSphere();
      // camisa: os triângulos do tronco e das mangas, um pouco para fora, com projeção de frente e costas
      const N = g.attributes.normal, I = [], P = new Float32Array(n * 3), U = new Float32Array(n * 2), larg = alt * .34;
      for (let k = 0; k < n; k++) {
        P[k * 3] = novo[k * 3] + N.getX(k) * alt * .009; P[k * 3 + 1] = novo[k * 3 + 1] + N.getY(k) * alt * .004; P[k * 3 + 2] = novo[k * 3 + 2] + N.getZ(k) * alt * .009;
        const x = (novo[k * 3] - mx) / larg, h = (novo[k * 3 + 1] - o.y) / alt, costas = N.getZ(k) < 0;
        U[k * 2] = costas ? .75 - x * .5 : .25 + x * .5; U[k * 2 + 1] = (h - .45) / .4;
      }
      for (let k = 0; k < idx.length; k += 3) if (corpo[idx[k]] + corpo[idx[k + 1]] + corpo[idx[k + 2]] > 1) I.push(idx[k], idx[k + 1], idx[k + 2]);
      if (I.length < 60) continue;
      const s = m.clone(); s.geometry = g.clone();
      s.geometry.setAttribute("position", new p.constructor(P, 3)); s.geometry.setAttribute("uv", new p.constructor(U, 2)); s.geometry.setIndex(I);
      for (const q of ["color", "tangent"]) s.geometry.deleteAttribute(q);
      const base = [m.material].flat()[0], mat = base.clone(), Tex = Object.getPrototypeOf(Object.getPrototypeOf(base.map ?? {}))?.constructor;
      mat.onBeforeCompile = base.onBeforeCompile; mat.customProgramCacheKey = base.customProgramCacheKey;   // mesma articulação do corpo
      for (const q of ["normalMap", "roughnessMap", "metalnessMap", "aoMap", "emissiveMap"]) if (mat[q]) mat[q] = null;
      if (base.map) { const x = base.map.clone(); x.source = new base.map.source.constructor(desenharCamisa(estilo)); x.flipY = true; x.needsUpdate = true; mat.map = x; }
      mat.color?.set?.(0xffffff); mat.roughness = .9; mat.metalness = 0; mat.vertexColors = false; mat.needsUpdate = true;
      s.material = mat; s.name = "camisa"; s.customDepthMaterial = m.customDepthMaterial; m.parent.add(s);
    }
  }
  // ---------------------------------------------------------------- Frederico: corpo de terno, cabeça de senhor
  /** Triângulos soltos (sem índice) do modelo, em fração da altura: { p, n, uv } com x e z a partir do centro. */
  function soltar(m) {
    const g = m.geometry, p = g.attributes.position, N = g.attributes.normal, u = g.attributes.uv, idx = g.index?.array ?? Uint32Array.from({ length: p.count }, (_, k) => k);
    let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let k = 0; k < p.count; k++) [p.getX(k), p.getY(k), p.getZ(k)].forEach((v, i) => { a[i] = Math.min(a[i], v); b[i] = Math.max(b[i], v); });
    const alt = b[1] - a[1], o = [(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2], v = k => ({ p: [(p.getX(k) - o[0]) / alt, (p.getY(k) - o[1]) / alt, (p.getZ(k) - o[2]) / alt], n: [N.getX(k), N.getY(k), N.getZ(k)], u: [u.getX(k), u.getY(k)] }), t = [];
    for (let k = 0; k < idx.length; k += 3) t.push([v(idx[k]), v(idx[k + 1]), v(idx[k + 2])]); return { t, alt, o, cor: lerCor([m.material].flat()[0], { getX: q => q[0], getY: q => q[1] }) };
  }
  const meioDe = (t, h0, h1) => { let x = 0, z = 0, n = 0; for (const f of t) for (const v of f) if (v.p[1] > h0 && v.p[1] < h1) { x += v.p[0]; z += v.p[2]; n++; } return [x / (n || 1), z / (n || 1)]; };
  /** Corta os triângulos no plano x = corte e devolve só o lado s. */
  function metade(t, corte, s) {
    const r = [], mix = (a, b, f) => ({ p: a.p.map((q, i) => q + (b.p[i] - q) * f), n: a.n.map((q, i) => q + (b.n[i] - q) * f), u: a.u.map((q, i) => q + (b.u[i] - q) * f) });
    for (const f of t) { const l = []; for (let k = 0; k < 3; k++) { const a = f[k], b = f[(k + 1) % 3], da = (a.p[0] - corte) * s, db = (b.p[0] - corte) * s; if (da >= 0) l.push(a); if (da * db < 0) l.push(mix(a, b, da / (da - db))); } for (let k = 2; k < l.length; k++) r.push([l[0], l[k - 1], l[k]]); } return r;
  }
  function senhor(raiz, cabeca, tools) {
    let m = null, c = null; raiz.traverse(o => { if (o.isMesh && !m) m = o; }); cabeca.traverse(o => { if (o.isMesh && !c) c = o; }); if (!m || !c) return;
    const A = soltar(m), B = soltar(c), e = meioDe(A.t, .9, 1), f = meioDe(B.t, .9, 1), eixo = meioDe(A.t, .82, .87)[0], pele = q => q[0] - q[2] > 24 && q[0] > 70;
    // a mão no bolso não acompanha o passo: o lado do braço solto é espelhado para o outro
    const bracoLivre = s => { let y = 1; for (const t of A.t) for (const v of t) if ((v.p[0] - eixo) * s > .125 && v.p[1] < y && v.p[1] > .3) y = v.p[1]; return y; }, s = bracoLivre(1) <= bracoLivre(-1) ? 1 : -1;
    const corte = .868, lado = metade(A.t.filter(t => !(t.every(v => v.p[1] > corte - .03) && t.some(v => v.p[1] > corte || pele(A.cor?.(v.u) ?? [0, 0, 0])))), eixo, s), outro = lado.map(t => [t[0], t[2], t[1]].map(v => ({ p: [2 * eixo - v.p[0], v.p[1], v.p[2]], n: [-v.n[0], v.n[1], v.n[2]], u: v.u })));
    const camisa = v => { const q = B.cor?.(v.u) ?? [0, 0, 0]; return v.p[1] < .846 && !pele(q); }, topo = B.t.filter(t => t.every(v => v.p[1] > .835) && !t.some(camisa)).map(t => t.map(v => ({ ...v, p: [(v.p[0] - f[0]) * .98 + e[0], v.p[1], (v.p[2] - f[1]) * .98 + e[1]] })));
    const P = m.geometry.attributes.position.constructor, malha = t => { const g = m.geometry.clone(); g.setIndex(null); for (const k of Object.keys(g.attributes)) g.deleteAttribute(k); const p = new Float32Array(t.length * 9), n = new Float32Array(t.length * 9), u = new Float32Array(t.length * 6); t.forEach((q, i) => q.forEach((v, j) => { const k = i * 3 + j; for (let a = 0; a < 3; a++) { p[k * 3 + a] = v.p[a] * A.alt + A.o[a]; n[k * 3 + a] = v.n[a]; } u[k * 2] = v.u[0]; u[k * 2 + 1] = v.u[1]; })); g.setAttribute("position", new P(p, 3)); g.setAttribute("normal", new P(n, 3)); g.setAttribute("uv", new P(u, 2)); g.computeBoundingSphere(); return g; };
    const base = [m.material].flat()[0], mat = [c.material].flat()[0].clone(); mat.onBeforeCompile = base.onBeforeCompile; mat.customProgramCacheKey = base.customProgramCacheKey; mat.needsUpdate = true;
    m.geometry = malha([...lado, ...outro]); const h = m.clone(); h.geometry = malha(topo); h.material = mat; h.name = "cabeça"; h.customDepthMaterial = m.customDepthMaterial; m.parent.add(h);
  }
  /** Quem não é o Dudu também é chamado pelo nome: as falas do jogo dizem "Dudu" em muitos lugares. */
  const TRATO = { frederico: ["seu Frederico", "Frederico"], mane: ["vizinho", "vizinho"] };
  { let vezes = 0; const espera = setInterval(() => { const d = window.__mtaDebug, h = d?.hud?.(); if (++vezes > 1200) clearInterval(espera); if (!h?.say || !h.msg) return; clearInterval(espera);
    const troca = t => { const q = TRATO[(window.MTACidadeKit?.world?.save ?? d.save)?.char]; return q && typeof t === "string" ? t.replace(/Dudu News(?=[!?.,])/g, q[0]).replace(/(^|, |Oi, |Ai, |Calma, )Dudu(?=[!?.,])/g, (a, b) => b + (b ? q[0] : q[0][0].toUpperCase() + q[0].slice(1))) : t; };
    const say = h.say.bind(h), msg = h.msg.bind(h); h.say = (p, t, ...r) => say(p, troca(t), ...r); h.msg = (t, ...r) => msg(troca(t), ...r); }, 100); }
  window.MTAExpansion = Object.freeze({
    ...E,
    avatar(actor, id, tools) {
      if (!(id in ESTILO)) return E.avatar(actor, id, tools);
      const estilo = ESTILO[id], base = estilo?.base ?? BASE;
      E.avatar(actor, base, tools);
      if (!estilo) return undefined;
      let cabeca = null; if (estilo.cabeca) E.load(estilo.cabeca)?.then(r => { cabeca = r?.scene ?? r; });
      let vezes = 0;
      const espera = setInterval(() => {
        const r = actor.root.children.find(o => o.name === "personagem:" + base);
        if (r && !(estilo.cabeca && !cabeca)) { clearInterval(espera); try { if (estilo.cabeca) senhor(r, cabeca, tools); else encorpar(r, estilo, tools); } catch (e) { console.error("Dudunews:", e); } } else if (++vezes > 600) clearInterval(espera);
      }, 50);
      return undefined;
    },
  });
})();
