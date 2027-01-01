import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { serve, urlFor, browserPath } from "../../../scripts/lib/browser-test.mjs";
import { COMPUTERS, shortId } from "../gallery/pairing-model.js";
import { pr } from "../strings/pairing.js";

const [a, b] = COMPUTERS.map(c => shortId(c.deviceId));

test("pair and manage computers in the built Android gallery", async t => {
  const server = await serve();
  t.after(() => server.close());
  const browser = await chromium.launch({ executablePath: browserPath() });
  t.after(() => browser.close());
  const url = urlFor(server, "/android-gallery/#remote-pairing");
  for (const theme of ["mocha", "latte"]) {
    await t.test(theme + " at 390 px", async t => {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      t.after(() => page.close());
      const unexpected = [];
      page.on("pageerror", error => unexpected.push(error.message));
      page.on("console", msg => {
        if (msg.type() === "error" && /hydrat/i.test(msg.text())) unexpected.push(msg.text());
      });
      await page.route("**/*", route => {
        if (new URL(route.request().url()).origin === new URL(url).origin) return route.continue();
        unexpected.push(route.request().url());
        return route.abort();
      });
      // Remove only the production site's analytics tag before Chromium can fetch it.
      // Any external request from the sample still fails the test.
      await page.route(url.split("#")[0], async route => {
        const response = await route.fetch({ timeout: 120000 });
        const body = (await response.text()).replace(/<script\b[^>]*\bdata-cf-beacon=[^>]*><\/script>/, "");
        await route.fulfill({ response, body });
      });
      await page.addInitScript(theme => {
        if (theme === "latte") localStorage.setItem("tasty-theme", theme);
        window.calls = [];
        for (const method of ["setItem", "removeItem", "clear"]) {
          Storage.prototype[method] = () => window.calls.push(method);
        }
        navigator.mediaDevices.getUserMedia = async () => { window.calls.push("getUserMedia"); };
      }, theme);
      await page.goto(url, { timeout: 180000 });
      await page.waitForFunction(() => !document.querySelector("astro-island[ssr]") && document.querySelector("[data-pairing-live]"), null, { timeout: 120000 });
      assert.equal(await page.locator("html").getAttribute("data-theme") ?? "mocha", theme);
      assert.ok(await page.locator('a[href="#remote-pairing"]').count());
      assert.equal(await page.locator("section#remote-pairing").count(), 1);
      assert.equal(await page.locator("#remote-pairing article").count(), 8);
      assert.equal(await page.locator('#remote-pairing [data-contract]').count(), 0);
      const live = page.locator("#remote-pairing [data-pairing-live]");
      const phone = live.locator("[data-pairing-screen]");
      const button = name => live.getByRole("button", { name, exact: true });
      const named = async () => {
        for (const role of ["button", "menuitem", "combobox"]) {
          assert.equal(await live.getByRole(role, { name: "", exact: true }).count(), 0, "unnamed " + role);
        }
      };
      const press = async (name, key) => {
        await named();
        const target = button(name);
        if (key) await target.press(key);
        else await target.click();
      };
      const count = async n => assert.equal(await phone.getAttribute("data-computer-count"), String(n));
      const row = id => phone.locator("[data-list-row]").filter({ hasText: id });
      const has = async text => assert.ok((await phone.innerText()).includes(text), text);
      const dialog = phone.getByRole("dialog");
      const choose = value => live.getByRole("combobox").selectOption(value);
      await page.evaluate(() => document.fonts.ready);
      await live.scrollIntoViewIfNeeded();
      await press("System back");
      await press("More", "Enter");
      await press("Dismiss", "Space");
      await press("More");
      await live.getByRole("menuitem", { name: "Paired computers" }).click();
      await count(0);

      await press("Scan invitation", "Space");
      await press("Camera denied");
      await choose("cancelled");
      await press("Choose image");
      await has("Ask for permission");
      await choose("no_qr");
      await press("Choose image");
      await has("No QR code");
      await press("Scan again");
      await press("Choose image");
      await has("Invitation expires in 5:00");
      await press("Hub signs out");
      assert.equal(await button("Connect").getAttribute("aria-disabled"), "true");
      await press("Hub signs in");
      for (let i = 0; i < 10; i++) await press("Advance 30 s");
      await has("Invitation expired");
      await press("Scan new invitation");
      await press("Ask for permission");
      await press("Scan");
      await press("Connect");
      await choose("server_busy");
      await press("Fail connection");
      await press("Try again");
      for (const failure of ["device_timeout", "io"]) {
        await choose(failure);
        await press("Fail connection");
        await has(pr(failure));
        await has(pr("listed"));
        if (failure === "io") await has("UnexpectedEof");
        assert.ok(await button("Scan new invitation").isVisible());
        await press("Try again");
      }
      await press("Computer shows code");
      await press(pr("protocol"));
      await has(pr("exchange_protocol"));
      await has("Protocol");
      await has(pr("recovery"));
      await press("Scan new invitation");
      await press("Scan");
      await press("Connect");
      await press("Computer shows code");
      await count(0);
      const code = phone.locator("[data-pairing-code]");
      assert.equal(await code.innerText(), "004209");
      assert.equal(await code.getAttribute("aria-label"), "Confirmation code 0 0 4 2 0 9");
      assert.doesNotMatch(await phone.innerText(), /Connected|Computer paired|2:00/);
      await press("Advance 30 s");
      await press("Computer rejects");
      await has("Request rejected");
      await press("Scan again");
      await press("Scan");
      await has("Invitation expires in 4:30");
      await press("Connect");
      await press("Computer shows code");
      await press("System back");
      await dialog.getByRole("button", { name: "Cancel" }).press("Enter");
      await press("Late result arrives");
      await count(0);
      await has("Pairing cancelled");
      await press("Scan new invitation");
      await press("Scan");
      await press("Connect");
      await press("Computer shows code");
      await press("Late result arrives");
      await count(0);
      await press("Computer approves");
      await count(1);
      await row(a).press("Enter");
      await press("Connect");
      await press("Link succeeds");
      await press("Attach fails");
      await has("Connected");
      await has("Remote attach failed");
      await press("Disconnect");
      await press("Reconnect");
      await has("Reconnecting");
      await press("Link succeeds");
      await press("Attach succeeds");
      await press("Back");

      await press("Pair a computer");
      await press("Scan");
      await has("[2001:db8::42]:443");
      await press("Connect");
      await press("Computer shows code");
      assert.equal(await code.innerText(), "612094");
      await count(1);
      await press("Computer approves");
      await count(2);
      await row(a).click();
      await press("Unpair");
      assert.match(await dialog.getAttribute("aria-label"), new RegExp(a));
      await press("System back");
      await press("Back");
      await row(b).press("Space");
      await press("Unpair");
      assert.match(await dialog.getAttribute("aria-label"), new RegExp(b));
      await named();
      await dialog.getByRole("button", { name: "Unpair" }).click();
      await count(1);
      await has("Unpaired " + b);
      assert.equal(await row(b).count(), 0);
      assert.match(await row(a).innerText(), /Connected/);
      await row(a).click();
      await has("Remote attach active");
      await press("Disconnect");
      await press("Reconnect");
      await press(pr("not_paired"));
      await has(pr("not_paired"));
      await press("Scan invitation", "Enter");
      assert.equal(await phone.getAttribute("data-pairing-screen"), "scan");
      await has("Choose image");
      await press("Reset sample");
      await count(0);
      assert.deepEqual(await page.evaluate(() => window.calls), []);
      assert.deepEqual(unexpected, []);
    });
  }
});
