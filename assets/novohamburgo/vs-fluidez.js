/* Vale dos Sinos GTA — fluidez: nenhum quadro espera a placa de vídeo compilar shader.
   O jogo já compila antes do título os materiais que estão na cena. Faltavam dois casos, que paravam o jogo de 0,1 a 1,5 s:
     1. a sombra dos modelos com esqueleto (pedestres e animais), cujo material só nasce quando a primeira sombra é desenhada;
     2. materiais que chegam depois, com carros e pessoas carregados durante o passeio.
   Aqui o primeiro desenho é adiado: o shader compila em paralelo (KHR_parallel_shader_compile) e o objeto ou a sombra aparece quando fica pronto.
   ?fluidez=0 desliga, para comparar. */
window.VSFluidez = (() => {
  "use strict";
  const est = { adiados: 0, prontos: 0, falhas: 0, maxMs: 0, lotes: 0, esperaMax: 0, lista: [] };
  if (new URLSearchParams(location.search).get("fluidez") === "0") return Object.freeze({ est, ligado: false });
  const LIMITE = 20000, sombras = new Map(), vistos = new WeakMap();   // valor: true quando pronto
  /** O mesmo material vira outro programa conforme a malha: instância, esqueleto, morph, cor com alfa, tangente. E conforme o modo do vidro: em duas passadas o motor desenha o verso (side 1) e a frente (side 0); desempenho.js pode passar para uma só. Um número por combinação. */
  const variante = (m, g, o, alvo) => { const a = g.attributes, mo = g.morphAttributes, mp = mo?.position ?? mo?.normal ?? mo?.color; return (o.isInstancedMesh ? 1 : 0) | (o.instanceColor ? 2 : 0) | (o.isSkinnedMesh ? 4 : 0) | (m.vertexColors && a.color?.itemSize === 4 ? 8 : 0) | (a.tangent && (m.normalMap || m.anisotropy > 0) ? 16 : 0) | (mo?.normal ? 32 : 0) | (mo?.color ? 64 : 0) | (o.isBatchedMesh ? 128 : 0) | (m.side << 20) | (m.forceSinglePass ? 1 << 22 : 0) | (m.transparent ? 1 << 23 : 0) | (alvo ? 1 << 24 : 0) | ((mp?.length ?? 0) << 8); };
  let fila = [], marcado = false;
  const chave = (m, g, o) => [!!m.map, !!m.alphaMap, m.alphaTest > 0, m.side, !!m.displacementMap, !!g.attributes.color, !!g.attributes.uv1, !!g.attributes.tangent, g.morphAttributes?.position?.length ?? 0, o.isInstancedMesh ? 1 : 0, m.map?.channel ?? 0, o.isSkinnedMesh ? 1 : 0, o.instanceColor ? 1 : 0, g.morphAttributes?.normal ? 1 : 0, m.wireframe ? 1 : 0].join("|");
  function instalar(d) {
    const R = d.renderer, desenha = R.renderBufferDirect;
    if (!R.compileAsync || !R.properties || !R.getContext().getExtension("KHR_parallel_shader_compile")) return;
    const adiar = (onde, c, obj, mat, camera) => {
      onde.set(c, false); est.adiados++; fila.push({ onde, c, obj, mat, camera, alvo: R.getRenderTarget() });
      if (!marcado) { marcado = true; setTimeout(preparar, 0); }
    };
    R.renderBufferDirect = function (camera, cena, geo, mat, obj, grupo) {
      if (mat.isMeshDepthMaterial) {
        const c = chave(mat, geo, obj), v = sombras.get(c); if (!v) { if (v === undefined) adiar(sombras, c, obj, mat.clone(), camera); return; }
      } else if (mat.isMeshStandardMaterial || mat.isMeshBasicMaterial) {
        let V = vistos.get(mat); if (!V) vistos.set(mat, V = new Map());
        const c = variante(mat, geo, obj, R.getRenderTarget()), v = V.get(c);
        if (v === false) return;
        // nunca desenhado: mesmo compilado antes do título pode precisar de outro programa (as luzes mudaram); com o programa em cache o pedido volta em um ou dois quadros
        if (d.state === "play" && v === undefined) { adiar(V, c, obj, mat, camera); return; }
        if (v === undefined) V.set(c, true);
      }
      return desenha.call(this, camera, cena, geo, mat, obj, grupo);
    };
    /** Um pedido por lote: a cena só é percorrida uma vez para achar as luzes, que entram na identidade do shader. */
    function preparar() {
      marcado = false; est.lotes++;
      const t0 = performance.now(), todos = fila, atual = R.getRenderTarget(); fila = [];
      const pronto = l => { for (const q of l) if (!q.onde.get(q.c)) { q.onde.set(q.c, true); est.prontos++; est.esperaMax = Math.max(est.esperaMax, Math.round(performance.now() - t0)); if (est.lista.length < 60) est.lista.push([Math.round(performance.now() - t0), q.mat.type.slice(4, 12), q.mat.name, q.obj.name].join("|")); } };
      // vidro de duas faces tem dois programas (frente e verso) e o compileAsync só espera o último: aqui se espera por todos
      const todosProntos = l => { if (performance.now() - t0 < LIMITE && l.some(q => { for (const p of R.properties.get(q.mat).programs?.values() ?? []) if (p.isReady && !p.isReady()) return true; return false; })) setTimeout(todosProntos, 12, l); else pronto(l); };
      for (const sombra of [true, false]) for (const alvo of new Set(todos.map(q => q.alvo))) {
        const l = todos.filter(q => q.alvo === alvo && (q.onde === sombras) === sombra); if (!l.length) continue;
        const cada = f => { for (const q of l) { const m = q.obj.material; q.obj.material = q.mat; try { f(q.obj); } finally { q.obj.material = m; } } }, nevoa = d.scene.fog;
        try {
          R.setRenderTarget(alvo); if (sombra) d.scene.fog = null;      // o passe de sombra não tem névoa
          R.compileAsync({ traverse: cada, traverseVisible() { } }, l[0].camera, d.scene).then(() => todosProntos(l), () => { est.falhas++; pronto(l); });
          setTimeout(pronto, LIMITE, l);
        } catch (e) { est.falhas++; est.erro = String(e.message ?? e); pronto(l); }
        finally { d.scene.fog = nevoa; R.setRenderTarget(atual); }
      }
      est.maxMs = Math.max(est.maxMs, Math.round(performance.now() - t0));
    }
  }
  let pronto = false;
  const tentar = () => { const d = window.__mtaDebug; if (pronto || !d?.renderer?.renderBufferDirect || !d.scene) return; pronto = true; clearInterval(espera); instalar(d); };
  const espera = setInterval(tentar, 50);
  /** Cortina da partida: os primeiros quadros montam sombra, trânsito e gente e engasgam. A imagem só abre com 12 quadros seguidos firmes (ou em 4,5 s, o que vier antes). */
  const CORTINA = 4500;
  let antes = "";
  const olho = setInterval(() => {
    const st = window.__mtaDebug?.state; if (st === antes) return;
    const abre = antes === "title" && st === "play"; antes = st; if (!abre) return;
    clearInterval(olho);
    const el = document.createElement("div"); el.id = "vsCortina"; el.setAttribute("role", "status"); el.textContent = "Chegando ao Vale dos Sinos…";
    el.style.cssText = "position:fixed;inset:0;z-index:60;background:#0b0e13;color:#d9c48f;display:grid;place-items:center;font:600 18px system-ui,sans-serif;letter-spacing:.04em;pointer-events:none;transition:opacity .45s";
    document.body.append(el);
    const t0 = performance.now(); let u = t0, bons = 0;
    const q = () => { const n = performance.now(); bons = n - u < 70 ? bons + 1 : 0; u = n; if (bons < 12 && n - t0 < CORTINA) return void requestAnimationFrame(q); est.cortinaMs = Math.round(n - t0); el.style.opacity = "0"; setTimeout(() => el.remove(), 500); };
    requestAnimationFrame(q);
  }, 30);
  /** Ainda na tela de carregamento: desenha uma sombra de verdade para o motor pedir os shaders dela, espera e desenha de novo. */
  async function aquecer() {
    tentar(); const d = window.__mtaDebug, R = d.renderer, t0 = performance.now();
    // com brilho ligado o jogo desenha num alvo intermediário, e o programa é outro: o ensaio tem de usar o mesmo alvo
    const alvo = window.MTAPrecompile?.alvo?.() ?? null, ensaio = () => { const a = R.getRenderTarget(); R.shadowMap.needsUpdate = true; R.setRenderTarget(alvo); try { R.render(d.scene, d.camera); } finally { R.setRenderTarget(a); } };
    try {
      for (let k = 0; k < 2; k++) {
        ensaio();
        await new Promise(r => setTimeout(r, 30));
        while (est.prontos < est.adiados && performance.now() - t0 < 9000) await new Promise(r => setTimeout(r, 40));
      }
      ensaio();
    } catch (e) { est.erro = String(e.message ?? e); }
    est.aquecerMs = Math.round(performance.now() - t0);
  }
  return Object.freeze({ est, ligado: true, aquecer });
})();
