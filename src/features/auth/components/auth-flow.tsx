"use client";

import Image from "next/image";
import logo from "@/features/landing/assets/Footer/logo.svg";

import CartMergeAfterLogin from "@/features/cart/components/cart-merge-after-login";
import { useOtpFlow } from "../hooks/useOtpFlow";
import OtpSection from "./otp-section";
import { IdentityForm } from "./identity-form";
import { useSearchParams } from "next/navigation";

export default function AuthFlow() {
  const otp = useOtpFlow();
  const searchParams = useSearchParams();

  return (
    <div className="w-full">
      {otp.step === "ENTER_IDENTIFIER" && (
        <div className="flex w-full flex-col items-center">
          <div className="mb-12 flex justify-center">
            <Image src={logo} alt="ایران موبیکس" width={208} height={127} priority className="h-auto w-44 object-contain sm:w-52" />
          </div>


          <IdentityForm
            onSuccess={(identifier, userType) => {
              otp.sendOtp(identifier, userType);
            }}
            loading={otp.isSending}
          />
        </div>
      )}

      {otp.step === "OTP_SENT" && (
        <OtpSection
          variant="page"
          identifier={otp.identifier}
          onSubmit={(code) => {
            otp.verify(code);
          }}
          onResend={() => {
            otp.resend();
          }}
          loading={otp.isVerifying}
          isResending={otp.isResending}
          resendTimer={otp.resendTimer}
          canResend={otp.canResend}
        />
      )}

      {otp.step === "LOGGED_IN" && (
        <CartMergeAfterLogin returnTo={searchParams.get("returnTo")} />
      )}
    </div>
  );
}
