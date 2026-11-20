# Thai Fusion: website

A single-page rebuild of thaifusionwv.com with a live three.js hero.

## Run it

```bash
npm install
npm run dev      # local dev server with hot reload
npm run build    # production build into dist/
npm run preview  # serve the production build locally
```

## Deploy

The site runs on Cloudflare Workers (static assets) at https://thai-fusion.johnshawler.com.
`wrangler.jsonc` holds the Worker name and the custom domain.

```bash
npx wrangler login   # once per machine
npm run deploy       # builds, uploads dist/ and attaches the domain
```

`dist/` is plain static files, so any other static host works too. Paths are relative,
so it also works in a subfolder.

## Editing content

| What | Where |
| --- | --- |
| Menu items, prices, descriptions | `src/data/menu.ts` |
| Hours, phone, address, email | `src/data/site.ts` |
| Page copy and section order | `index.html` |
| Colours, type, layout | `src/styles.css` (tokens at the top) |
| Photos | `public/images/` (`name.webp` plus a small `name-sm.webp` thumbnail) |

The menu, hours table and search-engine data (JSON-LD) are generated from the data
files at build time by `src/render.ts`, so one edit updates the page, the "open now"
status and what Google reads.

## How the 3D scene works

`src/scene/` holds everything three.js:

- `textures.ts` paints every surface (rice, nori, salmon, lime…) on a 2D canvas at runtime.
- `food.ts` builds the models from primitives and bent vertices. No model or texture files are downloaded.
- `index.ts` runs one fixed canvas behind the page. The hero, team quote and reservation
  sections are transparent "stages"; the same pieces rearrange themselves for each one,
  travel with the scroll and lean away from the cursor.

The scene loads in its own chunk after the page is usable, pauses when no stage is on
screen, renders a still frame for visitors who prefer reduced motion, and falls back to
the hero photo if WebGL is unavailable.
