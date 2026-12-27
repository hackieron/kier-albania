const $ = (selector,root) => root.querySelector(selector);
const all = (selector,root) => Array.from(root.querySelectorAll(selector));
const count = n=>String(n).padStart(2,"0");

export function gallery(project,motion,animate,flyIn) {
  const dialog=$("dialog",project);
  const full=$(".full img",dialog);
  const shots=all(".screen img",project);
  const device=$(".device",project);
  const playback=$(".playback",project);
  const timer=$(".timer",playback);
  let active=0, playing=true, visible=false;

  // The progress ring doubles as the clock. Stop on manual navigation and
  // suspend while off screen, during inspection or in a background tab.
  const clock=timer.animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration:5600});
  clock.pause();
  clock.onfinish=()=>{
    show(active+1);
    sync();
  };
  function sync() {
    const run=playing && visible && !document.hidden && !motion.paused &&
      !dialog.open && !device.matches(":hover,:focus-visible");
    if (run) clock.play();
    else clock.pause();
    playback.classList.toggle("stopped",!playing);
    playback.setAttribute("aria-label",playing?"Pause slideshow":"Play slideshow");
  }
  playback.onclick=()=>{playing=!playing;sync();};
  new IntersectionObserver(([entry])=>{
    visible=entry.intersectionRatio>.65;
    sync();
  },{threshold:[0,.66]}).observe($(".stage",project));
  for(const event of ["pointerenter","pointerleave","focus","blur"]) device.addEventListener(event,sync);
  document.addEventListener("visibilitychange",sync);
  motion.addEventListener("change",sync);
  dialog.addEventListener("close",sync);

  function advance(delta) {
    playing=false;
    sync();
    show(active+delta);
  }
  function show(n) {
    const direction=Math.sign(n-active);
    if (direction) clock.currentTime=0;
    const previous=shots[active];
    const wasPhone=device.classList.contains("mobile");
    active=(n+shots.length)%shots.length;
    const img=shots[active];
    const phone=project.id!=="hris" || img.src.includes("-360");
    const target=dialog.open?full:img;
    const screen=target.parentElement;
    $(".leaving",screen)?.remove();
    if (direction && !motion.paused && (dialog.open || wasPhone===phone)) {
      const ghost=(dialog.open?full:previous).cloneNode();
      ghost.className="leaving";
      ghost.alt="";
      screen.append(ghost);
      const shift=direction*101;
      ghost.animate([{transform:"none"},{transform:`translateX(${-shift}%)`}],
        {duration:500,easing:"cubic-bezier(.65,0,.24,1)"}).onfinish=()=>ghost.remove();
      animate(target,[{transform:`translateX(${shift}%)`},{transform:"none"}],500,"cubic-bezier(.65,0,.24,1)");
    }
    previous.hidden=true;
    img.hidden=false;
    device.classList.toggle("mobile",phone);
    $(".keyboard",device).hidden=phone;
    all(".wing",project).forEach(wing=>{
      wing.hidden=!phone || project.id==="hris";
      if (wing.hidden) return;
      const offset=Number(wing.dataset.step);
      const preview=$("img",wing);
      preview.src=shots[(active+offset+shots.length)%shots.length].src;
      if (direction && !dialog.open) animate(preview,[
        {transform:`translateX(${direction*38}%)`,opacity:.2},
        {transform:"none"},
      ],570);
    });
    all("output",project).forEach(o=>o.textContent=count(active+1)+" / "+count(shots.length));
    if (dialog.open) {
      full.src=img.src;
      full.alt=img.alt;
    } else if (direction) {
      if (wasPhone!==phone) flyIn(device,direction);
      else {
        animate($(".chassis",device),[
          {transform:"none"},
          {transform:`translateZ(-70px) rotateY(${direction*(phone ? 36 : 16)}deg) rotateZ(${direction*3}deg)`,offset:.42},
          {transform:"none"},
        ],680,"ease-in-out");
        if (!phone) animate($(".lid",device),[{transform:"rotateX(0)"},{transform:"rotateX(-18deg)"},{transform:"rotateX(0)"}],640);
      }
    }
  }
  show(0);
  function open(details) {
    const from=device.getBoundingClientRect();
    dialog.showModal();
    sync();
    show(active);
    dialog.classList.toggle("overview",details);
    dialog.scrollTop=0;
    const to=full.getBoundingClientRect();
    const dx=from.left+from.width/2-to.left-to.width/2;
    const dy=from.top+from.height/2-to.top-to.height/2;
    const scale=Math.max(from.width/to.width,from.height/to.height);
    animate(full,[{transform:`translate(${dx}px,${dy}px) scale(${scale})`,opacity:.45},
      {transform:"none",opacity:1}],510);
    $(".close",dialog).focus({preventScroll:true});
  }
  $(".view",project).onclick=()=>open(true);
  $(".enlarge",project).onclick=device.onclick=()=>open(false);
  $(".close",dialog).onclick=()=>dialog.close();
  all("[data-step]",project).forEach(b=>b.onclick=()=>advance(Number(b.dataset.step)));
  project.addEventListener("keydown",e=>{
    if(e.key==="ArrowLeft" || e.key==="ArrowRight"){
      e.preventDefault();
      advance(e.key==="ArrowLeft"?-1:1);
    }
  });
  for (const area of [device,$(".full",dialog)]) {
    let start,dragged=false;
    area.ondragstart=()=>false;
    area.addEventListener("pointerdown",e=>{
      if (!e.isPrimary || e.button!==0) return;
      start=e;
      dragged=false;
      area.setPointerCapture(e.pointerId);
    });
    area.addEventListener("pointermove",e=>{
      if (!start || start.pointerId!==e.pointerId) return;
      const dx=e.clientX-start.clientX;
      if (Math.abs(dx)>12 && Math.abs(dx)>Math.abs(e.clientY-start.clientY)) dragged=true;
      if (dragged && !motion.paused) area.style.translate=Math.max(-42,Math.min(42,dx*.32))+"px";
    });
    area.addEventListener("pointerup",e=>{
      if (!start || start.pointerId!==e.pointerId) return;
      const dx=e.clientX-start.clientX;
      area.style.translate="";
      if (dragged && Math.abs(dx)>36) advance(-Math.sign(dx));
      start=null;
    });
    area.addEventListener("pointercancel",()=>{area.style.translate="";start=null;});
    area.addEventListener("click",e=>{
      if (dragged && e.detail) e.stopImmediatePropagation();
      dragged=false;
    },true);
  }
}
