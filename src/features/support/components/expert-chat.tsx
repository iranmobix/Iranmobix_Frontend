"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { X } from "lucide-react";
import chatIcon from "@/features/landing/assets/chat-bubble_svgrepo.com.svg";
import { useAccessToken } from "@/features/auth/hooks/use-access-token";
import { tokenStorage } from "@/features/auth/utils/token-storage";
import { getChatSnapshot, getServerChatSnapshot, observeChatAccount, openCustomerChat, retryCustomerChat, subscribeChat } from "../services/chat-binding-session";
import { getChatNotificationSnapshot, getServerChatNotificationSnapshot, subscribeChatNotifications } from "../services/chat-notifications";
import styles from "./expert-chat.module.css";

export default function ExpertChat() {
  const access = useAccessToken();
  const sessionId = access ? tokenStorage.getSessionId() : null;
  const chat = useSyncExternalStore(subscribeChat, getChatSnapshot, getServerChatSnapshot);
  const notifications = useSyncExternalStore(subscribeChatNotifications, getChatNotificationSnapshot, getServerChatNotificationSnapshot);
  const [dismissedError, setDismissedError] = useState("");
  useEffect(() => observeChatAccount(), []);
  const ready = Boolean(sessionId && chat.sessionId === sessionId && chat.status === "ready");
  const error = sessionId && chat.sessionId === sessionId && chat.status === "error" ? chat.error : "";
  if ((!ready && !error) || typeof document === "undefined") return null;
  return createPortal(<div dir="rtl" className={styles.launcher}>
    {error && error !== dismissedError && <div role="alert" className="relative max-w-72 rounded-xl border border-primary-100 bg-white p-4 pl-9 text-mobile-body-s leading-7 text-neutral-800 shadow-lg">
      <button type="button" aria-label="بستن پیام چت" onClick={() => setDismissedError(error)} className="absolute top-3 left-2 cursor-pointer rounded p-1 text-neutral-800"><X size={15} /></button>
      {error}
      <button type="button" onClick={retryCustomerChat} className="mt-2 block cursor-pointer rounded text-mobile-label-m text-primary-600">تلاش دوباره</button>
    </div>}
    {ready && <button type="button" onClick={openCustomerChat} aria-label={notifications.unread ? "چت با کارشناس، " + notifications.unread.toLocaleString("fa-IR") + " پیام خوانده‌نشده" : "چت با کارشناس"} aria-expanded={notifications.open} title="چت با کارشناس"
      className="relative flex size-14 cursor-pointer items-center justify-center rounded-full border border-white/50 bg-white/10 text-primary-500 shadow-lg backdrop-blur-[10px] backdrop-saturate-150 transition-shadow hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-500">
      <Image src={chatIcon} alt="" width={36} height={36} />
      {notifications.unread > 0 && <span aria-hidden="true" className="pointer-events-none absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full border border-white bg-secondary-500 px-1 text-mobile-caption text-white shadow-sm"><bdi dir="ltr">{notifications.unread > 99 ? "۹۹+" : notifications.unread.toLocaleString("fa-IR")}</bdi></span>}
    </button>}
    <span role="status" aria-live="polite" className="sr-only">{ready && notifications.unread > 0 ? notifications.unread.toLocaleString("fa-IR") + " پیام خوانده‌نشده در چت دارید." : ""}</span>
  </div>, document.body);
}
