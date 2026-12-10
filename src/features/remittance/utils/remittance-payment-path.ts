import type { RemittanceProfile } from "../schemas/remittance-profile.schema";

export function remittancePaymentPath(code: string) {
  return "/remittance/payment/" + encodeURIComponent(code);
}

export function canOpenRemittancePayment(item: RemittanceProfile) {
  return ["awaiting_payment", "pending_payment", "payment_pending"].includes(item.status.code)
    || item.status.title.replace(/\s+/g, " ").trim() === "در انتظار پرداخت";
}
