import type { Metadata } from "next";
import { AboutUsPage } from "@/features/about-us";

export const metadata: Metadata = {
  title: "درباره ما | ایران موبیکس",
  description: "آشنایی با ایران موبیکس؛ شرکت بازرگانی مستقر در اصفهان برای تأمین و واردات کالا از چین و امارات، از خرید و پرداخت تا حمل، ترخیص و تحویل.",
  alternates: { canonical: "https://iranmobix.com/about-us" },
};

export default function Page() {
  return <AboutUsPage />;
}
