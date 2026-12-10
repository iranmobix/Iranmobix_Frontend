"use client";

import PageLoading from "@/shared/components/page-loading";
import { useEffect, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { useAccessToken } from "@/features/auth/hooks/use-access-token";
import { tokenStorage } from "@/features/auth/utils/token-storage";
import { getUserFacingError } from "@/shared/utils/user-facing-error";
import { finalizeOnlinePayment } from "../../services/online-payment.service";
import { onlinePaymentStorage, onlineReturnUrl } from "../../utils/online-payment.utils";
import CheckoutFinalizedOnlineOrder from "./checkout-finalized-online-order";
import CartSteps from "../cart-steps";

export default function CheckoutOnlineReturn({ paymentId }: { paymentId: number | null }) {
  const token = useAccessToken();
  const sessionId = token ? tokenStorage.getSessionId() : null;
  const scope = sessionId && paymentId ? sessionId + ":" + paymentId : null;
  const started = useRef<string | null>(null);
  const result = useMutation({
    mutationFn: ({ paymentId, sessionId }: { paymentId: number; sessionId: string }) =>
      finalizeOnlinePayment(paymentId, sessionId),
    retry: false,
    onSuccess: (data, input) => {
      if (tokenStorage.getSessionId() === input.sessionId && data.success && data.status === "finalized")
        onlinePaymentStorage.clear(data.payment_id);
    },
  });
  const { mutate } = result;
  const inScope = Boolean(scope && result.variables?.sessionId === sessionId && result.variables?.paymentId === paymentId);
  useEffect(() => {
    if (!scope || !sessionId || !paymentId || started.current === scope) return;
    started.current = scope;
    mutate({ paymentId, sessionId });
  }, [scope, sessionId, paymentId, mutate]);
  const loginUrl = "/login?returnTo=" + encodeURIComponent(paymentId ? onlineReturnUrl(paymentId) : "/cart");
  const loginRequired = !sessionId ||
    (inScope && axios.isAxiosError(result.error) && result.error.response?.status === 401);
  if (!loginRequired && inScope && result.data?.success && result.data.status === "finalized")
    return <CheckoutFinalizedOnlineOrder trackingCode={result.data.tracking_code} sessionId={sessionId!} />;
  return <div dir="rtl" className="min-h-screen bg-neutral-50 px-4 py-6">
    <div className="mx-auto max-w-3xl space-y-5">
      <CartSteps currentStep="payment" />
      <section className="space-y-4 rounded-lg bg-white p-6 text-sm leading-7">
        <h1 className="font-medium">نتیجه پرداخت آنلاین</h1>
        {!paymentId ? <p role="alert">شناسه پرداخت معتبر نیست.</p> : loginRequired ? <>
          <p>برای بررسی پرداخت وارد حساب صاحب سفارش شوید.</p>
          <Button asChild><Link href={loginUrl}>ورود به حساب</Link></Button>
        </> : <>
          {(!inScope || result.isPending) &&
            <PageLoading title="در حال بررسی و ثبت نهایی پرداخت" description="ابتدا نتیجه پرداخت از سرور بررسی می‌شود؛ لطفاً این صفحه را نبندید." />}
          {inScope && result.isError && <p role="alert" className="text-error">
            {getUserFacingError(result.error, "بررسی یا ثبت نهایی پرداخت انجام نشد؛ نتیجه را دوباره بررسی کنید.")}
          </p>}
          {inScope && !result.isPending && !result.data?.success &&
            <Button onClick={() => mutate({ paymentId, sessionId: sessionId! })}>بررسی مجدد نتیجه پرداخت</Button>}
        </>}
        <Link href="/cart" className="block text-primary-500">بازگشت به سبد خرید</Link>
      </section>
    </div>
  </div>;
}
