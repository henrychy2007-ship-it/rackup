import { createContext, useContext } from 'react';
import { Circle, Defs, G, Polyline, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';

import type { Point } from '@/core/drills';
import { lounge } from '@/ui/theme';

// Shared table geometry and drawing. Grid is 4 x 8 diamonds; the foot rail (y = 0) is drawn at the top.
export const U = 40; // px per diamond in viewBox units
export const RAIL = 18;
export const W = 4 * U + RAIL * 2;
export const H = 8 * U + RAIL * 2;
// Drawn ~30% larger than true scale (0.09) so numbers stay readable on a phone.
export const BALL_R = 0.115 * U;
const POCKET_R = 11;

export const px = ([x, y]: Point) => [RAIL + x * U, RAIL + y * U] as const;
export const pts = (p: readonly Point[]) => p.map((q) => px(q).join(',')).join(' ');
export const pathLength = (p: readonly Point[]) =>
  p.slice(1).reduce((s, q, i) => {
    const [ax, ay] = px(p[i]!);
    const [bx, by] = px(q);
    return s + Math.hypot(bx - ax, by - ay);
  }, 0);

/** Arrowhead at the end of a path, pointing along its last segment. */
export function arrowHead(p: readonly Point[]): string {
  const [ax, ay] = px(p[p.length - 2]!);
  const [bx, by] = px(p[p.length - 1]!);
  const len = Math.hypot(bx - ax, by - ay) || 1;
  const ux = (bx - ax) / len;
  const uy = (by - ay) / len;
  const s = 7;
  return [
    `${bx + ux * 2},${by + uy * 2}`,
    `${bx - ux * s * 1.6 + -uy * s},${by - uy * s * 1.6 + ux * s}`,
    `${bx - ux * s * 1.6 - -uy * s},${by - uy * s * 1.6 - ux * s}`,
  ].join(' ');
}

/** Point a fraction `t` (0..1) of the way along a polyline, in viewBox px. */
export function along(p: readonly Point[], t: number): [number, number] {
  const total = pathLength(p);
  if (p.length < 2 || total === 0) return [...px(p[0]!)] as [number, number];
  let left = Math.max(0, Math.min(1, t)) * total;
  for (let i = 1; i < p.length; i++) {
    const [ax, ay] = px(p[i - 1]!);
    const [bx, by] = px(p[i]!);
    const seg = Math.hypot(bx - ax, by - ay);
    if (left <= seg || i === p.length - 1) {
      const k = seg === 0 ? 1 : Math.min(1, left / seg);
      return [ax + (bx - ax) * k, ay + (by - ay) * k];
    }
    left -= seg;
  }
  return [...px(p[p.length - 1]!)] as [number, number];
}

const POCKETS: Point[] = [
  [0, 0], [4, 0], [0, 4], [4, 4], [0, 8], [4, 8],
];

/** Cloth colours; the Locker can swap them (rewards). */
export interface Cloth {
  light: string;
  mid: string;
  dark: string;
}
export const DEFAULT_CLOTH: Cloth = { light: '#23885A', mid: '#1A6A45', dark: '#11492F' };
export const ClothContext = createContext<Cloth>(DEFAULT_CLOTH);

/** Rails, cloth, head string, diamond sights and pockets. */
export function TableBed({ gid }: { gid: string }) {
  const cloth = useContext(ClothContext);
  return (
    <>
      <Rect x={0} y={0} width={W} height={H} rx={14} fill={lounge.rail} />
      <Rect x={RAIL - 3} y={RAIL - 3} width={4 * U + 6} height={8 * U + 6} rx={4} fill={lounge.railEdge} />
      <Defs>
        <RadialGradient id={gid} cx="50%" cy="45%" r="70%">
          <Stop offset="0" stopColor={cloth.light} />
          <Stop offset="0.7" stopColor={cloth.mid} />
          <Stop offset="1" stopColor={cloth.dark} />
        </RadialGradient>
      </Defs>
      <Rect x={RAIL} y={RAIL} width={4 * U} height={8 * U} fill={`url(#${gid})`} />
      <Polyline points={pts([[0, 6], [4, 6]])} stroke="rgba(255,255,255,0.12)" strokeWidth={1} strokeDasharray="4 5" />
      <G fill={lounge.sight} opacity={0.75}>
        {[1, 2, 3].map((x) => (
          <G key={`x${x}`}>
            <Circle cx={RAIL + x * U} cy={RAIL / 2} r={2} />
            <Circle cx={RAIL + x * U} cy={H - RAIL / 2} r={2} />
          </G>
        ))}
        {[1, 2, 3, 5, 6, 7].map((y) => (
          <G key={`y${y}`}>
            <Circle cx={RAIL / 2} cy={RAIL + y * U} r={2} />
            <Circle cx={W - RAIL / 2} cy={RAIL + y * U} r={2} />
          </G>
        ))}
      </G>
      {POCKETS.map((p) => {
        const [x, y] = px(p);
        return <Circle key={p.join()} cx={x} cy={y} r={POCKET_R} fill="#000" />;
      })}
    </>
  );
}

// Generic numbered-ball colours (solids 1-8, then 9 and 10 as striped yellow / blue).
const BALL_COLORS = ['#F5C518', '#1D4ED8', '#DC2626', '#7C3AED', '#F97316', '#15803D', '#7F1D1D', '#111111', '#F5C518', '#1D4ED8'];

/** A numbered ball at viewBox px (x, y). n = 0 draws the plain yellow object ball. */
export function Ball({ x, y, n, opacity = 1, rotate }: { x: number; y: number; n: number; opacity?: number; rotate?: number }) {
  const r = BALL_R + (n > 0 ? 1.6 : 0);
  if (n === 0) return <Circle cx={x} cy={y} r={BALL_R} fill={lounge.objectBall} stroke="#00000055" strokeWidth={1} opacity={opacity} />;
  const color = BALL_COLORS[(n - 1) % BALL_COLORS.length]!;
  const stripe = n >= 9;
  return (
    <G opacity={opacity}>
      <Circle cx={x} cy={y} r={r} fill={stripe ? '#FAFAF7' : color} stroke="#00000066" strokeWidth={0.8} />
      {stripe && <Rect x={x - r} y={y - r * 0.5} width={r * 2} height={r} fill={color} />}
      <Circle cx={x} cy={y} r={r * 0.55} fill="#FAFAF7" />
      <SvgText
        x={x}
        y={y + r * 0.32}
        fontSize={r * 0.85}
        fontWeight="900"
        fontFamily="sans-serif"
        textAnchor="middle"
        fill="#111"
        transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined}
      >
        {n}
      </SvgText>
    </G>
  );
}

export function CueBall({ x, y, opacity = 1 }: { x: number; y: number; opacity?: number }) {
  return <Circle cx={x} cy={y} r={BALL_R} fill="#FAFAF7" stroke="#00000055" strokeWidth={1} opacity={opacity} />;
}
