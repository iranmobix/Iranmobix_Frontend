import type { ProductDataIssue } from "../../types/domain/product.types";
export default function ProductCardDataIssues({ issues }: { issues?: ProductDataIssue[] }) {
  if (!issues?.length) return null;
  return <p dir="rtl" className="mt-2 text-mobile-caption leading-5 text-neutral-800">اطلاعات تکمیلی این کالا هنوز در دسترس نیست.</p>;
}
