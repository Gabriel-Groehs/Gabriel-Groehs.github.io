/* Água mais realista do Manezinho TA (19/12/2026).
   Mar: troca o shader da água do jogo (o plano liso vira uma malha em anéis que segue a câmera),
     com ondulação de verdade no mar aberto (some perto da praia), cor por profundidade,
     fundo de areia visível no raso com cáusticas, luz atravessando a crista das ondas,
     brilho do sol picado, espuma na arrebentação e carneirinhos no oceano.
   Piscinas: MTAAgua.pool(material) dá ondinhas que se mexem, cáusticas e reflexo mais vivo.
   ?agua=0 desliga tudo (volta a água antiga). Rollback do mar sem recarregar: MTAAgua.restore(). */
window.MTAAgua = (() => {
  "use strict";
  if (new URLSearchParams(location.search).get("agua") === "0") return null;
  const time = { value: 0 };
  const t0 = performance.now();
  let sea = null, original = null;
  const stats = { sea: false, pools: 0, vertices: 0 };

  /* ---------------- mar ---------------- */
  const COMMON = `
uniform float uTime; uniform sampler2D uHeight; uniform vec4 uBounds; uniform float uSwell;
float mtaDepth(vec2 xz){
  vec2 uv = (xz - uBounds.xy) * uBounds.zw;
  float h = -16.0;
  if (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) h = texture2D(uHeight, uv).r * 24. - 16.;
  return max(-h, 0.0);
}
float mtaOcean(vec2 xz){
  if (xz.x > 10000.) return 0.; // ilha real (?ilha): por enquanto só baías, sem mar aberto
  return max(smoothstep(860., 960., xz.x), max(smoothstep(1370., 1460., xz.y), 1.0 - smoothstep(-1560., -1470., xz.y)));
}
// ondulação: 4 trens de onda com dispersão de águas profundas (w = sqrt(g k))
const vec4 SW_A = vec4(.42, .30, .18, .10);
const vec4 SW_L = vec4(48., 31., 19., 11.);
vec2 swDir(int i){ return i==0?vec2(.96,.28):i==1?vec2(.62,.78):i==2?vec2(.99,-.12):vec2(.35,.94); }
float swell(vec2 p, float t, out vec2 grad){
  float h = 0.; grad = vec2(0.);
  for (int i = 0; i < 4; i++){
    vec2 d = normalize(swDir(i));
    float k = 6.2831853 / SW_L[i], w = sqrt(9.8 * k);
    float ph = dot(d, p) * k + t * w + float(i) * 1.7;
    h += SW_A[i] * sin(ph);
    grad += SW_A[i] * k * cos(ph) * d;
  }
  return h;
}
float swellAmp(float depth, float ocean, float dist){
  return uSwell * (0.24 + ocean * 0.85) * smoothstep(0.6, 7.0, depth) * (1.0 - smoothstep(260., 640., dist));
}
`;
  const VERT = `
${COMMON}
varying vec3 vWorld; varying float vCrest;
#include <fog_pars_vertex>
void main(){
  vec3 p = position;
  p.xz += floor(cameraPosition.xz / 8.0) * 8.0;
  vec4 wp = modelMatrix * vec4(p, 1.0);
  float depth = mtaDepth(wp.xz), ocean = mtaOcean(wp.xz);
  float amp = swellAmp(depth, ocean, length(wp.xz - cameraPosition.xz));
  vec2 g; float h = swell(wp.xz, uTime, g);
  wp.y += h * amp;
  vCrest = h;
  vWorld = wp.xyz;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
  const FRAG = `
${COMMON}
uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uZen; uniform vec3 uHor; uniform vec3 uGlow;
uniform float uNight; uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uAmb;
varying vec3 vWorld; varying float vCrest;
#include <fog_pars_fragment>
vec2 wv(vec2 p, vec2 d, float f, float s, float a, float t){ float ph = dot(d,p)*f + t*s; return d*(a*f*cos(ph)); }
vec2 waves(vec2 p, float t, float k){
  vec2 g = vec2(0.);
  g += wv(p, vec2(0.3,-0.95), 0.37, 1.9, 0.045, t);
  g += wv(p, vec2(-0.85,-0.5), 0.61, 2.6, 0.03, t);
  g += wv(p, vec2(0.7,0.7), 1.13, 3.4, 0.018*k, t);
  g += wv(p, vec2(-0.2,0.98), 1.9, 4.6, 0.012*k, t);
  g += wv(p, vec2(0.99,-0.1), 3.1, 6.1, 0.007*k, t);
  return g;
}
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y);
}
vec2 ngrad(vec2 p){ float e = .07, c = vnoise(p); return vec2(vnoise(p+vec2(e,0.))-c, vnoise(p+vec2(0.,e))-c) / e; }
// cáusticas (padrão iterativo clássico de luz no fundo)
float caustic(vec2 uv, float t){
  vec2 p = mod(uv * 6.28318, 6.28318) - 250.0, i = p;
  float c = 1.0, inten = .005;
  for (int n = 0; n < 4; n++){
    float tt = t * (1.0 - (3.5 / float(n + 1)));
    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten)));
  }
  c /= 4.0; c = 1.17 - pow(c, 1.4);
  return clamp(pow(abs(c), 8.0), 0., 1.);
}
void main(){
  vec3 toCam = cameraPosition - vWorld;
  float dist = length(toCam);
  vec3 V = toCam / max(dist, 0.01);
  float depth = mtaDepth(vWorld.xz), ocean = mtaOcean(vWorld.xz);
  float amp = swellAmp(depth, ocean, length(vWorld.xz - cameraPosition.xz));
  vec2 gs; swell(vWorld.xz, uTime, gs); gs *= amp;
  vec2 ripple = vWorld.xz + vec2(sin(vWorld.z * 0.049), cos(vWorld.x * 0.047)) * 2.6;
  float fade = 1.0 / (1.0 + dist * 0.008);
  vec2 g = waves(ripple, uTime, 0.77 + ocean * 1.8) * fade;
  float fadeN = 1.0 / (1.0 + dist * 0.02);
  vec2 gd = (ngrad(vWorld.xz * .33 + uTime * vec2(.06, .035)) * .055 + ngrad(vWorld.xz * .95 - uTime * vec2(.05, .09)) * .03) * fadeN;
  vec3 N = normalize(vec3(-(g.x + gs.x + gd.x), 1.0, -(g.y + gs.y + gd.y)));
  float ndv = max(dot(N, V), 0.0);
  float fres = 0.02 + 0.98 * pow(1.0 - ndv, 5.0);
  vec3 R = reflect(-V, N);
  float ry = clamp(R.y, 0.0, 1.0);
  vec3 skyc = mix(uHor, uZen, pow(ry, 0.42));
  float sd = max(dot(R, uSunDir), 0.);
  skyc += uGlow * (pow(sd, 5.) * 0.55 + pow(sd, 48.) * 0.9) * (1. - ry * 0.65);
  // corpo da água: absorção pela profundidade
  vec3 base = mix(uDeep * vec3(.82, .92, 1.0), uShallow * vec3(.9, 1.08, 1.02), exp(-depth * 0.2));
  // luz atravessando a crista da onda (verde-azulado)
  float back = pow(clamp(dot(V, -uSunDir) * .5 + .5, 0., 1.), 3.0);
  float crest = clamp(vCrest * .6 + .4, 0., 1.) * smoothstep(0.02, 0.25, amp);
  base += vec3(.04, .30, .26) * back * crest * (1.0 - uNight) * .9;
  base *= uAmb;
  // fundo de areia aparecendo no raso, com cáusticas
  float see = exp(-depth * 0.55) * (1.0 - smoothstep(60., 420., dist));
  float caus = caustic(vWorld.xz * .085 + gd * .4, uTime * .55) * (1.0 - uNight);
  vec3 bottom = vec3(.80, .74, .58) * uAmb * (.62 + caus * 1.05);
  base = mix(base, bottom * mix(vec3(1.0), uShallow * 1.9, .42), see * .78);
  vec3 col = mix(base, skyc, clamp(fres, 0., 1.));
  // sol: reflexo concentrado + brilho picado
  float spec = pow(sd, 680.0) * 5.5 + pow(sd, 90.0) * 0.45 + pow(sd, 14.0) * 0.05;
  float glint = smoothstep(.91, .99, vnoise(vWorld.xz * 2.6 + uTime * vec2(.9, -.6))) * pow(sd, 10.0) * 1.6 * fadeN;
  col += uSunCol * (spec + glint);
  // espuma: arrebentação na costa (quebrada por ruído) e carneirinhos no mar aberto
  float nz = vnoise(vWorld.xz * .55 + vec2(uTime * .25, 0.)) * .6 + vnoise(vWorld.xz * 1.7 - uTime * .3) * .4;
  float zone = 1.0 - smoothstep(0.0, 0.9 + ocean * 2.2, depth);
  float bands = 0.5 + 0.5 * sin(depth * (9.0 - ocean * 5.0) - uTime * (2.0 + ocean) + nz * 4.0);
  float foam = zone * smoothstep(0.42, 0.95, bands * zone * (.55 + nz * .7) + (1.0 - smoothstep(0.0, 0.12, depth)) * 0.42 * nz);
  float caps = ocean * smoothstep(.62, .95, vCrest * .5 + .5) * smoothstep(.55, .8, nz) * smoothstep(0.1, 0.3, amp) * (1.0 - smoothstep(110., 380., dist));
  vec3 foamCol = uAmb * 0.97 + vec3(0.05);
  col = mix(col, foamCol, clamp(foam * .5 + caps * .55, 0.0, 1.0) * (1.0 - smoothstep(180.0, 750.0, dist)));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

  function ringGeometry(T) {
    // anéis concêntricos: densos perto da câmera (≈0,7 m), largos no horizonte (até 9 km)
    const RINGS = 118, SEG = 168, R = 9000, k = Math.log(R / .7 + 1) / RINGS;
    const pos = [0, 0, 0], idx = [];
    for (let r = 1; r <= RINGS; r++) {
      const rad = .7 * (Math.exp(k * r) - 1);
      for (let s = 0; s < SEG; s++) { const a = s / SEG * Math.PI * 2; pos.push(Math.cos(a) * rad, 0, Math.sin(a) * rad); }
    }
    for (let s = 0; s < SEG; s++) idx.push(0, 1 + (s + 1) % SEG, 1 + s);
    for (let r = 1; r < RINGS; r++) {
      const a0 = 1 + (r - 1) * SEG, a1 = 1 + r * SEG;
      for (let s = 0; s < SEG; s++) {
        const s1 = (s + 1) % SEG;
        idx.push(a0 + s, a0 + s1, a1 + s, a0 + s1, a1 + s1, a1 + s);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3));
    geo.setIndex(idx);
    stats.vertices = pos.length / 3;
    return geo;
  }

  function findSea(scene) {
    let found = null;
    scene.traverse(o => { if (!found && o.isMesh && o.material?.uniforms?.uHeight && o.material.uniforms.uDeep) found = o; });
    return found;
  }
  function installSea() {
    const D = window.__mtaDebug;
    if (sea || !D?.scene || !D.T3) return false;
    const mesh = findSea(D.scene);
    if (!mesh) return false;
    const m = mesh.material;
    original = { geometry: mesh.geometry, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader };
    m.uniforms.uSwell = { value: 1 };
    m.uniforms.uTime = m.uniforms.uTime ?? { value: 0 };
    m.vertexShader = VERT; m.fragmentShader = FRAG; m.needsUpdate = true;
    mesh.geometry = ringGeometry(D.T3);
    mesh.frustumCulled = false;
    sea = mesh; stats.sea = true;
    return true;
  }
  function restore() {
    if (!sea || !original) return;
    const m = sea.material;
    sea.geometry = original.geometry; m.vertexShader = original.vertexShader; m.fragmentShader = original.fragmentShader; m.needsUpdate = true;
    sea = null; stats.sea = false;
  }
  const poll = setInterval(() => { if (installSea()) clearInterval(poll); }, 400);

  /* ---------------- piscinas ---------------- */
  function pool(material, opts = {}) {
    if (!material || material.userData.mtaPool) return material;
    material.userData.mtaPool = true; stats.pools++;
    const scale = opts.scale ?? 1.6;
    material.onBeforeCompile = shader => {
      shader.uniforms.uPoolTime = time;
      shader.vertexShader = "varying vec3 vPoolW;\n" + shader.vertexShader.replace("#include <begin_vertex>",
        "#include <begin_vertex>\nvPoolW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      shader.fragmentShader = `uniform float uPoolTime; varying vec3 vPoolW;
float pHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float pNoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f);
  return mix(mix(pHash(i), pHash(i+vec2(1,0)), u.x), mix(pHash(i+vec2(0,1)), pHash(i+vec2(1,1)), u.x), u.y); }
float pCaustic(vec2 uv, float t){
  vec2 p = mod(uv * 6.28318, 6.28318) - 250.0, i = p; float c = 1.0, inten = .005;
  for (int n = 0; n < 4; n++){ float tt = t * (1.0 - (3.5 / float(n + 1)));
    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten))); }
  c /= 4.0; c = 1.17 - pow(c, 1.4); return clamp(pow(abs(c), 8.0), 0., 1.); }
` + shader.fragmentShader
        .replace("#include <color_fragment>", `#include <color_fragment>
  float pc = pCaustic(vPoolW.xz * ${(.21 * scale).toFixed(3)}, uPoolTime * .6);
  diffuseColor.rgb = mix(diffuseColor.rgb * vec3(.86, .98, 1.04), vec3(.80, .97, 1.0), pc * .55);`)
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
  { float e = .08; vec2 q = vPoolW.xz * ${(1.3 * scale).toFixed(3)} + uPoolTime * vec2(.35, .22);
    float c0 = pNoise(q), cx = pNoise(q + vec2(e, 0.)), cz = pNoise(q + vec2(0., e));
    vec2 q2 = vPoolW.xz * ${(3.1 * scale).toFixed(3)} - uPoolTime * vec2(.28, .41);
    float d0 = pNoise(q2), dx = pNoise(q2 + vec2(e, 0.)), dz = pNoise(q2 + vec2(0., e));
    vec2 gr = vec2(cx - c0, cz - c0) / e * .16 + vec2(dx - d0, dz - d0) / e * .07;
    normal = normalize(normal + (viewMatrix * vec4(-gr.x, 0., -gr.y, 0.)).xyz); }`);
    };
    material.customProgramCacheKey = () => "mta-pool-" + scale;
    material.roughness = Math.min(material.roughness ?? .1, .06);
    material.metalness = Math.max(material.metalness ?? 0, .12);
    material.needsUpdate = true;
    return material;
  }

  (function tick() { time.value = (performance.now() - t0) / 1000; requestAnimationFrame(tick); })();

  return { pool, restore, stats, get installed() { return !!sea; },
    set swell(v) { if (sea) sea.material.uniforms.uSwell.value = v; } };
})();
