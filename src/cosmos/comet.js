// The mouse pointer: a comet whose nucleus is the exact hotspot. The tail
// follows the path of the mouse and drifts on a faint wind, so it keeps its
// shape while the mouse rests. Its colour moves slowly through the palette.
const PALETTE=[[190,120,255],[104,112,255],[52,176,255],[60,236,200],[255,178,92],[255,92,170]];
const STEPS=96, LIFE=.9, WIND=[46,-36];

function shade(t) {
  const at=(t%1+1)%1*PALETTE.length, i=Math.floor(at), k=at-i, s=k*k*(3-2*k);
  return PALETTE[i].map((v,c)=>Math.round(v+(PALETTE[(i+1)%PALETTE.length][c]-v)*s));
}
// One soft, pre-tinted dot per colour step. Stamping them avoids per-frame gradients.
function dot(t) {
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=48;
  const ctx=canvas.getContext("2d");
  const glow=ctx.createRadialGradient(24,24,0,24,24,24);
  const rgb=shade(t).join();
  glow.addColorStop(0,`rgba(${rgb},1)`);
  glow.addColorStop(.3,`rgba(${rgb},.5)`);
  glow.addColorStop(1,`rgba(${rgb},0)`);
  ctx.fillStyle=glow;
  ctx.fillRect(0,0,48,48);
  return canvas;
}

export function comet(canvas,motion) {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const ctx=canvas.getContext("2d");
  const root=document.documentElement;
  const dots=Array.from({length:STEPS},(_,i)=>dot(i/STEPS));
  const tint=t=>dots[Math.floor((t%1+1)%1*STEPS)];
  let trail=[], sparks=[], x=0, y=0, time=0, last=0, frame=0, shown=false;
  let grow=0, press=0, hot=false, late=0, off=false, carry=0;

  function size() {
    const ratio=Math.min(2,devicePixelRatio);
    canvas.width=innerWidth*ratio;
    canvas.height=innerHeight*ratio;
    ctx.scale(ratio,ratio);
    ctx.globalCompositeOperation="lighter";
  }
  size();
  window.addEventListener("resize",size);

  function stamp(px,py,r,alpha,color) {
    ctx.globalAlpha=Math.min(1,alpha);
    ctx.drawImage(tint(color),px-r,py-r,r*2,r*2);
  }
  // Catmull-Rom between the recorded points keeps fast curves round.
  const curve=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);

  function draw(now) {
    frame=requestAnimationFrame(draw);
    const real=last ? (now-last)/1000 : 0;
    last=now;
    // A pointer that lags is worse than a plain one. Hand it back if frames stay slow.
    late=real>.07 ? late+1 : Math.max(0,late-.25);
    if (late>14) { off=true; hide(); return; }
    const dt=Math.min(real,.05);
    time+=dt;
    ctx.clearRect(0,0,innerWidth,innerHeight);
    trail=trail.filter(p=>time-p.born<LIFE);
    trail.push({x,y,born:time});
    grow+=((hot ? 1 : 0)-grow)*(1-Math.exp(-dt*12));
    press*=Math.exp(-dt*7);
    const color=time/14;
    const path=trail.map(p=>[p.x+WIND[0]*(time-p.born),p.y+WIND[1]*(time-p.born),(time-p.born)/LIFE]);
    let length=0;
    for (let i=1;i<path.length;i++) length+=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);
    const gap=Math.max(1.6,length/300);
    let ahead=0;
    for (let i=path.length-1;i>0;i--) {
      const b=path[i], c=path[i-1], a=path[i+1] ?? b, d=path[i-2] ?? c;
      const span=Math.hypot(c[0]-b[0],c[1]-b[1]);
      for (;ahead<span;ahead+=gap) {
        const t=ahead/span, age=b[2]+(c[2]-b[2])*t, fade=1-age;
        const px=curve(a[0],b[0],c[0],d[0],t), py=curve(a[1],b[1],c[1],d[1],t);
        // The hue at each point trails the head's, so the tail is a moving gradient.
        const hue=color-age*.34;
        const r=2.5+12*fade**1.5;
        stamp(px,py,r,gap/r*.8*fade**1.3,hue);
        stamp(px,py,r*.36,gap/r*.75*fade**2,hue+.04);
      }
      ahead-=span;
    }
    // Ice shed by the nucleus
    carry+=Math.min(3,length*.012+dt*5);
    for (;carry>1;carry--) {
      if (sparks.length<70) sparks.push({x,y,born:time,life:.5+Math.random()*.8,hue:color,r:.8+Math.random()*1.5,
        dx:WIND[0]*.8+(Math.random()-.5)*64,dy:WIND[1]*.8+(Math.random()-.5)*64});
    }
    sparks=sparks.filter(s=>time-s.born<s.life);
    for (const s of sparks) {
      const age=time-s.born, fade=1-age/s.life;
      stamp(s.x+s.dx*age,s.y+s.dy*age+18*age*age,s.r*2.4,fade*fade,s.hue);
    }
    const pulse=1+.07*Math.sin(time*3.4);
    stamp(x,y,(21+9*grow+16*press)*pulse,.75,color);
    stamp(x,y,(8+3*grow)*pulse,.95,color+.05);
    if (grow>.02) {
      ctx.globalAlpha=.85*grow;
      ctx.strokeStyle=`rgb(${shade(color)})`;
      ctx.lineWidth=1.3;
      ctx.beginPath();
      ctx.arc(x,y,9+6*grow+9*press,0,Math.PI*2);
      ctx.stroke();
    }
    ctx.globalAlpha=1;
    ctx.fillStyle="#fff";
    ctx.beginPath();
    ctx.arc(x,y,2.7+.5*grow,0,Math.PI*2);
    ctx.fill();
  }
  function hide() {
    cancelAnimationFrame(frame);
    shown=false;
    trail=[];
    sparks=[];
    root.classList.remove("comet");
    ctx.clearRect(0,0,innerWidth,innerHeight);
  }
  window.addEventListener("pointermove",event=>{
    // Dialogs sit in the top layer, above any canvas, so they keep the system pointer.
    if (event.pointerType!=="mouse" || motion.paused || off || event.target.closest?.("dialog")) {
      if (shown) hide();
      return;
    }
    if (shown) {
      // The last one is the position that draw() records itself.
      for (const e of (event.getCoalescedEvents?.() ?? []).slice(0,-1)) trail.push({x:e.clientX,y:e.clientY,born:time});
    }
    x=event.clientX;
    y=event.clientY;
    hot=Boolean(event.target.closest?.("a,button"));
    if (shown) return;
    shown=true;
    last=0;
    root.classList.add("comet");
    frame=requestAnimationFrame(draw);
  },{passive:true});
  window.addEventListener("pointerdown",event=>{
    if (event.pointerType==="mouse") press=1;
    else if (shown) hide();
  });
  root.addEventListener("pointerleave",()=>{if (shown) hide();});
  // A click can open the gallery without another mouse move.
  document.addEventListener("click",()=>{if (shown && document.querySelector("dialog[open]")) hide();});
  document.addEventListener("visibilitychange",()=>{if (shown && document.hidden) hide();});
  motion.addEventListener("change",()=>{if (shown && motion.paused) hide();});
}
