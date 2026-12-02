"use client";
import ImportAuthBoundary from "./import-auth-boundary";
import { useRouter } from "next/navigation";
import PageLoading from "@/shared/components/page-loading";
import ProductDetailsError from "@/features/product/components/detail/product-details-error";
import { useImageSearchResume } from "../hooks/use-image-search-resume";

function ImageSearchResumePageContent({ requestId }: { requestId: string }) {
  const router = useRouter();
  const state = useImageSearchResume(requestId);
  return state.error ? (
    <ProductDetailsError
      title="جست‌وجو با عکس موفق نبود"
      label="جست‌وجو با عکس"
      message={state.error}
      onRetry={state.retry}
      isRetrying={state.isRetrying}
      onBack={() => router.replace("/products")}
    />
  ) : (
    <PageLoading title="در حال جست‌وجو با عکس" description="نتایج جست‌وجوی شما در حال آماده‌سازی است." />
  );
}

export default function ImageSearchResumePage({ requestId }: { requestId: string }) {
  return <ImportAuthBoundary required={true}><ImageSearchResumePageContent requestId={requestId} /></ImportAuthBoundary>;
}
