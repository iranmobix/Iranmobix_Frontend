export const CHAT_COUNTER_ID = "iranmobix-chat-unread-counter";
type Snapshot = { unread: number; open: boolean };
const EMPTY: Snapshot = { unread: 0, open: false };
let snapshot = EMPTY;
let active = false;
let observer: MutationObserver | null = null;
let audio: AudioContext | null = null;
let lastSoundAt = -Infinity;
const listeners = new Set<() => void>();

export const getChatNotificationSnapshot = () => snapshot;
export const getServerChatNotificationSnapshot = () => EMPTY;
export function subscribeChatNotifications(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function publish(unread: number, open = snapshot.open) {
  if (snapshot.unread === unread && snapshot.open === open) return;
  snapshot = { unread, open };
  listeners.forEach(listener => listener());
}
export function prepareChatNotificationCounter() {
  let counter = document.getElementById(CHAT_COUNTER_ID);
  if (!counter) {
    counter = document.createElement("span");
    counter.id = CHAT_COUNTER_ID;
    counter.hidden = true;
    counter.setAttribute("aria-hidden", "true");
    document.body.appendChild(counter);
  }
  return counter;
}
function readCounter() {
  if (!active) return;
  const text = prepareChatNotificationCounter().textContent?.trim()
    .replace(/[۰-۹]/g, digit => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, digit => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[,٬]/g, "") ?? "";
  const count = /^\d+$/.test(text) ? Number(text) : 0;
  publish(snapshot.open && document.visibilityState === "visible" ? 0 :
    Number.isSafeInteger(count) ? count : 0);
}
function onOpen() {
  if (!active) return;
  publish(document.visibilityState === "visible" ? 0 : snapshot.unread, true);
}
function onClose() {
  if (!active) return;
  publish(snapshot.unread, false);
  readCounter();
}
function onVisibility() {
  if (!active) return;
  if (snapshot.open && document.visibilityState === "visible") publish(0);
  else readCounter();
}
function unlockSound(event: Event) {
  if (!active || !event.isTrusted) return;
  try {
    const Constructor = window.AudioContext ??
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Constructor) return;
    if (!audio || audio.state === "closed") audio = new Constructor();
    const context = audio;
    // Prime the context inside the trusted gesture, including Safari.
    if (context.state !== "running") {
      const silent = context.createBufferSource();
      silent.buffer = context.createBuffer(1, 1, 22050);
      silent.connect(context.destination);
      silent.start();
      void context.resume().catch(() => {});
    }
  } catch {
    // The unread badge remains available when the browser blocks audio.
  }
}
function onMessage() {
  if (!active || (snapshot.open && document.visibilityState === "visible")) return;
  const context = audio;
  if (!context || context.state !== "running" || Date.now() - lastSoundAt < 1200) return;
  lastSoundAt = Date.now();
  try {
    for (const [index, frequency] of [740, 988].entries()) {
      const start = context.currentTime + index * 0.13;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.06, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.12);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
      oscillator.start(start);
      oscillator.stop(start + 0.13);
    }
  } catch {}
}
export function enableChatNotifications() {
  if (active) return;
  active = true;
  const counter = prepareChatNotificationCounter();
  observer = new MutationObserver(readCounter);
  observer.observe(counter, { childList: true, characterData: true, subtree: true });
  window.addEventListener("goftino_getMessage", onMessage);
  window.addEventListener("goftino_openWidget", onOpen);
  window.addEventListener("goftino_closeWidget", onClose);
  window.addEventListener("focus", onVisibility);
  document.addEventListener("visibilitychange", onVisibility);
  document.addEventListener("pointerdown", unlockSound, true);
  document.addEventListener("keydown", unlockSound, true);
  readCounter();
}
export function disableChatNotifications() {
  active = false;
  observer?.disconnect();
  observer = null;
  window.removeEventListener("goftino_getMessage", onMessage);
  window.removeEventListener("goftino_openWidget", onOpen);
  window.removeEventListener("goftino_closeWidget", onClose);
  window.removeEventListener("focus", onVisibility);
  document.removeEventListener("visibilitychange", onVisibility);
  document.removeEventListener("pointerdown", unlockSound, true);
  document.removeEventListener("keydown", unlockSound, true);
  if (audio) { void audio.close().catch(() => {}); audio = null; }
  lastSoundAt = -Infinity;
  document.getElementById(CHAT_COUNTER_ID)?.remove();
  publish(0, false);
}
export function markChatOpening() { onOpen(); }
