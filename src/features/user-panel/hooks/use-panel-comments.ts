"use client";
import { useQuery } from "@tanstack/react-query";
import { useAccessToken } from "@/features/auth/hooks/use-access-token";
import { tokenStorage } from "@/features/auth/utils/token-storage";
import { PANEL_COMMENTS_QUERY_KEY } from "../constants/user-panel.constants";
import { userPanelService } from "../services/user-panel.service";

export function usePanelComments() {
  const access = useAccessToken();
  // A non-secret session key isolates private comments across account changes and token rotation.
  const session = access ? tokenStorage.getSessionId() : null;
  return useQuery({
    queryKey: [...PANEL_COMMENTS_QUERY_KEY, session],
    queryFn: ({ signal }) => userPanelService.getComments(signal),
    enabled: Boolean(session),
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    refetchOnWindowFocus: false,
    retry: false,
  });
}
