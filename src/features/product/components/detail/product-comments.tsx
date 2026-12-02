"use client";

import { useState } from "react";
import Image from "next/image";
import { Dialog, Tabs } from "radix-ui";
import { ChevronDown } from "lucide-react";
import { useAccessToken } from "@/features/auth/hooks/use-access-token";
import { tokenStorage } from "@/features/auth/utils/token-storage";
import type { ProductDetail } from "../../types/domain/product-detail.types";
import { productCommentsMock } from "../../mock/product-comments.mock";
import type { ProductCommentPreview } from "../../types/domain/product-detail-comments.types";
import { useSubmitProductComment } from "../../hooks/use-submit-product-comment";
import { getProductCommentErrorStatus, getProductCommentSubmitError } from "../../services/product-comments";
import { useProductComments } from "../../hooks/use-product-comments";
import { getUserFacingError } from "@/shared/utils/user-facing-error";
import LoginModal from "@/features/auth/components/login-modal";
import ProductCommentResultDialog from "./product-comment-result-dialog";
import ProductCommentDialog from "./product-comment-dialog";

type ProductCommentsProps = {
  product: Pick<ProductDetail, "title"> & { slug?: string };
  sourceComments?: readonly ProductCommentPreview[];
  sourceCommentsPending?: boolean;
};
type CommentTab = "iranmobix" | "source";
const INITIAL_VISIBLE = 6;

function CommentCard({ comment }: { comment: ProductCommentPreview }) {
  const replies = comment.replies ?? (comment.reply ? [comment.reply] : []);
  return (
    <article className="border-b border-neutral-300 py-4 last:border-b-0 lg:py-5">
      <div className="flex items-center justify-between gap-3 text-[10px] leading-5 lg:text-xs">
        <h3 className="font-medium text-neutral-900">{comment.author}</h3>
        <time dateTime={comment.dateTime} className="shrink-0 text-neutral-700">{comment.date}</time>
      </div>
      <p className="mt-2 whitespace-pre-line text-right text-[11px] leading-6 text-neutral-800 lg:text-sm lg:leading-7">{comment.text}</p>
      {replies.map((reply, index) => (
        <div key={index} className="mt-3 rounded-md bg-secondary-50 px-3 py-3 lg:px-4">
          <div className="flex items-center gap-2 text-[10px] text-neutral-900 lg:text-xs">
            {reply.avatar && <Image src={reply.avatar} alt="" width={24} height={24} className="size-6 rounded-full object-cover" />}
            <span>{reply.author}</span>
          </div>
          <p className="mt-2 text-[11px] leading-6 text-neutral-700 lg:text-sm">{reply.text}</p>
        </div>
      ))}
    </article>
  );
}

function SourceCommentCard({ comment }: { comment: ProductCommentPreview }) {
  return (
    <article
      dir="ltr"
      className="text-mobile-caption lg:text-desktop-caption border-b border-neutral-300 py-4 text-left leading-relaxed last:border-b-0"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 dir="auto" className="min-w-0 font-medium break-words text-neutral-900">
          {comment.author}
        </h3>
        <time
          dir="auto"
          dateTime={comment.dateTime}
          className="shrink-0 text-right text-neutral-700"
        >
          {comment.date}
        </time>
      </div>
      <p dir="auto" className="mt-2 text-left break-words whitespace-pre-line text-neutral-800">
        {comment.text}
      </p>
    </article>
  );
}

const ProductComments = ({ product, sourceComments, sourceCommentsPending = false }: ProductCommentsProps) => {
  const accessToken = useAccessToken();
  const [activeTab, setActiveTab] = useState<CommentTab>(sourceComments ? "source" : "iranmobix");
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);
  const [formOpen, setFormOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [feedback, setFeedback] = useState<{ kind: "success" | "profile"; message: string } | null>(null);
  const iranmobix = useProductComments(product.slug);
  const submission = useSubmitProductComment();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const comments = activeTab === "iranmobix"
    ? iranmobix.data ?? []
    : sourceComments ?? productCommentsMock.source;
  const expanded = visibleCount > INITIAL_VISIBLE;

  const goToLogin = () => {
    setFormOpen(false);
    setLoginOpen(true);
  };
  const requireLogin = () => {
    if (tokenStorage.getAccessToken()) return true;
    goToLogin();
    return false;
  };

  const changeFormOpen = (open: boolean) => {
    if (open && !requireLogin()) return;
    setFormOpen(open);
    if (open) {
      setActiveTab("iranmobix");
      setFeedback(null);
      setSubmitError(null);
    }
  };

  const submitComment = async (body: string) => {
    if (!requireLogin() || submission.isPending) return;
    setSubmitError(null);
    if (!product.slug) {
      setSubmitError("اطلاعات محصول هنوز آماده نیست. لطفاً کمی صبر کنید.");
      return;
    }
    try {
      const result = await submission.submit({ slug: product.slug, text: body });
      if (!result) return;
      setFormOpen(false);
      setActiveTab("iranmobix");
      setVisibleCount(INITIAL_VISIBLE);
      setDraft("");
      setFeedback({ kind: "success", message: result.message });
    } catch (error) {
      if (getProductCommentErrorStatus(error) === 401) {
        goToLogin();
        return;
      }
      const message = getProductCommentSubmitError(error);
      if (getProductCommentErrorStatus(error) === 403) {
        setFormOpen(false);
        setFeedback({ kind: "profile", message });
        return;
      }
      setSubmitError(message);
    }
  };

  return (
    <>
    <Dialog.Root open={Boolean(accessToken) && formOpen && !loginOpen && !feedback} onOpenChange={changeFormOpen}>
    <section id="product-comments" dir="rtl" aria-label={`دیدگاه‌های ${product.title}`} className="w-full min-w-0 scroll-mt-48 rounded-lg bg-white px-2 py-4 lg:px-4 lg:py-6">
      <Tabs.Root value={activeTab} onValueChange={(value) => {setActiveTab(value as CommentTab); setVisibleCount(INITIAL_VISIBLE);}} dir="rtl">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-3 border-b border-neutral-300 lg:mb-6">
          <h2 className="text-mobile-h6 text-neutral-1000 lg:sr-only">دیدگاه‌ها</h2>
          <Tabs.List aria-label="منبع دیدگاه‌ها" className="relative z-10 order-2 -mb-px flex w-full min-w-0 self-end lg:order-1 lg:w-auto">
            <Tabs.Trigger value="iranmobix" className="flex-1 border-b-2 border-transparent px-2 pb-3 text-[10px] whitespace-nowrap text-neutral-900 outline-none data-[state=active]:border-primary-500 data-[state=active]:text-primary-500 focus-visible:bg-primary-50 lg:flex-none lg:px-4 lg:pb-5 lg:text-desktop-label-l lg:text-neutral-900">دیدگاه‌ها در ایران موبیکس</Tabs.Trigger>
            <Tabs.Trigger value="source" className="flex-1 border-b-2 border-transparent px-2 pb-3 text-[10px] whitespace-nowrap text-neutral-900 outline-none data-[state=active]:border-primary-500 data-[state=active]:text-primary-500 focus-visible:bg-primary-50 lg:flex-none lg:px-4 lg:pb-5 lg:text-desktop-label-l lg:text-neutral-900">دیدگاه‌ها در سایت مرجع</Tabs.Trigger>
          </Tabs.List>
          <Dialog.Trigger asChild>
          <button type="button"
            className="order-1 rounded-md border border-primary-500 px-3 py-1.5 text-[10px] text-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 lg:order-2 lg:mb-3 lg:text-sm">
            افزودن دیدگاه
          </button>
          </Dialog.Trigger>
        </div>


        {(["iranmobix", "source"] as const).map((tab) => (
          <Tabs.Content key={tab} value={tab} className="outline-none focus-visible:ring-2 focus-visible:ring-primary-200">
            {activeTab === tab && comments.slice(0, visibleCount).map((comment) => (
              tab === "source" ? (
                <SourceCommentCard key={comment.id} comment={comment} />
              ) : (
                <CommentCard key={comment.id} comment={comment} />
              )
            ))}
            {activeTab === tab && comments.length === 0 && (
              <p role="status" className="py-4 text-xs text-neutral-700">
                {tab === "iranmobix"
                  ? !product.slug || iranmobix.isPending
                    ? "در حال دریافت دیدگاه‌ها…"
                    : iranmobix.isError
                      ? getUserFacingError(iranmobix.error, "دریافت دیدگاه‌ها در حال حاضر ممکن نیست. لطفاً کمی بعد دوباره تلاش کنید.")
                      : "هنوز دیدگاهی برای این محصول ثبت نشده است."
                  : sourceCommentsPending ? "در حال دریافت دیدگاه‌ها…" : "دیدگاهی برای نمایش وجود ندارد."}
              </p>
            )}
            {(comments.length > visibleCount || expanded) && (
              <button type="button" onClick={() => setVisibleCount(visibleCount < comments.length ? visibleCount + INITIAL_VISIBLE : INITIAL_VISIBLE)}
                className="mx-auto mt-5 flex items-center gap-1 py-2 text-xs text-primary-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 lg:text-sm">
                {visibleCount < comments.length ? "نمایش بیشتر" : "نمایش کمتر"}
                <ChevronDown size={16} aria-hidden="true" className={visibleCount >= comments.length ? "rotate-180" : ""} />
              </button>
            )}
          </Tabs.Content>
        ))}
      </Tabs.Root>
      {formOpen && accessToken && !loginOpen && !feedback && <ProductCommentDialog text={draft} onTextChange={setDraft} onSubmit={submitComment} isSubmitting={submission.isPending} error={submitError} />}
    </section>
    </Dialog.Root>
    {loginOpen && <LoginModal
      description="برای ثبت دیدگاه، وارد حساب کاربری شوید؛ متن دیدگاه شما حفظ می‌شود."
      completionMessage="ورود انجام شد؛ در حال آماده‌سازی فرم دیدگاه…"
      onAuthenticated={() => {
        setLoginOpen(false);
        setSubmitError(null);
        setActiveTab("iranmobix");
        setFormOpen(true);
      }}
      onCancel={() => setLoginOpen(false)}
    />}
    {feedback && <ProductCommentResultDialog
      kind={feedback.kind}
      message={feedback.message}
      onClose={() => {
        const returnToDraft = feedback.kind === "profile";
        setFeedback(null);
        if (returnToDraft) setFormOpen(true);
      }}
    />}
    </>
  );
};

export default ProductComments;
