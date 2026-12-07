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
  app/              routes only: index (Home), test (rating test), card (rating card modal), settings, _layout
  core/             pure TS, no React/RN/Expo imports (lint + test enforced)
    scoring.ts      attempts -> skill scores -> overall -> tier
    tiers.ts        thresholds, Master floor, tier-up detection
    time.ts         local day / ISO week from timestamp + tz offset
    backup.ts       practice-file format + validator
  content/          user-facing copy and the rating-test briefs
  db/               migrations (PRAGMA user_version), repos, focus-refresh hooks
  features/         logger (thumb logger), card (RatingCard + view-shot share), backup (export/pick file), rating (tier reveal)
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

## Practice file (backup)

Settings > Export practice file writes `rackup-backup-YYYY-MM-DD.json` and opens the share sheet:

```json
{ "format": "rackup-backup", "schemaVersion": 1, "exportedAt": 1796616020000, "appVersion": "1.0.0",
  "sessions": [], "attempts": [], "ratings": [], "tableDays": [] }
```

Restore validates everything (types, enums, skill/result vocab, references, duplicates, newer schema), shows a replace confirmation, then swaps all tables in one exclusive transaction. Any error rolls back. `tableDays` is informational and recomputed from sessions. Files from a newer schemaVersion are refused with an "update the app" message.

## Phase 3: library, hall sessions, flame, re-test

- **Drills**: `src/content/drills.v1.json` (8 drills, diamond-grid diagrams, tip contact), validated at load by `core/drills.ts`. Rendered with `react-native-svg`; paths draw on once via `strokeDashoffset`.
- **Hall Session** (`core/sessionPlan.ts`): slot 1 = stalest drill for the weakest skill, slot 2 = second-weakest, slot 3 = stalest drill overall (Bank included). Tied skills rotate by least recently practiced. The planner takes no date, so the plan only changes when a session finishes. An open session keeps its plan (stored in `meta.active_hall`).
- **Table days** (`core/weekly.ts`): distinct local dates with a finished session (`table_days` view). Flame lights at 2 this ISO week and ignites once per week. "Weeks in a row" counts back from this week, or last week if this one is still empty, so it never reads as a reset.
- **Re-test** (`core/retest.ts`): locked until 2 hall sessions finish after the latest rating; an unfinished test can always be resumed.
