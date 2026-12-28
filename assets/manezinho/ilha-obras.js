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
    ...(window.MTAIlhaReferenciasDados ?? []).filter(q => q[0] !== "forte" && q[0] !== "vi-ceisa" && q[0] !== "vi-tcontas-torre").map(([nome, x, z, hl, hw, ang, y]) => ({ nome, x, z, hl, hw, ang, y: /^(caridade|forte|ticen|scarpelli|ressacada)/.test(nome) ? null : y, borda: nome === "sj-continente" ? 24 : nome === "sh-floripa" ? 15 : /^(vi-(?!cic|reitoria)|tt)/.test(nome) ? 3 : 9 })),
    // vizinhos colados: o lote do Ceisa Center segue a planta, em fatias de 6 m
    ...(window.MTAIlhaReferenciasDados ?? []).filter(q => q[0] === "vi-ceisa").flatMap(([nome, x, z, hl, , ang, y, , [c]]) => { const l = [], n = Math.ceil(hl / 3), p = hl * 2 / n, a = [Math.cos(ang), Math.sin(ang)]; for (let i = 0; i < n; i++) { const s = -hl + (i + .5) * p, f = []; c.forEach((u, j) => { const v = c[(j + 1) % c.length]; if (u[0] > s !== v[0] > s) f.push(u[1] + (v[1] - u[1]) * (s - u[0]) / (v[0] - u[0])); }); f.sort((u, v) => u - v); for (let j = 0; j + 1 < f.length; j += 2) { const m = (f[j] + f[j + 1]) / 2; l.push({ nome, x: x + a[0] * s - a[1] * m, z: z + a[1] * s + a[0] * m, hl: p / 2, hw: (f[j + 1] - f[j]) / 2, ang, y, borda: 3 }); } } return l; }),
    // Atlantis Residence (ilha-atlantis.js): garagem no nível de baixo, e a faixa da frente limpa
    { nome: "Atlantis Residence", x: -5789.44, z: -2195.34, hl: 12.5, hw: 10.9, ang: 2.0648, y: 32.4, borda: 5 },
    { nome: "Atlantis · frente", x: -5801.4, z: -2202.3, hl: 13.5, hw: 3.6, ang: 2.0648, y: null, borda: 0 },
    // adro da igreja matriz de São José, no nível da praça
    { nome: "Matriz de São José", x: -7933, z: 1876, hl: 21, hw: 10.5, ang: .555, y: 8.4, borda: 5 },
    // estádios: só o campo é plano; a arquibancada encosta no terreno que existe
    ...(window.MTAIlhaReferenciasDados ?? []).filter(q => /^(scarpelli|ressacada)/.test(q[0])).map(([nome, x, z, hl, hw, ang, y]) => ({ nome: nome + " campo", x, z, hl: hl - 17, hw: hw - 13, ang, y, borda: 9 })),
    // bocas do túnel: sai o que estava na frente e a mata por cima da laje
    ...(window.MTAIlhaTuneisDados ?? []).flatMap(([nome, w, c]) => { const n = c.length, b = (i, j) => { const l = Math.hypot(c[j] - c[i], c[j + 1] - c[i + 1]), u = [(c[j] - c[i]) / l, (c[j + 1] - c[i + 1]) / l]; return { nome: "boca " + nome, x: c[i] + u[0] * 11, z: c[i + 1] + u[1] * 11, hl: 16, hw: w / 2 + 9, ang: Math.atan2(u[1], u[0]), y: null, borda: 4 }; }; return [b(0, 6), b(n - 3, n - 9)]; }),
    // pátio dos aviões, atrás do terminal
    ...(window.MTAIlhaReferenciasDados ?? []).filter(q => q[0] === "aeroporto").map(([nome, x, z, hl, hw, ang, y]) => ({ nome: nome + " pátio", x: x + Math.sin(ang) * (hw + 14), z: z - Math.cos(ang) * (hw + 14), hl, hw: 48, ang, y, borda: 14 })),
  ];
  // onde se chega num bairro, em vez da rua mais próxima: [x, z, rumo]
  const chegadas = { "Açores": [1613.5, 20903, .35], "Joaquina": [9650, 3762, -.8], "Praia Mole": [11330, 900, .1],
    "Ilha do Campeche": [7886, 10975, -1.4], "São José · Centro Histórico": [-7893, 1901, -2.13], "São José · Shopping Itaguaçu": [-6569, -1449, 1.7], "São José · Continente Shopping": [-9764, 1834, -2.31] };
  const perto = (x, z, lado) => lista.filter(o => { const r = Math.hypot(o.hl, o.hw) + o.borda; return o.x + r > x && o.x - r < x + lado && o.z + r > z && o.z - r < z + lado; });
  // lotes por célula de 100 m: a pergunta é feita para cada tufo de capim
  const celulas = new Map();
  for (const o of lista) { const r = Math.hypot(o.hl, o.hw) + 20; for (let a = Math.floor((o.x - r) / 100); a <= (o.x + r) / 100; a++) for (let b = Math.floor((o.z - r) / 100); b <= (o.z + r) / 100; b++) { const k = a * 1e4 + b; (celulas.get(k) ?? celulas.set(k, []).get(k)).push(o); } }
  const NENHUM = [];
  const dentro = (x, z, folga = 0) => (folga > 20 ? lista : celulas.get(Math.floor(x / 100) * 1e4 + Math.floor(z / 100)) ?? NENHUM).some(o => { const c = Math.cos(o.ang), s = Math.sin(o.ang), a = x - o.x, b = z - o.z; return Math.abs(a * c + b * s) < o.hl + folga && Math.abs(b * c - a * s) < o.hw + folga; });
  return Object.freeze({ lista, chegadas, perto, dentro });
})();
