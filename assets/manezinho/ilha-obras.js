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
    // lugares de referência (ilha/referencias.js): nos morros o relevo fica como é, só sai o prédio genérico
    ...(window.MTAIlhaReferenciasDados ?? []).filter(q => q[0] !== "forte").map(([nome, x, z, hl, hw, ang, y]) => ({ nome, x, z, hl, hw, ang, y: /^(caridade|forte|ticen|scarpelli|ressacada)/.test(nome) ? null : y, borda: 9 })),
    // estádios: só o campo é plano; a arquibancada encosta no terreno que existe
    ...(window.MTAIlhaReferenciasDados ?? []).filter(q => /^(scarpelli|ressacada)/.test(q[0])).map(([nome, x, z, hl, hw, ang, y]) => ({ nome: nome + " campo", x, z, hl: hl - 17, hw: hw - 13, ang, y, borda: 9 })),
    // bocas do túnel: sai o que estava na frente e a mata por cima da laje
    ...(window.MTAIlhaTuneisDados ?? []).flatMap(([nome, w, c]) => { const n = c.length, b = (i, j) => { const l = Math.hypot(c[j] - c[i], c[j + 1] - c[i + 1]), u = [(c[j] - c[i]) / l, (c[j + 1] - c[i + 1]) / l]; return { nome: "boca " + nome, x: c[i] + u[0] * 11, z: c[i + 1] + u[1] * 11, hl: 16, hw: w / 2 + 9, ang: Math.atan2(u[1], u[0]), y: null, borda: 4 }; }; return [b(0, 6), b(n - 3, n - 9)]; }),
    // pátio dos aviões, atrás do terminal
    ...(window.MTAIlhaReferenciasDados ?? []).filter(q => q[0] === "aeroporto").map(([nome, x, z, hl, hw, ang, y]) => ({ nome: nome + " pátio", x: x + Math.sin(ang) * (hw + 14), z: z - Math.cos(ang) * (hw + 14), hl, hw: 48, ang, y, borda: 14 })),
  ];
  // onde se chega num bairro, em vez da rua mais próxima: [x, z, rumo]
  const chegadas = { "Açores": [1613.5, 20903, .35], "Joaquina": [9650, 3762, -.8], "Praia Mole": [11330, 900, .1] };
  const perto = (x, z, lado) => lista.filter(o => { const r = Math.hypot(o.hl, o.hw) + o.borda; return o.x + r > x && o.x - r < x + lado && o.z + r > z && o.z - r < z + lado; });
  const dentro = (x, z, folga = 0) => lista.some(o => { const c = Math.cos(o.ang), s = Math.sin(o.ang), a = x - o.x, b = z - o.z; return Math.abs(a * c + b * s) < o.hl + folga && Math.abs(b * c - a * s) < o.hw + folga; });
  return Object.freeze({ lista, chegadas, perto, dentro });
})();
