// Free vs Pro rules. Pure: the entitlement service decides the state, this decides what it opens.

export type EntitlementState = 'free' | 'trial-active' | 'trial-expired' | 'subscribed';

export const ENTITLEMENT_STATES: readonly EntitlementState[] = ['free', 'trial-active', 'trial-expired', 'subscribed'];

export type ProFeature = 'hall_session' | 'library_drill' | 'retest';

export const hasPro = (s: EntitlementState) => s === 'trial-active' || s === 'subscribed';

/**
 * Always free: the first rating test, the rating card, history, and the 3 test-layout drills.
 * Pro (trial or paid): hall sessions, the 5 non-test drills, and re-tests.
 */
export function canUse(feature: ProFeature, state: EntitlementState): boolean {
  void feature; // every gated feature currently needs Pro; kept per-feature for future tiers
  return hasPro(state);
}

export function canOpenDrill(drill: { testLayout: boolean }, state: EntitlementState): boolean {
  return drill.testLayout || canUse('library_drill', state);
}

/** Minimal view of RevenueCat's entitlement info, so mapping stays testable without the SDK. */
export interface ProEntitlementInfo {
  /** `entitlements.active.pro`, if present. */
  active: { periodType: 'NORMAL' | 'INTRO' | 'TRIAL' | 'PREPAID' } | null;
  /** True if `entitlements.all.pro` exists (the user had it at some point). */
  everHad: boolean;
}

export function stateFromStore(info: ProEntitlementInfo): EntitlementState {
  if (info.active) return info.active.periodType === 'TRIAL' ? 'trial-active' : 'subscribed';
  return info.everHad ? 'trial-expired' : 'free';
}
