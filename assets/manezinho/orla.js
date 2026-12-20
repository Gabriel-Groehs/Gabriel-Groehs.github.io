/* Costas e acessos de lazer na escala do mapa do Manezinho. */
window.MTAOrla = (() => {
  "use strict";

  const beaches = [
    {id:"daniela",name:"Praia da Daniela",district:"Daniela",x:112,z:-1533,yaw:Math.PI,w:67,d:15},
    {id:"sambaqui",name:"Praia de Sambaqui",district:"Sambaqui",x:202,z:-1208,yaw:-Math.PI/2,w:44,d:11},
    {id:"santo-antonio",name:"Santo Antônio de Lisboa",district:"Santo Antônio de Lisboa",x:371,z:-1079,yaw:-Math.PI/2,w:34,d:11},
    {id:"cachoeira-bom-jesus",name:"Praia da Cachoeira do Bom Jesus",district:"Cachoeira do Bom Jesus",x:735,z:-1525,yaw:Math.PI,w:53,d:13},
    {id:"ponta-das-canas",name:"Praia de Ponta das Canas",district:"Ponta das Canas",x:890,z:-1574,yaw:Math.PI,w:41,d:13},
    {id:"ingleses",name:"Praia dos Ingleses",district:"Ingleses do Rio Vermelho",x:1157,z:-1278,yaw:Math.PI/2,w:49,d:13},
    {id:"santinho",name:"Praia do Santinho",district:"Santinho",x:1108,z:-1064,yaw:Math.PI/2,w:50,d:12},
    {id:"novo-campeche",name:"Praia do Novo Campeche",district:"Novo Campeche",x:942,z:504,yaw:Math.PI/2,w:39,d:11},
    {id:"solidao",name:"Praia da Solidão",district:"Costa de Dentro",x:585,z:1509,yaw:0,w:52,d:13},
    {id:"saquinho",name:"Praia do Saquinho",district:"Saquinho",x:516,z:1509,yaw:-Math.PI/2,w:34,d:11},
    {id:"praia-comprida",name:"Praia Comprida · São José",district:"Praia Comprida · São José",x:-443,z:544,yaw:Math.PI/2,w:92,d:19,park:true},
    {id:"ponta-de-baixo",name:"Orla da Ponta de Baixo",district:"Ponta de Baixo · São José",x:-436,z:888,yaw:Math.PI/2,w:73,d:18,park:true},
  ].map(site=>({...site,c:Math.cos(site.yaw),s:Math.sin(site.yaw)}));

  const routes = [
    ["Avenida Jacarandá","orla-local","jr0_0",[152,-1450],[133,-1497],[78,-1513]],
    ["Rua Isid Dutra","orla-local","jr0_2",[206,-1238],[239,-1207],[279,-1167],[330,-1130],[388,-1069]],
    ["Caminho dos Açores","orla-local",[388,-1069],[445,-1063],"n4"],
    ["Rua Luiz Boiteux Piazza","orla-local","cv2_0",[732,-1497],[784,-1516],[831,-1534],[862,-1550],[910,-1550]],
    ["Acesso à Cachoeira do Bom Jesus","orla-local","cv3_0",[824,-1492],[831,-1534]],
    ["Rodovia Armando Calil Bulos · SC-403","orla-main","n4",[632,-1113],[728,-1122],[813,-1165],[923,-1210],[1014,-1250],[1128,-1275]],
    ["Estrada Dom João Becker","orla-local",[1128,-1275],[1126,-1224],[1110,-1163],[1095,-1090]],
    ["Rua Vereador Onildo Lemos","orla-local",[1095,-1090],[1088,-1045],[1056,-989],[1002,-928],"j4"],
    ["Avenida Campeche","orla-local","cp5",[912,521],[930,506],"cp6"],
    ["Estrada da Praia da Solidão","orla-local","ac1",[598,1377],[559,1420],[549,1462],[563,1478],[601,1485]],
    ["Avenida Acioni Souza Filho","orla-main","ce1",[-471,470],[-466,512],[-466,569],[-470,623],[-478,684],"ce3"],
    ["Rua Constâncio Krummel","orla-local","adhemar6",[-764,460],[-663,484],[-586,511],[-523,516],[-466,512]],
    ["Avenida Beira-Mar · Ponta de Baixo","orla-local","ce3",[-453,793],[-459,855],[-461,916],"ce4"],
    ["Acesso à pista auxiliar","orla-local","rb3",[401,1136],[412,1125]],
    ["Rua João Pio Duarte Silva","orla-local","m2",[301,-65],[259,-65],[248,-124],"cidade:239,-220"],
    ["Rodovia Admar Gonzaga · acesso ao Jardim Botânico","orla-local","cidade:438,-333",[495,-333]],
  ];

  const parks = [
    {id:"corrego-grande",name:"Parque Ecológico do Córrego Grande",district:"Córrego Grande",x:301,z:-101,w:73,d:50,yaw:0},
    {id:"jardim-botanico",name:"Jardim Botânico de Florianópolis",district:"Itacorubi",x:494,z:-364,w:64,d:45,yaw:0},
  ];
  const locations = [...beaches,...parks];
  const labels = locations.map(p=>[p.district,p.x,p.z]);

  function register(profiles,node,edge,edges,nodes){
    profiles["orla-main"]={...profiles["city-main"],w:12.8,calcadao:false};
    profiles["orla-local"]={...profiles["city-local"],w:8.6,calcadao:false};
    for(const [name,style,...path] of routes){
      let previous;
      for(const point of path){
        const id=typeof point==="string"?point:`orla:${point.join(",")}`;
        if(typeof point!=="string"&&!nodes[id])node(id,...point);
        if(previous&&nodes[id])edge(previous,id,style,{name,smooth:13});
        previous=nodes[id]?id:null;
      }
    }
  }

  function sand(x,z){
    let strength=0;
    for(const p of beaches){
      const dx=x-p.x,dz=z-p.z;
      if(Math.abs(dx)>p.w+40||Math.abs(dz)>p.w+40)continue;
      const lateral=Math.abs(dx*p.c-dz*p.s),depth=dx*p.s+dz*p.c;
      if(depth< -16||depth>46)continue;
      strength=Math.max(strength,Math.min(1,(p.w*.70+18-lateral)/18,(depth+16)/13,(46-depth)/18));
    }
    return Math.max(0,strength);
  }

  function zone(x,z){
    for(const p of beaches){
      const dx=x-p.x,dz=z-p.z;
      if(Math.abs(dx*p.c-dz*p.s)<p.w*.65+18){
        const depth=dx*p.s+dz*p.c;
        if(depth> -52&&depth<70)return depth> -9?p.name:p.district;
      }
    }
    for(const p of parks)if(Math.abs(x-p.x)<p.w*.62&&Math.abs(z-p.z)<p.d*.62)return p.district;
  }

  function reserved(x,z,radius=0){
    return locations.some(p=>{
      const dx=x-p.x,dz=z-p.z,c=p.c??1,s=p.s??0;
      return Math.abs(dx*c-dz*s)<p.w/2+radius&&Math.abs(dx*s+dz*c)<p.d/2+radius;
    });
  }

  function mount(world,{title,placeBox,draw}){
    const places=[];
    for(const site of beaches){
      const {x,z,yaw,c,s,w,d,park}=site,group=new world.Group(),builder=new world.Builder();
      group.name=site.name;
      world.scene.add(group);
      const point=(u,v)=>[x+u*c+v*s,z-u*s+v*c];
      const ground=(u,v)=>world.cityGround(...point(u,v));
      function box(u,v,y,width,depth,height,col,rot=0){
        const [gx,gz]=point(u,v);
        placeBox(builder,gx,y,gz,width,height,depth,col,yaw+rot);
      }
      for(let u=-w/2+2;u<w/2;u+=3.5){
        const base=Math.max(.32,ground(u,0)+.08),[gx,gz]=point(u,0);
        box(u,0,base-.08,3.57,3.55,.18,park?0xb5a99a:0xa58964);
        world.surface({name:site.name,cx:gx,cz:gz,ang:-yaw,hl:1.79,hw:1.8,h:()=>base,tol:.45,curb:true});
        if(park){
          box(u,-2.65,base-.11,3.57,1.67,.15,0x9b6054);
          box(u,-2.65,base-.023,2.0,.055,.022,0xece9dc);
        }
        if(Math.round((u+w/2)/3.5)%4===0){
          box(u,-1.35,base+.27,1.75,.49,.10,0x36474c);
          box(u,-1.30,base+.48,2.04,.47,.10,0x9f7b54);
          box(u,-1.53,base+.69,2.04,.10,.36,0xb29166);
          box(u+3,1.55,base+1.42,.095,.10,2.84,0x526169);
          box(u+3,1.55,base+2.83,.42,.43,.15,0xf4dbab);
        }
      }
      const [sx,sz]=point(0,-4),signU=-w*.23,signDepth=-4.45;
      const [signX,signZ]=point(signU,signDepth),signY=Math.max(.20,ground(signU,signDepth));
      const signWidth=Math.min(8.3,site.name.length*.30);
      title(group,site.name.toUpperCase(),signX,signY+1.71,signZ,signWidth,.59,yaw+Math.PI);
      for(const side of [-1,1])box(signU+side*signWidth*.37,signDepth,signY+.72,.085,.10,1.49,0x5b5b51);
      for(const side of [-1,1]){
        const u=w*.32*side,v=3.85,y=ground(u,v);
        if(y<.15)continue;
        if(park){
          box(u,v,y+.09,5.2,2.9,.18,0x777f68);
          box(u,v+1.22,y+.51,5.1,.13,.85,0x747b68);
        }else{
          box(u,v,y+.97,.075,.075,1.95,0xd5cbb7);
          const [gx,gz]=point(u,v);
          builder.add(world.cone,world.matrix(gx,y+1.91,gz,yaw,2.76,.48,2.76),world.tint(side<0?0x398293:0xc26c4b));
        }
      }
      if(park){
        for(const u of [-w*.43,-w*.16,w*.12,w*.40]){
          const [gx,gz]=point(u,-7.5),level=ground(u,-7.5);
          box(u,-7.5,level-.10,4.03,3.3,.36,0x8f9b71);
          window.MTAExpansion.load("island-tree").then(source=>{
            if(!source)return;
            const fitted=window.MTAExpansion.fit(source,world,5.3+Math.abs(u%2));
            if(!fitted)return;
            fitted.root.position.set(gx,level,gz);
            fitted.root.rotation.y=u*.62;
            group.add(fitted.root);
            world.colliders.addCircle(gx,gz,.33,level-1,level+3,"árvore");
          });
        }
        const u=w*.34;
        for(let v=5;v<d+15;v+=2){
          const [gx,gz]=point(u,v),y=Math.max(.52,ground(u,v)+.12);
          box(u,v,y-.13,3.2,2.04,.26,0x9b7654);
          world.surface({name:`Trapiche · ${site.district}`,cx:gx,cz:gz,ang:-yaw,hl:1.6,hw:1.02,h:()=>y,tol:.65,deck:true});
          for(const side of [-1,1])box(u+side*1.35,v,y-.65,.14,.15,1.35,0x6a5c4c);
        }
      }
      draw(builder,group,site.name);
      world.mapPoints.push({id:`orla-${site.id}`,label:site.name,icon:park?"P":"~",x:sx,z:sz,color:park?"#bfe39c":"#93e4ee",size:5,edge:false,arrival:11});
      places.push({id:`orla-${site.id}`,group,x,z});
    }
    return places;
  }

  return Object.freeze({register,sand,zone,reserved,mount,labels,parks});
})();
