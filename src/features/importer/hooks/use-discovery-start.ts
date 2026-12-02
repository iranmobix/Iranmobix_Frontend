"use client";
import { useImportLogin } from "../components/import-auth-boundary";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useAccessToken } from "@/features/auth/hooks/use-access-token";
import { tokenStorage } from "@/features/auth/utils/token-storage";
import { getUserFacingError } from "@/shared/utils/user-facing-error";
import { importerService } from "../services/importer.service";
import { isImportLoginRequired } from "../utils/import-auth";
import { discoveryResultsPath } from "../utils/discovery-start-path";

export function useDiscoveryStart(input: string) {
  const router = useRouter();
  const requestLogin = useImportLogin();
  const access = useAccessToken();
  const query = useQuery({
    queryKey: ["discovery-start", input],
    // Do not cancel an admitted POST on remount or automatically create another job.
    queryFn: () => importerService.discover({ input }),
    enabled: Boolean(access),
    staleTime: Infinity,
    gcTime: 30 * 60 * 1000,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  useEffect(() => {
    if (query.data) {
      router.replace(discoveryResultsPath(query.data.job_id, input));
      return;
    }
    // Read storage here to avoid redirecting during the initial hydration snapshot.
    if (!tokenStorage.getAccessToken() || isImportLoginRequired(query.error))
      requestLogin();
  }, [access, query.data, query.error, router, input, requestLogin]);
  return {
    error: query.isError && !isImportLoginRequired(query.error)
      ? getUserFacingError(query.error, "شروع جست‌وجو ممکن نشد. لطفاً کمی بعد دوباره تلاش کنید.")
      : null,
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
