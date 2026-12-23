// Ice cream cone: hold it, or splat it onto someone's head (where it stays as a silly hat).
import React from 'react';
import { IceCreamFig } from '../../components/Props';
import { EPS, clamp01, lerp, smooth } from '../../engine/evaluate';
import type { EntityModule } from '../types';
import { parseRef } from '../../engine/schema';

export const icecream: EntityModule = {
  kind: 'icecream',
  label: 'Ice cream',
  category: 'prop',
  rig: 'none',
  description: 'Ice cream cone. Bought into a hand; can `splat` onto a head and stay there upside down.',
  actions: {
    attach: { help: 'move into `target` (usually who.handF)', dur: 0.35, attach: true },
    splat: { help: 'fly onto `target` (who.head) and stick there', dur: 0.45, sfx: 'splat', attach: true },
    hide: { help: 'disappear', move: true },
  },
  points: [],
  z: 8,
  attachPointFor: (_p, action) => (action === 'splat' ? 'head' : 'handF'),
  localPoint: () => [0, 0],
  evaluate: ({ ev, f, prev, seg, t, tl, att }) => {
    f.extra = { ...(f.extra ?? {}), onHead: false, spin: 0 };
    if (seg?.action === 'hide') {
      f.visible = false;
      return f;
    }
    if (seg?.action === 'splat' && seg.beat.target && !att) {
      const dur = seg.dur ?? 0.45;
      const [pid, pnt] = parseRef(seg.beat.target)!.name.split('.');
      const end = ev.point(pid, pnt ?? 'head', seg.start + dur);
      const u = clamp01(tl / dur);
      f.x = lerp(prev.x, end[0], u);
      f.y = lerp(prev.y, end[1], u) - Math.sin(u * Math.PI) * 140;
      f.extra = { onHead: false, spin: u * 540 };
      return f;
    }
    if (att) {
      const pt = ev.point(att.parent, att.point, t);
      const parent = ev.frame(att.parent, t);
      const pose = parent.pose as { lean?: number; head?: number } | undefined;
      f.x = pt[0];
      f.y = pt[1];
      f.rot = parent.rot + (att.point === 'head' ? ((pose?.lean ?? 0) + (pose?.head ?? 0)) * parent.facing : 0);
      f.facing = parent.facing;
      f.extra = { onHead: att.point === 'head', spin: 0 };
      if (att.point !== 'head') {
        const start = ev.frame(f.id, att.start - EPS);
        const u = smooth((t - att.start) / 0.35);
        f.x = lerp(start.x, pt[0], u);
        f.y = lerp(start.y, pt[1], u);
      }
      f.attach = att;
    }
    return f;
  },
  Draw: ({ f }) => <IceCreamFig onHead={Boolean(f.extra?.onHead)} spin={Number(f.extra?.spin ?? 0)} />,
};
