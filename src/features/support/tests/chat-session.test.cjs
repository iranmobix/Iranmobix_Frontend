/* eslint-disable @typescript-eslint/no-require-imports -- Isolate account lifecycle and SDK boundaries. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");
const ts = require("typescript");

const deferred = () => { let resolve, reject; const promise = new Promise((ok, no) => { resolve = ok; reject = no; }); return { promise, resolve, reject }; };
const flush = async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); };
function clock() {
  let now = 0, id = 0;
  const timers = new Map();
  return {
    now: () => now,
    setTimeout(fn, ms) { const key = ++id; timers.set(key, { fn, at: now + ms }); return key; },
    clearTimeout(key) { timers.delete(key); },
    async tick(ms) {
      now += ms;
      for (let guard = 0; guard < 100; guard++) {
        const entry = [...timers].find(([, timer]) => timer.at <= now);
        if (!entry) return;
        timers.delete(entry[0]); entry[1].fn(); await flush();
      }
      throw Error("Runaway timer");
    },
  };
}
function load(relative, modules, globals = {}) {
  const file = path.join(__dirname, "..", relative);
  const compiled = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  }).outputText;
  const loaded = { exports: {} };
  vm.runInNewContext(compiled, {
    exports: loaded.exports, module: loaded,
    require(name) { assert.ok(name in modules, "Unexpected module: " + name); return modules[name]; },
    AbortController, URL, console, ...globals,
  }, { filename: file });
  return loaded.exports;
}
function setup(options = {}) {
  let session = options.guest ? null : "A", access = options.guest ? null : "access-A";
  const events = [], watchers = new Set(), c = clock();
  const storage = {
    getSessionId: () => session, getAccessToken: () => access,
    subscribe(fn) { watchers.add(fn); return () => watchers.delete(fn); },
  };
  const chat = load("services/chat-binding-session.ts", {
    "@/features/auth/utils/token-storage": { tokenStorage: storage },
    "../api/conversation-session.api": {
      createConversationSession: async signal => {
        events.push(["post", access]);
        return options.post ? options.post(access, signal) : { goftino_user_id: "user-" + session, renew_after_seconds: 2 };
      },
      revokeConversationSession: async token => { events.push(["delete", token]); await options.revoke?.(token); },
    },
    "./goftino": {
      hideExpertChat: () => events.push(["hide"]),
      resetExpertChatIdentity: async () => { events.push(["destroy"]); return options.clean !== false; },
      bindExpertChat: async (id, signal) => { events.push(["bind", id]); await options.bind?.(id, signal); },
      showExpertChat: () => events.push(["show"]),
      openExpertChat: () => events.push(["open"]),
    },
  }, {
    Date: { now: c.now }, setTimeout: c.setTimeout, clearTimeout: c.clearTimeout,
    document: { visibilityState: "visible", addEventListener() {}, removeEventListener() {} },
  });
  return { chat, events, c, change(nextSession, nextAccess) { session = nextSession; access = nextAccess; watchers.forEach(fn => fn()); } };
}

test("guest chat stays hidden and sends no session request", async () => {
  const h = setup({ guest: true }); h.chat.observeChatAccount(); await flush();
  assert.equal(h.chat.getChatSnapshot().status, "hidden");
  assert.equal(h.events.some(([type]) => type === "post"), false);
});
test("StrictMode remount shares one automatic connection", async () => {
  const h = setup(); const stop = h.chat.observeChatAccount(); stop(); h.chat.observeChatAccount();
  await flush(); await h.c.tick(0);
  assert.equal(h.events.filter(([type]) => type === "post").length, 1);
  assert.equal(h.events.filter(([type]) => type === "show").length, 1);
});
test("renewal waits for the server interval, uses the refreshed token and keeps the SDK", async () => {
  const h = setup(); h.chat.observeChatAccount(); await flush();
  await h.c.tick(1999); h.change("A", "rotated-A");
  assert.equal(h.events.filter(([type]) => type === "post").length, 1);
  await h.c.tick(1);
  assert.equal(h.events.filter(([type]) => type === "post")[1][1], "rotated-A");
  assert.equal(h.events.some(([type]) => type === "destroy"), false);
});
test("logout hides immediately, stops renewals, revokes old access before destruction", async () => {
  const gate = deferred(), h = setup({ revoke: () => gate.promise });
  h.chat.observeChatAccount(); await flush(); const exiting = h.chat.disconnectCustomerChat();
  assert.equal(h.chat.getChatSnapshot().status, "hidden");
  await flush(); assert.equal(h.events.some(([type]) => type === "destroy"), false);
  assert.equal(h.events.find(([type]) => type === "delete")[1], "access-A");
  gate.resolve(); await exiting; const before = h.events.filter(([type]) => type === "post").length;
  h.change(null, null); await h.c.tick(10000);
  assert.equal(h.events.filter(([type]) => type === "post").length, before);
  assert.ok(h.events.findIndex(([type]) => type === "delete") < h.events.findIndex(([type]) => type === "destroy"));
});
test("late POST from the previous account cannot bind or reveal history", async () => {
  const gate = deferred(), h = setup({ post: token => token === "access-A" ? gate.promise : Promise.resolve({ goftino_user_id: "user-B", renew_after_seconds: 2 }) });
  h.chat.observeChatAccount(); await flush(); h.change("B", "access-B"); await flush();
  gate.resolve({ goftino_user_id: "user-A", renew_after_seconds: 2 }); await flush();
  assert.equal(h.events.some(([type, id]) => type === "bind" && id === "user-A"), false);
  assert.equal(h.chat.getChatSnapshot().sessionId, "B");
  assert.equal(h.events.filter(([type]) => type === "show").length, 1);
});
test("late setUserId callback for an old account cannot show its widget", async () => {
  const gate = deferred(), h = setup({ bind: id => id === "user-A" ? gate.promise : Promise.resolve() });
  h.chat.observeChatAccount(); await flush(); h.change("B", "access-B"); await flush();
  gate.resolve(); await flush();
  assert.equal(h.events.filter(([type]) => type === "show").length, 1);
  assert.equal(h.chat.getChatSnapshot().sessionId, "B");
});
test("cross-tab logout revokes the cached old token and hides the widget", async () => {
  const h = setup(); h.chat.observeChatAccount(); await flush(); h.change(null, null); await flush();
  assert.equal(h.chat.getChatSnapshot().status, "hidden");
  assert.deepEqual(h.events.find(([type]) => type === "delete"), ["delete", "access-A"]);
  assert.ok(h.events.some(([type]) => type === "destroy"));
});
test("failed connection/renewal hides all chat and cannot open prior history", async () => {
  let calls = 0;
  const h = setup({ post: async () => { if (++calls > 1) throw Error("503"); return { goftino_user_id: "user-A", renew_after_seconds: 2 }; } });
  h.chat.observeChatAccount(); await flush(); await h.c.tick(2000); h.chat.openCustomerChat();
  assert.equal(h.chat.getChatSnapshot().status, "error");
  assert.equal(h.events.some(([type]) => type === "open"), false);
  assert.equal(h.events.at(-1)[0], "hide");
});
test("server revocation failure still destroys local chat and allows local logout", async () => {
  const h = setup({ revoke: async () => { throw Error("offline"); } });
  h.chat.observeChatAccount(); await flush();
  assert.equal(await h.chat.disconnectCustomerChat(), false);
  assert.ok(h.events.some(([type]) => type === "destroy"));
  assert.equal(h.chat.getChatSnapshot().status, "hidden");
});
test("failed identity cleanup blocks the next account instead of exposing history", async () => {
  const h = setup({ clean: false }); h.chat.observeChatAccount(); await flush(); h.change("B", "access-B"); await flush();
  assert.equal(h.chat.getChatSnapshot().status, "error");
  assert.equal(h.events.some(([type, token]) => type === "post" && token === "access-B"), false);
});
test("remounting the same login does not suppress its next logout revocation", async () => {
  const h = setup(); const stop = h.chat.observeChatAccount(); await flush(); stop(); await h.c.tick(0); await flush();
  h.chat.observeChatAccount(); await flush(); await h.chat.disconnectCustomerChat();
  assert.equal(h.events.filter(([type]) => type === "delete").length, 1);
});

test("session API posts an empty JSON body; DELETE uses old Bearer and accepts bodyless 204", async () => {
  const calls = [];
  const api = load("api/conversation-session.api.ts", {
    axios: { delete: async (url, config) => { calls.push(["delete", url, config]); return { status: 204 }; } },
    "@/shared/api/client": { post: async (url, body, config) => { calls.push(["post", url, body, config]); return { data: { goftino_user_id: "user", renew_after_seconds: 50 } }; } },
    "@/features/auth/utils/token-storage": { tokenStorage: { getAccessToken: () => "current" } },
    zod: require("zod"),
  }, { process: { env: { NEXT_PUBLIC_API_URL: "https://iranmobix.com" } } });
  const result = await api.createConversationSession();
  assert.equal(result.renew_after_seconds, 50);
  assert.equal(calls[0][1], "/api/customer/conversations/session/");
  assert.deepEqual(Object.keys(calls[0][2]), []);
  await api.revokeConversationSession("OLD");
  assert.equal(calls[1][2].headers.Authorization, "Bearer OLD");
});

function sdkSetup() {
  const c = clock(), nodes = new Map(), attrs = new Map(), listeners = new Map(), calls = [], callbacks = [];
  const api = {
    open: () => calls.push("open"), close: () => calls.push("close"),
    unsetUserId: () => calls.push("unset"), destroy: () => calls.push("destroy"),
    setWidget: value => calls.push(["widget", value.hasIcon, value]),
    setUserId: (id, callback) => { calls.push(["setUserId", id]); callbacks.push(callback); },
  };
  const window = {
    Goftino: undefined, setTimeout: c.setTimeout, clearTimeout: c.clearTimeout,
    localStorage: { removeItem: key => calls.push(["removeStorage", key]) },
    addEventListener(name, fn) { if (!listeners.has(name)) listeners.set(name, new Set()); listeners.get(name).add(fn); },
    removeEventListener(name, fn) { listeners.get(name)?.delete(fn); },
  };
  const document = {
    head: { appendChild(node) { nodes.set(node.id, node); calls.push(["append", node.id]); } },
    getElementById: id => nodes.get(id) ?? null,
    createElement() { return { remove() { nodes.delete(this.id); } }; },
    documentElement: { setAttribute: (k, v) => attrs.set(k, v), removeAttribute: k => attrs.delete(k) },
  };
  const sdk = load("services/goftino.ts", { "./chat-notifications": {
    CHAT_COUNTER_ID: "iranmobix-chat-unread-counter", disableChatNotifications() {}, enableChatNotifications() {}, markChatOpening() {}, prepareChatNotificationCounter() {},
  } }, { window, document });
  return { sdk, calls, callbacks, attrs, api, script: () => nodes.get("iranmobix-goftino"), ready() { window.Goftino = api; for (const fn of listeners.get("goftino_ready") ?? []) fn(); } };
}
test("SDK is installed once, never shown before a successful identity callback, and reused for renewal", async () => {
  const h = sdkSetup(), signal = new AbortController().signal;
  const binding = h.sdk.bindExpertChat("first", signal); await flush();
  assert.equal(h.calls.filter(c => Array.isArray(c) && c[0] === "append" && c[1] === "iranmobix-goftino").length, 1);
  assert.throws(() => h.sdk.openExpertChat());
  assert.equal(h.attrs.has("data-customer-chat-ready"), false);
  h.ready(); await flush(); h.callbacks.shift()({ status: "success" }); await binding;
  assert.equal(h.attrs.has("data-customer-chat-ready"), false);
  h.sdk.showExpertChat(); h.sdk.openExpertChat();
  const renewal = h.sdk.bindExpertChat("first", signal); await flush(); h.callbacks.shift()({ status: "success" }); await renewal;
  assert.equal(h.calls.filter(c => Array.isArray(c) && c[0] === "append" && c[1] === "iranmobix-goftino").length, 1);
});
test("SDK rejection never enables chat; teardown calls close, unset and destroy in order", async () => {
  const h = sdkSetup(), signal = new AbortController().signal;
  const binding = h.sdk.bindExpertChat("first", signal); h.ready(); await flush();
  h.callbacks.shift()({ status: "error" }); await assert.rejects(binding);
  assert.equal(h.attrs.has("data-customer-chat-ready"), false);
  await h.sdk.resetExpertChatIdentity();
  assert.deepEqual(h.calls.filter(c => typeof c === "string").slice(-3), ["close", "unset", "destroy"]);
});
test("pending old identity callback is ignored after abort and destroy", async () => {
  const h = sdkSetup(), abort = new AbortController();
  const binding = h.sdk.bindExpertChat("old", abort.signal); h.ready(); await flush();
  const result = assert.rejects(binding); abort.abort(); await result;
  await h.sdk.resetExpertChatIdentity(); h.callbacks.shift()({ status: "success" }); await flush();
  assert.equal(h.attrs.has("data-customer-chat-ready"), false);
  assert.throws(() => h.sdk.openExpertChat());
});


function loginSetup() {
  const calls = [], gate = deferred();
  let currentSession = "old";
  let success;
  const hook = load("../auth/hooks/useOtpFlow.ts", {
    react: { useState: initial => [initial, value => calls.push(["state", value])] },
    "../hooks/useRequestOtp": { useRequestOtp: () => ({}) },
    "../hooks/useResendOtp": { useResendOtp: () => ({}) },
    "../hooks/useVerifyOtp": { useVerifyOtp: options => { success = options.onSuccess; return {}; } },
    "./useOtpResendTimer": { useResendTimer: () => ({ secondsLeft: 0 }) },
    "../utils/token-storage": { tokenStorage: {
      getSessionId: () => currentSession,
      setAccessToken: value => calls.push(["access", value]),
      setRefreshToken: value => calls.push(["refresh", value]),
    } },
    "@/features/support/services/chat-binding-session": { disconnectCustomerChat: async () => { calls.push(["disconnect"]); await gate.promise; } },
  });
  hook.useOtpFlow();
  return { calls, gate, success, changeSession: value => { currentSession = value; } };
}
test("login waits for old chat revocation before replacing the access token", async () => {
  const h = loginSetup();
  const result = h.success({ access: "new-access", refresh: "new-refresh", user: {} });
  await flush(); assert.equal(h.calls.some(([kind]) => kind === "access"), false);
  h.gate.resolve(); await result;
  assert.ok(h.calls.findIndex(([kind]) => kind === "disconnect") < h.calls.findIndex(([kind]) => kind === "access"));
});
test("login cannot overwrite an account changed in another tab during cleanup", async () => {
  const h = loginSetup();
  const result = h.success({ access: "new-access", refresh: "new-refresh", user: {} });
  h.changeSession("another-login"); h.gate.resolve(); await assert.rejects(result);
  assert.equal(h.calls.some(([kind]) => kind === "access"), false);
});
test("OTP mutation awaits asynchronous session cleanup instead of completing login early", async () => {
  const gate = deferred();
  const hook = load("../auth/hooks/useVerifyOtp.ts", {
    "@tanstack/react-query": { useMutation: options => options },
    "../services/auth.service": { verifyOtp: () => {} },
  });
  const result = hook.useVerifyOtp({ onSuccess: () => gate.promise }).onSuccess({});
  assert.equal(result, gate.promise); gate.resolve(); await result;
});
test("SDK teardown waits for an in-progress load before destroying its instance", async () => {
  const h = sdkSetup(), controller = new AbortController();
  const binding = h.sdk.bindExpertChat("old", controller.signal);
  const rejected = assert.rejects(binding);
  controller.abort();
  const ending = h.sdk.resetExpertChatIdentity(); await flush();
  assert.equal(h.calls.includes("destroy"), false);
  h.ready(); await rejected; await ending;
  assert.equal(h.calls.includes("destroy"), true);
  assert.equal(h.attrs.has("data-customer-chat-ready"), false);
});


test("already-set response succeeds only when SDK identity exactly matches the server identity", async () => {
  const h = sdkSetup(), signal = new AbortController().signal;
  h.api.getUserId = () => "expected";
  const binding = h.sdk.bindExpertChat("expected", signal);
  h.ready(); await flush();
  h.callbacks.shift()({ status: "error", comment: "This userid is already set on widget" });
  await binding; h.sdk.showExpertChat();
  assert.equal(h.attrs.get("data-customer-chat-ready"), "true");
});
test("already-set response with another SDK identity cannot reveal the widget", async () => {
  const h = sdkSetup(), signal = new AbortController().signal;
  h.api.getUserId = () => "someone-else";
  const binding = h.sdk.bindExpertChat("expected", signal);
  h.ready(); await flush();
  h.callbacks.shift()({ status: "error", comment: "This userid is already set on widget" });
  await assert.rejects(binding);
  assert.equal(h.attrs.has("data-customer-chat-ready"), false);
  assert.throws(() => h.sdk.openExpertChat());
});
test("matching identity cannot turn unrelated provider errors into success", async () => {
  const h = sdkSetup(), signal = new AbortController().signal;
  h.api.getUserId = () => "expected";
  const binding = h.sdk.bindExpertChat("expected", signal);
  h.ready(); await flush();
  h.callbacks.shift()({ status: "error", comment: "Connection failed" });
  await assert.rejects(binding);
  assert.equal(h.attrs.has("data-customer-chat-ready"), false);
});
test("renewal tolerates an already-bound identity without reinstalling the SDK", async () => {
  const h = sdkSetup(), signal = new AbortController().signal;
  h.api.getUserId = () => "expected";
  const initial = h.sdk.bindExpertChat("expected", signal);
  h.ready(); await flush(); h.callbacks.shift()({ status: "success" }); await initial;
  h.sdk.showExpertChat();
  const renewed = h.sdk.bindExpertChat("expected", signal);
  await flush(); h.callbacks.shift()({ status: "error", comment: "This userid is already set on widget" }); await renewed;
  assert.equal(h.calls.filter(c => Array.isArray(c) && c[0] === "append" && c[1] === "iranmobix-goftino").length, 1);
  assert.equal(h.attrs.get("data-customer-chat-ready"), "true");
});

function notificationSetup() {
  const windowListeners = new Map(), documentListeners = new Map(), nodes = new Map(), observations = [];
  let now = 0, notes = 0; const contexts = [];
  const listen = map => (name, fn) => { if (!map.has(name)) map.set(name, new Set()); map.get(name).add(fn); };
  const unlisten = map => (name, fn) => map.get(name)?.delete(fn);
  class AudioContext {
    constructor() { this.state = "suspended"; this.currentTime = 0; this.destination = {}; contexts.push(this); }
    resume() { this.state = "running"; return Promise.resolve(); }
    close() { this.state = "closed"; return Promise.resolve(); }
    createBuffer() { return {}; }
    createBufferSource() { return { connect() {}, start() {} }; }
    createOscillator() { return { frequency: { setValueAtTime() {} }, connect() {}, start() { notes++; }, stop() {}, disconnect() {} }; }
    createGain() { return { gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, disconnect() {} }; }
  }
  const document = {
    visibilityState: "visible",
    getElementById: id => nodes.get(id) ?? null,
    createElement() { return { textContent: "", setAttribute() {}, remove() { nodes.delete(this.id); } }; },
    body: { appendChild(node) { nodes.set(node.id, node); } },
    addEventListener: listen(documentListeners), removeEventListener: unlisten(documentListeners),
  };
  const window = { AudioContext, addEventListener: listen(windowListeners), removeEventListener: unlisten(windowListeners) };
  class MutationObserver {
    constructor(callback) { this.callback = callback; observations.push(this); this.active = false; }
    observe() { this.active = true; }
    disconnect() { this.active = false; }
  }
  const service = load("services/chat-notifications.ts", {}, { window, document, MutationObserver, Date: { now: () => now } });
  return {
    service, document, observations,
    message() { windowListeners.get("goftino_getMessage")?.forEach(fn => fn({})); },
    open() { windowListeners.get("goftino_openWidget")?.forEach(fn => fn({})); },
    close() { windowListeners.get("goftino_closeWidget")?.forEach(fn => fn({})); },
    gesture(trusted = true) { documentListeners.get("pointerdown")?.forEach(fn => fn({ isTrusted: trusted })); },
    count(value) { service.prepareChatNotificationCounter().textContent = String(value); observations.forEach(o => { if (o.active) o.callback(); }); },
    advance(ms) { now += ms; },
    notes: () => notes,
    context: () => contexts.at(-1),
  };
}
test("custom unread badge uses the SDK's authoritative count, including existing unread messages", () => {
  const h = notificationSetup();
  h.service.prepareChatNotificationCounter().textContent = "3";
  h.service.enableChatNotifications();
  assert.equal(h.service.getChatNotificationSnapshot().unread, 3);
  h.count("۱۲");
  assert.equal(h.service.getChatNotificationSnapshot().unread, 12);
});
test("opening visible chat clears unread and messages already being read do not reappear", () => {
  const h = notificationSetup(); h.service.enableChatNotifications(); h.count(2); h.open();
  assert.equal(h.service.getChatNotificationSnapshot().unread, 0);
  h.count(3); assert.equal(h.service.getChatNotificationSnapshot().unread, 0);
  h.count(0); h.close(); h.count(1);
  assert.equal(h.service.getChatNotificationSnapshot().unread, 1);
});
test("notification sound requires a trusted user gesture and plays only for unseen new messages", () => {
  const h = notificationSetup(); h.service.enableChatNotifications();
  h.message(); assert.equal(h.notes(), 0);
  h.gesture(false); h.message(); assert.equal(h.notes(), 0);
  h.gesture(); h.message(); assert.equal(h.notes(), 2);
  h.advance(2000); h.open(); h.message(); assert.equal(h.notes(), 2);
  h.document.visibilityState = "hidden"; h.message(); assert.equal(h.notes(), 4);
});
test("renewal does not duplicate notification listeners or create multiple sounds", () => {
  const h = notificationSetup(); h.service.enableChatNotifications(); h.service.enableChatNotifications();
  h.gesture(); h.message();
  assert.equal(h.notes(), 2);
  assert.equal(h.observations.filter(o => o.active).length, 1);
  h.message(); assert.equal(h.notes(), 2);
});
test("logout stops sound and prevents old unread state or message events leaking to another login", () => {
  const h = notificationSetup(); h.service.enableChatNotifications(); h.gesture(); h.count(5);
  h.service.disableChatNotifications();
  assert.equal(h.context().state, "closed");
  assert.equal(h.service.getChatNotificationSnapshot().unread, 0);
  h.message(); h.count(99);
  assert.equal(h.notes(), 0);
  assert.equal(h.service.getChatNotificationSnapshot().unread, 0);
  h.service.prepareChatNotificationCounter().textContent = "";
  h.service.enableChatNotifications(); h.message();
  assert.equal(h.notes(), 0);
  assert.equal(h.service.getChatNotificationSnapshot().unread, 0);
});
test("SDK counter is configured on the custom button bridge, without a duplicate native sound", async () => {
  const h = sdkSetup(), signal = new AbortController().signal;
  const binding = h.sdk.bindExpertChat("first", signal);
  h.ready(); await flush(); h.callbacks.shift()({ status: "success" }); await binding;
  h.sdk.showExpertChat();
  const options = h.calls.filter(c => Array.isArray(c) && c[0] === "widget").at(-1)[2];
  assert.equal(options.counter, "#iranmobix-chat-unread-counter");
  assert.equal(options.hasSound, false);
  assert.equal(options.hasIcon, false);
});


test("cold bootstrap restores the server-approved identity instead of creating an anonymous visitor", async () => {
  const h = sdkSetup(), signal = new AbortController().signal;
  const binding = h.sdk.bindExpertChat("account-history-id", signal);
  const script = h.script();
  assert.equal(new URL(script.src).searchParams.get("o"), "account-history-id");
  assert.equal(h.calls.some(c => Array.isArray(c) && c[0] === "removeStorage"), false);
  assert.equal(h.attrs.has("data-customer-chat-ready"), false);
  h.ready(); await flush(); h.callbacks.shift()({ status: "success" }); await binding;
});
test("bootstrap never substitutes another browser visitor for the server identity", async () => {
  const h = sdkSetup(), signal = new AbortController().signal;
  const binding = h.sdk.bindExpertChat("current/id?x=1", signal);
  assert.equal(new URL(h.script().src).searchParams.get("o"), "current/id?x=1");
  assert.equal(new URL(h.script().src).searchParams.has("x"), false);
  h.ready(); await flush(); h.callbacks.shift()({ status: "success" }); await binding;
});
test("leaving a view hides chat and stops timers without revoking or destroying account history", async () => {
  const h = setup(); const stop = h.chat.observeChatAccount(); await flush(); stop(); await h.c.tick(0);
  assert.equal(h.chat.getChatSnapshot().status, "hidden");
  assert.equal(h.events.some(([type]) => type === "delete" || type === "destroy"), false);
  const count = h.events.filter(([type]) => type === "post").length;
  await h.c.tick(10000);
  assert.equal(h.events.filter(([type]) => type === "post").length, count);
  h.chat.observeChatAccount(); await flush();
  assert.equal(h.chat.getChatSnapshot().status, "ready");
  assert.equal(h.events.some(([type]) => type === "destroy"), false);
});
test("an account switched while the view was absent is cleaned before binding the next account", async () => {
  const h = setup(); const stop = h.chat.observeChatAccount(); await flush(); stop(); await h.c.tick(0);
  h.change("B", "access-B"); h.chat.observeChatAccount(); await flush();
  const deletion = h.events.findIndex(([type, value]) => type === "delete" && value === "access-A");
  const binding = h.events.findIndex(([type, value]) => type === "bind" && value === "user-B");
  assert.ok(deletion >= 0 && binding > deletion);
  assert.equal(h.chat.getChatSnapshot().sessionId, "B");
});
test("logout still clears a dormant view before tokens are removed", async () => {
  const h = setup(); const stop = h.chat.observeChatAccount(); await flush(); stop(); await h.c.tick(0);
  await h.chat.disconnectCustomerChat();
  assert.equal(h.events.find(([type]) => type === "delete")[1], "access-A");
  assert.equal(h.events.filter(([type]) => type === "destroy").length, 1);
});


test("cross-tab logout clears even an inactive chat view immediately", async () => {
  const h = setup(); const stop = h.chat.observeChatAccount(); await flush(); stop(); await h.c.tick(0);
  h.change(null, null); await flush();
  assert.ok(h.events.some(([type, token]) => type === "delete" && token === "access-A"));
  assert.equal(h.events.filter(([type]) => type === "destroy").length, 1);
  assert.equal(h.chat.getChatSnapshot().status, "hidden");
});
test("inactive views observe account changes without reconnecting the SDK in the background", async () => {
  const h = setup(); const stop = h.chat.observeChatAccount(); await flush(); stop(); await h.c.tick(0);
  h.change("A", "rotated-A"); await flush();
  assert.equal(h.events.filter(([type]) => type === "post").length, 1);
  h.change("B", "access-B"); await flush();
  assert.ok(h.events.some(([type, token]) => type === "delete" && token === "rotated-A"));
  assert.equal(h.events.filter(([type]) => type === "post").length, 1);
});

function sessionHttpHarness({ rejectRenewed = false, changeAccountDuringRefresh = false } = {}) {
  const axios = require("axios"), calls = [];
  let access = "old-access", refreshes = 0, clears = 0;
  const storage = {
    getAccessToken: () => access, getRefreshToken: () => "refresh-token",
    clearTokens() { access = null; clears++; },
  };
  const client = axios.create({
    adapter: async config => {
      const authorization = config.headers.get("Authorization");
      calls.push({ authorization, body: config.data, url: config.url });
      const response = { status: 401, data: {}, config, headers: {}, statusText: "Unauthorized" };
      if (authorization === "Bearer old-access" || rejectRenewed)
        throw new axios.AxiosError("Unauthorized", "ERR_BAD_REQUEST", config, undefined, response);
      return { ...response, status: 200, statusText: "OK", data: { goftino_user_id: "stable-user", renew_after_seconds: 145 } };
    },
  });
  const interceptor = load("../../shared/api/interceptors.ts", {
    axios, "@/features/auth/utils/token-storage": { tokenStorage: storage },
    "@/features/auth/services/token.service": { refreshAccessToken: async () => {
      refreshes++; access = changeAccountDuringRefresh ? "other-login" : "new-access"; return "new-access";
    } },
  });
  interceptor.setupInterceptors(client);
  const api = load("api/conversation-session.api.ts", {
    axios, "@/shared/api/client": client,
    "@/features/auth/utils/token-storage": { tokenStorage: storage }, zod: require("zod"),
  });
  return { api, calls, refreshes: () => refreshes, clears: () => clears };
}
test("a session 401 refreshes the token and retries the same POST exactly once", async () => {
  const h = sessionHttpHarness();
  const result = await h.api.createConversationSession();
  assert.equal(result.goftino_user_id, "stable-user");
  assert.equal(h.refreshes(), 1);
  assert.deepEqual(h.calls.map(call => call.authorization), ["Bearer old-access", "Bearer new-access"]);
  assert.ok(h.calls.every(call => call.url === "/api/customer/conversations/session/" && call.body === "{}"));
});
test("a repeated session 401 cannot start a refresh/retry loop", async () => {
  const h = sessionHttpHarness({ rejectRenewed: true });
  await assert.rejects(h.api.createConversationSession());
  assert.equal(h.calls.length, 2);
  assert.equal(h.refreshes(), 1);
  assert.equal(h.clears(), 1);
});
test("an account switched during refresh cannot receive the previous account's session retry", async () => {
  const h = sessionHttpHarness({ changeAccountDuringRefresh: true });
  await assert.rejects(h.api.createConversationSession());
  assert.equal(h.calls.length, 1);
  assert.equal(h.calls[0].authorization, "Bearer old-access");
});
test("normal access-token renewal preserves the auth session that owns the existing widget", async () => {
  const changes = [];
  const service = load("../auth/services/token.service.ts", {
    axios: require("axios"), zod: require("zod"),
    "../api/token.api": { tokenApi: { refresh: async () => ({ access: "new-access" }) } },
    "../utils/token-storage": { tokenStorage: {
      getAccessToken: () => "old-access", getRefreshToken: () => "refresh-token",
      setAccessToken: (value, options) => changes.push([value, options.preserveSession]),
    } },
  });
  assert.equal(await service.refreshAccessToken("old-access", "refresh-token"), "new-access");
  assert.deepEqual(changes, [["new-access", true]]);
});
