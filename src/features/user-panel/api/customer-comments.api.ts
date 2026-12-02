import { z } from "zod";
import { httpGet } from "@/shared/api/http";
import { tokenStorage } from "@/features/auth/utils/token-storage";
import type { CustomerCommentApi } from "../types/panel-comment.types";

export const customerCommentsSchema = z.array(z.object({
  verified: z.boolean(),
  name: z.string(),
  date: z.string(),
  text: z.string(),
  answer: z.array(z.object({ name: z.string(), text: z.string() })),
}));

export const customerCommentsApi = {
  async list(signal?: AbortSignal): Promise<CustomerCommentApi[]> {
    const access = tokenStorage.getAccessToken();
    if (!access) throw new Error("برای مشاهده دیدگاه‌ها، لطفاً وارد حساب کاربری شوید.");
    return customerCommentsSchema.parse(await httpGet<unknown>("/api/customer/comments/profile/", {
      signal, headers: { Authorization: "Bearer " + access }, withCredentials: false,
    }));
  },
};
