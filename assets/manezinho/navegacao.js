/* Canal balizado entre a Baía Norte e a Baía Sul. */
window.MTANavegacao = (() => {
  "use strict";

  const passageX=-226;
  const crossings=[
    {id:"hercilio-luz",name:"Ponte Hercílio Luz",z:0},
    {id:"colombo-salles",name:"Ponte Colombo Salles",z:170},
    {id:"pedro-ivo",name:"Ponte Pedro Ivo Campos",z:201},
  ];
  const route={name:"Canal sob as pontes",types:["lancha","passeio","baleeira","jetski"],pts:[
    [-222,-103],[-222,-34],[-222,74],[-222,144],[-222,237],[-222,298],
    [-230,298],[-230,238],[-230,140],[-230,62],[-230,-37],[-230,-103],
  ]};

  function channel(x,z){
    return Math.abs(x-passageX)<11&&crossings.some(p=>Math.abs(z-p.z)<32);
  }

  function clearance(x,z,surfaces){
    let ceiling=Infinity;
    for(const deck of surfaces){
      if(!deck.deck||!(/^(HL|CS|PI|V2:)/).test(deck.name))continue;
      const dx=x-deck.cx,dz=z-deck.cz;
      const along=dx*deck.ca+dz*deck.sa,across=-dx*deck.sa+dz*deck.ca;
      if(Math.abs(along)>deck.hl||Math.abs(across)>deck.hw+.15)continue;
      ceiling=Math.min(ceiling,deck.h(along/deck.hl,x,z)-(deck.name==="HL"?.69:1.70));
    }
    return ceiling;
  }

  function mount(world,draw){
    const builder=new world.Builder();
    const add=(shape,x,y,z,w,h,d,color)=>builder.add(world[shape],world.matrix(x,y,z,0,w,h,d),world.tint(color));
    for(const z of [-28,28,143,188,227]){
      for(const side of [-1,1]){
        const x=passageX+side*8.7,color=side<0?0xd7443b:0x368a58;
        add("cylinder",x,.21,z,.90,.61,.90,color);
        add("cylinder",x,.54,z,.66,.09,.66,0xf4eee3);
        add("cylinder",x,.76,z,.094,.45,.094,0x414a48);
        add("sphere",x,1.02,z,.18,.23,.18,color);
      }
    }
    for(const p of crossings)world.mapPoints.push({id:`canal-${p.id}`,label:`Canal navegável · ${p.name}`,
      icon:"~",x:passageX,z:p.z,color:"#84e5ec",size:5,edge:false,arrival:8});
    draw(builder,world.scene,"Boias do canal sob as pontes");
  }

  return Object.freeze({channel,clearance,mount,route});
})();
