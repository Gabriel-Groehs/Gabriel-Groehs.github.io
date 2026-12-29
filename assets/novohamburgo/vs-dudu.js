/* Vale dos Sinos GTA — o Dudu News é famoso na cidade.
   · fãs correm atrás dele pedindo autógrafo e foto (tecla E para dar);
   · moradores trazem pautas: ele vai até o lugar marcado no GPS e entra no ar com a tecla N (Plantão Dudu News);
   · figuras da rua que dançam na calçada;
   · gente de stand-up paddle e pescadores nos arroios.
   Pouca gente por vez, criada perto de quem joga e reaproveitada. Tudo em texto: nada de voz nem de música. */
window.VSDudu = (() => {
  "use strict";
  const D = window.MTAIlhaMarcosDados, est = { fas: 0, autografos: 0, plantoes: 0, dancarinos: 0, remadores: 0, pescadores: 0, erro: "" };
  const F = {
    chega: ["Ai, Dudu News!", "Ó o Dudu News, gente!", "Dudu News! Dudu News!", "Espera, Dudu!", "É ele! É o Dudu News!", "Ai, meu Deus, é o Dudu!", "Dudu, olha pra cá!", "Mein Gott, é o Dudu News!"],
    pede: ["Me dá um autógrafo, Dudu?", "Assina aqui na minha camiseta!", "Oi, Dudu! Tira uma foto comigo?", "Autógrafo pra minha mãe, Dudu!", "Dudu, eu vejo o Dudu News todo dia!", "Uma selfie, só uma!"],
    ganhou: ["Aaai, obrigada, Dudu!", "Vou emoldurar!", "Tu é tri querido, Dudu!", "Minhas amigas não vão acreditar!", "Danke schön, Dudu!", "Ai, vou desmaiar!"],
    ignorou: ["Volta aqui, Dudu!", "Dudu, não foge!", "Só um autógrafo, homem!", "Corre, gurias, ele tá fugindo!"],
    pauta: ["Oi, Dudu! Tenho uma reportagem pra ti!", "Dudu, tu não sabe o que aconteceu!", "Dudu News, essa é exclusiva!", "Dudu, põe isso no ar!"],
    danca: ["Solta o som, Dudu!", "Ninguém dança como eu, tchê!", "Olha o passinho!", "Eu já dancei no Baile do Chopp!", "Ein, zwei, drei… gira!", "Hoje a calçada é minha pista!", "Dudu, me põe no Dudu News!"],
    moeda: ["Deus te abençoe, Dudu! Agora aguenta o passinho!", "Danke, danke! Essa dança é pra ti!", "Tu é gente boa, Dudu!"],
    rema: ["Bah, que passeio!", "O Luiz Rau nunca foi tão tri!", "Cuidado com a onda!", "Isso sim é qualidade de vida!", "Alles gut por aqui!"],
    pesca: ["Aqui já saiu uma jundiá deste tamanho!", "Silêncio, que ele belisca.", "Peguei um tênis. Número 42!", "Ruhig, ruhig… lá vem!", "Lambari, traíra e muita paciência."],
    bordao: ["Dudu News no ar!", "Se aconteceu no Vale, o Dudu conta!", "Plantão urgente, segura o xis!", "É notícia, é Dudu News!", "Exclusivo, direto da calçada!"],
    manchete: ["Trem chega no horário e passageiros se assustam", "Pomba rouba pastel em plena praça", "Vizinhos disputam quem faz a melhor cuca", "Calor derrete chocolate na vitrine", "Fila do xis dobra a esquina", "Capivara é vista passeando na beira do arroio", "Remadores tomam conta do Arroio Luiz Rau", "Frio de renguear cusco pega todo mundo de bermuda", "Sapato gigante chama atenção dos turistas", "Chimarrão coletivo reúne o quarteirão inteiro", "Gurizada bate recorde de embaixadinhas", "Baile do chopp vai até o sol raiar", "Elefante espirra e molha a primeira fila no zoológico", "Baleia da Unisinos ganha cachecol no inverno", "Trem para Esteio vira ponto de encontro de cuca e chimarrão", "Babuíno rouba boné e devolve com autógrafo", "Pombas da Praça do Imigrante encerram a greve", "Túnel do Litoral tem eco e já virou karaokê", "Noivo se perde entre a igreja e a lancheria", "Aluno entrega trabalho no prazo e turma aplaude de pé", "Roda de chimarrão completa doze horas sem trocar a erva", "Bandinha do coreto toca a mesma música por três horas", "Pilar do Trensurb ganha pintura e pede autógrafo", "Turista tenta apontar o obelisco como se fosse lápis", "Dinossauro de Campo Bom vence eleição de mais simpático", "Rodoviária azul combina com ônibus que chegou no horário", "Capa do jornal fecha cinco minutos antes e editor desmaia"],
  };
  const um = l => l[Math.floor(Math.random() * l.length)], hyp = Math.hypot;
  let d = null, T = null, K = null, OX = 0, relogio = 0, tAnt = 0, passos = [], elenco = [], pauta = null, proxFa = 14, proxRua = 6, proxAgua = 2, noAr = 0;
  const dudu = () => d.player && (K.save.char ?? "dudunews") === "dudunews";
  const fala = (a, t, s = 2.6) => d.hud()?.say(a.pos, t, s);
  const livre = (x, z, y) => !d.col.pointBlocked(x, z, y + .9);
  const chao = (x, z, y) => window.MTAIlha.height(x, z, y + 1);

  // ---------------------------------------------------------------- elenco
  const vagos = { m: [], f: [], fa: [], fam: [], rua: [] };
  // fãs: as mulheres prontas do Manezinho (malha com textura e esqueleto), uma de cada vez para não repetir na mesma turma
  const FAS = [{ s: 0 }, { s: 1, jog: true }, { s: 3, dress: true }, { s: 7 }, { s: 5, jog: true }, { s: 4 }, { s: 0, old: true }, { s: 2 }, { s: 9, dress: true }, { s: 1 }];
  function osso(r, lado, parte) { let m = null; const n = { braco: /^(upperarm_|UpperArm_)|^(Left|Right)Arm$/, ante: /^(lowerarm_|forearm_|LowerArm_)|^(Left|Right)ForeArm$/, mao: /^(hand_|Hand_)|^(Left|Right)Hand$/ }[parte]; r.traverse(o => { if (!m && n.test(o.name) && !/prox/.test(o.name) && (lado === "R" ? /_r$|_R$|^Right/ : /_l$|_L$|^Left/).test(o.name)) m = o; }); return m; }
  let q1, q2, q3, v1, v2, v3;
  /** Gira o osso até o filho apontar para a direção pedida (x lateral, y cima, z frente, no corpo da pessoa). */
  function aponta(o, filho, giro, x, y, z, peso) {
    if (!o || !filho) return; if (!q1) { const Q = o.quaternion.constructor; q1 = new Q(); q2 = new Q(); q3 = new Q(); v1 = new T.Vector3(); v2 = new T.Vector3(); v3 = new T.Vector3(); }
    o.updateWorldMatrix(true, false); filho.updateWorldMatrix(false, false); o.getWorldPosition(v1); filho.getWorldPosition(v2); v2.sub(v1).normalize(); const c = Math.cos(giro), s = Math.sin(giro); v3.set(-x * c + z * s, y, x * s + z * c).normalize();
    q1.setFromUnitVectors(v2, v3); o.getWorldQuaternion(q2); q1.multiply(q2); o.parent.getWorldQuaternion(q2); q2.invert().multiply(q1); o.quaternion.slerp(q2, peso); o.updateWorldMatrix(false, true);
  }
  function bracos(a) { const r = a.g.actorVisual; if (!r) return null; if (a.br?.r !== r) { a.br = { r }; for (const l of ["L", "R"]) a.br[l] = [osso(r, l, "braco"), osso(r, l, "ante"), osso(r, l, "mao")]; } return a.br.R[0] && a.br.R[1] ? a.br : null; }
  /** Braço de um lado: direção do braço e do antebraço. */
  function braco(a, l, A, B, peso = 1) { const b = bracos(a), s = l === "R" ? 1 : -1; if (!b) return false; const [o, e, m] = b[l]; aponta(o, e, a.giro, A[0] * s, A[1], A[2], peso); if (m) aponta(e, m, a.giro, B[0] * s, B[1], B[2], peso); return true; }
  /** Caderninho ou celular, preso na mão esquerda. */
  function objeto(a, tipo) {
    if (a.obj) { a.obj.visible = !!tipo; if (!tipo) return; } if (!tipo) return; const b = bracos(a); if (!b?.L[2]) return;
    if (!a.obj) { const g = new T.Group(), p = (w, h, e, x, y, z, cor, r = .7) => { const m = new T.Mesh(new T.Box(w, h, e), new T.StandardMaterial({ color: cor, roughness: r })); m.position.set(x, y, z); g.add(m); }; if (tipo === "celular") { p(.078, .16, .012, 0, .06, 0, um([0x17191d, 0xd98bb0, 0xf1f1ee]), .3); p(.07, .148, .002, 0, .06, -.0072, 0x9fd3f2, .2); } else { p(.15, .012, .2, 0, 0, .06, um([0xc2304a, 0x2f6fae, 0x3f8f5a])); p(.14, .01, .19, 0, .01, .06, 0xf7f3e6); } d.scene.add(g); a.obj = g; }
    b.L[2].getWorldPosition(v1); a.obj.position.copy(v1); a.obj.position.y += .03; a.obj.rotation.set(0, a.giro, 0); a.obj.position.x += Math.sin(a.giro) * .05; a.obj.position.z += Math.cos(a.giro) * .05;
  }
  function ator(sexo, op = {}) {
    const fila = op.papel === "fa" ? sexo === "f" ? "fa" : "fam" : op.papel === "rua" ? "rua" : sexo; let g = fila === "fa" ? vagos.fa.length > 5 || (ator.f ?? 0) >= FAS.length ? vagos.fa.shift() : null : vagos[sexo].pop();
    if (!g && fila === "fa") { const q = FAS[(ator.f = (ator.f ?? 0) + 1) % FAS.length]; g = K.makePerson(8200 + q.s + ator.f * 30, { female: true, jog: !!q.jog, old: !!q.old, dress: !!q.dress, hat: null }); d.scene.add(g.root); }
    if (!g && (fila === "fam" || fila === "rua")) { ator.h = (ator.h ?? 0) + 1; g = K.makePerson(8603 + ator.h * 7 + (fila === "rua" ? [0, 6, 4] : [1, 2, 4, 3])[ator.h % (fila === "rua" ? 3 : 4)], { female: false, dress: false, hat: null, shirt: op.camisa }); d.scene.add(g.root); }
    if (!g) { const k = 8200 + (ator.n = (ator.n ?? 0) + 1) * 53; g = K.makePerson(k, { prop: true, female: sexo === "f", shirt: op.camisa ?? [0xd9487a, 0x3f6f8f, 0xf0c64a, 0xffffff, 0x7a4e8a, 0x2f8f6a][k % 6] }); d.scene.add(g.root); }
    g.root.visible = true; g.root.rotation.set(0, 0, 0);
    const a = { g, sexo, fila, pos: g.root.position, giro: 0, t: 0, falaT: 1, ...op }; elenco.push(a); return a;
  }
  function dispensa(a) { a.g.root.visible = false; if (a.extra) { d.scene.remove(a.extra); a.extra.traverse(o => o.geometry?.dispose()); } if (a.obj) { d.scene.remove(a.obj); a.obj.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); } vagos[a.fila].push(a.g); elenco.splice(elenco.indexOf(a), 1); }
  /** Lugar de calçada: onde já anda um pedestre, entre r0 e r1 metros. */
  function calcada(r0, r1) { const p = d.player.pos, l = (d.traffic?.peds ?? []).filter(q => q.state === "walk" && q.pos && (hyp(q.pos.x - p.x, q.pos.z - p.z) - r0) * (hyp(q.pos.x - p.x, q.pos.z - p.z) - r1) < 0); return l.length ? um(l).pos : null; }
  function vira(a, alvo, dt, v = 8) { a.giro += Math.atan2(Math.sin(alvo - a.giro), Math.cos(alvo - a.giro)) * Math.min(1, dt * v); a.g.root.rotation.y = a.giro; }
  function vai(a, x, z, v, dt) {
    const dx = x - a.pos.x, dz = z - a.pos.z, l = hyp(dx, dz) || 1, k = Math.min(l, v * dt); let nx = a.pos.x + dx / l * k, nz = a.pos.z + dz / l * k;
    if (!livre(nx + dx / l * .3, nz + dz / l * .3, a.pos.y)) { const g = a.lado ??= Math.random() < .5 ? 1 : -1, sx = a.pos.x - dz / l * k * g, sz = a.pos.z + dx / l * k * g; if (livre(sx, sz, a.pos.y)) { nx = sx; nz = sz; } else { a.lado = -g; nx = a.pos.x; nz = a.pos.z; } }
    const y = chao(nx, nz, a.pos.y); a.pos.set(nx, a.pos.y + (y - a.pos.y) * Math.min(1, dt * 12), nz); vira(a, Math.atan2(dx, dz), dt); a.g.pose(dt, { mode: v > 3 ? "run" : "walk", speed: v });
  }

  // ---------------------------------------------------------------- fãs e pautas
  function chamarFas() {
    const p = d.player.pos, n = 1 + Math.floor(Math.random() * 3), tr = passos.find(q => hyp(q[0] - p.x, q[1] - p.z) > 16 && hyp(q[0] - p.x, q[1] - p.z) < 34), c = tr ? { x: tr[0], z: tr[1], y: tr[2] } : calcada(12, 38); if (!c) return false;
    const traz = !pauta && Math.random() < .34;
    for (let i = 0; i < n; i++) { const a = ator(i === 0 && traz && Math.random() < .5 ? "m" : "f", { papel: "fa", est: "corre", pauta: i === 0 && traz, atraso: i * .7, vel: 4.6 + Math.random() * 1.6, ang: i * 2.1 }); const x = c.x + (i - 1) * .9, z = c.z + (i & 1 ? .8 : -.5); a.pos.set(x, chao(x, z, c.y), z); a.falaT = .3 + i * .9; }
    est.fas += n; return true;
  }
  function fa(a, dt) {
    const p = d.player.pos, l = hyp(p.x - a.pos.x, p.z - a.pos.z), foge = hyp(d.player.vel.x, d.player.vel.z) > 2.2, pe = d.player.mode === "foot"; a.t += dt; a.falaT -= dt; a.g.setVisualDistance?.(l);
    if (a.est === "corre") {
      if (a.falaT < 0) { fala(a, um(a.t > 9 ? F.ignorou : F.chega)); a.falaT = 3.2 + Math.random() * 2.5; }
      if (a.atraso > 0) { a.atraso -= dt; a.g.pose(dt, { mode: "idle", speed: 0 }); return; }
      if (l > 60 || a.t > 45 || Math.abs(p.y - a.pos.y) > 9 || !pe && a.t > 14) { dispensa(a); return; }
      if (l < 2 + (a.ang % 1) * .5 && Math.abs(p.y - a.pos.y) < 1.5) { a.est = "pede"; a.t = 0; a.falaT = 0; return; }
      // de longe segue os passos do Dudu, que já contornam os prédios; de perto vai direto
      let x = p.x + Math.cos(a.ang) * 1.3, z = p.z + Math.sin(a.ang) * 1.3; if (l > 9) { let m = 1e9, k = -1; passos.forEach((q, i) => { const e = hyp(q[0] - a.pos.x, q[1] - a.pos.z); if (e < m) { m = e; k = i; } }); if (k >= 0 && m < 14) { const q = passos[Math.max(0, k - 2)]; x = q[0]; z = q[1]; } }
      vai(a, x, z, a.vel, dt); if (l < 26) braco(a, "R", [.35, .9, .25], [.25 + Math.sin(a.t * 9 + a.ang) * .5, .95, .1], .9);      // corre abanando
    } else if (a.est === "pede") {
      vira(a, Math.atan2(p.x - a.pos.x, p.z - a.pos.z), dt); a.g.pose(dt, { mode: "idle", speed: 0 }); acena(a, a.t); if (!a.pauta) objeto(a, a.tipo ??= Math.random() < .5 ? "celular" : "caderno"); if (a.falaT < 0) { fala(a, um(a.pauta ? F.pauta : F.pede), 3); a.falaT = 4.5; }
      if (l > 3.4 || foge && l > 2.6) { a.est = "corre"; a.t = Math.min(a.t, 10); } if (a.t > 26) { a.est = "vai"; a.t = 0; }
    } else if (a.est === "feliz") {
      a.g.pose(dt, { mode: "idle", speed: 0 }); const h = Math.abs(Math.sin(a.t * 7)) * .32; a.pos.y = a.y0 + h; objeto(a, null); for (const s of ["L", "R"]) braco(a, s, [.3, .95, .12], [.12 + Math.sin(a.t * 11) * .22, 1, .05]); for (const s of ["L", "R"]) { const o = a.g.parts?.["sh" + s]; if (o) o.rotation.x = -2.7 + Math.sin(a.t * 9) * .3; } if (a.t > 2.2) { a.pos.y = a.y0; a.est = "vai"; a.t = 0; }
    } else { const x = a.pos.x + (a.pos.x - p.x) / (l || 1) * 4, z = a.pos.z + (a.pos.z - p.z) / (l || 1) * 4; vai(a, x, z, 1.7, dt); if (l > 26 || a.t > 16) dispensa(a); }
  }
  function acena(a, t) {
    if (bracos(a)) {      // direita acena; esquerda estende o caderno ou ergue o celular
      const p = Math.min(1, t * 3), w = Math.sin(t * 8.5) * .42, pausa = t % 7 > 4.6; pausa ? braco(a, "R", [.32, -.8, .45], [-.1, .35, .9], p * .9) : braco(a, "R", [.62, .5, .3], [.12 + w, 1, .16], p);
      a.tipo === "celular" ? braco(a, "L", [.12, -.12, .95], [-.05, .62, .75], p) : a.pauta ? braco(a, "L", [.35, -.85, .35], [-.2, .25 + Math.sin(t * 5) * .2, .9], p) : braco(a, "L", [.12, -.62, .7], [-.05, .18, 1], p); return;
    }
    const o = a.g.parts; if (!o?.shR) return; o.shR.rotation.x = -2.3; o.shR.rotation.z = -.2 + Math.sin(t * 8) * .35; if (o.elR) o.elR.rotation.x = -.5; }
  function autografo(a) {
    const s = K.save; s.autografos = (s.autografos ?? 0) + 1; est.autografos++; a.est = "feliz"; a.t = 0; a.y0 = a.pos.y; fala(a, um(F.ganhou), 3); let extra = "";
    if (s.autografos % 10 === 0) { s.money += 150; extra = " · patrocínio de <b>R$ 150</b>!"; } d.hud()?.msg("Autógrafo <b>nº " + s.autografos + "</b> do Dudu News" + extra, 2.6); K.persist?.();
  }
  function ouvir(a) {
    const p = d.player.pos, l = (window.MTAIlhaMarcos?.lista ?? []).filter(q => q.nome && /^[A-ZÁÉÍÓÚÂÊÔÃÕ]/.test(q.nome) && !/arroio|trensurb|adereço/i.test(q.nome)).map(q => [hyp(q.x + OX - p.x, q.z - p.z), q]).filter(q => q[0] > 160 && q[0] < 1500), q = l.length ? um(l)[1] : null; a.est = "feliz"; a.t = 0; a.y0 = a.pos.y; if (!q) return;
    pauta = { nome: q.nome, x: q.x + OX, z: q.z }; d.hud()?.setWaypoint?.({ x: pauta.x, z: pauta.z }); fala(a, "É lá: " + q.nome + "! Corre, Dudu!", 4); d.hud()?.msg("<b>Pauta nova:</b> vá até <b>" + q.nome + "</b> e aperte <b>N</b> para entrar no ar.", 6);
  }
  /** Tarja de telejornal no pé da tela. */
  let faixa = null;
  function tarja(selo, texto) {
    if (!faixa) {
      faixa = document.createElement("div"); faixa.setAttribute("role", "status"); faixa.style.cssText = "position:fixed;left:50%;bottom:17%;transform:translate(-50%,24px);opacity:0;transition:opacity .35s,transform .35s;z-index:40;display:flex;max-width:min(860px,92vw);font-family:'Barlow Condensed','Arial Narrow',Arial,sans-serif;box-shadow:0 8px 26px rgba(0,0,0,.45);pointer-events:none";
      faixa.innerHTML = '<div style="background:#d3202a;color:#fff;padding:8px 16px;display:flex;flex-direction:column;justify-content:center;line-height:1"><b style="font-size:26px;white-space:nowrap">DUDU NEWS</b><span style="font-size:14px;font-weight:700;letter-spacing:.14em;margin-top:4px"></span></div><div style="background:#f7f5ef;color:#14181c;padding:10px 20px;font-size:25px;font-weight:700;line-height:1.1;display:flex;align-items:center"></div>'; document.body.append(faixa);
    }
    faixa.querySelector("span").textContent = selo; faixa.lastElementChild.textContent = texto; faixa.style.opacity = 1; faixa.style.transform = "translate(-50%,0)"; clearTimeout(tarja.t); tarja.t = setTimeout(() => { faixa.style.opacity = 0; faixa.style.transform = "translate(-50%,24px)"; }, 5200);
  }
  /** Tecla N: o Dudu entra no ar. No lugar da pauta, a reportagem é paga. */
  function plantao() {
    if (!d || d.state !== "play" || relogio < noAr || !dudu()) return; noAr = relogio + 6; est.plantoes++; const p = d.player.pos, h = d.hud(), la = pauta && hyp(pauta.x - p.x, pauta.z - p.z) < 60; h?.say(p, um(F.bordao), 3.4, "self");
    if (la) { const v = 200 + Math.floor(Math.random() * 5) * 50; K.save.money += v; tarja("AO VIVO", "Direto de " + pauta.nome + ": " + um(F.manchete)); h?.msg("Reportagem no ar! <b>+ R$ " + v + "</b>", 3.5); h?.setWaypoint?.(null); pauta = null; K.persist?.(); proxFa = Math.min(proxFa, relogio + 2); } else tarja("PLANTÃO", um(F.manchete));
  }

  // ---------------------------------------------------------------- dançarinos de rua
  function rua(a, dt) {
    a.t += dt; a.falaT -= dt; const p = d.player.pos, l = hyp(p.x - a.pos.x, p.z - a.pos.z); if (l > 95) { dispensa(a); return; } if (l > 60) return;
    const v = a.feliz > 0 ? 1.7 : 1; a.feliz = Math.max(0, (a.feliz ?? 0) - dt); a.fase = (a.fase ?? 0) + dt * 5.4 * v; const b = a.fase, s = Math.sin(b), c = Math.sin(b * .5), o = a.g.parts; a.g.setVisualDistance?.(l); a.g.pose(dt, bracos(a) ? { mode: "walk", speed: .55 + .5 * Math.abs(s) } : { mode: "idle", speed: 0 });
    a.pos.set(a.x + c * .24, a.y + (.5 + .5 * Math.cos(b * 2)) * .05, a.z + s * .16); a.g.root.rotation.y = a.giro + c * .7 + (Math.floor(b / 25) % 3 === 2 ? b * .9 : 0);      // de vez em quando, um giro completo
    if (bracos(a)) { const g0 = a.giro; a.giro = a.g.root.rotation.y; a.g.root.rotation.z = c * .1; const alto = Math.floor(b / 13) % 2; for (const [q, g] of [["L", 1], ["R", -1]]) alto ? braco(a, q, [.55 + g * s * .3, .75, .1], [g * c * .6, 1, .15]) : braco(a, q, [.75, -.25 + g * s * .5, .35], [.1 + g * s * .7, .5 - g * c * .4, .8]); a.giro = g0; }
    else if (o?.body) { o.body.rotation.z = c * .16; for (const [q, g] of [["L", 1], ["R", -1]]) { const alto = Math.floor(b / 13) % 2 ? -1.9 : -.7; o["sh" + q].rotation.x = alto + g * s * .55; o["sh" + q].rotation.z = g * (.35 + Math.cos(b) * .35); o["el" + q].rotation.x = -.8 + g * c * .5; o["hip" + q].rotation.x = g * c * .42; o["knee" + q].rotation.x = Math.max(0, g * s * .6); } }
    if (l < 15 && a.falaT < 0) { fala(a, um(F.danca), 3); a.falaT = 6 + Math.random() * 5; }
  }
  function porNaRua() {
    if (elenco.filter(a => a.papel === "rua").length >= 2) return; const c = calcada(16, 60); if (!c || elenco.some(a => a.papel === "rua" && hyp(a.pos.x - c.x, a.pos.z - c.z) < 40)) return;
    const a = ator("m", { papel: "rua", camisa: [0x6b5a48, 0x59626a, 0x7a6a3f][Math.floor(Math.random() * 3)], x: c.x, z: c.z, y: chao(c.x, c.z, c.y) }); a.giro = Math.random() * 6; a.pos.set(a.x, a.y, a.z); est.dancarinos++;
    // papelão, cobertor e caneca de moedas
    const g = new T.Group(), peca = (w, h, e, x, y, z, cor, r = 0) => { const m = new T.Mesh(new T.Box(w, h, e), new T.StandardMaterial({ color: cor, roughness: .95 })); m.position.set(x, y, z); m.rotation.y = r; m.receiveShadow = true; g.add(m); }; peca(1.7, .03, .8, 1.3, .02, .2, 0xa98455, .1); peca(.9, .12, .7, 1.7, .09, .2, 0x5d6f7a, .25); peca(.14, .16, .14, .7, .08, .7, 0xd9d9d2); g.position.set(a.x, a.y + .01, a.z); g.rotation.y = a.giro; d.scene.add(g); a.extra = g;
  }

  // ---------------------------------------------------------------- arroios: prancha e vara de pescar
  const grade = new Map(); for (const [nome, c] of D?.arroios ?? []) for (let k = 0; k < c.length; k += 5) { const w = hyp(c[k] - c[k + 2], c[k + 1] - c[k + 3]); if (w < 3.2) continue; const h = Math.floor((c[k] + c[k + 2]) / 160) + "_" + Math.floor((c[k + 1] + c[k + 3]) / 160); (grade.get(h) ?? grade.set(h, []).get(h)).push([c, k, w, nome]); }
  const meio = (c, k) => [(c[k] + c[k + 2]) / 2, (c[k + 1] + c[k + 3]) / 2, c[k + 4]];
  function agua() {
    const p = d.player.pos, x = p.x - OX, z = p.z, i = Math.floor(x / 80), j = Math.floor(z / 80), l = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of grade.get((i + a) + "_" + (j + b)) ?? []) { const m = meio(q[0], q[1]), e = hyp(m[0] - x, m[1] - z); if (e > 14 && e < 85) l.push(q); }
    if (!l.length) return; const conta = n => elenco.filter(a => a.papel === n).length;
    if (conta("rema") < 2) { const q = um(l), a = ator(Math.random() < .5 ? "f" : "m", { papel: "rema", c: q[0], s: q[1] / 5, mao: Math.random() < .5 ? 1 : -1 }), g = new T.Group(), cor = um([0xf2c230, 0x2f9fd0, 0xe85a3a, 0x58b878]); est.remadores++;
      const pr = new T.Mesh(new T.Sphere(1, 16, 8), new T.StandardMaterial({ color: cor, roughness: .35 })); pr.scale.set(.42, .075, 1.65); g.add(pr); const fx = new T.Mesh(new T.Box(.12, .02, 2.4), new T.StandardMaterial({ color: 0xffffff, roughness: .5 })); fx.position.y = .072; g.add(fx); a.remo = new T.Group(); const cabo = new T.Mesh(new T.Cylinder(.016, .016, 1.9, 6), new T.StandardMaterial({ color: 0x2a2d30, roughness: .5 })), pa = new T.Mesh(new T.Box(.2, .42, .03), new T.StandardMaterial({ color: cor, roughness: .4 })); pa.position.y = -1.05; a.remo.add(cabo, pa); g.add(a.remo); d.scene.add(g); a.extra = g; return; }
    if (conta("pesca") < 2) { const q = um(l), [c, k] = q, lado = Math.random() < .5 ? 0 : 2, m = meio(c, k), dentro = Math.random() < .5, f = dentro ? .55 : 1.12, x0 = m[0] + (c[k + lado] - m[0]) * f + OX, z0 = m[1] + (c[k + lado + 1] - m[1]) * f; if (elenco.some(a => a.papel === "pesca" && hyp(a.pos.x - x0, a.pos.z - z0) < 9)) return;
      const y = dentro ? c[k + 4] - .52 : chao(x0, z0, c[k + 4] + 2); if (!dentro && (y > c[k + 4] + 4 || !livre(x0, z0, y))) return; const a = ator("m", { papel: "pesca" }); est.pescadores++; a.pos.set(x0, y, z0); a.giro = Math.atan2(m[0] + OX - x0, m[1] - z0); if (dentro) a.giro += .9 * (Math.random() < .5 ? 1 : -1); a.g.root.rotation.y = a.giro;
      const g = new T.Group(), v = new T.Mesh(new T.Cylinder(.008, .018, 2.9, 5), new T.StandardMaterial({ color: 0x3b2a1a, roughness: .6 })); v.position.set(.2, 1.75, 1.35); v.rotation.x = 1.05; g.add(v); const yb = c[k + 4] - y, li = new T.Mesh(new T.Cylinder(.004, .004, 2.47 - yb, 3), new T.BasicMaterial({ color: 0xdfe6ea })); li.position.set(.2, (2.47 + yb) / 2, 2.6); g.add(li); const bo = new T.Mesh(new T.Sphere(.05, 8, 6), new T.StandardMaterial({ color: 0xe03a2a })); bo.position.set(.2, c[k + 4] - y + .03, 2.6); g.add(bo); a.boia = bo; a.yb = bo.position.y; g.position.copy(a.pos); g.rotation.y = a.giro; d.scene.add(g); a.extra = g; }
  }
  function remar(a, dt) {
    const p = d.player.pos, n = a.c.length / 5 - 1; a.t += dt; a.falaT -= dt; const k = Math.max(0, Math.min(n - .001, a.s)), i = Math.floor(k), f = k - i, A = meio(a.c, i * 5), B = meio(a.c, i * 5 + 5), dx = B[0] - A[0], dz = B[1] - A[1], L = hyp(dx, dz) || 1, larg = hyp(a.c[i * 5 + 5] - a.c[i * 5 + 7], a.c[i * 5 + 6] - a.c[i * 5 + 8]);
    const x = A[0] + dx * f + OX, z = A[1] + dz * f, l = hyp(p.x - x, p.z - z); if (l > 110) { dispensa(a); return; } a.s += a.mao * dt * (.9 + .35 * Math.sin(a.t * 2.4)) / L; if (a.s < .02 || a.s > n - .02 || larg < 2.8) { a.mao *= -1; a.s += a.mao * .06; }
    const y = A[2] + (B[2] - A[2]) * f + .05 + Math.sin(a.t * 1.7) * .015, alvo = Math.atan2(dx * a.mao, dz * a.mao); vira(a, alvo, dt, 2.4); a.pos.set(x, y + .06, z); a.extra.position.set(x, y, z); a.extra.rotation.set(0, a.giro, Math.sin(a.t * 2.4) * .04); a.g.pose(dt, { mode: "idle", speed: 0 });
    const lado = Math.floor(a.t / 7.85) % 2 ? 1 : -1, r = Math.sin(a.t * 2.4), o = a.g.parts; a.remo.position.set(lado * .42, .95, .35 + r * .25); a.remo.rotation.set(r * .55, 0, lado * .16);
    if (o?.shL) { o.shL.rotation.x = -1.05 - r * .35; o.shR.rotation.x = -1.05 - r * .35; o.shL.rotation.z = -lado * .25; o.shR.rotation.z = -lado * .25; o.elL.rotation.x = o.elR.rotation.x = -.5; o.kneeL.rotation.x = o.kneeR.rotation.x = .18; o.hipL.rotation.x = o.hipR.rotation.x = -.12; }
    if (l < 26 && a.falaT < 0) { fala(a, um(F.rema), 3); a.falaT = 9 + Math.random() * 8; }
  }
  function pescar(a, dt) { const p = d.player.pos, l = hyp(p.x - a.pos.x, p.z - a.pos.z); if (l > 100) { dispensa(a); return; } a.t += dt; a.falaT -= dt; a.g.pose(dt, { mode: "idle", speed: 0 }); const o = a.g.parts; if (o?.shR) { o.shR.rotation.x = -1; o.shL.rotation.x = -.95; o.elR.rotation.x = -.55; o.elL.rotation.x = -.7; o.shL.rotation.z = -.35; } a.boia.position.y = a.yb + Math.sin(a.t * 2) * .02 - (a.t % 13 > 12.3 ? .07 : 0); if (l < 20 && a.falaT < 0) { fala(a, um(F.pesca), 3.2); a.falaT = 9 + Math.random() * 9; } }

  // ---------------------------------------------------------------- a cada quadro
  function quadro() {
    const t = performance.now(), dt = Math.min(.05, (t - tAnt) / 1000); tAnt = t; if (d.state !== "play") return; relogio += dt; const p = d.player.pos, pe = d.player.mode === "foot"; if (p.x < 1e4) return;
    if (pe && (!passos.length || hyp(passos[0][0] - p.x, passos[0][1] - p.z) > 1.2)) { if (passos.length && hyp(passos[0][0] - p.x, passos[0][1] - p.z) > 25) passos = []; passos.unshift([p.x, p.z, p.y]); if (passos.length > 60) passos.pop(); }
    if (pe && dudu() && !d.police?.level && relogio > proxFa && !elenco.some(a => a.papel === "fa") && !window.VSPortas?.dentro) proxFa = relogio + (chamarFas() ? 38 + Math.random() * 30 : 4);
    if (relogio > proxRua) { proxRua = relogio + 7; if (pe && !d.indoor) porNaRua(); } if (relogio > proxAgua) { proxAgua = relogio + 1.5; if (!d.indoor) agua(); }
    for (const a of elenco.slice()) ({ fa, rua, rema: remar, pesca: pescar })[a.papel](a, dt);
  }
  function pontos(p) {
    const r = []; if (d.player.mode !== "foot") return r;
    for (const a of elenco) { const l = hyp(a.pos.x - p.x, a.pos.z - p.z); if (l > 4) continue; const q = { x: a.pos.x, y: a.pos.y, z: a.pos.z, range: 3, rise: 2.5 }; if (a.papel === "fa" && a.est === "pede") r.push(a.pauta && !pauta ? { ...q, label: "Ouvir a pauta", use: () => ouvir(a) } : { ...q, label: "Dar autógrafo", use: () => autografo(a) }); else if (a.papel === "rua" && !(a.feliz > 0)) r.push({ ...q, label: "Dar uma moeda · R$ 5", use: () => { K.save.money = Math.max(0, K.save.money - 5); a.feliz = 14; a.falaT = 5; fala(a, um(F.moeda), 3.4); } }); }
    return r;
  }
  const espera = setInterval(() => {
    const g = window.__mtaDebug; if (!g?.scene || !g.camera || !g.T3 || !window.MTACidadeKit?.world?.makePerson || !window.MTAIlha) return; clearInterval(espera); d = g; T = g.T3; K = window.MTACidadeKit.world; OX = window.MTAIlha.OX;
    addEventListener("keydown", e => { if (e.code === "KeyN" && !e.repeat && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName)) plantao(); });
    const antes = g.scene.onBeforeRender; let visto = -1; g.scene.onBeforeRender = function (r, s, cam) { antes?.apply(this, arguments); if (cam !== d.camera || visto === r.info.render.frame) return; visto = r.info.render.frame; try { quadro(); } catch (e) { est.erro = String(e.stack ?? e).slice(0, 500); } };
  }, 300);
  return Object.freeze({ est, pontos, plantao, elenco: () => elenco, chamar: () => chamarFas(), braco, ossos: g => bracos({ g }), get pauta() { return pauta; } });
})();
