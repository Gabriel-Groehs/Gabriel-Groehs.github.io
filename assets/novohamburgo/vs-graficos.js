/* Vale dos Sinos GTA — perfis de gráficos, ajustes individuais, adaptação automática e painel de diagnóstico (F4).
   Os três perfis do jogo (Leve, Médio, Lindão) continuam; aqui entram o Ultra, os ajustes finos e:
     adaptação   quando 5% dos quadros passam de 34 ms, encurta aos poucos o alcance dos detalhes e segura o trânsito; só devolve depois de 9 s folgados
                 (dois limites e espera entre mudanças, para não ficar indo e voltando). A resolução dinâmica do jogo cuida da placa de vídeo; esta cuida da CPU;
     diagnóstico média, mínimo, 1% pior, p95/p99, travadas, CPU, GPU, desenhos, memória e o que está carregado. VSGraficos.relatorio() devolve os mesmos números. */
window.VSGraficos = (() => {
  "use strict";
  const CH = "vsGraficos", ler = () => { try { return JSON.parse(localStorage.getItem(CH)) ?? {}; } catch { return {}; } };
  const op = ler(), gravar = () => { try { localStorage.setItem(CH, JSON.stringify(op)); } catch { /* sem armazenamento */ } };
  const ULTRA = { pr: 2, shadow: 4096, shadowSize: 88, trees: 5200, cars: 24, peds: 32, locals: 22, view: 1.3 };
  const AJUSTES = {
    sombra: ["Sombras", { 0: "Desligadas", 1024: "Simples", 2048: "Nítidas", 4096: "Muito nítidas" }, (n, v) => { n.shadow = +v; n.shadowSize = { 0: 0, 1024: 48, 2048: 64, 4096: 88 }[v]; }],
    transito: ["Trânsito", { 6: "Pouco", 13: "Médio", 18: "Cheio", 26: "Hora do pico" }, (n, v) => { n.cars = +v; }],
    pedestres: ["Pedestres", { 6: "Poucos", 14: "Médio", 22: "Muitos", 34: "Calçadão" }, (n, v) => { n.peds = +v; }],
    alcance: ["Alcance", { .7: "Curto", 1: "Normal", 1.3: "Longo" }, (n, v) => { n.view = +v; }],
    brilho: ["Brilho da luz", { 0: "Não", 1: "Sim" }, (n, v) => { n.bloom = v === "1"; }],
    bordas: ["Bordas suaves", { 0: "Não", 1: "Sim" }, (n, v) => { n.aa = v === "1"; }],
    resolucao: ["Resolução", { .75: "75%", 1: "100%", 1.5: "150%", 2: "200%" }, (n, v) => { n.pr = +v; }],
  };
  let perfil = "alta", base = null;
  /** Chamado pelo jogo ao abrir, com a tabela do perfil escolhido. */
  function aplicar(n, q) {
    perfil = op.ultra && q === "alta" ? "ultra" : q; base = { ...n, ...(perfil === "ultra" ? ULTRA : {}) };
    const r = { ...base };
    for (const [k, v] of Object.entries(op.fino ?? {})) if (AJUSTES[k]?.[1][v]) AJUSTES[k][2](r, String(v));
    return r;
  }

  // ---------------------------------------------------------------- menus
  function menus() {
    const css = document.createElement("style");
    css.textContent = ".vs-fino{margin:6px 0;text-align:left}.vs-fino summary{cursor:pointer;opacity:.85}.vs-fino div{display:flex;flex-wrap:wrap;gap:8px 14px;padding:8px 0}.vs-fino label{display:flex;gap:6px;align-items:center;font-size:13px}.vs-fino select{font:inherit;padding:3px 6px;border-radius:5px;background:#14213a;color:#f2ead8;border:1px solid #c9a34a}";
    document.head.append(css);
    const refazer = () => { gravar(); location.reload(); };
    document.addEventListener("click", e => { const b = e.target.closest?.(".chip[data-q]"); if (!b || !op.ultra) return; op.ultra = false; gravar(); if (b.dataset.q === "alta") location.reload(); }, true);
    for (const alta of document.querySelectorAll('.chip[data-q="alta"]')) {
      const u = document.createElement("button"); u.type = "button"; u.className = "chip"; u.textContent = "Ultra"; u.title = "Sombras de 4096, mais trânsito, mais gente e alcance maior. Para placa de vídeo dedicada.";
      if (perfil === "ultra") { u.classList.add("on"); alta.classList.remove("on"); }
      u.addEventListener("click", () => { if (perfil === "ultra") return; op.ultra = true; gravar(); const d = window.__mtaDebug, w = window.MTACidadeKit?.world; if (w?.save) { w.save.quality = "alta"; w.saveProfile(); } else d?.persist?.(); location.reload(); });
      alta.after(u);
      const det = document.createElement("details"); det.className = "vs-fino"; det.innerHTML = "<summary>Ajustes finos dos gráficos</summary><div></div>"; const cx = det.lastChild;
      for (const [k, [nome, opcoes]] of Object.entries(AJUSTES)) {
        const l = document.createElement("label"), s = document.createElement("select"); l.append(nome, s); s.append(new Option("do perfil", ""));
        for (const v of Object.keys(opcoes).sort((a, b) => a - b)) s.append(new Option(opcoes[v], v)); s.value = op.fino?.[k] ?? "";
        s.addEventListener("change", () => { op.fino ??= {}; if (s.value === "") delete op.fino[k]; else op.fino[k] = s.value; refazer(); }); cx.append(l);
      }
      const l = document.createElement("label"), c = document.createElement("input"); c.type = "checkbox"; c.checked = op.adaptar !== false; l.append(c, "Adaptar sozinho ao computador"); c.addEventListener("change", () => { op.adaptar = c.checked; gravar(); if (!c.checked) nivel = 0; }); cx.append(l);
      alta.closest(".row").after(det);
    }
  }

  // ---------------------------------------------------------------- medição
  const N = 1200, tempos = new Float32Array(N), cpus = new Float32Array(N); let n = 0, ant = 0, d = null, travas = 0, inicio = 0, desenhoMs = 0;
  const pct = (l, k) => l.length ? l[Math.min(l.length - 1, Math.floor(l.length * k))] : 0;
  function janela(q) { const m = Math.min(n, q, N), l = []; for (let k = 1; k <= m; k++) l.push(tempos[(n - k + N * 4) % N]); return l; }
  function resumo(q = N) {
    const l = janela(q), o = [...l].sort((a, b) => a - b), soma = l.reduce((a, b) => a + b, 0), pior = o.slice(-Math.max(1, Math.ceil(o.length / 100)));
    return { quadros: l.length, fps: l.length ? 1000 * l.length / soma : 0, min: o.length ? 1000 / o[o.length - 1] : 0, low1: pior.length ? 1000 * pior.length / pior.reduce((a, b) => a + b, 0) : 0, p50: pct(o, .5), p95: pct(o, .95), p99: pct(o, .99), max: o[o.length - 1] ?? 0 };
  }
  // tempo da placa de vídeo: só enquanto o painel está aberto
  let gpu = { ext: null, livre: [], voo: [], ms: null };
  function gpuAntes(gl) { if (!painel) return null; gpu.ext ??= gl.getExtension("EXT_disjoint_timer_query_webgl2") ?? false; if (!gpu.ext || gpu.voo.length > 5) return null; const q = gpu.livre.pop() ?? gl.createQuery(); gl.beginQuery(gpu.ext.TIME_ELAPSED_EXT, q); return q; }
  function gpuDepois(gl, q) {
    if (q) { gl.endQuery(gpu.ext.TIME_ELAPSED_EXT); gpu.voo.push(q); }
    while (gpu.voo.length && gl.getQueryParameter(gpu.voo[0], gl.QUERY_RESULT_AVAILABLE)) { const f = gpu.voo.shift(); if (!gl.getParameter(gpu.ext.GPU_DISJOINT_EXT)) { const ms = gl.getQueryParameter(f, gl.QUERY_RESULT) / 1e6; gpu.ms = gpu.ms === null ? ms : gpu.ms * .9 + ms * .1; } gpu.livre.push(f); }
  }
  function relatorio() {
    const r = resumo(), I = window.MTAIlha, i = d.renderer.info, P = window.VSPortas?.est, F = window.VSFluidez?.est, O = window.VSOclusao?.est, f = v => +v.toFixed(1);
    return { perfil, fino: op.fino ?? {}, nivel, fps: f(r.fps), min: f(r.min), low1: f(r.low1), p50: f(r.p50), p95: f(r.p95), p99: f(r.p99), max: f(r.max), travadas: travas, minutos: f((performance.now() - inicio) / 6e4), cpuMs: f(window.__mtaRes?.ct?.cpu ?? 0), desenhoMs: f(desenhoMs), gpuMs: gpu.ms === null ? null : f(gpu.ms),
      desenhos: i.render.calls, triangulos: i.render.triangles, geometrias: i.memory.geometries, texturas: i.memory.textures, programas: i.programs?.length, memoriaMB: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576), resolucao: f(d.renderer.getPixelRatio()),
      carros: d.traffic.cars.length, pedestres: d.traffic.peds.length, ocultos: O?.ocultos ?? 0, miudos: O?.miudos ?? 0, ladrilhos: [...I.tiles.values()].filter(t => t.montado).length, fila: I.fila, baixando: I.baixando, shadersAdiados: F?.adiados ?? 0, shaderEsperaMs: F?.esperaMax ?? 0, interiores: P?.montadas ?? 0, interiorMs: P?.montarMs ?? 0, sala: window.VSPortas?.dentro?.q.nome ?? null };
  }
  let painel = null;
  function alternar() {
    if (painel) { painel.remove(); painel = null; return; }
    painel = document.createElement("div"); painel.id = "vs-diagnostico";
    painel.style.cssText = "position:fixed;left:10px;top:70px;z-index:99;background:rgba(18,30,52,.92);color:#f2ead8;font:12px/1.5 ui-monospace,monospace;padding:10px 12px;border:1px solid #c9a34a;border-radius:6px;white-space:pre;pointer-events:none";
    document.body.append(painel); pintar();
  }
  function pintar() {
    if (!painel || !d) return;
    const r = relatorio();
    painel.textContent = `DIAGNÓSTICO · F4        perfil ${r.perfil}, nível ${r.nivel}\n` +
      `fps      ${r.fps} média · ${r.low1} no 1% pior · ${r.min} mínimo\nquadro   ${r.p50} ms típico · p95 ${r.p95} · p99 ${r.p99} · pior ${r.max}\ntravadas ${r.travadas} acima de 50 ms em ${r.minutos} min\n` +
      `CPU ${r.cpuMs} ms (desenho ${r.desenhoMs}) · GPU ${r.gpuMs ?? "—"} ms\n${r.desenhos} desenhos · ${(r.triangulos / 1e6).toFixed(2)} mi triângulos · resolução ${r.resolucao}\n${r.geometrias} geometrias · ${r.texturas} texturas · ${r.programas} shaders\nmemória JS ${r.memoriaMB} MB\n` +
      `${r.carros} veículos · ${r.pedestres} pedestres · ${r.ocultos} atrás de prédio · ${r.miudos} miúdos\n${r.ladrilhos} ladrilhos · ${r.fila} na fila · ${r.baixando} baixando\nshaders em paralelo ${r.shadersAdiados} (até ${r.shaderEsperaMs} ms)\ninteriores ${r.interiores} (montar: até ${r.interiorMs} ms)${r.sala ? " · dentro: " + r.sala : ""}`;
  }
  addEventListener("keydown", e => { if (e.code === "F4" && !e.altKey) { e.preventDefault(); alternar(); } });

  // ---------------------------------------------------------------- adaptação
  const NIVEIS = [[1, 1, 1, 2], [.88, .85, 1, 2.6], [.76, .7, .85, 3.2], [.64, .55, .7, 4], [.52, .45, .55, 5]];      // alcance, detalhe dos carros, trânsito, pixels
  let nivel = 0, alcance = 1, ruins = 0, bons = 0, mudou = 0, carros0 = 0, peds0 = 0, lod0 = 1;
  function adaptar(agora) {
    const t = d.traffic, livre = op.adaptar !== false && d.state === "play" && document.hasFocus();
    if (!carros0) { carros0 = t.opt.cars = Math.round(t.opt.cars * 1.25); peds0 = t.opt.peds; lod0 = t.lodK || 1; }
    if (livre && n > 200) {
      const { p95 } = resumo(150);
      if (p95 > 34) { ruins++; bons = 0; } else { ruins = 0; bons = p95 < 21 ? bons + 1 : 0; }
      if (ruins >= 2 && nivel < 4 && agora - mudou > 4000) { nivel++; mudou = agora; ruins = bons = 0; }
      else if (bons >= 6 && nivel > 0 && agora - mudou > 9000) { nivel--; mudou = agora; ruins = bons = 0; }
    } else ruins = bons = 0;
    const [, l, q, px] = NIVEIS[nivel]; t.lodK = lod0 * l; t.opt.cars = Math.round(carros0 * q); t.opt.peds = Math.round(peds0 * q); if (window.VSOclusao?.teste) VSOclusao.teste.pixels = px;
  }
  function instalar() {
    d = window.__mtaDebug; inicio = performance.now();
    const R = d.renderer, desenha = R.render, gl = R.getContext();
    R.render = function (cena, cam) { if (cena !== d.scene) return desenha.apply(this, arguments); const t = performance.now(), q = gpuAntes(gl); try { return desenha.apply(this, arguments); } finally { gpuDepois(gl, q); desenhoMs = desenhoMs * .94 + (performance.now() - t) * .06; } };
    const quadro = agora => {
      const dt = agora - ant; ant = agora;
      if (dt > 0 && dt < 5000 && d.state === "play" && !document.hidden) { tempos[n++ % N] = dt; if (dt > 50) travas++; }
      const alvo = NIVEIS[nivel][0] * (op.fino?.alcance ? +op.fino.alcance : perfil === "ultra" ? 1.25 : 1);
      if (Math.abs(alcance - alvo) > .004) { alcance += Math.sign(alvo - alcance) * Math.min(Math.abs(alvo - alcance), .0015 * Math.min(dt, 50) / 16); window.MTAIlha.definirAlcance(alcance); }
      requestAnimationFrame(quadro);
    };
    requestAnimationFrame(quadro);
    setInterval(() => { try { adaptar(performance.now()); } catch { /* o jogo ainda está abrindo */ } }, 1500); setInterval(pintar, 500);
  }
  addEventListener("DOMContentLoaded", menus);
  const espera = setInterval(() => { const x = window.__mtaDebug; if (!x?.renderer || !x.traffic?.opt || !window.MTAIlha) return; clearInterval(espera); instalar(); }, 120);
  return Object.freeze({ aplicar, relatorio, resumo, alternar, get perfil() { return perfil; }, get nivel() { return nivel; }, forcar: v => { nivel = v; mudou = performance.now(); } });
})();
