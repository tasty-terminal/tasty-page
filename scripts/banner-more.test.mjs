// Browser tests for the banner more menu trigger in the vendor kit (vendor/ui_kits/terminal/overlays/banner.jsx,
// useBannerMoreMenu, on the shared fresh-press contract in vendor/components/core/fresh-press.js). Independent
// activations of the trigger (click(), detail 0) must each toggle the menu: two in one JS task, and the ones a script
// makes while a Space that began on another control is released on the trigger. That release itself still runs nothing.
// A pointer press on the trigger of the open menu closes it, and its release on the trigger opens it again with the
// focus in the menu, as the app does; released off the trigger, the menu stays closed.
// The affordance column follows the kit's useBannerAffordance: the × shows only while the pointer is on the card,
// also with the menu open, while the open menu keeps the ⋯ drawn and lit.
// The open menu closes on a press on the banner's surface outside the menu box ([data-banner-surface], the terminal area
// that holds the card), and stays open for a press on the tab bar or outside the scope and for focus leaving the card.
// The first frame that draws the open menu has the menu focused and the terminal unfocused. Tab into a row of a menu that
// let the key focus go marks no row. Esc closes the menu that holds the key focus wherever the page's focus is, unless
// the site's search results, language menu or drawer is open: then the first Esc closes only that one, also while it is
// held down, and the menu closes on the next press.
// The tests drive the gallery's live specimen on Overlays > Banners, which calls the same hook. They need the build
// (npm run build) and Chromium (playwright-core's, or CHROMIUM_PATH).
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { launchBrowser } from "./lib/browser-launch.mjs";
import { browserPath, dist, serve, urlFor } from "./lib/browser-test.mjs";

const PAGE = "/design/gallery/overlays-banners/";
const SPEC = "the-menu-2-rows-anchored-under-the-trigger";
const PAGE_MS = 40000;
const LIMIT_MS = 10000;

// The live trigger: the spec's "More options" button outside its inert Views.
const TRIGGER = `#${SPEC} [data-banner-card] [aria-label="More options"]:not([inert] *)`;

// Register cleanup with the test so it also runs if the page stops answering.
async function withTrigger(t, run, viewport = { width: 1440, height: 900 }) {
  assert.ok(existsSync(join(dist, PAGE, "index.html")), `No built ${PAGE}index.html. Run npm run build first.`);
  const server = await serve();
  let browser = null;
  t.after(async () => {
    const serverClosed = new Promise((resolve) => server.close(resolve));
    server.closeAllConnections();
    await Promise.all([serverClosed, browser?.close()]);
  }, { timeout: LIMIT_MS });

  browser = await launchBrowser({ executablePath: browserPath(), timeout: LIMIT_MS });
  const page = await browser.newPage({ viewport });
  page.setDefaultTimeout(LIMIT_MS);
  const url = `${urlFor(server, PAGE)}#${SPEC}`;
  await page.goto(url, { waitUntil: "load", timeout: LIMIT_MS });
  const trigger = page.locator(TRIGGER);
  await trigger.waitFor({ state: "attached" });
  assert.equal(await trigger.count(), 1, "expected exactly one live trigger");
  assert.equal(await trigger.getAttribute("aria-expanded"), "false");
  await run(page, trigger);
}

// Let React commit the updates and any effect they schedule.
const settle = (page) => page.waitForFunction(() => new Promise((resolve) => {
  requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)));
}));
const waitExpanded = (page, value) =>
  page.waitForFunction(([sel, v]) => document.querySelector(sel)?.getAttribute("aria-expanded") === v, [TRIGGER, value]);

// A point to move the pointer to, checked as the real hit target. "card": on the card, off its affordance column (which
// holds the trigger, the menu and the ×). "terminal": the specimen's terminal body, off the card and the menu.
// "menu-below": on the open menu where it hangs below the card. The menu's focus() can scroll the page, so a point is
// measured again right before each move.
const pointAt = (trigger, where) => trigger.evaluate((t, where) => {
  const card = t.closest("[data-banner-card]");
  let column = t;
  while (column.parentElement && column.parentElement !== card) column = column.parentElement;
  const find = (r, xs, accept) => {
    for (let y = r.bottom - 4; y > r.top; y -= 4) {
      for (const x of xs) {
        const hit = document.elementFromPoint(x, y);
        if (hit && accept(hit)) return { x, y };
      }
    }
    return null;
  };
  if (where === "card") {
    const r = card.getBoundingClientRect();
    return find(r, [r.left + 8, r.left + r.width / 4], (hit) => card.contains(hit) && !column.contains(hit));
  }
  if (where === "terminal") {
    // The nearest ancestor of the trigger that also holds a terminal body is the specimen's scope.
    let scope = t.parentElement;
    while (scope && !scope.querySelector("[data-terminal-content]")) scope = scope.parentElement;
    const term = scope && scope.querySelector("[data-terminal-content]");
    if (!term) return null;
    const r = term.getBoundingClientRect();
    return find(r, [r.left + 8, r.left + r.width / 2, r.right - 8], (hit) => term.contains(hit) && !hit.closest("[data-banner-card]"));
  }
  const menu = card.querySelector('[role="menu"]');
  if (!menu) return null;
  const m = menu.getBoundingClientRect();
  const below = card.getBoundingClientRect().bottom + 1;
  if (m.bottom - 4 <= below) return null;
  return find({ top: Math.max(m.top, below), bottom: m.bottom }, [m.left + m.width / 2, m.left + 8], (hit) => menu.contains(hit));
}, where);
const moveTo = async (page, trigger, where) => {
  const p = await pointAt(trigger, where);
  assert.ok(p, `no ${where} point in the live specimen`);
  await page.mouse.move(p.x, p.y);
  await settle(page);
};

test("two independent activations of the banner more trigger in one task toggle the menu twice", { timeout: PAGE_MS }, async (t) => {
  await withTrigger(t, async (page, trigger) => {
    // Control: one independent activation opens the menu, so the test is not passing on a trigger that does nothing.
    await trigger.evaluate((t) => t.click());
    await waitExpanded(page, "true");
    await trigger.evaluate((t) => t.click());
    await waitExpanded(page, "false");

    // Two in one task, from closed: open then closed again.
    await trigger.evaluate((t) => { t.click(); t.click(); });
    await settle(page);
    assert.equal(await trigger.getAttribute("aria-expanded"), "false", "two click() calls in one task left the menu open");
    assert.equal(await page.locator(`#${SPEC} [data-banner-card] [role="menu"][aria-label="Banner options"]:not([inert] *)`).count(), 0);
  });
});

test("click() calls made while a Space from another control is released on the trigger each toggle the menu", { timeout: PAGE_MS }, async (t) => {
  await withTrigger(t, async (page, trigger) => {
    // A plain button next to the live card stands for the other control the Space began on.
    await trigger.evaluate((t) => {
      const b = document.createElement("button");
      b.id = "banner-more-probe";
      b.textContent = "probe";
      t.closest("[data-banner-card]").after(b);
    });

    // The column, and so the trigger, is there to take focus only with the card hovered or the menu open.
    await moveTo(page, trigger, "card");

    // Control: a Space pressed and released on the trigger opens the menu, so the release cases below are not passing
    // on a trigger that ignores Space.
    await trigger.focus();
    await page.keyboard.down(" ");
    await page.keyboard.up(" ");
    await waitExpanded(page, "true");
    await trigger.evaluate((t) => t.click());
    await waitExpanded(page, "false");

    // From closed: Space down on the probe, focus moved to the trigger, and on the keyup a listener on document calls
    // the trigger's click() n times. The release itself runs nothing, so the menu ends open only for an odd n.
    for (const [n, want] of [[0, "false"], [1, "true"], [2, "false"]]) {
      await page.locator("#banner-more-probe").focus();
      await page.keyboard.down(" ");
      await trigger.evaluate((t, count) => {
        t.focus();
        const onUp = (e) => {
          if (e.key !== " ") return;
          document.removeEventListener("keyup", onUp);
          for (let i = 0; i < count; i++) t.click();
        };
        document.addEventListener("keyup", onUp);
      }, n);
      await page.keyboard.up(" ");
      await settle(page);
      assert.equal(await trigger.getAttribute("aria-expanded"), want, `${n} click() call(s) during the Space release`);
      if (want === "true") {
        await trigger.evaluate((t) => t.click());
        await waitExpanded(page, "false");
      }
    }
  });
});

test("a pointer press on the open menu's trigger closes it and its release there opens it again", { timeout: PAGE_MS }, async (t) => {
  await withTrigger(t, async (page, trigger) => {
    // The menu's focus() can scroll the page, so the trigger's centre is measured again before every pointer step.
    const centre = async () => {
      const b = await trigger.boundingBox();
      assert.ok(b, "the live trigger has no box");
      return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    };
    const state = () =>
      trigger.evaluate((t) => ({
        expanded: t.getAttribute("aria-expanded"),
        focus: document.activeElement === t ? "trigger" : document.activeElement?.getAttribute("role") || document.activeElement?.tagName,
      }));

    // Control: a click from closed opens the menu with the focus in it.
    let c = await centre();
    await page.mouse.move(c.x, c.y);
    await page.mouse.down();
    await page.mouse.up();
    await waitExpanded(page, "true");
    assert.deepEqual(await state(), { expanded: "true", focus: "menu" });

    // Press on the open menu's trigger: the menu closes and the trigger keeps the focus.
    c = await centre();
    await page.mouse.move(c.x, c.y);
    await page.mouse.down();
    await settle(page);
    assert.deepEqual(await state(), { expanded: "false", focus: "trigger" }, "press on the open trigger");

    // Release on the trigger: the menu opens again with the focus in it.
    await page.mouse.up();
    await settle(page);
    assert.deepEqual(await state(), { expanded: "true", focus: "menu" }, "release on the trigger after closing the menu");

    // Press on the open trigger again and release off it, on the card's body: the menu stays closed. The release stays
    // on the card, where the column is still shown, so the trigger keeps the focus the press gave it.
    c = await centre();
    await page.mouse.move(c.x, c.y);
    await page.mouse.down();
    await settle(page);
    assert.deepEqual(await state(), { expanded: "false", focus: "trigger" }, "second press on the open trigger");
    await moveTo(page, trigger, "card");
    await page.mouse.up();
    await settle(page);
    assert.deepEqual(await state(), { expanded: "false", focus: "trigger" }, "release off the trigger");
  });
});

test("the × shows only while the pointer is on the card, also with the menu open, and the open menu keeps ⋯ lit", { timeout: PAGE_MS }, async (t) => {
  await withTrigger(t, async (page, trigger) => {
    const dismiss = page.locator(`#${SPEC} [data-banner-card] [aria-label="Dismiss"]:not([inert] *)`);
    // ⋯ drawn: its column's opacity is set to 1 (the set value, as the 120ms fade can still be running); lit: the
    // trigger reports the open menu and draws IconButton's active state (tasty-iconbtn--active).
    const more = () => trigger.evaluate((t) => {
      const card = t.closest("[data-banner-card]");
      let column = t;
      while (column.parentElement && column.parentElement !== card) column = column.parentElement;
      return { drawn: column.style.opacity === "1", expanded: t.getAttribute("aria-expanded"), active: t.classList.contains("tasty-iconbtn--active") };
    });

    // Control: on the card with the menu closed the × shows, and off the card it does not.
    await moveTo(page, trigger, "card");
    assert.equal(await dismiss.count(), 1, "× with the pointer on the card, menu closed");
    await moveTo(page, trigger, "terminal");
    assert.equal(await dismiss.count(), 0, "× with the pointer off the card, menu closed");

    // Open the menu with a pointer click on ⋯.
    await moveTo(page, trigger, "card");
    const b = await trigger.boundingBox();
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    await waitExpanded(page, "true");
    assert.equal(await dismiss.count(), 1, "× with the pointer on ⋯, menu open");

    // Off the card, the menu open: no ×, while ⋯ stays drawn and lit.
    await moveTo(page, trigger, "terminal");
    assert.equal(await dismiss.count(), 0, "× with the pointer off the card, menu open");
    assert.deepEqual(await more(), { drawn: true, expanded: "true", active: true }, "⋯ with the pointer off the card, menu open");

    // On the part of the menu that hangs below the card: not the card, so no ×.
    await moveTo(page, trigger, "menu-below");
    assert.equal(await dismiss.count(), 0, "× with the pointer on the menu below the card");
    assert.deepEqual(await more(), { drawn: true, expanded: "true", active: true }, "⋯ with the pointer on the menu below the card");

    // Back on the card: the × shows again, the menu still open.
    await moveTo(page, trigger, "card");
    assert.equal(await dismiss.count(), 1, "× with the pointer back on the card, menu open");
    assert.deepEqual(await more(), { drawn: true, expanded: "true", active: true }, "⋯ with the pointer back on the card");

    // A click on the × takes the card away, the open menu with it.
    const cards = page.locator(`#${SPEC} [data-banner-card]:not([inert] *)`);
    assert.equal(await cards.count(), 1, "the live card before the × is clicked");
    await dismiss.click();
    await settle(page);
    assert.equal(await cards.count(), 0, "the live card after a click on the ×");
  });
});

test("focusout from a menu row to an outside control keeps the menu open", { timeout: PAGE_MS }, async (t) => {
  await withTrigger(t, async (page, trigger) => {
    await moveTo(page, trigger, "card");
    await trigger.click();
    await waitExpanded(page, "true");
    const row = trigger.locator("xpath=ancestor::*[@data-banner-card][1]").locator("[data-more-row]").first();
    await row.focus();
    assert.ok(await row.evaluate((el) => el === document.activeElement));
    await trigger.evaluate((button) => {
      const outside = document.createElement("button");
      outside.id = "banner-more-outside";
      outside.textContent = "outside";
      button.closest("[data-banner-surface]").parentElement.after(outside);
    });
    const outside = page.locator("#banner-more-outside");
    await outside.focus();
    await settle(page);
    assert.ok(await outside.evaluate((el) => el === document.activeElement));
    assert.equal(await trigger.getAttribute("aria-expanded"), "true", "focus moved out of the menu");
    await page.evaluate(() => window.dispatchEvent(new FocusEvent("focus")));
    await settle(page);
    await settle(page);
    assert.equal(await trigger.getAttribute("aria-expanded"), "true", "window focus with focus outside the card");
  });
});

test("the open menu closes on a press on its surface and stays open for a press elsewhere", { timeout: PAGE_MS }, async (t) => {
  await withTrigger(t, async (page, trigger) => {
    const open = async () => {
      await moveTo(page, trigger, "card");
      const b = await trigger.boundingBox();
      await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
      await waitExpanded(page, "true");
    };
    // Let Playwright check the target after scrolling. Use a point just inside the left edge, away from controls.
    const surface = trigger.locator("xpath=ancestor::*[@data-banner-surface][1]");
    const pressOn = async (where) => {
      const target = surface.locator(where === "tabbar"
        ? "xpath=preceding-sibling::*[1]"
        : "xpath=../../following-sibling::*[1]");
      const height = await target.evaluate((el) => el.clientHeight);
      await target.click({ position: { x: 4, y: height / 2 } });
      await settle(page);
    };
    const expanded = () => trigger.getAttribute("aria-expanded");

    // The menu's border state and the terminal bed under it, and the row ↓ makes keyboard-active.
    const keyState = () => trigger.evaluate((t) => {
      const card = t.closest("[data-banner-card]");
      const menu = card.querySelector('[role="menu"]');
      const scope = t.closest("[data-banner-surface]").parentElement;
      return {
        border: menu ? menu.getAttribute("data-popup-focus") : null,
        bed: scope.style.background.includes("terminal-unfocused") ? "unfocused" : "focused",
        active: menu ? [...menu.querySelectorAll("[data-more-row]")].findIndex((r) => r.classList.contains("tasty-menuitem--active")) : null,
      };
    });

    await open();
    assert.deepEqual(await keyState(), { border: "focused", bed: "unfocused", active: -1 }, "menu just opened");
    // A press on the tab bar: in the app it is the pane's, not the surface's, so the menu stays open. It lands on no
    // popup, so the menu loses the key focus: unfocused border, the terminal paints focused, and ↓ moves no row.
    await pressOn("tabbar");
    assert.equal(await expanded(), "true", "press on the tab bar");
    assert.deepEqual(await keyState(), { border: "unfocused", bed: "focused", active: -1 }, "after a press on the tab bar");
    await page.keyboard.press("ArrowDown");
    // With no control focused the ↓ scrolls the page, smoothly, so wait until it stops before measuring a point.
    await page.waitForFunction(() => new Promise((resolve) => {
      const y = window.scrollY;
      requestAnimationFrame(() => requestAnimationFrame(() => resolve(window.scrollY === y)));
    }));
    assert.deepEqual(await keyState(), { border: "unfocused", bed: "focused", active: -1 }, "↓ after a press on the tab bar");
    // A press inside the menu box, off its rows: the menu takes the key focus back, and ↓ marks the first row.
    // The click goes through the menu's locator at a point in its top padding, so Playwright waits for the box to stop
    // moving, scrolls it into view and checks the hit target at the moment of the click, where page coordinates
    // measured ahead could land on a row once the page scrolled.
    const menuBox = page.locator(`#${SPEC} [data-banner-card] [role="menu"][aria-label="Banner options"]:not([inert] *)`);
    const size = await menuBox.boundingBox();
    assert.ok(size, "the open menu has no box");
    await menuBox.click({ position: { x: size.width / 2, y: 1 } });
    await settle(page);
    assert.deepEqual(await keyState(), { border: "focused", bed: "unfocused", active: -1 }, "after a press inside the menu box");
    await page.keyboard.press("ArrowDown");
    await settle(page);
    assert.deepEqual(await keyState(), { border: "focused", bed: "unfocused", active: 0 }, "↓ after a press inside the menu box");
    // Shift+Esc is not the closing Esc: the menu stays open.
    await page.keyboard.press("Shift+Escape");
    await settle(page);
    assert.equal(await expanded(), "true", "Shift+Esc");
    // A press on the tab bar with a row keyboard-active: the menu stays open and the row's mark goes with the focus.
    await pressOn("tabbar");
    assert.equal(await expanded(), "true", "press on the tab bar with a row active");
    assert.deepEqual(await keyState(), { border: "unfocused", bed: "focused", active: -1 }, "after a press on the tab bar with a row active");
    // A press outside the scope, on the caption under it: the menu stays open.
    await pressOn("caption");
    assert.equal(await expanded(), "true", "press outside the scope");

    // A press on the surface's terminal body, outside the card and the menu: the menu closes.
    // The caption click can leave smooth scrolling in flight. Bring the specimen back
    // into view before measuring the press and check where the pointer actually landed.
    await surface.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await settle(page);
    const terminal = surface.locator("[data-terminal-content]");
    await moveTo(page, trigger, "terminal");
    assert.ok(await terminal.evaluate((el) => el.matches(":hover")), "pointer missed the terminal body");
    await page.mouse.down();
    await page.mouse.up();
    await waitExpanded(page, "false");

    // A press on the card's body, off the affordance column: the card lies on the surface, so the menu closes.
    await open();
    await moveTo(page, trigger, "card");
    await page.mouse.down();
    await page.mouse.up();
    await waitExpanded(page, "false");

    // Control for Shift+Esc above: Esc with no modifier, with the menu holding the key focus, closes it.
    await open();
    await page.keyboard.press("Escape");
    await waitExpanded(page, "false");
  });
});

// The open menu's border state, and the index of the row drawn keyboard-active (-1 for none).
const menuState = (trigger) => trigger.evaluate((t) => {
  const menu = t.closest("[data-banner-card]").querySelector('[role="menu"]');
  return {
    expanded: t.getAttribute("aria-expanded"),
    focus: menu ? menu.getAttribute("data-popup-focus") : null,
    active: menu ? [...menu.querySelectorAll("[data-more-row]")].findIndex((r) => r.classList.contains("tasty-menuitem--active")) : null,
  };
});
const HOLDS_KEYS = { expanded: "true", focus: "focused", active: -1 };
// click() opens the menu with no mousedown, so nothing takes the key focus from it.
const openHoldingKeys = async (page, trigger) => {
  await trigger.evaluate((t) => t.click());
  await waitExpanded(page, "true");
  await settle(page);
  assert.deepEqual(await menuState(trigger), HOLDS_KEYS, "menu just opened");
};

test("the first frame of the open menu draws the menu focused and the terminal unfocused", { timeout: PAGE_MS }, async (t) => {
  await withTrigger(t, async (page, trigger) => {
    // A guard: the specimen draws both from the hook's one value, so no known code fails here.
    const read = (open) => trigger.evaluate((t, open) => new Promise((resolve) => {
      const measure = () => {
        const menu = t.closest("[data-banner-card]").querySelector('[role="menu"]');
        const term = t.closest("[data-banner-surface]").querySelector("[data-terminal-content]");
        return { focus: menu ? menu.getAttribute("data-popup-focus") : null, color: getComputedStyle(term).color };
      };
      if (!open) { resolve(measure()); return; }
      t.click();
      requestAnimationFrame(() => resolve(measure()));
    }), open);
    const closed = await read(false);
    const first = await read(true);
    await settle(page);
    const settled = await read(false);
    assert.equal(closed.focus, null, "menu before it opens");
    assert.equal(first.focus, "focused", "menu in the first frame");
    assert.notEqual(first.color, closed.color, "terminal ink in the first frame is still the focused one");
    assert.deepEqual(first, settled, "first frame against the settled one");
  });
});

test("Tab into a row marks it only while the menu holds the key focus", { timeout: PAGE_MS }, async (t) => {
  await withTrigger(t, async (page, trigger) => {
    const tabToRow = async () => {
      for (let i = 0; i < 5; i++) {
        await page.keyboard.press("Tab");
        if (await page.evaluate(() => document.activeElement.hasAttribute("data-more-row"))) { await settle(page); return; }
      }
      assert.fail("Tab reached no menu row");
    };
    // Control: with the key focus, the row Tab reaches is keyboard-active.
    await openHoldingKeys(page, trigger);
    await tabToRow();
    assert.deepEqual(await menuState(trigger), { ...HOLDS_KEYS, active: 0 }, "Tab with the key focus held");

    // A press on the tab bar takes the key focus and leaves the menu open.
    const tabBar = trigger.locator("xpath=ancestor::*[@data-banner-surface][1]/preceding-sibling::*[1]");
    const height = await tabBar.evaluate((el) => el.clientHeight);
    await tabBar.click({ position: { x: 4, y: height / 2 } });
    await settle(page);
    const released = { expanded: "true", focus: "unfocused", active: -1 };
    assert.deepEqual(await menuState(trigger), released, "after a press on the tab bar");
    await tabToRow();
    assert.deepEqual(await menuState(trigger), released, "Tab with the key focus let go");
  });
});

test("Esc closes the menu that holds the key focus with the page's focus outside the card", { timeout: PAGE_MS }, async (t) => {
  await withTrigger(t, async (page, trigger) => {
    await openHoldingKeys(page, trigger);
    await trigger.evaluate((button) => {
      const outside = document.createElement("button");
      outside.id = "banner-more-outside";
      outside.textContent = "outside";
      button.closest("[data-banner-surface]").parentElement.after(outside);
    });
    const outside = page.locator("#banner-more-outside");
    await outside.focus();
    await page.keyboard.press("Shift+Escape");
    await settle(page);
    assert.deepEqual(await menuState(trigger), HOLDS_KEYS, "Shift+Esc");
    // The Esc that cancels an input method's composition belongs to the input method.
    await outside.evaluate((el) => el.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", isComposing: true, bubbles: true, cancelable: true })));
    await settle(page);
    assert.deepEqual(await menuState(trigger), HOLDS_KEYS, "Esc while composing");
    await page.keyboard.press("Escape");
    await waitExpanded(page, "false");
    assert.ok(await outside.evaluate((el) => el === document.activeElement), "Esc moved the focus off the outside control");

    // With no layer over the menu, a held Esc closes it once and does nothing else.
    await openHoldingKeys(page, trigger);
    await outside.focus();
    await holdEscape(page);
    await page.keyboard.up("Escape");
    await settle(page);
    assert.deepEqual([await menuState(trigger), await outside.evaluate((el) => el === document.activeElement)],
      [{ expanded: "false", focus: null, active: null }, true], "after a held Esc with only the menu open");
  });
});

// Presses Esc and keeps it down: a key already down repeats. The caller releases it.
const holdEscape = async (page) => {
  await page.keyboard.down("Escape");
  for (let i = 0; i < 3; i++) await page.keyboard.down("Escape");
  await settle(page);
};

// One Esc, held down, closes only the site layer opened over the menu; the menu stays open and keeps the key focus.
const escClosesLayer = async (page, trigger, isOpen, name) => {
  assert.equal(await isOpen(), true, `${name} did not open`);
  assert.deepEqual(await menuState(trigger), HOLDS_KEYS, `menu under the open ${name}`);
  await holdEscape(page);
  assert.equal(await isOpen(), false, `${name} while the first Esc is held`);
  assert.deepEqual(await menuState(trigger), HOLDS_KEYS, `menu while the Esc that closed the ${name} is held`);
  await page.keyboard.up("Escape");
  await settle(page);
  assert.deepEqual(await menuState(trigger), HOLDS_KEYS, `menu after the Esc that closed the ${name}`);
};

test("Esc closes the site's search results before the banner menu", { timeout: PAGE_MS }, async (t) => {
  await withTrigger(t, async (page, trigger) => {
    const input = page.locator("#site-search");
    await openHoldingKeys(page, trigger);
    await input.focus();
    await page.keyboard.type("banner");
    await page.locator(".search__results[data-open]").waitFor({ state: "attached" });
    await escClosesLayer(page, trigger, () => page.locator(".search__results").evaluate((el) => el.hasAttribute("data-open")), "search results");
    // Chromium clears a search field on Esc; the page keeps that.
    assert.equal(await input.inputValue(), "", "search text after Esc");
    assert.equal(await input.evaluate((el) => el === document.activeElement), false, "Esc left the focus in the search field");
    await page.keyboard.press("Escape");
    await waitExpanded(page, "false");

    // With no results open the field has nothing to close, so its Esc reaches the menu.
    await openHoldingKeys(page, trigger);
    await input.focus();
    await page.keyboard.press("Escape");
    await waitExpanded(page, "false");
  });
});

test("Esc on a search result link closes the site's search results before the banner menu", { timeout: PAGE_MS }, async (t) => {
  await withTrigger(t, async (page, trigger) => {
    const input = page.locator("#site-search");
    const results = page.locator(".search__results");
    await openHoldingKeys(page, trigger);
    await input.focus();
    // "banner" matches nothing in the search index, so it would give no link to focus.
    await page.keyboard.type("terminal");
    await page.locator(".search__results[data-open] a").first().waitFor({ state: "attached" });
    await page.keyboard.press("Tab");
    await settle(page);
    assert.ok(await page.evaluate(() => document.activeElement.matches(".search__results a")), "Tab did not reach a result link");
    assert.deepEqual(await menuState(trigger), HOLDS_KEYS, "menu after Tab to a result link");
    await escClosesLayer(page, trigger, () => results.evaluate((el) => el.hasAttribute("data-open")), "search results");
    assert.equal(await results.evaluate((el) => el.contains(document.activeElement)), false, "Esc left the focus in the closed results");
    assert.equal(await input.inputValue(), "terminal", "search text after Esc on a result link");
    await page.keyboard.press("Escape");
    await waitExpanded(page, "false");
  });
});

test("Esc closes the site's language menu before the banner menu", { timeout: PAGE_MS }, async (t) => {
  await withTrigger(t, async (page, trigger) => {
    await openHoldingKeys(page, trigger);
    await page.locator(".lang-switch summary").focus();
    await page.keyboard.press("Enter");
    await escClosesLayer(page, trigger, () => page.locator(".lang-switch").evaluate((el) => el.open), "language menu");
    await page.keyboard.press("Escape");
    await waitExpanded(page, "false");
  });
});

test("Esc closes the site's drawer before the banner menu", { timeout: PAGE_MS }, async (t) => {
  await withTrigger(t, async (page, trigger) => {
    await openHoldingKeys(page, trigger);
    await page.locator(".menu-btn").focus();
    await page.keyboard.press("Enter");
    await escClosesLayer(page, trigger, () => page.evaluate(() => document.body.hasAttribute("data-nav-open")), "drawer");
    await page.keyboard.press("Escape");
    await waitExpanded(page, "false");
  }, { width: 390, height: 844 });
});
