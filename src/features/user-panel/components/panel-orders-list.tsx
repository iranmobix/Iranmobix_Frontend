"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import type { PanelOrder } from "../types/panel-order.types";
import { mapCustomerOrderDetail } from "../mappers/panel-order-detail.mapper";
import {
  getOrderStatusInteraction,
  MISSING_ORDER_VALUE as MISSING_VALUE,
  type OrderModalKind,
} from "../utils/panel-order-state";
import PanelInvoiceLink from "./panel-invoice-link";
import PanelOrderDialog from "./panel-order-dialog";
import { customerOrdersApi } from "../api/customer-orders.api";
import {
  formatPanelMoney,
  formatPanelDate,
} from "../utils/panel-display.utils";

const statusActionClass =
  "text-primary-600 focus-visible:outline-primary-500 cursor-pointer rounded no-underline focus-visible:outline-2";

export default function PanelOrdersList({
  orders,
  sessionId,
  initialOrderCode,
}: {
  orders: PanelOrder[];
  sessionId?: string | null;
  initialOrderCode?: string;
}) {
  const [modal, setModal] = useState<{
    orderId: string;
    kind: OrderModalKind;
  } | null>(
    initialOrderCode ? { orderId: initialOrderCode, kind: "details" } : null,
  );
  const opener = useRef<HTMLButtonElement>(null);
  const selected = orders.find((order) => order.id === modal?.orderId);
  const canLoadDetails = Boolean(
    sessionId && selected && selected.code !== MISSING_VALUE,
  );

  function openModal(
    orderId: string,
    kind: OrderModalKind,
    button: HTMLButtonElement,
  ) {
    opener.current = button;
    setModal({ orderId, kind });
  }

  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);
  const detailQuery = useQuery({
    queryKey: ["user-panel", "order-detail", sessionId, selected?.code],
    queryFn: async ({ signal }) => {
      if (!selected) throw new Error("سفارشی انتخاب نشده است.");
      return mapCustomerOrderDetail(
        await customerOrdersApi.get(selected.code, signal),
      );
    },
    enabled: canLoadDetails,
    refetchOnWindowFocus: true,
    staleTime: 0,
    refetchInterval: (query) =>
      query.state.status === "success" &&
      ["pending_review", "finalizing", "payment_pending"].includes(
        query.state.data?.order.statusCode ?? "",
      )
        ? 15000
        : false,
    refetchIntervalInBackground: false,
    retry: false,
  });
  return (
    <div className="pt-5">
      <div className="border-primary-100 overflow-x-auto rounded-md border">
        <table className="w-full min-w-[700px] table-fixed border-collapse text-right text-[11px] leading-5">
          <caption className="sr-only">فهرست سفارشات</caption>
          <thead>
            <tr>
              {[
                "محصول",
                "کد سفارش",
                "تعداد",
                "مبلغ سفارش",
                "وضعیت",
                "تاریخ سفارش",
                "جزئیات",
                "فاکتور",
              ].map((label) => (
                <th
                  key={label}
                  scope="col"
                  className="border-primary-100 border-b border-l px-3 py-2 font-medium text-neutral-900 last:border-l-0"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => {
              const status = getOrderStatusInteraction(order, now);
              return (
                <tr key={order.id} className="align-top text-neutral-700">
                  <td className="border-primary-100 border-b border-l px-3 py-3 [tr:last-child_&]:border-b-0">
                    <bdi>{order.productTitle}</bdi>
                  </td>
                  <td className="border-primary-100 border-b border-l px-3 py-3 break-all [tr:last-child_&]:border-b-0">
                    <bdi>{order.code}</bdi>
                  </td>
                  <td className="border-primary-100 border-b border-l px-3 py-3 [tr:last-child_&]:border-b-0">
                    {order.quantity === null
                      ? MISSING_VALUE
                      : order.quantity.toLocaleString("fa-IR")}
                  </td>
                  <td className="border-primary-100 border-b border-l px-3 py-3 [tr:last-child_&]:border-b-0">
                    {order.amount ? (
                      <>
                        <bdi>
                          {formatPanelMoney(order.amount, order.currency ?? "")}
                        </bdi>
                        {!order.currency && (
                          <span className="block text-[10px] text-neutral-500">
                            واحد پول: {MISSING_VALUE}
                          </span>
                        )}
                      </>
                    ) : order.reviewStatus === "pending_review" ? (
                      "پس از بررسی کارشناس اعلام می‌شود"
                    ) : (
                      "قیمت نهایی هنوز اعلام نشده است"
                    )}
                  </td>
                  <td className="border-primary-100 border-b border-l px-3 py-3 [tr:last-child_&]:border-b-0">
                    {status.kind === "payment" ? (
                      <Link href={status.href} className={statusActionClass}>
                        {status.label}
                      </Link>
                    ) : status.kind === "expert" ||
                      status.kind === "timeline" ? (
                      <button
                        type="button"
                        aria-haspopup="dialog"
                        className={statusActionClass}
                        onClick={(event) =>
                          openModal(order.id, status.kind, event.currentTarget)
                        }
                      >
                        {status.label}
                      </button>
                    ) : (
                      status.label
                    )}
                  </td>
                  <td className="border-primary-100 border-b border-l px-3 py-3 [tr:last-child_&]:border-b-0">
                    {order.orderedAt ? (
                      <time dateTime={order.orderedAt}>
                        {formatPanelDate(order.orderedAt)}
                      </time>
                    ) : (
                      MISSING_VALUE
                    )}
                  </td>
                  <td className="border-primary-100 border-b border-l px-3 py-3 [tr:last-child_&]:border-b-0">
                    <button
                      type="button"
                      onClick={(event) =>
                        openModal(order.id, "details", event.currentTarget)
                      }
                      aria-label={"جزئیات سفارش " + order.code}
                      aria-haspopup="dialog"
                      className="text-primary-500 focus-visible:ring-primary-300 cursor-pointer rounded no-underline focus-visible:ring-2 focus-visible:outline-none"
                    >
                      جزئیات
                    </button>
                  </td>
                  <td className="border-primary-100 border-b px-3 py-3 [tr:last-child_&]:border-b-0">
                    <PanelInvoiceLink invoice={order.invoice} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {modal && selected && (
        <PanelOrderDialog
          kind={modal.kind}
          order={selected}
          detail={detailQuery.data}
          now={now}
          pending={canLoadDetails && detailQuery.isPending}
          error={detailQuery.isError ? detailQuery.error : undefined}
          retry={() => void detailQuery.refetch()}
          onClose={() => setModal(null)}
          onCloseAutoFocus={(event) => {
            if (opener.current?.isConnected) {
              event.preventDefault();
              opener.current.focus();
            }
          }}
        />
      )}
    </div>
  );
}
