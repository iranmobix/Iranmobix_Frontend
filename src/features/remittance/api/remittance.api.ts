import { z } from "zod";
import { httpGet, httpPost } from "@/shared/api/http";
import { tokenStorage } from "@/features/auth/utils/token-storage";

import { remittanceProfileSchema } from "../schemas/remittance-profile.schema";

import { trackingCodeSchema, remittancePaymentSchema, remittanceReceiptBundleSchema, remittanceReceiptResultSchema } from "../schemas/remittance-payment.schema";

const receiptSchema = z.object({
  tracking_code: z.string().trim().min(1),
  status: z.object({ code: z.string(), title: z.string() }),
  assigned_expert: z.object({ name: z.string(), mobile: z.string() }),
});

export const remittanceApi = {
  async getPayment(trackingCode: string, signal?: AbortSignal) {
    if (!tokenStorage.getAccessToken()) throw new Error("برای مشاهده پرداخت حواله وارد حساب کاربری شوید.");
    return remittancePaymentSchema.parse(await httpGet<unknown>(
      "/api/customer/hawala/payment/" + encodeURIComponent(trackingCodeSchema.parse(trackingCode)) + "/", { signal }));
  },
  async getCustomerReceipts(trackingCode: string, signal?: AbortSignal) {
    if (!tokenStorage.getAccessToken()) throw new Error("برای مشاهده رسیدها وارد حساب کاربری شوید.");
    return remittanceReceiptBundleSchema.parse(await httpGet<unknown>("/api/customer/hawala/payment/receipts/", {
      signal, params: { tracking_code: trackingCodeSchema.parse(trackingCode) },
    }));
  },
  async submitReceipts(body: FormData) {
    if (!tokenStorage.getAccessToken()) throw new Error("برای ثبت رسید وارد حساب کاربری شوید.");
    const result = remittanceReceiptResultSchema.parse(await httpPost<unknown>("/api/customer/hawala/payment/receipts/", body, {
      headers: { "Content-Type": undefined },
    }));
    if (result.tracking_code !== body.get("tracking_code")) throw new Error("پاسخ ثبت رسید با حواله انتخاب‌شده مطابقت ندارد. وضعیت را در پنل بررسی کنید.");
    return result;
  },

  async list(signal?: AbortSignal) {
    if (!tokenStorage.getAccessToken()) throw new Error("برای مشاهده حواله‌ها وارد حساب کاربری شوید.");
    return remittanceProfileSchema.parse(await httpGet<unknown>("/api/customer/hawala/profile/", { signal }));
  },
  async downloadReceipt(url: string) {
    if (!tokenStorage.getAccessToken()) throw new Error("برای دریافت رسید وارد حساب کاربری شوید.");
    const base = new URL(process.env.NEXT_PUBLIC_API_URL || window.location.origin);
    const target = new URL(url, base);
    const match = target.pathname.match(/^\/api\/customer\/hawala\/files\/([a-f0-9-]{36})\/$/i);
    if (target.origin !== base.origin || !match || target.search || target.hash) {
      throw new Error("لینک دریافت رسید معتبر نیست.");
    }
    return httpGet<Blob>("/api/customer/hawala/files/" + match[1] + "/", { responseType: "blob" });
  },

  async create(body: FormData) {
    if (!tokenStorage.getAccessToken()) {
      throw new Error("برای ثبت حواله، وارد حساب کاربری شوید.");
    }
    const response = await httpPost<unknown>("/api/customer/hawala/requests/", body, {
      headers: { "Content-Type": undefined },
    });
    return receiptSchema.parse(response);
  },
};
