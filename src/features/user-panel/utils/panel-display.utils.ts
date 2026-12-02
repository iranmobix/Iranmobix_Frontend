export function formatPanelMoney(value: string, currency: string): string {
  if (!/^\d+(\.\d+)?$/.test(value)) return "—";
  const [integer, fraction] = value.split(".");
  const amount =
    BigInt(integer).toLocaleString("fa-IR") +
    (fraction
      ? "٫" + fraction.replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)])
      : "");
  const unit =
    (currency === "IRT" || currency === "TOMAN") ? "تومان" : currency === "IRR" ? "ریال" : currency;
  return amount + (unit ? " " + unit : "");
}
export function formatPanelDate(value: string, long = false): string {
  // Display a backend Jalali date directly; Date would interpret its year as Gregorian.
  if (/^1[2345]\d{2}\/\d{1,2}\/\d{1,2}$/.test(value))
    return value.replace(/\d/g, digit => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "—";
  return date.toLocaleDateString("fa-IR", {
    day: "numeric",
    month: long ? "long" : "numeric",
    year: "numeric",
    timeZone: "Asia/Tehran",
  });
}
