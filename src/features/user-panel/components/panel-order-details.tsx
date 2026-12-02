import Link from "next/link";
import Image from "next/image";
import type { PanelOrder, PanelOrderDetail } from "../types/panel-order.types";
import {
  formatPanelDate,
  formatPanelMoney,
} from "../utils/panel-display.utils";
import {
  getOrderRemainingSeconds,
  orderPaymentLabels,
  orderReviewLabels,
} from "../utils/panel-order-state";
import PanelOrderTimeline from "./panel-order-timeline";

const shippingLabels: Record<string, string> = {
  ground: "زمینی",
  sea: "دریایی",
  commercial_air: "هوایی تجاری",
  air_express: "هوایی اکسپرس",
};

export default function PanelOrderDetails({
  order,
  detail,
  now,
}: {
  order: PanelOrder;
  detail?: PanelOrderDetail;
  now: number | null;
}) {
  const remaining = getOrderRemainingSeconds(order, now);
  const fields = [
    { label: "نام محصول", value: order.productTitle },
    { label: "وضعیت سفارش", value: order.statusLabel },
    {
      label: "تاریخ ثبت سفارش",
      value: order.orderedAt && formatPanelDate(order.orderedAt),
    },
    { label: "تعداد", value: order.quantity?.toLocaleString("fa-IR") },
    {
      label: "مبلغ سفارش",
      value:
        order.amount && formatPanelMoney(order.amount, order.currency ?? ""),
    },
    {
      label: "بررسی کارشناس",
      value: order.reviewStatus
        ? orderReviewLabels[order.reviewStatus]
        : undefined,
    },
    {
      label: "وضعیت پرداخت",
      value: order.paymentStatus
        ? orderPaymentLabels[order.paymentStatus]
        : undefined,
    },
  ];

  return (
    <div className="space-y-5 text-xs leading-6 text-neutral-800">
      <dl className="grid gap-3 rounded-lg bg-neutral-50 p-4 sm:grid-cols-2">
        {fields.map(({ label, value }) =>
          value ? (
            <div key={label}>
              <dt className="text-neutral-700">{label}</dt>
              <dd className="text-neutral-1000 font-medium break-words">
                <bdi>{value}</bdi>
              </dd>
            </div>
          ) : null,
        )}
      </dl>
      {order.message && <p>{order.message}</p>}
      {order.paymentWindow?.message &&
        order.paymentWindow.message !== order.message && (
          <p>{order.paymentWindow.message}</p>
        )}
      {remaining !== null && (
        <p className="text-secondary-600" role="timer">
          مهلت پرداخت:{" "}
          {remaining > 0
            ? Math.floor(remaining / 3600).toLocaleString("fa-IR") +
              " ساعت و " +
              Math.floor((remaining % 3600) / 60).toLocaleString("fa-IR") +
              " دقیقه"
            : "پایان یافته است"}
        </p>
      )}
      {detail && (
        <div>
          <h3 className="mb-3 font-medium text-neutral-900">کالاهای سفارش</h3>
          {detail.products.length === 0 ? (
            <p>اطلاعات کالاهای این سفارش هنوز در دسترس نیست.</p>
          ) : (
            <ul className="space-y-3">
              {detail.products.map((product, index) => {
                const href = product.slug
                  ? "/products/" + encodeURIComponent(product.slug)
                  : null;
                const title = product.title || "کالای سفارش";
                return (
                  <li
                    key={String(product.item_id ?? index)}
                    className="flex gap-3 rounded-md border border-neutral-200 p-3"
                  >
                    {product.image && /^https?:\/\//.test(product.image) && (
                      <Image
                        src={product.image}
                        alt=""
                        width={56}
                        height={56}
                        unoptimized
                        className="size-14 rounded object-cover"
                      />
                    )}
                    <div className="min-w-0">
                      {href ? (
                        <Link
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary-600"
                        >
                          {title}
                        </Link>
                      ) : (
                        <p>{title}</p>
                      )}
                      {product.quantity != null && (
                        <p>تعداد: {product.quantity.toLocaleString("fa-IR")}</p>
                      )}
                      {product.shipping_method && (
                        <p>
                          روش حمل:{" "}
                          {shippingLabels[product.shipping_method] ??
                            product.shipping_method}
                        </p>
                      )}
                      {product.unit_price_toman != null && (
                        <p>
                          قیمت ثبت‌شده هر واحد:{" "}
                          {formatPanelMoney(product.unit_price_toman, "TOMAN")}
                        </p>
                      )}
                      {product.total_price_toman != null && (
                        <p>
                          مجموع کالای سفارش:{" "}
                          {formatPanelMoney(product.total_price_toman, "TOMAN")}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export function PanelOrderProgress({ detail }: { detail: PanelOrderDetail }) {
  if (detail.shipments.length === 0) {
    return (
      <p>
        {detail.hasUnrecognizedTimeline
          ? "اطلاعات مراحل ارسال در حال تکمیل است."
          : "هنوز مرحله‌ای از ارسال برای این سفارش ثبت نشده است."}
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {detail.shipments.map((shipment, index) => (
        <section
          key={shipment.id}
          className="rounded-lg border border-neutral-200 p-4"
        >
          <h3 className="font-medium text-neutral-900">
            محموله {(index + 1).toLocaleString("fa-IR")}
          </h3>
          {shipment.itemIds.length > 0 && (
            <p>
              {detail.products
                .filter((product) =>
                  shipment.itemIds.some(
                    (id) => String(id) === String(product.item_id),
                  ),
                )
                .map((product) => product.title)
                .filter(Boolean)
                .join("، ")}
            </p>
          )}
          {shipment.location && <p>آخرین محل ثبت‌شده: {shipment.location}</p>}
          {shipment.updatedAt && (
            <p>
              آخرین به‌روزرسانی: {formatPanelDate(shipment.updatedAt, true)}
            </p>
          )}
          <PanelOrderTimeline steps={shipment.steps} code={detail.order.code} />
        </section>
      ))}
    </div>
  );
}
