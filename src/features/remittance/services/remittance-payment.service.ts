import { assertRemittanceNotExpired, isRemittanceExpired } from "../utils/remittance-expiry";
import { remittanceApi } from "../api/remittance.api";
import { tokenStorage } from "@/features/auth/utils/token-storage";
import { trackingCodeSchema, validateReceiptFile } from "../schemas/remittance-payment.schema";
import type { CardReceiptDraft, RemittancePayment, RemittanceReceiptBundle } from "../schemas/remittance-payment.schema";

export function createReceiptDrafts(payment: RemittancePayment, bundle: RemittanceReceiptBundle): CardReceiptDraft[] {
  const validCodes = new Set(payment.card.map(card => card.payment_card_code));
  const groups = [...bundle.receipt, ...bundle.text];
  if (groups.some(group => !validCodes.has(group.payment_card_code))) {
    throw new Error("اطلاعات کارت‌ها تغییر کرده است. برای بررسی حواله با کارشناس تماس بگیرید.");
  }
  return payment.card.map(card => ({
    cardCode: card.payment_card_code,
    attachments: bundle.receipt.filter(group => group.payment_card_code === card.payment_card_code)
      .flatMap(group => group.files.map(url => ({ kind: "existing" as const, url }))),
    messages: bundle.text.filter(group => group.payment_card_code === card.payment_card_code)
      .flatMap(group => group.messages),
  }));
}

export async function loadRemittancePayment(trackingCode: string, signal?: AbortSignal) {
  trackingCodeSchema.parse(trackingCode);
  const payment = await remittanceApi.getPayment(trackingCode, signal);
  if (isRemittanceExpired(payment.expire_time)) return { payment, drafts: [] };
  const bundle = await remittanceApi.getCustomerReceipts(trackingCode, signal);
  if (bundle.tracking_code !== trackingCode) throw new Error("اطلاعات رسید با حواله انتخاب‌شده مطابقت ندارد.");
  return { payment, drafts: createReceiptDrafts(payment, bundle) };
}

export function validateCardReceipts(drafts: CardReceiptDraft[]): Record<string, string> {
  return Object.fromEntries(drafts.flatMap(draft => {
    const messages = draft.messages.map(text => text.trim()).filter(Boolean);
    const fileError = draft.attachments.flatMap(attachment =>
      attachment.kind === "new" ? [validateReceiptFile(attachment.file)].filter(Boolean) : []);
    const error = fileError[0] ?? (messages.some(text => text.length > 20000)
      ? "هر متن رسید حداکثر ۲۰٬۰۰۰ کاراکتر است."
      : !messages.length && !draft.attachments.length ? "برای این کارت، حداقل یک فایل یا متن رسید وارد کنید." : null);
    return error ? [[draft.cardCode, error]] : [];
  }));
}

export async function submitRemittanceReceipts(trackingCode: string, drafts: CardReceiptDraft[], sessionId: string, expireTime?: string | null) {
  assertRemittanceNotExpired(expireTime);
  trackingCodeSchema.parse(trackingCode);
  if (!drafts.length || new Set(drafts.map(draft => draft.cardCode)).size !== drafts.length)
    throw new Error("اطلاعات کارت‌های پرداخت معتبر نیست.");
  const errors = validateCardReceipts(drafts);
  if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
  const body = new FormData();
  body.append("tracking_code", trackingCode);
  let fileIndex = 0;
  let textIndex = 0;
  for (const draft of drafts) {
    if (draft.attachments.length) {
      body.append(`receipt[${fileIndex}][payment_card_code]`, draft.cardCode);
      const files = await Promise.all(draft.attachments.map(async (attachment, index) => {
        if (attachment.kind === "new") return attachment.file;
        const blob = await remittanceApi.downloadReceipt(attachment.url);
        const extension = ({ "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as Record<string, string>)[blob.type] ?? "bin";
        return new File([blob], `receipt-${index + 1}.${extension}`, { type: blob.type });
      }));
      files.forEach((file, index) => body.append(`receipt[${fileIndex}][files][${index}]`, file));
      fileIndex++;
    }
    const messages = draft.messages.map(text => text.trim()).filter(Boolean);
    if (messages.length) {
      body.append(`text[${textIndex}][payment_card_code]`, draft.cardCode);
      messages.forEach((message, index) => body.append(`text[${textIndex}][messages][${index}]`, message));
      textIndex++;
    }
  }
  if (!sessionId || tokenStorage.getSessionId() !== sessionId) {
    throw new Error("حساب کاربری تغییر کرده است. دوباره وارد حواله شوید.");
  }
  assertRemittanceNotExpired(expireTime);
  return remittanceApi.submitReceipts(body);
}
