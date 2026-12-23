// Turns a validated story into a global timeline: per-entity action segments, attachments,
// faces, emotes, effects, sounds, camera and lighting keys. Pure TS (used by video + music).
import type { Beat, CameraSpec, Emote, Face, FxId, Kind, Mood, SfxId, Story } from './schema';
import { parseRef } from './schema';

export type NBeat = Beat & { t: number; scene: number; auto?: boolean };
export type Seg = { who: string; action: string; beat: NBeat; start: number; end: number; dur: number | null };
export type AttachIv = { child: string; parent: string; point: string; start: number; end: number };
export type FxEvent = { t: number; fx: FxId; dur: number; target?: string; text?: string };
export type SfxEvent = { t: number; sfx: SfxId; dur: number };

// Default duration (s), sound and face for actions. dur null = until the next action / based on distance.
export const ACTION_DEFAULTS: Record<string, { dur?: number; sfx?: SfxId; face?: Face }> = {
  jump: { dur: 0.6, sfx: 'boing' },
  jump_over: { dur: 0.75, sfx: 'boing' },
  leap: { dur: 0.55, sfx: 'boing' },
  hop_out: { dur: 0.7, sfx: 'boing' },
  ride: { dur: 0.6 },
  buy: { dur: 0.9, sfx: 'ding' },
  give: { dur: 0.9, sfx: 'chime' },
  tie: { dur: 1.0 },
  nod: { dur: 1.0 },
  shake_head: { dur: 1.0 },
  surprised: { dur: 0.5, face: 'surprised' },
  laugh: { sfx: 'giggle', face: 'laugh' },
  cry: { face: 'sad' },
  sad: { face: 'sad' },
  sleep: { face: 'sleep', sfx: 'snore' },
  wheee: { face: 'laugh' },
  cheer: { face: 'laugh' },
  dance: { face: 'happy' },
  bark: { dur: 0.6, sfx: 'bark' },
  bump: { dur: 0.7, sfx: 'thud' },
  float: { dur: 2.0, sfx: 'slide_up' },
  splat: { dur: 0.45, sfx: 'splat' },
  attach: { dur: 0.35 },
  float_away: { dur: 4.0 },
  drift_to: { dur: 3.0 },
  held: { dur: 0.35 },
  lap: { dur: 0.5 },
};

// Which point an item/child attaches to by default.
export const defaultPoint = (child: Kind, parent: Kind, action: string): string => {
  if (parent === 'cart') return child === 'puppy' ? 'seat2' : 'seat1';
  if (child === 'balloon') return parent === 'puppy' ? (action === 'tie' ? 'collar' : 'mouth') : 'handB';
  if (child === 'icecream') return action === 'splat' ? 'head' : 'handF';
  if (child === 'puppy') return action === 'lap' ? 'lap' : 'arms';
  return 'handF';
};

export const ATTACHING: Record<string, boolean> = { attach: true, ride: true, held: true, lap: true, splat: true };
// Actions that move an entity under its own power, ending any attachment.
export const DETACHING: Record<string, boolean> = {
  walk: true, run: true, hop_walk: true, jump: true, jump_over: true, leap: true, hop_out: true, sit: true,
  float_away: true, drift_to: true, hover: true, hide: true, float: true,
};

export type Norm = ReturnType<typeof normalize>;

export const normalize = (story: Story) => {
  const fps = story.fps;
  const sceneStarts: number[] = [];
  let acc = 0;
  for (const s of story.scenes) {
    sceneStarts.push(acc);
    acc += s.duration;
  }
  const total = acc;
  const kinds: Record<string, Kind> = {};
  for (const [id, c] of Object.entries(story.cast)) kinds[id] = c.kind;

  // Global beats
  const beats: NBeat[] = [];
  story.scenes.forEach((s, i) => s.beats.forEach((b) => beats.push({ ...b, t: sceneStarts[i] + b.at, scene: i })));

  // Implicit item moves: buy/give/tie by a person (or give by a puppy) also moves the item.
  for (const b of [...beats]) {
    if (!b.who || !b.item || !b.do) continue;
    const itemKind = kinds[b.item];
    if (b.do === 'buy') {
      beats.push({ at: b.at, t: b.t + 0.45, scene: b.scene, who: b.item, do: 'attach', target: `${b.who}.${defaultPoint(itemKind, kinds[b.who], 'attach')}`, auto: true });
    } else if ((b.do === 'give' || b.do === 'tie') && b.target) {
      const r = parseRef(b.target)!;
      const [tid, tpoint] = r.name.split('.');
      const point = tpoint ?? defaultPoint(itemKind, kinds[tid], b.do);
      beats.push({ at: b.at, t: b.t + 0.5, scene: b.scene, who: b.item, do: 'attach', target: `${tid}.${point}`, auto: true });
    }
  }
  beats.sort((a, b) => a.t - b.t);

  // Segments per entity
  const segs: Record<string, Seg[]> = {};
  for (const id of Object.keys(story.cast)) segs[id] = [];
  for (const b of beats) {
    if (!b.who || !b.do) continue;
    segs[b.who].push({ who: b.who, action: b.do, beat: b, start: b.t, end: total, dur: b.dur ?? ACTION_DEFAULTS[b.do]?.dur ?? null });
  }
  for (const list of Object.values(segs)) {
    list.sort((a, b) => a.start - b.start);
    for (let i = 0; i < list.length - 1; i++) list[i].end = list[i + 1].start;
  }

  // Static attachment intervals (who is riding/holding/carrying whom, when)
  const attaches: AttachIv[] = [];
  for (const [id, list] of Object.entries(segs)) {
    list.forEach((s, i) => {
      if (!ATTACHING[s.action] || !s.beat.target) return;
      if (s.action === 'ride' && kinds[id] === 'cart') return;
      const r = parseRef(s.beat.target)!;
      const [pid, point] = r.name.split('.');
      const start = s.action === 'splat' ? s.start + (s.dur ?? 0.45) : s.start;
      const next = list.slice(i + 1).find((o) => DETACHING[o.action] || ATTACHING[o.action]);
      attaches.push({ child: id, parent: pid, point: point ?? defaultPoint(kinds[id], kinds[pid], s.action), start, end: next ? next.start : total + 1 });
    });
  }

  // Faces and emotes
  const faces: Record<string, { t: number; face: Face }[]> = {};
  const emotes: { t: number; who: string; emote: Emote }[] = [];
  for (const [id, c] of Object.entries(story.cast)) faces[id] = [{ t: -1, face: c.face }];
  for (const b of beats) {
    if (!b.who) continue;
    const auto = b.do ? ACTION_DEFAULTS[b.do]?.face : undefined;
    if (auto) faces[b.who].push({ t: b.t, face: auto });
    if (b.face) faces[b.who].push({ t: b.t + 0.001, face: b.face });
    if (b.emote) emotes.push({ t: b.t, who: b.who, emote: b.emote });
  }
  for (const list of Object.values(faces)) list.sort((a, b) => a.t - b.t);

  // Effects
  const fx: FxEvent[] = [];
  for (const b of beats) {
    if (!b.fx) continue;
    const dflt: Record<FxId, number> = { title: 3, the_end: 3, wind: 2.5, fireworks: 5, sparkle: 1.2, hearts: 1.6, shake: 0.8, confetti: 3 };
    fx.push({ t: b.t, fx: b.fx, dur: b.dur ?? dflt[b.fx], target: b.target ?? b.who, text: b.text });
  }

  // Sounds: explicit sfx, else the action's default sound; effects add their own.
  const sfx: SfxEvent[] = [];
  for (const b of beats) {
    if (b.auto) continue;
    const s = b.sfx ?? (b.do ? ACTION_DEFAULTS[b.do]?.sfx : undefined);
    if (s && s !== 'none') sfx.push({ t: b.t, sfx: s, dur: b.dur ?? 1 });
    if (b.who && kinds[b.who] === 'cart' && b.do === 'ride') sfx.push({ t: b.t, sfx: 'clack', dur: (b.dur ?? 8) * 0.38 });
  }
  for (const f of fx) {
    if (f.fx === 'wind') sfx.push({ t: f.t, sfx: 'wind', dur: f.dur });
    if (f.fx === 'fireworks') fireworkBursts(f).forEach((bst) => sfx.push({ t: bst.t, sfx: 'firework', dur: 1 }));
    if (f.fx === 'shake') sfx.push({ t: f.t, sfx: 'whoosh', dur: Math.max(1.2, f.dur) });
  }
  sfx.sort((a, b) => a.t - b.t);

  // Camera keys (scene-level, then beat-level overrides carry forward)
  const camKeys: { t: number; cam: CameraSpec }[] = [];
  story.scenes.forEach((s, i) => camKeys.push({ t: sceneStarts[i], cam: s.camera ?? {} }));
  for (const b of beats) if (b.camera) camKeys.push({ t: b.t, cam: b.camera });
  camKeys.sort((a, b) => a.t - b.t);

  // Light: day=0, dusk=1, night=2; ease into each scene's time of day over 2s
  const lightOf = { day: 0, dusk: 1, night: 2 } as const;
  const lightKeys = story.scenes.map((s, i) => ({ t: sceneStarts[i], v: lightOf[s.timeOfDay] }));

  const music = story.scenes.map((s, i) => ({ start: sceneStarts[i], dur: s.duration, mood: s.music.mood as Mood, intensity: s.music.intensity }));

  return { story, fps, total, sceneStarts, kinds, beats, segs, attaches, faces, emotes, fx, sfx, camKeys, lightKeys, music };
};

export const lightAt = (n: Norm, t: number) => {
  let v = n.lightKeys[0]?.v ?? 0;
  for (let i = 1; i < n.lightKeys.length; i++) {
    const k = n.lightKeys[i];
    if (t < k.t) break;
    const u = Math.min(1, (t - k.t) / 2.0);
    const prev = n.lightKeys[i - 1].v;
    v = prev + (k.v - prev) * (u * u * (3 - 2 * u));
  }
  return v;
};

// Deterministic firework schedule shared by video and audio.
export const fireworkBursts = (f: FxEvent) => {
  const out: { t: number; x: number; y: number; colors: [string, string] }[] = [];
  const palette: [string, string][] = [
    ['#ff4d6d', '#ffd60a'], ['#4cc9f0', '#ffffff'], ['#c77dff', '#ff9f43'], ['#80ed99', '#ffd60a'], ['#ff7eb6', '#4cc9f0'],
  ];
  const xs = [560, 1380, 960, 1640, 300, 1180, 760];
  const ys = [260, 220, 160, 320, 280, 200, 300];
  const n = Math.max(1, Math.floor(f.dur / 0.65));
  for (let i = 0; i < n; i++) out.push({ t: f.t + 0.35 + i * 0.65, x: xs[i % xs.length], y: ys[i % ys.length], colors: palette[i % palette.length] });
  return out;
};
