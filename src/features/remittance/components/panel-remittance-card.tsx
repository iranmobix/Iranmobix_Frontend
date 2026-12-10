"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays, Check, Copy } from "lucide-react";
import { formatPanelDate, formatPanelMoney } from "@/features/user-panel/utils/panel-display.utils";
import type { RemittanceProfile } from "../schemas/remittance-profile.schema";
import { formatRemittanceToman } from "../utils/remittance-money";
import { canOpenRemittancePayment, remittancePaymentPath } from "../utils/remittance-payment-path";
import RemittanceStatus from "./remittance-status";

export default function PanelRemittanceCard({ item, onDetails }: { item: RemittanceProfile; onDetails: () => void }) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(item.tracking_code);
      setCopied(true);
      setCopyError("");
    } catch {
      setCopyError("کپی خودکار انجام نشد. کد پیگیری را انتخاب و کپی کنید.");
    }
  };
  const unpaid = ["pending", "pending_review", "under_review", "reviewing", "submitted"].includes(item.status.code) || canOpenRemittancePayment(item);

  return <article aria-label={"حواله " + item.tracking_code} className="space-y-4 rounded-lg border border-primary-100 bg-white p-2 text-mobile-caption text-neutral-800">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="flex items-center gap-1 text-mobile-label-m text-primary-800">حواله <bdi dir="ltr">{item.currency === "cny" ? "¥" : "AED"}{formatPanelMoney(item.total_amount, "")}</bdi></h2>
      {canOpenRemittancePayment(item) ? <Link href={remittancePaymentPath(item.tracking_code)} title="مشاهده اطلاعات پرداخت و ثبت رسید"
        className="cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-primary-300"><RemittanceStatus item={item} compact /></Link> :
        <RemittanceStatus item={item} compact />}
    </header>
    <dl className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <dt className="shrink-0">مبلغ پرداختی</dt>
        <dd className="text-left">{item.approved_final_price_irr === null ? unpaid ? "پرداخت نشده" : "اعلام نشده" : formatRemittanceToman(item.approved_final_price_irr)}</dd>
      </div>
      <div className="flex items-center justify-between gap-3">
        <dt className="shrink-0">کد پیگیری</dt>
        <dd className="min-w-0 max-w-[70%]">
          <button type="button" onClick={() => void copyCode()} dir="ltr" title={item.tracking_code} aria-label={"کپی کد پیگیری " + item.tracking_code}
            className="flex min-w-0 max-w-full cursor-pointer items-center gap-1 rounded text-neutral-800 focus-visible:outline-2 focus-visible:outline-primary-300">
            {copied ? <Check size={14} className="shrink-0 text-success" aria-hidden="true" /> : <Copy size={14} className="shrink-0" aria-hidden="true" />}
            <bdi className="select-all truncate">{item.tracking_code}</bdi>
          </button>
          <span role="status" className="sr-only">{copied ? "کد پیگیری کپی شد." : ""}</span>
        </dd>
      </div>
    </dl>
    <footer className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2"><CalendarDays size={14} aria-hidden="true" /><time dateTime={item.created_at}>{formatPanelDate(item.created_at)}</time></div>
      <button type="button" onClick={onDetails} className="inline-flex cursor-pointer items-center gap-1 rounded text-mobile-caption text-primary-500 focus-visible:outline-2 focus-visible:outline-primary-300">
        جزئیات<ArrowLeft size={14} aria-hidden="true" />
      </button>
    </footer>
    {copyError && <p role="alert" className="text-mobile-caption text-error">{copyError}</p>}
  </article>;
}
