// Checks that a browser run leaves nothing behind in its temp folder, however it ends: launchBrowser
// (lib/browser-launch.mjs) against closing normally, process.exit without a close, SIGTERM while the browser launches,
// while it runs and after it closed, SIGINT and SIGHUP while it runs, a second signal (SIGINT after SIGTERM), a browser
// killed from outside, both kinds of failed launch, a second launch after the first closed, and the contrast check's two
// timeouts. It must also leave alone a process it did not start, even one whose command line names a path in the folder.
// A Node killed outright cannot clean up; there the test only checks that everything stayed inside the TMPDIR it was
// given, for whatever runs it to remove.
//
// Each case runs a child Node with TMPDIR set to an empty folder T. The browser is a wrapper script that writes where it
// started (its TMPDIR, pid and start time) and drops a marker file in its TMPDIR before it runs Chromium, so a run that
// leaves its temp folder always leaves something to find. The old way of launching (chromium.launch with no helper)
// runs too, and must leave that marker: the check is shown to catch it on every run.
//
// Linux only (the helper's own scope). Needs Chromium (playwright-core's, or CHROMIUM_PATH) and, for the two contrast
// check cases, the build (npm run build).
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { browserPath, dist, root } from "./lib/browser-test.mjs";

const linux = process.platform === "linux";
const SETTLE_MS = 10000;
const WAIT_MS = 15000;

const WRAPPER = `#!/bin/bash
printf '%s\\n%s\\n%s\\n' "$TMPDIR" "$$" "$(cut -d' ' -f22 /proc/$$/stat)" > "$BT_K/ready.tmp" && mv "$BT_K/ready.tmp" "$BT_K/ready"
: > "$TMPDIR/bt-marker"
case "$BT_MODE" in
  exec) exec "$BT_REAL" "$@" ;;
  sleep) exec sleep 60 ;;
  linger) "$BT_REAL" "$@"; : > "$BT_K/chromium-exited"; exec sleep 60 ;;
esac
exit 9
`;

// The child: imports by absolute path, since it lives outside the repository. LAUNCH picks the helper or the old way.
const CHILD = `import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
const { BT_K: K, BT_REPO: REPO, BT_EXE: EXE, BT_LAUNCH, BT_CASE } = process.env;
const step = (name) => writeFileSync(join(K, "step-" + name), "");
const launch = BT_LAUNCH === "helper"
  ? (await import(pathToFileURL(join(REPO, "scripts/lib/browser-launch.mjs")).href)).launchBrowser
  : (options) => createRequire(join(REPO, "package.json"))("playwright-core").chromium.launch(options);
const options = { executablePath: EXE, timeout: 30000 };
const hold = () => setInterval(() => {}, 1000);
switch (BT_CASE) {
  case "close": { const b = await launch(options); step("launched"); await b.close(); break; }
  case "exit": { await launch(options); step("launched"); process.exit(1); }
  case "run": { hold(); await launch(options); step("launched"); break; }
  case "launching": { hold(); launch(options).catch(() => {}); break; }
  case "closed": { const b = await launch(options); await b.close(); hold(); step("closed"); break; }
  case "second": {
    hold();
    const started = launch(options);
    // Registered after the helper's own listener, so it runs once the helper has taken the signal.
    process.on("SIGTERM", () => step("sig1"));
    await started;
    step("launched");
    break;
  }
  case "lose": {
    const timer = hold();
    const b = await launch(options);
    b.on("disconnected", () => { clearInterval(timer); process.exit(0); });
    step("launched");
    break;
  }
  case "relaunch": {
    const first = await launch(options);
    await first.close();
    step("closed");
    await launch(options);
    step("relaunched");
    process.exit(1);
  }
  case "refused": {
    try { await launch(options); step("launched"); } catch (error) { writeFileSync(join(K, "error"), String(error.message)); }
    process.exit(0);
  }
}
`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function until(what, ok, ms = WAIT_MS) {
  const end = Date.now() + ms;
  while (!ok()) {
    if (Date.now() > end) throw new Error(`timed out waiting for ${what}`);
    await sleep(50);
  }
}

function procStat(pid) {
  try {
    const text = readFileSync(`/proc/${pid}/stat`, "utf8");
    const f = text.slice(text.lastIndexOf(")") + 2).split(" ");
    return { state: f[0], start: f[19] };
  } catch {
    return null;
  }
}

// A file under /proc/<pid>; empty when the process is gone or the file cannot be read.
function procText(pid, file) {
  try {
    return readFileSync(`/proc/${pid}/${file}`, "utf8");
  } catch {
    return "";
  }
}

// This user's live processes, other than this one, whose TMPDIR is dir or inside it, or whose command line names a path
// inside it. Chromium writes over its environment block when it sets its process title, so only the command line
// (--user-data-dir) shows a Chromium process.
function holders(dir) {
  const uid = process.getuid();
  const out = [];
  for (const name of readdirSync("/proc")) {
    if (!/^[0-9]+$/.test(name) || Number(name) === process.pid) continue;
    try {
      if (statSync(`/proc/${name}`).uid !== uid) continue;
    } catch {
      continue; // Gone.
    }
    if (!procText(name, "cmdline").includes(`${dir}/`)) {
      const value = procText(name, "environ").split("\0").find((e) => e.startsWith("TMPDIR="))?.slice("TMPDIR=".length);
      if (value !== dir && !value?.startsWith(`${dir}/`)) continue;
    }
    const s = procStat(name);
    if (s && s.state !== "Z") out.push(Number(name));
  }
  return out;
}

// A case's folders: P holds the child's TMPDIR T (named t, one byte) and the control folder K side by side.
function makeCase() {
  const p = mkdtempSync(join(tmpdir(), "bt-"));
  const c = { p, t: join(p, "t"), k: join(p, "k") };
  mkdirSync(c.t);
  mkdirSync(c.k);
  c.wrapper = join(c.k, "browser.sh");
  writeFileSync(c.wrapper, WRAPPER);
  chmodSync(c.wrapper, 0o755);
  writeFileSync(join(c.k, "child.mjs"), CHILD);
  return c;
}

function ready(c) {
  const file = join(c.k, "ready");
  if (!existsSync(file)) return null;
  const [dir, pid, start] = readFileSync(file, "utf8").split("\n");
  return { dir, pid: Number(pid), start };
}

const has = (c, name) => existsSync(join(c.k, name));

function startChild(c, { launch = "helper", name, mode = "exec", exe = c.wrapper }) {
  const err = [];
  const child = spawn(process.execPath, [join(c.k, "child.mjs")], {
    cwd: c.k,
    stdio: ["ignore", "ignore", "pipe"],
    env: { ...process.env, TMPDIR: c.t, BT_K: c.k, BT_REPO: root, BT_EXE: exe, BT_LAUNCH: launch, BT_CASE: name, BT_MODE: mode, BT_REAL: browserPath() },
  });
  child.stderr.on("data", (d) => err.push(d));
  const ended = new Promise((done) => child.on("exit", (code, signal) => done({ code, signal, at: Date.now(), stderr: () => Buffer.concat(err).toString() })));
  return { child, ended };
}

// What is left after the run, once SETTLE_MS have passed for it to go: entries in T, the wrapper still running (same pid
// and start time), and processes whose TMPDIR or command line points inside T. Empty when the run left nothing.
async function leftovers(c, settleMs = SETTLE_MS) {
  const end = Date.now() + settleMs;
  for (;;) {
    const left = [];
    const entries = readdirSync(c.t);
    if (entries.length > 0) left.push(`in T: ${entries.join(", ")}`);
    const r = ready(c);
    const s = r && procStat(r.pid);
    if (s && s.state !== "Z" && s.start === r.start) left.push(`wrapper ${r.pid} still running`);
    const held = holders(c.t);
    if (held.length > 0) left.push(`processes in T: ${held.join(", ")}`);
    if (left.length === 0 || Date.now() > end) return left;
    await sleep(100);
  }
}

// Ends whatever the case left running and removes its folders.
function dispose(c) {
  const r = ready(c);
  const s = r && procStat(r.pid);
  if (s && s.start === r.start) {
    try { process.kill(-r.pid, "SIGKILL"); } catch { /* gone */ }
  }
  for (const pid of holders(c.p)) {
    try { process.kill(pid, "SIGKILL"); } catch { /* gone */ }
  }
  rmSync(c.p, { recursive: true, force: true, maxRetries: 5 });
}

// Runs one case with the helper: the child, an optional action once it is ready, then the checks on what it left.
// ended runs as soon as the child has exited, before those checks. Returns how the child ended, with the time of its exit.
async function helperCase(name, { mode = "exec", act, code, exe, ended, check } = {}) {
  const c = makeCase();
  try {
    const run = startChild(c, { name, mode, exe: exe?.(c) });
    if (act) await act(c, run.child);
    const end = await run.ended;
    await ended?.(c);
    if (code !== undefined) assert.equal(end.code, code, end.stderr());
    const r = ready(c);
    if (r) assert.ok(r.dir.startsWith(`${c.t}/`), `the browser's TMPDIR ${r.dir} is not inside ${c.t}`);
    assert.deepEqual(await leftovers(c), [], end.stderr());
    check?.(c);
    return end;
  } finally {
    dispose(c);
  }
}

const signal = (sig, when) => async (c, child) => {
  await until(when, () => has(c, `step-${when}`) || (when === "ready" && ready(c) !== null));
  child.kill(sig);
};

test("a launch that closes leaves nothing", { skip: !linux, timeout: 30000 }, () => helperCase("close", { code: 0 }));

test("process.exit without a close leaves nothing", { skip: !linux, timeout: 30000 }, () =>
  helperCase("exit", { code: 1, check: (c) => assert.ok(has(c, "step-launched"), "the launch failed") }));

test("SIGTERM while the browser runs leaves nothing and exits 143", { skip: !linux, timeout: 30000 }, () =>
  helperCase("run", { act: signal("SIGTERM", "launched"), code: 143 }));

test("SIGTERM while the browser launches leaves nothing and exits 143", { skip: !linux, timeout: 30000 }, () =>
  helperCase("launching", { mode: "sleep", act: signal("SIGTERM", "ready"), code: 143 }));

test("SIGTERM after the browser closed leaves nothing and exits 143", { skip: !linux, timeout: 30000 }, () =>
  helperCase("closed", { act: signal("SIGTERM", "closed"), code: 143 }));

test("a second signal while the browser is slow to close exits at once with the first signal's code", { skip: !linux, timeout: 30000 }, async () => {
  let sent = 0;
  const end = await helperCase("second", {
    mode: "linger",
    code: 143,
    act: async (c, child) => {
      await until("launched", () => has(c, "step-launched"));
      child.kill("SIGTERM");
      await until("the first signal taken", () => has(c, "step-sig1"));
      sent = Date.now();
      child.kill("SIGINT");
    },
  });
  // The close is held by the wrapper; a run that waited out the helper's 5s would be the second signal ignored.
  assert.ok(end.at - sent < 4500, `exited ${end.at - sent}ms after the second signal`);
});

test("SIGINT while the browser runs leaves nothing and exits 130", { skip: !linux, timeout: 30000 }, () =>
  helperCase("run", { act: signal("SIGINT", "launched"), code: 130 }));

test("SIGHUP while the browser runs leaves nothing and exits 129", { skip: !linux, timeout: 30000 }, () =>
  helperCase("run", { act: signal("SIGHUP", "launched"), code: 129 }));

test("an unrelated process that names a path inside the temp folder is left running", { skip: !linux, timeout: 30000 }, async () => {
  let decoy = null;
  let gone = null;
  const endDecoy = async () => {
    decoy?.kill("SIGKILL");
    await gone;
  };
  try {
    await helperCase("run", {
      code: 143,
      act: async (c, child) => {
        await until("launched", () => has(c, "step-launched"));
        const path = join(ready(c).dir, "decoy");
        decoy = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)", path], { detached: true, stdio: "ignore" });
        gone = new Promise((done) => decoy.on("exit", done));
        await until("the decoy", () => procText(decoy.pid, "cmdline").includes(path));
        child.kill("SIGTERM");
      },
      ended: async () => {
        const s = procStat(decoy.pid);
        assert.ok(decoy.exitCode === null && decoy.signalCode === null && s && s.state !== "Z", "the run ended a process it did not start");
        // It names a path in T, so the checks on what is left would count it.
        await endDecoy();
      },
    });
  } finally {
    await endDecoy();
  }
});

test("a browser killed from outside leaves nothing once the run ends", { skip: !linux, timeout: 30000 }, () =>
  helperCase("lose", {
    code: 0,
    act: async (c) => {
      await until("launched", () => has(c, "step-launched"));
      process.kill(-ready(c).pid, "SIGKILL");
    },
  }));

test("a launch refused because the browser is missing leaves nothing", { skip: !linux, timeout: 30000 }, () =>
  helperCase("refused", {
    code: 0,
    exe: (c) => join(c.k, "missing"),
    check: (c) => assert.match(readFileSync(join(c.k, "error"), "utf8"), /doesn't exist/),
  }));

test("a launch whose browser cannot be started leaves nothing", { skip: !linux, timeout: 30000 }, async () => {
  await helperCase("refused", {
    code: 0,
    exe: (c) => {
      const file = join(c.k, "not-executable");
      writeFileSync(file, "#!/bin/bash\n");
      chmodSync(file, 0o644);
      return file;
    },
    check: (c) => assert.ok(existsSync(join(c.k, "error")) && !has(c, "step-launched"), "the launch was not refused"),
  });
});

test("a second launch after the first closed, then process.exit, leaves nothing", { skip: !linux, timeout: 30000 }, () =>
  helperCase("relaunch", {
    code: 1,
    check: (c) => {
      for (const step of ["step-closed", "step-relaunched"]) assert.ok(has(c, step), `the run ended before ${step}`);
    },
  }));

test("a Node killed outright leaves everything inside its TMPDIR", { skip: !linux, timeout: 30000 }, async () => {
  const c = makeCase();
  try {
    const run = startChild(c, { name: "run" });
    await until("launched", () => has(c, "step-launched"));
    run.child.kill("SIGKILL");
    await run.ended;
    const r = ready(c);
    assert.ok(r.dir.startsWith(`${c.t}/`), `the browser's TMPDIR ${r.dir} is not inside ${c.t}`);
    assert.deepEqual(readdirSync(c.p).sort(), ["k", "t"]);
  } finally {
    dispose(c);
  }
});

// The contrast check, which launches through the helper. Both need the build.
function contrastCase(c, mode, env, args = []) {
  const err = [];
  const child = spawn(process.execPath, [join(root, "scripts/check-contrast.mjs"), ...args], {
    cwd: root,
    stdio: ["ignore", "ignore", "pipe"],
    env: { ...process.env, ...env, CHROMIUM_PATH: c.wrapper, TMPDIR: c.t, BT_K: c.k, BT_MODE: mode, BT_REAL: browserPath() },
  });
  child.stderr.on("data", (d) => err.push(d));
  return new Promise((done) => child.on("exit", (code) => done({ code, stderr: Buffer.concat(err).toString() })));
}

test("the contrast check timing out while the browser launches leaves nothing and exits 3", { skip: !linux, timeout: 60000 }, async () => {
  assert.ok(existsSync(join(dist, "index.html")), "No build. Run npm run build first.");
  const c = makeCase();
  try {
    const end = await contrastCase(c, "sleep", { CONTRAST_STALL_S: "1", CONTRAST_TIMEOUT_S: "5" });
    assert.equal(end.code, 3, end.stderr);
    assert.match(end.stderr, /in flight .*start: launch/);
    assert.deepEqual(await leftovers(c), [], end.stderr);
  } finally {
    dispose(c);
  }
});

test("the contrast check timing out with a browser slow to close leaves nothing and exits 3", { skip: !linux, timeout: 120000 }, async () => {
  assert.ok(existsSync(join(dist, "index.html")), "No build. Run npm run build first.");
  const c = makeCase();
  try {
    const end = await contrastCase(c, "linger", { CONTRAST_STALL_S: "20", CONTRAST_TIMEOUT_S: "30" }, ["--gallery-only"]);
    assert.equal(end.code, 3, end.stderr);
    assert.doesNotMatch(end.stderr, /start: launch/, "the time ran out before the launch ended");
    // Chromium itself ended on the close, and the wrapper held the close past the grace time.
    assert.ok(has(c, "chromium-exited"), "the browser never got the close");
    assert.match(end.stderr, /the browser did not close within 10s/);
    assert.deepEqual(await leftovers(c), [], end.stderr);
  } finally {
    dispose(c);
  }
});

// The old way of launching, which this file exists to catch: each of these must leave something.
test("the old launch leaves its temp files, and the checks above catch them", { skip: !linux, timeout: 60000 }, async () => {
  for (const name of ["exit", "lose"]) {
    const c = makeCase();
    try {
      const run = startChild(c, { launch: "legacy", name });
      if (name === "lose") {
        await until("launched", () => has(c, "step-launched"));
        process.kill(-ready(c).pid, "SIGKILL");
      }
      await run.ended;
      assert.equal(ready(c).dir, c.t);
      assert.ok(existsSync(join(c.t, "bt-marker")), `${name}: the old launch left no marker`);
      assert.notDeepEqual(await leftovers(c, 500), [], `${name}: the leftover check missed the marker`);
    } finally {
      dispose(c);
    }
  }
  const c = makeCase();
  try {
    const run = startChild(c, { launch: "legacy", name: "refused", exe: join(c.k, "missing") });
    await run.ended;
    const left = readdirSync(c.t);
    assert.ok(left.some((n) => n.startsWith("playwright-artifacts-")) && left.some((n) => n.startsWith("playwright_chromiumdev_profile-")), `the old refused launch left ${left.join(", ") || "nothing"}`);
  } finally {
    dispose(c);
  }
});
