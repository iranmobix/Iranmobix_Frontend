import { httpGet, httpPost } from "@/shared/api";
import type { z } from "zod";
import type { onlineStartSchema } from "../schemas/online-payment.schema";

export const onlinePaymentApi = {
  start: (input: z.infer<typeof onlineStartSchema>) =>
    httpPost<unknown>(
      "/api/customer/checkout/payment/" + encodeURIComponent(input.tracking_code) + "/",
      input,
      { withCredentials: true },
    ),
  callback: (paymentId: number) =>
    httpGet<unknown>(
      "/api/customer/checkout/online-payments/" + paymentId + "/callback/",
      { headers: { Accept: "application/json" } },
    ),
  finalize: (paymentId: number) =>
    httpPost<unknown>(
      "/api/customer/checkout/online-payments/" + paymentId + "/finalize/",
      undefined,
      { withCredentials: true, headers: { Accept: "application/json" } },
    ),
};
