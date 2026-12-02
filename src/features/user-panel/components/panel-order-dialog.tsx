import { Dialog } from "radix-ui";
import { Phone, X } from "lucide-react";
import PageLoading from "@/shared/components/page-loading";
import { getUserFacingError } from "@/shared/utils/user-facing-error";
import type { PanelOrder, PanelOrderDetail } from "../types/panel-order.types";
import {
  orderPhoneHref,
  type OrderModalKind,
} from "../utils/panel-order-state";
import PanelOrderDetails, { PanelOrderProgress } from "./panel-order-details";

const titles: Record<OrderModalKind, string> = {
  details: "جزئیات سفارش",
  expert: "ارتباط با کارشناس سفارش",
  timeline: "روند ارسال سفارش",
};

export default function PanelOrderDialog({
  kind,
  order,
  detail,
  now,
  pending,
  error,
  retry,
  onClose,
  onCloseAutoFocus,
}: {
  kind: OrderModalKind;
  order: PanelOrder;
  detail?: PanelOrderDetail;
  now: number | null;
  pending: boolean;
  error?: unknown;
  retry: () => void;
  onClose: () => void;
  onCloseAutoFocus: (event: Event) => void;
}) {
  const expert = detail?.expert;
  const contactAction = [detail?.order.nextAction, order.nextAction].find(
    (action) =>
      action?.code === "contact_expert" &&
      action.enabled &&
      orderPhoneHref(action.url),
  );
  const phone =
    orderPhoneHref(expert?.mobile) ?? orderPhoneHref(contactAction?.url);

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="modal-backdrop fixed inset-0 z-[70]" />
        <Dialog.Content
          dir="rtl"
          onCloseAutoFocus={onCloseAutoFocus}
          className="fixed top-1/2 left-1/2 z-[71] max-h-[85dvh] w-[min(94vw,620px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl bg-white p-5 text-neutral-900 shadow-xl sm:p-6"
        >
          <div className="mb-5 flex items-start justify-between gap-4 border-b border-neutral-200 pb-4">
            <div className="min-w-0">
              <Dialog.Title className="text-neutral-1000 font-medium">
                {titles[kind]}
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-xs break-words text-neutral-800">
                کد سفارش <bdi>{order.code}</bdi>
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="بستن"
                className="text-primary-600 focus-visible:outline-primary-500 rounded p-1 focus-visible:outline-2"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>
          {kind === "details" && (
            <PanelOrderDetails
              order={detail?.order ?? order}
              detail={detail}
              now={now}
            />
          )}
          {kind === "expert" && (
            <div className="space-y-3 rounded-lg bg-neutral-50 p-4 text-sm leading-7">
              <p>برای بررسی وضعیت پرداخت سفارش با کارشناس تماس بگیرید.</p>
              {expert?.name && <p className="font-medium">{expert.name}</p>}
              {phone ? (
                <a
                  href={phone}
                  className="bg-primary-600 inline-flex items-center gap-2 rounded-md px-4 py-2 text-white"
                >
                  <Phone size={16} aria-hidden="true" />
                  تماس با کارشناس
                  <bdi dir="ltr">{phone.slice(4)}</bdi>
                </a>
              ) : (
                !pending &&
                !error && (
                  <p className="text-xs text-neutral-800">
                    شماره تماس کارشناس برای این سفارش در دسترس نیست.
                  </p>
                )
              )}
            </div>
          )}
          {kind === "timeline" && detail && (
            <PanelOrderProgress detail={detail} />
          )}
          {pending && (
            <PageLoading
              title="در حال دریافت اطلاعات سفارش…"
              description="لطفاً چند لحظه صبر کنید."
            />
          )}
          {Boolean(error) && (
            <div
              role="alert"
              className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-neutral-50 p-3 text-xs"
            >
              <span>
                {getUserFacingError(error, "دریافت اطلاعات سفارش ناموفق بود.")}
              </span>
              <button
                type="button"
                onClick={retry}
                className="text-primary-600 rounded underline"
              >
                تلاش مجدد
              </button>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
