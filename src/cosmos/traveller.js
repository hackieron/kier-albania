import {
  AdditiveBlending, Color, ConeGeometry, DirectionalLight, EquirectangularReflectionMapping,
  HemisphereLight, Mesh, MeshBasicMaterial, PMREMGenerator, ShaderMaterial, SRGBColorSpace, TextureLoader,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import travellerURL from "./art/traveller.glb?url";
import nebulaURL from "./art/nebula.webp";

export const load = url => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);

// Light both scenes with the same nebula that is painted behind them.
export async function illuminate(renderer,scene) {
  const texture=await new TextureLoader().loadAsync(nebulaURL);
  texture.mapping=EquirectangularReflectionMapping;
  texture.colorSpace=SRGBColorSpace;
  const generator=new PMREMGenerator(renderer);
  scene.environment=generator.fromEquirectangular(texture).texture;
  scene.environmentIntensity=2.6;
  generator.dispose();
  texture.dispose();
  scene.add(new HemisphereLight(0xb9c8ff,0x5a3f9c,.85));
  return (color,intensity,x,y,z)=>{
    const light=new DirectionalLight(color,intensity);
    light.position.set(x,y,z);
    scene.add(light);
    return light;
  };
}

// Blender names the materials. Lamps stay unlit so they read as light sources.
export function finish(model,accent) {
  const lamps={
    Glow:new MeshBasicMaterial({color:new Color(accent).lerp(new Color(0xffffff),.5)}),
    Window:new MeshBasicMaterial({color:0xffe0b4}),
  };
  const paint={};
  model.traverse(node=>{
    if (!node.isMesh) return;
    const {name}=node.material;
    if (lamps[name]) node.material=lamps[name];
    else if (name==="Paint") {
      paint.material ??= node.material.clone();
      paint.material.color.set(accent);
      node.material=paint.material;
    }
  });
}

const flame = {
  vertexShader:`
    varying float along;
    varying vec3 n;
    void main() {
      along=uv.y;
      n=normalMatrix*normal;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    uniform float power;
    varying float along;
    varying vec3 n;
    void main() {
      float core=pow(abs(normalize(n).z),1.6);
      vec3 tint=mix(vec3(.46,.38,1.),vec3(1.,.93,1.),core*along);
      gl_FragColor=vec4(tint,core*pow(along,1.7)*power);
    }`,
};

export async function createTraveller() {
  const {scene:root}=await load(travellerURL);
  finish(root,0x9b73f5);
  const joint=name=>root.getObjectByName(name);
  const [head,armL,armR,foreL,foreR,legL,legR,shinL,shinR]=
    ["Head","ArmL","ArmR","ForearmL","ForearmR","LegL","LegR","ShinL","ShinR"].map(joint);
  const power={value:0};
  const jets=[-1,1].map(side=>{
    const geometry=new ConeGeometry(.125,1,20,1,true);
    geometry.rotateX(Math.PI).translate(0,-.5,0);
    // UVs follow the cone, so flip them with the geometry.
    const uv=geometry.attributes.uv;
    for (let i=0;i<uv.count;i++) uv.setY(i,1-uv.getY(i));
    const jet=new Mesh(geometry,new ShaderMaterial({...flame,uniforms:{power},
      transparent:true,depthWrite:false,blending:AdditiveBlending}));
    jet.position.set(side*.2,-.35,-.35);
    root.add(jet);
    return jet;
  });
  const mix=(a,b,t)=>a+(b-a)*t;
  return {
    root,
    // fly: 0 floats upright, 1 stretches out behind the helmet. wave lifts the left arm.
    pose(t,{fly=0,wave=0,x=0,y=0}={}) {
      const breathe=Math.sin(t*1.1), sway=Math.sin(t*.83+1);
      head.rotation.set(mix(-y*.28+.05*breathe,-.72,fly),x*.5*(1-fly*.6),.05*sway);
      armL.rotation.set(mix(-.32+.07*sway,.5,fly),0,mix(mix(.5+.06*breathe,2.35,wave),.42,fly));
      foreL.rotation.set(mix(-.62,-.22,fly)*(1-wave),0,wave*(.35+.4*Math.sin(t*4.6)));
      armR.rotation.set(mix(-.46-.07*breathe,-2.75,fly),0,mix(-.44-.05*sway,-.16,fly));
      foreR.rotation.set(mix(-.85+.07*sway,-.12,fly),0,0);
      const kick=Math.sin(t*3.1)*.09*fly;
      legL.rotation.set(mix(-.36+.09*breathe,.12,fly)+kick,0,.13);
      legR.rotation.set(mix(.06-.08*sway,.2,fly)-kick,0,-.12);
      shinL.rotation.x=mix(.72+.08*sway,.2,fly)-kick;
      shinR.rotation.x=mix(.5+.08*breathe,.12,fly)+kick;
      const thrust=mix(.36,1,fly);
      power.value=thrust*(.86+.14*Math.sin(t*41));
      for (const jet of jets) jet.scale.set(1,mix(.55,2.5,fly)*(.93+.1*Math.sin(t*33+jet.position.x*9)),1);
    },
  };
}
