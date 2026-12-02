# Bridge Church: website

A single-page rebuild of [bridgechurch.app](https://www.bridgechurch.app) with a live 3D valley
behind the page, built with three.js's WebGPU renderer.

The page is a Vite + TypeScript static site. Content comes from small data files and is rendered into
the HTML at build time, so it loads fast, reads well without JavaScript, and search engines see the
service times and events.

## Run it

```bash
npm install
npm run dev        # local dev server with hot reload
npm run build      # production build into dist/
npm run preview    # serve the production build locally
npm run typecheck
```

## Deploy

The live copy is at **https://johnshawler.com/bridge**. It is a preview: it is marked `noindex`, so
search engines leave it alone and it never competes with the church's own site.

How it is served: the built site is committed in `published/`, and a small Cloudflare Worker
(`worker/index.js`) on the routes `johnshawler.com/bridge` and `johnshawler.com/bridge/*` serves those
files from this public GitHub repository, pinned to the commit in `SITE_REF` (`wrangler.jsonc`).
Cloudflare caches each file at the edge, so GitHub is only asked once per file per commit.

To publish a change:

1. `npm run build:published` (builds into `published/` with johnshawler.com/bridge links)
2. Commit and push `published/`.
3. Set `SITE_REF` in `wrangler.jsonc` to that commit's hash and run `npm run deploy`
   (needs `npx wrangler login` once on your machine).

If this branch is squash-merged or deleted, point `SITE_REF` at a commit on `main` that contains
`published/` and deploy again, so the pinned files stay reachable.

`npm run build` makes a normal build in `dist/` for the church's own domain, without `noindex`; any
static host can serve it.

## Editing content

| What | Where |
| --- | --- |
| Address, phone, email, office hours, links (give, watch, forms) | `src/data/site.ts` |
| Upcoming events | `src/data/events.ts` |
| Elders and staff | `src/data/people.ts` |
| Page copy and section order | `index.html` |
| Colours, type, layout | `src/styles.css` (tokens at the top) |
| Times of day and camera angles in the valley | `src/scene/look.ts`, `POSES` in `src/scene/index.ts` |

Events remove themselves once their last date has passed, both at build time and in the visitor's
browser, so the list never goes stale. Any element with a `data-ends="<ISO date>"` attribute does the
same: the Advent series card, the "next step" lines under the three practices, and the Christmas
offering note use it. Times are always shown in Teays Valley time (America/New_York), whatever the
visitor's own time zone. Each dated event has an "Add to calendar" button that downloads an `.ics` file.

## How the 3D valley works

`src/scene/` holds everything three.js. No models or textures are downloaded; everything is generated
from code.

- `land.ts` builds the gorge as a height field, scatters a few thousand trees on it, lays a river and
  drifting mist in the bottom, and stacks six ridge lines into the distance.
- `bridge.ts` builds a steel deck-arch bridge from a few hundred beams. Each beam knows its resting
  place and a delay, so on load the bridge assembles itself: footings and piers first, the two halves
  of the arch climbing toward each other, then the deck closing the gap in the middle, followed by a
  ray of light running along it.
- `sky.ts` draws the sky dome and sun, stars, and lanterns rising out of the valley.
- `look.ts` defines four times of day (dawn, day, golden hour, night) as shared shader uniforms.
- `index.ts` runs the renderer. Sections marked `data-window="<look>"` are transparent; scrolling
  between them moves the sun and the camera, so the page goes from dawn in the hero to a starry night
  at "Connect".

The materials are written in TSL (three.js's shading language), which compiles to WGSL on WebGPU and
to GLSL on the WebGL 2 fallback, so one codebase covers both. The scene loads in its own chunk after
the page is usable, renders only while a valley section is on screen, lowers its resolution and drops
the bloom if frames run slow, and draws a single still frame for visitors who prefer reduced motion.
If neither WebGPU nor WebGL 2 is available, or the GPU is lost, the painted SVG poster and CSS skies
take over.

## Before launch: things to confirm with the church

These came from the current site and could not be verified from it:

- Staff email addresses are assumed to be `@bridgechurch.app` (the old site truncated them).
- The Bridge Kids "Email" button on the old site goes to `t.miller@bridgechurch.app`; this version
  sends it to Daven Wall, listed as Interim Kids Coordinator.
- The Board of Trustees is left out: `/about-us` and `/elders` list different members.
- The old Connect page shows a "Download Bridge Church app" graphic with no link; add store links to
  `src/data/site.ts` if there is an app.
- `og.jpg` (the link preview image) is a render of the hero; regenerate it if the scene changes.
