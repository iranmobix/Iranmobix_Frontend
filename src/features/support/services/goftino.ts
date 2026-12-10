import { CHAT_COUNTER_ID, disableChatNotifications, enableChatNotifications, markChatOpening, prepareChatNotificationCounter } from "./chat-notifications";

// The custom launcher owns the sound; iframe sound stays off to avoid duplicate alerts.
const WIDGET_ID = "iFEmuf";
const SCRIPT_ID = "iranmobix-goftino";
const GUARD_ID = "iranmobix-goftino-guard";

interface GoftinoApi {
  open: () => void;
  close: () => void;
  unsetUserId: () => void;
  destroy: () => void;
  setUserId: (id: string, callback: (result: { status: string; comment?: string }) => void) => void;
  getUserId?: () => string;
  setWidget: (options: { hasIcon: boolean; hasSound: boolean; counter?: string }) => void;
}

let loading: Promise<GoftinoApi> | null = null;
let readyApi: GoftinoApi | null = null;
let bound = false;
let bindingVersion = 0;
let unsafe = false;
const connectionError = () => new Error("ارتباط با گفت‌وگو برقرار نشد. صفحه را تازه‌سازی کنید.");

function globalApi() {
  return (window as Window & { Goftino?: GoftinoApi }).Goftino;
}

function guard() {
  if (document.getElementById(GUARD_ID)) return;
  const style = document.createElement("style");
  style.id = GUARD_ID;
  style.textContent = ':root:not([data-customer-chat-ready="true"]) :is(#goftino_w,#goftino_container,#goftino-widget,[id^="goftino-"],iframe[id*="goftino"],iframe[src*="goftino"]) { visibility:hidden!important; pointer-events:none!important; }';
  document.head.appendChild(style);
}

export function hideExpertChat() {
  disableChatNotifications();
  guard();
  bound = false;
  document.documentElement.removeAttribute("data-customer-chat-ready");
  try { (readyApi ?? globalApi())?.close(); } catch {}
  try { (readyApi ?? globalApi())?.setWidget({ hasIcon: false, hasSound: false }); } catch {}
}

function loadGoftino(userId: string): Promise<GoftinoApi> {
  if (unsafe) return Promise.reject(connectionError());
  if (readyApi) return Promise.resolve(readyApi);
  if (loading) return loading;
  hideExpertChat();
  // Bootstrap the authoritative account identity so the provider restores its existing history.
  // Never use an unverified visitor ID left by a different account in browser storage.
  loading = new Promise<GoftinoApi>((resolve, reject) => {
    const existing = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    const script = existing ?? document.createElement("script");
    script.id = SCRIPT_ID;
    script.type = "text/javascript";
    script.async = true;
    let settled = false;
    const cleanup = () => {
      window.clearTimeout(timeout);
      window.removeEventListener("goftino_ready", onReady);
      script.onerror = null;
    };
    const fail = () => {
      if (settled) return;
      settled = true;
      unsafe = true;
      cleanup();
      script.remove();
      reject(connectionError());
    };
    const onReady = () => {
      if (settled) return;
      const api = globalApi();
      if (!api?.open || !api.close || !api.setWidget || !api.setUserId || !api.unsetUserId || !api.destroy) { fail(); return; }
      try {
        prepareChatNotificationCounter();
        api.setWidget({ hasIcon: false, hasSound: false, counter: "#" + CHAT_COUNTER_ID });
        api.close();
        readyApi = api;
        settled = true;
        cleanup();
        resolve(api);
      } catch { fail(); }
    };
    const timeout = window.setTimeout(fail, 30000);
    window.addEventListener("goftino_ready", onReady);
    script.onerror = fail;
    if (existing && globalApi()) onReady();
    else if (!existing) {
      script.src = "https://www.goftino.com/widget/" + WIDGET_ID + "?o=" + encodeURIComponent(userId);
      document.head.appendChild(script);
    }
  });
  return loading;
}

export async function bindExpertChat(userId: string, signal: AbortSignal) {
  const version = bindingVersion;
  const api = await loadGoftino(userId);
  if (signal.aborted || version !== bindingVersion) throw new Error("Chat account changed");
  await new Promise<void>((resolve, reject) => {
    let settled = false;
    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      signal.removeEventListener("abort", cancel);
      if (error) reject(error); else resolve();
    };
    const cancel = () => finish(new Error("Chat account changed"));
    const timeout = window.setTimeout(() => finish(connectionError()), 15000);
    signal.addEventListener("abort", cancel, { once: true });
    try {
      api.setUserId(userId, result => {
        if (signal.aborted || version !== bindingVersion || readyApi !== api) { cancel(); return; }
        let alreadyBound = false;
        if (result?.status === "error" && result.comment === "This userid is already set on widget") {
          try { alreadyBound = api.getUserId?.() === userId; } catch {}
        }
        finish(result?.status === "success" || alreadyBound ? undefined : connectionError());
      });
    } catch { finish(connectionError()); }
  });
}

export function showExpertChat() {
  if (!readyApi || unsafe) throw connectionError();
  prepareChatNotificationCounter();
  readyApi.setWidget({ hasIcon: false, hasSound: false, counter: "#" + CHAT_COUNTER_ID });
  document.documentElement.setAttribute("data-customer-chat-ready", "true");
  bound = true;
  enableChatNotifications();
}

// The session controller serializes this with the next account's initialization.
export async function resetExpertChatIdentity(): Promise<boolean> {
  bindingVersion++;
  hideExpertChat();
  // Do not install a second SDK while the previous SDK is still initializing.
  try { await loading; } catch {}
  const api = readyApi ?? globalApi();
  let clean = !unsafe;
  for (const method of ["close", "unsetUserId", "destroy"] as const) {
    try { api?.[method](); } catch { clean = false; }
  }
  readyApi = null;
  loading = null;
  document.getElementById(SCRIPT_ID)?.remove();
  try {
    if (globalApi() === api) delete (window as Window & { Goftino?: GoftinoApi }).Goftino;
  } catch { clean = false; }
  try { window.localStorage.removeItem("goftino_" + WIDGET_ID); } catch {}
  unsafe = !clean;
  disableChatNotifications();
  return clean;
}

export function openExpertChat() {
  if (!bound || !readyApi || unsafe) throw connectionError();
  readyApi.open();
  markChatOpening();
}
