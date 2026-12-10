/* eslint-disable @typescript-eslint/no-require-imports -- Contract tests transpile feature modules in memory. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const ts = require("typescript");
const React = require("react");

function feature(mocks = {}) {
  const cache = new Map();
  function load(file) {
    const full = path.resolve(__dirname, "..", file);
    const resolved = [full, full + ".ts", full + ".tsx"].find(fs.existsSync);
    if (!resolved) throw Error("Unresolved: " + full);
    if (cache.has(resolved)) return cache.get(resolved).exports;
    const mod = {exports: {}};
    cache.set(resolved, mod);
    const source = ts.transpileModule(fs.readFileSync(resolved, "utf8"), {
      compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true},
    }).outputText;
    new Function("require", "module", "exports", source)(name => {
      if (name in mocks) return mocks[name];
      if (name.startsWith(".")) return load(path.resolve(path.dirname(resolved), name));
      return require(name);
    }, mod, mod.exports);
    return mod.exports;
  }
  return load;
}
const members = [
  {image: "https://example.test/first.jpg", job_title: "Operations", full_name: "First member"},
  {image: null, job_title: "Finance", full_name: "Second member"},
  {image: "https://example.test/third.jpg", job_title: "Sales", full_name: "Third member"},
];

test("team API reads the public direct array, preserves server order and accepts a missing photo", async () => {
  const requests = [];
  const load = feature({"@/shared/api": {httpGet: async (...args) => {requests.push(args); return members;}}});
  const signal = new AbortController().signal;
  assert.deepEqual(await load("api/team.api").teamApi.list(signal), members);
  assert.equal(requests[0][0], "/api/team/");
  assert.equal(requests[0][1].headers.Authorization, false);
  assert.equal(requests[0][1].signal, signal);
  const schema = load("schemas/team.schema").teamListSchema;
  assert.deepEqual(schema.parse([]), []);
  assert.equal(schema.safeParse({results: members}).success, false);
  assert.equal(schema.safeParse([{full_name: "Name", job_title: "Role"}]).success, false);
});

test("team request errors remain errors instead of showing invented members", async () => {
  const error = new Error("Unavailable");
  const load = feature({"@/shared/api": {httpGet: async () => {throw error;}}});
  await assert.rejects(load("api/team.api").teamApi.list(), issue => issue === error);
});

test("about-team query has its own cache and passes cancellation to the new API", async () => {
  let options;
  const load = feature({
    "@tanstack/react-query": {useQuery: value => {options = value; return {};}},
    "../api/team.api": {teamApi: {list: async signal => signal}},
  });
  load("hooks/use-about-team").useAboutTeam();
  assert.deepEqual(options.queryKey, ["about-us", "team"]);
  assert.equal(options.retry, false);
  assert.notEqual(options.enabled, false);
  assert.equal(options.refetchOnWindowFocus, false);
  assert.equal(await options.queryFn({signal: "signal"}), "signal");
});

test("team cards bind image, job_title and full_name without sorting, requiring IDs or discarding photo-less members", () => {
  const load = feature({
    "../hooks/use-about-team": {useAboutTeam: () => ({data: members})},
    "embla-carousel-react": {__esModule: true, default: () => [() => {}, {}]},
    "@/shared/components/section-data-state": {SectionDataState: () => null},
    "next/image": {__esModule: true, default: ({src, alt}) => React.createElement("img", {src, alt})},
  });
  const Team = load("components/about-team-section").AboutTeamSection;
  const html = require("react-dom/server").renderToStaticMarkup(React.createElement(Team));
  assert.equal((html.match(/<article\b/g) || []).length, 3);
  assert.equal((html.match(/<img\b/g) || []).length, 2);
  assert.ok(html.indexOf("First member") < html.indexOf("Second member"));
  assert.ok(html.indexOf("Second member") < html.indexOf("Third member"));
  for (const member of members) {
    assert.ok(html.includes(member.full_name));
    assert.ok(html.includes(member.job_title));
  }
});

test("auto-scroll starts only for overflowing rows with loop copies and pauses on hover, focus, reduced motion and hidden tabs", async () => {
  const saved = {window: global.window, document: global.document, resize: global.ResizeObserver, intersection: global.IntersectionObserver};
  const media = new EventTarget(); media.matches = false;
  global.window = new EventTarget(); global.window.matchMedia = () => media;
  global.window.getComputedStyle = () => ({columnGap: "16px"});
  global.document = new EventTarget(); global.document.hidden = false; global.document.activeElement = null;
  global.ResizeObserver = undefined; global.IntersectionObserver = undefined;
  const root = new EventTarget(); root.clientWidth = 1000;
  const card = {closest: () => card};
  const gap = {closest: () => null};
  root.matches = selector => selector === ":focus-visible" && document.activeElement === root;
  root.querySelector = () => null;
  root.contains = value => value === root || value === card;
  const pointer = (type, target, relatedTarget = null) => {
    const event = new Event(type);
    Object.defineProperties(event, {pointerType: {value: "mouse"}, target: {value: target}, relatedTarget: {value: relatedTarget}});
    root.dispatchEvent(event);
  };
  let slideCount = 5, plays = 0, stops = 0;
  const callbacks = new Map(), overflow = [];
  const carousel = {
    rootNode: () => root,
    containerNode: () => root,
    plugins: () => ({autoScroll: {play: () => plays++, stop: () => stops++}}),
    slideNodes: () => Array.from({length: slideCount}, () => ({getBoundingClientRect: () => ({width: 250})})),
    on(name, fn) {callbacks.set(name, fn); return this;},
    off(name) {callbacks.delete(name); return this;},
  };
  try {
    const observe = feature()("utils/team-auto-scroll").observeTeamAutoScroll;
    const cleanup = observe(carousel, 5, value => overflow.push(value));
    assert.equal(overflow.at(-1), true);
    assert.equal(plays, 0);
    slideCount = 10; callbacks.get("reInit")();
    assert.equal(plays, 1);
    const gapAt = plays;
    pointer("pointerover", gap); assert.ok(plays > gapAt);
    pointer("pointerover", card); assert.ok(stops > 0);
    const pausedAt = plays;
    document.dispatchEvent(new Event("visibilitychange")); assert.equal(plays, pausedAt);
    pointer("pointerout", card, gap); assert.ok(plays > pausedAt);
    media.matches = true; media.dispatchEvent(new Event("change"));
    const reducedAt = plays;
    window.dispatchEvent(new Event("resize")); assert.equal(plays, reducedAt);
    media.matches = false; media.dispatchEvent(new Event("change"));
    document.hidden = true; document.dispatchEvent(new Event("visibilitychange"));
    const hiddenAt = plays;
    window.dispatchEvent(new Event("resize")); assert.equal(plays, hiddenAt);
    document.hidden = false;
    document.activeElement = root; root.dispatchEvent(new Event("focusin"));
    const focusedAt = plays;
    window.dispatchEvent(new Event("resize")); assert.equal(plays, focusedAt);
    document.activeElement = null;
    root.dispatchEvent(new Event("focusout")); await Promise.resolve();
    assert.ok(plays > focusedAt);
    root.clientWidth = 1400; window.dispatchEvent(new Event("resize"));
    assert.equal(overflow.at(-1), false);
    const fitAt = plays;
    window.dispatchEvent(new Event("resize")); assert.equal(plays, fitAt);
    cleanup();
    assert.equal(callbacks.size, 0);
    window.dispatchEvent(new Event("resize")); assert.equal(plays, fitAt);

  } finally {
    global.window = saved.window; global.document = saved.document;
    global.ResizeObserver = saved.resize; global.IntersectionObserver = saved.intersection;
  }
});
