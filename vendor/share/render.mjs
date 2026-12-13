// Renders the share images: node vendor/share/render.mjs
//
// Each tasty-share-<lang>.html becomes a 1200x630 PNG beside it. The PNG is committed, so the site needs no browser or font.
// The title must come from its language's named font. Any other face means the machine lacks it, and the run stops without writing.
// Each line of the title is one span and must stay one line inside the title pane: a wrap, or a line whose text runs past the
// pane's content edge, stops the run too. The edge is the pane's, not the title's, because the title box grows with a line it cannot break.
// Browser: CHROMIUM_PATH, else the Playwright browser.

import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import { launchBrowser } from "../../scripts/lib/browser-launch.mjs";

const here = dirname(fileURLToPath(import.meta.url));
// Han and kana take the regional forms of their language, so ja and zh-Hans have their own region of the family.
const FONTS = {
  en: "NotoSansCJKkr-Bold",
  ko: "NotoSansCJKkr-Bold",
  ja: "NotoSansCJKjp-Bold",
  "zh-Hans": "NotoSansCJKsc-Bold",
};
const WIDTH = 1200;
const HEIGHT = 630;

const browser = await launchBrowser({ executablePath: process.env.CHROMIUM_PATH || chromium.executablePath() });

try {
  const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
  const cdp = await page.context().newCDPSession(page);
  for (const [lang, FONT] of Object.entries(FONTS)) {
    await page.goto(pathToFileURL(join(here, `tasty-share-${lang}.html`)).href, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);

    await cdp.send("DOM.enable");
    await cdp.send("CSS.enable");
    const { root } = await cdp.send("DOM.getDocument");
    // One call covers a node's own text, not all of its descendants, so ask for each.
    const { nodeIds } = await cdp.send("DOM.querySelectorAll", { nodeId: root.nodeId, selector: "h1, h1 *" });
    const fonts = (await Promise.all(nodeIds.map((nodeId) => cdp.send("CSS.getPlatformFontsForNode", { nodeId })))).flatMap((r) => r.fonts);
    const wrong = fonts.filter((f) => f.postScriptName !== FONT);
    if (fonts.length === 0 || wrong.length > 0) {
      throw new Error(`${lang}: the title must use only ${FONT}, got ${JSON.stringify(wrong)}`);
    }

    const lines = await page.evaluate(() => {
      const h1 = document.querySelector("h1");
      const lineHeight = parseFloat(getComputedStyle(h1).lineHeight);
      const pane = h1.closest(".title-pane");
      const paneStyle = getComputedStyle(pane);
      const edge = pane.getBoundingClientRect().right - parseFloat(paneStyle.borderRightWidth) - parseFloat(paneStyle.paddingRight);
      return [...h1.querySelectorAll(":scope > span")].map((s) => {
        const text = document.createRange();
        text.selectNodeContents(s);
        const height = s.getBoundingClientRect().height;
        const right = text.getBoundingClientRect().right;
        return { text: s.textContent, height, right, edge, fits: height === lineHeight && right <= edge };
      });
    });
    const broken = lines.filter((l) => !l.fits);
    if (lines.length === 0 || broken.length > 0) throw new Error(`${lang}: each title line must fit on one line, got ${JSON.stringify(broken)}`);

    const size = await page.evaluate(() => ({ w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight }));
    if (size.w !== WIDTH || size.h !== HEIGHT) throw new Error(`${lang}: the page is ${size.w}x${size.h}`);

    const path = join(here, `tasty-share-${lang}.png`);
    await page.screenshot({ path });
    console.log(`${lang}: ${FONT}, ${fonts.length} runs and ${lines.length} lines checked`);
  }
} finally {
  await browser.close();
}
