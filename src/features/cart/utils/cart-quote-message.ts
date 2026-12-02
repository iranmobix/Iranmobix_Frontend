import type { CartPaymentDetails } from "../types/domain/cart.types";

export function getCartQuoteMessage(payment: CartPaymentDetails | undefined, message?: string | null): string | null {
  return payment && payment.internationalTransitToman === null && payment.iranTotalToman === null
    ? message?.trim() || null : null;
}
