# Kier Russel Albania

[Portfolio](https://hackieron.github.io/kier-albania/) · Web and mobile development in the Philippines.

## Development

Use Node.js 24 and run `npm ci`, then `npm run dev`. Run `npm run lint` and `npm run build` before pushing. Serve the production output with `npm run preview`. GitHub Actions builds and deploys `dist/` to GitHub Pages on pushes to main.

The HTML is prerendered with React. Edit the profile, work experience, stack and mobile projects in `src/data.js`. The HRIS demo, project order and summaries live in `src/cosmos/projects.js`. All screenshots are local and displayed at their original proportions. HRIS uses synthetic demo records.

## Scene

Blender builds the planet, rings and moons. To regenerate the included mesh file, use Blender 4.3 and run `blender -b -t 4 -P scripts/make-cosmos.py`. Three.js animates the mesh and its ice particles.

`scripts/make-wormhole.py` builds the traveller, both space stations, the wormhole and the keyframed flight, with ambient occlusion baked into vertex colours. It also runs without the Blender app: `pip install bpy`, then `python scripts/make-wormhole.py`. Compress the two files afterwards with the commands at the top of the script. Each job in `experience` needs its own station, flight leg and `station-N.webp` still.

A static render covers motion preferences and WebGL fallback. Audio starts only when the visitor switches it on.

Try the planet, project galleries, workflow steps and the star beside “Get in touch”. The galleries support touch, left and right arrow keys, and Escape. Test at phone and desktop widths with both normal and reduced motion.

## Motion and controls

`space.js` draws the live sky behind the whole page: endless dust, stars at three depths and a globular cluster that starts as a faint smudge and fills the view by the end of the page. Scroll distance drives the fall. With reduced motion it is a single still frame. `comet.js` replaces the mouse pointer with a comet whose tail shifts through the palette. Touch screens, reduced motion, slow devices and the gallery dialog keep the system pointer.

The page has one grid, one accent colour and five text sizes, all set as variables at the top of `style.css`. Keep text off the scenes: each section has one framed scene (`.frame`), and only the scenes carry colour. Bodoni is reserved for the surname.

Work, Experience, Stack and Process share the native scroll controller in `sequence.js`. Each section has a sticky frame and an extra scroll distance in `motion.css`. The buttons jump to the same stops as scrolling. Reduced motion and short landscape viewports keep direct navigation without the extra scroll distance.

- **Work** uses CSS 3D transforms for the hinge, phone body and preview deck. Drag, swipe, tap a side phone, pause the timer or open the full viewer. Manual changes stop the slideshow.
- **About** shows the traveller from `portrait.js`. The suit follows the pointer, waves, and dives towards the next section as you scroll. The joints are posed in `traveller.js`.
- **Experience** keeps its scene in a frame that opens to the full screen inside the wormhole. It flies the traveller from one space station to the next through a wormhole (`wormhole.js`). Jobs run oldest to newest. Scrolling scrubs the Blender camera clip and the station buttons play the whole flight. Phones too short for the full job log don't pin the section.
- **Stack** uses a framed canvas starfield, kinetic type and the tools in `stackLayers`. Brand marks come from Simple Icons (CC0). REST, Sanctum and Reverb use the glyphs from the original portfolio.
- **Process** gives each workflow step a tool, an accent colour and a stop on the ring. `crew.js` assembles the articulated Three.js suit. Its stills in `src/cosmos/art` are named after the agents and are used when WebGL or motion is unavailable.
