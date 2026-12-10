"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import PageLoading from "@/shared/components/page-loading";
import { remittancePaymentPath } from "@/features/remittance/utils/remittance-payment-path";

export default function CheckoutHawalaRedirect({ trackingCode }: { trackingCode: string }) {
  const router = useRouter();
  const href = remittancePaymentPath(trackingCode);
  useEffect(() => { router.replace(href); }, [href, router]);
  return <section dir="rtl" className="min-h-[60vh] bg-neutral-50 px-4 py-8 text-center">
    <PageLoading title="در حال انتقال به پرداخت حواله" description="اطلاعات حساب‌های مقصد و فرم بارگذاری رسید حواله را در صفحه بعد می‌بینید." />
    <Link href={href} className="text-mobile-label-m text-primary-600 lg:text-desktop-label-m">مشاهده اطلاعات پرداخت حواله</Link>
  </section>;
}
