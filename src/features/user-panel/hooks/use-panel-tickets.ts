"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAccessToken } from "@/features/auth/hooks/use-access-token";
import { tokenStorage } from "@/features/auth/utils/token-storage";
import { PANEL_TICKETS_QUERY_KEY } from "../constants/user-panel.constants";
import { userPanelService } from "../services/user-panel.service";
import type { PanelTicket, PanelTicketInput, PanelTicketReplyInput } from "../types/panel-ticket.types";

const listKey = (sessionId: string | null) => [...PANEL_TICKETS_QUERY_KEY, sessionId];
export const panelTicketDetailKey = (sessionId: string | null, code?: string) =>
  ["user-panel", "ticket-detail", sessionId, code] as const;

export function usePanelTickets() {
  const client = useQueryClient();
  const accessToken = useAccessToken();
  const sessionId = accessToken ? tokenStorage.getSessionId() : null;
  const query = useQuery({
    queryKey: listKey(sessionId),
    queryFn: ({ signal }) => userPanelService.getTickets(signal),
    enabled: Boolean(sessionId),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    retry: false,
  });
  const create = useMutation({
    mutationFn: ({ input }: { input: PanelTicketInput; sessionId: string }) =>
      userPanelService.createTicket(input),
    retry: false,
    onSuccess: (ticket, { sessionId }) => {
      client.setQueryData<PanelTicket[]>(listKey(sessionId), (current) => [
        ticket,
        ...(current ?? []).filter((item) => item.id !== ticket.id),
      ]);
      client.setQueryData(panelTicketDetailKey(sessionId, ticket.code), ticket);
      void client.invalidateQueries({ queryKey: listKey(sessionId), exact: true });
    },
  });
  const reply = useMutation({
    mutationFn: ({ input }: { input: PanelTicketReplyInput; sessionId: string }) =>
      userPanelService.replyToTicket(input),
    retry: false,
    onSuccess: (updated, { input, sessionId }) => {
      client.setQueryData<PanelTicket[]>(listKey(sessionId), (current) =>
        current?.map((ticket) => (ticket.id === input.ticket.id ? updated : ticket)),
      );
      client.setQueryData(panelTicketDetailKey(sessionId, updated.code), updated);
    },
  });
  function requireSession() {
    if (!sessionId) throw new Error("برای ثبت تیکت، لطفاً وارد حساب کاربری شوید.");
    return sessionId;
  }
  return {
    ...query,
    sessionId,
    isCreating: create.isPending,
    isReplying: reply.isPending,
    create: async (input: PanelTicketInput) =>
      create.mutateAsync({ input, sessionId: requireSession() }),
    reply: async (input: PanelTicketReplyInput) =>
      reply.mutateAsync({ input, sessionId: requireSession() }),
  };
}
