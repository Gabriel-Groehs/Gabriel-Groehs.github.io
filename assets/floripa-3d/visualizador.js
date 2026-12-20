(() => {
  'use strict';
  const T = window.THREE;
  const get = id => document.getElementById(id);
  const format = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
  const decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
  const regionMeta = {
    sul: { description: 'O relevo verde, a orla e os núcleos residenciais do extremo sul da ilha.', angle: .23 },
    centro: { description: 'Centro histórico, pontes, Beira-Mar e a malha urbana no coração de Florianópolis.', angle: .32 },
    norte: { description: 'A malha residencial e turística entre Jurerê, Praia do Forte e Canasvieiras.', angle: .41 },
  };
  const scriptPromises = new Map();
  function loadScript(path) {
    if (!scriptPromises.has(path)) scriptPromises.set(path, new Promise((resolve, reject) => {
      const script = document.createElement('script'); script.src = path;
      script.onload = resolve; script.onerror = () => { scriptPromises.delete(path); script.remove(); reject(new Error(`Falha ao carregar ${path}`)); };
      document.head.append(script);
    }));
    return scriptPromises.get(path);
  }

  const toast = message => {
    get('aviso').textContent = message; get('aviso').hidden = false;
    clearTimeout(toast.timeout); toast.timeout = setTimeout(() => { get('aviso').hidden = true; }, 5000);
  };
  const loading = get('carregando');
  const mobile = matchMedia('(pointer: coarse)').matches;
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ antialias: !mobile, powerPreference: 'high-performance', alpha: false });
  } catch (error) {
    get('mensagem-carga').textContent = 'Este navegador não conseguiu iniciar o WebGL. Abra em um navegador com aceleração gráfica disponível.';
    console.error(error); return;
  }
  const gl = renderer.getContext(), debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
  const gpuName = debugInfo ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)) : '';
  const softwareGraphics = /swiftshader|llvmpipe|software rasterizer/i.test(gpuName);
  renderer.setPixelRatio(softwareGraphics ? Math.min(devicePixelRatio, .88) : Math.min(devicePixelRatio, mobile ? 1.35 : 1.6));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  get('mundo').append(renderer.domElement);
  const canvas = renderer.domElement;
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault(); loading.hidden = false;
    get('mensagem-carga').textContent = 'A renderização 3D foi interrompida. Recarregue a página para retomar.';
  });

  const scene = new T.Scene();
  const sky = document.createElement('canvas'); sky.width = 512; sky.height = 256;
  const skyContext = sky.getContext('2d'), skyGradient = skyContext.createLinearGradient(0, 0, 0, 256);
  for (const [position, color] of [[0, '#436f9b'], [.24, '#7ea6c3'], [.43, '#b8d2df'], [.5, '#c8d9dd'], [.56, '#aac4c7'], [1, '#6f8e92']]) skyGradient.addColorStop(position, color);
  skyContext.fillStyle = skyGradient; skyContext.fillRect(0, 0, 512, 256);
  const skyMap = new T.CanvasTexture(sky); skyMap.mapping = T.EquirectangularReflectionMapping; skyMap.colorSpace = T.SRGBColorSpace;
  scene.background = skyMap; scene.fog = new T.Fog('#b5ccd3', 5500, 20500);
  const pmrem = new T.PMREMGenerator(renderer); scene.environment = pmrem.fromEquirectangular(skyMap).texture; pmrem.dispose();
  scene.add(new T.HemisphereLight('#e8f3ff', '#baa98c', 1.35));
  const sun = new T.DirectionalLight('#fff2d4', 1.85);
  sun.position.set(-300, 700, -450);
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 2000;
  sun.shadow.camera.left = sun.shadow.camera.bottom = -170; sun.shadow.camera.right = sun.shadow.camera.top = 170;
  sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  sun.shadow.bias = -.00013; sun.shadow.normalBias = .22;
  scene.add(sun, sun.target);
  const camera = new T.PerspectiveCamera(49, 1, .5, 40000);
  const orbit = { x: 0, z: 0, azimuth: .32, elevation: .89, radius: 5500 };
  const walk = { x: 0, z: 0, yaw: 0, pitch: 0, eye: 2.3 };
  const keys = new Set(), pointers = new Map();
  const focus = new T.Vector3(), projected = new T.Vector3(), direction = new T.Vector3();
  const formats = { view: 'Local de referência', neighborhood: 'Bairro', beach: 'Praia', heritage: 'Patrimônio', poi: 'Ponto de interesse' };
  const help = {
    aerea: 'Arraste para girar · Role para aproximar · Shift + arraste para mover',
    planta: 'Arraste para mover · Role para aproximar',
    rua: 'WASD ou setas para mover · Arraste para olhar · Shift para acelerar',
  };
  const state = { data: null, mesh: null, region: null, requested: null, view: 'aerea', busy: false, exporting: false, dirty: true,
    selection: null, highlight: null, labels: [], roadSearch: [], lightFocus: new T.Vector2(Infinity, Infinity) };
  if (softwareGraphics) document.querySelector('[data-layer="shadows"]').checked = false;
  const layerState = Object.fromEntries([...document.querySelectorAll('[data-layer]')].map(i => [i.dataset.layer, i.checked]));
  const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function dirty() { state.dirty = true; }
  function nextFrame() { return new Promise(resolve => requestAnimationFrame(resolve)); }

  function fitRegion() {
    if (!state.data) return;
    const [l, t, r, b] = state.data.bounds;
    orbit.x = (l + r) / 2; orbit.z = (t + b) / 2;
    orbit.azimuth = regionMeta[state.region].angle; orbit.elevation = state.view === 'planta' ? 1.555 : .80;
    const portraitFactor = Math.max(1, 1.1 / Math.max(.45, camera.aspect));
    orbit.radius = Math.min(18000, Math.max(r - l, b - t) * .99 * portraitFactor);
    if (state.view === 'rua') setView('aerea');
    dirty();
  }

  function updateCamera() {
    if (!state.mesh) return;
    const ground = state.mesh.ground;
    if (state.view === 'rua') {
      const road = state.mesh.nearestRoad(walk.x, walk.z, 12);
      const height = road && road.distance < road.road.width / 2 + 1.5 ? Math.max(ground(walk.x, walk.z), road.y) : ground(walk.x, walk.z);
      camera.position.set(walk.x, height + walk.eye, walk.z);
      const cosine = Math.cos(walk.pitch);
      direction.set(Math.sin(walk.yaw) * cosine, Math.sin(walk.pitch), Math.cos(walk.yaw) * cosine);
      camera.lookAt(camera.position.clone().add(direction));
    } else {
      const height = ground(orbit.x, orbit.z);
      focus.set(orbit.x, height, orbit.z);
      const horizontal = orbit.radius * Math.cos(orbit.elevation);
      camera.position.set(orbit.x + Math.sin(orbit.azimuth) * horizontal, height + Math.sin(orbit.elevation) * orbit.radius, orbit.z + Math.cos(orbit.azimuth) * horizontal);
      camera.position.y = Math.max(camera.position.y, ground(camera.position.x, camera.position.z) + 4);
      camera.lookAt(focus);
    }
    // Aumentar o plano próximo nas vistas aéreas preserva a precisão de profundidade
    // entre o mar, a costa, o pavimento e as marcações das vias a vários quilômetros.
    const near = state.view === 'rua' ? .25 : T.MathUtils.clamp(orbit.radius * .035, .6, 200);
    if (camera.near !== near) { camera.near = near; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
    if (!state.exporting) state.mesh.updateDetail(camera.position);
    const shadow = layerState.shadows && (state.view === 'rua' || orbit.radius < 650);
    if (renderer.shadowMap.enabled !== shadow) {
      renderer.shadowMap.enabled = shadow; sun.castShadow = shadow; renderer.shadowMap.needsUpdate = true;
      state.lightFocus.set(Infinity, Infinity);
      state.mesh.root.traverse(item => { if (item.isMesh) for (const mat of [].concat(item.material)) mat.needsUpdate = true; });
    }
    const tx = state.view === 'rua' ? walk.x : orbit.x, tz = state.view === 'rua' ? walk.z : orbit.z;
    if (shadow && state.lightFocus.distanceTo(new T.Vector2(tx, tz)) > 35) {
      state.lightFocus.set(tx, tz); const y = ground(tx, tz);
      sun.target.position.set(tx, y, tz); sun.position.set(tx - 260, y + 520, tz - 380);
      sun.target.updateMatrixWorld(); renderer.shadowMap.needsUpdate = true;
    }
    const angle = state.view === 'rua' ? walk.yaw - Math.PI : orbit.azimuth;
    get('agulha').style.transform = `rotate(${-angle}rad)`;
    const [e, n] = state.data.coordinateSystem.originUtm;
    get('coords').textContent = `E ${format.format(e + tx)} · N ${format.format(n - tz)}`;
  }

  function zoom(factor) {
    if (state.view === 'rua') {
      walk.eye = T.MathUtils.clamp(walk.eye * factor, 1.65, 15);
    } else orbit.radius = T.MathUtils.clamp(orbit.radius * factor, 24, 18000);
    dirty();
  }

  function constrain(x, z) {
    const [l, t, r, b] = state.data.bounds;
    return [T.MathUtils.clamp(x, l + .5, r - .5), T.MathUtils.clamp(z, t + .5, b - .5)];
  }

  function setView(view) {
    if (!state.mesh) return;
    if (view === 'rua' && state.view !== 'rua') {
      const x = state.selection?.x ?? orbit.x, z = state.selection?.z ?? orbit.z;
      const snap = state.mesh.nearestRoad(x, z, 800, road => road.kind <= 2) || state.mesh.nearestRoad(x, z, 1500);
      if (snap) { walk.x = snap.x; walk.z = snap.z; walk.yaw = snap.yaw; }
      else { [walk.x, walk.z] = constrain(x, z); walk.yaw = orbit.azimuth + Math.PI; }
      walk.pitch = .04; walk.eye = 2.3;
    } else if (state.view === 'rua' && view !== 'rua') {
      orbit.x = walk.x; orbit.z = walk.z; orbit.azimuth = walk.yaw + Math.PI; orbit.radius = 260;
    }
    state.view = view;
    if (view === 'planta') orbit.elevation = 1.555;
    else if (view === 'aerea') orbit.elevation = .86;
    for (const button of document.querySelectorAll('button[data-view]')) button.setAttribute('aria-pressed', String(button.dataset.view === view));
    document.body.dataset.view = view; get('dica-controle').textContent = help[view]; get('movimento').hidden = view !== 'rua';
    keys.clear(); dirty();
  }

  function focusAt(x, z, radius = 480) {
    [orbit.x, orbit.z] = constrain(x, z);
    if (state.view === 'rua') {
      const snap = state.mesh.nearestRoad(x, z, 800, r => r.kind <= 2) || state.mesh.nearestRoad(x, z, 1200);
      if (snap) { walk.x = snap.x; walk.z = snap.z; walk.yaw = snap.yaw; }
      else [walk.x, walk.z] = constrain(x, z);
    } else orbit.radius = radius;
    dirty();
  }

  function clearHighlight() {
    if (!state.highlight) return;
    state.highlight.traverse(object => {
      if (object.geometry) object.geometry.dispose(); if (object.material) object.material.dispose();
    });
    state.highlight.removeFromParent(); state.highlight = null;
  }

  function highlightRoad(roads) {
    clearHighlight(); const positions = [];
    for (const road of roads) for (let i = 1; i < road.nodes.length; i++) {
      const a = road.nodes[i - 1], b = road.nodes[i], w = Math.min(road.width * .43, 3.5);
      const left = p => [p.x + p.nx * w, p.y + .16, p.z + p.nz * w];
      const right = p => [p.x - p.nx * w, p.y + .16, p.z - p.nz * w];
      positions.push(...left(a), ...left(b), ...right(b), ...left(a), ...right(b), ...right(a));
    }
    const geometry = new T.BufferGeometry(); geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ color: '#ffc96a', side: T.DoubleSide, transparent: true, opacity: .76, depthWrite: false }));
    mesh.renderOrder = 4; state.highlight = new T.Group(); state.highlight.add(mesh); scene.add(state.highlight);
  }

  function setSelection(selection) {
    state.selection = selection; get('selecao').hidden = !selection;
    if (!selection) { clearHighlight(); dirty(); drawMap(); return; }
    get('tipo-selecao').textContent = selection.kind;
    get('nome-selecao').textContent = selection.name;
    get('detalhe-selecao').textContent = selection.detail || '';
    if (selection.roads) highlightRoad(selection.roads); else clearHighlight();
    focusAt(selection.x, selection.z, selection.radius ?? 480); drawMap();
  }

  function selectMarker(marker) {
    const [name, x, z, kind] = marker;
    setSelection({ name, x, z, kind: formats[kind] ?? 'Local', detail: 'Referência geográfica', radius: kind === 'neighborhood' ? 780 : 400 });
  }

  function selectRoad(entry) {
    const road = entry.roads.reduce((best, r) => r.total > best.total ? r : best), mid = road.nodes[Math.floor(road.nodes.length / 2)];
    const klass = ['Via principal', 'Avenida / coletora', 'Rua local', 'Acesso', 'Caminho'][road.kind];
    setSelection({ name: entry.name, x: mid.x, z: mid.z, kind: klass, detail: `${decimal.format(entry.total / 1000)} km no recorte · ${decimal.format(road.width)} m de largura`,
      radius: T.MathUtils.clamp(road.total * 1.4, 260, 1700), roads: entry.roads });
  }

  function selectBuilding(entry) {
    setSelection({ name: entry.name, x: entry.center[0], z: entry.center[1], kind: 'Edificação',
      detail: `${decimal.format(entry.height)} m · ${entry.surveyed ? 'altura de referência' : 'altura estimada'}`, radius: 140 });
  }

  function makeSearch() {
    const byName = new Map();
    for (const road of state.mesh.roads) {
      if (!road.name) continue;
      if (!byName.has(road.name)) byName.set(road.name, { name: road.name, roads: [], total: 0, kind: road.kind });
      const entry = byName.get(road.name); entry.roads.push(road); entry.total += road.total; entry.kind = Math.min(entry.kind, road.kind);
    }
    state.roadSearch = [...byName.values()].sort((a, b) => a.kind - b.kind || b.total - a.total);
    state.buildingSearch = [...state.mesh.footprintIndex.values()].flat().filter(entry => entry.name);
    get('busca').value = ''; renderSearch();
  }

  function renderSearch() {
    const list = get('resultados'), query = normalize(get('busca').value.trim()); list.replaceChildren();
    if (!state.data) return;
    const rows = [];
    const nearby = state.roadSearch.filter(entry => !query || normalize(entry.name).includes(query));
    for (const entry of nearby.slice(0, query ? 9 : 4)) rows.push({ name: entry.name, meta: `${decimal.format(entry.total / 1000)} km`, action: () => selectRoad(entry) });
    if (query) {
      for (const marker of state.data.markers.filter(m => normalize(m[0]).includes(query)).slice(0, 6)) rows.push({ name: marker[0], meta: 'Local', action: () => selectMarker(marker) });
      for (const entry of state.buildingSearch.filter(b => normalize(b.name).includes(query)).slice(0, 6)) rows.push({ name: entry.name, meta: 'Edificação', action: () => selectBuilding(entry) });
    }
    if (!rows.length) { const message = document.createElement('p'); message.className = 'resultado-vazio'; message.textContent = 'Nenhum resultado nesta região.'; list.append(message); }
    for (const row of rows) {
      const button = document.createElement('button'); button.type = 'button';
      const label = document.createElement('span'); label.textContent = row.name;
      const meta = document.createElement('small'); meta.textContent = row.meta;
      button.append(label, meta); button.addEventListener('click', row.action); list.append(button);
    }
  }

  function makeLabels() {
    const overlay = get('rotulos'); overlay.replaceChildren(); state.labels = [];
    for (const marker of state.data.markers.filter(m => ['view', 'neighborhood', 'beach'].includes(m[3])).slice(0, 35)) {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'map-label'; button.textContent = marker[0];
      button.addEventListener('click', () => selectMarker(marker)); overlay.append(button); state.labels.push({ marker, button });
    }
  }

  function updateLabels() {
    const visible = layerState.labels, w = innerWidth, h = innerHeight, occupied = [];
    for (const { marker, button } of state.labels) {
      const [, x, z, kind] = marker;
      const distance = Math.hypot(camera.position.x - x, camera.position.z - z);
      const cameraHeight = state.view === 'rua' ? 1.7 : T.MathUtils.clamp(orbit.radius * .014, 7, 85);
      projected.set(x, state.mesh.ground(x, z) + cameraHeight, z).project(camera);
      const px = (projected.x + 1) * w * .5, py = (1 - projected.y) * h * .5;
      const inside = visible && projected.z > -1 && projected.z < 1 && px > 15 && px < w - 15 && py > 75 && py < h - 95;
      const crowded = occupied.some(pos => Math.abs(pos[0] - px) < 115 && Math.abs(pos[1] - py) < 25);
      const tooFar = state.view === 'rua' ? distance > 220 : distance > 9000;
      const show = inside && !crowded && !tooFar && (kind === 'view' || state.view !== 'rua' && orbit.radius < 3000);
      button.hidden = !show;
      if (show) { button.style.left = `${px}px`; button.style.top = `${py}px`; occupied.push([px, py]); }
    }
  }

  const mini = get('minimapa'), miniCtx = mini.getContext('2d'), baseMap = document.createElement('canvas');
  let mapTransform = null;
  function buildMap() {
    if (!state.data) return;
    const size = mini.getBoundingClientRect(), ratio = Math.min(2, devicePixelRatio);
    const w = Math.max(1, Math.round(size.width * ratio)), h = Math.max(1, Math.round(size.height * ratio));
    mini.width = baseMap.width = w; mini.height = baseMap.height = h;
    const ctx = baseMap.getContext('2d'), [l, t, r, b] = state.data.bounds;
    const scale = Math.min((w - 12) / (r - l), (h - 12) / (b - t)), dx = (w - (r - l) * scale) / 2, dy = (h - (b - t) * scale) / 2;
    mapTransform = { scale, dx, dy, l, t, ratio, project: (x, z) => [dx + (x - l) * scale, dy + (z - t) * scale] };
    const trace = (flat, close = false) => {
      for (let i = 0; i < flat.length; i += 2) { const p = mapTransform.project(flat[i], flat[i + 1]); if (i === 0) ctx.moveTo(...p); else ctx.lineTo(...p); }
      if (close) ctx.closePath();
    };
    ctx.fillStyle = '#2d5964'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#667d70';
    for (const polygon of state.data.land) {
      ctx.beginPath(); for (const ring of polygon) trace(ring, true); ctx.fill('evenodd');
    }
    // Os contornos tornam visíveis os núcleos urbanos em escala de bairro.
    ctx.fillStyle = '#9da496';
    for (const building of [...state.data.buildings, ...state.data.municipal]) {
      ctx.beginPath(); for (const ring of building[3]) trace(ring, true); ctx.fill('evenodd');
    }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const kind of [4, 3, 2, 1, 0]) {
      ctx.beginPath(); for (const road of state.data.roads) if (road[2] === kind) trace(road[8]);
      ctx.strokeStyle = ['#e6d5aa', '#d9d3b9', '#c1c3a9', '#9eae98', '#9baa99'][kind];
      ctx.lineWidth = [1.5, 1.1, .73, .48, .38][kind] * ratio; ctx.stroke();
    }
    const scaleMeters = (w / scale) * .23, round = scaleMeters > 1000 ? 1000 : scaleMeters > 500 ? 500 : 200;
    get('escala').textContent = round >= 1000 ? `${round / 1000} km` : `${round} m`;
    ctx.fillStyle = '#ede5ce'; ctx.fillRect(8 * ratio, h - 8 * ratio, round * scale, 2 * ratio);
    drawMap();
  }

  function drawMap() {
    if (!state.data || !mapTransform) return;
    const m = mapTransform; miniCtx.clearRect(0, 0, mini.width, mini.height); miniCtx.drawImage(baseMap, 0, 0);
    if (state.selection?.roads) {
      miniCtx.beginPath();
      for (const road of state.selection.roads) for (let i = 0; i < road.flat.length; i += 2) {
        const p = m.project(road.flat[i], road.flat[i + 1]); if (i === 0) miniCtx.moveTo(...p); else miniCtx.lineTo(...p);
      }
      miniCtx.lineWidth = 2 * m.ratio; miniCtx.strokeStyle = '#ffcf79'; miniCtx.stroke();
    }
    const x = state.view === 'rua' ? walk.x : orbit.x, z = state.view === 'rua' ? walk.z : orbit.z;
    const [px, py] = m.project(x, z), angle = state.view === 'rua' ? walk.yaw : orbit.azimuth + Math.PI;
    miniCtx.save(); miniCtx.translate(px, py); miniCtx.rotate(-angle);
    miniCtx.beginPath(); miniCtx.moveTo(0, 5 * m.ratio); miniCtx.lineTo(-4 * m.ratio, -5 * m.ratio); miniCtx.lineTo(4 * m.ratio, -5 * m.ratio); miniCtx.closePath();
    miniCtx.fillStyle = '#ffe3a3'; miniCtx.fill(); miniCtx.strokeStyle = '#1e3137'; miniCtx.lineWidth = 1.5 * m.ratio; miniCtx.stroke(); miniCtx.restore();
    miniCtx.beginPath(); miniCtx.arc(px, py, 9 * m.ratio, 0, Math.PI * 2); miniCtx.strokeStyle = '#f9e0a3a0'; miniCtx.lineWidth = m.ratio; miniCtx.stroke();
  }

  function updatePanel() {
    const data = state.data, buildings = [...data.buildings, ...data.municipal], b = data.bounds;
    get('titulo-regiao').textContent = data.title; get('descricao-regiao').textContent = regionMeta[data.id].description;
    get('total-vias').textContent = format.format(data.roads.length); get('total-predios').textContent = format.format(buildings.length);
    get('area').textContent = `${decimal.format((b[2] - b[0]) * (b[3] - b[1]) / 1e6)} km²`;
    get('alturas').textContent = `${format.format(buildings.filter(entry => entry[1]).length / buildings.length * 100)}%`;
    get('data-osm').textContent = data.osmDate ? `Base OpenStreetMap de ${new Date(data.osmDate).toLocaleDateString('pt-BR')}.` : '';
    get('precisao').textContent = `Alturas de referência em ${format.format(buildings.filter(entry => entry[1]).length)} edificações. Os demais volumes usam estimativas. ${format.format(state.mesh.trees)} árvores a partir de indícios de copas do levantamento e do OSM. Fachadas, telhados, calçadas e detalhes arquitetônicos são aproximações.`;
    get('status-regiao').textContent = 'Geometria carregada';
    const list = get('atalhos'); list.replaceChildren();
    for (const marker of data.markers.filter(m => m[3] === 'view')) {
      const button = document.createElement('button'); button.type = 'button'; button.textContent = marker[0];
      button.addEventListener('click', () => selectMarker(marker)); list.append(button);
    }
    makeSearch(); makeLabels(); buildMap();
  }

  function applyLayers() {
    if (!state.mesh || state.exporting) return;
    const { mesh } = state;
    for (const key of ['buildings', 'roads', 'trees', 'context']) mesh.layers[key].visible = layerState[key];
    mesh.showPhotography(layerState.photography); mesh.showWireframe(layerState.wireframe);
    if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = true;
    dirty();
  }

  async function changeRegion(code) {
    if (!regionMeta[code] || state.busy || state.exporting || state.region === code && loading.hidden) return;
    state.busy = true; state.requested = code;
    loading.hidden = false; get('tentar-novamente').hidden = true; get('mensagem-carga').textContent = 'Carregando ruas, terreno e edificações…';
    get('status-regiao').textContent = 'Carregando região';
    for (const button of document.querySelectorAll('[data-region]')) { button.disabled = true; button.setAttribute('aria-pressed', String(button.dataset.region === code)); }
    get('exportar-glb').disabled = get('exportar-dados').disabled = true;
    try {
      await Promise.all([loadScript(`assets/floripa-3d/${code}.js`), loadScript(`assets/floripa-3d/${code}-fotos.js`)]);
      const data = window.FloripaDados[code], photos = window.FloripaFotos[code];
      if (!data) throw new Error('Cartografia ausente');
      get('mensagem-carga').textContent = 'Construindo as malhas e aplicando os materiais…';
      await nextFrame(); await nextFrame();
      const mesh = await window.FloripaMalha.create(data, photos, renderer);
      setSelection(null);
      if (state.mesh) state.mesh.dispose();
      state.data = data; state.mesh = mesh; state.region = code; scene.add(mesh.root);
      state.view = 'aerea'; setView('aerea'); fitRegion(); updatePanel(); applyLayers();
      state.lightFocus.set(Infinity, Infinity); renderer.shadowMap.needsUpdate = true;
      updateCamera(); renderer.render(scene, camera); loading.hidden = true; dirty();
      get('exportar-glb').disabled = get('exportar-dados').disabled = false;
      if (location.protocol !== 'file:') { const url = new URL(location.href); url.searchParams.set('regiao', code); history.replaceState(null, '', url); }
    } catch (error) {
      console.error(error); get('mensagem-carga').textContent = `Não foi possível montar a região. ${error.message}`;
      get('tentar-novamente').hidden = false; get('status-regiao').textContent = 'Falha de carregamento';
    } finally {
      state.busy = false;
      for (const button of document.querySelectorAll('[data-region]')) button.disabled = false;
    }
  }

  function download(blob, filename) {
    const url = URL.createObjectURL(blob), link = document.createElement('a'); link.href = url; link.download = filename;
    document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 15000);
  }

  async function exportGlb() {
    if (!state.mesh || state.busy || state.exporting) return;
    state.exporting = true;
    const button = get('exportar-glb'); button.disabled = true; button.textContent = 'Gerando GLB…';
    const mesh = state.mesh, code = state.region;
    // Impede trocar de recorte enquanto o exportador lê as texturas e os buffers.
    for (const region of document.querySelectorAll('[data-region]')) region.disabled = true;
    try {
      await loadScript('assets/floripa-3d/gltf-exporter-r159.js');
      await nextFrame();
      mesh.showWireframe(false); mesh.showPhotography(true); mesh.prepareFullDetail();
      const exporter = new window.FloripaGLTFExporter();
      const result = await exporter.parseAsync(mesh.detail, { binary: true, onlyVisible: false, maxTextureSize: 4096, includeCustomExtensions: false });
      download(new Blob([result], { type: 'model/gltf-binary' }), `floripa-${code}.glb`);
      toast('Malha local exportada com materiais, texturas e origem UTM.');
    } catch (error) { console.error(error); toast(`Não foi possível exportar GLB. ${error.message}`); }
    finally {
      state.exporting = false; applyLayers();
      button.disabled = false; button.textContent = 'Exportar GLB ↓';
      for (const region of document.querySelectorAll('[data-region]')) region.disabled = false;
    }
  }

  function pointerDown(event) {
    if (!state.mesh || state.busy) return;
    get('mundo').focus({ preventScroll: true });
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, button: event.button, pan: event.shiftKey || event.button !== 0 });
    event.preventDefault();
  }

  function pointerMove(event) {
    const p = pointers.get(event.pointerId); if (!p || !state.mesh) return;
    const dx = event.clientX - p.x, dy = event.clientY - p.y;
    if (pointers.size === 2 && state.view !== 'rua') {
      const other = [...pointers.entries()].find(([id]) => id !== event.pointerId)[1];
      const before = Math.hypot(p.x - other.x, p.y - other.y), after = Math.hypot(event.clientX - other.x, event.clientY - other.y);
      if (after > 8) zoom(before / after);
    } else if (state.view === 'rua') {
      walk.yaw -= dx * .005; walk.pitch = T.MathUtils.clamp(walk.pitch - dy * .0045, -1.1, 1.1);
    } else if (p.pan || state.view === 'planta' || event.shiftKey) {
      const factor = orbit.radius / Math.max(400, innerHeight) * .95, c = Math.cos(orbit.azimuth), s = Math.sin(orbit.azimuth);
      [orbit.x, orbit.z] = constrain(orbit.x - dx * factor * c + dy * factor * s, orbit.z + dx * factor * s + dy * factor * c);
    } else {
      orbit.azimuth -= dx * .005;
      orbit.elevation = T.MathUtils.clamp(orbit.elevation + dy * .0045, .14, 1.51);
    }
    p.x = event.clientX; p.y = event.clientY; dirty();
  }

  function move(dt) {
    if (!state.mesh || state.busy || !keys.size) return;
    const forward = Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown'));
    const strafe = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'));
    if (!forward && !strafe) return;
    if (state.view === 'rua') {
      const speed = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 22 : 7.5;
      const dx = (Math.sin(walk.yaw) * forward + Math.cos(walk.yaw) * strafe) * speed * dt;
      const dz = (Math.cos(walk.yaw) * forward - Math.sin(walk.yaw) * strafe) * speed * dt;
      [walk.x, walk.z] = constrain(walk.x + dx, walk.z + dz);
    } else {
      const speed = Math.max(12, orbit.radius * .35), s = Math.sin(orbit.azimuth), c = Math.cos(orbit.azimuth);
      [orbit.x, orbit.z] = constrain(orbit.x + (-s * forward + c * strafe) * speed * dt, orbit.z + (-c * forward - s * strafe) * speed * dt);
    }
    dirty();
  }

  function resize() {
    renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / Math.max(1, innerHeight);
    camera.setViewOffset(innerWidth, innerHeight, innerWidth > 900 ? -Math.min(115, innerWidth * .075) : 0, 0, innerWidth, innerHeight);
    camera.updateProjectionMatrix();
    if (state.data) buildMap(); dirty();
  }

  canvas.addEventListener('pointerdown', pointerDown); canvas.addEventListener('pointermove', pointerMove);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, e => pointers.delete(e.pointerId));
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', e => { if (!state.mesh) return; e.preventDefault(); zoom(Math.exp(T.MathUtils.clamp(e.deltaY, -180, 180) * .0016)); }, { passive: false });
  window.addEventListener('keydown', e => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.metaKey || e.ctrlKey || e.altKey) return;
    if (['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'].includes(e.code)) { keys.add(e.code); e.preventDefault(); }
  });
  window.addEventListener('keyup', e => keys.delete(e.code)); window.addEventListener('blur', () => { keys.clear(); pointers.clear(); });
  for (const button of document.querySelectorAll('[data-key]')) {
    button.addEventListener('pointerdown', e => { e.preventDefault(); button.setPointerCapture(e.pointerId); keys.add(button.dataset.key); });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(type, () => keys.delete(button.dataset.key));
  }
  mini.addEventListener('pointerdown', e => {
    if (!mapTransform || !state.mesh) return;
    const rect = mini.getBoundingClientRect(), { scale, dx, dy, l, t, ratio } = mapTransform;
    const x = l + ((e.clientX - rect.left) * ratio - dx) / scale, z = t + ((e.clientY - rect.top) * ratio - dy) / scale;
    focusAt(x, z, Math.min(orbit.radius, 600));
  });
  for (const button of document.querySelectorAll('[data-region]')) button.addEventListener('click', () => changeRegion(button.dataset.region));
  for (const button of document.querySelectorAll('button[data-view]')) button.addEventListener('click', () => setView(button.dataset.view));
  for (const input of document.querySelectorAll('[data-layer]')) input.addEventListener('change', () => { layerState[input.dataset.layer] = input.checked; applyLayers(); });
  get('camadas-toggle').addEventListener('click', () => { const panel = get('camadas'); panel.hidden = !panel.hidden; get('camadas-toggle').setAttribute('aria-expanded', String(!panel.hidden)); });
  get('recolher').addEventListener('click', () => { const content = get('painel-conteudo'); content.hidden = !content.hidden; get('recolher').textContent = content.hidden ? '+' : '−'; get('recolher').setAttribute('aria-expanded', String(!content.hidden)); });
  get('busca').addEventListener('input', renderSearch);
  get('busca').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); get('resultados').querySelector('button')?.click(); } });
  get('zoom-mais').addEventListener('click', () => zoom(.76)); get('zoom-menos').addEventListener('click', () => zoom(1.32));
  get('reenquadrar').addEventListener('click', () => { setSelection(null); if (state.view === 'rua') setView('aerea'); fitRegion(); });
  get('reset-norte').addEventListener('click', () => { if (state.view === 'rua') walk.yaw = Math.PI; else orbit.azimuth = 0; dirty(); });
  get('selecionar-rua').addEventListener('click', () => setView('rua'));
  get('limpar-selecao').addEventListener('click', () => setSelection(null));
  get('tentar-novamente').addEventListener('click', () => changeRegion(state.requested));
  get('exportar-dados').addEventListener('click', () => { if (state.data) download(new Blob([JSON.stringify(state.data)], { type: 'application/json' }), `floripa-${state.region}-geografia.json`); });
  get('exportar-glb').addEventListener('click', exportGlb);
  window.addEventListener('resize', resize);

  let before = 0;
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = before ? Math.min((now - before) / 1000, .22) : 0; before = now;
    move(dt);
    if (state.dirty && state.mesh) {
      state.dirty = false; updateCamera(); renderer.render(scene, camera); updateLabels(); drawMap();
    }
  }
  // A fábrica de malhas é independente da interface. Este acesso também permite verificar a cena ativa.
  window.FloripaVisualizador = { get data() { return state.data; }, get mesh() { return state.mesh; }, get camera() { return camera; },
    get renderer() { return renderer; }, get view() { return state.view; }, changeRegion, setView, focusAt, exportGlb };
  resize(); requestAnimationFrame(animate);
  if (innerWidth <= 680) get('recolher').click();
  const initial = new URLSearchParams(location.search).get('regiao');
  changeRegion(regionMeta[initial] ? initial : 'centro');
})();
