import { getProductCategoryHref } from "./product-category-path";
import type { ProductDetail } from "../types/domain/product-detail.types";

interface BreadcrumbItem {
  label: string;
  href?: string;
}

type ProductBreadcrumbDetails = {
  category?: Pick<NonNullable<ProductDetail["category"]>, "id" | "name"> | null;
  categoryName?: string;
  categoryId?: number | null;
  settled?: boolean;
};

export const buildProductDetailBreadcrumb = (
  product: ProductBreadcrumbDetails,
): BreadcrumbItem[] => {
  const categoryName =
    product.category?.name.trim() || product.categoryName?.trim() || "";
  const categoryId = product.category?.id ?? product.categoryId;

  return [
    { label: "ایران موبیکس", href: "/" },
    {
      label:
        categoryName ||
        (product.settled === false
          ? "در حال مشخص‌شدن دسته‌بندی…"
          : "دسته‌بندی مشخص نشده"),
      href: categoryName
        ? getProductCategoryHref(categoryName, categoryId)
        : undefined,
    },
  ];
};
