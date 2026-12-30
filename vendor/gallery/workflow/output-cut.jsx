import React from "react";
import { Section, Spec, Stage, Meta, Note, Dont, Views, View } from "../parts/specimen.jsx";
import { ThemePair } from "../parts/theme-frame.jsx";
import { WorkflowDetail, OutputBlock, OutputCut } from "../../ui_kits/terminal/overlays/workflow_surfaces.jsx";
import { Panels, CopyTable, DrawerBox, mk } from "./run-jobs.jsx";

// Tasty Gallery — Surfaces · Workflows › Dropped output (2026-12-30).
// The app keeps the end of each stream of a task's output, joins the two and counts the bytes it dropped as one total; it
// can also drop all of it. The drawer's Output block says so in one line. Parts: workflow_surfaces.jsx (OutputBlock,
// OutputCut, dropSize), workflow_run_copy.js.

const row = { display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" };
const LANGS = ["en", "ko", "ja", "zh-Hans"];
const KIB = 1024, MIB = 1024 * KIB, GIB = 1024 * MIB;
const noop = () => {};

const lines = (from, n) => Array.from({ length: n }, (_, i) => `test store::case_${from + i} ... ok`).join("\n");
const WHOLE = mk({ id: "o_whole", name: "fmt:check", status: "succeeded", dur: "2s", exit: 0, cmd: "cargo fmt --check", out: "Checked 214 files.\nNo changes needed." });
const TAIL = mk({ id: "o_tail", name: "test:store", status: "succeeded", dur: "1m 8s", exit: 0, cmd: "cargo test -p store", outDropped: Math.round(1.2 * MIB),
  out: `${lines(4180, 14)}\ntest result: ok. 4193 passed; 0 failed` });
const EMPTIED = mk({ id: "o_emptied", name: "bench:replay", status: "succeeded", dur: "14m 2s", exit: 0, cmd: "cargo bench --bench replay", outDropped: Math.round(381.5 * MIB), outEmptied: true });
// both streams over the limit: the kept text holds lines of both, the amount is their sum
const BOTH = mk({ id: "o_both", name: "test:e2e", status: "failed", dur: "3m 41s", exit: 101, cmd: "cargo test --test e2e", outDropped: Math.round(96.4 * KIB),
  err: "command exited with code 101",
  out: `${lines(310, 7)}\ntest result: FAILED. 316 passed; 1 failed\nwarning: retrying connection (3 of 3)\nthread 'attach' panicked at tests/e2e.rs:88\nerror: test failed, to rerun pass --test e2e` });
const CASES = [["not dropped", WHOLE], ["part dropped", TAIL], ["all dropped", EMPTIED], ["both streams dropped · failed", BOTH]];
const WF = { nodes: CASES.map(([, n]) => n) };
const AMOUNTS = [["9", 9], ["1024", KIB], ["64.2 × 1024", Math.round(64.2 * KIB)], ["1.2 × 1024²", Math.round(1.2 * MIB)], ["381.5 × 1024²", Math.round(381.5 * MIB)], ["2.4 × 1024³", Math.round(2.4 * GIB)]];

export function OutputCutSection() {
  return (
    <Section id="output-cut" title="Node detail · dropped output">
      <Spec id="output-cut-drawer" title="Drawer — nothing dropped, part dropped, all dropped, both streams dropped"
        when={<>When part of a task's output was dropped, the Output block says so in <b>one line between its header and the log</b>: an info glyph and how much was dropped. The line is outside the scrolling box, so it stays while the log scrolls. When <b>nothing was kept</b> there is no log and no copy button, only the header and the line, so the task does not read as one that printed nothing. When nothing was dropped, nothing is added. The line is read only.</>}>
        <Stage style={{ padding: 0, display: "block" }}>
          <Panels h={620}>{CASES.map(([, n]) => <WorkflowDetail key={n.id} frame="panel" workflow={WF} id={n.id} onClose={noop} onSelect={noop} />)}</Panels>
        </Stage>
        <Meta specs={[["place", "Output block: header · dropped line · log, gap space-xs · the line is outside the scrolling log"], ["line", "info icon icon-size-sm + caption text, line-height-ui · wraps, never an ellipsis · no fill, no edge, no hover, no press"], ["part dropped", "workflow.detail.output_truncated · the log below holds what was kept"], ["all dropped", "workflow.detail.output_emptied · no log, no copy button"], ["nothing dropped", "no line"], ["amount", "one total for standard output and standard error"]]}
          tokens={[{ tok: "--tasty-workflow-detail-cut-fg", use: "text, 4.5:1 on the drawer", color: "var(--tasty-workflow-detail-cut-fg)" }, { tok: "--tasty-workflow-detail-cut-glyph", use: "info glyph, 3:1 on the drawer", color: "var(--tasty-workflow-detail-cut-glyph)" }, { tok: "--tasty-workflow-detail-cut-gap", use: "glyph to text" }]} />
        <Note>One line and one amount: a task carries the kept text of both streams joined, and the sum of what was dropped from them. Each stream keeps its own end, so the dropped part can be in the middle of the joined text, and the line does not say where it was. Whether to say which stream was cut is an open question for the product, since the task would have to carry an amount for each.</Note>
        <Dont><b>Don't</b> draw the line in a warning or failed color: dropped output is not a failure, and a failed task has its own Error block. <b>Don't</b> put it inside the log, where it scrolls away and is copied with the output.</Dont>
      </Spec>

      <Spec id="output-cut-themes" title="The Output block in Mocha and Latte"
        when={<>The four cases on the drawer fill in both themes.</>}>
        <Stage style={{ padding: "var(--tasty-space-lg)" }}>
          <ThemePair render={() => (
            <div style={row}>
              {CASES.map(([label, n]) => <DrawerBox key={n.id} lang="en" label={label}><OutputBlock node={n} /></DrawerBox>)}
            </div>
          )} />
        </Stage>
      </Spec>

      <Spec id="output-cut-languages" title="The line in the four languages"
        when={<>Each language wraps inside the drawer width.</>}>
        <Views>
          <View name="output-cut-truncated-languages">
            <Stage style={{ ...row, padding: "var(--tasty-space-lg)" }}>
              {LANGS.map((lang) => <DrawerBox key={lang} lang={lang} label={"part dropped · " + lang}><OutputBlock node={TAIL} lang={lang} /></DrawerBox>)}
            </Stage>
          </View>
          <View name="output-cut-emptied-languages">
            <Stage style={{ ...row, padding: "var(--tasty-space-lg)" }}>
              {LANGS.map((lang) => <DrawerBox key={lang} lang={lang} label={"all dropped · " + lang}><OutputBlock node={EMPTIED} lang={lang} /></DrawerBox>)}
            </Stage>
          </View>
        </Views>
        <CopyTable keys={["workflow.detail.output_truncated", "workflow.detail.output_emptied"]} />
      </Spec>

      <Spec id="output-cut-amounts" title="The dropped amount"
        when={<>The amount counts in <b>1024</b>, as the 64 KiB limit does: whole bytes below 1024, then one decimal in KiB, MiB or GiB. An amount that would round to 1024.0 takes the next unit. The units are the same in every language. The CLI gives the exact bytes.</>}>
        <Stage style={{ ...row, padding: "var(--tasty-space-lg)" }}>
          {AMOUNTS.map(([label, bytes]) => <DrawerBox key={label} lang="en" label={label + " bytes"}><OutputCut dropped={bytes} /></DrawerBox>)}
        </Stage>
        <Meta specs={[["below 1024", "whole bytes, B"], ["from 1024", "one decimal, KiB · MiB · GiB"], ["translated", "no, the unit stays as it is"]]} />
      </Spec>
    </Section>
  );
}
