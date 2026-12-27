import {
  AdditiveBlending, AnimationMixer, BackSide, BufferAttribute, BufferGeometry, CanvasTexture,
  CircleGeometry, Color, DoubleSide, MathUtils, Mesh, MirroredRepeatWrapping, PerspectiveCamera, Points, RepeatWrapping,
  Scene, ShaderMaterial, Sprite, SpriteMaterial, TextureLoader, WebGLRenderer,
} from "three";
import { createTraveller, finish, illuminate, load } from "./traveller.js";
import wormholeURL from "./art/wormhole.glb?url";
import cloudURL from "./art/clouds.webp";

// Timing from scripts/make-wormhole.py: the clip's first stop, and the
// frames between stops.
const FPS=24, FIRST=48, LEG=240;

const uvs=`
  varying vec2 tex;
  varying float depth;
  void main() {
    tex=uv;
    vec4 p=modelViewMatrix*vec4(position,1.);
    depth=-p.z;
    gl_Position=projectionMatrix*p;
  }`;

// The hero planet's painted clouds, wound around the throat and stretched along it.
const throat=`
  uniform sampler2D clouds;
  uniform float time,speed;
  uniform vec3 near,far;
  varying vec2 tex;
  varying float depth;
  float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float streaks(vec2 p,float lanes,float rate,float tail) {
    p.x*=lanes;
    float lane=floor(p.x);
    float y=p.y*7.+time*rate*(.6+hash(vec2(lane,3.)))+hash(vec2(lane,9.))*17.;
    float on=step(.55,hash(vec2(lane,floor(y))));
    float line=exp(-pow((fract(p.x)-.5)*7.,2.));
    return on*line*pow(fract(y),tail)*smoothstep(1.,.96,fract(y));
  }
  void main() {
    float twist=tex.x+tex.y*2.4;
    vec3 a=texture2D(clouds,vec2(twist+time*.012,tex.y*3.2+time*.055)).rgb;
    vec3 b=texture2D(clouds,vec2(twist*2.+.37-time*.021,tex.y*5.1+time*.092+a.r*.12)).rgb;
    float mist=pow(dot(a,vec3(.3)),1.7);
    float vein=pow(dot(b,vec3(.33)),2.6);
    // glTF flips V: 1 is the first mouth.
    vec3 tint=mix(near,far,smoothstep(.12,.88,1.-tex.y));
    tint=mix(tint*tint*vec3(.62,.5,1.),tint,mist);
    vec3 color=vec3(.014,.012,.06)+tint*(mist*.62+vein*.5);
    color+=vec3(1.,.72,.9)*vein*vein*.45;
    float arm=pow(.5+.5*sin((twist*3.-time*.05)*6.2831853+a.g*3.),7.);
    color+=tint*arm*(.05+mist*.36);
    float rush=streaks(vec2(twist,tex.y),64.,.5,14.-8.*speed)+.7*streaks(vec2(tex.x-tex.y*1.2,tex.y+.3),118.,.8,18.-10.*speed);
    color+=mix(tint,vec3(1.),.65)*rush*(.7+1.3*speed);
    // Light pours in from both mouths.
    float mouth=pow(abs(tex.y-.5)*2.,9.);
    color+=mix(tint,vec3(1.),.35)*mouth*(.1+mist*.45);
    // Distance fades into the glow at the next bend.
    color+=tint*smoothstep(18.,80.,depth)*.2;
    float edge=min(tex.y,1.-tex.y);
    gl_FragColor=vec4(color,smoothstep(0.,.012,edge));
  }`;

// The bright vortex across each mouth. It parts as the camera reaches it.
const vortex=`
  uniform sampler2D clouds;
  uniform float time;
  uniform vec3 tint;
  varying vec2 tex;
  varying float depth;
  void main() {
    vec2 p=tex*2.-1.;
    float r=length(p);
    float angle=atan(p.y,p.x)/6.2831853;
    float coil=angle+.42*log(r+.045)+time*.035;
    float c=dot(texture2D(clouds,vec2(coil*2.,r*.8-time*.05)).rgb,vec3(.4));
    float d=dot(texture2D(clouds,vec2(coil*3.+.2,r*1.7+time*.03)).rgb,vec3(.4));
    float arms=pow(.5+.5*cos(coil*6.2831853*3.),3.);
    float rim=exp(-pow((r-.93)*15.,2.));
    float heart=exp(-r*r*17.);
    c=pow(c,1.8);
    float light=(c*.55+d*c*.9)*(.16+arms)*smoothstep(1.,.72,r)+rim*(.3+d*.5)+heart*.75;
    vec3 color=mix(tint,vec3(1.,.94,1.),clamp(heart+d*c*.4+rim*.2,0.,1.));
    gl_FragColor=vec4(color,clamp(light,0.,1.)*smoothstep(9.,38.,depth)*smoothstep(1.,.97,r));
  }`;

function halo() {
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=128;
  const ctx=canvas.getContext("2d");
  const glow=ctx.createRadialGradient(64,64,0,64,64,64);
  glow.addColorStop(0,"#ffffffcc");
  glow.addColorStop(.18,"#ffffff55");
  glow.addColorStop(.5,"#ffffff14");
  glow.addColorStop(1,"#ffffff00");
  ctx.fillStyle=glow;
  ctx.fillRect(0,0,128,128);
  return new CanvasTexture(canvas);
}

function starfield(time) {
  const count=2400, data=new Float32Array(count*3);
  for (let i=0;i<count;i++) {
    const angle=Math.random()*Math.PI*2, radius=20+Math.random()**.7*95;
    data.set([Math.cos(angle)*radius,Math.sin(angle)*radius,70-Math.random()*380],i*3);
  }
  const geometry=new BufferGeometry();
  geometry.setAttribute("position",new BufferAttribute(data,3));
  return new Points(geometry,new ShaderMaterial({
    uniforms:{time},transparent:true,depthWrite:false,blending:AdditiveBlending,
    vertexShader:`
      uniform float time;
      varying float glow;
      void main() {
        glow=.45+.55*pow(.5+.5*sin(position.x*91.+time*1.3),3.);
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_PointSize=clamp(150./-p.z,1.2,4.6);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying float glow;
      void main() {
        float d=max(0.,1.-2.*length(gl_PointCoord-.5));
        gl_FragColor=vec4(.87,.84,1.,d*glow);
      }`,
  }));
}

// position 0 is the first station and 1 the second. onframe gets the eased
// position, so a jump between stations still plays the whole flight.
export async function mountWormhole(canvas,motion,colors,onframe) {
  const gl=canvas.getContext("webgl2",{alpha:true,antialias:true});
  if (!gl) return;
  const renderer=new WebGLRenderer({canvas,context:gl,alpha:true});
  const scene=new Scene();
  const [lamp,traveller,{scene:model,animations},clouds]=await Promise.all([
    illuminate(renderer,scene),createTraveller(),load(wormholeURL),new TextureLoader().loadAsync(cloudURL),
  ]);
  const key=lamp(0xffe3cf,3.4,-5,5,4);
  const rim=lamp(0x7c74ff,4.8,4,2,-5);
  clouds.wrapS=RepeatWrapping;
  clouds.wrapT=MirroredRepeatWrapping;
  const tints=colors.map(color=>new Color(color).convertLinearToSRGB());
  const time={value:0}, speed={value:0};
  const find=name=>model.getObjectByName(name);
  const glow=halo(), coronas=[];
  ["A","B"].forEach((id,i)=>{
    finish(find("Station"+id),colors[i]);
    finish(find("Gate"+id),colors[i]);
    const light=new Sprite(new SpriteMaterial({map:glow,color:colors[i],blending:AdditiveBlending,depthWrite:false,opacity:.75}));
    light.position.set(0,0,1.7);
    light.scale.setScalar(4.6);
    find("Station"+id).add(light);
    const mouth=new Mesh(new CircleGeometry(12.3,72),new ShaderMaterial({
      uniforms:{clouds:{value:clouds},time,tint:{value:tints[i]}},vertexShader:uvs,fragmentShader:vortex,
      transparent:true,depthWrite:false,side:DoubleSide,blending:AdditiveBlending,
    }));
    const gate=find("Gate"+id);
    mouth.position.copy(gate.position);
    mouth.renderOrder=2;
    const corona=new Sprite(new SpriteMaterial({map:glow,color:colors[i],blending:AdditiveBlending,depthWrite:false,opacity:.5}));
    corona.position.copy(gate.position);
    corona.position.z+=i ? 3 : -3;
    corona.scale.setScalar(62);
    coronas.push(corona);
    model.add(mouth,corona);
  });
  const tunnel=find("Tunnel");
  tunnel.material=new ShaderMaterial({
    uniforms:{clouds:{value:clouds},time,speed,near:{value:tints[0]},far:{value:tints[1]}},
    vertexShader:uvs,fragmentShader:throat,side:BackSide,transparent:true,
  });
  tunnel.renderOrder=1;
  scene.add(model,traveller.root,starfield(time));

  const camera=new PerspectiveCamera(44,1,.1,420);
  const track=find("Flight"), rider=find("Rider");
  const mixer=new AnimationMixer(model);
  // The exporter writes one clip for the camera and one for the traveller.
  for (const clip of animations) mixer.clipAction(clip).play();
  const [ringA,ringB]=["RingA","RingB"].map(find);
  const last=animations[0].duration-.001;
  let target=0,position=0,px=0,py=0,x=0,y=0,visible=false,previous,frame,slow=0,resolution=1;
  window.addEventListener("pointermove",event=>{
    px=event.clientX/innerWidth*2-1;
    py=1-event.clientY/innerHeight*2;
  });
  function lens(inside) {
    const {clientWidth:w,clientHeight:h}=canvas;
    const upright=w<=760 || w<h;
    const wide=2*Math.atan(Math.tan(MathUtils.degToRad(upright ? 21 : 26))/(w/h));
    camera.fov=Math.max(44,Math.min(82,MathUtils.radToDeg(wide)))+speed.value*17;
    camera.aspect=w/h;
    // Leave room for the job on the left, or underneath on a phone.
    const open=1-inside;
    camera.setViewOffset(w,h,upright ? 0 : -.19*w*open,upright ? .235*h*open : -.02*h*open,w,h);
  }
  function draw(now) {
    frame=null;
    const dt=previous ? Math.min((now-previous)/1000,.08) : 0;
    slow=dt>.05 ? slow+1 : Math.max(0,slow-1);
    if (slow>=6 && resolution>.5) {
      resolution*=.78;
      slow=0;
      size();
    }
    previous=now;
    const step=(target-position)*(1-Math.exp(-dt*6.5));
    const limit=dt*.52;
    const moved=Math.max(-limit,Math.min(limit,step));
    position+=moved;
    const pace=dt ? Math.min(1,Math.abs(moved)/dt*2.1) : 0;
    const inside=MathUtils.smoothstep(position,.17,.3)*(1-MathUtils.smoothstep(position,.74,.84));
    speed.value+=(inside*(.25+.75*pace)-speed.value)*(1-Math.exp(-dt*5));
    time.value+=dt*(1+speed.value*3.4);
    const t=time.value;
    x+=(px-x)*(1-Math.exp(-dt*3));
    y+=(py-y)*(1-Math.exp(-dt*3));
    mixer.setTime(Math.max(0,Math.min(last,(FIRST+position*LEG)/FPS)));
    camera.position.copy(track.position);
    camera.quaternion.copy(track.quaternion);
    camera.translateX(x*(.9-.45*inside));
    camera.translateY(y*(.6-.25*inside)+.08*Math.sin(t*.7));
    camera.rotateY(x*.03);
    camera.rotateZ(-x*.02+inside*.12*Math.sin(position*21));
    lens(inside);
    traveller.root.position.copy(rider.position);
    traveller.root.quaternion.copy(rider.quaternion);
    traveller.root.translateY(.1*Math.sin(t*1.2)*(1-inside));
    const flying=MathUtils.smoothstep(position,.03,.13)*(1-MathUtils.smoothstep(position,.83,.96));
    traveller.pose(t,{fly:flying,wave:position>.97 ? 1 : 0,x:x*.6,y});
    ringA.rotation.z=t*.09;
    ringB.rotation.z=-t*.11;
    // The key light follows the camera round to the far side of the wormhole.
    const turn=Math.PI*MathUtils.smoothstep(position,.6,.92);
    const c=Math.cos(turn), s=Math.sin(turn);
    key.position.set(-5*c-4*s,5,4*c-5*s);
    rim.position.set(4*c+5*s,2,4*s-5*c);
    key.intensity=3.4-2.1*inside;
    rim.intensity=4.8-2.6*inside;
    for (const corona of coronas) corona.material.opacity=.5*MathUtils.smoothstep(camera.position.distanceTo(corona.position),14,50);
    onframe(position,inside);
    renderer.render(scene,camera);
    if (visible && !motion.paused && !document.hidden) frame=requestAnimationFrame(draw);
  }
  function size() {
    const ratio=Math.min(devicePixelRatio,1.6,1900/canvas.clientWidth)*resolution;
    renderer.setSize(canvas.clientWidth*ratio,canvas.clientHeight*ratio,false);
  }
  function resume() {
    cancelAnimationFrame(frame);
    if (!visible || document.hidden || motion.paused) return;
    previous=null;
    draw(performance.now());
    canvas.classList.add("ready");
  }
  function lose() {
    canvas.classList.remove("ready");
    onframe(Math.round(target),0);
  }
  new ResizeObserver(()=>{size();resume();}).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;resume();}).observe(canvas);
  document.addEventListener("visibilitychange",resume);
  motion.addEventListener("change",resume);
  canvas.addEventListener("webglcontextlost",lose);
  canvas.addEventListener("webglcontextrestored",resume);
  return value=>{target=value;};
}
