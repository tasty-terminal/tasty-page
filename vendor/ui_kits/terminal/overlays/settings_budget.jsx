import React from "react";
import * as DSA from "../../../components/index.js";
import { useDraft } from "./settings_draft.jsx";
import { bc } from "./budget_copy.js";

// Tasty UI kit — Settings › Misc › Resource budget (2026-12-10).
// L2 order under Misc: Scripts → Task pipeline → Anomaly detection → Child graph → Resource budget (last, so the
// order the other Misc pages state stays true). The L2 label is settings.misc.subtab.budget; the L2 filter finds it.
// One page = the apply note (lowering the budget never stops running work) · the warning callout when another Tasty
// on this machine runs with a budget · Machine budget (CPU, Memory) · Per-session amounts (Claude session, Codex
// session; CPU and Memory each).
// Every field is the settings number field (number-field-*) holding the text the CLI takes, so one field per axis:
//   CPU     cores (2, 0.5) or millicores (1500m) · at most 1000000m
//   Memory  Ki / Mi / Gi / Ti (base 1024) or bytes · at most 4294967295 MiB
// No clamp while typing; Enter / blur commits, clamping to the maximum (CPU keeps the typed notation; memory is
// written in Mi). Text the field cannot read (a typo, CPU under
// 1m) is no warning: commit keeps the last value, as every number field. Over the maximum: the invalid edge and the
// app's range line (settings.number.range_at_most) until commit. A Machine budget value that rounds down to 0 MiB
// (or is 0) gets one warning line: it is saved, and a task that requests that resource cannot start.
// Empty is a value: Machine budget empty = no limit (settings.performance.no_limit after the field, as Performance's
// -1); Per-session empty = counts as 0 (settings.budget.unset after the field). The two read differently on purpose.
// Measured values are read only, under their field, and never fill it: "This machine: …" / "Measurement
// unavailable" under a machine field, "Measured average: …" / "No measurements yet" under a session field.

const CPU_MAX_M = 1000000;
const MEM_MAX_MIB = 4294967295;
const MEM_SUFFIX = { Ki: 1 / 1024, Mi: 1, Gi: 1024, Ti: 1024 * 1024 };

// text → { m } (millicores) | { mib } | null when the field cannot read it. "" is empty, not an error.
function parseCpu(t) {
  const s = String(t).trim();
  let m = null;
  if (/^\d+m$/.test(s)) m = parseInt(s, 10);
  else if (/^\d+(\.\d+)?$/.test(s)) m = Math.floor(parseFloat(s) * 1000);
  return m === null || m < 1 ? null : { m, cores: !s.endsWith("m") };
}
function parseMem(t) {
  const s = String(t).trim();
  const x = /^(\d+)(Ki|Mi|Gi|Ti)?$/.exec(s);
  if (!x) return null;
  const n = parseInt(x[1], 10);
  return { mib: Math.floor(x[2] ? n * MEM_SUFFIX[x[2]] : n / (1024 * 1024)), suffix: x[2] || "" };
}
// the value commit saves at the maximum: CPU keeps the typed notation; memory is written in Mi
function cpuClampText(p) { return p.cores ? String(CPU_MAX_M / 1000) : CPU_MAX_M + "m"; }
function memClampText() { return MEM_MAX_MIB + "Mi"; }

const AXES = [
  { axis: "cpu", parse: parseCpu, over: (p) => p.m > CPU_MAX_M, max: () => CPU_MAX_M + "m", clamp: cpuClampText, zero: () => false },
  { axis: "memory", parse: parseMem, over: (p) => p.mib > MEM_MAX_MIB, max: () => MEM_MAX_MIB + "Mi", clamp: memClampText, zero: (p) => p.mib === 0 },
];
const SESSIONS = [{ id: "claude", key: "settings.budget.claude_session" }, { id: "codex", key: "settings.budget.codex_session" }];
// committed values: "" = empty (no limit / counts as 0)
const BUDGET_DEFAULTS = { cpu: "", memory: "", claude_cpu: "", claude_memory: "", codex_cpu: "", codex_memory: "" };

const cap = { margin: 0, fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-muted)", maxWidth: "var(--tasty-measure-md)", textWrap: "pretty", overflowWrap: "anywhere" };
const head = { fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-micro)", textTransform: "uppercase", letterSpacing: "var(--tasty-letter-spacing-caps)", color: "var(--tasty-text-muted)" };
const sep = <div style={{ height: "var(--tasty-border-width)", background: "var(--tasty-separator)" }} />;

// A token in px on el, or the fallback on a page without the token sheet (graph_view.jsx does the same).
const tokPx = (el, name, fallback) => {
  if (!el || typeof getComputedStyle === "undefined") return fallback;
  const v = parseFloat(getComputedStyle(el).getPropertyValue(name));
  return Number.isFinite(v) ? v : fallback;
};
// The settings Row rule (Overlays · Windows › Settings rows at narrow widths), row by row: a row stacks when its
// control's natural width does not fit in content − label column − label gap, and goes back only when it fits with
// settings-row-stack-hysteresis to spare. The control's natural width is the field line's: the field's own width (an
// empty sizer with the field's width rule and no cap) + number-field-unit-gap + the word after it. The drawn line is
// capped instead (see BField), and the measured, range and warning lines wrap and never decide.
function useRowStack(rowRef, fitRef) {
  const [st, setSt] = React.useState(false);
  React.useLayoutEffect(() => {
    const row = rowRef.current, fit = fitRef.current;
    if (!row || !fit || typeof ResizeObserver === "undefined") return undefined;
    const check = () => {
      const room = row.clientWidth - tokPx(row, "--tasty-settings-label-width", 150) - tokPx(row, "--tasty-settings-label-gap", 16);
      const sizer = fit.querySelector("[data-budget-field-sizer]"), after = fit.querySelector("[data-budget-field-after]");
      const need = (sizer ? sizer.offsetWidth : fit.offsetWidth) + (after ? tokPx(row, "--tasty-number-field-unit-gap", 8) + after.offsetWidth : 0);
      const spare = tokPx(row, "--tasty-settings-row-stack-hysteresis", 16);
      setSt((was) => (was ? need + spare > room : need > room));
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(row); ro.observe(fit);
    const sizer = fit.querySelector("[data-budget-field-sizer]");
    if (sizer) ro.observe(sizer);
    return () => ro.disconnect();
  }, [rowRef, fitRef]);
  return st;
}
// one settings Row: label column · control, stacked by useRowStack when the control does not fit beside the label.
// The first child is the field line the rule measures.
function BRow({ label, caption, field, children }) {
  const rowRef = React.useRef(null), fitRef = React.useRef(null);
  const stacked = useRowStack(rowRef, fitRef);
  const labelCol = "var(--tasty-settings-label-width)";
  return (
    <div ref={rowRef} data-settings-row-stacked={stacked ? "" : undefined} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-settings-row-caption-gap)", minWidth: 0 }}>
      <div style={{ display: "flex", flexDirection: stacked ? "column" : "row", alignItems: stacked ? "stretch" : "flex-start", gap: stacked ? "var(--tasty-settings-row-stack-gap)" : "var(--tasty-settings-label-gap)", minHeight: "var(--tasty-settings-row-min-height)", minWidth: 0 }}>
        <span style={{ flex: "none", width: stacked ? "auto" : labelCol, minHeight: stacked ? undefined : "var(--tasty-control-height)", display: "flex", alignItems: "center", fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-secondary)", overflowWrap: "anywhere" }}>{label}</span>
        <span style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "var(--tasty-space-xs)", minWidth: 0 }}>
          <span ref={fitRef} style={{ display: "flex", minWidth: 0, maxWidth: "100%" }}>{field}</span>
          {children}
        </span>
      </div>
      {caption}
    </div>
  );
}

// the number field holding CLI text; after = the static word after it (no limit / counts as 0), muted only by role.
// Drawn as the settings number field (Settings › Performance): the field fits its text and is capped at the control
// column (max-width 100%, flex none), the word after it never breaks inside (nowrap) and drops under the field when the
// line is too narrow. The sizer is empty and out of flow: it keeps the uncapped width for the row rule, inside a wrapper
// as wide as the field line that clips it, so a long entry never widens the settings content's scroll area.
function BField({ text, after, invalid, focused, onChange, onCommit, label }) {
  const { Input } = DSA;
  const n = Math.max(String(text).length, 1) + 1;
  const w = "max(var(--tasty-number-field-min-width), calc(" + n + "ch + 2 * var(--tasty-input-padding-x) + 2 * var(--tasty-border-width)))";
  return (
    <span style={{ position: "relative", display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: "var(--tasty-number-field-unit-gap)", rowGap: "var(--tasty-space-xs)", minWidth: 0, maxWidth: "100%" }}>
      <span aria-hidden="true" style={{ position: "absolute", top: 0, left: 0, width: "100%", height: 0, overflow: "hidden", visibility: "hidden", pointerEvents: "none" }}>
        <span data-budget-field-sizer="" style={{ display: "block", height: 0, width: w }} />
      </span>
      <span style={{ display: "inline-flex", flex: "none", maxWidth: "100%", width: w }}>
        <Input block mono value={text} invalid={invalid} focused={focused} aria-label={label}
          onChange={(e) => onChange && onChange(e.target.value)} onBlur={() => onCommit && onCommit()}
          onKeyDown={(e) => { if (e.key === "Enter" && onCommit) onCommit(); }} inputStyle={{ textAlign: "right" }} />
      </span>
      {after && <span data-budget-field-after="" style={{ fontFamily: "var(--tasty-font-ui)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-number-field-unit-fg)", whiteSpace: "nowrap" }}>{after}</span>}
    </span>
  );
}

// a read-only measured line under a field: lead in text-muted, value in mono text-secondary (wraps, never cut)
function Measured({ lead, value, none }) {
  return (
    <span data-budget-measured={none ? "none" : "value"} style={{ fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-muted)", maxWidth: "var(--tasty-measure-md)", overflowWrap: "anywhere" }}>
      {lead && <>{lead} </>}
      {none ? <span>{none}</span> : <span style={{ fontFamily: "var(--tasty-font-mono)", color: "var(--tasty-text-secondary)" }}>{value}</span>}
    </span>
  );
}

const Line = ({ warn, children }) => (
  <span role="status" style={{ fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", color: warn ? "var(--tasty-accent-warning-raised)" : "var(--tasty-number-field-note-fg)", maxWidth: "var(--tasty-measure-md)", overflowWrap: "anywhere" }}>{children}</span>
);

// The settings warning callout (Terminal › TUI, Webhook): tint-warning wash and edge, alertTriangle, text-secondary.
function BudgetWarn({ children }) {
  const { Icon } = DSA;
  return (
    <div role="note" style={{ display: "flex", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-sm) var(--tasty-space-md)", borderRadius: "var(--tasty-radius)", maxWidth: "var(--tasty-measure-md)", boxSizing: "border-box",
      border: "var(--tasty-border-width) solid var(--tasty-tint-warning-border)", background: "var(--tasty-tint-warning-bg)" }}>
      <span style={{ display: "inline-flex", flex: "none", height: "calc(var(--tasty-font-size-caption) * var(--tasty-line-height-ui))", alignItems: "center", color: "var(--tasty-accent-warning-raised)" }}><Icon name="alertTriangle" size="var(--tasty-icon-size-md)" /></span>
      <p style={{ margin: 0, fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-secondary)", lineHeight: "var(--tasty-line-height-ui)" }}>{children}</p>
    </div>
  );
}

// values: committed text per key (BUDGET_DEFAULTS = all empty). texts: typed, uncommitted text per key. focusKey: the
// field painted focused. measured: { cores, memory } of this machine, or null = Measurement unavailable.
// averages: { claude: { cpu, memory } | null, codex: … }, a missing axis or null kind = No measurements yet.
// otherInstance: another Tasty on this machine runs with a budget set.
function BudgetSubtab({ lang = "en", values, texts, focusKey, measured = { cores: "16", memory: "62.7 GiB" }, averages = {}, otherInstance = false, width, onDraft }) {
  const { Icon } = DSA;
  const [vals, setVals] = useDraft("misc.budget", () => Object.assign({}, BUDGET_DEFAULTS, values));
  const [txt, setTxt] = React.useState(() => Object.assign({}, texts));
  const textOf = (k) => (txt[k] !== undefined ? txt[k] : vals[k]);
  const commit = (k, ax) => {
    const t = String(textOf(k)).trim();
    const p = t === "" ? null : ax.parse(t);
    if (t === "" || p) setVals((s) => { const n = Object.assign({}, s, { [k]: t === "" ? "" : ax.over(p) ? ax.clamp(p) : t }); onDraft && onDraft(n); return n; });
    setTxt((s) => { const n = Object.assign({}, s); delete n[k]; return n; });
  };
  // one row: the field line (what the row rule measures), then the read-only line and the range / warning lines
  const fieldRow = (k, ax, rowLabel, label, emptyWord, zeroWarn, under, caption) => {
    const t = textOf(k);
    const p = String(t).trim() === "" ? null : ax.parse(t);
    const over = !!p && ax.over(p);
    return (
      <BRow key={k} label={rowLabel} caption={caption}
        field={<BField text={t} label={label} invalid={over} focused={focusKey === k} after={String(t).trim() === "" ? emptyWord : null}
          onChange={(x) => setTxt((s) => Object.assign({}, s, { [k]: x }))} onCommit={() => commit(k, ax)} />}>
        {under}
        {over && <Line>{bc("settings.number.range_at_most", lang, ax.max(), ax.clamp(p))}</Line>}
        {zeroWarn && !!p && ax.zero(p) && <Line warn>{bc("settings.budget.rounds_to_zero", lang)}</Line>}
      </BRow>
    );
  };
  const noLimit = bc("settings.performance.no_limit", lang);
  const machine = [
    { k: "cpu", ax: AXES[0], label: bc("settings.budget.cpu", lang), desc: bc("settings.budget.cpu_desc", lang),
      m: measured ? bc("settings.budget.measured_cores", lang, measured.cores) : null },
    { k: "memory", ax: AXES[1], label: bc("settings.budget.memory", lang), desc: bc("settings.budget.memory_desc", lang),
      m: measured ? bc("settings.budget.measured_memory", lang, measured.memory) : null },
  ];
  return (
    <div lang={lang} data-settings-page="budget" style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xl)", width: width || "100%", maxWidth: "var(--tasty-settings-content-max-width)", minWidth: 0 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)", minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-settings-apply-note-gap)", maxWidth: "var(--tasty-measure-md)" }}>
          <span style={{ display: "inline-flex", flex: "none", height: "calc(var(--tasty-font-size-caption) * var(--tasty-line-height-ui))", alignItems: "center", color: "var(--tasty-settings-apply-note-glyph)" }}><Icon name="info" size="var(--tasty-icon-size-sm)" /></span>
          <p style={{ margin: 0, fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-settings-apply-note-fg)", textWrap: "pretty" }}>{bc("settings.budget.lower_note", lang)}</p>
        </div>
        {otherInstance && <BudgetWarn>{bc("settings.budget.other_instance", lang)}</BudgetWarn>}
      </div>
      <section aria-label={bc("settings.budget.machine_section", lang)} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-settings-row-gap)", minWidth: 0 }}>
        <div style={head}>{bc("settings.budget.machine_section", lang)}</div>
        {machine.map((r, i) => (
          <React.Fragment key={r.k}>{i > 0 && sep}
            {fieldRow(r.k, r.ax, r.label, r.label, noLimit, true,
              <Measured lead={bc("settings.budget.measured", lang)} value={r.m} none={r.m ? null : bc("settings.budget.unmeasurable", lang)} />,
              <p style={cap}>{r.desc}</p>)}
          </React.Fragment>
        ))}
      </section>
      <section aria-label={bc("settings.budget.sessions_section", lang)} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-settings-row-gap)", minWidth: 0 }}>
        <div style={head}>{bc("settings.budget.sessions_section", lang)}</div>
        <p style={cap}>{bc("settings.budget.sessions_desc", lang)} {bc("settings.budget.sessions_apply", lang)}</p>
        {SESSIONS.map((ses, si) => (
          <React.Fragment key={ses.id}>{si > 0 && sep}
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", minWidth: 0 }}>
              <span style={{ fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-primary)", overflowWrap: "anywhere" }}>{bc(ses.key, lang)}</span>
              {AXES.map((ax) => {
                const k = ses.id + "_" + ax.axis;
                const avg = averages[ses.id] && averages[ses.id][ax.axis];
                const label = bc("settings.budget." + ax.axis, lang);
                return fieldRow(k, ax, label, bc(ses.key, lang) + " — " + label, bc("settings.budget.unset", lang), false,
                  avg ? <Measured lead={bc("settings.budget.average", lang)} value={avg} /> : <Measured none={bc("settings.budget.average_none", lang)} />);
              })}
            </div>
          </React.Fragment>
        ))}
      </section>
    </div>
  );
}

export { BudgetSubtab, BUDGET_DEFAULTS, parseCpu, parseMem, CPU_MAX_M, MEM_MAX_MIB };
