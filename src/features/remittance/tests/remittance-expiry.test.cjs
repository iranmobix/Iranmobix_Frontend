/* eslint-disable @typescript-eslint/no-require-imports -- Feature tests transpile TypeScript modules in memory. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const ts = require("typescript");

function loadFeature(mocks = {}) {
  const cache = new Map();
  function load(file) {
    const full = path.resolve(__dirname, "..", file);
    const resolved = [full, full + ".ts", full + ".tsx"].find(fs.existsSync);
    if (!resolved) throw Error("Unresolved module: " + full);
    if (cache.has(resolved)) return cache.get(resolved).exports;
    const mod = {exports: {}};
    cache.set(resolved, mod);
    const js = ts.transpileModule(fs.readFileSync(resolved, "utf8"), {
      compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true},
    }).outputText;
    new Function("require", "module", "exports", js)(name => {
      if (name in mocks) return mocks[name];
      if (name.startsWith(".")) return load(path.resolve(path.dirname(resolved), name));
      if (name.startsWith("@/")) return load(path.resolve(__dirname, "../../..", name.slice(2)));
      return require(name);
    }, mod, mod.exports);
    return mod.exports;
  }
  return load;
}
const deadline = "2026-12-09T06:28:58.695Z";
const timestamp = Date.parse(deadline);
const payment = () => ({
  expire_time: deadline, total_amount: "40000", currency: "cny", payable_amount_irr: "400000",
  card: [{payment_card_code: "card-1", card_number: "1234", amount: "400000", recipient_name: "Account owner"}],
});
const drafts = () => [{cardCode: "card-1", attachments: [], messages: ["Receipt text"]}];

test("expiry contract accepts UTC deadlines and legacy null/missing values, rejects malformed timestamps", () => {
  const schema = loadFeature()("schemas/remittance-payment.schema").remittancePaymentSchema;
  assert.equal(schema.parse(payment()).expire_time, deadline);
  assert.equal(schema.parse({...payment(), expire_time: null}).expire_time, null);
  const old = payment(); delete old.expire_time;
  assert.equal(schema.parse(old).expire_time, undefined);
  assert.equal(schema.safeParse({...payment(), expire_time: "tomorrow"}).success, false);
});

test("expiry includes the exact deadline and preserves unrestricted legacy remittances", () => {
  const {isRemittanceExpired} = loadFeature()("utils/remittance-expiry");
  assert.equal(isRemittanceExpired(deadline, timestamp - 1), false);
  assert.equal(isRemittanceExpired(deadline, timestamp), true);
  assert.equal(isRemittanceExpired(deadline, timestamp + 1), true);
  assert.equal(isRemittanceExpired(null, timestamp), false);
  assert.equal(isRemittanceExpired(undefined, timestamp), false);
});

test("live expiry updates at the deadline, rechecks sleeping tabs, and cleans up listeners/timers", () => {
  const originalNow = Date.now, originalSet = global.setTimeout, originalClear = global.clearTimeout;
  const originalWindow = global.window, originalDocument = global.document;
  let now = timestamp - 5000, timer, notifications = 0;
  const focus = new Map(), visibility = new Map();
  Date.now = () => now;
  global.setTimeout = (fn, delay) => {timer = {fn, delay}; return 1;};
  global.clearTimeout = () => {timer = undefined;};
  global.window = {addEventListener: (key, fn) => focus.set(key, fn), removeEventListener: key => focus.delete(key)};
  global.document = {addEventListener: (key, fn) => visibility.set(key, fn), removeEventListener: key => visibility.delete(key)};
  try {
    const {watchRemittanceExpiry, isRemittanceExpired} = loadFeature()("utils/remittance-expiry");
    const unsubscribe = watchRemittanceExpiry(deadline, () => notifications++);
    assert.equal(timer.delay, 5000);
    now = timestamp;
    timer.fn();
    assert.equal(isRemittanceExpired(deadline), true);
    assert.equal(timer, undefined);
    assert.equal(notifications, 2);
    visibility.get("visibilitychange")();
    focus.get("focus")();
    assert.equal(notifications, 4);
    unsubscribe();
    assert.equal(focus.size, 0);
    assert.equal(visibility.size, 0);
    assert.equal(timer, undefined);
    const noExpiry = watchRemittanceExpiry(null, () => notifications++);
    assert.equal(notifications, 4);
    noExpiry();
  } finally {
    Date.now = originalNow; global.setTimeout = originalSet; global.clearTimeout = originalClear;
    global.window = originalWindow; global.document = originalDocument;
  }
});

test("expired payment loads no receipt information and cannot start a receipt POST", async () => {
  const originalNow = Date.now;
  Date.now = () => timestamp;
  let receiptReads = 0, posts = 0;
  try {
    const load = loadFeature({
      "../api/remittance.api": {remittanceApi: {
        getPayment: async () => payment(),
        getCustomerReceipts: async () => {receiptReads++;},
        submitReceipts: async () => {posts++;},
      }},
      "@/features/auth/utils/token-storage": {tokenStorage: {getSessionId: () => "session"}},
    });
    const service = load("services/remittance-payment.service");
    const result = await service.loadRemittancePayment("HW-test");
    assert.deepEqual(result.drafts, []);
    assert.equal(receiptReads, 0);
    await assert.rejects(service.submitRemittanceReceipts("HW-test", drafts(), "session", deadline), {name: "RemittanceExpiredError"});
    assert.equal(posts, 0);
  } finally {Date.now = originalNow;}
});

test("expiry during asynchronous receipt preparation still blocks the final POST", async () => {
  const originalNow = Date.now;
  Date.now = () => timestamp - 1;
  let posts = 0;
  try {
    const load = loadFeature({
      "../api/remittance.api": {remittanceApi: {
        downloadReceipt: async () => {
          Date.now = () => timestamp;
          return new Blob(["receipt"], {type: "application/pdf"});
        },
        submitReceipts: async () => {posts++;},
      }},
      "@/features/auth/utils/token-storage": {tokenStorage: {getSessionId: () => "session"}},
    });
    const draft = drafts();
    draft[0].attachments = [{kind: "existing", url: "private-receipt"}];
    await assert.rejects(load("services/remittance-payment.service").submitRemittanceReceipts("HW-test", draft, "session", deadline),
      {name: "RemittanceExpiredError"});
    assert.equal(posts, 0);
  } finally {Date.now = originalNow;}
});

test("legacy null deadline permits a valid receipt and backend 409 still propagates", async () => {
  let posts = 0;
  const conflict = Object.assign(new Error("Conflict"), {response: {status: 409}});
  const load = loadFeature({
    "../api/remittance.api": {remittanceApi: {submitReceipts: async () => {posts++; throw conflict;}}},
    "@/features/auth/utils/token-storage": {tokenStorage: {getSessionId: () => "session"}},
  });
  await assert.rejects(load("services/remittance-payment.service").submitRemittanceReceipts("HW-test", drafts(), "session", null),
    error => error === conflict);
  assert.equal(posts, 1);
});

test("expired UI exposes no account details, upload dialog or sticky payment controls", () => {
  const React = require("react");
  const load = loadFeature({
    "../hooks/use-remittance-expiry": {useRemittanceExpiry: () => true},
    "../hooks/use-remittances": {REMITTANCES_QUERY_KEY: ["profile"]},
    "../services/remittance-payment.service": {validateCardReceipts: () => ({}), submitRemittanceReceipts: () => {throw Error("Unexpected submit");}},
    "./remittance-mobile-payment": {__esModule: true, default: () => null},
    "./remittance-receipt-download": {__esModule: true, default: () => null},
    "@tanstack/react-query": {useQueryClient: () => ({})},
    "@/components/ui/button": {Button: ({children}) => React.createElement("div", {}, children)},
  });
  const Form = load("components/remittance-payment-form").default;
  const html = require("react-dom/server").renderToStaticMarkup(React.createElement(Form, {
    trackingCode: "HW-test", sessionId: "session", payment: payment(), initialDrafts: drafts(),
  }));
  assert.ok(html.includes('href="/remittance"'));
  assert.ok(!html.includes("Account owner"));
  assert.ok(!html.includes("1234"));
  assert.ok(!html.includes('type="file"'));
  assert.ok(!html.includes('type="submit"'));
  assert.ok(!html.includes("<form"));
});

test("countdown renders the actual remaining time in caption/secondary tokens and hides a null deadline", () => {
  const React = require("react");
  const originalNow = Date.now;
  let now = timestamp - 3_723_000;
  Date.now = () => now;
  try {
    const load = loadFeature({
      react: {...React, useCallback: fn => fn, useSyncExternalStore: (_subscribe, snapshot) => snapshot()},
    });
    const Countdown = load("components/remittance-payment-countdown").default;
    const render = expireTime => require("react-dom/server").renderToStaticMarkup(React.createElement(Countdown, {expireTime}));
    const first = render(deadline);
    assert.ok(first.includes("۰۱:۰۲:۰۳"));
    assert.ok(first.includes("text-mobile-caption"));
    assert.ok(first.includes("lg:text-desktop-caption"));
    assert.ok(first.includes("text-secondary-600"));
    now += 1000;
    assert.ok(render(deadline).includes("۰۱:۰۲:۰۲"));
    now = timestamp + 1000;
    assert.ok(render(deadline).includes("۰۰:۰۰:۰۰"));
    assert.equal(render(null), "");
  } finally {Date.now = originalNow;}
});
