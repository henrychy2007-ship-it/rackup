import React from 'react';
import { interpolate } from 'remotion';

import { add, POCKETS, R, scale, sub, unit, type Pt } from './geo';
import { ballsAt, cueAt } from './sim';
import { BALL_COLORS } from './Table';
import { c, font } from './theme';
import type { Step, Tone } from './types';

/** Lesson-format camera: the table plane (in table px) is moved so `f` sits at (540, cy), turned by rot, tilted back by tilt. */
export type Cam3 = { fx: number; fy: number; s: number; rot: number; tilt: number; cy: number };
export const VIEW_H = 1170;
export const PERSP = 1100;
const OX = 540;
const OY = VIEW_H * 0.3;
const S = 112;
const RAIL = 0.42;

/** Screen position (viewport px) and depth scale of a point `h` diamonds above table point p. Null if behind the camera. */
export function project(cam: Cam3, p: Pt, h = 0): { x: number; y: number; k: number } | null {
  const px = ((p[0] + RAIL) * S - cam.fx) * cam.s;
  const py = ((p[1] + RAIL) * S - cam.fy) * cam.s;
  const r = (cam.rot * Math.PI) / 180;
  const t = (cam.tilt * Math.PI) / 180;
  const qx = px * Math.cos(r) - py * Math.sin(r);
  const qy = px * Math.sin(r) + py * Math.cos(r);
  const hz = h * S * cam.s;
  const X = OX + qx;
  const Y = cam.cy + qy * Math.cos(t) - hz * Math.sin(t);
  const Z = qy * Math.sin(t) + hz * Math.cos(t);
  if (PERSP - Z < 60) return null;
  const k = PERSP / (PERSP - Z);
  return { x: OX + (X - OX) * k, y: OY + (Y - OY) * k, k };
}

type V3 = { X: number; Y: number; Z: number };
const ZMAX = PERSP - 80;
function camPt(cam: Cam3, p: Pt, h = 0): V3 {
  const px = ((p[0] + RAIL) * S - cam.fx) * cam.s;
  const py = ((p[1] + RAIL) * S - cam.fy) * cam.s;
  const r = (cam.rot * Math.PI) / 180;
  const t = (cam.tilt * Math.PI) / 180;
  const qx = px * Math.cos(r) - py * Math.sin(r);
  const qy = px * Math.sin(r) + py * Math.cos(r);
  const hz = h * S * cam.s;
  return { X: OX + qx, Y: cam.cy + qy * Math.cos(t) - hz * Math.sin(t), Z: qy * Math.sin(t) + hz * Math.cos(t) };
}
const persp = (v: V3) => {
  const k = PERSP / (PERSP - v.Z);
  return [OX + (v.X - OX) * k, OY + (v.Y - OY) * k] as const;
};
/** Clip a polygon to the part in front of the camera, then project it. */
function polyPath(cam: Cam3, pts: Pt[]): string | null {
  const vs = pts.map((p) => camPt(cam, p));
  const out: V3[] = [];
  for (let i = 0; i < vs.length; i++) {
    const a = vs[i]!;
    const b = vs[(i + 1) % vs.length]!;
    const ain = a.Z <= ZMAX;
    const bin = b.Z <= ZMAX;
    if (ain) out.push(a);
    if (ain !== bin) {
      const u = (ZMAX - a.Z) / (b.Z - a.Z);
      out.push({ X: a.X + (b.X - a.X) * u, Y: a.Y + (b.Y - a.Y) * u, Z: ZMAX });
    }
  }
  if (out.length < 3) return null;
  return out.map((v, i) => `${i ? 'L' : 'M'}${persp(v).join(',')}`).join(' ') + ' Z';
}
function segment(cam: Cam3, a0: Pt, b0: Pt): [number, number, number, number] | null {
  let a = camPt(cam, a0);
  let b = camPt(cam, b0);
  if (a.Z > ZMAX && b.Z > ZMAX) return null;
  const cut = (p: V3, q: V3) => {
    const u = (ZMAX - p.Z) / (q.Z - p.Z);
    return { X: p.X + (q.X - p.X) * u, Y: p.Y + (q.Y - p.Y) * u, Z: ZMAX };
  };
  if (a.Z > ZMAX) a = cut(a, b);
  if (b.Z > ZMAX) b = cut(b, a);
  return [...persp(a), ...persp(b)] as [number, number, number, number];
}
const circlePts = (c0: Pt, r: number, n = 24): Pt[] =>
  Array.from({ length: n }, (_, i) => [c0[0] + r * Math.cos((i / n) * Math.PI * 2), c0[1] + r * Math.sin((i / n) * Math.PI * 2)] as Pt);
const rectPts = (a: Pt, b: Pt): Pt[] => [[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [a[0], b[1]]];

const pathTone = (t: string | undefined) => (t === 'bad' ? c.bad : t === 'good' ? c.good : t === 'gold' || t === 'object' ? c.objectPath : c.cuePath);

/** The table and everything flat on it (zones, guides, ghost rings), drawn in perspective by hand. */
const FlatLayer: React.FC<{ step: Step; t: number; cam: Cam3 }> = ({ step, t, cam }) => {
  const sights: Pt[] = [];
  for (let x = 1; x < 8; x++) if (x !== 4) sights.push([x, -RAIL / 2], [x, 4 + RAIL / 2]);
  for (let y = 1; y < 4; y++) sights.push([-RAIL / 2, y], [8 + RAIL / 2, y]);
  const lw = (p: Pt, w: number) => {
    const v = camPt(cam, p);
    return v.Z > ZMAX ? w : w * (PERSP / (PERSP - v.Z)) * Math.max(0.6, cam.s * 0.8);
  };
  const rail = polyPath(cam, rectPts([-RAIL, -RAIL], [8 + RAIL, 4 + RAIL]));
  const cushion = polyPath(cam, rectPts([-0.09, -0.09], [8.09, 4.09]));
  const cloth = polyPath(cam, rectPts([0, 0], [8, 4]));
  return (
    <g>
      <defs>
        <linearGradient id="clothV" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={c.clothDark} />
          <stop offset="45%" stopColor={c.cloth} />
          <stop offset="100%" stopColor={c.clothLight} />
        </linearGradient>
      </defs>
      {rail && <path d={rail} fill="#101215" stroke={c.railEdge} strokeWidth={3} />}
      {cushion && <path d={cushion} fill={c.cushion} />}
      {cloth && <path d={cloth} fill={cam.tilt > 0 ? 'url(#clothV)' : c.cloth} />}
      {sights.map((p, i) => {
        const v = camPt(cam, p);
        if (v.Z > ZMAX) return null;
        const [x, y] = persp(v);
        return <circle key={`s${i}`} cx={x} cy={y} r={lw(p, 4)} fill={c.sight} opacity={0.7} />;
      })}
      {Object.values(POCKETS).map((p, i) => {
        const d = polyPath(cam, circlePts(p, 0.23));
        return d ? <path key={`p${i}`} d={d} fill="#000" stroke="#2A2D33" strokeWidth={3} /> : null;
      })}
      {step.zones?.map((z, i) => {
        const at = z.appearAt ?? 0;
        const k = interpolate(t, [at, at + 0.35], [0, 1], clamp);
        const d = k > 0 ? polyPath(cam, rectPts(z.from, z.to)) : null;
        if (!d) return null;
        const col = toneColor(z.tone ?? 'gold');
        return <path key={`z${i}`} d={d} opacity={k} fill={col} fillOpacity={0.18} stroke={col} strokeWidth={4} strokeDasharray="12 8" />;
      })}
      {step.guides?.map((g, i) => {
        const at = g.at ?? 0.2;
        const k = interpolate(t, [at, at + 0.5], [0, 1], { ...clamp, easing: (x) => 1 - Math.pow(1 - x, 3) });
        if (k <= 0) return null;
        const end: Pt = [g.from[0] + (g.to[0] - g.from[0]) * k, g.from[1] + (g.to[1] - g.from[1]) * k];
        const sgm = segment(cam, g.from, end);
        if (!sgm) return null;
        return (
          <line key={`l${i}`} x1={sgm[0]} y1={sgm[1]} x2={sgm[2]} y2={sgm[3]} stroke={pathTone(g.tone ?? 'cue')} strokeWidth={lw(g.from, 6)}
            strokeLinecap="round" strokeDasharray={g.dashed === false ? undefined : '14 14'} opacity={0.9} />
        );
      })}
      {step.ghosts?.map((g, i) => {
        const at = g.appearAt ?? 0;
        const k = interpolate(t, [at, at + 0.35], [0, 1], clamp);
        const d = k > 0 ? polyPath(cam, circlePts(g.at, R * (g.label ? 1.6 : 1) * k)) : null;
        if (!d) return null;
        return <path key={`h${i}`} d={d} fill="rgba(0,0,0,0.25)" stroke={toneColor(g.tone ?? 'neutral')} strokeWidth={4} strokeDasharray="8 6" />;
      })}
    </g>
  );
};

const toneColor = (t: Tone | undefined) => (t === 'bad' ? c.bad : t === 'good' ? c.good : t === 'gold' ? c.gold : c.text);
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** Balls, cue, shooter, ghost letters and tags drawn upright on top of the tilted table. */
export const Stage3D: React.FC<{ step: Step; t: number; cam: Cam3; shooter: boolean }> = ({ step, t, cam, shooter }) => {
  const balls = [...ballsAt(step, t).entries()]
    .filter(([, b]) => b.opacity > 0)
    .map(([id, b]) => ({ id, b, pr: project(cam, b.p, R * b.scale) }))
    .filter((x) => x.pr)
    .sort((a, b) => a.pr!.k - b.pr!.k);
  const cue = cueAt(step, t);
  const r0 = R * S * cam.s;
  const tiltCos = Math.cos((cam.tilt * Math.PI) / 180);

  let cueEl: React.ReactNode = null;
  let figure: React.ReactNode = null;
  if (cue) {
    const dir = unit(sub(cue.tip, cue.butt));
    const tipP = project(cam, cue.tip, R * 1.1);
    // The butt can sit behind the camera in a shooter POV: shorten the visible cue until it projects sensibly.
    const full = Math.hypot(cue.butt[0] - cue.tip[0], cue.butt[1] - cue.tip[1]);
    let d = full;
    let buttP = project(cam, cue.butt, 0.75);
    while ((!buttP || buttP.k > 2.2) && d > 0.6) {
      d -= 0.2;
      buttP = project(cam, add(cue.tip, scale(dir, -d)), R * 1.1 + (0.75 - R * 1.1) * (d / full));
    }
    const mid = project(cam, add(cue.tip, scale(dir, -Math.min(1.4, d * 0.4))), R * 1.1 + 0.25 * Math.min(1, d / 3.5));
    if (tipP && buttP && mid) {
      const seg = (a: typeof tipP, b: typeof tipP, wa: number, wb: number, fill: string, key: string) => {
        const dx = b!.x - a!.x;
        const dy = b!.y - a!.y;
        const L = Math.hypot(dx, dy) || 1;
        const nx = -dy / L;
        const ny = dx / L;
        const A = wa * a!.k * cam.s;
        const B = wb * b!.k * cam.s;
        return (
          <polygon key={key} fill={fill}
            points={`${a!.x + nx * A},${a!.y + ny * A} ${b!.x + nx * B},${b!.y + ny * B} ${b!.x - nx * B},${b!.y - ny * B} ${a!.x - nx * A},${a!.y - ny * A}`} />
        );
      };
      cueEl = (
        <g opacity={cue.opacity}>
          {seg(tipP, mid, 4, 6, '#E6CF9E', 'shaft')}
          {seg(mid, buttP, 6, 11, '#3B2416', 'butt')}
          {seg(tipP, tipP && { x: tipP.x + (mid.x - tipP.x) * 0.04, y: tipP.y + (mid.y - tipP.y) * 0.04, k: tipP.k }, 4, 4, '#2F6FDB', 'tip')}
        </g>
      );
      if (shooter) {
        // A stylised player: bridge hand on the cloth, head down over the cue, shoulders behind it.
        const bridge = project(cam, add(cue.tip, scale(dir, -0.45)), 0.05);
        const head = project(cam, add(cue.tip, scale(dir, -1.9)), 0.95);
        const torso = project(cam, add(cue.tip, scale(dir, -3.0)), 0.9);
        const shoulder = project(cam, add(cue.tip, scale(dir, -2.4)), 0.85);
        const body = '#2A2E35';
        figure = (
          <g>
            {torso && <ellipse cx={torso.x} cy={torso.y} rx={1.1 * S * cam.s * torso.k} ry={0.8 * S * cam.s * torso.k} fill={body} />}
            {shoulder && bridge && (
              <line x1={shoulder.x} y1={shoulder.y} x2={bridge.x} y2={bridge.y} stroke={body} strokeWidth={0.32 * S * cam.s * bridge.k} strokeLinecap="round" />
            )}
            {head && (
              <>
                <circle cx={head.x} cy={head.y} r={0.42 * S * cam.s * head.k} fill="#3A2A20" />
                <circle cx={head.x} cy={head.y} r={0.42 * S * cam.s * head.k} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth={4} />
              </>
            )}
            {bridge && <ellipse cx={bridge.x} cy={bridge.y} rx={0.2 * S * cam.s * bridge.k} ry={0.12 * S * cam.s * bridge.k} fill="#C99A76" />}
          </g>
        );
      }
    }
  }

  return (
    <svg width={1080} height={VIEW_H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      <FlatLayer step={step} t={t} cam={cam} />
      <defs>
        <radialGradient id="shade" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.65)" />
          <stop offset="35%" stopColor="rgba(255,255,255,0)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.45)" />
        </radialGradient>
      </defs>
      {step.ghosts?.map((g, i) => {
        if (!g.label) return null;
        const k = interpolate(t, [g.appearAt ?? 0, (g.appearAt ?? 0) + 0.35], [0, 1], clamp);
        const p = project(cam, g.at, 0.3);
        if (!p || k <= 0) return null;
        const fs = 64 * Math.min(2.2, p.k * cam.s);
        return (
          <text key={`g${i}`} x={p.x} y={p.y} textAnchor="middle" fontFamily={font.display} fontSize={fs * k} fill={toneColor(g.tone)}
            stroke="#0B0C0E" strokeWidth={5} paintOrder="stroke">
            {g.label}
          </text>
        );
      })}
      {balls.map(({ id, b, pr }) => {
        const p = pr!;
        const ground = project(cam, b.p, 0);
        const r = r0 * p.k * b.scale;
        const n = id === 'cue' ? 0 : Number(id);
        const base = n === 0 ? '#F8F7F2' : BALL_COLORS[n > 8 ? n - 8 : n] ?? '#999';
        return (
          <g key={id} opacity={b.opacity}>
            {ground && <ellipse cx={ground.x + r * 0.15} cy={ground.y + r * 0.1 * tiltCos} rx={r * 1.05} ry={r * Math.max(0.35, tiltCos)} fill="rgba(0,0,0,0.45)" />}
            <circle cx={p.x} cy={p.y} r={r} fill={base} />
            {n > 0 && (
              <>
                <circle cx={p.x} cy={p.y - r * 0.05} r={r * 0.46} fill="#FFF" />
                <text x={p.x} y={p.y + r * 0.17} textAnchor="middle" fontFamily={font.body} fontWeight={800} fontSize={r * 0.62} fill="#111">{n}</text>
              </>
            )}
            {n === 0 && <circle cx={p.x + r * 0.25} cy={p.y + r * 0.05} r={r * 0.13} fill="#E11D48" />}
            <circle cx={p.x} cy={p.y} r={r} fill="url(#shade)" />
          </g>
        );
      })}
      {figure}
      {cueEl}
      {step.labels?.map((l, i) => {
        const k = interpolate(t, [l.appearAt, l.appearAt + 0.3], [0, 1], clamp);
        const p = project(cam, l.at, 0.15);
        if (!p || k <= 0) return null;
        const fs = 38;
        const w = l.text.length * fs * 0.5 + 34;
        const col = toneColor(l.tone ?? 'gold');
        return (
          <g key={`l${i}`} transform={`translate(${p.x} ${p.y - 40}) scale(${k})`}>
            <rect x={-w / 2} y={-30} width={w} height={54} rx={8} fill="rgba(7,8,10,0.85)" stroke={col} strokeWidth={3} />
            <text y={11} textAnchor="middle" fontFamily={font.display} fontSize={fs} fill={col} letterSpacing={2}>{l.text}</text>
          </g>
        );
      })}
    </svg>
  );
};
