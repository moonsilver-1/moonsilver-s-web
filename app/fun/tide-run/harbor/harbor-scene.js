import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { isTargetVisible, SCAN_DURATION } from "./harbor-model";

const upright=new T.Vector3(0,1,0), tau=Math.PI*2;
const copper=0xb68052, ivory=0xf6dfac, iron=0x344c58, teak=0xa57958;

// Static details share one vertex-coloured mesh per moving object.
class Batch {
  pieces=[];
  add(g,color,x=0,y=0,z=0,scale,rotation) {
    g.deleteAttribute("uv");
    if (scale) g.scale(...scale);
    if (rotation?.isQuaternion) g.applyQuaternion(rotation);
    else if (rotation) g.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...rotation)));
    g.translate(x,y,z);
    const flat=g.index ? g.toNonIndexed() : g;
    if (flat!==g) g.dispose();
    const tint=new T.Color(color), rgb=new Float32Array(flat.attributes.position.count*3);
    for(let i=0;i<rgb.length;i+=3) tint.toArray(rgb,i);
    flat.setAttribute("color",new T.BufferAttribute(rgb,3));
    this.pieces.push(flat);
  }
  box(x,y,z,w,h,d,color,rotation){this.add(new T.BoxGeometry(w,h,d),color,x,y,z,undefined,rotation);}
  cylinder(x,y,z,top,base,height,color,sides=12){this.add(new T.CylinderGeometry(top,base,height,sides),color,x,y,z);}
  bar(a,b,r,color,sides=5) {
    const axis=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const g=new T.CylinderGeometry(r,r,axis.length(),sides);
    const q=new T.Quaternion().setFromUnitVectors(upright,axis.normalize());
    this.add(g,color,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,undefined,q);
  }
  shape(points,color) {
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(points.flat(),3));
    g.computeVertexNormals();
    this.add(g,color);
  }
  finish(){
    const geometry=mergeGeometries(this.pieces);
    for(const g of this.pieces)g.dispose();
    return geometry;
  }
}

function rng(seed) {
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
}

function house(m,x,z,w,h,d,rotation=0) {
  const wall=0xb29278, roof=0x526769;
  const local=(a,b,c)=>[x+a*Math.cos(rotation)+c*Math.sin(rotation),b,z-a*Math.sin(rotation)+c*Math.cos(rotation)];
  m.box(x,h*.5,z,w,h,d,wall,[0,rotation,0]);
  for(const sign of [-1,1]){
    const a=local(-w*.58,h,sign*d*.56),b=local(w*.58,h,sign*d*.56),c=local(-w*.58,h+1.45,0),e=local(w*.58,h+1.45,0);
    m.shape([a,b,c,b,e,c],roof);
  }
  for(const i of [-1,1]){
    m.box(...local(i*w*.23,h*.56,d*.504),w*.19,h*.36,.075,0xffcf88,[0,rotation,0]);
    m.box(...local(i*w*.23,h*.56,-d*.504),w*.19,h*.36,.075,0xefbb79,[0,rotation,0]);
  }
  m.box(...local(w*.30,h+1.25,-d*.16),.5,1.7,.60,iron,[0,rotation,0]);
}

function perimeter() {
  const m=new Batch(),random=rng(38319),stones=[0x4c6465,0x526b69,0x69756c,0x3c5761];
  // The inside toe lies just outside the navigable square.
  for(let side=0;side<4;side++){
    const northSouth=side<2,sign=side%2?1:-1;
    const loc=(along,out)=>northSouth?[along,sign*out]:[sign*out,along];
    for(let t=-90;t<=90;t+=4.5){
      const [x,z]=loc(t,94.8+random()*2);
      m.add(new T.DodecahedronGeometry(1,0),stones[Math.floor(random()*stones.length)],x,.55,z,
        [3.2+random(),1.15+random(),3+random()],[0,random()*2,.14]);
      if(Math.round(t/4.5)%4===0){
        const [a,b]=loc(t,103+random()*8);
        house(m,a,b,3+random()*3,2.4+random()*2.6,3.4+random()*1.8,random()*.45);
      }
    }
    const [x,z]=loc(0,118);
    m.box(x,-.3,z,northSouth?249:43,3.2,northSouth?43:249,0x536765);
    for(let i=0;i<65;i++){
      const [a,b]=loc((random()-.5)*204,104+random()*18);
      m.add(new T.IcosahedronGeometry(1,0),i%3?0x385753:0x4b6656,a,2.7,b,[1.25+random()*1.3,1.8+random()*1.6,1.55]);
    }
  }
  return m.finish();
}

const towerX=-15.5, towerZ=2.0;

function station(){
  const m=new Batch(),random=rng(452);
  // An L-shaped pier leaves the marked return basin and its northern entrance clear.
  const pier=(x,z,w,d)=>{
    m.box(x,.58,z,w,.56,d,0x665448);
    const count=Math.ceil(d/.44);
    for(let n=0;n<count;n++)m.box(x,.89,z-d/2+(n+.5)*d/count,w,.085,d/count-.026,[0xb58e69,0xb29976,0x9a785b][n%3]);
    for(const side of [-1,1])for(let v=-d/2;v<=d/2+.01;v+=3.25){
      m.cylinder(x+side*(w/2-.18),.24,z+v,.15,.19,1.95,0x705746,7);
      m.cylinder(x+side*(w/2-.18),1.22,z+v,.15,.16,.07,ivory,7);
    }
  };
  pier(-4.6,10.5,24.3,4.4);
  pier(-11.9,4.9,3.5,8);
  pier(-15.1,22.1,3.4,21);
  house(m,-10.3,11.2,5.35,2.95,3.4);
  // The station's davit and tackle stand on the quay, clear of the fairway.
  m.cylinder(-15.1,1.34,10.3,.50,.65,.66,iron,10);
  m.bar([-15.1,1.6,10.3],[-15.1,6.05,10.3],.15,0xc49769);
  m.bar([-15.1,6,10.3],[-18.2,5.77,10.3],.13,0xe5c39a);
  m.bar([-15.1,3.96,10.3],[-18.2,5.77,10.3],.085,iron);
  m.bar([-18.2,5.77,10.3],[-18.2,2.10,10.3],.026,copper);
  m.add(new T.TorusGeometry(.14,.043,5,10,4.5),iron,-18.2,2.03,10.3);
  // A small clinker dinghy hangs from the service davit.
  for(const side of [-1,1]){
    const nose=[-18.2,1.75,8.72],tail=[-18.2,1.67,11.86],mid=[-18.2+side*.56,1.78,10.30],keel=[-18.2,1.34,10.30];
    m.shape([nose,mid,keel,mid,tail,keel],0x769a96);
    m.bar(nose,mid,.053,ivory);m.bar(mid,tail,.053,ivory);
    m.bar([-18.2,2.10,10.3],mid,.025,copper);
  }
  for(const z of [9.99,10.69])m.box(-18.2,1.70,z,.83,.08,.18,teak);
  for (let i=0;i<7;i++){
    m.box(-16.65,1.79,14+i*2.3,.09,1.55,.11,iron);
    if(i<6)m.bar([-16.65,2.51,14+i*2.3],[-16.65,2.51,16.3+i*2.3],.044,copper);
  }
  for(const [x,z] of [[5.6,9.1],[-8.9,8.8],[-12,1.1],[-15.5,19.3]]){
    m.cylinder(x,1.86,z,.085,.13,2.04,iron,8);
    m.cylinder(x,2.95,z,.20,.22,.40,0xffd89a,8);
    m.cylinder(x,3.20,z,.06,.31,.19,copper,8);
  }
  for(let i=0;i<5;i++){
    const x=-6.1+random()*10,z=10.2+random();
    m.box(x,1.21,z,.72,.61,.68,teak);
    m.box(x,1.53,z,.10,.03,.72,copper);
  }
  for(const [x,z] of [[-13.6,7.9],[-11.4,8.4],[6.3,11.8]]){
    m.add(new T.TorusGeometry(.32,.093,5,14),0x414753,x,1.14,z,undefined,[Math.PI/2,0,.3]);
  }
  m.add(new T.CylinderGeometry(3.7,4.2,1.65,11),0x826f61,towerX,.28,towerZ);
  m.cylinder(towerX,1.16,towerZ,3.52,3.66,.25,0xbaac8e,16);
  const rows=[[1.32,2.44,2.23,1.80],[3.76,2.02,1.80,1.61],[5.78,2.23,1.61,1.40],[8.01,.65,1.40,1.37]];
  rows.forEach(([base,h,bottom,top],i)=>m.cylinder(towerX,base+h/2,towerZ,top,bottom,h,[0xf7e7ce,0xe2684d,0xf6e7cc,0xd8674d][i],18));
  m.box(towerX,2.03,towerZ+2,1,.99,.24,0x37545c);
  for(const [y,dx,dz] of [[4.1,1.66,.35],[6.5,.05,1.60],[7.2,-1.49,0]]){
    m.cylinder(towerX+dx,y,towerZ+dz,.19,.19,.32,0xf6bd75,8);
  }
  m.cylinder(towerX,8.69,towerZ,1.90,1.46,.32,0x52696b,18);
  m.cylinder(towerX,8.92,towerZ,1.93,1.93,.12,ivory,18);
  m.cylinder(towerX,9.15,towerZ,1.26,1.41,.34,iron,12);
  for(let i=0;i<16;i++){
    const a=i*tau/16,b=(i+1)*tau/16;
    const p=(t,r,y)=>[towerX+r*Math.cos(t),y,towerZ+r*Math.sin(t)];
    m.bar(p(a,1.82,9.00),p(a,1.82,9.65),.037,copper);
    m.bar(p(a,1.82,9.63),p(b,1.82,9.63),.049,ivory);
    if(i%2===0)m.bar(p(a,1.20,9.18),p(a,1.20,10.77),.084,iron,6);
  }
  m.cylinder(towerX,9.94,towerZ,.62,.67,1.31,0xffce77,16);
  for(let i=0;i<6;i++)m.cylinder(towerX,9.42+i*.21,towerZ,.71,.71,.053,0xffecba,16);
  m.cylinder(towerX,10.83,towerZ,1.48,1.45,.19,iron,16);
  m.cylinder(towerX,11.29,towerZ,.18,1.55,.90,0x739185,16);
  m.bar([towerX,11.65,towerZ],[towerX,12.53,towerZ],.058,copper);
  return m.finish();
}

function launch() {
  const m=new Batch(),rows=[[-3.5,.06,.78],[-2.75,.84,.67],[-1.70,1.22,.58],[.85,1.28,.52],[2.73,.99,.49]];
  for(let i=1;i<rows.length;i++){
    const [a,b]=[rows[i-1],rows[i]];
    const deck=(row,side)=>[row[1]*side,row[2],row[0]];
    for(const side of [-1,1]){
      const lo=(row)=>[row[1]*.76*side,.03,row[0]];
      m.shape([deck(a,side),deck(b,side),lo(a),deck(b,side),lo(b),lo(a)],0xe46d3e);
      m.bar(deck(a,side),deck(b,side),.095,0xff9860,7);
      m.bar(lo(a),lo(b),.034,ivory);
    }
    m.shape([deck(a,-1),deck(b,-1),deck(a,1),deck(a,1),deck(b,-1),deck(b,1)],0xc55c3a);
  }
  m.box(0,.25,2.70,1.91,.50,.13,0xcd583c);
  m.shape([[0,.81,-3.40],[-.36,.60,-1.43],[.36,.60,-1.43]],0xffebbc);
  m.box(0,.62,1.82,1.67,.12,1.22,teak);
  for(let z=1.31;z<2.43;z+=.17)m.box(0,.69,z,1.57,.017,.023,0x74594a);
  m.box(0,.96,-.37,1.52,.83,2.08,0xe7dfbc);
  m.box(0,1.20,-1.42,1.24,.35,.055,0x426b79,[-.12,0,0]);
  for(const side of [-1,1])for(const z of [-.9,-.25,.40])m.box(side*.78,1.19,z,.035,.33,.49,0x395b6b);
  m.box(0,1.43,-.40,1.73,.14,2.21,ivory);
  m.box(0,1.54,-.36,1.08,.12,.26,0xd16343);
  m.cylinder(-.36,1.67,-.36,.12,.12,.20,0xffb46a);
  m.cylinder(.36,1.67,-.36,.12,.12,.20,0x83e7d7);
  m.bar([0,1.48,.55],[.04,2.56,.76],.035,ivory);
  for(const side of [-1,1]){
    m.add(new T.TorusGeometry(.30,.080,6,16),0xfcb570,side*.82,.97,.26,undefined,[0,Math.PI/2,0]);
    m.box(side*.56,.59,2.88,.39,.48,.48,iron);
    m.box(side*.56,.85,2.87,.37,.08,.39,0x879ca1);
  }
  return m.finish();
}

function person(color) {
  const m=new Batch();
  m.box(0,.29,0,.38,.42,.28,0x3a5060);
  m.box(0,.57,0,.50,.50,.29,color);
  m.box(0,.61,.158,.38,.075,.035,ivory);
  m.add(new T.IcosahedronGeometry(.21,1),0xc99370,0,.99,0);
  m.add(new T.SphereGeometry(.225,10,6,0,tau,0,1.45),0x627c80,0,1.02,0);
  return m.finish();
}

function signalRaft(){
  const m=new Batch();
  m.cylinder(0,.19,0,1.03,1.09,.26,0x505754,14);
  m.add(new T.TorusGeometry(.91,.215,8,20),0xf89253,0,.34,0,undefined,[Math.PI/2,0,0]);
  for(let i=0;i<4;i++)m.add(new T.TorusGeometry(.91,.225,7,4,.36),0xf7e4b2,0,.34,0,undefined,[Math.PI/2,0,i*Math.PI/2]);
  m.bar([-.48,.32,-.22],[-.48,2.25,-.22],.045,ivory);
  m.shape([[-.48,2.24,-.22],[.50,1.97,-.22],[-.48,1.76,-.22]],0xffa365);
  m.cylinder(-.48,2.30,-.22,.092,.10,.17,0xffe3a4,8);
  return m.finish();
}

function outcrop(seed){
  const m=new Batch(),random=rng(seed);
  for(const [x,z,r,h] of [[.12,.02,.80,1.05],[-.39,.12,.56,.78],[.29,-.30,.55,.74]]) {
    m.add(new T.IcosahedronGeometry(1,0),[0x677579,0x69756f,0x8a8881][Math.floor(random()*3)],x,.12,z,[r,h,r*.85],[.22,random()*3,.20]);
  }
  for(let i=0;i<17;i++){
    const a=tau*i/17;
    m.bar([.98*Math.cos(a),.045,.83*Math.sin(a)],[Math.cos(a+.18),.045,.84*Math.sin(a+.18)],.019,0xafc4b3,4);
  }
  return m.finish();
}

function lightCone(){
  const length=49, radius=7.3;
  const g=new T.ConeGeometry(radius,length,26,1,true);
  g.translate(0,-length/2,0);
  g.rotateX(Math.PI/2);
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    vertexShader:`varying float reach;void main(){reach=-position.z/49.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying float reach;void main(){float fade=(1.-smoothstep(.06,1.,reach))*.072;gl_FragColor=vec4(1.,.83,.54,fade);}`,
  });
  const cone=new T.Mesh(g,mat);
  cone.rotation.x=-.17;
  return cone;
}

function lanternGlow(color,size) {
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{tint:{value:new T.Color(color)}},
    vertexShader:`varying vec2 p;void main(){
      p=uv*2.-1.;vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);
      mv.xy+=position.xy*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*mv;
    }`,
    fragmentShader:`varying vec2 p;uniform vec3 tint;void main(){
      float r=length(p);float intensity=(.67*exp(-r*r*7.)+.45*exp(-r*r*47.))*(1.-smoothstep(.72,1.,r));
      gl_FragColor=vec4(tint,intensity);
      #include <colorspace_fragment>
    }`,
  });
  const lamp=new T.Mesh(new T.PlaneGeometry(1,1),material);
  lamp.scale.setScalar(size);
  return lamp;
}

function waterSurface() {
  const mat=new T.ShaderMaterial({
    uniforms:{clock:{value:0},dock:{value:new T.Vector2()},scan:{value:new T.Vector2()},pulse:{value:-1},beam:{value:0}},
    vertexShader:`varying vec2 sea;void main(){vec4 p=modelMatrix*vec4(position,1.);sea=p.xz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`
      varying vec2 sea;uniform vec2 dock,scan;uniform float clock,pulse,beam;
      float hash(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.545);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      float pool(vec2 p,vec2 center,vec2 scale){vec2 d=(p-center)/scale;return exp(-dot(d,d));}
      void main(){
        vec2 p=sea,berth=p-dock;
        float curl=noise(p*.095+clock*.035);
        float swell=sin(p.x*.29+p.y*.52+curl*4.+clock*.76);
        float texture=noise(p*vec2(.58,1.46)+vec2(curl+clock*.13,swell*.27+clock*.29));
        float deep=noise(p*.026);
        vec3 c=mix(vec3(.051,.147,.223),vec3(.058,.275,.298),deep*.72+curl*.23);
        c+=vec3(.038,.068,.071)*(texture-.42);
        float crest=sin(p.y*2.13+.51*p.x+swell*.64+curl*3.1+clock*.84);
        float glint=smoothstep(.83,1.,crest)*smoothstep(.48,.82,texture)*(.35+.65*deep);
        c+=glint*vec3(.056,.136,.139);
        float coast=smoothstep(72.,95.,max(abs(p.x),abs(p.y)));
        float tide=.5+.5*cos(max(abs(p.x),abs(p.y))*3.1+curl*9.+clock*.74);
        c+=coast*vec3(.038,.079,.068)*(1.+tide*tide);
        float dockLight=pool(berth,vec2(-6.,9.),vec2(15.,6.))+.75*pool(berth,vec2(-15.5,2.),vec2(6.,9.));
        c+=vec3(.20,.104,.038)*dockLight*(.23+texture*.67+glint);
        vec2 from=p-dock-vec2(-15.5,2.);
        vec2 dir=vec2(-sin(beam),-cos(beam));
        float axial=dot(from,dir),perp=abs(from.x*dir.y-from.y*dir.x);
        float beamMask=(1.-smoothstep(axial*.10+.4,axial*.18+1.,perp))*smoothstep(3.,17.,axial)*(1.-smoothstep(36.,58.,axial));
        c+=vec3(.26,.17,.065)*beamMask*(.28+.85*texture+.55*glint);
        float radius=length(p-scan);
        if(pulse>=0.){
          float echo=exp(-abs(radius-pulse)*1.65)+.26*exp(-abs(radius-pulse+1.6)*2.);
          c+=vec3(.21,.78,.57)*echo*(1.-smoothstep(100.,182.,pulse));
          c+=vec3(.018,.060,.056)*exp(-abs(radius-pulse+4.)*.17);
        }
        gl_FragColor=vec4(c,1.);
      }
    `,
  });
  const water=new T.Mesh(new T.PlaneGeometry(650,650),mat);
  water.rotation.x=-Math.PI/2;
  water.position.y=-.055;
  return water;
}

function ripple(color) {
  const g=new T.PlaneGeometry(2,2);
  g.rotateX(-Math.PI/2);
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{color:{value:new T.Color(color)},pulse:{value:0},strength:{value:1}},
    vertexShader:`varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform vec3 color;uniform float pulse,strength;varying vec2 p;
      void main(){float r=length(p);float band=exp(-abs(r-(.45+.48*pulse))*44.)*(1.-pulse)*.7;
        float rim=exp(-abs(r-.89)*85.)*.4;float a=(band+rim)*strength;gl_FragColor=vec4(color,a);
        #include <colorspace_fragment>
      }`,
  });
  return new T.Mesh(g,m);
}

function foamTrail(){
  const g=new T.PlaneGeometry(1,1);g.rotateX(-Math.PI/2);g.translate(0,0,.5);
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{clock:{value:0},strength:{value:0}},
    vertexShader:`varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;uniform float clock,strength;void main(){
      float s=1.-p.y,x=abs(p.x-.5)*2.,band=.15+s*.72;
      float ripple=sin(s*64.-clock*10.)*.019;
      float bow=exp(-abs(x-band-ripple)*43.);
      float jet=exp(-x*x/(.009+s*.019))*(.45+.35*cos(s*75.+clock*9.));
      gl_FragColor=vec4(.68,.88,.82,(bow+jet)*strength*(1.-smoothstep(.19,1.,s)));
    }`,
  });
  return new T.Mesh(g,mat);
}

function contactShadow() {
  const geometry=new T.PlaneGeometry(2,2);geometry.rotateX(-Math.PI/2);
  return new T.Mesh(geometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;void main(){float a=1.-smoothstep(.34,1.,length(p));gl_FragColor=vec4(.011,.075,.103,.52*a);}`,
  }));
}

export function createHarborScene(canvas) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-50,50,35,-35,.4,430);
  scene.background=new T.Color(0x3b5b70);
  scene.fog=new T.FogExp2(0x536e78,.0040);
  const surface=new T.MeshStandardMaterial({vertexColors:true,roughness:.82,metalness:.06,flatShading:true,side:T.DoubleSide});
  const lightPaint=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const hemi=new T.HemisphereLight(0xe3f2ff,0x91a8b5,1.60);
  const key=new T.DirectionalLight(0xffdfb1,2.35);key.position.set(-43,58,26);
  scene.add(hemi,key);
  const water=waterSurface(),village=new T.Mesh(perimeter(),surface),quay=new T.Group();
  quay.add(new T.Mesh(station(),surface));
  const beacon=new T.Group();beacon.position.set(towerX,10,towerZ);beacon.add(lightCone());quay.add(beacon);
  const lens=lanternGlow(0xffdd97,5.5);
  lens.position.set(towerX,10,towerZ);quay.add(lens);
  for (const [x,z] of [[5.6,9.1],[-8.9,8.8],[-12,1.1],[-15.5,19.3]]) {
    const light=lanternGlow(0xffd284,2.2);light.position.set(x,2.99,z);quay.add(light);
  }
  const dockRing=ripple(0xa5ead2);dockRing.position.y=.016;
  const boat=new T.Group(),hull=new T.Mesh(launch(),surface),trail=foamTrail();
  boat.add(hull);
  const shade=contactShadow();
  shade.position.y=-.006;shade.scale.set(2.2,1,4.45);
  const towerShade=shade.clone();towerShade.position.set(towerX+.75,-.009,towerZ-.50);
  towerShade.scale.set(4.95,1,4.9);quay.add(towerShade);
  const starboard=lanternGlow(0x88f3cf,.94),port=lanternGlow(0xffae72,.94);
  starboard.position.set(.36,1.70,-.36);port.position.set(-.36,1.70,-.36);boat.add(starboard,port);
  const impact=ripple(0xffbd80);
  const coat=person(0xff9652),coatB=person(0xefb85a);
  const guests=[new T.Mesh(coat,surface),new T.Mesh(coatB,surface)];
  guests.forEach((person,i)=>{person.position.set(i===0?-.46:.46,.69,1.76);person.scale.setScalar(1.12);boat.add(person);});
  const landed=Array.from({length:3},(_,i)=>{
    const figure=new T.Mesh(i%2?coatB:coat,surface);
    figure.position.set(-2+i*1.4,.96,9.35);quay.add(figure);return figure;
  });
  const lifesaver=signalRaft(),targets=[];
  const reefGeometries=Array.from({length:4},(_,i)=>outcrop(913+i));
  const rocks=[];
  const redLight=new Batch(),greenLight=new Batch();
  for(const [model,pigment] of [[redLight,0xfc976e],[greenLight,0x8ae2c3]]){
    model.cylinder(0,.16,0,.33,.46,.36,iron,8);
    model.cylinder(0,.67,0,.13,.23,.82,ivory,8);
    model.cylinder(0,1.19,0,.17,.13,.28,pigment,8);
  }
  for (const [i,g] of [redLight.finish(),greenLight.finish()].entries()) {
    const buoy=new T.Mesh(g,lightPaint);buoy.position.set(i===0?-8.5:8.5,0,-5.8);
    const marker=lanternGlow(i===0?0xff9671:0x7ff3d2,1.75);marker.position.y=1.19;buoy.add(marker);quay.add(buoy);
  }
  scene.add(water,village,quay,dockRing,boat,trail,impact,shade);
  const aim=new T.Vector3();
  let width=0,height=0,focused=false,focusX=0,focusZ=0,lastClock=0,scanPrev=0;

  function render(state,clock) {
    if (!canvas.clientWidth||!canvas.clientHeight)return;
    if (width!==canvas.clientWidth||height!==canvas.clientHeight) {
      width=canvas.clientWidth;height=canvas.clientHeight;renderer.setSize(width,height,false);
      const aspect=width/height;
      const halfHeight=Math.max(31,24.5/aspect);
      camera.top=halfHeight;camera.bottom=-halfHeight;camera.left=-halfHeight*aspect;camera.right=-camera.left;
      camera.updateProjectionMatrix();
    }
    const {x,z,dock,speed,heading}=state;
    const dt=Math.max(0,Math.min(.1,clock-lastClock));lastClock=clock;
    const forward=Math.min(4,Math.max(0,speed)*.18);
    const desiredX=x+Math.sin(heading)*forward,desiredZ=z-Math.cos(heading)*forward-2.4;
    if(!focused||Math.hypot(focusX-x,focusZ-z)>22){focusX=desiredX;focusZ=desiredZ;focused=true;}
    else {focusX=T.MathUtils.damp(focusX,desiredX,7.2,dt);focusZ=T.MathUtils.damp(focusZ,desiredZ,7.2,dt);}
    camera.position.set(focusX,67,focusZ+59);
    aim.set(focusX,.2,focusZ);camera.lookAt(aim);
    quay.position.set(dock.x,0,dock.z);
    const rotation=clock*.49+.71;
    beacon.rotation.y=rotation;
    dockRing.position.set(dock.x,.011,dock.z);
    dockRing.scale.setScalar(dock.radius);
    dockRing.material.uniforms.pulse.value=(clock*.34)%1;
    dockRing.material.uniforms.strength.value=state.aboard?1.17:.47;
    const wave=water.material.uniforms;
    wave.clock.value=clock;wave.beam.value=rotation;wave.dock.value.set(dock.x,dock.z);
    if(state.scanLeft>scanPrev+.04)wave.scan.value.set(x,z);
    scanPrev=state.scanLeft;
    wave.pulse.value=state.scanLeft>0?(SCAN_DURATION-state.scanLeft)*42:-1;
    boat.position.set(x,.035+.055*Math.sin(clock*2.7),z);
    boat.rotation.order="YXZ";
    boat.rotation.set(.018*Math.sin(clock*2.9),-heading,(state.steer||0)*Math.min(.15,Math.abs(speed)*.009)+.022*Math.sin(clock*1.9));
    boat.scale.setScalar(1.26);
    shade.position.set(x+.31,-.006,z+.21);shade.rotation.y=-heading;
    impact.visible=state.hitFlash>.01;
    if(impact.visible){
      impact.position.set(x,.04,z);impact.scale.setScalar(2.1+2.6*(1-state.hitFlash));
      impact.material.uniforms.strength.value=state.hitFlash*1.4;impact.material.uniforms.pulse.value=1-state.hitFlash;
    }
    for(let i=0;i<guests.length;i++)guests[i].visible=i<state.aboard;
    for(let i=0;i<landed.length;i++)landed[i].visible=i<state.saved;
    const aft=speed<0?-1:1;
    trail.position.set(x-Math.sin(heading)*2.85*aft,.016,z+Math.cos(heading)*2.85*aft);
    trail.rotation.y=-heading+(speed<0?Math.PI:0);
    trail.scale.set(6.1,1,3.3+Math.abs(speed)*.76);
    trail.material.uniforms.clock.value=clock;
    trail.material.uniforms.strength.value=Math.min(.85,Math.abs(speed)*.082);
    for(let i=0;i<state.rocks.length;i++){
      let mesh=rocks[i];
      if(!mesh){mesh=new T.Mesh(reefGeometries[i%4],surface);rocks[i]=mesh;scene.add(mesh);}
      const rock=state.rocks[i];
      mesh.visible=true;mesh.rotation.y=i*.78;mesh.scale.set(rock.radius,Math.max(.78,rock.radius*.72),rock.radius);mesh.position.set(rock.x,.015,rock.z);
    }
    for(let i=state.rocks.length;i<rocks.length;i++)rocks[i].visible=false;
    for(let i=0;i<state.targets.length;i++){
      let unit=targets[i];
      if(!unit){
        const group=new T.Group(),raft=new T.Group(),ring=ripple(0xffba74);
        const passenger=new T.Mesh(i%2?coatB:coat,surface);passenger.position.set(.22,.27,.04);
        const signal=lanternGlow(0xffac69,2.3);signal.position.set(-.48,2.3,-.22);
        raft.add(new T.Mesh(lifesaver,lightPaint),passenger,signal);ring.scale.setScalar(3.3);
        group.add(raft,ring);scene.add(group);unit={group,raft,ring,signal};targets[i]=unit;
      }
      const t=state.targets[i];
      unit.group.visible=isTargetVisible(state,t);
      if(!unit.group.visible)continue;
      unit.group.position.set(t.x,.022,t.z);unit.raft.position.y=.08*Math.sin(clock*2+i);
      unit.raft.rotation.z=.069*Math.sin(clock*1.4+i);unit.raft.scale.setScalar(1.18);
      unit.ring.material.uniforms.pulse.value=(clock*.68+i*.27)%1;
      const echo=state.scanLeft>0 ? Math.exp(-Math.abs(Math.hypot(t.x-wave.scan.value.x,t.z-wave.scan.value.y)-wave.pulse.value)*.20) : 0;
      unit.signal.scale.setScalar(2.3+echo*2.8);
      unit.ring.material.uniforms.strength.value=state.scanLeft>0?1.2+echo*.65:.76;
    }
    for(let i=state.targets.length;i<targets.length;i++)targets[i].group.visible=false;
    renderer.render(scene,camera);
  }

  function dispose() {
    const geometries=new Set([coat,coatB,lifesaver,...reefGeometries]),materials=new Set();
    scene.traverse(node=>{if(node.geometry)geometries.add(node.geometry);if(node.material)materials.add(node.material);});
    for (const g of geometries)g.dispose();
    for (const m of materials)m.dispose();
    renderer.dispose();
  }
  return {render,dispose};
}
