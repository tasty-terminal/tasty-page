// Browser tests for Tooltip (vendor/components/feedback/Tooltip.jsx) on the gallery's Components page. The hovered
// bubble: it is placed again when only its own size changes, by its text or by its padding alone, it leaves without a
// fade when its anchor is covered and with one when the pointer leaves, and it opens when a scroll brings the anchor
// under a still pointer. The forced bubble: inside a Stage it is moved right of the stage's scroll start. They need the
// build (npm run build) and Chromium (playwright-core's, or CHROMIUM_PATH).
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { launchBrowser } from "./lib/browser-launch.mjs";
import { browserPath, dist, serve, urlFor } from "./lib/browser-test.mjs";

// Starting Chromium and loading the page: the Components page is heavy, and on a busy build machine or runner each has
// taken more than 5 seconds.
const START_MS = 15000;
// Each wait inside the loaded page.
const LIMIT_MS = 5000;
// One case: a start and a load at their limits, and 10 seconds for its body. Seven cases stay within the 5 minutes that
// design.yml gives this file.
const PAGE_MS = 40000;
const COMPONENTS = "/design/gallery/components/";
// The first live tooltip of the HelpHint specimen, placement bottom.
const LIVE = "#helphint-2 .stage .tasty-tooltip--layer";
const OFFSET = 4; // --tasty-tooltip-offset

async function withPage(t, run) {
  assert.ok(existsSync(join(dist, COMPONENTS, "index.html")), `No built ${COMPONENTS}index.html. Run npm run build first.`);
  const server = await serve();
  let browser = null;
  try {
    browser = await launchBrowser({ executablePath: browserPath(), timeout: START_MS });
    t.diagnostic(`Chromium ${browser.version()}`);
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-US" });
    const page = await context.newPage();
    page.setDefaultTimeout(LIMIT_MS);
    await page.goto(urlFor(server, COMPONENTS), { waitUntil: "load", timeout: START_MS });
    await run(page);
  } finally {
    if (browser) await browser.close().catch(() => {});
    server.closeAllConnections();
    server.close();
  }
}

const frames = (page, n = 3) => page.evaluate((count) => new Promise((ok) => {
  const step = (left) => (left === 0 ? ok() : requestAnimationFrame(() => step(left - 1)));
  step(count);
}), n);

// Puts the live anchor in the middle of the window, once its stage has mounted and the page has stopped moving.
async function liveAnchor(page) {
  await page.locator("#helphint-2").scrollIntoViewIfNeeded();
  const anchor = page.locator(LIVE).first();
  await anchor.waitFor({ state: "visible" });
  await page.evaluate(() => document.fonts.ready);
  const centre = () => anchor.evaluate((el) => {
    el.scrollIntoView({ block: "center", behavior: "instant" });
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  let at = await centre();
  for (let still = 0; still < 3;) {
    await page.waitForTimeout(100);
    const next = await centre();
    still = Math.abs(next.y - at.y) < 1 && Math.abs(next.x - at.x) < 1 ? still + 1 : 0;
    at = next;
  }
  return { anchor, at };
}

const bubbleState = (anchor) => anchor.evaluate((el) => {
  const bubble = el.querySelector(":scope > .tasty-tooltip__bubble");
  const a = el.getBoundingClientRect(), b = bubble.getBoundingClientRect(), root = document.documentElement;
  return {
    open: bubble.matches(":popover-open"), display: getComputedStyle(bubble).display, opacity: getComputedStyle(bubble).opacity,
    animations: bubble.getAnimations().length, hovered: el.matches(":hover"),
    anchor: { left: a.left, right: a.right, bottom: a.bottom },
    bubble: { x: b.left, y: b.top, width: b.width, height: b.height },
    window: { width: root.clientWidth, height: root.clientHeight },
  };
});

// Waits until the bubble is open and its fade has ended.
const shown = (page) => page.waitForFunction((sel) => {
  const bubble = document.querySelector(sel).querySelector(":scope > .tasty-tooltip__bubble");
  return bubble.matches(":popover-open") && getComputedStyle(bubble).opacity === "1" && bubble.getAnimations().length === 0;
}, LIVE);
// A slower motion-ui-fast, so a fade that starts is still running when it is looked for.
const slowFade = (page) => page.evaluate(() => document.documentElement.style.setProperty("--tasty-motion-ui-fast", "3000ms"));

function assertBelow(s) {
  const clamp = (v, size, room) => (size >= room ? 0 : Math.min(Math.max(v, 0), room - size));
  const x = clamp((s.anchor.left + s.anchor.right) / 2 - s.bubble.width / 2, s.bubble.width, s.window.width);
  const y = clamp(s.anchor.bottom + OFFSET, s.bubble.height, s.window.height);
  assert.ok(Math.abs(s.bubble.x - x) <= 1 && Math.abs(s.bubble.y - y) <= 1, `bubble at ${s.bubble.x}, ${s.bubble.y}; expected ${x}, ${y}`);
}

test("an open bubble is placed again when only its own size changes", { timeout: PAGE_MS }, (t) => withPage(t, async (page) => {
  const { anchor, at } = await liveAnchor(page);
  await page.mouse.move(at.x, at.y);
  await shown(page);
  const before = await bubbleState(anchor);
  assertBelow(before);
  // As a late font would: the copy, the anchor and the window stay. Small enough that the copy no longer wraps, since
  // a wrapped bubble keeps the max width and with it the same place.
  await anchor.evaluate((el) => { el.querySelector(":scope > .tasty-tooltip__bubble").style.fontSize = "4px"; });
  await frames(page);
  const after = await bubbleState(anchor);
  assert.ok(after.bubble.width < before.bubble.width - 10, `width ${before.bubble.width} -> ${after.bubble.width}`);
  assertBelow(after);
}));

test("an open bubble is placed again when only its padding grows", { timeout: PAGE_MS }, (t) => withPage(t, async (page) => {
  const { anchor, at } = await liveAnchor(page);
  // Set before it opens: the copy fits on one line with room to spare under the max width, so the padding widens the
  // bubble and leaves the text box as it is.
  await anchor.evaluate((el) => { el.querySelector(":scope > .tasty-tooltip__bubble").style.fontSize = "4px"; });
  await page.mouse.move(at.x, at.y);
  await shown(page);
  const before = await bubbleState(anchor);
  assertBelow(before);
  await anchor.evaluate((el) => {
    const { style } = el.querySelector(":scope > .tasty-tooltip__bubble");
    style.paddingLeft = "24px";
    style.paddingRight = "24px";
  });
  await frames(page);
  const after = await bubbleState(anchor);
  // 8px on each side before, so 32px wider in all when the text box is the same.
  assert.ok(Math.abs(after.bubble.width - before.bubble.width - 32) <= 1, `width ${before.bubble.width} -> ${after.bubble.width}`);
  assert.equal(after.bubble.height, before.bubble.height, "the copy wraps differently");
  assertBelow(after);
}));

for (const by of ["hover", "focus"]) {
  test(`a bubble opened by ${by} leaves without a fade when something covers its anchor`, { timeout: PAGE_MS }, (t) => withPage(t, async (page) => {
    const { anchor, at } = await liveAnchor(page);
    if (by === "hover") await page.mouse.move(at.x, at.y);
    else await anchor.evaluate((el) => el.querySelector("[tabindex]").focus({ preventScroll: true }));
    await shown(page);
    await slowFade(page);
    await anchor.evaluate((el) => {
      const r = el.getBoundingClientRect(), cover = document.createElement("div");
      cover.style.cssText = `position:fixed;z-index:9999;left:${r.left - 20}px;top:${r.top - 20}px;width:${r.width + 40}px;height:${r.height + 40}px;background:#000`;
      document.body.append(cover);
    });
    await frames(page);
    const s = await bubbleState(anchor);
    assert.deepEqual({ open: s.open, display: s.display, animations: s.animations }, { open: false, display: "none", animations: 0 });
  }));
}

test("a bubble fades out when the pointer leaves its anchor", { timeout: PAGE_MS }, (t) => withPage(t, async (page) => {
  const { anchor, at } = await liveAnchor(page);
  await page.mouse.move(at.x, at.y);
  await shown(page);
  await slowFade(page);
  await page.mouse.move(5, 5);
  await frames(page);
  const s = await bubbleState(anchor);
  assert.equal(s.open, false);
  assert.ok(s.animations > 0, "no transition is running");
}));

test("a bubble opens when a scroll brings its anchor under a still pointer", { timeout: PAGE_MS }, (t) => withPage(t, async (page) => {
  const { anchor, at } = await liveAnchor(page);
  const BELOW = 120;
  await page.mouse.move(at.x, at.y + BELOW);
  await frames(page);
  assert.equal(await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest(".tasty-tooltip"), [at.x, at.y + BELOW]), false, "the pointer starts on a tooltip's anchor");
  assert.equal((await bubbleState(anchor)).open, false);
  await page.evaluate((dy) => window.scrollBy({ top: -dy, behavior: "instant" }), BELOW);
  await page.waitForTimeout(200);
  const s = await bubbleState(anchor);
  t.diagnostic(`after the scroll: open ${s.open}, :hover ${s.hovered}`);
  assert.equal(s.open, true);
}));

test("a forced bubble in a Stage is moved right of the stage's scroll start", { timeout: PAGE_MS }, (t) => withPage(t, async (page) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.locator("#tooltip").scrollIntoViewIfNeeded();
  const anchor = page.locator("#tooltip .stage .tasty-tooltip--left");
  await anchor.waitFor({ state: "visible" });
  // The specimen leaves room for its bubble, so the anchor is put at the stage's left edge.
  await anchor.evaluate((el) => { el.style.position = "absolute"; el.style.left = "0"; el.closest(".stage").style.position = "relative"; });
  await frames(page);
  const s = await anchor.evaluate((el) => {
    const bubble = el.querySelector(":scope > .tasty-tooltip__bubble"), stage = el.closest(".stage"), r = stage.getBoundingClientRect();
    return { shift: parseFloat(bubble.style.getPropertyValue("--tooltip-shift")) || 0, left: bubble.getBoundingClientRect().left, start: r.left + stage.clientLeft - stage.scrollLeft };
  });
  assert.ok(s.shift > 0, "the bubble has no shift");
  assert.ok(Math.abs(s.left - (s.start + OFFSET)) <= 1, `bubble starts at ${s.left}, the stage at ${s.start}`);
}));
