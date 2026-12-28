// Browser tests for the Network window's response states (vendor/ui_kits/terminal/overlays/network_tabs.jsx): the current
// network without status data says No status data on the card, in the details, in the counts and in the Nodes tab, and only
// a failed configuration's map says it has no response states. Also the key focus and Esc of a detail opened from a count. They read the gallery's frames and drive its live window on
// Overlays > Windows and need the build (npm run build) and Chromium (playwright-core's, or CHROMIUM_PATH).
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { launchBrowser } from "./lib/browser-launch.mjs";
import { browserPath, dist, serve, urlFor } from "./lib/browser-test.mjs";
import { ID } from "../vendor/ui_kits/terminal/overlays/network_model.js";
import { nwt } from "../vendor/ui_kits/terminal/overlays/network_window_copy.js";

const PAGE_MS = 60000;
const LOAD_MS = 20000;
const LIMIT_MS = 5000;
const WINDOWS = "/design/gallery/overlays-windows/";
const UNKNOWN = nwt("reach_unknown"), NONE = nwt("reach_none");

// One page for the whole file: it is about 15 MB of HTML, and the tests that read frames change nothing in it.
let server = null, browser = null, page = null;
before(async () => {
  assert.ok(existsSync(join(dist, WINDOWS, "index.html")), `No built ${WINDOWS}index.html. Run npm run build first.`);
  server = await serve();
  browser = await launchBrowser({ executablePath: browserPath(), timeout: LOAD_MS });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-US" });
  page = await context.newPage();
  page.setDefaultTimeout(LOAD_MS);
  await page.goto(urlFor(server, WINDOWS), { waitUntil: "load", timeout: LOAD_MS });
}, { timeout: PAGE_MS });
after(async () => {
  if (browser) await browser.close().catch(() => {});
  if (server) { server.closeAllConnections(); server.close(); }
});

async function frame(name) {
  const view = page.locator(`[data-view="${name}"]`);
  await view.scrollIntoViewIfNeeded();
  const win = view.locator("[data-network-window]");
  await win.waitFor({ state: "attached" });
  return win;
}
const hubCard = (win) => win.locator(`[data-workflow-node="${ID.hub}"] button`);
const detail = (win) => win.locator("[data-graph-drawer]");
const count = (win, kind) => win.locator(`[data-network-count="${kind}"]`);

test("the current network without status data says so on the card, in the details and in the counts", { timeout: PAGE_MS }, async () => {
  for (const [name, unknown] of [["null", 4], ["undefined", 4], ["empty", 4], ["missing", 1], ["with-failed-attempt", 4]]) {
    const win = await frame(`network-no-status-${name}`);
    assert.ok((await hubCard(win).getAttribute("aria-label")).includes(UNKNOWN), `${name}: card`);
    const text = await detail(win).textContent();
    assert.ok(text.includes(UNKNOWN), `${name}: details`);
    assert.ok(!(await win.textContent()).includes(NONE), `${name}: nothing about a failed configuration's states`);
    assert.equal(await count(win, "unknown").textContent(), `${UNKNOWN} ${unknown}`, `${name}: count`);
  }
});

test("the Nodes tab without status data says so in the list and in the details", { timeout: PAGE_MS }, async () => {
  const win = await frame("network-nodes-no-status");
  const rows = await win.locator('[role="option"]').allTextContents();
  assert.equal(rows.filter((t) => t.includes(UNKNOWN)).length, 4);
  assert.ok((await win.locator("dl").textContent()).includes(UNKNOWN));
  assert.ok(!(await win.textContent()).includes(NONE));
});

test("a failed configuration's map says it has no response states, with status data or without", { timeout: PAGE_MS }, async () => {
  for (const name of ["network-failed-attempt", "network-failed-attempt-no-status"]) {
    const win = await frame(name);
    assert.ok((await detail(win).textContent()).includes(NONE), `${name}: details`);
    assert.ok(!(await win.textContent()).includes(UNKNOWN), `${name}: no status data is not said here`);
    assert.ok(!(await hubCard(win).getAttribute("aria-label")).includes(UNKNOWN), `${name}: card`);
  }
});

// The live window from its first state: the sample reset, status data given, nothing selected, the Configure tab.
async function liveWindow() {
  // the section is taller than the window, and its stage mounts only once it nears the viewport: go to its top
  await page.locator("#network-window").evaluate((el) => el.scrollIntoView({ block: "start" }));
  const live = page.locator("[data-network-live]");
  const win = live.locator("[data-network-window]");
  await win.waitFor({ state: "visible" });
  const press = (name) => live.getByRole("button", { name, exact: true }).click();
  const tab = (key) => win.locator("[data-network-header]").getByRole("button", { name: nwt(key), exact: true }).click();
  await press("Reset");
  await press("given");
  await tab("tab_configure");
  if (await detail(win).count()) await detail(win).getByRole("button", { name: nwt("close_details"), exact: true }).click();
  await detail(win).waitFor({ state: "detached", timeout: LIMIT_MS });
  return { live, win, press, tab };
}

test("the Nodes tab tells every kind of missing status data from a machine's own state", { timeout: PAGE_MS }, async () => {
  const { win, press, tab } = await liveWindow();
  await tab("tab_nodes");
  const rows = win.locator('[data-network-tab="nodes"] [role="option"]');
  const facts = win.locator('[data-network-tab="nodes"] dl');
  const given = await rows.allTextContents();
  const hub = given.findIndex((t) => t.includes("lab-hub"));
  assert.equal(given.length, 5);
  assert.ok(hub > 0 && !given.some((t) => t.includes(UNKNOWN)), "with status data every machine has its own state");
  await rows.nth(hub).click();
  for (const mode of ["null", "undefined", "{}", "no entry for the hub"]) {
    await press(mode);
    await rows.nth(hub).getByText(UNKNOWN).waitFor({ state: "visible", timeout: LIMIT_MS });
    const now = await rows.allTextContents();
    now.forEach((text, i) => {
      const unknown = mode === "no entry for the hub" ? i === hub : i > 0; // the first row is the master
      if (unknown) assert.ok(text.includes(UNKNOWN), `${mode}: ${text}`);
      else assert.equal(text, given[i], `${mode}: keeps its own state`);
    });
    assert.ok((await facts.textContent()).includes(UNKNOWN), `${mode}: details`);
    assert.ok(!(await win.textContent()).includes(NONE), `${mode}: nothing about a failed configuration's states`);
    await press("given");
    await rows.nth(hub).getByText(UNKNOWN).waitFor({ state: "detached", timeout: LIMIT_MS });
  }
});

const focusIn = (win, selector) => win.evaluate((el, s) => !!document.activeElement && el.contains(document.activeElement) && !!document.activeElement.closest(s), selector);
const countButton = (win, kind) => win.locator("button").filter({ has: page.locator(`[data-network-count="${kind}"]`) });

test("Esc on a count closes only the detail it opened, and the count keeps the key focus", { timeout: PAGE_MS }, async () => {
  const { win } = await liveWindow();
  const ok = countButton(win, "ok");
  await ok.focus();
  const shown = [];
  for (let i = 0; i < 2; i++) {
    await page.keyboard.press("Enter");
    await detail(win).waitFor({ state: "visible", timeout: LIMIT_MS });
    shown.push(await detail(win).getAttribute("aria-label"));
    assert.ok(await ok.evaluate((el) => el === document.activeElement), "the focus stays on the count");
  }
  assert.notEqual(shown[0], shown[1], "the next press goes to the next machine");
  await page.keyboard.press("Escape");
  await detail(win).waitFor({ state: "detached", timeout: LIMIT_MS });
  assert.equal(await win.count(), 1, "the window stays");
  assert.ok(await ok.evaluate((el) => el === document.activeElement), "the focus is still on the count");
});

test("in a narrow window a detail opened from a count takes the key focus and gives it to the card", { timeout: PAGE_MS }, async () => {
  const { win } = await liveWindow();
  await win.evaluate((el) => { el.dataset.width = el.style.width; el.style.width = "480px"; });
  try {
    await page.waitForFunction((el) => el.clientWidth < 560, await win.elementHandle());
    const silent = countButton(win, "silent");
    for (const again of [false, true]) {
      await silent.focus();
      await page.keyboard.press("Enter");
      await detail(win).waitFor({ state: "visible", timeout: LIMIT_MS });
      assert.ok(await focusIn(win, "[data-graph-drawer]"), "the detail has the focus");
      if (again) { // pressed once more while its detail covers the canvas
        await silent.focus();
        await page.keyboard.press("Enter");
        assert.ok(await focusIn(win, "[data-graph-drawer]"), "the detail has the focus again");
      }
      await page.keyboard.press("Escape");
      await detail(win).waitFor({ state: "detached", timeout: LIMIT_MS });
      assert.equal(await win.count(), 1, "the window stays");
      assert.ok(await focusIn(win, `[data-workflow-node="${ID.laptop}"]`), "the machine's card has the focus");
    }
  } finally {
    await win.evaluate((el) => { el.style.width = el.dataset.width; delete el.dataset.width; });
  }
});

test("turning to the failed map and back keeps the two apart", { timeout: PAGE_MS }, async () => {
  const { live, win, press } = await liveWindow();
  const says = async (yes, no) => {
    await detail(win).getByText(yes).waitFor({ state: "visible", timeout: LIMIT_MS });
    // the Configure tab alone: a tab shown before stays mounted, and the current network's rows on it say their own
    assert.equal(await win.locator('[data-network-tab="configure"]').getByText(no).count(), 0, `${no} beside ${yes}`);
  };
  await press("null");
  await live.getByText("Next configuration fails").click();
  await press(nwt("configure_button"));
  await press("Finish configuring now");
  await hubCard(win).click();
  await says(UNKNOWN, NONE);
  for (let i = 0; i < 2; i++) {
    await press(nwt("view_attempt"));
    await says(NONE, UNKNOWN);
    await press(nwt("back_to_current"));
    await says(UNKNOWN, NONE);
  }
});
