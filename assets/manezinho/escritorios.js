/* Fachadas em atlas na rua. Um único andar mobiliado fica ativo por visita. */
window.MTAEscritorios = (()=>{
  "use strict";
  const floors=["Recepção","Banco da Baía","Escritório de TI","Sala de reuniões"];
  const palettes=[0x95a6a3,0xaa9979,0x667d8b,0x9c846f];

  function distributed(lots){
    const centers=[[-5,-430],[60,40],[220,-230],[480,240],[436,-1120],[725,-1277],
      [675,-160],[780,816],[-492,25],[-550,320],[-645,-165],[-884,790]];
    const buckets=centers.map(()=>[]);
    for(const lot of lots){
      let best=0,distance=Infinity;
      for(let i=0;i<centers.length;i++){
        const [x,z]=centers[i],current=Math.hypot(x-lot.b.x,z-lot.b.z);
        if(current<distance){distance=current;best=i;}
      }
      buckets[best].push({lot,distance:distance+(lot.b.y1-lot.base<13?32:0)});
    }
    for(const bucket of buckets)bucket.sort((a,b)=>a.distance-b.distance);
    const result=[];
    const depth=Math.max(...buckets.map(b=>b.length));
    for(let i=0;i<depth;i++)for(const bucket of buckets)if(bucket[i])result.push(bucket[i].lot);
    return result;
  }

  function mount(world,{title,placeBox,draw,pad}){
    const {scene,Group,Builder,Mesh,Material,PointLight,box,player,move,ground,colliders,makeColliders,
      mapPoints,cityGround,surface,notify,makePerson}=world;
    const sites=[],root=new Group(),light=new PointLight(0xffe9d2,0,19,1.95);
    root.name="Andar comercial ativo";scene.add(root,light);
    const props=new Material({color:0xdedfd3,roughness:.72});
    const navy=0x233845,wood=0x9c7958,stone=0xd4d2c3;
    const pts=[];
    let active=null,contents=null,local=null,actors=[],interactions=[],elapsed=0;
    const hit={};
    const sitePoint=(site,x,y,z,yaw=0)=>({x:site.x+x*site.c+z*site.s,z:site.z-x*site.s+z*site.c,y,yaw:site.yaw+yaw});
    const localPoint=(site,x,z)=>({x:(x-site.x)*site.c-(z-site.z)*site.s,z:(x-site.x)*site.s+(z-site.z)*site.c});
    for(const [i,entry] of distributed(world.officeLots??[]).entries()){
      const {b,base,front,shop,road}=entry;
      if(sites.some(site=>Math.hypot(site.x-b.x,site.z-b.z)<35))continue;
      const yaw=-Math.atan2(b.s_,b.c)+(front<0?Math.PI:0),s=Math.sin(yaw),c=Math.cos(yaw);
      const site={x:b.x,z:b.z,yaw,c,s,b,base,roof:b.y1,w:b.hx,d:b.hz,
        name:`${road==="bm"||world.area(b.x,b.z,base)==="Beira-Mar Norte"?"Torre Beira-Mar":"Centro Empresarial"} ${String(sites.length+1).padStart(2,"0")}`};
      const doorOffsets=shop?[b.hx*.78,-b.hx*.79]:[0,b.hx*.68,-b.hx*.68];
      const doors=doorOffsets.flatMap(offset=>[1.45,2.25].map(dist=>sitePoint(site,offset,base,b.hz+dist,Math.PI)));
      const outside=doors.find(p=>cityGround(p.x,p.z)>.16&&!colliders.pointBlocked(p.x,p.z,ground(p.x,p.z,base+3)+1.05));
      if(!outside||b.y1-base<9.3)continue;
      outside.y=ground(outside.x,outside.z,base+3);
      site.outside=outside;
      site.levels=Array.from({length:Math.min(11,Math.floor((b.y1-base-.38)/3.25))},(_,k)=>base+k*3.25);
      sites.push(site);
      const marker=new Mesh(box,props);marker.position.set(outside.x,outside.y+.026,outside.z);
      marker.scale.set(1.7,.051,1.24);marker.rotation.y=yaw;scene.add(marker);
      const label=title(scene,site.name.toUpperCase(),outside.x,outside.y+2.60,outside.z,3.75,.47,yaw);
      pts.push(label,marker);
      mapPoints.push({id:`escritorio-${i}`,label:`${site.name} · TI e banco`,icon:"E",x:outside.x,z:outside.z,color:"#a5d9ef",edge:false,arrival:6,size:4});
      if(sites.filter(o=>o.pad).length<5&&b.hx>=7.65&&b.hz>=7.65&&b.y1-base<39){
        const py=b.y1+3.15,roof=new Group();roof.position.set(b.x,py,b.z);roof.rotation.y=yaw;scene.add(roof);
        pad(roof,0,0,0,14.8,14.8);
        surface({name:"Heliponto · "+site.name,cx:b.x,cz:b.z,ang:-yaw,hl:7.38,hw:7.38,h:()=>py,tol:.45,deck:true});
        site.pad=sitePoint(site,0,py,-4.7,0);
        title(roof,"ELEVADOR",0,1.15,-6.82,2,.29,0);
        mapPoints.push({id:`escritorio-heliponto-${i}`,label:"Heliponto · "+site.name,icon:"H",x:b.x,z:b.z,color:"#99efd7",edge:false,arrival:7,size:4});
      }
      if(sites.length>=22)break;
    }

    const menu=document.createElement("dialog");menu.id="elevador-escritorio";
    menu.className="mta-office-menu";
    const menuTitle=document.createElement("h2"),buttons=document.createElement("div"),close=document.createElement("button");
    close.textContent="Fechar";close.type="button";close.addEventListener("click",()=>menu.close());
    menu.append(menuTitle,buttons,close);document.body.append(menu);
    menu.addEventListener("close",world.focusGame);
    const tenant=level=>level<0?"Rua":level===0?floors[0]:floors[1+(level-1)%3];
    function elevator(){
      if(!active)return;
      const {site,index}=active;
      menuTitle.textContent=site.name+" · Elevador";
      buttons.replaceChildren();
      function add(text,action,disabled=false){
        const b=document.createElement("button");b.type="button";b.textContent=text;b.disabled=disabled;
        b.addEventListener("click",()=>{menu.close();action();});buttons.append(b);
      }
      add("Rua",()=>leave(site.outside));
      for(let i=0;i<site.levels.length;i++)add(`${i===0?"Térreo comercial":i+"º andar"} · ${tenant(i)}`,()=>enter(site,i),i===index);
      if(site.pad)add("Heliponto da cobertura",()=>leave(site.pad));
      world.releaseControls();menu.showModal();
    }
    function clear(){
      if(!contents)return;
      for(const {actor} of actors){actor.root.removeFromParent();actor.dispose();}
      const materials=new Set(),geometry=new Set(),textures=new Set();
      contents.traverse(o=>{if(o.isMesh){if(o.geometry!==box)geometry.add(o.geometry);if(o.material){materials.add(o.material);if(o.material.map)textures.add(o.material.map);}}});
      // A malha criada por draw usa o material compartilhado dos outros interiores.
      materials.delete(contents.userData.batchedMaterial);
      for(const item of geometry)item.dispose();for(const item of materials)item.dispose();for(const item of textures)item.dispose();
      root.remove(contents);contents=null;actors=[];interactions=[];local=null;light.intensity=0;
    }
    function leave(point){clear();active=null;move(point);}
    function enter(site,index){
      clear();active={site,index,y:site.levels[index]};
      const W=site.w-.24,D=site.d-.24,H=3.12,b=new Builder(),kind=tenant(index),level=active.y;
      const tint=palettes[floors.indexOf(kind)];
      const group=new Group();contents=group;root.add(group);
      root.position.set(site.x,level,site.z);root.rotation.y=site.yaw;local=makeColliders();
      const put=(x,y,z,w,h,d,color)=>placeBox(b,x,y,z,w,h,d,color);
      function solid(x,y,z,w,h,d,color){put(x,y,z,w,h,d,color);local.addBox(x,z,w/2,d/2,0,y-h/2,y+h/2,"escritório");}
      function action(x,z,label,use,range=1.65){interactions.push({x,z,label,use,range});}
      function person(x,z,yaw,line,walking=0){
        const seed=8000+index*17+actors.length+Math.round(site.x);
        const actor=makePerson(seed);
        actor.root.position.set(x,0,z);actor.root.rotation.y=yaw;group.add(actor.root);
        actors.push({actor,x,z,yaw,walking});
        if(line)action(x,z,"Conversar",()=>notify(line,3.6),2.2);
      }
      put(0,-.12,0,W*2,.24,D*2,tint);put(0,H+.09,0,W*2,.19,D*2,0xe1e0d4);
      for(const s of [-1,1]){
        solid(s*W,H/2,0,.13,H,D*2,stone);
        solid(0,H/2,s*D,W*2,H,.13,stone);
        put(s*(W-.12),.15,0,.10,.29,2*D,darkColor());
        for(let z=-D+1.4;z<D;z+=3.4)put(s*(W-.09),1.70,z,.040,1.22,2.53,0x70919e);
        for(let z=-D+2;z<D;z+=3.45)put(s*W*.53,H-.05,z,2.88,.075,.47,0xfff2cd);
      }
      const lift=D-1.62;
      put(0,.018,lift,3.2,.03,1.88,0x819196);
      title(group,"ELEVADOR",0,2.25,D-.13,2.2,.40,Math.PI);
      action(0,lift,"Escolher andar",elevator,1.42);
      if(index===0){
        solid(0,.57,-D*.48,W*.92,1.14,1.0,wood);
        title(group,"RECEPÇÃO",0,2.01,-D*.48,2.9,.43);
        person(-1,-D*.64,0,"O banco e os escritórios ficam nos andares de cima. Pode usar o elevador.");
        for(const s of [-1,1])solid(s*(W-1.35),.46,.85,.76,.92,D*.55,navy);
        action(2.3,lift,"Sair para a rua",()=>leave(site.outside));
      }else if(kind===floors[1]){
        for(let i=-1;i<=1;i++){
          const x=i*W*.52,z=-D*.44;
          solid(x,.56,z,W*.44,1.12,.89,wood);
          put(x,1.32,z,.55,.35,.12,navy);
          person(x,z-1.16,0,i===0?"Pode fazer depósitos e saques no caixa do jogo.":null);
          action(x,z+.90,"Usar caixa · Banco da Baía",()=>world.bank({name:"Banco da Baía"}));
        }
        for(const s of [-1,1])solid(s*(W-1.35),.47,1.1,1.11,.94,3.75,0x596f72);
        title(group,"BANCO DA BAÍA",0,2.52,-D+.25,4.8,.51);
      }else if(kind===floors[2]){
        for(const s of [-1,1])for(let i=0;i<4;i++){
          const x=s*W*.45,z=-D*.67+i*D*.40;
          solid(x,.34,z,2.05,.68,.86,wood);
          put(x,.91,z-.19,.75,.44,.098,0x102a38);
          put(x,.93,z-.131,.62,.32,.028,i%2?0x3d6d8c:0x427f78);
          put(x,.713,z+.22,.40,.030,.16,darkColor());
          put(x,.41,z+.83,.57,.74,.57,navy);
        }
        person(-W*.45,D*.53,0,"A equipe está fechando o sistema do porto hoje.",.29);
        person(W*.44,-D*.83,0,"O servidor reserva já está rodando.");
        action(0,-D*.71,"Ver painel de TI",()=>notify("Porto da Ilha · serviços operacionais. Cópia de segurança concluída.",3.6));
        title(group,"CENTRO DE TECNOLOGIA",0,2.52,-D+.25,4.82,.49);
      }else{
        solid(0,.43,-.80,W*.65,.86,D*.98,wood);
        for(const s of [-1,1])for(let i=-2;i<=2;i++)put(s*(W*.32+.62),.44,-.8+i*D*.19,.65,.88,.57,navy);
        person(-W*.58,-D*.77,1.32,"Tem reunião de planejamento hoje à tarde.");
        person(W*.65,.80,-1.34,null,.24);
        title(group,"SALA DE REUNIÕES",0,2.51,-D+.25,4.75,.46);
      }
      draw(b,group,kind);group.userData.batchedMaterial=group.children.at(-1).material;
      light.position.set(site.x,level+2.80,site.z);light.intensity=31;
      move(sitePoint(site,0,level,lift-1.88,Math.PI));
    }
    function darkColor(){return 0x33424a;}
    function onFoot(){
      if(active){
        const p=localPoint(active.site,player.pos.x,player.pos.z);
        let best=null,gap=Infinity;
        for(const a of interactions){const d=Math.hypot(p.x-a.x,p.z-a.z);if(d<a.range&&d<gap){best=a;gap=d;}}
        return best;
      }
      for(const site of sites){
        if(Math.abs(player.pos.y-site.outside.y)<1.17&&Math.hypot(player.pos.x-site.outside.x,player.pos.z-site.outside.z)<1.27)
          return {label:"Entrar · "+site.name,use:()=>enter(site,0)};
        if(site.pad&&Math.abs(player.pos.y-site.pad.y)<1.1&&Math.hypot(player.pos.x-site.pad.x,player.pos.z-site.pad.z)<2.0)
          return {label:"Descer ao escritório",use:()=>enter(site,0)};
      }
      return null;
    }
    function floorAt(x,z,ceiling){
      if(!active||active.y>ceiling+.18)return -Infinity;
      const p=localPoint(active.site,x,z);
      return Math.abs(p.x)<active.site.w&&Math.abs(p.z)<active.site.d?active.y:-Infinity;
    }
    function resolve(x,z,radius,y,height){
      if(!active)return null;
      const p=localPoint(active.site,x,z),r=local.resolve(p.x,p.z,radius,y-active.y,height,hit);
      return r.hit?sitePoint(active.site,r.x,y,r.z):null;
    }
    function blocked(x,z,y){
      if(!active)return false;
      const p=localPoint(active.site,x,z);return local.pointBlocked(p.x,p.z,y-active.y);
    }
    function update(dt){
      elapsed+=dt;
      for(const marker of pts)marker.visible=Math.hypot(marker.position.x-player.pos.x,marker.position.z-player.pos.z)<200;
      if(!active)return;
      const p=localPoint(active.site,player.pos.x,player.pos.z);
      if(player.mode!=="foot"||Math.abs(player.pos.y-active.y)>4.15||Math.abs(p.x)>active.site.w+1||Math.abs(p.z)>active.site.d+1){clear();active=null;return;}
      for(const {actor,x,z,yaw,walking} of actors){
        actor.root.position.x=x+Math.sin(elapsed*walking)*walking*1.7;
        actor.root.rotation.y=yaw+Math.sin(elapsed*.45)*.20;
        actor.pose(dt,{mode:walking?"walk":"idle",speed:walking? .46:0});
      }
    }
    return {sites,onFoot,floorAt,resolve,blocked,update,get active(){return active;},get name(){return active?.site.name;},
      cameraBounds:()=>active?{floor:active.y,ceiling:active.y+3.12}:null};
  }
  return Object.freeze({mount});
})();
