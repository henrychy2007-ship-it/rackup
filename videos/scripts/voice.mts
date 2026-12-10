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
const SPEED = Number(process.env.VOICE_SPEED ?? 1.12);
const root = join(import.meta.dirname, '..');
const manifestPath = join(root, 'src/voice-manifest.json');
const manifest: VoiceManifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {};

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
    await audio.save(file);
    const seconds = Math.round((audio.audio.length / audio.sampling_rate) * 100) / 100;
    out.lines.push({ text, seconds });
    console.log(`${tip.id} #${i} ${seconds}s  ${text}`);
  }
  manifest[tip.id] = out;
}
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
