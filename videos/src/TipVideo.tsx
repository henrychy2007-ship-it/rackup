import React from 'react';
import { AbsoluteFill, Easing, Freeze, Html5Audio, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont } from '@remotion/fonts';

import { Caption, ChapterRow, ContactCard, Headline, Progress, RackMark, ResultCard, SourceCard, StepPill, TierChip, Wordmark } from './parts';
import { TABLE_H, TABLE_W, TableBase, TableScene } from './Table';
import { c, font, tierMetal, type Tier } from './theme';
import { animEnd, sfxEvents } from './sim';
import type { Step, Tip } from './types';
import { voiceFor } from './voice';

loadFont({ family: 'Anton', url: staticFile('fonts/Anton.woff2') });
loadFont({ family: 'Inter', url: staticFile('fonts/Inter-600.woff2'), weight: '600' });
loadFont({ family: 'Inter', url: staticFile('fonts/Inter-800.woff2'), weight: '800' });

/** Gap between one line and the next, and the pause allowed for an animation to finish. */
const VOICE_TAIL = 0.3;
const SETTLE = 0.2;
const VOICE_IN = 0.05;

/**
 * Frame layout. With a voiceover the voice drives the pace: a step lasts as long as its line
 * plus a short breath, but never cuts off its own animation. Without one, it lasts `seconds`.
 */
function timeline(tip: Tip, fps: number) {
  const voice = voiceFor(tip);
  const fit = (seconds: number, v: number | null | undefined, settle: number) =>
    Math.round((v ? Math.max(VOICE_IN + v + VOICE_TAIL, settle) : seconds) * fps);
  let from = 0;
  const steps = tip.steps.map((step, i) => {
    const dur = fit(step.seconds, voice[i], animEnd(step) + SETTLE);
    const slot = { step, from, dur, voiceSec: voice[i] ?? null, voice: voice[i] ? `voice/${tip.id}/${i}.wav` : null };
    from += dur;
    return slot;
  });
  const endVoice = voice[tip.steps.length] ?? null;
  const end = { from, dur: fit(tip.endCard.seconds, endVoice, tip.endCard.seconds), voice: endVoice ? `voice/${tip.id}/${tip.steps.length}.wav` : null };
  return { steps, end, total: end.from + end.dur };
}
type Timeline = ReturnType<typeof timeline>;

/** Total length in frames, used by Root to size each composition. */
export const tipFrames = (tip: Tip, fps: number) => timeline(tip, fps).total;

// Layout keeps all text above the bottom 20% (y < 1536) and left of the right 15% (x < 918),
// where Instagram and TikTok draw their buttons and captions.
const SAFE_RIGHT = 162;
const TABLE_TOP = 470;
const INTRO = 12;
const PANEL_TOP = TABLE_TOP + TABLE_H + 26;
const PANEL_H = 236;
const CAPTION_TOP = PANEL_TOP + PANEL_H + 24;
const LOOP_FADE = 7;

/** Fades a step's layer in over a few frames so cuts between steps don't pop. */
const FadeIn: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => {
  const frame = useCurrentFrame();
  return <div style={{ position: 'absolute', opacity: interpolate(frame, [0, 6], [0, 1], { extrapolateRight: 'clamp' }), ...style }}>{children}</div>;
};

const StepTable: React.FC<{ step: Step }> = ({ step }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <FadeIn style={{ left: 0, top: 0, width: TABLE_W, height: TABLE_H }}>
      <TableScene step={step} t={frame / fps} />
    </FadeIn>
  );
};

const StepUi: React.FC<{ step: Step; revealSec: number; isHook: boolean; lesson: boolean }> = ({ step, revealSec, isHook, lesson }) => (
  <>
    {!isHook && !lesson && (
      <div style={{ position: 'absolute', top: 392, width: '100%', display: 'flex', justifyContent: 'center' }}>
        <StepPill text={step.label} />
      </div>
    )}
    {lesson && step.headline && (
      <div style={{ position: 'absolute', top: 214, left: 56, right: 120, height: 240, display: 'flex', alignItems: 'center' }}>
        <Headline text={step.headline} tone={step.headlineTone ?? 'bad'} />
      </div>
    )}
    <FadeIn style={{ left: 48, right: SAFE_RIGHT, top: PANEL_TOP, height: PANEL_H, display: 'flex', gap: 20 }}>
      {step.source && <SourceCard source={step.source} />}
      {step.contact && !step.result2 && !step.source && <ContactCard contact={step.contact} />}
      {step.result && <ResultCard result={step.result} />}
      {step.result2 && <ResultCard result={step.result2} />}
    </FadeIn>
    <div style={{ position: 'absolute', left: 48, right: SAFE_RIGHT, top: CAPTION_TOP }}>
      <Caption text={step.caption} revealSec={revealSec} />
    </div>
  </>
);

/** Camera framing for the table: the point (table px) put at the viewport centre, and the zoom. */
type Cam = { fx: number; fy: number; s: number };
const camOf = (step: Step): Cam =>
  step.zoom ? { fx: (step.zoom.at[0] + 0.42) * 112, fy: (step.zoom.at[1] + 0.42) * 112, s: step.zoom.scale } : { fx: TABLE_W / 2, fy: TABLE_H / 2, s: 1 };
const CAM_EASE = 14;
// Keep a zoomed table filling the viewport: no empty edges once it is wider/taller than the frame.
const clampT = (t: number, size: number, view: number) => (size <= view ? t : Math.min(0, Math.max(view - size, t)));
const camX = (k: Cam) => (k.s === 1 && k.fx === TABLE_W / 2 ? (1080 - TABLE_W) / 2 : clampT(540 - k.fx * k.s, TABLE_W * k.s, 1080));
const camY = (k: Cam) => clampT(TABLE_H / 2 - k.fy * k.s, TABLE_H * k.s, TABLE_H);

function camAt(tl: Timeline, frame: number): Cam {
  let prev: Cam = camOf(tl.steps[0]!.step);
  for (const { step, from } of tl.steps) {
    const cur = camOf(step);
    if (frame < from) break;
    const k = interpolate(frame, [from, from + CAM_EASE], [0, 1], { extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });
    const mix = { fx: prev.fx + (cur.fx - prev.fx) * k, fy: prev.fy + (cur.fy - prev.fy) * k, s: prev.s + (cur.s - prev.s) * k };
    prev = k >= 1 ? cur : mix;
  }
  return prev;
}

const EndCard: React.FC<{ tip: Tip }> = ({ tip }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 15, stiffness: 200 } });
  const tiers = Object.keys(tierMetal) as Tier[];
  const cta = spring({ frame: frame - 0.25 * fps, fps, config: { damping: 11, stiffness: 180 } });
  return (
    <AbsoluteFill
      style={{
        opacity: interpolate(frame, [0, 5], [0, 1], { extrapolateRight: 'clamp' }),
        background: `radial-gradient(circle at 50% 38%, ${c.cloth} 0%, ${c.clothDark} 38%, ${c.bgDeep} 75%)`,
        alignItems: 'center',
        paddingTop: 380,
        gap: 40,
        paddingRight: SAFE_RIGHT - 48,
      }}
    >
      <div style={{ transform: `scale(${0.85 + 0.15 * enter})`, display: 'flex', alignItems: 'center', gap: 22 }}>
        <RackMark size={120} />
        <Wordmark size={160} />
      </div>
      <div style={{ fontFamily: font.display, fontSize: 84, color: c.text, textAlign: 'center', lineHeight: 1.05, opacity: enter }}>
        {tip.endCard.headline}
      </div>
      {tip.endCard.sub && (
        <div style={{ fontFamily: font.body, fontWeight: 800, fontSize: 44, color: c.gold, textAlign: 'center', marginTop: -16, opacity: enter }}>
          {tip.endCard.sub}
        </div>
      )}
      <div style={{ display: 'flex', gap: 12 }}>
        {tiers.map((t, i) => (
          <TierChip key={t} tier={t} size={104} lit={interpolate(frame, [2 + i * 2, 6 + i * 2], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })} />
        ))}
      </div>
      <div
        style={{
          transform: `scale(${Math.max(0, cta)})`,
          background: c.felt,
          color: '#06210F',
          fontFamily: font.display,
          fontSize: 46,
          letterSpacing: 2,
          padding: '20px 44px',
          borderRadius: 999,
          boxShadow: '0 0 60px rgba(34,197,94,0.5)',
        }}
      >
        {tip.endCard.cta}
      </div>
    </AbsoluteFill>
  );
};

/** Everything you see, no audio. Rendered twice: the video itself, and frozen at frame 0 for the loop. */
const Visuals: React.FC<{ tip: Tip; tl: Timeline }> = ({ tip, tl }) => {
  const { fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const first = tl.steps[0];
  const inHook = first ? frame < first.from + first.dur : false;
  const last = tl.steps[tl.steps.length - 1];
  const inLast = last ? frame >= last.from && frame < tl.end.from : false;
  const titleIn = spring({ frame: frame - (first?.dur ?? 0), fps, config: { damping: 13, stiffness: 160 } });
  const lesson = tip.lesson !== undefined;
  const curIdx = tl.steps.reduce((acc, s, i) => (frame >= s.from ? i : acc), 0);
  const curStep = tl.steps[curIdx]?.step;
  const cam = camAt(tl, frame);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${c.bg} 0%, ${c.bgDeep} 100%)`, color: c.text }}>
      <div style={{ position: 'absolute', top: 130, left: 48, right: 48 }}>
        <Progress spans={tl.steps.map((s) => [s.from, s.dur] as const)} />
      </div>
      {lesson ? (
        <div style={{ position: 'absolute', top: 160, left: 48, right: 48 }}>
          <ChapterRow
            chapter={inLast && tip.inlineCta ? tip.inlineCta : (curStep?.chapter ?? '')}
            lesson={tip.lesson!}
            index={curIdx}
            count={tl.steps.length}
            accent={inLast && tip.inlineCta ? c.felt : c.bad}
          />
        </div>
      ) : (
        <div style={{ position: 'absolute', top: 168, width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12 }}>
          <RackMark size={40} />
          <span style={{ fontFamily: font.display, fontSize: 34, letterSpacing: 3, color: inLast && tip.inlineCta ? c.felt : c.muted }}>
            {inLast && tip.inlineCta ? tip.inlineCta : inHook ? tip.title : tip.kicker}
          </span>
        </div>
      )}
      {lesson ? null : inHook ? (
        <div
          style={{
            position: 'absolute', top: 222, left: 70, right: 110, height: 230,
            display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center',
            fontFamily: font.display, fontSize: 98, lineHeight: 1.02, letterSpacing: 1, color: c.gold,
          }}
        >
          {tip.hook}
        </div>
      ) : (
        <div
          style={{
            position: 'absolute', top: 228, height: 124, left: 0, right: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
            // Anton runs ~0.47em per character; shrink long titles to stay inside the safe width.
            fontFamily: font.display, fontSize: Math.min(124, 880 / (tip.title.length * 0.47)), lineHeight: 1, letterSpacing: 2,
            transform: `scale(${0.85 + 0.15 * titleIn})`, opacity: titleIn,
          }}
        >
          {tip.title}
        </div>
      )}
      <div style={{ position: 'absolute', left: 0, width: 1080, top: TABLE_TOP, height: TABLE_H, overflow: lesson ? 'hidden' : 'visible', borderRadius: lesson ? 28 : 0 }}>
        <div
          style={{
            position: 'absolute', left: 0, top: 0, width: TABLE_W, height: TABLE_H, transformOrigin: '0 0',
            transform: `translate(${camX(cam)}px, ${camY(cam)}px) scale(${cam.s})`,
          }}
        >
          <TableBase />
          {tl.steps.map(({ step, from, dur }, i) => {
            const lead = i === 0 ? INTRO : 0;
            return (
              <Sequence key={i} from={from - lead} durationInFrames={dur + lead} layout="none">
                <StepTable step={step} />
              </Sequence>
            );
          })}
        </div>
      </div>
      {tl.steps.map(({ step, from, dur, voiceSec }, i) => {
        const lead = i === 0 ? INTRO : 0;
        return (
          <Sequence key={i} from={from - lead} durationInFrames={dur + lead} layout="none">
            <StepUi step={step} isHook={i === 0} lesson={lesson} revealSec={voiceSec ?? step.seconds * 0.7} />
          </Sequence>
        );
      })}
      <Sequence from={tl.end.from} layout="none">
        <EndCard tip={tip} />
      </Sequence>
    </AbsoluteFill>
  );
};

export const TipVideo: React.FC<{ tip: Tip }> = ({ tip }) => {
  const { fps } = useVideoConfig();
  const tl = timeline(tip, fps);
  return (
    <AbsoluteFill>
      <Visuals tip={tip} tl={tl} />
      {/* Fade back into the opening frame so the Reel loops seamlessly. */}
      <Sequence from={tl.total - LOOP_FADE} layout="none">
        <LoopFade>
          <Freeze frame={0}>
            <Visuals tip={tip} tl={tl} />
          </Freeze>
        </LoopFade>
      </Sequence>
      {tl.steps.map(({ step, from, voice }, i) => {
        const lead = i === 0 ? INTRO : 0;
        return (
          <React.Fragment key={i}>
            <Sequence from={from - lead} layout="none">
              {sfxEvents(step).map((e, j) => (
                <Sequence key={j} from={Math.round(e.at * fps)} layout="none">
                  <Html5Audio src={staticFile(`sfx/${e.kind}.wav`)} volume={e.volume} />
                </Sequence>
              ))}
            </Sequence>
            {voice && (
              // The hook is spoken from 0.0s.
              <Sequence from={i === 0 ? 0 : from + Math.round(VOICE_IN * fps)} layout="none">
                <Html5Audio src={staticFile(voice)} />
              </Sequence>
            )}
          </React.Fragment>
        );
      })}
      {tl.end.voice && (
        <Sequence from={tl.end.from} layout="none">
          <Html5Audio src={staticFile(tl.end.voice)} />
        </Sequence>
      )}
    </AbsoluteFill>
  );
};

const LoopFade: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  return <AbsoluteFill style={{ opacity: interpolate(frame, [0, LOOP_FADE - 1], [0, 1], { extrapolateRight: 'clamp' }) }}>{children}</AbsoluteFill>;
};
