---
name: add-character
description: Add a new character kind (a person variant, an animal, a robot, etc.) to the stickman story catalog so stories can cast it. Use when a story needs someone who isn't listed in `npx tsx scripts/vocab.ts`.
---

# Add a character

A character is one module in `src/catalog/characters/<kind>.tsx` that implements `EntityModule` with
`category: 'character'`. Register it and it can be cast in any story.

## Rules

- **Original characters only.** Don't recreate or "rename" copyrighted characters: no mouse/duck mascots,
  superhero-team members, plumber heroes and so on. Original archetypes are fine: a caped kid, a clumsy robot,
  a grandma, a kitten, a parrot. A distinctive silhouette, color and one quirk make a character memorable.
- If a person variant is enough, prefer **outfits** (`hat`, `hatColor`, `cape`, `mask`, `emblem` on the cast entry)
  over a new kind.

## Pick the shortest route

| Need | Do this |
|---|---|
| Another person (different size, default outfit) | Add one line using `makePerson(kind, label, scale, description, defaultOutfit)` in `src/catalog/characters/stickman.tsx`. Example: `export const grandpa = makePerson('grandpa', 'Grandpa', 1, 'Kind old stickman with a cap', { hat: 'cap', hatColor: '#6c757d' })`. |
| A new four-legged animal | Copy `src/catalog/characters/puppy.tsx`. Set `rig: 'quadruped'` (it can then `leap` to air anchors), reuse `PET_ACTIONS` from `src/catalog/actions.ts`, and write a new `Draw` (add the figure to `src/components/Characters.tsx`). |
| Something with a new body plan (bird, robot on wheels) | Copy the puppy module. Write `pose` (returns your own pose object), `localPoint` (where attachment points are in local coordinates) and `Draw`. Use `rig: 'none'` and write `evaluate` if it doesn't walk on the ground. |

## Module checklist (`src/catalog/types.ts` has the contract)

- `kind`: snake_case, unique. `label` and `description`: one line, written for story writers and LLMs.
- `actions`: start from `PERSON_ACTIONS` / `PET_ACTIONS` and add your own. Each one needs:
  - `help`: one line, mentioning `to` / `target` / `item` when it uses them
  - optionally `dur`, `sfx`, `face`
  - `move: true` if it moves under its own power (this ends any ride or hold)
  - `attach: true` if it attaches to `target`
  - Move actions (`walk`, `run`, `hop_walk`, `jump`, `jump_over`, `leap`, `hop_out`, `fly`) and `sit` are handled by the engine (`src/engine/evaluate.ts`). Everything else comes through your `pose()`.
- `points`: attachment points others can use (`collar`, `mouth`, `handB`, `head`, `lap`, ...), with matching `localPoint`.
- `attachPointFor(parentKind, action)`: where this character attaches when it rides, is held or sits on a lap.
- `scale`, `speeds`, `z` (people ≈ 6.0–6.1, puppy 6.2; higher draws in front), `groundY` if its origin isn't its feet.
- `pose(ctx)`: return `{ pose, dy }`, where `dy` lifts or lowers it so feet touch the ground for stationary poses.
- `Draw({ f, t, night, color, outfit })`: draw at the origin, facing right. The renderer applies position, facing, scale and rotation.
  Read `f.face` for expressions (see `StickFace` in `src/components/Characters.tsx`).

## Steps

1. Write the module (or the one-line `makePerson`) and register it in `ENTITIES` in `src/catalog/index.ts`.
2. Run `npx tsc --noEmit` and `npx tsx scripts/vocab.ts`. Check its actions read well.
3. Write a test story `stories/<kind>-test/story.json` that uses every new action plus walking, being next to the hero,
   a hug or held, `sit` on a bench, and a face/emote change. Validate it, then render stills:
   `npx tsx scripts/render.ts --story stories/<kind>-test/story.json --stills-only --scale 0.5 --stills-dir out/<kind>`.
4. Look at the stills: feet on the ground, faces readable at 0.5 scale, attachment points in the right place,
   and it looks good next to the existing cast (size and line width match: 7–8 px strokes, `#1d1d24` ink).
5. Re-validate all stories. Add the kind to the README catalog table.
