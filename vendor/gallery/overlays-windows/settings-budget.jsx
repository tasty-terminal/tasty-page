import React from "react";
import { BudgetSubtab } from "../../ui_kits/terminal/overlays/settings_budget.jsx";
import { bc, BUDGET_COPY } from "../../ui_kits/terminal/overlays/budget_copy.js";
import { SettingsL2Sidebar } from "../../ui_kits/terminal/overlays/settings_window.jsx";
import { Section, Spec, Stage, Meta, Note, Dont, Views, View } from "../parts/specimen.jsx";
import { HelpViews } from "../parts/settings-help.jsx";

// Tasty Gallery — Overlays · Windows › Settings › Misc › Resource budget (2026-12-10). Every frame is the live kit part
// ui_kits/terminal/overlays/settings_budget.jsx (BudgetSubtab), copy in budget_copy.js — no second copy.

const THEMES = [["Mocha", "mocha"], ["Latte", "latte"]];
const LANGS = ["en", "ko", "ja", "zh-Hans"];
const lbl = { fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-micro)", color: "var(--tasty-text-muted)" };
const noop = () => {};

// a settings content column: bg-panel, content inset space-lg (as the real page)
function BFrame({ theme, label, w = "var(--tasty-size-560)", children }) {
  return (
    <div data-theme={theme || undefined} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", minWidth: 0, maxWidth: "100%", background: "var(--tasty-bg-app)" }}>
      <span style={lbl}>{label}</span>
      <div style={{ width: w, maxWidth: "100%", boxSizing: "border-box", padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)" }}>{children}</div>
    </div>
  );
}
const stage = (children) => <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start" }}>{children}</Stage>;

const AVG = { claude: { cpu: "850m", memory: "1.2 GiB" } };
const SET = { cpu: "12", memory: "48Gi", claude_cpu: "1", claude_memory: "2Gi" };

function CopyTable({ keys }) {
  const td = { padding: "var(--tasty-space-xs) var(--tasty-space-sm)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)",
    textAlign: "left", verticalAlign: "top", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-secondary)" };
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ borderCollapse: "collapse", minWidth: "100%" }}>
        <thead><tr>{["key", ...LANGS].map((h) => <th key={h} style={{ ...td, color: "var(--tasty-text-muted)", fontWeight: "var(--tasty-font-weight-semibold)" }}>{h}</th>)}</tr></thead>
        <tbody>{keys.map((k) => (
          <tr key={k}>{[k, ...LANGS.map((l) => BUDGET_COPY[k][l])].map((c, i) => <td key={i} lang={i ? LANGS[i - 1] : undefined} style={{ ...td, fontFamily: i ? "var(--tasty-font-ui)" : "var(--tasty-font-mono)" }}>{c}</td>)}</tr>
        ))}</tbody>
      </table>
    </div>
  );
}
const settingsKeys = Object.keys(BUDGET_COPY).filter((k) => k.startsWith("settings."));

export function BudgetSection() {
  return (
    <Section id="budget" title="Settings · Misc › Resource budget">
      <Spec id="settings-budget" title="Default — no budget, nothing measured per session yet"
        when={<>A new Misc L2 subtab <b>Resource budget</b> (settings.misc.subtab.budget), <b>last</b> in the list, after Child graph, so the order the other Misc pages state stays true; the L2 filter finds it by its label. The page opens with one <b>info note</b> (the Performance apply-note recipe): lowering the budget below what is in use stops nothing that runs, and queued requests wait for room. Then two sections. <b>Machine budget</b>: CPU and Memory, both <b>empty = no limit</b>; an empty axis never makes anything wait. <b>Per-session amounts</b>: one CPU and one Memory field for each of the two session kinds, <b>Claude session</b> and <b>Codex session</b>; <b>empty = counts as 0</b>, so a session is only counted, not charged. The two empties mean opposite things, so the word after the field says which: <i>no limit</i> after a machine field, <i>counts as 0</i> after a session field. Under every field sits a <b>read-only measured line</b>: this machine's logical cores and total memory under the machine fields, the measured average of that kind's sessions under the session fields, or <i>No measurements yet</i>. A measured value never fills a field and has no button to copy it in. The accepted form of a machine field is in the HelpHint after its label; what the session amounts mean is an info note under their heading.</>}>
        {stage(<>
          {THEMES.map(([l, t]) => <BFrame key={l} theme={t} label={l + " · default · live"}><BudgetSubtab /></BFrame>)}
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
            <span style={lbl}>L2 list · Misc · Resource budget selected</span>
            <div style={{ display: "flex", height: "var(--tasty-size-240)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden" }}>
              <SettingsL2Sidebar items={["Scripts", "Task pipeline", "Anomaly detection", "Child graph", "Resource budget"]} l1="Misc" l2="Resource budget" onPick={noop} />
            </div>
          </div>
        </>)}
        <HelpViews views={LANGS.map((lang) => ({ name: "budget-cpu", lang, label: bc("settings.budget.cpu", lang), hint: bc("settings.budget.cpu_desc", lang) }))
          .concat(LANGS.map((lang) => ({ name: "budget-memory", lang, label: bc("settings.budget.memory", lang), hint: bc("settings.budget.memory_desc", lang) })))} />
        <Meta
          specs={[["L2 position", "Misc · Scripts → Task pipeline → Anomaly detection → Child graph → Resource budget"], ["note", "info glyph icon-size-sm (settings-apply-note-glyph) · caption settings-apply-note-fg · measure-md · gap 8 · settings.budget.lower_note"], ["sections", "mono micro caps heading · rows gap settings-row-gap · section gap space-xl"], ["field", "the settings number field: Input mono, right-aligned, fits its text (number-field-min-width floor), one field per axis holding the text the CLI takes"], ["empty machine field", "“no limit” after the field (settings.performance.no_limit, the app's key) · caption number-field-unit-fg"], ["empty session field", "“counts as 0” after the field (settings.budget.unset)"], ["measured line", "under the field · lead text-muted · value mono text-secondary · read only, wraps · This machine: {} logical cores / {} total · Measured average: {} · No measurements yet"], ["machine row HelpHint", "the accepted form and what empty means (cpu_desc, memory_desc)"], ["session rows", "no HelpHint · the note under the heading covers them"], ["session kind", "body text-primary over its two rows · separator between kinds"]]}
          tokens={[{ tok: "--tasty-settings-apply-note-fg", use: "note text → text-secondary", color: "var(--tasty-settings-apply-note-fg)" }, { tok: "--tasty-number-field-unit-fg", use: "no limit / counts as 0 → text-secondary", color: "var(--tasty-number-field-unit-fg)" }, { tok: "--tasty-text-muted", use: "measured lead", color: "var(--tasty-text-muted)" }, { tok: "--tasty-text-secondary", use: "measured value", color: "var(--tasty-text-secondary)" }]} />
        <Note>No new tokens. Every value above is an existing settings, number-field, apply-note or warning role.</Note>
      </Spec>

      <Spec id="settings-budget-values-and-measured" title="Values per axis · this machine · measurement unavailable"
        when={<>Each axis is set on its own: CPU only, Memory only, or both. A set field draws its text as typed and committed (cores <code>12</code>, millicores <code>1500m</code>, <code>48Gi</code>) and has nothing after it, because the unit is part of the value. The measured line stays under the field whether or not it is set. When this machine cannot be measured, the line keeps its lead and says <b>Measurement unavailable</b> in place of the value.</>}>
        {stage(<>
          <BFrame label="Mocha · CPU only (1500m)"><BudgetSubtab values={{ cpu: "1500m" }} /></BFrame>
          <BFrame theme="latte" label="Latte · Memory only (48Gi)"><BudgetSubtab values={{ memory: "48Gi" }} /></BFrame>
          <BFrame label="Mocha · both · Claude set, its averages measured"><BudgetSubtab values={SET} averages={AVG} /></BFrame>
          <BFrame theme="latte" label="Latte · this machine cannot be measured"><BudgetSubtab values={{ cpu: "8" }} measured={null} /></BFrame>
        </>)}
        <Meta specs={[["set", "text as committed · nothing after the field"], ["measured", "This machine: 16 logical cores · This machine: 62.7 GiB total (GiB with one decimal)"], ["unavailable", "This machine: Measurement unavailable (settings.budget.unmeasurable) · text-muted, no mono"], ["not added", "no button that copies a measured value · no automatic fill"]]} />
      </Spec>

      <Spec id="settings-budget-bounds" title="Bounds — over the maximum, a typo, a value that rounds to 0"
        when={<>The fields follow the one number-field rule. While the typed value is <b>over the maximum</b> (CPU 1000000m, Memory 4294967295 MiB) the field gets the <b>invalid</b> edge and the app's range line names the maximum and the value it will save; <span className="ic">Enter</span> or leaving the field saves the maximum: CPU keeps the typed notation (cores or millicores); memory is written in Mi. Text the field cannot read (a word, a unit it does not take, CPU under 1m) is <b>no warning</b>: commit keeps the last value, as in every number field. A <b>Machine budget</b> value that rounds down to <b>0 MiB</b> (under 1 MiB, or 0) is saved, with one warning line in <code>accent-warning-raised</code> under the field: a task that requests that resource cannot start. Per-session fields get no such line: 0 there is what empty already means.</>}>
        {stage(<>
          {THEMES.map(([l, t]) => <BFrame key={"over" + l} theme={t} label={l + " · CPU 2000 typed (focused, over the maximum)"}><BudgetSubtab texts={{ cpu: "2000" }} focusKey="cpu" /></BFrame>)}
          {THEMES.map(([l, t]) => <BFrame key={"zero" + l} theme={t} label={l + " · Memory 512Ki committed (rounds to 0 MiB)"}><BudgetSubtab values={{ memory: "512Ki" }} /></BFrame>)}
          <BFrame label="Mocha · CPU “4 cores” typed (focused, unreadable: no line, commit keeps the last value)"><BudgetSubtab texts={{ cpu: "4 cores" }} focusKey="cpu" /></BFrame>
          <BFrame theme="latte" label="Latte · after Enter on 2000 → committed 1000"><BudgetSubtab values={{ cpu: "1000" }} /></BFrame>
        </>)}
        <Meta specs={[["over the maximum", "before commit: invalid edge + “At most 1000000m. Value to save: 1000.” (settings.number.range_at_most) · caption number-field-note-fg"], ["commit", "Enter or blur · over → the maximum · CPU keeps the typed notation (cores → 1000, millicores → 1000000m) · memory is written in Mi (4294967295Mi) · unreadable → last value"], ["rounds to 0", "Machine budget only · after the measured line · caption accent-warning-raised · settings.budget.rounds_to_zero · the value is saved"], ["not added", "no format error line · no blocking · the settings file and IPC still refuse an over-maximum value"]]}
          tokens={[{ tok: "--tasty-number-field-note-fg", use: "range line", color: "var(--tasty-number-field-note-fg)" }, { tok: "--tasty-accent-warning-raised", use: "rounds-to-0 line", color: "var(--tasty-accent-warning-raised)" }]} />
        <Dont><b>Don't</b> clamp or correct while typing, and don't add an error line for text the field cannot read.</Dont>
      </Spec>

      <Spec id="settings-budget-another-instance" title="Another Tasty on this machine runs with a budget"
        when={<>When another live Tasty instance on this machine has a budget set, the page shows the settings <b>warning callout</b> (it shows only while that is so, so it is no fixed description and stays a callout) right under the note. It says what is true and asks nothing; the fields stay editable. The note above it is always shown.</>}>
        {stage(THEMES.map(([l, t]) => <BFrame key={l} theme={t} label={l + " · another instance has a budget"}><BudgetSubtab values={{ cpu: "8", memory: "32Gi" }} otherInstance /></BFrame>))}
        <Meta specs={[["callout", "tint-warning-bg wash · tint-warning-border edge · alertTriangle icon-size-md accent-warning-raised · caption text-secondary · measure-md"], ["place", "under the note, above Machine budget · note → callout gap space-md"], ["copy", "settings.budget.other_instance"]]}
          tokens={[{ tok: "--tasty-tint-warning-bg", use: "callout wash", color: "var(--tasty-tint-warning-bg)" }, { tok: "--tasty-tint-warning-border", use: "callout edge", color: "var(--tasty-tint-warning-border)" }]} />
      </Spec>

      <Spec id="settings-budget-sessions" title="Per-session amounts — set, empty, measured average, none yet"
        when={<>The <b>info note</b> under the section heading says what the amounts mean: one session of that kind, whoever opened it (you, or a runner agent task), counts against the budget at these amounts. It also says when a change applies: to sessions started afterward; a running session keeps the values it started with. Each kind has its own CPU and Memory field. Empty reads <b>counts as 0</b>. The measured average of that kind's sessions sits under each field, or <b>No measurements yet</b> when there is none; it never fills the field.</>}>
        {stage(THEMES.map(([l, t]) => <BFrame key={l} theme={t} label={l + " · Claude set + averages · Codex empty, none measured"}><BudgetSubtab values={{ claude_cpu: "1", claude_memory: "2Gi" }} averages={AVG} /></BFrame>))}
        <Meta specs={[["note", "settings.budget.sessions_desc + settings.budget.sessions_apply, one info note under the heading"], ["kinds", "Claude session · Codex session (two, fixed)"], ["empty", "counts as 0 (settings.budget.unset)"], ["average", "Measured average: 850m · Measured average: 1.2 GiB · No measurements yet (settings.budget.average_none)"]]} />
      </Spec>

      <Spec id="settings-budget-narrow-and-languages" title="Narrow page and the four languages"
        when={<>Each row follows the settings Row rule on its own (Settings rows at narrow widths): it stacks (label line, field under it at the row start) only when its field line does not fit beside the label column, and goes back when it fits with settings-row-stack-hysteresis 16 to spare. So one page can mix both: an empty field with “no limit” after it needs more room than a set one. The field keeps its width and the measured, range and warning lines wrap under it. The HelpHint stays on the label line of a stacked row. Long languages wrap the notes, the labels and the callout; nothing is cut.</>}>
        <Views>
          <View name="settings-budget-narrow">
            {stage(<>
              <BFrame label="Mocha · 320 · each row by the rule" w="var(--tasty-size-320)"><BudgetSubtab values={{ memory: "512Ki" }} texts={{ cpu: "2000" }} focusKey="cpu" otherInstance /></BFrame>
              <BFrame theme="latte" label="Latte · 320 · ko · each row by the rule" w="var(--tasty-size-320)"><BudgetSubtab lang="ko" averages={AVG} measured={null} /></BFrame>
            </>)}
          </View>
          <View name="settings-budget-languages">
            {stage(LANGS.map((lang, i) => <BFrame key={lang} theme={i % 2 ? "latte" : undefined} label={(i % 2 ? "Latte" : "Mocha") + " · " + lang}><BudgetSubtab lang={lang} values={{ cpu: "12", memory: "512Ki" }} averages={AVG} otherInstance /></BFrame>))}
          </View>
        </Views>
        <CopyTable keys={settingsKeys} />
      </Spec>
    </Section>
  );
}
