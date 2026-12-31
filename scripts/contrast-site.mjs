/**
 * The site's own pages against site.places in tokens/ground-ink-rules.json (RULES.md section 15).
 * Every built page outside the gallery, in the given theme, wide and narrow, then pointer, press, contents, focus and search
 * passes. A page that does not settle fails the check before it is measured.
 *
 * A row fails when its selector finds nothing on any page, when it measures no element, when an element is below its
 * grade, or when an element shows an ink no matching row names. Text no row names is still measured at 4.5, or 3 at
 * display size, and a shape at 3. A gradient is read at its stops and between them (readGradient() in
 * contrast-page.mjs). A family row is one selector shared by several inks, so it only has to show its ink once, and
 * every element under it is still judged at its grade.
 */
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { LANGS } from "../src/lib/langs.mjs";
import { installPageLib, installPaint, pageLib, stylesSettled } from "./contrast-page.mjs";
import { NO_WATCHDOG, tracked } from "./contrast-watchdog.mjs";

const VIEWPORTS = [{ name: "wide", width: 1440, height: 1000 }, { name: "narrow", width: 390, height: 844 }];
const CONCURRENT_TABS = 6;
// A design page in any language that holds a specimen. The site rules skip inside [data-gallery-page], so without exactly one
// of those the specimen would be judged by site rules, or the whole page would stop counting as one.
const SPECIMEN_PAGE = /(?:^|\/)design\/(?:gallery|tokens)\//;

// Rows whose markup no built page has today: it depends on the release, on translation state or on what the guide text
// happens to use. The fixture is the markup those rules style, so a broken rule shows as a wrong ink. Everything else needs
// a real element. Each entry names the rows it stands in for, and the summary prints them.
const FIXTURES = [
  { page: "guide/getting-started/first-look/", at: ".content", rows: ["note-warning", "note-primary"],
    html: `<div class="note"><p>text</p><a href="#content">link</a></div>
<div class="note note--untranslated"><p>text</p></div>` },
  { page: "guide/getting-started/first-look/", at: ".prose", rows: ["prose-minor", "inline-code-link", "quote-link"],
    html: `<h4>Minor</h4><h5>Minor</h5><h6>Minor</h6>
<p><a href="#content"><code>code</code></a></p><blockquote><p>Quote <a href="#content">link</a></p></blockquote>` },
  { page: "", at: ".brand", rows: ["header-version"], html: `<span class="brand__version">v0.0.0</span>` },
];
export const FIXTURE_ROWS = FIXTURES.flatMap((f) => f.rows);
const injectFixtures = (tab, page) => Promise.all(FIXTURES.filter((f) => f.page === page).map((f) => tab.evaluate(
  ({ at, html }) => document.querySelector(at).insertAdjacentHTML("beforeend", html), { at: f.at, html: f.html })));
// The landing window starts on its third tab. The other two hold the rest of the drawn lines.
const LANDING_PAGES = LANGS.map((row) => row.landing);
const LANDING_TABS = ["claude · release", "README.md"];
// The focus pages of each width. At 390px the landing window's Markdown scroll box overflows and becomes a Tab stop.
export const FOCUS_PAGES = { wide: ["", "guide/getting-started/first-look/", "guide/customize/settings/"], narrow: [""] };
// The scroll frames each focus page must reach, by the focus row's selectors for them. After the first TAB_STOPS stops the
// walk goes on, measuring frames only, until every one listed has been measured or FRAME_TAB_LIMIT stops have passed.
// The landing window's status bar buttons sit past those stops at its clipped bottom edge. The walk drops a selector
// once it has measured one stop of it, so the palette chip and the theme toggle each have their own.
const STATUS_BUTTONS = [".window .shell__status button:first-of-type", ".window .shell__status button:last-of-type"];
export const FOCUS_FRAMES = {
  wide: {
    "": STATUS_BUTTONS,
    "guide/getting-started/first-look/": [".table-wrap", ".anat-window"],
    "guide/customize/settings/": [".anat-settings", ".table-wrap", "pre.astro-code"],
  },
  narrow: { "": [".window .tasty-scroll", ".window .shell__tabs .tasty-tab", ...STATUS_BUTTONS] },
};
const FRAME_TAB_LIMIT = 120;
const SEARCH_PAGE = "guide/";
const DRAWER_PAGES = ["", "guide/", "design/"];
const TAB_STOPS = 14;
// The contents list marks its current entry from an IntersectionObserver whose band sits under the header, so whether a
// page shows one where it opens depends on where its first heading falls, which differs between Chromium builds. The
// rows of that entry (TOC_CURRENT) are left out of every other pass and measured on TOC_PAGE, with a heading scrolled
// into the band, as the pass "<page> [toc]" (measureToc()).
const TOC_CURRENT = ".toc a[data-active]";
export const TOC_PAGE = "guide/help/troubleshooting/";
// Where the scrolled heading's top is put: under the 72px header margin of the observer band in site.js.
const TOC_HEADING_TOP = 100;

// Specimen pages outside design/gallery. They are measured like a gallery page and do not count as one.
export const SPECIMEN_ROUTES = [{ key: "tokens", path: "design/tokens/" }];
// A listed entry that cannot be followed is not a page: a link to nothing (ENOENT), a link through a file (ENOTDIR) or a
// link loop (ELOOP). Any other error, such as EACCES, is thrown.
const SKIPPED = new Set(["ENOENT", "ENOTDIR", "ELOOP"]);
function statOrNull(path) {
  try {
    // bigint, so two large inode numbers cannot round to the same Number in the ancestor check below.
    return statSync(path, { bigint: true });
  } catch (error) {
    if (SKIPPED.has(error.code)) return null;
    throw error;
  }
}
const isFile = (path) => statOrNull(path)?.isFile() === true;

// The built gallery pages: the foundations page first, then each folder under design/gallery with a built index.html in name
// order, then the specimen routes. The foundations page and the specimen routes must be built, so any of them without an
// index.html file is listed in missing. pages is null when design/gallery itself is not built. readdir lists a folder; the
// tests give one that returns names out of order (contrast-site.test.mjs).
export function galleryPages(dist, { readdir = readdirSync } = {}) {
  const dir = join(dist, "design/gallery");
  if (!statOrNull(dir)?.isDirectory()) return { pages: null, missing: [] };
  const required = [{ key: "foundations", path: "design/gallery/" }, ...SPECIMEN_ROUTES];
  const missing = required.filter((p) => !isFile(join(dist, p.path, "index.html"))).map((p) => p.path);
  const sub = [];
  for (const name of readdir(dir).sort()) {
    const path = join(dir, name);
    if (statOrNull(path)?.isDirectory() && isFile(join(path, "index.html"))) sub.push({ key: name, path: `design/gallery/${name}/` });
  }
  return { pages: [required[0], ...sub, ...SPECIMEN_ROUTES], missing };
}

// The built site pages, as paths under dist. A link back to a folder the walk is already inside (such as `loop -> .`) is
// not entered, so the walk ends; a link to any other folder is walked under the link's own path too. readdir as in
// galleryPages().
export function sitePages(dist, { readdir = readdirSync } = {}) {
  const pages = [];
  const idOf = (stat) => `${stat.dev}:${stat.ino}`;
  const walk = (dir, rel, above) => {
    for (const name of readdir(dir).sort()) {
      const path = join(dir, name);
      const next = rel ? `${rel}/${name}` : name;
      const stat = statOrNull(path);
      if (stat === null) continue;
      if (stat.isDirectory()) {
        if (next !== "design/gallery" && next !== "_astro" && !above.has(idOf(stat))) walk(path, next, new Set([...above, idOf(stat)]));
      } else if (name === "index.html") pages.push(rel ? `${rel}/` : "");
    }
  };
  if (existsSync(dist)) walk(dist, "", new Set([idOf(statSync(dist, { bigint: true }))]));
  return pages;
}

export function siteRules(data) {
  const rows = data.site.places;
  const bySelector = new Map();
  rows.forEach((r) => bySelector.set(`${r.kind} ${r.selector}`, (bySelector.get(`${r.kind} ${r.selector}`) || 0) + 1));
  const family = new Set(rows.filter((r) => bySelector.get(`${r.kind} ${r.selector}`) > 1 || r.selector === "a" || r.selector.startsWith(".shell ")).map((r) => r.id));
  const grades = data.site.grades;
  const tokens = Object.fromEntries(data.tokens.map((t) => [t.name, t.values]));
  const exemptIds = data.exceptions.filter((e) => e.audit === "subtree").map((e) => e.id);
  const noGradeRoles = new Set(data.roles.filter((r) => r.grade === null).map((r) => r.id));
  const noGradeNames = [...new Set([...data.components, ...data.matrix].filter((r) => noGradeRoles.has(r.role) && r.token).map((r) => r.token))];
  // The values, per theme: a page compares paint, and another theme's disabled value is an ordinary ink here.
  const noGrade = (theme) => noGradeNames.map((name) => tokens[name] && tokens[name][theme]).filter(Boolean);
  return { rows, family, grades, tokens, exemptIds, noGrade };
}

export function emptySiteTally(rules) {
  return {
    pages: 0, text: 0, glyph: 0, inputs: 0, svgs: 0, pseudo: 0, paintServer: 0, sideUnder: 0, sideUnknown: 0, below: [], picture: [], badExempt: [], exemptUses: {}, gradeNone: {},
    rows: Object.fromEntries(rules.rows.map((r) => [r.id, { found: 0, measured: 0, inkHits: 0, below: [], mismatch: [], notes: [] }])),
    altsFound: {}, errors: [], passes: {}, focusMissing: [], focusFrames: [], focusClipped: [],
  };
}

function mergeScan(t, s, page, viewport) {
  t.text += s.text; t.glyph += s.glyph; t.inputs += s.inputs; t.svgs += s.svgs; t.pseudo += s.pseudo; t.paintServer += s.paintServer; t.sideUnder += s.sideUnder; t.sideUnknown += s.sideUnknown;
  s.below.forEach((b) => t.below.push({ ...b, page, viewport }));
  s.picture.forEach((b) => t.picture.push({ ...b, page, viewport }));
  s.badExempt.forEach((b) => t.badExempt.push({ ...b, page }));
  for (const [id, n] of Object.entries(s.exemptUses)) t.exemptUses[id] = (t.exemptUses[id] || 0) + n;
  for (const [why, n] of Object.entries(s.gradeNone)) t.gradeNone[why] = (t.gradeNone[why] || 0) + n;
}

// A row that read several svg paints keeps the lowest one as low: a below record shows that paint, a wrong ink record
// the first paint off the token (see judgeInks in contrast-page.mjs).
// low is not written to the report, nor otherRow: it only decides whether a wrong ink is recorded (mergeRow).
export const belowRecord = ({ low, otherRow, ...rec }) => (low ? { ...rec, ...low } : rec);
export const mismatchRecord = ({ low, otherRow, ...rec }) => rec;
const inksNote = (b) => (b.inks === undefined ? "" : ` (${b.inks} paints, ${b.off} off the token)`);

function mergeRow(t, rules, res, page, viewport) {
  const row = t.rows[res.id];
  row.found += res.found.length;
  row.measured += res.measured;
  row.inkHits += res.inkHits;
  res.results.forEach((r) => {
    const rec = { ...r, page, viewport };
    if (r.below) row.below.push(belowRecord(rec));
    if (!r.inkOk && !r.otherRow && !rules.family.has(res.id)) row.mismatch.push(mismatchRecord(rec));
    if (r.picture) t.picture.push({ at: r.at, text: res.id, page, viewport });
  });
}

// Aims at one alternative of a pointer row, puts the pointer there (and holds it down for a press row) and reads the row
// (measureAimed in contrast-page.mjs). Null when the page has nothing to aim at; otherwise rec.found counts the element.
export async function measurePointer(tab, rec, row, alt, rules, theme) {
  const point = await tab.evaluate((a) => window.__contrast.aim(a), alt);
  if (!point) return null;
  rec.found += 1;
  await tab.mouse.move(point.x, point.y);
  if (row.state === "press") await tab.mouse.down();
  await stylesSettled(tab);
  if (row.kind !== "edge") await installPaint(tab);
  const r = await tab.evaluate(({ row: x, tokens, name }) => window.__contrast.measureAimed(x, tokens, name), { row, tokens: rules.tokens, name: theme });
  if (row.state === "press") { await tab.mouse.move(0, 0); await tab.mouse.up(); }
  return r;
}

// Adds one measured reading of a pointer or focus row to its row. raw keeps the reading's own fields in the records, as
// the drawer and language list passes write them. A ground with a picture in it is recorded as a rest row's is (mergeRow).
export function recordReading(t, row, r, page, viewport, raw = false) {
  const rec = t.rows[row.id];
  rec.measured += 1;
  if (r.inkOk) rec.inkHits += 1;
  const at = { ...r, page, viewport };
  if (r.below) rec.below.push(raw ? at : belowRecord(at));
  if (!r.inkOk) rec.mismatch.push(raw ? at : mismatchRecord(at));
  if (r.picture) t.picture.push({ at: r.at, text: row.id, page, viewport });
}

const needsScanArgs = (rules, theme) => ({ exemptIds: rules.exemptIds, noGradeInks: rules.noGrade(theme), grades: rules.grades });
const tocCurrent = (r) => r.selector.includes(TOC_CURRENT);
// The rest and selected rows a page shows where it opens. The current contents entry is measured by measureToc() only.
export const restRows = (rules) => rules.rows.filter((r) => (r.state === "rest" || r.state === "selected") && !tocCurrent(r));
export const tocRows = (rules) => rules.rows.filter(tocCurrent);

// Measures the rest state of what a loaded tab shows. A gallery page comes here too, for the chrome around its specimens.
export async function measureRest(tab, t, rules, theme, page, viewport) {
  await stylesSettled(tab);
  await installPageLib(tab);
  await installPaint(tab);
  const rows = restRows(rules);
  const args = { rows, allRows: rules.rows, family: [...rules.family], tokens: rules.tokens, theme, scanArgs: needsScanArgs(rules, theme) };
  const m = await tab.evaluate(({ rows: list, allRows, family, tokens, theme: name, scanArgs }) => {
    const lib = window.__contrast;
    return { rows: lib.measureRows(list, allRows, family, tokens, name), scan: lib.scan(document.body, scanArgs) };
  }, args);
  t.pages += 1;
  mergeScan(t, m.scan, page, viewport);
  m.rows.forEach((res) => mergeRow(t, rules, res, page, viewport));
  // Per pass, so two runs of one build can be compared in the --json report.
  t.passes[`${page} [${viewport}]`] = { text: m.scan.text, glyph: m.scan.glyph, inputs: m.scan.inputs, rows: m.rows.reduce((sum, res) => sum + res.measured, 0) };
}

// Scrolls the first heading the contents list links to into the observer band, waits for the list to mark an entry
// current, then measures the contents rows of that entry. The other rows are still the rows a reading can belong to
// (allRows), so the plain contents row keeps its exemption on the current entry's ink.
export async function measureToc(tab, t, rules, theme, page) {
  const rows = tocRows(rules);
  if (rows.length === 0) return;
  const placed = await tab.evaluate((top) => {
    const link = [...document.querySelectorAll(".toc a")].find((a) => (a.getAttribute("href") || "").startsWith("#"));
    const heading = link && document.getElementById(decodeURIComponent(link.getAttribute("href").slice(1)));
    if (!heading) return false;
    window.scrollTo({ top: heading.getBoundingClientRect().top + window.scrollY - top, behavior: "instant" });
    return true;
  }, TOC_HEADING_TOP);
  if (!placed) { t.errors.push(`${page}: no heading the contents list links to`); return; }
  await tab.waitForSelector(TOC_CURRENT, { timeout: 10000 });
  await stylesSettled(tab);
  await installPageLib(tab);
  await installPaint(tab);
  const m = await tab.evaluate(({ rows: list, allRows, family, tokens, theme: name }) => ({ rows: window.__contrast.measureRows(list, allRows, family, tokens, name) }),
    { rows, allRows: rules.rows, family: [...rules.family], tokens: rules.tokens, theme });
  m.rows.forEach((res) => mergeRow(t, rules, res, page, "toc"));
  t.passes[`${page} [toc]`] = { text: 0, glyph: 0, inputs: 0, rows: m.rows.reduce((sum, res) => sum + res.measured, 0) };
}

async function tocPass(env, origin, t, rules, theme) {
  if (tocRows(rules).length === 0) return;
  await withTab(env, `toc ${placeOf(TOC_PAGE)}`, async (tab) => {
    try {
      await openPage(tab, origin, TOC_PAGE, env.settleMs);
      await measureToc(tab, t, rules, theme, TOC_PAGE);
    } catch (e) {
      t.errors.push(`${TOC_PAGE}: ${String(e).slice(0, 200)}`);
    }
    await tab.close();
  });
}

// Each poll counts as progress for the watchdog, so settling needs its own deadline.
export const SETTLE_LIMIT_MS = 120000;
export const SETTLE_SAMPLES = 3;

function settleSample({ root, pending }) {
  const scope = root ? document.querySelector(root) : document;
  return {
    pending: document.querySelectorAll(pending).length,
    elements: scope.querySelectorAll("*").length,
    text: (root ? scope : document.body).textContent.length,
    fonts: document.fonts.status,
  };
}

// React can commit the same placeholder tree twice before Stage effects run. Count only
// complete samples, polling font status too so a font load cannot hold the wait open.
export async function settlePage(tab, { root, pending, intervalMs, limitMs = SETTLE_LIMIT_MS, now = () => performance.now() }) {
  const deadline = now() + limitMs;
  let last = null, consecutive = 0;
  for (;;) {
    const sample = await tab.evaluate(settleSample, { root, pending });
    const remaining = deadline - now();
    if (sample.pending !== 0 || sample.fonts !== "loaded") consecutive = 0;
    else if (last && sample.elements === last.elements && sample.text === last.text) consecutive += 1;
    else consecutive = 1;
    if (remaining >= 0 && consecutive === SETTLE_SAMPLES) return null;
    if (remaining <= 0) {
      const reason = sample.pending ? `${sample.pending} pending islands or stages`
        : sample.fonts !== "loaded" ? "fonts still loading" : "element or text count still changing";
      return `did not settle in ${limitMs / 1000}s: ${reason}`;
    }
    last = sample;
    await tab.waitForTimeout(Math.min(intervalMs, remaining));
  }
}

const urlOf = (origin, page) => `${origin}/${page}`;

// The language every check context reports. The root page sends a browser whose language matches another landing to that
// landing, so without it the check would measure the browser's language there instead of the default one.
export const CHECK_LOCALE = "en-US";

// Opens page, waits for it to settle, then fails when the document it settled on has another path, so a page that sends
// the browser elsewhere, at load or later, is never counted under its own name. Every pass opens its pages through here.
async function openPage(tab, origin, page, settleMs) {
  const asked = urlOf(origin, page);
  await tab.goto(asked, { waitUntil: "load", timeout: 120000 });
  await tab.waitForLoadState("networkidle", { timeout: 60000 }).catch(() => {});
  // Offscreen stages on other language paths stay pending without ?audit=1.
  const unsettled = await settlePage(tab, { pending: "astro-island[ssr]", intervalMs: 150, limitMs: settleMs });
  if (unsettled !== null) throw new Error(`${new URL(asked).pathname} ${unsettled}`);
  const got = new URL(tab.url()).pathname;
  if (got !== new URL(asked).pathname) throw new Error(`asked for ${new URL(asked).pathname}, the page went to ${got}`);
}
const placeOf = (page) => page || "/";

// Opens a tab as one in-flight entry of the watchdog, from before newPage until the pass is done with it. The pass sets
// where.at as it moves, so the entry names the page and step it is on. Returns false, opening nothing, once the
// watchdog has expired.
async function withTab(env, at, fn) {
  const where = { at };
  const label = () => `${env.base} ${where.at}`;
  const handle = env.watchdog.begin(`${label()} newPage`);
  if (env.watchdog.expired) return false;
  try {
    const tab = tracked(await env.context.newPage(), env.watchdog, handle, label);
    await fn(tab, where);
  } finally {
    handle.end();
  }
  return true;
}

const { alternatives } = pageLib();
const pointerRows = (rules) => rules.rows.filter((r) => r.state === "hover" || r.state === "press");

// Keeps, for each pointer row alternative, the page that shows it and comes first in the page list, so the page does not
// depend on which tab finished first. The root page is "", which counts as found.
export function recordFound(altsFound, keys, page, rankOf) {
  for (const key of keys) {
    if (!Object.hasOwn(altsFound, key) || rankOf(page) < rankOf(altsFound[key])) altsFound[key] = page;
  }
}

// The found alternatives in rule row order, and within a row in the order of its selector's alternatives. Keys no row
// names keep their place after those. The pointer pass visits them in this order and the --json report lists them so.
export function orderFound(altsFound, rows) {
  const ordered = {};
  for (const row of rows) {
    for (const alt of alternatives(row.selector)) {
      const key = `${row.id}\n${alt}`;
      if (Object.hasOwn(altsFound, key)) ordered[key] = altsFound[key];
    }
  }
  for (const key of Object.keys(altsFound)) if (!Object.hasOwn(ordered, key)) ordered[key] = altsFound[key];
  return ordered;
}

// Records which page shows each pointer row's element, since most pages do not have all of them (recordFound).
export async function recordAlts(tab, t, rules, page, rankOf) {
  await installPageLib(tab);
  const found = await tab.evaluate((list) => {
    const lib = window.__contrast;
    const candidate = (el) => {
      if (lib.visible(el)) return true;
      const parent = el.parentElement;
      // Only the first summary sits outside a details body's slot.
      return parent && (!lib.inClosedSlot(parent) || el.matches("summary:first-of-type")) && lib.visible(parent);
    };
    return list.flatMap((row) => lib.alternatives(row.selector).filter((alt) => lib.pick(alt).some(candidate)).map((alt) => `${row.id}\n${alt}`));
  }, pointerRows(rules));
  recordFound(t.altsFound, found, page, rankOf);
}

async function restPass(env, origin, pages, t, rules, theme, viewport) {
  const queue = [...pages];
  const rank = new Map(pages.map((page, i) => [page, i]));
  const rankOf = (page) => rank.get(page);
  const worker = async () => {
    for (;;) {
      if (env.watchdog.check()) return;
      const page = queue.shift();
      if (page === undefined) return;
      await withTab(env, `rest ${placeOf(page)}`, async (tab, where) => {
        tab.on("pageerror", (e) => t.errors.push(`${page}: ${String(e).slice(0, 200)}`));
        try {
          await openPage(tab, origin, page, env.settleMs);
          if (SPECIMEN_PAGE.test(page)) {
            const found = await tab.locator("[data-gallery-page]").count();
            if (found !== 1) t.errors.push(`${page}: expected one [data-gallery-page], found ${found}`);
          }
          await injectFixtures(tab, page);
          await measureRest(tab, t, rules, theme, page, viewport);
          if (viewport === "wide") await recordAlts(tab, t, rules, page, rankOf);
          if (viewport === "wide" && LANDING_PAGES.includes(page)) {
            for (const title of LANDING_TABS) {
              where.at = `rest ${placeOf(page)} tab ${title}`;
              await tab.getByText(title, { exact: true }).first().click();
              await measureRest(tab, t, rules, theme, page, `${viewport}, tab ${title}`);
            }
          }
        } catch (e) {
          t.errors.push(`${page}: ${String(e).slice(0, 200)}`);
        }
        await tab.close();
      });
    }
  };
  await Promise.all(Array.from({ length: CONCURRENT_TABS }, worker));
  if (viewport === "wide") t.altsFound = orderFound(t.altsFound, pointerRows(rules));
}

async function pointerPass(env, origin, t, rules, theme) {
  const rows = rules.rows.filter((r) => r.state === "hover" || r.state === "press");
  await withTab(env, "pointer (no page)", async (tab, where) => {
    let at = null;
    for (const row of rows) {
      if (row.selector.includes(".search__results") || row.selector.includes(".lang-switch__menu")) continue;
      const rec = t.rows[row.id];
      const alts = Object.keys(t.altsFound).filter((k) => k.startsWith(`${row.id}\n`));
      for (const [n, key] of alts.entries()) {
        const alt = key.split("\n")[1];
        const page = t.altsFound[key];
        where.at = `pointer ${placeOf(page)} ${row.id} alt ${n + 1}`;
        if (at !== page) {
          await openPage(tab, origin, page, env.settleMs);
          await injectFixtures(tab, page);
          await installPageLib(tab);
          at = page;
        }
        const r = await measurePointer(tab, rec, row, alt, rules, theme);
        if (!r) continue;
        if (!r.reached) rec.notes.push(`pointer did not reach ${alt} on ${page}`);
        if (!r.measured) continue;
        recordReading(t, row, r, page, row.state);
      }
    }
    await tab.close();
  });
}

// Presses Tab on an open page: every stop of the first TAB_STOPS, then only the page's frames until each has been measured.
// A frame never measured within FRAME_TAB_LIMIT stops is a focusMissing record. Each frame reading is also kept in
// focusFrames with its page, width and frame selector. A ring an ancestor's overflow cuts, or whose cut is not known, is
// a focusClipped record; the row's ink records keep only the ink fields. viewport names the width the page is open at.
export async function walkFocus(tab, t, rules, theme, page, where = {}, viewport = "wide") {
  const row = rules.rows.find((r) => r.state === "focus");
  if (!row) return;
  const rec = t.rows[row.id];
  const frames = FOCUS_FRAMES[viewport]?.[page] ?? [];
  const left = new Set(frames);
  for (let i = 0; i < TAB_STOPS || (left.size > 0 && i < FRAME_TAB_LIMIT); i += 1) {
    where.at = `focus ${placeOf(page)} ${row.id} Tab ${i + 1}`;
    await tab.keyboard.press("Tab");
    await stylesSettled(tab);
    const framesOnly = i >= TAB_STOPS;
    const r = await tab.evaluate(({ row: x, tokens, name, frames: f, framesOnly: only }) => window.__contrast.measureFocus(x, tokens, name, f, only), { row, tokens: rules.tokens, name: theme, frames, framesOnly });
    if (!r || (framesOnly && !r.frame)) continue;
    const { clipped, ...reading } = r;
    if (clipped) t.focusClipped.push({ page, viewport, at: r.at, frame: r.frame ?? null, ...clipped });
    if (r.frame) {
      left.delete(r.frame);
      t.focusFrames.push({ page, viewport, frame: r.frame, at: r.at, inkOk: r.inkOk, below: r.below, ...(clipped ? { clipped } : {}) });
    }
    rec.found += 1;
    recordReading(t, row, reading, page, `focus ${viewport}`);
  }
  left.forEach((selector) => t.focusMissing.push({ page, viewport, selector, stops: Math.max(TAB_STOPS, FRAME_TAB_LIMIT) }));
}

async function focusPass(env, origin, t, rules, theme, viewport) {
  if (!rules.rows.some((r) => r.state === "focus")) return;
  for (const page of FOCUS_PAGES[viewport]) {
    const opened = await withTab(env, `focus ${placeOf(page)}`, async (tab, where) => {
      await openPage(tab, origin, page, env.settleMs);
      await installPageLib(tab);
      await walkFocus(tab, t, rules, theme, page, where, viewport);
      await tab.close();
    });
    if (!opened) return;
  }
}

// The narrow drawer is hidden until the menu button opens it, so its rows and its mantle ground are measured open.
async function drawerPass(env, origin, t, rules, theme) {
  const held = (r) => r.selector.includes(".site-menu") || r.selector.includes(".menu-btn[aria-expanded");
  const rows = rules.rows.filter(held);
  const sidebarRows = restRows(rules).filter((r) => !held(r) && /\.nav-(section|list|desc)/.test(r.selector));
  for (const page of DRAWER_PAGES) {
    const opened = await withTab(env, `drawer ${placeOf(page)}`, async (tab, where) => {
      await openPage(tab, origin, page, env.settleMs);
      await installPageLib(tab);
      await tab.click(".menu-btn");
      await tab.mouse.move(0, 0);
      await tab.waitForFunction(() => getComputedStyle(document.querySelector("#site-drawer")).visibility === "visible");
      await stylesSettled(tab);
      await installPaint(tab);
      const m = await tab.evaluate(({ rows: x, allRows, family, tokens, name, scanArgs }) => {
        const lib = window.__contrast;
        return { rows: lib.measureRows(x, allRows, family, tokens, name), scan: lib.scan(document.querySelector("#site-drawer"), scanArgs) };
      }, { rows: [...rows.filter((r) => r.state === "rest" || r.state === "selected"), ...sidebarRows], allRows: rules.rows, family: [...rules.family], tokens: rules.tokens, name: theme, scanArgs: needsScanArgs(rules, theme) });
      mergeScan(t, m.scan, page, "drawer");
      m.rows.forEach((res) => mergeRow(t, rules, res, page, "drawer"));
      for (const row of rows.filter((r) => r.state === "hover")) {
        const rec = t.rows[row.id];
        where.at = `drawer ${placeOf(page)} ${row.id}`;
        const r = await measurePointer(tab, rec, row, row.selector, rules, theme);
        if (!r) continue;
        if (!r.reached) rec.notes.push(`pointer did not reach ${row.selector}`);
        if (!r.measured) continue;
        recordReading(t, row, r, page, "drawer, pointer over", true);
      }
      await tab.close();
    });
    if (!opened) return;
  }
}

// The landing window's sidebar drawer at 700px and below is closed until its toggle opens it, so the toggle and the panel
// are measured open, in every language. While it is open the page marks what its scrim covers under-scrim.
async function landingDrawerPass(env, origin, t, rules, theme) {
  for (const page of LANDING_PAGES) {
    const opened = await withTab(env, `landing drawer ${placeOf(page)}`, async (tab) => {
      await openPage(tab, origin, page, env.settleMs);
      await installPageLib(tab);
      await tab.click(".window .tasty-sidebar-drawer-toggle button");
      await tab.mouse.move(0, 0);
      await tab.waitForFunction(() => getComputedStyle(document.querySelector(".window .tasty-sidebar-drawer__panel")).visibility === "visible");
      await stylesSettled(tab);
      await installPaint(tab);
      const scan = await tab.evaluate((scanArgs) => window.__contrast.scan(document.querySelector(".window"), scanArgs), needsScanArgs(rules, theme));
      mergeScan(t, scan, page, "landing drawer");
      await tab.close();
    });
    if (!opened) return;
  }
}

async function searchPass(env, origin, t, rules, theme) {
  const rows = rules.rows.filter((r) => r.selector.includes(".search__results"));
  await withTab(env, `search ${SEARCH_PAGE}`, async (tab, where) => {
    await openPage(tab, origin, SEARCH_PAGE, env.settleMs);
    await installPageLib(tab);
    const measure = async (list) => {
      await stylesSettled(tab);
      await installPaint(tab);
      const m = await tab.evaluate(({ rows: x, allRows, family, tokens, name, scanArgs }) => {
        const lib = window.__contrast;
        return { rows: lib.measureRows(x, allRows, family, tokens, name), scan: lib.scan(document.querySelector(".search__results"), scanArgs) };
      }, { rows: list, allRows: rules.rows, family: [...rules.family], tokens: rules.tokens, name: theme, scanArgs: needsScanArgs(rules, theme) });
      mergeScan(t, m.scan, SEARCH_PAGE, "search");
      m.rows.forEach((res) => mergeRow(t, rules, res, SEARCH_PAGE, "search"));
    };
    where.at = `search ${SEARCH_PAGE} results`;
    await tab.click(".search input");
    await tab.fill(".search input", "tasty");
    await tab.waitForSelector(".search__results[data-open] a", { timeout: 20000 });
    await measure(rows.filter((r) => !r.selector.includes("[data-active]")));
    where.at = `search ${SEARCH_PAGE} active`;
    await tab.keyboard.press("ArrowDown");
    await tab.waitForSelector(".search__results a[data-active]", { timeout: 5000 });
    await measure(rows.filter((r) => r.selector.includes("[data-active]")));
    where.at = `search ${SEARCH_PAGE} empty`;
    await tab.fill(".search input", "zzzzqqqq");
    await tab.waitForSelector(".search__empty", { timeout: 5000 });
    await measure([]);
    await tab.close();
  });
}

// The list is closed in every other pass, so its rows and the open button are measured here, with the list open.
async function langPass(env, origin, t, rules, theme) {
  const held = (r) => r.selector.includes(".lang-switch__menu") || r.selector.includes("[open]");
  const rows = rules.rows.filter(held);
  await withTab(env, `language list ${placeOf(LANGS[0].landing)}`, async (tab, where) => {
    await openPage(tab, origin, LANGS[0].landing, env.settleMs);
    await installPageLib(tab);
    await tab.click(".lang-switch__toggle");
    await tab.mouse.move(0, 0);
    await stylesSettled(tab);
    await installPaint(tab);
    const m = await tab.evaluate(({ rows: x, allRows, family, tokens, name, scanArgs }) => {
      const lib = window.__contrast;
      return { rows: lib.measureRows(x, allRows, family, tokens, name), scan: lib.scan(document.querySelector(".lang-switch"), scanArgs) };
    }, { rows: rows.filter((r) => r.state === "rest" || r.state === "selected"), allRows: rules.rows, family: [...rules.family], tokens: rules.tokens, name: theme, scanArgs: needsScanArgs(rules, theme) });
    mergeScan(t, m.scan, LANGS[0].landing, "language list");
    m.rows.forEach((res) => mergeRow(t, rules, res, LANGS[0].landing, "language list"));
    for (const row of rows.filter((r) => r.state === "hover" || r.state === "press")) {
      const rec = t.rows[row.id];
      where.at = `language list ${placeOf(LANGS[0].landing)} ${row.id}`;
      const r = await measurePointer(tab, rec, row, row.selector, rules, theme);
      if (!r) continue;
      if (!r.reached) rec.notes.push(`pointer did not reach ${row.selector}`);
      if (!r.measured) continue;
      recordReading(t, row, r, LANGS[0].landing, row.state, true);
    }
    await tab.close();
  });
}

// The watchdog, when given, sees every browser call (see contrast-watchdog.mjs). It returns null, measuring nothing more,
// once the watchdog has expired.
export async function runSite({ browser, origin, dist, rules, theme, report, watchdog = NO_WATCHDOG, settleMs = SETTLE_LIMIT_MS }) {
  const pages = sitePages(dist);
  const t = emptySiteTally(rules);
  for (const vp of VIEWPORTS) {
    const base = `${theme} site ${vp.name}`;
    // The context is an entry only while it is made and while it closes. Each tab is its own entry (withTab).
    // An entry ends when its call settles, rejected too, so a failed call is not reported in flight.
    const handle = watchdog.begin(`${base} newContext`);
    if (watchdog.expired) return null;
    let context;
    try {
      context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, reducedMotion: "reduce", locale: CHECK_LOCALE });
      handle.update(`${base} addInitScript`);
      if (watchdog.expired) return null;
      await context.addInitScript((name) => localStorage.setItem("tasty-theme", name), theme);
    } finally {
      handle.end();
    }
    const env = { context, watchdog, base, settleMs };
    if (vp.name === "narrow") {
      await drawerPass(env, origin, t, rules, theme);
      await landingDrawerPass(env, origin, t, rules, theme);
      await focusPass(env, origin, t, rules, theme, vp.name);
    }
    await restPass(env, origin, pages, t, rules, theme, vp.name);
    if (vp.name === "wide") {
      await pointerPass(env, origin, t, rules, theme);
      await tocPass(env, origin, t, rules, theme);
      await focusPass(env, origin, t, rules, theme, vp.name);
      await searchPass(env, origin, t, rules, theme);
      await langPass(env, origin, t, rules, theme);
    }
    const closing = watchdog.begin(`${base} context close`);
    try {
      await context.close();
    } finally {
      closing.end();
    }
  }
  if (watchdog.check()) return null;
  return summarize(t, rules, theme, pages.length, report);
}

// One row's own failures as detail lines: each below record and each wrong ink record, with its paint count.
const rowFailureLines = (row, r) => ({
  below: r.below.map((b) => `${row.id} [${b.viewport}] ${b.page} ${b.at}: ${b.got} on ${b.ground} ${b.ratio} < ${row.grade}${inksNote(b)}`),
  mismatch: r.mismatch.map((b) => `${row.id} [${b.viewport}] ${b.page} ${b.at}: ${b.got} on ${b.ground}, wants ${row.token}${inksNote(b)}`),
});

// Prints detail lines a few per row, so one broad failure does not hide another row. A repeated line prints once.
const printPerRow = (lines, tag) => {
  const shown = new Map();
  new Set(lines).forEach((l) => {
    const id = l.split(/[ :]/)[0];
    shown.set(id, (shown.get(id) || 0) + 1);
    if (shown.get(id) <= 5) console.log(`  ${tag} ${l}`);
  });
};

// The row failures of the gallery chrome pass: the same below and wrong ink records the site pass counts for a row.
// The rows' found, measured and ink counts are left out: those pages show only some of the site rows.
export function chromeFailures(t, rules) {
  const out = { below: [], mismatch: [], records: { below: [], mismatch: [] } };
  for (const row of rules.rows) {
    const r = t.rows[row.id];
    const lines = rowFailureLines(row, r);
    out.below.push(...lines.below);
    out.mismatch.push(...lines.mismatch);
    r.below.forEach((b) => out.records.below.push({ row: row.id, ...b }));
    r.mismatch.forEach((b) => out.records.mismatch.push({ row: row.id, ...b }));
  }
  return out;
}

export function printChromeFailures(f) {
  printPerRow(f.below, "chrome below");
  printPerRow(f.mismatch, "chrome wrong ink");
}

// Prints the gallery chrome tally of one theme. Returns how many records fail the gallery and the row records for
// the --json report. The counts are of every record, repeats included; only the detail lines are limited.
export function reportChrome(chrome, rules, theme) {
  const rows = chromeFailures(chrome, rules);
  const bad = chrome.below.length + chrome.badExempt.length + chrome.picture.length + rows.records.below.length + rows.records.mismatch.length;
  console.log(`${theme} gallery chrome: pages ${chrome.pages}, text ${chrome.text}, shapes ${chrome.glyph}, below ${chrome.below.length}, row below ${rows.records.below.length}, row wrong ink ${rows.records.mismatch.length}`);
  chrome.below.slice(0, 100).forEach((b) => console.log(`  chrome ${b.page} ${b.at}: ${b.kind} "${b.text}" ${b.got} on ${b.ground} ${b.ratio} < ${b.grade}`));
  printChromeFailures(rows);
  return { bad, chromeRows: rows.records };
}

// Prints the tally and says whether this theme passed.
export function summarize(t, rules, theme, pageCount, report) {
  const unlocated = [], unmeasured = [], below = [], mismatch = [], notes = [];
  for (const row of rules.rows) {
    const r = t.rows[row.id];
    if (r.found === 0) unlocated.push(row.id);
    else if (r.measured === 0) unmeasured.push(row.id);
    const lines = rowFailureLines(row, r);
    below.push(...lines.below);
    mismatch.push(...lines.mismatch);
    if (r.measured > 0 && r.inkHits === 0) mismatch.push(`${row.id}: no element shows ${row.token}`);
    r.notes.forEach((n) => notes.push(`${row.id}: ${n}`));
  }
  const bad = unlocated.length + unmeasured.length + below.length + mismatch.length + t.below.length + t.picture.length + t.badExempt.length + t.errors.length + t.focusMissing.length + t.focusClipped.length;
  const measured = t.text + t.glyph + t.inputs;
  console.log(`${theme} site: pages ${t.pages} of ${pageCount} (each wide and narrow), rows ${rules.rows.length} (unlocated ${unlocated.length}, nothing measured ${unmeasured.length}, below ${below.length}, wrong ink ${mismatch.length}), text ${t.text} (generated ${t.pseudo}), shapes ${t.glyph} in ${t.svgs} svgs (${t.paintServer} gradient paints not measured), inputs ${t.inputs}, on a fill beside its ancestors ${t.sideUnder} (${t.sideUnknown} more not told), below on page ${t.below.length}, on a picture ${t.picture.length}, page errors ${t.errors.length}`);
  console.log(`  measured through a fixture, no built page has the markup: ${FIXTURE_ROWS.join(", ")}`);
  console.log(`  exempt: ${Object.entries(t.exemptUses).map(([k, v]) => `${k} ${v}`).join(", ") || "none"}`);
  console.log(`  no grade: ${Object.entries(t.gradeNone).map(([k, v]) => `${k} ${v}`).join(", ") || "none"}`);
  unlocated.forEach((id) => console.log(`  no element for row ${id}`));
  unmeasured.forEach((id) => console.log(`  nothing measured for row ${id}`));
  t.focusMissing.forEach((m) => console.log(`  focus frame not measured on ${placeOf(m.page)} [${m.viewport}]: ${m.selector} within ${m.stops} Tab stops`));
  // lost counts the band pixels any clip takes; by is the ancestor that takes the most of them.
  t.focusClipped.forEach((c) => console.log(c.unknown
    ? `  focus ring clip not known on ${placeOf(c.page)} [${c.viewport}]: ${c.at} (${c.unknown})`
    : `  focus ring clipped on ${placeOf(c.page)} [${c.viewport}]: ${c.at} ${c.lost}/${c.band} band pixels clipped, most by ${c.by}`));
  printPerRow(below, "below");
  printPerRow(mismatch, "wrong ink");
  const seen = new Set();
  t.below.forEach((b) => {
    const key = `${b.at} ${b.text} ${b.got} ${b.ground}`;
    if (seen.has(key) || seen.size >= 300) return;
    seen.add(key);
    console.log(`  on page [${b.viewport}] ${b.page} ${b.at}: ${b.kind} "${b.text}" ${b.got} on ${b.ground} ${b.ratio} < ${b.grade}`);
  });
  t.picture.slice(0, 50).forEach((b) => console.log(`  on a picture ${b.page} ${b.at} ${b.text}`));
  t.badExempt.forEach((b) => console.log(`  unknown exempt id ${b.id} at ${b.page} ${b.at}`));
  [...new Set(notes)].forEach((n) => console.log(`  ${n}`));
  [...new Set(t.errors)].slice(0, 50).forEach((e) => console.log(`  page error ${e}`));
  if (measured === 0) console.error(`${theme} site: nothing measured`);
  report.site = report.site || {};
  report.site[theme] = { ...t, unlocated, unmeasured };
  return bad === 0 && measured > 0;
}
