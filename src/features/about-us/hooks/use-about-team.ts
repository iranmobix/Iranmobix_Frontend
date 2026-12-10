"use client";

import { useQuery } from "@tanstack/react-query";
import { teamApi } from "../api/team.api";

export function useAboutTeam() {
  return useQuery({
    queryKey: ["about-us", "team"],
    queryFn: ({ signal }) => teamApi.list(signal),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });
}
