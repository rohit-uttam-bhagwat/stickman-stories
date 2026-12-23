import React from 'react';
import { Pose, PupPose, SIZE, joints } from '../engine/rigs';
import type { Face } from '../engine/schema';

const INK = '#1d1d24';

// ---------- Faces (drawn facing +x; the parent group flips) ----------
const StickFace: React.FC<{ cx: number; cy: number; face: Face; t: number; color: string }> = ({ cx, cy, face, t, color }) => {
  const ex = cx + 7;
  const ey = cy - 4;
  const stroke = { stroke: color, strokeWidth: 2.8, fill: 'none', strokeLinecap: 'round' as const };
  const blink = Math.sin(t * 2.3) > 0.985;
  const eyes = (() => {
    if (face === 'laugh' || face === 'sleep' || (blink && face !== 'surprised' && face !== 'scared'))
      return (
        <>
          <path d={face === 'sleep' ? `M ${ex - 2} ${ey} L ${ex + 5} ${ey}` : `M ${ex - 2} ${ey + 1} Q ${ex + 1.5} ${ey - 4} ${ex + 5} ${ey + 1}`} {...stroke} />
          <path d={face === 'sleep' ? `M ${ex - 12} ${ey} L ${ex - 7} ${ey}` : `M ${ex - 12} ${ey + 1} Q ${ex - 9.5} ${ey - 3} ${ex - 7} ${ey + 1}`} {...stroke} />
        </>
      );
    if (face === 'surprised' || face === 'scared')
      return (
        <>
          <circle cx={ex + 2} cy={ey - 1} r={4.2} fill="#fff" stroke={color} strokeWidth={2} />
          <circle cx={ex + 2.6} cy={ey - 1} r={1.8} fill={color} />
          <circle cx={ex - 9} cy={ey - 1} r={3.6} fill="#fff" stroke={color} strokeWidth={2} />
          <circle cx={ex - 8.5} cy={ey - 1} r={1.6} fill={color} />
        </>
      );
    if (face === 'love')
      return (
        <>
          {[ex + 2, ex - 9].map((hx) => (
            <path key={hx} d={`M ${hx} ${ey + 3} l -3.5 -3.5 a 2 2 0 0 1 3.5 -2.5 a 2 2 0 0 1 3.5 2.5 z`} fill="#ff4d6d" />
          ))}
        </>
      );
    return (
      <>
        <circle cx={ex + 2} cy={ey} r={2.7} fill={color} />
        <circle cx={ex - 8} cy={ey} r={2.4} fill={color} />
      </>
    );
  })();
  const brows = (() => {
    if (face === 'sad') return <><path d={`M ${ex - 1} ${ey - 7} L ${ex + 5} ${ey - 9}`} {...stroke} /><path d={`M ${ex - 6} ${ey - 9} L ${ex - 12} ${ey - 7}`} {...stroke} /></>;
    if (face === 'determined') return <><path d={`M ${ex - 2} ${ey - 9} L ${ex + 5} ${ey - 6}`} {...stroke} /><path d={`M ${ex - 6} ${ey - 6} L ${ex - 12} ${ey - 9}`} {...stroke} /></>;
    return null;
  })();
  const mouth = (() => {
    const mx = cx + 4;
    const my = cy + 8;
    switch (face) {
      case 'laugh':
        return <path d={`M ${mx - 7} ${my - 2} Q ${mx + 1} ${my + 12} ${mx + 9} ${my - 3} Z`} fill={color} />;
      case 'sad':
        return <path d={`M ${mx - 5} ${my + 3} Q ${mx + 1} ${my - 3} ${mx + 7} ${my + 3}`} {...stroke} />;
      case 'surprised': case 'scared':
        return <ellipse cx={mx + 1} cy={my + 1} rx={3.6} ry={4.6} fill={color} />;
      case 'determined':
        return <path d={`M ${mx - 4} ${my + 1} L ${mx + 7} ${my - 1}`} {...stroke} />;
      case 'sleep':
        return <circle cx={mx + 1} cy={my + 1} r={2.2} fill="none" stroke={color} strokeWidth={2} />;
      case 'neutral':
        return <path d={`M ${mx - 3} ${my} L ${mx + 6} ${my}`} {...stroke} />;
      default:
        return <path d={`M ${mx - 6} ${my - 2} Q ${mx + 1} ${my + 6} ${mx + 8} ${my - 3}`} {...stroke} />;
    }
  })();
  const cheeks = face === 'love' || face === 'laugh' || face === 'happy';
  return (
    <g>
      {cheeks && <circle cx={cx + 12} cy={cy + 5} r={3.5} fill="#ff8fab" opacity={0.6} />}
      {eyes}
      {brows}
      {mouth}
    </g>
  );
};

export const StickmanFig: React.FC<{ pose: Pose; face: Face; t: number; color?: string; outline?: number; hat?: string }> = ({ pose, face, t, color = INK, outline = 0, hat }) => {
  const j = joints(pose);
  const line = (pts: [number, number][]) => `M ${pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L ')}`;
  const back = [line([j.shoulder, j.elbowB, j.handB]), line([j.hip, j.kneeB, j.footB])];
  const front = [line([j.hip, j.neck]), line([j.shoulder, j.elbowF, j.handF]), line([j.hip, j.kneeF, j.footF])];
  const sw = 9;
  return (
    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
      {outline > 0 && (
        <g stroke="#fff6d8" strokeWidth={sw + 6} opacity={outline * 0.55}>
          {[...back, ...front].map((d, i) => <path key={i} d={d} />)}
          <circle cx={j.head[0]} cy={j.head[1]} r={SIZE.headR} />
        </g>
      )}
      <g stroke={color} strokeWidth={sw} opacity={0.6}>
        {back.map((d, i) => <path key={i} d={d} />)}
      </g>
      <g stroke={color} strokeWidth={sw}>
        {front.map((d, i) => <path key={i} d={d} />)}
        <circle cx={j.head[0]} cy={j.head[1]} r={SIZE.headR} fill="#fffaf0" />
      </g>
      {hat && <path d={`M ${j.head[0] - 22} ${j.head[1] - 10} Q ${j.head[0]} ${j.head[1] - 34} ${j.head[0] + 22} ${j.head[1] - 10} Z`} fill={hat} stroke="none" />}
      <StickFace cx={j.head[0]} cy={j.head[1]} face={face} t={t} color={color} />
    </g>
  );
};

// ---------- Puppy ----------
const FUR = '#e3ab6c';
const FUR_D = '#8b5a2b';
const LINE = '#5a3a1c';

export const PuppyFig: React.FC<{ p: PupPose; face: Face; t: number; outline?: number }> = ({ p, face, t, outline = 0 }) => {
  if (p.curl > 0.5) {
    // curled up asleep
    const br = 1 + 0.04 * Math.sin(t * 2.5);
    return (
      <g>
        <ellipse cx={0} cy={-20} rx={44 * br} ry={21 * br} fill={FUR} stroke={LINE} strokeWidth={4} />
        <path d="M -40 -14 Q -55 -2 -30 0" stroke={FUR} strokeWidth={10} fill="none" strokeLinecap="round" />
        <circle cx={30} cy={-26} r={17} fill={FUR} stroke={LINE} strokeWidth={4} />
        <path d="M 20 -40 Q 8 -36 12 -20" fill={FUR_D} stroke={LINE} strokeWidth={3} />
        <path d="M 30 -26 l 6 0 M 22 -26 l 4 0" stroke={LINE} strokeWidth={2.5} strokeLinecap="round" />
        <circle cx={46} cy={-20} r={3.5} fill="#222" />
      </g>
    );
  }
  const legLen = 15;
  const leg = (hx: number, hy: number, a: number, key: string, far: boolean) => {
    const r = (a * Math.PI) / 180;
    const kx = hx + Math.sin(r) * legLen;
    const ky = hy + Math.cos(r) * legLen;
    const r2 = ((a * 0.4 - (hx > 0 ? 0 : 10)) * Math.PI) / 180;
    const fx = kx + Math.sin(r2) * legLen;
    const fy = ky + Math.cos(r2) * legLen;
    return <path key={key} d={`M ${hx} ${hy} L ${kx} ${ky} L ${fx} ${fy}`} stroke={far ? FUR_D : LINE} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={far ? 0.75 : 1} />;
  };
  const swing = (off: number) => (p.paddle ? 40 : 30) * p.stride * Math.sin(p.phase + off);
  const tuckF = 70 * p.tuck;
  const tuckB = -70 * p.tuck;
  const bodyY = -38 - p.bob;
  const sitRot = -26 * p.sit;
  const eyes = (() => {
    if (face === 'sleep' || face === 'laugh') return <path d={`M 34 ${bodyY - 28} q 3 -4 6 0`} stroke="#222" strokeWidth={2.6} fill="none" strokeLinecap="round" />;
    if (face === 'surprised' || face === 'scared') return <><circle cx={37} cy={bodyY - 28} r={5} fill="#fff" stroke="#222" strokeWidth={1.5} /><circle cx={38} cy={bodyY - 28} r={2.6} fill="#222" /></>;
    if (face === 'love') return <path d={`M 37 ${bodyY - 24} l -4 -4 a 2.3 2.3 0 0 1 4 -3 a 2.3 2.3 0 0 1 4 3 z`} fill="#ff4d6d" />;
    if (face === 'sad') return <><circle cx={37} cy={bodyY - 27} r={3.4} fill="#222" /><path d={`M 32 ${bodyY - 34} l 9 2`} stroke="#222" strokeWidth={2} /></>;
    return <><circle cx={37} cy={bodyY - 28} r={3.6} fill="#222" /><circle cx={38.2} cy={bodyY - 29.2} r={1.1} fill="#fff" /></>;
  })();
  return (
    <g>
      {outline > 0 && <ellipse cx={4} cy={bodyY - 6} rx={62} ry={40} fill="#fff6d8" opacity={outline * 0.18} />}
      <g transform={`rotate(${p.tilt} 0 ${bodyY})`}>
        {/* far legs */}
        {leg(22, bodyY + 8, swing(Math.PI) + tuckF, 'ff', true)}
        {p.sit < 0.5 && leg(-24, bodyY + 8, swing(0) + tuckB, 'bf', true)}
        <g transform={`rotate(${sitRot} 22 ${bodyY + 10})`}>
          {/* tail */}
          <path d={`M -34 ${bodyY - 4} q ${-14 * Math.cos((p.tail * Math.PI) / 180)} ${-22 * Math.sin((p.tail * Math.PI) / 180)} ${-22 * Math.cos((p.tail * Math.PI) / 180)} ${-30 * Math.sin((p.tail * Math.PI) / 180)}`} stroke={FUR_D} strokeWidth={8} fill="none" strokeLinecap="round" />
          {/* body */}
          <ellipse cx={0} cy={bodyY} rx={40} ry={19} fill={FUR} stroke={LINE} strokeWidth={4} />
          <ellipse cx={-10} cy={bodyY - 6} rx={14} ry={9} fill={FUR_D} opacity={0.55} />
          {p.sit >= 0.5 && <ellipse cx={-24} cy={bodyY + 16} rx={16} ry={9} fill={FUR} stroke={LINE} strokeWidth={4} />}
          {p.sit < 0.5 && leg(-24, bodyY + 8, swing(Math.PI) + tuckB, 'bn', false)}
        </g>
        {leg(22, bodyY + 8, swing(0) + tuckF, 'fn', false)}
        {/* head */}
        <g transform={`rotate(${p.headTilt} 28 ${bodyY - 14})`}>
          <circle cx={32} cy={bodyY - 24} r={18} fill={FUR} stroke={LINE} strokeWidth={4} />
          <ellipse cx={50} cy={bodyY - 17} rx={12} ry={9} fill="#f6d2a6" stroke={LINE} strokeWidth={3} />
          <circle cx={60} cy={bodyY - 20} r={4} fill="#222" />
          {p.mouth !== 'closed' && <path d={`M 46 ${bodyY - 10} q 6 ${p.mouth === 'open' ? 10 : 6} 12 0`} fill="#7a1f2b" />}
          {p.mouth === 'tongue' && <ellipse cx={53} cy={bodyY - 5} rx={4} ry={6} fill="#ff7b9c" />}
          {eyes}
          {/* floppy ear */}
          <path
            d={`M 22 ${bodyY - 36} q ${-14 + p.ears * 4} ${6 + p.ears * 10} ${-6 + p.ears * 6} ${26 + p.ears * 10} q 8 -2 14 -10 z`}
            fill={FUR_D}
            stroke={LINE}
            strokeWidth={3}
            transform={`rotate(${Math.sin(t * 9) * 4 * (1 - p.ears)} 22 ${bodyY - 36})`}
          />
          {/* collar */}
          <path d={`M 18 ${bodyY - 10} q 10 8 24 2`} stroke="#e63946" strokeWidth={6} fill="none" strokeLinecap="round" />
          <circle cx={30} cy={bodyY - 3} r={3.5} fill="#ffd60a" />
        </g>
      </g>
    </g>
  );
};
