"use client";
import ImportAuthBoundary from "./import-auth-boundary";
import { useRouter } from "next/navigation";
import PageLoading from "@/shared/components/page-loading";
import ProductDetailsError from "@/features/product/components/detail/product-details-error";
import { useDiscoveryStart } from "../hooks/use-discovery-start";

function DiscoveryStartPageContent({ input }: { input: string }) {
  const router = useRouter();
  const state = useDiscoveryStart(input);
  return state.error ? (
    <ProductDetailsError
      title="شروع جست‌وجو موفق نبود"
      label="جست‌وجوی محصولات"
      message={state.error}
      onRetry={state.retry}
      isRetrying={state.isRetrying}
      onBack={() => router.replace("/products")}
    />
  ) : (
    <PageLoading title="در حال جست‌وجوی محصولات" description="نتایج جست‌وجوی شما در حال آماده‌سازی است." />
  );
}

export default function DiscoveryStartPage({ input }: { input: string }) {
  return <ImportAuthBoundary required={true}><DiscoveryStartPageContent input={input} /></ImportAuthBoundary>;
}
