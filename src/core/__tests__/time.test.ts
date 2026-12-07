import { isoWeek, localDay } from '../time';

const SHANGHAI = 480;

describe('time', () => {
  it('uses the local day, not UTC', () => {
    // 2026-12-07T20:00Z is already Dec 8 in Shanghai
    expect(localDay(Date.UTC(2026, 11, 7, 20), SHANGHAI)).toBe('2026-12-08');
    expect(localDay(Date.UTC(2026, 11, 7, 20), 0)).toBe('2026-12-07');
  });

  it('handles ISO week-year boundaries', () => {
    expect(isoWeek(Date.UTC(2026, 11, 31, 12), 0)).toBe('2026-W53');
    expect(isoWeek(Date.UTC(2027, 0, 3, 12), 0)).toBe('2026-W53'); // Sunday
    expect(isoWeek(Date.UTC(2027, 0, 4, 12), 0)).toBe('2027-W01'); // Monday
    expect(isoWeek(Date.UTC(2024, 11, 30, 12), 0)).toBe('2025-W01');
  });
});
