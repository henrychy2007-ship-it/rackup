import { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { useId } from 'react';
import Svg, { Circle, Defs, G, Polygon, Polyline, RadialGradient, Rect, Stop } from 'react-native-svg';

import type { Diagram, Point } from '@/core/drills';
import { lounge } from '@/ui/theme';

// Top-down table. Grid is 4 x 8 diamonds; the foot rail (y = 0) is drawn at the top.
const U = 40; // px per diamond in viewBox units
const RAIL = 18;
const W = 4 * U + RAIL * 2;
const H = 8 * U + RAIL * 2;
const BALL_R = 0.09 * U; // 2.25" ball on a ~12.5" diamond
const POCKET_R = 11;

const px = ([x, y]: Point) => [RAIL + x * U, RAIL + y * U] as const;
const pts = (p: readonly Point[]) => p.map((q) => px(q).join(',')).join(' ');
const length = (p: readonly Point[]) =>
  p.slice(1).reduce((s, q, i) => {
    const [ax, ay] = px(p[i]!);
    const [bx, by] = px(q);
    return s + Math.hypot(bx - ax, by - ay);
  }, 0);

const AnimatedPolyline = Animated.createAnimatedComponent(Polyline);
const AnimatedG = Animated.createAnimatedComponent(G);

/** Arrowhead at the end of a path, pointing along its last segment. */
function arrowHead(p: readonly Point[]): string {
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

const POCKETS: Point[] = [
  [0, 0], [4, 0], [0, 4], [4, 4], [0, 8], [4, 8],
];

interface Props {
  diagram: Diagram;
  /** Rendered width in px; height follows the table's 1:2 shape. */
  width: number;
  /** Draw the paths on once when mounted. Off = static. */
  animate?: boolean;
  /** Turn the table on its side (head rail on the left) for short panels. */
  landscape?: boolean;
}

export function TableDiagram({ diagram, width, animate = true, landscape = false }: Props) {
  const [progress] = useState(() => new Animated.Value(animate ? 0 : 1));
  const gid = `cloth${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  useEffect(() => {
    if (!animate) return;
    // Paths draw on once; nothing loops.
    Animated.timing(progress, {
      toValue: 1,
      duration: 1100,
      delay: 250,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [animate, progress]);

  const [cbx, cby] = px(diagram.cueBall);
  const [obx, oby] = px(diagram.objectBall);
  const z = diagram.zone;

  return (
    <Svg
      width={width}
      height={landscape ? (width * W) / H : (width * H) / W}
      viewBox={landscape ? `0 0 ${H} ${W}` : `0 0 ${W} ${H}`}
      accessibilityLabel="Table diagram"
    >
      <G transform={landscape ? `translate(0 ${W}) rotate(-90)` : undefined}>
      {/* Rails and cloth */}
      <Rect x={0} y={0} width={W} height={H} rx={14} fill={lounge.rail} />
      <Rect x={RAIL - 3} y={RAIL - 3} width={4 * U + 6} height={8 * U + 6} rx={4} fill={lounge.railEdge} />
      <Defs>
        <RadialGradient id={gid} cx="50%" cy="45%" r="70%">
          <Stop offset="0" stopColor="#23885A" />
          <Stop offset="0.7" stopColor="#1A6A45" />
          <Stop offset="1" stopColor="#11492F" />
        </RadialGradient>
      </Defs>
      <Rect x={RAIL} y={RAIL} width={4 * U} height={8 * U} fill={`url(#${gid})`} />
      {/* Head string, faint */}
      <Polyline points={pts([[0, 6], [4, 6]])} stroke="rgba(255,255,255,0.12)" strokeWidth={1} strokeDasharray="4 5" />

      {/* Diamond sights */}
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
      {diagram.pocket && (() => {
        const [x, y] = px(diagram.pocket);
        return <Circle cx={x} cy={y} r={POCKET_R + 3} fill="none" stroke={lounge.objectPath} strokeWidth={2} />;
      })()}

      {/* Target zone */}
      {z?.shape === 'circle' && (
        <Circle cx={px(z.at)[0]} cy={px(z.at)[1]} r={z.r * U} fill={lounge.zone} stroke={lounge.zoneEdge} strokeWidth={1.5} strokeDasharray="5 4" />
      )}
      {z?.shape === 'rect' && (
        <Rect x={px(z.at)[0]} y={px(z.at)[1]} width={z.w * U} height={z.h * U} fill={lounge.zone} stroke={lounge.zoneEdge} strokeWidth={1.5} strokeDasharray="5 4" />
      )}

      {/* Paths: stroke-dashoffset from full length to 0 draws each one on */}
      {diagram.paths.map((p, i) => {
        const len = length(p.points);
        return (
          <AnimatedPolyline
            key={i}
            points={pts(p.points)}
            fill="none"
            stroke={p.kind === 'cue' ? lounge.cuePath : lounge.objectPath}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={`${len} ${len}`}
            strokeDashoffset={progress.interpolate({ inputRange: [0, 1], outputRange: [len, 0] })}
            opacity={0.9}
          />
        );
      })}

      {/* Arrowheads fade in as the paths finish */}
      <AnimatedG opacity={progress.interpolate({ inputRange: [0, 0.85, 1], outputRange: [0, 0, 1] })}>
        {diagram.paths.map((p, i) => (
          <Polygon key={i} points={arrowHead(p.points)} fill={p.kind === 'cue' ? lounge.cuePath : lounge.objectPath} />
        ))}
      </AnimatedG>

      {/* Ghost ball: where the cue ball's centre must be at contact */}
      {(() => {
        const first = diagram.paths.find((p) => p.kind === 'cue');
        const end = first?.points[1];
        if (!end) return null;
        const [gx, gy] = px(end);
        if (Math.hypot(gx - obx, gy - oby) > BALL_R * 3) return null;
        return <Circle cx={gx} cy={gy} r={BALL_R} fill="none" stroke="#FFFFFFAA" strokeWidth={1.2} strokeDasharray="2.5 2.5" />;
      })()}

      {/* Balls on top */}
      <Circle cx={cbx} cy={cby} r={BALL_R + 5} fill="none" stroke="#FFFFFF66" strokeWidth={1} strokeDasharray="3 3" />
      <Circle cx={obx} cy={oby} r={BALL_R} fill={lounge.objectBall} stroke="#00000055" strokeWidth={1} />
      <Circle cx={cbx} cy={cby} r={BALL_R} fill="#FAFAF7" stroke="#00000055" strokeWidth={1} />
      </G>
    </Svg>
  );
}
