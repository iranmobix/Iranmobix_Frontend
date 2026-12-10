import type { Metadata } from "next";
import { notFound } from "next/navigation";
import RemittancePaymentPage from "@/features/remittance/components/remittance-payment-page";
import { trackingCodeSchema } from "@/features/remittance/schemas/remittance-payment.schema";

export const metadata: Metadata = {
  title: "پرداخت و ثبت رسید حواله | ایران موبیکس",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ trackingCode: string }> }) {
  const { trackingCode } = await params;
  if (!trackingCodeSchema.safeParse(trackingCode).success) notFound();
  return <RemittancePaymentPage trackingCode={trackingCode} />;
}
