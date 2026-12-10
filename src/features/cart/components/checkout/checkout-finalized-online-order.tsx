"use client";

import { useQuery } from "@tanstack/react-query";
import { customerOrdersApi } from "@/features/user-panel/api/customer-orders.api";
import { getUserFacingError } from "@/shared/utils/user-facing-error";
import { Button } from "@/components/ui/button";
import PageLoading from "@/shared/components/page-loading";
import CheckoutOrderTrackingRedirect from "./checkout-order-tracking-redirect";

export default function CheckoutFinalizedOnlineOrder({ trackingCode, sessionId }: { trackingCode: string; sessionId: string }) {
  const order = useQuery({
    queryKey: ["cart", "finalized-online-order", sessionId, trackingCode],
    queryFn: ({ signal }) => customerOrdersApi.get(trackingCode, signal),
    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  if (order.isSuccess)
    return <CheckoutOrderTrackingRedirect trackingCode={trackingCode} notice="online" />;
  return <section dir="rtl" className="mx-auto max-w-3xl space-y-4 rounded-lg bg-white p-6 text-center">
    {order.isPending ? <PageLoading title="سفارش ثبت نهایی شد" description="در حال دریافت اطلاعات سفارش برای نمایش در پنل کاربری هستیم." />
      : <>
        <p role="status" className="text-mobile-label-l text-neutral-900 lg:text-desktop-label-l">پرداخت و ثبت نهایی سفارش انجام شد.</p>
        <p role="alert" className="text-mobile-body-s text-neutral-800 lg:text-desktop-body-s">{getUserFacingError(order.error, "دریافت اطلاعات سفارش فعلاً امکان‌پذیر نیست. دوباره بررسی کنید.")}</p>
        <Button onClick={() => void order.refetch()}>دریافت دوباره اطلاعات سفارش</Button>
      </>}
  </section>;
}
