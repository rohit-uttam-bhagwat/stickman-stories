# Stickman Stories

Wordless stickman story videos, made entirely from code. A `story.json` file goes in, and an MP4
with music and sound effects comes out. No video AI model is involved.

```
story.json ──► validate ──► music (synthesized from the story) ──► Remotion render ──► MP4
   ▲
   └── written by Claude, by a free LLM (scripts/generate-story.ts), or by hand
```

## Render on GitHub (no local setup)

- **Push** a new or changed `stories/<name>/story.json` to `main`. The **Render story** workflow renders it.
- Or go to **Actions → Render story → Run workflow** and do one of these:
  - pick a `story` path, or
  - paste a whole story into `story_json`, or
  - type a one-line `idea` for an LLM to write the story (optionally pick a `world`). This needs a `GROQ_API_KEY`,
    `GEMINI_API_KEY` or `OPENROUTER_API_KEY` repository secret.
  - Tick `stills_only` for a quick preview without the full video.
- Download the **video** artifact from the run page. It holds the MP4, preview stills and the story used.

## Run locally

```bash
npm ci
npm run validate -- stories/pip-runaway-balloon/story.json
npm run render -- --story stories/pip-runaway-balloon/story.json        # -> out/pip-runaway-balloon.mp4
npm run stills -- --story stories/pip-runaway-balloon/story.json        # one still per scene
npm run studio                                                          # live preview + scrubbing
npx tsx scripts/vocab.ts                                                # what stories may use (all worlds)
npx tsx scripts/vocab.ts beach                                          # ...for one world
```

## Writing a story

A story is a cast plus a list of scenes. Each scene has a location, time of day, duration, music mood,
camera and timed **beats**:

```json
{ "at": 4.6, "who": "pip", "do": "bump", "target": "hero" }
{ "at": 4.8, "who": "icecream", "do": "splat", "target": "hero.head" }
{ "at": 5.3, "who": "hero", "face": "surprised", "emote": "!" }
{ "at": 5.6, "sfx": "wah_wah" }
```

- `npx tsx scripts/vocab.ts` prints every allowed action, location, anchor, face, emote, effect, sound and mood.
- `prompts/story.md` has the storytelling guidelines, used by the LLM generator. They're also useful for people.
- Complete examples: `stories/pip-runaway-balloon/story.json` (park, 72 s) and `stories/pip-and-the-kite/story.json` (beach, 43 s).
- Set `"world"` at the top of a story (default `park`). People can wear outfits:
  `"outfit": { "hat": "sunhat", "cape": "#e63946", "mask": "#1d3557", "emblem": "star" }`.

## The catalog (characters, props, worlds)

Everything a story can use is a plug-in module registered in `src/catalog/index.ts`. Validation, the vocabulary,
the LLM prompt and rendering all read from that registry, so a new module works in stories as soon as it is registered.

| Kind | Modules | Where |
|---|---|---|
| Characters | `stickman`, `kid` (both take outfits), `puppy` | `src/catalog/characters/` |
| Props | `balloon`, `kite`, `icecream`, `cart` (needs a world with a track) | `src/catalog/props/` |
| Worlds | `park` (gate, stalls, lawn, roller coaster, plaza), `beach` (boardwalk, kite stall, snack shack, sand, dunes, pier) | `src/catalog/worlds/` |

To add more, ask Claude Code to use the project skills in `.claude/skills/`: **add-world**, **add-character** and
**add-prop**. Each one copies the closest template, registers the module, writes a test story and checks rendered stills.
Use original designs only: no copyrighted characters, places or look-alikes.

## Project layout

| Path | What it is |
|---|---|
| `src/catalog/` | Plug-in characters, props and worlds (`types.ts` is the contract, `index.ts` the registry) |
| `src/engine/schema.ts` | The story contract (Zod schema + semantic checks against the catalog) |
| `src/engine/story.ts` | Turns a story into a global timeline (segments, attachments, faces, fx, sfx, camera) |
| `src/engine/evaluate.ts` | Generic evaluator: moves, sits, attachments; delegates poses to catalog modules |
| `src/engine/rigs.ts` | Stickman and puppy rigs + pose library |
| `src/engine/layout.ts` | Screen constants and `makeTrack` for ride paths |
| `src/components/*` | Shared drawing: character figures, prop figures, effects |
| `music/` | Soundtrack: a recurring melody rearranged per mood, plus synthesized sound effects |
| `scripts/` | `validate`, `render`, `vocab`, `generate-story` |
| `.github/workflows/render.yml` | The render pipeline |

## Notes

- Everything is drawn from original designs. Keep it that way: no copyrighted characters or look-alikes.
- Remotion is free for individuals and small teams. Companies with more than 3 people need a
  [company license](https://www.remotion.dev/license).
- `scripts/generate-story.ts` targets the public Groq, Gemini and OpenRouter APIs but hasn't been tested with real keys yet.
