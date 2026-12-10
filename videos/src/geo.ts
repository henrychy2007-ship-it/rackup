/**
 * Table space is diamonds: x 0..8 along the length (head rail at x=0), y 0..4 across.
 * Pockets sit at the corners and at (4,0) / (4,4).
 */
export type Pt = readonly [number, number];

/** Ball radius in diamonds (2.25" ball on a 100" bed, scaled up ~1.6x so balls read on a phone). */
export const R = 0.17;

export const POCKETS = {
  headTop: [0, 0],
  sideTop: [4, 0],
  footTop: [8, 0],
  headBottom: [0, 4],
  sideBottom: [4, 4],
  footBottom: [8, 4],
} as const satisfies Record<string, Pt>;
export type PocketId = keyof typeof POCKETS;

export const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
export const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];
export const scale = (a: Pt, k: number): Pt => [a[0] * k, a[1] * k];
export const len = (a: Pt) => Math.hypot(a[0], a[1]);
export const unit = (a: Pt): Pt => scale(a, 1 / (len(a) || 1));
export const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Point `d` diamonds from `from`, heading toward `to`. Negative d goes the other way. */
export const along = (from: Pt, to: Pt, d: number): Pt => add(from, scale(unit(sub(to, from)), d));

/** Where the cue ball centre sits at contact to send `object` toward `target` (the ghost ball). */
export const ghostBall = (object: Pt, target: Pt): Pt => along(object, target, -2 * R);
