/* Manezinho TA (c) 2026 Gabriel Groehs. Sem escolha na URL, leva à tela de entrada (manezinho_inicio.html);
   com escolha (?mapa=reduzido ou ?ilha), guarda qual foi e põe o botão "Trocar de jogo" no título e na pausa. */
(() => {
  "use strict";
  const p = new URLSearchParams(location.search), ENTRADA = "manezinho_inicio.html";
  if (![...p.keys()].some(k => !/^(utm_|fbclid|gclid|ref$)/.test(k))) { location.replace(ENTRADA); return; }
  try { localStorage.setItem("manezinho-ultimo-mapa", p.has("ilha") ? "completo" : "reduzido"); } catch { /* navegação privada */ }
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
