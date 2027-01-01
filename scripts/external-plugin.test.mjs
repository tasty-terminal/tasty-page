// The built gallery, served only on loopback. Each theme gets a fresh browser and a single gallery load for all four languages.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { launchBrowser } from "./lib/browser-launch.mjs";
import { browserPath, dist, serve, urlFor } from "./lib/browser-test.mjs";
import { hp, hpReused, HUB_PLUGINS_LANGS } from "../vendor/ui_kits/terminal/overlays/hub_plugins_copy.js";
import { pa } from "../vendor/ui_kits/terminal/overlays/plugin_auth_copy.js";
import { st } from "../vendor/ui_kits/terminal/overlays/setup_wizard_copy.js";

// Match HUB_WAIT_MS in hub_list.jsx. Advance one phase at a time so a slow browser cannot
// finish a read between checking its spinner and checking which actions are available.
const advance = (page) => page.clock.fastForward(700);
const WINDOWS = "/design/gallery/overlays-windows/";
const LIVE = "[data-external-live]";
const decision = (live) => live.locator("[data-external-last]").getAttribute("data-external-last");
const row = (live, key) => live.locator(`[data-hub-plugin="org.example.${key}"]`);
const field = (warning, key) => warning.locator(`[data-external-field="${key}"]`);
const focused = (control) => control.evaluate((el) => el === document.activeElement);

async function withPage(theme, run) {
  assert.ok(existsSync(join(dist, WINDOWS, "index.html")), "Build the gallery before running the browser tests.");
  const server = await serve();
  let browser;
  try {
    browser = await launchBrowser({ executablePath: browserPath(), timeout: 15000 });
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: "en-US" });
    const now = Date.now();
    await page.clock.install({ time: new Date(now) });
    await page.addInitScript((value) => localStorage.setItem("tasty-theme", value), theme);
    page.setDefaultTimeout(90000);
    // The gallery mounts the hash target even if loading fonts shift the stage out of view.
    await page.goto(urlFor(server, WINDOWS + "#plugins-hub-external"));
    const live = page.locator(LIVE);
    await live.waitFor();
    await page.clock.pauseAt(new Date(now + 300000));
    assert.equal(await live.evaluate((el) => el.closest("[data-theme]")?.dataset.theme ?? "mocha"), theme);
    await run(page, live);
  } finally {
    if (browser) await browser.close().catch(() => {});
    server.closeAllConnections();
    server.close();
  }
}

async function activate(button, keyboard) {
  if (keyboard) await button.press("Enter");
  else await button.click();
}

async function start(plugin, keyboard = false, lang = "en") {
  const button = plugin.locator("[data-external-install]");
  assert.equal(await button.textContent(), hp("external_install", lang));
  await activate(button, keyboard);
  assert.equal(await plugin.locator("[data-external-reading]").textContent(), hp("external_reading", lang));
  assert.equal(await plugin.locator("[data-external-continue]").count(), 0);
}

async function returned(plugin) {
  const button = plugin.locator("[data-external-install]");
  await button.waitFor();
  assert.ok(await focused(button), "focus returns to the original row");
  assert.equal(await plugin.locator("[data-external-warning]").count(), 0);
}

async function checkWarning(warning, key, lang) {
  const state = await warning.evaluate((el) => {
    const cancel = el.querySelector("[data-external-cancel]");
    return {
      focused: cancel === document.activeElement,
      cancel: cancel.textContent,
      go: el.querySelector("[data-external-continue]").textContent,
      copy: el.textContent,
      fields: Object.fromEntries([...el.querySelectorAll("[data-external-field]")].map((f) => [f.dataset.externalField, f.textContent])),
    };
  });
  assert.ok(state.focused);
  assert.equal(state.cancel, hpReused("button.cancel", lang));
  assert.equal(state.go, hp("external_continue", lang));
  for (const suffix of ["title", "risk", "verification", "approval"]) {
    assert.ok(state.copy.includes(hp("external_" + suffix, lang)), suffix);
  }
  assert.equal(state.fields.id, "org.example." + key);
  if (key === "notes") assert.equal(state.fields.publisher, "Example Tools");
  assert.equal(state.fields.version, "1.2.0");
  assert.equal(state.fields.host, key === "long" ? "downloads.workspace-tools.example" : "files.example");
}

for (const theme of ["mocha", "latte"]) {
  test(theme + " — Cancel, Escape and Continue by pointer and keyboard", { timeout: 600000 }, async (t) => {
    await withPage(theme, async (page, live) => {
      const find = live.locator("[data-hub-find]");
      assert.equal(await find.textContent(), hp("find"));
      await activate(find, theme === "mocha");
      await advance(page);
      if (theme === "mocha") {
        await t.test("retry, unavailable sources and parsed hosts", () => checkSources(page, live));
        await search(live, "");
        await advance(page);
        await t.test("narrow warning", () => checkNarrow(page, live));
        await page.setViewportSize({ width: 1440, height: 900 });
      } else {
        await t.test("interrupting a read and installing an official plugin", () => checkOfficial(page, live));
      }
      let last = "";
      for (const lang of HUB_PLUGINS_LANGS) {
        await t.test(lang, async () => {
          await live.locator(`[data-external-lang="${lang}"]`).press("Enter");
          assert.equal(await live.locator("[data-hub-search]").getAttribute("placeholder"), hp("search_placeholder", lang));
          const notes = row(live, "notes");
          await notes.waitFor();
          const text = await notes.textContent();
          assert.ok(text.includes(st("plugin_uncertified", lang)));
          assert.ok(!text.includes(st("plugin_certified", lang)));
          assert.ok(!text.includes("Tasty") && !text.includes("https:"));
          assert.equal(await notes.locator("[data-hub-lock]").count(), 0);
          for (const action of ["cancel", "escape", "continue"]) {
            for (const keyboard of [false, true]) {
              // Two different IDs let the second Continue prove that it too reached the callback.
              const key = keyboard ? "long" : "notes";
              const plugin = row(live, key);
              await start(plugin, keyboard, lang);
              await advance(page);
              const warning = plugin.locator("[data-external-warning]");
              await checkWarning(warning, key, lang);
              const cancel = warning.locator("[data-external-cancel]");
              const go = warning.locator("[data-external-continue]");
              assert.equal(await decision(live), last);
              if (action === "escape") await page.keyboard.press("Escape");
              else if (action === "cancel") await activate(cancel, keyboard);
              else {
                if (keyboard) {
                  await page.keyboard.press("Tab");
                  assert.ok(await focused(go));
                  await page.keyboard.press("Enter");
                } else await go.click();
                last = "continued:org.example." + key;
              }
              await returned(plugin);
              assert.equal(await decision(live), last);
              assert.ok(!(await plugin.textContent()).includes(hp("installed", lang)));
            }
          }
        });
      }
    });
  });
}

async function search(live, query) {
  const input = live.locator("[data-hub-search]");
  await input.fill(query);
  await input.press("Enter");
}

async function checkSources(page, live) {
  await search(live, "Example Tools");
  await advance(page);
  for (const key of ["retry", "offline"]) {
    const plugin = row(live, key);
    await start(plugin);
    await advance(page);
    const retry = plugin.locator("[data-external-retry]");
    await retry.waitFor();
    assert.ok(await focused(retry));
    assert.ok((await plugin.textContent()).includes(hp("external_read_failed", "en", hp("reason_unreachable"))));
    await retry.press("Enter");
    await plugin.locator("[data-external-reading]").waitFor();
    await advance(page);
    if (key === "retry") {
      await plugin.locator("[data-external-warning]").waitFor();
      assert.equal(await field(plugin, "id").textContent(), "org.example.retry");
    } else await retry.waitFor();
    await plugin.locator("[data-external-cancel]").click();
    await returned(plugin);
  }
  for (const [key, why] of [["missing", "missing"], ["http", "not-https"]]) {
    const plugin = row(live, key);
    await start(plugin);
    await advance(page);
    const notice = plugin.locator(`[data-external-unavailable="${why}"]`);
    assert.ok((await notice.textContent()).includes(hp(key === "missing" ? "external_missing" : "external_invalid")));
    assert.equal(await plugin.locator("[data-external-continue]").count(), 0);
    await notice.locator("[data-external-close]").press("Enter");
    await returned(plugin);
  }
  for (const [key, host] of [["userinfo", "other.example"], ["idn", "xn--bcher-kva.example"]]) {
    const plugin = row(live, key);
    await start(plugin);
    await advance(page);
    assert.equal(await field(plugin, "host").textContent(), host);
    assert.ok((await field(plugin, "url").textContent()).includes(host));
    await page.keyboard.press("Escape");
    await returned(plugin);
  }
  assert.equal(await decision(live), "");
}

async function checkOfficial(page, live) {
  const notes = row(live, "notes");
  const official = live.locator('[data-hub-plugin="com.tasty.claude"]');
  const install = official.locator("[data-hub-go]");
  await start(notes);
  assert.equal(await install.locator("[data-hub-lock]").count(), 1);
  assert.ok(await install.isEnabled());
  assert.ok(await live.locator("[data-hub-search]").isEditable());
  await page.keyboard.press("Escape");
  await returned(notes);
  // Wait past the original read deadline before starting another job.
  await advance(page);
  await returned(notes);
  await start(notes);
  await search(live, "Workspace notes");
  await advance(page);
  await notes.waitFor();
  assert.equal(await live.locator("[data-external-warning]").count(), 0);
  await start(notes);
  await live.locator('[data-plugins-tab="installed"]').click();
  await live.locator('[data-plugins-tab="hub"]').click();
  await advance(page);
  await notes.locator("[data-external-install]").waitFor();
  await search(live, "");
  await advance(page);
  await start(notes);
  await install.click();
  for (const [step, label] of [["downloading", hp("downloading")], ["waiting", pa("waiting")], ["installing", pa("installing")]]) {
    const active = live.locator(`[data-hub-step="${step}"]`);
    assert.ok((await active.textContent()).includes(label));
    assert.ok(await notes.locator("[data-external-install]").isDisabled());
    await advance(page);
  }
  await official.locator("[data-hub-uninstall]").waitFor();
  assert.ok((await official.textContent()).includes(hp("installed")));
  assert.equal(await live.locator("[data-external-warning]").count(), 0);
  assert.equal(await decision(live), "");
}

async function checkNarrow(page, live) {
  await page.setViewportSize({ width: 390, height: 900 });
  const plugin = row(live, "long");
  await start(plugin);
  await advance(page);
  const warning = plugin.locator("[data-external-warning]");
  await warning.waitFor();
  const fits = await warning.evaluate((box) => {
    const bounds = box.getBoundingClientRect();
    const host = box.querySelector('[data-external-field="host"]');
    const url = box.querySelector('[data-external-field="url"]');
    return bounds.width <= window.innerWidth && bounds.left >= 0 && bounds.right <= window.innerWidth
      && host.scrollHeight <= host.clientHeight && url.title === url.textContent
      && url.clientHeight <= 3 * parseFloat(getComputedStyle(url).lineHeight) + 1
      && [...box.querySelectorAll("*")].every((el) => {
        const rect = el.getBoundingClientRect();
        return rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1
          && rect.top >= bounds.top - 1 && rect.bottom <= bounds.bottom + 1;
      });
  });
  assert.ok(fits);
  await warning.locator("[data-external-cancel]").click();
  await returned(plugin);
}
