import { UserPanelPage } from "@/features/user-panel";
import { isAvailablePanelSection } from "@/features/user-panel/constants/user-panel.constants";
import { isOrderTrackingNotice } from "@/shared/utils/order-tracking";

export default async function PanelPage({ searchParams }: {
  searchParams: Promise<{
    section?: string | string[];
    order_code?: string | string[];
    payment_result?: string | string[];
  }>;
}) {
  const { section, order_code, payment_result } = await searchParams;
  const initialOrderCode = typeof order_code === "string" && order_code.trim().length <= 200
    ? order_code.trim() || undefined : undefined;
  const initialSection = typeof section === "string" && isAvailablePanelSection(section)
    ? section : initialOrderCode ? "orders" : "account";
  const paymentResult = isOrderTrackingNotice(payment_result) ? payment_result : undefined;
  return <UserPanelPage
    key={[initialSection, initialOrderCode, paymentResult].join(":")}
    initialSection={initialSection}
    initialOrderCode={initialOrderCode}
    paymentResult={paymentResult}
  />;
}
