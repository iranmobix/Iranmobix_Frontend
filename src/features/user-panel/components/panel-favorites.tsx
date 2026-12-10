"use client";
import PageLoading from "@/shared/components/page-loading";
import { useState } from "react";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePanelFavorites } from "../hooks/use-panel-favorites";
import PanelFavoriteCard from "./panel-favorite-card";
export default function PanelFavorites() {
  const query = usePanelFavorites();
  const [notice, setNotice] = useState("");
  const favorites = query.data ?? [];
  return (
    <section aria-labelledby="panel-favorites-heading">
      <h1
        id="panel-favorites-heading"
        className="border-b border-neutral-200 pb-4 text-sm font-medium text-neutral-900"
      >
        مورد علاقه‌ها
      </h1>
      <p
        role="status"
        aria-live="polite"
        className={notice ? "mt-3 text-xs text-teal-700" : "sr-only"}
      >
        {notice}
      </p>
      {query.isPending ? (
        <PageLoading title="در حال دریافت مورد علاقه‌ها…" description="محصولات مورد علاقه شما در حال آماده‌سازی هستند." />
      ) : query.isError ? (
        <div
          role="alert"
          className="flex min-h-64 flex-col items-center justify-center gap-4 text-sm"
        >
          <p>دریافت مورد علاقه‌ها ناموفق بود.</p>
          <Button onClick={() => void query.refetch()}>تلاش مجدد</Button>
        </div>
      ) : favorites.length === 0 ? (
        <div
          role="status"
          className="flex min-h-72 flex-col items-center justify-center gap-3 text-xs text-neutral-600"
        >
          <Heart size={32} className="text-primary-200" aria-hidden="true" />
          <p>هنوز محصولی به مورد علاقه‌ها اضافه نکرده‌اید.</p>
        </div>
      ) : (
        <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {favorites.map((product) => (
            <li key={product.id} className="min-w-0">
              <PanelFavoriteCard
                product={product}
                onRemove={() =>
                  void query
                    .remove(product.slug)
                    .then(() => setNotice("محصول از مورد علاقه‌ها حذف شد."))
                    .catch(() => setNotice("حذف محصول ناموفق بود؛ دوباره تلاش کنید."))
                }
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
