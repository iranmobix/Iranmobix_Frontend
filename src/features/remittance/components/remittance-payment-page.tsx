"use client";

import { useState } from "react";
import axios from "axios";
import { useQuery } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import LoginModal from "@/features/auth/components/login-modal";
import { useAccessToken } from "@/features/auth/hooks/use-access-token";
import { tokenStorage } from "@/features/auth/utils/token-storage";
import PageLoading from "@/shared/components/page-loading";
import { getUserFacingError } from "@/shared/utils/user-facing-error";
import { loadRemittancePayment } from "../services/remittance-payment.service";
import RemittancePaymentForm from "./remittance-payment-form";
import RemittanceProgress from "./remittance-progress";

export default function RemittancePaymentPage({ trackingCode }: { trackingCode: string }) {
  const access = useAccessToken();
  const sessionId = access ? tokenStorage.getSessionId() : null;
  const [loginOpen, setLoginOpen] = useState(true);
  const query = useQuery({
    queryKey: ["customer-hawala", "payment", sessionId, trackingCode],
    queryFn: ({ signal }) => loadRemittancePayment(trackingCode, signal),
    enabled: Boolean(sessionId),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });
  const unavailable = axios.isAxiosError(query.error) && query.error.response?.status === 409;

  return <div dir="rtl" className="min-h-[75vh] bg-neutral-50 px-2 py-4 sm:px-6 sm:py-8 lg:px-10">
    <div className="mx-auto max-w-[1360px]">
      <div className="hidden lg:block"><RemittanceProgress currentStep={3} /></div>
      <h1 className="sr-only">پرداخت و ثبت رسید حواله {trackingCode}</h1>
      {!access ? <section className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-xl bg-white p-6">
        <ShieldCheck size={40} className="text-primary-400" aria-hidden="true" />
        <p className="text-mobile-body-m text-neutral-900">برای مشاهده اطلاعات پرداخت وارد حساب کاربری شوید.</p>
        <Button onClick={() => setLoginOpen(true)}>ورود به حساب کاربری</Button>
        {loginOpen && <LoginModal onAuthenticated={() => setLoginOpen(false)} onCancel={() => setLoginOpen(false)}
          description="برای مشاهده اطلاعات پرداخت این حواله، وارد حساب کاربری شوید." />}
      </section> : query.isPending ? <PageLoading title="در حال دریافت اطلاعات پرداخت" description="مبلغ و حساب‌های مقصد حواله در حال دریافت هستند." /> :
      query.isError || !query.data ? <section role="alert" className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-xl bg-white p-6 text-center">
        <p className="text-mobile-body-m leading-8 text-neutral-900">{unavailable ? "پرداخت این حواله در وضعیت فعلی امکان‌پذیر نیست. وضعیت حواله را در پنل بررسی کنید یا با کارشناس تماس بگیرید." : getUserFacingError(query.error, "دریافت اطلاعات پرداخت انجام نشد. دوباره تلاش کنید.")}</p>
        <Button variant="secondary" onClick={() => void query.refetch()}>بررسی دوباره</Button>
      </section> : <RemittancePaymentForm key={sessionId + ":" + trackingCode} trackingCode={trackingCode}
        sessionId={sessionId!} payment={query.data.payment} initialDrafts={query.data.drafts} />}
    </div>
  </div>;
}
