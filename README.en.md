# MATERIA — The Art of Surface

[Português](README.md) · [Live exhibition](https://viniciuslgreco.github.io/materia/)

![Câmara de Incidência opening with the glass sculpture](docs/media/prologo.webp)

**Câmara de Incidência**, or Chamber of Incidence, is an interactive digital exhibition. A procedural ribbon with an asymmetric opening gives the viewer a point of reference as light passes through glass, spreads over metal, or catches the facets of obsidian.

| Chapter | Interaction |
|---|---|
| Glass | Move the light and follow the reference strip through the fold. |
| Alloy | Move from polished to satin and watch the reflection spread. |
| Obsidian | Change the angle of grazing light to reveal edges and facets. |
| Flux | Twist the ribbon and restore its original outline. |

[Glass](docs/media/glass.webp) · [Alloy](docs/media/alloy.webp) · [Obsidian](docs/media/obsidian.webp) · [Flux](docs/media/flux.webp) · [Emulated mobile view](docs/media/mobile-flux.webp) · [Demo](docs/media/demo.webm)

## Art direction and creative development

Editorial typography and a graphite, ivory and copper palette frame a sculpture built with Three.js. One WebGL 2 canvas shares its camera, lighting and reflection environment across chapters. Chapter transitions cut between materials and move the camera around the opening. Rendering runs on demand, with a lighter starting profile on narrow or high-DPR screens.

The exhibition provides native navigation, visible focus, keyboard and touch controls, reduced motion and static posters. Astro delivers the content as HTML. The 3D module loads when the visitor opens the scene. Hosting serves static assets.

## Run locally

Use Node.js 26 and npm, the environment used for release checks.

```sh
npm ci
npm run dev
npm test
npm run check
npm run build
npm run preview
```

For the subdirectory release check, run `npx playwright install firefox webkit`, make Microsoft Edge available, then run `npm run build:pages` and `npm run test:release`. The runner serves the build on loopback and records its results locally.

[Design system](DESIGN.md) · [Architecture](ARCHITECTURE.md) · [Storyboard](STORYBOARD.md) · [Case study](docs/CASE-STUDY.md) · [Accessibility](docs/ACCESSIBILITY.md) · [GitHub Pages preparation](docs/PUBLISHING.md)

Version **1.0.0**, released under the [MIT License](LICENSE).
