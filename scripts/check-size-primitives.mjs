// Check that the design source does not gain direct uses of the size primitives.
//
// Gallery, kit and component sources read role or component tokens, not
// --tasty-size-<number> (vendor/TOKENS.md, "Using tokens"). The uses that predate this
// check are held in scripts/size-primitives.baseline.json, a map from file to the number
// of lines with a use, and this check compares the source with it.
//
// A line counts once however many uses it has. A template name, var(--tasty-size-${n}),
// counts too. A name put together some other way, `var(--tasty-${token})`, is not seen, and
// neither are number literals.
//
//   (none)        exits 1 when a file has more lines than the baseline, listing them, and
//                 also when it has fewer, so that the baseline never stays too loose
//   --update      lowers the baseline of the files that have fewer lines; it never raises a
//                 file or adds one, and still exits 1 when a file has more
//   --init        writes the baseline from the source, only when there is none
//   --root <dir>  reads another tree (for the tests)
//
// Exits 2 when it cannot check: a wrong argument, a source folder that is missing or not a
// folder, or a baseline that is missing (or already there, for --init) or not valid.

import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const FOLDERS = ["vendor/gallery", "vendor/ui_kits", "vendor/components"];
const BASELINE = "scripts/size-primitives.baseline.json";
const SOURCE = /\.(?:jsx|js|mjs|ts|tsx|css|html)$/;
const USE = /var\(--tasty-size-(?:\d|\$\{)/;

/** A reason the check cannot run, as opposed to a failed check. */
class CannotCheck extends Error {}

function* sourceFiles(root, folder) {
  for (const entry of readdirSync(join(root, folder), { withFileTypes: true })) {
    const path = `${folder}/${entry.name}`;
    if (entry.isDirectory()) yield* sourceFiles(root, path);
    else if (SOURCE.test(entry.name)) yield path;
  }
}

/** -> Map(path from the root -> [{ line, text }]) of the files with a use. */
export function findUses(root) {
  const uses = new Map();
  for (const folder of FOLDERS) {
    const stat = statSync(join(root, folder), { throwIfNoEntry: false });
    if (!stat) throw new CannotCheck(`${folder} does not exist`);
    if (!stat.isDirectory()) throw new CannotCheck(`${folder} is not a folder`);
    for (const path of sourceFiles(root, folder)) {
      const lines = readFileSync(join(root, path), "utf8").split("\n")
        .map((text, i) => ({ line: i + 1, text: text.trim() }))
        .filter(({ text }) => USE.test(text));
      if (lines.length) uses.set(path, lines);
    }
  }
  return uses;
}

/** The uses from findUses -> { path: number of lines with a use }, sorted by path. */
export function countUses(uses) {
  return sorted([...uses].map(([path, lines]) => [path, lines.length]));
}

/** -> the files with more and with fewer lines than the baseline, as { path, was, now }. */
export function compare(counts, baseline) {
  const paths = [...new Set([...Object.keys(baseline), ...Object.keys(counts)])].sort();
  const rows = paths.map((path) => ({ path, was: baseline[path] ?? 0, now: counts[path] ?? 0 }));
  return { more: rows.filter((r) => r.now > r.was), fewer: rows.filter((r) => r.now < r.was) };
}

/** -> the baseline with every file that has fewer lines lowered, and left out at 0. */
export function lowered(counts, baseline) {
  return sorted(Object.entries(baseline)
    .map(([path, was]) => [path, Math.min(was, counts[path] ?? 0)])
    .filter(([, n]) => n > 0));
}

function sorted(entries) {
  return Object.fromEntries(entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}

function parseArgs(argv) {
  const opts = { root: fileURLToPath(new URL("..", import.meta.url)), update: false, init: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--update") opts.update = true;
    else if (argv[i] === "--init") opts.init = true;
    else if (argv[i] === "--root" && argv[i + 1]) opts.root = argv[++i];
    else throw new CannotCheck(`unknown or incomplete argument ${argv[i]}`);
  }
  if (opts.update && opts.init) throw new CannotCheck("--update and --init do not go together");
  return opts;
}

function readBaseline(file) {
  if (!existsSync(file)) throw new CannotCheck(`${BASELINE} does not exist (--init writes it)`);
  let baseline;
  try {
    baseline = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    throw new CannotCheck(`${BASELINE} is not valid JSON: ${error.message}`);
  }
  const isMap = baseline !== null && typeof baseline === "object" && !Array.isArray(baseline);
  if (!isMap || !Object.values(baseline).every((n) => Number.isInteger(n) && n > 0)) {
    throw new CannotCheck(`${BASELINE} is not a map from file to a line count above 0`);
  }
  return baseline;
}

function main(argv) {
  const opts = parseArgs(argv);
  const file = join(opts.root, BASELINE);
  const write = (baseline) => writeFileSync(file, `${JSON.stringify(baseline, null, 2)}\n`);
  const summary = (counts) => {
    const lines = Object.values(counts).reduce((sum, n) => sum + n, 0);
    return `${lines} line(s) in ${Object.keys(counts).length} file(s) use a size primitive directly`;
  };

  const uses = findUses(opts.root);
  const counts = countUses(uses);
  if (opts.init) {
    if (existsSync(file)) throw new CannotCheck(`${BASELINE} already exists; --init does not overwrite it`);
    write(counts);
    console.log(`wrote ${BASELINE}: ${summary(counts)}`);
    return 0;
  }

  let baseline = readBaseline(file);
  if (opts.update) {
    const { fewer } = compare(counts, baseline);
    if (fewer.length) {
      baseline = lowered(counts, baseline);
      write(baseline);
    }
    for (const { path, was, now } of fewer) console.log(`${path}: baseline lowered from ${was} to ${now}`);
  }

  const { more, fewer } = compare(counts, baseline);
  for (const { path, was, now } of more) {
    console.error(`${path}: baseline ${was}, now ${now}`);
    for (const { line, text } of uses.get(path)) console.error(`  ${path}:${line}: ${text}`);
  }
  if (more.length) {
    console.error('Use a role token or a component token instead of var(--tasty-size-<number>): vendor/TOKENS.md, "Using tokens".');
  }
  for (const { path, was, now } of fewer) console.error(`${path}: baseline ${was}, now ${now}`);
  if (fewer.length) {
    console.error("Lower the baseline in the same commit: npm run check-size-primitives -- --update");
  }
  if (more.length || fewer.length) return 1;
  console.log(`${summary(counts)}, as in ${BASELINE}`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    if (!(error instanceof CannotCheck)) throw error;
    console.error(`check-size-primitives: ${error.message}`);
    process.exitCode = 2;
  }
}
