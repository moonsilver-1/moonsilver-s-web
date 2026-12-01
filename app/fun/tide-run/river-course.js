import * as THREE from "three";

const step=4, behind=56, samples=160, origin=behind/step;

export function courseHeading(bends, distance) {
  let heading=0;
  for (const bend of bends) {
    const t=Math.max(0,Math.min(1,(distance-bend.z+60)/120));
    heading+=bend.direction*.94*t*t*(3-2*t);
  }
  return heading;
}

// Map forward distance and across-stream offset into the boat's local tangent
// frame. Scenery shaders and gameplay objects read the same integrated track.
const mapping= `
  uniform sampler2D uCourse;
  uniform float uCurved;
  vec2 onCourse(float lane,float ahead) {
    if(uCurved<.5) return vec2(lane,-ahead);
    float coord=clamp((ahead+${behind}.)/${step}.,0.,${samples-1}.);
    float index=floor(coord);
    vec4 a=texture2D(uCourse,vec2((index+.5)/${samples}.,.5));
    vec4 b=texture2D(uCourse,vec2((min(index+1.,${samples-1}.)+.5)/${samples}.,.5));
    vec4 row=mix(a,b,fract(coord));
    return row.xy+vec2(row.w,row.z)*lane+(ahead-(coord*${step}.-${behind}.))*vec2(row.z,-row.w);
  }
`;

export function createRiverCourse() {
  const data=new Float32Array(samples*4);
  const texture=new THREE.DataTexture(data,samples,1,THREE.RGBAFormat,THREE.FloatType);
  texture.magFilter=texture.minFilter=THREE.NearestFilter;
  texture.needsUpdate=true;
  const uniforms={uCourse:{value:texture},uCurved:{value:0}};
  let lastDistance=-1,worldHeading=0,active=false;
  const sample={x:0,z:0,yaw:0};

  function update(bends,distance) {
    active=Boolean(bends?.length);
    uniforms.uCurved.value=active?1:0;
    if (!active) { lastDistance=-1;worldHeading=0;return; }
    const base=courseHeading(bends,distance);
    if (lastDistance>=0 && distance>=lastDistance) worldHeading+=base-courseHeading(bends,lastDistance);
    else worldHeading=base;
    lastDistance=distance;
    const start=origin*4;
    data[start]=data[start+1]=data[start+2]=0;
    data[start+3]=1;
    for (const direction of [-1,1]) {
      const stop=direction===1?samples:-1;
      for (let i=origin+direction;i!==stop;i+=direction) {
        const k=i*4,previous=(i-direction)*4;
        const heading=courseHeading(bends,distance+i*step-behind)-base;
        const sin=Math.sin(heading),cos=Math.cos(heading);
        data[k]=data[previous]+direction*step*.5*(sin+data[previous+2]);
        data[k+1]=data[previous+1]-direction*step*.5*(cos+data[previous+3]);
        data[k+2]=sin;
        data[k+3]=cos;
      }
    }
    texture.needsUpdate=true;
  }

  function point(lane,ahead) {
    if (!active) { sample.x=lane;sample.z=-ahead;sample.yaw=0;return sample; }
    const coord=Math.max(0,Math.min(samples-1,(ahead+behind)/step));
    const index=Math.floor(coord),a=index*4,b=Math.min(index+1,samples-1)*4,t=coord-index;
    const sin=data[a+2]+t*(data[b+2]-data[a+2]);
    const cos=data[a+3]+t*(data[b+3]-data[a+3]);
    const end=ahead-(coord*step-behind);
    sample.x=data[a]+t*(data[b]-data[a])+lane*cos+end*sin;
    sample.z=data[a+1]+t*(data[b+1]-data[a+1])+lane*sin-end*cos;
    sample.yaw=-Math.atan2(sin,cos);
    return sample;
  }

  function place(object,lane,ahead,y) {
    const p=point(lane,ahead);
    object.position.set(p.x,y,p.z);
    object.rotation.y=p.yaw;
  }

  function bendBanks(material) {
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,uniforms);
      shader.vertexShader=mapping+shader.vertexShader.replace("#include <project_vertex>",`
        vec2 placed=onCourse(transformed.x,-(transformed.z+modelMatrix[3].z));
        transformed.x=placed.x;
        transformed.z=placed.y-modelMatrix[3].z;
        #include <project_vertex>
      `);
    };
    return material;
  }

  const riverLines=new THREE.PlaneGeometry(32,175,4,75);
  riverLines.rotateX(-Math.PI/2);
  riverLines.translate(0,.013,-71);
  const markings=new THREE.Mesh(riverLines,new THREE.ShaderMaterial({
    uniforms:{...uniforms,distance:{value:0},power:{value:0},lanes:{value:0}},
    transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:mapping+`
      uniform float distance; varying vec2 vRiver;varying float ahead;
      void main(){
        ahead=-position.z;vRiver=vec2(position.x,distance+ahead);
        vec2 p=onCourse(position.x,ahead);
        gl_Position=projectionMatrix*viewMatrix*vec4(p.x,position.y,p.y,1.);
      }
    `,
    fragmentShader:`
      uniform float power,lanes;varying vec2 vRiver;varying float ahead;
      float hash(float t){return fract(sin(t*45.268)*5428.19);}
      void main(){
        float x=vRiver.x,z=vRiver.y, ax=abs(x);
        float edge=min(abs(ax-4.),abs(ax-12.));
        float lane=(1.-smoothstep(.024,.083+fwidth(x)*.5,edge))*smoothstep(.60,.72,fract(z/7.))*lanes;
        float strip=floor(x/1.7);
        float shift=hash(strip+85.)*.7;
        float phase=z*.105+shift;
        float center=hash(floor(phase)*.721+strip*8.)*.64+.18;
        float dash=(1.-smoothstep(.015,.065+fwidth(x)*.18,abs(fract(x/1.7)-center)));
        dash*=smoothstep(.60,.79,fract(phase))*(1.-smoothstep(.88,1.,fract(phase)));
        dash*=smoothstep(1.5,5.,ax)*(.50+.50*power);
        float a=max(.45*lane,.71*dash)*(1.-smoothstep(48.,142.,ahead));
        gl_FragColor=vec4(mix(vec3(.36,.80,.79),vec3(.88,.98,.89),dash),a);
      }
    `,
  }));
  markings.frustumCulled=false;
  return {update,point,place,bendBanks,markings,texture,get worldHeading(){return worldHeading;}};
}
