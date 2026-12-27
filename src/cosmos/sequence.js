// Native scroll determines the current stop. CSS sticky contains the stage
// and the extra space below it sets the physical distance between stops.
export function sequence(section, buttons, motion, activate, scrub) {
  const frame = section.querySelector(".wrap");
  const panels = buttons.map(b => document.getElementById(b.getAttribute("aria-controls")));
  const last = panels.length - 1;
  let index = 0;
  let travel = 0;

  function select(next) {
    if (next === index) return;
    const direction = Math.sign(next - index);
    const restoreFocus = panels[index].contains(document.activeElement);
    index = next;
    buttons.forEach((button,i) => {
      button.setAttribute("aria-pressed",i === index);
      panels[i].hidden = i !== index;
    });
    if (restoreFocus) buttons[index].focus({preventScroll:true});
    activate(panels[index],index,direction);
  }

  function update() {
    if (motion.paused) return;
    const {top,height} = section.getBoundingClientRect();
    if (!travel && (top>innerHeight || top+height<0)) return;
    const position = travel ? -top * last / travel : index;
    if (travel) {
      // A little hysteresis keeps trackpad jitter from replaying an entrance
      // each time it crosses the halfway point.
      if (Math.abs(position-index) > .54) select(Math.round(Math.max(0, Math.min(last,position))));
    }
    if (top > innerHeight || top+height < 0) return;
    // Keep moving as the stage comes into and leaves the viewport.
    const approach = Math.max(0,top/innerHeight);
    const exit = Math.max(0,(-top-travel)/innerHeight);
    const offset = travel ? Math.max(-.5,Math.min(.5,position-index)) : .5*(exit-approach);
    scrub(panels[index],index,offset,approach,exit);
  }

  function jump(next) {
    next = (next+panels.length)%panels.length;
    if (travel) {
      const start = scrollY+section.getBoundingClientRect().top;
      // A direct choice skips intervening stops, even for distant stars.
      window.scrollTo({top:start+travel*next/last,behavior:"instant"});
    }
    select(next);
    update();
  }
  buttons.forEach((button,i)=>button.onclick=()=>jump(i));
  function measure() {
    travel = Math.max(0,section.offsetHeight-frame.offsetHeight);
    update();
  }
  const resize = new ResizeObserver(measure);
  resize.observe(section);
  resize.observe(frame);
  motion.addEventListener("change",measure);
  window.addEventListener("scroll",update,{passive:true});
  measure();
  return delta=>jump(index+delta);
}
