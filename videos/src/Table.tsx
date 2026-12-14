import React from 'react';
import { Easing, interpolate } from 'remotion';

import { add, POCKETS, R, scale, sub, unit, type Pt } from './geo';
import { ballsAt, cueAt } from './sim';
import { c, font } from './theme';
import type { BallId, Step, Tone } from './types';

/** Pixels per diamond and rail thickness (in diamonds). */
export const S = 112;
const RAIL = 0.42;
export const TABLE_W = (8 + RAIL * 2) * S;
export const TABLE_H = (4 + RAIL * 2) * S;

const px = (p: Pt) => [(p[0] + RAIL) * S, (p[1] + RAIL) * S] as const;

const toneColor = (t: Tone | 'cue' | 'object' | undefined) =>
  t === 'bad' ? c.bad : t === 'good' ? c.good : t === 'gold' || t === 'object' ? c.objectPath : t === 'cue' ? c.cuePath : c.text;

export const BALL_COLORS: Record<number, string> = {
  1: '#F5C518', 2: '#2563EB', 3: '#DC2626', 4: '#7C3AED', 5: '#F97316', 6: '#16A34A', 7: '#7F1D1D', 8: '#111111',
};

/** Static table: rails, sights, pockets, cloth. Rendered once behind every step. */
export const TableBase: React.FC = () => {
  const sights: Pt[] = [];
  for (let x = 1; x < 8; x++) if (x !== 4) sights.push([x, -RAIL / 2], [x, 4 + RAIL / 2]);
  for (let y = 1; y < 4; y++) sights.push([-RAIL / 2, y], [8 + RAIL / 2, y]);
  return (
    <svg width={TABLE_W} height={TABLE_H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      <defs>
        <radialGradient id="cloth" cx="50%" cy="50%" r="70%">
          <stop offset="0%" stopColor={c.clothLight} />
          <stop offset="70%" stopColor={c.cloth} />
          <stop offset="100%" stopColor={c.clothDark} />
        </radialGradient>
        <linearGradient id="rail" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#24272C" />
          <stop offset="100%" stopColor={c.rail} />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={TABLE_W} height={TABLE_H} rx={34} fill="url(#rail)" stroke={c.railEdge} strokeWidth={4} />
      <rect x={RAIL * S - 10} y={RAIL * S - 10} width={8 * S + 20} height={4 * S + 20} rx={8} fill={c.cushion} />
      <rect x={RAIL * S} y={RAIL * S} width={8 * S} height={4 * S} fill="url(#cloth)" />
      {/* head string + foot spot, faint, like chalk marks */}
      <line x1={(2 + RAIL) * S} y1={RAIL * S} x2={(2 + RAIL) * S} y2={(4 + RAIL) * S} stroke="rgba(255,255,255,0.06)" strokeWidth={2} />
      {sights.map((p, i) => {
        const [x, y] = px(p);
        return <circle key={i} cx={x} cy={y} r={5} fill={c.sight} opacity={0.75} />;
      })}
      {Object.values(POCKETS).map((p, i) => {
        const [x, y] = px(p);
        return <circle key={i} cx={x} cy={y} r={0.23 * S} fill="#000" stroke="#2A2D33" strokeWidth={3} />;
      })}
    </svg>
  );
};

const Ball: React.FC<{ id: BallId; p: Pt; k: number; opacity: number }> = ({ id, p, k, opacity }) => {
  const [x, y] = px(p);
  const r = R * S * k;
  const n = id === 'cue' ? 0 : Number(id);
  const base = n === 0 ? '#F8F7F2' : BALL_COLORS[n > 8 ? n - 8 : n] ?? '#999';
  const stripe = n > 8;
  return (
    <g opacity={opacity}>
      <ellipse cx={x + r * 0.18} cy={y + r * 0.28} rx={r * 1.02} ry={r * 0.95} fill="rgba(0,0,0,0.35)" />
      <circle cx={x} cy={y} r={r} fill={stripe ? '#F8F7F2' : base} />
      {stripe && (
        <clipPath id={`clip-${id}`}>
          <circle cx={x} cy={y} r={r} />
        </clipPath>
      )}
      {stripe && <rect x={x - r} y={y - r * 0.55} width={r * 2} height={r * 1.1} fill={base} clipPath={`url(#clip-${id})`} />}
      {n > 0 && (
        <>
          <circle cx={x} cy={y} r={r * 0.46} fill="#FFF" />
          <text x={x} y={y + r * 0.2} textAnchor="middle" fontFamily={font.body} fontWeight={800} fontSize={r * 0.62} fill="#111">
            {n}
          </text>
        </>
      )}
      <circle cx={x - r * 0.35} cy={y - r * 0.4} r={r * 0.28} fill="rgba(255,255,255,0.55)" />
    </g>
  );
};

const CueStick: React.FC<{ tip: Pt; butt: Pt; opacity: number }> = ({ tip, butt, opacity }) => {
  const dir = unit(sub(tip, butt));
  const n: Pt = [-dir[1], dir[0]];
  const seg = (from: number, to: number, w0: number, w1: number) => {
    const a = add(tip, scale(dir, -from));
    const b = add(tip, scale(dir, -to));
    const pts = [add(a, scale(n, w0)), add(b, scale(n, w1)), add(b, scale(n, -w1)), add(a, scale(n, -w0))];
    return pts.map((p) => px(p).join(',')).join(' ');
  };
  return (
    <g opacity={opacity}>
      <polygon points={seg(-0.1, 4.7, 0.05, 0.11)} fill="rgba(0,0,0,0.35)" transform="translate(6 10)" />
      <polygon points={seg(0, 0.05, 0.036, 0.037)} fill="#2F6FDB" />
      <polygon points={seg(0.05, 0.14, 0.037, 0.039)} fill="#F4F1E8" />
      <polygon points={seg(0.14, 2.9, 0.039, 0.075)} fill="#E6CF9E" />
      <polygon points={seg(2.9, 3.0, 0.075, 0.077)} fill="#F4F1E8" />
      <polygon points={seg(3.0, 3.7, 0.077, 0.09)} fill="#3B2416" />
      <polygon points={seg(3.7, 4.3, 0.09, 0.1)} fill={c.felt} opacity={0.85} />
      <polygon points={seg(4.3, 4.6, 0.1, 0.105)} fill="#1C120B" />
    </g>
  );
};

/** One step's moving parts, drawn over TableBase. `t` is seconds into the step. */
export const TableScene: React.FC<{ step: Step; t: number; flat?: boolean }> = ({ step, t, flat }) => {
  const balls = ballsAt(step, t);
  const cue = cueAt(step, t);
  return (
    <svg width={TABLE_W} height={TABLE_H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      {step.zones?.map((z, i) => {
        const at = z.appearAt ?? 0;
        const k = interpolate(t, [at, at + 0.35], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        if (k <= 0) return null;
        const [x1, y1] = px(z.from);
        const [x2, y2] = px(z.to);
        const col = toneColor(z.tone ?? 'gold');
        return (
          <g key={`z${i}`} opacity={k}>
            <rect x={Math.min(x1, x2)} y={Math.min(y1, y2)} width={Math.abs(x2 - x1)} height={Math.abs(y2 - y1)} rx={10}
              fill={col} fillOpacity={0.18} stroke={col} strokeWidth={4} strokeDasharray="12 8" />
            {z.label && (
              <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 + 14} textAnchor="middle" fontFamily={font.display} fontSize={40} fill={col} opacity={0.9}>
                {z.label}
              </text>
            )}
          </g>
        );
      })}
      {step.guides?.map((g, i) => {
        const at = g.at ?? 0.2;
        const k = interpolate(t, [at, at + 0.5], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
        if (k <= 0) return null;
        const [x1, y1] = px(g.from);
        const [x2, y2] = px([g.from[0] + (g.to[0] - g.from[0]) * k, g.from[1] + (g.to[1] - g.from[1]) * k]);
        return (
          <line
            key={i}
            x1={x1} y1={y1} x2={x2} y2={y2}
            stroke={toneColor(g.tone ?? 'cue')}
            strokeWidth={6}
            strokeLinecap="round"
            strokeDasharray={g.dashed === false ? undefined : '14 14'}
            opacity={0.85}
          />
        );
      })}
      {step.ghosts?.map((g, i) => {
        const at = g.appearAt ?? 0;
        const k = interpolate(t, [at, at + 0.35], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(2)) });
        if (k <= 0) return null;
        const [x, y] = px(g.at);
        const col = toneColor(g.tone ?? 'neutral');
        return (
          <g key={i} transform={`translate(${x} ${y}) scale(${k})`}>
            <circle r={R * S * (g.label ? 1.6 : 1)} fill="rgba(0,0,0,0.25)" stroke={col} strokeWidth={4} strokeDasharray="8 6" />
            {g.label && !flat && (
              <text y={R * S * 0.6} textAnchor="middle" fontFamily={font.display} fontSize={R * S * 1.7} fill={col}>
                {g.label}
              </text>
            )}
          </g>
        );
      })}
      {!flat && [...balls.entries()].map(([id, b]) => (b.opacity > 0 ? <Ball key={id} id={id} p={b.p} k={b.scale} opacity={b.opacity} /> : null))}
      {!flat && cue && <CueStick {...cue} />}
      {!flat && step.labels?.map((l, i) => {
        const k = interpolate(t, [l.appearAt, l.appearAt + 0.3], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(2.2)) });
        if (k <= 0) return null;
        const [x, y] = px(l.at);
        const fs = 40;
        const w = l.text.length * fs * 0.52 + 36;
        const col = toneColor(l.tone ?? 'gold');
        return (
          <g key={i} transform={`translate(${x} ${y - 62}) scale(${k})`}>
            <rect x={-w / 2} y={-30} width={w} height={58} rx={14} fill={col} />
            <polygon points="-10,27 10,27 0,40" fill={col} />
            <text y={14} textAnchor="middle" fontFamily={font.display} fontSize={fs} fill="#0B0C0E" letterSpacing={1}>
              {l.text}
            </text>
          </g>
        );
      })}
    </svg>
  );
};
