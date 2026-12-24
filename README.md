# Stickman Stories

Wordless stickman story videos, made entirely from code. A `story.json` file goes in, and an MP4
with music and sound effects comes out. No video AI model is involved.

```
story.json ──► validate ──► music (synthesized from the story) ──► Remotion render ──► MP4
   ▲
   └── written by Claude, by any LLM chat (prompts/llm-story-prompt.md), by a free LLM API
       (scripts/generate-story.ts), or by hand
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
- `prompts/llm-story-prompt.md` is a ready-to-paste prompt for **any** LLM chat. See below.
- Complete examples: `stories/pip-runaway-balloon/story.json` (park, 72 s) and `stories/pip-and-the-kite/story.json` (beach, 43 s).
- Set `"world"` at the top of a story (default `park`). People can wear outfits:
  `"outfit": { "hat": "sunhat", "cape": "#3fa7d6", "mask": "#ffd166", "emblem": "star" }`.

## Write a story with any LLM (copy-paste template)

[`prompts/llm-story-prompt.md`](prompts/llm-story-prompt.md) is one self-contained prompt that works in ChatGPT, Gemini, Claude, Llama and similar chats. It contains:

- a **REQUEST** block to fill in: idea, long or Short, world, cast, must-haves, linked long video, and whether to write the manifest entry
- the channel bible: Pip, Dot / Super Dot and Bo, plus the originality and made-for-kids rules
- the storytelling guide, the Shorts rules, and the engine rules and pitfalls
- the JSON schema and the **full vocabulary** for every world: locations, anchors, actions per kind, faces, emotes, fx, sfx and moods
- a complete long example, a Short example and two manifest examples
- a self-check list and a strict output format

How to use it:

1. Copy the prompt below its line into an LLM chat and fill in REQUEST.
2. Save the first JSON block it returns as `stories/<slug>/story.json`.
3. Run `npm run validate -- stories/<slug>/story.json`. If it fails, paste the errors back to the LLM and ask for the full corrected JSON.
4. Optionally save the second JSON block as `channel/videos/<ID>.json`, then run `npx tsx scripts/channel-build.ts --check`.
5. Push the story to render it on GitHub, or run `npm run stills` / `npm run render` locally.

The vocabulary part is generated from the catalog, so **regenerate the prompt after adding a world, prop or character**:

```bash
npm run llm-prompt
```

## YouTube channel packages

`channel/` is the manifest for the channel: `channel.json` holds the channel-wide settings (made-for-kids flag,
category, base tags, description footer, playlists), and `channel/videos/<id>.json` holds one entry per video:
`L01`… for long videos and `S01`… for Shorts. Each entry has its story, title, description lead, tags, playlists,
thumbnail moment and, for a Short, the long video it funnels to.

```bash
npx tsx scripts/channel-build.ts --check          # lint every entry (YouTube limits, made-for-kids rules, Shorts rules)
npx tsx scripts/channel-build.ts --only L03,S03   # build two packages
npx tsx scripts/channel-build.ts                  # build everything
```

Each package lands in `out/channel/<id>/`: `video.mp4`, `thumbnail.png` (1280×720; Shorts get `cover.png`),
`metadata.json` (YouTube Data API `snippet` + `status` fields), `description.txt` and `report.json`.
Nothing is uploaded. On GitHub, **Actions → Build channel packages** builds the same packages, one parallel job per
video, as `pkg-<id>` artifacts.

**Preview gallery.** The same workflow then publishes a page to GitHub Pages where every video plays in the browser,
with its thumbnail, title, description, tags and lint warnings. Its link appears in the run summary.
- One-time setup: **Settings → Pages → Source: GitHub Actions**.
- Each run replaces the gallery, so a run with `only` shows just those videos.
- The page asks search engines not to index it, but anyone with the link can watch it.
- Locally: `npx tsx scripts/channel-gallery.ts`, then open `out/gallery/index.html`.

- The checks fail on shopping or affiliate links and on "subscribe / comment" calls, because the channel is set as
  made for kids, which turns comments, the bell and shopping off.
- Shorts are separate vertical stories (`"format": "vertical"`, 1080×1920) re-staged for a phone screen, not crops.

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
| `scripts/` | `validate`, `render`, `vocab`, `generate-story`, `llm-prompt`, `channel-build`, `channel-gallery` |
| `prompts/` | `story.md` (storytelling guide) and `llm-story-prompt.md` (generated copy-paste LLM template) |
| `.github/workflows/render.yml` | The render pipeline |

## Notes

- Everything is drawn from original designs. Keep it that way: no copyrighted characters or look-alikes.
- Remotion is free for individuals and small teams. Companies with more than 3 people need a
  [company license](https://www.remotion.dev/license).
- `scripts/generate-story.ts` targets the public Groq, Gemini and OpenRouter APIs but hasn't been tested with real keys yet.
