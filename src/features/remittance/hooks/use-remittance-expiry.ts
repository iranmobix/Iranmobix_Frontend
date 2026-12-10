"use client";

import { useCallback, useSyncExternalStore } from "react";
import { isRemittanceExpired, watchRemittanceExpiry } from "../utils/remittance-expiry";

export function useRemittanceExpiry(expireTime?: string | null) {
  const subscribe = useCallback((notify: () => void) => watchRemittanceExpiry(expireTime, notify), [expireTime]);
  const snapshot = useCallback(() => isRemittanceExpired(expireTime), [expireTime]);
  return useSyncExternalStore(subscribe, snapshot, () => false);
}
