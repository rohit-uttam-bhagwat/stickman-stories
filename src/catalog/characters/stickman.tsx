// Stickman characters (adult + kid) built from one factory. Costumes come from the cast `outfit`.
import React from 'react';
import { StickmanFig } from '../../components/Characters';
import type { EvalCtx } from '../../engine/evaluate';
import { MOVES } from '../../engine/evaluate';
import { LEG_LEN, P, Pose, joints, lerpPose, stickPoint, withBalloonArm, withConeArm, withHoldArms } from '../../engine/rigs';
import { PERSON_ACTIONS } from '../actions';
import type { EntityModule, Outfit } from '../types';

const personPose = (c: EvalCtx): { pose: Pose; dy?: number } => {
  const { f, action, tl, t, att, u, travel, ev } = c;
  let pose: Pose;
  switch (action) {
    case 'walk': pose = u < 1 ? P.walk((travel / 48) * Math.PI) : P.stand(t); break;
    case 'hop_walk': pose = u < 1 ? lerpPose(P.walk((travel / 46) * Math.PI), P.cheer(t), 0.25) : P.stand(t); break;
    case 'run': pose = u < 1 ? P.run((travel / 70) * Math.PI) : P.stand(t); break;
    case 'fly': pose = u < 1 ? lerpPose(P.jump(), P.fly(t), tl / 0.25) : f.airborne ? P.hover(t) : P.stand(t); break;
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
    case 'look_around':
      pose = { ...P.stand(t), lean: 4 * Math.sin(tl * 4) };
      if (Math.sin(tl * 3) < 0) f.facing = (-f.facing) as 1 | -1;
      break;
    case 'wheee': pose = P.wheee(t); break;
    case 'surprised': pose = P.surprised(); break;
    case 'dance': pose = P.dance(t); break;
    case 'strike_pose': pose = lerpPose(P.stand(t), P.strikePose(t), tl / 0.3); break;
    case 'sit': pose = lerpPose(P.stand(t), P.benchSit(t), tl / 0.5); break;
    case 'sleep': pose = f.seated ? P.sleepSit(t) : { ...P.stand(t), head: 25 }; break;
    default: pose = f.airborne ? P.hover(t) : P.stand(t);
  }
  if (f.airborne && !MOVES.has(action) && action !== 'fly') {
    const h = P.hover(t);
    pose = { ...pose, legFU: h.legFU, legFL: h.legFL, legBU: h.legBU, legBL: h.legBL };
  }
  if (f.seated && action !== 'sit' && action !== 'sleep') {
    const s = P.benchSit(t);
    pose = { ...pose, legFU: s.legFU, legFL: s.legFL, legBU: s.legBU, legBL: s.legBL };
  }
  if (att && ev.n.kinds[att.parent] === 'cart' && action !== 'ride') {
    const s = P.sit();
    pose = { ...pose, legFU: s.legFU, legFL: s.legFL, legBU: s.legBU, legBL: s.legBL };
  }
  for (const cr of ev.carried(f.id, t)) {
    const ck = ev.mod(cr.child);
    if (cr.point === 'arms') pose = withHoldArms(pose);
    else if (cr.point === 'handB' && ck.kind !== 'icecream' && action !== 'cheer') pose = withBalloonArm(pose, t);
    else if (cr.point === 'handF' && ck.kind === 'icecream') pose = withConeArm(pose);
  }
  if (action === 'cry') pose = P.cry(t);
  // Ground correction so crouching/kneeling keeps the feet planted
  const j = joints(pose);
  const lowest = Math.max(j.footF[1], j.footB[1], j.kneeF[1] + 4, j.kneeB[1] + 4);
  return { pose, dy: (LEG_LEN - 0.5 - lowest) * f.scale };
};

const makePerson = (kind: string, label: string, scale: number, description: string, defaultOutfit?: Outfit): EntityModule => ({
  kind,
  label,
  category: 'character',
  rig: 'biped',
  description,
  actions: PERSON_ACTIONS,
  points: ['handF', 'handB', 'arms', 'head', 'lap', 'back'],
  scale,
  supportsOutfit: true,
  z: kind === 'kid' ? 6.0 : 6.1,
  groundY: (g) => g - LEG_LEN * scale + (scale === 1 ? 3 : 2),
  attachPointFor: (parentKind) => (parentKind === 'cart' ? 'seat1' : 'arms'),
  pose: personPose,
  localPoint: (f, name) => stickPoint((f.pose as Pose) ?? P.stand(), name),
  Draw: ({ f, t, night, color, outfit }) => (
    <StickmanFig pose={(f.pose as Pose) ?? P.stand(t)} face={f.face} t={t} outline={night} color={color} outfit={outfit ?? defaultOutfit} />
  ),
});

export const stickman = makePerson('stickman', 'Stickman', 1, 'Adult stickman hero. Supports outfits (hat, cape, mask, emblem).');
export const kid = makePerson('kid', 'Kid', 0.7, 'Small stickman child (70% size), orange cap by default. Supports outfits.', { hat: 'cap', hatColor: '#ff9f1c' });
