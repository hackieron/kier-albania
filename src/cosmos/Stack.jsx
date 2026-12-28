import { stackLayers } from "../data.js";
import { BrandIcon } from "./BrandIcon.jsx";

export default function Stack() {
  return <section id="stack" className="chapter split sequence"><div className="wrap">
    <h2>Stack</h2>
    <div className="picker layer-controls" role="group" aria-label="Explore my stack">
      {stackLayers.map(({word},i)=>
        <button key={word} aria-controls={word} aria-pressed={i===0}>{word}</button>
      )}
    </div>
    <div className="warp frame" aria-hidden="true"><canvas/><div className="eclipse"/></div>
    {stackLayers.map(({word,detail,tools},index)=>
      <article className="layer" key={word} id={word} hidden={index!==0}>
        <div className="story">
          <h3 className="unseen">{word}</h3>
          <p>{detail}</p>
          <ul>{tools.map(({name,icon})=><li key={name}><BrandIcon name={icon}/>{name}</li>)}</ul>
        </div>
        <p className="word" aria-hidden="true">{[...word].map((letter,i)=><span key={i}>{letter}</span>)}</p>
      </article>
    )}
  </div></section>;
}
