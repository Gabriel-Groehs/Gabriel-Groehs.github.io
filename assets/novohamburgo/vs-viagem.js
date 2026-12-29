/* Vale dos Sinos GTA — ir a qualquer endereço: cidade → lugares e bairros, ou busca por rua e número, CEP, bairro e lugar.
   Aparece na tela de título (onde começar), na pausa, no mapa e com a tecla L. A busca roda no próprio jogo: nada do que se digita sai do navegador.
   Endereços: IBGE, Cadastro Nacional de Endereços, Censo 2022 (dados/cidades.js; dados/enderecos.js carrega na primeira busca). Entra depois de vs-missoes.js. */
window.VSViagem = (() => {
  "use strict";
  const I = window.MTAIlha, C = window.VSCidades; if (!I || !C) return null;
  const OX = I.OX, dbg = () => window.__mtaDebug, est = { ruas: 0, buscas: 0, ms: 0, erro: null };

  // ---------------------------------------------------------------- em que cidade se está
  const grade = new Map(); for (let k = 0; k < C.grade.length; k += 3) grade.set(C.grade[k] + "_" + C.grade[k + 1], C.grade[k + 2]);
  function cidadeEm(x, z) { const c = maisPerto(x, z); return z > 19000 && c < 7 ? 7 : z <= 19000 && c > 6 ? 3 : c; }
  function maisPerto(x, z) {
    const i = Math.floor(x / C.passo), j = Math.floor(z / C.passo);
    for (let r = 0; r < 14; r++) { let m = null, md = 1e9; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const c = grade.get((i + a) + "_" + (j + b)), d = a * a + b * b; if (c !== undefined && d < md) { md = d; m = c; } } if (m !== null) return m; }
    return z > 19000 ? 7 : 0;
  }
  const nomeCidade = c => C.cidades[c][0];

  // ---------------------------------------------------------------- texto: a mesma conta de enderecos_nh.py
  const plano = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const NUM = { primeiro: 1, primeira: 1, um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19, vinte: 20, trinta: 30 };
  const CURTO = { r: "rua", av: "avenida", ave: "avenida", trav: "travessa", tv: "travessa", estr: "estrada", rod: "rodovia", al: "alameda", pca: "praca", dr: "doutor", dra: "doutora", pres: "presidente", gen: "general", cel: "coronel", prof: "professor", profa: "professora", sta: "santa", sto: "santo", mal: "marechal", eng: "engenheiro", alm: "almirante", cap: "capitao", pe: "padre", ten: "tenente", sen: "senador", dep: "deputado", gov: "governador", ver: "vereador", n: "", no: "", nro: "", num: "", numero: "", cep: "", bairro: "", s: "sao" };
  const MIUDO = new Set(["de", "da", "do", "das", "dos", "e", "a", "o"]), TIPOS = new Set(["rua", "avenida", "travessa", "estrada", "rodovia", "beco", "alameda", "praca", "acesso", "servidao", "passagem", "largo", "via"]);
  const TITULOS = new Set("doutor doutora general coronel presidente professor professora padre marechal engenheiro almirante capitao tenente senador deputado governador vereador major dom dona pastor frei barao visconde".split(" "));
  function pecas(t, curto) {
    const p = plano(t).split(" ").filter(Boolean), s = [];
    for (let k = 0; k < p.length; k++) {
      if ((p[k] === "vinte" || p[k] === "trinta") && p[k + 1] === "e" && NUM[p[k + 2]] < 10) { s.push(String(NUM[p[k]] + NUM[p[k + 2]])); k += 2; continue; }
      const q = curto && p[k] in CURTO ? CURTO[p[k]] : p[k]; if (!q || MIUDO.has(q)) continue; s.push(NUM[q] ? String(NUM[q]) : q);
    }
    return s;
  }
  /** Distância de edição, só até 2. */
  function erros(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return 9; let v = Array.from({ length: b.length + 1 }, (_, k) => k);
    for (let i = 1; i <= a.length; i++) { const n = [i]; let m = i; for (let j = 1; j <= b.length; j++) { n[j] = Math.min(v[j] + 1, n[j - 1] + 1, v[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (n[j] < m) m = n[j]; } if (m > max) return 9; v = n; }
    return v[b.length];
  }
  /** Quanto a palavra digitada combina com a do cadastro: 1 igual, menos para começo de palavra e para erro de digitação. */
  function combina(d, c) {
    if (d === c) return 1; if (/^\d/.test(d) || /^\d/.test(c)) return 0; if (d.length > 1 && c.startsWith(d)) return .8 + .15 * d.length / c.length;
    if (d.length < 5) return 0; const max = d.length > 7 ? 2 : 1, e = Math.min(erros(d, c, max), c.length > d.length ? erros(d, c.slice(0, d.length), 1) + .5 : 9); return e <= max ? .72 - .12 * e : 0;
  }
  /** Nota de 0 a 1: todas as palavras digitadas têm de aparecer; sobra do nome desconta pouco. */
  function nota(dig, nome) {
    const usa = new Set(); let s = 0, n = 0;
    for (const d of dig) { let m = 0, q = -1; for (let k = 0; k < nome.length; k++) { if (usa.has(k)) continue; const c = combina(d, nome[k]); if (c > m) { m = c; q = k; } } if (!m) { if (TIPOS.has(d)) { s -= .1; continue; } return 0; } usa.add(q); if (!TIPOS.has(d)) { s += m; n++; } else s += .05; }
    if (!n) return 0; let falta = 0; nome.forEach((p, k) => { if (!usa.has(k) && !TIPOS.has(p)) falta += TITULOS.has(p) ? .15 : 1; }); return s / n - falta * .07;
  }

  // ---------------------------------------------------------------- endereços (carregam na primeira busca)
  let ruas = null, ceps = null, pedindo = null;
  function carregar() {
    return pedindo ??= new Promise(ok => {
      const pronto = () => {
        ceps = new Map(); ruas = window.VSEnderecos.map(r => ({ nome: r[0], c: r[1], b: r[2], x: r[3], z: r[4], cep: r[5], lados: [r[6], r[7]], p: pecas(r[0]) })); window.VSEnderecos = null;
        for (const r of ruas) for (let k = 0; k < r.cep.length; k += 4) { const q = String(r.cep[k]); (ceps.get(q) ?? ceps.set(q, []).get(q)).push([r, r.cep[k + 1], r.cep[k + 2]]); }
        est.ruas = ruas.length; ok(true);
      };
      if (window.VSEnderecos) return pronto();
      const s = document.createElement("script"); s.src = "assets/novohamburgo/dados/enderecos.js?v=" + (window.VSEnderecosVersao ?? "1"); s.onload = pronto; s.onerror = () => { est.erro = "endereços não carregaram"; pedindo = null; s.remove(); ok(false); }; document.head.append(s);
    });
  }
  /** Posição do número na rua: o cadastro guarda os números em que a numeração dobra; entre eles é proporcional. */
  function noNumero(r, n) {
    const le = l => { const s = []; let a = 0, x = 0, z = 0; for (let k = 0; k < l.length; k += 3) s.push([a += l[k], x += l[k + 1], z += l[k + 2]]); return s; };
    const meu = le(r.lados[n % 2]), l = meu.length ? meu : le(r.lados[1 - n % 2]); if (!l.length) return { x: r.x, z: r.z, sem: true };
    const p = l[0], u = l[l.length - 1]; if (n <= p[0]) return { x: p[1], z: p[2], fora: n < p[0] ? p[0] : 0 }; if (n >= u[0]) return { x: u[1], z: u[2], fora: n > u[0] ? u[0] : 0 };
    for (let k = 1; k < l.length; k++) if (n <= l[k][0]) { const a = l[k - 1], b = l[k], f = (n - a[0]) / (b[0] - a[0] || 1); return { x: a[1] + (b[1] - a[1]) * f, z: a[2] + (b[2] - a[2]) * f, fora: 0 }; }
  }
  const cepBonito = q => q.slice(0, 5) + "-" + q.slice(5);
  /** CEP e bairro do trecho mais perto: a mesma rua muda dos dois ao longo do caminho. */
  const trecho = (r, x, z) => { let m = -1, md = 1e18; for (let k = 0; k < r.cep.length; k += 4) { const d = (r.cep[k + 1] - x) ** 2 + (r.cep[k + 2] - z) ** 2; if (d < md) { md = d; m = k; } } return m < 0 ? ["", r.b] : [cepBonito(String(r.cep[m])), r.cep[m + 3] >= 0 ? r.cep[m + 3] : r.b]; };
  function endereco(r, n, x, z) {
    const q = n ? noNumero(r, n) : { x: x ?? r.x, z: z ?? r.z }, [cep, k] = trecho(r, q.x, q.z), b = k >= 0 ? C.bairros[k][0] + ", " : "";
    const aviso = n && q.sem ? "sem numeração no cadastro; vai ao meio da rua" : n && q.fora ? (n > q.fora ? "a numeração vai até " : "a numeração começa em ") + q.fora : "";
    return { tipo: "rua", nome: r.nome + (n ? ", " + n : ""), sub: b + nomeCidade(r.c) + " · CEP " + cep, aviso, x: q.x + OX, z: q.z, rua: r.nome, porta: true, c: r.c };
  }

  // ---------------------------------------------------------------- lugares e bairros
  let locais = null;
  function montarLocais() {
    if (locais) return locais; const l = [], ja = new Set();
    const poe = (tipo, nome, c, x, z, forte, extra) => { const k = plano(nome) + "|" + c; if (ja.has(k)) return; ja.add(k); l.push({ tipo, nome, c, x: x + OX, z, forte, p: pecas(nome), sub: (tipo === "bairro" ? "Bairro · " : "") + nomeCidade(c), ...extra }); };
    for (const q of I.destinos) { const c = cidadeEm(q.x - OX, q.z), nome = q.nome.startsWith(nomeCidade(c) + " · ") ? q.nome.slice(nomeCidade(c).length + 3) : q.nome; poe("destino", nome, c, q.x - OX, q.z, .06, { destino: q }); }
    for (const q of window.VSMissoes?.CARTOES ?? []) poe("lugar", q.nome, Math.max(0, C.cidades.findIndex(c => c[0] === q.cidade)), q.x, q.z, .05, { cartao: true, porta: true });
    for (const [nome, c, x, z, n] of C.bairros) poe("bairro", nome, c, x, z, .04 + Math.min(.03, n / 4e5), { porta: true, n });
    for (const q of window.MTAIlhaLugares?.lista ?? []) if (q.nome && !/ · escada \d/.test(q.nome)) poe("lugar", q.nome, cidadeEm(q.x - OX, q.z), q.x - OX + q.nx * 2, q.z + q.nz * 2, 0, { porta: true });
    return locais = l;
  }
  const doDestaque = () => ({ tipo: "rua", nome: "Rua Cinco de Abril, 200", sub: "Rio Branco, Novo Hamburgo · CEP 93310-085", x: OX + ABRIL[0], z: ABRIL[1], rua: "Rua Cinco de Abril", porta: true, c: 0 });
  const ABRIL = (q => q ? [q.c[0] + q.n[0] * (q.d / 2 + 2), q.c[1] + q.n[1] * (q.d / 2 + 2)] : [-61, 143])(window.MTAIlhaMarcosDados?.obras?.abril200);

  // ---------------------------------------------------------------- a busca
  /** Texto livre → até 12 resultados. Aceita "5 de abril 200", "av mauricio cardoso 1500 nh", "93310-085", "canudos", "bourbon". */
  function buscar(texto, perto) {
    const t0 = performance.now(), saida = []; est.buscas++;
    const cep = texto.match(/(?:^|[^\d])(\d{5})[-\s.]?(\d{0,3})(?!\d)/), dig = cep && cep[1] + cep[2];
    if (dig && ceps && (/^9[345]/.test(dig) || dig.length === 8)) {
      const n = Number(texto.replace(cep[0], " ").match(/\d+/)?.[0] ?? 0);
      for (const [q, l] of ceps) if (q.startsWith(dig)) for (const [r, x, z] of l) saida.push({ q, r, x, z, n });
      if (saida.length) {
        const c = saida[0].r.c, geral = dig.length === 8 && saida.length > 40; saida.sort((a, b) => a.q - b.q || a.r.nome.localeCompare(b.r.nome)); est.ms = performance.now() - t0;
        const l = saida.slice(0, 12).map(e => endereco(e.r, e.n, e.x, e.z));
        return geral ? { aviso: `${cepBonito(dig)} é o CEP geral de ${nomeCidade(c)}: serve para a cidade toda. Escreva também o nome da rua.`, l: [centro(c), ...l.slice(0, 11)] } : { aviso: saida.length > 12 ? `${saida.length} ruas com esse CEP; escreva mais um pedaço.` : "", l };
      }
      return { aviso: `O CEP ${dig.length === 8 ? cepBonito(dig) : dig} não está nas cidades do jogo.`, l: [] };
    }
    const tudo = pecas(texto, true); if (!tudo.length) return { aviso: "", l: [] };
    // leituras possíveis: com e sem a cidade no fim, com e sem o número
    const leituras = [], APELIDO = { nh: 0, sl: 1, sapucaia: 2, leopoldo: 1, tramanda: 7, cb: 4 };
    const comNumero = (p, c) => { leituras.push([p, 0, c]); for (let k = p.length - 1; k > 0; k--) if (/^\d{1,5}$/.test(p[k])) { leituras.push([p.filter((_, i) => i !== k), Number(p[k]), c]); break; } };
    comNumero(tudo, -1);
    C.cidades.forEach(([nome], c) => { const p = pecas(nome); for (let k = 0; k + p.length <= tudo.length; k++) if (p.every((q, i) => tudo[k + i] === q)) comNumero([...tudo.slice(0, k), ...tudo.slice(k + p.length)], c); });
    tudo.forEach((q, k) => { if (q in APELIDO && tudo.length > 1) comNumero(tudo.filter((_, i) => i !== k), APELIDO[q]); });
    const aqui = perto ? cidadeEm(perto.x - OX, perto.z) : 0, acha = new Map(), poe = (k, s, faz) => { const a = acha.get(k); if (!a || a.s < s) acha.set(k, { s, faz }); };
    for (const [p, n, c] of leituras) {
      if (!p.length) { if (c >= 0) poe("c" + c, 2, () => centro(c)); continue; }
      const extra = q => (c >= 0 ? (q === c ? .12 : -9) : q === aqui ? .03 : 0);
      for (const l of montarLocais()) { const s = nota(p, l.p); if (s > .45 && !(n && l.tipo === "bairro")) poe(l, s + l.forte + extra(l.c) - (n ? .2 : 0), () => l); }
      C.cidades.forEach(([nome], k) => { const s = nota(p, pecas(nome)); if (s > .5) poe("c" + k, s + .15, () => centro(k)); });
      for (const r of ruas ?? []) { const s = nota(p, r.p); if (s > .45) { const q = n ? noNumero(r, n) : null; poe(r, s + extra(r.c) + (n ? (q.sem ? -.1 : q.fora ? -.06 : .08) : 0) + Math.min(.03, (r.lados[0].length + r.lados[1].length) / 3000), () => endereco(r, n)); } }
    }
    const l = [...acha.values()].filter(q => q.s > .4).sort((a, b) => b.s - a.s).slice(0, 12).map(q => q.faz()); est.ms = performance.now() - t0;
    return { aviso: l.length ? "" : ruas ? "Não achei. Confira o nome da rua ou tente só um pedaço dele." : "", l };
  }
  const centro = c => ({ tipo: "cidade", nome: nomeCidade(c), sub: "Centro da cidade", x: C.cidades[c][1] + OX, z: C.cidades[c][2], c, destino: I.destinos.find(q => Math.hypot(q.x - OX - C.cidades[c][1], q.z - C.cidades[c][2]) < 60) });

  // ---------------------------------------------------------------- ir
  const igual = q => { if (!q.rua) return null; const a = pecas(q.rua).filter(p => !TITULOS.has(p)).join(" "); return n => pecas(n).filter(p => !TITULOS.has(p)).join(" ") === a; };
  const alvo = q => q.destino ?? { nome: q.nome, x: q.x, z: q.z, mesmaRua: igual(q), porta: true };
  const guardados = () => { try { return JSON.parse(localStorage.getItem("vs-viagens") ?? "[]"); } catch { return []; } };
  function guardar(q) { if (q.destino) return; const e = { tipo: q.tipo, nome: q.nome, sub: q.sub, x: q.x, z: q.z, rua: q.rua, porta: true, c: q.c }; try { localStorage.setItem("vs-viagens", JSON.stringify([e, ...guardados().filter(o => o.nome !== q.nome || o.sub !== q.sub)].slice(0, 5))); } catch { /* navegador sem armazenamento */ } }
  function ir(q) {
    const d = dbg();
    if (d.state === "title") { guardar(q); escolhido = q; if (botao) botao.textContent = q.nome; window.MTAIlhaMundo.nascer({ ...alvo(q), nome: q.nome }, document.getElementById("play")); fechar(); return true; }
    const a = alvo(q); a.aoChegar = () => { fechar(); d.hud()?.msg(`<b>${q.nome}</b><br>${q.sub ?? ""}${q.aviso ? " · " + q.aviso : ""}`, 5); };
    if (!I.viajar(a)) { recado(I.viagem ? `Já estamos indo para ${I.viagem}…` : "Para viajar, fique em terra: a pé ou de carro."); return false; }
    guardar(q); recado(`Indo para ${q.nome}…`); return true;
  }
  function gps(q) { const d = dbg(); d.hud()?.setWaypoint?.({ x: q.x, z: q.z }); fechar(); if (d.state === "pause") document.getElementById("m-resume")?.click(); setTimeout(() => d.hud()?.msg(`GPS: <b>${q.nome}</b>`, 4), 200); }

  // ---------------------------------------------------------------- a janela
  const CSS = `
#vsviagem{position:fixed;inset:0;z-index:90;display:none;align-items:flex-start;justify-content:center;background:rgba(8,14,24,.78);padding:4vh 16px;box-sizing:border-box;font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif;color:#f4efe2}
#vsviagem.on{display:flex}#vsviagem .cx{width:min(980px,100%);max-height:92vh;display:flex;flex-direction:column;background:#101c2e;border:1px solid #c9a24a;border-radius:12px;box-shadow:0 18px 60px #000a;overflow:hidden}
#vsviagem header{display:flex;align-items:center;gap:12px;padding:14px 18px 10px}#vsviagem h3{margin:0;font-size:26px;font-weight:700;flex:1;letter-spacing:.01em}
#vsviagem input{font:600 21px "Barlow Condensed","Arial Narrow",Arial,sans-serif;margin:0 18px;padding:11px 14px;border-radius:8px;border:1px solid #5d6f8b;background:#f7f4ea;color:#14233c;outline:none}#vsviagem input:focus{border-color:#e8c468;box-shadow:0 0 0 3px #e8c46855}
#vsviagem .rec{min-height:22px;margin:7px 20px 2px;font-size:16px;color:#e8c468}#vsviagem .abas{display:flex;flex-wrap:wrap;gap:6px;padding:4px 18px 10px;border-bottom:1px solid #2b3b56}
#vsviagem button{font:600 17px "Barlow Condensed","Arial Narrow",Arial,sans-serif;color:inherit;background:#1a2a44;border:1px solid #38507a;border-radius:7px;padding:6px 12px;cursor:pointer;text-align:left}#vsviagem button:hover,#vsviagem button:focus-visible{border-color:#e8c468;outline:none;background:#223657}
#vsviagem .abas button[aria-pressed=true]{background:#e8c468;border-color:#e8c468;color:#14233c}#vsviagem .corpo{overflow:auto;padding:12px 18px 18px;overscroll-behavior:contain}
#vsviagem h4{margin:12px 0 6px;font-size:17px;font-weight:600;color:#aebbd0}#vsviagem h4:first-child{margin-top:0}#vsviagem .gr{display:grid;grid-template-columns:repeat(auto-fill,minmax(205px,1fr));gap:6px}
#vsviagem .li{display:flex;gap:6px;margin-bottom:6px}#vsviagem .li>button:first-child{flex:1}#vsviagem .li small,#vsviagem .gr small{display:block;font-size:15px;font-weight:500;color:#aebbd0}#vsviagem .li.um>button:first-child{border-color:#e8c468}#vsviagem .est>button{border-color:#c9a24a}
#vsviagem footer{padding:8px 18px;border-top:1px solid #2b3b56;font-size:14px;color:#93a3bd}
#vs-ir{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:4px 0 10px}@media(max-width:560px){#vsviagem{padding:0}#vsviagem .cx{max-height:100vh;border-radius:0}#vsviagem .gr{grid-template-columns:1fr 1fr}}`;
  let cx = null, campo, corpo, rec, abas, titulo, botao = null, escolhido = null, aba = 0, porTecla = false, conta = 0;
  const cria = (t, txt, mais) => { const e = document.createElement(t); if (txt) e.textContent = txt; return Object.assign(e, mais); };
  const recado = t => { if (rec) rec.textContent = t; };
  function linha(q, um) {
    const l = cria("div", "", { className: "li" + (um ? " um" : "") }), b = cria("button", q.nome, { type: "button" }); b.append(cria("small", (q.sub ?? "") + (q.aviso ? " · " + q.aviso : ""))); b.onclick = () => ir(q); l.append(b);
    if (dbg().state !== "title") { const g = cria("button", "GPS", { type: "button", title: "Marcar a rota no GPS, sem teletransportar" }); g.onclick = () => gps(q); l.append(g); } return l;
  }
  const grupo = (t, l, classe = "") => { if (!l.length) return; corpo.append(cria("h4", t)); const g = cria("div", "", { className: "gr " + classe }); for (const q of l) { const b = cria("button", q.nome, { type: "button" }); if (q.mostra) b.append(cria("small", q.mostra)); b.onclick = () => ir(q); g.append(b); } corpo.append(g); };
  function navegar() {
    corpo.textContent = ""; for (const b of abas.children) b.setAttribute("aria-pressed", String(b.dataset.c === String(aba)));
    const l = montarLocais().filter(q => q.c === aba), r = guardados().filter(q => q.nome !== doDestaque().nome);
    grupo("Direto para", [{ ...doDestaque(), mostra: "Rio Branco, Novo Hamburgo" }, ...r.map(q => ({ ...q, mostra: q.sub }))], "est");
    grupo("Lugares de " + nomeCidade(aba), [...(l.some(q => q.tipo === "destino") ? [] : [centro(aba)]), ...l.filter(q => q.tipo === "destino" || q.cartao)]);
    grupo("Bairros de " + nomeCidade(aba), l.filter(q => q.tipo === "bairro").sort((a, b) => a.nome.localeCompare(b.nome, "pt")));
  }
  async function atualizar() {
    const t = campo.value.trim(), vez = ++conta; if (t.length < 2) { recado(""); abas.style.display = ""; navegar(); return; }
    if (!ruas) { recado("Abrindo a lista de ruas…"); const ok = await carregar(); if (vez !== conta) return; if (!ok) recado("A lista de ruas não carregou; a busca por lugares e bairros continua funcionando."); }
    const r = buscar(t, dbg().player?.pos); abas.style.display = "none"; if (ruas || r.aviso) recado(r.aviso); corpo.textContent = ""; r.l.forEach((q, k) => corpo.append(linha(q, !k))); corpo.scrollTop = 0;
  }
  function montar() {
    if (cx) return; document.head.append(cria("style", CSS)); cx = cria("div", "", { id: "vsviagem" }); cx.setAttribute("role", "dialog"); cx.setAttribute("aria-label", "Escolher para onde ir");
    const p = cria("div", "", { className: "cx" }), h = cria("header"), x = cria("button", "Fechar", { type: "button" }); titulo = cria("h3"); x.onclick = fechar; h.append(titulo, x);
    campo = cria("input", "", { type: "text", placeholder: "Rua e número, CEP, bairro ou lugar", autocomplete: "off", spellcheck: false }); campo.setAttribute("aria-label", "Buscar endereço"); rec = cria("div", "", { className: "rec" }); rec.setAttribute("aria-live", "polite"); abas = cria("div", "", { className: "abas" }); corpo = cria("div", "", { className: "corpo" });
    C.cidades.forEach(([n], c) => { const b = cria("button", n, { type: "button" }); b.dataset.c = c; b.onclick = () => { aba = c; navegar(); }; abas.append(b); });
    p.append(h, campo, rec, abas, corpo, cria("footer", "Endereços do Censo 2022 (IBGE). A busca acontece só no seu computador.")); cx.append(p); document.body.append(cx);
    let espera = 0; campo.oninput = () => { clearTimeout(espera); espera = setTimeout(atualizar, 90); }; cx.onpointerdown = e => { if (e.target === cx) fechar(); };
  }
  function abrir() { montar(); const p = dbg().player?.pos; aba = escolhido?.c ?? (p && p.x > I.LIMITE ? cidadeEm(p.x - OX, p.z) : 0); titulo.textContent = dbg().state === "title" ? "Onde começar" : "Ir para"; campo.value = ""; recado(""); abas.style.display = ""; navegar(); cx.classList.add("on"); corpo.scrollTop = 0; setTimeout(() => campo.focus(), 30); }
  function fechar() { if (!cx?.classList.contains("on")) return; cx.classList.remove("on"); campo.blur(); if (porTecla && dbg().state === "pause" && !I.viagem) document.getElementById("m-resume")?.click(); porTecla = false; }
  // com a janela aberta o teclado é dela: nenhuma letra digitada vira comando do jogo
  const nela = () => cx?.classList.contains("on");
  for (const t of ["keydown", "keyup", "keypress"]) window.addEventListener(t, e => {
    if (nela()) {
      e.stopImmediatePropagation(); if (t !== "keydown") return;
      if (e.key === "Escape") { e.preventDefault(); fechar(); }
      else if (e.key === "Enter" && e.target === campo) { e.preventDefault(); atualizar().then(() => corpo.querySelector(".li button")?.click()); }
      else if (e.key === "ArrowDown" || e.key === "ArrowUp") { const l = [campo, ...corpo.querySelectorAll(".li>button:first-child, .gr button")], k = l.indexOf(document.activeElement) + (e.key === "ArrowDown" ? 1 : -1); if (l[k]) { e.preventDefault(); l[k].focus(); } }
      return;
    }
    if (t === "keydown" && e.code === "KeyL" && !e.repeat && !e.ctrlKey && !e.metaKey && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName ?? "")) {
      const s = dbg()?.state; if (s === "play" && !porTecla) { porTecla = true; for (const n of ["keydown", "keyup"]) window.dispatchEvent(new KeyboardEvent(n, { code: "Escape", key: "Escape", bubbles: true })); let k = 0; const t2 = setInterval(() => { if (dbg().state === "pause") { clearInterval(t2); abrir(); } else if (++k > 100) { clearInterval(t2); porTecla = false; } }, 20); } else if (s === "pause" || s === "map") abrir();
    }
  }, true);

  // ---------------------------------------------------------------- botões nas telas do jogo
  function botoes() {
    const pausa = document.querySelector("#pause h2"), velho = document.getElementById("ilha-viagens"), nascer = document.getElementById("nascer"), mapa = document.getElementById("mapgps");
    if (!pausa || !velho || !nascer || !mapa) return false;
    const faz = (t, q) => { const b = cria("button", t, { type: "button", className: "chip" }); b.style.borderColor = "#e8c468"; b.onclick = q ? () => ir(q) : abrir; return b; };
    const l = cria("div", "", { id: "vs-ir" }); l.append(faz("Buscar rua, CEP, bairro ou lugar (L)"), ...C.cidades.map((_, c) => faz(nomeCidade(c), centro(c))), faz("Rua 5 de Abril, 200", doDestaque())); velho.hidden = true; velho.style.display = "none"; pausa.after(l);
    const m = faz("Buscar rua, CEP, bairro ou lugar (L)"); m.style.margin = "0 0 6px"; mapa.prepend(m);
    const s = nascer.querySelector("select"); botao = cria("button", I.partida.nome, { type: "button" }); botao.style.cssText = "font:inherit;padding:.45em 1em;border-radius:.6em;border:1px solid #c9a24a;background:#0f1c2e;color:#f6efd9;cursor:pointer;max-width:70vw"; botao.onclick = e => { e.preventDefault(); abrir(); }; if (s) { if (s.value && s.value !== I.partida.nome) botao.textContent = s.value; s.hidden = true; s.style.display = "none"; s.after(botao); }
    const dica = cria("span", "ver cidades, bairros e ruas"); dica.style.cssText = "font-weight:500;opacity:.8"; botao.after(dica); return true;
  }
  let vezes = 0; const espera = setInterval(() => { if (/^(title|play|pause|map)$/.test(dbg()?.state) && botoes() || ++vezes > 1200) clearInterval(espera); }, 100);
  return Object.freeze({ est, abrir, fechar, buscar, carregar, ir, cidadeEm, nomeCidade, noNumero, centro, montarLocais, get ruas() { return ruas; }, get destaque() { return doDestaque(); }, get aberta() { return Boolean(nela()); } });
})();
