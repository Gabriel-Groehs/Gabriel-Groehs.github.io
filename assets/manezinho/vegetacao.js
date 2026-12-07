/* Formas autorais de restinga, baseadas nas espécies descritas no Atlas de Florianópolis. */
window.MTAFlora = (() => {
  "use strict";

  const zones = [
    { name:"Joaquina", bounds:[857,944,-135,250], clusters:36 },
    { name:"Campeche", bounds:[855,949,646,1050], clusters:32 },
    { name:"Pântano do Sul", bounds:[650,795,1250,1371], clusters:24 },
    { name:"Jurerê", bounds:[185,443,-1412,-1327], clusters:26 },
    { name:"Canasvieiras", bounds:[543,832,-1475,-1382], clusters:26 },
  ];
  const turn = Math.PI * 2;

  function grass(Builder,tint,rng) {
    const mesh=new Builder();
    const colors=[0x53673c,0x788851,0x626d3d,0x908c5c,0x5d7748].map(tint);
    for(let i=0;i<18;i++){
      const angle=rng()*turn, ux=Math.cos(angle), uz=Math.sin(angle);
      const height=.15+rng()*.35, lean=.10+rng()*.26;
      const root=(.01+rng()*.175), width=.016+rng()*.025;
      const color=colors[i%colors.length];
      const point=(t,side)=>[ux*(root+lean*t*t)-uz*width*(1-t)*side,
        .016+height*t*(1-.23*t),uz*(root+lean*t*t)+ux*width*(1-t)*side];
      mesh.quad(point(0,-1),point(0,1),point(.38,1),point(.38,-1),color);
      mesh.quad(point(.38,-1),point(.38,1),point(.72,1),point(.72,-1),color);
      mesh.tri(point(.72,-1),point(.72,1),point(1,0),color);
    }
    return mesh.build();
  }

  function leaf(mesh, origin, angle, length, width, rise, paint, spine) {
    const [x,y,z]=origin, dx=Math.cos(angle), dz=Math.sin(angle);
    const at=(t,spread,h=0)=>[x+dx*t*length-dz*spread*width,y+rise*t+h,z+dz*t*length+dx*spread*width];
    const a=at(0,0), b=at(.43,0,width*.19), c=at(.70,0,width*.15), tip=at(1,0,-width*.18);
    for(const side of [-1,1]){
      const near=at(.28,side*.82), belly=at(.60,side), far=at(.88,side*.65,-width*.07);
      mesh.tri(a,near,b,spine);
      mesh.quad(near,belly,c,b,paint);
      mesh.quad(belly,far,tip,c,paint);
    }
  }

  function creeper(Builder,tint,rng) {
    const mesh=new Builder();
    const leafColors=[0x547240,0x658653,0x798d50,0x4a6840].map(tint);
    const brighter=tint(0x738654), petal=tint(0x906987), heart=tint(0x6d3e62);
    for(let branch=0;branch<6;branch++){
      const theta=branch*turn/6+rng()*.55;
      const x=Math.cos(theta),z=Math.sin(theta), reach=.32+rng()*.56;
      for(let i=0;i<5;i++){
        const distance=reach*i/5, side=i%2===0?1:-1;
        leaf(mesh,[x*distance,.026+.035*rng(),z*distance],theta+side*(.5+rng()*.65),
          .10+rng()*.11,.042+rng()*.041,.036+rng()*.044,leafColors[(branch+i)%4],brighter);
      }
      if(branch%3!==0)continue;
      const bx=x*reach*.64,bz=z*reach*.64, by=.115;
      const point=(angle,radius,height)=>[bx+Math.cos(angle)*radius,by+height,bz+Math.sin(angle)*radius];
      for(let i=0;i<5;i++){
        const phase=turn*i/5;
        mesh.quad(point(phase,.014,0),point(phase-.51,.049,.025),
          point(phase,.071,.04),point(phase+.51,.049,.027),petal);
        mesh.tri(point(phase,0,-.002),point(phase,.019,.007),point(phase+.62,.022,.013),heart);
      }
    }
    return mesh.build();
  }

  function shrub(Builder,tint,rng) {
    const mesh=new Builder();
    const color=[0x4e683d,0x60794c,0x78945f,0x526b45].map(tint), vein=tint(0x6e7750);
    for(let branch=0;branch<8;branch++){
      const heading=branch*turn/8+rng()*.45, dx=Math.cos(heading), dz=Math.sin(heading);
      const height=.32+rng()*.28, radius=.23+rng()*.25;
      for(let tier=1;tier<=5;tier++){
        const t=tier/5, reach=radius*t**1.3;
        const y=.04+height*t;
        const center=[dx*reach,y,dz*reach];
        for(const sign of [-1,1]){
          leaf(mesh,center,heading+sign*(.44+rng()*1.43),.10+rng()*.15,.028+rng()*.025,
            .025+rng()*.085,color[(branch+tier)%4],vein);
        }
      }
    }
    return mesh.build();
  }

  function populate(scene,collisions,mode,tools) {
    const { Builder, Material, side, seed, tint, matrix, groundAt, coastHeight,
      habitat, road, clearRoad = () => true, wind, instances }=tools;
    const rng=seed(603177);
    const types=[
      { geometry:grass(Builder,tint,rng), data:[], wind:.036 },
      { geometry:creeper(Builder,tint,rng), data:[], wind:.025 },
      { geometry:shrub(Builder,tint,rng), data:[], wind:.019 },
    ];
    const factor=mode==="baixa"?.50:mode==="media"?.76:1;
    const summary=[];
    function viable(x,z) {
      const shore=coastHeight(x,z);
      return shore>1.45 && shore<13.8 && habitat(x,z)>.24 && road(x,z)<.018 && clearRoad(x,z)
        && !collisions.pointBlocked(x,z,groundAt(x,z)+.46);
    }

    for(const zone of zones){
      const [left,right,top,bottom]=zone.bounds;
      const goal=Math.round(zone.clusters*factor);
      let clusters=0, plants=0, sample=null;
      for(let attempt=0;attempt<goal*28 && clusters<goal;attempt++){
        const x=left+rng()*(right-left), z=top+rng()*(bottom-top);
        if(!viable(x,z))continue;
        let added=0;
        const choice=rng();
        for(let j=0;j<6;j++){
          const px=x+(rng()-.5)*7.6, pz=z+(rng()-.5)*7.6;
          if(!viable(px,pz))continue;
          const type=choice<.53?0:choice<.84?1:rng()<.65?2:0;
          const size=(type===2?1.17:.94)*(.66+rng()*.73);
          types[type].data.push({m:matrix(px,groundAt(px,pz)-.014,pz,rng()*turn,
            size,size*(.81+rng()*.34),size)});
          added++;
        }
        if(added){clusters++;plants+=added;sample??=[x,z];}
      }
      summary.push({ zone:zone.name, clusters, plants, sample });
    }
    const count=types.map(type=>{
      const material=new Material({ vertexColors:true, side, roughness:.93, metalness:0 });
      wind(material,type.wind);
      const parts=instances(scene,type.geometry,material,type.data,78,{cast:false,recv:true,cull:145});
      return parts.length;
    });
    return { zones:summary, batches:count.reduce((sum,n)=>sum+n,0) };
  }

  function shapeCrown(geometry, width, height, center, variation) {
    const points=geometry.getAttribute("position");
    const normals=geometry.getAttribute("normal");
    for(let i=0;i<points.count;i++){
      const x=points.getX(i),y=points.getY(i),z=points.getZ(i);
      const lobes=Math.sin(x*6.0+z*3.9+y*2.7)*Math.cos(y*5.4-z*3.6);
      const scallop=Math.sin((x+y)*11.2+z*5.3)*.27;
      const radius=1+variation*(lobes*.73+scallop);
      points.setXYZ(i,x*radius*width,center+y*radius*height,z*radius*width);
      const nx=x/width,ny=y/height,nz=z/width;
      const length=Math.hypot(nx,ny,nz)||1;
      normals.setXYZ(i,nx/length,ny/length,nz/length);
    }
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
  }

  function leafLighting(material) {
    const prior=material.onBeforeCompile;
    material.onBeforeCompile=function(shader,renderer){
      prior.call(this,shader,renderer);
      shader.vertexShader="varying vec3 vMtaLeaves;\n"+shader.vertexShader.replace("#include <begin_vertex>",`
        #include <begin_vertex>
        vMtaLeaves = position;
        #ifdef USE_INSTANCING
          vMtaLeaves += instanceMatrix[3].xyz * .051;
        #endif
      `);
      shader.fragmentShader="varying vec3 vMtaLeaves;\n"+shader.fragmentShader.replace("#include <color_fragment>",`
        #include <color_fragment>
        vec3 leaves = vMtaLeaves * 9.8;
        float relief = sin(leaves.x + cos(leaves.y*.87 + leaves.z*.38)*1.19)
          * cos(leaves.z*.91 + sin(leaves.y*1.15)*1.06);
        float spread = sin(dot(vMtaLeaves, vec3(2.83,2.14,1.57))) * cos(vMtaLeaves.y*3.97);
        float reach = 1.0-smoothstep(.20,.92,length(fwidth(leaves)));
        float sunlit = smoothstep(-.55,.78,normalize(vNormal).y) * .06;
        diffuseColor.rgb *= 0.90 + 0.12*spread + 0.21*reach*relief + sunlit;
      `);
    };
    return material;
  }

  function broadleaf(Builder, Cylinder, Icosahedron, matrix, color, low) {
    const trunk = new Builder();
    const limb = (from, to, base, tip, shade) => {
      const dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2];
      const angle = Math.atan2(dz, dx);
      trunk.add(new Cylinder(tip, base, Math.hypot(dx, dy, dz) + .06, 7),
        matrix((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2,
          -angle, 1, 1, 1, 0, -Math.atan2(Math.hypot(dx, dz), dy)), color(shade));
    };
    limb([0, 0, 0], [.04, 1.6, 0], .35, .23, 0x6d5744);
    limb([.04, 1.55, 0], [-.13, 3.32, 0], .24, .13, 0x66513e);
    limb([-.13, 3.25, 0], [.33, 5.19, 0], .13, .04, 0x735d45);
    limb([-.04, 2.45, 0], [-1.47, 4.22, .55], .132, .038, 0x6f5943);
    if (!low) {
      limb([-.10, 3.12, 0], [1.37, 4.64, -.58], .107, .035, 0x685542);
      limb([0, 3.68, 0], [.12, 4.42, 1.16], .083, .026, 0x725d47);
    }
    const crown = new Builder();
    const lobes = low
      ? [[0, 4.6, 0, 2.44, 1.95, 0xf5f7e7], [-1.15, 4.24, .3, 1.44, 1.43, 0xc2d5b4]]
      : [[.07, 5.21, -.20, 1.88, 1.71, 0xf3f7df], [-1.34, 4.25, .42, 1.63, 1.36, 0xc1d5ac],
         [1.37, 4.58, -.57, 1.55, 1.32, 0xdce8c1], [.29, 4.57, 1.07, 1.66, 1.37, 0xd5e2be]];
    for (const [i, [x, y, z, width, height, tint]] of lobes.entries()) {
      const geometry = new Icosahedron(1, low && i > 0 ? 0 : 1);
      shapeCrown(geometry, width, height, 0, .28);
      crown.add(geometry, matrix(x, y, z, i * 1.9, 1, 1, .88 + i * .08), color(tint));
    }
    return { trunk: trunk.build(), crown: crown.build() };
  }

  function palmFrond() {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    const center = 63;
    for (let i = 0; i < 46; i++) {
      const t = (i + 2) / 49, x = t * 482 - 4;
      const length = 7 + 53 * Math.sin(Math.pow(t, .74) * Math.PI);
      for (const side of [-1, 1]) {
        const tip = x + 26 - t * 6 + side * Math.sin(i * 4.6) * 3;
        const y = center + side * length * (.91 + .09 * Math.sin(i * 3.1 + side));
        const blade = ctx.createLinearGradient(x, center, tip, y);
        const base = 27 + 3 * Math.sin(i * 1.7) + (side > 0 ? 3 : 0);
        blade.addColorStop(0, "hsl(91, 42%, " + base + "%)");
        blade.addColorStop(.46, "hsl(88, 49%, " + (base + 10) + "%)");
        blade.addColorStop(1, "hsl(73, 47%, " + (base + 6) + "%)");
        ctx.fillStyle = blade;
        ctx.beginPath();
        ctx.moveTo(x - 2, center);
        ctx.bezierCurveTo(x + 2, center + side * length * .58, tip - 8, y, tip, y);
        ctx.quadraticCurveTo(x + 12, center + side * length * .42, x + 4, center);
        ctx.fill();
      }
    }
    ctx.fillStyle = "#88904a";
    ctx.beginPath();
    ctx.moveTo(0, center - 2.5);
    ctx.lineTo(511, center + .1);
    ctx.lineTo(0, center + 2.5);
    ctx.fill();
    return canvas;
  }

  function barkLighting(material, palm = false) {
    const prior = material.onBeforeCompile;
    material.customProgramCacheKey = () => palm ? "mta-palm-bark" : "mta-broadleaf-bark";
    material.onBeforeCompile = function(shader, renderer) {
      prior.call(this, shader, renderer);
      shader.vertexShader = "varying vec3 vMtaBark;\n" + shader.vertexShader.replace(
        "#include <begin_vertex>", "#include <begin_vertex>\nvMtaBark = position;");
      const pattern = palm
        ? "float grain = .5 + .5*sin(vMtaBark.y*55.0 + sin(vMtaBark.z*20.0)*.8);"
        : "float grain = .5 + .5*sin(vMtaBark.x*71.0 + vMtaBark.z*56.0 + sin(vMtaBark.y*2.9)*2.2);";
      shader.fragmentShader = "varying vec3 vMtaBark;\n" + shader.fragmentShader.replace(
        "#include <color_fragment>", "#include <color_fragment>\n" + pattern + `
          float fade = 1.0-smoothstep(.015,.065,length(fwidth(vMtaBark)));
          float patches = sin(vMtaBark.y * 6.8 + vMtaBark.x * 11.0) * sin(vMtaBark.z * 14.0);
          diffuseColor.rgb *= .94 + .11 * patches + fade * (.22 * grain - .09);
        `);
    };
    return material;
  }

  return Object.freeze({ populate, shapeCrown, leafLighting, broadleaf, palmFrond, barkLighting });
})();