/* =====================================================================
   Relógio virtual para captura de vídeo quadro a quadro (injetado antes
   de qualquer script da página, via Page.addScriptToEvaluateOnNewDocument).
   - performance.now / Date / requestAnimationFrame / setTimeout / setInterval
     passam a seguir um relógio que só anda quando o capturador manda.
   - Transições e animações CSS (Web Animations) são pausadas e posicionadas
     no tempo virtual a cada quadro; SMIL idem.
   - Fala e áudio ficam mudos (testes silenciosos).
   Uso: await __vt.to(ms)  -> avança até o instante ms e roda tudo o que vencer.
   ===================================================================== */
(() => {
  if (window.__vt) return;
  let vt = 0;
  const DateReal = Date, t0 = DateReal.UTC(2026, 11, 16, 12, 0, 0);
  const perfNowReal = performance.now.bind(performance);
  performance.now = () => vt;
  class VDate extends DateReal {
    constructor(...a){ if (a.length === 0) super(t0 + vt); else super(...a); }
    static now(){ return t0 + vt; }
  }
  window.Date = VDate;

  let rafQ = [], rafId = 0;
  window.requestAnimationFrame = cb => { const id = ++rafId; rafQ.push({id, cb}); return id; };
  window.cancelAnimationFrame = id => { rafQ = rafQ.filter(r => r.id !== id); };

  let timers = [], tid = 0;
  const addT = (fn, ms, args, iv) => { const id = ++tid; const d = Math.max(0, +ms || 0); timers.push({id, at: vt + (iv ? Math.max(1, d) : d), fn, args, iv: iv ? Math.max(1, d) : 0}); return id; };
  window.setTimeout = (fn, ms, ...args) => addT(fn, ms, args, false);
  window.setInterval = (fn, ms, ...args) => addT(fn, ms, args, true);
  window.clearTimeout = window.clearInterval = id => { timers = timers.filter(t => t.id !== id); };

  try { if (window.speechSynthesis) { window.speechSynthesis.speak = () => {}; } } catch (e) {}
  try { HTMLMediaElement.prototype.play = function(){ return Promise.resolve(); }; } catch (e) {}

  const animStart = new WeakMap(), svgStart = new WeakMap();
  function syncAnims(){
    let list = [];
    try { list = document.getAnimations(); } catch (e) {}
    for (const a of list){
      let st = animStart.get(a);
      if (st === undefined){ st = vt; animStart.set(a, st); try { a.pause(); } catch (e) {} }
      try { a.currentTime = Math.max(0, vt - st); } catch (e) {}
    }
    document.querySelectorAll('svg').forEach(s => {
      if (!s.pauseAnimations || s.ownerSVGElement) return;
      let st = svgStart.get(s);
      if (st === undefined){ st = vt; svgStart.set(s, st); try { s.pauseAnimations(); } catch (e) {} }
      try { s.setCurrentTime((vt - st) / 1000); } catch (e) {}
    });
  }
  function runTimersUntil(target){
    let guard = 0;
    while (guard++ < 20000){
      let best = null;
      for (const t of timers) if (t.at <= target && (!best || t.at < best.at || (t.at === best.at && t.id < best.id))) best = t;
      if (!best) break;
      vt = Math.max(vt, best.at);
      if (best.iv) best.at += best.iv; else timers = timers.filter(t => t !== best);
      try { typeof best.fn === 'function' ? best.fn(...(best.args || [])) : (0, eval)(String(best.fn)); } catch (e) { console.error(e); }
    }
  }
  window.__vt = {
    get t(){ return vt; },
    realNow: perfNowReal,
    /* avança para o instante absoluto (ms) e prepara o quadro */
    to(target){
      if (target < vt) target = vt;
      runTimersUntil(target);
      vt = target;
      if (window.__onVT) try { window.__onVT(vt); } catch (e) { console.error(e); }
      runTimersUntil(vt);
      const q = rafQ; rafQ = [];
      for (const r of q){ try { r.cb(vt); } catch (e) { console.error(e); } }
      syncAnims();
      return vt;
    },
    pending(){ return {timers: timers.length, raf: rafQ.length}; }
  };
})();
