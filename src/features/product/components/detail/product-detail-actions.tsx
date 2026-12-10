"use client";

import { useEffect, useState } from "react";
import LoginModal from "@/features/auth/components/login-modal";
import { getUserFacingError } from "@/shared/utils/user-facing-error";
import { Heart, Share2 } from "lucide-react";
import likeIcon from "../../assets/like.svg";
import shareIcon from "../../assets/share.svg";
import { usePanelFavorites } from "@/features/user-panel/hooks/use-panel-favorites";

export default function ProductDetailActions({
  slug,
  title,
  glass = false,
}: {
  slug?: string;
  title?: string;
  glass?: boolean;
}) {
  const favorites = usePanelFavorites();
  const [notice, setNotice] = useState("");
  const [favoriteNotice, setFavoriteNotice] = useState<{ message: string; error: boolean } | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [confirmation, setConfirmation] = useState<{
    slug: string;
    sessionId: string;
    selected: boolean;
    confirmedAt: number;
  } | null>(null);

  useEffect(() => {
    if (!favoriteNotice) return;
    const timer = window.setTimeout(() => setFavoriteNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [favoriteNotice]);

  const isFavorite = Boolean(slug && (
    confirmation && confirmation.slug === slug && confirmation.sessionId === favorites.sessionId &&
      (favorites.isError || favorites.dataUpdatedAt <= confirmation.confirmedAt)
      ? confirmation.selected
      : favorites.data?.some((item) => item.slug === slug)
  ));

  async function saveFavorite(selected: boolean) {
    if (!slug || favorites.isAdding || favorites.isRemoving) return;
    const sessionId = favorites.sessionId;
    if (!sessionId) {
      setLoginOpen(true);
      return;
    }
    setFavoriteNotice(null);
    try {
      if (selected) {
        const response = await favorites.add(slug);
        if (response.removed === true) throw new Error("افزودن محصول به علاقه‌مندی‌ها تأیید نشد.");
      } else {
        const response = await favorites.remove(slug);
        if (response?.added === true) throw new Error("حذف محصول از علاقه‌مندی‌ها تأیید نشد.");
      }
      setConfirmation({ slug, sessionId, selected, confirmedAt: Date.now() });
      setFavoriteNotice({
        message: selected ? "محصول به علاقه‌مندی‌ها اضافه شد." : "محصول از علاقه‌مندی‌ها حذف شد.",
        error: false,
      });
    } catch (issue) {
      setFavoriteNotice({
        message: getUserFacingError(issue, "تغییر علاقه‌مندی ناموفق بود. لطفاً دوباره تلاش کنید."),
        error: true,
      });
    }
  }

  const iconClass = glass
    ? "flex size-8 items-center justify-center rounded-lg border border-white/80 bg-white/40 text-neutral-1000 shadow-sm backdrop-blur-[20px] transition-colors hover:bg-white/60 disabled:cursor-not-allowed disabled:opacity-40"
    : "flex size-8 items-center justify-center rounded text-primary-500 transition-colors hover:bg-primary-50 disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <div dir={glass ? "ltr" : undefined} className={`relative flex shrink-0 items-center ${glass ? "gap-2" : "gap-1"}`}>
      <button
        type="button"
        aria-label={
          isFavorite ? "حذف از مورد علاقه‌ها" : "افزودن به مورد علاقه‌ها"
        }
        aria-pressed={isFavorite}
        disabled={!slug || favorites.isAdding || favorites.isRemoving}
        className={iconClass}
        onClick={() => void saveFavorite(!isFavorite)}
      >
        {glass ? (
          <span aria-hidden="true" className={`size-6 bg-current [mask-repeat:no-repeat] [mask-position:center] [mask-size:contain] ${isFavorite ? "text-primary-600" : ""}`}
            style={{ maskImage: `url("${likeIcon.src}")`, WebkitMaskImage: `url("${likeIcon.src}")` }} />
        ) : (
          <Heart size={18} className={isFavorite ? "fill-primary-100" : undefined} aria-hidden="true" />
        )}
      </button>
      <button
        type="button"
        aria-label="اشتراک‌گذاری محصول"
        className={iconClass}
        onClick={() => {
          void (async () => {
            try {
              if (navigator.share)
                await navigator.share({ title, url: window.location.href });
              else {
                await navigator.clipboard.writeText(window.location.href);
                setNotice("لینک محصول کپی شد.");
              }
            } catch (error) {
              if (!(
                error instanceof DOMException && error.name === "AbortError"
              ))
                setNotice("اشتراک‌گذاری ناموفق بود.");
            }
          })();
        }}
      >
        {glass ? (
          <span aria-hidden="true" className="size-6 bg-current [mask-repeat:no-repeat] [mask-position:center] [mask-size:contain]"
            style={{ maskImage: `url("${shareIcon.src}")`, WebkitMaskImage: `url("${shareIcon.src}")` }} />
        ) : <Share2 size={18} aria-hidden="true" />}
      </button>
      {favoriteNotice && (
        <p dir="rtl" role={favoriteNotice.error ? "alert" : "status"}
          className={`pointer-events-none absolute top-full left-0 z-30 mt-2 w-max max-w-56 rounded-md border border-neutral-200 bg-white px-3 py-2 text-xs leading-5 shadow-sm ${favoriteNotice.error ? "text-error" : "text-neutral-900"}`}>
          {favoriteNotice.message}
        </p>
      )}
      {loginOpen && (
        <LoginModal
          description="برای افزودن محصول به علاقه‌مندی‌ها وارد حساب کاربری شوید."
          completionMessage="ورود انجام شد؛ در حال افزودن محصول…"
          onAuthenticated={() => {
            setLoginOpen(false);
            void saveFavorite(true);
          }}
          onCancel={() => setLoginOpen(false)}
        />
      )}
      <p role="status" aria-live="polite" className="sr-only">
        {notice}
      </p>
    </div>
  );
}
