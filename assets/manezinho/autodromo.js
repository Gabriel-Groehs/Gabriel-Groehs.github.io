/* Autódromo da Ilha. O traçado é um circuito original na escala do jogo. */
window.MTAAutodromo = (() => {
  "use strict";

  const track={x:448,z:613,y:4.65,halfX:120,halfZ:70,roadX:304};
  const laps=3,checkpoints=34,halfRoad=7.15;
  const corners=[[-95,19],[-98,-13],[-96,-40],[-76,-54],[-45,-55],[-32,-53],[-22,-42],[-8,-41],
    [5,-55],[28,-56],[62,-55],[90,-46],[105,-25],[102,-3],[83,7],[62,-8],[43,-7],[33,12],
    [48,25],[77,22],[99,31],[98,47],[81,57],[46,57],[25,44],[3,47],[-26,57],[-58,57],[-81,52],[-95,39]];

  function lerp(a,b,t){return a+(b-a)*t;}
  function roundedLoop(points){
    const path=[];
    for(const [i,point] of points.entries()){
      const before=points[(i+points.length-1)%points.length],after=points[(i+1)%points.length];
      const inLength=Math.hypot(point[0]-before[0],point[1]-before[1]);
      const outLength=Math.hypot(point[0]-after[0],point[1]-after[1]);
      const radius=Math.min(inLength,outLength)*.29;
      const enter=point.map((v,axis)=>lerp(v,before[axis],radius/inLength));
      const exit=point.map((v,axis)=>lerp(v,after[axis],radius/outLength));
      for(let j=0;j<=8;j++){
        const t=j/8;
        const [x,z]=point.map((v,axis)=>lerp(lerp(enter[axis],v,t),lerp(v,exit[axis],t),t));
        path.push({x:track.x+x,z:track.z+z});
      }
    }
    path.push({...path[0]});
    let length=0;
    for(let i=0;i<path.length;i++){
      if(i)length+=Math.hypot(path[i].x-path[i-1].x,path[i].z-path[i-1].z);
      path[i].distance=length;
    }
    return {path,length};
  }

  const {path,length}=roundedLoop(corners);
  const startDistance=path[15].distance; // A largada fica na reta oeste, depois da última curva.
  function trackPoint(progress,lane=0){
    const distance=((progress*length+startDistance)%length+length)%length;
    let low=0,high=path.length-1;
    while(high-low>1){
      const middle=Math.floor((low+high)/2);
      if(path[middle].distance>distance)high=middle;
      else low=middle;
    }
    const a=path[low],b=path[high],t=(distance-a.distance)/(b.distance-a.distance);
    const before=path[(low+path.length-2)%(path.length-1)],after=path[(high+1)%(path.length-1)];
    const yaw=Math.atan2(after.x-before.x,after.z-before.z);
    return {x:lerp(a.x,b.x,t)+Math.cos(yaw)*lane,z:lerp(a.z,b.z,t)-Math.sin(yaw)*lane,y:track.y,yaw};
  }

  function reserve(flatten,protect){
    const {x,z,y,halfX,halfZ,roadX}=track;
    flatten({name:"autódromo",cx:x,cz:z,hl:halfX+.6,hw:halfZ+.6,h:y-.23,blend:27});
    protect.push([roadX,x+halfX+1,z-halfZ-1,z+halfZ+1]);
  }

  function reserved(x,z,radius){
    return x>track.roadX-radius&&x<track.x+track.halfX+radius&&Math.abs(z-track.z)<track.halfZ+radius;
  }

  const near=(a,b,r,h=2)=>Math.hypot(a.x-b.x,a.z-b.z)<=r&&Math.abs(a.y-b.y)<=h;

  function mount(world,{title,placeBox,draw},favorites){
    const {scene,Group,Builder,tint,surface,ground,colliders,mapPoints,traffic,player,save,notify,seat,exit,ring}=world;
    const {x,z,y,halfX,halfZ,roadX}=track,west=x-halfX,east=x+halfX,accessWidth=6.7;
    const arena=new Group(),circuit=new Builder();
    arena.name="Autódromo da Ilha · Circuito da Chicane";
    scene.add(arena);
    const box=(px,py,pz,w,h,d,paint,yaw=0)=>placeBox(circuit,px,py,pz,w,h,d,paint,yaw);
    const paint=(a,b,c,d,color)=>circuit.quad(a,b,c,d,tint(color),[[0,0],[1,0],[1,1],[0,1]],[0,1,0]);

    const roadY=ground(roadX,z,50),steps=20,run=west-roadX;
    const levels=Array.from({length:steps+1},(_,i)=>{
      const px=roadX+i*run/steps,level=lerp(roadY,y,i/steps);
      const groundY=Math.max(...[-accessWidth,0,accessWidth].map(offset=>ground(px,z+offset,y+1.5)));
      return i===steps?y:Math.max(level,groundY+.035);
    });
    function rampY(px){
      const sample=Math.max(0,Math.min(steps,(px-roadX)*steps/run));
      const i=Math.min(steps-1,Math.floor(sample));
      return lerp(levels[i],levels[i+1],sample-i);
    }
    for(let i=0;i<steps;i++){
      const a=roadX+i*run/steps,b=roadX+(i+1)*run/steps;
      paint([a,rampY(a),z-accessWidth],[a,rampY(a),z+accessWidth],
        [b,rampY(b),z+accessWidth],[b,rampY(b),z-accessWidth],0x393d45);
    }
    surface({name:"acesso ao autódromo",cx:roadX+run/2,cz:z,ang:0,hl:run/2+.1,hw:accessWidth,ramp:true,h:(_,px)=>rampY(px),tol:1});
    surface({name:arena.name,cx:x,cz:z,ang:0,hl:halfX,hw:halfZ,h:()=>y,curb:true,tol:1});
    const gate={x:west+1.15,z,y,label:"Corridas · Autódromo da Ilha"};
    mapPoints.push({id:"autodromo",label:"Autódromo da Ilha · Circuito da Chicane",icon:"C",x:gate.x,z,color:"#f4b85e",size:5,edge:true,arrival:9});

    box(x,y-.37,z,halfX*2,.63,halfZ*2,0x687e5b);
    box((west+x+24)/2,y-.044,z,x+24-west,.045,accessWidth*2,0x475058);
    box(gate.x,y+4.62,z,.73,.81,accessWidth*2+.46,0x203747);
    for(const side of [-1,1])box(gate.x,y+2.31,z+side*accessWidth,.68,4.62,.44,0x203747);
    for(const side of [-1,1])title(arena,"AUTÓDROMO DA ILHA",gate.x+side*.39,y+4.63,z,11.5,.65,side*Math.PI/2);

    const at=(t,lane,height)=>{const p=trackPoint(t,lane);return [p.x,y+height,p.z];};
    function strip(a,b,left,right,height,color){paint(at(a,left,height),at(a,right,height),at(b,right,height),at(b,left,height),color);}
    const segments=Math.ceil(length/1.22);
    for(let i=0;i<segments;i++){
      const a=i/segments,b=(i+1)/segments,kerb=Math.floor(i/2)%2?0xb94538:0xf0e6d7;
      strip(a,b,-halfRoad,halfRoad,.006,0x343a43);
      for(const side of [-1,1]){
        const left=side*(halfRoad-.98),right=side*halfRoad;
        strip(a,b,Math.min(left,right),Math.max(left,right),.023,kerb);
        strip(a,b,Math.min(left-side*.075,left+side*.075),Math.max(left-side*.075,left+side*.075),.034,0xf3f1e5);
      }
    }
    for(let row=0;row<2;row++)for(let i=0;i<13;i++){
      const u=(row-1)*.44/length,v=row*.44/length;
      strip(u,v,-6.11+i*.94,-6.11+(i+1)*.94,.044,(row+i)%2?0x1d2530:0xf7f4df);
    }
    for(let row=0;row<4;row++)for(const side of [-1,1]){
      const p=trackPoint(-(7.5+row*6.35)/length,side*2.35);
      box(p.x,y+.023,p.z,2.57,.033,5.42,0x788387,p.yaw);
      box(p.x,y+.044,p.z,2.53,.022,5.26,0x373d46,p.yaw);
    }

    for(const side of [-1,1]){
      const pz=z+side*(halfZ-.65);
      box(x,y+.48,pz,halfX*2,1.08,.33,0xa2abad);
      colliders.addBox(x,pz,halfX,.18,0,y-.1,y+1.1,"guard rail");
      const mid=(halfZ+accessWidth)/2,span=(halfZ-accessWidth)*.5;
      box(west+.55,y+.48,z+side*mid,.34,1.08,span*2,0xa2abad);
      colliders.addBox(west+.55,z+side*mid,.19,span,0,y-.1,y+1.1,"guard rail");
    }
    box(east-.55,y+.48,z,.34,1.08,halfZ*2,0xa2abad);
    colliders.addBox(east-.55,z,.19,halfZ,0,y-.1,y+1.1,"guard rail");
    for(let i=0;i<5;i++)box(x-42,y+.24+i*.30,z+60.5+i*1.45,51,.55,1.46,i%2?0x7b8995:0x556b85);
    title(arena,"ARQUIBANCADA",x-42,y+2.39,z+64.2,14,.75,Math.PI);
    title(arena,"CHICANE",x-13,y+2.22,z-35.1,8.6,.71,Math.PI);
    title(arena,"CURVA DA BAÍA",x+69,y+2.23,z-24,9.55,.68,Math.PI/2);
    for(const px of [west+11,east-11])for(const pz of [z-62,z+62]){
      box(px,y+4.52,pz,.25,9.04,.25,0x596973);
      box(px,y+9.04,pz,1.63,.41,.56,0x93a2a2);
    }

    const teams=window.MTAFleet.formulaTeams;
    const pit={x:x-43,z:z+6.4,y,yaw:0};
    const stalls=teams.map((team,i)=>({team,x:pit.x+(i-1.5)*8.3,z:pit.z+8.5,y,yaw:Math.PI}));
    box(pit.x,y-.042,pit.z+7,39.8,.086,19.2,0x48515a);
    for(const stall of stalls){
      const {team,x:px,z:pz}=stall;
      box(px,y+2.58,pz,7.73,.28,7.2,team.primary);
      box(px,y+1.48,pz+3.55,7.68,2.82,.20,0x556168);
      for(const side of [-1,1]){
        box(px+side*3.73,y+1.20,pz,.19,2.40,7.02,0x52616a);
        box(px+side*3.72,y+.027,pz-4.96,.075,.038,3.01,0xf1e7d6);
      }
      title(arena,team.name.toUpperCase(),px,y+2.36,pz-3.68,5.52,.52,Math.PI);
    }
    title(arena,"FÓRMULA · ESCOLHER EQUIPE",pit.x,y+1.95,pit.z-1.12,9.60,.59,Math.PI);
    draw(circuit,arena,"Circuito, zebras, grid de largada e boxes");

    const display=document.createElement("div");
    display.hidden=true;display.setAttribute("role","status");
    display.style.cssText="position:fixed;z-index:31;top:24px;left:50%;transform:translateX(-50%);background:#172434ef;border:1px solid #587386;border-radius:8px;padding:7px 13px;color:white;font:600 16px system-ui;white-space:nowrap;pointer-events:none";
    document.body.append(display);
    const menu=document.createElement("dialog");
    menu.style.cssText="color:#eff6fb;background:#172638;border:1px solid #617489;border-radius:12px;padding:18px;width:min(430px,86vw);font:16px system-ui";
    menu.setAttribute("aria-label","Autódromo da Ilha");
    const heading=document.createElement("h2"),detail=document.createElement("p"),options=document.createElement("div");
    heading.textContent="Autódromo da Ilha";
    detail.textContent="Circuito da Chicane · "+Math.round(length)+" m · 3 voltas";
    options.style.cssText="display:grid;gap:8px";
    const close=document.createElement("button");close.type="button";close.className="chip";close.textContent="Voltar";
    close.style.marginTop="12px";close.onclick=()=>menu.close();
    menu.append(heading,detail,options,close);document.body.append(menu);
    menu.addEventListener("close",world.focusGame);
    menu.addEventListener("keydown",event=>{
      if(event.key==="Escape"){event.preventDefault();event.stopPropagation();menu.close();}
    });

    const practice=[],favoriteMap=new Map(favorites),showroom=[];
    let race=null,practiceTime=0,formulas=null,ready=false;
    function loadFormula(){
      return formulas??=window.MTAFleet.loadFormula().then(available=>{ready=available;return available;});
    }

    function placeVehicle(car,p,speed=0,dt=0){
      car.pos.set(p.x,p.y+.035,p.z);car.yaw=p.yaw;car.speed=speed;
      car.vx=Math.sin(p.yaw)*speed;car.vz=Math.cos(p.yaw)*speed;
      car.spin+=speed*dt/car.t.wr;car.onGround=true;
      car.lightsOn=world.night()>.45;car.sync();
    }

    function servicePaddock(){
      const span=Math.hypot(player.pos.x-x,player.pos.z-z);
      arena.visible=span<1080;
      if(span<470)loadFormula();
      if(!ready||span>295)return;
      for(const [i,stall] of stalls.entries()){
        const car=showroom[i];
        if(car&&traffic.cars.includes(car)&&!car.dead)continue;
        if(traffic.cars.some(item=>!item.dead&&Math.hypot(item.pos.x-stall.x,item.pos.z-stall.z)<3.5))continue;
        showroom[i]=traffic.addCar(stall.team.key,stall.x,stall.z,stall.yaw,{color:stall.team.primary,persistent:true});
        placeVehicle(showroom[i],stall);
      }
    }

    function gridSlot(index){
      return trackPoint(-(7.5+Math.floor(index/2)*6.35)/length,index%2===0?-2.35:2.35);
    }

    function aiCar(key,color,progress,lane,maxSpeed){
      const p=trackPoint(progress,lane),car=traffic.addCar(key,p.x,p.z,p.yaw,{color,persistent:true});
      car.driver="race";placeVehicle(car,p);
      return {car,progress,lane,maxSpeed,speed:0};
    }

    function clearPractice(){
      for(const item of practice)if(traffic.cars.includes(item.car))traffic.removeCar(item.car);
      practice.length=0;
    }

    function runPractice(dt){
      practiceTime=(practiceTime+dt*.025)%1;
      if(Math.hypot(player.pos.x-x,player.pos.z-z)>400){clearPractice();return;}
      if(!practice.length){
        const cars=ready?teams.map(team=>[team.key,team.primary]):favorites.slice(0,3);
        for(const [i,[key,color]] of cars.entries())practice.push(aiCar(key,color,practiceTime+i/cars.length,i%2?2.25:-2.25,20));
      }
      for(const [i,item] of practice.entries())placeVehicle(item.car,trackPoint(practiceTime+i/practice.length,item.lane),length*.025,dt);
    }

    const usable=car=>car&&!car.dead&&!car.isBoat&&!car.isHeli&&!car.isJet&&!car.isMoto&&!car.isTank;
    const footPoints=[{...pit,range:2.5,rise:1.6,label:"Escolher equipe de Fórmula",use:()=>openMenu(null)}];
    footPoints.push({...gate,range:2.9,rise:1.7,label:"Inscrever-se na Fórmula",use:()=>openMenu(null)});

    function openMenu(original){
      if(original&&!usable(original)){notify("Chegue com um carro ou vá a pé até os boxes.",2.7);return;}
      if(original&&Math.abs(original.speed)>6){notify("Reduza a velocidade na entrada do Autódromo.",2.5);return;}
      options.replaceChildren();
      const add=(label,action,color=null)=>{
        const button=document.createElement("button");button.type="button";button.className="chip";
        button.textContent=label;
        if(color!==null)button.style.borderLeft=`5px solid #${color.toString(16).padStart(6,"0")}`;
        button.onclick=action;options.append(button);return button;
      };
      if(original&&!original.t.formula)add("Turismo · corrida de rua",()=>startRace(original,null));
      for(const team of teams){
        const button=add(`Fórmula · ${team.name}`,()=>startRace(original,team),team.primary);
        button.disabled=!ready;
      }
      world.releaseControls();menu.showModal();
      loadFormula().then(available=>{
        if(!menu.open)return;
        for(const button of options.children)if(button.textContent.startsWith("Fórmula"))button.disabled=!available;
        if(!available)detail.textContent="Os carros de Fórmula não carregaram.";
      });
    }

    function startRace(original,team){
      if(race||team&&!ready||original&&player.car!==original)return;
      menu.close();world.checkpoint();
      const back=original?{x:original.pos.x,y:original.pos.y,z:original.pos.z,yaw:original.yaw}:
        {x:player.pos.x,y:player.pos.y,z:player.pos.z,yaw:player.yaw};
      const wasPersistent=original?.persistent,start=gridSlot(0);
      let car=original;
      if(team||!favoriteMap.has(original.key)){
        if(original){exit(true);original.persistent=true;original.trackParked=true;placeVehicle(original,back);}
        const key=team?.key??"ferrari_458";
        car=traffic.addCar(key,start.x,start.z,start.yaw,{persistent:true,color:team?.primary??favoriteMap.get(key)});
        seat(car);
      }
      placeVehicle(car,start);player.pos.copy(car.pos);world.orient(start.yaw);
      clearPractice();
      const roster=team?[
        ...teams.filter(other=>other!==team),...teams,
      ].map(other=>[other.key,other.primary]):favorites.filter(([key])=>key!==car.key).slice(0,3);
      const opponents=roster.map(([key,color],i)=>{
        const slot=i+1;
        return aiCar(key,color,-(7.5+Math.floor(slot/2)*6.35)/length,slot%2===0?-2.35:2.35,(team?28.5:23.5)+(i%3)*1.25);
      });
      race={original,car,team,back,wasPersistent,opponents,countdown:3,step:0,elapsed:0,finished:false};
      display.hidden=false;
      notify(`${team?"Fórmula · "+team.name:"Turismo"} · 3 voltas · E encerra a corrida`,4);
      ring(trackPoint(0));
    }

    function stopRace(returnCar){
      const run=race;
      race=null;display.hidden=true;ring(null);
      for(const item of run.opponents)if(traffic.cars.includes(item.car))traffic.removeCar(item.car);
      if(run.car!==run.original){
        if(player.car===run.car)exit(true);
        if(traffic.cars.includes(run.car))traffic.removeCar(run.car);
      }
      if(run.original){
        run.original.persistent=run.wasPersistent;run.original.trackParked=false;
        placeVehicle(run.original,run.back);
        if(returnCar&&player.car!==run.original)seat(run.original);
      }else if(returnCar)world.move(run.back);
      if(returnCar){
        if(run.original)player.pos.copy(run.original.pos);
        world.orient(run.back.yaw);world.checkpoint();
      }
    }

    function moveRival(rival,dt){
      const now=trackPoint(rival.progress,rival.lane),ahead=trackPoint(rival.progress+15/length,rival.lane);
      const turn=Math.acos(Math.max(-1,Math.min(1,Math.cos(ahead.yaw-now.yaw))));
      const speed=Math.max(9.2,rival.maxSpeed/(1+turn*1.17));
      rival.speed+=Math.max(-28*dt,Math.min(12*dt,speed-rival.speed));
      rival.progress+=rival.speed*dt/length;
      placeVehicle(rival.car,trackPoint(rival.progress,rival.lane),rival.speed,dt);
    }

    function advanceRace(dt){
      const run=race;
      if(player.car!==run.car){stopRace(false);return;}
      if(run.countdown>0){
        display.textContent="Largada em "+Math.ceil(run.countdown);
        run.countdown=Math.max(0,run.countdown-dt);return;
      }
      for(const rival of run.opponents)moveRival(rival,dt);
      if(run.finished)return;
      run.elapsed+=dt;
      const progress=run.step/checkpoints,goal=trackPoint(progress);
      if(near(run.car.pos,goal,8.15,2.5)){
        run.step++;
        if(run.step>laps*checkpoints){
          run.finished=true;ring(null);
          const position=1+run.opponents.filter(other=>other.progress>=laps).length;
          const record=run.team?"autodromoChicaneFormula":"autodromoChicaneTurismo";
          if(!save[record]||run.elapsed<save[record]){save[record]=run.elapsed;world.saveProfile();}
          display.textContent=`${position}º lugar · ${run.elapsed.toFixed(1)} s · E para voltar`;
          notify("Corrida concluída.",3);return;
        }
        ring(trackPoint(run.step/checkpoints));
      }
      const lap=Math.min(laps,Math.floor(Math.max(0,run.step-1)/checkpoints)+1);
      const position=1+run.opponents.filter(other=>other.progress>Math.max(0,run.step-1)/checkpoints+.017).length;
      display.textContent=`Volta ${lap}/${laps} · ${position}º/${run.opponents.length+1} · ${run.elapsed.toFixed(1)} s`;
    }

    return {gate,pit,footPoints,trackPoint,length,checkpoints,get racing(){return !!race;},get locked(){return (race?.countdown??0)>0;},
      inCar(){
        if(race)return {label:"Sair da corrida",use:()=>stopRace(true)};
        if(near(player.pos,gate,9,3))return {...gate,use:()=>openMenu(player.car)};
      },
      update(dt){servicePaddock();if(race)advanceRace(dt);else runPractice(dt);},
    };
  }

  return Object.freeze({reserve,reserved,mount,path});
})();
