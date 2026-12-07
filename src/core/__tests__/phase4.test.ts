import { ANALYTICS_EVENTS, umamiPayload } from '../analytics';
import { canOpenDrill, canUse, stateFromStore } from '../entitlements';

describe('entitlements', () => {
  it('maps store info to the four states', () => {
    expect(stateFromStore({ active: null, everHad: false })).toBe('free');
    expect(stateFromStore({ active: { periodType: 'TRIAL' }, everHad: true })).toBe('trial-active');
    expect(stateFromStore({ active: { periodType: 'NORMAL' }, everHad: true })).toBe('subscribed');
    expect(stateFromStore({ active: null, everHad: true })).toBe('trial-expired');
  });

  it('gates sessions, non-test drills and re-tests behind Pro', () => {
    for (const f of ['hall_session', 'library_drill', 'retest'] as const) {
      expect(canUse(f, 'free')).toBe(false);
      expect(canUse(f, 'trial-expired')).toBe(false);
      expect(canUse(f, 'trial-active')).toBe(true);
      expect(canUse(f, 'subscribed')).toBe(true);
    }
  });

  it('test-layout drills stay readable without Pro', () => {
    expect(canOpenDrill({ testLayout: true }, 'trial-expired')).toBe(true);
    expect(canOpenDrill({ testLayout: false }, 'trial-expired')).toBe(false);
    expect(canOpenDrill({ testLayout: false }, 'trial-active')).toBe(true);
  });
});

describe('analytics', () => {
  it('has exactly the 5 approved events', () => {
    expect(ANALYTICS_EVENTS).toEqual(['test_completed', 'card_shared', 'session_completed', 'trial_started', 'purchase_completed']);
  });

  it('builds an id-free Umami payload', () => {
    const p = umamiPayload('site', 'card_shared', { tier: 'gold' }, 'en-US');
    expect(p).toEqual({
      type: 'event',
      payload: { website: 'site', hostname: 'app.rackup', url: '/app', language: 'en-US', name: 'card_shared', data: { tier: 'gold' } },
    });
    expect(umamiPayload('site', 'session_completed', {}, 'en').payload).not.toHaveProperty('data');
  });
});
