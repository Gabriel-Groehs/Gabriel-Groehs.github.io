/* Vale dos Sinos GTA — fachadas do Faccentro (Rua Cinco de Abril, 287), da West Coast / Grupo Priority (Rua Castro Alves, Ivoti) e das casas geminadas da Av. Rubem Berta (Tramandaí).
   Contorno, telhado e pátio medidos na vista aérea; não há foto pública da frente desses prédios, então a fachada é reconstrução plausível.
   O lugar exato das casas geminadas ainda depende do número. Interiores em vs-plantas.js. Entra depois de vs-abril.js. */
(() => {
  "use strict";
  const D = window.MTAIlhaMarcosDados, M = window.MTAIlhaMarcos, X = M?.pecas?.vs, OB = D?.obras ?? {};
  if (!X) return;
  const { lin, C, LISO } = M.pecas, { ergue, novo, aguasU, aguasV, dizer, vao } = X;
  const TABUA = [12, 6], FOLHA = [12, 7], METAL = [12, 4], TIJOLO = [12, 0], VIDRO = [8, 3], PORTA = [11, 7], REBOCO = [8, 0], TELHA = [7, 0], GRES = [12, 5];
  const cx = (q, u0, u1, v0, v1, topo) => { const u = (u0 + u1) / 2, v = (v0 + v1) / 2, n = q.n; return [q.c[0] + n[1] * u + n[0] * v, q.c[1] - n[0] * u + n[1] * v, Math.abs(u1 - u0) / 2, Math.abs(v1 - v0) / 2, Math.atan2(-n[0], n[1]), -5, topo]; };
  /** Janela com moldura, peitoril e montantes, na frente (l = 0) ou nos lados (l = ±1, u é o plano da parede). */
  const janela = (L, u, v, h, w, a, cor, mont = 2, l = 0) => {
    if (l) { L.lado(l, u + l * .03, v - w / 2 - .1, v + w / 2 + .1, h - .1, h + a + .1, cor, LISO); L.lado(l, u + l * .05, v - w / 2, v + w / 2, h, h + a, C.um, VIDRO); L.bloco(u + l * .1, v, h - .16, .24, .08, w + .3, cor); return; }
    L.bloco(u, v + .03, h - .16, w + .3, .08, .26, cor); L.placa(u - w / 2 - .1, u + w / 2 + .1, v + .03, h - .1, h + a + .1, cor, LISO); L.placa(u - w / 2, u + w / 2, v + .05, h, h + a, C.um, VIDRO); for (let i = 1; i < mont; i++) L.bloco(u - w / 2 + i * w / mont, v + .07, h, .05, a, .05, cor); L.bloco(u, v + .1, h + a + .1, w + .3, .07, .2, cor);
  };

  // ================================================================ Faccentro: três pisos, branco com panos amarelo e laranja
  if (OB.faccentro) {
    const q = OB.faccentro, A = 3.5;
    novo("Faccentro", q, ergue(q, (L, w, d, k) => {
      const F = d / 2, W = w / 2, br = lin(0xf3f1ea), am = lin(0xf6b91c), la = lin(0xe8731e), az = lin(0x1f3f77), cz = lin(0xb9bcbd), H = A * 3 + .4;
      L.bloco(0, -.1, 0, w, H, d - .2, br, REBOCO, 3); L.bloco(0, -.1, H, w + .3, .5, d + .1, cz); L.bloco(0, -.1, H + .5, w - .4, .1, d - .6, lin(0x8f9192), METAL, 3);
      // torre da escada em amarelo, moldura laranja e listras de brise
      L.bloco(-W + 2.1, F - .3, 0, 4.2, H + 1.7, 1.1, am, REBOCO, 3); L.bloco(-W + 4.35, F - .1, 0, .34, H + 1.7, 1.5, la); L.bloco(-W + 2.1, F - .3, H + 1.7, 4.5, .16, 1.3, la);
      for (let p = 0; p < 3; p++) { const h = p * A + (p ? .95 : 3.05); if (p) janela(L, -W + 2.1, F + .27, h, 2.5, 1.7, C.branco, 3); }
      L.bloco(1.9, F + .05, A - .16, w - 4.6, .26, .5, la); L.bloco(1.9, F + .05, A * 2 - .1, w - 4.6, .2, .4, am);
      for (let p = 1; p < 3; p++) for (let i = 0; i < 3; i++) { const u = -1.2 + i * 3.35; janela(L, u, F - .18, p * A + .95, 2.5, 1.75, C.branco, 3); for (let g = 0; g < 4; g++) L.bloco(u, F + .28, p * A + 2.95 - g * .16, 2.9, .05, .3, cz); }
      // térreo: porta de vidro no meio, vitrines dos lados, marquise azul
      L.placa(-1.7, 1.7, F - .16, .05, 2.75, C.um, VIDRO); for (const u of [3.3, 5.8]) janela(L, u, F - .18, .7, 2.1, 1.95, C.branco, 2);
      L.bloco(0, F + 1.1, 2.95, 6.2, .2, 2.6, az); for (const u of [-2.8, 2.8]) L.gomo(u, F + 2.1, .07, 0, .07, 2.95, cz, LISO, 8); L.placa(-3.1, 3.1, F + 2.41, 2.96, 3.14, am, LISO);
      dizer(k, L, "FACCENTRO", 2.3, F + .1, H - .35, 7.4, 1.15, "#1f3f77", "#ffffff"); dizer(k, L, "ESCOLA TÉCNICA", 0, F + 2.44, 3.3, 3.6, .42, "#f6b91c", "#1f3f77"); dizer(k, L, "287", -W + 2.1, F + .29, 2.3, .9, .42, "#f6b91c", "#1f2a3a");
      // lados com janelas corridas e o pátio dos fundos
      for (const l of [-1, 1]) for (let p = 1; p < 3; p++) for (let i = 0; i < 5; i++) janela(L, l * W, -F + 2.8 + i * 4.3, p * A + 1, 2.6, 1.5, C.branco, 2, l);
      L.bloco(W - 1.6, -F + 4, H + .5, 2.2, 1.7, 2.2, lin(0x3f7fc4)); L.bloco(-W + 2.6, -F + 5, H + .5, 1.6, .9, 1, cz, METAL, 2);
      // canteiro, bancos e bicicletário da calçada
      for (const s of [-1, 1]) { L.bloco(s * 5.4, F + .7, 0, 3, .4, .7, la); for (let i = 0; i < 6; i++) L.gomo(s * 5.4 - 1.2 + i * .48, F + .7, .3, .35, .05, .95, i & 1 ? lin(0x3f7a35) : lin(0x5b9a45), LISO, 7); }
    }, { piso: "rua", alto: -.36 }), 0, [cx(q, -q.w / 2, q.w / 2, -q.d / 2, q.d / 2 - .15, 40)]);
    M.limpos.push([q.c[0] + q.n[0] * 15, q.c[1] + q.n[1] * 15, 9]);
  }

  // ================================================================ West Coast: galpão claro de telhado metálico com o bloco de escritórios na frente
  if (OB.westcoast) {
    const q = OB.westcoast;
    novo("West Coast · Grupo Priority", q, ergue(q, (L, w, d, k) => {
      const F = d / 2, W = w / 2, br = lin(0xe9e6de), co = lin(0x8a4f28), cz = lin(0x6c7074), gr = lin(0x3a3e42), H = 8.6;
      L.bloco(0, -4, 0, w, H - 1.4, d - 8, br, METAL, 3); aguasV(L, -W, W, -F, F - 8, H - 1.4, 3, lin(0xa9aca9), METAL, br, .6, 3.4); L.bloco(0, -8, H + .9, 4.4, .9, d - 40, lin(0xcfd2d2), METAL, 3);
      for (const l of [-1, 1]) for (let i = 0; i < 16; i++) { L.bloco(l * (W + .1), -F + 3 + i * 5.7, 0, .4, H - 1.3, .5, cz); if (i < 15) L.lado(l, l * (W + .03), -F + 3.6 + i * 5.7, -F + 8.1 + i * 5.7, 5.1, 6.5, C.um, VIDRO); }
      for (let i = 0; i < 3; i++) { const v = -F + 20 + i * 18; L.lado(-1, -W - .06, v - 2.4, v + 2.4, 0, 4.2, cz, METAL); L.bloco(-W - 1.2, v, 4.4, 2.6, .16, 6, co); }
      // bloco de escritórios: pele de vidro entre molduras de concreto e o pórtico cor de couro
      L.bloco(0, F - 4, 0, w, H, 8, br, REBOCO, 3); L.bloco(0, F - 4, H, w + .5, .5, 8.5, gr); L.placa(-W + 1, W - 1, F + .04, 4.5, 7.6, C.um, VIDRO); for (let i = 0; i <= 14; i++) L.bloco(-W + 1 + i * (w - 2) / 14, F + .12, 4.4, .1, 3.3, .2, gr); L.bloco(0, F + .15, 4.1, w - 1.4, .36, .3, gr); L.bloco(0, F + .15, 7.6, w - 1.4, .36, .3, gr);
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const u = s * (8.4 + i * 3.6); janela(L, u, F, .9, 2.8, 2.2, gr, 3); }
      L.bloco(0, F + .5, 0, 13.4, 3.4, .9, co, TABUA, 2.4); L.placa(-5, 5, F + .98, .04, 2.95, C.um, VIDRO); for (const u of [-5, -1.7, 1.7, 5]) L.bloco(u, F + 1, 0, .1, 3, .12, gr); L.bloco(0, F + 2.4, 3.4, 14.4, .5, 5, gr); for (const u of [-6.4, 6.4]) L.bloco(u, F + 4.4, 0, .6, 3.4, .6, co, TABUA, 2);
      dizer(k, L, "WEST COAST", 0, F + 4.95, 3.65, 6.4, .9, "#3a2417", "#f3e6cf"); dizer(k, L, "WEST COAST", -11, F + .3, 6.9, 9, 1.5, "#5a321a", "#ffffff"); dizer(k, L, "CRAVO & CANELA", 11, F + .3, 6.9, 9, 1.5, "#efe3cf", "#8a4f28"); dizer(k, L, "GRUPO PRIORITY", 0, F + .3, 8.15, 5.4, .7, "#3a3e42", "#ffffff");
      // totem e canteiro da entrada
      L.bloco(17, F + 7, 0, 2.6, 6.4, .5, co, TABUA, 2.4); dizer(k, L, "WEST COAST", 17, F + 7.28, 5.4, 2.4, .8, "#3a2417", "#f3e6cf"); for (const s of [-1, 1]) { L.bloco(s * 12, F + 2, 0, 9, .35, 1.6, cz); for (let i = 0; i < 12; i++) L.gomo(s * 12 - 4 + i * .72, F + 2, .42, .3, .06, 1.1, i & 1 ? lin(0x3f7a35) : lin(0x5b9a45), LISO, 7); }
    }, { piso: "rua", alto: -.36 }), 0, [cx(q, -q.w / 2, q.w / 2, -q.d / 2, q.d / 2 - .1, 80), cx(q, -6.7, -5.1, q.d / 2, q.d / 2 + .9, 80), cx(q, 5.1, 6.7, q.d / 2, q.d / 2 + .9, 80), cx(q, 15.7, 18.3, q.d / 2 + 6.7, q.d / 2 + 7.3, 80)]);
    M.limpos.push([q.c[0] + q.n[0] * 56, q.c[1] + q.n[1] * 56, 26]);
  }

  // ================================================================ três casas geminadas: mesma cumeeira, alpendre, cada uma de uma cor
  if (OB.rubem) {
    const q = OB.rubem;
    novo("Casas geminadas da Av. Rubem Berta", q, ergue(q, (L, w, d, k) => {
      const F = d / 2 - 1.5, B = -d / 2, H = 3.1, T = lin(0xa8512f), CO = [[0xf0dba6, 0x7a3b2a], [0xcfe2d6, 0x2f6b52], [0xf2c7ae, 0x2f4f7f]];
      aguasU(L, -7.8, 7.8, B, F, H, 1.9, T, TELHA, lin(0xf0dba6), .45, 3.2);
      for (let i = 0; i < 3; i++) {
        const m = (i - 1) * 5.2, a = m - 2.6, b = m + 2.6, pa = lin(CO[i][0]), ma = lin(CO[i][1]);
        L.bloco(m, (F + B) / 2, 0, 5.2, H, F - B, pa, REBOCO, 3); L.placa(a + .02, b - .02, F + .015, 0, .7, ma, LISO); L.bloco(b - .05, F + .06, 0, .16, H, .12, C.branco); if (!i) L.bloco(a + .05, F + .06, 0, .16, H, .12, C.branco); L.bloco(m, F + .05, H - .22, 5.2, .22, .14, C.branco);
        // porta de madeira no meio, janela de venezianas de um lado e óculo do outro
        L.placa(m - .6, m + .6, F + .03, .02, 2.16, C.branco, LISO); L.placa(m - .5, m + .5, F + .04, .02, 2.1, ma, PORTA);
        L.placa(m - 2.2, m - 1, F + .03, .82, 2.16, C.branco, LISO); L.placa(m - 2.12, m - 1.08, F + .05, .9, 2.08, C.um, VIDRO); for (const s of [-1, 1]) L.placa(m - 1.6 + s * .8 - .24, m - 1.6 + s * .8 + .24, F + .08, .88, 2.1, ma, FOLHA); L.bloco(m - 1.6, F + .1, .78, 1.4, .07, .22, C.branco);
        vao(L, { u: m + 1.55, v: F, l: 0, h0: 1.15, w: .8, h: .95, tipo: "arco", off: .05 }); dizer(k, L, String(i + 1), m + .95, F + .06, 1.75, .22, .17, "#a9a595", "#1c1c1c");
        // alpendre de telha com dois pilaretes, degrau e murinho
        L.o.face([L.P(m - 1.15, F + 1.45, 2.32), L.P(m + 1.15, F + 1.45, 2.32), L.P(m + 1.15, F, 2.75), L.P(m - 1.15, F, 2.75)], [L.n[0], 2, L.n[1]], T, TELHA, [[0, 0], [.8, 0], [.8, .5], [0, .5]]); L.bloco(m, F + 1.42, 2.2, 2.3, .14, .1, C.branco); for (const s of [-1, 1]) { L.bloco(m + s * 1.05, F + 1.35, 0, .2, 2.24, .2, C.branco); L.bloco(m + s * 1.05, F + 1.35, 0, .3, .8, .3, ma); }
        L.o.face([L.P(m - 1.2, F, .03), L.P(m + 1.2, F, .03), L.P(m + 1.2, F + 1.5, .03), L.P(m - 1.2, F + 1.5, .03)], [0, 1, 0], C.um, GRES, [[0, 0], [.9, 0], [.9, .6], [0, .6]]);
        for (const [u0, u1] of [[a, m - .9], [m + .9, b]]) { L.bloco((u0 + u1) / 2, F + 3.2, -.3, u1 - u0, .85, .14, pa); L.bloco((u0 + u1) / 2, F + 3.2, .55, u1 - u0 + .06, .06, .22, C.branco); } for (let g = 0; g < 4; g++) L.gomo(a + .5 + g * .32, F + .45, .2, 0, .04, .6, g & 1 ? lin(0x4d7f42) : lin(0xc2405a), LISO, 6);
      }
      L.bloco(-4.6, -1.2, H + 1.2, .5, 1.3, .5, lin(0xa35a3c), TIJOLO, 2);
    }, { piso: "rua", alto: -.36 }), 0, [cx(q, -7.8, 7.8, -q.d / 2, q.d / 2 - 1.55, 14)]);
    M.limpos.push([q.c[0] + q.n[0] * 8, q.c[1] + q.n[1] * 8, 9]);
  }
})();
