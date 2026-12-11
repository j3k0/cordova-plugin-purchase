/**
 * React bindings. Compatible with React >= 17 (no useSyncExternalStore).
 */
import { useEffect, useState } from 'react';
import { PurchaseUI, PurchaseUIController } from './core.js';
import type { PurchaseUISnapshot } from './types.js';

/** Current purchase state; re-renders on every change. */
export function usePurchaseUI(controller: PurchaseUIController = PurchaseUI): PurchaseUISnapshot {
  const [snapshot, setSnapshot] = useState(() => controller.getSnapshot());
  useEffect(() => {
    setSnapshot(controller.getSnapshot()); // catch changes between render and effect
    return controller.on('change', setSnapshot);
  }, [controller]);
  return snapshot;
}

/** true when an owned subscription unlocks the entitlement. */
export function useEntitlement(entitlement: string, controller: PurchaseUIController = PurchaseUI): boolean {
  return usePurchaseUI(controller).entitlements.includes(entitlement);
}
