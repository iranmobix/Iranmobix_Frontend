import SellerName from "../seller-name";
import Image from "next/image";
import SellerBadges from "../seller-badges";
import type { ProductDetailSeller } from "../../types/domain/product-detail-seller.types";

export default function ProductPurchasePreview({
  title,
  image,
  seller,
}: {
  title: string;
  image?: string;
  seller?: ProductDetailSeller | null;
}) {
  return (
    <div className="space-y-4 py-3">
      <div dir="ltr" className="flex items-start gap-3">
        {image && (
          <div className="relative size-12 shrink-0 overflow-hidden rounded-md bg-neutral-100">
            <Image
              src={image}
              alt={title}
              fill
              sizes="48px"
              className="object-contain"
            />
          </div>
        )}
        <p dir="auto" className="text-desktop-label-l min-w-0 flex-1 text-right leading-6 text-neutral-900">
          {title}
        </p>
      </div>
      {seller && (
        <div className="flex flex-wrap items-center gap-1 leading-5 text-neutral-800">
          <span className="text-desktop-body-s shrink-0 text-neutral-800">
            فروشنده:
          </span>
          <SellerName name={seller.name} url={seller.officialUrl} className="text-desktop-label-m break-words" />
          <SellerBadges
            verified={seller.badges?.includes("verified")}
            selected={seller.badges?.includes("iranmobix")}
          />
        </div>
      )}
    </div>
  );
}
