// Roller-coaster cart. Needs a world with a "track" feature.
import React from 'react';
import { CartFig } from '../../components/Props';
import { smooth } from '../../engine/evaluate';
import type { EntityModule } from '../types';

export const cart: EntityModule = {
  kind: 'cart',
  label: 'Coaster cart',
  category: 'prop',
  rig: 'none',
  description: 'Two-seat roller-coaster cart (seat1 for a person, seat2 for a pet). Rides the world track.',
  actions: {
    wait: { help: 'wait at the station' },
    ride: { help: 'ride the whole track over `dur` seconds (peak 38%, drop bottom 55%, second hill 72%)' },
    reset: { help: 'go back to the station for another ride: rolls back empty over `dur` seconds, or snaps back if no `dur`' },
  },
  points: ['seat1', 'seat2'],
  requires: ['track'],
  z: 5,
  localPoint: (_f, name) => (name === 'seat2' ? [42, -16] : [-30, -46]),
  evaluate: ({ ev, f, prev, seg, tl }) => {
    const track = ev.world.track!;
    if (seg?.action === 'ride') f.x = track.rideX(tl / (seg.dur ?? 8));
    if (seg?.action === 'reset') f.x = seg.dur ? prev.x + (track.startX - prev.x) * smooth(tl / seg.dur) : track.startX;
    f.y = track.y(f.x);
    f.rot = track.angle(f.x);
    f.facing = 1;
    return f;
  },
  Draw: () => <CartFig />,
};
