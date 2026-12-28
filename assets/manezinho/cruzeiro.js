/* Floripa Atlântico. O convés, os corredores e as cabines acompanham o casco. */
window.MTACruzeiro = (() => {
  "use strict";

  const defaultDock={x:-119,z:-472,yaw:Math.PI};
  const routes={
    baia:[[-119,-472],[-119,-540],[-153,-758],[-229,-1000],[-380,-1250],[-610,-1260],
      [-588,-1000],[-489,-781],[-393,-575],[-304,-375],[-275,-278],[-218,-244],[-158,-294],[-119,-395]],
    oceano:[[-119,-472],[-119,-540],[-160,-790],[-251,-1150],[-150,-1590],[320,-1720],
      [906,-1700],[1250,-1600],[1274,-1090],[1245,-430],[1258,290],[1290,1045],[1150,1570],
      [784,1650],[395,1630],[53,1535],[-183,1310],[-230,1040],[-299,850],[-331,1030],
      [-275,1377],[-102,1570],[316,1665],[950,1690],[1330,1560],[1340,930],[1350,80],
      [1350,-800],[1350,-1630],[1090,-1755],[273,-1765],[-340,-1640],[-560,-1270],
      [-491,-788],[-322,-456],[-277,-285],[-200,-250],[-125,-359],[-119,-420]],
  };
  const levels=[5.5,9.45,13.4,17.35];
  const names=["Galeria e recepção","Suítes e varandas","Teatro e restaurante","Piscinas e mirante"];
  const white=0xf0eee7,navy=0x182d45,teak=0x987557,trim=0xcbad7e,wall=0xe4dcca,dark=0x263843;
  const length=112,beam=22;

  function chart(points){
    const result=[];
    let distance=0;
    for(let i=0;i<points.length;i++){
      const a=points[(i+points.length-1)%points.length],b=points[i];
      const c=points[(i+1)%points.length],d=points[(i+2)%points.length];
      for(let j=0;j<16;j++){
        const t=j/16,t2=t*t,t3=t2*t;
        const axis=k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t2+(-a[k]+3*b[k]-3*c[k]+d[k])*t3);
        const x=axis(0),z=axis(1),last=result.at(-1);
        if(last)distance+=Math.hypot(x-last.x,z-last.z);
        result.push({x,z,distance});
      }
    }
    const last=result.at(-1);
    const [x,z]=points[0];
    distance+=Math.hypot(last.x-x,last.z-z);
    result.push({x,z,distance});
    return {points:result,length:distance};
  }

  function buildPier(world,{title,placeBox,draw},{z,start,label,id,shore=1,cais=null}){
    const {Builder,cylinder,matrix,tint,ground,cityGround,colliders,surface,scene,mapPoints}=world;
    const pier=new Builder();
    let end=start+shore*35;
    if(cais)end=cais[0];   // Ilha real: fim, altura e chão já medidos por mar.py
    else for(let step=2;step<235;step+=.75){const x=start+shore*step;if(cityGround(x,z)>.66){end=x+shore*1;break;}}
    const height=cais?.[1]??Math.min(5.1,Math.max(2.45,ground(end,z,12)+.35));
    const length=Math.abs(end-start),mid=(end+start)/2;
    placeBox(pier,mid,height-.23,z,length,.46,4.95,teak);
    surface({name:label,cx:mid,cz:z,ang:0,hl:length/2,hw:2.48,h:()=>height,tol:.44,deck:true});
    for(let at=1;at<length;at+=5.1)for(const s of [-1,1]){
      const x=start+at*shore;
      pier.add(cylinder,matrix(x,height/2-.6,z+s*1.94,0,.29,height+1.7,.29),tint(0x514b41));
      placeBox(pier,x,height+.53,z+s*2.27,.14,1.16,.14,navy);
    }
    for(const s of [-1,1]){
      placeBox(pier,mid,height+.98,z+s*2.3,length,.11,.12,trim);
      colliders.addBox(mid,z+s*2.32,length/2,.072,0,height,height+1.05,"cais");
    }
    const ramp=9,shoreY=cais?.[2]??ground(end+shore*ramp,z,9),rise=shoreY-height;
    placeBox(pier,end+shore*ramp/2,(height+shoreY)/2-.10,z,Math.hypot(ramp,rise),.20,4.73,teak,0,0,Math.atan(shore*rise/ramp));
    surface({name:label+" · rampa",cx:end+shore*ramp/2,cz:z,ang:0,hl:ramp/2,hw:2.35,
      h:(_,x)=>height+shore*(x-end)*rise/ramp,tol:.5});
    draw(pier,scene,label);
    const x=end-shore*4.6;
    title(scene,label.toUpperCase(),x,height+2.18,z+1.72,6.1,.74,Math.PI);
    mapPoints.push({id,label,x,z,icon:"N",color:"#79e2e9",size:6,edge:true,arrival:7});
    return {x,y:height,z,start};
  }

  function mount(world,{title,placeBox,draw,pad},fleet,options={}){
    const dock=options.dock??defaultDock,paths=options.paths??routes,moored=!!options.moored;
    const name=options.name??"Floripa Atlântico",id=options.id??"floripa-atlantico";
    const labelName=name.toUpperCase();
    const scale=options.scale??1;
    const isAboard=()=>fleet.isAboard(id);
    const {scene,Group,Builder,Mesh,Material,Basic,PointLight,box,cylinder,cone,sphere,matrix,tint,Vector,
      player,makeColliders,mapPoints,notify,move}=world;
    const ship=new Group(),body=new Builder(),rooms=new Builder(),glass=new Builder();
    const solid=makeColliders(), accesses=[], roomList=[], pools=[];
    const stairsWidth=2.07,stairsBack=-5.1,stairsFront=1.0,risers=22;
    const flights=levels.slice(0,-1).map((low,i)=>({
      x:i%2?1.29:-1.29,low,high:levels[i+1],direction:i%2?-1:1,
    }));
    const deckGroups=levels.map(()=>new Group());
    ship.name=name+" · transatlântico";ship.scale.set(scale,1,scale);ship.add(...deckGroups);scene.add(ship);
    const geometry=(b,shape,x,y,z,w,h,d,color,yaw=0,pitch=0,roll=0)=>
      b.add(shape,matrix(x,y,z,yaw,w,h,d,pitch,roll),tint(color));
    const part=(b,x,y,z,w,h,d,color,yaw=0,pitch=0,roll=0)=>placeBox(b,x,y,z,w,h,d,color,yaw,pitch,roll);
    function block(x,y,z,w,h,d,color){
      part(rooms,x,y,z,w,h,d,color);
      solid.addBox(x,z,w/2,d/2,0,y-h/2,y+h/2,"cruzeiro");
    }
    function pane(x,y,z,w,h,d){
      part(glass,x,y,z,w,h,d,0x598fa4);
      solid.addBox(x,z,w/2,d/2,0,y-h/2,y+h/2,"vidro do navio");
    }
    function action(x,y,z,label,use,range=1.38){accesses.push({x,y,z,label,use,range});}
    let x=dock.x,z=dock.z,y=0,yaw=dock.yaw,cos=-1,sin=0;
    let itinerary="baia",leg=null,sailing=false,distance=0,index=0,time=0,hold=options.hold??95,show=0,nextBeat=0;
    let navigation="auto",pilotSpeed=0,showShallows=0;
    const passenger=new Vector(), facing=new Vector();
    function local(px,pz){
      const dx=px-x,dz=pz-z;
      return {x:(cos*dx-sin*dz)/scale,z:(sin*dx+cos*dz)/scale};
    }
    function worldPoint(lx,ly,lz,heading=0){
      return {x:x+scale*(cos*lx+sin*lz),y:y+ly,z:z+scale*(-sin*lx+cos*lz),yaw:yaw+heading};
    }
    function moveTo(lx,ly,lz,heading=0){move(worldPoint(lx,ly,lz,heading));}

    // Linhas do casco, boca mais larga a meia-nau e proa afilada.
    const stations=[[-56,.9],[-52,6.9],[-45,9.4],[-35,10.75],[14,11.05],[30,10.6],[43,8.4],[51,5.15],[56,.15]];
    const profile=[[-4.7,.31],[-3.85,.67],[-1.3,.90],[.55,.96],[3.95,.98],[5.5,1]];
    for(const side of [-1,1]) for(let i=0;i<stations.length-1;i++) for(let j=0;j<profile.length-1;j++){
      const point=(a,b)=>[side*stations[a][1]*profile[b][1],profile[b][0]+(a>6?(a-6)*.28:0),stations[a][0]];
      const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1);
      const color=tint([0x492f37,0x802e36,navy,navy,white][j]);
      if(side>0){body.tri(a,c,b,color);body.tri(a,d,c,color);}
      else{body.tri(a,b,c,color);body.tri(a,c,d,color);}
    }
    for(const side of [-1,1]){
      part(body,side*10.75,4.35,0,.12,.22,76,trim);
      for(const rail of [-1,1])part(body,side*11.17,2.79,rail*.46,.072,4.8,.075,0xdfaa56);
      for(let step=0;step<11;step++)part(body,side*11.17,.60+step*.38,0,.12,.072,1.00,0xe0ac62);
      title(ship,"EMBARQUE",side*11.2,4.70,0,3.1,.50,side*Math.PI/2);
      for(let i=-9;i<=9;i++){
        geometry(body,cylinder,side*(Math.abs(i)>7?9.75:10.77),3.03,i*4.18,.61,.15,.61,dark,0,0,Math.PI/2);
      }
      for(let i=0;i<7;i++){
        const at=-31+i*9.25;
        part(body,side*9.72,8.08,at,.19,1.87,3.78,white);
        geometry(body,sphere,side*10.59,7.35,at,1.87,1.42,6.05,0xe98636);
        part(body,side*10.89,7.70,at,.92,.32,4.01,white);
        part(body,side*11.36,7.29,at,.09,.18,3.37,navy);
      }
      title(ship,labelName,side*10.9,4.95,10,13.6,.93,side*Math.PI/2);
    }
    part(body,0,5.40,47,12.0,.22,1.8,white);
    part(body,0,5.45,51,7.4,.23,5.8,white);
    geometry(body,cylinder,0,6.10,47,1.72,1.0,1.72,edgeColor());
    for(const s of [-1,1]){
      part(body,s*2.7,6.05,48,.18,1.2,.18,white);
      part(body,s*2.7,6.63,48,.84,.14,.88,navy);
    }
    for(const [a,b,w] of [[-53,-41,11.8],[41,47,13.3]])part(body,0,5.31,(a+b)/2,w,.38,b-a,white);

    function edgeColor(){return 0x514b41;}
    function rail(lx,lz,w,d,H,gate=false){
      for(const s of [-1,1]){
        const xx=lx+s*w/2;
        const spans=gate&&s<0?[[-d/2,-2.25],[2.25,d/2]]:[[-d/2,d/2]];
        for(const [a,b] of spans){
          const middle=lz+(a+b)/2;
          pane(xx,H+.57,middle,.09,1.14,b-a);
          part(rooms,xx,H+1.16,middle,.16,.12,b-a,trim);
          for(let at=a+.3;at<b;at+=2.56)part(body,xx,H+.58,lz+at,.115,1.18,.115,white);
        }
      }
      for(const s of [-1,1])block(lx,H+.57,lz+s*d/2,w,1.14,.11,white);
    }
    function deckSections(level,x0,x1,z0,z1,section){
      const flight=flights[level-1];
      const left=flight?Math.max(x0,flight.x-stairsWidth/2):x1;
      const right=flight?Math.min(x1,flight.x+stairsWidth/2):x0;
      const back=Math.max(z0,stairsBack),front=Math.min(z1,stairsFront);
      if(left>=right||back>=front){section(x0,x1,z0,z1);return;}
      if(x0<left)section(x0,left,z0,z1);
      if(right<x1)section(right,x1,z0,z1);
      if(z0<back)section(left,right,z0,back);
      if(front<z1)section(left,right,front,z1);
    }
    function platform(level,w,d){
      const h=levels[level],b=new Builder();
      deckSections(level,-w/2,w/2,-d/2,d/2,(x0,x1,z0,z1)=>{
        part(b,(x0+x1)/2,h-.19,(z0+z1)/2,x1-x0,.38,z1-z0,white);
        for(let z=z0+.7;z<z1;z+=1.49)part(b,(x0+x1)/2,h+.005,z,x1-x0,.009,.025,0x6d5c4d);
      });
      draw(b,deckGroups[level],names[level]);
    }
    platform(0,21.3,82);rail(0,0,21,81,levels[0],true);
    platform(1,19.7,78);rail(0,0,19.4,77,levels[1]);
    platform(2,18.7,75);rail(0,0,18.4,74,levels[2]);
    // No solário as áreas de água são vazadas no piso.
    const top=levels[3];
    function roof(x0,x1,z0,z1){
      deckSections(3,x0,x1,z0,z1,(a,b,c,d)=>part(body,(a+b)/2,top-.16,(c+d)/2,b-a,.32,d-c,teak));
    }
    roof(-8.75,-2.95,-36,36);roof(2.95,8.75,-36,36);
    for(const [a,b] of [[-36,-27],[-13,11],[20,36]])roof(-2.95,2.95,a,b);
    rail(0,0,17.45,71,top);

    const stairs=new Builder();
    const run=stairsFront-stairsBack;
    const insideStair=(p,flight)=>!!flight&&Math.abs(p.x-flight.x)<stairsWidth/2&&p.z>stairsBack&&p.z<stairsFront;
    function stairSurface(flight,z){
      const start=flight.direction>0?stairsBack:stairsFront;
      const progress=(z-start)*flight.direction/run;
      return flight.low+(flight.high-flight.low)*Math.min(1,Math.max(0,Math.floor(progress*risers+1)/risers));
    }
    for(const flight of flights){
      const step=run/risers,rise=(flight.high-flight.low)/risers;
      const start=flight.direction>0?stairsBack:stairsFront;
      const pitch=-flight.direction*Math.atan2(flight.high-flight.low,run);
      for(let i=0;i<risers;i++){
        const z=start+flight.direction*(i+.5)*step,y=flight.low+(i+1)*rise;
        part(stairs,flight.x,y-rise/2,z,stairsWidth,rise+.08,step+.014,0xad9479);
        part(stairs,flight.x,y+.007,z+flight.direction*step*.32,stairsWidth,.016,.039,0xe7d4ab);
      }
      for(const side of [-1,1]){
        const railX=flight.x+side*(stairsWidth/2-.025),center=(stairsFront+stairsBack)/2;
        part(stairs,railX,(flight.low+flight.high)/2+1,center,.085,.11,Math.hypot(run,flight.high-flight.low),trim,0,pitch);
        part(stairs,railX,(flight.low+flight.high)/2-.12,center,.12,.24,Math.hypot(run,flight.high-flight.low),navy,0,pitch);
        for(let i=0;i<risers;i+=3){
          const at=start+flight.direction*(i+1.5)*step;
          part(stairs,railX,flight.low+(i+2)*rise+.48,at,.055,.96,.055,white);
        }
        for(let i=0;i<risers;i+=2){
          const span=Math.min(2,risers-i),at=start+flight.direction*(i+span/2)*step;
          solid.addBox(railX,at,.06,step*span/2+.02,0,
            flight.low+i*rise+.04,flight.low+(i+span)*rise+1.06,"corrimão da escada");
        }
        block(railX,flight.high+.55,center,.076,1.1,run,white);
      }
      block(flight.x,flight.high+.55,start,stairsWidth,1.10,.078,white);
    }
    draw(stairs,ship,"Escadas internas entre conveses");

    function signAt(text,lx,ly,lz,w=3,heading=0){return title(ship,text,lx,ly,lz,w,.42,heading);}
    function splitX(x1,x2,z1,z2,floor,color){
      block((x1+x2)/2,floor+1.57,(z1+z2)/2,x2-x1,3.14,z2-z1,color);
    }
    function front(h,s,a,b,at){
      const xx=s*2.55;
      for(const [start,end] of [[a,at-1.08],[at+1.08,b]]){
        if(end<=start)continue;
        block(xx,h+.41,(start+end)/2,.18,.82,end-start,wall);
        pane(xx,h+1.83,(start+end)/2,.13,2.0,end-start);
        block(xx,h+3.08,(start+end)/2,.18,.5,end-start,white);
      }
      block(xx,h+2.93,at,.25,.59,2.17,white);
      for(const q of [-1,1])block(xx,h+1.32,at+q*1.11,.25,2.64,.12,trim);
    }
    function room(level,s,z0,z1,name,style,color){
      const h=levels[level],middle=(z0+z1)/2,outer=level===0?8.25:7.54;
      const inner=s*2.55,far=s*outer,left=Math.min(inner,far),right=Math.max(inner,far);
      for(const k of [z0,z1])splitX(left,right,k-.08,k+.08,h,wall);
      block(far,h+.51,middle,.18,1.02,z1-z0,white);
      pane(far,h+1.9,middle,.14,1.78,z1-z0-.12);
      block(far,h+3.17,middle,.18,.75,z1-z0,white);
      // Porta para a varanda compartilhada nas suítes.
      if(style==="cabin"){
        for(const end of [z0,z1]){
          const at=end===z0?z0+.92:z1-.92;
          part(body,far+s*.058,h+1.59,at,.06,1.06,1.07,navy);
        }
        action(s*(outer-.85),h,middle,"Ir à varanda · "+name,()=>moveTo(s*(outer+.85),h,middle,s*Math.PI/2));
        action(s*(outer+.85),h,middle,"Voltar para "+name,()=>moveTo(s*(outer-.85),h,middle,-s*Math.PI/2));
      }
      front(h,s,z0,z1,middle);
      signAt(name,inner-s*.15,h+2.93,middle,Math.min(5.4,z1-z0-.25),-s*Math.PI/2);
      part(rooms,(left+right)/2,h+.03,middle,right-left-.18,.06,z1-z0-.22,color);
      roomList.push({level,name,minX:left,maxX:right,z0,z1});
      return {h,middle,far,inner};
    }
    function table(lx,h,lz,color=trim){
      geometry(rooms,cylinder,lx,h+.74,lz,1.12,.13,1.12,color);
      geometry(rooms,cylinder,lx,h+.36,lz,.13,.72,.13,dark);
      solid.addCircle(lx,lz,.55,h,h+.81,"mesa");
    }
    function chair(lx,h,lz,heading=0,color=navy){
      part(rooms,lx,h+.47,lz,.48,.13,.51,color,heading);
      const dx=Math.sin(heading)*.22,dz=Math.cos(heading)*.22;
      part(rooms,lx-dx,h+.75,lz-dz,.48,.48,.105,color,heading);
      for(const s of [-1,1])for(const q of [-1,1])part(rooms,lx+s*.15,h+.21,lz+q*.16,.045,.40,.045,dark);
    }
    const shops=[
      [-1,-34,-21,"Moda da Ilha","camiseta de viagem",44,0xb98c92],
      [-1,-18,-6,"Café Beira-Mar","café com bolo",15,0xa27552],
      [-1,6,18,"Presentes e Artesanato","lembrança da Ilha",25,0x668b81],
      [-1,21,33,"Galeria Fotográfica","foto do cruzeiro",20,0x665776],
      [1,-34,-21,"Mercadinho Náutico","água e lanche",13,0x6e8f6d],
      [1,-18,-6,"Sorveteria da Ilha","sorvete de butiá",17,0x9e7587],
      [1,6,18,"Loja do Cruzeiro","boné do Floripa Atlântico",32,0x627b91],
      [1,21,33,"Lounge do Café","suco de maracujá",12,0x916c50],
    ];
    function purchase(lx,h,lz,item,price,heal=0){
      action(lx,h,lz,`Comprar ${item} · R$${price}`,()=>{
        if(world.save.money<price){notify("Saldo insuficiente.",2.2);return;}
        world.save.money-=price;
        if(heal)player.health=Math.min(100,player.health+heal);
        world.saveProfile();notify(`Você pediu ${item}.`,2.3);
      });
    }
    for(const [s,a,b,name,item,price,color] of shops){
      const {h,middle}=room(0,s,a,b,name,"shop",color);
      block(s*6.72,h+.51,middle,.92,1.02,2.75,trim);
      part(body,s*6.35,h+1.19,middle-.69,.28,.29,.36,dark);
      for(let i=0;i<4;i++){
        const at=a+1.2+i*1.02;
        part(rooms,s*7.32,h+1.27,at,.76,.10,.85,white);
        part(rooms,s*7.35,h+1.53,at,.37,.39,.40,[0xe3b65b,0x7994a5,0xbe765c,0x8a9971][i]);
      }
      table(s*4.22,h,b-1.6);chair(s*4.24,h,b-2.55);
      purchase(s*5.63,h,middle,item,price,/café|sorvete|lanche|suco/.test(item)?14:0);
    }
    let number=201;
    for(const s of [-1,1])for(const [a,b] of [[-35,-25],[-25,-15],[-15,-5],[5,15],[15,25],[25,35]]){
      const name="Suíte "+number++, {h,middle}=room(1,s,a,b,name,"cabin",0xb7a58b);
      block(s*5.68,h+.28,middle-2.2,2.42,.56,2.84,teak);
      part(rooms,s*5.68,h+.63,middle-2.20,2.35,.20,2.75,white);
      part(rooms,s*5.68,h+.75,middle-1.92,2.30,.075,1.85,s>0?0x646f95:0x648273);
      for(const q of [-1,1])part(rooms,s*5.68+q*.55,h+.79,middle-3.18,.78,.16,.47,0xf5ece1);
      table(s*6.1,h,middle+2.37);chair(s*4.97,h,middle+2.4,Math.PI/2);
      block(s*3.19,h+1.07,middle-3.99,.91,2.14,1.28,teak);
      action(s*5.65,h,middle-.26,"Descansar · "+name,()=>{
        player.health=100;notify("Descansou com vista para a baía.",2.5);
      });
    }

    const h=levels[2];
    function saloon(a,b,label,color){
      const middle=(a+b)/2;
      for(const s of [-1,1]){
        block(s*7.7,h+.43,middle,.18,.86,b-a,white);
        pane(s*7.7,h+1.90,middle,.14,2.04,b-a);
        block(s*7.7,h+3.20,middle,.18,.53,b-a,white);
        if(a>0)splitX(s<0?-7.7:1.24,s<0?-1.24:7.7,a-.09,a+.09,h,wall);
        else splitX(s<0?-7.7:1.24,s<0?-1.24:7.7,b-.09,b+.09,h,wall);
      }
      block(0,h+1.57,a>0?b:a,15.4,3.14,.17,wall);
      part(rooms,0,h+.029,middle,15.22,.056,b-a-.24,color);
      roomList.push({level:2,name:label,minX:-7.7,maxX:7.7,z0:a,z1:b});
      signAt(label,0,h+2.82,a>0?a-.16:b+.16,5,a>0?Math.PI:0);
    }
    saloon(8,34,"Teatro Atlântico",0x3e344d);saloon(-34,-7,"Restaurante Baía Norte",0xb89a73);
    for(const s of [-1,1])for(let j=0;j<4;j++){
      table(s*(j%2?4.8:2.9),h,-11-j*5.2);
      chair(s*(j%2?4.8:2.9),h,-12-j*5.2);
      chair(s*(j%2?4.8:2.9),h,-10-j*5.2,Math.PI);
    }
    block(0,h+.53,-30,5.5,1.06,.87,teak);
    purchase(0,h,-28.83,"jantar do Atlântico",49,35);
    for(let row=0;row<5;row++)for(const s of [-1,1])for(let col=0;col<4;col++)chair(s*(1.65+col*1.02),h,13+row*2.33,0,0x872e47);
    block(0,h+.42,29,11.8,.84,7.55,0x3d263f);
    part(rooms,0,h+1.89,32.7,12.4,2.27,.22,0x72213c);
    for(const s of [-1,1]){
      part(rooms,s*5.6,h+1.94,31,.8,2.37,3.5,0x552239);
      part(rooms,s*5.64,h+1.55,25.5,.61,1.31,.55,dark);
    }
    const lights=[];
    for(let i=0;i<7;i++){
      const lamp=new Mesh(box,new Material({color:i%2?0xe881b1:0x70d4e3,emissive:i%2?0xe84588:0x26a8dd,emissiveIntensity:.25}));
      lamp.position.set(-4.8+i*1.6,h+3.28,25.8);lamp.scale.set(.45,.15,.37);ship.add(lamp);lights.push(lamp);
    }
    const stageLights=[new PointLight(0xff8ea8,20,11,1.8),new PointLight(0x8ad6f0,21,11,1.8)];
    for(let i=0;i<stageLights.length;i++){
      const light=stageLights[i];light.position.set(i?3.9:-3.9,h+3.12,27.25);ship.add(light);
    }
    const ceilingLight=new PointLight(0xffedcb,0,8.4,1.85);ship.add(ceilingLight);
    const performers=[-2.9,0,2.9].map((lx,i)=>{
      const actor=world.makePerson(71271+i,{gender:i%2?"m":"f"});
      actor.root.position.set(lx,h+.86,28.7);actor.root.rotation.y=Math.PI;ship.add(actor.root);
      return {actor,lx};
    });
    action(0,h,23.65,"Assistir ao show · Noite na Ilha",()=>{
      show=50;nextBeat=time;notify("Noite na Ilha · o show começou!",3);
    },2);

    function swimmingPool(a,b,label){
      const at=(a+b)/2;
      pools.push({a,b});
      part(body,0,top-.66,at,5.9,.15,b-a,0x5e9ba7);
      const water=new Mesh(box,new Material({color:0x50bcda,metalness:.11,roughness:.19,transparent:true,opacity:.73,depthWrite:false}));
      water.position.set(0,top-.155,at);water.scale.set(5.74,.03,b-a-.16);ship.add(water);window.MTAAgua?.pool(water.material,{scale:1.2});
      for(const s of [-1,1]){
        part(body,s*2.96,top+.07,at,.25,.14,b-a+.06,white);
        part(body,s*2.89,top-.31,at,.14,.63,b-a,0x78bdc9);
        for(let r=0;r<2;r++)geometry(body,cylinder,s*.60,top+.38,b+.15+r*.42,.057,.74,.057,0xb7cbd1);
      }
      for(const end of [a,b])part(body,0,top+.05,end,5.9,.09,.18,white);
      for(let step=0;step<3;step++)part(body,0,top-.57+step*.15,b-1.12+step*.42,1.32,.16,.39,0xa1c5cb);
      signAt(label,0,top+1.29,a-1.01,4);
      action(0,top,b+.93,"Entrar · "+label,()=>moveTo(0,top-.58,b-2.05,Math.PI));
      action(0,top-.58,b-1.73,"Sair da piscina",()=>moveTo(0,top,b+1.11),1.28);
    }
    swimmingPool(-27,-13,"Piscina panorâmica");swimmingPool(11,20,"Piscina do solário");
    for(const s of [-1,1])for(let i=0;i<9;i++){
      const at=-28+6.14*i;
      if(s>0&&Math.abs(at+3.2)<2.5)continue;
      part(rooms,s*5.84,top+.31,at,1.07,.14,2.32,0xe3d6bb);
      part(rooms,s*5.84,top+.49,at-1.02,1.07,.15,.81,0xf1e8d8,0,.48);
      if(i%2===0){
        geometry(rooms,cylinder,s*7.4,top+1.14,at,.073,2.29,.073,white);
        geometry(rooms,cone,s*7.4,top+2.30,at,2.43,.64,2.43,i%4?0x518797:0xe2e6d7);
      }
    }
    block(4.93,top+.93,-3.2,4.15,1.86,2.8,navy);
    part(rooms,4.93,top+1.91,-3.2,4.38,.13,2.99,trim);
    signAt("BAR DO SOLÁRIO",4.93,top+2.19,-1.73,4.25);
    purchase(4.93,top,-.85,"água de coco",12,12);
    part(body,0,top+2.48,-33.1,4.85,4.96,4.51,0x315468,0,.11);
    part(body,0,top+5.0,-33.47,4.98,.55,4.37,0x243443,0,.11);
    geometry(body,cylinder,0,top+2.42,-31.4,.19,4.84,.19,white);
    part(body,0,top+4.06,-31.4,5.05,.12,.22,white);
    geometry(body,sphere,0,top+4.03,-31.4,1.18,.82,1.18,white);

    for(let floor=0;floor<levels.length;floor++){
      const height=levels[floor];
      if(floor<2){
        deckSections(floor+1,-2.58,2.58,-33.7,33.7,(a,b,c,d)=>
          part(body,(a+b)/2,height+3.74,(c+d)/2,b-a,.29,d-c,white));
        for(let at=-29;at<=30;at+=5.8){
          if(!insideStair({x:flights[floor].x,z:at},flights[floor]))part(body,0,height+3.52,at,1.63,.09,.29,0xffeac3);
        }
      }
      const ups=[[-1.43,1,2.86],[1.43,-1,2.86]];
      for(const [lx,change,lz] of ups){
        const target=floor+change;
        if(!levels[target])continue;
        part(body,lx,height+.025,lz,1.40,.05,1.40,change>0?0x537a83:0x9f7755);
        signAt(`ELEVADOR · ${change>0?"SUBIR":"DESCER"}`,lx,height+1.96,lz+1.26,2.69,Math.PI);
        action(lx,height,lz,`${change>0?"Subir":"Descer"} · ${names[target]}`,()=>{
          moveTo(0,levels[target],1.86);notify(names[target],2.3);
        },1.16);
      }
      if(floor>0)signAt("ESCADA ↓",flights[floor-1].x,height+2.45,flights[floor-1].direction>0?1.06:-5.17,1.81,flights[floor-1].direction>0?0:Math.PI);
      if(floor<3)signAt("ESCADA ↑",flights[floor].x,height+2.44,flights[floor].direction>0?-5.18:1.06,1.81,flights[floor].direction>0?Math.PI:0);
    }

    // Cais, passarela de embarque e apoio enquanto o navio está em viagem.
    const berth=buildPier(world,{title,placeBox,draw},{z:dock.z,start:dock.x+10.7*scale+1.55,
      label:moored?"Embarque permanente · "+name:"Cais · "+name,id:"cais-"+id,cais:options.cais});
    const {x:guestX,y:dockY,z:walkwayZ,start:pierStart}=berth;
    const lobby=levels[0];
    const gangway=new Mesh(box,new Material({color:0x9f9f97,metalness:.31,roughness:.65}));
    const gap=-dock.x+pierStart-10.3*scale,gangwaySpan=4.3+gap;
    gangway.position.set(pierStart-gap/2,(dockY+lobby)/2-.06,walkwayZ);
    gangway.rotation.z=Math.atan2(dockY-lobby,gangwaySpan);gangway.scale.set(gangwaySpan,.18,2.45);scene.add(gangway);
    const mapShip={id,label:name+(moored?" · atracado":" · transatlântico"),icon:"N",x:dock.x,z:dock.z,
      color:"#f4d09b",size:5,edge:false,arrival:14};
    mapPoints.push(mapShip);

    const bridgeLevel=levels[3];
    pad(ship,0,bridgeLevel+.04,28.05,13.3,12.4);
    function helipad(px,pz,ceiling){
      const p=local(px,pz),height=y+bridgeLevel+.095;
      return Math.abs(p.x)<6.50&&Math.abs(p.z-28.05)<5.95&&height<=ceiling?height:null;
    }
    function helipadExit(){moveTo(6.85,bridgeLevel,23.4,Math.PI/2);}

    const helm={x:0,y:top,z:8.48};
    for(const s of [-1,1]){
      block(s*3.2,top+.40,7.71,.19,.80,4.70,navy);
      pane(s*3.2,top+1.83,7.71,.15,2.05,4.70);
      block(s*2.26,top+1.49,5.40,1.96,2.98,.19,wall);
    }
    block(0,top+.46,10.06,6.38,.92,.18,navy);
    pane(0,top+1.87,10.06,6.38,1.89,.15);
    part(body,0,top+3.07,7.71,6.62,.22,4.88,white);
    block(0,top+.51,9.43,3.92,1.02,.68,dark);
    for(const s of [-1,1]){
      part(rooms,s*.87,top+1.06,9.40,.76,.075,.30,0x68aab1,0,.24);
      part(body,s*2.56,top+1.23,9.3,.10,2.43,.12,white);
    }
    geometry(rooms,cylinder,0,top+1.03,8.99,.34,.12,.34,trim,0,Math.PI/2);
    signAt("PONTE DE COMANDO",0,top+2.59,5.34,3.05,Math.PI);
    roomList.push({level:3,name:"Ponte de comando",minX:-3.2,maxX:3.2,z0:5.42,z1:10.06,ceiling:top+3.06});

    if(!moored){
      action(helm.x,helm.y,helm.z,"Assumir o leme",takeHelm,1.50);
      action(-7.2,bridgeLevel,23.6,"Roteiro Baía Norte",()=>changeItinerary("baia"),1.45);
      if(paths.oceano)action(-7.2,bridgeLevel,28.6,"Roteiro oceânico · volta pela costa",()=>changeItinerary("oceano"),1.48);
      signAt("ROTA BAÍA NORTE",-7.36,bridgeLevel+1.60,22.2,3.0,0);
      if(paths.oceano)signAt("ROTA OCEÂNICA",-7.36,bridgeLevel+1.60,27.2,3.0,0);
    }else action(helm.x,helm.y,helm.z,"Consultar operação do navio",()=>
      notify("O Costa Esmeralda fica atracado para visitas. Para pilotar, procure o Floripa Atlântico no mapa.",4),1.50);
    signAt("RECEPÇÃO",0,lobby+2.53,-3.68,3.6);
    action(-8.76,lobby,0,"Desembarcar no cais",leave,1.35);
    signAt("EMBARQUE / DESEMBARQUE",-8.97,lobby+2.46,0,4.5,Math.PI/2);
    action(6.68,lobby,0,"Consultar o itinerário",()=>notify(moored?"Atracado "+(options.local??"na Beira-Mar Norte")+". A visita pode ser feita a qualquer momento.":navigation==="helm"?"Navegação manual em andamento.":navigation==="anchor"?"O cruzeiro aguarda na posição atual.":sailing?
      `Em navegação · ${itinerary==="baia"?"travessia da Baía Norte":"volta oceânica pela costa"}.`:
      `Atracado na Beira-Mar Norte · saída em ${Math.ceil(hold)} s.`,3.6),1.60);
    block(8.12,lobby+.54,0,1,1.08,4.63,trim);

    draw(body,ship,"Casco, superestrutura e detalhes náuticos");
    draw(rooms,ship,"Interiores, mobiliário e guarda-corpos");
    const interior=ship.children.at(-1);
    const glazing=new Mesh(glass.build(),new Material({vertexColors:true,roughness:.24,metalness:.21,transparent:true,opacity:.39,depthWrite:false,side:2}));
    glazing.name="Vidros das cabines e salões";ship.add(glazing);

    const wake=new Group(),wakeMaterial=new Basic({color:0xdff9f8,transparent:true,opacity:.24,depthWrite:false});
    for(const s of [-1,1])for(let i=0;i<3;i++){
      const foam=new Mesh(box,wakeMaterial);
      foam.position.set(s*(4.35+i*3.55),.04,-61-i*10);
      foam.scale.set(.43+i*.28,.024,20+i*8.0);foam.rotation.y=s*.24;wake.add(foam);
    }
    wake.name="Esteira do Floripa Atlântico";scene.add(wake);

    let nextRoute="baia";
    function alongside(px=x,pz=z,heading=yaw){
      return Math.hypot(px-dock.x,pz-dock.z)<1.6&&Math.cos(heading-dock.yaw)>.998;
    }
    function changeItinerary(route){
      nextRoute=route;
      if(navigation==="anchor"){
        if(!alongside()){notify("Volte ao cais para iniciar esse roteiro automático.",3);return;}
        navigation="auto";hold=30;sailing=false;
      }
      if(!sailing){hold=Math.min(hold,30);notify("Rota programada. Partida em até 30 segundos.",3);}
      else notify("Rota programada para a próxima saída do cais.",3);
    }
    function takeHelm(){
      if(moored||!isAboard())return;
      pilotSpeed=navigation==="auto"&&sailing&&leg?fleet.cruiseSpeed(2.35,distance,leg.length):0;
      navigation="helm";
      moveTo(helm.x,helm.y,helm.z);
      notify("W/S · avançar e recuar   |   A/D · virar   |   E · soltar o leme",4.4);
    }
    function releaseHelm(){
      navigation="anchor";pilotSpeed=0;
      moveTo(0,top,7.26);
      notify("Leme liberado. Você continua a bordo.",2.6);
    }
    function board(side=-1){
      if(!fleet.board(id))return;
      moveTo(side*8.38,lobby,0,-side*Math.PI/2);
      notify(sailing?"Embarcou pela lancha de apoio.":"Bem-vindo ao "+name+"!",3.3);
    }
    function leave(){
      fleet.release(id);
      move({x:guestX,y:dockY,z:walkwayZ,yaw:Math.PI/2});
      notify(sailing?"A lancha de apoio trouxe você de volta à Beira-Mar.":"Desembarcou na Beira-Mar Norte.",3);
    }
    function onFoot(){
      if(!isAboard()){
        const atPier=Math.min(Math.abs(player.pos.x-guestX),Math.abs(player.pos.x-pierStart-1.3));
        if(Math.abs(player.pos.y-dockY)<1.05&&Math.hypot(atPier,player.pos.z-walkwayZ)<2.7)
          return {label:sailing?"Pegar a lancha de apoio · "+name:"Embarcar · "+name,use:board};
        return null;
      }
      if(navigation==="helm")return {
        label:`Soltar o leme · ${Math.round(Math.abs(pilotSpeed)*3.6)} km/h`,use:releaseHelm,
      };
      const p=local(player.pos.x,player.pos.z);
      let stop=null,nearest=Infinity;
      for(const a of accesses){
        const gap=Math.hypot(p.x-a.x,p.z-a.z);
        if(gap<a.range&&gap<nearest&&Math.abs(player.pos.y-y-a.y)<.96){stop=a;nearest=gap;}
      }
      if(stop?.use===leave&&sailing)return {label:"Desembarcar pela lancha de apoio",use:leave};
      return stop;
    }
    function fromBoat(){
      const p=local(player.pos.x,player.pos.z);
      const side=Math.sign(p.x),gap=Math.abs(p.x);
      return gap>10&&gap<21&&Math.abs(p.z)<11&&player.pos.y<3?{label:"Subir pela escada · "+name,use:()=>board(side)}:null;
    }
    function floorAt(px,pz,ceiling){
      if(!isAboard())return -Infinity;
      const p=local(px,pz);
      let floor=-Infinity;
      for(const flight of flights)if(insideStair(p,flight)){
        const rung=y+stairSurface(flight,p.z);
        if(rung<ceiling+.18)floor=Math.max(floor,rung);
      }
      for(let i=3;i>=0;i--){
        const width=[10.6,9.82,9.30,8.70][i],reach=[40.6,38.7,37.15,35.7][i];
        if(Math.abs(p.x)>width||Math.abs(p.z)>reach||insideStair(p,flights[i-1]))continue;
        let height=levels[i];
        if(i===3&&Math.abs(p.x)<2.93){
          const pool=pools.find(entry=>p.z>entry.a&&p.z<entry.b);
          if(pool){
            const rise=pool.b-p.z;
            height-=rise<1.34&&Math.abs(p.x)<.65?.12+Math.floor(rise/.42)*.15:.58;
          }
        }
        if(i===3&&helipad(px,pz,ceiling+.18)!==null)height+=.095;
        if(y+height<ceiling+.18)return Math.max(floor,y+height);
      }
      return floor;
    }
    const hit={};
    function resolve(px,pz,radius,foot,height){
      if(!isAboard())return null;
      const p=local(px,pz),result=solid.resolve(p.x,p.z,radius,foot-y,height,hit);
      return result.hit?worldPoint(result.x,foot-y,result.z):null;
    }
    function blocked(px,pz,py){
      if(!isAboard())return false;
      const p=local(px,pz);
      return solid.pointBlocked(p.x,p.z,py-y);
    }
    function cameraBounds(pos){
      if(!isAboard())return null;
      const p=local(pos.x,pos.z),height=pos.y-y;
      for(const flight of flights)if(insideStair(p,flight)){
        const step=stairSurface(flight,p.z);
        if(Math.abs(height-step)<.81)return {floor:y+step-.20,ceiling:y+step+3.22};
      }
      const room=roomList.find(r=>Math.abs(levels[r.level]-height)<1.80&&p.x>r.minX-.13&&p.x<r.maxX+.13&&p.z>r.z0&&p.z<r.z1);
      if(room)return {floor:y+levels[room.level],ceiling:y+(room.ceiling??levels[room.level]+3.67)};
      if(Math.abs(p.x)<2.65&&height<top-.35){
        const floor=levels.findLast(level=>height>=level-.20)??levels[0];
        return {floor:y+floor,ceiling:y+floor+3.74};
      }
      return null;
    }
    function carry(nextX,nextY,nextZ,nextYaw){
      const p=local(player.pos.x,player.pos.z),delta=nextYaw-yaw;
      passenger.set(p.x,player.pos.y-y,p.z);
      x=nextX;y=nextY;z=nextZ;yaw=nextYaw;cos=Math.cos(yaw);sin=Math.sin(yaw);
      const moved=worldPoint(passenger.x,passenger.y,passenger.z);
      player.pos.set(moved.x,moved.y,moved.z);
      player.yaw+=delta;
      facing.set(Math.sin(delta),0,Math.cos(delta));
      const vx=player.vel.x,vz=player.vel.z;
      player.vel.x=vx*facing.z+vz*facing.x;player.vel.z=vz*facing.z-vx*facing.x;
      world.rotateView(delta);
    }
    function sound(){
      const audio=world.audio(),ctx=audio?.ctx;
      if(!ctx||ctx.state!=="running")return;
      const notes=[60,64,67,71,69,67,64,62,57,60,64,67,65,64,62,55];
      const note=notes[Math.floor((50-show)*4)%notes.length];
      const voice=ctx.createOscillator(),mix=ctx.createGain();
      voice.type="triangle";voice.frequency.value=440*2**((note-69)/12);
      mix.gain.setValueAtTime(.001,ctx.currentTime);
      mix.gain.exponentialRampToValueAtTime(.055,ctx.currentTime+.026);
      mix.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.20);
      voice.connect(mix);mix.connect(audio.sfx);
      voice.start();voice.stop(ctx.currentTime+.22);
    }
    function update(dt,controls){
      time+=dt;
      if(isAboard()){
        const p=local(player.pos.x,player.pos.z);
        if(player.mode!=="foot"||player.pos.y<2.8||Math.abs(p.x)>14||Math.abs(p.z)>50){
          fleet.release(id);
          if(navigation==="helm"){navigation="anchor";pilotSpeed=0;}
        }
      }
      if(!moored&&navigation==="auto"&&!sailing&&(hold-=dt)<=0){
        itinerary=nextRoute;leg=chart(paths[itinerary]??paths.baia);index=0;distance=0;sailing=true;
        if(isAboard())notify(name+" deixou o cais.",3.0);
      }
      let nextX=dock.x,nextZ=dock.z,nextYaw=dock.yaw;
      if(navigation==="auto"&&sailing){
        distance+=fleet.cruiseSpeed(itinerary==="oceano"?2.5:2.35,distance,leg.length)*dt;
        if(distance>=leg.length){
          sailing=false;hold=95;
          if(isAboard())notify("Chegamos ao cais de "+name+". Desembarque no primeiro convés.",4.0);
        }else{
          while(index<leg.points.length-2&&leg.points[index+1].distance<distance)index++;
          const a=leg.points[index],b=leg.points[index+1],t=(distance-a.distance)/(b.distance-a.distance);
          nextX=a.x+(b.x-a.x)*t;nextZ=a.z+(b.z-a.z)*t;
          const target=Math.atan2(b.x-a.x,b.z-a.z);
          nextYaw=yaw+Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw))*Math.min(1,dt*3.2);
        }
      }
      if(navigation==="auto"&&!sailing)nextYaw=yaw+Math.atan2(Math.sin(dock.yaw-yaw),Math.cos(dock.yaw-yaw))*Math.min(1,dt*3.2);
      if(navigation!=="auto"){
        nextX=x;nextZ=z;nextYaw=yaw;
        if(navigation==="helm"&&controls&&dt>0){
          const target=controls.y*(controls.y<0?1.22:2.5);
          const response=dt*1.15;
          pilotSpeed+=Math.max(-response,Math.min(response,target-pilotSpeed));
          const turn=yaw-controls.x*dt*.11;
          if(controls.x&&fleet.canSail(id,x,z,turn,scale))nextYaw=turn;
          const px=x+Math.sin(nextYaw)*pilotSpeed*dt,pz=z+Math.cos(nextYaw)*pilotSpeed*dt;
          if(pilotSpeed&&fleet.canSail(id,px,pz,nextYaw,scale)){nextX=px;nextZ=pz;}
          else if(pilotSpeed){
            pilotSpeed=0;
            if(time>=showShallows){notify("Rota bloqueada. Vire ou recue para manobrar.",2.4);showShallows=time+3;}
          }
        }
        sailing=!alongside(nextX,nextZ,nextYaw);
      }
      const nextY=Math.sin(time*.58)*(sailing?.10:.035);
      if(isAboard())carry(nextX,nextY,nextZ,nextYaw);
      else{x=nextX;y=nextY;z=nextZ;yaw=nextYaw;cos=Math.cos(yaw);sin=Math.sin(yaw);}
      ship.position.set(x,y,z);ship.rotation.y=yaw;
      const range=Math.hypot(player.pos.x-x,player.pos.z-z);
      ship.visible=isAboard()||range<1600;
      interior.visible=isAboard()||range<310;
      glazing.visible=isAboard()||range<820;
      wake.position.set(x,0,z);wake.rotation.y=yaw;wake.visible=sailing&&ship.visible;
      wakeMaterial.opacity=.23+Math.sin(time*1.78)*.048;
      gangway.visible=!sailing;
      mapShip.x=x;mapShip.z=z;
      const car=player.car;
      if(car?.isBoat&&car.pos.y<3){
        const p=local(car.pos.x,car.pos.z);
        const limit=stations.reduce((value,[at,width],i)=>{
          if(i===0||p.z<stations[i-1][0]||p.z>=at)return value;
          const [last,priorWidth]=stations[i-1];return priorWidth+(width-priorWidth)*(p.z-last)/(at-last);
        },-Infinity)+car.t.Wd*.56;
        if(Math.abs(p.x)<limit){
          const shifted=worldPoint(Math.sign(p.x||1)*limit,car.pos.y-y,p.z);
          car.pos.x=shifted.x;car.pos.z=shifted.z;car.vx*=.24;car.vz*=.24;car.sync();
        }
      }
      people.update(dt,isAboard()||range<63);
      if(show>0)show=Math.max(0,show-dt);
      const p=isAboard()?local(player.pos.x,player.pos.z):null;
      const audience=!!p&&p.z>8&&Math.abs(player.pos.y-y-h)<2.8;
      const ceiling=p?cameraBounds(player.pos):null;
      ceilingLight.visible=!!(p&&ceiling);
      ceilingLight.intensity=p&&ceiling?21:0;
      if(p&&ceiling)ceilingLight.position.set(p.x,ceiling.ceiling-y-.22,p.z+.95);
      for(let i=0;i<stageLights.length;i++){
        stageLights[i].visible=audience;
        stageLights[i].intensity=audience?(show>0?34+14*Math.sin(time*4.9+i*1.8):14):0;
      }
      for(let i=0;i<performers.length;i++){
        const {actor,lx}=performers[i];actor.root.visible=audience;
        if(!audience)continue;
        const rhythm=time*4.4+i*.72;
        actor.root.position.x=lx+(show>0?Math.sin(rhythm)*.35:0);
        actor.root.position.z=28.7+(show>0?Math.cos(rhythm)*.28:0);
        actor.root.rotation.y=Math.PI+(show>0?Math.sin(rhythm*.49)*.48:0);
        actor.pose(dt,{mode:show>0?"walk":"idle",speed:show>0?1.2:0});
        if(show>0&&actor.parts?.shR){
          actor.parts.shR.rotation.z=-.69-Math.sin(rhythm)*.73;
          actor.parts.shL.rotation.z=.69+Math.cos(rhythm)*.73;
        }
      }
      if(audience||show>0)for(let i=0;i<lights.length;i++)lights[i].material.emissiveIntensity=show>0?.7+.58*Math.sin(time*7+i):.20;
      if(audience&&show>0&&time>=nextBeat){nextBeat=time+.245;sound();}
    }
    const people=fleet.people(ship,[[2.1,lobby,-4.4,1.2,1.8],[-1.1,lobby,19.5,0,2.1],[.35,levels[1],-12.4,0,2.3],
      [3.0,h,-10.6,2,1.5],[1.0,h,12.1,0,1.4],[7.0,top,-14,0,3.2],[-6.75,top,-5,3,2.2],
      [7.15,top,9.6,0,2.4],[3.0,top,-28.4,0,0]]);
    update(0);
    return {id,name,onFoot,fromBoat,floorAt,resolve,blocked,cameraBounds,update,helipad,helipadExit,hull:{w:10.25*scale,l:48*scale},
      moored,get sailing(){return sailing;},get docked(){return !sailing;},get itinerary(){return itinerary;},
      get atHelm(){return isAboard()&&navigation==="helm";},
      get showTime(){return show;},get deck(){return ship;},berth};
  }

  return Object.freeze({mount,chart,buildPier});
})();
