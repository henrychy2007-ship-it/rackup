import { lerp, type Pt } from './geo';
import type { BallId, Move } from './types';

/**
 * A spinning cue ball bends after contact: approximate the curve with a quadratic Bézier split
 * into short constant-speed moves whose timing follows a decelerating roll.
 */
export function curveMoves(ball: BallId, from: Pt, ctrl: Pt, to: Pt, at: number, dur: number, segments = 10): Move[] {
  const pt = (u: number) => lerp(lerp(from, ctrl, u), lerp(ctrl, to, u), u);
  // Invert the roll easing so equal path steps get increasingly long time slices.
  const timeAt = (u: number) => 1 - Math.sqrt(1 - u);
  const moves: Move[] = [];
  for (let i = 1; i <= segments; i++) {
    const t0 = timeAt((i - 1) / segments);
    const t1 = timeAt(i / segments);
    moves.push({ ball, to: pt(i / segments), at: at + t0 * dur, dur: (t1 - t0) * dur });
  }
  return moves;
}
