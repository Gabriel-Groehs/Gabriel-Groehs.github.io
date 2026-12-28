/* Manezinho TA (c) 2026 Gabriel Groehs. Cada jogo tem a sua página: manezinhogta.html (Ilha das Missões) e floripa_gta.html (Floripa Completa).
   manezinhogta.html sem escolha na URL leva à tela de entrada (manezinho_inicio.html); com ?ilha, endereço antigo, leva à Floripa.
   As duas guardam qual foi o último jogo e põem o botão "Trocar de jogo" no título e na pausa. */
(() => {
  "use strict";
  const p = new URLSearchParams(location.search), ENTRADA = "manezinho_inicio.html", floripa = document.documentElement.dataset.jogo === "floripa";
  if (!floripa && p.has("ilha")) { location.replace("floripa_gta.html" + location.search); return; }
  if (!floripa && ![...p.keys()].some(k => !/^(utm_|fbclid|gclid|ref$)/.test(k))) { location.replace(ENTRADA); return; }
  try { localStorage.setItem("manezinho-ultimo-mapa", floripa ? "completo" : "reduzido"); } catch { /* navegação privada */ }
  addEventListener("DOMContentLoaded", () => {
    const botao = classe => {
      const b = document.createElement("button");
      b.type = "button"; b.className = classe; b.textContent = "Trocar de jogo";
      b.onclick = () => { try { window.__mtaDebug?.saveNow?.(); } catch { /* sem jogo em curso */ } location.href = ENTRADA; };
      return b;
    };
    document.getElementById("play")?.after(botao("chip"));
    document.querySelector("#pause .menu")?.append(botao("mi"));
  });
})();
