/* Corrida da Ilha · garagem. Reaproveita os modelos 3D do Manezinho TA (assets/manezinho), carregados sob demanda. */
window.CorridaCarros = (() => {
  "use strict";
  const T = THREE;
  const BASE = "assets/manezinho/";

  /* Desempenho arcade: vmax em km/h, acel em m/s² (arrancada), grip lateral em g, freio em m/s². */
  const CATALOGO = [
    { id: "f1", nome: "Fórmula 1", sub: "Monoposto da pista · todas as cores", fonte: "local", chave: "formula-pista", foto: "formula-pista",
      L: 5.5, W: 2.01, H: .95, vmax: 345, acel: 13, grip: 2.35, freio: 26, esterco: .5, cam: [6.4, 1.85], f1: true },
    { id: "ferrari", nome: "Ferrari 458 Italia", sub: "V8 aspirado · 570 cv", fonte: "frota", chave: "ferrari-458-italia",
      L: 4.527, W: 1.937, H: 1.213, vmax: 325, acel: 9.6, grip: 1.42, freio: 13, esterco: .55, cor: 0xad151c },
    { id: "supercar", nome: "Supercarro de motor central", sub: "Cunha de fibra de carbono", fonte: "cupes", chave: "vinish-supercar",
      L: 4.46, W: 1.98, H: 1.16, vmax: 330, acel: 9.9, grip: 1.4, freio: 13, esterco: .55, cor: 0xf3c329 },
    { id: "gt", nome: "Grand tourer", sub: "Cupê longo de estrada", fonte: "cupes", chave: "vinish-grand-tourer",
      L: 4.78, W: 1.94, H: 1.33, vmax: 310, acel: 8.8, grip: 1.3, freio: 12, esterco: .55, cor: 0x6e2439 },
    { id: "jdm", nome: "Cupê JDM preparado", sub: "Turbo, aerofólio e alma de drift", fonte: "local", chave: "exp-jdm-tuner-sports-car", foto: "jdm-tuner-sports-car",
      L: 4.46, W: 1.84, H: 1.33, vmax: 290, acel: 9.2, grip: 1.33, freio: 12, esterco: .6, tinta: "matiz", baseMatiz: .74 },
    { id: "muscle", nome: "Muscle coupé", sub: "V8 clássico com faixas", fonte: "cupes", chave: "vinish-muscle-coupe",
      L: 4.87, W: 1.96, H: 1.37, vmax: 295, acel: 9.3, grip: 1.15, freio: 11, esterco: .55, cor: 0xd8551f },
    { id: "mint", nome: "Muscle moderno (Mint)", sub: "Pintura sobre textura original", fonte: "cupes", chave: "mint-modern-muscle",
      L: 4.9, W: 1.98, H: 1.46, vmax: 300, acel: 9.1, grip: 1.18, freio: 11.5, esterco: .55, tinta: "tingir" },
    { id: "sedan", nome: "Sedã esportivo", sub: "Quatro portas, bravo", fonte: "cupes", chave: "vinish-sport-sedan",
      L: 4.81, W: 1.94, H: 1.45, vmax: 285, acel: 8.2, grip: 1.22, freio: 11.5, esterco: .55, cor: 0x858d97 },
    { id: "cruze", nome: "Cruze LTZ 2014", sub: "O favorito do Manezinho", fonte: "frota", chave: "cruze-ltz-2014",
      L: 4.6, W: 1.797, H: 1.475, vmax: 220, acel: 6.2, grip: 1.05, freio: 10, esterco: .6, cor: 0xf6f4f1 },
  ];
  const porId = Object.fromEntries(CATALOGO.map(c => [c.id, c]));

  const CORES = [
    ["Vermelho corsa", 0xc8121c], ["Amarelo", 0xf3c329], ["Laranja", 0xf26a1b], ["Rosa entardecer", 0xff4f7b],
    ["Roxo", 0x6a3fb5], ["Azul Ilha", 0x1d5fbf], ["Azul-piscina", 0x1fb7b3], ["Verde", 0x1f8a4c],
    ["Verde-limão", 0x8fd33a], ["Branco", 0xf3f1ec], ["Prata", 0xb8bcc2], ["Grafite", 0x4a4d53],
    ["Preto", 0x16171a], ["Vinho", 0x6e2439], ["Dourado", 0xd9ad4f], ["Bronze", 0x9a6a3a],
  ];
  const ACABAMENTOS = {
    metalico: { nome: "Metálico", metalness: .55, roughness: .32, clearcoat: 1, clearcoatRoughness: .08 },
    brilho: { nome: "Brilho", metalness: .15, roughness: .28, clearcoat: 1, clearcoatRoughness: .05 },
    fosco: { nome: "Fosco", metalness: .2, roughness: .72, clearcoat: 0, clearcoatRoughness: .5 },
    cromado: { nome: "Cromado", metalness: .88, roughness: .2, clearcoat: .6, clearcoatRoughness: .05, env: 1.7 },
  };
  /* Pinturas do Fórmula 1: primária, secundária, detalhe. Nomes por cor, sem marcas. */
  const PINTURAS_F1 = [
    ["Rosso", 0xcf1627, 0x272426, 0xf6ca45], ["Papaia", 0xf68a20, 0x242832, 0x5ec4ed], ["Azul energético", 0x1a315e, 0xb82336, 0xf8c63b],
    ["Prata flecha", 0xaec4cd, 0x292d32, 0x25c6b5], ["Verde britânico", 0x0f5c46, 0x0b2a22, 0xcfe85a], ["Azul royal", 0x1767d4, 0xf2f2f2, 0xd0202a],
    ["Rosa e azul", 0xf06bb0, 0x1d3fa8, 0xffffff], ["Branco e vermelho", 0xf2f2f2, 0xc8121c, 0x16171a], ["Preto e ouro", 0x111114, 0xd9ad4f, 0xd9ad4f],
    ["Dourado", 0xd9ad4f, 0xa9752e, 0xffe4a0], ["Manezinho", 0x140d22, 0xff4f7b, 0xffd166], ["Ilha (azul-piscina)", 0x1fb7b3, 0x140d22, 0xff8a3d],
    ["Verde-limão", 0x8fd33a, 0x16171a, 0xffffff], ["Laranja e azul", 0xff7a1a, 0x1d3fa8, 0xffffff], ["Bordô", 0x7a1530, 0xe8e2d6, 0xd9ad4f],
    ["Lilás", 0x8c6ad9, 0x232032, 0xffd166],
  ];

  /* ---------- Carregamento das fontes ---------- */
  let fila = Promise.resolve();
  const carregados = new Set();
  const locais = new Map();
  function script(url) {
    return new Promise((ok, falha) => {
      const s = document.createElement("script");
      s.src = url;
      s.onload = () => { s.remove(); ok(); };
      s.onerror = () => { s.remove(); falha(new Error("Não carregou " + url)); };
      document.head.append(s);
    });
  }
  function garantirFonte(def) {
    const url = def.fonte === "frota" ? BASE + "frota-modelos.js?v=20261219p"
      : def.fonte === "cupes" ? BASE + "frota-cupes.js?v=bf1593ca5bee"
      : BASE + "modelos-extras/" + def.chave + "-v1.js";
    if (carregados.has(url)) return fila;
    carregados.add(url);
    fila = fila.then(async () => {
      if (def.fonte === "local") {
        window.MTALocalModels = window.MTALocalModels || { define(nome, dados) { locais.set(nome, dados); } };
        await script(url);
      } else {
        const antes = window.MTAVehicleData || {};
        await script(url);
        // frota-modelos.js recria o objeto: junta com o que já havia.
        window.MTAVehicleData = Object.assign({}, antes, window.MTAVehicleData);
      }
    }).catch(e => { carregados.delete(url); throw e; });
    return fila;
  }
  function bytes(b64) {
    const bin = atob(b64), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u;
  }
  let loader = null;
  async function gltf() {
    if (!loader) {
      await T.MeshoptDecoder.ready;
      loader = new T.GLTFLoader();
      loader.setMeshoptDecoder(T.MeshoptDecoder);
    }
    return loader;
  }

  /* ---------- Moldes (um por modelo, normalizados) ---------- */
  const moldes = new Map();
  function preparar(id) {
    const def = porId[id];
    if (moldes.has(id)) return moldes.get(id);
    const p = (async () => {
      await garantirFonte(def);
      const ld = await gltf();
      let fontes;
      if (def.fonte === "local") {
        const d = locais.get(def.chave);
        if (!d) throw new Error("Modelo ausente: " + def.chave);
        fontes = Array.isArray(d) ? d : [d];
      } else {
        const d = window.MTAVehicleData?.[def.chave];
        if (!d) throw new Error("Modelo ausente: " + def.chave);
        fontes = [d];
      }
      const cenas = [];
      for (const f of fontes) cenas.push((await ld.parseAsync(bytes(f).buffer, "")).scene);
      return normalizar(def, cenas);
    })();
    moldes.set(id, p);
    p.catch(() => moldes.delete(id));
    return p;
  }

  const rodaNome = /^wheel_(FL|FR|RL|RR)$/i;
  function rodasDe(cena) {
    const out = {};
    cena.traverse(n => { const m = rodaNome.exec(n.name); if (m && !out[m[1].toUpperCase()]) out[m[1].toUpperCase()] = n; });
    return out;
  }
  function normalizar(def, cenas) {
    const principal = cenas[0];
    principal.updateMatrixWorld(true);
    const rodas = rodasDe(principal);
    const centro = n => new T.Box3().setFromObject(n).getCenter(new T.Vector3());
    let yaw = 0;
    if (rodas.FL && rodas.RL) {
      const f = centro(rodas.FL).add(centro(rodas.FR || rodas.FL)).multiplyScalar(.5);
      const r = centro(rodas.RL).add(centro(rodas.RR || rodas.RL)).multiplyScalar(.5);
      yaw = Math.atan2(f.x - r.x, f.z - r.z);
    }
    // Cada nível de detalhe recebe o mesmo ajuste: frente para +Z, chão em y=0, comprimento real.
    const ajuste = new T.Group();
    ajuste.rotation.y = -yaw;
    ajuste.add(principal);
    ajuste.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(ajuste);
    const size = box.getSize(new T.Vector3());
    const s = def.L / size.z;
    const meio = box.getCenter(new T.Vector3());
    const pos = new T.Vector3(-meio.x * s, -box.min.y * s, -meio.z * s);
    cenas.forEach(c => {
      c.traverse(n => {
        if (!n.isMesh) return;
        n.castShadow = true;
        n.receiveShadow = false;
        const mats = Array.isArray(n.material) ? n.material : [n.material];
        for (const m of mats) if (m) { m.envMapIntensity = /glass|mirror|chrome/i.test(m.name) ? .9 : .8; }
      });
    });
    return { def, cenas, yaw, escala: s, pos, tamanho: size.multiplyScalar(s) };
  }

  /* ---------- Pintura ---------- */
  const ehTinta = nome => /^paint(_body)?(\.\d+)?$/i.test(nome || "");
  function aplicarAcabamento(m, acab) {
    const a = ACABAMENTOS[acab] || ACABAMENTOS.metalico;
    m.metalness = a.metalness; m.roughness = a.roughness;
    m.envMapIntensity = a.env || .8;
    if ("clearcoat" in m) { m.clearcoat = a.clearcoat; m.clearcoatRoughness = a.clearcoatRoughness; }
  }
  /* Shader para modelos com pintura em textura: gira o matiz (JDM) ou tinge as partes claras sem cor (Mint). */
  function shaderTinta(m, modo, baseMatiz) {
    m.userData.tinta = { cor: { value: new T.Color(1, 1, 1) }, ativo: { value: 0 }, base: { value: baseMatiz || 0 } };
    m.onBeforeCompile = sh => {
      sh.uniforms.tCor = m.userData.tinta.cor;
      sh.uniforms.tAtivo = m.userData.tinta.ativo;
      sh.uniforms.tBase = m.userData.tinta.base;
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>
          uniform vec3 tCor; uniform float tAtivo; uniform float tBase;
          vec3 rgb2hsv(vec3 c){ vec4 K=vec4(0.,-1./3.,2./3.,-1.); vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g));
            vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r)); float d=q.x-min(q.w,q.y); float e=1e-10;
            return vec3(abs(q.z+(q.w-q.y)/(6.*d+e)),d/(q.x+e),q.x); }
          vec3 hsv2rgb(vec3 c){ vec4 K=vec4(1.,2./3.,1./3.,3.); vec3 p=abs(fract(c.xxx+K.xyz)*6.-K.www); return c.z*mix(K.xxx,clamp(p-K.xxx,0.,1.),c.y); }`)
        .replace("#include <map_fragment>", `#include <map_fragment>
          if (tAtivo > .5) {
            vec3 hsv = rgb2hsv(diffuseColor.rgb);
            vec3 alvo = rgb2hsv(tCor);
            ${modo === "matiz"
              ? `float m = smoothstep(.18, .35, hsv.y) * (1. - smoothstep(.06, .16, abs(fract(hsv.x - tBase + .5) - .5)) * 0.);
                 m = smoothstep(.2, .38, hsv.y);
                 vec3 novo = hsv2rgb(vec3(alvo.x, mix(hsv.y, alvo.y, .7), hsv.z * mix(.6, 1.5, alvo.z)));
                 diffuseColor.rgb = mix(diffuseColor.rgb, novo, m);`
              : `float l = dot(diffuseColor.rgb, vec3(.299,.587,.114));
                 float m = smoothstep(.05, .14, l) * (1. - smoothstep(.22, .42, hsv.y));
                 vec3 novo = tCor * (.3 + l * 1.05);
                 diffuseColor.rgb = mix(diffuseColor.rgb, novo, m);`}
          }`);
    };
    m.customProgramCacheKey = () => "tinta-" + modo;
  }

  /* ---------- Montagem de um carro ---------- */
  function montar(molde, pintura) {
    const def = molde.def;
    const raiz = new T.Group();
    const corpo = new T.Group();
    raiz.add(corpo);
    const holder = new T.Group();
    holder.scale.setScalar(molde.escala);
    holder.position.copy(molde.pos);
    const giro = new T.Group();
    giro.rotation.y = -molde.yaw;
    holder.add(giro);
    corpo.add(holder);
    const niveis = molde.cenas.map(c => c.clone(true));
    niveis.forEach((n, k) => { giro.add(n); n.visible = k === 0; });
    raiz.updateMatrixWorld(true);

    // Materiais próprios deste carro (pintura e lanternas).
    const tintas = [], lanternas = [], farois = [], texturizados = [], f1 = { primaria: [], secundaria: [], detalhe: [], capacete: [], macacao: [] };
    const cache = new Map();
    const proprio = m => {
      if (!cache.has(m)) cache.set(m, m.clone());
      return cache.get(m);
    };
    for (const nivel of niveis) nivel.traverse(n => {
      if (!n.isMesh) return;
      const arr = Array.isArray(n.material) ? n.material : [n.material];
      const novo = arr.map(m => {
        if (!m) return m;
        const nome = m.name || "";
        if (def.f1) {
          const canal = nome.replace(/_body$/, "");
          const alvo = { paint_primary: "primaria", paint_secondary: "secundaria", paint_accent: "detalhe", helmet: "capacete", suit: "macacao" }[canal];
          if (alvo) { const c = proprio(m); if (!f1[alvo].includes(c)) f1[alvo].push(c); return c; }
          if (/rain_light/.test(nome)) { const c = proprio(m); if (!lanternas.includes(c)) lanternas.push(c); return c; }
          return m;
        }
        if (ehTinta(nome)) { const c = proprio(m); if (!tintas.includes(c)) tintas.push(c); return c; }
        if (/lamp_red|lens_red|lights_red|^lamp_red_body$/i.test(nome)) { const c = proprio(m); if (!lanternas.includes(c)) lanternas.push(c); return c; }
        if (/light_front|lamp_front|^lights$/i.test(nome)) { const c = proprio(m); if (!farois.includes(c)) farois.push(c); return c; }
        if (def.tinta && m.map) {
          const c = proprio(m);
          if (!texturizados.includes(c)) { shaderTinta(c, def.tinta, def.baseMatiz); texturizados.push(c); }
          return c;
        }
        return m;
      });
      n.material = Array.isArray(n.material) ? novo : novo[0];
    });
    for (const l of lanternas) { if (!l.emissive) continue; l.emissive.setHex(0xff2010); l.emissiveIntensity = .15; }
    for (const f of farois) { if (!f.emissive) continue; f.emissive.setHex(0xfff2d8); f.emissiveIntensity = .2; }

    // Rodas articuladas: um pivô por roda (direção + giro) no centro geométrico da roda.
    const rodas = [];
    const rodasPorNivel = niveis.map(rodasDe);
    for (const canto of ["FL", "FR", "RL", "RR"]) {
      const ref = rodasPorNivel[0][canto];
      if (!ref) continue;
      const box = new T.Box3().setFromObject(ref);
      const c = box.getCenter(new T.Vector3());
      const r = Math.max(.2, (box.max.y - box.min.y) / 2);
      const esterco = new T.Group();
      const spin = new T.Group();
      corpo.add(esterco);
      esterco.position.copy(corpo.worldToLocal(c.clone()));
      esterco.add(spin);
      esterco.updateMatrixWorld(true);
      for (const rn of rodasPorNivel) if (rn[canto]) spin.attach(rn[canto]);
      rodas.push({ esterco, spin, frente: canto[0] === "F", r });
    }

    const carro = {
      def, raiz, corpo, rodas, niveis, nivel: 0, tintas, f1, lanternas, farois, texturizados,
      setNivel(k) {
        k = Math.min(k, niveis.length - 1);
        if (k === this.nivel) return;
        this.nivel = k;
        niveis.forEach((n, i) => { n.visible = i === k; });
      },
      pintar(p) { pintar(this, p); },
      freio(on, noite) {
        for (const l of lanternas) if (l.emissive) l.emissiveIntensity = on ? 2.6 : noite ? .9 : .15;
      },
      farol(on) { for (const f of farois) if (f.emissive) f.emissiveIntensity = on ? 3 : .2; },
      girar(v, dt, esterco) {
        for (const r of rodas) {
          r.spin.rotation.x += v * dt / r.r;
          if (r.frente) r.esterco.rotation.y = esterco;
        }
      },
    };
    if (pintura) carro.pintar(pintura);
    return carro;
  }

  function pintar(carro, p) {
    const def = carro.def;
    if (def.f1) {
      const [_, a, b, c] = p.livery || PINTURAS_F1[0];
      const cores = { primaria: p.primaria ?? a, secundaria: p.secundaria ?? b, detalhe: p.detalhe ?? c };
      for (const m of carro.f1.primaria) { m.color.setHex(cores.primaria); aplicarAcabamento(m, p.acabamento || "brilho"); }
      for (const m of carro.f1.secundaria) { m.color.setHex(cores.secundaria); aplicarAcabamento(m, p.acabamento || "brilho"); }
      for (const m of carro.f1.detalhe) { m.color.setHex(cores.detalhe); aplicarAcabamento(m, p.acabamento || "brilho"); }
      for (const m of carro.f1.capacete) m.color.setHex(cores.detalhe);
      for (const m of carro.f1.macacao) m.color.setHex(cores.primaria);
      return;
    }
    if (p.cor == null) {
      for (const m of carro.texturizados) m.userData.tinta.ativo.value = 0;
      for (const m of carro.tintas) { const o = m.userData.original || (m.userData.original = { c: m.color.getHex() }); m.color.setHex(o.c); }
      if (def.cor != null && !carro.tintas.length) return;
      return;
    }
    for (const m of carro.tintas) {
      if (!m.userData.original) m.userData.original = { c: m.color.getHex() };
      m.color.setHex(p.cor);
      aplicarAcabamento(m, p.acabamento);
    }
    for (const m of carro.texturizados) {
      m.userData.tinta.cor.value.setHex(p.cor);
      m.userData.tinta.ativo.value = 1;
      const a = ACABAMENTOS[p.acabamento] || ACABAMENTOS.metalico;
      m.metalness = Math.min(a.metalness, .6); m.roughness = Math.max(a.roughness, .3);
    }
  }

  function descartar(carro) {
    carro.raiz.removeFromParent();
    for (const m of [...carro.tintas, ...carro.lanternas, ...carro.farois, ...carro.texturizados, ...Object.values(carro.f1).flat()]) m.dispose();
  }

  return { CATALOGO, porId, CORES, ACABAMENTOS, PINTURAS_F1, preparar, montar, descartar };
})();
