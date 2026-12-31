import assert from "node:assert/strict";
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { galleryPages, orderFound, recordFound, settlePage, sitePages } from "./contrast-site.mjs";

const ready = { pending: 0, elements: 10, text: 20, fonts: "loaded" };

// The last sample repeats until the deadline. Only waiting advances the clock.
async function settleWith(samples, limitMs = 2000) {
  let elapsed = 0, reads = 0, waits = 0;
  const tab = {
    evaluate: async () => samples[reads++] ?? samples.at(-1),
    waitForTimeout: async (ms) => { elapsed += ms; waits += 1; },
  };
  const result = await settlePage(tab, { pending: "astro-island[ssr]", intervalMs: 500, limitMs, now: () => elapsed });
  return { result, reads, waits };
}

test("settlePage takes three equal samples with two waits", async () => {
  assert.deepEqual(await settleWith([ready]), { result: null, reads: 3, waits: 2 });
});

test("settlePage starts counting again when only the text length changes", async () => {
  const longer = { ...ready, text: 21 };
  assert.deepEqual(await settleWith([ready, ready, longer], 3000), { result: null, reads: 5, waits: 4 });
});

test("settlePage times out when the element count keeps changing", async () => {
  const samples = [1, 2, 3, 4, 5].map((elements) => ({ ...ready, elements }));
  assert.equal((await settleWith(samples)).result, "did not settle in 2s: element or text count still changing");
});

test("settlePage reports the islands or stages still pending at the deadline", async () => {
  assert.equal((await settleWith([{ ...ready, pending: 2 }])).result, "did not settle in 2s: 2 pending islands or stages");
});

test("settlePage reports fonts still loading at the deadline", async () => {
  assert.equal((await settleWith([{ ...ready, fonts: "loading" }])).result, "did not settle in 2s: fonts still loading");
});

test("settlePage requires three fresh samples after pending islands, stages or fonts", async () => {
  for (const incomplete of [{ pending: 1 }, { fonts: "loading" }]) {
    const samples = [ready, ready, { ...ready, ...incomplete }, ready];
    assert.deepEqual(await settleWith(samples, 3000), { result: null, reads: 6, waits: 5 });
  }
});

const pages = ["", "guide/", "guide/agents/claude-codex/", "guide/agents/cli/"];
const rank = new Map(pages.map((p, i) => [p, i]));
const rankOf = (p) => rank.get(p);

test("recordFound keeps the earliest page whatever order the tabs finish in", () => {
  const key = "table-row-hover\n.table-wrap tbody tr:hover";
  const a = {};
  recordFound(a, [key], "guide/agents/cli/", rankOf);
  recordFound(a, [key], "guide/agents/claude-codex/", rankOf);
  const b = {};
  recordFound(b, [key], "guide/agents/claude-codex/", rankOf);
  recordFound(b, [key], "guide/agents/cli/", rankOf);
  assert.deepEqual(a, b);
  assert.equal(a[key], "guide/agents/claude-codex/");
});

test("recordFound keeps the root page, whose path is empty", () => {
  const key = "lang-hover\n.lang-switch summary:hover";
  const found = {};
  recordFound(found, [key], "", rankOf);
  recordFound(found, [key], "guide/", rankOf);
  assert.equal(found[key], "");
});

test("orderFound lists rows in rule order and each row's alternatives in selector order", () => {
  const rows = [
    { id: "a", selector: ".x:hover, .y:hover" },
    { id: "b", selector: ".z:hover" },
  ];
  const found = { "b\n.z:hover": "guide/", "a\n.y:hover": "", "a\n.x:hover": "guide/", "other\n.q": "" };
  assert.deepEqual(Object.keys(orderFound(found, rows)), ["a\n.x:hover", "a\n.y:hover", "b\n.z:hover", "other\n.q"]);
  assert.deepEqual(orderFound(found, rows), found);
});

// A temporary dist with the given paths. A path ending in / is a folder, anything else a file.
function fakeDist(paths) {
  const dist = mkdtempSync(join(tmpdir(), "contrast-site-"));
  for (const p of paths) {
    if (p.endsWith("/")) mkdirSync(join(dist, p), { recursive: true });
    else {
      mkdirSync(join(dist, p, ".."), { recursive: true });
      writeFileSync(join(dist, p), "");
    }
  }
  return dist;
}
const withDist = (paths, check) => {
  const dist = fakeDist(paths);
  try {
    check(galleryPages(dist));
  } finally {
    rmSync(dist, { recursive: true, force: true });
  }
};
const FULL = ["design/gallery/index.html", "design/tokens/index.html"];

test("galleryPages lists foundations first, the built folders by name, then the specimen routes", () => {
  withDist([...FULL, "design/gallery/rules/index.html", "design/gallery/icons/index.html", "design/gallery/buttons/index.html"], (got) => {
    assert.deepEqual(got, {
      pages: [
        { key: "foundations", path: "design/gallery/" },
        { key: "buttons", path: "design/gallery/buttons/" },
        { key: "icons", path: "design/gallery/icons/" },
        { key: "rules", path: "design/gallery/rules/" },
        { key: "tokens", path: "design/tokens/" },
      ],
      missing: [],
    });
  });
});

// This machine's readdirSync already returns names in order, so the listings are given a readdir that does not.
const reversed = (dir) => readdirSync(dir).sort().reverse();

test("galleryPages and sitePages list folders by name whatever order the folder is read in", () => {
  const dist = fakeDist([...FULL, "design/gallery/rules/index.html", "design/gallery/icons/index.html", "design/gallery/buttons/index.html",
    "index.html", "guide/index.html", "guide/b/index.html", "guide/a/index.html", "about/index.html"]);
  try {
    assert.deepEqual(galleryPages(dist, { readdir: reversed }).pages.map((p) => p.key), ["foundations", "buttons", "icons", "rules", "tokens"]);
    assert.deepEqual(sitePages(dist, { readdir: reversed }), ["about/", "design/tokens/", "guide/a/", "guide/b/", "guide/", ""]);
  } finally {
    rmSync(dist, { recursive: true, force: true });
  }
});

test("galleryPages leaves out a folder without an index.html file", () => {
  withDist([...FULL, "design/gallery/icons/index.html", "design/gallery/empty/", "design/gallery/other/page.css", "design/gallery/odd/index.html/"], (got) => {
    assert.deepEqual(got.pages.map((p) => p.key), ["foundations", "icons", "tokens"]);
    assert.deepEqual(got.missing, []);
  });
});

test("galleryPages names each required page without an index.html file", () => {
  withDist(["design/gallery/icons/index.html", "design/tokens/"], (got) => {
    assert.deepEqual(got.missing, ["design/gallery/", "design/tokens/"]);
  });
  withDist(["design/gallery/index.html/", "design/gallery/icons/index.html", "design/tokens/index.html"], (got) => {
    assert.deepEqual(got.missing, ["design/gallery/"]);
  });
  withDist(["design/gallery/index.html", "design/gallery/icons/index.html", "design/tokens/index.html/"], (got) => {
    assert.deepEqual(got.missing, ["design/tokens/"]);
  });
});

test("galleryPages returns no pages when design/gallery is not built", () => {
  withDist(["design/tokens/index.html"], (got) => assert.deepEqual(got, { pages: null, missing: [] }));
});

// Links in a built dist. Each case is its own dist, so a case shows which listing skips or throws.
const withLinks = (paths, links, check) => {
  const dist = fakeDist(paths);
  try {
    for (const [at, to] of links) {
      mkdirSync(join(dist, at, ".."), { recursive: true });
      symlinkSync(to, join(dist, at));
    }
    check(dist);
  } finally {
    rmSync(dist, { recursive: true, force: true });
  }
};
const keys = (dist) => galleryPages(dist).pages.map((p) => p.key);
const SITE = ["index.html", "guide/index.html"];

test("galleryPages skips a folder entry that cannot be followed, one error at a time", () => {
  const cases = {
    ENOENT: [["design/gallery/gone", "nowhere"]],
    ENOTDIR: [["design/gallery/through", "icons/index.html/x"]],
    ELOOP: [["design/gallery/a", "b"], ["design/gallery/b", "a"]],
    "index ENOENT": [["design/gallery/bad/index.html", "nowhere"]],
  };
  for (const [name, links] of Object.entries(cases)) {
    withLinks([...FULL, "design/gallery/icons/index.html"], links, (dist) => assert.deepEqual(keys(dist), ["foundations", "icons", "tokens"], name));
  }
});

test("galleryPages lists a folder reached through a live link", () => {
  withLinks([...FULL, "design/gallery/icons/index.html", "elsewhere/index.html"], [["design/gallery/linked", "../../elsewhere"]], (dist) => {
    assert.deepEqual(keys(dist), ["foundations", "icons", "linked", "tokens"]);
  });
});

test("sitePages skips an entry that cannot be followed, one error at a time", () => {
  const cases = {
    ENOENT: [["gone", "nowhere"]],
    ENOTDIR: [["through", "index.html/x"]],
    ELOOP: [["a", "b"], ["b", "a"]],
    "index ENOENT": [["bad/index.html", "nowhere"]],
  };
  for (const [name, links] of Object.entries(cases)) {
    withLinks(SITE, links, (dist) => assert.deepEqual(sitePages(dist), ["guide/", ""], name));
  }
});

test("sitePages walks a link to another folder under the link's path, and does not enter a folder it is inside", () => {
  withLinks(SITE, [["more", "guide"]], (dist) => assert.deepEqual(sitePages(dist), ["guide/", "", "more/"]));
  withLinks(SITE, [["loop", "."], ["alias", "."]], (dist) => assert.deepEqual(sitePages(dist), ["guide/", ""]));
  withLinks(["a/b/index.html"], [["a/b/up", ".."], ["a/b/to-root", "../.."]], (dist) => assert.deepEqual(sitePages(dist), ["a/b/"]));
});

// Permissions do not hold for root, so these cases need a normal user. The locked folder is outside dist, so only the
// link's own stat can meet the EACCES.
test("galleryPages and sitePages throw an error other than the three they skip", { skip: process.getuid?.() === 0 && "runs as root, where permissions do not hold" }, () => {
  const outside = mkdtempSync(join(tmpdir(), "contrast-site-locked-"));
  mkdirSync(join(outside, "inner"));
  chmodSync(outside, 0o000);
  try {
    withLinks([], [["design/gallery", join(outside, "inner")]], (dist) => {
      assert.throws(() => galleryPages(dist), (e) => e.code === "EACCES" && e.path === join(dist, "design/gallery"));
    });
    withLinks([...FULL], [["design/gallery/locked", join(outside, "inner")]], (dist) => {
      assert.throws(() => galleryPages(dist), (e) => e.code === "EACCES" && e.path === join(dist, "design/gallery/locked"));
    });
    withLinks([...FULL], [["design/gallery/x/index.html", join(outside, "inner", "index.html")]], (dist) => {
      assert.throws(() => galleryPages(dist), (e) => e.code === "EACCES" && e.path === join(dist, "design/gallery/x/index.html"));
    });
    withLinks(SITE, [["locked", join(outside, "inner")]], (dist) => {
      assert.throws(() => sitePages(dist), (e) => e.code === "EACCES" && e.path === join(dist, "locked"));
    });
    withLinks(SITE, [["x/index.html", join(outside, "inner", "index.html")]], (dist) => {
      assert.throws(() => sitePages(dist), (e) => e.code === "EACCES" && e.path === join(dist, "x/index.html"));
    });
  } finally {
    chmodSync(outside, 0o700);
    rmSync(outside, { recursive: true, force: true });
  }
});
