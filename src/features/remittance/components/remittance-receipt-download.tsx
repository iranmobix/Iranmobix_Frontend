"use client";

import { useRef, useState } from "react";
import { Download, LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { getUserFacingError } from "@/shared/utils/user-facing-error";
import { remittanceApi } from "../api/remittance.api";

export default function RemittanceReceiptDownload({ url, index, trackingCode, label, className }: {
  url: string; index: number; trackingCode: string; label?: string; className?: string;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const downloading = useRef(false);

  const download = async () => {
    if (downloading.current) return;
    downloading.current = true;
    setPending(true);
    setError("");
    try {
      const file = await remittanceApi.downloadReceipt(url);
      const objectUrl = URL.createObjectURL(file);
      const link = document.createElement("a");
      const extension = ({ "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as Record<string, string>)[file.type] ?? "bin";
      link.href = objectUrl;
      link.download = "remittance-" + trackingCode.replace(/[^a-zA-Z0-9_-]/g, "") + "-" + (index + 1) + "." + extension;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 30_000);
    } catch (issue) {
      setError(getUserFacingError(issue, "دریافت رسید انجام نشد. دوباره تلاش کنید."));
    } finally {
      downloading.current = false;
      setPending(false);
    }
  };

  return <div>
    <button type="button" disabled={pending} onClick={() => void download()}
      className={cn("inline-flex cursor-pointer items-center gap-2 rounded-md border border-primary-100 px-3 py-2 text-mobile-label-m text-primary-600 focus-visible:outline-2 focus-visible:outline-primary-300 disabled:cursor-wait disabled:opacity-60", className)}>
      {pending ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> : <Download size={16} aria-hidden="true" />}
      {pending ? "در حال دریافت…" : label ?? ("دریافت رسید " + (index + 1).toLocaleString("fa-IR"))}
    </button>
    {error && <p role="alert" className="mt-2 text-mobile-caption text-error">{error}</p>}
  </div>;
}
