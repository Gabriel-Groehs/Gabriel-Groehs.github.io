/* Vale dos Sinos GTA — prédios com planta própria, em que se entra andando (a porta é de vs-portas.js, a sala é montada por nh-lugares.js).
   Feevale: cada prédio tem hall, corredor, duas salas com professor dando aula, laboratório, biblioteca e cantina; dá para sentar, assistir e fazer a prova.
   Rua Cinco de Abril, 200: apartamentos do térreo e do primeiro andar. O corpo do prédio (7,5 m de fundo, uma escada a cada 15,3 m) e as janelas vêm do modelo medido;
     sala com jantar, taco em escama de peixe, cozinha de madeira com granito preto, corredor de pedra e banheiro seguem fotografias de anúncio. A divisão exata das paredes é dedução.
   Faccentro (Rua Cinco de Abril, 287), West Coast / Grupo Priority (Rua Castro Alves, Ivoti), casas geminadas da Av. Rubem Berta e portarias: interiores plausíveis, não levantamento.
   As aulas são do jogo; os professores são fictícios. Entra depois de vs-abril.js e antes de nh-lugares.js. */
window.VSPlantas = (() => {
  "use strict";
  const D = window.MTAIlhaMarcosDados, OB = D?.obras ?? {}, OX = 20000, lugares = [], est = { salas: 0, alunos: 0, assados: 0, aulas: 0, erro: "" };
  const sorte = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  const BR = 0xf3f1ea, CL = 0xe9e4d8, MAD = 0x8a6242, MET = 0x4b5660, PT = 0x23272b, LUZ = 0xfffbe8, CEU = 0xcfe6f5, TACO = 0x7a4526, AZUL = 0xd9dcd9;

  // ================================================================ móveis
  /** Peças de mobília sobre o kit do jogo. r = quartos de volta: 0 olha para a frente do prédio (+z), 1 para +x, 2 para o fundo, 3 para -x. */
  function moveis(c) {
    const { box, shape } = c;
    const em = (x, z, r = 0, y = 0) => { const C = [1, 0, -1, 0][r & 3], S = [0, 1, 0, -1][r & 3]; return { cx: (dx, dy, dz, w, h, d, cor, solido) => box(x + dx * C + dz * S, y + dy, z - dx * S + dz * C, r & 1 ? d : w, h, r & 1 ? w : d, cor, solido), fo: (f, dx, dy, dz, w, h, d, cor) => shape(f, x + dx * C + dz * S, y + dy, z - dx * S + dz * C, r & 1 ? d : w, h, r & 1 ? w : d, cor) }; };
    const m = {
      em,
      /** Parede reta com vãos: [de, até, altura da verga, peitoril]. As distâncias correm do começo ao fim da parede. */
      muro(x0, z0, x1, z1, y, h, cor, vaos = [], e = .12) {
        const X = Math.abs(x1 - x0) > Math.abs(z1 - z0), L = X ? x1 - x0 : z1 - z0, s = Math.sign(L), n = Math.abs(L);
        const p = (a, b, y0, y1, solido = true) => { if (b - a < .02 || y1 - y0 < .02) return; const t = (a + b) / 2 * s; box(X ? x0 + t : x0, y + (y0 + y1) / 2, X ? z0 : z0 + t, X ? b - a : e, y1 - y0, X ? e : b - a, cor, solido); };
        let a = 0; for (const [u, v, alto = 2.1, base = 0] of vaos) { p(a, u, 0, h); p(u, v, alto, h); if (base) p(u, v, 0, base); else for (const q of [u, v]) box(X ? x0 + q * s : x0, y + alto / 2, X ? z0 : z0 + q * s, X ? .07 : e + .05, alto, X ? e + .05 : .07, 0x8d6a49); a = v; } p(a, n, 0, h);
      },
      /** Folha de porta aberta, encostada na parede. */
      folha(x, z, r, y = 0, cor = 0xf1eee6) { const q = em(x, z, r, y); q.cx(0, 1.04, 0, .76, 2.06, .045, cor); q.cx(.3, 1, .05, .05, .05, .06, 0xc9b27a); },
      luz(x, z, y, w = .5, d = .5) { box(x, y - .03, z, w, .05, d, LUZ); },
      pendente(x, z, y, teto) { box(x, (y + teto) / 2, z, .02, teto - y, .02, PT); shape("cylinder", x, y, z, .46, .26, .46, 0xf6f2e6); shape("cylinder", x, y - .12, z, .4, .03, .4, LUZ); },
      tapete(x, z, w, d, cor, cor2, y = 0) { box(x, y + .022, z, w, .02, d, cor); if (cor2) for (const s of [-1, 1]) { box(x + s * (w / 2 - .12), y + .034, z, .07, .012, d - .2, cor2); box(x, y + .034, z + s * (d / 2 - .12), w - .2, .012, .07, cor2); } },
      ladrilho(x, z, w, d, cor = AZUL, y = 0) { box(x, y + .015, z, w, .03, d, cor); },
      quadro(x, z, r, w, h, cor, cor2, y = 1.5) { const q = em(x, z, r, y); q.cx(0, 0, 0, w, h, .04, PT); q.cx(0, 0, .025, w - .08, h - .08, .01, cor); q.cx(-w * .14, -h * .08, .032, w * .42, h * .5, .008, cor2); },
      tv(x, z, r, w = 1.1, y = 1.35) { const q = em(x, z, r, y); q.cx(0, 0, 0, w, w * .57, .06, PT); q.cx(0, 0, .035, w - .06, w * .57 - .06, .01, 0x3d6f98); q.cx(-w * .15, -.05, .042, w * .4, w * .2, .005, 0xd9b36a); },
      janela(x, z, r, w = 1.6, y = 0, cortina = 0xd8c39a) {
        const q = em(x, z, r, y); q.cx(0, 1.6, 0, w, 1.2, .04, CEU); for (const t of [-.5, -.17, .17, .5]) q.cx(t * w, 1.6, .03, .05, 1.24, .05, BR); for (const h of [1, 2.2]) q.cx(0, h, .03, w + .06, .06, .05, BR);
        if (!cortina) return; q.cx(0, 2.4, .1, w + .7, .04, .04, 0xb99a5a); const n = Math.round((w + .5) / .11); for (let i = 0; i < n; i++) { const u = -(w + .5) / 2 + (i + .5) * .11; if (Math.abs(u) < w * .22) continue; q.cx(u, 1.22, .1 + (i & 1) * .03, .11, 2.34, .035, i & 1 ? cortina : c.escurece(cortina, .9)); }
      },
      sofa(x, z, r, w = 2, cor = 0x4a342a, y = 0, manta = 0) { const q = em(x, z, r, y); q.cx(0, .22, .05, w, .36, .85, cor, true); q.cx(0, .62, -.3, w, .56, .24, cor); for (const s of [-1, 1]) q.cx(s * (w / 2 - .1), .46, .06, .2, .3, .85, cor); const n = Math.round(w / .75); for (let i = 0; i < n; i++) q.cx((i + .5 - n / 2) * (w - .4) / n, .45, .1, (w - .46) / n, .13, .66, c.escurece(cor, 1.25)); if (manta) { q.cx(w * .2, .92, -.28, .8, .05, .32, manta); q.cx(w * .2, .7, -.16, .78, .42, .05, manta); } },
      cadeira(x, z, r, y = 0, cor = 0xe4dfd0, pe = 0x4a2f1f) { const q = em(x, z, r, y); q.cx(0, .45, 0, .42, .07, .42, cor); q.cx(0, .8, -.19, .42, .62, .06, cor); for (const a of [-.17, .17]) for (const b of [-.17, .17]) q.cx(a, .21, b, .04, .42, .04, pe); },
      jantar(x, z, y = 0) { shape("cylinder", x, y + .745, z, 1.36, .05, 1.36, 0xd9c7a6); shape("cylinder", x, y + .79, z, .72, .03, .72, 0xefe6d2); shape("cylinder", x, y + .37, z, .26, .72, .26, 0xcdb891); box(x, y + .37, z, .4, .74, .4, null, true); for (let i = 0; i < 4; i++) { const a = [[0, 1.0, 2], [1.0, 0, 3], [0, -1.0, 0], [-1.0, 0, 1]][i]; m.cadeira(x + a[0], z + a[1], a[2], y, i & 1 ? 0xe9e5da : 0xd3cfc6); } shape("cylinder", x, y + .9, z, .1, .2, .1, 0xe9f0f0); for (let k = 0; k < 7; k++) { const g = k * 2.4; shape("cone", x + Math.cos(g) * .1, y + 1.1, z + Math.sin(g) * .1, .05, .26, .05, 0x5c8a44, g, Math.cos(g) * .35, Math.sin(g) * .35); shape("sphere", x + Math.cos(g) * .17, y + 1.24, z + Math.sin(g) * .17, .07, .09, .07, 0xf2c12e); } },
      cama(x, z, r, w = 1.5, y = 0, colcha = 0xe9e4d6, madeira = 0xd9a94e, faixa = 0xb5483a) { const q = em(x, z, r, y); q.cx(0, .22, .05, w, .3, 1.95, madeira, true); q.cx(0, .45, .05, w - .04, .2, 1.9, 0xf7f5ef); q.cx(0, .56, .28, w + .06, .05, 1.42, colcha); for (const s of [-1, 1]) q.cx(s * (w / 2 + .02), .42, .28, .04, .28, 1.42, colcha); q.cx(0, .59, .62, w + .07, .015, .16, faixa); q.cx(0, .7, -.96, w + .1, 1, .07, madeira); const n = w > 1.2 ? [-.36, .36] : [0]; for (const s of n) q.cx(s, .62, -.64, .6, .14, .4, 0xffffff); q.cx(0, .72, -.5, .4, .24, .12, 0x24406b); },
      roupeiro(x, z, r, w = 2.4, y = 0, cor = 0xdba942, h = 2.3) { const q = em(x, z, r, y), n = Math.round(w / .48); q.cx(0, h / 2, 0, w, h, .56, cor, true); for (let i = 0; i <= n; i++) q.cx((i / n - .5) * w, h / 2, .285, .012, h - .1, .012, c.escurece(cor, .6)); for (let i = 0; i < n; i++) q.cx(((i + (i & 1 ? .16 : .84)) / n - .5) * w, 1.1, .3, .03, .22, .03, 0x6b4a22); },
      comoda(x, z, r, y = 0, cor = 0xd9a94e) { const q = em(x, z, r, y); q.cx(0, .42, 0, .95, .84, .42, cor, true); for (let i = 0; i < 4; i++) { q.cx(0, .16 + i * .2, .215, .86, .012, .012, c.escurece(cor, .6)); for (const s of [-.22, .22]) q.cx(s, .24 + i * .19, .22, .12, .025, .02, 0x6b4a22); } for (let i = 0; i < 5; i++) q.fo("cylinder", -.35 + i * .16, .91, 0, .06, .12 + (i % 3) * .04, .06, [0xc2304a, 0x2f6fae, 0xe7c27a, 0xffffff, 0x3f8f5a][i]); },
      /** Cozinha em L de madeira listrada com granito preto, como na fotografia. */
      cozinha(x, z, r, w = 2.9, y = 0, mad = 0x7b4d2a) {
        const q = em(x, z, r, y), n = Math.round(w / .5); q.cx(0, .44, 0, w, .86, .58, mad, true); q.cx(0, .9, .01, w + .04, .05, .64, PT); q.cx(0, 1.16, -.27, w, .5, .04, 0x1c1e20);
        for (let i = 0; i < n; i++) { const u = (i + .5) / n * w - w / 2; q.cx(u, .44, .295, w / n - .02, .8, .015, i & 1 ? c.escurece(mad, 1.22) : c.escurece(mad, .84)); q.cx(u, .74, .315, .22, .025, .025, 0xd9dcde); }
        q.cx(-w * .22, .925, .02, .62, .015, .42, 0xc7ccd0); q.fo("cylinder", -w * .22, 1.06, -.16, .035, .28, .035, 0xd9dcde); q.cx(-w * .22, 1.2, -.08, .03, .03, .18, 0xd9dcde);
        q.cx(w * .24, .935, .02, .56, .02, .5, 0x101214); for (const a of [-.13, .13]) for (const b of [-.11, .13]) q.fo("cylinder", w * .24 + a, .955, .02 + b, .16, .02, .16, 0x5b6064); q.cx(w * .24, 1.62, -.14, .6, .12, .4, 0xcfd3d6);
        for (const u of [-w * .28, w * .02]) { q.cx(u, 1.95, -.14, .84, .62, .34, mad); q.cx(u, 1.95, .035, .02, .58, .012, c.escurece(mad, .6)); } q.cx(w * .24, 1.98, -.14, .62, .56, .34, c.escurece(mad, 1.2));
        for (let i = 0; i < 6; i++) q.cx(-w * .42 + i * .1, 1.42, -.22, .045, .2, .02, [0xc2304a, 0xd9dcde, 0x2b2b2b][i % 3]); q.fo("cylinder", w * .24 - .13, 1.02, .15, .2, .13, .2, 0xb9bec2);
      },
      geladeira(x, z, r, y = 0) { const q = em(x, z, r, y); q.cx(0, .9, 0, .68, 1.78, .66, 0xf1f3f3, true); q.cx(0, 1.26, .335, .66, .012, .012, 0x9aa1a5); for (const h of [.95, 1.5]) q.cx(-.27, h, .35, .03, .36, .04, 0xb9bec2); q.cx(.1, 1.02, .34, .16, .24, .012, 0x3c4246); q.cx(.14, 1.55, .34, .1, .08, .01, 0xe2572b); },
      banheiro(x, z, r, y = 0) { // vaso, bancada com cuba e box de vidro com porcelanato que imita madeira
        const q = em(x, z, r, y); q.cx(-.95, 1.2, -.2, .9, 2.4, .03, 0xa98a66); q.cx(-1.4, 1.2, .2, .03, 2.4, .8, 0xa98a66); for (let i = 1; i < 12; i++) q.cx(-.95, i * .2, -.18, .9, .012, .012, 0x7d6346); q.cx(-.5, 1.05, .2, .03, 2, .8, null, true); q.cx(-.5, 2.06, .2, .05, .05, .82, BR); q.fo("cylinder", -1.1, 2.12, .1, .2, .03, .2, 0xc7ccd0); q.cx(-.95, 1.5, -.17, .34, .24, .03, 0x4a3a2a);
        q.fo("cylinder", -.05, .22, .12, .3, .42, .4, 0xffffff); q.fo("cylinder", -.05, .44, .15, .4, .05, .5, 0xffffff); q.cx(-.05, .62, -.12, .4, .42, .18, 0xffffff, true);
        q.cx(.9, .4, .02, 1.1, .74, .46, 0x9a7550, true); q.cx(.9, .8, .02, 1.14, .05, .5, 0xe9e2d2); q.cx(.72, .88, .04, .48, .12, .34, 0xffffff); q.cx(.9, 1.55, -.18, 1, .8, .03, 0xc9dbe2); q.cx(1.36, 1.55, -.12, .12, .8, .12, 0x33302c);
      },
      mesaEscritorio(x, z, r, y = 0, cor = 0xd9c9ac, telas = 1) { const q = em(x, z, r, y); q.cx(0, .73, 0, 1.4, .04, .7, cor, true); for (const s of [-1, 1]) q.cx(s * .66, .36, 0, .05, .72, .62, MET); for (let i = 0; i < telas; i++) { const u = (i - (telas - 1) / 2) * .56; q.cx(u, 1.06, -.16, .52, .32, .03, PT); q.cx(u, 1.06, -.138, .48, .28, .008, [0x6fb1d9, 0xe7edf0, 0x9ccf9a][Math.abs(Math.round(x * 3 + z + i)) % 3]); q.cx(u, .82, -.16, .05, .16, .05, PT); } q.cx(0, .76, .12, .42, .02, .14, 0x3a3e42); q.cx(.34, .76, .12, .06, .025, .1, 0x3a3e42); q.cx(-.5, .8, .1, .22, .08, .3, 0xf5f3ec); m.giratoria(x, z, r, y, .72, em); },
      giratoria(x, z, r, y = 0, dz = 0, _ = 0, cor = 0x2d3136) { const q = em(x, z, r, y); q.cx(0, .48, dz, .46, .08, .46, cor); q.cx(0, .84, dz + .22, .44, .6, .07, cor); q.fo("cylinder", 0, .25, dz, .06, .42, .06, MET); q.cx(0, .06, dz, .5, .04, .07, MET); q.cx(0, .06, dz, .07, .04, .5, MET); },
      carteira(x, z, r, y = 0, cor = 0x3f8f5f) { const q = em(x, z, r, y); q.cx(0, .73, .42, .64, .035, .44, 0xe3d2ad, true); for (const s of [-.27, .27]) { q.cx(s, .36, .3, .035, .72, .035, MET); q.cx(s, .36, .58, .035, .72, .035, MET); } q.cx(0, .44, -.14, .42, .04, .4, cor); q.cx(0, .78, -.34, .42, .32, .035, cor); for (const s of [-.17, .17]) { q.cx(s, .22, .02, .03, .44, .03, MET); q.cx(s, .4, -.32, .03, .78, .03, MET); } if (sorte(x, z) < .75) { q.cx(-.08, .757, .4, .2, .018, .27, [0xffffff, 0x2f6fae, 0xc2304a, 0xf0c64a][sorte(z, x) * 4 | 0]); q.cx(.16, .757, .4, .016, .012, .15, 0x2b56b0); } },
      estante(x, z, r, w = 1.8, y = 0, h = 2, cor = MAD) { const q = em(x, z, r, y); q.cx(0, h / 2, -.13, w, h, .03, c.escurece(cor, .8), true); for (const s of [-1, 1]) q.cx(s * w / 2, h / 2, 0, .04, h, .3, cor); const n = Math.floor(h / .4); for (let i = 0; i <= n; i++) { q.cx(0, i * .4 + .03, 0, w, .03, .3, cor); if (i === n) break; for (let u = -w / 2 + .06, k = 0; u < w / 2 - .08; k++) { const g = .03 + sorte(k + i * 31, x + z) * .035, a = .2 + sorte(k * 3 + i, z) * .12; if (sorte(k, i + x) > .12) q.cx(u + g / 2, i * .4 + .045 + a / 2, .02, g - .004, a, .2, [0x8a2f2a, 0x2f5a86, 0x3f7a4f, 0xd9b36a, 0x5b3f6a, 0xe9e4d6, 0x33363b][sorte(k * 7, i + z) * 7 | 0]); u += g; } } },
      extintor(x, z, y = 0) { shape("cylinder", x, y + .85, z, .16, .46, .16, 0xc8161d); shape("cylinder", x, y + 1.12, z, .06, .1, .06, PT); }
    };
    return m;
  }
  const escurece = (h, f) => [16, 8, 0].reduce((s, b) => s | Math.min(255, Math.round((h >> b & 255) * f)) << b, 0);
  const pronto = c => { c.escurece = escurece; return moveis(c); };
  /** Tela desenhada, presa na parede da sala; devolve a textura para poder ser redesenhada. */
  function tela(c, x, y, z, r, w, h, larg, desenha) {
    const { world, b, pos, site } = c, cv = document.createElement("canvas"); cv.width = larg; cv.height = Math.round(larg * h / w); const g = cv.getContext("2d"); desenha(g, cv.width, cv.height);
    const t = world.texture(cv), m = new world.Mesh(new world.Plane(w, h), new world.Basic({ map: t })), p = pos(x, z, y); m.position.set(p.x, p.y, p.z); m.rotation.y = site.yaw + r * Math.PI / 2; b.group.add(m); return { t, g, w: cv.width, h: cv.height };
  }
  const fonte = (g, t, p = 700) => { g.font = `${p} ${t}px "Barlow Condensed","Arial Narrow",Arial,sans-serif`; };

  // ================================================================ gente: alunos sentados "assados"
  // Um modelo pronto posa uma vez, a malha é congelada e repetida como instância: uma turma inteira custa poucos desenhos.
  const TURMA = [[1, { female: false }], [1, { female: true, jog: true }], [0, { female: false }], [2, { female: true }], [6, { female: false }], [0, { female: true, old: true }]], SENTADA = [0, { female: true }], assados = new Map();
  let Inst = null;
  /** Dobra pernas e braços do corpo em pé até a posição sentada. O quadril fica a 53 cm do chão; quem coloca o corpo na cadeira desconta 33 cm. */
  function senta(g) {
    const T = d3(), r = g.actorVisual, X = new T.Vector3(1, 0, 0), Qt = r.quaternion.constructor, Q = new Qt(), P = new Qt(), W = new Qt(), acha = (n, l) => { let m = null; r.traverse(o => { if (!m && n.test(o.name) && (l === "R" ? /_r$|_R$|^Right/ : /_l$|_L$|^Left/).test(o.name)) m = o; }); return m; };
    const gira = (o, a) => { if (!o) return; Q.setFromAxisAngle(X, a); o.getWorldQuaternion(W); o.parent.getWorldQuaternion(P).invert(); o.quaternion.copy(P.multiply(Q).multiply(W)); o.updateMatrixWorld(true); };
    let quadril = null; for (const l of ["L", "R"]) {
      const coxa = acha(/^(thigh_|Thigh_)|UpLeg$/, l), perna = acha(/^(calf_|Calf_|shin_)|^(Left|Right)Leg$/, l), pe = acha(/^(foot_|Foot_)|Foot$/, l), braco = acha(/^(upperarm_|UpperArm_)|^(Left|Right)Arm$/, l), ante = acha(/^(lowerarm_|forearm_|LowerArm_)(?!prox)|^(Left|Right)ForeArm$/, l);
      if (pe && perna && pe.parent !== perna) perna.attach(pe); quadril ??= coxa?.getWorldPosition(new T.Vector3()); gira(coxa, -1.5); gira(perna, 1.45); gira(braco, -.5); gira(ante, -.75);
    }
    if (quadril) { g.root.position.y = .53 + .33 - quadril.y; g.root.updateMatrixWorld(true); }
  }
  const d3 = () => dbg().T3;
  function assar(k) {
    if (assados.has(k)) return assados.get(k);
    const [modo, i, leve] = k.split("|"), [seed, op] = modo === "sit" && i === "5" ? SENTADA : TURMA[+i], p = (async () => {
      const d = dbg(), W = window.MTACidadeKit.world, g = W.makePerson(9400 * 7 + seed, { ...op, hat: null }); const j = d.player.pos; g.root.position.set(j.x, j.y - 60, j.z); d.scene.add(g.root);
      for (let n = 0; n < 60 && !g.actorVisual; n++) await new Promise(r => setTimeout(r, 200));
      if (!g.actorVisual) { d.scene.remove(g.root); return null; }
      for (let n = 0; n < 4; n++) { g.root.position.set(d.player.pos.x, d.player.pos.y - 60, d.player.pos.z); g.setVisualDistance?.(leve ? 30 : 4); g.pose(.1, { mode: modo === "sit" ? "idle" : modo, speed: 0 }); }
      g.root.position.set(0, 0, 0); g.root.rotation.set(0, 0, 0); g.root.updateMatrixWorld(true); if (modo === "sit") senta(g);
      const T = d.T3, partes = [], v = new T.Vector3(), n = new T.Vector3(), a = new T.Vector3(), ms = []; g.root.traverseVisible(o => { if (o.isMesh) ms.push(o); });
      for (const o of ms) {
        await new Promise(r => setTimeout(r, 30));
        const G = o.geometry, P = G.attributes.position, N = G.attributes.normal, c = P.count, np = new Float32Array(c * 3), nn = new Float32Array(c * 3), geo = new T.BufferGeometry();
        for (let q = 0; q < c; q++) {
          v.fromBufferAttribute(P, q); n.fromBufferAttribute(N, q).multiplyScalar(.01).add(v);
          if (o.isSkinnedMesh) { o.applyBoneTransform(q, v); o.applyBoneTransform(q, n); }
          v.applyMatrix4(o.matrixWorld); n.applyMatrix4(o.matrixWorld); a.copy(n).sub(v).normalize(); np.set([v.x, v.y, v.z], q * 3); nn.set([a.x, a.y, a.z], q * 3);
        }
        geo.setAttribute("position", new T.BufferAttribute(np, 3)); geo.setAttribute("normal", new T.BufferAttribute(nn, 3)); if (G.attributes.uv) geo.setAttribute("uv", G.attributes.uv); if (G.attributes.color) geo.setAttribute("color", G.attributes.color); if (G.index) geo.setIndex(G.index); for (const q of G.groups) geo.addGroup(q.start, q.count, q.materialIndex);
        partes.push([geo, o.material]);
      }
      d.scene.remove(g.root); est.assados++; return partes;
    })().catch(e => { est.erro = String(e.stack ?? e).slice(0, 300); return null; });
    assados.set(k, p); return p;
  }
  function instancia() { if (!Inst) dbg().scene.traverse(o => { if (!Inst && o.isInstancedMesh) Inst = o.constructor; }); return Inst; }
  /** l: [x, z, quartos de volta (pode ser fração), y] no chão da sala. */
  function turma(c, l, modo = "sit") {
    const { rua, b, pos, site } = c; if (!rua || !l.length) return;
    rua.fila.push(() => {
      const d = dbg(), g = new d.T3.Group(); g.userData.soDentro = true; b.group.add(g); est.alunos += l.length;
      const por = TURMA.map(() => []); l.forEach((q, i) => por[(i * 5 + Math.floor(sorte(q[0], q[1]) * 6)) % 6].push(q));
      por.forEach(async (qs, i) => {
        if (!qs.length) return; const ps = await assar(modo + "|" + i), I = instancia(); if (!ps || !I) return;
        for (const [geo, mat] of ps) { const m = new I(geo, mat, qs.length), M = m.matrix.clone(); qs.forEach((q, k) => { const p = pos(q[0], q[1], q[3] ?? 0), s = .97 + sorte(q[1], q[0]) * .07; M.makeRotationY(site.yaw + q[2] * Math.PI / 2 + (sorte(q[0] * 3, q[1]) - .5) * .25); M.scale(m.scale.clone().set(s, s, s)); M.setPosition(p.x, p.y + (modo === "sit" ? -.33 : 0), p.z); m.setMatrixAt(k, M); }); m.computeBoundingSphere(); m.matrixAutoUpdate = false; m.receiveShadow = false; g.add(m); }
      });
      return g;
    });
  }
  /** Uma pessoa viva (professor, atendente). feito(a) recebe o corpo. */
  function pessoa(c, seed, x, z, r, op, feito, y = 0) {
    const { rua, b, pos, site, world } = c; if (!rua) return;
    rua.fila.push(() => { const a = world.makePerson(seed, { hat: null, ...op }), p = pos(x, z, y); a.root.position.set(p.x, p.y, p.z); a.root.rotation.y = site.yaw + r * Math.PI / 2; a.pose(.016, { mode: op.senta ? "sit" : "idle", speed: 0 }); if (op.senta) a.root.position.y -= .33; b.group.add(a.root); feito?.({ g: a, giro: a.root.rotation.y, pos: a.root.position, y: a.root.position.y }); return a.root; });
  }

  // ================================================================ Feevale: aulas
  // [chave da obra, prédio, cor, área, laboratório, aulas: { t título, l linhas do quadro (o professor fala cada uma), p pergunta, o opções, c certa }]
  const CURSOS = {
    fv_verde: ["Prédio Verde", 0x3f8f5f, "Engenharias", "Laboratório de materiais", [
      { t: "Por que a ponte não cai", l: ["Todo peso precisa de um caminho até o chão.", "Embaixo, a viga estica: isso é tração.", "Em cima, a viga aperta: isso é compressão.", "Concreto aguenta aperto; aço aguenta esticão."], p: "Onde vai o aço numa viga apoiada nas pontas?", o: ["Embaixo, onde ela estica", "Só em cima", "Em lugar nenhum"], c: 0 },
      { t: "Atrito e o freio do carro", l: ["Força de atrito é coeficiente vezes força normal.", "Asfalto molhado tem coeficiente menor.", "Dobrou a velocidade? A energia quadruplica.", "Por isso a distância de frenagem cresce tanto."], p: "Dobrando a velocidade, a energia cinética fica…", o: ["igual", "duas vezes maior", "quatro vezes maior"], c: 2 }]],
    fv_amarelo: ["Prédio Amarelo", 0xe9c23a, "Moda e Design", "Ateliê de moda e calçado", [
      { t: "Do pé à fôrma", l: ["O calçado começa pela fôrma, não pelo couro.", "A fôrma copia o volume do pé, com folga.", "O cabedal é a parte de cima; o solado, a de baixo.", "O Vale dos Sinos virou polo por saber fazer isso."], p: "Como se chama a parte de cima do calçado?", o: ["Solado", "Cabedal", "Palmilha"], c: 1 },
      { t: "Cores que combinam", l: ["No círculo cromático, opostas são complementares.", "Vermelho e verde brigam e chamam atenção.", "Vizinhas no círculo são análogas: dão calma.", "Vitrine boa usa uma cor forte e muito respiro."], p: "Cores opostas no círculo cromático são…", o: ["análogas", "complementares", "neutras"], c: 1 }]],
    fv_azul: ["Prédio Azul", 0x3a78c8, "Química e Meio Ambiente", "Laboratório de química", [
      { t: "pH sem susto", l: ["A escala de pH vai de 0 a 14, em geral.", "Sete é neutro; abaixo é ácido; acima é básico.", "Cada ponto muda a acidez em dez vezes.", "Limão fica perto de 2; sabão, perto de 10."], p: "Uma água com pH 4 é…", o: ["ácida", "neutra", "básica"], c: 0 },
      { t: "O que o curtume devolve ao rio", l: ["Efluente é a água que sobra da indústria.", "Ela precisa de tratamento antes de ir ao arroio.", "Primeiro se tira o sólido, depois o que está dissolvido.", "No fim, bactérias comem a matéria orgânica."], p: "Quem come a matéria orgânica no tratamento biológico?", o: ["O cloro", "As bactérias", "A areia"], c: 1 }]],
    fv_rosa: ["Prédio Rosa", 0xe07fa8, "Comunicação", "Estúdio de rádio e TV", [
      { t: "O lide da notícia", l: ["A notícia responde: o quê, quem, quando.", "E também: onde, como e por quê.", "O mais importante vem no primeiro parágrafo.", "Dudu, plantão sem fonte é só fofoca!"], p: "O lide deve trazer…", o: ["o mais importante primeiro", "a opinião do repórter", "só a manchete repetida"], c: 0 },
      { t: "Checar antes de publicar", l: ["Desconfie do que chega sem data nem autor.", "Procure a fonte original da informação.", "Ouça os dois lados da história.", "Errou? Corrija com o mesmo destaque."], p: "Chegou um áudio sem autor nem data. E agora?", o: ["Publicar logo", "Procurar a fonte original", "Mandar para o grupo da família"], c: 1 }]],
    fv_lilas: ["Prédio Lilás", 0xa48bd0, "Direito", "Júri simulado", [
      { t: "Lei, decreto e Constituição", l: ["A Constituição fica no topo da pirâmide.", "Abaixo dela vêm as leis.", "O decreto explica como cumprir a lei.", "Decreto não pode contrariar a lei."], p: "O que fica no topo da pirâmide das normas?", o: ["O decreto", "A portaria", "A Constituição"], c: 2 },
      { t: "Direitos de quem compra", l: ["Compra pela internet tem sete dias para desistir.", "O prazo conta do recebimento do produto.", "Defeito em produto durável: noventa dias para reclamar.", "Guarde a nota fiscal, vivente!"], p: "Quantos dias para desistir da compra pela internet?", o: ["Sete", "Trinta", "Nenhum"], c: 0 }]],
    fv_vermelho: ["Prédio Vermelho", 0xb2302c, "Saúde", "Laboratório de anatomia", [
      { t: "O caminho do sangue", l: ["O coração tem quatro câmaras.", "O lado direito manda sangue ao pulmão.", "O lado esquerdo manda sangue ao corpo.", "Artéria sai do coração; veia volta."], p: "Que lado do coração manda sangue para o corpo?", o: ["O direito", "O esquerdo", "Os dois juntos"], c: 1 },
      { t: "Primeiros socorros", l: ["Primeiro veja se o lugar é seguro para você.", "Depois ligue: o SAMU atende no 192.", "Sem resposta e sem respirar: compressões no peito.", "De 100 a 120 por minuto, no centro do peito."], p: "Qual é o número do SAMU?", o: ["190", "192", "193"], c: 1 }]],
    fv_branco: ["Prédio Branco", 0xf0f0ec, "Computação", "Laboratório de informática", [
      { t: "Busca binária", l: ["Lista em ordem? Comece pelo meio.", "Se o número é maior, jogue fora a metade de baixo.", "Repita. Cada passo corta a lista pela metade.", "Mil itens se resolvem em uns dez passos."], p: "Para a busca binária funcionar, a lista precisa estar…", o: ["em ordem", "vazia", "embaralhada"], c: 0 },
      { t: "Como a máquina aprende", l: ["O modelo erra, mede o erro e se ajusta.", "Os dados de treino ensinam.", "Os dados de teste conferem se ele aprendeu mesmo.", "Decorar o treino tem nome: sobreajuste."], p: "Ir bem no treino e mal no teste é sinal de…", o: ["sobreajuste", "sorte", "bateria fraca"], c: 0 }]],
    fv_bicolor: ["Prédio Bicolor", 0x3a7ccc, "Gestão e Finanças", "Sala de mercado financeiro", [
      { t: "Juros compostos", l: ["Juro composto é juro sobre juro.", "Mil reais a 1% ao mês viram 1.010 no primeiro mês.", "Em doze meses dá 12,68%, não 12%.", "A favor é investimento; contra é cartão de crédito."], p: "1% ao mês, composto, dá em um ano…", o: ["exatos 12%", "12,68%", "10%"], c: 1 },
      { t: "O que faz uma cooperativa de crédito", l: ["Na cooperativa, o cliente também é dono.", "Cada associado tem um voto, tendo muito ou pouco.", "O resultado do ano se chama sobra.", "A assembleia decide o destino das sobras."], p: "Na assembleia, cada associado tem…", o: ["um voto", "votos conforme o saldo", "nenhum voto"], c: 0 }]],
    fv_arenito: ["Prédio Arenito", 0xc79a68, "Arquitetura", "Ateliê de maquetes", [
      { t: "Enxaimel de verdade", l: ["No enxaimel, a madeira segura a casa.", "As peças se encaixam sem prego.", "O vão entre elas é fechado com barro ou tijolo.", "Hamburgo Velho e Ivoti guardam essas casas."], p: "No enxaimel, quem sustenta a casa?", o: ["O tijolo", "A estrutura de madeira", "O reboco"], c: 1 },
      { t: "Sol e vento no projeto", l: ["Aqui no sul do mundo o sol passa pelo norte.", "Janela para o norte aquece no inverno.", "Beiral bem medido faz sombra no verão.", "Vento cruzado refresca sem ligar o ar."], p: "No Rio Grande do Sul, que fachada pega mais sol no inverno?", o: ["Sul", "Norte", "Nenhuma"], c: 1 }]],
    fv_cinza: ["Prédio Cinza", 0x8b8f93, "Pedagogia", "Brinquedoteca", [
      { t: "Aprender brincando", l: ["Brincar é coisa séria para a criança.", "No faz de conta ela treina a linguagem.", "No jogo ela aprende regra e espera a vez.", "O professor observa, propõe e dá tempo."], p: "No jogo com regras a criança aprende a…", o: ["esperar a vez", "decorar a tabuada", "ficar quieta"], c: 0 },
      { t: "Alemão da colônia", l: ["Hunsrückisch é a língua trazida pelos imigrantes.", "Os primeiros chegaram a São Leopoldo em 1824.", "Oma é avó; Opa é avô.", "Guten Morgen! Bom dia, pessoal!"], p: "Em que ano chegaram os primeiros imigrantes alemães a São Leopoldo?", o: ["1824", "1924", "1750"], c: 0 }]],
    fv_marrom: ["Prédio Marrom", 0x6e4a34, "Psicologia", "Sala de observação", [
      { t: "Memória que funciona", l: ["A memória de trabalho segura poucos itens.", "Dormir ajuda a fixar o que se estudou.", "Revisar em dias separados vale mais que virar a noite.", "Tentar lembrar ensina mais do que reler."], p: "O que fixa melhor a matéria?", o: ["Virar a noite", "Revisar em dias separados", "Só reler"], c: 1 },
      { t: "Correlação não é causa", l: ["Sorvete e afogamento crescem juntos no verão.", "O sorvete afoga alguém? Claro que não.", "O calor explica os dois.", "Para provar causa, é preciso comparar grupos."], p: "Sorvete e afogamentos sobem juntos porque…", o: ["o calor aumenta os dois", "sorvete afoga", "é sempre coincidência"], c: 0 }]],
    fv_conv: ["Convivência", 0x2f7f5a, "Gastronomia", "Cozinha-escola", [
      { t: "Segredo da cuca", l: ["Cuca vem do alemão Kuchen, que é bolo.", "A massa leva fermento biológico: precisa descansar.", "A farofa é farinha, açúcar e manteiga gelada.", "Sem pressa: massa boa dobra de tamanho."], p: "Por que a massa da cuca descansa?", o: ["Para o fermento agir", "Para esfriar o forno", "Para tirar o açúcar"], c: 0 },
      { t: "Cozinha segura", l: ["Cru e cozido nunca na mesma tábua.", "Entre 5 e 60 graus as bactérias fazem festa.", "Sobrou comida? Geladeira logo.", "E mão lavada, sempre, tchê."], p: "Em que faixa de temperatura as bactérias crescem depressa?", o: ["Abaixo de zero", "Entre 5 e 60 °C", "Acima de 100 °C"], c: 1 }]],
    oswaldo: ["Escola Oswaldo Cruz", 0xe9c23a, "Ensino Fundamental", "Laboratório de ciências", [
      { t: "Frações na cuca", l: ["Uma cuca inteira cortada em 8 pedaços iguais.", "Cada pedaço é um oitavo da cuca.", "Comeu 2 pedaços? Foram 2/8, que é o mesmo que 1/4.", "Dividir em cima e embaixo por 2 não muda o valor."], p: "Se você come 4 dos 8 pedaços, comeu…", o: ["um quarto da cuca", "metade da cuca", "a cuca inteira"], c: 1 },
      { t: "Quem foi Oswaldo Cruz", l: ["Médico e sanitarista brasileiro, viveu de 1872 a 1917.", "Combateu a febre amarela, a peste e a varíola no Rio.", "Mandou caçar o mosquito e os ratos, não o doente.", "Em 1904 a vacina obrigatória virou revolta na rua."], p: "Quem transmite a febre amarela na cidade?", o: ["O rato", "A água da chuva", "O mosquito"], c: 2 }]],
    un_a02: ["Biblioteca Unisinos", 0x17607a, "Acervo e pesquisa", "Sala de estudos", [
      { t: "Como citar sem copiar", l: ["Ideia dos outros tem dono: cite o autor.", "Copiou igual? Aspas, autor, ano e página.", "Disse com as tuas palavras? Autor e ano.", "No fim, a lista de referências em ordem."], p: "Copiou o trecho igualzinho. O que não pode faltar?", o: ["Aspas e a fonte", "Letra maior", "Um desenho"], c: 0 },
      { t: "Pergunta boa de pesquisa", l: ["Tema não é pergunta: tema é assunto.", "Pergunta boa cabe numa frase.", "E dá para responder com dados.", "Se a resposta é óbvia, pergunte outra coisa."], p: "Qual destas é uma pergunta de pesquisa?", o: ["Trânsito", "O trem reduz o tempo de viagem no Vale?", "Gosto de trem"], c: 1 }]],
    un_b09: ["Setor B", 0x5f8f4a, "Biologia", "Laboratório de microscopia", [
      { t: "Bichos do Rio dos Sinos", l: ["O Sinos nasce em Caraá e deságua no Delta do Jacuí.", "O banhado segura a cheia e limpa a água.", "Ali vivem capivara, jacaré-de-papo-amarelo e garça.", "Sem banhado, a enchente chega mais forte."], p: "O que o banhado faz numa cheia?", o: ["Segura parte da água", "Acelera o rio", "Nada"], c: 0 },
      { t: "Cadeia alimentar", l: ["A planta produz; quem come planta consome.", "Predador come consumidor.", "Fungo e bactéria devolvem tudo ao solo.", "Tirou um elo, a cadeia inteira sente."], p: "Quem devolve os nutrientes ao solo?", o: ["Os predadores", "Fungos e bactérias", "As plantas"], c: 1 }]],
    un_e03: ["Setor E · E03", 0xb58a4a, "Jogos Digitais", "Laboratório de jogos", [
      { t: "Quadros por segundo", l: ["O jogo desenha uma imagem de cada vez.", "Sessenta por segundo dá dezesseis milissegundos cada.", "Longe do jogador, desenhe menos detalhe.", "É assim que cabe uma cidade inteira na tela."], p: "A 60 quadros por segundo, cada quadro tem cerca de…", o: ["16 ms", "60 ms", "1 segundo"], c: 0 },
      { t: "Diversão se projeta", l: ["Todo jogo tem regra, objetivo e retorno.", "Fácil demais entedia; difícil demais irrita.", "O desafio cresce junto com quem joga.", "E teste com gente de verdade, sempre."], p: "O que acontece com um jogo fácil demais?", o: ["Entedia", "Vicia", "Trava"], c: 0 }]],
    un_e11: ["Setor E · E11", 0x3a5f8f, "Economia", "Sala de dados", [
      { t: "Inflação no carrinho", l: ["Inflação é a alta geral dos preços, não de um só.", "O IPCA acompanha uma cesta de consumo.", "Cada item pesa conforme o gasto das famílias.", "Tomate caro sozinho não é inflação."], p: "O IPCA mede…", o: ["o preço do tomate", "a variação de uma cesta de preços", "o salário mínimo"], c: 1 },
      { t: "Média engana, mediana ajuda", l: ["A média soma tudo e divide.", "Um valor gigante puxa a média para cima.", "A mediana é o do meio, com todos em fila.", "Salário se descreve melhor pela mediana."], p: "Entra um milionário no ônibus. O que muda mais?", o: ["A média", "A mediana", "As duas igual"], c: 0 }]],
    campus1: ["Feevale Câmpus I", 0x009139, "Escola de Aplicação", "Sala de Música e Teatro", [
      { t: "A história deste prédio", l: ["Em 1914 a comunidade juntou dinheiro para um colégio.", "Em 1915 abriu aqui o Colégio São Jacó, dos irmãos maristas.", "Em 1954 veio o fogo; o prédio foi reerguido.", "Em 1970 a Feevale deu aqui as suas primeiras aulas."], p: "Que colégio funcionava aqui antes da Feevale?", o: ["Colégio São Jacó", "Colégio Pio XII", "Oswaldo Cruz"], c: 0 },
      { t: "Compasso de bandinha", l: ["Compasso é o jeito de agrupar as batidas.", "A valsa conta três: UM, dois, três.", "A marchinha conta dois: UM, dois.", "O tempo forte é sempre o primeiro."], p: "Quantos tempos tem o compasso da valsa?", o: ["Dois", "Três", "Quatro"], c: 1 }]],
    faccentro: ["Faccentro", 0xf2a51f, "Curso técnico", "Laboratório de ciências", [
      { t: "Regra de três na vida real", l: ["Regra de três compara grandezas proporcionais.", "Se 3 pares levam 6 metros de cadarço…", "…5 pares levam 10 metros.", "Multiplica cruzado e divide pelo que sobrou."], p: "Se 2 cucas levam 6 ovos, 5 cucas levam…", o: ["10 ovos", "15 ovos", "30 ovos"], c: 1 },
      { t: "Currículo que abre porta", l: ["Uma página basta para começar.", "Primeiro o contato, depois o que você sabe fazer.", "Ponha resultado, não só tarefa.", "E confira o português duas vezes."], p: "O que valoriza um currículo?", o: ["Resultados do que você fez", "Dez páginas", "Foto de óculos escuros"], c: 0 }]]
  };
  const PROPRIAS = ["campus1", "faccentro", "oswaldo", "un_a02", "un_b09", "un_e03", "un_e11"];      // escolas fora do câmpus: não contam para o diploma da Feevale
  const chaves = Object.keys(CURSOS), feitas = () => (window.MTACidadeKit.world.save.vsAulas ??= {});
  const vivas = new Map();                 // endereço → salas de aula montadas
  function quadro(s) {
    const { g, w, h, t } = s.tela, a = s.aula, hx = "#" + s.curso[1].toString(16).padStart(6, "0"); g.fillStyle = "#f7f8f6"; g.fillRect(0, 0, w, h); g.fillStyle = hx; g.fillRect(0, 0, w, 88); g.fillRect(0, h - 10, w, 10);
    const esc = s.curso[1] === 0xf0f0ec || s.curso[1] === 0xe9c23a || s.curso[1] === 0xf2a51f; g.fillStyle = esc ? "#26303a" : "#fff"; g.textBaseline = "middle"; g.textAlign = "left"; fonte(g, 54, 800); g.fillText(a.t, 34, 46); g.textAlign = "right"; fonte(g, 30, 600); g.fillText(s.curso[2], w - 30, 48);
    g.textAlign = "left"; const cabe = (tx, tam, max) => { do fonte(g, tam, 600); while (g.measureText(tx).width > max && --tam > 18); };
    if (s.passo < a.l.length) a.l.slice(0, s.passo + 1).forEach((tx, i) => { const y = 142 + i * 74; g.fillStyle = hx; g.beginPath(); g.arc(52, y, 19, 0, 7); g.fill(); g.fillStyle = esc ? "#26303a" : "#fff"; g.textAlign = "center"; fonte(g, 28, 800); g.fillText(i + 1, 52, y + 2); g.textAlign = "left"; g.fillStyle = i === s.passo ? "#14181c" : "#6b747b"; cabe(tx, 42, w - 120); g.fillText(tx, 88, y + 2); });
    else { g.fillStyle = "#14181c"; cabe(a.p, 46, w - 70); g.fillText(a.p, 36, 146); a.o.forEach((o, i) => { const y = 216 + i * 70; g.fillStyle = "#e6ebee"; g.fillRect(36, y - 28, w - 72, 56); g.fillStyle = hx; g.fillRect(36, y - 28, 58, 56); g.fillStyle = esc ? "#26303a" : "#fff"; g.textAlign = "center"; fonte(g, 38, 800); g.fillText(i + 1, 65, y + 2); g.textAlign = "left"; g.fillStyle = "#14181c"; cabe(o, 38, w - 190); g.fillText(o, 114, y + 2); }); }
    t.needsUpdate = true;
  }
  /** Sala de aula no retângulo x0..x1, z0..z1. r = para onde olha o quadro (1: quadro na parede de x0; 3: na parede de x1). */
  function sala(c, m, chave, n, x0, x1, z0, z1, r, y = 0) {
    const curso = CURSOS[chave], s = r === 1 ? 1 : -1, xq = r === 1 ? x0 + .1 : x1 - .1, zm = (z0 + z1) / 2, L = z1 - z0, C = x1 - x0, { box, q, pos, site, ponto, rua } = c, H = c.pe ?? c.H, cor = curso[1];
    const qd = { q, chave, n, curso, aula: curso[4][n], passo: 0, t: 0, fala: -1, prof: null };
    const w = Math.min(4.2, L - 2.4); qd.tela = tela(c, xq + s * .05, y + 1.75, zm, r, w, w * .4375, 1024, () => { }); box(xq + s * .01, y + 1.75, zm, .05, w * .4375 + .14, w + .14, 0xb9bec2); box(xq + s * .1, y + .78, zm, .1, .04, w * .7, 0xb9bec2);
    // mesa do professor, bandeira da cor do prédio, projetor e relógio
    m.em(xq + s * 1.15, zm + L * .32, r, y).cx(0, .74, 0, 1.3, .05, .6, 0xd9c9ac, true); m.em(xq + s * 1.15, zm + L * .32, r, y).cx(0, .37, .1, 1.2, .7, .05, 0xc4b08c); m.em(xq + s * 1.15, zm + L * .32, r, y).cx(.2, .92, -.05, .4, .28, .03, PT);
    box(xq + s * 3, y + H - .42, zm, .34, .14, .4, 0xe6e8e8); box(xq + s * 3, y + H - .22, zm, .05, .28, .05, MET); m.quadro(xq + s * .03, zm - L * .4, r, .4, .4, 0xffffff, 0x222222, y + 2.5);
    box((x0 + x1) / 2, y + .55, z0 + .075, C - .2, .05, .03, cor); box((x0 + x1) / 2, y + .55, z1 - .075, C - .2, .05, .03, cor);
    const cols = Math.max(2, Math.min(5, Math.floor((C - 4.1) / 1.45))), filas = Math.max(2, Math.min(6, Math.floor((L - .5) / 1.35))), al = []; let livre = null;
    for (let i = 0; i < cols; i++) for (let j = 0; j < filas; j++) {
      const x = xq + s * (3.35 + i * 1.45), z = zm + (j - (filas - 1) / 2) * (L - 1) / filas; m.carteira(x, z, r === 1 ? 3 : 1, y, cor === 0xf0f0ec ? 0x3f7f9f : cor);
      if (i === 0 && j === Math.floor(filas / 2)) livre = [x, z]; else if (sorte(x * 3 + n, z + cor % 97) < .62) al.push([x, z, r === 1 ? 3 : 1, y]);
    }
    turma(c, al);
    for (let i = 0; i < Math.round(C / 3); i++) for (const e of [-.25, .25]) m.luz(x0 + (i + .5) * C / Math.round(C / 3), zm + e * L, y + H - .1, 1.2, .3);
    const p = pos(livre[0], livre[1], y); qd.lugar = { x: p.x, y: p.y, z: p.z, yaw: site.yaw + (r === 1 ? 3 : 1) * Math.PI / 2 }; const sai = pos(livre[0] - s * .95, livre[1] + .0, y); qd.sai = { x: sai.x, y: sai.y, z: sai.z };
    quadro(qd);
    const seeds = [[1, {}], [0, { female: true }], [2, {}], [7, { female: true }]], pr = seeds[(chaves.indexOf(chave) * 2 + n * 3 + 1) % 4];
    pessoa(c, 9800 * 7 + pr[0], xq + s * 1.5, zm - L * .12, r, pr[1], a => { qd.prof = a; }, y);
    ponto(livre[0], livre[1], `Sentar e assistir à aula · ${qd.aula.t}`, () => sentar(qd), y, 2.3);
    const l = vivas.get(q.k) ?? vivas.set(q.k, []).get(q.k); const i = l.findIndex(o => o.n === n); if (i >= 0) l.splice(i, 1); l.push(qd); est.salas++;
  }

  // ---------------------------------------------------------------- assistir
  let aluno = null, caixa = null;
  function mostrar(html) {
    if (!html) { caixa?.remove(); caixa = null; return; }
    if (!caixa) { caixa = document.createElement("div"); caixa.setAttribute("role", "status"); caixa.style.cssText = "position:fixed;z-index:45;left:50%;bottom:5%;transform:translateX(-50%);background:rgba(16,22,30,.93);color:#f7f3e8;border-radius:12px;padding:14px 22px;font:600 21px/1.3 'Barlow Condensed','Arial Narrow',Arial,sans-serif;min-width:min(520px,90vw);max-width:min(760px,94vw);box-shadow:0 10px 30px rgba(0,0,0,.5)"; caixa.addEventListener("click", e => { const b = e.target.closest("[data-i]"); if (b) responder(+b.dataset.i); }); document.body.append(caixa); }
    if (caixa.dataset.h !== html) { caixa.dataset.h = html; caixa.innerHTML = html; }
  }
  function sentar(s) {
    const d = dbg(); if (aluno || d.player.mode !== "foot") return;
    aluno = { s, t: 0, feito: null }; s.passo = 0; s.t = 0; s.fala = -1; quadro(s); d.look(s.lugar.yaw, .06);
  }
  function levantar() { const d = dbg(), s = aluno?.s; if (!s) return; aluno = null; mostrar(""); d.player.pos.set(s.sai.x, s.sai.y + .02, s.sai.z); d.player.vel.set(0, 0, 0); s.passo = 0; s.t = 0; s.fala = -1; quadro(s); }
  function responder(i) {
    if (!aluno || aluno.feito !== null || aluno.s.passo < aluno.s.aula.l.length || !(i >= 0 && i < 3)) return;
    const s = aluno.s, W = window.MTACidadeKit.world, certo = i === s.aula.c, f = feitas(), id = s.chave + s.n, nova = certo && !f[id]; aluno.feito = i; aluno.t = 0; est.aulas++;
    if (nova) { f[id] = 1; W.save.money += 120; W.saveProfile(); }
    const fv = chaves.filter(k => !PROPRIAS.includes(k)), total = fv.length * 2, n = fv.reduce((a, k) => a + (f[k + 0] ? 1 : 0) + (f[k + 1] ? 1 : 0), 0);
    const dipl = nova && n === total && !f.diploma; if (dipl) { f.diploma = 1; W.save.money += 5000; W.saveProfile(); }
    dbg().hud()?.say(s.prof?.pos ?? dbg().player.pos, certo ? "Isso aí, Dudu! Nota dez!" : "Quase! Presta atenção no quadro.", 3);
    mostrar(`<div style="font-size:26px;font-weight:800;color:${certo ? "#8fe0a0" : "#ff9d8a"}">${certo ? "Certo!" : "Não foi dessa vez"}</div><div>${certo ? "" : "Resposta: "}${s.aula.o[s.aula.c]}.${nova ? " Bolsa de estudos: <b>R$ 120</b>." : ""}</div>` + (PROPRIAS.includes(s.chave) ? "" : `<div style="opacity:.8;margin-top:4px">Histórico na Feevale: ${n} de ${total} aulas.${dipl ? " <b>Diploma na mão! R$ 5.000</b>" : ""}</div>`) + `<div style="opacity:.75;margin-top:6px"><kbd>E</kbd> levantar · <kbd>1</kbd> ${certo ? "assistir de novo" : "tentar de novo"}</div>`);
  }
  function tecla(e) {
    if (!aluno || e.repeat || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
    const n = /^(?:Digit|Numpad)([1-3])$/.exec(e.code), prova = aluno.s.passo >= aluno.s.aula.l.length, para = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (e.code === "KeyE" || /^Key[WASD]$/.test(e.code) && aluno.t > .6 || e.code === "Space") { para(); if (e.code === "Space" && !prova) { aluno.s.t = 99; return; } levantar(); }
    else if (n) { para(); if (aluno.feito !== null) { if (n[1] === "1") { const s = aluno.s; aluno.feito = null; aluno.t = 0; s.passo = aluno.s.aula.l.length; s.t = 0; quadro(s); } } else responder(n[1] - 1); }
    else if (/^(Key[JKQFBNT]|Digit)/.test(e.code)) para();
  }
  let tAnt = 0;
  function passoAula(s, dt, comigo) {
    s.t += dt; const a = s.aula, prova = s.passo >= a.l.length;
    if (!prova && s.fala !== s.passo) { s.fala = s.passo; const p = s.prof?.pos, eu = dbg().player.pos; if (p && Math.hypot(p.x - eu.x, p.z - eu.z) < 11) dbg().hud()?.say(p, a.l[s.passo], comigo ? 4.6 : 4); }
    if (!prova && s.t > (comigo ? 5 : 6.5)) { s.passo++; s.t = 0; quadro(s); }
    else if (prova && !comigo && s.t > 7) { s.passo = 0; s.t = 0; s.fala = -1; quadro(s); }
    const p = s.prof; if (!p?.g) return; p.tempo = (p.tempo ?? s.n * 3) + dt; const t = p.tempo, aponta = !prova && s.t < 2.6 || prova && s.t < 2, G = p.g;
    p.g.root.rotation.y = p.giro + (aponta ? .55 : Math.sin(t * .5) * .35); G.pose(dt, { mode: "idle", speed: 0 });
    if (!p.ossos || p.ossos.r !== G.actorVisual) p.ossos = window.VSDudu?.ossos?.(G); const br = window.VSDudu?.braco; if (!br || !p.ossos) return; const b = { g: G, giro: p.g.root.rotation.y };
    if (aponta) { br(b, "R", [.75, .1 + Math.sin(t * 2) * .06, -.35], [.7, .45, -.45]); br(b, "L", [.35, -.9, .2], [-.1, -.3, .9]); }
    else { br(b, "R", [.35, -.75, .35 + Math.sin(t * 2.3) * .12], [.1 + Math.sin(t * 3.1) * .3, .3 + Math.sin(t * 2.6) * .25, .9]); br(b, "L", [.35, -.8, .3], [-.1 + Math.cos(t * 2.2) * .25, .15 + Math.cos(t * 1.9) * .2, .9]); }
  }
  function quadroJogo() {
    const d = dbg(), agora = performance.now(), dt = Math.min(.1, (agora - tAnt) / 1000); tAnt = agora; const k = window.VSPortas?.dentro?.q?.k ?? window.MTAIlhaLugares?.dentro?.q?.k;
    if (aluno) {
      const s = aluno.s, p = d.player, l = s.lugar; if (d.state !== "play" || p.mode !== "foot" || Math.hypot(p.pos.x - l.x, p.pos.z - l.z) > 6) { aluno = null; mostrar(""); }
      else {
        aluno.t += dt; p.pos.set(l.x, l.y + .01, l.z); p.vel.set(0, 0, 0); p.yaw = l.yaw; const H = p.H; if (H?.root) { H.pose(dt, { mode: "sit", speed: 0 }); H.root.position.set(l.x, l.y - .33, l.z); H.root.rotation.y = l.yaw; H.root.updateMatrixWorld(true); }
        const n = s.aula.l.length; if (s.passo < n) mostrar(`<div style="display:flex;justify-content:space-between;gap:20px;opacity:.8"><span>${s.curso[0]} · ${s.curso[2]}</span><span>${s.passo + 1} de ${n}</span></div><div style="font-size:25px;font-weight:700">${s.aula.l[s.passo]}</div><div style="opacity:.7;margin-top:4px"><kbd>espaço</kbd> adianta · <kbd>E</kbd> levanta</div>`);
        else if (aluno.feito === null) mostrar(`<div style="font-size:25px;font-weight:800;margin-bottom:6px">${s.aula.p}</div>` + s.aula.o.map((o, i) => `<button data-i="${i}" style="display:flex;gap:12px;width:100%;background:rgba(255,255,255,.08);color:inherit;border:0;border-radius:8px;margin:4px 0;padding:7px 12px;font:inherit;text-align:left;cursor:pointer"><kbd>${i + 1}</kbd><span>${o}</span></button>`).join(""));
      }
    }
    if (k === undefined) return; for (const s of vivas.get(k) ?? []) passoAula(s, dt, aluno?.s === s);
  }

  // ================================================================ plantas
  /** Bloco de aulas: hall no meio, corredor atravessado, duas salas de aula, laboratório, biblioteca e cantina. */
  const bloco = (chave, W2, D2) => ({
    tam: [W2, D2], H: 3.5, luz: 1.9, dw: 1.6, OW: 2.6, OH: 2.6, chao: 0xb9b7ae, parede: 0xeceae2, piso: 1,
    monta(c) {
      const m = pronto(c), { W, D, H, box, room, label, ponto, planta, shape, world } = c, [nome, cor, area, lab] = CURSOS[chave], P = 0xeceae2, cz = [-1.4, 1.5], hx = 5;
      room(0, 0, W * 2, D * 2, 0, H);
      m.muro(-W, cz[1], -hx, cz[1], 0, H, P, [[W - hx - 1.7, W - hx - .6]]); m.muro(hx, cz[1], W, cz[1], 0, H, P, [[.6, 1.7]]); m.muro(-hx, cz[1], -hx, D, 0, H, P); m.muro(hx, cz[1], hx, D, 0, H, P);
      const a = -W / 3, b = W / 3; m.muro(-W, cz[0], W, cz[0], 0, H, P, [[W + a - 1.7, W + a - .6], [W - .6, W + .6], [W + b + .6, W + b + 1.7]]); m.muro(a, -D, a, cz[0], 0, H, P); m.muro(b, -D, b, cz[0], 0, H, P);
      sala(c, m, chave, 0, -W + .15, -hx, cz[1], D - .15, 1); sala(c, m, chave, 1, -W + .15, a, -D + .15, cz[0], 1);
      // corredor: rodapé na cor do prédio, armários e placas das salas
      for (const [x, z] of [[-W + .6, 0]]) planta(x, z); box(0, H - .24, 0, W * 2 - .4, .14, .1, cor); for (let x = -W + 2; x < W; x += 3) m.luz(x, 0, H - .1, 1.4, .3);
      for (let i = 0; i < 9; i++) { const x = hx + 2.4 + i * .5; if (x > W - .5) break; box(x, .95, cz[1] - .28, .48, 1.9, .4, i & 1 ? cor : escurece(cor, .82), true); box(x + .14, 1, cz[1] - .49, .03, .14, .02, PT); }
      label("SALA 101", -hx - 1.15, 2.42, cz[1] - .08, 1, .22, Math.PI); label("SALA 102", a - 1.15, 2.42, cz[0] + .08, 1, .22); label(lab.toUpperCase(), 0, 2.46, cz[0] + .08, 3.4, .36); label("BIBLIOTECA", b + 1.15, 2.42, cz[0] + .08, 1.3, .22); label("CANTINA", hx + 1.15, 2.42, cz[1] - .08, 1.1, .22, Math.PI);
      // hall
      box(-hx + .08, 1.75, D - 3.4, .04, 2.5, 3.6, cor); label(nome.toUpperCase(), -hx + .13, 2.2, D - 3.4, 3.2, .5, Math.PI / 2); label(area.toUpperCase(), -hx + .13, 1.6, D - 3.4, 2.8, .32, Math.PI / 2);
      box(hx - 1.4, .52, D - 3.6, .8, 1.04, 2.6, cor, true); box(hx - 1.4, 1.07, D - 3.6, .95, .06, 2.76, BR); box(hx - 1.5, 1.28, D - 3.1, .04, .34, .5, PT); pessoa(c, 9100 * 7, hx - .65, D - 3.6, 3, { female: true });
      m.sofa(-hx + 1.2, 2.5, 1, 1.9, 0x3a4a5a); planta(-hx + .6, D - .8); planta(hx - .6, 2.1); for (const x of [-2.4, 2.4]) for (const z of [3.2, 6.6]) if (z < D - 1) m.luz(x, z, H - .1, 1.2, 1.2);
      turma(c, [[-1.8, 3.4, .4], [-.9, 3.1, 2.7], [2.2, 5.2, 3.2], [2.6, .2, 1.1], [-W * .55, .3, 1], [W * .5, -.5, 3]], "idle");
      ponto(hx - 2.3, D - 3.6, "Secretaria · histórico escolar", () => { const f = feitas(), l = chaves.filter(k => !PROPRIAS.includes(k)), n = l.reduce((q, k) => q + (f[k + 0] ? 1 : 0) + (f[k + 1] ? 1 : 0), 0); world.notify(PROPRIAS.includes(chave) ? `Bem-vindo! ${nome}: as aulas são nas salas do corredor.` : `Histórico: ${n} de ${l.length * 2} aulas. ${n < l.length * 2 ? "Cada prédio do câmpus tem duas." : "Curso completo!"}`, 4); });
      laboratorio(c, m, chave, a, b, -D, cz[0]);
      // biblioteca
      for (let i = 0; i < 3; i++) m.estante(W - .35, -D + 1.6 + i * 2.1, 3, 1.9, 0, 2.2); m.estante((b + W) / 2, -D + .3, 0, Math.min(3, W - b - 2), 0, 2.2);
      for (const z of [-D + 2.6, -D + 5.4]) if (z < cz[0] - 1.4) { const x = b + 2.2; box(x, .74, z, 2.2, .05, 1, MAD, true); for (const u of [-.6, .6]) for (const e of [-1, 1]) m.cadeira(x + u, z + e * .75, e > 0 ? 2 : 0, 0, 0x5c7f96, MET); turma(c, [[x - .6, z + .75, 2], [x + .6, z - .75, 0]]); m.luz(x, z, H - .1, 1.2, .3); }
      ponto(W - 1.5, -D + 3.6, "Ler um livro", () => { world.player.health = 100; world.notify("Meia hora de leitura. Cabeça descansada, vida cheia.", 3); });
      // cantina
      box(W - 1.1, .52, (cz[1] + D) / 2, .8, 1.04, 3.4, 0x2f7f5a, true); box(W - 1.1, 1.07, (cz[1] + D) / 2, .95, .06, 3.5, BR); for (const h of [1.5, 2]) { box(W - .3, h, (cz[1] + D) / 2, .35, .05, 3.2, MAD); for (let i = 0; i < 11; i++) box(W - .32, h + .15, (cz[1] + D) / 2 - 1.4 + i * .28, .12, .24, .12, [0xc2304a, 0xf0c64a, 0x2f6fae, 0x3f8f5a][i % 4]); }
      box(W - 1.1, 1.24, (cz[1] + D) / 2 + .9, .6, .3, 1.2, null); for (let i = 0; i < 5; i++) shape("sphere", W - 1.1, 1.17, (cz[1] + D) / 2 + .45 + i * .22, .16, .1, .16, 0xc98a42); pessoa(c, 9200 * 7 + 5, W - .6, (cz[1] + D) / 2 - .6, 3, {});
      for (const [x, z] of [[hx + 2, D - 2], [hx + 4.6, D - 2], [hx + 2.4, cz[1] + 2.4]]) if (x < W - 2.4) { shape("cylinder", x, .73, z, .9, .04, .9, 0xf1efe8); shape("cylinder", x, .36, z, .08, .72, .08, MET); box(x, .36, z, .3, .72, .3, null, true); for (const e of [-1, 1]) m.cadeira(x + e * .8, z, e > 0 ? 3 : 1, 0, cor, MET); turma(c, [[x - .8, z, 1]]); m.luz(x, z, H - .1, 1, .3); }
      ponto(W - 2, (cz[1] + D) / 2, "Lanche da cantina · pastel e suco · R$ 14", () => { const s = world.save; if (s.money < 14) { world.notify("Saldo insuficiente.", 2); return; } s.money -= 14; world.player.health = Math.min(100, world.player.health + 35); world.saveProfile(); world.notify("Pastel quentinho e suco de laranja · R$ 14", 2.6); });
    }
  });
  function laboratorio(c, m, chave, x0, x1, z0, z1) {
    const { box, shape, H, ponto, world, label } = c, L = z1 - z0, C = x1 - x0, xm = (x0 + x1) / 2, cor = CURSOS[chave][1], tipo = { fv_branco: "pc", fv_bicolor: "pc", fv_azul: "quim", fv_verde: "quim", faccentro: "quim", oswaldo: "quim", un_a02: "pc", un_b09: "quim", un_e03: "pc", un_e11: "pc", fv_vermelho: "corpo", fv_amarelo: "moda", fv_rosa: "tv", campus1: "tv", fv_lilas: "juri", fv_arenito: "maq", fv_cinza: "brinq", fv_marrom: "obs", fv_conv: "coz" }[chave];
    for (const z of [z0 + L * .3, z0 + L * .72]) for (const x of [xm - C * .25, xm + C * .25]) m.luz(x, z, H - .1, 1.4, .3);
    const n = Math.max(2, Math.floor(C / 2.1)), px = i => x0 + (i + .5) * C / n; let msg = "";
    if (tipo === "pc") { const al = []; for (let i = 0; i < n; i++) for (const z of [z0 + 1.6, z0 + 4.2, z0 + 6.8]) if (z < z1 - 1.8) { m.mesaEscritorio(px(i), z, 0, 0, 0xe7e2d6, 1); if ((i + z | 0) % 2) al.push([px(i), z + .72, 2]); } turma(c, al); msg = chave === "fv_bicolor" ? "Carteira simulada subiu 1,2%. Aula prática concluída." : "Programa compilou de primeira. Milagre!"; }
    else if (tipo === "quim") { const v = [0x2f86c8, 0xd2553c, 0x57a862, 0xe0b52c, 0x8a5fae]; for (const z of [z0 + 2.4, z0 + 5.4]) if (z < z1 - 1.6) { box(xm, .45, z, C - 3, .9, 1.1, 0xe9ecec, true); box(xm, .92, z, C - 2.9, .05, 1.2, 0x2a2f33); for (let i = 0; i < 9; i++) { const x = xm - (C - 4) / 2 + i * (C - 4) / 8, k = i % 3; shape(k === 1 ? "cone" : "cylinder", x, 1.06, z + (i & 1 ? .2 : -.2), .17, .24, .17, v[(i + (z | 0)) % 5]); if (k === 0) { shape("cylinder", x + .22, 1.1, z, .05, .32, .05, 0xdfeaf0); } } } m.estante(x0 + .35, z0 + L / 2, 1, 2.2, 0, 2, 0xcfd6d8); turma(c, [[xm - 1.3, z0 + 3.6, 2], [xm + 1.2, z0 + 1.3, 0]], "idle"); msg = "Reação no ponto certo e nada explodiu."; }
    else if (tipo === "corpo") { for (const x of [xm - 1.8, xm + 1.8]) { box(x, .42, z0 + 3.6, .9, .84, 2, 0xcfd6d8, true); box(x, .88, z0 + 3.6, .8, .1, 1.9, 0xf4f7f7); shape("sphere", x, 1.05, z0 + 2.95, .24, .26, .28, 0xe5bd9c); shape("sphere", x, 1.02, z0 + 3.5, .46, .26, .66, 0xe5bd9c); box(x, 1, z0 + 4.2, .36, .16, .8, 0x9fc9d6); } const ex = x0 + .7, ez = z0 + 1; for (let i = 0; i < 9; i++) shape("sphere", ex, 1 + i * .07, ez, .07, .06, .07, 0xf1ead8); shape("sphere", ex, 1.78, ez, .2, .25, .22, 0xf1ead8); for (let i = 0; i < 5; i++) for (const g of [-1, 1]) { box(ex + g * .08, 1.3 + i * .07, ez, .15, .025, .13, 0xf1ead8); box(ex + g * .15, 1.3 + i * .07, ez + .07, .03, .03, .14, 0xf1ead8); } for (const s of [-1, 1]) { shape("cylinder", ex + s * .09, .5, ez, .045, .9, .045, 0xf1ead8); shape("cylinder", ex + s * .24, 1.2, ez, .035, .6, .035, 0xf1ead8); } m.quadro(xm, z0 + .1, 0, 1.6, 1.1, 0xf3e4d6, 0xb2302c, 1.7); turma(c, [[xm, z0 + 2.4, 0], [xm + .2, z0 + 5, 2]], "idle"); msg = "Pulso, pressão e curativo: tudo certo."; }
    else if (tipo === "moda") { for (let i = 0; i < n; i++) { const x = px(i), z = z0 + 1.1, t = [0xb5483a, 0x35506e, 0xd9a441, 0x4f8a8b, 0x2a2d33][i % 5]; shape("cylinder", x, .5, z, .05, 1, .05, MET); shape("cone", x, .95, z, .56, .7, .46, t); shape("cylinder", x, 1.32, z, .3, .5, .22, t); shape("sphere", x, 1.6, z, .1, .1, .1, 0xe9ddcb); } for (const x of [xm - 1.6, xm + 1.6]) { box(x, .74, z0 + 4, 1.9, .06, 1, 0xd9c9ac, true); box(x - .4, .9, z0 + 4, .5, .26, .2, 0xf1f1ee); box(x - .22, 1.06, z0 + 4, .12, .2, .2, 0xf1f1ee); for (let i = 0; i < 3; i++) { box(x + .2 + i * .22, .84, z0 + 4.1, .1, .1, .27, [0x7b3617, 0x1f2328, 0xb5483a][i]); box(x + .2 + i * .22, .9, z0 + 4.2, .09, .1, .1, [0x7b3617, 0x1f2328, 0xb5483a][i]); } } turma(c, [[xm - 1.6, z0 + 5, 2], [xm + 1.6, z0 + 5.1, 2]], "idle"); msg = "Modelo de sapato aprovado para a coleção."; }
    else if (tipo === "tv") { box(xm, 1.7, z0 + .2, C - 1, 2.6, .06, 0x24406b); label("TV FEEVALE", xm, 2.4, z0 + .26, 2.6, .5); box(xm, .5, z0 + 1.7, 2.8, 1, .7, cor, true); box(xm, 1.03, z0 + 1.7, 3, .06, .84, BR); for (const s of [-1, 1]) { box(xm + s * 1.9, 1.35, z0 + 4.6, .34, .3, .5, PT, true); shape("cylinder", xm + s * 1.9, 1.35, z0 + 4.28, .16, .16, .16, 0x4b5660, 0, Math.PI / 2); for (let k = 0; k < 3; k++) box(xm + s * 1.9 + Math.cos(k * 2.1) * .2, .6, z0 + 4.6 + Math.sin(k * 2.1) * .2, .04, 1.2, .04, MET); box(xm + s * 2.4, 2.8, z0 + 2.6, .4, .3, .1, LUZ); } turma(c, [[xm - .6, z0 + 1.05, 0]]); turma(c, [[xm + 1.9, z0 + 5.2, 2]], "idle"); msg = "No ar em três, dois, um… Dudu News ao vivo da faculdade!"; }
    else if (tipo === "juri") { box(xm, .25, z0 + 1.4, C - 2, .5, 2, 0x6b4527, true); box(xm, 1.0, z0 + 2.1, 3.4, 1, .5, 0x7a4e2c, true); label("JÚRI SIMULADO", xm, 2.5, z0 + .16, 3, .4); for (const s of [-1, 1]) { box(xm + s * 2, .74, z0 + 4.6, 1.6, .06, .7, MAD, true); m.cadeira(xm + s * 2, z0 + 5.4, 2, 0, 0x3a2a20); } turma(c, [[xm, z0 + 1.5, 0, .5], [xm - 2, z0 + 5.4, 2], [xm + 2, z0 + 5.4, 2]]); msg = "Absolvido por falta de provas. O júri aplaude."; }
    else if (tipo === "maq") { for (const x of [xm - 1.7, xm + 1.7]) { box(x, .74, z0 + 3.4, 2.4, .06, 1.6, 0xe7e2d6, true); box(x, .37, z0 + 3.4, 2, .72, .1, MET); for (let i = 0; i < 8; i++) { const h = .12 + sorte(i, x) * .5; box(x - .9 + (i % 4) * .55, .78 + h / 2, z0 + 3 + (i >> 2) * .7, .3, h, .32, [0xf3efe2, 0xd9c7a4, 0xc79a68][i % 3]); } } for (let i = 0; i < n; i++) m.quadro(px(i), z0 + .1, 0, 1, .7, 0xf5f3ea, 0x7c9fc4, 1.75); turma(c, [[xm - 1.7, z0 + 4.7, 2], [xm + 1.4, z0 + 4.7, 2], [xm, z0 + 1.9, 0]], "idle"); msg = "Maquete colada, reta e sem cola no dedo."; }
    else if (tipo === "brinq") { box(xm, .02, z0 + L / 2, C - 1.6, .03, L - 2, 0x8fc7a0); for (let i = 0; i < 26; i++) { const x = x0 + 1 + sorte(i, 1) * (C - 2), z = z0 + 1 + sorte(i, 2) * (L - 3), q = [0xd9423a, 0x2f86c8, 0xf0c12c, 0x57a862][i % 4]; i % 3 ? box(x, .14, z, .22, .22, .22, q) : shape("sphere", x, .16, z, .28, .28, .28, q); } m.estante(x0 + .35, z0 + 3, 1, 2.4, 0, 1.2, 0xe7c27a); box(xm, .3, z0 + 2.6, 1.3, .05, .9, 0xf0c12c, true); turma(c, [[xm + 1.4, z0 + 3.4, 3]], "idle"); msg = "Torre de blocos batendo recorde da turma."; }
    else if (tipo === "obs") { m.sofa(xm - 1.6, z0 + 2, 0, 1.9, 0x6f7f6a); m.sofa(xm + 1.6, z0 + 2, 0, 1, 0x8a6f5a); m.tapete(xm, z0 + 2.8, 3.6, 2.2, 0xc9b99c, 0x7d6346); m.quadro(xm, z0 + .1, 0, 1.4, .9, 0xe6dfcc, 0x4f6f8a, 1.8); box(xm, .3, z0 + 3, .7, .4, .7, MAD, true); turma(c, [[xm - 1.6, z0 + 2.05, 0], [xm + 1.6, z0 + 2.05, 0]]); msg = "Conversa boa. Saiu mais leve."; }
    else { for (const x of [xm - 1.5, xm + 1.5]) { m.cozinha(x, z0 + .5, 0, 2.6, 0, 0xb9c0c4); box(x, .46, z0 + 3.4, 2.2, .92, 1, 0xcfd4d6, true); box(x, .95, z0 + 3.4, 2.3, .05, 1.1, 0xe6eaeb); for (let i = 0; i < 4; i++) { shape("cylinder", x - .75 + i * .5, 1.02, z0 + 3.4, .34, .1, .34, [0xd59a4f, 0xb5643a, 0xe5c07a, 0x8a4a1c][i]); } } turma(c, [[xm - 1.5, z0 + 2.4, 0], [xm + 1.3, z0 + 4.4, 2]], "idle"); msg = "Cuca de uva saindo do forno. Aprovada!"; }
    ponto(xm, z1 - 1.3, `Aula prática · ${CURSOS[chave][3]}`, () => { const f = feitas(), id = "lab" + chave, dia = new Date().toDateString(), W = world; if (f[id] !== dia) { f[id] = dia; W.save.money += 60; W.saveProfile(); W.notify(`${msg} · bolsa de R$ 60`, 3.4); } else W.notify(msg, 3); });
  }

  // ---------------------------------------------------------------- escada e apartamento
  const PA = 2.75, HX = 1.35, HZ = -.6;       // piso a piso, meia largura e fundo da escada
  /** Escada em dois lances dentro da caixa x ±1,35: sobe pela esquerda, vira no patamar e chega pela direita. */
  function escada(c, m, D) {
    const { box, slab, ramp } = c, z1 = D - 1.15, z0 = .4, cor = 0xb9a58c; ramp(-.7, z1, z0, 1.22, 0, PA / 2, cor); ramp(.7, z0, z1, 1.22, PA / 2, PA, cor); slab(0, (HZ + z0) / 2, HX * 2, z0 - HZ, PA / 2, cor, .16);
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8, h = PA / 16; box(-.7, a * PA / 2 + h * .1, z1 + (z0 - z1) * a, 1.22, h, (z1 - z0) / 8, i & 1 ? cor : escurece(cor, .93)); box(.7, PA / 2 + a * PA / 2 + h * .1, z0 + (z1 - z0) * a, 1.22, h, (z1 - z0) / 8, i & 1 ? cor : escurece(cor, .93)); }
    for (let i = 0; i < 9; i++) { const a = i / 8; box(0, a * PA / 2 + .5, z1 + (z0 - z1) * a, .05, 1, .05, PT); box(0, PA / 2 + a * PA / 2 + .5, z0 + (z1 - z0) * a, .05, 1, .05, PT); } box(0, 1, (z0 + z1) / 2, .06, 2, z1 - z0, null, true); box(0, PA + .3, (z0 + z1) / 2, .06, 1.4, z1 - z0, null, true); box(-.7, PA + .5, z1, 1.3, 1, .06, PT, true); box(.7, .5, z0 + .9, 1.2, 1, .1, cor, true);
  }
  const naEscada = (x, z) => Math.abs(x) < HX && z > HZ && z < 3;
  /** Apartamento de três quartos em volta da escada (uns 88 m²), no nível y. */
  function apartamento(c, m, y, W, D, sd) {
    const { box, shape, ponto, world } = c, h = 2.55, P = [0xe9ebec, 0xefe9dc, 0xe4e9e2][sd % 3], MU = [0x4a342a, 0x5b6470, 0x7a3b34, 0x4f5f4a][sd % 4], CO = [0xd8c39a, 0xbfc7c9, 0xd9b8a0][sd % 3], B2 = -1.7;
    m.muro(HX, HZ, HX, D, y, h, P, [[D - HZ - 1.0, D - HZ - .2]]); m.muro(-HX, HZ, -HX, D, y, h, P); m.muro(-HX, HZ, HX, HZ, y, h, P);
    m.muro(HX, 0, W, 0, y, h, P, [[.12, 1.2, 2.3], [2.0, 2.8]]); m.muro(4.5, 0, 4.5, D, y, h, P, [[.5, 3.3, 2.32]]); m.muro(2.95, -D, 2.95, 0, y, h, P);
    m.muro(-W, B2, 2.95, B2, y, h, P, [[2.05, 2.85], [5.0, 5.8], [W + .6, W + 1.35]]); m.muro(-W, HZ, -HX, HZ, y, h, P, [[2.05, 2.85], [5.2, 6]]); m.muro(-4.6, HZ, -4.6, D, y, h, P); m.muro(-4.6, -D, -4.6, B2, y, h, P); m.muro(-.6, -D, -.6, B2, y, h, P);
    m.folha(HX + .42, D - 1.06, 2, y); m.folha(3.0 + .3, -.42, 1, y);
    // jantar
    m.tapete(2.95, 1.75, 2.6, 2.5, 0x39404a, 0xd9cfae, y); m.jantar(2.95, 1.75, y); m.pendente(2.95, 1.75, y + 1.95, y + h); m.janela(2.95, D - .2, 2, 1.7, y, CO); m.quadro(1.35 + .1, .9, 1, .5, .7, 0xe9e2d2, 0xb5483a, y + 1.55); box(4.28, y + 2.2, 3.42, .3, .28, .5, BR);
    // estar
    m.tapete(6.1, 1.8, 2.3, 2.6, 0x8a5a34, 0x5f3a20, y); m.sofa(6.1, .52, 0, 2.5, MU, y, 0xe7d6ae); m.sofa(7.1, 2.35, 3, 1.5, MU, y); box(5.95, y + .22, 1.85, .8, .4, .45, 0xd8cdb8, true); m.janela(6.1, D - .2, 2, 1.7, y, CO); m.quadro(6.1, .08, 0, 1.2, .55, 0xc2304a, 0x3f8f9c, y + 1.75); m.tv(4.6, 3.45, 1, .55, y + 1.6); box(6.1, y + h - .06, 1.85, 2.3, .06, 2.8, BR); m.luz(6.1, 1.85, y + h - .08, .7, .7); for (const s of [-1, 1]) box(6.1 + s * 1.2, y + h - .1, 1.85, .05, .04, 2.7, LUZ);
    // cozinha
    m.ladrilho(5.3, -D / 2, 4.6, D - .1, 0xe9ebe8, y); m.cozinha(5.35, -D + .42, 0, 3.0, y); { const q = m.em(W - .42, -1.75, 3, y); q.cx(0, .44, 0, 1.9, .86, .56, 0x7b4d2a, true); q.cx(0, .9, 0, 1.94, .05, .62, PT); q.cx(-.4, 1.1, 0, .46, .3, .36, 0xe9ebec); q.cx(.3, 1.02, 0, .2, .22, .2, 0xc2304a); q.cx(0, 1.9, -.12, 1.7, .6, .32, 0x8d5a32); } m.geladeira(3.4, -D + .5, 0, y); m.janela(5.35, -D + .19, 0, 1.2, y, 0); m.tapete(5.3, -2.3, 1.8, .6, 0x26221e, 0xd9b36a, y + .02); m.luz(5.3, -1.8, y + h - .08, .4, .4);
    // corredor com a parede de pedra e o nicho
    for (let i = 0; i < 12; i++) for (let k = 0; k < 5; k++) box(-1.1 + k * .5 + (i & 1) * .25, y + .12 + i * .2, HZ - .075, .47, .17, .03 + sorte(i, k) * .02, [0xc79a6b, 0xb58a5e, 0xd6b083, 0xa67c52][sorte(k, i) * 4 | 0]); for (const u of [1.3, 1.65]) box(.4, y + u, HZ - .17, 1.2, .03, .18, 0xd6e4e8); for (let i = 0; i < 4; i++) shape("sphere", 0 + i * .27, y + 1.42, HZ - .17, .1, .16, .1, [0xd9b36a, 0xc2304a, 0xe9e4d6, 0x5c8a44][i]);
    m.quadro(-3.4, B2 + .08, 0, .5, .6, 0xe6dfcc, 0x6f5439, y + 1.6); for (const x of [-6, -2.6, 1.9]) m.luz(x, -1.15, y + h - .08, .36, .36); m.janela(-W + .19, -1.15, 1, .7, y, 0);
    // banheiro
    m.ladrilho(1.15, (-D + B2) / 2, 3.4, D + B2 - .1, 0x9a7d5c, y); m.banheiro(1.15, -D + .36, 0, y); m.luz(1.15, -2.7, y + h - .08, .4, .4);
    // área de serviço
    m.ladrilho(-2.6, (-D + B2) / 2, 3.8, D + B2 - .1, 0xd8d0c0, y); for (let i = 0; i < 10; i++) for (let k = 0; k < 8; k++) box(-4.3 + k * .5 + (i & 1) * .25, y + .15 + i * .22, -D + .17, .47, .19, .03, [0xc7a98a, 0xb8977a, 0xd3b99c][sorte(k + 9, i) * 3 | 0]); { const q = m.em(-3.9, -D + .52, 0, y); q.cx(0, .43, 0, .6, .86, .6, 0xf1f3f3, true); q.fo("cylinder", 0, .45, .3, .36, .06, .36, 0x2b3238); q.cx(.75, .45, 0, .62, .88, .5, 0xf1f1ee, true); q.cx(.75, .9, 0, .5, .03, .36, 0xcfd4d6); } box(-1.5, y + .74, -D + .62, 1.2, .05, .7, 0xc2a58a, true); for (const s of [-1, 1]) m.cadeira(-1.5 + s * .3, -D + 1.3, 2, y, 0xe4dfd0); m.luz(-2.6, -2.7, y + h - .08, .5, .3);
    // quarto do casal
    m.roupeiro(-W + .45, 2.0, 1, 2.9, y); m.cama(-5.55, 2.35, 2, 1.45, y); m.comoda(-4.95, .3, 3, y); m.tv(-4.7, .3, 3, .9, y + 1.5); m.janela(-6, D - .2, 2, 1.7, y, 0xb9a284); m.luz(-6.1, 1.6, y + h - .08, .5, .5);
    // segundo quarto
    m.roupeiro(-1.75, 1.2, 3, 2.2, y, 0x6a4a35); m.cama(-3.55, 2.3, 2, 1.35, y, 0x9cc4e0, 0x6a4a35, 0xb12a34); m.janela(-3.1, D - .2, 2, 1.5, y, 0xf1ead8); box(-3.1, y + 2.3, D - .33, 2.1, .16, .04, 0xb12a34); m.luz(-3.1, 1.6, y + h - .08, .5, .5);
    // quarto de solteiro
    m.cama(-6.55, -D + .72, 1, .95, y, 0x6b5a48, 0xe9e4d6, 0xd9cfae); m.estante(-4.95, -D + .5, 3, .8, y, 1.9, 0xdba942); m.janela(-6, -D + .19, 0, 1.1, y, 0xe9e4d6); m.luz(-6.1, -2.7, y + h - .08, .4, .4); { const vx = -5.7, vz = -2.6; box(vx, y + h - .2, vz, .1, .2, .1, BR); for (let i = 0; i < 4; i++) box(vx + (i & 1 ? 0 : i ? .3 : -.3), y + h - .28, vz + (i & 1 ? i - 2 : 0) * .3, i & 1 ? .13 : .5, .02, i & 1 ? .5 : .13, BR); }
    ponto(-5.4, 1.0, "Descansar no quarto", () => { world.player.health = 100; world.notify("Cochilo dos bons. Vida cheia.", 2.6); }, y); ponto(5.4, -2.5, "Passar um café", () => { world.player.health = Math.min(100, world.player.health + 25); world.notify("Café passado na hora. Mais 25 de vida.", 2.6); }, y); ponto(6.0, 1.7, "Ver o Dudu News na TV", () => world.notify("Plantão do Dudu News: hoje o Dudu está em casa.", 3), y);
  }
  /** Prédio com escada: apartamento no primeiro andar; embaixo, outro apartamento ou a portaria. */
  const residencial = (sd, embaixo, op = {}) => ({
    tam: [15.3, 7.5], H: PA + 2.63, luz: 1.1, dw: .72, OW: .72, OH: 2.12, giro: true, piso2: PA, piso: 2, chao: TACO, parede: 0xeceae2, semSaida: true, ...op,
    monta(c) {
      const m = pronto(c), { W, D, box, slab, room, ponto, planta, label, world, q, subir } = c; const sobe = (x, z) => naEscada(x, z);
      room(0, 0, W * 2, D * 2, 0, PA - .2, sobe); room(0, 0, W * 2, D * 2, PA, 2.6, sobe);
      // laje do primeiro andar, com o vão da escada
      for (const s of [-1, 1]) slab(s * (HX + W) / 2, 0, W - HX, D * 2, PA, TACO, .2); slab(0, (-D + HZ) / 2, HX * 2, HZ + D, PA, TACO, .2); slab(0, D - .575, HX * 2, 1.15, PA, 0xb9a58c, .2);
      m.ladrilho(0, (HZ + D) / 2, HX * 2 - .1, D - HZ - .1, 0xb7a78f, 0); escada(c, m, D); m.luz(0, D - .6, PA - .22, .5, .3); m.luz(0, 1.4, PA + 2.52, .6, .6); m.extintor(-HX + .2, D - .3); label("1º ANDAR", -HX + .08, 1.7, D - .7, .7, .16, Math.PI / 2);
      if (embaixo) apartamento(c, m, 0, W, D, sd); else {
        const P = 0xeceae2; m.muro(HX, HZ, HX, D, 0, PA - .2, P, [[D - HZ - 1.05, D - HZ - .1, 2.2]]); m.muro(-HX, HZ, -HX, D, 0, PA - .2, P, [[D - HZ - 1.05, D - HZ - .1, 2.2]]); m.muro(-HX, HZ, HX, HZ, 0, PA - .2, P); m.muro(-W, HZ, -HX, HZ, 0, PA - .2, P); m.muro(HX, HZ, W, HZ, 0, PA - .2, P);
        m.tapete(4.6, 1.5, 3.4, 2.4, 0xcfc8bb, 0x8a7a64); m.sofa(4.4, .1, 0, 2.2, 0x6a5648); m.sofa(W - .6, 1.6, 3, 1.4, 0x6a5648); box(4.5, .22, 1.5, .8, .4, .6, MAD, true); planta(W - .6, D - .7); planta(1.9, .0); m.quadro(4.4, HZ + .08, 0, 1.4, .8, 0xe0a94a, 0x3f8f9c, 1.75); for (const x of [3, 6]) m.luz(x, 1.6, PA - .22, 1, .3); box(5.2, .52, D - .7, 2, 1.04, .6, MAD, true); label("PORTARIA", 5.2, 1.95, D - .17, 1.6, .28, Math.PI); pessoa(c, 9300 * 7 + 4, 5.2, D - 1.25, 2, {});
        for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) { box(-W + .2, .75 + k * .3, .3 + i * .36, .1, .27, .33, 0xb9bec2); box(-W + .26, .82 + k * .3, .3 + i * .36, .01, .03, .2, PT); } for (let i = 0; i < 3; i++) { const x = -5.4 + i * 1.2; for (const s of [-.45, .45]) for (let g = 0; g < 10; g++) { const A = g * Math.PI / 5; box(x, .34 + Math.sin(A) * .3, 1.4 + s + Math.cos(A) * .3, .035, .035, .2, PT, false, Math.PI / 2 - A); } box(x, .6, 1.4, .05, .05, .8, [0xc2304a, 0x2f86c8, 0x57a862][i]); box(x, .9, 1.8, .4, .04, .04, MET); box(x, .82, 1.05, .12, .05, .24, PT); } m.luz(-4.5, 1.5, PA - .22, 1.4, .3);
      }
      apartamento(c, m, PA, W, D, sd + 1);
      if (q.alt >= 15 && !embaixo) { box(-2.4, 1.1, HZ + .09, 1, 2.2, .08, 0xaab2b8); box(-2.4, 1.1, HZ + .14, .03, 2.1, .03, PT); label("ELEVADOR", -2.4, 2.32, HZ + .1, 1, .2); ponto(-2.4, .3, "Elevador · subir ao terraço", subir); }
    }
  });
  let W0 = 0; void W0;
  const portarias = [0, 1, 2, 3, 4, 5].map(i => residencial(i, false, { giro: false, dw: 1.0, OW: 1.3, OH: 2.3 }));
  const portaria = q => portarias[q.k % 6];

  // ---------------------------------------------------------------- casas geminadas
  const TOM = [[0xf0e2c0, 0x7a3b2a], [0xdfe8e2, 0x35604f], [0xf0d5c4, 0x2f4f6f]];
  const geminada = i => ({
    tam: [4.96, 11.7], H: 2.9, dw: .55, OW: .55, OH: 2.12, giro: true, piso: 0, chao: 0x8a5a34, parede: TOM[i][0], semSaida: true,
    monta(c) {
      const m = pronto(c), { W, D, H, box, room, ponto, planta, world, shape } = c, P = TOM[i][0], K = TOM[i][1], h = H - .16; room(0, 0, W * 2, D * 2, 0, H);
      m.muro(-W, 2.2, W, 2.2, 0, h, P, [[W + .75, W + 1.6]]); m.muro(.55, -2.6, .55, 2.2, 0, h, P, [[.9, 1.7], [3.4, 4.2]]); m.muro(-W, -.2, .55, -.2, 0, h, P); m.muro(-W, -2.6, W, -2.6, 0, h, P, [[W + .75, W + 1.6]]); m.muro(-.4, -D, -.4, -2.6, 0, h, P, [[1.9, 2.65]]);
      // forro de tábua com roda-forro
      box(0, H - .17, 0, W * 2, .03, D * 2, 0xe6dcc4); for (let x = -W + .2; x < W; x += .2) box(x, H - .19, 0, .012, .01, D * 2, 0xb9aa88);
      // sala
      m.sofa(-W + .55, 4, 1, 1.9, K, 0, 0xe9dfc6); m.tapete(-.3, 4, 1.8, 2.2, 0xa8463a, 0xe7c27a); box(-.2, .22, 4, .5, .4, .9, 0x5a3a22, true); m.comoda(W - .32, 3.3, 3, 0, 0x5a3a22); m.tv(W - .4, 3.3, 3, .7, 1.12); m.quadro(-W + .1, 4, 1, .6, .45, 0xd9e6ea, 0x4f8a8b, 1.75); m.quadro(-1.2, 2.28, 0, .45, .6, 0xe9dcc0, 0x6b4a33, 1.65); m.luz(0, 4, H - .2, .4, .4); planta(W - .4, D - .6); m.janela(-1.4, D - .2, 2, .9, 0, 0xf1ead8);
      // quartos
      m.cama(-1.45, 1.05, 1, 1.35, 0, 0xf1ead8, 0x5a3a22, K); m.roupeiro(-.6, 1.86, 2, 1.3, 0, 0x6b4527, 1.9); m.luz(-1, 1, H - .2, .35, .35);
      m.cama(-1.45, -.95, 1, .9, 0, K, 0x5a3a22, 0xe7c27a); m.cama(-1.45, -2.05, 1, .8, 0, 0xc9d8dc, 0x5a3a22, K); m.luz(-1, -1.4, H - .2, .35, .35); m.quadro(1.1, 2.12, 2, .4, .5, 0xd9c7a4, K, 1.6); m.luz(1.4, -.2, H - .2, .3, .3);
      // cozinha com fogão a lenha e banheiro
      m.ladrilho(1.0, -4.2, 2.7, 3, i === 1 ? 0xb8c9b4 : 0xd9c4ae); m.cozinha(1.1, -D + .45, 0, 2.2, 0, K); m.geladeira(W - .42, -3.1, 3); box(W - .5, .4, -4.1, .62, .7, .8, 0xe9ebec, true); box(W - .5, .78, -4.1, .66, .06, .84, PT); shape("cylinder", W - .4, 1.8, -4.3, .13, 2, .13, PT); box(.35, .74, -3.6, .8, .05, .8, MAD, true); m.cadeira(.35, -4.3, 0, 0, K); m.cadeira(.35, -2.98, 2, 0, K); m.luz(1, -4.2, H - .2, .4, .4);
      m.ladrilho(-1.45, -4.2, 2, 3, 0xdfe6e6); { const q = m.em(-1.5, -D + .4, 0); q.fo("cylinder", -.4, .22, .12, .3, .42, .4, 0xffffff); q.fo("cylinder", -.4, .44, .15, .4, .05, .5, 0xffffff); q.cx(-.4, .62, -.12, .4, .42, .18, 0xffffff, true); q.cx(.45, .8, 0, .5, .14, .36, 0xffffff); q.cx(.45, .4, 0, .12, .7, .12, 0xffffff); q.cx(.45, 1.5, -.18, .5, .6, .03, 0xc9dbe2); } box(-1.95, 1, -3.1, .9, 2, .04, null); m.luz(-1.5, -4.2, H - .2, .3, .3);
      ponto(-1, 3.9, "Tomar um chimarrão na sala", () => { world.player.health = Math.min(100, world.player.health + 30); world.notify("Chimarrão bem cevado, com cheiro de mar. Mais 30 de vida.", 3); }); ponto(-.3, 1, "Descansar", () => { world.player.health = 100; world.notify("Sesta de veraneio. Vida cheia.", 2.6); });
      pessoa(c, 9500 * 7 + i * 7, .9, 4.8, 2.4, { female: i !== 1, old: i !== 1 });
    }
  });

  // ---------------------------------------------------------------- West Coast / Grupo Priority
  /** Bota de cano curto: solado, bico, cano e cadarço. */
  const bota = (c, x, y, z, r, cor, sola = 0x2a2420) => { const q = moveis(c).em(x, z, r, y); q.cx(0, .025, 0, .1, .05, .3, sola); q.cx(0, .1, .06, .095, .1, .19, cor); q.cx(0, .17, -.07, .095, .26, .14, cor); q.cx(0, .19, .005, .05, .14, .012, 0xe7c27a); };
  const westcoast = {
    tam: [38, 34], H: 4.2, dw: 1.6, OW: 5, OH: 2.9, chao: 0xb3ada2, parede: 0xe9e6de, piso: 1,
    monta(c) {
      const m = pronto(c), { W, D, H, box, shape, room, label, ponto, planta, world } = c, CO = 0x9a5a2e, P = 0xe9e6de; room(0, 0, W * 2, D * 2, 0, H);
      for (let x = -W + 2.5; x < W; x += 4.2) for (let z = -D + 2.5; z < D; z += 4) m.luz(x, z, H - .1, 1.6, .3);
      // recepção com a parede de couro e a bota gigante
      const zr = 8.2; m.muro(-6, zr, 6, zr, 0, H, 0x5a3a22, [[.2, 1.6, 2.4], [10.4, 11.8, 2.4]]); label("WEST COAST", 0, 2.7, zr + .1, 5.4, .95); label("CRAVO & CANELA", 0, 1.95, zr + .1, 3.4, .4); box(0, .55, zr + 2, 4.4, 1.1, .8, CO, true); box(0, 1.12, zr + 2, 4.6, .06, .95, BR); box(-1, 1.32, zr + 1.95, .5, .34, .04, PT); pessoa(c, 9600 * 7, .4, zr + 1.2, 0, { female: true });
      { const q = m.em(4.4, D - 3.2, 1); q.cx(0, .3, 0, 1.6, .6, 2.6, 0xcbb48c, true); q.cx(0, .68, 0, .6, .16, 1.9, 0x2a2420); q.cx(0, 1.02, .4, .56, .54, 1.1, CO); q.cx(0, 1.6, -.45, .56, 1.7, .8, CO); for (let i = 0; i < 5; i++) q.cx(0, 1.3 + i * .22, .0, .4, .05, .06, 0xe7c27a); q.cx(0, 2.46, -.45, .62, .12, .86, 0xd9b98a); }
      m.sofa(-4.4, D - 3, 1, 2.4, 0x4a342a); planta(-5.2, D - 1); planta(5.2, D - 1);
      // showroom
      m.muro(-6, zr, -6, D, 0, H, P, [[2, 5.2, 2.8]]); const cs = [0x7b4a26, 0x2a2622, 0xa9713f, 0x5a3a22, 0xc79a6b, 0x6b2a22]; label("SHOWROOM", -W + .2, 3.2, D - 4.4, 4, .6, Math.PI / 2);
      for (const [x, z, r, w] of [[-W + .5, D - 4.4, 1, 6.6], [-12.4, zr + .45, 0, 9]]) { const q = m.em(x, z, r); q.cx(0, 1.25, -.2, w, 2.5, .06, 0x4a3324, true); for (let l = 0; l < 4; l++) { q.cx(0, .42 + l * .56, 0, w, .04, .36, 0xb98a56); q.cx(0, .4 + l * .56, -.12, w, .02, .05, LUZ); const n = Math.floor(w / .42); for (let i = 0; i < n; i++) { const u = (i + .5 - n / 2) * .42, k = r === 1 ? [x + .02, z - u] : [x + u, z + .02]; bota(c, k[0], .44 + l * .56, k[1], r, cs[(i + l * 2) % 6]); } } }
      for (const z of [D - 2.6, D - 5.2]) { box(-11, .4, z, 2.6, .8, 1, 0xcbb48c, true); for (let i = 0; i < 5; i++) bota(c, -12 + i * .5, .8, z, i % 4, cs[(i + 2) % 6]); }
      box(-8.4, .24, D - 3.9, 1.6, .42, .5, 0x5a3a22, true);
      ponto(-9.6, D - 3.9, "Provar uma bota West Coast · R$ 290", () => { const s = world.save; if (s.money < 290) { world.notify("Saldo insuficiente.", 2.2); return; } s.money -= 290; s.vsBota = 1; world.player.health = 100; world.saveProfile(); world.notify("Bota nova no pé, firme no paralelepípedo · R$ 290", 3); });
      // sala de reunião envidraçada
      m.muro(6, zr, 6, D, 0, H, P, [[2.6, 4, 2.4]]); box(12.4, .74, D - 4.4, 7, .07, 1.7, 0x6b4527, true); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) m.giratoria(9.8 + i * 1.3, D - 4.4 + s * 1.35, s > 0 ? 0 : 2); m.tv(12.4, zr + .12, 0, 2.2, 2.1); turma(c, [[9.8, D - 3.05, 2], [11.1, D - 5.75, 0], [13.7, D - 3.05, 2], [15, D - 5.75, 0]]); label("SALA DE REUNIÃO", 5.9, 2.7, zr + 3.3, 2, .3, -Math.PI / 2); m.muro(6, zr, W, zr, 0, H, P);
      m.muro(-W, zr, -6, zr, 0, H, P);
      // escritório aberto
      const al = []; for (const x of [-7.4, -4.6, -1.4, 1.4, 4.6, 7.4]) for (const z of [4.6, 1.6, -1.6]) { m.mesaEscritorio(x, z, 0, 0, 0xd9c9ac, 1 + (Math.abs(x + z) | 0) % 2); if (sorte(x, z) < .62) al.push([x, z + .72, 2]); } turma(c, al); label("COMERCIAL E EXPORTAÇÃO", 0, 3.3, zr - .1, 5, .45, Math.PI); for (const x of [-9.4, 9.4]) for (const z of [5, 0]) planta(x, z);
      turma(c, [[-3, 6.6, 1.2], [-2.1, 6.7, 3], [3.2, 0, .2], [9.8, 2.6, 3]], "idle");
      // diretoria
      m.muro(10.4, -D, 10.4, zr, 0, H, P, [[14.8, 16, 2.4], [6, 7.2, 2.4]]); m.muro(10.4, -3.4, W, -3.4, 0, H, P); { const q = m.em(14.8, 1.2, 0); q.cx(0, .76, 0, 2.4, .08, 1, 0x4a2a17, true); q.cx(0, .38, .3, 2.2, .74, .06, 0x5a3a22); q.cx(.6, 1.06, -.2, .6, .36, .03, PT); } m.giratoria(14.8, .2, 2, 0, 0, 0, 0x5a3a22); for (const s of [-.6, .6]) m.cadeira(14.8 + s, 2.4, 2, 0, 0x5a3a22); m.estante(W - .35, 2, 3, 3.4, 0, 2.4, 0x5a3a22); m.quadro(14.8, -3.3, 0, 2.2, 1.2, 0xd9b98a, CO, 2.1); m.sofa(13, 6.6, 2, 2.4, 0x4a342a); m.tapete(14.6, 2.6, 5, 4.4, 0x7a3b2a, 0xe7c27a); label("DIRETORIA", 10.3, 2.75, -6.4 + zr, 1.8, .3, -Math.PI / 2);
      ponto(14.8, -.6, "Sentar na cadeira do diretor", () => { const s = world.save, dia = new Date().toDateString(); if (s.vsDiretor === dia) { world.notify("O diretor voltou do almoço. Disfarça!", 2.8); return; } s.vsDiretor = dia; s.money += 180; world.saveProfile(); world.notify("Pedido de exportação fechado · comissão de R$ 180", 3.2); });
      // modelagem
      m.muro(-10.4, -D, -10.4, zr, 0, H, P, [[14.8, 16.2, 2.4]]); label("MODELAGEM", -10.3, 2.75, -1.5, 2, .3, Math.PI / 2); for (const z of [-7, -3, 1.4, 5]) { box(-14.6, .8, z, 5, .08, 1.3, 0xd9c9ac, true); box(-14.6, .4, z, 4.6, .78, .1, MET); for (let i = 0; i < 5; i++) bota(c, -16.5 + i * .5, .84, z, 0, cs[(i + 3) % 6]); box(-13.4, .86, z, 1.2, .02, .8, [0xa9713f, 0x5a3a22, 0xc79a6b, 0x2a2622][Math.abs(z | 0) % 4]); } for (let i = 0; i < 9; i++) shape("cylinder", -W + .7, .3 + (i / 3 | 0) * .34, -14 + (i % 3) * 1.6, .3, 1.5, .3, cs[i % 6], 0, Math.PI / 2); turma(c, [[-14.4, -5.6, 2], [-13.6, 2.7, 2], [-15.6, 6.2, 2]], "idle");
      // estoque
      m.muro(-10.4, -5.4, 10.4, -5.4, 0, H, P, [[9.4, 11.4, 2.5]]); label("ESTOQUE E EXPEDIÇÃO", 0, 3.1, -5.3, 4.2, .4); for (const z of [-8.4, -11.6, -14.8]) for (const s of [-1, 1]) { const x = s * 5.6; for (const u of [-3.6, 0, 3.6]) box(x + u, 1.5, z, .08, 3, .9, 0x2f5a86, true); for (let l = 0; l < 4; l++) { box(x, .25 + l * .72, z, 7.4, .06, .95, 0xe0762a); for (let i = 0; i < 16; i++) if (sorte(i + l * 17, z + s) > .14) box(x - 3.4 + i * .45, .25 + l * .72 + .03 + .14 + (i & 1) * .04, z, .4, .28 + (i & 1) * .08, .8, [0xc79a6b, 0xb98a56, 0xd9b98a, 0xefe6d2][sorte(l, i) * 4 | 0]); } }
      m.muro(10.4, -9.6, W, -9.6, 0, H, P); box(14.6, .5, -5.6, 3, 1, .7, MAD, true); label("CAFÉ", 14.6, 2.6, -3.5, 1.2, .3, Math.PI); for (const x of [12.6, 16]) { shape("cylinder", x, .73, -8, .9, .04, .9, 0xf1efe8); shape("cylinder", x, .36, -8, .08, .72, .08, MET); for (const e of [-1, 1]) m.cadeira(x + e * .8, -8, e > 0 ? 3 : 1, 0, CO, MET); } ponto(14.6, -6.5, "Café da firma", () => { world.player.health = Math.min(100, world.player.health + 20); world.notify("Café e bolacha Maria na copa. Mais 20 de vida.", 2.6); });
    }
  };

  // ================================================================ redação do jornal: balcão, mesas de repórter, estúdio do Dudu News e rotativa
  const CAPAS = [["CAPIVARA DÁ", "ENTREVISTA EXCLUSIVA"], ["XIS GIGANTE", "PARA O TRÂNSITO"], ["TREM CHEGA NO", "HORÁRIO DE NOVO"], ["CUCA DE UVA VENCE", "ELEIÇÃO NO VALE"], ["POMBAS ENCERRAM", "GREVE NA PRAÇA"], ["OBELISCO FAZ", "SUCESSO NA PRAÇA"], ["DINOSSAURO É VISTO", "EM CAMPO BOM"]];
  const capa = (n, hoje) => (g, w, h) => {
    const [a, b] = CAPAS[n % CAPAS.length]; g.fillStyle = "#f7f3e8"; g.fillRect(0, 0, w, h); g.fillStyle = "#14233c"; g.fillRect(0, 0, w, h * .15); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fonte(g, h * .11, 800); g.fillText("DUDU NEWS", w / 2, h * .08); g.fillStyle = "#23272b"; fonte(g, h * .03, 600); g.fillText(hoje ? "EDIÇÃO DE HOJE · VALE DOS SINOS" : "EDIÇÃO ANTERIOR", w / 2, h * .18);
    fonte(g, h * .085, 800); g.fillText(a, w / 2, h * .27, w * .92); g.fillText(b, w / 2, h * .355, w * .92); const cs = [["#8fc4e2", "#5c8a44", "#7a4a2a"], ["#f0c64a", "#b5483a", "#5c8a44"], ["#cfe6f5", "#4b5660", "#2f6fae"]][n % 3]; g.fillStyle = cs[0]; g.fillRect(w * .06, h * .42, w * .88, h * .3); g.fillStyle = cs[1]; g.fillRect(w * .06, h * .62, w * .88, h * .1); g.fillStyle = cs[2]; g.beginPath(); g.ellipse(w * .5, h * .6, w * .17, h * .08, 0, 0, 7); g.fill();
    g.fillStyle = "#8b8678"; for (let c = 0; c < 3; c++) for (let l = 0; l < 9; l++) g.fillRect(w * (.06 + c * .305), h * (.76 + l * .024), w * (l === 8 ? .15 : .27), h * .009);
  };
  const noAr = (g, w, h) => { const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, "#0f3f7a"); q.addColorStop(1, "#0a1c3a"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(255,255,255,.14)"; g.lineWidth = 3; for (let i = 1; i < 7; i++) { g.beginPath(); g.ellipse(w / 2, h / 2, w * .08 * i, h * .42, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(0, h * i / 7); g.lineTo(w, h * i / 7); g.stroke(); } g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; fonte(g, h * .34, 800); g.fillText("DUDU NEWS", w / 2, h * .44); g.fillStyle = "#c8161d"; g.fillRect(w * .3, h * .66, w * .4, h * .15); g.fillStyle = "#fff"; fonte(g, h * .1, 700); g.fillText("O VALE AO VIVO", w / 2, h * .74); };
  const redacao = {
    tam: [30, 26], H: 3.9, dw: 1.6, OW: 3.4, OH: 2.7, chao: 0xb9b4a8, parede: 0xeeece6, piso: 1,
    monta(c) {
      const m = pronto(c), { W, D, H, box, shape, room, label, ponto, planta, world } = c, P = 0xeeece6, GR = 0x4b5054, AZ = 0x14395f; room(0, 0, W * 2, D * 2, 0, H);
      for (let x = -W + 2.5; x < W; x += 4.2) for (let z = -D + 2.2; z < D; z += 3.6) m.luz(x, z, H - .08, 1.5, .28);
      // recepção: balcão grafite e as capas emolduradas
      const zr = 6.6; m.muro(-W, zr, W, zr, 0, H, P, [[8.4, 10, 2.4], [20, 21.6, 2.4]]); label("GRUPO SINOS", 0, 2.95, zr + .1, 4.4, .7); label("JORNAL NH", 0, 2.3, zr + .1, 2.6, .42); box(0, .55, zr + 1.7, 4.2, 1.1, .8, GR, true); box(0, 1.12, zr + 1.7, 4.4, .06, .95, BR); box(-1, 1.32, zr + 1.65, .5, .34, .04, PT); pessoa(c, 71200, .5, zr + .95, 0, { female: true });
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const z = zr + 1.4 + i * 1.35; if (z > D - .8) continue; box(s * (W - .06), 1.75, z, .06, 1.5, 1.08, PT); tela(c, s * (W - .1), 1.75, z, s > 0 ? 3 : 1, 1, 1.42, 256, capa(i + (s > 0 ? 3 : 0))); }
      m.sofa(-8.6, D - 1.2, 2, 2.6, AZ); m.sofa(8.6, D - 1.2, 2, 2.6, AZ); planta(-5.8, D - .9); planta(5.8, D - .9); box(-8.6, .22, D - 3, 1.2, .4, .6, 0x6b4527, true); for (let i = 0; i < 3; i++) box(-8.9 + i * .3, .44, D - 3, .24, .02, .34, 0xf5f3ec);
      // redação aberta: ilhas de quatro mesas
      const al = []; for (const x of [-12, -8.6, -5.2, -1.8]) for (const [z, r] of [[3.2, 0], [2.4, 2], [-1.4, 0], [-2.2, 2]]) { m.mesaEscritorio(x, z, r, 0, 0xd9d4c8, 1 + (Math.abs(x + z) | 0) % 2); if (sorte(x, z) < .66) al.push([x, z + (r ? -.72 : .72), r ? 0 : 2]); } turma(c, al); turma(c, [[-7, .6, 1.4], [-6.2, .7, 3.2], [-13.6, .4, 1]], "idle"); label("REDAÇÃO", -7, 3.2, zr - .1, 3, .5, Math.PI); for (const x of [-W + .6, .6]) planta(x, 5.6);
      for (const [i, t] of ["NOVO HAMBURGO", "BERLIM", "TRAMANDAÍ"].entries()) { const x = -10.6 + i * 3; shape("cylinder", x, 2.75, -4.72, .74, .05, .74, PT, 0, Math.PI / 2); shape("cylinder", x, 2.75, -4.69, .66, .05, .66, 0xffffff, 0, Math.PI / 2); box(x, 2.86, -4.65, .03, .22, .02, PT); box(x + .08, 2.75, -4.65, .18, .03, .02, PT); label(t, x, 2.2, -4.7, 1.5, .24); }
      m.estante(-W + .3, 2.4, 1, 3, 0, 2.4, 0x7d8890);
      // mesa do editor: a capa de hoje, que muda com a manchete escolhida
      m.muro(1.6, -4.8, 1.6, zr, 0, H, P, [[1.6, 3.2, 2.4], [8.6, 10.2, 2.4]]); box(-1, 1.7, -4.72, 1.5, 2.1, .06, PT); const s0 = world.save, hoje = tela(c, -1, 1.7, -4.67, 0, 1.4, 2, 512, capa(s0.vsCapa | 0, true));
      ponto(-1, -3.5, "Escolher a manchete de capa", () => { const s = world.save, dia = new Date().toDateString(); s.vsCapa = ((s.vsCapa | 0) + 1) % CAPAS.length; capa(s.vsCapa, true)(hoje.g, hoje.w, hoje.h); hoje.t.needsUpdate = true; const nova = s.vsCapaDia !== dia; if (nova) { s.vsCapaDia = dia; s.money += 220; } world.saveProfile(); world.notify(`Capa de hoje: ${CAPAS[s.vsCapa].join(" ").toLowerCase().replace(/^./, q => q.toUpperCase())}.` + (nova ? " Adicional de fechamento: R$ 220." : ""), 3.6); });
      // estúdio do Dudu News
      label("ESTÚDIO · DUDU NEWS", 1.5, 2.8, -2.4, 2.6, .34, -Math.PI / 2); box(8.4, 1.9, -4.68, 9.6, 3.3, .06, PT); tela(c, 8.4, 1.9, -4.62, 0, 9.4, 3.1, 1024, noAr); box(8.4, .09, -2.7, 9.4, .18, 3.4, 0x20262e); box(8.4, .7, -2.2, 3.8, 1.04, .8, 0x0f3f7a, true); box(8.4, 1.25, -2.2, 4.1, .07, 1, 0xf5f6f7); label("DUDU NEWS", 8.4, .74, -1.76, 2.8, .5); for (const e of [-1, 1]) m.giratoria(8.4 + e * .9, -2.7, 2, .18, .3); pessoa(c, 71201, 7.5, -3.05, 0, { female: true, senta: true }, null, .3);
      for (const [x, z] of [[6.2, 2.4], [8.4, 3], [10.6, 2.4]]) { for (let i = 0; i < 3; i++) shape("cylinder", x + Math.cos(i * 2.09) * .24, .62, z + Math.sin(i * 2.09) * .24, .05, 1.24, .05, PT); box(x, 1.45, z, .3, .34, .62, 0x2b3036, true); shape("cylinder", x, 1.45, z - .4, .2, .2, .2, PT, 0, Math.PI / 2); box(x + .1, 1.68, z - .2, .06, .06, .06, 0xe2231a); } turma(c, [[8.5, 3.9, 2], [6.3, 3.3, 2]], "idle");
      for (const x of [4.6, 7, 9.8, 12.2]) { box(x, H - .35, -.2, .36, .3, .3, PT); box(x, H - .5, -.2, .3, .04, .26, LUZ); } box(8.4, H - .18, -.2, 9.4, .06, .06, MET); box(13.6, 1.6, 2.6, .1, 1.2, 2.4, PT); for (let i = 0; i < 6; i++) box(13.53, 1.35 + (i / 3 | 0) * .52, 1.85 + i % 3 * .76, .02, .46, .68, [0x3d6f98, 0xd9b36a, 0x5c8a44, 0x7a3b52, 0x3f7a8a, 0xb5483a][i]); box(13.2, .74, 2.6, .8, .07, 2.6, 0x33383d, true);
      ponto(9.4, -3.2, "Entrar no ar no Dudu News", () => { window.VSDudu?.plantao(); world.notify("No ar em três, dois, um…", 2.4); });
      // impressão: rotativa, bobinas e pilhas do jornal de hoje
      m.muro(-W, -4.8, W, -4.8, 0, H, P, [[13.7, 15.3, 2.5]]); label("IMPRESSÃO E EXPEDIÇÃO", 0, 3.1, -4.9, 4, .4, Math.PI); for (let i = 0; i < 4; i++) { const x = -11 + i * 2.7; box(x, 1.35, -9.4, 1.9, 2.7, 1.9, i % 2 ? 0x2f5a86 : 0x3b6a98, true); for (const y of [.8, 1.5, 2.2]) shape("cylinder", x + 1.36, y, -9.4, .34, 1.8, .34, 0xb9bec2, 0, Math.PI / 2); box(x, 2.78, -9.4, 1.2, .16, 1.2, 0xe6b422); box(x + 1.36, 1.86, -9.4, .9, .012, 1.5, 0xf5f3ec); box(x, 1.7, -8.43, .5, .34, .04, PT); box(x, 1.7, -8.4, .4, .24, .01, 0x9ccf9a); }
      box(1.6, .72, -9.4, 5, .1, 1.3, MET, true); for (let i = 0; i < 9; i++) box(-.5 + i * .5, .8, -9.4, .34, .03, .46, i % 2 ? 0xf5f3ec : 0xe6e1d3); for (let i = 0; i < 8; i++) shape("cylinder", 8 + (i % 4) * 1.35, .55 + (i / 4 | 0) * 1.08, -11.4, 1.1, 1.2, 1.1, 0xe9e4d6, 0, Math.PI / 2);
      for (let i = 0; i < 6; i++) { const x = 7 + (i % 3) * 2.2, z = -7 - (i / 3 | 0) * 1.6; box(x, .08, z, 1.3, .14, 1, 0xb98a56); for (let j = 0; j < 4; j++) box(x + (j % 2 ? .3 : -.3), .3 + (j >> 1) * .3, z, .52, .28, .8, j % 2 ? 0xf5f3ec : 0xe6e1d3, j < 1); } turma(c, [[-7, -7.4, 2], [2, -8, 2], [10, -9.8, 1]], "idle");
      ponto(4.6, -8.2, "Pegar o jornal do dia", () => { world.notify("Primeira página: " + CAPAS[(world.save.vsCapa | 0) % CAPAS.length].join(" ").toLowerCase() + ". Tinta fresca, cuidado com a camisa!", 3.4); });
    }
  };

  // ================================================================ endereços
  const naFrente = (q, u, v = 0) => { const t = [q.n[1], -q.n[0]], f = q.d / 2 + v; return [q.c[0] + t[0] * u + q.n[0] * f, q.c[1] + t[1] * u + q.n[1] * f]; };
  /** O pano maior da fachada, o mesmo em que o modelo do prédio desenha a marquise (vs-modelos.js, campus). */
  function porta(q) {
    const m = q.m, n = m.n[0], P = Array.from({ length: n }, (_, i) => [m.p[i * 2], m.p[i * 2 + 1]]); let area = 0, ml = 0, r = null; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, v = l + 12 * Math.max(0, ((x - q.c[0]) * q.n[0] + (z - q.c[1]) * q.n[1]) / 10); if (v > ml) { ml = v; const s = Math.sign(area); r = { x, z, nx: (b[1] - a[1]) / l * s, nz: -(b[0] - a[0]) / l * s, L: l }; } }
    return r;
  }
  for (const k of chaves) { const q = OB[k]; if (!q || !k.startsWith("un_")) continue; const p = porta(q); lugares.push({ nome: "Unisinos · " + CURSOS[k][0], cat: "escola", x: p.x + p.nx * .3, z: p.z + p.nz * .3, nx: p.nx, nz: p.nz, w: 6, alt: 12, planta: bloco(k, k === "un_a02" ? 34 : 30, 19), apaga: /^$/ }); }
  for (const k of chaves) { const q = OB[k]; if (!q || PROPRIAS.includes(k)) continue; const p = porta(q); lugares.push({ nome: "Feevale · " + CURSOS[k][0], cat: "escola", x: p.x + p.nx * .3, z: p.z + p.nz * .3, nx: p.nx, nz: p.nz, w: 6, alt: 12, planta: bloco(k, 34, 21), apaga: /^$/ }); }
  if (OB.faccentro) { const q = OB.faccentro, p = naFrente(q, 0, .12); lugares.push({ nome: "Faccentro", cat: "escola", x: p[0], z: p[1], nx: q.n[0], nz: q.n[1], w: 6, alt: 11, planta: bloco("faccentro", 30, 19) }); }
  for (const q of [...window.VSCalcadao?.portas ?? [], ...window.VSAvenidas?.portas ?? [], ...window.VSMarcosSul?.portas ?? [], ...window.VSMauricio?.portas ?? []]) lugares.push({ ...q, planta: q.planta === "redacao" ? redacao : typeof q.planta === "string" ? bloco(q.planta, 30, 19) : q.planta });
  if (OB.westcoast) { const q = OB.westcoast, p = naFrente(q, 0, .12); lugares.push({ nome: "West Coast · Grupo Priority", cat: "escritorio", x: p[0], z: p[1], nx: q.n[0], nz: q.n[1], w: 10, alt: 9, planta: westcoast, apaga: /west coast/i }); }
  if (OB.rubem) for (let i = 0; i < 3; i++) { const q = OB.rubem, p = naFrente(q, (i - 1) * 5.2 + .0, .04 - 1.5); lugares.push({ nome: `Casa geminada ${i + 1} · Av. Rubem Berta`, cat: "predio", x: p[0], z: p[1], nx: q.n[0], nz: q.n[1], w: 1.2, alt: 3, planta: geminada(i) }); }
  if (OB.abril200) { // seis escadas: três portas para cada lado do corredor, nos pontos do modelo (vs-abril.js)
    const q = OB.abril200, F = q.d / 2, T = F - 9.3, B = -F, seg = (T - B) / 3, e = seg / 15.3, t = [q.n[1], -q.n[0]];
    for (const s of [-1, 1]) for (let b = 0; b < 3; b++) { const v = T - b * seg - 7.65 * e, u = s * 1.96, x = q.c[0] + t[0] * u + q.n[0] * v, z = q.c[1] + t[1] * u + q.n[1] * v; lugares.push({ nome: `Rua Cinco de Abril, 200 · escada ${(s > 0 ? 3 : 0) + b + 1}`, cat: "predio", x, z, nx: -t[0] * s, nz: -t[1] * s, w: 1.4, alt: 11, estreito: true, planta: residencial(b + (s > 0 ? 3 : 0), true) }); }
  }

  // ================================================================ jogo
  const dbg = () => window.__mtaDebug;
  const espera = setInterval(() => {
    const d = dbg(); if (!d?.scene || !d.camera || !window.MTACidadeKit) return; clearInterval(espera); window.addEventListener("keydown", tecla, true);
    const antes = d.scene.onBeforeRender; let visto = -1; d.scene.onBeforeRender = function (r, cena, cam) { antes?.apply(this, arguments); if (cam !== d.camera || visto === r.info.render.frame) return; visto = r.info.render.frame; try { quadroJogo(); } catch (e) { est.erro = String(e.stack ?? e).slice(0, 400); } };
  }, 200);
  return Object.freeze({ est, assar, instancia, lugares, portaria, CURSOS, turma, pessoa, moveis: pronto, tela, vivas, get aluno() { return aluno; }, levantar });
})();
