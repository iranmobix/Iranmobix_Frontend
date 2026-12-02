import SellerName from "../seller-name";
import type { ProductDetail } from "../../types/domain/product-detail.types";

import ProductDetailSource from "./product-detail-source";
import SellerBadges from "../seller-badges";

type ProductSummaryProps = {
  product: ProductDetail;
  mobileLayout?: boolean;
};

const ProductSummary = ({
  product,
  mobileLayout = false,
}: ProductSummaryProps) => {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <h1
        dir="auto"
        className="text-start text-sm leading-6 font-medium text-neutral-900 sm:text-base sm:leading-7"
      >
        {product.title || "—"}
      </h1>

      <div
        dir="ltr"
        className={
          mobileLayout
            ? "flex flex-col items-start justify-between gap-3 lg:flex-row lg:flex-wrap lg:items-center"
            : "flex flex-wrap items-center justify-between gap-3"
        }
      >
        <div className="flex min-w-0 flex-1 items-center gap-1.5 text-neutral-600">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            className="shrink-0"
            aria-hidden="true"
          >
            <path
              d="M4 10v11h16V10M3 6l2-3h14l2 3v4a3 3 0 0 1-4 0 3 3 0 0 1-5 0 3 3 0 0 1-5 0 3 3 0 0 1-4 0V6Zm0 0h18M9 21v-7h6v7"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          <SellerName name={product.seller?.name || "?"} url={product.seller?.officialUrl} className="text-xs leading-5 break-words sm:text-sm" />

          <SellerBadges
            verified={product.seller?.trust.verified}
            selected={product.seller?.trust.trusted}
          />
        </div>

        <div dir="rtl" className="shrink-0">
          <ProductDetailSource
            source={product.source}
            url={product.officialUrl}
            compact
          />
        </div>
      </div>
    </div>
  );
};

export default ProductSummary;
