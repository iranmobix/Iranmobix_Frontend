"use client";
import { cn } from "@/lib/utils";
import check from "../assets/icon=check.svg";
import { useId } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useAddToCart } from "../hooks/use-cart-actions";
import type { AddToCartInput } from "../types/api/cart-payload.types";

type Props = AddToCartInput & { disabled?: boolean; className?: string };
export default function AddToCartButton({
  slug,
  payload,
  disabled,
  className,
}: Props) {
  const action = useAddToCart();
  const messageId = useId();
  return (
    <div className={cn(className, action.isSuccess && "h-auto")}>
      <Button
        type="button"
        disabled={disabled || action.isBusy}
        onClick={disabled ? undefined : () => action.add({ slug, payload })}
        aria-busy={action.isPending}
        aria-describedby={messageId}
        className="h-11 w-full rounded-lg"
      >
        {action.isPending ? "در حال افزودن…" : "افزودن به سبد خرید"}
      </Button>
      <div id={messageId} className="mt-2 text-xs leading-6">
        {action.isError && (
          <p role="alert" className="text-error">
            افزودن کالا تأیید نشد. اتصال و انتخاب‌های محصول را بررسی کنید؛ پیش
            از تلاش دوباره،{" "}
            <Link href="/cart" className="underline">
              سبد خرید
            </Link>{" "}
            را ببینید.
          </p>
        )}
        {action.isSuccess && (
          <p role="status" aria-live="polite" className="text-success flex items-center gap-1">
            <span>
              محصول به{" "}
              <Link href="/cart" className="underline underline-offset-4 focus-visible:outline-current">
                سبد خرید
              </Link>{" "}
              اضافه شد.
            </span>
            <span
              aria-hidden="true"
              className="size-4 shrink-0 bg-current [mask-repeat:no-repeat] [mask-position:center] [mask-size:contain]"
              style={{ maskImage: `url("${check.src}")`, WebkitMaskImage: `url("${check.src}")` }}
            />
          </p>
        )}
      </div>
    </div>
  );
}
