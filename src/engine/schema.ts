// The story contract. Anything that produces a story (Claude, an LLM, a form) must match this.
// Kinds, actions, worlds, locations and anchors come from the catalog (src/catalog).
import { z } from 'zod';
import { ENTITIES, WORLDS } from '../catalog';

export const FACES = ['neutral', 'happy', 'laugh', 'sad', 'surprised', 'determined', 'scared', 'love', 'sleep'] as const;
export const EMOTES = ['!', '?', 'heart', 'tear', 'zzz', 'note', 'sparkle', 'idea'] as const;
export const FX = ['title', 'the_end', 'wind', 'fireworks', 'sparkle', 'hearts', 'shake', 'confetti'] as const;
export const SFX = [
  'boing', 'ding', 'pop', 'splat', 'whoosh', 'wind', 'clack', 'slide_up', 'slide_down', 'giggle', 'bark',
  'wah_wah', 'thud', 'chime', 'firework', 'snore', 'none',
] as const;
export const MOODS = ['playful', 'happy', 'sad', 'determined', 'chase', 'thrill', 'triumphant', 'warm', 'lullaby'] as const;
export const TIMES = ['day', 'dusk', 'night'] as const;
export const HATS = ['cap', 'sunhat', 'bow', 'crown', 'party', 'helmet', 'none'] as const;
export const EMBLEMS = ['star', 'bolt', 'heart', 'none'] as const;

const Camera = z
  .object({
    follow: z.string().optional(),
    zoom: z.number().min(0.6).max(2.2).optional(),
    lift: z.number().min(-400).max(600).optional(),
  })
  .strict();

const Beat = z
  .object({
    at: z.number().min(0),
    who: z.string().optional(),
    do: z.string().optional(),
    dur: z.number().positive().optional(),
    to: z.string().optional(),
    target: z.string().optional(),
    item: z.string().optional(),
    face: z.enum(FACES).optional(),
    emote: z.enum(EMOTES).optional(),
    fx: z.enum(FX).optional(),
    sfx: z.enum(SFX).optional(),
    text: z.string().max(60).optional(),
    camera: Camera.optional(),
    note: z.string().optional(),
  })
  .strict();

const Scene = z
  .object({
    id: z.string(),
    location: z.string(),
    timeOfDay: z.enum(TIMES).default('day'),
    duration: z.number().min(1).max(60),
    music: z.object({ mood: z.enum(MOODS), intensity: z.number().int().min(1).max(3).default(2) }).strict(),
    camera: Camera.optional(),
    note: z.string().optional(),
    beats: z.array(Beat),
  })
  .strict();

const Outfit = z
  .object({
    hat: z.enum(HATS).optional(),
    hatColor: z.string().optional(),
    cape: z.string().optional(),
    mask: z.string().optional(),
    emblem: z.enum(EMBLEMS).optional(),
  })
  .strict();

const CastMember = z
  .object({
    kind: z.string(),
    color: z.string().optional(),
    outfit: Outfit.optional(),
    start: z.string(),
    facing: z.enum(['left', 'right']).default('right'),
    face: z.enum(FACES).default('happy'),
  })
  .strict();

export const StorySchema = z
  .object({
    title: z.string().min(1).max(60),
    logline: z.string().optional(),
    world: z.string().default('park'),
    // landscape = 1920×1080 (long videos), vertical = 1080×1920 (Shorts)
    format: z.enum(['landscape', 'vertical']).default('landscape'),
    fps: z.number().int().min(12).max(60).default(30),
    cast: z.record(z.string().regex(/^[a-z][a-z0-9_]*$/), CastMember),
    scenes: z.array(Scene).min(1),
  })
  .strict();

export type Story = z.infer<typeof StorySchema>;
export type StoryInput = z.input<typeof StorySchema>;
export type Scene = Story['scenes'][number];
export type Beat = Scene['beats'][number];
export type CameraSpec = z.infer<typeof Camera>;
export type Face = (typeof FACES)[number];
export type Emote = (typeof EMOTES)[number];
export type FxId = (typeof FX)[number];
export type SfxId = (typeof SFX)[number];
export type Mood = (typeof MOODS)[number];

// Parse "name", "name+120", "name-80". Name is an anchor or "entity" / "entity.point".
export const parseRef = (ref: string) => {
  const m = ref.match(/^([a-z0-9_.]+?)([+-]\d+(?:\.\d+)?)?$/i);
  if (!m) return null;
  return { name: m[1], offset: m[2] ? parseFloat(m[2]) : 0 };
};

// Semantic checks beyond the shape: world/kinds exist, actions allowed, refs exist, beats inside scenes.
export const semanticErrors = (story: Story): string[] => {
  const errs: string[] = [];
  const w = WORLDS[story.world];
  if (!w) return [`world "${story.world}" is not in the catalog (available: ${Object.keys(WORLDS).join(', ')})`];
  const ids = Object.keys(story.cast);
  for (const [id, c] of Object.entries(story.cast)) {
    const m = ENTITIES[c.kind];
    if (!m) errs.push(`cast.${id}: kind "${c.kind}" is not in the catalog (available: ${Object.keys(ENTITIES).join(', ')})`);
    else {
      for (const r of m.requires ?? []) if (!w.features.includes(r)) errs.push(`cast.${id}: ${c.kind} needs a world with "${r}", but "${w.id}" has none`);
      if (c.outfit && !m.supportsOutfit) errs.push(`cast.${id}: ${c.kind} does not support outfits`);
    }
  }
  const checkRef = (ref: string, where: string) => {
    const r = parseRef(ref);
    if (!r) return errs.push(`${where}: cannot parse reference "${ref}"`);
    const [head, point] = r.name.split('.');
    if (ids.includes(head)) {
      const pm = ENTITIES[story.cast[head].kind];
      if (point && pm && !pm.points.includes(point)) errs.push(`${where}: ${pm.kind} "${head}" has no point "${point}" (has: ${pm.points.join(', ') || 'none'})`);
      return;
    }
    if (w.anchors[r.name]) return;
    errs.push(`${where}: "${ref}" is not a cast member or an anchor in world "${w.id}"`);
  };
  for (const [id, c] of Object.entries(story.cast)) checkRef(c.start, `cast.${id}.start`);
  story.scenes.forEach((s, si) => {
    if (!w.locations[s.location]) errs.push(`scenes[${si}] "${s.id}": location "${s.location}" is not in world "${w.id}" (has: ${Object.keys(w.locations).join(', ')})`);
    s.beats.forEach((b, bi) => {
      const where = `scenes[${si}] "${s.id}" beat ${bi} (at ${b.at})`;
      if (b.at > s.duration) errs.push(`${where}: at=${b.at} is after the scene ends (${s.duration}s)`);
      if (b.who && !ids.includes(b.who)) errs.push(`${where}: unknown cast member "${b.who}"`);
      if (b.do) {
        if (!b.who) errs.push(`${where}: "do" needs "who"`);
        else if (ids.includes(b.who)) {
          const m = ENTITIES[story.cast[b.who].kind];
          if (m && !m.actions[b.do]) errs.push(`${where}: ${m.kind} "${b.who}" cannot "${b.do}" (allowed: ${Object.keys(m.actions).join(', ')})`);
        }
      }
      if ((b.face || b.emote) && !b.who) errs.push(`${where}: face/emote needs "who"`);
      if (b.to) checkRef(b.to, `${where} to`);
      if (b.target) checkRef(b.target, `${where} target`);
      if (b.item && !ids.includes(b.item)) errs.push(`${where}: item "${b.item}" is not a cast member`);
      if (b.camera?.follow && !ids.includes(b.camera.follow)) errs.push(`${where}: camera.follow "${b.camera.follow}" unknown`);
    });
    if (s.camera?.follow && !ids.includes(s.camera.follow)) errs.push(`scenes[${si}]: camera.follow "${s.camera.follow}" unknown`);
  });
  return errs;
};

export const parseStory = (raw: unknown): { story?: Story; errors: string[] } => {
  const r = StorySchema.safeParse(raw);
  if (!r.success) return { errors: r.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`) };
  const errors = semanticErrors(r.data);
  return errors.length ? { errors } : { story: r.data, errors: [] };
};
