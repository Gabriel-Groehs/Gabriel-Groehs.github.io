/* Floripa TA — prédios com modelo próprio que entram por cima do mapa: Hotel Majestic Palace.
   Planta do cadastro (OSM), alturas do levantamento e proporções tiradas de fotos; geometria toda feita aqui, sem logotipo.
   Cada prédio se registra em MTAIlhaMarcos.porLadrilho, e o motor chama erguer() quando o ladrilho chega. */
window.MTAIlhaPredios = (() => {
  "use strict";
  const reg = window.MTAIlhaMarcos;
  if (!reg) return undefined;
  const LADO = 500, OX = 32000, noturnos = [], portas = [];
  const lin = h => [16, 8, 0].map(s => { const v = (h >> s & 255) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });

  // ---------------------------------------------------------------- construtor: planos e volumes num eixo local (s, f) do lote
  /** k: o que o motor passa; O: origem [x, z]; t: direção de s; n: direção de f. */
  /** Contorno em pedaços convexos: inteiro se já é convexo, senão triângulos por corte de orelhas. */
  function orelhas(c) {
    const vira = (a, b, d) => (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
    let area = 0; c.forEach((p, i) => { const r = c[(i + 1) % c.length]; area += p[0] * r[1] - r[0] * p[1]; });
    const g = Math.sign(area) || 1, n = c.length;
    if (c.every((p, i) => vira(p, c[(i + 1) % n], c[(i + 2) % n]) * g > -1e-3)) return [c];
    const l = [...c], out = [];
    while (l.length > 3) {
      let k = l.findIndex((p, i) => { const a = l[(i + l.length - 1) % l.length], d = l[(i + 1) % l.length]; return vira(a, p, d) * g > 1e-6 && !l.some(q => q !== a && q !== p && q !== d && vira(a, p, q) * g >= 0 && vira(p, d, q) * g >= 0 && vira(d, a, q) * g >= 0); });
      if (k < 0) k = 0;
      out.push([l[(k + l.length - 1) % l.length], l[k], l[(k + 1) % l.length]]); l.splice(k, 1);
    }
    out.push(l); return out;
  }
  function obra(k, O, t, n) {
    const partes = new Map();
    const at = m => partes.get(m) ?? partes.set(m, { P: [], N: [], C: [], U: [] }).get(m);
    const W = (s, y, f) => [O[0] + t[0] * s + n[0] * f - k.ox, y, O[1] + t[1] * s + n[1] * f - k.oz], V = (a, b, c) => [t[0] * a + n[0] * c, b, t[1] * a + n[1] * c];
    const o = {
      face(m, pts, fora, cor, uv) {
        const q = pts.map(p => W(...p)), N = V(...fora), a = q[0], b = q[1], c = q[2], u = [0, 1, 2].map(i => b[i] - a[i]), w = [0, 1, 2].map(i => c[i] - a[i]);
        const g = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], vira = g[0] * N[0] + g[1] * N[1] + g[2] * N[2] < 0, L = Math.hypot(...N) || 1, r = at(m), k3 = lin(cor);
        for (let i = 1; i < q.length - 1; i++) for (const j of vira ? [0, i + 1, i] : [0, i, i + 1]) { r.P.push(...q[j]); r.N.push(N[0] / L, N[1] / L, N[2] / L); r.C.push(...k3); r.U.push(...(uv?.[j] ?? [0, 0])); }
      },
      caixa(m, s0, s1, y0, y1, f0, f1, cor) {
        o.face(m, [[s0, y1, f0], [s1, y1, f0], [s1, y1, f1], [s0, y1, f1]], [0, 1, 0], cor); o.face(m, [[s0, y0, f0], [s1, y0, f0], [s1, y0, f1], [s0, y0, f1]], [0, -1, 0], cor);
        for (const [f, d] of [[f0, -1], [f1, 1]]) o.face(m, [[s0, y0, f], [s1, y0, f], [s1, y1, f], [s0, y1, f]], [0, 0, d], cor);
        for (const [s, d] of [[s0, -1], [s1, 1]]) o.face(m, [[s, y0, f0], [s, y0, f1], [s, y1, f1], [s, y1, f0]], [d, 0, 0], cor);
      },
      tubo(m, s, f, r, y0, y1, cor, lados = 14, r1 = r) {
        for (let i = 0; i < lados; i++) { const a = i / lados * 6.2832, b = (i + 1) / lados * 6.2832, c = [Math.cos(a), Math.sin(a)], e = [Math.cos(b), Math.sin(b)]; o.face(m, [[s + c[0] * r, y0, f + c[1] * r], [s + e[0] * r, y0, f + e[1] * r], [s + e[0] * r1, y1, f + e[1] * r1], [s + c[0] * r1, y1, f + c[1] * r1]], [c[0] + e[0], 0, c[1] + e[1]], cor); o.face(m, [[s, y1, f], [s + c[0] * r1, y1, f + c[1] * r1], [s + e[0] * r1, y1, f + e[1] * r1]], [0, 1, 0], cor); }
      },
      /** Parede ao longo do contorno, afastada `d` para fora; so(i) escolhe os trechos. */
      faixa(m, c, y0, y1, d, cor, so) { const q = afasta(c, d); q.forEach((a, i) => { const b = q[(i + 1) % q.length]; if (so && !so(i, c[i], c[(i + 1) % c.length])) return; o.face(m, [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], [b[1] - a[1], 0, a[0] - b[0]], cor); }); },
      /** Aba horizontal entre dois afastamentos do mesmo contorno. */
      aba(m, c, y, d0, d1, sobe, cor, so) { const p = afasta(c, d0), q = afasta(c, d1); p.forEach((a, i) => { const j = (i + 1) % p.length; if (so && !so(i, c[i], c[j])) return; o.face(m, [[a[0], y, a[1]], [p[j][0], y, p[j][1]], [q[j][0], y, q[j][1]], [q[i][0], y, q[i][1]]], [0, sobe, 0], cor); }); },
      /** Faixa saliente com cara, cima e baixo. */
      friso(m, c, y0, y1, d, cor, so, de = 0) { o.faixa(m, c, y0, y1, d, cor, so); o.aba(m, c, y1, de, d, 1, cor, so); o.aba(m, c, y0, de, d, -1, cor, so); },
      tampa(m, c, y, sobe, cor, d = 0) { for (const t of orelhas(afasta(c, d))) o.face(m, t.map(p => [p[0], y, p[1]]), [0, sobe, 0], cor); },
      fim() {
        const T = k.T, G = new T.Group();
        for (const [m, r] of partes) {
          const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(r.P), 3)); g.setAttribute("normal", new T.BufferAttribute(new Float32Array(r.N), 3)); g.setAttribute("color", new T.BufferAttribute(new Float32Array(r.C), 3)); g.setAttribute("uv", new T.BufferAttribute(new Float32Array(r.U), 2));
          const o = new T.Mesh(g, m); o.castShadow = !m.transparent; o.receiveShadow = true; o.matrixAutoUpdate = false; o.name = m.nomeParte ?? ""; G.add(o);
        }
        k.grupo.add(G); G.updateMatrixWorld(true);
        return G;
      },
    };
    return o;
  }
  /** Contorno retangular anti-horário em (s, f), com raio por canto: [s0f0, s1f0, s1f1, s0f1]. */
  function contorno(s0, s1, f0, f1, r) {
    const l = [], canto = (cs, cf, R, a0) => { if (R < .05) { l.push([cs, cf]); return; } const n = Math.max(3, Math.round(R * 1.6)); for (let i = 0; i <= n; i++) { const a = a0 + i / n * Math.PI / 2; l.push([cs + Math.cos(a) * R, cf + Math.sin(a) * R]); } };
    canto(s0 + r[0], f0 + r[0], r[0], Math.PI); canto(s1 - r[1], f0 + r[1], r[1], Math.PI * 1.5); canto(s1 - r[2], f1 - r[2], r[2], 0); canto(s0 + r[3], f1 - r[3], r[3], Math.PI / 2);
    return l.filter((p, i) => { const q = l[(i + 1) % l.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > .02; });
  }
  function afasta(c, d) {
    if (!d) return c;
    return c.map((p, i) => { const a = c[(i + c.length - 1) % c.length], b = c[(i + 1) % c.length], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), n = [u[1] / lu + v[1] / lv, -u[0] / lu - v[0] / lv], l = Math.hypot(...n) || 1, q = Math.max(.5, (n[0] * u[1] / lu - n[1] * u[0] / lu) / l); return [p[0] + n[0] / l * d / q, p[1] + n[1] / l * d / q]; });
  }
  let M = null;
  /** Massa com luz rebatida do chão (forro não fica preto) e iluminação própria à noite; vidro com céu, nuvem e chapas levemente desalinhadas. */
  function materiais(k) {
    if (M) return M;
    const { T, V } = k, cor = (o, nome) => Object.assign(new T.StandardMaterial({ vertexColors: true, ...o }), { nomeParte: nome });
    const luzPropria = (m, tom) => { m.onBeforeCompile = p => { p.uniforms.uRebate = V.rebate; p.uniforms.uNoite = V.noite; p.fragmentShader = "uniform float uRebate, uNoite;\n" + p.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n{ float baixo = max(0., -inverseTransformDirection(normal, viewMatrix).y); totalEmissiveRadiance += diffuseColor.rgb * (uRebate * (1. + 2.2 * baixo) + uNoite * vec3(${tom})); }`); }; m.customProgramCacheKey = () => "massa" + tom; return m; };
    const vidro = cor({ roughness: .12, metalness: .35 }, "vidro");
    vidro.onBeforeCompile = p => {
      p.uniforms.uNoite = V.noite; p.vertexShader = "varying vec3 vMundo;\n" + p.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvMundo = (modelMatrix * vec4(position, 1.)).xyz;");
      p.fragmentShader = "uniform float uNoite; varying vec3 vMundo;\nfloat mvH(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }\nfloat mvN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mvH(i),mvH(i+vec2(1,0)),f.x),mix(mvH(i+vec2(0,1)),mvH(i+vec2(1,1)),f.x),f.y); }\n" + p.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        { vec3 v = normalize(vViewPosition), w = inverseTransformDirection(normal, viewMatrix), r = inverseTransformDirection(reflect(-v, normal), viewMatrix); vec2 m = mod(vMundo.xz, 2048.);
          float lado = m.x * -w.z + m.y * w.x, chapa = mvH(floor(vec2(lado / 1.5, vMundo.y / 1.55)) + 7.); r = normalize(r + (chapa - .5) * vec3(.05, .09, .05));
          float fr = .16 + .74 * pow(1. - clamp(abs(dot(v, normal)), 0., 1.), 3.), ceu = smoothstep(-.06, .55, r.y), nuvem = mvN(r.xz / (abs(r.y) + .25) * 2.3 + m * .01);
          vec3 sky = mix(vec3(.60,.64,.66), vec3(.24,.42,.68), ceu) + .24 * nuvem * ceu; sky = mix(vec3(.15,.16,.15) + .10 * mvN(vec2(lado * .22, vMundo.y * .5)), sky, smoothstep(-.10, .03, r.y));
          float dentro = mvN(vec2(lado * .33, floor(vMundo.y / 3.1) * 7.)) * (.4 + .6 * fract(vMundo.y / 3.1));
          totalEmissiveRadiance += (sky * fr + diffuseColor.rgb * dentro * .5) * (1. - uNoite) * .85 + vec3(.05,.075,.10) * fr * uNoite; }`); };
    M = { massa: luzPropria(cor({ roughness: .78, metalness: 0 }, "massa"), ".20,.145,.085"), clara: luzPropria(cor({ roughness: .82, metalness: 0 }, "massa"), ".62,.64,.66"), vidro, chapa: cor({ roughness: .4, metalness: .25 }, "chapa"), luz: Object.assign(new T.BasicMaterial({ color: 0xffd9a0 }), { nomeParte: "luz" }), vitrine: Object.assign(new T.BasicMaterial({ color: 0x8a6236 }), { nomeParte: "luz" }) };
    return M;
  }
  function texto(k, linhas, fundo, tinta, w = 1024, h = 256, fonte = "Georgia,serif") {
    const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d");
    if (fundo) { g.fillStyle = fundo; g.fillRect(0, 0, w, h); }
    g.fillStyle = tinta; g.textAlign = "center"; g.textBaseline = "middle";
    linhas.forEach((t, i) => { const q = h / linhas.length * .74; g.font = `600 ${q}px ${fonte}`; const l = g.measureText(t).width; if (l > w * .94) g.font = `600 ${Math.max(10, q * w * .94 / l)}px ${fonte}`; g.fillText(t, w / 2, h * (i + .52) / linhas.length); });
    const tex = k.textura(c, { mapa: true });
    return new k.T.StandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: .55, roughness: .5, alphaTest: fundo ? 0 : .4 });
  }

  // ---------------------------------------------------------------- Hotel Majestic Palace
  const HA = [426.9, -1534.6], HT = [-.6281, -.7773], HN = [-.7773, .6281];
  // o que o interior (ilha-majestic.js) precisa saber: eixos, altura do primeiro andar da torre, pé-direito, número de andares
  const G0 = 2.602, MAJ = { HA, HT, HN, T0: 15.3, PE: 3.12, N: 15, g: null, piso: q => G0 + 15.3 + q * 3.12 };
  const PRETAS = [[43.6, 20.2], [43.4, 22.8], [40.6, 25.6], [38, 26.4]];
  const naPorta = (i, a, b) => { const s = (a[0] + b[0]) / 2 - 36.4, f = (a[1] + b[1]) / 2 - 18.6; return s > 0 && f > 0 && Math.abs(Math.atan2(f, s) - Math.PI / 4) < .24; };      // porta aberta no meio da rotunda
  function majestic(k) {
    const { massa, vidro, chapa, luz, vitrine } = materiais(k), o = obra(k, HA, HT, HN), g = k.solo(402, -1544) + .05; MAJ.g = g;
    const OCRE = 0xdcb067, OCREC = 0xe6c07c, VID = 0x2c7580, VIDE = 0x1d5561, ESC = 0x2b2a2e, PRETO = 0x17181b, PEDRA = 0xb7ab97;
    const base = contorno(0, 45, 0, 27.6, [.6, 2.5, 8, 2.5]), Y = q => g + q;
    const naRua = (i, a, b) => (a[0] + b[0]) / 2 > .3, curva = (i, a, b) => { const s = (a[0] + b[0]) / 2, f = (a[1] + b[1]) / 2; return s > 37.1 && f > 19.7; };
    // térreo recuado de vidro, com colunas; o lado da rua Frei Caneca fica na linha da calçada
    const recuo = contorno(.02, 43.4, 1.2, 25.6, [0, 2, 7, 0]);
    o.tampa(massa, base, Y(.03), 1, PEDRA);
    o.faixa(vidro, recuo, Y(0), Y(4.7), 0, VID, (i, a, b) => naRua(i, a, b) && !naPorta(i, a, b)); o.faixa(vidro, recuo, Y(2.7), Y(4.7), 0, VID, naPorta); o.friso(chapa, recuo, Y(2.62), Y(2.74), .06, 0xc9a24a, naPorta);
    for (let s = 2.5; s < 38; s += 3.9) { o.tubo(massa, s, 26.9, .32, Y(0), Y(4.7), OCREC); o.caixa(chapa, s - .03, s + .03, Y(0), Y(4.7), 25.6, 25.68, ESC); }
    for (const [s, f] of PRETAS) { o.tubo(chapa, s, f, .62, Y(0), Y(4.7), PRETO, 18); o.tubo(chapa, s, f, .74, Y(0), Y(.3), PRETO, 18); }
    for (const y of [1.6, 3.1]) o.faixa(chapa, recuo, Y(y), Y(y + .07), .04, 0xa9b4b6, (i, a, b) => naRua(i, a, b) && (y > 3 || !naPorta(i, a, b)));
    // lado da rua: parede com o vão da recepção (a sala aberta entra aqui)
    const P0 = 8.4, P1 = 20.6;                                    // f do vão
    o.face(massa, [[0, Y(-1), 0], [0, Y(-1), P0], [0, Y(4.7), P0], [0, Y(4.7), 0]], [-1, 0, 0], OCRE); o.face(massa, [[0, Y(-1), P1], [0, Y(-1), 27.6], [0, Y(4.7), 27.6], [0, Y(4.7), P1]], [-1, 0, 0], OCRE);
    o.face(massa, [[0, Y(3), P0], [0, Y(3), P1], [0, Y(4.7), P1], [0, Y(4.7), P0]], [-1, 0, 0], OCREC);
    o.tampa(massa, base, Y(4.7), -1, 0x5b5852);
    // marquise escura com o nome na rotunda
    o.friso(chapa, base, Y(4.7), Y(5.75), .5, ESC); o.friso(massa, base, Y(4.66), Y(4.74), .62, OCREC);
    // três andares de base: vidro atrás, faixas ocre na frente
    o.faixa(vidro, base, Y(5.75), Y(14.7), 0, VID);
    const semCurva = (i, a, b) => !curva(i, a, b);
    for (const [a, b] of [[5.75, 6.7], [8.5, 9.6], [11.3, 12.3]]) o.friso(massa, base, Y(a), Y(b), .28, OCRE, semCurva);
    for (const y of [6.7, 8.6, 9.6, 11.4, 12.4]) o.friso(chapa, base, Y(y), Y(y + .08), .1, 0x9fb4b6, curva);
    base.forEach((a, i) => { const b = base[(i + 1) % base.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [u[1], -u[0]]; if (L < 3) { if (curva(i, a, b)) o.caixa(chapa, a[0] + n[0] * .06 - .03, a[0] + n[0] * .06 + .03, Y(5.8), Y(14.6), a[1] + n[1] * .06 - .03, a[1] + n[1] * .06 + .03, 0x9fb4b6); return; }
      const m = Math.max(1, Math.round(L / 6.2));
      for (let j = 0; j <= m; j++) { const d = j / m * L, e = .55, s = a[0] + u[0] * d, f = a[1] + u[1] * d, w = q => [Math.min(...q), Math.max(...q)], [s0, s1] = w([s - u[0] * e, s + u[0] * e, s + n[0] * .22]), [f0, f1] = w([f - u[1] * e, f + u[1] * e, f + n[1] * .22]); o.caixa(massa, s0, s1, Y(6.6), Y(11.4), f0, f1, OCREC); }
    });
    // cornija escura e terraço com piscina
    o.friso(chapa, base, Y(14.7), Y(15.35), 1, ESC); o.friso(massa, base, Y(14.6), Y(14.72), 1.1, OCREC); o.tampa(massa, base, Y(15.3), 1, 0xc9bda6, .9);
    o.faixa(vidro, afasta(base, .5), Y(15.35), Y(16.35), 0, 0x6fa6ae); o.faixa(vidro, afasta(base, .5).slice().reverse(), Y(15.35), Y(16.35), 0, 0x6fa6ae);
    o.caixa(massa, 10, 27, Y(15.3), Y(15.62), 18.8, 25.2, 0xf1ece0); o.face(vidro, [[10.6, Y(15.64), 19.4], [26.4, Y(15.64), 19.4], [26.4, Y(15.64), 24.6], [10.6, Y(15.64), 24.6]], [0, 1, 0], 0x2fa7c4);
    for (let s = 11; s < 27; s += 2.6) { o.caixa(massa, s, s + .7, Y(15.32), Y(15.7), 16.5, 18.3, 0xf6f3ea); o.tubo(massa, 29.5 + (s - 11) * .75, 21.8, .28, Y(15.3), Y(15.95), 0x9c6b46, 8); o.tubo(massa, 29.5 + (s - 11) * .75, 21.8, .8, Y(15.9), Y(17), 0x4c7a3c, 8, .15); }
    // torre: ponta redonda, faixa central de vidro, janelas em fita
    const T0 = 15.3, PE = 3.12, N = 15, TOPO = T0 + PE * N, torre = contorno(4.5, 41.5, 1.4, 15.4, [.8, 6.9, 6.9, .8]), ponta = (i, a, b) => (a[0] + b[0]) / 2 > 34.8;
    o.faixa(massa, torre, Y(T0), Y(TOPO), 0, OCRE, (i, a, b) => !ponta(i, a, b)); o.faixa(vidro, torre, Y(T0), Y(TOPO), -.9, VIDE, ponta);
    const acesas = [];
    for (let q = 0; q < N; q++) {
      const y = T0 + q * PE;
      o.friso(massa, torre, Y(y - .12), Y(y + .22), .12, OCREC, ponta, -1.4); o.faixa(massa, torre, Y(y + .22), Y(y + .62), .1, OCRE, ponta); o.faixa(vidro, torre, Y(y + .62), Y(y + 1.15), .08, 0x6fa6ae, ponta);
      for (const [f, d] of [[15.4, 1], [1.4, -1]]) {
        o.caixa(massa, 5.2, 34.6, Y(y - .06), Y(y + .1), d > 0 ? f : f - .1, d > 0 ? f + .1 : f, OCREC);
        for (let j = 0; j < 8; j++) {
          const s = 5.9 + j * 3.65; if (d > 0 && s > 18.2 && s < 25.4) continue;
          const F = f + d * .02, J = [[s, Y(y + 1.02), F], [s + 2.7, Y(y + 1.02), F], [s + 2.7, Y(y + 2.42), F], [s, Y(y + 2.42), F]];
          o.face(vidro, J, [0, 0, d], VID); o.caixa(chapa, s + 1.32, s + 1.38, Y(y + 1.02), Y(y + 2.42), Math.min(f, f + d * .06), Math.max(f, f + d * .06), 0x39474b); o.caixa(massa, s - .1, s + 2.8, Y(y + 2.42), Y(y + 2.56), Math.min(f, f + d * .26), Math.max(f, f + d * .26), OCREC); o.caixa(massa, s - .06, s + 2.76, Y(y + .92), Y(y + 1.02), Math.min(f, f + d * .14), Math.max(f, f + d * .14), OCREC);
          if ((q * 7 + j * 13 + (d > 0 ? 5 : 0)) % 5 < 2) acesas.push([J.map(p => [p[0], p[1], p[2] + d * .03]), d]);
        }
      }
      for (const f of [4.6, 9.6]) o.face(vidro, [[4.48, Y(y + 1), f], [4.48, Y(y + 1), f + 2.4], [4.48, Y(y + 2.4), f + 2.4], [4.48, Y(y + 2.4), f]], [-1, 0, 0], VID);
    }
    { const a = Y(T0 - .3), b = Y(TOPO + 1.2); o.face(vidro, [[19.2, a, 16.3], [24.6, a, 16.3], [24.6, b, 16.3], [19.2, b, 16.3]], [0, 0, 1], VIDE); for (const [s, d] of [[19.2, -1], [24.6, 1]]) o.face(vidro, [[s, a, 15.2], [s, a, 16.3], [s, b, 16.3], [s, b, 15.2]], [d, 0, 0], VIDE); o.face(vidro, [[19.2, b, 15.2], [24.6, b, 15.2], [24.6, b, 16.3], [19.2, b, 16.3]], [0, 1, 0], VIDE); } for (let q = 0; q <= N; q++) o.caixa(chapa, 19.1, 24.7, Y(T0 + q * PE - .1), Y(T0 + q * PE + .06), 15.2, 16.4, 0x86a4a8); for (let s = 19.2; s < 24.8; s += 1.35) o.caixa(chapa, s - .04, s + .04, Y(T0), Y(TOPO), 16.3, 16.38, 0x86a4a8);
    // coroamento
    o.friso(massa, torre, Y(TOPO), Y(TOPO + .7), .3, OCREC); o.friso(chapa, torre, Y(TOPO + .7), Y(TOPO + 2.1), 1, ESC); o.tampa(chapa, torre, Y(TOPO + 2.1), 1, 0x8d8a83, 1);
    o.caixa(vidro, 10, 33, Y(TOPO + 2.1), Y(TOPO + 4.6), 4, 12.6, VIDE); o.caixa(chapa, 9.4, 33.6, Y(TOPO + 4.6), Y(TOPO + 5), 3.4, 13.2, ESC);
    const c0 = TOPO + 1, c1 = TOPO + 10, A = [17.6, 26.2, 7.4, 16.9], B = [15.8, 28, 5.8, 18.6];
    o.caixa(chapa, A[0], A[1], Y(c0), Y(c1 - 2.4), A[2], A[3], ESC);
    for (const [f, d, e] of [[A[3], 1, B[3]], [A[2], -1, B[2]]]) o.face(chapa, [[A[0], Y(c1 - 2.4), f], [A[1], Y(c1 - 2.4), f], [B[1], Y(c1), e], [B[0], Y(c1), e]], [0, -.3, d], ESC);
    for (const [s, d, e] of [[A[1], 1, B[1]], [A[0], -1, B[0]]]) o.face(chapa, [[s, Y(c1 - 2.4), A[2]], [s, Y(c1 - 2.4), A[3]], [e, Y(c1), B[3]], [e, Y(c1), B[2]]], [d, -.3, 0], ESC);
    o.caixa(chapa, B[0], B[1], Y(c1), Y(c1 + .5), B[2], B[3], PRETO); o.tubo(chapa, 21.9, 11.6, .12, Y(c1 + .5), Y(c1 + 11), 0xd9dcdd, 8, .04);
    // letreiros
    const topo = texto(k, ["HOTEL", "MAJESTIC"], "#242327", "#fdf6e4", 1024, 640), rot = texto(k, ["HOTEL MAJESTIC PALACE"], "#2b2a2e", "#f4efe2", 2048, 160), UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
    // o lado em que a leitura começa depende da mão do eixo local
    const mao = HT[0] * HN[1] - HT[1] * HN[0] > 0 ? 1 : -1;
    const placa = (m, s0, s1, y0, y1, f, d) => { const [a, b] = mao * d > 0 ? [s0, s1] : [s1, s0]; o.face(m, [[a, y0, f], [b, y0, f], [b, y1, f], [a, y1, f]], [0, 0, d], 0xffffff, UV); };
    placa(topo, 18, 25.8, Y(c0 + 1.3), Y(c0 + 6.1), A[3] + .04, 1); placa(topo, 18, 25.8, Y(c0 + 1.8), Y(c0 + 6.4), A[2] - .04, -1);
    { const arco = afasta(base, .54), l = []; arco.forEach((p, i) => { const c = base[i]; if (c[0] > 36.9 && c[1] > 19.5) l.push(p); }); let L = [0]; for (let i = 1; i < l.length; i++) L.push(L[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); const tot = L[L.length - 1];
      for (let i = 1; i < l.length; i++) { let u0 = L[i - 1] / tot, u1 = L[i] / tot; if (mao > 0) { u0 = 1 - u0; u1 = 1 - u1; } const a = l[i - 1], b = l[i]; o.face(rot, [[a[0], Y(4.82), a[1]], [b[0], Y(4.82), b[1]], [b[0], Y(5.66), b[1]], [a[0], Y(5.66), a[1]]], [b[1] - a[1], 0, a[0] - b[0]], 0xffffff, [[u0, 0], [u1, 0], [u1, 1], [u0, 1]]); } }
    // frente da recepção: letreiro, marquise clara, vitrines, luminárias e vasos
    o.face(rot, [[-.55, Y(4.8), 20.2], [-.55, Y(4.8), 8.8], [-.55, Y(5.68), 8.8], [-.55, Y(5.68), 20.2]], [-1, 0, 0], 0xffffff, UV);
    o.caixa(chapa, -1.9, 0, Y(3.3), Y(3.52), P0 - .5, P1 + .5, ESC); o.caixa(massa, -1.95, 0, Y(3.52), Y(3.62), P0 - .55, P1 + .55, OCREC);
    for (const [a, b] of [[1.4, 4.2], [4.8, 7.6], [21.4, 23.9], [24.5, 26.6]]) { o.caixa(massa, -.1, 0, Y(.5), Y(3.6), a - .12, b + .12, OCREC); o.face(vidro, [[-.12, Y(.7), a], [-.12, Y(.7), b], [-.12, Y(3.4), b], [-.12, Y(3.4), a]], [-1, 0, 0], VID); o.face(vitrine, [[-.13, Y(.75), a + .1], [-.13, Y(.75), b - .1], [-.13, Y(3.3), b - .1], [-.13, Y(3.3), a + .1]], [-1, 0, 0], 0xffffff); }
    for (const f of [P0 - .25, P1 + .25]) { o.caixa(massa, -.75, -.2, Y(-.3), Y(.7), f - .28, f + .28, 0x4a4742); o.tubo(massa, -.47, f, .1, Y(.7), Y(1), 0x5b4632, 6); o.tubo(massa, -.47, f, .38, Y(.95), Y(2.1), 0x3f6e35, 8, .08); }
    for (let f = P0 + 1; f < P1; f += 2.05) o.face(luz, [[-1.3, Y(3.29), f - .16], [-1.3, Y(3.29), f + .16], [-.98, Y(3.29), f + .16], [-.98, Y(3.29), f - .16]], [0, -1, 0], 0xffffff);
    // luzes dos quartos
    for (const [p, d] of acesas) o.face(luz, p, [0, 0, d], 0xffffff);
    const G = o.fim(), lampadas = G.children.filter(q => q.name === "luz"); for (const l of lampadas) { l.castShadow = false; l.visible = false; } noturnos.push(h => { for (const l of lampadas) l.visible = h > .35; });
    // vidro da recepção, que sai quando a sala abre
    const pv = obra(k, HA, HT, HN); pv.face(vidro, [[.0, Y(-.6), P0], [.0, Y(-.6), P1], [.0, Y(3), P1], [.0, Y(3), P0]], [-1, 0, 0], VID); for (let f = P0; f <= P1; f += 1.74) pv.caixa(chapa, -.06, .02, Y(-.6), Y(3), f - .04, f + .04, 0x39474b);
    const [qx, qz] = no(HA, HT, HN, 41.35, 23.55);
    portas.push({ G: pv.fim(), nome: /^Majestic Palace$/, x: qx + OX, z: qz, nx: HT[0] + HN[0], nz: HT[1] + HN[1] });
  }
  function por(q) { const c = Math.floor(q.x / LADO) + "_" + Math.floor(q.z / LADO); if (!reg.porLadrilho.has(c)) reg.porLadrilho.set(c, []); reg.porLadrilho.get(c).push(q); }
  const no = (O, t, n, s, f) => [O[0] + t[0] * s + n[0] * f, O[1] + t[1] * s + n[1] * f];
  { const ang = Math.atan2(HT[1], HT[0]), cx = (s0, s1, f0, f1, y0, y1) => [...no(HA, HT, HN, (s0 + s1) / 2, (f0 + f1) / 2), (s1 - s0) / 2, (f1 - f0) / 2, ang, y0, y1];
    // vidro curvo da rotunda em pedaços, menos os três da porta
    const arco = []; for (let i = 0; i < 11; i++) if (i < 4 || i > 6) { const m = (i + .5) * Math.PI / 22, [x, z] = no(HA, HT, HN, 36.4 + Math.cos(m) * 6.98, 18.6 + Math.sin(m) * 6.98); arco.push([x, z, .08, .53, ang - m, 0, 7.7]); }
    por({ nome: "Hotel Majestic Palace", x: 402, z: -1544, erguer: majestic, pontos: [[402, -1544, 15.4]], caixas: [cx(0, 24, 0, 25.6, 0, 7.7), cx(24, 43.4, 1, 1.3, 0, 7.7), cx(43.35, 43.5, 1.2, 18.6, 0, 7.7), cx(24, 36.4, 25.52, 25.67, 0, 7.7), ...arco, ...PRETAS.map(([s, f]) => cx(s - .5, s + .5, f - .5, f + .5, 0, 7.7)), ...Array.from({ length: 10 }, (_, i) => cx(2.25 + i * 3.9, 2.75 + i * 3.9, 26.65, 27.15, 0, 7.7)),
    cx(0, 37, 0, 27.6, 7.75, G0 + 15.3), cx(37, 45, 0, 19.6, 7.75, G0 + 15.3), cx(37, 42.4, 19.6, 25, 7.75, G0 + 15.3), ...Array.from({ length: MAJ.N }, (_, q) => cx(4.5, 41.5, 1.4, 15.4, MAJ.piso(q), MAJ.piso(q + 1))), cx(17.6, 26.2, 7.4, 16.9, 65.2, 74)] }); }

  setInterval(() => {
    const d = window.__mtaDebug; if (!d || d.player?.pos.x < 1e4) return;
    const h = d.hours, f = h < 5.5 || h > 19.5 ? 1 : h < 6.5 ? 6.5 - h : h > 18.5 ? h - 18.5 : 0;
    for (const n of noturnos) n(f);
    for (const p of portas) { let q = p.q;
      // a porta do cadastro vai para o meio do vão de vidro
      if (!q && (q = p.q = window.MTAIlhaLugares?.lista.find(q => p.nome.test(q.nome)))) { const l = Math.hypot(p.nx, p.nz); Object.assign(q, { x: p.x, z: p.z, nx: p.nx / l, nz: p.nz / l, fachada: true, noShopping: true }); /* a porta é a da rotunda (ilha-majestic.js) */ window.MTAIlhaTerreos?.rever?.(q); } p.G.visible = !(q && window.MTAIlhaTerreos?.aberto(q)); }
  }, 700);
  return Object.freeze({ obra, contorno, afasta, por, no, materiais, texto, noturnos, portas, majestic: MAJ });
})();
