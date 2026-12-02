"use client";
import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { liveExchangeOptions, type LiveExchangeRates } from "../../header/services/live-exchange";
import type { ProductDisplayCurrency } from "../utils/product-display-price";

const subscribeToHydration = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

const DisplayCurrency = createContext<{ currency: ProductDisplayCurrency; rates?: LiveExchangeRates; liveConversion: boolean; setCurrency?: (currency: ProductDisplayCurrency) => void }>({ currency: "source", liveConversion: false });
export const useProductDisplayCurrency = () => useContext(DisplayCurrency);
export function ProductDisplayCurrencyProvider({ currency, children, liveConversion = true, setCurrency }: { currency: ProductDisplayCurrency; children: ReactNode; liveConversion?: boolean; setCurrency?: (currency: ProductDisplayCurrency) => void }) {
  // The browser cache may already contain rates that were absent during SSR.
  const hydrated = useSyncExternalStore(subscribeToHydration, clientSnapshot, serverSnapshot);
  const { data } = useQuery({ ...liveExchangeOptions(), refetchInterval: false, refetchOnWindowFocus: false, refetchOnReconnect: false });
  return <DisplayCurrency.Provider value={{ currency, rates: hydrated ? data : undefined, liveConversion, setCurrency }}>{children}</DisplayCurrency.Provider>;
}

export function ProductDetailCurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, updateCurrency] = useState<ProductDisplayCurrency>("source");
  const [hasChanged, setHasChanged] = useState(false);
  const setCurrency = (value: ProductDisplayCurrency) => {
    updateCurrency(value);
    setHasChanged(true);
  };
  return <ProductDisplayCurrencyProvider currency={currency} liveConversion={hasChanged} setCurrency={setCurrency}>{children}</ProductDisplayCurrencyProvider>;
}
