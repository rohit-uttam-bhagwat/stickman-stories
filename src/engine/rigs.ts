// Character rigs: pure geometry, shared by the renderer and the timeline (for attach points).

// ---------- Stickman ----------
// Angles in degrees from "pointing down"; positive rotates toward the facing direction.
export type Pose = {
  lean: number;
  head: number; // head tilt relative to torso (nod / droop)
  armFU: number;
  armFL: number;
  armBU: number;
  armBL: number;
  legFU: number;
  legFL: number;
  legBU: number;
  legBL: number;
};

export const SIZE = { torso: 75, headR: 21, upperArm: 40, foreArm: 36, thigh: 46, shin: 44 };
export const LEG_LEN = SIZE.thigh + SIZE.shin;

export type Pt = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const add = (p: Pt, a: number, len: number): Pt => [p[0] + Math.sin(rad(a)) * len, p[1] + Math.cos(rad(a)) * len];

export const joints = (p: Pose) => {
  const hip: Pt = [0, 0];
  const up = (a: number, len: number): Pt => [Math.sin(rad(a)) * len, -Math.cos(rad(a)) * len];
  const neck = up(p.lean, SIZE.torso);
  const hd = up(p.lean + p.head, SIZE.headR + 3);
  const head: Pt = [neck[0] + hd[0], neck[1] + hd[1]];
  const shoulder = up(p.lean, SIZE.torso * 0.88);
  const elbowF = add(shoulder, p.armFU, SIZE.upperArm);
  const handF = add(elbowF, p.armFL, SIZE.foreArm);
  const elbowB = add(shoulder, p.armBU, SIZE.upperArm);
  const handB = add(elbowB, p.armBL, SIZE.foreArm);
  const kneeF = add(hip, p.legFU, SIZE.thigh);
  const footF = add(kneeF, p.legFL, SIZE.shin);
  const kneeB = add(hip, p.legBU, SIZE.thigh);
  const footB = add(kneeB, p.legBL, SIZE.shin);
  return { hip, neck, head, shoulder, elbowF, handF, elbowB, handB, kneeF, footF, kneeB, footB };
};

export const lerpPose = (a: Pose, b: Pose, t: number): Pose => {
  const k = Math.max(0, Math.min(1, t));
  const s = k * k * (3 - 2 * k);
  const out = {} as Pose;
  (Object.keys(a) as (keyof Pose)[]).forEach((key) => (out[key] = a[key] + (b[key] - a[key]) * s));
  return out;
};

const base: Pose = { lean: 0, head: 0, armFU: 12, armFL: 18, armBU: -12, armBL: -6, legFU: 8, legFL: 2, legBU: -8, legBL: -4 };

export const P = {
  stand: (t = 0): Pose => ({ ...base, lean: 1.5 * Math.sin(t * 2), armFU: 12 + 2 * Math.sin(t * 2), armBU: -12 - 2 * Math.sin(t * 2) }),
  walk: (phase: number, amp = 1): Pose => {
    const s = Math.sin(phase);
    const s2 = -s;
    return {
      lean: 6 * amp, head: 0,
      legFU: 28 * s * amp, legFL: (28 * s - 10 - 30 * Math.max(0, Math.cos(phase))) * amp,
      legBU: 28 * s2 * amp, legBL: (28 * s2 - 10 - 30 * Math.max(0, -Math.cos(phase))) * amp,
      armFU: -26 * s * amp, armFL: (-26 * s + 28) * amp, armBU: 26 * s * amp, armBL: (26 * s + 28) * amp,
    };
  },
  run: (phase: number): Pose => {
    const s = Math.sin(phase);
    return {
      lean: 16, head: -6,
      legFU: 45 * s, legFL: 45 * s - 25 - 45 * Math.max(0, Math.cos(phase)),
      legBU: -45 * s, legBL: -45 * s - 25 - 45 * Math.max(0, -Math.cos(phase)),
      armFU: -50 * s, armFL: -50 * s + 80, armBU: 50 * s, armBL: 50 * s + 80,
    };
  },
  jump: (): Pose => ({ lean: 10, head: 0, armFU: 150, armFL: 165, armBU: 130, armBL: 150, legFU: 60, legFL: -20, legBU: 25, legBL: -55 }),
  tuck: (): Pose => ({ lean: 18, head: 0, armFU: 110, armFL: 140, armBU: 95, armBL: 125, legFU: 95, legFL: -10, legBU: 75, legBL: -30 }),
  sit: (): Pose => ({ lean: -6, head: 0, armFU: 60, armFL: 95, armBU: 50, armBL: 85, legFU: 85, legFL: 15, legBU: 80, legBL: 10 }),
  benchSit: (t = 0): Pose => ({ lean: -4 + Math.sin(t * 2), head: 0, armFU: 40, armFL: 80, armBU: 30, armBL: 70, legFU: 88, legFL: 5, legBU: 84, legBL: 0 }),
  sleepSit: (t = 0): Pose => ({ lean: -10, head: 28 + 3 * Math.sin(t * 1.5), armFU: 55, armFL: 85, armBU: 45, armBL: 80, legFU: 88, legFL: 5, legBU: 84, legBL: 0 }),
  wheee: (t: number): Pose => {
    const w = 10 * Math.sin(t * 18);
    return { lean: -14, head: -10, armFU: 160 + w, armFL: 175 + w, armBU: 150 - w, armBL: 165 - w, legFU: 95, legFL: 30, legBU: 88, legBL: 20 };
  },
  reachUp: (t: number): Pose => ({ ...base, lean: 4, head: -18, armFU: 172 + 3 * Math.sin(t * 9), armFL: 178, legFU: 4, legFL: 0, legBU: -4, legBL: 0 }),
  point: (): Pose => ({ ...base, lean: 6, armFU: 95, armFL: 95 }),
  give: (): Pose => ({ ...base, lean: 10, armFU: 80, armFL: 85 }),
  buy: (): Pose => ({ ...base, lean: 8, armFU: 75, armFL: 90 }),
  crouch: (): Pose => ({ lean: 25, head: 10, armFU: 60, armFL: 40, armBU: 40, armBL: 20, legFU: 100, legFL: -30, legBU: 80, legBL: -45 }),
  hug: (): Pose => ({ lean: 12, head: 8, armFU: 85, armFL: 130, armBU: 75, armBL: 120, legFU: 92, legFL: 0, legBU: -5, legBL: -95 }),
  catch: (): Pose => ({ ...base, lean: -4, head: -10, armFU: 125, armFL: 150, armBU: 115, armBL: 140 }),
  hold: (): Pose => ({ ...base, lean: -3, armFU: 70, armFL: 115, armBU: 60, armBL: 105 }),
  laugh: (t: number): Pose => ({
    ...base, lean: -8 + 5 * Math.sin(t * 22), head: -12, armFU: 35, armFL: 110, armBU: 25, armBL: 100,
  }),
  cry: (t: number): Pose => ({ ...base, lean: 12 + 2 * Math.sin(t * 12), head: 18, armFU: 110, armFL: 237, armBU: 100, armBL: 230 }),
  cheer: (t: number): Pose => ({
    ...base, lean: 2 * Math.sin(t * 6), armFU: 140 + 22 * Math.sin(t * 13), armFL: 160 + 35 * Math.sin(t * 13 + 0.6),
    armBU: 145 - 22 * Math.sin(t * 13), armBL: 165 - 30 * Math.sin(t * 13 + 0.6),
  }),
  wave: (t: number): Pose => ({ ...base, armFU: 150, armFL: 160 + 30 * Math.sin(t * 12) }),
  lookUp: (): Pose => ({ ...base, lean: -6, head: -25 }),
  surprised: (): Pose => ({ ...base, lean: -12, head: -8, armFU: 120, armFL: 150, armBU: 110, armBL: 140 }),
  fly: (t: number): Pose => ({
    // body nearly horizontal; arms reach ahead along the body, legs trail behind
    lean: 72, head: -35, armFU: 110, armFL: 104, armBU: 100, armBL: 96,
    legFU: -66 + 5 * Math.sin(t * 9), legFL: -74, legBU: -76 - 5 * Math.sin(t * 9), legBL: -82,
  }),
  hover: (t: number): Pose => ({ ...base, lean: -4, armFU: 120, armFL: 140, armBU: 110, armBL: 130, legFU: 10 + 4 * Math.sin(t * 4), legFL: -10, legBU: -6, legBL: -20 }),
  strikePose: (t: number): Pose => ({ ...base, lean: -3 + Math.sin(t * 2), head: -6, armFU: 40, armFL: -40, armBU: -40, armBL: 40, legFU: 16, legFL: 8, legBU: -16, legBL: -8 }),
  dance: (t: number): Pose => ({
    ...base, lean: 10 * Math.sin(t * 8), armFU: 120 + 40 * Math.sin(t * 8), armFL: 150, armBU: 120 - 40 * Math.sin(t * 8), armBL: 150,
    legFU: 15 + 15 * Math.sin(t * 8), legFL: 0, legBU: -15 + 15 * Math.sin(t * 8), legBL: -10,
  }),
};

// Arm overrides when the character is carrying something.
export const withBalloonArm = (p: Pose, t: number): Pose => ({ ...p, armBU: 155 + 4 * Math.sin(t * 3), armBL: 172 + 4 * Math.sin(t * 3) });
export const withConeArm = (p: Pose): Pose => ({ ...p, armFU: 40, armFL: 140 });
export const withHoldArms = (p: Pose): Pose => ({ ...p, armFU: 70, armFL: 115, armBU: 60, armBL: 105 });

export const stickPoint = (pose: Pose, name: string): Pt => {
  const j = joints(pose);
  switch (name) {
    case 'handF': return j.handF;
    case 'handB': return j.handB;
    case 'arms': return [(j.handF[0] + j.handB[0]) / 2 + 6, (j.handF[1] + j.handB[1]) / 2 + 22];
    case 'head': return [j.head[0], j.head[1] - SIZE.headR + 4];
    case 'lap': return [26, -6];
    case 'back': return j.shoulder;
    default: return j.handF;
  }
};

// ---------- Puppy ----------
export type PupPose = {
  phase: number; // gait phase
  stride: number; // 0 standing .. 1 full stride
  bob: number; // body lift
  tilt: number; // whole-body tilt (deg)
  headTilt: number;
  ears: number; // 0 perky .. 1 droopy
  tail: number; // tail angle (deg)
  mouth: 'closed' | 'open' | 'tongue';
  tuck: number; // legs tucked (jumping / floating)
  sit: number; // 0..1
  curl: number; // 0..1 (sleeping)
  paddle: number; // paddling legs while floating
};

export const PUP: PupPose = { phase: 0, stride: 0, bob: 0, tilt: 0, headTilt: 0, ears: 0, tail: 20, mouth: 'tongue', tuck: 0, sit: 0, curl: 0, paddle: 0 };

export const pupPoint = (pp: PupPose, name: string): Pt => {
  const lift = -pp.bob;
  switch (name) {
    case 'collar': return [30, -52 + lift + pp.sit * 6];
    case 'mouth': return [60, -50 + lift + pp.sit * 4];
    case 'back': return [0, -60 + lift];
    case 'head': return [36, -84 + lift];
    default: return [30, -52 + lift];
  }
};
