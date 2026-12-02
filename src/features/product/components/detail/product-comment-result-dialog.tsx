"use client";
import { Dialog } from "radix-ui";
import Link from "next/link";
import { CheckCircle2, UserRoundPen, X } from "lucide-react";

type Props = {
  kind: "success" | "profile";
  message: string;
  onClose: () => void;
};

export default function ProductCommentResultDialog({ kind, message, onClose }: Props) {
  const success = kind === "success";
  const Icon = success ? CheckCircle2 : UserRoundPen;
  const actionClass = "text-mobile-label-l lg:text-desktop-label-l flex h-12 w-full items-center justify-center rounded-xl bg-primary-600 px-4 text-white transition-colors hover:bg-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500";
  return (
    <Dialog.Root open onOpenChange={open => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="modal-backdrop fixed inset-0 z-[100]" />
        <Dialog.Content dir="rtl" className="fixed top-1/2 left-1/2 z-[101] max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl border border-primary-100 bg-white p-6 text-center shadow-xl outline-none sm:p-8">
          <Dialog.Close asChild>
            <button type="button" aria-label="بستن پیام" className="absolute top-4 left-4 rounded-lg p-1 text-neutral-800 focus-visible:outline-2 focus-visible:outline-primary-500"><X size={20} /></button>
          </Dialog.Close>
          <div aria-hidden="true" className={success ? "mx-auto mb-6 flex size-16 items-center justify-center rounded-full bg-success/10 text-success" : "mx-auto mb-6 flex size-16 items-center justify-center rounded-full bg-primary-50 text-primary-600"}>
            <Icon size={32} strokeWidth={1.5} />
          </div>
          <Dialog.Title className="text-mobile-h6 text-neutral-1000 lg:text-desktop-h6">
            {success ? "دیدگاه شما ثبت شد" : "اطلاعات کاربری را تکمیل کنید"}
          </Dialog.Title>
          <Dialog.Description className="text-mobile-body-s mt-4 mb-6 leading-7 text-neutral-800 lg:text-desktop-body-s">
            {message}
          </Dialog.Description>
          {success ? (
            <button type="button" onClick={onClose} className={actionClass}>تأیید</button>
          ) : (
            <Link href="/panel?section=account" target="_blank" rel="noopener noreferrer" onClick={onClose} className={actionClass}>تکمیل اطلاعات کاربری</Link>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
