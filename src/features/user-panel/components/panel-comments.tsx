"use client";
import PageLoading from "@/shared/components/page-loading";
import { Button } from "@/components/ui/button";
import { getUserFacingError } from "@/shared/utils/user-facing-error";
import { usePanelComments } from "../hooks/use-panel-comments";
import type { PanelCommentStatus } from "../types/panel-comment.types";
const statuses: Record<PanelCommentStatus, { label: string; style: string }> = {
  approved: { label: "تأیید شده", style: "bg-teal-100 text-teal-700" },
  unapproved: { label: "تأیید نشده", style: "bg-amber-100 text-amber-700" },
};
export default function PanelComments() {
  const query = usePanelComments();
  const comments = query.data ?? [];
  return (
    <section aria-labelledby="panel-comments-heading">
      <h1
        id="panel-comments-heading"
        className="border-b border-neutral-200 pb-4 text-sm font-medium text-neutral-900"
      >
        دیدگاه‌ها
      </h1>
      {query.isPending ? (
        <PageLoading title="در حال دریافت دیدگاه‌ها…" description="دیدگاه‌های شما در حال آماده‌سازی هستند." />
      ) : query.isError ? (
        <div
          role="alert"
          className="flex min-h-64 flex-col items-center justify-center gap-4 text-sm"
        >
          <p>{getUserFacingError(query.error, "دریافت دیدگاه‌ها ناموفق بود. لطفاً دوباره تلاش کنید.")}</p>
          <Button onClick={() => void query.refetch()}>تلاش مجدد</Button>
        </div>
      ) : comments.length === 0 ? (
        <p role="status" className="py-20 text-center text-xs text-neutral-700">
          تاکنون دیدگاهی ثبت نکرده‌اید.
        </p>
      ) : (
        <ul className="mt-4 space-y-4">
          {comments.map((comment) => {
            const status = statuses[comment.status];
            return (
              <li key={comment.id}>
              <article
                aria-labelledby={"comment-" + comment.id}
                className="rounded-md border border-primary-100 p-3 sm:p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-col gap-2">
                    <h2 id={"comment-" + comment.id} className="break-words text-xs leading-5 font-medium text-neutral-900">
                      {comment.author}
                    </h2>
                    <time className="text-xs text-neutral-700" dir="ltr">{comment.date}</time>
                  </div>
                  <span className={`shrink-0 rounded px-2 py-1 text-[10px] leading-4 ${status.style}`}>
                    {status.label}
                  </span>
                </div>
                <div
                  aria-hidden="true"
                  className="my-4 w-3/5 border-t border-primary-100"
                />
                <p className="whitespace-pre-wrap break-words text-xs leading-6 text-neutral-600">
                  {comment.body}
                </p>
                {comment.answers.map((answer, index) => (
                  <div key={index} className="mt-3 rounded-md bg-secondary-50 p-3">
                    <h3 className="text-xs font-medium text-neutral-900">{answer.name}</h3>
                    <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-6 text-neutral-800">{answer.text}</p>
                  </div>
                ))}
              </article>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
