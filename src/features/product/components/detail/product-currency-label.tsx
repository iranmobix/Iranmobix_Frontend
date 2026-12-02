import { useProductDisplayCurrency } from "../product-display-currency";
import { productCurrencyOptions, type ProductDisplayCurrency } from "../../utils/product-display-price";
import { ChevronDown } from "lucide-react";

export default function ProductCurrencyLabel({
  currency = "CNY",
}: {
  currency?: string;
}) {
  const { currency: selected, setCurrency, rates } = useProductDisplayCurrency();
  return (
    <label className="text-desktop-label-l flex shrink-0 items-center gap-2 text-neutral-900">
      <span>واحد پول:</span>
      <span className="relative inline-flex items-center">
        <select
          aria-label="واحد پول قیمت محصول"
          value={selected}
          onChange={(event) => setCurrency?.(event.target.value as ProductDisplayCurrency)}
          className="text-mobile-label-l border-primary-100 text-primary-600 focus-visible:ring-primary-300 appearance-none rounded-md border bg-white py-2 pr-2 pl-8 focus-visible:ring-2 focus-visible:outline-none"
        >
          {productCurrencyOptions.map((option) => (
            <option key={option.value} value={option.value} disabled={option.value !== "source" && !(rates && rates.cny_toman > 0 && (option.value === "USD" ? rates.usd_toman : rates.aed_toman) > 0)}>
              {option.value === "source" && currency !== "CNY" ? currency : option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className="text-primary-600 pointer-events-none absolute left-2 top-1/2 -translate-y-1/2"
        />
      </span>
    </label>
  );
}
