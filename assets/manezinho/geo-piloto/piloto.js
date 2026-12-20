(() => {
  'use strict';
  const T = window.THREE;
  const data = window.MTAGeografiaPiloto;
  const city = window.MTACidadePiloto;
  const get = id => document.getElementById(id);
  const status = get('carregando');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(pointer: coarse)').matches;
  const formatMeters = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

  async function start() {
    const scene = new T.Scene();
    scene.fog = new T.FogExp2('#a9bdc4', .00006);
    scene.add(new T.HemisphereLight('#e3eefb', '#979583', 1.6));
    const sun = new T.DirectionalLight('#fff3d9', 2.4);
    sun.position.set(-108, 160, -90);
    sun.shadow.camera.left = sun.shadow.camera.bottom = -75;
    sun.shadow.camera.right = sun.shadow.camera.top = 75;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 325;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.normalBias = .24;
    sun.shadow.bias = -.00012;
    scene.add(sun, sun.target);

    const renderer = new T.WebGLRenderer({ antialias: !touch, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.3 : 1.6));
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    const backdrop = atmosphere();
    scene.background = backdrop;
    const environment = new T.PMREMGenerator(renderer);
    scene.environment = environment.fromEquirectangular(backdrop).texture;
    environment.dispose();
    const canvas = renderer.domElement;
    get('mundo').append(canvas);
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      status.hidden = false;
      status.textContent = 'A renderização 3D foi interrompida. Recarregue a página para retomar.';
    });

    const layers = city.make(scene, renderer);
    const camera = new T.PerspectiveCamera(45, 1, 1.4, 18000);
    const look = new T.Vector3();
    const desired = new T.Vector3();
    const target = new T.Vector3();
    const compassOrigin = new T.Vector3();
    const compassNorth = new T.Vector3();
    const northward = new T.Vector3(0, 0, -10);
    const shadowCenter = new T.Vector3(Infinity, Infinity, Infinity);
    const compass = document.querySelector('.orientacao span');
    const orbit = { azimuth: .89, elevation: .62, radius: 4250, x: -180, z: 110 };
    const player = { x: 0, z: 0, y: 0, yaw: 0, speed: 0, start: 0, next: 1, completed: false };
    const car = await makeCar();
    const labels = makeLabels();
    scene.add(car, labels);
    let view = 'aerea';
    let snap = true;
    let orbitDrag = null;
    let frameBefore = 0;
    let pulse = 0;
    const inputs = new Set();
    const map = makeMap();
    const total = data.legs.reduce((n, [distance]) => n + distance, 0);
    get('distancia').textContent = `${formatMeters.format(total / 1000)} km`;

    function atmosphere() {
      const panorama = document.createElement('canvas');
      panorama.width = 512;
      panorama.height = 256;
      const ctx = panorama.getContext('2d');
      const colors = ctx.createLinearGradient(0, 0, 0, 256);
      for (const [position, color] of [[0, '#32658e'], [.27, '#81adc9'], [.47, '#c4d8dc'], [.53, '#dee2d6'], [.62, '#657578'], [1, '#30444e']]) colors.addColorStop(position, color);
      ctx.fillStyle = colors;
      ctx.fillRect(0, 0, 512, 256);
      const sun = ctx.createRadialGradient(124, 71, 0, 124, 71, 32);
      sun.addColorStop(0, '#fff8db');
      sun.addColorStop(.1, '#fff4d7d1');
      sun.addColorStop(1, '#fff5db00');
      ctx.fillStyle = sun;
      ctx.fillRect(80, 30, 90, 85);
      const map = new T.CanvasTexture(panorama);
      map.mapping = T.EquirectangularReflectionMapping;
      map.colorSpace = T.SRGBColorSpace;
      return map;
    }

    async function makeCar() {
      const loader = new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder);
      let gltf;
      if (location.protocol === 'file:') {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'assets/manezinho/frota-modelos.js';
          script.onload = resolve;
          script.onerror = reject;
          document.head.append(script);
        });
        const binary = Uint8Array.from(atob(window.MTAVehicleData['cruze-ltz-2014']), character => character.charCodeAt(0));
        gltf = await loader.parseAsync(binary.buffer, '');
      } else gltf = await loader.loadAsync('assets/manezinho/cruze-ltz-2014.glb');
      const group = new T.Group(), shell = new T.Group();
      const model = gltf.scene;
      group.add(shell);
      shell.add(model);
      model.updateMatrixWorld(true);
      const axle = (a, b) => model.getObjectByName(a).getWorldPosition(new T.Vector3())
        .add(model.getObjectByName(b).getWorldPosition(new T.Vector3())).multiplyScalar(.5);
      const front = axle('wheel_FL', 'wheel_FR'), back = axle('wheel_RL', 'wheel_RR');
      shell.rotation.y = -Math.atan2(front.x - back.x, front.z - back.z);
      shell.updateMatrixWorld(true);
      const bounds = new T.Box3().setFromObject(shell);
      const center = bounds.getCenter(new T.Vector3());
      const size = bounds.getSize(new T.Vector3());
      shell.position.set(-center.x, -bounds.min.y, -center.z);
      group.scale.set(2.035 / size.x, 1.475 / size.y, 4.60 / size.z);
      model.traverse(node => {
        if (!node.isMesh) return;
        for (const material of [].concat(node.material)) {
          material.envMapIntensity = 1.04;
          if (material.transmission > 0) {
            material.transmission = 0;
            material.transparent = true;
            material.opacity = .35;
            material.depthWrite = false;
          }
        }
      });
      const shadow = new T.Mesh(new T.CircleGeometry(1.29, 20), new T.MeshBasicMaterial({ color: '#1f2a29', opacity: .4, transparent: true, depthWrite: false }));
      shadow.rotation.x = -Math.PI / 2;
      shadow.scale.y = 1.75;
      shadow.position.y = .055;
      group.add(shadow);
      return group;
    }

    function makeLabels() {
      const group = new T.Group();
      for (const [id, label, [x, z]] of data.starts) {
        const plate = document.createElement('canvas');
        plate.width = 512;
        plate.height = 96;
        const ctx = plate.getContext('2d');
        ctx.font = '600 39px system-ui';
        const width = Math.ceil(ctx.measureText(label).width) + 78;
        ctx.fillStyle = '#15363c';
        ctx.fillRect((512 - width) / 2, 10, width, 62);
        ctx.fillStyle = '#efdc93';
        ctx.beginPath();
        ctx.arc((512 - width) / 2 + 24, 41, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f8f7e6';
        ctx.fillText(label, (512 - width) / 2 + 44, 54);
        const map = new T.CanvasTexture(plate);
        map.colorSpace = T.SRGBColorSpace;
        const marker = new T.Sprite(new T.SpriteMaterial({ map, depthTest: false, toneMapped: false }));
        marker.renderOrder = 15;
        if (id === 'ponte') {
          const bridge = city.roads.find(road => road.bridge === 2);
          const node = bridge.nodes[Math.floor(bridge.nodes.length / 2)];
          marker.position.set(node.x, 103, node.z);
        } else marker.position.set(x, city.ground(x, z) + 82, z);
        group.add(marker);
      }
      return group;
    }

    function makeMap() {
      const display = get('minimapa');
      const base = document.createElement('canvas');
      const ctx = display.getContext('2d');
      const draw = base.getContext('2d');
      const [left, top, right, bottom] = data.bounds;
      let scale, offsetX, offsetY;
      const projection = (x, z) => [offsetX + (x - left) * scale, offsetY + (z - top) * scale];
      function trace(coords, close = false) {
        for (let i = 0; i < coords.length; i += 2) {
          const p = projection(coords[i], coords[i + 1]);
          if (i === 0) draw.moveTo(...p);
          else draw.lineTo(...p);
        }
        if (close) draw.closePath();
      }
      function rebuild() {
        const w = display.clientWidth, h = display.clientHeight;
        const resolution = Math.min(2, devicePixelRatio);
        display.width = base.width = w * resolution;
        display.height = base.height = h * resolution;
        scale = Math.min((w - 10) / (right - left), (h - 10) / (bottom - top));
        offsetX = (w - scale * (right - left)) / 2;
        offsetY = (h - scale * (bottom - top)) / 2;
        draw.setTransform(resolution, 0, 0, resolution, 0, 0);
        draw.fillStyle = '#204650';
        draw.fillRect(0, 0, w, h);
        draw.fillStyle = '#697e72';
        for (const polygon of data.land) {
          draw.beginPath();
          for (const ring of polygon) trace(ring, true);
          draw.fill('evenodd');
        }
        draw.lineCap = 'round';
        draw.lineJoin = 'round';
        for (const kind of [3, 2, 1, 0]) {
          draw.beginPath();
          for (const road of data.roads) if (road[2] === kind) trace(road.at(-1));
          draw.strokeStyle = ['#e2d9b7', '#bec1aa', '#a1ae9b', '#85998b'][kind];
          draw.lineWidth = [1.05, .7, .48, .28][kind];
          draw.stroke();
        }
        for (const [width, color] of [[3.8, '#3c463c'], [2.1, '#ffdc7e']]) {
          draw.beginPath();
          for (const [, route] of data.legs) trace(route);
          draw.lineWidth = width;
          draw.strokeStyle = color;
          draw.stroke();
        }
        for (const [, , [x, z]] of data.starts) {
          draw.beginPath();
          draw.arc(...projection(x, z), 3.1, 0, Math.PI * 2);
          draw.fillStyle = '#f1dda2';
          draw.fill();
        }
        draw.fillStyle = '#f7edc9';
        draw.font = '600 9px system-ui';
        draw.fillText('N ↑', 10, 17);
      }
      function paint() {
        if (display.clientWidth < 1) return;
        if (Math.abs(display.width - display.clientWidth * Math.min(2, devicePixelRatio)) > 1 || !scale) rebuild();
        ctx.drawImage(base, 0, 0);
        const factor = display.width / display.clientWidth;
        const [x, y] = projection(player.x, player.z).map(value => value * factor);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.PI - player.yaw);
        ctx.scale(factor, factor);
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.lineTo(4.3, 4.5);
        ctx.lineTo(0, 2);
        ctx.lineTo(-4.3, 4.5);
        ctx.closePath();
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#18363b';
        ctx.fillStyle = '#fafff7';
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      return { paint, rebuild };
    }

    function resize() {
      const area = get('mundo');
      camera.aspect = area.clientWidth / area.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(area.clientWidth, area.clientHeight, false);
      map.rebuild();
      map.paint();
    }

    function setView(mode) {
      const street = mode === 'rua';
      view = mode;
      document.body.dataset.view = mode;
      layers.surfaces.visible = street;
      layers.buildings.visible = mode !== 'planta';
      if (layers.grass) layers.grass.visible = street;
      renderer.shadowMap.enabled = street && !touch;
      sun.castShadow = renderer.shadowMap.enabled;
      shadowCenter.set(Infinity, Infinity, Infinity);
      inputs.clear();
      if (street) snap = true;
      for (const button of document.querySelectorAll('[data-camera]')) button.setAttribute('aria-pressed', String(button.dataset.camera === mode));
      document.querySelector('.conducao').hidden = !street;
      document.querySelector('.toque').hidden = !street;
      get('ajuda').textContent = street ? (touch ? 'Use as setas para dirigir' : 'WASD ou setas · R volta ao início') : (touch ? 'Arraste para mover · Toque duas vezes para aproximar' : 'Arraste para mover · Role para aproximar');
      if (street && document.activeElement.closest('.painel')) canvas.focus({ preventScroll: true });
      map.rebuild();
      map.paint();
    }

    function reset(index = player.start) {
      const [, , [x, z], yaw, way] = data.starts[index];
      const startRoad = city.surface(x, z, null, 0, way);
      const width = startRoad?.road.lanes > 1 ? Math.min(1.5, startRoad.road.width / 4) : 0;
      const laneX = x - Math.cos(yaw) * width, laneZ = z + Math.sin(yaw) * width;
      const lane = city.surface(laneX, laneZ, null, 0, way);
      Object.assign(player, { x: lane ? laneX : x, z: lane ? laneZ : z, yaw, speed: 0, start: index, next: index + 1, completed: false });
      player.y = (lane ?? startRoad)?.y ?? city.ground(x, z) + .25;
      car.position.set(player.x, player.y, player.z);
      car.rotation.y = yaw;
      inputs.clear();
      snap = true;
      updateInstruments();
    }

    const bindings = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'brake' };
    addEventListener('keydown', event => {
      if (view !== 'rua' || event.altKey || event.ctrlKey || event.metaKey || event.target.matches('input, select, textarea')) return;
      if (event.code === 'KeyR' && !event.repeat) reset();
      const key = bindings[event.code];
      if (!key || event.code === 'Space' && event.target.closest('button, summary, a')) return;
      event.preventDefault();
      inputs.add(key);
    });
    addEventListener('keyup', event => inputs.delete(bindings[event.code]));
    addEventListener('blur', () => inputs.clear());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) inputs.clear();
      frameBefore = 0;
    });
    addEventListener('resize', resize);
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', 'Vista interativa de Florianópolis');
    canvas.addEventListener('pointerdown', event => {
      if (view === 'rua' || event.button !== 0) return;
      canvas.setPointerCapture(event.pointerId);
      orbitDrag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    });
    canvas.addEventListener('pointermove', event => {
      if (orbitDrag?.id !== event.pointerId || view === 'rua') return;
      const dx = event.clientX - orbitDrag.x, dy = event.clientY - orbitDrag.y;
      if (view === 'planta') {
        orbit.x = T.MathUtils.clamp(orbit.x - dx * orbit.radius / innerHeight, -2050, 1950);
        orbit.z = T.MathUtils.clamp(orbit.z - dy * orbit.radius / innerHeight, -1050, 1050);
      } else {
        orbit.azimuth -= dx * .008;
        orbit.elevation = T.MathUtils.clamp(orbit.elevation + dy * .005, .21, 1.49);
      }
      orbitDrag.x = event.clientX;
      orbitDrag.y = event.clientY;
    });
    canvas.addEventListener('lostpointercapture', () => { orbitDrag = null; });
    canvas.addEventListener('wheel', event => {
      if (view === 'rua') return;
      event.preventDefault();
      orbit.radius = T.MathUtils.clamp(orbit.radius * Math.exp(event.deltaY * .0013), 460, 6600);
    }, { passive: false });
    canvas.addEventListener('dblclick', () => {
      if (view !== 'rua') orbit.radius = Math.max(480, orbit.radius < 1300 ? 4870 : orbit.radius * .65);
    });
    for (const button of document.querySelectorAll('[data-camera]')) button.addEventListener('click', () => setView(button.dataset.camera));
    for (const button of document.querySelectorAll('[data-start]')) button.addEventListener('click', () => {
      reset(data.starts.findIndex(start => start[0] === button.dataset.start));
      setView('rua');
    });
    for (const button of document.querySelectorAll('[data-key]')) {
      button.addEventListener('pointerdown', event => {
        button.setPointerCapture(event.pointerId);
        inputs.add(button.dataset.key);
      });
      button.addEventListener('lostpointercapture', () => inputs.delete(button.dataset.key));
      button.addEventListener('pointerup', () => inputs.delete(button.dataset.key));
      button.addEventListener('pointercancel', () => inputs.delete(button.dataset.key));
    }
    get('dirigir').addEventListener('click', () => { reset(0); setView('rua'); });
    get('retomar').addEventListener('click', () => reset());
    get('ampliar').addEventListener('click', event => {
      const button = event.currentTarget;
      const open = button.closest('.mapa').classList.toggle('ampliado');
      button.setAttribute('aria-pressed', String(open));
      button.setAttribute('aria-label', open ? 'Reduzir minimapa' : 'Ampliar minimapa');
      map.rebuild();
      map.paint();
    });

    function updateInstruments() {
      get('velocidade').textContent = Math.round(Math.abs(player.speed) * 3.6);
      const road = city.surface(player.x, player.z, player.y, 2)?.road;
      get('via').textContent = road?.name || (road?.kind === 3 ? 'Acesso local' : 'Via local');
      const destination = player.completed ? 'Circuito concluído' : data.starts[player.next]?.[1];
      const note = destination ? (player.completed ? destination : `Próximo ponto: ${destination}`) : 'Explore o Centro';
      if (get('destino').textContent !== note) get('destino').textContent = note;
    }

    function drive(dt) {
      const up = inputs.has('up'), down = inputs.has('down');
      const turn = Number(inputs.has('left')) - Number(inputs.has('right'));
      if (up !== down) {
        const acceleration = up ? (player.speed < 0 ? 12 : 6.8) : (player.speed > 0 ? -13 : -4.1);
        player.speed += dt * acceleration;
      } else player.speed *= Math.exp(-dt * 1.8);
      if (inputs.has('brake')) player.speed *= Math.exp(-dt * 8);
      player.speed = T.MathUtils.clamp(player.speed, -7, 23);
      const steer = Math.min(1, Math.abs(player.speed) / 5) * (1.6 - Math.abs(player.speed) * .037);
      player.yaw += turn * steer * Math.sign(player.speed) * dt;
      const distance = player.speed * dt;
      const x = player.x + Math.sin(player.yaw) * distance;
      const z = player.z + Math.cos(player.yaw) * distance;
      const road = city.surface(x, z, player.y, .12);
      if (road) {
        player.x = x;
        player.z = z;
        player.y = road.y;
      } else player.speed *= Math.exp(-dt * 21);
      const front = city.surface(player.x + Math.sin(player.yaw) * 1.8, player.z + Math.cos(player.yaw) * 1.8, player.y, .65);
      const pitch = front ? Math.atan2(player.y - front.y, 1.8) : 0;
      car.position.set(player.x, player.y + .04, player.z);
      car.rotation.set(T.MathUtils.lerp(car.rotation.x, pitch, .14), player.yaw, 0, 'YXZ');
      const next = data.starts[player.next]?.[2];
      if (next && Math.hypot(next[0] - player.x, next[1] - player.z) < 42) {
        player.next++;
        player.completed = player.next >= data.starts.length;
      }
    }

    function cameraPosition(dt) {
      if (view === 'rua') {
        const distance = 11.8 + Math.max(0, player.speed) * .07;
        const dx = Math.sin(player.yaw), dz = Math.cos(player.yaw);
        desired.set(player.x - dx * distance, Math.max(player.y + 4.7, city.ground(player.x - dx * distance, player.z - dz * distance) + 2), player.z - dz * distance);
        target.set(player.x + dx * 15, player.y + 1.8, player.z + dz * 15);
      } else {
        const plan = view === 'planta';
        const elevation = plan ? 1.5706 : orbit.elevation;
        const radius = orbit.radius * (camera.aspect < 1 ? 1.45 : 1);
        const yaw = plan ? Math.PI : orbit.azimuth + Math.PI;
        target.set(orbit.x, 5, orbit.z);
        desired.set(orbit.x + Math.sin(yaw) * Math.cos(elevation) * radius,
          Math.sin(elevation) * radius, orbit.z + Math.cos(yaw) * Math.cos(elevation) * radius * (plan ? -1 : 1));
        for (const marker of labels.children) marker.scale.set(radius * .105, radius * .0197, 1);
      }
      const smoothing = snap || reduceMotion && view !== 'rua' ? 1 : 1 - Math.exp(-dt * (view === 'rua' ? 7 : 5));
      camera.position.lerp(desired, smoothing);
      look.lerp(target, smoothing);
      camera.lookAt(look);
      camera.updateMatrixWorld();
      compassOrigin.copy(look).project(camera);
      compassNorth.copy(look).add(northward).project(camera);
      const north = Math.atan2((compassNorth.x - compassOrigin.x) * camera.aspect, compassNorth.y - compassOrigin.y);
      compass.style.transform = `rotate(${north}rad)`;
      snap = false;
    }

    function animate(now) {
      const dt = frameBefore ? Math.min(.33, (now - frameBefore) / 1000) : 0;
      frameBefore = now;
      if (view === 'rua' && dt > 0) {
        const steps = Math.ceil(dt / .022);
        for (let i = 0; i < steps; i++) drive(dt / steps);
      }
      car.visible = view === 'rua';
      labels.visible = view !== 'rua';
      layers.time.value = reduceMotion ? 0 : now / 1000;
      if (sun.castShadow && Math.hypot(player.x - shadowCenter.x, player.y - shadowCenter.y, player.z - shadowCenter.z) > 16) {
        sun.position.set(player.x - 108, player.y + 160, player.z - 90);
        sun.target.position.set(player.x, player.y, player.z);
        shadowCenter.copy(sun.target.position);
        renderer.shadowMap.needsUpdate = true;
      }
      cameraPosition(dt);
      renderer.render(scene, camera);
      pulse += dt;
      if (pulse > .11) {
        if (view === 'rua') updateInstruments();
        map.paint();
        pulse = 0;
      }
      requestAnimationFrame(animate);
    }

    reset(0);
    setView('aerea');
    resize();
    status.hidden = true;
    requestAnimationFrame(animate);
  }

  start().catch(error => {
    status.textContent = 'O mapa 3D não pôde ser iniciado. Tente um navegador com WebGL 2.';
    console.error(error);
  });
})();
