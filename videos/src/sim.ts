import { Easing, interpolate } from 'remotion';

import { add, lerp, POCKETS, R, scale, sub, unit, type Pt } from './geo';
import type { BallId, Sfx, Step } from './types';

export type BallState = { p: Pt; scale: number; opacity: number };

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const roll = Easing.out(Easing.quad);

/** Ball positions at time t (seconds into the step). Moves for one ball chain from wherever the previous one left it. */
export function ballsAt(step: Step, t: number): Map<BallId, BallState> {
  const out = new Map<BallId, BallState>();
  for (const [id, p] of Object.entries(step.balls) as [BallId, Pt][]) out.set(id, { p, scale: 1, opacity: 1 });

  const moves = [...(step.moves ?? [])].sort((a, b) => a.at - b.at);
  for (const m of moves) {
    const cur = out.get(m.ball);
    if (!cur || t < m.at) continue;
    const raw = clamp01((t - m.at) / m.dur);
    const k = m.ease === 'roll' ? roll(raw) : raw;
    const to = m.pocket ? POCKETS[m.pocket] : m.to;
    const p = lerp(cur.p, to, k);
    // Drop into the pocket over the last stretch of the path.
    const sink = m.pocket ? interpolate(k, [0.82, 1], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 1;
    out.set(m.ball, { p, scale: 0.55 + 0.45 * sink, opacity: sink });
  }
  return out;
}

/** Cue stick tip and butt in table space, or null once it has faded. */
export function cueAt(step: Step, t: number): { tip: Pt; butt: Pt; opacity: number } | null {
  const start = step.balls.cue;
  if (!step.cue || !start) return null;
  const dir = unit(sub(step.cue.toward, start));
  const s = step.cue.strikeAt;

  let gap: number;
  let opacity = 1;
  const practice = (tt: number) => 0.3 + 0.14 * Math.sin((tt / 0.9) * Math.PI * 2);
  if (s === undefined || t < s - 0.75) {
    gap = practice(t);
  } else if (t < s - 0.16) {
    gap = interpolate(t, [s - 0.75, s - 0.16], [practice(s - 0.75), 0.85], { easing: Easing.inOut(Easing.cubic) });
  } else if (t < s) {
    gap = interpolate(t, [s - 0.16, s], [0.85, 0], { easing: Easing.in(Easing.quad) });
  } else {
    gap = interpolate(t, [s, s + 0.14], [0, -0.32], { extrapolateRight: 'clamp', easing: Easing.out(Easing.quad) });
    opacity = interpolate(t, [s + 0.5, s + 0.9], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  }
  if (opacity <= 0) return null;
  const tip = add(start, scale(dir, -(R + gap)));
  return { tip, butt: add(tip, scale(dir, -4.6)), opacity };
}

/** Sounds implied by the step's motion: cue strike, ball-on-ball contact, pocket drop, plus any explicit extras. */
export function sfxEvents(step: Step): { kind: Sfx; at: number; volume: number }[] {
  const ev: { kind: Sfx; at: number; volume: number }[] = [];
  if (step.cue?.strikeAt !== undefined) ev.push({ kind: 'cue', at: step.cue.strikeAt, volume: 0.8 });
  const hit = new Set<number>();
  for (const m of step.moves ?? []) {
    // A non-cue ball starting to move means something just hit it.
    if (m.ball !== 'cue' && !hit.has(m.at)) {
      hit.add(m.at);
      ev.push({ kind: 'clack', at: m.at, volume: 0.9 });
    }
    if (m.pocket) ev.push({ kind: 'pocket', at: m.at + m.dur * 0.88, volume: 0.9 });
  }
  for (const s of step.sfx ?? []) ev.push({ ...s, volume: s.kind === 'rail' ? 0.7 : 0.85 });
  return ev;
}

/** When the step's last bit of motion or pop-in has settled, in seconds. */
export function animEnd(step: Step): number {
  const t = [
    1.3, // contact dot animation
    ...(step.moves ?? []).map((m) => m.at + m.dur),
    ...(step.guides ?? []).map((g) => (g.at ?? 0.2) + 0.5),
    ...(step.ghosts ?? []).map((g) => (g.appearAt ?? 0) + 0.35),
    ...(step.labels ?? []).map((l) => l.appearAt + 0.3),
    step.result ? step.result.appearAt + 0.6 : 0,
    step.result2 ? step.result2.appearAt + 0.6 : 0,
    ...(step.zones ?? []).map((z) => (z.appearAt ?? 0) + 0.4),
    step.hold ?? 0,
    step.source ? step.source.appearAt + 0.6 : 0,
    step.cue?.strikeAt !== undefined ? step.cue.strikeAt + 0.9 : 0,
  ];
  return Math.max(...t);
}
