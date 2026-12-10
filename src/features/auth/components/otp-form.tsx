"use client";

import { useState } from "react";
import OtpInput from "./otp-input";
import { Button } from "@/components/ui/button";

type OtpInputProps = {
  onSubmit: (otp: string) => void;
  onResend: () => void;

  loading?: boolean;
  isResending?: boolean;

  resendTimer: number;
  canResend: boolean;
  variant?: "default" | "page";
};

export function OtpForm({
  onSubmit,
  onResend,
  loading,
  isResending,
  resendTimer,
  canResend,
  variant = "default",
}: OtpInputProps) {
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");

  const handleChange = (value: string) => {
    const numeric = value.replace(/\D/g, "");
    setOtp(numeric);

    if (error) setError("");
  };

  const handleSubmit = () => {
    if (otp.length !== 6) {
      setError("کد باید ۶ رقم باشد");
      return;
    }

    onSubmit(otp);
  };

  const isValid = otp.length === 6;
  const page = variant === "page";
  const remaining = [Math.floor(Math.max(0, resendTimer) / 60), Math.max(0, resendTimer) % 60]
    .map(value => value.toLocaleString("fa-IR", { minimumIntegerDigits: 2, useGrouping: false })).join(":");

  return (
    <div className={"flex w-full flex-col " + (page ? "gap-16" : "gap-10")}>
      <div>
        <OtpInput value={otp} onChange={handleChange} variant={variant} />
      </div>
      <div className={"flex flex-col justify-center " + (page ? "gap-6" : "gap-4")}>
        <div className="flex justify-center rounded-lg">
          <Button
            onClick={handleSubmit}
            disabled={loading || !isValid}
            className={page ? "h-10 w-full bg-primary-700 text-white hover:bg-primary-600 disabled:bg-neutral-500" : "flex-1"}
          >
            {loading ? "در حال بررسی..." : "ورود"}
          </Button>
        </div>

        {/* RESEND BUTTON */}
        <div className="flex justify-center rounded-lg">
          <button
            onClick={onResend}
            disabled={!canResend || isResending}
            className={page ? "rounded text-mobile-caption text-secondary-600 focus-visible:outline-2 focus-visible:outline-primary-300 lg:text-desktop-caption" : ""}
          >
            <span aria-live="off">
              {canResend ? (isResending ? "در حال ارسال…" : page ? "ارسال مجدد کد" : "ارسال مجدد") : page ? <bdi dir="ltr">{remaining}</bdi> : `ارسال مجدد در ${resendTimer} ثانیه`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
