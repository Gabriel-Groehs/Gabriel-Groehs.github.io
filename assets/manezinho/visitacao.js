/* Terminais visitáveis e Balada da Ilha. */
window.MTAVisitacao = (() => {
  "use strict";

  const services = {
    aeroporto: [
      { name: "Informações", note: "Check-in e despacho no térreo. Consulte o portão no cartão de embarque." },
      { name: "Check-in nacional", issue: "Cartão de embarque", routes: [["São Paulo", "Portão 03"], ["Rio de Janeiro", "Portão 05"], ["Curitiba", "Portão 07"]] },
      { name: "Check-in internacional", issue: "Cartão de embarque", routes: [["Buenos Aires", "Portão 09"], ["Santiago", "Portão 11"]] },
      { name: "Bagagens", note: "Despacho nos guichês de check-in. Consulte o balcão de atendimento para retirar uma bagagem." },
    ],
    rodoviaria: [
      { name: "Informações", note: "Bilheterias no saguão. As plataformas ficam na lateral da rodoviária." },
      { name: "Bilheteria · Litoral", issue: "Bilhete", routes: [["Itajaí", "Plataforma 02"], ["Balneário Camboriú", "Plataforma 03"], ["Laguna", "Plataforma 04"]] },
      { name: "Bilheteria · Serra", issue: "Bilhete", routes: [["Lages", "Plataforma 05"], ["São Joaquim", "Plataforma 06"]] },
      { name: "Plataformas", note: "Confira o número da plataforma no seu bilhete antes de seguir para a área dos ônibus." },
    ],
  };

  function mount(world, {title, placeBox, draw}) {
    const {scene, Group, Builder, Mesh, Material, box, rooms, colliders, surface, move,
      mapPoints, releaseControls, focusGame, ground, player, makePerson} = world;
    const interactions = [];
    const hallGlass = new Material({color:0x94bcca, transparent:true, opacity:.37, depthWrite:false, roughness:.52});
    const clubLights = [
      new Material({color:0x2f8fab, emissive:0x47c4eb, emissiveIntensity:.48, roughness:.5}),
      new Material({color:0xb74581, emissive:0xee639e, emissiveIntensity:.48, roughness:.5}),
    ];
    const menu = document.createElement("dialog");
    menu.id = "guiche-terminal";
    menu.setAttribute("aria-labelledby", "nome-guiche");
    menu.innerHTML = '<h2 id="nome-guiche"></h2><p class="guiche-detalhe"></p>' +
      '<div class="guiche-opcoes"></div><p class="guiche-bilhete" role="status"></p>' +
      '<form method="dialog"><button>Fechar</button></form>';
    menu.addEventListener("close", focusGame);
    menu.addEventListener("keydown",event=>{
      if(event.key==="Escape"){event.preventDefault();event.stopPropagation();menu.close();}
    });
    document.body.append(menu);
    const heading = menu.querySelector("h2");
    const detail = menu.querySelector(".guiche-detalhe");
    const routes = menu.querySelector(".guiche-opcoes");
    const receipt = menu.querySelector(".guiche-bilhete");
    const tickets = new Map();

    function openCounter(name, service) {
      heading.textContent = service.name;
      detail.textContent = service.note || name + " · Escolha um destino";
      routes.replaceChildren();
      receipt.textContent = tickets.get(name) || "";
      for (const [destination, boarding] of service.routes || []) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = destination + " · " + boarding;
        button.addEventListener("click", () => {
          const message = service.issue + " emitido no jogo · " + destination + " · " + boarding;
          tickets.set(name, message);
          receipt.textContent = message;
        });
        routes.append(button);
      }
      releaseControls();
      if (!menu.open) menu.showModal();
    }

    function hall(config, nightclub = false) {
      const {id, name, x, z, y, w, d, h, yaw} = config;
      const c = Math.cos(yaw), s = Math.sin(yaw), W = w / 2, D = d / 2;
      const door = nightclub ? 1.65 : 2.05;
      const frame = nightclub ? 0x393140 : 0x5f737b;
      const panel = nightclub ? 0x242430 : 0xd7dedd;
      const group = new Group(), builder = new Builder(), cameraBoxes = [];
      group.name = name;
      scene.add(group);

      function point(lx, lz, level = 0) {
        return {x:x + lx * c + lz * s, z:z - lx * s + lz * c, y:y + level};
      }

      function piece(lx, ly, lz, width, height, depth, color, solid = false, material = null) {
        const p = point(lx, lz, ly);
        if (material) {
          const mesh = new Mesh(box, material);
          mesh.position.set(p.x, p.y, p.z);
          mesh.rotation.y = yaw;
          mesh.scale.set(width, height, depth);
          group.add(mesh);
        } else {
          placeBox(builder, p.x, p.y, p.z, width, height, depth, color, yaw);
        }
        if (solid) {
          colliders.addBox(p.x, p.z, width / 2, depth / 2, -yaw, p.y-height/2, p.y+height/2, "bld");
          cameraBoxes.push([lx,ly,lz,width/2,height/2,depth/2]);
        }
      }

      function floor(lx, lz, width, depth, level, color, thickness = .16) {
        const p = point(lx, lz, level);
        if(thickness>0)piece(lx, level - thickness/2, lz, width, thickness, depth, color);
        surface({name, cx:p.x, cz:p.z, ang:-yaw, hl:width/2, hw:depth/2, h:()=>p.y, tol:1});
      }

      function label(text, lx, ly, lz, width, height, reverse = false) {
        const p = point(lx, lz, ly);
        return title(group, text, p.x, p.y, p.z, width, height, yaw + (reverse ? Math.PI : 0));
      }

      floor(0, 0, w, d, 0, 0x272a36, nightclub ? .16 : 0);
      piece(0, h+.10, 0, w+.36, .20, d+.36, frame);
      piece(0, h/2, -D+.12, w, h, .24, panel, true);
      const facade = W - door;
      for (const side of [-1,1]) {
        const wallX = side * (door + facade/2);
        piece(side*(W-.12),h/2,0,.24,h,d,panel,true);
        if (nightclub) {
          piece(wallX,h/2,D-.14,facade,h,.28,panel,true);
        } else {
          piece(wallX,.38,D-.13,facade,.76,.25,frame,true);
          piece(wallX,2.08,D-.13,facade,2.64,.19,frame,true,hallGlass);
          piece(wallX,(3.40+h)/2,D-.13,facade,h-3.40,.25,frame,true);
          for (let offset = 0; offset <= facade; offset += 3.7) {
            piece(side*(door+offset),2.03,D-.13,.13,3.9,.28,frame,true);
          }
        }
      }
      piece(0,(h+2.73)/2,D-.13,door*2,h-2.73,.29,frame,true);
      const signText = nightclub ? "BALADA DA ILHA · 24H" : "ENTRADA · " + name.toUpperCase();
      label(signText, 0, 3.32, D+.24, nightclub ? 8.2 : 10.4, .68);
      label("SAÍDA", 0, 3.12, D-.30, 2.25, .37, true);
      const inside = {...point(0,D-1.17), yaw:yaw+Math.PI};
      const outer = point(0,D+1.20);
      const outside = {...outer, y:ground(outer.x,outer.z,y+1), yaw:yaw};
      mapPoints.push({id:"entrada-"+id,label:name,icon:nightclub?"♪":id==="aeroporto"?"✈":"B",
        x:outside.x,z:outside.z,color:nightclub?"#f5a1d0":"#abdef0",size:5,edge:false,arrival:7});
      interactions.push(
        {...outside,range:2.1,rise:1.2,label:"Entrar · "+name,use:()=>move(inside)},
        {...inside,range:1.33,rise:1.05,label:"Sair · "+name,use:()=>move(outside)}
      );
      rooms.push({x,z,c,s:-s,hx:W,hz:D,y0:y-.14,y1:y+h,gf:y+h-.16,name,lightPower:nightclub?7:10,
        camera(position) {
          const floorY = Math.max(y,ground(position.x,position.z,position.y+.12));
          return {floor:floorY,ceiling:y+h-.16,trace(eye,forward,distance) {
            const dx=eye.x-x,dz=eye.z-z;
            return window.MTAArchitecture.traceCamera(cameraBoxes,
              {x:dx*c-dz*s,y:eye.y-y,z:dx*s+dz*c},
              {x:forward.x*c-forward.z*s,y:forward.y,z:forward.x*s+forward.z*c},distance);
          }};
        },
      });
      return {group,W,D,point,piece,floor,label,inside,outside,finish:()=>draw(builder,group,name+" · interior")};
    }

    const halls = (world.terminals || []).map(config => {
      const room = hall(config);
      const {W,D,point,piece,label,group} = room;
      const spacing = Math.min(11.2,W*.42), deskZ = -D*.48;
      const counters = services[config.id].map((service,i) => {
        const x=(i-1.5)*spacing;
        piece(x,.54,deskZ,3.90,1.08,1.03,0x344e59,true);
        piece(x,1.08,deskZ,4.10,.11,1.15,0xe2e9e8,true);
        piece(x,.86,deskZ+.53,3.7,.13,.022,0x65a9ad);
        piece(x-.77,1.31,deskZ-.14,.47,.32,.09,0x202e35);
        piece(x-.77,1.33,deskZ-.09,.37,.22,.018,0x74b4bf);
        label(service.name.toUpperCase(), x, 2.55, deskZ-.29, 4.05, .55);
        const attendant = makePerson(93033+i*17+(config.id==="aeroporto"?103:0),
          {female:i%2===0,shirt:0x375664,hat:null,prop:true});
        const station = point(x+.44,deskZ-.91);
        attendant.root.position.set(station.x,station.y,station.z);
        attendant.root.rotation.y=config.yaw;
        attendant.pose(.016,{mode:"idle",speed:0});
        group.add(attendant.root);
        const approach = {...point(x,deskZ+1.40), yaw:config.yaw+Math.PI};
        interactions.push({...approach,range:1.62,rise:.85,label:"Guichê · "+service.name,
          use:()=>openCounter(config.name,service)});
        return approach;
      });
      label(config.id==="aeroporto"?"EMBARQUES · CHECK-IN":"EMBARQUES · BILHETERIAS",0,3.50,deskZ-.05,9,.56);
      for (const side of [-1,1]) {
        for (const offset of [0, 5.2]) {
          const x=side*(W*.58+offset);
          piece(x,.29,D*.38,3.95,.54,.83,0x536b78,true);
          piece(x,.66,D*.38-.33,3.95,.58,.19,0x627e87,true);
          piece(x,.11,D*.38,3.5,.22,.51,0x485158);
        }
        piece(side*(W-3),.014,0,1.4,.027,D*1.74,0xa6afb1);
      }
      room.finish();
      return {...config,inside:room.inside,outside:room.outside,counters};
    });

    const clubX = -21.5, clubZ = 24.5;
    const clubY = world.cityGround(clubX,clubZ)+.30;
    const club = hall({id:"balada-da-ilha",name:"Balada da Ilha · 24h",x:clubX,z:clubZ,
      y:clubY,w:15.2,d:13.4,h:4.5,yaw:0},true);
    const {point,piece,floor,label,group} = club;
    floor(0,-4.18,10.3,3.16,.28,0x393748,.28);
    piece(0,.24,-2.59,10.26,.064,.053,0,false,clubLights[0]);
    piece(0,2.13,-5.99,11,3.6,.065,0x30253c);
    label("PALCO DA ILHA · SHOW ADULTO",0,3.63,-5.88,7.6,.55);
    piece(-3.34,3.45,club.D+.20,.052,.63,.06,0,false,clubLights[1]);
    piece(3.34,3.45,club.D+.20,.052,.63,.06,0,false,clubLights[0]);
    for (const side of [-1,1]) {
      piece(side*5.85,.95,-4.75,.71,1.9,.72,0x1a1e26,true);
      piece(side*5.85,1.44,-4.37,.44,.42,.025,0x37424d);
      piece(side*5.85,.80,-4.37,.47,.47,.025,0x37424d);
      piece(side*5.2,3.88,-4.4,.085,.085,3.20,0,false,clubLights[side===-1?0:1]);
      piece(side*6.94,2.12,1.05,.082,.082,7.5,0,false,clubLights[side===-1?1:0]);
      piece(side*6.21,.37,2.98,1.25,.67,3.0,0x583c5c,true);
      piece(side*6.7,.80,2.98,.26,1.07,3.06,0x654a68,true);
    }
    for (let i=0;i<5;i++) {
      piece((i-2)*1.46,.016,.75,1.42,.028,5.2,i%2?0x423147:0x323747);
    }
    piece(0,.90,-5.29,1.95,.97,.58,0x202631,true);
    piece(0,1.40,-5.29,1.99,.084,.62,0x6c6178);
    const dancers = Array.from({length:4},(_,i) => {
      const dancer=makePerson(94021+i*31,{female:true,nude:true,hat:null,prop:true});
      dancer.root.name="Dançarina adulta · Balada da Ilha";
      const x=(i-1.5)*1.83, z=-3.61+(i%2)*.12;
      dancer.root.position.set(x+clubX,clubY+.28,z+clubZ);
      group.add(dancer.root);
      return {dancer,x,z};
    });
    const dj=makePerson(94211,{female:false,shirt:0x836cc4,hat:null,prop:true});
    const booth=point(0,-5.83,.28);
    dj.root.position.set(booth.x,booth.y,booth.z);
    dj.pose(.016,{mode:"idle",speed:0});
    group.add(dj.root);
    club.finish();

    let time=0, lastStep=-1;
    const danceFrequency=4.4;
    const bassline=[55,55,65.41,73.42,55,82.41,65.41,49];
    function clubMusic() {
      const step=Math.floor(time/.275);
      if (step===lastStep) return;
      lastStep=step;
      const {x,y,z}=player.pos;
      if (Math.abs(x-clubX)>=club.W || Math.abs(z-clubZ)>=club.D || y<clubY-.14 || y>clubY+2.6) return;
      const audio=world.audio();
      if (audio?.ctx?.state!=="running" || audio.muted) return;
      if (step%2===0) {
        audio.tone(bassline[(step/2)%bassline.length],.18,"sine",.088);
        audio.tone(39,.078,"triangle",.065);
      } else {
        audio.tone(330,.035,"triangle",.031);
      }
      if (step%4===3) audio.tone(196,.11,"sine",.042);
    }

    function update(dt) {
      const close=Math.hypot(player.pos.x-clubX,player.pos.z-clubZ)<42;
      if (!close) return;
      time+=dt;
      clubMusic();
      for (const [i,material] of clubLights.entries()) {
        material.emissiveIntensity=.43+.15*Math.sin(time*2.2+i*1.8);
      }
      for (const [i,{dancer,x,z}] of dancers.entries()) {
        const beat=time*danceFrequency+i*1.41;
        const sway=Math.sin(beat), step=Math.sin(beat*.5);
        const {root,parts}=dancer;
        dancer.pose(dt,{mode:"idle",speed:0});
        root.position.set(clubX+x+step*.20,clubY+.28+(.5+.5*Math.cos(beat*2))*.038,clubZ+z+sway*.14);
        root.rotation.y=step*.24;
        parts.body.rotation.z=step*.089;
        parts.shL.rotation.x=-.46+sway*.36;
        parts.shR.rotation.x=-.47-sway*.38;
        parts.shL.rotation.z=.27+Math.cos(beat)*.28;
        parts.shR.rotation.z=-.27+Math.cos(beat)*.28;
        parts.elL.rotation.x=-.78+step*.30;
        parts.elR.rotation.x=-.78-step*.30;
        parts.hipL.rotation.x=step*.24;
        parts.hipR.rotation.x=-step*.24;
        parts.kneeL.rotation.x=Math.max(0,sway*.27);
        parts.kneeR.rotation.x=Math.max(0,-sway*.27);
      }
    }
    return {interactions,halls,club:{inside:club.inside,outside:club.outside,dancers:dancers.map(({dancer})=>dancer)},update};
  }

  return Object.freeze({mount});
})();
