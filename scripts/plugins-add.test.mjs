// Browser tests for the plugins window (vendor/ui_kits/terminal/overlays/plugins_window.jsx): the Add plugin tab shows
// Cancel only while there is something to cancel, Cancel empties the tab and gives focus to the path field, the action
// bar keeps one height, and the header has its own close button only with no OS one. They drive the gallery's live
// window on Overlays > Windows and need the build (npm run build) and Chromium (playwright-core's, or CHROMIUM_PATH).
// The test for Cancel during an add uses the page clock to control when the add finishes.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { launchBrowser } from "./lib/browser-launch.mjs";
import { browserPath, dist, serve, urlFor } from "./lib/browser-test.mjs";

const PAGE_MS = 40000;
// The page is about 15 MB of HTML: it takes some 3 s to load on an idle machine and several more until a demo mounts.
const LOAD_MS = 20000;
const LIMIT_MS = 5000;
const ADD_MS = 900; // How long the kit's demo takes to add a plugin.
const START = new Date("2026-01-01T00:00:00Z");
const WINDOWS = "/design/gallery/overlays-windows/";
const LIVE = "[data-plugins-add-live]";

async function withPage(run) {
  assert.ok(existsSync(join(dist, WINDOWS, "index.html")), `No built ${WINDOWS}index.html. Run npm run build first.`);
  const server = await serve();
  let browser = null;
  try {
    browser = await launchBrowser({ executablePath: browserPath(), timeout: LIMIT_MS });
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-US" });
    const page = await context.newPage();
    page.setDefaultTimeout(LOAD_MS);
    await page.goto(urlFor(server, WINDOWS), { waitUntil: "load", timeout: LOAD_MS });
    await run(page);
  } finally {
    if (browser) await browser.close().catch(() => {});
    server.closeAllConnections();
    server.close();
  }
}

// The live window on its Add plugin tab. A stage mounts its demo once it nears the viewport.
async function openAdd(page) {
  await page.locator("#plugins-add-cancel").scrollIntoViewIfNeeded();
  const live = page.locator(LIVE);
  await live.waitFor({ state: "visible" });
  const bar = live.locator("[data-plugins-add-bar]");
  await bar.waitFor({ state: "visible" });
  return {
    bar,
    field: live.getByPlaceholder("~/dev/my-plugin"),
    verify: live.getByRole("button", { name: "Verify", exact: true }),
    cancel: bar.getByRole("button", { name: "Cancel", exact: true }),
    height: async () => (await bar.boundingBox()).height,
    // the tab is still Add plugin, its field empty and focused, and nothing is left to cancel
    emptied: async (how) => {
      await page.waitForFunction((sel) => !document.querySelector(`${sel} [data-plugins-add-bar] button`), LIVE, { timeout: LIMIT_MS });
      assert.equal(await page.evaluate((sel) => {
        const a = document.activeElement;
        return a.closest(sel) && a.tagName === "INPUT" ? `input:${a.value}` : a.tagName;
      }, LIVE), "input:", `${how}: the empty path field has focus`);
    },
  };
}

test("Cancel shows with the first character and leaves with what it cleared, and the bar keeps its height", { timeout: PAGE_MS }, async () => {
  await withPage(async (page) => {
    const add = await openAdd(page);
    assert.equal(await add.cancel.count(), 0, "a tab just opened has nothing to cancel");
    const empty = await add.height();
    await add.field.fill(" ");
    assert.equal(await add.cancel.count(), 1, "a space counts");
    assert.equal(await add.height(), empty, "the bar does not grow for Cancel");
    await add.cancel.click();
    await add.emptied("a press");
    await add.field.fill("~/dev/x");
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("Delete");
    assert.equal(await add.cancel.count(), 0, "a path deleted by hand leaves nothing to cancel");
    assert.equal(await add.height(), empty, "the empty bar is back at its height");
  });
});

test("an unverified verdict focuses Cancel, and Enter and Esc both empty the tab", { timeout: PAGE_MS }, async () => {
  await withPage(async (page) => {
    const add = await openAdd(page);
    for (const key of ["Enter", "Escape"]) {
      await add.field.fill("~/dev/tasty-logwatch");
      const pathOnly = await add.height();
      await add.verify.click();
      await page.waitForFunction((sel) => document.activeElement?.closest(sel)?.textContent.startsWith("Cancel"), `${LIVE} [data-plugins-add-bar] button`, { timeout: LIMIT_MS });
      assert.equal(await add.height(), pathOnly, "the bar keeps its height with both buttons");
      await page.keyboard.press(key);
      await add.emptied(key);
    }
  });
});

// Pause the page clock before confirmation so the add cannot finish while we clear the path and check Cancel.
test("while an add runs Cancel stays, disabled, even with the path deleted", { timeout: PAGE_MS }, async () => {
  await withPage(async (page) => {
    const add = await openAdd(page);
    await add.field.fill("~/dev/tasty-logwatch");
    await add.verify.click();
    await page.clock.install({ time: START });
    await page.clock.pauseAt(new Date(START.getTime() + 60 * 60 * 1000));
    await add.bar.getByRole("button", { name: "Trust key & add anyway" }).click();
    await add.field.fill("");
    assert.equal(await add.field.inputValue(), "");
    assert.equal(await add.bar.getByRole("status", { name: "Adding", exact: true }).count(), 1);
    const busy = await add.bar.evaluate((el) => ({ text: el.textContent, off: el.querySelector("button")?.disabled }));
    assert.deepEqual(busy, { text: "Adding…Cancel", off: true });
    assert.equal(await add.cancel.count(), 1);
    assert.ok(await add.cancel.isDisabled());

    await page.clock.runFor(ADD_MS);
    await add.bar.waitFor({ state: "detached", timeout: LIMIT_MS });
    assert.ok(await page.locator(LIVE).getByPlaceholder("Filter installed…").isVisible());
  });
});

test("the header has its own close button only with no OS one, and what ends it stands 16 from the window's edge", { timeout: PAGE_MS }, async () => {
  await withPage(async (page) => {
    for (const [group, closes] of [["os", 0], ["own", 1]]) {
      for (const tab of ["installed", "attention", "add"]) {
        const view = page.locator(`[data-view="plugins-header-${group}-close-${tab}"]`);
        await view.scrollIntoViewIfNeeded();
        await view.locator("[data-plugins-window]").waitFor({ state: "attached" });
        const at = await view.locator("[data-plugins-window]").evaluate((win) => {
          const right = win.getBoundingClientRect().right;
          const gap = (el) => el && right - el.getBoundingClientRect().right;
          const close = win.querySelector('[aria-label="Close"]');
          const filter = win.querySelector('input[placeholder^="Filter"]')?.closest(".tasty-input");
          return { closes: win.querySelectorAll('[aria-label="Close"]').length, close: gap(close), filter: gap(filter) };
        });
        assert.equal(at.closes, closes, `${group} · ${tab}: close buttons`);
        if (closes) assert.equal(at.close, 16, `${group} · ${tab}: the button's right gap`);
        else if (tab === "installed") assert.equal(at.filter, 16, "the filter's right gap with no button");
      }
    }
  });
});
