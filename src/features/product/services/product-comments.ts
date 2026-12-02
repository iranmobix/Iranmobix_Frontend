import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { tokenStorage } from "@/features/auth/utils/token-storage";
import { getUserFacingError } from "@/shared/utils/user-facing-error";
import { httpGet, httpPost } from "@/shared/api";
import { getProductDetailApiPath, normalizeProductSlug } from "../utils/product-path";
import type { ProductCommentPreview } from "../types/domain/product-detail-comments.types";

export const productCommentsSchema = z.array(z.object({
  name: z.string(),
  date: z.string(),
  text: z.string(),
  answer: z.array(z.object({ name: z.string(), text: z.string() })),
}));

export function productCommentsOptions(slug = "") {
  const normalized = normalizeProductSlug(slug);
  return queryOptions({
    queryKey: ["products", "api", "comments", normalized],
    enabled: Boolean(normalized),
    queryFn: async ({ signal }): Promise<ProductCommentPreview[]> => {
      const comments = productCommentsSchema.parse(await httpGet<unknown>(
        getProductDetailApiPath(normalized) + "comments/",
        { signal, headers: { Authorization: false }, withCredentials: false },
      ));
      return comments.map((comment, index) => ({
        id: "approved-comment-" + index,
        author: comment.name,
        date: comment.date,
        text: comment.text,
        replies: comment.answer.map(answer => ({ author: answer.name, text: answer.text })),
      }));
    },
    staleTime: 60_000,
    gcTime: 10 * 60_000,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

const commentInputSchema = z.object({
  slug: z.string().trim().min(1),
  text: z.string().trim().min(10).max(2000),
});
export type SubmitProductCommentInput = z.input<typeof commentInputSchema>;

export class ProductCommentLoginRequiredError extends Error {
  constructor() {
    super("برای ثبت دیدگاه، لطفاً وارد حساب کاربری شوید.");
    this.name = "ProductCommentLoginRequiredError";
  }
}

export function getProductCommentErrorStatus(error: unknown) {
  return error instanceof ProductCommentLoginRequiredError
    ? 401 : (error as { response?: { status?: number } } | null)?.response?.status;
}

export function getProductCommentSubmitError(error: unknown) {
  const status = getProductCommentErrorStatus(error);
  if (status === 403)
    return "برای درج نظر لطفا نسبت به تکمیل اطلاعات کاربری خود اقدام فرمایید";
  if (status === 404) return "این محصول در حال حاضر برای ثبت دیدگاه در دسترس نیست.";
  return getUserFacingError(error, "ثبت دیدگاه انجام نشد. لطفاً دوباره تلاش کنید.");
}

export async function submitProductComment(input: SubmitProductCommentInput) {
  const access = tokenStorage.getAccessToken();
  if (!access) throw new ProductCommentLoginRequiredError();
  const body = commentInputSchema.parse({ slug: normalizeProductSlug(input.slug), text: input.text });
  const response = await httpPost<unknown>("/api/customer/comments/", body, {
    headers: { Authorization: "Bearer " + access },
  });
  const parsed = z.object({ message: z.string().trim().min(1) }).safeParse(response);
  // A confirmed successful POST must never become retryable just because its message is missing.
  return parsed.success ? parsed.data : {
    message: "نظر شما پس از تایید کارشناس در سایت نمایش داده میشود",
  };
}
