import Stack from "./Stack.jsx";
import { profile, stats, experience, workflow } from "../data.js";
import { work } from "./projects.js";

const number = n => String(n).padStart(2, "0");
const links = ["Home", "Work", "About", "Experience", "Stack", "Process"];
const paths = {
  arrow: "M4 12H20M13 5L20 12L13 19",
  expand: "M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15",
  locate: "M12 1V6M12 18V23M1 12H6M18 12H23M20 12A8 8 0 1 0 4 12A8 8 0 1 0 20 12M11 12H13",
  close: "M5 5L19 19M19 5L5 19",
  copy: "M9 9H20V21H9ZM5 15H3V3H14V5",
};

function Icon({ name = "arrow", turn = 0 }) {
  return <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path transform={`rotate(${turn} 12 12)`} d={paths[name]} /></svg>;
}
function Star() {
  return <svg className="star" aria-hidden="true" viewBox="0 0 32 32" fill="currentColor">
    <path d="M16 0Q17 14 32 16Q17 18 16 32Q15 18 0 16Q15 14 16 0"/>
  </svg>;
}
function External({ href, children }) {
  return <a className="link" href={href} target="_blank" rel="noreferrer">{children}<Icon turn={-45}/></a>;
}
function Header() {
  return <header><div className="wrap bar">
    <a className="brand" href="#home" aria-label="Kier Russel Albania home">
      <img loading="lazy" src="/src/cosmos/art/orbit.svg" width="54" height="44" alt=""/>KRA
    </a>
    <nav id="navigation" aria-label="Main">
      {links.map(link => <a key={link} href={"#" + link.toLowerCase()}>{link}</a>)}
    </nav>
    <div className="tools">
      <button id="sound" aria-pressed="false" aria-label="Sound">
        <span className="wave" aria-hidden="true"><i/><i/><i/><i/><i/></span>
        <span>Sound off</span>
      </button>
      <a className="pill ghost" href="#contact">Get in touch <Icon turn={-45}/></a>
      <button className="round menu" aria-controls="navigation" aria-expanded="false" aria-label="Menu"><i/><i/></button>
    </div>
  </div></header>;
}

function Hero() {
  const surname = profile.name.split(" ").at(-1);
  return <section id="home">
    <div className="sky" aria-hidden="true"/>
    <div className="system">
      <div className="halo"/>
      <div className="globe"><canvas aria-hidden="true"/></div>
      <div className="sun" aria-hidden="true"><i/><i/><i/><i/></div>
      <button id="ignite" aria-label="Trigger a supernova"><span>Ignite a star <Star/></span></button>
    </div>
    <svg className="asterism" viewBox="0 0 190 125" aria-hidden="true">
      <path d="M10 115L56 74L95 80L123 19L178 61" fill="none" stroke="currentColor" strokeWidth=".85"/>
      {[[10,115],[56,74],[95,80],[123,19],[178,61]].map(([x,y]) =>
        <path key={x} transform={`translate(${x} ${y})`} fill="white" d="M-8 0Q0 -1 0 -10Q1 -1 8 0Q1 1 0 10Q-1 1 -8 0"/>)}
    </svg>
    <div className="wrap welcome">
      <div className="intro" data-enter="">
        <p className="label"><Star/>{profile.role}</p>
        <h1><span>{profile.name.slice(0, -surname.length-1)}</span> <em>{surname}<Star/></em></h1>
        <p className="lede">{profile.intro}</p>
        <div className="actions"><a className="pill" href="#work">Explore work <Icon turn={90}/></a>
          <External href={profile.github}>GitHub</External></div>
      </div>
    </div>
    <div className="wrap baseline">
      <a href="#work" className="scroll label"><i/>Scroll to explore</a>
      <button id="motion" aria-label="Pause motion" title="Pause motion"><Star/><i/></button>
      <span><Icon name="locate"/>{profile.location}<b>•</b><time>GMT+8</time></span>
    </div>
  </section>;
}

function Controls({ count, expand = false }) {
  return <div className="controls">
    <button className="round" data-step="-1" aria-label="Previous screenshot"><Icon turn={180}/></button>
    <output aria-live={expand?"off":"polite"}>01 / {number(count)}</output>
    <button className="round" data-step="1" aria-label="Next screenshot"><Icon/></button>
    {expand && <button className="round playback" aria-label="Pause slideshow">
      <svg aria-hidden="true" viewBox="0 0 32 32" width="34" height="34">
        <circle cx="16" cy="16" r="14" stroke="currentColor" opacity=".25" fill="none"/>
        <circle className="timer" cx="16" cy="16" r="14" pathLength="1" fill="none" transform="rotate(-90 16 16)"/>
        <path className="pause" d="M13 11v10m6-10v10" stroke="currentColor" strokeWidth="2.5"/>
        <path className="play" d="M13 10l9 6-9 6Z" fill="currentColor"/>
      </svg>
    </button>}
    {expand && <button className="round enlarge" aria-label="Expand screenshot"><Icon name="expand"/></button>}
  </div>;
}

function Project({ project, index }) {
  const { id, shots, title, tech, url, summary, kind, status, description, highlights } = project;
  return <article id={id} className="project" hidden={index !== 0}>
    <div className="story">
      <p className="label"><Star/>{number(index+1)} / {number(work.length)}&emsp;{kind}</p>
      <h3>{title}</h3>
      <p className="lede">{summary}</p>
      <ul className="tags">{tech.slice(0,4).map(t => <li key={t}>{t}</li>)}</ul>
      <div className="actions">
        <button className="pill view">View project <Icon turn={-45}/></button>
        {url && <External href={url}>GitHub</External>}
      </div>
    </div>
    <div className="showcase">
      <div className="stage">
        <div className="device-orbit" aria-hidden="true"><i/><i/></div>
        {[-1,1].map(d=><button key={d} className="wing" data-step={d} aria-label={d===1?"Preview next screen":"Preview previous screen"}><img alt=""/></button>)}
        <button className={id === "hris" ? "device" : "device mobile"} aria-label={`Open ${title} screenshot gallery`}>
          <span className="chassis">
            <span className="lid">
              <span className="case-back" aria-hidden="true">
                <span className="lenses"><i/><i/><i/></span>
                <img src="/src/cosmos/art/orbit.svg" alt="" loading="lazy"/>
              </span>
              <span className="rail left"/><span className="rail right"/>
              <span className="screen">
                <span className="display">
                  {shots.map(({src,alt}, i) => <img loading="lazy" src={src} key={src} alt={alt} hidden={i !== 0}/>)}
                </span>
              </span>
            </span>
            <span className="keyboard" hidden={id!=="hris"}/>
          </span>
        </button>
      </div>
      <Controls count={shots.length} expand/>
    </div>
    <dialog aria-label={title + " gallery"}>
      <div className="viewer">
        <div className="viewer-top"><strong>{title}</strong><button className="round close" aria-label="Close gallery"><Icon name="close"/></button></div>
        <div className="full"><img alt=""/></div>
        <Controls count={shots.length}/>
        <div className="details">
          <p className="label">{kind} · {status}</p>
          <p>{description}</p>
          <ul>{highlights.map(point => <li key={point}>{point}</li>)}</ul>
          <div className="tags">{tech.join("  ·  ")}</div>
          {url && <External href={url}>View on GitHub</External>}
        </div>
      </div>
    </dialog>
  </article>;
}

function Work() {
  return <section id="work" className="chapter sequence"><div className="wrap">
    <h2>Selected <em>work<Star/></em></h2>
    <div className="project-list" role="group" aria-label="Choose project">
      {work.map(({id,title}, i) =>
        <button key={id} aria-pressed={i===0} aria-controls={id}><small>{number(i+1)}</small>{title}</button>)}
    </div>
    {work.map((p, i) => <Project project={p} index={i} key={p.id}/>)}
  </div></section>;
}

function About() {
  const [current] = experience;
  const orbit = [
    ["Now", current.role, `at ${current.short}`],
    ["Base", profile.location, profile.timezone],
    ["Off the clock", "Building mobile apps", "with React Native and Expo"],
  ];
  return <section id="about" className="chapter"><div className="wrap">
    <h2>About <em>me</em></h2>
    <div className="bio">
      <div>
        <p>I’m Kier, a full stack developer based in the Philippines. At the National Center for Mental Health, I build the software behind leave requests, approvals and payroll.</p>
        <a className="pill" href="#experience">Follow my journey <Icon turn={90}/></a>
      </div>
      <div className="portrait">
        <div className="orbits" aria-hidden="true"><i/><i/></div>
        <div className="figure" aria-hidden="true">
          <img loading="lazy" src="/src/cosmos/art/traveller.webp" alt=""/>
          <canvas/>
        </div>
        <ul>{orbit.map(([label, value, note]) => <li key={label}>
          <span className="label"><Star/>{label}</span><strong>{value}</strong><small>{note}</small>
        </li>)}</ul>
      </div>
      <dl>{stats.map(s => <div key={s.label}><dt>{s.value}</dt><dd>{s.label}</dd></div>)}</dl>
    </div>
  </div></section>;
}

// Oldest job first, so the wormhole always leads towards the present.
const journey = experience.toReversed();

function Experience() {
  return <section id="experience" className="chapter sequence"><div className="wrap">
    <div className="voyage" aria-hidden="true">
      {journey.map(({short}, i) => <img loading="lazy" key={short} hidden={i !== 0} alt=""
        src={`/src/cosmos/art/station-${i+1}.webp`}/>)}
      <canvas/>
    </div>
    <h2>Work <em>experience</em></h2>
    <div className="log">
      {journey.map((job, i) => <article className="post" key={job.short} id={job.short.toLowerCase()} hidden={i !== 0}>
        <p className="label"><Star/>Station {number(i+1)} / {job.short}</p>
        <h3>{job.role}</h3>
        <p className="lede">{job.company}<time>{job.dates}</time></p>
        <ul>{job.points.map(point => <li key={point}>{point}</li>)}</ul>
        <p className="kit">{job.tech.map(t => t.replaceAll(" ", "\u00a0")).join("\u00a0· ")}</p>
      </article>)}
    </div>
    <div className="transit" aria-hidden="true">
      {journey.map(({short, company}) => <p key={short}><span className="label"><Star/>Next station</span><strong>{company}</strong></p>)}
    </div>
    <div className="route-map" role="group" aria-label="Choose a station">
      <i aria-hidden="true"/>
      {journey.map((job, i) => <button key={job.short} data-color={job.accent}
        aria-pressed={i === 0} aria-controls={job.short.toLowerCase()}><Star/><span>{job.short}<small>{job.dates}</small></span></button>)}
    </div>
  </div></section>;
}

function Process() {
  // The first station is at ten o'clock. One sixth of a revolution per step.
  const stations = workflow.steps.map((_,i) => {
    const angle = (i - 2) * Math.PI / 3;
    return {left: (50 + 46*Math.cos(angle)) + "%", top: (50 + 44*Math.sin(angle)) + "%"};
  });
  return <section id="process" className="chapter sequence"><div className="wrap">
    <h2>My <em>process</em></h2>
    <div className="process-body">
      <div>
        <p className="lede">{workflow.summary}</p>
        <div aria-live="polite">
          {workflow.steps.map((step,i)=><div key={step.title} className="step" hidden={i!==0} id={step.name}>
            <p className="label"><Star/>{step.model} / {step.name}</p>
            <h3>{step.title}</h3>
            <p>{step.detail}</p>
            <ul className="specs">{step.specs.map(spec=><li key={spec}>{spec}</li>)}</ul>
          </div>)}
        </div>
        <div className="controls">
          <button className="round" data-move="-1" aria-label="Previous step"><Icon turn={180}/></button>
          <output>01 / 06</output>
          <button className="round" data-move="1" aria-label="Next step"><Icon/></button>
        </div>
      </div>
      <div className="chart" role="group" aria-label="Choose a step">
        <div className="agent" aria-hidden="true">
          {workflow.steps.map((step,i)=><img loading="lazy" key={step.name} hidden={i!==0}
            alt="" src={`/src/cosmos/art/${step.name}.webp`}/>)}
          <canvas/>
        </div>
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="46"/>
          <circle className="route" cx="50" cy="50" r="46" pathLength="6" transform="rotate(-120 50 50)"/>
          <g className="beacon"><circle cx="96" cy="50" r=".8"/></g>
        </svg>
        {workflow.steps.map((step,i)=><button key={step.name} style={stations[i]} data-gear={step.gear} data-color={step.accent}
          aria-pressed={i===0} aria-controls={step.name}><Star/><span>{step.title}</span></button>)}
      </div>
    </div>
  </div></section>;
}

function Contact() {
  return <section id="contact" className="chapter"><div className="wrap">
    <div>
      <button className="nova" aria-label="Explode a star"><Star/></button>
      <h2>Get in <em>touch</em></h2>
      <div className="email">
        <a className="link" href={"mailto:"+profile.email}>{profile.email}<Icon turn={-45}/></a>
        <button className="round" aria-label="Copy email"><Icon name="copy"/></button>
        <output/>
      </div>
    </div>
    <footer>
      <a className="link" href={profile.phoneHref}>{profile.phone}</a>
      <External href={profile.github}>GitHub</External>
      <External href={profile.linkedin}>LinkedIn</External>
      <a href="#home" className="link">Back to top <Icon turn={-90}/></a>
    </footer>
  </div></section>;
}

export default function Portfolio() {
  return (<>
    <canvas id="space" aria-hidden="true"/>
    <a className="skip" href="#work">Skip to work</a>
    <Header/>
    <main><Hero/><Work/><About/><Experience/><Stack/><Process/><Contact/></main>
    <canvas id="dust" aria-hidden="true"/>
    <canvas id="comet" aria-hidden="true"/>
  </>);
}
