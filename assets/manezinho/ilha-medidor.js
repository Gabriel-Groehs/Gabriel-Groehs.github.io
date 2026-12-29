/* Medidor da Floripa: quadro típico, 1% low, percentis e a causa provável de cada travada.
   Só observa; não muda nada no jogo. Aparece junto do painel F3.
   Testes: MTAMedidor.zera(); … ; MTAMedidor.resumo() */
window.MTAMedidor = (() => {
  "use strict";
  if (document.documentElement.dataset.jogo !== "floripa") return null;
  const N = 3600, TRAVADA = 50;
  const ms = new Float32Array(N), js = new Float32Array(N);
  let n = 0, antes = 0, ema = 0, visto = null, painel = null, pintado = 0;
  const travadas = [];

  const foto = d => {
    const i = d.renderer.info, e = window.MTAIlha?.est;
    return { prog: i.programs?.length ?? 0, tex: i.memory.textures, geo: i.memory.geometries, lad: e?.montados ?? 0 };
  };
  function causa(q) {
    if (q.prog > 0) return `compilou ${q.prog} material(is)`;
    if (q.lad > 0) return `montou ${q.lad} ladrilho(s)`;
    if (q.js > q.ms * .6) return "lógica do jogo";
    if (q.tex > 4 || q.geo > 40) return `subiu ${q.tex} textura(s), ${q.geo} geometria(s)`;
    return "placa de vídeo ou navegador";
  }
  function quadro(agora) {
    requestAnimationFrame(quadro);
    const d = window.__mtaDebug;
    if (!d?.renderer || d.state !== "play" || document.hidden) { antes = 0; return; }
    const cpu = window.__mtaRes?.ct.cpu ?? 0;
    if (antes && cpu === ema) return;      // a tela atualizou sem quadro novo do jogo (janela sem foco ou qualidade baixa): não conta
    const f = foto(d);
    if (antes) {
      const dt = agora - antes, logica = Math.max(0, ema + (cpu - ema) / .07);   // desfaz a média móvel do jogo
      ms[n % N] = dt; js[n % N] = logica; n++;
      if (dt > TRAVADA) {
        const p = d.player?.pos ?? d.camera.position;
        const q = { ms: Math.round(dt), js: Math.round(logica), prog: f.prog - visto.prog, tex: f.tex - visto.tex, geo: f.geo - visto.geo, lad: f.lad - visto.lad, x: Math.round(p.x), z: Math.round(p.z) };
        q.causa = causa(q);
        travadas.push(q); if (travadas.length > 60) travadas.shift();
      }
    }
    antes = agora; ema = cpu; visto = f;
    if (painel && agora - pintado > 500) { pintado = agora; pinta(); }
  }
  function resumo() {
    const k = Math.min(n, N);
    if (!k) return null;
    const a = ms.slice(0, k).sort(), pior = Math.max(1, Math.round(k * .01));
    let soma = 0, ruim = 0, sj = 0;
    for (let i = 0; i < k; i++) { soma += a[i]; sj += js[i]; }
    for (let i = k - pior; i < k; i++) ruim += a[i];
    const p = q => +a[Math.min(k - 1, Math.floor(k * q))].toFixed(1);
    return { quadros: k, fps: Math.round(1000 * k / soma), baixo1: Math.round(1000 * pior / ruim), p50: p(.5), p95: p(.95), p99: p(.99), pior: +a[k - 1].toFixed(0), js: +(sj / k).toFixed(1), travadas: travadas.slice() };
  }
  function zera() { n = 0; antes = 0; travadas.length = 0; }
  function pinta() {
    const r = resumo(); if (!r) return;
    painel.textContent = `FLUIDEZ\n${r.fps} fps   1% low ${r.baixo1}\ntípico ${r.p50} ms\np95 ${r.p95}   p99 ${r.p99}\npior ${r.pior} ms   lógica ${r.js} ms\n\nTRAVADAS\n` +
      (r.travadas.slice(-6).reverse().map(t => `${t.ms} ms  ${t.causa}`).join("\n") || "nenhuma");
  }
  addEventListener("keydown", e => {
    if (e.code !== "F3") return;
    e.preventDefault();
    if (painel) { painel.remove(); painel = null; return; }
    painel = document.createElement("div");
    painel.style.cssText = "position:fixed;right:290px;top:70px;z-index:99;background:rgba(18,30,52,.9);color:#f2ead8;font:12px/1.45 ui-monospace,monospace;padding:10px 12px;border:1px solid #c9a34a;border-radius:6px;min-width:230px;pointer-events:none;white-space:pre";
    document.body.append(painel); pinta();
  });
  requestAnimationFrame(quadro);
  return { zera, resumo };
})();
