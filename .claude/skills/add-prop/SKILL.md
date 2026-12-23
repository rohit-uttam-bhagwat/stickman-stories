---
name: add-prop
description: Add a new prop (an item characters can buy, hold, give, throw, ride or watch float away, e.g. a toy, a sled, a football, a paper plane) to the stickman story catalog. Use when a story needs an object not listed in `npx tsx scripts/vocab.ts`.
---

# Add a prop

A prop is one module in `src/catalog/props/<kind>.tsx` that implements `EntityModule` with `category: 'prop'`
and `rig: 'none'`. Props usually provide their own `evaluate` (how they move) and `Draw`.

## Rules

- Generic, unbranded objects only. No logos, trademarked toy designs or recognisable product look-alikes.
- Deterministic animation (a function of time). No `Math.random()`.

## Pick the closest template

| Behaviour | Template |
|---|---|
| Held in a hand; can fly onto someone (slapstick) | `src/catalog/props/icecream.tsx` (`attach`, `splat`, `hide`) |
| Floats on a string, blown by `wind`, can be tied to a collar, float away, drift, be caught | `src/catalog/props/floater.tsx`: add another `makeFloater({...})` config, like `balloon` and `kite` |
| A vehicle or ride that carries characters along a world path | `src/catalog/props/cart.tsx` (needs a world with `features: ['track']`) |

## Module checklist

- `actions`: what the prop itself can do, with `help` lines. Common ones are `attach` (`attach: true`, goes to `target`),
  `hide`, and movement (`move: true`).
  - Characters' `buy` / `give` / `tie` actions move props automatically. Don't add those to the prop.
- `attachPointFor(parentKind, action)`: which point on the holder it goes to (`handF`, `handB`, `collar`, `mouth`, `head`).
- `points`: attachment points the prop offers to riders, for example `seat1`, `seat2`. Also set `localPoint`.
- `evaluate(ctx)`: set `f.x`, `f.y`, `f.rot`, `f.visible`, `f.extra` (any drawing state).
  - `ctx.att` is the active attachment.
  - `ctx.ev.point(id, name, t)` gives another entity's point.
  - `ctx.seg` / `ctx.tl` give the current action and the time into it.
  - `ctx.ev.windAt(t)` gives the wind strength.
- `Draw`: draw at the origin. Set `drawsInWorld: true` only if you need world coordinates (strings, ropes).
- `z`: 8–9 draws in front of characters, below 6 draws behind them.
- `requires`: world features it needs (e.g. `['track']`). The validator rejects stories in worlds without them.
- If a world should sell it, add an anchor like `<stall>.rack` in that world and draw the item there.

## Steps

1. Write the module and add it to `ENTITIES` in `src/catalog/index.ts`. Run `npx tsc --noEmit`.
2. Test story `stories/<kind>-test/story.json`: someone buys or holds it, walks with it, gives it to someone,
   and uses each of its actions. Validate it and render stills
   (`npx tsx scripts/render.ts --story ... --stills-only --scale 0.5 --stills-dir out/<kind>`).
3. Check in the stills:
   - it sits in the hand while walking
   - handoffs move smoothly
   - it draws in front of or behind the right characters
   - it looks right at dusk and night
4. If it should make a sound, set `sfx` on its actions. Sounds live in `music/generate.ts` (`sfx`), and the ids are in `src/engine/schema.ts`.
5. Re-validate all stories. Add the prop to the README catalog table.
