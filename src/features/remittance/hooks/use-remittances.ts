"use client";

import { useQuery } from "@tanstack/react-query";
import { useAccessToken } from "@/features/auth/hooks/use-access-token";
import { tokenStorage } from "@/features/auth/utils/token-storage";
import { remittanceApi } from "../api/remittance.api";

export const REMITTANCES_QUERY_KEY = ["customer-hawala", "profile"] as const;

export function useRemittances() {
  const access = useAccessToken();
  const sessionId = access ? tokenStorage.getSessionId() : null;
  return useQuery({
    queryKey: [...REMITTANCES_QUERY_KEY, sessionId],
    queryFn: ({ signal }) => remittanceApi.list(signal),
    enabled: Boolean(sessionId),
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    retry: false,
    refetchInterval: query => !query.state.error && query.state.data?.some(item =>
      !["closed", "failed"].includes(item.status.code)) ? 30_000 : false,
  });
}
