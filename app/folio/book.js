import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { goMoves } from "./leaves";

const ink=0x243b47, blue=0x456577, red=0xb04c31, paper=0xf2e5c7, wood=0xb79869;
const W=1.9,D=2.45;

function solid(parent,geo,color,x,y,z) {
  const material = color?.isMaterial ? color : new T.MeshStandardMaterial({color,roughness:.9});
  const mesh=new T.Mesh(geo,material);
  mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
function box(parent,x,y,z,w,h,d,color){
  return solid(parent,new T.BoxGeometry(w,h,d),color,x,y,z);
}
function bar(parent,a,b,r,color){
  const start=new T.Vector3(...a), end=new T.Vector3(...b), delta=end.clone().sub(start);
  const mesh=solid(parent,new T.CylinderGeometry(r,r,delta.length(),7),color,0,0,0);
  mesh.position.copy(start).lerp(end,.5);mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return mesh;
}
function ridge(parent,points,z,color){
  const outline=new T.Shape();outline.moveTo(points[0][0],0);
  for(const [x,y] of points)outline.lineTo(x,y);
  outline.lineTo(points[points.length-1][0],0);outline.closePath();
  return solid(parent,new T.ExtrudeGeometry(outline,{depth:.035,bevelEnabled:false}),color,0,0,z);
}
function river(parent){
  ridge(parent,[[.06,.21],[.26,.53],[.42,.4],[.69,.72],[.88,.6],[1.16,.79],[1.4,.48],[1.66,.63],[1.82,.24]],-.98,blue);
  ridge(parent,[[.06,.12],[.34,.33],[.55,.24],[.95,.48],[1.17,.38],[1.45,.52],[1.8,.17]],-.82,0x789188);
  box(parent,.95,.018,-.08,1.74,.03,1.34,blue);
  for(let i=0;i<19;i++){
    const x=.18+((i*37)%120)/100,z=-.64+((i*23)%112)/100;
    box(parent,x,.037,z,.08+(i%4)*.07,.005,.011,0xe5dcbf);
  }
  box(parent,.94,.31,-.38,1.69,.07,.18,ink);
  for(const x of [.25,.93,1.62])box(parent,x,.15,-.38,.095,.3,.16,wood);
  for(const z of [-.46,-.30]){
    for(let i=0;i<6;i++){
      const a=.11+i*.275;
      bar(parent,[a,.35,z],[a+.137,.55,z],.018,ink);
      bar(parent,[a+.137,.55,z],[a+.275,.35,z],.018,ink);
    }
    bar(parent,[.25,.55,z],[1.62,.55,z],.018,ink);
  }
  const bike=new T.Group();bike.position.set(.99,.015,.77);bike.rotation.y=-.22;parent.add(bike);
  const wheels=[];
  for(const x of [-.24,.24]){
    const rim=solid(bike,new T.TorusGeometry(.165,.014,8,36),ink,x,.167,0);
    wheels.push(rim);
    for(let i=0;i<6;i++)bar(rim,[0,0,0],[.16*Math.cos(i*Math.PI/3),.16*Math.sin(i*Math.PI/3),0],.003,wood);
  }
  const joints=[[-.24,.17,0],[-.09,.38,0],[.015,.17,0],[.16,.38,0],[.24,.17,0]];
  for(const [a,b] of [[0,1],[1,2],[2,0],[2,3],[3,1],[3,4]])bar(bike,joints[a],joints[b],.014,red);
  box(bike,-.1,.405,0,.13,.037,.065,ink);
  bar(bike,[.16,.38,0],[.14,.47,0],.012,ink);bar(bike,[.14,.47,-.06],[.14,.47,.06],.012,ink);
  return position=>{
    const angle=position*Math.PI/2;
    bike.position.x=.96+.43*Math.sin(angle);
    bike.position.z=.77+.13*Math.cos(angle);
    bike.rotation.y=Math.atan2(.13*Math.sin(angle),.43*Math.cos(angle))-.2;
    for(const wheel of wheels)wheel.rotation.z=-position*3.3;
  };
}
function stones(parent){
  const size=1.55, gap=size/8;
  box(parent,.95,.11,-.04,1.75,.2,1.75,wood);
  for(let i=0;i<9;i++){
    const p=(i-4)*gap;
    box(parent,.95+p,.216,-.04,.008,.006,size,ink);
    box(parent,.95,.216,p-.04,size,.006,.008,ink);
  }
  for(const [i,j,c] of [[2,3,ink],[3,3,paper],[2,4,paper],[3,4,ink],[4,3,ink],[4,4,paper],[3,5,paper],[5,6,ink],[6,2,paper],[5,2,ink],[4,5,ink]]){
    solid(parent,new T.SphereGeometry(.09,20,10),c,.95+(i-4)*gap,.245,(j-4)*gap-.04).scale.y=.54;
  }
  for(const [x,c] of [[.4,ink],[1.47,paper]]){
    solid(parent,new T.CylinderGeometry(.22,.15,.13,24),wood,x,.075,1);
    solid(parent,new T.CylinderGeometry(.185,.185,.015,24),ink,x,.145,1);
    for(let i=0;i<7;i++)solid(parent,new T.SphereGeometry(.068,12,8),c,x+.113*Math.cos(i),.16+.025*(i%2),1+.1*Math.sin(i)).scale.y=.65;
  }
  const moves=goMoves.map(([x,z],i)=>{
    const stone=solid(parent,new T.SphereGeometry(.09,20,10),i%2?paper:ink,.95+(x-4)*gap,.245,(z-4)*gap-.04);
    stone.scale.y=.54;
    stone.visible=false;
    return stone;
  });
  return position=>{
    const count=position%(moves.length+1);
    moves.forEach((stone,i)=>{
      stone.visible=i<count;
      stone.position.y=.245+.48*Math.max(0,i+1-count);
    });
  };
}
function radar(parent){
  box(parent,.98,.08,-.14,.86,.13,.8,blue);
  solid(parent,new T.CylinderGeometry(.13,.32,.62,8),paper,.98,.44,-.14);
  const swivel=new T.Group();swivel.position.set(.98,.72,-.14);parent.add(swivel);
  const dish=new T.Group();dish.rotation.z=-.52;dish.rotation.x=.29;swivel.add(dish);
  const profile=Array.from({length:14},(_,i)=>new T.Vector2(i*.047,.0017*i*i));
  const bowl=solid(dish,new T.LatheGeometry(profile,48),paper,0,0,0);bowl.material.side=T.DoubleSide;
  for(let i=0;i<3;i++){
    const a=i*Math.PI*2/3;
    bar(dish,[.58*Math.cos(a),.26,.58*Math.sin(a)],[0,.59,0],.012,ink);
  }
  solid(dish,new T.SphereGeometry(.045,12,8),red,0,.6,0);
  for(let i=0;i<3;i++){
    const x=.31+i*.6;
    box(parent,x,.10,.78,.05,.19,.05,ink);
    const panel=box(parent,x,.22,.78,.45,.04,.35,blue);panel.rotation.x=.28;
  }
  return position=>{swivel.rotation.y=position*Math.PI/3;};
}

export function mountBook(canvas, images, openWork, onOpen, onSceneAction) {
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:"low-power"});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(32,1,.1,60);
  camera.position.set(2.65,4.55,4.9);
  const controls=new OrbitControls(camera,canvas);
  controls.enablePan=false;controls.minDistance=3.8;controls.maxDistance=10;
  controls.maxPolarAngle=Math.PI*.48;controls.minPolarAngle=.13;
  controls.target.set(0,.24,0);controls.update();controls.saveState();
  scene.add(new T.HemisphereLight(0xfff7e6,0xc7bda9,2.15));
  const lamp=new T.DirectionalLight(0xfff3df,2.5);lamp.position.set(-3.5,6,3);lamp.castShadow=true;
  Object.assign(lamp.shadow.camera,{left:-4,right:4,top:4,bottom:-4});lamp.shadow.mapSize.set(1024,1024);lamp.shadow.normalBias=.014;scene.add(lamp);
  const ground=solid(scene,new T.PlaneGeometry(200,200),new T.ShadowMaterial({opacity:.18}),0,-.05,0);
  ground.rotation.x=-Math.PI/2;ground.castShadow=false;
  const book=new T.Group();scene.add(book);
  box(book,W/2,.004,0,W+.045,.085,D+.06,ink);
  box(book,W/2,.135,0,W-.04,.19,D-.035,paper);
  for(let i=0;i<5;i++)box(book,W/2,.07+i*.033,0,W-.033,.004,D-.028,0xc2b49a);
  const ribbon=new T.Shape();
  ribbon.moveTo(0,0);ribbon.lineTo(.115,0);ribbon.lineTo(.115,-.40);ribbon.lineTo(.056,-.344);ribbon.lineTo(0,-.40);ribbon.closePath();
  const bookmark=solid(book,new T.ExtrudeGeometry(ribbon,{depth:.006,bevelEnabled:false}),red,1.37,.12,1.10);
  bookmark.rotation.x=-Math.PI/2+.13;
  const cover=new T.Group();cover.position.y=.263;book.add(cover);
  box(cover,W/2,0,0,W+.04,.06,D+.07,ink);
  const textures=images.map(image=>{
    const t=new T.Texture(image);t.colorSpace=T.SRGBColorSpace;t.anisotropy=renderer.capabilities.getMaxAnisotropy();t.needsUpdate=true;return t;
  });
  const outer=new T.MeshBasicMaterial({map:textures[0]});
  const inner=new T.MeshBasicMaterial({map:textures[0]});
  const jacket=solid(cover,new T.PlaneGeometry(W-.13,D-.18),outer,W/2,.032,0);jacket.rotation.x=-Math.PI/2;
  box(cover,W/2,-.034,0,W-.07,.009,D-.08,paper);
  const print=solid(cover,new T.PlaneGeometry(W-.23,D-.39),inner,W/2,-.041,0);
  print.rotation.set(Math.PI/2,0,Math.PI);
  const folds=[river,stones,radar].map(build=>{
    const group=new T.Group();group.position.y=.232;book.add(group);
    return {group,update:build(group)};
  });
  const cast=new T.Raycaster(), mouse=new T.Vector2();
  let selected=0,amount=1,animation=0,scenePosition=0,sceneFrame=0;
  const render=()=>renderer.render(scene,camera);
  function setSceneStep(step){
    cancelAnimationFrame(sceneFrame);
    const from=scenePosition,start=performance.now();
    const duration=matchMedia("(prefers-reduced-motion: reduce)").matches||from===step?0:650;
    function advance(now){
      const t=duration?Math.min(1,(now-start)/duration):1;
      scenePosition=from+(step-from)*t*t*(3-2*t);
      folds[selected].update(scenePosition);render();
      if(t<1)sceneFrame=requestAnimationFrame(advance);
    }
    advance(start);
  }
  function pose(){
    cover.rotation.z=amount*2.76;
    for(let i=0;i<folds.length;i++){
      folds[i].group.visible=i===selected && amount>.06;
      folds[i].group.scale.y=Math.max(.001,amount**2);
    }
    book.position.x=-W*(1-amount)*.48;
    render();
  }
  function setOpen(open){
    cancelAnimationFrame(animation);
    const start=performance.now(),from=amount,to=open?1:0;
    const duration=matchMedia("(prefers-reduced-motion: reduce)").matches?0:500;
    function step(now){
      const t=duration?Math.min(1,(now-start)/duration):1;
      amount=from+(to-from)*t*t*(3-2*t);pose();
      if(t<1)animation=requestAnimationFrame(step);
    }
    step(start);
  }
  function select(index){
    cancelAnimationFrame(sceneFrame);
    scenePosition=0;folds[index].update(0);
    selected=index;outer.map=textures[index];inner.map=textures[index];pose();
  }
  function resize(){
    const {clientWidth:w,clientHeight:h}=canvas;
    if(!w||!h)return;
    camera.aspect=w/h;camera.fov=Math.max(32,2*Math.atan(.33/camera.aspect)*180/Math.PI);
    camera.updateProjectionMatrix();renderer.setSize(w,h,false);render();
  }
  const observer=new ResizeObserver(resize);observer.observe(canvas);
  controls.addEventListener("change",render);
  let down=null;
  function pointerDown(e){down=e.isPrimary&&e.button===0?{id:e.pointerId,x:e.clientX,y:e.clientY}:null;}
  function pointerMove(e){
    if(down && e.pointerId===down.id && Math.hypot(e.clientX-down.x,e.clientY-down.y)>5)down=null;
  }
  function pointerCancel(){down=null;}
  function pointerUp(e){
    pointerMove(e);
    if(!down||down.id!==e.pointerId)return;
    down=null;
    const r=canvas.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);
    cast.setFromCamera(mouse,camera);
    const targets=[cover,...book.children.filter(o=>o.isMesh)];
    if(folds[selected].group.visible)targets.push(folds[selected].group);
    const hit=cast.intersectObjects(targets,true).find(({object})=>object.visible);
    if(!hit)return;
    if(amount>.92){
      if(hit.object.parent===cover)openWork(selected);
      else onSceneAction();
    }
    else if(amount<.05){setOpen(true);onOpen();}
  }
  canvas.addEventListener("pointerdown",pointerDown);canvas.addEventListener("pointerup",pointerUp);
  canvas.addEventListener("pointermove",pointerMove);canvas.addEventListener("pointercancel",pointerCancel);
  resize();select(0);
  return {select,setOpen,setSceneStep,turn(){
    const offset=camera.position.clone().sub(controls.target).applyAxisAngle(new T.Vector3(0,1,0),Math.PI/6);
    camera.position.copy(controls.target).add(offset);controls.update();render();
  },reset(){controls.reset();render();},zoom(factor){
    const v=camera.position.clone().sub(controls.target);v.setLength(T.MathUtils.clamp(v.length()*factor,controls.minDistance,controls.maxDistance));
    camera.position.copy(controls.target).add(v);controls.update();render();
  },dispose(){
    observer.disconnect();controls.dispose();cancelAnimationFrame(animation);cancelAnimationFrame(sceneFrame);
    canvas.removeEventListener("pointerdown",pointerDown);canvas.removeEventListener("pointerup",pointerUp);
    canvas.removeEventListener("pointermove",pointerMove);canvas.removeEventListener("pointercancel",pointerCancel);
    const materials=new Set(),geometry=new Set();scene.traverse(o=>{if(o.geometry)geometry.add(o.geometry);if(o.material)materials.add(o.material);});
    geometry.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());lamp.shadow.dispose();renderer.dispose();
  }};
}
