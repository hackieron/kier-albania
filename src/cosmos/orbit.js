import {
  AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, Group,
  OrthographicCamera, Points, RepeatWrapping, Scene, ShaderMaterial,
  TextureLoader, WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import orbitURL from "./art/orbit.glb?url";
import cloudURL from "./art/clouds.webp";

const surface = `
  varying vec3 n, p;
  varying vec2 tex;
  void main() {
    n = normalMatrix * normal;
    p = position;
    tex = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

// Artwork is authored in display space, including the rim and ice colours.
const atmosphere = `
  uniform sampler2D clouds;
  varying vec3 n;
  varying vec2 tex;
  void main() {
    vec3 normal = normalize(n);
    float sun = dot(normal, normalize(vec3(-.8,.62,-.21)));
    float day = smoothstep(-.36, .96, sun);
    float edge = 1. - max(normal.z,0.);
    vec3 albedo = texture2D(clouds, tex).rgb;
    vec3 color = vec3(.004,.008,.029) + albedo * (.047 + 1.47 * pow(day,1.35));
    color += vec3(.23,.42,.97) * pow(edge,3.) * (.24 + day);
    color += vec3(.95,.67,.76) * pow(edge,2.) * smoothstep(.35,1.,sun);
    color += vec3(.59,.57,.98) * pow(edge,12.) * (.15 + day);
    gl_FragColor = vec4(color,1.);
  }`;

const satellite = `
  varying vec3 n;
  void main(){
    vec3 norm = normalize(n);
    float sun = max(0.,dot(norm,normalize(vec3(-.86,.66,-.36))));
    gl_FragColor = vec4(vec3(.024,.022,.061) + vec3(.97,.87,1.) * sun
      + vec3(.43,.48,.68)*pow(1.-abs(norm.z),4.), 1.);
  }`;

const ice = `
  varying vec3 p;
  float band(float r,float d,float w) {
    return exp(-abs(r-d)/w);
  }
  void main(){
    float r = length(p.xz);
    float ripple = .62 + .15*sin(117.*r) + .09*sin(379.*r) + .1*sin(697.*r);
    float a = .72*band(r,1.36,.041) + .25*band(r,1.425,.01)
      + .72*band(r,1.52,.068) + 1.*band(r,1.57,.021) + .9*band(r,1.64,.009)
      + .27*band(r,1.72,.05) + .052*band(r,1.52,.31);
    vec3 tint = mix(vec3(.47,.6,1.),vec3(.93,.6,1.),.5+.5*sin(18.*r));
    gl_FragColor = vec4(tint + vec3(.28*a),min(1.,a*ripple*1.65));
  }`;

// Each ice particle rotates around the local Y axis at a radius-dependent speed.
export function particles(time,density=1) {
  const count = density * (matchMedia("(max-width: 720px)").matches ? 9500 : 26000);
  const geometry = new BufferGeometry();
  const data = new Float32Array(count*3);
  for (let i = 0; i < count; i++) {
    const spread = Math.random() ** 3;
    data[3*i] = 1.54 + (Math.random()-.45)*(.42 + spread*.95);
    data[3*i+1] = (Math.random()-.5)*(.06 + spread*.18);
    data[3*i+2] = Math.random()*Math.PI*2;
  }
  geometry.setAttribute("position", new BufferAttribute(data, 3));
  const material = new ShaderMaterial({
    uniforms: { time },
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: `
      uniform float time;
      varying float sparkle;
      void main(){
        float r = position.x;
        float phi = position.z + time*.095/pow(r,1.5);
        vec3 p = vec3(cos(phi)*r,position.y,sin(phi)*r);
        sparkle = .5+.5*sin(position.z*170.+time*2.);
        gl_PointSize = .8+2.3*pow(sparkle,6.);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
      }`,
    fragmentShader: `
      varying float sparkle;
      void main() {
        float glow = max(0., 1.-2.*length(gl_PointCoord-.5));
        gl_FragColor = vec4(.87,.76,1.,glow*(.23+.77*sparkle));
      }`,
  });
  const points = new Points(geometry,material);
  points.frustumCulled = false;
  return points;
}

export async function mountOrbit(canvas, motion) {
  const gl = canvas.getContext("webgl2", { alpha:true, antialias:false });
  if (!gl) return;
  const renderer = new WebGLRenderer({ canvas, context: gl, alpha:true });
  const [{scene:model}, texture] = await Promise.all([
    new GLTFLoader().loadAsync(orbitURL),
    new TextureLoader().loadAsync(cloudURL),
  ]);
  texture.wrapS = RepeatWrapping;
  const scene = new Scene();
  const camera = new OrthographicCamera(-2.2,2.2,1.5,-1.5,.1,20);
  camera.position.z = 6;
  const time = {value:0};
  const tilt = new Group();
  const world = model.getObjectByName("Planet");
  world.material = new ShaderMaterial({
    vertexShader: surface, fragmentShader: atmosphere, uniforms:{clouds:{value:texture}},
  });
  const ring = model.getObjectByName("Ice");
  ring.material = new ShaderMaterial({
    vertexShader:surface,fragmentShader:ice,transparent:true,side:DoubleSide,
    depthWrite:false,blending:AdditiveBlending,
  });
  ring.material.forceSinglePass = true;
  const moons = [model.getObjectByName("Moon0"), model.getObjectByName("Moon1")];
  for (const moon of moons) moon.material = new ShaderMaterial({vertexShader:surface,fragmentShader:satellite});
  tilt.add(world,ring,particles(time));
  scene.add(model,tilt);
  let x=0, y=0, targetX=0, targetY=0;
  window.addEventListener("pointermove", e=>{
    targetX = e.clientX/innerWidth-.5;
    targetY = e.clientY/innerHeight-.5;
  });
  let visible=false, frame, last, slowFrames=0;
  let resolution=1;
  function resize() {
    const width = Math.min(1680,canvas.clientWidth * Math.min(devicePixelRatio,1.6)) * resolution;
    renderer.setSize(width,width*3/4.4,false);
  }
  function draw(now) {
    frame = null;
    const dt = last ? Math.min((now-last)/1000,.08) : 0;
    if (dt > .055) slowFrames++;
    else slowFrames = Math.max(0,slowFrames-1);
    if (slowFrames >= 5 && resolution > .6) {
      resolution *= .75;
      resize();
      slowFrames = 0;
    }
    last = now;
    time.value += dt;
    const t = time.value;
    x += (targetX-x)*(1-Math.exp(-dt*3));
    y += (targetY-y)*(1-Math.exp(-dt*3));
    const travel = motion.paused ? 0 : Math.min(scrollY/innerHeight,1);
    tilt.rotation.set(.208 + .07*y + travel*.37,0,.414 + x*.052 + travel*.34,"ZXY");
    world.rotation.y = 1.6 + .035*t + x*.21 + travel*.8;
    moons[0].position.x = .27 + .4*Math.sin(t*.15) + x*.14;
    moons[1].position.x = -.24 - .32*Math.sin(t*.23) - x*.23;
    renderer.render(scene,camera);
    if (visible && !motion.paused && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function refresh() {
    if (frame) cancelAnimationFrame(frame);
    last = null;
    draw(performance.now());
  }
  new ResizeObserver(()=>{
    resize();
    refresh();
    canvas.classList.add("loaded");
  }).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh();}).observe(canvas);
  document.addEventListener("visibilitychange",refresh);
  motion.addEventListener("change",refresh);
  canvas.addEventListener("webglcontextlost",()=>canvas.classList.remove("loaded"));
  canvas.addEventListener("webglcontextrestored",()=>{refresh();canvas.classList.add("loaded");});
}
