/* Edifícios CC0 em lotes fixos e mobiliário das igrejas. */
window.MTAArchitecture = (() => {
  "use strict";

  const sites = [
    // modelo, x, z, ângulo da frente do lote, largura, profundidade, altura
    ["apartamento", -83.3, -198.2, -1.6374, 12, 13, 16.2],
    ["apartamento", -33.9, -209.5, 1.5042, 11.8, 12, 15.9],
    ["vila", 346, -1367, Math.PI, 11, 10, 6.7],
    ["vila", 330, -1409, 0, 10.7, 10.3, 6.5],
    ["predio_pastilha", -552, 236, -Math.PI / 2, 10, 11, 12],
    ["predio_pastilha", -902.7, 123, -1.4013, 10, 11, 12],
    ["sobrado", -541, 260, -Math.PI / 2, 9, 10, 6.6],
    ["sobrado", 369, 760.8, 1.3495, 9, 10, 6.4],
    ["padaria", 879, 800, -Math.PI / 2, 10, 9, 6.3],
    ["padaria", -906.1, 82.6, -1.3617, 10, 9, 6.3],
    ["quartel", 359.6, 746.5, 1.3495, 14.5, 12, 8.4],
    ["oficina", 362, 729.6, 1.3495, 12, 9.4, 5.8],
    ["escritorio", 41, 159, Math.PI / 2, 11, 11, 15.5],
    ["sobrado_grafite", 337.5, -1346, -Math.PI / 2, 7.7, 8.9, 10.4],
    ["sobrado_grafite", 920.5, 749, 1.5208, 7.7, 8.9, 9.9],
  ].map(([key,x,z,angle,w,d,h]) => ({
    key,x,z,angle,w,d,h, c:Math.cos(angle), s:Math.sin(angle),
  }));
  const residences = new Set(["apartamento","torre_beira","vila","sobrado","sobrado_grafite"]);

  function traceCamera(boxes,eye,forward,range) {
    const o=[eye.x,eye.y,eye.z],dir=[-forward.x,-forward.y,-forward.z];
    let distance=range;
    for(const box of boxes){
      let near=-Infinity,far=distance;
      for(let axis=0;axis<3;axis++){
        const radius=box[axis+3]+.13,delta=box[axis]-o[axis],speed=dir[axis];
        if(Math.abs(speed)<1e-6){
          if(Math.abs(delta)>radius){far=-1;break;}
          continue;
        }
        const a=(delta-radius)/speed,b=(delta+radius)/speed;
        near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));
        if(far<near)break;
      }
      if(near>=0&&far>=near)distance=Math.max(.07,Math.min(distance,near-.04));
    }
    return distance;
  }

  function mountResidence(instance,col,groundAt,tools) {
    const {site,root}=instance;
    const {Builder,Mesh,Material,box,matrix,tint,surface,rooms}=tools;
    const y=root.position.y,W=site.w/2,D=site.d/2;
    const levels=Math.max(2,Math.min(5,Math.round(site.h/3.0))),rise=site.h/levels;
    const walls={cream:0xe4e0d8,stone:0xb4a896,frame:0x424950,oak:0xa88867,glass:0x748d98,rail:0x52656e};
    const from=(x,z)=>[site.x+x*site.c-z*site.s,site.z+x*site.s+z*site.c];
    const cameraBoxes=[],solidBuilder=new Builder(),glassBuilder=new Builder();
    const roomMeshMaterial=new Material({vertexColors:true,roughness:.84});
    const glazing=new Material({vertexColors:true,roughness:.26,transparent:true,opacity:.38,depthWrite:false});
    function piece(x,h,z,w,l,d,color, options={}){
      const batch=options.glass?glassBuilder:solidBuilder;
      batch.add(box,matrix(x,h,z,0,w,l,d,options.pitch??0),tint(color));
      if(options.hit){
        const [px,pz]=from(x,z);
        col.addBox(px,pz,w/2,d/2,site.angle,y+h-l/2,y+h+l/2,options.hit);
      }
      if(options.camera!==false&&!options.pitch)cameraBoxes.push([x,h,z,w/2,l/2,d/2]);
    }
    function floor(x,z,w,d,h,label){
      piece(x,h-.095,z,w,.19,d,walls.stone);
      const [px,pz]=from(x,z);
      surface({name:label,cx:px,cz:pz,ang:site.angle,hl:w/2,hw:d/2,h:()=>y+h,tol:.21});
    }
    function rail(x,z,w,d,h){
      piece(x,h+.58,z,w,.96,d,walls.glass,{glass:true,hit:"guarda-corpo"});
      piece(x,h+1.08,z,w+.02,.08,d+.025,walls.rail);
    }
    const left=-W+.21,inner=left+2.63,outer=left+.98;
    const hall=.67,turn=-D+1.43,mid=turn-.60,gap=left+3.50;
    function stepRun(x,start,end,h){
      const count=9,tread=Math.abs(end-start)/count,dir=Math.sign(end-start),stepRise=rise/2/count;
      for(let i=0;i<count;i++){
        const z=start+dir*tread*(i+.5),top=h+stepRise*(i+1);
        floor(x,z,1.49,tread+.016,top,"escada interna");
        piece(x,top+.008,z-dir*(tread*.5-.032),1.46,.014,.042,walls.frame,{camera:false});
      }
      const length=Math.abs(end-start),middle=(start+end)*.5,pitch=-dir*Math.atan2(rise/2,length);
      for(const side of [-1,1]){
        const edge=x+side*.743;
        piece(edge,h+rise*.25+.93,middle,.048,.061,Math.hypot(length,rise/2),walls.rail,{pitch});
        for(let i=0;i<3;i++){
          const z=start+(end-start)*(i+.5)/3;
          piece(edge,h+rise*(i+.5)/6+.48,z,.052,.96,.054,walls.rail,{camera:false});
          const [px,pz]=from(edge,z);
          col.addBox(px,pz,.054,length/6+.02,site.angle,y+h+rise*i/6-.12,y+h+rise*(i+1)/6+1.03,"corrimão");
        }
      }
    }
    for(let i=0;i<=levels;i++){
      const h=i*rise;
      if(i===0)floor(0,0,site.w,site.d,0,"sala");
      else{
        floor(0,(hall+D)/2,site.w,D-hall,h,"andar visitável");
        floor((gap+W)/2,(hall-D)/2,W-gap,hall+D,h,"andar visitável");
      }
      if(i===levels){
        rail(0,D-.07,site.w-.16,.10,h);
        for(const side of [-1,1])rail(side*(W-.08),0,.10,site.d,h);
        if(W>gap)rail((gap+W)*.5,-D+.08,W-gap,.10,h);
        rail((gap+W)*.5,hall-.08,W-gap,.10,h);
        rail(gap-.07,(hall-D)*.5,.10,hall+D,h);
        break;
      }
      const middle=h+rise*.5;
      const doorHalf=i===0?1.18:1.01;
      for(const side of [-1,1]){
        piece(side*(W-.11),h+rise*.5,0,.22,rise,site.d,walls.cream,{hit:"parede"});
        const width=W-doorHalf;
        if(i===0)piece(side*(doorHalf+width*.5),h+rise*.5,D-.10,width,rise,.20,walls.cream,{hit:"fachada"});
        else{
          piece(side*(doorHalf+width*.5),h+.41,D-.10,width,.82,.20,walls.cream,{hit:"parede"});
          piece(side*(doorHalf+width*.5),h+1.59,D-.10,width,1.52,.08,walls.glass,{glass:true,hit:"janela"});
          piece(side*(doorHalf+width*.5),h+(rise+2.35)*.5,D-.10,width,rise-2.35,.20,walls.cream,{hit:"parede"});
        }
      }
      piece(0,h+(rise+2.29)*.5,D-.10,doorHalf*2,rise-2.29,.21,walls.frame,{hit:"verga"});
      piece(0,h+rise*.5,-D+.11,site.w,rise,.22,walls.cream,{hit:"parede"});
      if(i===0)floor(0,D+.24,2.30,.52,0,"soleira");
      else{
        floor(0,D+.71,site.w-.46,1.54,h,"sacada");
        rail(0,D+1.38,site.w-.46,.10,h);
        for(const side of [-1,1])rail(side*(W-.24),D+.70,.10,1.46,h);
      }
      piece(W-1.47,h+.32,.14,1.98,.64,.84,walls.oak,{hit:"aparador"});
      piece(W-1.47,h+.60,-.28,1.98,.30,.20,0x68777b);
      stepRun(inner,hall,turn,h);
      floor((inner+outer)*.5,mid,3.23,1.20,middle,"patamar");
      rail((inner+outer)*.5,mid-.58,3.23,.07,middle);
      stepRun(outer,turn,hall,middle);
      if(W>gap)rail(gap-.06,(hall-D)*.5,.10,hall+D,h);

      rooms.push({x:site.x,z:site.z,c:site.c,s:site.s,hx:W,hz:D,y0:y+h-.11,y1:y+h+rise,
        gf:y+h+rise-.19,name:site.title,
        camera(position){
          const dx=position.x-site.x,dz=position.z-site.z;
          const x=dx*site.c+dz*site.s,z=dz*site.c-dx*site.s;
          const stairs=x<gap&&z<hall;
          const base=stairs?groundAt(position.x,position.z,position.y+.15):y+h;
          return {floor:base,ceiling:stairs?base+rise-.18:y+h+rise-.19,stairs,
            trace(eye,forward,distance){
              const ex=eye.x-site.x,ez=eye.z-site.z;
              return traceCamera(cameraBoxes,
                {x:ex*site.c+ez*site.s,y:eye.y-y,z:ez*site.c-ex*site.s},
                {x:forward.x*site.c+forward.z*site.s,y:forward.y,z:forward.z*site.c-forward.x*site.s},distance);
            }};
        }});
    }
    for(const [builder,material] of [[solidBuilder,roomMeshMaterial],[glassBuilder,glazing]]){
      const mesh=new Mesh(builder.build(),material);
      mesh.castShadow=material!==glazing;mesh.receiveShadow=true;root.add(mesh);
    }
    const [ix,iz]=from(0,D-1.12),[ox,oz]=from(0,D+1.20);
    const outside={x:ox,z:oz,y:groundAt(ox,oz,y+1),yaw:-site.angle};
    return {name:site.title,inside:{x:ix,z:iz,y,yaw:Math.PI-site.angle},outside,levels};
  }

  const fromBrazilKit = new Set(["predio_pastilha", "sobrado", "padaria", "quartel"]);
  const siteList = () => sites.filter(site => site.x >= -400 || window.MTAMainland);
  const furniture = new Map();

  function prepare(flatten, protect) {
    for (const site of siteList()) {
      flatten({name:site.key, cx:site.x, cz:site.z, ang:site.angle, hl:site.w/2+.4, hw:site.d/2+.4, blend:5});
      protect.push([site.x,site.z,Math.hypot(site.w/2,site.d/2)+.9]);
    }
  }

  function reserved(x,z,radius) {
    for (const site of sites) {
      if (site.x < -400 && !window.MTAMainland) continue;
      const dx=x-site.x,dz=z-site.z;
      if(Math.abs(dx)>12+radius||Math.abs(dz)>12+radius)continue;
      const u=Math.max(0,Math.abs(dx*site.c+dz*site.s)-site.w/2-.8);
      const v=Math.max(0,Math.abs(-dx*site.s+dz*site.c)-site.d/2-.8);
      if(u*u+v*v<radius*radius)return true;
    }
    return false;
  }

  function load(key) {
    return window.MTALocalModels.load("arq-"+key);
  }

  async function prepareFurniture() {
    await Promise.all(["banco","altar"].map(async key => {
      const source=await load(key);
      if(source)furniture.set(key,source);
    }));
  }

  function mount(scene, camera, col, groundAt, tools) {
    const {Box,Vector,Mesh,Material,BoxGeometry,Group}=tools;
    const materials={
      wall:new Material({color:0xb6b6af,roughness:.9}),
      trim:new Material({color:0x515d64,roughness:.81}),
    };
    const oneBox=new BoxGeometry(1,1,1);
    const instances=siteList().map(site => {
      const y=groundAt(site.x,site.z)+.035;
      const root=new Group();
      root.name="edifício:"+site.key;
      root.position.set(site.x,y,site.z);root.rotation.y=-site.angle;
      scene.add(root);
      if(residences.has(site.key)&&tools.surface){
        const title=site.key==="apartamento"||site.key==="torre_beira"?"Apartamentos da Beira-Mar":"Sobrado da Ilha";
        const instance={site:{...site,title},root,walkable:true};
        instance.access=mountResidence(instance,col,groundAt,tools);
        return instance;
      }
      col.addBox(site.x,site.z,site.w*.48,site.d*.47,site.angle,y-.65,y+site.h,"fachada");
      const distant=new Group();
      const shell=new Mesh(oneBox,materials.wall);
      shell.position.y=site.h*.49;shell.scale.set(site.w*.98,site.h,site.d*.97);
      shell.receiveShadow=true;
      const roof=new Mesh(oneBox,materials.trim);
      roof.position.y=site.h;roof.scale.set(site.w,.16,site.d);
      distant.add(shell,roof);
      root.add(distant);
      return {site,root,distant,model:null,requested:false};
    });
    let nextCheck=0;

    function fit(instance,source) {
      const {site,root}=instance;
      const visual=new Group();
      const model=source.clone(true);
      if(fromBrazilKit.has(site.key))model.rotation.y+=Math.PI;
      visual.add(model);visual.updateMatrixWorld(true);
      const bounds=new Box().setFromObject(visual),size=bounds.getSize(new Vector()),center=bounds.getCenter(new Vector());
      if(Math.min(size.x,size.y,size.z)<.001)return;
      model.position.set(-center.x,-bounds.min.y,-center.z);
      visual.scale.set(site.w/size.x,site.h/size.y,site.d/size.z);
      model.traverse(node=>{if(node.isMesh){node.castShadow=true;node.receiveShadow=true;}});
      root.add(visual);instance.model=visual;
      visual.visible=false;
    }

    return {
      instances, entrances:instances.filter(instance=>instance.walkable).map(instance=>instance.access),
      update(dt) {
        nextCheck-=dt;
        if(nextCheck>0)return;
        nextCheck=.28;
        for(const instance of instances){
          const {site,root,distant,model}=instance;
          const distance=Math.hypot(camera.position.x-site.x,camera.position.z-site.z);
          root.visible=distance<860;
          if(instance.walkable)continue;
          if(distance<320&&!instance.requested){
            instance.requested=true;
            load(site.key).then(source=>{ if(source)fit(instance,source); });
          }
          const near=Boolean(model)&&distance<(model.visible?230:205);
          if(model)model.visible=near;
          distant.visible=!near;
        }
      },
    };
  }

  function furnish(key, placements, scene, tools) {
    const source=furniture.get(key);
    if(!source||!placements.length)return;
    const {Box,Vector,InstancedMesh,matrix,cull}=tools;
    const bounds=new Box().setFromObject(source);
    const size=bounds.getSize(new Vector()),center=bounds.getCenter(new Vector());
    const centerFloor=matrix(-center.x,-bounds.min.y,-center.z,0,1,1,1);
    source.updateMatrixWorld(true);
    const matrices=placements.map(({x,y,z,yaw,w,h,d})=>
      matrix(x,y,z,yaw,w/size.x,h/size.y,d/size.z).multiply(centerFloor));
    source.traverse(part=>{
      if(!part.isMesh)return;
      const mesh=new InstancedMesh(part.geometry,part.material,matrices.length);
      mesh.name="igreja:"+key;mesh.receiveShadow=true;
      for(const [i,transform] of matrices.entries())mesh.setMatrixAt(i,transform.clone().multiply(part.matrixWorld));
      mesh.computeBoundingSphere();
      scene.add(mesh);cull(mesh,105);
    });
  }

  function drawHouse(box, w, d, floor, floors, variant) {
    const [plaster,graphite,stone]=[
      [0xeeeae1,0x363a3e,0xae9b88],
      [0xe5e7e4,0x4c5359,0xc0b6a5],
      [0xf0efeb,0x292e35,0x878680],
      [0xdedbd3,0x4b4b47,0xb3a393],
    ][variant%4];
    const height=floor*floors, front=d*.5;
    const bay=Math.min(2.5,w*.34);
    const left=-w*.5+bay*.5+.23;
    const glass=[0x344c59,0x506877,0x74868b][variant%3];
    box(0,height*.5-.47,0,w,height+.94,d,plaster);
    box(0,.06,0,w+.06,.40,d+.06,stone);
    box(left,height*.5,front+.065,bay,height,.16,graphite);
    box(0,height+.07,0,w+.19,.15,d+.20,graphite);
    for(const side of [-1,1]){
      box(side*(w*.5-.08),height+.31,0,.17,.49,d+.06,graphite);
      box(0,height+.31,side*(front-.055),w+.05,.49,.17,graphite);
    }
    box(0,height+.565,0,w+.25,.055,d+.23,stone);
    const span=Math.max(1.3,w-bay-.94);
    const right=left+bay*.5+span*.5+.27;
    const window=(x,y,z,w,h)=>{
      box(x,y,z,w+.12,h+.15,.10,graphite);
      box(x,y+.012,z+.052,w-.03,h-.035,.026,glass);
      box(x,y,z+.070,.04,h,.04,graphite);
      box(x,y-h*.5-.082,z+.035,w+.22,.075,.18,stone);
    };
    box(left,1.06,front+.15,1.13,2.12,.12,0x373231);
    box(left+.35,1.02,front+.239,.036,.54,.042,0xbcc0bf);
    if(variant%3!==1){
      box(right,.99,front+.057,span*.82,1.85,.11,graphite);
      for(let i=0;i<8;i++)box(right,.18+.224*i,front+.119,span*.81,.021,.024,stone);
    }else window(right,1.55,front+.083,span*.84,1.43);
    for(let level=1;level<floors;level++){
      const base=level*floor;
      window(left,base+1.54,front+.17,bay*.63,1.25);
      window(right,base+1.53,front+.081,span*.74,1.46);
      if(variant%2===0){
        box(right,base+.16,front+.40,span*.84,.17,.85,stone);
        box(right,base+.69,front+.80,span*.81,.77,.07,0x40525c);
        box(right,base+1.11,front+.79,span*.86,.08,.10,graphite);
      }
    }
    for(const side of [-1,1]){
      for(let level=0;level<floors;level++){
        const y=level*floor+1.50;
        box(side*(w*.5+.041),y,-d*.14,.08,1.08,1.72,graphite);
        box(side*(w*.5+.088),y,-d*.14,.021,.94,1.56,glass);
      }
    }
  }

  function hasFurniture(key) { return furniture.has(key); }

  return Object.freeze({prepare,reserved,prepareFurniture,mount,furnish,hasFurniture,drawHouse,traceCamera});
})();
