import { z } from "zod";

export const trackingCodeSchema = z.string().trim().min(1).max(32);
const codeSchema = z.string().trim().min(1).max(32);
export const remittancePaymentSchema = z.object({
  expire_time: z.iso.datetime().nullish(),
  total_amount: z.string().nullable(),
  currency: z.string(),
  payable_amount_irr: z.string(),
  card: z.array(z.object({
    payment_card_code: codeSchema,
    card_number: z.string(),
    amount: z.string(),
    recipient_name: z.string(),
    bank_name: z.string().nullish(),
  })).min(1, "اطلاعات کارت‌های پرداخت هنوز آماده نیست."),
});

export const remittanceReceiptBundleSchema = z.object({
  tracking_code: trackingCodeSchema,
  receipt: z.array(z.object({ payment_card_code: codeSchema, files: z.array(z.string()) })),
  text: z.array(z.object({ payment_card_code: codeSchema, messages: z.array(z.string()) })),
});

export const remittanceReceiptResultSchema = z.object({
  tracking_code: trackingCodeSchema,
  status: z.object({ code: z.string(), title: z.string() }),
});

export type RemittancePayment = z.infer<typeof remittancePaymentSchema>;
export type RemittanceReceiptBundle = z.infer<typeof remittanceReceiptBundleSchema>;
export type RemittanceReceiptResult = z.infer<typeof remittanceReceiptResultSchema>;
export type ReceiptAttachment = { kind: "existing"; url: string } | { kind: "new"; file: File };
export interface CardReceiptDraft {
  cardCode: string;
  attachments: ReceiptAttachment[];
  messages: string[];
}

export function validateReceiptFile(file: File): string | null {
  if (!["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(file.type))
    return "فایل تصویر JPG، PNG، WebP یا PDF انتخاب کنید.";
  if (!file.size || file.size > 10 * 1024 * 1024)
    return "حجم هر فایل باید بیشتر از صفر و حداکثر ۱۰ مگابایت باشد.";
  return null;
}
