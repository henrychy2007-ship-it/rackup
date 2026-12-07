import { useEffect, useId, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, G, Polygon, Polyline, Rect, Text as SvgText } from 'react-native-svg';

import type { Diagram, DrillPath } from '@/core/drills';
import { arrowHead, Ball, BALL_R, CueBall, H, pathLength, pts, px, TableBed, U, W } from '@/features/table/bed';
import { lounge } from '@/ui/theme';

const AnimatedPolyline = Animated.createAnimatedComponent(Polyline);
const AnimatedG = Animated.createAnimatedComponent(G);

interface Props {
  diagram: Diagram;
  /** Rendered width in px; height follows the table's 1:2 shape. */
  width: number;
  /** Draw the paths on once when mounted. Off = static. */
  animate?: boolean;
  /** Turn the table on its side (head rail on the left) for short panels. */
  landscape?: boolean;
}

/**
 * Top-down drill diagram. Single-ball drills show the cue and object paths; run-outs show every
 * numbered ball, each shot's cue path and a numbered marker where the cue ball should stop.
 */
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

  const rack = diagram.rack;
  const paths: DrillPath[] = rack
    ? rack.steps.flatMap((s) => {
        const at = rack.balls.find((b) => b.n === s.ball)!.at;
        return [
          { kind: 'object' as const, points: [at, s.pocket] },
          { kind: 'cue' as const, points: s.cue },
        ];
      })
    : diagram.paths;
  const [cbx, cby] = px(diagram.cueBall);
  const [obx, oby] = px(diagram.objectBall);
  const z = diagram.zone;
  const textRot = landscape ? 90 : undefined;

  // Wrapped in a View: on web a bare <svg> paints under an absolutely positioned sibling
  // (Felt's background), which hid the table on the logger and drill cards.
  return (
    <View>
      <Svg
        width={width}
        height={landscape ? (width * W) / H : (width * H) / W}
        viewBox={landscape ? `0 0 ${H} ${W}` : `0 0 ${W} ${H}`}
        accessibilityLabel="Table diagram"
      >
        <G transform={landscape ? `translate(0 ${W}) rotate(-90)` : undefined}>
          <TableBed gid={gid} />

          {!rack && diagram.pocket && (() => {
            const [x, y] = px(diagram.pocket);
            return <Circle cx={x} cy={y} r={14} fill="none" stroke={lounge.objectPath} strokeWidth={2} />;
          })()}

          {z?.shape === 'circle' && (
            <Circle cx={px(z.at)[0]} cy={px(z.at)[1]} r={z.r * U} fill={lounge.zone} stroke={lounge.zoneEdge} strokeWidth={1.5} strokeDasharray="5 4" />
          )}
          {z?.shape === 'rect' && (
            <Rect x={px(z.at)[0]} y={px(z.at)[1]} width={z.w * U} height={z.h * U} fill={lounge.zone} stroke={lounge.zoneEdge} strokeWidth={1.5} strokeDasharray="5 4" />
          )}

          {/* Paths: stroke-dashoffset from full length to 0 draws each one on */}
          {paths.map((p, i) => {
            const len = pathLength(p.points);
            return (
              <AnimatedPolyline
                key={i}
                points={pts(p.points)}
                fill="none"
                stroke={p.kind === 'cue' ? lounge.cuePath : lounge.objectPath}
                strokeWidth={rack ? 1.8 : 2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={`${len} ${len}`}
                strokeDashoffset={progress.interpolate({ inputRange: [0, 1], outputRange: [len, 0] })}
                opacity={rack && p.kind === 'object' ? 0.6 : 0.9}
              />
            );
          })}

          <AnimatedG opacity={progress.interpolate({ inputRange: [0, 0.85, 1], outputRange: [0, 0, 1] })}>
            {paths.map((p, i) => (
              <Polygon key={i} points={arrowHead(p.points)} fill={p.kind === 'cue' ? lounge.cuePath : lounge.objectPath} />
            ))}
          </AnimatedG>

          {rack ? (
            <>
              {/* Where the cue ball should stop after each shot */}
              {rack.steps.slice(0, -1).map((s, i) => {
                const [x, y] = px(s.cue[s.cue.length - 1]!);
                return (
                  <G key={`rest${i}`}>
                    <Circle cx={x} cy={y} r={BALL_R + 1.5} fill="none" stroke="#FFFFFF" strokeWidth={1.2} strokeDasharray="2 2" />
                    <SvgText x={x + 9} y={y - 6} fontSize={9} fontWeight="900" fontFamily="sans-serif" fill="#FFFFFF" transform={textRot ? `rotate(${textRot} ${x + 9} ${y - 6})` : undefined}>
                      {i + 1}
                    </SvgText>
                  </G>
                );
              })}
              {rack.balls.map((b) => {
                const [x, y] = px(b.at);
                return <Ball key={b.n} x={x} y={y} n={b.n} rotate={textRot} />;
              })}
            </>
          ) : (
            <>
              {/* Ghost ball: where the cue ball's centre must be at contact */}
              {(() => {
                const end = diagram.paths.find((p) => p.kind === 'cue')?.points[1];
                if (!end) return null;
                const [gx, gy] = px(end);
                if (Math.hypot(gx - obx, gy - oby) > BALL_R * 3) return null;
                return <Circle cx={gx} cy={gy} r={BALL_R} fill="none" stroke="#FFFFFFAA" strokeWidth={1.2} strokeDasharray="2.5 2.5" />;
              })()}
              <Ball x={obx} y={oby} n={0} />
            </>
          )}
          <Circle cx={cbx} cy={cby} r={BALL_R + 5} fill="none" stroke="#FFFFFF66" strokeWidth={1} strokeDasharray="3 3" />
          <CueBall x={cbx} y={cby} />
        </G>
      </Svg>
    </View>
  );
}
