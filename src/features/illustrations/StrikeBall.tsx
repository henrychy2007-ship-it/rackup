import Svg, { Circle, Defs, G, Line, RadialGradient, Stop } from 'react-native-svg';

import { lounge } from '@/ui/theme';

/**
 * Head-on cue ball with centre lines and a crosshair on the strike point.
 * x: -1 left .. 1 right, y: -1 bottom (draw) .. 1 top (follow).
 */
export function StrikeBall({ x, y, size = 180 }: { x: number; y: number; size?: number }) {
  const c = 100;
  const r = 78;
  const mx = c + x * r * 0.62;
  const my = c - y * r * 0.62;
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200" accessibilityLabel="Strike point on the cue ball">
      <Defs>
        <RadialGradient id="ballShade" cx="38%" cy="32%" r="75%">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="0.55" stopColor="#F1F0EA" />
          <Stop offset="1" stopColor="#B9B8B0" />
        </RadialGradient>
        <RadialGradient id="ballShadow" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#000" stopOpacity="0.45" />
          <Stop offset="1" stopColor="#000" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="glow" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.16" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Circle cx={c} cy={c} r={98} fill="url(#glow)" />
      <Circle cx={c + 6} cy={c + 10} r={r} fill="url(#ballShadow)" />
      <Circle cx={c} cy={c} r={r} fill="url(#ballShade)" />
      <G stroke="#00000030" strokeWidth={1.2} strokeDasharray="4 4">
        <Line x1={c - r + 6} y1={c} x2={c + r - 6} y2={c} />
        <Line x1={c} y1={c - r + 6} x2={c} y2={c + r - 6} />
        <Circle cx={c} cy={c} r={r * 0.62} fill="none" />
      </G>
      <G stroke={lounge.accent} strokeWidth={3} strokeLinecap="round">
        <Circle cx={mx} cy={my} r={14} fill="none" />
        <Line x1={mx - 28} y1={my} x2={mx - 18} y2={my} />
        <Line x1={mx + 18} y1={my} x2={mx + 28} y2={my} />
        <Line x1={mx} y1={my - 28} x2={mx} y2={my - 18} />
        <Line x1={mx} y1={my + 18} x2={mx} y2={my + 28} />
      </G>
      <Circle cx={mx} cy={my} r={3.5} fill={lounge.accent} />
    </Svg>
  );
}
