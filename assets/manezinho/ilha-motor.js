/* Manezinho GTA — Ilha real (manezinhogta.html?ilha).
   Florianópolis em tamanho 1:1, carregada em ladrilhos de 500 m ao redor do jogador.
   Dados: assets/manezinho/ilha/ (scripts/manezinho/ilha/gerar_ladrilhos.py).
   O mundo antigo continua onde está; a ilha fica em x > 10000. O bundle consulta este
   módulo só quando x passa desse limite, então sem ?ilha nada muda.
   © OpenStreetMap contributors (ODbL), Prefeitura de Florianópolis, SIGSC, Copernicus. */
window.MTAIlha = (() => {
  "use strict";
  const D = window.MTAIlhaDados;
  if (!D) return undefined;
  const OX = 20000, LIMITE = 10000, LADO = D.lado, PASSO = D.passo, N = LADO / PASSO + 1;
  const SOLO = .05;                       // o asfalto fica 5 cm acima da grade do relevo
  const RAIO = 1700, SOLTA = 2300;        // carrega até aqui; descarrega além
  const PERTO = 420, ARVORES = 650, PINTURA = 450, COLISAO = 700;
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
  function height(X, z) {
    const x = X - OX, i = Math.floor(x / LADO), j = Math.floor(z / LADO);
    if (i !== ultI || j !== ultJ) { ultI = i; ultJ = j; ultT = tiles.get(i + "_" + j) ?? null; }
    const h = ultT?.h;
    if (!h) return grossa(x, z) + SOLO;
    let u = (x - i * LADO) / PASSO, v = (z - j * LADO) / PASSO;
    const a = Math.min(N - 2, u | 0), b = Math.min(N - 2, v | 0);
    u -= a; v -= b;
    const k = b * N + a, h0 = h[k], h1 = h[k + 1], h2 = h[k + N], h3 = h[k + N + 1];
    return (u + v <= 1 ? h0 + (h1 - h0) * u + (h2 - h0) * v : h3 + (h2 - h3) * (1 - u) + (h1 - h3) * (1 - v)) * D.unid + SOLO;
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
  const ruas = D.trechos.map(([a, b, w, tipo, mao, nome, ponte, faixas], k) => {
    const e = { id: "i" + k, a: nos[a], b: nos[b], w, ...ESTILO[tipo], urban: true, sides: [], lamps: false,
      oneway: mao, name: D.nomes[nome] || "", bridge: Boolean(ponte), lanes: faixas, tipo, ilha: true };
    e.len = Math.hypot(e.b.x - e.a.x, e.b.z - e.a.z);
    e.dx = (e.b.x - e.a.x) / e.len;
    e.dz = (e.b.z - e.a.z) / e.len;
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
  function zone(X, z) {
    if (X < LIMITE) return null;
    let nome = null, melhor = 130, vila = null, perto = 1100;
    for (const [n, x, y, bairro] of marcos) {
      const d = Math.hypot(X - x, z - y);
      if (d < melhor) { melhor = d; nome = n; }
      if (bairro && d < perto) { perto = d; vila = n; }
    }
    return nome ?? vila ?? regiaoDe(X - OX, z)?.nome ?? "Florianópolis";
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
      const g = { p: [], n: [], c: [], uv: [], i: [], v: 0 };
      g.quad = (a, b, c, d, n, cor, uv) => {
        for (const [k, q] of [a, b, c, d].entries()) { g.p.push(q[0], q[1], q[2]); g.n.push(n[0], n[1], n[2]); g.c.push(cor[0], cor[1], cor[2]); if (uv) g.uv.push(uv[k][0], uv[k][1]); }
        g.i.push(g.v, g.v + 1, g.v + 2, g.v, g.v + 2, g.v + 3);
        g.v += 4;
      };
      return g;
    };
    const fecha = g => g.v ? { p: new Float32Array(g.p), n: new Int8Array(g.n.map(v => Math.round(v * 127))), c: new Uint8Array(g.c.map(v => Math.max(0, Math.min(255, Math.round(v * 255))))),
      uv: g.uv.length ? new Float32Array(g.uv) : null, i: g.v > 65535 ? new Uint32Array(g.i) : new Uint16Array(g.i) } : null;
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
        return { p, n: nn, uv };
      };
      return [nivel(1), nivel(4)];
    }

    function vias(vi, vs, vy) {
      const chao = conta(), asfalto = conta(), pintura = conta();
      const CALCADA = lin(0xb9b4a8), ASF = [lin(0x5c5d60), lin(0x626366), lin(0x6b6b6a), lin(0x7a766e)], PE = lin(0xb2a58f), BRANCO = [.8, .8, .78], AMARELO = lin(0xe2b03a), CONC = lin(0x9a9a95);
      let o = 0;
      for (let r = 0; r < vi.length; r += 7) {
        const n = vi[r], tipo = vi[r + 1], faixas = vi[r + 2], mao = vi[r + 3], ponte = vi[r + 4], w = vi[r + 5] / 20, s0 = vi[r + 6];
        const X = k => vs[(o + k) * 4] * .05, Z = k => vs[(o + k) * 4 + 1] * .05, NX = k => vs[(o + k) * 4 + 2] * U, NZ = k => vs[(o + k) * 4 + 3] * U;
        const Y = (k, lado) => { const a = vy[(o + k) * 3] * HU, c = vy[(o + k) * 3 + 1] * HU, b = vy[(o + k) * 3 + 2] * HU; return lado >= 0 ? c + (a - c) * lado : c + (b - c) * -lado; };
        const pt = (k, d, dy) => [X(k) + NX(k) * d, Y(k, d / w) + dy, Z(k) + NZ(k) * d];
        const faixa = (g, k, d0, d1, dy, cor) => g.quad(pt(k, d0, dy), pt(k + 1, d0, dy), pt(k + 1, d1, dy), pt(k, d1, dy), [0, 1, 0], cor);
        let s = s0;
        for (let k = 0; k < n - 1; k++) {
          const L = Math.hypot(X(k + 1) - X(k), Z(k + 1) - Z(k));
          if (tipo === 4) faixa(chao, k, w, -w, .06, PE);
          else {
            const cal = tipo < 3 ? 2 : .25;
            faixa(chao, k, w + cal, -w - cal, .05, CALCADA);
            // metades: acompanha a inclinação lateral
            faixa(asfalto, k, w, 0, .08, ASF[tipo]);
            faixa(asfalto, k, 0, -w, .08, ASF[tipo]);
            const ponta = k < 2 || k > n - 4;
            if (tipo < 3 && !ponta) {
              if (!mao && w > 2.7) { if (tipo < 2) { faixa(pintura, k, .22, .1, .1, AMARELO); faixa(pintura, k, -.1, -.22, .1, AMARELO); } else if (k % 2) faixa(pintura, k, .07, -.07, .1, AMARELO); }
              const porLado = mao ? faixas : faixas / 2;
              if (k % 2 && porLado > 1) for (let f = 1; f < faixas; f++) { const d = -w + 2 * w * f / faixas; if (Math.abs(d) > .4 || mao) faixa(pintura, k, d + .06, d - .06, .1, BRANCO); }
            }
          }
          if (ponte && tipo < 4) for (const lado of [1, -1]) {
            const d = lado * (w + (tipo < 3 ? 2 : .4)), nn = [NX(k) * lado, 0, NZ(k) * lado];
            const q = (g, y0, y1, cor, inv) => { const v = [pt(k, d, y0), pt(k + 1, d, y0), pt(k + 1, d, y1), pt(k, d, y1)]; if ((lado < 0) !== inv) v.reverse(); g.quad(...v, inv ? nn.map(t => -t) : nn, cor); };
            q(chao, -1.2, 1, CONC, false);
            q(chao, 0, 1, CONC, true);
          }
          if (ponte && tipo < 4) { const c = w + 2; chao.quad(pt(k, -c, -1.2), pt(k + 1, -c, -1.2), pt(k + 1, c, -1.2), pt(k, c, -1.2), [0, -1, 0], CONC); }
          s += L;
        }
        o += n;
      }
      return { chao: fecha(chao), asfalto: fecha(asfalto), pintura: fecha(pintura) };
    }

    function casas(bi, bp, bt) {
      const PAREDE = [0xf1ead9, 0xe7dcc4, 0xe9e4da, 0xd9c7a5, 0xd8d5cd, 0xe8c9a6, 0xc9d3d3, 0xf3f0e8, 0xdcb99a, 0xcfd8c4].map(lin);
      const TORRE = [0xe6e3dc, 0xcfcac0, 0xb9bdc0, 0xd9cdb8, 0xa8b2b8, 0xe9ddc9, 0xc8b8a4].map(lin);
      const TELHA = [0xa8553a, 0x9c4a33, 0xb5684a, 0x8f5240].map(lin), LAJE = [0x9c9a94, 0x8b8c8c, 0xadaaa2].map(lin);
      const par = conta(), teto = conta();
      let r = 0, v = 0, t = 0;
      while (r < bi.length) {
        const aneis = bi[r], nt = bi[r + 1], sem = bi[r + 3], y0 = (bi[r + 4] << 16 >> 16) * HU, y1 = (bi[r + 5] << 16 >> 16) * HU;
        r += 6;
        const alt = y1 - y0, alto = alt > 11, cor = (alto ? TORRE : PAREDE)[sem % (alto ? 7 : 10)], ini = v, andares = Math.max(1, Math.round(alt / 3.1));
        const inicioTeto = teto.v, corTeto = alto || sem % 5 === 0 ? LAJE[sem % 3] : TELHA[sem % 4];
        for (let a = 0; a < aneis; a++, r += 6) {
          const n = bi[r];
          for (let k = 0; k < n; k++) {
            const q = (k + 1) % n, x0 = bp[(v + k) * 2] * .05, z0 = bp[(v + k) * 2 + 1] * .05, x1 = bp[(v + q) * 2] * .05, z1 = bp[(v + q) * 2 + 1] * .05;
            const L = Math.hypot(x1 - x0, z1 - z0);
            if (L < .05) continue;
            const nx = (z1 - z0) / L, nz = -(x1 - x0) / L, m = L < 2.2 ? 0 : Math.max(1, Math.round(L / 3.2)), u0 = m ? 0 : .02, u1 = m || .1;
            par.quad([x0, y0, z0], [x0, y1, z0], [x1, y1, z1], [x1, y0, z1], [nx, 0, nz], cor, [[u0, 0], [u0, andares], [u1, andares], [u1, 0]]);
          }
          for (let k = 0; k < n; k++) { teto.p.push(bp[(v + k) * 2] * .05, y1, bp[(v + k) * 2 + 1] * .05); teto.n.push(0, 1, 0); teto.c.push(...corTeto); }
          teto.v += n;
          v += n;
        }
        for (let k = 0; k < nt; k += 3) teto.i.push(inicioTeto + bt[t + k], inicioTeto + bt[t + k + 2], inicioTeto + bt[t + k + 1]);
        t += nt;
      }
      return { parede: fecha(par), teto: fecha(teto) };
    }

    self.onmessage = async ({ data: { chave, b64, N, passo } }) => {
      const t0 = performance.now();
      try {
        const bin = atob(b64), z = new Uint8Array(bin.length);
        for (let k = 0; k < z.length; k++) z[k] = bin.charCodeAt(k);
        const buf = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
        const nc = new Uint32Array(buf, 0, 1)[0], cab = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, nc)));
        const TA = { i2: Int16Array, u2: Uint16Array, u1: Uint8Array };
        const s = k => { const e = cab.s[k]; return e && new TA[e[0]](buf, 4 + nc + e[1], e[2] / TA[e[0]].BYTES_PER_ELEMENT); };
        const h = s("h"), res = { chave, h: h.slice(), solo: relevo(h, N, passo), arvores: s("a")?.slice() ?? null, caixas: null };
        if (s("vi")) Object.assign(res, vias(s("vi"), s("vs"), s("vy")));
        if (s("bi")) {
          Object.assign(res, casas(s("bi"), s("bp"), s("bt")));
          // caixas de colisão: x, z, meia-largura, meia-profundidade, cos, sen, tipo, base, topo
          const bi = s("bi"), bc = s("bc"), out = [];
          for (let r = 0, c = 0; r < bi.length;) {
            const n = bi[r + 2], y0 = (bi[r + 4] << 16 >> 16) * HU, y1 = (bi[r + 5] << 16 >> 16) * HU;
            for (let k = 0; k < n; k++, c += 7) out.push(bc[c] * .05, bc[c + 1] * .05, bc[c + 2] * .05, bc[c + 3] * .05, bc[c + 4] * U, bc[c + 5] * U, bc[c + 6], y0, y1);
            r += 6 * (1 + bi[r]);
          }
          res.caixas = new Float32Array(out);
        }
        const f = s("f");
        if (f) res.foto = await createImageBitmap(new Blob([f], { type: "image/jpeg" }));
        res.ms = performance.now() - t0;
        const mover = [res.h.buffer];
        const anda = o => { for (const k in o) { const q = o[k]; if (q?.buffer && q !== res.h) mover.push(q.buffer); else if (q && typeof q === "object" && !ArrayBuffer.isView(q) && !(q instanceof ImageBitmap)) anda(q); } };
        anda({ s: res.solo, a: res.chao, b: res.asfalto, c: res.pintura, d: res.parede, e: res.teto, f: res.arvores, g: res.caixas });
        if (res.foto) mover.push(res.foto);
        self.postMessage(res, [...new Set(mover)]);
      } catch (erro) { self.postMessage({ chave, erro: String(erro?.stack ?? erro) }); }
    };
  }
  const worker = new Worker(URL.createObjectURL(new Blob([`self.HU=${D.unid};(${trabalhador})();`], { type: "text/javascript" })));

  // ---------------------------------------------------------------- materiais e montagem
  let dbg = null, T = null, M = null, raiz = null, Inst = null, Tex = null;
  const fila = [];                        // tarefas curtas de montagem
  function janelas(brilho) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = brilho ? "#000" : "#fff";
    g.fillRect(0, 0, 128, 128);
    if (brilho) { g.fillStyle = "#ffd9a0"; g.fillRect(36, 34, 56, 52); }
    else {
      g.fillStyle = "#e4e1da"; g.fillRect(0, 122, 128, 6);
      g.fillStyle = "#c9c5bc"; g.fillRect(30, 28, 68, 66);
      const v = g.createLinearGradient(0, 34, 0, 86);
      v.addColorStop(0, "#6d8494"); v.addColorStop(1, "#33424e");
      g.fillStyle = v; g.fillRect(36, 34, 56, 52);
      g.fillStyle = "#d8d5cd"; g.fillRect(62, 34, 4, 52);
    }
    return c;
  }
  function textura(img, repete) {
    const t = new Tex(img);
    t.colorSpace = "srgb";
    t.flipY = !(img instanceof ImageBitmap);
    if (repete) t.wrapS = t.wrapT = 1000;
    t.generateMipmaps = true;
    t.minFilter = 1008;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  }
  function preparar() {
    dbg = window.__mtaDebug;
    if (!dbg?.scene || !dbg.T3 || !dbg.world?.col || dbg.state === "loading") return false;
    T = dbg.T3;
    dbg.scene.traverse(o => {
      if (!Inst && o.isInstancedMesh) Inst = o.constructor;
      if (!Tex) for (const m of [o.material].flat()) if (m?.map?.isTexture && !m.map.isDataTexture && !m.map.isCompressedTexture) { let P = m.map.constructor; while (Object.getPrototypeOf(P)?.prototype?.isTexture) P = Object.getPrototypeOf(P); Tex = P; }
    });
    if (!Inst || !Tex) return false;
    const mat = o => new T.StandardMaterial({ vertexColors: true, roughness: .92, metalness: 0, ...o });
    const desvio = k => ({ polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k * 2 });
    M = {
      chao: mat(desvio(1)), asfalto: mat({ roughness: .95, ...desvio(2) }), pintura: mat({ roughness: .7, ...desvio(3) }),
      parede: mat({ map: textura(janelas(false), true), emissive: 0xffffff, emissiveMap: textura(janelas(true), true), emissiveIntensity: 0, roughness: .8 }),
      teto: mat({}), arvore: mat({ roughness: 1 }),
    };
    raiz = new T.Group();
    raiz.name = "ilha-real";
    dbg.scene.add(raiz);
    prepararIndices();
    prepararArvore();
    prepararPontes();
    prepararPainel();
    return true;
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
  let geoArvore = null;
  function prepararArvore() {
    const p = [], n = [], c = [], i = [];
    let v = 0;
    const junta = (g, cor, sy, y) => {
      const P = g.attributes.position, G = g.attributes.normal;
      for (let k = 0; k < P.count; k++) { const t = .8 + .35 * (P.getY(k) + 1) / 2; p.push(P.getX(k), P.getY(k) * sy + y, P.getZ(k)); n.push(G.getX(k), G.getY(k), G.getZ(k)); c.push(cor[0] * t, cor[1] * t, cor[2] * t); }
      for (const q of g.index.array) i.push(q + v);
      v += P.count;
      g.dispose();
    };
    junta(new T.Cylinder(.07, .11, .5, 5), [.13, .08, .05], 1, .25);
    junta(new T.Sphere(1, 7, 5), [.09, .2, .05], .3, .68);
    geoArvore = new T.BufferGeometry();
    geoArvore.setAttribute("position", new T.BufferAttribute(new Float32Array(p), 3));
    geoArvore.setAttribute("normal", new T.BufferAttribute(new Float32Array(n), 3));
    geoArvore.setAttribute("color", new T.BufferAttribute(new Float32Array(c), 3));
    geoArvore.setIndex(i);
  }
  // tabuleiros: superfícies de rodagem no registro do próprio jogo
  function prepararPontes() {
    for (const e of ruas) if (e.bridge) {
      dbg.addSurface({ name: "ilha:" + (e.name || "ponte"), cx: (e.a.x + e.b.x) / 2, cz: (e.a.z + e.b.z) / 2, ang: Math.atan2(e.dz, e.dx),
        hl: e.len / 2 + .8, hw: e.w / 2 + 2, h: u => e.a.h + (e.b.h - e.a.h) * (u + 1) / 2 + .08, deck: true });
    }
  }

  function malha(g, material, t, sombra) {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(g.p, 3));
    geo.setAttribute("normal", new T.BufferAttribute(g.n, 3, true));
    if (g.c) geo.setAttribute("color", new T.BufferAttribute(g.c, 3, true));
    if (g.uv) geo.setAttribute("uv", new T.BufferAttribute(g.uv, 2));
    geo.setIndex(g.i.isBufferAttribute ? g.i : new T.BufferAttribute(g.i, 1));
    geo.computeBoundingSphere();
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
    t.caixas = r.caixas;
    const passo = f => fila.push({ t, f });
    passo(() => {
      raiz.add(t.grupo);
      const mat = new T.StandardMaterial({ roughness: 1, metalness: 0, map: r.foto ? textura(r.foto, false) : null });
      mat.color.setScalar(1.35);           // a foto aérea é escura para chão visto de perto
      t.mat = mat;
      t.solo = r.solo.map((g, k) => { g.i = indices[k]; const m = malha(g, mat, t, false); m.visible = false; return m; });
    });
    if (r.parede) passo(() => { t.parede = malha(r.parede, M.parede, t, true); });
    if (r.teto) passo(() => { malha(r.teto, M.teto, t, true); });
    if (r.chao) passo(() => { malha(r.chao, M.chao, t, false); });
    if (r.asfalto) passo(() => { malha(r.asfalto, M.asfalto, t, false); });
    if (r.pintura) passo(() => { t.pintura = malha(r.pintura, M.pintura, t, false); });
    if (r.arvores) passo(() => {
      const a = r.arvores, n = a.length / 5, m = new Inst(geoArvore, M.arvore, n), e = m.instanceMatrix.array;
      for (let k = 0; k < n; k++) {
        const alt = a[k * 5 + 3] * .1, raio = a[k * 5 + 4] * .1, g = k * 2.4, c = Math.cos(g) * raio, s = Math.sin(g) * raio;
        e.set([c, 0, -s, 0, 0, alt, 0, 0, s, 0, c, 0, a[k * 5] * .05, a[k * 5 + 2] * D.unid, a[k * 5 + 1] * .05, 1], k * 16);
      }
      m.computeBoundingSphere();
      m.castShadow = m.receiveShadow = true;
      m.matrixAutoUpdate = false;
      t.grupo.add(m);
      t.arvores = m;
    });
    passo(() => { t.montado = true; est.montados++; detalhe(t); });
  }

  function colidir(t) {
    const col = dbg.world.col, c = t.caixas;
    t.col = [];
    if (!c) return;
    const lote = 120 * 9;
    for (let o = 0; o < c.length; o += lote) fila.push({ t, f: () => {
      if (!t.col) return;
      for (let k = o; k < Math.min(c.length, o + lote); k += 9)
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
    if (t.grupo) {
      raiz.remove(t.grupo);
      t.grupo.traverse(o => { if (o.isInstancedMesh) o.dispose(); else if (o.isMesh) { o.geometry.index = null; o.geometry.dispose(); } });
      t.mat?.map?.image?.close?.();
      t.mat?.map?.dispose();
      t.mat?.dispose();
    }
    est.soltos++;
  }

  // ---------------------------------------------------------------- quem carregar
  // destinos do menu de pausa; ?ilha=canasvieiras (parte do nome, sem acento) escolhe onde começar
  const plano = v => v.normalize("NFD").replace(/[^a-zA-Z]/g, "").toLowerCase();
  const destinos = D.regioes.flatMap(r => r.destinos.map(([nome, x, z]) => ({ nome, x: x + OX, z })));
  const pedido = plano(params.get("ilha") ?? "");
  const partida = pedido && destinos.find(q => plano(q.nome).includes(pedido)) || destinos[0];
  const foco = { x: partida.x, z: partida.z };   // ponto de partida, até o jogador entrar na ilha
  const dist = t => Math.hypot(Math.max(t.x - foco.x, 0, foco.x - t.x - LADO), Math.max(t.z - foco.z, 0, foco.z - t.z - LADO));
  let baixando = 0;
  function pedir(chave, i, j) {
    const t = { chave, i, j, x: OX + i * LADO, z: j * LADO, cx: OX + (i + .5) * LADO, cz: (j + .5) * LADO, montado: false };
    tiles.set(chave, t);
    baixando++;
    const s = document.createElement("script");
    s.src = base + "t/" + chave + ".js" + (versao ? "?" + versao : "");
    s.onerror = () => { baixando--; est.falhas++; t.erro = true; s.remove(); };
    s.onload = () => { baixando--; s.remove(); };
    document.head.appendChild(s);
  }
  function chegou(chave, b64) {
    if (!tiles.has(chave)) return;
    est.baixados++;
    worker.postMessage({ chave, b64, N, passo: PASSO });
  }
  worker.onmessage = ({ data: r }) => {
    const t = tiles.get(r.chave);
    if (r.erro) { est.falhas++; console.error("Ilha: ladrilho", r.chave, r.erro); return; }
    if (!t || t.h) { r.foto?.close?.(); return; }
    est.workerMs = Math.max(est.workerMs, r.ms);
    montar(t, r);
  };
  function detalhe(t) {
    if (!t.montado) return;
    const d = dist(t), perto = d < PERTO;
    t.solo[0].visible = perto;
    t.solo[1].visible = !perto;
    if (t.arvores) t.arvores.visible = d < ARVORES;
    if (t.pintura) t.pintura.visible = d < PINTURA;
    if (d < COLISAO && !t.col) colidir(t);
    else if (d > COLISAO + 200 && t.col) descolidir(t);
  }

  // ---------------------------------------------------------------- água: leva o plano do mar junto
  let agua = null, aguaAtual = null;
  const aguas = new Map();                // região → textura de profundidade
  function mar(naIlha) {
    if (!agua) dbg.scene.traverse(o => { if (!agua && o.isMesh && o.material?.uniforms?.uBounds) agua = { m: o, tex: o.material.uniforms.uHeight.value, b: o.material.uniforms.uBounds.value.clone(), v: o.material.uniforms.uBounds.value }; });
    if (!agua) return;
    // agua.js já faz o mar seguir a câmera (uSwell); só o plano original precisa ser levado
    if (naIlha && !agua.m.material.uniforms.uSwell) { agua.m.position.x = Math.round(foco.x / 50) * 50; agua.m.position.z = Math.round(foco.z / 50) * 50; }
    const r = naIlha ? regiaoDe(foco.x - OX, foco.z) ?? regiao : null;
    if (r === aguaAtual) return;
    aguaAtual = r;
    if (r && !aguas.has(r)) {
      const n = 512, px = new Uint8Array(n * n * 4);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const v = Math.max(0, Math.min(255, (grossa(r.x0 + (i + .5) / n * (r.x1 - r.x0), r.z0 + (j + .5) / n * (r.z1 - r.z0)) + 16) / 24 * 255));
        px.set([v, v, v, 255], (j * n + i) * 4);
      }
      const tex = agua.tex.clone();
      tex.source = new agua.tex.source.constructor({ data: px, width: n, height: n });
      tex.needsUpdate = true;
      aguas.set(r, tex);
    }
    agua.m.material.uniforms.uHeight.value = r ? aguas.get(r) : agua.tex;
    if (r) agua.v.set(OX + r.x0, r.z0, 1 / (r.x1 - r.x0), 1 / (r.z1 - r.z0));
    else { agua.v.copy(agua.b); agua.m.position.x = agua.m.position.z = 0; }
  }

  // ---------------------------------------------------------------- viagens entre as regiões (menu de pausa)
  let viagem = null, painel = null;
  function chegadaEm(q, carro) {
    let m = null, md = 1e9;
    for (const e of ruas) {
      const x = (e.a.x + e.b.x) / 2, z = (e.a.z + e.b.z) / 2, d = Math.hypot(x - q.x, z - q.z), lado = carro ? e.w / 4 : e.w / 2 + 1;
      if (e.tipo < 3 && !e.bridge && d < md) { md = d; m = [x - e.dz * lado, z + e.dx * lado, Math.atan2(e.dx, e.dz)]; }
    }
    return m;
  }
  /** Carrega o destino com o jogo em pausa e só então leva o jogador (e o carro) para lá. */
  function viajar(q) {
    if (viagem || !["foot", "car"].includes(dbg.player.mode)) return false;
    const c = dbg.player.mode === "car" ? dbg.player.car : null, carro = c && !c.isBoat && !c.isHeli && !c.isPlane ? c : null;
    viagem = { nome: q.nome, carro, p: chegadaEm(q, carro), t0: performance.now() };
    if (painel) painel.titulo.textContent = `Carregando ${q.nome}…`;
    return true;
  }
  function seguirViagem(agora) {
    const v = viagem, i = Math.floor((v.p[0] - OX) / LADO), j = Math.floor(v.p[1] / LADO);
    foco.x = v.p[0]; foco.z = v.p[1];
    let pronta = !fila.length && agora - v.t0 > 600;
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) {
      const k = a + "_" + b, t = tiles.get(k);
      if (existe.has(k) && !t?.erro && !(t?.montado && t.col)) pronta = false;
    }
    if (!pronta && agora - v.t0 < 12000) return;
    viagem = null;
    chegada = true;
    if (dbg.state === "pause") document.getElementById("m-resume").click();
    const [x, z, yaw] = v.p, c = v.carro;
    if (c && dbg.player.car === c) {
      c.pos.set(x, height(x, z) + .15, z);
      c.yaw = yaw;
      for (const n of ["vx", "vy", "vz", "speed", "yawRate"]) if (typeof c[n] === "number") try { c[n] = 0; } catch { /* só leitura */ }
      dbg.player.pos.copy(c.pos);
      dbg.look(yaw, -.12);
    } else dbg.teleport(x, z, yaw);
    if (painel) painel.titulo.textContent = "Ilha real";
  }
  function prepararPainel() {
    const topo = document.querySelector("#pause h2");
    if (!topo) return;
    const linha = document.createElement("div"), titulo = document.createElement("span");
    linha.className = "row opts";
    linha.id = "ilha-viagens";
    titulo.className = "lbl";
    titulo.textContent = "Ilha real";
    linha.append(titulo);
    for (const q of destinos) {
      const b = document.createElement("button");
      b.className = "chip";
      b.type = "button";
      b.textContent = q.nome;
      b.onclick = () => viajar(q);
      linha.append(b);
    }
    topo.after(linha);
    painel = { linha, titulo };
  }

  // ---------------------------------------------------------------- quadro a quadro (chamado antes de desenhar)
  let morto = false, pronto = false, varre = 0, inicio = 0, tentativas = 0, chegada = params.has("ilhafica");
  const spawn = () => chegadaEm(partida, false);
  function frame() {
    if (!pronto && !(pronto = preparar())) return;
    const agora = performance.now(), p = dbg.player?.pos, jogando = dbg.state !== "title" && dbg.state !== "loading", naIlha = p && p.x > LIMITE;
    if (viagem) seguirViagem(agora);
    else if (naIlha) { foco.x = p.x; foco.z = p.z; }
    // o hospital ainda fica no mapa antigo: quem morre na ilha volta para a Praça XV
    if (dbg.player?.mode === "dead") morto = morto || naIlha;
    else if (morto) { morto = false; chegada = false; inicio = 0; tentativas = 0; }
    if (!chegada && dbg.state === "play") {
      inicio ||= agora;
      if (naIlha && agora - inicio > 4000) chegada = true;
      else if (!naIlha && agora - inicio > 400 + tentativas * 500 && tentativas < 10) { tentativas++; const s = spawn(); dbg.teleport(s[0], s[1], s[2]); }
    }
    mar(Boolean(naIlha && jogando));
    if (raiz) raiz.visible = Boolean(naIlha) || !jogando;
    if (agora > varre) {
      varre = agora + 250;
      M.parede.emissiveIntensity = dbg.hours > 18.2 || dbg.hours < 5.8 ? .55 : 0;
      for (const t of [...tiles.values()]) dist(t) > SOLTA ? soltar(t) : detalhe(t);
      if (naIlha || viagem || !jogando) {
        const falta = [], ri = Math.ceil(RAIO / LADO), ci = Math.floor((foco.x - OX) / LADO), cj = Math.floor(foco.z / LADO);
        for (let i = ci - ri; i <= ci + ri; i++) for (let j = cj - ri; j <= cj + ri; j++) {
          const k = i + "_" + j;
          if (existe.has(k) && !tiles.has(k)) { const d = dist({ x: OX + i * LADO, z: j * LADO }); if (d < RAIO) falta.push([d, k, i, j]); }
        }
        falta.sort((a, b) => a[0] - b[0]);
        for (const [, k, i, j] of falta) { if (baixando >= 3) break; pedir(k, i, j); }
      }
    }
    // montagem com orçamento: o mais perto primeiro
    if (fila.length) {
      const t0 = performance.now();
      while (fila.length && performance.now() - t0 < MS_QUADRO) {
        const a = performance.now(), { f } = fila.shift();
        f();
        est.msMax = Math.max(est.msMax, performance.now() - a);
      }
    }
  }

  return Object.freeze({ OX, height, inside, near, zone, radar, chegou, frame, est, tiles, ruas, nos, marcos, destinos, viajar, spawn, get viagem() { return viagem?.nome ?? null; }, get fila() { return fila.length; }, get baixando() { return baixando; },
    road: (X, z) => { let m = 0; for (const e of near(X, z)) { const s = Math.max(0, Math.min(e.len, (X - e.a.x) * e.dx + (z - e.a.z) * e.dz)), d = Math.hypot(X - e.a.x - e.dx * s, z - e.a.z - e.dz * s); if (d < e.w / 2 + 1) m = 1; } return m; } });
})();
