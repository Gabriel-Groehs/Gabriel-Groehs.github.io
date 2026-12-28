/* GERADO por scripts/novohamburgo/montar_jogo.py a partir de assets/manezinho/cidade-visitavel.js */
/* Equipamentos urbanos no mapa em escala reduzida de Florianópolis e São José. */
window.MTACidadeVisitavel = (() => {
  "use strict";

  const sites = [
    {id:"beiramar-shopping",name:"Beiramar Shopping",street:"Rua Bocaiúva",x:62,z:-230,w:62,d:42,garage:true,yaw:0},
    {id:"villa-romana",name:"Villa Romana Shopping",street:"Avenida Madre Benvenuta",x:352,z:-284,w:48,d:32,yaw:0},
    {id:"shopping-itaguacu",name:"Shopping Itaguaçu",street:"Rua Gerôncio Thives",x:-1050,z:-279,w:52,d:33,yaw:0},
    {id:"parque-da-luz",name:"Parque da Luz",x:-36,z:-39,w:46,d:41,park:"luz"},
    {id:"praca-xv",name:"Praça da Figueira",x:125,z:128,w:53,d:68,park:"figueira"},
    {id:"praca-getulio-vargas",name:"Praça Getúlio Vargas",x:123,z:-52,w:29,d:28,park:"playground"},
    {id:"praca-celso-ramos",name:"Praça Governador Celso Ramos",x:258,z:-674,w:35,d:25,park:"playground"},
    {id:"parque-coqueiros",name:"Parque de Coqueiros",x:-461,z:389,w:45,d:50,park:"coqueiros"},
    {id:"beira-mar-sao-jose",name:"Parque Beira-Mar de São José",x:-797,z:324,w:43,d:28,park:"orla"},
    {id:"dimas-floripa",name:"Volvo Dimas · Florianópolis",street:"Rodovia José Carlos Daux · SC-401",x:595,z:-966,w:34,d:23,yaw:Math.PI/2,dealer:true},
    {id:"dimas-sao-jose",name:"Dimas Select · São José",street:"BR-101 · Picadas do Sul",x:-1231,z:436,w:38,d:24,yaw:0,dealer:true},
    {id:"eletrovel-estreito",name:"Eletrovel · Estreito",street:"Rua Fúlvio Aducci",x:-475,z:-122,w:25,d:16,yaw:Math.PI/2,workshop:true},
    {id:"eletrovel-capoeiras",name:"Eletrovel · Capoeiras",street:"Avenida Governador Ivo Silveira",x:-736,z:181,w:24,d:17,yaw:0,workshop:true},
    {id:"eletrovel-kobrasol",name:"Eletrovel · Kobrasol",street:"Rua Lídio Antônio de Matos",x:-933,z:68,w:24,d:16,yaw:0,workshop:true},
    {id:"hospital-caridade",name:"Imperial Hospital de Caridade",street:"Rua Menino Deus",x:162,z:272,w:38,d:25,yaw:Math.PI,hospital:true},
    {id:"hospital-regional",name:"Hospital Regional de São José",street:"Rua Adolfo Donato da Silva",x:-815,z:424,w:42,d:27,yaw:Math.PI,hospital:true},
    {id:"cadeia",name:"Cadeia Metropolitana",x:-623,z:541,w:35,d:28,yaw:Math.PI,jail:true},
    ...window.MTAOrla.parks.map(site=>({...site,park:"nature"})),
  ];

  const streetPaths = [
    ["Rua Bocaiúva","city-main","g0_0",[18,-151],[14,-199],[1,-257],"bm1"],
    ["Rua Bocaiúva","city-main",[14,-199],[49,-199],[105,-199],[142,-199]],
    ["Avenida Mauro Ramos","city-main","g2_0",[142,-199],[145,-274],[173,-373],"ag1"],
    ["Avenida Madre Benvenuta","city-main","ag2",[214,-239],[285,-256],[356,-256],[409,-255],[479,-224],"lag1"],
    ["Rua Lauro Linhares","city-local","g2_1",[200,-58],[216,-133],[239,-220],[214,-239]],
    ["Rodovia Admar Gonzaga · SC-404","city-main",[409,-255],[438,-333],[478,-391],[536,-418],"lag4"],
    ["Servidão do Saco Grande","city-local","n2",[605,-896],[574,-917],[555,-965],[540,-1004]],
    ["Avenida Presidente Kennedy","city-main","c7",[-685,188],[-752,225],"adhemar5","ledio5",[-944,390],[-1013,435]],
    ["Avenida Beira-Mar de São José","city-main","c8",[-702,346],[-759,350],[-819,346],"adhemar6"],
    ["Rua Lídio Antônio de Matos","city-local","ledio2",[-907,87],[-954,89],[-985,82]],
    ["Rua Fúlvio Aducci","city-main","c2",[-477,-22],[-453,-73],[-449,-151],"c1"],
    ["Rua Gerôncio Thives","city-main","c5",[-782,-185],[-874,-222],[-956,-245],[-1049,-246],[-1121,-267],[-1180,-284]],
    ["BR-101","city-highway",[-1261,-623],[-1227,-499],[-1194,-367],[-1180,-284],[-1164,-153],[-1167,-1],[-1185,164],[-1199,314],[-1186,465],[-1175,625],[-1217,790],[-1250,923]],
    ["Rua João Grumiché","city-main","ledio4",[-958,273],[-1057,266],[-1137,286],[-1199,314],[-1275,327],[-1363,359]],
    ["Rua João José Martins","city-main",[-1013,435],[-1096,456],[-1186,465],[-1252,462],[-1317,440],[-1398,436]],
    ["Rua Vidal Vicente de Andrade","city-local",[-1363,359],[-1372,399],[-1398,436],[-1374,509],[-1305,565],[-1250,570],[-1175,625]],
    ["Rua José Emílio de Souza","city-local",[-1167,-1],[-1252,11],[-1332,35],[-1393,70]],
    ["Rua Santa Rita","city-local",[-1332,35],[-1357,114],[-1350,208],[-1363,359]],
    ["Rua José Lino Kretzer","city-local",[-1217,790],[-1130,792],[-1039,770],"hist3"],
    ["Rua Menino Deus","city-local","g2_4",[145,241],[141,252],[182,251]],
    ["Rua Adolfo Donato da Silva","city-local","adhemar6",[-827,403],[-773,414]],
  ];

  const labels = [["Saco Grande",555,-1018],["Santa Mônica",349,-329],["Barreiros",-1015,-322],
    ["Roçado",-1320,297],["Forquilhinhas",-1378,550],["Picadas do Sul",-1280,491]];

  function register(profiles, node, edge, edges, nodes) {
    profiles["city-main"]={...profiles["sj-main"],w:12.2,sides:[],urban:true,walk:true};
    profiles["city-local"]={...profiles["sj-bairro"],w:8.4,sides:[],urban:true,walk:true};
    profiles["city-highway"]={...profiles.bm,w:18,sides:[],urban:false,walk:false,calcadao:false,lamps:false};
    const center = ["Avenida Rio Branco","Rua Felipe Schmidt","Rua Conselheiro Mafra","Avenida Paulo Fontes","Avenida Governador Gustavo Richard"];
    const bridges={HL:"Ponte Hercílio Luz",CS:"Ponte Colombo Salles",PI:"Ponte Pedro Ivo Campos"};
    for(const road of edges){
      const a=road.a.id,b=road.b.id;
      if(road.bridge&&bridges[road.name])road.displayName=bridges[road.name];
      if(a.startsWith("bm")&&b.startsWith("bm"))road.name="Avenida Jornalista Rubens de Arruda Ramos · Beira-Mar Norte";
      if(/^g\d_\d$/.test(a)&&/^g\d_\d$/.test(b)){
        road.name=a[3]===b[3]?center[+a[3]]:["Rua Almirante Lamego","Avenida Hercílio Luz","Avenida Mauro Ramos"][+a[1]];
      }
      if(/^n[1-5]$/.test(a)&&/^n[1-5]$/.test(b))road.name="Rodovia José Carlos Daux · SC-401";
      if(["c1/c2","c2/c3","c3/c4"].includes(`${a}/${b}`))road.name="Rua General Liberato Bittencourt";
      if(a==="c5"&&b==="c6")road.name="Avenida Marinheiro Max Schramm";
      if(a==="c7"&&b==="ivo0")road.name="Avenida Governador Ivo Silveira";
      if(a==="c4"&&b==="ce1"||a==="ce1"&&b==="ce2")road.name="Avenida Engenheiro Max de Souza";
    }
    for(const [name,style,...path] of streetPaths){
      let last;
      for(const point of path){
        const id=typeof point==="string"?point:`cidade:${point.join(",")}`;
        if(typeof point!=="string"&&!nodes[id])node(id,...point);
        if(last&&nodes[id])edge(last,id,style,{name,smooth:7});
        last=nodes[id]?id:null;
      }
    }
  }

  function lot(site) {
    const {x,z,yaw=0,w,d,garage,dealer,workshop,park}=site;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const minX=-w/2-2, maxX=garage?75:park?w/2:w/2+2;
    const minZ=garage?-27:-d/2-2;
    const maxZ=d/2+(dealer||workshop?11:park?0:7);
    const localX=(minX+maxX)/2,localZ=(minZ+maxZ)/2;
    return {x:x+localX*c+localZ*s,z:z-localX*s+localZ*c,c,s,yaw,w:maxX-minX,d:maxZ-minZ};
  }

  const lots=sites.map(site=>({id:site.id,...lot(site)}));

  function prepare(flatten, protect) {
    for(const p of lots){
      if(p.id==="praca-xv")continue;
      flatten({name:p.id,cx:p.x,cz:p.z,ang:-p.yaw,hl:p.w/2,hw:p.d/2,blend:5});
      protect.push([p.x,p.z,Math.min(p.w,p.d)/2]);
    }
  }

  function reserved(x,z,radius=0) {
    return lots.some(p=>{
      const dx=x-p.x,dz=z-p.z;
      return Math.abs(dx*p.c-dz*p.s)<p.w/2+radius&&Math.abs(dx*p.s+dz*p.c)<p.d/2+radius;
    });
  }

  function streetAt(edges,x,z) {
    let best=Infinity,name;
    for(const e of edges){
      const label=e.displayName??e.name;
      if(!label||label.length<5)continue;
      const dx=x-e.a.x,dz=z-e.a.z;
      const t=Math.max(0,Math.min(e.len,dx*e.dx+dz*e.dz));
      const d=(dx-e.dx*t)**2+(dz-e.dz*t)**2;
      if(d<best&&d<(e.w/2+2.4)**2){best=d;name=label;}
    }
    return name;
  }

  const shops = [
    ["Imperatriz Gourmet","Farmácia","Cacau Show","Ótica","Moda feminina","Calçados","Joalheria","Perfumaria"],
    ["Renner","Moda esportiva","Acessórios","Surf shop","Cuidados pessoais","Informática","Brinquedos","Livraria"],
    ["Chuvisco","Divino Fogão","Cafeteria","Sushi","Hamburgueria","Sorveteria","Quiosque de açaí","Massas"],
    ["Cine Show","Bilheteria","Pipoca","Jogos e lazer","Café","Doceria","Presentes","Moda casual"],
  ];
  const floors=["L1 · Sambaqui","L2 · Joaquina","L3 · Jurerê","L4 · Cinema e lazer"];
  const premium=[
    ["ferrari_458",6800,0xb51c25],["porsche",5600,0x727f8a],["camaro_ss",4200,0xe5b635],
    ["gt-race-car",5900,0x4292c4],["electric-convertible",3800,0x328487],["electric-pickup-truck",3400,0x9caab5],
  ];
  const cash=new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL",maximumFractionDigits:0});

  function mount(world,{title,placeBox,draw}){
    const {scene,Group,Builder,colliders,surface,ground,rooms,mapPoints,parked,player,traffic,save}=world;
    const points=[],services=[],places=[],hospitals=[];
    let jail=null;
    const concrete=0xd6d4cd, metal=0x465763, asphalt=0x555c64, ivory=0xe7e1d1;
    const blue=0x6e9eaf, paint=0xf2e6b8;
    const mallGlass=new world.Material({color:0x9ac8d6,transparent:true,opacity:.20,depthWrite:false,roughness:.28,metalness:.06});

    function place(site) {
      const {x,z,yaw=0,w,d,name}=site;
      // site.interno: interior da ilha real, montado na altura site.y e sem vaga nem ícone
      const y=site.y??ground(x,z,100)+.14,c=Math.cos(yaw),s=Math.sin(yaw),W=w/2,D=d/2;
      const group=new Group(),builder=new Builder(),glazing=new Builder(),boxes=[];
      group.name=name;
      scene.add(group);
      const pos=(lx,lz,level=0)=>({x:x+lx*c+lz*s,z:z-lx*s+lz*c,y:y+level,yaw});

      function box(lx,ly,lz,width,height,depth,color,solid=false,pitch=0) {
        const p=pos(lx,lz,ly);
        placeBox(color===null?glazing:builder,p.x,p.y,p.z,width,height,depth,color??0xffffff,yaw,pitch);
        if(!solid)return;
        colliders.addBox(p.x,p.z,width/2,depth/2,-yaw,p.y-height/2,p.y+height/2,name);
        if(color!==null)boxes.push([lx,ly,lz,width/2,height/2,depth/2]);
      }

      const heightAt=(lx,lz)=>{const p=pos(lx,lz);return ground(p.x,p.z,y+1)-y;};
      function shape(form,lx,ly,lz,width,height,depth,color,rotate=0,pitch=0,roll=0) {
        const p=pos(lx,lz,ly);
        builder.add(world[form],world.matrix(p.x,p.y,p.z,yaw+rotate,width,height,depth,pitch,roll),world.tint(color));
      }

      function tree(lx,lz,scale,broad=false,id=broad?"banyan-tree":"island-tree") {
        const base=pos(lx,lz,heightAt(lx,lz)),height=scale*(id==="tropical-coconut-palm"?5.5:4.25);
        colliders.addCircle(base.x,base.z,scale*.29,base.y-.15,base.y+height*.66,"árvore");
        window.MTAExpansion.load(id).then(source=>{
          if(!source)return;
          const tree=window.MTAExpansion.fit(source,world,height);
          if(!tree)return;
          const angle=yaw+lx*.34+lz*.16;
          tree.root.name=`Árvore · ${id}`;
          tree.root.position.set(base.x,base.y,base.z);
          tree.root.rotation.y=angle;
          group.add(tree.root);
        });
      }

      function stone(lx,ly,lz,width,rotate){
        const p=pos(lx+Math.sin(rotate)*.427,lz+Math.cos(rotate)*.427,ly);
        placeBox(builder,p.x,p.y,p.z,width*.74,.39,.024,0x64635d,yaw+rotate);
      }

      function slab(lx,lz,width,depth,level,color=ivory,thickness=.20) {
        const p=pos(lx,lz,level);
        box(lx,level-thickness/2,lz,width,thickness,depth,color);
        surface({name,cx:p.x,cz:p.z,ang:-yaw,hl:width/2,hw:depth/2,h:()=>site.fora?.()?-1e5:p.y,tol:.62,curb:level===0});
      }

      function ramp(lx,start,end,width,from,to,color) {
        const p=pos(lx,(start+end)/2),length=Math.abs(end-start),rise=to-from;
        box(lx,(from+to)/2-.13,(start+end)/2,width,.26,Math.hypot(length,rise),color,false,
          -Math.atan2(rise,end-start));
        surface({name,cx:p.x,cz:p.z,ang:-yaw,hl:width/2,hw:length/2,ramp:true,tol:.84,
          h:(_,gx,gz)=>site.fora?.()?-1e5:y+from+rise*((gx-x)*s+(gz-z)*c-start)/(end-start)});
      }

      function label(text,lx,ly,lz,width,height,rotate=0) {
        const p=pos(lx,lz,ly);
        title(group,text,p.x,p.y,p.z,width,height,yaw+rotate);
      }

      function room(lx,lz,width,depth,level,height,stairs) {
        const p=pos(lx,lz,level);
        rooms.push({x:p.x,z:p.z,c,s:-s,hx:width/2,hz:depth/2,y0:p.y-.22,y1:p.y+height,gf:p.y+height-.19,name,
          camera(position) {
            const dx=position.x-x,dz=position.z-z;
            const climbing=stairs?.(dx*c-dz*s,dx*s+dz*c);
            const floor=climbing?ground(position.x,position.z,position.y+.17):p.y;
            return {floor,ceiling:climbing?floor+height-.2:p.y+height-.20,stairs:climbing,trace(eye,forward,distance){
              return window.MTAArchitecture.traceCamera(boxes,
                {x:(eye.x-x)*c-(eye.z-z)*s,y:eye.y-y,z:(eye.x-x)*s+(eye.z-z)*c},
                {x:forward.x*c-forward.z*s,y:forward.y,z:forward.x*s+forward.z*c},distance);
            }};
          }});
      }

      function spot(key,lx,lz,heading=0,level=0,color=null) {
        if(site.interno)return;
        const p=pos(lx,lz,level);
        parked.push({...p,key,yaw:yaw+heading,level:p.y,near:150,color,v:null});
      }

      function marker(lx,lz,icon,extra={}) {
        if(site.interno){if(!site.rua)fechado();return;}
        const p=pos(lx,lz);
        mapPoints.push({id:site.id,label:name,icon,x:p.x,z:p.z,color:"#a8e4ec",size:5,edge:false,arrival:9,...extra});
      }

      // interior da ilha: antessala fechada na frente da porta, para ninguém cair lá de cima
      function fechado(){
        const h=site.andares?5.2:5.4,f=D+5.6;
        box(0,h/2,f,W*2,h,.3,0xdfe6ea,true);box(0,h,D+2.8,W*2,.2,5.8,0xe9ecec);
        for(const l of [-1,1])box(l*W,h/2,D+2.8,.3,h,5.8,0xdfe6ea,true);
      }
      return {site,group,W,D,y,pos,box,shape,slab,ramp,label,room,spot,marker,tree,stone,heightAt,finish(){
        draw(builder,group,name);
        if(glazing.n){
          const panes=new world.Mesh(glazing.build(),mallGlass);
          panes.name=`Vidros voltados para a rua · ${name}`;
          panes.renderOrder=3;
          group.add(panes);
        }
        places.push({id:site.id,group,x,z});
      }};
    }

    function entrance(building,width,story=0,height=4.25,glass=blue) {
      const {W,D,box}=building;
      for(const side of [-1,1]){
        const span=W-width/2;
        box(side*(width/2+span/2),story+.40,D,span,.80,.28,concrete,true);
        box(side*(width/2+span/2),story+2.17,D,span,2.74,.20,glass,true);
        box(side*(width/2+span/2),story+(height+3.54)/2,D,span,height-3.54,.28,concrete,true);
        for(let x=width/2;x<W;x+=3.3)box(side*x,story+2.12,D+.14,.115,4.24,.18,metal);
      }
      box(0,story+(height+2.82)/2,D,width,height-2.82,.32,metal,true);
    }

    function frame(building,level,h,color=concrete) {
      const {W,D,box}=building;
      for(const side of [-1,1])box(side*W,level+h/2,0,.28,h,D*2,color,true);
      box(0,level+h/2,-D,W*2,h,.28,color,true);
    }

    function retail(building,level,row,names) {
      const {box,W,D,label,pos}=building;
      const pitch=(2*D-7)/ (names.length/2);
      const shopDepth=Math.min(7.1,W*.33);
      for(const [i,name] of names.entries()){
        const side=i<names.length/2?-1:1;
        const index=i%(names.length/2),z=-D+3.6+(index+.5)*pitch;
        const front=side*(W-shopDepth),accent=[0xd99963,0x73b0ad,0xa18aa9,0x6a829c][(i+row)%4];
        box(front,level+3.49,z,.23,1.35,pitch-.12,accent,true);
        for(const shift of [-1,1]){
          box(front,level+1.38,z+shift*(pitch+2.35)/4,.15,2.76,(pitch-2.35)/2,blue,true);
          box(side*(W-shopDepth/2),level+2.02,z+shift*(pitch/2-.065),shopDepth,4.02,.13,ivory,true);
        }
        box(side*(W-1.1),level+.47,z,1.2,.94,pitch*.61,metal,true);
        box(side*(W-1.09),level+.98,z,1.35,.08,pitch*.66,accent);
        for(const offset of [-1,0,1])box(side*(W-1.12),level+1.20,z+offset*.74,.42,.38,.50,ivory);
        label(name,front-side*.13,level+3.30,z,Math.min(5.25,pitch-.45),.52,-side*Math.PI/2);
        if(["Chuvisco","Cafeteria","Sorveteria","Cine Show"].includes(name)){
          points.push({...pos(side*(W-2.65),z,level),label:`Atendimento · ${name}`,use(){
            const price=name==="Cine Show"?26:12;
            if(save.money<price){world.notify("Saldo insuficiente.",2.2);return;}
            save.money-=price;
            if(name!=="Cine Show")player.health=Math.min(100,player.health+18);
            world.saveProfile();
            world.notify(`${name} · ${name==="Cine Show"?"Ingresso emitido":"Pedido entregue"} por ${cash.format(price)}.`,2.8);
          }});
        }
      }
    }

    function mall(site) {
      const building=place(site),{box,slab,ramp,pos,room,label,spot,marker,W,D}=building;
      const count=site.andares??(site.garage?4:2),h=4.35,openingWidth=6.5,stairStart=-9.65,stairEnd=8.9;
      for(let i=0;i<count;i++){
        const level=i*h;
        frame(building,level,h);
        if(i===0){
          entrance(building,openingWidth,level,h,null);
          if(!site.rua)slab(0,D+2.85,W*2,5.7,0,concrete);
          if(!site.rua)label(site.name.toUpperCase(),0,3.46,D+.34,Math.min(18.1,W*.75),1.14);
          if(!site.rua)box(0,3.72,D+1.35,22,.28,2.7,metal);
          slab(0,0,W*2,D*2,0);
        }else{
          box(0,level+.36,D,W*2,.72,.28,concrete,true);
          box(0,level+2.09,D,W*2,2.74,.145,null,true);
          box(0,level+3.89,D,W*2,.92,.28,concrete,true);
          for(let x=-W+.4;x<W;x+=3.35)box(x,level+2.1,D+.075,.105,2.78,.23,metal);
          slab(-(W+1.65)/2,0,W-1.65,D*2,level);
          slab((W+1.65)/2,0,W-1.65,D*2,level);
          slab(0,(-D+stairStart)/2,3.30,D+stairStart,level);
          slab(0,(D+stairEnd)/2,3.30,D-stairEnd,level);
          for(const side of [-1,1])box(side*1.65,level+.51,(stairEnd+stairStart)/2,.10,1.02,stairEnd-stairStart,metal,true);
        }
        if(i<count-1){
          const steps=23,tread=(stairEnd-stairStart)/steps;
          for(let j=0;j<steps;j++)slab(0,stairEnd-(j+.5)*tread,3.16,tread+.018,level+(j+1)*h/steps,0xb6a997,.21);
          label("ESCADAS",0,level+2.46,stairEnd+.66,3.15,.48);
        }
        const names=site.garage||count>2?shops[i]:shops[i].map(name=>name==="Chuvisco"?"Café Paris":name);
        retail(building,level,i,names);
        label(site.garage?floors[i]:`L${i+1} · ${i===0?"Lojas":"Lojas e alimentação"}`,W*.47,level+2.65,D-2.72,6.2,.53,Math.PI);
        for(const side of [-1,1]){
          box(side*6.3,level+.25,2,2.18,.49,1.13,0x6d9383,true);
          box(side*6.3,level+.28,-5.3,2.18,.54,1.13,0x6d9383,true);
          if(i===2)for(const offset of [-1,1]){
            box(side*10.4,level+.60,offset*3.7,1.38,.09,1.36,metal,true);
            box(side*10.4,level+.28,offset*3.7,.17,.55,.17,metal);
          }
        }
        room(0,0,W*2,D*2,level,h,(x,z)=>Math.abs(x)<1.63&&z>stairStart&&z<stairEnd);
      }
      box(0,count*h-.145,0,W*2+.7,.29,D*2+.7,metal);
      if(site.garage){
        box(0,count*h*.54,D+.15,W*2,.53,.33,0x8a6355);
        box(-W+.48,count*h*.57,D+.24,.92,count*h*.78,.43,0xa06851);
        box(W-.48,count*h*.57,D+.24,.92,count*h*.78,.43,0xab7056);
        for(let story=1;story<4;story++){
          const height=story*h;
          box(0,height+.41,D+.58,W*2+.28,.43,1.10,0xcab49a);
          box(0,height+3.61,D+.34,W*2,.24,.46,0xa06851);
        }
        box(0,count*h+.25,0,W*2+.35,.53,D*2+.37,0xbec0ad);
        for(const side of [-1,1])building.tree(side*(W-7.5),D+3.4,.82);
        for(let i=-2;i<=2;i++){
          for(let lane=0;lane<2;lane++){
            const lx=i*.96,lz=D+7.85+lane*5.0,point=pos(lx,lz);
            box(lx,ground(point.x,point.z,building.y+.5)-building.y+.145,lz,.55,.027,4.7,0xf4f1e8);
          }
        }
      }
      label(site.name.toUpperCase(),0,count*h-.89,D+.51,W*.82,1.38);
      label(site.street,-W*.68,2.05,D+.22,Math.min(8,W*.45),.54);
      label("SAÍDA",0,2.94,D-.22,2.65,.48,Math.PI);
      marker(0,D+4,"L");
      const outer=pos(0,D+1.6),inner={...pos(0,D-1.6),yaw:site.yaw+Math.PI};
      points.push({...outer,label:`Entrar · ${site.name}`,use:()=>world.move(inner)},
        {...inner,label:`Sair · ${site.name}`,use:()=>world.move(outer)});

      if(site.garage){
        const liftStops=[];
        for(let i=0;i<3;i++){
          const level=i*h;
          slab(50.3,-1,34.4,41,level,asphalt,.25);
          box(47.4,level+.54,-21.47,28.6,1.08,.22,metal,true);
          box(67.45,level+.54,-1.8,.22,1.08,31.4,metal,true);
          box(33.15,level+.54,-1,.22,1.08,41,metal,true);
          box(46.25,level+.54,19.5,26.1,1.08,.22,metal,true);
          box(66.45,level+.54,19.5,1.9,1.08,.22,metal,true);
          for(const lane of [-1,1])for(let j=0;j<7;j++){
            const sx=36.3+3.54*j,sz=4+lane*11.2;
            box(sx-1.74,level+.025,sz,.09,.05,6.5,paint);
            if((j+lane+i+9)%3===0)spot(["robalo","marlim","golfinho"][i],sx,sz,lane===1?Math.PI:0,level);
          }
          label(`ESTACIONAMENTO G${i+1}`,50,level+2.86,19.68,11.55,.70);
          label(`ELEVADOR · G${i+1}`,36.3,level+2.56,-15.8,4.0,.51);
          label("ELEVADOR · ESTACIONAMENTO",W-10.0,level+2.57,-D+3.0,5.7,.50);
          liftStops.push({label:`G${i+1} · Estacionamento`,point:pos(36.3,-13.7,level)});
          liftStops.push({label:`${floors[i]} · Shopping`,point:pos(W-10,-D+4.4,level)});
        }
        liftStops.push({label:floors[3],point:pos(W-10,-D+4.4,3*h)});
        label("ELEVADOR · ESTACIONAMENTO",W-10,3*h+2.57,-D+3.0,5.7,.50);
        for(const stop of liftStops)points.push({...stop.point,label:"Elevador · Beiramar Shopping",use(){
          openMenu("Beiramar Shopping",liftStops.filter(other=>other!==stop).map(other=>[other.label,()=>{
            menu.close();world.move(other.point);
          }]));
        }});
        box(50.3,3*h-.155,-1,34.55,.31,41.1,metal);
        // Rampas sobrepostas desembocam nas áreas de manobra nas extremidades da garagem.
        ramp(62,28.0,19.2,6.2,0,0,asphalt);
        const rampX=70.7, rampStart=18.3, rampEnd=-22.4;
        for(let i=0;i<2;i++){
          ramp(rampX,i===0?rampStart:rampEnd,i===0?rampEnd:rampStart,5.9,i*h,(i+1)*h,asphalt);
        }
        for(let i=0;i<3;i++){
          const level=i*h;
          const rz=i===1?-22.4:18.3;
          slab(68.1,rz,13,8.75,level,asphalt,.23);
          box(74.5,level+.55,rz,.25,1.1,8.75,metal,true);
          if(i===1)box(68.1,level+.55,-26.65,13,1.1,.24,metal,true);
          else box(i===0?70.5:68.1,level+.55,22.58,i===0?8.1:13,1.1,.24,metal,true);
          if(i)label(`G${i+1} · VAGAS`,70.4,level+1.59,i===1?-26.48:22.42,6.6,.51,i===1?0:Math.PI);
        }
        for(let i=0;i<2;i++){
          const start=i===0?rampStart:rampEnd,end=i===0?rampEnd:rampStart;
          for(let j=1;j<10;j++){
            const t=j/10;
            box(rampX,i*h+t*h+.018,start+(end-start)*t,.12,.036,1.15,paint);
          }
          for(const side of [-1,1]){
            for(let j=1;j<=8;j++){
              const t=(j-.5)/8;
              box(rampX+side*2.96,i*h+t*h+.43,start+(end-start)*t,.16,.86,Math.abs(end-start)/8-.07,metal,true);
            }
          }
        }
        marker(62,27,"P",{id:"beiramar-estacionamento",label:"Estacionamento · Beiramar Shopping"});
      }else{
        for(let i=0;i<3;i++)spot(["marlim","robalo","moreia"][i],W-2.9-i*3.1,D+3.0,0);
      }
      building.finish();
    }

    const menu=document.createElement("dialog");
    menu.style.cssText="color:#eef7fc;background:#192b38;border:1px solid #637d8a;border-radius:12px;padding:20px;width:min(400px,85vw);font:16px system-ui";
    menu.setAttribute("aria-labelledby","cidade-dialog-title");
    const heading=document.createElement("h2"),options=document.createElement("div"),status=document.createElement("p");
    heading.id="cidade-dialog-title";
    status.setAttribute("role","status");
    options.style.cssText="display:grid;gap:8px";
    const close=document.createElement("button");
    close.className="chip";close.textContent="Fechar";close.onclick=()=>menu.close();
    menu.append(heading,options,status,close);document.body.append(menu);
    menu.addEventListener("close",world.focusGame);
    menu.addEventListener("keydown",event=>{
      if(event.key==="Escape"){event.preventDefault();event.stopPropagation();menu.close();}
    });

    function openMenu(name,actions,note="") {
      heading.textContent=name;status.textContent=note;options.replaceChildren();
      for(const [label,run,disabled=false] of actions){
        const button=document.createElement("button");
        button.className="chip";button.type="button";button.textContent=label;button.disabled=disabled;
        button.onclick=run;options.append(button);
      }
      world.releaseControls();
      if(!menu.open)menu.showModal();
    }

    function dealership(site) {
      const building=place(site),{box,slab,label,pos,room,spot,marker,W,D}=building;
      const stock=premium.filter(([key])=>world.catalog[key]);
      const bay=pos(0,D+5.1);
      frame(building,0,4.6,metal);entrance(building,4.7,0,4.6);
      slab(0,0,W*2,D*2,0);box(0,4.48,0,W*2+.5,.24,D*2+.5,metal);
      slab(0,D+5,W*2,10,0,asphalt);
      label(site.name.toUpperCase(),0,3.55,D+.22,16.3,1.18);
      label(site.street,-W*.64,1.75,D+.24,W*.65,.44);
      label("VENDAS · VEÍCULOS PREMIUM",0,2.72,-D+1.14,10,.55);
      box(0,.52,-D+2.15,4.4,1.04,1.3,metal,true);
      box(0,1.07,-D+2.15,4.6,.09,1.47,ivory);
      for(const side of [-1,1]){
        for(let i=0;i<2;i++){
          const x=side*(W*.38+i*5.3);
          const [key,,color]=stock[(i+(side>0?2:0)+(site.id==="dimas-sao-jose"?2:0))%stock.length]??[];
          box(x,.035,-.65,4.5,.07,6.4,0xb7c3c4);
          if(key)spot(key,x,-.65,0,0,color);
        }
      }
      box(0,.021,D+5,4.2,.04,6.4,metal);
      label("RETIRADA",0,2.72,D+.48,4.5,.46);
      room(0,0,W*2,D*2,0,4.6);
      marker(0,D+7.9,"D");

      function buy([key,price,color]) {
        if(save.dimasGarage?.includes(key)){status.textContent="Esse veículo já está na sua garagem.";return;}
        if(save.money<price){status.textContent=`Saldo insuficiente. Você tem ${cash.format(save.money)}.`;return;}
        if(traffic.cars.some(car=>Math.hypot(car.pos.x-bay.x,car.pos.z-bay.z)<4.2)){
          status.textContent="A vaga de retirada está ocupada.";return;
        }
        const car=traffic.addCar(key,bay.x,bay.z,bay.yaw,{color,persistent:true});
        car.driver=null;
        (save.dimasGarage??=[]).push(key);save.money-=price;world.saveProfile();
        menu.close();world.notify(`${world.catalog[key].name} na vaga de retirada. Compra salva na garagem.`,3.6);
      }

      function offer(){
        openMenu(site.name,stock.map(item=>{
          const [key,price]=item,owned=save.dimasGarage?.includes(key);
          return [`${world.catalog[key].name} · ${owned?"Na garagem":cash.format(price)}`,()=>buy(item),owned];
        }),`Saldo no jogo · ${cash.format(save.money)}`);
      }

      points.push({...pos(0,-D+3.80),label:"Ver carros à venda · Dimas",use:offer});
      building.finish();
    }

    function workshop(site) {
      const building=place(site),{box,slab,label,pos,room,marker,W,D}=building;
      frame(building,0,4.8,metal);
      entrance(building,10.6,0,4.8,0x445760);
      slab(0,0,W*2,D*2,0,asphalt);box(0,4.68,0,W*2+.5,.24,D*2+.5,metal);
      slab(0,D+4.5,W*2,9,0,asphalt);
      label(site.name.toUpperCase(),0,3.62,D+.24,W*1.32,1.13);
      label(site.street,-W*.68,1.22,D+.27,W*.50,.43);
      for(const side of [-1,1]){
        for(const offset of [-1,1]){
          box(side*3+offset*1.54,1.65,-1,.24,3.3,.25,0x4d9cba,true);
          box(side*3+offset*1.49,.09,-.18,.15,.15,4.9,paint);
        }
        box(side*(W-2),.95,-D+1.1,2.2,1.90,1.20,0x954749,true);
        box(side*3,4.55,0,1.1,.08,5.29,ivory);
      }
      label("RECEPÇÃO · REVISÃO E REPAROS",0,3.20,-D+.23,8.2,.54);
      const bay=pos(0,D-1.98);
      marker(0,D+7,"M");
      room(0,0,W*2,D*2,0,4.8);
      services.push({...bay,label:"Reparar carro · Eletrovel",use(){
        const car=player.car;
        if(!car||car.isBoat||car.isJet||car.isHeli||car.isTank||car.isMoto){world.notify("Entre com um carro na oficina.",2.5);return;}
        if(Math.abs(car.speed)>1.5){world.notify("Pare na área de serviço.",2.3);return;}
        if(car.damage<=.003){world.notify("Seu carro já está em boas condições.",2.4);return;}
        const price=Math.max(35,Math.ceil(car.damage*230));
        if(save.money<price){world.notify(`O reparo custa ${cash.format(price)}. Saldo insuficiente.`,2.7);return;}
        save.money-=price;car.damage=0;world.saveProfile();
        world.notify(`Reparo concluído na Eletrovel · ${cash.format(price)}.`,3.0);
      }});
      building.finish();
    }

    function hospital(site){
      const building=place(site),{box,shape,slab,label,pos,room,marker,spot,W,D}=building;
      const tint=site.id==="hospital-caridade"?0xc5ae89:0x90a9ad;
      frame(building,0,5.5,tint);entrance(building,4.8,0,5.5,null);
      slab(0,0,W*2,D*2,0,0xe1e8e3);
      if(!site.rua)slab(0,D+3.2,W*2,6.45,0,concrete);
      box(0,5.39,0,W*2+.55,.28,D*2+.55,metal);
      if(!site.rua)box(0,4.0,D+1.65,12.6,.23,3.4,0x3c6b73);
      if(!site.rua)label(site.name.toUpperCase(),0,4.56,D+.28,18,1.09);
      label("RECEPÇÃO · ATENDIMENTO",0,3.13,3.30,7.85,.55);
      label(site.street,-W*.68,2.12,D+.25,6.6,.50);
      for(const side of [-1,1]){
        box(side*(W-2),.47,D-.14,2.1,.94,.23,0x9b675c);
        box(side*(W-2),2.30,D+.17,.38,1.28,.19,0xc8464e);
        box(side*(W-2),2.30,D+.19,1.25,.40,.23,0xc8464e);
        for(let i=0;i<4;i++){
          box(side*(W-2.6-i*2.3),.46,D-5.3,1.56,.18,.66,0x609085,true);
          box(side*(W-2.6-i*2.3),.75,D-5.60,1.56,.48,.13,0x688e81);
        }
        box(side*(W-5.2),1.24,-2,W*.57,2.48,.18,0xc0cec5,true);
        label(side===1?"OBSERVAÇÃO":"ATENDIMENTO",side*(W-5.0),2.79,-1.80,6.25,.54);
        for(let i=0;i<3;i++){
          const px=side*(W-3.3-i*2.5),z=-D+4.25;
          box(px,.45,z,1.06,.73,2.38,0x789b9b,true);
          box(px,.86,z,1.11,.18,2.38,0xeff1e5);
          box(px,.985,z-.75,.87,.08,.49,0xd0e2df);
        }
      }
      box(0,.52,2.88,6.1,1.04,1.04,0x417781,true);
      box(0,1.05,2.88,6.19,.11,1.12,ivory);
      shape("sphere",.54,1.11,2.84,.22,.10,.16,0x485e5d);
      const staff=world.makePerson(6183,{female:true,shirt:0x73a5a0,prop:true});
      const staffPoint=pos(1.25,1.53);
      staff.root.position.set(staffPoint.x,staffPoint.y,staffPoint.z);
      staff.root.rotation.y=site.yaw;staff.pose(.016,{mode:"idle",speed:0});building.group.add(staff.root);
      for(const side of [-1,1])box(side*(W-5.4),.025,D+3.50,4.7,.075,3.3,0x677882);
      if(world.catalog.ambulancia)spot("ambulancia",W-5.4,D+3.45,Math.PI/2,0,0xe5e4dc);
      room(0,0,W*2,D*2,0,5.5);
      const outside={...pos(0,D+1.55),yaw:site.yaw},inside={...pos(0,D-1.57),yaw:site.yaw+Math.PI};
      const bed=pos(W-5.1,-D+4.05);
      marker(0,D+5.75,"+",{color:"#f5bec2"});
      points.push({...outside,label:`Entrar · ${site.name}`,use:()=>world.move(inside)},
        {...inside,label:"Sair do hospital",use:()=>world.move(outside)},
        {...pos(0,4.64),label:"Solicitar atendimento",use(){
          player.health=100;world.notify("Atendimento concluído. Vida restaurada.",3);world.checkpoint();
        }},
        {...pos(W-5.1,-D+5.9),label:"Descansar na enfermaria",use(){
          player.health=Math.min(100,player.health+35);world.notify("Você descansou na enfermaria.",2.6);world.checkpoint();
        }});
      hospitals.push({name:site.name,inside,outside,recovery:{...bed,x:bed.x+1.45,yaw:site.yaw+Math.PI}});
      building.finish();
    }

    function prison(site){
      const building=place(site),{box,slab,label,pos,room,marker,W,D}=building;
      const outside={...pos(0,D+3),yaw:site.yaw};
      frame(building,0,4.85,0xa0a9a1);entrance(building,3.3,0,4.85,0x638088);
      slab(0,0,W*2,D*2,0,0xb5b8ab);slab(0,D+2.9,W*2,5.8,0,concrete);
      box(0,4.79,0,W*2+.55,.27,D*2+.53,metal);
      label("CADEIA METROPOLITANA",0,4.03,D+.23,17,1.08);
      marker(0,D+5.2,"C",{color:"#f4c19f"});
      box(0,1.95,6.4,W*2,.20,.10,0x242f34);
      for(let x=-W+.30;x<W;x+=.31)box(x,1.66,6.4,.071,3.32,.12,metal,true);
      box(0,1.20,6.4,W*2,2.4,.14,metal,true);
      label("ALOJAMENTO E ALA INTERNA",0,3.52,6.68,11.2,.58);
      const cell={...pos(-7.7,-7.2),yaw:site.yaw},yard={...pos(9,-8.3),yaw:site.yaw};
      for(let i=0;i<18;i++){
        const cellX=-W+1.6+i*.41;
        box(cellX,1.55,-3.4,.10,3.09,.095,metal,true);
      }
      box(-13.95,1.58,-3.4,7.2,.13,.16,metal);
      for(const level of [.45,1.47]){
        box(-12.0,level,-9.3,2.13,.16,1.08,metal,true);
        box(-12.0,level+.12,-9.3,2.09,.13,1.02,0xb0afa0);
        box(-12.74,level+.22,-9.3,.46,.11,.71,ivory);
      }
      box(-2.4,.49,-8.2,2.95,.94,1.2,0x687369,true);
      box(-2.4,1.0,-8.2,3.05,.09,1.3,0x556866);
      label("REFEITÓRIO",-2.4,2.63,-8.68,4.6,.54);
      box(10.2,1.83,-D+.1,2.14,3.38,.18,0x584d43,true);
      label("PÁTIO DE SERVIÇO",10.2,2.62,-D+.23,4.56,.49);
      box(7.1,.37,-1.8,3.2,.74,1.58,0x6d7972,true);
      label("ALA INTERNA",4,2.85,-.97,4.23,.51);
      const actor=world.makePerson(6990,{shirt:0x8b7864,prop:true});
      const occupant=pos(5.9,-2.8);
      actor.root.position.set(occupant.x,occupant.y,occupant.z);actor.root.rotation.y=site.yaw;
      actor.pose(.016,{mode:"idle",speed:0});building.group.add(actor.root);
      room(0,0,W*2,D*2,0,4.85);
      building.finish();
      const startText=(message,seconds)=>world.notify(message,seconds);
      let saveTimer=0;
      const custody=()=>save.custody;
      function leave(escape){
        const state=custody();if(!state)return;
        delete save.custody;
        world.move(escape?{...pos(10.2,-D-2.5),yaw:site.yaw+Math.PI}:outside);
        if(escape){
          world.fugitive();startText("Você escapou da cadeia. A polícia voltou a procurar por você.",3.9);
        }else{
          const fee=Math.min(save.money,state.fine);save.money-=fee;
          startText(`Pena cumprida. Liberação concluída · ${cash.format(fee)}.`,3.6);
        }
        world.checkpoint();
      }
      const actions=[
        {...pos(-10.2,-9.25),range:1.57,label:"Descansar no beliche",use(){
          if(custody().rests>=2){startText("Você já descansou por hoje.",2.6);return;}
          custody().rests++;custody().remaining=Math.max(0,custody().remaining-11);
          player.health=Math.min(100,player.health+14);world.saveProfile();
          startText(`Você descansou · ${Math.ceil(custody().remaining)} s para a liberação.`,2.8);
        }},
        {...pos(-2.4,-6.37),range:1.54,label:"Pegar refeição",use(){
          if(custody().ate){startText("Você já pegou sua refeição.",2.4);return;}
          custody().ate=true;player.health=Math.min(100,player.health+25);world.saveProfile();
          startText("Refeição servida. Você recuperou vida.",2.8);
        }},
        {...pos(5.9,-4.25),range:1.62,label:"Conversar com o detento",use(){
          startText("O portão do pátio abre por alguns segundos durante a ronda. Ali no fundo, ó.",4.8);
        }},
        {...pos(10.2,-D+1.42),range:1.62,label:"Verificar portão do pátio",use(){
          if(jail.escapeWindow)leave(true);
          else startText("Portão fechado. Espere pela próxima ronda ou cumpra a pena.",3.2);
        }},
        {...pos(0,4.78),range:1.75,label:"Consultar liberação",use(){
          const remaining=Math.ceil(custody().remaining);
          if(remaining===0)leave(false);
          else startText(`Faltam ${remaining} s de pena.`,2.5);
        }},
      ];
      jail={cell,yard,actions,outside,
        get detained(){return Boolean(custody());},
        get escapeWindow(){const elapsed=custody()?.elapsed??0;return elapsed>=15&&elapsed%18>=15;},
        enter(fine,level){
          if(fine!==undefined)save.custody={fine,remaining:45+level*9,elapsed:0,rests:0,ate:false};
          if(!custody())return;
          // A câmera e os controles voltam ao modo a pé assim que o jogador chega à cela.
          world.move(cell);world.saveProfile();
          startText("Você está na cadeia. Cumpra a pena ou procure uma saída pelo pátio.",4.8);
        },
        action(){
          if(!custody())return;
          const point=actions.find(p=>Math.hypot(player.pos.x-p.x,player.pos.z-p.z)<=p.range&&Math.abs(player.pos.y-p.y)<1.25);
          if(point?.label==="Verificar portão do pátio"&&this.escapeWindow)return {...point,label:"Fugir pelo pátio"};
          return point;
        },
        update(dt){
          const state=custody();if(!state)return;
          state.elapsed+=dt;state.remaining=Math.max(0,state.remaining-dt);
          saveTimer+=dt;
          if(saveTimer>=5){saveTimer=0;world.saveProfile();}
        },
      };
    }

    function park(site){
      const building=place(site),{W,D,box,shape,slab,label,marker,tree}=building;
      if(site.park==="figueira"){
        window.MTAPracas.figueira(building);
        marker(0,D-3,"P",{color:"#b7dda3"});
        building.finish();
        return;
      }
      slab(0,0,W*2,D*2,0,0x788b5b);
      slab(0,0,3.06,D*2,.026,concrete,.054);
      slab(0,0,W*2,2.86,.026,concrete,.054);
      for(const side of [-1,1]){
        slab(side*W*.84,0,1.48,D*1.67,.030,0xb6ac98,.06);
        slab(0,side*D*.82,W*1.68,1.48,.030,0xb6ac98,.06);
      }
      for(let z=-D+1;z<D;z+=.92){
        const bend=Math.sin(z*.43)*.30;
        for(const side of [-1,1])box(side*(.91+bend),.059,z,.38,.024,.72,0x6d6a61);
      }
      label(site.name.toUpperCase(),0,1.60,D-.85,Math.min(W*1.5,21),.76);
      for(const side of [-1,1]){
        box(side*5.4,1.3,D-.89,.105,2.62,.11,metal,true);
        for(const z of [-D*.56,D*.53]){
          const x=side*W*.48;
          for(const end of [-1,1])box(x+end*.80,.25,z,.09,.49,.53,metal,true);
          for(let slat=0;slat<4;slat++){
            box(x,.49,z-.25+slat*.15,2.15,.079,.125,0x94714f);
            box(x,.59+slat*.108,z-.325,2.15,.085,.055,0xa98258);
          }
          shape("cylinder",x,1.78,z+2.30,.13,3.56,.13,metal);
          shape("sphere",x,3.57,z+2.30,.42,.63,.42,0xffe1a4);
          shape("cone",x,3.94,z+2.30,.61,.22,.61,metal);
          box(x+side*1.68,.15,z-2.15,2.48,.30,1.38,0xc0b396);
          for(let i=0;i<5;i++){
            const px=x+side*1.68+(i-2)*.42;
            shape("sphere",px,.36,z-2.15,.52,.39,.66,0x637f4d);
            shape("sphere",px,.52,z-2.11,.23,.13,.25,i%3?0xe0b3a0:0xd08b52);
          }
        }
      }
      for(const [x,z,scale] of [[-W*.76,-D*.63,1.13],[-W*.73,D*.58,.95],[W*.72,D*.63,.86],[-W*.43,-D*.32,1]]){
        tree(x,z,scale);
      }
      if(site.park==="luz"){
        slab(-W*.66,-D*.46,11.2,7.3,.07,0xa19078,.12);
        box(-W*.66,.58,-D*.46-3.64,11.2,.98,.13,metal,true);
        box(-W*.66-5.6,.58,-D*.46,.13,.98,7.3,metal,true);
        label("MIRANTE · PONTE HERCÍLIO LUZ",-W*.66,1.29,-D*.46-3.53,8.35,.56);
        tree(W*.68,-D*.66,1.18);
      }else if(site.park==="playground"){
        slab(W*.53,-D*.43,W*.74,D*.70,.055,0xa78668,.09);
        const sx=W*.55,sz=-D*.46;
        for(const side of [-1,1]){
          box(sx+side*1.42,1.28,sz,.12,2.56,.14,metal,true);
          box(sx+side*.62,1.12,sz,.036,1.95,.037,0xd5d3c4);
        }
        box(sx,2.56,sz,2.98,.14,.15,0x537b8c);
        box(sx,.23,sz,1.45,.14,.38,0xa65b48,true);
        tree(-W*.56,-D*.62,1.2);
        if(site.id==="praca-getulio-vargas")window.MTAPracas.bust(building,"hoepcke",-6.4,-1,0);
      }else if(site.park==="nature"){
        for(const side of [-1,1])for(let i=0;i<7;i++){
          tree(side*W*(.43+.22*(i%2)),(i-3)*D*.237,1.12+(i%3)*.23,i%4===1);
        }
        const pondX=W*.43,pondZ=D*.38;
        shape("cylinder",pondX,.07,pondZ,W*.55,.13,D*.60,0x8a9b73);
        shape("cylinder",pondX,.146,pondZ,W*.49,.035,D*.53,0x67918b);
        for(let i=0;i<8;i++){
          const x=pondX+Math.cos(i*2.39)*W*.17,z=pondZ+Math.sin(i*2.39)*D*.18;
          shape("cylinder",x,.174,z,.64,.025,.50,0x537647);
          shape("sphere",x,.247,z,.18,.12,.19,0xe9d0ca);
        }
        slab(pondX,pondZ-D*.23,W*.56,1.8,.27,0xa38a68,.22);
      }else{
        const courtX=W*.56,courtZ=-D*.48,width=W*.67,depth=D*.65;
        slab(courtX,courtZ,width,depth,.054,0x657b80,.09);
        for(const side of [-1,1]){
          box(courtX,.10,courtZ+side*depth*.47,width*.96,.028,.065,paint);
          box(courtX+side*width*.47,.10,courtZ,.065,.028,depth*.94,paint);
          box(courtX,1.53,courtZ+side*depth*.47,.115,3,.12,metal,true);
          box(courtX,2.91,courtZ+side*depth*.44,1.45,.87,.15,ivory);
        }
        for(const side of [-1,1])slab(side*(W-2.25),0,1.85,D*1.6,.033,0xa59c8e,.057);
      }
      if(site.park==="coqueiros"){
        slab(-W-4,0,8,2.65,.026,concrete,.054);
        label("PARQUE DE COQUEIROS",-W+.3,1.47,0,9.4,.63,-Math.PI/2);
        marker(-W-4,0,"P",{color:"#b7dda3"});
      }else marker(0,D-2,"P",{color:"#b7dda3"});
      building.finish();
    }

    for(const site of sites){
      if(site.park)park(site);
      else if(site.dealer)dealership(site);
      else if(site.workshop)workshop(site);
      else if(site.hospital)hospital(site);
      else if(site.jail)prison(site);
      else mall(site);
    }
    places.push(...window.MTAOrla.mount(world,{title,placeBox,draw}));
    window.MTACidadeKit={world,points,places,hospitals,place,frame,entrance,retail,mall,hospital,openMenu};
    let visibility=0;
    return {places,points,services,hospitals,jail,
      nearestHospital(position){
        return hospitals.reduce((best,p)=>!best||Math.hypot(p.recovery.x-position.x,p.recovery.z-position.z)
          <Math.hypot(best.recovery.x-position.x,best.recovery.z-position.z)?p:best,null);
      },
      update(dt){
        jail?.update(dt);
        visibility-=dt;
        if(visibility>0)return;
        visibility=.24;
        for(const place of places)place.group.visible=Math.hypot(player.pos.x-place.x,player.pos.z-place.z)<700;
      },
    };
  }

  return Object.freeze({register,prepare,reserved,streetAt,labels,mount});
})();
