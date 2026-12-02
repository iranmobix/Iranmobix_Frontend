import { useProductDisplayCurrency } from "../components/product-display-currency";
import { getDisplaySourcePrice, getDisplayTomanPrice } from "../utils/product-display-price";

export function useDetailDisplayPrice() {
  const { currency: selected, rates, liveConversion } = useProductDisplayCurrency();
  return (amount: number | null, currency: string, toman?: number | null) => ({
    ...getDisplaySourcePrice(amount, currency, selected, rates),
    toman: liveConversion
      ? getDisplayTomanPrice(amount, currency, rates, toman ?? null)
      : toman ?? null,
  });
}
