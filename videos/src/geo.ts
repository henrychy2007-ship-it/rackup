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

/** Rotate a direction by `deg` (positive turns clockwise on screen, since y points down). */
export const rot = (v: Pt, deg: number): Pt => {
  const r = (deg * Math.PI) / 180;
  return [v[0] * Math.cos(r) - v[1] * Math.sin(r), v[0] * Math.sin(r) + v[1] * Math.cos(r)];
};

/** Where a ball centre moving from `p` along `dir` meets the cushion line. */
export function toRail(p: Pt, dir: Pt): Pt {
  const d = unit(dir);
  const ts = [
    d[0] > 0 ? (8 - R - p[0]) / d[0] : d[0] < 0 ? (R - p[0]) / d[0] : Infinity,
    d[1] > 0 ? (4 - R - p[1]) / d[1] : d[1] < 0 ? (R - p[1]) / d[1] : Infinity,
  ];
  return add(p, scale(d, Math.min(...ts)));
}

/** Cue ball centre at the moment it touches `ob`, travelling from `p` along `dir` (null if it misses). */
export function contactPoint(p: Pt, dir: Pt, ob: Pt): Pt | null {
  const d = unit(dir);
  const f = sub(p, ob);
  const b = f[0] * d[0] + f[1] * d[1];
  const c = f[0] * f[0] + f[1] * f[1] - 4 * R * R;
  const disc = b * b - c;
  if (disc < 0) return null;
  return add(p, scale(d, -b - Math.sqrt(disc)));
}

/** The tangent line direction after contact, on the side the cue ball was heading. */
export function tangentDir(objectDir: Pt, cueDir: Pt): Pt {
  const t: Pt = [-objectDir[1], objectDir[0]];
  return t[0] * cueDir[0] + t[1] * cueDir[1] >= 0 ? t : scale(t, -1);
}
