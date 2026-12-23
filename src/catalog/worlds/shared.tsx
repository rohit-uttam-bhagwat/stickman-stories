// Reusable scenery building blocks for worlds.
import React from 'react';
import { interpolateColors } from 'remotion';
import { StickmanFig } from '../../components/Characters';
import { GROUND } from '../../engine/layout';
import { P } from '../../engine/rigs';
import type { Outfit } from '../types';

// Time-of-day color: L = 0 day, 1 dusk, 2 night.
export const tod = (L: number, day: string, dusk: string, night: string) => interpolateColors(L, [0, 1, 2], [day, dusk, night]);
export const nightAmt = (L: number) => Math.max(0, Math.min(1, L - 1));

export const makeSky = (o: { sunX?: number; moonX?: number; day?: [string, string]; dusk?: [string, string]; night?: [string, string] } = {}) => {
  const { sunX = 1660, moonX = 300, day = ['#4fbef7', '#c7efff'], dusk = ['#ff8f6b', '#ffd59a'], night = ['#0c1238', '#2f2a6e'] } = o;
  const Sky: React.FC<{ L: number; t: number }> = ({ L, t }) => {
    const n = nightAmt(L);
    const sunY = 170 + L * 420;
    return (
      <>
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={tod(L, day[0], dusk[0], night[0])} />
            <stop offset="1" stopColor={tod(L, day[1], dusk[1], night[1])} />
          </linearGradient>
          <radialGradient id="glow">
            <stop offset="0" stopColor="#fff3b0" stopOpacity="0.9" />
            <stop offset="1" stopColor="#fff3b0" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width={1920} height={1080} fill="url(#sky)" />
        {Array.from({ length: 80 }).map((_, i) => (
          <circle key={i} cx={(i * 397) % 1920} cy={(i * 151) % 600} r={1.2 + (i % 3) * 0.7} fill="#fff" opacity={n * (0.6 + 0.4 * Math.sin(t * 5 + i))} />
        ))}
        <circle cx={sunX} cy={sunY} r={70} fill={tod(L, '#ffe066', '#ffb347', '#ffb347')} opacity={Math.max(0, 1 - L * 0.9)} />
        <circle cx={sunX} cy={sunY} r={140} fill="url(#glow)" opacity={Math.max(0, 0.6 - L * 0.5)} />
        <path d={`M ${moonX} 102 A 48 48 0 1 0 ${moonX + 44} 168 A 44 44 0 1 1 ${moonX} 102 Z`} fill="#fdf6d8" opacity={n} />
      </>
    );
  };
  return Sky;
};

export const Cloud: React.FC<{ x: number; y: number; s: number; o: number }> = ({ x, y, s, o }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill="#ffffff" opacity={o}>
    <ellipse cx={0} cy={0} rx={70} ry={34} />
    <ellipse cx={-55} cy={12} rx={50} ry={26} />
    <ellipse cx={58} cy={14} rx={55} ry={24} />
    <ellipse cx={10} cy={-24} rx={42} ry={32} />
  </g>
);

export const Clouds: React.FC<{ L: number; t: number; count?: number }> = ({ L, t, count = 12 }) => (
  <>
    {Array.from({ length: count }).map((_, i) => (
      <Cloud key={i} x={i * 560 - 300 + t * 14 * (1 + (i % 3))} y={110 + (i % 3) * 60} s={0.8 + (i % 2) * 0.3} o={1 - nightAmt(L) * 0.8} />
    ))}
  </>
);

export const Tree: React.FC<{ x: number; s?: number; L: number }> = ({ x, s = 1, L }) => {
  const leaf = tod(L, '#3dbb63', '#6b8f3a', '#1d4d3a');
  return (
    <g transform={`translate(${x} ${GROUND}) scale(${s})`}>
      <rect x={-9} y={-90} width={18} height={90} fill="#8a5a3b" />
      <circle cx={0} cy={-120} r={52} fill={leaf} />
      <circle cx={-34} cy={-92} r={36} fill={leaf} />
      <circle cx={34} cy={-92} r={36} fill={leaf} />
    </g>
  );
};

export const Palm: React.FC<{ x: number; s?: number; L: number; t: number }> = ({ x, s = 1, L, t }) => {
  const leaf = tod(L, '#2fb36b', '#5f8f3a', '#17483a');
  const trunk = tod(L, '#b5835a', '#a0704a', '#4a3a3a');
  const sway = Math.sin(t * 1.5 + x) * 4;
  return (
    <g transform={`translate(${x} ${GROUND}) scale(${s})`}>
      <path d={`M -8 0 Q 10 -120 ${sway} -250 L ${sway + 14} -250 Q 24 -120 8 0 Z`} fill={trunk} />
      {[-150, -110, -60, -20, 20, 60].map((a, i) => (
        <path key={i} transform={`translate(${sway + 7} -252) rotate(${a + sway})`} d="M 0 0 Q 60 -30 120 10 Q 60 -8 0 0 Z" fill={leaf} />
      ))}
      <circle cx={sway + 2} cy={-245} r={9} fill="#6b4423" />
      <circle cx={sway + 14} cy={-240} r={9} fill="#6b4423" />
    </g>
  );
};

export const Lamp: React.FC<{ x: number; L: number }> = ({ x, L }) => {
  const n = Math.max(0, Math.min(1, L - 0.6));
  return (
    <g>
      {n > 0 && <circle cx={x} cy={GROUND - 190} r={80} fill="url(#glow)" opacity={n} />}
      <rect x={x - 4} y={GROUND - 180} width={8} height={180} fill="#2f3a4a" />
      <circle cx={x} cy={GROUND - 190} r={16} fill={tod(L, '#e9eef5', '#ffe9a0', '#ffe9a0')} stroke="#2f3a4a" strokeWidth={4} />
    </g>
  );
};

export const Bunting: React.FC<{ x1: number; x2: number; y: number; t: number }> = ({ x1, x2, y, t }) => {
  const colors = ['#ff4d6d', '#ffd60a', '#4cc9f0', '#80ed99', '#c77dff'];
  const n = Math.floor((x2 - x1) / 44);
  return (
    <g>
      <path d={`M ${x1} ${y} Q ${(x1 + x2) / 2} ${y + 100} ${x2} ${y}`} stroke="#555" strokeWidth={2} fill="none" />
      {Array.from({ length: n }).map((_, i) => {
        const u = (i + 0.5) / n;
        const fx = x1 + (x2 - x1) * u;
        const fy = y + Math.sin(u * Math.PI) * 50;
        const sw = Math.sin(t * 3 + i) * 4;
        return <polygon key={i} points={`${fx - 14},${fy} ${fx + 14},${fy} ${fx + sw},${fy + 30}`} fill={colors[i % 5]} />;
      })}
    </g>
  );
};

export const Vendor: React.FC<{ x: number; t: number; color: string; outfit: Outfit }> = ({ x, t, color, outfit }) => {
  const pose = { ...P.stand(t), armFU: 20, armFL: 30, armBU: 150, armBL: 170 };
  return (
    <g transform={`translate(${x} ${GROUND - 90}) scale(-1 1)`}>
      <StickmanFig pose={pose} face="happy" t={t + 3} color={color} outfit={outfit} />
    </g>
  );
};

export const Stall: React.FC<{ x: number; label: string; stripe: string; L: number; children?: React.ReactNode }> = ({ x, label, stripe, children, L }) => {
  const wood = tod(L, '#ffd6a5', '#f2b98c', '#7d6a8a');
  return (
    <g>
      {children}
      <rect x={x - 90} y={GROUND - 100} width={220} height={100} fill={wood} stroke="#c9845b" strokeWidth={4} />
      <rect x={x - 100} y={GROUND - 250} width={10} height={250} fill="#c9845b" />
      <rect x={x + 130} y={GROUND - 250} width={10} height={250} fill="#c9845b" />
      {Array.from({ length: 7 }).map((_, i) => (
        <path key={i} d={`M ${x - 110 + i * 37} ${GROUND - 260} l 37 0 l 0 34 q -18 14 -37 0 z`} fill={i % 2 ? '#ffffff' : stripe} />
      ))}
      <text x={x + 20} y={GROUND - 40} fontFamily="Fredoka, Arial, sans-serif" fontSize={28} fill="#a0603a" textAnchor="middle" fontWeight={700}>
        {label}
      </text>
    </g>
  );
};

export const Bench: React.FC<{ x: number; seatY: number }> = ({ x, seatY }) => (
  <g>
    <rect x={x - 70} y={seatY} width={140} height={12} rx={4} fill="#a0603a" />
    <rect x={x - 70} y={seatY - 40} width={140} height={10} rx={4} fill="#a0603a" />
    <rect x={x - 60} y={seatY} width={8} height={GROUND - seatY} fill="#5a3a1c" />
    <rect x={x + 52} y={seatY} width={8} height={GROUND - seatY} fill="#5a3a1c" />
    <rect x={x - 62} y={seatY - 40} width={6} height={40} fill="#5a3a1c" />
    <rect x={x + 56} y={seatY - 40} width={6} height={40} fill="#5a3a1c" />
  </g>
);

export type Walker = { x0: number; v: number; range: number; c: string };
// Small background walkers to make a place feel alive.
export const Extras: React.FC<{ t: number; L: number; people: Walker[] }> = ({ t, L, people }) => (
  <g opacity={0.8}>
    {people.map((p, i) => {
      const span = p.range * 2;
      const raw = (t * Math.abs(p.v) + i * 97) % span;
      const goingRight = raw < p.range ? p.v > 0 : p.v < 0;
      const off = raw < p.range ? raw : span - raw;
      const x = p.x0 + (p.v > 0 ? off : -off);
      return (
        <g key={i} transform={`translate(${x} ${GROUND - 66}) scale(${goingRight ? 0.72 : -0.72} 0.72)`}>
          <StickmanFig pose={P.walk(t * 7 + i, 0.8)} face="happy" t={t + i} color={interpolateColors(L, [0, 2], [p.c, '#3c3a5a'])} />
        </g>
      );
    })}
  </g>
);
