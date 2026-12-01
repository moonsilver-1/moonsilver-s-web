import * as THREE from "three";

const BASE_HALF = 2.8;
const rope = 0xe1c59a, coal = 0x404855, bronze = 0xb57c49;

function timberBoom(Model) {
  const m = new Model();
  // Three lashed timbers with visible end grain and binding straps.
  for (let i = 0; i < 3; i++) {
    const z = (i - 1) * .45;
    m.bar([-BASE_HALF, .31, z], [BASE_HALF, .31, z], .27, i % 2 ? 0xb17646 : 0xd29252, 9);
    for (const x of [-2.05, -.75, .75, 2.05]) {
      m.bar([x - .057,.31,z],[x + .057,.31,z],.294,rope,9);
    }
  }
  for (const x of [-1.75, 1.75]) m.box(x,.58,0,.19,.11,1.42,0x754d35);
  m.box(0,.49,.68,1.27,.49,.08,0x794a38);
  m.bar([-.36,.37,.74],[0,.62,.74],.046,0xffe7b0);
  m.bar([0,.62,.74],[.36,.37,.74],.046,0xffe7b0);
  return m.finish();
}

function lowBeam(Model) {
  const m = new Model();
  for (const sign of [-1,1]) {
    const x = sign * (BASE_HALF - .14);
    m.add(new THREE.CylinderGeometry(.25,.38,.45,8),coal,x,.21,0);
    m.bar([x,.29,0],[x,3.03,0],.093,0x9b6148,8);
    for (const y of [.55,1.60,2.64]) m.box(x,y,0,.24,.13,.24,rope);
    m.bar([x,2.8,0],[x-sign*.63,1.28,0],.039,rope);
    m.box(x,2.96,0,.25,.13,.27,0xffc68e);
    m.box(x-sign*.25,2.75,0,.49,.25,.045,0xeb8f7a);
  }
  m.box(0,1.13,0,BASE_HALF*2,.36,.24,0xae5c51);
  for (let x=-2.35;x<2.5;x+=.64) m.box(x,1.13,.131,.23,.32,.037,0xffdcb1,[0,0,-.42]);
  // Draped warning pennants form a downward silhouette over the clearance.
  for (const x of [-1.80,0,1.80]) {
    m.bar([x-.22,1.04,.16],[x,.79,.16],.051,0xffedb9);
    m.bar([x,.79,.16],[x+.22,1.04,.16],.051,0xffedb9);
  }
  return m.finish();
}

function reef(Model) {
  const m = new Model();
  for (const [x,y,z,w,h,depth] of [[-.12,.39,.03,1.70,1.52,1.03],[-1.65,.13,-.10,.99,1.06,.78],[1.60,.19,.29,1.17,.83,.87]]) {
    m.add(new THREE.IcosahedronGeometry(1,0),0x586673,x,y,z,[.19,.42,-.18],[w,h,depth]);
    m.add(new THREE.ConeGeometry(w*.50,h*.73,4),0x9ca9a8,x+.08,y+h*.64,z,[.10,.15,-.22]);
  }
  for (let i=0;i<24;i++) {
    const a=i*Math.PI/12;
    m.bar([2.78*Math.cos(a),.064,1.38*Math.sin(a)],[2.76*Math.cos(a+.13),.064,1.35*Math.sin(a+.13)],.036,0xd4e6d4);
  }
  return m.finish();
}

function festivalLantern(Model) {
  const m = new Model();
  m.add(new THREE.SphereGeometry(1,16,10),0xffb358,0,1.27,0,undefined,[.57,.56,.53]);
  for (let i=0;i<8;i++) {
    const a=i*Math.PI/4;
    const ring=(r,y)=>[Math.cos(a)*r,y,Math.sin(a)*r*.93];
    for (const [p,q] of [[ring(.22,.76),ring(.49,.99)],[ring(.49,.99),ring(.58,1.28)],[ring(.58,1.28),ring(.49,1.55)],[ring(.49,1.55),ring(.21,1.80)]]) {
      m.bar(p,q,.018,0xdc6338,4);
    }
  }
  for (const y of [.76,1.80]) m.add(new THREE.CylinderGeometry(.23,.23,.10,12),0x9e5740,0,y,0);
  m.bar([0,.71,0],[0,.43,0],.026,0xffda89);
  m.add(new THREE.ConeGeometry(.072,.24,7),0xff7647,0,.40,0);
  m.add(new THREE.TorusGeometry(.14,.019,5,12),bronze,0,1.93,0);
  return m.finish();
}

function riverCharm(Model) {
  const m = new Model();
  // An octagonal jade coin and a square hole remain readable edge-on and at a distance.
  m.add(new THREE.TorusGeometry(.52,.145,5,8),0x70f2cd,0,1.40,0,[0,0,Math.PI/8]);
  m.add(new THREE.TorusGeometry(.66,.021,5,8),0xffe2a1,0,1.40,.024,[0,0,Math.PI/8]);
  for (const z of [-.09,.09]) {
    for (const x of [-.23,.23]) m.box(x,1.4,z,.075,.51,.10,0xd9ffe0);
    for (const y of [1.17,1.63]) m.box(0,y,z,.51,.075,.10,0xd9ffe0);
  }
  m.bar([0,.83,0],[.1,.60,0],.029,rope);
  m.add(new THREE.ConeGeometry(.084,.33,7),0x78ecd3,.1,.50,0);
  return m.finish();
}

function bendMarker(Model) {
  const m=new Model();
  m.add(new THREE.CylinderGeometry(.34,.52,.45,8),0xf3c087,0,.2,0);
  m.bar([0,.37,0],[0,2.96,0],.09,0xbca28b);
  m.box(0,2.33,0,2.77,1.40,.16,0x314a54);
  for (const z of [-.14,.14]) {
    m.box(0,3.0,z,2.73,.08,.08,0xffc180);
    m.box(0,1.66,z,2.73,.08,.08,0xffc180);
    for (const x of [-.74,.34]) {
      m.bar([x-.29,2.80,z],[x+.32,2.33,z],.12,0xffe5a4);
      m.bar([x+.32,2.33,z],[x-.29,1.86,z],.12,0xffe5a4);
    }
  }
  return m.finish();
}

function bore() {
  // A horseshoe-shaped tidal front curls forward along the riverbanks. Its
  // central crest stays behind the stern until the simulation catches the boat.
  const geometry = new THREE.PlaneGeometry(59, 2, 106, 11);
  const material = new THREE.ShaderMaterial({
    side:THREE.DoubleSide,transparent:true,depthWrite:false,
    uniforms:{clock:{value:0},gap:{value:45}},
    vertexShader:`
      uniform float clock,gap; varying float vFoam,vEdge,vX,vS;
      void main(){
        float x=position.x, s=position.y;
        float wing=pow(min(1.,abs(x)/27.),1.46);
        float danger=1.-clamp(gap/53.,0.,1.);
        float center=3.0+gap*.45;
        float front=mix(center,-16.+4.*sin(x*.09),wing);
        float phase=clock*1.63+sin(x*.46)+x*.31;
        float crest=.72+.14*sin(phase)+.09*sin(x*.89-clock*1.81);
        float h=(.46+danger*.88+wing*.73)*exp(-pow((s-.24)/.41,2.))*crest;
        float z=front+s*2.8+sin(x*.42+clock*.56)*.52;
        vFoam=exp(-pow((s-.27)/.27,2.)); vEdge=1.-pow(abs(s),2.2);
        vX=x; vS=s;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(x,h+.04,z,1.);
      }
    `,
    fragmentShader:`
      uniform float clock;varying float vFoam,vEdge,vX,vS;
      void main(){
        float chop=sin(vX*2.3+clock*1.8)*.065+sin(vX*5.1-clock*2.2)*.036;
        float crest=exp(-abs(vS-.28-chop)*10.);
        float lace=.5+.5*cos(vS*57.+sin(vX*3.4-clock*1.8)*2.9+sin(vX*5.8+clock)*1.5);
        float froth=vFoam*(.13+.51*pow(lace,2.)+.31*crest);
        vec3 c=mix(vec3(.10,.40,.44),vec3(.88,.98,.92),clamp(froth+crest*.56,0.,1.));
        gl_FragColor=vec4(c,(.31+froth*.51+crest*.17)*vEdge);
      }
    `,
  });
  const mesh = new THREE.Mesh(geometry,material);
  mesh.frustumCulled=false;
  mesh.renderOrder=3;
  return mesh;
}

function pickupHalos() {
  const material=new THREE.ShaderMaterial({
    uniforms:{},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`
      varying vec2 st;varying vec3 tint;
      void main(){st=uv-.5;tint=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      varying vec2 st;varying vec3 tint;
      void main(){float a=exp(-dot(st,st)*18.)*(1.-smoothstep(.30,.50,length(st)));gl_FragColor=vec4(tint,a*.66);}
    `,
  });
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.75,2.75),material,96);
  mesh.frustumCulled=false;
  mesh.setColorAt(0,new THREE.Color(1,1,1));
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return mesh;
}

function hullShadow() {
  const geometry=new THREE.PlaneGeometry(2.85,5.35);
  geometry.rotateX(-Math.PI/2);
  const material=new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, uniforms:{altitude:{value:0}},
    vertexShader:`varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;uniform float altitude;void main(){float a=1.-smoothstep(.25,1.,length(p));gl_FragColor=vec4(.027,.091,.13,a*(.66-altitude*.060));}`,
  });
  return new THREE.Mesh(geometry,material);
}

export function createEscapeScene(Model,luminous,painted) {
  const group = new THREE.Group();
  const meshes = {};
  for (const [kind,builder] of Object.entries({boom:timberBoom,beam:lowBeam,reef,lantern:festivalLantern,shield:riverCharm})) {
    const solid=kind==="reef" || kind==="boom" || kind==="beam";
    const mesh = new THREE.InstancedMesh(builder(Model),solid ? painted : luminous,96);
    mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    meshes[kind]=mesh;
    group.add(mesh);
  }
  const wave=bore(), halos=pickupHalos(), shadow=hullShadow();
  const signs=new THREE.InstancedMesh(bendMarker(Model),luminous,24);
  signs.frustumCulled=false;
  signs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const ward=new THREE.Mesh(new THREE.TorusGeometry(1,.015,5,64),new THREE.MeshBasicMaterial({
    color:0xa5ffdb,transparent:true,opacity:.78,depthWrite:false,
  }));
  ward.rotation.x=-Math.PI/2;
  const flare=new THREE.Mesh(new THREE.RingGeometry(.66,1,40),new THREE.MeshBasicMaterial({
    color:0xffe19e,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,
  }));
  flare.rotation.x=-Math.PI/2;
  group.add(wave,halos,shadow,ward,flare,signs);
  const pose=new THREE.Object3D(), counts={boom:0,beam:0,reef:0,lantern:0,shield:0};
  const lanternTint=new THREE.Color(1,.34,.065),shieldTint=new THREE.Color(.16,1,.69);
  let lastLanterns=-1,lastShield=false,lastDistance=-1,burstTime=-10,burstX=0,burstDistance=0;

  function update(state,clock,course) {
    const {escape,x,distance}=state;
    wave.material.uniforms.clock.value=clock;
    wave.material.uniforms.gap.value=escape.gap;
    wave.position.x=x*.39;
    for (const key in counts) counts[key]=0;
    let haloCount=0;
    for (const item of escape.items) {
      const z=distance-item.z;
      const pickup=item.kind==="lantern" || item.kind==="shield";
      if (z>6 || z< -134 || (item.done && pickup)) continue;
      const mesh=meshes[item.kind],index=counts[item.kind];
      // A full-river barricade is assembled from three lashed sections. This
      // preserves the dimensions of its stanchions and action markings.
      const sections=!pickup && item.halfWidth>8 ? 3 : 1;
      if (index+sections>mesh.instanceMatrix.count) continue;
      const lift=pickup ? .09*Math.sin(clock*2+item.z*.81) : 0;
      pose.scale.set(pickup ? 1 : item.halfWidth/(sections*BASE_HALF),1,1);
      for (let part=0;part<sections;part++) {
        const lane=item.x+((2*part+1)/sections-1)*item.halfWidth;
        course.place(pose,lane,-z,lift);
        if (pickup) pose.rotation.y+=Math.sin(clock*1.5+item.z*.17)*.44;
        pose.updateMatrix();
        mesh.setMatrixAt(index+part,pose.matrix);
      }
      counts[item.kind]+=sections;
      if (pickup && haloCount<halos.instanceMatrix.count) {
        pose.rotation.set(0,0,0);
        pose.position.y+=1.32;
        pose.position.z-=.13;
        pose.updateMatrix();
        halos.setMatrixAt(haloCount,pose.matrix);
        halos.setColorAt(haloCount,item.kind==="shield"?shieldTint:lanternTint);
        haloCount++;
      }
    }
    for (const key in counts) {
      meshes[key].count=counts[key];
      meshes[key].instanceMatrix.needsUpdate=true;
    }
    halos.count=haloCount;
    halos.instanceMatrix.needsUpdate=true;
    if (halos.instanceColor) halos.instanceColor.needsUpdate=true;
    let signCount=0;
    for (const bend of escape.bends||[]) {
      for (let i=0;i<4;i++) {
        const ahead=bend.z-distance-35+i*18;
        if (ahead < -5 || ahead>140 || signCount>=24) continue;
        course.place(pose,-bend.direction*14.8,ahead,0);
        // Rotate left-pointing boards, keeping a positive instance determinant.
        pose.scale.set(1,1,1);
        if(bend.direction<0) {
          pose.rotation.y+=Math.PI;
        }
        pose.updateMatrix();
        signs.setMatrixAt(signCount++,pose.matrix);
      }
    }
    signs.count=signCount;
    signs.instanceMatrix.needsUpdate=true;
    shadow.position.set(x,.008,.25);
    shadow.scale.setScalar(1+escape.height*.075);
    shadow.material.uniforms.altitude.value=escape.height;
    ward.visible=escape.shield;
    ward.position.set(x,escape.height+.26+.07*Math.sin(clock*2.4),0);
    ward.scale.set(1.32,2.53,1);
    if (distance<lastDistance || state.phase==="ready") burstTime=-10;
    else if ((lastLanterns>=0 && escape.lanterns>lastLanterns) || (escape.shield && !lastShield)) {
      burstTime=clock;
      burstX=x;
      burstDistance=distance;
      flare.material.color.set(escape.shield && !lastShield ? 0x91ffcf : 0xffd084);
    }
    lastLanterns=escape.lanterns;
    lastShield=escape.shield;
    lastDistance=distance;
    const age=clock-burstTime;
    flare.visible=age>=0 && age<.42;
    if (flare.visible) {
      course.place(flare,burstX,burstDistance-distance,.11);
      flare.scale.setScalar(.9+age*5.5);
      flare.material.opacity=.77*(1-age/.42);
    }
  }
  return {group,update};
}
