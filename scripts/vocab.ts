// Prints the vocabulary the engine understands, straight from the catalog.
// Usage: tsx scripts/vocab.ts [world]      (no world = everything)
import { ENTITIES, WORLDS } from '../src/catalog';
import { EMBLEMS, EMOTES, FACES, FX, HATS, MOODS, SFX, TIMES } from '../src/engine/schema';

export const buildVocabulary = (worldId?: string) => {
  const lines: string[] = ['## VOCABULARY', ''];
  const worlds = worldId ? [WORLDS[worldId]].filter(Boolean) : Object.values(WORLDS);
  lines.push('### Worlds (story.world) and their locations / anchors');
  for (const w of worlds) {
    lines.push('', `#### world \`${w.id}\` — ${w.description}${w.features.length ? ` Features: ${w.features.join(', ')}.` : ''}`);
    lines.push('Locations (scene.location), left to right:');
    for (const [id, l] of Object.entries(w.locations)) lines.push(`- \`${id}\` (x≈${l.x}): ${l.label}`);
    lines.push('Anchors (for `to`, `target`, cast `start`; add an offset like `sand.center+100`):');
    for (const [id, a] of Object.entries(w.anchors)) lines.push(`- \`${id}\`: ${a.note}`);
    if (w.track) lines.push(`Track ride timing: ${w.track.rideNote}.`);
    if (w.defaultCast) lines.push(`Suggested starts: ${Object.entries(w.defaultCast).map(([k, v]) => `${k} → \`${v}\``).join(', ')}`);
  }
  lines.push('', '### Cast kinds (cast.<id>.kind)');
  for (const m of Object.values(ENTITIES)) {
    if (worldId && m.requires?.some((r) => !WORLDS[worldId]?.features.includes(r))) continue;
    lines.push('', `#### \`${m.kind}\` (${m.category}) — ${m.description}${m.requires ? ` Needs world feature: ${m.requires.join(', ')}.` : ''}`);
    if (m.points.length) lines.push(`Points others can attach to: ${m.points.map((p) => `\`${m.kind === 'cart' ? 'cart' : '<id>'}.${p}\``).join(', ')}`);
    lines.push('Actions:');
    for (const [a, d] of Object.entries(m.actions)) lines.push(`- \`${a}\`: ${d.help}${d.dur ? ` (${d.dur}s)` : ''}`);
  }
  lines.push('', '### Outfits (people only): `{ "hat": "' + HATS.join('|') + '", "hatColor": "#hex", "cape": "#hex", "mask": "#hex", "emblem": "' + EMBLEMS.join('|') + '" }`');
  lines.push(`### faces: ${FACES.join(', ')}`);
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
  "world": "<world id>",
  "fps": 30,
  "cast": { "<id>": { "kind": "<kind>", "start": "<anchor>", "facing": "left|right", "face": "happy", "outfit": { "hat": "cap" } } },
  "scenes": [
    { "id": "snake_case", "location": "<location>", "timeOfDay": "day|dusk|night", "duration": 6,
      "music": { "mood": "<mood>", "intensity": 2 }, "camera": { "follow": "<id>", "zoom": 1 },
      "beats": [ { "at": 0, "who": "<id>", "do": "<action>", "to": "<anchor or id>", "target": "<id or id.point>",
                  "item": "<id>", "dur": 1.0, "face": "<face>", "emote": "<emote>", "fx": "<fx>", "sfx": "<sfx>", "text": "for title" } ] }
  ]
}`;

const isMain = process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/vocab.ts');
if (isMain) console.log(buildVocabulary(process.argv[2]));
