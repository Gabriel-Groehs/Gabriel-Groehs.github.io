/* Acabamento do veículo blindado cenográfico. */
window.MTABlindados = (() => {
  "use strict";

  function geometry(size, { Builder, box, cylinder, wheel, matrix, tint }) {
    const hull = new Builder(), tower = new Builder();
    const olive=0x68714d, edge=0x50583e, shade=0x353e30, dust=0x827760, steel=0x383b35;
    const add=(b,shape,x,y,z,w,h,d,color,yaw=0,pitch=0,roll=0)=>
      b.add(shape,matrix(x,y,z,yaw,w,h,d,pitch,roll),tint(color));
    function armor(b, rings, colors){
      const pts=rings.map(([y,width,depth,z])=>[
        [-width*.34,y,z-depth/2],[width*.34,y,z-depth/2],[width/2,y,z-depth*.33],
        [width/2,y,z+depth*.29],[width*.34,y,z+depth/2],[-width*.34,y,z+depth/2],
        [-width/2,y,z+depth*.29],[-width/2,y,z-depth*.33],
      ]);
      for(let level=0;level<pts.length-1;level++)for(let i=0;i<8;i++){
        const j=(i+1)%8,a=pts[level],c=pts[level+1],color=tint(colors[(i+level)%colors.length]);
        b.tri(a[i],c[i],a[j],color);b.tri(a[j],c[i],c[j],color);
      }
      const top=pts.at(-1);
      for(let i=1;i<top.length-1;i++)b.tri(top[0],top[i+1],top[i],tint(colors[0]));
    }
    const side=size.Wd*.38, span=2.51;
    armor(hull,[[.26,2.15,5.8,-.05],[1.04,3.14,7.12,0],[1.53,3.06,5.77,-.29]], [olive,edge,shade]);
    add(hull,box,0,1.52,-2.21,2.60,.16,1.72,olive);
    for(let i=0;i<12;i++)add(hull,box,0,1.615,-2.94+i*.13,1.68,.033,.055,steel);
    add(hull,box,0,1.57,1.82,.98,.14,.79,edge);
    for(const s of [-1,1]){
      add(hull,box,s*side,1.15,-.03,.89,.19,6.00,dust);
      for(let i=0;i<6;i++){
        const at=-2.41+i*.96;
        add(hull,box,s*1.61,.94,at,.16,.45,.91,i%3===0?edge:olive);
        add(hull,box,s*1.704,1.03,at,.051,.066,.064,steel);
      }
      for(let i=0;i<7;i++){
        const at=-span+i*span/3;
        add(hull,wheel,s*side,.46,at,.858,.47,.858,0x222724,0,0,Math.PI/2);
        add(hull,cylinder,s*(side+.25),.46,at,.63,.11,.63,edge,0,0,Math.PI/2);
        add(hull,cylinder,s*(side+.32),.46,at,.22,.06,.22,steel,0,0,Math.PI/2);
        for(let j=0;j<5;j++){
          const a=j*Math.PI*.4;
          add(hull,cylinder,s*(side+.326),.46+Math.sin(a)*.216,at+Math.cos(a)*.216,.061,.035,.061,dust,0,0,Math.PI/2);
        }
      }
      add(hull,box,s*1.16,.86,3.38,.42,.28,.16,0x262d29);
      add(hull,box,s*1.16,.87,3.47,.22,.12,.043,0xdad0aa);
      add(hull,box,s*1.12,1.18,-3.39,.25,.13,.051,0x973a32);
      add(hull,box,s*1.16,.94,-3.28,.17,.24,.24,dust);
    }
    armor(tower,[[.02,2.38,3.38,-.19],[.47,2.83,3.79,-.24],[.93,2.13,2.81,-.43]], [edge,olive,shade]);
    add(tower,box,0,.49,1.61,.91,.56,.62,shade);
    add(tower,cylinder,0,.57,1.96,.41,.64,.41,edge,0,Math.PI/2);
    add(tower,cylinder,0,.57,3.26,.22,3.05,.22,olive,0,Math.PI/2);
    add(tower,cylinder,0,.57,3.73,.32,.64,.32,shade,0,Math.PI/2);
    add(tower,cylinder,0,.57,4.85,.25,.20,.25,steel,0,Math.PI/2);
    add(tower,cylinder,0,.57,4.958,.17,.011,.17,0x151819,0,Math.PI/2);
    for(const s of [-1,1]){
      add(tower,cylinder,s*.57,.995,-.63,.72,.15,.72,edge);
      add(tower,box,s*.57,1.09,-.91,.32,.12,.11,dust);
      add(tower,box,s*.94,1.04,.36,.31,.29,.47,olive);
      add(tower,box,s*.94,1.08,.61,.19,.10,.027,0x395d61);
      add(tower,box,s*1.18,.46,-1.08,.24,.43,1.08,shade);
      for(let i=0;i<5;i++)add(tower,box,s*1.32,.43,-1.43+i*.17,.065,.34,.065,dust);
      add(tower,cylinder,s*.84,1.02,-1.39,.115,.18,.115,steel);
      add(tower,cylinder,s*.84,1.59,-1.44,.028,1.08,.028,steel,0,-.10);
    }
    return {hull:hull.build(),turret:tower.build(),side,span};
  }

  function addTracks(parent, {side,span}, {Instances,box,material,matrix}){
    const radius=.40,centerY=.47,long=span*2;
    const halfTurn=Math.PI*radius,loop=long*2+halfTurn*2;
    const count=49, spacing=loop/count;
    const shoes=new Instances(box,material,count*2);
    shoes.name="Esteiras · sapatas articuladas";shoes.castShadow=true;
    shoes.frustumCulled=false;parent.add(shoes);
    let phase=0;
    function animate(distance){
      phase=(phase+distance%loop+loop)%loop;
      for(let i=0;i<count;i++){
        let at=(i*spacing+phase)%loop, y,z,pitch=0;
        if(at<long){y=centerY-radius;z=span-at;}
        else if((at-=long)<halfTurn){
          const a=at/radius;y=centerY-Math.cos(a)*radius;z=-span-Math.sin(a)*radius;pitch=a;
        }else if((at-=halfTurn)<long){y=centerY+radius;z=-span+at;}
        else{
          const a=(at-long)/radius;y=centerY+Math.cos(a)*radius;z=span+Math.sin(a)*radius;pitch=a;
        }
        const transform=matrix(-side,y,z,0,.69,.087,spacing*.86,pitch);
        shoes.setMatrixAt(i,transform);
        transform.elements[12]=side;
        shoes.setMatrixAt(i+count,transform);
      }
      shoes.instanceMatrix.needsUpdate=true;
    }
    animate(0);return animate;
  }
  function helicopter({Builder,box,cylinder,matrix,tint}){
    const b=new Builder();
    const part=(shape,x,y,z,w,h,d,color,pitch=0)=>b.add(shape,matrix(x,y,z,0,w,h,d,pitch),tint(color));
    for(const side of [-1,1]){
      part(box,side*1.35,1.24,-.19,1.53,.17,1.10,0x434e3c);
      part(box,side*1.96,1.11,.01,.44,.47,1.69,0x373e39);
      for(const off of [-.27,.27])part(cylinder,side*1.96+off,.97,.15,.24,2.0,.24,0x515a4c,Math.PI/2);
      part(cylinder,side*1.15,1.13,1.05,.20,1.42,.20,0x262e2c,Math.PI/2);
      part(box,side*1.15,1.16,.45,.38,.33,.67,0x3e4741);
    }
    return b.build();
  }
  return Object.freeze({geometry,addTracks,helicopter});
})();
