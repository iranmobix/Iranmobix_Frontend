import type { Metadata } from "next";
import RemittancePage from "@/features/remittance/components/remittance-page";

export const metadata: Metadata = {
  title: "ثبت حواله ارزی | ایران موبیکس",
  description: "ثبت درخواست حواله یوان چین و درهم امارات در ایران موبیکس.",
};

export default function Page() {
  return <RemittancePage />;
}
