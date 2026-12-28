/* Embarque, convés móvel e helipontos são compartilhados pela frota. */
window.MTAMaritima=(()=>{
  "use strict";

  function pad(world,style,parent,x,y,z,w,d){
    const b=new world.Builder(),mark=0xe7eee2;
    const box=(lx,ly,lz,a,h,c,color,yaw=0)=>style.placeBox(b,x+lx,y+ly,z+lz,a,h,c,color,yaw);
    box(0,-.075,0,w,.18,d,0x3b514e);
    for(const s of [-1,1]){
      box(s*1.18,.028,0,.35,.034,3.31,mark);
      box(s*(w*.43),.026,0,.125,.034,d*.80,0xdeb87d);
      box(0,.026,s*d*.43,w*.86,.034,.125,0xdeb87d);
    }
    box(0,.028,0,2.68,.034,.33,mark);
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16,r=Math.min(w,d)*.367;
      box(Math.sin(a)*r,.025,Math.cos(a)*r,.69,.032,.109,mark,a);
    }
    style.draw(b,parent,"Heliponto · sinalização de pouso");
  }

  function mount(world,style){
    let aboard=null;
    const hullSamples=[[0,-52],[0,53]];
    for(let z=-42;z<=43;z+=8.5){
      const width=Math.abs(z)>33?7.8:9.8;
      hullSamples.push([-width,z],[0,z],[width,z]);
    }
    const fleet={
      isAboard:id=>aboard===id,
      board(id){
        if(aboard)return false;
        if(world.player.mode==="car")world.exit(true);
        world.player.mode="foot";world.player.standCar=null;aboard=id;return true;
      },
      release(id){if(aboard===id)aboard=null;},
      cruiseSpeed(limit,position,length){
        return Math.min(limit,.95+Math.max(0,Math.min(position,length-position))*.063);
      },
      canSail(id,x,z,yaw,scale){
        const c=Math.cos(yaw),s=Math.sin(yaw);
        for(const [lx,lz] of hullSamples){
          if(!world.cruiseWater(x+scale*(c*lx+s*lz),z+scale*(-s*lx+c*lz)))return false;
        }
        for(const vessel of vessels){
          if(vessel.id===id||Math.hypot(vessel.deck.position.x-x,vessel.deck.position.z-z)>135)continue;
          const dx=vessel.deck.position.x-x,dz=vessel.deck.position.z-z;
          const heading=vessel.deck.rotation.y,ac=Math.cos(heading),as=Math.sin(heading);
          const xc=Math.abs(Math.cos(heading-yaw)),xs=Math.abs(Math.sin(heading-yaw));
          const w=10.25*scale,l=48*scale,b=vessel.hull;
          if(Math.abs(dx*c-dz*s)>w+b.w*xc+b.l*xs||Math.abs(dx*s+dz*c)>l+b.w*xs+b.l*xc)continue;
          if(Math.abs(dx*ac-dz*as)<=b.w+w*xc+l*xs&&Math.abs(dx*as+dz*ac)<=b.l+w*xs+l*xc)return false;
        }
        return true;
      },
      people(parent,stops){
        let cast=null,t=0,wait=0;
        return {update(dt,near){
          if(!near){if(cast)for(const p of cast)p.actor.root.visible=false;return;}
          t+=dt;wait+=dt;
          if(!cast)cast=stops.slice(0,world.quality==="baixa"?5:10).map(([x,y,z,yaw,pace],i)=>{
            const actor=world.makePerson(9210+i*23+Math.floor(parent.position.z*.47));
            actor.root.position.set(x,y,z);parent.add(actor.root);return {actor,x,z,yaw,pace};
          });
          if(wait<.052)return;
          for(let i=0;i<cast.length;i++){
            const {actor,x,z,yaw,pace}=cast[i],phase=t*.46+i;
            actor.root.visible=true;actor.root.position.x=x;
            actor.root.position.z=z+Math.sin(phase)*pace;
            actor.root.rotation.y=pace?(Math.cos(phase)>0?0:Math.PI):yaw;
            actor.pose(wait,{mode:pace?"walk":"idle",speed:pace*.53});
          }
          wait=0;
        }};
      },
    };
    style={...style,pad:(...args)=>pad(world,style,...args)};
    const {chart,buildPier}=window.MTACruzeiro;
    // Ilha real: os mesmos navios, com cais e rotas de ilha/mar.js
    const ilha=window.MTAIlhaMar?.navios,antes=world.scene.children.length;
    const daqui=config=>{
      const n=ilha?.[config.id];
      return n?{...config,name:n.nome??config.name,dock:{x:n.x,z:n.z,yaw:Math.PI,shore:1},moored:!n.rota,route:n.rota,
        paths:{baia:n.rota},cais:n.cais??null,local:n.cais?"neste cais":"ao largo"}:config;
    };
    const mountCargo=config=>window.MTACargueiro.mount(world,style,kits,daqui(config));
    const main=window.MTACruzeiro.mount(world,style,fleet,daqui({id:"floripa-atlantico"}));
    const resort=window.MTACruzeiro.mount(world,style,fleet,daqui({id:"costa-esmeralda",name:"Costa Esmeralda",scale:1.13,
      moored:true,dock:{x:-108,z:-755,yaw:Math.PI}}));
    const kits={chart,buildPier,fleet};
    const cargo=mountCargo({id:"cargueiro-ilha-sul"});
    const dockCargo=mountCargo({id:"cargueiro-beiramar",name:"Cargueiro da Beira-Mar",
      moored:true,dock:{x:-92,z:-648,yaw:Math.PI,shore:1}});
    const south=mountCargo({id:"cargueiro-sao-jose",name:"Cargueiro São José",scale:1.10,
      dock:{x:-395,z:429,yaw:0,shore:-1},route:[[-395,429],[-395,498],[-356,653],[-322,825],[-264,1060],
        [-195,1265],[-117,1253],[-167,952],[-184,681],[-219,453],[-286,340],[-357,327],[-395,372]]});
    const ferries=[
      {id:"catamara-beiramar",name:"Catamarã Beira-Mar",cat:true,moored:true,dock:{x:-86,z:-535,yaw:Math.PI,shore:1}},
      {id:"catamara-estreito",name:"Catamarã do Estreito",cat:true,dock:{x:-365,z:-232,yaw:Math.PI,shore:-1},
        route:[[-365,-232],[-365,-316],[-388,-523],[-427,-708],[-580,-945],[-574,-1100],[-421,-1122],[-282,-925],[-207,-693],[-238,-456],[-271,-307],[-319,-174],[-353,-164]]},
      {id:"catamara-baia-sul",name:"Catamarã Baía Sul",cat:true,dock:{x:-102,z:257,yaw:0,shore:1},
        route:[[-102,257],[-101,340],[-137,571],[-179,803],[-284,868],[-355,756],[-375,555],[-331,375],[-286,282],[-193,233],[-127,222]]},
      ...ilha?[{id:"catamara-lagoa",cat:true},{id:"catamara-ingleses",cat:true}]:[],
    ].map(mountCargo);
    const patrols=[
      {id:"guarda-da-baia",name:"Patrulha Guarda da Baía",naval:true,moored:true,
        dock:{x:-142,z:-217,yaw:Math.PI,shore:1}},
      {id:"patrulha-beiramar",name:"Patrulha Atlântico",naval:true,dock:{x:-269,z:-412,yaw:Math.PI,shore:1},
        route:[[-269,-412],[-273,-492],[-299,-660],[-325,-915],[-435,-1091],[-462,-1180],[-396,-1243],[-311,-1130],[-192,-843],[-176,-579],[-182,-383],[-230,-343],[-260,-355]]},
      {id:"corveta-baia-sul",name:"Corveta Baía Sul",naval:true,dock:{x:-360,z:281,yaw:0,shore:-1},
        route:[[-360,281],[-366,365],[-334,523],[-290,774],[-218,887],[-156,757],[-150,560],[-190,381],[-256,278],[-309,239]]},
    ].map(mountCargo);
    if(ilha)for(const o of world.scene.children.slice(antes))o.userData.ilhaMar=true;   // ilha-mundo.js mantém em cena
    const vessels=[main,resort,cargo,dockCargo,south,...ferries,...patrols];
    const get=()=>vessels.find(v=>v.id===aboard);
    const first=method=>{
      for(const vessel of vessels){const action=vessel[method]?.();if(action)return action;}
      return null;
    };
    const padAt=(x,z,y)=>{
      let nearest=null;
      for(const vessel of vessels){
        const height=vessel.helipad?.(x,z,y);
        if(height!=null&&(!nearest||height>nearest.height))nearest={height,vessel};
      }
      return nearest;
    };
    function update(dt,controls){
      const grounded=[];
      for(const car of world.traffic.cars){
        if(!car.isHeli||!car.onGround)continue;
        const pad=padAt(car.pos.x,car.pos.z,car.pos.y+.5);
        if(!pad||Math.abs(car.pos.y-pad.height)>.54)continue;
        const ship=pad.vessel.deck,from=car.pos.clone();
        grounded.push({car,ship,point:ship.worldToLocal(from),heading:ship.rotation.y});
      }
      for(const v of vessels)v.update(dt,v.id===aboard?controls:null);
      for(const {car,ship,point,heading} of grounded){
        ship.localToWorld(point);car.pos.copy(point);car.yaw+=ship.rotation.y-heading;car.sync();
      }
    }
    function disembarkHeli(){
      const car=world.player.car;
      if(!car?.isHeli||!car.onGround||Math.abs(car.speed)>.65)return null;
      const found=padAt(car.pos.x,car.pos.z,car.pos.y+.45);
      if(!found||Math.abs(car.pos.y-found.height)>.4)return null;
      const {vessel}=found;
      return {label:"Desembarcar no heliponto · "+vessel.name,use(){
        if(fleet.board(vessel.id))vessel.helipadExit();
      }};
    }
    return {vessels,main,cargo,ferries,patrols,update,padAt,disembarkHeli,
      get aboard(){return !!aboard;},get vessel(){return get()?.name;},get atHelm(){return !!get()?.atHelm;},
      onFoot:()=>aboard?get()?.onFoot():first("onFoot"),
      fromBoat(){
        const p=world.player;
        if(aboard||p.mode==="car"&&(!p.car?.isBoat||Math.abs(p.car.speed)>4.3))return null;
        return first("fromBoat");
      },
      floorAt:(...args)=>get()?.floorAt(...args)??-Infinity,
      resolve:(...args)=>get()?.resolve(...args),blocked:(...args)=>get()?.blocked(...args),cameraBounds:(...args)=>get()?.cameraBounds(...args),
    };
  }
  return Object.freeze({mount,pad});
})();
