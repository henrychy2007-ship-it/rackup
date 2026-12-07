import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import Purchases, { PACKAGE_TYPE, type CustomerInfo, type PurchasesPackage } from 'react-native-purchases';

import { ENTITLEMENT_STATES, stateFromStore, type EntitlementState } from '@/core/entitlements';
import { getMeta, setMeta } from '@/db/meta';
import { track } from '@/features/analytics/track';

import { PRO_ENTITLEMENT, REVENUECAT_API_KEY, type PlanId } from './config';

export type PurchaseOutcome = 'purchased' | 'cancelled';

interface EntitlementValue {
  state: EntitlementState;
  loading: boolean;
  /** True when a dev override is in effect (dev builds only). */
  overridden: boolean;
  storeAvailable: boolean;
  packages: Partial<Record<PlanId, PurchasesPackage>>;
  refresh: () => Promise<void>;
  purchase: (plan: PlanId) => Promise<PurchaseOutcome>;
  restore: () => Promise<EntitlementState>;
}

const Ctx = createContext<EntitlementValue | null>(null);

const fromInfo = (info: CustomerInfo) =>
  stateFromStore({
    active: info.entitlements.active[PRO_ENTITLEMENT] ?? null,
    everHad: PRO_ENTITLEMENT in info.entitlements.all,
  });

const PLAN_BY_TYPE: Partial<Record<PACKAGE_TYPE, PlanId>> = {
  [PACKAGE_TYPE.ANNUAL]: 'annual',
  [PACKAGE_TYPE.MONTHLY]: 'monthly',
  [PACKAGE_TYPE.LIFETIME]: 'lifetime',
};

let configured = false;

/**
 * The only place that talks to RevenueCat. Screens read `state` and never touch the SDK, so a
 * dev build can force any state (meta.dev_entitlement) without a store account.
 */
export function EntitlementProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [storeState, setStoreState] = useState<EntitlementState>('free');
  const [override, setOverride] = useState<EntitlementState | null>(null);
  const [loading, setLoading] = useState(true);
  const [packages, setPackages] = useState<EntitlementValue['packages']>({});
  const storeAvailable = Boolean(REVENUECAT_API_KEY);

  const readOverride = useCallback(async () => {
    if (!__DEV__) return null;
    const v = await getMeta(db, 'dev_entitlement');
    return ENTITLEMENT_STATES.includes(v as EntitlementState) ? (v as EntitlementState) : null;
  }, [db]);

  const refresh = useCallback(async () => {
    setOverride(await readOverride());
    if (!configured) return;
    try {
      setStoreState(fromInfo(await Purchases.getCustomerInfo()));
    } catch {
      // Offline: keep the last known state; RevenueCat caches CustomerInfo itself.
    }
  }, [readOverride]);

  useEffect(() => {
    const onUpdate = (info: CustomerInfo) => setStoreState(fromInfo(info));
    (async () => {
      if (storeAvailable && !configured) {
        Purchases.configure({ apiKey: REVENUECAT_API_KEY! });
        configured = true;
      }
      if (configured) {
        Purchases.addCustomerInfoUpdateListener(onUpdate);
        try {
          const offerings = await Purchases.getOfferings();
          const next: EntitlementValue['packages'] = {};
          for (const p of offerings.current?.availablePackages ?? []) {
            const plan = PLAN_BY_TYPE[p.packageType];
            if (plan) next[plan] = p;
          }
          setPackages(next);
        } catch {
          // No offerings yet (products not set up / offline): the paywall shows fallback prices.
        }
      }
      await refresh();
      setLoading(false);
    })();
    return () => {
      if (configured) Purchases.removeCustomerInfoUpdateListener(onUpdate);
    };
  }, [refresh, storeAvailable]);

  const purchase = useCallback(async (plan: PlanId): Promise<PurchaseOutcome> => {
    const pkg = packages[plan];
    if (!configured || !pkg) {
      // Expo Go / no store keys: a dev build simulates the purchase so the Pro flow can be tried.
      if (!__DEV__) throw new Error('Purchases are not available in this build yet.');
      const simulated: EntitlementState = plan === 'lifetime' ? 'subscribed' : 'trial-active';
      await setMeta(db, 'dev_entitlement', simulated);
      setOverride(simulated);
      return 'purchased';
    }
    try {
      const { customerInfo, productIdentifier } = await Purchases.purchasePackage(pkg);
      const next = fromInfo(customerInfo);
      setStoreState(next);
      if (next === 'trial-active') track('trial_started', {});
      else track('purchase_completed', { product_id: productIdentifier });
      return 'purchased';
    } catch (e) {
      if ((e as { userCancelled?: boolean }).userCancelled) return 'cancelled';
      throw e;
    }
  }, [packages, db]);

  const restore = useCallback(async () => {
    if (!configured) throw new Error('Purchases are not available in this build yet.');
    const next = fromInfo(await Purchases.restorePurchases());
    setStoreState(next);
    return next;
  }, []);

  const value = useMemo<EntitlementValue>(
    () => ({
      state: override ?? storeState,
      loading,
      overridden: override !== null,
      storeAvailable,
      packages,
      refresh,
      purchase,
      restore,
    }),
    [override, storeState, loading, storeAvailable, packages, refresh, purchase, restore],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useEntitlement(): EntitlementValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useEntitlement must be used inside EntitlementProvider');
  return v;
}
