/* Interações com a casa, coberturas da Beira-Mar e Autódromo da Ilha. */
window.MTALocations = (() => {
  "use strict";

  const favorites = [
    ["ferrari_458", 0xad151c], ["grand_tourer", 0x6e2439], ["muscle_coupe", 0xe46624],
    ["mint_muscle", 0xb9bdc2], ["cruze_ltz_2014", 0xf6f4f1], ["vinish_sport_sedan", 0x858d97],
    ["vinish_supercar", 0xf3c329],
  ];
  const laps = 3, checkpoints = 12, tau = Math.PI * 2;
  const formula=["formula_ilha",0x1d51a0];
  const track = { x: 403, z: 617, y: 4.65, halfX: 72, halfZ: 43, rx: 55, rz: 28, roadX: 306 };
  function reserveTrack(flatten, protect) {
    const {x,z,y,halfX,halfZ,roadX} = track;
    flatten({name:"autódromo",cx:x,cz:z,hl:halfX+1,hw:halfZ+1,h:y-.19,blend:29});
    protect.push([roadX,x+halfX+1,z-halfZ-1,z+halfZ+1]);
  }
  function trackReserved(x,z,radius) {
    return x>track.roadX-radius && x<track.x+track.halfX+radius &&
      Math.abs(z-track.z)<track.halfZ+radius;
  }
  const near = (position, point, range, rise = 2) =>
    Math.hypot(position.x - point.x, position.z - point.z) <= range && Math.abs(position.y - point.y) <= rise;

  function drawDance(ctx,t) {
    const w=ctx.canvas.width,h=ctx.canvas.height;
    const backdrop=ctx.createLinearGradient(0,0,0,h);
    backdrop.addColorStop(0,"#172448");backdrop.addColorStop(1,"#543456");
    ctx.fillStyle=backdrop;ctx.fillRect(0,0,w,h);
    for(let i=0;i<4;i++){
      const x=58+i*118+Math.sin(t*.8+i)*16;
      ctx.fillStyle=i%2?"#ffd28b23":"#76dadd26";ctx.beginPath();
      ctx.moveTo(x,1);ctx.lineTo(x-80,h-42);ctx.lineTo(x+86,h-42);ctx.fill();
    }
    ctx.fillStyle="#262237";ctx.fillRect(0,h-49,w,49);
    const dancers=[{x:106,skin:"#dda77a",hair:"#322021",dress:"#ba6d82"},{x:239,skin:"#9c624c",hair:"#271c1b",dress:"#68adba"},
      {x:370,skin:"#d79570",hair:"#54362b",dress:"#bea65b"}];
    const line=(x1,y1,x2,y2,x3,y3,color,width)=>{
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap="round";ctx.beginPath();
      ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.lineTo(x3,y3);ctx.stroke();
    };
    dancers.forEach(({x,skin,hair,dress},i)=>{
      const beat=t*4.35+i*.9, sway=Math.sin(beat)*8, crouch=Math.cos(beat*2)*4;
      const y=105+crouch;x+=sway;
      for(const side of [-1,1]){
        const lift=Math.sin(beat+side*.9);
        line(x+side*13,y+2,x+side*30,y-7-lift*17,x+side*44,y-4-lift*26,skin,8);
        line(x+side*7,y+47,x+side*(12+lift*6),y+67,x+side*(15+lift*13),196+lift*3,skin,8);
        line(x+side*(14+lift*12),196+lift*3,x+side*(19+lift*13),198+lift*3,x+side*(22+lift*13),198+lift*3,"#222031",6);
      }
      ctx.fillStyle=hair;ctx.beginPath();ctx.ellipse(x,y-22,14,17,.18,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=skin;ctx.beginPath();ctx.ellipse(x+2,y-24,10,12,.1,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=dress;ctx.beginPath();
      ctx.moveTo(x-12,y-4);ctx.lineTo(x+13,y-4);ctx.lineTo(x+9,y+25);
      ctx.lineTo(x+18,y+49);ctx.lineTo(x-17,y+49);ctx.lineTo(x-8,y+25);ctx.closePath();ctx.fill();
    });
    ctx.fillStyle="#101928dd";ctx.fillRect(0,h-31,w,31);
    ctx.fillStyle="#ffe5b0";ctx.font="bold 16px system-ui";ctx.fillText("CANAL DA ILHA  ·  DANÇA",13,h-10);
  }

  function mount(world) {
    const { scene, Builder, Mesh, Group, Material, Basic, Plane, box, matrix, tint,
      ground, cityGround, colliders, surface, sign, area, player, traffic, save,
      seat, exit, move, checkpoint, notify, ring, mapPoints } = world;
    const footPoints = [];
    for(const access of [...(world.buildings?.entrances??[]),...(world.malls??[])]){
      const {outside,inside,name}=access;
      footPoints.push(
        {...outside,range:2.35,rise:1.1,label:"Entrar · "+name,use(){move(inside);}},
        {...inside,range:1.30,rise:1.05,label:"Sair · "+name,use(){move(outside);}}
      );
      mapPoints.push({id:access.id??"visita-"+outside.x.toFixed(1),label:name,icon:access.shop?"L":"E",
        x:outside.x,z:outside.z,color:access.shop?"#91e4da":"#aad2f1",size:4,edge:false,arrival:6});
    }
    const solid = new Material({ vertexColors: true, roughness: .8 });
    const marker = new Material({ color: 0x8fcce9, emissive: 0x226e96, emissiveIntensity: .55, roughness: .55 });
    const title = (parent, text, x, y, z, width, height, yaw = 0) => {
      const map = sign([text], { bg: "#152a39", fg: "#e8f3ff", w: 800, h: 130 });
      const label = new Mesh(new Plane(width, height), new Basic({ map, side: 2 }));
      label.position.set(x, y, z); label.rotation.y = yaw; parent.add(label);
      return label;
    };
    const placeBox = (builder, x,y,z, w,h,d, color, yaw = 0, pitch = 0, roll = 0) =>
      builder.add(box,matrix(x,y,z,yaw,w,h,d,pitch,roll),tint(color));
    function draw(builder, parent, name) {
      const mesh = new Mesh(builder.build(), solid);
      mesh.name = name; mesh.receiveShadow = true; parent.add(mesh);
    }

    const visits = window.MTAVisitacao?.mount(world,{title,placeBox,draw});
    if(visits)footPoints.push(...visits.interactions);

    const home = { x: -41, z: 27, y: cityGround(-41, 27) + .36 };
    const house = new Group(), furniture = new Builder(), cameraBoxes=[];
    house.name = "Casa do Manezinho";
    scene.add(house);
    function homeBox(x,y,z,w,h,d,color) {
      placeBox(furniture,home.x+x,home.y+y,home.z+z,w,h,d,color);
      if(Math.min(w,h,d)>.055)cameraBoxes.push([home.x+x,home.y+y,home.z+z,w/2,h/2,d/2]);
    }
    function homeSolid(x,y,z,w,h,d,color,tag = "interior") {
      homeBox(x,y,z,w,h,d,color);
      colliders.addBox(home.x+x,home.z+z,w/2,d/2,0,home.y+y-h/2,home.y+y+h/2,tag);
    }
    homeBox(0,-.14,0,13,.28,11,0xa6947e);
    surface({ name:"piso da casa",cx:home.x,cz:home.z,ang:0,hl:6.5,hw:5.5,h:()=>home.y,tol:1 });
    for (const side of [-1,1]) {
      homeSolid(side*6.25,1.65,0,.28,3.3,10.7,0xf0efec);
      homeSolid(side*3.77,1.65,5.25,4.96,3.3,.28,0xf0efec,"parede da casa");
    }
    homeSolid(0,1.65,-5.25,12.6,3.3,.28,0xf0efec,"parede da casa");
    homeBox(0,2.96,5.25,2.55,.68,.3,0xf0efec);
    homeBox(0,3.34,0,12.78,.19,11.14,0x555c66);
    homeBox(0,-.12,6.65,3.2,.24,3.15,0x999b93);
    homeBox(0,.012,2,3.5,.023,2.8,0x6b4740);
    homeSolid(-3.65,.27,-3.4,2.55,.54,3,0x684635);
    homeBox(-3.65,.64,-3.4,2.48,.22,2.92,0xe5ddcf);
    homeBox(-3.65,.77,-2.97,2.42,.07,1.8,0x45798c);
    homeBox(-3.65,.8,-4.43,1.65,.12,.53,0xf8f8ef);
    const fridge={x:home.x+4.5,z:home.z-4.1};
    const fridgeColor=0xe7ebed;
    for(const side of [-1,1]){
      homeBox(4.5+side*.66,1.12,-4.1,.083,2.24,1.25,fridgeColor);
      homeBox(4.5,1.12+side*1.09,-4.1,1.4,.066,1.25,fridgeColor);
    }
    homeBox(4.5,1.12,-4.695,1.35,2.24,.06,fridgeColor);
    for(const y of [.56,1.15,1.69])homeBox(4.5,y,-4.13,1.22,.048,1.10,0xaac1c2);
    colliders.addBox(fridge.x,fridge.z,.71,.645,0,home.y,home.y+2.27,"geladeira");
    const fridgeDoor=new Group();
    fridgeDoor.position.set(fridge.x-.69,home.y,fridge.z+.64);house.add(fridgeDoor);
    const doorParts=new Builder();
    placeBox(doorParts,.69,1.12,0,1.38,2.24,.084,fridgeColor);
    placeBox(doorParts,1.2,1.16,.065,.075,.47,.07,0x454f54);
    placeBox(doorParts,.69,.68,.047,1.35,.025,.023,0x8a969b);
    draw(doorParts,fridgeDoor,"Porta da geladeira");
    const food=[
      ["Sanduíche",25,0xc9a367,"club-sandwich",.135],
      ["Suco de laranja",15,0xd59e48,"orange-juice-glass",.20],
      ["Maçã",20,0xa9544d,"red-apple",.11],
      ["Cheeseburger",30,0xcfac7a,"classic-cheeseburger",.135],
    ].map(([name,heal,color,id,height],i)=>{
      const item=new Group();
      item.position.set(fridge.x+(i%2===0?-.26:.26),home.y+.38+Math.floor(i/2)*.61,fridge.z+.09);
      const placeholder=new Mesh(box,new Material({color,roughness:.67}));
      placeholder.scale.set(.19,height,.19);
      placeholder.position.y=height/2;item.add(placeholder);house.add(item);
      return {name,heal,item,id,height,placeholder};
    });
    let doorOpen=false,foodIndex=0,foodRequested=false;
    function openFridge(open){
      doorOpen=open;fridgeDoor.rotation.y=open?-1.6:0;
      if(!open||foodRequested)return;
      foodRequested=true;
      for(const meal of food)window.MTAExpansion?.load(meal.id)?.then(source=>{
        const view=source&&window.MTAExpansion.fit(source,{Group,...world.furniture},meal.height);
        if(view){meal.item.add(view.root);meal.placeholder.visible=false;}
      });
    }
    homeSolid(3.55,.48,1.2,3,.96,1.02,0x587668);
    homeBox(3.55,1.02,.86,2.9,.42,.27,0x587668);
    homeSolid(0,.42,-4.49,3.35,.84,.82,0x574739);
    homeBox(0,1.77,-4.48,2.54,1.46,.21,0x242a31);
    const picture=document.createElement("canvas");
    picture.width=480;picture.height=244;
    const pictureContext=picture.getContext("2d"),tvTexture=world.texture(picture);
    const screen=new Mesh(new Plane(2.32,1.22),new Basic({map:tvTexture,toneMapped:false}));
    screen.position.set(home.x,home.y+1.77,home.z-4.365);screen.visible=false;house.add(screen);
    drawDance(pictureContext,0);tvTexture.needsUpdate=true;
    let tvTime=0,nextFrame=0;

    const benchPoint={x:home.x-3.78,z:home.z+3.13,y:home.y,yaw:Math.PI};
    homeBox(-4.64,.47,3.06,.67,.14,2.28,0x303948);
    for(const z of [2.2,3.87])homeBox(-4.64,.25,z,1.02,.5,.19,0x58636d);
    for(const x of [-5.17,-4.11])homeBox(x,.66,2.32,.085,1.32,.15,0x545e67);
    const barParts=new Builder(),bar=new Group();
    placeBox(barParts,home.x-4.64,home.y+1.37,home.z+2.34,1.38,.045,.055,0xa7b0b8);
    for(const x of [-5.19,-4.09])placeBox(barParts,home.x+x,home.y+1.37,home.z+2.34,.14,.32,.32,0x313840);
    draw(barParts,bar,"Barra do supino");house.add(bar);
    let workout=0;
    function stopWorkout(){
      workout=0;player.homeWorkout=false;bar.position.y=0;
      if(player.mode==="foot")move(benchPoint);
    }
    title(house,"APARTAMENTO DO MANEZINHO",home.x,home.y+2.88,home.z+5.43,5.15,.54);
    const floors=[{name:"1º · Sala e cozinha",height:0},{name:"2º · Sacada da ponte",height:3.44},
      {name:"3º · Sacada panorâmica",height:6.88},{name:"4º · Terraço",height:10.32}];
    const roof=floors[3].height;
    const cream=0xe8e4db, slate=0x333b44, wood=0xa47a59, rail=0x455861;
    const x0=home.x,z0=home.z;
    const pool={left:-4.95,right:1.65,back:-3.59,front:.83,depth:.56};
    const stairs={inner:-7.35,outer:-9.20,front:5.82,turn:2.37};
    const traceHouse=(eye,forward,distance)=>window.MTAArchitecture?.traceCamera(cameraBoxes,eye,forward,distance)??distance;
    const cameraFloors=floors.slice(0,3).map(({height},i)=>({
      trace:traceHouse,
      floor:home.y+height,
      ceiling:home.y+(i===2?roof-pool.depth-.17:floors[i+1].height-.24),
    })).reverse();
    function cameraBounds(position){
      const x=position.x-home.x,z=position.z-home.z;
      if(x>=-10.18&&x< -6.35&&z>=.82&&z<=7.28&&position.y<=home.y+roof+1.25){
        const floor=ground(position.x,position.z,position.y+.16);
        if(floor>=home.y-.12&&Math.abs(position.y-floor)<1.25)return {floor,ceiling:floor+3.21,stairs:true,trace:traceHouse};
      }
      if(Math.abs(x)>6.40||z< -5.33||z>7.30||position.y>=home.y+roof-pool.depth-.12)return null;
      return cameraFloors.find(level=>position.y>=level.floor-.24)??null;
    }
    const sharedElevation=(name,x,z,w,d,y,tol=.95)=>surface({
      name,cx:x0+x,cz:z0+z,ang:0,hl:w/2,hw:d/2,h:()=>home.y+y,tol,
    });
    const glass=new Material({color:0x92bfcb,transparent:true,opacity:.43,roughness:.24,metalness:.1,depthWrite:false});
    function glassPanel(x,y,z,w,h,d){
      const panel=new Mesh(box,glass);
      panel.position.set(x0+x,home.y+y,z0+z);panel.scale.set(w,h,d);
      house.add(panel);
    }
    function balconyRail(x,z,w,d,y){
      glassPanel(x,y+.53,z,w,.99,d);
      homeBox(x,y+1.064,z,w+.025,.076,d+.035,rail);
      homeBox(x,y+.106,z,w,.093,d+.024,rail);
      colliders.addBox(x0+x,z0+z,w/2,d/2,0,home.y+y,home.y+y+1.14,"guarda-corpo");
    }
    sharedElevation("varanda de entrada",0,6.10,12.42,2.21,0,.75);
    homeBox(0,-.119,6.10,12.54,.235,2.22,cream);
    for(const side of [-1,1]){
      balconyRail(side*3.98,7.19,4.43,.068,0);
      if(side>0)balconyRail(side*6.22,6.15,.068,2.12,0);
    }
    for(const [i,floor] of floors.entries()){
      const {height:h,name}=floor;
      const upper=i>0&&i<3;
      if(upper){
        homeBox(0,h-.12,0,12.6,.24,10.55,slate);
        sharedElevation(name,0,0,12.60,10.55,h,.72);
        sharedElevation("sacada "+i,0,6.1,12.45,2.32,h,.72);
        homeBox(0,h-.115,6.09,12.58,.23,2.38,cream);
        balconyRail(0,7.25,12.54,.09,h);
        for(const side of [-1,1]){
          if(side>0)balconyRail(side*6.23,6.19,.095,2.24,h);
          homeSolid(side*6.25,h+1.65,0,.24,3.3,10.50,cream,"parede do apartamento");
          homeSolid(side*3.93,h+.53,5.16,4.57,1.06,.17,cream);
          homeBox(side*3.93,h+3.04,5.16,4.57,.56,.22,cream);
          glassPanel(side*3.93,h+1.91,5.16,4.57,1.7,.10);
          colliders.addBox(x0+side*3.93,z0+5.16,2.285,.05,0,home.y+h+1.06,home.y+h+2.76,"janela");
          homeBox(side*3.94,h+1.91,5.245,.064,1.7,.06,slate);
          homeSolid(side*1.61,h+1.65,5.15,.18,3.3,.25,slate);
          homeBox(side*6.22,h+1.64,0,.26,3.21,.63,slate);
          homeBox(side*4.12,h+.58,5.79,1.30,.27,.42,wood);
        }
        homeBox(0,h+2.98,5.16,3.10,.64,.22,cream);
        homeSolid(0,h+1.65,-5.23,12.55,3.3,.23,cream,"parede do apartamento");
        homeBox(0,h-.005,0,11.75,.025,9.9,i===1?0xba9a78:0xab927d);
        homeSolid(-3.65,h+.47,-3.36,3.56,.94,1.17,i===1?0x657072:0x416267);
        homeBox(-3.65,h+1.02,-3.76,3.53,.40,.33,i===1?0x657072:0x416267);
        homeSolid(-3.66,h+.21,-1.87,2.35,.42,.94,wood);
        homeSolid(3.83,h+.52,-3.65,2.56,1.04,.58,0x75614f);
        for(const x of [-.75,.75])homeBox(x+3.82,h+1.48,-4.15,.40,1.74,.34,slate);
      }
    }

    const roofSection=(left,right,back,front)=>{
      const x=(left+right)*.5,z=(front+back)*.5,w=right-left,d=front-back;
      homeBox(x,roof-.15,z,w,.30,d,0xa59d90);
      sharedElevation("terraço do apartamento",x,z,w,d,roof,.75);
    };
    roofSection(-6.5,pool.left,-5.55,5.55);
    roofSection(pool.right,6.5,-5.55,5.55);
    roofSection(pool.left,pool.right,-5.55,pool.back);
    roofSection(pool.left,pool.right,pool.front,5.55);
    const poolW=pool.right-pool.left,poolD=pool.front-pool.back;
    const poolX=(pool.right+pool.left)*.5,poolZ=(pool.front+pool.back)*.5;
    homeBox(poolX,roof-pool.depth-.085,poolZ,poolW,.17,poolD,0x3e7683);
    sharedElevation("fundo da piscina",poolX,poolZ,poolW,poolD,roof-pool.depth,.69);
    for(const x of [pool.left,pool.right]){
      homeBox(x,roof-.20,poolZ,.15,.51,poolD+.15,0xc5d0c7);
    }
    for(const z of [pool.back,pool.front]){
      homeBox(poolX,roof-.20,z,poolW,.51,.15,0xc5d0c7);
    }
    for(const x of [pool.left+.45,pool.left+.78]){
      homeBox(x,roof-.22,pool.front-.10,.038,.95,.038,0xa8bdc4);
    }
    const waterCanvas=document.createElement("canvas");
    waterCanvas.width=128;waterCanvas.height=128;
    const waterCtx=waterCanvas.getContext("2d");
    waterCtx.fillStyle="#51aac2";waterCtx.fillRect(0,0,128,128);
    for(let i=-4;i<10;i++){
      waterCtx.strokeStyle=i%2?"#f0fff678":"#1783a679";
      waterCtx.lineWidth=1.4;waterCtx.beginPath();
      for(let x=0;x<=128;x+=2){
        const y=i*16+Math.sin(x*.113+i)*7+Math.sin(x*.052-i*2)*6;
        if(x===0)waterCtx.moveTo(x,y);else waterCtx.lineTo(x,y);
      }
      waterCtx.stroke();
    }
    const waterMap=world.texture(waterCanvas);
    const water=new Mesh(new Plane(poolW-.16,poolD-.16),new Material({
      map:waterMap,color:0x83cbe6,transparent:true,opacity:.72,roughness:.20,depthWrite:false,
    }));
    water.rotation.x=-Math.PI/2;
    water.position.set(x0+poolX,home.y+roof-.13,z0+poolZ);
    house.add(water);
    for(const side of [-1,1]){
      balconyRail(side*6.41,0,.16,11.06,roof);
      balconyRail(side*4.04,-5.46,4.72,.16,roof);
    }
    balconyRail(1.20,5.46,10.40,.16,roof);
    function stairPlatform(x,z,w,d,height){
      homeBox(x,height-.09,z,w,.18,d,slate);
      sharedElevation("patamar da escada",x,z,w,d,height,.25);
    }
    function stairFlight(x,start,end,base,rise){
      const width=1.65,count=10,length=Math.abs(end-start),dir=Math.sign(end-start);
      const tread=length/count,step=rise/count,pitch=-Math.atan2(rise*dir,length);
      for(let j=0;j<count;j++){
        const z=start+dir*tread*(j+.5),top=base+step*(j+1);
        homeBox(x,top-.082,z,width,.164,tread+.012,0xb6bdbf);
        homeBox(x,top+.009,z-dir*(tread/2-.034),width-.06,.017,.052,0x555f67);
        sharedElevation("degrau da escada",x,z,width,tread+.014,top,.22);
      }
      const middle=(start+end)/2;
      placeBox(furniture,x0+x,home.y+base+rise*.5-.26,z0+middle,
        width-.18,.16,Math.hypot(length,rise),slate,0,pitch);
      for(const side of [-1,1]){
        const edge=x+side*width/2;
        placeBox(furniture,x0+edge,home.y+base+rise*.5+1.01,z0+middle,
          .062,.066,Math.hypot(length,rise),rail,0,pitch);
        for(let j=0;j<4;j++){
          const progress=j/3,z=start+(end-start)*progress;
          homeBox(edge,base+rise*progress+.52,z,.071,1.04,.071,0x596872);
        }
        for(let j=0;j<4;j++){
          const z=start+(end-start)*(j+.5)/4;
          colliders.addBox(x0+edge,z0+z,.075,length/8+.017,0,
            home.y+base+rise*j/4-.09,home.y+base+rise*(j+1)/4+1.12,"corrimão da escada");
        }
      }
    }
    for(const [i,{height:h}] of floors.entries()){
      stairPlatform(-8.17,6.53,3.93,1.46,h);
      balconyRail(-10.12,6.55,.075,1.44,h);
      if(i>0)balconyRail(-8.17,7.23,3.9,.075,h);
      title(house,i===floors.length-1?"TERRAÇO":"ESCADA",x0-9.98,home.y+h+1.70,z0+7.14,1.45,.28);
      if(i===floors.length-1)break;
      const rise=(floors[i+1].height-h)*.5;
      stairFlight(stairs.inner,stairs.front,stairs.turn,h,rise);
      stairPlatform(-8.27,1.63,3.57,1.52,h+rise);
      balconyRail(-8.27,.88,3.56,.075,h+rise);
      for(const x of [-10.03,-6.52])balconyRail(x,1.63,.075,1.51,h+rise);
      stairFlight(stairs.outer,stairs.turn,stairs.front,h+rise,rise);
    }
    for(const x of [-10.03,-6.68])for(const z of [1.04,7.20]){
      const groundY=ground(x0+x,z0+z,home.y+.26)-home.y;
      const height=roof-groundY;
      homeSolid(x,groundY+height/2,z,.16,height,.16,slate,"apoio da escada");
    }
    stairPlatform(-5.18,6.31,2.45,1.98,roof);
    balconyRail(-5.18,7.23,2.45,.075,roof);
    balconyRail(-3.97,6.39,.075,1.73,roof);

    const helipad={x:x0,y:home.y+roof,z:z0-12.0,width:14.7,depth:13.2};
    const rooftopStart={x:x0+2.42,y:helipad.y,z:z0-1.65,yaw:-2.92};
    const padZ=helipad.z-z0;
    homeBox(0,roof-.25,padZ,helipad.width,.50,helipad.depth,0x444d54);
    sharedElevation("heliponto da cobertura",0,padZ,helipad.width,helipad.depth,roof,.37);
    for(const x of [-5.72,5.72]){
      const z=padZ-3.55,y=ground(x0+x,z0+z,home.y)-home.y;
      homeSolid(x,(y+roof-.42)*.5,z,.46,roof-.42-y,.48,0xa8aeaa,"pilar do heliponto");
      homeBox(x,roof-.53,padZ,.29,.58,helipad.depth,slate);
    }
    for(const side of [-1,1]){
      balconyRail(side*(helipad.width*.5-.16),padZ,.093,helipad.depth-.10,roof);
      homeBox(side*1.54,roof+.020,padZ,.39,.035,4.0,0xf4f0e5);
    }
    balconyRail(0,padZ-helipad.depth*.5+.17,helipad.width-.12,.095,roof);
    for(const x of [-4.52,4.52])balconyRail(x,padZ+helipad.depth*.5-.17,5.40,.095,roof);
    homeBox(0,roof+.022,padZ,3.15,.038,.39,0xf4f0e5);
    const ringRadius=5.15,segments=32;
    for(let i=0;i<segments;i++){
      const a=i*tau/segments;
      placeBox(furniture,x0+Math.cos(a)*ringRadius,helipad.y+.022,helipad.z+Math.sin(a)*ringRadius,
        .205,.037,1.035,0xeac456,-a);
    }
    const edgeLamp=new Basic({color:0x9efbd7,toneMapped:false});
    for(const side of [-1,1])for(const z of [-5.90,-3.0,0,3.0,5.90]){
      const lamp=new Mesh(box,edgeLamp);
      lamp.position.set(helipad.x+side*6.68,helipad.y+.045,helipad.z+z);
      lamp.scale.set(.23,.065,.17);house.add(lamp);
    }
    title(house,"HELIPONTO",x0+3.25,helipad.y+1.33,z0-5.71,2.12,.32);
    world.parked.push({key:"beijaflor",x:helipad.x,z:helipad.z,yaw:.46,near:225,v:null});
    mapPoints.push({id:"heliponto-cobertura",label:"Heliponto na cobertura do Manezinho",
      icon:"H",x:helipad.x,z:helipad.z,color:"#99efd7",size:4,edge:false,arrival:7});
    for(const z of [-2.71,-.88]){
      homeSolid(4.29,roof+.24,z,2.23,.46,.82,wood);
      homeBox(4.29,roof+.53,z,2.15,.16,.74,0xe5dbca);
      homeBox(5.14,roof+.65,z,.52,.13,.74,0xe5dbca);
    }
    const telescope={x:x0-4.75,z:z0+3.87,y:home.y+roof};
    const telescopeMesh=new Group();
    telescopeMesh.position.set(telescope.x,telescope.y,telescope.z);
    telescopeMesh.rotation.y=-Math.PI/2;
    const optical=new Builder();
    for(const dir of [-1,1])placeBox(optical,dir*.34,.43,.08,.09,.94,.10,slate,0,0,dir*.55);
    placeBox(optical,0,.45,-.32,.08,.95,.09,slate,0,.63);
    placeBox(optical,0,.94,0,.12,.54,.12,slate);
    optical.add(world.cylinder,matrix(0,1.28,.05,0,.37,1.12,.37,Math.PI/2-.18),tint(0xe4e7e9));
    optical.add(world.cylinder,matrix(0,1.37,.59,0,.41,.15,.41,Math.PI/2-.18),tint(0x313b46));
    optical.add(world.cylinder,matrix(0,1.386,.671,0,.32,.027,.32,Math.PI/2-.18),tint(0x446b92));
    optical.add(world.cylinder,matrix(0,1.20,-.56,0,.14,.28,.14,Math.PI/2-.18),tint(0x313b46));
    draw(optical,telescopeMesh,"Telescópio do terraço");
    house.add(telescopeMesh);
    colliders.addCircle(telescope.x,telescope.z,.45,telescope.y,telescope.y+1.4,"telescópio");
    let scopeActive=false;
    function stopScope(){
      if(!scopeActive)return;
      scopeActive=false;world.telescope(null);
    }

    homeSolid(4.73,roof+1.24,5.436,2.42,2.48,.16,cream,"casa de máquinas");
    for(const side of [-1,1]){
      homeSolid(4.73+side*1.15,roof+1.24,4.97,.14,2.48,1.02,cream,"casa de máquinas");
      homeBox(4.73+side*.94,roof+1.22,4.463,.41,2.44,.16,cream);
    }
    homeSolid(4.73,roof+2.50,4.97,2.52,.19,1.15,slate,"casa de máquinas");
    homeBox(4.73,roof+2.21,4.466,2.28,.54,.18,cream);

    const elevator=document.createElement("dialog");
    elevator.setAttribute("aria-label","Elevador do Manezinho");
    elevator.style.cssText="max-width:min(88vw,360px);padding:20px;border:1px solid #647689;border-radius:14px;background:#172532;color:#fff;font:16px system-ui";
    const liftTitle=document.createElement("h2");liftTitle.textContent="Elevador";
    liftTitle.style.margin="0 0 12px";
    elevator.append(liftTitle);document.body.append(elevator);
    elevator.addEventListener("close",()=>world.focusGame());
    elevator.addEventListener("keydown",event=>{
      if(event.key==="Escape"){event.preventDefault();event.stopPropagation();elevator.close();}
    });
    const stops=floors.map(({height,name},i)=>{
      const stop={x:x0+4.72,z:z0+(i===3?3.86:3.18),y:home.y+height,yaw:Math.PI};
      const front=i===3?4.49:4.80;
      if(i===3)homeSolid(4.73,height+.96,front,1.46,1.92,.095,slate,"porta do elevador");
      else homeBox(4.73,height+.96,front,1.46,1.92,.095,slate);
      homeBox(4.73,height+.96,front-.061,.045,1.92,.036,0x9cb1b2);
      title(house,String(i+1),x0+4.73,home.y+height+2.14,z0+front-.11,.43,.3,Math.PI);
      const button=document.createElement("button");
      button.type="button";button.className="chip";button.textContent=name;
      button.style.cssText="display:block;width:100%;text-align:left;margin-top:6px";
      button.onclick=()=>{
        elevator.close();stopScope();move(stop);
      };
      elevator.append(button);
      footPoints.push({...stop,range:1.35,rise:.65,label:"Abrir elevador",use(){
        world.releaseControls();
        if(!elevator.open)elevator.showModal();
      }});
      if(i<3)world.rooms.push({x:x0,z:z0,c:1,s:0,hx:6.08,hz:5.07,
        y0:home.y+height-.08,y1:home.y+height+3.39,gf:home.y+height+3.34,name:"Apartamento do Manezinho"});
      return stop;
    });
    const poolEdge={x:x0+pool.left+.65,z:z0+pool.front+1.05,y:home.y+roof,yaw:Math.PI};
    const poolStep={x:x0+pool.left+.66,z:z0+pool.front-.62,y:home.y+roof-pool.depth,yaw:0};
    footPoints.push(
      {...poolEdge,range:.9,rise:.24,label:"Entrar na piscina",use:()=>move(poolStep)},
      {...poolStep,range:.9,rise:.29,label:"Subir pela escada da piscina",use:()=>move(poolEdge)},
      {x:telescope.x+1.03,z:telescope.z,y:telescope.y,range:1.22,rise:.30,label:"Olhar pelo telescópio",use(){
        scopeActive=true;world.telescope({...telescope,y:telescope.y+1.34});notify("E para sair do telescópio.",2.4);
      }}
    );
    draw(furniture,house,"Apartamento com sacadas e terraço");
    const parking=new Builder();
    for(const [index,[key,color]] of favorites.entries()){
      const x=-58+index*5.8,z=46,y=ground(x,z,45);
      world.parked.push({key,x,z,yaw:0,color,near:140,v:null});
      placeBox(parking,x,y+.008,z,5.6,.055,7.8,0x686e72);
      for(const shift of [-1,1]){
        const px=x+shift*2.67;
        placeBox(parking,px,ground(px,z,45)+.045,z,.082,.04,7.5,0xd0d6d5);
      }
    }
    for(const [i,key] of ["gaivota","harley"].entries()){
      const x=-50+i*5.8,z=55,y=ground(x,z,45);
      world.parked.push({key,x,z,yaw:0,near:140,v:null});
      placeBox(parking,x,y+.01,z,4.4,.05,5.5,0x686e72);
    }
    for(const [i,key] of (window.MTAExpansion?.featured??[]).entries()){
      const x=-47+i*5.8,z=74,y=ground(x,z,45);
      world.parked.push({key,x,z,yaw:0,near:135,v:null});
      placeBox(parking,x,y+.012,z,5.55,.045,7.65,0x686e72);
      for(const side of [-1,1])placeBox(parking,x+side*2.65,y+.05,z,.08,.03,7.45,0xd0d6d5);
    }
    for(const x of [-61,-31,-20]){
      const y=ground(x,42,45);
      placeBox(parking,x,y+1.53,41,.24,3.06,.27,0x444b53);
      colliders.addBox(x,41,.14,.14,0,y,y+3.04,"coluna da garagem");
    }
    placeBox(parking,-40.5,ground(-40.5,43,45)+3.12,44.5,42,.25,9.9,0x555d66);
    draw(parking,scene,"Garagem da Casa do Manezinho");

    const aircraft=new Builder();
    // Baía de manobra paralela à margem, ao lado do heliponto original.
    const pad={x:-65,z:83,y:ground(-65,83,45)+.18};
    placeBox(aircraft,pad.x,pad.y-.12,pad.z,12.8,.24,11.8,0x484f55);
    for(const side of [-1,1])
      placeBox(aircraft,pad.x+side*1.34,pad.y+.018,pad.z,.33,.025,4.1,0xf4e2b9);
    placeBox(aircraft,pad.x,pad.y+.019,pad.z,2.70,.025,.34,0xf4e2b9);
    for(const x of [-1,1])for(const z of [-1,1])
      placeBox(aircraft,pad.x+x*5.85,pad.y+.034,pad.z+z*5.3,.32,.05,.32,0xd8ad53);
    surface({name:"heliponto da patrulha",cx:pad.x,cz:pad.z,ang:0,hl:6.4,hw:5.9,h:()=>pad.y,tol:.75});

    const runway={x:-82,z:84,y:1.94,w:11.0,length:55};
    placeBox(aircraft,runway.x,runway.y-.31,runway.z,runway.w,.62,runway.length,0x555c60);
    for(const side of [-1,1])
      placeBox(aircraft,runway.x+side*5.03,runway.y+.013,runway.z,.115,.026,runway.length-.5,0xf2eee6);
    for(let z=runway.z-23;z<runway.z+26;z+=7)
      placeBox(aircraft,runway.x,runway.y+.014,z,.115,.026,3.05,0xeae7df);
    for(let x=-3;x<=3;x+=1)
      placeBox(aircraft,runway.x+x,runway.y+.014,runway.z-25.1,.20,.026,2.35,0xf4f0e5);
    surface({name:"pista da casa",cx:runway.x,cz:runway.z,ang:0,hl:runway.w/2,hw:runway.length/2,h:()=>runway.y,tol:2.4});
    draw(aircraft,scene,"Heliponto da patrulha e pista da casa");
    world.parked.push(
      {key:"police-helicopter",x:pad.x,z:pad.z,yaw:0,near:210,v:null},
      {key:"light-plane",x:runway.x,z:runway.z-22,yaw:0,near:210,v:null}
    );
    const garagePoint={x:-36,z:40,y:ground(-36,40,45),label:"Abrir garagem",use:()=>openGarage()};
    title(scene,"GARAGEM",garagePoint.x,garagePoint.y+2.7,garagePoint.z,3.2,.54,Math.PI);
    footPoints.push(garagePoint);
    const garage=document.createElement("dialog");
    garage.setAttribute("aria-label","Garagem do Manezinho");
    garage.style.cssText="max-width:min(88vw,460px);padding:20px;border:1px solid #647689;border-radius:14px;background:#172532;color:#fff;font:16px system-ui";
    const garageTitle=document.createElement("h2");garageTitle.textContent="Garagem do Manezinho";
    garageTitle.style.margin="0 0 12px";
    const select=document.createElement("select");select.setAttribute("aria-label","Escolha um veículo");
    select.style.cssText="max-width:100%;width:100%;min-height:40px;border-radius:7px;font:inherit";
    const bikes=new Set(["bigua","gaivota","harley",...(window.MTAExpansion?.bikes??[])]);
    const garageModels=Object.entries(world.catalog).filter(([id,vehicle])=>!vehicle.formula&&(bikes.has(id)||!["boat","moto","heli","jet"].includes(vehicle.kind)));
    for(const [key,vehicle] of garageModels){
      const option=document.createElement("option");option.value=key;option.textContent=vehicle.name;select.append(option);
    }
    const row=document.createElement("div");row.style.cssText="display:flex;gap:8px;margin-top:12px";
    const pull=document.createElement("button"),cancel=document.createElement("button");
    for(const button of [pull,cancel]){button.type="button";button.className="chip";row.append(button);}
    pull.textContent="Retirar veículo";cancel.textContent="Fechar";
    const feedback=document.createElement("output");feedback.style.cssText="display:block;margin-top:8px;min-height:18px";
    garage.append(garageTitle,select,row,feedback);document.body.append(garage);
    const bay={x:-15,z:62};
    let issued=null;
    function openGarage(){
      feedback.textContent="";world.releaseControls();
      if(!garage.open)garage.showModal();
    }
    cancel.onclick=()=>garage.close();
    garage.addEventListener("keydown",event=>{
      if(event.key==="Escape"){event.preventDefault();event.stopPropagation();garage.close();}
    });
    garage.addEventListener("close",()=>world.focusGame());
    pull.onclick=()=>{
      const key=select.value;
      const blocker=traffic.cars.some(car=>car!==issued&&Math.hypot(car.pos.x-bay.x,car.pos.z-bay.z)<4.7);
      if(blocker){feedback.textContent="A vaga de retirada está ocupada.";return;}
      if(Math.hypot(player.pos.x-bay.x,player.pos.z-bay.z)<3){feedback.textContent="Afaste-se da vaga de retirada.";return;}
      if(issued&&traffic.cars.includes(issued)&&!issued.driver&&Math.hypot(issued.pos.x-bay.x,issued.pos.z-bay.z)<4){
        traffic.removeCar(issued);
      }
      issued=traffic.addCar(key,bay.x,bay.z,0,{persistent:true,color:favoriteMap.get(key)});
      garage.close();notify(world.catalog[key].name+" está na vaga de retirada à frente da garagem.",3.1);
    };
    mapPoints.push({id:"apartamento",label:"Apartamento do Manezinho",icon:"C",x:home.x,z:home.z,color:"#80d9c8",size:6,edge:true});
    let inside=false;
    footPoints.push(
      {x:home.x-3.65,z:home.z-1.65,y:home.y,label:"Descansar na cama",use(){
        player.health=100; checkpoint(); notify("Descansou na sua cama. Vida restaurada.",2.5);
      }},
      {x:home.x+4.5,z:home.z-2.55,y:home.y,
        get label(){return !doorOpen?"Abrir a geladeira":foodIndex<food.length?"Comer · "+food[foodIndex].name:"Fechar a geladeira";},
        use(){
          if(!doorOpen){openFridge(true);return;}
          if(foodIndex>=food.length){openFridge(false);return;}
          const {name,heal,item}=food[foodIndex++];item.visible=false;
          player.health=Math.min(100,player.health+heal);
          checkpoint();notify("Pegou "+name.toLowerCase()+" na geladeira.",2.3);
        }},
      {...benchPoint,label:"Fazer supino",use(){
        workout=4.5;player.homeWorkout=true;
        move({x:home.x-4.64,y:home.y+.56,z:home.z+3.06,yaw:Math.PI});
      }},
      {x:home.x,z:home.z-2.8,y:home.y,label:"Ligar ou desligar a TV",use(){
        screen.visible=!screen.visible; notify(screen.visible?"TV ligada no Canal da Ilha.":"TV desligada.",2);
      }}
    );

    const elevators=[];
    const buildings=colliders.all.filter(b=>b.t===0&&b.tag==="bld"&&b.hx>=4&&b.hz>=4&&b.y1-b.y0>=17
      &&area(b.x,b.z,b.y0)==="Beira-Mar Norte").sort((a,b)=>b.z-a.z);
    for(const b of buildings){
      if(elevators.some(e=>Math.hypot(e.top.x-b.x,e.top.z-b.z)<50))continue;
      const candidates=[[-b.hx-1.45,0],[b.hx+1.45,0],[0,-b.hz-1.45],[0,b.hz+1.45]];
      const doors=candidates.map(([x,z])=>{
        const wx=b.x+b.c*x-b.s_*z,wz=b.z+b.s_*x+b.c*z;
        return {x:wx,z:wz,y:ground(wx,wz,b.y0+7),yaw:Math.atan2(b.x-wx,b.z-wz)};
      });
      const bottom=doors.find(p=>p.y>-.25&&!colliders.pointBlocked(p.x,p.z,p.y+1)
        &&cityGround(p.x,p.z)>.25&&world.streetLayout.clear(p.x,p.z,.4));
      if(!bottom||colliders.roofAt(b.x,b.z,b.y1+.15)<b.y1-.15)continue;
      const top={x:b.x,z:b.z,y:b.y1+.06,yaw:bottom.yaw};
      const stop={bottom,top};
      elevators.push(stop);
      for(const [point,caption] of [[bottom,"ELEVADOR · COBERTURA"],[top,"ELEVADOR · RUA"]]){
        const platform=new Mesh(box,marker);
        platform.position.set(point.x,point.y+.035,point.z);
        platform.scale.set(2.05,.07,1.95);scene.add(platform);
        title(scene,caption,point.x,point.y+2.3,point.z,3.05,.48,point.yaw);
      }
      const number=elevators.length;
      mapPoints.push({id:"elevador-"+number,label:"Elevador "+number+" · Beira-Mar Norte",
        icon:String(number),x:bottom.x,z:bottom.z,color:"#90bcfe",size:4,edge:false,arrival:7});
      footPoints.push(
        {...bottom,label:"Subir de elevador à cobertura",use(){move(top);notify("Cobertura da Beira-Mar Norte",2.3);}},
        {...top,label:"Descer de elevador à rua",use(){move(bottom);notify("Beira-Mar Norte",2.3);}}
      );
      if(elevators.length>=5)break;
    }

    const {halfX,halfZ,rx,rz,roadX}=track;
    const west=track.x-halfX, accessWidth=6.7;
    const gate={x:west+1.2,z:track.z,y:track.y,label:"Iniciar corrida no Autódromo"};
    const arena=new Group();
    arena.name="Autódromo da Ilha";
    scene.add(arena);
    const circuit=new Builder();
    const roadY=ground(roadX,track.z,50);
    const rampSteps=20, rampStep=(west-roadX)/rampSteps;
    const rampLevels=Array.from({length:rampSteps+1},(_,i)=>{
      const x=roadX+i*rampStep, straight=roadY+(track.y-roadY)*i/rampSteps;
      const highest=Math.max(...[-accessWidth,0,accessWidth].map(offset=>ground(x,track.z+offset,50)));
      return i===rampSteps?track.y:Math.max(straight,highest+.045);
    });
    const rampY=x=>{
      const sample=Math.max(0,Math.min(rampSteps,(x-roadX)/rampStep));
      const index=Math.min(rampSteps-1,Math.floor(sample));
      return rampLevels[index]+(rampLevels[index+1]-rampLevels[index])*(sample-index);
    };
    const ramp=(x,z,offset=0)=>[x,rampY(x)+offset,z];
    const paint=(a,b,c,d,color)=>circuit.quad(a,b,c,d,tint(color),[[0,0],[1,0],[1,1],[0,1]],[0,1,0]);
    for(let i=0;i<rampSteps;i++){
      const a=roadX+i*rampStep,b=a+rampStep;
      paint(ramp(a,track.z-accessWidth),ramp(a,track.z+accessWidth),ramp(b,track.z+accessWidth),ramp(b,track.z-accessWidth),0x363947);
      for(const side of [-1,1]){
        const z=track.z+side*(accessWidth-.42);
        paint(ramp(a,z-.09,.018),ramp(a,z+.09,.018),ramp(b,z+.09,.018),ramp(b,z-.09,.018),0xf0e5c6);
      }
    }
    surface({name:"acesso ao autódromo",cx:(roadX+west)/2,cz:track.z,ang:0,
      hl:(west-roadX)/2+.05,hw:accessWidth,ramp:true,h:(t,x)=>rampY(x),tol:1});
    for(const side of [-1,1]){
      placeBox(circuit,gate.x,gate.y+2.3,gate.z+side*accessWidth,.65,4.6,.43,0x183348);
    }
    placeBox(circuit,gate.x,gate.y+4.59,gate.z,.72,.82,accessWidth*2+.46,0x183348);
    title(arena,"AUTÓDROMO DA ILHA",gate.x-.39,gate.y+4.60,gate.z,12.4,.62,-Math.PI/2);
    title(arena,"AUTÓDROMO DA ILHA",gate.x+.39,gate.y+4.60,gate.z,12.4,.62,Math.PI/2);
    title(arena,"AUTÓDROMO ➜",roadX+.35,roadY+2.55,track.z+accessWidth+1.3,6,.73,-Math.PI/2);
    mapPoints.push({id:"autodromo",label:"Autódromo da Ilha",icon:"C",
      x:gate.x,z:gate.z,color:"#f4b85e",size:5,edge:true,arrival:9});
    const airport=world.airport;
    if(airport)mapPoints.push({id:"aeroporto",label:"Aeroporto Hercílio Luz · terminal",icon:"A",
      x:airport.x,z:airport.z,color:"#a6e9bf",size:5,edge:true,arrival:12});

    const origin=track;
    const loopLength=Math.PI*(3*(rx+rz)-Math.sqrt((3*rx+rz)*(rx+3*rz)));
    const trackPoint=(progress,lane=0)=>{
      const t=(progress+.5)*tau;
      return {x:origin.x+(rx+lane)*Math.cos(t),y:origin.y,z:origin.z+(rz+lane)*Math.sin(t),
        yaw:Math.atan2(-(rx+lane)*Math.sin(t),(rz+lane)*Math.cos(t))};
    };
    const at=(t,lane,y)=>{const p=trackPoint(t,lane);return [p.x,origin.y+y,p.z];};
    const strip=(a,b,low,high,height,color)=>circuit.quad(at(a,low,height),at(a,high,height),at(b,high,height),at(b,low,height),
      tint(color),[[0,0],[1,0],[1,1],[0,1]],[0,1,0]);
    placeBox(circuit,origin.x,origin.y-.42,origin.z,halfX*2,.73,halfZ*2,0x576a59);
    placeBox(circuit,west+8,origin.y-.052,origin.z,16,.034,accessWidth*2,0x363947);
    placeBox(circuit,origin.x-12,origin.y+.015,origin.z,51,.04,8.2,0x3c4048);
    for(let x=-34;x<=10;x+=4.9)placeBox(circuit,origin.x+x,origin.y+.043,origin.z-2.3,.068,.012,2.8,0xd8dedb);
    for(let i=0;i<96;i++){
      const a=i/96,b=(i+1)/96;
      strip(a,b,-8.8,8.8,-.028,0x343746);
      for(const side of [-1,1]){
        strip(a,b,side*7.5,side*8.65,-.012,i%2===0?0xf3e7d6:0xa73630);
      }
    }
    for(let i=0;i<11;i++)for(let j=0;j<2;j++){
      strip(-.0025+j*.0025,-.00005+j*.0025,-7.15+i*1.3,-5.88+i*1.3,-.006,(i+j)%2?0x212630:0xf6f2de);
    }
    for(let row=0;row<4;row++){
      placeBox(circuit,origin.x+13,origin.y+.30+row*.31,origin.z+37.5+row*1.4,57,.60,1.41,row%2?0x687d94:0x435d77);
    }
    for(const x of [-52,52])for(const z of [-39,39]){
      placeBox(circuit,origin.x+x,origin.y+3.7,origin.z+z,.21,7.4,.21,0x43525f);
      placeBox(circuit,origin.x+x,origin.y+7.24,origin.z+z,1.46,.36,.31,0x7a8390);
      placeBox(circuit,origin.x+x,origin.y+7.14,origin.z+z,.92,.12,.34,0xe8eed9);
    }
    for(const side of [-1,1]){
      const z=origin.z+side*halfZ;
      placeBox(circuit,origin.x+15,origin.y+.32,z,halfX*2-31,.64,.46,0x89939a);
      colliders.addBox(origin.x+15,z,halfX-15.5,.25,0,origin.y-.16,origin.y+.64,"guard rail");
    }
    surface({name:"Autódromo da Ilha",cx:origin.x,cz:origin.z,ang:0,hl:halfX,hw:halfZ,h:()=>origin.y,curb:true,tol:1});
    title(arena,"ARQUIBANCADA",origin.x+13,origin.y+2.2,origin.z+38.3,17,.92,Math.PI);
    for(const {label,x,z,w,h} of [
      {label:"BOXES",x:origin.x-23,z:origin.z-4.26,w:7,h:.54},
      {label:"FÓRMULA DA ILHA",x:origin.x-25,z:origin.z+4.36,w:8.4,h:.53},
    ]){
      const y=origin.y+1.07;
      placeBox(circuit,x,y,z,w+.19,h+.12,.16,0x152a39);
      for(const side of [-1,1])placeBox(circuit,x+side*(w/2-.34),origin.y+.49,z,.10,.98,.10,0x565e64);
      title(arena,label,x,y,z+.087,w,h);
      title(arena,label,x,y,z-.087,w,h,Math.PI);
    }
    draw(circuit,arena,"Pista e arquibancadas do Autódromo");

    const display=document.createElement("div");
    display.hidden=true;
    display.setAttribute("role","status");
    display.style.cssText="position:fixed;z-index:31;top:24px;left:50%;transform:translateX(-50%);background:#172434ef;border:1px solid #587386;border-radius:8px;padding:7px 13px;color:white;font:600 16px system-ui;white-space:nowrap;pointer-events:none";
    document.body.append(display);
    let race=null, practiceTime=0, formulaLoading=null, formulaReady=false, pitCar=null;
    const pit={x:origin.x-22,z:origin.z,y:origin.y,yaw:Math.PI/2};
    function servicePaddock(){
      if(!formulaLoading&&Math.hypot(player.pos.x-origin.x,player.pos.z-origin.z)<450){
        formulaLoading=window.MTAFleet.loadFormula().then(ready=>{formulaReady=ready;});
      }
      if(!formulaReady||Math.hypot(player.pos.x-origin.x,player.pos.z-origin.z)>310)return;
      if(pitCar&&traffic.cars.includes(pitCar)){
        if(!pitCar.dead||pitCar.driver)return;
        traffic.removeCar(pitCar);
      }
      if(traffic.cars.some(car=>Math.hypot(car.pos.x-pit.x,car.pos.z-pit.z)<4))return;
      pitCar=traffic.addCar(formula[0],pit.x,pit.z,pit.yaw,{color:formula[1],persistent:true});
      placeVehicle(pitCar,pit);
    }
    const practice=[];
    const favoriteMap=new Map(favorites);
    const placeVehicle=(car,p,speed=0,dt=0)=>{
      car.pos.set(p.x,p.y+.035,p.z);
      car.yaw=p.yaw;car.speed=speed;
      car.vx=Math.sin(p.yaw)*speed;car.vz=Math.cos(p.yaw)*speed;
      car.spin+=speed*dt/car.t.wr;car.onGround=true;
      car.lightsOn=world.night()>.45;
      car.sync();
    };
    function makeRival([key,color], progress, lane, rate) {
      const point=trackPoint(progress,lane);
      const car=traffic.addCar(key,point.x,point.z,point.yaw,{persistent:true,color});
      car.driver="race";
      placeVehicle(car,point);
      return {car,progress,lane,rate};
    }
    function runPractice(dt) {
      practiceTime=(practiceTime+dt*.045)%1;
      if(Math.hypot(player.pos.x-origin.x,player.pos.z-origin.z)>410){
        for(const rival of practice)traffic.removeCar(rival.car);
        practice.length=0;
        return;
      }
      if(!practice.length){
        for(const [index,entry] of favorites.slice(0,3).entries()){
          practice.push(makeRival(entry,practiceTime+index/3,index%2?2.9:-2.9,.045));
        }
      }
      if(formulaReady&&practice.length===3)practice.push(makeRival(formula,practiceTime+.5,4.9,.045));
      for(const [index,rival] of practice.entries()){
        const gap=index===3?.50:index/3;
        const point=trackPoint(practiceTime+gap,rival.lane);
        placeVehicle(rival.car,point,rival.rate*loopLength,dt);
      }
    }

    function enterRace(){
      const original=player.car;
      if(!original||original.isBoat||original.isHeli||original.isJet||original.isMoto||original.isTank){
        notify("Chegue de carro para entrar no Autódromo.",2.3);return;
      }
      if(Math.abs(original.speed)>6){notify("Reduza a velocidade na entrada do Autódromo.",2.5);return;}
      checkpoint();
      const back={x:original.pos.x,y:original.pos.y,z:original.pos.z,yaw:original.yaw};
      const wasPersistent=original.persistent;
      const start=trackPoint(-.018,2.3);
      let car=original;
      if(!original.t.formula&&!favoriteMap.has(original.key)){
        exit(true);original.persistent=true;original.trackParked=true;
        placeVehicle(original,back);
        car=traffic.addCar("ferrari_458",start.x,start.z,start.yaw,{persistent:true,color:favoriteMap.get("ferrari_458")});
        seat(car);
      }
      placeVehicle(car,start);
      player.pos.copy(car.pos);
      world.orient(start.yaw);
      for(const rival of practice)traffic.removeCar(rival.car);
      practice.length=0;
      const roster=favorites.filter(([key])=>key!==car.key);
      const opponents=Array.from({length:3},(_,index)=>{
        const pick=index===0&&roster[0]?.[0]==="ferrari_458"?0:Math.floor(Math.random()*roster.length);
        const entry=car.t.formula?formula:roster.splice(pick,1)[0];
        return makeRival(entry,-.018-Math.floor((index+1)/2)*.025,index%2?2.2:-2.8,.047+index*.003);
      });
      race={original,car,back,wasPersistent,opponents,countdown:3,step:0,elapsed:0,finished:false};
      display.hidden=false;
      notify((car.t.formula?"Fórmula da Ilha":"Autódromo da Ilha")+" · 3 voltas · E encerra a corrida",4);
      ring(trackPoint(0));
    }

    function leaveRace(returnCar){
      const run=race;
      if(!run)return;
      race=null;display.hidden=true;ring(null);
      for(const rival of run.opponents)traffic.removeCar(rival.car);
      if(run.car!==run.original){
        if(player.car===run.car)exit(true);
        if(traffic.cars.includes(run.car))traffic.removeCar(run.car);
      }
      run.original.persistent=run.wasPersistent;
      run.original.trackParked=false;
      placeVehicle(run.original,run.back);
      if(returnCar&&player.car!==run.original)seat(run.original);
      if(returnCar){player.pos.copy(run.original.pos);world.orient(run.back.yaw);checkpoint();}
    }

    function advanceRace(dt){
      const run=race;
      if(player.car!==run.car){leaveRace(false);return;}
      if(run.countdown>0){
        display.textContent="Largada em "+Math.ceil(run.countdown);
        run.countdown=Math.max(0,run.countdown-dt);
        return;
      }
      for(const rival of run.opponents){
        rival.progress+=rival.rate*dt;
        const point=trackPoint(rival.progress,rival.lane);
        placeVehicle(rival.car,point,rival.rate*loopLength,dt);
      }
      if(run.finished)return;
      run.elapsed+=dt;
      const goal=trackPoint(run.step/checkpoints);
      if(near(run.car.pos,goal,10,3)){
        run.step++;
        if(run.step>laps*checkpoints){
          run.finished=true;ring(null);
          const place=1+run.opponents.filter(other=>other.progress>=laps).length;
          const record=run.car.t.formula?"autodromoFormula":"autodromo";
          const previous=save[record];
          if(!previous||run.elapsed<previous){
            save[record]=run.elapsed;
            world.saveProfile();
          }
          display.textContent=place+"º lugar · "+run.elapsed.toFixed(1)+" s · E para voltar";
          notify("Corrida concluída.",3);
          return;
        }
        ring(trackPoint(run.step/checkpoints));
      }
      const lap=Math.min(laps,Math.floor(Math.max(0,run.step-1)/checkpoints)+1);
      const position=1+run.opponents.filter(other=>other.progress>Math.max(0,run.step-1)/checkpoints+.025).length;
      display.textContent="Volta "+lap+"/"+laps+" · "+position+"º/4 · "+run.elapsed.toFixed(1)+" s";
    }

    return {
      home:{...home,stops,poolEdge,poolStep,telescope,helipad,rooftopStart},elevators,gate,pit,trackPoint,cameraBounds,visits,
      get racing(){return !!race;},
      get locked(){return (race?.countdown??0)>0;},
      onFoot(){
        if(scopeActive)return {label:"Sair do telescópio",use:stopScope};
        if(workout>0)return {label:"Parar o supino",use:stopWorkout};
        return footPoints.find(point=>near(player.pos,point,point.range??2.3,point.rise??2));
      },
      inCar(){
        if(race)return {label:"Sair da corrida",use:()=>leaveRace(true)};
        if(near(player.pos,gate,9,3))return {...gate,use:enterRace};
      },
      update(dt){
        visits?.update(dt);
        const atHome=player.mode==="foot"&&Math.abs(player.pos.x-home.x)<6.4
          &&Math.abs(player.pos.z-home.z)<7.2&&player.pos.y>home.y-1&&player.pos.y<home.y+roof+1.5;
        if(scopeActive&&(player.mode!=="foot"||!near(player.pos,telescope,2.25,1.1)))stopScope();
        const groundFloor=atHome&&Math.abs(player.pos.y-home.y)<2;
        if(atHome&&!inside&&player.health<100){
          player.health=100;notify("Vida restaurada em casa.",2.5);checkpoint();
        }
        if(atHome&&!inside&&foodIndex>=food.length){foodIndex=0;for(const meal of food)meal.item.visible=true;}
        inside=atHome;
        if(doorOpen&&!near(player.pos,{x:fridge.x,y:home.y,z:fridge.z},3.8))openFridge(false);
        if(screen.visible&&groundFloor){
          tvTime+=dt;
          if(tvTime>=nextFrame){drawDance(pictureContext,tvTime);tvTexture.needsUpdate=true;nextFrame=tvTime+.083;}
        }
        if(workout>0){
          workout=Math.max(0,workout-dt);
          if(!workout||player.mode!=="foot"){stopWorkout();}
          else{
            bar.position.y=.12-.16*Math.cos((4.5-workout)*4.6);
            player.H.root.position.copy(player.pos);
            player.H.root.rotation.set(-Math.PI*.46,player.yaw,0,"YXZ");
            player.H.pose(dt,{mode:"down",speed:0});
          }
        }
        servicePaddock();
        if(race)advanceRace(dt);
        else runPractice(dt);
      },
    };
  }
  return Object.freeze({ mount, reserveTrack, trackReserved });
})();