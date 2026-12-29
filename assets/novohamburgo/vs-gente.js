/* Vale dos Sinos GTA — rodas de conversa: grupos parados em frente aos marcos, em pé ou em cadeira de praia, com a térmica no meio.
   Os corpos são malhas congeladas e repetidas (VSPraca.fixar), então uma roda inteira custa poucos desenhos. De perto, a conversa aparece em balões;
   com a tecla E o Dudu entra na roda, toma um mate e ganha vida. Tudo em texto, sem voz. As falas são inventadas. Entra depois de vs-marcos-sul.js. */
window.VSGente = (() => {
  "use strict";
  const M = window.MTAIlhaMarcos, D = window.MTAIlhaMarcosDados, X = M?.pecas?.vs, P = window.VSPraca; if (!X || !P?.fixar || !D) return null;
  const { obra, lin, local, LISO } = M.pecas, est = { rodas: 0, falas: 0, mates: 0, erro: "" }, R = Math.PI * 2;
  // [marco, afastamento da fachada, desvio para o lado, pessoas, sentadas?, conversa]
  const RODAS = [
    ["catedral", 6, 9, 5, 0, ["Hoje a missa foi em alemão ou eu que dormi?", "Os dois, Ingo. Os dois.", "E o churrasco depois, sai ou não sai?", "Sai, mas cada um leva a sua cuca."]],
    ["ascensao", 6, 7, 4, 0, ["Viram o relógio da torre? Tá cinco minutos adiantado.", "É pra chegar cedo no Kerb.", "Ach so! Agora entendi tudo."]],
    ["fv_lilas", 6, -8, 5, 0, ["Bora estudar pra prova?", "Bora. Primeiro um xis, depois a prova.", "Primeiro o xis, depois outro xis.", "Por isso que eu gosto desse grupo."]],
    ["fv_verde", 6, 7, 4, 0, ["O professor disse que cai tudo.", "Tudo o quê?", "Tudo. Inclusive a minha nota."]],
    ["teatro", 8, 12, 5, 0, ["Dizem que a peça é uma comédia.", "Se for ruim, vira tragédia.", "Se for longa, vira novela!"]],
    ["fenac", 9, 14, 5, 0, ["Vim comprar um sapato e já tô com sete.", "Tu tem dois pés, Marlene.", "E sete dias na semana!"]],
    ["swan", 6, 8, 4, 0, ["Lá de cima dá pra ver Porto Alegre.", "Dá nada, aquilo é Canoas.", "Com neblina é tudo Canoas."]],
    ["scheffel", 5, 7, 4, 0, ["Esse quadro aí é maior que o meu apartamento.", "E mais bem conservado também.", "Respeito, que isso é patrimônio!"]],
    ["schmitt", 5, -6, 5, 1, ["Na minha época enxaimel não tinha prego.", "Na tua época não tinha nem martelo, Opa.", "Passa a cuia e fica quieto, guri."]],
    ["regina", 9, -13, 4, 0, ["E o doutor, já chamou?", "Chamou. Disse pra parar com o torresmo.", "Então o caso é grave mesmo."]],
    ["santacatarina", 5, 9, 5, 0, ["O sinal bateu ou foi o meu celular?", "Foi a sineta da irmã. Corre!", "Ninguém corre no corredor!"]],
    ["matrizsl", 7, 9, 5, 0, ["São Leopoldo é o berço da colonização.", "E Novo Hamburgo é o quê?", "É o irmão mais novo que ficou rico com sapato."]],
    ["antigasede", 6, 8, 4, 0, ["Meu avô estudou aqui.", "E passou?", "Passou na frente todo dia."]],
    ["museutrem", 6, 8, 5, 1, ["Esse trem ainda anda?", "Anda nada, tá aposentado. Igual a nós.", "Então senta aí e toma um mate com ele."]],
    ["saojose", 6, -14, 6, 0, ["Esse colégio tem quantas janelas?", "A gente contou na aula de matemática. Desistiu na terceira ala.", "E o coração ali na frente?", "É pra foto, tchê. Vai lá!"]],
    ["un_a02", 9, -9, 6, 0, ["Quantos livros tem aí dentro?", "Mais do que tu vai abrir na vida.", "Eu vim pelo ar-condicionado.", "Sinceridade é tudo na vida acadêmica."]],
    ["un_e03", 7, 10, 4, 0, ["Meu jogo tem três bugs.", "Só três?", "Três que eu contei. Depois parei de contar."]],
    ["baleia", 6, 0, 4, 0, ["Uma baleia em São Leopoldo. Como é que ela veio parar aqui?", "Pegou o Trensurb errado.", "Desceu na Estação Unisinos e se matriculou."]],
    ["prefsapucaia", 6, 8, 4, 0, ["Tão dizendo que o Dudu News vem a Sapucaia!", "Vem pelo zoológico, vai por mim.", "Será que ele tira foto com a capivara?"]],
    ["igrejasap", 9, 6, 5, 0, ["Casamento às cinco e o noivo sumiu.", "Tá na lancheria do zoo, eu vi.", "Avisa a noiva que ele volta com pastel."]],
    ["prefesteio", 6, 8, 4, 0, ["Esse ano eu vou de trem pra Expointer.", "E volta como, com um boi embaixo do braço?", "Com um só não, com o casal."]],
    ["coreto", 5, 5, 5, 0, ["A bandinha toca aqui no domingo?", "Toca, se o Arno achar o trombone.", "O trombone tá no conserto desde 1998.", "Então vai de gaita mesmo!"]],
    ["obeliscosetembro", 9, -5, 5, 1, ["Esse obelisco parece um lápis gigante.", "É pra assinar a lista dos farrapos.", "E a ponta, quem faz?", "O vento minuano, tchê."]],
    ["monimigrante", 4, -7, 4, 0, ["Hundert Jahre! Cem anos, tá escrito ali na porta.", "Mein Gott, e a pintura tá mais nova que a minha.", "É que ele não come torresmo."]],
    ["gruposinos", 13, 8, 4, 0, ["Hoje o Dudu News fecha a capa!", "Fecha nada, ele tá no lanche.", "Então a capa vai ser o lanche."]],
    ["largo", 7, 6, 5, 1, ["Campo Bom, a cidade da bicicleta!", "Eu vim a pé, a bicicleta tá no conserto.", "Típico. Passa o mate."]],
    ["mirante", 7, 7, 4, 0, ["Subi e desci esse mirante três vezes.", "Por esporte?", "Não, esqueci a chave lá em cima. Três vezes."]],
    ["ivotisp", 6, 7, 5, 1, ["A flor das flores é Ivoti!", "E a cuca das cucas também.", "Sehr gut! Corta mais um pedaço."]],
    ["enx1", 5, 6, 4, 0, ["Essa casa tem quase duzentos anos.", "E a minha parede nova já rachou.", "É que faltou barro e taipa, tchê."]],
    ["curtidor", 5, 5, 4, 0, ["Couro bom é couro de Estância Velha.", "E esse cheiro?", "Isso é cheiro de dinheiro, meu filho."]],
    ["zoo", 9, -7, 6, 0, ["O leão bocejou pra mim!", "Ele boceja pra todo mundo, Lara.", "Mas pra mim foi com carinho.", "Quem quer ver os elefantes? Bora!"]],
    ["letreiro", 7, 7, 6, 1, ["Bah, que água gelada!", "Gelada nada, tá uns bons dezesseis graus.", "Isso é temperatura de chope, não de mar!", "Então tá perfeita."]],
    ["plataforma", 6, 5, 4, 0, ["Pescou alguma coisa?", "Um resfriado.", "Então volta amanhã que tem mais."]],
    ["letreiroimbe", 6, 6, 5, 1, ["Imbé é mais sossegado que Tramandaí.", "É a mesma areia, Cláudio.", "Mas a cadeira aqui é mais confortável."]],
  ];
  const alvo = ch => { if (ch === "zoo") return window.VSZoo?.pavilhao; const q = D.obras?.[ch] ?? window.VSDetalhesNH?.pontos[ch]; if (q) return q; const s = D.soltos?.[ch]; return s && { c: [s[0], s[1]], n: [s[2], s[3]], w: 10, d: 3 }; };
  const em = (q, u, v) => [q.c[0] + q.n[1] * u + q.n[0] * v, q.c[1] - q.n[0] * u + q.n[1] * v], rodas = [];
  const rua = (x, z) => { const I = window.MTAIlha; return [[0, 0], [1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]].some(([a, e]) => I.road(x + a + I.OX, z + e)); };
  /** Sai do asfalto: em volta do ponto pedido, a vaga mais perto que não seja rua. */
  function vaga({ q, u, f, c }) {
    if (!rua(...c)) return c; let melhor = 1e9, m = null;
    for (let i = -14; i <= 14; i++) for (let j = -8; j <= 10; j++) { const v = f + j * 1.2, p = em(q, u + i * 1.6, q.d / 2 + v), d = Math.hypot(i * 1.6, j * 1.2); if (v > 1.5 && d < melhor && !rua(...p)) { melhor = d; m = p; } }
    return m;
  }
  for (const [ch, f, u, n, sentadas, conversa] of RODAS) {
    const q = alvo(ch); if (!q?.n) continue; const c = em(q, u, q.d / 2 + f), r = { ch, q, u, f, c, n, conversa, y: null, i: 0, prox: 0, foi: -1e9, nome: "Roda de conversa · " + ch };
    const b = { c, n: q.n, w: 3, d: 3 };
    X.novo(r.nome, b, k => {
      const m = vaga(r); if (!m) return;
      const raio = .62 + n * .13 + (sentadas ? .3 : 0), y = k.solo(...m) + .1, L = [], o = obra(k), g = local(o, m[0], m[1], q.n, y), qm = { c: m, n: q.n };
      for (let i = 0; i < n; i++) { const a = i / n * R + .4, s = Math.sin(a), e = Math.cos(a); L.push([s * raio, e * raio, -s, -e, sentadas ? "sit" : "idle"]); if (sentadas) { const cor = lin([0x2f6fb0, 0xd8432f, 0x2f8a4c, 0xe0a52a][i % 4]), t = local(o, ...em(qm, s * (raio + .06), e * (raio + .06)), [-(q.n[1] * s + q.n[0] * e), -(-q.n[0] * s + q.n[1] * e)], y); t.bloco(0, 0, .38, .56, .05, .5, cor); t.bloco(0, -.3, .4, .56, .6, .05, cor); for (const w of [-.27, .27]) { t.bloco(w, 0, 0, .04, .4, .5, lin(0xd5d8da)); t.bloco(w, 0, .6, .05, .04, .5, lin(0xd5d8da)); } } }
      // térmica, cuia no tripé e o pacote de erva
      g.gomo(.12, .05, .07, 0, .07, .3, lin(0x2f6b3a), LISO, 10); g.gomo(.12, .05, .045, .3, .045, .37, lin(0x1c1e20), LISO, 8); g.gomo(-.1, -.04, .03, 0, .055, .07, lin(0x6b4128), LISO, 8); g.gomo(-.1, -.04, .055, .07, .04, .12, lin(0x7a4c2e), LISO, 8); g.bloco(-.02, .2, 0, .14, .2, .08, lin(0x4f9a3c)); o.malha(k.material);
      P.fixar(qm, y - .02, L, k); r.c = m; r.y = y; r.bocas = L.map(l => em(qm, l[0], l[1])); r.alto = sentadas ? 1.05 : 1.62; est.rodas++;
    }, 0, []);
    rodas.push(r); M.limpos.push([c[0], c[1], 3.2]);
  }
  // ---------------------------------------------------------------- conversa e mate
  let d = null, rel = 0, tAnt = 0;
  const OX = () => window.MTAIlha.OX;
  function quadro() {
    const t = performance.now(); rel += Math.min(.05, (t - tAnt) / 1000); tAnt = t; const p = d.player?.pos; if (!p || d.player.vehicle) return;
    for (const r of rodas) {
      if (r.y === null || Math.abs(p.z - r.c[1]) > 14) continue; const l = Math.hypot(p.x - OX() - r.c[0], p.z - r.c[1]); if (l > 13 || Math.abs(p.y - r.y) > 4) continue;
      if (rel < r.prox || rel - r.foi < 45 && r.i === 0) continue; const b = r.bocas[r.i * 2 % r.bocas.length]; d.hud()?.say({ x: b[0] + OX(), y: r.y + r.alto - 1.62, z: b[1] }, r.conversa[r.i], 3.4, "roda" + r.ch); est.falas++; r.prox = rel + 3.7; r.i = (r.i + 1) % r.conversa.length; if (!r.i) r.foi = rel;
    }
  }
  function pontos(p) {
    const l = []; if (!d) return l;
    for (const r of rodas) if (r.y !== null && Math.hypot(p.x - OX() - r.c[0], p.z - r.c[1]) < 6) l.push({ x: r.c[0] + OX(), y: p.y, z: r.c[1], range: 3.4, rise: 3, label: "Entrar na roda de chimarrão", use: () => {
      const w = window.MTACidadeKit.world, b = r.bocas[0], s = w.player ?? d.player; if (rel < (r.mate ?? 0)) { d.hud()?.say({ x: b[0] + OX(), y: r.y + r.alto - 1.62, z: b[1] }, "Calma, Dudu, a térmica tá esquentando!", 2.8, "roda" + r.ch); return; }
      r.mate = rel + 60; est.mates++; s.health = Math.min(100, (s.health ?? 100) + 25); d.hud()?.msg("🧉 Mate amargo e boa conversa · <b>vida +25</b>", 3); d.hud()?.say({ x: b[0] + OX(), y: r.y + r.alto - 1.62, z: b[1] }, ["Senta aí, Dudu! Não mexe na bomba!", "Prosit! Quer dizer… bom mate!", "Conta pra nós: o que vai dar hoje no Dudu News?", "Esse é o nosso repórter!"][est.mates % 4], 3.4, "roda" + r.ch);
    } });
    return l;
  }
  const espera = setInterval(() => { const g = window.__mtaDebug; if (!g?.scene || !g.camera || !window.MTACidadeKit) return; clearInterval(espera); d = g; const antes = g.scene.onBeforeRender; let visto = -1; g.scene.onBeforeRender = function (r, s, cam) { antes?.apply(this, arguments); if (cam !== d.camera || visto === r.info.render.frame) return; visto = r.info.render.frame; if (d.state !== "play") { tAnt = performance.now(); return; } try { quadro(); } catch (e) { est.erro = String(e.stack ?? e).slice(0, 300); } }; }, 300);
  return Object.freeze({ est, rodas, vaga, pontos });
})();
