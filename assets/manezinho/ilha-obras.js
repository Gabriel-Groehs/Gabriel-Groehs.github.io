/* Floripa TA — obras: terrenos aplainados para construções próprias e pontos de chegada.
   Só floripa_gta.html carrega este arquivo (scripts/manezinho/ilha/separar.py).
   Cada obra é um retângulo girado: centro (x, z) da ilha, meio-comprimento hl (eixo do ângulo ang), meia-largura hw,
   altura y do chão pronto e a faixa `borda` em que ele volta ao relevo. Dentro dela saem árvores, casas e muros. */
window.MTAIlhaObras = (() => {
  "use strict";
  const lista = [
    { nome: "Mansão dos Açores", x: 1640, z: 20925, hl: 25, hw: 18, ang: 0, y: 6.55, borda: 13 },
    // postos de gasolina (ilha/postos.js): y null = terreno já plano, só tira o que havia
    ...(window.MTAIlhaPostosDados ?? []).map(([nome, , x, z, hl, hw, ang, folga, y, borda]) => ({ nome, x, z, hl: hl + folga, hw: hw + folga, ang, y, borda })),
  ];
  // onde se chega num bairro, em vez da rua mais próxima: [x, z, rumo]
  const chegadas = { "Açores": [1613.5, 20903, .35] };
  const perto = (x, z, lado) => lista.filter(o => { const r = Math.hypot(o.hl, o.hw) + o.borda; return o.x + r > x && o.x - r < x + lado && o.z + r > z && o.z - r < z + lado; });
  const dentro = (x, z, folga = 0) => lista.some(o => { const c = Math.cos(o.ang), s = Math.sin(o.ang), a = x - o.x, b = z - o.z; return Math.abs(a * c + b * s) < o.hl + folga && Math.abs(b * c - a * s) < o.hw + folga; });
  return Object.freeze({ lista, chegadas, perto, dentro });
})();
