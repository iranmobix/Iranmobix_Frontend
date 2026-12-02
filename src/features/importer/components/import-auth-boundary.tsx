"use client";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useAccessToken } from "@/features/auth/hooks/use-access-token";
import PageLoading from "@/shared/components/page-loading";
import ImportLoginModal from "@/features/auth/components/login-modal";

const ImportLoginContext = createContext<() => void>(() => {});
export const useImportLogin = () => useContext(ImportLoginContext);

/** Keep the pending input in the destination URL; mount no protected POST until login completes. */
export default function ImportAuthBoundary({
  children, required = true,
}: { children: ReactNode; required?: boolean }) {
  const access = useAccessToken();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [requested, setRequested] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const requestLogin = useCallback(() => setRequested(true), []);
  const complete = useCallback(() => {
    // Clear only failed start attempts, so an old 401 cannot reopen the modal after login.
    void queryClient.resetQueries({
      predicate: (query) => query.state.status === "error" &&
        ["single-product-import-start", "discovery-start", "image-search-resume"].includes(String(query.queryKey[0])),
    });
    setRequested(false);
    setVerifying(false);
  }, [queryClient]);
  const needsLogin = requested || verifying || (required && !access);
  return (
    <ImportLoginContext.Provider value={requestLogin}>
      {needsLogin ? (
        <>
          <PageLoading title="جست‌وجوی شما آماده شروع است" description="برای مشاهده نتیجه، وارد حساب کاربری شوید." />
          <ImportLoginModal
            description="برای ادامه جست‌وجو وارد حساب شوید؛ نتیجه در همین صفحه نمایش داده می‌شود."
            completionMessage="ورود انجام شد؛ در حال ادامه جست‌وجو…"
            onVerifying={() => setVerifying(true)}
            onAuthenticated={complete}
            onCancel={() => router.replace("/products")}
          />
        </>
      ) : children}
    </ImportLoginContext.Provider>
  );
}
