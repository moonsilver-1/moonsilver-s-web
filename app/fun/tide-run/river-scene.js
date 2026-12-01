import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { createEscapeScene } from "./escape-scene.js";
import { createRiverCourse } from "./river-course.js";

const up = new THREE.Vector3(0, 1, 0);
const vertexShader = `
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

// Written in display-space colours so that the painted sky and its reflection
// meet at exactly the same value on the horizon.
const skyFragment = `
  varying vec3 vWorld;
  uniform float uTwilight;
  uniform float uHeading;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.73, 289.1))) * 43758.5); }
  void main() {
    vec3 d = normalize(vWorld - cameraPosition);
    d.xz=mat2(cos(uHeading),sin(uHeading),-sin(uHeading),cos(uHeading))*d.xz;
    float h = max(0., d.y);
    vec3 c = mix(vec3(.90,.61,.57), vec3(.40,.385,.56), smoothstep(-.025,.13,h));
    c = mix(c, vec3(.095,.20,.37), smoothstep(.075,.29,h));
    c = mix(c, vec3(.073,.15,.29), smoothstep(.24,.66,h));
    vec3 moon = normalize(vec3(.235,.149,-1.));
    float r = distance(d, moon);
    c += vec3(.30,.18,.085) * exp(-r*14.);
    c += vec3(.13,.10,.075) * exp(-r*40.);
    float disc = 1.-smoothstep(.021,.0224,r);
    c = mix(c, vec3(1.,.921,.756), disc);
    vec2 sky = vec2(atan(d.x,-d.z), asin(d.y));
    vec2 grid = sky * 130.;
    float star = hash(floor(grid));
    float spark = 1.-smoothstep(.03,.19,length(fract(grid)-vec2(.5)));
    c += vec3(.65,.72,.8) * spark * step(.963,star) * smoothstep(.045,.33,h);
    float wisps = .5+.5*sin(h*194.+sin(sky.x*17.)*1.3+sin(sky.x*7.+1.));
    c += vec3(.054,.033,.014) * pow(wisps,8.) * exp(-abs(h-.075)*30.);
    c = mix(c,c * vec3(.78,.94,1.10) + vec3(.014,.016,.042),uTwilight);
    gl_FragColor = vec4(c,1.);
  }
`;

const waterFragment = `
  uniform float uTime;
  uniform float uDistance;
  uniform float uTwilight;
  uniform float uHeading;
  varying vec3 vWorld;
  float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.55); }
  float noise(vec2 p) {
    vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  void main() {
    vec2 w = vec2(vWorld.x, vWorld.z-uDistance);
    float range = length(vWorld.xz-cameraPosition.xz);
    vec2 eye = normalize(vWorld.xz-cameraPosition.xz);
    vec2 worldEye=mat2(cos(uHeading),sin(uHeading),-sin(uHeading),cos(uHeading))*eye;
    float spread = exp(-pow((worldEye.x-.23)*5.9,2.))*smoothstep(-.14,.55,-worldEye.y);
    float swell = noise(w*vec2(.19,.39)+vec2(uTime*.12,uTime*.4));
    float wave = sin(w.x*.53+w.y*.42+uTime*.7)*.33;
    float ripple = noise(w*vec2(.65,3.2)+vec2(swell*2.1,wave+uTime*.87));
    float farRipple = noise(w*vec2(.12,.96)+vec2(0,uTime*.36));
    ripple = mix(ripple,farRipple,smoothstep(36.,150.,range)*.8);
    vec3 c = mix(vec3(.065,.21,.29),vec3(.22,.32,.44),smoothstep(6.,65.,range));
    c += (.5*swell+.5*ripple-.45)*vec3(.098,.16,.21);
    float bands = smoothstep(.62,.84,ripple) * (.45+.55*swell);
    c += bands * vec3(.085,.14,.16);
    float reflected = spread * smoothstep(.46,.78,ripple+.14*swell);
    c += reflected*mix(vec3(.20,.13,.11),vec3(.66,.45,.29),smoothstep(10.,94.,range));
    c = mix(c,vec3(.57,.49,.59),smoothstep(96.,280.,range)*.94);
    c *= mix(vec3(1.),vec3(.82,.92,1.05),uTwilight);
    gl_FragColor = vec4(c,1.);
  }
`;

// Collate the many little fittings, windows and cables into one draw per model.
class Model {
  parts = [];

  add(geometry, color, x=0, y=0, z=0, rotation, scale) {
    geometry.deleteAttribute("uv");
    if (scale) geometry.scale(...scale);
    if (rotation?.isQuaternion) geometry.applyQuaternion(rotation);
    else if (rotation) geometry.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)));
    geometry.translate(x, y, z);
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    if (flat !== geometry) geometry.dispose();
    const tint = new THREE.Color(color);
    const colors = new Float32Array(flat.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i+=3) tint.toArray(colors, i);
    flat.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    this.parts.push(flat);
  }

  box(x,y,z,w,h,d,color,rotation) {
    this.add(new THREE.BoxGeometry(w,h,d),color,x,y,z,rotation);
  }

  bar(a,b,r,color,sides=5) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
    const axis = end.clone().sub(start);
    const rotation = new THREE.Quaternion().setFromUnitVectors(up,axis.clone().normalize());
    start.lerp(end,.5);
    this.add(new THREE.CylinderGeometry(r,r,axis.length(),sides),color,start.x,start.y,start.z,rotation);
  }

  finish() {
    const result = mergeGeometries(this.parts);
    for (const geometry of this.parts) geometry.dispose();
    return result;
  }
}

function triangles(vertices) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position",new THREE.Float32BufferAttribute(vertices.flat(2),3));
  g.computeVertexNormals();
  return g;
}

// Each station describes a transverse cut through the hull, from keel to deck.
function makeLaunch() {
  const m = new Model();
  const stations = [
    [-2.48,.035,.54,.61],[-1.7,.55,.32,.55],[-.8,.84,.20,.47],
    [.60,.9,.13,.44],[1.85,.72,.12,.42],
  ];
  const timber=0xbb794b, ivory=0xffe7bf, red=0xe55039, orange=0xff8454;
  for (let i=1; i<stations.length; i++) {
    const [a,b]=[stations[i-1],stations[i]];
    const deck=(s,side)=>[s[1]*side,s[3],s[0]];
    for (const side of [-1,1]) {
      const chine=(s)=>[s[1]*side*.82,s[2],s[0]];
      const keel=(s)=>[0,s[2]-.17,s[0]];
      m.add(triangles([deck(a,side),chine(a),deck(b,side),deck(b,side),chine(a),chine(b)]),side>0?red:orange);
      m.add(triangles([chine(a),keel(a),chine(b),chine(b),keel(a),keel(b)]),0x543c4a);
      m.bar(deck(a,side),deck(b,side),.027,ivory);
    }
    m.add(triangles([deck(a,-1),deck(b,-1),deck(a,1),deck(a,1),deck(b,-1),deck(b,1)]),red);
  }
  m.box(0,.28,1.83,1.40,.28,.10,red);
  m.box(0,.46,1.37,1.20,.057,.7,timber);
  for (let z=1.08; z<1.71; z+=.12) m.box(0,.494,z,1.10,.013,.014,0x674c43);
  m.add(triangles([[0,.622,-2.28],[-.29,.48,-.62],[.29,.48,-.62]]),ivory);
  // The faceted windshield wraps around the cockpit; the ivory frame catches moonlight.
  const canopy=[
    [-.49,.51,-.82],[.49,.51,-.82],[-.49,.91,-.20],[.49,.91,-.20],
    [-.62,.51,.65],[.62,.51,.65],
  ];
  const [a,b,c,d,e,f]=canopy;
  m.add(triangles([a,c,b,b,c,d]),0x6096a5);
  m.add(triangles([a,e,c,b,d,f]),0x294b60);
  m.add(triangles([c,e,f,c,f,d]),0x263d48);
  for (const [p,q] of [[a,c],[b,d],[c,d],[c,e],[d,f]]) m.bar(p,q,.038,ivory,6);
  m.bar([-.74,.51,-.42],[-.69,.50,1.33],.022,0xffdcbc);
  m.bar([.74,.51,-.42],[.69,.50,1.33],.022,0xffdcbc);
  m.box(0,.55,.53,.88,.15,.24,ivory);
  for (const x of [-.27,.27]) {
    m.box(x,.67,.34,.34,.31,.19,0xb25e44,[-.16,0,0]);
    m.box(x,.56,1.83,.17,.17,.13,ivory);
  }
  m.box(0,.43,1.96,.42,.41,.40,0x253844,[-.12,0,0]);
  m.box(0,.64,1.96,.39,.055,.34,0x65777c,[-.12,0,0]);
  m.box(0,.45,2.17,.29,.062,.018,0xaf9f90,[-.12,0,0]);
  return m.finish();
}

function randomGenerator(seed) {
  return () => {
    seed = (Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  };
}

function bridgeGeometry() {
  const m = new Model(), iron = 0x586176, edge = 0xf8ab83, cable = 0xa9919a;
  m.box(0,8.5,0,180,.64,3.8,iron);
  for (const z of [-1.92,1.92]) {
    m.box(0,8.8,z,180,.10,.12,edge);
    for (const x of [-39,39]) {
      m.bar([x-4.4,-.15,z],[x,23,z],.53,0x968796,6);
      m.bar([x+4.4,-.15,z],[x,23,z],.53,0x968796,6);
      for (let i=1; i<=8; i++) {
        const h=15+i*.98;
        for (const side of [-1,1]) m.bar([x,h,z],[x+side*(i*4.45+2),8.85,z],.047,cable,4);
      }
      m.box(x,23.35,z,.32,.36,.32,0xffdb96);
    }
    for (let x=-81; x<=81; x+=9) {
      m.box(x,9.21,z,.055,.9,.055,iron);
      m.box(x,9.68,z,.17,.10,.13,0xffdb9a);
    }
  }
  return m.finish();
}

function banksGeometry() {
  const m = new Model(), rand = randomGenerator(743), length = 260;
  for (const side of [-1,1]) {
    // Cross sections keep the quay continuous around the outside of a bend.
    for(let z=0;z<length;z+=5) {
      m.box(side*75,-.28,-z-2.5,82,.80,5,0x495769);
      m.box(side*34,.20,-z-2.5,.20,.19,5,0x929099);
    }
    for (let z=0; z>-length; z-=9) {
      const x=side*(48+rand()*21), w=2+rand()*5.4, h=2+rand()**2*17, d=3+rand()*6;
      const color = rand()>.45 ? 0x475469 : 0x5b5d70;
      m.box(x,h/2,z,w,h,d,color);
      if (h>12) m.box(x,h+.45,z,w*.55,.9,d*.55,color);
      for (let y=1.3; y<h-.4; y+=1.7) {
        for (let j=1; j<5; j++) {
          if (rand()>.44) {
            const windowColor=rand()>.34?0xedbd94:0x9cb8c6;
            m.box(x-side*(w/2+.012),y,z+d*(j/5-.5),.035,.33,.45,windowColor);
          }
        }
        if (rand()>.35) m.box(x+.17,y,z+d/2,w*.45,.26,.04,0xc6a098);
      }
      if (z%18===0) {
        m.box(side*35.4,1.36,z,.1,2.7,.1,0x535a6b);
        m.box(side*35.4,2.75,z,.27,.16,.24,0xffbc84);
      }
      const treeX=side*(36.8+rand()*3);
      m.bar([treeX,.20,z-3],[treeX,1.6,z-3],.13,0x4c4c59);
      m.add(new THREE.IcosahedronGeometry(1,0),0x455768,treeX,1.95,z-3,undefined,[1.1,1.22,1.08]);
    }
  }
  return m.finish();
}

function mountainLayer(distance, base, relief, color, seed) {
  const rand=randomGenerator(seed), points=[];
  let height=0;
  for (let x=-600; x<=600; x+=5) {
    height = height*.73 + (rand()-.48)*relief*.22;
    const y=base+relief*(.55+.25*Math.sin(x*.017+seed)+.19*Math.cos(x*.037)+.08*Math.sin(x*.079))+height;
    points.push([x,y,-distance]);
  }
  const vertices=[];
  for (let i=1; i<points.length; i++) {
    const a=points[i-1], b=points[i], c=[a[0],-8,a[2]], d=[b[0],-8,b[2]];
    vertices.push(a,c,b,b,c,d);
  }
  return new THREE.Mesh(triangles(vertices),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,fog:false}));
}

function buoyGeometry(color, side) {
  const m=new Model();
  m.add(new THREE.CylinderGeometry(.32,.45,.33,8),0x33465a,0,.12,0);
  m.add(new THREE.CylinderGeometry(.17,.26,.52,8),0xf1e5cb,0,.54,0);
  m.add(new THREE.CylinderGeometry(.11,.15,1.68,8),color,0,1.56,0);
  m.add(new THREE.CylinderGeometry(.18,.12,.22,8),0xf6f4dc,0,2.46,0);
  m.add(triangles([[0,2.52,0],[side*.78,2.19,0],[0,1.95,0]]),color);
  m.add(new THREE.CylinderGeometry(.14,.14,.16,8),0x30485b,0,1.42,0);
  m.add(new THREE.CylinderGeometry(.14,.14,.10,8),0xfcf0d5,0,1.59,0);
  return m.finish();
}

function buoyReflection() {
  const geometry = new THREE.PlaneGeometry(1.7,3.8);
  geometry.rotateX(-Math.PI/2);
  return geometry;
}

function makeReflectionMaterial(color) {
  return new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, uniforms:{tint:{value:new THREE.Color(color)}},
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vUv;uniform vec3 tint;void main(){
      float y=vUv.y;
      float stripes=.42+.58*pow(.5+.5*cos(y*70.+sin(y*25.)),2.);
      float a=(1.-smoothstep(.0,.49,abs(vUv.x-.5)))*sin(y*3.14159)*stripes;
      gl_FragColor=vec4(tint,.52*a);
      #include <colorspace_fragment>
    }`,
  });
}

function rockGeometry() {
  const m=new Model(), corners=8;
  for (let i=0; i<corners; i++) {
    const a=2*Math.PI*i/corners, b=2*Math.PI*(i+1)/corners;
    const ring=(t,upper)=>[Math.cos(t)*(upper?.65:1),upper?.72+.18*Math.sin(t*3):-.06,Math.sin(t)*(upper?.63:.92)];
    const v=ring(a,false),w=ring(b,false),v2=ring(a,true),w2=ring(b,true);
    m.add(triangles([v,v2,w,w,v2,w2]),i%2 ? 0x766a73 : 0x575766);
    m.add(triangles([v2,[.17,1.12,-.12],w2]),i%3 ? 0xbca7a0 : 0xead7bc);
  }
  for (let i=0; i<14; i++) {
    const a=i*.43;
    m.bar([1.07*Math.cos(a),.06,1.01*Math.sin(a)],[1.09*Math.cos(a+.23),.06,1.03*Math.sin(a+.23)],.027,0xb8d6ca);
  }
  return m.finish();
}

function finishLine() {
  const m=new Model();
  for (const side of [-1,1]) {
    const x=side*13.5;
    m.add(new THREE.CylinderGeometry(.44,.62,.48,8),0xf6bb77,x,.20,0);
    m.bar([x,.44,0],[x,4.9,0],.08,0xffdb9a);
    m.add(triangles([[x,4.88,0],[x-side*1.25,4.48,0],[x,4.05,0]]),0xffc377);
  }
  for (let i=0; i<44; i++) {
    const x=(i-21.5)*.59;
    m.box(x,.042,0,.59,.012,.34,i%2 ? 0xeedcc6 : 0x2d555e);
    m.box(x,.043,.34,.59,.012,.34,i%2 ? 0x2d555e : 0xeedcc6);
  }
  return m.finish();
}

function createWake() {
  const geometry=new THREE.PlaneGeometry(1,1);
  geometry.rotateX(-Math.PI/2);
  geometry.translate(0,0,.5);
  const material=new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, uniforms:{clock:{value:0},power:{value:0},steer:{value:0}},
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vUv;uniform float clock,power,steer;void main(){
      float d=1.-vUv.y, x=(vUv.x-.5)*2.-steer*d*d*.39;
      float band=.1+.69*d;
      float chop=sin(d*51.-clock*8.+x*13.)*.014+sin(d*107.+clock*7.)*.009;
      float edge=exp(-abs(abs(x)-band-chop)*mix(79.,22.,d));
      float foam=exp(-x*x/(.006+d*.027)) * (.40+.6*pow(.5+.5*sin(d*95.-clock*16.+sin(x*55.)),2.));
      float broken=sin(d*64.-clock*7.+x*8.)*.15+.85;
      float a=(edge*.94+foam*.76)*(1.-smoothstep(.28,1.,d))*broken;
      gl_FragColor=vec4(mix(vec3(.66,.86,.88),vec3(.87,1.,.94),power),a);
    }`,
  });
  const wake=new THREE.Mesh(geometry,material);
  wake.renderOrder=1;
  return wake;
}

function bowSpray() {
  const geometry=new THREE.BufferGeometry(),seeds=new Float32Array(72*3),random=randomGenerator(841);
  for(let i=0;i<72;i++) seeds.set([i%2?1:-1,random(),random()],i*3);
  geometry.setAttribute("position",new THREE.BufferAttribute(seeds,3));
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{clock:{value:0},power:{value:0},landing:{value:0}},
    vertexShader:`
      uniform float clock,power,landing;varying float fade;
      void main(){
        float s=position.x,seed=position.y;
        float t=fract(clock*(1.35+seed*.62+power*1.1)+position.z);
        float x=s*(.69+t*(.70+seed+power*.75+landing*.8));
        float y=.025+sin(t*3.14159)*(.13+seed*.20+power*.36+landing*.68);
        float z=-.44+seed*.53+t*(2.9+power*1.6);
        vec4 mv=modelViewMatrix*vec4(x,y,z,1.);
        fade=(1.-t)*(.18+.49*power+.32*landing);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((10.+seed*12.+power*9.)/-mv.z,1.,4.);
      }
    `,
    fragmentShader:`varying float fade;void main(){
      float r=length(gl_PointCoord-.5);
      gl_FragColor=vec4(.85,.98,.95,fade*(1.-smoothstep(.18,.49,r)));
    }`,
  });
  const spray=new THREE.Points(geometry,material);
  spray.frustumCulled=false;
  spray.renderOrder=2;
  return spray;
}

export function createRiverScene(canvas) {
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});
  let renderScale=Math.min(window.devicePixelRatio || 1,1.5);
  renderer.setPixelRatio(renderScale);
  const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(48,1,.14,1050);
  scene.fog=new THREE.FogExp2(0xa58a9a,.0045);
  const sky=new THREE.Mesh(new THREE.SphereGeometry(790,34,18),new THREE.ShaderMaterial({
    vertexShader,fragmentShader:skyFragment,side:THREE.BackSide,depthWrite:false,uniforms:{uTwilight:{value:0},uHeading:{value:0}},
  }));
  sky.renderOrder=-10;
  scene.add(sky);
  const water=new THREE.Mesh(new THREE.PlaneGeometry(1100,670),new THREE.ShaderMaterial({
    vertexShader,fragmentShader:waterFragment,uniforms:{uTime:{value:0},uDistance:{value:0},uTwilight:{value:0},uHeading:{value:0}},
  }));
  water.rotation.x=-Math.PI/2;
  water.position.set(0,-.04,-300);
  scene.add(water);
  scene.add(mountainLayer(440,4,26,0xac8d9b,17),mountainLayer(330,1,20,0x8d8095,83),mountainLayer(285,-1,14,0x796f86,25));

  const painted=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.06,side:THREE.DoubleSide,flatShading:true});
  const luminous=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
  const ambient=new THREE.HemisphereLight(0xffe3cf,0x9cbbd1,1.72);
  const rim=new THREE.DirectionalLight(0xffdfb7,1.82);
  rim.position.set(-12,19,6);
  scene.add(ambient,rim);
  const course=createRiverCourse();
  const banks=banksGeometry(), bridges=bridgeGeometry(),quay=course.bendBanks(luminous.clone());
  const stretches=Array.from({length:3},()=>{
    const mesh=new THREE.Mesh(banks,quay);
    mesh.frustumCulled=false;
    return mesh;
  });
  const crossings=Array.from({length:2},()=>new THREE.Mesh(bridges,luminous));
  const finish=new THREE.Mesh(finishLine(),luminous);
  scene.add(...stretches,...crossings,finish,course.markings);

  const hull=makeLaunch(), boat=new THREE.Mesh(hull,painted);
  boat.scale.setScalar(1.12);
  const ghost=new THREE.LineSegments(new THREE.EdgesGeometry(hull,25),new THREE.LineBasicMaterial({
    color:0xaff6ec,transparent:true,opacity:.58,depthWrite:false,
  }));
  ghost.scale.copy(boat.scale);
  const wake=createWake(),spray=bowSpray();
  scene.add(boat,ghost,wake,spray);

  const gateColors=[0x73efe0,0xffbd71];
  const buoys=gateColors.map((color,i)=>buoyGeometry(color,i===0?1:-1));
  const reflections=gateColors.map(makeReflectionMaterial), reflection=buoyReflection();
  const guide=new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-1,.06,0),new THREE.Vector3(1,.06,0),
  ]);
  const guideMaterial=new THREE.LineDashedMaterial({color:0xffebbe,transparent:true,opacity:.46,dashSize:.045,gapSize:.085,depthWrite:false});
  const arcPoints=[];
  for (let i=0; i<=32; i++) {
    const angle=Math.PI*i/32;
    arcPoints.push(new THREE.Vector3(Math.cos(angle),2.47+Math.sin(angle)*1.12,0));
  }
  const arch=new THREE.BufferGeometry().setFromPoints(arcPoints);
  const archMaterial=new THREE.LineBasicMaterial({color:0xa1f2df,transparent:true,opacity:.34,depthWrite:false});
  function makeGate() {
    const group=new THREE.Group();
    for (let i=0; i<2; i++) {
      const buoy=new THREE.Mesh(buoys[i],luminous);
      const sheen=new THREE.Mesh(reflection,reflections[i]);
      sheen.position.set(0,.04,1.13);
      buoy.add(sheen);
      group.add(buoy);
    }
    const line=new THREE.Line(guide,guideMaterial);
    line.computeLineDistances();
    group.add(line,new THREE.Line(arch,archMaterial));
    scene.add(group);
    return group;
  }
  const rocks=rockGeometry();
  function makeRock() {
    const mesh=new THREE.Mesh(rocks,painted);
    scene.add(mesh);
    return mesh;
  }
  const gatePool=[],rockPool=[];
  let width=0,height=0,boostCamera=0,lastClock=0,escapeView=null,cameraBank=0;
  let frameSum=0,sampleCount=0;
  const aim=new THREE.Vector3();
  const mod=THREE.MathUtils.euclideanModulo;
  const reducedMotion=window.matchMedia("(prefers-reduced-motion: reduce)");

  function render(state,clock) {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    if (width!==canvas.clientWidth || height!==canvas.clientHeight) {
      width=canvas.clientWidth; height=canvas.clientHeight;
      renderer.setSize(width,height,false);
      camera.aspect=width/height;
      camera.updateProjectionMatrix();
    }
    const {x,distance,steer,speed,boosting,hitFlash}=state;
    const runner=state.escape;
    course.update(runner?.bends,distance);
    if (runner && !escapeView) {
      escapeView=createEscapeScene(Model,luminous,painted);
      scene.add(escapeView.group);
    }
    if (escapeView) {
      escapeView.group.visible=Boolean(runner);
      if (runner) escapeView.update(state,clock,course);
    }
    const narrow=camera.aspect<.92;
    const frameInterval=clock-lastClock;
    const frameTime=THREE.MathUtils.clamp(frameInterval,0,.1);
    lastClock=clock;
    if(state.phase==="running" && frameInterval>0 && frameInterval<=.25) {
      frameSum+=frameInterval;
      if(++sampleCount>=60 && frameSum>=2) {
        if(frameSum/sampleCount>.036 && renderScale>.86) {
          renderScale=Math.max(.85,renderScale-.23);
          renderer.setPixelRatio(renderScale);
        }
        frameSum=0;sampleCount=0;
      }
    } else {frameSum=0;sampleCount=0;}
    boostCamera=THREE.MathUtils.damp(boostCamera,boosting ? 1 : 0,5,frameTime);
    const motion=!reducedMotion.matches && state.cameraShake!==false;
    const zoom=motion ? boostCamera : 0;
    const speedRatio=THREE.MathUtils.clamp((speed-18)/36,0,1);
    const turn=runner ? THREE.MathUtils.clamp(-course.point(0,26).yaw/.30,-1,1) : 0;
    const kick=runner?.turnKick||0,landing=runner?.landingKick||0;
    const nextFov=(narrow?59:53)+(motion?speedRatio*2.7+zoom*8.8:0);
    if (Math.abs(camera.fov-nextFov)>.035) {
      camera.fov=nextFov;
      camera.updateProjectionMatrix();
    }
    const altitude=runner?.height ?? 0;
    const duck=runner?.duck ?? 0;
    boat.position.set(x,altitude+.025+.045*Math.sin(clock*3.6)-duck*.085,0);
    boat.scale.set(1.12+duck*.07,1.12*(1-duck*.50),1.12);
    boat.rotation.set(.012*Math.sin(clock*3.8)-zoom*.045+altitude*.034-duck*.035+landing*.078,
      -steer*.19-turn*.105-kick*.13,steer*.21+turn*.135+kick*.14+.016*Math.sin(clock*2.1));
    const ghostState=state.ghost;
    ghost.visible=Boolean(ghostState && Math.abs(ghostState.distance-distance)<155);
    if (ghost.visible) {
      ghost.position.set(ghostState.x,.13,distance-ghostState.distance);
      ghost.material.opacity=Math.min(.67,Math.hypot(x-ghostState.x,distance-ghostState.distance)*.21);
    }
    wake.position.set(x,.045,1.28);
    wake.rotation.y=boat.rotation.y*.73;
    const contact=1-Math.min(.97,altitude*.68);
    wake.visible=contact>.06;
    wake.scale.set((6.1+speedRatio+zoom+duck*.86+landing*1.5)*contact,1,(6+Math.min(14,speed*.29)+zoom*4)*contact);
    wake.material.uniforms.clock.value=clock;
    wake.material.uniforms.power.value=boosting?1:0;
    wake.material.uniforms.steer.value=steer;
    spray.position.x=x;
    spray.rotation.y=boat.rotation.y;
    spray.visible=contact>.80 && state.phase==="running";
    spray.material.uniforms.clock.value=clock;
    spray.material.uniforms.power.value=Math.min(1,speedRatio+.4*boostCamera);
    spray.material.uniforms.landing.value=landing;
    water.material.uniforms.uTime.value=clock;
    water.material.uniforms.uDistance.value=distance;
    const twilight=runner ? .15+.68*(.5-.5*Math.cos(distance/820)) : 0;
    water.material.uniforms.uTwilight.value=twilight;
    sky.material.uniforms.uTwilight.value=twilight;
    sky.material.uniforms.uHeading.value=course.worldHeading;
    water.material.uniforms.uHeading.value=course.worldHeading;
    const lines=course.markings.material.uniforms;
    lines.distance.value=distance;
    lines.power.value=Math.min(1,.2+speedRatio+boostCamera*.35);
    lines.lanes.value=runner?1:0;
    finish.visible=Number.isFinite(state.length) && distance-state.length > -150;
    if (finish.visible) finish.position.z=distance-state.length;
    for (let i=0; i<stretches.length; i++) stretches[i].position.z=mod(distance,260)+(i-1)*260;
    for (let i=0; i<crossings.length; i++) {
      const ahead=mod(180-distance+i*430,860)-50;
      crossings[i].visible=ahead<310;
      if (crossings[i].visible) course.place(crossings[i],0,ahead,0);
    }
    let gatesVisible=0,rocksVisible=0;
    for (const gate of state.gates) {
      const z=distance-gate.z;
      if (z>6 || z< -140) continue;
      const group=gatePool[gatesVisible] || (gatePool[gatesVisible]=makeGate());
      gatesVisible++;
      group.visible=true;
      group.position.set(gate.x,0,z);
      group.children[0].position.x=-gate.width;
      group.children[1].position.x=gate.width;
      group.children[2].scale.x=gate.width;
      group.children[3].scale.x=gate.width;
    }
    for (let i=gatesVisible; i<gatePool.length; i++) gatePool[i].visible=false;
    for (const rock of state.rocks) {
      const z=distance-rock.z;
      if (z>5 || z< -135) continue;
      const mesh=rockPool[rocksVisible] || (rockPool[rocksVisible]=makeRock());
      rocksVisible++;
      mesh.visible=true;
      mesh.position.set(rock.x,.005,z);
      mesh.scale.setScalar(rock.radius);
      mesh.rotation.y=rock.z*.21;
    }
    for (let i=rocksVisible; i<rockPool.length; i++) rockPool[i].visible=false;
    const shake=motion ? (hitFlash||0) : 0;
    const lateralFollow=runner ? (narrow ? .80 : .54) : (narrow ? .87 : .68);
    const cameraBack=runner ? (narrow ? 15.9 : 11.9) : (narrow ? 14.8 : 11.8);
    const base=course.point(x*lateralFollow,-cameraBack);
    camera.position.set(base.x+shake*(Math.sin(clock*58)+.45*Math.cos(clock*93))*.38,
      (narrow?5.62:4.60)+altitude*.1+shake*Math.cos(clock*49)*.22-(motion?landing*.51:0),
      base.z+zoom*.5+shake*Math.sin(clock*71)*.21);
    const preview=course.point(x*(runner ? .29 : narrow ? .67 : .43),21);
    aim.set(preview.x+steer*.48,altitude*.1-.17,preview.z);
    camera.lookAt(aim);
    const targetBank=motion ? turn*.078+kick*.068+steer*.036 : 0;
    cameraBank=motion ? THREE.MathUtils.damp(cameraBank,targetBank,7,frameTime) : 0;
    camera.rotateZ(cameraBank+shake*Math.sin(clock*49)*.019);
    renderer.render(scene,camera);
  }

  function dispose() {
    const geometries=new Set([banks,bridges,rocks,guide,arch,reflection,...buoys]), materials=new Set([guideMaterial,archMaterial,...reflections]);
    scene.traverse((object)=>{
      if (object.geometry) geometries.add(object.geometry);
      if (object.material) materials.add(object.material);
      if (object.isInstancedMesh) object.dispose();
    });
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    course.texture.dispose();
    renderer.dispose();
  }
  return {render,dispose};
}
