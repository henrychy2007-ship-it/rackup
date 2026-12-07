import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Polygon, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';

import type { Spin } from '@/core/drills';
import { lounge } from '@/ui/theme';

const W = 340;
const H = 200;
const FLOOR = 150; // cloth line
const R = 30;

interface Props {
  spin: Spin;
  /** 'contact': tip at the ball. 'through': cue extended past where the ball was. */
  phase: 'contact' | 'through';
  /** Tip height on the ball, -1 (bottom) .. 1 (top). */
  tipY: number;
  width?: number;
  label?: string;
}

/** Side-on view: bridge hand, cue, cue ball and its spin, on a strip of cloth. */
export function SideOnCue({ spin, phase, tipY, width = W, label }: Props) {
  const ballX = phase === 'contact' ? 210 : 290;
  const ballY = FLOOR - R;
  const contactX = 210 - R;
  const tipYpx = ballY - tipY * R * 0.6;
  const tipX = phase === 'contact' ? contactX - 2 : contactX + 48;
  const cueLen = 300;
  const arc = spinArc(spin, ballX, ballY);
  const forward = spin === 'backspin' ? 'SLIDES FORWARD' : spin === 'topspin' ? 'ROLLS FORWARD' : spin === 'none' ? 'NATURAL ROLL' : 'SLIDES, NO ROLL';

  return (
    <Svg width={width} height={(width * H) / W} viewBox={`0 0 ${W} ${H}`} accessibilityLabel="Side-on view of the cue and cue ball">
      <Defs>
        <LinearGradient id="room" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#141619" />
          <Stop offset="1" stopColor="#24282E" />
        </LinearGradient>
        <LinearGradient id="cloth" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#1F7A50" />
          <Stop offset="1" stopColor="#0F3D28" />
        </LinearGradient>
        <LinearGradient id="shaft" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#5A3A1E" />
          <Stop offset="0.45" stopColor="#B88A55" />
          <Stop offset="1" stopColor="#F0DDB8" />
        </LinearGradient>
        <RadialGradient id="sideBall" cx="38%" cy="30%" r="75%">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="0.6" stopColor="#EEEDE6" />
          <Stop offset="1" stopColor="#AFAEA6" />
        </RadialGradient>
      </Defs>
      <Rect x={0} y={0} width={W} height={FLOOR} fill="url(#room)" />
      <Rect x={0} y={FLOOR} width={W} height={H - FLOOR} fill="url(#cloth)" />

      {/* Ghost of where the ball sat, for the follow-through frame */}
      {phase === 'through' && (
        <>
          <Circle cx={210} cy={ballY} r={R} fill="none" stroke="#FFFFFF66" strokeWidth={1.5} strokeDasharray="4 4" />
          <Line x1={contactX + 6} y1={tipYpx - 16} x2={contactX + 46} y2={tipYpx - 16} stroke={lounge.accent} strokeWidth={2.5} />
          <Polygon points={`${contactX + 46},${tipYpx - 21} ${contactX + 54},${tipYpx - 16} ${contactX + 46},${tipYpx - 11}`} fill={lounge.accent} />
          <SvgText x={contactX + 30} y={tipYpx - 26} fill="#FFFFFFCC" fontSize={11} fontFamily="sans-serif" fontWeight="bold" textAnchor="middle">
            THROUGH
          </SvgText>
        </>
      )}

      {/* Bridge hand: flat and low, cue resting in the V of thumb and knuckle */}
      <Path
        d={`M 22 ${FLOOR} C 26 ${FLOOR - 14} 44 ${tipYpx + 12} 66 ${tipYpx + 8} L 96 ${tipYpx + 6} C 104 ${tipYpx + 6} 110 ${tipYpx + 14} 112 ${FLOOR - 8} C 113 ${FLOOR - 3} 116 ${FLOOR} 122 ${FLOOR} Z`}
        fill="#E2BC98"
        stroke="#B78E6A"
        strokeWidth={1}
      />
      <Path d={`M 84 ${tipYpx + 7} C 88 ${tipYpx - 4} 96 ${tipYpx - 4} 100 ${tipYpx + 6}`} fill="#E2BC98" stroke="#B78E6A" strokeWidth={1} />
      <Path d={`M 40 ${FLOOR - 4} q 10 -4 20 0 M 70 ${FLOOR - 4} q 10 -4 20 0`} stroke="#B78E6A" strokeWidth={1} fill="none" />

      {/* Cue: tapered shaft, ferrule, tip */}
      <G>
        <Polygon
          points={`${tipX - cueLen},${tipYpx - 7} ${tipX - 12},${tipYpx - 3.5} ${tipX - 12},${tipYpx + 3.5} ${tipX - cueLen},${tipYpx + 7}`}
          fill="url(#shaft)"
        />
        <Rect x={tipX - 12} y={tipYpx - 3.5} width={9} height={7} fill="#FAFAF7" />
        <Rect x={tipX - 3} y={tipYpx - 3.5} width={4} height={7} rx={1.5} fill="#3B82F6" />
      </G>

      {/* Ball and shadow */}
      <Rect x={ballX - R} y={FLOOR - 2} width={R * 2} height={5} rx={2.5} fill="#00000055" />
      <Circle cx={ballX} cy={ballY} r={R} fill="url(#sideBall)" />

      {/* Spin arc */}
      {arc && (
        <G>
          <Path d={arc.d} stroke={lounge.accent} strokeWidth={3} fill="none" strokeLinecap="round" />
          <Polygon points={arc.head} fill={lounge.accent} />
        </G>
      )}

      {/* Travel arrow */}
      <Line x1={ballX - 24} y1={40} x2={ballX + 26} y2={40} stroke="#FFFFFFDD" strokeWidth={2} />
      <Polygon points={`${ballX + 26},${35} ${ballX + 34},${40} ${ballX + 26},${45}`} fill="#FFFFFFDD" />
      <SvgText x={ballX + 4} y={28} fill="#FFFFFFDD" fontSize={11} fontFamily="sans-serif" fontWeight="bold" textAnchor="middle" letterSpacing={1}>
        {label ?? forward}
      </SvgText>
    </Svg>
  );
}

/** Arc around the ball showing rotation. Ball travels right: backspin = counter-clockwise. */
function spinArc(spin: Spin, cx: number, cy: number): { d: string; head: string } | null {
  const r = R + 9;
  if (spin === 'none' || spin === 'stun' || spin === 'stop') return null;
  const pt = (deg: number) => [cx + r * Math.cos((deg * Math.PI) / 180), cy - r * Math.sin((deg * Math.PI) / 180)] as const;
  // Draw on the leading (right) side from 60° to -60°.
  const [sx, sy] = spin === 'backspin' ? pt(-55) : pt(55);
  const [ex, ey] = spin === 'backspin' ? pt(55) : pt(-55);
  const sweep = spin === 'backspin' ? 0 : 1;
  const d = `M ${sx} ${sy} A ${r} ${r} 0 0 ${sweep} ${ex} ${ey}`;
  // Arrowhead tangent at the end point.
  const endDeg = spin === 'backspin' ? 55 : -55;
  const tang = spin === 'backspin' ? endDeg + 90 : endDeg - 90;
  const tx = Math.cos((tang * Math.PI) / 180);
  const ty = -Math.sin((tang * Math.PI) / 180);
  const nx = -ty;
  const ny = tx;
  const head = [
    `${ex + tx * 9},${ey + ty * 9}`,
    `${ex + nx * 6},${ey + ny * 6}`,
    `${ex - nx * 6},${ey - ny * 6}`,
  ].join(' ');
  return { d, head };
}
