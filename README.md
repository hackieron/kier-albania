# Kier Russel Albania

[Portfolio](https://hackieron.github.io/kier-albania/) · Web and mobile development in the Philippines.

## Development

Use Node.js 24 and run `npm ci`, then `npm run dev`. Run `npm run lint` and `npm run build` before pushing. Serve the production output with `npm run preview`. GitHub Actions builds and deploys `dist/` to GitHub Pages on pushes to main.

The HTML is prerendered with React. Edit the profile, work experience, tools and mobile projects in `src/data.js`. The HRIS demo, project order and summaries live in `src/cosmos/projects.js`. All screenshots are local and displayed at their original proportions. HRIS uses synthetic demo records.

## Scene

Blender builds the planet, rings and moons. To regenerate the included mesh file, use Blender 4.3 and run `blender -b -t 4 -P scripts/make-cosmos.py`. Three.js animates the mesh and its ice particles. A static render covers motion preferences and WebGL fallback. Audio starts only when the visitor switches it on.

Try the planet, project galleries, workflow stars and the star above the contact link. The galleries support touch, left and right arrow keys, and Escape. Test at phone and desktop widths with both normal and reduced motion.

## Motion and controls

Work, Stack and Process share the native scroll controller in `sequence.js`. Each section has a sticky frame and an extra scroll distance in `motion.css`. The buttons jump to the same stops as scrolling. Reduced motion and short landscape viewports keep direct navigation without the extra scroll distance.

- **Work** uses CSS 3D transforms for the hinge, phone body and preview deck. Drag, swipe, tap a side phone, pause the timer or open the full viewer. Manual changes stop the slideshow.
- **Stack** uses a canvas starfield, kinetic type and the tools in `stackLayers`. Brand marks come from Simple Icons (CC0). REST, Sanctum and Reverb use the glyphs from the original portfolio.
- **Process** gives each workflow step a tool, accent colour and an orbital position. `crew.js` assembles the articulated Three.js suit. Its stills in `src/cosmos/art` are named after the agents and are used when WebGL or motion is unavailable.
