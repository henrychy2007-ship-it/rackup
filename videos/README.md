# RackUp tip videos

Short vertical (1080x1920, 30fps) pool tip videos for Instagram Reels / TikTok, ending on a RackUp waitlist card. Built with [Remotion](https://www.remotion.dev): every frame is React, so a new video is a data file, not an edit session.

```bash
cd videos
npm install
npm run studio                                  # live preview + scrubbing
npm run render -- stop-shot out/stop-shot.mp4   # render one tip
npm run still -- stop-shot out/thumb.png --frame=0
```

(In a sandbox without Chrome downloads, add `--browser-executable=/path/to/chrome`.)

Before posting, normalise loudness to social-media level (-14 LUFS):

```bash
ffmpeg -i out/stop-shot.mp4 -c:v copy -af loudnorm=I=-14:TP=-1.5 -c:a aac -b:a 192k out/stop-shot-post.mp4
```

## Audio

- **Ball sounds** are synthesised (`npm run sfx`, output in `public/sfx`) and placed automatically: cue strike at `cue.strikeAt`, a clack whenever a numbered ball starts moving, a drop when a ball is pocketed. Add rail hits with a step's `sfx` list.
- **Voiceover** uses Kokoro TTS (Apache-2.0, runs locally). Each step's `voice` line (or its caption) becomes `public/voice/<tip>/<n>.wav`, and the step stretches to fit. The *Tip voiceovers* GitHub workflow regenerates changed lines whenever a tip file changes and commits them back; `npm run voice` does the same locally (needs huggingface.co the first time). Lines whose text changed since generation are skipped at render time, so stale audio never plays.

## Adding a tip

1. Copy `src/tips/stop-shot.ts` to `src/tips/<id>.ts` and list it in `src/tips/index.ts`.
2. Positions are in **diamonds**: x 0–8 along the length, y 0–4 across, pockets at the corners and (4,0)/(4,4). Use `along`, `ghostBall` and `POCKETS` from `src/geo.ts` rather than hand-computing contact points.
3. Each step is a self-contained scene: starting `balls`, optional `cue` (aims, and strikes at `strikeAt`), `moves` (`slide` = stun, `roll` = decelerating; `pocket` sinks the ball), `guides`, `ghosts`, `labels`, a `contact` dot on the cue-ball face, and a `result` card. Times are seconds from the step start. Wrap caption words in `*asterisks*` to highlight them.

Rules from the growth plan, baked into the template:

- **Hook on frame 1.** `hook` (4–7 words, the phrase people search) shows big during step 1, and step 1's line is spoken from 0.0s. Step 1 should show the mistake happening.
- **20–30s, 60–80 spoken words.** The voice drives the pace; each step lasts its line plus a short breath, never less than its animation.
- **1.5s end card** that crossfades back into frame 1, so the Reel loops. `inlineCta` replaces the kicker during the last step.
- **Text stays out of the app's button zones** (bottom 20%, right 15%). Captions light up in time with the voice.
- Export the cover with `npm run still -- <id> out/<id>-cover.png --frame=0`.

## Licensing

Fonts in `public/fonts` are Anton and Inter (SIL Open Font License). Remotion is free for individuals and companies of up to 3 people; check https://remotion.dev/license before the team grows past that.
