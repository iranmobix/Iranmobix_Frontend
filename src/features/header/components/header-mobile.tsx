"use client";
import { useEffect } from "react";
import { Dialog } from "radix-ui";
import { Menu } from "lucide-react";
import basketWhite from "../assets/basket.svg";
import HeaderCartBadge from "./header-cart-badge";
import HeaderThemeIcon from "./header-theme-icon";
import Link from "next/link";
import ImportHeaderInput from "@/features/importer/components/import-header-input";
import { useAccessToken } from "@/features/auth/hooks/use-access-token";
import { useMobileMenu } from "../hooks/use-mobile-menu";
import vector from "../assets/Vector.svg";
import { HeaderMobileMenuContent } from "./header-mobile-menu-content";
import { HeaderMobileAccountMenu } from "./header-mobile-account-menu";
export function HeaderMobile() {
  const menu = useMobileMenu();
  const { close } = menu;
  const token = useAccessToken();
  useEffect(() => {
    const viewport = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => {
      if (viewport.matches) close();
    };
    closeOnDesktop();
    viewport.addEventListener("change", closeOnDesktop);
    return () => viewport.removeEventListener("change", closeOnDesktop);
  }, [close]);
  return (
    <div
      dir="rtl"
      className="flex min-w-0 items-start gap-2 px-3 py-2 lg:hidden"
    >
      <Dialog.Root
        open={menu.isOpen}
        onOpenChange={(open) => (open ? menu.open() : menu.close())}
      >
        <Dialog.Trigger asChild>
          <button
            type="button"
            aria-label="باز کردن منو"
            className="flex size-[38px] shrink-0 items-center justify-center rounded-md bg-primary-600 text-white focus-visible:ring-2 focus-visible:ring-primary-300 focus-visible:outline-none"
          >
            <Menu size={23} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[60] modal-backdrop lg:hidden" />
          <Dialog.Content
            dir="rtl"
            className="fixed top-0 right-0 bottom-0 z-[61] w-[min(85vw,320px)] overflow-y-auto bg-white px-4 py-3 shadow-xl lg:hidden"
          >
            <HeaderMobileMenuContent
              onNavigate={close}
              accountMenu={token ? <HeaderMobileAccountMenu onNavigate={close} /> : undefined}
            />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <ImportHeaderInput compact />
      <Link
        href="/cart"
        aria-label="سبد خرید"
        className="relative flex h-[38px] w-7 shrink-0 items-center justify-center rounded focus-visible:ring-2 focus-visible:ring-primary-300"
      >
        <HeaderThemeIcon dark={vector} light={basketWhite} width={26} height={25} />
        <HeaderCartBadge className="top-0 -right-1" />
      </Link>
    </div>
  );
}
