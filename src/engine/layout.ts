// Global frame constants and helpers shared by all worlds.
import type { Track } from '../catalog/types';

export const W = 1920;
export const H = 1080;
export const GROUND = 880; // every world's ground line (world y)

const easeInOut = (u: number) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
const easeIn = (u: number) => u * u;
const easeOut = (u: number) => 1 - (1 - u) * (1 - u);
export const EASE = { inOut: easeInOut, in: easeIn, out: easeOut, linear: (u: number) => u };

// A ride track: cosine-smoothed polyline + a ride profile [progress, x, easing].
export const makeTrack = (pts: [number, number][], ride: [number, number, keyof typeof EASE][], rideNote: string): Track => {
  const y = (x: number): number => {
    if (x <= pts[0][0]) return pts[0][1];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      if (x <= x1) {
        const m = (1 - Math.cos(((x - x0) / (x1 - x0)) * Math.PI)) / 2;
        return y0 + (y1 - y0) * m;
      }
    }
    return pts[pts.length - 1][1];
  };
  const angle = (x: number) => (Math.atan2(y(x + 2) - y(x - 2), 4) * 180) / Math.PI;
  const rideX = (p: number) => {
    const q = Math.max(0, Math.min(1, p));
    for (let i = 0; i < ride.length - 1; i++) {
      const [p0, x0] = ride[i];
      const [p1, x1, e] = ride[i + 1];
      if (q <= p1) return x0 + (x1 - x0) * EASE[e]((q - p0) / (p1 - p0));
    }
    return ride[ride.length - 1][1];
  };
  return { pts, startX: ride[0][1], endX: ride[ride.length - 1][1], y, angle, rideX, rideNote };
};
