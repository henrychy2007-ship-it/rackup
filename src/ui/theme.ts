import type { TierId } from '@/core/types';

export const colors = {
  bg: '#0E1013',
  card: '#171A1F',
  border: '#262B33',
  felt: '#22C55E',
  feltPressed: '#16A34A',
  onFelt: '#06210F',
  text: '#F3F4F6',
  muted: '#9CA3AF',
  dim: '#4B5563',
  warn: '#F59E0B',
  out: '#2A1A1C',
  outText: '#FCA5A5',
} as const;

export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;
export const radius = { md: 14, lg: 20 } as const;

export const type = {
  body: 16,
  label: 18,
  title: 24,
  hero: 64,
} as const;

/** Light, base, dark stops for each metallic tier mark. */
export const tierMetal: Record<TierId, readonly [string, string, string]> = {
  bronze: ['#F0B98A', '#B87333', '#6E3F17'],
  silver: ['#F5F7FA', '#B8C0CC', '#6B7280'],
  gold: ['#FFF1A8', '#E5B53A', '#8A6412'],
  platinum: ['#E9FBFB', '#9FD8D6', '#4E8B89'],
  diamond: ['#E0F2FF', '#7CC4FA', '#2563EB'],
  master: ['#F5E1FF', '#C084FC', '#6D28D9'],
};

export const tabular = { fontVariant: ['tabular-nums'] as ['tabular-nums'] };
