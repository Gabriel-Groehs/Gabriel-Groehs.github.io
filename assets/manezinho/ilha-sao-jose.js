/* Floripa TA — São José e Ilha do Campeche: shoppings Itaguaçu, Continente e Mundo Car, prefeitura, hospitais Regional e Unimed,
   e os restaurantes da praia da Ilha do Campeche.
   Plantas do OSM (ilha/referencias.js, itens "sj-" e "ic-"), volumes feitos aqui, letreiros em texto simples, sem logotipo.
   Nos shoppings a galeria do térreo é aberta: entra-se andando pela porta da frente. */
window.MTAIlhaSaoJose = (() => {
  "use strict";
  const P = window.MTAIlhaPredios, R = window.MTAIlhaReferencias;
  if (!P || !R) return undefined;
  const { obra, contorno, afasta, por, no, materiais, texto } = P, { eixo, caixa, arestas, placa, barra, cano, letreiro, acende } = R;
  const BRANCO = 0xf1efe8, CONC = 0xa9a49a, VID = 0x2c6476, VIDE = 0x1b4350, ESC = 0x2b2d31, PISO = 0xd9d3c6;
  const lista = R.lista.filter(q => /^(sj|ic)-/.test(q.id)), galerias = [];

  /** A aresta da fachada: a mais comprida entre as que olham para f+. Devolve o eixo próprio dela no mundo (s ao longo, f para fora). */
  function fachada(q) {
    let m = null; arestas(q.c, (a, u, n, L) => { const v = L * n[1]; if (n[1] > .5 && (!m || v > m.v)) m = { v, a, u, n, L }; });
    const [O, t, n] = eixo(q), M = (s, f) => no(O, t, n, s, f), D = v => [t[0] * v[0] + n[0] * v[1], t[1] * v[0] + n[1] * v[1]];
    return { O: M(m.a[0] + m.u[0] * m.L / 2, m.a[1] + m.u[1] * m.L / 2), t: D([-m.u[0], -m.u[1]]), n: D(m.n), L: m.L, a: m.a, u: m.u, nn: m.n };
  }
  /** Colisão do corpo em fatias, na direção da fachada, com o corredor da galeria livre. */
  function fatias(q, F, H, vao, fundo) {
    const [O, t, n] = eixo(q), ang = Math.atan2(F.t[1], F.t[0]);
    const c = q.c.map(p => { const w = no(O, t, n, p[0], p[1]), x = w[0] - F.O[0], z = w[1] - F.O[1]; return [x * F.t[0] + z * F.t[1], x * F.n[0] + z * F.n[1]]; });
    const s0 = Math.min(...c.map(p => p[0])), s1 = Math.max(...c.map(p => p[0])), cortes = new Set([s0, s1, -vao, vao]); for (let s = Math.ceil(s0 / 7) * 7; s < s1; s += 7) if (Math.abs(Math.abs(s) - vao) > 1.5) cortes.add(s);
    const S = [...cortes].sort((a, b) => a - b), l = [];
    for (let i = 1; i < S.length; i++) {
      const m = (S[i - 1] + S[i]) / 2, x = []; if (S[i] - S[i - 1] < .1) continue;
      c.forEach((p, k) => { const r = c[(k + 1) % c.length]; if (p[0] > m !== r[0] > m) x.push(p[1] + (r[1] - p[1]) * (m - p[0]) / (r[0] - p[0])); }); x.sort((a, b) => a - b);
      for (let k = 0; k + 1 < x.length; k += 2) {
        let [f0, f1] = [x[k], x[k + 1]]; if (Math.abs(m) < vao && f1 > -1) f1 = -fundo; if (f1 - f0 < .3) continue;
        const u = l[l.length - 1]; if (u && Math.abs(u[1] - S[i - 1]) < .01 && Math.abs(u[2] - f0) < .6 && Math.abs(u[3] - f1) < .6) { u[1] = S[i]; continue; }
        l.push([S[i - 1], S[i], f0, f1]);
      }
    }
    const caixas = l.map(([a, b, f0, f1]) => [...no(F.O, F.t, F.n, (a + b) / 2, (f0 + f1) / 2), (b - a) / 2, (f1 - f0) / 2, ang, q.y - 3, q.y + H]);
    caixas.push([...no(F.O, F.t, F.n, 0, -fundo / 2), vao, fundo / 2, ang, q.y + 7.2, q.y + H]);       // laje sobre a galeria
    return caixas;
  }

  // ---------------------------------------------------------------- shopping: painéis, faixa de cor, pórtico de vidro e galeria de lojas
  const LOJAS = [["MODA & CIA", "#7a2c4a"], ["CALÇADOS DO SUL", "#23314d"], ["LIVRARIA DA ILHA", "#5a3a22"], ["ÓTICA CENTRAL", "#1d5c6b"], ["CAFÉ DA MANHÃ", "#4a3223"], ["BRINQUEDOS", "#c2571a"], ["CELULARES", "#26282c"], ["PERFUMARIA", "#8a5a7c"], ["ESPORTES", "#1f5fa8"], ["JOIAS", "#3a3126"], ["CASA & DECORAÇÃO", "#5f6f4a"], ["SORVETES", "#c94f6d"]];
  function shopping(q, { H, parede, painel, cor, nome, fundo, tinta, vao = 8, claraboias = 6 }) {
    const F = fachada(q), ang = Math.atan2(F.t[1], F.t[0]), quiosques = []; for (let f = -14; f > -fundo + 14; f -= 13) quiosques.push(f);
    const caixas = fatias(q, F, H, vao, fundo); for (const f of quiosques) caixas.push([...no(F.O, F.t, F.n, 0, f), 1.5, 2.2, ang, q.y - 1, q.y + 2.3]);
    for (const s of [-vao - 3, vao + 3]) caixas.push([...no(F.O, F.t, F.n, s, 5.6), .5, .5, ang, q.y - 1, q.y + 8]);
    galerias.push({ q, F, vao, fundo });
    return { caixas, erguer(k) {
      const M = materiais(k), [O, t, n] = eixo(q), g = q.y, o = obra(k, O, t, n), daFrente = (a, b) => a === F.a;
      let ie = 0; q.c.forEach((a, i) => { if (a === F.a) ie = i; });
      // paredes: painéis alternados, embasamento, faixa de cor e platibanda; a fachada tem o vão da entrada
      arestas(q.c, (a, u, nn, L, i) => {
        const trechos = i === ie ? [[0, L / 2 - vao], [L / 2 + vao, L]] : [[0, L]];
        for (const [d0, d1] of trechos) {
          const m = Math.max(1, Math.round((d1 - d0) / 6)); for (let j = 0; j < m; j++) placa(o, M.clara, a, u, nn, d0 + (d1 - d0) * j / m, d0 + (d1 - d0) * (j + 1) / m, g - 9, g + H, 0, (i + j) % 2 ? parede : painel);
          placa(o, M.massa, a, u, nn, d0, d1, g - 9, g + .9, .12, 0x7d7970); if (nn[1] > .2 && d1 - d0 > 16) for (let d = d0 + 5; d < d1 - 7; d += 12) { placa(o, M.massa, a, u, nn, d - .2, d + 6.2, g + .8, g + 3.9, .1, ESC); placa(o, M.vidro, a, u, nn, d, d + 6, g + 1, g + 3.7, .13, VID); placa(o, M.luz, a, u, nn, d + .15, d + 5.85, g + 1.1, g + 3.6, .15, 0xffffff); }
        }
        if (i === ie) placa(o, M.clara, a, u, nn, L / 2 - vao, L / 2 + vao, g + 7, g + H, 0, painel);
      });
      o.friso(M.clara, q.c, g + H - 2.3, g + H - 1.5, .14, cor); o.friso(M.clara, q.c, g + H, g + H + .5, .3, BRANCO, undefined, -.5); o.tampa(M.massa, q.c, g + H, 1, 0x8f9092);
      acende(o.fim());

      // ---- entrada e galeria, no eixo da fachada
      const e = obra(k, F.O, F.t, F.n), V = vao, top = H + 3.2, UV = [[0, 0], [1, 0], [1, 1], [0, 1]], piso = g + .1;
      for (const s of [-1, 1]) { e.caixa(M.clara, Math.min(s * (V + .1), s * (V + 5.5)), Math.max(s * (V + .1), s * (V + 5.5)), g - 1, g + top, 0, 1.6, cor); e.tubo(M.clara, s * (V + 3), 5.6, .42, g - 1, g + 5.6, BRANCO, 16); }
      e.caixa(M.clara, -V - .1, V + .1, g + top - 3.6, g + top, .1, 1.4, cor); e.caixa(M.clara, -V - 4.4, V + 4.4, g + 5.6, g + 6.1, 0, 6.6, BRANCO); e.face(M.luz, [[-V - 3, g + 5.58, 1.8], [V + 3, g + 5.58, 1.8], [V + 3, g + 5.58, 2.4], [-V - 3, g + 5.58, 2.4]], [0, -1, 0], 0xffffff);
      e.face(M.vidro, [[-V, g + 6.1, .3], [V, g + 6.1, .3], [V, g + top - 3.6, .3], [-V, g + top - 3.6, .3]], [0, 0, 1], VID); for (let s = -V; s <= V + .1; s += V / 4) e.caixa(M.chapa, s - .05, s + .05, g + 6.1, g + top - 3.6, .3, .44, 0xd9dddd);
      // portas de correr abertas
      for (const s of [-V, -V / 2, V / 2 - 2.1, V - 2.1]) { e.face(M.vidro, [[s, piso, .12], [s + 2.1, piso, .12], [s + 2.1, piso + 3, .12], [s, piso + 3, .12]], [0, 0, 1], 0x7fa9b0); } e.caixa(M.chapa, -V, V, piso + 3, piso + 3.16, 0, .24, ESC);
      letreiro(k, e, nome, 0, 1.44, g + top - 3.3, g + top - .4, V * 1.9, "#" + cor.toString(16).padStart(6, "0"), tinta);
      e.caixa(M.massa, -V - 5, V + 5, g - 1, g + .06, 0, 9, 0xb9b3a6);
      const sala = new k.T.BasicMaterial({ vertexColors: true }); sala.nomeParte = "sala";       // a galeria tem luz própria, de dia e de noite
      // piso brilhante em placas, forro com sancas de luz e claraboia
      const D = fundo, nf = Math.round(D / 4); for (let i = 0; i < nf; i++) for (let j = 0; j < 4; j++) { const a = -V + j * V / 2, f = -D + i * D / nf; e.face(sala, [[a, piso, f], [a + V / 2, piso, f], [a + V / 2, piso, f + D / nf], [a, piso, f + D / nf]], [0, 1, 0], j === 0 || j === 3 ? 0x9f9684 : (i + j) % 2 ? 0xc4bcab : 0xd3cdbf); }
      e.face(sala, [[-V, g + 7.2, -D], [V, g + 7.2, -D], [V, g + 7.2, 0], [-V, g + 7.2, 0]], [0, -1, 0], 0xe9e5da);
      const lamp = new k.T.BasicMaterial({ color: 0xfff3da }); lamp.nomeParte = "sanca"; for (let f = -5; f > -D + 4; f -= 6) for (const s of [-V + 1, 0, V - 1]) e.face(lamp, [[s - .3, g + 7.16, f - 1.6], [s + .3, g + 7.16, f - 1.6], [s + .3, g + 7.16, f + 1.6], [s - .3, g + 7.16, f + 1.6]], [0, -1, 0], 0xffffff);
      // lojas dos dois lados, com vitrine iluminada, e a praça de alimentação no fundo
      const nl = Math.floor((D - 3) / 9), placas = new Map(), dentro = new k.T.BasicMaterial({ color: 0xe9d9bd }); dentro.nomeParte = "sanca";
      const placaDe = r => placas.get(r) ?? placas.set(r, texto(k, [LOJAS[r][0]], LOJAS[r][1], "#fff6e0", 512, 64, "Arial,sans-serif")).get(r);
      for (let i = 0; i < nl; i++) for (const s of [-1, 1]) {
        const f = -2 - i * 9, x = s * (V - .02), r = (i * 2 + (s > 0) + q.id.length) % LOJAS.length, par = (y0, y1, a, b, d = 0) => [[x - s * d, y0, a], [x - s * d, y0, b], [x - s * d, y1, b], [x - s * d, y1, a]];
        e.face(sala, par(piso, g + 7.2, f - 9, f), [-s, 0, 0], i % 2 ? 0xc9c1af : 0xbdb4a1); e.face(dentro, par(piso + .3, piso + 3.4, f - 8.4, f - .6, .03), [-s, 0, 0], 0xffffff);
        // manequins e prateleiras em silhueta, atrás do vidro
        for (let j = 0; j < 5; j++) { const a = f - 1.4 - j * 1.55, cr = [0x9c4a55, 0x3f6e8c, 0xd9a23c, 0x5f7f5a, 0x4a4b52][(j + i + r) % 5]; if ((r + j) % 3) { e.face(sala, par(piso + .9, piso + 1.75, a - .27, a + .27, .05), [-s, 0, 0], cr); e.face(sala, par(piso + .3, piso + .9, a - .16, a + .16, .05), [-s, 0, 0], ESC); e.face(sala, par(piso + 1.8, piso + 2.05, a - .1, a + .1, .05), [-s, 0, 0], 0xcaa68a); } else for (let w = 0; w < 4; w++) e.face(sala, par(piso + .6 + w * .62, piso + .95 + w * .62, a - .6, a + .6, .05), [-s, 0, 0], [cr, 0xe8e2d2, 0x7a5a3c][w % 3]); }
        e.face(M.chapa, par(piso + 3.4, piso + 3.52, f - 8.6, f - .4, .1), [-s, 0, 0], ESC); for (const a of [f - .5, f - 3.4, f - 5.6, f - 8.5]) e.caixa(M.chapa, Math.min(x, x - s * .12), Math.max(x, x - s * .12), piso, piso + 3.45, a - .05, a + .05, 0x5c6064);
        const y0 = piso + 3.6, y1 = piso + 4.55, a = f - 7.4, b = f - 1.6; const [p0, p1] = s > 0 ? [a, b] : [b, a], xp = x - s * .08; e.face(placaDe(r), [[xp, y0, p0], [xp, y0, p1], [xp, y1, p1], [xp, y1, p0]], [-s, 0, 0], 0xffffff, UV);
      }
      e.face(sala, [[-V, piso, -D + .05], [V, piso, -D + .05], [V, g + 7.2, -D + .05], [-V, g + 7.2, -D + .05]], [0, 0, 1], 0xcfc4ae); e.caixa(sala, -V + .4, V - .4, piso, piso + 1.1, -D + 1.4, -D + 2, 0x7a4a2c); e.caixa(M.chapa, -V + .3, V - .3, piso + 1.1, piso + 1.18, -D + 1.2, -D + 2.1, ESC); letreiro(k, e, ["PRAÇA DE ALIMENTAÇÃO"], 0, -D + .12, piso + 3.6, piso + 4.7, V * 1.5, "#2b2d31", "#f3c96b");
      for (let s = -V + 1.2; s < V - 1; s += 2.6) e.face(dentro, [[s, piso + 1.9, -D + .1], [s + 2, piso + 1.9, -D + .1], [s + 2, piso + 3.1, -D + .1], [s, piso + 3.1, -D + .1]], [0, 0, 1], 0xffffff);
      quiosques.forEach((f, i) => { if (i % 2) { e.caixa(sala, -1.4, 1.4, piso, piso + .55, f - 2.1, f + 2.1, 0x8a8578); for (const d of [-1.3, 0, 1.3]) e.tubo(sala, 0, f + d, .7, piso + .5, piso + 1.9, 0x3f6e35, 8, .1); for (const s of [-1.5, 1.05]) e.caixa(sala, s, s + .45, piso + .36, piso + .46, f - 1.8, f + 1.8, 0x9a6a3e); } else { e.caixa(sala, -1.4, 1.4, piso, piso + 1.05, f - 2.1, f + 2.1, cor); e.caixa(M.chapa, -1.5, 1.5, piso + 1.05, piso + 1.13, f - 2.2, f + 2.2, BRANCO); for (const s of [-1.3, 1.3]) for (const d of [-2, 2]) e.tubo(M.chapa, s, f + d, .04, piso + 1.1, piso + 2.3, 0xd9dddd, 6); e.caixa(sala, -1.6, 1.6, piso + 2.3, piso + 2.6, f - 2.3, f + 2.3, BRANCO); } });
      // cobertura: claraboias e máquinas de ar
      for (let i = 0; i < claraboias; i++) { const f = -12 - i * 11; if (f < -D - 25) break; e.tubo(M.vidro, 0, f, 3.2, g + H, g + H + 1.9, 0x6fa6ae, 4, .1); for (const s of [-1, 1]) if (F.L > 90) { const a = s * (18 + (i * 7) % 20); e.caixa(M.chapa, a - 2, a + 2, g + H, g + H + 1.7, f - 1.5, f + 1.5, 0x9ea4a7); } }
      acende(e.fim());
    } };
  }

  // ---------------------------------------------------------------- bloco moderno: fitas de janela, térreo de vidro e nome na testeira
  const inteiro = (q, y0, y1) => fatias(q, fachada(q), y1, 0, 0).slice(0, -1);
  function bloco(q, { andares, pe = 3.7, parede, detalhe, nome, fundo, tinta, cruz, montantes }) {
    const H = andares * pe, F = fachada(q);
    return { caixas: inteiro(q, -3, H + 1), erguer(k) {
      const M = materiais(k), [O, t, n] = eixo(q), o = obra(k, O, t, n), g = q.y, acesas = [];
      o.faixa(M.clara, q.c, g - 3, g + H, 0, parede); o.friso(M.massa, q.c, g - 3, g + .5, .1, 0x7d7970);
      arestas(q.c, (a, u, nn, L, i) => {
        if (L < 2) return;
        for (let w = 0; w < andares; w++) {
          const y = g + w * pe, y0 = w ? y + 1 : y + .4, y1 = y + (w ? 2.7 : 3.2); placa(o, M.vidro, a, u, nn, .7, L - .7, y0, y1, .06, w ? VIDE : VID);
          placa(o, M.clara, a, u, nn, .4, L - .4, y1, y1 + .28, .3, detalhe); o.face(M.clara, [[a[0] + u[0] * .4, y1, a[1] + u[1] * .4], [a[0] + u[0] * (L - .4), y1, a[1] + u[1] * (L - .4)], [a[0] + u[0] * (L - .4) + nn[0] * .3, y1, a[1] + u[1] * (L - .4) + nn[1] * .3], [a[0] + u[0] * .4 + nn[0] * .3, y1, a[1] + u[1] * .4 + nn[1] * .3]], [0, -1, 0], detalhe);
          const m = Math.max(1, Math.round((L - 1.4) / 1.9)); for (let j = 0; j <= m; j++) { const d = .7 + (L - 1.4) * j / m; barra(o, M.chapa, a, u, nn, d, .05, y0, y1, .12, 0xc9cfcf); if (j < m && (j * 5 + w * 3 + i * 7) % 7 < 3) acesas.push(() => placa(o, M.luz, a, u, nn, d + .1, d + (L - 1.4) / m - .1, y0 + .05, y1 - .05, .09, 0xffffff)); }
        }
        if (montantes) for (let d = 0; d <= L + .1; d += L / Math.max(1, Math.round(L / 7.6))) barra(o, M.clara, a, u, nn, Math.min(L, d), .4, g - 1, g + H, .55, detalhe);
      });
      o.friso(M.clara, q.c, g + H, g + H + 1, .25, detalhe, undefined, -.3); o.tampa(M.massa, q.c, g + H + .1, 1, 0x8f9092);
      { const [cs, cf] = q.c.reduce((s, p) => [s[0] + p[0] / q.c.length, s[1] + p[1] / q.c.length], [0, 0]); o.caixa(M.clara, cs - 5, cs + 5, g + H, g + H + 3.4, cf - 3, cf + 3, parede); o.tubo(M.massa, cs + 9, cf, 1.7, g + H, g + H + 2.6, 0x4a7ba8, 14); }
      acesas.forEach(f => f()); acende(o.fim());
      // entrada: marquise com pilares, nome em cima e cruz
      const e = obra(k, F.O, F.t, F.n), w = Math.min(9, F.L / 2 - .6);
      e.caixa(M.clara, -w, w, g + 3.6, g + 4.2, 0, 7, detalhe); for (const s of [-w + .6, w - .6]) e.tubo(M.clara, s, 6.2, .28, g - 1, g + 3.6, BRANCO, 12); e.caixa(M.massa, -w - 1, w + 1, g - 1, g + .08, 0, 8, 0xb9b3a6); e.face(M.luz, [[-w + 1, g + 3.58, 2], [w - 1, g + 3.58, 2], [w - 1, g + 3.58, 2.5], [-w + 1, g + 3.58, 2.5]], [0, -1, 0], 0xffffff);
      letreiro(k, e, nome, 0, 7.04, g + 4.2, g + 4.2 + (nome.length > 1 ? 2.3 : 1.5), w * 1.9, fundo, tinta);
      if (cruz) for (const [a, b, c, d] of [[-.55, .55, 0, 3.6], [-1.8, 1.8, 1.25, 2.35]]) e.caixa(M.clara, a, b, g + H - 5.2 + c, g + H - 5.2 + d, .1, .5, cruz);
      acende(e.fim());
    } };
  }

  // ---------------------------------------------------------------- Prefeitura de São José: vidro espelhado em curva, moldura vermelha e marquise com o nome
  function prefeitura(q) {
    const H = 18.5, F = fachada(q);
    // a parte curva: os trechos curtos em volta do canto que olha para a avenida
    const curva = (a, u, nn, L) => { const [O, t, n] = eixo(q), w = t[0] * nn[0] + n[0] * nn[1], m = no(O, t, n, a[0] + u[0] * L / 2, a[1] + u[1] * L / 2); return w > .35 && Math.hypot(m[0] + 7781, m[1] - 1176) < 21; };
    return { caixas: inteiro(q, -3, H + 1), erguer(k) {
      const M = materiais(k), [O, t, n] = eixo(q), o = obra(k, O, t, n), g = q.y, VERM = 0xb23a2e, acesas = []; let porta = null;
      arestas(q.c, (a, u, nn, L, i) => {
        const deVidro = curva(a, u, nn, L);
        placa(o, deVidro ? M.vidro : M.clara, a, u, nn, 0, L, g - 3, g + H, 0, deVidro ? 0x33505e : VERM);
        if (deVidro) { const m = Math.max(1, Math.round(L / 1.6)); for (let j = 0; j <= m; j++) barra(o, M.chapa, a, u, nn, L * j / m, .035, g, g + H, .08, 0x8fa0a6); for (let y = 1.8; y < H; y += 1.8) placa(o, M.chapa, a, u, nn, 0, L, g + y, g + y + .07, .08, 0x8fa0a6); if (!porta || L > porta.L) porta = { a, u, nn, L }; }
        else if (L > 5) for (let w = 0; w < 5; w++) { const m = Math.floor((L - 1) / 2.8), p = (L - 1) / m; for (let j = 0; j < m; j++) { const d = .5 + (j + .5) * p; placa(o, M.clara, a, u, nn, d - 1.05, d + 1.05, g + w * 3.6 + .9, g + w * 3.6 + 2.9, .06, 0xd9cdb4); placa(o, M.vidro, a, u, nn, d - .9, d + .9, g + w * 3.6 + 1.05, g + w * 3.6 + 2.75, .09, VIDE); if ((j * 3 + w * 5 + i) % 4 === 0) acesas.push(() => placa(o, M.luz, a, u, nn, d - .88, d + .88, g + w * 3.6 + 1.07, g + w * 3.6 + 2.73, .1, 0xffffff)); } }
      });
      o.friso(M.clara, q.c, g + H - .2, g + H + 1.3, .5, VERM, undefined, -.5); o.tampa(M.massa, q.c, g + H, 1, 0xa39e93); acesas.forEach(f => f());
      acende(o.fim());
      if (!porta) return;
      const c = [porta.a[0] + porta.u[0] * porta.L / 2, porta.a[1] + porta.u[1] * porta.L / 2], D = v => [t[0] * v[0] + n[0] * v[1], t[1] * v[0] + n[1] * v[1]], W = Math.min(9, Math.max(6, porta.L * .45)), e = obra(k, no(O, t, n, c[0], c[1]), D([-porta.u[0], -porta.u[1]]), D(porta.nn));
      e.caixa(M.clara, -W, W, g + 4.4, g + 5.6, 0, 6, 0xe3ddd0); for (const s of [-W + .5, W - .5]) { e.caixa(M.clara, s - .35, s + .35, g - 1, g + 4.4, 4.8, 5.5, 0xe3ddd0); cano(e, M.chapa, [s, g + 5.6, 5.6], [s * .8, g + 11, .2], .08, .08, ESC, 6); }
      letreiro(k, e, ["PREFEITURA MUNICIPAL DE SÃO JOSÉ"], 0, 6.03, g + 4.5, g + 5.5, W * 1.9, "#e3ddd0", "#2b2d31");
      for (let i = 0; i < 4; i++) e.caixa(M.massa, -W - 1 + i * .1, W + 1 - i * .1, g - 1, g + .1 + i * .14, 0, 8 - i * .5, CONC);
      [[0x1f8a3b, -3], [0xc22c2c, 0], [0xb23a2e, 3]].forEach(([cor, d]) => { const s = -W - 7 + d; cano(e, M.chapa, [s, g, 9], [s, g + 10, 9], .07, .05, 0xd9dcdd, 6); for (const z of [-1, 1]) e.face(M.massa, [[s, g + 8.2, 9 + z * .01], [s + 2.2, g + 8, 9 + z * .01], [s + 2.2, g + 9.5, 9 + z * .01], [s, g + 9.7, 9 + z * .01]], [0, 0, z], cor); });
      acende(e.fim());
    } };
  }

  // ---------------------------------------------------------------- restaurante de praia: madeira, palha e varanda aberta com mesas
  function restaurante(q, nome) {
    const L = q.hl, W = q.hw, va = Math.min(6, W * .9), mesas = []; for (let s = -L + 2.4; s < L - 1.5; s += 3.6) mesas.push([s, W - va / 2 + .4]);
    return { caixas: [caixa(q, -L, L, -W, W - va, -2, 3.4), ...mesas.map(([s, f]) => caixa(q, s - .7, s + .7, f - .7, f + .7, -1, .85))], erguer(k) {
      const M = materiais(k), [O, t, n] = eixo(q), o = obra(k, O, t, n), g = q.y, MAD = 0x8a5f3a, MADE = 0x5f4128, PALHA = 0xa98a52;
      o.caixa(M.clara, -L, L, g - 2, g + 3, -W, W - va, 0xe9dfc6); o.caixa(M.massa, -L - .3, L + .3, g - 2, g + .16, -W, W + .4, MAD); for (let s = -L; s < L; s += 1.2) o.face(M.massa, [[s, g + .17, W - va], [s + .06, g + .17, W - va], [s + .06, g + .17, W + .4], [s, g + .17, W + .4]], [0, 1, 0], MADE);
      for (let s = -L + .2; s <= L; s += (L * 2 - .4) / Math.max(2, Math.round(L / 2))) for (const f of [W, W - va]) o.tubo(M.massa, s, f, .13, g, g + (f === W ? 2.7 : 3.1), MADE, 8);
      // balcão e portas na parede do salão
      const fp = W - va + .04; o.caixa(M.massa, -L * .5, L * .5, g + .16, g + 1.2, fp, fp + .5, MAD); o.face(M.luz, [[-L * .48, g + 1.3, fp], [L * .48, g + 1.3, fp], [L * .48, g + 2.4, fp], [-L * .48, g + 2.4, fp]], [0, 0, 1], 0xffffff); o.face(M.massa, [[-L * .5, g + 1.2, fp - .02], [L * .5, g + 1.2, fp - .02], [L * .5, g + 2.5, fp - .02], [-L * .5, g + 2.5, fp - .02]], [0, 0, 1], 0x3b2a1c);
      for (const s of [-L * .78, L * .78]) o.face(M.massa, [[s - .5, g + .16, fp], [s + .5, g + .16, fp], [s + .5, g + 2.3, fp], [s - .5, g + 2.3, fp]], [0, 0, 1], 0x2f6b74);
      // telhado de palha em quatro águas, com camadas
      const y0 = g + 2.7, alto = Math.min(3.4, W * .55), N = 6; for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N, r = (x, y) => { const d = x * (W + .3); return [[-L - .9 + d, y, -W - .8 + d * .98], [L + .9 - d, y, -W - .8 + d * .98], [L + .9 - d, y, W + 1.1 - d], [-L - .9 + d, y, W + 1.1 - d]]; }, p = r(a, y0 + alto * a - (i ? .12 : .2)), w = r(b, y0 + alto * b); [[0, 1, 0, -1], [1, 2, 1, 0], [2, 3, 0, 1], [3, 0, -1, 0]].forEach(([u, v, ns, nf]) => { o.face(M.massa, [p[u], p[v], w[v], w[u]], [ns, 1.2, nf], i % 2 ? PALHA : 0x9b7d48); o.face(M.massa, [p[u], p[v], w[v], w[u]].map(z => [z[0], z[1] - .08, z[2]]), [-ns, -1.2, -nf], 0x6f5733); }); }
      for (const [s, f] of mesas) { o.tubo(M.massa, s, f, .06, g + .16, g + .85, MADE, 6); o.tubo(M.massa, s, f, .62, g + .85, g + .91, MAD, 12); for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { o.caixa(M.massa, s + a - .2, s + a + .2, g + .55, g + .6, f + b - .2, f + b + .2, MAD); o.tubo(M.massa, s + a, f + b, .05, g + .16, g + .56, MADE, 5); } }
      letreiro(k, o, [nome], 0, W + 1.13, g + 2.35, g + 3.05, Math.min(8, L * 1.1), "#5f4128", "#f3e3b8");
      acende(o.fim());
    } };
  }

  // ---------------------------------------------------------------- registro
  const FEITOS = {
    "sj-itaguacu": ["Shopping Itaguaçu", q => shopping(q, { H: 11.5, parede: 0xe6ddc8, painel: 0xefe8d8, cor: 0x1f4a78, nome: ["SHOPPING ITAGUAÇU"], fundo: 62, tinta: "#ffffff" })],
    "sj-continente": ["Continente Shopping", q => shopping(q, { H: 15, parede: 0xe3e4e1, painel: 0xeff0ed, cor: 0x3a4148, nome: ["CONTINENTE SHOPPING"], fundo: 72, tinta: "#f3c96b", vao: 10, claraboias: 8 })],
    "sj-mundocar": ["Mundo Car Mais Shopping", q => shopping(q, { H: 11, parede: 0xdedfdd, painel: 0xeeeeec, cor: 0xa62a26, nome: ["MUNDO CAR MAIS"], fundo: 46, tinta: "#ffffff" })],
    "sj-prefeitura": ["Prefeitura Municipal de São José", prefeitura],
    "sj-unimed": ["Hospital Unimed Grande Florianópolis", q => bloco(q, { andares: 7, parede: 0xf0f1ee, detalhe: 0xdfe5df, nome: ["HOSPITAL UNIMED"], fundo: "#0b6b48", tinta: "#ffffff", cruz: 0x0b8a5c })],
    "sj-regional": ["Hospital Regional de São José", q => bloco(q, { andares: 6, pe: 3.6, parede: 0xd9d6cc, detalhe: 0xbdb9ae, nome: ["HOSPITAL REGIONAL DE SÃO JOSÉ", "DR. HOMERO DE MIRANDA GOMES"], fundo: "#f1efe8", tinta: "#1f4a78", cruz: 0xb23a2e, montantes: true })],
    "ic-restaurante-1": ["Restaurante da Ilha do Campeche", q => restaurante(q, "RESTAURANTE DA ILHA")],
    "ic-restaurante-2": ["Rancho do Pescador · Ilha do Campeche", q => restaurante(q, "RANCHO DO PESCADOR")],
    "ic-apoio": ["Apoio aos visitantes · Ilha do Campeche", q => restaurante(q, "VISITANTES E TRILHAS")],
  };
  for (const q of lista) { const f = FEITOS[q.id]; if (!f) continue; const m = f[1](q); por({ nome: f[0], x: q.x, z: q.z, erguer: m.erguer, pontos: [], caixas: m.caixas }); }
  // a placa genérica de loja não entra por cima das fachadas próprias
  const TEM = /^(Shopping Itaguaçu|Continente Shopping|Mundo Car Mais|Prefeitura Municipal de São José|Hospital Unimed Grande|Hospital Doutor Homero)/;
  const t = setInterval(() => { const l = window.MTAIlhaLugares?.lista; if (!l?.length) return; clearInterval(t); for (const q of l) if (TEM.test(q.nome) && lista.some(r => Math.hypot(r.x + window.MTAIlha.OX - q.x, r.z - q.z) < 220)) q.fachada = true; }, 400);

  // ---------------------------------------------------------------- movimento nas galerias: um só grupo de pessoas, que serve à galeria mais próxima
  const N = 14, turma = []; let onde = null, antes = 0;
  const sorte = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  function chegarGente(G) {
    onde = G; const world = window.MTACidadeKit?.world, d = window.__mtaDebug; if (!world?.makePerson) { onde = null; return; }
    for (let i = 0; i < N; i++) {
      const u = turma[i] ??= { a: world.makePerson(91000 + i * 37, { prop: true, hat: null }) }, lado = i % 2 ? 1 : -1;
      Object.assign(u, { s: lado * (2.6 + sorte(i, 1) * (G.vao - 4.4)), f: -4 - sorte(i, 2) * (G.fundo - 9), dir: sorte(i, 3) < .5 ? 1 : -1, v: .8 + sorte(i, 4) * .6, pausa: 0, t: sorte(i, 5) * 9 });
      if (!u.a.root.parent) d.scene.add(u.a.root); u.a.root.visible = true;
    }
  }
  function andar(agora) {
    requestAnimationFrame(andar);
    const d = window.__mtaDebug, dt = Math.min(.05, (agora - antes) / 1000); antes = agora;
    if (!d || d.state !== "play" || !window.MTAIlha) return;
    const p = d.player.pos, OX = window.MTAIlha.OX, dist = G => Math.hypot(p.x - OX - G.F.O[0] + G.F.n[0] * G.fundo / 2, p.z - G.F.O[1] + G.F.n[1] * G.fundo / 2);
    if (onde && dist(onde) > 130) { for (const u of turma) u.a.root.visible = false; onde = null; }
    if (!onde) { const G = p.x > 1e4 && galerias.find(G => dist(G) < 100); if (G) chegarGente(G); if (!onde) return; }
    const { F, q, fundo } = onde, noite = d.hours < 9 || d.hours > 22;
    turma.forEach((u, i) => {
      u.a.root.visible = !noite || i < 2; if (!u.a.root.visible) return;
      u.t -= dt; if (u.t < 0) { u.pausa = u.pausa ? 0 : 1; u.t = u.pausa ? 2 + sorte(i, agora | 0) * 5 : 5 + sorte(i, agora | 0) * 9; }     // para diante de uma vitrine
      if (!u.pausa) { u.f += u.dir * u.v * dt; if (u.f > -3) u.dir = -1; if (u.f < -fundo + 5) u.dir = 1; }
      const [x, z] = no(F.O, F.t, F.n, u.s, u.f), l = Math.sign(u.s), vx = u.pausa ? F.t[0] * l : F.n[0] * u.dir, vz = u.pausa ? F.t[1] * l : F.n[1] * u.dir;
      u.a.root.position.set(x + OX, q.y + .1, z); u.a.root.rotation.y = Math.atan2(vx, vz); u.a.pose(dt, u.pausa ? { mode: "idle", speed: 0 } : { mode: "walk", speed: u.v });
    });
  }
  requestAnimationFrame(andar);
  return Object.freeze({ lista, galerias, turma });
})();
