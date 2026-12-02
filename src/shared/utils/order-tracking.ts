export type OrderTrackingNotice = "wallet" | "receipt" | "online";
export function isOrderTrackingNotice(value: unknown): value is OrderTrackingNotice {
  return typeof value === "string" && ["wallet", "receipt", "online"].includes(value);
}
export function orderTrackingPath(trackingCode: string, notice?: OrderTrackingNotice) {
  const params = new URLSearchParams({ section: "orders", order_code: trackingCode });
  if (notice) params.set("payment_result", notice);
  return "/panel?" + params.toString();
}
