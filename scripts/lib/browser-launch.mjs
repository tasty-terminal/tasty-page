// Launches Chromium for the scripts in this repository (the contrast check, the browser tests, the share image
// renderer) so that nothing they make outlives the process. scripts/browser-temp.test.mjs checks each way a run can end.
//
// The first launch makes one folder, tpb-XXXXXX under the temp folder, and points TMPDIR at it, both for this process
// (Playwright makes its profile and artifact folders through os.tmpdir()) and for the browser (Chromium's own temp
// files). When the process exits, the folder goes, after the browsers that still hold it are ended.
//
// Signals: this module, not Playwright, handles SIGINT, SIGTERM and SIGHUP from the first launch on. The first signal
// sets the exit code (128 + its number) and gives launches in progress and open browsers CLOSE_MS to close; a later
// signal exits at once with that code.
//
// Supported on Linux (CI and the build hosts). There, before the folder is removed, every process of this user whose
// environment puts TMPDIR inside it, or whose command line names a path inside it, is killed: a browser group Playwright
// started on its own as a group, any other such process on its own. The command line is needed because Chromium writes
// over its environment block when it sets its process title, so /proc shows no TMPDIR for it; its --user-data-dir is
// inside the folder. If one is still running after END_MS, or a descendant of this process cannot be read, the folder
// stays and one line on stderr names it; whatever runs this process then removes it with its own temp folder. If the
// removal fails, the search and the removal run once more.
// Elsewhere the folder is removed without that search, and a failure is only reported.
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeSync } from "node:fs";
import { constants, tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";

const CLOSE_MS = 5000;
const END_MS = 2000;
const REMOVE_TRIES = 2;
const STEP_MS = 50;
// Chromium's socket is thought to sit at <TMPDIR>/.org.chromium.Chromium.XXXXXX/SingletonSocket (46 bytes more), and
// a Unix socket path holds at most 107 bytes. A longer path is only named when a launch fails.
const SOCKET_SUFFIX = 46;
const SOCKET_MAX = 107;

let root = null;
let exitCode = null;
const launching = new Set();
const open = new Set();

/** Launches Chromium with options (executablePath required), inside this process's temp folder. */
export async function launchBrowser(options) {
  const dir = ownRoot();
  const started = chromium.launch({ ...options, env: { ...process.env, TMPDIR: dir }, handleSIGINT: false, handleSIGTERM: false, handleSIGHUP: false });
  launching.add(started);
  try {
    const browser = await started;
    open.add(browser);
    browser.on("disconnected", () => open.delete(browser));
    return browser;
  } catch (error) {
    const bytes = Buffer.byteLength(dir) + SOCKET_SUFFIX;
    if (bytes > SOCKET_MAX && error instanceof Error) error.message += `\nThe browser's socket path under TMPDIR would take ${bytes} bytes, over ${SOCKET_MAX}: ${dir}`;
    throw error;
  } finally {
    launching.delete(started);
  }
}

/** This process's temp folder, made on the first call; null before. */
export function browserTempRoot() {
  return root;
}

function ownRoot() {
  if (root !== null) return root;
  root = mkdtempSync(join(tmpdir(), "tpb-"));
  process.env.TMPDIR = root;
  process.on("exit", cleanUp);
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, onSignal);
  return root;
}

function onSignal(signal) {
  if (exitCode !== null) process.exit(exitCode);
  exitCode = 128 + constants.signals[signal];
  const timer = setTimeout(() => process.exit(exitCode), CLOSE_MS);
  const closing = [
    ...[...launching].map((p) => p.then((browser) => browser.close(), () => {})),
    ...[...open].map((browser) => browser.close()),
  ];
  Promise.allSettled(closing).then(() => {
    clearTimeout(timer);
    process.exit(exitCode);
  });
}

function say(line) {
  try {
    writeSync(2, `browser-launch: ${line}\n`);
  } catch {
    // stderr is gone; the folder is still left for the caller's own cleanup.
  }
}

function cleanUp() {
  if (root === null) return;
  for (let tries = 1; ; tries++) {
    if (process.platform === "linux") {
      const { alive, unknown } = endOwned();
      if (alive.length > 0 || unknown.length > 0) {
        say(`left ${root} pids=${alive.join(",") || "none"} unknown=${unknown.length}`);
        return;
      }
    }
    try {
      rmSync(root, { recursive: true, force: true, maxRetries: 5 });
      return;
    } catch (error) {
      if (tries < REMOVE_TRIES && process.platform === "linux") continue;
      say(`left ${root} error=${error.code ?? error.message}`);
      return;
    }
  }
}

// The process's state, process group and start time, from /proc/<pid>/stat; null when it is gone.
function stat(pid) {
  const text = readFileSync(`/proc/${pid}/stat`, "utf8");
  const fields = text.slice(text.lastIndexOf(")") + 2).split(" ");
  return { state: fields[0], pgid: Number(fields[2]), start: fields[19] };
}

const gone = (error) => error.code === "ENOENT" || error.code === "ESRCH";

// Every process's state, parent, group and start time, from /proc/<pid>/stat (readable for any process).
function table() {
  const all = new Map();
  for (const name of readdirSync("/proc")) {
    if (!/^[0-9]+$/.test(name)) continue;
    try {
      const text = readFileSync(`/proc/${name}/stat`, "utf8");
      const f = text.slice(text.lastIndexOf(")") + 2).split(" ");
      all.set(Number(name), { state: f[0], ppid: Number(f[1]), pgid: Number(f[2]), start: f[19] });
    } catch {
      // Gone while listed.
    }
  }
  return all;
}

// This user's live processes whose TMPDIR is the folder or inside it, or whose command line names a path inside it.
// A process of another user is never one of them, and one that vanishes while it is read has ended. A descendant of
// this process that is still there but cannot be read is unknown; any other process that cannot be read (another
// sandboxed program of the same user) is not related.
function owned() {
  const uid = process.getuid();
  const all = table();
  const mine = new Set([process.pid]);
  for (let grew = true; grew;) {
    grew = false;
    for (const [pid, s] of all) if (!mine.has(pid) && mine.has(s.ppid)) { mine.add(pid); grew = true; }
  }
  const found = new Map();
  const unknown = [];
  for (const [pid, s] of all) {
    if (pid === process.pid || s.state === "Z") continue;
    try {
      if (statSync(`/proc/${pid}`).uid !== uid) continue;
    } catch (error) {
      if (!gone(error) && mine.has(pid)) unknown.push(pid);
      continue;
    }
    try {
      if (readFileSync(`/proc/${pid}/cmdline`, "utf8").includes(`${root}/`)) {
        found.set(pid, s);
        continue;
      }
      const entry = readFileSync(`/proc/${pid}/environ`, "utf8").split("\0").find((e) => e.startsWith("TMPDIR="));
      if (entry === undefined) continue;
      const value = entry.slice("TMPDIR=".length);
      if (value === root || value.startsWith(`${root}/`)) found.set(pid, s);
    } catch (error) {
      if (!gone(error) && mine.has(pid)) unknown.push(pid);
    }
  }
  return { found, unknown };
}

function kill(target) {
  try {
    process.kill(target, "SIGKILL");
  } catch {
    // Already gone.
  }
}

function sleep(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function endOwned() {
  const self = stat(process.pid).pgid;
  const deadline = Date.now() + END_MS;
  for (;;) {
    const { found, unknown } = owned();
    if (found.size === 0 || Date.now() >= deadline) return { alive: [...found.keys()], unknown };
    for (const [pid, s] of found) {
      // A group Playwright started for a browser: its leader is one of them, and it is not this process's group.
      if (s.pgid !== self && found.has(s.pgid)) kill(-s.pgid);
      else {
        try {
          if (stat(pid).start === s.start) kill(pid);
        } catch {
          // Gone since the scan.
        }
      }
    }
    sleep(STEP_MS);
  }
}
