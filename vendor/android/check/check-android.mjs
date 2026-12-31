/**
 * Measures what npm run check-contrast leaves out: the inside of the Android gallery's specimens. That check measures
 * specimens only under design/gallery and its fixed specimen routes, and its site pass skips [data-gallery-page].
 *
 *   npm run build && node vendor/android/check/check-android.mjs [--dist <dir>] [--json <file>]
 *
 * Opens every built page under android-gallery/, on each language path, in Mocha and Latte, wide and narrow. Fails on a
 * page error, a page that does not finish mounting, page-level horizontal scroll, no noindex in the head,
 * anything but one [data-gallery-page], a contract on that wrapper,
 * nothing measured in it, an ink below its grade, a frozen cell that differs from its contract row or has none, a frozen cell whose
 * data-parts the measure rejects, an unknown exempt id, or text cut by the top or bottom edge of a box that scrolls or
 * clips, or a box that scrolls vertically outside a scroll specimen (see findClipped).
 *
 * The specimens are measured by measureGallery from scripts/contrast-gallery.mjs, the same function npm run
 * check-contrast runs on the desktop gallery, with the same arguments, so its rules are not copied here.
 */
import { createServer } from "node:http";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { BASE } from "../../../src/lib/base.mjs";
import { PART_MAP } from "../../gallery/parts/part-map.js";
import { CHECK_LOCALE } from "../../../scripts/contrast-site.mjs";
import { measureGallery } from "../../../scripts/contrast-gallery.mjs";
import { installPageLib, stylesSettled } from "../../../scripts/contrast-page.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const args = process.argv.slice(2);
const argOf = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const dist = resolve(argOf("--dist") ?? join(root, "dist"));
const ROUTE = "android-gallery";
const THEMES = ["mocha", "latte"];
const VIEWPORTS = [{ name: "wide", width: 1440, height: 1000 }, { name: "narrow", width: 390, height: 844 }];

function stop(message) {
  console.error(message);
  process.exit(2);
}

// Every built page under the route, on each language path. Which folders hold it comes from the build, not from a list.
function routePages() {
  const pages = [];
  const walk = (dir, rel) => {
    for (const name of readdirSync(dir).sort()) {
      const next = rel ? `${rel}/${name}` : name;
      if (!statSync(join(dir, name)).isDirectory()) {
        if (name === "index.html" && `/${rel}/`.includes(`/${ROUTE}/`)) pages.push(`${rel}/`);
      } else if (next !== "_astro") walk(join(dir, name), next);
    }
  };
  walk(dist, "");
  return pages;
}

const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png" };
function serve() {
  const prefix = BASE.replace(/\/$/, "");
  const server = createServer((req, res) => {
    let path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (prefix && path.startsWith(prefix)) path = path.slice(prefix.length);
    let file = join(dist, path);
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (!existsSync(file)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": MIME[extname(file)] || "application/octet-stream" });
    res.end(readFileSync(file));
  });
  return new Promise((ok) => server.listen(0, "127.0.0.1", () => ok(server)));
}

async function launch() {
  const candidates = [process.env.CHROMIUM_PATH, chromium.executablePath(), "/snap/bin/chromium"].filter(Boolean);
  const executablePath = candidates.find((p) => existsSync(p));
  if (!executablePath) stop(`No browser. Tried: ${candidates.join(", ")}. Set CHROMIUM_PATH.`);
  return chromium.launch({ executablePath });
}

// Astro can clear ssr before React effects mount the audit stages and force the frozen states.
// StateCell marks each direct child aria-hidden when it applies the state. Once all three checks
// pass, watch text as well as elements because the tables fill in values without adding elements.
async function waitForSpecimens(tab) {
  const limit = 120000;
  let pending = "waiting for the first gallery sample";
  async function settle() {
    let last;
    let stable = 0;
    while (stable < 3) {
      const sample = await tab.evaluate(() => {
        const page = document.querySelector("[data-gallery-page]");
        const islands = document.querySelectorAll("astro-island[ssr]").length;
        const stages = document.querySelectorAll("[data-gallery-page] .stage:empty").length;
        const children = document.querySelectorAll('[data-gallery-page] .sg-frozen > :not([aria-hidden="true"])').length;
        const missing = [];
        if (islands) missing.push(`islands with ssr: ${islands}`);
        if (stages) missing.push(`unmounted stages: ${stages}`);
        if (children) missing.push(`frozen cell children without aria-hidden="true": ${children}`);
        return { missing, elements: page?.querySelectorAll("*").length, text: page?.textContent.length };
      });
      pending = sample.missing.join(", ") || "gallery element count or text length not yet stable";
      if (sample.missing.length) stable = 0;
      else if (stable && sample.elements === last.elements && sample.text === last.text) stable += 1;
      else stable = 1;
      last = sample;
      if (stable < 3) await tab.waitForTimeout(250);
    }
    pending = "fonts still loading";
    await tab.evaluate(async () => { await document.fonts.ready; });
    pending = "styles still changing";
    await stylesSettled(tab);
  }
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve(`page did not settle in ${limit / 1000}s: ${pending}`), limit);
  });
  try {
    return await Promise.race([settle(), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

// The gallery shows every row: a specimen draws a popup or list in full, and only a scroll specimen ([data-scroll-specimen],
// the Scrolling spec) shows a list that scrolls. So a box that scrolls vertically outside a scroll specimen is a fault.
// Text cut by the top or bottom edge of a box that scrolls or clips is a fault anywhere, the scroll specimen included,
// because a list that scrolls still shows whole rows. Sideways cuts are left alone: a tab cut at the end of a
// tab row and a terminal line cut at a pane edge are drawn on purpose. Subtrees marked data-audit-exempt are skipped, as
// in the contrast measure: what lies under a scrim is inert. Runs in the page.
function findClipped() {
  const TOL = 0.5;
  const out = [];
  const page = document.querySelector("[data-gallery-page]");
  const clips = (o) => ["auto", "scroll", "hidden", "clip"].includes(o);
  for (const box of page.querySelectorAll("*")) {
    const overflowY = getComputedStyle(box).overflowY;
    if ((overflowY === "auto" || overflowY === "scroll") && box.scrollHeight > box.clientHeight + 1 && !box.closest("[data-scroll-specimen]") && !box.closest("[data-audit-exempt]")) {
      const spec = box.closest("[data-spec]")?.getAttribute("data-spec") ?? "?";
      out.push(`a box scrolls vertically outside a scroll specimen (${box.scrollHeight} in ${box.clientHeight}) at ${spec}`);
    }
  }
  // Each line of text against the band every clipping ancestor leaves visible. Outside the band it is hidden, which is
  // fine; across an edge of the band it is cut.
  const walk = document.createTreeWalker(page, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    const el = node.parentElement;
    if (el.closest("[data-audit-exempt]")) continue;
    const style = getComputedStyle(el);
    if (style.visibility !== "visible" || style.display === "none") continue;
    let top = -Infinity;
    let bottom = Infinity;
    for (let a = el; a && a !== page.parentElement; a = a.parentElement) {
      if (!clips(getComputedStyle(a).overflowY) || a.clientHeight === 0) continue;
      const t = a.getBoundingClientRect().top + a.clientTop;
      top = Math.max(top, t);
      bottom = Math.min(bottom, t + a.clientHeight);
    }
    if (top === -Infinity) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const r of range.getClientRects()) {
      if (r.height === 0 || r.bottom <= top + TOL || r.top >= bottom - TOL) continue;
      if (r.top < top - TOL || r.bottom > bottom + TOL) {
        const spec = el.closest("[data-spec]")?.getAttribute("data-spec") ?? "?";
        const view = el.closest("[data-view]")?.getAttribute("data-view");
        const shown = Math.round(Math.min(r.bottom, bottom) - Math.max(r.top, top));
        out.push(`text cut by a box edge: "${node.textContent.trim().slice(0, 40)}" shows ${shown} of ${Math.round(r.height)} at ${spec}${view ? ` view ${view}` : ""}`);
        break;
      }
    }
  }
  return out;
}

async function measurePage(context, origin, path, args, theme, viewport) {
  const problems = [];
  const tab = await context.newPage();
  tab.on("pageerror", (e) => problems.push(`page error: ${String(e).slice(0, 200)}`));
  await tab.goto(`${origin}/${path}?audit=1`, { waitUntil: "load", timeout: 180000 });
  const unsettled = await waitForSpecimens(tab);
  if (unsettled) {
    problems.push(unsettled);
    await tab.close();
    return { path, theme, viewport: viewport.name, scrollWidth: null, robots: null, measured: null, problems };
  }
  const shape = await tab.evaluate(() => ({
    wrappers: document.querySelectorAll("[data-gallery-page]").length,
    wrapperIsCell: !!document.querySelector("[data-gallery-page][data-contract]"),
    robots: document.head.querySelector('meta[name="robots"]')?.content ?? "",
    scrollWidth: document.documentElement.scrollWidth,
  }));
  if (shape.wrappers !== 1) problems.push(`expected one [data-gallery-page], found ${shape.wrappers}`);
  if (shape.wrapperIsCell) problems.push("[data-gallery-page] is a contract cell, so the measure skips its specimens");
  if (!shape.robots.includes("noindex")) problems.push(`no noindex in the head: "${shape.robots}"`);
  if (shape.scrollWidth > viewport.width) problems.push(`page scrolls sideways: scrollWidth ${shape.scrollWidth} at ${viewport.width}`);
  let m = null;
  if (shape.wrappers === 1) {
    await installPageLib(tab);
    m = await tab.evaluate(measureGallery, { ...args, theme });
    if (m.rows.length + m.text + m.glyph + m.inputs === 0) problems.push("nothing measured");
    m.rows.filter((r) => r.status !== "ok").forEach((r) => problems.push(`${r.status} ${r.contract} ${r.part}: got ${r.got} want ${r.token} on ${r.ground}`));
    m.below.forEach((b) => problems.push(`${b.kind} "${b.text}" ${b.got} on ${b.ground} ${b.ratio} < ${b.grade} at ${b.spec}`));
    m.diagnostics.forEach((d) => problems.push(`invalid data-parts ${JSON.stringify(d.value)} for ${d.contract}|${d.state}|${d.host} at ${d.spec}: ${d.error}`));
    m.badExempt.forEach((b) => problems.push(`unknown exempt id ${b.id} at ${b.spec}`));
    (await tab.evaluate(findClipped)).forEach((c) => problems.push(c));
    // The measure function skips a cell's inside and reads it through its rows, so a cell with no row is not measured at all.
    // measureGallery does not return the cells' keys, so they are read from the page with the selector it uses.
    const keys = await tab.evaluate(() => [...new Set(Array.from(document.querySelectorAll("[data-gallery-page] [data-contract]"), (c) => `${c.dataset.contract}|${c.dataset.state}|${c.dataset.host}`))]);
    const known = new Set(args.rows.map((r) => `${r.component}|${r.state}|${r.host}`));
    keys.filter((k) => !known.has(k)).forEach((k) => problems.push(`frozen cell ${k} has no contract row, so nothing in it is measured`));
  }
  await tab.close();
  return { path, theme, viewport: viewport.name, scrollWidth: shape.scrollWidth, robots: shape.robots, measured: m && { cells: m.cells, rows: m.rows.length, text: m.text, glyph: m.glyph, inputs: m.inputs, svgs: m.svgs, exempt: m.exemptUses, noGrade: m.gradeNone.length, picture: m.picture }, problems };
}

async function run() {
  if (!existsSync(dist)) stop(`No build at ${dist}. Run npm run build first.`);
  const pages = routePages();
  if (pages.length === 0) stop(`No built page under ${ROUTE}/ in ${dist}.`);
  const data = JSON.parse(readFileSync(join(root, "vendor/tokens/ground-ink-rules.json"), "utf8"));
  const noGradeRoles = new Set(data.roles.filter((r) => r.grade === null).map((r) => r.id));
  // The arguments npm run check-contrast passes to measureGallery, built the same way.
  const args = {
    rows: data.components,
    tokens: Object.fromEntries(data.tokens.map((t) => [t.name, t.values])),
    grades: Object.fromEntries(data.roles.map((r) => [r.id, { grade: r.grade, kind: r.kind }])),
    partMap: PART_MAP,
    exemptIds: data.exceptions.filter((e) => e.audit === "subtree").map((e) => e.id),
    noGradeTokens: [...new Set([...data.components, ...data.matrix].filter((r) => noGradeRoles.has(r.role) && r.token).map((r) => r.token))],
  };
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}${BASE.replace(/\/$/, "")}`;
  const browser = await launch();
  const results = [];
  for (const theme of THEMES) {
    for (const viewport of VIEWPORTS) {
      const context = await browser.newContext({ locale: CHECK_LOCALE, viewport: { width: viewport.width, height: viewport.height } });
      await context.addInitScript((name) => localStorage.setItem("tasty-theme", name), theme);
      for (const path of pages) {
        const r = await measurePage(context, origin, path, args, theme, viewport);
        results.push(r);
        const c = r.measured;
        console.log(`${theme} ${viewport.name} /${path}: ${c ? `cells ${c.cells}, rows ${c.rows}, text ${c.text}, shapes ${c.glyph} in ${c.svgs} svgs, inputs ${c.inputs}, no grade ${c.noGrade}, on a picture ${c.picture}` : "not measured"}, scrollWidth ${r.scrollWidth}, problems ${r.problems.length}`);
        r.problems.forEach((p) => console.log(`  ${p}`));
      }
      await context.close();
    }
  }
  await browser.close();
  server.close();
  if (argOf("--json")) writeFileSync(argOf("--json"), JSON.stringify(results, null, 1));
  const bad = results.reduce((sum, r) => sum + r.problems.length, 0);
  console.log(bad > 0 ? `check-android: FAILED, ${bad} problems` : `check-android: passed, ${results.length} passes`);
  process.exit(bad > 0 ? 1 : 0);
}

run();
