/* eslint-disable @typescript-eslint/no-require-imports -- Isolated TypeScript test loader. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const vm = require("node:vm");
const mod = { exports: {} };
vm.runInNewContext(ts.transpileModule(fs.readFileSync(path.join(__dirname, "../utils/user-facing-error.ts"), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { module: mod, exports: mod.exports });
const message = mod.exports.getUserFacingError;
test("service errors never expose server details or validation schemas", () => {
  assert.match(message({ response: { status: 503, data: { detail: "Traceback SQL" } } }), /موقتاً/);
  assert.equal(message({ name: "ZodError", message: "[invalid_type]" }, "fallback"), "fallback");
  assert.equal(message(new Error("Network Error"), "fallback"), "fallback");
  assert.equal(message({ message: "<html>خطای سرور</html>" }, "fallback"), "fallback");
});
test("safe business validation is retained without exposing API field names", () => {
  assert.equal(message({ response: { status: 400, data: { error: { message: "موجودی کافی نیست." } } } }), "موجودی کافی نیست.");
  assert.equal(message({ response: { status: 400, data: { error: { fields: { quantity: ["تعداد را وارد کنید."] } } } } }), "تعداد را وارد کنید.");
});
test("session, rate limit, timeout and offline failures have distinct guidance", () => {
  assert.match(message({ response: { status: 401 } }), /وارد/);
  assert.match(message({ response: { status: 429 } }), /صبر/);
  assert.match(message({ code: "ETIMEDOUT" }), /طول کشید/);
  assert.match(message({ code: "ERR_NETWORK" }), /اینترنت/);
});
