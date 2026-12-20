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
    const {Builder,Mesh,Material,box,matrix,tint,surface}=tools;
    const builder=new Builder(), yaw=-site.angle;
    const material=new Material({vertexColors:true,roughness:.81});
    const access=window.MTAMoradias.add({
      x:site.x,z:site.z,y:root.position.y,yaw,w:site.w,d:site.d,
      floors:Math.max(2,Math.round(site.h/3.05)),name:site.title,
      variant:Math.abs(Math.floor(site.x*.7+site.z*.31)),
    },{
      box(x,y,z,w,h,d,color){builder.add(box,matrix(x,y,z,0,w,h,d),tint(color));},
      colliders:col,surface,ground:groundAt,
    });
    const mesh=new Mesh(builder.build(),material);
    mesh.castShadow=true;
    mesh.receiveShadow=true;
    root.add(mesh);
    return access;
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

  function hasFurniture(key) { return furniture.has(key); }

  return Object.freeze({prepare,reserved,prepareFurniture,mount,furnish,hasFurniture,traceCamera});
})();
