/* Manezinho GTA — Ilha real (manezinhogta.html?ilha).
   Florianópolis em tamanho 1:1, carregada em ladrilhos de 500 m ao redor do jogador.
   Dados: assets/manezinho/ilha/ (scripts/manezinho/ilha/gerar_ladrilhos.py).
   A ilha fica em x > 10000. O bundle consulta este módulo só quando x passa desse limite, então
   sem ?ilha nada muda. O que o mapa antigo fazia pelo jogo (GPS, hospital, vagas) está em ilha-mundo.js.
   © OpenStreetMap contributors (ODbL), Prefeitura de Florianópolis, SIGSC, Copernicus, Google Open Buildings 2.5D Temporal (CC BY 4.0, alterado). */
window.MTAIlha = (() => {
  "use strict";
  const D = window.MTAIlhaDados, V = window.MTAIlhaVisual;
  if (!D || !V) return undefined;
  const OX = 32000, LIMITE = 10000, LADO = D.lado, PASSO = D.passo, N = LADO / PASSO + 1;
  const SOLO = .07;                       // o asfalto fica 7 cm acima da grade do relevo
  const RAIO = 1700, SOLTA = 2300;        // carrega até aqui; descarrega além
  const PERTO = 420, ARVORES = 520, CLASSE = 2, PINTURA = 380, DETALHE = 260, COLISAO = 700, PLACAS = 150;
  const MEIO_FIO = .1;                    // degrau da calçada
  const MS_QUADRO = 4;                    // orçamento de montagem por quadro
  const params = new URLSearchParams(location.search);
  const base = document.currentScript?.src.replace(/ilha-motor\.js.*$/, "ilha/") ?? "assets/manezinho/ilha/";
  const versao = document.querySelector("script[src*=\"ilha/grafo.js\"]")?.src.split("?")[1] ?? "";
  const existe = new Set(D.ladrilhos.map(([i, j]) => i + "_" + j));
  const tiles = new Map();                // chave → ladrilho
  const est = { baixados: 0, montados: 0, soltos: 0, msMax: 0, workerMs: 0, falhas: 0 };

  // ---------------------------------------------------------------- relevo
  // cada região (Centro, Norte, Sul…) tem sua altura geral; fora delas ainda é mar
  let regiao = D.regioes[0];
  function regiaoDe(x, z) {
    const r = regiao;
    if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return r;
    const nova = D.regioes.find(q => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1);
    if (nova) regiao = nova;
    return nova;
  }
  function grossa(x, z) {
    const r = regiaoDe(x, z);
    if (!r) return -10;
    const [gx, gz, gp, gh] = r.grosso;
    let u = (x - r.x0) / gp, v = (z - r.z0) / gp;
    if (u < 0 || v < 0 || u > gx - 1 || v > gz - 1) return -10;
    const i = Math.min(gx - 2, u | 0), j = Math.min(gz - 2, v | 0);
    u -= i; v -= j;
    const k = j * gx + i;
    return ((gh[k] * (1 - u) + gh[k + 1] * u) * (1 - v) + (gh[k + gx] * (1 - u) + gh[k + gx + 1] * u) * v) / 5;
  }
  let ultT = null, ultI = NaN, ultJ = NaN;
  const terreos = window.MTAIlhaTerreos;
  function height(X, z) {
    const x = X - OX, i = Math.floor(x / LADO), j = Math.floor(z / LADO);
    if (i !== ultI || j !== ultJ) { ultI = i; ultJ = j; ultT = tiles.get(i + "_" + j) ?? null; }
    const h = ultT?.h, cal = ultT?.calcada;
    if (!h) return grossa(x, z) + SOLO;
    if (terreos?.abertos.length) { const p = terreos.piso(X, z); if (p !== null) return p; }
    let u = (x - i * LADO) / PASSO, v = (z - j * LADO) / PASSO;
    const a = Math.min(N - 2, u | 0), b = Math.min(N - 2, v | 0);
    const alto = cal && cal[(z - j * LADO | 0) * LADO + (x - i * LADO | 0)] ? SOLO + MEIO_FIO : SOLO;
    u -= a; v -= b;
    const k = b * N + a, h0 = h[k], h1 = h[k + 1], h2 = h[k + N], h3 = h[k + N + 1];
    return (u + v <= 1 ? h0 + (h1 - h0) * u + (h2 - h0) * v : h3 + (h2 - h3) * (1 - u) + (h1 - h3) * (1 - v)) * D.unid + alto;
  }
  function inside(X, z, m = 60) {
    const r = regiaoDe(X - OX, z);
    return Boolean(r) && X - OX > r.x0 + m && X - OX < r.x1 - m && z > r.z0 + m && z < r.z1 - m;
  }

  // ---------------------------------------------------------------- grafo de ruas
  // tipo: 0 via principal, 1 coletora, 2 rua de bairro, 3 acesso
  const ESTILO = [
    { st: "centro", speed: 15, walk: true }, { st: "centro", speed: 13, walk: true },
    { st: "centro", speed: 10, walk: true }, { st: "vila", speed: 6, walk: true }];
  const nos = D.nos.map(([x, z, h], k) => ({ id: "ilha" + k, x: x + OX, z, h, edges: [] }));
  const CEL = 150, celulas = new Map(), vizinhas = new Map();
  // na beirada do continente o relevo acaba: trecho que desce para fora do mapa não entra
  const ruas = D.trechos.filter(t => Math.min(D.nos[t[0]][2], D.nos[t[1]][2]) > -1).map(([a, b, w, tipo, mao, nome, ponte, faixas, meio], k) => {
    const e = { id: "i" + k, a: nos[a], b: nos[b], w, ...ESTILO[tipo], urban: true, sides: [], lamps: false,
      oneway: mao, name: D.nomes[nome] || "", bridge: Boolean(ponte), lanes: faixas, tipo, ilha: true };
    e.len = Math.hypot(e.b.x - e.a.x, e.b.z - e.a.z);
    e.dx = (e.b.x - e.a.x) / e.len;
    e.dz = (e.b.z - e.a.z) / e.len;
    // rua em curva: eixo real [x, z, distância acumulada de 0 a len]; o jogo continua medindo por e.len
    if (meio) {
      const q = [[e.a.x, e.a.z, 0]];
      for (let i = 0; i < meio.length; i += 2) q.push([meio[i] + OX, meio[i + 1], 0]);
      q.push([e.b.x, e.b.z, 0]);
      for (let i = 1; i < q.length; i++) q[i][2] = q[i - 1][2] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]);
      const f = e.len / q[q.length - 1][2];
      for (const p of q) p[2] *= f;
      e.eixo = q;
    }
    e.a.edges.push(e);
    e.b.edges.push(e);
    const n = Math.ceil(e.len / 60), vistas = new Set();
    for (let i = 0; i <= n; i++) {
      const c = Math.floor((e.a.x + (e.b.x - e.a.x) * i / n) / CEL) + "," + Math.floor((e.a.z + (e.b.z - e.a.z) * i / n) / CEL);
      if (vistas.has(c)) continue;
      vistas.add(c);
      if (!celulas.has(c)) celulas.set(c, []);
      celulas.get(c).push(e);
    }
    return e;
  });
  /** Ponto e direção do eixo a `s` metros do nó a: [x, z, dx, dz]. */
  function noEixo(e, s) {
    const q = e.eixo;
    if (!q) return [e.a.x + e.dx * s, e.a.z + e.dz * s, e.dx, e.dz];
    let k = 1;
    while (k < q.length - 1 && q[k][2] < s) k++;
    const a = q[k - 1], b = q[k], f = (s - a[2]) / (b[2] - a[2] || 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, (b[0] - a[0]) / l, (b[1] - a[1]) / l];
  }
  /** Posição na faixa, no sentido `dir`, a `s` metros do começo e `lado` do eixo (o jogo chama no lugar da conta em linha reta). */
  function faixa(e, dir, s, lado) {
    const [x, z, dx, dz] = noEixo(e, dir > 0 ? s : e.len - s), l = dir > 0 ? lado : -lado;
    return { x: x - dz * l, z: z + dx * l };
  }
  /** Ponto do eixo mais perto de (X, z): { d, s, x, z, dx, dz }. */
  function projetar(e, X, z) {
    const q = e.eixo ?? [[e.a.x, e.a.z, 0], [e.b.x, e.b.z, e.len]];
    let m = null;
    for (let k = 1; k < q.length; k++) {
      const a = q[k - 1], b = q[k], ux = b[0] - a[0], uz = b[1] - a[1], l = Math.hypot(ux, uz) || 1, f = Math.max(0, Math.min(1, ((X - a[0]) * ux + (z - a[1]) * uz) / (l * l)));
      const x = a[0] + ux * f, y = a[1] + uz * f, d = Math.hypot(X - x, z - y);
      if (!m || d < m.d) m = { d, s: a[2] + (b[2] - a[2]) * f, x, z: y, dx: ux / l, dz: uz / l };
    }
    return m;
  }
  /** Trechos a até ~2 células do ponto (mesmo papel da busca do jogo). */
  function near(X, z) {
    const i = Math.floor(X / CEL), j = Math.floor(z / CEL), chave = i + "," + j;
    let lista = vizinhas.get(chave);
    if (!lista) {
      const s = new Set();
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const e of celulas.get((i + a) + "," + (j + b)) ?? []) s.add(e);
      vizinhas.set(chave, lista = [...s]);
      if (vizinhas.size > 400) vizinhas.delete(vizinhas.keys().next().value);
    }
    return lista;
  }

  const marcos = D.marcos.map(([n, x, z, bairro]) => [n, x + OX, z, bairro]);
  /** Município do ponto: São José (limite oficial) ou Florianópolis. */
  const SJ = D.saoJose ?? [];
  function cidade(X, z) {
    const x = X - OX; if (x > -5400) return "Florianópolis";
    let d = false; for (let i = 0, j = SJ.length - 2; i < SJ.length; j = i, i += 2) if (SJ[i + 1] > z !== SJ[j + 1] > z && x < (SJ[j] - SJ[i]) * (z - SJ[i + 1]) / (SJ[j + 1] - SJ[i + 1]) + SJ[i]) d = !d;
    return d ? "São José" : "Florianópolis";
  }
  function zone(X, z, soBairro) {
    if (X < LIMITE) return null;
    if (X > OX + 7400 && X < OX + 8700 && z > 10200 && z < 11900) return "Ilha do Campeche";
    let nome = null, melhor = 130, vila = null, perto = 2500;
    for (const [n, x, y, bairro] of marcos) {
      const d = Math.hypot(X - x, z - y);
      if (d < melhor) { melhor = d; nome = n; }
      if (bairro && d * (bairro > 1 ? .55 : 1) < perto) { perto = d * (bairro > 1 ? .55 : 1); vila = n; }
    }
    return (soBairro ? null : nome) ?? vila ?? regiaoDe(X - OX, z)?.nome ?? cidade(X, z);
  }

  // radar em metros ao redor do jogador (contexto já centrado e girado)
  function radar(ctx, px, pz, escala) {
    ctx.save();
    ctx.scale(escala, escala);
    ctx.fillStyle = "#6f8f5c";
    for (const t of tiles.values()) if (t.montado && Math.abs(t.cx - px) < 800 && Math.abs(t.cz - pz) < 800) {
      ctx.fillStyle = "#6f8f5c";
      ctx.fillRect(t.x - px - .5, t.z - pz - .5, LADO + 1, LADO + 1);
    }
    const lista = near(px, pz);
    for (const [cor, extra] of [["rgba(40,40,40,.55)", 5], ["#f4f1e8", 1.5]]) {
      ctx.strokeStyle = cor;
      ctx.lineCap = "round";
      for (const e of lista) {
        ctx.lineWidth = e.w + extra;
        ctx.beginPath();
        ctx.moveTo(e.a.x - px, e.a.z - pz);
        if (e.eixo) for (const q of e.eixo) ctx.lineTo(q[0] - px, q[1] - pz);
        ctx.lineTo(e.b.x - px, e.b.z - pz);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------- worker: base64 → malhas
  function trabalhador() {
    const U = 1 / 30000, HU = self.HU;
    const conta = () => {
      const g = { p: [], n: [], c: [], uv: [], a: [], i: [], v: 0 };
      g.quad = (a, b, c, d, n, cor, uv, aux) => {
        for (const [k, q] of [a, b, c, d].entries()) {
          g.p.push(q[0], q[1], q[2]); g.n.push(n[0], n[1], n[2]); g.c.push(cor[0], cor[1], cor[2]);
          if (uv) g.uv.push(uv[k][0], uv[k][1]);
          if (aux) g.a.push(aux[0], aux[1], aux[2], aux[3]);
        }
        g.i.push(g.v, g.v + 1, g.v + 2, g.v, g.v + 2, g.v + 3);
        g.v += 4;
      };
      // polígono convexo plano, virado para o lado de "fora"
      g.face = (pts, fora, cor, uv, aux) => {
        const [a, b] = pts, c = pts[pts.length - 1], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
        if (Math.hypot(...n) < 1e-6) n = [...fora];        // canto repetido: normal nula vira tela preta
        const L = Math.hypot(...n) || 1, vira = n[0] * fora[0] + n[1] * fora[1] + n[2] * fora[2] < 0;
        n = n.map(q => (vira ? -q : q) / L);
        pts.forEach((q, k) => { g.p.push(q[0], q[1], q[2]); g.n.push(n[0], n[1], n[2]); g.c.push(cor[0], cor[1], cor[2]); g.uv.push(uv[k][0], uv[k][1]); g.a.push(aux[0], aux[1], aux[2], aux[3]); });
        for (let k = 1; k < pts.length - 1; k++) vira ? g.i.push(g.v, g.v + k + 1, g.v + k) : g.i.push(g.v, g.v + k, g.v + k + 1);
        g.v += pts.length;
      };
      return g;
    };
    const esfera = p => {
      const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
      for (let k = 0; k < p.length; k++) { const e = k % 3; if (p[k] < a[e]) a[e] = p[k]; if (p[k] > b[e]) b[e] = p[k]; }
      return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2];
    };
    const fecha = g => g.v ? { e: esfera(g.p), p: new Float32Array(g.p), n: new Int8Array(g.n.map(v => Math.round(v * 127))), c: new Uint8Array(g.c.map(v => Math.max(0, Math.min(255, Math.round(v * 255))))),
      uv: g.uv.length ? new Float32Array(g.uv) : null, a: g.a.length ? new Uint8Array(g.a) : null, i: g.v > 65535 ? new Uint32Array(g.i) : new Uint16Array(g.i) } : null;
    const lin = h => [16, 8, 0].map(s => { const v = (h >> s & 255) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });

    function relevo(h, N, passo) {
      const tam = (N - 1) * passo;
      const nivel = salto => {
        const m = (N - 1) / salto + 1, total = m * m + 4 * m, p = new Float32Array(total * 3), nn = new Int8Array(total * 3), uv = new Float32Array(total * 2);
        const vert = (k, a, b, dy) => {
          const x = a * salto, z = b * salto, y = h[z * N + x] * HU;
          p[k * 3] = x * passo; p[k * 3 + 1] = y - dy; p[k * 3 + 2] = z * passo;
          const e = h[z * N + Math.max(0, x - 1)], d = h[z * N + Math.min(N - 1, x + 1)], c = h[Math.max(0, z - 1) * N + x], f = h[Math.min(N - 1, z + 1) * N + x];
          let gx = (e - d) * HU / (passo * (x === 0 || x === N - 1 ? 1 : 2)), gz = (c - f) * HU / (passo * (z === 0 || z === N - 1 ? 1 : 2));
          const L = Math.hypot(gx, 1, gz);
          nn[k * 3] = gx / L * 127; nn[k * 3 + 1] = 127 / L; nn[k * 3 + 2] = gz / L * 127;
          uv[k * 2] = x * passo / tam; uv[k * 2 + 1] = z * passo / tam;
        };
        for (let b = 0; b < m; b++) for (let a = 0; a < m; a++) vert(b * m + a, a, b, 0);
        // saia: esconde a fresta entre níveis de detalhe vizinhos
        for (let a = 0; a < m; a++) { vert(m * m + a, a, 0, 4); vert(m * m + m + a, a, m - 1, 4); vert(m * m + 2 * m + a, 0, a, 4); vert(m * m + 3 * m + a, m - 1, a, 4); }
        return { e: esfera(p), p, n: nn, uv };
      };
      return [nivel(1), nivel(4)];
    }

    function vias(vi, vs, vy, vf, lado, altura, livres, riscos) {
      const chao = conta(), asfalto = conta(), pintura = conta(), passeio = conta(), fios = conta(), postes = [], alta = new Uint8Array(lado * lado);
      const LAJOTA = lin(0xd9d3c6), GUIA = lin(0xcfccc4), PE = lin(0xd8c9ae), BRANCO = [.72, .72, .69], AMARELO = lin(0xdca62c), CONC = [.98, .965, .92], BANCO = lin(0xa9a9a3), FIO = [.012, .012, .014], TINTA = [1, 1, 1], BASE = [0, 2, 0, 0], uvB = [[0, 1], [0, 1], [0, 1], [0, 1]];
      let o = 0;
      for (let r = 0; r < vi.length; r += 7) {
        const n = vi[r], tipo = vi[r + 1], faixas = vi[r + 2], mao = vi[r + 3] & 3, piso = vi[r + 3] >> 4, ponte = vi[r + 4], w = vi[r + 5] / 20, s0 = vi[r + 6];
        const X = k => vs[(o + k) * 4] * .05, Z = k => vs[(o + k) * 4 + 1] * .05, NX = k => vs[(o + k) * 4 + 2] * U, NZ = k => vs[(o + k) * 4 + 3] * U, F = k => vf[o + k];
        const Y = (k, l) => { const a = vy[(o + k) * 3] * HU, c = vy[(o + k) * 3 + 1] * HU, b = vy[(o + k) * 3 + 2] * HU; return l >= 0 ? c + (a - c) * l : c + (b - c) * -l; };
        const pt = (k, d, dy) => [X(k) + NX(k) * d, Y(k, d / w) + dy, Z(k) + NZ(k) * d];
        const entre = (k, f, d, dy) => { const a = pt(k, d, dy), b = pt(k + 1, d, dy); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; };
        const faixa = (g, k, d0, d1, dy, cor, uv, aux) => g.quad(pt(k, d0, dy), pt(k + 1, d0, dy), pt(k + 1, d1, dy), pt(k, d1, dy), [0, 1, 0], cor, uv, aux);
        const qual = r / 7 % 250, tira = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]], guX = [tipo, 1, qual, 0];
        const guia = tipo < 3 && piso < 2, comMao = mao ? faixas : faixas / 2;
        const uvR = d => (d + w) / (2 * w) * Math.max(1, faixas);
        const peso = k => (F(k) & 1 || k === 0 || k === n - 1) ? .25 : 1;
        const x0 = X(0), z0 = Z(0), semPilar = livres.some(q => x0 > q[0] && x0 < q[2] && z0 > q[1] && z0 < q[3]);
        let proxPilar = s0 + 12, s = s0, ultimo = null, prox = s0 + 9 + (s0 * 7) % 13;
        const blocoEm = k => {
          const tx = NZ(k), tz = -NX(k), nx = NX(k), nz = NZ(k);
          return (c, d, h, lt, a, ln, cor) => { // c: ponto no eixo; d: afastamento; lt, a, ln: tamanho ao longo, altura e através
            const x = c[0] + nx * d, z = c[2] + nz * d, y = c[1] + h, p = (i, j, q) => [x + tx * i * lt / 2 + nx * j * ln / 2, y + q, z + tz * i * lt / 2 + nz * j * ln / 2];
            for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const e = i ? p(i, -1, 0) : p(-1, j, 0), f = i ? p(i, 1, 0) : p(1, j, 0); chao.quad(e, f, [f[0], f[1] + a, f[2]], [e[0], e[1] + a, e[2]], [tx * i + nx * j, 0, tz * i + nz * j], cor, uvB, [0, 6, 0, 0]); }
            chao.quad(p(-1, -1, a), p(1, -1, a), p(1, 1, a), p(-1, 1, a), [0, 1, 0], cor, uvB, [0, 6, 0, 0]);
            };
        };
        // calçadão de pedestre do Centro: petit-pavé, postes de ferro com dois globos, floreiras e bancos ao longo do eixo
        const centro = (k, L, s) => {
          faixa(chao, k, w, -w, .075, TINTA, [[s, w * 2], [s + L, w * 2], [s + L, 0], [s, 0]], [Math.min(255, Math.round(w * 20)), 5, qual, 0]);
          if (w < 2.4 || F(k) & 1) return;
          const bloco = blocoEm(k), FER = [.05, .10, .08], tx = NZ(k), tz = -NX(k);
          for (let m = Math.ceil(s / 9); m * 9 < s + L; m++) {
            const c = entre(k, (m * 9 - s) / L, 0, .075), l = m % 4 < 2 ? 1 : -1, d = l * (w - 1.5);
            if (m % 2) { bloco(c, d, 0, .3, .5, .3, FER); bloco(c, d, .5, .13, 3.1, .13, FER); bloco(c, d, 3.35, 1.1, .07, .07, FER); for (const g of [-.5, .5]) { const e = [c[0] + tx * g, c[1], c[2] + tz * g]; bloco(e, d, 3.42, .3, .34, .3, [.86, .84, .74]); } }
            else { bloco(c, d, 0, 2.2, .5, .8, [.52, .50, .45]); bloco(c, d, .5, 2, .28, .6, [.13, .29, .07]); for (const g of [-.6, .1, .7]) { const e = [c[0] + tx * g, c[1], c[2] + tz * g]; bloco(e, d, .74, .28, .16, .28, [[.75, .10, .09], [.85, .6, .08], [.7, .2, .5]][(m + g * 3 | 0) % 3 < 0 ? 0 : Math.abs(m + (g * 3 | 0)) % 3]); } bloco(c, d - l * .85, .38, 1.9, .06, .42, [.40, .22, .10]); for (const g of [-.75, .75]) { const e = [c[0] + tx * g, c[1], c[2] + tz * g]; bloco(e, d - l * .85, 0, .08, .38, .36, FER); } }
          }
        };
        // calçadão de orla: paver, meio-fio dos dois lados, bancos virados para o mar, lixeiras e postes baixos (lado + é o mar)
        const calcadao = (k, L, s) => {
          faixa(chao, k, w, -w, .09, TINTA, [[s, w * 2], [s + L, w * 2], [s + L, 0], [s, 0]], [Math.min(255, Math.round(w * 20)), 3, qual, 0]);
          for (const l of [1, -1]) {
            const a = l * w, b = l * (w + .22), y = .2, nn = [NX(k) * l, 0, NZ(k) * l];
            faixa(chao, k, Math.max(a, b), Math.min(a, b), y, GUIA, uvB, BASE);
            const q = (d, inv, y0) => { const v = [pt(k, d, y0), pt(k + 1, d, y0), pt(k + 1, d, y), pt(k, d, y)]; chao.quad(...v, inv ? nn.map(t => -t) : nn, GUIA, uvB, BASE); };
            q(b, false, -.5); q(a, true, .05);
          }
          const bloco = blocoEm(k);
          const tx = NZ(k), tz = -NX(k);
          for (let m = Math.ceil(s / 13); m * 13 < s + L; m++) {   // mobiliário
            const c = entre(k, (m * 13 - s) / L, 0, .09), d = -w + .6, MAD = [.40, .22, .10], FER = [.09, .10, .11];
            if (m % 2) { for (const l of [-.65, .65]) { const e = [c[0] + tx * l, c[1], c[2] + tz * l]; bloco(e, d, 0, .08, .42, .45, BANCO); bloco(e, d - .22, .42, .06, .42, .06, FER); } for (const q of [-.16, 0, .16]) bloco(c, d + q, .42, 1.8, .05, .13, MAD); for (const q of [.56, .72]) bloco(c, d - .22, q, 1.8, .11, .04, MAD); }
            else if (m % 4) { bloco(c, d - .1, 0, .12, 5.2, .12, FER); bloco(c, d + .35, 5.1, .1, .07, 1, FER); bloco(c, d + .75, 5.02, .26, .1, .62, [.82, .80, .70]); }
            else bloco(c, d, 0, .42, .85, .42, [.12, .30, .22]);
          }
        };
        for (let k = 0; k < n - 1; k++) {
          const L = Math.hypot(X(k + 1) - X(k), Z(k + 1) - Z(k)), livre = !(F(k) & 1) && !(F(k + 1) & 1), reto = NX(k) * NX(k + 1) + NZ(k) * NZ(k + 1) > .8;
          if (tipo === 4 && piso === 5) { centro(k, L, s); s += L; continue; }
          if (tipo === 4 && piso === 4) { calcadao(k, L, s); s += L; continue; }
          if (tipo === 4) { const cic = piso === 3, u = [[s, w * 2], [s + L, w * 2], [s + L, 0], [s, 0]]; faixa(chao, k, w, -w, cic ? .075 : .06, piso === 2 ? PE : TINTA, u, [piso === 2 ? 0 : Math.round(w * 20), piso === 2 ? 2 : cic ? 4 : 3, qual, 0]); s += L; continue; }
          if ((guia && !(F(k) & 1 && F(k + 1) & 1)) || ponte) faixa(chao, k, w + 2, -w - 2, F(k) & 1 || F(k + 1) & 1 ? .02 : .05, LAJOTA, uvB, BASE);
          const q0 = peso(k), q1 = peso(k + 1), aux = [piso, Math.max(1, faixas), tipo, Math.min(255, Math.round(w * 10))];
          for (const [a, b] of [[w, 0], [0, -w]]) faixa(asfalto, k, a, b, .08, TINTA, [[uvR(a), q0], [uvR(a), q1], [uvR(b), q1], [uvR(b), q0]], aux);
          // calçada elevada com meio-fio
          if (guia && !ponte) for (const l of [1, -1]) {
            const bit = l > 0 ? 2 : 4;
            if (F(k) & bit || F(k + 1) & bit || !reto) continue;
            const a = l * w, b = l * (w + 2), topo = .07 + self.FIO, dentro = [-NX(k) * l, 0, -NZ(k) * l];
            const v = [pt(k, a + l * .16, topo), pt(k + 1, a + l * .16, topo), pt(k + 1, b, topo), pt(k, b, topo)], g = [pt(k, a, topo), pt(k + 1, a, topo), v[1], v[0]];
            const uvP = tira(s, s + L, .16, 2), uvG = tira(s, s + L, 0, .16), lado1 = [tipo, 0, (qual + (l > 0 ? 0 : 97)) % 250, 0];
            if (l > 0) { v.reverse(); g.reverse(); uvP.reverse(); uvG.reverse(); }
            passeio.quad(...v, [0, 1, 0], TINTA, uvP, lado1);
            passeio.quad(...g, [0, 1, 0], TINTA, uvG, guX);
            passeio.quad(pt(k, a, .02), pt(k + 1, a, .02), pt(k + 1, a, topo), pt(k, a, topo), dentro, GUIA, tira(s, s + L, 0, .1), guX);
            passeio.quad(pt(k, b, -.25), pt(k + 1, b, -.25), pt(k + 1, b, topo), pt(k, b, topo), dentro.map(q => -q), GUIA, tira(s, s + L, 0, .1), guX);
            for (let f = 0; f < 1; f += .4 / Math.max(.4, L)) for (let d = .35; d < 2; d += .5) { const e = entre(k, f, l * (w + d), 0), i = e[0] | 0, j = e[2] | 0; if (e[0] >= 0 && e[2] >= 0 && i < lado && j < lado) alta[j * lado + i] = 1; }
          }
          // pintura: eixo, faixas, bordos, travessia e retenção
          if (tipo < 3 && !piso && livre) {
            const meio = k % 2;
            if (!mao && w > 2.7) { if (tipo < 2) { faixa(pintura, k, .2, .09, .1, AMARELO); faixa(pintura, k, -.09, -.2, .1, AMARELO); } else if (meio) faixa(pintura, k, .06, -.06, .1, AMARELO); }
            if (meio && comMao > 1) for (let f = 1; f < faixas; f++) { const d = -w + 2 * w * f / faixas; if (Math.abs(d) > .4 || mao) faixa(pintura, k, d + .06, d - .06, .1, BRANCO); }
            if (tipo < 2 && w > 3) for (const d of [w - .28, -w + .28]) faixa(pintura, k, d + .06, d - .06, .1, BRANCO);
          }
          for (const [bit, f0, f1, ret] of [[8, 1 - 3.4 / L, 1 - .4 / L, 1 - 4.4 / L], [16, .4 / L, 3.4 / L, 4.4 / L]]) if (F(k) & bit && L > 4 && !piso) {
            for (let d = -w + .35; d < w - .5; d += .85) pintura.quad(entre(k, f0, d + .45, .105), entre(k, f1, d + .45, .105), entre(k, f1, d, .105), entre(k, f0, d, .105), [0, 1, 0], BRANCO);
            const [r0, r1] = ret < .5 ? [ret, ret + .35 / L] : [ret - .35 / L, ret], [d0, d1] = mao ? [w - .2, -w + .2] : bit === 8 ? [w - .2, .15] : [-.15, -w + .2];
            if (r0 > 0 && r1 < 1) pintura.quad(entre(k, r0, d0, .105), entre(k, r1, d0, .105), entre(k, r1, d1, .105), entre(k, r0, d1, .105), [0, 1, 0], BRANCO);
          }
          // postes de um lado só, com três fios
          if (tipo < 3 && !ponte) while (prox < s + L) {
            const f = (prox - s) / L; prox += 34;
            if (F(k) & 5 || F(k + 1) & 5) { ultimo = null; continue; }
            const e = entre(k, f, -w - .55, .05), px = NX(k), pz = NZ(k);
            postes.push(e[0], e[1], e[2], px, pz);
            const alto = [e[0], e[1] + 8.1, e[2]];
            if (ultimo) { const dx = alto[0] - ultimo[0], dz = alto[2] - ultimo[2], D = Math.hypot(dx, dz); if (D < 60) for (const lat of [-.75, 0, .75]) {
              let ant = null;
              for (let q = 0; q <= 5; q++) { const g = q / 5, y = ultimo[1] + (alto[1] - ultimo[1]) * g - 3.2 * g * (1 - g), pp = [ultimo[0] + dx * g + px * lat, y, ultimo[2] + dz * g + pz * lat]; if (ant) fios.quad(ant, pp, [pp[0], pp[1] + .035, pp[2]], [ant[0], ant[1] + .035, ant[2]], [0, 1, 0], FIO); ant = pp; }
            } }
            ultimo = alto;
          }
          if (ponte) {
            if (!semPilar) for (const l of [1, -1]) {   // a Hercílio Luz tem guarda-corpo de aço próprio
              const d = l * (w + (tipo < 3 ? 2 : .4)), nn = [NX(k) * l, 0, NZ(k) * l];
              const q = (y0, y1, inv) => { const v = [pt(k, d, y0), pt(k + 1, d, y0), pt(k + 1, d, y1), pt(k, d, y1)]; if ((l < 0) !== inv) v.reverse(); chao.quad(...v, inv ? nn.map(t => -t) : nn, CONC, uvB, BASE); };
              // rampa baixa é aterro com muro de arrimo: a lateral desce até o chão
              const p0 = pt(k, d, 0), p1 = pt(k + 1, d, 0), c0 = altura(p0[0], p0[2]), c1 = altura(p1[0], p1[2]);
              if (tipo < 4 && Math.max(p0[1] - c0, p1[1] - c1) < 3.6 && Math.max(p0[1] - c0, p1[1] - c1) > 1) { const v = [[p0[0], c0 - .8, p0[2]], [p1[0], c1 - .8, p1[2]], pt(k + 1, d, -1.2), pt(k, d, -1.2)]; if (l < 0) v.reverse(); chao.quad(...v, nn, CONC, uvB, BASE); }
              q(-1.2, 1, false);
              q(0, 1, true);
            }
            // pilares de concreto onde o vão é alto
            if (!semPilar) for (; proxPilar < s + L; proxPilar += w > 5 ? 36 : 24) {
              if (proxPilar < s) continue;
              const e = entre(k, (proxPilar - s) / L, 0, -1.1), base = altura(e[0], e[2]) - 1.5;
              if (e[1] - base < 4.2 || tipo > 3) continue;
              for (const m of w > 4 ? [-.55, .55] : [0]) for (const [ax, az, lx, lz] of [[NX(k), NZ(k), .55, .9], [-NX(k), -NZ(k), .55, .9], [-NZ(k), NX(k), .9, .55], [NZ(k), -NX(k), .9, .55]]) {
                const cx = e[0] + NX(k) * w * m + ax * lx, cz = e[2] + NZ(k) * w * m + az * lx, q = (l, y) => [cx - az * l * lz, y, cz + ax * l * lz];
                chao.quad(q(1, base), q(-1, base), q(-1, e[1]), q(1, e[1]), [ax, 0, az], CONC, uvB, BASE);
              }
              for (const l of [1, -1]) chao.quad(entre(k, (proxPilar - s) / L, -w * .85, -1.2), entre(k, (proxPilar - s) / L, w * .85, -1.2), entre(k, (proxPilar - s) / L, w * .85, -2.3), entre(k, (proxPilar - s) / L, -w * .85, -2.3), [-NZ(k) * l, 0, NX(k) * l], CONC, uvB, BASE);
            }
            const c = w + 2;
            chao.quad(pt(k, -c, -1.2), pt(k + 1, -c, -1.2), pt(k + 1, c, -1.2), pt(k, c, -1.2), [0, -1, 0], CONC, uvB, BASE);
          }
          s += L;
        }
        o += n;
      }
      // vagas de estacionamento, com asfalto liso por baixo (tipo de chão 7)
      for (let r = 0; riscos && r < riscos.length; r += 4) {
        const [a, b, c, d] = [0, 1, 2, 3].map(q => riscos[r + q] * .05), L = Math.hypot(c - a, d - b) || 1, x = -(d - b) / L * .055, z = (c - a) / L * .055, y0 = altura(a, b) + .02, y1 = altura(c, d) + .02;
        pintura.quad([a + x, y0, b + z], [c + x, y1, d + z], [c - x, y1, d - z], [a - x, y0, b - z], [0, 1, 0], BRANCO);
      }
      return { chao: fecha(chao), asfalto: fecha(asfalto), pintura: fecha(pintura), passeio: fecha(passeio), fios: fecha(fios), postes: postes.length ? new Float32Array(postes) : null, calcada: passeio.v ? alta : null };
    }

    const dentro = (x, z, bp, v, n) => { let d = false; for (let k = 0, q = n - 1; k < n; q = k++) { const zk = bp[(v + k) * 2 + 1] * .05, zq = bp[(v + q) * 2 + 1] * .05; if (zk > z !== zq > z && x < (bp[(v + q) * 2] - bp[(v + k) * 2]) * .05 * (z - zk) / (zq - zk) + bp[(v + k) * 2] * .05) d = !d; } return d; };
    /** marcos: [x, z, topo] dos prédios que têm modelo próprio (ilha-marcos.js); aqui só a colisão fica. */
    function casas(bi, bp, bt, bc, det, marcos, topos, calcadao, noLote, marcas = [], moderno = false, lares = [], altura = null, ateRua = null, projetos = [], torres = [], antigo = null) {
      const PAREDE = [0xf4eee0, 0xeadfc6, 0xf1efe9, 0xe3cfa8, 0xdcd9d0, 0xecc9a0, 0xc6d4d2, 0xf7f5ef, 0xe0b48e, 0xc9d6bd, 0xe9d38f, 0xd99f86, 0xb9cad8, 0xf0e3d0, 0xf6f4ee, 0xefece4, 0xf8f6f0].map(lin);
      const fr = x => x - Math.floor(x), h2 = (x, y) => { let a = fr(x * .1031), b = fr(y * .1031), c = fr(x * .1031); const q = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += q; b += q; c += q; return fr((a + b) * c); };      // o mesmo sorteio do sombreador
    let CONT = false; const FITA = [0x9c4a38, 0x7d3a2c, 0x6b4a38, 0xc98a6a, 0x51657a, 0x8a8f92, 0x4f6b5a, 0xb5653f].map(lin), CLARA = [0xf7f6f2, 0xefebe1, 0xe9eaea].map(lin);      // São José, da foto do Kobrasol
    const ESCR = /^(fitas|prumada|brise)$/;      // frentes de prédio comercial
    const SOBRADO = [0xefe4c8, 0xe6c56a, 0xb7a0c0, 0xd08a72, 0xa8543c, 0xd3e4cc, 0xf3efe4, 0x8fb0c8, 0xdca0aa, 0xcf9a48, 0xd8d2c4, 0x9db896, 0xf0dcb0, 0xc46a58, 0xe9e3d3].map(lin);      // cores vistas nas fotos do Centro Histórico
      const TORRE = [0xf6f5f0, 0xefe9dc, 0xe3e5e5, 0xf0e5cd, 0xd2d8db, 0xf6eee0, 0xdfcaac, 0xfaf9f5, 0xcfc9bd, 0xebd6bd].map(lin);
      const TELHA = [0xb0603f, 0xa2512f, 0xc0764f, 0x8f5a45, 0xb56a4a].map(lin), LAJE = [0xa7a49c, 0x94948f, 0xb8b4aa].map(lin), FIBRO = lin(0x9d9d98), VIDRO = [1, 1, 1];
      // as mesmas cores de mtaCorDois (ilha-visual.js)
      const DOIS = [[.30, .11, .06], [.62, .47, .28], [.10, .17, .25], [.23, .25, .27], [.55, .30, .17], [.80, .77, .70], [.28, .35, .30], [.42, .36, .30]], BEIRA = [.62, .61, .58];
      const TOLDO = [0x2d6a8a, 0xb3392f, 0x3e7a4d, 0xd99a2b, 0x5b5f66].map(lin);
      const g = conta();
      let r = 0, v = 0, t = 0, cb = 0;
      while (r < bi.length) {
        const aneis = bi[r] & 255, comercial = bi[r] >> 8, nt = bi[r + 1], nc = bi[r + 2], sem = bi[r + 3], y0 = (bi[r + 4] << 16 >> 16) * HU, y1 = (bi[r + 5] << 16 >> 16) * HU;
        r += 6;
        const alt = y1 - y0, s1 = sem % 97, s2 = (sem >> 4) % 100, marco = noLote?.(bp[v * 2] * .05, bp[v * 2 + 1] * .05) ? [0, 0, 0] : marcos.find(q => dentro(q[0], q[1], bp, v, bi[r]));
        topos.push(marco ? y0 + marco[2] : null);
        if (marco) { for (let a = 0; a < aneis; a++, r += 6) v += bi[r]; t += nt; cb += nc * 7; continue; }
        const caixa = nc === 1 && bc[cb + 6] === 1 ? { x: bc[cb] * .05, z: bc[cb + 1] * .05, a: bc[cb + 2] * .05, b: bc[cb + 3] * .05, c: bc[cb + 4] * U, s: bc[cb + 5] * U } : null;
        cb += nc * 7;
        let area = 0;
        for (let k = 0, n = bi[r]; k < n; k++) { const q = (k + 1) % n; area += bp[(v + k) * 2] * bp[(v + q) * 2 + 1] - bp[(v + q) * 2] * bp[(v + k) * 2 + 1]; }
        area = Math.abs(area) * .00125;
        // tipo de fachada: 0 casa, 1 residencial com sacada, 2 residencial simples, 3 comercial, 4 vidro, 5 galpão
        let est;
        if (area > 700 && alt < 13) est = comercial && s2 < 80 ? 3 : 5;
        else if (alt < 8.6) est = comercial && s2 < 25 ? 2 : 0;
        else if (alt < 17) est = comercial && s2 < 38 ? 3 : 2;
        else est = s2 < (comercial ? 40 : 66) ? 1 : s2 < (comercial ? 58 : 84) ? 2 : s2 < (comercial ? 86 : 96) ? 3 : 4;
        // de frente para uma rua de pedestre do Centro o térreo é sempre loja
        const frente = calcadao.some(([ax, az, dx, dz, raio]) => {
          for (let k = 0; k < bi[r]; k++) {
            const x = bp[(v + k) * 2] * .05 - ax, z = bp[(v + k) * 2 + 1] * .05 - az, s = Math.max(0, Math.min(1, (x * dx + z * dz) / (dx * dx + dz * dz || 1)));
            if (Math.hypot(x - dx * s, z - dz * s) < raio) return true;
          }
          return false;
        });
        if (frente && (est === 0 || est === 5)) est = 2;
        // sobrado: até três pavimentos, lote pequeno, dentro de um núcleo histórico
        if (antigo && alt > 3.2 && alt < 12.6 && area > 24 && area < 760 && antigo(bp[v * 2] * .05, bp[v * 2 + 1] * .05)) est = 6;
        const loja = frente || comercial && est !== 5 && (est > 0 || s1 % 3 === 0) ? 1 : 0;
        const nova = moderno && est === 0 && area > 80, cor = est === 6 ? SOBRADO[(s1 * 7 + sem) % SOBRADO.length] : nova ? [[.80, .79, .76], [.62, .62, .60], [.86, .85, .83], [.42, .40, .38]][s1 % 4] : est === 0 ? PAREDE[s1 % 17] : est === 5 ? LAJE[s1 % 3].map(q => q * 1.5) : TORRE[s1 % 10];
        const telhado = caixa && alt < 9.6 && area < 420 && est !== 5 && (est === 6 ? projetos.find(q => q.t === "sobrado" && dentro(q.x, q.z, bp, v, bi[r]))?.telha ?? s2 % 5 < 2 : nova ? s2 % 5 === 0 : est === 0 ? s2 % 8 !== 0 : s2 % 2 === 0);
        const curto = caixa ? Math.min(caixa.a, caixa.b) : 0, longo = caixa ? Math.max(caixa.a, caixa.b) : 0, cai = telhado ? Math.min(2.4, curto * .5) : 0;
        const parede = telhado ? Math.max(y0 + 2.7, y1 - cai * .5) : y1, plati = telhado || est === 5 ? 0 : alt > 8 ? .95 : .45;
        // projeto da torre: o de ilha-projetos.js, ou um sorteado pelo número do prédio
        const pj = projetos.find(q => dentro(q.x, q.z, bp, v, bi[r])) ?? (alt > 19 && est > 0 && est < 4 ? { t: est === 3 ? ["fitas", "prumada", "", "brise", "fitas", "prumada", ""][s1 % 7] : ["sacada", "sacada", "faixa", "sacada", "bow", "sacada", "janela"][sem % 7], topo: ["caixa", "coroa", "caixa", "pergola", "coroa", "caixa", "telhado", "frontao", "caixa"][s2 % 9], g: sem % 5, ...CONT && est < 3 ? { fita: s1 % 4 ? FITA[(s1 + sem) % FITA.length] : null, clara: sem % 5 > 0 } : {} } : null);
        if (pj?.c !== undefined) { est = pj.t === "sobrado" ? 6 : pj.t === "vidro" ? 4 : pj.t === "faixa" || ESCR.test(pj.t) ? 3 : 1; }
        const id = pj?.t === "sobrado" ? Array.from({ length: 60 }, (_, k) => (sem + k) % 251).find(k => 4 + Math.floor(h2(k, 8.3) * 3.99) === pj.jan) ?? sem % 251 : pj?.c !== undefined ? 40 + sem % 8 + sem % 5 * 48 : sem % 251, corP = pj?.c !== undefined ? lin(pj.c) : pj?.clara ? CLARA[s2 % 3] : cor, corE = pj?.e !== undefined ? lin(pj.e) : corP, dois = pj?.d !== undefined ? lin(pj.d) : DOIS[id % 8];
        let face = null;
        const inicio = g.v, corTeto = est === 5 ? FIBRO : LAJE[sem % 3], auxTeto = [7, 0, est === 5 ? 2 : 1, 0], plano = [est, sem % 251, 0, 0];
        for (let a = 0; a < aneis; a++, r += 6) {
          const n = bi[r];
          let portaria = -1;
          if (!a && alt > 13 && est < 5 && ateRua) {
            let m = 1e9; for (let k = 0; k < n; k++) {
              const q = (k + 1) % n, x0 = bp[(v + k) * 2] * .05, z0 = bp[(v + k) * 2 + 1] * .05, dx = bp[(v + q) * 2] * .05 - x0, dz = bp[(v + q) * 2 + 1] * .05 - z0, L = Math.hypot(dx, dz); if (L < 6.4) continue;
              const d = pj?.n ? -(dz * pj.n[0] - dx * pj.n[1]) / L * 30 - Math.min(L, 16) * .15 : ateRua(x0 + dx / 2 + dz / L * 2, z0 + dz / 2 - dx / L * 2) - Math.min(L, 16) * .15;
              if (d < m) { m = d; portaria = k; face = [dz / L, -dx / L]; }
            }
            if (m > 40) { portaria = -1; face = null; }
          }
          for (let k = 0; k < n; k++) {
            const q = (k + 1) % n, x0 = bp[(v + k) * 2] * .05, z0 = bp[(v + k) * 2 + 1] * .05, x1 = bp[(v + q) * 2] * .05, z1 = bp[(v + q) * 2 + 1] * .05, L = Math.hypot(x1 - x0, z1 - z0);
            if (L < .05) continue;
            const nx = (z1 - z0) / L, nz = -(x1 - x0) / L, m = L < 2 ? 0 : Math.max(1, Math.round(L / (est === 6 ? 2.7 : 3.2))), u1 = m || L / 3.2, topo = parede + plati;
            // o térreo de cada parede nasce no chão que está à frente dela; o que sobra para baixo é embasamento (uv negativo)
            const chaoEm = w => altura ? altura(x0 + (x1 - x0) * w + nx * .5, z0 + (z1 - z0) * w + nz * .5) : y0 + .4, peDe = (a, b) => Math.max(y0, Math.min(Math.max(y0 + .4, chaoEm(a), chaoEm((a + b) / 2), chaoEm(b)) + .07, parede - 2.4)), pe = peDe(0, 1);
            // casa comprida em ladeira: o térreo desce em degraus com a rua, em vez de ficar suspenso numa ponta
            const queda = m > 1 && alt < 11 ? Math.abs(chaoEm(0) - chaoEm(1)) : 0, lances = queda > .9 ? Math.min(4, m, Math.ceil(queda / .8)) : 1;
            const andares = Math.max(1, Math.round((parede - pe) / 3.05)), porAndar = (parede - pe) / andares, vt = andares + plati / porAndar, vb = (y0 - pe) / porAndar;
            const olha = face ? nx * face[0] + nz * face[1] : 0, frontal = olha > .55, tipo = frontal || pj?.todos && L > 5 ? pj?.t : "", lado = !pj || !face || frontal ? -1 : pj.l ?? (pj.t === "sacada" || !pj.t || ESCR.test(pj.t) ? -1 : 2), pintado = pj?.mural && L > 8 && nx * pj.mural[0] + nz * pj.mural[1] > .8;
            const aqui = tipo === "faixa" || ESCR.test(tipo ?? "") ? 3 : tipo === "vidro" ? 4 : tipo === "janela" ? 2 : tipo ? 1 : lado >= 0 ? (lado || 2) : est, corA = frontal ? corE : corP;
            const calcada = w => Math.min(...[.6, 2, 3.4].map(e => altura ? altura(x0 + (x1 - x0) * w + nx * e, z0 + (z1 - z0) * w + nz * e) : y0)), suspenso = est === 6 && pe - Math.max(calcada(.15), calcada(.5), calcada(.85)) > .75 && !marcas.some(([x, z]) => Math.abs((x - x0) * nx + (z - z0) * nz) < .7);      // sobrado em ladeira: sem porta acima da calçada
            const aux = [nova ? 2 : aqui, id, suspenso ? 2 : loja, pintado || lado === 0 && !(k & 1) && L > 9 ? 1 : andares];
            if (lances < 2) g.quad([x0, y0, z0], [x0, topo, z0], [x1, topo, z1], [x1, y0, z1], [nx, 0, nz], corA, [[0, vb], [0, vt], [u1, vt], [u1, vb]], m ? aux : plano);
            else for (let l = 0; l < lances; l++) {
              const ua = Math.round(m * l / lances), ub = Math.round(m * (l + 1) / lances), a = ua / m, b = ub / m, q = peDe(a, b), n = Math.max(1, Math.round((parede - q) / 3.05)), h = (parede - q) / n, xa = x0 + (x1 - x0) * a, za = z0 + (z1 - z0) * a, xb = x0 + (x1 - x0) * b, zb = z0 + (z1 - z0) * b, va = (y0 - q) / h, vc = n + plati / h;
              g.quad([xa, y0, za], [xa, topo, za], [xb, topo, zb], [xb, y0, zb], [nx, 0, nz], cor, [[ua, va], [ua, vc], [ub, vc], [ub, va]], [aux[0], aux[1], loja, n]);
            }
            // de perto: sacadas nos prédios residenciais e toldos nas lojas
            if (a || !m) continue;
            const tx = (x1 - x0) / L, tz = (z1 - z0) / L, pt = (d, f, y) => [x0 + tx * d + nx * f, y, z0 + tz * d + nz * f], vao = L / m;
            // fachada de marca (ilha-fachadas.js): nem toldo nem sacada baixa por cima do letreiro
            const letreiros = marcas.map(([x, z, w]) => Math.abs((x - x0) * nx + (z - z0) * nz) < .7 ? [(x - x0) * tx + (z - z0) * tz, w] : null).filter(q => q && q[0] > 0 && q[0] < L);
            const fora = [nx, 0, nz], Q = [[0, 0], [1, 0], [1, 1], [0, 1]], pl = [1, 0, 0, 0];
            // caixa encostada na parede: d0 a d1 ao longo dela, y0 a y1, saindo F; sem o lado de trás
            const caixote = (d0, d1, ya, yb, F, cor, aux = pl, f0 = 0) => {
              det.face([pt(d0, F, ya), pt(d1, F, ya), pt(d1, F, yb), pt(d0, F, yb)], fora, cor, Q, aux);
              det.face([pt(d0, f0, yb), pt(d1, f0, yb), pt(d1, F, yb), pt(d0, F, yb)], [0, 1, 0], cor, Q, pl);
              det.face([pt(d0, f0, ya), pt(d1, f0, ya), pt(d1, F, ya), pt(d0, F, ya)], [0, -1, 0], cor, Q, pl);
              for (const [d, l] of [[d0, -1], [d1, 1]]) det.face([pt(d, f0, ya), pt(d, F, ya), pt(d, F, yb), pt(d, f0, yb)], [tx * l, 0, tz * l], cor, Q, aux);
            };
            if (est > 0 && est < 5 && alt > 8.6 && L > 1.5) caixote(-.12, L + .12, topo - .1, topo + .06, .14, BEIRA);                      // pingadeira da platibanda
            if (tipo === "faixa" && L > 2.5) for (let f = 1; f < andares; f++) {                                     // sacada corrida: mureta clara e sombra funda atrás
              const y = pe + f * porAndar, F = L > 6 ? 1.25 : .7; if (y < pe + 5.7 && letreiros.length) continue;
              caixote(0, L, y - .22, y + .86, F, dois); caixote(.05, L - .05, y + 1.02, y + 1.08, F - .04, [.16, .16, .17], pl, F - .12);
            }
            // torre do Kobrasol, Campinas e Barreiros: faixas verticais de cor da base ao topo, com a caixa-d'água na mesma cor
            if (pj?.fita && m > 2) for (const b of olha > .55 || olha < -.55 ? m > 5 ? [1, m - 1] : [m >> 1] : m > 3 ? [m >> 1] : []) caixote(b * vao - .5, b * vao + .5, pe + 3.3, topo + .7, .12, pj.fita);
            // comerciais do Centro: peitoris corridos, pilares verticais ou quebra-sol de concreto
            const base2 = pe + (letreiros.length ? 5.7 : 3.4);
            if (tipo === "fitas" && L > 3) for (let f = 1; f <= andares; f++) { const y = pe + f * porAndar; if (y < base2 - .5) continue; caixote(0, L, y - .3, Math.min(topo, y + .62), .26, dois); }
            if (tipo === "prumada" && L > 3) { const passo = m > 9 ? 2 : 1; for (let b = 0; b <= m; b += passo) { const c = Math.min(L - .2, Math.max(.2, b * vao)); caixote(c - .2, c + .2, base2, topo + .1, .5, dois); } caixote(0, L, base2 - .25, base2, .55, dois); }
            if (tipo === "brise" && L > 3) { for (let y = base2; y < parede - .2; y += .62) caixote(.1, L - .1, y, y + .2, .62, dois, pl, .4); for (const d of [0, L - .22]) caixote(d, d + .22, base2 - .2, topo, .66, dois); for (let b = 2; b < m; b += 2) caixote(b * vao - .06, b * vao + .06, base2 - .2, parede, .5, dois); }
            if (pintado) {                                                                                           // mural próprio: lua, morro e mar em tons de cinza
              const h0 = pe + 3.2, H = parede - h0 - .4, tons = [[.62, .66, .70], [.46, .50, .55], [.32, .36, .41], [.20, .23, .27], [.11, .13, .16]], F = .05, onda = (p, y) => y + Math.sin(p * 9 + y) * H * .014 + Math.sin(p * 21 + y * 2) * H * .008, N = 14;
              det.face([pt(.3, F, h0), pt(L - .3, F, h0), pt(L - .3, F, h0 + H), pt(.3, F, h0 + H)], fora, [.80, .82, .84], Q, pl);
              const R = Math.min(L * .2, 3.2), cx = L * .64, cy = h0 + H * .74; for (let q = 0; q < 20; q++) { const a = q * Math.PI / 10, b = a + Math.PI / 10; det.face([pt(cx, F + .02, cy), pt(cx + Math.cos(a) * R, F + .02, cy + Math.sin(a) * R), pt(cx + Math.cos(b) * R, F + .02, cy + Math.sin(b) * R)], fora, [.97, .97, .95], Q.slice(0, 3), pl); }
              for (let q = 0; q < N; q++) { const a = q / N, b = (q + 1) / N, g = p => h0 + H * (.42 + .16 * Math.sin(p * 3.4 + .4) + .05 * Math.sin(p * 11)); det.face([pt(.3 + a * (L - .6), F + .03, h0), pt(.3 + b * (L - .6), F + .03, h0), pt(.3 + b * (L - .6), F + .03, g(b)), pt(.3 + a * (L - .6), F + .03, g(a))], fora, [.27, .30, .33], Q, pl); }
              tons.forEach((cor, i) => { const y = h0 + H * (.36 - i * .07); for (let q = 0; q < N; q++) { const a = q / N, b = (q + 1) / N, X = p => .3 + p * (L - .6); det.face([pt(X(a), F + .04 + i * .01, h0), pt(X(b), F + .04 + i * .01, h0), pt(X(b), F + .04 + i * .01, onda(b, y)), pt(X(a), F + .04 + i * .01, onda(a, y))], fora, cor, Q, pl); } });
            }
            if (tipo === "bow" && L > 6.5) {                                                                         // sacada curva no meio da frente
              const W = Math.min(L - .8, 10.5) / 2, c0 = L / 2, K = 8, P = F => Array.from({ length: K + 1 }, (_, q) => { const w = (q / K - .5) * Math.PI; return [c0 + Math.sin(w) * W, .05 + Math.cos(w) * F]; });
              const cheio = pj.g === 1 || pj.g === 2, arcoF = P(1.95);
              for (let f = 1; f < andares; f++) {
                const y = pe + f * porAndar; if (y < pe + 5.7 && letreiros.length) continue;
                const cinta = (ya, yb, cor, aux) => { for (let q = 0; q < K; q++) { const [a, b] = arcoF[q], [c, d] = arcoF[q + 1], w = ((q + .5) / K - .5) * Math.PI, s = Math.sin(w), e = Math.cos(w); det.face([pt(a, b, ya), pt(c, d, ya), pt(c, d, yb), pt(a, b, yb)], [nx * e + tx * s, 0, nz * e + tz * s], cor, Q, aux); } };
                cinta(y - .2, y + (cheio ? .95 : pj.g === 4 ? .5 : .1), dois, pl);
                if (!cheio) cinta(y + (pj.g === 4 ? .5 : .1), y + 1.08, VIDRO, [7, 0, 3, 0]);
                for (let q = 0; q < K; q++) { const [a, b] = arcoF[q], [c, d] = arcoF[q + 1]; det.face([pt(a, 0, y - .2), pt(c, 0, y - .2), pt(c, d, y - .2), pt(a, b, y - .2)], [0, -1, 0], dois, Q, pl); det.face([pt(a, 0, y + .05), pt(c, 0, y + .05), pt(c, d, y + .05), pt(a, b, y + .05)], [0, 1, 0], BEIRA, Q, pl); }
              }
            } else if (aqui === 1 && m > 1) {
              const jeito = pj?.g ?? id % 5, larga = jeito === 3 && m > 3, F = larga ? 1.55 : 1.3;                                             // 0 e 3 vidro, 1 mureta na cor de destaque, 2 grade, 4 mureta e vidro
              for (let b = id & 1; b < m; b += 2) for (let f = 1; f < andares; f++) {
                const d0 = b * vao + .12, d1 = Math.min(L - .1, (b + 1) * vao - .12 + (larga && b + 2 < m ? vao * .5 : 0)), y = pe + f * porAndar;
                if (y < pe + 5.7 && letreiros.some(([d, w]) => d1 > d - w - .2 && d0 < d + w + 1.2)) continue;
                caixote(d0, d1, y - .14, y + .05, F, jeito === 2 || pj?.c !== undefined ? dois : BEIRA);
                const guarda = (ya, yb, cor, aux) => {
                  det.face([pt(d0, F - .05, ya), pt(d1, F - .05, ya), pt(d1, F - .05, yb), pt(d0, F - .05, yb)], fora, cor, [[0, 0], [jeito === 2 ? 2 : 1, 0], [jeito === 2 ? 2 : 1, 1], [0, 1]], aux);
                  for (const [d, l] of [[d0, -1], [d1, 1]]) det.face([pt(d, 0, ya), pt(d, F - .05, ya), pt(d, F - .05, yb), pt(d, 0, yb)], [tx * l, 0, tz * l], cor, Q, aux);
                };
                if (jeito === 1) guarda(y + .05, y + 1.02, pj?.v !== undefined ? lin(pj.v) : dois, pl);
                else if (jeito === 4) { guarda(y + .05, y + .5, pj?.c !== undefined ? dois : cor, pl); guarda(y + .5, y + 1.08, VIDRO, [7, 0, 3, 0]); }
                else if (jeito === 2) guarda(y + .05, y + 1.05, [.10, .11, .12], [7, 0, 5, 0]);
                else guarda(y + .05, y + 1.08, VIDRO, [7, 0, 3, 0]);
                caixote(d0 - .03, d1 + .03, y + 1.04, y + 1.1, F, [.42, .43, .44], pl, F - .1);                                        // corrimão
              }
            } else if (aqui === 3 && tipo !== "faixa" && !ESCR.test(tipo ?? "") && alt > 11 && L > 4) for (let f = 1; f <= andares; f++) if (id % 3) caixote(0, L, pe + f * porAndar - .16, pe + f * porAndar + .04, id % 3 === 1 ? .38 : .16, id % 3 === 1 ? BEIRA : dois);
            // sobrado: cunhais, cinta entre os andares, cornija, platibanda com balaústres e balcão de ferro nas portas de cima
            if (est === 6 && L > 1.6) {
              const BC = [.86, .84, .78], FE = [.035, .035, .04], s2f = h2(id, 8.3), jan = 4 + Math.floor(s2f * 3.99);
              for (const d of [0, L - .34]) caixote(d, d + .34, pe, parede - .3, .07, BC);
              caixote(-.05, L + .05, parede - .34, parede - .2, .16, BC); caixote(-.12, L + .12, parede - .2, parede + .02, .34, BC);
              for (let f = 1; f < andares; f++) caixote(0, L, pe + f * porAndar - .12, pe + f * porAndar + .04, .1, BC);
              if (!telhado) { caixote(-.05, L + .05, topo - .12, topo + .05, .14, BC); for (let d = .5; d < L - .3; d += .42) caixote(d, d + .16, parede + .16, topo - .14, .07, BC); for (let b = 0; b <= m; b += 2) { const d = Math.min(L - .2, Math.max(.2, b * vao)); caixote(d - .17, d + .17, parede, topo + .16, .16, BC); caixote(d - .1, d + .1, topo + .16, topo + .5, .12, BC); } }
              if (jan < 6 && !letreiros.length) for (let f = 1; f < andares; f++) for (let b = 0; b < m; b++) {
                const c = (b + .5) * vao, y = pe + f * porAndar, w = Math.min(.95, vao / 2 - .08); caixote(c - w, c + w, y - .1, y + .03, .5, BC);
                const GR = (p, q, n) => det.face([[...p.slice(0, 1), y + .03, p[1]], [q[0], y + .03, q[1]], [q[0], y + .98, q[1]], [p[0], y + .98, p[1]]], n, FE, [[0, 0], [2, 0], [2, 1], [0, 1]], [7, 0, 5, 0]), P2 = (d, F) => { const q = pt(d, F, 0); return [q[0], q[2]]; };
                GR(P2(c - w, .48), P2(c + w, .48), fora); GR(P2(c - w, 0), P2(c - w, .48), [-tx, 0, -tz]); GR(P2(c + w, 0), P2(c + w, .48), [tx, 0, tz]);
              }
            }
            // o que ilha-torres.js precisa para abrir a portaria e os andares: meio da porta, frente, fundura, pavimentos e acabamento
            if (k === portaria) {
              const cp = Math.max(2.9, Math.min(L - 2.9, (Math.floor(m / 2) + .5) * vao)); let fundo = 40;
              for (const e of [-3.4, 0, 3.4]) { const d = Math.max(.6, Math.min(L - .6, cp + e)), px = x0 + tx * d - nx * .2, pz = z0 + tz * d - nz * .2; for (let j = 0, vj = v; j < aneis; vj += bi[r + 6 * j], j++) for (let i = 0, nj = bi[r + 6 * j]; i < nj; i++) { const h = (i + 1) % nj, ax = bp[(vj + i) * 2] * .05, az = bp[(vj + i) * 2 + 1] * .05, ex = bp[(vj + h) * 2] * .05 - ax, ez = bp[(vj + h) * 2 + 1] * .05 - az, q = -nx * ez + nz * ex; if (Math.abs(q) < 1e-6) continue; const w = ((ax - px) * ez - (az - pz) * ex) / q, u = ((ax - px) * -nz - (az - pz) * -nx) / q; if (u >= 0 && u <= 1 && w > .1) fundo = Math.min(fundo, w); } }
              const hex = c => c.reduce((s, q) => s * 256 + Math.round(255 * Math.min(1, q <= .0031308 ? q * 12.92 : 1.055 * q ** (1 / 2.4) - .055)), 0);
              torres.push([x0 + tx * cp, z0 + tz * cp, nx, nz, L, cp, pe, parede, andares, !loja && est < 5 && !letreiros.length ? 1 : 0, fundo, tipo ?? "", pj?.g ?? id % 5, hex(corA), pj?.d !== undefined || pj ? hex(dois) : 0xd9d6cc, pj?.v ?? null, pj?.nome ?? ""]);
            }
            // portaria da torre, na parede que olha para a rua
            if (k === portaria && !loja && est < 5 && !letreiros.length) {
              const c0 = Math.max(2.9, Math.min(L - 2.9, (Math.floor(m / 2) + .5) * vao)), w = Math.min(2.6, L / 2 - .35), PEDRA = [8, 12, 0, 0], NEU = [1, 1, 1], q = pe;
              det.face([pt(c0 - w + .5, .06, q), pt(c0 + w - .5, .06, q), pt(c0 + w - .5, .06, q + 2.75), pt(c0 - w + .5, .06, q + 2.75)], fora, NEU, Q, [8, 12, 1, 0]);
              for (const l of [-1, 1]) caixote(Math.min(c0 + l * w, c0 + l * (w - .5)), Math.max(c0 + l * w, c0 + l * (w - .5)), q - .3, q + 3.05, .42, NEU, PEDRA);
              caixote(c0 - w - .35, c0 + w + .35, q + 2.95, q + 3.3, 1.7, dois);                                                       // marquise
              det.face([pt(c0 - w * .8, .3, q + 2.94), pt(c0 + w * .8, .3, q + 2.94), pt(c0 + w * .8, 1.3, q + 2.94), pt(c0 - w * .8, 1.3, q + 2.94)], [0, -1, 0], NEU, Q, [8, 10, 7, 0]);
              for (const l of [-1, 1]) { const a = c0 + l * (w + .3), b = c0 + l * Math.min(w + 2.6, l < 0 ? c0 - .2 : L - c0 - .2), d0 = Math.min(a, b), d1 = Math.max(a, b); if (d1 - d0 > .7) { caixote(d0, d1, q - .3, q + .45, .55, NEU, PEDRA); caixote(d0 + .05, d1 - .05, q + .45, q + .95, .5, NEU, [8, 7, 6, 0]); } }   // floreiras
              const g0 = c0 + w + 3.1; if (L - g0 > 2.9) { det.face([pt(g0, .05, q), pt(g0 + 2.7, .05, q), pt(g0 + 2.7, .05, q + 2.5), pt(g0, .05, q + 2.5)], fora, NEU, Q, [8, 12, 2, 0]); caixote(g0 - .1, g0 + 2.8, q + 2.5, q + 2.68, .22, BEIRA); }   // garagem
            }
            if (loja && est !== 6 && L > 5 && (sem + k) % 3 === 0 && !letreiros.length) det.face([pt(.3, 0, pe + 3), pt(L - .3, 0, pe + 3), pt(L - .3, 1.3, pe + 2.55), pt(.3, 1.3, pe + 2.55)], [0, 1, 0], TOLDO[s1 % 5], [[0, 1], [m, 1], [m, 0], [0, 0]], [7, 0, 4, 0]);
          }
          v += n;
        }
        // laje ou, nas casas, telhado de telha com caimento e beiral
        if (telhado) {
          const { x, z } = caixa, alongX = caixa.a >= caixa.b, ex = alongX ? [caixa.c, caixa.s] : [-caixa.s, caixa.c], ey = [-ex[1], ex[0]], B = .55, a = longo + B, b = curto + B;
          const inc = cai / Math.max(.5, curto), yb = parede - B * inc + .04, yc = parede + cai + .04, aguas4 = s2 % 3 !== 0, cume = aguas4 ? Math.max(0, longo - curto * .95) : a, corT = TELHA[s1 % 5];
          const P = (i, j, y) => [x + ex[0] * i + ey[0] * j, y, z + ex[1] * i + ey[1] * j], rampa = Math.hypot(b, yc - yb) / 3.2, A7 = [7, 0, 0, 0];
          for (const l of [1, -1]) {
            g.face([P(-a, l * b, yb), P(a, l * b, yb), P(cume, 0, yc), P(-cume, 0, yc)], [0, 1, 0], corT, [[-a / 3.2, 0], [a / 3.2, 0], [cume / 3.2, rampa], [-cume / 3.2, rampa]], A7);
            if (aguas4) g.face([P(l * a, -b, yb), P(l * a, b, yb), P(l * cume, 0, yc)], [0, 1, 0], corT, [[-b / 3.2, 0], [b / 3.2, 0], [0, rampa]], A7);
            else g.face([P(l * longo, -curto, parede), P(l * longo, curto, parede), P(l * longo, 0, yc - .05)], [ex[0] * l, 0, ex[1] * l], cor, [[0, 0], [1, 0], [.5, 1]], plano);
          }
        } else {
          const ini = g.v, base = v - (() => { let n = 0; for (let a = 0, q = r - 6 * aneis; a < aneis; a++, q += 6) n += bi[q]; return n; })();
          for (let k = base; k < v; k++) { const x = bp[k * 2] * .05, z = bp[k * 2 + 1] * .05; g.p.push(x, y1, z); g.n.push(0, 1, 0); g.c.push(...corTeto); g.uv.push(x / 3.2, z / 3.2); g.a.push(...auxTeto); g.v++; }
          for (let k = 0; k < nt; k += 3) g.i.push(ini + bt[t + k], ini + bt[t + k + 2], ini + bt[t + k + 1]);
          // caixa-d'água azul nas lajes baixas
          if (caixa && est === 0 && s2 % 3 && curto > 1.8) {
            const x = caixa.x + caixa.c * longo * .3 * (caixa.a >= caixa.b ? 1 : 0), z = caixa.z + caixa.s * longo * .3 * (caixa.a >= caixa.b ? 1 : 0), azul = lin(s1 % 4 ? 0x2f6ba8 : 0x9aa0a2), y = y1 + .35, H = .95, pl = [7, 0, 1, 0];
            for (let k = 0; k < 8; k++) { const a = k * .7854, b = a + .7854, p = (g, r, y) => [x + Math.cos(g) * r, y, z + Math.sin(g) * r], fora = [Math.cos(a + .39), 0, Math.sin(a + .39)], uv = [[0, 0], [.2, 0], [.2, .3], [0, .3]]; det.face([p(a, .56, y), p(b, .56, y), p(b, .68, y + H), p(a, .68, y + H)], fora, azul, uv, pl); det.face([p(a, .7, y + H), p(b, .7, y + H), [x, y + H + .16, z]], [0, 1, 0], azul, uv.slice(0, 3), pl); det.face([p(a, .5, y1), p(b, .5, y1), p(b, .5, y), p(a, .5, y)], fora, LAJE[0], uv, pl); }
          }
          // coroamento das torres: cobertura recuada, pergolado, frontão, arco ou telhado
          if (caixa && pj?.topo && pj.topo !== "caixa" && curto > 3.4 && face) {
            const alongX = caixa.a >= caixa.b, e0 = alongX ? [caixa.c, caixa.s] : [-caixa.s, caixa.c], e1 = [-e0[1], e0[0]], d0 = e0[0] * face[0] + e0[1] * face[1], d1 = e1[0] * face[0] + e1[1] * face[1];
            const pelo = Math.abs(d0) > Math.abs(d1), fn = pelo ? e0.map(q => q * Math.sign(d0)) : e1.map(q => q * Math.sign(d1)), ft = [-fn[1], fn[0]], fundo = pelo ? longo : curto, larg = pelo ? curto : longo, yt = y1 + .95, pl = [7, 0, 1, 0], Q = [[0, 0], [1, 0], [1, 1], [0, 1]];
            const P = (s, f, y) => [caixa.x + ft[0] * s + fn[0] * f, y, caixa.z + ft[1] * s + fn[1] * f], V = (s, f) => [ft[0] * s + fn[0] * f, 0, ft[1] * s + fn[1] * f];
            const bloco = (s0, s1, f0, f1, ya, yb, c, a = pl, alvo = g, uv = Q) => {
              for (const [f, l] of [[f0, -1], [f1, 1]]) alvo.face([P(s0, f, ya), P(s1, f, ya), P(s1, f, yb), P(s0, f, yb)], V(0, l), c, uv, a);
              for (const [s, l] of [[s0, -1], [s1, 1]]) alvo.face([P(s, f0, ya), P(s, f1, ya), P(s, f1, yb), P(s, f0, yb)], V(l, 0), c, uv, a);
              alvo.face([P(s0, f0, yb), P(s1, f0, yb), P(s1, f1, yb), P(s0, f1, yb)], [0, 1, 0], c, Q, pl); alvo.face([P(s0, f0, ya), P(s1, f0, ya), P(s1, f1, ya), P(s0, f1, ya)], [0, -1, 0], c, Q, pl);
            };
            if (pj.topo === "coroa") {
              const n = Math.max(2, Math.round(larg * 2 / 3.2));
              bloco(-larg + 1.8, larg - 1.8, -fundo + 1.2, fundo - 2.4, y1, y1 + 2.9, corP, [3, id, 0, 40], g, [[0, 2], [n, 2], [n, 3], [0, 3]]);
              bloco(-larg + 1.2, larg - 1.2, -fundo + .8, fundo - 1.7, y1 + 2.9, y1 + 3.12, BEIRA);
            } else if (pj.topo === "pergola") {
              const c = [.30, .31, .33]; for (const s of [-larg + .4, larg - .7]) { bloco(s, s + .3, fundo - .5, fundo - .2, y1, y1 + 4.3, c); bloco(s, s + .3, -fundo * .2, -fundo * .2 + .3, y1, y1 + 3.1, c); }
              const n = Math.min(12, Math.round(larg * 2 / 1.4)); for (let q = 0; q <= n; q++) { const s = -larg + .4 + q * (larg * 2 - .9) / n; det.face([P(s, -fundo * .25, y1 + 3.1), P(s, fundo + 1.6, y1 + 4.55), P(s, fundo + 1.6, y1 + 4.8), P(s, -fundo * .25, y1 + 3.4)], V(1, 0), c, Q, pl); det.face([P(s, -fundo * .25, y1 + 3.4), P(s, fundo + 1.6, y1 + 4.8), P(s + .16, fundo + 1.6, y1 + 4.8), P(s + .16, -fundo * .25, y1 + 3.4)], [0, 1, 0], c, Q, pl); }
              bloco(-larg, larg, fundo + 1.4, fundo + 1.65, y1 + 4.5, y1 + 4.85, c);
            } else if (pj.topo === "frontao") {
              const par = larg > 7 ? [-larg / 2, larg / 2] : [0], w = larg > 7 ? larg / 2 - .3 : larg - .2, H = Math.min(3.4, w * .8);
              for (const c of par) { for (const [f, l] of [[fundo + .12, 1], [fundo - 1.3, -1]]) { g.face([P(c - w, f, yt), P(c + w, f, yt), P(c, f, yt + H)], V(0, l), corP, [[0, 0], [1, 0], [.5, 1]], pl); }
                for (const l of [-1, 1]) g.face([P(c + l * w, fundo - 1.3, yt), P(c + l * w, fundo + .12, yt), P(c, fundo + .12, yt + H), P(c, fundo - 1.3, yt + H)], [ft[0] * l, 1, ft[1] * l], dois, Q, pl);
                det.face([P(c - w * .5, fundo + .16, yt + .2), P(c + w * .5, fundo + .16, yt + .2), P(c, fundo + .16, yt + H * .62)], V(0, 1), VIDRO, [[0, 0], [1, 0], [.5, 1]], [8, 8, 3, 0]); }
            } else if (pj.topo === "arco") {
              const w = larg * .72, K = 10, a = q => [Math.cos(Math.PI * q / K) * -w, Math.sin(Math.PI * q / K) * w * .8];
              for (let q = 0; q < K; q++) { const [s0, h0] = a(q), [s1, h1] = a(q + 1); for (const [f, l] of [[fundo + .1, 1], [fundo - 1.4, -1]]) g.face([P(s0, f, yt), P(s1, f, yt), P(s1, f, yt + h1), P(s0, f, yt + h0)], V(0, l), dois, Q, pl); g.face([P(s0, fundo - 1.4, yt + h0), P(s1, fundo - 1.4, yt + h1), P(s1, fundo + .1, yt + h1), P(s0, fundo + .1, yt + h0)], [0, 1, 0], dois, Q, pl);
                const e = .66; det.face([P(s0 * e, fundo + .14, yt), P(s1 * e, fundo + .14, yt), P(s1 * e, fundo + .14, yt + h1 * e), P(s0 * e, fundo + .14, yt + h0 * e)], V(0, 1), [.05, .045, .04], Q, pl); }
            } else if (pj.topo === "telhado") {
              const B = .5, H = Math.min(3.6, Math.min(larg, fundo) * .5), a = larg + B, b = fundo + B, c = Math.max(0, larg - fundo), d = Math.max(0, fundo - larg), T = TELHA[s1 % 5], A7 = [7, 0, 0, 0], y = yt + .05, rr = Math.hypot(Math.min(a, b), H) / 3.2;
              for (const l of [-1, 1]) { g.face([P(-a, l * b, y), P(a, l * b, y), P(c, l * d, y + H), P(-c, l * d, y + H)], V(0, l).map((q, i) => i === 1 ? 1 : q), T, [[-a / 3.2, 0], [a / 3.2, 0], [c / 3.2, rr], [-c / 3.2, rr]], A7); g.face([P(l * a, -b, y), P(l * a, b, y), P(l * c, d, y + H), P(l * c, -d, y + H)], V(l, 0).map((q, i) => i === 1 ? 1 : q), T, [[-b / 3.2, 0], [b / 3.2, 0], [d / 3.2, rr], [-d / 3.2, rr]], A7); }
            }
          }
          // casa de máquinas e caixa-d'água
          if (caixa && alt > 13 && curto > 3.6 && pj?.topo !== "telhado") {
            const h = 2.7 + s1 % 3 * .5, a = Math.min(3.2, longo * .4), b = Math.min(2.4, curto * .45), px = caixa.x + caixa.c * longo * .2 * (s1 % 3 - 1) * (caixa.a >= caixa.b ? 1 : 0), pz = caixa.z + caixa.s * longo * .2 * (s1 % 3 - 1) * (caixa.a >= caixa.b ? 1 : 0);
            const q = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([i, j]) => [px + caixa.c * i - caixa.s * j, pz + caixa.s * i + caixa.c * j]), uv = [[0, 0], [1, 0], [1, .9], [0, .9]];
            for (let k = 0; k < 4; k++) { const [i, j] = [q[k], q[(k + 1) % 4]]; g.face([[i[0], y1, i[1]], [j[0], y1, j[1]], [j[0], y1 + h, j[1]], [i[0], y1 + h, i[1]]], [(i[0] + j[0]) / 2 - px, 0, (i[1] + j[1]) / 2 - pz], pj?.fita ?? corP, uv, plano); }
            g.face(q.map(([i, j]) => [i, y1 + h, j]), [0, 1, 0], corTeto, [[0, 0], [1, 0], [1, 1], [0, 1]], [7, 0, 1, 0]);
          }
        }
        if (caixa && est === 0 && !loja && area > 38 && area < 520) lares.push({ ...caixa, y0, y1, parede, cai, telhado, cor, sem, curto, longo, nova });
        t += nt;
      }
      return fecha(g);
    }

    /** O que faz uma casa parecer habitada: varanda, churrasqueira, antena, aquecedor solar e jardim na frente. */
    function enfeites(lares, vi, vs, abertas, verde, altura, det, caixas) {
      const pts = [], plantas = [], TELHA = [0xb0603f, 0xa2512f, 0xc0764f, 0x8f5a45, 0xb56a4a].map(lin), pl = [7, 0, 1, 0], uv = [[0, 0], [1, 0], [1, 1], [0, 1]], MAD = [.30, .16, .07], BR = [.80, .78, .72], TIJ = lin(0x9a5540), VID = [1, 1, 1];
      for (let r = 0, k = 0; r < vi.length; r += 7) { const n = vi[r], w = vi[r + 5] / 20 + (vi[r + 1] < 3 ? 2.1 : .3); if (vi[r + 1] < 5 && !vi[r + 4]) for (let q = 0; q + 1 < n; q++) { const e = (k + q) * 4; pts.push([vs[e] * .05, vs[e + 1] * .05, vs[e + 4] * .05, vs[e + 5] * .05, w, vi[r + 1]]); } k += n; }
      // trechos por quadra de 50 m: cada casa só olha a vizinhança
      const G = new Map(), junto = (x, z) => G.get((x / 50 | 0) * 64 + (z / 50 | 0)) ?? [];
      for (const t of pts) for (let i = Math.max(0, (Math.min(t[0], t[2]) - 62) / 50 | 0); i <= (Math.max(t[0], t[2]) + 62) / 50; i++) for (let j = Math.max(0, (Math.min(t[1], t[3]) - 62) / 50 | 0); j <= (Math.max(t[1], t[3]) + 62) / 50; j++) { const k = i * 64 + j; (G.get(k) ?? G.set(k, []).get(k)).push(t); }
      const naRua = (x, z, f = .5) => junto(x, z).some(([a, b, c, d, w]) => { const ux = c - a, uz = d - b, q = Math.max(0, Math.min(1, ((x - a) * ux + (z - b) * uz) / (ux * ux + uz * uz || 1))); return Math.hypot(x - a - ux * q, z - b - uz * q) < w + f; });
      for (const o of lares) {
        let m = 1e9, v = null;
        for (const [a, b, c, d, w, tipo] of junto(o.x, o.z)) { if (tipo > 3) continue; const ux = c - a, uz = d - b, q = Math.max(0, Math.min(1, ((o.x - a) * ux + (o.z - b) * uz) / (ux * ux + uz * uz || 1))), x = a + ux * q, z = b + uz * q, l = Math.hypot(x - o.x, z - o.z) - w; if (l < m) { m = l; v = [x, z, w]; } }
        if (!v || m > 60) continue;
        m = Math.hypot(v[0] - o.x, v[1] - o.z) || 1;
        const vx = (v[0] - o.x) / m, vz = (v[1] - o.z) / m, S = o.sem, sorte = k => { const q = Math.sin(S * 12.9898 + k * 78.233) * 43758.5453; return q - Math.floor(q); };
        const [nx, nz, H, L] = [[o.c, o.s, o.a, o.b], [-o.c, -o.s, o.a, o.b], [-o.s, o.c, o.b, o.a], [o.s, -o.c, o.b, o.a]].sort((a, b) => b[0] * vx + b[1] * vz - a[0] * vx - a[1] * vz)[0], tx = -nz, tz = nx;
        const livre = Math.min(m * (nx * vx + nz * vz) - H - v[2] - .2, 14), P = (i, y, f) => [o.x + nx * (H + f) + tx * i, y, o.z + nz * (H + f) + tz * i], g = altura(...(([x, , z]) => [x, z])(P(0, 0, .8)));
        const bloco = (i0, i1, y0, y1, f0, f1, cor, aux = pl) => {
          det.face([P(i0, y1, f0), P(i1, y1, f0), P(i1, y1, f1), P(i0, y1, f1)], [0, 1, 0], cor, uv, aux); det.face([P(i0, y0, f0), P(i1, y0, f0), P(i1, y0, f1), P(i0, y0, f1)], [0, -1, 0], cor, uv, aux);
          for (const [f, l] of [[f0, -1], [f1, 1]]) det.face([P(i0, y0, f), P(i1, y0, f), P(i1, y1, f), P(i0, y1, f)], [nx * l, 0, nz * l], cor, uv, aux);
          for (const [i, l] of [[i0, -1], [i1, 1]]) det.face([P(i, y0, f0), P(i, y0, f1), P(i, y1, f1), P(i, y1, f0)], [tx * l, 0, tz * l], cor, uv, aux);
        };
        const poste = (i, f, y1, cor, e = .08) => { bloco(i - e, i + e, g - .5, y1, f - e, f + e, cor); const p = P(i, 0, f); caixas.push(p[0], p[2], e, e, 1, 0, 0, g - .5, y1); };
        const visita = abertas.some(([x, z]) => Math.hypot(x - o.x, z - o.z) < H + L), plano = Math.abs(altura(...(([x, , z]) => [x, z])(P(-L * .7, 0, 1))) - altura(...(([x, , z]) => [x, z])(P(L * .7, 0, 1)))) < .7 && Math.abs(g - o.y0) < 1.3;
        if (!visita && plano && livre > 2.2 && o.parede - g > 2.75) {
          if (o.nova) {        // casa moderna: marquise em balanço, pano de vidro e painel de madeira
            const w = L * (.55 + .3 * sorte(1)), c = (sorte(2) - .5) * (L - w) * 1.6, alto = Math.min(o.parede - .3, g + 2.95);
            bloco(c - w, c + w, alto, alto + .28, 0, 2.1, [.86, .85, .83]); bloco(c - w + .3, c + w * .35, g + .12, alto - .05, .02, .07, VID, [7, 0, 3, 0]); bloco(c + w * .42, c + w - .1, g, alto, .02, .1, MAD); poste(c - w + .16, 1.9, alto, [.12, .12, .13], .06);
            if (o.y1 - g > 5) { bloco(c - w * .8, c + w * .8, g + 3.7, Math.min(o.y1 - .35, g + 5.7), .02, .07, VID, [7, 0, 3, 0]); bloco(c - w, c + w, alto + .28, alto + 1.2, 2.02, 2.07, VID, [7, 0, 3, 0]); }
          } else if (sorte(3) < .42) {
            const w = Math.min(L - .1, 1.5 + sorte(4) * 2.4), c = (sorte(5) - .5) * 2 * (L - w - .1), F = 1.75, a = g + 2.72, b = g + 2.38, cor = TELHA[S % 97 % 5], pau = sorte(6) < .5 ? MAD : BR, A7 = [7, 0, 0, 0];
            det.face([P(c - w - .2, a, 0), P(c + w + .2, a, 0), P(c + w + .2, b, F + .25), P(c - w - .2, b, F + .25)], [0, 1, 0], cor, [[0, .6], [w / 1.6, .6], [w / 1.6, 0], [0, 0]], A7); det.face([P(c - w - .2, a - .08, 0), P(c + w + .2, a - .08, 0), P(c + w + .2, b - .08, F + .25), P(c - w - .2, b - .08, F + .25)], [0, -1, 0], MAD, uv, pl);
            bloco(c - w - .1, c + w + .1, b - .2, b - .06, F - .06, F + .06, pau); poste(c - w, F, b - .1, pau); poste(c + w, F, b - .1, pau); if (w > 2.2) poste(c, F, b - .1, pau);
            bloco(c - w - .15, c + w + .15, g - .4, g + .07, 0, F + .2, [.42, .30, .24]);
          }
        }
        if (sorte(7) < .17 && !o.nova) { const i = (sorte(8) - .5) * L, t = o.y1 + (o.telhado ? .5 : 1), f = -2 * H - .55; bloco(i - .5, i + .5, g - 1, t, f, f + .6, TIJ); bloco(i - .6, i + .6, t, t + .12, f - .1, f + .7, [.4, .39, .36]); }
        const alongX = o.a >= o.b, ex = alongX ? [o.c, o.s] : [-o.s, o.c], ey = [-ex[1], ex[0]], R = (i, j, y) => [o.x + ex[0] * i + ey[0] * j, y, o.z + ex[1] * i + ey[1] * j], topo = o.telhado ? o.parede + o.cai : o.y1;
        if (sorte(9) < .3 && !o.nova) {   // parabólica: haste e prato virado para o norte
          const [x, , z] = R(o.longo * .2 * (sorte(10) < .5 ? -1 : 1), 0, 0), y = topo + .62, q = [], N = [.25, .62, -.74], u = [.947, 0, .32], w = [N[1] * u[2], N[2] * u[0] - N[0] * u[2], -N[1] * u[0]];
          for (let k = 0; k < 9; k++) { const a = k * .698; q.push([0, 1, 2].map(e => [x, y, z][e] + (u[e] * Math.cos(a) + w[e] * Math.sin(a)) * .58)); }
          const e = q.map(() => [0, 0]); det.face(q, N, [.5, .5, .48], e, pl); det.face(q.map(p => p.map((t, k) => t - N[k] * .03)), N.map(t => -t), [.34, .34, .33], e, pl);
          for (const [dx, dz] of [[.03, 0], [0, .03]]) for (const l of [1, -1]) det.face([[x - dx, y - .75, z - dz], [x + dx, y - .75, z + dz], [x + dx, y, z + dz], [x - dx, y, z - dz]], [dz * l, 0, dx * l], [.3, .3, .3], uv, pl);
        }
        if (o.telhado && sorte(11) < .22 && o.curto > 2.4) {      // aquecedor solar: placas e boiler
          const l = Math.sin(Math.atan2(ey[1], ey[0])) < 0 ? 1 : -1, b = o.curto, y = j => topo - (o.cai) * j / b + .13, c = o.longo * .15 * (sorte(12) - .5);
          for (const k of [-1, 1]) det.face([R(c + k * .62 - .55, l * b * .78, y(b * .78)), R(c + k * .62 + .55, l * b * .78, y(b * .78)), R(c + k * .62 + .55, l * b * .34, y(b * .34)), R(c + k * .62 - .55, l * b * .34, y(b * .34))], [0, 1, 0], [.012, .02, .05], uv, pl);
          const t = y(b * .24) + .12, J = l * b * .24; for (let k = 0; k < 7; k++) { const a0 = k * .898, a1 = a0 + .898, p = (a, i) => R(c + i, J + Math.cos(a) * .24, t + Math.sin(a) * .24); det.face([p(a0, -1), p(a0, 1), p(a1, 1), p(a1, -1)], [ey[0] * Math.cos(a0 + .45), Math.sin(a0 + .45), ey[1] * Math.cos(a0 + .45)], [.78, .78, .76], uv, pl); }
        }
        // jardim: arbustos perto da parede e, com espaço, uma fruteira
        if (livre > 1.6) {
          const n = 2 + (sorte(13) * 4 | 0);
          for (let k = 0; k < n; k++) {
            const i = (sorte(20 + k) * 2 - 1) * (L + .8), arv = k === 0 && livre > 5 && sorte(14) < .4, f = arv ? 3 + sorte(15) * (livre - 4) : visita ? 2.6 + sorte(30 + k) * 1.2 : sorte(30 + k) < .5 ? .7 : Math.min(livre, 2.4 + sorte(40 + k) * 2);
            if (visita && Math.abs(i) < 1.6 || !visita && !arv && Math.abs(i) < .8 && f < 1.5) continue;
            const [x, , z] = P(i, 0, f); if (!verde(x, z) || naRua(x, z)) continue;
            const alto = arv ? 3 + sorte(16) * 1.8 : .6 + sorte(50 + k) * .8;
            plantas.push(Math.round(x / .05), Math.round(z / .05), Math.round((altura(x, z) - .1) / HU), Math.round(alto * 10), Math.round((arv ? alto * .42 : .45 + sorte(60 + k) * .4) * 10));
          }
        }
      }
      return plantas;
    }

    /** Muros de frente: alvenaria, mureta com grade, cerca viva; portão de carro e um vão para gente. */
    function muros(m, altura, det, caixas) {
      const COR = [0xf1ede2, 0xe6dcc8, 0xd9d4c8, 0xf6f4ee, 0xdcc7a6, 0xc9cfcc, 0xcfa98a, 0xbdb7aa].map(lin), FERRO = [0x2b2e30, 0x4a4d4f, 0xd8d8d4, 0x5a3d28].map(lin), CONC = lin(0xb9b4a8), VERDE = [.85, .82, .62];
      for (let r = 0; r < m.length; r += 5) {
        const x0 = m[r] * .05, z0 = m[r + 1] * .05, x1 = m[r + 2] * .05, z1 = m[r + 3] * .05, sem = m[r + 4], L = Math.hypot(x1 - x0, z1 - z0);
        if (L < 2) continue;
        const tx = (x1 - x0) / L, tz = (z1 - z0) / L, tipo = sem % 11, cerca = tipo === 7, grade = tipo > 3 && tipo < 7, H = cerca ? 1.25 + sem % 5 * .1 : grade ? .55 : tipo === 8 ? 2.15 : tipo > 8 ? .75 : 1.25 + sem % 6 * .13, alto = grade ? 1.75 : H, g = cerca ? .28 : .075, cor = cerca ? VERDE : COR[(sem >> 3) % 8], ferro = FERRO[(sem >> 5) % 4];
        const P = (d, f, dy) => { const x = x0 + tx * d, z = z0 + tz * d; return [x - tz * f, altura(x, z) + dy, z + tx * f]; };
        const pano = (a, b, baixo, cima, meia, c, cel, passoU, tampa) => {
          const n = Math.max(1, Math.ceil((b - a) / 4)), aux = [7, 0, cel, 0];
          for (let k = 0; k < n; k++) {
            const d0 = a + (b - a) * k / n, d1 = a + (b - a) * (k + 1) / n, u0 = d0 / passoU, u1 = d1 / passoU, vt = tampa ? (cima - baixo) / 3.2 : 1, uv = [[u0, 0], [u1, 0], [u1, vt], [u0, vt]];
            for (const l of meia ? [1, -1] : [1]) det.face([P(d0, l * meia, baixo), P(d1, l * meia, baixo), P(d1, l * meia, cima), P(d0, l * meia, cima)], [-tz * l, 0, tx * l], c, uv, aux);
            if (meia) for (const [d, l] of [[d0, -1], [d1, 1]]) if (l < 0 ? !k : k === n - 1) det.face([P(d, -meia, baixo), P(d, meia, baixo), P(d, meia, cima), P(d, -meia, cima)], [tx * l, 0, tz * l], c, [[0, 0], [meia * 2 / passoU, 0], [meia * 2 / passoU, vt], [0, vt]], aux);
            if (tampa) det.face([P(d0, -meia - tampa, cima), P(d1, -meia - tampa, cima), P(d1, meia + tampa, cima), P(d0, meia + tampa, cima)], [0, 1, 0], cerca ? c : CONC, [[u0, 0], [u1, 0], [u1, .1], [u0, .1]], aux);
          }
        };
        const pilar = d => { const q = .17; pano(d - q, d + q, -.4, alto + .12, q, cor, 1, 3.2, .04); for (const l of [1, -1]) det.face([P(d + l * q, -q, -.4), P(d + l * q, q, -.4), P(d + l * q, q, alto + .12), P(d + l * q, -q, alto + .12)], [tx * l, 0, tz * l], cor, [[0, 0], [.1, 0], [.1, .5], [0, .5]], [7, 0, 1, 0]); };
        const caixa = (a, b) => { const e = P((a + b) / 2, 0, 0); caixas.push(e[0], e[2], (b - a) / 2, .12, tx, tz, 0, e[1] - .5, e[1] + alto); };
        const cheio = (a, b) => { if (b - a < .3) return; pano(a, b, -.4, H, g, cor, cerca ? 6 : 1, cerca ? 1.4 : 3.2, cerca ? 0.001 : .035); if (grade) pano(a, b, H, alto, 0, ferro, 5, 1.6, 0); caixa(a, b); };
        if (L < 7.5) { cheio(0, L); continue; }
        // portão de carro numa ponta, passagem de gente ao lado
        const vira = sem & 1, a = vira ? L - 3.7 : .7, b = a + 3, c = vira ? a - 1.45 : b + .35, d = c + 1.1;
        cheio(0, Math.min(a, c) - .17); cheio(Math.max(b, d) + .17, L);
        pilar(Math.min(a, c) - .17); pilar(Math.max(b, d) + .17); pilar(vira ? a - .17 : b + .17);
        const pt = Math.max(1.5, Math.min(2.1, alto + .1));
        if (tipo % 3) pano(a, b, .06, pt, 0, ferro, 7, 3, 0); else pano(a, b, .06, pt, 0, ferro, 5, 1.5, 0);
        caixa(a, b);
      }
    }

    self.onmessage = async ({ data: { continente = false, chave, b64, N, passo, marcos, livres, calcadao = [], obras = [], semMuro = [], marcas = [], abertas = [], moderno = false, copa = null, projetos = [], antigos = [] } }) => { CONT = continente;
      const t0 = performance.now();
      try {
        const bin = atob(b64), z = new Uint8Array(bin.length);
        for (let k = 0; k < z.length; k++) z[k] = bin.charCodeAt(k);
        const buf = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
        const nc = new Uint32Array(buf, 0, 1)[0], cab = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, nc)));
        const TA = { i2: Int16Array, u2: Uint16Array, u1: Uint8Array };
        const s = k => { const e = cab.s[k]; return e && new TA[e[0]](buf, 4 + nc + e[1], e[2] / TA[e[0]].BYTES_PER_ELEMENT); };
        // terreno das obras próprias: aplaina o relevo antes de tudo e tira o que havia no lote
        const na = (o, x, z) => { const c = Math.cos(o[4]), d = Math.sin(o[4]), p = x - o[0], q = z - o[1]; return Math.hypot(Math.max(0, Math.abs(p * c + q * d) - o[2]), Math.max(0, Math.abs(q * c - p * d) - o[3])); };
        const noLote = (x, z) => obras.some(o => na(o, x, z) < 1.5);
        const h = obras.length ? s("h").slice() : s("h");
        for (const o of obras) if (o[5] !== null) for (let k = 0; k < h.length; k++) { const f = na(o, k % N * passo, Math.floor(k / N) * passo) / o[6]; if (f < 1) { const v = f * f * (3 - 2 * f); h[k] = Math.round(((o[5] - .07) * (1 - v) + h[k] * HU * v) / HU); } }
        let plantas = s("a")?.slice() ?? null;
        if (plantas && obras.length) { const l = []; for (let k = 0; k < plantas.length; k += 5) if (!noLote(plantas[k] * .05, plantas[k + 1] * .05)) for (let q = 0; q < 5; q++) l.push(plantas[k + q]); plantas = plantas.constructor.from(l); }
        const res = { chave, h: h.slice(), solo: relevo(h, N, passo), arvores: plantas, caixas: null };
        const altura = (x, z) => { const u = Math.max(0, Math.min(N - 1.001, x / passo)), v = Math.max(0, Math.min(N - 1.001, z / passo)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * N + i, h0 = h[k], h1 = h[k + 1], h2 = h[k + N], h3 = h[k + N + 1]; return (a + b <= 1 ? h0 + (h1 - h0) * a + (h2 - h0) * b : h3 + (h2 - h3) * (1 - a) + (h1 - h3) * (1 - b)) * HU + .07; };
        if (s("vi") || s("e")) Object.assign(res, vias(s("vi") ?? [], s("vs"), s("vy"), s("vf"), (N - 1) * passo, altura, livres, s("e")));
        const det = conta(), out = [], topos = [], lares = [];
        // distância até a beira da rua de carro mais próxima: diz qual é a frente de cada torre
        let eixos = null;
        const ateRua = (x, z) => {
          if (!eixos) { eixos = []; const vi = s("vi") ?? [], vs = s("vs"); for (let r = 0, k = 0; r < vi.length; r += 7) { const n = vi[r]; if (vi[r + 1] < 3 && !vi[r + 4]) for (let q = 0; q + 1 < n; q++) { const e = (k + q) * 4; eixos.push([vs[e] * .05, vs[e + 1] * .05, vs[e + 4] * .05, vs[e + 5] * .05, vi[r + 5] / 20]); } k += n; } }
          let m = 1e9; for (const [a, b, c, d, w] of eixos) { const ux = c - a, uz = d - b, q = Math.max(0, Math.min(1, ((x - a) * ux + (z - b) * uz) / (ux * ux + uz * uz || 1))); m = Math.min(m, Math.hypot(x - a - ux * q, z - b - uz * q) - w); }
          return m;
        };
        if (s("bi")) {
          res.predio = casas(s("bi"), s("bp"), s("bt"), s("bc"), det, marcos, topos, calcadao, obras.length ? noLote : null, marcas, moderno, lares, altura, ateRua, projetos, res.torres = [], antigos.length ? (x, z) => antigos.find(q => Math.hypot(x - q[0], z - q[1]) < q[2]) : null);
          // caixas de colisão: x, z, meia-largura, meia-profundidade, cos, sen, tipo, base, topo
          const bi = s("bi"), bc = s("bc");
          for (let r = 0, c = 0, e = 0; r < bi.length; e++) {
            const n = bi[r + 2], y0 = (bi[r + 4] << 16 >> 16) * HU, y1 = topos[e] ?? (bi[r + 5] << 16 >> 16) * HU;
            for (let k = 0; k < n; k++, c += 7) if (y1 > y0) out.push(bc[c] * .05, bc[c + 1] * .05, bc[c + 2] * .05, bc[c + 3] * .05, bc[c + 4] * U, bc[c + 5] * U, bc[c + 6], y0, y1);
            r += 6 * (1 + (bi[r] & 255));
          }
        }
        if (s("m")) muros(obras.length || semMuro.length ? s("m").filter((_, k, m) => { k -= k % 5; return !semMuro.includes(k / 5) && !noLote((m[k] + m[k + 2]) * .025, (m[k + 1] + m[k + 3]) * .025); }) : s("m"), altura, det, out);
        if (lares.length && s("vi")) {
          const cl = s("k"), lc = (N - 1) * passo / 2, novas = enfeites(lares, s("vi"), s("vs"), abertas, (x, z) => { const c = cl?.[Math.min(lc - 1, z / 2 | 0) * lc + Math.min(lc - 1, x / 2 | 0)]; return x > 0 && z > 0 && (c === 2 || c === 5 || c === 6); }, altura, det, out);
          if (novas.length) { const a = new Int16Array((plantas?.length ?? 0) + novas.length); if (plantas) a.set(plantas); a.set(novas, plantas?.length ?? 0); res.arvores = plantas = a; }
        }
        res.detalhe = fecha(det);
        if (copa) {
          const q = atob(copa), u = new Uint8Array(q.length); for (let k = 0; k < u.length; k++) u[k] = q.charCodeAt(k);
          const d = new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer()), c = res.copa = new Uint8Array(2601);
          for (let k = 0; k < 2601; k++) c[k] = obras.length && noLote(k % 51 * 10, (k / 51 | 0) * 10) ? 0 : k & 1 ? d[k >> 1] >> 4 : d[k >> 1] & 15;
          const id = new Int32Array(2601).fill(-1), P = [], NN = [], I = [], J = [], alto = (i, j) => { const x = Math.max(0, Math.min(50, i)), z = Math.max(0, Math.min(50, j)), v = c[z * 51 + x], o = Math.sin(x * 3.1 + z * 7.7) * .9; return altura(Math.min(499.9, x * 10), Math.min(499.9, z * 10)) + (v ? (v * 1.5 + 1) * .9 + o : -.6); };
          const vert = (i, j) => { const k = j * 51 + i; if (id[k] < 0) { id[k] = P.length / 3; P.push(i * 10, alto(i, j), j * 10); const gx = (alto(i - 1, j) - alto(i + 1, j)) / 20, gz = (alto(i, j - 1) - alto(i, j + 1)) / 20, L = Math.hypot(gx, 1, gz); NN.push(gx / L * 127, 127 / L, gz / L * 127); } return id[k]; };
          for (const [passo, l] of [[1, I], [2, J]]) for (let j = 0; j < 50; j += passo) for (let i = 0; i < 50; i += passo) { const n = [[0, 0], [passo, 0], [0, passo], [passo, passo]].reduce((s, [a, b]) => s + (c[(j + b) * 51 + i + a] > 0), 0); if (n < 2) continue; const a = vert(i, j), b = vert(i + passo, j), e = vert(i, j + passo), f = vert(i + passo, j + passo); l.push(a, e, b, b, e, f); }
          if (P.length) res.mata = { e: esfera(P), p: new Float32Array(P), n: new Int8Array(NN), i: new Uint16Array(I), longe: new Uint16Array(J) };
        }
        if (out.length) res.caixas = new Float32Array(out);
        // tipo de chão: R areia, G verde, B piso
        const cl = s("k"), lc = (N - 1) * passo / 2, px = new Uint8ClampedArray(lc * lc * 4);
        for (let k = 0; k < lc * lc; k++) { const c = cl ? cl[k] : 0; px[k * 4] = c === 1 || c === 7 ? 255 : 0; px[k * 4 + 1] = c === 2 || c === 5 || c === 6 ? 255 : 0; px[k * 4 + 2] = c === 3 || c === 7 ? 255 : 0; px[k * 4 + 3] = 255; }
        res.classe = cl ? cl.slice() : null;
        res.tipo = await createImageBitmap(new ImageData(px, lc, lc));
        const f = s("f");
        if (f) res.foto = await createImageBitmap(new Blob([f], { type: "image/jpeg" }));
        res.ms = performance.now() - t0;
        const mover = [res.h.buffer];
        const anda = o => { for (const k in o) { const q = o[k]; if (q?.buffer && q !== res.h) mover.push(q.buffer); else if (q && typeof q === "object" && !ArrayBuffer.isView(q) && !(q instanceof ImageBitmap)) anda(q); } };
        anda({ s: res.solo, a: res.chao, b: res.asfalto, c: res.pintura, d: res.predio, e: res.detalhe, h: res.passeio, i: res.fios, j: res.postes, k: res.calcada, l: res.classe, f: res.arvores, g: res.caixas, m: res.mata, n: res.copa });
        if (res.foto) mover.push(res.foto);
        mover.push(res.tipo);
        self.postMessage(res, [...new Set(mover)]);
      } catch (erro) { self.postMessage({ chave, erro: String(erro?.stack ?? erro) }); }
    };
  }
  const worker = new Worker(URL.createObjectURL(new Blob([`self.HU=${D.unid};self.FIO=${MEIO_FIO};(${trabalhador})();`], { type: "text/javascript" })));

  // ---------------------------------------------------------------- materiais e montagem
  let dbg = null, T = null, M = null, raiz = null, Inst = null, Tex = null;
  const fila = [];                        // tarefas curtas de montagem
  function textura(img, { mapa = false, linear = false } = {}) {
    const t = new Tex(img);
    if (!linear) t.colorSpace = "srgb";
    t.flipY = !(img instanceof ImageBitmap);
    if (!mapa) t.wrapS = t.wrapT = 1000;
    t.generateMipmaps = true;
    t.minFilter = 1008;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  }
  let fotos = null;                       // texturas de perto, decodificadas durante a abertura
  const imagens = V.imagens();
  /** Chamado uma vez na abertura do jogo, com a cena já criada. */
  async function preparar() {
    dbg = window.__mtaDebug;
    if (T) return;
    fotos = await imagens;
    T = dbg.T3;
    dbg.scene.traverse(o => {
      if (!Inst && o.isInstancedMesh) Inst = o.constructor;
      if (!Tex) for (const m of [o.material].flat()) if (m?.map?.isTexture && !m.map.isDataTexture && !m.map.isCompressedTexture) { let P = m.map.constructor; while (Object.getPrototypeOf(P)?.prototype?.isTexture) P = Object.getPrototypeOf(P); Tex = P; }
    });
    if (!Inst || !Tex) throw Error("Ilha: classes do three.js não encontradas");
    const mat = o => new T.StandardMaterial({ vertexColors: true, roughness: .92, metalness: 0, ...o });
    const desvio = k => ({ polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k * 2 });
    M = {
      chao: V.calcada(T, textura, fotos, desvio(1)), passeio: V.calcada(T, textura, fotos, {}), asfalto: V.rua(T, textura, fotos, desvio(2)),
      pintura: V.tinta(T, desvio(3)), predio: V.predio(T, textura), detalhe: V.predio(T, textura, true), solo: V.chao(T, textura, fotos), planta: V.planta(T, textura), mata: V.mata(T), poste: mat({ roughness: .85 }), fios: new T.BasicMaterial({ color: 0x15171a, side: 2 }),
    };
    // variantes que somem dentro dos térreos abertos; o ladrilho troca de material enquanto tiver uma sala
    const furados = new Map([[M.predio, V.predio(T, textura, false, true)], [M.detalhe, V.predio(T, textura, true, true)]]);
    window.MTAIlhaRecorte = { furar(t, liga) {
      t.furado = liga;
      t.grupo.traverse(o => { if (!o.isMesh) return; for (const [a, b] of furados) if (o.material === (liga ? a : b)) { o.material = liga ? b : a; return; } });
      if (t.mat) { t.mat.userData.furado = liga; t.mat.needsUpdate = true; }
    } };
    raiz = new T.Group();
    raiz.name = "ilha-real";
    dbg.scene.add(raiz);
    aquecer([...furados.values()]);
    prepararIndices();
    prepararArvore();
    prepararPoste();
    prepararPontes();
    prepararPainel();
    window.MTAIlhaLugares?.preparar({ T, V, textura, material: M.predio, raiz, altura: height, pronto: (x, z) => tiles.get(Math.floor((x - OX) / LADO) + "_" + Math.floor(z / LADO))?.montado });
    for (const [t, r] of espera.splice(0)) if (tiles.get(t.chave) === t) montar(t, r);
  }

  /** Âncoras: um triângulo sem área por material da ilha. O programa da placa de vídeo é feito já na abertura e, como a âncora do chão
      nunca é descartada, não se perde quando os ladrilhos antigos saem da memória (antes: 0,6 s de tela parada a cada chegada). */
  function aquecer(outros) {
    const c = document.createElement("canvas"); c.width = c.height = 4;
    const g = new T.BufferGeometry(), at = (n, v) => new T.BufferAttribute(new Float32Array(3 * n).fill(v), n), ancoras = new T.Group();
    for (const [nome, n, v] of [["position", 3, 0], ["normal", 3, .577], ["color", 3, 1], ["uv", 2, 0], ["aux", 4, 0]]) g.setAttribute(nome, at(n, v));
    const chao = furado => { const m = M.solo(textura(c, { mapa: true }), textura(c, { mapa: true, linear: true })); m.userData.furado = furado; return m; };
    for (const m of [...Object.values(M).filter(m => m?.isMaterial), ...outros, chao(false), chao(true)]) {
      const o = new T.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = m !== M.fios; o.matrixAutoUpdate = false; ancoras.add(o);
    }
    ancoras.name = "ancoras"; raiz.add(ancoras);
    // depois de desenhadas algumas vezes já cumpriram o papel: ficam guardadas, sem custo por quadro
    const fim = setInterval(() => { if (dbg.state === "play" && est.montados > 4) { clearInterval(fim); setTimeout(() => { ancoras.visible = false; }, 4000); } }, 500);
  }

  let indices = null;
  function prepararIndices() {
    indices = [1, 4].map(salto => {
      const m = (N - 1) / salto + 1, q = m - 1, a = [];
      for (let z = 0; z < q; z++) for (let x = 0; x < q; x++) { const k = z * m + x; a.push(k, k + m, k + 1, k + 1, k + m, k + m + 1); }
      const s = m * m, borda = (de, ate, inv) => { for (let k = 0; k < q; k++) { const a0 = de(k), a1 = de(k + 1), b0 = ate + k, b1 = ate + k + 1; inv ? a.push(a0, b0, a1, a1, b0, b1) : a.push(a0, a1, b0, a1, b1, b0); } };
      borda(k => k, s, false); borda(k => (m - 1) * m + k, s + m, true); borda(k => k * m, s + 2 * m, true); borda(k => k * m + m - 1, s + 3 * m, false);
      return new T.BufferAttribute(new Uint16Array(a), 1);
    });
  }
  let geoArvore = null, geoPoste = null;
  /** Junta formas simples numa geometria só, com cor por vértice; "mexe" posiciona cada ponto. */
  function juntar(partes) {
    const p = [], n = [], c = [], i = [];
    let v = 0;
    for (const [g, cor, mexe, claro = 0] of partes) {
      const P = g.attributes.position, G = g.attributes.normal;
      for (let k = 0; k < P.count; k++) { const q = mexe(P.getX(k), P.getY(k), P.getZ(k)), t = 1 + claro * G.getY(k); p.push(...q); n.push(G.getX(k), G.getY(k), G.getZ(k)); c.push(cor[0] * t, cor[1] * t, cor[2] * t); }
      for (const q of g.index.array) i.push(q + v);
      v += P.count;
      g.dispose();
    }
    const geo = new T.BufferGeometry();
    for (const [nome, a] of [["position", p], ["normal", n], ["color", c]]) geo.setAttribute(nome, new T.BufferAttribute(new Float32Array(a), 3));
    geo.setIndex(i);
    return geo;
  }
  // poste de concreto com cruzeta, braço e luminária; x aponta para a rua
  function prepararPoste() {
    const conc = [.40, .39, .36], metal = [.22, .23, .24];
    geoPoste = juntar([
      [new T.Cylinder(.09, .15, 8.8, 7), conc, (x, y, z) => [x, y + 4.4, z]],
      [new T.Box(1.9, .1, .1), [.2, .15, .1], (x, y, z) => [x, y + 8.05, z]],
      [new T.Box(1.7, .07, .07), metal, (x, y, z) => [x + .85, y + 6.7 + (x + .85) * .18, z]],
      [new T.Box(.62, .1, .24), [.75, .76, .74], (x, y, z) => [x + 1.9, y + 7.0, z]],
    ]);
  }
  /** Luz do poste à noite: clarão na luminária e poça de luz quente no chão. Usa as mesmas posições dos postes. */
  let geoClarao = null, fatorLuz = 1, luzPropria = false;
  function prepararClarao() {
    const cv = document.createElement("canvas"); cv.width = cv.height = 128; const g = cv.getContext("2d"), q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [p, a] of [[0, 1], [.12, .78], [.35, .36], [.65, .10], [1, 0]]) q.addColorStop(p, `rgba(${255 * a | 0},${205 * a | 0},${138 * a | 0},1)`); g.fillStyle = q; g.fillRect(0, 0, 128, 128);
    const mapa = textura(cv, { mapa: true }), P = [], U = [], C = [], I = [], face = (pts, c) => { const o = P.length / 3; pts.forEach((p, i) => { P.push(...p); U.push([0, 1, 1, 0][i], [0, 0, 1, 1][i]); C.push(c, c, c); }); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    const x = 2.6, r = 8.5, l = 1.9, y = 6.95, h = .8;
    face([[x - r, .22, -r], [x + r, .22, -r], [x + r, .22, r], [x - r, .22, r]], .34); face([[l - h, y - h, 0], [l + h, y - h, 0], [l + h, y + h, 0], [l - h, y + h, 0]], 1); face([[l, y - h, -h], [l, y - h, h], [l, y + h, h], [l, y + h, -h]], 1);
    geoClarao = new T.BufferGeometry(); geoClarao.setAttribute("position", new T.BufferAttribute(new Float32Array(P), 3)); geoClarao.setAttribute("uv", new T.BufferAttribute(new Float32Array(U), 2)); geoClarao.setAttribute("color", new T.BufferAttribute(new Float32Array(C), 3)); geoClarao.setIndex(I);
    M.clarao = new T.BasicMaterial({ map: mapa, vertexColors: true, transparent: true, depthWrite: false, side: 2, blending: 2, fog: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
  }
  let geoPalmeira = null, capim = null;
  function prepararArvore() {
    geoArvore = V.geoArvore(T);
    geoPalmeira = V.geoPalmeira(T);
    capim = new Inst(V.geoCapim(T), M.planta, CAPIM);
    capim.count = 0;
    capim.frustumCulled = false;
    capim.receiveShadow = true;
    capim.matrixAutoUpdate = false;
    raiz.add(capim);
  }
  /** Capim ao redor do jogador: ralo no gramado, alto no mato. Refeito a cada poucos metros. */
  const CAPIM = 3600, RAIO_CAPIM = 27, VAO = .82;
  // ---------------------------------------------------------------- mata fechada em volta do jogador, com tronco sólido
  const RAIO_MATA = 98, VAO_MATA = 5.7, MATA = 1000;
  let mata = null, mataX = NaN, mataZ = NaN, mataEm = 0, troncos = [];
  /** Altura da copa (m) neste ponto, ou 0. */
  function copaEm(x, z) {
    const t = tiles.get(Math.floor((x - OX) / LADO) + "_" + Math.floor(z / LADO));
    if (!t?.copa) return 0;
    const v = t.copa[Math.round((z - t.z) / 10) * 51 + Math.round((x - t.x) / 10)];
    return v && t.classe?.[((z - t.z) / CLASSE | 0) * (LADO / CLASSE) + ((x - t.x) / CLASSE | 0)] === 5 ? v * 1.5 + 1 : 0;
  }
  let pontesDeCarro = null;
  function plantarMata(X, z) {
    if (Math.hypot(X - mataX, z - mataZ) < 9 && mataEm === est.montados) return;
    if (!mata) { mata = new Inst(geoArvore, M.planta, MATA); mata.name = "mata perto"; mata.frustumCulled = false; mata.castShadow = mata.receiveShadow = true; mata.matrixAutoUpdate = false; raiz.add(mata); }
    mataX = X; mataZ = z; mataEm = est.montados;
    const col = dbg.world.col, e = mata.instanceMatrix.array, a0 = Math.round(X / VAO_MATA), b0 = Math.round(z / VAO_MATA), n = Math.ceil(RAIO_MATA / VAO_MATA), novos = [];
    // árvore debaixo de ponte não fura o tabuleiro
    pontesDeCarro ??= ruas.filter(e => e.bridge && e.tipo <= 3);
    const vaos = pontesDeCarro.filter(e => Math.hypot((e.a.x + e.b.x) / 2 - X, (e.a.z + e.b.z) / 2 - z) < RAIO_MATA + e.len / 2 + 12);
    let k = 0;
    for (let b = b0 - n; b <= b0 + n; b++) for (let a = a0 - n; a <= a0 + n; a++) {
      const h = Math.abs(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1, h2 = h * 97 % 1, x = (a + (h - .5) * .8) * VAO_MATA, y = (b + (h2 - .5) * .8) * VAO_MATA, d = Math.hypot(x - X, y - z);
      if (d > RAIO_MATA || k >= MATA) continue;
      const c = copaEm(x, y);
      if (!c) continue;
      const alt = Math.min(19, c * (.8 + .4 * h2)), raio = 1.7 + alt * .17 + h * .7, g = h * 6.28, co = Math.cos(g) * raio, si = Math.sin(g) * raio, chao = height(x, y) - SOLO;
      if (vaos.length && vaos.some(p => chao + alt > Math.min(p.a.h, p.b.h) - .8 && projetar(p, x, y).d < p.w / 2 + raio + .6)) continue;
      e.set([co, 0, -si, 0, 0, alt, 0, 0, si, 0, co, 0, x, chao, y, 1], k++ * 16);
      if (d < 46) novos.push([x, y, Math.min(.4, .12 + alt * .02), chao, alt]);
    }
    mata.count = k; mata.visible = k > 0; mata.instanceMatrix.needsUpdate = true;
    // só os troncos por perto seguram gente e carro
    if (troncos.length) { const fora = new Set(troncos), vistos = new Set(); for (const c of troncos) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) vistos.add(col._key(Math.floor(c.x / col.cell) + i, Math.floor(c.z / col.cell) + j)); for (const q of vistos) { const l = col.map.get(q); if (l) { const r = l.filter(c => !fora.has(c)); if (r.length) col.map.set(q, r); else col.map.delete(q); } } col.all = col.all.filter(c => !fora.has(c)); }
    troncos = novos.map(([x, y, r, c, alt]) => col.addCircle(x, y, r, c - .5, c + alt * .8, "árvore"));
  }
  let capimX = NaN, capimZ = NaN, capimEm = 0;
  function plantarCapim(X, z) {
    if (dbg.player.pos.y - height(X, z) > 60) { capim.visible = false; capimX = NaN; return; }        // do alto o tufo não se vê
    const terreos = window.MTAIlhaTerreos, em = est.montados + (terreos?.est.trocas ?? 0) * 1e5;
    if (Math.hypot(X - capimX, z - capimZ) < 3 && capimEm === em) return;
    capimX = X; capimZ = z; capimEm = em;
    const e = capim.instanceMatrix.array, a0 = Math.round(X / VAO), b0 = Math.round(z / VAO), n = Math.ceil(RAIO_CAPIM / VAO);
    let k = 0;
    for (let b = b0 - n; b <= b0 + n; b++) for (let a = a0 - n; a <= a0 + n; a++) {
      const h = Math.abs(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1, h2 = h * 97 % 1, x = (a + h - .5) * VAO, y = (b + h2 - .5) * VAO, d = Math.hypot(x - X, y - z);
      if (d > RAIO_CAPIM || k >= CAPIM) continue;
      const t = tiles.get(Math.floor((x - OX) / LADO) + "_" + Math.floor(y / LADO)), c = t?.classe?.[((y - t.z) / CLASSE | 0) * (LADO / CLASSE) + ((x - t.x) / CLASSE | 0)];
      if (c !== 2 && c !== 5 || c === 2 && h2 > .72 || height(x, y) < .75 || terreos?.abertos.length && terreos.piso(x, y) !== null || window.MTAIlhaPostos?.calcado(x, y) || window.MTAIlhaObras?.dentro(x - OX, y) || t.calcada?.[(y - t.z | 0) * LADO + (x - t.x | 0)]) continue;
      const some = Math.min(1, (RAIO_CAPIM - d) / 9), alt = (c === 2 ? .09 + .10 * h : .24 + .42 * h) * some, l = (c === 2 ? .5 : .8) * (.7 + .6 * h2) * (.5 + .5 * some), g = h * 6.28, co = Math.cos(g) * l, si = Math.sin(g) * l;
      e.set([co, 0, -si, 0, 0, alt, 0, 0, si, 0, co, 0, x, height(x, y) - SOLO - .01, y, 1], k++ * 16);
    }
    capim.count = k;
    capim.visible = k > 0;
    capim.instanceMatrix.needsUpdate = true;
  }
  // tabuleiros: superfícies de rodagem no registro do próprio jogo
  function prepararPontes() {
    window.MTAIlhaMarcos?.pisos?.(OX, dbg.addSurface);
    for (const e of ruas) if (e.bridge) {
      const q = e.eixo ?? [[e.a.x, e.a.z, 0], [e.b.x, e.b.z, e.len]], alt = s => e.a.h + (e.b.h - e.a.h) * s / e.len + .08;
      for (let k = 1; k < q.length; k++) {
        const [ax, az, s0] = q[k - 1], [bx, bz, s1] = q[k];
        dbg.addSurface({ name: "ilha:" + (e.name || "ponte"), cx: (ax + bx) / 2, cz: (az + bz) / 2, ang: Math.atan2(bz - az, bx - ax),
          hl: Math.hypot(bx - ax, bz - az) / 2 + .8, hw: e.w / 2 + 2, h: u => alt(s0 + (s1 - s0) * (u + 1) / 2), deck: true });
      }
    }
  }

  function malha(g, material, t, sombra) {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(g.p, 3));
    geo.setAttribute("normal", new T.BufferAttribute(g.n, 3, true));
    if (g.c) geo.setAttribute("color", new T.BufferAttribute(g.c, 3, true));
    if (g.uv) geo.setAttribute("uv", new T.BufferAttribute(g.uv, 2));
    if (g.a) geo.setAttribute("aux", new T.BufferAttribute(g.a, 4));
    geo.setIndex(g.i.isBufferAttribute ? g.i : new T.BufferAttribute(g.i, 1));
    geo.boundingSphere = geoArvore.boundingSphere.clone();
    geo.boundingSphere.center.set(g.e[0], g.e[1], g.e[2]);
    geo.boundingSphere.radius = g.e[3];
    const m = new T.Mesh(geo, material);
    m.receiveShadow = true;
    m.castShadow = sombra;
    m.matrixAutoUpdate = false;
    t.grupo.add(m);
    return m;
  }

  function montar(t, r) {
    t.h = r.h;
    ultI = NaN;
    t.grupo = new T.Group();
    t.grupo.name = "ilha:" + t.chave;
    t.grupo.position.set(t.x, 0, t.z);
    t.grupo.updateMatrix();
    t.grupo.matrixAutoUpdate = false;
    t.caixas = r.caixas; t.torres = r.torres;
    t.calcada = r.calcada ?? null;
    t.classe = r.classe;
    // poste plantado no meio da pista (encontro de duas ruas) não entra
    if (r.postes) { const a = r.postes, l = []; for (let k = 0; k < a.length; k += 5) { const x = t.x + a[k], z = t.z + a[k + 2]; if (!near(x, z).some(e => !e.bridge && projetar(e, x, z).d < Math.min(e.w / 2 - .15, e.w / 4 + 1.15))) for (let q = 0; q < 5; q++) l.push(a[k + q]); } r.postes = l.length ? new Float32Array(l) : null; }
    t.troncos = { postes: r.postes, plantas: r.arvores };
    const passo = f => fila.push({ t, f });
    passo(() => {
      raiz.add(t.grupo);
      const mat = M.solo(r.foto ? textura(r.foto, { mapa: true }) : null, textura(r.tipo, { mapa: true, linear: true }));
      t.mat = mat;
      t.solo = r.solo.map((g, k) => { g.i = k === 0 && window.MTAIlhaTunel?.abrir(t, r.h, D.unid, indices[0], N, PASSO) || indices[k]; const m = malha(g, mat, t, false); m.visible = false; return m; });
    });
    if (r.predio) passo(() => { malha(r.predio, M.predio, t, true); });
    if (r.chao) passo(() => { malha(r.chao, M.chao, t, false); });
    if (r.asfalto) passo(() => { malha(r.asfalto, M.asfalto, t, false); });
    if (r.passeio) passo(() => { t.passeio = malha(r.passeio, M.passeio, t, false); });
    if (r.pintura) passo(() => { t.pintura = malha(r.pintura, M.pintura, t, false); });
    if (r.detalhe) passo(() => { t.detalhe = malha(r.detalhe, M.detalhe, t, false); });
    if (r.fios) passo(() => { t.fios = malha(r.fios, M.fios, t, false); t.fios.receiveShadow = false; });
    if (r.postes) passo(() => {
      const a = r.postes, n = a.length / 5, m = new Inst(geoPoste, M.poste, n), e = m.instanceMatrix.array;
      for (let k = 0; k < n; k++) { const c = a[k * 5 + 3], z = a[k * 5 + 4]; e.set([c, 0, z, 0, 0, 1, 0, 0, -z, 0, c, 0, a[k * 5], a[k * 5 + 1], a[k * 5 + 2], 1], k * 16); }
      m.computeBoundingSphere();
      m.castShadow = m.receiveShadow = true;
      m.matrixAutoUpdate = false;
      t.grupo.add(m);
      t.postes = m;
      if (!geoClarao) prepararClarao();
      const c = new Inst(geoClarao, M.clarao, n); c.instanceMatrix = m.instanceMatrix; c.computeBoundingSphere(); c.matrixAutoUpdate = false; c.visible = false; c.renderOrder = 4; t.grupo.add(c); t.clarao = c;
    });
    if (r.mata) { t.copa = r.copa; passo(() => { const g = r.mata, m = malha({ e: g.e, p: g.p, n: g.n, i: g.i }, M.mata, t, false), q = m.geometry.index, l = g.longe.length ? new T.BufferAttribute(g.longe, 1) : q; m.name = "mata"; t.mata = m; t.mataNivel = [q, l]; }); }
    if (r.arvores) {
      // na areia e em parte dos jardins, coqueiro; no resto, árvore de copa
      const a = r.arvores, sorte = [[], []], lc = LADO / CLASSE;
      for (let k = 0; k < a.length; k += 5) {
        let praia = false;
        const i = a[k] * .05 / CLASSE | 0, j = a[k + 1] * .05 / CLASSE | 0;
        for (let q = -8; q <= 8 && !praia; q += 4) for (let p = -8; p <= 8; p += 4) if (t.classe?.[Math.max(0, Math.min(lc - 1, j + q)) * lc + Math.max(0, Math.min(lc - 1, i + p))] === 1) praia = true;
        const c = t.classe?.[Math.min(lc - 1, j) * lc + Math.min(lc - 1, i)], h = (a[k] * 7 + a[k + 1] * 13 & 1023) / 1023;
        sorte[+(a[k + 3] >= 24 && (praia ? h < .75 : (c === 2 || c === 3) && h < .16))].push(k);
      }
      sorte.forEach((lista, palma) => lista.length && passo(() => {
        const m = new Inst(palma ? geoPalmeira : geoArvore, M.planta, lista.length), e = m.instanceMatrix.array;
        lista.forEach((o, k) => {
          const alt = palma ? Math.max(5.5, Math.min(12, a[o + 3] * .1)) : a[o + 3] * .1, raio = palma ? 2.5 + alt * .09 : a[o + 4] * .1, g = o * 2.4, c = Math.cos(g) * raio, s = Math.sin(g) * raio;
          e.set([c, 0, -s, 0, 0, alt, 0, 0, s, 0, c, 0, a[o] * .05, a[o + 2] * D.unid, a[o + 1] * .05, 1], k * 16);
        });
        m.computeBoundingSphere();
        m.castShadow = m.receiveShadow = true;
        m.matrixAutoUpdate = false;
        t.grupo.add(m);
        t[palma ? "palmeiras" : "arvores"] = m;
      }));
    }
    for (const q of marcosDe(t.chave)) passo(() => q.erguer({ T, V, textura, geoArvore, planta: M.planta, Inst, material: M.predio, recorte: M.detalhe, grupo: t.grupo, ox: t.x - OX, oz: t.z, solo: (x, z) => height(x + OX, z) - SOLO }));
    passo(() => { t.montado = true; est.montados++; detalhe(t); window.MTAIlhaTorres?.chegou(t); });
  }

  function colidir(t) {
    const col = dbg.world.col, c = t.caixas;
    t.col = [];
    for (const q of marcosDe(t.chave)) for (const [x, z, a, b, ang, y0, y1] of q.caixas) t.col.push(col.addBox(x + OX, z, a, b, ang, y0, y1, "bld"));
    window.MTAIlhaBatidas?.solidos(t, col, f => fila.push({ t, f: () => { if (t.col) f(); } }));
    if (!c) return;
    const lote = 120 * 9, livre = window.MTAIlhaPassagens?.[t.chave]?.[0], fora = livre && new Set(livre.flatMap((v, k) => k % 2 ? [] : [v + "," + livre[k + 1]]));   // paredes que o cadastro punha na faixa de carro
    for (let o = 0; o < c.length; o += lote) fila.push({ t, f: () => {
      if (!t.col) return;
      for (let k = o; k < Math.min(c.length, o + lote); k += 9) if (!fora?.has(Math.round(c[k] * 20) + "," + Math.round(c[k + 1] * 20)))
        t.col.push(col.addBox(t.x + c[k], t.z + c[k + 1], c[k + 2], c[k + 3], Math.atan2(c[k + 5], c[k + 4]), c[k + 7], c[k + 8], c[k + 6] ? "bld" : "parede"));
    } });
  }
  function descolidir(t) {
    if (!t.col?.length) { t.col = null; return; }
    const col = dbg.world.col, fora = new Set(t.col), i0 = Math.floor(t.x / col.cell) - 3, i1 = Math.floor((t.x + LADO) / col.cell) + 3, j0 = Math.floor(t.z / col.cell) - 3, j1 = Math.floor((t.z + LADO) / col.cell) + 3;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const k = col._key(i, j), l = col.map.get(k);
      if (!l) continue;
      const r = l.filter(b => !fora.has(b));
      if (r.length) col.map.set(k, r); else col.map.delete(k);
    }
    col.all = col.all.filter(b => !fora.has(b));
    t.col = null;
  }
  function soltar(t) {
    descolidir(t);
    tiles.delete(t.chave);
    ultI = NaN;
    for (let k = fila.length - 1; k >= 0; k--) if (fila[k].t === t) fila.splice(k, 1);
    if (t.placas) { t.grupo.remove(t.placas); V.soltarPlacas(t.placas); }
    if (t.grupo) {
      raiz.remove(t.grupo);
      t.grupo.traverse(o => { if (o.isInstancedMesh) o.dispose(); else if (o.isMesh) { o.geometry.index = null; o.geometry.dispose(); } });
      t.mat?.map?.image?.close?.();
      t.mat?.map?.dispose();
      t.mat?.userData.tipo?.image?.close?.();
      t.mat?.userData.tipo?.dispose();
      t.mat?.dispose();
    }
    est.soltos++;
  }

  // ---------------------------------------------------------------- quem carregar
  // destinos do menu de pausa; ?ilha=canasvieiras (parte do nome, sem acento) escolhe onde começar
  const plano = v => v.normalize("NFD").replace(/[^a-zA-Z]/g, "").toLowerCase();
  const destinos = D.regioes.flatMap(r => r.destinos.map(([nome, x, z]) => { const c = window.MTAIlhaObras?.chegadas[nome]; return { nome, x: (c?.[0] ?? x) + OX, z: c?.[1] ?? z }; }));
  // "Ir para": praias (na areia, de frente para o mar), shoppings (na porta) e lugares mais visitados (ilha/destinos.js)
  const minhas = window.MTAIlhaAtlantis ? [["Minha casa", "Atlantis Residence · 775", ...window.MTAIlhaAtlantis.mapa(-2.5, 4.6).map(v => +v.toFixed(1)), Math.atan2(.8804, .4743)], ["Minha casa", "Mansão dos Açores", 1613.5, 20903, .35]] : [];
  // agências Unicred: de frente para a porta, na calçada
  const agencias = (window.MTAIlhaLugares?.lista ?? []).filter(q => q.agencia).map(q => ["Unicred", q.agencia, q.x - OX + q.nx * 7, q.z + q.nz * 7, Math.atan2(-q.nx, -q.nz)]);
  const irPara = [...minhas, ...window.MTAIlhaIrPara ?? [], ["Mais visitados", "Pratique · esquina do Itaguaçu", -6365.7, -1557.1, Math.atan2(.997, .075)], ...agencias].map(([grupo, nome, x, z, yaw]) => ({ grupo, nome, x: x + OX, z, yaw }));
  const pedido = plano(params.get("ilha") ?? "");
  const partida = pedido && destinos.find(q => plano(q.nome).includes(pedido)) || destinos.find(q => q.nome === "Açores") || destinos[0];
  const foco = { x: partida.x, z: partida.z };   // ponto de partida, até o jogador entrar na ilha
  const dist = t => Math.hypot(Math.max(t.x - foco.x, 0, foco.x - t.x - LADO), Math.max(t.z - foco.z, 0, foco.z - t.z - LADO));
  // prédios com modelo próprio (ilha-marcos.js), pelo ladrilho em que ficam
  const marcosDe = chave => window.MTAIlhaMarcos?.porLadrilho.get(chave) ?? [];
  let baixando = 0;
  const espera = [];                      // ladrilhos prontos antes de o jogo ter a cena
  const tentativas = new Map();
  function pedir(chave, i, j) {
    const t = { chave, i, j, x: OX + i * LADO, z: j * LADO, cx: OX + (i + .5) * LADO, cz: (j + .5) * LADO, montado: false };
    tiles.set(chave, t);
    baixando++;
    const s = document.createElement("script");
    s.src = base + "t/" + chave + ".js" + (versao ? "?" + versao : "");
    // falhou (arquivo sendo trocado, rede): tenta de novo, cada vez mais espaçado
    s.onerror = () => { baixando--; est.falhas++; t.erro = true; s.remove(); const n = tentativas.get(chave) ?? 0; tentativas.set(chave, n + 1); setTimeout(() => { if (tiles.get(chave) === t && !t.h) tiles.delete(chave); }, Math.min(30000, 1500 * 2 ** n)); };
    s.onload = () => { baixando--; s.remove(); };
    document.head.appendChild(s);
  }
  // os primeiros ladrilhos são pedidos já: o worker os decodifica enquanto o jogo abre
  setTimeout(() => pedirPerto(12, 12));
  function chegou(chave, b64) {
    if (!tiles.has(chave)) return;
    est.baixados++;
    const { x, z } = tiles.get(chave);
    worker.postMessage({ chave, b64, N, passo: PASSO, marcos: marcosDe(chave).flatMap(q => q.pontos.map(p => [p[0] + OX - x, p[1] - z, p[2]])) , calcadao: trechosDeCalcadao(x - OX, z), livres: (window.MTAIlhaMarcos?.semPilar ?? []).map(q => [q[0] + OX - x, q[1] - z, q[2] + OX - x, q[3] - z]), obras: (window.MTAIlhaObras?.perto(x - OX, z, LADO) ?? []).map(o => [o.x + OX - x, o.z - z, o.hl, o.hw, o.ang, o.y, o.borda]), semMuro: window.MTAIlhaPassagens?.[chave]?.[1], marcas: (window.MTAIlhaLugares?.lista ?? []).filter(q => q.cat !== "predio" && q.cat !== "igreja" && q.x > x - 1 && q.x < x + LADO + 1 && q.z > z - 1 && q.z < z + LADO + 1).map(q => [q.x - x, q.z - z, Math.max(q.w, 11) / 2]),
      continente: x - OX < -3400, abertas: (window.MTAIlhaCasas?.perto(x + LADO / 2, z + LADO / 2, LADO * .75) ?? []).map(q => [q.x - x, q.z - z]), copa: window.MTAIlhaMata?.[chave] ?? null, projetos: window.MTAIlhaProjetos?.no(x - OX, z) ?? [], antigos: (window.MTAIlhaProjetos?.antigos ?? []).map(q => [q[0] + OX - x, q[1] - z, q[2]]).filter(q => q[0] > -q[2] && q[0] < LADO + q[2] && q[1] > -q[2] && q[1] < LADO + q[2]), moderno: Math.hypot(x - OX + LADO / 2 - 4900, z + LADO / 2 + 17300) < 1500 });
  }
  worker.onmessage = ({ data: r }) => {
    const t = tiles.get(r.chave);
    if (r.erro) {       // ex.: imagem não decodificada por falta de memória: tenta de novo, com espera crescente
      est.falhas++; console.warn("Ilha: ladrilho", r.chave, r.erro);
      const t = tiles.get(r.chave), n = tentativas.get(r.chave) ?? 0; tentativas.set(r.chave, n + 1);
      setTimeout(() => { if (t && tiles.get(r.chave) === t && !t.h) tiles.delete(r.chave); }, Math.min(30000, 1500 * 2 ** n));
      return;
    }
    if (!t || t.h) { r.foto?.close?.(); r.tipo?.close?.(); return; }
    est.workerMs = Math.max(est.workerMs, r.ms);
    if (T) montar(t, r); else espera.push([t, r]);
  };
  /** Placas azuis com o nome das ruas, em uma esquina de cada cruzamento. */
  const esquinas = new Map();
  for (const n of nos) {
    const nomes = new Map();
    for (const e of n.edges) if (e.name && !nomes.has(e.name)) nomes.set(e.name, e);
    if (nomes.size < 2 || n.edges.length < 3) continue;
    const k = Math.floor((n.x - OX) / LADO) + "_" + Math.floor(n.z / LADO);
    if (!esquinas.has(k)) esquinas.set(k, []);
    esquinas.get(k).push([n, [...nomes.values()].slice(0, 3)]);
  }
  function fazerPlacas(t) {
    t.placas = null;
    const lista = [];
    for (const [n, es] of esquinas.get(t.chave) ?? []) {
      const u = es.map(e => { const s = e.a === n ? 1 : -1; return [e.dx * s, e.dz * s, e.w / 2 + 1.3]; });
      const [a, b] = u, cz = Math.max(.45, Math.abs(a[0] * b[1] - a[1] * b[0]));
      const x = n.x + (a[0] * b[2] + b[0] * a[2]) / cz, z = n.z + (a[1] * b[2] + b[1] * a[2]) / cz;
      lista.push({ x: x - t.x, z: z - t.z, y: height(x, z), faces: es.map((e, k) => [e.name, u[k][0], u[k][1]]) });
    }
    if (!lista.length) return;
    fila.push({ t, f: () => { t.placas = V.placas(T, textura, lista); if (t.placas) t.grupo.add(t.placas); } });
  }

  // ---------------------------------------------------------------- nome da rua na tela
  let ruaAtual = null;
  /** Rua de pedestre do Centro a até `raio` metros da borda: [nome, distância]. */
  const passeios = (window.MTAIlhaMarcosDados?.calcadoes ?? []).map(([nome, w, c]) => ({ nome, w, c, x0: Math.min(...c.filter((_, k) => !(k & 1))), x1: Math.max(...c.filter((_, k) => !(k & 1))), z0: Math.min(...c.filter((_, k) => k & 1)), z1: Math.max(...c.filter((_, k) => k & 1)) }));
  /** Trechos de rua de pedestre que passam pelo ladrilho, em coordenadas dele: [x, z, dx, dz, raio da frente das lojas]. */
  function trechosDeCalcadao(x0, z0) {
    const r = [];
    for (const q of passeios) for (let k = 0; k < q.c.length - 2; k += 2) {
      const ax = q.c[k] - x0, az = q.c[k + 1] - z0, bx = q.c[k + 2] - x0, bz = q.c[k + 3] - z0;
      if (Math.max(ax, bx) > -20 && Math.min(ax, bx) < LADO + 20 && Math.max(az, bz) > -20 && Math.min(az, bz) < LADO + 20) r.push([ax, az, bx - ax, bz - az, q.w / 2 + 5]);
    }
    return r;
  }
  function passeioEm(x, z, raio) {
    let nome = null, md = raio;
    for (const q of passeios) {
      const f = raio + q.w / 2;
      if (x < q.x0 - f || x > q.x1 + f || z < q.z0 - f || z > q.z1 + f) continue;
      for (let k = 0; k < q.c.length - 2; k += 2) {
        const ax = q.c[k], az = q.c[k + 1], dx = q.c[k + 2] - ax, dz = q.c[k + 3] - az, s = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
        const d = Math.max(0, Math.hypot(x - ax - dx * s, z - az - dz * s) - q.w / 2);
        if (d < md) { md = d; nome = q.nome; }
      }
    }
    return nome ? [nome, md] : null;
  }
  function painelDaRua(X, z) {
    let e = null, md = 60;
    for (const q of near(X, z)) {
      if (!q.name) continue;
      const d = Math.max(0, projetar(q, X, z).d - q.w / 2) - (q.name === ruaAtual ? 5 : 0);
      if (d < md) { md = d; e = q; }
    }
    const local = zone(X, z, true), pe = passeioEm(X - OX, z, 4);
    if (pe && pe[1] < md) { ruaAtual = pe[0]; return { nome: pe[0], sub: "Calçadão · " + local }; }
    ruaAtual = e?.name ?? null;
    if (!e) return { nome: local, sub: cidade(X, z) };
    // próxima esquina no sentido em que o jogador olha
    const yaw = dbg.player.mode === "car" ? dbg.player.car?.yaw : dbg.player.yaw, fx = Math.sin(yaw ?? 0), fz = Math.cos(yaw ?? 0);
    let no = e.dx * fx + e.dz * fz > 0 ? e.b : e.a, veio = e, cruza = null;
    for (let k = 0; k < 12 && !cruza; k++) {
      cruza = no.edges.find(q => q.name && q.name !== e.name)?.name ?? null;
      const segue = no.edges.find(q => q !== veio && q.name === e.name);
      if (cruza || !segue) break;
      veio = segue; no = segue.a === no ? segue.b : segue.a;
    }
    return { nome: e.name, sub: (cruza ? "Próxima esquina: " + cruza + " · " : "") + local + (X - OX < -5400 && cidade(X, z) === "São José" ? " · São José" : "") };
  }
  function detalhe(t) {
    if (!t.montado) return;
    const d = dist(t), perto = d < PERTO;
    t.solo[0].visible = perto;
    t.solo[1].visible = !perto;
    for (const k of ["arvores", "palmeiras"]) if (t[k]) t[k].visible = d < ARVORES;
    for (const k of ["pintura", "passeio", "postes"]) if (t[k]) t[k].visible = d < PINTURA;
    if (t.clarao) t.clarao.visible = d < PINTURA && V.noite.value > .3;
    if (t.detalhe) t.detalhe.visible = d < DETALHE;
    if (t.mata) { const q = t.mataNivel[+(d > 800)]; if (t.mata.geometry.index !== q) t.mata.geometry.setIndex(q); }
    if (t.fios) t.fios.visible = d < DETALHE * .6;
    if (d < PLACAS && t.placas === undefined) fazerPlacas(t);
    else if (d > PLACAS + 250 && t.placas) { t.grupo.remove(t.placas); V.soltarPlacas(t.placas); t.placas = undefined; }
    if (d < COLISAO && !t.col) colidir(t);
    else if (d > COLISAO + 200 && t.col) descolidir(t);
  }

  // ---------------------------------------------------------------- água: leva o plano do mar junto
  // profundidade: janela de 4 km ao redor do jogador, com as alturas exatas dos ladrilhos já carregados
  const JANELA = 4096, LADO_AGUA = 512;
  let agua = null, janela = null, refazer = false;
  function pintarAgua() {
    const n = LADO_AGUA, m = JANELA / n, { x0, z0 } = janela, px = janela.novo = new Uint8Array(n * n * 4), dona = janela;
    for (let j0 = 0; j0 < n; j0 += 16) fila.push({ f: () => {
      if (janela !== dona || px !== dona.novo) return;
      for (let j = j0; j < j0 + 16; j++) for (let i = 0; i < n; i++) {
        const v = Math.max(0, Math.min(255, (height(x0 + (i + .5) * m, z0 + (j + .5) * m) - SOLO + 16) / 24 * 255)), k = (j * n + i) * 4;
        px[k] = px[k + 1] = px[k + 2] = v; px[k + 3] = 255;
      }
      if (j0 + 16 < n) return;
      // a fonte só é criada uma vez: o three.js conta o uso da textura por ela
      const dados = { data: px, width: n, height: n };
      if (dona.tex) dona.tex.source.data = dados;
      else { dona.tex = agua.tex.clone(); dona.tex.source = new agua.tex.source.constructor(dados); }
      const tex = dona.tex;
      tex.needsUpdate = true;
      agua.m.material.uniforms.uHeight.value = tex;
      agua.v.set(x0, z0, 1 / JANELA, 1 / JANELA);
      if (dona.velha) { dona.velha.dispose(); dona.velha = null; }
    } });
  }
  function mar(naIlha) {
    if (!agua) dbg.scene.traverse(o => { if (!agua && o.isMesh && o.material?.uniforms?.uBounds) agua = { m: o, tex: o.material.uniforms.uHeight.value, b: o.material.uniforms.uBounds.value.clone(), v: o.material.uniforms.uBounds.value }; });
    if (!agua) return;
    if (!naIlha) {
      if (janela) { agua.m.material.uniforms.uHeight.value = agua.tex; agua.v.copy(agua.b); agua.m.position.x = agua.m.position.z = 0; janela.tex?.dispose(); janela = null; }
      return;
    }
    // agua.js já faz o mar seguir a câmera (uSwell); só o plano original precisa ser levado
    if (!agua.m.material.uniforms.uSwell) { agua.m.position.x = Math.round(foco.x / 50) * 50; agua.m.position.z = Math.round(foco.z / 50) * 50; }
    const x0 = Math.round(foco.x / 1024) * 1024 - JANELA / 2, z0 = Math.round(foco.z / 1024) * 1024 - JANELA / 2;
    if (!janela || janela.x0 !== x0 || janela.z0 !== z0) { janela = { x0, z0, velha: janela?.tex ?? janela?.velha ?? null, montados: est.montados }; pintarAgua(); }
    else if (janela.montados !== est.montados && !fila.length && !baixando) { janela.montados = est.montados; pintarAgua(); }
  }

  // ---------------------------------------------------------------- viagens entre as regiões (menu de pausa)
  let viagem = null, painel = null;
  /** Lugar livre mais perto de (x, z): fora de prédio, muro e poste, com espaço em volta e chão sem degrau. */
  function desafogar(x, z, r = 1.1) {
    const col = dbg.world?.col; if (!col?.pointBlocked) return [x, z];
    const livre = (a, b) => { const h = height(a, b); if (h < .3) return false; for (let k = 0; k < 9; k++) { const p = a + (k ? Math.cos(k * .785) * r : 0), q = b + (k ? Math.sin(k * .785) * r : 0), y = height(p, q); if (Math.abs(y - h) > .7 || col.pointBlocked(p, q, y + .9)) return false; } return true; };
    for (let d = 0; d <= 40; d += 2) for (let k = 0, n = d ? Math.ceil(d * 1.6) + 4 : 1; k < n; k++) { const a = x + Math.cos(k / n * 6.283) * d, b = z + Math.sin(k / n * 6.283) * d; if (livre(a, b)) return [a, b]; }
    return [x, z];
  }
  function chegadaEm(q, carro) {
    if (q.grupo === "Shoppings" && !carro) {        // com galeria aberta, chega-se diante do pórtico, olhando para dentro
      const g = window.MTAIlhaSaoJose?.galerias.find(g => !g.deposito && Math.hypot(g.q.x + OX - q.x, g.q.z - q.z) < 170);
      if (g) { const { O, n } = g.F; return [O[0] + n[0] * 15 + OX, O[1] + n[1] * 15, Math.atan2(-n[0], -n[1])]; }
    }
    if (q.yaw !== undefined && (!carro || carro.isHeli || q.grupo === "Praias")) return [q.x, q.z, q.yaw];
    const c = !carro && window.MTAIlhaObras?.chegadas[q.nome];
    if (c) return [c[0] + OX, c[1], c[2]];
    let m = null, md = 1e9;
    for (const e of ruas) {
      if (e.tipo > 2 || e.bridge) continue;
      const [x, z, dx, dz] = noEixo(e, e.len / 2), d = Math.hypot(x - q.x, z - q.z), lado = carro ? e.w / 4 : e.w / 2 + 1;
      if (d < md) { md = d; m = [x - dz * lado, z + dx * lado, Math.atan2(dx, dz)]; }
    }
    return m;
  }
  /** Carrega o destino com o jogo em pausa e só então leva o jogador (e o carro) para lá. */
  function viajar(q) {
    if (viagem || !["foot", "car"].includes(dbg.player.mode)) return false;
    const c = dbg.player.mode === "car" ? dbg.player.car : null, carro = c && !c.isBoat && !c.isJet && !c.isPlane ? c : null;   // carro, moto e helicóptero vão junto
    const aPe = carro && !carro.isHeli && /^(Ilha do Campeche|Lagoinha do Leste|Naufragados|Galheta)$/.test(q.nome);                  // ilha sem ruas: o carro fica
    viagem = { nome: q.nome, carro: aPe ? null : carro, p: chegadaEm(q, aPe ? null : carro), t0: performance.now(), vista: q.yaw !== undefined };
    if (painel) painel.titulo.textContent = `Carregando ${q.nome}…`;
    return true;
  }
  function seguirViagem(agora) {
    const v = viagem;
    foco.x = v.p[0]; foco.z = v.p[1];
    const pronta = agora - v.t0 > 600 && cercado(foco.x, foco.z);
    if (!pronta && agora - v.t0 < 12000) return;
    viagem = null;
    if (dbg.state === "pause") document.getElementById("m-resume").click();
    else if (dbg.state === "map") document.getElementById("mapclose").click();
    const [x, z, yaw] = v.p, c = v.carro;
    if (c && dbg.player.car === c) {
      c.pos.set(x, height(x, z) + (c.isHeli ? 45 : .15), z);
      c.yaw = yaw;
      for (const n of ["vx", "vy", "vz", "speed", "yawRate"]) if (typeof c[n] === "number") try { c[n] = 0; } catch { /* só leitura */ }
      dbg.player.pos.copy(c.pos);
      dbg.look(yaw, -.12);
    } else { const [a, b] = desafogar(x, z); dbg.teleport(a, b, yaw); if (v.vista) dbg.look(yaw, .06); }
    window.MTAIlhaMundo?.chegou();
    if (painel) painel.titulo.textContent = "Ir para";
  }
  function prepararPainel() {
    const topo = document.querySelector("#pause h2");
    if (!topo) return;
    const linha = document.createElement("div"), titulo = document.createElement("span"), abas = document.createElement("div"), lista = document.createElement("div");
    linha.id = "ilha-viagens";
    abas.className = lista.className = "row opts";
    lista.style.cssText = "max-height:150px;overflow-y:auto;overscroll-behavior:contain;justify-content:center";
    titulo.className = "lbl";
    titulo.textContent = "Ir para";
    abas.append(titulo);
    const sj = q => q.nome.startsWith("São José · "), GRUPOS = [["Mais visitados"], ["Minha casa"], ["Praias"], ["Shoppings"], ["Unicred"], ["Bairros", destinos.filter(q => !sj(q))], ["São José", destinos.filter(sj)]];
    const botoes = GRUPOS.map(([nome, itens = irPara.filter(q => q.grupo === nome)]) => {
      const aba = document.createElement("button");
      aba.className = "chip"; aba.type = "button"; aba.textContent = nome;
      aba.onclick = () => {
        for (const b of botoes) { b.classList.toggle("on", b === aba); b.setAttribute("aria-pressed", String(b === aba)); b.style.borderColor = b === aba ? "#e8c468" : ""; }
        lista.replaceChildren(...itens.map(q => { const b = document.createElement("button"); b.className = "chip"; b.type = "button"; b.textContent = sj(q) ? q.nome.slice(11) : q.nome; b.onclick = () => viajar(q); return b; }));
      };
      abas.append(aba);
      return aba;
    });
    botoes[0].click();
    linha.append(abas, lista);
    // o mapa antigo, com missões e casas, continua inteiro sem ?ilha
    const volta = document.createElement("button");
    volta.className = "chip";
    volta.type = "button";
    volta.textContent = "↩ Ilha das Missões";
    volta.onclick = () => { location.href = "manezinhogta.html?mapa=reduzido"; };
    abas.append(volta);
    topo.after(linha);
    painel = { linha, titulo };
  }

  // ---------------------------------------------------------------- quadro a quadro (chamado antes de desenhar)
  let varre = 0;
  const spawn = () => chegadaEm(partida, false);
  function bombear(ms) {
    const t0 = performance.now();
    while (fila.length && performance.now() - t0 < ms) {
      const a = performance.now(), { f } = fila.shift();
      f();
      const d = performance.now() - a;
      est.msMax = Math.max(est.msMax, d);
      if (d > 8) (est.lentas ??= []).push([Math.round(d), String(f).slice(0, 70)]);
    }
  }
  /** Os nove ladrilhos em volta do ponto estão montados e com colisão? */
  function cercado(X, z) {
    const i = Math.floor((X - OX) / LADO), j = Math.floor(z / LADO);
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) {
      const k = a + "_" + b, t = tiles.get(k);
      if (existe.has(k) && !t?.erro && !(t?.montado && t.col)) return false;
    }
    return !fila.length;
  }
  function pedirPerto(quantos, simultaneos) {
    // em voo rápido, busca primeiro o que está à frente
    const c = dbg?.player?.mode === "car" ? dbg.player.car : null, vx = c?.vx || 0, vz = c?.vz || 0, vel = Math.hypot(vx, vz), alcance = RAIO + Math.min(500, vel * 6), px = foco.x + vx * 6, pz = foco.z + vz * 6;
    if (vel > 40) { quantos = 6; simultaneos = 6; }
    const falta = [], ri = Math.ceil(alcance / LADO), ci = Math.floor((foco.x - OX) / LADO), cj = Math.floor(foco.z / LADO);
    for (let i = ci - ri; i <= ci + ri; i++) for (let j = cj - ri; j <= cj + ri; j++) {
      const k = i + "_" + j;
      if (existe.has(k) && !tiles.has(k)) { const d = dist({ x: OX + i * LADO, z: j * LADO }); if (d < alcance) falta.push([vel > 40 ? Math.hypot(OX + (i + .5) * LADO - px, (j + .5) * LADO - pz) : d + Math.hypot(OX + (i + .5) * LADO - foco.x, (j + .5) * LADO - foco.z) * .01, k, i, j]); }
    }
    falta.sort((a, b) => a[0] - b[0]);
    for (const [, k, i, j] of falta.slice(0, quantos)) { if (baixando >= simultaneos) break; pedir(k, i, j); }
  }
  function frame() {
    if (!T) return;
    const agora = performance.now(), p = dbg.player?.pos, jogando = dbg.state !== "title" && dbg.state !== "loading", naIlha = p && p.x > LIMITE;
    if (viagem) seguirViagem(agora);
    else if (naIlha && jogando && dbg.player.mode !== "dead") { foco.x = p.x; foco.z = p.z; }
    window.MTAIlhaMundo?.quadro(dbg);
    window.MTAIlhaLugares?.quadro(agora);
    mar(Boolean(naIlha));
    if (raiz) raiz.visible = Boolean(naIlha) || !jogando;
    if (agora > varre) {
      varre = agora + 250;
      { const h = dbg.hours, q = Math.min(1, Math.max(0, h > 12 ? (h - 17.9) / 1.1 : (6.3 - h) / 1.1)); V.noite.value = q; fatorLuz = naIlha ? 1 - .5 * q : 1; if (!luzPropria && dbg.renderer) { luzPropria = true; let v = dbg.renderer.toneMappingExposure; Object.defineProperty(dbg.renderer, "toneMappingExposure", { get: () => v * fatorLuz, set: e => { v = e; }, configurable: true }); } }      // o céu do jogo clareia a noite; na ilha ela cai aos poucos e fica escura, para as luzes aparecerem
      V.rebate.value = V.noite.value ? .02 : .1;
      V.mostrarRua(naIlha && dbg.state === "play" ? painelDaRua(p.x, p.z) : null);
      for (const t of [...tiles.values()]) dist(t) > SOLTA ? soltar(t) : detalhe(t);
      if (naIlha || viagem || dbg.state === "title") pedirPerto(3, 3);
      if (naIlha && jogando) { plantarCapim(foco.x, foco.z); plantarMata(foco.x, foco.z); }
    }
    // montagem com orçamento: o mais perto primeiro
    if (fila.length) bombear(MS_QUADRO);
  }

  return Object.freeze({ unid: D.unid, OX, LIMITE, LADO, foco, partida, preparar, bombear, cercado, chegadaEm, noEixo, faixa, projetar, height, copaEm, inside, near, zone, cidade, radar, chegou, frame, est, tiles, ruas, nos, marcos, destinos, irPara, viajar, spawn, get viagem() { return viagem?.nome ?? null; }, get fila() { return fila.length; }, get baixando() { return baixando; },
    road: (X, z) => { let m = 0; for (const e of near(X, z)) if (projetar(e, X, z).d < e.w / 2 + 1) return 1; return m; } });
})();
