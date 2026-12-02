import type { ProductCommentPreview } from "../types/domain/product-detail-comments.types";

// Legacy source-site previews only; approved IranMobix comments come from the public API.
export const productCommentsMock: Record<"source", ProductCommentPreview[]> = {
  source: Array.from({length: 8}, (_, index) => ({
    id: `source-comment-${index + 1}`,
    author: "کاربر سایت مرجع",
    date: "۲ شهریور ۱۴۰۵",
    dateTime: "2026-08-24",
    text: "کیفیت محصول خوب بود و با توضیحات فروشنده مطابقت داشت. بسته‌بندی مناسب بود و سفارش در زمان اعلام‌شده تحویل داده شد.",
  })),
};
