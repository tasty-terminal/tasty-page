import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

const SCRIPT = fileURLToPath(new URL("./check-size-primitives.mjs", import.meta.url));
const BASELINE = "scripts/size-primitives.baseline.json";
const USE = 'const a = { width: "var(--tasty-size-16)" };\n';

const A = "vendor/gallery/a/index.jsx";
const K = "vendor/ui_kits/k.jsx";
const C = "vendor/components/c.css";
/** Two uses in the gallery, one in the kits, one in the components. */
const FILES = { [A]: `// a\n${USE}${USE}`, [K]: USE, [C]: ".c { width: var(--tasty-size-8); }\n" };
const COUNTS = { [C]: 1, [A]: 2, [K]: 1 };

const dirs = [];
after(() => { for (const dir of dirs) rmSync(dir, { recursive: true, force: true }); });

function put(dir, files) {
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
}

/** A small tree with the given files over FILES, and a baseline unless it is null. */
function tree(files = {}, baseline = COUNTS) {
  const dir = mkdtempSync(join(tmpdir(), "sp-"));
  dirs.push(dir);
  mkdirSync(join(dir, "scripts"));
  put(dir, { ...FILES, ...files });
  if (baseline !== null) put(dir, { [BASELINE]: JSON.stringify(baseline) });
  return dir;
}

function run(dir, ...args) {
  const r = spawnSync(process.execPath, [SCRIPT, "--root", dir, ...args], { encoding: "utf8" });
  return { code: r.status, out: r.stdout + r.stderr, err: r.stderr };
}
const baselineOf = (dir) => JSON.parse(readFileSync(join(dir, BASELINE), "utf8"));

test("counts equal to the baseline pass", () => {
  const { code, out } = run(tree());
  assert.equal(code, 0, out);
});

test("one more line in a file fails and names the file and its lines", () => {
  const { code, out } = run(tree({ [A]: `// a\n${USE}${USE}\n${USE}` }));
  assert.equal(code, 1, out);
  for (const line of [2, 3, 5]) assert.ok(out.includes(`${A}:${line}:`), out);
  assert.ok(!out.includes(K), out);
});

test("a use in a file the baseline does not have fails and names the file", () => {
  const { code, out } = run(tree({ "vendor/gallery/b/new.jsx": USE }));
  assert.equal(code, 1, out);
  assert.ok(out.includes("vendor/gallery/b/new.jsx:1:"), out);
});

test("fewer lines fail and say to lower the baseline", () => {
  const gone = tree();
  rmSync(join(gone, K));
  const cases = [[tree({ [A]: USE }), A], [tree({ [K]: "// none\n" }), K], [gone, K]];
  for (const [dir, file] of cases) {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.ok(out.includes(file), out);
    assert.ok(out.includes("--update"), out);
    assert.deepEqual(baselineOf(dir), COUNTS);
  }
});

test("--update lowers the files that shrank and drops the ones at 0", () => {
  const dir = tree({ [A]: USE, [K]: "// none\n" });
  const { code, out } = run(dir, "--update");
  assert.equal(code, 0, out);
  assert.deepEqual(baselineOf(dir), { [A]: 1, [C]: 1 });
  assert.equal(run(dir).code, 0);
});

test("--update never raises a file or adds one", () => {
  const added = "vendor/gallery/b/new.jsx";
  const dir = tree({ [A]: USE, [K]: USE + USE, [added]: USE });
  const { code, out } = run(dir, "--update");
  assert.equal(code, 1, out);
  assert.ok(out.includes(K) && out.includes(added), out);
  assert.deepEqual(baselineOf(dir), { [A]: 1, [C]: 1, [K]: 1 });
});

test("lines are counted, template names included and other names left out", () => {
  const dir = tree({
    [A]: 'p("var(--tasty-size-4) var(--tasty-size-8)");\nq(`var(--tasty-size-${n})`);\n',
    [K]: 'p("--tasty-size-16");\nq("var(--tasty-size-scale)");\nr("var(--tasty-space-8)");\n',
    "vendor/gallery/README.md": USE,
    "vendor/tokens/components.css": USE,
    "src/x.jsx": USE,
  }, null);
  const { code, out } = run(dir, "--init");
  assert.equal(code, 0, out);
  assert.deepEqual(baselineOf(dir), { [A]: 2, [C]: 1 });
});

test("--init writes a sorted baseline once and does not overwrite it", () => {
  const dir = tree({}, null);
  assert.equal(run(dir, "--init").code, 0);
  const text = readFileSync(join(dir, BASELINE), "utf8");
  assert.equal(text, `${JSON.stringify(COUNTS, null, 2)}\n`);
  put(dir, { [A]: USE });
  assert.equal(run(dir, "--init").code, 2);
  assert.equal(readFileSync(join(dir, BASELINE), "utf8"), text);
});

test("a run that cannot check exits 2", () => {
  const none = tree({}, null);
  assert.equal(run(none).code, 2);
  assert.equal(run(none, "--update").code, 2);
  assert.ok(!existsSync(join(none, BASELINE)));
  assert.equal(run(tree(), "--nope").code, 2);
  assert.equal(run(tree(), "--init", "--update").code, 2);
  const broken = tree();
  put(broken, { [BASELINE]: "{" });
  assert.equal(run(broken).code, 2);
  assert.equal(run(tree({}, { [A]: "2" })).code, 2);
  const missing = tree();
  rmSync(join(missing, "vendor/components"), { recursive: true });
  assert.equal(run(missing).code, 2);
});

test("a file in the place of a source folder exits 2 and names the folder", () => {
  const dir = tree();
  rmSync(join(dir, "vendor/components"), { recursive: true });
  put(dir, { "vendor/components": "" });
  const { code, out, err } = run(dir);
  assert.equal(code, 2, out);
  assert.ok(err.includes("vendor/components is not a folder"), out);
});
