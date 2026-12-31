import React from "react";
import { Button } from "../../../components/core/Button.jsx";
import { Icon } from "../../../components/core/Icon.jsx";
import { IconButton } from "../../../components/core/IconButton.jsx";
import { Kbd } from "../../../components/core/Kbd.jsx";
import { Tag } from "../../../components/core/Tag.jsx";
import { ListCtrl } from "../../../components/data/ListCtrl.jsx";
import { StatusDot } from "../../../components/feedback/StatusDot.jsx";
import { Spinner } from "../../../components/feedback/Spinner.jsx";
import { Checkbox } from "../../../components/forms/Checkbox.jsx";
import { Input } from "../../../components/forms/Input.jsx";
import { Select } from "../../../components/forms/Select.jsx";
import { DrillDown } from "../../../components/navigation/DrillDown.jsx";
import { Scrim } from "./shared.jsx";
import { wr } from "./workflow_run_copy.js";
import { bc } from "./budget_copy.js";

// Tasty UI kit — Workflow view.
// Two surfaces, ONE canvas: a full-tab graph surface (WorkflowSurface) and a
// workspace-scoped popup that drills list → detail (WorkflowWindow).
//
// The graph layout is read only. A task drawer can accept an answer to a local question.
//
// Resolved open decisions (§6 of the request):
//   1 direction  top-down default, with a direction toggle in the canvas chrome
//   2 routing    orthogonal elbows (4px corner radius)
//   3 minimap    yes, ≥560px surfaces only
//   4 LOD        3 tiers by zoom: full ≥0.7 · compact ≥0.4 · block <0.4
//   5 detail     2026-11-10: a 288 drawer laid OVER the canvas (graph_view.jsx GraphDrawer); the side
//                panel and the bottom sheet that shrank the canvas are gone
//   6 running    STATIC only — accent wash + ◑ glyph + accent bar (0ms policy)
//   7 progress   "7/12" mono text
//   8 node time  duration on the meta row, full LOD only
//   9 background dot grid (16px)
//  10 dim        skipped/cancelled path (nodes AND their edges) at 0.4 opacity
//
// Layout is computed from the graph SHAPE only (ids + deps), never from status,
// so the 0.5s poll can repaint colours without moving a single node.



// ── State vocabulary ────────────────────────────────────────────────
// glyph = the non-colour channel (bare unicode, never emoji); label = the i18n
// string. Both ship with every status so colour is never the only signal.
// A task the app holds as requesting (its start conditions are met, its execution has not started yet) is drawn as ready:
// same glyph, word and colour. It has no look or entry of its own here.
const WORKFLOW_STATUS = {
  waiting:   { label: "Waiting",   glyph: "\u25E6" },
  ready:     { label: "Ready",     glyph: "\u276F" },
  running:   { label: "Running",   glyph: "\u25D1" },
  succeeded: { label: "Succeeded", glyph: "\u2713" },
  failed:    { label: "Failed",    glyph: "\u2717" },
  cancelled: { label: "Cancelled", glyph: "\u2212" },
  skipped:   { label: "Skipped",   glyph: "\u2298" },
  unknown:   { label: "Unknown",   glyph: "?" },
  // 2026-10-07 — ROLLUP-ONLY value (a workflow, never a task): no more progress, ≥1 unrecovered
  // failure, ≥1 branch succeeded to its end. Lower-half disc = "half the graph made it".
  partially_failed: { label: "Partially failed", glyph: "\u25D2" },
};
const WORKFLOW_STATUS_ORDER = ["waiting", "ready", "running", "succeeded", "failed", "cancelled", "skipped", "unknown"];
const DIM_STATUS = new Set(["skipped", "cancelled"]);
// 2026-10-07 — workflow rollup vocabulary + filter order (8 values). partially_failed sits
// between succeeded and failed: finished, outcome mixed. 2026-12-28: cancelled sits between failed and skipped.
const WORKFLOW_ROLLUP_ORDER = ["waiting", "ready", "running", "succeeded", "partially_failed", "failed", "cancelled", "skipped"];
// Rollup rule (mirrors the agent crate). Precedence: progress first, then outcome.
//  1 running → 2 ready → 3 waiting that can still run → 4 cancelled → 5 partially_failed | failed → 6 succeeded | skipped
//  · cancelled = the run was cancelled (2026-12-28). It is the run's own mark, passed in as given like the run state and
//    never worked out from task states; it reads as a cancelled task or job does, never as skipped
//  · a failure is "recovered" when a fallback task for it succeeded
//  · end task = no downstream task; branch_not_selected skips don't count as downstream
//  · unknown is not progress (it blocks its dependents)
function workflowRollup(nodes, { cancelled = false } = {}) {
  const by = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const fallbackOf = (id) => nodes.filter((n) => (n.deps || []).some(([f, r]) => f === id && r === "fallback"));
  const recovered = (n) => fallbackOf(n.id).some((f) => f.status === "succeeded");
  const dead = (n) => (n.status === "failed" && !recovered(n)) || n.status === "cancelled" || n.status === "unknown"
    || (n.status === "skipped" && n.skip !== "branch_not_selected");
  const canRun = (n) => (n.deps || []).every(([f, r]) => r === "fallback" || !by[f] || !dead(by[f]));
  if (nodes.some((n) => n.status === "running")) return "running";
  if (nodes.some((n) => n.status === "ready")) return "ready";
  if (nodes.some((n) => n.status === "waiting" && canRun(n))) return "waiting";
  if (cancelled) return "cancelled";
  const downstream = (id) => nodes.some((n) => n.skip !== "branch_not_selected" && (n.deps || []).some(([f, r]) => f === id && r !== "fallback"));
  const failures = nodes.filter((n) => n.status === "failed" && !recovered(n));
  if (failures.length) {
    const endOk = nodes.some((n) => !downstream(n.id) && (n.status === "succeeded" || (n.status === "failed" && recovered(n))));
    return endOk ? "partially_failed" : "failed";
  }
  return nodes.some((n) => n.status === "succeeded") ? "succeeded" : "skipped";
}
// 2026-10-07 — running PHASE (typed v2 tasks only). executing = the default running look (null).
// awaiting_input is the one to notice: the graph is stopped on a person. postprocess / retry_wait
// stay in the running tone and only swap the label, carrying the run number.
const WORKFLOW_PHASE = {
  executing:      null,
  awaiting_input: { label: "Needs input", glyph: "!",       tone: "awaiting" },
  postprocessing: { label: "Postprocess", glyph: "\u25D1", tone: "running", showRun: true },
  retry_wait:     { label: "Retry wait",  glyph: "\u25D1", tone: "running", showRun: true },
};
function waitFinished(wait) {
  return wait.state === "answered" || ["sent", "rejected:already_answered", "rejected:wait_closed"].includes(wait.answer?.state);
}
// 2026-12-10 (run jobs, input waits): a running task with an open input wait (node.wait, any source, not yet answered)
// takes the awaiting_input look as a provider wait does. An open wait whose deadline passed keeps the look and swaps the
// label. An answered declared wait (state "answered") is plain running again: nobody has to act.
function phaseOf(node) {
  if (node.status !== "running") return null;
  if (node.wait && !waitFinished(node.wait)) return node.wait.deadline_passed ? "deadline_passed" : "awaiting_input";
  return node.phase || null;
}
// 2026-12-10 (resource budget) — a Ready task the budget gate deferred (node.budget = { reasons, held_for? }). It is
// still Ready, so it keeps the ready tone, glyph and tokens; only the label says why it has not started. No wait, no
// label: a task without a budget wait (no budget set, or it requests nothing) reads plain Ready. The card draws
// workflow.budget.label; the tooltip heads with workflow.budget.tooltip and adds one why-line per
// reason, in the order they come in.
const BUDGET_WHY = ["insufficient_cpu", "insufficient_memory", "insufficient_both", "protected_for", "no_candidate", "memory_pressure", "blocked_by_direct"];
const budgetReasons = (node) => (node.status === "ready" && node.budget ? node.budget.reasons.filter((r) => BUDGET_WHY.includes(r)) : []);
const budgetWaiting = (node) => budgetReasons(node).length > 0;
// The skip reasons whose card label is their own (the rest read SKIPPED).
const SKIP_LABEL = { job_not_started: (lang) => wr("workflow.tooltip.job_not_started", lang) };
// One look per node: status unless a phase overrides it.
function nodeLook(node, lang = "en") {
  const st = WORKFLOW_STATUS[node.status];
  const phase = phaseOf(node);
  const ph = phase === "deadline_passed" ? { ...WORKFLOW_PHASE.awaiting_input, label: wr("workflow.tooltip.deadline_passed", lang) } : phase ? WORKFLOW_PHASE[phase] : null;
  if (!ph) {
    const label = node.status === "skipped" && SKIP_LABEL[node.skip] ? SKIP_LABEL[node.skip](lang)
      : budgetWaiting(node) ? bc("workflow.budget.label", lang) : st.label;
    return { glyph: st.glyph, label, tone: node.status, tok: sTok(node.status), bg: sBg(node.status), blk: sBlock(node.status), lbl: sLabel(node.status) };
  }
  const label = ph.showRun && node.run ? `${ph.label} \u00b7 run ${node.run}` : ph.label;
  const t = ph.tone === "awaiting"
    ? { tok: "var(--tasty-workflow-phase-awaiting)", bg: "var(--tasty-workflow-phase-awaiting-bg)", blk: "var(--tasty-workflow-phase-awaiting-block-bg)", lbl: "var(--tasty-workflow-phase-awaiting-label)" }
    : { tok: sTok("running"), bg: sBg("running"), blk: sBlock("running"), lbl: sLabel("running") };
  return { glyph: ph.glyph, label, tone: ph.tone, ...t };
}
// Hover text: "name — label", then the why-line for skipped / unknown / awaiting.
const SKIP_WHY = { branch_not_selected: "Not selected by the upstream result", upstream_unavailable: "An upstream task did not succeed" };
// The why-line of an input wait, by source (2026-12-10). provider keeps the app's line; node and declared name no
// session they do not have; a passed deadline says so instead.
function waitWhy(node, lang = "en") {
  const w = node.wait;
  if (!w) return `Waiting for a person in the ${node.provider || "agent"} session${node.since ? ` \u00b7 ${node.since}` : ""}`;
  if (w.deadline_passed) return wr("workflow.why.deadline_passed", lang, w.deadline);
  if (w.owner?.kind === "agent" && !w.handoff) return wr("workflow.input.owner_agent", lang, w.owner.role, w.since);
  if (w.source === "node") return wr("workflow.why.input_node", lang, w.since);
  if (w.source === "declared" && node.kind === "agent") return wr("workflow.why.input_declared_agent", lang, node.provider || "Claude", w.since);
  if (w.source === "declared") return wr("workflow.why.input_declared_run", lang, w.since);
  return `Waiting for a person in the ${node.provider || "agent"} session${w.since ? ` \u00b7 ${w.since}` : ""}`;
}
const why = (lang, text) => wr("workflow.why.lead", lang, text);
function nodeTitle(node, lang = "en") {
  const lk = nodeLook(node, lang);
  // a budget wait heads its tooltip with the sentence (the card keeps the short label)
  const lines = [`${node.name} \u2014 ${budgetWaiting(node) ? bc("workflow.budget.tooltip", lang) : lk.label}`];
  if (node.status === "skipped" && node.skip === "job_not_started") lines.push(why(lang, wr("workflow.why.job_not_started", lang, node.jobName || node.job)));
  else if (node.status === "skipped" && node.skip) lines.push(`Why: ${SKIP_WHY[node.skip] || node.skip}`);
  if (node.status === "waiting" && node.jobState === "pending") lines.push(why(lang, wr("workflow.why.job_pending", lang, node.jobName || node.job)));
  if (node.status === "unknown" && node.reason) lines.push(`Why: ${node.reason}`, "Retry or cancel it to let the graph continue.");
  const phase = phaseOf(node);
  if (phase === "awaiting_input" || phase === "deadline_passed") lines.push(waitWhy(node, lang));
  if (node.waitClosed) lines.push(why(lang, wr(`workflow.input.closed.${node.waitClosed}`, lang)));
  for (const r of budgetReasons(node)) lines.push(why(lang, bc(`workflow.budget.why.${r}`, lang)));
  return lines.join("\n");
}
const WORKFLOW_KIND = {
  run:          { icon: "terminal", label: "run" },
  custom:       { icon: "plug",     label: "custom" },
  reduce:       { icon: "layers",   label: "reduce" },
  wait_barrier: { icon: "lock",     label: "barrier" },
  agent:        { icon: "agent",    label: "agent" },
  // 2026-12-10 — a task that waits for a person's answer: no process, no session. keyboard = a person types the answer.
  human_input:  { icon: "keyboard", label: "human input" },
};
const WORKFLOW_REL = {
  depends_on: { label: "depends on", color: "var(--tasty-workflow-edge-depends)",  dash: null },
  fallback:   { label: "fallback",   color: "var(--tasty-workflow-edge-fallback)", dash: "6 3" },
  reduce:     { label: "reduce",     color: "var(--tasty-workflow-edge-reduce)",   dash: "2 3" },
  binding:    { label: "binds input", color: "var(--tasty-workflow-edge-binding)", dash: "8 2 2 2" },   // 2026-10-07 — data edge; replaces depends_on on the same pair
  transition: { label: "transition",  color: "var(--tasty-workflow-edge-transition)", dash: "10 4" },  // 2026-10-07 — result-chosen route; selection drawn per edge
  // 2026-12-10 — a task's input comes from an earlier job's result: job → task, so the edge leaves the job frame.
  // Data like binding (same colour), its dash-dot with a second dot, read from --tasty-workflow-edge-dash-from-job.
  from_job:   { label: "job result", color: "var(--tasty-workflow-edge-from-job)", dash: "var(--tasty-workflow-edge-dash-from-job)" },
};

// ── Run jobs (2026-12-10) ───────────────────────────────────────────
// A workflow of kind run holds jobs; each job is one task graph and opens when the jobs it needs meet its start
// condition. A job borrows a task state look, so its frame needs no colour of its own:
//   pending      ◦ waiting look  (waits for the jobs it needs)
//   active       ◑ running look  (open: its tasks may run)
//   succeeded    ✓ · failed ✗ · cancelled − (final, as a task)
//   not_started  ⊘ skipped look  (final: a needed job ended without meeting the start condition)
// judgment_pending (a deferred result while the runner is stopped) rides after the label; it is not a seventh colour.
const WORKFLOW_JOB_STATUS = {
  pending:     { tone: "waiting",   glyph: "\u25E6" },
  active:      { tone: "running",   glyph: "\u25D1" },
  succeeded:   { tone: "succeeded", glyph: "\u2713" },
  failed:      { tone: "failed",    glyph: "\u2717" },
  cancelled:   { tone: "cancelled", glyph: "\u2212" },
  not_started: { tone: "skipped",   glyph: "\u2298" },
};
const WORKFLOW_JOB_STATUS_ORDER = ["pending", "active", "succeeded", "failed", "cancelled", "not_started"];
const JOB_PLAIN = new Set(["pending", "cancelled", "not_started"]);   // neutral frame edge, as the waiting / cancelled / skipped card
const JOB_DEAD = new Set(["failed", "cancelled", "not_started"]);
function jobLook(job, lang = "en", caps = false) {
  const s = WORKFLOW_JOB_STATUS[job.state];
  const ns = caps ? "workflow.job_status" : "workflow.job_tooltip";
  const label = wr(`${ns}.${job.state}`, lang) + (job.judgment_pending ? ` \u00b7 ${wr(`${ns}.judgment_pending`, lang)}` : "");
  return { glyph: s.glyph, label, tone: s.tone, tok: sTok(s.tone), bg: sBg(s.tone), lbl: sLabel(s.tone),
    edge: JOB_PLAIN.has(job.state) ? "var(--tasty-workflow-node-border)" : sTok(s.tone) };
}
function jobTitle(job, wf, lang = "en") {
  const lines = [`${job.name} \u2014 ${jobLook(job, lang).label}`];
  const name = (id) => (wf.jobs.find((j) => j.id === id) || { name: id }).name;
  if (job.state === "pending" && job.needs && job.needs.length) lines.push(why(lang, wr("workflow.job_why.pending", lang, job.needs.map(name).join(", "))));
  if (job.state === "not_started") lines.push(why(lang, wr("workflow.job_why.not_started", lang)));
  if (job.state === "active" && job.waiting_on && job.waiting_on.length) lines.push(why(lang, wr("workflow.job_why.waiting_on", lang, job.waiting_on.length)));
  if (job.judgment_pending) lines.push(why(lang, wr("workflow.job_why.judgment_pending", lang)));
  return lines.join("\n");
}
const tk = (s) => String(s).replace(/_/g, "-");
const sTok = (s) => `var(--tasty-workflow-status-${tk(s)})`;
const sBg = (s) => `var(--tasty-workflow-status-${tk(s)}-bg)`;
// Block tier fill — the status color mixed into the card ground (no ink on it).
const sBlock = (s) => `var(--tasty-workflow-status-${tk(s)}-block-bg)`;
// Text tone — readable at 10px even for the weak states (see components.css).
const sLabel = (s) => `var(--tasty-workflow-status-${tk(s)}-label)`;

// ── Mock graphs ─────────────────────────────────────────────────────
const ERR_TAIL = `error: linking with \`cc\` failed: exit status: 1
  = note: /usr/bin/ld: cannot find -lssl: No such file or directory
          /usr/bin/ld: cannot find -lcrypto: No such file or directory
          collect2: error: ld returned 1 exit status

error: could not compile \`tasty-host\` (bin "tasty-host") due to 1 previous error
warning: build failed, waiting for other jobs to finish...
make: *** [Makefile:42: release] Error 101`;

const WORKFLOW_BUILD = {
  id: "build-and-deploy",
  name: "build-and-deploy",
  workspace: "tasty",
  kind: "keyed",
  updated: "12s ago",
  nodes: [
    { id: "checkout",     name: "checkout",            kind: "run",          status: "succeeded", dur: "1.2s",  started: "10:31:02", exit: 0, cmd: "git fetch --depth 1 && git checkout $SHA" },
    { id: "install",      name: "deps:install",        kind: "run",          status: "succeeded", dur: "24s",   started: "10:31:04", exit: 0, cmd: "cargo fetch --locked", deps: [["checkout", "depends_on"]] },
    { id: "lint",         name: "lint:clippy",         kind: "run",          status: "succeeded", dur: "8s",    started: "10:31:28", exit: 0, cmd: "cargo clippy -- -D warnings", deps: [["install", "depends_on"]] },
    { id: "unit",         name: "test:unit",           kind: "run",          status: "running",   dur: "12s",   started: "10:31:28", cmd: "cargo test --lib", deps: [["install", "depends_on"]] },
    { id: "e2e",          name: "test:e2e",            kind: "run",          status: "ready",     cmd: "cargo test --test e2e", deps: [["install", "depends_on"]] },
    { id: "build_linux",  name: "build:linux-x86_64",  kind: "run",          status: "failed",    dur: "41s",   started: "10:31:29", exit: 101, cmd: "cargo build --release --target x86_64-unknown-linux-gnu", err: ERR_TAIL, deps: [["install", "depends_on"]] },
    { id: "build_retry",  name: "build:linux (musl fallback)", kind: "run",  status: "succeeded", dur: "58s",   started: "10:32:11", exit: 0, cmd: "cargo build --release --target x86_64-unknown-linux-musl", deps: [["build_linux", "fallback"]] },
    { id: "build_mac",    name: "build:macos-arm64",   kind: "run",          status: "waiting",   cmd: "cargo build --release --target aarch64-apple-darwin", deps: [["unit", "depends_on"]] },
    { id: "sign",         name: "sign:artifacts",      kind: "custom",       status: "skipped",   cmd: "ipc: signer.sign(artifacts)", deps: [["build_linux", "depends_on"]] },
    { id: "package",      name: "package:release",     kind: "reduce",       status: "cancelled", cmd: "reduce: collect(build_retry, build_mac)", deps: [["build_retry", "reduce"], ["build_mac", "reduce"]] },
    { id: "gate",         name: "publish:gate",        kind: "wait_barrier", status: "waiting",   cmd: "barrier: await approval", deps: [["package", "depends_on"]] },
    { id: "notify",       name: "notify:agents",       kind: "custom",       status: "unknown",   cmd: "ipc: agents.broadcast(release)", deps: [["gate", "depends_on"]] },
  ],
  runner: { running: true, crashed: false, ready: 1, active: 1 },
};

const WORKFLOW_INDEX = {
  id: "index-refresh",
  name: "index-refresh",
  workspace: "tasty-docs",
  kind: "connected",
  updated: "2m ago",
  nodes: [
    { id: "scan",   name: "scan:sources",  kind: "run",    status: "succeeded", dur: "3s",  started: "10:22:40", exit: 0, cmd: "rg --files docs/" },
    { id: "a",      name: "chunk:a-m",     kind: "run",    status: "succeeded", dur: "11s", started: "10:22:43", exit: 0, cmd: "index chunk a-m", deps: [["scan", "depends_on"]] },
    { id: "b",      name: "chunk:n-z",     kind: "run",    status: "running",   dur: "9s",  started: "10:22:43", cmd: "index chunk n-z", deps: [["scan", "depends_on"]] },
    { id: "merge",  name: "merge:index",   kind: "reduce", status: "waiting",   cmd: "reduce: merge(a, b)", deps: [["a", "reduce"], ["b", "reduce"]] },
    { id: "swap",   name: "swap:live",     kind: "custom", status: "waiting",   cmd: "ipc: index.swap()", deps: [["merge", "depends_on"]] },
  ],
  runner: { running: true, crashed: false, ready: 0, active: 1 },
};

// 2026-10-07 — partially failed: the docs branch reached its end, the site branch's
// postprocess ran out of retries with no fallback. workflowRollup(WORKFLOW_PARTIAL.nodes) === "partially_failed".
const WORKFLOW_PARTIAL = {
  id: "docs-publish", name: "docs-publish", workspace: "tasty-docs", kind: "keyed", updated: "8m ago",
  nodes: [
    { id: "fetch",  name: "fetch:sources", kind: "run",   status: "succeeded", dur: "2s",  started: "10:12:01", exit: 0, cmd: "git pull --ff-only" },
    { id: "docs",   name: "build:docs",    kind: "run",   status: "succeeded", dur: "18s", started: "10:12:03", exit: 0, cmd: "mdbook build", deps: [["fetch", "depends_on"]] },
    { id: "upload", name: "upload:docs",   kind: "custom", status: "succeeded", dur: "4s", started: "10:12:21", exit: 0, cmd: "ipc: storage.put(book/)", deps: [["docs", "depends_on"]] },
    { id: "site",   name: "build:site",    kind: "run",   status: "succeeded", dur: "31s", started: "10:12:03", exit: 0, cmd: "zola build", deps: [["fetch", "depends_on"]] },
    { id: "deploy", name: "deploy:site",   kind: "run",   status: "failed",    dur: "1m 2s", started: "10:12:34", exit: 1, cmd: "rsync -a public/ web:/srv", deps: [["site", "depends_on"]] },
  ],
  runner: { running: true, crashed: false, ready: 0, active: 0 },
};

// 2026-12-28 — a cancelled run: the mark is the run's own (cancelled: true), and no task can still make progress.
// workflowRollup(WORKFLOW_CANCELLED.nodes, WORKFLOW_CANCELLED) === "cancelled"; without the mark it would read succeeded.
const WORKFLOW_CANCELLED = {
  id: "migrate-store", name: "migrate-store", workspace: "tasty-lab", kind: "keyed", cancelled: true, updated: "22m ago",
  nodes: [
    { id: "backup",  name: "backup:store",  kind: "run",    status: "succeeded", dur: "14s", started: "10:08:20", exit: 0, cmd: "cp -a store store.bak" },
    { id: "migrate", name: "migrate:store", kind: "run",    status: "cancelled", dur: "37s", started: "10:08:34", cmd: "store-migrate --to 7", deps: [["backup", "depends_on"]] },
    { id: "verify",  name: "verify:store",  kind: "run",    status: "cancelled", cmd: "store-migrate --verify", deps: [["migrate", "depends_on"]] },
  ],
  runner: { running: false, crashed: false, ready: 0, active: 0 },
};

// 2026-12-10 — a run (kind run): seven jobs, one per state that matters here. build opens first; test, review and docs
// need it; publish needs test and review (all succeeded); site needs docs with all succeeded, and docs failed, so site
// never opened and its task is skipped with job_not_started. notify needs docs with all finished, so it opened when docs
// ended; its task reads docs' result (from_job), which a failed job still has. test cannot finish: its e2e task is
// unknown. review holds a human input task waiting for an answer; its input comes from build's result (from_job), as
// publish's upload takes test's.
// The answer command is a sample string: the app shows the one line it receives, whatever its form.
// state is the run's own state value (open, closed), read as given: never worked out from the job counts.
const WORKFLOW_RUN = {
  id: "release-run", name: "release #42", workspace: "tasty", kind: "run", state: "open", updated: "6s ago",
  jobs: [
    { id: "build",   name: "build",   state: "succeeded",   when: "all_succeeded", needs: [] },
    { id: "test",    name: "test",    state: "active",      when: "all_succeeded", needs: ["build"], waiting_on: [{ task: "t_e2e", state: "unknown" }] },
    { id: "review",  name: "review",  state: "active",      when: "all_succeeded", needs: ["build"] },
    { id: "docs",    name: "docs",    state: "failed",      when: "all_succeeded", needs: ["build"] },
    { id: "publish", name: "publish", state: "pending",     when: "all_succeeded", needs: ["test", "review"] },
    { id: "site",    name: "site",    state: "not_started", when: "all_succeeded", needs: ["docs"], blocking: [{ job: "docs", state: "failed" }] },
    { id: "notify",  name: "notify",  state: "active",      when: "all_finished",  needs: ["docs"] },
  ],
  nodes: [
    { id: "b_compile", job: "build", name: "compile", kind: "run", status: "succeeded", dur: "48s", started: "10:40:02", exit: 0, cmd: "cargo build --release" },
    { id: "b_pack", job: "build", name: "package", kind: "run", status: "succeeded", dur: "6s", started: "10:40:50", exit: 0, cmd: "tar czf dist.tgz target/release", deps: [["b_compile", "depends_on"]] },
    { id: "t_unit", job: "test", name: "test:unit", kind: "run", status: "succeeded", dur: "31s", started: "10:40:57", exit: 0, cmd: "cargo test --lib" },
    { id: "t_e2e", job: "test", name: "test:e2e", kind: "run", status: "unknown", started: "10:40:57", cmd: "cargo test --test e2e",
      reason: "run result lost: pid 5120 ended after a host restart and its exit status could not be collected" },
    { id: "r_check", job: "review", name: "approve:release", kind: "human_input", status: "running", dur: "3m 10s", started: "10:40:57",
      cmd: "human_input", deps: [["build", "from_job"]],
      wait: { source: "node", owner: { kind: "user" }, since: "3m 10s", deadline: "11:44:00", left: "59m",
        prompt: "Release 1.8.0 is built and signed. Ship it to the stable channel?\nThe changelog and the artifact list are in the build job's result.",
        choices: [{ key: "ship", label: "Ship to stable" }, { key: "hold", label: "Hold for another day" }],
        answer_command: "tasty agent task-answer --workspace 3 --task r_check --wait w_7f3a --choice <key>" } },
    { id: "d_build", job: "docs", name: "build:docs", kind: "run", status: "failed", dur: "9s", started: "10:40:57", exit: 1, cmd: "mdbook build" },
    { id: "p_upload", job: "publish", name: "upload:artifacts", kind: "run", status: "waiting", cmd: "rsync -a dist/ release:/srv", deps: [["test", "from_job"]] },
    { id: "p_tag", job: "publish", name: "tag:release", kind: "custom", status: "waiting", cmd: "ipc: git.tag(v1.8.0)", deps: [["p_upload", "depends_on"]] },
    { id: "s_deploy", job: "site", name: "deploy:site", kind: "run", status: "skipped", skip: "job_not_started", cmd: "rsync -a book/ web:/srv/docs" },
    { id: "n_report", job: "notify", name: "report:docs", kind: "run", status: "ready", cmd: "post-status docs", deps: [["docs", "from_job"]] },
  ],
  runner: { running: true, crashed: false, ready: 1, active: 1 },
};
// The same run once it is closed: every job and task final (its state value says closed; the counts do not decide it).
const FINAL_OF = { b_compile: "succeeded", b_pack: "succeeded", t_unit: "succeeded", t_e2e: "succeeded", r_check: "succeeded", d_build: "failed",
  p_upload: "succeeded", p_tag: "succeeded", s_deploy: "skipped", n_report: "succeeded" };
const WORKFLOW_RUN_CLOSED = {
  ...WORKFLOW_RUN, id: "release-41", name: "release #41", state: "closed", updated: "3h ago",
  jobs: WORKFLOW_RUN.jobs.map((j) => ({ ...j, state: { test: "succeeded", review: "succeeded", publish: "succeeded", notify: "succeeded" }[j.id] || j.state, waiting_on: undefined })),
  nodes: WORKFLOW_RUN.nodes.map((n) => ({ ...n, status: FINAL_OF[n.id], wait: undefined, reason: undefined,
    // a task skipped because its job never started has no start and no duration: the drawer shows them as absent
    ...(n.skip === "job_not_started" ? {} : { exit: FINAL_OF[n.id] === "succeeded" ? 0 : n.exit, dur: n.dur || "4s", started: n.started || "10:44:10" }) })),
  runner: { running: false, crashed: false, ready: 0, active: 0 },
};

// A cyclic graph — the runner rejects it, the surface still draws it.
const WORKFLOW_CYCLE = {
  id: "release-notes",
  name: "release-notes",
  workspace: "tasty",
  kind: "keyed",
  updated: "just now",
  cycle: ["draft", "review", "revise"],
  nodes: [
    { id: "collect", name: "collect:commits", kind: "run",    status: "succeeded", dur: "2s", started: "09:58:10", exit: 0, cmd: "git log --oneline" },
    { id: "draft",   name: "draft:notes",     kind: "custom", status: "unknown",  cmd: "ipc: writer.draft()", deps: [["collect", "depends_on"], ["revise", "depends_on"]] },
    { id: "review",  name: "review:notes",    kind: "custom", status: "waiting",  cmd: "ipc: reviewer.review()", deps: [["draft", "depends_on"]] },
    { id: "revise",  name: "revise:notes",    kind: "custom", status: "waiting",  cmd: "ipc: writer.revise()", deps: [["review", "depends_on"]] },
  ],
  runner: { running: false, crashed: false, ready: 2, active: 0 },
};

// Dense graph for the LOD / 200-node case — generated so the specimen can't
// drift from the layout code.
const WORKFLOW_DENSE = (() => {
  const nodes = [{ id: "n0", name: "fan:root", kind: "run", status: "succeeded", dur: "1s", started: "10:00:00", exit: 0, cmd: "fan out" }];
  const pool = ["succeeded", "succeeded", "succeeded", "running", "ready", "waiting", "failed", "skipped", "cancelled", "unknown"];
  for (let layer = 1; layer <= 6; layer++) {
    for (let i = 0; i < 9; i++) {
      const id = `n${layer}_${i}`;
      const parent = layer === 1 ? "n0" : `n${layer - 1}_${(i + (i % 2)) % 9}`;
      nodes.push({ id, name: `task:${layer}-${i}`, kind: "run", status: pool[(layer * 3 + i) % pool.length],
        dur: `${layer + i}s`, started: "10:0" + layer + ":0" + i, exit: 0, cmd: `run step ${layer}.${i}`,
        deps: [[parent, "depends_on"]] });
    }
  }
  return { id: "wide-fanout", name: "wide-fanout", workspace: "tasty", kind: "connected", updated: "4s ago",
    nodes, runner: { running: true, crashed: false, ready: 6, active: 4 } };
})();

// The four checks run independently. The list and the drawer read the same tasks.
const WORKFLOW_CHECKS = {
  id: "preflight", name: "release-preflight", workspace: "tasty", kind: "keyed", updated: "8s ago",
  runner: { running: true, crashed: false, ready: 0, active: 4 },
  nodes: [
    { id: "hotfix", name: "approve:hotfix", kind: "human_input", status: "running", dur: "1h 2m",
      wait: { source: "node", owner: { kind: "user" }, since: "1h 2m", deadline: "10:30:00", deadline_passed: true,
        prompt: "Apply the hotfix to the 1.7 branch?", choices: [{ key: "apply", label: "Apply" }, { key: "skip", label: "Skip" }] } },
    { id: "canary", name: "deploy:canary", kind: "run", status: "running", dur: "12m", cmd: "./deploy.sh canary",
      wait: { source: "declared", owner: { kind: "user" }, since: "11m", deadline: "10:58:00", left: "14m",
        handoff: { reason: "handed_over", role: "review", note: "Only the release manager can approve this change." },
        prompt: "Which region should receive the canary first?",
        answer_command: "tasty agent task-answer --id tr-canary --wait-id 1.1 --text <answer>" } },
    { id: "schema", name: "check:schema", kind: "human_input", status: "running", dur: "6m",
      wait: { source: "node", owner: { kind: "agent", role: "review", provider: "Claude", surface: 7 }, since: "6m",
        prompt: "Run both migrations in a single transaction?", deadline: "11:04:00", left: "20m",
        choices: [{ key: "one", label: "One transaction" }, { key: "separate", label: "Apply separately" }] } },
    { id: "review", name: "agent:review", kind: "agent", status: "running", phase: "awaiting_input", cmd: "codex: review release notes",
      provider: "Codex", surface: 9, since: "2m 4s", dur: "2m 4s" },
  ],
};

// agent.task_questions returns the oldest first. A provider supplies no prompt.
const question = (workflow, id) => ({ workflow, node: workflow.nodes.find((n) => n.id === id) });
const WORKFLOW_QUESTIONS = [
  question(WORKFLOW_CHECKS, "hotfix"), question(WORKFLOW_CHECKS, "canary"), question(WORKFLOW_CHECKS, "schema"),
  question(WORKFLOW_RUN, "r_check"), question(WORKFLOW_CHECKS, "review"),
];

const WORKFLOW_LIST = [
  { workflow: WORKFLOW_BUILD, done: 4, total: 12, rollup: "failed" },
  { workflow: WORKFLOW_INDEX, done: 2, total: 5, rollup: "running", skipped: 2, notSelected: 2 },
  { workflow: WORKFLOW_CHECKS, done: 0, total: 4, rollup: "running", awaiting: 4 },
  { workflow: WORKFLOW_DENSE, done: 26, total: 55, rollup: "running" },
  { workflow: WORKFLOW_CYCLE, done: 1, total: 4, rollup: "unknown" },
  { workflow: { id: "nightly-bench", name: "nightly-bench", workspace: "tasty-bench", kind: "keyed", updated: "1h ago", nodes: WORKFLOW_INDEX.nodes, runner: { running: false, crashed: false, ready: 0, active: 0 } }, done: 8, total: 8, rollup: "succeeded" },
  { workflow: WORKFLOW_CANCELLED, done: 3, total: 3, rollup: "cancelled" },
  { workflow: WORKFLOW_PARTIAL, done: 5, total: 5, rollup: "partially_failed" },
  // 2026-12-10 — a run counts jobs, not tasks: 3 of 6 final (build, docs, site), 1 of them not started.
  { workflow: WORKFLOW_RUN, rollup: "running", awaiting: 1, jobs: { done: 3, total: 7, notStarted: 1 } },
  // a closed run: its state value says closed (the row reads it; the counts are not what closes it)
  { workflow: WORKFLOW_RUN_CLOSED, rollup: "partially_failed", jobs: { done: 7, total: 7, notStarted: 1 } },
];

// ── Layout — layered, deterministic, status-independent ──────────────
const NODE_W = 168, NODE_H = 48, LAYER_GAP = 32, SIB_GAP = 24;

function workflowLayout(workflow, dir) {
  const nodes = workflow.nodes;
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const layer = Object.fromEntries(nodes.map((n) => [n.id, 0]));
  // Longest-path layering, capped by node count so a CYCLE terminates.
  for (let pass = 0; pass < nodes.length; pass++) {
    let moved = false;
    for (const n of nodes) {
      for (const [from] of n.deps || []) {
        if (byId[from] && layer[n.id] <= layer[from]) { layer[n.id] = layer[from] + 1; moved = true; }
      }
    }
    if (!moved) break;
  }
  const rows = {};
  for (const n of nodes) (rows[layer[n.id]] = rows[layer[n.id]] || []).push(n);
  const keys = Object.keys(rows).map(Number).sort((a, b) => a - b);
  const td = dir !== "lr";
  const across = td ? NODE_W : NODE_H;
  const widest = Math.max(...keys.map((k) => rows[k].length));
  const span = widest * across + (widest - 1) * SIB_GAP;
  const pos = {};
  for (const k of keys) {
    const row = rows[k];
    const len = row.length * across + (row.length - 1) * SIB_GAP;
    const off = (span - len) / 2;
    row.forEach((n, i) => {
      const a = off + i * (across + SIB_GAP);
      const d = k * ((td ? NODE_H : NODE_W) + LAYER_GAP);
      pos[n.id] = td ? { x: a, y: d } : { x: d, y: a };
    });
  }
  const width = td ? span : (keys.length * NODE_W + (keys.length - 1) * LAYER_GAP);
  const height = td ? (keys.length * NODE_H + (keys.length - 1) * LAYER_GAP) : span;
  return { pos, layer, byId, width, height, layers: keys.length };
}

// ── Run layout (2026-12-10) ─────────────────────────────────────────
// A run is laid out in two levels, from shape only (ids, needs, deps), never from state. Jobs take layers by needs
// (longest path, capped so it terminates) as tasks do by deps; each job's own task graph is laid out by
// workflowLayout and boxed in a frame: header band (job-head-height 24) + job-padding 12 on every side. Frames in one
// layer sit side by side, centred on the widest layer; layers keep the task gaps (layer-gap 32 along the flow,
// sibling-gap 24 across), so the edges between frames route in the same gap. from_job deps are not task deps: they
// leave the job frame (workflowEdges in workflow_surfaces.jsx).
// JOB_PAD and JOB_HEAD are read from --tasty-workflow-job-padding and --tasty-workflow-job-head-height on the document
// root when the module loads (the token sheet is in place by then); the numbers are only the fallback for a page
// without the token sheet, as graph_view.jsx does for the drawer.
const rootPx = (name, fallback) => {
  if (typeof document === "undefined" || typeof getComputedStyle === "undefined") return fallback;
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
  return Number.isFinite(v) ? v : fallback;
};
const JOB_PAD = rootPx("--tasty-workflow-job-padding", 12), JOB_HEAD = rootPx("--tasty-workflow-job-head-height", 24);
// The job edges' routing values, read the same way: where needs and from_job turn in the gaps between layers, the least
// distance between a from_job stretch and another stretch it runs beside (also its step), the least distance between an
// edge and a frame it passes by, and the step between from_job lanes in one gap (routeJobs below).
const EDGE_LANE_NEEDS = rootPx("--tasty-workflow-edge-lane-needs", 12), EDGE_LANE_FROM_JOB = rootPx("--tasty-workflow-edge-lane-from-job", 20);
const EDGE_PORT_GAP = rootPx("--tasty-workflow-edge-port-gap", 8);
const EDGE_FRAME_GAP = rootPx("--tasty-workflow-edge-frame-gap", 8);
const EDGE_LANE_STEP = rootPx("--tasty-workflow-edge-lane-step", 8);
function runLayout(workflow, dir) {
  const td = dir !== "lr";
  const jobs = workflow.jobs;
  // keyed by job id in Maps, so any id the engine accepts (__proto__, constructor) is an ordinary key
  const byJob = new Map(jobs.map((j) => [j.id, j]));
  const inner = new Map(), size = new Map();
  for (const j of jobs) {
    const nodes = workflow.nodes.filter((n) => n.job === j.id).map((n) => ({ ...n, deps: (n.deps || []).filter(([, r]) => r !== "from_job") }));
    const g = workflowLayout({ nodes }, dir);
    inner.set(j.id, g);
    size.set(j.id, { w: g.width + 2 * JOB_PAD, h: JOB_HEAD + g.height + 2 * JOB_PAD });
  }
  const layer = new Map(jobs.map((j) => [j.id, 0]));
  for (let pass = 0; pass < jobs.length; pass++) {
    let moved = false;
    for (const j of jobs) for (const n of j.needs || []) if (byJob.has(n) && layer.get(j.id) <= layer.get(n)) { layer.set(j.id, layer.get(n) + 1); moved = true; }
    if (!moved) break;
  }
  const keys = [...new Set(layer.values())].sort((a, b) => a - b);
  const rows = keys.map((k) => jobs.filter((j) => layer.get(j.id) === k));
  const along = (id) => (td ? size.get(id).h : size.get(id).w);
  const across = (id) => (td ? size.get(id).w : size.get(id).h);
  const spanOf = (row) => row.reduce((t, j) => t + across(j.id), 0) + (row.length - 1) * SIB_GAP;
  const span = Math.max(...rows.map(spanOf));
  // frames, task positions and the layers' near and far edges along the flow, with gaps[i] after layer i
  const place = (gaps) => {
    const frames = new Map(), pos = Object.create(null), starts = [], ends = [];
    let d = 0;
    rows.forEach((row, li) => {
      let a = (span - spanOf(row)) / 2;
      for (const j of row) {
        const s = size.get(j.id);
        const f = td ? { x: a, y: d, w: s.w, h: s.h, li } : { x: d, y: a, w: s.w, h: s.h, li };
        frames.set(j.id, f);
        for (const [id, q] of Object.entries(inner.get(j.id).pos)) pos[id] = { x: f.x + JOB_PAD + q.x, y: f.y + JOB_HEAD + JOB_PAD + q.y };
        a += across(j.id) + SIB_GAP;
      }
      const end = d + Math.max(...row.map((j) => along(j.id)));
      for (const j of row) frames.get(j.id).end = end;   // the layer's far edge along the flow
      starts.push(d); ends.push(end);
      d = end + gaps[li];
    });
    return { frames, pos, starts, ends };
  };
  // Route once with gaps wide enough for any number of from_job lanes, then again with each gap as wide as its lanes
  // need (layer-gap 32 when a gap holds only the first lane). The second pass keeps every order along the flow, so it
  // makes the same choices.
  let turns = 0;
  for (const n of workflow.nodes) for (const [, rel] of n.deps || []) if (rel === "from_job") turns += 2;
  const reachGap = (r) => Math.max(LAYER_GAP, r + LAYER_GAP - EDGE_LANE_FROM_JOB);
  let L = place(rows.map(() => reachGap(EDGE_LANE_FROM_JOB + turns * EDGE_LANE_STEP)));
  let R = routeJobs(workflow, L, td);
  L = place(R.reach.map(reachGap));
  R = routeJobs(workflow, L, td);
  const { frames, pos, ends } = L, routes = R.routes;
  const depth = ends[ends.length - 1];
  // a corridor outside every frame can leave the layout across the flow: the layout grows to hold it
  let lo = 0, hi = span;
  for (const pts of routes.values()) for (const p of pts) { const c = td ? p.x : p.y; if (c < lo) lo = c; if (c > hi) hi = c; }
  if (lo < 0) {
    const mv = (p) => (td ? { ...p, x: p.x - lo } : { ...p, y: p.y - lo });
    for (const [id, f] of frames) frames.set(id, mv(f));
    for (const id of Object.keys(pos)) pos[id] = mv(pos[id]);
    for (const [k, pts] of routes) routes.set(k, pts.map(mv));
  }
  const cross = hi - lo;
  return { pos, frames, routes, byId: Object.fromEntries(workflow.nodes.map((n) => [n.id, n])), width: td ? cross : depth, height: td ? depth : cross, layers: keys.length };
}
// Job edge routes, as point lists in a Map by edge key (jobEdges in workflow_surfaces.jsx draws them with rounded
// corners). Every needs and from_job edge leaves its source frame's far side and turns only in the gaps between layers:
// in the gap after the source's layer and, for an edge that skips layers, again in the gap before the target's layer.
// A needs edge turns at the layer's far edge + edge-lane-needs 12. A from_job edge turns at + edge-lane-from-job 20, or
// on the next lane out, edge-lane-step 8 further each, when the lane is taken there by another from_job turn within 8
// across the flow; the gap widens to keep 12 after its last lane. So no turning segment lies on another's line.
// Between its two turns a skipping edge runs on a corridor, a line across the flow that keeps edge-frame-gap 8 from
// every frame of the layers it passes: its source's or target's own line when that is clear, else the clear line
// nearest to both, outside all those frames when they leave none (the layout then grows to hold it). So an edge enters
// no frame but its source and its target. needs edges start and end at frame centres and are placed first. Each from_job
// edge then keeps edge-port-gap 8 from every needs stretch and every other from_job stretch on the same stretch of the
// flow: its task end steps from the task centre by 8, 16, … to either side (inside the task, 8 to spare), its frame end
// starts in line with it and steps the same way inside the frame, and its corridor takes the nearest line clear of
// them. If no step kept 8, an end takes the value in its range farthest from those stretches, never a frame centre.
// The clear lines come from the blocked spans merged once per edge, so the work grows with the edges, not their square
// times the candidates.
function routeJobs(workflow, layout, td) {
  const { frames, pos, starts, ends } = layout;
  const G = EDGE_PORT_GAP, FG = EDGE_FRAME_GAP;
  const box = (f) => (td ? { a0: f.y, a1: f.y + f.h, c0: f.x, c1: f.x + f.w } : { a0: f.x, a1: f.x + f.w, c0: f.y, c1: f.y + f.h });
  const byLayer = ends.map(() => []);
  for (const f of frames.values()) byLayer[f.li].push(box(f));
  const runs = [];   // stretches along the flow already placed: { c, lo, hi }, needs and from_job
  const lanes = ends.map(() => []);   // from_job turns per gap: { k, lo, hi }
  const reach = ends.map(() => EDGE_LANE_FROM_JOB);
  const over = (lo, hi) => runs.filter((r) => Math.min(hi, r.hi) - Math.max(lo, r.lo) > 0).map((r) => r.c);
  const dist = (v, cs) => cs.reduce((m, c) => Math.min(m, Math.abs(c - v)), Infinity);
  // from base, base ± G, base ± 2G, … inside [lo, hi]: the first that keeps G from the stretches cs; when none does, the
  // value in [lo, hi] farthest from them
  const pick = (base, lo, hi, cs, first = 0) => {
    for (let k = first; k * G <= hi - lo; k++) for (const v of k ? [base + k * G, base - k * G] : [base])
      if (v >= lo && v <= hi && dist(v, cs) >= G) return v;
    let best = lo, far = -1;
    for (let v = lo; v <= hi; v += 1) { const n = dist(v, cs); if (n > far) { far = n; best = v; } }
    return best;
  };
  // the corridor across the layers strictly between li and lj for an edge from cs to ct: blocked spans (frames ± FG,
  // stretches ± G) merged, then the clear point nearest to both ends
  const corridor = (li, lj, cs, ct, keep) => {
    const spans = [];
    for (let i = li + 1; i < lj; i++) for (const f of byLayer[i]) spans.push([f.c0 - FG, f.c1 + FG]);
    for (const c of keep) spans.push([c - G, c + G]);
    spans.sort((a, b) => a[0] - b[0]);
    const merged = [];
    for (const s of spans) { const m = merged[merged.length - 1]; if (m && s[0] < m[1]) m[1] = Math.max(m[1], s[1]); else merged.push([s[0], s[1]]); }
    const free = (v) => !merged.some(([a, b]) => v > a && v < b);
    let best = null, cost = Infinity;
    for (const v of [cs, ct, ...merged.flat()]) {
      if (!free(v)) continue;
      const c = Math.abs(v - cs) + Math.abs(v - ct) + (v === cs || v === ct ? 0 : 0.5);
      if (c < cost) { cost = c; best = v; }
    }
    return best;
  };
  // the from_job lane in gap gi for a turn from p to q across the flow: the first not taken within G of [p, q]
  const lane = (gi, p, q) => {
    const lo = Math.min(p, q), hi = Math.max(p, q);
    let k = 0;
    while (lanes[gi].some((t) => t.k === k && Math.min(hi, t.hi) - Math.max(lo, t.lo) > -G)) k++;
    lanes[gi].push({ k, lo, hi });
    const off = EDGE_LANE_FROM_JOB + k * EDGE_LANE_STEP;
    reach[gi] = Math.max(reach[gi], off);
    return ends[gi] + off;
  };
  // points along (a) and across (c) the flow, without the ones that do not turn
  const clean = (q) => {
    q = q.filter((p, i) => i === 0 || p[0] !== q[i - 1][0] || p[1] !== q[i - 1][1]);
    return q.filter((p, i) => i === 0 || i === q.length - 1 || !((q[i - 1][0] === p[0] && p[0] === q[i + 1][0]) || (q[i - 1][1] === p[1] && p[1] === q[i + 1][1])));
  };
  const keepRuns = (q) => { for (let i = 1; i < q.length; i++) if (q[i][1] === q[i - 1][1]) runs.push({ c: q[i][1], lo: Math.min(q[i][0], q[i - 1][0]), hi: Math.max(q[i][0], q[i - 1][0]) }); };
  const pt = (q) => q.map(([a, c]) => (td ? { x: c, y: a } : { x: a, y: c }));
  const routes = new Map();
  for (const j of workflow.jobs) for (const nd of j.needs || []) {
    const fa = frames.get(nd), fb = frames.get(j.id);
    if (!fa || !fb) continue;
    const A = box(fa), B = box(fb), cs = (A.c0 + A.c1) / 2, ct = (B.c0 + B.c1) / 2, x1 = ends[fa.li] + EDGE_LANE_NEEDS;
    let q;
    if (fb.li <= fa.li + 1) q = Math.abs(cs - ct) < 1 ? [[A.a1, cs], [B.a0, ct]] : [[A.a1, cs], [x1, cs], [x1, ct], [B.a0, ct]];
    else { const cc = corridor(fa.li, fb.li, cs, ct, []), x2 = ends[fb.li - 1] + EDGE_LANE_NEEDS; q = [[A.a1, cs], [x1, cs], [x1, cc], [x2, cc], [x2, ct], [B.a0, ct]]; }
    q = clean(q);
    keepRuns(q);
    routes.set(`job:${nd}->job:${j.id}`, pt(q));
  }
  for (const n of workflow.nodes) for (const [from, rel] of n.deps || []) {
    if (rel !== "from_job") continue;
    const f = frames.get(from), p = pos[n.id], tf = frames.get(n.job);
    if (!f || !p) continue;
    const S = box(f), li = f.li, lj = tf ? tf.li : li + 1, skip = lj > li + 1;
    const ta = td ? p.y : p.x, t0 = td ? p.x : p.y, t1 = t0 + (td ? NODE_W : NODE_H);
    // each end against the stretches that can run beside it: from the gap before the target layer into the task, and
    // from the source frame's far side to the next layer
    const ct = pick((t0 + t1) / 2, t0 + G, t1 - G, over(ends[lj - 1] !== undefined ? ends[lj - 1] : ends[li], ta), 1);
    const nextStart = starts[li + 1] !== undefined ? starts[li + 1] : ends[li] + LAYER_GAP;
    const cs = pick(Math.max(S.c0 + G, Math.min(S.c1 - G, ct)), S.c0 + G, S.c1 - G, over(S.a1, nextStart));
    let q;
    if (!skip) {
      if (Math.abs(cs - ct) < 1) q = [[S.a1, cs], [ta, ct]];
      else { const x1 = lane(li, cs, ct); q = [[S.a1, cs], [x1, cs], [x1, ct], [ta, ct]]; }
    } else {
      const cc = corridor(li, lj, cs, ct, over(ends[li], starts[lj]));
      const x1 = lane(li, cs, cc), x2 = lane(lj - 1, cc, ct);
      q = [[S.a1, cs], [x1, cs], [x1, cc], [x2, cc], [x2, ct], [ta, ct]];
    }
    q = clean(q);
    keepRuns(q);
    routes.set(`job:${from}->${n.id}`, pt(q));
  }
  return { routes, reach };
}
// Each task of a run carries its job's name and state, for its tooltip and drawer.
function withJobs(workflow) {
  if (!workflow.jobs) return workflow.nodes;
  const by = new Map(workflow.jobs.map((j) => [j.id, j]));
  return workflow.nodes.map((n) => (by.has(n.job) ? { ...n, jobName: by.get(n.job).name, jobState: by.get(n.job).state } : n));
}

// ── Job frame ───────────────────────────────────────────────────────
// A 1px frame around the job's task graph, its edge in the job's state colour (neutral for pending, cancelled and
// not started, as the card). The frame body is clear: the dot grid shows through and the cards stay on top. The header
// band (job-head-height) carries the job name and the state glyph + label on the job state's card wash, so name and
// label read on the same ground as on a task card. Clicking the header selects the job and opens the job drawer; the
// selected frame takes the card's 2px selection ring. The header stays at every zoom tier: it is the job's only label.
function JobFrame({ job, frame, workflow, selected = false, onSelect, lang = "en" }) {
  const lk = jobLook(job, lang, true);
  const title = jobTitle(job, workflow, lang);
  return (
    <div style={{ position: "absolute", left: frame.x, top: frame.y, width: frame.w, height: frame.h, boxSizing: "border-box", pointerEvents: "none",
      border: `var(--tasty-border-width) solid ${lk.edge}`, borderRadius: "var(--tasty-workflow-node-radius)",
      outline: selected ? "var(--tasty-workflow-node-selected-ring-width) solid var(--tasty-workflow-node-selected-ring)" : "none",
      outlineOffset: "var(--tasty-workflow-node-selected-ring-offset)" }}>
      <button type="button" data-workflow-node={`job:${job.id}`} title={title} aria-label={`${job.name} \u2014 ${jobLook(job, lang).label}`}
        onClick={() => onSelect && onSelect(`job:${job.id}`)}
        style={{ pointerEvents: "auto", appearance: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: "var(--tasty-workflow-node-gap)",
          width: "100%", height: "var(--tasty-workflow-job-head-height)", boxSizing: "border-box", margin: 0,
          padding: "0 var(--tasty-workflow-node-padding-x)", border: "none", borderBottom: `var(--tasty-border-width) solid ${lk.edge}`,
          borderTopLeftRadius: "var(--tasty-radius-sm)", borderTopRightRadius: "var(--tasty-radius-sm)",
          background: lk.bg, fontFamily: "var(--tasty-font-ui)", color: "var(--tasty-text-on-active)", textAlign: "left" }}>
        <span style={{ flex: "1 1 auto", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          fontSize: "var(--tasty-workflow-node-name-font-size)", fontWeight: "var(--tasty-font-weight-semibold)" }}>{job.name}</span>
        <span aria-hidden="true" style={{ flex: "none", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-workflow-node-meta-font-size)", color: lk.lbl }}>{lk.glyph}</span>
        <span style={{ flex: "0 1 auto", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          textTransform: "uppercase", fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-workflow-node-meta-font-size)", letterSpacing: "var(--tasty-letter-spacing-caps)", color: lk.lbl }}>{lk.label}</span>
      </button>
    </div>
  );
}

// Orthogonal elbow with rounded corners. Top-down: down → across → down.
function elbow(s, t, td, r) {
  if (td) {
    if (Math.abs(s.x - t.x) < 1) return `M${s.x},${s.y} L${t.x},${t.y}`;
    const m = (s.y + t.y) / 2, d = t.x > s.x ? 1 : -1;
    return `M${s.x},${s.y} L${s.x},${m - r} Q${s.x},${m} ${s.x + d * r},${m} L${t.x - d * r},${m} Q${t.x},${m} ${t.x},${m + r} L${t.x},${t.y}`;
  }
  if (Math.abs(s.y - t.y) < 1) return `M${s.x},${s.y} L${t.x},${t.y}`;
  const m = (s.x + t.x) / 2, d = t.y > s.y ? 1 : -1;
  return `M${s.x},${s.y} L${m - r},${s.y} Q${m},${s.y} ${m},${s.y + d * r} L${m},${t.y - d * r} Q${m},${t.y} ${m + r},${t.y} L${t.x},${t.y}`;
}

// ── Node card ───────────────────────────────────────────────────────
// lod: "full" (name + status label + duration) · "compact" (glyph + name) ·
// "block" (status fill only). The BOX never changes size between tiers.
// hover: holds the hover look in a frozen gallery card. focusable = false keeps that card out of Tab order.
function WorkflowNode({ node, lod = "full", selected = false, dimmed = false, hover, onSelect, style, lang = "en", focusable = true }) {
  const [hotState, setHot] = React.useState(false);
  const hot = hover != null ? hover : hotState;
  const st = nodeLook(node, lang);
  const kind = WORKFLOW_KIND[node.kind] || WORKFLOW_KIND.run;
  const accent = st.tok;
  // on the hover wash the state's label ink drops below 4.5:1, so the glyph and label take the row ink; the bar and
  // the border keep the hue
  const labelInk = hot ? "var(--tasty-text-on-active)" : st.lbl;
  const tip = nodeTitle(node, lang);
  const base = {
    position: "absolute", boxSizing: "border-box", textAlign: "left",
    width: "var(--tasty-workflow-node-width)", height: "var(--tasty-workflow-node-height)", lineHeight: "var(--tasty-line-height-ui)",
    display: "flex", alignItems: "stretch", gap: 0, padding: 0, cursor: "pointer",
    borderRadius: "var(--tasty-workflow-node-radius)",
    border: `var(--tasty-border-width) solid ${node.status === "waiting" || node.status === "cancelled" || node.status === "skipped" ? "var(--tasty-workflow-node-border)" : accent}`,
    background: st.bg,
    outline: selected ? `var(--tasty-workflow-node-selected-ring-width) solid var(--tasty-workflow-node-selected-ring)` : "none",
    outlineOffset: "var(--tasty-workflow-node-selected-ring-offset)",
    opacity: dimmed ? "var(--tasty-workflow-node-dim-opacity)" : 1,
    fontFamily: "var(--tasty-font-ui)", color: "var(--tasty-text-on-active)",
    ...style,
  };
  if (lod === "block") {
    return (
      <button type="button" aria-label={`${node.name} — ${st.label}`} title={tip} tabIndex={focusable ? undefined : -1}
        onClick={() => onSelect && onSelect(node.id)} onMouseEnter={() => setHot(true)} onMouseLeave={() => setHot(false)}
        style={{ ...base, background: st.blk, borderColor: accent }} />
    );
  }
  return (
    <button type="button" aria-label={`${node.name} — ${st.label} — ${kind.label}`} title={tip} tabIndex={focusable ? undefined : -1}
      onClick={() => onSelect && onSelect(node.id)} onMouseEnter={() => setHot(true)} onMouseLeave={() => setHot(false)}
      style={base}>
      {/* leading status bar — the third, position-based state channel */}
      <span style={{ flex: "none", width: "var(--tasty-workflow-node-bar-width)", background: accent,
        borderTopLeftRadius: "var(--tasty-radius-sm)", borderBottomLeftRadius: "var(--tasty-radius-sm)" }} />
      <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", justifyContent: "center",
        gap: "var(--tasty-workflow-node-row-gap)", padding: "var(--tasty-workflow-node-padding-y) var(--tasty-workflow-node-padding-x)",
        background: hot ? "var(--tasty-workflow-node-hover-bg)" : "transparent" }}>
        <span style={{ display: "flex", alignItems: "center", gap: "var(--tasty-workflow-node-gap)", minWidth: 0 }}>
          <span style={{ flex: "none", display: "inline-flex", color: "var(--tasty-workflow-node-meta-status-fg)" }}>
            <Icon name={kind.icon} size="var(--tasty-icon-size-sm)" />
          </span>
          <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
            fontSize: "var(--tasty-workflow-node-name-font-size)", fontWeight: "var(--tasty-font-weight-medium)" }}>
            {node.name}
          </span>
        </span>
        {lod === "full" && (
          <span style={{ display: "flex", alignItems: "center", gap: "var(--tasty-workflow-node-gap)", minWidth: 0,
            fontSize: "var(--tasty-workflow-node-meta-font-size)", letterSpacing: "var(--tasty-letter-spacing-caps)" }}>
            <span aria-hidden="true" style={{ flex: "none", color: labelInk, fontFamily: "var(--tasty-font-mono)" }}>{st.glyph}</span>
            <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
              textTransform: "uppercase", fontFamily: "var(--tasty-font-label)", color: labelInk }}>{st.label}</span>
            {node.dur && (
              <span style={{ flex: "none", fontFamily: "var(--tasty-font-mono)", letterSpacing: "var(--tasty-letter-spacing-ui)",
                color: "var(--tasty-workflow-node-meta-status-fg)" }}>{node.dur}</span>
            )}
          </span>
        )}
      </span>
    </button>
  );
}

// ── Runner badge ────────────────────────────────────────────────────
// The state to NOTICE: runner off with ready work — nobody is advancing the
// graph. It takes the warning tone and carries the resume hint.
function RunnerBadge({ runner, hint = true }) {
  const { running, crashed, ready, active } = runner;
  const stalled = !running && !crashed && ready > 0;
  const tone = crashed ? "crashed" : stalled ? "stalled" : null;
  const fg = crashed ? "var(--tasty-workflow-runner-crashed-fg)" : stalled ? "var(--tasty-workflow-runner-stalled-fg)"
    : running ? "var(--tasty-workflow-runner-fg)" : "var(--tasty-workflow-runner-idle-fg)";
  const text = crashed ? `Runner crashed \u00b7 ${ready} ready`
    : stalled ? `Runner stopped \u00b7 ${ready} ready`
    : running ? `Runner \u00b7 ${active} running \u00b7 ${ready} ready`
    : "Runner stopped \u00b7 no work";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-sm)", minWidth: 0 }}>
      <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--tasty-workflow-runner-gap)", flex: "none",
        height: "var(--tasty-workflow-runner-height)", padding: "0 var(--tasty-workflow-runner-padding-x)",
        borderRadius: "var(--tasty-workflow-runner-radius)", boxSizing: "border-box",
        border: `var(--tasty-border-width) solid ${tone ? `var(--tasty-workflow-runner-${tone}-border)` : "var(--tasty-workflow-runner-border)"}`,
        background: tone ? `var(--tasty-workflow-runner-${tone}-bg)` : "var(--tasty-workflow-runner-bg)",
        fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-caption)", color: fg }}>
        <StatusDot status={crashed ? "error" : stalled ? "waiting" : running ? "running" : "idle"}
          pulse={running && !crashed && active > 0} />
        <span style={{ whiteSpace: "nowrap" }}>{text}</span>
      </span>
      {hint && (crashed || stalled) && (
        <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>
          Resume with: <span style={{ fontFamily: "var(--tasty-font-mono)" }}>tasty agent task-run --action start</span>
        </span>
      )}
    </span>
  );
}

// ── Canvas chrome ───────────────────────────────────────────────────
// dirDisabled (2026-11-10, graph view): a graph whose flow is fixed (the child graph, always left → right)
// keeps the direction button in place, disabled, with dirTitle saying why — not hidden, so the cluster
// keeps one shape on both graphs. Disabled ink = text-disabled, no grade (RULES section 12).
// labels: { zoomOut, zoomIn, fit }, the button names of a host that has them in its own language.
function ZoomCluster({ z, onZoom, onFit, dir, onDir, compact, dirDisabled = false, dirTitle, labels = {} }) {
  const btn = (label, glyph, fn, key, disabled) => (
    <button key={key} type="button" aria-label={label} title={label} onClick={disabled ? undefined : fn} aria-disabled={disabled || undefined}
      {...(disabled ? { "data-ink-grade": "none", "data-ink-why": "disabled" } : {})}
      style={{ appearance: "none", cursor: disabled ? "default" : "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center",
        width: "var(--tasty-workflow-chrome-height)", height: "var(--tasty-workflow-chrome-height)", padding: 0, border: "none",
        background: "transparent", color: disabled ? "var(--tasty-text-disabled)" : "var(--tasty-workflow-chrome-fg)", fontFamily: "var(--tasty-font-mono)",
        fontSize: "var(--tasty-font-size-body)" }}>
      {typeof glyph === "string" ? glyph : glyph}
    </button>
  );
  return (
    <div style={{ display: "inline-flex", alignItems: "center", height: "var(--tasty-workflow-chrome-height)",
      borderRadius: "var(--tasty-radius)", boxSizing: "border-box", overflow: "hidden",
      border: "var(--tasty-border-width) solid var(--tasty-workflow-chrome-border)", background: "var(--tasty-workflow-chrome-bg)" }}>
      {btn(labels.zoomOut || "Zoom out", "\u2212", () => onZoom(-1), "out")}
      {!compact && (
        <span style={{ minWidth: "var(--tasty-size-46)", textAlign: "center", fontFamily: "var(--tasty-font-mono)",
          fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-workflow-chrome-fg)" }}>
          {Math.round(z * 100)}%
        </span>
      )}
      {btn(labels.zoomIn || "Zoom in", "+", () => onZoom(1), "in")}
      <span style={{ width: "var(--tasty-border-width)", alignSelf: "stretch", background: "var(--tasty-workflow-chrome-border)" }} />
      {btn(labels.fit || "Fit to view", <Icon name="move" size="var(--tasty-icon-size-sm)" />, onFit, "fit")}
      {btn(dirDisabled ? (dirTitle || "Direction is fixed") : dir === "lr" ? "Flow top to bottom" : "Flow left to right", <Icon name="swap" size="var(--tasty-icon-size-sm)" />, onDir, "dir", dirDisabled)}
    </div>
  );
}

// colorOf (2026-11-10): the child graph passes its own state colour; the workflow keeps the status colour.
function Minimap({ g, workflow, z, ox, oy, vw, vh, dir, colorOf }) {
  const pad = 4;
  const mw = 160, mh = 112;
  const k = Math.min((mw - pad * 2) / g.width, (mh - pad * 2) / g.height);
  const dx = (mw - g.width * k) / 2, dy = (mh - g.height * k) / 2;
  return (
    <div style={{ width: "var(--tasty-workflow-minimap-width)", height: "var(--tasty-workflow-minimap-height)", position: "relative",
      boxSizing: "border-box", borderRadius: "var(--tasty-radius)", overflow: "hidden",
      border: "var(--tasty-border-width) solid var(--tasty-workflow-chrome-border)", background: "var(--tasty-workflow-minimap-bg)" }}>
      <svg width={mw} height={mh} style={{ display: "block", position: "absolute", inset: 0 }} aria-hidden="true">
        {workflow.nodes.map((n) => {
          const p = g.pos[n.id];
          if (!p) return null;
          return <rect key={n.id} x={dx + p.x * k} y={dy + p.y * k} width={Math.max(2, NODE_W * k)} height={Math.max(2, NODE_H * k)}
            fill={colorOf ? colorOf(n) : DIM_STATUS.has(n.status) ? "var(--tasty-workflow-minimap-node-dim)" : sTok(n.status)} />;
        })}
        <rect x={dx + (-ox / z) * k} y={dy + (-oy / z) * k} width={(vw / z) * k} height={(vh / z) * k}
          fill="none" stroke="var(--tasty-workflow-minimap-viewport)" strokeWidth="1" />
      </svg>
    </div>
  );
}

function CycleBanner({ ids }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", boxSizing: "border-box",
      minHeight: "var(--tasty-workflow-cycle-height)", padding: "0 var(--tasty-space-md)",
      background: "var(--tasty-workflow-cycle-bg)", color: "var(--tasty-workflow-cycle-fg)",
      borderBottom: `var(--tasty-border-width) solid var(--tasty-workflow-cycle-border)`,
      fontFamily: "var(--tasty-font-ui)", fontSize: "var(--tasty-font-size-caption)" }}>
      <span style={{ display: "inline-flex", flex: "none" }}><Icon name="alertTriangle" size="var(--tasty-icon-size-sm)" /></span>
      <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        Cycle detected — the runner will not advance {ids.length} tasks:{" "}
        <span style={{ fontFamily: "var(--tasty-font-mono)", color: "var(--tasty-text-secondary)" }}>{ids.join(" \u2192 ")} \u2192 {ids[0]}</span>
      </span>
    </div>
  );
}

// ── Empty states ────────────────────────────────────────────────────
// 2026-11-10 (graph view): WorkflowEmpty is the graph component's one status block, for both graphs.
//   "missing"  the workflow a surface points at is gone (existing app copy workflow.empty.missing*)
//   copy       { icon, title, body } — the child graph's and the shared states' own copy
//   loading    a Spinner takes the glyph slot; the block does not move between loading → empty
//   action     one button under the hint (base closed: select base surface)
function WorkflowEmpty({ variant = "surface", query = "", copy: own, loading = false, action = null }) {
  // "popup" (2026-10-10 b12): the workflow list popup with no workflow in any workspace — no workspace-scoped command.
  // "filtered" (2026-10-12): no match with an empty/blank query — status filter or the "Needs attention" toggle emptied the list.
  const copy = own ? own : variant === "missing"
    ? { icon: "gitTree", title: `Workflow not found: ${query}`, body: "It may have been deleted. Pick another from the header." }
    : variant === "search"
    ? { icon: "search", title: `No workflows match “${query}”`, body: "Clear the filter." }
    : variant === "filtered"
    ? { icon: "filter", title: "No workflows match the current filters", body: "Clear the filter." }
    : variant === "popup"
    ? { icon: "gitTree", title: "No workflows yet", body: "Tasks grouped by dependency appear here." }
    : { icon: "gitTree", title: "No workflows on this machine", body: "Create one with: `tasty agent workflow-submit ...`" };
  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
      gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-xl)", textAlign: "center", fontFamily: "var(--tasty-font-ui)" }}>
      <span style={{ display: "inline-flex", color: "var(--tasty-glyph-dim)" }}>{loading ? <Spinner size={24} label={copy.title} /> : <Icon name={copy.icon} size="var(--tasty-size-24)" />}</span>
      <span style={{ fontSize: "var(--tasty-font-size-body)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-secondary)" }}>{copy.title}</span>
      {copy.body && <span style={{ maxWidth: "var(--tasty-measure-sm)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", textWrap: "pretty" }}>{copy.body}</span>}
      {action && <span style={{ display: "flex", marginTop: "var(--tasty-space-xs)" }}>{action}</span>}
    </div>
  );
}

export { BUDGET_WHY, budgetReasons, budgetWaiting };
export { WORKFLOW_QUESTIONS, WORKFLOW_JOB_STATUS, WORKFLOW_JOB_STATUS_ORDER, JOB_DEAD, jobLook, jobTitle, runLayout, withJobs, JobFrame, WORKFLOW_RUN, phaseOf, waitWhy, waitFinished, JOB_PAD, JOB_HEAD, WORKFLOW_RUN_CLOSED };
export { WORKFLOW_STATUS, WORKFLOW_STATUS_ORDER, WORKFLOW_ROLLUP_ORDER, WORKFLOW_PHASE, workflowRollup, nodeLook, nodeTitle, WORKFLOW_KIND, WORKFLOW_REL, DIM_STATUS, sTok, sBg, sBlock, sLabel, WORKFLOW_BUILD, WORKFLOW_INDEX, WORKFLOW_CYCLE, WORKFLOW_DENSE, WORKFLOW_PARTIAL, WORKFLOW_CANCELLED, WORKFLOW_LIST, ERR_TAIL, workflowLayout, elbow, WorkflowNode, RunnerBadge, ZoomCluster, Minimap, CycleBanner, WorkflowEmpty, NODE_W, NODE_H };
