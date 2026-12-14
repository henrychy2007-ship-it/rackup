/**
 * Generates voiceover WAVs for each tip with Kokoro (Apache-2.0, runs locally on CPU).
 *   npm run voice              # all tips
 *   npm run voice -- 90-30-rule
 * Writes public/voice/<tip>/<n>.wav and src/voice-manifest.json (text + duration per line).
 * Lines whose text hasn't changed are skipped. Needs huggingface.co the first time (model download, ~90 MB).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { KokoroTTS } from 'kokoro-js';

import { tips } from '../src/tips';
import { voiceLines, type VoiceManifest } from '../src/voice';

const VOICE = process.env.VOICE ?? 'am_michael';
const SPEED = Number(process.env.VOICE_SPEED ?? 1.15);
const root = join(import.meta.dirname, '..');
const manifestPath = join(root, 'src/voice-manifest.json');
const manifest: VoiceManifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {};

/** Cut the model's leading/trailing silence so lines butt up against each other. */
function trimSilence(x: Float32Array, sr: number): Float32Array {
  const loud = (v: number) => Math.abs(v) > 0.012;
  let a = x.findIndex(loud);
  let b = x.length - 1;
  while (b > 0 && !loud(x[b]!)) b--;
  if (a < 0) return x;
  const pad = Math.round(sr * 0.03);
  a = Math.max(0, a - pad);
  b = Math.min(x.length, b + pad);
  return x.subarray(a, b);
}

/** 16-bit mono PCM WAV. */
function wav(x: Float32Array, sr: number): Buffer {
  const buf = Buffer.alloc(44 + x.length * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + x.length * 2, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(x.length * 2, 40);
  x.forEach((v, i) => buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2));
  return buf;
}

const wanted = process.argv.slice(2);
const todo = tips.filter((t) => wanted.length === 0 || wanted.includes(t.id));
if (todo.length === 0) throw new Error(`No tip matches ${wanted.join(', ')}`);

const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'q8', device: 'cpu' });

for (const tip of todo) {
  const dir = join(root, 'public/voice', tip.id);
  mkdirSync(dir, { recursive: true });
  const prev = manifest[tip.id];
  const lines = voiceLines(tip);
  const out: VoiceManifest[string] = { voice: VOICE, speed: SPEED, lines: [] };
  for (const [i, text] of lines.entries()) {
    const file = join(dir, `${i}.wav`);
    const old = prev?.voice === VOICE && prev.speed === SPEED ? prev.lines[i] : undefined;
    if (old && old.text === text && existsSync(file)) {
      out.lines.push(old);
      continue;
    }
    const audio = await tts.generate(text, { voice: VOICE as 'am_michael', speed: SPEED });
    const pcm = trimSilence(audio.audio as Float32Array, audio.sampling_rate);
    writeFileSync(file, wav(pcm, audio.sampling_rate));
    const seconds = Math.round((pcm.length / audio.sampling_rate) * 100) / 100;
    out.lines.push({ text, seconds });
    console.log(`${tip.id} #${i} ${seconds}s  ${text}`);
  }
  manifest[tip.id] = out;
}
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
