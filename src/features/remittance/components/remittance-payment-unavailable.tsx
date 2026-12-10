import Link from "next/link";
import { ClockAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function RemittancePaymentUnavailable({ expired }: { expired: boolean }) {
  return <section role="alert" className="mx-auto flex min-h-64 max-w-xl flex-col items-center gap-4 rounded-lg bg-white p-6 text-center sm:p-10">
    <ClockAlert size={44} className="text-primary-500" aria-hidden="true" />
    <h2 className="text-mobile-h6 text-neutral-1000 lg:text-desktop-h6">
      {expired ? "مهلت پرداخت حواله تمام شده است" : "پرداخت این حواله در دسترس نیست"}
    </h2>
    <p className="text-mobile-body-s leading-7 text-neutral-800 lg:text-desktop-body-s">
      {expired ? "اعتبار اطلاعات پرداخت این حواله به پایان رسیده است. برای دریافت نرخ و اطلاعات پرداخت جدید، درخواست تازه‌ای ثبت کنید."
        : "ثبت یا ویرایش رسید این حواله امکان‌پذیر نیست. وضعیت حواله را در پنل بررسی کنید و در صورت نیاز با کارشناس تماس بگیرید."}
    </p>
    <div className="flex flex-wrap justify-center gap-3">
      {expired && <Button asChild><Link href="/remittance">ثبت درخواست جدید</Link></Button>}
      <Button asChild variant="secondary"><Link href="/panel?section=remittances">مشاهده حواله‌ها</Link></Button>
    </div>
  </section>;
}
