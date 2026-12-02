"use client";
import Link from "next/link";
import { CloudOff, RotateCw } from "lucide-react";
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main dir="rtl" className="flex min-h-[60vh] items-center justify-center bg-neutral-50 px-4 py-12">
    <section role="alert" className="w-full max-w-lg rounded-2xl bg-white p-8 text-center">
      <CloudOff aria-hidden="true" className="mx-auto mb-6 size-16 text-primary-500" />
      <h1 className="text-mobile-h6 lg:text-desktop-h4 text-neutral-900">این صفحه فعلاً در دسترس نیست</h1>
      <p className="text-mobile-body-s lg:text-desktop-body-s mt-4 leading-7 text-neutral-800">دریافت اطلاعات انجام نشد. لطفاً کمی بعد دوباره تلاش کنید.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="text-mobile-label-l inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-3 text-white"><RotateCw size={16} aria-hidden="true" />تلاش دوباره</button>
        <Link href="/" className="text-mobile-label-l rounded-lg border border-primary-100 px-4 py-3 text-primary-600">بازگشت به صفحه اصلی</Link>
      </div>
    </section>
  </main>;
}
