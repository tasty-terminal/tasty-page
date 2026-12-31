import React from "react";
import { Section, Spec, Stage, Meta, Note, Do, Dont, Views, View } from "../parts/specimen.jsx";
import { mirrorPseudoStates } from "../parts/state-grid.jsx";
import { WORKFLOW_RUN, WORKFLOW_RUN_CLOSED, NODE_W, NODE_H, JOB_PAD, JOB_HEAD, WORKFLOW_LIST, WORKFLOW_REL, WORKFLOW_JOB_STATUS_ORDER, WorkflowNode, JobFrame, jobTitle, nodeTitle, elbow, WorkflowCanvas, WorkflowDetail, WorkflowSurface, WorkflowWindow, WorkflowList, InputWaitBlock, JobDetailBody } from "../../ui_kits/terminal/workflow.js";
import { WORKFLOW_RUN_COPY } from "../../ui_kits/terminal/overlays/workflow_run_copy.js";
import { Frame } from "./graph-shared.jsx";

// Tasty Gallery — Surfaces · Workflows › Runs and jobs, input waits (2026-12-10).
// A workflow of kind run holds jobs: each job is one task graph, opened when the jobs it needs meet its start condition.
// The graph boxes each job in a frame with a header band; needs run frame to frame, from_job runs from a frame to the
// task that reads the job's result. The drawer accepts local replies to node and declared waits.
// Provider prompts stay in the session. Parts: workflow_view.jsx (JobFrame, runLayout, looks),
// workflow_surfaces.jsx (edges, drawer bodies), workflow_run_copy.js (copy).

const cap = { fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-micro)", color: "var(--tasty-text-muted)" };
const row = { display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" };
const LANGS = ["en", "ko", "ja", "zh-Hans"];
const noop = () => {};

const mk = (over) => ({ id: "spec", name: "build:linux-x86_64", kind: "run", status: "running", dur: "12s", started: "10:41:02", cmd: "cargo build", ...over });

// A card outside the canvas, as on the page's node section.
function NodeBox({ node, dimmed, caption, lang }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
      <div style={{ position: "relative", width: "var(--tasty-workflow-node-width)", height: "var(--tasty-workflow-node-height)" }}>
        <WorkflowNode node={node} dimmed={dimmed} lang={lang} />
      </div>
      {caption && <span style={cap}>{caption}</span>}
    </div>
  );
}
// The tooltip text, drawn open beside its card (the check does not hover).
const Tip = ({ text }) => (
  <pre style={{ margin: 0, padding: "var(--tasty-space-xs) var(--tasty-space-sm)", whiteSpace: "pre-wrap", fontFamily: "var(--tasty-font-ui)",
    fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-primary)", background: "var(--tasty-surface-raised)",
    border: "var(--tasty-border-width) solid var(--tasty-border-strong)", borderRadius: "var(--tasty-radius-sm)" }}>{text}</pre>
);
const TipCase = ({ node, dimmed, caption, lang }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", width: "var(--tasty-size-320)" }}>
    <NodeBox node={node} dimmed={dimmed} caption={caption} lang={lang} />
    <Tip text={nodeTitle(node, lang)} />
  </div>
);
// Drawer bodies side by side, as the page's detail section draws them.
const Panels = ({ children, h = 460 }) => (
  <div style={{ display: "flex", gap: "var(--tasty-space-lg)", height: h, padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-panel)", overflowX: "auto" }}>{children}</div>
);
const panel = (workflow, id, extra = {}) => <WorkflowDetail key={id} frame="panel" workflow={workflow} id={id} onClose={noop} onSelect={noop} {...extra} />;
const one = (node) => ({ nodes: [node] });

// A job frame with one task in it, outside the canvas: the kit's header and padding (read from their tokens) around a
// card, as runLayout boxes a job.
function JobBox({ job, task, caption, lang }) {
  const wf = { jobs: [job], nodes: [task] };
  const w = NODE_W + 2 * JOB_PAD, h = JOB_HEAD + NODE_H + 2 * JOB_PAD;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", width: "var(--tasty-size-240)" }}>
      <div style={{ position: "relative", width: w, height: h }}>
        <JobFrame job={job} frame={{ x: 0, y: 0, w, h }} workflow={wf} lang={lang} />
        <div style={{ position: "absolute", left: JOB_PAD, top: JOB_HEAD + JOB_PAD, width: NODE_W, height: NODE_H }}>
          <WorkflowNode node={task} dimmed={task.status === "skipped" || task.status === "cancelled"} lang={lang} />
        </div>
      </div>
      {caption && <span style={cap}>{caption}</span>}
      <Tip text={jobTitle(job, wf, lang)} />
    </div>
  );
}
const JOB_CASES = [
  ["pending", { state: "pending", needs: ["build"] }, { status: "waiting", jobState: "pending", jobName: "publish", dur: null }],
  ["active", { state: "active", needs: [] }, { status: "running" }],
  ["succeeded", { state: "succeeded" }, { status: "succeeded" }],
  ["failed", { state: "failed" }, { status: "failed", exit: 1 }],
  ["cancelled", { state: "cancelled" }, { status: "cancelled" }],
  ["not_started", { state: "not_started", needs: ["docs"], blocking: [{ job: "docs", state: "failed" }] }, { status: "skipped", skip: "job_not_started", jobName: "site", dur: null }],
  ["active · result pending", { state: "active", judgment_pending: true }, { status: "succeeded" }],
];

// A run whose test job has every task final while the runner is stopped: the result is deferred.
const RUN_DEFERRED = {
  ...WORKFLOW_RUN,
  jobs: WORKFLOW_RUN.jobs.map((j) => (j.id === "test" ? { ...j, waiting_on: [], judgment_pending: true } : j)),
  nodes: WORKFLOW_RUN.nodes.map((n) => (n.id === "t_e2e" ? { ...n, status: "succeeded", dur: "1m 40s", exit: 0, reason: undefined } : n)),
  runner: { running: false, crashed: false, ready: 0, active: 0 },
};

// Input waits of the other two sources, and the closed and passed states.
const W_AGENT = mk({ id: "a_migrate", kind: "agent", provider: "Codex", name: "agent:migrate-store", dur: "1m 12s", cmd: "codex: migrate the store schema",
  wait: { source: "declared", since: "1m 12s",
    prompt: "Two migrations touch the sessions table. Run them in one transaction, or apply them separately so the first can ship today?",
    choices: [{ key: "one", label: "One transaction" }, { key: "separate", label: "Apply separately" }],
    answer_command: "tasty agent task-answer --workspace 3 --task a_migrate --wait w_19c2 --choice <key>" } });
const W_RUN = mk({ id: "deploy_prod", kind: "run", name: "deploy:prod", dur: "45s", cmd: "./deploy.sh prod",
  wait: { source: "declared", since: "45s", deadline: "10:58:00", left: "14m",
    prompt: "Deploy to production now? The canary has been healthy for 30 minutes.",
    answer_command: "tasty agent task-answer --workspace 3 --task deploy_prod --wait w_2b81 --answer <text>" } });
const W_NODE = { ...WORKFLOW_RUN.nodes.find((n) => n.id === "r_check"), jobName: "review", jobState: "active" };
const W_PROVIDER = mk({ id: "p_review", kind: "agent", phase: "awaiting_input", provider: "Claude", since: "2m 4s", name: "agent:review", dur: "2m 4s" });
const W_ANSWERED = { ...W_AGENT, id: "a_answered", wait: { ...W_AGENT.wait, state: "answered" } };
const W_PASSED = mk({ id: "h_passed", kind: "human_input", name: "approve:hotfix", dur: "1h 2m", cmd: "human_input",
  wait: { source: "node", since: "1h 2m", deadline: "10:30:00", deadline_passed: true,
    prompt: "Apply the hotfix to the 1.7 branch?", choices: [{ key: "apply", label: "Apply" }, { key: "skip", label: "Skip" }],
    answer_command: "tasty agent task-answer --workspace 3 --task h_passed --wait w_0d44 --choice <key>" } });
const REVIEW = { kind: "agent", role: "review", provider: "Claude", surface: 7 };
const withWait = (node, change) => ({ ...node, wait: { ...node.wait, ...change } });
const W_EXPIRED_ROLE = { ...withWait(W_PASSED, { owner: REVIEW }), id: "expired_role" };
const READY = { state: "ready", choice: "hold", comment: "Wait for the smoke tests." };
const TEXT = { state: "ready", text: "Deploy after the backup finishes." };
const RECORDED = { state: "rejected:already_answered", by: { kind: "agent", id: "claude_s7" }, choice: "ship", comment: "All tests passed." };
const W_TIMEOUT = mk({ id: "h_timeout", kind: "human_input", name: "approve:hotfix", status: "failed", dur: "1h", exit: null, cmd: "human_input", waitClosed: "input_timeout",
  err: "code: input_timeout" });
const W_CANCELLED = mk({ id: "h_cancel", kind: "human_input", name: "approve:rollout", status: "cancelled", dur: "4m", cmd: "human_input", waitClosed: "cancelled" });
const W_RESTART = mk({ id: "a_restart", kind: "agent", provider: "Claude", name: "agent:triage", status: "failed", dur: "8m", exit: null, cmd: "claude: triage the crash reports",
  waitClosed: "host_restart", err: "code: agent_unavailable" });

const copyRows = (keys, copy) => keys.map((k) => [k, ...LANGS.map((l) => copy[k][l])]);
// copy: the table the keys come from (the run copy unless given)
function CopyTable({ keys, copy = WORKFLOW_RUN_COPY }) {
  const td = { padding: "var(--tasty-space-xs) var(--tasty-space-sm)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)",
    textAlign: "left", verticalAlign: "top", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-secondary)" };
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ borderCollapse: "collapse", minWidth: "100%" }}>
        <thead><tr>{["key", ...LANGS].map((h) => <th key={h} style={{ ...td, color: "var(--tasty-text-muted)", fontWeight: "var(--tasty-font-weight-semibold)" }}>{h}</th>)}</tr></thead>
        <tbody>{copyRows(keys, copy).map((r) => (
          <tr key={r[0]}>{r.map((c, i) => <td key={i} lang={i ? LANGS[i - 1] : undefined} style={{ ...td, fontFamily: i ? "var(--tasty-font-ui)" : "var(--tasty-font-mono)" }}>{c}</td>)}</tr>
        ))}</tbody>
      </table>
    </div>
  );
}
const keysOf = (prefix) => Object.keys(WORKFLOW_RUN_COPY).filter((k) => prefix.some((p) => k.startsWith(p)));

// A drawer-shaped box (288, the drawer ground) holding one body part in a language.
const DrawerBox = ({ lang, label, children }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
    {label && <span style={cap}>{label}</span>}
    <div lang={lang} style={{ width: "var(--tasty-graph-drawer-width)", boxSizing: "border-box", padding: "var(--tasty-workflow-detail-padding)",
      display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)", background: "var(--tasty-workflow-detail-bg)",
      border: "var(--tasty-border-width) solid var(--tasty-workflow-detail-border)", borderRadius: "var(--tasty-radius)" }}>{children}</div>
  </div>
);

// shared with the budget wait section (budget-wait.jsx)
export { NodeBox, TipCase, Panels, CopyTable, DrawerBox, mk };

export function RunJobsSection() {
  return (
    <Section id="jobs" title="Runs · jobs">
      <Spec id="run-jobs-as-frames" title="A run — each job a frame, needs between frames"
        when={<>A workflow of kind <code>run</code> holds <b>jobs</b>; each job is one task graph. The canvas boxes every job in a <b>frame</b>: a 1px edge in the job's state colour around its task graph, and a <b>header band</b> with the job name and its state glyph and label. Jobs take layers by <code>needs</code> as tasks do by dependencies, with the task gaps between frames (32 along the flow, 24 across). A <b>needs</b> edge runs frame to frame in the <code>depends_on</code> look: a job waits for a job as a task waits for a task. Layout reads shape only (ids, needs, deps), so a state change repaints and moves nothing. Clicking a header selects the job and opens the job drawer. <code>keyed</code> and <code>connected</code> workflows have no jobs and draw as before.</>}>
        <Stage style={{ padding: 0, display: "block" }}>
          <div style={{ height: 600, display: "flex" }}><WorkflowSurface workflows={[WORKFLOW_RUN]} /></div>
        </Stage>
        <Views>
          <View name="run-jobs-left-to-right" label="the same run, left → right: frames along the flow, headers stay on top">
            <Frame w={1100} h={480}><WorkflowCanvas workflow={WORKFLOW_RUN} dir="lr" /></Frame>
          </View>
          <View name="run-jobs-popup-detail" label="the workflow popup's detail step with the run and the review job selected">
            <div style={{ position: "relative", height: 520, background: "var(--tasty-bg-app)" }}>
              <WorkflowWindow initialOpen="release-run" initialSelected="job:review" />
            </div>
          </View>
        </Views>
        <Meta
          specs={[["frame", "1px · job state colour (neutral for pending, cancelled, not started, as the card) · radius 4 · clear body, dot grid shows"], ["header band", "job-head-height 24 · the job state's card wash · name 13 semibold text-on-active, ellipsis · glyph + label 10 in the state's label ink · the frame edge below it"], ["padding", "job-padding 12 between the frame edge (under the header) and the task graph"], ["layers", "by needs, longest path · layer-gap 32 along, wider where a gap holds more from_job lanes · sibling-gap 24 across · each layer centred on the widest"], ["needs edge", "frame → frame, centre to centre · turns at the layer's far edge + edge-lane-needs 12 (again before the target's layer when it skips layers) · depends_on colour, solid · dead path only when blocked: the target's start condition is all succeeded and this job ended other than succeeded (site ← docs); all finished opens from any end, so notify ← docs stays live"], ["order", "edges, then frames, then cards: an edge that enters a frame passes under its header"], ["select", "header click → the job drawer · 2px selection ring on the frame · its edges take the accent"], ["LOD", "the header stays at every tier: it is the job's only label"], ["kinds", "keyed and connected draw no frames"]]}
          tokens={[{ tok: "--tasty-workflow-job-head-height", use: "new · → size-24" }, { tok: "--tasty-workflow-job-padding", use: "new · → space-md (12)" }, { tok: "--tasty-workflow-node-border", use: "plain frame edge", color: "var(--tasty-workflow-node-border)" }, { tok: "--tasty-workflow-status-running-bg", use: "active header wash", color: "var(--tasty-workflow-status-running-bg)" }, { tok: "--tasty-workflow-edge-depends", use: "needs edge", color: "var(--tasty-workflow-edge-depends)" }]} />
        <Note>A job gets <b>no colour of its own</b>: each state borrows a task state's look (pending = waiting, active = running, not started = skipped), so the header's name and label sit on the same wash and ink as a card's and need no new contrast cell. The minimap keeps drawing task cards only.</Note>
        <Dont>Don't nest a job's tasks in a second canvas or collapse a job to one card: the tasks are what the runner moves, and the frame only says which job they belong to.</Dont>
      </Spec>

      <Spec id="job-states-and-a-deferred-result" title="Job state — six states and a deferred result"
        when={<>Six states, each on a task state's look: <b>pending</b> ◦ (waits for the jobs it needs), <b>active</b> ◑ (open), <b>succeeded</b> ✓, <b>failed</b> ✗, <b>cancelled</b> −, <b>not started</b> ⊘ (a needed job ended without meeting the start condition; final). A <b>deferred result</b> (<code>judgment_pending</code>: the tasks are final but the runner stopped before deciding the job) is not a seventh colour: the label gains <code>· RESULT PENDING</code> and the tooltip says why. The tooltip is the card's: <code>name — label</code>, then a why-line.</>}>
        <Stage variant="grid" style={{ ...row, padding: "var(--tasty-space-lg)" }}>
          {JOB_CASES.map(([c, j, t]) => (
            <JobBox key={c} caption={c} job={{ id: "j", name: c === "pending" ? "publish" : c === "not_started" ? "site" : "test", when: "all_succeeded", ...j }}
              task={mk({ name: "task:step", jobName: "test", ...t })} />
          ))}
        </Stage>
        <Meta
          specs={[["pending", "waiting look · ◦ · PENDING · why: Waiting for {jobs}"], ["active", "running look · ◑ · ACTIVE"], ["succeeded · failed · cancelled", "the task's look"], ["not started", "skipped look · ⊘ · NOT STARTED · why: a needed job did not meet the start condition · its tasks are skipped (job_not_started)"], ["deferred result", "label + “ · RESULT PENDING” · why: the runner stopped before deciding · drawer notice"], ["edge", "neutral for pending, cancelled, not started"]]}
          tokens={[["pending", "waiting"], ["active", "running"], ["succeeded", "succeeded"], ["failed", "failed"], ["cancelled", "cancelled"], ["not_started", "skipped"]].map(([j, t]) => ({ tok: `--tasty-workflow-status-${t}`, use: `${j} · ${WORKFLOW_JOB_STATUS_ORDER.includes(j) ? "borrowed look" : ""}`, color: `var(--tasty-workflow-status-${t})` }))} />
        <CopyTable keys={keysOf(["workflow.job_status.", "workflow.job_tooltip.", "workflow.job_why."])} />
      </Spec>

      <Spec id="job-drawer-start-condition-and-why" title="Selected job — start condition, why not started, why still active"
        when={<>The job drawer is the task drawer's frame with a job body: state and a <b>Job</b> tag, the deferred-result notice when there is one, then <b>Start condition</b> (all needed jobs succeeded, the default, or all finished), <b>Tasks</b> (final / total) and <b>Job id</b>. A <b>not started</b> job says why: the needed jobs that ended without meeting the condition, each with its state. Only <b>all succeeded</b> can leave a job not started (site needs docs, which failed); <b>all finished</b> opens when every needed job has ended, however it ended (notify after the same failed docs). An <b>active</b> job that cannot finish lists the tasks that are not final (unknown, or a wait that is stuck), each with its state; a row jumps to that task. <b>Depends on</b> lists the needed jobs; a row jumps to the job.</>}>
        <Stage style={{ padding: 0, display: "block" }}>
          <Panels h={420}>
            {panel(WORKFLOW_RUN, "job:publish")}
            {panel(WORKFLOW_RUN, "job:site")}
            {panel(WORKFLOW_RUN, "job:notify")}
            {panel(WORKFLOW_RUN, "job:test")}
            {panel(RUN_DEFERRED, "job:test")}
          </Panels>
        </Stage>
        <Meta
          specs={[["head", "job name · close"], ["state line", "glyph + label in the job's label ink · Tag Job"], ["deferred result", "secondary caption, above the rows"], ["rows", "Start condition · Tasks {final} / {total} final · Job id (mono)"], ["why not started", "caption · one sentence · the blocking jobs (glyph, name, state), rows jump to the job"], ["why still active", "caption · one sentence · the tasks not final (glyph, name, state), rows jump to the task"], ["depends on", "the needed jobs, count after the caption · none: a placeholder line"], ["rows", "22 · the dependency row's look"]]}
          tokens={[{ tok: "--tasty-workflow-detail-bg", use: "drawer", color: "var(--tasty-workflow-detail-bg)" }, { tok: "--tasty-text-secondary", use: "sentences, rows", color: "var(--tasty-text-secondary)" }, { tok: "--tasty-text-muted", use: "captions", color: "var(--tasty-text-muted)" }]} />
        <CopyTable keys={keysOf(["workflow.job_detail."])} />
      </Spec>

      <Spec id="tasks-of-a-pending-job-and-of-a-job-that-did-not-start" title="Tasks of a job that has not opened, and of one that did not start"
        when={<>A run saves every task when it is submitted, but a task of a <b>pending</b> job is not open yet: its card is the plain <b>waiting</b> card (the frame header already says PENDING), the tooltip names the job it waits for, and the drawer says the task opens with its job and cannot be referred to from outside the run until then. A task of a job that <b>did not start</b> is skipped with the reason <code>job_not_started</code>: the skipped card with its own label, <b>JOB NOT STARTED</b>, beside NOT SELECTED and SKIPPED, with its why-line and a drawer line naming the job.</>}>
        <Stage variant="grid" style={{ ...row, padding: "var(--tasty-space-lg)" }}>
          <TipCase node={{ ...WORKFLOW_RUN.nodes.find((n) => n.id === "p_upload"), jobName: "publish", jobState: "pending" }} caption="task of a pending job" />
          <TipCase node={{ ...WORKFLOW_RUN.nodes.find((n) => n.id === "s_deploy"), jobName: "site", jobState: "not_started" }} dimmed caption="skipped · job_not_started" />
        </Stage>
        <Stage style={{ padding: 0, display: "block" }}>
          <Panels h={360}>{panel(WORKFLOW_RUN, "p_upload")}{panel(WORKFLOW_RUN, "s_deploy")}</Panels>
        </Stage>
        <Meta specs={[["pending job's task", "waiting card, unchanged · why: Waiting for job {} to start · drawer note"], ["job_not_started", "skipped card, dimmed · label JOB NOT STARTED (workflow.status.job_not_started) · why: Job {} did not start · drawer note"], ["skip labels", "NOT SELECTED · SKIPPED · JOB NOT STARTED: one card, three labels"]]} />
        <CopyTable keys={["workflow.status.job_not_started", "workflow.tooltip.job_not_started", "workflow.why.job_not_started", "workflow.why.job_pending", "workflow.detail.job", "workflow.detail.job_pending_note", "workflow.detail.job_not_started_note"]} />
      </Spec>

      <Spec id="job-result-edge-from-job" title="Job result — from_job, job to task"
        when={<>A task can take its input from an earlier job's <b>result</b>: <code>from_job</code> relates a job to a task, not a task to a task. It is a sixth edge relation, <b>data</b> like <code>binding</code> (same teal) with binding's dash-dot plus a second dot. Edges turn only in the gaps between layers: a needs edge 12 past a layer's far edge, a from_job edge 20, or 8 further out for each from_job turn that already takes its lane nearby, after the source's layer and, when the edge skips layers, again before the target's. A gap widens to hold its from_job lanes. Between those turns a skipping edge runs on a corridor kept 8 from every frame of the layers it passes, outside them all when they leave no room, so no edge enters a frame but its source and its target. needs edges start and end at frame centres and are placed first; each from_job edge keeps 8 from every needs stretch and every other from_job stretch beside it: the task end steps from the task centre by 8 to either side, the frame end starts in line with it and steps the same way, and the corridor takes the nearest clear line. When no step keeps 8, as when many jobs feed one task, the end takes the point farthest from those stretches, never a frame centre. So in any layout a needs line never runs on a from_job line, two from_job lines never run as one, and each keeps its dash. It enters the target frame straight, under its header. A job's result exists however the job ended, so the edge recedes only when the task it feeds will not run: <b>notify</b> (all finished) opened after <b>docs</b> failed, and its task reads docs' result. In the task drawer it is a dependency row naming the job, with the relation <b>job result</b>; the row jumps to the job.</>}>
        <Stage variant="grid" style={{ ...row, padding: "var(--tasty-space-lg)", gap: "var(--tasty-space-xl)" }}>
          {["binding", "from_job"].map((r) => (
            <div key={r} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", alignItems: "center" }}>
              <svg width="120" height="56" viewBox="0 0 120 56" aria-hidden="true">
                <path d={elbow({ x: 12, y: 8 }, { x: 108, y: 48 }, true, 4)} fill="none" stroke={WORKFLOW_REL[r].color} strokeWidth="1" style={WORKFLOW_REL[r].dash ? { strokeDasharray: WORKFLOW_REL[r].dash } : undefined} />
                <polygon points="104,41 112,41 108,48" fill={WORKFLOW_REL[r].color} />
              </svg>
              <span style={cap}>{r} · {WORKFLOW_REL[r].label}</span>
            </div>
          ))}
        </Stage>
        <Stage style={{ padding: 0, display: "block" }}>
          <Panels h={360}>{panel(WORKFLOW_RUN, "p_upload")}</Panels>
        </Stage>
        <Meta
          specs={[["relation", "from_job · job → task"], ["dash", "8 2 2 2 2 2 · workflow-edge-dash-from-job"], ["colour", "workflow-edge-from-job → workflow-edge-binding"], ["route", "turns at the source layer's far edge + edge-lane-from-job 20, and before the target's layer when it skips layers (needs: + edge-lane-needs 12) · a lane another from_job turn takes within 8 across: the next lane out, + edge-lane-step 8 each, the gap widening to keep 12 after its last lane · a skipping edge's corridor: edge-frame-gap 8 from every frame it passes and edge-port-gap 8 from every stretch beside it, the clear line nearest its ends, outside all frames when none (the layout grows to hold it) · task end: from the task centre in steps of edge-port-gap 8, the first point at least 8 from every needs and from_job stretch beside it (kept 8 inside the task) · frame end: in line with it, kept 8 inside the frame, stepped the same way · if no step kept 8, the point in range farthest from those stretches, never a frame centre · enters straight, under the target header · no segment shared with a needs edge or another from_job edge and no frame entered but its own two, in any runLayout result"], ["dead path", "only into a task that will not run (skipped, cancelled) · a failed job's result is still read, so docs → report:docs stays live"], ["drawer row", "the job's glyph and name · relation “job result” (workflow.rel.from_job) · jumps to the job"]]}
          tokens={[{ tok: "--tasty-workflow-edge-from-job", use: "new · → workflow-edge-binding", color: "var(--tasty-workflow-edge-from-job)" }, { tok: "--tasty-workflow-edge-dash-from-job", use: "new · 8 2 2 2 2 2" }, { tok: "--tasty-workflow-edge-lane-needs", use: "new · → space-md (12)" }, { tok: "--tasty-workflow-edge-lane-from-job", use: "new · → size-20" }, { tok: "--tasty-workflow-edge-port-gap", use: "new · → space-sm (8)" }, { tok: "--tasty-workflow-edge-frame-gap", use: "new · → space-sm (8)" }, { tok: "--tasty-workflow-edge-lane-step", use: "new · → space-sm (8)" }]} />
        <Note>The app's dash check pairs each dash token with one relation, both ways: the sixth relation brings the sixth dash token, <code>workflow-edge-dash-from-job</code>.</Note>
      </Spec>

      <Spec id="run-row-and-header" title="List row and header — a run's jobs"
        when={<>A list row has no kind tag (2026-12-28). A run counts <b>jobs</b>, not tasks: <code>{"{done}/{total} jobs"}</code> in the row and <code>{"{done} / {total} jobs done"}</code> in the graph header, with <code>· {"{n}"} not started</code> after it when a job did not start, as the skip count does for tasks. A job is done when it is final (succeeded, failed, cancelled, not started). After the counter comes the <b>run state</b>: <code>· open</code> when the run's state value is open, <code>· closed</code> when it is closed. It is the run's own value, shown as given and never worked out from the job counts. The closed example, <b>release #41</b>, has every job and task final, so its row, its header and its graph agree. The rollup chip and the needs-input count keep their rules; the needs-input count now counts open waits of every source, and its words still hold.</>}>
        <Stage style={{ padding: 0, display: "block" }}>
          <div style={{ background: "var(--tasty-bg-panel)" }}><WorkflowList entries={WORKFLOW_LIST.map(e => e.jobs ? {...e, timing: "Waiting 3s · Execution 12s"} : e)} onSelect={noop} /></div>
        </Stage>
        <Stage style={{ padding: "var(--tasty-space-lg)", display: "block" }}>
          <div style={row}>
            <Frame label="header — wide" w={760} h={140}><WorkflowSurface workflows={[WORKFLOW_RUN]} /></Frame>
            <Frame label="header — under 640, two rows" w={420} h={160}><WorkflowSurface workflows={[WORKFLOW_RUN]} narrow /></Frame>
            <Frame label="header — a closed run (every job and task final)" w={760} h={140}><WorkflowSurface workflows={[WORKFLOW_RUN_CLOSED]} /></Frame>
          </div>
        </Stage>
        <Meta specs={[["Needs attention", "Filter by open input, unknown result, blocked task or unrecovered failure. The row keeps its rollup."], ["Time", "Run rows count overlapping execution once. Task details separate waiting, execution and unmeasured time."], ["run counter", "row: {done}/{total} jobs · header: {done} / {total} jobs done · + “ · {n} not started” when n > 0"], ["done", "final jobs: succeeded · failed · cancelled · not started"], ["run state", "after the counter · “ · open” when the run's state value is open, “ · closed” when closed (workflow.run_state.*) · the run's own value, separate from the job counts"], ["needs input", "the app's key per language: workflow_list.awaiting, and workflow_list.awaiting_one when the count is 1 and the language has it (en: 1 needs input · 2 need input) · counts node, declared and provider waits"], ["workflow without jobs", "task counter as before"]]} />
        <CopyTable keys={["workflow_list.job_count", "workflow.header.job_progress", "workflow.count.not_started", "workflow.run_state.open", "workflow.run_state.closed", "workflow_list.awaiting", "workflow.detail.open_session"]} />
      </Spec>
    </Section>
  );
}

function ChoiceStateView({ state }) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    // WaitChoices installs its stylesheet on first render.
    mirrorPseudoStates();
    ref.current?.querySelector('.tasty-wait-choice[aria-checked="false"]')?.setAttribute("data-force", state);
  }, [state]);
  return (
    <View name={`input-wait-choice-${state}`} label={`Choices · ${state}`}>
      <div ref={ref} inert="">
        <DrawerBox><InputWaitBlock node={W_NODE} answer={{ state: "idle" }} /></DrawerBox>
      </div>
    </View>
  );
}

function answerView(name, label, node, answer) {
  return (
    <View key={name} name={`input-wait-${name}`} label={label}>
      <DrawerBox><InputWaitBlock node={node} answer={answer} /></DrawerBox>
    </View>
  );
}

export function InputWaitSection() {
  return (
    <Section id="input" title="Input waits · three sources">
      <Spec id="input-wait-three-sources" title="Waiting for an answer — node, declared agent, declared run, provider"
        when={<>A <b>human input</b> task asks a question directly. An agent session or a running command can also declare a wait. For local questions assigned to you, the drawer offers a form and a copyable command. A <b>provider</b> prompt opens in the session. All three sources share the <b>NEEDS INPUT</b> card.</>}>
        <Stage style={{ padding: 0, display: "block" }}>
          <Panels h={620}>
            {panel(one(W_NODE), "r_check")}
            {panel(one(W_AGENT), "a_migrate")}
            {panel(one(W_RUN), "deploy_prod")}
            {panel(one(W_PROVIDER), "p_review")}
            {panel(one(W_ANSWERED), "a_answered")}
          </Panels>
        </Stage>
        <Meta
          specs={[["notice", "awaiting box (the existing notice's wash and edge) · text-primary caption · node: Waiting for your answer · declared agent: The {provider} session requested an answer · declared run: The command requested an answer · + the time waited"], ["Open session", "declared agent, assigned role or provider · secondary sm"], ["Question", "caption · prose box on the log bed, pre-wrap, max 160, scrolls"], ["Choices", "Radio rows for a local reply. Read-only rows show the key and label."], ["Reply", "Select or type, then send. Provider prompts offer only Open session."], ["Deadline", "row · {time} · {left} left · only when the wait has one"], ["Answer with", "caption + copy IconButton (Copy answer command) · mono box on the log bed, break-all, never truncated · the string as received (the command's form is the CLI's)"], ["human input", "kind tag Human input · keyboard glyph · no Command or Output block"], ["answered", "declared agent only · plain running card · one secondary line, no box"]]}
          tokens={[{ tok: "--tasty-workflow-phase-awaiting-bg", use: "notice wash", color: "var(--tasty-workflow-phase-awaiting-bg)" }, { tok: "--tasty-workflow-detail-log-bg", use: "question and command bed", color: "var(--tasty-workflow-detail-log-bg)" }, { tok: "--tasty-workflow-detail-log-max-height", use: "160 question" }]} />
        <Note>The sample commands are placeholders: the app shows the one line it receives, and where a choice key goes in it is the command's own form.</Note>
        <CopyTable keys={["workflow.kind.human_input", "workflow.input.notice_node", "workflow.input.notice_declared_agent", "workflow.input.notice_declared_run", "workflow.input.prompt", "workflow.input.choices", "workflow.input.deadline", "workflow.input.time_left", "workflow.input.answer_with", "workflow.input.copy_command", "workflow.input.answered_note"]} />
      </Spec>

      <Spec id="input-wait-answer-form" title="Answer a question on this computer"
        when={<>Each wait accepts one answer. Choose a row, optionally add a comment, then press <b>Send</b>. With no choices, enter a single line of text. Enter in the field also sends the answer.</>}>
        <Stage style={{ ...row, padding: "var(--tasty-space-lg)" }}>
          <DrawerBox label="Choose and send"><InputWaitBlock node={W_NODE} /></DrawerBox>
          <DrawerBox label="Write and send"><InputWaitBlock node={W_RUN} /></DrawerBox>
          <DrawerBox label="Remote workflow · read only"><InputWaitBlock node={withWait(W_NODE, { remote: true })} /></DrawerBox>
        </Stage>
        <Views>
          {answerView("choice-idle", "Choices · idle", W_NODE, { state: "idle" })}
          <ChoiceStateView state="hover" />
          <ChoiceStateView state="focus" />
          {answerView("choice-ready", "Choices · ready with a comment", W_NODE, READY)}
          {answerView("text-idle", "Text · idle", W_RUN, { state: "idle" })}
          {answerView("text-ready", "Text · ready", W_RUN, TEXT)}
          {answerView("sending", "Sending · after the busy delay", W_NODE, { ...READY, state: "sending" })}
        </Views>
        <Meta specs={[
          ["Choices", "One radio group. Arrow keys move and select. The selected row has an active fill, a left edge and a check."],
          ["Choice states", "Hover uses an overlay-hover fill and text-primary ink. Keyboard focus adds a border-focus ring."],
          ["Input", "Single line. A comment alone or blank text leaves Send disabled."],
          ["Send", "Primary small button. While sending, disable the form and replace Send with PendingIndicator after 200ms."],
          ["Answer with", "Keep the command below the form. Remote workflows show the command and read-only choices."],
        ]} />
        <CopyTable keys={["workflow.input.answer", "workflow.input.comment", "workflow.input.comment_placeholder", "workflow.input.answer_placeholder", "workflow.input.send", "workflow.input.sending"]} />
      </Spec>

      <Spec id="input-wait-answer-result" title="Sent and rejected answers"
        when={<>A successful reply shows the submitted answer. If someone else answered first, show the respondent and the answer the app recorded. A closed wait gives the reason. A format error keeps the draft for correction.</>}>
        <Views>
          {answerView("sent-node", "Sent · human input", W_NODE, { ...READY, state: "sent" })}
          {answerView("sent-agent", "Sent · declared by an agent", W_AGENT, { state: "sent", choice: "one" })}
          {answerView("already-answered", "Already answered · recorded choice", W_NODE, RECORDED)}
          {answerView("wait-closed", "Wait closed · attempt ended", W_RUN, { state: "rejected:wait_closed", closed: "attempt_ended" })}
          {answerView("invalid-choice", "Invalid choice", W_NODE, { ...READY, state: "rejected:invalid_answer" })}
          {answerView("invalid-text", "Invalid text", W_RUN, { ...TEXT, state: "rejected:invalid_answer" })}
        </Views>
        <Meta specs={[
          ["sent", "Show the key and label with any comment, or the submitted text. A declared agent reads the answer on its next turn."],
          ["already_answered", "Info notice and recorded answer. Hide the form and command."],
          ["wait_closed", "Warning notice with the closure reason. Hide the form and command."],
          ["invalid_answer", "Danger text below the group or invalid field. Editing clears the error and enables Send for a complete answer."],
        ]} />
        <CopyTable keys={["workflow.input.sent", "workflow.input.sent_by_you", "workflow.input.recorded_answer", "workflow.input.answered_note", "workflow.input.closed.attempt_ended", ...keysOf(["workflow.input.rejected."])]} />
      </Spec>

      <Spec id="input-wait-owner" title="Who answers the question"
        when={<>An assigned role can answer in its session. When the question passes to you, the drawer explains why and makes the answer form available.</>}>
        <Views>
          {answerView("user", "User", W_NODE)}
          {answerView("agent", "Agent role · read only", withWait(W_NODE, { owner: REVIEW }))}
          {["timeout", "no_session", "handed_over"].map((reason) => answerView(reason, `Handoff · ${reason}`, withWait(W_NODE, {
            handoff: { reason, role: REVIEW.role, note: reason === "handed_over" ? "I need your approval for a stable release." : undefined },
          })))}
        </Views>
        <Meta specs={[
          ["user", "Local answer form and copyable command."],
          ["agent", "Keep the question, choices and deadline read only. Open session targets the role assigned to answer."],
          ["handoff", "A timeout or unavailable session explains the transfer. A deliberate handoff includes the agent’s own words."],
        ]} />
        <CopyTable keys={["workflow.input.owner_agent", "workflow.input.owner_agent_session", "workflow.input.handoff_caption", ...keysOf(["task_question_notice."])]} />
      </Spec>

      <Spec id="input-wait-answer-in-session" title="Answer in the session"
        when={<>A provider asks on its own screen. Open that session to read the question and reply.</>}>
        <Views>
          <View name="provider-session" label="Provider · session only">
            <Panels h={420}>{panel(one(W_PROVIDER), W_PROVIDER.id)}</Panels>
          </View>
        </Views>
        <Meta specs={[["provider", "Show the provider and elapsed time. Open session is the only answer action. No form or command."]]} />
        <CopyTable keys={["workflow.detail.awaiting_notice", "workflow.input.answer_in_session", "workflow.detail.open_session"]} />
      </Spec>

      <Spec id="input-wait-deadline-and-closed" title="Deadline passed, and a wait that closed"
        when={<>A wait whose <b>deadline passed</b> while nothing closed it (the runner is stopped) keeps the needs-input card with the label <b>DEADLINE PASSED</b>; its notice says when the deadline passed and that an answer is no longer taken, and the drawer hides the form and answer command. A wait that <b>closed</b> leaves the task <b>failed</b> (no answer before the deadline, <code>input_timeout</code>; Tasty restarted during the wait and the session is gone, <code>host_restart</code>) or <b>cancelled</b>; the drawer says why under <b>Why the wait closed</b>, and the tooltip carries the same reason.</>}>
        <Stage variant="grid" style={{ ...row, padding: "var(--tasty-space-lg)" }}>
          <TipCase node={W_PASSED} caption="open · deadline passed" />
          <TipCase node={W_TIMEOUT} caption="failed · input_timeout" />
          <TipCase node={W_CANCELLED} dimmed caption="cancelled while waiting" />
          <TipCase node={W_RESTART} caption="failed · host_restart" />
        </Stage>
        <Stage style={{ padding: 0, display: "block" }}>
          <Panels h={460}>{panel(one(W_PASSED), "h_passed")}{panel(one(W_EXPIRED_ROLE), W_EXPIRED_ROLE.id)}{panel(one(W_TIMEOUT), "h_timeout")}{panel(one(W_CANCELLED), "h_cancel")}{panel(one(W_RESTART), "a_restart")}</Panels>
        </Stage>
        <Meta specs={[["deadline passed", "needs-input card · ! · DEADLINE PASSED (workflow.phase.deadline_passed) · notice names the time · no form, command or session action"], ["closed", "failed or cancelled card, unchanged · caption Why the wait closed + the reason · tooltip Why: {reason}"], ["reasons", "input_timeout · cancelled · attempt_ended · host_restart (workflow.input.closed.*)"]]} />
        <CopyTable keys={["workflow.input.deadline_passed_notice", "workflow.phase.deadline_passed", "workflow.tooltip.deadline_passed", "workflow.detail.wait_closed", ...keysOf(["workflow.input.closed."])]} />
      </Spec>

      <Spec id="input-wait-hover-lines" title="Hover — a why-line per source"
        when={<>The node tooltip is <code>name — label</code> plus one why-line. The provider line keeps the app's words (a person in the session). The node and declared lines name only what exists: your answer, the session that asked, or the command that asked, with the time waited; a passed deadline says when.</>}>
        <Stage variant="grid" style={{ ...row, padding: "var(--tasty-space-lg)" }}>
          <TipCase node={W_NODE} caption="node" />
          <TipCase node={W_AGENT} caption="declared · agent" />
          <TipCase node={W_RUN} caption="declared · run" />
          <TipCase node={W_PROVIDER} caption="provider (unchanged)" />
          <TipCase node={W_PASSED} caption="deadline passed" />
        </Stage>
        <CopyTable keys={["workflow.why.input_node", "workflow.why.input_declared_agent", "workflow.why.input_declared_run", "workflow.why.deadline_passed"]} />
      </Spec>

      <Spec id="input-wait-and-jobs-narrow" title="Narrow — the drawer over the canvas, the header in two rows"
        when={<>Below 480 of canvas the drawer covers the canvas; the input block keeps every part, with the question and the command wrapping inside the full width. Below 640 the header wraps to two rows and still carries the job count. The popup follows the same width rule. Long languages wrap the notice and the sentences; captions and row labels stay one line.</>}>
        <Stage style={{ padding: "var(--tasty-space-lg)", display: "block" }}>
          <div style={row}>
            <Frame label="surface 420 — a human input task, the drawer covers the canvas" w={420} h={620}><WorkflowSurface workflows={[WORKFLOW_RUN]} narrow initialSelected="r_check" /></Frame>
            <Frame label="surface 600 — header in two rows, the not-started job selected" w={600} h={520}><WorkflowSurface workflows={[WORKFLOW_RUN]} narrow initialSelected="job:site" /></Frame>
          </div>
        </Stage>
        <Views>
          <View name="input-wait-popup" label="popup detail — the human input task">
            <div style={{ position: "relative", height: 520, background: "var(--tasty-bg-app)" }}>
              <WorkflowWindow initialOpen="release-run" initialSelected="r_check" />
            </div>
          </View>
          <View name="input-wait-popup-narrow" label="320px popup · choice and comment">
            <Frame w={320} h={460}><WorkflowWindow initialOpen="release-run" initialSelected="r_check" /></Frame>
          </View>
          <View wide name="input-wait-languages" label="Form, rejection and job detail in ko, ja and zh-Hans">
            <div style={row}>
              {["ko", "ja", "zh-Hans"].map((l) => (
                <DrawerBox key={l} lang={l} label={`${l} — node wait`}><InputWaitBlock node={W_NODE} lang={l} /></DrawerBox>
              ))}
              {["ko", "ja", "zh-Hans"].map((l) => (
                <DrawerBox key={l + "r"} lang={l} label={`${l} — already answered`}><InputWaitBlock node={W_NODE} answer={RECORDED} lang={l} /></DrawerBox>
              ))}
              {["ko", "ja", "zh-Hans"].map((l) => (
                <DrawerBox key={l + "j"} lang={l} label={`${l} — not started job`}><JobDetailBody workflow={WORKFLOW_RUN} job={WORKFLOW_RUN.jobs.find((j) => j.id === "site")} lang={l} onSelect={noop} /></DrawerBox>
              ))}
            </div>
          </View>
          <View name="run-surface-languages" label="the run in ko and ja at 420: frame headers and the header count">
            <div style={row}>
              {["ko", "ja", "zh-Hans"].map((l) => (
                <Frame key={l} lang={l} label={l} w={420} h={420}><WorkflowSurface workflows={[WORKFLOW_RUN]} narrow lang={l} /></Frame>
              ))}
            </div>
          </View>
        </Views>
        <Meta specs={[["drawer", "covers the canvas below 480 · beside it from 480"], ["320px popup", "The runner badge wraps below the zoom controls to leave room for the back button and title."], ["header", "two rows below 640 · the job count stays in the identity row"], ["question · command", "wrap inside the drawer width, never cut · the command breaks anywhere"], ["captions · row labels", "one line"]]} />
      </Spec>
    </Section>
  );
}
