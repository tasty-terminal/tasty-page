import React from "react";
import { Button } from "../../../components/core/Button.jsx";
import { IconButton } from "../../../components/core/IconButton.jsx";
import { Tag } from "../../../components/core/Tag.jsx";
import { Checkbox } from "../../../components/forms/Checkbox.jsx";
import { Input } from "../../../components/forms/Input.jsx";
import { Select } from "../../../components/forms/Select.jsx";
import { DrillDown } from "../../../components/navigation/DrillDown.jsx";
import { Icon } from "../chrome.jsx";
import { useDraft } from "./settings_draft.jsx";
import { bindingKeycap, endChildEscape } from "./shared.jsx";
import { useKbpDrafts, kbpLabel, KBP_PLUGINS } from "./kb_plugins_subtab.jsx";
import { SUB_EVENTS_SAMPLE } from "./kb_sub_events_subtab.jsx";
import { subEventCopy } from "./sub_event_copy.js";

// Tasty UI kit — Settings › Keybindings › Import / Export.
// Borrows the Preset
// drill-down skeleton (list-position entry → detail with a back bar whose RIGHT
// slot holds Apply, over a diff grid) and adds three things Preset does not have:
//   • GROUP HEADERS in the diff grid (5 groups: general combos / quick-switch /
//     script bindings / plugin overrides / sub events) — a NEW axis on that table.
//     Sub events (2026-12-10): one row per slot, its value the whole slot (shortcut, action, key to send) on two
//     lines; Apply writes the slot into the Sub events subtab's draft ("keybindings.sub_events").
//   • A per-row SELECT column (partial apply — user decision §6-2).
//   (The OPTION MIGRATION card was removed 2026-10-10 b12: Win / Super now record as `option`, so an
//    option binding matches on every OS and nothing needs migrating.)
// Apply writes the selected rows into the settings window's draft (settings_draft.jsx), the same draft the
// other Keybindings subtabs read: a general, quick-switch or script row under "keybindings.bindings" (action ->
// combo, read by KeyRow), a plugin row as its imported override under "keybindings.plugins.drafts" (pluginId/cmdId,
// read by the Plugins subtab). A plugin row's Current shows the override in effect, Inherit as @source. It is
// changed when its override value differs from the imported one: no override and an explicit override with the
// same keys or source are different values. The window footer's Save commits it and Cancel drops it (same 2-stage contract as
// Preset). The preview stays after Apply and the draft outlives a tab switch, so Current shows
// the drafted combo and an applied row leaves the default Changed only view. Apply is disabled only when no row is
// selected; a file that cannot be read shows no Apply. Rendered full-bleed — it owns its own scroll.



const IE_FILE = "tasty-keybindings-2026-09-09.toml";

// The imported file's sub event slots that differ from the subtab's sample (slot index → slot).
const IE_SUB_EVENTS_IMPORTED = { 0: { keys: "ctrl+alt+1", action: "send_key", send: "q" }, 1: { keys: "ctrl+alt+pagedown", action: "next_tab" } };

const IE_GROUPS = [
  { id: "general", label: "General bindings", rows: [
    { action: "Copy", cur: "Ctrl+C", next: "Ctrl+C" },
    { action: "Paste", cur: "Ctrl+V", next: "Ctrl+V" },
    { action: "Command palette", cur: "Ctrl+Shift+P", next: "Ctrl+K" },
    { action: "Split vertical", cur: "Alt+E", next: "Ctrl+Alt+D" },
    { action: "Screenshot to clipboard", cur: "None", next: "Ctrl+Shift+4" },
    { action: "Find", cur: "Ctrl+F", next: "Ctrl+F" },
  ] },
  // §6-5: ONE ROW PER AXIS, not per slot. Slots store raw keys; the combo is
  // composed at display time, so an axis row's value is the composed range. Current is the app's tasty preset:
  // tab_switch_modifier ctrl, workspace_switch_modifier alt, category_switch_modifier ctrl+shift (presets.rs), so the
  // Workspace axis reads as Settings' Switch workspace (Alt+1).
  { id: "quickswitch", label: "Quick switch (axis summary)", rows: [
    { action: "Tab axis", cur: "Ctrl+1…0", next: "Alt+1…0", note: "10 slots follow this axis" },
    { action: "Workspace axis", cur: "Alt+1…9", next: "Alt+1…9", note: "9 slots" },
    { action: "Category axis", cur: "Ctrl+Shift+1…0", next: "Ctrl+Option+1…0", note: "10 slots" },
  ] },
  { id: "scripts", label: "Script bindings", rows: [
    { action: "deploy-staging.lua", cur: "Ctrl+Alt+1", next: "Ctrl+Alt+1" },
    { action: "rotate-logs.lua", cur: "None", next: "Ctrl+Alt+2" },
  ] },
  { id: "plugins", label: "Plugin overrides", rows: [
    // Commands of the Plugins subtab's kit plugins (kb_plugins_subtab.jsx), so an applied row shows there. ov is the
    // imported override; next is its line (kbpLabel), and cur the line of the command's manifest default.
    { action: "Stage hunk", plugin: "git-helper", cmd: "stage", ov: { mode: "custom", keys: "ctrl+alt+g" } },
    { action: "Open clipboard viewer", plugin: "clipboard-viewer", cmd: "open", ov: { mode: "custom", keys: "ctrl+shift+y" } },
    { action: "Paste last entry as plain text", plugin: "clipboard-viewer", cmd: "paste-plain", ov: { mode: "inherit", source: "clipboard.paste" } },
  ] },
  // One row per slot, all ten. sub: the slot's index; next: the imported slot. Current is the draft's slot (the Sub
  // events subtab's sample). Slots 1 and 2 change, the other eight are the same.
  { id: "subevents", label: subEventCopy("settings.keybindings.ie_group_sub_events"),
    rows: SUB_EVENTS_SAMPLE.map((slot, i) => ({
      action: subEventCopy("settings.keybindings.sub_event.slot_label", "en", i + 1).replace(/[:：]$/, ""), sub: i,
      next: IE_SUB_EVENTS_IMPORTED[i] || slot,
    })) },
];
IE_GROUPS[4].rows.forEach((r) => { r.cur = SUB_EVENTS_SAMPLE[r.sub]; });

// Two sub event slots as values: the same shortcut, action and key to send. The key counts for every action: a draft
// keeps it when the action changes, and Apply writes the whole imported slot, so a differing key is a change to show.
const ieSameSlot = (a, b) => !!a && !!b && ieKeys(a.keys) === ieKeys(b.keys) && a.action === b.action
  && (a.send || "") === (b.send || "");
const SUB_ACTION_KEY = { send_key: "action_send_key", next_tab: "action_next_tab", prev_tab: "action_prev_tab" };

// Quick-switch modifier combos (non-macOS now includes option = Win / Super: 15 combos).
const MODIFIER_COMBOS = ["Ctrl", "Alt", "Shift", "Ctrl+Alt", "Ctrl+Shift", "Alt+Shift", "Ctrl+Alt+Shift"];

// Two plugin overrides as values: absent equals only absent; otherwise the same mode and the same keys or source.
const ieKeys = (k) => (k || "").split(",").map((c) => c.replace(/\s+/g, "").toLowerCase()).filter(Boolean).join(",");
const ieSameOverride = (a, b) => {
  if (!a || !b) return !a && !b;
  if (a.mode !== b.mode) return false;
  if (a.mode === "custom") return ieKeys(a.keys) === ieKeys(b.keys);
  if (a.mode === "inherit") return a.source === b.source;
  return true;
};
// A plugin row's command in the Plugins subtab's list, and its manifest default (what applies with no override).
const ieManifest = (r) => KBP_PLUGINS.find((p) => p.id === r.plugin).commands.find((c) => c.id === r.cmd).manifest;
IE_GROUPS.forEach((g) => g.rows.forEach((r) => { if (r.plugin) { r.next = kbpLabel(r.ov); r.cur = kbpLabel(ieManifest(r)); } }));

const IE_DISCARDED = ["k8s-lens", "s3-browser"];

const mono = { fontFamily: "var(--tasty-font-mono)", fontSize: 12 };
const microCaps = { fontFamily: "var(--tasty-font-label)", fontSize: 10, textTransform: "uppercase",
  letterSpacing: "var(--tasty-letter-spacing-caps)" };

// ── Diff grid — 4 columns (select · action · current · imported) ─────────
// keycap: how a combo is drawn, the window's platform rule (bindingKeycap), so Current and Imported read the same as
// the Keybindings rows. A plugin row's line (kbpLabel) is drawn combo by combo the same way; its @source and None stay
// as they are. It changes only the drawing: the rows compare and apply their values as written.
function IeDiffTable({ groups, changedOnly, collapsed, onToggleGroup, sel, onSel, cur = (g, r) => r.cur,
  isChanged = (g, r) => (r.sub != null ? !ieSameSlot(cur(g, r), r.next) : cur(g, r) !== r.next), keycap = (v) => v }) {
  const lineKeycap = (line) => (line === "None" || line.startsWith("@") ? line : line.split(", ").map(keycap).join(", "));
  // A sub event slot: its shortcut, then the action and (Send a key) the key to send under it.
  const slotLine = (v) => (
    <span style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-label-detail-gap)" }}>
      <span>{v.keys ? lineKeycap(v.keys.split(",").map((k) => k.trim()).join(", ")) : "None"}</span>
      <span style={{ fontSize: "var(--tasty-font-size-micro)" }}>{subEventCopy("settings.keybindings.sub_event." + SUB_ACTION_KEY[v.action])}{v.action === "send_key" ? " · " + (v.send ? keycap(v.send) : "None") : v.send ? " · " + keycap(v.send) : ""}</span>
    </span>
  );
  const value = (r, v) => (r.sub != null ? slotLine(v) : r.plugin ? lineKeycap(v) : keycap(v));
  const head = { ...microCaps, color: "var(--tasty-text-muted)",
    padding: "0 var(--tasty-space-md) var(--tasty-space-sm)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" };
  const cell = { padding: "var(--tasty-space-sm) var(--tasty-space-md)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)",
    fontSize: 13, display: "flex", alignItems: "center" };
  return (
    <div style={{ display: "grid", gridTemplateColumns: "var(--tasty-kb-ie-select-column-width) minmax(0,1.6fr) 1fr 1fr", alignItems: "stretch" }}>
      <div style={{ ...head }} />
      <div style={{ ...head, textAlign: "left" }}>Action</div>
      <div style={{ ...head }}>Current</div>
      <div style={{ ...head }}>Imported</div>
      {groups.map((g) => {
        const rows = changedOnly ? g.rows.filter((r) => isChanged(g, r)) : g.rows;
        const isOpen = !collapsed[g.id];
        const on = rows.length > 0 && rows.every((r) => sel[g.id + r.action] !== false);
        return (
          <React.Fragment key={g.id}>
            {/* GROUP HEADER — a NEW axis on this table. One row spanning all four
                columns: select-all box, group name, counts, collapse chevron.
                It does NOT repeat the column headers. */}
            <div style={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)",
              padding: "var(--tasty-space-sm) var(--tasty-space-md)", background: "var(--tasty-surface-raised)",
              borderBottom: "var(--tasty-border-width) solid var(--tasty-border-strong)" }}>
              <Checkbox checked={on} onChange={() => onSel(g, !on)} aria-label={"Select all in " + g.label} />
              <button type="button" onClick={() => onToggleGroup(g.id)} style={{ border: 0, background: "transparent", cursor: "pointer",
                display: "flex", alignItems: "center", gap: 6, padding: 0 }}>
                <span style={{ display: "inline-flex", color: "var(--tasty-text-muted)" }}>
                  <Icon name={isOpen ? "chevronDown" : "chevronRight"} size={14} />
                </span>
                <span style={{ ...microCaps, color: "var(--tasty-text-secondary)" }}>{g.label}</span>
              </button>
              <span style={{ ...mono, fontSize: 11, color: "var(--tasty-text-muted)" }}>
                {g.rows.filter((r) => isChanged(g, r)).length} changed · {g.rows.length} total
              </span>
            </div>
            {isOpen && rows.map((r) => {
              const changed = isChanged(g, r);
              const key = g.id + r.action;
              return (
                <React.Fragment key={key}>
                  <div style={{ ...cell, justifyContent: "center" }}>
                    <Checkbox checked={sel[key] !== false} onChange={() => onSel(g, sel[key] === false, r)}
                      aria-label={"Apply " + r.action} />
                  </div>
                  <div style={{ ...cell, color: "var(--tasty-text-secondary)", flexDirection: "column", alignItems: "flex-start", gap: 2 }}>
                    <span>{r.action}</span>
                    {r.plugin && (
                      <span style={{ ...mono, fontSize: 10, color: "var(--tasty-text-muted)", display: "flex", alignItems: "center", gap: 5 }}>
                        <span style={{ width: "var(--tasty-status-dot-size)", height: "var(--tasty-status-dot-size)", borderRadius: "50%",
                          background: "var(--tasty-accent-agent)", flex: "none" }} />{r.plugin}
                      </span>
                    )}
                    {r.note && <span style={{ fontSize: 10, color: "var(--tasty-text-muted)" }}>{r.note}</span>}
                  </div>
                  <div style={{ ...cell, ...mono, color: "var(--tasty-text-muted)" }}>{value(r, cur(g, r))}</div>
                  <div style={{ ...cell, ...mono,
                    color: r.blocked ? "var(--tasty-accent-warning-raised)" : changed ? "var(--tasty-accent-primary-raised)" : "var(--tasty-text-muted)" }}>{value(r, r.next)}</div>
                </React.Fragment>
              );
            })}
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ── Entry (list position) — two actions, not a list ──────────────────────
// `notice` — §1: an export failure is told INLINE in the row that started it
// (success is a toast; a failure carries a retry, so it must not auto-dismiss).
function IeActionRow({ glyph, title, desc, action, notice }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)",
      padding: "var(--tasty-kb-ie-notice-inset)", borderRadius: "var(--tasty-radius)",
      background: "var(--tasty-surface-raised)", border: "var(--tasty-border-width) solid var(--tasty-border-strong)" }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-space-md)" }}>
      <span style={{ display: "inline-flex", flex: "none", marginTop: 2, color: "var(--tasty-text-muted)" }}><Icon name={glyph} size={16} /></span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, color: "var(--tasty-text-primary)" }}>{title}</div>
        <p style={{ margin: "2px 0 0", fontSize: 12, color: "var(--tasty-text-muted)", lineHeight: "var(--tasty-line-height-ui)",
          maxWidth: "var(--tasty-measure-md)" }}>{desc}</p>
      </div>
      <span style={{ flex: "none" }}>{action}</span>
      </div>
      {notice}
    </div>
  );
}

// A file picker opens as a POPUP on the settings window's own PopupManager
// (it already runs one for the shortcut-conflict confirm) — not a DrillDown
// step, because the drill-down is already spoken for by the preview, and the
// same picker serves both Export (save target) and Import (open).
// Esc (with no modifier, isCloseEscape) closes the picker alone and ends there: the Settings window under it stays open
// with its draft, as a child popup takes Esc in its own step, the same way as the window's trigger menu and rename field.
// The capture listener ends every Esc while the picker is open, a modified one included, before a host's Esc reaches the
// window (endChildEscape). A gallery frame that draws the picker inside an inert box takes no keys there.
// While it is open the picker holds the keys: it takes the focus on its first control when it opens, and Tab and
// Shift+Tab go round its own controls, so no key reaches Import…, Export… or another control behind its scrim
// (vendor/RULES.md section 4, Under a popup that holds key focus), as a window does in the kit shell (app.jsx).
// The picker holds the keys of the Settings window that opened it, not of the page around it: it takes a Tab whose
// source is inside that window (its data-settings-window box, or the subtab's own box where no window is drawn), and
// leaves a Tab from a page control outside the window (a gallery header, say) to the page. A Tab from the page body is
// the window's only while the last pointer press or focus was inside the window; after a press on the page outside it
// (a gallery heading, say) the body's Tab is the page's. While it is open the window's content behind it is inert, as
// the kit shell's background is behind a window, so a Tab the page moves on never lands on a control behind the picker.
// A picker that closes, by Esc, Cancel, close or a pick, gives the focus back to the control that had it when the picker
// opened (Import…, Export…, Choose another file, Choose another location…) while that control is still on the page and
// the focus has not moved elsewhere, so it does not fall to the page body under the Settings window.
const IE_FOCUSABLE = "a[href], button, input, select, textarea, [tabindex]";
const ieStops = (root) => Array.from(root.querySelectorAll(IE_FOCUSABLE))
  .filter((el) => el.tabIndex >= 0 && !el.disabled && el.getClientRects().length > 0);
function IePickerPopup({ mode, onClose, onPick }) {
  const ref = React.useRef(null);
  const close = React.useRef(onClose);
  close.current = onClose;
  React.useEffect(() => {
    const opener = document.activeElement;
    const host = ref.current?.closest("[data-settings-window]") ?? ref.current?.parentElement;
    let lastIn = true; // the picker opens from inside the window
    const mark = (e) => { lastIn = e.target instanceof Node && !!host?.contains(e.target); };
    const inHost = (t) => (t instanceof Node && t !== document.body && t !== document.documentElement ? !!host?.contains(t) : lastIn);
    const behind = [];
    for (let el = ref.current; el && el !== host && el.parentElement; el = el.parentElement) {
      for (const sib of el.parentElement.children) if (sib !== el && !sib.inert) { sib.inert = true; behind.push(sib); }
    }
    if (!ref.current?.closest("[inert]")) ieStops(ref.current)[0]?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (ref.current?.closest("[inert]")) return;
      if (e.key === "Tab" && inHost(e.target)) {
        const stops = ieStops(ref.current);
        e.preventDefault();
        if (stops.length === 0) return;
        const at = stops.indexOf(document.activeElement);
        const to = e.shiftKey ? (at <= 0 ? stops.length - 1 : at - 1) : (at < 0 || at === stops.length - 1 ? 0 : at + 1);
        stops[to].focus({ preventScroll: true });
        return;
      }
      endChildEscape(e, () => close.current());
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", mark, true);
    window.addEventListener("focusin", mark, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", mark, true);
      window.removeEventListener("focusin", mark, true);
      for (const el of behind) el.inert = false;
      const at = document.activeElement;
      const lost = !at || at === document.body || !at.isConnected;
      if (lost && opener instanceof HTMLElement && opener !== document.body && opener.isConnected && !opener.closest("[inert]")) {
        opener.focus({ preventScroll: true });
      }
    };
  }, []);
  return (
    <div ref={ref} style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center",
      background: "var(--tasty-scrim-bg)", zIndex: 3 }}>
      <div style={{ width: 420, background: "var(--tasty-bg-panel)", borderRadius: "var(--tasty-radius)",
        border: "var(--tasty-border-width) solid var(--tasty-border-frame)", boxShadow: "var(--tasty-shadow-modal)", overflow: "hidden" }}>
        <div style={{ display: "flex", alignItems: "center", height: "var(--tasty-titlebar-height)", padding: "0 var(--tasty-space-sm) 0 var(--tasty-space-md)",
          background: "var(--tasty-bg-app)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
          <span style={{ fontSize: 12, color: "var(--tasty-titlebar-fg)" }}>{mode === "export" ? "Export to…" : "Open keybinding file"}</span>
          <span style={{ marginLeft: "auto" }}><IconButton size="sm" aria-label="Close" onClick={onClose}><Icon name="close" size={16} /></IconButton></span>
        </div>
        <div style={{ padding: "var(--tasty-space-md)", display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)" }}>
          <p style={{ margin: 0, fontSize: 12, color: "var(--tasty-text-muted)", lineHeight: "var(--tasty-line-height-ui)" }}>
            The in-app file picker view mounts here — its own design is unchanged; only this placement is new.
          </p>
          <Input block value={"~/tasty/" + IE_FILE} readOnly />
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
            <Button variant="primary" size="sm" onClick={onPick}>{mode === "export" ? "Save" : "Open"}</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// `variant` drives the specimen states: "ready" (entry), "detail", "failed", "exportfailed". Gallery frames outside a
// SettingsWindow seed the rest: seedBindings (keybindings.bindings already applied), seedSel (row selection by
// group id + action, false = unselected) and changedOnly (the filter's first value). os: the platform the Settings window draws
// keycaps for (its keyOs), so the preview draws combos as the window's Keybindings rows do (bindingKeycap); without it they are drawn by the
// rule for platforms other than macOS, as bindingKeycap draws a combo given no os.
function KbImportExportSubtab({ variant = "ready", onFlash, failLine = 1, failCause = "readonly", osError = "os error 28: No space left on device",
                                seedBindings = null, seedSel = null, changedOnly: changedOnly0 = true, os }) {
  const [view, setView] = React.useState(variant === "ready" || variant === "exportfailed" ? "list" : "detail");
  const [picker, setPicker] = React.useState(null);
  // An import pick swaps the screen: the control that opened the picker (Import…, Choose another file) leaves the page
  // with the old screen, so the picker has nothing to give the focus back to. The focus goes to the new screen's Back
  // instead, its first control, so it stays in the Settings window and does not fall to the page body.
  // Back swaps the screen the other way and takes itself off the page, so the focus goes to the list's Import…, the
  // control that leads back to the screen just left. A picker opened from a failure card leaves the card in place
  // until a pick, so Esc, Cancel or close gives the focus back to the card's button. An export picked from the export
  // failure card, or its Try again, clears the card, and the focus goes to the row's Export….
  const rootRef = React.useRef(null);
  const focusBack = React.useRef(false);
  const focusTo = React.useRef(null);
  React.useEffect(() => {
    if (focusTo.current && !picker) {
      const el = rootRef.current?.querySelector(`[data-ie-action="${focusTo.current}"]`);
      if (el && !el.disabled) { focusTo.current = null; el.focus({ preventScroll: true }); }
    }
    if (!focusBack.current || picker || view !== "detail") return;
    focusBack.current = false;
    rootRef.current?.querySelector(".tasty-drilldown__backbar button")?.focus({ preventScroll: true });
  });
  const [changedOnly, setChangedOnly] = React.useState(changedOnly0);
  const [collapsed, setCollapsed] = React.useState({});
  const [sel, setSel] = React.useState(seedSel || {});
  const [failed, setFailed] = React.useState(variant === "failed");
  const [exportError, setExportError] = React.useState(variant === "exportfailed" ? "~/tasty/" + IE_FILE : null);
  // The window's keybinding draft, shared with the other Keybindings subtabs. Outside a SettingsWindow (a gallery
  // specimen on its own) it is the subtab's own state.
  const [bindings, setBindings] = useDraft("keybindings.bindings", seedBindings || {});
  // The Plugins subtab's draft, with its Save step, so Save keeps an applied plugin row without that subtab opened.
  const [, pluginDrafts, setPluginDrafts] = useKbpDrafts();
  // The Sub events subtab's draft, so an applied slot shows there and Save keeps it.
  const [subSlots, setSubSlots] = useDraft("keybindings.sub_events", SUB_EVENTS_SAMPLE);
  const pluginKey = (r) => r.plugin + "/" + r.cmd;
  const cur = (g, r) => {
    if (r.sub != null) return subSlots[r.sub];
    if (!r.plugin) return bindings[r.action] ?? r.cur;
    // The override in effect: the draft's (which starts from the saved one), else the manifest default.
    return kbpLabel(pluginDrafts[pluginKey(r)] ?? ieManifest(r));
  };
  const onSel = (g, next, row) => setSel((s) => {
    const c = { ...s };
    (row ? [row] : g.rows).forEach((r) => { c[g.id + r.action] = next; });
    return c;
  });

  const total = IE_GROUPS.reduce((n, g) => n + g.rows.length, 0);
  // A plugin row compares override values, not lines: the draft's override (none when absent) against the imported one.
  const isChanged = (g, r) => (r.sub != null ? !ieSameSlot(cur(g, r), r.next)
    : r.plugin ? !ieSameOverride(pluginDrafts[pluginKey(r)], r.ov) : cur(g, r) !== r.next);
  const changed = IE_GROUPS.reduce((n, g) => n + g.rows.filter((r) => isChanged(g, r)).length, 0);
  const picked = IE_GROUPS.reduce((n, g) => n + g.rows.filter((r) => sel[g.id + r.action] !== false).length, 0);
  // Apply writes every selected row: a general row's imported combo, a plugin row's imported override as it is, so a
  // plugin row with no override gains one even when its keys are the manifest's.
  const toApply = IE_GROUPS.flatMap((g) => g.rows.filter((r) => sel[g.id + r.action] !== false));
  const apply = () => {
    setBindings((b) => ({ ...b, ...Object.fromEntries(toApply.filter((r) => !r.plugin && r.sub == null).map((r) => [r.action, r.next])) }));
    const slots = toApply.filter((r) => r.sub != null);
    if (slots.length) setSubSlots((list) => list.map((x, i) => (slots.find((r) => r.sub === i) || { next: x }).next));
    setPluginDrafts((d) => ({ ...d, ...Object.fromEntries(toApply.filter((r) => r.plugin)
      .map((r) => [pluginKey(r), r.ov])) }));
    onFlash && onFlash("Applied to draft — press Save to commit");
  };

  const detail = failed ? (
    // §6-6 — a broken file is a fact about the thing you were looking at, so it
    // is told INLINE in the detail area, not as a toast or a popup.
    <div style={{ padding: "var(--tasty-space-lg)" }}>
      <div style={{ borderRadius: "var(--tasty-radius)", padding: "var(--tasty-kb-ie-notice-inset)",
        background: "var(--tasty-tint-danger-bg)",
        border: "var(--tasty-border-width) solid var(--tasty-tint-danger-border)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", color: "var(--tasty-accent-danger-raised)", fontSize: 13, fontWeight: 600 }}>
          <Icon name="alertCircle" size={16} /><span>This file can't be read as keybindings</span>
        </div>
        <p style={{ margin: "4px 0 0", fontSize: 12, color: "var(--tasty-text-secondary)", maxWidth: "var(--tasty-measure-md)", lineHeight: "var(--tasty-line-height-ui)" }}>
          <span style={mono}>~/Downloads/settings.json</span> — expected a keybinding export (TOML, a <span style={mono}>[keybindings]</span> table);
          {/* §3 — no line number: the clause is REPLACED, not dropped. The middle
              sentence always says why; the outer sentences never change. */}
          {failLine ? <> parsing stopped at line {failLine}.</> : <> the file isn't TOML.</>} Nothing was changed.
        </p>
        <div style={{ marginTop: "var(--tasty-space-sm)" }}>
          <Button variant="secondary" size="sm" onClick={() => setPicker("import")}>Choose another file</Button>
        </div>
      </div>
    </div>
  ) : (
    <div className="tasty-scroll" style={{ flex: 1, minHeight: 0, overflow: "auto", padding: "var(--tasty-space-lg)",
      display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)" }}>
      <p style={{ margin: 0, fontSize: 12, color: "var(--tasty-text-muted)", lineHeight: "var(--tasty-line-height-ui)", maxWidth: "var(--tasty-measure-lg)" }}>
        <span style={mono}>{IE_FILE}</span> — <b style={{ color: "var(--tasty-text-secondary)" }}>{changed}</b> of {total} bindings change,
        {" "}<b style={{ color: "var(--tasty-text-secondary)" }}>{picked}</b> selected. <b>Apply</b> writes the selected rows into the draft;
        nothing is saved until you press <b style={{ color: "var(--tasty-text-secondary)" }}>Save</b>.
      </p>
      {/* Discarded plugin overrides — INFORMATION, not a warning: nothing is
          wrong and there is nothing to do. Above the table because it explains
          what the table does NOT contain. */}
      <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-space-sm)", fontSize: 12, color: "var(--tasty-text-muted)" }}>
        <span style={{ display: "inline-flex", flex: "none", marginTop: 1 }}><Icon name="helpCircle" size={14} /></span>
        <span>{IE_DISCARDED.length} plugin overrides were dropped — those plugins aren't installed here
          (<span style={mono}>{IE_DISCARDED.join(", ")}</span>).</span>
      </div>
      <IeDiffTable groups={IE_GROUPS} changedOnly={changedOnly} collapsed={collapsed} keycap={(v) => bindingKeycap(v, os)}
        onToggleGroup={(id) => setCollapsed((c) => ({ ...c, [id]: !c[id] }))} sel={sel} onSel={onSel} cur={cur} isChanged={isChanged} />
    </div>
  );

  return (
    <div ref={rootRef} style={{ position: "relative", flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
      <DrillDown
        view={view}
        title="Import keybindings"
        onBack={() => { focusTo.current = "import"; setView("list"); }}
        actions={!failed && (
          <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
            <Button variant="ghost" size="sm" onClick={() => setChangedOnly((v) => !v)}>
              {changedOnly ? "Show all " + total : "Changed only"}
            </Button>

            <Button variant="primary" size="sm" disabled={picked === 0} onClick={apply}>Apply</Button>
          </div>
        )}
        detail={detail}
      >
        <div style={{ padding: "var(--tasty-space-md) var(--tasty-space-lg)", display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)" }}>
          <p style={{ margin: 0, fontSize: 12, color: "var(--tasty-text-muted)", lineHeight: "var(--tasty-line-height-ui)", maxWidth: "var(--tasty-measure-md)" }}>
            Move your whole keybinding configuration between machines. Importing never applies straight away —
            you see what changes first.
          </p>
          <IeActionRow glyph="download" title="Export"
            desc={subEventCopy("settings.keybindings.ie_export_desc")}
            action={<Button variant="secondary" size="sm" data-ie-action="export" disabled={!!exportError} onClick={() => setPicker("export")}>Export…</Button>}
            notice={exportError && (<>
              <div style={{ borderRadius: "var(--tasty-radius)", padding: "var(--tasty-kb-ie-notice-inset)",
                background: "var(--tasty-tint-danger-bg)",
                border: "var(--tasty-border-width) solid var(--tasty-tint-danger-border)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", color: "var(--tasty-accent-danger-strong)", fontSize: 13, fontWeight: 600 }}>
                  <span style={{ display: "inline-flex", color: "var(--tasty-accent-danger-raised)" }}><Icon name="alertCircle" size={16} /></span><span>The export wasn't written</span>
                </div>
                <p style={{ margin: "4px 0 0", fontSize: 12, color: "var(--tasty-text-on-active)", maxWidth: "var(--tasty-measure-md)", lineHeight: "var(--tasty-line-height-ui)" }}>
                  {/* The middle clause comes from a FIXED set; an unknown cause falls
                      back to "the write didn't finish." and the OS string goes on its
                      own muted line below — never spliced into the sentence. */}
                  <span style={mono}>{exportError}</span> — {failCause === "readonly" ? "the folder is read-only."
                    : failCause === "denied" ? "you don't have permission to write there."
                      : failCause === "space" ? "the disk is full."
                        : "the write didn't finish."} Nothing was written.
                </p>
                {failCause === "other" && osError && (
                  <div style={{ ...mono, marginTop: "var(--tasty-space-xs)", fontSize: 11, color: "var(--tasty-text-on-active)",
                    overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "var(--tasty-measure-md)" }} title={osError}>{osError}</div>
                )}
              </div>
              {/* The actions sit under the tint, on the card's own raised ground: Button has
                  contracts for raised (ground="raised"), none for a tint host. */}
              <div style={{ display: "flex", gap: "var(--tasty-space-sm)" }}>
                <Button variant="secondary" ground="raised" size="sm" onClick={() => { focusTo.current = "export"; setExportError(null); }}>Try again</Button>
                <Button variant="ghost" ground="raised" size="sm" onClick={() => setPicker("export")}>Choose another location…</Button>
              </div>
            </>)} />
          <IeActionRow glyph="file" title="Import"
            desc="Reads a keybinding file and shows the changes against your current bindings before anything is written."
            action={<Button variant="primary" size="sm" data-ie-action="import" onClick={() => setPicker("import")}>Import…</Button>} />
        </div>
      </DrillDown>
      {picker && (
        <IePickerPopup mode={picker} onClose={() => setPicker(null)} onPick={() => {
          const m = picker; setPicker(null);
          // §6-7 — export feedback is the window's own TOAST carrying the
          // resolved path; there is no result screen to return to.
          if (m === "export") {
            if (exportError) { focusTo.current = "export"; setExportError(null); }
            onFlash && onFlash("Exported to ~/tasty/" + IE_FILE);
          } else { focusBack.current = true; setFailed(false); setView("detail"); }
        }} />
      )}
    </div>
  );
}

export { KbImportExportSubtab, IeDiffTable, IeActionRow, IePickerPopup, IE_GROUPS, IE_FILE, IE_DISCARDED, MODIFIER_COMBOS };
