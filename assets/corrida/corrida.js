/* Corrida da Ilha · jogo. Física arcade, pilotos da IA, câmera, HUD, menus e controles. */
(() => {
  "use strict";
  const T = THREE;
  const { clamp, lerp, rng, angDiff } = window.CorridaUtil;
  const { PISTAS, PALETAS } = window.CorridaPistas;
  const CC = window.CorridaCarros;
  const G = 9.81, DT = 1 / 120;
  const $ = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);

  /* ---------- Preferências ---------- */
  const CHAVE = "manezinho-corrida-v1";
  const salvo = (() => { try { return JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch { return {}; } })();
  const prefs = Object.assign({ pista: "autodromo", carro: "f1", voltas: 3, adv: 5, dif: "normal", qualidade: "media", som: 1,
    pinturas: {}, recordes: {} }, salvo);
  // Versão anterior gravava som desligado por padrão: passa a vir ligado.
  if (!salvo.somV2) { prefs.som = 1; prefs.somV2 = 1; }
  const gravar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(prefs)); } catch { } };

  /* ---------- Renderizador ---------- */
  const canvas = $("jogo");
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const camera = new T.PerspectiveCamera(62, 1, .1, 6000);
  const pmrem = new T.PMREMGenerator(renderer);
  const envSala = pmrem.fromScene(new T.RoomEnvironment(), .04).texture;
  function aplicarQualidade() {
    const q = prefs.qualidade, dpr = window.devicePixelRatio || 1;
    renderer.setPixelRatio(q === "alta" ? Math.min(dpr, 2) : q === "media" ? Math.min(dpr, 1.25) : Math.min(dpr, 1) * .8);
    renderer.shadowMap.enabled = q !== "leve";
    redimensionar();
  }
  function redimensionar() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  addEventListener("resize", redimensionar);
  // Resolução dinâmica: se o quadro passa de ~25 ms (abaixo de 40 fps), reduz a escala; se sobra folga, devolve.
  const dinamica = { escala: 1, soma: 0, n: 0 };
  function ajustarResolucao(dt) {
    if (estado !== "corrida") return;
    dinamica.soma += dt; dinamica.n++;
    if (dinamica.soma < 2) return;
    const media = dinamica.soma / dinamica.n;
    dinamica.soma = 0; dinamica.n = 0;
    const antes = dinamica.escala;
    if (media > .025 && dinamica.escala > .55) dinamica.escala = Math.max(.55, dinamica.escala * .85);
    else if (media < .015 && dinamica.escala < 1) dinamica.escala = Math.min(1, dinamica.escala * 1.1);
    if (antes !== dinamica.escala) {
      const q = prefs.qualidade, dpr = window.devicePixelRatio || 1;
      const base = q === "alta" ? Math.min(dpr, 2) : q === "media" ? Math.min(dpr, 1.25) : Math.min(dpr, 1) * .8;
      renderer.setPixelRatio(base * dinamica.escala);
      redimensionar();
    }
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden && (estado === "corrida" || estado === "largada")) pausar(true); });

  /* ---------- Estado ---------- */
  let estado = "inicio";
  let cena = null, pista = null, sol = null, ceu = null, farolJogador = null;
  let pilotos = [], jogador = null, corrida = null;
  let camModo = 0, tremor = 0;
  const NOMES = ["Seu Biné", "Dona Nena", "Zé da Lancha", "Tainha Veloz", "Rendeira Turbo", "Vó Cotinha", "Surfista da Joaca", "Pescador Zeca", "Mané do Ribeirão", "Deise"];

  /* ---------- Entrada ---------- */
  const teclas = new Set();
  const toque = { esq: false, dir: false, acel: false, freio: false, mao: false };
  addEventListener("keydown", e => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) e.preventDefault();
    teclas.add(e.code);
    if (e.repeat) return;
    if (estado === "corrida" || estado === "largada" || estado === "fim") {
      if (e.code === "KeyC") camModo = (camModo + 1) % 3;
      if (e.code === "KeyR" && jogador && estado === "corrida") reposicionar(jogador);
      if (e.code === "KeyM") alternarSom();
      if (e.code === "Escape" || e.code === "KeyP") pausar(true);
    } else if (estado === "pausa" && (e.code === "Escape" || e.code === "KeyP")) pausar(false);
  });
  addEventListener("keyup", e => teclas.delete(e.code));
  addEventListener("blur", () => teclas.clear());
  const tem = (...c) => c.some(k => teclas.has(k));
  let entradaTeste = null;
  function lerControles() {
    if (entradaTeste) return Object.assign({ acel: 0, freio: 0, dir: 0, mao: false, analogico: false }, entradaTeste);
    let acel = tem("ArrowUp", "KeyW") || toque.acel ? 1 : 0;
    let freio = tem("ArrowDown", "KeyS") || toque.freio ? 1 : 0;
    let dir = (tem("ArrowRight", "KeyD") || toque.dir ? 1 : 0) - (tem("ArrowLeft", "KeyA") || toque.esq ? 1 : 0);
    let mao = tem("Space") || toque.mao;
    let analogico = false;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) {
      if (!p) continue;
      const ax = p.axes[0] || 0;
      if (Math.abs(ax) > .12) { dir = clamp(ax * 1.1, -1, 1); analogico = true; }
      const rt = p.buttons[7]?.value || 0, lt = p.buttons[6]?.value || 0;
      if (rt > .05) acel = Math.max(acel, rt);
      if (lt > .05) freio = Math.max(freio, lt);
      if (p.buttons[0]?.pressed) acel = Math.max(acel, 1);
      if (p.buttons[2]?.pressed || p.buttons[1]?.pressed) mao = true;
      if (p.buttons[9]?.pressed && !lerControles.start && estado === "corrida") pausar(true);
      lerControles.start = !!p.buttons[9]?.pressed;
      if (p.buttons[3]?.pressed && !lerControles.cam) camModo = (camModo + 1) % 3;
      lerControles.cam = !!p.buttons[3]?.pressed;
    }
    return { acel, freio, dir, mao, analogico };
  }
  function prepararToque() {
    const ehToque = "ontouchstart" in window || navigator.maxTouchPoints > 0;
    if (!ehToque) return false;
    for (const [id, k] of [["t-esq", "esq"], ["t-dir", "dir"], ["t-acel", "acel"], ["t-freio", "freio"], ["t-mao", "mao"]]) {
      const b = $(id);
      const on = v => e => { e.preventDefault(); toque[k] = v; b.classList.toggle("on", v); };
      b.addEventListener("pointerdown", on(true));
      for (const ev of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(ev, on(false));
    }
    $("controles-dica").classList.add("oculto");
    return true;
  }
  const temToque = prepararToque();

  /* ---------- Som ----------
   * Liga por padrão no jogo, mas o navegador só libera o áudio após um clique ou tecla.
   * Fica suspenso fora da corrida (menus, pausa, aba escondida) e nunca toca nos testes automáticos. */
  const SOM_PROIBIDO = params.has("auto") || params.has("teste") || navigator.webdriver === true;
  let audio = null;
  const somEstado = { rpm: .15, carga: 0 };
  function criarAudio(mudo) {
    if (audio || ((SOM_PROIBIDO || !prefs.som) && !mudo)) return audio;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const mestre = ctx.createGain(); mestre.gain.value = 0;
      const comp = ctx.createDynamicsCompressor();
      mestre.connect(comp);
      // Modo de teste: só um analisador, nada vai para os alto-falantes.
      const analisador = ctx.createAnalyser(); analisador.fftSize = 2048;
      comp.connect(analisador);
      if (!mudo) comp.connect(ctx.destination);
      const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const ruido = () => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; };
      // Motor: serras desafinadas + subgrave + harmônico, saturados e filtrados.
      const ws = ctx.createWaveShaper(), curva = new Float32Array(1024);
      for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; curva[i] = Math.tanh(x * 2.6); }
      ws.curve = curva;
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 3.5; lp.frequency.value = 600;
      const motorG = ctx.createGain(); motorG.gain.value = 0;
      ws.connect(lp); lp.connect(motorG); motorG.connect(mestre);
      const osc = [["sawtooth", .5], ["sawtooth", .4], ["square", .35], ["sine", .25]].map(([tipo, g]) => {
        const o = ctx.createOscillator(); o.type = tipo;
        const gg = ctx.createGain(); gg.gain.value = g;
        o.connect(gg); gg.connect(ws); o.start();
        return o;
      });
      // Pneu cantando: ruído em banda estreita.
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1500; bp.Q.value = 7;
      const pneuG = ctx.createGain(); pneuG.gain.value = 0;
      ruido().connect(bp); bp.connect(pneuG); pneuG.connect(mestre);
      // Vento e rodagem.
      const vlp = ctx.createBiquadFilter(); vlp.type = "lowpass"; vlp.frequency.value = 520;
      const ventoG = ctx.createGain(); ventoG.gain.value = 0;
      ruido().connect(vlp); vlp.connect(ventoG); ventoG.connect(mestre);
      audio = { ctx, mestre, motorG, lp, osc, pneuG, ventoG, buf, bp, analisador };
    } catch (e) { audio = null; }
    return audio;
  }
  for (const ev of ["keydown", "pointerdown", "touchstart"]) addEventListener(ev, () => {
    if (!prefs.som || SOM_PROIBIDO) return;
    criarAudio();
    if (audio && audio.ctx.state === "suspended" && somAtivo()) audio.ctx.resume();
  }, { passive: true });
  const somAtivo = () => (!!prefs.som || !!audio?.teste) && (estado === "corrida" || estado === "largada" || estado === "fim");
  function alternarSom(v) {
    prefs.som = v != null ? v : prefs.som ? 0 : 1;
    gravar();
    marcarSeg("op-som", String(prefs.som));
    if (prefs.som) criarAudio();
    else if (audio) { audio.mestre.gain.value = 0; audio.ctx.suspend(); }
  }
  function somQuadro() {
    if (!audio) return;
    const t = audio.ctx.currentTime;
    if (!somAtivo() || !jogador) {
      audio.mestre.gain.setTargetAtTime(0, t, .04);
      if (audio.ctx.state === "running" && !audio.parando) audio.parando = setTimeout(() => {
        audio.parando = null;
        if (!somAtivo()) audio.ctx.suspend();
      }, 400);
      return;
    }
    if (audio.ctx.state === "suspended") audio.ctx.resume();
    const p = jogador, { rpm, carga } = somEstado;
    const f1 = p.def.f1;
    const f = (f1 ? 72 : 34) + rpm * (f1 ? 340 : 150);
    const [o1, o2, o3, o4] = audio.osc;
    o1.frequency.setTargetAtTime(f, t, .02);
    o2.frequency.setTargetAtTime(f * 1.008, t, .02);
    o3.frequency.setTargetAtTime(f * .5, t, .02);
    o4.frequency.setTargetAtTime(f * 2, t, .02);
    audio.lp.frequency.setTargetAtTime(280 + rpm * (f1 ? 2600 : 1500) * (.45 + .55 * carga), t, .04);
    audio.motorG.gain.setTargetAtTime(.16 + carga * .14 + rpm * .06, t, .05);
    const desliza = p.ar ? 0 : clamp((Math.abs(p.deriva || 0) - 1.6) / 6, 0, 1) + (p.brk > .5 && p.vf > 14 ? .45 : 0);
    audio.pneuG.gain.setTargetAtTime(Math.min(1, desliza) * .2, t, .05);
    audio.bp.frequency.setTargetAtTime(1300 + Math.min(1, desliza) * 500, t, .1);
    audio.ventoG.gain.setTargetAtTime(Math.min(1, Math.abs(p.vf) / 85) ** 2 * .22, t, .1);
    audio.mestre.gain.setTargetAtTime(estado === "fim" ? .5 : .85, t, .05);
  }
  function somBatida(forca) {
    if (!audio || audio.ctx.state !== "running") return;
    const c = audio.ctx, t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = audio.buf;
    const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 380;
    const g = c.createGain();
    g.gain.setValueAtTime(Math.min(1, forca / 10) * .9, t);
    g.gain.exponentialRampToValueAtTime(.001, t + .35);
    s.connect(f); f.connect(g); g.connect(audio.mestre);
    s.start(t, Math.random()); s.stop(t + .4);
  }
  function somBipe(freq, dur) {
    if (!audio || audio.ctx.state !== "running") return;
    const c = audio.ctx, t = c.currentTime;
    const o = c.createOscillator(); o.type = "square"; o.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(.18, t); g.gain.setValueAtTime(.18, t + dur - .03); g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g); g.connect(audio.mestre);
    o.start(t); o.stop(t + dur + .02);
  }

  /* ---------- Cena da corrida ---------- */
  function limparCena() {
    if (!cena) return;
    cena.traverse(o => {
      if (o.isMesh || o.isInstancedMesh) {
        if (!o.userData.compartilhado) o.geometry?.dispose();
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) if (m && !m.userData.compartilhado) { for (const k of ["map", "emissiveMap", "normalMap"]) m[k]?.dispose?.(); }
      }
    });
    for (const p of pilotos) CC.descartar(p.vis);
    cena = null; pista = null; pilotos = []; jogador = null;
  }

  async function montarCorrida() {
    estado = "carregando";
    mostrar("carregando");
    $("car-msg").textContent = "Montando a pista…";
    $("car-det").textContent = PISTAS[prefs.pista].nome;
    await quadro();
    const idPista = prefs.pista;
    const def = CC.porId[prefs.carro];
    // Adversários: com F1, todos de F1; com carro de rua, sorteio entre os carros de rua.
    const R = rng((Date.now() & 0xffff) ^ 0x5bd1);
    const adv = [];
    const rua = CC.CATALOGO.filter(c => !c.f1).map(c => c.id);
    for (let k = 0; k < prefs.adv; k++) adv.push(def.f1 ? "f1" : rua[Math.floor(R() * rua.length)]);
    const ids = [...new Set([prefs.carro, ...adv])];
    $("car-det").textContent = "Trazendo os carros da garagem…";
    await Promise.all(ids.map(id => CC.preparar(id)));
    limparCena();
    $("car-det").textContent = "Esculpindo morros, pontes e barreiras…";
    await quadro();
    cena = new T.Scene();
    pista = window.CorridaPistas.construir(idPista, { aniso: renderer.capabilities.getMaxAnisotropy(), qualidade: prefs.qualidade });
    cena.add(pista.grupo);
    const pal = PALETAS[PISTAS[idPista].clima];
    renderer.toneMappingExposure = pal.exp;
    cena.fog = new T.Fog(pal.neblina[0], pal.neblina[1], pal.neblina[2]);
    ceu = window.CorridaPistas.ceu(pal);
    cena.add(ceu);
    // Reflexos coerentes com o céu da pista.
    const cenaCeu = new T.Scene();
    cenaCeu.add(window.CorridaPistas.ceu(pal));
    cena.environment = pmrem.fromScene(cenaCeu, .02, .1, 6000).texture;
    const hemi = new T.HemisphereLight(pal.hemi[0], pal.hemi[1], pal.hemi[2]);
    cena.add(hemi);
    sol = new T.DirectionalLight(pal.solCor, pal.solI);
    sol.userData.dir = new T.Vector3(...pal.sol).normalize();
    sol.castShadow = true;
    const sm = prefs.qualidade === "alta" ? 2048 : 1024;
    sol.shadow.mapSize.set(sm, sm);
    Object.assign(sol.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 400 });
    sol.shadow.bias = -.0008;
    sol.shadow.normalBias = .06;
    cena.add(sol, sol.target);

    // Perfis de velocidade por desempenho (cacheados).
    pista.perfis = new Map();

    // Pilotos.
    const pinturaJogador = pinturaAtual(prefs.carro);
    const ordem = [...adv.map((id, k) => ({ id, nome: NOMES[k % NOMES.length], ia: true })), { id: prefs.carro, nome: "Você", ia: false }];
    const usadas = new Set();
    pilotos = [];
    for (let k = 0; k < ordem.length; k++) {
      const o = ordem[k];
      const molde = await CC.preparar(o.id);
      let pint;
      if (!o.ia) pint = pinturaJogador;
      else if (molde.def.f1) {
        const livres = CC.PINTURAS_F1.filter(l => !usadas.has(l[0]) && l !== (pinturaJogador.livery || null));
        const lv = livres[Math.floor(R() * livres.length)] || CC.PINTURAS_F1[k % CC.PINTURAS_F1.length];
        usadas.add(lv[0]);
        pint = { livery: lv };
      } else pint = { cor: CC.CORES[Math.floor(R() * CC.CORES.length)][1], acabamento: R() < .7 ? "metalico" : "brilho" };
      const vis = CC.montar(molde, pint);
      cena.add(vis.raiz);
      const p = criarPiloto(molde.def, vis, o.nome, !o.ia, k, R);
      pilotos.push(p);
    }
    jogador = pilotos[pilotos.length - 1];
    const noite = pal.luzes;
    for (const p of pilotos) { p.vis.farol(!!noite); p.vis.freio(false, noite); }
    if (noite) {
      farolJogador = new T.SpotLight(0xfff0d8, 60, 90, .55, .5, 1.2);
      farolJogador.castShadow = false;
      cena.add(farolJogador, farolJogador.target);
    } else farolJogador = null;
    iniciarCorrida();
  }
  const quadro = () => new Promise(r => requestAnimationFrame(() => r()));

  function perfilVelocidade(perf) {
    const chave = [perf.vmax, perf.grip, perf.freio].map(v => v.toFixed(2)).join("/");
    if (pista.perfis.has(chave)) return pista.perfis.get(chave);
    const N = pista.N, v = new Float32Array(N), a = perf.grip * G * .9;
    for (let i = 0; i < N; i++) v[i] = Math.min(perf.vmax, Math.sqrt(a / Math.max(1e-4, Math.abs(pista.curv[i]))));
    for (let pass = 0; pass < 2; pass++) for (let n = N - 1; n >= 0; n--) {
      const i = n, j = (n + 1) % N;
      v[i] = Math.min(v[i], Math.sqrt(v[j] * v[j] + 2 * perf.freio * .78 * pista.ds));
    }
    // Linha de corrida: puxa para dentro das curvas.
    const linha = new Float32Array(N), lim = pista.W / 2 - 1.9;
    for (let i = 0; i < N; i++) {
      let s = 0;
      for (let k = -14; k <= 14; k++) s += pista.curv[(i + k + N) % N];
      linha[i] = clamp(-s / 29 * 170, -lim, lim);
    }
    const r = { v, linha };
    pista.perfis.set(chave, r);
    return r;
  }

  function criarPiloto(def, vis, nome, ehJogador, k, R) {
    const base = CC.porId[prefs.carro];
    const dif = { facil: [.84, .9], normal: [.92, .975], dificil: [.975, 1.015] }[prefs.dif];
    const skill = ehJogador ? 1 : lerp(dif[0], dif[1], R());
    // Todos correm no envelope do carro do jogador, para a disputa ser justa com qualquer escolha.
    const env = ehJogador ? def : base;
    // Aderência arcade (×1,7 sobre o valor de ficha) e giro máximo do nariz em rad/s.
    const perf = { vmax: env.vmax / 3.6, acel: env.acel, grip: env.grip * 1.7, freio: env.freio * 1.15, esterco: env.esterco,
      wb: def.L * .6, giro: env.f1 ? 1.15 : .95 };
    if (!ehJogador) { perf.vmax *= lerp(.97, 1, skill); perf.acel *= lerp(.92, 1.02, skill); }
    const p = {
      def, vis, nome, jogador: ehJogador, slot: k, skill,
      x: 0, z: 0, y: 0, h: 0, vx: 0, vz: 0, vy: 0, vf: 0, ar: false,
      s: 0, sf: 0, lat: 0, chaoY: 0, cruzou: 0, maxCruz: 0, prog: 0,
      volta0: 0, melhor: Infinity, ultima: 0, terminou: false, tempo: 0, estimado: false,
      steer: 0, steerIn: 0, thr: 0, brk: 0, mao: false, pitch: 0, roll: 0, aLong: 0, aLat: 0,
      parado: 0, contramao: 0, reacao: ehJogador ? 0 : .1 + R() * .35,
      perf, ia: { lat: (R() - .5) * 3, desvio: 0, tDesvio: 0 }, camH: 0,
    };
    return p;
  }

  function posicionarGrid() {
    const N = pista.N;
    pilotos.forEach((p, k) => {
      const d = 10 + k * 8;
      const i = (N - Math.round(d / pista.ds)) % N;
      const l = (k % 2 ? 1 : -1) * pista.W * .24;
      p.x = pista.px[i] + pista.rx[i] * l;
      p.z = pista.pz[i] + pista.rz[i] * l;
      p.h = pista.head[i];
      p.vx = p.vz = p.vy = p.vf = 0;
      p.s = i; p.sf = i; p.cruzou = 0; p.maxCruz = 0; p.ar = false;
      p.terminou = false; p.melhor = Infinity; p.ultima = 0; p.tempo = 0; p.estimado = false;
      p.steer = p.steerIn = 0; p.parado = 0; p.contramao = 0;
      p.y = pista.py[i];
      localizar(p);
      p.cruzou = 0; p.maxCruz = 0; p.prog = p.sf;
      p.y = p.chaoY;
      p.camH = p.h;
      p.ia.lat = l;
      atualizarVisual(p, 0);
    });
  }

  function iniciarCorrida() {
    posicionarGrid();
    corrida = { t: 0, largada: 0, luzes: 0, apagar: 3.5 + 1.2 * Math.random(), go: false, fimT: 0, msgT: 0, novoRecorde: null };
    camModo = 0;
    camera.clearViewOffset();
    estado = "largada";
    mostrar("hud");
    $("semaforo").classList.remove("oculto");
    $("aviso").textContent = "";
    $("aviso").classList.remove("verde");
    if (temToque) $("toque").classList.remove("oculto");
    $("btn-pausa").classList.toggle("oculto", !temToque);
    desenharMapaBase();
    posicionarCamera(1, true);
    canvas.focus();
  }

  /* ---------- Física ---------- */
  function localizar(p, global) {
    const N = pista.N, px = pista.px, pz = pista.pz;
    let best = Infinity, bi = p.s;
    if (global) {
      const q = pista.perto(p.x, p.z, 60, p.y);
      if (q) bi = q.i;
      best = 0;
    }
    if (!global) {
      for (let k = -8; k <= 12; k++) {
        const i = (p.s + k + N) % N, dx = p.x - px[i], dz = p.z - pz[i], d = dx * dx + dz * dz;
        if (d < best) { best = d; bi = i; }
      }
      if (best > 45 * 45) { const q = pista.perto(p.x, p.z, 120, p.y); if (q) bi = q.i; }
    }
    const i = bi;
    const along = (p.x - px[i]) * pista.tx[i] + (p.z - pz[i]) * pista.tz[i];
    let i0 = i, f;
    if (along >= 0) f = along / pista.ds; else { i0 = (i - 1 + N) % N; f = 1 + along / pista.ds; }
    f = clamp(f, 0, 1);
    const i1 = (i0 + 1) % N;
    const antes = p.sf;
    p.s = i;
    p.sf = i0 + f;
    p.lat = (p.x - px[i]) * pista.rx[i] + (p.z - pz[i]) * pista.rz[i];
    p.chaoY = lerp(pista.py[i0], pista.py[i1], f);
    if (!global) {
      if (antes > N * .75 && p.sf < N * .25) p.cruzou++;
      else if (antes < N * .25 && p.sf > N * .75) p.cruzou--;
    }
    p.prog = p.cruzou * N + p.sf;
  }

  function superficie(p) {
    const fora = Math.abs(p.lat) > pista.W / 2 + .3;
    if (!fora) return { grip: 1, arrasto: 0, vmaxF: 1, fora: false };
    if (pista.brita[p.s]) return { grip: .55, arrasto: .9, vmaxF: .4, fora: true };
    const tipo = PISTAS[pista.id].faixa;
    if (tipo === "praia") return { grip: .7, arrasto: .45, vmaxF: .55, fora: true };
    if (tipo === "autodromo") return { grip: .72, arrasto: .35, vmaxF: .6, fora: true };
    return { grip: .9, arrasto: .1, vmaxF: .85, fora: true };
  }

  function passo(p, dt) {
    const P = p.perf;
    const sf = superficie(p);
    let fx = Math.sin(p.h), fz = Math.cos(p.h);
    let vf = p.vx * fx + p.vz * fz, vr = p.vx * -fz + p.vz * fx;
    // Teclado: entra rápido e volta mais rápido ainda (sem "volante mole").
    const taxa = p.jogador && !p.analogico ? (Math.sign(p.steerIn) !== Math.sign(p.steer) || p.steerIn === 0 ? 10 : 6) : 8;
    p.steer += clamp(p.steerIn - p.steer, -taxa * dt, taxa * dt);
    const travado = estado === "largada" || p.reacaoT > 0;
    const thr = travado ? 0 : p.thr, brk = travado ? 1 : p.brk;
    if (!p.ar) {
      const vmax = P.vmax * sf.vmaxF;
      let a = 0;
      if (thr > 0 && vf > -1) {
        const r = clamp(vf / vmax, 0, 1.3);
        a += P.acel * thr * Math.max(0, 1 - r * r * r);
        if (r > 1) a -= (r - 1) * 25;
      } else if (thr === 0) a -= Math.sign(vf) * (.5 + .00055 * vf * vf);
      if (brk > 0) {
        if (vf > .8) a -= P.freio * brk;
        else if (!travado && vf > -13) a -= 5 * brk;
        else if (travado) { vf *= .5; }
      }
      if (p.mao) a -= Math.sign(vf) * 3.5;
      // Rampa: subida segura, descida empurra.
      const dir = fx * pista.tx[p.s] + fz * pista.tz[p.s];
      a -= G * pista.slope[p.s] * dir * .75;
      a -= sf.arrasto * vf;
      vf += a * dt;
      if (thr === 0 && brk === 0 && Math.abs(vf) < .25) vf = 0;
      // Direção arcade: o nariz sempre responde. Até o limite de aderência o carro crava a curva;
      // além dele, gira mais do que a trajetória e escorrega (derrapa), perdendo velocidade.
      const av = Math.abs(vf);
      const dmax = P.esterco / (1 + av / 30);
      const delta = p.steer * dmax;
      let w = -vf * Math.tan(delta) / P.wb;
      const wGrip = P.grip * G * sf.grip / Math.max(av, 1);
      // Giro extra limitado: derrapagem controlada, não rodada (freio de mão solta mais).
      const wArcade = Math.min(P.giro, av * .09, wGrip * (p.mao ? 2.2 : 1.25));
      const wmax = Math.max(wGrip * (p.mao ? 1.8 : 1.12), wArcade);
      w = clamp(w, -wmax, wmax);
      const vxOld = fx * vf + -fz * vr, vzOld = fz * vf + fx * vr;
      p.h += w * dt;
      fx = Math.sin(p.h); fz = Math.cos(p.h);
      let nvf = vxOld * fx + vzOld * fz, nvr = vxOld * -fz + vzOld * fx;
      // Aderência lateral volta aos poucos depois do freio de mão.
      p.aderencia = lerp(p.aderencia ?? 1, p.mao ? .38 : 1, Math.min(1, dt * (p.mao ? 8 : 2.5)));
      const latMax = P.grip * G * sf.grip * p.aderencia * dt;
      nvr -= clamp(nvr, -latMax, latMax);
      // Escorregar de lado custa velocidade.
      nvf *= 1 - Math.min(.6, Math.abs(nvr) / Math.max(Math.abs(nvf), 5)) * 1.1 * dt;
      p.aLat = w * nvf;
      p.aLong = (nvf - p.vf) / dt;
      p.vf = nvf;
      p.vx = fx * nvf + -fz * nvr;
      p.vz = fz * nvf + fx * nvr;
      p.deriva = nvr;
    } else {
      p.h += p.steer * -.45 * dt;
      p.aLat = 0; p.aLong = 0;
      p.vf = p.vx * fx + p.vz * fz;
    }
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    localizar(p);
    // Barreiras.
    const lim = pista.limite - p.def.W / 2;
    if (Math.abs(p.lat) > lim) {
      const sgn = Math.sign(p.lat), i = p.s, rx = pista.rx[i], rz = pista.rz[i];
      const pen = Math.abs(p.lat) - lim;
      p.x -= rx * sgn * pen; p.z -= rz * sgn * pen;
      p.lat = sgn * lim;
      const vn = (p.vx * rx + p.vz * rz) * sgn;
      if (vn > 0) {
        if (vn > 2.5) p.batidas = (p.batidas || 0) + 1;
        if (p.jogador && vn > 3) somBatida(vn);
        p.vx -= rx * sgn * vn * 1.35; p.vz -= rz * sgn * vn * 1.35;
        p.vx *= .985; p.vz *= .985;
        const alvo = Math.cos(angDiff(p.h, pista.head[i])) > 0 ? pista.head[i] : pista.head[i] + Math.PI;
        p.h += angDiff(alvo, p.h) * Math.min(.3, vn * .03);
        if (p.jogador && vn > 3) { tremor = Math.min(1, tremor + vn * .04); }
      }
    }
    // Vertical: segue o chão ou voa em lombadas.
    const yg = p.chaoY;
    if (!p.ar) {
      // Só decola em lombada de verdade: aceleração vertical do chão (v²·y'') maior que a gravidade.
      const ao = Math.sin(p.h) * pista.tx[p.s] + Math.cos(p.h) * pista.tz[p.s];
      const vAo = p.vf * ao;
      if (vAo * vAo * pista.curvV[p.s] < -G * 1.05 && Math.abs(vAo) > 16) {
        p.ar = true;
        p.vy = vAo * pista.slope[p.s];
        p.y = Math.max(p.y, yg);
      } else { p.vy = (yg - p.y) / dt; p.y = yg; }
    } else {
      p.vy -= G * dt;
      p.y += p.vy * dt;
      if (p.y <= yg) {
        const imp = -p.vy;
        p.y = yg; p.vy = 0; p.ar = false;
        if (p.jogador && imp > 5) tremor = Math.min(1, tremor + imp * .05);
      }
    }
  }

  function colisoes() {
    const n = pilotos.length;
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
      const A = pilotos[a], B = pilotos[b];
      const dx0 = B.x - A.x, dz0 = B.z - A.z;
      if (dx0 * dx0 + dz0 * dz0 > 64 || Math.abs(A.y - B.y) > 3) continue;
      for (const sa of [-1, 1]) for (const sb of [-1, 1]) {
        const ax = A.x + Math.sin(A.h) * A.def.L * .26 * sa, az = A.z + Math.cos(A.h) * A.def.L * .26 * sa;
        const bx = B.x + Math.sin(B.h) * B.def.L * .26 * sb, bz = B.z + Math.cos(B.h) * B.def.L * .26 * sb;
        const ra = A.def.W * .5, rb = B.def.W * .5;
        const dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz);
        if (d >= ra + rb || d < 1e-4) continue;
        const nx = dx / d, nz = dz / d, pen = (ra + rb - d) / 2;
        A.x -= nx * pen; A.z -= nz * pen; B.x += nx * pen; B.z += nz * pen;
        const vrel = (B.vx - A.vx) * nx + (B.vz - A.vz) * nz;
        if (vrel < 0) {
          const j = -(1.3) * vrel / 2;
          A.vx -= nx * j; A.vz -= nz * j; B.vx += nx * j; B.vz += nz * j;
          if ((A.jogador || B.jogador) && -vrel > 2) { tremor = Math.min(1, tremor - vrel * .05); somBatida(-vrel * .8); }
        }
      }
    }
  }

  /* ---------- IA ---------- */
  function pilotar(p, dt) {
    const N = pista.N, P = p.perf;
    const perfil = perfilVelocidade(P);
    const vf = p.vf;
    // Desvio de carros à frente.
    p.ia.tDesvio -= dt;
    let vLim = Infinity;
    for (const o of pilotos) {
      if (o === p) continue;
      let gap = (o.prog - p.prog) * pista.ds;
      if (gap < 0 || gap > 22) continue;
      const dl = o.lat - p.lat;
      if (Math.abs(dl) < 2.4) {
        if (p.ia.tDesvio <= 0) { p.ia.desvio = (o.lat > 0 ? -1 : 1) * 3.2; p.ia.tDesvio = 1.6; }
        if (gap < 9 && Math.abs(dl) < 1.9) vLim = Math.min(vLim, o.vf - .5);
      }
    }
    if (p.ia.tDesvio <= 0) p.ia.desvio *= Math.exp(-dt * .8);
    const look = 7 + Math.abs(vf) * .5;
    const i = (p.s + Math.round(look / pista.ds)) % N;
    const lim = pista.W / 2 - 1.3;
    const alvoLat = clamp(perfil.linha[i] + p.ia.desvio + p.ia.lat * .25, -lim, lim);
    const tx = pista.px[i] + pista.rx[i] * alvoLat, tz = pista.pz[i] + pista.rz[i] * alvoLat;
    const dx = tx - p.x, dz = tz - p.z, Ld = Math.hypot(dx, dz) || 1;
    const alfa = angDiff(Math.atan2(dx, dz), p.h);
    const delta = Math.atan(2 * P.wb * Math.sin(alfa) / Ld);
    const dmax = P.esterco / (1 + Math.abs(vf) / 14);
    p.steerIn = clamp(-delta / dmax, -1, 1);
    // Velocidade-alvo do perfil, com elástico em relação ao jogador.
    let skill = p.skill;
    if (!p.jogador && jogador) {
      const gap = (p.prog - jogador.prog) * pista.ds;
      if (gap > 160) skill *= .965; else if (gap < -160) skill *= 1.04;
    }
    let vt = Math.min(perfil.v[p.s], perfil.v[(p.s + 3) % N]) * skill;
    vt = Math.min(vt, vLim);
    if (vf < vt - .6) { p.thr = 1; p.brk = 0; }
    else if (vf > vt + 1.2) { p.thr = 0; p.brk = clamp((vf - vt) / 5, .25, 1); }
    else { p.thr = .45; p.brk = 0; }
    p.mao = false;
  }

  function reposicionar(p) {
    const i = p.s;
    p.x = pista.px[i]; p.z = pista.pz[i]; p.h = pista.head[i];
    p.vx = p.vz = p.vy = p.vf = 0; p.ar = false;
    localizar(p);
    p.y = p.chaoY;
    p.parado = 0;
  }

  /* ---------- Atualização ---------- */
  function atualizar(dt) {
    corrida.t += dt;
    if (estado === "largada") {
      corrida.largada += dt;
      const acesas = Math.min(5, Math.floor(corrida.largada / .7));
      if (acesas !== corrida.luzes) { corrida.luzes = acesas; luzesSemaforo(acesas); }
      if (corrida.largada >= corrida.apagar) {
        estado = "corrida";
        corrida.t0 = corrida.t;
        luzesSemaforo(0);
        $("semaforo").classList.add("oculto");
        aviso("JÁ!", 1.2, true);
        somBipe(880, .5);
        for (const p of pilotos) { p.volta0 = corrida.t; p.reacaoT = p.reacao; }
      }
    }
    const ctl = lerControles();
    for (const p of pilotos) {
      if (p.reacaoT > 0) p.reacaoT -= dt;
      if (p.jogador && !params.has("auto") && !p.terminou) {
        p.thr = ctl.acel; p.brk = ctl.freio; p.steerIn = ctl.dir; p.mao = ctl.mao; p.analogico = ctl.analogico;
        // Ré automática: segurar freio parado engata a ré.
      } else pilotar(p, dt);
    }
    for (let k = 0; k < 2; k++) {
      for (const p of pilotos) passo(p, dt / 2);
      colisoes();
    }
    if (estado === "corrida" || estado === "fim") {
      for (const p of pilotos) {
        // Voltas, recordes e bandeirada.
        if (p.cruzou > p.maxCruz) {
          p.maxCruz = p.cruzou;
          if (p.cruzou >= 2) {
            const tv = corrida.t - p.volta0;
            p.ultima = tv;
            if (tv < p.melhor) {
              p.melhor = tv;
              if (p.jogador && p.cruzou <= prefs.voltas + 1) aviso("Volta " + fmt(tv), 2);
            }
          }
          p.volta0 = corrida.t;
          if (p.cruzou === prefs.voltas && p.jogador && prefs.voltas > 1) aviso("ÚLTIMA VOLTA", 2);
          if (p.cruzou > prefs.voltas && !p.terminou) {
            p.terminou = true;
            p.tempo = corrida.t - corrida.t0;
            if (p.jogador) terminar();
          }
        }
        // Destrava pilotos parados.
        if (estado === "corrida" && !p.terminou) {
          if (Math.abs(p.vf) < 1.5 && !p.jogador) p.parado += dt; else p.parado = 0;
          if (p.parado > 2.5) reposicionar(p);
        }
        if (p.jogador) {
          const dir = Math.sin(p.h) * pista.tx[p.s] + Math.cos(p.h) * pista.tz[p.s];
          p.contramao = dir < -.35 && Math.abs(p.vf) > 3 ? p.contramao + dt : 0;
        }
      }
      if (estado === "fim") {
        corrida.fimT += dt;
        if (pilotos.every(p => p.terminou) || corrida.fimT > 25) fecharResultado();
      }
    }
    for (const p of pilotos) atualizarVisual(p, dt);
    pista.animar(dt);
    if (pista.agua) pista.agua.material.normalMap.offset.set(corrida.t * .004, corrida.t * .0025);
  }

  function atualizarVisual(p, dt) {
    const v = p.vis;
    v.raiz.position.set(p.x, p.y, p.z);
    const dir = Math.sin(p.h) * pista.tx[p.s] + Math.cos(p.h) * pista.tz[p.s];
    const alvoPitch = p.ar ? p.pitch * .98 : -Math.atan(pista.slope[p.s] * dir);
    p.pitch = dt ? lerp(p.pitch, alvoPitch, 1 - Math.exp(-dt * 10)) : alvoPitch;
    v.raiz.rotation.set(p.pitch, p.h, 0, "YXZ");
    const rollAlvo = clamp(p.aLat * .0055, -.06, .06), pitchAlvo = clamp(p.aLong * .0035, -.04, .04);
    p.roll = lerp(p.roll, rollAlvo, dt ? 1 - Math.exp(-dt * 6) : 1);
    v.corpo.rotation.set(pitchAlvo * (dt ? 1 : 0), 0, p.roll);
    const dmax = p.perf.esterco / (1 + Math.abs(p.vf) / 14);
    v.girar(p.vf, dt, -p.steer * dmax * 1.6);
    const noite = pista.pal.luzes;
    const freando = p.brk > .1 && p.vf > 1;
    if (freando !== p.luzFreio) { p.luzFreio = freando; v.freio(freando, noite); }
    if (p.def.f1 && v.niveis.length > 1) {
      const d = camera.position.distanceTo(v.raiz.position);
      v.setNivel(p.jogador && camModo === 2 ? 0 : d < 28 ? 0 : d < 90 ? 1 : 2);
    }
  }

  /* ---------- Câmera ---------- */
  const tmp = new T.Vector3(), olhar = new T.Vector3();
  function posicionarCamera(dt, imediato) {
    const p = jogador;
    if (!p) return;
    const sp = Math.hypot(p.vx, p.vz);
    const dirMov = sp > 4 && p.vf > 0 ? Math.atan2(p.vx, p.vz) : p.h;
    p.camH += angDiff(dirMov, p.camH) * (imediato ? 1 : 1 - Math.exp(-dt * 4.5));
    const fx = Math.sin(p.camH), fz = Math.cos(p.camH);
    const [d0, h0] = p.def.cam || [p.def.L * 1.2 + 1.6, 1.95];
    if (camModo === 2) {
      const hf = Math.sin(p.h), hz = Math.cos(p.h);
      // F1: câmera no bico, rodas dianteiras à vista. Carros de rua: no capô.
      const alt = p.def.f1 ? .78 : p.def.H * .8;
      const fr = p.def.f1 ? 1.05 : p.def.L * .2;
      tmp.set(p.x + hf * fr, p.y + alt, p.z + hz * fr);
      camera.position.copy(tmp);
      olhar.set(p.x + hf * 30, p.y + alt - .4 + pista.slope[p.s] * 30, p.z + hz * 30);
    } else {
      const k = camModo === 1 ? 1.75 : 1;
      const dist = d0 * k + Math.min(sp, 80) * .012, alt = h0 * (camModo === 1 ? 1.8 : 1);
      tmp.set(p.x - fx * dist, p.y + alt, p.z - fz * dist);
      const chao = pista.altura(tmp.x, tmp.z);
      tmp.y = Math.max(tmp.y, Math.max(chao, p.y) + .6);
      if (imediato) camera.position.copy(tmp); else camera.position.lerp(tmp, 1 - Math.exp(-dt * 12));
      olhar.set(p.x + fx * 4, p.y + .95, p.z + fz * 4);
    }
    if (tremor > 0) {
      camera.position.x += (Math.random() - .5) * tremor * .25;
      camera.position.y += (Math.random() - .5) * tremor * .2;
      tremor = Math.max(0, tremor - dt * 2.5);
    }
    camera.lookAt(olhar);
    const fov = 60 + clamp(sp * 3.6 / 330, 0, 1) * 15 + (camModo === 2 ? 6 : 0);
    if (Math.abs(camera.fov - fov) > .05) { camera.fov = lerp(camera.fov, fov, imediato ? 1 : 1 - Math.exp(-dt * 3)); camera.updateProjectionMatrix(); }
    // Sol acompanha o jogador (sombras nítidas por perto).
    if (sol) {
      sol.target.position.set(p.x, p.y, p.z);
      sol.position.copy(sol.target.position).addScaledVector(sol.userData.dir, 200);
    }
    if (ceu) ceu.position.copy(camera.position);
    if (farolJogador) {
      const hf = Math.sin(p.h), hz = Math.cos(p.h);
      farolJogador.position.set(p.x + hf * p.def.L * .45, p.y + .75, p.z + hz * p.def.L * .45);
      farolJogador.target.position.set(p.x + hf * 30, p.y - .5, p.z + hz * 30);
    }
  }

  /* ---------- HUD ---------- */
  const fmt = t => {
    if (!isFinite(t)) return "—";
    const m = Math.floor(t / 60), s = t - m * 60;
    return m + ":" + (s < 10 ? "0" : "") + s.toFixed(3);
  };
  let avisoT = 0;
  function aviso(txt, dur, verde) {
    $("aviso").textContent = txt;
    $("aviso").classList.toggle("verde", !!verde);
    avisoT = dur;
  }
  function luzesSemaforo(n) {
    if (n > 0) somBipe(440, .16);
    [...$("semaforo").children].forEach((el, k) => el.classList.toggle("on", k < n));
    pista.semaforo.forEach((m, k) => { m.material.emissiveIntensity = k < n ? 3 : 0; });
  }
  function classificacao() {
    return [...pilotos].sort((a, b) => {
      if (a.terminou && b.terminou) return a.tempo - b.tempo;
      if (a.terminou !== b.terminou) return a.terminou ? -1 : 1;
      return b.prog - a.prog;
    });
  }
  let hudAcc = 0;
  function atualizarHUD(dt) {
    const p = jogador;
    const kmh = Math.round(Math.abs(p.vf) * 3.6);
    const r = clamp(Math.abs(p.vf) / p.perf.vmax, 0, 1);
    const marchas = p.def.f1 ? 8 : 7;
    let marcha, rpm;
    if (p.vf < -.5) { marcha = "R"; rpm = .3; }
    else if (kmh < 2) { marcha = "N"; rpm = p.thr > 0 ? .5 : .12; }
    else { const g = Math.min(marchas - 1, Math.floor(Math.pow(r, .8) * marchas)); marcha = String(g + 1); rpm = clamp(Math.pow(r, .8) * marchas - g, 0, 1) * .75 + .25; }
    if (estado === "largada") rpm = p.thr > 0 || tem("ArrowUp", "KeyW") ? .75 + Math.random() * .1 : .15;
    $("kmh").firstChild.nodeValue = kmh;
    $("marcha").textContent = marcha;
    $("giros").firstChild.style.width = (rpm * 100).toFixed(1) + "%";
    somEstado.rpm = rpm;
    somEstado.carga = estado === "largada" ? (tem("ArrowUp", "KeyW") || toque.acel ? 1 : 0) : p.thr;
    if (avisoT > 0) { avisoT -= dt; if (avisoT <= 0) $("aviso").textContent = ""; }
    if (p.contramao > 1 && estado === "corrida") { $("aviso").textContent = "CONTRAMÃO! Aperte R"; avisoT = .2; }
    hudAcc += dt;
    if (hudAcc > .1) {
      hudAcc = 0;
      const cl = classificacao();
      const pos = cl.indexOf(p) + 1;
      $("pos").innerHTML = pos + "º<small>/" + pilotos.length + "</small>";
      const v = clamp(p.cruzou, 1, prefs.voltas);
      $("volta").textContent = "VOLTA " + v + "/" + prefs.voltas;
      $("t-volta").textContent = estado === "largada" ? "0:00.000" : fmt(corrida.t - p.volta0);
      $("t-melhor").textContent = fmt(p.melhor);
      const lider = cl[0];
      $("classif").innerHTML = cl.slice(0, 8).map((q, k) => {
        const gap = k === 0 ? "" : q.terminou && lider.terminou ? "+" + (q.tempo - lider.tempo).toFixed(1) : "+" + Math.max(0, (lider.prog - q.prog) * pista.ds / Math.max(20, Math.abs(lider.vf))).toFixed(1);
        return `<div class="${q === p ? "eu" : ""}"><span>${k + 1}</span><span>${q.nome}</span><span class="gap">${gap}</span></div>`;
      }).join("");
    }
    desenharMapa();
  }
  let mapaBase = null;
  function desenharMapaBase() {
    const c = document.createElement("canvas");
    c.width = c.height = 380;
    const g = c.getContext("2d"), pts = pista.minimapa.pts;
    const M = 50, S = 380 - 2 * M;
    g.lineJoin = "round"; g.lineCap = "round";
    for (const [w, cor] of [[16, "rgba(11,7,16,.85)"], [9, "#fff3dc"]]) {
      g.strokeStyle = cor; g.lineWidth = w; g.beginPath();
      pts.forEach(([x, z], k) => k ? g.lineTo(M + x * S, M + z * S) : g.moveTo(M + x * S, M + z * S));
      g.closePath(); g.stroke();
    }
    const [sx, sz] = pista.minimapa.para(pista.px[0], pista.pz[0]);
    g.fillStyle = "#ff4f7b"; g.fillRect(M + sx * S - 7, M + sz * S - 7, 14, 14);
    mapaBase = c;
  }
  function desenharMapa() {
    const c = $("mapa"), g = c.getContext("2d"), M = 50, S = 380 - 2 * M;
    g.clearRect(0, 0, 380, 380);
    g.drawImage(mapaBase, 0, 0);
    for (const p of pilotos) {
      if (p === jogador) continue;
      const [x, z] = pista.minimapa.para(p.x, p.z);
      g.fillStyle = "#1fb7b3"; g.strokeStyle = "#0b0710"; g.lineWidth = 3;
      g.beginPath(); g.arc(M + x * S, M + z * S, 9, 0, 7); g.fill(); g.stroke();
    }
    const [x, z] = pista.minimapa.para(jogador.x, jogador.z);
    g.save(); g.translate(M + x * S, M + z * S); g.rotate(-jogador.h + Math.PI);
    g.fillStyle = "#ffd166"; g.strokeStyle = "#0b0710"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, -15); g.lineTo(11, 11); g.lineTo(-11, 11); g.closePath(); g.fill(); g.stroke();
    g.restore();
  }

  /* ---------- Fim de corrida ---------- */
  function terminar() {
    estado = "fim";
    corrida.fimT = 0;
    const pos = classificacao().indexOf(jogador) + 1;
    aviso(pos === 1 ? "VITÓRIA!" : pos + "º LUGAR", 4, pos === 1);
    // Recorde de volta e de corrida.
    const rec = prefs.recordes[prefs.pista] || (prefs.recordes[prefs.pista] = {});
    const msgs = [];
    if (isFinite(jogador.melhor) && (!rec.volta || jogador.melhor < rec.volta.t)) {
      rec.volta = { t: jogador.melhor, carro: CC.porId[prefs.carro].nome };
      msgs.push("Nova volta recorde: " + fmt(jogador.melhor));
    }
    const kv = "corrida" + prefs.voltas;
    if (prefs.adv > 0 && (!rec[kv] || jogador.tempo < rec[kv].t)) {
      rec[kv] = { t: jogador.tempo, carro: CC.porId[prefs.carro].nome, pos };
      msgs.push("Melhor corrida de " + prefs.voltas + (prefs.voltas > 1 ? " voltas" : " volta") + ": " + fmt(jogador.tempo));
    }
    corrida.novoRecorde = msgs.join(" · ");
    gravar();
  }
  function fecharResultado() {
    if (estado !== "fim") return;
    estado = "resultado";
    // Quem não terminou recebe tempo estimado pelo que falta.
    for (const p of pilotos) if (!p.terminou) {
      const falta = ((prefs.voltas + 1) * pista.N - p.prog) * pista.ds;
      p.tempo = corrida.t - corrida.t0 + falta / Math.max(15, p.perf.vmax * .6);
      p.terminou = true; p.estimado = true;
    }
    const cl = classificacao();
    const pos = cl.indexOf(jogador) + 1;
    $("res-titulo").textContent = pos === 1 ? "Vitória na Ilha!" : pos === 2 ? "Segundo lugar!" : pos === 3 ? "Pódio!" : pos + "º lugar";
    if (prefs.adv === 0) $("res-titulo").textContent = "Contra o relógio";
    $("res-rec").textContent = corrida.novoRecorde || "";
    $("aviso").textContent = ""; avisoT = 0;
    $("res-corpo").innerHTML = cl.map((p, k) => `<tr class="${p.jogador ? "eu" : ""}"><td>${k + 1}</td><td>${p.nome}</td><td>${p.def.nome}</td>
      <td>${fmt(p.tempo)}${p.estimado ? "*" : ""}</td><td>${fmt(p.melhor)}</td></tr>`).join("");
    $("res-nota").classList.toggle("oculto", !cl.some(p => p.estimado));
    mostrar("resultado", true);
  }

  /* ---------- Pausa ---------- */
  function pausar(on) {
    if (on && (estado === "corrida" || estado === "largada" || estado === "fim")) {
      corrida.antes = estado; estado = "pausa";
      $("pausa").classList.remove("oculto");

    } else if (!on && estado === "pausa") {
      estado = corrida.antes;
      $("pausa").classList.add("oculto");
      canvas.focus();
    }
  }

  /* ---------- Telas e menus ---------- */
  const TELAS = ["inicio", "pistas", "garagem", "carregando", "hud", "pausa", "resultado", "ajuda"];
  function mostrar(id, manterHud) {
    for (const t of TELAS) $(t).classList.toggle("oculto", !(t === id || (manterHud && t === "hud")));
    if (id !== "hud" && !manterHud) $("toque").classList.add("oculto");
  }
  function marcarSeg(id, v) {
    for (const b of $(id).children) b.classList.toggle("on", b.dataset.v === v);
  }
  function seg(id, chave, conv = x => x, apos) {
    marcarSeg(id, String(prefs[chave]));
    $(id).addEventListener("click", e => {
      const b = e.target.closest("button");
      if (!b) return;
      prefs[chave] = conv(b.dataset.v);
      marcarSeg(id, b.dataset.v);
      gravar();
      apos?.();
    });
  }
  seg("op-qualidade", "qualidade", x => x, aplicarQualidade);
  seg("op-som", "som", Number, () => alternarSom(prefs.som));
  seg("op-voltas", "voltas", Number);
  seg("op-adv", "adv", Number);
  seg("op-dif", "dif");

  const TECLAS = [["↑ / W", "Acelerar"], ["↓ / S", "Frear · segure parado para ré"], ["← → / A D", "Esterçar"], ["Espaço", "Freio de mão (derrapagem)"],
    ["C", "Trocar câmera (perseguição, alta, para-choque)"], ["R", "Voltar para o centro da pista"], ["M", "Liga/desliga o som"], ["Esc / P", "Pausa"],
    ["Controle", "RT acelera · LT freia · analógico esterça · Y câmera"]];
  for (const id of ["lista-teclas", "lista-teclas-2"]) $(id).innerHTML = TECLAS.map(([k, d]) => `<kbd>${k}</kbd><span>${d}</span>`).join("");

  $("b-correr").onclick = () => abrirPistas();
  $("b-controles").onclick = () => mostrar("ajuda");
  $("b-ajuda-ok").onclick = () => mostrar("inicio");
  $("b-pistas-voltar").onclick = () => { estado = "inicio"; mostrar("inicio"); };
  $("b-ir-garagem").onclick = () => abrirGaragem();
  $("b-garagem-voltar").onclick = () => abrirPistas();
  $("b-largar").onclick = () => montarCorrida().catch(falhou);
  $("b-continuar").onclick = () => pausar(false);
  $("b-reiniciar").onclick = () => { $("pausa").classList.add("oculto"); iniciarCorrida(); };
  $("b-trocar-carro").onclick = () => { $("pausa").classList.add("oculto"); abrirGaragem(); };
  $("b-sair").onclick = () => { $("pausa").classList.add("oculto"); estado = "inicio"; mostrar("inicio"); };
  $("b-revanche").onclick = () => iniciarCorrida();
  $("b-res-carro").onclick = () => abrirGaragem();
  $("b-res-pista").onclick = () => abrirPistas();
  $("btn-pausa").onclick = () => pausar(true);
  function falhou(e) {
    console.error(e);
    $("car-msg").textContent = "Não deu para montar a corrida";
    $("car-det").textContent = String(e?.message || e) + " · recarregue a página.";
  }

  // Cartões de pista com o traçado desenhado.
  function abrirPistas() {
    estado = "pistas";
    mostrar("pistas");
    const box = $("cartoes");
    if (!box.childElementCount) {
      for (const [id, def] of Object.entries(PISTAS)) {
        const b = document.createElement("button");
        b.className = "cartao";
        b.dataset.id = id;
        const cv = document.createElement("canvas");
        cv.width = 400; cv.height = 296;
        b.append(cv);
        b.insertAdjacentHTML("beforeend", `<h3>${def.nome}</h3><p>${def.sub}</p><div class="rec"></div>`);
        b.onclick = () => { prefs.pista = id; gravar(); marcarPista(); };
        box.append(b);
        desenharTracado(cv, id);
      }
    }
    marcarPista();
  }
  function marcarPista() {
    for (const b of $("cartoes").children) {
      b.classList.toggle("sel", b.dataset.id === prefs.pista);
      const r = prefs.recordes[b.dataset.id];
      b.querySelector(".rec").textContent = r?.volta ? "Recorde: " + fmt(r.volta.t) + " · " + r.volta.carro : "Sem recorde ainda";
    }
  }
  const tracados = {};
  function desenharTracado(cv, id) {
    const trk = tracados[id] || (tracados[id] = window.CorridaPistas.construirTracado(PISTAS[id]));
    const g = cv.getContext("2d"), W = cv.width, H = cv.height, b = trk.bbox;
    const s = Math.min((W - 50) / (b.x1 - b.x0), (H - 50) / (b.z1 - b.z0));
    const ox = (W - (b.x1 - b.x0) * s) / 2, oz = (H - (b.z1 - b.z0) * s) / 2;
    let ymin = Infinity, ymax = -Infinity;
    for (let i = 0; i < trk.N; i++) { ymin = Math.min(ymin, trk.py[i]); ymax = Math.max(ymax, trk.py[i]); }
    const pal = PALETAS[PISTAS[id].clima];
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#" + new T.Color(pal.topo).getHexString());
    grad.addColorStop(1, "#" + new T.Color(pal.horiz).getHexString());
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    g.lineCap = "round"; g.lineJoin = "round";
    const P = i => [ox + (trk.px[i] - b.x0) * s, oz + (trk.pz[i] - b.z0) * s];
    g.strokeStyle = "rgba(11,7,16,.85)"; g.lineWidth = 13; g.beginPath();
    for (let i = 0; i <= trk.N; i++) { const [x, y] = P(i % trk.N); i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
    // Cor pela altitude.
    for (let i = 0; i < trk.N; i++) {
      const t = (trk.py[i] - ymin) / Math.max(1, ymax - ymin);
      g.strokeStyle = `hsl(${45 - t * 45 + (ymax - ymin < 8 ? 0 : 0)}, 100%, ${92 - t * 30}%)`;
      g.lineWidth = 7; g.beginPath();
      const [x0, y0] = P(i), [x1, y1] = P((i + 1) % trk.N);
      g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    }
    const [sx, sy] = P(0);
    g.fillStyle = "#ff4f7b"; g.fillRect(sx - 6, sy - 6, 12, 12);
    g.fillStyle = "#fff3dc"; g.font = "bold 22px 'Barlow Condensed', sans-serif";
    g.fillText((trk.total / 1000).toFixed(2).replace(".", ",") + " km · desnível " + Math.round(ymax - ymin) + " m", 14, H - 12);
  }

  /* ---------- Garagem 3D ---------- */
  const vitrine = { cena: null, carro: null, giro: .6, arrasto: null, id: null, req: 0 };
  function montarVitrine() {
    const c = new T.Scene();
    c.background = new T.Color(0x1a1028);
    c.environment = envSala;
    c.fog = new T.Fog(0x1a1028, 18, 40);
    const chao = new T.Mesh(new T.CircleGeometry(5.2, 64), new T.MeshStandardMaterial({ color: 0x241834, roughness: .55, metalness: .15, envMapIntensity: .5 }));
    chao.rotation.x = -Math.PI / 2;
    chao.receiveShadow = true;
    c.add(chao);
    const anel = new T.Mesh(new T.RingGeometry(5.2, 5.45, 64), new T.MeshBasicMaterial({ color: 0xffd166 }));
    anel.rotation.x = -Math.PI / 2; anel.position.y = .005;
    c.add(anel);
    const piso = new T.Mesh(new T.CircleGeometry(40, 48), new T.MeshStandardMaterial({ color: 0x140d22, roughness: .9 }));
    piso.rotation.x = -Math.PI / 2; piso.position.y = -.01;
    c.add(piso);
    const key = new T.DirectionalLight(0xfff1e0, 2.2);
    key.position.set(4, 8, 5); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 });
    c.add(key);
    const rim = new T.DirectionalLight(0xff8a3d, 1.4); rim.position.set(-6, 3, -6); c.add(rim);
    const rim2 = new T.DirectionalLight(0x1fb7b3, .9); rim2.position.set(6, 2, -5); c.add(rim2);
    c.add(new T.HemisphereLight(0xd9c8ff, 0x1a1028, .5));
    const giro = new T.Group();
    c.add(giro);
    vitrine.cena = c; vitrine.mesa = giro;
  }
  function abrirGaragem() {
    estado = "garagem";
    mostrar("garagem");
    if (!vitrine.cena) montarVitrine();
    renderer.toneMappingExposure = 1;
    const box = $("itens-carros");
    if (!box.childElementCount) {
      for (const c of CC.CATALOGO) {
        const b = document.createElement("button");
        b.className = "item-carro"; b.dataset.id = c.id;
        b.innerHTML = `<img alt="" src="assets/corrida/fotos/${c.foto || c.chave}.webp"><span><b>${c.nome}</b><small>${c.sub}</small></span>`;
        b.onclick = () => escolherCarro(c.id);
        box.append(b);
      }
    }
    escolherCarro(prefs.carro);
  }
  function pinturaAtual(id) {
    const def = CC.porId[id];
    const p = prefs.pinturas[id];
    if (p) return Object.assign({}, p, def.f1 && p.livery ? { livery: CC.PINTURAS_F1.find(l => l[0] === p.livery) || CC.PINTURAS_F1[0] } : {});
    return def.f1 ? { livery: CC.PINTURAS_F1[0], acabamento: "brilho" } : { cor: null, acabamento: "metalico" };
  }
  function salvarPintura(id, p) {
    const q = Object.assign({}, p);
    if (q.livery) q.livery = q.livery[0];
    prefs.pinturas[id] = q;
    gravar();
  }
  async function escolherCarro(id) {
    prefs.carro = id; gravar();
    for (const b of $("itens-carros").children) b.classList.toggle("sel", b.dataset.id === id);
    const def = CC.porId[id];
    $("pc-nome").textContent = def.nome;
    $("pc-sub").textContent = def.sub;
    const barras = [["Velocidade", def.vmax, 220, 345, Math.round(def.vmax) + ""], ["Arrancada", def.acel, 6, 13, ""], ["Aderência", def.grip, 1, 2.35, ""], ["Freio", def.freio, 10, 26, ""]];
    $("pc-barras").innerHTML = barras.map(([n, v, a, b, t]) => `<div class="barra"><span>${n}</span><i><b style="width:${(18 + 82 * clamp((v - a) / (b - a), 0, 1)).toFixed(0)}%"></b></i><span>${t ? t + "<small> km/h</small>" : ""}</span></div>`).join("");
    montarPainelPintura(def);
    const req = ++vitrine.req;
    $("preview-status").classList.remove("oculto");
    $("preview-status").textContent = "Trazendo o carro…";
    try {
      const molde = await CC.preparar(id);
      if (req !== vitrine.req) return;
      if (vitrine.carro) CC.descartar(vitrine.carro);
      vitrine.carro = CC.montar(molde, pinturaAtual(id));
      vitrine.carro.farol(false);
      vitrine.mesa.add(vitrine.carro.raiz);
      vitrine.id = id;
      $("preview-status").classList.add("oculto");
    } catch (e) {
      console.error(e);
      if (req === vitrine.req) $("preview-status").textContent = "Não foi possível carregar o modelo: " + e.message;
    }
  }
  function montarPainelPintura(def) {
    const p = pinturaAtual(def.id);
    const box = $("pc-pintura");
    const aplicar = np => { salvarPintura(def.id, np); if (vitrine.carro && vitrine.id === def.id) vitrine.carro.pintar(np); montarPainelPintura(def); };
    const hex = n => "#" + n.toString(16).padStart(6, "0");
    if (def.f1) {
      const lv = p.livery || CC.PINTURAS_F1[0];
      const cores = { primaria: p.primaria ?? lv[1], secundaria: p.secundaria ?? lv[2], detalhe: p.detalhe ?? lv[3] };
      box.innerHTML = `<div class="rot">Pintura do Fórmula 1</div><div class="librés">${CC.PINTURAS_F1.map((l, k) =>
        `<button class="libre ${l[0] === lv[0] && p.primaria == null ? "sel" : ""}" data-k="${k}" title="${l[0]}"><span style="background:${hex(l[1])}"></span><span style="background:${hex(l[2])}"></span><span style="background:${hex(l[3])}"></span></button>`).join("")}</div>
        <div class="rot">Cores livres</div>
        <div class="cores-livres"><label><input type="color" data-c="primaria" value="${hex(cores.primaria)}">Principal</label>
        <label><input type="color" data-c="secundaria" value="${hex(cores.secundaria)}">Secundária</label>
        <label><input type="color" data-c="detalhe" value="${hex(cores.detalhe)}">Detalhes e capacete</label></div>
        <div class="rot" id="nome-libre">${p.primaria == null ? lv[0] : "Pintura personalizada"}</div>`;
      box.querySelectorAll(".libre").forEach(b => b.onclick = () => aplicar({ livery: CC.PINTURAS_F1[+b.dataset.k], acabamento: p.acabamento || "brilho" }));
      box.querySelectorAll("input[type=color]").forEach(inp => inp.oninput = () => {
        cores[inp.dataset.c] = parseInt(inp.value.slice(1), 16);
        const np = Object.assign({}, p, cores);
        salvarPintura(def.id, np);
        if (vitrine.carro && vitrine.id === def.id) vitrine.carro.pintar(np);
        $("nome-libre").textContent = "Pintura personalizada";
        box.querySelectorAll(".libre").forEach(b => b.classList.remove("sel"));
        Object.assign(p, np);
      });
    } else {
      box.innerHTML = `<div class="rot">Cor da pintura</div><div class="amostras">${CC.CORES.map(([n, c]) =>
        `<button class="amostra ${p.cor === c ? "sel" : ""}" style="background:${hex(c)}" title="${n}" data-c="${c}"></button>`).join("")}</div>
        <div class="cores-livres"><label><input type="color" id="cor-livre" value="${hex(p.cor ?? def.cor ?? 0xbbbbbb)}">Qualquer cor</label>
        <button class="btn peq sec" id="cor-fabrica">Cor de fábrica</button></div>
        ${def.tinta ? `<div class="rot" style="text-transform:none;letter-spacing:0">Este modelo tem a pintura na textura original: a cor é aplicada por cima dela.</div>` : ""}`;
      box.querySelectorAll(".amostra").forEach(b => b.onclick = () => aplicar({ cor: +b.dataset.c, acabamento: p.acabamento || "metalico" }));
      $("cor-livre").oninput = e => {
        const np = { cor: parseInt(e.target.value.slice(1), 16), acabamento: p.acabamento || "metalico" };
        salvarPintura(def.id, np);
        if (vitrine.carro && vitrine.id === def.id) vitrine.carro.pintar(np);
        box.querySelectorAll(".amostra").forEach(b => b.classList.remove("sel"));
      };
      $("cor-fabrica").onclick = () => aplicar({ cor: null, acabamento: "metalico" });
    }
    const ac = $("pc-acab");
    ac.innerHTML = Object.entries(CC.ACABAMENTOS).map(([k, a]) => `<button data-v="${k}" class="${(p.acabamento || (def.f1 ? "brilho" : "metalico")) === k ? "on" : ""}">${a.nome}</button>`).join("");
    ac.onclick = e => {
      const b = e.target.closest("button");
      if (!b) return;
      const atual = pinturaAtual(def.id);
      if (!def.f1 && atual.cor == null) atual.cor = def.cor ?? 0xbbbbbb;
      aplicar(Object.assign(atual, { acabamento: b.dataset.v }));
    };
  }
  // Arrastar para girar a vitrine.
  canvas.addEventListener("pointerdown", e => { if (estado === "garagem") vitrine.arrasto = { x: e.clientX, giro: vitrine.giroAng || 0 }; });
  addEventListener("pointermove", e => { if (vitrine.arrasto) vitrine.giroAng = vitrine.arrasto.giro + (e.clientX - vitrine.arrasto.x) * .01; });
  addEventListener("pointerup", () => { vitrine.arrasto = null; });
  $("palco").addEventListener("pointerdown", e => { if (e.target === $("palco") || e.target.id === "dica-garagem") vitrine.arrasto = { x: e.clientX, giro: vitrine.giroAng || 0 }; });

  function renderVitrine(dt) {
    if (!vitrine.arrasto) vitrine.giroAng = (vitrine.giroAng || 0) + dt * .35;
    vitrine.mesa.rotation.y = vitrine.giroAng || 0;
    const def = CC.porId[vitrine.id || prefs.carro];
    const L = def?.L || 4.6;
    // O carro fica no meio do espaço livre entre a lista e o painel (deslocamento da projeção).
    const W = innerWidth, H = innerHeight;
    const esq = Math.min(300, W * .34), dir = Math.min(360, W * .4) + 14;
    const cx = esq + (W - esq - dir) / 2;
    camera.setViewOffset(W, H, W / 2 - cx, 0, W, H);
    camera.fov = 34; camera.updateProjectionMatrix();
    camera.position.set(L * 1.55, L * .62, L * 1.75);
    camera.lookAt(0, .45, 0);
    if (vitrine.carro) vitrine.carro.girar(0, 0, Math.sin(performance.now() / 900) * .25);
    renderer.render(vitrine.cena, camera);
  }

  /* Fundo animado da abertura: carro do jogador girando no palco. */
  function renderAbertura(dt) {
    if (!vitrine.cena) { montarVitrine(); }
    if (!vitrine.carro && !vitrine.carregando) {
      vitrine.carregando = true;
      CC.preparar(prefs.carro).then(m => { if (!vitrine.carro) { vitrine.carro = CC.montar(m, pinturaAtual(prefs.carro)); vitrine.id = prefs.carro; vitrine.mesa.add(vitrine.carro.raiz); } }).catch(() => { });
    }
    vitrine.giroAng = (vitrine.giroAng || 0) + dt * .25;
    vitrine.mesa.rotation.y = vitrine.giroAng;
    const L = CC.porId[vitrine.id || prefs.carro]?.L || 4.6;
    camera.clearViewOffset();
    camera.fov = 40; camera.updateProjectionMatrix();
    camera.position.set(L * 1.25, L * .38, L * 1.6);
    camera.lookAt(0, .9, 0);
    renderer.toneMappingExposure = 1;
    renderer.render(vitrine.cena, camera);
  }

  /* ---------- Laço principal ---------- */
  let ultimo = performance.now(), acc = 0;
  let manual = false;
  function quadroJogo(dt) {
    if (estado === "corrida" || estado === "largada" || estado === "fim" || estado === "resultado") {
      acc += Math.min(dt, .1);
      let n = 0;
      while (acc >= DT && n < 12) { atualizar(DT); acc -= DT; n++; }
      posicionarCamera(dt);
      atualizarHUD(dt);
      renderer.render(cena, camera);
      if (!manual) ajustarResolucao(dt);
    } else if (estado === "pausa") {
      renderer.render(cena, camera);
    } else if (estado === "garagem") renderVitrine(dt);
    else if (estado === "inicio" || estado === "pistas" || estado === "ajuda") renderAbertura(dt);
    somQuadro();
  }
  function laco(agora) {
    const dt = Math.min(.1, (agora - ultimo) / 1000);
    ultimo = agora;
    if (!manual) quadroJogo(dt);
    requestAnimationFrame(laco);
  }

  /* ---------- Interface de testes ---------- */
  window.__corrida = {
    get estado() { return estado; }, get pilotos() { return pilotos; }, get jogador() { return jogador; }, get pista() { return pista; },
    camera, renderer, prefs,
    set manual(v) { manual = !!v; }, get manual() { return manual; },
    set entrada(v) { entradaTeste = v; }, get entrada() { return entradaTeste; },
    testeAudio() { criarAudio(true); audio.teste = true; return audio.ctx.resume().then(() => audio.ctx.state); },
    medirAudio() {
      const a = audio.analisador, d = new Float32Array(a.fftSize), fr = new Float32Array(a.frequencyBinCount);
      a.getFloatTimeDomainData(d); a.getFloatFrequencyData(fr);
      let s = 0; for (const v of d) s += v * v;
      let pico = 0; for (let i = 2; i < fr.length; i++) if (fr[i] > fr[pico]) pico = i;
      return { rms: +Math.sqrt(s / d.length).toFixed(4), picoHz: Math.round(pico * audio.ctx.sampleRate / a.fftSize), osc: Math.round(audio.osc[0].frequency.value),
        pneu: +audio.pneuG.gain.value.toFixed(3), vento: +audio.ventoG.gain.value.toFixed(3), estado: audio.ctx.state };
    },
    passo(n = 1, dt = 1 / 60) { for (let k = 0; k < n; k++) quadroJogo(dt); },
    async correr(op = {}) { Object.assign(prefs, op); await montarCorrida(); return true; },
    abrirGaragem, escolherCarro, abrirPistas, mostrar, vitrine,
    set camModo(v) { camModo = v; }, get camModo() { return camModo; },
    get corrida() { return corrida; },
  };

  aplicarQualidade();
  mostrar("inicio");
  requestAnimationFrame(laco);
  if (params.has("pista") || params.has("carro")) {
    if (params.get("pista") in PISTAS) prefs.pista = params.get("pista");
    if (CC.porId[params.get("carro")]) prefs.carro = params.get("carro");
    if (params.has("adv")) prefs.adv = +params.get("adv");
    if (params.has("voltas")) prefs.voltas = +params.get("voltas");
    if (params.has("largar")) montarCorrida().catch(falhou);
  }
})();
