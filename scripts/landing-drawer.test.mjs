// Browser tests for the landing window's sidebar drawer at 700px and below (src/components/AppShell.jsx, the kit's
// vendor/ui_kits/terminal/sidebar_drawer.jsx). The contract is the gallery's live drawer, LiveDrawer in
// vendor/gallery/layouts/sidebar-drawer.jsx: the toggle before the tab strip, focus on the panel at each open, the Tab
// ring over the toggle and the panel, what closes it and where focus goes, the Tools menu over it, the windows it hands
// over to, the search bar under its scrim and what happens when the page crosses 700px. They also cover how the demo
// draws key focus under the other popups that hold it, a window, the palette and the Tools menu, at a wide page too
// (vendor/RULES.md section 4, Under a popup that holds key focus). The tests open the built landing at 390px wide
// unless a test says otherwise. They need the build (npm run build) and Chromium (playwright-core's, or CHROMIUM_PATH).
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { launchBrowser } from "./lib/browser-launch.mjs";
import { browserPath, dist, serve, urlFor } from "./lib/browser-test.mjs";

// Each test has a node:test timeout of PAGE_MS, so a stuck page fails by name and the runner goes on. The CI step's own
// limit bounds the whole file. Each call allows LIMIT_MS for the browser and server to close.
const PAGE_MS = 40000;
const LIMIT_MS = 10000;
const PANEL = "#shell-sidebar-drawer";
const TOGGLE = ".window .tasty-sidebar-drawer-toggle button";
const REOPEN = ".window .shell__work > button[data-bar-reopen=left]";
const COLLAPSE = ".window .shell__side button[aria-label=Collapse]";
const UNDER = [".window .shell__tabs", ".window .shell__panes", ".window .shell__status"];

async function closeWithin(name, close) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${name} did not close within ${LIMIT_MS}ms`)), LIMIT_MS);
  });
  try {
    await Promise.race([close(), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

function reportFailures(errors) {
  if (errors.length === 1) throw errors[0];
  if (errors.length > 1) throw new AggregateError(errors, "Landing test failures");
}

// A failed after hook skips later hooks. Keep one per test and report cleanup errors there so the next case can run.
const cleanups = new WeakMap();

// Opens path at the given size and motion setting, waits for the landing's app shell to hydrate, centres the window
// picture in the viewport and hands run the page and its context. Each call closes its browser and server as soon as it ends.
// If the test times out while the call is still running, the after hook closes them.
// mac: true makes the page read a macOS browser (navigator.platform MacIntel) and false a Linux one, from before its
// first script runs, with no userAgentData either way; left out, the page reads the browser's own platform.
async function withLanding(t, { path = "/", width = 390, height = 844, motion = "reduce", touch = false, mac } = {}, run) {
  assert.ok(existsSync(join(dist, path, "index.html")), `No built ${path}index.html. Run npm run build first.`);
  let cleanup = cleanups.get(t);
  if (!cleanup) {
    cleanup = { release: null, errors: [] };
    cleanups.set(t, cleanup);
    t.after(async () => {
      await cleanup.release?.();
      reportFailures(cleanup.errors);
    }, { timeout: LIMIT_MS });
  }

  t.signal.throwIfAborted();
  const server = await serve();
  let launching;
  let closing;
  const release = () => closing ??= Promise.allSettled([
    closeWithin(`Landing server for ${path}`, () => new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
      server.closeAllConnections();
    })),
    closeWithin(`Landing browser for ${path}`, async () => {
      // The test can time out during launch. The body reports any launch error.
      const browser = await launching?.catch(() => null);
      await browser?.close();
    }),
  ]).then((results) => {
    for (const result of results) {
      if (result.status === "rejected") cleanup.errors.push(result.reason);
    }
  });
  cleanup.release = release;

  try {
    t.signal.throwIfAborted();
    launching = launchBrowser({ executablePath: browserPath(), timeout: LIMIT_MS });
    const browser = await launching;
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: motion, locale: "en-US", hasTouch: touch });
    if (mac !== undefined) {
      await context.addInitScript((platform) => {
        Object.defineProperty(Navigator.prototype, "platform", { get: () => platform });
        Object.defineProperty(Navigator.prototype, "userAgentData", { get: () => undefined });
      }, mac ? "MacIntel" : "Linux x86_64");
    }
    const page = await context.newPage();
    page.setDefaultTimeout(LIMIT_MS);
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(urlFor(server, path), { waitUntil: "load", timeout: LIMIT_MS });
    await page.waitForFunction(() => {
      const island = document.querySelector(".shell")?.closest("astro-island");
      return island && !island.hasAttribute("ssr");
    });
    // The shell reads the width after it mounts, so the toggle comes a render after hydration.
    if (width <= 700) await page.locator(TOGGLE).waitFor({ state: "attached" });
    await frames(page);
    await page.evaluate(() => document.querySelector(".window").scrollIntoView({ block: "center" }));
    await run(page, context);
    assert.deepEqual(errors, [], "page errors");
  } catch (error) {
    await release();
    reportFailures([error, ...cleanup.errors.splice(0)]);
  } finally {
    await release();
  }
}

// Let React commit and run the effects a change scheduled.
const frames = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

// What has the focus: the panel, the toggle, the Tools menu, a tab, or a control by its name.
const focused = (page) => page.evaluate(([panel, toggle]) => {
  const a = document.activeElement;
  if (!a || a === document.body) return "body";
  if (a.matches(panel)) return "panel";
  if (a.matches(toggle)) return "toggle";
  if (a.getAttribute("role") === "menu") return `menu:${a.getAttribute("aria-label")}`;
  if (a.getAttribute("role") === "tab") return `tab:${a.id}`;
  if (a.id === "site-search") return "site-search";
  return `${a.tagName.toLowerCase()}:${a.getAttribute("aria-label") || a.textContent.trim()}`;
}, [PANEL, TOGGLE]);

// The drawer's state: open by aria-expanded, the panel inert or not, and the scrim's cover (each wrapper inert and
// marked under-scrim, the toggle cell not inert).
const drawerState = (page) => page.evaluate(([panel, toggle, under]) => {
  const button = document.querySelector(toggle);
  const p = document.querySelector(panel);
  return {
    expanded: button?.getAttribute("aria-expanded") ?? null,
    panelInert: p ? p.hasAttribute("inert") : null,
    under: under.map((s) => {
      const el = document.querySelector(s);
      return `${el.hasAttribute("inert") ? "inert" : "live"}:${el.getAttribute("data-audit-exempt") ?? "-"}`;
    }),
    toggleInert: button ? button.closest("[inert]") !== null : null,
  };
}, [PANEL, TOGGLE, UNDER]);
const OPEN = { expanded: "true", panelInert: false, under: ["inert:under-scrim", "inert:under-scrim", "inert:under-scrim"], toggleInert: false };
const CLOSED = { expanded: "false", panelInert: true, under: ["live:-", "live:-", "live:-"], toggleInert: false };

// How the demo draws key focus: the toggle cell's and the tab strip's ground (raised while the pane holds key focus),
// and each pane of the active tab by its bed, a terminal with "+cursor" while it draws its cursor. The toggle is null
// where the page is wider than 700px.
const paneFocus = (page) => page.evaluate(() => ({
  toggle: document.querySelector(".window .tasty-sidebar-drawer-toggle")?.style.background ?? null,
  strip: document.querySelector(".window .shell__tabs").firstElementChild.style.background,
  panes: Array.from(document.querySelectorAll(".window .shell__panes > .shell__pane"), (p) => {
    const s = p.firstElementChild;
    const bed = s.style.background.match(/--tasty-surface-(terminal|bed)-(focused|unfocused)/);
    return `${bed[1]}:${bed[2]}${s.querySelector('[style*="tasty-blink"]') ? "+cursor" : ""}`;
  }),
}));
// The demo's find key for the platform the page reads (window.tastyPalette.mac, set by the page script in Landing.astro):
// Cmd+F on macOS, Ctrl+F elsewhere. Read from the page, it holds wherever the browser runs and whatever platform it reports.
const findKey = (page) => page.evaluate(() => (window.tastyPalette?.mac ? "Meta+f" : "Control+f"));
const RAISED = "var(--tasty-tab-bg-raised)";
const MANTLE = "var(--tasty-tab-bg)";
// The split tab, active at load: its terminal, the surface it starts on, and its document.
const SPLIT_KEYS = { toggle: RAISED, strip: RAISED, panes: ["terminal:focused+cursor", "bed:unfocused"] };
const SPLIT_AWAY = { toggle: MANTLE, strip: MANTLE, panes: ["terminal:unfocused", "bed:unfocused"] };

async function openDrawer(page) {
  await page.locator(TOGGLE).click();
  await frames(page);
  assert.deepEqual(await drawerState(page), OPEN, "the drawer after the toggle opened it");
}

// A drawer button by its label; Plugins carries its attention count after the label.
const panelButton = (page, name) => page.locator(`${PANEL} button`, { hasText: new RegExp(`^${name}\\d*$`) });
// A point outside the picture: the page's gutter left of the window, at the height of el's centre (default: the window).
const gutter = (page, sel = ".window") => page.evaluate((s) => {
  const r = document.querySelector(s).getBoundingClientRect();
  const w = document.querySelector(".window").getBoundingClientRect();
  return { x: Math.max(1, w.left / 2), y: r.top + r.height / 2 };
}, sel);
const workspace = (page) => page.evaluate(() => document.querySelector(".window .shell").textContent.match(/agents-prod|infra|api-gateway|scratch/)?.[0]);
const overlayCount = (page) => page.evaluate(() => document.querySelectorAll(".shell-overlays > :not(.shell-overlays__toast)").length);
// Whether el lies whole inside the drawer's scroll region, the region inside the panel.
const shownInList = (page, root, rowText) => page.evaluate(([r, text]) => {
  const box = document.querySelector(r).querySelector(".tasty-scroll");
  const row = Array.from(box.querySelectorAll("[data-ws-active], button")).find((el) => el.textContent.includes(text));
  const b = box.getBoundingClientRect();
  const e = row.getBoundingClientRect();
  return e.top >= b.top - 0.5 && e.bottom <= b.bottom + 0.5 && e.height > 0;
}, [root, rowText]);

test("the toggle takes the tab row's first cell at 700px and below, and is gone at 701", { timeout: PAGE_MS }, async (t) => {
  await withLanding(t, {}, async (page) => {
    const facts = await page.evaluate(([toggle, panel]) => {
      const b = document.querySelector(toggle);
      const r = b.getBoundingClientRect();
      // The box the tabs scroll in: at 390 the run is scrolled to the active tab, so the tablist starts left of it.
      const run = document.querySelector(".window .shell__tabs [data-tab-strip-run]").getBoundingClientRect();
      const status = document.querySelector(".window .shell__status").getBoundingClientRect();
      const doc = document.documentElement;
      const frame = document.querySelector(".window");
      const shell = document.querySelector(".window .shell");
      return {
        size: [r.width, r.height], beforeTabs: r.right <= run.left, sameRow: Math.abs(r.top - run.top) <= 0.5,
        label: b.getAttribute("aria-label"), title: b.getAttribute("title"), controls: b.getAttribute("aria-controls"),
        panel: document.querySelector(panel) !== null, status: status.height > 0,
        overflow: [doc.scrollWidth - doc.clientWidth, frame.scrollWidth - frame.clientWidth, shell.scrollWidth - shell.clientWidth],
        side: getComputedStyle(document.querySelector(".window .shell__side")).display,
      };
    }, [TOGGLE, PANEL]);
    assert.deepEqual(facts, {
      size: [24, 24], beforeTabs: true, sameRow: true, label: "Sidebar", title: "Sidebar", controls: "shell-sidebar-drawer",
      panel: true, status: true, overflow: [0, 0, 0], side: "none",
    });
    assert.deepEqual(await drawerState(page), CLOSED, "the drawer at load");
    await page.setViewportSize({ width: 701, height: 844 });
    await frames(page);
    assert.equal(await page.locator(TOGGLE).count(), 0, "a toggle at 701");
    assert.equal(await page.locator(PANEL).count(), 0, "a drawer at 701");
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".window .shell__side")).display), "flex", "the inline sidebar at 701");
  });
});

test("the toggle and the panel take the page language's name", { timeout: PAGE_MS }, async (t) => {
  // A landing missing from the build fails in withLanding.
  const names = { "/ko/": "사이드바", "/ja/": "サイドバー", "/zh/": "侧边栏" };
  for (const [path, name] of Object.entries(names)) {
    await withLanding(t, { path }, async (page) => {
      const got = await page.evaluate(([toggle, panel]) => [document.querySelector(toggle).getAttribute("aria-label"),
        document.querySelector(toggle).getAttribute("title"), document.querySelector(panel).getAttribute("aria-label")], [TOGGLE, PANEL]);
      assert.deepEqual(got, [name, name, name], path);
    });
  }
});

test("opening focuses the panel and shows the active row; Tab and Shift+Tab wrap over the toggle and the panel", { timeout: PAGE_MS }, async (t) => {
  await withLanding(t, {}, async (page) => {
    // The one-pane tab: 400 tall, so the drawer's rows scroll.
    await page.locator(".window [role=tab]", { hasText: "README.md" }).click();
    await openDrawer(page);
    assert.equal(await focused(page), "panel", "the focus on open");
    const y = await page.evaluate(() => window.scrollY);
    await page.keyboard.press("Tab");
    assert.equal(await focused(page), "button:New Workspace", "the first Tab from the panel");
    assert.equal(await shownInList(page, PANEL, "New Workspace"), true, "New Workspace shown in the list");
    assert.equal(await page.evaluate(() => window.scrollY), y, "the page moved on Tab");
    const ring = [];
    for (let i = 0; i < 8; i += 1) {
      await page.keyboard.press("Tab");
      ring.push(await focused(page));
    }
    const NOTIFS = "button:Notifications — no unread";
    assert.deepEqual(ring, [NOTIFS, "button:Tools", "button:Plugins4", "button:Settings", "toggle", "button:New Workspace", NOTIFS, "button:Tools"], "the Tab ring");
    for (let i = 0; i < 3; i += 1) await page.keyboard.press("Shift+Tab");
    assert.equal(await focused(page), "toggle", "Shift+Tab back to the toggle");
    await page.keyboard.press("Shift+Tab");
    assert.equal(await focused(page), "button:Settings", "Shift+Tab from the toggle wraps to the last control");

    // A fresh open: Shift+Tab from the panel reaches the toggle.
    await page.keyboard.press("Escape");
    await openDrawer(page);
    await page.keyboard.press("Shift+Tab");
    assert.equal(await focused(page), "toggle", "the first Shift+Tab from the panel");

    // The last workspace picked in the drawer, then reopened: its row is shown.
    await page.locator(`${PANEL} [data-ws-active]`).waitFor();
    await page.locator(`${PANEL} div`, { hasText: /^scratch$/ }).last().click();
    await frames(page);
    assert.equal(await workspace(page), "scratch", "the workspace after its row was picked");
    assert.deepEqual(await drawerState(page), CLOSED, "the drawer after a workspace row");
    assert.equal(await focused(page), "toggle", "the focus after a workspace row");
    await page.evaluate((p) => { document.querySelector(p).querySelector(".tasty-scroll").scrollTop = 0; }, PANEL);
    await openDrawer(page);
    assert.equal(await shownInList(page, PANEL, "scratch"), true, "the active row shown on reopen");
  });
});

test("Esc, the toggle and a press on the scrim close the drawer and focus the toggle", { timeout: PAGE_MS }, async (t) => {
  await withLanding(t, {}, async (page) => {
    await openDrawer(page);
    await page.keyboard.press("Escape");
    assert.deepEqual(await drawerState(page), CLOSED, "after Esc");
    assert.equal(await focused(page), "toggle", "the focus after Esc");

    await openDrawer(page);
    await page.locator(TOGGLE).click();
    assert.deepEqual(await drawerState(page), CLOSED, "after the toggle");
    assert.equal(await focused(page), "toggle", "the focus after the toggle");

    await openDrawer(page);
    const at = await page.evaluate((p) => {
      const r = document.querySelector(p).getBoundingClientRect();
      return { x: r.right + 40, y: r.top + 60 };
    }, PANEL);
    assert.equal(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y).className, at), "tasty-sidebar-drawer__scrim", "the point pressed");
    await page.mouse.click(at.x, at.y);
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after a press on the scrim");
    assert.equal(await focused(page), "toggle", "the focus after a press on the scrim");

    // Closed by a key right after a press: the toggle opens again.
    await page.keyboard.press("Enter");
    await frames(page);
    assert.deepEqual(await drawerState(page), OPEN, "Enter on the toggle right after a press closed the drawer");
  });
});

test("a press held while Esc closes the drawer leaves nothing behind for the next open", { timeout: PAGE_MS }, async (t) => {
  await withLanding(t, {}, async (page) => {
    await openDrawer(page);
    const at = await page.evaluate((p) => {
      const r = document.querySelector(p).getBoundingClientRect();
      return { x: r.right + 40, y: r.top + 60 };
    }, PANEL);
    await page.mouse.move(at.x, at.y);
    await page.mouse.down();
    await page.keyboard.press("Escape");
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after Esc with a press held on the scrim");
    // The release comes after the drawer closed; then the toggle opens it again and focus leaves it by a key.
    await page.mouse.up();
    await page.locator(TOGGLE).focus();
    await page.keyboard.press("Enter");
    await frames(page);
    assert.deepEqual(await drawerState(page), OPEN, "after Enter on the toggle");
    await page.keyboard.press("/");
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after / in the drawer opened again");
    assert.equal(await focused(page), "site-search", "the focus after /");
  });
});

// Records on the link itself the clicks and auxclicks that reach it, and keeps them from navigating, so a click the
// drawer let through shows in window.__reached and the page stays. window.__seen takes every press event the window
// sees first, before the demo's own listeners, with its button, whether it was made on the link and its target's id; window.__through
// records every click and auxclick that bubbles back up to the window, wherever it was made (one the drawer swallows
// never does), and leaves it alone.
const watchLink = (link) => link.evaluate((a) => {
  window.__reached = [];
  window.__seen = [];
  window.__through = [];
  for (const type of ["click", "auxclick"]) a.addEventListener(type, (e) => { window.__reached.push(type); e.preventDefault(); });
  for (const type of ["pointerdown", "pointerup", "mousedown", "contextmenu", "click", "auxclick"]) {
    window.addEventListener(type, (e) => window.__seen.push({ type, button: e.button, link: a.contains(e.target), on: e.target.id }), true);
  }
  for (const type of ["click", "auxclick"]) window.addEventListener(type, () => window.__through.push(type));
});
const resetSeen = (page) => page.evaluate(() => { window.__reached = []; window.__seen = []; window.__through = []; });
const reached = (page) => page.evaluate(() => window.__reached);
const through = (page) => page.evaluate(() => window.__through);
// Waits until the window has seen an event of type since the last resetSeen, of the given button, on the link or not,
// and on the element of the given id, when those are given: the browser made it.
const seen = (page, type, { button, link, on } = {}) => page.waitForFunction(([ty, b, l, o]) => window.__seen.some((e) => e.type === ty
  && (b === null || e.button === b) && (l === null || e.link === l) && (o === null || e.on === o)), [type, button ?? null, link ?? null, on ?? null]);
// A plain element outside the picture that takes no focus (#plain-out), and a text field outside it (#out-field), both
// fixed at the viewport's bottom right. The clicks and auxclicks that reach the plain element go to window.__plain.
// Gives the centres of both.
const outsideTargets = (page) => page.evaluate(() => {
  const plain = document.createElement("div");
  plain.id = "plain-out";
  plain.style.cssText = "position:fixed;right:8px;bottom:8px;width:48px;height:48px;z-index:9999;background:#888";
  const field = document.createElement("input");
  field.id = "out-field";
  field.setAttribute("aria-label", "outside field");
  field.style.cssText = "position:fixed;right:64px;bottom:8px;width:64px;height:32px;z-index:9999";
  document.body.append(plain, field);
  window.__plain = [];
  for (const type of ["click", "auxclick"]) plain.addEventListener(type, (e) => { window.__plain.push(type); e.preventDefault(); });
  const centre = (el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; };
  return { plain: centre(plain), field: centre(field) };
});
const plainReached = (page) => page.evaluate(() => window.__plain);
// The centre of the link, scrolled into view, in viewport pixels.
const centreOf = async (link) => {
  await link.scrollIntoViewIfNeeded();
  const box = await link.boundingBox();
  return { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) };
};
// Opens the drawer from the keyboard, the toggle focused first, so no pointer is pressed for it.
async function openByKey(page) {
  await page.locator(TOGGLE).focus();
  await page.keyboard.press("Enter");
  await frames(page);
  assert.deepEqual(await drawerState(page), OPEN, "the drawer after Enter on the toggle");
}

test("a mouse press held on a link outside while Esc closes the drawer makes no click there, and the next press does", { timeout: PAGE_MS }, async (t) => {
  await withLanding(t, {}, async (page, context) => {
    let popups = 0;
    context.on("page", () => { popups += 1; });
    const url = page.url();
    const link = page.locator(".hero .cta-row a").nth(1);
    await watchLink(link);
    for (const [what, button, made] of [["a primary press", "left", "click"], ["a middle press", "middle", "auxclick"]]) {
      await openDrawer(page);
      await link.hover();
      await resetSeen(page);
      await page.mouse.down({ button });
      await page.keyboard.press("Escape");
      await frames(page);
      assert.deepEqual(await drawerState(page), CLOSED, `after Esc with ${what} held on the link`);
      assert.equal(await focused(page), "toggle", `the focus after Esc with ${what} held`);
      // Released where it was pressed: the link makes its click or auxclick, which the drawer swallows.
      await page.mouse.up({ button });
      await seen(page, made, { button: button === "left" ? 0 : 1, link: true });
      await frames(page);
      assert.deepEqual(await reached(page), [], `the clicks that reached the link after ${what} held through Esc`);
      assert.deepEqual(await drawerState(page), CLOSED, `the drawer after the release of ${what}`);
      assert.equal(await focused(page), "toggle", `the focus after the release of ${what}`);
      assert.equal(page.url(), url, `the page after the release of ${what}`);
      // The next press of the same button is a new one and reaches the link.
      await link.click({ button });
      await frames(page);
      assert.deepEqual(await reached(page), [made], `the next ${made} on the link after ${what}`);
    }
    assert.equal(popups, 0, "new tabs or windows");
  });
});

test("a touch held on a link outside while Esc closes the drawer makes no click or focus there, and the next tap does", { timeout: PAGE_MS }, async (t) => {
  await withLanding(t, { touch: true }, async (page, context) => {
    const url = page.url();
    const link = page.locator(".hero .cta-row a").nth(1);
    await watchLink(link);
    await openDrawer(page);
    await link.scrollIntoViewIfNeeded();
    const box = await link.boundingBox();
    const at = { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) };
    const cdp = await context.newCDPSession(page);
    await resetSeen(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [at] });
    await seen(page, "pointerdown", { link: true });
    await page.keyboard.press("Escape");
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after Esc with a touch held on the link");
    assert.equal(await focused(page), "toggle", "the focus after Esc with a touch held");
    // Lifted where it touched: the tap's mouse press is kept from focusing the link and its click is swallowed.
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await seen(page, "click", { link: true });
    await frames(page);
    assert.deepEqual(await reached(page), [], "the clicks that reached the link after a touch held through Esc");
    assert.equal(await focused(page), "toggle", "the focus after the touch was lifted");
    assert.equal(page.url(), url, "the page after the touch was lifted");
    // The next tap is a new press and reaches the link.
    await page.touchscreen.tap(at.x, at.y);
    await page.waitForFunction(() => window.__reached.includes("click"));
    assert.deepEqual(await reached(page), ["click"], "the next tap on the link");
    await cdp.detach();
  });
});

test("a right press that closes the drawer at its contextmenu swallows only its own auxclick, across a key", { timeout: PAGE_MS }, async (t) => {
  await withLanding(t, { touch: true }, async (page, context) => {
    let popups = 0;
    context.on("page", () => { popups += 1; });
    const url = page.url();
    const link = page.locator(".hero .cta-row a").nth(1);
    await watchLink(link);
    const at = await centreOf(link);
    const cdp = await context.newCDPSession(page);

    // A touch held on the link since before the drawer opened, then a right press on the same link: the right press
    // closes the drawer at its contextmenu and its auxclick is swallowed; the touch is no press of the drawer's, so its
    // tap reaches the link.
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [at] });
    await seen(page, "pointerdown", { link: true });
    await openByKey(page);
    await resetSeen(page);
    await page.mouse.move(at.x, at.y);
    await page.mouse.down({ button: "right" });
    await seen(page, "contextmenu", { link: true });
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after a right press on the link, at its contextmenu");
    await page.mouse.up({ button: "right" });
    await seen(page, "auxclick", { button: 2, link: true });
    assert.deepEqual(await reached(page), [], "the clicks that reached the link after the right press's release");
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await seen(page, "click", { button: 0, link: true });
    await frames(page);
    assert.deepEqual(await reached(page), ["click"], "the clicks that reached the link after the touch held since before the open was lifted");

    // A right press on the link that closes the drawer at its contextmenu, then Esc before its release: its auxclick
    // is still swallowed.
    await openByKey(page);
    await resetSeen(page);
    await page.mouse.down({ button: "right" });
    await seen(page, "contextmenu", { link: true });
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after a second right press on the link, at its contextmenu");
    await page.keyboard.press("Escape");
    await page.mouse.up({ button: "right" });
    await seen(page, "auxclick", { button: 2, link: true });
    await frames(page);
    assert.deepEqual(await reached(page), [], "the clicks that reached the link after Esc and the right press's release");
    assert.deepEqual(await through(page), [], "the clicks that went through after Esc and the right press's release");

    // A right press in the panel, then Esc before its release: the press is held through Esc and its auxclick, made
    // wherever it is released, is swallowed.
    await openByKey(page);
    await panelButton(page, "Settings").scrollIntoViewIfNeeded();
    const box = await panelButton(page, "Settings").boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await resetSeen(page);
    await page.mouse.down({ button: "right" });
    await seen(page, "contextmenu", { link: false });
    await frames(page);
    assert.deepEqual(await drawerState(page), OPEN, "after a right press in the panel");
    await page.keyboard.press("Escape");
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after Esc with a right press held in the panel");
    await page.mouse.up({ button: "right" });
    await seen(page, "auxclick", { button: 2 });
    await frames(page);
    assert.deepEqual(await through(page), [], "the clicks that went through after the release of the right press held through Esc");

    // The next right press on the link is a new one: its auxclick reaches the link.
    await resetSeen(page);
    await link.click({ button: "right" });
    await seen(page, "auxclick", { button: 2, link: true });
    await frames(page);
    assert.deepEqual(await reached(page), ["auxclick"], "the next right press on the link");
    assert.equal(page.url(), url, "the page after the right presses");
    assert.equal(popups, 0, "new tabs or windows");
    await cdp.detach();
  });
});

test("a press held through Esc closes nothing when it is released into the drawer opened again", { timeout: PAGE_MS }, async (t) => {
  await withLanding(t, { touch: true }, async (page, context) => {
    const link = page.locator(".hero .cta-row a").nth(1);
    await watchLink(link);
    const at = await centreOf(link);
    const cdp = await context.newCDPSession(page);
    await openDrawer(page);
    await page.mouse.move(at.x, at.y);
    await page.mouse.down();
    await page.keyboard.press("Escape");
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after Esc with a mouse press held on the link");
    await openByKey(page);
    // A touch outside the drawer opened again, held while the old mouse press is released: in the gutter, level with
    // the link (the window's own middle may be below the viewport once the link is shown).
    const out = await gutter(page, ".hero .cta-row");
    await resetSeen(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: Math.round(out.x), y: Math.round(out.y) }] });
    await seen(page, "pointerdown", { link: false });
    await page.mouse.up();
    await seen(page, "click", { button: 0, link: true });
    await frames(page);
    assert.deepEqual(await drawerState(page), OPEN, "after the release of the press held through Esc, a touch still held outside");
    assert.deepEqual(await reached(page), [], "the clicks that reached the link after the release of the press held through Esc");
    // The touch's own release closes the drawer.
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.waitForFunction((s) => document.querySelector(s).getAttribute("aria-expanded") === "false", TOGGLE);
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after the touch outside was lifted");
    assert.equal(await focused(page), "toggle", "the focus after the touch outside was lifted");
    await cdp.detach();
  });
});

// A browser whose click is no PointerEvent: the page sends the events, as the browser cannot be made to. A touch held
// through Esc owes its click; a new mouse press then clicks before that touch's late click comes.
test("a click with no pointer is the click of its own release: a new mouse's reaches the link, a held touch's late one does not", { timeout: PAGE_MS }, async (t) => {
  await withLanding(t, {}, async (page) => {
    const link = page.locator(".hero .cta-row a").nth(1);
    await watchLink(link);
    for (const [what, marked] of [["with the browser's touch mark", true], ["with no touch mark", false]]) {
      await openDrawer(page);
      await link.evaluate((a) => a.dispatchEvent(new PointerEvent("pointerdown",
        { bubbles: true, cancelable: true, pointerId: 44, pointerType: "touch", button: 0, buttons: 1 })));
      await page.keyboard.press("Escape");
      await frames(page);
      assert.deepEqual(await drawerState(page), CLOSED, `after Esc with a touch held on the link, ${what}`);
      await resetSeen(page);
      const send = (steps) => link.evaluate((a, [list, mark]) => {
        const caps = (touch) => (mark ? { sourceCapabilities: new InputDeviceCapabilities({ firesTouchEvents: touch }) } : {});
        for (const [type, id, kind, buttons] of list) {
          const init = { bubbles: true, cancelable: true, button: 0, buttons, detail: 1, ...caps(kind === "touch") };
          a.dispatchEvent(type === "click" || type === "mousedown" ? new MouseEvent(type, init)
            : new PointerEvent(type, { ...init, pointerId: id, pointerType: kind }));
        }
      }, [steps, marked]);
      await send([["pointerup", 44, "touch", 0]]);
      await frames(page);
      // A new mouse press and release, with its click in the task of the release.
      await send([["pointerdown", 1, "mouse", 1], ["mousedown", 1, "mouse", 1], ["pointerup", 1, "mouse", 0], ["click", 1, "mouse", 0]]);
      await frames(page);
      assert.deepEqual(await reached(page), ["click"], `the new mouse's click, ${what}`);
      // The held touch's late click, in a task of its own.
      await send([["click", 44, "touch", 0]]);
      await frames(page);
      assert.deepEqual(await reached(page), ["click"], `the held touch's late click, ${what}`);
    }
  });
});

test("a mouse button added to one held through Esc is a press of its own in the drawer opened again", { timeout: PAGE_MS }, async (t) => {
  await withLanding(t, { touch: true }, async (page, context) => {
    const link = page.locator(".hero .cta-row a").nth(1);
    await watchLink(link);
    const { plain } = await outsideTargets(page);
    const at = await centreOf(link);
    const out = await gutter(page, ".hero .cta-row");
    const cdp = await context.newCDPSession(page);
    // Alone, on a plain element that takes no focus, so only the press itself can close the drawer; with a touch held
    // outside, on the link.
    for (const [what, touch] of [["alone, on a plain element", false], ["with a touch held outside, on the link", true]]) {
      const where = touch ? at : plain;
      await openByKey(page);
      await page.mouse.move(where.x, where.y);
      await page.mouse.down();
      await page.keyboard.press("Escape");
      await frames(page);
      assert.deepEqual(await drawerState(page), CLOSED, `after Esc with a primary press held, ${what}`);
      await openByKey(page);
      await resetSeen(page);
      await page.evaluate(() => { window.__plain = []; });
      if (touch) {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: Math.round(out.x), y: Math.round(out.y) }] });
        await seen(page, "pointerdown", { link: false });
      }
      // The right button added to the held primary one: a press outside of this open, which closes it at its
      // contextmenu and whose auxclick is swallowed.
      await page.mouse.down({ button: "right" });
      await seen(page, "contextmenu", touch ? { link: true } : { on: "plain-out" });
      await frames(page);
      assert.deepEqual(await drawerState(page), CLOSED, `after a right button added, ${what}`);
      await page.mouse.up({ button: "right" });
      if (!touch) await seen(page, "auxclick", { button: 2, on: "plain-out" });
      await page.mouse.up();
      await frames(page);
      assert.deepEqual(await (touch ? reached(page) : plainReached(page)), [], `the clicks that reached the target after both buttons were released, ${what}`);
      if (touch) {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        await frames(page);
      }
    }
    await cdp.detach();
  });
});

test("focus a key or a script moves outside closes the drawer while a press is held, and a press's own focus waits", { timeout: PAGE_MS }, async (t) => {
  await withLanding(t, {}, async (page) => {
    // A press held on a control in the panel, then the site search's key: the drawer closes and the search keeps the
    // focus, also after the release.
    await openDrawer(page);
    const settings = panelButton(page, "Settings");
    await settings.scrollIntoViewIfNeeded();
    const box = await settings.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await frames(page);
    assert.deepEqual(await drawerState(page), OPEN, "with a press held in the panel");
    await page.keyboard.press("/");
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after / with a press held in the panel");
    assert.equal(await focused(page), "site-search", "the focus after / with a press held in the panel");
    await page.mouse.up();
    await frames(page);
    assert.equal(await focused(page), "site-search", "the focus after the press held in the panel was released");

    // A press held on a link outside focuses it and waits for its release; a script then moves focus outside: the
    // drawer closes and the focus stays where the script put it.
    await openDrawer(page);
    const link = page.locator(".hero .cta-row a").nth(1);
    await link.hover();
    await page.mouse.down();
    await frames(page);
    assert.deepEqual(await drawerState(page), OPEN, "with a press held on a link outside, which focused it");
    await page.evaluate(() => document.getElementById("site-search").focus());
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after a script moved focus outside with a press held");
    assert.equal(await focused(page), "site-search", "the focus after a script moved it with a press held");
    await page.mouse.up();
    await frames(page);
    assert.equal(await focused(page), "site-search", "the focus after the press held on the link was released");

    // A click in the panel whose handler moves focus outside: the press has ended, so that focus closes the drawer.
    // The page's handler stands in for the control's own and keeps Settings from acting.
    await outsideTargets(page);
    await openDrawer(page);
    await page.evaluate((p) => window.addEventListener("click", (e) => {
      if (!e.target.closest(p)) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      document.getElementById("out-field").focus();
    }, { capture: true, once: true }), PANEL);
    await settings.click();
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after a click in the panel whose handler moved focus outside");
    assert.equal(await focused(page), "input:outside field", "the focus after a click handler moved it outside");
  });
});

test("a press is read from the event that names its button: the menu key, a lost release, a pen's eraser and a new tap", { timeout: PAGE_MS }, async (t) => {
  await withLanding(t, { touch: true }, async (page, context) => {
    const link = page.locator(".hero .cta-row a").nth(1);
    await watchLink(link);
    const { plain, field } = await outsideTargets(page);
    const out = await gutter(page);

    // A primary press held on a plain element outside, then the menu key in the panel: the keyboard's contextmenu
    // (no button) is no press's, so the drawer stays open until the press's release.
    await openByKey(page);
    await page.mouse.move(plain.x, plain.y);
    await resetSeen(page);
    await page.mouse.down();
    await seen(page, "pointerdown", { on: "plain-out" });
    await page.locator(PANEL).focus();
    await page.keyboard.press("Shift+F10");
    await seen(page, "contextmenu", { button: -1 });
    await frames(page);
    assert.deepEqual(await drawerState(page), OPEN, "after Shift+F10 with a primary press held outside");
    await page.mouse.up();
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after the release of the primary press held outside");

    // A right press that closes the drawer at its contextmenu, its release taken before the page sees it: the next
    // right press on the same spot, in the drawer opened again, is a new press and closes it at its contextmenu. The
    // auxclick of the lost release is still swallowed.
    await openByKey(page);
    await resetSeen(page);
    await page.evaluate(() => { window.__plain = []; });
    await page.mouse.down({ button: "right" });
    await seen(page, "contextmenu", { on: "plain-out" });
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after a right press outside, at its contextmenu");
    await page.evaluate(() => window.addEventListener("pointerup", (e) => e.stopImmediatePropagation(), { capture: true, once: true }));
    await page.mouse.up({ button: "right" });
    await seen(page, "auxclick", { button: 2, on: "plain-out" });
    await frames(page);
    assert.deepEqual(await plainReached(page), [], "the clicks that reached the plain element after a right press closed at its contextmenu, its release lost");
    await openByKey(page);
    await resetSeen(page);
    await page.mouse.down({ button: "right" });
    await seen(page, "contextmenu", { on: "plain-out" });
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after the next right press outside, its last release lost, at its contextmenu");
    await page.mouse.up({ button: "right" });
    await frames(page);

    // A pen's eraser pressed and lifted outside (the page sends it, as the browser cannot be made to): it closes the
    // drawer at its release and its click is swallowed.
    await openByKey(page);
    await resetSeen(page);
    await link.evaluate((a) => {
      for (const [type, buttons] of [["pointerdown", 32], ["pointerup", 0]]) {
        a.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 90, pointerType: "pen", button: 5, buttons }));
      }
    });
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after a pen's eraser pressed and lifted on the link");
    await link.evaluate((a) => a.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0, detail: 1 })));
    await frames(page);
    assert.deepEqual(await reached(page), [], "the clicks that reached the link after the eraser's release");

    // Two touches held outside through Esc and lifted, then a new tap on a field outside: the new touch owes nothing,
    // so its mouse press focuses the field.
    await openByKey(page);
    const cdp = await context.newCDPSession(page);
    const two = [{ x: Math.round(out.x), y: Math.round(out.y), id: 0 }, { x: Math.round(out.x), y: Math.round(out.y) + 40, id: 1 }];
    await resetSeen(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: two });
    await page.waitForFunction(() => window.__seen.filter((e) => e.type === "pointerdown").length === 2);
    await page.keyboard.press("Escape");
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after Esc with two touches held outside");
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.touchscreen.tap(field.x, field.y);
    await seen(page, "mousedown", { on: "out-field" });
    await frames(page);
    assert.equal(await focused(page), "input:outside field", "the focus after a new tap on a field, two touches lifted after Esc");

    // The same, the new tap's pointerdown kept from the page: its pointerup still names it, so its mouse press
    // focuses the field.
    await openByKey(page);
    await resetSeen(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: two });
    await page.waitForFunction(() => window.__seen.filter((e) => e.type === "pointerdown").length === 2);
    await page.keyboard.press("Escape");
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after Esc with two touches held outside, again");
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await resetSeen(page);
    await page.evaluate(() => window.addEventListener("pointerdown", (e) => e.stopImmediatePropagation(), { capture: true, once: true }));
    await page.touchscreen.tap(field.x, field.y);
    await seen(page, "mousedown", { on: "out-field" });
    await frames(page);
    assert.equal(await focused(page), "input:outside field", "the focus after a new tap on a field whose pointerdown the page never saw");
    await cdp.detach();
  });
});

test("focus a press moves waits only for a press of this open, a mouse button added to a held one included", { timeout: PAGE_MS }, async (t) => {
  await withLanding(t, {}, async (page) => {
    const link = page.locator(".hero .cta-row a").nth(1);
    await watchLink(link);
    const { plain, field } = await outsideTargets(page);

    // A primary press held on a plain element outside, the right button added on a field outside: the right press's
    // own mousedown focuses the field and waits; the press closes the drawer at its contextmenu and the toggle takes
    // the focus back.
    await openByKey(page);
    await page.mouse.move(plain.x, plain.y);
    await resetSeen(page);
    await page.mouse.down();
    await page.mouse.move(field.x, field.y);
    await page.mouse.down({ button: "right" });
    await seen(page, "contextmenu", { on: "out-field" });
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after a right button added on a field outside, at its contextmenu");
    assert.equal(await focused(page), "toggle", "the focus after a right button added on a field outside closed the drawer");
    await page.mouse.up({ button: "right" });
    await page.mouse.up();
    await frames(page);

    // A primary press held on the field through Esc, the drawer opened again, then a script focuses the field: that
    // press is no press of this open, so the focus closes the drawer and stays on the field.
    await openByKey(page);
    await resetSeen(page);
    await page.mouse.down();
    await seen(page, "mousedown", { on: "out-field" });
    await page.keyboard.press("Escape");
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after Esc with a primary press held on the field");
    await openByKey(page);
    await page.evaluate(() => document.getElementById("out-field").focus());
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after a script focused the field, its press held since the last open");
    assert.equal(await focused(page), "input:outside field", "the focus after a script focused the field");
    await page.mouse.up();
    await frames(page);
  });
});

// A browser whose clicks are no PointerEvents gives them no pointer id. The page hides the id of the browser's click,
// auxclick and contextmenu and keeps the rest (the button, the browser's touch mark), or sends the events itself
// where the browser cannot be made to.
const hideClickIds = (page) => page.evaluate(() => {
  const get = Object.getOwnPropertyDescriptor(PointerEvent.prototype, "pointerId").get;
  Object.defineProperty(PointerEvent.prototype, "pointerId", {
    configurable: true,
    get() { return ["click", "auxclick", "contextmenu"].includes(this.type) ? undefined : get.call(this); },
  });
});

test("clicks and contextmenus with no pointer id find their own press", { timeout: PAGE_MS }, async (t) => {
  await withLanding(t, { touch: true }, async (page, context) => {
    const link = page.locator(".hero .cta-row a").nth(1);
    await watchLink(link);
    await hideClickIds(page);
    const at = await centreOf(link);
    const cdp = await context.newCDPSession(page);
    const send = (steps) => link.evaluate((a, list) => {
      const out = [];
      for (const [type, id, kind, button, buttons, target] of list) {
        const init = { bubbles: true, cancelable: true, button, buttons, detail: 1,
          sourceCapabilities: new InputDeviceCapabilities({ firesTouchEvents: kind === "touch" }) };
        const e = ["click", "auxclick", "mousedown", "contextmenu"].includes(type) ? new MouseEvent(type, init)
          : new PointerEvent(type, { ...init, pointerId: id, pointerType: kind });
        (target === "body" ? document.body : a).dispatchEvent(e);
        out.push(e.defaultPrevented);
      }
      return out;
    }, steps);

    // A touch held on the link through Esc, lifted with no wait before its click.
    await openDrawer(page);
    await resetSeen(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [at] });
    await seen(page, "pointerdown", { link: true });
    await page.keyboard.press("Escape");
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after Esc with a touch held on the link");
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await seen(page, "click", { link: true });
    await frames(page);
    assert.deepEqual(await reached(page), [], "the clicks that reached the link after the touch held through Esc was lifted");
    assert.equal(await focused(page), "toggle", "the focus after the touch held through Esc was lifted");
    // The same touch sent by the page, its touch-marked click in the dispatch of its release, then after the 0 ms
    // timers that release set have run: swallowed either way.
    for (const [what, wait] of [["in the dispatch of its release", false], ["after its release's 0 ms timers", true]]) {
      await openByKey(page);
      await send([["pointerdown", 51, "touch", 0, 1]]);
      await page.keyboard.press("Escape");
      await frames(page);
      assert.deepEqual(await drawerState(page), CLOSED, `after Esc with a sent touch held on the link, its click ${what}`);
      await resetSeen(page);
      if (wait) {
        await send([["pointerup", 51, "touch", 0, 0]]);
        await page.evaluate(() => new Promise((r) => setTimeout(() => setTimeout(r, 0), 0)));
        await send([["click", 51, "touch", 0, 0]]);
      } else {
        await send([["pointerup", 51, "touch", 0, 0], ["click", 51, "touch", 0, 0]]);
      }
      await frames(page);
      assert.deepEqual(await reached(page), [], `the clicks that reached the link, a touch's click ${what}`);
    }

    // A middle press held on the link through Esc, the primary button added, the middle one released first.
    await openDrawer(page);
    await page.mouse.move(at.x, at.y);
    await resetSeen(page);
    await page.mouse.down({ button: "middle" });
    await page.keyboard.press("Escape");
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after Esc with a middle press held on the link");
    await page.mouse.down();
    await page.mouse.up({ button: "middle" });
    await seen(page, "auxclick", { button: 1, link: true });
    await page.mouse.up();
    await frames(page);
    assert.equal((await reached(page)).includes("auxclick"), false, "whether the middle press's auxclick reached the link");

    // A pen holding its secondary button since before the open, then a right press on the link: the right press's
    // contextmenu closes the drawer.
    await send([["pointerdown", 82, "pen", 2, 2, "body"]]);
    await openByKey(page);
    await resetSeen(page);
    await page.mouse.down({ button: "right" });
    await seen(page, "contextmenu", { link: true });
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after a right press on the link, a pen's secondary button held since before the open");
    await page.mouse.up({ button: "right" });
    await send([["pointerup", 82, "pen", 2, 0, "body"]]);
    await frames(page);

    // A touch held long outside: its contextmenu, marked as a touch's, closes the drawer.
    await openByKey(page);
    await send([["pointerdown", 61, "touch", 0, 1, "body"], ["contextmenu", 61, "touch", 2, 1, "body"]]);
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after a touch held long outside, at its contextmenu");
    await send([["pointercancel", 61, "touch", 0, 0, "body"]]);
    await frames(page);

    // A touch held through Esc and lifted, then a pen's secondary press and release: the touch's mousedown and late
    // click are still the touch's.
    await openByKey(page);
    await send([["pointerdown", 41, "touch", 0, 1]]);
    await page.keyboard.press("Escape");
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after Esc with a sent touch held on the link");
    await resetSeen(page);
    await send([["pointerup", 41, "touch", 0, 0]]);
    await frames(page);
    await send([["pointerdown", 82, "pen", 2, 2], ["pointerup", 82, "pen", 2, 0], ["auxclick", 82, "pen", 2, 0]]);
    await frames(page);
    const [touchDown] = await send([["mousedown", 41, "touch", 0, 1]]);
    assert.equal(touchDown, true, "whether the touch's mousedown after the pen's release is prevented");
    await send([["click", 41, "touch", 0, 0]]);
    await frames(page);
    assert.deepEqual(await reached(page), ["auxclick"], "the clicks that reached the link: the pen's own, not the touch's");
    await cdp.detach();
  });
});

test("closing takes the panel out of the Tab order at once, while it still slides", { timeout: PAGE_MS }, async (t) => {
  await withLanding(t, { motion: "no-preference" }, async (page) => {
    await openDrawer(page);
    await page.waitForFunction((p) => getComputedStyle(document.querySelector(p)).transform === "none", PANEL);
    const during = await page.evaluate((p) => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
      return new Promise((r) => requestAnimationFrame(() => {
        const panel = document.querySelector(p);
        r({ inert: panel.hasAttribute("inert"), visible: getComputedStyle(panel).visibility,
          stops: Array.from(panel.querySelectorAll("button")).filter((b) => !b.closest("[inert]")).length });
      }));
    }, PANEL);
    assert.deepEqual(during, { inert: true, visible: "visible", stops: 0 }, "the panel in the frame after Esc");
    assert.equal(await focused(page), "toggle", "the focus after Esc");
  });
});

test("a press outside is judged where it starts, with any button, and its click is swallowed", { timeout: PAGE_MS }, async (t) => {
  await withLanding(t, {}, async (page, context) => {
    let popups = 0;
    context.on("page", () => { popups += 1; });
    const url = page.url();
    const link = page.locator(".hero .cta-row a").nth(1);

    // A drag from inside to outside leaves it open; from outside to inside closes it and picks no row.
    await openDrawer(page);
    const box = await panelButton(page, "Settings").boundingBox();
    const settings = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    const out = await gutter(page);
    await page.mouse.move(settings.x, settings.y);
    await page.mouse.down();
    await page.mouse.move(out.x, out.y, { steps: 4 });
    await page.mouse.up();
    await frames(page);
    assert.deepEqual(await drawerState(page), OPEN, "after a drag from inside to outside");
    const row = await page.evaluate((p) => {
      const r = Array.from(document.querySelectorAll(`${p} *`)).find((el) => el.textContent.trim() === "infra").getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }, PANEL);
    await page.mouse.move(out.x, row.y);
    await page.mouse.down();
    await page.mouse.move(row.x, row.y, { steps: 4 });
    await page.mouse.up();
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after a drag from outside to inside");
    assert.equal(await focused(page), "toggle", "the focus after a drag from outside to inside");
    assert.equal(await workspace(page), "agents-prod", "the workspace after a drag from outside onto a row");

    // Every button and modifier on a link outside: closed, focus on the toggle, no new tab, no navigation.
    for (const [what, opts] of [["a primary press", {}], ["a middle press", { button: "middle" }], ["a right press", { button: "right" }],
      ["a Ctrl press", { modifiers: ["Control"] }], ["a Shift press", { modifiers: ["Shift"] }]]) {
      await openDrawer(page);
      await link.click(opts);
      await frames(page);
      assert.deepEqual(await drawerState(page), CLOSED, `after ${what} on a link outside`);
      assert.equal(await focused(page), "toggle", `the focus after ${what} on a link outside`);
      assert.equal(page.url(), url, `the page after ${what} on a link outside`);
    }
    assert.equal(popups, 0, "new tabs or windows");

    // A right press with no release ends at its contextmenu.
    await openDrawer(page);
    await page.mouse.move(out.x, out.y);
    await page.mouse.down({ button: "right" });
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after a right press with no release yet");
    assert.equal(await focused(page), "toggle", "the focus after a right press with no release yet");
    await page.mouse.up({ button: "right" });

    // Focus a script moves outside closes it and stays there.
    await openDrawer(page);
    await link.evaluate((a) => a.focus({ preventScroll: true }));
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after focus moved outside");
    assert.equal(await page.evaluate(() => document.activeElement.matches(".hero .cta-row a")), true, "the focus stayed where the script put it");
  });
});

// The next test sends from the page the events it cannot have the browser make on cue: a press the browser cancels,
// with focus left where the test puts it, and a click with detail 0 that no keydown comes before (a key's keydown ends
// the swallow first). The test after it taps for real.
const sendPointer = (page, sel, type) => page.evaluate(([s, ty]) => {
  document.querySelector(s).dispatchEvent(new PointerEvent(ty, { bubbles: true, cancelable: true, pointerType: "touch" }));
}, [sel, type]);
const SCRIM = ".window .tasty-sidebar-drawer__scrim";

test("a cancelled press closes nothing, a key's click is never swallowed and a touch's mouse press keeps the focus", { timeout: PAGE_MS }, async (t) => {
  await withLanding(t, {}, async (page) => {
    const link = page.locator(".hero .cta-row a").nth(1);
    const menu = page.locator('[role="menu"][aria-label="Tools"]');

    // A press outside the browser cancels, with focus left on nothing: open, focus back on the panel, and its release
    // closes nothing.
    await openDrawer(page);
    await sendPointer(page, SCRIM, "pointerdown");
    await page.evaluate(() => document.activeElement.blur());
    await sendPointer(page, SCRIM, "pointercancel");
    await frames(page);
    assert.deepEqual(await drawerState(page), OPEN, "after a cancelled press");
    assert.equal(await focused(page), "panel", "the focus after a cancelled press left it on nothing");
    await sendPointer(page, SCRIM, "pointerup");
    await frames(page);
    assert.deepEqual(await drawerState(page), OPEN, "after a release that follows the cancel");

    // The same with the Tools menu open: the menu takes the focus back.
    await panelButton(page, "Tools").click();
    await menu.waitFor({ state: "visible" });
    await frames(page);
    await sendPointer(page, "body", "pointerdown");
    await page.evaluate(() => document.activeElement.blur());
    await sendPointer(page, "body", "pointercancel");
    await frames(page);
    assert.equal(await menu.count(), 1, "the menu after a cancelled press");
    assert.equal(await focused(page), "menu:Tools", "the focus after a cancelled press with the menu open");
    await page.keyboard.press("Escape");
    await frames(page);
    assert.equal(await menu.count(), 0, "the menu after Esc");

    // A cancelled press that left focus outside closes the drawer and the focus stays there.
    await sendPointer(page, SCRIM, "pointerdown");
    await link.evaluate((a) => a.focus({ preventScroll: true }));
    await sendPointer(page, SCRIM, "pointercancel");
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after a cancelled press that left focus outside");
    assert.equal(await page.evaluate(() => document.activeElement.matches(".hero .cta-row a")), true, "the focus after a cancelled press that left it outside");

    // After a press outside closes it: a mouse press is kept from moving the focus and a pointer's click is swallowed
    // (the toggle stays closed), until a key.
    await openDrawer(page);
    await sendPointer(page, SCRIM, "pointerdown");
    await sendPointer(page, SCRIM, "pointerup");
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after a press on the scrim");
    assert.equal(await focused(page), "toggle", "the focus after a press on the scrim");
    const mouseDown = () => link.evaluate((a) => !a.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true, detail: 1 })));
    assert.equal(await mouseDown(), true, "a mouse press right after the press is prevented");
    await page.locator(TOGGLE).evaluate((b) => b.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 })));
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after a pointer's click right after the press");

    // A click with detail 0 (a key on the button) right after a press is not swallowed: the toggle opens the drawer.
    await openDrawer(page);
    await sendPointer(page, SCRIM, "pointerdown");
    await sendPointer(page, SCRIM, "pointerup");
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after a second press on the scrim");
    await page.locator(TOGGLE).evaluate((b) => b.click());
    await frames(page);
    assert.deepEqual(await drawerState(page), OPEN, "after a click with detail 0 right after the press");

    // A key ends the swallow: a mouse press after it is a plain press.
    await sendPointer(page, SCRIM, "pointerdown");
    await sendPointer(page, SCRIM, "pointerup");
    await frames(page);
    await page.evaluate(() => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Shift", bubbles: true })));
    assert.equal(await mouseDown(), false, "whether a mouse press after a key is prevented");
  });
});

test("a tap on the scrim closes the drawer and its mouse press leaves the focus on the toggle", { timeout: PAGE_MS }, async (t) => {
  await withLanding(t, { touch: true }, async (page) => {
    await openDrawer(page);
    await page.evaluate(() => {
      window.__seen = [];
      for (const type of ["pointerdown", "pointerup", "mousedown", "click"]) {
        window.addEventListener(type, (e) => window.__seen.push(`${type}${e.defaultPrevented ? ":prevented" : ""}`));
      }
    });
    const at = await page.evaluate((p) => {
      const r = document.querySelector(p).getBoundingClientRect();
      return { x: r.right + 40, y: r.top + 60 };
    }, PANEL);
    const before = await workspace(page);
    await page.touchscreen.tap(at.x, at.y);
    await page.waitForFunction(() => window.__seen.some((s) => s.startsWith("mousedown")));
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after a tap on the scrim");
    assert.equal(await focused(page), "toggle", "the focus after a tap on the scrim");
    assert.equal(await workspace(page), before, "the workspace after a tap on the scrim");
    // The tap's mouse press is prevented and its click swallowed, so the window listeners see the press but no click.
    assert.deepEqual(await page.evaluate(() => window.__seen), ["pointerdown", "pointerup", "mousedown:prevented"], "the events the window saw");
  });
});

test("the Tools menu opens over the drawer, Esc and a press outside it close the menu first, and its rows close both", { timeout: PAGE_MS }, async (t) => {
  await withLanding(t, {}, async (page) => {
    const menu = page.locator('[role="menu"][aria-label="Tools"]');
    const openTools = async () => {
      await panelButton(page, "Tools").click();
      await menu.waitFor({ state: "visible" });
      await frames(page);
      assert.equal(await focused(page), "menu:Tools", "the focus after Tools opened");
    };
    await openDrawer(page);
    await openTools();
    assert.deepEqual(await paneFocus(page), SPLIT_AWAY, "the demo under the drawer's Tools menu");
    const place = await page.evaluate((p) => {
      const m = document.querySelector('[role="menu"][aria-label="Tools"]').getBoundingClientRect();
      const tools = Array.from(document.querySelectorAll(`${p} button`)).find((b) => b.textContent.trim() === "Tools").getBoundingClientRect();
      const header = document.querySelector(".site-header").getBoundingClientRect();
      // The kit's placement (tools_menu.jsx placeToolsMenu) in the site's room, the window below its header.
      const top = Math.max(0, header.bottom);
      const wantTop = Math.max(top, Math.min(tools.top - m.height, window.innerHeight - m.height));
      const wantLeft = Math.max(0, Math.min(tools.left, window.innerWidth - m.width));
      return { top: Math.abs(m.top - wantTop) <= 0.5, left: Math.abs(m.left - wantLeft) <= 0.5,
        room: m.top >= top - 0.5 && m.bottom <= window.innerHeight + 0.5 && m.right <= window.innerWidth + 0.5 };
    }, PANEL);
    assert.deepEqual(place, { top: true, left: true, room: true }, "the menu at the drawer's Tools button, inside the room below the header");
    await page.keyboard.press("Escape");
    await menu.waitFor({ state: "detached" });
    assert.deepEqual(await drawerState(page), OPEN, "the drawer after Esc closed the menu");
    assert.equal(await focused(page), "button:Tools", "the focus after Esc closed the menu");
    await page.keyboard.press("Escape");
    assert.deepEqual(await drawerState(page), CLOSED, "the drawer after the second Esc");
    assert.equal(await focused(page), "toggle", "the focus after the second Esc");

    // A press on the menu's backdrop, left or right: the menu closes, the drawer stays.
    for (const button of ["left", "right"]) {
      await openDrawer(page);
      await openTools();
      const out = await gutter(page);
      await page.mouse.click(out.x, out.y, { button });
      await menu.waitFor({ state: "detached" });
      await frames(page);
      assert.deepEqual(await drawerState(page), OPEN, `the drawer after a ${button} press outside the menu`);
      assert.equal(await focused(page), "button:Tools", `the focus after a ${button} press outside the menu`);
      await page.keyboard.press("Escape");
    }

    // A row that only shows a toast closes both, focus on the toggle.
    await openDrawer(page);
    await openTools();
    await menu.locator('[role="menuitem"]', { hasText: "Presets" }).click();
    await frames(page);
    assert.equal(await menu.count(), 0, "the menu after Presets");
    assert.deepEqual(await drawerState(page), CLOSED, "the drawer after Presets");
    assert.equal(await focused(page), "toggle", "the focus after Presets");

    // A row that opens a window closes both; closing the window focuses the toggle.
    await openDrawer(page);
    await openTools();
    await menu.locator('[role="menuitem"]', { hasText: "Ports…" }).click();
    await page.locator("[data-ports-window]").waitFor({ state: "visible" });
    await frames(page);
    assert.equal(await page.locator(TOGGLE).getAttribute("aria-expanded"), "false", "the drawer under the ports window");
    assert.deepEqual(await paneFocus(page), SPLIT_AWAY, "the demo under the ports window from the drawer's Tools menu");
    await page.keyboard.press("Escape");
    await page.locator("[data-ports-window]").waitFor({ state: "detached" });
    await frames(page);
    assert.equal(await focused(page), "toggle", "the focus after the ports window closed");
    assert.deepEqual(await paneFocus(page), SPLIT_KEYS, "the demo after the ports window closed");

    // Tools, then the palette from its row, then the palette closes: the toggle.
    await openDrawer(page);
    await openTools();
    await menu.locator('[role="menuitem"]', { hasText: "Command palette…" }).click();
    await frames(page);
    assert.equal(await overlayCount(page), 1, "the palette after its Tools row");
    await page.keyboard.press("Escape");
    await frames(page);
    assert.equal(await overlayCount(page), 0, "the palette after Esc");
    assert.equal(await focused(page), "toggle", "the focus after the palette from Tools closed");
  });
});

test("Settings, Plugins and the palette shortcut close the drawer and give focus back to the toggle", { timeout: PAGE_MS }, async (t) => {
  await withLanding(t, {}, async (page) => {
    for (const name of ["Settings", "Plugins"]) {
      await openDrawer(page);
      await panelButton(page, name).click();
      await frames(page);
      assert.equal(await overlayCount(page), 1, `${name} window`);
      assert.equal(await page.locator(TOGGLE).getAttribute("aria-expanded"), "false", `the drawer under ${name}`);
      assert.deepEqual(await paneFocus(page), SPLIT_AWAY, `the demo under ${name}`);
      await page.keyboard.press("Escape");
      await frames(page);
      assert.equal(await overlayCount(page), 0, `${name} after Esc`);
      assert.equal(await focused(page), "toggle", `the focus after ${name} closed`);
      assert.deepEqual(await paneFocus(page), SPLIT_KEYS, `the demo after ${name} closed`);
    }
    await openDrawer(page);
    await page.keyboard.press("Control+Shift+P");
    await frames(page);
    assert.equal(await overlayCount(page), 1, "the palette from its shortcut");
    assert.equal(await page.locator(TOGGLE).getAttribute("aria-expanded"), "false", "the drawer under the palette");
    assert.deepEqual(await paneFocus(page), SPLIT_AWAY, "the demo under the palette");
    await page.keyboard.press("Escape");
    await frames(page);
    assert.equal(await focused(page), "toggle", "the focus after the palette closed");
    assert.deepEqual(await paneFocus(page), SPLIT_KEYS, "the demo after the palette closed");
  });
});

// Opens the demo's search bar with the find key for the platform the page reads (findKey) from the selected tab. The tab strip has no Search button; the demo takes the find key from inside itself.
// It first waits for the page scroll to hold still for three frames: withLanding's scrollIntoView may still be moving
// the page, and a key press, unlike a click, does not wait for that, so a point read afterwards would be stale.
async function openSearch(page) {
  await page.evaluate(() => new Promise((done) => {
    let y = window.scrollY;
    let still = 0;
    const tick = () => {
      if (window.scrollY === y) still += 1;
      else { still = 0; y = window.scrollY; }
      if (still >= 3) done();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }));
  await page.locator(".window .shell").getByRole("tab", { selected: true }).focus();
  await page.keyboard.press(await findKey(page));
}
// The terminal the search bar sits on and the bar's own state: the terminal's bed and cursor, the bar's popup focus
// and its query.
const searchPane = (page) => page.evaluate(() => {
  const bar = document.querySelector(".window [role=search]");
  let pane = bar.parentElement;
  while (pane && !pane.style.background.includes("surface-terminal")) pane = pane.parentElement;
  return {
    bed: pane.style.background, cursor: pane.querySelector('[style*="tasty-blink"]') !== null,
    bar: bar.getAttribute("data-popup-focus"), query: bar.querySelector("input").value,
  };
});
const FOCUSED_BED = "var(--tasty-surface-terminal-focused-bg)";
const UNFOCUSED_BED = "var(--tasty-surface-terminal-unfocused-bg)";

test("an open search bar stays under the drawer's scrim on an unfocused terminal, keeps its query and takes no focus", { timeout: PAGE_MS }, async (t) => {
  await withLanding(t, {}, async (page) => {
    const bar = page.locator(".window [role=search]");
    await openSearch(page);
    await bar.waitFor({ state: "visible" });
    await bar.locator("input").fill("split");
    assert.deepEqual(await searchPane(page), { bed: UNFOCUSED_BED, cursor: false, bar: "focused", query: "split" }, "the terminal and the bar before the drawer opened");

    // Open: the terminal under the scrim is drawn unfocused with no cursor, the bar stays with its query and an
    // unfocused border, and the panel keeps the focus.
    await openDrawer(page);
    assert.equal(await focused(page), "panel", "the focus with the drawer open over the bar");
    assert.deepEqual(await searchPane(page), { bed: UNFOCUSED_BED, cursor: false, bar: "unfocused", query: "split" }, "the terminal and the bar under the open drawer");
    const under = await page.evaluate(() => {
      const b = document.querySelector(".window [role=search]");
      const r = b.getBoundingClientRect();
      const top = document.elementFromPoint(r.right - 4, r.top + r.height / 2);
      return { inert: b.closest("[inert]") !== null, topmost: top.closest(".tasty-sidebar-drawer") !== null };
    });
    assert.deepEqual(under, { inert: true, topmost: true }, "the bar under the open drawer");

    // Closed: the terminal has its focused bed and cursor again, the bar is the same bar and its field does not take
    // the focus from the toggle; a press on the bar gives it the keys and draws the terminal unfocused again.
    await page.keyboard.press("Escape");
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "the drawer after Esc");
    assert.equal(await focused(page), "toggle", "the focus after Esc");
    assert.deepEqual(await searchPane(page), { bed: FOCUSED_BED, cursor: true, bar: "unfocused", query: "split" }, "the terminal and the bar after the drawer closed");
    await bar.locator("input").click();
    assert.equal(await page.evaluate(() => document.activeElement === document.querySelector(".window [role=search] input")), true, "the focus after a press on the bar");
    assert.deepEqual(await searchPane(page), { bed: UNFOCUSED_BED, cursor: false, bar: "focused", query: "split" }, "the terminal and the bar after a press on the bar");
  });
});

// The popups over the wide demo that hold key focus, each opened as a reader would from the active tab: a window
// (Settings), the palette by its shortcut and the inline Tools menu. Esc closes each, and the focus goes back to what
// opened it: the palette's to the tab, and the panes the active tab shows are drawn focused again at once; the Settings
// and Tools buttons' to that button, a shell control, so no pane is drawn focused (shellFocus).
test("a window, the palette and the inline Tools menu draw the demo without key focus while open, and by where the focus goes once closed", { timeout: PAGE_MS }, async function popupKeyFocus(t) {
  await withLanding(t, { width: 1280 }, async (page) => {
    const side = (name) => page.locator(".window .shell__side button", { hasText: new RegExp(`^${name}$`) });
    const popups = [
      ["Settings", () => side("Settings").click(), false],
      ["the palette", () => page.keyboard.press("Control+Shift+P"), true],
      ["the Tools menu", () => side("Tools").click(), false],
    ];
    // Each tab with its panes drawn with key focus and under a popup: the split tab's terminal, the release tab's two
    // terminals (the user's holds key focus on a new tab) and the README tab's document.
    const tabs = [
      ["terminal + docs", ["terminal:focused+cursor", "bed:unfocused"], ["terminal:unfocused", "bed:unfocused"]],
      ["claude · release", ["terminal:unfocused", "terminal:focused+cursor"], ["terminal:unfocused", "terminal:unfocused"]],
      ["README.md", ["bed:focused"], ["bed:unfocused"]],
    ];
    for (const [tab, keys, away] of tabs) {
      for (const [name, open, back] of popups) {
        await page.locator(".window [role=tab]", { hasText: tab }).click();
        await frames(page);
        assert.deepEqual(await paneFocus(page), { toggle: null, strip: RAISED, panes: keys }, `the ${tab} tab before ${name}`);
        await open();
        await frames(page);
        assert.equal(await overlayCount(page), 1, `${name} over the ${tab} tab`);
        assert.deepEqual(await paneFocus(page), { toggle: null, strip: MANTLE, panes: away }, `the ${tab} tab under ${name}`);
        await page.keyboard.press("Escape");
        await frames(page);
        assert.equal(await overlayCount(page), 0, `${name} after Esc on the ${tab} tab`);
        assert.deepEqual(await paneFocus(page), back ? { toggle: null, strip: RAISED, panes: keys } : { toggle: null, strip: MANTLE, panes: away },
          `the ${tab} tab after ${name} closed`);
      }
    }
  });
});

test("an open search bar stays on its unfocused terminal under a window, keeps its query and takes no focus", { timeout: PAGE_MS }, async function searchUnderWindow(t) {
  await withLanding(t, { width: 1280 }, async (page) => {
    const bar = page.locator(".window [role=search]");
    await openSearch(page);
    await bar.waitFor({ state: "visible" });
    await bar.locator("input").fill("split");
    assert.deepEqual(await searchPane(page), { bed: UNFOCUSED_BED, cursor: false, bar: "focused", query: "split" }, "the terminal and the bar before Settings opened");

    // Open: the window takes the focus, the terminal is drawn unfocused with no cursor, and the bar stays with its query
    // and an unfocused border.
    await page.locator(".window .shell__side button", { hasText: /^Settings$/ }).click();
    await frames(page);
    assert.equal(await overlayCount(page), 1, "the Settings window");
    assert.equal(await page.evaluate(() => document.activeElement?.closest(".shell-overlays") != null), true, "the focus in the Settings window");
    assert.deepEqual(await searchPane(page), { bed: UNFOCUSED_BED, cursor: false, bar: "unfocused", query: "split" }, "the terminal and the bar under Settings");

    // Closed: focus goes back to the Settings button, a shell control, so the terminal stays unfocused with no cursor,
    // and the bar's field does not take the focus. A press in the terminal gives it key focus again.
    await page.keyboard.press("Escape");
    await frames(page);
    assert.equal(await overlayCount(page), 0, "the Settings window after Esc");
    assert.equal(await focused(page), "button:Settings", "the focus after Settings closed");
    assert.deepEqual(await searchPane(page), { bed: UNFOCUSED_BED, cursor: false, bar: "unfocused", query: "split" }, "the terminal and the bar after Settings closed");
    const at = await page.evaluate(() => {
      const r = document.querySelector(".window [role=search]").parentElement.querySelector("[data-terminal-content]").getBoundingClientRect();
      return { x: r.left + 20, y: r.bottom - 10 };
    });
    await page.mouse.click(at.x, at.y);
    await frames(page);
    assert.deepEqual(await searchPane(page), { bed: FOCUSED_BED, cursor: true, bar: "unfocused", query: "split" }, "the terminal and the bar after a press in the terminal");
  });
});

// Key focus is in one place on the split tab while its search bar is open: the bar holds it (its field, or a button Tab
// moved to) on popup-border-focused over its terminal drawn unfocused with no cursor; a press in the terminal takes it
// back to the pane, drawn focused under the bar left on popup-border-unfocused; Esc closes the bar and gives it to the
// pane (vendor/RULES.md section 4, Under a popup that holds key focus; Popup focus, One focus).
test("the search bar and its terminal never both draw key focus, from the field, a press in the terminal, a bar button and Esc", { timeout: PAGE_MS }, async function searchKeyFocus(t) {
  await withLanding(t, {}, async (page) => {
    const bar = page.locator(".window [role=search]");
    // Where key focus is: the bar's field, a bar button by its name, the pane the bar sits on, or another element.
    const keys = () => page.evaluate(() => {
      const a = document.activeElement;
      const b = document.querySelector(".window [role=search]");
      if (b && a === b.querySelector("input")) return "field";
      if (b?.contains(a)) return `bar:${a.getAttribute("aria-label")}`;
      if (a?.matches(".window .shell__panes > .shell__pane")) return "pane";
      return a ? a.tagName.toLowerCase() : "none";
    });
    // The bar's border colour token, beside its data-popup-focus.
    const border = () => page.evaluate(() => document.querySelector(".window [role=search]").style.border.match(/popup-border-(focused|unfocused)/)?.[1] ?? null);
    const step = async () => ({ ...(await searchPane(page)), border: await border(), keys: await keys() });
    assert.deepEqual(await paneFocus(page), SPLIT_KEYS, "the split tab before the bar opened");

    await openSearch(page);
    await bar.waitFor({ state: "visible" });
    await bar.locator("input").fill("split");
    await frames(page);
    assert.deepEqual(await step(), { bed: UNFOCUSED_BED, cursor: false, bar: "focused", query: "split", border: "focused", keys: "field" }, "a query typed in the field");

    // A press in the terminal's text, clear of the bar.
    const at = await page.evaluate(() => {
      const r = document.querySelector(".window [role=search]").parentElement.querySelector("[data-terminal-content]").getBoundingClientRect();
      return { x: r.left + 20, y: r.bottom - 10 };
    });
    await page.mouse.click(at.x, at.y);
    await frames(page);
    assert.deepEqual(await step(), { bed: FOCUSED_BED, cursor: true, bar: "unfocused", query: "split", border: "unfocused", keys: "pane" }, "a press in the terminal");

    await bar.locator("input").click();
    await frames(page);
    assert.deepEqual(await step(), { bed: UNFOCUSED_BED, cursor: false, bar: "focused", query: "split", border: "focused", keys: "field" }, "a press on the field again");

    // Tab: the watch starts before the key, and the first frame after it reads where key focus went and the bar, the
    // bed and the cursor together, so a frame that drew focus in two places would show. Any button inside the bar will
    // do, whichever the query leaves enabled.
    await page.evaluate(() => {
      window.__tabFrame = null;
      window.addEventListener("keydown", () => requestAnimationFrame(() => {
        const b = document.querySelector(".window [role=search]");
        const a = document.activeElement;
        let pane = b.parentElement;
        while (pane && !pane.style.background.includes("surface-terminal")) pane = pane.parentElement;
        window.__tabFrame = {
          bed: pane.style.background, cursor: pane.querySelector('[style*="tasty-blink"]') !== null,
          bar: b.getAttribute("data-popup-focus"), border: b.style.border.match(/popup-border-(focused|unfocused)/)?.[1] ?? null,
          keys: a?.tagName === "BUTTON" && b.contains(a) ? "bar button" : a === b.querySelector("input") ? "field" : a?.tagName.toLowerCase() ?? "none",
        };
      }), { capture: true, once: true });
    });
    await page.keyboard.press("Tab");
    await page.waitForFunction(() => window.__tabFrame !== null);
    assert.deepEqual(await page.evaluate(() => window.__tabFrame), { bed: UNFOCUSED_BED, cursor: false, bar: "focused", border: "focused", keys: "bar button" }, "the first frame after Tab to a bar button");

    await page.keyboard.press("Escape");
    await frames(page);
    assert.equal(await bar.count(), 0, "the bar after Esc");
    assert.equal(await keys(), "pane", "the focus after Esc");
    assert.deepEqual(await paneFocus(page), SPLIT_KEYS, "the split tab after Esc");
  });
});

test("the site search takes the focus from the drawer: by its key it stays there, and a press on it ends on the toggle", { timeout: PAGE_MS }, async (t) => {
  await withLanding(t, {}, async (page) => {
    await openDrawer(page);
    await page.keyboard.press("/");
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after /");
    assert.equal(await focused(page), "site-search", "the focus after /");

    // With the drawer's Tools menu open: both close, the page scrolls again and the search keeps the focus.
    await page.locator(TOGGLE).click();
    await frames(page);
    await panelButton(page, "Tools").click();
    await page.locator('[role="menu"][aria-label="Tools"]').waitFor({ state: "visible" });
    await frames(page);
    await page.keyboard.press("/");
    await frames(page);
    assert.equal(await page.locator('[role="menu"][aria-label="Tools"]').count(), 0, "the menu after /");
    assert.deepEqual(await drawerState(page), CLOSED, "the drawer after / from the menu");
    assert.equal(await focused(page), "site-search", "the focus after / from the menu");
    assert.equal(await page.evaluate(() => document.body.style.overflow), "", "the page scroll lock after / from the menu");

    // A press on the search field is a press outside: the field takes the focus on the press and loads its index, then
    // the release closes the drawer and the focus goes to the toggle, with no results open.
    await page.keyboard.press("Escape");
    await page.evaluate(() => document.querySelector(".window").scrollIntoView({ block: "center" }));
    await openDrawer(page);
    await page.locator("#site-search").click();
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "after a press on the site search");
    assert.equal(await focused(page), "toggle", "the focus after a press on the site search");
    assert.equal(await page.locator(".search__results[data-open]").count(), 0, "search results after a press on the site search");
  });
});

test("crossing 700px closes the drawer and the Tools menu and moves focus to what the new width draws", { timeout: PAGE_MS }, async (t) => {
  await withLanding(t, {}, async (page) => {
    const menu = page.locator('[role="menu"][aria-label="Tools"]');
    // Open at 390 with focus in the panel, then widened: closed, focus on the active tab.
    await openDrawer(page);
    await page.keyboard.press("Tab");
    await page.setViewportSize({ width: 701, height: 844 });
    await frames(page);
    assert.equal(await page.locator(TOGGLE).count(), 0, "a toggle at 701");
    assert.equal(await focused(page), "tab:shell-tab-t3", "the focus after widening from the drawer");

    // The inline Tools menu open, then narrowed: the menu closes and the toggle takes the focus.
    await page.locator(".window .shell__side button", { hasText: /^Tools$/ }).click();
    await menu.waitFor({ state: "visible" });
    await frames(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await frames(page);
    assert.equal(await menu.count(), 0, "the menu after narrowing");
    assert.equal(await focused(page), "toggle", "the focus after narrowing with the Tools menu open");

    // The drawer's Tools menu open, then widened: both close, focus on the active tab.
    await openDrawer(page);
    await panelButton(page, "Tools").click();
    await menu.waitFor({ state: "visible" });
    await frames(page);
    await page.setViewportSize({ width: 701, height: 844 });
    await frames(page);
    assert.equal(await menu.count(), 0, "the menu after widening");
    assert.equal(await page.evaluate(() => document.body.style.overflow), "", "the page scroll lock after widening");
    assert.equal(await focused(page), "tab:shell-tab-t3", "the focus after widening with the drawer's Tools menu open");

    // Focus outside the picture stays where it is.
    await page.locator(".hero .cta-row a").nth(1).focus();
    await page.setViewportSize({ width: 390, height: 844 });
    await frames(page);
    assert.equal(await page.evaluate(() => document.activeElement.matches(".hero .cta-row a")), true, "focus outside the picture after narrowing");
  });
});

test("the drawer holds the whole sidebar after a collapse while wide", { timeout: PAGE_MS }, async (t) => {
  await withLanding(t, { width: 1280 }, async (page) => {
    await page.locator(".window .shell__side button[aria-label=Collapse]").click();
    await frames(page);
    // A collapsed sidebar is gone and leaves the bar reopen button on the work area's left edge.
    assert.equal(await page.locator(".window .shell__side button").count(), 0, "sidebar buttons after the collapse");
    assert.equal(await page.locator(REOPEN).count(), 1, "the reopen button after the collapse");
    await page.setViewportSize({ width: 390, height: 844 });
    await frames(page);
    assert.equal(await page.locator(REOPEN).count(), 0, "the reopen button at 700px and below");
    await openDrawer(page);
    assert.equal(await panelButton(page, "New Workspace").count(), 1, "New Workspace in the drawer");
    assert.equal(await page.locator(`${PANEL} button[aria-label=Collapse]`).count(), 0, "a Collapse button in the drawer");
    assert.equal(await page.locator(PANEL).evaluate((p) => Math.round(p.getBoundingClientRect().width)), 212, "the panel width");
  });
});

test("the reopen button opens a collapsed sidebar again", { timeout: PAGE_MS }, async (t) => {
  await withLanding(t, { width: 1280 }, async (page) => {
    await page.locator(COLLAPSE).click();
    await frames(page);
    const button = page.locator(REOPEN);
    assert.equal(await button.getAttribute("aria-label"), "Show sidebar", "the reopen button's name");
    // Collapse goes as it is pressed, so the focus moves to the reopen button.
    assert.equal(await page.evaluate((sel) => document.activeElement.matches(sel), REOPEN), true, "focus on the reopen button after the collapse");
    // Flush to the work area's left edge, and nothing of the sidebar left beside it.
    const at = await button.evaluate((b) => {
      const work = b.closest(".shell__work").getBoundingClientRect();
      const side = document.querySelector(".window .shell__side").getBoundingClientRect();
      const r = b.getBoundingClientRect();
      return { left: Math.round(r.left - work.left), inside: r.top >= work.top && r.bottom <= work.bottom, side: Math.round(side.width) };
    });
    assert.deepEqual(at, { left: 0, inside: true, side: 0 }, "the reopen button's place");
    await button.click();
    await frames(page);
    assert.equal(await page.locator(REOPEN).count(), 0, "the reopen button after the sidebar opens");
    assert.equal(await page.evaluate((sel) => document.activeElement.matches(sel), COLLAPSE), true, "focus on Collapse after the reopen");
    assert.equal(await page.locator(".window .shell__side button[aria-label=Collapse]").count(), 1, "the Collapse button after the sidebar opens");
    assert.equal(await page.locator(".window .shell__side").evaluate((s) => Math.round(s.getBoundingClientRect().width)), 212, "the sidebar width after it opens");
  });
});

test("the focus on the reopen button goes to the toggle at 700px and below", { timeout: PAGE_MS }, async (t) => {
  await withLanding(t, { width: 1280 }, async (page) => {
    // From the keys: Enter on Collapse, then the page narrows while the reopen button holds the focus.
    await page.locator(COLLAPSE).focus();
    await page.keyboard.press("Enter");
    await frames(page);
    assert.equal(await page.evaluate((sel) => document.activeElement.matches(sel), REOPEN), true, "focus on the reopen button after Enter on Collapse");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator(TOGGLE).waitFor({ state: "attached" });
    await frames(page);
    assert.equal(await page.locator(REOPEN).count(), 0, "the reopen button at 700px and below");
    assert.equal(await page.evaluate((sel) => document.activeElement.matches(sel), TOGGLE), true, "focus on the toggle after narrowing");
  });
});

test("a workspace picked in the drawer shows in the inline list when the page widens", { timeout: PAGE_MS }, async (t) => {
  await withLanding(t, {}, async (page) => {
    await page.locator(".window [role=tab]", { hasText: "README.md" }).click();
    await openDrawer(page);
    await page.locator(`${PANEL} div`, { hasText: /^scratch$/ }).last().click();
    await frames(page);
    await page.setViewportSize({ width: 701, height: 844 });
    // The kit makes the inline list a scroll box once it has measured it, and the shell shows the active row in the
    // frame after that (it tries again for up to 10 frames).
    await page.waitForFunction(() => {
      const box = document.querySelector(".window .shell__side .tasty-scroll");
      return box !== null && getComputedStyle(box).overflowY !== "visible";
    });
    await frames(page);
    assert.equal(await shownInList(page, ".window .shell__side", "scratch"), true, "the inline list shows the active row");
  });
});

test("the panes are the tab panel of the active tab, and lose the reference when no tab is left", { timeout: PAGE_MS }, async (t) => {
  await withLanding(t, {}, async (page) => {
    const ref = () => page.evaluate(() => {
      const panes = document.querySelector(".window .shell__panes");
      const id = panes.getAttribute("aria-labelledby");
      return { role: panes.getAttribute("role"), labelledBy: id, selected: id ? document.getElementById(id)?.getAttribute("aria-selected") ?? "missing" : null };
    });
    assert.deepEqual(await ref(), { role: "tabpanel", labelledBy: "shell-tab-t3", selected: "true" });
    await page.locator(".window [role=tab]", { hasText: "README.md" }).click();
    assert.deepEqual(await ref(), { role: "tabpanel", labelledBy: "shell-tab-t2", selected: "true" });
    for (let i = 0; i < 3; i += 1) {
      await page.locator(".window [role=tab][aria-selected=true] .tasty-tab__close").click();
      await frames(page);
    }
    assert.deepEqual(await ref(), { role: "tabpanel", labelledBy: null, selected: null });
  });
});

// The palette key is the app's default binding (Landing.astro): Ctrl+Shift+P on every platform, and Alt+Shift+P off
// macOS or Cmd+Shift+P on macOS, each with no other modifier. Ctrl+K and Cmd+K, the landing's old keys, the same keys
// without Shift, and a chord with an extra modifier open nothing. The P is read by its place: a key whose code is KeyP
// opens the palette whatever character it types, a key on another place that types p does not, a physical F13 to F24
// never does, and a key with no code is read by its character. The status bar chip names Ctrl+Shift+P on both platforms,
// as the app's status bar shows the first binding, and the palette's Split Pane Vertical row reads Alt+E off macOS and
// Cmd+E on macOS.
test("the palette opens on the app's key for the platform and not on Ctrl+K, without Shift or with another modifier", { timeout: PAGE_MS }, async function paletteKey(t) {
  const PLATFORMS = [
    { mac: false, split: "Alt+E", keys: [["Control+k", 0], ["Control+Shift+P", 1], ["Alt+Shift+P", 1], ["Meta+Shift+P", 0], ["Control+p", 0], ["Alt+p", 0],
      ["Control+Alt+Shift+P", 0], ["Control+Shift+K", 0]] },
    { mac: true, split: "Cmd+E", keys: [["Meta+k", 0], ["Control+Shift+P", 1], ["Meta+Shift+P", 1], ["Alt+Shift+P", 0], ["Meta+p", 0], ["Control+p", 0],
      ["Control+Meta+Shift+P", 0], ["Meta+Shift+K", 0]] },
  ];
  const PLACES = [[{ code: "KeyP", key: "l" }, 1], [{ code: "KeyL", key: "p" }, 0], [{ code: "F13", key: "p" }, 0], [{ code: "F24", key: "p" }, 0], [{ code: "", key: "p" }, 1]];
  for (const { mac, split, keys } of PLATFORMS) {
    await withLanding(t, { width: 1280, mac }, async (page) => {
      const where = mac ? "on macOS" : "off macOS";
      const tab = page.locator(".window .shell").getByRole("tab", { selected: true });
      const close = async (what) => {
        await page.keyboard.press("Escape");
        await frames(page);
        assert.equal(await overlayCount(page), 0, `the palette after Esc from ${what} ${where}`);
      };
      const chip = page.locator('.window .shell__status button[aria-label="Command palette"]');
      assert.equal((await chip.innerText()).replace(/\s+/g, ""), "Ctrl+Shift+Ppalette", `the chip ${where}`);
      // Whether the last P or K press was taken from the browser, read after the page's own listener.
      await page.evaluate(() => window.addEventListener("keydown", (e) => {
        if (/^[pk]$/i.test(e.key)) window.__pTaken = e.defaultPrevented;
      }));
      for (const [key, opens] of keys) {
        await tab.focus();
        await page.evaluate(() => { window.__pTaken = null; });
        await page.keyboard.press(key);
        await frames(page);
        assert.equal(await overlayCount(page), opens, `the palette after ${key} ${where}`);
        assert.equal(await page.evaluate(() => window.__pTaken), !!opens, `${key} taken from the browser ${where}`);
        if (opens) await close(key);
      }
      for (const [init, opens] of PLACES) {
        const what = `code ${init.code || "(none)"} key ${init.key}`;
        await tab.focus();
        const taken = await tab.evaluate((el, i) => !el.dispatchEvent(new KeyboardEvent("keydown",
          { ...i, ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true })), init);
        await frames(page);
        assert.equal(await overlayCount(page), opens, `the palette after Ctrl+Shift with ${what} ${where}`);
        assert.equal(taken, !!opens, `Ctrl+Shift with ${what} taken from the browser ${where}`);
        if (opens) await close(what);
      }
      await chip.click();
      await frames(page);
      const row = page.locator(".shell-overlays [data-palette-row]", { hasText: "Split Pane Vertical" });
      assert.equal((await row.innerText()).replace(/\s+/g, ""), `SplitPaneVertical${split}`, `the Split Pane Vertical row ${where}`);
      await close("the chip");
    });
  }
});

// Only an Esc with no modifier closes what the landing shell closes on Esc (AppShell, isCloseEscape): Shift+Esc,
// Ctrl+Esc, Alt+Esc and Meta+Esc leave a window, the inline Tools menu and the drawer open, and a plain Esc closes each.
test("an Esc with a modifier closes no window, Tools menu or drawer, and a plain Esc does", { timeout: PAGE_MS }, async function modifiedEscape(t) {
  const MODIFIED = ["Shift+Escape", "Control+Escape", "Alt+Escape", "Meta+Escape"];
  const tools = '[role="menu"][aria-label="Tools"]';
  await withLanding(t, { width: 1280 }, async (page) => {
    const side = (name) => page.locator(".window .shell__side button", { hasText: new RegExp(`^${name}$`) });
    await side("Settings").click();
    await frames(page);
    for (const key of MODIFIED) {
      await page.keyboard.press(key);
      await frames(page);
      assert.equal(await overlayCount(page), 1, `the Settings window after ${key}`);
    }
    await page.keyboard.press("Escape");
    await frames(page);
    assert.equal(await overlayCount(page), 0, "the Settings window after Esc");

    await side("Tools").click();
    await page.locator(tools).waitFor({ state: "visible" });
    await frames(page);
    for (const key of MODIFIED) {
      await page.keyboard.press(key);
      await frames(page);
      assert.equal(await page.locator(tools).count(), 1, `the Tools menu after ${key}`);
    }
    await page.keyboard.press("Escape");
    await frames(page);
    assert.equal(await page.locator(tools).count(), 0, "the Tools menu after Esc");
  });
  await withLanding(t, {}, async (page) => {
    await openDrawer(page);
    for (const key of MODIFIED) {
      await page.keyboard.press(key);
      await frames(page);
      assert.deepEqual(await drawerState(page), OPEN, `the drawer after ${key}`);
    }
    await page.keyboard.press("Escape");
    await frames(page);
    assert.deepEqual(await drawerState(page), CLOSED, "the drawer after Esc");
    assert.equal(await focused(page), "toggle", "the focus after Esc");
  });
});

// Key focus follows the surface the reader focused or clicked last in each tab, as the kit app's record does: on the
// split tab a click on the document draws it focused, names it in the status bar and leaves the find key to the browser
// (a document has no find); a click on the terminal takes key focus back and find opens the bar there. On the release
// tab a click on the agent's terminal gives it key focus and find opens its bar. Each tab keeps its own record, and a
// shell control holding the focus draws no surface focused and leaves the find key to the browser.
test("key focus and find follow the surface pressed last in each tab, and no surface holds them under a shell control", { timeout: PAGE_MS }, async function surfaceKeyFocus(t) {
  await withLanding(t, { width: 1280 }, async (page) => {
    const pane = (i) => page.locator(".window .shell__panes > .shell__pane").nth(i);
    const status = () => page.evaluate(() => document.querySelector(".window .shell__status").textContent.match(/main(\d+)/)?.[1] ?? null);
    const barIn = () => page.evaluate(() => {
      const b = document.querySelector(".window [role=search]");
      return b ? Array.from(document.querySelectorAll(".window .shell__panes > .shell__pane")).findIndex((p) => p.contains(b)) : -1;
    });
    // Whether the demo took the find key from the browser, heard on window after the demo's root.
    await page.evaluate(() => {
      window.addEventListener("keydown", (e) => { if (e.key.toLowerCase() === "f") window.__findTaken = e.defaultPrevented; });
    });
    const find = async () => {
      await page.evaluate(() => { window.__findTaken = null; });
      await page.keyboard.press(await findKey(page));
      await frames(page);
      return page.evaluate(() => window.__findTaken);
    };
    const press = async (i) => {
      const r = await pane(i).boundingBox();
      await page.mouse.click(r.x + 30, r.y + r.height - 20);
      await frames(page);
    };

    assert.deepEqual(await paneFocus(page), { ...SPLIT_KEYS, toggle: null }, "the split tab at load");
    assert.equal(await status(), "4", "the status bar at load");
    await press(1);
    assert.deepEqual(await paneFocus(page), { toggle: null, strip: RAISED, panes: ["terminal:unfocused", "bed:focused"] }, "the split tab after a click on the document");
    assert.equal(await status(), "5", "the status bar with the document focused");
    assert.equal(await find(), false, "the find key on the document was taken from the browser");
    assert.equal(await barIn(), -1, "the find key on the document opened a bar");
    await press(0);
    assert.deepEqual(await paneFocus(page), { toggle: null, strip: RAISED, panes: ["terminal:focused+cursor", "bed:unfocused"] }, "the split tab after a click on the terminal");
    assert.equal(await find(), true, "the find key on the terminal");
    assert.equal(await barIn(), 0, "the bar on the split tab's terminal");
    await page.keyboard.press("Escape");
    await frames(page);
    await press(1);

    await page.locator(".window [role=tab]", { hasText: "claude · release" }).click();
    await frames(page);
    assert.deepEqual(await paneFocus(page), { toggle: null, strip: RAISED, panes: ["terminal:unfocused", "terminal:focused+cursor"] }, "the release tab when picked");
    await press(0);
    assert.deepEqual(await paneFocus(page), { toggle: null, strip: RAISED, panes: ["terminal:focused+cursor", "terminal:unfocused"] }, "the release tab after a click on the agent's terminal");
    assert.equal(await status(), "1", "the status bar with the agent's terminal focused");
    assert.equal(await find(), true, "the find key on the agent's terminal");
    assert.equal(await barIn(), 0, "the bar on the agent's terminal");
    await page.keyboard.press("Escape");
    await frames(page);

    // The split tab kept its record: its document holds key focus again.
    await page.locator(".window [role=tab]", { hasText: "terminal + docs" }).click();
    await frames(page);
    assert.deepEqual(await paneFocus(page), { toggle: null, strip: RAISED, panes: ["terminal:unfocused", "bed:focused"] }, "the split tab picked again");

    // A shell control: no surface holds the keys and the find key is the browser's.
    await page.locator(".window .shell__side button", { hasText: /^Settings$/ }).focus();
    await frames(page);
    assert.deepEqual(await paneFocus(page), { toggle: null, strip: MANTLE, panes: ["terminal:unfocused", "bed:unfocused"] }, "the split tab with the focus on Settings");
    assert.equal(await find(), false, "the find key on a shell control was taken from the browser");
    assert.equal(await barIn(), -1, "the find key on a shell control opened a bar");
  });
});

// The page hides the agent's terminal at 1000px and below (app-shell.css), and the shell reads the same width
// (AppShell AGENT_HIDDEN): a hidden agent never holds key focus or the search bar. At 1001px the agent picked last keeps
// both; at 1000px the user's terminal holds key focus, takes the DOM focus and gets the bar the find key opens, and a
// bar left open on the agent closes.
test("the agent's terminal holds no key focus or search bar where the page hides it, at 1000px and below", { timeout: PAGE_MS }, async function agentHiddenFocus(t) {
  await withLanding(t, { width: 1440 }, async (page) => {
    const pane = (i) => page.locator(".window .shell__panes > .shell__pane").nth(i);
    const agentShown = () => pane(0).evaluate((el) => getComputedStyle(el).display !== "none");
    const status = () => page.evaluate(() => document.querySelector(".window .shell__status").textContent.match(/main(\d+)/)?.[1] ?? null);
    const bar = () => page.evaluate(() => {
      const b = document.querySelector(".window [role=search]");
      return b ? { in: Array.from(document.querySelectorAll(".window .shell__panes > .shell__pane")).findIndex((p) => p.contains(b)), shown: b.getClientRects().length > 0 } : null;
    });
    const resize = async (width) => {
      await page.setViewportSize({ width, height: 844 });
      await frames(page);
      await frames(page);
    };
    await page.locator(".window [role=tab]", { hasText: "claude · release" }).click();
    const r = await pane(0).boundingBox();
    await page.mouse.click(r.x + 30, r.y + r.height - 20);
    await frames(page);
    await page.keyboard.press(await findKey(page));
    await frames(page);
    assert.deepEqual(await bar(), { in: 0, shown: true }, "the bar on the agent's terminal at 1440px");

    await resize(1001);
    assert.equal(await agentShown(), true, "the agent's terminal at 1001px");
    assert.deepEqual(await bar(), { in: 0, shown: true }, "the bar on the agent's terminal at 1001px");
    await page.keyboard.press("Escape");
    await frames(page);
    assert.deepEqual(await paneFocus(page), { toggle: null, strip: RAISED, panes: ["terminal:focused+cursor", "terminal:unfocused"] }, "the release tab at 1001px");
    assert.equal(await status(), "1", "the status bar at 1001px");

    await page.keyboard.press(await findKey(page));
    await frames(page);
    await resize(1000);
    assert.equal(await agentShown(), false, "the agent's terminal at 1000px");
    assert.equal(await bar(), null, "the bar left open on the agent's terminal at 1000px");
    assert.deepEqual(await paneFocus(page), { toggle: null, strip: RAISED, panes: ["terminal:unfocused", "terminal:focused+cursor"] }, "the release tab at 1000px");
    assert.equal(await status(), "2", "the status bar at 1000px");
    assert.equal(await pane(1).evaluate((el) => document.activeElement === el), true, "the focus at 1000px");
    await page.keyboard.press(await findKey(page));
    await frames(page);
    assert.deepEqual(await bar(), { in: 1, shown: true }, "the bar the find key opens at 1000px");
  });
});

// A narrower page moves only a DOM focus that is in the agent's terminal. With the focus on the page body (a press on the
// text below the demo) when the page hides the agent, the focus stays there and the find key stays the browser's.
test("the focus on the page body stays there when the page hides the agent picked last", { timeout: PAGE_MS }, async function agentHiddenBody(t) {
  await withLanding(t, { width: 1440 }, async (page) => {
    await page.locator(".window [role=tab]", { hasText: "claude · release" }).click();
    const r = await page.locator(".window .shell__panes > .shell__pane").nth(0).boundingBox();
    await page.mouse.click(r.x + 30, r.y + r.height - 20);
    await frames(page);
    const body = () => page.evaluate(() => document.activeElement === document.body);
    await page.locator(".cta-band h2").click();
    await frames(page);
    assert.equal(await body(), true, "the focus after a press on the page text");
    await page.setViewportSize({ width: 900, height: 844 });
    await frames(page);
    await frames(page);
    assert.equal(await body(), true, "the focus at 900px");
    await page.evaluate(() => {
      window.__fTaken = null;
      window.addEventListener("keydown", (e) => { if (e.key === "f") window.__fTaken = e.defaultPrevented; });
    });
    await page.keyboard.press(await findKey(page));
    await frames(page);
    assert.equal(await page.evaluate(() => window.__fTaken), false, "the find key at 900px taken from the browser");
    assert.equal(await page.locator(".window [role=search]").count(), 0, "a bar the find key opened at 900px");
    assert.equal(await body(), true, "the focus after the find key at 900px");
  });
});

// A window gives the focus back where the keys were when it opened. The status bar chip keeps the focus where it is on
// a pointer press (data-keeps-focus), so the palette it opens hands the focus back to the surface that held it, and a
// chip the keyboard reached gets the focus back itself. A palette command that moved to another tab (New Terminal)
// gives the focus to that tab's surface that holds key focus, never to the opener left in the old tab, as the kit app.
test("a closed palette gives the focus back to the surface or the chip that held it, or to the new tab's surface", { timeout: PAGE_MS }, async function paletteFocusReturn(t) {
  await withLanding(t, { width: 1440 }, async (page) => {
    const pane = (i) => page.locator(".window .shell__panes > .shell__pane").nth(i);
    const chip = page.locator('.window .shell__status button[aria-label="Command palette"]');
    const focused = (loc) => loc.evaluate((el) => document.activeElement === el);
    const status = () => page.evaluate(() => document.querySelector(".window .shell__status").textContent.match(/main(\d+)/)?.[1] ?? null);
    const press = async (i) => {
      const r = await pane(i).boundingBox();
      await page.mouse.click(r.x + 30, r.y + r.height - 20);
      await frames(page);
    };
    const esc = async () => {
      await page.keyboard.press("Escape");
      await frames(page);
      assert.equal(await overlayCount(page), 0, "the palette after Esc");
    };

    // The split tab's document, then the chip pressed with the pointer.
    await press(1);
    await chip.click();
    await frames(page);
    assert.equal(await overlayCount(page), 1, "the palette the chip opened");
    await esc();
    assert.deepEqual(await paneFocus(page), { toggle: null, strip: RAISED, panes: ["terminal:unfocused", "bed:focused"] }, "the split tab after the chip's palette closed");
    assert.equal(await focused(pane(1)), true, "the focus after the chip's palette closed");

    // The chip reached by the keyboard holds the focus, and gets it back.
    await chip.focus();
    await page.keyboard.press("Enter");
    await frames(page);
    assert.equal(await overlayCount(page), 1, "the palette Enter on the chip opened");
    await esc();
    assert.equal(await focused(chip), true, "the focus after the palette the focused chip opened closed");
    assert.deepEqual(await paneFocus(page), { toggle: null, strip: MANTLE, panes: ["terminal:unfocused", "bed:unfocused"] }, "the split tab with the focus on the chip");

    // The release tab's agent: the palette closed in the same tab gives it the focus back.
    await page.locator(".window [role=tab]", { hasText: "claude · release" }).click();
    await press(0);
    await page.keyboard.press("Control+Shift+P");
    await frames(page);
    await esc();
    assert.equal(await focused(pane(0)), true, "the focus after the palette closed in the same tab");
    assert.equal(await status(), "1", "the status bar after the palette closed in the same tab");

    // New Terminal from the palette: the new tab's user terminal holds key focus and the DOM focus, and find opens there.
    await page.keyboard.press("Control+Shift+P");
    await frames(page);
    await page.getByPlaceholder(/^Type to search commands/).fill("New Terminal");
    await page.keyboard.press("Enter");
    await frames(page);
    await frames(page);
    assert.match(await page.locator('.window [role=tab][aria-selected="true"]').innerText(), /terminal \d+/, "the active tab after New Terminal");
    assert.deepEqual(await paneFocus(page), { toggle: null, strip: RAISED, panes: ["terminal:unfocused", "terminal:focused+cursor"] }, "the new tab");
    assert.equal(await focused(pane(1)), true, "the focus in the new tab");
    assert.equal(await status(), "2", "the status bar in the new tab");
    await page.keyboard.press(await findKey(page));
    await frames(page);
    assert.equal(await pane(1).locator("[role=search]").count(), 1, "the bar find opens in the new tab");
    assert.equal(await pane(0).locator("[role=search]").count(), 0, "a bar on the new tab's agent");
  });
});

// A palette the key opened from a link on the page around the demo gives the focus back to that link when its command
// moved the demo to a new tab (New Terminal): the link belongs to no tab, and the page stays where it was scrolled.
test("a palette opened from a page link gives the link the focus back after New Terminal", { timeout: PAGE_MS }, async function paletteOutsideReturn(t) {
  await withLanding(t, { width: 1440 }, async (page) => {
    const link = page.locator(".cta-band a").first();
    await link.focus();
    const y = await page.evaluate(() => window.scrollY);
    await page.keyboard.press("Control+Shift+P");
    await frames(page);
    assert.equal(await overlayCount(page), 1, "the palette the key opened from the link");
    await page.getByPlaceholder(/^Type to search commands/).fill("New Terminal");
    await page.keyboard.press("Enter");
    await frames(page);
    await frames(page);
    assert.equal(await overlayCount(page), 0, "the palette after New Terminal");
    assert.match(await page.locator('.window [role=tab][aria-selected="true"]').innerText(), /terminal \d+/, "the active tab after New Terminal");
    assert.equal(await link.evaluate((el) => document.activeElement === el), true, "the focus after New Terminal");
    assert.equal(await page.evaluate(() => window.scrollY), y, "the page scroll after New Terminal");
  });
});

// A left click on the tab strip's empty area gives the DOM focus to the surface that holds key focus, as the kit app's
// onPane, so the find key reaches it after the focus sat on a shell control. The find key reads the F by its place, as
// the kit app's bindingKey: the key whose code is KeyF opens the bar whatever character it types, a key on another place
// that types f does not, nor a physical F13, and a key with no code is read by its character.
test("a click on the tab strip's empty area gives the surface the focus, and the find key reads F by its place", { timeout: PAGE_MS }, async function stripFindPlace(t) {
  await withLanding(t, { width: 1440 }, async (page) => {
    const pane = (i) => page.locator(".window .shell__panes > .shell__pane").nth(i);
    const bars = () => page.locator(".window [role=search]").count();
    await page.locator(".window .shell__side button", { hasText: /^Settings$/ }).focus();
    await frames(page);
    assert.deepEqual(await paneFocus(page), { toggle: null, strip: MANTLE, panes: ["terminal:unfocused", "bed:unfocused"] }, "the split tab with the focus on Settings");
    const slot = await page.locator(".window [data-tab-strip-slot]").boundingBox();
    await page.mouse.click(slot.x + slot.width / 2, slot.y + slot.height / 2);
    await frames(page);
    assert.equal(await pane(0).evaluate((el) => document.activeElement === el), true, "the focus after a click on the strip's empty area");
    assert.deepEqual(await paneFocus(page), { toggle: null, strip: RAISED, panes: ["terminal:focused+cursor", "bed:unfocused"] }, "the split tab after a click on the strip's empty area");
    await page.keyboard.press(await findKey(page));
    await frames(page);
    assert.equal(await pane(0).locator("[role=search]").count(), 1, "the bar the find key opens after a click on the strip's empty area");
    await page.keyboard.press("Escape");
    await frames(page);
    assert.equal(await bars(), 0, "the bar after Esc");

    for (const [init, opens] of [[{ code: "KeyF", key: "u" }, 1], [{ code: "KeyU", key: "f" }, 0], [{ code: "F13", key: "f" }, 0], [{ code: "", key: "f" }, 1]]) {
      const what = `the find modifier with code ${init.code || "(none)"} key ${init.key}`;
      await pane(0).focus();
      const taken = await pane(0).evaluate((el, i) => {
        const mac = !!window.tastyPalette?.mac;
        return !el.dispatchEvent(new KeyboardEvent("keydown", { ...i, ctrlKey: !mac, metaKey: mac, bubbles: true, cancelable: true }));
      }, init);
      await frames(page);
      assert.equal(await bars(), opens, `the bar after ${what}`);
      assert.equal(taken, !!opens, `${what} taken from the browser`);
      if (opens) {
        await page.keyboard.press("Escape");
        await frames(page);
      }
    }
  });
});

// Where the palette was opened decides where New Terminal leaves the focus, read when the palette opened: from inside the
// demo (a surface or the search field the tab change takes away, the tab, a sidebar button) the new tab's user terminal
// takes the focus and the next Left stays in the new tab. With the focus on the page body the palette gives the demo no
// focus: Esc leaves it on the body and the find key stays the browser's.
test("New Terminal from a palette opened in the demo focuses the new tab's terminal, and one opened on the body leaves the body", { timeout: PAGE_MS }, async function paletteOpenerPlace(t) {
  await withLanding(t, { width: 1440 }, async (page) => {
    const pane = (i) => page.locator(".window .shell__panes > .shell__pane").nth(i);
    const selected = () => page.locator('.window [role=tab][aria-selected="true"]').innerText();
    const newTerminal = async (what) => {
      await page.keyboard.press("Control+Shift+P");
      await frames(page);
      assert.equal(await overlayCount(page), 1, `the palette opened from ${what}`);
      await page.getByPlaceholder(/^Type to search commands/).fill("New Terminal");
      await page.keyboard.press("Enter");
      await frames(page);
      await frames(page);
      const tab = await selected();
      assert.match(tab, /terminal \d+/, `the active tab after New Terminal from ${what}`);
      assert.equal(await pane(1).evaluate((el) => document.activeElement === el), true, `the focus after New Terminal from ${what}`);
      await page.keyboard.press("ArrowLeft");
      await frames(page);
      assert.equal(await selected(), tab, `the active tab after the first Left from ${what}`);
    };
    const back = () => page.locator(".window [role=tab]", { hasText: "terminal + docs" }).click();

    const r = await pane(1).boundingBox();
    await page.mouse.click(r.x + 30, r.y + r.height - 20);
    await frames(page);
    await newTerminal("the split tab's document");

    await back();
    const term = await pane(0).boundingBox();
    await page.mouse.click(term.x + 30, term.y + term.height - 20);
    await frames(page);
    await page.keyboard.press(await findKey(page));
    await frames(page);
    assert.equal(await page.evaluate(() => document.activeElement?.closest(".window [role=search]") !== null), true, "the focus in the search field");
    await newTerminal("the search field");

    await back();
    await page.locator(".window .shell").getByRole("tab", { selected: true }).focus();
    await newTerminal("the active tab");

    await back();
    await page.locator(".window .shell__side button", { hasText: /^Settings$/ }).focus();
    await newTerminal("the Settings button");

    // The page body.
    await page.locator(".cta-band h2").click();
    await frames(page);
    const body = () => page.evaluate(() => document.activeElement === document.body);
    assert.equal(await body(), true, "the focus after a press on the page text");
    await page.keyboard.press("Control+Shift+P");
    await frames(page);
    assert.equal(await overlayCount(page), 1, "the palette opened on the body");
    await page.keyboard.press("Escape");
    await frames(page);
    assert.equal(await overlayCount(page), 0, "the palette after Esc");
    assert.equal(await body(), true, "the focus after the palette opened on the body closed");
    await page.evaluate(() => {
      window.__fTaken = null;
      window.addEventListener("keydown", (e) => { if (e.key === "f") window.__fTaken = e.defaultPrevented; });
    });
    await page.keyboard.press(await findKey(page));
    await frames(page);
    assert.equal(await page.evaluate(() => window.__fTaken), false, "the find key after the palette closed taken from the browser");
  });
});
