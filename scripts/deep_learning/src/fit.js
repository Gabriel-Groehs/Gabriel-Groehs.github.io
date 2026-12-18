/* Enquadramento em uma tela: a grade diagrama | (fórmula + gráfico) ocupa a altura que sobra abaixo do
   cabeçalho e da trilha; muda de altura quando o cabeçalho muda (troca de modelo) ou a janela muda.
   A fórmula acesa rola para dentro do painel. Em telas estreitas vale o layout original. */
(function(){
  const $ = s => document.querySelector(s);
  let last = -1, busy = false;
  function fit(){
    const g = $('.labGrid'), st = $('#stage');
    if (!g || !st) return;
    const on = innerWidth >= 1100 && innerHeight >= 600 && !$('#diaPanel.full');
    if (!on){ if (last !== 0){ g.style.removeProperty('--fitH'); last = 0; } return; }
    const top = g.getBoundingClientRect().top + st.scrollTop - st.getBoundingClientRect().top;
    const h = Math.max(460, Math.round(st.clientHeight - top - 12));
    if (Math.abs(h - last) < 3) return;
    last = h; g.style.setProperty('--fitH', h + 'px');
    if (!busy){ busy = true; requestAnimationFrame(() => { window.dispatchEvent(new Event('resize')); busy = false; }); }   /* o motor remonta o gráfico no novo tamanho */
  }
  let hc = '';
  function follow(){
    const fm = $('.side .fm'), hot = fm && fm.querySelector('.fmLine.hot');
    if (!hot) return;
    const c = getComputedStyle(hot).getPropertyValue('--bc').trim(), side = $('.side'), res = $('.side .res');
    if (c && c !== hc){
      hc = c; side.style.setProperty('--hotc', c);
      if (res){ res.classList.remove('pulse'); void res.offsetWidth; res.classList.add('pulse'); }
    }
    const y = hot.offsetTop, hh = hot.offsetHeight, head = 30;
    if (y - head < fm.scrollTop || y + hh > fm.scrollTop + fm.clientHeight - 8) fm.scrollTop = Math.max(0, y - head - 6);
  }
  function start(){
    fit();
    const ro = new ResizeObserver(() => fit());
    ['.topbar', '.track', '#stage'].forEach(s => { const e = $(s); if (e) ro.observe(e); });
    addEventListener('resize', () => { if (!busy) fit(); });
    const fb = $('#fmBody');
    if (fb) new MutationObserver(() => requestAnimationFrame(follow)).observe(fb, {subtree:true, attributes:true, attributeFilter:['class'], childList:true});
    const tr = $('#track'), tips = () => tr.querySelectorAll('.tStep').forEach(b => { const d = b.querySelector('.d'); if (d && !b.title) b.title = d.textContent; });
    if (tr){ tips(); new MutationObserver(tips).observe(tr, {childList:true}); }   /* a descrição do passo vira uma linha; o texto inteiro fica no título */
    const sm = $('#summary');   /* resumo em 2 linhas: o texto inteiro fica no título e abre com um clique */
    if (sm){
      const st = () => { sm.title = sm.textContent; sm.classList.remove('open'); };
      st(); new MutationObserver(st).observe(sm, {childList:true, characterData:true, subtree:true});
      sm.addEventListener('click', () => sm.classList.toggle('open'));
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
