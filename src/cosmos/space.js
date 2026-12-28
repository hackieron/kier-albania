// The sky behind every section. Scrolling falls towards a globular cluster:
// a faint smudge at the top of the page that fills the view by the end.
const FOCUS = `
  uniform vec2 aspect,focus;
  uniform float time,travel,scale,rush,ratio;`;

const starVertex = `#version 300 es
  precision highp float;
  ${FOCUS}
  layout(location=0) in vec4 star;
  layout(location=1) in vec2 trait;
  uniform float streak;
  out vec4 tint;
  void main() {
    // Most stars are so remote that they barely move. A few pass close by.
    float rate=star.w<.72 ? .09 : star.w<.95 ? .3 : 1.;
    float z=fract(star.z-travel*rate);
    float tail=streak*float(gl_VertexID%2)*rush*rate;
    vec2 p=star.xy*aspect*1.15/(z+tail+.0001);
    gl_Position=vec4(focus+p/aspect,0.,1.);
    float close=1.-z;
    float light=smoothstep(0.,.22,close)*smoothstep(.02,.14,z);
    float twinkle=.72+.28*sin(time*(.6+trait.y*1.7)+trait.y*80.);
    gl_PointSize=ratio*(1.1+pow(trait.y,9.)*2.2+close*rate);
    vec3 color=trait.x<.55 ? mix(vec3(.62,.72,1.),vec3(.95,.94,1.),trait.x*1.8)
      : mix(vec3(.88,.76,1.),vec3(1.,.8,.62),(trait.x-.55)*2.2);
    tint=vec4(color,light*twinkle*(.3+.55*trait.y)*(streak>0. ? .5*(1.-float(gl_VertexID%2)) : 1.));
  }`;

const clusterVertex = `#version 300 es
  precision highp float;
  ${FOCUS}
  layout(location=0) in vec4 star;
  layout(location=1) in vec2 trait;
  out vec4 tint;
  void main() {
    float a=time*.006+scale*.5, c=cos(a), s=sin(a);
    vec3 p=vec3(star.x*c-star.z*s,star.y,star.x*s+star.z*c);
    float depth=1.-p.z*scale*.75;
    gl_Position=vec4(focus+p.xy*scale/max(depth,.05)/aspect,0.,1.);
    float giant=step(.965,trait.y);
    float twinkle=.75+.25*sin(time*(.5+trait.x*2.)+trait.y*90.);
    gl_PointSize=ratio*(1.+trait.y*.8+giant*1.5+smoothstep(.15,1.3,scale)*1.1/max(depth,.3));
    vec3 color=giant>.5 ? mix(vec3(1.,.72,.5),vec3(1.,.86,.72),trait.x)
      : mix(vec3(.6,.7,1.),vec3(.98,.93,1.),trait.x);
    // Unresolved from afar, so thin out each star until the cluster opens up.
    tint=vec4(color,smoothstep(.06,.4,depth)*twinkle*mix(.018,.6,pow(smoothstep(.03,1.1,scale),.8))*(.45+.55*trait.y+giant*.5));
  }`;

const pointFragment = `#version 300 es
  precision mediump float;
  uniform highp float streak;
  in vec4 tint;
  out vec4 color;
  void main() {
    float d=streak>0. ? 1. : max(0.,1.-2.*length(gl_PointCoord-.5));
    color=vec4(tint.rgb*tint.a*min(1.,d*1.7),1.);
  }`;

const dustVertex = `#version 300 es
  void main() {
    gl_Position=vec4(vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.,0.,1.);
  }`;

// Three copies of the dust zoom in turn, each fading out before it repeats.
// The fall has no visible end.
const dustFragment = `#version 300 es
  precision highp float;
  ${FOCUS}
  uniform vec2 size;
  uniform sampler2D dust;
  out vec4 color;
  void main() {
    vec2 screen=gl_FragCoord.xy/size*2.-1.;
    vec2 p=(screen-focus)*aspect;
    vec2 cloud=vec2(0.);
    for (int i=0;i<3;i++) {
      float phase=travel*.11+float(i)/3.;
      float cycle=floor(phase), t=phase-cycle;
      vec2 shift=fract(vec2(.37,.71)*(cycle*3.+float(i))+.13);
      cloud+=texture(dust,p*.42*exp2(-t*2.2)+shift).rg*pow(sin(t*3.14159),2.)*.667;
    }
    float gas=smoothstep(.4,.78,cloud.x), lane=smoothstep(.35,.7,cloud.y);
    vec3 sky=vec3(.02,.02,.031);
    sky+=mix(vec3(.05,.09,.27),vec3(.21,.09,.33),lane)*gas*.1;
    float r=length(p)/scale;
    sky+=.22*vec3(.58,.5,.92)*(.4*exp(-r*r*46.)+.13*exp(-r*5.2))*mix(1.,.42,smoothstep(.1,1.4,scale))*(.75+.5*cloud.x);
    // A little noise hides banding in the dark gradients.
    sky+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
    color=vec4(sky,1.);
  }`;

// Seamless fractal noise, painted once into a small texture.
function dustPixels(size) {
  const pixels=new Uint8Array(size*size*4).fill(255);
  for (let channel=0;channel<2;channel++) {
    const total=new Float32Array(size*size);
    for (let cells=4,weight=.5;cells<=64;cells*=2,weight/=2) {
      const grid=Float32Array.from({length:cells*cells},Math.random);
      for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
        const u=x/size*cells, v=y/size*cells;
        const i=Math.floor(u), j=Math.floor(v);
        const a=u-i, b=v-j, s=a*a*(3-2*a), t=b*b*(3-2*b);
        const at=(m,n)=>grid[n%cells*cells+m%cells];
        total[y*size+x]+=weight*((at(i,j)*(1-s)+at(i+1,j)*s)*(1-t)+(at(i,j+1)*(1-s)+at(i+1,j+1)*s)*t);
      }
    }
    total.forEach((value,i)=>pixels[i*4+channel]=value*255);
  }
  return pixels;
}

function fieldStars(count) {
  const data=[];
  for (let i=0;i<count;i++) {
    const star=[Math.random()*2-1,Math.random()*2-1,Math.random(),i/count,Math.random(),Math.random()];
    // Doubled, so that the same buffer draws points and streaks.
    data.push(...star,...star);
  }
  return new Float32Array(data);
}

// A Plummer sphere: the usual model for the density of a globular cluster.
function clusterStars(count) {
  const data=[];
  while (data.length<count*6) {
    const r=.15/Math.sqrt(Math.random()**(-2/3)-1);
    if (r>1.5) continue;
    const z=Math.random()*2-1, a=Math.random()*Math.PI*2, flat=Math.sqrt(1-z*z)*r;
    data.push(Math.cos(a)*flat,Math.sin(a)*flat,z*r,0,Math.random(),Math.random());
  }
  return new Float32Array(data);
}

// covered() reports when something opaque hides the sky.
export function mountSpace(canvas,motion,covered) {
  const gl=canvas.getContext("webgl2",{alpha:false,antialias:false,depth:false,powerPreference:"low-power"});
  if (!gl) return;
  const small=matchMedia("(max-width: 760px)").matches;
  const FIELD=small ? 500 : 1100, CLUSTER=small ? 2400 : 5200;
  const field=fieldStars(FIELD), cluster=clusterStars(CLUSTER), pixels=dustPixels(256);
  let dust, stars, globe, fieldArray, clusterArray;

  function program(vertex,fragment) {
    const handle=gl.createProgram();
    for (const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      gl.attachShader(handle,shader);
    }
    gl.linkProgram(handle);
    if (!gl.getProgramParameter(handle,gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(handle));
    const uniforms={};
    for (let i=0;i<gl.getProgramParameter(handle,gl.ACTIVE_UNIFORMS);i++) {
      const {name}=gl.getActiveUniform(handle,i);
      uniforms[name]=gl.getUniformLocation(handle,name);
    }
    return {handle,uniforms};
  }
  function points(data) {
    const array=gl.createVertexArray();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0,4,gl.FLOAT,false,24,0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1,2,gl.FLOAT,false,24,16);
    return array;
  }
  function setup() {
    dust=program(dustVertex,dustFragment);
    stars=program(starVertex,pointFragment);
    globe=program(clusterVertex,pointFragment);
    fieldArray=points(field);
    clusterArray=points(cluster);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.blendFunc(gl.ONE,gl.ONE);
  }

  let time=0, fall=0, position=scrollY, progress=0, rush=0, px=0, py=0, x=0, y=0;
  let last, frame, slow=0, resolution=1;
  const depth=()=>Math.max(0,Math.min(1,position/Math.max(1,document.documentElement.scrollHeight-innerHeight)));

  function bind({handle,uniforms}) {
    gl.useProgram(handle);
    const {width:w,height:h}=canvas;
    gl.uniform2f(uniforms.aspect,Math.max(1,w/h),Math.max(1,h/w));
    // Look down into the fall: the vanishing point sinks as the speed rises.
    gl.uniform2f(uniforms.focus,.06-x*.035,(w<h ? .34 : -.2)-y*.035-Math.max(-.16,Math.min(.16,rush*.8)));
    gl.uniform1f(uniforms.time,time);
    gl.uniform1f(uniforms.travel,fall);
    gl.uniform1f(uniforms.scale,.075*(2.3/.075)**progress);
    gl.uniform1f(uniforms.rush,rush);
    gl.uniform1f(uniforms.ratio,canvas.height/Math.max(1,canvas.clientHeight));
    return uniforms;
  }
  function render() {
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
    const {size}=bind(dust);
    gl.uniform2f(size,canvas.width,canvas.height);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.BLEND);
    bind(globe);
    gl.bindVertexArray(clusterArray);
    gl.drawArrays(gl.POINTS,0,CLUSTER);
    const {streak}=bind(stars);
    gl.bindVertexArray(fieldArray);
    gl.uniform1f(streak,0);
    gl.drawArrays(gl.POINTS,0,FIELD*2);
    if (Math.abs(rush)>.002) {
      gl.uniform1f(streak,1);
      // Only the nearest layers move fast enough to leave a trail.
      const first=Math.floor(FIELD*.72)*2;
      gl.drawArrays(gl.LINES,first,FIELD*2-first);
    }
  }
  function size() {
    const ratio=Math.min(devicePixelRatio,1.5)*resolution;
    canvas.width=Math.max(1,Math.round(canvas.clientWidth*ratio));
    canvas.height=Math.max(1,Math.round(canvas.clientHeight*ratio));
  }
  function tick(now) {
    frame=requestAnimationFrame(tick);
    const dt=last ? Math.min((now-last)/1000,.07) : 0;
    last=now;
    const before=position;
    position+=(scrollY-position)*(1-Math.exp(-dt*6));
    const moved=(position-before)/innerHeight;
    // One screen of scrolling is a fixed distance. A slow drift never stops.
    fall+=moved*.2+dt*.007;
    time+=dt;
    progress=depth();
    rush+=((dt ? moved/dt*.05 : 0)-rush)*(1-Math.exp(-dt*9));
    rush=Math.max(-.2,Math.min(.3,rush));
    x+=(px-x)*(1-Math.exp(-dt*2.5));
    y+=(py-y)*(1-Math.exp(-dt*2.5));
    if (covered()) return;
    slow=dt>.045 ? slow+1 : Math.max(0,slow-1);
    if (slow>8 && resolution>.5) {
      resolution*=.75;
      slow=0;
      size();
    }
    render();
  }
  function refresh() {
    cancelAnimationFrame(frame);
    last=null;
    if (gl.isContextLost()) return;
    if (motion.paused) {
      rush=0;
      render();
    } else if (!document.hidden) frame=requestAnimationFrame(tick);
  }
  // The page must carry on without its sky.
  try { setup(); } catch { canvas.hidden=true; return; }
  position=scrollY;
  progress=depth();
  window.addEventListener("pointermove",event=>{
    px=event.clientX/innerWidth*2-1;
    py=1-event.clientY/innerHeight*2;
  },{passive:true});
  new ResizeObserver(()=>{size();render();refresh();}).observe(canvas);
  document.addEventListener("visibilitychange",refresh);
  motion.addEventListener("change",refresh);
  canvas.addEventListener("webglcontextlost",event=>{event.preventDefault();cancelAnimationFrame(frame);canvas.hidden=true;});
  canvas.addEventListener("webglcontextrestored",()=>{setup();canvas.hidden=false;refresh();});
}
