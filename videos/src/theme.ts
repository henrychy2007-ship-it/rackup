/** Mirrors src/ui/theme.ts in the app so videos and app read as one brand. */
export const c = {
  bg: '#0E1013',
  bgDeep: '#07080A',
  card: '#171A1F',
  border: '#262B33',
  felt: '#22C55E',
  text: '#F3F4F6',
  muted: '#9CA3AF',
  dim: '#4B5563',
  gold: '#FACC15',
  bad: '#F43F5E',
  good: '#22C55E',
  cloth: '#1B5E3F',
  clothLight: '#1F7A50',
  clothDark: '#0B2E1E',
  rail: '#0A0B0C',
  railEdge: '#1A1C1F',
  cushion: '#14492F',
  sight: '#D9D3C3',
  cuePath: '#F3F4F6',
  objectPath: '#FACC15',
} as const;

export const tierMetal = {
  bronze: ['#F0B98A', '#B87333', '#6E3F17'],
  silver: ['#F5F7FA', '#B8C0CC', '#6B7280'],
  gold: ['#FFF1A8', '#E5B53A', '#8A6412'],
  platinum: ['#E9FBFB', '#9FD8D6', '#4E8B89'],
  diamond: ['#E0F2FF', '#7CC4FA', '#2563EB'],
  master: ['#F5E1FF', '#C084FC', '#6D28D9'],
} as const;
export type Tier = keyof typeof tierMetal;

export const font = {
  display: 'Anton, Impact, sans-serif',
  body: 'Inter, system-ui, sans-serif',
};

export const FPS = 30;
export const W = 1080;
export const H = 1920;
