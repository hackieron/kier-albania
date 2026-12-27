# Kier Russel Albania

[Portfolio](https://hackieron.github.io/kier-albania/) · Web and mobile development in the Philippines.

## Development

Use Node.js 24 and run `npm ci`, then `npm run dev`. Run `npm run lint` and `npm run build` before pushing. Serve the production output with `npm run preview`. GitHub Actions builds and deploys `dist/` to GitHub Pages on pushes to main.

The HTML is prerendered with React. Edit the profile, work experience, tools and mobile projects in `src/data.js`. The HRIS demo, project order and summaries live in `src/cosmos/projects.js`. All screenshots are local and displayed at their original proportions. HRIS uses synthetic demo records.

## Scene

Blender builds the planet, rings and moons. To regenerate the included mesh file, use Blender 4.3 and run `blender -b -t 4 -P scripts/make-cosmos.py`. Three.js animates the mesh and its ice particles. A static render covers motion preferences and WebGL fallback. Audio starts only when the visitor switches it on.

Try the planet, project galleries, workflow stars and the star above the contact link. The galleries support touch, left and right arrow keys, and Escape. Test at phone and desktop widths with both normal and reduced motion.
