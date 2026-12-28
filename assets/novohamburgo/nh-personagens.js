/* Novo Hamburgo GTA — os dois protagonistas: um homem comum e o Dudunews.
   Partem do modelo "realistic-young-man" (Mint, CC0), já com braços e pernas articulados por expansao.js.
   O Dudunews é o mesmo corpo com barriga, rosto mais cheio e uma camisa própria, com o nome no peito e nas costas. */
(() => {
  "use strict";
  const E = window.MTAExpansion;
  if (!E) return;
  const BASE = "realistic-young-man", ESTILO = { mane: null, dudunews: { camisa: "#d3202a", faixa: "#ffffff", texto: "DUDUNEWS" } };
  let tela = null;
  function desenharCamisa(c) {
    if (tela) return tela;
    tela = document.createElement("canvas"); tela.width = 1024; tela.height = 512;
    const g = tela.getContext("2d");
    g.fillStyle = c.camisa; g.fillRect(0, 0, 1024, 512);
    for (let k = 0; k < 5000; k++) { g.fillStyle = `rgba(${k & 1 ? "255,255,255" : "0,0,0"},.035)`; g.fillRect(Math.random() * 1024, Math.random() * 512, 2, 2); }
    // metade esquerda: frente; metade direita: costas
    for (const x of [256, 768]) {
      g.fillStyle = c.faixa; g.fillRect(x - 200, 176, 400, 104); g.fillStyle = "#101418"; g.textAlign = "center"; g.textBaseline = "middle";
      g.font = "800 92px 'Barlow Condensed','Arial Narrow',Arial,sans-serif"; g.fillText(c.texto, x, 231, 380);
      g.fillStyle = c.faixa; g.font = "700 34px 'Barlow Condensed','Arial Narrow',Arial,sans-serif"; g.fillText("NOVO HAMBURGO", x, 316, 300);
    }
    return tela;
  }
  const suave = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  /** Engorda a malha e veste a camisa. Alturas em fração do corpo: 0 no pé, 1 no topo da cabeça. */
  function encorpar(raiz, estilo, tools) {
    const { Box, Vector } = tools, malhas = [];
    raiz.updateMatrixWorld(true);
    raiz.traverse(o => { if (o.isMesh) malhas.push(o); });
    for (const m of malhas) {
      const g = m.geometry = m.geometry.clone(), p = g.attributes.position, cx = new Box().setFromBufferAttribute(p), t = cx.getSize(new Vector()), o = cx.min, n = p.count, alt = t.y, mx = o.x + t.x / 2, mz = o.z + t.z / 2, novo = new Float32Array(n * 3), corpo = new Float32Array(n);
      // largura do tronco sem os braços, medida na altura do peito
      for (let k = 0; k < n; k++) {
        const x = p.getX(k) - mx, y = p.getY(k), z = p.getZ(k) - mz, h = (y - o.y) / alt, ax = Math.abs(x) / alt, barriga = suave(.40, .53, h) * (1 - suave(.66, .82, h)), tronco = 1 - suave(.105, .15, ax), coxa = suave(.18, .42, h) * (1 - suave(.46, .54, h)), rosto = suave(.85, .9, h);
        let X = x * (1 + .34 * barriga * tronco + .2 * coxa + .13 * rosto) + Math.sign(x) * alt * .036 * (1 - tronco) * suave(.36, .5, h), Z = z * (1 + .5 * barriga * tronco + .22 * coxa + .1 * rosto);
        if (z > 0) Z += alt * .062 * barriga * tronco * (1 - (ax / .15) ** 2 > 0 ? 1 - (ax / .15) ** 2 : 0);
        novo[k * 3] = X + mx; novo[k * 3 + 1] = y; novo[k * 3 + 2] = Z + mz;
        corpo[k] = h > .47 && h < .835 && !(ax > .125 && h < .64) ? 1 : 0;
      }
      g.setAttribute("position", new p.constructor(novo, 3)); g.computeVertexNormals(); g.computeBoundingSphere();
      // camisa: os triângulos do tronco e das mangas, um pouco para fora, com projeção de frente e costas
      const N = g.attributes.normal, idx = g.index?.array ?? Uint32Array.from({ length: n }, (_, k) => k), I = [], P = new Float32Array(n * 3), U = new Float32Array(n * 2), larg = alt * .34;
      for (let k = 0; k < n; k++) {
        P[k * 3] = novo[k * 3] + N.getX(k) * alt * .009; P[k * 3 + 1] = novo[k * 3 + 1] + N.getY(k) * alt * .004; P[k * 3 + 2] = novo[k * 3 + 2] + N.getZ(k) * alt * .009;
        const x = (novo[k * 3] - mx) / larg, h = (novo[k * 3 + 1] - o.y) / alt, costas = N.getZ(k) < 0;
        U[k * 2] = costas ? .75 - x * .5 : .25 + x * .5; U[k * 2 + 1] = (h - .45) / .4;
      }
      for (let k = 0; k < idx.length; k += 3) if (corpo[idx[k]] && corpo[idx[k + 1]] && corpo[idx[k + 2]]) I.push(idx[k], idx[k + 1], idx[k + 2]);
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
  window.MTAExpansion = Object.freeze({
    ...E,
    avatar(actor, id, tools) {
      if (!(id in ESTILO)) return E.avatar(actor, id, tools);
      E.avatar(actor, BASE, tools);
      const estilo = ESTILO[id];
      if (!estilo) return undefined;
      let vezes = 0;
      const espera = setInterval(() => {
        const r = actor.root.children.find(o => o.name === "personagem:" + BASE);
        if (r) { clearInterval(espera); try { encorpar(r, estilo, tools); } catch (e) { console.error("Dudunews:", e); } } else if (++vezes > 600) clearInterval(espera);
      }, 50);
      return undefined;
    },
  });
})();
