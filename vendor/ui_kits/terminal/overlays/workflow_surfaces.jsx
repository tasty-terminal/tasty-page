import React from "react";
import { Button } from "../../../components/core/Button.jsx";
import { Icon } from "../../../components/core/Icon.jsx";
import { IconButton } from "../../../components/core/IconButton.jsx";
import { Tag } from "../../../components/core/Tag.jsx";
import { ListCtrl } from "../../../components/data/ListCtrl.jsx";
import { PendingIndicator } from "../../../components/feedback/PendingIndicator.jsx";
import { BUSY_DELAY_MS, Notice } from "./settings_share_parts.jsx";
import { StatusDot } from "../../../components/feedback/StatusDot.jsx";
import { Checkbox } from "../../../components/forms/Checkbox.jsx";
import { Input } from "../../../components/forms/Input.jsx";
import { Select } from "../../../components/forms/Select.jsx";
import { DrillDown } from "../../../components/navigation/DrillDown.jsx";
import { WORKFLOW_STATUS, WORKFLOW_STATUS_ORDER, WORKFLOW_ROLLUP_ORDER, nodeLook, WORKFLOW_KIND, WORKFLOW_REL, DIM_STATUS, sTok, sLabel, WORKFLOW_LIST, workflowLayout, elbow, WorkflowNode, RunnerBadge, ZoomCluster, Minimap, CycleBanner, WorkflowEmpty, NODE_W, NODE_H, WORKFLOW_BUILD } from "./workflow_view.jsx";
import { WORKFLOW_QUESTIONS, waitFinished, WORKFLOW_JOB_STATUS, JOB_DEAD, jobLook, runLayout, withJobs, JobFrame, phaseOf, budgetReasons, budgetWaiting } from "./workflow_view.jsx";
import { wr } from "./workflow_run_copy.js";
import { bc } from "./budget_copy.js";
import { Scrim } from "./shared.jsx";
import { GraphCanvas, GraphDrawer, DrawerRow, DrawerRows, lodOf } from "./graph_view.jsx";
import { wrCount } from "./workflow_run_copy.js";

// Tasty UI kit — Workflow canvas + the two surfaces that host it.
// Load AFTER workflow_view.jsx (parts) and overlays/shared.jsx (Scrim).
//   WorkflowCanvas   pan / zoom / select, orthogonal edges, LOD, minimap, chrome
//   WorkflowDetail   selected-node detail (2026-11-10: the shared drawer laid over the canvas)
//   WorkflowSurface  full-tab surface: header + canvas + detail
//   WorkflowWindow   workspace popup: DrillDown list ⇄ single-workflow detail




// ── Canvas ──────────────────────────────────────────────────────────
// 2026-11-10: the workflow canvas is the shared GraphCanvas (graph_view.jsx) with the workflow's layout,
// edges and card. pan = drag empty canvas (or middle-drag anywhere) · plain wheel = pan ·
// zoom = Ctrl/⌘ + wheel · select = click a node · click empty canvas or Esc clears.
// drawer = (cover) => node: the open node detail, laid over the canvas.
// 2026-12-10 (runs): two more kinds of edge. needs: job frame → job frame, the depends_on look (a job waits for a job as a
// task waits for a task), from the source frame's centre to the target frame's centre. from_job: job frame → the task
// whose input is that job's result, entering the task under its frame header.
// The routes are runLayout's (routeJobs in workflow_view.jsx): both relations turn only in the gaps between layers, on
// their own lanes, an edge that skips layers crosses them on a corridor clear of every frame it passes, and a from_job
// edge keeps edge-port-gap 8 from every needs stretch and every other from_job stretch beside it, so a solid needs line
// never fills a from_job dash, two from_job dashes never run as one, and no edge enters a frame but its source and its
// target. g.frames and g.routes are Maps by job id and edge key.
// Dead path only where the relation is actually blocked: a needs edge whose job cannot open from it (the target's start
// condition is all_succeeded and this needed job ended other than succeeded, or the target lists it as blocking); a
// from_job edge into a task that will not run (skipped or cancelled). A failed job's result is still read, so leaving a
// failed job is not by itself a dead path.
// pts: a route's turning points; each corner is rounded by r, or by half the shorter of its two segments
function routePath(pts, r = 4) {
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], p = pts[i], b = pts[i + 1];
    const la = Math.abs(p.x - a.x) + Math.abs(p.y - a.y), lb = Math.abs(b.x - p.x) + Math.abs(b.y - p.y);
    const k = Math.min(r, la / 2, lb / 2);
    const ux = Math.sign(p.x - a.x), uy = Math.sign(p.y - a.y), vx = Math.sign(b.x - p.x), vy = Math.sign(b.y - p.y);
    d += ` L${p.x - ux * k},${p.y - uy * k} Q${p.x},${p.y} ${p.x + vx * k},${p.y + vy * k}`;
  }
  const z = pts[pts.length - 1];
  return `${d} L${z.x},${z.y}`;
}
function jobEdges(workflow, g, dir) {
  const td = dir !== "lr";
  const out = [];
  const job = new Map(workflow.jobs.map((j) => [j.id, j]));
  const edge = (key, from, to, rest) => {
    const pts = g.routes && g.routes.get(key);
    if (pts) out.push({ key, from, to, s: pts[0], t: pts[pts.length - 1], td, d: routePath(pts), ...rest });
  };
  for (const j of workflow.jobs) {
    for (const nd of j.needs || []) {
      if (!job.has(nd)) continue;
      const blocked = (j.blocking || []).some((b) => b.job === nd)
        || ((j.when || "all_succeeded") === "all_succeeded" && JOB_DEAD.has(job.get(nd).state));
      edge(`job:${nd}->job:${j.id}`, `job:${nd}`, `job:${j.id}`, { dim: blocked, color: WORKFLOW_REL.depends_on.color, dash: null });
    }
  }
  for (const n of workflow.nodes) {
    for (const [from, rel] of n.deps || []) {
      if (rel !== "from_job") continue;
      edge(`job:${from}->${n.id}`, `job:${from}`, n.id, { dim: DIM_STATUS.has(n.status), color: WORKFLOW_REL.from_job.color, dash: WORKFLOW_REL.from_job.dash });
    }
  }
  return out;
}
function workflowEdges(workflow, g, dir) {
  const td = dir !== "lr";
  const out = workflow.jobs ? jobEdges(workflow, g, dir) : [];
  for (const n of workflow.nodes) {
    for (const [from, rel] of n.deps || []) {
      if (rel === "from_job") continue;
      const a = g.pos[from], b = g.pos[n.id];
      if (!a || !b) continue;
      const s = td ? { x: a.x + NODE_W / 2, y: a.y + NODE_H } : { x: a.x + NODE_W, y: a.y + NODE_H / 2 };
      const t = td ? { x: b.x + NODE_W / 2, y: b.y } : { x: b.x, y: b.y + NODE_H / 2 };
      const src = g.byId[from];
      const dim = DIM_STATUS.has(n.status) || (src && (src.status === "failed" || DIM_STATUS.has(src.status)));
      out.push({ key: `${from}->${n.id}`, from, to: n.id, s, t, td, dim, color: WORKFLOW_REL[rel].color, dash: WORKFLOW_REL[rel].dash });
    }
  }
  return out;
}
function WorkflowCanvas({ workflow, dir = "td", onDirChange, selected, onSelect, minimap = true, chrome = true, drawer = null, banner = null, still, style, lang = "en" }) {
  const g = React.useMemo(() => (workflow.jobs ? runLayout(workflow, dir) : workflowLayout(workflow, dir)), [workflow, dir]);
  const edges = React.useMemo(() => workflowEdges(workflow, g, dir), [workflow, g, dir]);
  const nodes = React.useMemo(() => withJobs(workflow), [workflow]);
  const frames = workflow.jobs ? (sel) => workflow.jobs.map((j) => g.frames.has(j.id) && (
    <JobFrame key={j.id} job={j} frame={g.frames.get(j.id)} workflow={workflow} selected={sel === `job:${j.id}`} onSelect={onSelect} lang={lang} />)) : null;
  return (
    <GraphCanvas g={g} nodes={nodes} edges={edges} dir={dir} onDirChange={onDirChange} selected={selected} onSelect={onSelect}
      minimap={minimap} chrome={chrome} drawer={drawer} still={still} frames={frames}
      banner={banner || (workflow.cycle ? <CycleBanner ids={workflow.cycle} /> : null)} style={style}
      renderNode={(n, lod, sel) => <WorkflowNode node={n} lod={lod} selected={sel} dimmed={DIM_STATUS.has(n.status)} onSelect={onSelect} lang={lang} />} />
  );
}

// ── Node detail ─────────────────────────────────────────────────────
// 2026-11-10: the detail is the shared GraphDrawer (graph_view.jsx) laid over the canvas. Its body
// is unchanged: state, awaiting notice, why unknown, rows, command, dependencies, error and output.
// 2026-12-30: output that was dropped is said in one line between the Output header and its log (OutputCut).
const DetailRow = DrawerRow;

// Dropped bytes as people read them: B below 1024, then one decimal in KiB, MiB or GiB. Units are not translated.
// An amount that would round to 1024.0 takes the next unit.
function dropSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KiB", "MiB", "GiB"];
  let v = bytes / 1024, i = 0;
  while (i < units.length - 1 && Number(v.toFixed(1)) >= 1024) { v /= 1024; i += 1; }
  return `${v.toFixed(1)} ${units[i]}`;
}

// The line of dropped output: info glyph + caption text, read only. It wraps and is never cut.
// emptied: nothing of the output was kept, else part of it was dropped; the text does not say where.
function OutputCut({ dropped, emptied = false, lang = "en" }) {
  return (
    <div data-output-cut={emptied ? "emptied" : "truncated"} style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-workflow-detail-cut-gap)", minWidth: 0 }}>
      <span style={{ display: "inline-flex", flex: "none", height: "calc(var(--tasty-font-size-caption) * var(--tasty-line-height-ui))", alignItems: "center", color: "var(--tasty-workflow-detail-cut-glyph)" }}><Icon name="info" size="var(--tasty-icon-size-sm)" /></span>
      <span style={{ minWidth: 0, fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-workflow-detail-cut-fg)", overflowWrap: "anywhere" }}>
        {wr(emptied ? "workflow.detail.output_emptied" : "workflow.detail.output_truncated", lang, dropSize(dropped))}
      </span>
    </div>
  );
}

// cut: a line between the header and the log, outside the scrolling box. No text: the header and that line alone.
function LogBlock({ label, text, max, onCopy, cut = null }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
        <span style={{ flex: 1, fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{label}</span>
        {text && (
          <IconButton size="sm" aria-label={`Copy ${label}`} title={`Copy ${label}`} onClick={onCopy}>
            <Icon name="copy" />
          </IconButton>
        )}
      </div>
      {cut}
      {text && <pre className="tasty-scroll" style={{ margin: 0, maxHeight: max, overflow: "auto", boxSizing: "border-box",
        padding: "var(--tasty-space-sm)", borderRadius: "var(--tasty-radius-sm)",
        border: "var(--tasty-border-width) solid var(--tasty-border-default)", background: "var(--tasty-workflow-detail-log-bg)",
        fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)",
        lineHeight: "var(--tasty-line-height-term)", color: "var(--tasty-text-secondary)", whiteSpace: "pre" }}>{text}</pre>}
    </div>
  );
}

// The Output block. node.out: the kept text (a placeholder stands in without it). node.outDropped: the bytes dropped, one
// total for both streams. node.outEmptied: nothing was kept, so no log and no copy button.
function OutputBlock({ node, lang = "en" }) {
  const emptied = !!node.outEmptied;
  const text = emptied ? null : node.out || `$ ${node.cmd}\n… ${node.status === "running" ? "streaming" : "last 200 lines retained"}`;
  return <LogBlock label="Output tail" max="var(--tasty-workflow-detail-out-max-height)" text={text}
    cut={node.outDropped > 0 ? <OutputCut dropped={node.outDropped} emptied={emptied} lang={lang} /> : null} />;
}

// A row that jumps the selection: a task (dependency, waiting-on) or a job (needs, blocking, from_job source).
// wrap (an id that must be read whole, as the budget's Reserved for): the row grows to two lines, name over the mono id,
// and both wrap inside the drawer; the row height is then at least the tree row's.
function JumpRow({ glyph, glyphColor, name, tail, onClick, wrap = false }) {
  if (wrap) return (
    <button type="button" onClick={onClick}
      style={{ appearance: "none", cursor: "pointer", textAlign: "left", display: "flex", alignItems: "flex-start",
        gap: "var(--tasty-space-sm)", minWidth: 0, width: "100%", minHeight: "var(--tasty-control-height-tree)", padding: "var(--tasty-space-xs)",
        border: "none", borderRadius: "var(--tasty-radius-sm)", background: "transparent",
        fontFamily: "var(--tasty-font-ui)", fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-secondary)" }}>
      <span aria-hidden="true" style={{ flex: "none", width: "var(--tasty-size-12)", fontFamily: "var(--tasty-font-mono)", color: glyphColor }}>{glyph}</span>
      <span style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
        <span style={{ overflowWrap: "anywhere" }}>{name}</span>
        {tail && <span style={{ fontFamily: "var(--tasty-font-mono)", color: "var(--tasty-text-muted)", wordBreak: "break-all" }}>{tail}</span>}
      </span>
    </button>
  );
  return (
    <button type="button" onClick={onClick}
      style={{ appearance: "none", cursor: "pointer", textAlign: "left", display: "flex", alignItems: "center",
        gap: "var(--tasty-space-sm)", minWidth: 0, height: "var(--tasty-control-height-tree)", padding: "0 var(--tasty-space-xs)",
        border: "none", borderRadius: "var(--tasty-radius-sm)", background: "transparent",
        fontFamily: "var(--tasty-font-ui)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-secondary)" }}>
      <span aria-hidden="true" style={{ flex: "none", width: "var(--tasty-size-12)", fontFamily: "var(--tasty-font-mono)", color: glyphColor }}>{glyph}</span>
      <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</span>
      {tail && <span style={{ flex: "none", fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-micro)",
        color: "var(--tasty-text-muted)" }}>{tail}</span>}
    </button>
  );
}
const capStyle = { fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" };
const bodyStyle = { fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-secondary)", lineHeight: "var(--tasty-line-height-ui)", overflowWrap: "anywhere" };
const Group = ({ children }) => <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", minWidth: 0 }}>{children}</div>;
// The awaiting notice box: the needs-input wash and edge, primary ink (the existing awaiting notice's recipe).
const AwaitBox = ({ children }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", boxSizing: "border-box",
    padding: "var(--tasty-space-sm)", borderRadius: "var(--tasty-radius-sm)",
    border: "var(--tasty-border-width) solid var(--tasty-workflow-phase-awaiting)", background: "var(--tasty-workflow-phase-awaiting-bg)" }}>{children}</div>
);
const AwaitText = ({ children }) => <span style={{ ...bodyStyle, color: "var(--tasty-text-primary)", whiteSpace: "pre-wrap" }}>{children}</span>;
// A bounded, scrolling, copyable text box on the log bed: wrap = prose (the question), else one command wrapped anywhere.
// Both keep the text's spaces and line breaks as received (pre-wrap): a command is shown exactly as given.
function TextBox({ text, prose, max }) {
  return (
    <div className="tasty-scroll" style={{ margin: 0, maxHeight: max, overflow: "auto", boxSizing: "border-box",
      padding: "var(--tasty-space-sm)", borderRadius: "var(--tasty-radius-sm)",
      border: "var(--tasty-border-width) solid var(--tasty-border-default)", background: "var(--tasty-workflow-detail-log-bg)",
      fontFamily: prose ? "var(--tasty-font-ui)" : "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)",
      lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-secondary)",
      whiteSpace: "pre-wrap", wordBreak: prose ? "normal" : "break-all", overflowWrap: "anywhere" }}>{text}</div>
  );
}

// Only the answering session gets the agent action. A handoff returns ownership to the user.
const agentOwner = (wait) => !wait.handoff && wait.owner?.kind === "agent";
function WaitOwnerLine({ node, lang = "en", onOpenSession }) {
  const w = node.wait;
  const assigned = agentOwner(w);
  const declaredAgent = w.source === "declared" && node.kind === "agent";
  const notice = assigned ? wr("workflow.input.owner_agent", lang, w.owner.role, w.since)
    : w.source === "node" ? wr("workflow.input.notice_node", lang, w.since)
    : declaredAgent ? wr("workflow.input.notice_declared_agent", lang, node.provider, w.since)
    : wr("workflow.input.notice_declared_run", lang, w.since);
  const h = w.handoff;
  return (
    <AwaitBox>
      {(!w.deadline_passed || assigned) && <AwaitText>{notice}</AwaitText>}
      {w.deadline_passed && <AwaitText>{wr("workflow.input.deadline_passed_notice", lang, w.deadline)}</AwaitText>}
      {h && <AwaitText><b>{wr("workflow.input.handoff_caption", lang)}</b> · {wr(`task_question_notice.${h.reason}`, lang, h.role, h.note || "")}</AwaitText>}
      {!w.deadline_passed && (assigned || declaredAgent) && (
        <span style={{ display: "flex" }}>
          <Button size="sm" variant="secondary" onClick={() => onOpenSession?.(assigned ? w.owner : node)}>
            {wr(assigned ? "workflow.input.owner_agent_session" : "workflow.detail.open_session", lang)}
          </Button>
        </span>
      )}
    </AwaitBox>
  );
}

const choiceCss = `
.tasty-wait-choice {
  display: flex; align-items: center; text-align: left; gap: var(--tasty-space-sm);
  min-height: var(--tasty-control-height); padding: var(--tasty-space-xs) var(--tasty-space-sm);
  border: none; border-radius: var(--tasty-radius); background: transparent; cursor: pointer;
  font: inherit; color: var(--tasty-text-secondary); overflow-wrap: anywhere;
}
.tasty-wait-choice:hover { background: var(--tasty-overlay-hover); color: var(--tasty-text-primary); }
.tasty-wait-choice[aria-checked="true"] {
  background: var(--tasty-surface-active); color: var(--tasty-text-on-active);
  box-shadow: inset var(--tasty-selection-edge-width) 0 0 var(--tasty-accent-primary);
}
.tasty-wait-choice:focus-visible {
  outline: var(--tasty-focus-ring-width) solid var(--tasty-border-focus); outline-offset: var(--tasty-focus-ring-offset);
}
.tasty-wait-choice:disabled { cursor: default; background: var(--tasty-state-disabled-fill); color: var(--tasty-state-disabled-fg); box-shadow: none; }
`;

function WaitChoices({ choices, lang = "en", choice, onChoose, disabled, errorId }) {
  if (typeof document !== "undefined" && !document.getElementById("tasty-wait-choice-css")) {
    const sheet = document.createElement("style");
    sheet.id = "tasty-wait-choice-css";
    sheet.textContent = choiceCss;
    document.head.appendChild(sheet);
  }
  const caption = wr("workflow.input.choices", lang);
  const selected = choices.findIndex((c) => c.key === choice);
  function move(e, i) {
    const step = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = (i + step + choices.length) % choices.length;
    onChoose(choices[next].key);
    e.currentTarget.parentElement.children[next].focus();
  }
  return (
    <Group>
      <span style={capStyle}>{caption}</span>
      {onChoose ? (
        <div role="radiogroup" aria-label={caption} aria-invalid={!!errorId} aria-describedby={errorId}
          style={{ ...bodyStyle, display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
          {choices.map((c, i) => (
            <button key={c.key} type="button" role="radio" className="tasty-wait-choice" disabled={disabled}
              tabIndex={i === Math.max(0, selected) ? 0 : -1} aria-checked={i === selected}
              onClick={() => onChoose(c.key)} onKeyDown={(e) => move(e, i)}>
              <span style={{ fontFamily: "var(--tasty-font-mono)" }}>{c.key}</span>
              <span style={{ flex: 1 }}>{c.label}</span>
              {i === selected && <Icon name="check" size="var(--tasty-icon-size-sm)" />}
            </button>
          ))}
        </div>
      ) : (
        <dl style={{ ...bodyStyle, margin: 0, display: "grid", gridTemplateColumns: "fit-content(40%) 1fr", columnGap: "var(--tasty-space-md)", rowGap: "var(--tasty-space-xs)", alignItems: "baseline" }}>
          {choices.map((c) => (
            <React.Fragment key={c.key}>
              <dt style={{ fontFamily: "var(--tasty-font-mono)", color: "var(--tasty-text-primary)" }}>{c.key}</dt>
              <dd style={{ margin: 0, minWidth: 0 }}>{c.label}</dd>
            </React.Fragment>
          ))}
        </dl>
      )}
    </Group>
  );
}

function WaitDeadline({ wait, lang }) {
  if (!wait.deadline) return null;
  const value = wait.deadline_passed ? wait.deadline : `${wait.deadline} · ${wr("workflow.input.time_left", lang, wait.left)}`;
  return <DrawerRows><DetailRow k={wr("workflow.input.deadline", lang)} v={value} mono /></DrawerRows>;
}

function WaitAnswerForm({ wait, answer = wait.answer, lang = "en", onSent }) {
  const [draft, setDraft] = React.useState(answer || { state: "idle" });
  const [pending, setPending] = React.useState(draft.state === "sending");
  const id = React.useId();
  const choice = !!wait.choices?.length;
  const field = choice ? "comment" : "text";
  const invalid = draft.state === "rejected:invalid_answer";
  const sending = draft.state === "sending";
  function edit(change) {
    const next = { ...draft, ...change };
    const ready = choice ? !!next.choice : !!next.text.trim();
    setDraft({ ...next, state: ready ? "ready" : "idle" });
  }
  // A fixed sending frame starts after BusyDelay. The live demo simulates a one-second reply.
  React.useEffect(() => {
    if (!sending || answer?.state === "sending") return;
    const show = setTimeout(() => setPending(true), BUSY_DELAY_MS);
    const reply = setTimeout(() => onSent(wait, { ...draft, state: "sent" }), 1000);
    return () => { clearTimeout(show); clearTimeout(reply); };
  }, [sending, draft, onSent, wait, answer]);
  const errorId = invalid ? id + "-error" : undefined;
  const error = invalid && <span role="alert" id={errorId} style={{ ...bodyStyle, color: "var(--tasty-accent-danger-raised)" }}>
    {wr("workflow.input.rejected.invalid_answer", lang)}
  </span>;
  return (
    <form data-answer-state={draft.state} onSubmit={(e) => {
      e.preventDefault();
      if (draft.state === "ready") setDraft({ ...draft, state: "sending" });
    }} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)" }}>
      {choice && <Group>
        <WaitChoices choices={wait.choices} lang={lang} choice={draft.choice} onChoose={(key) => edit({ choice: key })}
          disabled={sending} errorId={errorId} />
        {error}
      </Group>}
      <WaitDeadline wait={wait} lang={lang} />
      <Group>
        <label htmlFor={id} style={capStyle}>{wr(choice ? "workflow.input.comment" : "workflow.input.answer", lang)}</label>
        <Input block id={id} disabled={sending} invalid={!choice && invalid} aria-invalid={!choice && invalid}
          aria-describedby={choice ? undefined : errorId} value={draft[field] || ""}
          placeholder={wr(choice ? "workflow.input.comment_placeholder" : "workflow.input.answer_placeholder", lang)}
          onChange={(e) => edit({ [field]: e.target.value })} />
        {!choice && error}
      </Group>
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        {pending ? <PendingIndicator label={wr("workflow.input.sending", lang)} /> :
          <Button variant="primary" size="sm" type="submit" disabled={draft.state !== "ready"}>{wr("workflow.input.send", lang)}</Button>}
      </div>
    </form>
  );
}

function WaitAnswerResult({ node, answer, lang = "en" }) {
  if (answer.state === "rejected:wait_closed") return (
    <Notice tone="warning" title={wr("workflow.input.rejected.wait_closed", lang)}>
      {wr(`workflow.input.closed.${answer.closed}`, lang)}
    </Notice>
  );
  const sent = answer.state === "sent";
  const by = typeof answer.by === "string" ? answer.by : answer.by?.id || wr("workflow.input.sent_by_you", lang);
  const label = node.wait.choices?.find((c) => c.key === answer.choice)?.label;
  return (
    <div role="status" style={{ ...bodyStyle, display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)" }}>
      {sent ? <b style={{ color: "var(--tasty-text-primary)" }}>{wr("workflow.input.sent", lang)} · {by}</b>
        : <Notice tone="info">{wr("workflow.input.rejected.already_answered", lang, by)}</Notice>}
      <Group>
        {!sent && <span style={capStyle}>{wr("workflow.input.recorded_answer", lang)}</span>}
        {answer.choice && <span><span style={{ fontFamily: "var(--tasty-font-mono)" }}>{answer.choice}</span>{label && ` · ${label}`}</span>}
        {(answer.comment || answer.text) && <span style={{ whiteSpace: "pre-wrap" }}>{answer.comment || answer.text}</span>}
      </Group>
      {sent && node.wait.source === "declared" && node.kind === "agent" && <span>{wr("workflow.input.answered_note", lang)}</span>}
    </div>
  );
}

// A provider prompt stays in its session. A remote wait keeps its copyable command.
function InputWaitBlock({ node, lang = "en", onOpenSession, answer = node.wait?.answer, onSent }) {
  const [sent, setSent] = React.useState(null);
  const showReply = React.useCallback((_, reply) => setSent(reply), []);
  const w = node.wait;
  if (!w || w.source === "provider") return null;
  if (w.state === "answered" && !answer) return <span style={bodyStyle}>{wr("workflow.input.answered_note", lang)}</span>;
  const result = sent || (waitFinished({ answer }) ? answer : null);
  const open = !result && !w.deadline_passed && !agentOwner(w);
  return (
    <>
      {!result && <WaitOwnerLine node={node} lang={lang} onOpenSession={onOpenSession} />}
      {w.prompt && (
        <Group>
          <span style={capStyle}>{wr("workflow.input.prompt", lang)}</span>
          <TextBox text={w.prompt} prose max="var(--tasty-workflow-detail-log-max-height)" />
        </Group>
      )}
      {result ? <WaitAnswerResult node={node} answer={result} lang={lang} />
        : open && !w.remote ? <WaitAnswerForm wait={w} answer={answer} lang={lang} onSent={onSent || showReply} />
        : <>
          {!!w.choices?.length && <WaitChoices choices={w.choices} lang={lang} />}
          <WaitDeadline wait={w} lang={lang} />
        </>}
      {open && w.answer_command && (
        <Group>
          <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
            <span style={{ flex: 1, ...capStyle }}>{wr("workflow.input.answer_with", lang)}</span>
            <IconButton size="sm" aria-label={wr("workflow.input.copy_command", lang)} title={wr("workflow.input.copy_command", lang)}
              onClick={() => navigator.clipboard?.writeText(w.answer_command)}><Icon name="copy" /></IconButton>
          </div>
          <TextBox text={w.answer_command} />
        </Group>
      )}
    </>
  );
}

// ── Job detail (2026-12-10) ──────────────────────────────────────────
// Clicking a job frame's header opens the same drawer with the job: state + Job tag, the deferred-result notice,
// start condition · tasks · job id, the jobs it needs (rows jump to the job), and the why sections: not started (the
// needed jobs that ended without meeting the condition, with their state) and still active (the tasks that are not
// final, with their state; rows jump to the task).
function JobDetailBody({ workflow, job, lang = "en", onSelect }) {
  const lk = jobLook(job, lang);
  const byJob = Object.fromEntries(workflow.jobs.map((j) => [j.id, j]));
  const tasks = workflow.nodes.filter((n) => n.job === job.id);
  const final = tasks.filter((n) => DONE_STATUS.has(n.status)).length;
  const jobRow = (id, state) => {
    const j = byJob[id] || { id, name: id, state };
    const jl = jobLook({ ...j, state: state || j.state, judgment_pending: false }, lang);
    return <JumpRow key={id} glyph={jl.glyph} glyphColor={jl.lbl} name={j.name} tail={jl.label} onClick={() => onSelect && onSelect(`job:${id}`)} />;
  };
  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-xs)" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-xs)",
          fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-caption)", color: lk.lbl }}>
          <span aria-hidden="true">{lk.glyph}</span>{lk.label}
        </span>
        <Tag>{wr("workflow.job_detail.kind_tag", lang)}</Tag>
      </div>
      {job.judgment_pending && <span style={bodyStyle}>{wr("workflow.job_detail.judgment_pending_notice", lang)}</span>}
      <DrawerRows>
        <DetailRow k={wr("workflow.job_detail.start_condition", lang)} v={wr(`workflow.job_detail.when.${job.when || "all_succeeded"}`, lang)} />
        <DetailRow k={wr("workflow.job_detail.tasks", lang)} v={wr("workflow.job_detail.tasks_value", lang, final, tasks.length)} mono />
        <DetailRow k={wr("workflow.job_detail.job_id", lang)} v={job.id} mono />
      </DrawerRows>
      {job.state === "not_started" && job.blocking && (
        <Group>
          <span style={capStyle}>{wr("workflow.job_detail.why_not_started", lang)}</span>
          <span style={bodyStyle}>{wr("workflow.job_detail.not_started_body", lang)}</span>
          {job.blocking.map((b) => jobRow(b.job, b.state))}
        </Group>
      )}
      {job.state === "active" && job.waiting_on && job.waiting_on.length > 0 && (
        <Group>
          <span style={capStyle}>{wr("workflow.job_detail.why_active", lang)}</span>
          <span style={bodyStyle}>{wr("workflow.job_detail.why_active_body", lang)}</span>
          {job.waiting_on.map((t) => {
            const n = workflow.nodes.find((x) => x.id === t.task) || { id: t.task, name: t.task, status: t.state };
            return <JumpRow key={t.task} glyph={WORKFLOW_STATUS[t.state].glyph} glyphColor={sLabel(t.state)} name={n.name} tail={WORKFLOW_STATUS[t.state].label} onClick={() => onSelect && onSelect(t.task)} />;
          })}
        </Group>
      )}
      <Group>
        <span style={capStyle}>{wr("workflow.job_detail.needs", lang)}{job.needs && job.needs.length ? ` · ${job.needs.length}` : ""}</span>
        {job.needs && job.needs.length
          ? job.needs.map((id) => jobRow(id))
          : <span style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-placeholder)" }}>{wr("workflow.job_detail.needs_none", lang)}</span>}
      </Group>
    </>
  );
}

// The budget wait of a Ready task (2026-12-10): caption "Reason for waiting", one sentence per reason, and for
// protected_for the request the share is held for. A task of this workflow is a wrapping JumpRow to that task (name over
// its id, both read whole), as Depends on;
// any other request (a task elsewhere, a reservation from outside) is its id, mono, never cut.
function BudgetWhy({ workflow, node, lang = "en", onSelect }) {
  const b = node.budget;
  const reasons = budgetReasons(node);
  const share = reasons.includes("protected_for") && b.held_for;
  const held = share ? workflow.nodes.find((n) => n.id === b.held_for) : null;
  return (
    <Group>
      <span style={capStyle}>{bc("workflow.budget.why_caption", lang)}</span>
      {reasons.map((r) => <span key={r} style={bodyStyle}>{bc(`workflow.budget.why.${r}`, lang)}</span>)}
      {share && (
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", minWidth: 0, marginTop: "var(--tasty-space-xs)" }}>
          <span style={capStyle}>{bc("workflow.budget.held_for", lang)}</span>
          {held ? (
            <JumpRow wrap glyph={nodeLook(held, lang).glyph} glyphColor={nodeLook(held, lang).lbl} name={held.name}
              tail={held.id} onClick={() => onSelect && onSelect(held.id)} />
          ) : (
            <span data-budget-held-for={b.held_for} style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)",
              color: "var(--tasty-text-secondary)", wordBreak: "break-all" }}>{b.held_for}</span>
          )}
        </div>
      )}
    </Group>
  );
}

function WorkflowDetail({ workflow, id, onClose, onSelect, onOpenSession, onSent, frame = "drawer", cover = false, lang = "en" }) {
  if (id && id.startsWith("job:") && workflow.jobs) {
    const job = workflow.jobs.find((j) => `job:${j.id}` === id);
    if (!job) return null;
    const jbody = <JobDetailBody workflow={workflow} job={job} lang={lang} onSelect={onSelect} />;
    if (frame === "panel") {
      return (
        <div style={{ position: "relative", flex: "none", width: "var(--tasty-graph-drawer-width)", alignSelf: "stretch", overflow: "hidden" }}>
          <GraphDrawer title={job.name} onClose={onClose}>{jbody}</GraphDrawer>
        </div>
      );
    }
    return <GraphDrawer title={job.name} onClose={onClose} cover={cover}>{jbody}</GraphDrawer>;
  }
  const raw = workflow.nodes.find((n) => n.id === id);
  if (!raw) return null;
  const job = workflow.jobs && raw.job ? workflow.jobs.find((j) => j.id === raw.job) : null;
  const node = job ? { ...raw, jobName: job.name, jobState: job.state } : raw;
  const st = nodeLook(node, lang);
  const kind = WORKFLOW_KIND[node.kind] || WORKFLOW_KIND.run;
  const providerWait = phaseOf(node) === "awaiting_input" && (!node.wait || node.wait.source === "provider");
  const deps = (node.deps || []).map(([from, rel]) => rel === "from_job"
    ? { rel, job: workflow.jobs && workflow.jobs.find((j) => j.id === from) }
    : { rel, node: workflow.nodes.find((n) => n.id === from) }).filter((d) => d.node || d.job);
  const kindLabel = node.kind === "human_input" ? wr("workflow.kind.human_input", lang) : kind.label;
  const body = (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-xs)" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-xs)",
          fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-caption)", color: st.lbl }}>
          <span aria-hidden="true">{st.glyph}</span>{st.label}
        </span>
        <Tag>{kindLabel}</Tag>
      </div>
      {/* 2026-12-10 — a saved task of a job that has not opened, and a task skipped because its job did not start */}
      {node.status === "waiting" && node.jobState === "pending" && <span style={bodyStyle}>{wr("workflow.detail.job_pending_note", lang, node.jobName)}</span>}
      {node.status === "skipped" && node.skip === "job_not_started" && <span style={bodyStyle}>{wr("workflow.detail.job_not_started_note", lang, node.jobName || node.job)}</span>}
      {providerWait ? (
        <AwaitBox>
          <AwaitText>{wr("workflow.detail.awaiting_notice", lang, node.provider, node.wait?.since || node.since)}</AwaitText>
          <AwaitText><b>{wr("workflow.input.answer_in_session", lang)}</b></AwaitText>
          <span style={{ display: "flex" }}><Button size="sm" variant="secondary" onClick={() => onOpenSession?.(node)}>
            {wr("workflow.detail.open_session", lang)}
          </Button></span>
        </AwaitBox>
      ) : (node.status === "running" || node.wait?.answer) && (
        <InputWaitBlock key={node.id} node={node} lang={lang} onOpenSession={onOpenSession} onSent={onSent} />
      )}
      {/* 2026-12-10 — a wait that closed without an answer: why, under the failed or cancelled state */}
      {node.waitClosed && (
        <Group>
          <span style={capStyle}>{wr("workflow.detail.wait_closed", lang)}</span>
          <span style={bodyStyle}>{wr(`workflow.input.closed.${node.waitClosed}`, lang)}</span>
        </Group>
      )}
      {/* 2026-12-10 — a Ready task the budget gate deferred: the reason, as the other why-sections (caption + sentence) */}
      {budgetWaiting(node) && <BudgetWhy workflow={workflow} node={node} lang={lang} onSelect={onSelect} />}
      {node.status === "unknown" && node.reason && (
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", minWidth: 0 }}>
          <span style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>Why unknown</span>
          <span style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-secondary)", wordBreak: "break-word" }}>{node.reason}</span>
          <span style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>Retry or cancel it to let the graph continue.</span>
        </div>
      )}
      <DrawerRows>
        {job && <DetailRow k={wr("workflow.detail.job", lang)} v={job.name} />}
        <DetailRow k="Started" v={node.started || "—"} mono />
        <DetailRow k="Waiting" v={node.waited || "—"} mono />
        <DetailRow k="Execution" v={node.executed || "—"} mono />
        <DetailRow k="Exit code" v={node.exit == null ? "—" : String(node.exit)} mono />
        <DetailRow k="Task id" v={node.id} mono />
      </DrawerRows>
      {node.kind !== "human_input" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", minWidth: 0 }}>
          <span style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>Command</span>
          <code style={{ display: "block", boxSizing: "border-box", padding: "var(--tasty-space-sm)", borderRadius: "var(--tasty-radius-sm)",
            border: "var(--tasty-border-width) solid var(--tasty-border-default)", background: "var(--tasty-workflow-detail-log-bg)",
            fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-secondary)",
            wordBreak: "break-all" }}>{node.cmd}</code>
        </div>
      )}
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
        <span style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>
          Depends on{deps.length ? ` · ${deps.length}` : ""}
        </span>
        {deps.length === 0 ? (
          <span style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-placeholder)" }}>root task — no dependencies</span>
        ) : deps.map((d) => d.job ? (
          <JumpRow key={`job:${d.job.id}`} glyph={jobLook(d.job, lang).glyph} glyphColor={jobLook(d.job, lang).lbl} name={d.job.name}
            tail={wr("workflow.rel.from_job", lang)} onClick={() => onSelect && onSelect(`job:${d.job.id}`)} />
        ) : (
          <JumpRow key={d.node.id} glyph={WORKFLOW_STATUS[d.node.status].glyph} glyphColor={sLabel(d.node.status)} name={d.node.name}
            tail={WORKFLOW_REL[d.rel].label} onClick={() => onSelect && onSelect(d.node.id)} />
        ))}
      </div>
      {node.err && <LogBlock label="Error" text={node.err} max="var(--tasty-workflow-detail-log-max-height)" />}
      {node.status !== "waiting" && node.status !== "ready" && node.kind !== "human_input" && (
        <OutputBlock node={node} lang={lang} />
      )}
    </>
  );
  // frame "panel": the body alone in a fixed-width column, for specimens that compare bodies side by side.
  if (frame === "panel") {
    return (
      <div style={{ position: "relative", flex: "none", width: "var(--tasty-graph-drawer-width)", alignSelf: "stretch", overflow: "hidden" }}>
        <GraphDrawer title={node.name} onClose={onClose}>{body}</GraphDrawer>
      </div>
    );
  }
  return <GraphDrawer title={node.name} onClose={onClose} cover={cover}>{body}</GraphDrawer>;
}

// 2026-10-07 — header count = the list row's counter: "{done}/{total} done" + the same skip suffix.
// 2026-12-10 — a run counts its jobs: "{done} / {total} jobs done" + " · {n} not started" when n > 0, then " · " and the
// run's own state value (open, closed), as given. The state is never worked out from the counts.
const DONE_STATUS = new Set(["succeeded", "failed", "cancelled", "skipped"]);
const JOB_FINAL = new Set(["succeeded", "failed", "cancelled", "not_started"]);
// " · open" / " · closed" from the run's state value; nothing when the workflow has none
const runStateText = (workflow, lang) => (workflow.state ? ` \u00b7 ${wr(`workflow.run_state.${workflow.state}`, lang)}` : "");
function workflowHeaderCount(workflow, lang = "en") {
  if (workflow.jobs) {
    const done = workflow.jobs.filter((j) => JOB_FINAL.has(j.state)).length;
    const ns = workflow.jobs.filter((j) => j.state === "not_started").length;
    return wr("workflow.header.job_progress", lang, done, workflow.jobs.length) + (ns ? ` · ${wr("workflow.count.not_started", lang, ns)}` : "") + runStateText(workflow, lang);
  }
  const done = workflow.nodes.filter((n) => DONE_STATUS.has(n.status)).length;
  const skipped = workflow.nodes.filter((n) => n.status === "skipped").length;
  const notSelected = workflow.nodes.filter((n) => n.status === "skipped" && n.skip === "branch_not_selected").length;
  return `${done} / ${workflow.nodes.length} done${workflowSkipText({ skipped, notSelected })}`;
}

// Each gallery host keeps its own replies across drawer changes and trips back to the list.
function useWorkflowAnswers() {
  const [answers, setAnswers] = React.useState(() => new Map());
  const record = React.useCallback((wait, answer) => setAnswers((old) => new Map(old).set(wait, answer)), []);
  function withAnswers(workflow) {
    if (!workflow || !answers.size) return workflow;
    return { ...workflow, nodes: workflow.nodes.map((node) => {
      const answer = answers.get(node.wait);
      return answer ? { ...node, status: node.wait.source === "node" ? "succeeded" : node.status,
        wait: { ...node.wait, answer } } : node;
    }) };
  }
  return { answers, record, withAnswers };
}

// ── Full-tab surface ────────────────────────────────────────────────
function WorkflowSurface({ workflows = [WORKFLOW_BUILD], onOpenSession, initialId, initialSelected = null, narrow: forceNarrow, focused, style, lang = "en" }) {
  // A tab surface passes focused, and the canvas takes the bed. A workspace popup does not, and keeps the canvas tone.
  const bed = focused === undefined ? "var(--tasty-workflow-canvas-bg)" : focused ? "var(--tasty-surface-bed-focused)" : "var(--tasty-surface-bed-unfocused)";
  const [workflowId, setWorkflowId] = React.useState(initialId || workflows[0]?.id);
  const [dir, setDir] = React.useState("td");
  const [z, setZ] = React.useState(1); // detail-view zoom — lives in the back bar (S2)
  const [sel, setSel] = React.useState(initialSelected);
  const [narrowAuto, setNarrowAuto] = React.useState(false);
  const box = React.useRef(null);
  const { record, withAnswers } = useWorkflowAnswers();
  const workflow = withAnswers(workflows.find((d) => d.id === workflowId) || workflows[0]);
  const narrow = forceNarrow != null ? forceNarrow : narrowAuto;

  React.useLayoutEffect(() => {
    if (forceNarrow != null) return;
    const el = box.current;
    if (!el) return;
    const isNarrow = el.getBoundingClientRect().width < 640;
    if (isNarrow !== narrowAuto) setNarrowAuto(isNarrow);
  });

  React.useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") setSel(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (workflows.length === 0) {
    return (
      <div style={{ display: "flex", flexDirection: "column", height: "100%", background: bed, ...style }}>
        <WorkflowEmpty variant="surface" />
      </div>
    );
  }

  const header = (
    <div style={{ flex: "none", display: "flex", flexWrap: narrow ? "wrap" : "nowrap", alignItems: "center",
      rowGap: "var(--tasty-space-xs)", columnGap: "var(--tasty-space-sm)", padding: "var(--tasty-space-sm) var(--tasty-space-md)",
      background: "var(--tasty-bg-sidebar)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
      <span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-text-muted)" }}><Icon name="gitTree" /></span>
      <span style={{ flex: narrow ? "1 0 auto" : "none", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
        fontFamily: "var(--tasty-font-ui)", fontSize: "var(--tasty-font-size-body)", fontWeight: "var(--tasty-font-weight-semibold)",
        color: "var(--tasty-text-primary)" }}>{workflow.name}</span>
      <span style={{ flex: "none", fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-caption)",
        color: "var(--tasty-workflow-header-count-fg)" }}>{workflowHeaderCount(workflow, lang)}</span>
      {narrow && <span style={{ flexBasis: "100%", height: 0 }} />}
      <span style={{ flex: narrow ? "1 1 auto" : "none", minWidth: 0, width: narrow ? "auto" : "var(--tasty-field-width-lg)", display: "flex" }}>
        <Select block value={workflowId} onChange={(e) => { setWorkflowId(e.target.value); setSel(null); }}
          options={workflows.map((d) => ({ value: d.id, label: `${d.workspace} / ${d.name}` }))} />
      </span>
      <RunnerBadge runner={workflow.runner} hint={!narrow} />
      <div style={{ flex: 1 }} />
      <IconButton aria-label="Refresh" title="Refresh"><Icon name="refresh" /></IconButton>
    </div>
  );

  return (
    <div ref={box} style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0, overflow: "hidden",
      background: "var(--tasty-bg-panel)", ...style }}>
      {header}
      <div style={{ flex: 1, minHeight: 0, display: "flex" }}>
        <WorkflowCanvas workflow={workflow} dir={dir} onDirChange={setDir} selected={sel} onSelect={setSel} style={{ backgroundColor: bed }} lang={lang}
          drawer={sel ? (cover) => <WorkflowDetail workflow={workflow} id={sel} cover={cover} onOpenSession={onOpenSession} onSent={record} onClose={() => setSel(null)} onSelect={setSel} lang={lang} /> : null} />
      </div>
    </div>
  );
}

// ── workflow list row (popup) ────────────────────────────────────────────
// A ListCtrl row + the one new part: a trailing summary of needs input, rollup and a mono done/total counter.
// 2026-12-28: no kind Tag. A run counts jobs: "{done}/{total} jobs" + " · {n} not started" when n > 0. The needs-input
// count counts open waits of every source.
// The name keeps workflow-row-name-min-width (120). When the row is too narrow for that, whole parts of the summary drop,
// in this order, and none is ellipsized (WorkflowRowSummary, level = how many are gone):
//   1 the counter's tail (not started, open / closed, skipped) → 2 the counter → 3 the rollup's word → 4 the needs-input word
// The rollup glyph, "! n" and the chevron stay. The summary's tooltip always has the full text.
// "· {n} skipped ({k} not selected)" — only when n > 0; the parenthesis only when k > 0.
function workflowSkipText(e) {
  if (!e.skipped) return "";
  return ` \u00b7 ${e.skipped} skipped${e.notSelected ? ` (${e.notSelected} not selected)` : ""}`;
}
const ROW_SUMMARY_LAST = 4;   // every part that may drop is gone
// level: forces a level, for a specimen. Without it the summary measures itself: it starts whole and drops one part at a
// time until it fits, again on every change of the row's width. One step past the last level, where the kept parts and
// the name's floor do not fit together, it lets the name go below the floor (data-text-floor, see ListCtrl).
function WorkflowRowSummary({ entry: e, lang = "en", level: forced }) {
  const box = React.useRef(null);
  const [auto, setAuto] = React.useState({ level: 0, pass: 0 });
  const level = forced != null ? forced : auto.level;
  React.useLayoutEffect(() => {
    const el = box.current;
    if (forced != null || !el || auto.level > ROW_SUMMARY_LAST) return;
    if (el.scrollWidth > el.clientWidth) setAuto((v) => ({ ...v, level: v.level + 1 }));
  }, [forced, auto]);
  React.useEffect(() => {
    // the row, not the summary: the summary's own width changes with the level
    const row = box.current && box.current.closest(".tasty-listctrl__row");
    if (forced != null || !row) return undefined;
    let live = true, width = row.clientWidth;
    const again = () => { if (live) setAuto((v) => ({ level: 0, pass: v.pass + 1 })); };
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => {
      if (row.clientWidth !== width) { width = row.clientWidth; again(); }
    }) : null;
    if (ro) ro.observe(row);
    if (document.fonts && document.fonts.status !== "loaded") document.fonts.ready.then(again);
    return () => { live = false; if (ro) ro.disconnect(); };
  }, [forced]);

  const { needs, rollup, count, tail } = rowSummaryText(e, lang);
  const part = { flex: "none", display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-xs)",
    fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-caption)" };
  return (
    <span ref={box} title={rowSummaryTitle(e, lang)} data-level={level} data-text-floor={level > ROW_SUMMARY_LAST ? "off" : undefined}
      style={{ display: "inline-flex", flex: "0 1 auto", minWidth: 0, overflow: "hidden", whiteSpace: "nowrap", alignItems: "center",
        gap: "var(--tasty-workflow-row-summary-gap)" }}>
      {/* 2026-10-07 — a running workflow stopped on a person says so at workflow level; rollup stays "running" */}
      {needs && (
        <span style={{ ...part, color: "var(--tasty-workflow-phase-awaiting-label)" }}>
          <span aria-hidden="true">!</span>{level < 4 ? needs : e.awaiting}
        </span>
      )}
      <span style={{ ...part, color: sLabel(e.rollup) }}>
        <span aria-hidden="true">{WORKFLOW_STATUS[e.rollup].glyph}</span>{level < 3 && rollup}
      </span>
      {level < 2 && (
        <span style={{ flex: "none", fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-workflow-row-count-font-size)",
          color: "var(--tasty-workflow-row-count-fg)" }}>{count}{level < 1 && tail}</span>
      )}
    </span>
  );
}
// The summary's words: needs input ("" when none), rollup, the counter and the counter's tail.
function rowSummaryText(e, lang) {
  return {
    needs: e.awaiting > 0 ? wrCount("workflow_list.awaiting", lang, e.awaiting, e.awaiting) : "",
    rollup: WORKFLOW_STATUS[e.rollup].label,
    count: e.jobs ? wr("workflow_list.job_count", lang, e.jobs.done, e.jobs.total) : `${e.done}/${e.total}`,
    tail: e.jobs
      ? (e.jobs.notStarted ? ` \u00b7 ${wr("workflow.count.not_started", lang, e.jobs.notStarted)}` : "") + runStateText(e.workflow, lang)
      : workflowSkipText(e),
  };
}
function rowSummaryTitle(e, lang) {
  const { needs, rollup, count, tail } = rowSummaryText(e, lang);
  return [needs, rollup, count + tail].filter(Boolean).join(" \u00b7 ");
}
function workflowRowItems(entries, lang = "en", level) {
  return entries.map((e) => ({
    id: e.workflow.id,
    icon: <Icon name="gitTree" size="var(--tasty-icon-size-sm)" />,
    label: e.workflow.name,
    description: `${e.timing ? `${e.timing} · ` : ""}${e.workflow.workspace} \u00b7 ${e.workflow.updated}`,
    // keyed by its text, so new words are measured from the whole summary again
    trailing: <WorkflowRowSummary key={rowSummaryTitle(e, lang)} entry={e} lang={lang} level={level} />,
  }));
}
// The workflow list: the rows above in a ListCtrl whose names keep their floor.
function WorkflowList({ entries, lang = "en", level, onSelect }) {
  return <ListCtrl textMinWidth="var(--tasty-workflow-row-name-min-width)" items={workflowRowItems(entries, lang, level)} onSelect={onSelect} />;
}

// Keep the API order. Only the text filter reaches questions.
function workflowQuestionItems(questions, query = "", lang = "en") {
  const needle = query.trim().toLowerCase();
  return questions.flatMap(({ workflow, node }) => {
    if (!workflow || !node || (node.wait && waitFinished(node.wait))) return [];
    const w = node.wait;
    const provider = !w || w.source === "provider";
    const label = provider ? wr("workflow.detail.awaiting_notice", lang, node.provider, node.since || w?.since)
      : w.prompt.split("\n")[0];
    const description = wr("workflow_list.question_meta", lang, node.name, workflow.name, w?.since || node.since);
    const role = !provider && agentOwner(w) ? wr("workflow_list.question_role", lang, w.owner.role) : null;
    const session = provider && wr("workflow.input.answer_in_session", lang);
    if (needle && ![w?.prompt, label, node.name, workflow.name, workflow.workspace, role, session].filter(Boolean).join(" ").toLowerCase().includes(needle)) return [];
    return [{
      id: `${workflow.id}/${node.id}`, workflowId: workflow.id, taskId: node.id, label, description,
      trailing: <span style={{ ...capStyle, display: "flex", flexDirection: "column", alignItems: "flex-end", minWidth: 0, overflowWrap: "anywhere" }}>
        {role && <Tag style={{ maxWidth: "100%" }}><span title={role} style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{role}</span></Tag>}
        {session}
        {w?.deadline_passed ? <span style={{ color: "var(--tasty-workflow-phase-awaiting-label)" }}>{wr("workflow.phase.deadline_passed", lang)}</span>
          : w?.deadline && wr("workflow.input.time_left", lang, w.left)}
      </span>,
    }];
  });
}

function WorkflowQuestions({ items, lang = "en", initialCollapsed = false, onSelect }) {
  const [collapsed, setCollapsed] = React.useState(initialCollapsed);
  if (!items.length) return null;
  return (
    <div style={{ flex: "none", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
      <Button variant="ghost" block aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}
        leadingIcon={<Icon name={collapsed ? "chevronRight" : "chevronDown"} size="var(--tasty-icon-size-sm)" />}
        style={{ justifyContent: "flex-start" }}>
        {wr("workflow_list.questions_count", lang, items.length)}
      </Button>
      {!collapsed && <ListCtrl items={items} aria-label={wr("workflow_list.questions", lang)} textMinWidth="var(--tasty-workflow-row-name-min-width)"
        onSelect={(_, item) => onSelect?.(item.workflowId, item.taskId)} />}
    </div>
  );
}

// ── Workspace popup ─────────────────────────────────────────────────
function WorkflowWindow({ onClose, onOpenSession, entries = WORKFLOW_LIST, questions = WORKFLOW_QUESTIONS,
  initialCollapsed = false, initialOpen = null, initialSelected = null, lang = "en" }) {
  const { answers, record, withAnswers } = useWorkflowAnswers();
  const [q, setQ] = React.useState("");
  const [attention, setAttention] = React.useState(false);
  const [status, setStatus] = React.useState("all");
  const [openId, setOpenId] = React.useState(initialOpen);
  const [sel, setSel] = React.useState(initialSelected);
  const [dir, setDir] = React.useState("td");
  const [z, setZ] = React.useState(1); // detail-view zoom — lives in the back bar (S2)

  const updated = entries.map((entry) => {
    if (!entry.awaiting || !answers.size) return entry;
    const replied = entry.workflow.nodes.filter((n) => answers.has(n.wait)).length;
    return { ...entry, awaiting: entry.awaiting - replied };
  });
  const listed = new Set(entries.map((e) => e.workflow.id));
  const items = workflowQuestionItems(questions.filter(({ workflow, node }) =>
    listed.has(workflow?.id) && !answers.has(node.wait)), q, lang);
  const rows = updated.filter((e) => {
    if (attention && !e.awaiting && !e.attention && !["failed", "partially_failed"].includes(e.rollup)) return false;
    if (status !== "all" && e.rollup !== status) return false;
    const needle = q.trim().toLowerCase();
    return !needle || `${e.workflow.name} ${e.workflow.workspace}`.toLowerCase().includes(needle);
  });
  const open = withAnswers(entries.find((e) => e.workflow.id === openId)?.workflow);

  return (
    <Scrim onClose={onClose}>
      <div style={{ containerType: "inline-size", width: "var(--tasty-workflow-popup-width)", height: "var(--tasty-workflow-popup-height)", display: "flex",
        flexDirection: "column", overflow: "hidden", background: "var(--tasty-bg-panel)", borderRadius: "var(--tasty-radius)",
        border: "var(--tasty-border-width) solid var(--tasty-border-frame)", boxShadow: "var(--tasty-shadow-modal)" }}>
        {/* titlebar — draggable strip; the popup is movable + resizable */}
        <div style={{ flex: "none", display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", cursor: "move",
          height: "var(--tasty-modhint-header-height)", padding: "0 var(--tasty-space-sm) 0 var(--tasty-space-md)",
          background: "var(--tasty-bg-sidebar)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
          <span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-text-muted)" }}>
            <Icon name="gitTree" size="var(--tasty-icon-size-sm)" />
          </span>
          <span style={{ flex: 1, minWidth: 0, fontFamily: "var(--tasty-font-ui)", fontSize: "var(--tasty-font-size-body)",
            fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)" }}>Workflows</span>
          <IconButton size="sm" aria-label="Close" title="Close" onClick={onClose}><Icon name="close" /></IconButton>
        </div>

        <DrillDown view={open ? "detail" : "list"} title={open ? open.name : ""}
          onBack={() => { setOpenId(null); setSel(null); }}
          /* S2 — the detail view has NO second header. The back bar IS the
             detail's chrome: its actions slot carries the zoom cluster (compact,
             beside the graph it scales) and the runner badge (it describes the
             run this node belongs to). The workflow selector is deliberately absent —
             the back-bar title already names the workflow, and switching workflows under
             an open node detail has no meaning. */
          actions={open ? (
            <span style={{ display: "inline-flex", flexWrap: "wrap", justifyContent: "flex-end", alignItems: "center",
              gap: "var(--tasty-space-sm)", maxWidth: "calc(100cqi - var(--tasty-workflow-row-name-min-width))" }}>
              <ZoomCluster z={z} onZoom={(d) => setZ((v) => Math.min(2, Math.max(0.5, +(v + d * 0.1).toFixed(2))))}
                onFit={() => setZ(1)} dir={dir} onDir={setDir} compact />
              <RunnerBadge runner={open.runner} hint={false} />
            </span>
          ) : null}
          detail={open ? (
            <div style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
              <div style={{ flex: 1, minHeight: 0, display: "flex" }}>
                <WorkflowCanvas workflow={open} dir={dir} onDirChange={setDir} selected={sel} onSelect={setSel} minimap={false} lang={lang}
                  drawer={sel ? (cover) => <WorkflowDetail workflow={open} id={sel} cover={cover} onOpenSession={onOpenSession} onSent={record} onClose={() => setSel(null)} onSelect={setSel} lang={lang} /> : null} />
              </div>
            </div>
          ) : null}>
          <div style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
            <div style={{ flex: "none", display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)",
              padding: "var(--tasty-space-sm) var(--tasty-space-md)",
              borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
              <span style={{ flex: 1, minWidth: 0, display: "flex" }}>
                <Input block icon={<Icon name="search" />} placeholder="Filter workflows…" value={q} onChange={(e) => setQ(e.target.value)} />
              </span>
              <span style={{ flex: "none", width: "var(--tasty-field-width-md)", display: "flex" }}>
                <Select block value={status} onChange={(e) => setStatus(e.target.value)}
                  options={[{ value: "all", label: "Any status" }, ...WORKFLOW_ROLLUP_ORDER.map((s) => ({ value: s, label: WORKFLOW_STATUS[s].label }))]} />
              </span>
            </div>
            <div style={{ flex: "none", display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)",
              padding: "var(--tasty-space-xs) var(--tasty-space-md)",
              borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
              <Checkbox checked={attention} onChange={(e) => setAttention(e.target.checked)} label={wr("workflow_list.attention", lang)} />
            </div>
            <div className="tasty-scroll" style={{ flex: 1, minHeight: 0, overflow: "auto", display: "flex", flexDirection: "column" }}>
              <WorkflowQuestions items={items} lang={lang} initialCollapsed={initialCollapsed}
                onSelect={(workflowId, taskId) => { setOpenId(workflowId); setSel(taskId); }} />
              {rows.length === 0 && !items.length
                ? <WorkflowEmpty variant="search" query={q} />
                : rows.length > 0 && <WorkflowList entries={rows} lang={lang} onSelect={(id) => { setOpenId(id); setSel(null); }} />}
            </div>
            <div style={{ flex: "none", display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)",
              padding: "var(--tasty-space-sm) var(--tasty-space-md)",
              borderTop: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
              <span style={{ flex: 1, fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-caption)",
                color: "var(--tasty-text-muted)" }}>{rows.length} of {entries.length} workflows</span>
              <Button variant="secondary" onClick={onClose}>Close</Button>
            </div>
          </div>
        </DrillDown>
      </div>
    </Scrim>
  );
}

export { WaitChoices, WaitAnswerForm, WaitAnswerResult, WaitOwnerLine, WorkflowQuestions, workflowQuestionItems };
export { WorkflowCanvas, WorkflowDetail, WorkflowSurface, WorkflowWindow, WorkflowList, lodOf, InputWaitBlock, JobDetailBody, workflowHeaderCount, BudgetWhy, OutputBlock, OutputCut, dropSize };
