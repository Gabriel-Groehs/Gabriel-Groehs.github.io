/* Vale dos Sinos GTA — o que fazer no Vale: álbum de cartões-postais e missões com começo e fim em lugares reais.
   Lido por nh-lugares.js (pontos da tecla E) e por nh-mundo.js (quadro). Nada aqui emite som. */
window.VSMissoes = (() => {
  "use strict";
  const D = window.MTAIlhaMarcosDados, I = window.MTAIlha, W = window.MTAIlhaMundo;
  if (!D || !I || !W) return undefined;
  const { OX } = I, O = D.obras, S = D.soltos;
  const dbg = () => window.__mtaDebug, diz = (t, s = 4) => dbg().hud()?.msg(t, s);
  /** Ponto na frente de um marco: do lado da fachada, já fora do prédio. */
  const frente = (ch, f = 6) => { const q = O[ch]; if (q) return [q.c[0] + q.n[0] * (q.d / 2 + f), q.c[1] + q.n[1] * (q.d / 2 + f)]; const s = S[ch]; return s ? [s[0] + s[2] * f, s[1] + s[3] * f] : null; };
  const meio = ch => { const p = D.pontes?.[ch]; if (!p) return null; const e = p.eixo, k = Math.floor(e.length / 4) * 2; return [e[k], e[k + 1]]; };

  // ---------------------------------------------------------------- álbum: um cartão-postal por ponto turístico
  const NH = "Novo Hamburgo", SL = "São Leopoldo", CB = "Campo Bom", IV = "Ivoti", EV = "Estância Velha", TR = "Tramandaí", IM = "Imbé", SP = "Sapucaia do Sul";
  const ZP = window.VSZoo?.pavilhao, ZR = t => { const r = window.VSZoo?.recintos.find(q => q.tipo === t); return r && [r.ver[0], r.ver[1]]; };
  const CARTOES = [
    ["catedral", "Catedral São Luiz Gonzaga", NH], ["maes", "Santuário das Mães", NH], ["reis", "Igreja dos Três Reis Magos", NH], ["ascensao", "Igreja da Ascensão", NH], ["piedade", "Igreja Nossa Senhora da Piedade", NH], ["scheffel", "Fundação Scheffel", NH],
    ["schmitt", "Casa Schmitt-Presser", NH], ["casaartes", "Casa das Artes", NH], ["cultura", "Centro Municipal de Cultura", NH], ["swan", "Swan Tower", NH], ["sapateiro", "Monumento ao Sapateiro", NH], ["fenac", "Fenac", NH], ["fv_lilas", "Universidade Feevale", NH], ["santacatarina", "Colégio Santa Catarina", NH], ["teatro", "Teatro Feevale", NH], ["campus1", "Feevale Câmpus I", NH, O.campus1 && [1966, -921]], ["monimigrante", "Monumento ao Imigrante", NH, [2071, -1621]], ["obeliscosetembro", "Obelisco da Praça 20 de Setembro", NH, [599, -373]], ["coreto", "Coreto da Praça da Bandeira", NH, [1104, -634]], ["pilares", "Pilares pintados do Trensurb", NH, [176, 187]], ["gruposinos", "Grupo Sinos", NH, [-975, 2045]],
    ["matrizsl", "Igreja Matriz Nossa Senhora da Conceição", SL], ["museutrem", "Museu do Trem", SL], ["visconde", "Museu Visconde de São Leopoldo", SL], ["casaimigrante", "Casa do Imigrante", SL], ["imigrante1924", "Monumento do Centenário da Imigração", SL], ["antigasede", "Antiga Sede da Unisinos", SL], ["est", "Faculdades EST", SL], ["slvidro", "Torres da Presidente Roosevelt", SL, O.slvidro && [-1294, 8845]], ["un_a02", "Biblioteca da Unisinos", SL], ["baleia", "Baleia da Unisinos", SL], ["saojose", "Colégio São José", SL, O.saojose && [-389, 8870]], ["julho25", "Ponte 25 de Julho", SL],
    ["largo", "Largo Irmãos Vetter", CB], ["mirante", "Mirante João Arlindo Hilgert", CB], ["cinema", "Cinema Imperial", CB], ["villaella", "Villa Ella", CB], ["cbrodo", "Rodoviária de Campo Bom", CB], ["dino", "Dinossauro-escorregador", CB, [7315.7, -883.9]],
    ["imperador", "Ponte do Imperador", IV], ["enx1", "Museu Cláudio Oscar Becker", IV], ["enx2", "Casa Amarela", IV], ["ivotisp", "Igreja São Pedro Apóstolo", IV], ["belvedere", "Belvedere de Ivoti", IV],
    ["zoo", "Parque Zoológico", SP, ZP && [ZP.c[0], ZP.c[1]]], ["prefsapucaia", "Prefeitura de Sapucaia do Sul", SP], ["igrejasap", "Igreja Nossa Senhora da Conceição", SP],
    ["curtidor", "Monumento ao Curtidor", EV],
    ["portico", "Pórtico de Tramandaí", TR], ["letreiro", "Letreiro Eu ♥ Tramandaí", TR], ["plataforma", "Plataforma Marítima", TR], ["farol", "Farol de Tramandaí", TR], ["iemanja", "Monumento a Iemanjá", TR], ["peixe", "Monumento ao Peixe", TR], ["janela", "Uma Janela para o Futuro", TR],
    ["letreiroimbe", "Letreiro de Imbé", IM], ["ceclimar", "Museu de Ciências Naturais", IM],
  ].map(([k, nome, cidade, pos]) => { const p = pos ?? meio(k) ?? frente(k, 0), q = O[k]; return p && { k, nome, cidade, x: p[0], z: p[1], r: q ? 26 + Math.min(18, q.w / 3) : 34 }; }).filter(Boolean);
  const album = () => { const s = dbg().save; return Array.isArray(s.vsAlbum) ? s.vsAlbum : s.vsAlbum = []; };
  const paga = n => { dbg().world?.addMoney?.(n); dbg().world?.persist?.(); };
  function postal(p) {
    const a = album();
    for (const c of CARTOES) {
      if (a.includes(c.k) || Math.hypot(p.x - OX - c.x, p.z - c.z) > c.r) continue;
      a.push(c.k);
      const daqui = CARTOES.filter(q => q.cidade === c.cidade), tem = daqui.filter(q => a.includes(q.k)).length, todos = CARTOES.filter(q => a.includes(q.k)).length;
      if (todos === CARTOES.length) { paga(5000); dbg().hud()?.big("ÁLBUM DO VALE COMPLETO!", `${todos} cartões-postais · +R$ 5.000`, "", 5); }
      else if (tem === daqui.length && tem > 1) { paga(1000); dbg().hud()?.big(c.cidade.toUpperCase(), `Todos os ${tem} cartões-postais · +R$ 1.000`, "", 4); }
      else { paga(50); diz(`📷 <b>${c.nome}</b> · cartão-postal ${todos} de ${CARTOES.length} · +R$ 50`, 4.5); }
      return;
    }
  }

  // ---------------------------------------------------------------- missões
  // passo: { p: [x, z], r, t: texto } chegar · { trem } andar de trem · { estrelas } · { fuga } · { voo: [x, z] } passar por cima voando
  const ir = (ch, t, f) => ({ p: meio(ch) ?? frente(ch, f), t, r: 13 });
  const OC = (q => q ? [q.x + q.nx * 5, q.z + q.nz * 5] : [404, -66])(window.VSCalcadao?.portas.find(q => /Unidade Oswaldo Cruz/.test(q.nome)));
  const MISSOES = [
    { k: "plantao", nome: "Plantão Dudu News", p: [404, -66], paga: 500, folga: 1.5, fala: "Três notícias, um repórter só. Corre que o jornal fecha daqui a pouco!", fim: "Manchete garantida!",
      passos: [ir("catedral", "Cubra a missa na <b>Catedral São Luiz</b>"), ir("ascensao", "Dizem que tem um gato na torre da <b>Ascensão</b>. Confira"), ir("scheffel", "Entreviste os visitantes da <b>Fundação Scheffel</b>")] },
    ...(window.VSDetalhesNH ? [{ k: "capa", nome: "Fecha a capa!", p: [-980, 2056], paga: 1100, folga: 1.5, fala: "Dudu, a capa está em branco! Me traz três histórias e volta voando para a redação.", fim: "Edição fechada. Segura essa manchete!",
      passos: [{ p: [1100, -639], t: "Ouça a bandinha no <b>coreto da Praça da Bandeira</b>", r: 14 }, { p: [595, -381], t: "Fotografe o obelisco da <b>Praça 20 de Setembro</b>", r: 14 }, { p: [2074, -1633], t: "Leia a placa em alemão do <b>Monumento ao Imigrante</b>", r: 14 }, { p: [-980, 2056], t: "Volte à <b>redação do Jornal NH</b> e feche a edição", r: 14 }] }] : []),
    { k: "calcado", nome: "Sapato na chaminé", p: frente("sapateiro", 9), paga: 800, folga: 1.35, fala: "Encomenda de sapato para Campo Bom. Busca na Fenac e não amassa a caixa!", fim: "Entrega feita. Serviu direitinho!",
      passos: [ir("fenac", "Pegue as caixas de sapato na <b>Fenac</b>"), ir("mirante", "Entregue em <b>Campo Bom</b>, ao pé do mirante da antiga fábrica Vetter")] },
    { k: "trem", nome: "O trem não espera", p: null, paga: 400, fala: "Vai de trem até São Leopoldo e visita a primeira estação do estado.", fim: "Do trem novo ao trem velho!",
      passos: [{ trem: true, t: "Suba à plataforma e <b>embarque no Trensurb</b>" }, ir("museutrem", "Desça em São Leopoldo e vá ao <b>Museu do Trem</b>")] },
    { k: "carona", nome: "Carona para o Kerb", p: frente("swan", 9), paga: 1000, folga: 1.3, fala: "O baile de Kerb em Ivoti já começou e a banda está no teu carro!", fim: "Chegou a banda. Começa o baile!",
      passos: [ir("ivotisp", "Leve a banda até a <b>Igreja São Pedro Apóstolo</b>, em Ivoti"), ir("imperador", "Última parada: atravesse a <b>Ponte do Imperador</b>")] },
    { k: "fuga", nome: "Confusão em Hamburgo Velho", p: frente("schmitt", 7), paga: 1200, fala: "Alguém tem que distrair a Brigada. Esse alguém é tu.", fim: "Sumiu na neblina. Que sossego!",
      passos: [{ estrelas: 2, t: "Chame a atenção da polícia: <b>2 estrelas</b>" }, { fuga: true, t: "Agora <b>despiste a polícia</b>" }] },
    { k: "voo", nome: "Vale visto de cima", p: frente("maes", 10), paga: 1000, fala: "Falta uma foto aérea para o calendário. Pega um helicóptero e passa por cima de tudo.", fim: "O calendário ficou tri!",
      passos: [{ voo: frente("maes", 0), t: "Voe por cima do <b>Santuário das Mães</b>" }, { voo: frente("mirante", 0), t: "Voe por cima do <b>Mirante de Campo Bom</b>" }, { voo: meio("julho25"), t: "Voe por cima da <b>Ponte 25 de Julho</b>, em São Leopoldo" }] },
    { k: "imigracao", nome: "Caminho da imigração", p: frente("casaimigrante", 8), paga: 700, folga: 1.4, fala: "Refaz o caminho de 1824, da Feitoria até o Centro. Hoje tem asfalto, não reclama.", fim: "Duzentos anos em poucos minutos!",
      passos: [ir("imigrante1924", "Vá ao <b>Monumento do Centenário da Imigração</b>, na beira do rio"), ir("visconde", "Siga para o <b>Museu Visconde de São Leopoldo</b>"), ir("matrizsl", "Termine na <b>Igreja Matriz</b>")] },
    { k: "praia", nome: "Férias em Tramandaí", p: frente("antigasede", 9), paga: 1500, folga: 1.45, fala: "Enche o isopor e pega a estrada! Passando São Leopoldo tem um túnel, e do outro lado é praia.", fim: "Pé na areia, picolé na mão!",
      passos: [ir("portico", "Atravesse o <b>Túnel do Litoral</b> e passe pelo <b>Pórtico de Tramandaí</b>"), ir("letreiro", "Tire a foto no letreiro <b>Eu ♥ Tramandaí</b>"), ir("letreiroimbe", "Cruze a ponte e dê um alô em <b>Imbé</b>")] },
    { k: "tainha", nome: "O boto avisou", p: frente("peixe", 9), paga: 900, folga: 1.6, fala: "O boto mostrou a tainha e eu quero isso no jornal antes do almoço!", fim: "Tainha na brasa e manchete na capa!",
      passos: [ir("iemanja", "Peça a bênção de <b>Iemanjá</b>"), ir("plataforma", "Ande até a ponta da <b>Plataforma Marítima</b> e fale com os pescadores", 6), ir("janela", "Feche a reportagem na <b>Janela para o Futuro</b>")] },
    ...(ZP ? [{ k: "bicho", nome: "Plantão animal", p: frente("un_a02", 9), paga: 900, folga: 1.6, fala: "Dudu, dizem que o leão do zoológico aprendeu a dar entrevista. Vai lá e me traz a exclusiva!", fim: "O leão não falou nada, mas a foto ficou linda!",
      passos: [{ p: [ZP.c[0] + ZP.n[0] * 9, ZP.c[1] + ZP.n[1] * 9], t: "Vá ao <b>Parque Zoológico</b>, em Sapucaia do Sul", r: 14 }, { p: ZR("felinos"), t: "Chegue perto do recinto dos <b>leões</b>", r: 9 }, { p: ZR("elefantes"), t: "Ouça o outro lado: os <b>elefantes</b>", r: 9 }] }] : []),
    { k: "pombas", nome: "A greve das pombas", p: [430, -20], paga: 700, folga: 1.6, fala: "As pombas da praça pararam de comer pipoca. Descobre o que houve antes que vire crise!", fim: "Era só regime. As pombas voltaram ao pastel!",
      passos: [{ p: [404, -66], t: "Pergunte nas <b>bancas da Praça do Imigrante</b>", r: 13 }, { p: OC, t: "Ouça a turma na frente da <b>Escola Oswaldo Cruz</b>", r: 13 }, ir("abril200", "Uma vizinha viu tudo da <b>Rua Cinco de Abril, 200</b>"), ir("catedral", "Olhe a escadaria da <b>Catedral</b>")] },
    { k: "aula", nome: "Merenda atrasada", p: frente("faccentro", 8), paga: 900, folga: 1.45, fala: "Quatro escolas sem merenda e um porta-malas cheio de cuca. Vai, Dudu!", fim: "Ninguém ficou sem cuca. Nota dez!",
      passos: [ir("santacatarina", "Entregue no <b>Colégio Santa Catarina</b>, em Hamburgo Velho"), ir("fv_lilas", "Entregue na <b>Feevale</b>"), ir("un_a02", "Última caixa: <b>Biblioteca da Unisinos</b>, em São Leopoldo")] },
    { k: "doutor", nome: "O doutor perdeu o trem", p: frente("regina", 16), paga: 800, folga: 1.35, fala: "O doutor tem plantão em Sapucaia e perdeu o Trensurb. Leva ele, e sem balançar!", fim: "Plantão garantido. O doutor só ficou meio verde!",
      passos: [ir("bourbon", "Passe no <b>Bourbon</b>: o doutor esqueceu o café"), ir("igrejasap", "Leve o doutor até a praça de <b>Sapucaia do Sul</b>")] },
    { k: "cinco", nome: "Volta das seis cidades", p: [2352, -300], paga: 5000, folga: 1, fala: "Seis cidades, um tanque só. De carro ou de helicóptero, quem faz no tempo vira lenda.", fim: "Lenda do Vale!",
      passos: [ir("mirante", "<b>Campo Bom</b>: passe pelo mirante"), ir("ivotisp", "<b>Ivoti</b>: passe pela Igreja São Pedro"), ir("curtidor", "<b>Estância Velha</b>: passe pelo Monumento ao Curtidor"), ir("prefsapucaia", "<b>Sapucaia do Sul</b>: passe pela Prefeitura"), ir("matrizsl", "<b>São Leopoldo</b>: passe pela Igreja Matriz"), ir("catedral", "<b>Novo Hamburgo</b>: chegue à Catedral")] },
  ];
  { const e = window.MTACidadeNH?.ESTACOES?.find(q => /Novo Hamburgo/i.test(q.nome)), t = MISSOES.find(m => m.k === "trem"); if (e) { const c = window.MTACidadeNH.noTrilho(e.s, 18); t.p = [c.x, c.z]; } }
  const lista = MISSOES.filter(m => m.p && m.passos.every(s => !("p" in s) && !("voo" in s) || (s.p ?? s.voo)));
  // o começo da missão precisa ser um lugar em que dá para parar: encosta na rua mais próxima
  for (const m of lista) { const c = I.chegadaEm?.({ nome: "", x: m.p[0] + OX, z: m.p[1] }, false); if (c && Math.hypot(c[0] - OX - m.p[0], c[1] - m.p[1]) < 60) m.p = [c[0] - OX, c[1]]; }
  for (const m of lista) for (const s of m.passos) if (s.p) { const c = I.chegadaEm?.({ nome: "", x: s.p[0] + OX, z: s.p[1] }, true); if (c && Math.hypot(c[0] - OX - s.p[0], c[1] - s.p[1]) < 60) s.p = [c[0] - OX, c[1]]; }
  for (const m of lista) W.lugares.push({ id: "vs-m-" + m.k, label: "Missão · " + m.nome, icon: "★", x: m.p[0] + OX, z: m.p[1], color: "#8fe08a", size: 5, edge: false, arrival: 14 });

  let ativa = null, passo = 0, limite = 0, relogio = 0;
  const feitas = () => { const s = dbg().save; return Array.isArray(s.vsMissoes) ? s.vsMissoes : s.vsMissoes = []; };
  const alvo = () => { const s = ativa?.passos[passo]; return s && (s.p ?? s.voo) || null; };
  function gps() {
    const a = alvo(), d = dbg(), w = d.save.wp;
    if (a) { if (!w || Math.hypot(w.x - OX - a[0], w.z - a[1]) > 40) d.setWaypointAt(a[0] + OX, a[1]); }
    else if (w) d.setWaypointAt(w.x, w.z, w.id ? { id: w.id } : null);
  }
  function comecar(m) {
    ativa = m; passo = 0; relogio = 0;
    if (m.folga) { // tempo pelo caminho de verdade: média de 50 km/h na cidade a 90 km/h nas rotas longas, com a folga da missão e 25 s por parada
      let km = 0, de = { x: m.p[0] + OX, z: m.p[1] };
      for (const s of m.passos) { const para = { x: s.p[0] + OX, z: s.p[1] }, r = W.rota(de, para).points; for (let i = 1; i < r.length; i++) km += Math.hypot(r[i].x - r[i - 1].x, r[i].z - r[i - 1].z); de = para; }
      limite = Math.round((km / Math.min(25, 13 + km / 1500) * m.folga + 25 * m.passos.length) / 10) * 10;
    } else limite = 0;
    dbg().hud()?.big(m.nome.toUpperCase(), "R$ " + m.paga.toLocaleString("pt-BR"), "", 3); diz(m.fala, 5.5);
    gps(); painel();
  }
  function encerrar(venceu, motivo = "") {
    const m = ativa; if (!m) return;
    ativa = null; painel(); { const w = dbg().save.wp; if (w) dbg().setWaypointAt(w.x, w.z, w.id ? { id: w.id } : null); }
    if (!venceu) return diz(`<b>Missão encerrada.</b> ${motivo}`, 4);
    const f = feitas(), nova = !f.includes(m.k), v = nova ? m.paga : Math.round(m.paga / 4);
    if (nova) f.push(m.k);
    paga(v); dbg().hud()?.big("MISSÃO CUMPRIDA!", `${m.fim} · +R$ ${v.toLocaleString("pt-BR")}`, "", 4.5);
    if (nova && f.length === lista.length) setTimeout(() => { paga(5000); dbg().hud()?.big("DONO DO VALE!", "Todas as missões cumpridas · +R$ 5.000", "", 5); }, 5200);
  }
  function andar(dt) {
    const d = dbg(), p = d.player, s = ativa.passos[passo];
    if (p.mode === "dead" || p.mode === "busted" || p.pos.x < 1e4) return encerrar(false, p.mode === "dead" ? "Você foi parar no hospital." : "Você foi preso.");
    relogio += dt;
    if (limite && relogio > limite) return encerrar(false, "O tempo acabou.");
    const perto = q => Math.hypot(p.pos.x - OX - q[0], p.pos.z - q[1]);
    const ok = s.trem ? !!window.MTACidadeNH?.viagem : s.estrelas ? d.police.level >= s.estrelas : s.fuga ? d.police.level === 0 : s.voo ? perto(s.voo) < 90 && p.pos.y > I.height(p.pos.x, p.pos.z) + 25 : perto(s.p) < s.r;
    if (!ok) return;
    if (++passo >= ativa.passos.length) return encerrar(true);
    diz(ativa.passos[passo].t, 5); gps();
  }

  // ---------------------------------------------------------------- painel da missão e coluna de luz no lugar
  let caixa = null, texto = "";
  function painel() {
    if (!caixa) { caixa = document.createElement("div"); caixa.id = "vs-missao"; caixa.setAttribute("role", "status"); caixa.style.cssText = "position:fixed;left:50%;top:64px;transform:translateX(-50%);max-width:min(560px,86vw);padding:8px 16px;border-radius:8px;background:rgba(14,24,40,.78);color:#fff6e0;font:600 16px/1.35 \"Barlow Condensed\",\"Arial Narrow\",sans-serif;text-align:center;pointer-events:none;z-index:6"; document.body.append(caixa); }
    const d = dbg(), ve = ativa && d.state === "play"; caixa.hidden = !ve; caixa.style.display = ve ? "" : "none";
    if (!ve) return;
    const a = alvo(), p = d.player.pos, m = a ? Math.hypot(p.x - OX - a[0], p.z - a[1]) : 0, r = Math.max(0, Math.ceil(limite - relogio));
    const t = `${ativa.passos[passo].t}<br><span style="font-size:13px;opacity:.85">${ativa.nome} · ${passo + 1} de ${ativa.passos.length}${a ? " · " + (m > 950 ? (m / 1000).toFixed(1).replace(".", ",") + " km" : Math.round(m / 10) * 10 + " m") : ""}${limite ? " · " + Math.floor(r / 60) + ":" + String(r % 60).padStart(2, "0") : ""} · Backspace desiste</span>`;
    if (t !== texto) caixa.innerHTML = texto = t;
  }
  addEventListener("keydown", e => { if (e.code === "Backspace" && ativa && dbg().state === "play" && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName ?? "")) { e.preventDefault(); encerrar(false, "Você desistiu."); } });
  let colunas = null;
  function luz(p, agora) {
    const T = dbg().T3;
    if (!colunas) {
      const g = new T.Cylinder(1.7, 1.7, 5, 24, 1, true), anel = new T.Torus(1.9, .09, 6, 28); anel.rotateX(Math.PI / 2);
      colunas = [0x7fe08a, 0xffc94d].map(cor => { const c = new T.Group(), a = new T.Mesh(g, new T.BasicMaterial({ color: cor, transparent: true, opacity: .2, side: 2, depthWrite: false })), b = new T.Mesh(anel, new T.BasicMaterial({ color: cor })); a.position.y = 2.5; b.position.y = .14; c.add(a, b); c.visible = false; c.name = "missao"; dbg().scene.add(c); return c; });
    }
    const onde = (c, q, esc = 1) => { c.visible = !!q; if (q) { const y = I.height(q[0] + OX, q[1]); c.position.set(q[0] + OX, y, q[1]); const s = esc * (1 + Math.sin(agora * 3) * .05); c.scale.set(s, 1, s); } };
    let m = null, md = 320; if (!ativa) for (const q of lista) { const l = Math.hypot(p.x - OX - q.p[0], p.z - q.p[1]); if (l < md) { md = l; m = q; } }
    onde(colunas[0], m?.p); const s = ativa?.passos[passo]; onde(colunas[1], s?.p && Math.hypot(p.x - OX - s.p[0], p.z - s.p[1]) < 420 ? s.p : null, 2.4);
  }

  // ---------------------------------------------------------------- ganchos
  /** Ponto da tecla E no começo de cada missão. */
  function pontos(p) {
    if (ativa) return [];
    return lista.filter(m => Math.hypot(p.x - OX - m.p[0], p.z - m.p[1]) < 30).map(m => ({ x: m.p[0] + OX, y: I.height(m.p[0] + OX, m.p[1]), z: m.p[1], range: 3.2, rise: 3, label: `Missão · ${m.nome} · R$ ${m.paga.toLocaleString("pt-BR")}`, use: () => comecar(m) }));
  }
  let antes = 0, conta = 0;
  function quadro(d) {
    const agora = performance.now() / 1000, dt = Math.min(.25, agora - (antes || agora)); antes = agora;
    if (d.state !== "play") { if (caixa && !caixa.hidden) painel(); return; }
    if (d.player.pos.x < 1e4 && !ativa) return;
    luz(d.player.pos, agora);
    if (ativa) andar(dt);
    if (++conta % 12) return;
    painel(); if (!window.MTAIlhaLugares?.dentro) postal(d.player.pos);
  }
  return Object.freeze({ lista, CARTOES, pontos, quadro, comecar, encerrar, get ativa() { return ativa && { k: ativa.k, passo, limite, relogio }; } });
})();
