/* Sobrados e edifícios residenciais com interiores no próprio mapa. */
window.MTAMoradias = (() => {
  "use strict";

  const cars = [
    ["ferrari_458",0xad151c], ["muscle_coupe",0xe46624], ["grand_tourer",0x6e2439],
    ["vinish_sport_sedan",0x858d97], ["vinish_supercar",0xf3c329],
  ];
  const bikes = [["sport-motorcycle",0xc83839],["street-motorcycle",0x415c67],["cafe-racer-motorcycle",0xab7c4b]];
  const parkingFleet = [...cars,...bikes];
  function parkingModel(index) {
    return index%6===0 ? bikes[Math.floor(index/6)%bikes.length] : cars[index%cars.length];
  }
  const colors = [0xf2e9da, 0xe7eeed, 0xeacdb8, 0xd8e0dd];
  const grid = new Map();
  const cellSize = 96;
  const key = (x, z) => `${x},${z}`;

  function nearby(position, radius) {
    const result = [];
    for (let x = Math.floor((position.x-radius)/cellSize); x <= Math.floor((position.x+radius)/cellSize); x++) {
      for (let z = Math.floor((position.z-radius)/cellSize); z <= Math.floor((position.z+radius)/cellSize); z++) {
        result.push(...(grid.get(key(x,z)) ?? []));
      }
    }
    return result;
  }

  function add(config, {box, colliders, surface, ground}) {
    const {x,z,y,yaw,w,d,floors,variant=0,bottom=y-.55} = config;
    const W=w/2, D=d/2, c=Math.cos(yaw), s=Math.sin(yaw), height=3.05;
    const name=config.name ?? (floors>3 ? "Edifício residencial" : "Casa da Ilha");
    const wall=colors[variant%colors.length], frame=0x354952, glass=0x678b9a;
    const slab=0xd2c6b6, deck=0xcab69a, paving=0x777d7e;
    const left=-W+.30, right=left+2.52, rear=-D+.42, end=rear+3.88;
    const cameraBoxes=[];
    const point=(lx,lz,level=0)=>({x:x+lx*c+lz*s,y:y+level,z:z-lx*s+lz*c});

    function solid(lx,ly,lz,width,h,depth,color,tag="parede residencial") {
      box(lx,ly,lz,width,h,depth,color);
      const p=point(lx,lz,ly);
      colliders.addBox(p.x,p.z,width/2,depth/2,-yaw,p.y-h/2,p.y+h/2,tag);
      cameraBoxes.push([lx,ly,lz,width/2,h/2,depth/2]);
    }

    function plane(lx,lz,width,depth,level,color,thickness=.16) {
      if(width<=0||depth<=0)return;
      if(thickness>0)box(lx,level-thickness/2,lz,width,thickness,depth,color);
      const p=point(lx,lz,level);
      surface({name,cx:p.x,cz:p.z,ang:-yaw,hl:width/2,hw:depth/2,h:()=>p.y,tol:.42});
    }

    function floorRect(x0,x1,z0,z1,level,color) {
      plane((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,level,color);
    }

    function opening(lx,width,lz,level,wallWidth,color) {
      for(const side of [-1,1]){
        const span=side<0?lx-width/2+wallWidth/2:wallWidth/2-lx-width/2;
        solid(lx+side*(width+span)/2,level+height/2,lz,span,height,.24,color);
      }
      solid(lx,level+(height+2.36)/2,lz,width,height-2.36,.24,color);
      for(const side of [-1,1])box(lx+side*(width/2+.035),level+1.18,lz+.14,.10,2.36,.07,frame);
      box(lx,level+2.36,lz+.15,width+.15,.09,.08,frame);
    }

    const foundation=y-bottom;
    if(foundation>.01)box(0,-foundation/2,0,w,foundation,d,0x9f9a90);
    plane(0,0,w,d,0,slab);
    for(let f=0;f<floors;f++){
      const level=f*height;
      if(f>0){
        floorRect(right,W,-D,D,level,slab);
        floorRect(-W,right,end,D,level,slab);
      }
      for(const side of [-1,1]){
        solid(side*(W-.12),level+height/2,0,.24,height,d,wall);
        box(side*(W-.11),level+1.75,D*.03,.254,1.02,Math.min(1.45,D*.65),glass);
      }
      solid(0,level+height/2,-D+.12,w,height,.24,wall);
      opening(0,f===0?1.64:1.92,D-.12,level,w,wall);
      box(0,level+.13,D+.035,w+.25,.25,.12,deck);
      for(const side of [-1,1]){
        const wx=side*W*.60, windowWidth=Math.min(2.45,W*.52);
        box(wx,level+1.66,D+.025,windowWidth+.15,1.26,.10,frame);
        box(wx,level+1.66,D+.085,windowWidth,1.12,.025,glass);
        box(wx,level+1.66,D+.106,.055,1.16,.03,frame);
      }
      if(f||config.access){
        plane(0,D+.67,w,1.56,level,deck);
        solid(0,level+.50,D+1.40,w,.95,.075,glass,"guarda-corpo");
        box(0,level+1,D+1.4,w,.075,.1,frame);
        for(const side of [-1,1])solid(side*(W-.07),level+.49,D+.69,.085,.97,1.39,frame,"guarda-corpo");
        if(f)solid(right,level+.50,(rear+end)/2,.09,.98,end-rear,frame,"guarda-corpo");
      }
      if(f<2){
        const fx=W*.51;
        solid(fx,level+.23,-D*.48,1.92,.46,1.22,0x85806f,"móvel");
        box(fx,level+.53,-D*.48,1.86,.16,1.14,variant%2?0x6e969c:0xb07760);
        box(fx,level+.70,-D*.48-.47,1.86,.25,.24,0xe6dbca);
        solid(W*.70,level+.45,D*.28,.76,.90,1.15,0x9e7657,"móvel");
        box(W*.70,level+.92,D*.28,.88,.08,1.28,0xeadac1);
      }

      const half=(left+right)/2, landing=rear+1.11, run=end-landing;
      const count=8, going=run/count, rise=height/(count*2);
      for(let i=0;i<count;i++){
        const high=level+(i+1)*rise;
        const low=level+height/2+(i+1)*rise;
        plane(half+.63,end-(i+.5)*going,1.24,going+.014,high,deck,.20);
        plane(half-.63,landing+(i+.5)*going,1.24,going+.014,low,deck,.20);
      }
      plane(half,(rear+landing)/2,right-left,landing-rear,level+height/2,deck,.22);
      solid(half,level+.88,(landing+end)/2,.045,.11,run,frame,"corrimão");
    }

    const roof=floors*height;
    floorRect(-W,right,end,D,roof,deck);
    if(config.pool!==false){
      const px0=Math.max(right+.48,-W*.31), px1=W-.53, pz0=-D+.56, pz1=Math.min(D-.85,pz0+2.10);
      floorRect(right,px0,-D,D,roof,deck);
      floorRect(px1,W,-D,D,roof,deck);
      floorRect(px0,px1,-D,pz0,roof,deck);
      floorRect(px0,px1,pz1,D,roof,deck);
      const px=(px0+px1)/2,pz=(pz0+pz1)/2;
      plane(px,pz,px1-px0,pz1-pz0,roof-.36,0x187d98);
      box(px,roof-.23,pz,px1-px0-.05,.04,pz1-pz0-.05,0x54b5c9);
      for(const side of [-1,1])box(side<0?px0:px1,roof-.15,pz,.12,.32,pz1-pz0,0x8ec3cc);
      for(const side of [-1,1])box(px,roof-.15,side<0?pz0:pz1,px1-px0,.32,.12,0x8ec3cc);
    }else floorRect(right,W,-D,D,roof,deck);
    for(const side of [-1,1]){
      solid(side*(W-.08),roof+.48,0,.16,.96,d,frame,"guarda-corpo");
      solid(0,roof+.48,side*(D-.08),w,.96,.16,frame,"guarda-corpo");
    }
    solid(right,roof+.48,(rear+end)/2,.09,.96,end-rear,frame,"guarda-corpo");

    const rampLength=config.entryLength??2.1;
    const entry=point(0,D+rampLength), ramp=point(0,D+rampLength/2);
    const outerY=Math.min(y,ground(entry.x,entry.z,y+.1)+.05);
    if(!config.access){
      surface({name,cx:ramp.x,cz:ramp.z,ang:-yaw,hl:1.02,hw:rampLength/2,tol:.49,ramp:true,
        h:(_,gx,gz)=>y+(outerY-y)*Math.max(0,Math.min(1,((gx-x)*s+(gz-z)*c-D)/rampLength))});
      for(let i=0;i<5;i++){
        const fraction=(i+.5)/5;
        box(0,(outerY-y)*fraction-.065,D+fraction*rampLength,2.04,.13,rampLength/5+.01,deck);
      }
    }

    let parked;
    if(config.parking!==false){
      const bayX=config.bayX??0, bayZ=config.bayZ??D+3.04, bay=point(bayX,bayZ);
      const bayY=ground(bay.x,bay.z,y+.15);
      box(bayX,bayY-y+.018,bayZ,5.38,.065,2.58,paving);
      for(const side of [-1,1])box(bayX,bayY-y+.061,bayZ+side*1.24,5.28,.025,.075,0xeae4d4);
      const [key,color]=parkingModel(Math.floor(variant/3));
      parked={...bay,y:bayY,yaw:yaw+Math.PI/2,key,color,near:108,residential:true,v:null};
    }
    const home={name,x,z,parked,aboveShop:Boolean(config.access),inside:{...point(0,D-1.15),yaw:yaw+Math.PI},
      outside:config.access??{...point(0,D+1.27),y:y+(outerY-y)*Math.min(1,1.27/rampLength),yaw},
      camera(position){
        const dx=position.x-x,dz=position.z-z, lx=dx*c-dz*s,lz=dx*s+dz*c;
        const level=position.y-y;
        if(Math.abs(lx)>W||Math.abs(lz)>D-.08||level<-.22||level>=roof-.48)return null;
        const stairs=lx<right&&lz<end;
        const floor=stairs?ground(position.x,position.z,position.y+.15):y+Math.max(0,Math.floor((level+.13)/height))*height;
        if(!stairs&&Math.abs(position.y-floor)>2.70)return null;
        return {floor,ceiling:floor+height-.20,stairs,trace(eye,forward,distance){
          return window.MTAArchitecture.traceCamera(cameraBoxes,
            {x:(eye.x-x)*c-(eye.z-z)*s,y:eye.y-y,z:(eye.x-x)*s+(eye.z-z)*c},
            {x:forward.x*c-forward.z*s,y:forward.y,z:forward.x*s+forward.z*c},distance);
        }};
      }};
    const cell=key(Math.floor(x/cellSize),Math.floor(z/cellSize));
    if(!grid.has(cell))grid.set(cell,[]);
    grid.get(cell).push(home);
    return home;
  }

  function interaction(position, move) {
    for(const home of nearby(position,22)){
      const options=[[home.outside,home.inside,home.aboveShop?"Subir aos apartamentos":"Entrar"],
        [home.inside,home.outside,home.aboveShop?"Descer ao térreo":"Sair"]];
      if(home.mezzanine)options.push([home.mezzanine,home.inside,"Subir aos apartamentos"]);
      for(const [from,to,verb] of options){
        if(Math.hypot(position.x-from.x,position.z-from.z)<1.05&&Math.abs(position.y-from.y)<.75)
          return {label:`${verb} · ${home.name}`,use:()=>move(to)};
      }
    }
  }

  function camera(position) {
    for(const home of nearby(position,22)){
      const bounds=home.camera(position);
      if(bounds)return bounds;
    }
  }

  return Object.freeze({add,nearby,interaction,camera,parkingFleet,parkingModel});
})();
