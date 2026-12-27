import { gallery } from "./gallery.js";
import { flight, transitions } from "./flight.js";
import { sequence } from "./sequence.js";
import { gsap } from "gsap";
import { comet } from "./comet.js";
import { mountSpace } from "./space.js";
import { soundscape, stardust } from "./effects.js";

const $ = (selector,root=document) => root.querySelector(selector);
const all = (selector,root=document) => Array.from(root.querySelectorAll(selector));
const count = n=>String(n).padStart(2,"0");
const motion=new EventTarget();
const preference=matchMedia("(prefers-reduced-motion: reduce)");
const motionButton=$("#motion");
let orbitStarted=false;
function setMotion(paused) {
  motion.paused=paused;
  document.documentElement.classList.toggle("moving",!paused);
  document.documentElement.classList.toggle("paused",paused);
  motionButton.title=paused?"Play motion":"Pause motion";
  motionButton.setAttribute("aria-label",motionButton.title);
  if (!paused && !orbitStarted) {
    orbitStarted=true;
    import("./orbit.js").then(({mountOrbit})=>mountOrbit($(".globe canvas"),motion))
      .catch(()=>$(".globe canvas").classList.remove("loaded"));
  }
  motion.dispatchEvent(new Event("change"));
}
setMotion(preference.matches);
preference.onchange=()=>setMotion(preference.matches);
motionButton.onclick=()=>setMotion(!motion.paused);

const chord=soundscape($("#sound"));
const burst=stardust($("#dust"),motion);
comet($("#comet"),motion);
function explode(target) {
  if (!motion.paused) {
    target.animate([{scale:1},{scale:1.7,offset:.14},{scale:1}],{duration:1500,easing:"ease-out"});
  }
  const box=target.getBoundingClientRect();
  burst(box.left+box.width/2,box.top+box.height/2);
  chord();
}
$("#ignite").onclick=()=>explode($(".sun"));
$(".nova").onclick=e=>explode(e.currentTarget);
const header=$("header");
const menu=$(".menu");
function closeMenu() { menu.setAttribute("aria-expanded","false"); }
menu.onclick=()=>menu.setAttribute("aria-expanded",menu.getAttribute("aria-expanded")!=="true");
header.addEventListener("click",e=>{if(e.target.closest("a")) closeMenu();});
document.addEventListener("keydown",e=>{
  if (e.key==="Escape" && menu.getAttribute("aria-expanded")==="true") {closeMenu();menu.focus();}
});
const chapters=all("main > section");
const nav=all("nav a");
let current;
function track() {
  const section=chapters.findLast(s=>s.getBoundingClientRect().top<=innerHeight*.4);
  header.classList.toggle("scrolled",scrollY>28);
  const distance=document.documentElement.scrollHeight-innerHeight;
  header.style.setProperty("--read",distance>0 ? scrollY/distance : 0);
  if (section===current) return;
  current=section;
  for (const a of nav) {
    if (a.hash==="#"+current?.id) a.setAttribute("aria-current","location");
    else a.removeAttribute("aria-current");
  }
}
window.addEventListener("scroll",track,{passive:true});
track();
const timeFormat=new Intl.DateTimeFormat("en-US",{timeZone:"Asia/Manila",hour:"2-digit",minute:"2-digit"});
function clock() { $("time").textContent=timeFormat.format(new Date())+" PHT"; }
clock();setInterval(clock,15000);

function reveal(nodes) {
  if(motion.paused) return;
  gsap.fromTo(nodes,{y:22,opacity:0},{opacity:1,y:0,duration:.65,stagger:.075,ease:"power3.out",overwrite:true,clearProps:"opacity,transform"});
}
if (!motion.paused && scrollY===0 && !location.hash) {
  reveal(".intro .label,h1 span,h1 em,.intro .lede,.intro .actions");
  gsap.from(".system",{scale:.85,duration:1.65,ease:"power3.out",clearProps:"transform"});
  explode($(".sun"));
}
const entrance=new IntersectionObserver(entries=>{
  entries.forEach(({target,isIntersecting})=>{
    if (!isIntersecting) return;
    entrance.unobserve(target);
    reveal($("h2",target));
    if (target.id==="contact") explode($(".nova"));
  });
},{threshold:0,rootMargin:"0px 0px -20%"});
all(".chapter:not(#stack)").forEach(s=>entrance.observe(s));

const animate = (node,frames,ms,easing="cubic-bezier(.17,.73,.22,1)")=>{
  if (motion.paused) return;
  node.getAnimations().forEach(a=>a.cancel());
  node.animate(frames,{duration:ms,easing});
};

function flyIn(device,direction) {
  const phone = device.classList.contains("mobile");
  const yaw = (phone ? 360 : 51)*direction;
  animate($(".chassis",device),[
    {transform:`translate3d(${direction*45}%,8%,-220px) rotateY(${yaw}deg) rotateZ(12deg)`},
    {transform:"none"},
  ],phone ? 1030 : 780,"cubic-bezier(.27,.56,.18,1)");
  if (!phone) animate($(".lid",device),[{transform:"rotateX(-80deg)"},{transform:"rotateX(0)"}],900);
}

sequence($("#work"),all(".project-list button"),motion,(panel,i,direction)=>{
  reveal(all(".story > *",panel));
  flyIn($(".device",panel),direction);
},(panel,i,offset,approach,exit)=>{
  const device=$(".device",panel);
  const mobile=device.classList.contains("mobile");
  const stage=$(".stage",panel);
  stage.style.setProperty("--yaw", (mobile ? -8 + offset*90 : -9 + offset*38) + "deg");
  stage.style.setProperty("--pitch",(mobile ? -5*offset : 5+offset*8) + "deg");
  stage.style.setProperty("--roll",(-3 + offset*9)+"deg");
  stage.style.setProperty("--hinge",(-72*Math.min(1,approach*1.55))+"deg");
  stage.style.setProperty("--travel",(offset*100 + i*90)+"deg");
  stage.style.setProperty("--shine",(50+offset*110)+"%");
  stage.style.setProperty("--lift", (approach-exit)*12+"%");
});

const chart=$(".chart");
const stars=all("button",chart);
const crew=all(".agent img",chart);
const processBody=$(".process-body");
let robot;
function beacon(position) {
  $(".beacon",chart).setAttribute("transform",`rotate(${position*60-120} 50 50)`);
  $(".route",chart).style.strokeDasharray = Math.max(0,Math.min(5,position))+" 6";
}
function light(i) {
  processBody.style.setProperty("--accent",stars[i].dataset.color);
  crew.forEach((image,j)=>image.hidden=j!==i);
  robot?.choose(i);
  beacon(i);
}
light(0);
const move=sequence($("#process"),stars,motion,(panel,i,direction)=>{
  light(i);
  reveal(all("p",panel));
  animate($("h3",panel),[
    {transform:`translateY(${direction*36}px) rotateX(${direction*70}deg)`,opacity:0},
    {transform:"none"},
  ],530);
  animate(crew[i],[{opacity:0,scale:.65},{opacity:1,scale:1}],520);
  $(".process-body output").textContent=count(i+1)+" / "+count(stars.length);
},(panel,i,offset)=>{
  beacon(i+offset);
  robot?.turn(offset);
});
all("[data-move]").forEach(b=>b.onclick=()=>move(Number(b.dataset.move)));

// Fetch a 3D scene once its section is close, and only while motion is on.
function whenNear(target,mount) {
  let started=false;
  const nearby=new IntersectionObserver(entries=>{
    if (!entries.some(entry=>entry.isIntersecting) || motion.paused || started) return;
    started=true;
    nearby.disconnect();
    mount().catch(()=>$("canvas",target).classList.remove("ready"));
  },{rootMargin:"75% 0px"});
  nearby.observe(target);
  motion.addEventListener("change",()=>{
    if (motion.paused || started) return;
    // Observe again to get a fresh entry when motion is switched on in place.
    nearby.unobserve(target);
    nearby.observe(target);
  });
}
whenNear(chart,async()=>{
  const {mountCrew}=await import("./crew.js");
  robot=mountCrew($(".agent canvas"),stars.map(b=>b.dataset),motion);
  robot?.choose(stars.findIndex(b=>b.getAttribute("aria-pressed")==="true"));
});
whenNear($(".figure"),async()=>{
  const {mountPortrait}=await import("./portrait.js");
  await mountPortrait($(".figure canvas"),motion);
});

const voyage=$("#experience");
const stations=all(".route-map button",voyage);
const stills=all(".voyage img",voyage);
const legs=all(".transit p",voyage);
let steer, heading=0, submerged=false;
// The tunnel walls hide the sky, so don't draw both.
mountSpace($("#space"),motion,()=>{
  if (!submerged) return false;
  const {top,bottom}=voyage.getBoundingClientRect();
  return top<=0 && bottom>=innerHeight;
});
function dock(i) {
  voyage.style.setProperty("--accent",stations[i].dataset.color);
  stills.forEach((image,j)=>image.hidden=j!==i);
}
// The flight fades the job out on departure and brings the next one in on arrival.
function cruise(position,inside) {
  submerged=inside>.99;
  const stop=Math.round(Math.max(0,Math.min(1,position)));
  const away=Math.abs(position-stop);
  voyage.style.setProperty("--clear",Math.max(0,Math.min(1,(.16-away)/.08)).toFixed(3));
  voyage.style.setProperty("--inside",inside.toFixed(3));
  voyage.style.setProperty("--progress",Math.max(0,Math.min(1,position)).toFixed(4));
  legs.forEach((leg,i)=>leg.classList.toggle("next",i===heading));
}
let destination=0;
dock(0);
sequence(voyage,stations,motion,(panel,i)=>{
  dock(i);
  if (steer && !motion.paused) return;
  voyage.style.setProperty("--progress",i);
  reveal(all("& > *",panel));
},(panel,i,offset,approach,exit)=>{
  const next=approach || exit ? i+(exit-approach)*.17 : i+offset;
  if (Math.abs(next-destination)>.0005) heading=next>destination ? 1 : 0;
  destination=next;
  steer?.(next);
});
whenNear(voyage,async()=>{
  const {mountWormhole}=await import("./wormhole.js");
  steer=await mountWormhole($("canvas",voyage),motion,stations.map(b=>b.dataset.color),cruise);
  steer?.(destination);
});

flight(motion);
transitions(motion);

all(".project").forEach(project=>gallery(project,motion,animate,flyIn));
$(".email button").onclick=async()=>{
  const output=$(".email output");
  try {
    await navigator.clipboard.writeText($(".email a").textContent);
    output.textContent="Email copied";
  } catch {
    output.textContent="Select the address to copy it";
  }
  setTimeout(()=>output.textContent="",2400);
};
