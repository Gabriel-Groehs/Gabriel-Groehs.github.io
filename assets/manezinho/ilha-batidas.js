/* Floripa TA — batidas: postes e troncos sólidos, navios que não se atravessam e veículo rápido que não fura parede.
   ilha-motor.js chama solidos() quando registra a colisão de um ladrilho; o resto envolve traffic.collideWorld. */
window.MTAIlhaBatidas = (() => {
  "use strict";
  const est = { postes: 0, troncos: 0, navios: 0, furos: 0 }, I = () => window.MTAIlha;
  /** Tarefas curtas que registram os postes e troncos do ladrilho; o que estiver na pista fica de fora. */
  function solidos(t, col, passo) {
    const { postes, plantas } = t.troncos ?? {}, por = (x, z, r, y0, y1, tag) => { if (tag === "poste" || !I().road(x, z)) t.col.push(col.addCircle(x, z, r, y0, y1, tag)); };
    if (postes) passo(() => { for (let k = 0; k < postes.length; k += 5) { por(t.x + postes[k], t.z + postes[k + 2], .16, postes[k + 1] - .5, postes[k + 1] + 7.5, "poste"); est.postes++; } });
    for (let o = 0; plantas && o < plantas.length; o += 1500) passo(() => {
      for (let k = o; k < Math.min(plantas.length, o + 1500); k += 5) {
        const y = plantas[k + 2] * I().unid, alto = plantas[k + 3] * .1;
        if (alto < 2.4) continue;               // arbusto baixo não segura carro
        por(t.x + plantas[k] * .05, t.z + plantas[k + 1] * .05, Math.min(.42, .12 + alto * .022), y - .5, y + alto * .8, "árvore");
        est.troncos++;
      }
    });
    t.troncos = null;
  }

  // ---------------------------------------------------------------- navios: altura do casco e do convés em grade
  const CEL = 1.25;
  function gradeDo(navio, T) {
    const deck = navio.deck, inv = deck.matrixWorld.clone().invert(), m = inv.clone(), v = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
    const l = navio.hull.l * 1.15 + 3, w = navio.hull.w * 1.15 + 3, nx = Math.ceil(2 * w / CEL), nz = Math.ceil(2 * l / CEL), h = new Float32Array(nx * nz).fill(-99), esc = deck.scale.x || 1;
    deck.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.visible || o.material?.opacity === 0) return;
      const p = o.geometry.attributes.position, ix = o.geometry.index?.array, n = ix ? ix.length : p.count;
      if (!p || p.count > 400000) return;
      m.multiplyMatrices(inv, o.matrixWorld);
      for (let k = 0; k + 2 < n; k += 3) {
        a.fromBufferAttribute(p, ix ? ix[k] : k).applyMatrix4(m); b.fromBufferAttribute(p, ix ? ix[k + 1] : k + 1).applyMatrix4(m); c.fromBufferAttribute(p, ix ? ix[k + 2] : k + 2).applyMatrix4(m);
        const x0 = Math.min(a.x, b.x, c.x) * esc, x1 = Math.max(a.x, b.x, c.x) * esc, z0 = Math.min(a.z, b.z, c.z) * esc, z1 = Math.max(a.z, b.z, c.z) * esc, y = Math.max(a.y, b.y, c.y);
        for (let i = Math.max(0, Math.floor((x0 + w) / CEL)); i <= Math.min(nx - 1, Math.floor((x1 + w) / CEL)); i++)
          for (let j = Math.max(0, Math.floor((z0 + l) / CEL)); j <= Math.min(nz - 1, Math.floor((z1 + l) / CEL)); j++) if (y > h[j * nx + i]) h[j * nx + i] = y;
      }
    });
    est.navios++;
    return { topo(X, Z) {
      v.set(X, deck.position.y, Z); deck.worldToLocal(v);
      const i = Math.floor((v.x * esc + w) / CEL), j = Math.floor((v.z * esc + l) / CEL);
      return i < 0 || j < 0 || i >= nx || j >= nz ? -99 : deck.position.y + h[j * nx + i] * (deck.scale.y || 1);
    } };
  }
  const grades = new Map(), ponto = { x: 0, z: 0 };
  function navios(A, d, ax, az) {
    for (const n of d.world.locations?.cruise?.vessels ?? []) {
      const p = n.deck?.position;
      if (!p || !n.hull || p.x < 1e4 || Math.hypot(A.pos.x - p.x, A.pos.z - p.z) > n.hull.l + 14 || A.pos.y > p.y + 60) continue;
      let g = grades.get(n);
      if (!g) { n.deck.updateMatrixWorld(true); grades.set(n, g = gradeDo(n, d.T3)); }
      let alto = -99;
      for (let k = 0; k < A.circles.length; k++) { A.circleAt(k, ponto); alto = Math.max(alto, g.topo(ponto.x, ponto.z)); }
      const meio = g.topo(A.pos.x, A.pos.z);
      if (alto < A.pos.y + .3 && meio < A.pos.y + .02) continue;
      if (A.isHeli && A.pos.y > meio - .9 && alto < A.pos.y + 2.6) {          // pousa no convés
        const v = -A.vy; A.pos.y = meio; A.vy = Math.max(0, A.vy); A.onGround = true;
        if (v > 7) { A.addDamage((v - 7) * .06, v); d.world.onCrash?.(A, v, A.pos); }
        continue;
      }
      // bateu no costado: volta para onde estava e perde velocidade
      const v = Math.hypot(A.vx, A.vz), f = Math.hypot(A.pos.x - p.x, A.pos.z - p.z) || 1;
      A.pos.x = ax + (A.pos.x - p.x) / f * .15; A.pos.z = az + (A.pos.z - p.z) / f * .15;
      A.vx *= -.3; A.vz *= -.3;
      if (v > 4 && A.hitCooldown <= 0) { A.hitCooldown = .3; A.addDamage((v - 4) * .012, v); d.world.onCrash?.(A, v, A.pos); }
    }
  }

  // ---------------------------------------------------------------- toda batida de veículo passa por aqui
  function ligar() {
    const d = window.__mtaDebug;
    if (!d?.traffic?.collideWorld || !d.world?.col) { setTimeout(ligar, 200); return; }
    const t = d.traffic, col = d.world.col, antes = t.collideWorld;
    t.collideWorld = function (A) {
      if (A.pos.x > 1e4) {
        const x0 = A._antesX ?? A.pos.x, z0 = A._antesZ ?? A.pos.z, dx = A.pos.x - x0, dz = A.pos.z - z0, l = Math.hypot(dx, dz);
        // rápido demais para o passo: procura parede ou poste no caminho andado
        if (l > .8 && l < 14) {
          const n = Math.ceil(l / .45), y = A.pos.y + (A.isHeli ? 1.4 : .7);
          for (let k = 1; k < n; k++) if (col.pointBlocked(x0 + dx * k / n, z0 + dz * k / n, y)) { const u = Math.max(0, k - 1) / n; A.pos.x = x0 + dx * u; A.pos.z = z0 + dz * u; est.furos++; break; }
        }
        if (A.isHeli || A.isBoat || A.isJet) navios(A, d, x0, z0);
        antes.call(this, A);
        A._antesX = A.pos.x; A._antesZ = A.pos.z;
      } else antes.call(this, A);
    };
  }
  setTimeout(ligar, 300);
  return Object.freeze({ solidos, est });
})();
