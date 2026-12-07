import { validateLibrary, type Drill } from '@/core/drills';
import type { DrillTag } from '@/core/sessionPlan';
import { tierRank } from '@/core/tiers';
import type { TierId } from '@/core/types';

import raw from './drills.v1.json';

/** Validated at module load so a bad edit to the JSON fails loudly in dev and in tests. */
export const DRILL_LIBRARY = validateLibrary(raw);
export const DRILLS: readonly Drill[] = DRILL_LIBRARY.drills;
export const DRILL_CONTENT_VERSION = DRILL_LIBRARY.version;

const BY_ID = new Map(DRILLS.map((d) => [d.id, d]));
export const drillById = (id: string): Drill | undefined => BY_ID.get(id);

export const TAG_LABELS: Record<DrillTag, string> = {
  potting: 'Potting',
  speed: 'Speed',
  cueBall: 'Cue ball',
  bank: 'Bank',
};
export const TAG_ORDER: readonly DrillTag[] = ['potting', 'speed', 'cueBall', 'bank'];

export const NOT_RATED_COPY = 'Not part of your rating';

/** 'POTTING — DRILL 02' */
export const drillBadge = (d: Drill) => `${TAG_LABELS[d.tag].toUpperCase()} — DRILL ${String(d.number).padStart(2, '0')}`;

/** Drills a player at `tier` gets in adaptive sessions: their band and one above. */
export const drillsForRank = (tier: TierId): readonly Drill[] => DRILLS.filter((d) => tierRank(d.tier) <= tierRank(tier) + 1);
