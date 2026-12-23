import React from 'react';
import { Easing, interpolate } from 'remotion';
import type { Emote } from '../engine/schema';
import { FxEvent, fireworkBursts } from '../engine/story';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

// ---------- Emote bubble (world space, above a head) ----------
export const EmoteBubble: React.FC<{ x: number; y: number; emote: Emote; age: number }> = ({ x, y, emote, age }) => {
  const life = 1.6;
  if (age < 0 || age > life) return null;
  const s = interpolate(age, [0, 0.15, 0.25, life - 0.2, life], [0, 1.2, 1, 1, 0], clamp);
  const bob = Math.sin(age * 8) * 3;
  const sym = (() => {
    switch (emote) {
      case '!': return <text x={0} y={13} textAnchor="middle" fontSize={40} fontWeight={800} fill="#e63946" fontFamily="Fredoka, Arial">!</text>;
      case '?': return <text x={0} y={13} textAnchor="middle" fontSize={38} fontWeight={800} fill="#5b3cc4" fontFamily="Fredoka, Arial">?</text>;
      case 'heart': return <path d="M 0 14 L -15 -1 A 8 8 0 0 1 0 -11 A 8 8 0 0 1 15 -1 Z" fill="#ff4d6d" />;
      case 'tear': return <path d="M 0 -16 Q 13 2 0 14 Q -13 2 0 -16 Z" fill="#4cc9f0" />;
      case 'zzz': return <text x={0} y={10} textAnchor="middle" fontSize={26} fontWeight={700} fill="#5b3cc4" fontFamily="Fredoka, Arial">zzz</text>;
      case 'note': return <path d="M -6 10 a 6 5 0 1 1 0 -0.1 M 0 10 L 0 -14 L 12 -10 L 12 -4 L 0 -8" fill="#5b3cc4" stroke="#5b3cc4" strokeWidth={3} />;
      case 'sparkle': return <path d="M 0 -16 L 4 -4 L 16 0 L 4 4 L 0 16 L -4 4 L -16 0 L -4 -4 Z" fill="#ffd60a" />;
      case 'idea': return <g><circle cx={0} cy={-3} r={11} fill="#ffd60a" /><rect x={-5} y={8} width={10} height={7} fill="#888" /></g>;
    }
  })();
  return (
    <g transform={`translate(${x} ${y - 30 + bob}) scale(${s})`}>
      <path d="M -30 -24 Q -30 -36 -18 -36 L 18 -36 Q 30 -36 30 -24 L 30 16 Q 30 28 18 28 L 6 28 L -4 40 L -4 28 L -18 28 Q -30 28 -30 16 Z" fill="#fff" stroke="#1d1d24" strokeWidth={3} transform="translate(0 -4)" />
      <g transform="translate(0 -8)">{sym}</g>
    </g>
  );
};

// ---------- Screen-space text cards ----------
export const TitleCard: React.FC<{ e: FxEvent; t: number; title: string; font: string; maxW?: number }> = ({ e, t, title, font, maxW = 1860 }) => {
  const age = t - e.t;
  if (age < 0 || age > e.dur) return null;
  const o = interpolate(age, [0, 0.4, e.dur - 0.5, e.dur], [0, 1, 1, 0], clamp);
  const y = interpolate(age, [0, 0.5], [-40, 0], { ...clamp, easing: Easing.out(Easing.back(2)) });
  const text = e.text ?? title;
  const w = Math.max(420, text.length * 30 + 80);
  const s = Math.min(1, maxW / w);
  return (
    <g opacity={o} transform={`translate(960 ${130 + y}) scale(${s})`}>
      <rect x={-w / 2} y={-58} width={w} height={104} rx={28} fill="#ffffff" opacity={0.92} stroke="#5b3cc4" strokeWidth={5} />
      <text x={0} y={14} textAnchor="middle" fontFamily={font} fontWeight={700} fontSize={54} fill="#5b3cc4">{text}</text>
    </g>
  );
};

export const TheEnd: React.FC<{ e: FxEvent; t: number; font: string }> = ({ e, t, font }) => {
  const age = t - e.t;
  if (age < 0) return null;
  const o = interpolate(age, [0, 0.6], [0, 1], clamp);
  const s = interpolate(age, [0, 0.6], [0.7, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
  return (
    <g opacity={o} transform={`translate(960 470) scale(${s})`}>
      <text x={0} y={0} textAnchor="middle" fontFamily={font} fontWeight={700} fontSize={120} fill="#fff" stroke="#5b3cc4" strokeWidth={10} paintOrder="stroke">
        {e.text ?? 'The End'}
      </text>
    </g>
  );
};

// ---------- Wind: leaves + streaks across the screen ----------
export const Wind: React.FC<{ e: FxEvent; t: number }> = ({ e, t }) => {
  const age = t - e.t;
  if (age < 0 || age > e.dur + 1.2) return null;
  const strength = interpolate(age, [0, 0.4, e.dur, e.dur + 1.2], [0, 1, 1, 0], clamp);
  return (
    <g opacity={strength}>
      {Array.from({ length: 14 }).map((_, i) => {
        const x = ((age * (900 + i * 40) + i * 260) % 2300) - 200;
        const y = 220 + ((i * 173) % 600) + Math.sin(age * 3 + i) * 40;
        return <path key={`s${i}`} d={`M ${x} ${y} q 60 -12 140 0`} stroke="#ffffff" strokeWidth={4} strokeLinecap="round" fill="none" opacity={0.5} />;
      })}
      {Array.from({ length: 18 }).map((_, i) => {
        const x = ((age * (700 + i * 55) + i * 210) % 2300) - 200;
        const y = 300 + ((i * 211) % 560) + Math.sin(age * 4 + i * 2) * 60;
        const r = age * 400 + i * 40;
        return <ellipse key={`l${i}`} cx={x} cy={y} rx={11} ry={6} fill={i % 3 === 0 ? '#e76f51' : i % 3 === 1 ? '#f4a261' : '#7cb518'} transform={`rotate(${r} ${x} ${y})`} />;
      })}
    </g>
  );
};

export const Fireworks: React.FC<{ e: FxEvent; t: number }> = ({ e, t }) => (
  <g>
    {fireworkBursts(e).map((b, i) => {
      const age = t - b.t;
      if (age < -0.35 || age > 1.6) return null;
      if (age < 0) {
        const up = interpolate(age, [-0.35, 0], [0, 1], clamp);
        const ry = interpolate(up, [0, 1], [900, b.y], { easing: Easing.out(Easing.quad) });
        return (
          <g key={i}>
            <line x1={b.x} y1={ry} x2={b.x} y2={ry + 50} stroke="#ffe8a3" strokeWidth={4} strokeLinecap="round" opacity={0.7} />
            <circle cx={b.x} cy={ry} r={5} fill="#fff" />
          </g>
        );
      }
      const fade = 1 - age / 1.6;
      const n = 36;
      return (
        <g key={i}>
          <circle cx={b.x} cy={b.y} r={60 + age * 120} fill={b.colors[0]} opacity={Math.max(0, 0.22 - age * 0.45)} />
          {Array.from({ length: n }).map((_, k) => {
            const a = (k / n) * Math.PI * 2;
            const r = (300 + (k % 3) * 60) * (1 - Math.exp(-age * 3));
            const px = b.x + Math.cos(a) * r * 0.9;
            const py = b.y + Math.sin(a) * r * 0.9 + 90 * age * age;
            const tx = b.x + Math.cos(a) * r * 0.65;
            const ty = b.y + Math.sin(a) * r * 0.65 + 90 * age * age;
            return (
              <g key={k} opacity={fade}>
                <line x1={tx} y1={ty} x2={px} y2={py} stroke={b.colors[k % 2]} strokeWidth={4} strokeLinecap="round" />
                <circle cx={px} cy={py} r={4.5} fill={b.colors[k % 2]} />
              </g>
            );
          })}
        </g>
      );
    })}
  </g>
);

// ---------- Small world-space effects at a point ----------
export const Sparkle: React.FC<{ x: number; y: number; age: number; dur: number }> = ({ x, y, age, dur }) => {
  if (age < 0 || age > dur) return null;
  return (
    <g>
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2 + age;
        const r = 40 + age * 60;
        const s = Math.max(0, Math.sin((age / dur) * Math.PI)) * (0.6 + 0.4 * Math.sin(age * 12 + i));
        const sx = x + Math.cos(a) * r;
        const sy = y + Math.sin(a) * r * 0.7;
        return <path key={i} d="M 0 -12 L 3 -3 L 12 0 L 3 3 L 0 12 L -3 3 L -12 0 L -3 -3 Z" fill={i % 2 ? '#ffd60a' : '#ffffff'} transform={`translate(${sx} ${sy}) scale(${s})`} />;
      })}
    </g>
  );
};

export const Hearts: React.FC<{ x: number; y: number; age: number; dur: number }> = ({ x, y, age, dur }) => {
  if (age < 0 || age > dur) return null;
  return (
    <g>
      {Array.from({ length: 6 }).map((_, i) => {
        const a = age - i * 0.12;
        if (a < 0) return null;
        const hx = x + Math.sin(a * 4 + i * 2) * 26 + (i - 2.5) * 16;
        const hy = y - a * 120;
        const o = Math.max(0, 1 - a / dur);
        const s = 0.7 + (i % 3) * 0.2;
        return <path key={i} d="M 0 12 L -13 -1 A 7 7 0 0 1 0 -10 A 7 7 0 0 1 13 -1 Z" fill="#ff4d6d" opacity={o} transform={`translate(${hx} ${hy}) scale(${s})`} />;
      })}
    </g>
  );
};

export const Confetti: React.FC<{ e: FxEvent; t: number }> = ({ e, t }) => {
  const age = t - e.t;
  if (age < 0 || age > e.dur + 2) return null;
  const colors = ['#ff4d6d', '#ffd60a', '#4cc9f0', '#80ed99', '#c77dff'];
  return (
    <g>
      {Array.from({ length: 60 }).map((_, i) => {
        const x = (i * 97) % 1920 + Math.sin(age * 2 + i) * 30;
        const y = -40 + age * (180 + (i % 5) * 40) - ((i * 53) % 300);
        return <rect key={i} x={x} y={y} width={12} height={7} fill={colors[i % 5]} transform={`rotate(${age * 300 + i * 30} ${x} ${y})`} />;
      })}
    </g>
  );
};
