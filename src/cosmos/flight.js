import { gsap } from "gsap";
import { sequence } from "./sequence.js";

// A scroll-controlled camera moving along the Z axis. Sample a short exposure
// behind each point to turn pinpricks into streaks as the camera accelerates.
function starfield(canvas,motion) {
  const ctx=canvas.getContext("2d");
  const stars=Array.from({length:850},()=>({
    x:Math.random()-.5,y:Math.random()-.5,z:Math.random(),size:.35+Math.random()*.86,
  }));
  let target=0,position=0,visible=false,frame,previous=0,drift=0;
  new ResizeObserver(()=>{
    canvas.width=canvas.clientWidth;
    canvas.height=canvas.clientHeight;
    render(0);
  }).observe(canvas);
  function render(speed) {
    const {width:w,height:h}=canvas;
    ctx.clearRect(0,0,w,h);
    ctx.strokeStyle="#ebeaff";
    const travel=position+drift;
    for(const p of stars) {
      const z=p.z-travel-Math.floor(p.z-travel);
      if (z<.02) continue;
      const x=p.x*w/z, y=p.y*h/z;
      if (Math.abs(x)>w/2 || Math.abs(y)>h/2) continue;
      const trail=z/Math.max(.01,z+speed+.002);
      ctx.globalAlpha=Math.min(1,(1-z)*1.4)*p.size;
      ctx.lineWidth=p.size*(1.4-z);
      ctx.beginPath();
      ctx.moveTo(w/2+x,h/2+y);
      ctx.lineTo(w/2+x*trail,h/2+y*trail);
      ctx.stroke();
    }
  }
  function tick(t) {
    const dt=previous ? Math.min((t-previous)/1000,.07) : 0;
    previous=t;
    drift+=dt*.024;
    const diff=target-position;
    position+=diff*(1-Math.exp(-dt*7.5));
    render(Math.min(.21,Math.max(-.09,diff*.66)));
    frame=requestAnimationFrame(tick);
  }
  function resume() {
    cancelAnimationFrame(frame);
    previous=0;
    if (visible && !motion.paused && !document.hidden) frame=requestAnimationFrame(tick);
    else render(0);
  }
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    resume();
  }).observe(canvas);
  document.addEventListener("visibilitychange",resume);
  motion.addEventListener("change",resume);
  return value=>target=value;
}

export function flight(motion) {
  const stack=document.getElementById("stack");
  const steer=starfield(stack.querySelector("canvas"),motion);
  const buttons=[...stack.querySelectorAll("button")];
  sequence(stack,buttons,motion,(panel,i,direction)=>{
    if (motion.paused) return;
    const from={scale:.3,opacity:0,rotationX:direction*85,yPercent:direction*70};
    const chars=panel.querySelectorAll("h2 span");
    gsap.fromTo(chars, {...from,textShadow:"0 0.08em #ad91fc,0 0.16em #4e64c999,0 0.24em #325bc14d"},
      {yPercent:0,rotationX:0,opacity:1,scale:1,textShadow:"0 0 transparent,0 0 transparent,0 0 transparent",
        ease:"power3.out",duration:.75,stagger:.034,overwrite:true,clearProps:"all"});
    gsap.fromTo(panel.querySelectorAll("li"),{opacity:0,scale:.1,rotationY:130*direction},
      {opacity:1,scale:1,rotationY:0,ease:"back.out(1.6)",duration:.75,stagger:.046,overwrite:true,clearProps:"transform,opacity"});
  },(panel,i,offset,approach,exit)=>{
    const progress=i+offset;
    steer(progress*.84);
    stack.style.setProperty("--angle",progress*140+"deg");
    stack.style.setProperty("--zoom",1+offset*.24-approach*.64+exit*1.1);
    panel.style.setProperty("--parallax",offset*55+"px");
  });
}

// A closer pass over the planet and a word-by-word light sweep in the bio.
export function transitions(motion) {
  const home=document.querySelector("#home");
  const intro=document.querySelector(".intro");
  const system=document.querySelector(".system");
  const bio=document.querySelector(".bio p");
  const words=bio.innerText.split(" ").map(word=>{
    const span=document.createElement("span");
    span.textContent=word+" ";
    return span;
  });
  bio.replaceChildren(...words);
  let lit=0;
  function scrub() {
    const zoom=motion.paused ? 0 : Math.min(1,scrollY/home.offsetHeight);
    system.style.scale=1+zoom*.52;
    system.style.translate=zoom*9+"% "+zoom*28+"%";
    intro.style.opacity=Math.max(0,1-zoom*1.65);
    const line=bio.getBoundingClientRect();
    const amount=motion.paused ? 1 : (.89*innerHeight-line.top)/(.12*innerHeight+line.height);
    const next=Math.min(words.length,Math.max(0,Math.ceil(amount*words.length)));
    if (next!==lit) {
      words.forEach((word,i)=>word.classList.toggle("lit",i<next));
      lit=next;
    }
  }
  window.addEventListener("scroll",scrub,{passive:true});
  motion.addEventListener("change",scrub);
  window.addEventListener("resize",scrub);
  scrub();
  const observer=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries) {
      if (!isIntersecting || motion.paused) continue;
      observer.unobserve(target);
      gsap.fromTo(target.children,{y:38,opacity:0,rotateX:-40},
        {y:0,opacity:1,rotateX:0,duration:.62,stagger:.075,ease:"power3.out",clearProps:"opacity,transform"});
    }
  },{rootMargin:"0px 0px -6%"});
  document.querySelectorAll(".bio dl,.portrait ul").forEach(el=>observer.observe(el));
}
