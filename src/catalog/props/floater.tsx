// Things on a string that float: balloon, kite. One factory, different looks and heights.
import React from 'react';
import { EPS, clamp01, lerp, smooth } from '../../engine/evaluate';
import { GROUND } from '../../engine/layout';
import { FLOATER_ACTIONS } from '../actions';
import type { EntityModule, Pt } from '../types';

type Look = React.FC<{ x: number; y: number; color: string; t: number; tilt: number }>;

const makeFloater = (o: {
  kind: string;
  label: string;
  description: string;
  height: number; // how far above the holder's hand it flies
  sway: number;
  windPush: number;
  defaultColor: string;
  stringBottom: number; // where the string attaches on the body (below center)
  Look: Look;
}): EntityModule => ({
  kind: o.kind,
  label: o.label,
  category: 'prop',
  rig: 'none',
  description: o.description,
  actions: FLOATER_ACTIONS,
  points: [],
  z: 9,
  drawsInWorld: true,
  attachPointFor: (parentKind, action) => (parentKind === 'puppy' ? (action === 'tie' ? 'collar' : 'mouth') : 'handB'),
  localPoint: () => [0, 0],
  evaluate: ({ ev, f, prev, seg, t, tl, att }) => {
    const wind = ev.windAt(t);
    const sway = o.sway * Math.sin(t * 3.1) + wind * o.windPush;
    f.rot = 0;
    f.extra = { ...(f.extra ?? {}), tilt: sway * 0.6 };
    if (att) {
      const pt = ev.point(att.parent, att.point, t);
      const parent = ev.frame(att.parent, t);
      const target: Pt = [pt[0] + sway - 6 * parent.facing - (o.kind === 'kite' ? 70 * parent.facing : 0), pt[1] - o.height];
      const start = ev.frame(f.id, att.start - EPS);
      const u = smooth((t - att.start) / 0.35);
      f.x = lerp(start.x, target[0], u);
      f.y = lerp(start.y, target[1], u);
      f.extra = { ...f.extra, ax: pt[0], ay: pt[1] };
      f.attach = att;
      return f;
    }
    f.attach = undefined;
    if (!seg) {
      f.extra = { ...f.extra, ax: f.x + 12, ay: GROUND - 190 }; // held by the stall vendor
      return f;
    }
    if ((seg.action === 'float_away' || seg.action === 'drift_to') && seg.beat.to) {
      const to = ev.resolve(seg.beat.to, seg.start);
      const dur = seg.dur ?? 3;
      const u = clamp01(tl / dur);
      f.x = lerp(prev.x, to.x, smooth(u)) + Math.sin(tl * 2.3) * 22 * Math.sin(u * Math.PI);
      f.y = lerp(prev.y, to.y ?? prev.y - 300, smooth(u)) + Math.sin(tl * 3.1) * 10;
    } else if (seg.action === 'hover') {
      f.y = prev.y + Math.sin(tl * 2) * 8;
    }
    f.extra = { ...f.extra, ax: f.x + 8 * Math.sin(t * 4) - wind * 30, ay: f.y + o.stringBottom + 70 };
    return f;
  },
  Draw: ({ f, t, color }) => {
    const ax = Number(f.extra?.ax ?? f.x);
    const ay = Number(f.extra?.ay ?? f.y + 100);
    const c = color ?? o.defaultColor;
    const bx = f.x;
    const by = f.y + o.stringBottom;
    return (
      <g>
        <path d={`M ${ax} ${ay} Q ${(ax + bx) / 2 + 14} ${(ay + by) / 2 + 10} ${bx} ${by}`} stroke="#555" strokeWidth={2} fill="none" />
        <o.Look x={f.x} y={f.y} color={c} t={t} tilt={Number(f.extra?.tilt ?? 0)} />
      </g>
    );
  },
});

export const balloon = makeFloater({
  kind: 'balloon',
  label: 'Balloon',
  description: 'Helium balloon on a string. Can be bought, tied to a collar, float away and be caught.',
  height: 100,
  sway: 12,
  windPush: 40,
  defaultColor: '#ff4d6d',
  stringBottom: 34,
  Look: ({ x, y, color }) => (
    <g>
      <ellipse cx={x} cy={y} rx={27} ry={33} fill={color} />
      <ellipse cx={x - 9} cy={y - 12} rx={6} ry={9} fill="#fff" opacity={0.5} />
      <polygon points={`${x - 5},${y + 35} ${x + 5},${y + 35} ${x},${y + 28}`} fill={color} />
    </g>
  ),
});

export const kite = makeFloater({
  kind: 'kite',
  label: 'Kite',
  description: 'Diamond kite with a ribbon tail, flies high on a long string. Wind makes it swoop.',
  height: 260,
  sway: 40,
  windPush: 120,
  defaultColor: '#4cc9f0',
  stringBottom: 40,
  Look: ({ x, y, color, t, tilt }) => (
    <g transform={`rotate(${tilt * 0.5} ${x} ${y})`}>
      <path d={`M ${x} ${y + 40} q ${-20 + 14 * Math.sin(t * 6)} 30 ${-4} 60 q ${16 + 10 * Math.sin(t * 6 + 1)} 25 ${2} 50`} stroke="#ff4d6d" strokeWidth={4} fill="none" />
      {[0, 1, 2].map((i) => (
        <path key={i} transform={`translate(${x - 6 + 8 * Math.sin(t * 6 + i)} ${y + 62 + i * 28})`} d="M 0 0 l -8 -6 l 0 12 z M 0 0 l 8 -6 l 0 12 z" fill={['#ffd60a', '#80ed99', '#c77dff'][i]} />
      ))}
      <polygon points={`${x},${y - 46} ${x + 34},${y} ${x},${y + 40} ${x - 34},${y}`} fill={color} stroke="#1d1d24" strokeWidth={3} />
      <polygon points={`${x},${y - 46} ${x + 34},${y} ${x},${y}`} fill="#ffffff" opacity={0.35} />
      <line x1={x} y1={y - 46} x2={x} y2={y + 40} stroke="#1d1d24" strokeWidth={2} />
      <line x1={x - 34} y1={y} x2={x + 34} y2={y} stroke="#1d1d24" strokeWidth={2} />
    </g>
  ),
});
