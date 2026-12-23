// Evaluates every entity at any time t: position, rotation, pose, face. Deterministic and pure.
import { ANCHORS, BENCHES, GROUND, rideX, trackAngle, trackY, CART_START_X } from './layout';
import { LEG_LEN, P, PUP, Pose, PupPose, Pt, joints, lerpPose, pupPoint, stickPoint, withBalloonArm, withConeArm, withHoldArms } from './rigs';
import type { Face, Kind } from './schema';
import { parseRef } from './schema';
import type { AttachIv, Norm, Seg } from './story';

export type Frame = {
  id: string;
  kind: Kind;
  x: number;
  y: number;
  rot: number;
  facing: 1 | -1;
  scale: number;
  visible: boolean;
  face: Face;
  pose?: Pose;
  pup?: PupPose;
  seated?: boolean;
  attach?: AttachIv;
  balloon?: { ax: number; ay: number };
  ice?: { onHead: boolean; spin: number };
};

const EPS = 1e-3;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (u: number) => {
  const k = clamp01(u);
  return k * k * (3 - 2 * k);
};
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

const SPEED: Record<string, number> = { walk: 250, run: 520, hop_walk: 230 };
const PUP_SPEED: Record<string, number> = { walk: 240, run: 560, hop_walk: 260 };
const JUMP_H: Record<string, number> = { jump: 90, jump_over: 150, leap: 120, hop_out: 110 };
const MOVES = new Set(['walk', 'run', 'hop_walk', 'jump', 'jump_over', 'leap', 'hop_out']);

export const scaleOf = (k: Kind) => (k === 'kid' ? 0.7 : 1);
export const groundY = (k: Kind) => {
  if (k === 'stickman') return GROUND - LEG_LEN + 3;
  if (k === 'kid') return GROUND - LEG_LEN * 0.7 + 2;
  if (k === 'puppy') return GROUND;
  return GROUND;
};
const isPerson = (k: Kind) => k === 'stickman' || k === 'kid';

export class Evaluator {
  private cache = new Map<string, Frame>();
  constructor(private n: Norm) {}

  // ---------- references ----------
  resolve(ref: string, t: number): { x: number; y?: number; entity?: string } {
    const r = parseRef(ref)!;
    const [head, point] = r.name.split('.');
    if (this.n.kinds[head]) {
      if (point) {
        const p = this.point(head, point, t);
        return { x: p[0] + r.offset, y: p[1], entity: head };
      }
      const f = this.frame(head, t);
      return { x: f.x + r.offset, entity: head };
    }
    const a = ANCHORS[r.name];
    return { x: a.x + r.offset, y: a.y };
  }

  point(id: string, name: string, t: number): Pt {
    const f = this.frame(id, t);
    let local: Pt;
    if (f.kind === 'cart') local = name === 'seat2' ? [42, -16] : [-30, -46];
    else if (f.kind === 'puppy') local = pupPoint(f.pup ?? PUP, name);
    else if (isPerson(f.kind)) local = stickPoint(f.pose ?? P.stand(), name);
    else local = [0, 0];
    const lx = local[0] * f.facing * f.scale;
    const ly = local[1] * f.scale;
    const a = (f.rot * Math.PI) / 180;
    return [f.x + lx * Math.cos(a) - ly * Math.sin(a), f.y + lx * Math.sin(a) + ly * Math.cos(a)];
  }

  private activeAttach(id: string, t: number) {
    return this.n.attaches.find((a) => a.child === id && t >= a.start && t < a.end);
  }
  private carried(id: string, t: number) {
    return this.n.attaches.filter((a) => a.parent === id && t >= a.start && t < a.end);
  }
  faceAt(id: string, t: number): Face {
    let f: Face = 'happy';
    for (const k of this.n.faces[id]) if (k.t <= t) f = k.face;
    return f;
  }

  // ---------- main ----------
  frame(id: string, t: number): Frame {
    const key = `${id}|${t.toFixed(4)}`;
    const hit = this.cache.get(key);
    if (hit) return hit;
    const f = this.compute(id, t);
    this.cache.set(key, f);
    return f;
  }

  private initial(id: string): Frame {
    const c = this.n.story.cast[id];
    const kind = c.kind;
    const r = parseRef(c.start)!;
    const a = ANCHORS[r.name];
    let x = (a?.x ?? CART_START_X) + r.offset;
    let y = a?.y ?? groundY(kind);
    if (kind === 'cart') y = trackY(x);
    const f: Frame = { id, kind, x, y, rot: kind === 'cart' ? trackAngle(x) : 0, facing: c.facing === 'left' ? -1 : 1, scale: scaleOf(kind), visible: true, face: c.face };
    if (kind === 'balloon') f.balloon = { ax: x + 12, ay: GROUND - 190 };
    if (kind === 'icecream') f.ice = { onHead: false, spin: 0 };
    return f;
  }

  private compute(id: string, t: number): Frame {
    const kind = this.n.kinds[id];
    const segs = this.n.segs[id];
    let seg: Seg | undefined;
    for (const s of segs) if (s.start <= t) seg = s;
    const prev = seg ? this.frame(id, seg.start - EPS) : this.initial(id);
    if (!seg && t < 0) return prev;

    let f: Frame = { ...prev, face: this.faceAt(id, t), seated: prev.seated };
    delete (f as Frame & { _u?: number })._u;
    delete (f as Frame & { _travel?: number })._travel;
    const tl = seg ? t - seg.start : t;
    const action = seg?.action ?? 'idle';

    if (kind === 'cart') return this.cart(f, seg, tl);
    if (kind === 'balloon') return this.balloon(f, prev, seg, t, tl);
    if (kind === 'icecream') return this.ice(f, prev, seg, t, tl);

    // ----- people & puppy -----
    const att = this.activeAttach(id, t);
    if (seg && MOVES.has(action)) {
      f = this.move(f, prev, seg, t, tl);
      f.seated = false;
    } else if (seg && action === 'sit') {
      const to = seg.beat.to ? this.resolve(seg.beat.to, seg.start) : { x: prev.x };
      const bench = BENCHES.reduce((b, c) => (Math.abs(c.x - to.x) < Math.abs(b.x - to.x) ? c : b));
      const u = smooth(tl / 0.6);
      const seatY = kind === 'puppy' ? bench.seatY + 4 : bench.seatY - 4;
      f.x = lerp(prev.x, to.x, u);
      f.y = lerp(prev.y, seatY, u) - Math.sin(u * Math.PI) * 40;
      f.seated = true;
    }

    // Facing toward a target for stationary actions
    if (seg && !MOVES.has(action) && seg.beat.target && !att && action !== 'tie') {
      const tg = this.resolve(seg.beat.target, t);
      if (Math.abs(tg.x - f.x) > 4) f.facing = tg.x > f.x ? 1 : -1;
    }
    if (seg && action === 'tie' && seg.beat.target) {
      const tg = this.resolve(seg.beat.target, seg.start);
      f.facing = tg.x > f.x ? 1 : -1;
    }

    if (isPerson(kind)) {
      f.pose = this.personPose(f, action, tl, seg, t, att);
      // Keep feet planted for stationary poses (crouch, hug, tie...): lower the hip to the ground.
      if (!att && !f.seated && !MOVES.has(action) && action !== 'surprised') {
        if (action !== 'cheer' && action !== 'dance') f.y = groundY(kind);
        const j = joints(f.pose);
        const lowest = Math.max(j.footF[1], j.footB[1], j.kneeF[1] + 4, j.kneeB[1] + 4);
        f.y += (LEG_LEN - 0.5 - lowest) * f.scale;
      }
    } else f.pup = this.pupPose(f, action, tl, seg, t, att);

    // Float (puppy lifted by balloon)
    if (kind === 'puppy' && action === 'float' && seg) {
      const dur = seg.dur ?? 2;
      const up = smooth(tl / 0.6) * (1 - smooth((tl - dur + 0.5) / 0.5));
      f.y = groundY(kind) - up * (80 + 8 * Math.sin(tl * 5));
      f.x = prev.x + Math.sin(tl * 2.2) * 10 * up;
    }
    // Bump: dash into target and bounce back
    if (kind === 'puppy' && action === 'bump' && seg) {
      const u = clamp01(tl / (seg.dur ?? 0.7));
      f.x = prev.x + f.facing * 46 * Math.sin(Math.PI * Math.min(1, u * 1.6));
    }
    // Hop in place (puppy) / dance bounce
    if ((action === 'hop' && kind === 'puppy') || action === 'cheer' || action === 'dance') {
      if (!att && !f.seated) f.y = groundY(kind) - Math.abs(Math.sin(tl * (action === 'hop' ? 9 : 7))) * (action === 'hop' ? 34 : 14) * f.scale;
    }
    if (action === 'surprised' && seg && !att) {
      const u = clamp01(tl / 0.5);
      f.y = groundY(kind) - Math.sin(u * Math.PI) * 30;
      f.x = prev.x - f.facing * 18 * smooth(u);
    }

    // Attachment: ride in a cart, held in arms, on a lap...
    if (att) {
      const parent = this.frame(att.parent, t);
      const pt = this.point(att.parent, att.point, t);
      f.rot = parent.rot;
      const start = this.frame(id, att.start - EPS);
      const blendDur = seg?.action === 'ride' ? 0.6 : seg?.action === 'lap' ? 0.5 : 0.35;
      const u = clamp01((t - att.start) / blendDur);
      if (u < 1) {
        const arc = seg?.action === 'ride' ? 80 : seg?.action === 'held' ? 20 : 30;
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
    } else {
      f.attach = undefined;
      if (!MOVES.has(action) && action !== 'float') f.rot = 0;
    }
    return f;
  }

  // Walk/run/jump/leap/hop_out to a target
  private move(f: Frame, prev: Frame, seg: Seg, t: number, tl: number): Frame {
    const kind = f.kind;
    const action = seg.action;
    const from = { x: prev.x, y: prev.y };
    let to = seg.beat.to ? this.resolve(seg.beat.to, seg.start + (seg.dur ?? 0.8)) : { x: prev.x };
    const toY = to.y !== undefined && (action === 'leap' || action === 'jump' || action === 'jump_over') && kind === 'puppy' ? to.y : groundY(kind);
    const dist = Math.abs(to.x - from.x);
    const speeds = kind === 'puppy' ? PUP_SPEED : SPEED;
    const dur = seg.dur ?? (JUMP_H[action] ? 0.6 : Math.max(0.3, dist / (speeds[action] ?? 250)));
    const u = clamp01(tl / dur);
    const ground = JUMP_H[action] === undefined;
    const ease = ground ? u : smooth(u);
    f.x = lerp(from.x, to.x, ease);
    f.y = ground ? groundY(kind) : lerp(from.y, toY, ease) - Math.sin(u * Math.PI) * (JUMP_H[action] ?? 0) * (kind === 'kid' ? 0.7 : 1);
    if (dist > 2) f.facing = to.x > from.x ? 1 : -1;
    if (action === 'hop_walk' && u < 1) f.y -= Math.abs(Math.sin((Math.abs(f.x - from.x) / 46) * Math.PI)) * 16;
    if ((action === 'walk' || action === 'run') && u < 1 && kind !== 'puppy') f.y -= Math.abs(Math.sin((Math.abs(f.x - from.x) / (action === 'run' ? 70 : 48)) * Math.PI)) * 4;
    (f as Frame & { _u?: number; _travel?: number })._u = u;
    (f as Frame & { _travel?: number })._travel = Math.abs(f.x - from.x);
    return f;
  }

  private personPose(f: Frame, action: string, tl: number, seg: Seg | undefined, t: number, att?: AttachIv): Pose {
    const meta = f as Frame & { _u?: number; _travel?: number };
    const u = meta._u ?? 1;
    const travel = meta._travel ?? 0;
    let pose: Pose;
    switch (action) {
      case 'walk': pose = u < 1 ? P.walk((travel / 48) * Math.PI) : P.stand(t); break;
      case 'hop_walk': pose = u < 1 ? lerpPose(P.walk((travel / 46) * Math.PI), P.cheer(t), 0.25) : P.stand(t); break;
      case 'run': pose = u < 1 ? P.run((travel / 70) * Math.PI) : P.stand(t); break;
      case 'jump': case 'jump_over': case 'hop_out':
        pose = u < 0.15 ? lerpPose(P.stand(t), P.crouch(), u / 0.15) : u < 0.85 ? lerpPose(P.crouch(), action === 'jump_over' ? P.tuck() : P.jump(), (u - 0.15) / 0.2) : lerpPose(P.jump(), P.stand(t), (u - 0.85) / 0.15);
        break;
      case 'ride': pose = lerpPose(P.jump(), P.sit(), tl / 0.6); break;
      case 'reach_up': pose = lerpPose(P.stand(t), P.reachUp(t), tl / 0.25); break;
      case 'point': pose = lerpPose(P.stand(t), P.point(), tl / 0.2); break;
      case 'buy': pose = tl < 0.7 ? lerpPose(P.stand(t), P.buy(), tl / 0.25) : lerpPose(P.buy(), P.stand(t), (tl - 0.7) / 0.3); break;
      case 'give': pose = tl < 0.7 ? lerpPose(P.stand(t), P.give(), tl / 0.25) : lerpPose(P.give(), P.stand(t), (tl - 0.7) / 0.3); break;
      case 'tie': pose = tl < 0.8 ? lerpPose(P.stand(t), P.crouch(), tl / 0.25) : lerpPose(P.crouch(), P.stand(t), (tl - 0.8) / 0.3); break;
      case 'crouch': pose = lerpPose(P.stand(t), P.crouch(), tl / 0.25); break;
      case 'hug': pose = lerpPose(P.stand(t), P.hug(), tl / 0.3); break;
      case 'catch': pose = lerpPose(P.stand(t), P.catch(), tl / 0.15); break;
      case 'laugh': pose = P.laugh(t); break;
      case 'cry': pose = P.cry(t); break;
      case 'nod': pose = { ...P.stand(t), head: 18 * Math.max(0, Math.sin(tl * 12)) }; break;
      case 'shake_head': pose = { ...P.stand(t), head: 14 * Math.sin(tl * 14) }; break;
      case 'cheer': pose = P.cheer(t); break;
      case 'wave': pose = P.wave(t); break;
      case 'look_up': pose = lerpPose(P.stand(t), P.lookUp(), tl / 0.3); break;
      case 'look_around': pose = { ...P.stand(t), head: 0, lean: 4 * Math.sin(tl * 4) }; if (Math.sin(tl * 3) < 0) f.facing = (-f.facing) as 1 | -1; break;
      case 'wheee': pose = P.wheee(t); break;
      case 'surprised': pose = P.surprised(); break;
      case 'dance': pose = P.dance(t); break;
      case 'sit': pose = lerpPose(P.stand(t), P.benchSit(t), tl / 0.5); break;
      case 'sleep': pose = f.seated ? P.sleepSit(t) : { ...P.stand(t), head: 25 }; break;
      default: pose = P.stand(t);
    }
    // Seated variants keep legs seated
    if (f.seated && action !== 'sit' && action !== 'sleep') {
      const s = P.benchSit(t);
      pose = { ...pose, legFU: s.legFU, legFL: s.legFL, legBU: s.legBU, legBL: s.legBL };
    }
    if (att && this.n.kinds[att.parent] === 'cart' && action !== 'ride') {
      const s = P.sit();
      pose = { ...pose, legFU: s.legFU, legFL: s.legFL, legBU: s.legBU, legBL: s.legBL };
    }
    // Carrying overrides
    for (const c of this.carried(f.id, t)) {
      const ck = this.n.kinds[c.child];
      if (c.point === 'arms') pose = withHoldArms(pose);
      else if (c.point === 'handB' && ck === 'balloon' && action !== 'cheer') pose = withBalloonArm(pose, t);
      else if (c.point === 'handF' && ck === 'icecream') pose = withConeArm(pose);
    }
    // Crying ignores carry overrides (hands to face)
    if (action === 'cry') pose = P.cry(t);
    return pose;
  }

  private pupPose(f: Frame, action: string, tl: number, seg: Seg | undefined, t: number, att?: AttachIv): PupPose {
    const meta = f as Frame & { _u?: number; _travel?: number };
    const u = meta._u ?? 1;
    const travel = meta._travel ?? 0;
    const happyTail = 25 + 28 * Math.sin(t * 16);
    const p: PupPose = { ...PUP, tail: happyTail, phase: 0, bob: 1.5 * Math.sin(t * 3) };
    const sad = f.face === 'sad';
    if (sad) Object.assign(p, { ears: 1, tail: -25, headTilt: 22, mouth: 'closed' });
    switch (action) {
      case 'walk': case 'run': case 'hop_walk':
        if (u < 1) Object.assign(p, { stride: action === 'run' ? 1 : 0.75, phase: (travel / (action === 'run' ? 40 : 28)) * Math.PI, bob: Math.abs(Math.sin((travel / 28) * Math.PI)) * 3 });
        if (action === 'hop_walk' && u < 1) p.tuck = 0.4;
        break;
      case 'jump': case 'jump_over': case 'leap': case 'hop_out':
        p.tuck = Math.sin(clamp01(u) * Math.PI); p.tail = 60; p.mouth = 'open';
        break;
      case 'float':
        Object.assign(p, { stride: 1, phase: t * 18, paddle: 1, mouth: 'open', tail: 60 + 20 * Math.sin(t * 20) });
        break;
      case 'sit': case 'idle': case 'ride': p.sit = action === 'idle' ? 0 : 1; break;
      case 'laugh': Object.assign(p, { mouth: 'open', tilt: 12 * Math.sin(t * 20), sit: 1, bob: 3 * Math.abs(Math.sin(t * 20)) }); break;
      case 'sad': Object.assign(p, { ears: 1, tail: -30, headTilt: 26, sit: 1, mouth: 'closed' }); break;
      case 'look_up': Object.assign(p, { headTilt: -30, sit: 1 }); break;
      case 'bark': Object.assign(p, { headTilt: -14, mouth: Math.sin(tl * 25) > 0 ? 'open' : 'closed' }); break;
      case 'hop': Object.assign(p, { tuck: 0.6, mouth: 'tongue', tail: 50 + 30 * Math.sin(t * 22) }); break;
      case 'held': Object.assign(p, { tuck: 0.5, tail: 40 + 35 * Math.sin(t * 22), mouth: 'tongue', tilt: -8 }); break;
      case 'lap': case 'sleep': p.curl = action === 'sleep' || tl > 0.4 ? 1 : 0; p.mouth = 'closed'; break;
      case 'give': Object.assign(p, { headTilt: 12 }); break;
      case 'bump': Object.assign(p, { stride: 1, phase: t * 20, mouth: 'tongue' }); break;
    }
    if (att && this.n.kinds[att.parent] === 'cart') p.sit = 1;
    // Holding something in the mouth keeps it closed
    if (this.carried(f.id, t).some((c) => c.point === 'mouth')) p.mouth = 'closed';
    if (sad && action !== 'sad') { p.ears = 1; p.tail = -20; }
    return p;
  }

  private cart(f: Frame, seg: Seg | undefined, tl: number): Frame {
    if (seg?.action === 'ride') {
      const dur = seg.dur ?? 8;
      f.x = rideX(tl / dur);
    }
    f.y = trackY(f.x);
    f.rot = trackAngle(f.x);
    return f;
  }

  private balloon(f: Frame, prev: Frame, seg: Seg | undefined, t: number, tl: number): Frame {
    const wind = this.windAt(t);
    const att = this.activeAttach(f.id, t);
    const sway = 12 * Math.sin(t * 3.1) + wind * 40;
    if (att) {
      const pt = this.point(att.parent, att.point, t);
      const parent = this.frame(att.parent, t);
      const target: Pt = [pt[0] + sway - 6 * parent.facing, pt[1] - 100];
      const start = this.frame(f.id, att.start - EPS);
      const u = smooth((t - att.start) / 0.35);
      f.x = lerp(start.x, target[0], u);
      f.y = lerp(start.y, target[1], u);
      f.balloon = { ax: pt[0], ay: pt[1] };
      f.rot = 0;
      return f;
    }
    if (seg && (seg.action === 'float_away' || seg.action === 'drift_to') && seg.beat.to) {
      const to = this.resolve(seg.beat.to, seg.start);
      const dur = seg.dur ?? 3;
      const u = clamp01(tl / dur);
      const e = seg.action === 'float_away' ? u * u * (3 - 2 * u) : smooth(u);
      f.x = lerp(prev.x, to.x, e) + Math.sin(tl * 2.3) * 22 * Math.sin(u * Math.PI);
      f.y = lerp(prev.y, to.y ?? prev.y - 300, e) + Math.sin(tl * 3.1) * 10;
    } else if (seg?.action === 'hover') {
      f.y = prev.y + Math.sin(tl * 2) * 8;
    }
    if (seg) f.balloon = { ax: f.x + 8 * Math.sin(t * 4) - wind * 30, ay: f.y + 105 };
    f.rot = 0;
    return f;
  }

  private ice(f: Frame, prev: Frame, seg: Seg | undefined, t: number, tl: number): Frame {
    const att = this.activeAttach(f.id, t);
    if (seg?.action === 'hide') {
      f.visible = false;
      return f;
    }
    if (seg?.action === 'splat' && seg.beat.target && !att) {
      const dur = seg.dur ?? 0.45;
      const r = parseRef(seg.beat.target)!;
      const [pid, pnt] = r.name.split('.');
      const end = this.point(pid, pnt ?? 'head', seg.start + dur);
      const u = clamp01(tl / dur);
      f.x = lerp(prev.x, end[0], u);
      f.y = lerp(prev.y, end[1], u) - Math.sin(u * Math.PI) * 140;
      f.ice = { onHead: false, spin: u * 540 };
      return f;
    }
    if (att) {
      const pt = this.point(att.parent, att.point, t);
      const parent = this.frame(att.parent, t);
      f.x = pt[0];
      f.y = pt[1];
      f.rot = parent.rot + (att.point === 'head' ? (parent.pose?.lean ?? 0) + (parent.pose?.head ?? 0) : 0) * parent.facing;
      f.facing = parent.facing;
      f.ice = { onHead: att.point === 'head', spin: 0 };
      if (att.point !== 'head') {
        const start = this.frame(f.id, att.start - EPS);
        const u = smooth((t - att.start) / 0.35);
        f.x = lerp(start.x, pt[0], u);
        f.y = lerp(start.y, pt[1], u);
      }
    }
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
}
