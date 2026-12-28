/* Vale dos Sinos GTA — o que não se vê não vai para a placa de vídeo.
     1. oclusão: carro ou pedestre inteiro atrás de um prédio não é desenhado. O teste é feito na CPU, do olho até três pontos de cada um
        (centro e duas laterais com folga, para já estar visível quando dobra a esquina), contra as caixas dos prédios que o jogo usa na colisão;
     2. tamanho na tela: peça de carro ou de pessoa com menos de 2 pixels (porca de roda, disco de freio, olho de quem está longe) não é enviada.
   A simulação continua igual: só o desenho muda. ?oclusao=0 desliga, para comparar. */
window.VSOclusao = (() => {
  "use strict";
  const est = { testados: 0, ocultos: 0, miudos: 0, ms: 0, erro: "" };
  if (new URLSearchParams(location.search).get("oclusao") === "0") return Object.freeze({ est, ligado: false });
  const PERTO = 16, LONGE = 260, POR_QUADRO = 14;
  let d = null, vez = 0, foco = 500, miudos = 0;
  const oculto = new Map();                // alvo -> true/false
  const escondidos = [];
  const teste = { pausa: false, pixels: 2 };           // pausa: conferência de pixels nos testes; pixels: vs-graficos.js

  /** O segmento (olho → ponto) passa por dentro de algum prédio mais alto que ele? */
  function tapado(col, ax, ay, az, bx, by, bz) {
    const n = col.cell, dx = bx - ax, dz = bz - az, comp = Math.hypot(dx, dz), passos = Math.ceil(comp / (n * .5)); let antes = NaN;
    for (let k = 0; k <= passos; k++) {
      const t = k / passos, i = Math.floor((ax + dx * t) / n), j = Math.floor((az + dz * t) / n), ch = col._key(i, j);
      if (ch === antes) continue; antes = ch;
      const l = col.map.get(ch); if (!l) continue;
      for (const b of l) {
        if (b.t !== 0 || b.tag !== "bld" || b.y1 - b.y0 < 3 || b.hx < 1.5 || b.hz < 1.5) continue;
        // recuo de 40 cm: a caixa de colisão pode ser um pouco maior que a parede desenhada
        const hx = b.hx - .4, hz = b.hz - .4, X = ax - b.x, Z = az - b.z, ox = X * b.c + Z * b.s_, oz = -X * b.s_ + Z * b.c, vx = dx * b.c + dz * b.s_, vz = -dx * b.s_ + dz * b.c;
        let t0 = 0, t1 = 1;
        if (Math.abs(vx) < 1e-6) { if (Math.abs(ox) > hx) continue; } else { const p = (-hx - ox) / vx, q = (hx - ox) / vx; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); }
        if (Math.abs(vz) < 1e-6) { if (Math.abs(oz) > hz) continue; } else { const p = (-hz - oz) / vz, q = (hz - oz) / vz; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); }
        if (t0 <= 0 || t1 >= 1 || t1 - t0 < .002) continue;                       // olho ou alvo dentro da caixa não vale
        const h0 = ay + (by - ay) * t0, h1 = ay + (by - ay) * t1;
        if (Math.max(h0, h1) < b.y1 - .6 && Math.min(h0, h1) > b.y0 - .5) return true;
      }
    }
    return false;
  }
  function testar(o, c, col) {
    const p = o.pos, dx = p.x - c.x, dz = p.z - c.z, r = Math.hypot(dx, dz);
    if (r < PERTO || r > LONGE) return false;
    const carro = Boolean(o.t), folga = carro ? (o.t.L ?? 4.5) * .5 + 1.6 + (o.speed ?? 0) * .12 : 1.6, alto = p.y + (carro ? (o.t.H ?? 1.6) + .3 : 2), px = -dz / r * folga, pz = dx / r * folga;
    return tapado(col, c.x, c.y, c.z, p.x, alto, p.z) && tapado(col, c.x, c.y, c.z, p.x + px, alto, p.z + pz) && tapado(col, c.x, c.y, c.z, p.x - px, alto, p.z - pz);
  }
  const corpo = o => o.group ?? o.H?.root ?? o.root ?? o.actor?.root ?? null;
  function antes(cam) {
    const t0 = performance.now(), c = cam.position, col = d.col, eu = d.player?.car, l = [...d.traffic?.cars ?? [], ...d.traffic?.peds ?? []];
    foco = innerHeight * d.renderer.getPixelRatio() / 2 / Math.tan(cam.fov * Math.PI / 360);
    for (let k = 0; k < Math.min(POR_QUADRO, l.length); k++) { const o = l[vez++ % l.length]; if (o.pos) oculto.set(o, testar(o, c, col)); }
    est.testados = l.length; est.ocultos = 0;
    for (const o of l) {
      if (o === eu || o.driver === "player" || !oculto.get(o)) continue;
      // quem se aproximou volta na hora, sem esperar a vez no rodízio
      if (Math.hypot(o.pos.x - c.x, o.pos.z - c.z) < PERTO) { oculto.set(o, false); continue; }
      const g = corpo(o); if (g?.visible) { g.visible = false; escondidos.push(g); est.ocultos++; }
    }
    if (oculto.size > 400) { const vivos = new Set(l); for (const o of oculto.keys()) if (!vivos.has(o)) oculto.delete(o); }
    est.miudos = miudos; miudos = 0; est.ms = +(est.ms * .95 + (performance.now() - t0) * .05).toFixed(3);
  }
  const depois = () => { for (const g of escondidos.splice(0)) g.visible = true; };
  /** Menor que o limite na tela? Só para peça solta; malha instanciada, letreiro e ladrilho ficam de fora. */
  function miudo(cam, o, geo) {
    const e = o.matrixWorld.elements, c = cam.position, r2 = (e[12] - c.x) ** 2 + (e[13] - c.y) ** 2 + (e[14] - c.z) ** 2;
    if (r2 < 100) return false;
    if (o.isSkinnedMesh) return r2 > 324 && (o.userData.vsRosto ??= /low-poly|hairline|eyebrow|eyelash|teeth|tongue/i.test(o.name));
    const s = geo.boundingSphere; if (!s || s.radius > 1.2) return false;
    const esc = Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6]));
    const r = s.radius * esc; return r < .6 && (r * 2 * foco) ** 2 < teste.pixels * teste.pixels * r2;
  }
  function instalar(dbg) {
    d = dbg;
    const cena = d.scene, a = cena.onBeforeRender, b = cena.onAfterRender, R = d.renderer, desenha = R.renderBufferDirect;
    cena.onBeforeRender = function (r, s, cam) { a?.apply(this, arguments); if (teste.pausa || cam !== d.camera || d.state !== "play") return; try { antes(cam); } catch (e) { est.erro = String(e.stack ?? e).slice(0, 300); } };
    cena.onAfterRender = function () { b?.apply(this, arguments); depois(); };
    R.renderBufferDirect = function (cam, c, geo, mat, obj, grupo) {
      if (!obj.isInstancedMesh && obj.isMesh && !mat.isMeshDepthMaterial && miudo(cam, obj, geo)) { miudos++; return; }
      return desenha.call(this, cam, c, geo, mat, obj, grupo);
    };
  }
  const espera = setInterval(() => { const dbg = window.__mtaDebug; if (!dbg?.renderer?.renderBufferDirect || !dbg.scene || !dbg.traffic) return; clearInterval(espera); instalar(dbg); }, 80);
  return Object.freeze({ est, ligado: true, tapado, teste, oculto, corpo });
})();
