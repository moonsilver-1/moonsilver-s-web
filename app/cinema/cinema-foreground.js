import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const tanHalfFov=Math.tan(THREE.MathUtils.degToRad(20.5));
const vec=(x,y,z)=>new THREE.Vector3(x,y,z);

function finish(color,roughness=.76,metalness=.05) {
  return new THREE.MeshStandardMaterial({color,roughness,metalness,transparent:true,depthWrite:false,side:THREE.DoubleSide});
}

function mesh(group,g,m) {
  const node=new THREE.Mesh(g,m);
  group.add(node);
  return node;
}

function path(group,points,radius,m,segments=18,sides=6) {
  return mesh(group,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),segments,radius,sides,false),m);
}

function grassBlade(group,m,from,to,width) {
  const q=from.clone().lerp(to,.45);
  q.y+=.13;
  const curve=new THREE.QuadraticBezierCurve3(from,q,to);
  const vertices=[],indices=[];
  for(let k=0;k<=9;k++){
    const u=k/9,p=curve.getPoint(u),w=Math.sin(u*Math.PI)*width;
    vertices.push(p.x-w,p.y,p.z,p.x,p.y+.016*Math.sin(u*Math.PI),p.z+.72*w,p.x+w,p.y,p.z);
    if(k<9){
      const i=k*3;
      indices.push(i,i+3,i+1,i+1,i+3,i+4,i+1,i+4,i+2,i+2,i+4,i+5);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);g.computeVertexNormals();mesh(group,g,m);
}

function reeds() {
  const group=new THREE.Group();
  const green=finish(0x455346),husk=finish(0x836e4d),awn=finish(0xb7a278,.84);
  for(let i=0;i<4;i++){
    const x=(i-2)*.15,lean=[-.38,-.18,.27,.45][i],h=[1.02,.76,.97,.65][i],z=i*.065;
    const top=vec(x+lean,h,z);
    path(group,[vec(x,-.16,z),vec(x+lean*.2,h*.37,z+.035),top],.011,green);
    grassBlade(group,green,vec(x+lean*.12,.20,z),vec(x+.58-i*.09,.63,z-.16),.023);
    grassBlade(group,husk,vec(x+lean*.28,.36,z),vec(x-.54+i*.13,.69,z+.09),.018);
    const stem=new THREE.CatmullRomCurve3([top,top.clone().add(vec(lean*.20,.14,0)),top.clone().add(vec(lean*.48,.21,-.01))]);
    mesh(group,new THREE.TubeGeometry(stem,8,.012,5,false),husk);
    for(let j=0;j<12;j++){
      const t=(j+.4)/13,p=stem.getPoint(t),side=j%2?-1:1;
      const reach=.037+.057*Math.sin(t*Math.PI);
      path(group,[p,p.clone().add(vec(side*reach*.6,.026,.009)),p.clone().add(vec(side*reach,.045,.015))],.006,awn,3,3);
    }
  }
  return {group,materials:[green,husk,awn],depth:2.85,origin:[.964,-.084],size:.48};
}

function mooring() {
  const group=new THREE.Group(),rope=finish(0x887660,.96),lit=finish(0x9b876b,.88);
  const iron=finish(0x37494a,.43,.62),brass=finish(0xb7a173,.41,.65);
  const cable=new THREE.CatmullRomCurve3([vec(-1.4,-.18,.12),vec(-.70,-.09,.16),vec(-.04,.17,.05),vec(.42,.48,0),vec(.91,.68,-.16)]);
  for(let strand=0;strand<3;strand++){
    const points=[];
    for(let i=0;i<=70;i++){
      const t=i/70,angle=t*37+strand*Math.PI*2/3,p=cable.getPoint(t);
      p.add(vec(-.009*Math.cos(angle),.024*Math.cos(angle),.025*Math.sin(angle)));points.push(p);
    }
    path(group,points,.019,strand===1?lit:rope,90,5);
  }
  const post=mesh(group,new THREE.CylinderGeometry(.177,.245,.70,18),iron);post.position.set(.32,.04,-.19);
  const cap=mesh(group,new THREE.CylinderGeometry(.28,.24,.095,18),iron);cap.position.set(.32,.43,-.19);
  const glint=mesh(group,new THREE.TorusGeometry(.266,.012,5,30),brass);
  glint.position.copy(cap.position);glint.rotation.x=Math.PI/2;
  return {group,materials:[iron,rope,lit,brass],depth:2.55,origin:[.982,.035],size:.43};
}

function stay() {
  const group=new THREE.Group(),steel=finish(0x536065,.42,.49),rim=finish(0xa79985,.38,.59);
  for(let i=0;i<2;i++){
    const x=.055*i;
    path(group,[vec(-.55+x,1.1,.04),vec(-.22+x,.53,0),vec(.08+x,.05,-.08),vec(.57+x,-.70,-.13)],i?.011:.018,i?rim:steel);
  }
  const a=vec(-.17,.46,-.015),b=vec(-.042,.25,-.048);
  path(group,[a,a.clone().lerp(b,.5),b],.033,rim,5,7);
  return {group,materials:[steel,rim],depth:3.1,origin:[.988,.885],size:.45};
}

export function foregroundLayer() {
  const group=new THREE.Group(),sets=[reeds(),mooring(),stay()];
  group.add(new THREE.HemisphereLight(0xe1e6db,0x64716e,1.55));
  const sun=new THREE.DirectionalLight(0xffe3ae,2.1);
  sun.position.set(-4,3,-6);group.add(sun);
  for(const set of sets){
    // Stems, strands and fittings move together. Batch the stationary pieces
    // to keep a scroll frame to a handful of draws, including on mobile GPUs.
    for(const mat of set.materials){
      const parts=set.group.children.filter(node=>node.material===mat);
      const geometries=parts.map(node=>{
        node.updateMatrix();
        node.geometry.deleteAttribute("uv");
        return node.geometry.applyMatrix4(node.matrix);
      });
      set.group.remove(...parts);
      const fitted=mesh(set.group,mergeGeometries(geometries),mat);
      fitted.renderOrder=8;
      for(const shape of geometries)shape.dispose();
    }
    group.add(set.group);
  }

  function pose(index,frame,aspect,alpha) {
    const set=sets[index];
    set.group.visible=alpha>0;
    if(!set.group.visible)return;
    const h=set.depth*tanHalfFov;
    const x=set.origin[0],y=set.origin[1];
    set.group.position.set((x*2-1)*h*aspect,(y*2-1)*h,-set.depth);
    set.group.scale.setScalar(h*set.size*Math.min(1,aspect*1.28));
    if(index===0)set.group.rotation.z=frame.reduced?-.08:-.08+.023*Math.sin(frame.progress*Math.PI*2);
    for(const mat of set.materials)mat.opacity=alpha;
  }

  return {group,pose};
}
