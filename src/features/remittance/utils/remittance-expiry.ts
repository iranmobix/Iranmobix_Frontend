export function isRemittanceExpired(expireTime: string | null | undefined, now = Date.now()) {
  return Boolean(expireTime && now >= Date.parse(expireTime));
}

export class RemittanceExpiredError extends Error {
  constructor() {
    super("مهلت پرداخت این حواله به پایان رسیده است. لطفاً درخواست جدید ثبت کنید.");
    this.name = "RemittanceExpiredError";
  }
}

export function assertRemittanceNotExpired(expireTime?: string | null) {
  if (isRemittanceExpired(expireTime)) throw new RemittanceExpiredError();
}

// Recheck on tab wake-up as browsers can suspend timers in background tabs.
export function watchRemittanceExpiry(expireTime: string | null | undefined, notify: () => void) {
  if (!expireTime) return () => {};
  let timer: ReturnType<typeof setTimeout>;
  const check = () => {
    clearTimeout(timer);
    notify();
    const remaining = Date.parse(expireTime) - Date.now();
    if (remaining > 0) timer = setTimeout(check, Math.min(remaining, 2_147_483_647));
  };
  check();
  window.addEventListener("focus", check);
  document.addEventListener("visibilitychange", check);
  return () => {
    clearTimeout(timer);
    window.removeEventListener("focus", check);
    document.removeEventListener("visibilitychange", check);
  };
}
