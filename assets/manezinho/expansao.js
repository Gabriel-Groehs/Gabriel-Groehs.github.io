/* Modelos selecionados para a frota, moradores e pontos da Ilha. */
window.MTAExpansion = (() => {
  "use strict";

  const road = [
    ["japanese-style-police-car","Viatura japonesa da Ilha","viatura",4.8,1.84,1.53],
    ["aerial-ladder-fire-truck","Bombeiros · caminhão com escada","caminhao",9.2,2.52,3.55],
    ["fire-chief-suv","SUV de comando dos bombeiros","marlim",5.2,2.05,2.01],
    ["armored-security-van","Van de segurança blindada","marlim",5.95,2.22,2.65],
    ["armored-black-suv","SUV preto blindado","marlim",5.25,2.08,1.94],
    ["armored-personnel-carrier","Blindado sobre rodas","jipe",6.1,2.64,2.65],
    ["army-cargo-truck","Caminhão de carga militar","jipe",7.7,2.48,3.4],
    ["military-utility-truck","Utilitário militar","jipe",5.25,2.12,2.12],
    ["1970s-two-door-suv","SUV clássico de duas portas","marlim",4.55,1.85,1.94],
    ["1990s-luxury-sedan","Sedã de luxo dos anos 90","cruze",5,1.85,1.47],
    ["1990s-pop-up-headlight-car","Cupê com faróis escamoteáveis","cruze",4.32,1.78,1.23],
    ["all-terrain-station-wagon","Perua alta para trilha","marlim",4.71,1.88,1.79],
    ["blue-sedan-car","Sedã azul","cruze",4.6,1.79,1.46],
    ["brown-sedan-car","Sedã marrom","cruze",4.57,1.79,1.46],
    ["cafe-racer-motorcycle","Moto Café Racer","bigua",2.12,.75,1.15],
    ["four-door-soft-top-4x4","Jipe 4×4 com capota de lona","jipe",4.78,1.91,1.89],
    ["green-utility-atv","Quadriciclo utilitário verde","jipe",2.04,1.12,1.09],
    ["electric-pickup-truck","Picape elétrica","marlim",5.72,2.06,1.94],
    ["electric-convertible","Conversível elétrico","vinish_supercar",4.46,1.91,1.25],
    ["cyberpunk-sports-car","Esportivo cyberpunk","vinish_supercar",4.43,1.96,1.19],
    ["futuristic-electric-pickup","Picape elétrica futurista","marlim",5.68,2.12,1.93],
    ["gt-race-car","GT de competição","vinish_supercar",4.71,2.02,1.31],
  ];
  const added = [
    ["jdm-tuner-sports-car","Cupê JDM preparado","cruze",4.46,1.84,1.33],
    ["sport-motorcycle","Moto esportiva Vinish","gaivota",2.12,.78,1.18],
    ["street-motorcycle","Moto de rua Vinish","bigua",2.12,.79,1.19],
    ["chopper-motorcycle","Chopper custom","harley",2.56,.89,1.4],
    ["red-speedboat","Lancha vermelha","lancha",5.3,1.82,1.65],
    ["fishing-trawler","Barco pesqueiro","traineira",9.7,3.35,4.75],
    ["luxury-motor-yacht","Iate a motor","iate",12.8,4.05,5.35],
    ["wooden-rowboat","Canoa de madeira","baleeira",4.65,1.6,1.19],
    ["white-sailboat","Veleiro branco","veleiro",8.7,2.78,10.5],
    ["light-plane","Monomotor Vinish","tecoteco",8.3,2.6,2.92],
    ["airliner","Jato comercial Vinish","boeing_737",38,3.9,11.23],
  ];
  const featured = road.slice(17).map(([key])=>key);
  // A viatura japonesa e o SUV blindado saíram da fila parada do Centro e passaram a circular.
  const publicRoad = [...road.slice(8,17).map(([key])=>key),"jdm-tuner-sports-car",
    "japanese-style-police-car","armored-black-suv"];
  const bikes = ["cafe-racer-motorcycle","sport-motorcycle","street-motorcycle","chopper-motorcycle"];

  function register(catalog) {
    for(const [id,name,key,L,Wd,H] of [...road,...added]){
      const base=catalog[key]||catalog[["red-speedboat","fishing-trawler","luxury-motor-yacht","wooden-rowboat","white-sailboat"].includes(id)?"lancha":"marlim"];
      const scaling=L/base.L;
      const seat={...base.seat,x:base.seat.x*Wd/base.Wd,y:base.seat.y*H/base.H,z:base.seat.z*scaling};
      catalog[id]={...base,name,L,Wd,H,seat,wb:base.wb*scaling,yb:base.yb*H/base.H,
        model:undefined,customBody:undefined,mintAsset:id};
    }
    Object.assign(catalog["green-utility-atv"],{top:23,accel:12,steer:.58,seat:{x:0,y:.78,z:-.03,s:.72}});
    Object.assign(catalog["armored-personnel-carrier"],{top:21,mass:9400,tough:3,accel:8});
    Object.assign(catalog["aerial-ladder-fire-truck"],{top:27,mass:12200,tough:2,accel:8});
    Object.assign(catalog["wooden-rowboat"],{row:true,speed:false,top:4.3,seat:{x:0,y:.64,z:-.54,s:.68}});
    Object.assign(catalog["white-sailboat"],{sail:true,speed:false});
    const colors={
      "cyberpunk-sports-car":[0xa550de,0x0ca6a7,0x2179d6,0xcb3e65,0xd78b25],
      "armored-black-suv":[0x4b6786,0x555c65,0x697d4d,0x715b59],
      "armored-security-van":[0x6f828b,0x5c6994,0x635d69],
      "electric-convertible":[0xc43f3d,0x1d8aaf,0xea9e35,0x3ca194,0x8c68bd],
      "electric-pickup-truck":[0x45899d,0xbd5138,0x7c9060,0xd3b08b],
      "futuristic-electric-pickup":[0x226a95,0x9b6ab8,0xa86847,0x60a98f],
      "gt-race-car":[0xd8433d,0xf0ac36,0x306db1,0x38a191,0xad7bd4],
    };
    for(const [id,palette] of Object.entries(colors))catalog[id].colors=palette;
  }

  const parked = [
    ["aerial-ladder-fire-truck",-563,695,0],
    ["fire-chief-suv",-563,685,0],["armored-security-van",-532,85,0],
    ["armored-personnel-carrier",-570,718,0],
    ["army-cargo-truck",-573,680,0],["military-utility-truck",-573,690,0],
    ["tecoteco",153,582,-Math.PI/2],["light-plane",157,624,-Math.PI/2],
    ["tecoteco",157,674,-Math.PI/2],["light-plane",155,715,-Math.PI/2],
    ["airliner",195,545,Math.PI/2],["airliner",219,610,Math.PI/2],
    ["airliner",219,668,Math.PI/2],["airliner",194,759,Math.PI/2],
    ["red-speedboat",-116,70,-Math.PI/2],["fishing-trawler",-123,92,-Math.PI/2],
    ["luxury-motor-yacht",-129,110,-Math.PI/2],["wooden-rowboat",-109,80,-Math.PI/2],
    ["white-sailboat",-130,132,-Math.PI/2],
  ];
  const actors = [
    ["carpenter-character","Carpinteiro"],["cowboy-character","Cowboy"],
    ["delivery-driver-character","Entregador"],["lumberjack","Lenhador"],
    ["man-in-business-suit","Homem de terno"],["martial-arts-monk-character","Monge"],
    ["office-worker-character","Trabalhador de escritório"],["realistic-young-man","Jovem adulto"],
    ["samurai-warrior-character","Samurai"],["ship-captain-character","Capitão de navio"],
    ["soldier-in-camouflage-uniform","Soldado camuflado"],["surfer","Surfista da praia"],
  ];
  const residents = [
    ["airline-pilot-character",177,702,0],["auto-mechanic-character",367,728,1.35],
    ["bus-driver-character",-29,116,0],["electrician-character",24,154,0],
    ["factory-worker-character",-550,150,0],["farmer-in-overalls",357,1078,0],
    ["police-officer-character",22,151,0],["traffic-police-officer",22,146,0],
    ["train-conductor-character",-32,117,0],["elderly-woman-character",337,-1369,0],
    ["elderly-man-character",341,-1370,0],["middle-aged-man",29,159,0],
    ["woman-with-shopping-bags",31,158,0],["teenage-girl-character",912,734,0],
    ["armored-fantasy-knight",121,55,0,"medieval-longsword"],
    ["samurai-warrior-character",127,55,0,"pirate-cutlass-sword"],
    // Elenco extra: não jogáveis, vivem na ilha (só carregam perto do jogador).
    ["carpenter-character",-541,158,.4],
    ["cowboy-character",362,1084,-.6],
    ["delivery-driver-character",-22,62,0],
    ["lumberjack",158,146,.8],
    ["martial-arts-monk-character",134,149,Math.PI],
    ["office-worker-character",36,165,0],
    ["realistic-young-man",-33,33,1.2],
    ["ship-captain-character",-101,66,-Math.PI/2],
    ["soldier-in-camouflage-uniform",-566,702,0],
    ["surfer",907,741,2.4],
  ];
  const nature = [
    ["mangrove-tree",-119,-251,0,5.1],["mangrove-tree",-124,-259,1,5.6],
    ["banyan-tree",155,151,.8,7],["banyan-tree",336,-1385,2,7.8],
    ["coati",342,-1386,1.1,.46],["capuchin-monkey",346,-1389,.6,.49],
    ["sitting-capybara",-93,71,-1,.65],["sitting-capybara",-97,74,.5,.65],
  ];
  const streets = [
    ["red-fire-hydrant",23,153,0,.65],["red-fire-hydrant",-534,87,0,.65],
    ["park-bench",129,155,Math.PI,.94],["park-bench",138,153,Math.PI,.94],
    ["bus-stop-shelter",27,171,Math.PI,2.8],["bus-stop-shelter",-26,117,0,2.8],
  ];

  function load(id) {
    return window.MTALocalModels?.load("exp-"+id);
  }

  function fit(source, {Group,Box,Vector}, height, length=null, width=null) {
    const root=new Group();
    const visual=source.clone(true);
    root.name="modelo:"+source.name;
    root.add(visual);
    const bounds=new Box().setFromObject(root);
    const size=bounds.getSize(new Vector()), center=bounds.getCenter(new Vector());
    if(Math.min(size.x,size.y,size.z)<.0001)return null;
    visual.position.sub(new Vector(center.x,bounds.min.y,center.z));
    const y=height/size.y, z=length?length/size.z:y;
    root.scale.set(width?width/size.x:z,y,z);
    visual.traverse(node=>{
      if(node.isMesh){node.castShadow=true;node.receiveShadow=true;}
    });
    return {root,visual,bounds,size,center};
  }

  function pivot(part,parent,tools,center=null) {
    const group=new tools.Group();
    parent.add(group);
    group.position.copy(parent.worldToLocal(center??part.getWorldPosition(new tools.Vector())));
    group.attach(part);
    return group;
  }

  const metallic = ["cyberpunk-sports-car","armored-black-suv","armored-security-van","electric-convertible","electric-pickup-truck","futuristic-electric-pickup","gt-race-car"];
  const vehicleReflectors=new Set();
  let vehicleEnvironment=null;

  function setEnvironment(texture){
    const changed=Boolean(vehicleEnvironment)!==Boolean(texture);
    vehicleEnvironment=texture;
    for(const material of vehicleReflectors){
      material.envMap=texture;
      if(changed)material.needsUpdate=true;
    }
  }

  function roadFinish(fitted,vehicle,tools) {
    const {visual,bounds,size,center}=fitted;
    const snapshot=[];
    const paint=metallic.includes(vehicle.t.mintAsset);
    const tint=new tools.Color(vehicle.color);
    const centerFloor=new tools.Vector(center.x,bounds.min.y,center.z);
    const lamps={value:[0,0]};
    visual.traverse(node=>{
      if(!node.isMesh)return;
      const original=node.material;
      const surface=new tools.Physical({color:original.color,map:original.map,
        normalMap:original.normalMap,normalScale:original.normalScale,metalnessMap:original.metalnessMap,
        roughnessMap:original.roughnessMap,aoMap:original.aoMap,emissive:original.emissive,
        emissiveMap:original.emissiveMap,emissiveIntensity:original.emissiveIntensity,
        alphaMap:original.alphaMap,alphaTest:original.alphaTest,transparent:original.transparent,
        opacity:original.opacity,side:original.side,vertexColors:original.vertexColors,
        metalness:original.metalness,roughness:original.roughness,clearcoat:.53,clearcoatRoughness:.205});
      surface.metalness=Math.min(surface.metalness,.44);
      surface.roughness=Math.max(surface.roughness,.30);
      surface.envMap=vehicleEnvironment;
      surface.envMapIntensity=1.20;
      vehicleReflectors.add(surface);snapshot.push(surface);
      surface.customProgramCacheKey=()=>"mta-imported-car-"+Number(paint);
      surface.onBeforeCompile=shader=>{
        Object.assign(shader.uniforms,{mtaOrigin:{value:centerFloor},mtaSpan:{value:size},
          mtaCoat:{value:tint},mtaEmit:lamps});
        shader.vertexShader="uniform vec3 mtaOrigin,mtaSpan;\nvarying vec3 vMtaPanel;\n"+shader.vertexShader
          .replace("#include <begin_vertex>","#include <begin_vertex>\nvMtaPanel=(position-mtaOrigin)/mtaSpan;");
        let finish="";
        if(paint)finish=[
          "float edge=smoothstep(.19,.43,abs(vMtaPanel.x));",
          "float section=smoothstep(.16,.31,vMtaPanel.y)*(1.-smoothstep(.55,.76,vMtaPanel.y));",
          "float hood=smoothstep(.22,.39,abs(vMtaPanel.z))*(1.-smoothstep(.50,.64,vMtaPanel.y));",
          "float luminance=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));",
          "float mask=section*max(edge,hood*.9)*(1.-smoothstep(.42,.81,luminance));",
          "diffuseColor.rgb=mix(diffuseColor.rgb,max(diffuseColor.rgb,mtaCoat*(.24+luminance*.64)),mask*.90);",
        ].join("\n");
        shader.fragmentShader="uniform vec3 mtaCoat;\nuniform vec2 mtaEmit;\nvarying vec3 vMtaPanel;\n"+shader.fragmentShader
          .replace("#include <color_fragment>","#include <color_fragment>\n"+finish)
          .replace("#include <lights_physical_fragment>","#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=smoothstep(.27,.47,vMtaPanel.y);\n#endif")
          .replace("#include <emissivemap_fragment>",[
            "#include <emissivemap_fragment>",
            "float level=smoothstep(.20,.36,vMtaPanel.y)*(1.-smoothstep(.64,.77,vMtaPanel.y));",
            "float side=smoothstep(.22,.39,abs(vMtaPanel.x));",
            "float lightColor=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));",
            "float whiteLens=smoothstep(.34,.66,lightColor);",
            "float redLens=smoothstep(.24,.54,diffuseColor.r-max(diffuseColor.g,diffuseColor.b));",
            "float front=smoothstep(.31,.49,vMtaPanel.z)*mtaEmit.x*whiteLens;",
            "float rear=smoothstep(.31,.49,-vMtaPanel.z)*mtaEmit.y*redLens;",
            "totalEmissiveRadiance+=level*side*(front*vec3(1.0,.88,.72)+rear*vec3(.86,.036,.018));",
          ].join("\n"));
      };
      node.material=surface;
    });
    return {lamps,dispose(){
      for(const material of snapshot){vehicleReflectors.delete(material);material.dispose();}
    }};
  }

  const doorProfiles={
    "cyberpunk-sports-car":[-.214,.208,.283,.818,.28],
    "electric-pickup-truck":[-.132,.227,.335,.913,.28],
    "futuristic-electric-pickup":[-.158,.249,.348,.937,.27],
    "electric-convertible":[-.209,.222,.30,.787,.27],
    "armored-black-suv":[-.119,.236,.348,.920,.28],
    "gt-race-car":[-.195,.176,.287,.818,.28],
  };
  const doorGeometry=new WeakMap();
  let cabinBox=null,cabinTrim=null;

  function skinDoor(fitted,vehicle,tools){
    const profile=doorProfiles[vehicle.t.mintAsset];
    if(!profile)return null;
    const {visual,center,bounds,size}=fitted;
    let panelSource;
    visual.traverse(node=>{
      if(node.isMesh&&node.geometry.index&&(!panelSource||node.geometry.index.count>panelSource.geometry.index.count))panelSource=node;
    });
    if(!panelSource)return null;
    const source=panelSource.geometry;
    const side=Math.sign(vehicle.t.seat.x)||1;
    let variants=doorGeometry.get(source);
    if(!variants)doorGeometry.set(source,variants=new Map());
    const cacheKey=vehicle.t.mintAsset+":"+side;
    if(!variants.has(cacheKey)){
      const [rear,front,bottom,top,inset]=profile;
      const indices=source.index.array,points=source.attributes.position;
      const exterior=[],panel=[];
      for(let j=0;j<indices.length;j+=3){
        const a=indices[j],b=indices[j+1],c=indices[j+2];
        const x=(points.getX(a)+points.getX(b)+points.getX(c))/3;
        const y=(points.getY(a)+points.getY(b)+points.getY(c))/3;
        const z=(points.getZ(a)+points.getZ(b)+points.getZ(c))/3;
        const across=(x-center.x)*side/size.x;
        const along=(z-center.z)/size.z;
        const height=(y-bounds.min.y)/size.y;
        const rakedFront=front-Math.max(0,height-.58)*.13;
        const isDoor=across>inset&&along>rear&&along<rakedFront&&height>bottom&&height<top;
        (isDoor?panel:exterior).push(a,b,c);
      }
      const subset=index=>{
        const g=new tools.Geometry();
        for(const [key,value] of Object.entries(source.attributes))g.setAttribute(key,value);
        g.setIndex(index);
        g.computeBoundingBox();g.computeBoundingSphere();
        return g;
      };
      variants.set(cacheKey,panel.length>90?{exterior:subset(exterior),panel:subset(panel)}:null);
    }
    const geometry=variants.get(cacheKey);
    if(!geometry)return null;
    panelSource.geometry=geometry.exterior;
    const face=new tools.Mesh(geometry.panel,panelSource.material);
    face.castShadow=true;face.receiveShadow=true;panelSource.add(face);
    const hinge=panelSource.localToWorld(new tools.Vector(
      center.x+size.x*side*.37,bounds.min.y+size.y*.40,center.z+profile[1]*size.z));
    const door=pivot(face,panelSource,tools,hinge);
    door.name=side>0?"door_L":"door_R";
    cabinBox??=new tools.CabinBox(1,1,1);
    cabinTrim??=new tools.CabinMaterial({color:0x232830,roughness:.83});
    function insert(x,y,z,w,h,d){
      const piece=new tools.Mesh(cabinBox,cabinTrim);
      piece.position.set(center.x+x*size.x,bounds.min.y+y*size.y,center.z+z*size.z);
      piece.scale.set(w*size.x,h*size.y,d*size.z);visual.add(piece);
    }
    insert(0,.32,-.035,.60,.055,.42);
    insert(0,.54,.183,.61,.115,.076);
    for(const x of [-.16,.16]){
      insert(x,.38,-.025,.18,.09,.139);
      insert(x,.55,-.100,.17,.32,.071);
    }
    return window.MTAFleet?.cabinControls(visual,{...tools,simulatedDoor:true});
  }

  function equipVehicle(vehicle, camera, tools) {
    const id=vehicle.t.mintAsset;
    if(!id)return;
    const special=vehicle.special;
    const distance=Math.hypot(vehicle.pos.x-camera.position.x,vehicle.pos.z-camera.position.z);
    const civilAircraft=id==="airliner"||id==="light-plane";
    const near=civilAircraft||vehicle.driver==="player"||distance<(vehicle.isJet||vehicle.isHeli?155:70);
    if(!special.approvedRequest&&(civilAircraft||distance<(vehicle.isJet||vehicle.isHeli?200:92))){
      special.approvedRequest=true;
      load(id)?.then(source=>{
        if(!source||!vehicle.group.parent)return;
        const useWidth=!vehicle.isHeli&&!vehicle.isJet&&!vehicle.isBoat;
        const fitData=fit(source,tools,vehicle.t.H,vehicle.t.L,useWidth?vehicle.t.Wd:null);
        if(!fitData)return;
        const {root,visual}=fitData;
        root.name="frota:"+id;
        root.visible=false;
        const keep=new Set([special.disc,special.flame,special.pool,special.boom]);
        const roadModel=!vehicle.isMoto&&!vehicle.isBoat&&!vehicle.isHeli&&!vehicle.isJet;
        const fallback=[];
        const replacement=[];
        if(roadModel){
          const chassisFallback=new tools.Group(),wheelFallback=new tools.Group();
          chassisFallback.name="carroceria provisória";
          wheelFallback.name="rodas provisórias";
          for(const part of [...special.chassis.children]){
            if(part!==vehicle.rider?.root)chassisFallback.add(part);
          }
          for(const wheel of vehicle.wheels)wheelFallback.add(wheel);
          special.chassis.add(chassisFallback);vehicle.group.add(wheelFallback);
          special.approvedFallback=chassisFallback;
          replacement.push(chassisFallback,wheelFallback);
        }
        if(!roadModel)special.chassis.traverse(node=>{
          let part=node;
          while(part&&part!==special.chassis&&part!==vehicle.rider?.root)part=part.parent;
          if((node.isMesh||node.isSprite)&&node.visible&&!keep.has(node)&&!node.userData.keep&&part!==vehicle.rider?.root){
            fallback.push(node);
          }
        });
        special.chassis.add(root);
        const drivers={root,fallback:[...fallback,...replacement],front:null,moving:[],on:false};
        if(roadModel){
          drivers.finish=roadFinish(fitData,vehicle,tools);
          drivers.control=skinDoor(fitData,vehicle,tools);
        }
        if(vehicle.isMoto){
          const fork=visual.getObjectByName("Fork"),front=visual.getObjectByName("Wheel_Front"),rear=visual.getObjectByName("Wheel_Rear");
          if(fork&&front&&rear){
            drivers.front=pivot(fork,special.chassis,tools);
            drivers.moving=[pivot(front,drivers.front,tools),pivot(rear,special.chassis,tools)];
            drivers.kickstand=visual.getObjectByName("Side_Stand");
          }
        }else if(id==="jdm-tuner-sports-car"){
          drivers.roadWheels=["RL","RR","FL","FR"].map((corner,index)=>{
            const wheel=visual.getObjectByName("Wheel_"+corner);
            if(!wheel)return null;
            const p=new tools.Vector(index%2?.36:-.36,index<2?-.155:-.156,index<2?-.55:.531);
            const outer=pivot(wheel,special.chassis,tools,visual.localToWorld(p));
            const spin=pivot(wheel,outer,tools,outer.getWorldPosition(new tools.Vector()));
            return {outer,spin,front:index>=2};
          }).filter(Boolean);
        }else if(vehicle.isJet){
          drivers.engine=["Propeller","Fan_L","Fan_R"].map(name=>visual.getObjectByName(name)).filter(Boolean);
          drivers.wheels=["Wheel_Nose","Wheel_L","Wheel_R"].map(name=>visual.getObjectByName(name)).filter(Boolean);
          drivers.gear=["Nose_Gear","Gear_Nose","Gear_L","Gear_R"].map(name=>visual.getObjectByName(name)).filter(Boolean);
          drivers.rudder=visual.getObjectByName("Rudder");
          drivers.elevator=visual.getObjectByName("Elevator");
          drivers.ailerons=["Aileron_L","Aileron_R"].map(name=>visual.getObjectByName(name)).filter(Boolean);
        }else if(vehicle.isHeli){
          visual.traverse(node=>{
            if(!node.isMesh||vehicleReflectors.has(node.material))return;
            node.material.envMap=vehicleEnvironment;
            node.material.envMapIntensity=1.05;
            vehicleReflectors.add(node.material);
          });
          const rotor=visual.getObjectByName("Rotor");
          if(rotor){
            const hub=visual.localToWorld(new tools.Vector(0,.396,.290));
            drivers.rotor=pivot(rotor,special.chassis,tools,hub);
          }
        }
        drivers.articulated=drivers.moving.length>0;
        drivers.parts=[root,drivers.front,...drivers.moving.filter(wheel=>wheel.parent===special.chassis),drivers.rotor,...(drivers.roadWheels??[]).map(wheel=>wheel.outer)].filter(Boolean);
        for(const part of drivers.parts)part.visible=false;
        special.approved=drivers;
      });
    }
    const model=special.approved;
    if(!model)return;
    if(model.on!==near){
      model.on=near;
      for(const part of model.parts)part.visible=near;
      for(const part of model.fallback)part.visible=!near;
      if(special.disc&&(vehicle.isHeli||vehicle.isJet))special.disc.visible=!near;
    }
    if(!near)return;
    if(model.finish){
      model.finish.lamps.value[0]=vehicle.lightsOn?.62:0;
      model.finish.lamps.value[1]=vehicle.braking?1.18:vehicle.lightsOn?.34:0;
    }
    if(vehicle.isJet&&special.gear)special.gear.visible=false;
    if(model.rotor)model.rotor.rotation.y=vehicle.rotorAng||0;
    if(model.articulated){
      model.front.rotation.y=-vehicle.steer*.8;
      for(const wheel of model.moving)wheel.rotation.x=vehicle.spin;
      if(model.kickstand)model.kickstand.visible=!vehicle.driver&&vehicle.speed<.35;
    }
    if(model.roadWheels)for(const {outer,spin,front} of model.roadWheels){
      outer.rotation.y=front?Math.max(-.30,Math.min(.30,-vehicle.steer)):0;
      spin.rotation.x=vehicle.spin;
    }
    if(model.engine){
      for(const part of model.engine)part.rotation.z+=(.08+(vehicle.thr||0)*.43)*(vehicle.driver==="player"?1:0);
      for(const wheel of model.wheels){wheel.rotation.x=vehicle.spin;if(!vehicle.t.airliner)wheel.visible=vehicle.agl<25;}
      for(const gear of model.gear)gear.visible=vehicle.agl<25;
      if(model.rudder)model.rudder.rotation.y=-vehicle.steer*.3;
      if(model.elevator)model.elevator.rotation.x=vehicle.pitch*.65;
      for(const [i,part] of model.ailerons.entries())part.rotation.z=(i?1:-1)*vehicle.roll*.5;
    }
  }

  function attachSword(holder,id,length,tools,ownsGeometry=false) {
    return load(id)?.then(source=>{
      if(!source)return null;
      const isCutlass=id==="pirate-cutlass-sword";
      const axis=new tools.Vector(0,isCutlass?.506:1,isCutlass?.863:0).normalize();
      const anchor=new tools.Vector(0,isCutlass?-.47:-.69,isCutlass?-.82:0);
      const scale=length/(isCutlass?2.26:1.91);
      const model=new tools.Group(),blade=source.clone(true);
      model.name=id;
      model.quaternion.setFromUnitVectors(axis,new tools.Vector(0,-1,0));
      model.scale.setScalar(scale);
      blade.position.sub(anchor);
      if(ownsGeometry)blade.traverse(node=>{if(node.isMesh)node.geometry=node.geometry.clone();});
      model.add(blade);holder.add(model);
      return model;
    });
  }

  // Os modelos da Mint são estáticos. As juntas são ajustadas em coordenadas do modelo.
  const bodyVertex = [
    "uniform vec4 mtaArms,mtaLegs;",
    "uniform vec3 mtaBodyOrigin;",
    "uniform float mtaBodyHeight;",
    "vec3 mtaPitch(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);}",
    "vec3 mtaLimb(vec3 p, bool normal){",
    "  vec3 q=(position-mtaBodyOrigin)/mtaBodyHeight;",
    "  float side=q.x<0.0?-1.0:1.0;",
    "  vec2 arm=side>0.0?mtaArms.xy:mtaArms.zw;",
    "  vec2 leg=side>0.0?mtaLegs.xy:mtaLegs.zw;",
    "  vec3 shoulder=vec3(side*.127,.785,.012),elbow=vec3(side*.153,.620,.024);",
    "  vec3 hip=vec3(side*.088,.473,.0),knee=vec3(side*.090,.259,.0);",
    "  float aw=smoothstep(.111,.164,abs(q.x))*smoothstep(.35,.48,q.y)*(1.0-smoothstep(.78,.88,q.y));",
    "  float lw=(1.0-smoothstep(.423,.507,q.y))*smoothstep(.012,.036,abs(q.x));",
    "  float moreArm=1.0-smoothstep(.55,.67,q.y),moreLeg=1.0-smoothstep(.21,.31,q.y);",
    "  if(normal){",
    "    return mix(mix(p,mtaPitch(p,arm.x+arm.y*moreArm),aw),mtaPitch(p,leg.x+leg.y*moreLeg),lw);",
    "  }",
    "  vec3 first=elbow+mtaPitch(q-elbow,arm.y*moreArm);",
    "  first=shoulder+mtaPitch(first-shoulder,arm.x);",
    "  vec3 second=knee+mtaPitch(q-knee,leg.y*moreLeg);",
    "  second=hip+mtaPitch(second-hip,leg.x);",
    "  return p+(aw*(first-q)+lw*(second-q))*mtaBodyHeight;",
    "}",
  ].join("\n");

  function bodyPose(fitted,tools){
    const arms={value:[0,0,0,0]},legs={value:[0,0,0,0]};
    const materials=[];
    const {root,center,bounds,size}=fitted;
    const bodyOrigin={value:new tools.Vector(center.x,bounds.min.y,center.z)};
    const bodyHeight={value:size.y};
    const bind=material=>{
      const original=material.onBeforeCompile;
      material.customProgramCacheKey=()=>"mta-mint-motion-v2";
      material.onBeforeCompile=function(shader,renderer){
        original.call(this,shader,renderer);
        Object.assign(shader.uniforms,{mtaArms:arms,mtaLegs:legs,mtaBodyOrigin:bodyOrigin,mtaBodyHeight:bodyHeight});
        shader.vertexShader=bodyVertex+"\n"+shader.vertexShader
          .replace("#include <beginnormal_vertex>","#include <beginnormal_vertex>\nobjectNormal=mtaLimb(objectNormal,true);")
          .replace("#include <begin_vertex>","#include <begin_vertex>\ntransformed=mtaLimb(transformed,false);");
      };
      materials.push(material);
      return material;
    };
    root.traverse(node=>{
      if(!node.isMesh)return;
      node.material=bind(node.material.clone());
      if(tools.Depth)node.customDepthMaterial=bind(new tools.Depth({depthPacking:tools.depthPacking,
        map:node.material.map,alphaTest:node.material.alphaTest}));
    });
    return {arms,legs,dispose(){for(const material of materials)material.dispose();}};
  }

  function avatar(actor,id,tools) {
    if(!actors.some(([key])=>key===id))return;
    let disposed=false, model=null, motion=null;
    const dispose=actor.releaseHeroVisual;
    actor.releaseHeroVisual=()=>{
      disposed=true;
      model?.removeFromParent();
      motion?.dispose();
      dispose?.();
    };
    load(id)?.then(source=>{
      if(disposed||!source)return;
      const fitted=fit(source,tools,1.79);
      if(!fitted)return;
      const {root}=fitted;
      const hand=actor.parts.shR?.userData.grip??actor.parts.handR;
      actor.root.traverse(node=>{
        if(!node.isMesh)return;
        let parent=node;
        while(parent&&parent!==hand&&parent!==actor.root)parent=parent.parent;
        if(parent!==hand||!hand){node.visible=false;node.castShadow=false;}
      });
      root.name="personagem:"+id;
      motion=bodyPose(fitted,tools);
      const animate=actor.pose.bind(actor);
      actor.pose=(dt,state)=>{
        const pose=animate(dt,state),p=actor.parts;
        const angle=(bone,max,offset=0)=>Math.max(-max,Math.min(max,(p[bone]?.rotation.x??0)+offset));
        motion.arms.value[0]=angle("shL",1.65);
        motion.arms.value[1]=angle("elL",1.24,.15);
        motion.arms.value[2]=angle("shR",1.65);
        motion.arms.value[3]=angle("elR",1.24,.15);
        motion.legs.value[0]=angle("hipL",1.38);
        motion.legs.value[1]=angle("kneeL",1.72);
        motion.legs.value[2]=angle("hipR",1.38);
        motion.legs.value[3]=angle("kneeR",1.72);
        return pose;
      };
      actor.root.add(root);
      model=root;
    });
  }

  function sidewalk(x,z,tools){
    const choices=[];
    for(const edge of tools.edges??[]){
      if(!edge.walk||edge.bridge||edge.len<25)continue;
      const along=(x-edge.a.x)*edge.dx+(z-edge.a.z)*edge.dz;
      if(along<-40||along>edge.len+40)continue;
      for(const offset of [0,-6,6,-12,12]){
        const t=Math.max(8,Math.min(edge.len-8,along+offset));
        const cx=edge.a.x+t*edge.dx,cz=edge.a.z+t*edge.dz;
        for(const side of [-1,1]){
          const distance=edge.w/2+(edge.calcadao?4.9:3.9);
          const ax=cx-edge.dz*side*distance,az=cz+edge.dx*side*distance;
          const gap=Math.hypot(ax-x,az-z);
          if(gap>55)continue;
          choices.push({x:ax,z:az,yaw:Math.atan2(edge.dz*side,-edge.dx*side),gap,edge});
        }
      }
    }
    return choices.sort((a,b)=>a.gap-b.gap);
  }

  function safePlace(x,z,ground,tools,margin){
    const y=ground(x,z,60);
    return y>.45&&tools.street?.clear(x,z,margin)!==false
      &&!tools.colliders?.pointBlocked(x,z,y+1);
  }

  function residentWalk(spot,ground,tools) {
    const clear=(x,z)=>safePlace(x,z,ground,tools,.20);
    const nearby=sidewalk(spot.x,spot.z,tools).filter(p=>p.gap<24);
    const defaultHeading=spot.yaw+Math.PI/2;
    function makePath(origin,heading){
      const path=[origin];
      if(!clear(origin.x,origin.z))return path;
      for(const side of [1,-1]){
        for(const angle of [heading,heading+.4,heading-.4,heading+Math.PI/2]){
          const dx=Math.sin(angle)*side,dz=Math.cos(angle)*side;
          let t=0,lastY=ground(origin.x,origin.z,60);
          for(let step=.45;step<=5.15;step+=.45){
            const x=origin.x+dx*step,z=origin.z+dz*step, y=ground(x,z,lastY+.75);
            if(!clear(x,z)||Math.abs(y-lastY)>.30)break;
            lastY=y;t=step;
          }
          if(t<1.34)continue;
          path.push({x:origin.x+dx*t,z:origin.z+dz*t},origin);
          break;
        }
      }
      return path;
    }
    const heading=point=>point?.edge?Math.atan2(point.edge.dx,point.edge.dz):defaultHeading;
    let path=makePath({x:spot.x,z:spot.z},heading(nearby[0]));
    if(path.length===1){
      const nearbyGround=[];
      for(const radius of [1.6,3.2,5.4,7.2])for(let i=0;i<8;i++){
        const theta=i*Math.PI/4;
        nearbyGround.push({x:spot.x+Math.sin(theta)*radius,z:spot.z+Math.cos(theta)*radius,gap:radius});
      }
      const candidates=[...nearby,...nearbyGround].sort((a,b)=>a.gap-b.gap);
      for(const point of candidates){
        const test=makePath(point,heading(point.edge?point:nearby[0]));
        if(test.length>1){path=test;break;}
      }
    }
    const point=path[0];
    spot.root.position.set(point.x,ground(point.x,point.z,60),point.z);
    return {path,index:path.length>1?1:0,wait:.35+(Math.abs(spot.x+spot.z)%1),phase:spot.x*.7};
  }

  function stepResident(spot,dt,ground,tools){
    const {root,motion,walk}=spot;
    const at=root.position;
    const target=walk.path[walk.index];
    let speed=0;
    if(walk.wait>0)walk.wait-=dt;
    else if(walk.path.length>1){
      const dx=target.x-at.x,dz=target.z-at.z,distance=Math.hypot(dx,dz);
      if(distance<.12){
        walk.index=(walk.index+1)%walk.path.length;
        walk.wait=.35;
      }else{
        const heading=Math.atan2(dx,dz),turn=Math.atan2(Math.sin(heading-root.rotation.y),Math.cos(heading-root.rotation.y));
        root.rotation.y+=turn*Math.min(1,dt*7);
        if(Math.abs(turn)<.65){
          const step=Math.min(distance,dt*1.25);
          const x=at.x+dx/distance*step,z=at.z+dz/distance*step;
          const y=ground(x,z,at.y+.65);
          const moved=tools.colliders?.resolve(x,z,.28,y+.14,1.32,walk.result??={x:0,z:0})??{x,z};
          speed=Math.hypot(moved.x-at.x,moved.z-at.z)/Math.max(dt,.001);
          if(speed<.14){
            walk.index=(walk.index+1)%walk.path.length;walk.wait=.5;
          }
          at.set(moved.x,ground(moved.x,moved.z,at.y+.66),moved.z);
        }
      }
    }
    walk.phase+=dt*(speed>0?speed*6.6:1.5);
    const swing=Math.sin(walk.phase),stride=Math.min(1,speed/1.25);
    const sway=swing*(.11+.43*stride);
    motion.arms.value[0]=sway;motion.arms.value[2]=-sway;
    motion.arms.value[1]=Math.max(0,sway)*.45;motion.arms.value[3]=Math.max(0,-sway)*.45;
    motion.legs.value[0]=-swing*stride*.51;motion.legs.value[2]=swing*stride*.51;
    motion.legs.value[1]=Math.max(0,swing)*stride*.52;motion.legs.value[3]=Math.max(0,-swing)*stride*.52;
    if(spot.heldSword)spot.heldSword.rotation.x=-sway*.83;
  }

  function mount(scene,camera,ground,tools,land) {
    const locations=[];
    const foliage=[];
    const fauna=new Set(["coati","capuchin-monkey","sitting-capybara"]);
    function place(id,x,z,yaw,height,range,extra={}){
      const y=extra.y??ground(x,z,60);
      if(!Number.isFinite(y)||(extra.land&&!land(x,z)))return;
      locations.push({id,x,y,z,yaw,height,range,animal:fauna.has(id),...extra});
    }
    for(const [id,x,z,yaw,sword] of residents)place(id,x,z,yaw,1.75,48,{sword,resident:true});
    for(const [id,x,z,yaw,height] of nature)place(id,x,z,yaw,height,87);
    for(const [id,x,z,yaw,height] of streets){
      if(id!=="bus-stop-shelter"){place(id,x,z,yaw,height,64);continue;}
      const stop=sidewalk(x,z,tools).find(point=>{
        const {dx,dz}=point.edge;
        return [-1.65,0,1.65].every(t=>safePlace(point.x+t*dx,point.z+t*dz,ground,tools,.89));
      });
      if(stop)place(id,stop.x,stop.z,stop.yaw,height,64);
    }
    function tree(id,matrix,baseHeight,fallback){
      const [x,y,z]=[12,13,14].map(index=>matrix.elements[index]);
      if(Math.abs(x)>1100||foliage.length>=176)return false;
      const scale=Math.hypot(matrix.elements[4],matrix.elements[5],matrix.elements[6]);
      const yaw=Math.atan2(matrix.elements[8],matrix.elements[10]);
      const range=id==="tropical-coconut-palm"?97:73;
      const spot={id,x,y,z,yaw,height:baseHeight*scale,range,wind:true,fallback};
      locations.push(spot);foliage.push(spot);
      return true;
    }
    let elapsed=0;
    return {tree,place,foliage,locations,update(dt){
      elapsed+=dt;
      for(const spot of locations)if(spot.walk&&spot.root?.visible)stepResident(spot,dt,ground,tools);
      for(const spot of foliage){
        if(!spot.root?.visible)continue;
        const climate=tools.wind.value;
        const gust=.5+.23*Math.sin(elapsed*1.73+spot.x*.13+spot.z*.07);
        spot.root.rotation.z=-climate.x*gust*.029;
        spot.root.rotation.x=climate.y*gust*.026;
      }
      if(Math.floor(elapsed/.28)===Math.floor((elapsed-dt)/.28))return;
      const nearest=new Set();
      for(const [id,limit] of [["island-tree",3],["tropical-coconut-palm",8]]){
        const selected=foliage.filter(spot=>spot.id===id)
          .map(spot=>[spot,Math.hypot(camera.position.x-spot.x,camera.position.z-spot.z)])
          .filter(([spot,distance])=>distance<spot.range+(spot.root?.visible?12:0))
          .sort((a,b)=>a[1]-b[1]).slice(0,limit);
        for(const [spot] of selected)nearest.add(spot);
      }
      for(const spot of locations){
        const distance=Math.hypot(camera.position.x-spot.x,camera.position.z-spot.z);
        const climateTree=spot.wind===true;
        if(spot.root){
          const near=climateTree?nearest.has(spot):distance<spot.range+(spot.root.visible?12:0);
          if(near&&spot.animal){
            spot.root.rotation.y=spot.yaw+Math.sin(elapsed*.92+spot.x)*.14;
            spot.root.rotation.z=Math.sin(elapsed*1.18+spot.z)*.012;
          }
          if(near!==spot.root.visible){spot.root.visible=near;spot.fallback?.(!near);}
          continue;
        }
        if(distance>spot.range+25||spot.requested||(climateTree&&!nearest.has(spot)))continue;
        spot.requested=true;
        load(spot.id)?.then(source=>{
          if(!source)return;
          const model=fit(source,tools,spot.height);
          if(!model)return;
          const {root}=model;
          root.name="ilha:"+spot.id;
          root.position.set(spot.x,spot.y,spot.z);root.rotation.y=spot.yaw;
          root.visible=false;
          if(spot.wind){
            root.traverse(node=>{
              if(!node.isMesh||(/island_tree_01$/).test(node.material.name))return;
              node.material=node.material.clone();
              const windBase=Math.max(model.bounds.min.y,model.bounds.max.y-model.size.y*.61);
              tools.leafWind?.(node.material,.0017/(root.scale.y*root.scale.y),windBase);
            });
          }
          scene.add(root);spot.root=root;
          if(spot.resident){spot.motion=bodyPose(model,tools);spot.walk=residentWalk(spot,ground,tools);}
          if(spot.sword){
            const hand=new tools.Group();
            hand.position.set(-.26,1.01,.10);
            hand.rotation.z=-.14;
            scene.add(hand);
            root.updateMatrixWorld(true);
            hand.position.set(root.position.x-Math.cos(spot.yaw)*.28,root.position.y+1.04,root.position.z+Math.sin(spot.yaw)*.28);
            root.attach(hand);
            spot.heldSword=hand;
            attachSword(hand,spot.sword,.91,tools);
          }
        });
      }
    }};
  }

  return Object.freeze({register,featured,publicRoad,bikes,parked,actors,load,fit,equipVehicle,attachSword,avatar,mount,setEnvironment});
})();
