"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { formatPanelMoney } from "@/features/user-panel/utils/panel-display.utils";
import { useRemittances } from "../hooks/use-remittances";
import type { RemittancePayment } from "../schemas/remittance-payment.schema";
import { formatRemittanceToman } from "../utils/remittance-money";
import styles from "./remittance-mobile-payment.module.css";
import RemittancePaymentCountdown from "./remittance-payment-countdown";

export default function RemittanceMobilePayment({
  trackingCode, payment, pending, allReady, error,
}: {
  trackingCode: string;
  payment: RemittancePayment;
  pending: boolean;
  allReady: boolean;
  error?: string;
}) {
  const barRef = useRef<HTMLElement>(null);
  const remittances = useRemittances();
  const remittance = remittances.data?.find(item => item.tracking_code === trackingCode);
  const currencyName = payment.currency.toLowerCase() === "aed" ? "درهم" : "یوان";

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const update = () => document.body.style.setProperty(
      "--remittance-mobile-payment-height", Math.ceil(bar.getBoundingClientRect().height) + "px",
    );
    update();
    const observer = new ResizeObserver(update);
    observer.observe(bar);
    return () => {
      observer.disconnect();
      document.body.style.removeProperty("--remittance-mobile-payment-height");
    };
  }, []);

  return <section ref={barRef} aria-label="خلاصه پرداخت حواله" dir="rtl"
    className={styles.bar + " fixed inset-x-0 bottom-0 z-[60] border border-white bg-white/40 px-4 pt-2 pb-[calc(8px+env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(0,0,0,0.06)] inset-shadow-[0_1px_0] inset-shadow-white/40 lg:hidden"}>
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <dl className="space-y-2 text-mobile-caption leading-5 text-neutral-800">
        <div className="flex flex-wrap items-center gap-1">
          <dt>نرخ حواله هر {currencyName}:</dt>
          <dd>{payment.total_amount === null ? "هنوز اعلام نشده" : formatPanelMoney(payment.total_amount, "TOMAN")}</dd>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <dt>مبلغ حواله:</dt>
          <dd>{remittance
            ? formatPanelMoney(remittance.total_amount, payment.currency.toUpperCase())
            : remittances.isPending ? "در حال دریافت…" : "در دسترس نیست"}</dd>
        </div>
        <div className="flex flex-wrap items-center gap-1 text-mobile-label-m text-neutral-900">
          <dt>مبلغ کل پرداختی:</dt>
          <dd>{formatRemittanceToman(payment.payable_amount_irr)}</dd>
        </div>
      </dl>
      {error && <p role="alert" className="text-mobile-body-s leading-6 text-error">{error}</p>}
      <div>
      <Button type="submit" disabled={pending || !allReady}
        className="h-10 w-full text-mobile-label-l text-white disabled:bg-neutral-500">
        {pending ? "در حال ارسال…" : "ارسال رسید"}
      </Button>
        <RemittancePaymentCountdown expireTime={payment.expire_time} />
      </div>
    </div>
  </section>;
}
