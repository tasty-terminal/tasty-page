// Drive the same gallery window in both site themes. Only the built site can answer browser requests.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { launchBrowser } from "./lib/browser-launch.mjs";
import { browserPath, serve, urlFor } from "./lib/browser-test.mjs";
import { HUB_SKILLS_LANGS, hk } from "../vendor/ui_kits/terminal/overlays/hub_skills_copy.js";

let server, browser;
before(async () => {
  server = await serve();
  browser = await launchBrowser({ executablePath: browserPath() });
});
after(async () => {
  await browser?.close();
  server?.closeAllConnections();
  server?.close();
});

// The gallery mounts the contents of a stage near the viewport. Other stages can grow
// while this one is pending, so keep the target in view until it has mounted.
async function mountStage(page, stage) {
  await page.waitForFunction((el) => {
    if (!el.hasAttribute("data-stage-pending")) return true;
    el.scrollIntoView({ block: "center", behavior: "instant" });
    return false;
  }, await stage.elementHandle(), { timeout: 60000 });
}

async function gallery(t, theme) {
  const url = urlFor(server, "/design/gallery/overlays-windows/");
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: false });
  const errors = [];
  const origin = new URL(url).origin;
  t.after(async () => {
    await context.close();
    assert.deepEqual(errors, []);
  });
  await context.route("**/*", (route) => {
    const request = route.request().url();
    if (request.startsWith(origin + "/")) return route.continue();
    // The site includes analytics in every build. Block it too, but only report unexpected requests.
    if (request !== "https://static.cloudflareinsights.com/beacon.min.js") errors.push(request);
    return route.abort();
  });
  await context.addInitScript((name) => localStorage.setItem("tasty-theme", name), theme);
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("popup", () => errors.push("unexpected browser window"));
  page.on("download", () => errors.push("unexpected download"));
  page.setDefaultTimeout(60000);
  await page.goto(url);
  assert.equal(await page.locator("html").getAttribute("data-theme") ?? "mocha", theme);
  await page.locator("[data-gallery-page] astro-island[ssr]").waitFor({ state: "detached" });
  // Other windows mount large stages as we scroll. Keep them out of this test's tab order and
  // layout so a late mount above the demo cannot move a button out from under the pointer.
  await page.addStyleTag({ content: "[data-gallery-page] .g-section:not(#skillswindow) { display: none }" });
  await mountStage(page, page.locator("#skills-hub-window .spec-demo .stage"));
  await page.locator(":light([data-hub-skills-live])").waitFor();
  await page.evaluate(() => document.fonts.ready.then(() => true));
  page.setDefaultTimeout(30000);
  return page;
}

const focused = (control) => control.evaluate((el) => el === document.activeElement);

// Enter the demo at the first control. Follow real tab stops between actions in the window.
async function tabTo(page, control) {
  await control.waitFor({ state: "attached" });
  const backwards = await control.evaluate((el) => document.activeElement.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING);
  for (let i = 0; i < 35; i++) {
    if (await focused(control)) return;
    await page.keyboard.press(backwards ? "Shift+Tab" : "Tab");
  }
  assert.fail("Could not tab to " + control);
}

async function exercise(page, lang, keyboard) {
  const live = page.locator(":light([data-hub-skills-live])");
  const win = live.locator("[data-skills-window]");
  const view = (state) => win.locator(`[data-hub-skills-view="${state}"]`).waitFor();
  const requests = async () => JSON.parse(await win.locator("[data-hub-skills-log]").getAttribute("data-hub-skills-log"));
  const button = (name) => win.getByRole("button", { name: hk(name, lang), exact: true });
  const press = async (control, key = "Enter") => {
    if (!keyboard) return control.click();
    await tabTo(page, control);
    await page.keyboard.press(key);
  };
  const search = async (query, state = "list") => {
    const input = win.locator("[data-hub-skills-view] input");
    if (keyboard) await tabTo(page, input);
    else await input.click();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("Backspace");
    await page.keyboard.type(query);
    await page.keyboard.press("Enter");
    await view(state);
  };

  await setup(live, lang);
  await view("closed");
  assert.equal(await win.getAttribute("data-hub-skills-filter-on"), "app");
  assert.deepEqual(await requests(), []);
  await press(button("find"));
  await view("loading");
  await view("list");
  assert.deepEqual(await requests(), [{ kind: "list", query: "", page: 1, languageCode: lang, ok: true }]);
  const rows = win.locator("[data-hub-skill]");
  const keys = () => rows.evaluateAll((nodes) => nodes.map((el) => el.dataset.hubSkill));
  assert.ok((await keys()).every((key) => key.endsWith(":" + lang)));
  const row = win.locator(`[data-hub-skill="commit-messages:${lang}"]`);
  assert.equal(await row.count(), 1);
  assert.equal(await row.locator(".tasty-tag").count(), 0);

  await press(win.locator('[data-hub-skills-filter="all"] button'), "Space");
  await view("list");
  assert.equal((await requests()).at(-1).languageCode, null);
  const firstPage = await keys();
  for (const code of HUB_SKILLS_LANGS) {
    assert.equal(await win.locator(`[data-hub-skill="commit-messages:${code}"] .tasty-tag`).textContent(), code);
  }
  await press(button("next_page"));
  await view("list");
  assert.notDeepEqual(await keys(), firstPage);
  assert.equal((await requests()).at(-1).page, 2);
  await press(button("previous_page"));
  await view("list");
  assert.deepEqual(await keys(), firstPage);
  await search("not-a-sample-skill", "noMatch");
  assert.equal(await rows.count(), 0);
  await search("surveyor");
  const old = win.locator('[data-hub-skill="pr-description:none"]');
  assert.equal(await old.locator(".tasty-tag").textContent(), hk("unspecified", lang));
  assert.equal(await old.locator("[data-hub-download], [data-hub-ask]").count(), 0);
  assert.ok((await requests()).every((r) => r.kind === "list"));
  await press(old.locator("[data-hub-source]"));
  assert.deepEqual((await requests()).at(-1), {
    kind: "source", id: "pr-description", languageCode: null, url: "https://hub.example/skills/pr-description", ok: true,
  });

  await search("mina");
  const download = row.locator("[data-hub-download]");
  const ask = row.locator("[data-hub-ask]");
  await press(download, "Space");
  await row.locator('[data-hub-note="opened"]').waitFor();
  assert.ok(await focused(download));
  const downloads = (await requests()).filter((r) => r.kind === "download");
  assert.equal(downloads.length, 1);
  const { url } = downloads[0];
  assert.ok(url.startsWith("https://hub.example/files/") && url.endsWith(".md"));

  const popup = win.locator("[data-hub-ask-popup]");
  const target = popup.locator("[data-hub-ask-target]");
  const cancel = popup.locator("[data-hub-ask-cancel]");
  const send = popup.locator("[data-hub-ask-send]");
  const sends = async () => (await requests()).filter((r) => r.kind === "send");
  const returned = async () => {
    await popup.waitFor({ state: "detached" });
    await row.locator("[data-hub-ask]:focus").waitFor();
    assert.equal(await win.locator("[data-hub-skills-view] input").inputValue(), "mina");
  };
  const open = async () => {
    await press(ask);
    await popup.locator("select:focus").waitFor();
    assert.equal(await popup.getAttribute("data-hub-ask-skill"), "commit-messages:" + lang);
  };
  await open();
  await press(cancel);
  await returned();
  await open();
  await page.keyboard.press("Shift+Escape");
  assert.ok(await focused(target));
  await page.keyboard.press("Escape");
  await returned();
  assert.deepEqual(await sends(), []);

  await open();
  const preview = popup.locator("[data-hub-ask-instruction]");
  assert.equal(await preview.getAttribute("aria-readonly"), "true");
  const instruction = await preview.textContent();
  assert.ok(instruction.includes(url));
  const second = await target.locator("option").nth(1).getAttribute("value");
  if (keyboard) await page.keyboard.press("ArrowDown");
  else await target.selectOption(second);
  assert.equal(await target.inputValue(), second);
  await press(send, "Space");
  await win.locator('[data-hub-ask-popup="sending"]').waitFor();
  await returned();
  assert.deepEqual(await sends(), [{ kind: "send", id: "commit-messages", languageCode: lang, agent: second, instruction, ok: true }]);
  const note = row.locator('[data-hub-note="sent"]');
  assert.ok((await note.textContent()).includes(hk("notice", lang)));
  assert.ok((await note.textContent()).includes(hk("sent", lang)));

  // Change only the specimen controls outside the window to simulate missing sessions and failures.
  const agents = live.locator("[data-hub-skills-live-agents]");
  const fail = (kind) => live.locator(`[data-hub-skills-live-fail="${kind}"]`);
  const toggle = async (input, value) => {
    if (await input.isChecked() === value) return;
    if (keyboard) await input.press("Space");
    else await input.locator("..").click();
    assert.equal(await input.isChecked(), value);
  };
  await toggle(agents, false);
  await press(ask);
  await win.locator('[data-hub-ask-popup="noAgent"]').waitFor();
  assert.ok(await send.isDisabled());
  assert.ok(await focused(cancel));
  await press(cancel);
  await returned();
  assert.equal((await sends()).length, 1);
  await toggle(agents, true);

  await toggle(fail("send"), true);
  await open();
  await press(send);
  await popup.locator("[data-hub-ask-failed]").waitFor();
  assert.equal(await send.textContent(), hk("try_again", lang));
  assert.equal((await sends()).at(-1).ok, false);
  assert.equal(await preview.textContent(), instruction);
  await press(send);
  await returned();
  assert.deepEqual((await sends()).map((r) => r.ok), [true, false, true]);

  await toggle(fail("open"), true);
  await press(download);
  assert.equal(await row.locator("[data-hub-url]").textContent(), url);
  await press(row.locator("[data-hub-copy]"));
  await row.locator("[data-hub-copied]").waitFor();
  await toggle(fail("open"), false);
  await press(row.locator("[data-hub-retry]"));
  await row.locator('[data-hub-note="opened"]').waitFor();
  assert.ok(await focused(download));
  assert.deepEqual((await requests()).filter((r) => r.kind === "download").map((r) => r.ok), [true, false, true]);

  await fail("list").selectOption("unreachable");
  await search("mina", "failed");
  assert.ok(await win.locator('[data-hub-skills-filter="app"] button').isEnabled());
  await fail("list").selectOption("");
  await press(button("try_again"));
  await view("list");
  assert.equal(await row.count(), 1);
  const last = { kind: "list", page: 1, languageCode: null, query: "mina" };
  assert.deepEqual((await requests()).slice(-2), [{ ...last, ok: false }, { ...last, ok: true }]);
}

async function setup(live, lang) {
  const language = live.locator("[data-hub-skills-live-lang]");
  // Changing the demo language remounts the window, including when running a single locale's tests.
  if (await language.inputValue() === lang) await language.selectOption(lang === "en" ? "ko" : "en");
  await language.selectOption(lang);
  // The controls live outside the keyed window. Reset them even if the previous case stopped at a failure.
  await live.locator('[data-hub-skills-live-fail="list"]').selectOption("");
  const switches = live.locator('input[data-hub-skills-live-fail], [data-hub-skills-live-agents]');
  for (const input of await switches.all()) {
    const agents = await input.getAttribute("data-hub-skills-live-agents") !== null;
    if (await input.isChecked() !== agents) await input.press("Space");
  }
  await live.locator('[data-hub-skills-filter="app"] button').focus();
}

for (const theme of ["mocha", "latte"]) {
  test(`Skills on Tasty Hub in ${theme}`, async (t) => {
    const page = await gallery(t, theme);
    for (const keyboard of [false, true]) {
      for (const lang of HUB_SKILLS_LANGS) {
        await t.test(`${lang} by ${keyboard ? "keyboard" : "pointer"}`, () => exercise(page, lang, keyboard));
      }
    }
  });
}

test("Tools needs a Hub address, and narrow windows keep actions and instructions inside", async (t) => {
  const page = await gallery(t, "mocha");
  const frame = (name) => page.locator(`[data-view="skills-hub-${name}"]`);
  for (const name of ["tools-menu", "no-address", "narrow-list", "narrow-ask"]) {
    for (const stage of await frame(name).locator(".stage").all()) {
      await mountStage(page, stage);
    }
  }
  for (const theme of ["mocha", "latte"]) {
    const inTheme = (name) => frame(name).locator(`[data-theme="${theme}"]`);
    for (const name of ["tools-menu", "no-address"]) {
      const menu = inTheme(name).locator(".tasty-toolsmenu");
      await menu.first().waitFor();
      const labels = await menu.first().locator('[role="menuitem"]').allTextContents();
      const skills = labels.indexOf(hk("tools_menu_item"));
      assert.ok(labels.includes("Network…"));
      assert.equal(skills, name === "tools-menu" ? labels.indexOf("Network…") + 1 : -1);
    }
    const lists = inTheme("narrow-list").locator("[data-skills-window]");
    assert.ok(await lists.count());
    for (const win of await lists.all()) {
      assert.ok(await win.evaluate((el) => el.scrollWidth <= el.clientWidth));
      const body = win.locator("[data-hub-skills-view]");
      assert.ok(await body.evaluate((el) => el.scrollWidth <= el.clientWidth));
      const row = body.locator("[data-hub-skill]").first();
      const bounds = await row.evaluate((el) => {
        // Read both boxes in one layout pass, even if the gallery is still scrolling.
        const summary = el.querySelectorAll("span[title]")[1].getBoundingClientRect();
        const button = el.querySelector("[data-hub-download]").getBoundingClientRect();
        return { width: el.closest("[data-skills-window]").clientWidth, textBottom: summary.bottom, buttonTop: button.top };
      });
      assert.ok(bounds.width <= 400 && bounds.buttonTop >= bounds.textBottom, JSON.stringify(bounds));
    }
    const popup = inTheme("narrow-ask").locator("[data-hub-ask-popup]").first();
    assert.ok(await popup.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const win = el.closest("[data-skills-window]").getBoundingClientRect();
      const text = el.querySelector("[data-hub-ask-instruction]");
      return box.left > win.left && box.right < win.right && text.scrollHeight > text.clientHeight;
    }));
  }
});
