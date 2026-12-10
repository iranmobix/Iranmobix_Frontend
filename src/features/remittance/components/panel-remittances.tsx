"use client";

import BanknotesIcon from "@/features/user-panel/components/banknotes-icon";


import { useId, useState } from "react";
import Link from "next/link";
import { Dialog } from "radix-ui";
import { ArrowLeft, CalendarDays, Download, Plus, Search, UserRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import PageLoading from "@/shared/components/page-loading";
import { getUserFacingError } from "@/shared/utils/user-facing-error";
import { formatPanelDate, formatPanelMoney } from "@/features/user-panel/utils/panel-display.utils";
import { latinDigits } from "@/features/user-panel/utils/panel-form.utils";
import { useRemittances } from "../hooks/use-remittances";
import Status from "./remittance-status";
import PanelRemittanceCard from "./panel-remittance-card";
import { formatRemittanceToman } from "../utils/remittance-money";
import RemittanceReceiptDownload from "./remittance-receipt-download";

import { canOpenRemittancePayment, remittancePaymentPath } from "../utils/remittance-payment-path";

const normalizeSearch = (value: string) => latinDigits(value).toLowerCase().replace(/[\s,٬]/g, "").replace(/٫/g, ".");
function Price({ value }: { value: string | null }) {
  return <span>{value === null ? "اعلام نشده" : formatRemittanceToman(value)}</span>;
}

export default function PanelRemittances() {
  const id = useId();
  const query = useRemittances();
  const [search, setSearch] = useState("");
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const items = query.data ?? [];
  const searchTerm = normalizeSearch(search);
  const visible = items.filter(item => [item.tracking_code, item.total_amount,
    item.approved_final_price_irr === null ? "" : formatRemittanceToman(item.approved_final_price_irr)]
    .some(value => normalizeSearch(value).includes(searchTerm)));
  const selected = items.find(item => item.tracking_code === selectedCode);


  return <section aria-labelledby={id + "-heading"} dir="rtl">
    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-300 pb-4 sm:gap-4">
      <h1 id={id + "-heading"} className="text-mobile-h5 text-neutral-1000">حواله‌های ارزی</h1>
      <div className="flex shrink-0 items-center gap-2">
        <div className="relative hidden min-w-0 md:block md:w-72">
          <label htmlFor={id + "-search"} className="sr-only">جست‌وجوی کد پیگیری یا مبلغ حواله</label>
          <Search size={16} aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-primary-500" />
          <input id={id + "-search"} type="search" value={search} onChange={event => setSearch(event.target.value)}
            placeholder="جستجوی کد پیگیری یا مبلغ حواله"
            className="h-10 w-full rounded-md border border-neutral-300 bg-white pr-9 pl-3 text-mobile-caption text-neutral-800 outline-none placeholder:text-neutral-600 focus:border-primary-300" />
        </div>
        <Button asChild className="h-9 shrink-0 px-2 text-mobile-label-m text-white sm:h-10 sm:px-4 lg:text-desktop-label-m"><Link href="/remittance"><Plus size={16} />ثبت حواله جدید</Link></Button>
      </div>
    </header>
    <div className="mt-4 md:mt-6">
      {query.isPending ? <PageLoading title="در حال دریافت حواله‌ها" description="درخواست‌های حواله ارزی شما در حال دریافت هستند." /> :
      query.isError && !query.data ? <div role="alert" className="flex min-h-64 flex-col items-center justify-center gap-4 text-center">
        <BanknotesIcon size={40} className="text-primary-300" aria-hidden="true" />
        <p className="text-mobile-body-s text-neutral-800">{getUserFacingError(query.error, "دریافت حواله‌ها انجام نشد. دوباره تلاش کنید.")}</p>
        <Button type="button" onClick={() => void query.refetch()}>دریافت دوباره</Button>
      </div> : visible.length === 0 ? <div role="status" className="flex min-h-64 flex-col items-center justify-center gap-4 text-center">
        <BanknotesIcon size={44} className="text-primary-300" aria-hidden="true" />
        <p className="text-mobile-body-m text-neutral-900">{items.length ? "حواله‌ای با این کد پیگیری یا مبلغ پیدا نشد." : "هنوز حواله‌ای ثبت نکرده‌اید."}</p>
        {items.length ? <button type="button" onClick={() => setSearch("")} className="cursor-pointer rounded text-mobile-label-m text-primary-600">پاک کردن جست‌وجو</button> :
        <Link href="/remittance" className="inline-flex items-center gap-2 text-mobile-label-m text-primary-600">ثبت اولین حواله<ArrowLeft size={16} /></Link>}
      </div> : <>
        {query.isError && <p role="alert" className="mb-3 text-mobile-caption text-error">به‌روزرسانی انجام نشد. آخرین اطلاعات دریافتی نمایش داده می‌شود.</p>}
        <div className="space-y-2 md:hidden">
          {visible.map(item => <PanelRemittanceCard key={item.tracking_code} item={item} onDetails={() => setSelectedCode(item.tracking_code)} />)}
        </div>
        <div className="hidden overflow-x-auto rounded-md border border-primary-100 md:block">
          <table className="w-full min-w-[760px] border-collapse text-center text-desktop-label-m text-neutral-800">
            <caption className="sr-only">درخواست‌های حواله ارزی</caption>
            <thead className="text-desktop-label-m text-neutral-900">
              <tr>{["مبلغ حواله", "مبلغ پرداختی", "تاریخ", "کد پیگیری", "وضعیت", "جزئیات"].map(title =>
                <th scope="col" key={title} className="border-b border-primary-100 px-3 py-4 text-desktop-label-m whitespace-nowrap not-last:border-l">{title}</th>)}</tr>
            </thead>
            <tbody>{visible.map(item => <tr key={item.tracking_code} className="border-b border-primary-100 last:border-b-0">
              <td className="border-l border-primary-100 px-3 py-4 whitespace-nowrap"><bdi dir="ltr">{item.currency === "cny" ? "¥" : "AED"}{formatPanelMoney(item.total_amount, "")}</bdi></td>
              <td className="border-l border-primary-100 px-3 py-4 whitespace-nowrap"><Price value={item.approved_final_price_irr} /></td>
              <td className="border-l border-primary-100 px-3 py-4 whitespace-nowrap"><time dateTime={item.created_at}>{formatPanelDate(item.created_at)}</time></td>
              <td className="border-l border-primary-100 px-3 py-4 whitespace-nowrap"><bdi>{item.tracking_code}</bdi></td>
              <td className="border-l border-primary-100 px-2 py-3">{canOpenRemittancePayment(item) ? <Link href={remittancePaymentPath(item.tracking_code)} className="inline-block cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-primary-300" title="مشاهده اطلاعات پرداخت و ثبت رسید"><Status item={item} /></Link> : <Status item={item} />}</td>
              <td className="px-3 py-4"><button type="button" onClick={() => setSelectedCode(item.tracking_code)}
                className="cursor-pointer rounded text-desktop-label-m whitespace-nowrap text-primary-500 focus-visible:outline-2 focus-visible:outline-primary-300">مشاهده جزئیات</button></td>
            </tr>)}</tbody>
          </table>
        </div>
      </>}
    </div>
    <Dialog.Root open={Boolean(selected)} onOpenChange={open => { if (!open) setSelectedCode(null); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="modal-backdrop fixed inset-0 z-[100]" />
        <Dialog.Content dir="rtl" className="fixed top-1/2 left-1/2 z-[101] max-h-[85dvh] w-[calc(100%_-_2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg bg-white p-4 text-neutral-900 shadow-xl sm:p-5">
          <div className="mb-5 flex items-center gap-2">
            <Dialog.Close className="cursor-pointer rounded p-1 text-primary-500 focus-visible:outline-2 focus-visible:outline-primary-300" aria-label="بستن"><X size={18} /></Dialog.Close>
            <Dialog.Title className="text-mobile-label-l text-neutral-1000 lg:text-desktop-label-l">جزئیات حواله</Dialog.Title>
          </div>
          <Dialog.Description className="sr-only">اطلاعات کارشناس، وضعیت، کد پیگیری و مبالغ حواله انتخاب‌شده</Dialog.Description>
          {selected && <>
            <section aria-label="کارشناس و وضعیت حواله" className="grid gap-4 rounded-md border border-primary-100 p-3 sm:grid-cols-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-700" aria-hidden="true"><UserRound size={25} strokeWidth={1.5} /></span>
                <div className="min-w-0">
                  <p className="mb-1 text-mobile-body-s text-neutral-800 lg:text-desktop-body-s">کارشناس ثبت حواله</p>
                  <p className="text-mobile-label-m text-neutral-900 lg:text-desktop-label-m">{selected.assigned_expert?.mobile ?
                    <a href={"tel:" + selected.assigned_expert.mobile} className="cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-primary-300">{selected.assigned_expert.name}</a> :
                    selected.assigned_expert?.name || "هنوز تعیین نشده"}</p>
                </div>
              </div>
              <div className="flex min-w-0 flex-col gap-2 sm:items-end">
                <Status item={selected} showCheck />
                <p className="flex flex-wrap items-center gap-1 text-mobile-body-s text-neutral-800 lg:text-desktop-body-s"><span>کد پیگیری:</span><bdi className="break-all text-neutral-900">{selected.tracking_code}</bdi></p>
              </div>
            </section>
            <dl className="mt-4 grid grid-cols-1 gap-x-4 gap-y-3 rounded-md border border-primary-100 p-3 text-mobile-body-s text-neutral-800 min-[400px]:grid-cols-2 lg:text-desktop-body-s">
              <div className="flex flex-wrap items-center gap-1"><dt>مبلغ حواله:</dt><dd className="text-mobile-label-m text-neutral-900 lg:text-desktop-label-m"><bdi dir="ltr">{selected.currency === "cny" ? "¥" : "AED"}{formatPanelMoney(selected.total_amount, "")}</bdi></dd></div>
              <div className="flex items-center gap-2 min-[400px]:justify-end"><dt className="sr-only">تاریخ ثبت</dt><CalendarDays size={15} aria-hidden="true" /><dd className="text-neutral-900"><time dateTime={selected.created_at}>{formatPanelDate(selected.created_at)}</time></dd></div>
              <div className="flex flex-wrap items-center gap-1"><dt>مبلغ پرداختی:</dt><dd className="text-neutral-900"><Price value={selected.approved_final_price_irr} /></dd></div>
              <div className="flex flex-wrap items-center gap-1 min-[400px]:justify-end"><dt>نرخ این حواله ({selected.currency.toUpperCase()}):</dt><dd>اعلام نشده</dd></div>
            </dl>
            <section className="mt-5 flex flex-wrap items-center justify-center gap-2" aria-label="رسید صرافی">
              {selected.broker_receipts?.length ? selected.broker_receipts.map((file, index) =>
                <RemittanceReceiptDownload key={file.url} url={file.url} index={index} trackingCode={selected.tracking_code}
                  label={"دریافت رسید صرافی" + (selected.broker_receipts!.length > 1 ? " " + (index + 1).toLocaleString("fa-IR") : "")}
                  className="border-primary-500 text-primary-600" />) :
                <Button type="button" variant="secondary" disabled className="h-10 text-mobile-label-m" title="رسید صرافی هنوز آماده نشده است"><Download size={16} aria-hidden="true" />دریافت رسید صرافی</Button>}
            </section>
          </>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  </section>;
}
