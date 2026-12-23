---
name: add-world
description: Add a new background world (location set) to the stickman story catalog, e.g. a snowy mountain, a city street, a jungle, a space station. Use when a story needs a place that isn't in `npx tsx scripts/vocab.ts`.
---

# Add a world

A world is one module in `src/catalog/worlds/<id>.tsx` that implements `WorldModule` (`src/catalog/types.ts`).
After it is registered, validation, the vocabulary, the LLM prompt and rendering pick it up automatically.

## Rules

- **Original designs only.** No copyrighted places or look-alikes (no famous theme-park castles, game levels, film sets).
  Generic places are fine: "a snowy hill with a sled run", "a toy shop".
- Pure SVG drawn from code. No external images or fonts (the Fredoka font is already loaded).
- Deterministic: anything animated is a function of `t` (seconds). Never use `Math.random()`.

## Steps

1. **Copy a template.** Use `src/catalog/worlds/beach.tsx` (simple, no ride) or `park.tsx` (has a coaster `track`).
   Shared helpers are in `src/catalog/worlds/shared.tsx`: `makeSky`, `tod`, `nightAmt`, `Clouds`, `Tree`, `Palm`,
   `Lamp`, `Bunting`, `Stall`, `Vendor` (takes an `outfit`), `Bench`, `Extras` (background walkers).
2. **Lay out the world left to right.** The ground line is `GROUND` (y=880), and the screen is 1920×1080.
   Space locations about 800–1200 px apart, and keep x roughly between -300 and 6500.
   - `locations`: `{ id: { x, label } }`. `label` is what story writers see.
   - `anchors`: named spots `location.thing`, with an optional `y` for things in the air (`sky.*`) or on counters.
     Give every anchor a clear `note`. Add at least one `<location>.front` customer spot, a `*.start` off-screen
     entry, a couple of `sky.*` anchors (high and low; a puppy can `leap` to low ones, y ≈ 640), and a bench anchor.
   - `seats`: `{ x, seatY: GROUND - 58 }` for every bench (`sit` snaps to the nearest one). Draw them with `<Bench>`.
   - `features`: e.g. `['track']` only if you provide `track` (built with `makeTrack` from `src/engine/layout.ts`).
   - `defaultCast`: suggested start anchors per kind (shown in docs).
3. **Draw the layers.** Each takes `{ L, t, n }`, where `L` is the light level for day/dusk/night.
   Use `tod(L, day, dusk, night)` for every color so dusk and night look right.
   - `Sky`: usually `makeSky({...})`.
   - `Far` (parallax 0.3) and `Mid` (0.6): hills, skyline, sea, distant landmarks. These scroll slower, so make them wide.
   - `Ground` (moves with the camera): the floor, stalls, props in the scene, benches, lamps and extras.
   - `Front` (optional): small foreground details drawn over the characters.
4. **Register it** in `src/catalog/index.ts`: import it and add it to the `WORLDS` array.
5. **Check it.**
   ```bash
   npx tsc --noEmit
   npx tsx scripts/vocab.ts <id>             # locations and anchors read well?
   ```
6. **Write a short test story** `stories/<something>-<id>/story.json` with `"world": "<id>"`.
   It should have 3–6 scenes that visit every location, use day, dusk and night, and include a `sit` and a `leap`/`fly` to a sky anchor.
   Validate it and render stills:
   ```bash
   npx tsx scripts/validate.ts stories/<dir>/story.json
   npx tsx scripts/render.ts --story stories/<dir>/story.json --stills-only --scale 0.5 --stills-dir out/<dir>
   ```
   Look at the stills and check:
   - feet are on the ground
   - stalls aren't hiding characters
   - anchors are where the notes say
   - night isn't too dark
   - there are no gaps at the far left or right when the camera follows someone to the edges
7. **Check the older stories still validate** (`npx tsx scripts/validate.ts stories/*/story.json`).
   Then mention the new world in `README.md`'s catalog table.
