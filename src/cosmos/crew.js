import {
  BoxGeometry, CapsuleGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight,
  Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial, OrthographicCamera,
  Scene, SphereGeometry, TorusGeometry, WebGLRenderer,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// A shared articulated flight suit. Only the gear, face and accent change at each stop.
function suit(stations) {
  const root = new Group();
  const enamel = new MeshStandardMaterial({color:0xe1e9ff,metalness:.19,roughness:.27});
  const graphite = new MeshStandardMaterial({color:0x26304c,metalness:.55,roughness:.34});
  const chrome = new MeshStandardMaterial({color:0xa2adc6,metalness:.76,roughness:.24});
  const glass = new MeshStandardMaterial({color:0x080d25,metalness:.28,roughness:.24});
  const paint = new MeshStandardMaterial({metalness:.28,roughness:.28});
  const glow = new MeshBasicMaterial();
  const light = new MeshBasicMaterial({color:0xecfeff});
  const dark = new MeshBasicMaterial({color:0x05091a});
  function place(parent,obj,x,y,z) {
    obj.position.set(x,y,z);
    parent.add(obj);
    return obj;
  }
  const group = (parent,x=0,y=0,z=0)=>place(parent,new Group(),x,y,z);
  const part = (parent,geo,material,x,y,z)=>place(parent,new Mesh(geo,material),x,y,z);
  const box = (parent,m,x,y,z,w,h,d,r=0)=>part(parent,r?
    new RoundedBoxGeometry(w,h,d,3,r):new BoxGeometry(w,h,d),m,x,y,z);
  const ball = (parent,m,x,y,z,r)=>part(parent,new SphereGeometry(r,32,20),m,x,y,z);
  const rod = (parent,m,x,y,z,r,h)=>part(parent,new CylinderGeometry(r,r,h,28),m,x,y,z);
  const ring = (parent,m,x,y,z,r,t)=>part(parent,new TorusGeometry(r,t,10,44),m,x,y,z);
  const capsule = (parent,m,x,y,z,r,h)=>part(parent,new CapsuleGeometry(r,h,6,18),m,x,y,z);
  const head=group(root,0,.66,.05);
  box(head,enamel,0,0,0,1.98,1.46,1.48,.61);
  box(head,graphite,0,0,.225,2.015,1.04,.49,.24);
  box(head,paint,0,.025,.43,1.93,1.19,.69,.34);
  box(head,glass,0,.014,.5,1.87,1.105,.675,.334);
  box(head,dark,0,0,.65,1.67,.88,.4,.2);
  const face=group(head,0,0,.867);
  const eyes=[];
  for (const side of [-1,1]) {
    const ear=group(head,side*1.005,0,-.02);
    ear.rotation.z=-side*Math.PI/2;
    rod(ear,graphite,0,0,0,.34,.2);
    rod(ear,chrome,0,.115,0,.292,.09);
    rod(ear,paint,0,.17,0,.247,.06);
    rod(ear,glow,0,.207,0,.162,.025);
    rod(ear,graphite,0,.225,0,.105,.026);
    const eye=group(face,side*.351,.04,0);
    capsule(eye,glow,0,0,0,.087,.155);
    capsule(eye,light,-.017,.018,.052,.043,.12);
    eyes.push(eye);
    for(let j=0;j<3;j++) box(face,paint,side*(.44+j*.052),-.17,0,.021,.05,.016).rotation.z=-.28;
  }
  part(face,new TorusGeometry(.113,.021,10,20,2.18),glow,0,-.08,0).rotation.z=3.62;
  const antenna=group(head,-.51,.62,-.03);
  rod(antenna,chrome,0,.24,0,.031,.48);
  ball(antenna,graphite,0,.48,0,.119);
  ball(antenna,glow,0,.507,.038,.104);
  box(root,graphite,0,-.61,-.335,1.06,1.08,.57,.21);
  rod(root,graphite,0,-.127,0,.38,.34);
  box(root,enamel,0,-.705,0,1.19,1.1,1.04,.395);
  box(root,graphite,0,-.655,.427,.8,.64,.28,.122);
  ring(root,paint,0,-.648,.574,.205,.046);
  ring(root,glow,0,-.648,.581,.153,.015);
  const badge=box(root,light,0,-.65,.59,.122,.122,.017);
  badge.rotation.z=.785;
  rod(root,graphite,0,-1.24,0,.37,.115);
  rod(root,glow,0,-1.318,0,.327,.06);
  rod(root,chrome,0,-1.405,0,.285,.107);
  const jet=part(root,new ConeGeometry(.173,.49,28),glow,0,-1.704,0);
  jet.rotation.z=Math.PI;
  const arms=[];
  for(const side of [-1,1]) {
    const arm=group(root,.57*side,-.395,0);
    arms.push(arm);
    ball(arm,graphite,0,0,0,.18);
    capsule(arm,enamel,0,-.248,0,.172,.209);
    rod(arm,paint,0,-.307,0,.177,.084);
    ball(arm,chrome,0,-.51,0,.139);
    const forearm=group(arm,0,-.51,0);
    forearm.rotation.x=side===1?-1.4:-.54;
    capsule(forearm,paint,0,-.18,0,.17,.144);
    rod(forearm,enamel,0,-.27,0,.18,.14);
    ball(forearm,graphite,0,-.47,0,.177);
    for(let k=-1;k<=1;k++) capsule(forearm,enamel,k*.095,-.52,.12,.046,.079);
  }
  const hold=group(root,1.14,-.688,.61);
  const gear=stations.map(({gear})=>{
    const item=group(hold);
    item.visible=false;
    switch (gear) {
      case "clipboard":
        box(item,paint,0,.174,0,.693,.922,.11,.053);
        box(item,enamel,0,.18,.061,.57,.784,.02);
        box(item,graphite,0,.578,.084,.318,.117,.068,.025);
        for(let i=0;i<3;i++){
          box(item,paint,-.18,.365-i*.173,.082,.071,.071,.025);
          box(item,graphite,.069,.365-i*.173,.082,.277,.032,.02);
        }
        break;
      case "brush":
        capsule(item,paint,0,.073,0,.077,.852);
        rod(item,chrome,0,.564,0,.115,.264);
        ball(item,glow,0,.802,0,.15).scale.y=1.43;
        part(item,new ConeGeometry(.134,.261,24),glow,.025,1,0).rotation.z=-.22;
        break;
      case "wrench":
        box(item,chrome,0,.167,0,.23,1.025,.12,.057);
        box(item,paint,0,.085,.066,.141,.74,.015);
        part(item,new TorusGeometry(.252,.108,12,36,4.81),chrome,0,.778,0).rotation.z=2.3;
        ring(item,graphite,0,-.321,0,.103,.055);
        break;
      case "magnifier":
        capsule(item,graphite,0,.024,0,.09,.558);
        rod(item,glow,0,.212,0,.097,.065);
        ring(item,chrome,0,.639,0,.356,.068);
        ring(item,glow,0,.639,.036,.309,.022);
        part(item,new TorusGeometry(.223,.018,8,14,.96),light,0,.639,.02).rotation.z=1.62;
        break;
      case "book":
        for (const s of [-1,1]) {
          const page=group(item);
          page.rotation.y=-s*.47;
          box(page,paint,s*.22,.162,0,.449,.702,.091,.03);
          box(page,enamel,s*.22,.162,.066,.4,.64,.079,.029);
          for(let j=0;j<4;j++)box(page,graphite,s*.22,.361-.093*j,.11,.28,.021,.01);
        }
        break;
      case "jetpack":
        capsule(item,enamel,0,.28,0,.188,.634);
        part(item,new ConeGeometry(.208,.42,24),paint,0,.863,0);
        ring(item,chrome,0,.381,.185,.095,.021);
        ball(item,glass,0,.381,.174,.077);
        for(const s of [-1,1])box(item,paint,.2*s,.04,0,.117,.327,.117,.033).rotation.z=s*.38;
        part(item,new ConeGeometry(.136,.517,22),glow,0,-.403,0).rotation.z=Math.PI;
        break;
    }
    return item;
  });
  return {
    root,
    select(index) {
      gear.forEach((prop,i)=>prop.visible=i===index);
      const tint=new Color(stations[index].color);
      paint.color.copy(tint);
      glow.color.copy(tint).lerp(new Color(0xffffff),.22);
      antenna.rotation.z=index%2?.3:-.24;
      eyes.forEach((eye,i)=>eye.rotation.z=(i?1:-1)*[0,.2,.36,-.16,0,.26][index]);
    },
    pose(t,x,y,turn) {
      head.rotation.set(-.06-y*.17,.18*x,.07*Math.cos(t*1.26)-turn*.23);
      arms[0].rotation.z=-.6+.23*Math.cos(t*2.3);
      arms[1].rotation.z=.84+.09*Math.cos(t*2);
      hold.rotation.z=-.32+.16*Math.sin(t*1.9);
      hold.position.y=-.67+.055*Math.cos(t*2);
      face.position.set(.067*x,.013+.064*y,.866);
      const blink=Math.min(1,.1+Math.abs(Math.sin(t*1.07+.5))*16);
      eyes.forEach(eye=>eye.scale.y=blink);
      jet.scale.y=.9+.19*Math.cos(t*32);
    },
  };
}

export function mountCrew(canvas,stations,motion) {
  const gl=canvas.getContext("webgl2",{alpha:true,antialias:true});
  if (!gl) return;
  const renderer=new WebGLRenderer({canvas,context:gl,alpha:true});
  const scene=new Scene();
  const camera=new OrthographicCamera(-2.37,2.37,2.37,-2.37,.1,25);
  camera.position.z=8;
  const bot=suit(stations);
  scene.add(bot.root,new HemisphereLight(0xcbd9ff,0xac9acc,1.37));
  function lamp(color,intensity,x,y,z) {
    const light=new DirectionalLight(color,intensity);
    light.position.set(x,y,z);
    scene.add(light);
    return light;
  }
  lamp(0xfff5ed,2.25,-3,5,4);
  lamp(0x7dd5ff,4.5,4,2,-4);
  const rim=lamp(0x886cff,5,-4,-1,-2);
  let px=0,py=0,x=0,y=0,t=0,offset=0,spin=0,active=-1,visible=false,last,frame;
  window.addEventListener("pointermove",event=>{
    if(!visible) return;
    px=event.clientX/innerWidth*2-1;
    py=1-event.clientY/innerHeight*2;
  });
  function draw(now) {
    frame=null;
    const dt=last ? Math.min((now-last)/1000,.065) : 0;
    last=now;
    t+=dt;
    const ease=1-Math.exp(-dt*6);
    x+=(px-x)*ease;
    y+=(py-y)*ease;
    spin*=1-ease;
    bot.root.rotation.set(-.09+.06*Math.sin(t),-.27+spin+offset*1.32+x*.26,.09*Math.sin(t*.94));
    bot.root.position.set(-.06,.104*Math.sin(t*2.1),0);
    bot.pose(t,x,y,offset);
    renderer.render(scene,camera);
    if (visible && !document.hidden && !motion.paused) frame=requestAnimationFrame(draw);
  }
  function resume(){
    cancelAnimationFrame(frame);
    if (active<0 || !visible || document.hidden || motion.paused) return;
    last=null;
    draw(performance.now());
    canvas.classList.add("ready");
  }
  new ResizeObserver(()=>{
    const size=Math.min(760,Math.round(canvas.clientWidth*Math.max(1.5,devicePixelRatio)));
    renderer.setSize(size,size,false);
    resume();
  }).observe(canvas);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;resume();}).observe(canvas);
  document.addEventListener("visibilitychange",resume);
  motion.addEventListener("change",resume);
  canvas.addEventListener("webglcontextlost",()=>canvas.classList.remove("ready"));
  canvas.addEventListener("webglcontextrestored",resume);
  return {
    choose(i) {
      spin=active<0 ? 0 : Math.sign(i-active)*Math.PI*1.95;
      active=i;
      bot.select(i);
      rim.color.set(stations[i].color);
      resume();
    },
    turn(value) { offset=value; },
  };
}
