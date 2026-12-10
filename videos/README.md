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

## Adding a tip

1. Copy `src/tips/stop-shot.ts` to `src/tips/<id>.ts` and list it in `src/tips/index.ts`.
2. Positions are in **diamonds**: x 0–8 along the length, y 0–4 across, pockets at the corners and (4,0)/(4,4). Use `along`, `ghostBall` and `POCKETS` from `src/geo.ts` rather than hand-computing contact points.
3. Each step is a self-contained scene: starting `balls`, optional `cue` (aims, and strikes at `strikeAt`), `moves` (`slide` = stun, `roll` = decelerating; `pocket` sinks the ball), `guides`, `ghosts`, `labels`, a `contact` dot on the cue-ball face, and a `result` card. Times are seconds from the step start. Wrap caption words in `*asterisks*` to highlight them.

Keep it to 4–6 steps and ~25s; frame 0 is the thumbnail, so step 1 should show the problem.

## Licensing

Fonts in `public/fonts` are Anton and Inter (SIL Open Font License). Remotion is free for individuals and companies of up to 3 people; check https://remotion.dev/license before the team grows past that.
