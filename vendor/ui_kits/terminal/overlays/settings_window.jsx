import React from "react";
import { Button } from "../../../components/core/Button.jsx";
import { Icon as DsIcon } from "../../../components/core/Icon.jsx";
import { IconButton } from "../../../components/core/IconButton.jsx";
import { Kbd } from "../../../components/core/Kbd.jsx";
import { Tag } from "../../../components/core/Tag.jsx";
import { ListCtrl } from "../../../components/data/ListCtrl.jsx";
import { HelpHint } from "../../../components/feedback/HelpHint.jsx";
import { Checkbox } from "../../../components/forms/Checkbox.jsx";
import { Input } from "../../../components/forms/Input.jsx";
import { keyEventValue } from "../../../components/forms/KeyRecorder.jsx";
import { Select } from "../../../components/forms/Select.jsx";
import { Switch } from "../../../components/forms/Switch.jsx";
import { DrillDown } from "../../../components/navigation/DrillDown.jsx";
import { ic, Icon } from "../chrome.jsx";
import { FileDetectorsPane, FileHandlersPane } from "./file_handlers.jsx";
import { KbPluginsSubtab, KBP_RECORD_LABELS } from "./kb_plugins_subtab.jsx";
import { KbSubEventsSubtab, SUB_EVENTS_SAMPLE } from "./kb_sub_events_subtab.jsx";
import { subEventCopy } from "./sub_event_copy.js";
import { MacPermissionsPane } from "./macos_permissions.jsx";
import { AnomalySubtab } from "./settings_anomaly.jsx";
import { BudgetSubtab } from "./settings_budget.jsx";
import { Scrim, bindingKeycap, endChildEscape } from "./shared.jsx";
import { HubThemes, HubThemesDemo, swatchColors } from "./hub_themes.jsx";
import { SettingsTitleBarLinux } from "./settings_titlebar_linux.jsx";
import { ChildGraphSettings } from "./child_graph.jsx";
import { DraftContext, useDraft, useDraftStore } from "./settings_draft.jsx";
import { HubPageDemo } from "./settings_hub.jsx";
import { KbShareEntry, ShareFilePage } from "./settings_share.jsx";
import { WindowToast } from "./settings_share_parts.jsx";
import { barsCopy } from "./settings_bars_copy.js";
import { BarsPane, ToolbarsPane } from "./settings_bars.jsx";
import { barCommandName, bct } from "../bar_commands_copy.js";
import { dwCopy } from "../display_window_copy.js";
import { cq } from "./capture_queue_copy.js";
import { ACCOUNTS_WINDOW_COPY, openAccountsCommand } from "./accounts_window_copy.js";

// Tasty UI kit — Settings window (L1 top tabs + L2 sidebar + content).
// Mirrors tasty-terminal/tasty → src/view/settings/ui.rs (+ settings/ui/tabs/*, keybindings_tab.rs).



function ThemeSwatch({ id, label, colors, active, onClick }) {
  return (
    <button onClick={onClick} style={{ textAlign: "left", padding: 0, border: active ? "var(--tasty-border-width) solid var(--tasty-accent-primary)" : "var(--tasty-border-width) solid var(--tasty-border-default)",
      borderRadius: "var(--tasty-radius)", overflow: "hidden", cursor: "pointer", background: "transparent",
      boxShadow: active ? "0 0 0 var(--tasty-border-width) var(--tasty-accent-primary)" : "none" }}>
      <div style={{ display: "flex", height: 38 }}>
        {colors.map((c, i) => <div key={i} style={{ flex: 1, background: c }} />)}
      </div>
      <div style={{ padding: "var(--tasty-space-sm) var(--tasty-space-sm)", background: "var(--tasty-bg-panel)", fontFamily: "var(--tasty-font-ui)", fontSize: 12, color: "var(--tasty-text-primary)",
        overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</div>
    </button>
  );
}

// The slot of a row with no binding (the app's empty kb_record_slot): border only, and no + after it. A click, or Enter
// or Space on it, starts the record; the next key that is not a modifier alone is the binding. Esc or leaving the slot
// ends the record and keeps the row empty. While it records it draws as the other record slots do (KbpRecordSlots) and
// grows when the prompt is longer than the slot.
// slotState: "hover" or "recording" holds that look for a gallery frame.
function KbNoneSlot({ action, os, onRecord, slotState }) {
  const [recordingOwn, setRecording] = React.useState(false);
  const [hoverOwn, setHover] = React.useState(false);
  const recording = recordingOwn || slotState === "recording";
  const hover = hoverOwn || slotState === "hover";
  const text = recording ? KBP_RECORD_LABELS.recording : KBP_RECORD_LABELS.none;
  const onKeyDown = (e) => {
    if (!recordingOwn) return;
    // Every key belongs to the record while it waits, so none closes the window or moves focus.
    if (endChildEscape(e, () => setRecording(false))) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat) return;
    const value = keyEventValue(e, os);
    if (value == null) return;
    setRecording(false);
    onRecord(value);
  };
  return (
    <button type="button" aria-label={action + ": " + text} title={recording ? undefined : "Click, then press the shortcut"}
      onClick={() => setRecording(true)} onKeyDown={onKeyDown} onBlur={() => setRecording(false)}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{ flex: "none", display: "inline-flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box",
        width: recording ? "auto" : "var(--tasty-kb-record-width)", minWidth: "var(--tasty-kb-record-width)", height: "var(--tasty-kb-record-height)", padding: "0 var(--tasty-space-sm)",
        border: "var(--tasty-border-width) solid " + (recording ? "var(--tasty-border-focus)" : hover ? "var(--tasty-kb-record-border-hover)" : "var(--tasty-kb-record-border)"),
        borderRadius: "var(--tasty-radius)", background: recording ? "var(--tasty-surface-raised)" : "transparent",
        fontFamily: "var(--tasty-font-ui)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-kb-record-empty-fg)", whiteSpace: "nowrap", cursor: "pointer" }}>
      {text}
    </button>
  );
}

// One shortcut row, as the app draws it (tasty keybindings_tab/entries.rs): the whole translated label, then a record
// slot per binding and the add slot, or one None slot when nothing is bound. The shape is the gallery's shortcut rows
// (overlays-windows, settings control metrics). The kit draws the binding slots and the add slot at rest and they
// record nothing; only the None slot records (KbNoneSlot).
// slotState: passed to the None slot, to hold its hover or recording look for a gallery frame.
// action: the row's name in the draft and in the command palette. label: what the row draws, the action and a colon
// when not given. keys: the binding as the kit seeds it. Inside a SettingsWindow a combo in the window's draft under
// keybindings.bindings shows instead, until Save or Cancel.
// os: the platform the window draws keycaps for (its keyOs), so the slot is drawn as that platform shows a binding (bindingKeycap). The draft keeps
// the combo as written; only the drawing changes.
const RECORD_SLOT = { height: "var(--tasty-kb-record-height)", display: "inline-flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box",
  border: "var(--tasty-border-width) solid var(--tasty-kb-record-border)", borderRadius: "var(--tasty-radius)", fontSize: "var(--tasty-font-size-caption)" };
function KeyRow({ action, label = action + ":", keys, os, slotState }) {
  const [bindings, setBindings] = useDraft("keybindings.bindings", {});
  const list = [].concat(bindings[action] ?? keys).filter((k) => k && k !== "None");
  return (
    <div style={{ display: "grid", gridTemplateColumns: "var(--tasty-settings-label-width) minmax(0, 1fr)", columnGap: "var(--tasty-settings-label-gap)", alignItems: "center", minHeight: "var(--tasty-settings-row-min-height)",
      /* b10: no divider — rows sit kb-row-gap (8) apart in the parent */ }}>
      <span style={{ fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-secondary)", overflowWrap: "anywhere" }}>{label}</span>
      <span style={{ display: "flex", gap: "var(--tasty-space-xs)", flexWrap: "wrap" }}>
        {list.map((k) => <span key={k} style={{ ...RECORD_SLOT, width: "var(--tasty-kb-record-width)", background: "var(--tasty-surface-raised)", fontFamily: "var(--tasty-font-mono)", color: "var(--tasty-text-primary)" }}>{bindingKeycap(k, os)}</span>)}
        {list.length > 0
          ? <span style={{ ...RECORD_SLOT, width: "var(--tasty-kb-record-add-width)", color: "var(--tasty-text-muted)" }}><DsIcon name="plus" size="var(--tasty-icon-size-sm)" /></span>
          : <KbNoneSlot key={action} action={action} os={os} slotState={slotState} onRecord={(value) => setBindings((b) => ({ ...b, [action]: value }))} />}
      </span>
    </div>
  );
}

// ── Theme-color override picker ────────────────────────────────────────
// Edits AppearanceSettings.theme_overrides (a flat PartialColors). Every row
// maps 1:1 to a PartialColors field: checked "Default" = field None (follows the
// preset base); unchecked = Some(hex). Switching presets clears all of these.
// base hexes below are Catppuccin Mocha — the swatch shows the base (dimmed)
// while a row is on Default, the override value once edited.
const PALETTE_GROUPS = [
  { name: "Surfaces", open: true, note: "Elevation ramp", colors: [
    ["crust", "#11111b"], ["mantle", "#181825"], ["base", "#1e1e2e"],
    ["surface0", "#313244"], ["surface1", "#45475a"], ["surface2", "#585b70"]] },
  { name: "Overlays", open: false, colors: [
    ["overlay0", "#6c7086"], ["overlay1", "#7f849c"], ["overlay2", "#9399b2"]] },
  { name: "Text", open: true, colors: [
    ["text", "#cdd6f4"], ["subtext1", "#bac2de"], ["subtext0", "#a6adc8"], ["placeholder", "#6c7086"]] },
  { name: "Accents", open: true, colors: [
    ["blue", "#89b4fa"], ["green", "#a6e3a1"], ["red", "#f38ba8"], ["yellow", "#f9e2af"],
    ["peach", "#fab387"], ["mauve", "#cba6f7"], ["teal", "#94e2d5"], ["sky", "#89dceb"],
    ["lavender", "#b4befe"], ["flamingo", "#f2cdcd"], ["pink", "#f5c2e7"], ["maroon", "#eba0ac"],
    ["rosewater", "#f5e0dc"]] },
  { name: "Terminal-specific", open: false, colors: [
    ["selection_bg", "#585b70"], ["vi_cursor_bg", "#f5e0dc"],
    ["search_match_bg", "#fab387"], ["search_match_active_bg", "#a6e3a1"],
    // 2026-10-12: 5th row, right after the fill it sits on. Same swatch as every row (it is one colour value); Reset all clears it too.
    ["search_match_active_fg", "#1e1e2e"]] },
  { name: "ANSI 16", open: false, colors: [
    ["ansi_black", "#45475a"], ["ansi_red", "#f38ba8"], ["ansi_green", "#a6e3a1"], ["ansi_yellow", "#f9e2af"],
    ["ansi_blue", "#89b4fa"], ["ansi_magenta", "#f5c2e7"], ["ansi_cyan", "#94e2d5"], ["ansi_white", "#bac2de"],
    ["ansi_bright_black", "#585b70"], ["ansi_bright_red", "#f38ba8"], ["ansi_bright_green", "#a6e3a1"], ["ansi_bright_yellow", "#f9e2af"],
    ["ansi_bright_blue", "#89b4fa"], ["ansi_bright_magenta", "#f5c2e7"], ["ansi_bright_cyan", "#94e2d5"], ["ansi_bright_white", "#a6adc8"]] },
];

function ColorOverridePicker() {
  // overrides: { field: hex }. Seeded with a few to show the overridden state.
  const [overrides, setOverrides] = useDraft("appearance.colors", { base: "#181926", surface0: "#363a4f", blue: "#74c7ec" });
  const [collapsed, setCollapsed] = React.useState(() => {
    const c = {}; PALETTE_GROUPS.forEach((g) => { c[g.name] = !g.open; }); return c;
  });
  const count = Object.keys(overrides).length;
  const setField = (f, v) => setOverrides((o) => ({ ...o, [f]: v }));
  const toggle = (f, base) => setOverrides((o) => {
    const n = { ...o }; if (f in n) delete n[f]; else n[f] = base; return n;
  });
  const resetGroup = (g) => setOverrides((o) => {
    const n = { ...o }; g.colors.forEach(([f]) => delete n[f]); return n;
  });
  const headStyle = { fontFamily: "var(--tasty-font-label)", fontSize: 10, textTransform: "uppercase",
    letterSpacing: "var(--tasty-letter-spacing-caps)", color: "var(--tasty-text-muted)" };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 4 }}>
        <p style={{ flex: 1, fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", margin: 0, lineHeight: "var(--tasty-line-height-ui)" }}>
          Override individual colors of the current preset. Unchecking <b style={{ color: "var(--tasty-text-secondary)" }}>Default</b> on a row lets you edit it; switching presets clears every override.
        </p>
        <span style={{ flex: "none" }}><Button variant="ghost" size="sm" disabled={count === 0} onClick={() => setOverrides({})}>{count ? "Reset all (" + count + ")" : "Reset all"}</Button></span>
      </div>
      {PALETTE_GROUPS.map((g) => {
        const open = !collapsed[g.name];
        const ovN = g.colors.filter(([f]) => f in overrides).length;
        return (
          <div key={g.name} style={{ borderTop: "var(--tasty-border-width) solid var(--tasty-separator)", paddingTop: 6 }}>
            <div onClick={() => setCollapsed((c) => ({ ...c, [g.name]: !c[g.name] }))}
              style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", cursor: "pointer", minHeight: 22 }}>
              <Icon name={open ? "chevronDown" : "chevronRight"} size={14} />
              <span style={headStyle}>{g.name}</span>
              {g.note && <span style={{ fontSize: 11, color: "var(--tasty-text-muted)" }}>· {g.note}</span>}
              {ovN > 0 && <span style={{ fontFamily: "var(--tasty-font-label)", fontSize: 10, color: "var(--tasty-accent-primary-raised)" }}>{ovN} changed</span>}
              <span style={{ marginLeft: "auto" }}>
                {ovN > 0 && <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); resetGroup(g); }}>Reset</Button>}
              </span>
            </div>
            {open && (
              <div style={{ display: "flex", flexDirection: "column", gap: 2, padding: "var(--tasty-space-xs) 0 var(--tasty-space-sm)" }}>
                {g.colors.map(([field, base]) => {
                  const ov = field in overrides;
                  const val = ov ? overrides[field] : base;
                  return (
                    <div key={field} style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", minHeight: 28 }}>
                      <span style={{ width: "var(--tasty-status-dot-size)", height: "var(--tasty-status-dot-size)", borderRadius: "50%", flex: "none",
                        background: ov ? "var(--tasty-accent-primary)" : "transparent" }} />
                      <span style={{ flex: 1, fontFamily: "var(--tasty-font-mono)", fontSize: 12,
                        color: ov ? "var(--tasty-text-primary)" : "var(--tasty-text-muted)" }}>{field}</span>
                      {/* Default (no override) = readOnly, not disabled: the base hex is information (2026-09-29) */}
                      <Input mono value={val} readOnly={!ov} onChange={(e) => setField(field, e.target.value)} style={{ width: "var(--tasty-field-width-xs)" }} />
                      <span style={{ width: "var(--tasty-swatch-size)", height: "var(--tasty-swatch-size)", borderRadius: "var(--tasty-swatch-radius)", flex: "none", background: val,
                        border: "var(--tasty-border-width) solid var(--tasty-swatch-border)" }} />
                      <Checkbox label="Default" checked={!ov} onChange={() => toggle(field, base)} />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Scripts (Misc › Scripts) ───────────────────────────────────────────
// Lua scripts registered for shortcut-triggered execution (docs/features/lua-hooks/index.md). Each row:
// display name, absolute path (middle-elided), bound shortcut (or Unbound), a
// "Changed" badge when the on-disk file no longer matches the SHA recorded at
// registration (TOFU — a re-confirm is required on next run), and an Auto-run
// trigger row: chips for the host-lifecycle events the script is bound to fire on,
// plus an add control. Shortcut binding is owned by the Keybindings tab; auto-run
// bindings are edited inline here.
// glyph names from the canonical set (icons/*.svg via <Icon name>)
const SD = {
  edit: "edit",
  trash: "trash",
  kbd: "keyboard",
  folder: "folder",
  warn: "alertTriangle",
  script: "scriptFile",
  x: "close",
  caret: "chevronDown",
};

// Host-lifecycle event whitelist a script can auto-run on (docs/features/lua-hooks/index.md). Named
// `<noun>.<action>.<phase>`; `.pre` fires before the action, `.post` after.
// The add control only offers events not already bound to that script.
const LIFECYCLE_EVENTS = [
  "app.ready.post",
  "window.create.post", "window.close.pre",
  "tab.create.post", "tab.close.pre",
  "pane.create.post", "pane.split.post", "pane.close.pre",
  "surface.focus.post",
  "session.start.post", "session.end.pre",
  "clipboard.copy.post", "clipboard.paste.pre",
];

const SEED_SCRIPTS = [
  { id: "s1", name: "Reformat JSON", path: "~/.tasty/scripts/reformat-json.lua", shortcut: "Ctrl+Shift+J", changed: false, triggers: ["clipboard.copy.post"] },
  { id: "s2", name: "Tail & highlight errors", path: "~/.tasty/scripts/tail-errors.lua", shortcut: "", changed: false, triggers: ["pane.create.post", "session.start.post"] },
  { id: "s3", name: "Deploy staging", path: "~/work/ops/tasty/deploy-staging.lua", shortcut: "Ctrl+Alt+D", changed: true, triggers: [] },
];

function ScriptChangedBadge() {
  return (
    <span title="File changed since registration — you'll be asked to confirm on next run."
      style={{ display: "inline-flex", alignItems: "center", gap: 4, height: 16, padding: "0 var(--tasty-space-sm)",
        borderRadius: "var(--tasty-radius-sm)", whiteSpace: "nowrap", fontFamily: "var(--tasty-font-label)",
        fontSize: "var(--tasty-font-size-micro)", fontWeight: 500, lineHeight: 1, color: "var(--tasty-accent-warning-raised)",
        border: "var(--tasty-border-width) solid var(--tasty-tint-warning-border)",
        background: "var(--tasty-tint-warning-bg)" }}>
      <span style={{ display: "inline-flex" }}><Icon name={SD.warn} size={12} /></span>changed
    </span>
  );
}

// Auto-run trigger chip — same 16px geometry as the changed badge. The whole
// chip is the remove affordance (mono event name + a close glyph); hover tints
// it with the 12% foreground overlay and lifts the glyph to text-secondary.
function TriggerChip({ event, onRemove }) {
  const [hover, setHover] = React.useState(false);
  return (
    <button type="button" onClick={onRemove} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      title={"Remove auto-run trigger — " + event}
      style={{ appearance: "none", cursor: "pointer", flex: "none", display: "inline-flex", alignItems: "center", gap: 4,
        height: 16, padding: "0 var(--tasty-space-xs)", borderRadius: "var(--tasty-radius-sm)",
        borderStyle: "solid", borderWidth: "var(--tasty-border-width)", borderColor: "var(--tasty-border-default)",
        background: hover ? "var(--tasty-overlay-active)" : "transparent", whiteSpace: "nowrap",
        fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-micro)", lineHeight: 1, color: "var(--tasty-text-secondary)" }}>
      <span>{event}</span>
      <span style={{ display: "inline-flex", color: hover ? "var(--tasty-text-secondary)" : "var(--tasty-text-muted)" }}><Icon name={SD.x} size={12} /></span>
    </button>
  );
}

// The 4th row of a ScriptRow's centre column: an "Auto-run:" caption, the bound
// trigger chips, and a dashed add control opening a menu of the still-available
// events. Empty `triggers` still shows the caption + add control so the affordance
// is discoverable. 2026-10-07: dashed edge = border-dash / border-dash-gap (4 / 4,
// corners solid); when every event is bound the control stays, DISABLED (not hidden).
// open, onOpen: the script manager owns which row's menu is open, so one is open at a time: opening another row's menu
// closes this one, and the one Esc that ends a menu ends the only open one. Without them the row keeps its own state.
function TriggerRow({ triggers, onAdd, onRemove, open: openIn, onOpen }) {
  const [ownOpen, setOwnOpen] = React.useState(false);
  const open = onOpen ? !!openIn : ownOpen;
  const setOpen = (v) => {
    const next = typeof v === "function" ? v(open) : v;
    if (onOpen) onOpen(next);
    else setOwnOpen(next);
  };
  const ref = React.useRef(null);
  React.useEffect(() => {
    if (!open) return;
    const onDoc = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    // Esc closes this menu alone: the window it sits in keeps the keys and stays open, as a child popup takes Esc in
    // its own step. The capture listener ends every Esc here while the menu is open, a modified one included, before the
    // host's Esc reaches the window; only an Esc with no modifier closes the menu (endChildEscape).
    const onKey = (e) => { endChildEscape(e, () => setOpen(false)); };
    document.addEventListener("mousedown", onDoc);
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [open]);
  const available = LIFECYCLE_EVENTS.filter((e) => !triggers.includes(e));
  const none = available.length === 0;
  return (
    <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "var(--tasty-space-xs)", marginTop: 2 }}>
      <span style={{ flex: "none", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>Auto-run:</span>
      {triggers.map((e) => <TriggerChip key={e} event={e} onRemove={() => onRemove(e)} />)}
      <div ref={ref} style={{ position: "relative", flex: "none" }}>
        <button type="button" disabled={none} onClick={() => setOpen((v) => !v)}
          title={none ? "All events already bound" : "Add an auto-run trigger"}
          style={{ appearance: "none", cursor: none ? "default" : "pointer", display: "inline-flex", alignItems: "center", gap: 4,
            height: 16, padding: "0 var(--tasty-space-xs)", borderRadius: "var(--tasty-radius-sm)",
            borderStyle: "dashed", borderWidth: "var(--tasty-border-width)", borderColor: "var(--tasty-border-default)",
            background: open ? "var(--tasty-overlay-active)" : "transparent", whiteSpace: "nowrap",
            fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-micro)", lineHeight: 1, color: none ? "var(--tasty-state-disabled-fg)" : "var(--tasty-text-muted)" }}>
          <span>Add trigger…</span><span style={{ display: "inline-flex" }}><Icon name={SD.caret} size={12} /></span>
        </button>
        {open && !none && (
          <div role="menu" className="tasty-scroll"
            style={{ position: "absolute", top: "calc(100% + var(--tasty-space-xs))", left: 0, zIndex: 40, minWidth: "var(--tasty-trigger-menu-min-width)", maxHeight: "var(--tasty-trigger-menu-max-height)", overflowY: "auto",
              background: "var(--tasty-menu-bg)", border: "var(--tasty-border-width) solid var(--tasty-menu-border)",
              borderRadius: "var(--tasty-menu-radius)", boxShadow: "var(--tasty-shadow-popover)", padding: "var(--tasty-popup-content-margin)" }}>
            {available.map((e) => (
              <button key={e} type="button" role="menuitem" onClick={() => { onAdd(e); setOpen(false); }}
                onMouseEnter={(ev) => { ev.currentTarget.style.background = "var(--tasty-overlay-hover)"; ev.currentTarget.style.color = "var(--tasty-text-primary)"; }}
                onMouseLeave={(ev) => { ev.currentTarget.style.background = "transparent"; ev.currentTarget.style.color = "var(--tasty-text-secondary)"; }}
                style={{ appearance: "none", cursor: "pointer", display: "block", width: "100%", textAlign: "left", border: 0,
                  background: "transparent", padding: "0 var(--tasty-space-sm)", height: "var(--tasty-menu-item-height)", lineHeight: "var(--tasty-menu-item-height)",
                  borderRadius: "var(--tasty-radius-sm)", whiteSpace: "nowrap",
                  fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-micro)", color: "var(--tasty-text-secondary)" }}>{e}</button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// path shown head + full filename, elided in the middle (dir tail truncates first)
function ScriptPath({ path }) {
  const i = path.lastIndexOf("/");
  const dir = i >= 0 ? path.slice(0, i + 1) : "";
  const file = i >= 0 ? path.slice(i + 1) : path;
  return (
    <span style={{ display: "flex", minWidth: 0, fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>
      <span style={{ flex: "0 1 auto", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", minWidth: 0 }}>{dir}</span>
      <span style={{ flex: "none", color: "var(--tasty-text-secondary)" }}>{file}</span>
    </span>
  );
}

function ScriptRow({ s, renaming, confirming, onStartRename, onCommitRename, onCancelRename, onDelete, onConfirmDelete, onCancelDelete, onAddTrigger, onRemoveTrigger, triggerOpen, onTriggerOpen }) {
  const [name, setName] = React.useState(s.name);
  React.useEffect(() => { if (renaming) setName(s.name); }, [renaming, s.name]);
  // A rename that ends in its own row (Esc, Enter in the field, Save, Cancel) takes its field and buttons off the page,
  // so the focus goes to this row's Rename button, the control that opened it, and stays in the Settings window instead
  // of falling to the page body (vendor/RULES.md section 4, Keyboard focus inside the popup: a press that moves focus).
  // A rename ended from elsewhere (another row's Rename, Add script) leaves the focus where that press put it. Enter in
  // the field ends there: its default is taken, so the same press does not go on to Rename and open the row again.
  const rowRef = React.useRef(null);
  const backToRename = React.useRef(false);
  const endRename = (end) => (...args) => { backToRename.current = true; end(...args); };
  const commitRename = endRename(onCommitRename);
  const cancelRename = endRename(onCancelRename);
  React.useEffect(() => {
    if (renaming || !backToRename.current) return;
    backToRename.current = false;
    rowRef.current?.querySelector('button[aria-label="Rename"]')?.focus({ preventScroll: true });
  }, [renaming]);
  return (
    <div ref={rowRef} style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-space-md)", padding: "var(--tasty-space-sm) var(--tasty-space-xs)",
      borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
      <span style={{ display: "inline-flex", flex: "none", marginTop: 2, color: "var(--tasty-text-muted)" }}><Icon name={SD.script} size={16} /></span>
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
        {/* row 1 — name (or inline rename) + changed badge */}
        {renaming ? (
          // The rename row is one child control: its field, Save and Cancel all end every Esc in the row, so a modified
          // Esc on Save or Cancel closes neither the row nor the window and the draft stays (endChildEscape). Enter
          // commits from the field only; on a button it is that button's own press.
          <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)" }}
            onKeyDown={(e) => { endChildEscape(e, cancelRename); }}>
            <Input block autoFocus value={name} onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commitRename(name); } }} />
            <Button variant="primary" size="sm" onClick={() => commitRename(name)}>Save</Button>
            <Button variant="ghost" size="sm" onClick={cancelRename}>Cancel</Button>
          </div>
        ) : (
          <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", minWidth: 0 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: "var(--tasty-text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.name}</span>
            {s.changed && <ScriptChangedBadge />}
          </div>
        )}
        {/* row 2 — path */}
        {!renaming && <ScriptPath path={s.path} />}
        {/* row 3 — changed help text */}
        {!renaming && s.changed && (
          <span style={{ fontSize: 11, color: "var(--tasty-accent-warning-raised)", lineHeight: "var(--tasty-line-height-ui)" }}>
            File changed since registration — you'll be asked to confirm on next run.
          </span>
        )}
        {/* row 4 — auto-run triggers (host-lifecycle event bindings) */}
        {!renaming && <TriggerRow triggers={s.triggers || []} onAdd={onAddTrigger} onRemove={onRemoveTrigger} open={triggerOpen} onOpen={onTriggerOpen} />}
      </div>
      {/* right — shortcut + actions (or delete confirm) */}
      {!renaming && (confirming ? (
        <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", flex: "none" }}>
          <span style={{ fontSize: 12, color: "var(--tasty-text-secondary)" }}>Remove?</span>
          <Button variant="ghost" size="sm" onClick={onCancelDelete}>Cancel</Button>
          <Button variant="secondary" size="sm" style={{ color: "var(--tasty-accent-danger-raised)" }} onClick={onConfirmDelete}>Remove</Button>
        </div>
      ) : (
        <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", flex: "none" }}>
          {s.shortcut
            ? <Kbd keys={s.shortcut} />
            : <span style={{ fontSize: 12, color: "var(--tasty-text-muted)", fontStyle: "var(--tasty-font-style-absent)" }}>Unbound</span>}
          <IconButton size="sm" aria-label="Bind shortcut" title="Bind shortcut (Keybindings)"><Icon name={SD.kbd} size={16} /></IconButton>
          <IconButton size="sm" aria-label="Rename" title="Rename" onClick={onStartRename}><Icon name={SD.edit} size={16} /></IconButton>
          <IconButton size="sm" aria-label="Remove" title="Remove" onClick={onDelete}><Icon name={SD.trash} size={16} /></IconButton>
        </div>
      ))}
    </div>
  );
}

function ScriptManager() {
  const [scripts, setScripts] = useDraft("misc.scripts", SEED_SCRIPTS);
  const [adding, setAdding] = React.useState(false);
  const [renameId, setRenameId] = React.useState(null);
  const [confirmId, setConfirmId] = React.useState(null);
  // The row whose Add trigger menu is open, or null: one menu at a time (TriggerRow open).
  const [triggerId, setTriggerId] = React.useState(null);
  const [draftPath, setDraftPath] = React.useState("");
  const [draftName, setDraftName] = React.useState("");

  const startAdd = () => { setDraftPath(""); setDraftName(""); setAdding(true); setRenameId(null); setConfirmId(null); };
  const browse = () => { setDraftPath("~/.tasty/scripts/new-script.lua"); if (!draftName) setDraftName("New script"); };
  const commitAdd = () => {
    if (!draftPath.trim()) return;
    setScripts((xs) => [...xs, { id: "s" + Date.now(), name: draftName.trim() || draftPath.split("/").pop(),
      path: draftPath.trim(), shortcut: "", changed: false, triggers: [] }]);
    setAdding(false);
  };
  const commitRename = (id, name) => { setScripts((xs) => xs.map((x) => (x.id === id ? { ...x, name: name.trim() || x.name } : x))); setRenameId(null); };
  const remove = (id) => { setScripts((xs) => xs.filter((x) => x.id !== id)); setConfirmId(null); };
  const addTrigger = (id, ev) => setScripts((xs) => xs.map((x) => (x.id === id ? { ...x, triggers: [...(x.triggers || []), ev] } : x)));
  const removeTrigger = (id, ev) => setScripts((xs) => xs.map((x) => (x.id === id ? { ...x, triggers: (x.triggers || []).filter((t) => t !== ev) } : x)));

  const headStyle = { fontFamily: "var(--tasty-font-label)", fontSize: 10, textTransform: "uppercase",
    letterSpacing: "var(--tasty-letter-spacing-caps)", color: "var(--tasty-text-muted)" };

  return (
    <>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: "var(--tasty-font-size-max)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)" }}>Scripts</div>
          <p style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", margin: "2px 0 0", maxWidth: "var(--tasty-measure-md)", lineHeight: "var(--tasty-line-height-ui)" }}>
            Register and manage Lua scripts you can run with a shortcut. Binding a trigger is done in <b style={{ color: "var(--tasty-text-secondary)" }}>Keybindings</b>; each script is verified against the SHA recorded when it was added.
          </p>
        </div>
        <span style={{ flex: "none" }}><Button variant="secondary" size="sm" leadingIcon={ic.plus} onClick={startAdd}>Add script</Button></span>
      </div>

      {/* add form */}
      {adding && (
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md)",
          border: "var(--tasty-border-width) solid var(--tasty-border-strong)", borderRadius: "var(--tasty-radius)", background: "var(--tasty-surface-raised)" }}>
          <span style={headStyle}>New script</span>
          <div style={{ display: "flex", alignItems: "center", gap: 16, minHeight: "var(--tasty-settings-row-min-height)" }}>
            <span style={{ width: 100, flex: "none", fontSize: 13, color: "var(--tasty-text-secondary)" }}>File:</span>
            <Input block mono placeholder="~/.tasty/scripts/my-script.lua" value={draftPath} onChange={(e) => setDraftPath(e.target.value)} />
            <Button variant="secondary" size="sm" onClick={browse}><span style={{ display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-xs)" }}><Icon name={SD.folder} size={14} />Browse…</span></Button>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 16, minHeight: "var(--tasty-settings-row-min-height)" }}>
            <span style={{ width: 100, flex: "none", fontSize: 13, color: "var(--tasty-text-secondary)" }}>Display name:</span>
            <Input block placeholder="optional — defaults to file name" value={draftName} onChange={(e) => setDraftName(e.target.value)} />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <Button variant="ghost" size="sm" onClick={() => setAdding(false)}>Cancel</Button>
            <Button variant="primary" size="sm" onClick={commitAdd}>Add script</Button>
          </div>
        </div>
      )}

      {/* list / empty */}
      {scripts.length === 0 && !adding ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "var(--tasty-space-sm)",
          textAlign: "center", padding: "var(--tasty-space-xl) 0", color: "var(--tasty-text-muted)" }}>
          <Icon name={SD.script} size={26} />
          <div style={{ fontSize: 14, color: "var(--tasty-text-secondary)" }}>No scripts registered</div>
          <p style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", margin: 0, maxWidth: "var(--tasty-measure-sm)", lineHeight: "var(--tasty-line-height-ui)" }}>
            Click <b style={{ color: "var(--tasty-text-secondary)" }}>Add script</b> to register a Lua script and bind it to a shortcut.
          </p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column" }}>
          {scripts.map((s) => (
            <ScriptRow key={s.id} s={s}
              renaming={renameId === s.id} confirming={confirmId === s.id}
              onStartRename={() => { setRenameId(s.id); setConfirmId(null); setTriggerId(null); }}
              onCommitRename={(name) => commitRename(s.id, name)}
              onCancelRename={() => setRenameId(null)}
              onDelete={() => { setConfirmId(s.id); setRenameId(null); }}
              onConfirmDelete={() => remove(s.id)}
              onCancelDelete={() => setConfirmId(null)}
              onAddTrigger={(ev) => addTrigger(s.id, ev)}
              onRemoveTrigger={(ev) => removeTrigger(s.id, ev)}
              triggerOpen={triggerId === s.id} onTriggerOpen={(v) => setTriggerId((cur) => (v ? s.id : cur === s.id ? null : cur))} />
          ))}
        </div>
      )}
    </>
  );
}

// ── Mouse-capture blacklist (Settings › Terminal › Mouse Capture) ──────
// Process-name patterns where mouse capture is disabled, so clicks/drags are
// handled locally instead of sent to the capturing TUI. Mirrors the gallery
// BlacklistEditorG specimen (Overlays › Banners › Capture blacklist).
function CaptureBlacklist() {
  const [items, setItems] = useDraft("terminal.mouseCapture.programs", ["htop", "vim", "ht*"]);
  const [draft, setDraft] = React.useState("");
  const [hover, setHover] = React.useState(null);
  const add = () => { const v = draft.trim(); if (!v) return; setItems((xs) => (xs.includes(v) ? xs : [...xs, v])); setDraft(""); };
  const remove = (v) => setItems((xs) => xs.filter((x) => x !== v));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)" }}>
      {items.length === 0 ? (
        <div style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", lineHeight: "var(--tasty-line-height-ui)", padding: "var(--tasty-space-xs) 0" }}>
          No programs excluded — clicks are sent to capturing apps.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
          {items.map((p) => (
            <div key={p} onMouseEnter={() => setHover(p)} onMouseLeave={() => setHover(null)}
              style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", height: 28, padding: "0 var(--tasty-space-xs) 0 var(--tasty-space-sm)",
                borderRadius: "var(--tasty-radius-sm)", background: hover === p ? "var(--tasty-overlay-hover)" : "transparent" }}>
              <span style={{ flex: 1, fontFamily: "var(--tasty-font-mono)", fontSize: 12, color: "var(--tasty-text-primary)" }}>{p}</span>
              <IconButton size="sm" aria-label={"Remove " + p} onClick={() => remove(p)}><Icon name="close" size={16} /></IconButton>
            </div>
          ))}
        </div>
      )}
      <div style={{ display: "flex", gap: "var(--tasty-space-sm)" }}>
        <Input block mono placeholder="process name or pattern, e.g. htop or ht*" value={draft}
          onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") add(); }} />
        <Button variant="secondary" size="sm" disabled={!draft.trim()} onClick={add}>Add</Button>
      </div>
      <p style={{ fontSize: 11, color: "var(--tasty-accent-warning-raised)", margin: 0, lineHeight: "var(--tasty-line-height-ui)", maxWidth: "var(--tasty-measure-md)" }}>
        Case-insensitive substring or <b>*</b> wildcard on the process name. When a listed program is foreground, clicks/drags are handled locally (select / tasty menu); the wheel is still sent.
      </p>
    </div>
  );
}

// ── Handler › Hook Handlers (Settings › Handler › Hook Handlers) ───────
// Registry of inbound-hook handlers fired by the webhook receiver (inbound
// hook server, not yet built). Mirrors the File Handlers subtab
// shape: id · origin (host / plugin / user) · priority · action · status.
// Default action is a shell command whose mapping is edited inline. Scope
// decision (open point): this subtab is the HANDLER REGISTRY only — the
// listener (webhook server bind/port/secret) is managed separately via CLI /
// its own surface, so it is not surfaced here.
const HOOK_ORIGIN = {
  host:   { label: "host",   variant: undefined },
  plugin: { label: "plugin", variant: "agent" },
  user:   { label: "user",   variant: undefined },
};
const SEED_HOOKS = [
  { id: "push.received",   origin: "host",   prio: 10, cmd: 'tasty notify "push → $TASTY_HOOK_REPO"', on: true },
  { id: "pr.opened",       origin: "plugin", prio: 20, cmd: "git-helper pr open --id $TASTY_HOOK_PR", on: true },
  { id: "deploy.finished", origin: "user",   prio: 30, cmd: "~/ops/on-deploy.sh $TASTY_HOOK_ENV", on: false },
  { id: "alert.fired",     origin: "host",   prio: 40, cmd: "tasty pane new --title Alert", on: true },
];

function HookRow({ h, onToggle, onCmd, onDelete }) {
  const o = HOOK_ORIGIN[h.origin] || HOOK_ORIGIN.user;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", padding: "var(--tasty-space-sm) var(--tasty-space-xs)",
      borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)", /* a switched-off hook stays editable, so it is read: muted id, no opacity */ }}>
      {/* line 1 — id · origin · priority · status · remove */}
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", minWidth: 0 }}>
        <span style={{ flex: "0 1 auto", fontFamily: "var(--tasty-font-mono)", fontSize: 13, fontWeight: 600, color: h.on ? "var(--tasty-text-primary)" : "var(--tasty-text-muted)",
          overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{h.id}</span>
        <Tag variant={o.variant}>{o.label}</Tag>
        <span style={{ flex: "none", fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-micro)", color: "var(--tasty-text-muted)" }}>prio {h.prio}</span>
        <span style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", flex: "none" }}>
          <Switch checked={h.on} onChange={onToggle} />
          <IconButton size="sm" aria-label={"Remove " + h.id} title="Remove" onClick={onDelete}><Icon name="trash" size={16} /></IconButton>
        </span>
      </div>
      {/* line 2 — action: default shell command, edited inline */}
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
        <span style={{ flex: "none", width: 74, fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>Shell cmd:</span>
        <Input block mono value={h.cmd} disabled={!h.on} onChange={(e) => onCmd(e.target.value)} />
      </div>
    </div>
  );
}

function HookHandlers() {
  const [hooks, setHooks] = useDraft("handler.hooks", SEED_HOOKS);
  const [adding, setAdding] = React.useState(false);
  const [draftId, setDraftId] = React.useState("");
  const [draftCmd, setDraftCmd] = React.useState("");
  const toggle = (id) => setHooks((xs) => xs.map((x) => (x.id === id ? { ...x, on: !x.on } : x)));
  const setCmd = (id, cmd) => setHooks((xs) => xs.map((x) => (x.id === id ? { ...x, cmd } : x)));
  const remove = (id) => setHooks((xs) => xs.filter((x) => x.id !== id));
  const startAdd = () => { setDraftId(""); setDraftCmd(""); setAdding(true); };
  const commitAdd = () => {
    const id = draftId.trim(); if (!id) return;
    const maxPrio = hooks.reduce((m, x) => Math.max(m, x.prio), 0);
    setHooks((xs) => [...xs, { id, origin: "user", prio: maxPrio + 10, cmd: draftCmd.trim(), on: true }]);
    setAdding(false);
  };
  const headStyle = { fontFamily: "var(--tasty-font-label)", fontSize: 10, textTransform: "uppercase",
    letterSpacing: "var(--tasty-letter-spacing-caps)", color: "var(--tasty-text-muted)" };

  return (
    <>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
        <p style={{ flex: 1, fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", margin: 0, maxWidth: "var(--tasty-measure-md)", lineHeight: "var(--tasty-line-height-ui)" }}>
          Handlers fired when the inbound-hook server receives a matching event. Includes core
          <b style={{ color: "var(--tasty-text-secondary)" }}> host</b> defaults,
          <b style={{ color: "var(--tasty-text-secondary)" }}> plugin</b> contributions, and your own
          <b style={{ color: "var(--tasty-text-secondary)" }}> user</b> mappings; lower priority values run first.
          The webhook <b style={{ color: "var(--tasty-text-secondary)" }}>listener</b> (bind / port / secret) is configured separately.
        </p>
        <span style={{ flex: "none" }}><Button variant="secondary" size="sm" leadingIcon={ic.plus} onClick={startAdd}>Add handler</Button></span>
      </div>

      {adding && (
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md)",
          border: "var(--tasty-border-width) solid var(--tasty-border-strong)", borderRadius: "var(--tasty-radius)", background: "var(--tasty-surface-raised)" }}>
          {/* 2026-10-21 — raised card: labels text-secondary-raised, Inputs ground="raised", Cancel ghost ground="raised" (same fix as the File Handlers add card) */}
          <span style={headStyle}>New hook handler</span>
          <div style={{ display: "flex", alignItems: "center", gap: 16, minHeight: "var(--tasty-settings-row-min-height)" }}>
            <span style={{ width: 100, flex: "none", fontSize: 13, color: "var(--tasty-text-secondary-raised)" }}>Event id:</span>
            <Input block mono ground="raised" placeholder="e.g. pipeline-done" value={draftId} onChange={(e) => setDraftId(e.target.value)} />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 16, minHeight: "var(--tasty-settings-row-min-height)" }}>
            <span style={{ width: 100, flex: "none", fontSize: 13, color: "var(--tasty-text-secondary-raised)" }}>Shell command:</span>
            <Input block mono ground="raised" placeholder='tasty notify "$TASTY_HOOK_*"' value={draftCmd} onChange={(e) => setDraftCmd(e.target.value)} />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <Button variant="ghost" size="sm" ground="raised" onClick={() => setAdding(false)}>Cancel</Button>
            <Button variant="primary" size="sm" disabled={!draftId.trim()} onClick={commitAdd}>Add handler</Button>
          </div>
        </div>
      )}

      <div style={headStyle}>Registered hook handlers</div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        {hooks.map((h) => (
          <HookRow key={h.id} h={h} onToggle={() => toggle(h.id)} onCmd={(v) => setCmd(h.id, v)} onDelete={() => remove(h.id)} />
        ))}
      </div>
    </>
  );
}

// ── Keybindings › Preset (drill-down: ListCtrl of presets → diff preview) ──
// Was a cramped left-list (120px) + right preview split with an "Apply" button
// floating just above the modal footer. Reworked into a generic DrillDown: the
// preset ListCtrl owns the full content width (List view); selecting one swaps
// the whole area to a Detail view — a back bar (← + preset name) whose RIGHT
// slot holds Apply (kept clear of the footer's Cancel/Save), over the retained
// 기능/이전/이후 (Action / Current / Preset) diff table with changed rows'
// Preset column drawn in accent-primary (color-only emphasis — no bold, per the
// egui weight limit; matches the `{n} changed` accent convention on the
// Appearance override badge). "Apply" writes the selected preset into the draft;
// the already-active preset (no diff). Footer "Save" still commits the whole
// settings draft — a different scope, so the two never sit on the same row.
// The presets are the app's four (tasty crates/tasty-settings/src/keybindings/presets.rs), each binding a list of the
// tokens the settings file stores (alt+t), never a drawn key. Current is the Tasty preset, the one the kit starts on.
const KB_PRESETS = [
  { id: "tasty", name: "Tasty", desc: "Tasty stock bindings", rows: [
    { action: "Copy", cur: ["ctrl+c", "alt+c", "ctrl+shift+c"], next: ["ctrl+c", "alt+c", "ctrl+shift+c"] },
    { action: "Paste", cur: ["ctrl+v", "alt+v", "ctrl+shift+v"], next: ["ctrl+v", "alt+v", "ctrl+shift+v"] },
    { action: "New tab", cur: ["alt+t"], next: ["alt+t"] },
    { action: "Command palette", cur: ["ctrl+shift+p", "alt+shift+p"], next: ["ctrl+shift+p", "alt+shift+p"] },
    { action: "Pane split vertical", cur: ["alt+e"], next: ["alt+e"] },
    { action: "Find", cur: ["ctrl+f", "alt+f"], next: ["ctrl+f", "alt+f"] },
  ] },
  { id: "mac", name: "Mac", desc: "macOS app conventions", rows: [
    { action: "Copy", cur: ["ctrl+c", "alt+c", "ctrl+shift+c"], next: ["alt+c"] },
    { action: "Paste", cur: ["ctrl+v", "alt+v", "ctrl+shift+v"], next: ["alt+v"] },
    { action: "New tab", cur: ["alt+t"], next: ["alt+t"] },
    { action: "Command palette", cur: ["ctrl+shift+p", "alt+shift+p"], next: ["alt+shift+p"] },
    { action: "Pane split vertical", cur: ["alt+e"], next: ["alt+e"] },
    { action: "Find", cur: ["ctrl+f", "alt+f"], next: ["alt+f"] },
  ] },
  { id: "windows", name: "Windows", desc: "Windows terminal conventions", rows: [
    { action: "Copy", cur: ["ctrl+c", "alt+c", "ctrl+shift+c"], next: ["ctrl+c"] },
    { action: "Paste", cur: ["ctrl+v", "alt+v", "ctrl+shift+v"], next: ["ctrl+v"] },
    { action: "New tab", cur: ["alt+t"], next: ["alt+t"] },
    { action: "Command palette", cur: ["ctrl+shift+p", "alt+shift+p"], next: ["ctrl+shift+p"] },
    { action: "Pane split vertical", cur: ["alt+e"], next: ["alt+shift+e"] },
    { action: "Find", cur: ["ctrl+f", "alt+f"], next: ["ctrl+f"] },
  ] },
  { id: "linux", name: "Linux", desc: "Linux terminal conventions", rows: [
    { action: "Copy", cur: ["ctrl+c", "alt+c", "ctrl+shift+c"], next: ["ctrl+shift+c"] },
    { action: "Paste", cur: ["ctrl+v", "alt+v", "ctrl+shift+v"], next: ["ctrl+shift+v"] },
    { action: "New tab", cur: ["alt+t"], next: ["alt+t"] },
    { action: "Command palette", cur: ["ctrl+shift+p", "alt+shift+p"], next: ["ctrl+shift+p"] },
    { action: "Pane split vertical", cur: ["alt+e"], next: ["alt+shift+e"] },
    { action: "Find", cur: ["ctrl+f", "alt+f"], next: ["ctrl+f"] },
  ] },
];
// Changed compares what is stored, so one binding drawn two ways is not a change.
const sameBindings = (a, b) => a.join() === b.join();
const bindingList = (list, os) => (list.length ? list.map((b) => bindingKeycap(b, os)).join(", ") : "None");

// os: the platform the window draws keycaps for (its keyOs). Both binding columns are drawn by the one keycap rule
// (bindingKeycap), as the app draws its preset table's two columns with one display function, so a row reads the
// keys the Keybindings rows show for the same binding.
function PresetDiffTable({ preset, presetName, os }) {
  const head = { fontFamily: "var(--tasty-font-label)", fontSize: 10, textTransform: "uppercase",
    letterSpacing: "var(--tasty-letter-spacing-caps)", color: "var(--tasty-text-muted)",
    padding: "0 var(--tasty-space-md) var(--tasty-space-sm)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" };
  const cell = { padding: "var(--tasty-space-sm) var(--tasty-space-md)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)",
    fontSize: 13, display: "flex", alignItems: "center" };
  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.6fr) 1fr 1fr", alignItems: "stretch" }}>
      <div style={{ ...head, textAlign: "left" }}>Action</div>
      <div style={{ ...head }}>Current</div>
      <div style={{ ...head }}>{presetName}</div>
      {preset.rows.map((r) => {
        const changed = !sameBindings(r.cur, r.next);
        return (
          <React.Fragment key={r.action}>
            <div style={{ ...cell, color: "var(--tasty-text-secondary)" }}>{r.action}</div>
            <div style={{ ...cell, fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{bindingList(r.cur, os)}</div>
            <div style={{ ...cell, fontFamily: "var(--tasty-font-mono)", fontSize: 12,
              color: changed ? "var(--tasty-accent-primary-raised)" : "var(--tasty-text-muted)" }}>{bindingList(r.next, os)}</div>
          </React.Fragment>
        );
      })}
    </div>
  );
}

function PresetSubtab({ os }) {
  const [activeId, setActiveId] = useDraft("keybindings.preset", "tasty");
  const [view, setView] = React.useState("list");
  const [selId, setSelId] = React.useState(null);
  const sel = KB_PRESETS.find((p) => p.id === selId) || null;
  const isActiveSel = sel && sel.id === activeId;

  const items = KB_PRESETS.map((p) => ({
    id: p.id,
    label: p.name,
    description: p.desc,
    trailing: p.id === activeId ? <Tag variant="success" dot>Active</Tag> : null,
  }));

  // Sub event slots are bindings: Apply sets their shortcuts to the preset's value, as it sets every binding. No preset
  // binds a sub event, so the shortcuts go empty; the action and the key to send are not bindings and stay
  // (Q4b 2026-12-10; the keybindings feature document's Preset section).
  const [, setSubSlots] = useDraft("keybindings.sub_events", SUB_EVENTS_SAMPLE);
  const openPreset = (id) => { setSelId(id); setView("detail"); };
  const apply = () => { if (sel) { setActiveId(sel.id); setSubSlots((list) => list.map((s) => ({ ...s, keys: "" }))); } };
  const changed = sel ? sel.rows.filter((r) => !sameBindings(r.cur, r.next)).length : 0;

  return (
    <DrillDown
      view={view}
      title={sel ? sel.name + " preset" : ""}
      onBack={() => setView("list")}
      actions={
        <Button variant="primary" size="sm" disabled={isActiveSel} onClick={apply}>
          {isActiveSel ? "Applied" : "Apply"}
        </Button>
      }
      detail={sel && (
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)", padding: "var(--tasty-space-lg)" }}>
          <p style={{ margin: 0, fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", lineHeight: "var(--tasty-line-height-ui)", maxWidth: "var(--tasty-measure-md)" }}>
            {isActiveSel
              ? <>This preset is <b style={{ color: "var(--tasty-text-secondary)" }}>currently active</b> — every binding already matches, so there is nothing to apply.</>
              : <><b style={{ color: "var(--tasty-text-secondary)" }}>{changed}</b> of {sel.rows.length} bindings change. <b>Apply</b> writes them into the draft; nothing is saved until you press <b style={{ color: "var(--tasty-text-secondary)" }}>Save</b>.</>}
          </p>
          <PresetDiffTable preset={sel} presetName={sel.name} os={os} />
        </div>
      )}
    >
      <div style={{ padding: "var(--tasty-space-md) var(--tasty-space-lg)", display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)" }}>
        <p style={{ margin: 0, fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", lineHeight: "var(--tasty-line-height-ui)", maxWidth: "var(--tasty-measure-md)" }}>
          Pick a keybinding preset to preview its bindings against your current ones, then apply it. The <b style={{ color: "var(--tasty-text-secondary)" }}>Active</b> preset is the one in effect now.
        </p>
        <ListCtrl items={items} selectedId={activeId} onSelect={openPreset} />
      </div>
    </DrillDown>
  );
}

// ── Settings ───────────────────────────────────────────────────────────
// 7-tab L1 IA (settings-ia-restructure, 2026-06-17). Every category now has a
// home: Terminal behaviour + Performance and FileHandler are promoted
// out of the old over-stuffed General group into their own top-level tabs. The
// growable second level (incl. plugin-contributed sections) lives in the left
// sidebar with a filter. Plugins remain their OWN top-level tab.
// The preview OS is the `os` prop of SettingsWindow: "windows" (default) · "macos" · "linux".
// keyOs: the platform the window's keycaps are drawn for (bindingKeycap), the os by default. A host that draws the
// window in one form but runs on another platform passes its own, as the kit shell does, so the window's keycaps and
// the palette's read the same keys.
// macOS adds Keybindings › Alt key and its link click choices (R-56).
// The gallery card "Alt key (macOS)" in overlays-windows renders the kit with os="macos".
// 2026-11-24: on Linux the window draws its own title bar (settings_titlebar_linux.jsx) above the
// L1 band and grows by it (settings-window-csd-height), so the 1100 × 700 below stays. The L1 band
// is the same on every OS. windowActive picks the active / inactive title bar, closeState freezes
// the close button (closeTooltip holds its tooltip open), onSave(values) lets Save keep the draft while Cancel and close (onClose) drop it,
// saved opens the window on values an earlier onSave handed out (settings_draft.jsx), onKeep(values) saves them with the
// window left open (Save changes, asked before an import, an export or a slot), onTitleBarDrag(dx, dy) reports a title bar drag (null when it ends), and frame="bare" drops the scrim and shadow so a gallery frame can crop the window.
// installedThemes: the themes installed from Tasty Hub the window opens with. hub: nothing (the live area), an object (the
// area held in that state, HubThemes props) or null (no hub address in the settings file, so no area).
const DEFAULT_OS = "windows";
// Plugin-contributed Appearance pages are dynamic — present only when a plugin registers
// one, inserted after Terminal / before HTML (mirrors the source push order). Shown with
// the same agent-dot marker the Plugins tab uses.
const APPEARANCE_PLUGIN_PAGES = ["Diff colors"];
const L1_TABS = ["General", "Terminal", "Appearance", "Keybindings", "FileHandler", "Misc", "Plugins"];
// A section can ask for a SEPARATOR above it: the sections under it move settings or change what the others mean, rather
// than edit one. Keybindings: Import / Export, and on macOS Alt key (2026-11-10, R-56: it changes what the `alt` / `extra`
// tokens mean) with Import / Export after it and no second separator. General: Import / Export and Tasty Hub
// (2026-12-23). The filter hides it.
const l2Separated = (l1, os) => (l1 === "General" ? ["Import / Export"] : l1 === "Keybindings" ? [os === "macos" ? "Alt key" : "Import / Export"] : []);
// L1 "File Handler" was generalized to "Handler" (inbound-hook server work): the
// same tab now hosts BOTH the file-routing subtabs (prefixed "File …") and the
// new Hook Handlers registry. Internal key stays `FileHandler` to avoid a rename
// migration; only the visible label changed.
const L1_LABEL = { General: "General", Terminal: "Terminal", Appearance: "Appearance",
  Keybindings: "Keybindings", FileHandler: "Handler", Misc: "Misc", Plugins: "Plugins" };
const l2For = (os) => ({
  // Permissions exists in macOS builds only (last of General's setting pages). Shown here so the kit carries it.
  // 2026-12-23: Import / Export and Tasty Hub last, under a separator. Two sections, so a file never looks as if it needs
  // a sign-in, and the label filter finds "import", "export" and "hub".
  General: ["General", "Notifications", "Accessibility", "Permissions", "Import / Export", "Tasty Hub"],
  // 2026-11-19: Frame rate after Performance — the two redraw caps, in their own section so the label filter finds "frame"
  Terminal: ["General", "Mouse Capture", "TUI", "Performance", "Frame rate"],
  // 2026-12-09 (bay layout): Bars and Toolbars after Display — the layout of the bars and the toolbars' items.
  Appearance: ["Theme", "Colors", "General", "Display", "Bars", "Toolbars", "Tasty", "Terminal", ...APPEARANCE_PLUGIN_PAGES, "HTML"],
  // Keybindings L2 — TRANSCRIBED from src/view/settings/ui.rs:906-950 (eleven
  // sections; the old design list carried a phantom "Image" and was missing
  // Explorer + Scripts). "Import / Export" is appended LAST, after Plugins, and
  // is SEPARATED (l2Separated). 2026-12-23: it is the way to General › Import / Export with only shortcuts selected.
  // 2026-11-10 (R-56): macOS adds "Alt key" after Plugins (settings.keybindings.subtab.alt_key) —
  // its own section so the label-only filter finds "alt". Absent on Windows / Linux.
  // 2026-12-10: Sub events after Plugins, before the separated rows, named by settings.keybindings.subtab.sub_events.
  Keybindings: ["General", "Workspace", "Pane", "Tab", "Surface", "Clipboard", "Zoom", "Explorer", "Scripts", "Preset", "Plugins", subEventCopy("settings.keybindings.subtab.sub_events"), ...(os === "macos" ? ["Alt key"] : []), "Import / Export"],
  FileHandler: ["File Extension Mapping", "File Detectors", "File Handlers", "Hook Handlers"],
  // 2026-10-27: Scripts → Task pipeline → Anomaly detection
  // 2026-11-10: Child graph after Anomaly detection — its own section so the label filter finds "child" / "graph"
  // 2026-11-10: the Windows-only rc section is gone; the list is the same on every OS
  // 2026-12-10: Resource budget last, so the order the other Misc pages state stays true
  Misc: ["Scripts", "Task pipeline", "Anomaly detection", "Child graph", "Resource budget"],
  Plugins: ["git-helper", "ai-review", "docker", "k8s-lens"],
});

// Settings › FileHandler › File Extension Mapping (2026-09-29).
// The product's structure is the design: an extension Input + Add, then per extension an ORDERED
// list of detectors (first match wins). Controls:
//   Add       Button secondary sm — disabled while the input is empty or no detector is installed
//   ▲ / ▼     IconButton sm chevronUp / chevronDown per row (the text glyphs go) — disabled, not
//             hidden, on the top row (▲), the bottom row (▼) and on a row that is not a candidate
//             (its detector is off / not installed: both). Disabled = the shared ink rule.
// Rows keep their slot so the arrows never shift between rows.
const EXT_SEED = [
  { ext: ".md", rows: [["Markdown viewer", true], ["Editor", true], ["html-preview", false]] },
  { ext: ".log", rows: [["Log viewer", true]] },
  { ext: ".ipynb", missing: true, rows: [] },
  { ext: ".html", rows: [["HTML viewer", true], ["Editor", true]] },
];
// 2026-10-06 — group header = .ext · [Tag disabled "not installed"] · spacer · [Reset | Remove] (ghost Button sm),
// min-height button-height-sm. Reset shows only once the order differs from install order (custom); Remove only on a
// not-installed group (no enabled detector supports it), which has no rows. Both edit the draft; no confirm.
function ExtensionMapping({ detectors = true }) {

  const [map, setMap] = useDraft("handler.extensionMapping", EXT_SEED);
  const [draft, setDraft] = React.useState("");
  const move = (gi, i, d) => setMap((m) => m.map((g, j) => {
    if (j !== gi) return g;
    const rows = g.rows.slice(); const t = rows[i]; rows[i] = rows[i + d]; rows[i + d] = t; return { ...g, rows, custom: true };
  }));
  const reset = (gi) => setMap((m) => m.map((g, j) => j === gi ? { ...g, custom: false, rows: (EXT_SEED.find((s) => s.ext === g.ext) || g).rows } : g));
  const remove = (gi) => setMap((m) => m.filter((_, j) => j !== gi));
  const add = () => { const e = draft.trim(); if (!e || !detectors) return; setMap((m) => [...m, { ext: e.startsWith(".") ? e : "." + e, rows: [["Editor", true]] }]); setDraft(""); };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)" }}>
      <div style={{ display: "flex", gap: "var(--tasty-space-sm)" }}>
        <Input block mono placeholder="extension, e.g. .log" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") add(); }} />
        <Button variant="secondary" size="sm" disabled={!draft.trim() || !detectors} onClick={add}>Add</Button>
      </div>
      {map.map((g, gi) => {
        const cand = g.rows.filter(([, c]) => c).length;
        return (
          <div key={g.ext} style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", minHeight: "var(--tasty-button-height-sm)", padding: "var(--tasty-space-xs) 0", borderBottom: g.missing ? "var(--tasty-border-width) solid var(--tasty-separator)" : undefined }}>
              <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: g.missing ? "var(--tasty-text-disabled)" : "var(--tasty-text-secondary)" }}>{g.ext}</span>
              {g.missing && <Tag>not installed</Tag>}
              <span style={{ flex: 1 }} />
              {g.custom && <Button variant="ghost" size="sm" title="Remove the custom priority for this extension (revert to install order)." onClick={() => reset(gi)}>Reset</Button>}
              {g.missing && <Button variant="ghost" size="sm" onClick={() => remove(gi)}>Remove</Button>}
            </div>
            {g.rows.map(([name, c], i) => (
              <div key={name} style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", minHeight: "var(--tasty-settings-row-min-height)",
                borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
                <span style={{ width: "var(--tasty-space-lg)", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{i + 1}</span>
                <span style={{ flex: 1, minWidth: 0, fontSize: "var(--tasty-font-size-body)", color: c ? "var(--tasty-text-secondary)" : "var(--tasty-text-disabled)" }}>{name}</span>
                {!c && <Tag>off</Tag>}
                <IconButton size="sm" aria-label="Move up" disabled={!c || i === 0} onClick={() => move(gi, i, -1)}><DsIcon name="chevronUp" /></IconButton>
                <IconButton size="sm" aria-label="Move down" disabled={!c || i >= cand - 1} onClick={() => move(gi, i, 1)}><DsIcon name="chevronDown" /></IconButton>
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

// ── Settings rows ──────────────────────────────────────────────────────
// Defined once here, not inside SettingsWindow: a component defined in a render is a new type on every
// render, so React would rebuild every row (and drop what was typed) whenever the window re-renders.
// SettingsPage carries the subtab's id and label column to its rows. A Row names its field, l1/l2|label,
// and the S* controls below keep their value in the window's draft under that name (settings_draft.jsx).
const SettingsPage = React.createContext({ page: "", labelCol: "var(--tasty-settings-label-width)" });
const RowField = React.createContext(null);

// caption / callout that belongs to ONE row sits directly under it (gap --tasty-settings-row-caption-gap 4),
// at the row's left edge, width measure-md — same as every settings Note.
function Row({ label, hint, caption, children }) {
  const { page, labelCol } = React.useContext(SettingsPage);
  const row = (
    <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-settings-label-gap)", minHeight: "var(--tasty-settings-row-min-height)" }}>
      <span style={{ width: labelCol, flex: "none", fontSize: 13, color: "var(--tasty-text-secondary)", lineHeight: "var(--tasty-line-height-ui)",
        display: "inline-flex", alignItems: "center", gap: "var(--tasty-help-hint-gap)" }}>
        <span>{label}</span>{hint && <HelpHint label={hint} placement="bottom" />}
      </span>
      <RowField.Provider value={page + "|" + label}>{children}</RowField.Provider>
    </div>
  );
  if (!caption) return row;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-settings-row-caption-gap)" }}>
      {row}
      {caption}
    </div>
  );
}
// A row's control, its value in the draft under the row's field name. Outside a Row it keeps its own state.
function useRowField(initial) {
  const field = React.useContext(RowField);
  const [own, setOwn] = React.useState(initial);
  const [drafted, setDrafted] = useDraft(field || "", initial);
  return field ? [drafted, setDrafted] : [own, setOwn];
}
function SInput({ defaultValue = "", ...rest }) {
  const [v, set] = useRowField(defaultValue);
  return <Input {...rest} value={v} onChange={(e) => set(e.target.value)} />;
}
function SSelect({ defaultValue = "", ...rest }) {
  const [v, set] = useRowField(defaultValue);
  return <Select {...rest} value={v} onChange={(e) => set(e.target.value)} />;
}
function SSwitch({ defaultChecked = false, ...rest }) {
  const [v, set] = useRowField(!!defaultChecked);
  return <Switch {...rest} checked={v} onChange={(e) => set(e.target.checked)} />;
}
function SRange({ defaultValue = "", ...rest }) {
  const [v, set] = useRowField(defaultValue);
  return <input type="range" {...rest} value={v} onChange={(e) => set(e.target.value)} />;
}
// inline code run inside a caption (backtick runs in the catalog) — the shared ui-code tokens.
const KbCode = ({ children }) => (
  <code style={{ fontFamily: "var(--tasty-ui-code-font)", fontSize: "1em", background: "var(--tasty-ui-code-bg)", color: "var(--tasty-ui-code-fg)", padding: "0 var(--tasty-ui-code-padding-x)", borderRadius: "var(--tasty-ui-code-radius)" }}>{children}</code>
);
const RowCaption = ({ children }) => (
  <p style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", margin: 0, maxWidth: "var(--tasty-measure-md)", lineHeight: "var(--tasty-line-height-ui)" }}>{children}</p>
);
const WarnCallout = ({ children }) => (
  <div style={{ display: "flex", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-sm) var(--tasty-space-md)", borderRadius: "var(--tasty-radius)", maxWidth: "var(--tasty-measure-md)",
    border: "var(--tasty-border-width) solid var(--tasty-tint-warning-border)",
    background: "var(--tasty-tint-warning-bg)" }}>
    <span style={{ display: "inline-flex", flex: "none", marginTop: 1, color: "var(--tasty-accent-warning-raised)" }}>
      <Icon name="alertTriangle" size={16} />
    </span>
    <p style={{ margin: 0, fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-secondary)", lineHeight: "var(--tasty-line-height-ui)" }}>{children}</p>
  </div>
);
const Mono = ({ children }) => (
  <div style={{ fontFamily: "var(--tasty-font-label)", fontSize: 10, textTransform: "uppercase",
    letterSpacing: "var(--tasty-letter-spacing-caps)", color: "var(--tasty-text-muted)" }}>{children}</div>
);
const Note = ({ children }) => (
  <p style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", margin: 0, maxWidth: "var(--tasty-measure-md)", lineHeight: "var(--tasty-line-height-ui)" }}>{children}</p>
);

// The window's L1 band and L2 sidebar, as parts a gallery frame can draw on its own. mark is optional, none in the
// window. SettingsL1Band mark(tab) returns a node drawn after a tab label; SettingsL2Sidebar mark(name, selected)
// returns a node drawn at the end of an L2 entry.
// L1 — small fixed set of top tabs. The band is mantle (bg-sidebar), so its bottom line is the separator
// cell for mantle (RULES.md section 6); border-strong is the line for a raised ground only.
function SettingsL1Band({ l1, onPick, mark }) {
  const pickL1 = onPick;
  return (
    <div style={{ display: "flex", alignItems: "center", height: "var(--tasty-settings-l1-height)", flex: "none", padding: "0 var(--tasty-space-md)", gap: 2,
      borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)", background: "var(--tasty-bg-sidebar)" }}>
      <span style={{ fontSize: 14, fontWeight: 700, color: "var(--tasty-text-primary)", letterSpacing: "var(--tasty-letter-spacing-ui)" }}>Settings</span>
      <span style={{ width: 1, height: 20, background: "var(--tasty-separator)", margin: "0 var(--tasty-size-14) 0 var(--tasty-space-sm)", flex: "none" }} />
      {L1_TABS.map((t) => (
        <button key={t} onClick={() => pickL1(t)} style={{ border: 0, background: "transparent", cursor: "pointer",
          height: "calc(var(--tasty-settings-l1-height) - var(--tasty-border-width))", padding: "0 var(--tasty-space-md)", fontFamily: "var(--tasty-font-ui)", fontSize: 13,
          color: t === l1 ? "var(--tasty-text-primary)" : "var(--tasty-text-muted)", fontWeight: t === l1 ? 600 : 400,
          borderBottom: t === l1 ? "var(--tasty-focus-ring-width) solid var(--tasty-accent-primary)" : "var(--tasty-focus-ring-width) solid transparent",
          /* keyboard focus: the L1 tab fills its band at the top of the window, so a ring off its box would lose its
             top edge to the window edge. Its 2px ring sits inside the tab, clear of the 2px active underline by the
             1px ring offset, so on the selected tab the ring's bottom edge and the underline stay two lines. The same
             inset on every tab, so focus never moves between selected and not. */
          outlineOffset: "calc(-1 * (2 * var(--tasty-focus-ring-width) + var(--tasty-focus-ring-offset)))", borderRadius: "var(--tasty-radius-none)" }}>{L1_LABEL[t]}{mark && mark(t)}</button>
      ))}
    </div>
  );
}
// L2 — growable left sidebar with filter.
function SettingsL2Sidebar({ items, l1, l2, onPick, filter = "", onFilter = () => {}, plugins = false, isPluginSection = () => false, separated = [], mark }) {
  return (
    <div style={{ width: "var(--tasty-settings-sidebar-width)", flex: "none", background: "var(--tasty-bg-sidebar)",
      borderRight: "var(--tasty-border-width) solid var(--tasty-separator)", display: "flex", flexDirection: "column" }}>
      <div style={{ padding: 8, borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
        <Input block icon={ic.search}
          placeholder={plugins ? "Filter plugins…" : "Filter sections…"}
          value={filter} onChange={(e) => onFilter(e.target.value)} />
      </div>
      <div className="tasty-scroll" style={{ flex: 1, overflow: "auto", padding: "var(--tasty-space-sm)" }}>
        {items.map((s) => (
          <React.Fragment key={s}>
            {separated.includes(s) && !filter && (
              <div style={{ height: "var(--tasty-border-width)", background: "var(--tasty-separator)",
                margin: "var(--tasty-space-sm) var(--tasty-space-sm)" }} />
            )}
            {/* a keyboard stop, as in the app: Tab / Shift+Tab reach it, Space / Enter open the section */}
            <div data-settings-l2="" tabIndex={0} onClick={() => onPick(s)}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(s); } }}
            style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)",
            padding: "var(--tasty-space-xs) var(--tasty-space-sm)", borderRadius: "var(--tasty-radius-sm)", fontSize: 13, cursor: "pointer",
            /* the control ring's gap, set here so a host page's own focus rule cannot widen it */
            outlineOffset: "var(--tasty-focus-ring-offset)",
            color: s === l2 ? "var(--tasty-text-on-active)" : "var(--tasty-text-muted)",
            background: s === l2 ? "var(--tasty-surface-active)" : "transparent" }}>
            {isPluginSection(s) && <span style={{ width: "var(--tasty-status-dot-size)", height: "var(--tasty-status-dot-size)", borderRadius: "50%",
              background: "var(--tasty-accent-agent)", flex: "none" }} />}
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s}</span>
            {mark && mark(s, s === l2)}
          </div>
          </React.Fragment>
        ))}
        {items.length === 0 && <div style={{ padding: "var(--tasty-space-md)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{filter ? "No matches" : "No sections"}</div>}
      </div>
    </div>
  );
}

function SettingsWindow({ theme, onTheme, uiScale, onUiScale, onClose, os = DEFAULT_OS, initialL1 = "Appearance", initialL2 = "Theme", windowActive = true, closeState, frame = "modal", onTitleBarDrag, onSave, saved, closeTooltip = false, keyOs = os, installedThemes = [], hub, onKeep }) {
  const IS_LINUX = os === "linux";
  const IS_WINDOWS = os === "windows";
  const IS_MAC = os === "macos";
  const L2 = l2For(os);
  const [l1, setL1] = React.useState(initialL1);
  const [l2, setL2] = React.useState(initialL2);
  const [filter, setFilter] = React.useState("");
  const [toast, setToast] = React.useState(null);
  // Every edit in the window goes to this draft. Save hands it to onSave; Cancel and close drop it with the window.
  const [draft, saveDraft] = useDraftStore(saved, onKeep);
  React.useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2000);
    return () => clearTimeout(t);
  }, [toast]);
  // Themes installed from Tasty Hub. Installing and removing happen at once, so they are not in the draft and Cancel keeps
  // them. The kit has no colors to switch to for one, so picking its card only marks the card.
  const [hubInstalled, setHubInstalled] = React.useState(installedThemes);
  const [hubPick, setHubPick] = React.useState(null);
  const pickBuiltIn = (id) => { setHubPick(null); onTheme(id); };
  const isPlugins = l1 === "Plugins";
  const isPluginSection = (s) => isPlugins || (l1 === "Appearance" && APPEARANCE_PLUGIN_PAGES.includes(s));
  // The Preset subtab is a self-contained DrillDown that owns its own padding
  // + internal scroll (list full-width, detail table scrolls). It renders
  // full-bleed — outside the standard padded/scrolling content wrapper.
  // Import / Export and Tasty Hub own their column too, since they swap between a page and a screen with a back bar.
  const fullBleed = (l1 === "Keybindings" && l2 === "Preset") || l2 === "Import / Export" || (l1 === "General" && l2 === "Tasty Hub");
  // What General › Import / Export shows: its screen, the sections to export and the ones picked from a file. The window
  // holds it, as the app does, so it stands after a visit to another section. It is no setting, so it is not in the draft:
  // it would mark the window as having unsaved edits. null: the page's first state.
  const [share, setShare] = React.useState(null);
  // Keybindings › Import / Export leads there. only: the sections Export opens with; without them the page itself opens.
  const openShare = (only) => { setShare(only ? { view: "export", selected: only } : null); setL1("General"); setL2("Import / Export"); setFilter(""); };
  const pickL2 = (s) => setL2(s);
  const pickL1 = (t) => { setL1(t); setL2(L2[t][0] || null); setFilter(""); };
  const shown = L2[l1].filter((s) => s.toLowerCase().includes(filter.toLowerCase()));

  // 2026-10-08 (batch 8) — label column = the SUBTAB's longest label, clamped to
  // [--tasty-settings-label-width 150, --tasty-settings-label-max-width 240]; longer labels wrap.
  // Gap = --tasty-settings-label-gap 16. The app measures per subtab + locale; the kit hard-codes the
  // en result per subtab in LABEL_COL (General › General clamps to 240: the webhook label wraps).
  const LABEL_COL = { "General/General": "var(--tasty-settings-label-max-width)", "Terminal/TUI": "var(--tasty-settings-label-max-width)" };
  const labelCol = LABEL_COL[l1 + "/" + l2] || "var(--tasty-settings-label-width)";
  const page = React.useMemo(() => ({ page: l1 + "/" + l2, labelCol }), [l1, l2, labelCol]);
  function body() {
    // ── Appearance ──
    if (l1 === "Appearance") {
      if (l2 === "Theme")
        return (
          <>
            <Mono>Theme preset</Mono>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "var(--tasty-space-sm)" }}>
              <ThemeSwatch label="Catppuccin Mocha" active={!hubPick && theme === "mocha"} onClick={() => pickBuiltIn("mocha")}
                colors={["#11111b", "#1e1e2e", "#89b4fa", "#cba6f7", "#a6e3a1"]} />
              <ThemeSwatch label="Catppuccin Latte" active={!hubPick && theme === "latte"} onClick={() => pickBuiltIn("latte")}
                colors={["#dce0e8", "#eff1f5", "#1e66f5", "#8839ef", "#40a02b"]} />
              {/* 2026-12-17: themes installed from Tasty Hub follow the built-in ones, in install order */}
              {hubInstalled.map((t) => <ThemeSwatch key={t.id} label={t.name} active={hubPick === t.id} onClick={() => setHubPick(t.id)} colors={swatchColors(t.colors)} />)}
            </div>
            <Note>Selecting a preset resets all custom colors. Fine-tune individual colors in the <b style={{ color: "var(--tasty-text-secondary)" }}>Colors</b> section — switching presets clears those overrides.</Note>
            {/* 2026-12-17: find and install themes from Tasty Hub (hub_themes.jsx). Installing does not change the theme. */}
            {hub !== null && <>
              <div style={{ height: "var(--tasty-border-width)", background: "var(--tasty-separator)", margin: "var(--tasty-space-xs) 0" }} />
              {hub
                ? <HubThemes {...hub} />
                : <HubThemesDemo installed={hubInstalled} inUse={hubPick}
                    onInstalled={(t) => setHubInstalled((list) => [...list.filter((x) => x.id !== t.id), t])}
                    onRemoved={(id) => setHubInstalled((list) => list.filter((x) => x.id !== id))} />}
            </>}
          </>
        );
      if (l2 === "Colors")
        return <ColorOverridePicker />;
      if (l2 === "Display")
        return (
          <>
            {/* 2026-12-09 (bay layout): the scale zooms what is inside every bar; a sidebar's width is its width step. */}
            <Mono>UI scale</Mono>
            <Note>{barsCopy("settings.appearance.ui_scale_note")}</Note>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "var(--tasty-space-sm)", marginTop: 2 }}>
              {[["sm", "Small", "0.85×"], ["md", "Medium", "1.0×"], ["lg", "Large", "1.2×"]].map(([key, label, mult]) => {
                const on = uiScale === key;
                return (
                  <button key={key} onClick={() => onUiScale(key)} style={{
                    appearance: "none", cursor: "pointer", textAlign: "left",
                    border: on ? "var(--tasty-border-width) solid var(--tasty-accent-primary)" : "var(--tasty-border-width) solid var(--tasty-border-strong)",
                    boxShadow: on ? "0 0 0 var(--tasty-border-width) var(--tasty-accent-primary)" : "none",
                    background: "var(--tasty-surface-raised)", borderRadius: "var(--tasty-radius)", padding: "var(--tasty-space-md) var(--tasty-space-md)",
                    display: "flex", flexDirection: "column", gap: 8 }}>
                    {/* preview: 'Aa' sized by the stop so the difference is visible at md scale */}
                    <span style={{ fontWeight: 600, color: "var(--tasty-text-primary)",
                      fontSize: key === "sm" ? 13 : key === "md" ? 16 : 20, lineHeight: 1 }}>Aa</span>
                    <span style={{ display: "flex", alignItems: "baseline", gap: "var(--tasty-space-sm)" }}>
                      <span style={{ fontSize: 13, color: on ? "var(--tasty-text-primary)" : "var(--tasty-text-secondary)" }}>{label}</span>
                      <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-micro)", color: "var(--tasty-text-muted)" }}>{mult}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        );
      if (l2 === "General")
        return (
          <>
            <Row label="Font family:"><SSelect options={["D2Coding", "JetBrains Mono", "Cascadia Code"]} style={{ width: "var(--tasty-field-width-lg)" }} /></Row>
            <Row label="Font size:"><SInput mono defaultValue="14" style={{ width: "var(--tasty-field-width-xs)" }} /><span style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>px</span></Row>
            <Row label="Line height:"><SInput mono defaultValue="1.2" style={{ width: "var(--tasty-field-width-xs)" }} /></Row>
            <Row label="Ligatures:"><SSwitch defaultChecked /></Row>
            <Row label="Background opacity:"><SRange min="60" max="100" defaultValue="100" style={{ accentColor: "var(--tasty-accent-primary)", width: "var(--tasty-field-width-range)" }} /></Row>
          </>
        );
      if (l2 === "Bars") return <BarsPane />;
      if (l2 === "Toolbars") return <ToolbarsPane />;
      if (l2 === "Tasty")
        return (
          <>
            <Mono>Tasty chrome</Mono>
            <Row label="Accent:"><SInput mono defaultValue="#89b4fa" style={{ width: "var(--tasty-field-width-color)" }} /><span style={{ width: "var(--tasty-swatch-size)", height: "var(--tasty-swatch-size)", borderRadius: "var(--tasty-swatch-radius)", background: "#89b4fa", border: "var(--tasty-border-width) solid var(--tasty-swatch-border)" }} /></Row>
            <Row label="Sidebar background:"><SInput mono defaultValue="#181825" style={{ width: "var(--tasty-field-width-color)" }} /><span style={{ width: "var(--tasty-swatch-size)", height: "var(--tasty-swatch-size)", borderRadius: "var(--tasty-swatch-radius)", background: "#181825", border: "var(--tasty-border-width) solid var(--tasty-swatch-border)" }} /></Row>
            <Row label="Active tab indicator:"><SSelect options={["Underline", "Fill", "Dot"]} defaultValue="Underline" style={{ width: "var(--tasty-field-width-md)" }} /></Row>
            <Row label="Use theme defaults:"><SSwitch defaultChecked /></Row>
            <Note>Overrides the Tasty app chrome (sidebar, tabs, title bar) independently of the terminal surface. These map to the same theme overrides as the full <b style={{ color: "var(--tasty-text-secondary)" }}>Colors</b> palette — this is just a curated shortcut. Turn on “Use theme defaults” to follow the selected preset.</Note>
          </>
        );
      if (l2 === "HTML")
        return (
          <>
            <Mono>HTML viewer</Mono>
            <Row label="Default zoom:"><SInput mono defaultValue="100" style={{ width: "var(--tasty-field-width-xs)" }} /><span style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>%</span></Row>
            <Row label="Color scheme:"><SSelect options={["Follow theme", "Light", "Dark"]} defaultValue="Follow theme" style={{ width: "var(--tasty-field-width-md)" }} /></Row>
            <Row label="Allow remote content:"><SSwitch /></Row>
            <Row label="Sandbox scripts:"><SSwitch defaultChecked /></Row>
            <Note>Controls how the built-in HTML viewer renders previews opened from the terminal. Remote content is blocked by default.</Note>
          </>
        );
      if (APPEARANCE_PLUGIN_PAGES.includes(l2))
        return (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ width: "var(--tasty-status-dot-size)", height: "var(--tasty-status-dot-size)", borderRadius: "50%", background: "var(--tasty-accent-agent)" }} />
              <span style={{ fontSize: "var(--tasty-font-size-max)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)" }}>{l2}</span>
              <Tag variant="agent">git-helper</Tag>
            </div>
            <Note>Contributed by the <b style={{ color: "var(--tasty-text-secondary)" }}>git-helper</b> plugin — these controls appear only while the plugin is installed.</Note>
            <Mono>Diff palette</Mono>
            <Row label="Added lines:"><SInput mono defaultValue="#a6e3a1" style={{ width: "var(--tasty-field-width-color)" }} /><span style={{ width: "var(--tasty-swatch-size)", height: "var(--tasty-swatch-size)", borderRadius: "var(--tasty-swatch-radius)", background: "#a6e3a1", border: "var(--tasty-border-width) solid var(--tasty-swatch-border)" }} /></Row>
            <Row label="Removed lines:"><SInput mono defaultValue="#f38ba8" style={{ width: "var(--tasty-field-width-color)" }} /><span style={{ width: "var(--tasty-swatch-size)", height: "var(--tasty-swatch-size)", borderRadius: "var(--tasty-swatch-radius)", background: "#f38ba8", border: "var(--tasty-border-width) solid var(--tasty-swatch-border)" }} /></Row>
            <Row label="Context dim:"><SRange min="0" max="100" defaultValue="40" style={{ accentColor: "var(--tasty-accent-primary)", width: "var(--tasty-field-width-range)" }} /></Row>
          </>
        );
      // Terminal surface colors (fallback)
      return (
        <>
          <Mono>Surface colors — terminal</Mono>
          <Row label="Focused background:"><SInput mono defaultValue="#000000" style={{ width: "var(--tasty-field-width-color)" }} /><span style={{ width: "var(--tasty-swatch-size)", height: "var(--tasty-swatch-size)", borderRadius: "var(--tasty-swatch-radius)", background: "var(--tasty-surface-terminal-focused-bg)", border: "var(--tasty-border-width) solid var(--tasty-swatch-border)" }} /></Row>
          <Row label="Unfocused background:"><SInput mono defaultValue="#1e1e2e" style={{ width: "var(--tasty-field-width-color)" }} /><span style={{ width: "var(--tasty-swatch-size)", height: "var(--tasty-swatch-size)", borderRadius: "var(--tasty-swatch-radius)", background: "#1e1e2e", border: "var(--tasty-border-width) solid var(--tasty-swatch-border)" }} /></Row>
          <Row label="Use default:"><SSwitch defaultChecked /></Row>
          <Note>Per-kind surface backgrounds. Like the Tasty section, these write to the same theme overrides as the full <b style={{ color: "var(--tasty-text-secondary)" }}>Colors</b> palette.</Note>
        </>
      );
    }

    // ── Terminal (behaviour + performance — promoted from the old General group) ──
    if (l1 === "Terminal") {
      if (l2 === "Performance")
        return (
          <>
            <Mono>Performance — all terminal subsystems</Mono>
            {/* 2026-10-21 (performance-settings-apply-timing): neutral apply note replaces the warning-yellow restart line; the three product rows */}
            <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-settings-apply-note-gap)", maxWidth: "var(--tasty-measure-md)" }}>
              <span style={{ display: "inline-flex", flex: "none", height: "calc(var(--tasty-font-size-caption) * var(--tasty-line-height-ui))", alignItems: "center", color: "var(--tasty-settings-apply-note-glyph)" }}><Icon name="info" size={14} /></span>
              <p style={{ margin: 0, fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-settings-apply-note-fg)" }}>Saved changes apply to terminals you open afterward. Terminals that are already open don't change right away.</p>
            </div>
            <Row label="Targeted PTY polling:" hint="Checks a terminal for output only when it signals new output, instead of checking every terminal."><SSwitch defaultChecked /></Row>
            <Row label="Scrollback disk swap:" hint="Keeps scrollback past the in-memory limit in a temporary file instead of dropping the oldest lines."><SSwitch defaultChecked /></Row>
            <Row label="Disk scrollback lines:" hint="Lines kept on disk per terminal while disk swap is on. -1 keeps every line. Separate from Scrollback lines."><span style={{ display: "inline-flex", alignItems: "center", gap: "var(--tasty-number-field-unit-gap)" }}><SInput mono defaultValue="10000" style={{ width: "var(--tasty-number-field-min-width)" }} /><span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-number-field-unit-fg)" }}>lines</span></span></Row>
          </>
        );
      // Terminal › Frame rate (2026-11-19) — two redraw caps, one choice list (60 Hz monitor here); no apply note: saving applies at once
      if (l2 === "Frame rate") {
        const fr = [["15", "15 fps"], ["30", "30 fps"], ["60", "60 fps"], ["-1", "Match monitor"]].map(([value, label]) => ({ value, label }));
        return (
          <>
            <Mono>Frame rate</Mono>
            <Row label="Output frame rate:" hint="The most frames per second Tasty draws when terminal output changes the screen."><SSelect options={fr} defaultValue="30" style={{ width: "var(--tasty-field-width-lg)" }} /></Row>
            <Row label="Input frame rate:" hint="The most frames per second Tasty draws in response to your input, such as typing. When the screen has not drawn for a frame interval, the next input draws at once, and output the same terminal returns right after your input counts as input."><SSelect options={fr} defaultValue="60" style={{ width: "var(--tasty-field-width-lg)" }} /></Row>
            <Note>Both are maximums. Tasty never draws faster than the monitor each window is on. The list holds values up to your fastest monitor's refresh rate, plus any saved value above it.</Note>
          </>
        );
      }
      // Terminal › Mouse Capture — hint banner toggle + per-program capture opt-out
      if (l2 === "Mouse Capture")
        return (
          <>
            <Row label="Show mouse capture hint:"><SSwitch defaultChecked /></Row>
            <Note>When a program turns on mouse tracking (DECSET 1000/1002/1003), a banner explains why drag-to-select stopped and how to bypass it by holding <b style={{ color: "var(--tasty-text-secondary)" }}>Shift</b>. Turn this off to suppress that banner.</Note>
            <div style={{ height: "var(--tasty-border-width)", background: "var(--tasty-separator)", margin: "var(--tasty-space-xs) 0" }} />
            <Mono>Let Tasty handle clicks in these programs</Mono>
            <CaptureBlacklist />
          </>
        );
      // Terminal › TUI — OSC 52 clipboard-read gate (security-sensitive)
      if (l2 === "TUI")
        return (
          <>
            {/* 2026-10-08 (batch 8) — the OSC 52 row is ON the grid; its callout is the row's own (measure-md, gap 4). */}
            <Row label="Allow clipboard read (OSC 52):" caption={<WarnCallout>Turning this on lets programs running in the terminal <b style={{ color: "var(--tasty-text-primary)" }}>read your system clipboard</b> via OSC 52. Leave it off unless you trust everything that runs here.</WarnCallout>}><SSwitch /></Row>
          </>
        );
      // Terminal › General — behaviour
      return (
        <>
          <Row label="Shell:"><SInput mono defaultValue="/usr/bin/zsh" style={{ width: "var(--tasty-field-width-lg)" }} /></Row>
          <Row label="Startup command:"><SInput block mono placeholder="run on new session — optional" /></Row>
          <Row label="Scrollback lines:"><SInput mono defaultValue="10000" style={{ width: "var(--tasty-field-width-xs)" }} /></Row>
          <Row label="Confirm close if running:"><SSwitch defaultChecked /></Row>
          <Row label="Inherit working directory:"><SSwitch defaultChecked /></Row>
          {/* 2026-11-10 (R-56): macOS choices are the physical keys, always as words (Ctrl · Option · Cmd) —
              a settings choice, not a shortcut rendering, so the key display settings do not apply.
              Windows / Linux offer Ctrl · Alt (no Win / Super). Every OS keeps "Disable left-click opening"
              and defaults to Ctrl. No caption on any OS. */}
          {IS_MAC
            ? <Row label="Link click modifier:"><SSelect options={["Ctrl", "Option", "Cmd", "Disable left-click opening"]} defaultValue="Ctrl" style={{ width: "var(--tasty-field-width-md)" }} /></Row>
            : <Row label="Link click modifier:"><SSelect options={["Ctrl", "Alt", "Disable left-click opening"]} defaultValue="Ctrl" style={{ width: "var(--tasty-field-width-md)" }} /></Row>}
          {!IS_WINDOWS && <Row label="Option as Meta (macOS):"><SSwitch /></Row>}
        </>
      );
    }

    // ── Keybindings ──
    if (l1 === "Keybindings")
      return (
        <>
          {l2 === "General" && <><KeyRow os={keyOs} action="New workspace" keys="Alt+N" /><KeyRow os={keyOs} action="Toggle settings" keys="Ctrl+," /><KeyRow os={keyOs} action="Command palette" keys="Ctrl+Shift+P" />
            {/* The bar and sidebar toggle commands (bar_commands_copy.js): Toggle left sidebar keeps the key of the app's former
                toggle_sidebar, ctrl+shift+b (alt+shift+b in the Mac preset, drawn by bindingKeycap); the other three have no
                default key, one None slot each. */}
            <KeyRow os={keyOs} action={barCommandName("settings.keybindings.toggle_top_bar_label")} label={bct("settings.keybindings.toggle_top_bar_label")} keys="None" /><KeyRow os={keyOs} action={barCommandName("settings.keybindings.toggle_bottom_bar_label")} label={bct("settings.keybindings.toggle_bottom_bar_label")} keys="None" />
            <KeyRow os={keyOs} action={barCommandName("settings.keybindings.toggle_left_sidebar_label")} label={bct("settings.keybindings.toggle_left_sidebar_label")} keys={keyOs === "macos" ? "alt+shift+b" : "ctrl+shift+b"} /><KeyRow os={keyOs} action={barCommandName("settings.keybindings.toggle_right_sidebar_label")} label={bct("settings.keybindings.toggle_right_sidebar_label")} keys="None" />
            {/* 2026-12-10: the two display window commands (display_window_copy.js), no default key. */}
            <KeyRow os={keyOs} action={dwCopy("display_window.new")} label={dwCopy("display_window.new")} keys="None" /><KeyRow os={keyOs} action={dwCopy("display_window.list_title")} label={dwCopy("display_window.list_menu_item")} keys="None" />
            {/* 2026-12-27: the command that opens the Accounts window (accounts_window_copy.js), no default key. */}
            <KeyRow os={keyOs} action={openAccountsCommand()} label={ACCOUNTS_WINDOW_COPY["settings.keybindings.open_accounts_label"].en} keys="None" /></>}
          {l2 === "Workspace" && <><KeyRow os={keyOs} action="Close workspace" keys="Alt+Shift+W" /><KeyRow os={keyOs} action="Rename workspace" keys="F3" /><KeyRow os={keyOs} action="Switch workspace" keys="Alt+1" />
            {/* 2026-12-10: arm, move here and pop out the focused window's active workspace, no default key
                (display_window_copy.js). Every keybinding command is a palette command too. */}
            <KeyRow os={keyOs} action={dwCopy("settings.keybindings.move_workspace_label").replace(/[:：]$/, "")} label={dwCopy("settings.keybindings.move_workspace_label")} keys="None" />
            <KeyRow os={keyOs} action={dwCopy("settings.keybindings.move_workspace_here_label").replace(/[:：]$/, "")} label={dwCopy("settings.keybindings.move_workspace_here_label")} keys="None" />
            <KeyRow os={keyOs} action={dwCopy("settings.keybindings.pop_out_workspace_label").replace(/[:：]$/, "")} label={dwCopy("settings.keybindings.pop_out_workspace_label")} keys="None" /></>}
          {l2 === "Pane" && <><KeyRow os={keyOs} action="Split vertical" label="Pane split vertical:" keys="Alt+E" /><KeyRow os={keyOs} action="Split horizontal" label="Pane split horizontal:" keys="Alt+Shift+E" /><KeyRow os={keyOs} action="Focus next pane" keys="Ctrl+]" /></>}
          {l2 === "Tab" && <><KeyRow os={keyOs} action="New tab" keys="Alt+T" /><KeyRow os={keyOs} action="Next tab" keys="None" /><KeyRow os={keyOs} action="Close tab" label="Close active:" keys="Ctrl+W" /></>}
          {l2 === "Surface" && <><KeyRow os={keyOs} action="Convert surface" label="Convert Surface:" keys="Alt+'" /><KeyRow os={keyOs} action="Focus next surface" keys="Alt+]" /></>}
          {/* Clipboard holds the host's own copy and paste. The clipboard history viewer is the Clipboard Viewer plugin's
              command, so its key is in Plugins with the plugin's other commands (Open clipboard viewer, Ctrl+Shift+H). */}
          {l2 === "Clipboard" && <><KeyRow os={keyOs} action="Copy" keys="Ctrl+C" /><KeyRow os={keyOs} action="Paste" keys="Ctrl+V" />
            <KeyRow os={keyOs} action="Screenshot to clipboard" keys="Ctrl+Alt+S" />
            {/* 2026-12-10 — after Screenshot to clipboard: start sequential capture and the two pastes from the screenshot queue
                (capture_queue_copy.js), no default key. Every keybinding command is a palette command too. */}
            <KeyRow os={keyOs} action={cq("settings.keybindings.screenshot_queue_start_label").replace(/[:：]$/, "")} label={cq("settings.keybindings.screenshot_queue_start_label")} keys="None" />
            <KeyRow os={keyOs} action={cq("settings.keybindings.screenshot_queue_paste_one_label").replace(/[:：]$/, "")} label={cq("settings.keybindings.screenshot_queue_paste_one_label")} keys="None" />
            <KeyRow os={keyOs} action={cq("settings.keybindings.screenshot_queue_paste_all_label").replace(/[:：]$/, "")} label={cq("settings.keybindings.screenshot_queue_paste_all_label")} keys="None" /></>}
          {l2 === "Zoom" && <><KeyRow os={keyOs} action="Terminal font: zoom in" label="Zoom in:" keys="Ctrl+=" /><KeyRow os={keyOs} action="Terminal font: zoom out" label="Zoom out:" keys="Ctrl+-" /><KeyRow os={keyOs} action="Terminal font: reset" label="Zoom reset:" keys="Ctrl+0" /></>}
          {/* Checked against the app for reveal and open surface only: it has no reveal action to bind, so there is no
              reveal row, and Explorer: open surface is its action, unbound in its tasty preset. */}
          {l2 === "Explorer" && <><KeyRow os={keyOs} action="Explorer: open surface" label="Open Explorer:" keys="None" /><KeyRow os={keyOs} action="Explorer: toggle favorites" keys="None" /></>}
          {l2 === "Scripts" && <><KeyRow os={keyOs} action="deploy-staging.lua" label="deploy-staging.lua" keys="Ctrl+Alt+1" /><KeyRow os={keyOs} action="rotate-logs.lua" label="rotate-logs.lua" keys="Ctrl+Alt+2" /></>}
          {l2 === "Preset" && <PresetSubtab os={keyOs} />}
          {/* 2026-11-10 (R-56) — macOS only. One Row (Select field-width-md, Cmd default) + RowCaption.
              settings.keybindings.alt_key_label / alt_key_cmd / alt_key_option / alt_key_desc. */}
          {l2 === "Alt key" &&
            <Row label="Alt key mapping:" caption={<RowCaption>Saved shortcuts stay the same; only the keys you press change. <KbCode>alt</KbCode> uses the selected key and <KbCode>extra</KbCode> the other.</RowCaption>}>
              <SSelect options={["Cmd", "Option"]} defaultValue="Cmd" style={{ width: "var(--tasty-field-width-md)" }} />
            </Row>}
          {l2 === "Import / Export" && <KbShareEntry onExport={() => openShare(["keybindings"])} onOpen={() => openShare(null)} />}
          {/* 2026-10-08 (batch 8) — real structure: plugin picker + per-command mode / slot / Reset (kb_plugins_subtab.jsx). */}
          {l2 === "Plugins" && KbPluginsSubtab && <KbPluginsSubtab os={keyOs} />}
          {/* 2026-12-10 — ten sub event slots (kb_sub_events_subtab.jsx). */}
          {l2 === subEventCopy("settings.keybindings.subtab.sub_events") && <KbSubEventsSubtab os={keyOs} />}
        </>
      );

    // ── Handler (generalized from "File Handler": file-routing subtabs, prefixed
    //    "File …", + the new Hook Handlers registry) ──
    if (l1 === "FileHandler") {
      if (l2 === "File Extension Mapping")
        return (
          <>
            <Mono>Extension → detectors (first match wins)</Mono>
            <ExtensionMapping />
          </>
        );
      // 2026-10-20 (file-handler-forms) — registered list + user add card + Save-pending add/remove: file_handlers.jsx
      if (l2 === "File Detectors") {

        return <FileDetectorsPane />;
      }
      if (l2 === "Hook Handlers")
        return <HookHandlers />;
      // File Handlers

      return <FileHandlersPane />;
    }

    // ── Misc (same sections on every OS) ──
    if (l1 === "Misc") {
      if (l2 === "Scripts")
        return <ScriptManager />;
      if (l2 === "Task pipeline")
        return (
          <>
            <Mono>Report limits</Mono>
            <Row label="Note size limit" caption={<RowCaption>One note longer than this is cut at a UTF-8 boundary and marked as truncated. Must be smaller than the attempt limit.</RowCaption>}><SInput mono defaultValue="1024" style={{ width: "var(--tasty-field-width-xs)" }} /><span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-number-field-unit-fg)" }}>B</span></Row>
            <Row label="Attempt report limit" caption={<RowCaption>Total note text kept for one task attempt. Notes past it are not stored, only counted.</RowCaption>}><SInput mono defaultValue="16384" style={{ width: "var(--tasty-field-width-xs)" }} /><span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-number-field-unit-fg)" }}>B</span></Row>
          </>
        );
      if (l2 === "Anomaly detection" && AnomalySubtab)
        return <AnomalySubtab />;
      if (l2 === "Child graph")
        return <ChildGraphSettings />;
      if (l2 === "Resource budget" && BudgetSubtab)
        return <BudgetSubtab />;
      return null;
    }

    // ── Plugins (each L2 is an installed plugin) ──
    if (l1 === "Plugins")
      return (
        <>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ width: "var(--tasty-status-dot-size)", height: "var(--tasty-status-dot-size)", borderRadius: "50%", background: "var(--tasty-accent-agent)" }} />
            <span style={{ fontSize: "var(--tasty-font-size-max)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)" }}>{l2}</span>
            <Tag variant="agent">plugin</Tag>
            <Tag variant="success" dot>running</Tag>
          </div>
          <Row label="Enabled:"><SSwitch defaultChecked /></Row>
          <Mono>Permissions</Mono>
          <div style={{ display: "flex", gap: "var(--tasty-space-sm)", flexWrap: "wrap" }}>
            <Tag mono>clipboard</Tag><Tag mono>fs:read</Tag><Tag mono>{"ipc:" + l2 + ".*"}</Tag>
          </div>
          <Mono>Keybindings</Mono>
          <KeyRow os={keyOs} action={l2 + ": run"} label={l2 + ": run"} keys="Ctrl+Alt+G" />
          <Row label="Binding mode:"><SSelect options={["Inherit (manifest)", "Custom", "Disabled"]} style={{ width: "var(--tasty-field-width-lg)" }} /></Row>
        </>
      );

    // General group (consolidated misc categories) ──
    if (l2 === "Notifications")
      return (
        <>
          <Row label="Enabled:"><SSwitch defaultChecked /></Row>
          <Row label="Sound:"><SSwitch /></Row>
          <Row label="Coalesce (ms):"><SInput mono defaultValue="400" style={{ width: "var(--tasty-field-width-xs)" }} /></Row>
        </>
      );
    if (l2 === "Accessibility")
      return (
        <>
          <Row label="Reduced motion:"><SSwitch /></Row>
          <Note>Skip UI fade/slide animations. Terminal output animations are unaffected — they are always 0ms.</Note>
          <Row label="Show modifier key hints:"><SSwitch defaultChecked /></Row>
          <Note>Show a floating panel of the available shortcuts while you hold a modifier key (Ctrl / Alt / Shift — macOS adds Cmd / Option). It appears after a brief hold and dismisses the moment you release.</Note>
          <Row label="High contrast:"><SSwitch disabled /></Row>
          <span style={{ fontSize: 11, color: "var(--tasty-text-muted)" }}>High contrast (coming soon)</span>
        </>
      );
    if (l2 === "Import / Export") return <ShareFilePage state={share} onState={setShare} onFlash={setToast} />;
    if (l2 === "Tasty Hub") return <HubPageDemo onFlash={setToast} />;
    if (l2 === "Permissions") {

      return <MacPermissionsPane scenario="none" />;
    }
    // General/General
    return (
      <>
        <Row label="Restore layout:"><SSwitch defaultChecked /></Row>
        <Row label="Close behavior:"><SSelect options={["Ask", "Minimize to background", "Quit"]} style={{ width: "var(--tasty-field-width-lg)" }} /></Row>
        {/* 2026-10-08 (batch 8) — the app's two description lines sit under THEIR rows (Row caption), not under the webhook callout. */}
        <Row label="Wheel scroll distance:" caption={<RowCaption>Lines scrolled per wheel notch in the terminal. Trackpads scroll by distance and ignore this.</RowCaption>}>
          <SInput mono defaultValue="3" style={{ width: "var(--tasty-field-width-xs)" }} /><span style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>lines</span>
        </Row>
        <Row label="Language:" caption={<RowCaption>Changing the language takes effect after Tasty restarts.</RowCaption>}><SSelect options={["English", "한국어", "日本語", "简体中文"]} style={{ width: "var(--tasty-field-width-md)" }} /></Row>
        {/* 2026-10-21 — explorer Properties time format. Applies on Save. */}
        <Row label="Time format in Properties:" caption={<RowCaption>Used for Modified, Created and Target modified in Explorer Properties, in this computer's time zone. Example: <span style={{ fontFamily: "var(--tasty-font-mono)", color: "var(--tasty-text-secondary)" }}>2026-10-21 12:12</span></RowCaption>}>
          <SSelect options={[{ value: "minutes", label: "Minutes" }, { value: "seconds", label: "Seconds" }, { value: "seconds_offset", label: "Seconds and UTC offset" }]} defaultValue="minutes" style={{ width: "var(--tasty-field-width-lg)" }} />
        </Row>
        {/* 2026-12-10 — the screenshot queue's history size (capture_queue_copy.js): a whole-number settings number field,
            0 to 100, default 10. Over 100: invalid edge + settings.number.range_between until commit, which saves 100. */}
        <Row label={cq("settings.general.screenshot_history_label")} caption={<RowCaption>{cq("settings.general.screenshot_history_desc")}</RowCaption>}>
          <SInput mono inputMode="numeric" defaultValue="10" style={{ width: "var(--tasty-field-width-xs)" }} inputStyle={{ textAlign: "right" }} />
        </Row>
        {/* 2026-10-07 — [webhook] allow_external. On the row grid; the warning callout is the row's own and is ALWAYS shown. Save/Cancel flow. */}
        <Row label="Accept webhook calls from other computers:" caption={<WarnCallout>When on, the webhook listener takes every network interface, so anyone who can reach its port can call your registered webhooks. When off, only programs on this computer can. Applies from the next start.</WarnCallout>}><SSwitch /></Row>
      </>
    );
  }

  const windowBox = (
      <div data-settings-window="" style={{ position: "relative", width: "var(--tasty-settings-window-width)", height: IS_LINUX ? "var(--tasty-settings-window-csd-height)" : "var(--tasty-settings-window-height)", flex: "none", display: "flex", flexDirection: "column", background: "var(--tasty-bg-panel)",
        border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden",
        boxShadow: frame === "bare" ? "none" : "var(--tasty-shadow-modal)" }}>
        {/* Linux only — the client-drawn title bar: drag area + close, no title (the L1 label names the window) */}
        {IS_LINUX && <SettingsTitleBarLinux active={windowActive} closeState={closeState} tooltipOpen={closeTooltip} onClose={onClose} onDrag={onTitleBarDrag} />}
        <SettingsL1Band l1={l1} onPick={pickL1} />
        <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
          <SettingsL2Sidebar items={shown} l1={l1} l2={l2} onPick={pickL2} filter={filter} onFilter={setFilter} plugins={isPlugins} isPluginSection={isPluginSection} separated={l2Separated(l1, os)} />

          {/* content */}
          <div style={{ position: "relative", flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
            {fullBleed ? (
              <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
                <SettingsPage.Provider value={page}>{body()}</SettingsPage.Provider>
              </div>
            ) : (
              <div className="tasty-scroll" style={{ flex: 1, padding: "var(--tasty-space-lg)", overflow: "auto" }}>
                {/* The 620 cap lives HERE — on the settings content column — so every
                    non-full-bleed subtab inherits it and no block carries its own width.
                    Full-bleed subtabs replace this column with their own layout. */}
                <div style={{ maxWidth: "var(--tasty-settings-content-max-width)", display: "flex", flexDirection: "column", gap: "var(--tasty-settings-row-gap)" }}>
                  <SettingsPage.Provider value={page}>{body()}</SettingsPage.Provider>
                </div>
              </div>
            )}
            {/* The window runs its own ToastManager (settings.rs) — export
                confirmation lands here, not in the main window. */}
            {toast && <WindowToast>{toast}</WindowToast>}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, padding: "var(--tasty-space-md) var(--tasty-size-14)",
              borderTop: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
              <Button variant="ghost" onClick={onClose}>Cancel</Button>
              <Button variant="primary" onClick={onSave ? () => onSave(saveDraft()) : onClose}>Save</Button>
            </div>
          </div>
        </div>
      </div>
  );
  const drafted = <DraftContext.Provider value={draft}>{windowBox}</DraftContext.Provider>;
  if (frame === "bare") return drafted;
  return <Scrim onClose={onClose}>{drafted}</Scrim>;
}

export { SettingsWindow, SettingsL1Band, SettingsL2Sidebar, KeyRow };
