# RackUp

Pool practice rating app. Expo SDK 58 + TypeScript + Expo Router + expo-sqlite. Local-first, no backend.

RackUp rating. Self-logged. Not FargoRate or APA.

## Run it on your phone

1. Install **Expo Go** from the App Store / Play Store.
2. On a computer: `npm install`, then `npx expo start`.
3. Scan the QR code (iPhone: Camera app; Android: Expo Go). Phone and computer must be on the same Wi-Fi; if not, use `npx expo start --tunnel`.

## Checks

```bash
npm test          # scoring + time unit tests, core purity + banned-copy guards
npm run typecheck
npm run lint      # includes the src/core import ban
npm run check     # all three
```

## Layout

```
src/
  app/              routes only: index (Home), test (rating test flow), _layout (DB + stack)
  core/             pure TS, no React/RN/Expo imports (lint + test enforced)
    scoring.ts      attempts -> skill scores -> overall -> tier
    tiers.ts        thresholds, Master floor, tier-up detection
    time.ts         local day / ISO week from timestamp + tz offset
  content/          user-facing copy and the rating-test briefs
  db/               migrations (PRAGMA user_version), repos, focus-refresh hooks
  features/logger/  one-handed thumb logger
  ui/               theme tokens + components
```

## Rating (scoring v1)

| Skill | Shots | Results | Score |
|---|---|---|---|
| Potting (medium cut) | 10 | Make 1, Miss 0 | makes x 10 |
| Speed (stop shot, 1-diamond zone) | 10 | In zone 1, Close 0.5, Out 0 | mean x 100 |
| Cue ball (follow to head-string zone) | 10 | In zone 1, Close 0.5, Out 0 | mean x 100 |

A missed object ball on a Speed or Cue ball shot is logged as Out. Overall is the unweighted mean of the three, rounded to an integer, and the tier is taken from that rounded number so the displayed score and tier always agree.

Tiers: Bronze < 40, Silver 40-54, Gold 55-69, Platinum 70-79, Diamond 80-89, Master >= 90 **and** every skill >= 75 (otherwise capped at Diamond).

## Data

Raw attempts are the source of truth; `ratings` is a cache stamped with `scoring_version`, so a formula change can recompute history. `sessions` already carries `kind`, `game`, `player_id`, `content_version` and `scoring_version`; `table_days` is a view over finished sessions. Every tap is written immediately, so a test survives the app being killed and resumes from Home.
