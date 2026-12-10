import { tierRank } from './tiers';
import type { TierId } from './types';

// What levels and ranks actually give you: harder drill packs, table cloths and card titles.

export interface PackGate {
  tier: TierId;
  /** Unlocks at this level... */
  level: number;
  /** ...or once you have been rated at this tier or higher. */
  rank: TierId | null;
}

export const PACK_GATES: readonly PackGate[] = [
  { tier: 'bronze', level: 1, rank: null },
  { tier: 'silver', level: 1, rank: null },
  { tier: 'gold', level: 3, rank: 'silver' },
  { tier: 'platinum', level: 6, rank: 'gold' },
  { tier: 'diamond', level: 10, rank: 'platinum' },
  { tier: 'master', level: 15, rank: 'diamond' },
];

export function packUnlocked(tier: TierId, level: number, bestTier: TierId | null): boolean {
  const g = PACK_GATES.find((p) => p.tier === tier)!;
  return level >= g.level || openByRank(g, bestTier);
}

export interface ClothReward {
  id: string;
  name: string;
  level: number;
  light: string;
  mid: string;
  dark: string;
}

export const CLOTHS: readonly ClothReward[] = [
  { id: 'green', name: 'Club green', level: 1, light: '#23885A', mid: '#1A6A45', dark: '#11492F' },
  { id: 'blue', name: 'Tour blue', level: 3, light: '#2F6FB8', mid: '#245A99', dark: '#173C69' },
  { id: 'red', name: 'Burgundy', level: 6, light: '#9B2D3A', mid: '#7D2230', dark: '#521620' },
  { id: 'grey', name: 'Charcoal', level: 10, light: '#4B5563', mid: '#374151', dark: '#1F2937' },
  { id: 'purple', name: 'Royal purple', level: 15, light: '#6D3FB5', mid: '#57309A', dark: '#381E66' },
  { id: 'black', name: 'Midnight', level: 20, light: '#2A2D33', mid: '#1B1D21', dark: '#0C0D0F' },
];

export interface TitleReward {
  id: string;
  name: string;
  level: number;
}

export const TITLES: readonly TitleReward[] = [
  { id: 'rookie', name: 'Rookie', level: 1 },
  { id: 'regular', name: 'Hall Regular', level: 4 },
  { id: 'shotmaker', name: 'Shot Maker', level: 8 },
  { id: 'position', name: 'Position Player', level: 12 },
  { id: 'runout', name: 'Run-out Artist', level: 18 },
  { id: 'boss', name: 'Table Boss', level: 25 },
];

export type Reward =
  | { kind: 'pack'; tier: TierId; level: number }
  | { kind: 'cloth'; item: ClothReward; level: number }
  | { kind: 'title'; item: TitleReward; level: number };

/** Highest tier across every rating, since packs opened by rank stay open. */
export const bestTierOf = (tiers: readonly TierId[]): TierId | null =>
  tiers.reduce<TierId | null>((m, t) => (m === null || tierRank(t) > tierRank(m) ? t : m), null);

const openByRank = (g: PackGate, bestTier: TierId | null) =>
  g.rank !== null && bestTier !== null && tierRank(bestTier) >= tierRank(g.rank);

/** Everything that unlocks by level, in order. Packs your rank already opened are left out. */
export function levelRewards(bestTier: TierId | null = null): Reward[] {
  const out: Reward[] = [
    ...PACK_GATES.filter((g) => g.level > 1 && !openByRank(g, bestTier)).map((g) => ({ kind: 'pack' as const, tier: g.tier, level: g.level })),
    ...CLOTHS.filter((c) => c.level > 1).map((c) => ({ kind: 'cloth' as const, item: c, level: c.level })),
    ...TITLES.filter((t) => t.level > 1).map((t) => ({ kind: 'title' as const, item: t, level: t.level })),
  ];
  return out.sort((a, b) => a.level - b.level);
}

/** Rewards that unlock on reaching a level in (from, to]. */
export function rewardsBetween(from: number, to: number, bestTier: TierId | null = null): Reward[] {
  return levelRewards(bestTier).filter((r) => r.level > from && r.level <= to);
}

export function nextReward(level: number, bestTier: TierId | null = null): Reward | null {
  return levelRewards(bestTier).find((r) => r.level > level) ?? null;
}

export function rewardLabel(r: Reward, tierLabel: (t: TierId) => string): string {
  if (r.kind === 'pack') return `${tierLabel(r.tier)} drill pack`;
  if (r.kind === 'cloth') return `${r.item.name} cloth`;
  return `"${r.item.name}" title`;
}
