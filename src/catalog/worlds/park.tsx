// FUNLAND theme park: gate, balloon + ice cream stalls, lawn, path, roller coaster, castle plaza.
import React from 'react';
import { GROUND, makeTrack } from '../../engine/layout';
import type { WorldModule } from '../types';
import { Bench, Bunting, Clouds, Extras, Lamp, Stall, Tree, Vendor, makeSky, nightAmt, tod } from './shared';

const track = makeTrack(
  [[4450, 820], [4750, 820], [5150, 440], [5500, 830], [5800, 600], [6100, 800], [6560, 800]],
  [[0, 4750, 'linear'], [0.38, 5150, 'inOut'], [0.55, 5500, 'in'], [0.72, 5800, 'out'], [1, 6380, 'out']],
  'peak at 38% of the ride, bottom of the big drop at 55%, second hill at 72%',
);

const seats = [
  { x: 3950, seatY: GROUND - 58 },
  { x: 7620, seatY: GROUND - 58 },
];

const Castle: React.FC<{ x: number; L: number; t: number }> = ({ x, L, t }) => {
  const n = nightAmt(L);
  const wall = tod(L, '#f4e6f7', '#f0c8b8', '#6d5d97');
  const roof = tod(L, '#7b6cf6', '#8a5cc2', '#3b2f7a');
  const trim = tod(L, '#e0c8ee', '#e0a8a0', '#54467e');
  const win = tod(L, '#9ad0ff', '#ffd76a', '#ffd76a');
  const tower = (cx: number, w: number, h: number) => {
    const top = GROUND - 40 - h;
    return (
      <g key={cx}>
        <rect x={cx - w / 2} y={top} width={w} height={h} fill={wall} />
        <rect x={cx - w / 2 - 6} y={top - 10} width={w + 12} height={14} fill={trim} />
        <polygon points={`${cx - w / 2 - 10},${top - 8} ${cx + w / 2 + 10},${top - 8} ${cx},${top - w * 1.6}`} fill={roof} />
        <line x1={cx} y1={top - w * 1.6} x2={cx} y2={top - w * 1.6 - 34} stroke="#555" strokeWidth={3} />
        <path d={`M ${cx} ${top - w * 1.6 - 34} q 14 ${-4 + 4 * Math.sin(t * 6 + cx)} 28 0 l 0 14 q -14 ${4 * Math.sin(t * 6 + cx)} -28 0 z`} fill="#ff6b8b" />
        <rect x={cx - 8} y={top + 30} width={16} height={26} rx={8} fill={win} />
      </g>
    );
  };
  return (
    <g transform={`translate(${x} 0)`}>
      {n > 0 && <ellipse cx={0} cy={GROUND - 260} rx={380} ry={300} fill="url(#glow)" opacity={n * 0.35} />}
      <rect x={-260} y={GROUND - 220} width={520} height={180} fill={wall} />
      {Array.from({ length: 13 }).map((_, i) => <rect key={i} x={-260 + i * 41} y={GROUND - 236} width={24} height={20} fill={wall} />)}
      {[tower(-230, 70, 290), tower(230, 70, 290), tower(-110, 80, 380), tower(110, 80, 380), tower(0, 110, 470)]}
      <path d={`M -50 ${GROUND - 40} L -50 ${GROUND - 120} Q 0 ${GROUND - 175} 50 ${GROUND - 120} L 50 ${GROUND - 40} Z`} fill={roof} />
    </g>
  );
};

const FerrisWheel: React.FC<{ x: number; t: number; L: number }> = ({ x, t, L }) => {
  const n = nightAmt(L);
  const cy = 460;
  const r = 250;
  const rot = t * 18;
  const steel = tod(L, '#ffffff', '#ffe4d6', '#c9c3ff');
  const colors = ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#c77dff', '#ff9f43', '#00c2c7', '#ff7eb6'];
  return (
    <g>
      <line x1={x - 150} y1={GROUND} x2={x} y2={cy} stroke={steel} strokeWidth={14} />
      <line x1={x + 150} y1={GROUND} x2={x} y2={cy} stroke={steel} strokeWidth={14} />
      <g transform={`rotate(${rot} ${x} ${cy})`}>
        <circle cx={x} cy={cy} r={r} stroke={steel} strokeWidth={8} fill="none" />
        <circle cx={x} cy={cy} r={r * 0.6} stroke={steel} strokeWidth={4} fill="none" />
        {colors.map((_, i) => {
          const a = (i / 8) * Math.PI * 2;
          return <line key={i} x1={x} y1={cy} x2={x + Math.cos(a) * r} y2={cy + Math.sin(a) * r} stroke={steel} strokeWidth={4} />;
        })}
        {n > 0 && Array.from({ length: 32 }).map((_, i) => {
          const a = (i / 32) * Math.PI * 2;
          return <circle key={i} cx={x + Math.cos(a) * r} cy={cy + Math.sin(a) * r} r={5} fill={colors[i % 8]} opacity={n} />;
        })}
      </g>
      {colors.map((c, i) => {
        const a = (i / 8) * Math.PI * 2 + (rot * Math.PI) / 180;
        const gx = x + Math.cos(a) * r;
        const gy = cy + Math.sin(a) * r;
        return (
          <g key={i}>
            <line x1={gx} y1={gy} x2={gx} y2={gy + 18} stroke="#444" strokeWidth={3} />
            <rect x={gx - 26} y={gy + 16} width={52} height={36} rx={10} fill={c} />
          </g>
        );
      })}
      <circle cx={x} cy={cy} r={18} fill="#ff6b8b" />
    </g>
  );
};

const Tent: React.FC<{ x: number; L: number }> = ({ x, L }) => {
  const red = tod(L, '#ef476f', '#e0605e', '#7a2d4a');
  const white = tod(L, '#fff8f0', '#ffe2c8', '#8d86b0');
  return (
    <g transform={`translate(${x} ${GROUND})`}>
      {Array.from({ length: 8 }).map((_, i) => (
        <polygon key={i} points={`${-260 + i * 65},0 ${-260 + (i + 1) * 65},0 0,-330`} fill={i % 2 ? red : white} />
      ))}
      <rect x={-260} y={-120} width={520} height={120} fill={white} />
      {Array.from({ length: 8 }).map((_, i) => <rect key={i} x={-260 + i * 65} y={-120} width={32} height={120} fill={red} />)}
      <path d="M -50 0 L -50 -90 Q 0 -130 50 -90 L 50 0 Z" fill="#3a2f5c" />
      <line x1={0} y1={-330} x2={0} y2={-390} stroke="#555" strokeWidth={4} />
      <polygon points="0,-390 40,-378 0,-366" fill="#ffd60a" />
    </g>
  );
};

export const park: WorldModule = {
  id: 'park',
  label: 'FUNLAND theme park',
  description: 'A sunny theme park: entrance arch, balloon and ice cream stalls, a lawn, a path with a bench, a roller coaster and a castle plaza with a fountain.',
  features: ['track'],
  track,
  seats,
  locations: {
    gate: { x: 450, label: 'Park entrance with a big arch' },
    balloon_stall: { x: 1500, label: 'Balloon stall with a vendor' },
    snack_stall: { x: 2400, label: 'Ice cream stall with a vendor' },
    lawn: { x: 3150, label: 'Open lawn with trees (good for wind)' },
    path: { x: 3950, label: 'Park path with a bench to jump over' },
    coaster: { x: 5400, label: 'Roller coaster with station and exit platform' },
    plaza: { x: 7300, label: 'Castle plaza with a bench and fountain' },
  },
  anchors: {
    'gate.start': { x: -250, note: 'off-screen left, before the gate' },
    'gate.inside': { x: 760, note: 'just inside the entrance arch' },
    'balloon_stall.front': { x: 1420, note: 'customer spot at the balloon stall' },
    'balloon_stall.bunch': { x: 1545, y: GROUND - 330, note: 'vendor balloon bunch (balloons start here)' },
    'snack_stall.front': { x: 2320, note: 'customer spot at the ice cream stall' },
    'snack_stall.counter': { x: 2445, y: GROUND - 112, note: 'ice cream on the counter (ice cream starts here)' },
    'lawn.center': { x: 3150, note: 'middle of the lawn' },
    'path.before_bench': { x: 3790, note: 'just before the path bench' },
    'path.bench': { x: 3950, note: 'the path bench (jump over it, or sit)' },
    'path.after_bench': { x: 4140, note: 'just after the path bench' },
    'coaster.station': { x: 4640, note: 'boarding spot next to the waiting cart' },
    'coaster.cart': { x: track.startX, note: 'where the coaster cart waits (cart starts here)' },
    'coaster.exit_ground': { x: 6650, note: 'ground just past the exit platform' },
    'plaza.center': { x: 7020, note: 'castle plaza center' },
    'plaza.kid': { x: 7235, note: 'spot just left of the fountain' },
    'plaza.bench': { x: 7620, note: 'plaza bench (sit here)' },
    'sky.over_lawn': { x: 3380, y: 430, note: 'in the air above the lawn' },
    'sky.over_path': { x: 3980, y: 300, note: 'high above the path' },
    'sky.low_lawn': { x: 3300, y: 640, note: 'low in the air above the lawn (a puppy can leap to it)' },
    'sky.low_path': { x: 4150, y: 620, note: 'low in the air just past the path bench (a puppy can leap to it)' },
    'coaster.peak_air': { x: 5150, y: 200, note: 'just above the coaster peak' },
    'coaster.hill2_air': { x: 5800, y: 390, note: 'just above the second coaster hill' },
  },
  defaultCast: { stickman: 'gate.start', puppy: 'gate.start-120', balloon: 'balloon_stall.bunch', icecream: 'snack_stall.counter', cart: 'coaster.cart' },
  Sky: makeSky(),
  Far: ({ L, t }) => {
    const hill = tod(L, '#a8e6a1', '#c9a66b', '#1f3a4a');
    const hill2 = tod(L, '#8fd694', '#b08d57', '#18303e');
    return (
      <g>
        <Clouds L={L} t={t} />
        {Array.from({ length: 16 }).map((_, k) => {
          const i = k - 2;
          return <ellipse key={i} cx={i * 520} cy={GROUND + 40} rx={420} ry={210} fill={i % 2 ? hill : hill2} />;
        })}
        <Castle x={2250} L={L} t={t} />
      </g>
    );
  },
  Mid: ({ L, t }) => (
    <g>
      <FerrisWheel x={620} t={t} L={L} />
      <Tent x={2350} L={L} />
      {[1250, 1750, 2900, 3500, 4300].map((x, i) => <Tree key={x} x={x} s={0.75 + (i % 2) * 0.15} L={L} />)}
    </g>
  ),
  Ground: ({ L, t }) => {
    const grass = tod(L, '#7ed957', '#8fb34a', '#24513b');
    const path = tod(L, '#f2d6a2', '#e8bf8a', '#6c5c7a');
    const rail = tod(L, '#e63946', '#e85d5d', '#ff7aa2');
    const support = tod(L, '#8d99ae', '#9a8a8e', '#4a5068');
    const bunchX = 1545;
    const bunchY = GROUND - 330;
    const trackPts: string[] = [];
    for (let x = track.pts[0][0]; x <= track.pts[track.pts.length - 1][0]; x += 6) trackPts.push(`${x},${track.y(x).toFixed(1)}`);
    return (
      <g>
        <rect x={-3000} y={GROUND} width={14000} height={1400} fill={grass} />
        <rect x={-3000} y={GROUND + 8} width={14000} height={64} fill={path} />
        {Array.from({ length: 60 }).map((_, i) => (
          <path key={i} d={`M ${i * 173 - 400} ${GROUND + 110} l 6 -16 l 6 16`} stroke={tod(L, '#5cb83c', '#6f9a3a', '#1b4030')} strokeWidth={3} fill="none" />
        ))}
        {/* Entrance arch */}
        <g>
          <rect x={160} y={GROUND - 380} width={40} height={380} fill="#5b3cc4" />
          <rect x={720} y={GROUND - 380} width={40} height={380} fill="#5b3cc4" />
          <path d={`M 140 ${GROUND - 380} Q 460 ${GROUND - 520} 780 ${GROUND - 380} L 780 ${GROUND - 330} Q 460 ${GROUND - 470} 140 ${GROUND - 330} Z`} fill="#ffd60a" stroke="#5b3cc4" strokeWidth={6} />
          <text x={460} y={GROUND - 395} textAnchor="middle" fontFamily="Fredoka, Arial, sans-serif" fontWeight={700} fontSize={56} fill="#5b3cc4">FUNLAND</text>
          {[180, 740].map((bx) => <circle key={bx} cx={bx} cy={GROUND - 395} r={18} fill="#ff4d6d" />)}
        </g>
        <Bunting x1={780} x2={1300} y={GROUND - 330} t={t} />
        <Bunting x1={1700} x2={2200} y={GROUND - 330} t={t} />
        <Stall x={1530} label="BALLOONS" stripe="#ff6b8b" L={L}>
          <Vendor x={1580} t={t} color="#3a2f5c" outfit={{ hat: 'cap', hatColor: '#ff6b8b' }} />
          {['#ffd60a', '#4cc9f0', '#80ed99', '#c77dff'].map((c, i) => {
            const bx = bunchX - 30 + i * 32 + 6 * Math.sin(t * 2 + i);
            const by = bunchY - 30 - (i % 2) * 40;
            return (
              <g key={c}>
                <path d={`M 1592 ${GROUND - 190} Q ${bx + 10} ${by + 80} ${bx} ${by + 34}`} stroke="#555" strokeWidth={2} fill="none" />
                <ellipse cx={bx} cy={by} rx={25} ry={31} fill={c} />
                <ellipse cx={bx - 8} cy={by - 11} rx={5} ry={8} fill="#fff" opacity={0.5} />
              </g>
            );
          })}
        </Stall>
        <Stall x={2430} label="ICE CREAM" stripe="#4cc9f0" L={L}>
          <Vendor x={2480} t={t} color="#2d4a6b" outfit={{ hat: 'cap', hatColor: '#4cc9f0' }} />
          <g transform={`translate(2430 ${GROUND - 300})`}>
            <polygon points="-22,0 22,0 0,60" fill="#e9b872" stroke="#b07a35" strokeWidth={3} />
            <circle cx={0} cy={-14} r={26} fill="#ffb3c6" stroke="#e5738f" strokeWidth={3} />
          </g>
        </Stall>
        {[2850, 3420].map((x) => <Tree key={x} x={x} s={1.05} L={L} />)}
        {seats.map((b) => <Bench key={b.x} x={b.x} seatY={b.seatY} />)}
        {/* Roller coaster */}
        <g>
          {Array.from({ length: 36 }).map((_, i) => {
            const x = 4500 + i * 55;
            if (x > 6200) return null;
            return (
              <g key={x}>
                <line x1={x} y1={track.y(x) + 4} x2={x} y2={GROUND} stroke={support} strokeWidth={7} />
                <line x1={x - 22} y1={GROUND} x2={x} y2={(track.y(x) + GROUND) / 2} stroke={support} strokeWidth={3} />
              </g>
            );
          })}
          <polyline points={trackPts.join(' ')} fill="none" stroke={rail} strokeWidth={9} strokeLinejoin="round" />
          <polyline points={trackPts.join(' ')} fill="none" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={2} transform="translate(0 6)" />
          <rect x={4560} y={826} width={260} height={54} fill="#b08968" />
          <rect x={4560} y={720} width={14} height={106} fill="#7f5539" />
          <rect x={4540} y={706} width={300} height={22} rx={8} fill="#e63946" />
          <text x={4690} y={723} textAnchor="middle" fontFamily="Fredoka, Arial" fontWeight={700} fontSize={18} fill="#fff">ZOOM COASTER</text>
          <rect x={6250} y={806} width={330} height={74} fill="#b08968" />
          <rect x={6250} y={806} width={330} height={10} fill="#7f5539" />
          <rect x={6560} y={772} width={18} height={36} rx={6} fill="#ffd60a" stroke="#333" strokeWidth={3} />
        </g>
        {/* Plaza fountain */}
        <g transform={`translate(7400 ${GROUND})`}>
          <ellipse cx={0} cy={-10} rx={110} ry={26} fill={tod(L, '#b8c0cc', '#c4b0a8', '#5a5878')} />
          <ellipse cx={0} cy={-18} rx={90} ry={16} fill={tod(L, '#6ecbf5', '#8ab8d8', '#2a4f7a')} />
          <rect x={-10} y={-110} width={20} height={92} fill={tod(L, '#b8c0cc', '#c4b0a8', '#5a5878')} />
          {Array.from({ length: 6 }).map((_, i) => {
            const a = (t * 2 + i / 6) % 1;
            const dir = i % 2 ? 1 : -1;
            return <circle key={i} cx={dir * a * 70} cy={-110 - Math.sin(a * Math.PI) * 50 + a * 90} r={5} fill="#bfe9ff" opacity={1 - a} />;
          })}
        </g>
        {[900, 2000, 2700, 3650, 4400, 6800, 7150, 7850].map((x) => <Lamp key={x} x={x} L={L} />)}
        <Extras
          t={t}
          L={L}
          people={[
            { x0: 980, v: 40, range: 260, c: '#6c757d' },
            { x0: 2050, v: -35, range: 200, c: '#7d6b91' },
            { x0: 3600, v: 30, range: 300, c: '#5f7f8c' },
            { x0: 6900, v: -25, range: 220, c: '#7d6b91' },
            { x0: 7900, v: 28, range: 200, c: '#6c757d' },
          ]}
        />
      </g>
    );
  },
};
