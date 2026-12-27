import { gsap } from "gsap";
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
},{threshold:.25});
all(".chapter").forEach(s=>entrance.observe(s));

function selector(buttons,update) {
  let active=0;
  function choose(index) {
    active=(index+buttons.length)%buttons.length;
    buttons.forEach((button,i)=>{
      button.setAttribute("aria-pressed",i===active);
      const panel=document.getElementById(button.getAttribute("aria-controls"));
      panel.hidden=i!==active;
      if(!panel.hidden) update(panel,i);
    });
  }
  buttons.forEach((button,i)=>button.onclick=()=>choose(i));
  return delta=>choose(active+delta);
}
selector(all(".project-list button"),panel=>{
  reveal(all(".story > *",panel));
  if(!motion.paused) gsap.fromTo($(".showcase",panel),{x:26,opacity:.15},{x:0,opacity:1,duration:.56});
  if(matchMedia("(max-width:760px)").matches) $("#work").scrollIntoView();
});
const move=selector(all(".chart button"),(panel,i)=>{
  reveal(all("h3,p",panel));
  $(".process-body output").textContent=count(i+1)+" / 06";
});
all("[data-move]").forEach(b=>b.onclick=()=>move(Number(b.dataset.move)));

function gallery(project) {
  const dialog=$("dialog",project);
  const full=$(".full img",dialog);
  const shots=all(".screen img",project);
  const device=$(".device",project);
  let active=0;
  function show(n) {
    active=(n+shots.length)%shots.length;
    const img=shots[active];
    shots.forEach(shot=>shot.hidden=shot!==img);
    const phone=project.id!=="hris" || img.src.includes("-360");
    device.classList.toggle("mobile",phone);
    $(".keyboard",device).hidden=phone;
    all("output",project).forEach(o=>o.textContent=count(active+1)+" / "+count(shots.length));
    if (dialog.open) {
      full.src=img.src;
      full.alt=img.alt;
    }
  }
  show(0);
  function open(details) {
    dialog.showModal();
    show(active);
    dialog.classList.toggle("overview",details);
    dialog.scrollTop=0;
    $(".close",dialog).focus({preventScroll:true});
  }
  $(".view",project).onclick=()=>open(true);
  $(".enlarge",project).onclick=device.onclick=()=>open(false);
  $(".close",dialog).onclick=()=>dialog.close();
  all("[data-step]",project).forEach(b=>b.onclick=()=>{
    show(active+Number(b.dataset.step));
    reveal(dialog.open?full:shots[active]);
  });
  project.addEventListener("keydown",e=>{
    if(e.key==="ArrowLeft" || e.key==="ArrowRight"){
      e.preventDefault();
      show(active+(e.key==="ArrowLeft"?-1:1));
    }
  });
  for(const area of [device,$(".full",dialog)]) {
    let start;
    area.addEventListener("touchstart",e=>start=e.touches[0],{passive:true});
    area.addEventListener("touchend",e=>{
      if(!start || e.touches.length) return;
      const dx=e.changedTouches[0].clientX-start.clientX;
      if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-start.clientY)){
        e.preventDefault();
        show(active+Math.sign(-dx));
      }
    });
  }
}
all(".project").forEach(gallery);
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
