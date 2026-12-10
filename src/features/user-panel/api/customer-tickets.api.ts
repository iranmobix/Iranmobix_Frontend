import { z } from "zod";
import { tokenStorage } from "@/features/auth/utils/token-storage";
import { httpGet, httpPost } from "@/shared/api/http";
import type { CustomerTicketApi, PanelTicketInput } from "../types/panel-ticket.types";

function ticketFormData(input: Pick<PanelTicketInput, "message" | "file">, title?: string) {
  const body = new FormData();
  if (title !== undefined) body.append("title", title);
  body.append("text", input.message);
  if (input.file) body.append("file_to_upload", input.file);
  return body;
}

const multipartConfig = { headers: { "Content-Type": undefined } };

const ticketListSchema = z.array(z.object({
  ticket_code: z.string().trim().min(1),
  title: z.string(),
  date: z.string(),
  status: z.string(),
}));

export const customerTicketsApi = {
  async list(signal?: AbortSignal) {
    const access = tokenStorage.getAccessToken();
    if (!access) throw new Error("برای مشاهده تیکت‌ها، لطفاً وارد حساب کاربری شوید.");
    return ticketListSchema.parse(await httpGet<unknown>("/api/customer/tickets/profile/", {
      signal,
      headers: { Authorization: "Bearer " + access },
    }));
  },
  create(input: PanelTicketInput) {
    return httpPost<CustomerTicketApi>(
      "/api/customer/tickets/profile/",
      ticketFormData(input, input.title),
      multipartConfig,
    );
  },
  get(ticketCode: string, signal?: AbortSignal) {
    return httpGet<CustomerTicketApi>(
      `/api/customer/tickets/profile/${encodeURIComponent(ticketCode)}/`,
      { signal },
    );
  },
  reply(ticketCode: string, input: Pick<PanelTicketInput, "message" | "file">) {
    return httpPost<CustomerTicketApi>(
      `/api/customer/tickets/profile/${encodeURIComponent(ticketCode)}/replies/`,
      ticketFormData(input),
      multipartConfig,
    );
  },
};
