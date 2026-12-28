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
  const LIMITE = 20000, sombras = new Map(), vistos = new WeakMap(), versao = new WeakMap();   // valor: true quando pronto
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
      } else if ((mat.isMeshStandardMaterial || mat.isMeshBasicMaterial) && d.state === "play") {
        const v = vistos.get(mat);
        if (v === false) return;
        const p = R.properties.get(mat), vira = mat.side === 2 && !mat.forceSinglePass;      // vidro de duas faces troca de versão a cada quadro, sozinho
        // vidro muda de versão quando desempenho.js troca o modo dele: aí também é shader novo, mesmo que já tenha sido compilado antes do título
        if (v === undefined ? !p.programs || (mat.transparent && p.__version !== mat.version) : mat.transparent && !vira && versao.get(mat) !== mat.version) { adiar(vistos, mat, obj, mat, camera); return; }
        if (v === undefined) { vistos.set(mat, true); versao.set(mat, mat.version); }
      }
      return desenha.call(this, camera, cena, geo, mat, obj, grupo);
    };
    /** Um pedido por lote: a cena só é percorrida uma vez para achar as luzes, que entram na identidade do shader. */
    function preparar() {
      marcado = false; est.lotes++;
      const t0 = performance.now(), todos = fila, atual = R.getRenderTarget(); fila = [];
      const pronto = l => { for (const q of l) if (!q.onde.get(q.c)) { q.onde.set(q.c, true); if (q.onde === vistos) versao.set(q.mat, q.mat.version); est.prontos++; est.esperaMax = Math.max(est.esperaMax, Math.round(performance.now() - t0)); if (est.lista.length < 60) est.lista.push([Math.round(performance.now() - t0), q.mat.type.slice(4, 12), q.mat.name, q.obj.name].join("|")); } };
      for (const sombra of [true, false]) for (const alvo of new Set(todos.map(q => q.alvo))) {
        const l = todos.filter(q => q.alvo === alvo && (q.onde === sombras) === sombra); if (!l.length) continue;
        const cada = f => { for (const q of l) { const m = q.obj.material; q.obj.material = q.mat; try { f(q.obj); } finally { q.obj.material = m; } } }, nevoa = d.scene.fog;
        try {
          R.setRenderTarget(alvo); if (sombra) d.scene.fog = null;      // o passe de sombra não tem névoa
          R.compileAsync({ traverse: cada, traverseVisible() { } }, l[0].camera, d.scene).then(() => pronto(l), () => { est.falhas++; pronto(l); });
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
  /** Ainda na tela de carregamento: desenha uma sombra de verdade para o motor pedir os shaders dela, espera e desenha de novo. */
  async function aquecer() {
    tentar(); const d = window.__mtaDebug, R = d.renderer, t0 = performance.now();
    try {
      for (let k = 0; k < 2; k++) {
        R.shadowMap.needsUpdate = true; R.render(d.scene, d.camera);
        await new Promise(r => setTimeout(r, 30));
        while (est.prontos < est.adiados && performance.now() - t0 < 9000) await new Promise(r => setTimeout(r, 40));
      }
      R.shadowMap.needsUpdate = true; R.render(d.scene, d.camera);
    } catch (e) { est.erro = String(e.message ?? e); }
    est.aquecerMs = Math.round(performance.now() - t0);
  }
  return Object.freeze({ est, ligado: true, aquecer });
})();
