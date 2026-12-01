import * as THREE from "three";
import { foregroundLayer } from "./cinema-foreground.js";
import { filmFraming } from "./framing";

const defaultImages = ["/cinema/river.webp", "/cinema/harbor.webp", "/cinema/echo.webp"];
const fov = 41;
const halfAngle = Math.tan(THREE.MathUtils.degToRad(fov * .5));
const restingScale = 1.072;
const dissolveMs = 380;
const clamp = THREE.MathUtils.clamp;

// The plate is projected onto a depth mesh. At the original viewpoint the UVs
// reconstruct the photograph exactly. A truck or dolly moves the near shore
// across the frame faster than the skyline without separating the two.
const photoVertex = `
  uniform vec4 crop;
  uniform float aspect;
  uniform float fill;
  uniform float chapter;
  varying vec2 film;
  void main() {
    film = uv * crop.xy + crop.zw;
    float nearGround = pow(1.0-smoothstep(.06,.72,film.y),1.3);
    float distanceToCamera = mix(15.5,5.9,nearGround);
    // A dish or bicycle occupies a nearer plane than its distant horizon.
    vec2 centre = chapter > 1.5 ? vec2(.76,.41) : vec2(.78,.29);
    vec2 delta = (film-centre)/vec2(.25,.22);
    distanceToCamera -= exp(-dot(delta,delta)) * (chapter > .5 && chapter < 1.5 ? .35 : .85);
    vec2 clip = position.xy * fill;
    vec3 location = vec3(clip*vec2(aspect,1.)*${halfAngle.toFixed(8)}*distanceToCamera,-distanceToCamera);
    gl_Position = projectionMatrix * viewMatrix * vec4(location,1.);
  }
`;

const photoFragment = `
  uniform sampler2D plate;
  uniform float opacity;
  uniform float night;
  varying vec2 film;
  void main() {
    vec3 image = texture2D(plate,film).rgb;
    image *= mix(vec3(1.),vec3(.955,.979,1.013),night);
    gl_FragColor = vec4(image,opacity);
    #include <colorspace_fragment>
  }
`;

function geometry(points, indices) {
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(points,3));
  if (indices) shape.setIndex(indices);
  return shape;
}

function material(color) {
  return new THREE.MeshBasicMaterial({color,transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
}

function object(geometry, material, parent, x=0,y=0,z=0) {
  const mesh = new THREE.Mesh(geometry,material);
  mesh.position.set(x,y,z);
  mesh.renderOrder=4;
  parent.add(mesh);
  return mesh;
}

// Anchors are expressed in the original photograph, with Y measured up from
// the bottom edge. The performers remain attached to the same piece of sky or
// water when the viewport changes from landscape to a portrait crop.
function anchor(group, u, v, depth, view) {
  const framing=view.crop;
  const halfHeight=depth*halfAngle*view.fill;
  group.position.set(((u-framing.z)/framing.x*2-1)*halfHeight*view.aspect,
    ((v-framing.w)/framing.y*2-1)*halfHeight,-depth);
}

function riverCast() {
  const group=new THREE.Group();
  const ink=material(0x303a3b);
  const wing=geometry([0,0,0, .49,.10,-.18, 1.02,.04,-.40, .72,.04,-.12, .39,0,.12, 0,.005,.13],
    [0,1,4,1,2,3,1,3,4,0,4,5]);
  const breast=new THREE.SphereGeometry(1,8,5);
  const birds=Array.from({length:4},(_,i)=>{
    const node=new THREE.Group();
    const right=object(wing,ink,node);
    const left=object(wing,ink,node);
    left.scale.x=-1;
    const body=object(breast,ink,node);
    body.scale.set(.075,.055,.30);
    node.rotation.set(.14,-.68+i*.12,-.14+i*.06);
    group.add(node);
    return {node,left,right};
  });

  function pose(view, frame, alpha) {
    ink.opacity=alpha*.82;
    const drift=frame.reduced ? 0 : frame.progress;
    for(let i=0;i<birds.length;i++){
      const {node,left,right}=birds[i];
      const formation=.13+drift*.19+i*.12;
      const u=.46+.51*formation;
      const v=.725+.07*Math.sin(formation*Math.PI)+i*.024;
      const depth=9.0+i*1.28;
      anchor(node,u,v,depth,view);
      const width=depth*halfAngle*(.0125-i*.0012);
      node.scale.setScalar(width);
      const angle=.18+.36*Math.sin(drift*9.3+i*.97);
      left.rotation.z=-angle;
      right.rotation.z=angle;
    }
  }
  return {group,pose};
}

function glow(color) {
  const geometry=new THREE.PlaneGeometry(1,1);
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{color:{value:new THREE.Color(color)},power:{value:0}},
    vertexShader:`varying vec2 point;void main(){point=uv*2.-1.;vec4 eye=modelViewMatrix*vec4(0.,0.,0.,1.);
      eye.xy+=position.xy*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*eye;}`,
    fragmentShader:`varying vec2 point;uniform vec3 color;uniform float power;void main(){
      float r=dot(point,point);float a=(exp(-r*7.)*.68+exp(-r*60.)*.65)*(1.-smoothstep(.6,1.,r));
      gl_FragColor=vec4(color,a*power);
      #include <colorspace_fragment>
    }`,
  });
  const mesh=new THREE.Mesh(geometry,material);
  mesh.renderOrder=6;
  return mesh;
}

function harborCast() {
  const group=new THREE.Group(), marker=new THREE.Group();
  group.add(marker);
  const hull=material(0x374a4b), cap=material(0xe7aa79);
  const base=object(new THREE.CylinderGeometry(.24,.35,.25,8),hull,marker,0,.09);
  base.rotation.z=.04;
  object(new THREE.CylinderGeometry(.057,.092,.78,8),hull,marker,0,.57);
  object(new THREE.CylinderGeometry(.083,.073,.12,8),cap,marker,0,1.01);
  const pilot=glow(0xffb575);
  pilot.position.y=1.04;marker.add(pilot);
  const water=material(0xe4b782);
  const waterline=new THREE.RingGeometry(.57,.63,45);
  const rings=[0,1].map(()=>object(waterline,water,marker));
  for(const ring of rings)ring.rotation.x=-1.33;

  function pose(view,frame,alpha) {
    const drift=frame.reduced?0:frame.progress;
    const depth=7.4;
    anchor(marker,.398,.405,depth,view);
    marker.scale.setScalar(depth*halfAngle*.0148);
    marker.rotation.z=.034*Math.sin(drift*Math.PI*2);
    const light=.48+.34*Math.cos(drift*Math.PI*1.4);
    hull.opacity=alpha*.87;
    cap.opacity=alpha*(.51+.46*light);
    pilot.material.uniforms.power.value=alpha*light*.81;
    pilot.scale.setScalar(.70+.39*light);
    water.opacity=alpha*.14;
    for(let i=0;i<rings.length;i++){
      const phase=(drift*.70+i*.5)%1;
      rings[i].scale.setScalar(.6+phase*1.31);
      rings[i].position.y=-.027-i*.005;
    }
  }
  return {group,pose};
}

function echoCast() {
  const group=new THREE.Group(),transmission=new THREE.Group();
  group.add(transmission);
  const rings=[];
  for(let i=0;i<3;i++){
    const vertices=[];
    for(let k=0;k<=36;k++){
      const a=(k/36-.5)*1.52;
      vertices.push(Math.sin(a),Math.cos(a),-.16*Math.sin(a*2));
    }
    const line=new THREE.Line(geometry(vertices),new THREE.LineBasicMaterial({
      color:0xd3e4d9,transparent:true,depthWrite:false,toneMapped:false,
    }));
    line.renderOrder=5;transmission.add(line);rings.push(line);
  }
  function pose(view,frame,alpha) {
    const drift=frame.reduced ? .12 : frame.progress;
    const depth=11.9;
    anchor(transmission,.718,.845,depth,view);
    transmission.scale.setScalar(depth*halfAngle*.075);
    transmission.rotation.set(-.20,-.10,.52);
    for(let i=0;i<rings.length;i++){
      const phase=(drift*.52+i/3)%1;
      rings[i].scale.setScalar(.33+phase*1.10);
      rings[i].position.set(0,phase*.92,-phase*.51);
      rings[i].material.opacity=alpha*.26*Math.sin(phase*Math.PI)**1.8;
    }
  }
  return {group,pose};
}

const castBuilders=[riverCast,harborCast,echoCast];

function plate(geometry,chapter,builder) {
  const material=new THREE.ShaderMaterial({
    uniforms:{plate:{value:null},crop:{value:new THREE.Vector4(1,1,0,0)},aspect:{value:1},
      chapter:{value:chapter},fill:{value:restingScale},opacity:{value:1},night:{value:0}},
    vertexShader:photoVertex,fragmentShader:photoFragment,transparent:true,
    depthTest:false,depthWrite:false,toneMapped:false,
  });
  const mesh=new THREE.Mesh(geometry,material);
  mesh.frustumCulled=false;
  mesh.visible=false;
  const cast=builder();
  cast.group.visible=false;
  return {mesh,cast,chapter,crop:material.uniforms.crop.value,aspect:1,fill:restingScale,image:null,texture:null,failed:false};
}

function imageFraming(view,width,height) {
  const aspect=width/height,photo=view.image.naturalWidth/view.image.naturalHeight;
  const cropW=Math.min(1,aspect/photo);
  const cropH=Math.min(1,photo/aspect);
  view.aspect=aspect;
  view.crop.set(cropW,cropH,(1-cropW)*filmFraming[view.chapter].gravity,(1-cropH)*.5);
  view.mesh.material.uniforms.aspect.value=aspect;
}

/**
 * Leave the CSS image behind the transparent canvas. Rendering returns true
 * once the selected photograph can be drawn. Decoding repaints the most recent
 * scroll position even when the visitor has stopped moving.
 */
export function mountCinema(canvas, imageUrls=defaultImages) {
  let renderer;
  try {
    renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:"low-power"});
  } catch {
    canvas.dataset.filmReady="false";
    return {render:()=>false,get ready(){return false;},projectCue:()=>null,dispose(){delete canvas.dataset.filmReady;}};
  }
  renderer.setClearColor(0x000000,0);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(fov,1,.05,40);
  const grid=new THREE.PlaneGeometry(2,2,52,34);
  const views=castBuilders.map((builder,i)=>plate(grid,i,builder));
  const foreground=foregroundLayer(),cuePoint=new THREE.Vector3();
  for(const view of views)scene.add(view.mesh,view.cast.group);
  scene.add(foreground.group);
  let disposed=false,lost=false,ready=false,latest=null,inView=true;
  let active=-1,previous=-1,cutAt=-dissolveMs,raf=0,lastPaint=-Infinity,width=0,height=0,pending=-1,fallbackTimer=0;

  function readyState(value) {
    ready=value;
    const mark=value?"true":"false";
    if(canvas.dataset.filmReady!==mark)canvas.dataset.filmReady=mark;
  }
  readyState(false);

  function load(index) {
    const view=views[index];
    if(view.image || view.failed || !imageUrls[index])return;
    const img=new Image();
    view.image=img;
    img.decoding="async";
    img.fetchPriority=index===(latest?.chapter??0)?"high":"low";
    img.onload=()=>{
      if(disposed)return;
      const texture=new THREE.Texture(img);
      texture.colorSpace=THREE.SRGBColorSpace;
      texture.minFilter=THREE.LinearMipmapLinearFilter;
      texture.magFilter=THREE.LinearFilter;
      texture.needsUpdate=true;
      view.texture=texture;
      view.mesh.material.uniforms.plate.value=texture;
      if(latest && latest.chapter===index)paint(performance.now());
    };
    img.onerror=()=>{
      if(disposed)return;
      view.failed=true;
      if(latest?.chapter===index)paint(performance.now());
    };
    img.src=imageUrls[index];
  }

  function resize() {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return false;
    if(w!==width||h!==height){
      width=w;height=h;
      const dpr=Math.min(window.devicePixelRatio||1,1.65,Math.sqrt(2_700_000/(w*h)));
      renderer.setPixelRatio(dpr);
      renderer.setSize(w,h,false);
      camera.aspect=w/h;
      camera.updateProjectionMatrix();
    }
    return true;
  }

  function shortAnimation() {
    if(raf || disposed || lost || !inView || document.hidden)return;
    raf=requestAnimationFrame(now=>{
      raf=0;
      // A location change gets a single short dissolve, even if no further
      // scroll or pointer event arrives.
      if(now-lastPaint>6)paint(now);
      else if(now-cutAt<dissolveMs)shortAnimation();
    });
  }

  function paint(now) {
    if(disposed||lost||!inView||document.hidden||!latest||!resize())return false;
    const frame=latest,desired=frame.chapter;
    lastPaint=now;
    const target=views[desired];
    load(desired);
    if(!target.texture){
      if(active>=0 && !target.failed){
        if (pending!==desired){
          clearTimeout(fallbackTimer);
          pending=desired;
          fallbackTimer=window.setTimeout(()=>{
            if(!disposed && latest?.chapter===desired && !target.texture){
              active=-1;paint(performance.now());
            }
          },270);
        }
        return false;
      }
      active=-1;previous=-1;
      for(const view of views){view.mesh.visible=false;view.cast.group.visible=false;}
      if(ready)renderer.clear();
      readyState(false);
      return false;
    }
    if(pending!==-1){
      clearTimeout(fallbackTimer);pending=-1;
    }
    if(desired!==active){
      const outgoing=previous>=0 && now-cutAt<dissolveMs*.5 ? previous : active;
      previous=frame.reduced?-1:outgoing;
      active=desired;
      cutAt=previous===-1?now-dissolveMs:now;
    }
    const t=frame.reduced?1:clamp((now-cutAt)/dissolveMs,0,1);
    const blend=t*t*(3-2*t);
    if(t>=1)previous=-1;
    const parallax=frame.reduced ? .45 : 1;
    const travel=frame.reduced?0:frame.progress;
    const lateral=frame.lookX*.38*parallax*camera.aspect;
    const vertical=frame.lookY*.20*parallax;
    camera.position.set(lateral,vertical,-travel*.43);
    camera.lookAt(lateral*.04,vertical*.15+travel*.024,-10.5);
    for(let i=0;i<views.length;i++){
      const view=views[i];
      const visible=i===active||i===previous;
      view.mesh.visible=visible;
      view.cast.group.visible=visible;
      const alpha=i===previous?1-blend:i===active?blend:0;
      foreground.pose(i,frame,camera.aspect,alpha);
      if(!visible)continue;
      imageFraming(view,width,height);
      view.fill=restingScale+Math.max(Math.abs(frame.lookX),Math.abs(frame.lookY))*.077*parallax;
      view.mesh.renderOrder=i===previous?-3:-2;
      view.mesh.material.uniforms.opacity.value=i===previous?1:blend;
      view.mesh.material.uniforms.night.value=frame.dark?1:0;
      view.mesh.material.uniforms.fill.value=view.fill;
      view.cast.pose(view,frame,i===previous?1-blend:blend);
    }
    renderer.render(scene,camera);
    readyState(true);
    if(t<1)shortAnimation();
    if(frame.progress>.48)load((desired+1)%views.length);
    return true;
  }

  /** @param {{chapter?: number, progress?: number, lookX?: number, lookY?: number, time?: number, reduced?: boolean, dark?: boolean}} frame */
  function render(frame={}) {
    const {chapter=0,progress=0,lookX=0,lookY=0,reduced=false,dark=false}=frame;
    const next={chapter:clamp(Math.trunc(chapter),0,views.length-1),progress:clamp(progress,0,1),
      lookX:clamp(lookX,-1,1),lookY:clamp(lookY,-1,1),reduced,dark};
    if(ready && !lost && !disposed && previous===-1 && active===next.chapter && latest &&
       latest.progress===next.progress && latest.lookX===next.lookX && latest.lookY===next.lookY &&
       latest.reduced===reduced && latest.dark===dark && width===canvas.clientWidth && height===canvas.clientHeight){
      latest=next;
      return true;
    }
    latest=next;
    return paint(performance.now());
  }

  function projectPoint(u,top) {
    const view=views[active],crop=view.crop;
    const v=1-top;
    // Use the same per-vertex depth and texel crop as the photographic plate.
    const nearGround=(1-THREE.MathUtils.smoothstep(v,.06,.72))**1.3;
    const sx=active===2?.76:.78,sy=active===2?.41:.29;
    const delta=((u-sx)/.25)**2+((v-sy)/.22)**2;
    const depth=15.5+(5.9-15.5)*nearGround-Math.exp(-delta)*(active===1?.35:.85);
    cuePoint.set(((u-crop.z)/crop.x*2-1)*view.fill*camera.aspect*halfAngle*depth,
      ((v-crop.w)/crop.y*2-1)*view.fill*halfAngle*depth,-depth).project(camera);
    return {x:(cuePoint.x+1)*.5,y:(1-cuePoint.y)*.5};
  }
  function projectCue() {
    if(!ready || active<0 || active!==latest?.chapter)return null;
    const cue=filmFraming[active];
    const left=cue.hitX-cue.hitWidth/2,right=cue.hitX+cue.hitWidth/2;
    const top=cue.hitY-cue.hitHeight/2,bottom=cue.hitY+cue.hitHeight/2;
    const nw=projectPoint(left,top),ne=projectPoint(right,top);
    const sw=projectPoint(left,bottom),se=projectPoint(right,bottom);
    const x=Math.min(nw.x,sw.x),y=Math.min(nw.y,ne.y);
    return {...projectPoint(cue.x,cue.y),bounds:{left:x,top:y,
      width:Math.max(ne.x,se.x)-x,height:Math.max(sw.y,se.y)-y}};
  }

  function visibility() {
    cancelAnimationFrame(raf);raf=0;
    if(inView && !document.hidden)paint(performance.now());
  }
  const observer=new IntersectionObserver(([entry])=>{
    if(inView!==entry.isIntersecting){inView=entry.isIntersecting;visibility();}
  });
  observer.observe(canvas);
  document.addEventListener("visibilitychange",visibility);
  function onLost(event) {
    event.preventDefault();
    lost=true;
    cancelAnimationFrame(raf);raf=0;
    readyState(false);
  }
  function onRestored() {
    if(disposed)return;
    lost=false;
    for(const view of views){if(view.texture)view.texture.needsUpdate=true;}
    paint(performance.now());
  }
  canvas.addEventListener("webglcontextlost",onLost);
  canvas.addEventListener("webglcontextrestored",onRestored);

  function dispose() {
    if(disposed)return;
    disposed=true;
    cancelAnimationFrame(raf);
    clearTimeout(fallbackTimer);
    observer.disconnect();
    document.removeEventListener("visibilitychange",visibility);
    canvas.removeEventListener("webglcontextlost",onLost);
    canvas.removeEventListener("webglcontextrestored",onRestored);
    for(const view of views){
      if(view.image){
        view.image.onload=null;view.image.onerror=null;
        if(!view.image.complete)view.image.removeAttribute("src");
      }
      view.texture?.dispose();
    }
    const geometry=new Set(),materials=new Set();
    scene.traverse(node=>{
      if(node.geometry)geometry.add(node.geometry);
      if(node.material)materials.add(node.material);
    });
    for(const g of geometry)g.dispose();
    for(const m of materials)m.dispose();
    if(!lost)renderer.clear();
    renderer.dispose();
    ready=false;
    delete canvas.dataset.filmReady;
  }
  return {render,get ready(){return ready;},projectCue,dispose};
}
