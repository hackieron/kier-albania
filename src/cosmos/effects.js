// Original soundscape. Only start the audio graph on an explicit opt-in.
export function soundscape(button) {
  let audio, master, enabled = false;
  function note(frequency, level, duration, delay=0) {
    if (!enabled || document.hidden) return;
    const osc = audio.createOscillator(), envelope = audio.createGain();
    const at = audio.currentTime+delay;
    osc.frequency.value = frequency;
    envelope.gain.setValueAtTime(0,at);
    envelope.gain.linearRampToValueAtTime(level,at + Math.min(.6,duration/6));
    envelope.gain.exponentialRampToValueAtTime(.0001,at+duration);
    osc.connect(envelope).connect(master);
    osc.start(at);
    osc.stop(at+duration);
  }
  function swell() {
    note(110,.062,12);
    note(164.81,.038,11,.75);
    note(247,.025,9,1.85);
    note(329.63,.012,8,3);
    note(330.1,.012,8,3);
  }
  function volume() {
    master?.gain.setTargetAtTime(enabled && !document.hidden ? .72 : 0,audio.currentTime,.08);
  }
  let loop;
  button.addEventListener("click",async()=>{
    if (!audio) {
      audio = new AudioContext();
      master = audio.createGain();
      master.connect(audio.destination);
      document.addEventListener("visibilitychange",volume);
    }
    await audio.resume();
    enabled = !enabled;
    volume();
    clearInterval(loop);
    if (enabled) { swell(); loop=setInterval(swell,10500); }
    button.setAttribute("aria-pressed", String(enabled));
    button.lastElementChild.textContent = enabled ? "Sound on" : "Sound off";
  });
  document.addEventListener("click",event=>{
    if (event.target.closest("a,button,summary")) note(659,.038,.5);
  });
  return ()=>[82.41,220,415.3,493.88,987.77].forEach((f,i)=>note(f,.08/(i+1),4,i*.14));
}

// Short-lived trails. Don't run a permanent animation loop while idle.
export function stardust(canvas,motion) {
  const ctx=canvas.getContext("2d");
  const particles=[];
  let frame=0, last=0;
  const colors=["#ffecff","#cba2ff","#87caff","#ffe2c0"];
  function size() {
    const ratio = Math.min(1.5,devicePixelRatio);
    canvas.width=innerWidth*ratio;
    canvas.height=innerHeight*ratio;
    ctx.scale(ratio,ratio);
    ctx.globalCompositeOperation="lighter";
  }
  size();
  window.addEventListener("resize",size);
  function animate(t) {
    ctx.clearRect(0,0,innerWidth,innerHeight);
    for (let i=particles.length-1;i>=0;i--) {
      const p=particles[i];
      const age=Math.max(0,(t-p.start)/p.life);
      if (age>=1 || motion.paused) { particles.splice(i,1);continue; }
      const d=p.speed*(1-(1-age)**4);
      const x=p.x+d*p.dx, y=p.y+d*p.dy+age*age*p.gravity;
      ctx.globalAlpha=(1-age)**2;
      ctx.fillStyle=p.color;
      const r=p.r*(1-age*.6);
      ctx.fillRect(x-r,y-r,r*2,r*2);
      if(i%5===0) {
        ctx.fillRect(x-3*r,y-.45,6*r,.9);
        ctx.fillRect(x-.45,y-3*r,.9,6*r);
      }
      if (p.gravity===0 && age<.45) {
        ctx.globalAlpha*=.32*(1-age*2);
        ctx.strokeStyle=p.color;
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-d*.14*p.dx,y-d*.14*p.dy);ctx.stroke();
      }
    }
    frame=particles.length ? requestAnimationFrame(animate):0;
  }
  function burst(x,y,big=true) {
    if (motion.paused || particles.length>1100) return;
    if (big) {
      const wave = document.createElement("div");
      wave.className="shockwave";
      wave.style.left=x+"px";
      wave.style.top=y+"px";
      document.body.append(wave);
      const expansion=wave.animate([{scale:.08,opacity:0},{scale:.24,opacity:.9,offset:.1},{scale:1.5,opacity:0}],
        {duration:1400,easing:"cubic-bezier(.13,.55,.2,1)"});
      expansion.onfinish=()=>wave.remove();
    }
    for (let i=0;i<(big ? 440:4);i++) {
      const a=Math.random()*Math.PI*2;
      particles.push({x,y,dx:Math.cos(a),dy:Math.sin(a),speed:big ? Math.pow(Math.random(),2)*innerWidth*.56:Math.random()*24,
        life:(big?1600:370)*(1+Math.random()),gravity:big?0:44,r:Math.random()*1.55+.4,
        color:colors[i%4],start:performance.now()});
    }
    if (!frame) frame=requestAnimationFrame(animate);
  }
  window.addEventListener("pointermove",e=>{
    if(e.pointerType!=="mouse" || e.timeStamp-last<22 || e.target.closest("dialog")) return;
    last=e.timeStamp;
    burst(e.clientX,e.clientY,false);
  });
  return burst;
}
