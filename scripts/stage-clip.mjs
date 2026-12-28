/**
 * Measures what the gallery's stages cut off inside themselves, at 390px and 1440px wide.
 *
 *   npm run build && npm run stage-clip -- [--summary [--all]] [--page <key>] [--out <file>]
 *
 * This is a measurement, not a check: a clip is not a failure, and nothing in CI runs it. Run it on a build host.
 *
 * A clip is an element under a Stage (vendor/gallery/parts/specimen.jsx) whose content is more than 1px larger than its
 * box on an axis where its overflow is hidden or clip. Each axis is read on its own, so a box that scrolls sideways and
 * hides downwards counts only downwards. The Stage itself scrolls and is not counted. Every gallery page is opened with
 * ?audit=1, which mounts all its stages at once, in Mocha and in the default language.
 *
 * kind: "ellipsis" is one line of text that ends in an ellipsis, "tiny" is a box at most 1px wide or high (visually hidden
 * text), "box" is the rest. nested: another clip of the same stage is around it. Both are set for each width on its own.
 *
 * Output, one JSON object a line: for each width and page a line with its stage count and clip count, then its clips.
 * --summary prints tables instead, with the two widths side by side: "same" (the same amount at both), "narrow" (only at
 * 390px, or more there), "wide" (only at 1440px, or more there). Its kind and nested columns read 390/1440: each kind, and
 * "nested" or "no", or "-" where that width has no such clip. It lists the pairs that are a box at either width, and every
 * pair with --all. Ellipsis and tiny clips are counted per stage, each width by its own kind. --out writes the JSON lines to
 * a file as well. --page measures one page.
 *
 * Exits 0 when measured, 1 on a page error or a page that never settles, 2 on a bad argument or a missing build.
 */
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { stylesSettled } from "./contrast-page.mjs";
import { CHECK_LOCALE, galleryPages } from "./contrast-site.mjs";

const NARROW = 390;
const WIDE = 1440;
const HEIGHT = 1000;
const USAGE = "usage: stage-clip.mjs [--summary [--all]] [--page <key>] [--out <file>]";

/** Runs in the page: reads only the DOM. */
export function measureStageClips() {
  const stages = [...document.querySelectorAll("[data-gallery-page] .stage")];
  const cuts = (value) => value === "hidden" || value === "clip";
  const clips = [];
  stages.forEach((stage, i) => {
    const found = new Set();
    for (const e of stage.querySelectorAll("*")) {
      if (e.parentElement.closest(".stage") !== stage || e.classList.contains("stage")) continue;
      if (e.getClientRects().length === 0) continue;
      const css = getComputedStyle(e);
      const over = (axis, size) => (cuts(axis) && size > 1 ? size : 0);
      const dx = over(css.overflowX, e.scrollWidth - e.clientWidth);
      const dy = over(css.overflowY, e.scrollHeight - e.clientHeight);
      if (!dx && !dy) continue;
      const path = [];
      let nested = false;
      for (let n = e; n !== stage; n = n.parentElement) {
        path.unshift([...n.parentElement.children].indexOf(n));
        if (n !== e && found.has(n)) nested = true;
      }
      found.add(e);
      let kind = "box";
      if (e.clientWidth <= 1 || e.clientHeight <= 1) kind = "tiny";
      else if (css.textOverflow === "ellipsis" && css.whiteSpace.startsWith("nowrap")) kind = "ellipsis";
      clips.push({
        stage: i + 1,
        spec: stage.closest("[data-spec]")?.dataset.spec ?? null,
        section: stage.closest("section.g-section")?.id || null,
        variant: stage.className.replace(/^stage\s*/, "").trim(),
        path: path.join("/"),
        tag: e.tagName.toLowerCase(),
        cls: e.getAttribute("class") || "",
        data: Object.fromEntries([...e.attributes].filter((a) => a.name.startsWith("data-")).map((a) => [a.name, a.value])),
        dx, dy, cw: e.clientWidth, ch: e.clientHeight, kind, nested,
        text: e.textContent.replace(/\s+/g, " ").trim().slice(0, 60),
      });
    }
  });
  return { stages: stages.length, clips };
}

/**
 * Puts the two widths side by side. rows are the output lines. Returns the pairs, and the pages whose stage count differs
 * between the widths, where the stage numbers do not line up.
 */
export function pairClips(rows) {
  const pairs = new Map();
  const counts = new Map();
  for (const row of rows) {
    const side = row.width === NARROW ? "w390" : "w1440";
    if (row.stages !== undefined) {
      counts.set(row.page, { ...counts.get(row.page), [side]: row.stages });
      continue;
    }
    const key = `${row.page} ${row.stage} ${row.path}`;
    // What can differ between the widths goes under its width only.
    const { width, dx, dy, cw, ch, nested, kind, ...shared } = row;
    if (!pairs.has(key)) pairs.set(key, { ...shared, w390: null, w1440: null });
    pairs.get(key)[side] = { dx, dy, cw, ch, nested, kind };
  }
  const more = (a, b) => Boolean(a) && (!b || a.dx - b.dx > 1 || a.dy - b.dy > 1);
  const list = [...pairs.values()].map((p) => {
    let cand = "same";
    if (more(p.w390, p.w1440)) cand = "narrow";
    else if (more(p.w1440, p.w390)) cand = "wide";
    return { ...p, cand };
  });
  const stageCountMismatch = [...counts].filter(([, c]) => c.w390 !== c.w1440).map(([page, c]) => ({ page, ...c }));
  return { pairs: list, stageCountMismatch };
}

/** The --summary tables. all lists every pair, where the default lists the box clips and counts the others per stage. */
export function summarize(rows, all) {
  const out = [];
  const clips = rows.filter((r) => r.stages === undefined);
  const stagesOf = (list) => new Set(list.map((r) => `${r.page} ${r.stage}`)).size;
  const kindsOf = (list) => ["box", "ellipsis", "tiny"].map((k) => `${k} ${list.filter((r) => r.kind === k).length}`).join(", ");
  for (const width of [NARROW, WIDE]) {
    const at = clips.filter((r) => r.width === width);
    out.push(`${width}: ${stagesOf(at)} stages with a clip (${stagesOf(at.filter((r) => r.kind === "box"))} with a box clip); clips: ${kindsOf(at)}`);
  }
  out.push("", "page\tstages\t390 clipped\t390 box\t1440 clipped\t1440 box");
  for (const page of new Set(rows.map((r) => r.page))) {
    const total = rows.find((r) => r.page === page && r.stages !== undefined).stages;
    const cells = [NARROW, WIDE].flatMap((width) => {
      const at = clips.filter((r) => r.page === page && r.width === width);
      return [stagesOf(at), stagesOf(at.filter((r) => r.kind === "box"))];
    });
    out.push([page, total, ...cells].join("\t"));
  }
  const { pairs, stageCountMismatch } = pairClips(rows);
  for (const m of stageCountMismatch) out.push("", `stageCountMismatch: ${m.page} has ${m.w390} stages at 390 and ${m.w1440} at 1440; pair its rows by spec`);
  const size = (s) => (s ? `${s.dx}/${s.dy}` : "-");
  const nesting = (s) => (s ? (s.nested ? "nested" : "no") : "-");
  const kindAt = (s) => (s ? s.kind : "-");
  const order = (a, b) => a.page.localeCompare(b.page) || a.stage - b.stage || a.path.localeCompare(b.path, "en", { numeric: true });
  out.push("", "page\tstage\tspec\tpath\tkind 390/1440\tnested 390/1440\t390 dx/dy\t1440 dx/dy\tcand\telement");
  for (const p of pairs.filter((r) => all || r.w390?.kind === "box" || r.w1440?.kind === "box").sort(order)) {
    const data = Object.keys(p.data).map((n) => `[${n}]`).join("");
    const name = p.tag + p.cls.split(/\s+/).filter(Boolean).map((c) => `.${c}`).join("") + data;
    out.push([p.page, p.stage, p.spec ?? "-", p.path, `${kindAt(p.w390)}/${kindAt(p.w1440)}`, `${nesting(p.w390)}/${nesting(p.w1440)}`, size(p.w390), size(p.w1440), p.cand, name].join("\t"));
  }
  if (!all) {
    const groups = new Map();
    for (const p of [...pairs].sort(order)) {
      for (const side of ["w390", "w1440"]) {
        if (!p[side] || p[side].kind === "box") continue;
        const key = [p.page, p.stage, p.spec ?? "-", p[side].kind].join("\t");
        const g = groups.get(key) ?? { w390: 0, w1440: 0 };
        g[side] += 1;
        groups.set(key, g);
      }
    }
    out.push("", "page\tstage\tspec\tkind\t390 count\t1440 count");
    for (const [key, g] of groups) out.push([key, g.w390, g.w1440].join("\t"));
  }
  return out.join("\n");
}

function parseArgs(argv) {
  const opts = { summary: false, all: false, page: null, out: null };
  for (let i = 0; i < argv.length; i += 1) {
    const name = argv[i].slice(2);
    if (argv[i] === "--summary" || argv[i] === "--all") opts[name] = true;
    else if (argv[i] === "--page" || argv[i] === "--out") {
      const value = argv[i += 1];
      if (!value || value.startsWith("--")) throw new Error(`--${name} needs a value`);
      opts[name] = value;
    } else throw new Error(`unknown argument ${argv[i]}`);
  }
  if (opts.all && !opts.summary) throw new Error("--all goes with --summary");
  return opts;
}

async function measurePage(context, url, key, errors) {
  const tab = await context.newPage();
  try {
    tab.on("pageerror", (e) => errors.push(`${key}: ${String(e).slice(0, 200)}`));
    await tab.goto(url, { waitUntil: "load", timeout: 180000 });
    await tab.waitForLoadState("networkidle", { timeout: 180000 }).catch(() => {});
    // As check-contrast.mjs waits: hydration, then stages and fetched tables, until the page stops growing.
    let last = -1;
    for (let i = 0; ; i += 1) {
      await tab.waitForTimeout(500);
      const { size, pending } = await tab.evaluate(() => ({
        size: document.querySelectorAll("[data-gallery-page] *").length,
        pending: document.querySelectorAll("astro-island[ssr], [data-gallery-page] [data-stage-pending]").length,
      }));
      if (!pending && size === last) break;
      if (i === 39) throw new Error(`${key}: not settled, ${pending} pending islands or stages`);
      last = pending ? -1 : size;
    }
    await tab.evaluate(() => document.fonts.ready.then(() => {}));
    await stylesSettled(tab);
    return await tab.evaluate(measureStageClips);
  } finally {
    await tab.close();
  }
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(`stage-clip: ${error.message}\n${USAGE}`);
    return 2;
  }
  // Loaded here, not at the top: they need playwright-core, and design.yml runs stage-clip.test.mjs before npm ci.
  const { launchBrowser } = await import("./lib/browser-launch.mjs");
  const { browserPath, dist, serve, urlFor } = await import("./lib/browser-test.mjs");
  const built = galleryPages(dist);
  if (built.pages === null || built.missing.length > 0) {
    console.error("stage-clip: the gallery is not built. Run npm run build first.");
    return 2;
  }
  // The specimen routes outside the gallery (the token page) are left out.
  let pages = built.pages.filter((p) => p.path.startsWith("design/gallery/"));
  if (opts.page !== null) {
    const keys = pages.map((p) => p.key);
    pages = pages.filter((p) => p.key === opts.page);
    if (pages.length === 0) {
      console.error(`stage-clip: no page ${opts.page}. Pages: ${keys.join(", ")}`);
      return 2;
    }
  }
  const rows = [];
  const errors = [];
  const server = await serve();
  let browser;
  try {
    browser = await launchBrowser({ executablePath: browserPath() });
    for (const width of [NARROW, WIDE]) {
      const context = await browser.newContext({ viewport: { width, height: HEIGHT }, locale: CHECK_LOCALE, reducedMotion: "reduce" });
      await context.addInitScript(() => localStorage.setItem("tasty-theme", "mocha"));
      for (const page of pages) {
        const { stages, clips } = await measurePage(context, `${urlFor(server, `/${page.path}`)}?audit=1`, page.key, errors);
        rows.push({ width, page: page.key, stages, clips: clips.length }, ...clips.map((c) => ({ width, page: page.key, ...c })));
      }
      await context.close();
    }
  } finally {
    await browser?.close();
    server.closeAllConnections();
    server.close();
  }
  const lines = rows.map((r) => JSON.stringify(r)).join("\n");
  if (opts.out !== null) writeFileSync(opts.out, `${lines}\n`);
  console.log(opts.summary ? summarize(rows, opts.all) : lines);
  for (const e of errors) console.error(`stage-clip: page error: ${e}`);
  return errors.length > 0 ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then((code) => { process.exitCode = code; }, (error) => {
    console.error(`stage-clip: ${error.stack || error}`);
    process.exitCode = 1;
  });
}
