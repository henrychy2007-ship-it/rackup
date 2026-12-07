import { useEffect, useId, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Polyline } from 'react-native-svg';

import { shotSteps, type Drill, type Spin } from '@/core/drills';
import { colors, lounge, space, tabular } from '@/ui/theme';

import { along, Ball, BALL_R, CueBall, H, pts, px, TableBed, U, W } from './bed';

const STEP_MS = 2200;
const SPIN_LABEL: Record<Spin, string> = { none: 'Natural roll', stop: 'Stop', backspin: 'Draw', topspin: 'Follow', stun: 'Stun' };

/** Ease so balls slow down like they do on cloth. */
const ease = (t: number) => 1 - (1 - t) * (1 - t);

/**
 * Shot-by-shot playback of a drill: the cue ball rolls to contact, the object ball drops, and the
 * cue ball runs to its position for the next shot. Play, pause, step or replay.
 */
export function ShotPlayer({ drill, width, autoPlay = false }: { drill: Drill; width: number; autoPlay?: boolean }) {
  const gid = `pl${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const steps = shotSteps(drill.diagram);
  const [t, setT] = useState(0);
  const tRef = useRef(0);
  const [playing, setPlaying] = useState(autoPlay);
  const last = useRef<number | null>(null);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const tick = (now: number) => {
      const dt = last.current === null ? 0 : now - last.current;
      last.current = now;
      const next = Math.min(steps.length, tRef.current + dt / STEP_MS);
      tRef.current = next;
      setT(next);
      if (next >= steps.length) setPlaying(false);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      last.current = null;
    };
  }, [playing, steps.length]);

  const idx = Math.min(Math.floor(t), steps.length - 1);
  const f = t >= steps.length ? 1 : t - Math.floor(t);
  const step = steps[idx]!;
  // 0-0.4: cue ball to contact. 0.4-0.85: object ball drops, cue ball runs on. 0.85-1: hold.
  const a = Math.min(1, f / 0.4);
  const b = f <= 0.4 ? 0 : Math.min(1, (f - 0.4) / 0.45);
  const cue = f <= 0.4 ? along(step.cue.slice(0, 2), ease(a)) : along(step.cue.slice(1), ease(b));
  const obj = along(step.object, ease(b));
  const rack = drill.diagram.rack;
  const potted = new Set(steps.slice(0, idx).map((s) => s.ball));
  const done = t >= steps.length;

  const seek = (v: number) => {
    tRef.current = v;
    setT(v);
  };
  const playPause = () => {
    if (done) seek(0);
    setPlaying((p) => !p || done);
  };
  const go = (k: number) => {
    setPlaying(false);
    seek(Math.max(0, Math.min(steps.length - 1, k)));
  };

  const pocketWord = (p: readonly [number, number]) => (p[1] === 4 ? 'side' : 'corner');
  const spin = step.spin ?? drill.coach.spin;
  const caption = rack
    ? `Shot ${idx + 1} of ${steps.length}: ball ${step.ball} into the ${pocketWord(step.object[1]!)} · ${SPIN_LABEL[spin]}`
    : `${SPIN_LABEL[spin]} · ${drill.coach.strikeCaption}`;

  return (
    <View style={styles.wrap}>
      <View>
        <Svg width={width} height={(width * H) / W} viewBox={`0 0 ${W} ${H}`} accessibilityLabel={`Shot animation for ${drill.name}`}>
          <TableBed gid={gid} />
          {drill.diagram.zone?.shape === 'circle' && (
            <Circle cx={px(drill.diagram.zone.at)[0]} cy={px(drill.diagram.zone.at)[1]} r={drill.diagram.zone.r * U} fill={lounge.zone} stroke={lounge.zoneEdge} strokeWidth={1.5} strokeDasharray="5 4" />
          )}
          {/* This shot's lines, faint, so the eye knows where things go */}
          <Polyline points={pts(step.object)} fill="none" stroke={lounge.objectPath} strokeWidth={1.6} strokeDasharray="4 4" opacity={0.55} />
          <Polyline points={pts(step.cue)} fill="none" stroke={lounge.cuePath} strokeWidth={1.6} strokeDasharray="4 4" opacity={0.45} />
          {(() => {
            const [x, y] = px(step.cue[step.cue.length - 1]!);
            return <Circle cx={x} cy={y} r={BALL_R + 2} fill="none" stroke="#FFFFFF" strokeWidth={1.2} strokeDasharray="2 2" opacity={0.8} />;
          })()}
          <G>
            {rack
              ? rack.balls
                  .filter((bl) => !potted.has(bl.n) && bl.n !== step.ball)
                  .map((bl) => {
                    const [x, y] = px(bl.at);
                    return <Ball key={bl.n} x={x} y={y} n={bl.n} />;
                  })
              : null}
            {!done && <Ball x={obj[0]} y={obj[1]} n={step.ball} opacity={b > 0.92 ? Math.max(0, (1 - b) * 12) : 1} />}
            <CueBall x={cue[0]} y={cue[1]} />
          </G>
        </Svg>
      </View>

      <Text style={styles.caption}>{done ? (rack ? 'Rack cleared. Replay or step through it.' : 'That is the shot. Replay it as often as you like.') : caption}</Text>
      <View style={styles.controls}>
        <Ctrl label="‹" onPress={() => go(idx - 1)} disabled={idx === 0 && !done} a11y="Previous shot" />
        <Ctrl label={playing ? 'Pause' : done ? 'Replay' : 'Play'} onPress={playPause} wide a11y={playing ? 'Pause' : 'Play'} />
        <Ctrl label="›" onPress={() => go(idx + 1)} disabled={idx >= steps.length - 1} a11y="Next shot" />
      </View>
      {rack && (
        <View style={styles.dots}>
          {steps.map((s, i) => (
            <Pressable key={s.ball} onPress={() => go(i)} hitSlop={6} accessibilityLabel={`Shot ${i + 1}`}>
              <View style={[styles.dot, i === idx && !done && styles.dotOn, (i < idx || done) && styles.dotDone]}>
                <Text style={[styles.dotText, tabular]}>{s.ball}</Text>
              </View>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

function Ctrl({ label, onPress, disabled, wide, a11y }: { label: string; onPress: () => void; disabled?: boolean; wide?: boolean; a11y: string }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      style={({ pressed }) => [styles.ctrl, wide && styles.ctrlWide, { opacity: disabled ? 0.35 : pressed ? 0.7 : 1 }]}
    >
      <Text style={[styles.ctrlText, wide && styles.ctrlTextWide]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: space.sm },
  caption: { color: colors.text, fontSize: 15, fontWeight: '700', textAlign: 'center', minHeight: 40, paddingHorizontal: space.sm },
  controls: { flexDirection: 'row', gap: space.sm, alignItems: 'center' },
  ctrl: { minWidth: 52, height: 48, borderRadius: 24, backgroundColor: lounge.caption, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: lounge.emeraldRaised },
  ctrlWide: { minWidth: 120, backgroundColor: colors.felt, borderColor: colors.felt },
  ctrlText: { color: colors.text, fontSize: 26, fontWeight: '900', marginTop: -3 },
  ctrlTextWide: { color: colors.onFelt, fontSize: 18, marginTop: 0 },
  dots: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', justifyContent: 'center' },
  dot: { width: 26, height: 26, borderRadius: 13, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  dotOn: { borderColor: lounge.zoneEdge, backgroundColor: 'rgba(250,204,21,0.15)' },
  dotDone: { backgroundColor: lounge.emeraldRaised, borderColor: lounge.emeraldRaised },
  dotText: { color: colors.text, fontSize: 12, fontWeight: '800' },
});
