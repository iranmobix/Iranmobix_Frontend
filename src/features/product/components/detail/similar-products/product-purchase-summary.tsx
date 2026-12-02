import type { ProductTomanPricing } from "../../../services/product-toman-pricing";
import ProductPurchaseForm from "../product-purchase-form";
import ProductPricing from "../product-pricing";
import ProductPurchasePreview from "../product-purchase-preview";
import ProductDetailSource from "../product-detail-source";
import type { ProductDetail } from "../../../types/domain/product-detail.types";
import type { AddToCartShippingMethod } from "@/features/cart/types/api/cart-payload.types";

type ProductPurchaseSummaryProps = {
  shippingMethod?: AddToCartShippingMethod;
  product: ProductDetail;
  tomanPricing?: ProductTomanPricing;
  isMock?: boolean;
};

export default function ProductPurchaseSummary({
  product,
  isMock = false,
  shippingMethod,
  tomanPricing,
}: ProductPurchaseSummaryProps) {
  const title = product.persianTitle?.trim() || product.englishTitle?.trim() || product.title;
  return (
    <section className="flex w-full flex-col gap-6 bg-white p-6" dir="rtl">
      <ProductPurchasePreview title={title} image={product.primaryImage} seller={product.seller} />
      <ProductPurchaseForm
        product={product}
        isMock={isMock}
        shippingMethod={shippingMethod}
        compact
        secondaryAction={product.officialUrl ? (
          <div className="[&_a]:h-10 [&_a]:text-desktop-label-m [&_a]:text-primary-600">
            <ProductDetailSource source={product.source} url={product.officialUrl} compact />
          </div>
        ) : undefined}
      >
        <div className="mb-4">
          <ProductPricing product={product} tomanPricing={tomanPricing} />
        </div>
      </ProductPurchaseForm>
    </section>
  );
}
