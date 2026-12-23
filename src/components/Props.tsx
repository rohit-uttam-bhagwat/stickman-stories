import React from 'react';

export const BalloonFig: React.FC<{ x: number; y: number; ax: number; ay: number; color?: string }> = ({ x, y, ax, ay, color = '#ff4d6d' }) => (
  <g>
    <path d={`M ${ax} ${ay} Q ${(ax + x) / 2 + 14} ${(ay + y) / 2 + 10} ${x} ${y + 34}`} stroke="#555" strokeWidth={2} fill="none" />
    <ellipse cx={x} cy={y} rx={27} ry={33} fill={color} />
    <ellipse cx={x - 9} cy={y - 12} rx={6} ry={9} fill="#fff" opacity={0.5} />
    <polygon points={`${x - 5},${y + 35} ${x + 5},${y + 35} ${x},${y + 28}`} fill={color} />
  </g>
);

// Origin: the hand (cone held) or the top of the head (upside-down "hat").
export const IceCreamFig: React.FC<{ onHead: boolean; spin: number }> = ({ onHead, spin }) => {
  if (onHead)
    return (
      <g>
        {/* melted scoop + drips with the cone upside down on top */}
        <path d="M -22 6 Q -24 -12 0 -14 Q 24 -12 22 6 Q 16 2 14 12 Q 10 4 4 8 Q -2 2 -6 14 Q -10 4 -16 10 Q -18 4 -22 6 Z" fill="#ffb3c6" stroke="#e5738f" strokeWidth={2} />
        <polygon points="-13,-10 13,-10 0,-46" fill="#e9b872" stroke="#b07a35" strokeWidth={2.5} />
        <path d="M -8 -18 L 6 -30 M -4 -12 L 9 -22 M 6 -14 L -5 -28" stroke="#b07a35" strokeWidth={1.5} />
        <circle cx={-6} cy={-6} r={2} fill="#ff4d6d" />
        <circle cx={7} cy={-5} r={2} fill="#4cc9f0" />
      </g>
    );
  return (
    <g transform={`rotate(${spin})`}>
      <polygon points="-11,-8 11,-8 0,26" fill="#e9b872" stroke="#b07a35" strokeWidth={2.5} />
      <circle cx={0} cy={-18} r={15} fill="#ffb3c6" stroke="#e5738f" strokeWidth={2} />
      <circle cx={-5} cy={-22} r={2} fill="#ff4d6d" />
      <circle cx={5} cy={-16} r={2} fill="#4cc9f0" />
      <circle cx={0} cy={-34} r={5} fill="#e63946" />
    </g>
  );
};

export const CartFig: React.FC = () => (
  <g>
    <rect x={-85} y={-66} width={170} height={52} rx={14} fill="#ffb703" stroke="#fb8500" strokeWidth={5} />
    <rect x={-85} y={-66} width={170} height={10} rx={5} fill="#fb8500" />
    <text x={0} y={-28} fontFamily="Fredoka, Arial, sans-serif" fontWeight={700} fontSize={22} textAnchor="middle" fill="#fff">
      ZOOM
    </text>
    {[-52, 52].map((wx) => (
      <circle key={wx} cx={wx} cy={-8} r={10} fill="#333" stroke="#999" strokeWidth={3} />
    ))}
  </g>
);
