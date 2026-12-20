/* Reconstituições 3D dos monumentos, com as identificações do inventário do Iphan. */
window.MTAPracas = (() => {
  "use strict";

  const figures = {
    cruz:{name:"Cruz e Sousa",dates:"1861–1898 · Poeta",skin:0x62674d,head:[.25,.36,.24],hair:"short",mustache:.20},
    victor:{name:"Victor Meirelles",dates:"1832–1903 · Pintor",skin:0x6d5b43,head:[.26,.34,.26],hair:"side",mustache:.19,beard:"full"},
    jeronimo:{name:"Jerônimo Coelho",dates:"1806–1860 · Imprensa catarinense",skin:0x5f5b46,head:[.26,.35,.25],hair:"part",mustache:.17,beard:"sides",uniform:true},
    boiteux:{name:"José Boiteux",dates:"1865–1934 · Historiador",skin:0x705e46,head:[.255,.35,.25],hair:"part",mustache:.21},
    hoepcke:{name:"Carl Hoepcke",dates:"1844–1924 · Monumento de 1925",skin:0x65715d,head:[.28,.34,.26],hair:"receding",mustache:.22,beard:"long"},
  };

  function bust(place,key,x,z,facing=0){
    const f=figures[key];
    const {box,shape,stone,label,heightAt}=place;
    const top=heightAt(x,z),co=Math.cos(facing),si=Math.sin(facing);
    const rotated=(u,v)=>[x+u*co+v*si,z-u*si+v*co];
    const base=key==="hoepcke"?0x838178:0xc2b7a4,cap=key==="hoepcke"?0xa09a8b:0xe2d0b8;
    box(x,top+.115,z,1.31,.23,1.26,base,true);
    box(x,top+.27,z,1.12,.10,1.09,cap);
    box(x,top+.85,z,.86,1.16,.82,base,true);
    box(x,top+1.47,z,1.08,.15,1.03,cap);
    const bronze=f.skin,shadow=0x373b31,patina=0x6a7055;
    function part(form,u,y,v,w,h,d,color,tilt=0,roll=0){
      const [px,pz]=rotated(u,v);
      shape(form,px,top+1.545+y,pz,w,h,d,color,facing,tilt,roll);
    }
    stone(x,top+.85,z,1.145,facing);
    part("sphere",0,.095,0,.94,.25,.49,bronze);
    part("sphere",0,.23,.015,.71,.39,.47,bronze);
    for(const s of [-1,1]){
      part("sphere",s*.33,.155,.01,.32,.28,.38,bronze,0,s*.24);
      part("box",s*.112,.30,.218,.075,.24,.046,patina,0,s*.53);
    }
    part("sphere",0,.39,.005,.222,.25,.226,bronze);
    part("box",0,.295,.245,.054,.15,.026,shadow);

    const [hw,hh,hd]=f.head;
    part("sphere",0,.58,-.007,hw*2,hh*1.44,hd*1.83,bronze);
    part("sphere",0,.473,.047,hw*1.47,.27,hd*1.78,bronze);
    for(const s of [-1,1]){
      part("sphere",s*hw*.94,.566,.002,.074,.139,.097,bronze,0,s*.07);
      part("sphere",s*.108,.537,.163,.138,.118,.123,bronze);
      part("sphere",s*.093,.607,.189,.10,.024,.034,shadow);
      part("sphere",s*.088,.631,.184,.127,.036,.055,bronze,0,s*.09);
      part("sphere",s*.104,.503,.183,.08,.020,.046,shadow,0,-s*.08);
    }
    part("sphere",0,.562,.206,.064,.134,.106,bronze,-.14);
    part("sphere",0,.541,.239,.105,.065,.094,bronze);
    part("sphere",0,.485,.181,.169,.027,.040,shadow);
    for(const s of [-1,1])part("sphere",s*f.mustache*.245,.520,.231,f.mustache*.58,.046,.063,shadow,0,s*.12);

    if(f.hair!=="receding"){
      const lift=f.hair==="side"?.033:f.hair==="short"?-.025:0;
      part("sphere",0,.757+lift,-.025,hw*2.02,.174,hd*1.76,shadow,.08);
      for(const s of [-1,1])for(let i=0;i<4;i++){
        part("sphere",s*(.06+i*.042),.755+lift-.012*i,.081-.013*i,.095,.108,.20,
          i%2?patina:shadow,-s*.24,s*(f.hair==="part"?.31:.12));
      }
    }else part("sphere",0,.69,-.10,hw*1.99,.173,.245,shadow);
    if(f.beard){
      for(const s of [-1,1])part("sphere",s*.142,.45,.133,.144,.21,.215,shadow,0,s*.13);
      if(f.beard!=="sides")part("sphere",0,f.beard==="long"?.377:.418,.154,.281,f.beard==="long"?.288:.178,.247,shadow);
    }
    if(f.uniform)for(const s of [-1,1])part("sphere",s*.35,.25,.055,.23,.054,.37,patina);
    const [px,pz]=rotated(0,.444);
    label(f.name,px,top+1.06,pz,.81,.176,facing);
    label(f.dates,px,top+.85,pz,.81,.137,facing);
  }

  function figueira(place){
    bust(place,"cruz",-18.1,11.2,Math.PI/2);
    bust(place,"victor",17.9,10.7,-Math.PI/2);
    bust(place,"jeronimo",-18.6,-9.8,Math.PI/2);
    bust(place,"boiteux",17.7,-11,-Math.PI/2);
    const {box,shape,tree,label,heightAt,D}=place;
    for(const side of [-1,1]){
      tree(side*21.5,-D*.68,2.15,false,"tropical-coconut-palm");
      tree(side*21.3,D*.62,1.95,false,"tropical-coconut-palm");
      for(const z of [-17,18]){
        const x=side*19.6,y=heightAt(x,z);
        box(x,y+.11,z,3.85,.24,7.9,0xaf9f82);
        box(x,y+.25,z,3.65,.11,7.72,0x767e51);
        for(let i=0;i<8;i++){
          const px=x+Math.sin(i*3.9)*.89,pz=z-3.25+i*.93;
          shape("sphere",px,y+.54,pz,1.18,.67,1.02,i%2?0x577448:0x638051);
          shape("sphere",px+.26,y+.83,pz,.42,.13,.46,i%3?0xe3b29d:0xca7b64);
        }
      }
      for(const z of [-20,18]){
        const x=side*9.3,y=heightAt(x,z);
        shape("cylinder",x,y+.10,z,7.2,.22,4.85,0xc0ad8f);
        shape("cylinder",x,y+.227,z,6.94,.055,4.56,0x6c7e55);
        for(let i=0;i<11;i++){
          const a=i*Math.PI*2/11,px=x+2.66*Math.cos(a),pz=z+1.62*Math.sin(a);
          shape("sphere",px,y+.46,pz,.92,.62,.88,i%2?0x466641:0x547b4c);
          shape("sphere",px+.13,y+.75,pz,.28,.12,.28,i%3?0xe2b5a1:0xbb7761);
        }
      }
    }
    const z=-24,y=heightAt(0,z);
    shape("cylinder",0,y+.24,z,7.9,.47,7.9,0xb2a389);
    shape("cylinder",0,y+.48,z,7.36,.12,7.36,0xd4c7b1);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,px=Math.cos(a)*3.27,pz=z+Math.sin(a)*3.27;
      shape("cylinder",px,y+1.97,pz,.17,2.85,.17,0x38504a);
    }
    shape("cone",0,y+3.84,z,8.0,1.52,8.0,0x506761);
    shape("sphere",0,y+4.67,z,.25,.32,.25,0xad8d57);
    label("PRAÇA DA FIGUEIRA",0,heightAt(0,D-2)+1.41,D-2,9.9,.77);
  }

  return Object.freeze({bust,figueira});
})();
