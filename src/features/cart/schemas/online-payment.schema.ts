import { z } from "zod";
const paymentId = z.number().int().positive();
const redirectUrl = z.string().url().refine(value => {
  const url = new URL(value);
  return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password;
}, "آدرس درگاه معتبر نیست.");

export const onlineStartSchema = z.object({
  tracking_code: z.string().trim().min(1),
  payment_type: z.literal("online"),
  address_id: z.number().int().positive(),
  contract_accepted: z.literal(true),
});
export const onlineRedirectSchema = z.object({
  method: z.enum(["GET", "POST"]).default("GET"),
  url: redirectUrl.nullable(),
  fields: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).default({}),
});
export const onlineStartResponseSchema = z.object({
  payment: z.object({ id: paymentId }),
  order: z.object({ id: paymentId, tracking_code: z.string().optional() }).optional(),
  payment_type: z.literal("online").optional(),
  online_payment: z.object({
    redirect: onlineRedirectSchema.nullish(),
    already_paid: z.boolean().optional(),
    payment_id: paymentId.optional(),
    order_id: paymentId.optional(),
  }),
});
export const onlineCallbackSchema = z.object({
  success: z.boolean(),
  status: z.string(),
  payment_id: paymentId.optional(),
  order_id: paymentId.optional(),
  message: z.string().optional(),
}).passthrough();
export const onlineFinalizeSchema = z.object({
  success: z.boolean(),
  message: z.string(),
  status: z.string(),
  order_id: paymentId,
  payment_id: paymentId,
  tracking_code: z.string().min(1),
}).passthrough();
export const onlinePaymentContextSchema = z.object({
  paymentId,
  trackingCode: z.string().min(1),
  sessionId: z.string().min(1),
});
