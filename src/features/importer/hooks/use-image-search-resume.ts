"use client";
import { useImportLogin } from "../components/import-auth-boundary";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useAccessToken } from "@/features/auth/hooks/use-access-token";
import { tokenStorage } from "@/features/auth/utils/token-storage";
import { getUserFacingError } from "@/shared/utils/user-facing-error";
import { isImportLoginRequired } from "../utils/import-auth";
import { resumePendingImageSearch } from "../services/pending-image-search";
import { imageSearchResultsPath } from "../utils/image-search-navigation";

export function useImageSearchResume(id: string) {
  const router = useRouter();
  const requestLogin = useImportLogin();
  const access = useAccessToken();
  const query = useQuery({
    queryKey: ["image-search-resume", id],
    queryFn: () => resumePendingImageSearch(id),
    enabled: Boolean(access),
    staleTime: Infinity,
    gcTime: 30 * 60 * 1000,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  useEffect(() => {
    if (query.data) {
      router.replace(imageSearchResultsPath(query.data.job_id));
      return;
    }
    if (!tokenStorage.getAccessToken() || isImportLoginRequired(query.error))
      requestLogin();
  }, [access, query.data, query.error, router, id, requestLogin]);
  return {
    error: query.isError && !isImportLoginRequired(query.error)
      ? getUserFacingError(query.error, "شروع جست‌وجو با عکس ممکن نشد. لطفاً دوباره تلاش کنید.") : null,
    isRetrying: query.isFetching,
    retry: () => {
      if (!tokenStorage.getAccessToken()) {
        requestLogin();
        return;
      }
      void query.refetch();
    },
  };
}
