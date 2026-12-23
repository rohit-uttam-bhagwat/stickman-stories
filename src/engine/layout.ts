// The park world: one long continuous strip. All x values are world pixels.
export const W = 1920;
export const H = 1080;
export const GROUND = 880;

// ---------- Roller coaster ----------
export const TRACK_PTS: [number, number][] = [
  [4450, 820],
  [4750, 820],
  [5150, 440],
  [5500, 830],
  [5800, 600],
  [6100, 800],
  [6560, 800],
];
export const CART_START_X = 4750;
export const CART_END_X = 6380;

export const trackY = (x: number): number => {
  if (x <= TRACK_PTS[0][0]) return TRACK_PTS[0][1];
  for (let i = 0; i < TRACK_PTS.length - 1; i++) {
    const [x0, y0] = TRACK_PTS[i];
    const [x1, y1] = TRACK_PTS[i + 1];
    if (x <= x1) {
      const u = (x - x0) / (x1 - x0);
      const m = (1 - Math.cos(u * Math.PI)) / 2;
      return y0 + (y1 - y0) * m;
    }
  }
  return TRACK_PTS[TRACK_PTS.length - 1][1];
};
export const trackAngle = (x: number) => (Math.atan2(trackY(x + 2) - trackY(x - 2), 4) * 180) / Math.PI;

// Cart ride profile: [progress, x] with per-segment easing (slow clack up, fast drop, swoop, coast).
// Story authors can time things with these: peak at 38%, bottom at 55%, second hill at 72%.
export const RIDE_KEYS: [number, number][] = [
  [0, CART_START_X],
  [0.38, 5150],
  [0.55, 5500],
  [0.72, 5800],
  [1, CART_END_X],
];
const easeInOut = (u: number) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
const easeIn = (u: number) => u * u;
const easeOut = (u: number) => 1 - (1 - u) * (1 - u);
const RIDE_EASE = [easeInOut, easeIn, easeOut, easeOut];
export const rideX = (p: number) => {
  const q = Math.max(0, Math.min(1, p));
  for (let i = 0; i < RIDE_KEYS.length - 1; i++) {
    const [p0, x0] = RIDE_KEYS[i];
    const [p1, x1] = RIDE_KEYS[i + 1];
    if (q <= p1) return x0 + (x1 - x0) * RIDE_EASE[i]((q - p0) / (p1 - p0));
  }
  return CART_END_X;
};

// ---------- Locations & anchors ----------
export const LOCATIONS = {
  gate: { x: 450, label: 'Park entrance with a big arch' },
  balloon_stall: { x: 1500, label: 'Balloon stall with a vendor' },
  snack_stall: { x: 2400, label: 'Ice cream stall with a vendor' },
  lawn: { x: 3150, label: 'Open lawn with trees (good for wind)' },
  path: { x: 3950, label: 'Park path with a bench to jump over' },
  coaster: { x: 5400, label: 'Roller coaster with station and exit platform' },
  plaza: { x: 7300, label: 'Castle plaza with a bench and fountain' },
} as const;
export type LocationId = keyof typeof LOCATIONS;

// Named spots characters can move to. y is optional (default: standing on the ground).
export const ANCHORS: Record<string, { x: number; y?: number; note: string }> = {
  'gate.start': { x: -250, note: 'off-screen left, before the gate' },
  'gate.inside': { x: 760, note: 'just inside the entrance arch' },
  'balloon_stall.front': { x: 1420, note: 'customer spot at the balloon stall' },
  'balloon_stall.bunch': { x: 1545, y: GROUND - 330, note: 'the vendor balloon bunch (balloons start here)' },
  'snack_stall.front': { x: 2320, note: 'customer spot at the ice cream stall' },
  'snack_stall.counter': { x: 2445, y: GROUND - 112, note: 'ice cream on the counter (ice cream starts here)' },
  'lawn.center': { x: 3150, note: 'middle of the lawn' },
  'path.before_bench': { x: 3790, note: 'just before the path bench' },
  'path.bench': { x: 3950, note: 'the path bench (jump over it)' },
  'path.after_bench': { x: 4140, note: 'just after the path bench' },
  'coaster.station': { x: 4640, note: 'boarding spot next to the waiting cart' },
  'coaster.cart': { x: CART_START_X, note: 'where the coaster cart waits (cart starts here)' },
  'coaster.exit_ground': { x: 6650, note: 'ground just past the exit platform' },
  'plaza.center': { x: 7020, note: 'castle plaza center' },
  'plaza.kid': { x: 7235, note: 'spot just left of the fountain' },
  'plaza.bench': { x: 7620, note: 'plaza bench (sit here)' },
  'sky.over_lawn': { x: 3380, y: 430, note: 'in the air above the lawn' },
  'sky.over_path': { x: 3980, y: 300, note: 'high above the path' },
  'coaster.peak_air': { x: 5150, y: 200, note: 'just above the coaster peak' },
  'coaster.hill2_air': { x: 5800, y: 390, note: 'just above the second coaster hill' },
};

export const BENCHES = [
  { x: 3950, seatY: GROUND - 58 },
  { x: 7620, seatY: GROUND - 58 },
];
