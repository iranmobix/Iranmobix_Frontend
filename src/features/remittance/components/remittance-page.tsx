"use client";

import { useCallback, useId, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { REMITTANCES_QUERY_KEY } from "../hooks/use-remittances";
import axios from "axios";
import LoginModal from "@/features/auth/components/login-modal";
import { tokenStorage } from "@/features/auth/utils/token-storage";
import { Dialog } from "radix-ui";
import { Check, FilePlus2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import chinaFlag from "@/features/product/assets/china.svg";
import emiratesFlag from "@/features/header/assets/flagpack_ae.svg";
import { getUserFacingError } from "@/shared/utils/user-facing-error";
import { remittanceService, validateRemittance } from "../services/remittance.service";
import type { RemittanceCurrency, RemittanceDraft, RemittanceReceipt, RemittanceRequest } from "../types/remittance.types";
import styles from "./remittance-page.module.css";
import RemittanceProgress from "./remittance-progress";

const currencies = {
  CNY: { title: "حواله یوان چین (CNY)", country: "چین", prefix: "+86", flag: chinaFlag, file: "Alipay", placeholder: "به زبان چینی وارد کنید." },
  AED: { title: "حواله درهم امارات (AED)", country: "امارات", prefix: "+971", flag: emiratesFlag, file: "ID card", placeholder: "نام گیرنده را وارد کنید." },
} as const;
const instructions = [
  "ابتدا ورود/ثبت‌نام کنید.",
  "اطلاعات حساب مقصد را در فرم روبه‌رو وارد کنید.",
  "طی ساعات ۱۱ الی ۱۴ روزهای کاری، کارشناسان نرخ حواله را از طریق پیامک یا نوتیفیکیشن همین سایت به شما اعلام می‌کنند.",
  "طی سه ساعت اعلام شده، مبلغ اعلام شده را به حساب یا حساب‌های اعلام شده توسط کارشناسان واریز کنید.",
  "رسید پرداخت را در لینکی که برایتان ارسال می‌کنیم آپلود کنید.",
  "پس از تأیید رسید شما توسط کارشناس، حواله بسته می‌شود و رسید صرافی در پنل کاربری شما در قسمت حواله‌های ارزی قابل مشاهده خواهد بود.",
];
const emptyDraft = (): RemittanceDraft => ({ recipientName: "", recipientPhone: "", amount: "", attachment: null });

export default function RemittancePage() {
  const id = useId();
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const [currency, setCurrency] = useState<RemittanceCurrency>("CNY");
  const [drafts, setDrafts] = useState({ CNY: emptyDraft(), AED: emptyDraft() });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [receipt, setReceipt] = useState<RemittanceReceipt | null>(null);
  const config = currencies[currency];
  const draft = drafts[currency];
  const update = (patch: Partial<RemittanceDraft>) => {
    setDrafts(current => ({ ...current, [currency]: { ...current[currency], ...patch } }));
    setErrors({});
  };
  const loginRequest = useRef<RemittanceRequest | null>(null);
  const submitting = useRef(false);
  const [loginOpen, setLoginOpen] = useState(false);

  const sendRequest = useCallback(async (request: RemittanceRequest) => {
    if (submitting.current) return;
    submitting.current = true;
    setPending(true);
    setErrors({});
    try {
      setReceipt(await remittanceService.submit(request));
      void queryClient.invalidateQueries({ queryKey: REMITTANCES_QUERY_KEY });
    } catch (error) {
      setErrors({ form: getUserFacingError(error, "ثبت درخواست انجام نشد. دوباره تلاش کنید.") });
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        loginRequest.current = request;
        setLoginOpen(true);
      }
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }, [queryClient]);

  const onAuthenticated = useCallback(() => {
    setLoginOpen(false);
    const request = loginRequest.current;
    loginRequest.current = null;
    if (request) void sendRequest(request);
  }, [sendRequest]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const request = { ...draft, currency };
    const result = validateRemittance(request);
    if (!result.success) {
      setErrors(Object.fromEntries(result.error.issues.map(issue => [String(issue.path[0]), issue.message])));
      return;
    }
    if (!tokenStorage.getAccessToken()) {
      loginRequest.current = request;
      setLoginOpen(true);
      return;
    }
    void sendRequest(request);
  };
  const errorFor = (field: string) => errors[field] ? <p id={id + "-" + field + "-error"} role="alert" className={styles.error}>{errors[field]}</p> : null;

  return (
    <div dir="rtl" className={styles.page}>
      <RemittanceProgress currentStep={1} />
      <div className={styles.layout}>
        <section className={styles.introduction} aria-labelledby="remittance-heading">
          <h1 id="remittance-heading">پرداخت آسان حواله‌های ارزی فقط با چند کلیک</h1>
          <p>از علی‌پی و ویچت‌پی در چین تا واریز بانکی در امارات، مبلغ سفارش را به دست فروشنده‌تان می‌رسانیم.</p>
        </section>

        <section className={styles.card} aria-label="فرم درخواست حواله ارزی">
          <div className={styles.tabs} role="tablist" aria-label="نوع ارز حواله">
            {(Object.keys(currencies) as RemittanceCurrency[]).map(code => (
              <button key={code} type="button" role="tab" id={id + "-tab-" + code}
                aria-selected={currency === code} aria-controls={id + "-panel"} disabled={pending}
                tabIndex={currency === code ? 0 : -1}
                onKeyDown={event => {
                  if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
                    event.preventDefault();
                    const next = event.key === "Home" ? "CNY" : event.key === "End" ? "AED" : currency === "CNY" ? "AED" : "CNY";
                    setCurrency(next);
                    setErrors({});
                    document.getElementById(id + "-tab-" + next)?.focus();
                  }
                }}
                onClick={() => { setCurrency(code); setErrors({}); }}>
                {currencies[code].title}
              </button>
            ))}
          </div>
          <form id={id + "-panel"} role="tabpanel" aria-labelledby={id + "-tab-" + currency} onSubmit={submit} noValidate>
            <fieldset disabled={pending} className={styles.fields}>
              <legend className="sr-only">{config.title}</legend>
              {currency === "CNY" && <div className={styles.recipient}>
                <div>
                  <label htmlFor={id + "-name"}><span aria-hidden="true">*</span>نام گیرنده</label>
                  <input id={id + "-name"} value={draft.recipientName} onChange={event => update({ recipientName: event.target.value })}
                    placeholder={config.placeholder} required maxLength={150} autoComplete="off"
                    aria-invalid={Boolean(errors.recipientName)} aria-describedby={errors.recipientName ? id + "-recipientName-error" : undefined} />
                  {errorFor("recipientName")}
                </div>
                <div>
                  <label htmlFor={id + "-phone"}><span aria-hidden="true">*</span>شماره تماس گیرنده</label>
                  <div className={styles.phone}>
                    <input id={id + "-phone"} value={draft.recipientPhone} onChange={event => update({ recipientPhone: event.target.value })}
                      type="tel" inputMode="tel" placeholder="شماره تماس را وارد کنید." required maxLength={30}
                      aria-invalid={Boolean(errors.recipientPhone)} aria-describedby={errors.recipientPhone ? id + "-recipientPhone-error" : undefined} />
                    <span dir="ltr"><Image src={config.flag} alt={config.country} width={16} height={16} />{config.prefix}</span>
                  </div>
                  {errorFor("recipientPhone")}
                </div>
              </div>}
              <div>
                <label htmlFor={id + "-amount"}><span aria-hidden="true">*</span>مبلغ ({currency})</label>
                <input id={id + "-amount"} value={draft.amount} onChange={event => update({ amount: event.target.value })}
                  inputMode="decimal" placeholder="مبلغ ارزی را وارد کنید." required maxLength={19}
                  aria-invalid={Boolean(errors.amount)} aria-describedby={errors.amount ? id + "-amount-error" : undefined} />
                {errorFor("amount")}
              </div>
              <div>
                <label htmlFor={id + "-file"}><span aria-hidden="true">*</span>{config.file}</label>
                <input key={currency} ref={fileInput} id={id + "-file"} type="file" className="sr-only" accept="image/jpeg,image/png,image/webp"
                  onChange={event => update({ attachment: event.target.files?.[0] ?? null })}
                  aria-invalid={Boolean(errors.attachment)} aria-describedby={id + "-file-help"} />
                <label htmlFor={id + "-file"} className={[styles.upload, currency === "AED" && styles.idCardUpload].filter(Boolean).join(" ")}
                  onDragOver={event => event.preventDefault()}
                  onDrop={event => { event.preventDefault(); if (!pending) update({ attachment: event.dataTransfer.files[0] ?? null }); }}>
                  <FilePlus2 size={38} strokeWidth={1.4} aria-hidden="true" />
                  <span>{draft.attachment ? <bdi className={styles.filename}>{draft.attachment.name}</bdi> : <>فایل {config.file} را داخل کادر بکشید یا<br /><strong>برای انتخاب فایل از سیستم کلیک کنید.</strong></>}</span>
                </label>
                <p id={id + "-file-help"} className={currency === "AED" ? "sr-only" : styles.fileHelp}>تصویر JPG، PNG یا WebP، حداکثر ۱۰ مگابایت</p>
                {draft.attachment && <button type="button" className={styles.removeFile} onClick={() => { update({ attachment: null }); if (fileInput.current) fileInput.current.value = ""; }}>حذف فایل</button>}
                {errorFor("attachment")}
              </div>
              {errorFor("form")}
              <Button type="submit" className={styles.submit} disabled={pending}>{pending ? "در حال ثبت درخواست…" : "ثبت درخواست"}</Button>
            </fieldset>
          </form>
        </section>
        <section className={styles.guide} aria-labelledby="remittance-guide-heading">
          <h2 id="remittance-guide-heading">مراحل پرداخت حواله‌های ارزی در ایران موبیکس</h2>
          <ol className={styles.instructions}>
            {instructions.map(item => <li key={item}>{item}</li>)}
          </ol>
        </section>
      </div>
      {loginOpen && <LoginModal
        onAuthenticated={onAuthenticated}
        onCancel={() => { loginRequest.current = null; setLoginOpen(false); }}
        description="برای ثبت حواله، وارد حساب کاربری شوید. اطلاعات فرم شما حفظ می‌شود."
        completionMessage="ورود انجام شد؛ در حال ثبت درخواست حواله…"
      />}
      <Dialog.Root open={Boolean(receipt)} onOpenChange={open => { if (!open) setReceipt(null); }}>
        <Dialog.Portal>
          <Dialog.Overlay className="modal-backdrop fixed inset-0 z-[100]" />
          <Dialog.Content dir="rtl" className="fixed top-1/2 left-1/2 z-[101] w-[calc(100%-32px)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-6 text-center shadow-xl">
            <Dialog.Close className="absolute top-4 left-4 cursor-pointer text-neutral-800" aria-label="بستن"><X size={20} /></Dialog.Close>
            <Check className="mx-auto mb-4 text-success" size={40} />
            <Dialog.Title className="text-mobile-h6 text-neutral-900">درخواست حواله ثبت شد</Dialog.Title>
            <Dialog.Description className="mt-3 text-mobile-body-s leading-7 text-neutral-800">درخواست شما برای بررسی و اعلام نرخ به کارشناس ارجاع شد. برای پیگیری وضعیت حواله، به بخش «حواله‌های ارزی» در پنل کاربری مراجعه کنید.</Dialog.Description>
            <p className="my-4 text-mobile-caption text-neutral-800">کد پیگیری <bdi>{receipt?.reference}</bdi></p>
            {receipt?.status.title && <p className="mb-3 text-mobile-body-s text-primary-700">{receipt.status.title}</p>}
            {receipt?.expert.name && <p className="mb-2 text-mobile-body-s text-neutral-900">کارشناس شما {receipt.expert.name}</p>}
            {receipt?.expert.mobile && <a className="mb-5 inline-block text-mobile-body-s text-primary-600" href={"tel:" + receipt.expert.mobile}><bdi>{receipt.expert.mobile}</bdi></a>}
            <div className="mt-4 flex flex-col gap-3">
              <Button asChild className="w-full">
                <Link href="/panel?section=remittances">رفتن به حواله‌های ارزی</Link>
              </Button>
              <Dialog.Close asChild><Button variant="secondary" className="w-full">تأیید</Button></Dialog.Close>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
