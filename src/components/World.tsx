import React from 'react';
import { interpolateColors } from 'remotion';
import { ANCHORS, BENCHES, GROUND, TRACK_PTS, trackY } from '../engine/layout';
import { P } from '../engine/rigs';
import { StickmanFig } from './Characters';

const tod = (L: number, day: string, dusk: string, night: string) => interpolateColors(L, [0, 1, 2], [day, dusk, night]);
const nightAmt = (L: number) => Math.max(0, Math.min(1, L - 1));

// ---------- Sky (screen space) ----------
export const Sky: React.FC<{ L: number; t: number }> = ({ L, t }) => {
  const n = nightAmt(L);
  const sunY = 170 + L * 420;
  return (
    <>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={tod(L, '#4fbef7', '#ff8f6b', '#0c1238')} />
          <stop offset="1" stopColor={tod(L, '#c7efff', '#ffd59a', '#2f2a6e')} />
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
      <circle cx={1660} cy={sunY} r={70} fill={tod(L, '#ffe066', '#ffb347', '#ffb347')} opacity={Math.max(0, 1 - L * 0.9)} />
      <circle cx={1660} cy={sunY} r={140} fill="url(#glow)" opacity={Math.max(0, 0.6 - L * 0.5)} />
      <path d="M 300 102 A 48 48 0 1 0 344 168 A 44 44 0 1 1 300 102 Z" fill="#fdf6d8" opacity={n} />
    </>
  );
};

const Cloud: React.FC<{ x: number; y: number; s: number; o: number }> = ({ x, y, s, o }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill="#ffffff" opacity={o}>
    <ellipse cx={0} cy={0} rx={70} ry={34} />
    <ellipse cx={-55} cy={12} rx={50} ry={26} />
    <ellipse cx={58} cy={14} rx={55} ry={24} />
    <ellipse cx={10} cy={-24} rx={42} ry={32} />
  </g>
);

// ---------- Far layer (parallax 0.15–0.3): hills, clouds, castle ----------
export const FarLayer: React.FC<{ L: number; t: number }> = ({ L, t }) => {
  const n = nightAmt(L);
  const hill = tod(L, '#a8e6a1', '#c9a66b', '#1f3a4a');
  const hill2 = tod(L, '#8fd694', '#b08d57', '#18303e');
  const hills = [];
  for (let i = -2; i < 14; i++) {
    hills.push(<ellipse key={`h${i}`} cx={i * 520} cy={GROUND + 40} rx={420} ry={210} fill={i % 2 ? hill : hill2} />);
  }
  return (
    <g>
      {Array.from({ length: 12 }).map((_, i) => (
        <Cloud key={i} x={i * 560 - 300 + t * 14 * (1 + (i % 3))} y={110 + (i % 3) * 60} s={0.8 + (i % 2) * 0.3} o={1 - n * 0.8} />
      ))}
      {hills}
      <Castle x={2250} L={L} t={t} />
    </g>
  );
};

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

// ---------- Mid layer (parallax 0.6): ferris wheel, circus tent, trees ----------
export const MidLayer: React.FC<{ L: number; t: number }> = ({ L, t }) => (
  <g>
    <FerrisWheel x={620} t={t} L={L} />
    <Tent x={2350} L={L} />
    {[1250, 1750, 2900, 3500, 4300].map((x, i) => <Tree key={x} x={x} s={0.75 + (i % 2) * 0.15} L={L} />)}
  </g>
);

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

const Lamp: React.FC<{ x: number; L: number }> = ({ x, L }) => {
  const n = Math.max(0, Math.min(1, L - 0.6));
  return (
    <g>
      {n > 0 && <circle cx={x} cy={GROUND - 190} r={80} fill="url(#glow)" opacity={n} />}
      <rect x={x - 4} y={GROUND - 180} width={8} height={180} fill="#2f3a4a" />
      <circle cx={x} cy={GROUND - 190} r={16} fill={tod(L, '#e9eef5', '#ffe9a0', '#ffe9a0')} stroke="#2f3a4a" strokeWidth={4} />
    </g>
  );
};

const Bunting: React.FC<{ x1: number; x2: number; y: number; t: number }> = ({ x1, x2, y, t }) => {
  const colors = ['#ff4d6d', '#ffd60a', '#4cc9f0', '#80ed99', '#c77dff'];
  const n = Math.floor((x2 - x1) / 44);
  const sag = (u: number) => y + Math.sin(u * Math.PI) * 50;
  return (
    <g>
      <path d={`M ${x1} ${y} Q ${(x1 + x2) / 2} ${y + 100} ${x2} ${y}`} stroke="#555" strokeWidth={2} fill="none" />
      {Array.from({ length: n }).map((_, i) => {
        const u = (i + 0.5) / n;
        const fx = x1 + (x2 - x1) * u;
        const fy = sag(u);
        const sw = Math.sin(t * 3 + i) * 4;
        return <polygon key={i} points={`${fx - 14},${fy} ${fx + 14},${fy} ${fx + sw},${fy + 30}`} fill={colors[i % 5]} />;
      })}
    </g>
  );
};

const Vendor: React.FC<{ x: number; t: number; color: string; hat: string; reach?: number }> = ({ x, t, color, hat, reach = 0 }) => {
  const pose = { ...P.stand(t), armFU: 20 + 75 * reach, armFL: 30 + 65 * reach, armBU: 150, armBL: 170 };
  return (
    <g transform={`translate(${x} ${GROUND - 90}) scale(-1 1)`}>
      <StickmanFig pose={pose} face="happy" t={t + 3} color={color} hat={hat} />
    </g>
  );
};

const Stall: React.FC<{ x: number; label: string; stripe: string; t: number; children?: React.ReactNode; L: number }> = ({ x, label, stripe, t, children, L }) => {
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

// ---------- The ground-level world (parallax 1) ----------
export const WorldStatic: React.FC<{ L: number; t: number; balloonTaken: boolean }> = ({ L, t, balloonTaken }) => {
  const grass = tod(L, '#7ed957', '#8fb34a', '#24513b');
  const path = tod(L, '#f2d6a2', '#e8bf8a', '#6c5c7a');
  const rail = tod(L, '#e63946', '#e85d5d', '#ff7aa2');
  const support = tod(L, '#8d99ae', '#9a8a8e', '#4a5068');
  const bunch = ANCHORS['balloon_stall.bunch'];
  const bColors = ['#ffd60a', '#4cc9f0', '#80ed99', '#c77dff'];
  const trackPts: string[] = [];
  for (let x = TRACK_PTS[0][0]; x <= TRACK_PTS[TRACK_PTS.length - 1][0]; x += 6) trackPts.push(`${x},${trackY(x).toFixed(1)}`);
  return (
    <g>
      <rect x={-3000} y={GROUND} width={14000} height={600} fill={grass} />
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

      {/* Balloon stall */}
      <Stall x={1530} label="BALLOONS" stripe="#ff6b8b" t={t} L={L}>
        <Vendor x={1580} t={t} color="#3a2f5c" hat="#ff6b8b" reach={balloonTaken ? 0 : 0} />
        {bColors.map((c, i) => {
          const bx = bunch.x - 30 + i * 32 + 6 * Math.sin(t * 2 + i);
          const by = (bunch.y ?? 550) - 30 - (i % 2) * 40;
          return (
            <g key={c}>
              <path d={`M ${1592} ${GROUND - 190} Q ${bx + 10} ${by + 80} ${bx} ${by + 34}`} stroke="#555" strokeWidth={2} fill="none" />
              <ellipse cx={bx} cy={by} rx={25} ry={31} fill={c} />
              <ellipse cx={bx - 8} cy={by - 11} rx={5} ry={8} fill="#fff" opacity={0.5} />
            </g>
          );
        })}
      </Stall>

      {/* Ice cream stall */}
      <Stall x={2430} label="ICE CREAM" stripe="#4cc9f0" t={t} L={L}>
        <Vendor x={2480} t={t} color="#2d4a6b" hat="#4cc9f0" />
        <g transform={`translate(2430 ${GROUND - 300})`}>
          <polygon points="-22,0 22,0 0,60" fill="#e9b872" stroke="#b07a35" strokeWidth={3} />
          <circle cx={0} cy={-14} r={26} fill="#ffb3c6" stroke="#e5738f" strokeWidth={3} />
        </g>
      </Stall>

      {/* Lawn trees */}
      {[2850, 3420].map((x) => <Tree key={x} x={x} s={1.05} L={L} />)}

      {/* Benches */}
      {BENCHES.map((b) => (
        <g key={b.x}>
          <rect x={b.x - 70} y={b.seatY} width={140} height={12} rx={4} fill="#a0603a" />
          <rect x={b.x - 70} y={b.seatY - 40} width={140} height={10} rx={4} fill="#a0603a" />
          <rect x={b.x - 60} y={b.seatY} width={8} height={GROUND - b.seatY} fill="#5a3a1c" />
          <rect x={b.x + 52} y={b.seatY} width={8} height={GROUND - b.seatY} fill="#5a3a1c" />
          <rect x={b.x - 62} y={b.seatY - 40} width={6} height={40} fill="#5a3a1c" />
          <rect x={b.x + 56} y={b.seatY - 40} width={6} height={40} fill="#5a3a1c" />
        </g>
      ))}

      {/* Roller coaster */}
      <g>
        {Array.from({ length: 36 }).map((_, i) => {
          const x = 4500 + i * 55;
          if (x > 6200) return null;
          return (
            <g key={x}>
              <line x1={x} y1={trackY(x) + 4} x2={x} y2={GROUND} stroke={support} strokeWidth={7} />
              <line x1={x - 22} y1={GROUND} x2={x} y2={(trackY(x) + GROUND) / 2} stroke={support} strokeWidth={3} />
            </g>
          );
        })}
        <polyline points={trackPts.join(' ')} fill="none" stroke={rail} strokeWidth={9} strokeLinejoin="round" />
        <polyline points={trackPts.join(' ')} fill="none" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={2} transform="translate(0 6)" />
        {/* boarding station */}
        <rect x={4560} y={826} width={260} height={54} fill="#b08968" />
        <rect x={4560} y={720} width={14} height={106} fill="#7f5539" />
        <rect x={4540} y={706} width={300} height={22} rx={8} fill="#e63946" />
        <text x={4690} y={723} textAnchor="middle" fontFamily="Fredoka, Arial" fontWeight={700} fontSize={18} fill="#fff">ZOOM COASTER</text>
        {/* exit platform + bumper */}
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
          const a = ((t * 2 + i / 6) % 1);
          const dir = i % 2 ? 1 : -1;
          return <circle key={i} cx={dir * a * 70} cy={-110 - Math.sin(a * Math.PI) * 50 + a * 90} r={5} fill="#bfe9ff" opacity={1 - a} />;
        })}
      </g>

      {/* Lamps */}
      {[900, 2000, 2700, 3650, 4400, 6800, 7150, 7850].map((x) => <Lamp key={x} x={x} L={L} />)}
    </g>
  );
};

// Small background walkers to make the park feel alive.
export const Extras: React.FC<{ t: number; L: number }> = ({ t, L }) => {
  const people = [
    { x0: 980, v: 40, range: 260, c: '#6c757d' },
    { x0: 2050, v: -35, range: 200, c: '#7d6b91' },
    { x0: 3600, v: 30, range: 300, c: '#5f7f8c' },
    { x0: 6900, v: -25, range: 220, c: '#7d6b91' },
    { x0: 7900, v: 28, range: 200, c: '#6c757d' },
  ];
  const color = (c: string) => interpolateColors(L, [0, 2], [c, '#3c3a5a']);
  return (
    <g opacity={0.8}>
      {people.map((p, i) => {
        const span = p.range * 2;
        const raw = (t * Math.abs(p.v) + i * 97) % span;
        const goingRight = raw < p.range ? p.v > 0 : p.v < 0;
        const off = raw < p.range ? raw : span - raw;
        const x = p.x0 + (p.v > 0 ? off : -off);
        const phase = t * 7 + i;
        return (
          <g key={i} transform={`translate(${x} ${GROUND - 66}) scale(${goingRight ? 0.72 : -0.72} 0.72)`}>
            <StickmanFig pose={P.walk(phase, 0.8)} face="happy" t={t + i} color={color(p.c)} />
          </g>
        );
      })}
    </g>
  );
};
