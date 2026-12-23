// Prints the vocabulary the engine understands (for LLM prompts or for humans writing stories).
// Usage: tsx scripts/vocab.ts > vocab.md
import { ANCHORS, LOCATIONS } from '../src/engine/layout';
import { ACTIONS, ACTION_HELP, EMOTES, FACES, FX, KINDS, MOODS, POINTS, SFX, TIMES } from '../src/engine/schema';

export const buildVocabulary = () => {
  const lines: string[] = [];
  lines.push('## VOCABULARY', '');
  lines.push('### Cast kinds and their actions');
  for (const k of KINDS) lines.push(`- **${k}**: ${ACTIONS[k].map((a) => `\`${a}\``).join(', ')}`);
  lines.push('', '### What actions mean');
  for (const [a, h] of Object.entries(ACTION_HELP)) lines.push(`- \`${a}\`: ${h}`);
  lines.push('', '### Locations (scene.location) — one continuous park, left to right');
  for (const [id, l] of Object.entries(LOCATIONS)) lines.push(`- \`${id}\` (x≈${l.x}): ${l.label}`);
  lines.push('', '### Anchors (for `to`, `target`, cast `start`). Add an offset like `lawn.center+100`.');
  for (const [id, a] of Object.entries(ANCHORS)) lines.push(`- \`${id}\`: ${a.note}`);
  lines.push('', '### Entity references: `<castId>` or `<castId>.<point>` with points: ' + POINTS.map((p) => `\`${p}\``).join(', '));
  lines.push('', `### faces: ${FACES.join(', ')}`);
  lines.push(`### emotes: ${EMOTES.map((e) => `"${e}"`).join(', ')}`);
  lines.push(`### fx: ${FX.join(', ')}`);
  lines.push(`### sfx: ${SFX.join(', ')}`);
  lines.push(`### music moods: ${MOODS.join(', ')} (intensity 1–3)`);
  lines.push(`### timeOfDay: ${TIMES.join(', ')}`);
  lines.push('', '### Camera: `{ "follow": "<castId>", "zoom": 0.6–2.2, "lift": px }` on a scene or a beat.');
  return lines.join('\n');
};

export const SCHEMA_EXAMPLE = `{
  "title": "string (<= 60 chars)",
  "logline": "one sentence",
  "fps": 30,
  "cast": { "<id>": { "kind": "stickman|kid|puppy|balloon|icecream|cart", "start": "<anchor>", "facing": "left|right", "face": "happy" } },
  "scenes": [
    { "id": "snake_case", "location": "<location>", "timeOfDay": "day|dusk|night", "duration": 6,
      "music": { "mood": "<mood>", "intensity": 2 }, "camera": { "follow": "<id>", "zoom": 1 },
      "beats": [ { "at": 0, "who": "<id>", "do": "<action>", "to": "<anchor or id>", "target": "<id or id.point>",
                  "item": "<id>", "dur": 1.0, "face": "<face>", "emote": "<emote>", "fx": "<fx>", "sfx": "<sfx>", "text": "for title" } ] }
  ]
}`;

const isMain = process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/vocab.ts');
if (isMain) console.log(buildVocabulary());
