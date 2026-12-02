"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import PageLoading from "@/shared/components/page-loading";
import { orderTrackingPath, type OrderTrackingNotice } from "@/shared/utils/order-tracking";

export default function CheckoutOrderTrackingRedirect({
  trackingCode, notice,
}: { trackingCode: string; notice: OrderTrackingNotice }) {
  const router = useRouter();
  const client = useQueryClient();
  const href = orderTrackingPath(trackingCode, notice);
  useEffect(() => {
    // Refresh private history on arrival; never start another payment during navigation.
    void client.invalidateQueries({ queryKey: ["user-panel", "orders"], refetchType: "none" });
    void client.invalidateQueries({ queryKey: ["user-panel", "order-detail"], refetchType: "none" });
    if (notice === "wallet")
      void client.invalidateQueries({ queryKey: ["user-panel", "wallet"], refetchType: "none" });
    router.replace(href);
  }, [client, href, notice, router]);
  return <section dir="rtl" className="min-h-[60vh] bg-neutral-50 px-4 py-8 text-center">
    <PageLoading title="در حال انتقال به سفارش‌های من" description={notice === "receipt"
      ? "رسید برای بررسی ارسال شد؛ وضعیت تأیید را در بخش سفارش‌ها پیگیری کنید."
      : "وضعیت سفارش و مراحل بعدی را در پنل کاربری پیگیری کنید."} />
    <Link href={href} className="text-mobile-label-m text-primary-600 lg:text-desktop-label-m">مشاهده سفارش در پنل کاربری</Link>
  </section>;
}
