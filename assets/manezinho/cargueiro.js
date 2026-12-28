/* Cargueiro tripulado da Baía Norte. */
window.MTACargueiro = (() => {
  "use strict";

  function mount(world,style,{chart,buildPier,fleet},options={}){
    const {cat=false,naval=false,scale=1,moored=false}=options;
    const name=options.name??"Cargueiro Ilha Sul",id=options.id??"cargueiro-ilha-sul";
    const mooring=options.dock??{x:-176,z:-582,yaw:Math.PI,shore:1};
    const side=Math.sign(Math.cos(mooring.yaw))*mooring.shore;
    const aboard=()=>fleet.isAboard(id),release=()=>fleet.release(id);
    const station=cat?7.45:9.1;
    const publicDock=options.cais!==null&&(!naval||moored);   // cais null: fundeado, embarque por barco ou helicóptero
    const berth=publicDock?buildPier(world,style,{z:mooring.z,start:mooring.x+mooring.shore*(station*scale+1.25),
      label:moored?"Embarque permanente · "+name:"Cais · "+name,id:"cais-"+id,shore:mooring.shore,cais:options.cais}):null;
    const {pad}=style;
    const {Group,Builder,Mesh,Material,box,cylinder,matrix,tint,scene,player,move,notify,mapPoints,makeColliders}=world;
    const {title,placeBox,draw}=style;
    const route=moored?null:chart(options.route??[[-176,-582],[-176,-657],[-196,-877],[-253,-1129],[-421,-1399],[-665,-1330],
      [-644,-1100],[-553,-858],[-477,-674],[-391,-511],[-342,-384],[-304,-323],[-231,-398],[-176,-504]]);
    const ship=new Group(),body=new Builder(),glass=new Builder(),solid=makeColliders(),points=[];
    const deck=cat?2.58:4.6,bridge=cat?5.75:8.05,hold=1.65,padY=bridge+3.19;
    const grey=0xbabeb6,blue=0x324656,charcoal=0x333b3f,white=0xe9e8df,rust=0x81483a;
    ship.name=name;ship.scale.set(scale,1,scale);scene.add(ship);
    let x=mooring.x,z=mooring.z,y=0,yaw=mooring.yaw,c=Math.cos(yaw),s=Math.sin(yaw),time=0,waiting=naval?12:90,travel=0,index=0,sailing=false;
    const hit={},mapShip={id,label:moored?name+" · atracado":name,icon:naval?"P":"N",x,z,color:"#d4bd83",size:4,arrival:10};
    mapPoints.push(mapShip);

    function piece(lx,ly,lz,w,h,d,col){placeBox(body,lx,ly,lz,w,h,d,col);}
    function block(lx,ly,lz,w,h,d,col){
      piece(lx,ly,lz,w,h,d,col);solid.addBox(lx,lz,w/2,d/2,0,ly-h/2,ly+h/2,"cargueiro");
    }
    function pane(lx,ly,lz,w,h,d){
      glass.add(box,matrix(lx,ly,lz,0,w,h,d),tint(0x75aebf));
      solid.addBox(lx,lz,w/2,d/2,0,ly-h/2,ly+h/2,"vidro do passadiço");
    }
    function local(wx,wz){const dx=wx-x,dz=wz-z;return {x:(c*dx-s*dz)/scale,z:(s*dx+c*dz)/scale};}
    function point(lx,ly,lz,heading=0){return {x:x+scale*(c*lx+s*lz),y:y+ly,z:z+scale*(-s*lx+c*lz),yaw:yaw+heading};}
    function label(text,lx,ly,lz,w=3,direction=0){title(ship,text,lx,ly,lz,w,.45,direction);}
    const moveTo=(lx,ly,lz,heading=0)=>move(point(lx,ly,lz,heading));
    const action=(lx,ly,lz,label,use,range=1.45)=>points.push({x:lx,y:ly,z:lz,label,use,range});

    if(cat){
      const palette=[0xede9db,0x287f87,0x254953];
      for(const sign of [-1,1]){
        const hullX=sign*4.87;
        const stations=[[-20,1.02],[-15,2.48],[11,2.44],[17,1.41],[21,.04]];
        for(let i=0;i<stations.length-1;i++)for(const face of [-1,1]){
          const [a,w]=stations[i],[b,d]=stations[i+1];
          const A=[hullX+face*w*.7,-1.67,a],B=[hullX+face*d*.7,-1.67,b];
          const C=[hullX+face*d,deck,b],D=[hullX+face*w,deck,a];
          if(face>0){body.tri(A,C,B,tint(palette[1]));body.tri(A,D,C,tint(palette[0]));}
          else{body.tri(A,B,C,tint(palette[1]));body.tri(A,C,D,tint(palette[0]));}
        }
        block(sign*7.48,deck+.54,0,.12,1.08,36,grey);
        piece(sign*7.48,deck+1.10,0,.18,.11,36,palette[2]);
        label(name.toUpperCase(),sign*7.30,deck-.47,4,7.9,sign*Math.PI/2);
        piece(sign*4.55,deck-.37,-17.1,3.25,.39,4.15,white);
        pane(sign*5.50,deck+1.59,0,.14,2.20,22.0);
        for(let z=-10.6;z<=10.6;z+=2.92)piece(sign*5.52,deck+1.60,z,.21,2.95,.18,white);
        block(sign*6.37,bridge+.48,-.5,.13,.96,30.7,white);
        for(let i=0;i<6;i++){
          const z=-8.85+i*3.53;
          for(const offset of [0,1.2]){
            const x=sign*(2.8+offset);
            piece(x,deck+.43,z,.91,.13,.75,palette[1]);
            piece(x,deck+.86,z-.35,.91,.82,.11,palette[2]);
            solid.addBox(x,z,.45,.45,0,deck,deck+1.25,"poltrona");
          }
        }
      }
      piece(0,deck-.17,0,15.12,.34,36.3,white);
      piece(0,deck-.19,17.1,12.15,.32,3.82,white);
      piece(0,bridge-.18,-.3,13.08,.36,32.02,white);
      for(const dir of [-1,1]){
        const z=dir*11.02;
        for(const s of [-1,1])pane(s*3.45,deck+1.49,z,3.94,2.30,.14);
        block(0,bridge+.46,dir*15.86,12.70,.92,.11,grey);
      }
      for(let i=0;i<5;i++)piece(0,deck+2.98,-8.2+i*4.3,2.05,.10,.22,0xffe4b5);
      block(0,deck+.48,-14.2,3.75,.96,1.04,0xae8b68);
      label("SALÃO PANORÂMICO",0,deck+2.87,-10.70,4.8,Math.PI);
      label("SOLÁRIO",0,bridge+1.49,-12.84,3.0,0);
      for(const sign of [-1,1])for(let z=-12;z<12;z+=4.28){
        piece(sign*4.12,bridge+.27,z,.94,.13,1.54,0xccb897);
        piece(sign*4.12,bridge+.43,z-.59,.94,.41,.19,0xe1d3b7);
      }
      action(-1.43,deck,-12.64,"Subir ao solário",()=>moveTo(0,bridge,-11.65));
      action(0,bridge,-13.2,"Descer ao salão",()=>moveTo(0,deck,-11.68));
      action(0,deck,-12.71,"Consultar horários da travessia",()=>notify(moored?"Embarque permanente "+(options.local??"na Beira-Mar Norte")+".":name+" · Travessia em circuito pela baía.",3));
    }else{
    const profile=[[-41,1.25],[-38,5.7],[-31,8.95],[17,9.32],[30,7.8],[38,4.64],[43,.15]];
    const bands=[[-3.92,.45],[-.63,.88],[.43,.96],[4.6,1]];
    for(const side of [-1,1])for(let i=0;i<profile.length-1;i++)for(let j=0;j<bands.length-1;j++){
      const vertex=(a,b)=>[side*profile[a][1]*bands[b][1],bands[b][0]+(a>4?(a-4)*.15:0),profile[a][0]];
      const a=vertex(i,j),b=vertex(i+1,j),d=vertex(i,j+1),e=vertex(i+1,j+1);
      const color=tint((naval?[0x374048,0x4c5a60,0x696f73]:[0x62312d,rust,blue])[j]);
      if(side>0){body.tri(a,e,b,color);body.tri(a,d,e,color);}
      else{body.tri(a,b,e,color);body.tri(a,e,d,color);}
    }
    piece(0,deck-.20,0,16.3,.40,64.3,charcoal);piece(0,deck-.18,35,9.4,.34,6.6,charcoal);
    for(const side of [-1,1]){
      block(side*8.06,deck+.54,2,.16,1.08,59,grey);
      piece(side*8.06,deck+1.09,2,.23,.11,59,white);
      for(let i=-28;i<30;i+=3.05)piece(side*7.36,deck+.018,i,.08,.037,2.85,0xe3b951);
      label(name.toUpperCase(),side*9.16,3.53,5,6.8,side*Math.PI/2);
    }
    for(const at of [-31.8,31.8])block(0,deck+.57,at,16,.1+1.02,.16,grey);
    const containerColors=[0xb2513c,0x4e6a86,0x628478,0xb39452,0x745d70];
    if(!naval)for(const side of [-1,1])for(let i=0;i<5;i++){
      const at=-11+i*7.3;
      for(let stack=0;stack<(i%3===0?2:1);stack++){
        const h=deck+1.175+stack*2.36,color=containerColors[(i+stack+(side>0?2:0))%containerColors.length];
        block(side*4.58,h,at,3.1,2.34,6.38,color);
        for(const face of [-1,1])for(let rail=0;rail<21;rail++)
          piece(side*4.58+face*1.554,h,at-3.03+rail*.298,.078,2.23,.066,color===0xb2513c?0x944634:color);
        for(const bar of [-1,1])piece(side*4.58+bar*.76,h,at+3.205,.065,2.14,.055,grey);
        piece(side*4.58,h-.2,at+3.23,.64,.065,.042,grey);
      }
    }
    // Guindaste de bordo, passadiço envidraçado e alojamento da tripulação.
    if(!naval){
    block(0,deck+1.61,-4.1,.89,3.22,1.10,0xc49448);
    piece(0,deck+5.8,-4.1,.54,5.5,.84,0xc49448);
    placeBox(body,0,deck+6.8,2.1,.49,.59,13.3,0xc49448,0,-.18);
    piece(0,deck+4.46,8.28,.054,4.2,.054,0x272e2d);
    piece(0,deck+2.50,8.28,.34,.46,.35,0x55534b);
    }else{
      const gun=new Group(),gunParts=new Builder(),paint=0x626c70;
      gun.position.set(0,deck,22);ship.add(gun);
      gunParts.add(cylinder,matrix(0,.34,0,0,3.91,.52,3.91),tint(0x3c4a4e));
      placeBox(gunParts,0,.78,-.23,3.86,.91,2.9,paint);
      placeBox(gunParts,0,1.27,-.42,2.79,.18,2.31,0x7d888b);
      gunParts.add(cylinder,matrix(0,.83,3.0,0,.30,5.26,.30,Math.PI/2),tint(0x485156));
      gunParts.add(cylinder,matrix(0,.83,5.57,0,.48,.42,.48,Math.PI/2),tint(0x323d40));
      draw(gunParts,gun,"Canhão naval de convés");
      const turretBase=0x46515a;
      block(0,deck+.33,22,4.2,.66,4.2,turretBase);
      for(const sg of [-1,1]){
        piece(sg*8.66,2.32,5.0,.14,.31,42.5,0x7a8688);
        piece(sg*5.7,deck+3.03,-11.5,.36,3.32,.34,0x738085);
        piece(sg*5.7,deck+4.62,-11.5,2.18,.18,.41,0xb5bab6);
        block(sg*4.2,deck+.78,4,2.8,1.56,5.2,paint);
        for(let j=0;j<4;j++)piece(sg*4.2,deck+1.58,2.2+j*.95,2.6,.082,.11,0x374348);
        piece(sg*5.7,deck+.81,-6.5,1.52,1.64,4.6,0x616d6d);
      }
      action(0,deck,18,"Canhão naval · disparar",()=>{
        if(time<(gun.userData.ready??0))return;
        gun.userData.ready=time+2.2;
        world.navalGun(point(0,deck+.86,27.9),yaw);
      });
      label("CONVÉS DE PATRULHA",0,deck+2.2,-15.7,4.3);
    }
    const aft=-24.2;
    piece(0,bridge-.17,aft,14.2,.33,13.09,white);
    piece(0,bridge+3.04,aft,14.38,.21,13.2,white);
    block(0,deck+1.61,-30.45,14,3.22,.17,white);
    for(const side of [-1,1]){
      block(side*6.95,deck+1.61,aft,.18,3.22,12.6,white);
      block(side*3.98,deck+1.61,-18.0,5.9,3.22,.18,white);
      block(side*7.03,bridge+.52,aft,.16,1.04,12.85,white);
      pane(side*7.03,bridge+1.95,aft,.13,1.82,12.85);
    }
    block(0,bridge+.46,-17.69,14.04,.92,.18,white);
    pane(0,bridge+1.89,-17.69,13.96,1.88,.12);
    block(0,bridge+1.48,-30.58,14.03,2.96,.18,white);
    for(const side of [-1,1])for(let i=0;i<3;i++){
      const at=-22-i*2.5;
      block(side*4.8,deck+.38,at,3.1,.76,1.18,0x6e7571);
      piece(side*4.8,deck+.78,at,3.03,.12,1.11,0xc3b899);
    }
    block(0,bridge+.52,-19.22,7.72,1.04,1.04,charcoal);
    for(let i=0;i<7;i++)piece(-3.24+i*1.08,bridge+1.09,-19.38,.54,.11,.46,0x89ab94);
    piece(-4.9,bridge+4.02,-14,1.97,2.13,2.28,naval?grey:rust);
    piece(-4.9,bridge+5.08,-14,2.05,.31,2.40,charcoal);
    piece(0,bridge+4.6,-14,.16,4.82,.16,grey);piece(0,bridge+6.12,-14,3.86,.17,.17,grey);
    pad(ship,0,padY,-24.2,13.62,12.4);
    action(3.37,bridge,-25.0,"Subir ao heliponto",()=>moveTo(4.81,padY,-27.6));
    action(4.81,padY,-27.6,"Descer ao passadiço",()=>moveTo(2.15,bridge,-25.0));
    label("PASSADIÇO",4.88,padY+1.05,-29.40,2.48,0);

    // A escotilha leva ao porão, com carga presa e corredor de inspeção.
    piece(0,hold-.10,9,13.92,.21,35.7,0x4f5b58);
    for(const side of [-1,1]){
      block(side*6.97,hold+1.36,9,.16,2.73,35.6,grey);
      for(const at of [-3,3,9,15,21]){
        block(side*4.06,hold+.61,at,2.27,1.22,1.78,0xa98d57);
        piece(side*4.06,hold+1.23,at,2.36,.065,1.83,0x5d6445);
      }
    }
    for(const at of [-8.86,26.88])block(0,hold+1.36,at,13.86,2.72,.18,grey);
    piece(0,deck+.055,25.8,2.45,.11,2.28,0xb39442);
    label("PORÃO DE CARGA",0,deck+1.48,26.9,2.90,Math.PI);
    label("TRIPULAÇÃO / COMANDO",0,deck+2.58,-17.76,4.2);
    action(0,deck,24.50,"Descer ao porão de carga",()=>moveTo(0,hold,24.2,Math.PI));
    action(0,hold,24.70,"Voltar ao convés de carga",()=>moveTo(0,deck,23.10,Math.PI));
    action(-1.55,deck,-25.45,"Subir ao passadiço",()=>moveTo(0,bridge,-23.4,0));
    action(0,bridge,-25.5,"Descer ao alojamento da tripulação",()=>moveTo(0,deck,-24.1,0));
    action(0,bridge,-20.53,"Consultar a rota · "+name,()=>notify(moored?"Embarque permanente "+(options.local??"na Beira-Mar Norte")+".":sailing?name+" · em navegação.":name+" · operações no cais.",3));
    }
    action(side*(cat?6.77:7.51),deck,0,"Desembarcar · "+name,()=>{
      release();
      if(berth){move({...berth,yaw:mooring.shore*Math.PI/2});notify(sailing?"A lancha de serviço levou você ao cais.":"Desembarcou no cais.",3);}
      else {const spot=point(side*12,-.55,1);move(spot);player.mode="swim";notify("Desembarcou na água.",2.5);}
    },1.65);
    label("DESEMBARQUE",side*(cat?7.25:7.97),deck+1.69,0,3.15,-side*Math.PI/2);
    for(const sign of [-1,1]){
      for(const rail of [-1,1])piece(sign*(station+.17),deck*.51,rail*.43,.071,deck*.88,.069,0xddaa59);
      for(let i=0;i<Math.floor(deck/.33);i++)piece(sign*(station+.17),.34+i*.32,0,.12,.07,.92,0xdfab53);
      label("ESCADA DE EMBARQUE",sign*(station+.20),deck-.22,0,3.55,sign*Math.PI/2);
    }

    draw(body,ship,"Casco, contêineres e interiores do Ilha Sul");
    const windows=new Mesh(glass.build(),new Material({vertexColors:true,transparent:true,opacity:.38,depthWrite:false,roughness:.26,side:2}));
    ship.add(windows);
    let ramp=null;
    if(berth){
      ramp=new Mesh(box,new Material({color:0xaaa48c,roughness:.75}));
      ramp.position.set(berth.start-mooring.shore,(berth.y+deck)/2-.12,berth.z);ramp.scale.set(5.9,.17,1.9);
      ramp.rotation.z=mooring.shore*Math.atan2(berth.y-deck,5.9);scene.add(ramp);
    }

    function board(approach=side){
      if(!fleet.board(id))return;
      moveTo(approach*(cat?6.65:7.28),deck,0,-approach*Math.PI/2);notify("A bordo · "+name,3.1);
    }
    function onFoot(){
      if(!aboard())return berth&&Math.abs(player.pos.y-berth.y)<1.05&&Math.min(Math.hypot(player.pos.x-berth.x,player.pos.z-berth.z),
        Math.hypot(player.pos.x-berth.start-mooring.shore,player.pos.z-berth.z))<2.70?
        {label:sailing?"Pegar a lancha de serviço · "+name:"Embarcar · "+name,use:board}:null;
      const p=local(player.pos.x,player.pos.z);
      return points.filter(a=>Math.abs(player.pos.y-y-a.y)<.92&&Math.hypot(p.x-a.x,p.z-a.z)<a.range)
        .sort((a,b)=>Math.hypot(p.x-a.x,p.z-a.z)-Math.hypot(p.x-b.x,p.z-b.z))[0];
    }
    function fromBoat(){
      const p=local(player.pos.x,player.pos.z),u=Math.abs(p.x);
      return u>station-.48&&u<station+9.5&&Math.abs(p.z)<10&&player.pos.y<2.30?{label:"Subir pela escada · "+name,use:()=>board(Math.sign(p.x))}:null;
    }
    function helipad(px,pz,limit){
      if(cat)return null;
      const p=local(px,pz),height=y+padY;
      return Math.abs(p.x)<6.7&&Math.abs(p.z+24.2)<6.1&&height<=limit?height:null;
    }
    function helipadExit(){moveTo(4.81,padY,-27.6);}
    function floorAt(wx,wz,ceiling){
      const p=local(wx,wz),limit=ceiling-y+.18;
      const roof=helipad(wx,wz,ceiling+.18);if(roof!==null)return roof;
      if(cat){
        if(limit>bridge&&Math.abs(p.x)<6.48&&Math.abs(p.z+.3)<15.9)return y+bridge;
        return limit>deck&&Math.abs(p.x)<7.5&&Math.abs(p.z)<18.15?y+deck:-Infinity;
      }
      if(limit>bridge&&Math.abs(p.x)<7.02&&p.z>-30.52&&p.z<-17.65)return y+bridge;
      if(limit>deck&&Math.abs(p.x)<8.1&&Math.abs(p.z)<32)return y+deck;
      if(limit>hold&&Math.abs(p.x)<6.98&&p.z>-8.90&&p.z<26.90)return y+hold;
      return -Infinity;
    }
    function resolve(wx,wz,radius,foot,height){
      const p=local(wx,wz),result=solid.resolve(p.x,p.z,radius,foot-y,height,hit);
      return result.hit?point(result.x,foot-y,result.z):null;
    }
    function blocked(wx,wz,wy){const p=local(wx,wz);return solid.pointBlocked(p.x,p.z,wy-y);}
    function cameraBounds(pos){
      const p=local(pos.x,pos.z),ly=pos.y-y;
      if(cat)return ly<bridge-.25&&Math.abs(p.x)<5.53&&Math.abs(p.z)<11.2?{floor:y+deck,ceiling:y+bridge-.35}:null;
      if(ly>padY-.26)return null;
      if(ly<deck-.2)return {floor:y+hold,ceiling:y+deck-.20};
      if(Math.abs(p.x)>=7||p.z>-17.68||p.z<-30.6)return null;
      return ly<bridge-.3?{floor:y+deck,ceiling:y+bridge-.17}:{floor:y+bridge,ceiling:y+bridge+3.03};
    }
    function update(dt){
      time+=dt;
      if(aboard()){
        const p=local(player.pos.x,player.pos.z);
        if(player.mode!=="foot"||player.pos.y<.9||Math.abs(p.x)>13||Math.abs(p.z)>(cat?24:42))release();
      }
      if(!moored&&!sailing&&(waiting-=dt)<=0){sailing=true;travel=0;index=0;}
      let nx=mooring.x,nz=mooring.z,heading=mooring.yaw;
      const nextY=Math.sin(time*.47)*(sailing?.075:.029);
      if(sailing){
        travel+=fleet.cruiseSpeed(cat?2.4:2.20,travel,route.length)*dt;
        if(travel>=route.length){sailing=false;waiting=90;}
        else{
          while(index<route.points.length-2&&route.points[index+1].distance<travel)index++;
          const a=route.points[index],b=route.points[index+1],t=(travel-a.distance)/(b.distance-a.distance);
          nx=a.x+(b.x-a.x)*t;nz=a.z+(b.z-a.z)*t;heading=Math.atan2(b.x-a.x,b.z-a.z);
        }
      }
      const delta=Math.atan2(Math.sin(heading-yaw),Math.cos(heading-yaw))*Math.min(1,dt*3.8);
      const carried=aboard()?local(player.pos.x,player.pos.z):null,py=player.pos.y-y;
      x=nx;z=nz;y=nextY;yaw+=delta;c=Math.cos(yaw);s=Math.sin(yaw);
      if(carried){
        const p=point(carried.x,py,carried.z),vx=player.vel.x,vz=player.vel.z;
        player.pos.set(p.x,p.y,p.z);player.yaw+=delta;world.rotateView(delta);
        player.vel.x=vx*Math.cos(delta)+vz*Math.sin(delta);player.vel.z=vz*Math.cos(delta)-vx*Math.sin(delta);
      }
      ship.position.set(x,y,z);ship.rotation.y=yaw;ship.visible=!!carried||Math.hypot(player.pos.x-x,player.pos.z-z)<1500;
      mapShip.x=x;mapShip.z=z;if(ramp)ramp.visible=!sailing;
      people.update(dt,!!carried||Math.hypot(player.pos.x-x,player.pos.z-z)<64);
      const car=player.car;
      if(car?.isBoat&&car.pos.y<2.3){
        const p=local(car.pos.x,car.pos.z),width=station+car.t.Wd*.53/scale;
        if(Math.abs(p.z)<(cat?18:35)&&Math.abs(p.x)<width){
          const corrected=point(Math.sign(p.x||1)*width,car.pos.y-y,p.z);
          car.pos.x=corrected.x;car.pos.z=corrected.z;car.vx*=.30;car.vz*=.30;car.sync();
        }
      }
    }
    const people=fleet.people(ship,cat?[[.9,deck,-6.2,0,2.6],[-1.0,deck,5.5,0,2.8],[-1.18,bridge,4.6,0,3.6],
      [1.7,bridge,-3.6,0,2.7],[5.5,deck,-13.4,1.38,0]]:[[.75,deck,-1.8,0,2.5],[-.6,deck,11.5,3,3.1],
      [6.48,deck,-7.9,0,3.55],[5.3,bridge,-22,2,2.0],[-4.2,hold,17.2,0,1.4],[6.47,padY,-29.78,-1.65,0]]);
    update(0);
    return {id,name,onFoot,fromBoat,floorAt,resolve,blocked,cameraBounds,update,helipad,helipadExit,berth,deck:ship,
      moored,hull:{w:(cat?6.9:8.15)*scale,l:(cat?16.5:35)*scale},get sailing(){return sailing;},get docked(){return !!berth&&!sailing;}};
  }
  return Object.freeze({mount});
})();
