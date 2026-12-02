"use client";
import { useQuery } from "@tanstack/react-query";
import { useAccessToken } from "@/features/auth/hooks/use-access-token";
import { tokenStorage } from "@/features/auth/utils/token-storage";
import { PANEL_ORDERS_QUERY_KEY } from "../constants/user-panel.constants";
import { userPanelService } from "../services/user-panel.service";
export function usePanelOrders() {
  const access=useAccessToken();
  const sessionId=access?tokenStorage.getSessionId():null;
  const query=useQuery({
    queryKey:[...PANEL_ORDERS_QUERY_KEY,sessionId],
    queryFn:({signal})=>userPanelService.getOrders(signal),
    enabled:Boolean(sessionId),staleTime:0,retry:false,
    refetchOnWindowFocus:true,
    refetchInterval:query=>query.state.status==="success" && query.state.data?.some(order=>
      ["pending_review","finalizing","payment_pending"].includes(order.statusCode ?? "")
    ) ? 15000 : false,
    refetchIntervalInBackground:false,
  });
  return {...query,sessionId};
}
