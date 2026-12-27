// Launches Chromium for the scripts in this repository (the contrast check, the browser tests, the share image
// renderer) so that nothing they make outlives the process. scripts/browser-temp.test.mjs checks each way a run can end.
//
// The first launch makes one folder, tpb-XXXXXX under the temp folder, and points TMPDIR at it, both for this process
// (Playwright makes its profile and artifact folders through os.tmpdir()) and for the browser (Chromium's own temp
// files). When the process exits, the folder goes, after the browsers this process started are ended.
//
// Signals: this module, not Playwright, handles SIGINT, SIGTERM and SIGHUP from the first launch on. The first signal
// sets the exit code (128 + its number) and gives launches in progress and open browsers CLOSE_MS to close; a later
// signal exits at once with that code; if the caller calls process.exit first, the process ends with the caller's code.
//
// Supported on Linux (CI and the build hosts). There, before the folder is removed, the browsers this process started are
// killed, each with its process group, and nothing else is: a process that only names the folder in its command line or
// environment is left alone. Playwright starts a browser as the leader of its own group, so a child of this process that
// appears during a launch and leads its group is recorded as a browser, by pid and start time (field 22 of
// /proc/<pid>/stat). A group whose leader ended before it was recorded is not found; when a launch fails, Playwright ends
// the group itself. If a group is still running after END_MS, the folder stays and one line on stderr names it; whatever
// runs this process then removes it with its own temp folder. If the removal fails, the ending and the removal run once
// more.
// Elsewhere the folder is removed without ending anything, and a failure is only reported.
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeSync } from "node:fs";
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
// Launches in progress, each with the process table from just before it (null off Linux).
const launching = new Map();
const open = new Set();
// The browsers started so far: the pid of each group's leader, with its start time.
const browsers = new Map();

/** Launches Chromium with options (executablePath required), inside this process's temp folder. */
export async function launchBrowser(options) {
  const dir = ownRoot();
  const before = process.platform === "linux" ? table() : null;
  const started = chromium.launch({ ...options, env: { ...process.env, TMPDIR: dir }, handleSIGINT: false, handleSIGTERM: false, handleSIGHUP: false });
  launching.set(started, before);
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
    if (before !== null) claim(table());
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
    ...[...launching.keys()].map((p) => p.then((browser) => browser.close(), () => {})),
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
      const alive = endBrowsers();
      if (alive.length > 0) {
        say(`left ${root} pids=${alive.join(",")}`);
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

// Records the browsers of the launches in progress: children of this process that were not there before the launch and
// lead their own group. Another child the caller starts meanwhile stays in this process's group unless it is detached.
function claim(all) {
  for (const [pid, s] of all) {
    if (s.ppid !== process.pid || s.pgid !== pid || s.state === "Z") continue;
    if ([...launching.values()].some((before) => before.get(pid)?.start !== s.start)) browsers.set(pid, s.start);
  }
}

// The recorded browsers whose group still has a live process, by leader pid. The leader itself may be gone: its number is
// not given out again while its group has a member. A pid with another start time is another process, and is forgotten.
function running(all) {
  const live = new Set();
  for (const s of all.values()) if (s.state !== "Z") live.add(s.pgid);
  for (const [pid, start] of browsers) {
    const s = all.get(pid);
    if (!live.has(pid) || (s !== undefined && s.start !== start)) browsers.delete(pid);
  }
  return [...browsers.keys()];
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

// Kills the browsers' groups until none is left or END_MS have passed; returns the leader pids of those still running.
function endBrowsers() {
  const deadline = Date.now() + END_MS;
  for (;;) {
    const all = table();
    // A launch still in progress has not recorded its browser yet.
    claim(all);
    const alive = running(all);
    if (alive.length === 0 || Date.now() >= deadline) return alive;
    for (const pid of alive) kill(-pid);
    sleep(STEP_MS);
  }
}
