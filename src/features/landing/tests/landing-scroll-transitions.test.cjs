/* eslint-disable @typescript-eslint/no-require-imports -- Exercise motion lifecycle with viewport and scroll stubs. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

function setup({ reduced = false } = {}) {
  let effect,
    sequence = 0;
  const frames = new Map(),
    listeners = new Map(),
    motionListeners = new Map();
  const style = () => {
    const values = new Map();
    return {
      values,
      setProperty: (key, value) => values.set(key, value),
      removeProperty: (key) => values.delete(key),
    };
  };
  const sections = [150, 800, 1400].map((top) => ({
    top,
    style: style(),
    getBoundingClientRect() {
      return { top: this.top };
    },
  }));
  const root = { querySelectorAll: () => sections };
  const motion = {
    matches: reduced,
    addEventListener: (key, fn) => motionListeners.set(key, fn),
    removeEventListener: (key) => motionListeners.delete(key),
  };
  const view = {
    innerHeight: 800,
    matchMedia: () => motion,
    requestAnimationFrame(fn) {
      const id = ++sequence;
      frames.set(id, fn);
      return id;
    },
    cancelAnimationFrame: (id) => frames.delete(id),
    addEventListener: (key, fn) => listeners.set(key, fn),
    removeEventListener: (key) => listeners.delete(key),
  };
  const compiled = ts.transpileModule(
    fs.readFileSync(
      path.join(__dirname, "../components/landing-scroll-transitions.tsx"),
      "utf8",
    ),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
      },
    },
  ).outputText;
  const loaded = { exports: {} };
  new Function(
    "require",
    "module",
    "exports",
    "window",
    "ResizeObserver",
    compiled,
  )(
    (name) =>
      name === "react"
        ? {
            useRef: () => ({ current: root }),
            useEffect: (fn) => {
              effect = fn;
            },
          }
        : name.endsWith(".css")
          ? {}
          : require(name),
    loaded,
    loaded.exports,
    view,
    undefined,
  );
  loaded.exports.LandingScrollTransitions({ children: "landing" });
  const cleanup = effect();
  const flush = () => {
    const pending = [...frames.values()];
    frames.clear();
    pending.forEach((fn) => fn());
  };
  return {
    sections,
    root,
    view,
    motion,
    listeners,
    motionListeners,
    frames,
    flush,
    cleanup,
  };
}

test("whole-section entry progresses with scroll and reverses without dragging settled sections", () => {
  const s = setup();
  const entry = (section) => section.style.values.get("--landing-entry");
  const next = s.sections[1];
  s.flush();
  assert.equal(entry(s.sections[0]), undefined);
  assert.equal(Number(entry(next)), 1);

  next.top = 650;
  s.listeners.get("scroll")();
  s.flush();
  const mid = Number(entry(next));
  assert.ok(mid > 0 && mid < 1);

  next.top = 320;
  s.listeners.get("scroll")();
  s.flush();
  assert.equal(entry(next), undefined);

  next.top = 650;
  s.listeners.get("scroll")();
  s.flush();
  assert.equal(Number(entry(next)), mid);
  s.cleanup();
});

test("viewport changes share one frame and reduced motion clears pending transforms", () => {
  const s = setup();
  s.sections[1].top = 690;
  s.flush();
  assert.ok(s.sections[1].style.values.has("--landing-entry"));

  for (let i = 0; i < 12; i++) {
    s.listeners.get("scroll")();
    s.listeners.get("resize")();
  }
  assert.equal(s.frames.size, 1);
  s.motion.matches = true;
  s.motionListeners.get("change")();
  assert.equal(s.frames.size, 0);
  assert.ok(s.sections.every((section) => section.style.values.size === 0));

  s.motion.matches = false;
  s.motionListeners.get("change")();
  assert.equal(s.frames.size, 1);
  s.cleanup();
  assert.equal(s.frames.size, 0);
  assert.equal(s.listeners.size, 0);
  assert.equal(s.motionListeners.size, 0);
});

test("initial reduced motion leaves backgrounds and content in the ordinary flow", () => {
  const s = setup({ reduced: true });
  assert.equal(s.frames.size, 0);
  assert.ok(s.sections.every((section) => section.style.values.size === 0));
  s.cleanup();
});
