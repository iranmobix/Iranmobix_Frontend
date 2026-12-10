"use client";
import { getUserFacingError } from "../../../../shared/utils/user-facing-error";
import CheckoutOrderTrackingRedirect from "./checkout-order-tracking-redirect";
import CheckoutHawalaRedirect from "./checkout-hawala-redirect";
import PageLoading from "@/shared/components/page-loading";
import CheckoutDialog from "./checkout-dialog";
import { checkoutPaymentApi } from "../../api/checkout-payment.api";
import { tokenStorage } from "@/features/auth/utils/token-storage";
import { orderReviewStatusStorage } from "../../utils/order-review.storage";
import CheckoutReviewPending from "./checkout-review-pending";
import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useOnlinePayment } from "../../hooks/use-online-payment";
import { onlineReturnUrl } from "../../utils/online-payment.utils";
import CheckoutReceiptModal from "./checkout-receipt-modal";
import { useOfflineReceipt } from "../../hooks/use-offline-receipt";
import type { OfflineReceiptInput } from "../../services/offline-receipt.service";
import CheckoutContract from "./checkout-contract";
import CheckoutCoupon from "./checkout-coupon";
import { submitCheckout } from "../../services/checkout-submit.service";
import Link from "next/link";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { useCheckoutPayment } from "../../hooks/use-checkout-payment";
import type { CheckoutPaymentMethod } from "../../types/domain/checkout.types";
import CartSteps from "../cart-steps";
import CheckoutAddresses from "./checkout-addresses";
import CheckoutAddressForm from "./checkout-address-form";
import CheckoutPaymentMethods from "./checkout-payment-methods";
import CheckoutPaymentSummary from "./checkout-payment-summary";
import CheckoutBankDetails from "./checkout-bank-details";

export default function CheckoutPaymentPage({
  trackingCode,
}: {
  trackingCode: string;
}) {
  const payLock = useRef(false);
  const [acceptedContract, setAcceptedContract] = useState<string | null>(null);
  const payment = useMutation({ mutationFn: submitCheckout, retry: false });
  const query = useCheckoutPayment(trackingCode);
  const [cancelOpen, setCancelOpen] = useState(false);
  const cancel = useMutation({
    mutationFn: ({
      code,
      sessionId,
    }: {
      code: string;
      sessionId: string | null;
    }) => {
      if (!sessionId || tokenStorage.getSessionId() !== sessionId)
        throw new Error("نشست ورود تغییر کرده است؛ دوباره وارد شوید.");
      return checkoutPaymentApi.cancelOrder(code);
    },
    retry: false,
    onSuccess: (_, { code, sessionId }) => {
      orderReviewStatusStorage.save(code, sessionId, "cancelled");
      setCancelOpen(false);
    },
  });
  const cancelInScope =
    cancel.variables?.code === trackingCode &&
    cancel.variables?.sessionId === query.sessionId;
  const cancelling = cancelInScope && cancel.isPending;
  const cancelled = cancelInScope && cancel.isSuccess;
  const receipt = useOfflineReceipt();
  const [receiptOpen, setReceiptOpen] = useState(false);
  const receiptInScope =
    receipt.variables?.checkout.tracking_code === trackingCode &&
    receipt.variables?.sessionId === query.sessionId;
  const receiptPending = receiptInScope && receipt.isPending;
  const receiptSuccess = receiptInScope && receipt.isSuccess;
  const [address, setAddress] = useState<string | null>(null);
  const [method, setMethod] = useState<CheckoutPaymentMethod | null>(null);
  const online = useOnlinePayment(trackingCode, query.sessionId);
  const onlineBusy = online.mutation.isPending || online.mutation.isSuccess;
  const [bankOpen, setBankOpen] = useState(false);
  const [addressOpen, setAddressOpen] = useState(false);
  const [addressNotice, setAddressNotice] = useState("");
  const data = query.data;
  const awaitingReview =
    query.isAwaitingReview || data?.status === "pending_review";
  const loginUrl =
    "/login?returnTo=" +
    encodeURIComponent("/cart/" + encodeURIComponent(trackingCode));
  const needsLogin =
    !query.isLoggedIn ||
    (axios.isAxiosError(query.error) && query.error.response?.status === 401);
  const activeMethod =
    query.canContinue &&
    data?.options.some((option) => option.method === method && option.enabled)
      ? method
      : null;
  const addresses = query.addressQuery.data?.items ?? [];
  const selectedAddress =
    addresses.find((a) => a.id === (address ?? data?.selectedAddressId))?.id ??
    null;

  const contractKey = data?.contract
    ? JSON.stringify([
        trackingCode,
        query.sessionId,
        data.contract.templateId,
        data.contract.pdfUrl,
        data.contract.title,
      ])
    : null;
  const accepted = contractKey !== null && acceptedContract === contractKey;
  const canPay = Boolean(
    query.canContinue &&
    !cancelling &&
    !cancelled &&
    selectedAddress &&
    activeMethod &&
    (activeMethod !== "foreign-transfer" || data?.hawalaTrackingCode) &&
    accepted &&
    !query.couponPending &&
    !payment.isPending &&
    !payment.isSuccess &&
    !receiptPending &&
    !receiptSuccess &&
    !onlineBusy,
  );
  const paymentTypes = {
    online: "online",
    wallet: "wallet",
    "bank-transfer": "offline",
    "foreign-transfer": "hawala",
  } as const;
  const submitReceipt = (input: OfflineReceiptInput) => {
    if (
      !canPay ||
      !data ||
      !selectedAddress ||
      activeMethod !== "bank-transfer"
    )
      return;
    receipt.mutate(
      {
        sessionId: query.sessionId,
        receipt: input,
        checkout: {
          tracking_code: trackingCode,
          address_id: Number(selectedAddress),
          payment_type: "offline",
          contract_accepted: true,
          final_amount: data.total,
          ...(query.appliedCouponCode
            ? { coupon_code: query.appliedCouponCode }
            : {}),
        },
      },
      { onSuccess: () => setReceiptOpen(false) },
    );
  };
  const pay = () => {
    if (!canPay || !data || !selectedAddress || !activeMethod) return;
    if (activeMethod === "bank-transfer") {
      receipt.reset();
      setReceiptOpen(true);
      return;
    }
    if (activeMethod === "online") {
      online.mutation.mutate({
        tracking_code: trackingCode,
        address_id: Number(selectedAddress),
        payment_type: "online",
        contract_accepted: true,
        final_amount: data.total,
        ...(query.appliedCouponCode
          ? { coupon_code: query.appliedCouponCode }
          : {}),
      });
      return;
    }
    if (payLock.current) return;
    payLock.current = true;
    payment.mutate(
      {
        tracking_code: trackingCode,
        address_id: Number(selectedAddress),
        payment_type: paymentTypes[activeMethod],
        contract_accepted: true,
        final_amount: data.total,
        ...(query.appliedCouponCode
          ? { coupon_code: query.appliedCouponCode }
          : {}),
      },
      {
        onSettled: () => {
          payLock.current = false;
        },
      },
    );
  };
  const coupon = (
    <CheckoutCoupon
      applied={query.appliedCouponCode}
      pending={query.couponPending}
      error={query.couponError}
      disabled={
        query.isFetching ||
        query.couponPending ||
        payment.isPending ||
        payment.isSuccess ||
        receiptPending ||
        receiptSuccess ||
        onlineBusy
      }
      onApply={(code) => {
        payment.reset();
        query.applyCoupon(code);
      }}
    />
  );
  if (!needsLogin && payment.isSuccess && payment.variables?.tracking_code === trackingCode && payment.data.payment_type === "hawala" && data?.hawalaTrackingCode)
    return <CheckoutHawalaRedirect trackingCode={data.hawalaTrackingCode} />;
  if (!needsLogin && (receiptSuccess || (payment.isSuccess && payment.data.payment_type === "wallet")))
    return <CheckoutOrderTrackingRedirect trackingCode={trackingCode} notice={receiptSuccess ? "receipt" : "wallet"} />;
  return (
    <div
      dir="rtl"
      className="min-h-screen bg-neutral-50 px-2 py-3 sm:px-4 sm:py-6 lg:px-9"
    >
      <div className="mx-auto max-w-[1440px] space-y-3 sm:space-y-5">
        <CartSteps
          currentStep={
            needsLogin
              ? "account"
              : data?.status === "approved"
                ? "payment"
                : "review"
          }
        />
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <h1 className="sr-only lg:not-sr-only">
            {awaitingReview
              ? "در انتظار تأیید کارشناس"
              : "انتخاب آدرس و پرداخت"}
          </h1>
          <span className="hidden lg:inline">
            کد پیگیری: <bdi>{trackingCode}</bdi>
          </span>
        </div>
        {needsLogin ? (
          <section className="rounded-lg bg-white p-6">
            <p className="mb-4">
              برای مشاهده سفارش، وارد حساب صاحب سفارش شوید.
            </p>
            <Button asChild>
              <Link href={loginUrl}>ورود به حساب</Link>
            </Button>
          </section>
        ) : cancelled ? (
          <section role="status" className="space-y-4 rounded-lg bg-white p-6">
            <p className="text-mobile-label-l lg:text-desktop-label-l text-neutral-900">
              سفارش شما لغو شد.
            </p>
            <Button asChild>
              <Link href="/cart">بازگشت به سبد خرید</Link>
            </Button>
          </section>
        ) : awaitingReview ? (
          <div className="space-y-3">
            <CheckoutReviewPending expert={query.assignedExpert} />
            {query.isError && (
              <p
                role="status"
                className="text-body-sm text-center text-neutral-800"
              >
                وضعیت جدید سفارش فعلاً قابل دریافت نیست؛ بررسی خودکار ادامه
                دارد.
              </p>
            )}
          </div>
        ) : query.isPending ? (
          <PageLoading title="در حال دریافت اطلاعات پرداخت" description="اطلاعات نهایی سفارش و روش‌های پرداخت در حال دریافت هستند؛ لطفاً کمی صبر کنید." className="min-h-[50vh] rounded-lg bg-white" />
        ) : (
          <>
            {online.pendingPayment && (
              <Button asChild variant="secondary">
                <Link href={onlineReturnUrl(online.pendingPayment.paymentId)}>
                  بررسی نتیجه پرداخت آنلاین
                </Link>
              </Button>
            )}
            {online.mutation.isError && (
              <p
                role="alert"
                className="rounded bg-white p-4 text-sm text-red-500"
              >
                {getUserFacingError(online.mutation.error, "اتصال به درگاه ناموفق بود؛ دوباره تلاش کنید.")}
              </p>
            )}
            {query.isError && (
              <div role="alert" className="rounded-lg bg-white p-6 text-sm">
                {getUserFacingError(query.error, "اطلاعات پرداخت فعلاً در دسترس نیست. لطفاً کمی بعد دوباره تلاش کنید.")}
              </div>
            )}
            {payment.isError && (
              <p
                role="alert"
                className="rounded bg-white p-4 text-sm text-red-500"
              >
                {getUserFacingError(payment.error, "نتیجه پرداخت هنوز مشخص نیست. پیش از پرداخت دوباره، وضعیت سفارش را بررسی کنید.")}
              </p>
            )}
            {receiptSuccess && (
              <p role="status" className="rounded bg-white p-4 text-sm">
                رسید پرداخت ارسال شد.
                {receipt.data?.payment_status_label && (
                  <span>
                    {" "}
                    وضعیت پرداخت: {receipt.data.payment_status_label}
                  </span>
                )}
              </p>
            )}
            {payment.isSuccess && (
              <p role="status" className="rounded bg-white p-4 text-sm">
                {payment.data.next_action.message ||
                  "درخواست ثبت شد؛ مرحله بعد: " + payment.data.next_action.type}
              </p>
            )}

            {data && !query.isError && (
              <>
                {data.status === "pending_review" && (
                  <CheckoutReviewPending expert={query.assignedExpert} />
                )}
                {(data.status === "approved" || data.status === null) && (
                  <div className="grid items-start gap-3 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_330px] xl:grid-cols-[minmax(0,1fr)_410px]">
                    <div className="space-y-3 sm:space-y-6">
                      <CheckoutAddresses
                        addresses={addresses}
                        selectedId={selectedAddress}
                        onSelect={setAddress}
                        onRequestAdd={() => setAddressOpen(true)}
                      />
                      {query.addressQuery.isPending && (
                        <p role="status" className="text-xs">
                          در حال دریافت آدرس‌ها…
                        </p>
                      )}
                      {query.addressQuery.isError && (
                        <div role="alert" className="text-xs text-red-500">
                          دریافت آدرس‌ها ناموفق بود.
                          <Button
                            variant="ghost"
                            disabled={query.addressQuery.isFetching}
                            onClick={() => void query.addressQuery.refetch()}
                          >
                            تلاش مجدد آدرس‌ها
                          </Button>
                        </div>
                      )}
                      {query.addressQuery.data?.hasMore && (
                        <p className="text-xs">
                          در حال حاضر بخشی از آدرس‌های شما
                          نمایش داده می‌شود.
                        </p>
                      )}
                      {addressNotice && (
                        <p
                          role="status"
                          className="text-xs leading-6 text-emerald-700"
                        >
                          {addressNotice}
                        </p>
                      )}
                      <CheckoutPaymentMethods
                        value={activeMethod}
                        serverOptions={data.options}
                        walletSnapshot={data.wallet}
                        disabled={
                          !query.canContinue ||
                          payment.isPending ||
                          payment.isSuccess ||
                          receiptPending ||
                          receiptSuccess ||
                          onlineBusy
                        }
                        onChange={setMethod}
                        onBankDetails={() => setBankOpen(true)}
                      />
                      {activeMethod === "foreign-transfer" && !data.hawalaTrackingCode && (
                        <p role="status" className="text-mobile-body-s leading-7 text-neutral-800 lg:text-desktop-body-s">اطلاعات پرداخت حواله هنوز آماده نیست؛ لطفاً کمی بعد دوباره بررسی کنید.</p>
                      )}
                      <CheckoutContract
                        contract={data.contract}
                        accepted={accepted}
                        disabled={
                          !query.canContinue ||
                          payment.isPending ||
                          payment.isSuccess ||
                          receiptPending ||
                          receiptSuccess ||
                          onlineBusy
                        }
                        onChange={(value) =>
                          setAcceptedContract(value ? contractKey : null)
                        }
                      />
                    </div>
                    <CheckoutPaymentSummary
                      onCancel={
                        onlineBusy ||
                        payment.isPending ||
                        payment.isSuccess ||
                        receiptPending ||
                        receiptSuccess ||
                        cancelling
                          ? undefined
                          : () => setCancelOpen(true)
                      }
                      remainingSeconds={query.remainingSeconds}
                      data={data}
                      method={activeMethod}
                      canPay={canPay}
                      isSubmitting={
                        payment.isPending ||
                        cancelling ||
                        receiptPending ||
                        online.mutation.isPending
                      }
                      onPay={pay}
                      coupon={coupon}
                    />
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
      {cancelOpen && !needsLogin && !cancelled && (
        <CheckoutDialog
          title="لغو سفارش"
          onDismiss={() => !cancelling && setCancelOpen(false)}
        >
          <div className="space-y-4 px-5 pb-5">
            <p className="text-mobile-body-s lg:text-desktop-body-s leading-7 text-neutral-900">
              آیا می‌خواهید این سفارش را لغو کنید؟
            </p>
            {cancelInScope && cancel.isError && (
              <p
                role="alert"
                className="text-mobile-body-s text-error leading-7"
              >
                {axios.isAxiosError(cancel.error)
                  ? cancel.error.response?.data?.detail ||
                    "لغو سفارش انجام نشد؛ دوباره تلاش کنید."
                  : "لغو سفارش انجام نشد؛ دوباره تلاش کنید."}
              </p>
            )}
            <div className="flex gap-3">
              <Button
                type="button"
                disabled={cancelling}
                className="flex-1"
                onClick={() =>
                  cancel.mutate({
                    code: trackingCode,
                    sessionId: query.sessionId,
                  })
                }
              >
                {cancelling ? "در حال لغو سفارش…" : "تأیید لغو سفارش"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={cancelling}
                onClick={() => setCancelOpen(false)}
              >
                انصراف
              </Button>
            </div>
          </div>
        </CheckoutDialog>
      )}
      {receiptOpen && !needsLogin && (
        <CheckoutReceiptModal
          onDismiss={() => setReceiptOpen(false)}
          onSubmit={submitReceipt}
          pending={receiptPending}
          error={receiptInScope ? receipt.error : null}
          canSubmit={canPay && activeMethod === "bank-transfer"}
        />
      )}
      {addressOpen && !needsLogin && (
        <CheckoutAddressForm
          onDismiss={() => setAddressOpen(false)}
          onSaved={() => {
            setAddressOpen(false);
            setAddressNotice(
              "آدرس ثبت شد؛ فهرست آدرس‌های شما در حال به‌روزرسانی است.",
            );
          }}
        />
      )}
      {bankOpen && !needsLogin && !query.isError && (
        <CheckoutBankDetails
          accounts={data?.bankAccounts ?? []}
          onDismiss={() => setBankOpen(false)}
        />
      )}
    </div>
  );
}
