/* eslint-disable @typescript-eslint/no-require-imports -- Isolated header/cart test boundaries. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
function load(file, overrides) {
  const mod = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(path.resolve(__dirname, file), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  vm.runInNewContext(code, { module: mod, exports: mod.exports, require: name => overrides[name] ?? require(name) });
  return mod.exports;
}
function badge(count, token = null, session = null) {
  let options;
  const Component = load("../components/header-cart-badge.tsx", {
    "@tanstack/react-query": { useQuery: value => { options = value; return { data: count == null ? undefined : { itemCount: count } }; } },
    "@/features/auth/hooks/use-access-token": { useAccessToken: () => token },
    "@/features/cart/constants/cart-query-keys": { CART_QUERY_KEY: ["cart", "current"] },
    "@/features/cart/services/cart.service": { cartService: { getCart: () => { throw Error("Unexpected fetch"); } } },
    "@/features/cart/utils/cart-session.storage": { cartSessionStorage: { read: () => session } },
  }).default;
  return { html: renderToStaticMarkup(React.createElement(Component)), options };
}
test("cart badge hides an empty or unknown cart and renders the cached real count", () => {
  assert.equal(badge(0).html, "");
  assert.equal(badge(null).html, "");
  const { html } = badge(2);
  assert.ok(html.includes("۲"));
  assert.match(html, /bg-secondary-500/);
  assert.match(html, /rounded-full/);
});
test("header reads existing identities without creating a first-time guest cart", () => {
  assert.equal(badge(null).options.enabled(), false);
  assert.equal(badge(null, "access").options.enabled(), true);
  assert.equal(badge(null, null, { token: "guest" }).options.enabled(), true);
});
test("adding an item refreshes an inactive cart cache without retrying the add on a read failure", async () => {
  let config, reads = 0, invalidated;
  const hook = load("../../cart/hooks/use-cart-actions.ts", {
    react: { ...React, useRef: () => ({ current: false }) },
    "@tanstack/react-query": {
      useQueryClient: () => ({
        invalidateQueries: value => { invalidated = value; return Promise.resolve(); },
        fetchQuery: options => options.queryFn({ signal: undefined }),
      }),
      useIsMutating: () => 0,
      useMutation: value => { config = value; return {}; },
    },
    "../services/cart.service": { cartService: { addItem: () => {}, getCart: () => { reads++; return Promise.reject(new Error("offline")); } } },
    "../constants/cart-query-keys": { CART_QUERY_KEY: ["cart", "current"], CART_ADD_MUTATION_KEY: ["cart", "add"] },
  }).useAddToCart;
  hook();
  config.onSuccess();
  await new Promise(setImmediate);
  assert.equal(reads, 1);
  assert.equal(invalidated.refetchType, "none");
  assert.equal(config.retry, false);
});
