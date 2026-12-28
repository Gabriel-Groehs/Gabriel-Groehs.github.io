/* Manezinho GTA — a ilha real como mundo do jogo (manezinhogta.html?ilha).
   Com ?ilha o mapa antigo não é montado: o relevo dele não é calculado, e o que a abertura ainda
   constrói (prédios, praças, locais) sai de cena antes do primeiro quadro. Este módulo assume o que
   dependia dele: mapa grande, GPS, hospital, cadeia, vagas de veículos e viagens.
   Para voltar ao mapa antigo basta abrir sem ?ilha (há um botão no menu de pausa). */
window.MTAIlhaMundo = (() => {
  "use strict";
  const I = window.MTAIlha, D = window.MTAIlhaDados;
  if (!I || !D) return undefined;
  const { OX, LIMITE, LADO, foco } = I;
  const s0 = I.spawn(), inicio = { x: s0[0], z: s0[1], yaw: s0[2] };
  const est = { fora: 0, colisores: 0, aberturaMs: 0, vagas: 0 };
  let ctx = null;

  // ---------------------------------------------------------------- tirar o mapa antigo de cena
  let antes = null;
  const velhos = [];
  const marcar = cena => { antes = new Set(cena.children); };
  const fechar = cena => { for (const o of cena.children) if (!antes.has(o)) velhos.push(o); antes = null; };
  function limpar() {
    const { cena, corte, mundo, predios } = ctx, cidade = mundo.locations.city;
    // a cadeia fica: é um interior fechado, usado quando o jogador é preso
    const cadeia = cidade.places.find(p => p.id === "cadeia");
    for (const o of velhos) if (o !== cadeia?.group && !o.userData.ilhaMar && o.parent === cena) { cena.remove(o); est.fora++; }
    velhos.length = 0;
    cidade.places.splice(0, Infinity, ...(cadeia ? [cadeia] : []));
    const ligado = o => { while (o.parent) o = o.parent; return o === cena; };
    corte.splice(0, corte.length, ...corte.filter(q => ligado(q.obj)));
    for (const k of ["updates", "glows", "nightMats"]) predios[k].length = 0;
    predios.clock = null;
    const salas = window.__mtaDebug.INTERIORS;
    salas.splice(0, salas.length, ...salas.filter(r => cadeia && Math.hypot(r.x - cadeia.x, r.z - cadeia.z) < 45));
    mundo.cityObjs = [];
    const col = mundo.col, ficam = col.all.filter(b => b.x > LIMITE || cadeia && Math.hypot(b.x - cadeia.x, b.z - cadeia.z) < 45);
    est.colisores = col.all.length - ficam.length;
    col.map.clear();
    col.all = [];
    for (const b of ficam) col._insert(b, b.t === 1 ? b.r : Math.hypot(b.hx, b.hz));
  }

  // ---------------------------------------------------------------- lugares do mapa e do GPS
  const lugares = I.destinos.map(q => ({ id: "ilha-" + q.nome, label: q.nome, icon: "•", x: q.x, z: q.z, color: "#e8c468", size: 4, edge: false, arrival: 45 }));
  // hospitais com atendimento de verdade; o jogador acorda no mais próximo
  const HOSPITAIS = /^(Hospital Governador Celso|Hospital Universitário|UPA Sul|Hospital Florianópolis|Hospital Nereu|Imperial Hospital|Hospital Doutor Homero|Hospital Unimed Grande)/;
  const hospitais = I.marcos.filter(m => HOSPITAIS.test(m[0])).map(([nome, x, z]) => ({ nome, x, z }));
  for (const h of hospitais) lugares.push({ id: "ilha-h-" + h.nome, label: h.nome, icon: "H", x: h.x, z: h.z, color: "#ff8f86", size: 4, edge: false, arrival: 45, hospital: true });
  // igrejas históricas e Mercado Público: pontos de referência do GPS
  for (const q of window.MTAIlhaLugares?.referencias ?? []) lugares.push({ id: "ilha-r-" + q.k, label: q.nome, icon: q.cat === "igreja" ? "✝" : "M", x: q.x + q.nx * 3, z: q.z + q.nz * 3, color: "#f6efd9", size: 4, edge: false, arrival: 25 });
  const hospitalPerto = (x, z) => hospitais.reduce((m, h) => !m || Math.hypot(h.x - x, h.z - z) < Math.hypot(m.x - x, m.z - z) ? h : m, null);

  // ---------------------------------------------------------------- mapa grande: janela com zoom
  const LM = 1500, AM = 820;               // tamanho do desenho
  const vista = { x: inicio.x, z: inicio.z, m: 6 };   // centro e metros por pixel
  const [Rx0, Rz0, Rx1, Rz1] = (r => [r.x0 + OX, r.z0, r.x1 + OX, r.z1])(D.regioes[0]);
  const M_MAX = (Rz1 - Rz0) / AM, M_MIN = .8;
  const noMapa = (x, z) => [(x - vista.x) / vista.m + LM / 2, (z - vista.z) / vista.m + AM / 2];
  const doMapa = (px, pz) => [(px - LM / 2) * vista.m + vista.x, (pz - AM / 2) * vista.m + vista.z];
  let relevo = null, hud = null, quadroMapa = null;
  function pintarRelevo() {
    const [gx, gz, , gh] = D.regioes[0].grosso, c = document.createElement("canvas");
    c.width = gx; c.height = gz;
    const g = c.getContext("2d"), im = g.createImageData(gx, gz), p = im.data;
    for (let j = 0; j < gz; j++) for (let i = 0; i < gx; i++) {
      const k = j * gx + i, h = gh[k] / 5, luz = Math.max(-26, Math.min(26, (h - (gh[Math.min(gz - 1, j + 1) * gx + Math.min(gx - 1, i + 1)] / 5)) * -1.1)), o = k * 4;
      let r, v, b;
      if (h < 0) { const f = Math.min(1, -h / 12); r = 52 - f * 24; v = 116 - f * 48; b = 146 - f * 46; }
      else { const f = Math.min(1, h / 160); r = 168 - f * 74 - luz; v = 182 - f * 52 - luz; b = 138 - f * 58 - luz; }
      p[o] = r; p[o + 1] = v; p[o + 2] = b; p[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    relevo = c;
  }
  /** Base do mapa para a vista atual; só refaz quando a vista muda. */
  function pintarMapa() {
    const tela = document.getElementById("bigmap"), g = tela.getContext("2d"), m = vista.m;
    if (!relevo) pintarRelevo();
    if (tela.width !== LM) { tela.width = LM; tela.height = AM; }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = "#1c4461";
    g.fillRect(0, 0, LM, AM);
    g.imageSmoothingEnabled = true;
    const [px, pz] = noMapa(Rx0, Rz0);
    g.drawImage(relevo, px, pz, relevo.width * D.regioes[0].grosso[2] / m, relevo.height * D.regioes[0].grosso[2] / m);
    // ruas por tipo: as principais por cima; de longe, só elas
    const [x0, z0] = doMapa(-20, -20), [x1, z1] = doMapa(LM + 20, AM + 20);
    g.lineCap = "round";
    for (const tipo of m > 22 ? [1, 0] : [3, 2, 1, 0]) {
      const c = new Path2D();
      let larg = 0, n = 0;
      for (const e of I.ruas) {
        if (Math.min(e.tipo, 3) !== tipo || Math.max(e.a.x, e.b.x) < x0 || Math.min(e.a.x, e.b.x) > x1 || Math.max(e.a.z, e.b.z) < z0 || Math.min(e.a.z, e.b.z) > z1) continue;
        const a = noMapa(e.a.x, e.a.z), b = noMapa(e.b.x, e.b.z);
        c.moveTo(a[0], a[1]);
        if (e.eixo && m < 12) for (const q of e.eixo) c.lineTo(...noMapa(q[0], q[1])); else c.lineTo(b[0], b[1]);
        larg += e.w; n++;
      }
      if (!n) continue;
      const w = Math.max([2.4, 1.7, .9, .6][tipo], larg / n / m);
      g.strokeStyle = "rgba(38,42,48,.6)"; g.lineWidth = w + (tipo > 1 && m > 8 ? .4 : 1.6); g.stroke(c);
      g.strokeStyle = ["#f0c766", "#fbf4dc", "#f2efe6", "#dcd8cc"][tipo]; g.lineWidth = w; g.stroke(c);
    }
    g.textAlign = "center"; g.lineJoin = "round";
    // nomes das ruas de perto
    if (m < 2.6) {
      const vistos = new Map();
      g.font = "600 11px \"Barlow Condensed\",\"Arial Narrow\",sans-serif";
      for (const e of I.ruas) {
        if (!e.name || e.len / m < e.name.length * 4.6) continue;
        const [a, b] = noMapa((e.a.x + e.b.x) / 2, (e.a.z + e.b.z) / 2);
        if (a < 0 || b < 0 || a > LM || b > AM) continue;
        const v = vistos.get(e.name) ?? [];
        if (v.some(q => Math.hypot(q[0] - a, q[1] - b) < 260)) continue;
        v.push([a, b]); vistos.set(e.name, v);
        let t = Math.atan2(e.dz, e.dx); if (Math.abs(t) > Math.PI / 2) t += Math.PI;
        g.save(); g.translate(a, b); g.rotate(t);
        g.lineWidth = 3; g.strokeStyle = "rgba(255,252,240,.9)"; g.strokeText(e.name, 0, 4); g.fillStyle = "#2a2f38"; g.fillText(e.name, 0, 4);
        g.restore();
      }
    }
    // serviços, bancos e shoppings, de perto
    for (const q of window.MTAIlhaLugares?.icones(m) ?? []) {
      const [a, b] = noMapa(q.x, q.z);
      if (a < 0 || b < 0 || a > LM || b > AM) continue;
      g.beginPath(); g.arc(a, b, 7, 0, 7); g.fillStyle = q.cor; g.fill(); g.lineWidth = 1.5; g.strokeStyle = "rgba(14,24,40,.85)"; g.stroke();
      g.font = "700 10px system-ui"; g.fillStyle = "#14202f"; g.fillText(q.letra, a, b + 3.5);
      if (m < 1.3) { g.font = "600 11px \"Barlow Condensed\",\"Arial Narrow\",sans-serif"; g.lineWidth = 3; g.strokeStyle = "rgba(14,24,40,.8)"; g.strokeText(q.nome, a, b + 19); g.fillStyle = "#fff"; g.fillText(q.nome, a, b + 19); }
    }
    const ocupado = [];
    rotulos.length = 0;
    for (const [nome, x, z, tipo] of I.marcos) {
      if (!tipo || (tipo < 2 && m > 9)) continue;
      const [a, b] = noMapa(x, z), meia = nome.length * 4.2;
      if (a < 0 || b < 0 || a > LM || b > AM || ocupado.some(q => Math.abs(q[0] - a) < q[2] + meia && Math.abs(q[1] - b) < 17)) continue;
      ocupado.push([a, b, meia]);
      rotulos.push({ nome, x, z, a, b, meia: meia + 6 });
      g.font = (tipo > 1 ? "600 15px" : "italic 600 12px") + " \"Barlow Condensed\",\"Arial Narrow\",sans-serif";
      g.lineWidth = 4; g.strokeStyle = "rgba(14,24,40,.78)"; g.strokeText(nome.toUpperCase(), a, b);
      g.fillStyle = tipo > 1 ? "#fff6e0" : "#ffe1a0"; g.fillText(nome.toUpperCase(), a, b);
    }
    hud.bigBase = g.getImageData(0, 0, LM, AM);
  }
  function mudarVista(redesenhar) {
    vista.m = Math.max(M_MIN, Math.min(M_MAX, vista.m));
    vista.x = Math.max(Rx0, Math.min(Rx1, vista.x));
    vista.z = Math.max(Rz0, Math.min(Rz1, vista.z));
    if (redesenhar === false) return;
    cancelAnimationFrame(quadroMapa);
    quadroMapa = requestAnimationFrame(() => { pintarMapa(); redesenhaMapa?.(); });
  }
  let redesenhaMapa = null;
  const rotulos = [];                      // nomes desenhados: clicar em um deles leva até lá com o veículo atual
  /** Chamado pelo jogo no lugar do desenho do mapa antigo. */
  function mapa(h, trocar) {
    // título e HUD: nada do que só existe no mapa reduzido
    const some = id => document.getElementById(id)?.style.setProperty("display", "none", "important");
    some("news"); some("tain");
    const regiao = document.getElementById("map-menu-region");
    if (regiao) regiao.textContent = "Floripa Completa · Florianópolis em tamanho real";
    hud = h;
    hud.mapCanvas = document.createElement("canvas");
    trocar(LM, AM, noMapa, doMapa);
    const tela = document.getElementById("bigmap");
    tela.width = LM; tela.height = AM;
    hud.bigBase = tela.getContext("2d").createImageData(LM, AM);
    const ponto = e => { const r = tela.getBoundingClientRect(), k = Math.min(tela.clientWidth / LM, tela.clientHeight / AM) || 1; return [(e.clientX - r.left - tela.clientLeft - (tela.clientWidth - LM * k) / 2) / k, (e.clientY - r.top - tela.clientTop - (tela.clientHeight - AM * k) / 2) / k, k]; };
    const zoom = (f, px = LM / 2, pz = AM / 2) => { const [x, z] = doMapa(px, pz), m = Math.max(M_MIN, Math.min(M_MAX, vista.m * f)); vista.x = x - (px - LM / 2) * m; vista.z = z - (pz - AM / 2) * m; vista.m = m; mudarVista(); };
    tela.addEventListener("wheel", e => { e.preventDefault(); const [a, b] = ponto(e); zoom(e.deltaY > 0 ? 1.3 : 1 / 1.3, a, b); }, { passive: false });
    let puxa = null, arrastou = false;
    tela.addEventListener("pointerdown", e => { puxa = [e.clientX, e.clientY, vista.x, vista.z]; arrastou = false; });
    window.addEventListener("pointermove", e => {
      if (!puxa) return;
      const dx = e.clientX - puxa[0], dy = e.clientY - puxa[1], k = ponto(e)[2];
      if (!arrastou && Math.hypot(dx, dy) < 6) return;
      arrastou = true;
      vista.x = puxa[2] - dx / k * vista.m; vista.z = puxa[3] - dy / k * vista.m;
      mudarVista();
    });
    window.addEventListener("pointerup", () => { puxa = null; });
    // arrastar não marca destino; clicar no nome de um bairro viaja até ele
    const rotuloEm = e => { const [a, b] = ponto(e); return rotulos.find(q => Math.abs(q.a - a) < q.meia && Math.abs(q.b - 5 - b) < 12); };
    let ultimo = null;
    tela.addEventListener("click", e => {
      if (arrastou) { e.stopImmediatePropagation(); arrastou = false; return; }
      const [a, b] = ponto(e), [x, z] = doMapa(a, b), q = rotuloEm(e);
      ultimo = { nome: "ponto marcado", x, z };
      irAte.hidden = false;
      if (q) { e.stopImmediatePropagation(); viajarPara(q); }
    }, true);
    tela.addEventListener("mousemove", e => { if (!puxa) tela.style.cursor = rotuloEm(e) ? "pointer" : ""; });
    const viajarPara = q => { if (I.viajar(q)) irAte.textContent = `Indo para ${q.nome}…`; else { irAte.hidden = false; irAte.textContent = "Desça do barco ou do avião para viajar"; } };
    const irAte = document.createElement("button");
    irAte.type = "button"; irAte.className = "chip"; irAte.hidden = true; irAte.style.borderColor = "#e8c468";
    irAte.onclick = () => ultimo && viajarPara(ultimo);
    window.MTAIlhaMapaAbriu = () => { irAte.textContent = "Ir ao ponto marcado"; irAte.hidden = !ultimo; };
    const linha = document.createElement("div");
    linha.style.cssText = "display:flex;gap:8px;justify-content:center;margin:-54px 0 8px;position:relative;z-index:1";   // por cima do rodapé do mapa
    for (const [t, dica, f] of [["+", "Aproximar", () => zoom(1 / 1.6)], ["−", "Afastar", () => zoom(1.6)], ["Onde estou", "Centralizar no jogador", () => { const p = window.__mtaDebug.player.pos; vista.x = p.x; vista.z = p.z; vista.m = 3; mudarVista(); }], ["Ilha inteira", "Ver a ilha toda", () => { vista.m = M_MAX; vista.x = (Rx0 + Rx1) / 2; vista.z = (Rz0 + Rz1) / 2; mudarVista(); }]]) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip"; b.textContent = t; b.title = dica; b.onclick = f;
      linha.append(b);
    }
    linha.append(irAte);
    const dica = document.createElement("div");
    dica.textContent = "Clique no nome de um bairro para ir até lá com o veículo em que você está. A roda do mouse aproxima.";
    dica.style.cssText = "text-align:center;font-size:13px;opacity:.85";
    tela.before(dica); tela.after(linha);
    const leg = document.getElementById("mapleg");
    if (leg) leg.innerHTML = "<span><i style=\"background:#e8c468\"></i>Destino</span><span><i style=\"background:#ff8f86\"></i>Hospital</span><span><i style=\"background:#fff\"></i>Você</span>";
    const rot = document.querySelector("#mapgps > span");
    if (rot) rot.textContent = "Marcar no GPS";
    const igrejas = document.getElementById("church-destinations");
    if (igrejas) igrejas.hidden = true;
    // a lista de destinos cresceu: rola dentro de duas linhas para o mapa continuar grande
    const lista = document.getElementById("gps-destinations");
    if (lista) lista.style.cssText = "max-height:72px;overflow-y:auto;overscroll-behavior:contain";
  }
  /** O jogo avisa que o mapa abriu ou precisa ser redesenhado. */
  let mapaAberto = false;
  function abrindoMapa(redesenha) {
    redesenhaMapa = redesenha;
    if (mapaAberto) return;
    mapaAberto = true;
    window.MTAIlhaMapaAbriu?.();
    const p = window.__mtaDebug.player.pos;
    if (p.x > LIMITE) { vista.x = p.x; vista.z = p.z; }
    mudarVista(false);
    pintarMapa();
  }

  // ---------------------------------------------------------------- GPS pelas ruas reais (A* com fila de prioridade)
  function naRua(p) {
    let m = null, md = 1e9;
    for (const e of I.near(p.x, p.z)) {
      const { s, x, z, d } = I.projetar(e, p.x, p.z);
      if (d < md) { md = d; m = { e, x, z, s }; }
    }
    return m;
  }
  /** Cruzamento mais próximo (a polícia traça o caminho entre cruzamentos). */
  function cruzamento(x, z) {
    let m = null, md = 1e18;
    for (const e of I.near(x, z)) for (const n of [e.a, e.b]) { const q = (n.x - x) ** 2 + (n.z - z) ** 2; if (q < md) { md = q; m = n; } }
    return m ?? I.nos[0];
  }
  function caminho(ini, fim) {
    const alvo = fim, custo = new Map(), veio = new Map(), pronto = new Set(), H = [];
    const sobe = v => { let k = H.push(v) - 1; while (k) { const p = k - 1 >> 1; if (H[p][0] <= H[k][0]) break; [H[p], H[k]] = [H[k], H[p]]; k = p; } };
    const tira = () => { const r = H[0], u = H.pop(); if (H.length) { H[0] = u; let k = 0; for (;;) { let q = 2 * k + 1; if (q >= H.length) break; if (q + 1 < H.length && H[q + 1][0] < H[q][0]) q++; if (H[k][0] <= H[q][0]) break; [H[k], H[q]] = [H[q], H[k]]; k = q; } } return r; };
    // estimativa em linha reta pela via mais rápida; contramão custa caro, mas não é proibida (a pé pode)
    const PESO = [1, 1.12, 1.3, 1.7], h = n => Math.hypot(n.x - alvo.x, n.z - alvo.z);
    const trecho = (e, dir, len) => len * PESO[Math.min(e.tipo, 3)] * (e.oneway && e.oneway !== dir ? 4 : 1);
    const poe = (n, c, de) => { if (c < (custo.get(n) ?? 1e18)) { custo.set(n, c); veio.set(n, de); sobe([c + h(n), n]); } };
    poe(ini.e.a, trecho(ini.e, -1, ini.s), null); poe(ini.e.b, trecho(ini.e, 1, ini.e.len - ini.s), null);
    let melhor = 1e18, ult = null;
    while (H.length) {
      const [f, n] = tira();
      if (f >= melhor) break;
      if (pronto.has(n)) continue;
      pronto.add(n);
      const c = custo.get(n);
      for (const [no, dir, len] of [[fim.e.a, 1, fim.s], [fim.e.b, -1, fim.e.len - fim.s]]) if (n === no) { const t = c + trecho(fim.e, dir, len); if (t < melhor) { melhor = t; ult = n; } }
      for (const e of n.edges) { const ida = e.a === n; poe(ida ? e.b : e.a, c + trecho(e, ida ? 1 : -1, e.len), n); }
    }
    if (!ult) return null;
    const r = [];
    for (let n = ult; n; n = veio.get(n)) {
      r.unshift({ x: n.x, z: n.z });
      const de = veio.get(n), e = de?.edges.find(q => (q.a === de ? q.b : q.a) === n);
      if (e?.eixo) r.unshift(...(e.a === de ? e.eixo : e.eixo.slice().reverse()).slice(1, -1).map(q => ({ x: q[0], z: q[1] })));   // a rota acompanha as curvas
    }
    return r;
  }
  let rotaFeita = null;
  function rota(de, para) {
    // enquanto o jogador segue a rota, só corta o que já ficou para trás
    if (rotaFeita && rotaFeita.x === para.x && rotaFeita.z === para.z) {
      const p = rotaFeita.pontos;
      let k = -1, md = 45;
      for (let i = 0; i < p.length - 1; i++) {
        const dx = p[i + 1].x - p[i].x, dz = p[i + 1].z - p[i].z, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((de.x - p[i].x) * dx + (de.z - p[i].z) * dz) / l2));
        const d = Math.hypot(p[i].x + dx * t - de.x, p[i].z + dz * t - de.z);
        if (d < md) { md = d; k = i; }
      }
      if (k >= 0) return { points: [de, ...p.slice(k + 1)], byRoad: true };
    }
    const a = naRua(de), b = naRua(para);
    if (!a || !b) return { points: [de, para], byRoad: false };
    if (a.e === b.e) return { points: [de, { x: a.x, z: a.z }, { x: b.x, z: b.z }, para], byRoad: true };
    const c = caminho(a, b);
    if (!c) return { points: [de, para], byRoad: false };
    rotaFeita = { x: para.x, z: para.z, pontos: [{ x: a.x, z: a.z }, ...c, { x: b.x, z: b.z }, { x: para.x, z: para.z }] };
    return { points: [de, ...rotaFeita.pontos], byRoad: true };
  }

  // ---------------------------------------------------------------- vagas: a frota inteira espalhada pela ilha
  // a mesma frota e as mesmas proporções do trânsito (frota.js, preferredTraffic); nada de blindados, caminhões ou ônibus parados
  const PESOS = Object.entries(window.MTAFleet?.preferredTraffic ?? { ferrari_458: 1 }), TOTAL = PESOS.reduce((v, q) => v + q[1], 0);
  const sorteia = v => { for (const [key, peso] of PESOS) if ((v -= peso / TOTAL) <= 0) return key; return "ferrari_458"; };
  const DUAS = ["sport-motorcycle", "bigua", "gaivota", "bicicleta_urbana", "patinete"];
  // o que cada destino oferece, do mais perto para o mais longe (o helicóptero vem de helicopteros.js)
  const NO_INICIO = [["ferrari_458", 0xad151c], ["cruze_ltz_2014", 0xf6f4f1], ["grand_tourer", 0x6e2439], ["muscle_coupe", 0xe46624], ["vinish_supercar", 0xf3c329], ["sport-motorcycle"], ["bigua"], ["bicicleta_urbana"], ["viatura"]];
  const EXTRAS = [[["ferrari_458", 0xad151c], ["vinish_supercar"], ["sport-motorcycle"]], [["ferrari_458", 0xf2c230], ["muscle_coupe"]], [["ferrari_458", 0xad151c], ["grand_tourer"], ["bicicleta_urbana"]], [["mint_muscle"], ["ferrari_458"]]];
  const NA_AGUA = { "Beira-Mar Norte": ["lancha", "jetski", "iate", "pirata_escuna"], "Lagoa da Conceição": ["canoa", "jetski", "lancha"], "Barra da Lagoa": ["traineira", "baleeira", "jetski"], "Ribeirão da Ilha": ["baleeira", "canoa"], "Santo Antônio de Lisboa": ["baleeira", "lancha", "pirata_escuna"],
    "Jurerê Internacional": ["luxury-motor-yacht", "jetski", "lancha", "catamara"], "Canasvieiras": ["pirata_brigue", "lancha", "catamara", "jetski"], "Jurerê Tradicional": ["catamara", "jetski"], "Ingleses": ["traineira", "jetski", "lancha"], "Pântano do Sul": ["traineira", "baleeira"], "Armação": ["traineira", "pirata_escuna"],
    "Ponta das Canas": ["traineira", "jetski"], "Sambaqui": ["baleeira", "lancha"], "Cacupé": ["iate", "jetski"], "Coqueiros": ["lancha", "jetski"], "Daniela": ["jetski", "lancha"],
    "Ilha do Campeche": ["pirata_escuna", "baleeira", "passeio", "baleeira", "lancha", "jetski"], "Campeche": ["baleeira", "jetski"], "São José · Centro Histórico": ["baleeira", "lancha"], "São José · Ponta de Baixo": ["traineira", "baleeira", "jetski"] };
  const NA_PRAIA = ["jetski", "jetski", "lancha", "jetski", "catamara", "jetski", "baleeira", "passeio"];   // fundeados diante dos guarda-sóis
  const pedidos = new Map();               // ladrilho → veículos especiais que ele deve receber
  I.destinos.forEach((q, k) => {
    const i = Math.floor((q.x - OX) / LADO), j = Math.floor(q.z / LADO), lista = q.x === I.partida.x && q.z === I.partida.z ? NO_INICIO : EXTRAS[k % EXTRAS.length];
    pedidos.set(i + "_" + j, { x: q.x, z: q.z, lista: [...lista], agua: [...NA_AGUA[q.nome] ?? []] });
  });
  const vagasDe = new Map();               // ladrilho → vagas criadas
  const azar = sem => () => { sem = sem + 0x6D2B79F5 | 0; let t = Math.imul(sem ^ sem >>> 15, 1 | sem); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  /** Chão livre, plano, seco e fora de qualquer rua para um veículo de meio-comprimento c e meia-largura l. */
  function livre(x, z, yaw, c, l) {
    const col = ctx.mundo.col, fx = Math.sin(yaw), fz = Math.cos(yaw), y = I.height(x, z);
    if (y < .7) return false;
    for (const [a, b] of [[0, 0], [c, l], [c, -l], [-c, l], [-c, -l], [0, l], [0, -l]]) {
      const px = x + fx * a + fz * b, pz = z + fz * a - fx * b, h = I.height(px, pz);
      if (Math.abs(h - y) > .55 || I.road(px, pz) || col.pointBlocked(px, pz, h + .8)) return false;
    }
    return !ctx.vagas.some(v => Math.hypot(v.x - x, v.z - z) < c + 3.4);
  }
  const TIPOS = { heli: [7, 6.5], jet: [7, 6.5] };
  const ruasDe = t => I.near(t.cx, t.cz).filter(e => e.tipo > 0 && !e.bridge && e.len > 9 && Math.floor(((e.a.x + e.b.x) / 2 - OX) / LADO) === t.i && Math.floor((e.a.z + e.b.z) / 2 / LADO) === t.j);
  function criar(lista, key, cor, x, z, yaw, extra) {
    if (!window.__mtaDebug.vehicle(key)) return false;
    const v = { key, x, z, yaw, color: cor, v: null, near: 260, ilha: true, ...extra };
    ctx.vagas.push(v); lista.push(v); est.vagas++;
    return true;
  }
  function criarVagas(t) {
    const lista = [], r = azar(t.i * 7919 + t.j * 104729), es = ruasDe(t), p = pedidos.get(t.chave);
    vagasDe.set(t.chave, lista);
    const tenta = (e, key, cor, extra) => {
      const k = TIPOS[window.__mtaDebug.vehicle(key)?.kind], L = window.__mtaDebug.vehicle(key)?.L ?? 4.4, [c, l] = k ?? [L / 2 + .3, L > 6 ? 1.6 : 1.15];
      for (const f of [.5, .28, .72]) for (const lado of r() < .5 ? [1, -1] : [-1, 1]) for (const rec of k ? [9, 14] : [3.6, 5.2]) {
        const d = lado * (e.w / 2 + rec + (k ? l - 4 : 0)), [ex, ez, dx, dz] = I.noEixo(e, e.len * f), x = ex - dz * d, z = ez + dx * d;
        const yaw = Math.atan2(dx, dz) + (r() < .5 ? Math.PI : 0);
        if (livre(x, z, yaw, c, l)) return criar(lista, key, cor, x, z, yaw, extra);
      }
      return false;
    };
    if (p) {
      const perto = es.slice().sort((a, b) => Math.hypot((a.a.x + a.b.x) / 2 - p.x, (a.a.z + a.b.z) / 2 - p.z) - Math.hypot((b.a.x + b.b.x) / 2 - p.x, (b.a.z + b.b.z) / 2 - p.z));
      for (const [key, cor] of p.lista) for (const e of perto) if (tenta(e, key, cor, { near: 420 })) break;
      // barcos: água funda mais perto do destino
      let achados = 0;
      for (let d = 40; d < 900 && achados < p.agua.length; d += 18) for (let a = 0; a < 28 && achados < p.agua.length; a++) {
        const x = p.x + Math.cos(a / 28 * 6.283) * d, z = p.z + Math.sin(a / 28 * 6.283) * d;
        if ([0, 1, 2, 3, 4, 5, 6, 7].some(q => I.height(x + Math.cos(q * .785) * 9, z + Math.sin(q * .785) * 9) > -1.1) || ctx.vagas.some(v => Math.hypot(v.x - x, v.z - z) < 24)) continue;
        if (criar(lista, p.agua[achados], undefined, x, z, a, { near: 520, y: 0 })) achados++; else p.agua.splice(achados, 1);
      }
    }
    // praias: jet skis e barcos na água rasa mais próxima dos guarda-sóis
    const sois = window.MTAIlhaPraia?.sois[t.chave] ?? [];
    for (let n = 0, k = 0; sois.length > 14 && k < 8 && n < 4; k++) {
      const q = 2 * (r() * sois.length / 2 | 0), x0 = t.x + sois[q], z0 = t.z + sois[q + 1], a0 = r() * 6.283;
      busca: for (let d = 24; d < 190; d += 9) for (let a = 0; a < 16; a++) {
        const x = x0 + Math.sin(a0 + a * .3927) * d, z = z0 + Math.cos(a0 + a * .3927) * d;
        if ([0, 1, 2, 3, 4, 5].some(o => I.height(x + Math.cos(o * 1.047) * 6, z + Math.sin(o * 1.047) * 6) > -1.1)) continue;
        if (!ctx.vagas.some(v => Math.hypot(v.x - x, v.z - z) < 16) && criar(lista, NA_PRAIA[(t.i + t.j + n) % NA_PRAIA.length], undefined, x, z, r() * 6.283, { y: 0, near: 300 })) n++;
        break busca;
      }
    }
    for (let n = 0, k = 0; k < 16 && n < 5 && es.length; k++) {
      const e = es[r() * es.length | 0], duas = r() < .16;
      if (tenta(e, duas ? DUAS[r() * DUAS.length | 0] : sorteia(r()), undefined)) n++;
    }
  }
  /** Tira de cena o que ficou longe, para a frota não crescer durante uma viagem comprida. */
  function recolher(v, jogador, trafego) {
    const c = v.v;
    if (!c) return true;
    if (!trafego.cars.includes(c)) { v.v = null; return true; }
    if (c.driver === "player" || jogador.car === c || jogador.lastCar === c) return false;
    if (Math.hypot(c.pos.x - jogador.pos.x, c.pos.z - jogador.pos.z) < Math.max(420, v.near + 160)) return false;
    trafego.removeCar(c);
    v.v = null;
    return true;
  }
  /** Um helicóptero à espera em todo lugar em que se chega. A vaga pertence ao ladrilho em que o jogador está. */
  function heliAqui(x, z, nome, key) {
    const q = nome ? null : I.destinos.find(q => Math.hypot(q.x - x, q.z - z) < 260), v = window.MTAHelicopteros?.garantir(x, z, nome ?? q?.nome ?? I.zone(x, z), key);
    if (!v || v.ilha) return;
    v.ilha = true;
    const k = Math.floor((v.x - OX) / LADO) + "_" + Math.floor(v.z / LADO);
    if (!vagasDe.has(k) && I.tiles.get(k)?.montado) criarVagas(I.tiles.get(k));
    if (!vagasDe.has(k)) vagasDe.set(k, []);
    vagasDe.get(k).push(v);
  }
  /** O jogador acabou de chegar a um lugar: os carros em volta já devem estar lá. */
  function chegou() {
    const t0 = performance.now(), p = window.__mtaDebug.player.pos;
    for (const t of I.tiles.values()) if (t.montado && t.col && !vagasDe.has(t.chave) && Math.hypot(t.cx - p.x, t.cz - p.z) < 520) criarVagas(t);
    heliAqui(p.x, p.z);
    est.vagasMs = Math.round(performance.now() - t0);
    ctx.estacionar();
    est.chegadaMs = Math.round(performance.now() - t0);
  }
  // bases: helicópteros militares lado a lado; e, na cidade toda, um a cada quilômetro (um em três é militar)
  const BASES = [["Base Aérea", -2114, 8719], ["Comando da Polícia Militar", 94, -529], ["Fortaleza de São José da Ponta Grossa", 3356, -18320], ["Forte Santana", -1517, -493], ["Fortaleza da Barra da Lagoa", 11498, -1058], ["Hospital Universitário", 3080, 260], ["Hospital Governador Celso Ramos", 760, -930], ["Hospital Regional de São José", -8120, 1140]];
  const semHeli = new Set(), feitos = new Set();
  function espalharHelis(p) {
    if (!window.MTAHelicopteros) return;
    for (const [nome, x, z] of BASES) {
      const X = x + OX, d = Math.hypot(X - p.x, z - p.z), militar = !/Hospital/.test(nome);
      if (d > 700) feitos.delete(nome);
      else if (d < 460 && !feitos.has(nome) && I.tiles.get(Math.floor(x / LADO) + "_" + Math.floor(z / LADO))?.col) { feitos.add(nome); for (const [a, b] of nome === "Base Aérea" ? [[0, 0], [170, 0], [0, 170], [170, 170]] : [[0, 0]]) heliAqui(X + a, z + b, nome, militar ? "beijaflor_militar" : "beijaflor"); return; }
    }
    for (const t of I.tiles.values()) {
      if ((t.i + t.j) & 1 || !t.montado || !t.col || t.comHeli || semHeli.has(t.chave) || Math.hypot(t.cx - p.x, t.cz - p.z) > 620) continue;
      t.comHeli = true;
      if (I.height(t.cx, t.cz) < .5) { semHeli.add(t.chave); continue; }
      heliAqui(t.cx, t.cz, I.zone(t.cx, t.cz), (t.i * 7 + t.j * 5) % 3 ? "beijaflor" : "beijaflor_militar");
      return;                                   // um por vez, para não pesar no quadro
    }
  }
  let varre = 0, heliEm = null;
  function cuidarDasVagas(dbg) {
    const agora = performance.now();
    if (agora < varre) return;
    varre = agora + 400;
    for (const v of ctx.vagas) if (v.ilha) recolher(v, dbg.player, dbg.traffic);
    for (const [k, lista] of vagasDe) if (!I.tiles.has(k)) {
      const presas = lista.filter(v => !recolher(v, dbg.player, dbg.traffic));
      for (const v of lista) if (!presas.includes(v)) { ctx.vagas.splice(ctx.vagas.indexOf(v), 1); if (v.blip) window.MTAHelicopteros.esquecer(v); }
      if (presas.length) vagasDe.set(k, presas); else vagasDe.delete(k);
    }
    // um ladrilho por vez, já com os colisores no lugar
    if (I.fila) return;
    let perto = null, md = 1e9;
    for (const t of I.tiles.values()) if (t.montado && t.col && !vagasDe.has(t.chave)) { const q = Math.hypot(t.cx - dbg.player.pos.x, t.cz - dbg.player.pos.z); if (q < md) { md = q; perto = t; } }
    if (perto && md < 420) return criarVagas(perto);
    espalharHelis(dbg.player.pos);
    if (perto) return criarVagas(perto);
    // quem chega dirigindo a um bairro também encontra o helicóptero dele
    const p = dbg.player.pos, q = I.destinos.find(q => q !== heliEm && Math.hypot(q.x - p.x, q.z - p.z) < 300);
    if (q && dbg.player.mode !== "dead") { heliEm = q; { const c = I.chegadaEm(q, false); heliAqui(c[0], c[1], q.nome); }; }
    else if (heliEm && Math.hypot(heliEm.x - p.x, heliEm.z - p.z) > 900) heliEm = null;
  }

  // ---------------------------------------------------------------- hospital e cadeia
  let leito = null;
  function acordar(posicao) {
    const h = leito ?? hospitalPerto(posicao.x, posicao.z), p = I.chegadaEm(h, false);
    leito = null;
    return { name: h.nome, recovery: { x: p[0], y: I.height(p[0], p[1]), z: p[1], yaw: p[2] } };
  }
  let solto = 0, caido = false;
  function quadro(dbg) {
    if (ctx) window.MTAIlhaPraia?.quadro(dbg);
    if (!ctx || dbg.state === "title" || dbg.state === "loading") return;
    const p = dbg.player, preso = ctx.mundo.locations.city.jail?.detained;
    if (dbg.state !== "map") mapaAberto = false;
    // a cidade em volta do hospital já vai carregando enquanto o jogador está caído
    if (p.mode === "dead" && !leito && p.pos.x > LIMITE) leito = hospitalPerto(p.pos.x, p.pos.z);
    if (leito) { foco.x = leito.x; foco.z = leito.z; }
    // fora da ilha só existe a cadeia: quem sai dela volta para onde foi preso
    if (p.pos.x < LIMITE && !preso && dbg.state === "play" && p.mode === "foot") {
      if (++solto > 20) { solto = 0; const q = I.chegadaEm({ x: foco.x, z: foco.z }, false); dbg.teleport(q[0], q[1], q[2]); chegou(); dbg.hud()?.msg(`Você está de volta à rua, em <b>${I.zone(q[0], q[1])}</b>.`, 4); }
    } else solto = 0;
    if (caido && p.mode === "foot" && p.pos.x > LIMITE) chegou();     // acordou no hospital
    caido = p.mode === "dead";
    if (dbg.state === "play") cuidarDasVagas(dbg);
  }

  // ---------------------------------------------------------------- viagens e boas-vindas
  function onibus(k) {
    const q = I.destinos[k], m = document.getElementById("travelmsg");
    if (I.viajar(q)) m.textContent = `Indo para ${q.nome}…`;
    else m.textContent = I.viagem ? `Já estamos indo para ${I.viagem}…` : "Para viajar, fique em terra: a pé ou de carro.";
  }
  const ola = quem => `Bem-vindo a <b>${onde}</b>, ${quem}! Esta é a Ilha em tamanho real. Há um <b>helicóptero</b> 🚁 por perto. Aperte <b>M</b> para o mapa e o GPS, ou <b>Esc</b> para viajar.`;

  // ---------------------------------------------------------------- escolher o bairro na tela de título
  let nascendo = 0, onde = I.partida.nome;
  /** Leva o ponto de partida para o destino q, ainda no título; o botão fica à espera das ruas de lá. */
  async function nascer(q, botao) {
    const vez = ++nascendo, dbg = window.__mtaDebug, p = I.chegadaEm(q, false);
    [inicio.x, inicio.z, inicio.yaw] = p;
    onde = q.nome;
    I.foco.x = p[0]; I.foco.z = p[1];
    if (botao) { botao.dataset.texto ??= botao.textContent; botao.disabled = true; botao.textContent = "CARREGANDO…"; }
    const t0 = performance.now();
    while (vez === nascendo && performance.now() - t0 < 15000 && !(performance.now() - t0 > 400 && I.cercado(p[0], p[1]))) await new Promise(r => setTimeout(r, 60));
    if (vez !== nascendo) return;
    dbg.teleport(p[0], p[1], p[2]);
    chegou();
    if (botao) { botao.disabled = false; botao.textContent = botao.dataset.texto; }
  }

  // ---------------------------------------------------------------- abertura (chamada pelo jogo antes de compilar os materiais)
  async function abrir(c) {
    const t0 = performance.now();
    ctx = c;
    limpar();
    lugares.push(...ctx.mundo.placeBlips.filter(b => b.x > LIMITE));   // navios e cais
    ctx.mundo.placeBlips.splice(0, Infinity, ...lugares);
    ctx.mundo.locations.city.nearestHospital = acordar;
    ctx.vagas.splice(0, Infinity, ...ctx.vagas.filter(v => v.x > LIMITE));   // garagem, heliponto e barcos da mansão
    await I.preparar();
    // a cidade em volta do ponto de partida já entra montada, e os materiais dela compilam junto
    for (let k = 0; k < 160; k++) { I.bombear(30); if (I.cercado(foco.x, foco.z)) break; await new Promise(r => setTimeout(r, 40)); }
    I.bombear(400);
    chegou();
    window.MTAActors?.loadRegional();      // moradores: já vão carregando na tela de título
    est.aberturaMs = Math.round(performance.now() - t0);
  }

  return Object.freeze({ inicio, est, vista, lugares, hospitais, marcar, fechar, abrir, mapa, abrindoMapa, nascer, rota, cruzamento, chegou, onibus, ola, quadro, get vagas() { return ctx?.vagas; } });
})();
