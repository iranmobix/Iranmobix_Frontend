import { z } from "zod";
import { remittanceApi } from "../api/remittance.api";
import type { RemittanceReceipt, RemittanceRequest } from "../types/remittance.types";

const normalizeDigits = (value: string) => value
  .replace(/[۰-۹]/g, digit => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
  .replace(/[٠-٩]/g, digit => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));

const commonSchema = z.object({
  amount: z.string().trim().transform(normalizeDigits)
    .refine(value => /^\d{1,16}(\.\d{1,2})?$/.test(value) && Number.isFinite(Number(value)) && Number(value) > 0,
      "مبلغ معتبر و بیشتر از صفر وارد کنید."),
  attachment: z.custom<File>(value => typeof File !== "undefined" && value instanceof File, "تصویر اطلاعات پرداخت را انتخاب کنید.")
    .refine(file => file.size > 0 && file.size <= 10 * 1024 * 1024, "حجم تصویر باید بیشتر از صفر و حداکثر ۱۰ مگابایت باشد.")
    .refine(file => ["image/jpeg", "image/png", "image/webp"].includes(file.type),
      "تصویر JPG، PNG یا WebP انتخاب کنید."),
});

const requestSchema = z.discriminatedUnion("currency", [
  commonSchema.extend({
    currency: z.literal("CNY"),
    recipientName: z.string().trim().min(1, "نام گیرنده را وارد کنید.").max(150, "نام گیرنده حداکثر ۱۵۰ کاراکتر است."),
    recipientPhone: z.string().trim().transform(normalizeDigits)
      .refine(value => /^[0-9\s()+-]{5,30}$/.test(value), "شماره تماس گیرنده را بررسی کنید."),
  }),
  commonSchema.extend({ currency: z.literal("AED") }),
]);

export function validateRemittance(request: RemittanceRequest) {
  return requestSchema.safeParse(request);
}

export const remittanceService = {
  async submit(request: RemittanceRequest): Promise<RemittanceReceipt> {
    const input = requestSchema.parse(request);
    const body = new FormData();
    body.append("currency_type", input.currency.toLowerCase());
    body.append("total_amount", input.amount);
    body.append(input.currency === "CNY" ? "alipay" : "idcart", input.attachment);
    if (input.currency === "CNY") {
      body.append("china_name", input.recipientName);
      body.append("mobile", input.recipientPhone);
    }
    const response = await remittanceApi.create(body);
    return {
      reference: response.tracking_code,
      status: response.status,
      expert: response.assigned_expert,
    };
  },
};
