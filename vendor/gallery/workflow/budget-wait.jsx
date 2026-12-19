import React from "react";
import { Section, Spec, Stage, Meta, Note, Dont, Views, View } from "../parts/specimen.jsx";
import { WorkflowDetail, BudgetWhy } from "../../ui_kits/terminal/overlays/workflow_surfaces.jsx";
import { BUDGET_WHY } from "../../ui_kits/terminal/overlays/workflow_view.jsx";
import { BUDGET_COPY } from "../../ui_kits/terminal/overlays/budget_copy.js";
import { TipCase, Panels, CopyTable, DrawerBox, mk } from "./run-jobs.jsx";

// Tasty Gallery — Surfaces · Workflows › Budget wait (2026-12-10).
// A runner task that declares what it needs and that the resource budget gate deferred stays Ready; its card keeps the
// ready look and says BUDGET WAIT, its tooltip and drawer say why. Parts: workflow_view.jsx (budgetWaiting, the card
// label and tooltip line), workflow_surfaces.jsx (BudgetWhy in the drawer), budget_copy.js (copy).

const cap = { fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-micro)", color: "var(--tasty-text-muted)" };
const row = { display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" };
const LANGS = ["en", "ko", "ja", "zh-Hans"];
const noop = () => {};

const rd = (id, name, budget) => mk({ id, name, status: "ready", dur: null, started: null, exit: null, cmd: "cargo test --workspace", budget });
// one Ready task per reason; protected_for names a task of the same workflow (a long id, so the jump row wraps it) or a
// request from elsewhere
const HELD_ID = "t_e2e_full_matrix_linux_x86_64_and_macos_arm64_nightly";
const HELD = rd(HELD_ID, "test:e2e-full-matrix", { reasons: ["insufficient_memory"] });
const R = {
  insufficient_cpu: rd("b_cpu", "build:release", { reasons: ["insufficient_cpu"] }),
  insufficient_memory: rd("b_mem", "test:integration", { reasons: ["insufficient_memory"] }),
  insufficient_both: rd("b_both", "bench:full", { reasons: ["insufficient_both"] }),
  protected_for: rd("b_prot", "lint:clippy", { reasons: ["protected_for"], held_for: HELD_ID }),
  no_candidate: rd("b_none", "train:model", { reasons: ["no_candidate"] }),
  memory_pressure: rd("b_pres", "pack:artifacts", { reasons: ["memory_pressure"] }),
  blocked_by_direct: rd("b_direct", "docs:build", { reasons: ["blocked_by_direct"] }),
};
// two reasons at once, in the order the budget gives them
const SEVERAL = rd("b_several", "test:e2e-smoke", { reasons: ["memory_pressure", "protected_for"], held_for: HELD_ID });
// an id from outside this workflow (another workflow's task, or a reservation from outside): placeholder form
const OUTSIDE = rd("b_out", "deploy:staging", { reasons: ["protected_for"], held_for: "nightly-ci/hold-20261210-0400" });
const PLAIN = rd("b_plain", "fmt:check", null);
const WF = { nodes: [...Object.values(R), HELD, OUTSIDE, SEVERAL, PLAIN] };
const panel = (id) => <WorkflowDetail key={id} frame="panel" workflow={WF} id={id} onClose={noop} onSelect={noop} />;
const budgetKeys = Object.keys(BUDGET_COPY).filter((k) => k.startsWith("workflow.budget."));

export function BudgetWaitSection() {
  return (
    <Section id="budget" title="Budget wait">
      <Spec id="budget-wait-card-and-reasons" title="A Ready task the budget holds — card and tooltip, one per reason, and two reasons at once"
        when={<>A runner task that declares what it needs goes through the <b>resource budget</b> gate when it is Ready. When the gate defers it, the task <b>stays Ready</b>: the card keeps the ready glyph, tone and tokens and only its label becomes <b>BUDGET WAIT</b>, so the rollup, the filters and the list rows read it as Ready, as it is. The tooltip heads with <i>Waiting for room in the budget</i> and adds one why-line for the reason: not enough CPU, not enough memory, or both; held for a request that has waited longer; a request larger than the whole budget (it waits for the budget to change); free memory under the admission line; the share held for it taken by sessions you started directly. A task held for <b>several reasons</b> gets one why-line for each, in the order the budget gives them. A task with no budget wait reads plain Ready: there is no budget set, or it requests nothing. List rows get no budget count; the reason is in the tooltip and the drawer only.</>}>
        <Stage variant="grid" style={{ ...row, padding: "var(--tasty-space-lg)" }}>
          {BUDGET_WHY.map((k) => <TipCase key={k} node={R[k]} caption={k} />)}
          <TipCase node={SEVERAL} caption="memory_pressure + protected_for — one why-line each" />
          <TipCase node={PLAIN} caption="no budget wait (no budget, or requests nothing) — plain Ready" />
        </Stage>
        <Meta specs={[["card", "ready glyph ❯ · ready tone and tokens unchanged · label BUDGET WAIT, drawn in capitals by the card style (workflow.budget.label, en “Budget wait”)"], ["tooltip", "name — Waiting for room in the budget (workflow.budget.tooltip) · Why: {reason}, one line per reason (workflow.why.lead + workflow.budget.why.*)"], ["reasons", "insufficient_cpu · insufficient_memory · insufficient_both · protected_for · no_candidate · memory_pressure · blocked_by_direct"], ["none", "no budget set, or the task requests nothing → no wait, plain Ready"], ["not added", "no new card colour · no count in the list row or the header"]]}
          tokens={[{ tok: "--tasty-workflow-status-ready", use: "card edge and glyph, unchanged", color: "var(--tasty-workflow-status-ready)" }]} />
        <Note>No new tokens: the card is a Ready card with its own label.</Note>
      </Spec>

      <Spec id="budget-wait-drawer" title="Drawer — Reason for waiting, and the request a share is held for"
        when={<>The drawer adds one section under the state line, as the other why-sections: the caption <b>Reason for waiting</b> and one sentence per reason. For <b>protected_for</b> a second caption <b>Reserved for</b> names the request: a task of this workflow is a jump row that selects it, as Depends on does, with its name over its id, both wrapping so a long id is read whole; any other request (a task elsewhere, a reservation from outside the app) is its id in mono, wrapped, never cut. Output tail stays hidden for a Ready task, as before.</>}>
        <Stage style={{ padding: 0, display: "block" }}>
          <Panels h={460}>{panel("b_cpu")}{panel("b_mem")}{panel("b_both")}{panel("b_pres")}</Panels>
          <Panels h={460}>{panel("b_direct")}{panel("b_prot")}{panel("b_out")}{panel("b_none")}</Panels>
          <Panels h={460}>{panel("b_several")}</Panels>
        </Stage>
        <Meta specs={[["section", "caption text-muted Reason for waiting (workflow.budget.why_caption) · one sentence per reason, text-secondary · gap space-xs, between two reasons too"], ["Reserved for", "workflow.budget.held_for · a task here → wrapping JumpRow: glyph · name over its mono id (text-muted, break-all), min height control-height-tree, selects it · otherwise mono id, text-secondary, break-all"], ["frames", "every reason has an open drawer: CPU, memory, both, memory pressure · sessions started directly, held for a task here, held for an id from elsewhere, larger than the whole budget, and two reasons at once"], ["place", "under the state line and tag, above the rows"]]} />
        <Note>The outside id is a placeholder: the drawer shows the id it receives as it is.</Note>
        <Dont><b>Don't</b> draw the reason as a warning or an error: a budget wait is normal queueing, and the task is still Ready.</Dont>
      </Spec>

      <Spec id="budget-wait-languages" title="The reason in the four languages"
        when={<>Each language wraps the reason inside the drawer width; the Reserved for row keeps its jump row.</>}>
        <Views>
          <View name="budget-wait-cards-languages">
            <Stage variant="grid" style={{ ...row, padding: "var(--tasty-space-lg)" }}>
              {LANGS.map((lang) => <TipCase key={lang} node={R.no_candidate} caption={"no_candidate · " + lang} lang={lang} />)}
            </Stage>
          </View>
          <View name="budget-wait-drawer-languages">
            <Stage style={{ ...row, padding: "var(--tasty-space-lg)" }}>
              {LANGS.map((lang) => (
                <DrawerBox key={lang} lang={lang} label={"protected_for · " + lang}>
                  <BudgetWhy workflow={WF} node={R.protected_for} lang={lang} onSelect={noop} />
                </DrawerBox>
              ))}
            </Stage>
          </View>
        </Views>
        <CopyTable keys={budgetKeys} copy={BUDGET_COPY} />
      </Spec>
    </Section>
  );
}
