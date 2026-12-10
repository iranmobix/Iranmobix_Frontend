"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAccessToken } from "@/features/auth/hooks/use-access-token";
import { tokenStorage } from "@/features/auth/utils/token-storage";
import { PANEL_FAVORITES_QUERY_KEY } from "../constants/user-panel.constants";
import { userPanelService } from "../services/user-panel.service";
import type { PanelFavorite } from "../types/panel-favorite.types";

const favoritesKey = (sessionId: string | null) => [...PANEL_FAVORITES_QUERY_KEY, sessionId];

export function usePanelFavorites() {
  const client = useQueryClient();
  const accessToken = useAccessToken();
  const sessionId = accessToken ? tokenStorage.getSessionId() : null;
  const query = useQuery({
    queryKey: favoritesKey(sessionId),
    queryFn: ({ signal }) => userPanelService.getFavorites(signal),
    enabled: Boolean(sessionId),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    retry: false,
  });
  const removeMutation = useMutation({
    mutationFn: ({ slug }: { slug: string; sessionId: string | null }) =>
      userPanelService.removeFavorite(slug),
    onSuccess: (_response, { slug, sessionId }) => {
      client.setQueryData<PanelFavorite[]>(favoritesKey(sessionId), (current) =>
        current?.filter((item) => item.slug !== slug),
      );
      void client.invalidateQueries({ queryKey: favoritesKey(sessionId) });
    },
  });
  const addMutation = useMutation({
    mutationFn: ({ slug }: { slug: string; sessionId: string | null }) =>
      userPanelService.addFavorite(slug),
    onSuccess: (_response, { sessionId }) => {
      void client.invalidateQueries({ queryKey: favoritesKey(sessionId) });
    },
  });

  return {
    ...query,
    sessionId,
    remove: (slug: string) => removeMutation.mutateAsync({ slug, sessionId }),
    add: (slug: string) => addMutation.mutateAsync({ slug, sessionId }),
    isRemoving: removeMutation.isPending,
    isAdding: addMutation.isPending,
  };
}
