import React from "react";
import { PageStates } from "../parts/specimen.jsx";
import { STATES } from "./states.jsx";
import { Kbd } from "../../components/index.js";
import { WORKFLOW_STATUS, WORKFLOW_STATUS_ORDER, WORKFLOW_KIND, WORKFLOW_REL, sTok, WorkflowNode, RunnerBadge, ZoomCluster, Minimap, CycleBanner, WorkflowEmpty, WorkflowCanvas, WorkflowDetail, WorkflowSurface, WorkflowWindow, WorkflowList, WorkflowQuestions, workflowQuestionItems, WORKFLOW_QUESTIONS, workflowLayout, elbow, WORKFLOW_BUILD, WORKFLOW_INDEX, WORKFLOW_CYCLE, WORKFLOW_DENSE, WORKFLOW_LIST, WORKFLOW_PARTIAL, WORKFLOW_CANCELLED, WORKFLOW_RUN, WORKFLOW_ROLLUP_ORDER, workflowRollup, nodeTitle } from "../../ui_kits/terminal/workflow.js";
import { Section, Spec, Stage, Meta, Note, Do, Dont, Views, View } from "../parts/specimen.jsx";
import { ThemePair } from "../parts/theme-frame.jsx";
import { focusViews } from "../parts/surface-focus-views.jsx";
import { GraphSharedSection, Frame } from "./graph-shared.jsx";
import { ChildGraphSection } from "./child-graph.jsx";
import { RunJobsSection, InputWaitSection, CopyTable } from "./run-jobs.jsx";
import { BudgetWaitSection } from "./budget-wait.jsx";
import { OutputCutSection } from "./output-cut.jsx";

// Tasty Gallery — Surfaces · Workflows
// Specimens for the Workflows surface + workspace popup
// Parts live in ui_kits/terminal/overlays/
// workflow_view.jsx + workflow_surfaces.jsx; this page only catalogues them.





const NAV = [
  { id: "canvas", label: "Graph canvas" },
  { id: "node", label: "Node card · 8 states" },
  { id: "phase", label: "Running phase · unknown reason" },
  { id: "edges", label: "Edges · 6 relations" },
  { id: "routes", label: "Transitions · not selected" },
  { id: "chrome", label: "Canvas chrome" },
  { id: "runner", label: "Runner badge" },
  { id: "rows", label: "Workflow list row" },
  { id: "detail", label: "Node detail · drawer" },
  { id: "output-cut", label: "Node detail · dropped output" },
  { id: "states", label: "Empty · cycle" },
  { id: "surfaces", label: "Surface · popup" },
  { id: "jobs", label: "Runs · jobs" },
  { id: "input", label: "Input waits · three sources" },
  { id: "budget", label: "Budget wait" },
  { id: "graph", label: "Graph view · shared" },
  { id: "child", label: "Child graph" },
];

// A node card outside the canvas: the card is absolutely positioned inside the
// graph layer, so specimens give it a 168 × 48 relative box. hover holds the hover look, out of Tab order.
function NodeBox({ node, lod = "full", selected = false, dimmed = false, hover, caption }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ position: "relative", width: 168, height: 48 }}>
        <WorkflowNode node={node} lod={lod} selected={selected} dimmed={dimmed} hover={hover} focusable={!hover} />
      </div>
      {caption && <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: 10, color: "var(--tasty-text-muted)" }}>{caption}</span>}
    </div>
  );
}

const mk = (over) => ({ id: "spec", name: "build:linux-x86_64", kind: "run", status: "running", dur: "12s", cmd: "cargo build", ...over });

// The list row at widths where each part of its summary has dropped. The labels name what the release #42 row has lost.
const NARROW_ENTRIES = WORKFLOW_LIST.filter((e) => e.workflow === WORKFLOW_RUN || e.workflow === WORKFLOW_CANCELLED);
const NARROW_ROWS = [
  [560, "560 — whole"],
  [440, "440 — without the counter's tail"],
  [360, "360 — and without the counter"],
  [320, "320 — and without the rollup's word"],
  [240, "240 — and without the needs-input word"],
];

// Every state's card with the hover look held, on the canvas bed.
const HoverNodes = () => (
  <div style={{ display: "flex", flexWrap: "wrap", gap: 16, padding: 12, background: "var(--tasty-workflow-canvas-bg)" }}>
    {WORKFLOW_STATUS_ORDER.map((s) => (
      <NodeBox key={s} hover node={mk({ status: s, name: `task:${s}`, dur: s === "waiting" || s === "ready" ? null : "12s" })}
        dimmed={s === "skipped" || s === "cancelled"} caption={s} />
    ))}
    <NodeBox hover node={mk({ kind: "agent", phase: "awaiting_input", name: "task:awaiting_input" })} caption="running · awaiting_input" />
  </div>
);

function EdgeSpecimen({ rel }) {
  const meta = WORKFLOW_REL[rel];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, alignItems: "center" }}>
      <svg width="120" height="56" viewBox="0 0 120 56" aria-hidden="true">
        <path d={elbow({ x: 12, y: 8 }, { x: 108, y: 48 }, true, 4)} fill="none" stroke={meta.color} strokeWidth="1" style={meta.dash ? { strokeDasharray: meta.dash } : undefined} />
        <polygon points="104,41 112,41 108,48" fill={meta.color} />
      </svg>
      <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: 11, color: "var(--tasty-text-muted)" }}>{rel}</span>
      <span style={{ fontSize: 11, color: "var(--tasty-text-muted)" }}>{meta.label}</span>
    </div>
  );
}

// The back bar's actions (zoom cluster and runner badge) are what the detail view specimen is about. They sit at
// the right of a 560 window, so in a narrower stage the stage opens scrolled to them: when they run past the
// stage's visible right edge, the stage scrolls by that much plus its own padding, on first paint and whenever the
// stage changes width. A stage that holds them whole does not move.
function RevealBackBarActions({ children }) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const box = ref.current;
    const stage = box && box.closest(".stage");
    if (!stage) return undefined;
    const actions = () => {
      let best = null;
      for (const el of box.querySelectorAll("span, div")) {
        if (!el.querySelector("button") || !/Runner/.test(el.textContent)) continue;
        const r = el.getBoundingClientRect();
        if (!best || r.width * r.height < best.r.width * best.r.height) best = { el, r };
      }
      return best && best.el;
    };
    const reveal = () => {
      const el = actions();
      if (!el) return;
      const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
      const right = s.left + stage.clientLeft + stage.clientWidth;
      const pad = parseFloat(getComputedStyle(stage).paddingRight) || 0;
      if (r.right > right) stage.scrollLeft += r.right - right + pad;
    };
    reveal();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(reveal) : null;
    if (ro) ro.observe(stage);
    return () => { if (ro) ro.disconnect(); };
  }, []);
  return <div ref={ref}>{children}</div>;
}

// The scrim centers the 560 window in this box and the box clips it, so the box never gets narrower than the
// window and a 16px margin on each side: in a narrower column the stage scrolls to the window instead of cutting it.
function PopupStage() {
  const [open, setOpen] = React.useState(true);
  return (
    <div style={{ position: "relative", width: "100%", minWidth: "calc(var(--tasty-workflow-popup-width) + 2 * var(--tasty-space-lg))", height: 520, borderRadius: "var(--tasty-radius)", overflow: "hidden",
      border: "var(--tasty-border-width) solid var(--tasty-border-default)", background: "var(--tasty-bg-app)" }}>
      {!open && (
        <button type="button" onClick={() => setOpen(true)}
          style={{ position: "absolute", left: 12, top: 12, height: 28, padding: "0 12px", cursor: "pointer",
            borderRadius: "var(--tasty-radius)", border: "var(--tasty-border-width) solid var(--tasty-border-strong)",
            background: "var(--tasty-surface-raised)", color: "var(--tasty-text-secondary)", fontFamily: "var(--tasty-font-ui)", fontSize: 13 }}>
          Reopen popup
        </button>
      )}
      {open && <WorkflowWindow onClose={() => setOpen(false)} />}
    </div>
  );
}

function Page() {
  const [selected, setSelected] = React.useState("build_linux");
  return (
    <>
      <Section id="canvas" title="Graph canvas">
        <Spec id="task-workflow-canvas-read-only-observation" title="Workflow canvas — read-only observation"
          when={<>The one canvas both surfaces embed. Nodes are laid out <b>top-down by dependency layer</b>, edges are <b>orthogonal</b> with 4px elbows. This is <b>not a node editor</b>: there are no ports, no sockets, no drag-to-move — the only gestures are <b>pan</b> (drag empty canvas or middle-drag), <b>zoom</b> (<Kbd keys="Ctrl" /> + wheel; bare wheel pans, because a terminal app reads bare wheel as scroll), <b>select</b> (click a node), and <Kbd keys="Esc" /> to clear.</>}>
          <Stage style={{ padding: 0, height: 460, display: "block" }}>
            <div style={{ height: 460, display: "flex" }}>
              <WorkflowCanvas workflow={WORKFLOW_BUILD} dir="td" selected={selected} onSelect={setSelected} />
            </div>
          </Stage>
          <Meta
            specs={[["node box", "168 × 48 (fixed at every zoom)"], ["layer gap", "32 along flow · 24 across"], ["zoom", "20% – 150%, 10% steps"], ["fit", "auto on open, capped at 100%"], ["background", "dot grid · 16px"], ["poll", "0.5s — colour only, never re-layout"]]}
            tokens={[{ tok: "--tasty-workflow-canvas-bg", use: "canvas bed", color: "var(--tasty-workflow-canvas-bg)" }, { tok: "--tasty-workflow-canvas-dot", use: "grid mark", color: "var(--tasty-workflow-canvas-dot)" }, { tok: "--tasty-workflow-layer-gap", use: "32 flow depth" }, { tok: "--tasty-workflow-sibling-gap", use: "24 across" }, { tok: "--tasty-workflow-edge-corner-radius", use: "elbow" }]} />
          <Note><b>Position stability</b> is the contract that makes a 0.5s poll survivable: layout is computed from ids + dependency edges only — never from status, duration or counts — so a task turning <code>running → succeeded</code> repaints one card and moves nothing. Layering is longest-path and capped by node count, so a cyclic graph still terminates and still draws.</Note>
          <Dont>Never add a connect handle, a port dot, or a drag-to-move affordance. Anything that looks editable promises an edit the host cannot honour — workflows are built by agents over CLI/IPC.</Dont>
        </Spec>
      </Section>

      <Section id="node" title="Node card · 8 states">
        <Spec id="task-node-every-execution-state" title="Task node — every execution state"
          when={<>One card = one task. Three channels carry state so <b>colour is never alone</b>: the <b>leading 3px bar</b> (position), a <b>mono glyph</b> (◦ ❯ ◑ ✓ ✗ − ⊘ ?), and the <b>spelled label</b>. <code>running</code> is the loudest — accent border + accent wash — and it is <b>static</b>: the 0ms terminal-motion policy holds, so there is no spinner and no pulse on the card.</>}>
          <Stage variant="grid" style={{ display: "flex", flexWrap: "wrap", gap: 16, padding: 20, alignItems: "flex-start" }}>
            {WORKFLOW_STATUS_ORDER.map((s) => (
              <NodeBox key={s} node={mk({ status: s, name: `task:${s}`, dur: s === "waiting" || s === "ready" ? null : "12s" })}
                dimmed={s === "skipped" || s === "cancelled"} caption={s} />
            ))}
          </Stage>
          <Meta
            specs={[["card", "168 × 48 · radius 4"], ["padding", "4 / 8 · row gap 4"], ["status bar", "3px, full height"], ["name", "13 medium, 1 line, ellipsis"], ["meta row", "10 caps · duration mono, right"], ["dimmed", "skipped + cancelled at 0.4"]]}
            tokens={WORKFLOW_STATUS_ORDER.map((s) => ({ tok: `--tasty-workflow-status-${s}`, use: WORKFLOW_STATUS[s].label.toLowerCase(), color: sTok(s) }))} />
          <Note><b>Colour vs. text:</b> the state colour is the <i>recede</i> channel — bar, border, glyph on a chip. The spelled label reads from its own <code>--tasty-workflow-status-&lt;state&gt;-label</code> role: waiting takes <code>--tasty-text-muted</code>, and the two dimmed states take <code>--tasty-text-secondary</code>, which still measures 4.74:1 after the 0.75 card dim.</Note>
          <Note><b>Requesting:</b> a task whose start conditions are met but whose execution has not started yet (the app's requesting state) is drawn as the <b>ready</b> card: same glyph, colour and word. It has no look of its own.</Note>
          <Note><b>Truncation rule (i18n):</b> the task name is a single line with ellipsis at the card edge — never wraps, never shrinks the font; the full name lives in the tooltip and the detail panel. On the meta row the <b>status label yields first</b>: it ellipses before the duration is dropped, so a long German or Japanese state string can't push the timing out of the card.</Note>
        </Spec>

        <Spec id="task-kinds" title="Task kinds"
          when={<>Six task kinds, told apart by the leading glyph: <code>run</code> (shell), <code>custom</code> (IPC call), <code>reduce</code> (result fan-in), <code>wait_barrier</code> (gate), <code>agent</code> (one Claude / Codex turn, 2026-10-07), <code>human_input</code> (waits for a person's answer, no process and no session, 2026-12-10). Claude and Codex share the <code>agent</code> glyph; the provider is a detail-panel field, not a second shape.</>}>
          <Stage variant="grid" style={{ display: "flex", flexWrap: "wrap", gap: 16, padding: 20 }}>
            {Object.keys(WORKFLOW_KIND).map((k) => (
              <NodeBox key={k} node={mk({ kind: k, status: "succeeded", name: `${WORKFLOW_KIND[k].label}:step`, dur: "4s" })} caption={k} />
            ))}
          </Stage>
          <Meta specs={[["glyph", "14px, muted, leading"], ["run", "terminal"], ["custom", "plug"], ["reduce", "layers"], ["wait_barrier", "lock"], ["agent", "agent (new) · stroke = icon-stroke-width like the rest · detail kind label “Agent”"], ["human_input", "keyboard (an existing glyph: a person types the answer) · detail kind label “Human input” (workflow.kind.human_input) · see Input waits"]]}
            tokens={[{ tok: "--tasty-workflow-node-meta-fg", use: "kind glyph", color: "var(--tasty-workflow-node-meta-fg)" }]} />
          <Note>New glyph: <code>icons/agent.svg</code> — a speech bubble carrying the prompt chevron (an agent turn is a conversation that runs commands). <code>terminal</code>, <code>plug</code>, <code>layers</code> and <code>lock</code> carry the other four. A dedicated <code>barrier</code> glyph would read better than <code>lock</code> if one is ever drawn.</Note>
        </Spec>

        <Spec id="level-of-detail-selection-overflow" title="Level of detail · selection · overflow"
          when={<>Zooming out never changes the <b>box</b>, only its <b>content</b>: <b>full</b> (≥70%) name + status + duration · <b>compact</b> (≥40%) glyph + name · <b>block</b> (&lt;40%) status fill only. At 200 nodes the block tier keeps every state readable as colour while the graph shape stays legible.</>}>
          <Stage variant="grid" style={{ display: "flex", flexWrap: "wrap", gap: 16, padding: 20, alignItems: "flex-start" }}>
            <NodeBox node={mk({ status: "running" })} lod="full" caption="full ≥ 70%" />
            <NodeBox node={mk({ status: "running" })} lod="compact" caption="compact ≥ 40%" />
            <NodeBox node={mk({ status: "running" })} lod="block" caption="block < 40%" />
            <NodeBox node={mk({ status: "failed", name: "build:linux-x86_64-with-a-very-long-target-triple" })} caption="overflow → ellipsis" />
            <NodeBox node={mk({ status: "succeeded" })} selected caption="selected (2px ring)" />
          </Stage>
          <Meta specs={[["full", "zoom ≥ 0.7"], ["compact", "0.4 – 0.7"], ["block", "< 0.4"], ["selection", "2px accent outline, 1px offset"], ["hover", "derived overlay-hover on the body · state glyph and label in text-on-active, bar and border keep the hue"]]}
            tokens={[{ tok: "--tasty-workflow-node-selected-ring", use: "selection", color: "var(--tasty-workflow-node-selected-ring)" }, { tok: "--tasty-workflow-node-selected-ring-offset", use: "1 between the card and the ring" }, { tok: "--tasty-workflow-node-hover-bg", use: "hover wash" }, { tok: "--tasty-workflow-node-dim-opacity", use: "skipped path" }]} />
          <Views>
            <View name="workflow-node-hover" label="hover held on every state — Mocha and Latte" wide>
              <ThemePair render={() => <HoverNodes />} />
            </View>
          </Views>
          <Stage style={{ padding: 0, height: 360, display: "block" }}>
            <div style={{ height: 360, display: "flex" }}><WorkflowCanvas workflow={WORKFLOW_DENSE} dir="td" /></div>
          </Stage>
          <Note>55 nodes, auto-fitted on open — the canvas lands in the <b>compact</b> or <b>block</b> tier and says so in the bottom-left hint chip, so a user who sees colour blocks knows why and knows the way back.</Note>
        </Spec>
      </Section>

      <Section id="phase" title="Running phase · unknown reason">
        <Spec id="running-phase-only-awaiting-input-gets-its-own-look" title="Running phase — only awaiting_input gets its own look"
          when={<>Typed (v2) tasks report a step while running. <code>executing</code> is the plain running card. <b><code>awaiting_input</code></b> waits for the user or an assigned agent, so it swaps the whole state look to the needs-input yellow — bar, border, wash, glyph <code>!</code> and label — and stays readable at the <b>compact</b> tier (glyph + name). <code>postprocessing</code> and <code>retry_wait</code> keep the running tone and only swap the label, with the run number.</>}>
          <Stage variant="grid" style={{ display: "flex", flexWrap: "wrap", gap: 16, padding: 20, alignItems: "flex-start" }}>
            <NodeBox node={mk({ phase: "executing", name: "test:unit" })} caption="executing (default)" />
            <NodeBox node={mk({ kind: "agent", phase: "awaiting_input", provider: "claude", since: "2m 4s", name: "agent:review", dur: "2m" })} caption="awaiting_input" />
            <NodeBox node={mk({ kind: "agent", phase: "awaiting_input", provider: "claude", name: "agent:review" })} lod="compact" caption="awaiting_input · compact" />
            <NodeBox node={mk({ phase: "postprocessing", run: 1, name: "build:docs", dur: "41s" })} caption="postprocessing" />
            <NodeBox node={mk({ phase: "retry_wait", run: 2, name: "build:docs", dur: "1m 3s" })} caption="retry_wait" />
          </Stage>
          <Meta
            specs={[["executing", "no change — RUNNING"], ["awaiting_input", "! · NEEDS INPUT · yellow · duration = time waiting"], ["postprocessing", "◑ · POSTPROCESS · RUN n"], ["retry_wait", "◑ · RETRY WAIT · RUN n"], ["v1 tasks", "never have a phase → plain running"]]}
            tokens={[{ tok: "--tasty-workflow-phase-awaiting", use: "bar · border", color: "var(--tasty-workflow-phase-awaiting)" }, { tok: "--tasty-workflow-phase-awaiting-bg", use: "card wash", color: "var(--tasty-workflow-phase-awaiting-bg)" }, { tok: "--tasty-workflow-phase-awaiting-label", use: "glyph + label", color: "var(--tasty-workflow-phase-awaiting-label)" }]} />
          <Note><b>Labels (i18n).</b> needs input · 입력 대기 · 入力待ち — postprocess · 후처리 · 後処理 — retry wait · 재시도 대기 · 再試行待ち — run {"{n}"} · {"{n}"}회차 · {"{n}"}回目. The meta row is caps for Latin scripts only.</Note>
          <Note>Selecting a waiting task shows who should answer. Local user questions have a form. A provider prompt offers <b>Open session</b>. The workflow row counts open questions before the rollup, which stays <b>running</b>.</Note>
        </Spec>
        <Spec id="hover-the-why-line-for-skipped-unknown-and-awaiting" title="Hover — the why-line for skipped, unknown and awaiting"
          when={<>The node tooltip is <code>name — label</code> plus one why-line. Unknown also says what unblocks it. The same text sits in the detail panel under <b>Why unknown</b>.</>}>
          <Stage variant="grid" style={{ display: "flex", flexWrap: "wrap", gap: 16, padding: 20, alignItems: "flex-start" }}>
            {[mk({ status: "unknown", name: "deploy:site", dur: null, reason: "run result lost: pid 4242 ended after a host restart and its exit status could not be collected" }),
              mk({ status: "skipped", name: "sign:artifacts", dur: null, skip: "branch_not_selected" }),
              mk({ kind: "agent", phase: "awaiting_input", provider: "claude", since: "2m 4s", name: "agent:review" })].map((n) => (
              <div key={n.name} style={{ display: "flex", flexDirection: "column", gap: 8, width: 300 }}>
                <NodeBox node={n} dimmed={n.status === "skipped"} caption={n.status === "running" ? "awaiting_input" : n.status} />
                <pre style={{ margin: 0, padding: "6px 8px", whiteSpace: "pre-wrap", fontFamily: "var(--tasty-font-ui)", fontSize: "var(--tasty-font-size-caption)",
                  color: "var(--tasty-text-primary)", background: "var(--tasty-surface-raised)", border: "var(--tasty-border-width) solid var(--tasty-border-strong)",
                  borderRadius: "var(--tasty-radius-sm)" }}>{nodeTitle(n)}</pre>
              </div>
            ))}
          </Stage>
          <Stage style={{ padding: 0, display: "block" }}>
            <div style={{ display: "flex", gap: 16, height: 360, padding: 16, background: "var(--tasty-bg-panel)" }}>
              <WorkflowDetail frame="panel" workflow={{ nodes: [mk({ id: "a", kind: "agent", phase: "awaiting_input", provider: "claude", since: "2m 4s", name: "agent:review" })] }} id="a" onClose={() => {}} onSelect={() => {}} />
              <WorkflowDetail frame="panel" workflow={{ nodes: [mk({ id: "u", status: "unknown", name: "deploy:site", dur: null, reason: "run result lost: pid 4242 ended after a host restart and its exit status could not be collected" })] }} id="u" onClose={() => {}} onSelect={() => {}} />
            </div>
          </Stage>
          <Note><b>Labels (i18n).</b> Why: · 이유: · 理由: — Why unknown · 알 수 없는 이유 · 不明の理由 — “Retry or cancel it to let the graph continue.” · “다시 실행하거나 취소해야 그래프가 이어집니다.” · “再実行またはキャンセルするとグラフが続行します。” — “Waiting for a person in the {"{provider}"} session” · “{"{provider}"} 세션이 사람의 입력을 기다리는 중” · “{"{provider}"} セッションが入力を待っています”. The reason text is the host's free text, shown as is.</Note>
        </Spec>
      </Section>

      <Section id="edges" title="Edges · 6 relations">
        <Spec id="dependency-edges" title="Dependency edges"
          when={<>Relation is carried by <b>dash pattern and colour together</b>: <code>depends_on</code> solid neutral, <code>fallback</code> long-dash attention, <code>reduce</code> fine-dash info, <code>binding</code> dash-dot data (teal, 2026-10-07), <code>transition</code> long-dash route (lavender, 2026-10-07), <code>from_job</code> dash-dot-dot data from a job's result to a task (teal, 2026-12-10, see Runs · jobs). When a pair has both <code>depends_on</code> and <code>binding</code>, <b>only the binding is drawn</b> — a binding already implies the order. A <code>one_of</code> binding draws one binding edge per source. Every edge ends in an arrowhead at the <b>dependent</b> task, so the direction reads as "waits for".</>}>
          <Stage variant="grid" style={{ display: "flex", gap: 32, padding: 20, alignItems: "flex-start" }}>
            {Object.keys(WORKFLOW_REL).map((r) => <EdgeSpecimen key={r} rel={r} />)}
          </Stage>
          <Meta
            specs={[["routing", "orthogonal, 4px elbow"], ["width", "1px"], ["fallback dash", "6 3"], ["reduce dash", "2 3"], ["binding dash", "8 2 2 2"], ["transition dash", "10 4"], ["from_job dash", "8 2 2 2 2 2 · leaves a job frame"], ["same pair", "binding replaces depends_on"], ["detail label", "binding → “binds input” · transition → “transition”"], ["arrow", "8px triangle at target"], ["selected node", "its edges take the accent"]]}
            tokens={[{ tok: "--tasty-workflow-edge-depends", use: "depends_on", color: "var(--tasty-workflow-edge-depends)" }, { tok: "--tasty-workflow-edge-fallback", use: "fallback", color: "var(--tasty-workflow-edge-fallback)" }, { tok: "--tasty-workflow-edge-reduce", use: "reduce", color: "var(--tasty-workflow-edge-reduce)" }, { tok: "--tasty-workflow-edge-binding", use: "binding → accent-data", color: "var(--tasty-workflow-edge-binding)" }, { tok: "--tasty-workflow-edge-transition", use: "transition → accent-route", color: "var(--tasty-workflow-edge-transition)" }, { tok: "--tasty-workflow-edge-from-job", use: "from_job → edge-binding", color: "var(--tasty-workflow-edge-from-job)" }, { tok: "--tasty-workflow-edge-dim-opacity", use: "dead path" }]} />
          <Do>Recede the <b>dead path</b>: an edge leaving a failed or cancelled task, or entering a skipped one, loses its hue and reads <span className="tok">workflow-edge-dim</span>, solid neutral ink at 3:1 or better. Its dash stays, so the relation still reads. The failure stays loud; everything it stranded recedes.</Do>
        </Spec>
      </Section>

      <Section id="routes" title="Transitions · not selected">
        <Spec id="transition-selection-four-states-on-one-edge-style" title="Transition selection — four states on one edge style"
          when={<>A transition edge always keeps its lavender long dash; its <b>selection</b> changes weight and ink only. <b>pending</b> (producer not finished) = 1px, full opacity. <b>selected</b> = <b>2px</b> (<span className="tok">--tasty-workflow-edge-selected-width</span>). <b>not_selected</b> = 1px in <span className="tok">--tasty-workflow-edge-dim</span>, a solid neutral with a 3:1 floor. <b>unavailable</b> (producer failed) = the same dead-path ink, like any edge leaving a failed task. The hue drops and the long dash stays, so the relation still reads. Nothing is hidden: the unchosen route stays readable, on a running run and on a finished one.</>}>
          <Stage variant="grid" style={{ display: "flex", gap: 32, padding: 20, alignItems: "flex-start", flexWrap: "wrap" }}>
            {[["pending", 1, 1], ["selected", 2, 1], ["not_selected", 1, 0.4], ["unavailable", 1, 0.4]].map(([s, w, o]) => (
              <div key={s} style={{ display: "flex", flexDirection: "column", gap: 6, alignItems: "center" }}>
                <svg width="120" height="56" viewBox="0 0 120 56" aria-hidden="true">
                  <path d={elbow({ x: 12, y: 8 }, { x: 108, y: 48 }, true, 4)} fill="none" stroke={o < 1 ? "var(--tasty-workflow-edge-dim)" : "var(--tasty-workflow-edge-transition)"} strokeWidth={w} strokeDasharray="10 4" />
                  <polygon points="104,41 112,41 108,48" fill={o < 1 ? "var(--tasty-workflow-edge-dim)" : "var(--tasty-workflow-edge-transition)"} />
                </svg>
                <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: 11, color: "var(--tasty-workflow-edge-transition)" }}>{s}</span>
              </div>
            ))}
          </Stage>
          <Stage variant="grid" style={{ display: "flex", flexWrap: "wrap", gap: 16, padding: 20, alignItems: "flex-start" }}>
            <NodeBox node={mk({ status: "succeeded", name: "route:pick", kind: "custom", dur: "1s" })} caption="producer · succeeded" />
            <NodeBox node={mk({ status: "running", name: "deploy:canary" })} caption="branch selected" />
            <NodeBox node={mk({ status: "skipped", name: "deploy:full", dur: null })} dimmed caption="skipped — branch not selected" />
            <NodeBox node={mk({ status: "skipped", name: "notify:ops", kind: "custom", dur: null })} dimmed caption="skipped — upstream unavailable" />
          </Stage>
          <Meta
            specs={[["pending", "1px · full opacity"], ["selected", "2px · workflow-edge-selected-width"], ["not_selected", "1px · workflow-edge-dim · long dash"], ["unavailable", "1px · workflow-edge-dim, as from a failed task"], ["not-selected node", "skipped look (dimmed card, ⊘ glyph — canonical for both skip reasons; − is cancelled) · label NOT SELECTED · tooltip = kit nodeTitle(): “{name} — not selected” + “Why: Not selected by the upstream result” (2026-10-09)"], ["upstream-unavailable node", "skipped look · label SKIPPED · tooltip = nodeTitle(): “{name} — skipped” + “Why: An upstream task did not succeed”"], ["rollup", "succeeded + not selected only → succeeded"], ["skip count", "Workflow list row + workflow tab header, after done/total: “{done} / {total} · {n} skipped ({k} not selected)” — shown only when n > 0, parenthesis only when k > 0 · same mono caption, workflow-row-count-fg · not clickable"], ["filter", "no new list filter"], ["legend", "none — the relation reads from the dependency rows in Node detail; the canvas carries no legend"]]}
            tokens={[{ tok: "--tasty-workflow-edge-transition", use: "route", color: "var(--tasty-workflow-edge-transition)" }, { tok: "--tasty-workflow-edge-selected-width", use: "→ focus-ring-width 2" }, { tok: "--tasty-workflow-edge-dim", use: "not selected / unavailable", color: "var(--tasty-workflow-edge-dim)" }, { tok: "--tasty-workflow-status-skipped", use: "both skip reasons", color: "var(--tasty-workflow-status-skipped)" }]} />
          <Note>A branch that was not taken is a normal outcome, so it gets <b>no new colour</b>: it shares the skipped card and differs only in its spelled label and tooltip. i18n: <code>dag.status.not_selected</code> “not selected” · <code>dag.why.branch_not_selected</code> · <code>dag.why.upstream_unavailable</code> (2026-10-09 — replaces the retired <code>dag.skip.*</code> keys) · <code>dag.rel.binding</code> “binds input” · <code>dag.rel.transition</code> “transition”.</Note>
        </Spec>
      </Section>

      <Section id="chrome" title="Canvas chrome">
        <Spec id="zoom-cluster-minimap" title="Zoom cluster + minimap"
          when={<>Bottom-right overlay, 8px off the canvas edge: minimap above, zoom cluster below (− · % · + · fit · direction). Below <b>560px</b> of surface width the minimap is dropped; below <b>400px</b> the percentage readout goes too, leaving five 28px targets.</>}>
          <Stage variant="solo center" style={{ gap: 24, padding: 24, alignItems: "flex-end" }}>
            <Minimap g={workflowLayout(WORKFLOW_BUILD, "td")} workflow={WORKFLOW_BUILD} z={0.8} ox={40} oy={20} vw={520} vh={360} dir="td" />
            <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start" }}>
              <ZoomCluster z={0.8} onZoom={() => {}} onFit={() => {}} dir="td" onDir={() => {}} />
              <ZoomCluster z={0.8} compact onZoom={() => {}} onFit={() => {}} dir="td" onDir={() => {}} />
            </div>
          </Stage>
          <Meta
            specs={[["cluster", "28px row · 1px border"], ["inset", "8px from canvas edge"], ["minimap", "160 × 112"], ["viewport", "1px accent rect"], ["minimap cutoff", "surface < 560px"], ["compact cutoff", "surface < 400px"]]}
            tokens={[{ tok: "--tasty-workflow-chrome-bg", use: "cluster fill", color: "var(--tasty-workflow-chrome-bg)" }, { tok: "--tasty-workflow-minimap-viewport", use: "viewport rect", color: "var(--tasty-workflow-minimap-viewport)" }, { tok: "--tasty-workflow-minimap-min-surface", use: "560 cutoff" }]} />
          <Note>The minimap paints each node in its <b>status colour</b>, so it doubles as a health strip: a red block anywhere in the graph is visible without zooming out.</Note>
        </Spec>
      </Section>

      <Section id="runner" title="Runner badge">
        <Spec id="host-runner-state" title="Host runner state"
          when={<>Four values in one pill: on/off, crashed, <code>ready_count</code>, <code>running_count</code>. The case that must be <b>noticed</b> is <b>runner stopped with work ready</b> — nothing is advancing the graph — so it takes the warning tone and carries the resume hint beside it.</>}>
          <Stage variant="solo" style={{ flexDirection: "column", alignItems: "flex-start", gap: 12, padding: 20 }}>
            <RunnerBadge runner={{ running: true, crashed: false, ready: 3, active: 2 }} />
            <RunnerBadge runner={{ running: true, crashed: false, ready: 0, active: 0 }} />
            <RunnerBadge runner={{ running: false, crashed: false, ready: 4, active: 0 }} />
            <RunnerBadge runner={{ running: false, crashed: false, ready: 0, active: 0 }} />
            <RunnerBadge runner={{ running: false, crashed: true, ready: 2, active: 0 }} />
          </Stage>
          <Meta
            specs={[["pill", "22px · radius 2 · 1px border"], ["dot", "StatusDot, pulses only while work runs"], ["counts", "mono 11"], ["hint", "hidden on a narrow header"]]}
            tokens={[{ tok: "--tasty-workflow-runner-stalled-fg", use: "stopped + ready", color: "var(--tasty-workflow-runner-stalled-fg)" }, { tok: "--tasty-workflow-runner-crashed-fg", use: "crashed", color: "var(--tasty-workflow-runner-crashed-fg)" }, { tok: "--tasty-workflow-runner-idle-fg", use: "stopped, no work", color: "var(--tasty-workflow-runner-idle-fg)" }]} />
          <Note>"Stopped with no work" is <b>not</b> a warning — it is the resting state of a finished graph, so it stays muted. Only stopped-<i>with</i>-ready earns the yellow.</Note>
        </Spec>
      </Section>

      <Section id="rows" title="Workflow list row">
        <Spec id="open-questions-section" title="Open questions"
          when={<>Below the filters, each open question has a row. Select it to open the workflow with the asking task selected. Collapse the section to see more workflow rows.</>}>
          <Stage style={{ padding: 0, display: "block" }}><PopupStage /></Stage>
          <Views>
            <View wide name="questions-expanded" label="Oldest first · deadline passed, handoff, agent role, user, provider">
              <Frame w={560}>
                <WorkflowQuestions items={workflowQuestionItems(WORKFLOW_QUESTIONS)} />
                <WorkflowList entries={WORKFLOW_LIST.filter((e) => e.awaiting)} />
              </Frame>
            </View>
            <View wide name="questions-collapsed" label="Collapsed · the count stays visible">
              <Frame w={560} h={460}><WorkflowWindow initialCollapsed /></Frame>
            </View>
            <View wide name="questions-empty" label="No open questions · workflows start below the filters">
              <Frame w={560} h={460}><WorkflowWindow entries={WORKFLOW_LIST.filter((e) => !e.awaiting)} questions={[]} /></Frame>
            </View>
            <View name="questions-narrow" label="320px · the question and description truncate first">
              <Frame w={320} h={460}><WorkflowWindow /></Frame>
            </View>
            <View wide name="questions-popup" label="Workflows popup · open questions above the workflow rows">
              <Frame w={560} h={460}><WorkflowWindow /></Frame>
            </View>
          </Views>
          <Meta specs={[
            ["Scope", "Open questions with a workflow, in the order returned by the app. Hide the section when empty."],
            ["Filter", "Text matches questions and workflows. Status and Needs attention apply only to workflows."],
            ["Row", "First line of the question above task, workflow and time waiting. A provider supplies a session notice in place of the prompt."],
            ["Owner", "Show a role tag for an assigned agent or Answer in the session for a provider. User and handoff rows have no tag."],
            ["Deadline", "Time left in muted ink. Deadline passed uses the needs-input label color."],
          ]} />
          <CopyTable keys={["workflow_list.questions", "workflow_list.questions_count", "workflow_list.question_meta", "workflow_list.question_role", "workflow.input.time_left", "workflow.phase.deadline_passed", "workflow.input.answer_in_session"]} />
        </Spec>

        <Spec id="one-row-per-workflow-across-all-workspaces" title="One row per workflow — across all workspaces"
          when={<>A <code>ListCtrl</code> row (36px, icon + label + description) plus the one new part: a trailing cluster of <b>needs input</b> (the count of open questions from all sources), <b>rollup state</b> (the task states' words, glyphs and colours, plus Partially failed) and a mono <b>done/total</b>. Progress is text, not a bar — at this density <code>7/12</code> is exact where a 60px bar is only a suggestion.</>}>
          <Stage style={{ padding: 0, display: "block" }}>
            <div style={{ background: "var(--tasty-bg-panel)" }}>
              <WorkflowList entries={WORKFLOW_LIST} onSelect={() => {}} />
            </div>
          </Stage>
          <Meta
            specs={[["row", "36px min · ListCtrl density"], ["label", "13 — workflow name"], ["description", "11 — workspace · updated"], ["trailing", "needs input when > 0 · rollup · n/total (a run: jobs) · skip count when > 0 · no kind tag (2026-12-28)"], ["scope", "all workspaces, filterable"]]}
            tokens={[{ tok: "--tasty-workflow-row-height", use: "36 row", }, { tok: "--tasty-workflow-row-count-fg", use: "n/total", color: "var(--tasty-workflow-row-count-fg)" }, { tok: "--tasty-listctrl-row-bg-hover", use: "hover" }]} />
          <Note><b>Rollup (2026-10-07).</b> Eight values, in filter order: {WORKFLOW_ROLLUP_ORDER.join(" · ")}. <b>partially_failed</b> (◒, peach <code>--tasty-workflow-status-partially-failed</code>) = no more progress, an unrecovered failure, and at least one branch succeeded to its end. Precedence is progress first: running → ready → waiting-that-can-run → cancelled → partially_failed | failed → succeeded | skipped. <code>workflowRollup(WORKFLOW_PARTIAL.nodes)</code> = <code>{workflowRollup(WORKFLOW_PARTIAL.nodes)}</code>. Its own filter option, between succeeded and failed. done/total counts its failed tasks as done, same as failed. Label: Partially failed · 일부 실패 · 一部失敗.</Note>
          <Note><b>Cancelled run (2026-12-28).</b> A cancelled run reads <b>− Cancelled</b>, the word, glyph and <code>--tasty-workflow-status-cancelled-label</code> a cancelled task or job has, never Skipped (<b>migrate-store</b> above). The mark is the run's own value, shown as given and never worked out from the task states. While a task can still make progress, the row shows that progress first. <code>workflowRollup(nodes, {"{ cancelled: true }"})</code> = <code>{workflowRollup(WORKFLOW_CANCELLED.nodes, WORKFLOW_CANCELLED)}</code>. It is a filter option between failed and skipped.</Note>
          <Note>The workspace name is part of the description line, not a separate column — the popup lists every workspace, and a column would waste the width the workflow name needs.</Note>
        </Spec>

        <Spec id="row-narrow-the-name-keeps-120" title="Narrow row — the name keeps 120px"
          when={<>However long the state text on the right, the name never shrinks to a lone “…”: its column keeps <b>120px</b>. When the row is too narrow for both, the trailing summary gives way, <b>one whole part at a time</b>, in a fixed order. Each row measures itself, so a short summary stays whole at a width where a longer one has dropped parts.</>}>
          <Stage style={{ padding: "var(--tasty-space-lg)", display: "block" }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}>
              {NARROW_ROWS.map(([w, label]) => (
                <Frame key={w} label={label} w={w}><WorkflowList entries={NARROW_ENTRIES} onSelect={() => {}} /></Frame>
              ))}
            </div>
          </Stage>
          <Meta
            specs={[["name", "at least 120 · ellipsis past its column"], ["drops 1st", "the counter's tail: · n not started · open / closed · n skipped (k not selected)"], ["drops 2nd", "the counter: n/total, n/total jobs"], ["drops 3rd", "the rollup's word, its glyph stays"], ["drops 4th", "the needs-input word, “! n” stays"], ["never drops", "rollup glyph · ! n · chevron"], ["a part", "whole or gone, never ellipsized"], ["tooltip", "the summary's full text, at every width"], ["description", "ellipsis in the name's column"]]}
            tokens={[{ tok: "--tasty-workflow-row-name-min-width", use: "new · → size-120" }, { tok: "--tasty-workflow-row-summary-gap", use: "8 between parts" }]} />
          <Note>The name goes below 120 only where 120 and the parts that never drop do not fit in the row together. The popup and the child graph's list step draw this same list.</Note>
        </Spec>
      </Section>

      <Section id="detail" title="Node detail · drawer">
        <Spec id="selected-task-side-panel-bottom-sheet" title="Selected task — the drawer over the canvas"
          when={<>Selecting a node opens the shared <b>288px drawer over the canvas</b> from the right edge, in the tab surface and in the popup alike (2026-11-10: the right panel and the bottom sheet that split the canvas are gone; the child graph uses the same drawer — see <a href="#graph-drawer-over-the-canvas">Graph view</a>). Below 480px of canvas it covers the canvas. The body shows state and kind, the question and available actions, the reason for an unknown result, the rows, the command, the dependency rows that jump the selection, and the error tail as its own bounded, scrollable, copyable block — never an expanding wall.</>}>
          <Stage style={{ padding: 0, display: "block" }}>
            <div style={{ display: "flex", gap: 16, height: 460, padding: 16, background: "var(--tasty-bg-panel)" }}>
              <WorkflowDetail workflow={WORKFLOW_BUILD} id="build_linux" frame="panel" onClose={() => {}} onSelect={() => {}} />
              <WorkflowDetail workflow={WORKFLOW_BUILD} id="unit" frame="panel" onClose={() => {}} onSelect={() => {}} />
            </div>
          </Stage>
          <Meta
            specs={[["drawer", "288 · over the canvas · head 36 + scrolling body · 12 padding"], ["narrow", "covers the canvas below 480"], ["error tail", "max 160, scrolls, copy button"], ["output tail", "max 112, scrolls · dropped output is one line above it (Dropped output, below)"], ["deps", "22px rows, click to jump"], ["sheet", "gone — workflow-detail-sheet-height has no reader"]]}
            tokens={[{ tok: "--tasty-workflow-detail-bg", use: "drawer fill", color: "var(--tasty-workflow-detail-bg)" }, { tok: "--tasty-graph-drawer-width", use: "288" }, { tok: "--tasty-workflow-detail-log-bg", use: "log bed", color: "var(--tasty-workflow-detail-log-bg)" }, { tok: "--tasty-workflow-detail-log-max-height", use: "160 error tail" }]} />
          <Note>Dependency rows are the graph's keyboard-free navigation: each row shows the upstream task's glyph + relation and jumps the selection there, so a failure can be walked back to its cause without hunting on the canvas. With the drawer over the canvas, the jump pans the newly selected card into view beside it.</Note>
        </Spec>
      </Section>

      <OutputCutSection />

      <Section id="states" title="Empty · cycle">
        <Spec id="empty-states-and-the-cycle-warning" title="Empty states and the cycle warning"
          when={<>Three non-happy states: <b>no workflows on this machine</b> (surface), <b>no filter match</b> (popup list), and <b>cycle detected</b> — a warning strip pinned to the canvas top. The cyclic graph <b>keeps rendering</b> behind it: this surface observes, it never hides state.</>}>
          <Stage variant="grid" style={{ flexDirection: "column", gap: 16, padding: 20, alignItems: "stretch" }}>
            <div style={{ display: "flex", minHeight: 160, border: "var(--tasty-border-width) solid var(--tasty-border-default)",
              borderRadius: "var(--tasty-radius)", background: "var(--tasty-bg-panel)" }}>
              <WorkflowEmpty variant="search" query="deploy" />
            </div>
            <CycleBanner ids={WORKFLOW_CYCLE.cycle} />
          </Stage>
          <Stage style={{ padding: 0, height: 320, display: "block" }}>
            <div style={{ height: 320, display: "flex" }}><WorkflowCanvas workflow={WORKFLOW_CYCLE} dir="td" /></div>
          </Stage>
          {focusViews("workflow-empty-surface", (focused) => <div style={{ height: 200, minWidth: 320 }}><WorkflowSurface workflows={[]} focused={focused} /></div>)}
          <Meta
            specs={[["banner", "28px · pinned to canvas top"], ["banner copy", "names the cycle path"], ["empty A", <>surface — how a workflow appears, on <span className="tok">--tasty-surface-bed-focused</span> or <span className="tok">--tasty-surface-bed-unfocused</span></>], ["empty B", <>search — echoes the query, on <span className="tok">--tasty-workflow-canvas-bg</span></>], ["empty glyph", "glyph-dim, one ink on every ground"]]}
            tokens={[{ tok: "--tasty-workflow-cycle-bg", use: "banner wash", color: "var(--tasty-workflow-cycle-bg)" }, { tok: "--tasty-workflow-cycle-fg", use: "banner text", color: "var(--tasty-workflow-cycle-fg)" }, { tok: "--tasty-glyph-dim", use: "empty glyph", color: "var(--tasty-glyph-dim)" }]} />
        </Spec>
        <Spec id="workflow-list-popup-empty-and-no-match" title="Workflow list popup — empty and no match"
          when={<>The popup list uses the <b>same WorkflowEmpty</b> as the surface (one shared function): glyph, title, hint, stacked in the <b>vertical centre</b> of the list area (not the 1/3 point). <b>No match</b> is the <code>search</code> variant and echoes the query. <b>No workflow at all</b> is its own <code>popup</code> variant.</>}>
          <Stage variant="solo" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 16, padding: 20 }}>
            {[["popup — no workflows", "popup", ""], ["popup — filter “deploy”", "search", "deploy"]].map(([cap, v, q]) => (
              <div key={cap} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{cap}</span>
                <div style={{ display: "flex", height: 220, border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)", background: "var(--tasty-bg-panel)" }}><WorkflowEmpty variant={v} query={q} /></div>
              </div>
            ))}
          </Stage>
          <Meta
            specs={[["shared", "WorkflowEmpty — surface · search · popup"], ["position", "centred in the list area, both axes"], ["no match", "search glyph · “No workflows match “{q}”” · “Clear the filter.”"], ["no workflows", "gitTree glyph · “No workflows yet” · “Tasks grouped by dependency appear here.”"], ["glyph", "24 · glyph-dim"]]}
            tokens={[{ tok: "--tasty-glyph-dim", use: "glyph", color: "var(--tasty-glyph-dim)" }, { tok: "--tasty-text-secondary", use: "title", color: "var(--tasty-text-secondary)" }, { tok: "--tasty-text-muted", use: "hint", color: "var(--tasty-text-muted)" }]} />
          <Note>i18n: the search title is new — <code>dag.popup.no_match</code> “No workflows match “{"{q}"}”” / ““{"{q}"}” 검색어와 일치하는 워크플로 없음” / ““{"{q}"}” に一致するワークフローはありません” · hint <code>dag.popup.no_match_hint</code> “Clear the filter.” / “필터를 지우세요.” / “フィルターを消してください。”. The old <code>dag_list.empty_filtered*</code> keys go.</Note>
        </Spec>
        <Spec id="workflow-list-popup-no-match-without-a-query" title="Workflow list popup — no match without a query"
          when={<>The list can empty with <b>no search text</b>: the status filter or <b>Needs attention</b> alone filters everything out. There is no query to echo, so this is its own <code>filtered</code> variant: <b>filter</b> glyph (the cause is a filter, not the search field), a title without quotes, and the <b>same hint</b> as the search variant. Variant choice: trimmed query non-empty → <code>search</code> (echo the query only, even when status/attention filters are also on — the hint already says “clear the filter”); trimmed query empty and filters active → <code>filtered</code>; no workflow at all → <code>popup</code>.</>}>
          <Stage variant="solo" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 16, padding: 20 }}>
            {[["Mocha — status = Failed, no query", null, "filtered", ""], ["Latte — needs attention only, no query", "latte", "filtered", ""], ["Mocha — query “deploy” + status filter", null, "search", "deploy"]].map(([cap, th, v, q]) => (
              <div key={cap} {...(th ? { "data-theme": th } : {})} style={{ display: "flex", flexDirection: "column", gap: 6, background: "var(--tasty-bg-panel)" }}>
                <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{cap}</span>
                <div style={{ display: "flex", height: 220, border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)", background: "var(--tasty-bg-panel)" }}><WorkflowEmpty variant={v} query={q} /></div>
              </div>
            ))}
          </Stage>
          <Meta
            specs={[["variant", "WorkflowEmpty filtered"], ["when", "query.trim() empty · status filter ≠ all OR needs-attention on · 0 rows"], ["glyph", "filter · 24 · glyph-dim"], ["title", "“No workflows match the current filters”"], ["hint", "same key as search: dag.popup.no_match_hint"], ["query + filters", "search variant, echoes the query only"]]}
            tokens={[{ tok: "--tasty-glyph-dim", use: "glyph", color: "var(--tasty-glyph-dim)" }, { tok: "--tasty-text-secondary", use: "title", color: "var(--tasty-text-secondary)" }, { tok: "--tasty-text-muted", use: "hint", color: "var(--tasty-text-muted)" }]} />
          <Note>i18n (new): <code>dag.popup.no_match_filtered</code> “No workflows match the current filters” / “현재 필터와 일치하는 워크플로 없음” / “現在のフィルターに一致するワークフローはありません”. Hint reuses <code>dag.popup.no_match_hint</code>. The temporary <code>dag_list.empty_filtered*</code> can now be removed.</Note>
        </Spec>
      </Section>

      <Section id="surfaces" title="Surface · popup">
        <Spec id="full-tab-surface-wide-and-narrow" title="Full-tab surface — wide and narrow"
          when={<>A whole terminal tab. Header: workflow name + <code>{"{done} / {total} done"}</code> (spaces around the slash in every language, 2026-10-09) (mono caption, <code>--tasty-workflow-header-count-fg</code> = the list row counter, skip suffix after it, 2026-10-07), the workflow <code>Select</code>, the runner badge, refresh. Under <b>640px</b> the header wraps to two rows (identity above, controls below), the runner hint drops and the minimap goes. Node detail is the drawer over the canvas; below 480px of canvas it covers it (2026-11-10).</>}>
          <Stage style={{ padding: 16, display: "flex", gap: 16, alignItems: "stretch" }}>
            <div style={{ flex: 1, minWidth: 0, height: 520, border: "var(--tasty-border-width) solid var(--tasty-border-default)",
              borderRadius: "var(--tasty-radius)", overflow: "hidden" }}>
              <WorkflowSurface workflows={[WORKFLOW_BUILD, WORKFLOW_INDEX, WORKFLOW_DENSE, WORKFLOW_CYCLE]} />
            </div>
            <div style={{ flex: "none", width: 320, height: 520, border: "var(--tasty-border-width) solid var(--tasty-border-default)",
              borderRadius: "var(--tasty-radius)", overflow: "hidden" }}>
              <WorkflowSurface workflows={[WORKFLOW_BUILD, WORKFLOW_INDEX]} narrow />
            </div>
          </Stage>
          {focusViews("workflow-tab-surface", (focused) => <div style={{ height: 320, minWidth: 320 }}><WorkflowSurface workflows={[WORKFLOW_BUILD]} narrow focused={focused} /></div>)}
          <Meta
            specs={[["focus", <>the canvas takes the bed, <span className="tok">--tasty-surface-bed-focused</span> or <span className="tok">--tasty-surface-bed-unfocused</span>. Header, nodes and detail stay. The workspace popup is not a surface, and its canvas stays <span className="tok">--tasty-workflow-canvas-bg</span></>], ["header", "8/12 padding · wraps < 640"], ["canvas", "all remaining space"], ["detail", "288 drawer over the canvas → covers it below 480"], ["narrow floor", "320px, nothing clipped · drawer covers the canvas"], ["Workflow switch", "instant swap + auto-fit"]]}
            tokens={[{ tok: "--tasty-bg-sidebar", use: "header band", color: "var(--tasty-bg-sidebar)" }, { tok: "--tasty-separator", use: "header hairline" }, { tok: "--tasty-graph-drawer-width", use: "288 drawer" }]} />
          <Note>Switching workflow in the header <code>Select</code> replaces the canvas instantly (0ms) and re-fits — a new graph has no position to preserve, so fit is the honest default. Within one workflow the view never re-fits on its own.</Note>
        </Spec>

        <Spec id="workspace-popup-list-single-workflow" title="Workspace popup — list ⇄ single workflow"
          when={<>A movable 560 × 460 popup. Open questions appear between the filters and the workflows. Picking a question opens its task drawer. Picking a workflow opens its canvas via <code>DrillDown</code> with the runner badge in the back bar. Node detail is the same drawer as in the surface, over the canvas (2026-11-10: the bottom sheet is gone — popup and surface share one inside).</>}>
          <Stage style={{ padding: 0, display: "block" }}><PopupStage /></Stage>
          <Meta
            specs={[["frame", "560 × 460 · resizable"], ["titlebar", "28px drag strip"], ["list rows", "36px minimum · questions and workflows scroll together"], ["swap", "DrillDown, 0ms"], ["dismiss", <>outside click · <span className="ic">Esc</span> · ×</>]]}
            tokens={[{ tok: "--tasty-workflow-popup-width", use: "560 frame" }, { tok: "--tasty-workflow-popup-height", use: "460 frame" }, { tok: "--tasty-drilldown-backbar-height", use: "36 back bar" }, { tok: "--tasty-shadow-modal", use: "lift" }]} />
        </Spec>

        <Spec id="detail-view-the-header-keeps-the-runner-badge-only" title="Detail view — the header keeps the runner badge only"
          when={<>The popup's list → detail flow reuses the graph screen, which drags the graph header along: the <b>runner badge</b>, the <b>workflow selector</b> and the <b>zoom cluster</b> all arrive in a view that shows one node — and the back bar's actions slot sits empty beneath them. Settled: <b>no second header</b>. The <b>back bar is the detail's chrome</b>, and its <b>actions slot</b> carries the <b>compact zoom cluster</b> (beside the graph it scales) and the <b>runner badge</b> (it describes the run the node belongs to). The <b>workflow selector is hidden</b>: the back-bar title already names the workflow, and switching workflows under an open node detail has no meaning. Back restores the list, its header, and the selection.</>}>
          <Stage variant="solo center" style={{ padding: 20, background: "var(--tasty-bg-app)", gap: 18, flexWrap: "wrap", alignItems: "flex-start" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <div className="g-cap" style={{ fontSize: 11, color: "var(--tasty-text-muted)" }}>list — full header</div>
              {/* the window's own 560 x 460 box: its scrim fills the nearest positioned box, so without one both
                  windows filled the stage and were cut to its height */}
              <div style={{ position: "relative", flex: "none", width: "var(--tasty-workflow-popup-width)", height: "var(--tasty-workflow-popup-height)" }}><WorkflowWindow /></div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <div className="g-cap" style={{ fontSize: 11, color: "var(--tasty-text-muted)" }}>detail — the back bar carries zoom + runner badge</div>
              <RevealBackBarActions>
                <div style={{ position: "relative", flex: "none", width: "var(--tasty-workflow-popup-width)", height: "var(--tasty-workflow-popup-height)" }}><WorkflowWindow initialOpen="build-and-deploy" /></div>
              </RevealBackBarActions>
            </div>
          </Stage>
          <Meta
            specs={[["frame", "560×460 — unchanged"], ["detail header", "none — the back bar is the chrome"], ["back bar actions", "compact zoom cluster + runner badge"], ["Workflow selector", "hidden in detail"], ["back bar", <>36 — <span className="tok">--tasty-drilldown-backbar-height</span></>], ["back", "restores the list, keeps the selection"], ["close / reset", "unchanged host contract"]]}
            tokens={[{ tok: "--tasty-drilldown-backbar-height", use: "back bar" }, { tok: "--tasty-workflow-popup-width", use: "560 frame" }, { tok: "--tasty-workflow-popup-height", use: "460 frame" }]} />
          <Note>The actions slot was empty in the current build; this fills it rather than inventing a second bar. If a future detail view needs no zoom, the slot simply goes back to empty.</Note>
        </Spec>
      </Section>

      <RunJobsSection />
      <InputWaitSection />
      <BudgetWaitSection />
      <GraphSharedSection />
      <ChildGraphSection />
    </>
  );
}

export const page = {
  active: "workflow",
  nav: NAV,
  head: {
  title: "Workflows",
  intro: "Inspect a task graph in a tab or workspace popup. Compare execution states, edges, lists, and detail views. Create and edit tasks through the CLI.",
  
},
  content: <Page />,
};

export default function GalleryRoute() {
  return <PageStates value={STATES}>{page.content}</PageStates>;
}
