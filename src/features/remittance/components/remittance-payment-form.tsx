"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import axios from "axios";
import { useRemittanceExpiry } from "../hooks/use-remittance-expiry";
import { RemittanceExpiredError } from "../utils/remittance-expiry";
import RemittancePaymentUnavailable from "./remittance-payment-unavailable";
import { Dialog } from "radix-ui";
import { useQueryClient } from "@tanstack/react-query";
import { Check, CheckCircle2, FileCheck2, FilePlus2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatPanelMoney } from "@/features/user-panel/utils/panel-display.utils";
import { getUserFacingError } from "@/shared/utils/user-facing-error";
import { REMITTANCES_QUERY_KEY } from "../hooks/use-remittances";
import { submitRemittanceReceipts, validateCardReceipts } from "../services/remittance-payment.service";
import { validateReceiptFile } from "../schemas/remittance-payment.schema";
import type { CardReceiptDraft, RemittancePayment, RemittanceReceiptResult } from "../schemas/remittance-payment.schema";
import { formatRemittanceToman, remittanceTomanValue } from "../utils/remittance-money";
import RemittanceReceiptDownload from "./remittance-receipt-download";
import RemittanceMobilePayment from "./remittance-mobile-payment";
import RemittancePaymentCountdown from "./remittance-payment-countdown";

export default function RemittancePaymentForm({ trackingCode, sessionId, payment, initialDrafts }: {
  trackingCode: string; sessionId: string; payment: RemittancePayment; initialDrafts: CardReceiptDraft[];
}) {
  const id = useId();
  const client = useQueryClient();
  const [drafts, setDrafts] = useState(initialDrafts);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<RemittanceReceiptResult | null>(null);
  const [copyNotice, setCopyNotice] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const submitting = useRef(false);
  const expired = useRemittanceExpiry(payment.expire_time);
  const [unavailable, setUnavailable] = useState<"expired" | "blocked" | null>(null);

  const update = (index: number, patch: Partial<CardReceiptDraft>) => {
    setDrafts(current => current.map((draft, position) => position === index ? { ...draft, ...patch } : draft));
    setErrors(current => ({ ...current, [drafts[index].cardCode]: "", form: "" }));
  };
  const addFiles = (index: number, files: File[]) => {
    const error = files.map(validateReceiptFile).find(Boolean);
    if (error) {
      setErrors(current => ({ ...current, [drafts[index].cardCode]: error }));
      return;
    }
    update(index, { attachments: [...drafts[index].attachments, ...files.map(file => ({ kind: "new" as const, file }))] });
  };
  const copy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopyNotice(label + " کپی شد.");
    } catch {
      setCopyNotice("کپی خودکار انجام نشد. " + label + " را انتخاب و کپی کنید.");
    }
  };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting.current || expired || unavailable) return;
    const validation = validateCardReceipts(drafts);
    if (Object.keys(validation).length) { setErrors(validation); return; }
    submitting.current = true;
    setPending(true);
    setErrors({});
    try {
      setResult(await submitRemittanceReceipts(trackingCode, drafts, sessionId, payment.expire_time));
      void client.invalidateQueries({ queryKey: REMITTANCES_QUERY_KEY });
    } catch (issue) {
      if (issue instanceof RemittanceExpiredError) setUnavailable("expired");
      else if (axios.isAxiosError(issue) && issue.response?.status === 409) setUnavailable("blocked");
      setErrors({ form: getUserFacingError(issue, "ثبت رسید انجام نشد. اطلاعات فرم شما حفظ شده است؛ دوباره تلاش کنید.") });
    } finally {
      submitting.current = false;
      setPending(false);
    }
  };

  if (result) return <section role="status" className="mx-auto flex max-w-xl flex-col items-center gap-4 rounded-lg bg-white p-6 text-center sm:p-10">
    <CheckCircle2 size={48} className="text-success" aria-hidden="true" />
    <h2 className="text-mobile-h6 text-neutral-1000">رسیدهای شما ثبت شد</h2>
    <p className="text-mobile-body-m leading-8 text-neutral-800">رسیدهای پرداخت برای بررسی ارسال شدند. وضعیت تأیید پرداخت را از بخش حواله‌های ارزی پیگیری کنید.</p>
    {result.status.title && <p className="rounded-full bg-primary-50 px-4 py-2 text-mobile-label-m text-primary-700">{result.status.title}</p>}
    <Button asChild className="mt-2 w-full"><Link href="/panel?section=remittances">مشاهده حواله در پنل کاربری</Link></Button>
  </section>;

  if (expired || unavailable) return <RemittancePaymentUnavailable expired={expired || unavailable === "expired"} />;

  const currencyName = ({ cny: "یوان چین", aed: "درهم امارات" } as Record<string, string>)[payment.currency.toLowerCase()] ?? payment.currency;
  const validation = validateCardReceipts(drafts);
  const allReady = Object.keys(validation).length === 0;
  const selected = editing === null ? null : { index: editing, card: payment.card[editing], draft: drafts[editing] };

  return <>
    <form onSubmit={submit} noValidate className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
      <fieldset disabled={pending} className="min-w-0 rounded-lg bg-white p-3 lg:p-4">
        <legend className="sr-only">کارت‌های پرداخت و رسیدهای حواله</legend>
        <p className="mb-4 text-justify text-mobile-body-s leading-relaxed text-neutral-800 lg:mb-5 lg:text-right lg:text-desktop-body-s lg:leading-7">مبلغ هر کارت را مطابق اطلاعات زیر واریز کنید، سپس رسید همان تراکنش را بارگذاری کنید و پس از بارگذاری همه رسیدها دکمه ارسال را بزنید.</p>
        <div className="space-y-2 lg:space-y-4">
          {payment.card.map((card, index) => {
            const ready = !validation[card.payment_card_code];
            const account = card.card_number.replace(/\s+/g, "");
            const accountLabel = /^IR/i.test(account) ? "شبا" : "شماره کارت";
            const amount = remittanceTomanValue(card.amount);
            const formattedAccount = /^IR/i.test(account)
              ? ["IR", account.slice(2, 4), ...(account.slice(4).match(/.{1,4}/g) ?? [])].join(" ")
              : account.match(/.{1,4}/g)?.join(" ");
            const uploadButton = <Button type="button" onClick={() => setEditing(index)}
              className={"h-auto w-fit px-2 py-1 text-mobile-label-m text-neutral-50 lg:h-10 lg:w-full lg:px-3 lg:py-0 lg:text-desktop-label-l " + (ready ? "bg-success hover:bg-success/90" : "")}
              aria-label={(ready ? "ویرایش رسید کارت " : "بارگذاری رسید کارت ") + (index + 1)}>
              {ready ? "بارگذاری شده" : "بارگذاری رسید"}
              {ready && <Check size={16} className="text-white" aria-hidden="true" />}
            </Button>;
            const accountButton = <button type="button" onClick={() => void copy(account, accountLabel)}
              title={"کپی " + accountLabel} aria-label={"کپی " + accountLabel}
              className="block w-full cursor-pointer rounded text-left text-mobile-label-l text-primary-500 focus-visible:outline-2 focus-visible:outline-primary-300 lg:w-auto lg:text-start lg:text-desktop-label-l">
              <bdi dir="ltr" className="whitespace-nowrap lg:whitespace-normal lg:break-all">{formattedAccount}</bdi>
            </button>;
            return <section key={card.payment_card_code} aria-labelledby={id + "-card-" + index}>
              <div className="flex flex-col gap-4 rounded-md border border-neutral-300 p-2 lg:hidden">
                <div className="flex items-center justify-between gap-2">
                  <h2 id={id + "-card-" + index} className="shrink-0 text-mobile-label-m text-neutral-1000">کارت {(index + 1).toLocaleString("fa-IR")}</h2>
                  <button type="button" disabled={amount === null} onClick={() => amount !== null && void copy(amount, "مبلغ به تومان")}
                    title="کپی مبلغ به تومان" aria-label="کپی مبلغ به تومان"
                    className="cursor-pointer rounded text-left text-mobile-label-m text-neutral-900 focus-visible:outline-2 focus-visible:outline-primary-300">
                    {formatRemittanceToman(card.amount)}
                  </button>
                </div>
                {accountButton}
                <div className="flex items-center justify-between gap-3 text-mobile-body-s text-neutral-900">
                  <span>{card.recipient_name}</span>
                  {card.bank_name && <span className="shrink-0">{card.bank_name}</span>}
                </div>
                <div className="flex justify-end">{uploadButton}</div>
              </div>
              <div className="hidden lg:block">
                <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)_minmax(0,0.9fr)_auto_auto] items-center gap-3 rounded-md border border-neutral-300 p-2">
                  <button type="button" disabled={amount === null} onClick={() => amount !== null && void copy(amount, "مبلغ به تومان")}
                    title="کپی مبلغ به تومان" aria-label="کپی مبلغ به تومان"
                    className="min-w-0 cursor-pointer rounded text-right text-desktop-label-l text-neutral-900 focus-visible:outline-2 focus-visible:outline-primary-300">
                    {formatRemittanceToman(card.amount)}
                  </button>
                  <div className="min-w-0">{accountButton}</div>
                  <p className="min-w-0 text-desktop-label-l text-neutral-900">{card.recipient_name}</p>
                  <p className="text-desktop-label-l text-neutral-900">{card.bank_name}</p>
                  {uploadButton}
                </div>
              </div>
              {errors[card.payment_card_code] && <p role="alert" className="col-span-2 mt-2 text-mobile-body-s text-error">{errors[card.payment_card_code]}</p>}
            </section>;
          })}
        </div>
      </fieldset>

      <aside className="hidden rounded-lg bg-white p-4 lg:block">
        <h2 className="sr-only">خلاصه پرداخت حواله</h2>
        <dl className="hidden space-y-4 text-neutral-800 lg:block lg:text-desktop-body-s">
          <div className="flex flex-wrap justify-between gap-2"><dt>نوع حواله</dt><dd>{currencyName}</dd></div>
          <div className="flex flex-wrap justify-between gap-2"><dt>نرخ هر واحد ارز</dt><dd>{payment.total_amount === null ? "ثبت نشده" : formatPanelMoney(payment.total_amount, "TOMAN")}</dd></div>
          <div className="flex flex-wrap justify-between gap-2 text-mobile-label-l text-neutral-900 lg:text-desktop-label-l"><dt>مبلغ کل پرداختی</dt><dd>{formatRemittanceToman(payment.payable_amount_irr)}</dd></div>
        </dl>
        {errors.form && <p role="alert" className="mt-4 text-mobile-body-s leading-7 text-error">{errors.form}</p>}
        <Button type="submit" disabled={pending || !allReady} className="h-10 w-full text-mobile-body-m text-white disabled:bg-neutral-500 lg:mt-5 lg:text-desktop-body-m">{pending ? "در حال ارسال…" : "ارسال"}</Button>
        <RemittancePaymentCountdown expireTime={payment.expire_time} />
      </aside>
      <RemittanceMobilePayment trackingCode={trackingCode} payment={payment} pending={pending} allReady={allReady} error={errors.form} />
    </form>
    {copyNotice && <p role="status" className="mt-4 text-mobile-body-s text-neutral-800">{copyNotice}</p>}
    <Dialog.Root open={selected !== null} onOpenChange={open => { if (!open) setEditing(null); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="modal-backdrop fixed inset-0 z-[100]" />
        <Dialog.Content dir="rtl" className="fixed top-1/2 left-1/2 z-[101] max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg bg-white p-4 text-neutral-900 shadow-xl sm:p-5">
          <Dialog.Title className="sr-only">بارگذاری رسید کارت {selected ? (selected.index + 1).toLocaleString("fa-IR") : ""}</Dialog.Title>
          <Dialog.Close className="absolute top-2 left-2 cursor-pointer rounded p-1 text-neutral-700 focus-visible:outline-2 focus-visible:outline-primary-300" aria-label="بستن"><X size={16} /></Dialog.Close>
          <Dialog.Description className="mb-5 px-4 pt-2 text-center text-mobile-body-s leading-7 text-neutral-900 lg:text-desktop-body-s">به یکی از دو روش زیر رسید را برای ما ارسال کنید.</Dialog.Description>
          {selected && <fieldset disabled={pending} className="min-w-0">
            <legend className="sr-only">رسید این کارت</legend>
            <div className="space-y-3">
              {(selected.draft.messages.length ? selected.draft.messages : [""]).map((message, messageIndex) =>
                <div key={messageIndex}>
                  <label htmlFor={id + "-message-" + messageIndex} className="mb-2 block text-mobile-label-m text-neutral-800 lg:text-desktop-label-m">جایگذاری رسید متنی</label>
                  <textarea id={id + "-message-" + messageIndex} value={message} maxLength={20000} rows={4}
                    onChange={event => { const messages = selected.draft.messages.length ? [...selected.draft.messages] : [""]; messages[messageIndex] = event.target.value; update(selected.index, { messages }); }}
                    className="min-h-24 w-full resize-y rounded-md border border-neutral-300 p-3 text-mobile-body-s text-neutral-900 outline-none focus:border-primary-500 lg:text-desktop-body-s" />
                </div>)}
            </div>
            <p id={id + "-upload-label"} className="mt-4 mb-2 text-mobile-label-m text-neutral-800 lg:text-desktop-label-m">بارگذاری رسید پرداخت</p>
            <input id={id + "-files"} type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf" className="peer sr-only"
              aria-labelledby={id + "-upload-label"} aria-describedby={id + "-file-help"}
              onChange={event => { addFiles(selected.index, Array.from(event.target.files ?? [])); event.target.value = ""; }} />
            <div className="flex min-h-36 flex-col items-center justify-center rounded-md border border-dashed border-primary-300 p-4 text-center text-mobile-body-s text-neutral-800 peer-focus-visible:outline-2 peer-focus-visible:outline-primary-500 lg:text-desktop-body-s"
              onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); if (!pending) addFiles(selected.index, Array.from(event.dataTransfer.files)); }}>
              {selected.draft.attachments.length > 0 ? <ul className="w-full space-y-4" aria-label="فایل‌های رسید انتخاب‌شده">{selected.draft.attachments.map((attachment, fileIndex) =>
                <li key={fileIndex} className="relative flex min-w-0 flex-col items-center gap-2 px-7">
                  <label htmlFor={id + "-files"} className="cursor-pointer rounded focus-within:outline-2 focus-within:outline-primary-500" title="انتخاب فایل رسید دیگر">
                    <FileCheck2 size={44} strokeWidth={1.2} className="text-success" aria-hidden="true" />
                    <span className="sr-only">انتخاب فایل رسید دیگر</span>
                  </label>
                  <div className="w-full min-w-0 text-mobile-caption text-neutral-800">{attachment.kind === "existing" ?
                    <RemittanceReceiptDownload url={attachment.url} index={fileIndex} trackingCode={trackingCode} /> :
                    <bdi className="block truncate" title={attachment.file.name}>{attachment.file.name}</bdi>}</div>
                  <button type="button" onClick={() => update(selected.index, { attachments: selected.draft.attachments.filter((_, position) => position !== fileIndex) })}
                    className="absolute top-0 left-0 cursor-pointer rounded p-1 text-neutral-700 hover:text-error focus-visible:outline-2 focus-visible:outline-primary-300"
                    aria-label={"حذف رسید " + (fileIndex + 1)}><X size={15} /></button>
                </li>)}</ul> : <label htmlFor={id + "-files"} className="flex w-full cursor-pointer flex-col items-center gap-3">
                <FilePlus2 size={44} strokeWidth={1.2} className="text-primary-500" aria-hidden="true" />
                <span>برای بارگذاری فایل مورد نظر آن را داخل کادر بکشید یا<br /><span className="text-primary-500">برای انتخاب فایل از سیستم کلیک کنید.</span></span>
              </label>}
            </div>
            <p id={id + "-file-help"} className="mt-2 text-mobile-caption leading-6 text-neutral-800">فرمت‌های مجاز: JPG، JPEG، PNG، WEBP و PDF — حداکثر حجم هر فایل: ۱۰ مگابایت</p>
            {errors[selected.draft.cardCode] && <p role="alert" className="mt-3 text-mobile-body-s text-error">{errors[selected.draft.cardCode]}</p>}
            <p className="sr-only">این مرحله رسید کارت را آماده می‌کند. ثبت نهایی همه رسیدها با دکمه ارسال در صفحه پرداخت انجام می‌شود.</p>
            <Button type="button" disabled={Boolean(validation[selected.draft.cardCode])} className="mt-4 h-10 w-full text-desktop-body-m text-white disabled:bg-neutral-500" onClick={() => {
              const error = validateCardReceipts([selected.draft])[selected.draft.cardCode];
              if (error) { setErrors(current => ({ ...current, [selected.draft.cardCode]: error })); return; }
              setEditing(null);
            }}>ارسال</Button>
          </fieldset>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  </>;
}
