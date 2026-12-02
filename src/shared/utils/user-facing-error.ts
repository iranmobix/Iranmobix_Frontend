const text = (value: unknown): string | undefined => {
  if (typeof value !== "string") return undefined;
  const message = value.trim();
  return message && message.length <= 500 && /[\u0600-\u06ff]/.test(message)
    && !/traceback|stack trace|sql|<[^>]+>|از بک|بک‌اند|\bAPI\b/i.test(message)
    ? message : undefined;
};

export function getUserFacingError(error: unknown, fallback = "در حال حاضر انجام این کار ممکن نیست. لطفاً کمی بعد دوباره تلاش کنید."): string {
  if (!error || typeof error !== "object") return fallback;
  const issue = error as { name?: string; code?: string; message?: unknown; response?: { status?: number; data?: unknown } };
  const status = issue.response?.status;
  if (status && status >= 500) return "این سرویس موقتاً در دسترس نیست. لطفاً کمی بعد دوباره تلاش کنید.";
  if (status === 401) return "برای ادامه، لطفاً دوباره وارد حساب کاربری شوید.";
  if (status === 403) return "دسترسی به این بخش برای حساب شما امکان‌پذیر نیست.";
  if (status === 429) return "تعداد درخواست‌ها زیاد شده است. لطفاً کمی صبر کنید و دوباره تلاش کنید.";
  if (issue.code === "ECONNABORTED" || issue.code === "ETIMEDOUT") return "پاسخ‌گویی بیشتر از معمول طول کشید. لطفاً دوباره تلاش کنید.";
  if (issue.code === "ERR_NETWORK") return "ارتباط برقرار نشد. اتصال اینترنت را بررسی کنید و دوباره تلاش کنید.";
  const body = issue.response?.data;
  if (body && typeof body === "object") {
    const data = body as Record<string, unknown>;
    const apiError = data.error && typeof data.error === "object" ? data.error as Record<string, unknown> : {};
    const message = text(apiError.message) || text(data.detail) || text(data.message);
    if (message) return message;
    const fields = apiError.fields;
    if (fields && typeof fields === "object") {
      for (const value of Object.values(fields)) {
        const message = (Array.isArray(value) ? value : [value]).map(text).find(Boolean);
        if (message) return message;
      }
    }
  }
  return issue.name === "ZodError" ? fallback : text(issue.message) || fallback;
}
