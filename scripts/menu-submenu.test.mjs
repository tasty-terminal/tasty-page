// Browser tests for the menu body the Tools menu and the fallback context menu share (vendor/ui_kits/terminal/overlays/
// menu_body.jsx): the submenu opens on hover and on a click, the mark follows the pointer and the keys, the keys wrap
// and go in and out of a submenu, the first Esc folds it alone, and both boxes stay inside the room. They drive the
// gallery's live menus on Overlays > Popups and need the build (npm run build) and Chromium (playwright-core's, or
// CHROMIUM_PATH).
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { launchBrowser } from "./lib/browser-launch.mjs";
import { browserPath, dist, serve, urlFor } from "./lib/browser-test.mjs";

const PAGE_MS = 17000;
const LIMIT_MS = 5000;
const POPUPS = "/design/gallery/overlays-popups/";
const BODY = "[data-menu-body-live]";
const TOOLS = "[data-tools-live]";
const SIDE = "[data-sidebar-menu-live]";

async function withPage(run) {
  assert.ok(existsSync(join(dist, POPUPS, "index.html")), `No built ${POPUPS}index.html. Run npm run build first.`);
  const server = await serve();
  let browser = null;
  try {
    browser = await launchBrowser({ executablePath: browserPath(), timeout: LIMIT_MS });
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-US" });
    const page = await context.newPage();
    page.setDefaultTimeout(LIMIT_MS);
    await page.goto(urlFor(server, POPUPS), { waitUntil: "load", timeout: LIMIT_MS });
    await run(page);
  } finally {
    if (browser) await browser.close().catch(() => {});
    server.closeAllConnections();
    server.close();
  }
}

// The menu under root: its boxes, first to innermost, the marked rows, the rows drawn as the parent of an open submenu,
// and the row that holds key focus.
const menuState = (page, root) => page.evaluate((sel) => {
  const el = document.querySelector(sel);
  const text = (r) => r.textContent.trim();
  return {
    boxes: Array.from(el.querySelectorAll('[role="menu"]')).map((m) => m.getAttribute("aria-label")),
    marked: Array.from(el.querySelectorAll(".tasty-menuitem--active")).map(text),
    open: Array.from(el.querySelectorAll(".tasty-menuitem--open")).map(text),
    focused: document.activeElement?.getAttribute("role") === "menuitem" ? text(document.activeElement) : null,
  };
}, root);
const rowIn = (page, root, label) => page.locator(`${root} [role="menuitem"]`, { hasText: new RegExp(`^${label}$`) });
const centre = async (loc) => { const b = await loc.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, box: b }; };
const move = async (page, loc) => { const c = await centre(loc); await page.mouse.move(c.x, c.y, { steps: 4 }); return c; };
const child = (page, label) => page.locator(`${BODY} [role="menu"][aria-label="${label}"]`);

// Opens the live context menu at (dx, dy) in its window.
async function openBody(page, dx = 24, dy = 24) {
  // A stage mounts its demo once it nears the viewport.
  await page.locator("#menu-body-submenu").scrollIntoViewIfNeeded();
  const win = page.locator(`${BODY} [data-fallback-window]`);
  await win.waitFor({ state: "visible" });
  await win.scrollIntoViewIfNeeded();
  const b = await win.boundingBox();
  await page.mouse.click(b.x + dx, b.y + dy, { button: "right" });
  await page.locator(`${BODY} [data-menu-level="0"]`).waitFor({ state: "visible" });
  return b;
}
// A slower motion-ui-med, so a step that must come before the delay ends does, on a busy machine too. HOLD outlasts it.
const DELAY = 600, HOLD = 900;
const slowDown = (page) => page.evaluate((ms) => document.documentElement.style.setProperty("--tasty-motion-ui-med", `${ms}ms`), DELAY);
// The live sidebar's menu on its local workspace row "api".
async function openSide(page) {
  await page.locator("#sidebar-context-menu-target-resolves-under-the-cursor").scrollIntoViewIfNeeded();
  const row = page.locator(`${SIDE} [data-sidebar-side]`).getByText("api", { exact: true });
  await row.waitFor({ state: "visible" });
  await row.scrollIntoViewIfNeeded();
  await row.click({ button: "right" });
  await page.locator(`${SIDE} [data-menu-level="0"]`).waitFor({ state: "visible" });
}
const inside = (box, win, gap) => box.x >= win.x + gap && box.y >= win.y + gap
  && box.x + box.width <= win.x + win.width - gap && box.y + box.height <= win.y + win.height - gap;

test("the pointer marks rows and opens the submenu, and a move toward it keeps it open", { timeout: PAGE_MS }, async () => {
  await withPage(async (page) => {
    await openBody(page);
    assert.deepEqual((await menuState(page, BODY)).marked, [], "a row marked under a still pointer");
    await move(page, rowIn(page, BODY, "Rename"));
    assert.deepEqual((await menuState(page, BODY)).marked, ["Rename"]);
    const parent = await move(page, rowIn(page, BODY, "Move to category"));
    const sub = child(page, "Move to category");
    await sub.waitFor({ state: "visible" });
    assert.deepEqual(await menuState(page, BODY), { boxes: [null, "Move to category"], marked: ["Move to category"], open: ["Move to category"], focused: "Move to category" });

    // The submenu's first row is level with the parent row, and the boxes overlap by their one border.
    const first = (await centre(rowIn(page, BODY, "Workspaces"))).box;
    const root = await page.locator(`${BODY} [data-menu-level="0"]`).boundingBox();
    const box = await sub.boundingBox();
    assert.ok(Math.abs(first.y - parent.box.y) < 0.5, `first row at ${first.y}, parent at ${parent.box.y}`);
    assert.ok(Math.abs(root.x + root.width - box.x - 1) < 0.5, "the boxes do not overlap by one border");

    // Down and right across New category toward Servers: the submenu stays and the row passed over is not marked.
    const to = await centre(rowIn(page, BODY, "Servers"));
    const from = { x: parent.box.x + parent.box.width - 30, y: parent.box.y + parent.box.height - 2 };
    await page.mouse.move(from.x, from.y);
    await page.mouse.move(to.x, to.y, { steps: 12 });
    assert.deepEqual(await menuState(page, BODY), { boxes: [null, "Move to category"], marked: ["Servers"], open: ["Move to category"], focused: "Servers" });

    // Back to the parent, then straight up: no move toward the submenu, so it folds at once.
    await move(page, rowIn(page, BODY, "Move to category"));
    assert.deepEqual((await menuState(page, BODY)).marked, ["Move to category"]);
    await page.mouse.move(parent.x, parent.y);
    await move(page, rowIn(page, BODY, "Move Up"));
    assert.deepEqual(await menuState(page, BODY), { boxes: [null], marked: ["Move Up"], open: [], focused: "Move Up" });
  });
});

test("a click opens the submenu at once, a press in it is inside, and a row in it runs and closes the menu", { timeout: PAGE_MS }, async () => {
  await withPage(async (page) => {
    await openBody(page);
    await rowIn(page, BODY, "Move to category").click();
    await rowIn(page, BODY, "Move to category").click();
    assert.deepEqual((await menuState(page, BODY)).boxes, [null, "Move to category"]);
    const box = await child(page, "Move to category").boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + 2); // the ring above the first row
    assert.equal((await menuState(page, BODY)).boxes.length, 2, "a press on the submenu's ring closed the menu");
    await rowIn(page, BODY, "Services").click();
    assert.deepEqual((await menuState(page, BODY)).boxes, []);
    assert.match(await page.locator(BODY).textContent(), /last: Services/);

    const win = await openBody(page);
    await rowIn(page, BODY, "Move to category").click();
    await page.mouse.click(win.x + win.width - 12, win.y + win.height - 12);
    assert.deepEqual((await menuState(page, BODY)).boxes, [], "a press outside left a box open");
  });
});

test("the keys wrap, go into and out of the submenu, and the first Esc folds it alone", { timeout: PAGE_MS }, async () => {
  await withPage(async (page) => {
    await openBody(page);
    const press = async (key) => { await page.keyboard.press(key); return menuState(page, BODY); };
    assert.deepEqual((await press("ArrowUp")).marked, ["Close Workspace"]);
    assert.deepEqual((await press("ArrowDown")).marked, ["Rename"], "Down at the last row");
    assert.deepEqual((await press("Shift+Tab")).marked, ["Close Workspace"], "Shift+Tab at the first row");
    assert.deepEqual((await press("Tab")).marked, ["Rename"]);
    for (let i = 0; i < 3; i++) await press("ArrowDown");
    assert.deepEqual(await press("ArrowRight"), { boxes: [null, "Move to category"], marked: ["Workspaces"], open: ["Move to category"], focused: "Workspaces" });
    assert.deepEqual((await press("ArrowUp")).marked, ["Servers"], "Up at the submenu's first row");
    assert.deepEqual(await press("ArrowLeft"), { boxes: [null], marked: ["Move to category"], open: [], focused: "Move to category" });
    assert.deepEqual((await press("Enter")).marked, ["Workspaces"]);
    assert.deepEqual(await press("Escape"), { boxes: [null], marked: ["Move to category"], open: [], focused: "Move to category" });
    assert.deepEqual((await press("Escape")).boxes, []);
  });
});

test("near the window's corner the submenu opens on the left and both boxes keep the edge margin", { timeout: PAGE_MS }, async () => {
  await withPage(async (page) => {
    const win = await openBody(page, 505, 285);
    await rowIn(page, BODY, "Move to category").click();
    const root = await page.locator(`${BODY} [data-menu-level="0"]`).boundingBox();
    const sub = await child(page, "Move to category").boundingBox();
    assert.ok(sub.x + sub.width <= root.x + 1.5, "the submenu is not on the left");
    for (const [what, b] of [["menu", root], ["submenu", sub]]) assert.ok(inside(b, win, 8), `the ${what} leaves the window's margin: ${JSON.stringify(b)}`);
  });
});

test("the Tools menu answers the same way and keeps its two display window rows in the submenu", { timeout: PAGE_MS }, async () => {
  await withPage(async (page) => {
    const button = page.locator(`${TOOLS} button`, { hasText: /^Tools$/ });
    await button.waitFor({ state: "visible" });
    await button.scrollIntoViewIfNeeded();
    await button.click();
    await page.waitForFunction(() => document.activeElement?.getAttribute("aria-label") === "Tools");
    const press = async (key) => { await page.keyboard.press(key); return menuState(page, TOOLS); };
    const rows = await page.locator(`${TOOLS} [data-menu-level="0"] [role="menuitem"]`).allTextContents();
    assert.deepEqual(rows, ["Command palette…", "Display windows", "Listening ports…", "Remote connections…", "Network…", "Presets", "Setup…", "Tutorial…",
      "Workflows", "Open child graph", "Open File…", "Screenshot queue…", "Clipboard Viewer", "Git"]);
    assert.deepEqual((await press("ArrowUp")).marked, ["Git"]);
    assert.deepEqual((await press("ArrowDown")).marked, ["Command palette…"], "Down at the last row");
    await press("ArrowDown");
    assert.deepEqual(await press("Enter"), { boxes: ["Tools", "Display windows"], marked: ["New display window"], open: ["Display windows"], focused: "New display window" });
    assert.deepEqual((await press("ArrowDown")).marked, ["Display windows…"]);
    assert.deepEqual(await press("Escape"), { boxes: ["Tools"], marked: ["Display windows"], open: [], focused: "Display windows" });
    await move(page, rowIn(page, TOOLS, "Listening ports…"));
    assert.deepEqual((await menuState(page, TOOLS)).marked, ["Listening ports…"], "the mark did not follow the pointer");
    assert.deepEqual((await press("Escape")).boxes, []);
  });
});

test("a submenu waiting to open does not open once the pointer has left the parent row", { timeout: PAGE_MS }, async () => {
  await withPage(async (page) => {
    const win = await openBody(page);
    await slowDown(page);
    const parent = rowIn(page, BODY, "Move to category");
    const root = await page.locator(`${BODY} [data-menu-level="0"]`).boundingBox();
    const at = (await centre(parent)).box;
    for (const [where, x, y] of [
      ["the separator under the row", at.x + at.width / 2, at.y + at.height + 4],
      ["the menu's padding", root.x + 2, at.y + at.height / 2],
      ["outside the menu", win.x + win.width - 20, win.y + win.height - 20],
    ]) {
      await move(page, parent);
      await page.mouse.move(x, y);
      await page.waitForTimeout(HOLD);
      assert.equal((await menuState(page, BODY)).boxes.length, 1, `opened with the pointer on ${where}`);
    }
    await move(page, parent);
    await child(page, "Move to category").waitFor({ state: "visible" });
  });
});

// The live context menu in a window too low for it, so its rows scroll, with the pointer on the parent row.
async function openLow(page) {
  await page.locator("#menu-body-submenu").scrollIntoViewIfNeeded();
  const win = page.locator(`${BODY} [data-fallback-window]`);
  await win.waitFor({ state: "visible" });
  await win.evaluate((el) => { el.style.height = "176px"; });
  await openBody(page);
  const list = page.locator(`${BODY} [data-menu-level="0"] > .tasty-scroll`);
  assert.ok(await list.evaluate((el) => el.scrollHeight - el.clientHeight) > 30, "the menu is not cut to the window");
  return { list, parent: rowIn(page, BODY, "Move to category") };
}
// Turns the wheel over the list and waits for its scroll to end at top.
async function wheel(page, list, dy, top) {
  await page.mouse.wheel(0, dy);
  await page.waitForFunction(([sel, t]) => Math.abs(document.querySelector(sel).scrollTop - t) < 1,
    [`${BODY} [data-menu-level="0"] > .tasty-scroll`, top ?? await list.evaluate((el) => el.scrollHeight - el.clientHeight)]);
}

test("scrolling the list ends the wait to open, and a move on the parent row starts it again", { timeout: PAGE_MS }, async () => {
  await withPage(async (page) => {
    const { list, parent } = await openLow(page);
    await slowDown(page);
    // The whole range: the parent row leaves the pointer, which stays where it is.
    const at = await move(page, parent);
    await wheel(page, list, 400);
    const left = (await centre(parent)).box;
    assert.ok(at.y > left.y + left.height, "the parent row is still under the pointer");
    await page.waitForTimeout(HOLD);
    assert.deepEqual((await menuState(page, BODY)).boxes, [null], "opened after the parent row left the pointer");

    // A few px: the parent row stays under the pointer. The wait ends too, and the next move on the row starts it.
    await wheel(page, list, -400, 0);
    await move(page, rowIn(page, BODY, "Move Down"));
    const on = (await centre(parent)).box;
    await page.mouse.move(on.x + on.width / 2, on.y + on.height / 2);
    await wheel(page, list, 6, 6);
    await page.waitForTimeout(HOLD);
    assert.deepEqual((await menuState(page, BODY)), { boxes: [null], marked: ["Move to category"], open: [], focused: "Move to category" }, "opened after a scroll with no move");
    await page.mouse.move(on.x + on.width / 2 + 2, on.y + on.height / 2);
    assert.equal((await menuState(page, BODY)).boxes.length, 1, "opened with no new wait");
    await child(page, "Move to category").waitFor({ state: "visible" });
  });
});

test("scrolling the list ends the wait of a move toward the submenu too", { timeout: PAGE_MS }, async () => {
  await withPage(async (page) => {
    const { list, parent } = await openLow(page);
    const from = await move(page, parent);
    await child(page, "Move to category").waitFor({ state: "visible" });
    await slowDown(page);
    const over = (await centre(rowIn(page, BODY, "New category"))).box;
    await page.mouse.move(from.box.x + from.box.width - 4, over.y + 6);
    assert.equal((await menuState(page, BODY)).boxes.length, 2, "the move does not head for the submenu");
    await wheel(page, list, 6, 6);
    const folded = { boxes: [null], marked: ["Move to category"], open: [], focused: "Move to category" };
    assert.deepEqual(await menuState(page, BODY), folded, "the scroll did not fold the submenu");
    await page.waitForTimeout(HOLD);
    assert.deepEqual(await menuState(page, BODY), folded, "the row passed over took the mark after the scroll");
  });
});

test("a disabled row ends the wait to open too", { timeout: PAGE_MS }, async () => {
  await withPage(async (page) => {
    await openSide(page);
    await slowDown(page);
    await move(page, rowIn(page, SIDE, "Move to category"));
    const off = await centre(rowIn(page, SIDE, "Force detach"));
    await page.mouse.move(off.x, off.y); // in one step, so no other row is marked on the way
    await page.waitForTimeout(HOLD);
    assert.equal((await menuState(page, SIDE)).boxes.length, 1);
  });
});

test("the first move off the parent row keeps the submenu when it heads there", { timeout: PAGE_MS }, async () => {
  await withPage(async (page) => {
    for (const how of ["hover", "click"]) {
      await openBody(page);
      const parent = rowIn(page, BODY, "Move to category");
      const from = await move(page, parent);
      if (how === "click") await parent.click();
      await child(page, "Move to category").waitFor({ state: "visible" });
      await slowDown(page);
      // One step onto New category, inside the triangle from the parent row's centre, and one into the submenu.
      const over = (await centre(rowIn(page, BODY, "New category"))).box;
      await page.mouse.move(from.box.x + from.box.width - 4, over.y + 6);
      assert.deepEqual(await menuState(page, BODY), { boxes: [null, "Move to category"], marked: ["Move to category"], open: ["Move to category"], focused: "Move to category" }, how);
      await move(page, rowIn(page, BODY, "Servers"));
      assert.deepEqual((await menuState(page, BODY)).marked, ["Servers"], how);
      await page.keyboard.press("Escape");
      await page.keyboard.press("Escape");
      await page.evaluate(() => document.documentElement.style.removeProperty("--tasty-motion-ui-med"));
    }
  });
});

test("a move toward the submenu that passes outside the parent's box keeps it open", { timeout: PAGE_MS }, async () => {
  await withPage(async (page) => {
    await openBody(page);
    const from = await move(page, rowIn(page, BODY, "Move to category"));
    await child(page, "Move to category").waitFor({ state: "visible" });
    await page.mouse.move(from.x + 1, from.y); // on the parent row, with the submenu open
    await slowDown(page);
    const root = await page.locator(`${BODY} [data-menu-level="0"]`).boundingBox();
    const over = (await centre(rowIn(page, BODY, "New category"))).box;
    await page.mouse.move(from.box.x + from.box.width - 4, over.y + 6);
    await page.mouse.move(root.x + root.width + 20, root.y + root.height + 12);
    await page.waitForTimeout(HOLD);
    assert.deepEqual((await menuState(page, BODY)).boxes, [null, "Move to category"]);
    // Resting on the row passed over, inside the box, still marks it and folds the submenu.
    await move(page, rowIn(page, BODY, "Move to category"));
    await page.mouse.move(from.box.x + from.box.width - 4, over.y + 6);
    await page.waitForFunction((sel) => document.querySelectorAll(`${sel} [role="menu"]`).length === 1, BODY, { timeout: LIMIT_MS });
    assert.deepEqual((await menuState(page, BODY)).marked, ["New category"]);
  });
});

test("an Esc held down folds one submenu and the menu closes only on the next press", { timeout: PAGE_MS }, async () => {
  await withPage(async (page) => {
    const held = async (sel, parent) => {
      await page.keyboard.down("Escape");
      for (let i = 0; i < 3; i++) await page.keyboard.down("Escape"); // a key already down repeats
      await page.keyboard.up("Escape");
      const { boxes, marked } = await menuState(page, sel);
      assert.deepEqual([boxes.length, marked], [1, [parent]], `${sel}: after the held Esc`);
      await page.keyboard.press("Escape");
      assert.deepEqual((await menuState(page, sel)).boxes, [], `${sel}: after the next Esc`);
    };
    await openBody(page);
    await rowIn(page, BODY, "Move to category").click();
    await held(BODY, "Move to category");
    // openBody may scroll past the Tools demo before the page is live, and then it mounts only once it is near again.
    await page.locator("#tools-menu-anchored-no-scrim .spec-demo").scrollIntoViewIfNeeded();
    const button = page.locator(`${TOOLS} button`, { hasText: /^Tools$/ });
    await button.scrollIntoViewIfNeeded();
    await button.click();
    await rowIn(page, TOOLS, "Display windows").click();
    await held(TOOLS, "Display windows");
  });
});

test("the sidebar's context menu takes the keys from the first one and leaves the focus where it was", { timeout: PAGE_MS }, async () => {
  await withPage(async (page) => {
    await page.locator("#sidebar-context-menu-target-resolves-under-the-cursor").scrollIntoViewIfNeeded();
    const settings = page.locator(`${SIDE} button`, { hasText: /^Settings$/ });
    await settings.waitFor({ state: "visible" });
    await openSide(page);
    await settings.evaluate((b) => b.focus());
    // Every key the menu answers ends there: a host's own key handlers, on the way up, see none of them.
    await page.evaluate(() => { window.__passed = []; window.addEventListener("keydown", (e) => window.__passed.push(e.key)); });
    const press = async (key) => {
      await page.keyboard.press(key);
      const { marked, open, boxes } = await menuState(page, SIDE);
      return { marked, open, boxes: boxes.length, focus: await settings.evaluate((b) => b === document.activeElement) };
    };
    assert.deepEqual(await press("ArrowDown"), { marked: ["Move to category"], open: [], boxes: 1, focus: true });
    assert.deepEqual(await press("Tab"), { marked: ["New category"], open: [], boxes: 1, focus: true });
    assert.deepEqual(await press("ArrowUp"), { marked: ["Move to category"], open: [], boxes: 1, focus: true });
    assert.deepEqual(await press("ArrowRight"), { marked: ["Workspaces"], open: ["Move to category"], boxes: 2, focus: true });
    assert.deepEqual(await press("ArrowDown"), { marked: ["Archived"], open: ["Move to category"], boxes: 2, focus: true });
    assert.deepEqual(await press("ArrowLeft"), { marked: ["Move to category"], open: [], boxes: 1, focus: true });
    assert.deepEqual(await press("Enter"), { marked: ["Workspaces"], open: ["Move to category"], boxes: 2, focus: true });
    assert.deepEqual(await page.evaluate(() => window.__passed), []);
    assert.deepEqual(await press("Enter"), { marked: [], open: [], boxes: 0, focus: true });
  });
});
