"use client";

import { useState } from "react";
import Link from "next/link";
import { DropdownMenu } from "radix-ui";
import { ChevronDown } from "lucide-react";

const links = [
  { href: "/about-us", label: "درباره ما" },
  { href: "/contact-us", label: "تماس با ما" },
];

export function HeaderAboutMenu({ mobile = false, onNavigate }: { mobile?: boolean; onNavigate?: () => void }) {
  const [open, setOpen] = useState(false);
  if (mobile) return <details className="group text-sm text-neutral-800">
    <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300 [&::-webkit-details-marker]:hidden">
      درباره ما
      <ChevronDown size={14} aria-hidden="true" className="transition-transform group-open:rotate-180" />
    </summary>
    <div className="mr-3 border-r border-neutral-200 pr-3">
      {links.map(item => <Link key={item.href} href={item.href} onClick={onNavigate}
        className="flex min-h-10 items-center rounded text-sm text-neutral-800 transition-colors hover:text-primary-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300">
        {item.label}
      </Link>)}
    </div>
  </details>;

  return <DropdownMenu.Root dir="rtl" open={open} onOpenChange={setOpen} modal={false}>
    <DropdownMenu.Trigger asChild>
      <button type="button" data-header-label
        className="flex cursor-pointer items-center gap-1 rounded text-desktop-body-m text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300">
        درباره ما
        <ChevronDown size={14} aria-hidden="true" className={"transition-transform " + (open ? "rotate-180" : "")} />
      </button>
    </DropdownMenu.Trigger>
    <DropdownMenu.Portal>
      <DropdownMenu.Content align="start" sideOffset={8} collisionPadding={16}
        className="z-[90] min-w-40 rounded-lg border border-primary-50 bg-white p-2 shadow-lg">
        {links.map(item => <DropdownMenu.Item key={item.href} asChild>
          <Link href={item.href} onClick={() => { setOpen(false); onNavigate?.(); }}
            className="block cursor-pointer rounded-md px-3 py-2.5 text-right text-desktop-body-m text-neutral-900 outline-none transition-colors data-[highlighted]:bg-primary-50 data-[highlighted]:text-primary-600">
            {item.label}
          </Link>
        </DropdownMenu.Item>)}
      </DropdownMenu.Content>
    </DropdownMenu.Portal>
  </DropdownMenu.Root>;
}
