/* Vale dos Sinos GTA — interiores contínuos: a pessoa sai da calçada e entra no prédio andando, sem tecla e sem teletransporte.
   Como funciona:
     1. ao chegar a 26 m de uma porta, o interior (nh-lugares.js, montarRua) é montado na altura real, atrás da fachada, e os shaders compilam em paralelo;
     2. a fachada só é furada onde o olhar passa pelo vão da porta e da vitrine (portal analítico no shader dos ladrilhos vizinhos);
        a sala, por sua vez, só é desenhada onde o olhar passa pelo vão. Uma sala maior que o prédio real nunca aparece do lado de fora;
     3. a colisão troca pela posição: no vão e dentro da sala valem as paredes da sala; no resto, as do prédio;
     4. a porta abre sozinha, a luz e a exposição se ajustam aos poucos e o som da rua fica abafado.
   Os interiores são reconstruções plausíveis do uso de cada endereço, não o levantamento do interior real. ?portas=0 volta ao modo antigo (tecla E). */
window.VSPortas = (() => {
  "use strict";
  const est = { montadas: 0, montarMs: 0, prepararMs: 0, entradas: 0, falhas: 0, erro: "" }, L = window.MTAIlhaLugares, I = window.MTAIlha;
  if (!L?.montarRua || new URLSearchParams(location.search).get("portas") === "0") return Object.freeze({ est, ligado: false, aberta: () => false, dentro: null });
  const PERTO = 26, SOLTA = 40, GUARDA = 6;
  const salas = new Map(), adaptados = new WeakMap(), recortados = new WeakMap(), prontos = new WeakSet();
  let d = null, T = null, R = null, U = null, ativa = null, dentro = null, montando = false, tAnt = 0, quadroVisto = -1, exposicao = 1, exposta = NaN, luz = .34, abafado = false;

  const local = (s, x, z) => { const X = x - s.q.x, Z = z - s.q.z; return [X * s.q.nz - Z * s.q.nx, X * s.q.nx + Z * s.q.nz]; };      // [lado, frente]
  const noVao = (s, l, f) => f > -s.rec - .7 && f < 2.2 && Math.abs(l) < s.dw + .1;
  const naSala = (s, l, f) => f <= -s.rec + .15 && f > -s.prof - .5 && Math.abs(l) < s.W + .5;

  // ---------------------------------------------------------------- materiais
  /** Material da cidade com o furo do portal. Continua sendo o mesmo shader, com um descarte a mais. */
  function recortado(m) {
    let r = recortados.get(m);
    if (r) return r;
    r = m.clone(); r.userData = { ...m.userData, vsBase: m };
    const chave = m.customProgramCacheKey?.() ?? "";
    r.onBeforeCompile = (p, ren) => {
      m.onBeforeCompile(p, ren); Object.assign(p.uniforms, U);
      p.vertexShader = "varying vec3 vPorta;\n" + p.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n{ vec4 vsP = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nvsP = instanceMatrix * vsP;\n#endif\nvPorta = (modelMatrix * vsP).xyz; }");
      p.fragmentShader = "varying vec3 vPorta; uniform vec3 uPO, uPN, uPV, uPS;\n" + p.fragmentShader.replace(/void main\(\)\s*\{/, `$&
        if (uPS.z > .5) {
          vec3 r = vPorta - uPO; float f = dot(r.xz, uPN.xy), l = dot(r.xz, vec2(uPN.y, -uPN.x));
          if (f < .36 && f > -uPV.z - .5) {
            if (uPN.z > .5) { if (r.y > -.5 && (f < -.02 ? abs(l) < uPS.x + .3 && r.y < uPS.y + .3 : r.y > .04 && abs(l) < uPV.x && r.y < uPV.y)) discard; }
            else {
              vec2 a = vec2(l, r.y);
              if (f < 0.) { vec3 c = cameraPosition - uPO; float cf = dot(c.xz, uPN.xy); a = mix(vec2(dot(c.xz, vec2(uPN.y, -uPN.x)), c.y), a, cf / (cf - f)); }
              if (abs(a.x) < uPV.x && a.y < uPV.y && a.y > (f < 0. ? -.02 : .04)) discard;
            }
          }
        }`);
    };
    r.customProgramCacheKey = () => chave + "|porta";
    recortados.set(m, r);
    return r;
  }
  /** Material da sala: de fora, só aparece através do vão; e tem a luz do teto. */
  function adaptado(m) {
    let r = adaptados.get(m);
    if (r) return r;
    r = m.clone();
    const base = m.onBeforeCompile, chave = m.customProgramCacheKey?.() ?? "";
    r.onBeforeCompile = (p, ren) => {
      base?.call(m, p, ren); Object.assign(p.uniforms, U);
      p.vertexShader = "varying vec3 vPorta;\n" + p.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n{ vec4 vsP = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nvsP = instanceMatrix * vsP;\n#endif\nvPorta = (modelMatrix * vsP).xyz; }");
      p.fragmentShader = "varying vec3 vPorta; uniform vec3 uPO, uPN, uPV, uPS; uniform float uSala, uPiso, uAndar; float vsAO = 1.;\nvec4 vsTaco(vec2 p){ vec2 c = floor(p), t = fract(p); float m = mod(c.x - c.y, 8.); bool h = m < 4.; float ao = h ? m + t.x : 7. - m + t.y, tr = h ? t.y : t.x; return vec4(h ? vec2(c.x - m, c.y) : vec2(c.x, c.y - 7. + m), min(ao, 4. - ao), min(tr, 1. - tr)); }\n" + p.fragmentShader.replace(/void main\(\)\s*\{/, `$&
        vec3 r = vPorta - uPO; vec2 lado = vec2(uPN.y, -uPN.x), a = vec2(dot(r.xz, lado), r.y); float f = dot(r.xz, uPN.xy), larg = a.x;
        if (uPN.z < .5) {
          if (f < 0.) { vec3 c = cameraPosition - uPO; float cf = dot(c.xz, uPN.xy); a = mix(vec2(dot(c.xz, lado), c.y), a, cf / (cf - f)); }
          if (abs(a.x) > uPV.x + .1 || a.y > uPV.y + .12 || a.y < -.12) discard;
        }`)
        .replace("#include <color_fragment>", `#include <color_fragment>
        {
          // sombra de contato: a segunda menor distância até piso, teto e paredes (a menor é a da própria superfície)
          vec4 q = abs(vec4(uPS.x - abs(larg), uPV.z + f, r.y, uPS.y - r.y)); float m1 = min(min(q.x, q.y), min(q.z, q.w));
          vec4 k = q + step(q, vec4(m1 + 1e-4)) * 99.; vsAO = mix(.62, 1., smoothstep(0., 1.1, min(min(k.x, k.y), min(k.z, k.w))));
          float vsN = uAndar > .5 ? min(abs(r.y), abs(r.y - uAndar)) : abs(r.y);
          if (uPiso > 1.5 && f < 0.) {
            if (vsN < .02) {                                       // taco em escama de peixe
              vec4 t4 = vsTaco(vec2(larg, f) / .075); vec2 w = fwidth(vec2(larg, f) / .075); float ww = max(w.x, w.y), s0 = fract(sin(dot(t4.xy, vec2(12.9, 78.2))) * 43758.5), v0 = fract(sin(dot(t4.xy, vec2(39.3, 11.1))) * 24634.6);
              diffuseColor.rgb *= mix(vec3(1.), mix(vec3(.62, .55, .5), vec3(1.45, 1.4, 1.3), s0) * (.94 + .12 * v0), clamp(1.6 - ww, 0., 1.)); diffuseColor.rgb *= 1. - .5 * (1. - smoothstep(0., .06 + ww, min(t4.z, t4.w))) * clamp(1.2 - ww, 0., 1.);
            } else if (abs(vsN - .03) < .008) {                    // azulejo do piso da cozinha e do banheiro
              vec2 g = vec2(larg, f) / .45, w = fwidth(g), l = abs(fract(g) - .5); diffuseColor.rgb *= 1. - .3 * max(smoothstep(.5 - w.x - .012, .5, l.x), smoothstep(.5 - w.y - .012, .5, l.y)) * (1. - smoothstep(.2, .8, max(w.x, w.y)));
            }
          } else if (abs(r.y) < .02 && f < 0.) {                          // piso: porcelanato com juntas ou tábua corrida
            vec2 g = uPiso > .5 ? vec2(larg, f) / .8 : vec2(larg / .16, f / 2.4 + floor(larg / .16) * .37), w = fwidth(g), l = abs(fract(g) - .5);
            float junta = max(smoothstep(.5 - w.x * 1.2 - .006, .5, l.x), smoothstep(.5 - w.y * 1.2 - .004, .5, l.y)) * (1. - smoothstep(.15, .7, max(w.x, w.y)));
            float s0 = fract(sin(dot(floor(g), vec2(12.9, 78.2))) * 43758.5); diffuseColor.rgb *= (uPiso > .5 ? .95 + .07 * s0 : .82 + .26 * s0) * (1. - .34 * junta);
          }
          diffuseColor.rgb *= vsAO;
        }`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nif (abs(r.y) < .02) roughnessFactor = uPiso > .5 ? .24 : .42;")
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * uSala;
        #ifdef USE_COLOR
          totalEmissiveRadiance += step(.98, vColor.r) * step(.93, vColor.g) * step(vColor.b, .9) * vec3(1.5, 1.42, 1.2);      // luminárias
        #endif`);
    };
    r.customProgramCacheKey = () => chave + "|sala";
    adaptados.set(m, r);
    return r;
  }

  // ---------------------------------------------------------------- montar
  function folhas(s) {
    const g = new T.Group(), H = s.OH - .04, w = s.dw - .03, metal = new T.StandardMaterial({ color: s.giro ? 0x5a3a22 : 0x39424a, roughness: .5, metalness: s.giro ? 0 : .5 });
    const vidro = new T.StandardMaterial({ color: 0xa9cdd8, transparent: true, opacity: .26, roughness: .12, metalness: .1, depthWrite: false });
    const caixa = (pai, x, y, larg, alt, prof, m) => { const o = new T.Mesh(new T.Box(larg, alt, prof), m); o.position.set(x, y, 0); pai.add(o); return o; };
    g.position.set(s.q.x - s.q.nx * (s.rec - .16), s.y, s.q.z - s.q.nz * (s.rec - .16)); g.rotation.y = Math.atan2(s.q.nx, s.q.nz);
    g.userData.folhas = [-1, 1].map(lado => {
      const f = new T.Group(); f.position.x = lado * (s.giro ? s.dw : 0); g.add(f);
      const cx = s.giro ? -lado * w / 2 : lado * w / 2;
      if (s.giro) { caixa(f, cx, H / 2, w, H, .08, metal); for (const y of [.26, .72]) caixa(f, cx, H * y, w * .7, H * .32, .12, metal); }
      else { caixa(f, cx, H / 2, w - .1, H - .1, .03, vidro).renderOrder = 4; for (const e of [-1, 1]) { caixa(f, cx + e * (w / 2 - .04), H / 2, .08, H, .06, metal); caixa(f, cx, H / 2 + e * (H / 2 - .05), w, .1, .06, metal); } }
      return f;
    });
    g.name = "porta automática";
    return g;
  }
  /** Prepara um grupo da sala: materiais com o corte do vão, pessoas à parte, posições congeladas. */
  function vestir(s, g) {
    g.visible = false;
    for (const o of g.children) { let pele = false; o.traverse(c => { pele ||= c.isSkinnedMesh; }); if (pele) s.pessoas.push(o); else o.traverse(c => { if (c.isMesh) c.material = Array.isArray(c.material) ? c.material.map(m => adaptado(m)) : adaptado(c.material); }); }
    g.traverse(o => { o.updateMatrix(); }); g.updateMatrixWorld(true);
  }
  const respiro = () => new Promise(r => setTimeout(r, 0));
  async function abrir(q) {
    montando = true;
    let s = salas.get(q.k);
    try {
      if (!s) {
        await respiro();
        const t0 = performance.now(), geral = d.INTERIORS.length;
        s = L.montarRua(q);
        s.cx = q.x - q.nx * s.prof / 2; s.cz = q.z - q.nz * s.prof / 2; s.raio = Math.hypot(s.W, s.prof / 2) + 4; s.abre = 0; s.feita = false;
        for (const b of s.colisores) b.vsSala = s;
        tirarColisores(s);
        s.portas = folhas(s); s.grupos[0].add(s.portas); s.pessoas = [];
        for (const g of s.grupos) vestir(s, g);
        salas.set(q.k, s); est.montadas++; est.montarMs = Math.max(est.montarMs, Math.round(performance.now() - t0));
        while (d.INTERIORS.length > geral) d.INTERIORS.pop();
        for (const f of s.etapas.splice(0)) {
          await new Promise(r => setTimeout(r, 50));
          const t2 = performance.now(), e = f(); for (const b of e.colisores) b.vsSala = s; tirarColisores(e); s.colisores.push(...e.colisores);
          for (const g of e.grupos) { vestir(s, g); s.grupos.push(g); } est.montarMs = Math.max(est.montarMs, Math.round(performance.now() - t2));
        }
        await respiro();
      }
      const t1 = performance.now(), novos = [];
      for (const [, m] of vizinhos(s)) for (const c of [m].flat()) { const r = c.userData.vsBase ? c : recortado(c); if (!prontos.has(r)) novos.push(r); }
      const lote = [...new Set(novos)].map(m => [vizinhos(s).find(([, w]) => [w].flat().some(c => recortados.get(c) === m))[0], m]);
      if (lote.length) await compilar(lote);
      for (const [, m] of lote) prontos.add(m);
      if (!s.feita) { const l = []; for (const g of s.grupos) g.traverse(o => { if (o.isMesh) l.push([o, o.material]); }); await compilar(l); s.feita = true; }
      est.prepararMs = Math.max(est.prepararMs, Math.round(performance.now() - t1));
      ligar(s);
      for (const faz of s.fila.splice(0)) { await new Promise(r => setTimeout(r, 90)); const o = faz(); o.visible = false; o.updateMatrixWorld(true); s.pessoas.push(o); }
    } catch (e) { est.falhas++; est.erro = String(e.stack ?? e).slice(0, 300); L.continuoFalhou?.(q); ruins.add(q.k); }
    montando = false;
  }
  const ruins = new Set();
  /** Compila sem parar o quadro e com as luzes da cena na identidade do shader; as malhas não precisam estar visíveis. */
  async function compilar(l) {
    const visita = f => { for (const [o, m] of l) { const a = o.material; o.material = m; try { f(o); } finally { o.material = a; } } };
    const alvo = R.getRenderTarget();
    let p;
    try { if (alvoCena) R.setRenderTarget(alvoCena); p = R.compileAsync({ traverse: visita, traverseVisible() { } }, d.camera, d.scene); } finally { R.setRenderTarget(alvo); }
    await Promise.race([p, new Promise(r => setTimeout(r, 15000))]);
  }
  let alvoCena = null;
  /** Malhas da cidade que passam pelo volume da sala ou pelo vão. */
  function vizinhos(s) {
    const raiz = d.scene.getObjectByName("ilha-real"), r = [], c = new T.Vector3();
    raiz?.traverse(o => {
      if (!o.isMesh || o.isSkinnedMesh || !o.material || o.name === "letreiros") return;
      const m0 = [o.material].flat()[0]; if (!m0.isMeshStandardMaterial) return;
      if (o.name !== "portas") {
        if (o.isInstancedMesh) {                                  // árvores e postes: os que caem dentro da sala somem de dentro dela
          if (!o.boundingSphere) return;
          c.copy(o.boundingSphere.center).applyMatrix4(o.matrixWorld);
          if (Math.hypot(c.x - s.cx, c.z - s.cz) <= o.boundingSphere.radius + s.raio) r.push([o, o.material]);
          return;
        }
        const g = o.geometry; if (!g.attributes.position?.count) return;
        if (!g.boundingSphere) { if (g.attributes.position.count > 4e5) return; g.computeBoundingSphere(); }
        c.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);
        if (Math.hypot(c.x - s.cx, c.z - s.cz) > g.boundingSphere.radius + s.raio) return;
      }
      r.push([o, o.material]);
    });
    return r;
  }
  function trocar(s) {
    s.trocados ??= new Map();
    const faltam = [];
    for (const [o, m] of vizinhos(s)) {
      const l = [m].flat(); if (l[0].userData.vsBase) continue;
      const n = l.map(recortado); if (n.some(c => !prontos.has(c))) { faltam.push(...n.map(c => [o, c])); continue; }
      s.trocados.set(o, m); o.material = Array.isArray(m) ? n : n[0];
    }
    if (faltam.length && !s.preparando) { s.preparando = true; compilar(faltam).then(() => { for (const [, c] of faltam) prontos.add(c); s.preparando = false; }); }
  }
  function tirarColisores(s) {
    const col = d.col, fora = new Set(s.colisores);
    for (const b of s.colisores) {
      const r = b.t === 1 ? b.r : Math.hypot(b.hx, b.hz), n = col.cell;
      for (let i = Math.floor((b.x - r) / n); i <= Math.floor((b.x + r) / n); i++) for (let j = Math.floor((b.z - r) / n); j <= Math.floor((b.z + r) / n); j++) { const k = col._key(i, j), l = col.map.get(k); if (l?.includes(b)) col.map.set(k, l.filter(c => !fora.has(c))); }
    }
    col.all = col.all.filter(b => !fora.has(b));
  }
  function ligar(s) {
    if (ativa && ativa !== s) desligar();
    ativa = s; s.usada = performance.now();
    for (const b of s.colisores) d.col._insert(b, b.t === 1 ? b.r : Math.hypot(b.hx, b.hz));
    trocar(s); s.grupos.forEach(g => { g.visible = true; });
    I.definirSala({ y: s.y, contem: (x, z) => { const [l, f] = local(s, x, z); return s.presente && f < .1 && naSala(s, l, Math.min(f, -s.rec)); } });
    L.quadro(performance.now() + 1e3);
  }
  function desligar() {
    const s = ativa; if (!s) return;
    if (dentro) sair();
    ativa = null; s.presente = s.rua.presente = false; tirarColisores(s);
    for (const [o, m] of s.trocados ?? []) if ([o.material].flat()[0].userData.vsBase) o.material = m;
    s.trocados = null; s.grupos.forEach(g => { g.visible = false; }); U.uPS.value.z = 0;
    I.definirSala(null);
    if (salas.size > GUARDA) { const [k, v] = [...salas].sort((a, b) => a[1].usada - b[1].usada)[0]; if (v !== s) { salas.delete(k); for (const g of v.grupos) { g.parent?.remove(g); g.traverse(o => { if (o.isMesh && !v.pessoas.some(p => { let a = o; while (a) { if (a === p) return true; a = a.parent; } return false; })) o.geometry.dispose(); }); } } }
  }
  function entrar(s) { dentro = s; est.entradas++; for (const r of s.salas) d.INTERIORS.push(r); L.visitou(s.q); som(true); }
  function sair() { const s = dentro; dentro = null; for (const r of s.salas) { const k = d.INTERIORS.indexOf(r); if (k >= 0) d.INTERIORS.splice(k, 1); } som(false); }
  function som(v) { const a = d.audio; if (abafado === v || !a?.ctx) return; abafado = v; try { a.ambLP?.frequency.setTargetAtTime(v ? 160 : 500, a.ctx.currentTime, .35); } catch { /* sem áudio */ } }

  // ---------------------------------------------------------------- a cada quadro
  /** Quem procura colisão no vão ou na sala encontra as paredes da sala; fora dali, as do prédio. */
  function colisao() {
    const col = d.col, procura = col.query;
    col.query = function (x, z, r, f) {
      const s = ativa;
      if (!s || Math.abs(x - s.q.x) > 70 || Math.abs(z - s.q.z) > 70) return procura.call(this, x, z, r, f);
      const [l, fr] = local(s, x, z), sala = s.presente && naSala(s, l, fr), vao = r <= 1.6 && noVao(s, l, fr);
      if (sala || vao) return procura.call(this, x, z, r, b => { if (b.vsSala === s || !sala && !b.vsSala && b.tag !== "bld" && b.tag !== "parede") f(b); });
      return procura.call(this, x, z, r, b => { if (!b.vsSala) f(b); });
    };
  }
  function escolher() {
    const p = d.player, x = p.pos.x, z = p.pos.z;
    if (d.state !== "play" || p.mode === "car" && Math.abs(p.car?.speed ?? 0) > 6) { if (ativa && !dentro && Math.hypot(x - ativa.q.x, z - ativa.q.z) > SOLTA) desligar(); return; }
    if (ativa) { trocar(ativa); if (dentro) return; }
    const dist = q => Math.hypot(x - q.x, z - q.z), q = L.perto(x, z, PERTO).find(q => L.continuo(q) && !ruins.has(q.k) && local({ q }, x, z)[1] > -.5);
    if (ativa && (dist(ativa.q) > SOLTA || q && q !== ativa.q && !salas.get(q.k)?.presente && dist(q) + 3 < dist(ativa.q))) desligar();
    if (q && !montando && !ativa && I.tiles.get(Math.floor((q.x - I.OX) / I.LADO) + "_" + Math.floor(q.z / I.LADO))?.montado) abrir(q);      // piso e fachada só valem com o ladrilho pronto
  }
  function quadro(cam) {
    const s = ativa, agora = performance.now(), dt = Math.min(.1, (agora - tAnt) / 1000); tAnt = agora;
    exposicao += ((dentro ? 1.24 : 1) - exposicao) * Math.min(1, dt * 1.5); luz += ((dentro ? .33 : .30) - luz) * Math.min(1, dt * 1.5);
    if (R.toneMappingExposure !== exposta) R.toneMappingExposure = exposta = R.toneMappingExposure * exposicao;      // parado, o jogo não refaz a exposição
    U.uSala.value = luz;
    if (!s) { U.uPS.value.z = 0; return; }
    // onde está a pessoa
    const p = d.player.pos, [l, f] = local(s, p.x, p.z), altura = p.y > s.y - 1.2 && p.y < s.y + s.H + .5, pe = d.player.mode === "foot" || d.player.mode === "dead";
    s.presente = s.rua.presente = pe && altura && (noVao(s, l, f) || s.presente && naSala(s, l, f));
    const naDeDentro = s.presente && f < -s.rec - .15;
    if (naDeDentro && !dentro) entrar(s); else if (!naDeDentro && dentro && (f > -s.rec + .1 || !s.presente)) sair();
    // porta: abre sozinha
    const querAbrir = pe && altura && Math.abs(l) < s.dw + 1.6 && Math.abs(f + s.rec) < 3.1 ? 1 : s.igreja && Math.hypot(l, f) < 18 ? 1 : 0;
    if (querAbrir && s.abre < .02 && !s.giro) d.audio?.door?.();
    s.abre += Math.sign(querAbrir - s.abre) * Math.min(Math.abs(querAbrir - s.abre), dt * 2.6);
    const e = s.abre * s.abre * (3 - 2 * s.abre);
    s.portas.userData.folhas.forEach((o, k) => { const lado = k ? 1 : -1; if (s.giro) o.rotation.y = lado * e * 1.65; else o.position.x = lado * e * (s.dw - .12); o.updateMatrix(); }); s.portas.updateMatrixWorld(true);
    // de que lado está o olho
    const c = cam.position, [cl, cf] = local(s, c.x, c.z), cy = c.y - s.y, olhoDentro = cf < .06 && cf > -s.prof - .5 && Math.abs(cl) < s.W + .4 && cy < s.H + .5 && cy > -1, visivel = olhoDentro || cf >= .06;
    s.grupos.forEach(g => { g.visible = visivel; });
    U.uAndar.value = s.piso2 || 0; U.uPiso.value = s.tabua ?? (/igreja|bar|cafe|restaurante|escola|cultura|hotel/.test(s.q.cat) && !/mcdonald|burger|subway/i.test(s.q.nome) ? 0 : 1); U.uPO.value.set(s.q.x, s.y, s.q.z); U.uPN.value.set(s.q.nx, s.q.nz, olhoDentro ? 1 : 0); U.uPV.value.set(s.OW, s.OH, s.prof); U.uPS.value.set(s.W, s.H, visivel ? 1 : 0);
    // pessoas da sala não passam pelo corte: só aparecem se o olhar até elas cruza o vão
    for (const o of s.pessoas) {
      if (olhoDentro) { o.visible = true; continue; }
      if (o.userData.soDentro) { o.visible = false; continue; }
      const [ol, of] = local(s, o.position.x, o.position.z), k = cf / (cf - of), a = cl + (ol - cl) * k, y = cy + (1.1 - cy) * k;
      o.visible = visivel && Math.hypot(cl, cf) < 22 && Math.abs(a) < s.OW - .25 && y < s.OH - .3 && y > .1;
    }
  }
  /** Ainda na tela de carregamento: os dois tipos de shader do portal, com um desenho de ensaio, para a primeira porta não esperar. */
  async function aquecer() {
    tentar(); if (!d) return; const t0 = performance.now(); alvoCena = window.MTAPrecompile?.alvo?.() ?? null;
    const raiz = d.scene.getObjectByName("ilha-real"), vistos = new Set(), l = [];
    raiz?.traverse(o => { if (!o.isMesh || o.name === "letreiros" || ![o.material].flat()[0]?.isMeshStandardMaterial) return; for (const m of [o.material].flat()) { const k = (m.customProgramCacheKey?.() ?? "") + !!m.map + !!m.normalMap + m.side + !!o.isInstancedMesh; if (!vistos.has(k)) { vistos.add(k); l.push([o, recortado(m)]); } } });
    const sala = window.MTACidadeKit.places[0]?.group; sala?.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && !vistos.has(o.material)) { vistos.add(o.material); l.push([o, adaptado(o.material)]); } });
    if (l.length) await compilar(l);
    // o driver só termina o shader no primeiro desenho: troca, desenha escondido e desfaz
    const era = l.map(([o]) => [o, o.material]); for (const [o, m] of l) o.material = m;
    const a0 = R.getRenderTarget();
    try { R.setRenderTarget(alvoCena); R.render(d.scene, d.camera); } finally { R.setRenderTarget(a0); for (const [o, m] of era) o.material = m; }
    for (const [, m] of l) prontos.add(m);
    est.aquecidos = l.length; est.aquecerMs = Math.round(performance.now() - t0);
  }
  function instalar(dbg) {
    d = dbg; T = d.T3; R = d.renderer; const vet = () => ({ value: new T.Vector3() });
    U = { uPO: vet(), uPN: vet(), uPV: vet(), uPS: vet(), uSala: { value: luz }, uPiso: { value: 1 }, uAndar: { value: 0 } };
    colisao();
    const antes = d.scene.onBeforeRender;
    d.scene.onBeforeRender = function (r, cena, cam, alvo) {
      antes?.apply(this, arguments);
      if (cam !== d.camera || quadroVisto === R.info.render.frame) return;
      quadroVisto = R.info.render.frame; alvoCena = alvo ?? null;
      try { quadro(cam); } catch (e) { est.falhas++; est.erro = String(e.stack ?? e).slice(0, 300); }
    };
    setInterval(() => { try { escolher(); } catch (e) { est.falhas++; est.erro = String(e.stack ?? e).slice(0, 300); } }, 250);
  }
  const tentar = () => { const dbg = window.__mtaDebug; if (d || !dbg?.renderer || !dbg.scene || !dbg.camera || !window.MTACidadeKit) return; clearInterval(espera); instalar(dbg); };
  const espera = setInterval(() => { if (window.__mtaDebug?.state !== "loading") tentar(); }, 100);
  return Object.freeze({ est, ligado: true, aquecer, aberta: q => ativa?.q === q, get ativa() { return ativa; }, get dentro() { return dentro; }, local });
})();
