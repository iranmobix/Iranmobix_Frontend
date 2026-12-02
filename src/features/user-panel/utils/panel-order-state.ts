import type { PanelOrder } from "../types/panel-order.types";

export const orderPaymentLabels: Record<string, string> = {
  unpaid: "پرداخت نشده",
  pending: "در حال بررسی پرداخت",
  awaiting_verification: "رسید در انتظار تأیید",
  paid: "پرداخت تأیید شده",
  failed: "پرداخت ناموفق",
  cancelled: "تراکنش لغو شده",
  canceled: "تراکنش لغو شده",
  refunded: "وجه بازگردانده شده",
};

export const orderReviewLabels: Record<string, string> = {
  pending_review: "در انتظار بررسی کارشناس",
  approved: "قیمت تأیید شده",
  rejected: "تأیید نشده",
  needs_revision: "نیازمند اصلاح",
};

export const MISSING_ORDER_VALUE = "در دسترس نیست";

export type OrderModalKind = "details" | "expert" | "timeline";

type OrderStatusInteraction =
  | { kind: "text"; label: string }
  | { kind: "expert" | "timeline"; label: string }
  | { kind: "payment"; label: string; href: string };

export function orderPhoneHref(value?: string | null) {
  const number = value?.trim().replace(/^tel:/, "");
  return number && /^\+?[0-9]{7,15}$/.test(number) ? "tel:" + number : null;
}

function expiryTime(order: PanelOrder) {
  return order.paymentWindow?.expiresAt
    ? Date.parse(order.paymentWindow.expiresAt)
    : NaN;
}

export function getOrderStatusInteraction(
  order: PanelOrder,
  now: number | null,
): OrderStatusInteraction {
  const {
    statusLabel: label,
    statusCode,
    paymentStatus,
    reviewStatus,
    paymentWindow,
    nextAction,
  } = order;
  const text = { kind: "text", label } as const;
  const canceled =
    order.tab === "canceled" ||
    statusCode === "canceled" ||
    statusCode === "cancelled";
  const waitingForExpert =
    statusCode === "pending_review" ||
    ["pending_review", "needs_revision", "rejected"].includes(
      reviewStatus ?? "",
    );

  if (paymentStatus === "paid") {
    const finalizing =
      statusCode === "finalizing" || nextAction?.code === "finalize_order";
    const tracking =
      order.tab === "delivered" ||
      nextAction?.code === "track_order" ||
      Boolean(
        statusCode &&
        !["awaiting_payment", "payment_pending"].includes(statusCode),
      );
    return !canceled && !waitingForExpert && !finalizing && tracking
      ? { kind: "timeline", label }
      : text;
  }

  if (waitingForExpert) return text;

  const expires = expiryTime(order);
  const expiredByTime =
    reviewStatus === "approved" &&
    paymentWindow?.status === "approved" &&
    paymentStatus === "unpaid" &&
    now !== null &&
    Number.isFinite(expires) &&
    expires <= now;
  const expired =
    statusCode === "payment_expired" ||
    paymentWindow?.status === "expired" ||
    expiredByTime;
  const failed = statusCode === "payment_failed" || paymentStatus === "failed";
  const transactionCanceled =
    paymentStatus === "cancelled" || paymentStatus === "canceled";
  if (expired) return { kind: "expert", label: "مهلت پرداخت پایان یافته" };
  if (failed) return { kind: "expert", label: "پرداخت ناموفق" };
  if (transactionCanceled) return { kind: "expert", label: "تراکنش لغو شده" };

  if (
    canceled ||
    order.code === MISSING_ORDER_VALUE ||
    !order.code ||
    paymentStatus !== "unpaid" ||
    reviewStatus !== "approved" ||
    paymentWindow?.status !== "approved" ||
    !paymentWindow.canContinue ||
    (paymentWindow.remainingSeconds ?? 0) <= 0 ||
    now === null ||
    !Number.isFinite(expires) ||
    expires <= now ||
    nextAction?.code !== "continue_payment" ||
    !nextAction.enabled
  )
    return text;

  const href = "/cart/" + encodeURIComponent(order.code);
  return nextAction.url === href ? { kind: "payment", label, href } : text;
}

export function getOrderRemainingSeconds(
  order: PanelOrder,
  now: number | null,
) {
  if (order.paymentWindow?.status !== "approved" || now === null) return null;
  const expires = expiryTime(order);
  return Number.isFinite(expires)
    ? Math.max(0, Math.ceil((expires - now) / 1000))
    : null;
}
