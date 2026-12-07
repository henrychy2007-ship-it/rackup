import type { DrillTag } from './sessionPlan';
import type { AttemptResult, TierId } from './types';

// Drill library schema + load-time validator. Coordinates are in diamonds on a 4 x 8 grid:
// x 0..4 across the table, y 0..8 from the foot rail (y = 0) to the head rail (y = 8).

export type Point = readonly [number, number];

export type Zone =
  | { shape: 'circle'; at: Point; r: number }
  | { shape: 'rect'; at: Point; w: number; h: number }; // `at` is the top-left corner

export interface DrillPath {
  kind: 'cue' | 'object';
  points: Point[];
}

/** A numbered ball in a multi-ball layout. */
export interface RackBall {
  n: number;
  at: Point;
}

/** One shot of a run-out: pot ball `ball` into `pocket`; the cue ball travels along `cue`. */
export interface RackStep {
  ball: number;
  pocket: Point;
  /** From where the cue ball sits, through contact, to where it should stop for the next shot. */
  cue: Point[];
  spin?: Spin;
}

export interface Rack {
  balls: RackBall[];
  steps: RackStep[];
}

export interface Diagram {
  cueBall: Point;
  objectBall: Point;
  pocket?: Point;
  zone?: Zone;
  paths: DrillPath[];
  /** Multi-ball drills only. `objectBall` and `paths` then mirror the first shot. */
  rack?: Rack;
}

/** One animatable shot: used by the shot-by-shot player for single and multi-ball drills. */
export interface ShotStep {
  /** Ball number (0 for an unnumbered object ball). */
  ball: number;
  spin?: Spin;
  cue: Point[];
  object: Point[];
  zone?: Zone;
}

export function shotSteps(g: Diagram): ShotStep[] {
  if (g.rack) {
    const at = new Map(g.rack.balls.map((b) => [b.n, b.at]));
    return g.rack.steps.map((s) => ({ ball: s.ball, spin: s.spin, cue: s.cue, object: [at.get(s.ball)!, s.pocket] }));
  }
  const cue = g.paths.find((p) => p.kind === 'cue')?.points ?? [g.cueBall];
  const object = g.paths.find((p) => p.kind === 'object')?.points ?? [g.objectBall];
  return [{ ball: 0, cue, object, zone: g.zone }];
}

export type TipLabel = 'Center' | 'Stop' | 'Draw' | 'Follow' | 'Stun' | 'Left' | 'Right';

export interface TipContact {
  /** -1 (left) .. 1 (right) */
  x: number;
  /** -1 (bottom / draw) .. 1 (top / follow) */
  y: number;
  label: TipLabel;
  notes: string[];
}

/** run: multi-ball run-out, each ball logged as potted with shape / potted without / missed. */
export type DrillScoring = 'pot' | 'zone' | 'run';

export type Spin = 'none' | 'stop' | 'backspin' | 'topspin' | 'stun';

/** Copy for the 4-step coaching deck (cover, strike zone, mechanics, follow-through, target). */
export interface Coach {
  hook: string;
  coverLabel: string;
  bridge: string;
  strikeCaption: string;
  spin: Spin;
  mechanicsTitle: string;
  mechanicsCaption: string;
  throughCaption: string;
  throughChip: string;
  targetCaption: string;
}

export interface Drill {
  id: string;
  number: number;
  name: string;
  tag: DrillTag;
  /** Difficulty band. Packs above your rank unlock as you level up or rank up. */
  tier: TierId;
  /** Same layout as a rating-test skill. */
  testLayout: boolean;
  /** False only for Bank: shown with "Not part of your rating". */
  rated: boolean;
  shots: number;
  scoring: DrillScoring;
  goal: string;
  setup: string[];
  scoringNote: string;
  tip?: TipContact;
  diagram: Diagram;
  coach: Coach;
}

export interface DrillLibrary {
  version: number;
  drills: Drill[];
}

export const DRILL_RESULTS: Record<DrillScoring, readonly AttemptResult[]> = {
  pot: ['make', 'miss'],
  zone: ['in', 'close', 'out'],
  run: ['in', 'close', 'out'],
};

const TIER_IDS: readonly TierId[] = ['bronze', 'silver', 'gold', 'platinum', 'diamond', 'master'];

const TAGS: readonly DrillTag[] = ['potting', 'speed', 'cueBall', 'bank'];

const inTable = (p: unknown): p is Point =>
  Array.isArray(p) && p.length === 2 && typeof p[0] === 'number' && typeof p[1] === 'number' && p[0] >= 0 && p[0] <= 4 && p[1] >= 0 && p[1] <= 8;

/** Throws a descriptive error on the first problem. Run at load time and in unit tests. */
export function validateLibrary(json: unknown): DrillLibrary {
  const lib = json as DrillLibrary;
  const err = (m: string): never => {
    throw new Error(`drills: ${m}`);
  };
  if (!lib || typeof lib.version !== 'number' || !Array.isArray(lib.drills)) err('missing version or drills');
  const ids = new Set<string>();
  lib.drills.forEach((d, i) => {
    const w = `#${i} ${d?.id ?? '?'}`;
    if (typeof d.id !== 'string' || ids.has(d.id)) err(`${w}: missing or duplicate id`);
    ids.add(d.id);
    if (d.number !== i + 1) err(`${w}: numbers must run 1..n in order`);
    if (!d.name || !d.goal || !d.scoringNote || !Array.isArray(d.setup) || d.setup.length === 0) err(`${w}: missing copy`);
    if (!TAGS.includes(d.tag)) err(`${w}: bad tag`);
    if (d.rated !== (d.tag !== 'bank')) err(`${w}: only Bank is unrated`);
    if (d.shots !== 10) err(`${w}: shots must be 10`);
    if (!(d.scoring in DRILL_RESULTS)) err(`${w}: bad scoring`);
    if (!TIER_IDS.includes(d.tier)) err(`${w}: bad tier`);
    if ((d.tag === 'potting' || d.tag === 'bank') !== (d.scoring === 'pot')) err(`${w}: potting/bank score pot, speed/cue ball score zone or run`);
    if ((d.scoring === 'run') !== Boolean(d.diagram?.rack)) err(`${w}: run scoring needs a rack, and only run drills have one`);
    if (d.scoring === 'run' && d.tag !== 'cueBall') err(`${w}: run-outs train cue ball control`);
    if (d.tip && (Math.abs(d.tip.x) > 1 || Math.abs(d.tip.y) > 1 || d.tip.notes.length === 0)) err(`${w}: bad tip`);
    const g = d.diagram;
    if (!g || !inTable(g.cueBall) || !inTable(g.objectBall)) err(`${w}: balls must be on the table`);
    if (g.pocket && !inTable(g.pocket)) err(`${w}: pocket off table`);
    if (!Array.isArray(g.paths) || g.paths.length === 0) err(`${w}: needs at least one path`);
    g.paths.forEach((p) => {
      if (p.points.length < 2 || !p.points.every(inTable)) err(`${w}: path points must be on the table`);
    });
    if (g.zone && !inTable(g.zone.at)) err(`${w}: zone off table`);
    if (g.rack) {
      const nums = new Set(g.rack.balls.map((b) => b.n));
      if (g.rack.balls.length < 2 || nums.size !== g.rack.balls.length || !g.rack.balls.every((b) => inTable(b.at))) err(`${w}: bad rack balls`);
      if (g.rack.steps.length !== g.rack.balls.length) err(`${w}: one step per ball`);
      const order = new Set<number>();
      g.rack.steps.forEach((st) => {
        if (!nums.has(st.ball) || order.has(st.ball)) err(`${w}: steps must pot each ball once`);
        order.add(st.ball);
        if (!inTable(st.pocket) || st.cue.length < 2 || !st.cue.every(inTable)) err(`${w}: step off table`);
      });
      if (10 % g.rack.balls.length !== 0) err(`${w}: rack size must divide 10 shots`);
    }
    const c = d.coach;
    const SPINS: readonly Spin[] = ['none', 'stop', 'backspin', 'topspin', 'stun'];
    if (!c || !SPINS.includes(c.spin)) err(`${w}: coach missing or bad spin`);
    for (const k of ['hook', 'coverLabel', 'bridge', 'strikeCaption', 'mechanicsTitle', 'mechanicsCaption', 'throughCaption', 'throughChip', 'targetCaption'] as const) {
      if (typeof c[k] !== 'string' || c[k].length === 0) err(`${w}: coach.${k} missing`);
    }
  });
  return lib;
}

export function drillScore(results: readonly AttemptResult[], scoring: DrillScoring, shots = 10): number | null {
  // A run-out logs each ball like a zone shot: potted with shape / potted without / missed.
  if (results.length < shots) return null;
  const pts = { make: 1, miss: 0, in: 1, close: 0.5, out: 0 } as const;
  for (const r of results) if (!DRILL_RESULTS[scoring].includes(r)) throw new Error(`"${r}" is not a ${scoring} result`);
  return Math.round((results.reduce((s, r) => s + pts[r], 0) / shots) * 100);
}
