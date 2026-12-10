import axios from "axios";
import client from "@/shared/api/client";
import { tokenStorage } from "@/features/auth/utils/token-storage";
import { z } from "zod";

export const CHAT_SESSION_PATH = "/api/customer/conversations/session/";
const sessionSchema = z.object({
  goftino_user_id: z.string().trim().min(1),
  renew_after_seconds: z.number().int().positive(),
});

export async function createConversationSession(signal?: AbortSignal) {
  if (!tokenStorage.getAccessToken()) throw new Error("برای گفت‌وگو با کارشناس وارد حساب کاربری شوید.");
  const response = await client.post<unknown>(CHAT_SESSION_PATH, {}, { signal });
  return sessionSchema.parse(response.data);
}

// Deliberately bypass token-refresh interceptors: revocation must belong to the old account.
export async function revokeConversationSession(access: string) {
  const response = await axios.delete(CHAT_SESSION_PATH, {
    baseURL: process.env.NEXT_PUBLIC_API_URL,
    headers: { Authorization: "Bearer " + access },
    timeout: 10000,
  });
  if (response.status !== 204) throw new Error("قطع اتصال گفت‌وگو تأیید نشد.");
}
