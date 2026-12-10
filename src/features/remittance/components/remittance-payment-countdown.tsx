"use client";

import { useCallback, useSyncExternalStore } from "react";

export default function RemittancePaymentCountdown({ expireTime }: { expireTime?: string | null }) {
  const snapshot = useCallback(() => expireTime
    ? Math.max(0, Math.ceil((Date.parse(expireTime) - Date.now()) / 1000))
    : null, [expireTime]);
  const subscribe = useCallback((notify: () => void) => {
    if (!expireTime) return () => {};
    const timer = setInterval(notify, 1000);
    window.addEventListener("focus", notify);
    document.addEventListener("visibilitychange", notify);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", notify);
      document.removeEventListener("visibilitychange", notify);
    };
  }, [expireTime]);
  const remaining = useSyncExternalStore(subscribe, snapshot, () => null);
  if (remaining === null) return null;
  const time = [
    Math.floor(remaining / 3600),
    Math.floor(remaining / 60) % 60,
    remaining % 60,
  ].map(value => value.toLocaleString("fa-IR", {minimumIntegerDigits: 2, useGrouping: false})).join(":");

  return <p className="mt-2 flex items-center justify-center gap-2 text-mobile-caption text-secondary-600 lg:text-desktop-caption">
    <span>مهلت پرداخت:</span>
    <span role="timer" aria-live="off" className="tabular-nums"><bdi dir="ltr">{time}</bdi></span>
  </p>;
}
