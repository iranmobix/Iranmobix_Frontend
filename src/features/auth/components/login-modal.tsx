"use client";
import { useEffect, useRef } from "react";
import { Dialog } from "radix-ui";
import { X } from "lucide-react";
import { useOtpFlow } from "@/features/auth/hooks/useOtpFlow";
import { IdentityForm } from "@/features/auth/components/identity-form";
import OtpSection from "@/features/auth/components/otp-section";
import AuthLogo from "@/features/auth/components/auth-logo";
import { useMergeGuestCart } from "@/features/cart/hooks/use-cart-actions";
import { getUserFacingError } from "@/shared/utils/user-facing-error";

export default function LoginModal({
  onAuthenticated, onVerifying = () => {}, onCancel,
  description = "برای ادامه، وارد حساب کاربری شوید.",
  completionMessage = "ورود انجام شد؛ در حال آماده‌سازی…",
}: {
  onAuthenticated: () => void;
  onVerifying?: () => void;
  onCancel: () => void;
  description?: string;
  completionMessage?: string;
}) {
  const otp = useOtpFlow();
  const { mutateAsync: mergeCart } = useMergeGuestCart();
  const transfer = useRef<Promise<unknown> | null>(null);
  useEffect(() => {
    if (otp.step !== "LOGGED_IN") return;
    let active = true;
    // Preserve the usual guest-cart transfer without navigating away from this search.
    const pending = (transfer.current ??= mergeCart().catch(() => undefined));
    void pending.then(() => { if (active) onAuthenticated(); });
    return () => { active = false; };
  }, [otp.step, mergeCart, onAuthenticated]);
  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onCancel(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="modal-backdrop fixed inset-0 z-[100]" />
        <Dialog.Content dir="rtl" className="fixed top-1/2 left-1/2 z-[101] max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl bg-white p-6 text-neutral-900 shadow-xl focus:outline-none sm:p-8">
          <div className="mb-5 flex items-center justify-between gap-4">
            <Dialog.Title className="text-mobile-h6 text-neutral-1000 lg:text-desktop-h6">ورود / ثبت‌نام</Dialog.Title>
            <Dialog.Close asChild>
              <button type="button" aria-label="بستن ورود" className="rounded-lg p-1 text-primary-600 focus-visible:outline-2 focus-visible:outline-primary-500"><X size={20} /></button>
            </Dialog.Close>
          </div>
          <Dialog.Description className="text-mobile-body-s mb-6 leading-7 text-neutral-800 lg:text-desktop-body-s">
            {description}
          </Dialog.Description>
          {otp.step === "ENTER_IDENTIFIER" && (
            <div className="flex flex-col items-center gap-6">
              <AuthLogo />
              <IdentityForm onSuccess={otp.sendOtp} loading={otp.isSending} />
            </div>
          )}
          {otp.step === "OTP_SENT" && (
            <>
              <OtpSection identifier={otp.identifier} onSubmit={(code) => { onVerifying(); otp.verify(code); }}
                onResend={otp.resend} loading={otp.isVerifying} isResending={otp.isResending}
                resendTimer={otp.resendTimer} canResend={otp.canResend} />
              <button type="button" disabled={otp.isVerifying} onClick={otp.reset} className="text-mobile-label-m mt-5 text-primary-600">تغییر شماره تلفن</button>
            </>
          )}
          {otp.error && otp.step !== "LOGGED_IN" && <p role="alert" className="text-mobile-body-s mt-4 leading-6 text-error">{getUserFacingError(otp.error)}</p>}
          {otp.step === "LOGGED_IN" && <p role="status" className="text-mobile-body-s py-6 text-center text-neutral-800">{completionMessage}</p>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
