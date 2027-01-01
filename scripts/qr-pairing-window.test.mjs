// Drive the built Windows gallery in a fresh browser context. No camera, account or external server.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { launchBrowser } from "./lib/browser-launch.mjs";
import { browserPath, serve, urlFor } from "./lib/browser-test.mjs";
import { PHONES, shortId } from "../vendor/ui_kits/terminal/overlays/pairing_model.js";
import { pwt } from "../vendor/ui_kits/terminal/overlays/pairing_window_copy.js";

const WINDOWS = "/design/gallery/overlays-windows/";
const languages = ["en", "ko", "ja", "zh-Hans"];
const timeout = 60000;
let browser, server, page, live, win, entry, rows;
const button = (name, scope = live) => scope.getByRole("button", { name, exact: true });
const focused = (locator) => locator.evaluate((el) => el === document.activeElement);
const press = (key) => page.keyboard.press(key);
const checkbox = () => win.getByRole("checkbox");
const click = (name, scope) => button(name, scope).click();

before(async () => {
  server = await serve();
  browser = await launchBrowser({ executablePath: browserPath(), timeout: 20000 });
  page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: "en-US", reducedMotion: "reduce" });
  page.setDefaultTimeout(10000);
  // A hash jump would mount every earlier stage too. Scroll straight to the one we drive.
  await page.goto(urlFor(server, WINDOWS), { timeout });
  // Keep unrelated windows in the document for the text check, but out of layout during input.
  await page.addStyleTag({ content: ".g-section:not(#pairingwindow) { display: none }" });
  await page.evaluate(() => document.getElementById("pairing-window").scrollIntoView({ behavior: "instant" }));
  live = page.locator("css:light=#pairing-window [data-pairing-live]");
  await live.waitFor({ timeout: 30000 });
  win = live.locator("[data-pairing-window]");
  entry = live.locator("[data-pairing-entry]");
  rows = win.locator("[data-pairing-device]");
  await page.evaluate(() => {
    window.storageBefore = JSON.stringify(localStorage);
    window.storageWrites = [];
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (this === localStorage) window.storageWrites.push(key);
      return set.call(this, key, value);
    };
  });
}, { timeout });

after(async () => {
  if (browser) await browser.close();
  if (server) { server.closeAllConnections(); server.close(); }
});

async function reset() {
  if (!(await win.count())) await entry.click();
  await click("Reset sample");
  await win.waitFor({ state: "detached" });
  await page.waitForFunction(() => document.activeElement?.hasAttribute("data-pairing-entry"));
}

async function tabTo(target, key = "Tab") {
  // The target stays mounted during traversal. Resolve its accessible name just once.
  const control = await target.elementHandle();
  try {
    for (let i = 0; i < 18; i++) {
      if (await focused(control)) return;
      await press(key);
    }
    assert.fail("Tab did not reach " + target);
  } finally {
    await control.dispose();
  }
}

for (const keyboard of [true, false]) {
  test(`${keyboard ? "keyboard" : "pointer"} opens, rejects, rescans and approves exactly once`, { timeout }, async () => {
    await reset();
    async function activate(target) {
      if (!keyboard) return target.click();
      await tabTo(target);
      await press("Enter");
    }
    await activate(entry);
    await activate(button(pwt("new")));
    await win.getByRole("img", { name: pwt("sample") }).waitFor();
    await activate(button("Phone scans"));
    assert.ok(await focused(checkbox()));
    assert.equal(await win.locator("[data-pairing-code]").textContent(), "004209");
    assert.ok(await button(pwt("approve")).isDisabled());
    await press("Enter");
    assert.equal(await rows.count(), 0);
    await activate(button(pwt("reject")));
    assert.ok((await win.innerText()).includes(pwt("retry")));
    await activate(button("Phone scans"));
    if (keyboard) await press("Space");
    else await win.getByText(pwt("match", "en", "Studio")).click();
    await activate(button(pwt("approve")));
    assert.equal(await rows.count(), 1);
    assert.ok((await rows.innerText()).includes(pwt("recovery")));
    await activate(button("Other Pixel scans"));
    assert.ok((await win.innerText()).includes(pwt("consumed")));
    assert.equal(await rows.count(), 1);
    assert.equal(await checkbox().count(), 0);
    if (keyboard) {
      // The scan buttons belong to the specimen controls outside the dialog.
      await tabTo(button(pwt("close")), "Shift+Tab");
      await press("Escape");
    } else await click(pwt("close"));
    await win.waitFor({ state: "detached" });
    await page.waitForFunction(() => document.activeElement?.hasAttribute("data-pairing-entry"));
    assert.ok((await live.innerText()).includes(pwt("count", "en", 1)));
  });
}

test("Esc and replacement ask before ending requests, with safe default focus", { timeout }, async () => {
  await reset();
  await entry.click();
  await click(pwt("new"));
  await click("Phone scans");
  await press("Space");
  await press("Escape");
  assert.ok(await focused(button(pwt("keep"))));
  await press("Enter");
  assert.ok(await focused(checkbox()));
  await click(pwt("new"));
  assert.ok(await focused(button(pwt("keep"))));
  await click(pwt("new"));
  assert.equal(await checkbox().count(), 0);
  assert.ok((await win.innerText()).includes(pwt("replaced")));
  await click("Phone scans");
  await press("Escape");
  await press("Tab");
  await press("Enter");
  await win.waitFor({ state: "detached" });
  await entry.click();
  assert.equal(await rows.count(), 0);
  assert.equal(await checkbox().count(), 0);
  assert.equal(await win.locator('[data-audit-exempt="pairing-code"]').count(), 0);
});

test("Esc works after rejection and reopening, and keyboard retry restores invitations on the default server", { timeout }, async () => {
  async function escapeFromClose() {
    assert.ok(await button(pwt("new"), win).isDisabled());
    assert.ok(await focused(button(pwt("close"), win)));
    await press("Escape");
    await win.waitFor({ state: "detached" });
    await page.waitForFunction(() => document.activeElement?.hasAttribute("data-pairing-entry"));
    assert.ok(await focused(entry));
  }

  await reset();
  await entry.click();
  await click(pwt("new"));
  for (const failure of ["Credentials refused", "Device refused", "Unreachable"]) {
    await click("Phone scans");
    await click(failure);
    await click(pwt("reject"));
    await escapeFromClose();
    await entry.click();
    await escapeFromClose();
    await entry.click();
    const create = button(pwt("new"), win);
    assert.ok(await create.isDisabled());
    await tabTo(win.getByRole("radio", { name: pwt("hub"), checked: true }), "Shift+Tab");
    await press("Tab");
    assert.ok(await focused(button(pwt("retry_registration"), win)));
    await press("Enter");
    assert.ok(await create.isEnabled());
    assert.ok(await focused(create));
    await press("Enter");
    await win.getByRole("img", { name: pwt("sample") }).waitFor();
  }
});

test("cancelling or completing unpair keeps focus in the window when registration fails", { timeout }, async () => {
  await reset();
  await entry.click();
  await click(pwt("new"));
  await click("Phone scans");
  await press("Space");
  await click(pwt("approve"));
  await click("Credentials refused");
  const unpair = pwt("unpair") + " " + shortId(PHONES[0].deviceId);
  await click(unpair);
  await click(pwt("cancel"));
  assert.ok(await focused(button(pwt("close"), win)));
  await click(unpair);
  await click(unpair);
  assert.equal(await rows.count(), 0);
  assert.ok(await focused(button(pwt("close"), win)));
  await press("Escape");
  await win.waitFor({ state: "detached" });
});

test("timeout allows retry while expiry disables approval", { timeout }, async () => {
  await reset();
  await entry.click();
  await click(pwt("new"));
  await click("Phone scans");
  await press("Space");
  await click("Approval deadline");
  assert.ok((await win.innerText()).includes(pwt("approval_timeout")));
  assert.ok(!(await win.innerText()).includes(pwt("recovery")));
  await click("Phone scans");
  assert.ok(!(await checkbox().isChecked()));
  await press("Space");
  assert.ok(await button(pwt("approve")).isEnabled());
  await click("Invitation expires");
  assert.ok(await button(pwt("approve")).isDisabled());
  await button(pwt("approve")).evaluate((el) => el.click());
  assert.equal(await rows.count(), 0);
  assert.ok((await win.innerText()).includes(pwt("expired")));
});

test("a late success is ignored, connection and attach differ, unpair affects just one Pixel", { timeout }, async () => {
  await reset();
  await entry.click();
  for (const phone of ["Phone scans", "Other Pixel scans"]) {
    await click(pwt("new"));
    await click(phone);
    await press("Space");
    await click(pwt("approve"));
    if (phone === "Phone scans") {
      await click("Phone connects");
      await click("Cancel connection");
      const cancelled = await rows.innerText();
      assert.ok(cancelled.includes(pwt("none")));
      assert.ok(cancelled.includes(pwt("recovery")));
      const before = await win.innerText();
      await click("Late success");
      assert.equal(await win.innerText(), before);
      await click("Phone connects");
      assert.ok((await rows.innerText()).includes(pwt("connecting")));
      await click("Connected");
      await click("Attach fails");
      const text = await rows.innerText();
      assert.ok(text.includes(pwt("connected")) && text.includes(pwt("failed")));
    }
  }
  assert.equal(await rows.count(), 2);
  const [first, second] = PHONES.map((p) => shortId(p.deviceId));
  const unpair = pwt("unpair") + " " + first;
  await click(unpair);
  assert.ok(await focused(button(pwt("cancel"))));
  await click(unpair);
  assert.equal(await rows.count(), 1);
  assert.equal(await rows.getAttribute("data-pairing-device"), second);
});

test("server changes take effect only on replacement and every live control has a name", { timeout }, async () => {
  await reset();
  await entry.click();
  await click(pwt("new"));
  await win.getByRole("radio", { name: pwt("custom") }).check();
  await click("Unreachable");
  const host = win.getByLabel(pwt("host"), { exact: true });
  await host.fill("another.example.org");
  assert.ok(await focused(host));
  assert.match(await win.innerText(), /hub\.example\.org/);
  await click("Credentials refused");
  assert.ok(await button(pwt("new")).isDisabled());
  await click(pwt("retry_registration"));
  assert.ok(await focused(button(pwt("new"))));
  await click(pwt("new"));
  assert.match(await win.innerText(), /another\.example\.org/);
  await click("Phone scans");
  const controls = await live.locator("button,input").all();
  for (const snapshot of await Promise.all(controls.map((el) => el.ariaSnapshot()))) {
    assert.match(snapshot, /(?:button|checkbox|textbox|radio) "[^"]+"/);
  }
  assert.doesNotMatch(await page.evaluate(() => document.body.textContent), /TASTY-PAIR:/);
  assert.deepEqual(await page.evaluate(() => window.storageWrites), []);
  assert.ok(await page.evaluate(() => window.storageBefore === JSON.stringify(localStorage)));
});

test("both themes and all languages keep complete buttons and six digits at narrow width", { timeout }, async () => {
  // Fixed views are already mounted. Read the layout in one pass, without scrolling between frames.
  const frames = await page.evaluate(async () => {
    await document.fonts.ready;
    const views = document.querySelectorAll("#pairingwindow [data-view] [data-pairing-window]");
    return Object.fromEntries(Array.from(views, (frame) => {
      const code = frame.querySelector("[data-pairing-code]");
      const clipped = [...frame.querySelectorAll("button,[data-pairing-code],.tasty-scroll")]
        .filter((el) => !el.clientWidth || el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight)
        .map((el) => [el.tagName, el.innerText.slice(0, 40), el.clientWidth, el.scrollWidth]);
      return [frame.closest("[data-view]").dataset.view, {
        lang: frame.lang, text: frame.innerText, code: code?.innerText, label: code?.getAttribute("aria-label"),
        buttons: [...frame.querySelectorAll("button")].map((el) => el.innerText), clipped,
      }];
    }));
  });
  for (const theme of ["mocha", "latte"]) {
    for (const lang of languages) {
      const frame = frames[`pairing-${theme}-${lang}`];
      assert.equal(frame.lang, lang);
      assert.equal(frame.code, "004209");
      assert.equal(frame.label, pwt("code", lang, "0 0 4 2 0 9"));
      assert.deepEqual(frame.clipped, [], theme + " " + lang);
    }
  }
  for (const status of ["auth", "denied", "offline"]) {
    for (const lang of languages) {
      const name = lang === "en" ? status : status + "-" + lang;
      const frame = frames["pairing-" + name];
      assert.equal(frame.lang, lang);
      assert.ok(frame.text.includes(pwt(status, lang)), name);
      assert.ok(frame.buttons.includes(pwt("retry_registration", lang)), name);
      assert.deepEqual(frame.clipped, [], name);
    }
  }
  const long = page.locator('css:light=[data-view="pairing-long"] [data-pairing-window]');
  assert.equal(await long.locator("[data-pairing-device]").count(), 3);
  assert.ok(await long.locator(".tasty-scroll").evaluate((el) => el.scrollWidth <= el.clientWidth));
});
