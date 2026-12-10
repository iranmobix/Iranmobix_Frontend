"use client";

import { OtpForm } from "./otp-form";

type OtpSectionProps = {
  identifier: string;
  onSubmit: (otp: string) => void;
  onResend: () => void;
  loading?: boolean;
  isResending?: boolean;
  resendTimer: number;
  canResend: boolean;
  variant?: "default" | "page";
};

export default function OtpSection({
  identifier, onSubmit, onResend, loading, isResending, resendTimer, canResend, variant = "default",
}: OtpSectionProps) {
  const page = variant === "page";
  return <section className={"flex w-full flex-col items-center " + (page ? "gap-16" : "gap-6")}>
    <div className="flex w-full flex-col gap-8">
      <div className="flex flex-col items-start gap-2">
        <h2 className={page ? "text-right text-mobile-label-l text-neutral-1000 lg:text-desktop-label-l" : "text-right text-lg font-bold"}>
          {page ? "کد تأیید را وارد کنید" : "کد تایید را وارد نمایید"}
        </h2>
        <p className={page ? "text-right text-mobile-body-s text-neutral-700 lg:text-desktop-body-s" : "text-right text-[12px] leading-5 font-normal text-[#9A9A9A]"}>
          کد تأیید ۶ رقمی برای شماره <bdi dir="ltr">{identifier}</bdi> ارسال شد.
        </p>
      </div>
    </div>
    <OtpForm onSubmit={onSubmit} onResend={onResend} loading={loading} isResending={isResending}
      resendTimer={resendTimer} canResend={canResend} variant={variant} />
  </section>;
}
