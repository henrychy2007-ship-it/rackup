import manifest from './voice-manifest.json';
import type { Tip } from './types';

export type VoiceManifest = Record<string, { voice: string; speed: number; lines: { text: string; seconds: number }[] }>;

const plain = (s: string) => s.replace(/\*/g, '');

/** One line per step, then the end card. */
export const voiceLines = (tip: Tip): string[] => [
  ...tip.steps.map((s) => s.voice ?? plain(s.caption)),
  tip.endCard.voice ?? `${plain(tip.endCard.headline)}. ${plain(tip.endCard.cta)}.`,
];

/** Seconds of generated voice per line, or null where the audio is missing or stale (text changed since generation). */
export const voiceFor = (tip: Tip): (number | null)[] => {
  const entry = (manifest as VoiceManifest)[tip.id];
  return voiceLines(tip).map((text, i) => {
    const line = entry?.lines[i];
    return line && line.text === text ? line.seconds : null;
  });
};
