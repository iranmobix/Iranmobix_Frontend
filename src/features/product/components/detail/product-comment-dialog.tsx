"use client";

import { useId, type FormEvent } from "react";
import { Dialog } from "radix-ui";
import { X } from "lucide-react";

export default function ProductCommentDialog({
  onSubmit, text, onTextChange, isSubmitting = false, error,
}: {
  onSubmit: (text: string) => void | Promise<void>;
  text: string;
  onTextChange: (text: string) => void;
  isSubmitting?: boolean;
  error?: string | null;
}) {
  const id = useId();
  const valid = text.trim().length >= 10 && text.trim().length <= 2000;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (valid && !isSubmitting) void onSubmit(text.trim());
  };

  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-[70] modal-backdrop" />
      <Dialog.Content dir="rtl" className="fixed top-1/2 left-1/2 z-[71] w-[calc(100vw-32px)] max-w-[420px] max-h-[calc(100dvh-32px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg bg-white shadow-xl outline-none">
        <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3">
          <Dialog.Title className="text-sm font-medium text-neutral-900">ثبت دیدگاه</Dialog.Title>
          <Dialog.Close aria-label="بستن فرم دیدگاه" className="rounded p-1 text-primary-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500">
            <X size={16} aria-hidden="true" />
          </Dialog.Close>
        </div>
        <Dialog.Description className="sr-only">متن دیدگاه خود را وارد کنید. نظر شما پس از تایید کارشناس در سایت نمایش داده می‌شود.</Dialog.Description>
        <form onSubmit={submit} aria-busy={isSubmitting}>
          <div className="flex flex-col gap-2 px-4 py-6">
            <label htmlFor={id} className="text-xs text-neutral-800">متن دیدگاه</label>
            <textarea id={id} autoFocus required minLength={10} maxLength={2000}
              disabled={isSubmitting} aria-invalid={Boolean(error)} aria-describedby={error ? id + "-error" : undefined}
              value={text} onChange={(event) => onTextChange(event.target.value)}
              placeholder="دیدگاه خود را در مورد این محصول با دیگران به اشتراک بگذارید!"
              className="h-56 w-full resize-none rounded-md border border-primary-200 px-3 py-2 text-sm leading-7 text-neutral-900 outline-none placeholder:text-neutral-500 focus:border-primary-500 focus:ring-1 focus:ring-primary-500" />
          </div>
          {error && <p id={id + "-error"} role="alert" className="px-4 pb-3 text-mobile-body-s leading-6 text-error">{error}</p>}
          <div className="border-t border-neutral-200 px-4 py-4">
            <button type="submit" disabled={!valid || isSubmitting} className="h-10 w-full rounded-md bg-primary-700 text-sm text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 disabled:cursor-not-allowed disabled:bg-neutral-500">{isSubmitting ? "در حال ثبت…" : "ثبت"}</button>
          </div>
        </form>
      </Dialog.Content>
    </Dialog.Portal>
  );
}
