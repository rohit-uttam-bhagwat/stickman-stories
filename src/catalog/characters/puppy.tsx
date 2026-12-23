// Pip-style puppy: a quadruped sidekick that can leap to air anchors, float, be held and nap on laps.
import React from 'react';
import { PuppyFig } from '../../components/Characters';
import { PUP, PupPose, pupPoint } from '../../engine/rigs';
import { PET_ACTIONS } from '../actions';
import type { EntityModule } from '../types';

export const puppy: EntityModule = {
  kind: 'puppy',
  label: 'Puppy',
  category: 'character',
  rig: 'quadruped',
  description: 'Small floppy-eared puppy sidekick. Expressive tail and ears; can be held, ride, nap on a lap.',
  actions: PET_ACTIONS,
  points: ['collar', 'mouth', 'back', 'head'],
  speeds: { walk: 240, run: 560, hop_walk: 260 },
  z: 6.2,
  attachPointFor: (parentKind, action) => (parentKind === 'cart' ? 'seat2' : action === 'lap' ? 'lap' : 'arms'),
  pose: ({ f, action, tl, t, att, u, travel, ev }) => {
    const p: PupPose = { ...PUP, tail: 25 + 28 * Math.sin(t * 16), phase: 0, bob: 1.5 * Math.sin(t * 3) };
    const sad = f.face === 'sad';
    if (sad) Object.assign(p, { ears: 1, tail: -25, headTilt: 22, mouth: 'closed' });
    switch (action) {
      case 'walk': case 'run': case 'hop_walk':
        if (u < 1) Object.assign(p, { stride: action === 'run' ? 1 : 0.75, phase: (travel / (action === 'run' ? 40 : 28)) * Math.PI, bob: Math.abs(Math.sin((travel / 28) * Math.PI)) * 3 });
        if (action === 'hop_walk' && u < 1) p.tuck = 0.4;
        break;
      case 'jump': case 'jump_over': case 'leap': case 'hop_out':
        p.tuck = Math.sin(Math.max(0, Math.min(1, u)) * Math.PI); p.tail = 60; p.mouth = 'open';
        break;
      case 'float': Object.assign(p, { stride: 1, phase: t * 18, paddle: 1, mouth: 'open', tail: 60 + 20 * Math.sin(t * 20) }); break;
      case 'sit': case 'ride': p.sit = 1; break;
      case 'laugh': Object.assign(p, { mouth: 'open', tilt: 12 * Math.sin(t * 20), sit: 1, bob: 3 * Math.abs(Math.sin(t * 20)) }); break;
      case 'sad': Object.assign(p, { ears: 1, tail: -30, headTilt: 26, sit: 1, mouth: 'closed' }); break;
      case 'look_up': Object.assign(p, { headTilt: -30, sit: 1 }); break;
      case 'bark': Object.assign(p, { headTilt: -14, mouth: Math.sin(tl * 25) > 0 ? 'open' : 'closed' }); break;
      case 'hop': Object.assign(p, { tuck: 0.6, mouth: 'tongue', tail: 50 + 30 * Math.sin(t * 22) }); break;
      case 'held': Object.assign(p, { tuck: 0.5, tail: 40 + 35 * Math.sin(t * 22), mouth: 'tongue', tilt: -8 }); break;
      case 'lap': case 'sleep': p.curl = action === 'sleep' || tl > 0.4 ? 1 : 0; p.mouth = 'closed'; break;
      case 'give': Object.assign(p, { headTilt: 12 }); break;
      case 'bump': Object.assign(p, { stride: 1, phase: t * 20, mouth: 'tongue' }); break;
      case 'dig': Object.assign(p, { headTilt: 30, tilt: 14, stride: 0.6, phase: t * 30, tail: 40 + 30 * Math.sin(t * 20) }); break;
    }
    if (att && ev.n.kinds[att.parent] === 'cart') p.sit = 1;
    if (ev.carried(f.id, t).some((c) => c.point === 'mouth')) p.mouth = 'closed';
    if (sad && action !== 'sad') { p.ears = 1; p.tail = -20; }
    return { pose: p };
  },
  localPoint: (f, name) => pupPoint((f.pose as PupPose) ?? PUP, name),
  Draw: ({ f, t, night }) => <PuppyFig p={(f.pose as PupPose) ?? PUP} face={f.face} t={t} outline={night} />,
};
