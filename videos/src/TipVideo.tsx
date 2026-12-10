import React from 'react';
import { AbsoluteFill, Html5Audio, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont } from '@remotion/fonts';

import { Caption, ContactCard, Progress, RackMark, ResultCard, StepPill, TierChip, Wordmark } from './parts';
import { TABLE_H, TABLE_W, TableBase, TableScene } from './Table';
import { c, font, tierMetal, type Tier } from './theme';
import { animEnd, sfxEvents } from './sim';
import type { Step, Tip } from './types';
import { voiceFor } from './voice';

loadFont({ family: 'Anton', url: staticFile('fonts/Anton.woff2') });
loadFont({ family: 'Inter', url: staticFile('fonts/Inter-600.woff2'), weight: '600' });
loadFont({ family: 'Inter', url: staticFile('fonts/Inter-800.woff2'), weight: '800' });

const VOICE_IN = 0.05;
const VOICE_TAIL = 0.2;
const SETTLE = 0.35;

/**
 * Frame layout. With a voiceover the voice drives the pace: a step lasts as long as its line,
 * but never cuts off its own animation. Without one, it lasts `seconds`.
 */
function timeline(tip: Tip, fps: number) {
  const voice = voiceFor(tip);
  const fit = (seconds: number, v: number | null | undefined, settle: number) =>
    Math.round((v ? Math.max(VOICE_IN + v + VOICE_TAIL, settle) : seconds) * fps);
  let from = 0;
  const steps = tip.steps.map((step, i) => {
    const dur = fit(step.seconds, voice[i], animEnd(step) + SETTLE);
    const slot = { step, from, dur, voice: voice[i] ? `voice/${tip.id}/${i}.wav` : null };
    from += dur;
    return slot;
  });
  const endVoice = voice[tip.steps.length];
  const end = { from, dur: fit(tip.endCard.seconds, endVoice, 2.2), voice: endVoice ? `voice/${tip.id}/${tip.steps.length}.wav` : null };
  return { steps, end, total: end.from + end.dur };
}

/** Total length in frames, used by Root to size each composition. */
export const tipFrames = (tip: Tip, fps: number) => timeline(tip, fps).total;

const TABLE_TOP = 540;
const INTRO = 12;
const PANEL_TOP = TABLE_TOP + TABLE_H + 36;
const CAPTION_TOP = PANEL_TOP + 352;

/** Fades a step's layer in over a few frames so cuts between steps don't pop. */
const FadeIn: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => {
  const frame = useCurrentFrame();
  return <div style={{ position: 'absolute', opacity: interpolate(frame, [0, 6], [0, 1], { extrapolateRight: 'clamp' }), ...style }}>{children}</div>;
};

const StepLayer: React.FC<{ step: Step }> = ({ step }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <>
      <div style={{ position: 'absolute', top: 438, width: '100%', display: 'flex', justifyContent: 'center' }}>
        <StepPill text={step.label} />
      </div>
      <FadeIn style={{ left: (1080 - TABLE_W) / 2, top: TABLE_TOP, width: TABLE_W, height: TABLE_H }}>
        <TableScene step={step} t={frame / fps} />
      </FadeIn>
      <FadeIn style={{ left: 48, right: 48, top: PANEL_TOP, height: 320, display: 'flex', gap: 24 }}>
        {step.contact && <ContactCard contact={step.contact} />}
        {step.result && <ResultCard result={step.result} />}
      </FadeIn>
      <div style={{ position: 'absolute', left: 48, right: 48, top: CAPTION_TOP }}>
        <Caption text={step.caption} />
      </div>
    </>
  );
};

const EndCard: React.FC<{ tip: Tip }> = ({ tip }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 15 } });
  const tiers = Object.keys(tierMetal) as Tier[];
  const cta = spring({ frame: frame - 0.9 * fps, fps, config: { damping: 10, stiffness: 140 } });
  const glow = 0.5 + 0.5 * Math.sin((frame / fps) * Math.PI * 2);
  return (
    <AbsoluteFill
      style={{
        opacity: interpolate(frame, [0, 8], [0, 1], { extrapolateRight: 'clamp' }),
        background: `radial-gradient(circle at 50% 42%, ${c.cloth} 0%, ${c.clothDark} 38%, ${c.bgDeep} 75%)`,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 44,
        padding: 70,
      }}
    >
      <div style={{ transform: `scale(${0.8 + 0.2 * enter})`, display: 'flex', alignItems: 'center', gap: 26 }}>
        <RackMark size={150} />
        <Wordmark size={190} />
      </div>
      <div style={{ fontFamily: font.display, fontSize: 92, color: c.text, textAlign: 'center', lineHeight: 1.05, opacity: enter }}>
        {tip.endCard.headline}
      </div>
      <div style={{ display: 'flex', gap: 18 }}>
        {tiers.map((t, i) => (
          <TierChip key={t} tier={t} size={124} lit={interpolate(frame, [8 + i * 4, 16 + i * 4], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })} />
        ))}
      </div>
      <div style={{ fontFamily: font.body, fontWeight: 600, fontSize: 44, color: c.muted, textAlign: 'center', lineHeight: 1.3, opacity: enter, whiteSpace: 'pre-line' }}>
        {tip.endCard.sub}
      </div>
      <div
        style={{
          transform: `scale(${Math.max(0, cta)})`,
          background: c.felt,
          color: '#06210F',
          fontFamily: font.display,
          fontSize: 64,
          letterSpacing: 2,
          padding: '26px 60px',
          borderRadius: 999,
          boxShadow: `0 0 ${40 + 40 * glow}px rgba(34,197,94,${0.35 + 0.3 * glow})`,
        }}
      >
        {tip.endCard.cta}
      </div>
    </AbsoluteFill>
  );
};

export const TipVideo: React.FC<{ tip: Tip }> = ({ tip }) => {
  const { fps } = useVideoConfig();
  const frame = useCurrentFrame();
  // Frame 0 is the thumbnail and the scroll-stopper, so the first step starts already faded in.
  const titleIn = spring({ frame: frame + INTRO, fps, config: { damping: 13, stiffness: 150 } });
  const tl = timeline(tip, fps);
  const steps = tl.steps.map(({ step, from, dur, voice }, i) => {
    const lead = i === 0 ? INTRO : 0;
    return (
      <React.Fragment key={i}>
        <Sequence from={from - lead} durationInFrames={dur + lead} layout="none">
          <StepLayer step={step} />
          {sfxEvents(step).map((e, j) => (
            <Sequence key={j} from={Math.round(e.at * fps)} layout="none">
              <Html5Audio src={staticFile(`sfx/${e.kind}.wav`)} volume={e.volume} />
            </Sequence>
          ))}
        </Sequence>
        {voice && (
          <Sequence from={from + Math.round(VOICE_IN * fps)} layout="none">
            <Html5Audio src={staticFile(voice)} />
          </Sequence>
        )}
      </React.Fragment>
    );
  });

  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${c.bg} 0%, ${c.bgDeep} 100%)`, color: c.text }}>
      <div style={{ position: 'absolute', top: 160, left: 48, right: 48 }}>
        <Progress spans={tl.steps.map((s) => [s.from, s.dur] as const)} />
      </div>
      <div style={{ position: 'absolute', top: 210, width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 14 }}>
        <RackMark size={46} />
        <span style={{ fontFamily: font.display, fontSize: 38, letterSpacing: 3, color: c.muted }}>{tip.kicker}</span>
      </div>
      <div
        style={{
          position: 'absolute', top: 270, width: '100%', textAlign: 'center',
          fontFamily: font.display, fontSize: 132, lineHeight: 1, letterSpacing: 2,
          transform: `scale(${0.85 + 0.15 * titleIn})`, opacity: titleIn,
        }}
      >
        {tip.title}
      </div>
      <div style={{ position: 'absolute', left: (1080 - TABLE_W) / 2, top: TABLE_TOP, width: TABLE_W, height: TABLE_H }}>
        <TableBase />
      </div>
      {steps}
      <Sequence from={tl.end.from} layout="none">
        <EndCard tip={tip} />
        {tl.end.voice && (
          <Sequence from={Math.round(VOICE_IN * fps)} layout="none">
            <Html5Audio src={staticFile(tl.end.voice)} />
          </Sequence>
        )}
      </Sequence>
    </AbsoluteFill>
  );
};
