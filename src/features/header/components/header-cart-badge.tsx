"use client";

import { useQuery } from "@tanstack/react-query";
import { useAccessToken } from "@/features/auth/hooks/use-access-token";
import { CART_QUERY_KEY } from "@/features/cart/constants/cart-query-keys";
import { cartService } from "@/features/cart/services/cart.service";
import { cartSessionStorage } from "@/features/cart/utils/cart-session.storage";

export default function HeaderCartBadge({ className = "" }: { className?: string }) {
  const token = useAccessToken();
  const { data: cart } = useQuery({
    queryKey: CART_QUERY_KEY,
    queryFn: ({ signal }) => cartService.getCart({ source: "api", signal }),
    enabled: () => Boolean(token || cartSessionStorage.read()),
    staleTime: 60_000,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const count = cart?.itemCount ?? 0;
  if (count <= 0) return null;
  return (
    <span
      className={"absolute flex h-4 min-w-4 items-center justify-center rounded-full bg-secondary-500 px-0.5 text-[10px] leading-none font-medium text-white " + className}
      aria-label={count.toLocaleString("fa-IR") + " کالا در سبد خرید"}
    >
      {count.toLocaleString("fa-IR")}
    </span>
  );
}
