import { tokenStorage } from "@/features/auth/utils/token-storage";
import { createConversationSession, revokeConversationSession } from "../api/conversation-session.api";
import { bindExpertChat, hideExpertChat, openExpertChat, resetExpertChatIdentity, showExpertChat } from "./goftino";

type Snapshot = { status: "hidden" | "connecting" | "ready" | "error"; sessionId: string | null; error: string };
type Run = {
  sessionId: string; access: string; abort: AbortController;
  timer?: ReturnType<typeof setTimeout>; renewAt: number;
  inflight?: Promise<void>;
};
const HIDDEN: Snapshot = { status: "hidden", sessionId: null, error: "" };
let snapshot = HIDDEN;
const listeners = new Set<() => void>();
let active: Run | null = null;
let dormant: Run | null = null;
let blockedSession: string | null = null;
let barrier: Promise<boolean> = Promise.resolve(true);
const revocations = new Map<string, Promise<boolean>>();
let observers = 0;
let unsubscribe: (() => void) | null = null;
let disposal: ReturnType<typeof setTimeout> | undefined;

export const getChatSnapshot = () => snapshot;
export const getServerChatSnapshot = () => HIDDEN;
export function subscribeChat(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function publish(value: Snapshot) {
  snapshot = value;
  listeners.forEach(listener => listener());
}
function current(run: Run) {
  return active === run && !run.abort.signal.aborted && tokenStorage.getSessionId() === run.sessionId;
}
function stop() {
  const previous = active;
  active = null;
  if (previous) { previous.abort.abort(); clearTimeout(previous.timer); }
  hideExpertChat();
  publish(HIDDEN);
  return previous;
}
function cleanup(access: string | null, sessionId: string | null) {
  const previous = sessionId ? revocations.get(sessionId) : undefined;
  if (previous) return previous;
  let safelyReset = false;
  const operation = barrier.then(async () => {
    let revoked = true;
    try {
      if (access) await revokeConversationSession(access);
    } catch { revoked = false; }
    safelyReset = await resetExpertChatIdentity();
    // Revocation failure must not prevent local teardown or logout.
    return safelyReset && revoked;
  });
  // A server failure does not compromise the locally destroyed widget.
  barrier = operation.then(() => safelyReset, () => false);
  if (sessionId) {
    revocations.set(sessionId, operation);
    if (revocations.size > 20) revocations.delete(revocations.keys().next().value!);
  }
  return operation;
}
function schedule(run: Run, milliseconds: number) {
  clearTimeout(run.timer);
  run.timer = setTimeout(() => { if (current(run)) void connect(run); }, Math.min(2147483647, Math.max(0, milliseconds)));
}
function connect(run: Run): Promise<void> {
  if (!current(run)) return Promise.resolve();
  if (run.inflight) return run.inflight;
  clearTimeout(run.timer);
  const operation = (async () => {
    try {
      const response = await createConversationSession(run.abort.signal);
      if (!current(run)) return;
      run.renewAt = Date.now() + response.renew_after_seconds * 1000;
      await bindExpertChat(response.goftino_user_id, run.abort.signal);
      if (!current(run)) return;
      showExpertChat();
      publish({ status: "ready", sessionId: run.sessionId, error: "" });
      schedule(run, run.renewAt - Date.now());
    } catch {
      if (!current(run)) return;
      run.renewAt = 0;
      hideExpertChat();
      publish({ status: "error", sessionId: run.sessionId, error: "اتصال به گفت‌وگوی کارشناس برقرار نشد. دوباره تلاش کنید؛ در صورت ادامهٔ مشکل صفحه را تازه‌سازی کنید." });
      schedule(run, 30000);
    }
  })();
  run.inflight = operation;
  void operation.finally(() => { if (run.inflight === operation) run.inflight = undefined; });
  return operation;
}
function syncAccount() {
  const sessionId = tokenStorage.getSessionId();
  const access = tokenStorage.getAccessToken();
  if (active?.sessionId === sessionId && access) {
    active.access = access;
    if (active.renewAt && Date.now() >= active.renewAt && !active.inflight) {
      hideExpertChat();
      publish({ status: "connecting", sessionId, error: "" });
      void connect(active);
    }
    return;
  }
  const old = stop() ?? dormant;
  dormant = null;
  if (old && old.sessionId !== sessionId) void cleanup(old.access, old.sessionId);
  if (!observers) {
    if (old && old.sessionId === sessionId && access) dormant = { ...old, access };
    return;
  }
  if (!sessionId || !access || sessionId === blockedSession) return;
  blockedSession = null;
  revocations.delete(sessionId);
  const run: Run = { sessionId, access, abort: new AbortController(), renewAt: 0 };
  active = run;
  publish({ status: "connecting", sessionId, error: "" });
  void barrier.then(safe => {
    if (!current(run)) return;
    if (!safe) {
      publish({ status: "error", sessionId, error: "برای اتصال امن گفت‌وگو، صفحه را تازه‌سازی کنید." });
      return;
    }
    void connect(run);
  });
}
const onVisibility = () => { if (document.visibilityState === "visible") syncAccount(); };

export function observeChatAccount() {
  observers++;
  clearTimeout(disposal);
  if (!unsubscribe) {
    hideExpertChat();
    unsubscribe = tokenStorage.subscribe(syncAccount);
    document.addEventListener("visibilitychange", onVisibility);
  }
  syncAccount();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    observers--;
    // React StrictMode's immediate remount reuses the same observer and in-flight request.
    disposal = setTimeout(() => {
      if (observers) return;
      // Keep the single account observer while the hidden SDK may still exist.
      // A cross-tab logout must also clear an inactive view immediately.
      // Leaving a view is not logout: retain the account identity and provider history.
      const old = stop();
      if (old) dormant = old;
    }, 0);
  };
}

export async function disconnectCustomerChat() {
  const sessionId = tokenStorage.getSessionId();
  const access = tokenStorage.getAccessToken();
  blockedSession = sessionId;
  const old = stop() ?? dormant;
  dormant = null;
  return cleanup(sessionId === old?.sessionId ? access : old?.access ?? access, old?.sessionId ?? sessionId);
}

export function retryCustomerChat() {
  if (!active || !current(active)) return;
  publish({ status: "connecting", sessionId: active.sessionId, error: "" });
  void connect(active);
}
export function openCustomerChat() {
  const run = active;
  if (!run || !current(run) || snapshot.status !== "ready") return;
  try { openExpertChat(); } catch {
    hideExpertChat();
    publish({ status: "error", sessionId: run.sessionId, error: "گفت‌وگو فعلاً در دسترس نیست. دوباره تلاش کنید." });
  }
}
