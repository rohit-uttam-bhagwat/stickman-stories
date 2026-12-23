// Evaluates every entity at any time t: position, rotation, pose, face. Deterministic and pure.
// Generic behaviors (moving, sitting, bouncing, attaching) live here; modules supply poses,
// attachment points and custom evaluation for props.
import { entity } from '../catalog';
import type { EntityModule, Pt, WorldModule } from '../catalog/types';
import { GROUND } from './layout';
import type { Face } from './schema';
import { parseRef } from './schema';
import type { AttachIv, Norm, Seg } from './story';

export type Frame = {
  id: string;
  kind: string;
  x: number;
  y: number;
  rot: number;
  facing: 1 | -1;
  scale: number;
  visible: boolean;
  face: Face;
  pose?: unknown;
  seated?: boolean;
  airborne?: boolean;
  attach?: AttachIv;
  extra?: Record<string, number | boolean>;
};

export type EvalCtx = {
  ev: Evaluator;
  mod: EntityModule;
  f: Frame;
  prev: Frame;
  seg?: Seg;
  action: string;
  t: number;
  tl: number; // time since the current action started
  att?: AttachIv;
  u: number; // movement progress (1 when not moving)
  travel: number; // distance covered by the current movement
};

export const EPS = 1e-3;
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const smooth = (u: number) => {
  const k = clamp01(u);
  return k * k * (3 - 2 * k);
};
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

const DEFAULT_SPEED = { walk: 250, run: 520, hop_walk: 230 };
const JUMP_H: Record<string, number> = { jump: 90, jump_over: 150, leap: 120, hop_out: 110 };
export const MOVES = new Set(['walk', 'run', 'hop_walk', 'jump', 'jump_over', 'leap', 'hop_out', 'fly']);

export class Evaluator {
  private cache = new Map<string, Frame>();
  readonly world: WorldModule;
  constructor(readonly n: Norm) {
    this.world = n.world;
  }

  mod(id: string) {
    return entity(this.n.kinds[id]);
  }
  groundY(id: string) {
    const m = this.mod(id);
    return m.groundY ? m.groundY(GROUND) : GROUND;
  }

  // ---------- references ----------
  resolve(ref: string, t: number): { x: number; y?: number; entity?: string } {
    const r = parseRef(ref)!;
    const [head, point] = r.name.split('.');
    if (this.n.kinds[head]) {
      if (point) {
        const p = this.point(head, point, t);
        return { x: p[0] + r.offset, y: p[1], entity: head };
      }
      return { x: this.frame(head, t).x + r.offset, entity: head };
    }
    const a = this.world.anchors[r.name];
    return { x: a.x + r.offset, y: a.y };
  }

  point(id: string, name: string, t: number): Pt {
    const f = this.frame(id, t);
    const local = this.mod(id).localPoint(f, name);
    const lx = local[0] * f.facing * f.scale;
    const ly = local[1] * f.scale;
    const a = (f.rot * Math.PI) / 180;
    return [f.x + lx * Math.cos(a) - ly * Math.sin(a), f.y + lx * Math.sin(a) + ly * Math.cos(a)];
  }

  activeAttach(id: string, t: number) {
    return this.n.attaches.find((a) => a.child === id && t >= a.start && t < a.end);
  }
  carried(id: string, t: number) {
    return this.n.attaches.filter((a) => a.parent === id && t >= a.start && t < a.end);
  }
  faceAt(id: string, t: number): Face {
    let f: Face = 'happy';
    for (const k of this.n.faces[id]) if (k.t <= t) f = k.face;
    return f;
  }
  windAt(t: number) {
    let w = 0;
    for (const e of this.n.fx) {
      if (e.fx !== 'wind') continue;
      const u = (t - e.t) / e.dur;
      if (u > 0 && u < 1) w = Math.max(w, Math.sin(u * Math.PI));
    }
    return w;
  }

  frame(id: string, t: number): Frame {
    const key = `${id}|${t.toFixed(4)}`;
    const hit = this.cache.get(key);
    if (hit) return hit;
    const f = this.compute(id, t);
    this.cache.set(key, f);
    return f;
  }

  initial(id: string): Frame {
    const c = this.n.story.cast[id];
    const m = this.mod(id);
    const r = parseRef(c.start)!;
    // A start can also be another cast member's point (e.g. a balloon starting at "pip.collar").
    const head = r.name.split('.')[0];
    const at = head !== id && this.n.kinds[head] ? this.resolve(c.start, 0) : undefined;
    const a = this.world.anchors[r.name];
    const x = at ? at.x : (a?.x ?? 0) + r.offset;
    const y = at?.y ?? a?.y ?? this.groundY(id);
    const f: Frame = { id, kind: c.kind, x, y, rot: 0, facing: c.facing === 'left' ? -1 : 1, scale: m.scale ?? 1, visible: true, face: c.face as Face, extra: {} };
    return f;
  }

  private compute(id: string, t: number): Frame {
    const m = this.mod(id);
    let seg: Seg | undefined;
    for (const s of this.n.segs[id]) if (s.start <= t) seg = s;
    const prev = seg ? this.frame(id, seg.start - EPS) : this.initial(id);
    const f: Frame = { ...prev, face: this.faceAt(id, t), extra: { ...(prev.extra ?? {}) } };
    const tl = seg ? t - seg.start : t;
    const action = seg?.action ?? (m.category === 'prop' ? '' : 'idle');
    const att = this.activeAttach(id, t);
    const ctx: EvalCtx = { ev: this, mod: m, f, prev, seg, action, t, tl, att, u: 1, travel: 0 };

    if (m.evaluate) {
      if (!seg && !att) return m.evaluate({ ...ctx, f: { ...f } });
      return m.evaluate(ctx);
    }

    // ----- characters -----
    if (seg && MOVES.has(action)) this.move(ctx);
    else if (seg && action === 'sit') this.sit(ctx);

    if (seg && !MOVES.has(action) && seg.beat.target && !att && action !== 'tie') {
      // Face a moving prop live, but look up another character as it was when this action began:
      // two characters facing each other at the same instant would otherwise recurse forever.
      const head = parseRef(seg.beat.target)!.name.split('.')[0];
      const other = this.n.kinds[head] ? entity(this.n.kinds[head]).category === 'character' : false;
      const tg = this.resolve(seg.beat.target, other ? seg.start - EPS : t);
      if (Math.abs(tg.x - f.x) > 4) f.facing = tg.x > f.x ? 1 : -1;
    }
    if (seg && action === 'tie' && seg.beat.target) {
      const tg = this.resolve(seg.beat.target, seg.start);
      f.facing = tg.x > f.x ? 1 : -1;
    }

    const gy = this.groundY(id);
    if (action === 'float' && seg) {
      const dur = seg.dur ?? 2;
      const up = smooth(tl / 0.6) * (1 - smooth((tl - dur + 0.5) / 0.5));
      f.y = gy - up * (80 + 8 * Math.sin(tl * 5));
      f.x = prev.x + Math.sin(tl * 2.2) * 10 * up;
    }
    if (action === 'bump' && seg) {
      const u = clamp01(tl / (seg.dur ?? 0.7));
      f.x = prev.x + f.facing * 46 * Math.sin(Math.PI * Math.min(1, u * 1.6));
    }
    if ((action === 'hop' || action === 'cheer' || action === 'dance') && !att && !f.seated && !f.airborne) {
      f.y = gy - Math.abs(Math.sin(tl * (action === 'hop' ? 9 : 7))) * (action === 'hop' ? 34 : 14) * f.scale;
    }
    if (action === 'surprised' && seg && !att && !f.airborne) {
      const u = clamp01(tl / 0.5);
      f.y = gy - Math.sin(u * Math.PI) * 30;
      f.x = prev.x - f.facing * 18 * smooth(u);
    }
    if (f.airborne && !MOVES.has(action)) f.y = prev.y + Math.sin(t * 3) * 0.6; // hover in place

    if (m.pose) {
      const r = m.pose(ctx);
      f.pose = r.pose;
      if (r.dy !== undefined && !att && !f.seated && !f.airborne && !MOVES.has(action) && action !== 'surprised' && action !== 'float') {
        if (action !== 'cheer' && action !== 'dance' && action !== 'hop') f.y = gy;
        f.y += r.dy;
      }
    }

    if (att) this.applyAttach(ctx);
    else {
      f.attach = undefined;
      if (!MOVES.has(action) && action !== 'float') f.rot = 0;
    }
    return f;
  }

  // Generic attach: follow the parent's point, blending in from where we were.
  applyAttach(c: EvalCtx, opts: { arc?: number; blend?: number } = {}) {
    const { f, att, seg, t } = c;
    if (!att) return;
    const parent = this.frame(att.parent, t);
    const pt = this.point(att.parent, att.point, t);
    f.rot = parent.rot;
    const start = this.frame(f.id, att.start - EPS);
    const blendDur = opts.blend ?? (seg?.action === 'ride' ? 0.6 : seg?.action === 'lap' ? 0.5 : 0.35);
    const u = clamp01((t - att.start) / blendDur);
    if (u < 1) {
      const arc = opts.arc ?? (seg?.action === 'ride' ? 80 : seg?.action === 'held' ? 20 : 30);
      f.x = lerp(start.x, pt[0], smooth(u));
      f.y = lerp(start.y, pt[1], smooth(u)) - Math.sin(u * Math.PI) * arc;
      f.rot = lerp(0, parent.rot, u);
    } else {
      f.x = pt[0];
      f.y = pt[1];
    }
    if (att.point === 'lap' || att.point === 'arms') f.facing = parent.facing;
    f.attach = att;
    f.seated = parent.kind === 'cart' ? false : f.seated;
    f.airborne = false;
  }

  private move(c: EvalCtx) {
    const { f, prev, seg, tl, mod } = c;
    if (!seg) return;
    const action = seg.action;
    const gy = this.groundY(f.id);
    const from = { x: prev.x, y: prev.y };
    const to = seg.beat.to ? this.resolve(seg.beat.to, seg.start + (seg.dur ?? 0.8)) : { x: prev.x };
    const air = action === 'fly' || ((action === 'leap' || action === 'jump' || action === 'jump_over') && mod.rig === 'quadruped');
    const toY = air && to.y !== undefined ? to.y : gy;
    const dist = Math.hypot(to.x - from.x, toY - from.y);
    const speeds = { ...DEFAULT_SPEED, ...(mod.speeds ?? {}) };
    const sp = action === 'fly' ? 600 : (speeds as Record<string, number>)[action] ?? 250;
    const dur = seg.dur ?? (JUMP_H[action] ? 0.6 : Math.max(0.3, dist / sp));
    const u = clamp01(tl / dur);
    const groundMove = JUMP_H[action] === undefined && action !== 'fly';
    const e = groundMove ? u : smooth(u);
    f.x = lerp(from.x, to.x, e);
    if (action === 'fly') f.y = lerp(from.y, toY, e) - Math.sin(u * Math.PI) * 40;
    else f.y = groundMove ? gy : lerp(from.y, toY, e) - Math.sin(u * Math.PI) * (JUMP_H[action] ?? 0) * f.scale;
    if (Math.abs(to.x - from.x) > 2) f.facing = to.x > from.x ? 1 : -1;
    if (action === 'hop_walk' && u < 1) f.y -= Math.abs(Math.sin((Math.abs(f.x - from.x) / 46) * Math.PI)) * 16;
    if ((action === 'walk' || action === 'run') && u < 1 && mod.rig === 'biped') f.y -= Math.abs(Math.sin((Math.abs(f.x - from.x) / (action === 'run' ? 70 : 48)) * Math.PI)) * 4;
    f.seated = false;
    f.airborne = action === 'fly' ? to.y !== undefined && to.y < gy - 20 : false;
    c.u = u;
    c.travel = Math.abs(f.x - from.x);
  }

  private sit(c: EvalCtx) {
    const { f, prev, seg, tl } = c;
    if (!seg) return;
    const to = seg.beat.to ? this.resolve(seg.beat.to, seg.start) : { x: prev.x };
    const seats = this.world.seats.length ? this.world.seats : [{ x: to.x, seatY: GROUND - 58 }];
    const seat = seats.reduce((b, s) => (Math.abs(s.x - to.x) < Math.abs(b.x - to.x) ? s : b));
    const u = smooth(tl / 0.6);
    const seatY = f.kind === 'puppy' ? seat.seatY + 4 : seat.seatY - 4;
    f.x = lerp(prev.x, to.x, u);
    f.y = lerp(prev.y, seatY, u) - Math.sin(u * Math.PI) * 40;
    f.seated = true;
    f.airborne = false;
  }
}
