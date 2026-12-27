import { stackLayers } from "../data.js";
import { BrandIcon } from "./BrandIcon.jsx";

export default function Stack() {
  return <section id="stack" aria-label="Technology stack" className="chapter sequence">
    <div className="wrap">
      <canvas aria-hidden="true"/>
      <div className="eclipse" aria-hidden="true"><i/></div>
      {stackLayers.map(({word,detail,tools},index)=>
        <article className="layer" key={word} id={word} hidden={index!==0}>
          <h2 aria-label={word}>{[...word].map((letter,i)=>
            <span aria-hidden="true" key={i}>{letter}</span>
          )}</h2>
          <p>{detail}</p>
          {[tools.slice(0, Math.ceil(tools.length/2)),tools.slice(Math.ceil(tools.length/2))].map((row,j)=>
            <ul key={j}>{row.map(({name,icon},i)=>
              <li key={name} style={{"--stagger":i,"--bias":i%2 ? 1 : -1}}>
                <BrandIcon name={icon}/>{name}
              </li>
            )}</ul>
          )}
        </article>
      )}
      <div className="layer-controls" role="group" aria-label="Explore my stack">
        {stackLayers.map(({word},i)=>
          <button key={word} aria-controls={word} aria-pressed={i===0}>0{i+1}&emsp;{word}</button>
        )}
      </div>
    </div>
  </section>;
}
