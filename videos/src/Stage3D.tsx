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
        <filter id="felt" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves={2} seed={4} />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.07 0" />
        </filter>
        <radialGradient id="lamp" cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor="rgba(255,255,235,0.16)" />
          <stop offset="70%" stopColor="rgba(255,255,235,0.03)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.08)" />
        </radialGradient>
        <linearGradient id="clothV" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={T.dark} />
          <stop offset="45%" stopColor={T.cloth} />
          <stop offset="100%" stopColor={T.light} />
        </linearGradient>
        <linearGradient id="wood" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={T.woodLight} />
          <stop offset="50%" stopColor={T.wood} />
          <stop offset="100%" stopColor={T.woodDark} />
        </linearGradient>
      </defs>
      {rail && <path d={rail} fill="url(#wood)" stroke={T.woodDark} strokeWidth={3} />}
      {cushion && <path d={cushion} fill={T.cushion} />}
      {cloth && <path d={cloth} fill={cam.tilt > 0 ? 'url(#clothV)' : T.cloth} />}
      {cloth && (
        <>
          <clipPath id="clothClip"><path d={cloth} /></clipPath>
          <rect x={0} y={0} width={1080} height={VIEW_H} clipPath="url(#clothClip)" filter="url(#felt)" opacity={0.5} />
          <path d={cloth} fill="url(#lamp)" />
        </>
      )}
      {sights.map((p, i) => {
        const v = camPt(cam, p);
        if (v.Z > ZMAX) return null;
        const [x, y] = persp(v);
        return <circle key={`s${i}`} cx={x} cy={y} r={lw(p, 4)} fill="#F4EBD6" opacity={0.95} />;
      })}
      {Object.values(POCKETS).map((p, i) => {
        const d = polyPath(cam, circlePts(p, 0.23));
        return d ? <path key={`p${i}`} d={d} fill="#0A0A0A" stroke="#1C1C1C" strokeWidth={3} /> : null;
      })}
      {step.zones?.map((z, i) => {
        const at = z.appearAt ?? 0;
        const k = interpolate(t, [at, at + 0.35], [0, 1], clamp);
        const d = k > 0 ? polyPath(cam, rectPts(z.from, z.to)) : null;
        if (!d) return null;
        const col = toneColor(z.tone ?? 'gold');
        return (
          <g key={`z${i}`} opacity={k}>
            <path d={d} fill="rgba(0,0,0,0.22)" stroke="rgba(0,0,0,0.45)" strokeWidth={10} />
            <path d={d} fill={col} fillOpacity={0.22} stroke={col === c.good ? '#B9F5C9' : col} strokeWidth={5} strokeDasharray="14 8" />
          </g>
        );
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
        return <path key={`h${i}`} d={d} fill="rgba(0,0,0,0.12)" stroke={toneColor(g.tone ?? 'neutral')} strokeWidth={4} strokeDasharray="8 6" />;
      })}
    </g>
  );
};

/** Bright, evenly lit tournament cloth (lesson videos): easy to read on a phone. */
const T = { cloth: '#3A9E63', light: '#55B97A', dark: '#2A8550', cushion: '#2F8F57', wood: '#6B4329', woodLight: '#8A5A38', woodDark: '#3E2617' };

const toneColor = (t: Tone | undefined) => (t === 'bad' ? c.bad : t === 'good' ? c.good : t === 'gold' ? c.gold : c.text);
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;


/** A right-handed player bent over the shot, built from projected 3D joints so it holds up from any camera angle. */
const Player: React.FC<{ cam: Cam3; tip: Pt; dir: Pt; cueH: (along: number) => number }> = ({ cam, tip, dir, cueH }) => {
  const right: Pt = [-dir[1], dir[0]];
  const at = (along: number, side: number): Pt => add(add(tip, scale(dir, -along)), scale(right, side));
  const P = (along: number, side: number, h: number) => project(cam, at(along, side), h);
  const px = (w: number, k: number) => w * S * cam.s * k;
  // Parts this close to the lens (the head and shoulders in a shooter's POV) are the viewer: skip them.
  const NEAR = 2.4;
  const BODY_NEAR = 1.3;
  const ok = (p: ReturnType<typeof project>, lim = NEAR) => !!p && p.k < lim;
  type J = [number, number, number];
  const parts: { k: number; el: React.ReactNode }[] = [];
  const lerpJ = (a: J, b: J, u: number): J => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  /** A tapered, shaded limb from joint a (radius ra) to joint b (radius rb), radii in diamonds. */
  const limb = (a: J, b: J, ra: number, rb: number, tone: [string, string, string], key: string, lim = NEAR) => {
    let A = P(...a);
    let B = P(...b);
    if (!ok(A, lim) && !ok(B, lim)) return;
    let u = 0;
    while (!ok(B, lim) && u < 1) { u += 0.08; B = P(...lerpJ(b, a, u)); }
    u = 0;
    while (!ok(A, lim) && u < 1) { u += 0.08; A = P(...lerpJ(a, b, u)); }
    if (!A || !B) return;
    const RA = px(ra, A.k);
    const RB = px(rb, B.k);
    const dx = B.x - A.x;
    const dy = B.y - A.y;
    const L = Math.hypot(dx, dy) || 1;
    const nx = -dy / L;
    const ny = dx / L;
    const mx = (A.x + B.x) / 2;
    const my = (A.y + B.y) / 2;
    const r = Math.max(RA, RB);
    const id = `lg-${key}`;
    parts.push({ k: (A.k + B.k) / 2, el: (
      <g key={key}>
        <defs>
          <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={mx + nx * r} y1={my + ny * r} x2={mx - nx * r} y2={my - ny * r}>
            <stop offset="0%" stopColor={tone[0]} />
            <stop offset="45%" stopColor={tone[1]} />
            <stop offset="100%" stopColor={tone[2]} />
          </linearGradient>
        </defs>
        <g fill={`url(#${id})`}>
          <polygon points={`${A.x + nx * RA},${A.y + ny * RA} ${B.x + nx * RB},${B.y + ny * RB} ${B.x - nx * RB},${B.y - ny * RB} ${A.x - nx * RA},${A.y - ny * RA}`} />
          <circle cx={A.x} cy={A.y} r={RA} />
          <circle cx={B.x} cy={B.y} r={RB} />
        </g>
      
      </g>
    ) });
  };
  const blob = (c0: J, r: number, tone: [string, string, string], key: string, ry = 1, lim = NEAR) => {
    const p = P(...c0);
    if (!ok(p, lim)) return;
    const id = `bg-${key}`;
    parts.push({ k: p!.k, el: (
      <g key={key}>
        <defs>
          <radialGradient id={id} cx="38%" cy="32%" r="75%">
            <stop offset="0%" stopColor={tone[0]} />
            <stop offset="55%" stopColor={tone[1]} />
            <stop offset="100%" stopColor={tone[2]} />
          </radialGradient>
        </defs>
        <ellipse cx={p!.x} cy={p!.y} rx={px(r, p!.k)} ry={px(r * ry, p!.k)} fill={`url(#${id})`} stroke="rgba(0,0,0,0.3)" strokeWidth={1.5} />
      </g>
    ) });
  };
  const skin: [string, string, string] = ['#E6B892', '#C8946E', '#8A5A3E'];
  const sleeve: [string, string, string] = ['#9AA3B0', '#727B88', '#4C535E'];
  const hair: [string, string, string] = ['#3A2C22', '#1E1611', '#0B0806'];
  const lS: J = [2.3, -0.5, 0.82];
  const rS: J = [2.5, 0.55, 0.9];
  const quad = [lS, rS, [3.9, 0.42, 0.78] as J, [3.8, -0.4, 0.72] as J].map((j) => P(...j));
  if (quad.every((q) => ok(q, BODY_NEAR))) {
    const k = quad.reduce((n, q) => n + q!.k, 0) / 4;
    parts.push({ k: k - 0.01, el: (
      <path key="torso" d={`M${quad.map((q) => `${q!.x},${q!.y}`).join(' L')} Z`} fill="url(#shirt)" stroke="rgba(255,255,255,0.12)" strokeWidth={3} strokeLinejoin="round" />
    ) });
  }
  limb(lS, rS, 0.17, 0.17, sleeve, 'yoke', BODY_NEAR);
  // Bridge arm: long sleeve down to the wrist, then an open bridge on the cloth.
  limb(lS, [1.3, -0.45, 0.33], 0.12, 0.1, sleeve, 'lUpper');
  limb([1.3, -0.45, 0.33], [0.72, -0.14, 0.1], 0.1, 0.08, sleeve, 'lFore');
  limb([0.76, -0.15, 0.1], [0.6, -0.08, 0.07], 0.065, 0.06, skin, 'lWrist');
  blob([0.5, -0.03, 0.06], 0.12, skin, 'palm', 0.75);
  const fingers: [number, number][] = [[-0.15, 0.27], [-0.07, 0.23], [0.01, 0.22], [0.08, 0.25]];
  fingers.forEach(([side, reach], f) => limb([0.47, side * 0.6 - 0.02, 0.05], [0.47 - reach, side, 0.012], 0.03, 0.022, skin, `f${f}`));
  // Thumb up against the shaft makes the V the cue slides through.
  limb([0.52, 0.07, 0.06], [0.36, 0.045, 0.12], 0.032, 0.026, skin, 'thumb');
  // Cue arm hangs from the shoulder to the grip.
  limb(rS, [2.95, 0.55, 1.3], 0.12, 0.1, sleeve, 'rUpper', BODY_NEAR);
  limb([2.95, 0.55, 1.3], [3.55, 0.04, cueH(3.55) + 0.06], 0.085, 0.065, skin, 'rFore', BODY_NEAR);
  blob([3.58, 0.03, cueH(3.58)], 0.1, skin, 'grip', 1.2, BODY_NEAR);
  // Head bowed over the cue.
  limb([2.2, 0, 0.84], [1.98, 0, 0.8], 0.09, 0.08, skin, 'neck', BODY_NEAR);
  blob([1.8, 0, 0.78], 0.25, skin, 'face', 1.12, BODY_NEAR);
  blob([1.9, 0, 0.9], 0.26, hair, 'hair', 0.88, BODY_NEAR);
  blob([1.95, 0.24, 0.8], 0.055, skin, 'ear', 1.4, BODY_NEAR);
  parts.sort((x, y) => x.k - y.k);
  return <g>{parts.map((p) => p.el)}</g>;
};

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
      if (shooter) figure = <Player cam={cam} tip={cue.tip} dir={dir} cueH={(a: number) => R * 1.1 + (0.75 - R * 1.1) * Math.min(1, a / full)} />;
    }
  }

  return (
    <svg width={1080} height={VIEW_H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      <FlatLayer step={step} t={t} cam={cam} />
      <defs>
        <linearGradient id="shirt" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2B3442" />
          <stop offset="100%" stopColor="#11151B" />
        </linearGradient>
        <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" /></filter>
        <filter id="dof" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.6" /></filter>
        <radialGradient id="shade" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.55)" />
          <stop offset="30%" stopColor="rgba(255,255,255,0.05)" />
          <stop offset="75%" stopColor="rgba(0,0,0,0.12)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.5)" />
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
        const stripe = n > 8;
        const cid = `bc${id}`;
        return (
          <g key={id} opacity={b.opacity}>
            {ground && <ellipse cx={ground.x + r * 0.12} cy={ground.y + r * 0.12 * tiltCos} rx={r * 1.0} ry={r * Math.max(0.32, tiltCos * 0.9)} fill="rgba(0,20,8,0.42)" filter="url(#soft)" />}
            <clipPath id={cid}><circle cx={p.x} cy={p.y} r={r} /></clipPath>
            <g clipPath={`url(#${cid})`}>
              <circle cx={p.x} cy={p.y} r={r} fill={stripe ? '#FBFAF5' : base} />
              {stripe && <rect x={p.x - r} y={p.y - r * 0.52} width={r * 2} height={r * 1.04} fill={base} />}
              {n > 0 && (
                <>
                  <circle cx={p.x} cy={p.y - r * 0.04} r={r * 0.44} fill="#FFF" />
                  <text x={p.x} y={p.y + r * 0.16} textAnchor="middle" fontFamily={font.body} fontWeight={800} fontSize={r * (n > 9 ? 0.5 : 0.58)} fill="#111">{n}</text>
                </>
              )}
              {n === 0 && <circle cx={p.x + r * 0.28} cy={p.y + r * 0.08} r={r * 0.12} fill="#E11D48" />}
              <circle cx={p.x} cy={p.y} r={r} fill="url(#shade)" />
              <ellipse cx={p.x} cy={p.y + r * 0.95} rx={r * 0.8} ry={r * 0.35} fill="rgba(80,190,120,0.35)" filter="url(#soft)" />
            </g>
            <ellipse cx={p.x - r * 0.34} cy={p.y - r * 0.44} rx={r * 0.22} ry={r * 0.13} fill="rgba(255,255,255,0.95)" transform={`rotate(-25 ${p.x - r * 0.34} ${p.y - r * 0.44})`} />
            <circle cx={p.x - r * 0.12} cy={p.y - r * 0.6} r={r * 0.05} fill="rgba(255,255,255,0.9)" />
            <circle cx={p.x} cy={p.y} r={r - 0.5} fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth={1.5} />
          </g>
        );
      })}
      <g filter="url(#dof)">{figure}</g>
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
