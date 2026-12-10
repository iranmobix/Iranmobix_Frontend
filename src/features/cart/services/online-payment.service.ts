import { z } from "zod";
import { onlinePaymentApi } from "../api/online-payment.api";
import { onlineStartSchema, onlineStartResponseSchema, onlineCallbackSchema, onlineFinalizeSchema } from "../schemas/online-payment.schema";
import { tokenStorage } from "@/features/auth/utils/token-storage";
import type { OnlinePaymentSession } from "../types/domain/online-payment.types";
import type { CheckoutSubmitInput } from "./checkout-submit.service";

export async function startOnlinePayment(input: CheckoutSubmitInput): Promise<OnlinePaymentSession> {
  const payload = onlineStartSchema.parse(input);
  const response = onlineStartResponseSchema.parse(await onlinePaymentApi.start(payload));
  const detail = response.online_payment;
  if ((detail.order_id && response.order && detail.order_id !== response.order.id) ||
      (detail.payment_id && detail.payment_id !== response.payment.id) ||
      (response.order?.tracking_code && response.order.tracking_code !== payload.tracking_code))
    throw new Error("اطلاعات درگاه با سفارش یا پرداخت فعلی یکسان نیست.");
  if (!detail.already_paid && !detail.redirect?.url)
    throw new Error("لینک انتقال به درگاه دریافت نشد؛ وضعیت سفارش را بررسی کنید.");
  return {
    orderId: response.order?.id ?? detail.order_id ?? null,
    paymentId: response.payment.id,
    alreadyPaid: detail.already_paid ?? false,
    redirect: detail.redirect ?? null,
  };
}

export async function finalizeOnlinePayment(paymentId: number, expectedSessionId?: string) {
  z.number().int().positive().parse(paymentId);
  const checkSession = () => {
    if (expectedSessionId && tokenStorage.getSessionId() !== expectedSessionId)
      throw new Error("نشست کاربری تغییر کرده است؛ دوباره وارد حساب صاحب سفارش شوید.");
  };
  checkSession();
  const verification = onlineCallbackSchema.parse(await onlinePaymentApi.callback(paymentId));
  if (verification.payment_id && verification.payment_id !== paymentId)
    throw new Error("پاسخ پرداخت با شناسه درخواست یکسان نیست.");
  if (!verification.success || verification.status !== "paid")
    throw new Error(verification.message || "پرداخت هنوز تأیید نشده است؛ نتیجه را دوباره بررسی کنید.");
  checkSession();
  const response = onlineFinalizeSchema.parse(await onlinePaymentApi.finalize(paymentId));
  if (response.payment_id !== paymentId ||
      (verification.order_id && verification.order_id !== response.order_id))
    throw new Error("پاسخ ثبت نهایی با پرداخت فعلی یکسان نیست.");
  if (!response.success || response.status !== "finalized")
    throw new Error(response.message || "ثبت نهایی سفارش انجام نشد؛ دوباره وضعیت را بررسی کنید.");
  checkSession();
  return response;
}
