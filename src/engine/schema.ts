// The story contract. Anything that produces a story (Claude, an LLM, a form) must match this.
import { z } from 'zod';
import { ANCHORS, LOCATIONS } from './layout';

export const KINDS = ['stickman', 'kid', 'puppy', 'balloon', 'icecream', 'cart'] as const;
export type Kind = (typeof KINDS)[number];

const PERSON_ACTIONS = [
  'idle', 'walk', 'run', 'hop_walk', 'jump', 'jump_over', 'ride', 'hop_out', 'reach_up', 'point', 'buy',
  'give', 'tie', 'catch', 'laugh', 'cry', 'nod', 'shake_head', 'cheer', 'wave', 'look_up', 'look_around',
  'sit', 'sleep', 'crouch', 'hug', 'wheee', 'surprised', 'dance',
] as const;

export const ACTIONS: Record<Kind, readonly string[]> = {
  stickman: PERSON_ACTIONS,
  kid: PERSON_ACTIONS,
  puppy: [
    'idle', 'sit', 'walk', 'run', 'hop_walk', 'jump', 'jump_over', 'leap', 'float', 'bump', 'laugh', 'sad',
    'look_up', 'bark', 'hop', 'ride', 'held', 'lap', 'sleep', 'give',
  ],
  balloon: ['attach', 'float_away', 'drift_to', 'hover'],
  icecream: ['attach', 'splat', 'hide'],
  cart: ['wait', 'ride'],
};

// What each action means, in one line (also fed to LLMs as the allowed vocabulary).
export const ACTION_HELP: Record<string, string> = {
  idle: 'stand still, breathing', walk: 'walk to `to`', run: 'run to `to`', hop_walk: 'happy bouncy walk to `to`',
  jump: 'jump in place, or to `to`', jump_over: 'high jump to `to` (over a bench)', ride: 'board `target` (cart.seat1 / cart.seat2), or for the cart: ride the coaster for `dur`',
  hop_out: 'jump off whatever you are on to `to`', reach_up: 'stretch an arm up high', point: 'point toward `target`',
  buy: 'take `item` from a stall', give: 'hand `item` to `target`', tie: 'tie `item` (balloon) to `target` (a puppy collar)',
  catch: 'arms out to catch', laugh: 'laugh', cry: 'cry', nod: 'nod yes', shake_head: 'shake head no', cheer: 'cheer, arm waving',
  wave: 'wave hello', look_up: 'look up at the sky', look_around: 'look left and right', sit: 'sit on a bench at `to`',
  sleep: 'fall asleep (seated or curled up)', crouch: 'crouch down low', hug: 'crouch with open arms for a hug', wheee: 'arms up, thrilled (on rides)',
  surprised: 'startled hop back', dance: 'happy dance', float: 'puppy is lifted by its balloon for `dur`', bump: 'puppy bumps into `target`',
  sad: 'droopy ears, head down', bark: 'bark', hop: 'excited hops in place', held: 'puppy is held in `target` arms',
  lap: 'puppy curls up on `target` lap', leap: 'puppy leaps through the air to `to`', attach: 'item moves to `target` (who.hand / who.collar / who.mouth)',
  float_away: 'balloon floats away to `to`', drift_to: 'balloon drifts to `to`', hover: 'balloon bobs in place',
  splat: 'ice cream flies onto `target` (who.head)', hide: 'disappear', wait: 'cart waits at the station',
};

export const POINTS = ['handF', 'handB', 'arms', 'head', 'lap', 'collar', 'mouth', 'back', 'seat1', 'seat2'] as const;
export const FACES = ['neutral', 'happy', 'laugh', 'sad', 'surprised', 'determined', 'scared', 'love', 'sleep'] as const;
export const EMOTES = ['!', '?', 'heart', 'tear', 'zzz', 'note', 'sparkle', 'idea'] as const;
export const FX = ['title', 'the_end', 'wind', 'fireworks', 'sparkle', 'hearts', 'shake', 'confetti'] as const;
export const SFX = [
  'boing', 'ding', 'pop', 'splat', 'whoosh', 'wind', 'clack', 'slide_up', 'slide_down', 'giggle', 'bark',
  'wah_wah', 'thud', 'chime', 'firework', 'snore', 'none',
] as const;
export const MOODS = ['playful', 'happy', 'sad', 'determined', 'chase', 'thrill', 'triumphant', 'warm', 'lullaby'] as const;
export const TIMES = ['day', 'dusk', 'night'] as const;

const locationIds = Object.keys(LOCATIONS) as [string, ...string[]];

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
    location: z.enum(locationIds),
    timeOfDay: z.enum(TIMES).default('day'),
    duration: z.number().min(1).max(60),
    music: z.object({ mood: z.enum(MOODS), intensity: z.number().int().min(1).max(3).default(2) }).strict(),
    camera: Camera.optional(),
    note: z.string().optional(),
    beats: z.array(Beat),
  })
  .strict();

const CastMember = z
  .object({
    kind: z.enum(KINDS),
    color: z.string().optional(),
    start: z.string(),
    facing: z.enum(['left', 'right']).default('right'),
    face: z.enum(FACES).default('happy'),
  })
  .strict();

export const StorySchema = z
  .object({
    title: z.string().min(1).max(60),
    logline: z.string().optional(),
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

// Semantic checks beyond the shape: actions allowed for each kind, refs exist, beats inside scenes.
export const semanticErrors = (story: Story): string[] => {
  const errs: string[] = [];
  const ids = Object.keys(story.cast);
  const checkRef = (ref: string, where: string, allowAnchor = true) => {
    const r = parseRef(ref);
    if (!r) return errs.push(`${where}: cannot parse reference "${ref}"`);
    const [head, point] = r.name.split('.');
    if (ids.includes(head)) {
      if (point && !(POINTS as readonly string[]).includes(point)) errs.push(`${where}: unknown point "${point}" (use ${POINTS.join(', ')})`);
      return;
    }
    if (allowAnchor && ANCHORS[r.name]) return;
    errs.push(`${where}: "${ref}" is not a cast member${allowAnchor ? ' or anchor' : ''}`);
  };
  for (const [id, c] of Object.entries(story.cast)) checkRef(c.start, `cast.${id}.start`);
  story.scenes.forEach((s, si) => {
    s.beats.forEach((b, bi) => {
      const where = `scenes[${si}] "${s.id}" beat ${bi} (at ${b.at})`;
      if (b.at > s.duration) errs.push(`${where}: at=${b.at} is after the scene ends (${s.duration}s)`);
      if (b.who && !ids.includes(b.who)) errs.push(`${where}: unknown cast member "${b.who}"`);
      if (b.do) {
        if (!b.who) errs.push(`${where}: "do" needs "who"`);
        else if (ids.includes(b.who)) {
          const kind = story.cast[b.who].kind;
          if (!ACTIONS[kind].includes(b.do)) errs.push(`${where}: ${kind} "${b.who}" cannot "${b.do}" (allowed: ${ACTIONS[kind].join(', ')})`);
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
