import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

import { c, font, tierMetal, type Tier } from './theme';
import type { Step, Tone } from './types';

const toneColor = (t: Tone | undefined) => (t === 'bad' ? c.bad : t === 'good' ? c.good : t === 'gold' ? c.gold : c.text);
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const Wordmark: React.FC<{ size: number }> = ({ size }) => (
  <span style={{ fontFamily: font.display, fontSize: size, letterSpacing: size * 0.04, lineHeight: 1 }}>
    <span style={{ color: c.text }}>RACK</span>
    <span style={{ color: c.felt }}>UP</span>
  </span>
);

/** Small rack triangle used beside the wordmark. */
export const RackMark: React.FC<{ size: number }> = ({ size }) => {
  const r = size / 7;
  const balls = [
    [3, 1], [2, 2.75], [4, 2.75], [1, 4.5], [3, 4.5], [5, 4.5],
  ].map(([x, y]) => [(x! * size) / 6, (y! * size) / 6] as const);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {balls.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill={i === 0 ? c.gold : i === 4 ? '#111' : c.felt} stroke="#0B0C0E" strokeWidth={size * 0.02} />
      ))}
    </svg>
  );
};

export const Progress: React.FC<{ spans: (readonly [number, number])[] }> = ({ spans }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: 'flex', gap: 10, width: '100%' }}>
      {spans.map(([from, len], i) => {
        const k = Math.min(1, Math.max(0, (frame - from) / len));
        return (
          <div key={i} style={{ flex: len, height: 8, borderRadius: 4, background: 'rgba(255,255,255,0.14)', overflow: 'hidden' }}>
            <div style={{ width: `${k * 100}%`, height: '100%', background: c.felt }} />
          </div>
        );
      })}
    </div>
  );
};

export const StepPill: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const k = spring({ frame, fps, config: { damping: 14, stiffness: 180 } });
  return (
    <div
      style={{
        transform: `translateY(${(1 - k) * 24}px) scale(${0.9 + 0.1 * k})`,
        opacity: k,
        display: 'inline-block',
        padding: '10px 28px',
        borderRadius: 999,
        background: 'rgba(250,204,21,0.12)',
        border: `3px solid ${c.gold}`,
        color: c.gold,
        fontFamily: font.display,
        fontSize: 40,
        letterSpacing: 2,
      }}
    >
      {text}
    </div>
  );
};

/** Caption with *highlighted* words, revealed word by word. */
export const Caption: React.FC<{ text: string; revealSec: number }> = ({ text, revealSec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words: { w: string; hi: boolean }[] = [];
  let hi = false;
  for (const raw of text.split(/\s+/)) {
    const opens = raw.startsWith('*');
    const closes = raw.endsWith('*') && raw.length > 1;
    if (opens) hi = true;
    words.push({ w: raw.replace(/\*/g, ''), hi });
    if (closes) hi = false;
  }
  const enter = spring({ frame, fps, config: { damping: 16 } });
  // Light each word as the voice reaches it (approximated by character position).
  const total = words.reduce((n, w) => n + w.w.length + 1, 0);
  let chars = 0;
  const startAt = words.map((w) => {
    const at = 2 + (chars / total) * revealSec * fps;
    chars += w.w.length + 1;
    return at;
  });
  return (
    <div
      style={{
        transform: `scale(${0.94 + 0.06 * enter})`,
        opacity: enter,
        background: 'rgba(5,6,8,0.92)',
        border: `3px solid ${c.gold}`,
        borderRadius: 26,
        padding: '24px 30px',
        minHeight: 150,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        fontFamily: font.body,
        fontWeight: 800,
        fontSize: 50,
        lineHeight: 1.2,
      }}
    >
      <div>
        {words.map(({ w, hi: h }, i) => {
          const on = interpolate(frame, [startAt[i]!, startAt[i]! + 3], [0, 1], clamp);
          return (
            <span key={i} style={{ color: h ? c.gold : c.text, opacity: 0.28 + 0.72 * on }}>
              {w}{' '}
            </span>
          );
        })}
      </div>
    </div>
  );
};

const panel: React.CSSProperties = {
  flex: 1,
  background: c.card,
  border: `2px solid ${c.border}`,
  borderRadius: 28,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  padding: 12,
};

/** Cue ball face with the tip contact point. */
export const ContactCard: React.FC<{ contact: NonNullable<Step['contact']> }> = ({ contact }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const D = 132;
  const from = contact.from ?? { x: contact.x, y: contact.y };
  const k = interpolate(frame, [0.4 * fps, 1.2 * fps], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const x = from.x + (contact.x - from.x) * k;
  const y = from.y + (contact.y - from.y) * k;
  const col = toneColor(contact.tone ?? 'bad');
  const pulse = 1 + 0.18 * Math.sin((frame / fps) * Math.PI * 3);
  const inR = D / 2 - 26;
  return (
    <div style={panel}>
      <div style={{ fontFamily: font.display, fontSize: 28, color: c.muted, letterSpacing: 2 }}>WHERE TO HIT</div>
      <svg width={D} height={D}>
        <defs>
          <radialGradient id="cb" cx="38%" cy="32%" r="75%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="75%" stopColor="#E9E6DC" />
            <stop offset="100%" stopColor="#B9B5A8" />
          </radialGradient>
        </defs>
        <circle cx={D / 2} cy={D / 2} r={D / 2 - 4} fill="url(#cb)" />
        <line x1={D / 2} y1={14} x2={D / 2} y2={D - 14} stroke="rgba(0,0,0,0.22)" strokeWidth={3} strokeDasharray="6 6" />
        <line x1={14} y1={D / 2} x2={D - 14} y2={D / 2} stroke="rgba(0,0,0,0.22)" strokeWidth={3} strokeDasharray="6 6" />
        <circle cx={D / 2 + x * inR} cy={D / 2 - y * inR} r={20 * pulse} fill={col} opacity={0.25} />
        <circle cx={D / 2 + x * inR} cy={D / 2 - y * inR} r={13} fill={col} stroke="#0B0C0E" strokeWidth={3} />
      </svg>
      <div style={{ fontFamily: font.body, fontWeight: 800, fontSize: 28, color: col, textAlign: 'center' }}>{contact.note}</div>
    </div>
  );
};

export const ResultCard: React.FC<{ result: NonNullable<Step['result']> }> = ({ result }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const k = spring({ frame: frame - result.appearAt * fps, fps, config: { damping: 11, stiffness: 160 } });
  const col = toneColor(result.tone);
  const icon = result.tone === 'bad' ? '✕' : result.tone === 'good' ? '✓' : '★';
  return (
    <div style={{ ...panel, opacity: Math.min(1, k * 1.5), transform: `scale(${0.7 + 0.3 * k})`, borderColor: k > 0.05 ? col : c.border }}>
      <div
        style={{
          width: 86, height: 86, borderRadius: 43, background: col, color: '#0B0C0E',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: font.body, fontWeight: 900, fontSize: 54,
        }}
      >
        {icon}
      </div>
      <div style={{ fontFamily: font.display, fontSize: 48, color: col, letterSpacing: 1, textAlign: 'center', lineHeight: 1 }}>{result.title}</div>
      {result.sub && <div style={{ fontFamily: font.body, fontWeight: 600, fontSize: 26, color: c.muted, textAlign: 'center' }}>{result.sub}</div>}
    </div>
  );
};

export const TierChip: React.FC<{ tier: Tier; size: number; lit?: number }> = ({ tier, size, lit = 1 }) => {
  const [hi, mid, lo] = tierMetal[tier];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, opacity: 0.25 + 0.75 * lit }}>
      <svg width={size} height={size} viewBox="0 0 100 100">
        <defs>
          <linearGradient id={`t-${tier}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={hi} />
            <stop offset="55%" stopColor={mid} />
            <stop offset="100%" stopColor={lo} />
          </linearGradient>
        </defs>
        <polygon points="50,4 92,27 92,73 50,96 8,73 8,27" fill={`url(#t-${tier})`} stroke="rgba(0,0,0,0.5)" strokeWidth={3} />
        <polygon points="50,22 76,37 76,63 50,78 24,63 24,37" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth={3} />
      </svg>
      <div style={{ fontFamily: font.display, fontSize: size * 0.26, color: mid, letterSpacing: 1 }}>{tier.toUpperCase()}</div>
    </div>
  );
};

/** Lesson format: red chapter tag on the left, "LESSON 02 · 1/4" on the right. */
export const ChapterRow: React.FC<{ chapter: string; lesson: number; index: number; count: number; accent: string }> = ({ chapter, lesson, index, count, accent }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: font.body, fontWeight: 800, fontSize: 30, letterSpacing: 4 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, color: c.text }}>
      <div style={{ width: 18, height: 18, background: accent, borderRadius: 3 }} />
      <span style={{ color: accent === c.bad ? c.text : accent }}>{chapter}</span>
    </div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: c.muted, marginRight: 114 }}>
      <RackMark size={34} />
      <span>LESSON {String(lesson).padStart(2, '0')}</span>
      <span style={{ color: c.dim }}>{index + 1}/{count}</span>
    </div>
  </div>
);

/** Lesson format: big condensed headline that builds word by word with the voice; *words* take the accent colour. */
export const Headline: React.FC<{ text: string; tone: Tone; revealSec?: number }> = ({ text, tone, revealSec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words: { w: string; hi: boolean }[] = [];
  let hi = false;
  let green = false;
  for (const raw of text.split(/\s+/)) {
    if (raw.startsWith('*')) hi = true;
    if (raw.startsWith('+')) green = true;
    words.push({ w: raw.replace(/[*+]/g, ''), hi: hi || green, ...(green ? { g: true } : {}) } as { w: string; hi: boolean });
    if (raw.replace(/[.,?!]+$/, '').endsWith('*') && raw.length > 1) hi = false;
    if (raw.replace(/[.,?!]+$/, '').endsWith('+') && raw.length > 1) green = false;
  }
  const len = words.reduce((n, w) => n + w.w.length + 1, 0);
  const size = len <= 16 ? 124 : len <= 26 ? 108 : len <= 38 ? 94 : 82;
  let chars = 0;
  const span = (revealSec ?? 0) * fps * 0.85;
  return (
    <div style={{ fontFamily: font.display, fontSize: size, lineHeight: 1.02, letterSpacing: 1, color: c.text, textTransform: 'uppercase', textShadow: '0 6px 24px rgba(0,0,0,0.6)' }}>
      {words.map(({ w, hi: h }, i) => {
        const at = revealSec ? (chars / len) * span : 0;
        chars += w.length + 1;
        const k = spring({ frame: frame - at, fps, config: { damping: 15, stiffness: 260 } });
        return (
          <span key={i} style={{ display: 'inline-block', marginRight: '0.22em', color: (words[i] as { g?: boolean }).g ? c.good : h ? toneColor(tone) : c.text, opacity: Math.min(1, k * 1.6), transform: `translateY(${(1 - k) * 18}px) scale(${0.92 + 0.08 * k})` }}>
            {w}
          </span>
        );
      })}
    </div>
  );
};

/** Lesson format: full-frame cards. */
export const CardLayer: React.FC<{ card: NonNullable<Step['card']> }> = ({ card }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const k = spring({ frame, fps, config: { damping: 13, stiffness: 170 } });
  if (card.kind === 'number') {
    return (
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
        <div style={{ fontFamily: font.display, fontSize: 620, lineHeight: 1, color: 'transparent', WebkitTextStroke: '6px rgba(255,255,255,0.55)', opacity: interpolate(frame, [0, 6, 40, 60], [0, 1, 1, 0.35], clamp), transform: `scale(${1.25 - 0.25 * k})` }}>
          {card.n}
        </div>
      </div>
    );
  }
  const bg: React.CSSProperties = { position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 45%, #14171C 0%, #07080A 80%)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' };
  if (card.kind === 'versus') {
    const side = (d: typeof card.left, i: number) => {
      const kk = spring({ frame: frame - i * 14, fps, config: { damping: 13, stiffness: 180 } });
      const col = toneColor(d.tone);
      return (
        <div style={{ width: 860, padding: '34px 40px', borderRadius: 22, border: `5px solid ${col}`, background: 'rgba(23,26,31,0.92)', opacity: kk, transform: `translateX(${(1 - kk) * (i ? 80 : -80)}px)` }}>
          <div style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 28, letterSpacing: 5, color: c.muted }}>{d.tag}</div>
          <div style={{ fontFamily: font.display, fontSize: 120, lineHeight: 1, color: col, marginTop: 6 }}>{d.title}</div>
          <div style={{ fontFamily: font.body, fontWeight: 800, fontSize: 38, color: c.text, marginTop: 10 }}>{d.sub}</div>
        </div>
      );
    };
    return (
      <div style={{ ...bg, gap: 30 }}>
        {side(card.left, 0)}
        <div style={{ fontFamily: font.display, fontSize: 56, color: c.muted }}>VS</div>
        {side(card.right, 1)}
      </div>
    );
  }
  if (card.kind === 'word') {
    return (
      <div style={bg}>
        <div style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 34, letterSpacing: 8, color: c.muted, marginBottom: 10 }}>{card.small}</div>
        <div style={{ fontFamily: font.display, fontSize: 250, lineHeight: 0.95, color: c.bad, transform: `scale(${0.6 + 0.4 * k})`, opacity: k, textShadow: '0 0 60px rgba(244,63,94,0.35)' }}>{card.big}</div>
        <div style={{ width: 640 * k, height: 4, background: c.bad, margin: '22px 0' }} />
        {card.sub && <div style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 30, letterSpacing: 4, color: c.text, opacity: interpolate(frame, [12, 20], [0, 1], clamp) }}>{card.sub}</div>}
      </div>
    );
  }
  return (
    <div style={{ ...bg, justifyContent: 'flex-start', paddingTop: 70, gap: 22 }}>
      <div style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 30, letterSpacing: 8, color: c.muted, marginBottom: 10 }}>{card.title}</div>
      {card.items.map((it, i) => {
        const kk = spring({ frame: frame - i * 5, fps, config: { damping: 14, stiffness: 200 } });
        const col = it.state === 'done' ? c.muted : it.state === 'this' ? c.bad : c.felt;
        return (
          <div key={i} style={{ width: 820, padding: '20px 30px', borderRadius: 14, border: `4px solid ${it.state === 'done' ? c.border : col}`, background: 'rgba(23,26,31,0.9)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', opacity: kk, transform: `translateX(${(1 - kk) * -60}px)` }}>
            <div>
              <div style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 22, letterSpacing: 4, color: c.muted }}>LESSON {String(it.n).padStart(2, '0')}</div>
              <div style={{ fontFamily: font.display, fontSize: 66, color: it.state === 'done' ? c.muted : c.text }}>{it.name}</div>
            </div>
            <div style={{ fontFamily: font.display, fontSize: 36, letterSpacing: 2, color: it.state === 'next' ? '#06210F' : col, background: it.state === 'next' ? c.felt : 'transparent', padding: it.state === 'next' ? '8px 20px' : 0, borderRadius: 999 }}>
              {it.state === 'done' ? '✓ DONE' : it.state === 'this' ? 'THIS ONE' : '+ FOLLOW'}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** Cited source, shown as a dark card with a red edge. */
export const SourceCard: React.FC<{ source: NonNullable<Step['source']> }> = ({ source }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const k = spring({ frame: frame - source.appearAt * fps, fps, config: { damping: 14, stiffness: 180 } });
  return (
    <div
      style={{
        flex: 1.6, background: 'rgba(5,6,8,0.92)', borderLeft: `10px solid ${c.bad}`, borderRadius: 18,
        padding: '22px 30px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 10,
        opacity: Math.min(1, k * 1.5), transform: `translateX(${(1 - k) * -40}px)`,
      }}
    >
      <div style={{ fontFamily: font.body, fontWeight: 800, fontSize: 24, letterSpacing: 4, color: c.muted }}>SOURCE</div>
      <div style={{ fontFamily: font.display, fontSize: 52, lineHeight: 1.02, color: c.text }}>{source.title}</div>
      <div style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 26, color: c.muted }}>{source.url}</div>
    </div>
  );
};
