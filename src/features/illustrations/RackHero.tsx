import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Polygon, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';

import { lounge } from '@/ui/theme';

const VB_W = 340;
const VB_H = 300;
// Generic ball colours: solids 1-8, stripes 9-15 share the solid's colour.
const COLORS = ['#F5C518', '#1D4ED8', '#DC2626', '#7C3AED', '#F97316', '#15803D', '#7F1D1D', '#111111'];
// A standard-looking rack order with the 8 in the middle.
const ORDER = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15];

/** Brand hero: a lit 15-ball rack in its wooden triangle, with the RACKUP wordmark under it. */
export function RackHero({ width }: { width: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const r = 15;
  const cx = VB_W / 2;
  const top = 46;
  const dy = r * Math.sqrt(3);
  const balls: { x: number; y: number; n: number }[] = [];
  let k = 0;
  for (let row = 0; row < 5; row++) {
    for (let i = 0; i <= row; i++) {
      balls.push({ x: cx + (i - row / 2) * r * 2, y: top + row * dy, n: ORDER[k++]! });
    }
  }
  const tri = (pad: number) => {
    const t = top - r - pad * 1.6;
    const b = top + 4 * dy + r + pad * 0.8;
    const half = (b - t) / Math.sqrt(3);
    return `${cx},${t} ${cx + half},${b} ${cx - half},${b}`;
  };

  return (
    <View>
      <Svg width={width} height={(width * VB_H) / VB_W} viewBox={`0 0 ${VB_W} ${VB_H}`} accessibilityLabel="RackUp">
        <Defs>
          <RadialGradient id={`lamp${id}`} cx="50%" cy="35%" r="60%">
            <Stop offset="0" stopColor="#FFF7D6" stopOpacity="0.35" />
            <Stop offset="1" stopColor="#FFF7D6" stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id={`wood${id}`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#C68642" />
            <Stop offset="1" stopColor="#6B3E1E" />
          </LinearGradient>
          <RadialGradient id={`shine${id}`} cx="35%" cy="30%" r="65%">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.55" />
            <Stop offset="0.4" stopColor="#FFFFFF" stopOpacity="0" />
            <Stop offset="1" stopColor="#000000" stopOpacity="0.35" />
          </RadialGradient>
        </Defs>
        <Ellipse cx={cx} cy={120} rx={170} ry={130} fill={`url(#lamp${id})`} />
        {/* Soft shadow, then the wooden triangle */}
        <Polygon points={tri(10)} fill="#00000055" transform="translate(4 8)" />
        <Polygon points={tri(10)} fill={`url(#wood${id})`} />
        <Polygon points={tri(3)} fill={lounge.cloth} />
        {balls.map((b) => {
          const color = COLORS[(b.n - 1) % 8]!;
          const stripe = b.n > 8;
          return (
            <G key={b.n}>
              <Circle cx={b.x + 2} cy={b.y + 3} r={r} fill="#00000044" />
              <Circle cx={b.x} cy={b.y} r={r} fill={stripe ? '#F5F2E8' : color} />
              {stripe && <Rect x={b.x - r} y={b.y - r * 0.5} width={r * 2} height={r} fill={color} />}
              <Circle cx={b.x} cy={b.y} r={r * 0.48} fill="#F5F2E8" />
              <SvgText x={b.x} y={b.y + 4} fontSize={11} fontWeight="900" fontFamily="sans-serif" textAnchor="middle" fill="#111">
                {b.n}
              </SvgText>
              <Circle cx={b.x} cy={b.y} r={r} fill={`url(#shine${id})`} />
            </G>
          );
        })}
        {/* Cue ball waiting to break */}
        <Circle cx={cx + 2} cy={top + 4 * dy + 74} r={r} fill="#00000044" />
        <Circle cx={cx} cy={top + 4 * dy + 71} r={r} fill="#FAFAF7" />
        <Circle cx={cx} cy={top + 4 * dy + 71} r={r} fill={`url(#shine${id})`} />
        <SvgText x={cx} y={VB_H - 12} fontSize={46} fontWeight="900" fontFamily="sans-serif" textAnchor="middle" fill="#FFFFFF" letterSpacing={4}>
          RACKUP
        </SvgText>
      </Svg>
    </View>
  );
}
