/* LLM Engineer Atlas — segunda visão de cada arquitetura: o fluxograma de sistema de architecture_ai.html,
   embutido logo abaixo do laboratório (diagrama técnico + fórmulas + resultado). O iframe só carrega quando
   a seção se aproxima da tela, e troca de arquitetura junto com o atlas. */
(function(){
const DL = window.DL;
const st = document.createElement('style');
st.textContent = `
.flowSec{margin:26px 0 6px}
.flowHead{display:flex;align-items:flex-end;gap:16px;flex-wrap:wrap;margin-bottom:10px}
.flowHead .sectionH{margin:0;flex:1 1 auto}
.flowLead{margin:0 0 12px;max-width:900px;color:#5f6b78;font-size:14px;line-height:1.55}
.flowHead{align-items:center}
.flowHead a{flex:0 0 auto;font:600 12px "Source Sans 3",system-ui,sans-serif;color:#15202c;text-decoration:none;border:1px solid #15202c;padding:7px 12px;border-radius:2px;background:#fff}
.flowHead a:hover{background:#15202c;color:#fff}
.flowFrame{position:relative;border:1px solid #d5dce4;border-radius:4px;overflow:hidden;background:#fbfaf7;height:min(880px,92vh);min-height:620px;box-shadow:0 1px 2px rgba(0,0,0,.04),0 10px 26px rgba(0,0,0,.05)}
.flowFrame iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.flowFrame .ph{position:absolute;inset:0;display:grid;place-items:center;color:#8a96a3;font:500 13px "Source Sans 3",system-ui,sans-serif}
.flowTabs{display:flex;gap:6px;margin:0 0 8px}
.flowTabs span{font:600 10.5px "Source Code Pro",monospace;letter-spacing:.06em;text-transform:uppercase;color:#5f6b78;border:1px solid #d5dce4;padding:3px 8px;border-radius:2px;background:#fff}
.flowTabs span.on{color:#fff;background:#15202c;border-color:#15202c}
`;
document.head.appendChild(st);
let io = null, wanted = null;
function load(fr){ if (!wanted) return; const src = 'architecture_ai.html?embed=1#' + encodeURIComponent(wanted); if (fr.dataset.src === src) return; fr.dataset.src = src; fr.src = src; }
DL.onModel = m => {
  const paper = document.getElementById('paper'), lab = paper && paper.querySelector('.labGrid');
  if (!lab) return;
  let sec = document.getElementById('flowSec');
  if (!sec){
    sec = document.createElement('section'); sec.className = 'flowSec'; sec.id = 'flowSec';
    sec.innerHTML = `<div class="flowTabs"><span>1 · laboratório técnico (acima)</span><span class="on">2 · fluxograma de sistema</span></div>
      <div class="flowHead"><div class="sectionH"><span>Segunda visão</span><h3 id="flowH">Fluxograma de sistema</h3></div>
      <a id="flowOpen" href="architecture_ai.html" target="_blank" rel="noopener">Abrir em tela cheia ↗</a></div>
      <p class="flowLead">A mesma arquitetura em blocos e contratos: quem chama quem, em que ordem e por onde passam políticas, observações e traces. Use “Animar fluxo” para a leitura guiada; clique num bloco para o aprofundamento com teoria, código e livros.</p>
      <div class="flowFrame"><div class="ph">carregando o fluxograma…</div><iframe id="flowIframe" title="Fluxograma de sistema da arquitetura" loading="lazy"></iframe></div>`;
    lab.insertAdjacentElement('afterend', sec);
    const fr = sec.querySelector('iframe');
    if ('IntersectionObserver' in window){
      io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) load(fr); }), {root:null, rootMargin:'600px 0px'});
      io.observe(sec);
    } else load(fr);
  }
  wanted = m.flow === false ? null : (m.flow || m.id);
  sec.style.display = wanted ? '' : 'none';
  document.getElementById('flowH').textContent = 'Fluxograma de sistema · ' + m.name;
  document.getElementById('flowOpen').href = 'architecture_ai.html#' + encodeURIComponent(wanted || '');
  const fr = document.getElementById('flowIframe');
  const r = sec.getBoundingClientRect();
  if (fr.dataset.src || r.top < innerHeight + 600) load(fr);
};
})();
