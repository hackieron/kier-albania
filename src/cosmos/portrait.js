import { Group, PerspectiveCamera, Scene, WebGLRenderer } from "three";
import { createTraveller, illuminate } from "./traveller.js";
import { particles } from "./orbit.js";

// The same traveller who flies through the Experience section, inside a ring
// of the ice from the opening planet.
export async function mountPortrait(canvas,motion) {
  const gl=canvas.getContext("webgl2",{alpha:true,antialias:true});
  if (!gl) return;
  const renderer=new WebGLRenderer({canvas,context:gl,alpha:true});
  const scene=new Scene();
  const [lamp,traveller]=await Promise.all([illuminate(renderer,scene),createTraveller()]);
  lamp(0xffe6d6,3.1,-4,4,4);
  lamp(0x6f9dff,4.6,5,1,-4);
  lamp(0xb45cff,4,-4,-3,-3);
  const camera=new PerspectiveCamera(30,1,.1,40);
  camera.position.z=6.6;
  const time={value:0};
  const ring=new Group();
  ring.add(particles(time,.4));
  ring.scale.setScalar(.86);
  scene.add(traveller.root,ring);
  let px=0,py=0,x=0,y=0,scroll=0,visible=false,last,frame;
  window.addEventListener("pointermove",event=>{
    if (!visible) return;
    const box=canvas.getBoundingClientRect();
    px=Math.max(-1,Math.min(1,(event.clientX-box.left-box.width/2)/innerWidth*2));
    py=Math.max(-1,Math.min(1,(box.top+box.height/2-event.clientY)/innerHeight*2));
  });
  function draw(now) {
    frame=null;
    const dt=last ? Math.min((now-last)/1000,.065) : 0;
    last=now;
    const t=time.value+=dt;
    const ease=1-Math.exp(-dt*5);
    x+=(px-x)*ease;
    y+=(py-y)*ease;
    const box=canvas.getBoundingClientRect();
    const target=Math.max(-1,Math.min(1,(innerHeight/2-box.top-box.height/2)/(innerHeight/2+box.height/2)));
    scroll+=(target-scroll)*(1-Math.exp(-dt*8));
    // Tumble in from above, settle at the centre, then dive towards the wormhole.
    const enter=Math.max(0,-scroll-.12), leave=Math.max(0,scroll-.16);
    const {root}=traveller;
    root.position.set(.05*Math.sin(t*.7)+enter*1.4,.08*Math.sin(t*.95)+enter*1.5-leave*2.9,-enter*2.2-leave*1.6);
    root.rotation.set(.1+.05*Math.sin(t*.6)-y*.14-enter*1.4+leave*3,-.38+x*.55+.1*Math.sin(t*.4)-enter*3.2,.12+.05*Math.sin(t*.8)-enter*.9);
    traveller.pose(t,{x,y,wave:greeting(t),fly:Math.min(1,leave*3)});
    ring.rotation.set(.24+y*.06,0,.34+x*.05+scroll*.5,"ZXY");
    renderer.render(scene,camera);
    if (visible && !document.hidden && !motion.paused) frame=requestAnimationFrame(draw);
  }
  // A short greeting every eleven seconds.
  function greeting(t) {
    const phase=(t+9)%11;
    return Math.max(0,Math.min(1,phase*1.6,(4.2-phase)*1.6));
  }
  function resume() {
    cancelAnimationFrame(frame);
    if (!visible || document.hidden || motion.paused) return;
    last=null;
    draw(performance.now());
    canvas.classList.add("ready");
  }
  new ResizeObserver(()=>{
    const ratio=Math.min(devicePixelRatio,1.6,1100/canvas.clientWidth);
    renderer.setSize(canvas.clientWidth*ratio,canvas.clientHeight*ratio,false);
    camera.aspect=canvas.clientWidth/canvas.clientHeight;
    camera.updateProjectionMatrix();
    resume();
  }).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;resume();}).observe(canvas);
  document.addEventListener("visibilitychange",resume);
  motion.addEventListener("change",resume);
  canvas.addEventListener("webglcontextlost",()=>canvas.classList.remove("ready"));
  canvas.addEventListener("webglcontextrestored",resume);
}
