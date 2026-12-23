// SUNNY BAY beach: boardwalk, kite stall, snack shack, open sand, dunes, and a pier over the sea.
import React from 'react';
import { GROUND } from '../../engine/layout';
import type { WorldModule } from '../types';
import { Bench, Clouds, Extras, Lamp, Palm, Stall, Vendor, makeSky, nightAmt, tod } from './shared';

const seats = [
  { x: 3900, seatY: GROUND - 58 },
  { x: 5250, seatY: GROUND - 58 },
];
const PIER_X = 4450;

const Sea: React.FC<{ L: number; t: number }> = ({ L, t }) => {
  const deep = tod(L, '#2a9fd6', '#5b7fb0', '#12284a');
  const light = tod(L, '#7fd3f5', '#e8a07a', '#24406e');
  return (
    <g>
      <rect x={-4000} y={GROUND - 210} width={14000} height={400} fill={deep} />
      <rect x={-4000} y={GROUND - 210} width={14000} height={16} fill={light} opacity={0.8} />
      {Array.from({ length: 70 }).map((_, i) => {
        const x = i * 190 - 4000 + Math.sin(t * 1.4 + i) * 20;
        const y = GROUND - 180 + (i % 5) * 26;
        return <path key={i} d={`M ${x} ${y} q 15 -8 30 0 q 15 8 30 0`} stroke="#ffffff" strokeOpacity={0.45 - nightAmt(L) * 0.3} strokeWidth={3} fill="none" />;
      })}
    </g>
  );
};

const Sailboat: React.FC<{ x: number; y: number; c: string; L: number }> = ({ x, y, c, L }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M -40 0 L 40 0 L 28 16 L -28 16 Z" fill={tod(L, '#8a5a3b', '#7a4a3b', '#3a2a2a')} />
    <line x1={0} y1={0} x2={0} y2={-80} stroke="#555" strokeWidth={3} />
    <path d="M 3 -78 L 3 -6 L 44 -6 Z" fill={c} />
    <path d="M -3 -70 L -3 -8 L -34 -8 Z" fill="#ffffff" opacity={0.9} />
  </g>
);

const Lighthouse: React.FC<{ x: number; L: number; t: number }> = ({ x, L, t }) => {
  const n = nightAmt(L);
  return (
    <g transform={`translate(${x} ${GROUND - 200})`}>
      <path d="M -34 0 L -22 -260 L 22 -260 L 34 0 Z" fill={tod(L, '#ffffff', '#ffe6d8', '#8d86b0')} />
      {[0, 1, 2].map((i) => <path key={i} d={`M ${-31 + i * 4} ${-40 - i * 80} L ${-28 + i * 4} ${-80 - i * 80} L ${28 - i * 4} ${-80 - i * 80} L ${31 - i * 4} ${-40 - i * 80} Z`} fill="#e63946" />)}
      <rect x={-26} y={-300} width={52} height={40} fill={tod(L, '#9ad0ff', '#ffd76a', '#ffe9a0')} />
      <path d="M -32 -300 L 0 -330 L 32 -300 Z" fill="#e63946" />
      {n > 0 && <path d={`M 0 -280 L ${Math.cos(t) * 900} ${-280 + Math.sin(t) * 120 - 60} L ${Math.cos(t) * 900} ${-280 + Math.sin(t) * 120 + 60} Z`} fill="#fff3b0" opacity={n * 0.25} />}
    </g>
  );
};

const Umbrella: React.FC<{ x: number; c: string }> = ({ x, c }) => (
  <g transform={`translate(${x} ${GROUND})`}>
    <line x1={0} y1={0} x2={-10} y2={-150} stroke="#6b4423" strokeWidth={5} />
    <path d="M -95 -130 Q -10 -215 75 -150 Z" fill={c} />
    {[0, 1, 2].map((i) => <path key={i} d={`M ${-95 + i * 57} ${-130 - i * 8} Q ${-60 + i * 50} ${-185} ${-38 + i * 57} ${-140 - i * 8}`} stroke="#fff" strokeWidth={10} fill="none" opacity={0.7} />)}
  </g>
);

const Gulls: React.FC<{ t: number }> = ({ t }) => (
  <g stroke="#ffffff" strokeWidth={4} fill="none" strokeLinecap="round">
    {Array.from({ length: 6 }).map((_, i) => {
      const x = ((t * (40 + i * 6) + i * 900) % 6000) - 1000;
      const y = 180 + (i % 3) * 60 + Math.sin(t * 2 + i) * 15;
      const flap = Math.sin(t * 8 + i) * 8;
      return <path key={i} d={`M ${x - 18} ${y - flap} Q ${x - 9} ${y - 10} ${x} ${y} Q ${x + 9} ${y - 10} ${x + 18} ${y - flap}`} />;
    })}
  </g>
);

const Sandcastle: React.FC<{ x: number; L: number }> = ({ x, L }) => {
  const sand = tod(L, '#e9c27a', '#d9a86a', '#6c5c5a');
  return (
    <g transform={`translate(${x} ${GROUND})`}>
      <rect x={-60} y={-50} width={120} height={50} fill={sand} />
      {[-60, -20, 20].map((cx) => <rect key={cx} x={cx} y={-62} width={20} height={14} fill={sand} />)}
      <rect x={-22} y={-95} width={44} height={50} fill={sand} />
      <polygon points="-26,-95 26,-95 0,-125" fill={sand} />
      <line x1={0} y1={-125} x2={0} y2={-150} stroke="#555" strokeWidth={2} />
      <polygon points="0,-150 20,-144 0,-138" fill="#ff4d6d" />
    </g>
  );
};

export const beach: WorldModule = {
  id: 'beach',
  label: 'SUNNY BAY beach',
  description: 'A seaside day: wooden boardwalk, a kite stall, a snack shack, open sand with a sandcastle, grassy dunes with a bench, and a long pier over the sea with a lighthouse.',
  features: [],
  seats,
  locations: {
    boardwalk: { x: 400, label: 'Wooden boardwalk entrance with a SUNNY BAY sign' },
    kite_stall: { x: 1300, label: 'Kite stall with a vendor' },
    snack_shack: { x: 2100, label: 'Ice cream / snack shack with a vendor' },
    sand: { x: 3050, label: 'Open sand with a sandcastle and umbrellas (windy, good for kites)' },
    dunes: { x: 3900, label: 'Grassy dunes with a bench' },
    pier: { x: 5100, label: 'Long wooden pier over the sea with a bench' },
  },
  anchors: {
    'boardwalk.start': { x: -250, note: 'off-screen left, start of the boardwalk' },
    'boardwalk.center': { x: 520, note: 'middle of the boardwalk, by the sign' },
    'kite_stall.front': { x: 1220, note: 'customer spot at the kite stall' },
    'kite_stall.rack': { x: 1345, y: GROUND - 330, note: 'kites on display (kites start here)' },
    'snack_shack.front': { x: 2020, note: 'customer spot at the snack shack' },
    'snack_shack.counter': { x: 2145, y: GROUND - 112, note: 'ice cream on the counter (ice cream starts here)' },
    'sand.center': { x: 3000, note: 'middle of the open sand' },
    'sand.castle': { x: 3200, note: 'next to the sandcastle' },
    'dunes.bench': { x: 3900, note: 'the dune bench (sit here)' },
    'pier.start': { x: 4550, note: 'where the pier begins' },
    'pier.bench': { x: 5250, note: 'bench on the pier (sit here)' },
    'pier.end': { x: 5750, note: 'the end of the pier, looking out to sea' },
    'sky.over_sand': { x: 3150, y: 260, note: 'high in the air above the sand' },
    'sky.low_sand': { x: 3420, y: 640, note: 'low in the air above the sand (a puppy can leap to it)' },
    'sky.over_dunes': { x: 3950, y: 330, note: 'in the air above the dunes' },
    'sky.low_dunes': { x: 4060, y: 650, note: 'low in the air past the dune bench (a puppy can leap to it)' },
    'sky.over_sea': { x: 4700, y: 300, note: 'high above the sea by the pier' },
    'sky.pier_low': { x: 5450, y: 640, note: 'low in the air by the pier (a puppy can leap to it)' },
  },
  defaultCast: { stickman: 'boardwalk.start', puppy: 'boardwalk.start-120', kite: 'kite_stall.rack', icecream: 'snack_shack.counter' },
  Sky: makeSky({ day: ['#5ac8fa', '#d6f3ff'] }),
  Far: ({ L, t }) => (
    <g>
      <Clouds L={L} t={t} count={10} />
      <Sea L={L} t={t} />
      <path d="M 1200 690 Q 1400 560 1650 690 Z" fill={tod(L, '#5fae6b', '#7a8a50', '#1d3a3a')} />
      <Sailboat x={600 + t * 12} y={GROUND - 150} c="#ff4d6d" L={L} />
      <Sailboat x={2300 - t * 8} y={GROUND - 120} c="#ffd60a" L={L} />
      <Lighthouse x={2400} L={L} t={t} />
      <Gulls t={t} />
    </g>
  ),
  Mid: ({ L, t }) => (
    <g>
      {[300, 1000, 1750, 2600, 3500, 4200].map((x, i) => <Palm key={x} x={x} s={0.8 + (i % 2) * 0.2} L={L} t={t} />)}
    </g>
  ),
  Ground: ({ L, t }) => {
    const sand = tod(L, '#f3d38c', '#e7b87c', '#5e5068');
    const wet = tod(L, '#dcb46e', '#c99a66', '#4a4058');
    const wood = tod(L, '#b07a4a', '#9a6a44', '#4a3a3a');
    const sea = tod(L, '#2a9fd6', '#5b7fb0', '#12284a');
    return (
      <g>
        <rect x={-3000} y={GROUND} width={PIER_X + 3000} height={1400} fill={sand} />
        <rect x={-3000} y={GROUND + 70} width={PIER_X + 3000} height={40} fill={wet} />
        {/* the sea under the pier */}
        <rect x={PIER_X} y={GROUND} width={8000} height={1400} fill={sea} />
        {Array.from({ length: 30 }).map((_, i) => (
          <path key={i} d={`M ${PIER_X + 40 + i * 120 + Math.sin(t * 2 + i) * 15} ${GROUND + 60 + (i % 3) * 40} q 15 -8 30 0 q 15 8 30 0`} stroke="#fff" strokeOpacity={0.5} strokeWidth={3} fill="none" />
        ))}
        {/* boardwalk planks */}
        <rect x={-3000} y={GROUND} width={3950} height={22} fill={wood} />
        {Array.from({ length: 60 }).map((_, i) => <line key={i} x1={-3000 + i * 66} y1={GROUND} x2={-3000 + i * 66} y2={GROUND + 22} stroke="#6b4423" strokeWidth={2} />)}
        {/* SUNNY BAY sign */}
        <g>
          <rect x={300} y={GROUND - 260} width={12} height={260} fill="#6b4423" />
          <rect x={700} y={GROUND - 260} width={12} height={260} fill="#6b4423" />
          <rect x={280} y={GROUND - 330} width={450} height={90} rx={20} fill="#4cc9f0" stroke="#ffffff" strokeWidth={6} />
          <text x={505} y={GROUND - 270} textAnchor="middle" fontFamily="Fredoka, Arial, sans-serif" fontWeight={700} fontSize={54} fill="#ffffff">SUNNY BAY</text>
        </g>
        {/* kite stall */}
        <Stall x={1330} label="KITES" stripe="#4cc9f0" L={L}>
          <Vendor x={1380} t={t} color="#2d4a6b" outfit={{ hat: 'sunhat', hatColor: '#ffd60a' }} />
          {['#ff4d6d', '#80ed99', '#c77dff'].map((c, i) => (
            <polygon key={c} transform={`translate(${1290 + i * 50} ${GROUND - 330 - (i % 2) * 30}) rotate(${Math.sin(t * 2 + i) * 6})`} points="0,-30 22,0 0,26 -22,0" fill={c} stroke="#1d1d24" strokeWidth={2} />
          ))}
        </Stall>
        <Stall x={2130} label="ICE CREAM" stripe="#ff9f1c" L={L}>
          <Vendor x={2180} t={t} color="#3a2f5c" outfit={{ hat: 'cap', hatColor: '#ff9f1c' }} />
          <g transform={`translate(2130 ${GROUND - 300})`}>
            <polygon points="-22,0 22,0 0,60" fill="#e9b872" stroke="#b07a35" strokeWidth={3} />
            <circle cx={0} cy={-14} r={26} fill="#c8f7c5" stroke="#5cb85c" strokeWidth={3} />
          </g>
        </Stall>
        <Umbrella x={2700} c="#ff4d6d" />
        <Sandcastle x={3260} L={L} />
        <Umbrella x={3500} c="#ffd60a" />
        {/* dunes */}
        <path d={`M 3650 ${GROUND} Q 3900 ${GROUND - 70} 4150 ${GROUND} Z`} fill={wet} />
        {Array.from({ length: 8 }).map((_, i) => (
          <path key={i} d={`M ${3700 + i * 55} ${GROUND - 10 - Math.sin((i / 7) * Math.PI) * 40} l -6 -26 m 6 26 l 2 -30 m -2 30 l 8 -24`} stroke={tod(L, '#6a9a3a', '#7a8a40', '#2a4030')} strokeWidth={3} fill="none" />
        ))}
        {/* pier deck + posts */}
        <rect x={PIER_X} y={GROUND} width={1500} height={20} fill={wood} />
        {Array.from({ length: 13 }).map((_, i) => <rect key={i} x={PIER_X + 20 + i * 120} y={GROUND + 20} width={16} height={200} fill={wood} />)}
        {Array.from({ length: 12 }).map((_, i) => <rect key={`r${i}`} x={PIER_X + i * 125} y={GROUND - 60} width={8} height={60} fill={wood} />)}
        <rect x={PIER_X} y={GROUND - 64} width={1500} height={8} fill={wood} />
        {seats.map((s) => <Bench key={s.x} x={s.x} seatY={s.seatY} />)}
        {[1700, 2500, 4600, 5500].map((x) => <Lamp key={x} x={x} L={L} />)}
        <Extras
          t={t}
          L={L}
          people={[
            { x0: 700, v: 35, range: 250, c: '#6c757d' },
            { x0: 2400, v: -30, range: 200, c: '#7d6b91' },
            { x0: 4900, v: 25, range: 250, c: '#5f7f8c' },
          ]}
        />
      </g>
    );
  },
};
