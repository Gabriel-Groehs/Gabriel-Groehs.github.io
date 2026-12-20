/* Pedestres com texturas e animação esquelética. Fontes no catálogo do projeto. */
window.MTAActors = (() => {
  "use strict";

  const models = new Map();
  const lowDetailGeometry = new Map();
  let runtime = null;
  let regionalTask = null;
  let regionalFinished = false;
  const awaitingRegion = new Map();
  const regionalProfiles = new Set([
    "moradora-ilha", "corredora-ilha", "praia-ilha", "praia-moradora", "guarda-ilha",
  ]);
  const renderedModes = new Set(["idle", "walk", "run", "wave", "talk", "jog", "flee", "stand", "down", "air"]);
  const palette = [0xcad0db, 0xdde0cb, 0xe6c3ae, 0xd3c3dd, 0xabc4d3, 0xffffff];
  const maleStreet = ["walker", "sam", "jordan", "sam", "walker", "road-worker", "dog-walker"];
  const femaleStreet = ["maya", "harper", "maya", "harper", "cyclist"];
  const swatches = new WeakMap();

  function renderMeshes(root) {
    const meshes = [];
    root.traverse(node => { if (node.isMesh) meshes.push(node); });
    return meshes;
  }

  function loadBodyDetails(key, model, diagnostics) {
    const profile = key.slice(0, -4);
    const full = models.get(profile)?.scene;
    if (!full) throw new Error("Perfil original indisponível: " + profile);
    const high = renderMeshes(full);
    const medium = renderMeshes(model.scene);
    if (high.length !== medium.length || high.some((mesh, i) =>
      mesh.name !== medium[i].name || mesh.isSkinnedMesh !== medium[i].isSkinnedMesh)) {
      throw new Error("Estrutura de malha incompatível com " + profile);
    }
    lowDetailGeometry.set(profile, medium.map(mesh => mesh.geometry));
    diagnostics.ok.push("pessoa-lod:" + profile);
  }

  async function load(loader, payload, diagnostics, bytesFromBase64, clone) {
    runtime ??= { loader, diagnostics, bytesFromBase64, clone };
    await Promise.all(Object.entries(payload || {}).map(async ([key, data]) => {
      try {
        const model = await loader.parseAsync(bytesFromBase64(data).buffer, "");
        if (key.endsWith("-lod")) {
          loadBodyDetails(key, model, diagnostics);
          return;
        }
        let skinned = false;
        model.scene.traverse(node => { skinned ||= node.isSkinnedMesh === true; });
        if (key !== "nora" && key !== "surf-face" && (!skinned || !model.animations.some(clip => /walk/i.test(clip.name)))) {
          throw new Error("Malha sem esqueleto ou animação de caminhada");
        }
        models.set(key, model);
        diagnostics.ok.push("pessoa:" + key);
      } catch (error) {
        diagnostics.fail.push("pessoa:" + key + ": " + error.message);
      }
    }));
  }

  function loadRegional() {
    if (!runtime || regionalTask) return regionalTask;
    const { loader, diagnostics, bytesFromBase64 } = runtime;
    regionalTask = new Promise(resolve => {
      const script = document.createElement("script");
      script.src = "assets/manezinho/pessoas-regionais-modelos.js";
      script.async = true;
      script.onload = () => {
        const payload = window.MTARegionalActorData;
        delete window.MTARegionalActorData;
        script.remove();
        resolve(load(loader, payload, diagnostics, bytesFromBase64));
      };
      script.onerror = () => {
        script.remove();
        diagnostics.fail.push("pessoas regionais: arquivo de modelos indisponível");
        resolve();
      };
      document.head.appendChild(script);
    }).then(() => {
      regionalFinished = true;
      for (const [actor, entry] of awaitingRegion) {
        awaitingRegion.delete(actor);
        try {
          attach(actor, entry.seed, entry.options, entry.tools);
        } catch (error) {
          diagnostics.fail.push("troca visual regional: " + error.message);
        }
      }
    });
    return regionalTask;
  }

  const extraProfiles = new Set(["cao-beagle", "cao-labrador", "cao-pastor", "cao-dachshund", "cao-lulu", "cao-maltes", "vestido-verao", "praia-biquini", "fauna-cavalo", "fauna-tigre", "soldado-uniforme", "policial-uniforme"]);
  const extraTasks = new Map();
  let extraQueue = Promise.resolve();

  function extraPayload(profile) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.async = true;
      script.src = "assets/manezinho/modelos-extras/" + profile + ".js?v=20261212";
      script.onload = () => {
        const data = window.MTAExtraModelData?.[profile];
        if (data) delete window.MTAExtraModelData[profile];
        script.remove();
        if (data) resolve(data);
        else reject(new Error("Dados do modelo ausentes"));
      };
      script.onerror = () => {
        script.remove();
        reject(new Error("Arquivo do modelo indisponível"));
      };
      document.head.appendChild(script);
    });
  }

  function demand(profile) {
    if (!runtime || !extraProfiles.has(profile)) return Promise.resolve();
    if (extraTasks.has(profile)) return extraTasks.get(profile);
    const { loader, diagnostics, bytesFromBase64 } = runtime;
    const task = extraQueue.then(async () => {
      try {
        const payload = await extraPayload(profile);
        const model = await loader.parseAsync(bytesFromBase64(payload).buffer, "");
        const meshes = renderMeshes(model.scene);
        if (!meshes.length) throw new Error("Malha vazia");
        if (profile === "praia-biquini") prepareBeachModel(meshes);
        for (const mesh of meshes) {
          if (!mesh.isSkinnedMesh) continue;
          mesh.geometry.computeBoundingSphere();
          mesh.geometry.boundingSphere.radius *= 1.65;
        }
        models.set(profile, model);
        window.MTALocalModels?.track("visual:" + profile, model.scene);
        diagnostics.ok.push("visual:" + profile);
        return model;
      } catch (error) {
        diagnostics.fail.push(profile + ": " + error.message);
      }
    });
    extraTasks.set(profile, task);
    extraQueue = task;
    return task;
  }

  function prepareBeachModel(meshes) {
    const skin = meshes.find(mesh => mesh.material.name === "Skin_2")?.material;
    const suit = meshes.find(mesh => mesh.material.name === "Lycra_Navy")?.material;
    if (!skin || !suit) throw new Error("Materiais da roupa de praia ausentes");
    for (const mesh of meshes) {
      const material = mesh.material;
      if (material.name === "Lens_Dark" || material.name === "Frame_Black") mesh.visible = false;
      if (material.name === "Cap_Silicone") {
        material.color.setHex(0x281e1a);
        material.roughness = .89;
        material.onBeforeCompile = shader => {
          shader.vertexShader = "varying vec3 vMtaCabelo;\n" + shader.vertexShader.replace(
            "#include <begin_vertex>", "#include <begin_vertex>\nvMtaCabelo = position;");
          shader.fragmentShader = "varying vec3 vMtaCabelo;\n" + shader.fragmentShader.replace("#include <color_fragment>", `
            #include <color_fragment>
            float groove = sin(vMtaCabelo.x*1140.0 + sin(vMtaCabelo.z*38.0)*4.1 + vMtaCabelo.y*27.0);
            diffuseColor.rgb *= .98 + .26*groove*(1.0-smoothstep(.0004,.004,length(fwidth(vMtaCabelo))));
          `);
        };
      }
    }
    suit.color.setHex(0x286c70);
    suit.onBeforeCompile = shader => {
      shader.uniforms.uMtaBeachSkin = { value: skin.color };
      shader.vertexShader = "varying vec3 vMtaBeach;\n" + shader.vertexShader.replace(
        "#include <begin_vertex>", "#include <begin_vertex>\nvMtaBeach = position;");
      shader.fragmentShader = "uniform vec3 uMtaBeachSkin; varying vec3 vMtaBeach;\n" + shader.fragmentShader.replace(
        "#include <map_fragment>", `
        #include <map_fragment>
        float lowerHem = 1.001 + .022*smoothstep(.055,.175,abs(vMtaBeach.x));
        float upperHem = 1.203 + .018*smoothstep(.020,.093,abs(vMtaBeach.x));
        float hems = max(1.0-smoothstep(lowerHem-.002,lowerHem+.002,vMtaBeach.y),
                         smoothstep(upperHem-.002,upperHem+.002,vMtaBeach.y));
        float stitching = max(1.0-smoothstep(.001,.009,abs(vMtaBeach.y-lowerHem)),
                              1.0-smoothstep(.001,.008,abs(vMtaBeach.y-upperHem)));
        float shade = .97 + .025*sin(vMtaBeach.x*22.0+vMtaBeach.z*17.0);
        diffuseColor.rgb = mix(uMtaBeachSkin*shade, diffuseColor.rgb + vec3(.12,.30,.29)*stitching*.24, hems);
        `).replace("#include <roughnessmap_fragment>", `
        #include <roughnessmap_fragment>
        roughnessFactor = mix(.65,roughnessFactor,hems);
        `);
    };
  }

  async function animalVisual(profile) {
    const source = await demand(profile);
    if (!source) return;
    const root = runtime.clone(source.scene);
    const meshes = renderMeshes(root);
    const skeletons = new Set();
    root.name = "animal-texturizado";
    root.userData.profile = profile;
    for (const mesh of meshes) {
      mesh.receiveShadow = true;
      mesh.castShadow = !mesh.isSkinnedMesh || /fur|coat/i.test(mesh.material.name);
      if (mesh.isSkinnedMesh) {
        skeletons.add(mesh.skeleton);
        mesh.frustumCulled = false;
      }
    }
    if (!source.animations.length) return texturedSmallDog(root, meshes[0], profile);

    const clips = clipMap(source.animations);
    const clipsByMode = bind(root, clips);
    let active = null, clock = 0, transition = 0;
    return {
      root,
      update(dt, speed, state) {
        const rest = clipsByMode[state];
        const desired = speed <= .17 ? (rest?.clip ? rest : clipsByMode.idle) :
          speed > 2 ? clipsByMode.run : clipsByMode.walk;
        if (!desired?.clip) return;
        if (desired !== active) {
          active = desired;
          clock = 0;
          transition = 0;
          for (const { node, prop, previous } of active.links) previous.copy(node[prop]);
        }
        const rate = speed > .17 ? Math.max(.63, Math.min(1.35, speed / (speed > 2 ? 3.5 : 1))) : 1;
        clock = (clock + dt * rate) % active.clip.duration;
        transition = Math.min(1, transition + dt * 7);
        for (const { node, prop, previous, sample } of active.links) {
          const value = node[prop];
          const a = sample.evaluate(clock);
          if (transition < 1) {
            value.fromArray(a);
            if (prop === "quaternion") value.slerp(previous, 1-transition);
            else value.lerp(previous, 1-transition);
          } else value.fromArray(a);
        }
      },
      dispose() {
        root.removeFromParent();
        for (const skeleton of skeletons) skeleton.dispose();
      },
    };
  }

  function texturedSmallDog(root, mesh, profile) {
    const geometry = mesh.geometry;
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox;
    const height = max.y - min.y;
    const size = (profile === "cao-lulu" ? .388 : .31) / height;
    const gait = { value: 0 }, intensity = { value: 0 };
    const ground = { value: min.y }, mid = { value: (min.z + max.z) / 2 };
    const material = mesh.material.clone();
    material.metalness = 0;
    material.metalnessMap = null;
    mesh.material = material;
    material.onBeforeCompile = shader => {
      shader.uniforms.uMtaPetGait = gait;
      shader.uniforms.uMtaPetMotion = intensity;
      shader.uniforms.uMtaPetGround = ground;
      shader.uniforms.uMtaPetMid = mid;
      shader.vertexShader = `
        uniform float uMtaPetGait;
        uniform float uMtaPetMotion;
        uniform float uMtaPetGround;
        uniform float uMtaPetMid;
      ` + shader.vertexShader.replace("#include <begin_vertex>", `
        #include <begin_vertex>
        float polarity = step(0.0,position.x) == step(uMtaPetMid,position.z) ? 1.0 : -1.0;
        float lift = sin(uMtaPetGait) * polarity;
        float paw = 1.0-smoothstep(.05,.56,position.y-uMtaPetGround);
        transformed.z += .15*uMtaPetMotion*lift*paw;
        transformed.y += .14*uMtaPetMotion*max(lift,0.0)*paw;
      `);
    };
    root.scale.setScalar(size);
    root.position.y = -min.y * size;
    let phase = 0;
    return {
      root,
      update(dt, speed) {
        intensity.value = Math.min(1, speed * .77);
        phase += dt * (5 + speed * 6);
        gait.value = phase;
        root.rotation.x = Math.sin(phase * 2) * intensity.value * .022;
        root.position.y = -min.y * size + Math.abs(Math.sin(phase)) * intensity.value * .013;
      },
      dispose() {
        root.removeFromParent();
        material.dispose();
      },
    };
  }


  function clipMap(clips) {
    const find = (...names) => {
      for (const name of names) {
        const clip = clips.find(candidate => candidate.name.toLowerCase() === name);
        if (clip) return clip;
      }
      return null;
    };
    const idle = find("idle_standing", "idle");
    const walk = find("walk_relaxed", "walk", "walk_brisk");
    return {
      idle,
      walk,
      run: find("run", "gallop", "jog", "walk_brisk") || walk,
      talk: find("look_around") || idle,
      wave: find("wave", "look_around") || idle,
      air: find("jump") || idle,
      sit: find("sit"),
      graze: find("graze"),
    };
  }

  function bind(model, clips) {
    const byName = new Map();
    model.traverse(node => { if (node.name) byName.set(node.name, node); });
    const cache = new Map();
    function bindings(clip) {
      if (!clip) return [];
      if (cache.has(clip)) return cache.get(clip);
      const links = [];
      for (const track of clip.tracks) {
        const dot = track.name.lastIndexOf(".");
        const node = byName.get(track.name.slice(0, dot));
        const prop = track.name.slice(dot + 1);
        if (!node || !["position", "quaternion", "scale"].includes(prop)) continue;
        links.push({
          node, prop,
          sample: track.createInterpolant(),
          previous: node[prop].clone(),
          rest: node[prop].clone(),
        });
      }
      cache.set(clip, links);
      return links;
    }
    const map = {};
    for (const [key, clip] of Object.entries(clips)) map[key] = { clip, links: bindings(clip) };
    return map;
  }

  function recolor(model, seed) {
    const color = palette[seed % palette.length];
    model.traverse(node => {
      if (!node.isMesh) return;
      node.castShadow = true;
      node.frustumCulled = false;
      const material = node.material;
      if (material && !Array.isArray(material) && /accessory|ankle lining/i.test(material.name)) node.visible = false;
      if (!material || Array.isArray(material)
          || !/(hoodie|sweater|casual.?top|original top|full-length top|business fabric|shirt|outer)/i.test(material.name)) return;
      if (!swatches.has(material)) swatches.set(material, new Map());
      const available = swatches.get(material);
      if (!available.has(color)) {
        const copy = material.clone();
        copy.color.setHex(color);
        available.set(color, copy);
      }
      node.material = available.get(color);
    });
  }

  function faceForward(root, Vector) {
    const leftFoot = root.getObjectByName("foot_l");
    const rightFoot = root.getObjectByName("foot_r");
    const leftToe = root.getObjectByName("ball_l");
    const rightToe = root.getObjectByName("ball_r");
    if (!leftFoot || !rightFoot || !leftToe || !rightToe) return;
    root.updateMatrixWorld(true);
    const toes = leftToe.getWorldPosition(new Vector()).add(rightToe.getWorldPosition(new Vector()));
    const heels = leftFoot.getWorldPosition(new Vector()).add(rightFoot.getWorldPosition(new Vector()));
    toes.sub(heels);
    root.rotation.y -= Math.atan2(toes.x, toes.z);
  }

  function attach(actor, seed, options, tools) {
    if (actor.actorVisual || options.prop || options.army && actor.female) return actor;

    const cast = actor.female ? femaleStreet : maleStreet;
    let profile = cast[seed % cast.length];
    if (options.police) profile = "policial-uniforme";
    else if (options.army) profile = "soldado-uniforme";
    else if (options.old) profile = actor.female ? "moradora-ilha" : "dog-walker";
    else if (options.swim) profile = actor.female ? "praia-biquini" : "praia-ilha";
    else if (options.jog) profile = actor.female ? "corredora-ilha" : "sam";
    else if (actor.outfit === "dress") profile = "vestido-verao";
    const source = models.get(profile);
    if (!source) {
      if (extraProfiles.has(profile)) {
        if (actor.pendingMtaAppearance) return actor;
        const pending = actor.pendingMtaAppearance = { distance: Infinity, loading: false, failed: false };
        const originalDispose = actor.dispose;
        const originalPose = actor.pose;
        const activationDistance = () => window.__mtaDebug?.quality === "baixa" ? 28 : 48;
        const install = () => {
          if (actor.pendingMtaAppearance !== pending || pending.distance >= activationDistance()) return;
          actor.pendingMtaAppearance = null;
          actor.pose = originalPose;
          actor.dispose = originalDispose;
          attach(actor, seed, options, tools);
          actor.setVisualDistance?.(pending.distance);
        };
        actor.dispose = () => {
          actor.pendingMtaAppearance = null;
          originalDispose();
        };
        actor.setVisualDistance = distance => {
          pending.distance = distance;
          if (!runtime || distance >= activationDistance() || pending.loading || pending.failed ||
              actor.pendingMtaAppearance !== pending) return;
          if (models.has(profile)) {
            install();
            return;
          }
          pending.loading = true;
          demand(profile).then(model => {
            pending.loading = false;
            pending.failed = !model;
            if (model) install();
          }).catch(error => {
            pending.failed = true;
            runtime?.diagnostics.fail.push(profile + ": " + error.message);
          });
        };
        actor.pose = (...args) => {
          const player = window.__mtaDebug?.player;
          if (player && actor.root.parent) {
            const { x, z } = actor.root.position;
            actor.setVisualDistance(Math.hypot(x - player.pos.x, z - player.pos.z));
          }
          originalPose(...args);
        };
        return actor;
      }
      if (!regionalFinished && regionalProfiles.has(profile) && !awaitingRegion.has(actor)) {
        awaitingRegion.set(actor, { seed, options, tools });
        const dispose = actor.dispose;
        actor.dispose = () => {
          awaitingRegion.delete(actor);
          dispose();
        };
      }
      return actor;
    }
    const body = actor.parts.body;
    const root = tools.clone(source.scene);
    const { Quaternion, Vector } = tools;
    root.name = "pedestre-texturizado";
    root.userData.profile = profile;
    faceForward(root, Vector);
    actor.root.add(root);
    recolor(root, seed);
    const seat=options.seated ? window.MTAHeroes?.mapSeatedPose(actor,root,source.animations,tools):null;
    const uprightRotation=root.quaternion.clone(), uprightPosition=root.position.clone();
    const clips = bind(root, clipMap(source.animations));
    const rest = { clip: null, links: clips.walk.links };
    const tmpQ = new Quaternion();
    const tmpV = new Vector();
    let active = null;
    let blend = 0;
    let time = 0;
    let pending = 0;
    let detail = 0;
    let castShadow = true;
    const meshes = renderMeshes(root);
    const features = meshes.filter(mesh => /teeth|eyelash|eyebrow|scalp roots/i.test(mesh.name));
    const detailedGeometry = meshes.map(mesh => mesh.geometry);
    let geometry = detailedGeometry;
    actor.setVisualDistance = distance => {
      const shadow = distance < 30;
      if (shadow !== castShadow) {
        castShadow = shadow;
        for (const mesh of meshes) mesh.castShadow = shadow;
      }
      const nextGeometry = distance > 26 ? lowDetailGeometry.get(profile) ?? detailedGeometry : detailedGeometry;
      if (geometry !== nextGeometry) {
        geometry = nextGeometry;
        for (let i = 0; i < meshes.length; i++) meshes[i].geometry = geometry[i];
      }
      const next = distance > 44 ? 2 : distance > 18 ? 1 : 0;
      if (next === detail) return;
      detail = next;
      for (const feature of features) feature.visible = detail === 0;
    };
    const originalPose = actor.pose;
    const originalDispose = actor.dispose;

    actor.pose = (dt, input) => {
      const { mode = "idle", speed = 0, hold } = input;
      const seated=seat && (mode==="sit" || mode==="lace") && !hold;
      const show = (seated || renderedModes.has(mode)) && !hold;
      body.visible = !show;
      root.visible = show;
      if(seated){
        originalPose(dt,{...input,relaxedSeat:mode==="sit"});
        root.position.copy(body.position);
        root.position.y-=seat.offset;
        root.quaternion.copy(body.quaternion).multiply(uprightRotation);
        window.MTAHeroes.followBodyPose(seat.mapping);
        root.userData.clip=mode==="lace"?"renda-de-bilro":"sentado";
        active=null;
        return;
      }
      root.position.copy(uprightPosition);
      root.quaternion.copy(uprightRotation);
      if (!show) {
        active = null;
        originalPose(dt, input);
        return;
      }
      const selected = mode === "wave" || mode === "talk" || mode === "air" ? clips[mode]
        : speed >= 2.6 ? clips.run : speed > .22 ? clips.walk : clips.idle;
      const motion = selected.clip && selected.links.length ? selected : rest;
      const changed = motion !== active;
      if (changed) {
        active = motion;
        pending = 0;
        blend = 0;
        time = motion.clip ? motion.clip.duration * ((seed % 41) / 41) : 0;
        for (const link of motion.links) link.previous.copy(link.node[link.prop]);
      }
      const moving = motion === clips.run || motion === clips.walk;
      const nativeRun = motion === clips.run && motion.clip !== clips.walk.clip;
      const reference = nativeRun ? 2.8 : 1.35;
      const rate = moving ? Math.max(.50, Math.min(2.05, speed / reference)) : 1;
      time += dt * rate;
      blend = Math.min(1, blend + dt / .18);
      pending += dt;
      if (!changed && detail > 0 && pending < (detail === 2 ? .083 : .033)) return;
      pending = 0;
      const step = motion.clip ? time % motion.clip.duration : 0;
      for (const { node, prop, sample, previous, rest: neutral } of motion.links) {
        let target = neutral;
        if (motion.clip) {
          const data = sample.evaluate(step);
          target = (prop === "quaternion" ? tmpQ : tmpV).fromArray(data);
        }
        if (prop === "quaternion") node.quaternion.copy(previous).slerp(target, blend).normalize();
        else node[prop].copy(previous).lerp(target, blend);
      }
      root.userData.clip = motion.clip?.name || "pose-neutra";
    };
    actor.dispose = () => {
      actor.root.remove(root);
      const skeletons = new Set();
      root.traverse(node => { if (node.isSkinnedMesh) skeletons.add(node.skeleton); });
      for (const skeleton of skeletons) skeleton.dispose();
      originalDispose();
    };
    actor.actorVisual = root;
    actor.pose(0, { mode: "idle" });
    return actor;
  }

  return Object.freeze({ load, loadRegional, attach, animalVisual, model: name => models.get(name) });
})();
