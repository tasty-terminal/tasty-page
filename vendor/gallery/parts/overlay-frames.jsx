import React from "react";
import { MenuItem, Input, Select, Switch, Checkbox, Button, IconButton, Tag, Kbd, Table, StatusDot, Spinner, Icon, CenterState, Tooltip } from "../../components/index.js";
import { Stage } from "./specimen.jsx";
import { WorkspaceRunningCount } from "../../ui_kits/terminal/chrome.jsx";
import { AttachConnectionsSection } from "./settings-attach-section.jsx";
import { rt } from "../../ui_kits/terminal/overlays/remote_row_copy.js";
import { popupBorderColor, popupFocusAttr } from "../../ui_kits/terminal/overlays/shared.jsx";
import { useBannerMoreMenu, useBannerAffordance, BannerDismiss, MORE_APP_CLASS, MoreAppCss } from "../../ui_kits/terminal/overlays/banner.jsx";
import { PopupTitleBar } from "../../ui_kits/terminal/overlays/info_modal.jsx";
import { WarnBadge, LocalSshSection as KitLocalSshSection } from "../../ui_kits/terminal/overlays/remote_tool.jsx";

// Tasty Gallery — Overlays SHARED frames. Loaded by every overlays-*.html page
// (Dialogs / Windows / Popups & menus / Banners). Defines the scrim Backdrop, the
// icon set, and all live overlay frame components, then exposes them on
// parts/overlay-frames.jsx. No page content here — see overlays-<family>.jsx.

// Tasty Gallery — Overlays. The modal / popup layer: scrim recipe,
// command palette, the two-tier settings window, agent approval, and
// rename. These are the patterns an agent should copy for any new
// dialog — exact frame dimensions and the scrim contract are spec'd.



const NAV = [
  { id: "scrim", label: "Scrim & frame" },
  { id: "banner", label: "Banner" },
  { id: "palette", label: "Command palette" },
  { id: "tools", label: "Tools menu" },
  { id: "ports", label: "Listening ports" },
  { id: "remote", label: "Remote connections" },
  { id: "search", label: "Search bar" },
  { id: "switch", label: "Switch-number overlay" },
  { id: "approval", label: "Agent approval" },
  { id: "convert", label: "Convert surface" },
  { id: "filehandler", label: "File handler picker" },
  { id: "preset", label: "Apply preset" },
  { id: "preseteditor", label: "Preset editor" },
  { id: "markdown", label: "Markdown open" },
  { id: "rename", label: "Rename popup" },
  { id: "settings", label: "Settings window" },
];

// glyphs by name from the canonical set (icons/*.svg via <Icon name>)
const ic = {
  search: <Icon name="search" />,
  plus: <Icon name="plus" />,
  term: <Icon name="terminal" />,
  md: <Icon name="markdown" />,
  split: <Icon name="split" />,
  settings: <Icon name="settings" />,
  rocket: <Icon name="rocket" />,
  x: <Icon name="close" />,
  refresh: <Icon name="refresh" />,
  back: <Icon name="chevronLeft" />,
  tools: <Icon name="tools" />,
  port: <Icon name="port" />,
  remote: <Icon name="remote" />,
  swap: <Icon name="swap" />,
  file: <Icon name="file" />,
  edit: <Icon name="edit" />,
  layers: <Icon name="layers" />,
  download: <Icon name="download" />,
  funnel: <Icon name="filter" />,
  mouse: <Icon name="mouse" />,
  check: <Icon name="check" />,
  warn: <Icon name="alertTriangle" />,
  folder: <Icon name="folder" />,
};

// a faux app backdrop so the scrim reads correctly. scrim={false} keeps the backdrop and drops the scrim, for a
// centered popup that does not cover its scope (Approval).
// The window sits in the backdrop's flow, so the backdrop is never narrower than the window and a space-lg margin on
// each side (min-width: max-content). In a narrower column the stage scrolls to it instead of the backdrop cutting
// both of its sides. The app hint and the scrim are layers under it.
function Backdrop({ height = 360, blur = false, scrim = true, children }) {
  const top = children.props.align === "top";
  return (
    <div style={{ position: "relative", display: "grid", width: "100%", minWidth: "max-content", height, boxSizing: "border-box", borderRadius: "var(--tasty-radius)", overflow: "hidden",
      border: "1px solid var(--tasty-border-default)", background: "var(--tasty-bg-app)" }}>
      {/* hint of app chrome behind */}
      <div style={{ position: "absolute", inset: 0, padding: 14, opacity: 0.5, display: "flex", flexDirection: "column" }}>
        <div style={{ height: 28, background: "var(--tasty-bg-sidebar)", borderRadius: "var(--tasty-radius)", marginBottom: 10 }} />
        <div style={{ display: "flex", gap: 10, flex: 1, minHeight: 0 }}>
          <div style={{ width: 120, background: "var(--tasty-bg-sidebar)", borderRadius: "var(--tasty-radius)" }} />
          <div style={{ flex: 1, background: "var(--tasty-surface-terminal-focused-bg)", borderRadius: "var(--tasty-radius)" }} />
        </div>
      </div>
      {/* scrim — flat fill by default; the 1px blur (documented recipe) is opt-in
          so only the canonical Scrim spec pays the per-frame compositing cost */}
      <div style={{ position: "absolute", inset: 0, background: scrim ? "var(--tasty-scrim-bg)" : undefined, backdropFilter: scrim && blur ? "blur(var(--tasty-scrim-blur))" : undefined }} />
      <div style={{ position: "relative", minHeight: 0, display: "flex", alignItems: top ? "flex-start" : "center", justifyContent: "center",
        padding: `${top ? 40 : 0}px var(--tasty-space-lg) 0` }}>
        {children}
      </div>
    </div>
  );
}

// opaque: popup over an opaque-mode WebView page (2026-10-21) — square corner, no shadow, border kept
// ground: the search field is ground="raised" (2026-10-27). focused/value drive static state specimens.
// The app's commands, in the app's order (tasty-settings keybindings crud.rs GENERAL_BINDING_FIELDS), with their
// en labels less the trailing colon, their icons (command_palette.rs icon_for) and their default keys (preset_tasty;
// open_port_scanner has none). Only the first ten are carried. The empty query lists every host command in the app
// (74), so its frames show the first rows only; "split" (4 matches) and "zzz" (none) are the only queries the gallery
// draws whose whole result lies among these ten.
const PALETTE_APP_COMMANDS = [
  { label: "New workspace", sc: "Alt+N", icon: "plus" },
  { label: "New tab", sc: "Alt+T", icon: "terminal" },
  { label: "Pane split vertical", sc: "Alt+E", icon: "split" },
  { label: "Pane split horizontal", sc: "Alt+Shift+E", icon: "command" },
  { label: "Surface split vertical", sc: "Alt+D", icon: "command" },
  { label: "Surface split horizontal", sc: "Alt+Shift+D", icon: "command" },
  { label: "Toggle settings", sc: "Ctrl+,", icon: "settings" },
  { label: "Toggle notifications", sc: "Ctrl+Shift+I", icon: "command" },
  { label: "Toggle DAG list", sc: "Ctrl+Shift+G", icon: "command" },
  { label: "Open port scanner", sc: "", icon: "command" },
];
// The app's score (state/command_palette.rs match_score): a substring scores 1000 less its index, plus 500 at a word
// start; otherwise a subsequence scores 100 less the gaps between its letters; no match is null. Higher first, ties
// in command order.
function paletteScore(q, text) {
  const i = text.indexOf(q);
  if (i >= 0) return 1000 - i + (i === 0 || !/[a-z0-9]/i.test(text[i - 1]) ? 500 : 0);
  let k = 0, last = -1, gap = 0;
  for (let j = 0; j < text.length && k < q.length; j++) {
    if (text[j] === q[k]) { if (last >= 0) gap += j - last; last = j; k++; }
  }
  return k === q.length ? 100 - gap : null;
}
// value: the query. As the app (command_palette.rs row_highlighted), no row is highlighted while it is empty (the
// frame then draws the first `rows` of the app's full list, cut to the six above); with
// text the list keeps the commands that match, best score first, and the selection, back on the first match after
// each change, is highlighted. When nothing matches, the list holds the no-results line the kit card draws. The list
// keeps one row's height even then, as the app reserves it (command_palette.rs palette_row_height) and the kit card does.
// commands: the rows to filter, PALETTE_APP_COMMANDS unless a frame passes its own. A row with unavailable set cannot
// run, as the kit card's: a MenuItem disabled, never highlighted, so the highlight is the first match that can run and
// none when no match can. tip: the index of a drawn row that cannot run whose reason shows, frozen, as the shared
// Tooltip. tipSide "right" puts it right of the frame, level with the row (the kit card opens it there on pointer hover
// when the room has the bubble's width on the right); "bottom" puts it over the frame, centred, below the row (the kit
// card's place when neither side has that width and the row is in the upper half of the list). fitRoom: the frame
// takes at most its box's width, as the kit card takes at most its room's (the scrim room's max-width 100%), so in a
// box narrower than the palette it narrows instead of running past the box.
function PaletteFrame({ opaque = false, focused = false, value = "", rows = 4, commands = PALETTE_APP_COMMANDS, tip = -1, tipSide = "right", fitRoom = false } = {}) {
  const q = value.trim().toLowerCase();
  const items = commands.map((c, n) => ({ ...c, n, score: q ? paletteScore(q, c.label.toLowerCase()) : 0 }))
    .filter((c) => c.score !== null).sort((x, y) => y.score - x.score || x.n - y.n);
  const lit = q !== "" ? items.slice(0, rows).findIndex((c) => !c.unavailable) : -1;
  const outerRef = React.useRef(null);
  const [tipY, setTipY] = React.useState(null);
  React.useLayoutEffect(() => {
    const outer = outerRef.current;
    const row = outer && tip >= 0 ? outer.querySelector(`[data-palette-frame-row="${tip}"]`) : null;
    if (!row) return;
    const y = row.getBoundingClientRect().top - outer.getBoundingClientRect().top + (tipSide === "bottom" ? row.offsetHeight : row.offsetHeight / 2);
    if (y !== tipY) setTipY(y);
  });
  const tipItem = tip >= 0 ? items[tip] : null;
  return (
    <div ref={outerRef} style={{ position: "relative", width: "var(--tasty-palette-width)", ...(fitRoom ? { maxWidth: "100%" } : null) }}>
    <div align="top" style={{ width: fitRoom ? "100%" : "var(--tasty-palette-width)", background: "var(--tasty-surface-raised)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)",
      borderRadius: opaque ? "var(--tasty-webview-opaque-radius)" : "var(--tasty-radius)", overflow: "hidden", boxShadow: opaque ? "var(--tasty-webview-opaque-shadow)" : "var(--tasty-shadow-modal)" }}>
      {/* the kit card's and the app's measures (command_palette.rs): search space-md, list space-sm on all four sides,
          footer space-sm × space-md with label_font hints at font_size_caption */}
      <div style={{ padding: "var(--tasty-space-md)", borderBottom: "var(--tasty-border-width) solid var(--tasty-border-strong)" }}>
        <Input block ground="raised" focused={focused} icon={ic.search} placeholder="Type to search commands…" defaultValue={value} />
      </div>
      <div style={{ padding: "var(--tasty-space-sm)", minHeight: "calc(1 * var(--tasty-menu-item-height) + 2 * var(--tasty-space-sm))" }}>
        {items.length === 0 && <div style={{ fontSize: "var(--tasty-font-size-body)", fontStyle: "var(--tasty-font-style-absent)", color: "var(--tasty-text-muted-raised)" }}>No matching commands</div>}
        {items.slice(0, rows).map((i, n) => (
          <MenuItem key={i.label} label={i.label} icon={<Icon name={i.icon} />} active={n === lit} disabled={!!i.unavailable}
            data-palette-frame-row={n} shortcut={i.sc ? <Kbd keys={i.sc} /> : null} />
        ))}
      </div>
      <div style={{ display: "flex", gap: "var(--tasty-palette-hint-gap)", padding: "var(--tasty-space-sm) var(--tasty-space-md)", borderTop: "var(--tasty-border-width) solid var(--tasty-border-strong)",
        fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted-raised)" }}>
        <span>↑↓ navigate</span><span>↵ run</span><span>esc close</span>
      </div>
    </div>
    {tipItem && tipItem.unavailable && tipItem.reason && tipY != null && (
      /* a zero-size flex box at the row's point, so the Tooltip starts there (an inline box would sit it on a baseline) */
      <span style={{ position: "absolute", display: "flex", width: 0, height: 0, top: tipY, left: tipSide === "bottom" ? "50%" : "100%" }}>
        <Tooltip open placement={tipSide} content={tipItem.reason}><span style={{ display: "block", width: 0, height: 0 }} /></Tooltip>
      </span>
    )}
    </div>
  );
}

// Approval does not cover its scope (no scrim), so the window under it keeps taking input and the frame takes the
// popover shadow, the lift of a floating surface with no scrim.
function ApprovalFrame() {
  return (
    <div style={{ width: "var(--tasty-approval-width)", background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)",
      borderRadius: "var(--tasty-radius)", overflow: "hidden", boxShadow: "var(--tasty-shadow-popover)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", padding: "var(--tasty-transfer-header-pad-y) var(--tasty-transfer-pad-x)", borderBottom: "1px solid var(--tasty-separator)" }}>
        <span style={{ width: 7, height: 7, borderRadius: "50%", background: "var(--tasty-accent-agent)" }} />
        <span style={{ fontSize: 14, fontWeight: 600 }}>Approve agent action</span>
        <Tag variant="agent" style={{ marginLeft: "auto" }}>agent</Tag>
      </div>
      <div style={{ padding: "var(--tasty-transfer-pad-x)", display: "flex", flexDirection: "column", gap: "var(--tasty-transfer-body-gap)" }}>
        <p style={{ margin: 0, fontSize: 13, color: "var(--tasty-text-secondary)", lineHeight: 1.5 }}>
          The agent <b style={{ color: "var(--tasty-text-primary)" }}>ai-review</b> wants to run a command in <span className="ic">s_01HXK9</span>:
        </p>
        <pre style={{ margin: 0, background: "var(--tasty-surface-terminal-focused-bg)", border: "1px solid var(--tasty-separator)", borderRadius: "var(--tasty-radius)",
          padding: "10px 12px", fontFamily: "var(--tasty-font-mono)", fontSize: 12.5, color: "var(--tasty-text-primary)", overflow: "auto" }}>
git push --force origin main</pre>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <Tag variant="danger" dot>destructive</Tag><Tag mono>fs:write</Tag><Tag mono>net</Tag>
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: "var(--tasty-space-sm)", padding: "var(--tasty-transfer-footer-pad-y) var(--tasty-transfer-pad-x)", borderTop: "1px solid var(--tasty-separator)" }}>
        <Button variant="ghost">Deny</Button>
        <Button variant="secondary">Allow once</Button>
        <Button variant="agent">Always allow</Button>
      </div>
    </div>
  );
}

function RenameFrame() {
  return (
    <div style={{ width: 360, background: "var(--tasty-dialog-bg)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)",
      borderRadius: "var(--tasty-radius)", overflow: "hidden", boxShadow: "var(--tasty-shadow-modal)" }}>
      <div style={{ padding: "14px 14px 0" }}>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 2 }}>Rename workspace</div>
        <div style={{ fontSize: 12, color: "var(--tasty-text-muted)", marginBottom: 12 }}>Press <Kbd keys="↵" /> to confirm, <Kbd keys="Esc" /> to cancel.</div>
        <Input block autoFocus defaultValue="tasty-core" />
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, padding: 14 }}>
        <Button variant="ghost">Cancel</Button>
        <Button variant="primary">Rename</Button>
      </div>
    </div>
  );
}

const THEME_PRESET_SWATCHES = ["var(--tasty-bg-app)", "var(--tasty-bg-panel)", "var(--tasty-accent-primary)", "var(--tasty-accent-agent)", "var(--tasty-accent-success)"];
function SettingsFrame() {
  const L1 = ["General", "Appearance", "Keybindings", "Plugins"];
  const L2 = ["Theme", "General", "Terminal"];
  return (
    <div style={{ width: 620, height: 380, display: "flex", flexDirection: "column", background: "var(--tasty-bg-panel)",
      border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden", boxShadow: "var(--tasty-shadow-modal)" }}>
      {/* L1 top tabs */}
      <div style={{ display: "flex", alignItems: "center", height: 44, flex: "none", padding: "0 12px", gap: 2,
        borderBottom: "1px solid var(--tasty-separator)", background: "var(--tasty-bg-sidebar)" }}>
        <span style={{ fontSize: 14, fontWeight: 700 }}>Settings</span>
        <span style={{ width: 1, height: 20, background: "var(--tasty-separator)", margin: "0 14px 0 6px" }} />
        {L1.map((t, i) => (
          <span key={t} style={{ height: 43, padding: "0 13px", display: "inline-flex", alignItems: "center", fontSize: 13,
            color: i === 1 ? "var(--tasty-text-primary)" : "var(--tasty-text-muted)", fontWeight: i === 1 ? 600 : 400,
            borderBottom: i === 1 ? "2px solid var(--tasty-accent-primary)" : "2px solid transparent" }}>{t}</span>
        ))}
      </div>
      <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
        {/* L2 sidebar */}
        <div style={{ width: 168, flex: "none", background: "var(--tasty-bg-sidebar)", borderRight: "1px solid var(--tasty-separator)" }}>
          <div style={{ padding: 8, borderBottom: "1px solid var(--tasty-separator)" }}><Input block icon={ic.search} placeholder="Filter…" /></div>
          <div style={{ padding: 6 }}>
            {L2.map((s, i) => (
              <div key={s} style={{ padding: "5px 8px", borderRadius: "var(--tasty-radius-sm)", fontSize: 13,
                color: i === 0 ? "var(--tasty-text-on-active)" : "var(--tasty-text-muted)", background: i === 0 ? "var(--tasty-surface-active)" : "transparent" }}>{s}</div>
            ))}
          </div>
        </div>
        {/* content */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
          <div style={{ flex: 1, padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ fontFamily: "var(--tasty-font-label)", fontSize: 10, textTransform: "uppercase", letterSpacing: ".06em", color: "var(--tasty-text-muted)" }}>Theme preset</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {/* Each card shows its own preset, whatever the page theme: the swatch strip takes that theme's
                  data-theme and reads its roles (app, panel, primary, agent, success). */}
              {[["Catppuccin Mocha", "mocha", true], ["Catppuccin Latte", "latte", false]].map(([label, preset, on]) => (
                <div key={label} style={{ border: on ? "1px solid var(--tasty-accent-primary)" : "1px solid var(--tasty-border-default)",
                  borderRadius: "var(--tasty-radius)", overflow: "hidden", boxShadow: on ? "0 0 0 1px var(--tasty-accent-primary)" : "none" }}>
                  <div data-theme={preset} style={{ display: "flex", height: 34 }}>{THEME_PRESET_SWATCHES.map((c) => <div key={c} style={{ flex: 1, background: c }} />)}</div>
                  <div style={{ padding: "6px 9px", background: "var(--tasty-bg-panel)", fontSize: 12 }}>{label}</div>
                </div>
              ))}
            </div>
            <p style={{ fontSize: 12, color: "var(--tasty-text-muted)", margin: 0, lineHeight: 1.5 }}>Selecting a preset resets all surface colors.</p>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "var(--tasty-space-sm)", padding: "var(--tasty-transfer-footer-pad-y) var(--tasty-transfer-pad-x)", borderTop: "1px solid var(--tasty-separator)" }}>
            <Button variant="ghost">Cancel</Button><Button variant="primary">Save</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Settings › General › Overlay — toast duration: the settings number shape
// (mono Input · static "s" suffix · clamp on commit). DragValue retired 2026-10-07.
// Name kept (ToastDragValue) so existing imports keep resolving.
function ToastDragValue({ state = "rest", v = "2.0" }) {
  const bad = state === "invalid";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
      <span style={{ flex: "none", width: "var(--tasty-field-width-xs)" }}>
        <Input block defaultValue={bad ? "14" : v} invalid={bad} focused={state === "editing"} aria-invalid={bad || undefined}
          inputStyle={{ fontFamily: "var(--tasty-font-mono)", textAlign: "right" }} />
      </span>
      <span style={{ flex: "none", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>s</span>
    </span>
  );
}
const ToastDurationField = ToastDragValue;

function SettingsGeneralOverlayFrame() {
  const L1 = ["General", "Appearance", "Keybindings", "Plugins"];
  const L2 = ["General", "Notifications", "Accessibility", "Overlay"];
  const active = 3;
  return (
    <div style={{ width: 620, height: 380, display: "flex", flexDirection: "column", background: "var(--tasty-bg-panel)",
      border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden", boxShadow: "var(--tasty-shadow-modal)" }}>
      <div style={{ display: "flex", alignItems: "center", height: 44, flex: "none", padding: "0 12px", gap: 2,
        borderBottom: "1px solid var(--tasty-separator)", background: "var(--tasty-bg-sidebar)" }}>
        <span style={{ fontSize: 14, fontWeight: 700 }}>Settings</span>
        <span style={{ width: 1, height: 20, background: "var(--tasty-separator)", margin: "0 14px 0 6px" }} />
        {L1.map((t, i) => (
          <span key={t} style={{ height: 43, padding: "0 13px", display: "inline-flex", alignItems: "center", fontSize: 13,
            color: i === 0 ? "var(--tasty-text-primary)" : "var(--tasty-text-muted)", fontWeight: i === 0 ? 600 : 400,
            borderBottom: i === 0 ? "2px solid var(--tasty-accent-primary)" : "2px solid transparent" }}>{t}</span>
        ))}
      </div>
      <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
        <div style={{ width: 168, flex: "none", background: "var(--tasty-bg-sidebar)", borderRight: "1px solid var(--tasty-separator)" }}>
          <div style={{ padding: 8, borderBottom: "1px solid var(--tasty-separator)" }}><Input block icon={ic.search} placeholder="Filter…" /></div>
          <div style={{ padding: 6 }}>
            {L2.map((s, i) => (
              <div key={s} style={{ padding: "5px 8px", borderRadius: "var(--tasty-radius-sm)", fontSize: 13,
                color: i === active ? "var(--tasty-text-on-active)" : "var(--tasty-text-muted)", background: i === active ? "var(--tasty-surface-active)" : "transparent" }}>{s}</div>
            ))}
          </div>
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
          <div style={{ flex: 1, padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ fontFamily: "var(--tasty-font-label)", fontSize: 10, textTransform: "uppercase", letterSpacing: ".06em", color: "var(--tasty-text-muted)" }}>Toast</div>
            <div style={{ display: "grid", gridTemplateColumns: "180px 1fr", alignItems: "center" }}>
              <span style={{ fontSize: 13 }}>Toast duration</span>
              <span><ToastDragValue /></span>
            </div>
            <p style={{ fontSize: 12, color: "var(--tasty-text-muted)", margin: 0, lineHeight: 1.5 }}>How long a toast stays on screen before it auto-dismisses. 1.0–10.0 seconds, in steps of 0.5.</p>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "var(--tasty-space-sm)", padding: "var(--tasty-transfer-footer-pad-y) var(--tasty-transfer-pad-x)", borderTop: "1px solid var(--tasty-separator)" }}>
            <Button variant="ghost">Cancel</Button><Button variant="primary">Save</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Settings › General › Remote transfer (dir + max_mb) and Remote attach (disconnect time) ──
// The window chrome is shared by the two subtabs; the content column reads tokens only.
function SettingsRemoteFrameShell({ active, children }) {
  const L1 = ["General", "Appearance", "Keybindings", "Plugins"];
  const L2 = ["General", "Notifications", "Accessibility", "Overlay", "Remote transfer", "Remote attach"];
  return (
    <div style={{ width: 620, height: 380, display: "flex", flexDirection: "column", background: "var(--tasty-bg-panel)",
      border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden", boxShadow: "var(--tasty-shadow-modal)" }}>
      <div style={{ display: "flex", alignItems: "center", height: 44, flex: "none", padding: "0 12px", gap: 2,
        borderBottom: "1px solid var(--tasty-separator)", background: "var(--tasty-bg-sidebar)" }}>
        <span style={{ fontSize: 14, fontWeight: 700 }}>Settings</span>
        <span style={{ width: 1, height: 20, background: "var(--tasty-separator)", margin: "0 14px 0 6px" }} />
        {L1.map((t, i) => (
          <span key={t} style={{ height: 43, padding: "0 13px", display: "inline-flex", alignItems: "center", fontSize: 13,
            color: i === 0 ? "var(--tasty-text-primary)" : "var(--tasty-text-muted)", fontWeight: i === 0 ? 600 : 400,
            borderBottom: i === 0 ? "2px solid var(--tasty-accent-primary)" : "2px solid transparent" }}>{t}</span>
        ))}
      </div>
      <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
        <div style={{ width: 168, flex: "none", background: "var(--tasty-bg-sidebar)", borderRight: "1px solid var(--tasty-separator)" }}>
          <div style={{ padding: 8, borderBottom: "1px solid var(--tasty-separator)" }}><Input block icon={ic.search} placeholder="Filter…" /></div>
          <div style={{ padding: 6 }}>
            {L2.map((s, i) => (
              <div key={s} style={{ padding: "5px 8px", borderRadius: "var(--tasty-radius-sm)", fontSize: 13,
                color: i === active ? "var(--tasty-text-on-active)" : "var(--tasty-text-muted)", background: i === active ? "var(--tasty-surface-active)" : "transparent" }}>{s}</div>
            ))}
          </div>
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
          {/* The content column scrolls vertically, as the app's settings body does, so a longer caption or range line stays readable in the fixed frame. */}
          <div className="tasty-scroll" style={{ flex: 1, padding: "var(--tasty-space-lg)", display: "flex", flexDirection: "column", gap: "var(--tasty-settings-row-gap)", minHeight: 0, overflowX: "hidden", overflowY: "auto" }}>{children}</div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "var(--tasty-space-sm)", padding: "var(--tasty-transfer-footer-pad-y) var(--tasty-transfer-pad-x)", borderTop: "1px solid var(--tasty-separator)" }}>
            <Button variant="ghost">Cancel</Button><Button variant="primary">Save</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

const settingsRowGrid = { display: "grid", gridTemplateColumns: "var(--tasty-settings-label-width) minmax(0, 1fr)", alignItems: "center", gap: "var(--tasty-settings-label-gap)", minHeight: "var(--tasty-settings-row-min-height)" };
const settingsRowLabel = { fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-secondary)" };
const settingsRowCaption = { margin: 0, fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-muted)", maxWidth: "var(--tasty-measure-md)" };
const settingsRowGroup = { display: "flex", flexDirection: "column", gap: "var(--tasty-settings-row-caption-gap)" };

function SettingsRemoteTransferFrame() {
  return (
    <SettingsRemoteFrameShell active={4}>
      <div style={{ fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-micro)", textTransform: "uppercase", letterSpacing: "var(--tasty-letter-spacing-caps)", color: "var(--tasty-text-muted)" }}>Received files</div>
      <div style={settingsRowGroup}>
        <div style={settingsRowGrid}>
          <span style={settingsRowLabel}>Save folder</span>
          <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", minWidth: 0 }}>
            <span style={{ display: "flex", flex: 1, minWidth: 0 }}><Input block mono defaultValue="~/.tasty/transfers/" /></span>
            <Button variant="secondary" size="sm" leadingIcon={ic.folder} style={{ flex: "none" }}>Browse…</Button>
          </div>
        </div>
        <p style={settingsRowCaption}>Where files received from a remote workspace are saved.</p>
      </div>
      <div style={{ height: "var(--tasty-border-width)", background: "var(--tasty-separator)", flex: "none" }} />
      <div style={settingsRowGroup}>
        <div style={settingsRowGrid}>
          <span style={settingsRowLabel}>Maximum size</span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--tasty-number-field-unit-gap)" }}>
            <span style={{ display: "inline-flex", flex: "none", width: "var(--tasty-number-field-min-width)" }}><Input block mono defaultValue="500" inputStyle={{ textAlign: "right" }} /></span>
            <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>MiB</span>
          </span>
        </div>
        <p style={settingsRowCaption}>Total the folder may hold. A transfer that would push it past this limit is rejected before it starts.</p>
      </div>
    </SettingsRemoteFrameShell>
  );
}

function SettingsRemoteAttachFrame({ attachText }) {
  return (
    <SettingsRemoteFrameShell active={5}>
      <AttachConnectionsSection text={attachText} />
    </SettingsRemoteFrameShell>
  );
}

// ── Remote transfer — progress popup (PopupDef, auto-closes on completion) ──
// Two uses, two meanings for the one button (2026-11-10): the upload popup's Cancel
// only hides the view and the transfer goes on; the download-and-run popup's button
// stops the download and discards what was received. So the download use passes its
// own title and a button that names the stop — it never reads "Cancel".
function TransferProgressFrame({ name = "sprint-42-demo.mp4", pct = 27, done = "34.6 MiB", total = "128.0 MiB", rate = "2.1 MiB/s",
  title = "Receiving file", action = "Cancel" }) {
  return (
    <div style={{ width: "var(--tasty-transfer-popup-width)", background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)",
      borderRadius: "var(--tasty-radius)", overflow: "hidden", boxShadow: "var(--tasty-shadow-modal)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", padding: "var(--tasty-transfer-header-pad-y) var(--tasty-transfer-pad-x)", borderBottom: "1px solid var(--tasty-separator)" }}>
        <span style={{ display: "inline-flex", color: "var(--tasty-text-muted)" }}>{ic.download}</span>
        <span style={{ fontSize: 14, fontWeight: 600 }}>{title}</span>
        <span style={{ marginLeft: "auto", fontFamily: "var(--tasty-font-mono)", fontSize: 12, color: "var(--tasty-text-muted)" }}>{pct}%</span>
      </div>
      <div style={{ padding: "var(--tasty-transfer-pad-x)", display: "flex", flexDirection: "column", gap: "var(--tasty-transfer-body-gap)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
          <span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-text-muted)" }}>{ic.file}</span>
          <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
            fontFamily: "var(--tasty-font-mono)", fontSize: 13, color: "var(--tasty-text-primary)" }}>{name}</span>
        </div>
        <div style={{ height: "var(--tasty-progress-height)", background: "var(--tasty-progress-track-bg)", borderRadius: "var(--tasty-progress-radius)", overflow: "hidden" }}>
          <div style={{ width: pct + "%", height: "100%", background: "var(--tasty-progress-fill-bg)" }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "var(--tasty-font-mono)", fontSize: 11.5, color: "var(--tasty-text-muted)" }}>
          <span>{done} / {total}</span><span>{rate}</span>
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", padding: "var(--tasty-transfer-footer-pad-y) var(--tasty-transfer-pad-x)", borderTop: "1px solid var(--tasty-separator)" }}>
        <Button variant="ghost">{action}</Button>
      </div>
    </div>
  );
}

// ── Remote transfer — error / rejected popup ──
// reasonKind (2026-11-10): "machine" quotes the reported cause verbatim in mono (copyable);
// "sentence" is a translated sentence per cause (download and run) and reads in the UI face,
// so ko / ja / zh-Hans are not set in the mono stack. Same well, same danger ink.
function TransferErrorFrame({ retry = false, name = "sprint-42-demo.mp4", reason = "capacity exceeded — transfers folder is at its 500 MiB limit", title = "Transfer failed", reasonKind = "machine" }) {
  const reasonFont = reasonKind === "sentence"
    ? { fontFamily: "var(--tasty-font-ui)", fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)" }
    : { fontFamily: "var(--tasty-font-mono)", fontSize: 12 };
  return (
    <div style={{ width: "var(--tasty-transfer-popup-width)", background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)",
      borderRadius: "var(--tasty-radius)", overflow: "hidden", boxShadow: "var(--tasty-shadow-modal)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", padding: "var(--tasty-transfer-header-pad-y) var(--tasty-transfer-pad-x)", borderBottom: "1px solid var(--tasty-separator)" }}>
        <span style={{ display: "inline-flex", color: "var(--tasty-accent-danger-raised)" }}>{ic.warn}</span>
        <span style={{ fontSize: 14, fontWeight: 600 }}>{title}</span>
      </div>
      <div style={{ padding: "var(--tasty-transfer-pad-x)", display: "flex", flexDirection: "column", gap: "var(--tasty-transfer-body-gap)" }}>
        <p style={{ margin: 0, fontSize: 13, color: "var(--tasty-text-secondary)", lineHeight: 1.5 }}>
          <b style={{ color: "var(--tasty-text-primary)", fontFamily: "var(--tasty-font-mono)", fontWeight: 600 }}>{name}</b> could not be received.
        </p>
        <div style={{ background: "var(--tasty-bg-app)", border: "1px solid var(--tasty-separator)", borderRadius: "var(--tasty-radius)",
          padding: "var(--tasty-transfer-well-pad-y) var(--tasty-transfer-well-pad-x)", ...reasonFont, color: "var(--tasty-accent-danger-raised)" }}>{reason}</div>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: "var(--tasty-space-sm)", padding: "var(--tasty-transfer-footer-pad-y) var(--tasty-transfer-pad-x)", borderTop: "1px solid var(--tasty-separator)" }}>
        {retry ? <Button variant="ghost">Dismiss</Button> : null}
        {retry ? <Button variant="secondary">Retry</Button> : <Button variant="secondary">Dismiss</Button>}
      </div>
    </div>
  );
}

// ── Remote file — download and run (2026-11-10) ──
// Opening a mirror file that nothing on the remote host can open shows this dialog in
// place of the old window toast (explorer.state.remote_open_unsupported). It is not the
// handler picker: no list, no Open — one explicit action, offered only here. Same family
// as the transfer popups (width, insets, scrim) because it leads into them.
const DR_COPY = {
  en: {
    title: "No handler on the remote host can open this file",
    description: "Download this file to this computer and open it with the locally configured handler? The file on the remote host stays unchanged.",
    single: "One file only. Folders are not supported.",
    run: "Download and run",
    cancel: "Cancel",
    old: "Tasty on the remote host is too old to send files. Update it to use “Download and run”.",
    largeTitle: "Download a file larger than 1 MiB?",
    largeBody: (size) => `This file is ${size} (over 1 MiB). Downloading may take a while.`,
  },
  ko: {
    title: "원격 호스트에 이 파일을 열 수 있는 핸들러가 없습니다",
    description: "이 파일을 이 컴퓨터로 다운로드하고 로컬에 설정된 핸들러로 여시겠습니까? 원격 호스트의 파일은 그대로 유지됩니다.",
    single: "파일 하나만 지원합니다. 폴더는 지원하지 않습니다.",
    run: "다운로드 후 실행",
    cancel: "취소",
    old: "원격 호스트의 Tasty 버전이 오래되어 파일을 전송할 수 없습니다. 원격 호스트의 Tasty를 업데이트하면 ‘다운로드 후 실행’을 사용할 수 있습니다.",
    largeTitle: "1 MiB보다 큰 파일을 다운로드하시겠습니까?",
    largeBody: (size) => `파일 크기는 ${size}이며 1 MiB를 초과합니다. 다운로드에 시간이 걸릴 수 있습니다.`,
  },
};
const DR_SHELL = { width: "var(--tasty-transfer-popup-width)", background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)",
  borderRadius: "var(--tasty-radius)", overflow: "hidden", boxShadow: "var(--tasty-shadow-modal)", textAlign: "left" };
const DR_HEAD = { padding: "var(--tasty-transfer-header-pad-y) var(--tasty-transfer-pad-x)", borderBottom: "1px solid var(--tasty-separator)",
  display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" };
const DR_BODY = { padding: "var(--tasty-transfer-pad-x)", display: "flex", flexDirection: "column", gap: "var(--tasty-transfer-body-gap)" };
const DR_FOOT = { display: "flex", justifyContent: "flex-end", gap: "var(--tasty-space-sm)", padding: "var(--tasty-transfer-footer-pad-y) var(--tasty-transfer-pad-x)", borderTop: "1px solid var(--tasty-separator)" };

// server: "ready" — the connection announced the file-download capability; "old" — it did not,
// so the action is drawn disabled and the reason line says why (always visible, never a tooltip).
function DownloadRunFrame({ host = "host", path = "reports/q3-summary.xlsx", server = "ready", lang = "en" }) {
  const c = DR_COPY[lang];
  return (
    <div data-download-run={server} style={DR_SHELL}>
      <div style={DR_HEAD}>
        <span style={{ fontSize: "var(--tasty-font-size-max)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)" }}>{c.title}</span>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", minWidth: 0 }}>
          <FhRemoteMark host={host} lang={lang} />
          <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)",
            whiteSpace: "nowrap", overflow: "hidden", textOverflow: "clip", minWidth: 0 }}>{path}</span>
        </div>
      </div>
      <div style={DR_BODY}>
        <p style={{ margin: 0, fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-secondary)" }}>{c.description}</p>
        <p style={{ margin: 0, fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-muted)" }}>{c.single}</p>
        {server === "old" && (
          <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-space-sm)", padding: "var(--tasty-transfer-well-pad-y) var(--tasty-transfer-well-pad-x)",
            background: "var(--tasty-surface-raised)", borderRadius: "var(--tasty-radius)" }}>
            <span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-accent-info-raised)" }}><Icon name="info" size="var(--tasty-icon-size-sm)" /></span>
            <span style={{ fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-secondary)" }}>{c.old}</span>
          </div>
        )}
      </div>
      <div style={DR_FOOT}>
        <Button variant="ghost">{c.cancel}</Button>
        <Button variant="primary" leadingIcon={<Icon name="download" />} disabled={server === "old"}>{c.run}</Button>
      </div>
    </div>
  );
}

// Shown once, after the action was pressed, when the file is over 1 MiB (1,048,576 bytes).
function DownloadRunLargeFrame({ name = "build-artifacts.tar.gz", size = "3.2 MiB", lang = "en" }) {
  const c = DR_COPY[lang];
  return (
    <div data-download-run="large" style={DR_SHELL}>
      <div style={{ ...DR_HEAD, flexDirection: "row", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
        <span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-accent-attention-raised)" }}>{ic.warn}</span>
        <span style={{ fontSize: "var(--tasty-font-size-max)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)" }}>{c.largeTitle}</span>
      </div>
      <div style={DR_BODY}>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", minWidth: 0 }}>
          <span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-text-muted)" }}>{ic.file}</span>
          <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
            fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-primary)" }}>{name}</span>
        </div>
        <p style={{ margin: 0, fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-secondary)" }}>{c.largeBody(size)}</p>
      </div>
      <div style={DR_FOOT}>
        <Button variant="ghost">{c.cancel}</Button>
        <Button variant="primary" leadingIcon={<Icon name="download" />}>{c.run}</Button>
      </div>
    </div>
  );
}

// ── Tools menu — as wide as its longest row (160 to 240), on the top edge of the sidebar Tools button, no scrim ──
// The menu's bottom sits on the button's top edge (gap 0) and its left on the button's left edge, as the kit places it.
// builtin / active (2026-11-10): the graph page reuses this frame for the child graph entry.
const TOOLS_MENU_BUILTIN = ["Command palette…", "Listening ports…", "Remote connections…", "Presets", "Tutorial…", "Task DAGs", "Open child graph", "Open File…"];
function ToolsMenuFrame({ builtin = TOOLS_MENU_BUILTIN, active, height = 400 }) {
  const plugin = ["Clipboard Viewer", "Git"];
  return (
    <div style={{ position: "relative", width: "100%", height, borderRadius: "var(--tasty-radius)", overflow: "hidden",
      border: "1px solid var(--tasty-border-default)", background: "var(--tasty-bg-app)" }}>
      {/* faux sidebar with a Tools button at the bottom */}
      <div style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: 150, background: "var(--tasty-bg-sidebar)",
        borderRight: "1px solid var(--tasty-separator)", display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: "var(--tasty-space-sm)" }}>
        <Button variant="ghost" size="sm" block ground="active" leadingIcon={ic.tools} style={{ justifyContent: "flex-start", background: "var(--tasty-surface-active)" }}>Tools</Button>
      </div>
      {/* the menu, anchored above the button */}
      <div role="menu" aria-label="Tools" style={{ position: "absolute", left: "var(--tasty-space-sm)", bottom: "calc(var(--tasty-space-sm) + var(--tasty-button-height-sm))", width: "max-content", minWidth: "var(--tasty-tools-menu-min-width)", maxWidth: "var(--tasty-tools-menu-max-width)", boxSizing: "border-box", whiteSpace: "nowrap",
        background: "var(--tasty-menu-bg)", border: "var(--tasty-border-width) solid var(--tasty-menu-border)",
        borderRadius: "var(--tasty-menu-radius)", padding: "var(--tasty-popup-content-margin)", boxShadow: "var(--tasty-shadow-popover)" }}>
        {builtin.map((l) => <MenuItem key={l} label={l} active={l === active} />)}
        <MenuItem separator />
        {plugin.map((l) => <MenuItem key={l} label={l} />)}
      </div>
    </div>
  );
}

// ── Listening ports — favorites section (design SoT: the popup's only WRITING
// control). Star = accent-warning gold when registered, muted outline when not;
// identity is (addr, port). The section is bounded — caption 22 + list capped at
// --tasty-port-favorites-max-height (112 = 5 rows) — and ignores the search box,
// the scope checkbox and the sort: it always reports the FULL system scan.
function PortStarG({ on }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", flex: "none",
      width: "var(--tasty-control-height-tree)", height: "var(--tasty-control-height-tree)", borderRadius: "var(--tasty-radius-sm)",
      color: on ? "var(--tasty-port-star-on)" : "var(--tasty-port-star-off)" }}>
      <Icon name={on ? "starFill" : "star"} size="var(--tasty-icon-size-sm)" />
    </span>
  );
}

function PortsFavoritesG({ favorites = "mixed" }) {
  const sets = {
    mixed: [["127.0.0.1:5173", "vite · 48990 · Project A", "LISTEN"],
            ["0.0.0.0:8080", "tasty-agent · 50321 · Project B", "LISTEN"],
            ["127.0.0.1:5432", "postgres · 1192", "LISTEN"],
            ["127.0.0.1:9999", "not running", "NONE"]],
    scrolling: [["127.0.0.1:3000", "node · 48213 · Project A", "LISTEN"],
            ["127.0.0.1:5173", "vite · 48990 · Project A", "LISTEN"],
            ["127.0.0.1:5432", "postgres · 1192", "LISTEN"],
            ["127.0.0.1:6379", "redis-server · 1456", "LISTEN"],
            ["0.0.0.0:8080", "tasty-agent · 50321 · Project B", "LISTEN"],
            ["127.0.0.1:9229", "node · 48213 · Project A", "CLOSE_WAIT"],
            ["127.0.0.1:9999", "not running", "NONE"]],
    empty: [],
  };
  const rows = sets[favorites] || sets.mixed;
  const cap = { fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-micro)", color: "var(--tasty-text-muted)" };
  return (
    <div style={{ flex: "none", background: "var(--tasty-port-favorites-bg)",
      borderBottom: "var(--tasty-border-width) solid var(--tasty-port-favorites-border)" }}>
      <div style={{ display: "flex", alignItems: "center", height: "var(--tasty-control-height-tree)", padding: "0 var(--tasty-ports-pad-x)" }}>
        <span style={{ ...cap, textTransform: "uppercase", letterSpacing: "var(--tasty-letter-spacing-caps)" }}>
          Favorites{rows.length > 0 && ` · ${rows.length}`}
        </span>
        <div style={{ flex: 1 }} />
        <span style={{ ...cap, color: "var(--tasty-text-placeholder)" }}>system-wide</span>
      </div>
      {rows.length === 0 ? (
        <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-xs)", height: "var(--tasty-control-height-tree)", padding: "0 var(--tasty-ports-pad-x)", color: "var(--tasty-text-muted)" }}>
          <span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-glyph-dim)" }}><Icon name="star" size="var(--tasty-icon-size-sm)" /></span>
          <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: "var(--tasty-font-size-caption)", fontStyle: "var(--tasty-font-style-absent)" }}>No favorites yet — click a star in the list below to pin a port.</span>
        </div>
      ) : (
        <div className="tasty-scroll" style={{ maxHeight: "var(--tasty-port-favorites-max-height)", overflowY: "auto" }}>
          {rows.map(([addr, meta, state]) => (
            <div key={addr} style={{ display: "flex", alignItems: "center", height: "var(--tasty-port-favorites-row-height)", padding: "0 var(--tasty-ports-pad-x) 0 0" }}>
              <span style={{ width: "var(--tasty-port-star-col-width)", display: "inline-flex", justifyContent: "center", flex: "none" }}>
                <PortStarG on />
              </span>
              <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-primary)", flex: "none" }}>{addr}</span>
              <span style={{ flex: 1, minWidth: "var(--tasty-space-md)", paddingLeft: "var(--tasty-space-md)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{meta}</span>
              <span style={{ flex: "none", display: "inline-flex", justifyContent: "flex-end", minWidth: "var(--tasty-port-favorites-state-min-width)" }}>
                {state === "NONE"
                  ? <StatusDot status="idle" label="NONE" />
                  : <StatusDot status={state === "LISTEN" ? "running" : "waiting"} pulse={state === "LISTEN"} label={state} />}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Listening ports — 660×520 table popup built on the Table component ──
// Shared with the "Process column" specimen (overlays-windows.jsx) so both draw the same columns.
const PortsDash = () => <span style={{ color: "var(--tasty-text-muted)" }}>—</span>;
const PORTS_COLUMNS = [
  { key: "fav", header: "", tight: true, width: "var(--tasty-port-star-col-width)",
    render: (_v, row) => <PortStarG on={row.port === 5173 || row.port === 8080} /> },
  { key: "port", header: "Port", align: "right", mono: true, sortable: true, width: "var(--tasty-port-port-col-width)" },
  { key: "proto", header: "Proto", mono: true, width: "var(--tasty-port-proto-col-width)" },
  // 2026-10-08 (batch 8) — Address is pinned at its 140 floor; Process (width 100%) takes ALL spare width.
  { key: "addr", header: "Address", mono: true, sortable: true, width: "var(--tasty-port-addr-col-min-width)" },
  { key: "proc", header: "Process", strong: true, sortable: true, width: "100%", minWidth: "var(--tasty-port-process-col-min-width)",
    // As the app's ports_process_cell: the PID Tag keeps its width and only the name ellipsises, so the row is bound to the cell.
    render: (v, row) => (<span style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", minWidth: 0, maxWidth: "100%" }}><span style={{ flex: "0 1 auto", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" }}>{v}</span><span style={{ flex: "none", display: "inline-flex" }}><Tag>{row.pid}</Tag></span></span>) },
  { key: "ws", header: "Workspace", width: "var(--tasty-port-workspace-col-width)", render: (v) => v || <PortsDash /> },
  { key: "tab", header: "Tab", sortable: true, width: "var(--tasty-port-tab-col-width)", render: (v) => v || <PortsDash /> },
  { key: "state", header: "State", width: "var(--tasty-port-state-col-width)",
    render: (v) => <StatusDot status={v === "LISTEN" ? "running" : "waiting"} pulse={v === "LISTEN"} label={v} /> },
];
function PortsFrame({ favorites = "mixed" }) {
  const rows = [
    { port: 3000, proto: "tcp", addr: "127.0.0.1", proc: "node", pid: 48213, ws: "Project A", tab: "server", state: "LISTEN" },
    { port: 5173, proto: "tcp", addr: "127.0.0.1", proc: "vite", pid: 48990, ws: "Project A", tab: "dev", state: "LISTEN" },
    { port: 8080, proto: "tcp", addr: "0.0.0.0", proc: "tasty-agent", pid: 50321, ws: "Project B", tab: "agent", state: "LISTEN" },
    { port: 8443, proto: "tcp6", addr: "::", proc: "tasty-agent", pid: 50321, ws: "Project B", tab: "agent", state: "LISTEN" },
    { port: 9229, proto: "tcp", addr: "127.0.0.1", proc: "node", pid: 48213, ws: "Project A", tab: "server", state: "CLOSE_WAIT" },
  ];
  const columns = PORTS_COLUMNS;
  return (
    <div style={{ width: "var(--tasty-ports-window-width)", flex: "none", height: "var(--tasty-ports-window-height)", display: "flex", flexDirection: "column", background: "var(--tasty-bg-panel)",
      border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden", boxShadow: "var(--tasty-shadow-modal)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md) var(--tasty-ports-pad-x)", flex: "none", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
        <span style={{ display: "inline-flex", color: "var(--tasty-text-muted)" }}>{ic.port}</span>
        <span style={{ fontSize: "var(--tasty-font-size-max)", fontWeight: "var(--tasty-font-weight-semibold)" }}>Listening ports</span>
        <Tag variant="accent">5 listening</Tag>
        <div style={{ flex: 1 }} />
        {/* the app's right cluster, left to right: the 200 wide filter, Columns, refresh, close (port_scanner.rs) */}
        <Input icon={ic.search} placeholder="Filter…" style={{ width: "var(--tasty-field-width-lg)" }} />
        <IconButton aria-label="Columns"><Icon name="columns" /></IconButton>
        <IconButton aria-label="Refresh">{ic.refresh}</IconButton>
        <IconButton aria-label="Close">{ic.x}</IconButton>
      </div>
      <div style={{ display: "flex", alignItems: "center", padding: "var(--tasty-space-sm) var(--tasty-ports-pad-x)", flex: "none", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
        <Checkbox label="Show all (system-wide)" />
      </div>
      <PortsFavoritesG favorites={favorites} />
      <div style={{ overflow: "auto", flex: 1, minHeight: 0 }}>
        <Table columns={columns} rows={rows} rowKey="port" selectedKey={8080} />
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-md)", padding: "var(--tasty-space-sm) var(--tasty-ports-pad-x)", flex: "none", borderTop: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
        <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>5 of 5 ports</span>
        <div style={{ flex: 1 }} />
        <Button variant="ghost">Copy address</Button>
        <Button variant="secondary">Close</Button>
      </div>
    </div>
  );
}

// Remote connections window header and tab bar, shared by the list frame and the form frame so both draw one chrome.
function RemoteTabBtnG({ children, on }) {
  return (
    <span style={{ height: "var(--tasty-remote-tab-height)", padding: "0 var(--tasty-space-md)", display: "inline-flex", alignItems: "center", fontSize: "var(--tasty-font-size-body)",
      color: on ? "var(--tasty-text-primary)" : "var(--tasty-text-muted)", fontWeight: on ? "var(--tasty-font-weight-semibold)" : "var(--tasty-font-weight-normal)",
      borderBottom: on ? "var(--tasty-tab-indicator-width) solid var(--tasty-accent-primary)" : "var(--tasty-tab-indicator-width) solid transparent",
      /* keyboard focus: the kit's inset ring (remote_tool TabBtn), inside the tab and clear of the underline */
      outlineOffset: "calc(-2 * var(--tasty-focus-ring-width) + -1 * var(--tasty-focus-ring-offset))", borderRadius: "var(--tasty-radius-none)" }}>{children}</span>
  );
}
function RemoteChromeG({ tab }) {
  return (
    <>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md) var(--tasty-space-md) var(--tasty-space-md) var(--tasty-remote-pad-x)", flex: "none", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
        <span style={{ display: "inline-flex", color: "var(--tasty-text-muted)" }}>{ic.remote}</span>
        <span style={{ fontSize: "var(--tasty-font-size-max)", fontWeight: "var(--tasty-font-weight-semibold)" }}>Remote connections</span>
        <div style={{ flex: 1 }} />
        <IconButton size="sm" aria-label="Close">{ic.x}</IconButton>
      </div>
      <div style={{ display: "flex", gap: "var(--tasty-remote-tab-gap)", padding: "0 var(--tasty-space-sm)", flex: "none", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)", background: "var(--tasty-bg-sidebar)" }}>
        <RemoteTabBtnG on={tab === "profiles"}>Remote profiles</RemoteTabBtnG><RemoteTabBtnG on={tab === "attach"}>Attach</RemoteTabBtnG><RemoteTabBtnG on={tab === "passkeys"}>Passkeys</RemoteTabBtnG>
      </div>
    </>
  );
}

// The Profiles protocol filter, as the app gallery's draw_filter shows it. The button reads the applied set: plain
// Filter while nothing is hidden, primary with selected/total once something is. The open menu holds the draft, here
// snb unchecked before Apply.
function RemoteFilterButtonG({ applied = "" }) {
  return <Button variant={applied ? "primary" : "secondary"} size="sm" leadingIcon={ic.funnel}>{applied ? `Filter · ${applied}` : "Filter"}</Button>;
}
function RemoteFilterMenuG() {
  return (
    <div role="dialog" aria-label="Filter by protocol" style={{ width: "var(--tasty-remote-filter-menu-width)",
      background: "var(--tasty-menu-bg)", border: "var(--tasty-border-width) solid var(--tasty-menu-border)", borderRadius: "var(--tasty-menu-radius)",
      boxShadow: "var(--tasty-shadow-popover)", overflow: "hidden" }}>
      <div style={{ padding: "var(--tasty-space-sm) var(--tasty-space-md)", borderBottom: "var(--tasty-border-width) solid var(--tasty-menu-separator)", fontFamily: "var(--tasty-font-mono)",
        fontSize: "var(--tasty-font-size-micro)", textTransform: "uppercase", letterSpacing: "var(--tasty-letter-spacing-caps)", color: "var(--tasty-text-muted)" }}>Filter by protocol</div>
      <div style={{ padding: "var(--tasty-space-sm) var(--tasty-space-md)", display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)" }}>
        {[["ssh", true, false], ["smb", true, false], ["http", true, false], ["snb", false, true]].map(([p, on, unknown]) => (
          <div key={p} style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
            <Checkbox checked={on} readOnly label={p} />
            {unknown && <WarnBadge raised title="This type is not supported yet. You can save it, but it cannot be used until Tasty or a plugin supports it.">unknown</WarnBadge>}
          </div>
        ))}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-sm) var(--tasty-space-md)", borderTop: "var(--tasty-border-width) solid var(--tasty-menu-separator)" }}>
        <span style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-accent-primary-raised)" }}>Select all</span>
        <span data-ink-grade="none" data-ink-why="ornament" style={{ color: "var(--tasty-separator)" }}>·</span>
        <span style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-accent-primary-raised)" }}>Deselect all</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "var(--tasty-space-sm) var(--tasty-space-md)", borderTop: "var(--tasty-border-width) solid var(--tasty-menu-separator)" }}>
        <Button variant="ghost" ground="raised" size="sm">Reset</Button>
        <Button variant="primary" size="sm">Apply</Button>
      </div>
    </div>
  );
}

// The stored profiles RemoteFrame lists, which its ssh config section also answers from. An ssh profile keeps user,
// host and port, and its target line leaves out port 22 (the kit's sshTarget). Other types show their fields.
const REMOTE_FRAME_PROFILES = [
  { name: "prod-web", label: "us-east", type: "ssh", user: "deploy", host: "10.0.4.12", port: "22", passkey: "ed25519-main" },
  { name: "db-primary", type: "ssh", user: "postgres", host: "db.internal", port: "2222", passkey: "" },
  { name: "edge-cache", label: "staging", type: "ssh", user: "root", host: "edge.example.com", port: "22", passkey: "edge-pem", detecting: true },
  { name: "legacy-box", type: "ssh", user: "admin", host: "203.0.113.40", port: "22", passkey: "old-rsa", failed: true },
  { name: "media-nas", label: "lab", type: "smb", fields: "host=nas.local  share=media", passkey: "nas-cred" },
  { name: "scratch", type: "snb", fields: "endpoint=10.2.2.9", passkey: "" },
];
const remoteFrameTarget = (p) => (p.type === "ssh" ? `${p.user}@${p.host}${p.port !== "22" ? ":" + p.port : ""}` : p.fields);

// ── Remote connections — 520×460, three top tabs, list view ──
function RemoteFrame({ tab = "profiles", ssh = "hosts" }) {
  // The Passkeys tab draws these four sample rows. Profile rows check their reference against the kit's seed store
  // names instead (remote_tool.jsx SEED_PASSKEYS), as the app gallery's remote.rs keeps PASSKEY_NAMES apart from
  // its Passkeys tab sample. A name outside the store draws the passkey missing badge.
  const passkeyNames = ["ed25519-main", "edge-pem", "nas-cred", "deploy-token"];
  const passkeys = [{ name: "ed25519-main", kind: "path", value: "~/.ssh/id_ed25519" },
    { name: "deploy-key-with-a-very-long-name", kind: "path", value: "/Users/someone/Library/Application Support/tasty/keys/deploy/ci-runner/id_ed25519_deploy", revealed: true },
    { name: "vault-token", kind: "inline", value: "••••••••" },
    { name: "legacy", kind: "agent-x", value: "••••••••", unknown: true }];
  const Caption = ({ children }) => <span style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", fontFamily: "var(--tasty-font-mono)" }}>{children}</span>;
  const ProfileRow = ({ name, label, type, target, passkey, detecting, failed }) => (
    <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md) var(--tasty-space-xs)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--tasty-remote-row-line-gap)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
          <span style={{ fontSize: "var(--tasty-font-size-heading)", fontWeight: "var(--tasty-font-weight-semibold)", color: failed ? "var(--tasty-text-muted)" : "var(--tasty-text-primary)" }}>{name}{label && <span style={{ fontWeight: "var(--tasty-font-weight-normal)", color: "var(--tasty-text-muted)" }}>  ({label})</span>}</span>
          {["ssh", "smb", "http"].includes(type) ? <Tag mono>{type}</Tag> : <WarnBadge title="This type is not supported yet. You can save it, but it cannot be used until Tasty or a plugin supports it.">{type}</WarnBadge>}
        </div>
        <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{target}</span>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
          <Caption>passkey: {passkey || "—"}</Caption>
          {passkey && !passkeyNames.includes(passkey) && <WarnBadge title="Referenced passkey not found.">passkey missing</WarnBadge>}
          {detecting && <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-xs)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}><Spinner size="var(--tasty-remote-detect-spinner-size)" /> detecting…</span>}
          {failed && <span style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-accent-danger-raised)" }}>detection failed (disabled)</span>}
        </div>
      </div>
      <div style={{ display: "flex", gap: "var(--tasty-remote-row-action-gap)", flex: "none" }}>
        {type === "ssh" && <IconButton size="sm" aria-label="Re-detect" disabled={detecting}>{ic.refresh}</IconButton>}
        <IconButton size="sm" aria-label="Edit">{ic.edit}</IconButton>
        <IconButton size="sm" aria-label="Delete"><Icon name="trash" /></IconButton>
      </div>
    </div>
  );
  const AttachRow = ({ name, label, mode, target, tasty, port, inactive, missing }) => (
    <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md) var(--tasty-space-xs)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--tasty-remote-row-line-gap)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
          <span style={{ fontSize: "var(--tasty-font-size-heading)", fontWeight: "var(--tasty-font-weight-semibold)", color: inactive ? "var(--tasty-text-muted)" : "var(--tasty-text-primary)" }}>{name}{label && <span style={{ fontWeight: "var(--tasty-font-weight-normal)", color: "var(--tasty-text-muted)" }}>  ({label})</span>}</span>
          <Tag>{mode}</Tag>
          {inactive && <WarnBadge title="Inactive — the referenced ssh profile or inline shell isn't reachable.">inactive</WarnBadge>}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
          <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{target}</span>
          {missing && <WarnBadge title="Referenced ssh profile not found.">profile missing</WarnBadge>}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-md)" }}>
          <Caption>tasty: {tasty}</Caption><Caption>port: {port}</Caption>
        </div>
      </div>
      <div style={{ display: "flex", gap: "var(--tasty-remote-row-action-gap)", flex: "none" }}>
        <IconButton size="sm" aria-label="Edit">{ic.edit}</IconButton>
        <IconButton size="sm" aria-label="Delete"><Icon name="trash" /></IconButton>
      </div>
    </div>
  );
  return (
    <div style={{ width: "var(--tasty-remote-window-width)", flex: "none", height: "var(--tasty-remote-window-height)", display: "flex", flexDirection: "column", background: "var(--tasty-bg-panel)",
      border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden", boxShadow: "var(--tasty-shadow-modal)" }}>
      <RemoteChromeG tab={tab} />
      {tab === "passkeys" ? (
        <>
          <div style={{ display: "flex", alignItems: "center", padding: "var(--tasty-remote-content-pad-top) var(--tasty-remote-pad-x) var(--tasty-space-sm)", flex: "none" }}>
            <Button variant="secondary" size="sm" leadingIcon={ic.plus}>Add passkey</Button>
          </div>
          <div style={{ flex: 1, minHeight: 0, overflow: "auto", padding: "0 var(--tasty-remote-pad-x) var(--tasty-space-sm)" }}>
            {passkeys.map((k) => (
              <div key={k.name} style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md) var(--tasty-space-xs)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
                <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--tasty-remote-row-line-gap)" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", minWidth: 0 }}>
                    <span style={{ fontSize: "var(--tasty-font-size-heading)", fontWeight: "var(--tasty-font-weight-semibold)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{k.name}</span>
                    {k.unknown
                      ? <span style={{ flex: "none", display: "inline-flex" }}><WarnBadge title="Unknown kind.">{k.kind}</WarnBadge></span>
                      : <span style={{ flex: "none", display: "inline-flex" }}><Tag mono>{k.kind}</Tag></span>}
                  </div>
                  <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{k.kind} · {k.revealed ? k.value : "••••••••"}</span>
                </div>
                <div style={{ display: "flex", gap: "var(--tasty-remote-row-action-gap)", flex: "none" }}>
                  <IconButton size="sm" active={!!k.revealed} aria-label={k.revealed ? "Hide value" : "Show value (local only)"}><Icon name={k.revealed ? "eyeOff" : "eye"} /></IconButton>
                  <IconButton size="sm" aria-label="Edit">{ic.edit}</IconButton>
                  <IconButton size="sm" aria-label="Delete"><Icon name="trash" /></IconButton>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : tab === "attach" ? (
        <>
          <div style={{ display: "flex", alignItems: "center", padding: "var(--tasty-remote-content-pad-top) var(--tasty-remote-pad-x) var(--tasty-space-sm)", flex: "none" }}>
            <Button variant="secondary" size="sm" leadingIcon={ic.plus}>Add attach</Button>
          </div>
          <div style={{ flex: 1, minHeight: 0, overflow: "auto", padding: "0 var(--tasty-remote-pad-x) var(--tasty-space-sm)" }}>
            <AttachRow name="host" label="us-east" mode="profile" target="→ prod-web" tasty="tasty" port="auto" />
            <AttachRow name="edge-direct" mode="inline" target="root@edge.example.com" tasty="/opt/tasty/bin/tasty" port="file-unix" />
            {/* legacy-box exists but failed detection, so the attach reads inactive. retired-box is in no profile, so the
                attach reads profile missing instead, with its name at full ink (the app derives both in attach_status). */}
            <AttachRow name="legacy-attach" mode="profile" target="→ legacy-box" tasty="tasty" port="subcommand" inactive />
            <AttachRow name="old-attach" mode="profile" target="→ retired-box" tasty="tasty" port="auto" missing />
          </div>
        </>
      ) : (
      <>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "var(--tasty-remote-content-pad-top) var(--tasty-remote-pad-x) var(--tasty-space-sm)", flex: "none" }}>
        <Button variant="secondary" size="sm" leadingIcon={ic.plus}>Add profile</Button>
        <RemoteFilterButtonG />
      </div>
      <div style={{ flex: 1, minHeight: 0, overflow: "auto", padding: "0 var(--tasty-remote-pad-x) var(--tasty-space-sm)" }}>
        {REMOTE_FRAME_PROFILES.map((p) => <ProfileRow key={p.name} {...p} target={remoteFrameTarget(p)} />)}
        {ssh !== "none" && <LocalSshSection state={ssh} />}
      </div>
      </>
      )}
    </div>
  );
}

// ── R2 — local ~/.ssh/config hosts: a SECONDARY list under the profiles ──
// Settled shape: same scroll as the profile list (it is the same question —
// "which machine" — and a separate tab would hide it), but visually one tier
// down, so it can never be mistaken for a stored profile:
//   · a section header (11px uppercase label + mono source path + count), not a card
//   · two lines per row instead of three: alias, then user@host:port in mono
//   · no per-row icon buttons; ONE ghost "Add profile" action, right-aligned,
//     which is the existing import action (no new behaviour)
//   · a host already imported shows a muted "in profiles" Tag and no action
// Empty / failure are one muted line each — a missing ssh config is not an error.
// The kit component ui_kits/terminal/overlays/remote_tool.jsx › LocalSshSection is the definition, and its
// measures are the app's (remote_tool.rs ssh section). The specimen draws it with the kit's sample hosts against the
// host fields of the same profiles RemoteFrame lists above it (REMOTE_FRAME_PROFILES), as the app answers from the stored
// profiles: db.internal matches db-primary by alias alone and shows the "in profiles" Tag, while edge matches edge-cache
// by its target line alone and still offers Add profile (the app's imported_as compares the alias with a stored ssh
// profile's host field and never reads the target line).
function LocalSshSection({ state = "hosts" }) {
  const profileHosts = REMOTE_FRAME_PROFILES.filter((p) => p.type === "ssh").map((p) => p.host);
  return <KitLocalSshSection state={state} profileHosts={profileHosts} />;
}

// ── ShellMock — the whole window at 1/1 scale, small: CSD titlebar · sidebar ·
// pane tab strip · two surfaces · status bar. Exists so a SCOPED scrim can be
// judged against everything it does and does not cover.
//   scope: "none" | "window" | "surface"   which rect the scrim dims
//   split: "v" (side by side) | "h" (stacked)
//   child: true → a Browse picker opened from the popup (two shells, ONE scrim)
//   collapsed: "label" | "icon" | "clipped" → the surface popup does not fit its
//     surface, so only the show button stands in its place (label, then icon only,
//     then the icon frame cut at the surface rect). ring: the button holds key focus.
//   leftWidth: fixed width of the left (popup) surface, for the very narrow frames.
//   The popup is 280 and never shrinks (flex: none): in the wide mock the left surface is
//   304.5, so its bounds (− 2 × 8) are 288.5 and the popup fits unshrunk.
//   size: [W, H] override; pin: a window-scope popup bigger than the window: left/top on the window's edge, width
//     fitted to the window so its title bar and buttons stay whole, the rest cut at the bottom.
//   focus: "popup" (default) — the popup holds key focus, its frame draws popup-border-focused and the left surface
//     paints unfocused under the scrim; "other" — the user clicked the right surface and types there: the right surface
//     paints focused, the popup stays open with popup-border-unfocused, the collapsed button has no ring. Window-scope
//     popups keep border-frame in every state and carry no data-popup-focus.
//   expanded: a collapsed popup the user pressed, drawn over the window (use with scope "window"). The popup here is
//     headless, so the host adds its title bar with no title and only the shrink button that collapses it back.
//   agent: the popup was opened by an agent (passive): no focus anywhere in it, so no ring and popup-border-unfocused.
//   onShow: a live frame — the collapsed show button takes part in Tab order and presses call onShow.
function ShellMock({ scope = "none", split = "v", child = false, narrow = false, clamp = false,
  collapsed = null, ring = false, leftWidth = null, size = null, pin = false, label = "Show popup",
  focus = "popup", agent = false, expanded = false, under = false, onShow }) {
  const [W, H] = size || [narrow ? 560 : 760, 380];
  const surfaceScrim = scope === "surface";
  // Live (onShow): key focus follows the page. The show button holding DOM focus is the popup holding key focus; a
  // press on the right surface moves it there; any other blur hands it back to the surface under the popup.
  const live = !!onShow;
  const [liveAt, setLiveAt] = React.useState("left");
  const onFocusChange = live ? (has) => setLiveAt((at) => (has ? "popup" : at === "popup" ? "left" : at)) : undefined;
  const popupFocused = live ? liveAt === "popup" : focus === "popup" && !agent;
  // A press on the surface scrim, outside the show button, belongs to the popup that covers its scope and does not
  // close: it keeps or takes back key focus, so the button holds DOM focus and Enter or Space still show the popup.
  const scrimPress = (e) => {
    if (e.target.closest("button")) return;
    e.preventDefault();
    const b = e.currentTarget.querySelector("[data-collapsed-popup] button");
    if (b) b.focus();
  };
  // Popup focus border (RULES.md "Popup focus"): a surface popup's border shows focus, popup-border-focused while it
  // holds key focus and popup-border-unfocused while it does not. A window-scope popup, one shown over the window and
  // its child do not show focus on the border: they keep border-frame and carry no data-popup-focus.
  const showsFocus = scope === "surface";
  const shellBorder = (f) => (showsFocus ? popupBorderColor(f) : "var(--tasty-border-frame)");
  const shellAttr = (f) => (showsFocus ? popupFocusAttr(f) : {});
  // Key focus is in one place (RULES.md "Surface focus"): while the popup holds it, no surface paints focused. A passive
  // popup leaves the surface under it focused, and focus "other" lights the other surface.
  // under: the caller draws a popup over this window that holds key focus, so no surface here is focused.
  const popupHoldsKeys = (scope === "surface" || scope === "window") && popupFocused;
  const leftFocused = !under && (live ? liveAt === "left" : focus !== "other" && !popupHoldsKeys);
  const rightFocused = !under && (live ? liveAt === "right" : focus === "other");
  // The popup surface's rect in this mock: the window less its 1px border (top and bottom), the titlebar (28),
  // the pane tab strip (24) and the status bar (24) — border-box, so each bar's height already holds its 1px rule;
  // a stacked split takes the 1px divider and halves the rest. Its width is leftWidth when set, else wide enough
  // that the width term does not bind. spacing_sm is 8 at scale 1, and the mock computes with 8.
  const surfaceH = (H - 2 - 28 - 24 - 24 - (split === "h" ? 1 : 0)) / (split === "h" ? 2 : 1);
  const surfaceInset = Math.max(0, Math.min(8, leftWidth ? leftWidth / 2 : Infinity, surfaceH / 2));
  const Term = ({ lines, focused, children, label, onPointerDown }) => (
    <div onPointerDown={onPointerDown} style={{ position: "relative", flex: 1, minWidth: 0, minHeight: 0, overflow: "hidden",
      background: focused ? "var(--tasty-surface-terminal-focused-bg)" : "var(--tasty-surface-terminal-unfocused-bg)" }}>
      <div data-terminal-content="" style={{ padding: "8px 10px", fontFamily: "var(--tasty-font-mono)", fontSize: 11, lineHeight: 1.6,
        color: focused ? "var(--tasty-text-secondary)" : "var(--tasty-text-muted)", whiteSpace: "pre" }}>{lines}</div>
      {children}
    </div>
  );
  const popup = (
    <div {...shellAttr(popupFocused && !child)} style={{ position: "relative", flex: "none", width: pin ? Math.min(clamp ? 220 : 280, W - 2) : (clamp ? 220 : 280), background: "var(--tasty-bg-panel)",
      border: `var(--tasty-border-width) solid ${shellBorder(popupFocused && !child)}`,
      borderRadius: "var(--tasty-radius)", boxShadow: "var(--tasty-shadow-modal)", overflow: child ? "visible" : "hidden" }}>
      {/* the child picker holds focus, so a surface parent takes popup-border-unfocused */}
      {expanded && <PopupTitleBar title={null} closable={false} collapse="Collapse popup" />}
      <div style={{ padding: "10px 12px 8px", display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ fontSize: 13, fontWeight: 600 }}>Open markdown file</div>
        <div style={{ fontFamily: "var(--tasty-font-mono)", fontSize: 11, color: "var(--tasty-text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>docs/architecture.md</div>
      </div>
      <div style={{ display: "flex", gap: 6, padding: "0 12px 10px" }}>
        <Button variant="secondary" size="sm">Browse…</Button>
        <div style={{ flex: 1 }} />
        <Button variant="ghost" size="sm">Cancel</Button>
        <Button variant="primary" size="sm">Open</Button>
      </div>
      {child && (
        <div {...shellAttr(popupFocused)} style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%)", zIndex: 3,
          width: clamp ? 200 : 260, background: "var(--tasty-bg-panel)", border: `var(--tasty-border-width) solid ${shellBorder(popupFocused)}`,
          borderRadius: "var(--tasty-radius)", boxShadow: "var(--tasty-shadow-modal)", overflow: "hidden" }}>
          <div style={{ padding: "8px 10px", fontSize: 12, fontWeight: 600, borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>Open file</div>
          <div style={{ padding: "8px 10px", display: "flex", flexDirection: "column", gap: 4 }}>
            {["configs", "docs", "README.md"].map((n, i) => (
              <div key={n} style={{ display: "flex", alignItems: "center", gap: 6, height: 20, fontSize: 12,
                color: i === 2 ? "var(--tasty-text-primary)" : "var(--tasty-text-secondary)" }}>
                <Icon name={i === 2 ? "file" : "folder"} size={12} />{n}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
  const collapsedFrame = collapsed && (
    <CollapsedPopupButton kind={collapsed === "label" ? "label" : "icon"} ring={ring && popupFocused} focused={popupFocused} scrim={surfaceScrim} label={label} onShow={onShow} onFocusChange={onFocusChange} />
  );
  return (
    <div style={{ width: W, height: H, display: "flex", flexDirection: "column", overflow: "hidden",
      border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", background: "var(--tasty-bg-app)", position: "relative" }}>
      {/* titlebar */}
      <div style={{ flex: "none", height: 28, display: "flex", alignItems: "center", gap: 6, padding: "0 10px",
        background: "var(--tasty-bg-sidebar)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
        <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: 11, color: "var(--tasty-text-muted)" }}>tasty — agents-prod</span>
      </div>
      <div style={{ flex: 1, minHeight: 0, display: "flex" }}>
        {/* sidebar */}
        <div style={{ flex: "none", width: narrow ? 120 : 148, background: "var(--tasty-bg-sidebar)", borderRight: "var(--tasty-border-width) solid var(--tasty-border-frame)", padding: 8,
          display: "flex", flexDirection: "column", gap: 6 }}>
          {["agents-prod", "build", "notes"].map((n, i) => (
            <div key={n} style={{ display: "flex", alignItems: "center", gap: 6, height: 22, padding: "0 6px", borderRadius: "var(--tasty-radius-sm)",
              background: i === 0 ? "var(--tasty-surface-active)" : "transparent", fontSize: 12,
              color: i === 0 ? "var(--tasty-text-on-active)" : "var(--tasty-text-secondary)" }}>
              <span style={{ width: "var(--tasty-statusbar-dot-size)", height: "var(--tasty-statusbar-dot-size)", borderRadius: "var(--tasty-radius-pill)",
                background: i === 0 ? "var(--tasty-status-dot-success)" : "var(--tasty-status-dot-idle)" }} />{n}
            </div>
          ))}
        </div>
        {/* work area */}
        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
          <div style={{ flex: "none", height: 24, display: "flex", alignItems: "stretch", background: "var(--tasty-bg-panel)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
            {["zsh", "cargo watch"].map((t, i) => (
              <span key={t} style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "0 10px", fontSize: 11,
                color: i === 0 ? "var(--tasty-text-primary)" : "var(--tasty-text-muted)",
                borderBottom: i === 0 ? "2px solid var(--tasty-accent-primary)" : "2px solid transparent",
                borderRight: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
                {t}
                {i === 1 && <span style={{ width: "var(--tasty-tab-dot-size)", height: "var(--tasty-tab-dot-size)", borderRadius: "var(--tasty-radius-pill)", background: "var(--tasty-status-dot-success)" }} />}
              </span>
            ))}
          </div>
          <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: split === "v" ? "row" : "column" }}>
            <div onMouseDown={live && surfaceScrim ? scrimPress : undefined} style={{ position: "relative", minWidth: 0, minHeight: 0, display: "flex", overflow: collapsed ? "hidden" : undefined,
              ...(leftWidth ? { flex: "none", width: leftWidth } : { flex: 1 }) }}>
              <Term focused={leftFocused} lines={"$ tail -f deploy.log\n[12:04] applied 3 manifests\n[12:05] waiting for rollout…"} />
              {/* the scrim — surface scope: this rect, nothing else */}
              {surfaceScrim && <div style={{ position: "absolute", inset: 0, background: "var(--tasty-scrim-bg)", zIndex: 1 }} />}
              {scope === "surface" && (
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", zIndex: 2,
                  justifyContent: collapsed === "clipped" ? "flex-start" : "center",
                  // scope_bounds inset: max(0, min(spacing_sm, width / 2, height / 2)), the same on all four sides
                  padding: surfaceInset }}>{collapsedFrame || popup}</div>
              )}
            </div>
            <div style={{ flex: "none", ...(split === "v" ? { width: "var(--tasty-border-width)" } : { height: "var(--tasty-border-width)" }), background: "var(--tasty-border-frame)" }} />
            <Term focused={rightFocused} onPointerDown={live ? () => setLiveAt("right") : undefined} lines={"$ git status\nOn branch feat/dag-detail\nnothing to commit"} />
          </div>
        </div>
      </div>
      {/* status bar */}
      <div style={{ flex: "none", height: "var(--tasty-status-bar-height)", display: "flex", alignItems: "center", gap: 10, padding: "0 10px",
        background: "var(--tasty-bg-sidebar)", borderTop: "var(--tasty-border-width) solid var(--tasty-separator)", fontSize: 11, color: "var(--tasty-text-muted)" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><Icon name="gitBranch" size={12} />feat/dag-detail</span>
        <span style={{ fontFamily: "var(--tasty-font-mono)" }}>s3·p1</span>
        <div style={{ flex: 1 }} />
        <Kbd keys="Cmd K" />
        <span style={{ display: "inline-flex", color: "var(--tasty-statusbar-theme-glyph)" }}><Icon name="sun" size={12} /></span>
      </div>
      {/* window-scope scrim covers chrome too — drawn last, above everything */}
      {scope === "window" && (
        <>
          <div style={{ position: "absolute", inset: 0, background: "var(--tasty-scrim-bg)", zIndex: 4 }} />
          <div style={{ position: "absolute", inset: 0, display: "flex", zIndex: 5,
            alignItems: pin ? "flex-start" : "center", justifyContent: pin ? "flex-start" : "center" }}>{pin ? <div style={{ flex: "none", maxHeight: H - 2, overflow: "hidden" }}>{popup}</div> : popup}</div>
        </>
      )}
    </div>
  );
}

// ── Collapsed surface popup — the popup's own frame holding only the show button ──
// kind: "label" (Button.secondary, fit glyph + label) | "icon" (IconButton solid, same glyph).
// scrim: the popup's own scrim entry — shadow-modal on a scrim, shadow-popover without one.
// ring: the button holds key focus (the base.css :focus-visible pair, drawn static).
// focused: the popup holds key focus, so its frame draws popup-border-focused; otherwise popup-border-unfocused (the
//   frame of a surface popup always shows focus). The button's own ring is separate: it follows ring.
// onShow: live — the button is in Tab order and draws the ring whenever it holds key focus.
// onFocusChange: live — told when the button gains or loses DOM focus, so the shell can set the border and the beds from it.
function CollapsedPopupButton({ kind = "label", ring = false, focused = ring, scrim = true, label = "Show popup", onShow, onFocusChange }) {
  const live = !!onShow;
  const [hasFocus, setHasFocus] = React.useState(false);
  const ringStyle = (live ? hasFocus : ring) ? { outline: "var(--tasty-focus-ring-width) solid var(--tasty-border-focus)", outlineOffset: "var(--tasty-focus-ring-offset)" } : undefined;
  const press = live ? {
    onFocus: () => { setHasFocus(true); if (onFocusChange) onFocusChange(true); },
    onBlur: () => { setHasFocus(false); if (onFocusChange) onFocusChange(false); },
    // a pointer press (detail > 0) and a bare Enter or Space show the popup; with a modifier they do nothing. Only a new
    // press shows it: the repeats of a held key are taken, so the Enter or Space that folded the popup and handed the
    // focus here does not show it again while it is still down (the rule Button keeps, fresh-press.js).
    onClick: (e) => { if (e.detail > 0) onShow(); },
    onKeyDown: (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      if (e.repeat) return;
      if (!e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) onShow();
    },
    onKeyUp: (e) => { if (e.key === " ") e.preventDefault(); },
  } : { tabIndex: -1 };
  return (
    <div data-collapsed-popup={kind} {...popupFocusAttr(focused)} style={{ position: "relative", overflow: "hidden", flex: "none", display: "flex", padding: "var(--tasty-popup-content-margin)",
      background: "var(--tasty-bg-panel)", border: `var(--tasty-border-width) solid ${popupBorderColor(focused)}`, borderRadius: "var(--tasty-radius)",
      boxShadow: scrim ? "var(--tasty-shadow-modal)" : "var(--tasty-shadow-popover)" }}>
      {kind === "label"
        ? <Button variant="secondary" leadingIcon={<Icon name="fit" size={14} />} style={ringStyle} {...press}>{label}</Button>
        : <IconButton variant="solid" aria-label={label} style={ringStyle} {...press}><Icon name="fit" size={14} /></IconButton>}
    </div>
  );
}

// ── The search bar itself, as a picture: the 360 bar at the top right of the surface its parent box draws, inset 8.
// Its height is the app's (search_bar_default_size): input-height plus two popup-content-margin bands, with the border
// outside. focused, keyAt and invalid as SearchBarFrame below; count is the cur/total counter. Inert with no pointer.
// As the app's row (search_bar.rs), the counter, buttons and divider keep their widths and the field takes what is left,
// at least 60; a bar narrower than that sum is cut at its right edge, never squeezing a button.
// SB_FIELD_MIN is the field's least width and search-bar-counter-width the counter's slot; SB_BAR_MIN sums the row into
// the narrowest bar that holds it whole (with the bar's margin and border), for frames that must keep the row. The
// divider takes no margin of its own: the row's 4 gap on each side is all the room it has, as the app's
// (search_bar.rs reserves counter + 6 buttons + 8 gaps + the divider's 1).
const SB_FIELD_MIN = 60;
const SB_BAR_MIN = `calc(${SB_FIELD_MIN}px + var(--tasty-search-bar-counter-width) + 6 * var(--tasty-icon-button-size-sm) + 8 * var(--tasty-space-xs) + 3 * var(--tasty-border-width) + 2 * var(--tasty-popup-content-margin))`;
function SearchBarG({ value = "tasty", focused = false, keyAt = "field", invalid = false, count = "2/3" } = {}) {
  const Toggle = ({ label, active }) => (
    <IconButton size="sm" active={active} aria-label={label} style={{ flex: "none" }}>
      <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-search-bar-toggle-font-size)", fontWeight: "var(--tasty-font-weight-normal)",
        color: active ? "var(--tasty-text-on-active)" : "var(--tasty-text-muted-raised)" }}>{label}</span>
    </IconButton>
  );
  return (
    <div role="search" inert="" {...popupFocusAttr(focused)} style={{ position: "absolute", top: "var(--tasty-space-sm)", right: "var(--tasty-space-sm)", left: "var(--tasty-space-sm)", marginLeft: "auto", maxWidth: 360,
      display: "flex", alignItems: "center", gap: "var(--tasty-space-xs)", padding: "var(--tasty-popup-content-margin)", background: "var(--tasty-surface-raised)", fontFamily: "var(--tasty-font-ui)", pointerEvents: "none",
      border: `var(--tasty-border-width) solid ${popupBorderColor(focused)}`, borderRadius: "var(--tasty-radius)", boxShadow: "var(--tasty-shadow-popover)", overflow: "hidden" }}>
      <span style={{ flex: 1, minWidth: SB_FIELD_MIN, display: "flex" }}><Input block ground="raised" focused={focused && keyAt === "field"} invalid={invalid} defaultValue={value} /></span>
      <span style={{ flex: "none", width: "var(--tasty-search-bar-counter-width)", textAlign: "center", fontSize: "var(--tasty-search-bar-counter-font-size)", color: invalid ? "var(--tasty-accent-danger-raised)" : "var(--tasty-text-muted-raised)", fontVariantNumeric: "tabular-nums" }}>{invalid ? "0/0" : count}</span>
      <IconButton size="sm" aria-label="Previous" style={{ flex: "none" }}><Icon name="chevronUp" size={14} /></IconButton>
      <IconButton size="sm" aria-label="Next" style={{ flex: "none", ...(focused && keyAt === "button" ? { outline: "var(--tasty-focus-ring-width) solid var(--tasty-border-focus)", outlineOffset: "var(--tasty-focus-ring-offset)" } : null) }}><Icon name="chevronDown" size={14} /></IconButton>
      <Toggle label="Aa" /><Toggle label=".*" active={invalid} /><Toggle label="ab" active={!invalid} />
      {/* The divider sits on the raised bar, so it reads border-strong, the raised cell of the separator role. It is
          search-bar-divider-height tall, centered in the row. */}
      <span style={{ flex: "none", width: "var(--tasty-border-width)", height: "var(--tasty-search-bar-divider-height)", alignSelf: "center", background: "var(--tasty-border-strong)" }} />
      <IconButton size="sm" aria-label="Close" style={{ flex: "none" }}>{ic.x}</IconButton>
    </div>
  );
}

// ── Search bar — 360px headless popup floating top-right of the focused surface ──
// ground: the query field is ground="raised" (2026-10-27). Props drive the state specimens:
//   focused (the bar holds key focus: popup-border-focused, else popup-border-unfocused) · keyAt: which control holds
//   widget focus while the bar holds key focus, "field" (default: the field's focus edge) or "button" (Tab moved on: the
//   Next button draws the keyboard focus ring and the field draws no edge; the border still shows the bar's focus) ·
//   invalid (regex error, counter 0/0 red, .* on) · height of the faux terminal.
// A frame is a picture: inert with no pointer, so its field and buttons take no Tab stop, focus or keys (the live bar is
// SearchBarLiveDemo). Focus is drawn from the props above.
// The frame keeps room for the whole row (SB_BAR_MIN plus the 8 inset each side); a narrower column scrolls the outer box
// sideways instead of cutting the Close button, as the stage rule for 390 asks (gallery/README.md).
function SearchBarFrame({ value = "tasty", focused = false, keyAt = "field", invalid = false, height = 240 } = {}) {
  // The bar holding key focus leaves the terminal unfocused (RULES.md "Surface focus"); focus back in the terminal lights it.
  const term = focused ? "unfocused" : "focused";
  return (
    <div style={{ width: "100%", maxWidth: "100%", overflowX: "auto" }}>
    <div inert="" style={{ position: "relative", width: "100%", minWidth: `calc(${SB_BAR_MIN} + 2 * var(--tasty-space-sm) + 2px)`, boxSizing: "border-box", height, borderRadius: "var(--tasty-radius)", overflow: "hidden", pointerEvents: "none",
      border: "1px solid var(--tasty-border-default)", background: `var(--tasty-surface-terminal-${term}-bg)` }}>
      {/* faux terminal text */}
      <div data-terminal-content="" style={{ padding: "12px 14px", fontFamily: "var(--tasty-font-mono)", fontSize: 12.5, lineHeight: 1.7, color: `var(--tasty-surface-terminal-${term}-fg)` }}>
        <div><span data-audit-exempt="ansi-content" style={{ color: "var(--tasty-ansi-green)" }}>~/tasty</span> $ cargo build --release</div>
        <div>   Compiling tasty-core v0.5.0</div>
        <div>   Compiling <mark style={{ background: "var(--tasty-search-match-bg)", color: "var(--tasty-text-primary)" }}>tasty</mark>-ui-widgets v0.5.0</div>
        <div>   Compiling <mark style={{ background: "var(--tasty-search-match-active-bg)", color: focused ? "var(--tasty-search-match-active-unfocused-fg)" : "var(--tasty-search-match-active-fg)" }}>tasty</mark>-gallery v0.5.0</div>
        <div>    Finished release [optimized] target(s)</div>
      </div>
      <SearchBarG value={value} focused={focused} keyAt={keyAt} invalid={invalid} />
    </div>
    </div>
  );
}

// ── Mocha · Latte pair for ground specimens (2026-10-27) — Mocha inherits the page, Latte is scoped ──
function GroundThemes({ render }) {
  return (
    <div style={{ display: "flex", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start" }}>
      {[["Mocha", "mocha"], ["Latte", "latte"]].map(([l, t]) => (
        <div key={l} data-theme={t} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)", padding: "var(--tasty-space-md)", background: "var(--tasty-bg-app)", border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)", minWidth: 0 }}>
          <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-micro)", color: "var(--tasty-text-muted)" }}>{l}</span>
          {render(l)}
        </div>
      ))}
    </div>
  );
}
function GroundCap({ children }) {
  return <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-micro)", color: "var(--tasty-text-muted)" }}>{children}</span>;
}

// ── File handler picker — "Open with…" list ──
// One frame, five states (default · recent · fallback · empty · long) driven by
// props so the implementing side can transcribe a single component.
//   state:   "default" | "recent" | "fallback" | "empty" | "long"
//   headless: true  = the frame draws its OWN header (recommended, path once)
//             false = common popup titlebar above it (path drawn twice)
//   footer:  "actions" (settled — Cancel / Open). "checkbox" / "disabled" exist
//            only for the F1 decision specimen; nothing ships them.
// F2/F3 — a row is rendered from the handler model ONLY:
//   { id, owner: "host" | "user" | "plugin", kind, name?, icon?, when? }
// There is no icon field and no display-name field in the model, so both are
// DERIVED, and a plugin may override either through its manifest:
//   icon — from the surface KIND the handler's action opens (FH_KIND_ICON);
//          an unknown / undeclared kind falls back to "file". A plugin-declared
//          icon must be a name in icons.json; anything else falls back the same way.
//   name — the id's LOCAL segment (after the last "/"), verbatim. A declared
//          name wins; an id with no "/" is shown whole.
// The second line always carries origin + the full id, so the id is visible
// exactly once per row and the name line never has to hold it.
const FH_KIND_ICON = { markdown: "markdown", html: "html", image: "image", directory: "folder",
  editor: "edit", pager: "terminal", terminal: "terminal", log: "listView", table: "columns", binary: "layers" };
const fhIcon = (h) => <Icon name={(h.icon && FH_KIND_ICON[h.kind] !== undefined ? h.icon : null) || FH_KIND_ICON[h.kind] || "file"} />;
const fhName = (h) => h.name || (h.id.includes("/") ? h.id.slice(h.id.lastIndexOf("/") + 1) : h.id);
const FH_ROWS = {
  suggested: [
    { id: "com.tasty.markdown/preview", owner: "host", kind: "markdown", name: "Markdown preview", dflt: true },
    { id: "com.tasty.text/editor", owner: "host", kind: "editor", name: "Text editor" },
    { id: "com.tasty.pager/less", owner: "host", kind: "pager", name: "Terminal (less)" },
    { id: "dev.git-helper.diff/viewer", owner: "plugin", kind: "markdown" },
  ],
  // T1–T3 — the relative-time vocabulary, one row per bucket. The `when` string
  // is the WHOLE vocabulary: six buckets, and past a week it stops counting and
  // shows the date. An ISO-style date is locale-neutral (no ko/ja string, no
  // plural rule), bounded at 10 chars, and sorts visually in a mono column.
  recent: [
    { id: "com.tasty.text/editor", owner: "host", kind: "editor", name: "Text editor", when: "just now" },
    { id: "com.tasty.log/viewer", owner: "host", kind: "log", name: "Log viewer", when: "12m ago" },
    { id: "dev.tabular.csv/table", owner: "plugin", kind: "table", name: "CSV table", when: "2h ago" },
    { id: "io.binview.hex/viewer", owner: "plugin", kind: "binary", when: "yesterday" },
    { id: "com.tasty.image/viewer", owner: "host", kind: "image", name: "Image viewer", when: "4d ago" },
    { id: "com.tasty.shell/editor-env", owner: "host", kind: "editor", name: "Open in $EDITOR", when: "2026-08-30" },
  ],
  all: [
    { id: "com.tasty.text/editor", owner: "host", kind: "editor", name: "Text editor" },
    { id: "com.tasty.pager/less", owner: "host", kind: "pager", name: "Terminal (less)" },
    { id: "com.tasty.markdown/preview", owner: "host", kind: "markdown", name: "Markdown preview" },
    { id: "com.tasty.log/viewer", owner: "host", kind: "log", name: "Log viewer" },
    { id: "io.binview.hex/viewer", owner: "plugin", kind: "binary" },
  ],
  // one list mixing the three F2/F3 cases: declared name + icon (plugin),
  // nothing declared (host), and an id long enough to need elision
  mixed: [
    { id: "com.tasty.image/viewer", owner: "host", kind: "image" },
    { id: "dev.imgview.raster/preview", owner: "plugin", kind: "image", name: "Raster preview", icon: "image", dflt: true },
    { id: "com.tasty.text/editor", owner: "user", kind: "editor", name: "Text editor" },
    { id: "net.example.enterprise.documents.attachments/inline-preview-handler", owner: "plugin", kind: "html" },
  ],
};
const FH_LONG = [
  ...FH_ROWS.suggested,
  { id: "com.tasty.log/viewer", owner: "host", kind: "log", name: "Log viewer" },
  { id: "io.binview.hex/viewer", owner: "plugin", kind: "binary" },
  { id: "dev.imgview.raster/preview", owner: "plugin", kind: "image", name: "Image preview" },
  { id: "dev.tabular.csv/table", owner: "plugin", kind: "table", name: "CSV table" },
  { id: "com.tasty.shell/editor-env", owner: "host", kind: "editor", name: "Open in $EDITOR" },
  { id: "com.tasty.tree/reveal", owner: "host", kind: "directory", name: "Reveal in file tree" },
];
// A remote target lists only the handlers that can open it on the remote host, and no
// row carries the default Tag: the app sets no default for a remote target. Which
// handlers those are is the app's filter; the rows here stand for it.
const FH_REMOTE = {
  suggested: FH_ROWS.suggested.filter((h) => h.owner === "host").map(({ dflt, ...h }) => h),
  all: FH_ROWS.all.filter((h) => h.owner === "host"),
};

const FH_OWNER_WORD = { host: "built-in", user: "you", plugin: "plugin" };
function FhRow({ h, sel, dim }) {
  const plugin = h.owner === "plugin";
  // the id line elides at the FRONT: a reverse-DNS id's tail is what identifies
  // the handler, the vendor prefix is the repeated part (same rule as the path
  // in the header). Elided in the model, rendered LTR.
  const idText = h.id.length > 34 ? "…" + h.id.slice(-33) : h.id;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", borderRadius: "var(--tasty-radius-sm)",
      background: sel ? "var(--tasty-surface-active)" : "transparent",
      boxShadow: sel ? "inset var(--tasty-selection-edge-width) 0 0 var(--tasty-accent-primary)" : "none" }}>
      <span style={{ display: "inline-flex", color: plugin ? "var(--tasty-accent-agent-raised)" : "var(--tasty-text-muted)", opacity: dim && !plugin ? 0.8 : 1 }}>{fhIcon(h)}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, color: "var(--tasty-text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
          fontFamily: h.name ? "var(--tasty-font-ui)" : "var(--tasty-font-mono)" }}>{fhName(h)}</div>
        <div style={{ fontSize: 11, color: "var(--tasty-text-muted)", whiteSpace: "nowrap", overflow: "hidden", display: "flex", gap: 5, minWidth: 0 }}>
          <span style={{ flex: "none", color: plugin ? "var(--tasty-accent-agent-raised)" : "var(--tasty-text-muted)" }}>{FH_OWNER_WORD[h.owner]}</span>
          <span data-ink-grade="none" data-ink-why="ornament" style={{ flex: "none", color: "var(--tasty-text-disabled)" }}>·</span>
          <span style={{ fontFamily: "var(--tasty-font-mono)", overflow: "hidden", textOverflow: "ellipsis" }}>{idText}</span>
          {h.when && <><span data-ink-grade="none" data-ink-why="ornament" style={{ flex: "none", color: "var(--tasty-text-disabled)" }}>·</span><span style={{ flex: "none", width: "var(--tasty-fh-when-width)" }}>{h.when}</span></>}
        </div>
      </div>
      {h.dflt && <Tag variant="accent">default</Tag>}
    </div>
  );
}

// group label — the one device that separates "suggested" from "recent" / "all"
function FhGroup({ label, count, caption, tone }) {
  return (
    <div style={{ padding: "8px 10px 4px" }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
        <span style={{ fontSize: 11, letterSpacing: "0.06em", textTransform: "uppercase",
          color: tone === "attention" ? "var(--tasty-accent-attention-raised)" : "var(--tasty-text-secondary)" }}>{label}</span>
        {count != null && <span style={{ fontSize: 11, color: "var(--tasty-text-muted)", fontFamily: "var(--tasty-font-mono)" }}>{count}</span>}
      </div>
      {caption && <div style={{ fontSize: 11, color: "var(--tasty-text-muted)", marginTop: 2 }}>{caption}</div>}
    </div>
  );
}

// Remote mark on the path line — the target is a path on a mirror's remote host. The
// explorer host mark form: remote glyph + host, mono caption, remote hue, no fill. It
// caps the host text (fh-remote-max-width) and end-elides inside it; the path keeps its
// front elision in what is left. A local path has no mark. The host text names the
// remote machine: the attach profile name (R-57); never 127.0.0.1:<port>, the local end
// of the tunnel. With no profile name (--ssh or --target-port from the CLI or IPC) host
// is empty and the slot holds attach.mirror_pill_label ("Remote") in the label font and
// the same remote ink.
// state "reconnecting" takes the status bar's reconnecting form on the panel ground:
// glyph glyph-dim, host text-muted, then the status word (status_bar.remote_reconnecting,
// label font, text-muted). The word belongs to the mark, so the path box shrinks by it.
// attach.mirror_pill_label, the app catalog's values (tasty lang/*.toml)
export const MIRROR_PILL_LABEL = { en: "Remote", ko: "원격", ja: "リモート", "zh-Hans": "远程" };
function FhRemoteMark({ host, state = "connected", lang = "en" }) {
  const live = state === "connected";
  return (
    <span data-fh-remote={state} style={{ display: "inline-flex", alignItems: "center", gap: "var(--tasty-fh-remote-gap)", flex: "0 0 auto", minWidth: 0,
      color: live ? "var(--tasty-fh-remote-fg)" : "var(--tasty-text-muted)", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)" }}>
      <span style={{ display: "inline-flex", flex: "none", color: live ? "inherit" : "var(--tasty-glyph-dim)" }}><Icon name="remote" size="var(--tasty-icon-size-xs)" /></span>
      {host
        ? <span style={{ minWidth: 0, maxWidth: "var(--tasty-fh-remote-max-width)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{host}</span>
        : <span data-fh-remote-host="none" lang={lang} style={{ flex: "none", fontFamily: "var(--tasty-font-label)", whiteSpace: "nowrap" }}>{MIRROR_PILL_LABEL[lang] || MIRROR_PILL_LABEL.en}</span>}
      {!live && <span style={{ flex: "none", fontFamily: "var(--tasty-font-label)" }}>reconnecting</span>}
    </span>
  );
}

function FhHeader({ state, path, remote }) {
  // A remote file's contents are not read. A remote target identified by name (a path
  // link Ctrl+click, the mirror explorer, the file open tool, a plugin; an agent's open
  // shows no picker) carries the format its extension or file name settled in
  // remote.format and keeps the accent Tag, the same as a local detection: that format
  // chose the candidates. The link menu's open action runs no detector, so its
  // candidates are the fallback: state "fallback" with no remote.format draws the
  // neutral "format unknown" Tag, the All handlers group and the one-time strip, over
  // the remote handlers only (FH_REMOTE). A path link Ctrl+click opens the picker only
  // when the first handler cannot open the file remotely and another candidate can, so
  // its detector has always matched; no match opens the download-and-run dialog instead.
  const fmt = remote?.format ?? (state === "fallback" ? "unknown" : "markdown");
  const unknown = state === "fallback" || (!!remote && !remote.format);
  return (
    <div style={{ padding: "14px 14px 10px", borderBottom: "1px solid var(--tasty-separator)", display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 14, fontWeight: 600, flex: 1 }}>Open file with…</span>
        {unknown
          ? <Tag>format unknown</Tag>
          : <Tag variant="accent">{fmt}</Tag>}
      </div>
      {/* long paths are truncated at the FRONT before render — the filename is the
          tail and matters most. Done in the model layer (already-elided literal),
          NOT with direction:rtl, which reorders the run and clips the wrong end.
          T5 — the cut is driven by the MEASURED line box (390 inside the 420
          frame: 420 − 1px border × 2 − 14px inset × 2), at a segment boundary:
          drop whole leading segments and prefix "…/" until the rest fits.
          65 mono chars at 11px is the derived cap where measuring is not
          available: 390 / 6 — D2Coding 11px is 5.56px nominal but each glyph ADVANCES
          a whole 6px once rounded (2026-10-06; was 70 / 5.5, which overran by ~30px). When "…/"
          + the last segment does not fit but "…" + it does, only the slash drops: "…" + the whole
          segment. Only when "…" + the last segment does not fit is the segment cut at its
          front by characters ("…" + its tail) — the one case that cuts mid-segment.
          With a remote mark the path box is what the mark leaves: 390 − mark − 8 (gap),
          mark = 12 glyph + 4 + host text (6px per char, capped at 160). Measure that box;
          where measuring is not available the cap is floor((366 − min(6 × host chars, 160)) / 6):
          'host' → 57, 'work-laptop-attach' → 43, and 34 at the host cap — use 34 when the host width is not known either.
          Reconnecting: the status word is part of the mark, so subtract 4 + its width from 366 too;
          when its width is not known, take 6 per mono cell in en and ko (a Hangul syllable is two cells: reconnecting 72, 재연결 중 54) and 12 per character in ja and zh-Hans, one 11px em rounded up (再接続中 48, 重新连接中 60). */}
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", minWidth: 0 }}>
        {remote && <FhRemoteMark host={remote.host} state={remote.state} />}
        <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: 11, color: "var(--tasty-text-muted)",
          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "clip", minWidth: 0 }}>
          {path || (state === "long" || state === "fallback" ? "…/federation/screens.tsx" : "docs/architecture.md")}
        </span>
      </div>
    </div>
  );
}

function FhTitlebar() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, height: 28, padding: "0 6px 0 10px",
      background: "var(--tasty-bg-sidebar)", borderBottom: "1px solid var(--tasty-separator)" }}>
      <span style={{ fontSize: 12, color: "var(--tasty-text-secondary)", flex: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
        Open with — …/screens.tsx
      </span>
      <span style={{ display: "inline-flex", color: "var(--tasty-text-muted)" }}>{ic.x}</span>
    </div>
  );
}

// F1 — SETTLED (b): the picker is a pure dispatcher. Every pick is one-time, so
// the footer is Cancel / Open and nothing else. The two rejected readings are
// kept renderable ONLY for the decision specimen (variant "checkbox" / "disabled");
// no shipping state uses them, and no frame passes them any more.
function FhFooter({ variant = "actions", canOpen = true }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 14px", borderTop: "1px solid var(--tasty-separator)" }}>
      {variant === "checkbox" && <Checkbox label="Always open .md with this" defaultChecked />}
      {variant === "disabled" && (
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <Checkbox label="Always open .md with this" disabled />
          <Tag>soon</Tag>
        </span>
      )}
      <div style={{ flex: 1 }} />
      <Button variant="ghost">Cancel</Button>
      <Button variant="primary" disabled={!canOpen}>Open</Button>
    </div>
  );
}

function FileHandlerFrame({ state = "default", headless = true, footer = "actions", path, remote }) {
  const long = state === "long";
  const rowsOf = (key) => (remote ? FH_REMOTE.suggested : state === "mixed" ? FH_ROWS.mixed : key);
  const allRows = remote ? FH_REMOTE.all : FH_ROWS.all;
  const listStyle = { padding: 6, ...(long ? { maxHeight: 264, overflow: "auto" } : null) };
  return (
    <div style={{ width: 420, background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)",
      borderRadius: "var(--tasty-radius)", overflow: "hidden", boxShadow: "var(--tasty-shadow-modal)" }}>
      {!headless && <FhTitlebar />}
      <FhHeader state={state} path={path} remote={remote} />

      {state === "fallback" && (
        <div style={{ display: "flex", alignItems: "flex-start", gap: 8, padding: "8px 14px",
          background: "var(--tasty-surface-raised)", borderBottom: "1px solid var(--tasty-border-strong)" }}>
          <span style={{ display: "inline-flex", color: "var(--tasty-accent-attention-raised)", flex: "0 0 auto" }}>{ic.warn}</span>
          <span style={{ fontSize: 11, color: "var(--tasty-text-secondary)", lineHeight: 1.5 }}>
            One-time choice — nothing is registered for this format. This screen shows again next time.
          </span>
        </div>
      )}

      {state === "empty" ? (
        <div style={{ padding: "32px 14px", display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
          <span style={{ display: "inline-flex", color: "var(--tasty-text-disabled)" }}>{ic.file}</span>
          <div style={{ fontSize: 13, color: "var(--tasty-text-secondary)" }}>No handlers registered.</div>
          <div style={{ fontSize: 11, color: "var(--tasty-text-muted)", textAlign: "center" }}>Register one in Settings › Handlers to open this file.</div>
          <Button variant="secondary" size="sm" style={{ marginTop: 4 }}>Register a handler in Settings</Button>
        </div>
      ) : (
        <div style={{ position: "relative" }}>
          <div style={listStyle}>
            {state === "fallback" ? (
              <>
                <FhGroup label="All handlers" count={allRows.length} caption="No handler matches this format." tone="attention" />
                {allRows.map((h, i) => <FhRow key={h.id} h={h} sel={i === 0} />)}
              </>
            ) : (
              <>
                <FhGroup label="Suggested" count={(long ? FH_LONG : rowsOf(FH_ROWS.suggested)).length} />
                {(long ? FH_LONG : rowsOf(FH_ROWS.suggested)).map((h, i) => <FhRow key={h.id} h={h} sel={i === 0} />)}
                {state === "recent" && (
                  <>
                    <div style={{ height: 1, background: "var(--tasty-separator)", margin: "8px 10px 0" }} />
                    <FhGroup label="Recent" count={FH_ROWS.recent.length} caption="Recently used — not matched to this format." />
                    {FH_ROWS.recent.map((h) => <FhRow key={h.id} h={h} dim />)}
                  </>
                )}
              </>
            )}
          </div>
          {long && (
            <div style={{ position: "absolute", left: 1, right: 1, bottom: 0, height: 20, pointerEvents: "none",
              background: "linear-gradient(to bottom, transparent, var(--tasty-bg-panel))" }} />
          )}
        </div>
      )}

      <FhFooter variant={footer} canOpen={state !== "empty"} />
    </div>
  );
}

// ── Apply preset — scope + preset list ──
function PresetFrame() {
  const Seg = ({ children, on }) => (
    <button style={{ appearance: "none", cursor: "pointer", border: 0, padding: "0 14px", height: 26,
      borderLeft: on ? 0 : "1px solid var(--tasty-border-default)", fontSize: 12,
      color: on ? "var(--tasty-text-on-accent)" : "var(--tasty-text-secondary)",
      background: on ? "var(--tasty-accent-primary)" : "transparent" }}>{children}</button>
  );
  const presets = [
    { name: "Dev split", meta: "2 panes · editor + shell", sel: true },
    { name: "Logs grid", meta: "4 panes · tail -f" },
    { name: "Single shell", meta: "1 pane · zsh" },
  ];
  return (
    <div style={{ width: 440, background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)",
      borderRadius: "var(--tasty-radius)", overflow: "hidden", boxShadow: "var(--tasty-shadow-modal)" }}>
      <div style={{ padding: "14px 14px 12px", borderBottom: "1px solid var(--tasty-separator)", display: "flex", alignItems: "center", gap: 12 }}>
        <span style={{ fontSize: 14, fontWeight: 600 }}>Apply preset</span>
        <div style={{ flex: 1 }} />
        <div style={{ display: "inline-flex", border: "1px solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)", overflow: "hidden" }}>
          <Seg on>Workspace</Seg><Seg>Tab</Seg><Seg>Pane</Seg>
        </div>
      </div>
      <div style={{ padding: 6 }}>
        {presets.map((p) => (
          <div key={p.name} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 10px", borderRadius: "var(--tasty-radius-sm)",
            background: p.sel ? "var(--tasty-surface-active)" : "transparent", boxShadow: p.sel ? "inset var(--tasty-selection-edge-width) 0 0 var(--tasty-accent-primary)" : "none" }}>
            <span style={{ display: "inline-flex", color: "var(--tasty-text-muted)" }}>{ic.layers}</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, color: "var(--tasty-text-primary)" }}>{p.name}</div>
              <div style={{ fontSize: 11, color: "var(--tasty-text-muted)", fontFamily: "var(--tasty-font-mono)" }}>{p.meta}</div>
            </div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, padding: 14, borderTop: "1px solid var(--tasty-separator)" }}>
        <Button variant="ghost">Cancel</Button><Button variant="primary">Apply to workspace</Button>
      </div>
    </div>
  );
}

// ── Markdown open — confirm preview vs raw ──
function MarkdownOpenFrame() {
  const Choice = ({ icon, title, sub, on }) => (
    <button style={{ appearance: "none", cursor: "pointer", textAlign: "left", flex: 1, display: "flex", flexDirection: "column", gap: 6,
      padding: 12, borderRadius: "var(--tasty-radius)", background: "var(--tasty-surface-raised)",
      border: on ? "1px solid var(--tasty-accent-primary)" : "1px solid var(--tasty-border-strong)",
      boxShadow: on ? "0 0 0 1px var(--tasty-accent-primary)" : "none" }}>
      <span style={{ display: "inline-flex", color: on ? "var(--tasty-accent-primary-raised)" : "var(--tasty-text-muted)" }}>{icon}</span>
      <span style={{ fontSize: 13, fontWeight: 600, color: "var(--tasty-text-primary)" }}>{title}</span>
      <span style={{ fontSize: 11, color: "var(--tasty-text-muted)", lineHeight: 1.5 }}>{sub}</span>
    </button>
  );
  return (
    <div style={{ position: "relative", width: 420, background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)",
      borderRadius: "var(--tasty-radius)", overflow: "hidden", boxShadow: "var(--tasty-shadow-modal)" }}>
      <div style={{ padding: "14px 14px 0" }}>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 2 }}>Open markdown file</div>
        <div style={{ fontFamily: "var(--tasty-font-mono)", fontSize: 11, color: "var(--tasty-text-muted)", marginBottom: 12 }}>README.md</div>
        <div style={{ display: "flex", gap: 10 }}>
          <Choice icon={ic.md} title="Rendered preview" sub="Formatted view with headings and links." on />
          <Choice icon={<Icon name="scriptFile" />} title="Raw text" sub="Edit the source in the editor surface." />
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, padding: 14 }}>
        <Button variant="ghost">Cancel</Button><Button variant="primary">Open preview</Button>
      </div>
    </div>
  );
}

// ── Switch-number overlay — transient keycaps over tabs / workspaces ──
// Shown while the (rebindable) tab/workspace switch modifier is held; the
// keycap REPLACES each item's leading indicator. Reuses the Kbd keycap; the
// current item gets an accent-filled keycap. No scrim, no reflow.
function NumCap({ n, active }) {
  return (
    <span aria-hidden style={{ display: "inline-flex", alignItems: "center", justifyContent: "center",
      width: "var(--tasty-switch-overlay-size)", height: "var(--tasty-switch-overlay-size)", flex: "none",
      borderRadius: "var(--tasty-radius-sm)", borderStyle: "solid", borderWidth: "var(--tasty-border-width)",
      borderBottomWidth: "var(--tasty-switch-overlay-shadow-depth)",
      borderColor: active ? "var(--tasty-switch-overlay-active-bg)" : "var(--tasty-switch-overlay-border)",
      background: active ? "var(--tasty-switch-overlay-active-bg)" : "var(--tasty-switch-overlay-bg)",
      color: active ? "var(--tasty-switch-overlay-active-fg)" : "var(--tasty-switch-overlay-fg)",
      fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-kbd-font-size)",
      fontWeight: "var(--tasty-font-weight-medium)", lineHeight: 1 }}>{n}</span>
  );
}

function HeldLabel({ keys, children }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8, fontSize: 11, color: "var(--tasty-text-muted)" }}>
      <Kbd keys={keys} /><span>held — {children}</span>
    </div>
  );
}

function TabStripMock({ held }) {
  const tabs = [
    { n: "1", label: "server", icon: ic.term },
    { n: "2", label: "dev", icon: ic.term },
    { n: "3", label: "agent", icon: ic.term, active: true },
    { n: "4", label: "README.md", icon: ic.file },
  ];
  return (
    <div style={{ display: "flex", alignItems: "stretch", background: "var(--tasty-bg-sidebar)", width: "fit-content",
      border: "1px solid var(--tasty-separator)", borderRadius: "var(--tasty-radius)", overflow: "hidden" }}>
      {tabs.map((t) => (
        <div key={t.n} style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", height: 28, padding: "0 12px",
          borderRight: "1px solid var(--tasty-separator)", whiteSpace: "nowrap", fontSize: 13,
          background: t.active ? "var(--tasty-bg-panel)" : "transparent",
          color: t.active ? "var(--tasty-text-primary)" : "var(--tasty-text-muted)",
          boxShadow: t.active ? "inset 0 -2px 0 var(--tasty-accent-primary)" : "none" }}>
          <span style={{ display: "inline-flex", width: 16, height: 16, alignItems: "center", justifyContent: "center" }}>
            {held ? <NumCap n={t.n} active={t.active} /> : t.icon}
          </span>
          <span>{t.label}</span>
        </div>
      ))}
    </div>
  );
}

function WsRowMock({ n, name, sub, status, active, held }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-workspace-dot-gap)", padding: "var(--tasty-space-sm)",
      background: active ? "var(--tasty-surface-active)" : "transparent",
      boxShadow: active ? "inset var(--tasty-selection-edge-width) 0 0 var(--tasty-accent-primary)" : "none" }}>
      <span style={{ flex: "none", height: 18, width: "var(--tasty-workspace-dot-slot)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
        {held ? <NumCap n={n} active={active} /> : <StatusDot status={status} pulse={status === "running" || status === "agent"} />}
      </span>
      <WorkspaceRunningCount count={status === "idle" ? 0 : 1} state={active ? "selected" : "rest"} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 500, color: active ? "var(--tasty-text-on-active)" : "var(--tasty-text-secondary)",
          overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</div>
        {sub && <div style={{ fontSize: 11, color: "var(--tasty-text-muted)", marginTop: 1 }}>{sub}</div>}
      </div>
    </div>
  );
}

function SidebarMock({ held }) {
  const rows = [
    { n: "1", name: "tasty-core", sub: "main · 2 tabs", status: "running" },
    { n: "2", name: "ai-review", sub: "agent", status: "agent", active: true },
    { n: "3", name: "infra", sub: "idle", status: "idle" },
    { n: "4", name: "docs-site", sub: "idle", status: "idle" },
  ];
  return (
    <div style={{ width: 188, flex: "none", background: "var(--tasty-bg-sidebar)", border: "1px solid var(--tasty-separator)",
      borderRadius: "var(--tasty-radius)", overflow: "hidden" }}>
      <div style={{ fontFamily: "var(--tasty-font-label)", fontSize: 10, textTransform: "uppercase", letterSpacing: ".06em",
        color: "var(--tasty-text-muted)", padding: "10px 8px 4px" }}>Workspaces</div>
      {rows.map((r, i) => (
        <React.Fragment key={r.n}>
          {i > 0 && <div style={{ height: 1, background: "var(--tasty-separator)", margin: "0 0 0 32px" }} />}
          <WsRowMock {...r} held={held} />
        </React.Fragment>
      ))}
    </div>
  );
}

function RailMock() {
  const items = [
    { n: "1", letter: "T", status: "running" },
    { n: "2", letter: "A", status: "agent", active: true },
    { n: "3", letter: "I", status: "idle" },
    { letter: "D", status: "idle", noNum: true },
  ];
  return (
    <div style={{ width: 44, flex: "none", background: "var(--tasty-bg-sidebar)", border: "1px solid var(--tasty-separator)",
      borderRadius: "var(--tasty-radius)", padding: "8px 0", display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      {items.map((it, i) => (
        <div key={i} style={{ width: 28, height: 28, borderRadius: "var(--tasty-radius)", display: "flex", alignItems: "center", justifyContent: "center",
          color: "var(--tasty-text-secondary)",
          background: it.active ? "var(--tasty-surface-active)" : "transparent",
          boxShadow: it.active ? "inset 0 0 0 1px var(--tasty-accent-primary)" : "none" }}>
          {it.noNum
            ? <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: 13, fontWeight: 700 }}>{it.letter}</span>
            : <NumCap n={it.n} active={it.active} />}
        </div>
      ))}
    </div>
  );
}

// ── Category quick-switch — Ctrl+Shift held paints a keycap per CATEGORY ──
// A second switch AXIS layered on the folders feature. The two switch
// overlays are modifier-EXCLUSIVE, so they never paint at once:
//   Alt        = workspaces  (row status-dot → keycap)   [SidebarMock/RailMock]
//   Ctrl+Shift  = categories  (this overlay)
// Full sidebar: the keycap is RIGHT-aligned on the category HEADER row — the
// chevron is NOT replaced, because it is load-bearing for the auto-expand
// transition (a collapsed target rotates open on switch). Reserved `normal`
// (“Workspaces”) is category 1 and gets a slot like any other. Digits run
// 1–9 then 0 (10th); an 11th category onward gets no keycap. Workspace rows
// keep their status dots throughout — only headers change. Switching lands on
// that category's LAST-ACTIVE workspace (falls back to its first), shown with
// the ordinary active treatment (surface-active + 2px accent bar).
function CatSwitchSidebarMock({ held }) {
  const chev = (collapsed) => (
    <span style={{ display: "inline-flex", width: 12, justifyContent: "center", color: "var(--tasty-text-muted)" }}>
      <Icon name={collapsed ? "chevronRight" : "chevronDown"} size={13} />
    </span>
  );
  const Head = ({ n, label, collapsed, active }) => (
    <div style={{ display: "flex", alignItems: "center", gap: 4, padding: "4px 8px", marginTop: 8 }}>
      {chev(collapsed)}
      <span style={{ flex: 1, fontFamily: "var(--tasty-font-label)", fontSize: 10, textTransform: "uppercase", letterSpacing: ".07em", color: "var(--tasty-text-muted)" }}>{label}</span>
      {held && <NumCap n={n} active={active} />}
    </div>
  );
  const Row = ({ name, status, active }) => (
    <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-workspace-dot-gap)", padding: "7px 9px",
      background: active ? "var(--tasty-surface-active)" : "transparent", boxShadow: active ? "inset var(--tasty-selection-edge-width) 0 0 var(--tasty-accent-primary)" : "none" }}>
      <span style={{ flex: "none", height: 18, width: "var(--tasty-workspace-dot-slot)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><StatusDot status={status} pulse={status === "running" || status === "agent"} /></span>
      <WorkspaceRunningCount count={status === "idle" ? 0 : 1} state={active ? "selected" : "rest"} />
      <span style={{ flex: 1, minWidth: 0, fontSize: 13, color: active ? "var(--tasty-text-on-active)" : "var(--tasty-text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</span>
    </div>
  );
  const rule = <div style={{ height: 1, background: "var(--tasty-separator)", margin: "0 0 0 32px" }} />;
  return (
    <div style={{ width: 188, flex: "none", background: "var(--tasty-bg-sidebar)", border: "1px solid var(--tasty-separator)",
      borderRadius: "var(--tasty-radius)", overflow: "hidden", paddingBottom: 8 }}>
      <Head n="1" label="Workspaces" active />
      <Row name="tasty-core" status="running" active />
      {rule}
      <Row name="scratch" status="idle" />
      <Head n="2" label="Services" />
      <Row name="api-gateway" status="agent" />
      {rule}
      <Row name="data-pipeline" status="running" />
      <Head n="3" label="Archived" collapsed />
    </div>
  );
}

// Collapsed rail: categories are `---` boundary buttons. Ctrl+Shift held puts
// the keycap centered ON the `---` slot (a collapsed/empty category still
// shows its `---`, so it still gets a keycap).
function CatSwitchRailMock({ held }) {
  const boundary = (n, active) => (
    <div style={{ height: 22, display: "flex", alignItems: "center", justifyContent: "center" }}>
      {held ? <NumCap n={n} active={active} /> : <div style={{ width: 24, height: 1, background: "var(--tasty-separator)" }} />}
    </div>
  );
  const av = (ch, active) => (
    <div style={{ width: 28, height: 28, borderRadius: "var(--tasty-radius)", display: "flex", alignItems: "center", justifyContent: "center",
      fontFamily: "var(--tasty-font-mono)", fontSize: 13, fontWeight: 700, color: "var(--tasty-text-secondary)",
      background: active ? "var(--tasty-surface-active)" : "transparent", boxShadow: active ? "inset 0 0 0 1px var(--tasty-accent-primary)" : "none" }}>{ch}</div>
  );
  return (
    <div style={{ width: 44, flex: "none", background: "var(--tasty-bg-sidebar)", border: "1px solid var(--tasty-separator)",
      borderRadius: "var(--tasty-radius)", padding: "8px 0", display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      {boundary("1", true)}
      {av("T", true)}{av("S")}
      {boundary("2")}
      {av("A")}{av("D")}
      {boundary("3")}
    </div>
  );
}

// ── Banner — the 4th overlay family (floating, top-anchored, focus-less) ──
// Shared shell; sits at the top of a scope's content area, never over the tab bar.
function BannerShellG({ recessed, zIndex, children }) {
  return (
    <div data-surface="banner" data-audit-exempt={recessed ? "dimmed" : undefined} style={{ width: "100%", position: "relative", zIndex,
      background: "var(--tasty-banner-bg)", color: "var(--tasty-banner-fg)",
      border: "1px solid var(--tasty-banner-border)", borderRadius: "var(--tasty-banner-radius)",
      boxShadow: "var(--tasty-banner-shadow)", opacity: recessed ? "var(--tasty-banner-recessed-opacity)" : 1 }}>
      {children}
    </div>
  );
}

// a faux scope: tab strip on top (must stay clear) + content; banner floats at content top
// bed: "unfocused" while a popup in the scope (the open ⋯ menu) holds key focus (RULES.md "Surface focus")
// lines: the terminal's lines; without them the scope shows vim, the program that captures the mouse. others: the
// inactive tabs before the active one.
const BANNER_SCOPE_LINES = [<><span data-audit-exempt="ansi-content" style={{ color: "var(--tasty-ansi-green)" }}>~/tasty</span> $ vim src/main.rs</>, "-- VISUAL --   1,1   Top"];
// The terminal area under the tab bar is the surface ([data-banner-surface], as the kit's BannerHost): it fills the
// rest of the scope and holds the banner zone, which stays positioned against the scope. The kit's ⋯ menu closes on a
// press there and not on the tab bar.
function BannerScope({ height = 240, tab = "vim", others = ["server", "dev"], bed = "focused", lines = BANNER_SCOPE_LINES, children }) {
  return (
    <div style={{ position: "relative", width: "100%", maxWidth: 600, height, borderRadius: "var(--tasty-radius)", overflow: "hidden",
      display: "flex", flexDirection: "column",
      border: "1px solid var(--tasty-border-default)", background: `var(--tasty-surface-terminal-${bed}-bg)` }}>
      <div style={{ display: "flex", alignItems: "stretch", flex: "none", height: "var(--tasty-control-height)", background: "var(--tasty-bg-sidebar)", borderBottom: "1px solid var(--tasty-separator)" }}>
        {[...others, tab].map((t, i, all) => (
          <div key={t} style={{ display: "flex", alignItems: "center", padding: "0 12px", fontSize: 13, borderRight: "1px solid var(--tasty-separator)",
            background: i === all.length - 1 ? "var(--tasty-bg-panel)" : "transparent", color: i === all.length - 1 ? "var(--tasty-text-primary)" : "var(--tasty-text-muted)",
            boxShadow: i === all.length - 1 ? "inset 0 -2px 0 var(--tasty-accent-primary)" : "none" }}>{t}</div>
        ))}
      </div>
      <div data-banner-surface="" style={{ flex: "1 1 auto", minHeight: 0 }}>
        <div data-terminal-content="" style={{ padding: "12px 14px", fontFamily: "var(--tasty-font-mono)", fontSize: 12, lineHeight: 1.7, color: `var(--tasty-surface-terminal-${bed}-fg)` }}>
          {lines.map((l, i) => <div key={i}>{l}</div>)}
        </div>
        <div style={{ position: "absolute", top: "calc(1 * var(--tasty-control-height) + 1 * var(--tasty-banner-margin))",
          left: "var(--tasty-banner-margin)", right: "var(--tasty-banner-margin)" }}>{children}</div>
      </div>
    </div>
  );
}

// ── Banner "more" (⋯) menu — per-app opt-outs behind one trigger ──────────
// A row's label is fixed text + the interpolated program name; the fixed part
// never truncates, the app name (mono) shrinks first and ellipsises, so the menu
// stays inside --tasty-banner-more-menu-max-width in every locale.
// 2026-10-08 (batch 8) — the app name takes the ROW ink (banner-more-app-fg → menu-item-fg, hover → -fg-hover),
// i.e. it inherits; only the mono face sets it apart. wrap: the fixed copy alone is wider than the menu's
// max width (ja) → the whole label wraps as text, the menu stays at 288; the name never breaks mid-word and
// ellipsises only if it alone exceeds a full line.
// The program name reads the kit's token pair (MORE_APP_CLASS): banner-more-app-fg at rest, -hover on a hovered or
// keyboard-active row. Only the rejected danger variant keeps the row's danger ink.
function MoreLabel({ text, app, after, wrap = false, danger = false }) {
  const ink = danger ? { className: undefined, color: "inherit" } : { className: MORE_APP_CLASS };
  if (wrap) return (
    <span style={{ display: "block", whiteSpace: "normal" }}>
      <MoreAppCss />
      {text}<span className={ink.className} style={{ display: "inline-block", maxWidth: "100%", verticalAlign: "bottom", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
        fontFamily: "var(--tasty-banner-more-app-font)", color: ink.color }} title={app}>{app}</span>{after}
    </span>
  );
  return (
    <span style={{ display: "flex", minWidth: 0, whiteSpace: "nowrap" }}>
      <MoreAppCss />
      <span style={{ flex: "none" }}>{text}</span>
      <span className={ink.className} style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis",
        fontFamily: "var(--tasty-banner-more-app-font)", color: ink.color }} title={app}>{app}</span>
      {after && <span style={{ flex: "none" }}>{after}</span>}
    </span>
  );
}

// the menu itself — 2 rows, no scrim, anchored under the ⋯ trigger.
// 2026-11-02 (mouse-capture-menu-wording) — rows are [prefix, suffix] around {app}; en = prefix only, ko/ja = suffix only.
// 2026-11-10 (R-48 zh-Hans row order) — zh-Hans = prefix AND suffix: the name sits inside the verb frame, values = catalog verbatim.
const MORE_COPY = {
  en: [["Don't show again for ", ""], ["Let Tasty handle clicks in ", ""]],
  ko: [["", "에서 다시 보지 않기"], ["", "에서 클릭은 Tasty가 처리"]],
  ja: [["", " では今後表示しない"], ["", " ではクリックを Tasty で処理"]],
  "zh-Hans": [["不再为 ", " 显示横幅"], ["让 Tasty 处理 ", " 中的点击"]],
};
// 2026-11-03 (mouse-capture-menu-unknown-name) — program name unknown → same two rows, DISABLED, worded
// without a name ("this program"), under a non-interactive reason line. No "(unknown)" placeholder.
const MORE_COPY_UNKNOWN = {
  en: { reason: "Can't tell which program is running, so nothing can be saved.", rows: ["Don't show again for this program", "Let Tasty handle clicks in this program"] },
  ko: { reason: "실행 중인 프로그램을 확인할 수 없어 저장할 수 없습니다.", rows: ["이 프로그램에서 다시 보지 않기", "이 프로그램에서 클릭은 Tasty가 처리"] },
  ja: { reason: "実行中のプログラムを特定できないため、保存できません。", rows: ["このプログラムでは今後表示しない", "このプログラムではクリックを Tasty で処理"] },
  "zh-Hans": { reason: "无法识别正在运行的程序，因此无法保存。", rows: ["不再为此程序显示横幅", "让 Tasty 处理此程序中的点击"] },
};
// The open banner more menu is a surface-scoped popup that takes key focus, so its border shows focus:
// popup-border-focused while it holds key focus, popup-border-unfocused once a press in another surface takes it
// (RULES.md "Popup focus"). banner-more-menu-border is no longer read for its shell.
function BannerMoreMenuUnknownG({ lang = "en", focused = true, style }) {
  const c = MORE_COPY_UNKNOWN[lang];
  return (
    <div role="menu" aria-label="Banner options" {...popupFocusAttr(focused)} style={{
      width: "var(--tasty-banner-more-menu-max-width)", boxSizing: "border-box",
      background: "var(--tasty-banner-more-menu-bg)", border: `1px solid ${popupBorderColor(focused)}`,
      borderRadius: "var(--tasty-banner-more-menu-radius)", padding: "var(--tasty-banner-more-menu-padding)",
      boxShadow: "var(--tasty-banner-more-menu-shadow)", ...style }}>
      <div role="note" style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-space-sm)",
        padding: "var(--tasty-space-xs) var(--tasty-space-md)", color: "var(--tasty-banner-more-reason-fg)",
        fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)" }}>
        <span style={{ display: "inline-flex", flex: "none", marginTop: "var(--tasty-banner-more-reason-glyph-offset)" }}><Icon name="info" size={14} /></span>
        <span style={{ minWidth: 0 }}>{c.reason}</span>
      </div>
      <MenuItem separator />
      <MenuItem disabled wrap aria-disabled="true" icon={<Icon name="bell" />} label={c.rows[0]} />
      <MenuItem disabled wrap aria-disabled="true" icon={<Icon name="mouse" />} label={c.rows[1]} />
    </div>
  );
}
function BannerMoreMenuG({ app = "vim", hovered = -1, danger = false, lang = "en", texts = null, wrapRows = [], focused = true, style }) {
  if (!app) return <BannerMoreMenuUnknownG lang={lang} focused={focused} style={style} />;
  const copy = texts || MORE_COPY[lang];
  const rows = [
    { icon: <Icon name="bell" />, danger: false },
    { icon: <Icon name="mouse" />, danger },
  ].map((r, i) => ({ ...r, text: copy[i][0], after: copy[i][1] }));
  return (
    <div role="menu" aria-label="Banner options" {...popupFocusAttr(focused)} style={{
      minWidth: "var(--tasty-banner-more-menu-min-width)", maxWidth: "var(--tasty-banner-more-menu-max-width)",
      background: "var(--tasty-banner-more-menu-bg)", border: `1px solid ${popupBorderColor(focused)}`,
      borderRadius: "var(--tasty-banner-more-menu-radius)", padding: "var(--tasty-banner-more-menu-padding)",
      boxShadow: "var(--tasty-banner-more-menu-shadow)", ...style }}>
      {rows.map((r, i) => (
        <MenuItem key={i} icon={r.icon} danger={r.danger} active={hovered === i} wrap={wrapRows.includes(i)}
          label={<MoreLabel text={r.text} app={app} after={r.after} wrap={wrapRows.includes(i)} danger={r.danger} />} />
      ))}
    </div>
  );
}

// the canonical mouse-capture banner — persistent (no TTL); ⋯ and × on hover.
// With the menu open (open) the ⋯ stays drawn and lit, and the × shows only with the card hovered (forceHover, or the
// pointer on the card box as the kit's useBannerAffordance tests it); the kit's BannerDismiss keeps its slot's width,
// so the ⋯ does not move.
// Fires once per tracking session, on a real user click while an app holds the
// mouse. Content = title + shift-bypass hint; the two per-app opt-outs live
// behind the ⋯ trigger, so the card body is never crowded by action buttons.
// 2026-11-03 — ⋯ is ALWAYS drawn (also when app is null = name unknown → disabled menu form).
function MouseCaptureBannerG({ glyph = true, body, lines, app = "vim", lang = "en", open = false, menuFocused = true, hovered = -1, danger = false, forceHover = false }) {
  const more = true;
  const { hover, cardProps, dismissProps } = useBannerAffordance({ more, menuOpen: open });
  const shown = hover || forceHover || open;
  const defBody = (
    <>This app is capturing the mouse. Hold <Kbd keys="Shift" />+drag to select text, <Kbd keys="Shift" />+Right-click for the tasty menu.</>
  );
  return (
    <BannerShellG>
      <div {...cardProps}
        style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-banner-gap)",
          padding: "var(--tasty-banner-padding-y) var(--tasty-banner-padding-x)" }}>
        {glyph && <span style={{ display: "inline-flex", flex: "none", marginTop: "var(--tasty-banner-glyph-offset)", color: "var(--tasty-banner-icon-fg)" }}>{ic.mouse}</span>}
        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--tasty-banner-text-gap)",
          paddingRight: "var(--tasty-banner-more-reserve)" }}>
          <div style={{ fontSize: "var(--tasty-banner-title-font-size)", fontWeight: 600, color: "var(--tasty-banner-fg)", lineHeight: 1.4 }}>Mouse input captured</div>
          <div style={{ fontSize: "var(--tasty-banner-body-font-size)", color: "var(--tasty-banner-body-fg)", lineHeight: 1.45 }}>{body || defBody}</div>
        </div>
        {/* As the kit's Banner, the hidden column takes no Tab stop or focus: inert until the card is hovered or the menu is open. */}
        <span inert={shown ? undefined : ""} style={{ position: "absolute", top: "var(--tasty-banner-padding-y)", right: "var(--tasty-space-sm)",
          display: "flex", alignItems: "center", gap: "var(--tasty-banner-more-column-gap)",
          opacity: shown ? 1 : 0, transition: "opacity var(--tasty-banner-fade) var(--tasty-ease-ui)" }}>
          {more && (
            <span style={{ position: "relative", display: "inline-flex" }}>
              <IconButton size="sm" aria-label="More options" aria-expanded={open} active={open}><Icon name="more" /></IconButton>
              {open && (
                <div style={{ position: "absolute", top: "100%", marginTop: "var(--tasty-banner-more-menu-offset)", right: 0, zIndex: 2 }}>
                  <BannerMoreMenuG app={app} hovered={hovered} danger={danger} lang={lang} focused={menuFocused} />
                </div>
              )}
            </span>
          )}
          <BannerDismiss bannerHover={dismissProps.bannerHover || forceHover} />
        </span>
      </div>
    </BannerShellG>
  );
}

// interactive: click ⋯ to open, a press on the surface outside the menu box (the terminal and the card included) or Esc
// closes, row click acts. A press on the tab bar or outside the scope, and focus leaving the card, leave it open; such
// a press takes the key focus away (unfocused border, terminal painted focused) until a press inside the menu.
// Pressing ⋯ on the open menu closes it and releasing on ⋯ opens it again with focus, as in the app. Keys and focus follow the kit's useBannerMoreMenu, matched to the app (RULES.md "Popup focus"):
// the open menu keeps the popup key focus while Tab moves widget focus to the trigger or Dismiss (Dismiss only while the
// pointer is on the card), and the terminal
// under it paints unfocused. This demo has one surface; the menu left open while another surface takes key focus is a View.
// The affordance column follows the kit's useBannerAffordance: ⋯ and × appear on card hover, the open menu keeps ⋯
// drawn and lit, and the × shows only while the pointer is on the card.
function BannerMoreDemoG() {
  const [open, setOpen] = React.useState(false);
  const [log, setLog] = React.useState(null);
  const { hidden, cardProps, columnProps, dismissProps } = useBannerAffordance({ more: true, menuOpen: open });
  const { anchor, kb, keys, run, triggerProps, menuProps, rowProps } = useBannerMoreMenu({ open, setOpen, rowCount: 2,
    onRun: (i) => { const which = i === 0 ? "notice" : "capture"; setLog(which); return which !== "notice"; } });
  const act = (which) => run(which === "notice" ? 0 : 1);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, width: "100%", maxWidth: 600 }}>
      <div>
        <BannerScope height={230} bed={keys ? "unfocused" : "focused"}>
          {log !== "notice" && log !== "dismissed" ? (
            <BannerShellG>
              <div data-banner-card="" {...cardProps} style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-banner-gap)",
                padding: "var(--tasty-banner-padding-y) var(--tasty-banner-padding-x)" }}>
                <span style={{ display: "inline-flex", flex: "none", marginTop: 1, color: "var(--tasty-banner-icon-fg)" }}>{ic.mouse}</span>
                <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2, paddingRight: "var(--tasty-banner-more-reserve)" }}>
                  <div style={{ fontSize: "var(--tasty-banner-title-font-size)", fontWeight: 600, color: "var(--tasty-banner-fg)", lineHeight: 1.4 }}>Mouse input captured</div>
                  <div style={{ fontSize: "var(--tasty-banner-body-font-size)", color: "var(--tasty-banner-body-fg)", lineHeight: 1.45 }}>
                    This app is capturing the mouse. Hold <Kbd keys="Shift" />+drag to select text, <Kbd keys="Shift" />+Right-click for the tasty menu.
                  </div>
                </div>
                <span {...columnProps} style={{ position: "absolute", top: "var(--tasty-banner-padding-y)", right: "var(--tasty-space-sm)",
                  display: "flex", alignItems: "center", gap: "var(--tasty-banner-more-column-gap)",
                  opacity: hidden ? 0 : 1, transition: "opacity var(--tasty-banner-fade) var(--tasty-ease-ui)" }}>
                  <span ref={anchor} style={{ position: "relative", display: "inline-flex" }}>
                    <IconButton size="sm" aria-label="More options" aria-expanded={open} active={open} {...triggerProps} {...(hidden ? { tabIndex: -1 } : null)}><Icon name="more" /></IconButton>
                    {open && (
                      <div style={{ position: "absolute", top: "100%", marginTop: "var(--tasty-banner-more-menu-offset)", right: 0, zIndex: 2 }}>
                        <div {...menuProps} role="menu" aria-label="Banner options" {...popupFocusAttr(keys)} style={{ outline: "none",
                          minWidth: "var(--tasty-banner-more-menu-min-width)", maxWidth: "var(--tasty-banner-more-menu-max-width)",
                          background: "var(--tasty-banner-more-menu-bg)", border: `1px solid ${popupBorderColor(keys)}`,
                          borderRadius: "var(--tasty-banner-more-menu-radius)", padding: "var(--tasty-banner-more-menu-padding)",
                          boxShadow: "var(--tasty-banner-more-menu-shadow)" }}>
                          <MenuItem icon={<Icon name="bell" />} active={kb === 0} {...rowProps(0)} onClick={() => act("notice")}
                            label={<MoreLabel text="Don't show again for " app="vim" />} />
                          <MenuItem icon={<Icon name="mouse" />} active={kb === 1} {...rowProps(1)} onClick={() => act("capture")}
                            label={<MoreLabel text="Let Tasty handle clicks in " app="vim" />} />
                        </div>
                      </div>
                    )}
                  </span>
                  <BannerDismiss {...dismissProps} onClose={() => { setOpen(false); setLog("dismissed"); }} />
                </span>
              </div>
            </BannerShellG>
          ) : null}
        </BannerScope>
      </div>
      <div style={{ fontSize: 11, color: "var(--tasty-text-muted)", minHeight: 16 }}>
        {log === "notice" && <>Added <code>vim</code> to <code>mouse_capture_banner_blacklist</code> — banner closed with the action.</>}
        {log === "capture" && <>Added <code>vim</code> to <code>mouse_capture_blacklist</code> — capture released; the banner stays until dismissed.</>}
        {log === "dismissed" && <>Dismissed for this tracking session — nothing written to Settings.</>}
        {!log && <>Hover the banner and click <b>⋯</b> to open · a press elsewhere on this surface or <span className="ic">Esc</span> closes · the tab bar and the page outside leave it open.</>}
      </div>
    </div>
  );
}

// B4 — position context + hit-zone. The card consumes its own mouse; the surface
// body below it is pass-through (clicks reach the capturing app).
function MouseCaptureHitZone() {
  return (
    <div style={{ position: "relative", width: "100%", maxWidth: 560, height: 250, borderRadius: "var(--tasty-radius)", overflow: "hidden",
      border: "1px solid var(--tasty-border-default)", background: "var(--tasty-surface-terminal-focused-bg)" }}>
      {/* tab bar — banner must never cover this */}
      <div style={{ display: "flex", alignItems: "stretch", height: "var(--tasty-control-height)", background: "var(--tasty-bg-sidebar)", borderBottom: "1px solid var(--tasty-separator)" }}>
        {["server", "dev", "htop"].map((t, i) => (
          <div key={t} style={{ display: "flex", alignItems: "center", padding: "0 12px", fontSize: 13, borderRight: "1px solid var(--tasty-separator)",
            background: i === 2 ? "var(--tasty-bg-panel)" : "transparent", color: i === 2 ? "var(--tasty-text-primary)" : "var(--tasty-text-muted)",
            boxShadow: i === 2 ? "inset 0 -2px 0 var(--tasty-accent-primary)" : "none" }}>{t}</div>
        ))}
      </div>
      {/* surface body — pass-through */}
      <div style={{ position: "absolute", inset: "var(--tasty-control-height) 0 0 0", display: "flex", alignItems: "flex-end", padding: 12 }}>
        <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: 11, color: "var(--tasty-text-muted)" }}>↑ surface body — pass-through · clicks/drag reach the app</span>
      </div>
      {/* the banner card, with an explicit consume-zone outline */}
      <div style={{ position: "absolute", top: "calc(1 * var(--tasty-control-height) + 1 * var(--tasty-banner-margin))", left: "var(--tasty-banner-margin)", right: "var(--tasty-banner-margin)" }}>
        <div style={{ position: "relative" }}>
          <MouseCaptureBannerG />
          <span style={{ position: "absolute", top: -7, left: 8, fontFamily: "var(--tasty-font-mono)", fontSize: 9, letterSpacing: ".04em",
            background: "var(--tasty-bg-app)", color: "var(--tasty-accent-info-raised)", padding: "0 4px", borderRadius: 2 }}>CARD RECT = mouse-consume + hover zone</span>
        </div>
      </div>
    </div>
  );
}

// blacklist editor (Settings › Terminal) — list rows + add input + empty state
function BlacklistRow({ pattern, hover }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, height: 28, padding: "0 4px 0 8px", borderRadius: "var(--tasty-radius-sm)",
      background: hover ? "var(--tasty-overlay-hover)" : "transparent" }}>
      <span style={{ flex: 1, fontFamily: "var(--tasty-font-mono)", fontSize: 12, color: "var(--tasty-text-primary)" }}>{pattern}</span>
      <IconButton size="sm" aria-label={"Remove " + pattern}>{ic.x}</IconButton>
    </div>
  );
}

function BlacklistEditorG({ empty }) {
  return (
    <div style={{ width: 320, display: "flex", flexDirection: "column", gap: 10, padding: 14,
      background: "var(--tasty-bg-panel)", border: "1px solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)" }}>
      <div style={{ fontFamily: "var(--tasty-font-label)", fontSize: 10, textTransform: "uppercase", letterSpacing: ".06em", color: "var(--tasty-text-muted)" }}>Mouse capture</div>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ flex: 1, fontSize: 13, color: "var(--tasty-text-secondary)" }}>Show mouse-capture hint</span>
        <Switch defaultChecked />
      </div>
      <div style={{ height: 1, background: "var(--tasty-separator)" }} />
      <div style={{ fontSize: 13, color: "var(--tasty-text-secondary)" }}>Don't show the capture notice for these programs</div>
      {empty ? (
        <div style={{ fontSize: 11, color: "var(--tasty-text-muted)", lineHeight: 1.5, padding: "4px 0" }}>No programs listed — the notice shows for every capturing program.</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
          <BlacklistRow pattern="less" />
        </div>
      )}
      <div style={{ height: 1, background: "var(--tasty-separator)" }} />
      <div style={{ fontSize: 13, color: "var(--tasty-text-secondary)" }}>Let Tasty handle clicks in these programs</div>
      {empty ? (
        <div style={{ fontSize: 11, color: "var(--tasty-text-muted)", lineHeight: 1.5, padding: "4px 0" }}>No programs listed — clicks are sent to capturing programs.</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
          <BlacklistRow pattern="htop" />
          <BlacklistRow pattern="vim" hover />
          <BlacklistRow pattern="ht*" />
        </div>
      )}
      <div style={{ display: "flex", gap: 6 }}>
        <Input block placeholder="process name or pattern, e.g. htop or ht*" />
        <Button variant="secondary" size="sm" disabled={empty}>Add</Button>
      </div>
      <div style={{ fontSize: 11, color: "var(--tasty-accent-warning-raised)", lineHeight: 1.5 }}>
        Case-insensitive substring or <b>*</b> wildcard on the process name. When a listed program is foreground, clicks/drags are handled locally; the wheel is still sent.
      </div>
    </div>
  );
}

// a TTL banner — live countdown that flips to X on hover (and pauses while hovered).
// 2026-11-02: no user action → TTL (the rule). Loops back to `ttl` at 0 so the specimen keeps running.
function TtlBannerG({ ttl = 6, glyph, glyphColor, title, body }) {
  const [hover, setHover] = React.useState(false);
  const [n, setN] = React.useState(ttl);
  React.useEffect(() => {
    if (hover) return undefined;                       // pause while hovered
    const id = setTimeout(() => setN((x) => (x <= 1 ? ttl : x - 1)), 1000);
    return () => clearTimeout(id);
  }, [hover, n, ttl]);
  if (title) return (
    <BannerShellG>
      <div onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
        style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-banner-gap)", padding: "var(--tasty-banner-padding-y) var(--tasty-banner-padding-x)" }}>
        <span style={{ display: "inline-flex", flex: "none", marginTop: "var(--tasty-banner-glyph-offset)", color: glyphColor || "var(--tasty-banner-icon-fg)" }}>{glyph}</span>
        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--tasty-banner-text-gap)" }}>
          <span style={{ fontSize: "var(--tasty-banner-title-font-size)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-banner-fg)" }}>{title}</span>
          {body && <span style={{ fontSize: "var(--tasty-banner-body-font-size)", color: "var(--tasty-banner-body-fg)" }}>{body}</span>}
        </div>
        <span style={{ width: "var(--tasty-size-24)", height: "var(--tasty-size-24)", flex: "none", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
          {hover
            ? <IconButton size="sm" aria-label="Dismiss">{ic.x}</IconButton>
            : <span style={{ fontFamily: "var(--tasty-banner-countdown-font)", fontSize: "var(--tasty-banner-countdown-font-size)",
                color: "var(--tasty-banner-countdown-fg)", fontVariantNumeric: "tabular-nums" }}>{n}</span>}
        </span>
      </div>
    </BannerShellG>
  );
  return (
    <BannerShellG>
      <div onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
        style={{ display: "flex", alignItems: "center", gap: "var(--tasty-banner-gap)",
          padding: "var(--tasty-banner-padding-y) var(--tasty-banner-padding-x)" }}>
        <span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-accent-success-raised)" }}>{ic.check}</span>
        <div style={{ flex: 1, fontSize: "var(--tasty-banner-title-font-size)", color: "var(--tasty-banner-fg)" }}>
          Preset <b style={{ color: "var(--tasty-text-primary)" }}>Dev split</b> applied to this tab.
        </div>
        <span style={{ width: 24, height: 24, flex: "none", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
          {hover
            ? <IconButton size="sm" aria-label="Dismiss">{ic.x}</IconButton>
            : <span style={{ fontFamily: "var(--tasty-banner-countdown-font)", fontSize: "var(--tasty-banner-countdown-font-size)",
                color: "var(--tasty-banner-countdown-fg)", fontVariantNumeric: "tabular-nums" }}>{n}</span>}
        </span>
      </div>
    </BannerShellG>
  );
}

// cross-scope stacking — a higher-scope banner sits in front; the lower one is dimmed behind
function StackDemoG() {
  const line = (txt) => (<span style={{ fontSize: "var(--tasty-banner-body-font-size)", color: "var(--tasty-banner-body-fg)" }}>{txt}</span>);
  return (
    <div style={{ position: "relative", width: "100%", maxWidth: 520, height: 116 }}>
      {/* lower-tier (Pane) banner — taller, recessed behind */}
      <div style={{ position: "absolute", top: 14, left: 0, right: 0 }}>
        <BannerShellG recessed zIndex={1}>
          <div style={{ padding: "var(--tasty-banner-padding-y) var(--tasty-banner-padding-x)", height: 84, display: "flex", alignItems: "flex-end" }}>
            {line("Pane banner — recessed to 40% opacity behind the higher banner; only its overhang shows")}
          </div>
        </BannerShellG>
      </div>
      {/* higher-tier (Workspace) banner — on top, full opacity, higher z */}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0 }}>
        <BannerShellG zIndex={2}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "var(--tasty-banner-padding-y) var(--tasty-banner-padding-x)" }}>
            <span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-accent-warning-raised)" }}>{ic.warn}</span>
            <span style={{ flex: 1, fontSize: "var(--tasty-banner-title-font-size)", color: "var(--tasty-banner-fg)" }}>Workspace banner — in front, full opacity, higher z-index</span>
          </div>
        </BannerShellG>
      </div>
    </div>
  );
}

// ── Git worktree viewer — 960×640 read-only popup (status/log + diff) ──
// token-colored pill — mirrors the Tag visual (outlined, tint fill and edge tokens); `info`
// is the tone Tag variants don't ship (main / oid / refs / hunk = sky).
const GV_TONE = { info: "var(--tasty-accent-info)", success: "var(--tasty-accent-success)",
  warning: "var(--tasty-accent-warning)", danger: "var(--tasty-accent-danger)", primary: "var(--tasty-accent-primary)" };
function gvPill(txt, tone, dot, width) {
  const c = GV_TONE[tone];
  const ink = c && c.replace(")", "-raised)");
  const base = { display: "inline-flex", alignItems: "center", justifyContent: width ? "center" : "flex-start", gap: 4,
    height: 16, padding: width ? 0 : "0 6px", width, flex: "none", borderRadius: "var(--tasty-radius-sm)",
    fontFamily: "var(--tasty-font-mono)", fontSize: 10, fontWeight: 500, lineHeight: 1, whiteSpace: "nowrap", border: "1px solid" };
  const dotEl = dot ? <span style={{ width: 5, height: 5, borderRadius: "var(--tasty-radius-pill)", background: "currentColor" }} /> : null;
  if (!c) return <span key={txt} style={{ ...base, color: "var(--tasty-text-secondary)", borderColor: "var(--tasty-border-default)", background: "var(--tasty-surface-raised)" }}>{txt}</span>;
  return <span key={txt} style={{ ...base, color: ink, borderColor: `var(--tasty-tint-${tone}-border)`,
    backgroundColor: "var(--sg-chip-base, transparent)", backgroundImage: `linear-gradient(var(--tasty-tint-${tone}-bg), var(--tasty-tint-${tone}-bg))` }}>{dotEl}{txt}</span>;
}
const gvStrip = { display: "flex", alignItems: "center", gap: 8, height: 26, flex: "none", padding: "0 12px",
  background: "var(--tasty-bg-sidebar)", borderBottom: "1px solid var(--tasty-separator)",
  fontFamily: "var(--tasty-font-label)", fontSize: 10, textTransform: "uppercase", letterSpacing: ".06em", color: "var(--tasty-text-muted)" };

// ── Git worktree viewer — 960×640 read-only popup (rail · status/log · diff) ──
function GitViewerFrame({ diff }) {
  const mono = { fontFamily: "var(--tasty-font-mono)", fontSize: 12 };
  const WtRow = ({ name, oid, type, state, reason, active, dim }) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 3, padding: "7px 10px", borderBottom: "1px solid var(--tasty-separator)",
      background: active ? "var(--tasty-surface-active)" : "transparent", boxShadow: active ? "inset var(--tasty-selection-edge-width) 0 0 var(--tasty-accent-primary)" : "none" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ ...mono, fontWeight: 600, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          color: dim ? "var(--tasty-text-muted)" : active ? "var(--tasty-text-primary)" : "var(--tasty-text-secondary)" }}>{name}</span>
        {type === "main" ? gvPill("main", "info") : gvPill("linked")}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {oid && <span style={{ ...mono, fontSize: 11, color: active ? "var(--tasty-text-on-active)" : "var(--tasty-accent-info-raised)" }}>{oid}</span>}
        <span style={{ flex: 1 }} />
        {state && gvPill(state, state === "current" ? "success" : state === "locked" ? "warning" : "danger", true)}
      </div>
    </div>
  );
  const StRow = ({ p, tone, dir, file, active }) => (
    <div style={{ display: "flex", alignItems: "center", gap: 8, height: 26, padding: "0 12px",
      background: active ? "var(--tasty-surface-active)" : "transparent", boxShadow: active ? "inset var(--tasty-selection-edge-width) 0 0 var(--tasty-accent-primary)" : "none" }}>
      {gvPill(p, tone, false, 18)}
      <span style={{ ...mono, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        <span style={{ color: "var(--tasty-text-muted)" }}>{dir}</span><span style={{ color: "var(--tasty-text-primary)" }}>{file}</span>
      </span>
    </div>
  );
  const Head = ({ children }) => <div style={gvStrip}>{children}</div>;
  const dl = (oldn, newn, kind, content) => {
    const hunk = kind === "@", add = kind === "+", del = kind === "-";
    const fg = hunk ? "var(--tasty-accent-info-raised)" : add ? "var(--tasty-accent-success-raised)" : del ? "var(--tasty-accent-danger-raised)" : "var(--tasty-text-primary)";
    const bg = hunk ? "var(--tasty-git-diff-hunk-bg)" : add ? "var(--tasty-git-diff-add-bg)" : del ? "var(--tasty-git-diff-del-bg)" : "transparent";
    // line numbers take the text-muted cell of the row: crust on a context row, tint-<hue>@crust on a filled row
    const num = add || del ? "var(--tasty-text-muted-raised)" : "var(--tasty-text-muted)";
    return (
      <div style={{ display: "flex", ...mono, fontSize: 11, lineHeight: 1.65, background: bg, color: fg }}>
        <span style={{ width: 30, textAlign: "right", color: num, paddingRight: 6 }}>{hunk ? "" : oldn}</span>
        <span style={{ width: 30, textAlign: "right", color: num, paddingRight: 8 }}>{hunk ? "" : newn}</span>
        <span style={{ width: 12, textAlign: "center" }}>{hunk || kind === " " ? "" : kind}</span>
        <span style={{ whiteSpace: "pre" }}>{content}</span>
      </div>
    );
  };
  return (
    <div style={{ width: "var(--tasty-git-viewer-specimen-width)", flex: "none", height: 412, display: "flex", flexDirection: "column",
      background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", boxShadow: "var(--tasty-shadow-modal)", overflow: "hidden" }}>
      {/* header */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", flex: "none", borderBottom: "1px solid var(--tasty-separator)" }}>
        <span style={{ display: "inline-flex", color: "var(--tasty-text-muted)" }}><Icon name="gitBranch" size={16} /></span>
        <span style={{ fontSize: 14, fontWeight: 600 }}>Git</span>
        <span style={{ flex: 1 }} />
        <Button variant="secondary" size="sm" leadingIcon={ic.refresh}>Refresh</Button>
        <IconButton size="sm" aria-label="Close">{ic.x}</IconButton>
      </div>
      {/* context strip */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, height: 28, flex: "none", padding: "0 12px", background: "var(--tasty-bg-sidebar)", borderBottom: "1px solid var(--tasty-separator)" }}>
        <span style={{ ...mono, color: "var(--tasty-text-primary)" }}>tasty</span>
        <span data-ink-grade="none" data-ink-why="ornament" style={{ color: "var(--tasty-text-disabled)" }}>·</span>
        <span style={{ ...mono, color: "var(--tasty-text-secondary)" }}>main</span>
        {gvPill("a1b2c3d", "info")}
        <span style={{ flex: 1 }} />
        <span style={{ ...mono, fontSize: 11, color: "var(--tasty-text-muted)" }}>~/work/tasty</span>
      </div>
      <div style={{ flex: 1, minHeight: 0, display: "flex" }}>
        {/* rail */}
        <div style={{ width: 200, flex: "none", borderRight: "1px solid var(--tasty-separator)", display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <Head>Worktrees (4)</Head>
          <div style={{ flex: 1, overflow: "auto" }}>
            <WtRow name="tasty" oid="a1b2c3d" type="main" state="current" active />
            <WtRow name="feature-ui" oid="9f8e7d6" type="linked" state="locked" />
            <WtRow name="release-0.6" oid="3c4d5e6" type="linked" />
            <WtRow name="stale-wt" type="linked" state="invalid" dim />
          </div>
        </div>
        {/* right column */}
        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
          <div style={{ flex: 1, minHeight: 0, borderBottom: "1px solid var(--tasty-separator)", display: "flex", flexDirection: "column", overflow: "hidden" }}>
            <Head>Changes (4)</Head>
            <div style={{ flex: 1, overflow: "auto", padding: "2px 0" }}>
              <StRow p="M" tone="warning" dir="crates/tasty-plugin-git-viewer/src/" file="view.rs" active={diff} />
              <StRow p="A" tone="success" dir="ui_kits/terminal/overlays/" file="git_viewer.jsx" />
              <StRow p="D" tone="danger" dir="crates/tasty-gallery/src/catalog/" file="legacy_git.rs" />
              <StRow p="?" tone={null} dir="scraps/" file="git-notes.txt" />
            </div>
          </div>
          <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
            {diff ? (
              <>
                <div style={{ display: "flex", alignItems: "center", gap: 8, height: 30, flex: "none", padding: "0 8px 0 12px", background: "var(--tasty-bg-sidebar)", borderBottom: "1px solid var(--tasty-separator)" }}>
                  <Button variant="ghost" size="sm" leadingIcon={ic.back}>Back</Button>
                  <span style={{ ...mono, fontSize: 11, color: "var(--tasty-text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>crates/tasty-plugin-git-viewer/src/view.rs</span>
                </div>
                <div style={{ flex: 1, overflow: "auto", background: "var(--tasty-bg-app)", padding: "2px 0" }}>
                  {dl("", "", "@", "@@ -38,9 +38,12 @@ fn draw_worktree_rail()")}
                  {dl("38", "38", " ", "    for wt in worktrees {")}
                  {dl("39", "", "-", "        ui.label(wt.name);")}
                  {dl("40", "", "-", "        ui.colored_label(BLUE, wt.oid);")}
                  {dl("", "39", "+", "        let row = SelectableRow::new(wt.id);")}
                  {dl("", "40", "+", "        row.badge(wt.state_badge());")}
                  {dl("41", "41", " ", "    }")}
                </div>
              </>
            ) : (
              <>
                <Head>Commits (5)</Head>
                <div style={{ flex: 1, overflow: "auto", padding: "2px 0" }}>
                  {[["a1b2c3d", ["main", "origin/main"], "feat(git-viewer): worktree rail + diff well", "2h"],
                    ["9f8e7d6", [], "fix: align diff gutter line numbers", "5h"],
                    ["3c4d5e6", ["release/0.6"], "docs: read-only viewer note", "1d"]].map(([o, refs, s, t]) => (
                    <div key={o} style={{ display: "flex", alignItems: "center", gap: 8, height: 28, padding: "0 12px", whiteSpace: "nowrap", overflow: "hidden" }}>
                      <span style={{ ...mono, fontSize: 11, color: "var(--tasty-accent-info-raised)" }}>{o}</span>
                      {refs.map((r) => gvPill(r, "info"))}
                      <span style={{ flex: 1, fontSize: 13, color: "var(--tasty-text-primary)", overflow: "hidden", textOverflow: "ellipsis" }}>{s}</span>
                      <span style={{ fontSize: 12, color: "var(--tasty-text-muted)" }}>user</span>
                      <span style={{ ...mono, fontSize: 11, color: "var(--tasty-text-muted)" }}>{t} ago</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Clipboard viewer — 480×360 read-only SNAPSHOT popup (single-column) ──
function ClipboardFrame({ state = "data" }) {
  const TEXT = `cargo build -p tasty-gallery --release
git switch wt-5/T8-code-review
tasty read screen --surface 3 --json
~/work/tasty/crates/tasty-gallery/src/catalog`;
  const center = (glyph, title, sub, danger) => (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, padding: 24, textAlign: "center" }}>
      <span style={{ display: "inline-flex", color: danger ? "var(--tasty-accent-danger-raised)" : "var(--tasty-text-muted)" }}>{glyph}</span>
      <span style={{ fontSize: 13, fontWeight: 600, color: danger ? "var(--tasty-accent-danger-raised)" : "var(--tasty-text-secondary)" }}>{title}</span>
      {sub && <span style={{ fontSize: 12, color: "var(--tasty-text-muted)", maxWidth: 280, lineHeight: 1.5 }}>{sub}</span>}
    </div>
  );
  const clipGlyph = <Icon name="clipboard" size={28} />;
  const Frame = ({ children }) => (
    <div style={{ width: "var(--tasty-clipboard-specimen-width)", flex: "none", height: 320, display: "flex", flexDirection: "column", background: "var(--tasty-bg-panel)",
      border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", boxShadow: "var(--tasty-shadow-modal)", overflow: "hidden" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", flex: "none", borderBottom: "1px solid var(--tasty-separator)" }}>
        <span style={{ display: "inline-flex", color: "var(--tasty-text-muted)" }}><Icon name="clipboard" size={16} /></span>
        <span style={{ fontSize: 14, fontWeight: 600 }}>Clipboard</span>
        <Tag>snapshot</Tag>
        <span style={{ flex: 1 }} />
        <IconButton size="sm" aria-label="Close">{ic.x}</IconButton>
      </div>
      {children}
    </div>
  );
  if (state === "empty") return <Frame>{center(clipGlyph, "Clipboard is empty", "Copy some text, an image, or files and reopen to see a snapshot here.")}</Frame>;
  if (state === "failed") return <Frame>{center(<Icon name="alertTriangle" size={28} />, "Couldn't read the clipboard", "The system clipboard handle could not be opened.", true)}</Frame>;
  const seg = (id, active, first, compact) => {
    const [label, glyph] = TYPE_DEF[id];
    const bare = compact && !active;
    return (
      <span key={id} title={label} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: bare ? 0 : 4, height: 26,
        padding: bare ? "0 8px" : "0 10px", minWidth: bare ? 30 : 0,
        borderLeft: first ? "none" : "1px solid var(--tasty-border-default)", fontSize: 12, fontWeight: active ? 600 : 400,
        color: active ? "var(--tasty-text-on-accent)" : "var(--tasty-text-secondary)", background: active ? "var(--tasty-accent-primary-raised)" : "transparent" }}>
        <Icon name={glyph} size={13} />{bare ? null : label}</span>
    );
  };
  const ids = CB_SETS[state] || CB_SETS.data;
  const cur = state === "html" || state === "htmlPretty" ? "html" : state === "other" ? "other" : "text";
  const compact = ids.length >= 5;
  // As the viewer (view.rs data_state): the type bar's right slot holds the Pretty print checkbox for HTML and the
  // content's own meta otherwise, which only an image has (clipboard.rs meta_text), so a text or other type leaves it
  // empty. The footer names the MIME, adds the HTML count (html_footer_meta) and, for other formats, gives the count
  // in place of a MIME (other_footer_meta). Every count is taken from the content the frame shows.
  const htmlMeta = cbHtmlMeta(CB_HTML_RAW);
  const mime = cur === "html" ? `text/html · ${htmlMeta}` : cur === "other" ? `${CB_FORMATS.length} unrecognized formats` : "text/plain";
  const mono = { fontFamily: "var(--tasty-font-mono)", fontSize: 12, lineHeight: 1.7, color: "var(--tasty-text-primary)" };
  const metaMono = { fontFamily: "var(--tasty-font-mono)", fontSize: 11, color: "var(--tasty-text-muted)" };
  const well = { flex: 1, minHeight: 0, overflow: "auto", margin: "8px 14px 14px", borderRadius: "var(--tasty-radius)",
    border: "1px solid var(--tasty-separator)", background: "var(--tasty-bg-app)" };
  const body = cur === "other" ? (
    <div style={well}>
      <div style={{ display: "flex", flexDirection: "column" }}>
        {CB_FORMATS.map((f, i) => (
          <div key={f.name} style={{ display: "flex", flexDirection: "column", gap: 4, padding: "10px 14px",
            borderBottom: i < CB_FORMATS.length - 1 ? "1px solid var(--tasty-separator)" : "none" }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
              <span style={{ ...metaMono, color: "var(--tasty-text-secondary)", fontWeight: 600 }}>{f.name}</span>
              <span style={metaMono}>{f.size}</span>
            </div>
            <pre style={{ ...mono, margin: 0, whiteSpace: "pre-wrap", wordBreak: "break-all" }}>{f.content}</pre>
            {f.moreLines ? <span style={{ ...metaMono, fontStyle: "var(--tasty-font-style-absent)" }}>+{f.moreLines} more lines</span> : null}
          </div>
        ))}
      </div>
    </div>
  ) : (
    <div style={well}>
      <pre style={{ ...mono, margin: 0, padding: "10px 14px", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
        {cur === "html" ? (state === "htmlPretty" ? CB_HTML_PRETTY : CB_HTML_RAW) : TEXT}</pre>
    </div>
  );
  return (
    <Frame>
      {/* type bar */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 14px", flex: "none", background: "var(--tasty-bg-sidebar)", borderBottom: "1px solid var(--tasty-separator)" }}>
        {ids.length > 1 ? (
          <div style={{ display: "inline-flex", border: "1px solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)", overflow: "hidden" }}>
            {ids.map((id, i) => seg(id, id === cur, i === 0, compact))}
          </div>
        ) : (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <span style={{ display: "inline-flex", color: "var(--tasty-text-muted)" }}><Icon name="textLeft" size={13} /></span>
            <Tag variant="accent">Text</Tag>
          </span>
        )}
        <span style={{ flex: 1 }} />
        {cur === "html" && <Checkbox label="Pretty print" checked={state === "htmlPretty"} readOnly />}
      </div>
      {body}
      {/* footer */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 14px", flex: "none", borderTop: "1px solid var(--tasty-separator)" }}>
        <span style={metaMono}>{mime}</span>
        <span style={{ flex: 1 }} />
        <Button variant="secondary" size="sm">Close</Button>
      </div>
    </Frame>
  );
}
const TYPE_DEF = { text: ["Text", "textLeft"], image: ["Image", "image"], files: ["Files", "file"], html: ["HTML", "html"], other: ["Other", "layers"] };
const CB_SETS = { data: ["text"], multi: ["text", "image", "files"], html: ["text", "html"], htmlPretty: ["text", "html"],
  other: ["text", "other"], five: ["text", "image", "files", "html", "other"] };
// The HTML footer counts the clipboard text the way the viewer does (format_html_meta): characters, not bytes, and
// lines as str::lines() counts them (a trailing newline adds none), at least 1, with the one-line form at 1.
function cbHtmlMeta(html) {
  const chars = [...html].length;
  const parts = html.split("\n");
  if (parts.length > 1 && parts[parts.length - 1] === "") parts.pop();
  const lines = Math.max(1, html === "" ? 0 : parts.length);
  return `${chars} chars · ${lines} ${lines === 1 ? "line" : "lines"}`;
}
const CB_HTML_RAW = `<div class="release"><h3>tasty 0.9.4</h3><ul><li><a href="https://github.com/tasty-terminal/tasty/pull/812">#812</a> clipboard viewer: HTML type</li><li>#815 port scanner: refresh throttle</li></ul></div>`;
const CB_HTML_PRETTY = `<div class="release">
  <h3>
    tasty 0.9.4
  </h3>
  <ul>
    <li>
      <a href="https://github.com/tasty-terminal/tasty/pull/812">
        #812
      </a>
      clipboard viewer: HTML type
    </li>
    <li>
      #815 port scanner: refresh throttle
    </li>
  </ul>
</div>`;
const CB_FORMATS = [
  { name: "RTF", size: "1.4 KB", content: "{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 D2Coding;}}\n\\f0\\fs20 cargo build -p tasty-gallery --release\\par", moreLines: 22 },
  { name: "Custom App Data", size: "860 B", content: "com.tasty.pane-ref v1\nsurface=3 pane=0 range=112:0-118:64" },
  { name: "text/csv", size: "204 B", content: "port,pid,process\n5173,48211,node", moreLines: 4 },
  { name: "application/x-vnd.oasis.opendocument.text", size: "12.8 KB", content: "PK\\x03\\x04\\x14\\x00 mimetypeapplication/vnd.oasis…" },
];

// ── Remote profile / passkey form — a route inside the 520×460 remote_tool popup ──
function RemoteFormFrame({ variant = "ssh", error }) {
  const passkey = variant.startsWith("passkey");
  const attach = variant.startsWith("attach");
  const attachInline = variant === "attach-inline";
  const FRow = ({ label, children, hint }) => (
    <>
      <div style={{ display: "grid", gridTemplateColumns: "var(--tasty-remote-label-col) 1fr", columnGap: "var(--tasty-space-md)", alignItems: "center" }}>
        <span style={{ textAlign: "right", fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-muted)" }}>{label}</span>
        <div style={{ minWidth: 0 }}>{children}</div>
      </div>
      {hint && <div style={{ display: "grid", gridTemplateColumns: "var(--tasty-remote-label-col) 1fr", columnGap: "var(--tasty-space-md)" }}><span /><span style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", lineHeight: "var(--tasty-line-height-ui)" }}>{hint}</span></div>}
    </>
  );
  // unknown type: an indented hint caption under the Type field, as the app draws it — not a badge.
  // Copy: [remote_tool] type_unknown_hint. The app shows it only for a type it does not know (ssh, smb and http
  // are known), so the generic form types "snb", the same unknown value as the protocol filter above.
  const typeHint = (txt) => (
    <div style={{ display: "grid", gridTemplateColumns: "var(--tasty-remote-label-col) 1fr", columnGap: "var(--tasty-space-md)" }}><span />
      <span style={{ fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-accent-warning-raised)", overflowWrap: "anywhere" }}>{txt}</span></div>
  );
  const seg = (label, active) => (
    <div style={{ display: "flex", alignItems: "center", height: "var(--tasty-control-height)", padding: "0 var(--tasty-space-md)", borderRadius: "var(--tasty-radius)", fontSize: "var(--tasty-font-size-body)", cursor: "pointer",
      /* R1 — a SEGMENTED control's active segment is an accent FILL (same as
         Apply-preset scope and the clipboard type segment). surface-active is the
         row-selection fill and is not used here. Tab STRIPS keep the underline. */
      background: active ? "var(--tasty-accent-primary)" : "var(--tasty-surface-raised)", color: active ? "var(--tasty-text-on-accent)" : "var(--tasty-text-secondary)",
      border: "var(--tasty-border-width) solid " + (active ? "var(--tasty-accent-primary)" : "var(--tasty-border-strong)") }}>{label}</div>
  );
  return (
    <div style={{ width: "var(--tasty-remote-form-specimen-width)", flex: "none", height: "var(--tasty-remote-form-specimen-height)", display: "flex", flexDirection: "column",
      background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", boxShadow: "var(--tasty-shadow-modal)", overflow: "hidden" }}>
      {/* header and tabs: the same chrome as the list frame */}
      <RemoteChromeG tab={passkey ? "passkeys" : attach ? "attach" : "profiles"} />
      {/* body */}
      <div style={{ flex: 1, minHeight: 0, overflow: "auto", padding: "var(--tasty-space-md) var(--tasty-space-lg)", display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)" }}>
        <div style={{ fontSize: "var(--tasty-font-size-heading)", fontWeight: "var(--tasty-font-weight-semibold)", marginBottom: "var(--tasty-space-sm)" }}>{passkey ? "New passkey" : attach ? "New attach" : "New profile"}</div>
        {!passkey && !attach && (
          <>
            <FRow label="Type"><div style={{ display: "flex", gap: "var(--tasty-space-xs)" }}><Input block defaultValue={variant === "generic" ? "snb" : "ssh"} /><Select options={["ssh", "smb", "http"]} style={{ width: "var(--tasty-remote-type-suggest-width)" }} /></div></FRow>
            {variant === "generic" && error !== "type" && typeHint("This type is not supported yet. You can save it, but it cannot be used until Tasty or a plugin supports it.")}
            <FRow label="Name"><Input block defaultValue={variant === "generic" ? "fileshare" : "prod-web"} /></FRow>
            {variant === "ssh" ? (
              <>
                <FRow label="Host"><Input block defaultValue="10.0.0.4" /></FRow>
                <FRow label="User"><Input block defaultValue="deploy" /></FRow>
                <FRow label="Port"><Input style={{ width: "var(--tasty-remote-port-field-width)" }} defaultValue="22" /></FRow>
                <FRow label="Label"><Input block placeholder="optional" /></FRow>
                <FRow label="Shell"><Select options={["auto", "bash", "zsh", "fish"]} block /></FRow>
                {/* the app draws the shell=auto hint after the Passkey row, at the end of the SSH fields */}
                <FRow label="Passkey" hint="Auto-detects the remote shell once when saved (runs an SSH probe)."><Select options={["(none)", "id_ed25519", "deploy-key"]} block /></FRow>
              </>
            ) : (
              <>
                <div style={{ fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-caption)", textTransform: "uppercase", color: "var(--tasty-text-muted)", marginTop: "var(--tasty-space-xs)" }}>Fields</div>
                {[["host", "fs.local"], ["share", "team"]].map(([k, v]) => (
                  <div key={k} style={{ display: "grid", gridTemplateColumns: "var(--tasty-remote-label-col) 1fr var(--tasty-control-height)", columnGap: "var(--tasty-space-md)", alignItems: "center" }}>
                    <Input block defaultValue={k} /><Input defaultValue={v} block /><IconButton size="sm" aria-label="Remove field">{ic.x}</IconButton>
                  </div>
                ))}
                <div><Button variant="ghost" size="sm" leadingIcon={ic.plus}>Add field</Button></div>
                <FRow label="Passkey"><Select options={["(none)", "smb-cred"]} block /></FRow>
              </>
            )}
          </>
        )}
        {attach && (
          <>
            <FRow label="Name"><Input block defaultValue="host" /></FRow>
            <FRow label="Label"><Input block placeholder="optional" defaultValue={attachInline ? "" : "us-east"} /></FRow>
            <FRow label="Connection"><div style={{ display: "flex", gap: "var(--tasty-segmented-gap)" }}>{seg("SSH profile", !attachInline)}{seg("Direct (inline)", attachInline)}</div></FRow>
            {attachInline ? (
              <>
                <FRow label="Host"><Input block defaultValue="edge.example.com" /></FRow>
                <FRow label="User"><Input block defaultValue="root" /></FRow>
                <FRow label="Port"><Input style={{ width: "var(--tasty-remote-port-field-width)" }} defaultValue="22" /></FRow>
                <FRow label="Shell"><Select options={["auto", "bash", "zsh", "fish"]} block /></FRow>
                <FRow label="Passkey"><Select options={["(none)", "edge-pem"]} block /></FRow>
              </>
            ) : (
              <FRow label="SSH profile"><Select options={["(select a profile)", "prod-web (us-east)", "db-primary", "legacy-box"]} block /></FRow>
            )}
            <div style={{ fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-caption)", textTransform: "uppercase", color: "var(--tasty-text-muted)", marginTop: "var(--tasty-space-xs)" }}>Remote tasty</div>
            <FRow label="Executable"><Input block defaultValue={attachInline ? "/opt/tasty/bin/tasty" : "tasty"} /></FRow>
            <FRow label="Port mode"><Select options={["auto", "subcommand", "file-unix", "file-windows"]} block /></FRow>
            <FRow label="Port file" hint="Optional — an explicit path takes precedence over the port mode."><Input block placeholder="optional path" defaultValue={attachInline ? "/run/user/1000/tasty/port" : ""} /></FRow>
          </>
        )}
        {passkey && (
          <>
            <FRow label="Name"><Input block defaultValue="id_ed25519" /></FRow>
            <FRow label="Kind"><div style={{ display: "flex", gap: "var(--tasty-segmented-gap)" }}>{seg("path", variant === "passkey-path")}{seg("inline", variant === "passkey-inline")}</div></FRow>
            {variant === "passkey-path"
              ? <FRow label="Value" hint="References a key file you own."><Input block defaultValue="~/.ssh/id_ed25519" /></FRow>
              : <FRow label="Value" hint="Pasted secret is materialized to a 0600-managed file."><textarea rows={3} placeholder="Paste secret / key contents" style={{ width: "100%", resize: "none", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", padding: "var(--tasty-space-sm)", background: "var(--tasty-input-bg)", color: "var(--tasty-input-fg)", border: "var(--tasty-border-width) solid var(--tasty-input-border)", borderRadius: "var(--tasty-radius)" }} /></FRow>}
            <div style={{ display: "grid", gridTemplateColumns: "var(--tasty-remote-label-col) 1fr", columnGap: "var(--tasty-space-md)" }}><span /><span style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", lineHeight: "var(--tasty-line-height-ui)" }}>Local-only. Profiles reference this passkey by name; the secret is never shared.</span></div>
          </>
        )}
        {error && <div style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-accent-danger-raised)", marginTop: "var(--tasty-space-xs)" }}>{error === "type" ? "Type is required." : error === "host" ? "Host is required." : "Port must be 1–65535."}</div>}
      </div>
      {/* footer — full-width separator, buttons inset */}
      <div style={{ flex: "none", borderTop: "var(--tasty-border-width) solid var(--tasty-separator)", padding: "var(--tasty-space-md) var(--tasty-space-lg)", display: "flex", justifyContent: "flex-end", gap: "var(--tasty-space-sm)" }}>
        <Button variant="ghost" size="sm">Cancel</Button>
        <Button variant="primary" size="sm">Save</Button>
      </div>
    </div>
  );
}

// ── Scripts subsection (Settings › Misc › Scripts) — Lua script manager ──
function ScriptManagerFrame({ empty }) {
  const sIcon = <Icon name="scriptFile" size={16} />;
  const kbdIcon = <Icon name="keyboard" size={16} />;
  const changedBadge = (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 3, height: 16, padding: "0 6px", borderRadius: "var(--tasty-radius-sm)",
      fontFamily: "var(--tasty-font-mono)", fontSize: 10, fontWeight: 500, color: "var(--tasty-accent-warning-raised)",
      border: "1px solid var(--tasty-tint-warning-border)",
      background: "var(--tasty-tint-warning-bg)" }}>changed</span>
  );
  const xIcon = <Icon name="close" size={12} />;
  const caretIcon = <Icon name="chevronDown" size={12} />;
  // Auto-run trigger chip (static mirror — whole chip is the remove affordance)
  const TriggerChip = ({ event }) => (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, height: 16, padding: "0 4px", flex: "none",
      borderRadius: "var(--tasty-radius-sm)", border: "1px solid var(--tasty-border-default)", whiteSpace: "nowrap",
      fontFamily: "var(--tasty-font-mono)", fontSize: 10, lineHeight: 1, color: "var(--tasty-text-secondary)" }}>
      <span>{event}</span><span style={{ display: "inline-flex", color: "var(--tasty-text-muted)" }}>{xIcon}</span>
    </span>
  );
  // Auto-run row: caption + chips + dashed add control (menu of remaining events)
  const TriggerRow = ({ triggers }) => (
    <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 4, marginTop: 2 }}>
      <span style={{ flex: "none", fontSize: 11, color: "var(--tasty-text-muted)" }}>Auto-run:</span>
      {triggers.map((e) => <TriggerChip key={e} event={e} />)}
      <span style={{ display: "inline-flex", alignItems: "center", gap: 4, height: 16, padding: "0 4px", flex: "none",
        borderRadius: "var(--tasty-radius-sm)", border: "1px dashed var(--tasty-border-default)", whiteSpace: "nowrap",
        fontFamily: "var(--tasty-font-mono)", fontSize: 10, lineHeight: 1, color: "var(--tasty-text-muted)" }}>
        <span>Add trigger…</span><span style={{ display: "inline-flex" }}>{caretIcon}</span>
      </span>
    </div>
  );
  const Path = ({ dir, file }) => (
    <span style={{ display: "flex", minWidth: 0, fontFamily: "var(--tasty-font-mono)", fontSize: 12 }}>
      <span style={{ flex: "0 1 auto", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", minWidth: 0, color: "var(--tasty-text-muted)" }}>{dir}</span>
      <span style={{ flex: "none", color: "var(--tasty-text-secondary)" }}>{file}</span>
    </span>
  );
  const Row = ({ name, dir, file, shortcut, changed, triggers }) => (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "8px 4px", borderBottom: "1px solid var(--tasty-separator)" }}>
      <span style={{ display: "inline-flex", flex: "none", marginTop: 2, color: "var(--tasty-text-muted)" }}>{sIcon}</span>
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: "var(--tasty-text-primary)" }}>{name}</span>
          {changed && changedBadge}
        </div>
        <Path dir={dir} file={file} />
        {changed && <span style={{ fontSize: 11, color: "var(--tasty-accent-warning-raised)", lineHeight: 1.4 }}>File changed since registration — you'll be asked to confirm on next run.</span>}
        <TriggerRow triggers={triggers || []} />
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 6, flex: "none" }}>
        {shortcut ? <Kbd keys={shortcut} /> : <span style={{ fontSize: 12, color: "var(--tasty-text-muted)", fontStyle: "var(--tasty-font-style-absent)" }}>Unbound</span>}
        <IconButton size="sm" aria-label="Bind shortcut">{kbdIcon}</IconButton>
        <IconButton size="sm" aria-label="Rename">{ic.edit}</IconButton>
        <IconButton size="sm" aria-label="Remove">{ic.x}</IconButton>
      </div>
    </div>
  );
  return (
    <div style={{ width: "100%", maxWidth: 560, display: "flex", flexDirection: "column", gap: 14, padding: 18,
      background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", boxShadow: "var(--tasty-shadow-modal)" }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: "var(--tasty-font-size-max)", fontWeight: 600, color: "var(--tasty-text-primary)" }}>Scripts</div>
          <p style={{ fontSize: 12, color: "var(--tasty-text-muted)", margin: "2px 0 0", lineHeight: 1.5 }}>Register and manage Lua scripts you can run with a shortcut. Binding a trigger is done in <b style={{ color: "var(--tasty-text-secondary)" }}>Keybindings</b>; each script is verified against the SHA recorded when it was added.</p>
        </div>
        <Button variant="secondary" size="sm" leadingIcon={ic.plus}>Add script</Button>
      </div>
      {empty ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, textAlign: "center", padding: "32px 0", color: "var(--tasty-text-muted)" }}>
          <Icon name="scriptFile" size={26} />
          <div style={{ fontSize: 14, color: "var(--tasty-text-secondary)" }}>No scripts registered</div>
          <p style={{ fontSize: 12, margin: 0, maxWidth: 300, lineHeight: 1.5 }}>Click <b style={{ color: "var(--tasty-text-secondary)" }}>Add script</b> to register a Lua script and bind it to a shortcut.</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column" }}>
          <Row name="Reformat JSON" dir="~/.tasty/scripts/" file="reformat-json.lua" shortcut="Ctrl+Shift+J" triggers={["clipboard.copy.post"]} />
          <Row name="Tail & highlight errors" dir="~/.tasty/scripts/" file="tail-errors.lua" shortcut="" triggers={["pane.create.post", "session.start.post"]} />
          <Row name="Deploy staging" dir="~/work/ops/tasty/" file="deploy-staging.lua" shortcut="Ctrl+Alt+D" changed triggers={[]} />
        </div>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════
//  Workspace categories (sidebar folders) — context menu, rail popup, dialogs
//  Static mirrors of ui_kits/terminal/{chrome.jsx, overlays/sidebar_context_menu.jsx}.
// ════════════════════════════════════════════════════════════════════════
const catIc = {
  plus: <Icon name="plus" />,
  edit: <Icon name="edit" />,
  trash: <Icon name="trash" />,
  folder: <Icon name="folder" />,
  move: <Icon name="move" />,
  chevD: <Icon name="chevronDown" size={14} />,
  chevR: <Icon name="chevronRight" size={13} />,
};
const catMenuPanel = { background: "var(--tasty-menu-bg)", border: "var(--tasty-border-width) solid var(--tasty-menu-border)",
  borderRadius: "var(--tasty-menu-radius)", padding: "var(--tasty-popup-content-margin)", boxShadow: "var(--tasty-shadow-popover)", minWidth: 176 };

// small labelled menu column (for the "target resolves to N shapes" layout)
function CatMenu({ caption, children }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: 10, color: "var(--tasty-text-muted)" }}>{caption}</span>
      <div role="menu" style={catMenuPanel}>{children}</div>
    </div>
  );
}

// Faux full sidebar with two category groups + one empty/collapsed category.
function CategorySidebarFrame({ collapsedRail }) {
  const Head = ({ label, collapsed, reserved }) => (
    <div style={{ display: "flex", alignItems: "center", gap: 4, padding: "4px 8px", marginTop: 8, cursor: "pointer" }}>
      <span style={{ display: "inline-flex", width: 12, justifyContent: "center", color: "var(--tasty-text-muted)",
        transform: collapsed ? "none" : "rotate(0deg)" }}>{collapsed ? catIc.chevR : catIc.chevD}</span>
      <span style={{ flex: 1, fontFamily: "var(--tasty-font-label)", fontSize: 10, textTransform: "uppercase", letterSpacing: ".07em", color: "var(--tasty-text-muted)" }}>{label}</span>
    </div>
  );
  const Row = ({ name, sub, status, active }) => (
    <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-workspace-dot-gap)", padding: "8px", cursor: "pointer",
      background: active ? "var(--tasty-surface-active)" : "transparent", boxShadow: active ? "inset var(--tasty-selection-edge-width) 0 0 var(--tasty-accent-primary)" : "none" }}>
      <span style={{ height: 18, width: "var(--tasty-workspace-dot-slot)", display: "inline-flex", alignItems: "center", justifyContent: "center", flex: "none" }}>
        <StatusDot status={status} pulse={status === "running" || status === "agent"} /></span>
      <WorkspaceRunningCount count={status === "idle" ? 0 : 1} state={active ? "selected" : "rest"} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 500, color: active ? "var(--tasty-text-on-active)" : "var(--tasty-text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</div>
        {sub && <div style={{ fontSize: 11, color: "var(--tasty-text-muted)", marginTop: 1 }}>{sub}</div>}
      </div>
    </div>
  );
  const List = ({ children }) => <div style={{ borderTop: "1px solid var(--tasty-separator)" }}>{children}</div>;
  return (
    <div style={{ width: 212, flex: "none", background: "var(--tasty-bg-sidebar)", border: "1px solid var(--tasty-separator)",
      borderRadius: "var(--tasty-radius)", overflow: "hidden", height: 380, display: "flex", flexDirection: "column" }}>
      <Head label="Workspaces" reserved /><List><Row name="agents-prod" status="running" active /><Row name="scratch" status="idle" /></List>
      <Head label="Services" /><List><Row name="infra" sub="terraform + k8s" status="idle" /><Row name="api-gateway" sub="agent" status="agent" /><Row name="data-pipeline" sub="spark · 4 nodes" status="running" /></List>
      <Head label="Archived" collapsed />
      <div style={{ marginTop: "auto", padding: 8, borderTop: "1px solid var(--tasty-separator)" }}>
        <Button variant="ghost" size="sm" block leadingIcon={catIc.plus} style={{ justifyContent: "flex-start" }}>New Workspace</Button>
      </div>
    </div>
  );
}

// Faux 52px rail: `---` category buttons + letter avatars, with the anchored popup.
function RailCategoryFrame() {
  const Sep = () => <div style={{ width: 24, height: 1, background: "var(--tasty-separator)", margin: "3px 0" }} />;
  const Av = ({ ch, active, dot }) => (
    <div style={{ position: "relative", width: 28, height: 28, borderRadius: "var(--tasty-radius)", display: "flex", alignItems: "center", justifyContent: "center",
      color: active ? "var(--tasty-text-on-active)" : "var(--tasty-text-secondary)", background: active ? "var(--tasty-surface-active)" : "transparent",
      boxShadow: active ? "inset 0 0 0 1px var(--tasty-accent-primary)" : "none", fontFamily: "var(--tasty-font-mono)", fontSize: 13, fontWeight: 700 }}>
      {ch}{dot && <span style={{ position: "absolute", top: -1, right: -1, width: 6, height: 6, borderRadius: "50%", background: "var(--tasty-accent-primary)", boxShadow: "0 0 0 2px var(--tasty-bg-sidebar)" }} />}</div>
  );
  return (
    <div style={{ position: "relative", height: 380, display: "flex" }}>
      <div style={{ width: 52, flex: "none", background: "var(--tasty-bg-sidebar)", border: "1px solid var(--tasty-separator)", borderRadius: "var(--tasty-radius)",
        padding: "10px 0", display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
        <div style={{ width: 24, height: 24, borderRadius: 6, background: "var(--tasty-brand-melon-flesh)", marginBottom: 4 }} />
        <Sep /><Av ch="A" active /><Av ch="S" />
        <div title="Services" style={{ padding: "2px 0", cursor: "pointer" }}><div style={{ width: 24, height: 1, background: "var(--tasty-text-muted)" }} /></div>
        <Av ch="I" /><Av ch="A" dot /><Av ch="D" dot />
        <Sep />{/* Archived — empty, header-only */}
      </div>
      {/* anchored popup to the right of the Services `---` button */}
      <div role="menu" aria-label="Services" style={{ position: "absolute", left: 60, top: 118, ...catMenuPanel }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8, padding: "4px 8px 8px", borderBottom: "1px solid var(--tasty-separator)", marginBottom: 4 }}>
          <span style={{ flex: 1, fontSize: 13, fontWeight: 600, color: "var(--tasty-text-primary)" }}>Services</span>
          <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: 10, color: "var(--tasty-text-muted)" }}>3</span>
        </div>
        <MenuItem label="Add workspace" icon={catIc.plus} />
        <MenuItem label="Collapse" icon={catIc.chevD} />
        <MenuItem separator />
        <MenuItem label="Rename category" icon={catIc.edit} />
        <MenuItem label="Delete category" icon={catIc.trash} danger />
      </div>
    </div>
  );
}

// Create / rename category — 360px single-field dialog (Rename pattern) + validation.
function CategoryEditFrame({ mode = "new", error }) {
  const errText = error === "empty" ? "Enter a category name." : error === "reserved" ? "\u201Cnormal\u201D is reserved." : error === "duplicate" ? "A category named \u201CServices\u201D already exists." : null;
  return (
    <div style={{ width: 360, background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)",
      borderRadius: "var(--tasty-radius)", overflow: "hidden", boxShadow: "var(--tasty-shadow-modal)" }}>
      <div style={{ padding: "14px 14px 0" }}>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 2 }}>{mode === "new" ? "New category" : "Rename category"}</div>
        <div style={{ fontSize: 12, color: "var(--tasty-text-muted)", marginBottom: 12 }}>Press <Kbd keys="↵" /> to confirm, <Kbd keys="Esc" /> to cancel.</div>
        <Input block autoFocus defaultValue={mode === "new" ? "" : "Services"} placeholder="Category name"
          invalid={!!errText} aria-invalid={errText ? true : undefined} />
        {errText && <div style={{ fontSize: 11, color: "var(--tasty-accent-danger-raised)", marginTop: 6 }}>{errText}</div>}
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, padding: 14 }}>
        <Button variant="ghost">Cancel</Button>
        <Button variant="primary" disabled={!!error}>{mode === "new" ? "Create" : "Rename"}</Button>
      </div>
    </div>
  );
}

// Delete category — destructive confirm; the category's workspaces move to normal.
function CategoryDeleteFrame() {
  return (
    <div style={{ width: 380, background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)",
      borderRadius: "var(--tasty-radius)", overflow: "hidden", boxShadow: "var(--tasty-shadow-modal)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "14px 14px 0" }}>
        <span style={{ display: "inline-flex", color: "var(--tasty-accent-danger-raised)" }}>{catIc.trash}</span>
        <span style={{ fontSize: 14, fontWeight: 600 }}>Delete category?</span>
      </div>
      <p style={{ margin: "10px 14px 0", fontSize: 13, color: "var(--tasty-text-secondary)", lineHeight: 1.5 }}>
        Delete <b style={{ color: "var(--tasty-text-primary)" }}>Services</b>? Its <b>3 workspaces</b> aren't deleted — they move back to <b>Workspaces</b>.
      </p>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, padding: 14, marginTop: 4 }}>
        <Button variant="ghost">Cancel</Button>
        <Button variant="danger">Delete category</Button>
      </div>
    </div>
  );
}

// ── Modifier hint panel — floating, focus-less discoverability overlay ──
// Painted while a modifier is HELD; lists every chord that contains it,
// grouped by chord (size-ascending, then Ctrl→Cmd/Alt→Option→Shift), plus
// any special role the chord carries. Draggable + edge-resizable, an X for a
// this-session dismiss. NEVER takes focus — the muted drag strip (sidebar
// fill, not a titlebar) is the visual promise of that. Content below is the
// "Ctrl held" instance (cross-platform: the same on Win/Linux and macOS).
const mhIc = {
  hash: <Icon name="hash" />,
  mouse: <Icon name="mouse" />,
  folder: <Icon name="folder" />,
};

// chord shown as keycaps + "+" joiners — reuses the Kbd vocabulary as the header
function ChordHead({ keys }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "0 2px 6px",
      borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
      <Kbd keys={keys} />
    </div>
  );
}

// one keycap row inside a chord section — action label (elides) + its Kbd
function HintRow({ action, keys, plugin }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, minHeight: "var(--tasty-modhint-row-min-height)" }}>
      {plugin && <span aria-hidden style={{ width: "var(--tasty-status-dot-size)", height: "var(--tasty-status-dot-size)",
        borderRadius: "50%", flex: "none", background: "var(--tasty-accent-agent)" }} />}
      <span style={{ flex: 1, minWidth: 0, fontSize: "var(--tasty-modhint-row-font-size)", color: "var(--tasty-text-secondary)",
        overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{action}</span>
      <span style={{ flex: "none" }}><Kbd keys={keys} /></span>
    </div>
  );
}

// special-role row — a full-width wash, leading glyph, no keycap. This is the
// "what does holding it DO" line (tab-switch numbers, mouse-capture bypass).
function RoleRow({ icon, children }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 8, padding: "var(--tasty-modhint-row-gap) var(--tasty-space-sm)", borderRadius: "var(--tasty-radius-sm)",
      background: "var(--tasty-modhint-role-bg)" }}>
      <span style={{ display: "inline-flex", flex: "none", marginTop: 1, color: "var(--tasty-modhint-role-fg)" }}>{icon}</span>
      <span style={{ flex: 1, fontSize: "var(--tasty-modhint-row-font-size)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-modhint-role-text-fg)" }}>{children}</span>
    </div>
  );
}

// empty-chord placeholder — the row for a chord that EXISTS but carries no
// binding and no role. Deliberately the QUIETEST row in the panel: muted text
// (--tasty-modhint-empty-fg → text-muted, one step below a keycap row), no
// keycap, no wash, no leading glyph. It is an ABSENCE signal, not a role-row,
// so it must never borrow the role-row's wash/glyph emphasis. Static & non-
// interactive (no hover, no focus, no click) — like every row in this overlay.
function EmptyRow({ label = "No shortcuts bound" }) {
  return (
    <div style={{ display: "flex", alignItems: "center", minHeight: "var(--tasty-modhint-empty-row-min-height)", padding: "0 2px" }}>
      <span style={{ fontSize: "var(--tasty-modhint-row-font-size)", color: "var(--tasty-modhint-empty-fg)" }}>{label}</span>
    </div>
  );
}

// the panel body — the "Ctrl held" chord list. A chord with no binding and no
// role is NOT omitted: its ChordHead is shown with a single EmptyRow placeholder
// beneath, so holding an all-empty combo (e.g. Ctrl+Alt+Shift) still shows the
// panel with a "No shortcuts bound" line rather than nothing at all.
// (Reverses the 2026-07-02 decision "empty chord → omitted entirely, never 'none'".)
const MH_SECTIONS = [
  { keys: "Ctrl",
    role: <>Preview <b style={{ color: "var(--tasty-text-primary)" }}>tab-switch numbers</b> — <span style={{ fontFamily: "var(--tasty-font-mono)" }}>1</span>–<span style={{ fontFamily: "var(--tasty-font-mono)" }}>9</span>, <span style={{ fontFamily: "var(--tasty-font-mono)" }}>0</span> over each tab.</>, roleIcon: mhIc.hash,
    rows: [
      { action: "Command palette", keys: "Ctrl+K" },
      { action: "New tab", keys: "Ctrl+T" },
      { action: "Close tab", keys: "Ctrl+W" },
      { action: "Split vertical", keys: "Ctrl+D" },
      { action: "Settings", keys: "Ctrl+," },
    ] },
  { keys: "Ctrl+Alt",
    rows: [
      { action: "Apply workspace preset", keys: "Ctrl+Alt+1" },
      { action: "git-helper: Stage hunk", keys: "Ctrl+Alt+G", plugin: true },
      { action: "docker: Attach shell", keys: "Ctrl+Alt+D", plugin: true },
    ] },
  { keys: "Ctrl+Shift",
    rows: [
      { action: "New workspace", keys: "Ctrl+Shift+N" },
      { action: "Split horizontal", keys: "Ctrl+Shift+D" },
      { action: "Copy", keys: "Ctrl+Shift+C" },
      { action: "Paste", keys: "Ctrl+Shift+V" },
    ] },
];

// Ctrl+Shift held — the category quick-switch chord. Its own function (a numeric
// switch that jumps categories) rides in the special-role row, exactly like
// Ctrl = tab-switch numbers. Only present when the folders feature is on.
const MH_CAT_SECTIONS = [
  { keys: "Ctrl+Shift",
    role: <>Switch <b style={{ color: "var(--tasty-text-primary)" }}>category</b> — <span style={{ fontFamily: "var(--tasty-font-mono)" }}>1</span>–<span style={{ fontFamily: "var(--tasty-font-mono)" }}>9</span>, <span style={{ fontFamily: "var(--tasty-font-mono)" }}>0</span> over each category header; a collapsed target auto-expands.</>, roleIcon: mhIc.folder,
    rows: [
      { action: "New workspace", keys: "Ctrl+Shift+N" },
      { action: "Split horizontal", keys: "Ctrl+Shift+D" },
      { action: "Copy", keys: "Ctrl+Shift+C" },
      { action: "Paste", keys: "Ctrl+Shift+V" },
    ] },
];

// Ctrl held, mixed — filled chords next to empty ones. Ctrl (role + rows) and
// Ctrl+Shift (rows) are bound; Ctrl+Alt and Ctrl+Alt+Shift are empty and draw
// the EmptyRow placeholder. Shows how a filled section and an absence section
// contrast within one list.
const MH_MIXED_SECTIONS = [
  { keys: "Ctrl",
    role: <>Preview <b style={{ color: "var(--tasty-text-primary)" }}>tab-switch numbers</b> — <span style={{ fontFamily: "var(--tasty-font-mono)" }}>1</span>–<span style={{ fontFamily: "var(--tasty-font-mono)" }}>9</span>, <span style={{ fontFamily: "var(--tasty-font-mono)" }}>0</span> over each tab.</>, roleIcon: mhIc.hash,
    rows: [
      { action: "Command palette", keys: "Ctrl+K" },
      { action: "New tab", keys: "Ctrl+T" },
      { action: "Close tab", keys: "Ctrl+W" },
    ] },
  { keys: "Ctrl+Alt", rows: [] },
  { keys: "Ctrl+Shift",
    rows: [
      { action: "New workspace", keys: "Ctrl+Shift+N" },
      { action: "Split horizontal", keys: "Ctrl+Shift+D" },
      { action: "git-helper: Stage hunk", keys: "Ctrl+Shift+G", plugin: true },
    ] },
  { keys: "Ctrl+Alt+Shift", rows: [] },
];

// Ctrl+Alt+Shift held — the all-empty case that motivated the empty-state: no
// superset chord carries a binding, so the panel is nothing but ChordHead +
// placeholder (previously it never appeared at all).
const MH_EMPTY_SECTIONS = [
  { keys: "Ctrl+Alt+Shift", rows: [] },
];

function ModifierHintPanelG({ style, held = "Ctrl", sections = MH_SECTIONS, showGrip = true }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", flex: "none",
      width: "var(--tasty-modhint-width)", height: "var(--tasty-modhint-height)",
      background: "var(--tasty-modhint-bg)", border: "var(--tasty-border-width) solid var(--tasty-modhint-border)",
      borderRadius: "var(--tasty-modhint-radius)", boxShadow: "var(--tasty-modhint-shadow)", overflow: "hidden",
      position: "relative", ...style }}>
      {/* drag strip — muted (sidebar) fill, NOT a focus titlebar */}
      {/* As in the app, the strip content is laid out in the strip up to a strip-height square at the panel's right edge,
          and the close button is centred in that square. The labels keep their full width, as the app's horizontal labels
          do, so a long held combo runs on under the button and is cut at the panel edge, not at the square. */}
      <div style={{ position: "relative", display: "flex", alignItems: "center", flex: "none", height: "var(--tasty-modhint-header-height)",
        padding: "0 calc(1 * var(--tasty-modhint-header-height) + -1 * var(--tasty-border-width)) 0 10px", cursor: "move", userSelect: "none",
        background: "var(--tasty-modhint-header-bg)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
        <span style={{ display: "flex", alignItems: "center", gap: 8, flex: 1, minWidth: 0, whiteSpace: "nowrap" }}>
          <span style={{ display: "flex", flex: "none" }}><Kbd keys={held} /></span>
          <span style={{ flex: "none", fontSize: 11, color: "var(--tasty-text-muted)" }}>held</span>
        </span>
        <span style={{ position: "absolute", top: 0, bottom: 0, right: "calc(-1 * var(--tasty-border-width))", width: "var(--tasty-modhint-header-height)",
          display: "flex", alignItems: "center", justifyContent: "center" }}>
          <IconButton size="sm" aria-label="Hide for this hold">{ic.x}</IconButton>
        </span>
      </div>
      {/* scrolling chord list */}
      <div className="tasty-scroll" style={{ flex: 1, minHeight: 0, overflow: "auto", padding: "10px",
        display: "flex", flexDirection: "column", gap: "var(--tasty-modhint-section-gap)" }}>
        {sections.map((s) => {
          const isEmpty = !s.role && (!s.rows || s.rows.length === 0);
          return (
          <div key={s.keys} style={{ display: "flex", flexDirection: "column", gap: isEmpty ? 3 : 6 }}>
            <ChordHead keys={s.keys} />
            {s.role && <RoleRow icon={s.roleIcon}>{s.role}</RoleRow>}
            {(s.rows || []).map((r) => <HintRow key={r.keys} {...r}
              keys={r.keys.startsWith(s.keys + "+") ? r.keys.slice(s.keys.length + 1) : r.keys} />)}
            {isEmpty && <EmptyRow />}
          </div>
          );
        })}
      </div>
      {/* bottom-right resize grip */}
      {showGrip && (
        <span aria-hidden style={{ position: "absolute", right: "var(--tasty-modhint-grip-inset)", bottom: "var(--tasty-modhint-grip-inset)", width: "var(--tasty-modhint-grip-size)", height: "var(--tasty-modhint-grip-size)", cursor: "nwse-resize" }}>
          <svg viewBox="0 0 12 12" width="100%" height="100%" fill="none"
            stroke="var(--tasty-modhint-grip-fg)" strokeWidth="1" strokeLinecap="round">
            <path d="M11 5 5 11M11 9 9 11" />
          </svg>
        </span>
      )}
    </div>
  );
}

// ── Add remote workspace — 680×460 two-pane remote-workspace picker (NEW) ──
// Consumes the tasty-attach profiles (left) → lists a remote instance's workspaces
// (right) across 4 states. Same shell language as RemoteFrame (remote_tool).
function RaBadge({ tone, children, title }) {
  // The Tag recipe: its own fill keeps the ink readable on a selected row.
  const attached = tone === "attached";
  const style = attached
    ? { color: "var(--tasty-tag-attached-fg)", borderColor: "var(--tasty-tag-attached-border)" }
    : { color: "var(--tasty-tag-warning-fg)" };
  return (
    <Tag variant={attached ? "attached" : "warning"} title={title} style={style}>
      {!attached && <span style={{ display: "inline-flex" }}>{ic.warn}</span>}{children}
    </Tag>
  );
}
function RaProfile({ name, label, target, selected, inactive }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 2, padding: "var(--tasty-space-sm) var(--tasty-space-md)", position: "relative",
      background: selected ? "var(--tasty-surface-active)" : "transparent",
      boxShadow: selected ? "inset var(--tasty-selection-edge-width) 0 0 var(--tasty-accent-primary)" : "none" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: selected ? "var(--tasty-text-on-active)" : "var(--tasty-text-secondary)" }}>
          {name}{label && <span style={{ fontWeight: 400, color: "var(--tasty-text-muted)" }}>  ({label})</span>}
        </span>
        {inactive && <RaBadge title="Inactive">inactive</RaBadge>}
      </div>
      <div style={{ fontFamily: "var(--tasty-font-mono)", fontSize: 11, color: "var(--tasty-text-muted)" }}>{target}</div>
    </div>
  );
}
// chain (R-58): the remote workspace is itself a mirror of another machine — shown, not selectable,
// name and dot muted, a neutral "mirror" Tag with the reason as its tooltip (remote.row.reason.chain).
function RaWs({ name, panes, busy, selected, attached, muted, chain }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "var(--tasty-space-sm) var(--tasty-space-md)", position: "relative",
      background: selected ? "var(--tasty-surface-active)" : "transparent",
      boxShadow: selected ? "inset var(--tasty-selection-edge-width) 0 0 var(--tasty-accent-primary)" : "none" }}>
      <span style={{ display: "inline-flex" }}><StatusDot status={busy && !chain ? "running" : "idle"} pulse={busy && !chain} /></span>
      <span style={{ fontSize: 13, fontWeight: 500, color: attached || muted || chain ? "var(--tasty-text-muted)" : selected ? "var(--tasty-text-on-active)" : "var(--tasty-text-secondary)" }}>{name}</span>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, color: "var(--tasty-text-muted)" }}>{ic.split}{panes}</span>
      <div style={{ flex: 1 }} />
      {busy && !attached && <span style={{ fontSize: 11, color: "var(--tasty-text-muted)" }}>busy</span>}
      {attached && <RaBadge tone="attached" title="Already attached on another client">in use</RaBadge>}
      {chain && (
        <Tag title={rt("remote.row.reason.chain", "en", name)} aria-disabled="true" style={{ color: "var(--tasty-tag-fg)" }}>
          <Icon name="remote" size="var(--tasty-icon-size-xs)" />{rt("remote_attach.chain_badge", "en")}
        </Tag>
      )}
    </div>
  );
}
function RaNewRow({ selected, hover, phase = "rest", error, sep = true }) {
  const creating = phase === "creating";
  const failed = phase === "failed";
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "var(--tasty-space-sm) var(--tasty-space-md)", position: "relative",
        background: selected ? "var(--tasty-surface-active)" : hover ? "var(--tasty-overlay-hover)" : "transparent",
        boxShadow: selected ? "inset var(--tasty-selection-edge-width) 0 0 var(--tasty-accent-primary)" : "none" }}>
        <span style={{ flex: "none", width: "var(--tasty-status-dot-size)", display: "inline-flex", alignItems: "center", justifyContent: "center",
          color: creating ? "var(--tasty-text-muted)" : failed ? "var(--tasty-accent-danger-raised)" : "var(--tasty-accent-primary-raised)" }}>
          {creating ? <Spinner size={14} /> : <Icon name={failed ? "alertTriangle" : "plus"} size={14} />}
        </span>
        <span style={{ fontSize: 13, fontWeight: 500, whiteSpace: "nowrap",
          color: creating ? "var(--tasty-text-muted)" : selected ? "var(--tasty-text-primary)" : "var(--tasty-accent-primary-raised)" }}>
          {creating ? "Creating workspace…" : "New workspace"}
        </span>
        <div style={{ flex: 1 }} />
        {!creating && !failed && <span style={{ fontSize: 11, color: "var(--tasty-text-muted)" }}>on remote</span>}
      </div>
      {failed && (
        <div style={{ display: "flex", alignItems: "flex-start", gap: 8, padding: "var(--tasty-space-xs) var(--tasty-space-md) var(--tasty-space-sm)" }}>
          <span style={{ flex: "none", width: "var(--tasty-status-dot-size)" }} />
          <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 4 }}>
            <span style={{ fontSize: 11, color: "var(--tasty-accent-danger-raised)", lineHeight: 1.5,
              display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
              {error || "Remote refused: workspace quota reached (8/8) on edge.example.com. Close a workspace there, or raise `limits.workspaces` in the remote's tasty.toml, then try again."}
            </span>
            <Button variant="secondary" size="sm" leadingIcon={ic.refresh}>Try again</Button>
          </div>
        </div>
      )}
      {sep && <div style={{ height: 1, margin: "var(--tasty-space-xs) 0", background: "var(--tasty-separator)" }} />}
    </div>
  );
}
// one real remote-ws row, for the new-workspace row-state specimens (alignment check)
function RaWsPeek({ muted }) {
  return <RaWs name="agents-prod" panes={3} busy muted={muted} />;
}
function RemoteAttachFrame({ state = "loaded", newPhase = "rest", newSelected, emptyPlan = "B" }) {
  const caps = { fontFamily: "var(--tasty-font-label)", fontSize: 10, textTransform: "uppercase", letterSpacing: ".06em", color: "var(--tasty-text-muted)" };
  const center = (kids) => (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
      textAlign: "center", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-xl) var(--tasty-space-lg)" }}>{kids}</div>
  );
  const errSel = state === "error";
  return (
    <div style={{ width: "var(--tasty-remote-picker-width)", flex: "none", height: "var(--tasty-remote-picker-height)", display: "flex", flexDirection: "column", background: "var(--tasty-bg-panel)",
      border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden", boxShadow: "var(--tasty-shadow-modal)" }}>
      {/* header */}
      {/* section insets (2026-09-29): every section starts on fp-inset-start (12) — header glyph, first crumb, Name, row icon and footer label share one column */}
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-fp-section-gap)", padding: "var(--tasty-fp-header-pad-y) var(--tasty-fp-inset-end) var(--tasty-fp-header-pad-y) var(--tasty-fp-inset-start)", flex: "none", borderBottom: "1px solid var(--tasty-separator)" }}>
        <span style={{ display: "inline-flex", color: "var(--tasty-text-muted)" }}>{ic.remote}</span>
        <span style={{ fontSize: 14, fontWeight: 600, color: "var(--tasty-text-primary)" }}>Add remote workspace</span>
        <div style={{ flex: 1 }} />
        <IconButton size="sm" aria-label="Close">{ic.x}</IconButton>
      </div>
      {/* body */}
      <div style={{ flex: 1, minHeight: 0, display: "flex" }}>
        {/* left */}
        <div style={{ width: 240, flex: "none", display: "flex", flexDirection: "column", borderRight: "1px solid var(--tasty-separator)", background: "var(--tasty-bg-sidebar)" }}>
          <div style={{ ...caps, padding: "10px 12px 4px" }}>Attach profiles</div>
          <div style={{ flex: 1, minHeight: 0, overflow: "hidden" }}>
            <RaProfile name="prod-web" label="us-east" target="deploy@10.0.4.12" selected={state === "loaded"} />
            <RaProfile name="host" target="→ prod-web" selected={state === "loading"} />
            <RaProfile name="edge-direct" target="root@edge.example.com" />
            <RaProfile name="media-nas" label="lab" target="→ nas.local" selected={state === "empty"} />
            <RaProfile name="legacy-attach" target="→ legacy-box" inactive selected={errSel} />
          </div>
        </div>
        {/* right */}
        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
          {state === "initial" && <CenterState variant="empty" glyph="remote" title="Select an attach profile" sub="Pick a profile on the left to connect and list the remote instance's workspaces." />}
          {state === "loading" && <CenterState variant="loading" title="Connecting…" sub={<>Establishing the SSH tunnel to <span style={{ fontFamily: "var(--tasty-font-mono)" }}>host</span> and listing workspaces. This can take a few seconds.</>} />}
          {state === "error" && <CenterState variant="error" title="Can't connect" sub="SSH authentication failed — passkey “old-rsa” was rejected by legacy-box." action={<Button variant="secondary" size="sm" leadingIcon={<Icon name="refresh" size="var(--tasty-icon-size-sm)" />}>Retry</Button>} />}
          {state === "loaded" && (<>
            <div style={{ ...caps, padding: "10px 12px 4px", display: "flex", alignItems: "center", gap: 8 }}>
              <span>Remote workspaces</span><span data-ink-grade="none" data-ink-why="ornament" style={{ color: "var(--tasty-text-disabled)" }}>·</span>
              <span style={{ textTransform: "none", letterSpacing: 0, fontFamily: "var(--tasty-font-ui)", fontSize: 11 }}>prod-web</span>
            </div>
            <div style={{ flex: 1, minHeight: 0, overflow: "hidden" }}>
              <RaNewRow phase={newPhase} selected={newSelected || newPhase !== "rest"} />
              <RaWs name="agents-prod" panes={3} busy selected={!newSelected && newPhase === "rest"} />
              <RaWs name="api-gateway" panes={2} attached />
              <RaWs name="scratch" panes={1} />
              <RaWs name="build-farm" panes={2} chain />
            </div>
          </>)}
          {state === "empty" && emptyPlan === "B" && (<>
            <div style={{ ...caps, padding: "10px 12px 4px", display: "flex", alignItems: "center", gap: 8 }}>
              <span>Remote workspaces</span><span data-ink-grade="none" data-ink-why="ornament" style={{ color: "var(--tasty-text-disabled)" }}>·</span>
              <span style={{ textTransform: "none", letterSpacing: 0, fontFamily: "var(--tasty-font-ui)", fontSize: 11 }}>media-nas</span>
            </div>
            <div style={{ flex: 1, minHeight: 0, overflow: "hidden" }}>
              <RaNewRow selected />
              <div style={{ display: "flex", gap: 8, padding: "var(--tasty-space-xs) var(--tasty-space-md)" }}>
                <span style={{ flex: "none", width: "var(--tasty-status-dot-size)" }} />
                <span style={{ fontSize: 11, color: "var(--tasty-text-muted)", lineHeight: 1.5 }}>
                  <span style={{ fontFamily: "var(--tasty-font-mono)" }}>media-nas</span> is reachable but has no workspaces yet.
                </span>
              </div>
            </div>
          </>)}
          {state === "empty" && emptyPlan === "A" && center(<>
            <span style={{ display: "inline-flex", color: "var(--tasty-text-placeholder)", transform: "scale(1.4)" }}><Icon name="paneEmpty" size={16} /></span>
            <span style={{ fontSize: 13, color: "var(--tasty-text-muted)" }}>No workspaces on this remote yet</span>
            <span style={{ fontSize: 11, color: "var(--tasty-text-muted)", maxWidth: 300, lineHeight: 1.5 }}><span style={{ fontFamily: "var(--tasty-font-mono)" }}>media-nas</span> is reachable. Create one there and mirror it here.</span>
            <span style={{ marginTop: 4 }}><Button variant="secondary" size="sm" leadingIcon={<Icon name="plus" size={14} />}>New workspace</Button></span>
          </>)}
        </div>
      </div>
      {/* footer */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 8, flex: "none", padding: "10px 20px", borderTop: "1px solid var(--tasty-separator)" }}>
        <Button variant="ghost">Cancel</Button>
        <Button variant="primary" disabled={newPhase === "creating" || (state !== "loaded" && state !== "empty")}>
          {(newSelected || newPhase !== "rest" || state === "empty") ? "Create & connect" : "Connect"}
        </Button>
      </div>
    </div>
  );
}

// ── Native file picker — 640×480 modal "Open file" dialog ──────────────
// A select-and-confirm dialog (NOT the Explorer surface): browse a dir,
// pick a path, hand it back, close. One component, two modes — local vs.
// a remote attach host — differing only in the header host indicator (the
// breadcrumb root is the path root, / or C:\, in both). Popup language: Scrim · content-drawn header ·
// --tasty-bg-panel frame, same as remote_tool / Add remote workspace.
// Row focus (target spec, not in the app yet): the keyboard's place in the list, apart from the selection,
// drawn as the explorer's current item is: a 1px inset ring painted after the row, so it sits on top of the
// selection fill and bar, and it never moves layout. The keys and when the ring shows are in the specimen's
// Meta table (row-focus-and-list-keys).
// Every part reads the cell of the row's ground (RULES.md section 6), as rows.rs and row_ink.rs paint it:
//   ring (focus-ring)        base, base+hover fp-row-focus-ring (border-focus) · active fp-row-focus-ring-selected
//                            (accent-primary-raised) · active+hover fp-row-focus-ring-selected-hover (accent-primary-on-active)
//   bar (selection-bar)      active and active+hover accent-primary-on-active, painted over the fill and any hover wash
//   hover (base+hover)       name text-secondary-raised · size, date text-muted · file glyph text-secondary · folder
//                            glyph accent-primary
//   selected+hover           name, size, date text-on-active-hover · file glyph text-on-active · folder glyph
//                            accent-primary-on-active
// Rest and selected keep their earlier inks (file glyph text-muted, folder glyph accent-primary-raised).
// The hover wash is the inner box's own fill, so a selected row under the pointer reads active+hover.
// inert (2026-10-21, folder mode): a file row that is listed for orientation but can't be selected —
// ink state-disabled-fg (never opacity), no hover overlay, skipped by ↑↓, tooltip "Only folders can be selected."
// The row focus never lands on an inert row: every list key skips it, so inert takes neither focus nor hover.
function FpRow({ kind, name, size, mod, selected, multi, checked, inert, tip, focus = false, hover = false }) {
  const isFolder = kind === "folder";
  const hov = hover && !inert;
  const ink = (rest, restHover, sel, selHover) => inert ? "var(--tasty-fp-folder-file-fg)" : selected ? (hov ? selHover : sel) : (hov ? restHover : rest);
  // Hover file glyph and meta read component tokens: the hover-wash scope in specimen.css re-points text-secondary and
  // text-muted to their raised values, while the base+hover cells are text-secondary and text-muted.
  const ring = selected ? (hov ? "var(--tasty-fp-row-focus-ring-selected-hover)" : "var(--tasty-fp-row-focus-ring-selected)") : "var(--tasty-fp-row-focus-ring)";
  return (
    <div data-fp-row={name} style={{ position: "relative", cursor: "default",
      background: selected ? "var(--tasty-surface-active)" : "transparent" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", padding: "var(--tasty-fp-row-pad-y) var(--tasty-fp-inset-start)",
        background: hov ? "var(--tasty-overlay-hover)" : "transparent" }}>
      {multi && <span style={{ display: "inline-flex", flex: "none" }}><Checkbox checked={!!checked} /></span>}
      <span style={{ flex: "none", display: "inline-flex", color: isFolder
        ? ink("var(--tasty-accent-primary-raised)", "var(--tasty-accent-primary)", "var(--tasty-accent-primary-raised)", "var(--tasty-accent-primary-on-active)")
        : ink("var(--tasty-text-muted)", "var(--tasty-fp-row-glyph-fg-hover)", "var(--tasty-text-muted)", "var(--tasty-text-on-active)") }}>
        <Icon name={isFolder ? "folder" : "file"} size="var(--tasty-icon-size-md)" />
      </span>
      <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
        fontSize: "var(--tasty-font-size-body)", fontWeight: isFolder ? 500 : 400, color: ink("var(--tasty-text-secondary)", "var(--tasty-text-secondary-raised)", "var(--tasty-text-on-active)", "var(--tasty-text-on-active-hover)") }}>{name}</span>
      <span style={{ flex: "none", width: "var(--tasty-fp-size-col-width)", textAlign: "right", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: ink("var(--tasty-text-muted)", "var(--tasty-fp-row-meta-fg-hover)", "var(--tasty-text-on-active)", "var(--tasty-text-on-active-hover)") }}>{size}</span>
      <span style={{ flex: "none", width: "var(--tasty-fp-modified-col-width)", textAlign: "right", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: ink("var(--tasty-text-muted)", "var(--tasty-fp-row-meta-fg-hover)", "var(--tasty-text-on-active)", "var(--tasty-text-on-active-hover)") }}>{mod}</span>
      </div>
      {selected && <span aria-hidden="true" data-fp-row-bar="" style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: "var(--tasty-selection-edge-width)", pointerEvents: "none", background: "var(--tasty-accent-primary-on-active)" }} />}
      {focus && !inert && <span aria-hidden="true" data-fp-row-focus="" style={{ position: "absolute", inset: 0, pointerEvents: "none", borderRadius: "var(--tasty-radius-sm)",
        boxShadow: "inset 0 0 0 var(--tasty-fp-row-focus-ring-width) " + ring }} />}
      {tip && (
        <span role="tooltip" style={{ position: "absolute", left: "calc(1 * var(--tasty-fp-inset-start) + 1 * var(--tasty-fp-specimen-row-tooltip-left))", top: "100%", marginTop: "var(--tasty-space-xs)", zIndex: 4, whiteSpace: "nowrap",
          padding: "var(--tasty-tooltip-padding-y) var(--tasty-tooltip-padding-x)", background: "var(--tasty-tooltip-bg)", border: "var(--tasty-border-width) solid var(--tasty-tooltip-border)",
          borderRadius: "var(--tasty-tooltip-radius)", boxShadow: "var(--tasty-tooltip-shadow)", color: "var(--tasty-tooltip-fg)", fontSize: "var(--tasty-tooltip-font-size)", lineHeight: "var(--tasty-tooltip-line-height)" }}>{tip}</span>
      )}
    </div>
  );
}
// Overflow rule: the path bar NEVER pushes the footer or the refresh button.
// Deep paths elide in the MIDDLE — root + … + the last two segments (the
// current folder and its parent are the two that orient you) — and the … is
// a menu that lists the hidden ancestors.
// Allocation (settled 2026-09-17): the bar measures the width LEFT OVER after
// the trailing buttons and their gap — never the popup width. Priority, highest
// first: current folder → parent → root → the … menu. So the squeeze runs in
// this order, each step only when the previous one has hit its floor:
//   1 ancestors fold into the … menu, one per step (already approved)
//   2 the parent crumb shrinks 180 → 64 (--tasty-fp-crumb-min-width)
//   3 the current folder shrinks 180 → 96 (--tasty-fp-crumb-current-min-width)
//   4 the parent folds into the … menu too, leaving root › … › current
//   5 root folds in as well — SINGLE-CRUMB mode: … › current, the floor of the
//     design. The current folder is never clipped without a visible ellipsis.
// Growing back needs 8px more than the floor (--tasty-fp-bar-hysteresis) so a
// drag-resize cannot flap. The current folder elides at the FRONT ("…-bbbb"):
// its tail is what tells two sibling folders apart. Ancestors elide at the tail.
// inert (session_lost): no folder can be read, so the root, the ancestors and the … menu are not
// links. They take state-disabled-fg, no pointer and no tooltip; the current folder stays text-primary.
function FpCrumbs({ items, elide = false, single = false, inert = false }) {
  const shown = single
    ? [{ label: "…", hidden: items.length - 1 }, items[items.length - 1]]
    : elide && items.length > 3
      ? [items[0], { label: "…", hidden: items.length - 3 }, ...items.slice(-2)]
      : items;
  const alloc = (it, i, n) => {
    if (it.hidden) return { flex: "none" };                       // the … menu never shrinks
    if (it.current) return { flex: "0 1 auto", minWidth: "var(--tasty-fp-crumb-current-min-width)", maxWidth: "var(--tasty-fp-crumb-max-width)" };
    if (it.root) return { flex: "0 1 auto", minWidth: 0, maxWidth: "var(--tasty-fp-crumb-max-width)" };
    return { flex: "0 1 auto", minWidth: "var(--tasty-fp-crumb-min-width)", maxWidth: "var(--tasty-fp-crumb-max-width)" };
  };
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 2, minWidth: 0, flex: 1, flexWrap: "nowrap", overflow: "hidden" }}>
      {shown.map((it, i) => (
        <React.Fragment key={i}>
          {i > 0 && <span style={{ flex: "none", display: "inline-flex", color: "var(--tasty-text-disabled)" }}><Icon name="chevronRight" size="var(--tasty-fp-crumb-glyph-size)" /></span>}
          <span title={it.hidden && !inert ? "Show " + it.hidden + (it.hidden === 1 ? " hidden folder" : " hidden folders") : undefined}
            aria-disabled={inert && !it.current ? true : undefined} data-ink-grade={inert && !it.current ? "none" : undefined} data-ink-why={inert && !it.current ? "disabled" : undefined}
            style={{ ...alloc(it, i, shown.length), overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
            fontSize: "var(--tasty-font-size-caption)", fontFamily: it.root ? "var(--tasty-font-mono)" : "var(--tasty-font-ui)",
            cursor: it.current || inert ? "default" : "pointer",
            color: it.current ? "var(--tasty-text-primary)" : inert ? "var(--tasty-state-disabled-fg)" : "var(--tasty-accent-primary-raised)" }}>{it.label}</span>
        </React.Fragment>
      ))}
    </div>
  );
}
// The … menu: the hidden ancestors, in path order, one row each. Width is
// content-measured inside a band (min = one crumb's measure, max = the popover
// ceiling) so a short path doesn't get a wide menu and a long one truncates.
function FpCrumbMenu({ items, opaque = false, style }) {
  return (
    <div style={{ position: "absolute", top: "100%", left: 44, marginTop: 4, zIndex: 5,
      minWidth: "var(--tasty-fp-crumb-menu-min-width)", maxWidth: "var(--tasty-fp-crumb-menu-max-width)",
      boxSizing: "border-box", padding: "var(--tasty-popup-content-margin)", background: "var(--tasty-menu-bg)", border: "var(--tasty-border-width) solid var(--tasty-menu-border)",
      borderRadius: opaque ? "var(--tasty-webview-opaque-radius)" : "var(--tasty-menu-radius)", boxShadow: opaque ? "var(--tasty-webview-opaque-shadow)" : "var(--tasty-shadow-popover)", ...style }}>
      {items.map((l, i) => (
        <div key={l} style={{ display: "flex", alignItems: "center", gap: 8, height: "var(--tasty-menu-item-height)", padding: "0 var(--tasty-menu-item-padding-x)", borderRadius: "var(--tasty-menu-item-radius)",
          fontSize: "var(--tasty-font-size-body)", background: i === 0 ? "var(--tasty-menu-item-bg-hover)" : "transparent", color: i === 0 ? "var(--tasty-menu-item-fg-hover)" : "var(--tasty-menu-item-fg)" }}>
          <span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-accent-primary-raised)" }}><Icon name="folder" size="var(--tasty-icon-size-md)" /></span>
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{l}</span>
        </div>
      ))}
    </div>
  );
}
// host indicator chip shown in the header on remote mode (indicator="badge"). Every part reads a
// --tasty-fp-host-badge-* token: tint pair fill and edge over bg-panel, accent-remote-raised ink.
// The host text follows the host text rule (Dialogs › File handler › Remote path): the
// attach profile name (R-57). With no profile name (--ssh or --target-port from the CLI or
// IPC, a profile saved with an empty name) host is empty and the chip holds
// attach.mirror_pill_label ("Remote") in the label font, same ink; never 127.0.0.1:<port>.
// Two steps for an empty host, both required: pick the catalog word instead of the empty host string
// (the chip never holds the glyph alone), and set that word in font-label, not mono caption.
function FpHostText({ host, lang = "en" }) {
  return host ? host
    : <span data-fp-remote-host="none" lang={lang} style={{ fontFamily: "var(--tasty-font-label)" }}>{MIRROR_PILL_LABEL[lang] || MIRROR_PILL_LABEL.en}</span>;
}
function FpHostBadge({ host, lang = "en" }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--tasty-fp-host-badge-gap)", height: "var(--tasty-fp-host-badge-height)", padding: "0 var(--tasty-fp-host-badge-padding-x)", borderRadius: "var(--tasty-radius)",
      background: "var(--tasty-fp-host-badge-bg)", border: "var(--tasty-border-width) solid var(--tasty-fp-host-badge-border)",
      color: "var(--tasty-fp-host-badge-fg)", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-fp-host-badge-font-size)", whiteSpace: "nowrap" }}>
      <span style={{ display: "inline-flex" }}><Icon name="remote" size="var(--tasty-fp-host-badge-icon-size)" /></span><FpHostText host={host} lang={lang} />
    </span>
  );
}
// 2026-10-21 — folder mode: mode="folder" returns a FOLDER path.
// Target = the selected folder row, else the current folder. Files are listed but inert. Filter chip hidden.
// Enter = Select folder (confirms the target) · double-click / → = enter the folder · Alt+↑ / Up = parent.
// Copy keys picker.folder.* (en / ko / ja); the gallery passes lang to check widths.
const FP_FOLDER_COPY = {
  en: { title: "Select folder", label: "Folder", confirm: "Select folder", cancel: "Cancel", hintCur: "Using the current folder. Select a subfolder to use it instead.",
    hintSel: (n) => <>Double-click <span style={{ fontFamily: "var(--tasty-font-mono)" }}>{n}</span> to open it.</>, fileTip: "Only folders can be selected.", empty: "No subfolders here" },
  ko: { title: "폴더 선택", label: "폴더", confirm: "폴더 선택", cancel: "취소", hintCur: "현재 폴더를 사용합니다. 하위 폴더를 고르면 그 폴더를 사용합니다.",
    hintSel: (n) => <><span style={{ fontFamily: "var(--tasty-font-mono)" }}>{n}</span> 폴더를 열려면 더블클릭하세요.</>, fileTip: "폴더만 선택할 수 있습니다.", empty: "하위 폴더가 없습니다" },
  ja: { title: "フォルダーを選択", label: "フォルダー", confirm: "フォルダーを選択", cancel: "キャンセル", hintCur: "現在のフォルダーを使用します。サブフォルダーを選ぶとそのフォルダーを使用します。",
    hintSel: (n) => <><span style={{ fontFamily: "var(--tasty-font-mono)" }}>{n}</span> を開くにはダブルクリックします。</>, fileTip: "選択できるのはフォルダーだけです。", empty: "サブフォルダーはありません" },
};
// Loading copy: the app's filepicker.loading, loading_body_remote and loading_body_local (tasty lang/*.toml).
const FP_LOADING_COPY = {
  en: { title: "Loading…", remote: "Waiting for the remote directory listing.", local: "Reading the local directory." },
  ko: { title: "불러오는 중…", remote: "원격 디렉토리 목록을 기다리는 중입니다.", local: "로컬 디렉토리를 읽는 중입니다." },
  ja: { title: "読み込み中…", remote: "リモートディレクトリの一覧を待っています。", local: "ローカルディレクトリを読み込んでいます。" },
  "zh-Hans": { title: "正在加载…", remote: "正在等待远程目录列表。", local: "正在读取本地目录。" },
};
// Error copy, quoted from tasty lang/*.toml: filepicker.error_perm.title / reason_permission / retry and
// filepicker.error_conn.title / session_lost / timeout. connAction is filepicker.error_conn.reconnect with
// its new value (written by Codex): the button reads the folder again and does not reconnect, so it says
// what Permission denied's button says. The app still ships "Reconnect" / "재연결" / "再接続" / "重新连接".
const FP_ERROR_COPY = {
  en: { permTitle: "Permission denied", permReason: "You don't have permission to read this directory.", permAction: "Retry", connTitle: "Connection lost", sessionLost: "The remote session is no longer attached.", timeout: "The remote host did not respond in time.", connAction: "Retry" },
  ko: { permTitle: "권한 거부됨", permReason: "이 디렉토리를 읽을 권한이 없습니다.", permAction: "재시도", connTitle: "연결 끊김", sessionLost: "원격 세션이 더 이상 연결되어 있지 않습니다.", timeout: "원격 호스트가 제시간에 응답하지 않았습니다.", connAction: "재시도" },
  ja: { permTitle: "権限がありません", permReason: "このディレクトリを読み取る権限がありません。", permAction: "再試行", connTitle: "接続が切断されました", sessionLost: "リモートセッションは既に切断されています。", timeout: "リモートホストが時間内に応答しませんでした。", connAction: "再試行" },
  "zh-Hans": { permTitle: "权限被拒绝", permReason: "没有读取此目录的权限。", permAction: "重试", connTitle: "连接已断开", sessionLost: "远程会话已不再附加。", timeout: "远程主机未及时响应。", connAction: "重试" },
};
function FilePickerFrame({ state = "loaded", remote = false, indicator = "badge", multi = false, filters = [], mode = "open", save = "new", deep = false, crumbMenu = false, folderSel = false, w = 640, h = 480, pathKind, single = false, elideStage,
  folderPick = "none", fileHover = false, lang = "en", opaque = false, host = "work-laptop-attach", pick, focusRow = null, hoverRow = null }) {
  const saving = mode === "save";
  const folderMode = mode === "folder";
  const FC = FP_FOLDER_COPY[lang] || FP_FOLDER_COPY.en;
  const FPL = FP_LOADING_COPY[lang] || FP_LOADING_COPY.en;
  const deepTail = [{ label: "tasty" }, { label: "config" }, { label: "keybindings" }, { label: "exports" }, { label: "2026-09", current: true }];
  const LONG_PARENT = "long-folder-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
  const LONG_CURRENT = "current-folder-bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";
  const crumbs = pathKind === "longtwo"
    ? [{ label: "/", root: true }, { label: "home" }, { label: "me" }, { label: LONG_PARENT }, { label: LONG_CURRENT, current: true }]
    : pathKind === "longroot"
      ? [{ label: "\\\\build-farm-eu-west\\releases$", root: true }, { label: "2026" }, { label: "09" }, { label: "nightly", current: true }]
      : remote
    ? [{ label: "/", root: true }, { label: "home" }, { label: "deploy" }, { label: "agents-prod", current: true }]
    : deep
      ? [{ label: "/", root: true }, { label: "home" }, { label: "me" }, ...deepTail]
      : [{ label: "/", root: true }, { label: "home" }, { label: "me" }, { label: "projects", current: true }];
  const borderMode = remote && indicator === "border";
  const files = [
    { kind: "folder", name: "configs", size: "—", mod: "Jul 12 09:14" },
    { kind: "folder", name: "logs", size: "—", mod: "Jul 14 22:03" },
    { kind: "folder", name: "node_modules", size: "—", mod: "Jul 02 11:40" },
    { kind: "file", name: "README.md", size: "4.2 KB", mod: "Jul 15 08:21", pick: true },
    { kind: "file", name: "package.json", size: "1.1 KB", mod: "Jul 15 08:21", pick: true },
    { kind: "file", name: "pipeline.yaml", size: "3.8 KB", mod: "Jul 14 17:55", pick: true },
    { kind: "file", name: "deploy.sh", size: "902 B", mod: "Jul 11 14:02" },
    { kind: "file", name: ".env", size: "218 B", mod: "Jul 09 10:30" },
  ];
  // pick overrides the selected row in every mode (a name, or null for none), as a key move or Space leaves it.
  // In open mode it also sets the File name readout (a file's name, empty for a folder or none). In save mode it
  // sets the selection only: the name and Overwrite still come from save, because picking a folder keeps the
  // typed name (the app writes a name only for a file, file_picker.rs Select); draw a file pick with save="picked".
  const pickedKind = pick ? (files.find((f) => f.name === pick) || {}).kind : null;
  const selFolder = folderSel ? "configs" : !folderMode && pickedKind === "folder" ? pick : null;
  const fileName = multi ? "README.md, package.json, pipeline.yaml" : pick !== undefined ? (pickedKind === "file" ? pick : "") : "README.md";
  // save mode: the INPUT is the only target. Picking a list row just writes its
  // name into the input — and since every listed name exists, a pick IS the
  // overwrite state (save="picked"). Editing the name away from the picked row
  // clears the selection and the confirm goes back to Save (save="edited").
  const saveName = save === "picked" ? "pipeline.yaml" : save === "edited" ? "pipeline-v2.yaml" : "keybindings-2026-09-14.toml";
  const saveSelected = save === "picked" ? "pipeline.yaml" : null;
  const overwrite = saving && save === "picked";
  // Open is enabled only with a loaded list and a selection, as the app's footer reads it (footer.rs can_confirm).
  const openSel = pick !== undefined ? pick : folderSel ? "configs" : !multi ? "README.md" : null;
  const canOpen = state === "loaded" && (multi || openSel != null);
  const center = (kids) => (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
      textAlign: "center", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-xl) var(--tasty-space-lg)" }}>{kids}</div>
  );
  // Loading draws the app's values, quoted from tasty lang/*.toml: title filepicker.loading, body
  // filepicker.loading_body_remote (remote) or loading_body_local (local). Neither names the host,
  // so a host and an attach with no profile name draw the same text: no new key, no word Remote,
  // never 127.0.0.1:<port>. The error blocks draw the app's values (FP_ERROR_COPY), with or without
  // a host. Connection lost has two causes: session_lost (state "error-conn") and timeout (state
  // "error-conn-timeout"). Its button, like Permission denied's, reads the current folder again.
  // session_lost means there is no mirror projection, so the read is never sent: the action
  // cannot happen, and the block's button and every path bar action are disabled: Refresh, Up and
  // the breadcrumb's root, ancestors and … menu (the app's NavigateUp and NavigateTo send no read either).
  const FE = FP_ERROR_COPY[lang] || FP_ERROR_COPY.en;
  const connLost = state === "error-conn" || state === "error-conn-timeout";
  const sessionLost = remote && state === "error-conn";
  const errText = connLost
    ? { title: FE.connTitle, body: state === "error-conn-timeout" ? FE.timeout : FE.sessionLost, action: FE.connAction }
    : { title: FE.permTitle, body: FE.permReason, action: FE.permAction };
  return (
    <div style={{ position: "relative", width: w, height: h, display: "flex", flexDirection: "column", background: "var(--tasty-bg-panel)",
      border: borderMode ? "var(--tasty-border-width) solid var(--tasty-accent-info)" : "var(--tasty-border-width) solid var(--tasty-border-frame)",
      borderRadius: opaque ? "var(--tasty-webview-opaque-radius)" : "var(--tasty-radius)", overflow: "hidden", boxShadow: opaque ? "var(--tasty-webview-opaque-shadow)" : "var(--tasty-shadow-modal)" }}>
      {borderMode && <div style={{ height: "var(--tasty-fp-remote-strip-height)", flex: "none", background: "var(--tasty-accent-info)" }} />}
      {/* the picker is scoped to its surface and drawn holding key focus, so it keeps its own border: border-frame, or the
          info border in remote border mode */}
      {/* header */}
      {/* section insets (2026-09-29): every section starts on fp-inset-start (12) — header glyph, first crumb, Name, row icon and footer label share one column */}
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-fp-section-gap)", padding: "var(--tasty-fp-header-pad-y) var(--tasty-fp-inset-end) var(--tasty-fp-header-pad-y) var(--tasty-fp-inset-start)", flex: "none", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
        <span style={{ display: "inline-flex", color: remote && indicator === "glyph" ? "var(--tasty-accent-info-raised)" : "var(--tasty-text-muted)" }}>
          {remote && (indicator === "glyph" || indicator === "border") ? <Icon name="remote" /> : <Icon name={folderMode ? "folder" : "file"} />}
        </span>
        <span style={{ fontSize: "var(--tasty-font-size-max)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)" }}>{folderMode ? FC.title : saving ? "Save file" : "Open file"}</span>
        {remote && indicator === "badge" && <FpHostBadge host={host} lang={lang} />}
        {remote && indicator === "glyph" && <span style={{ fontSize: "var(--tasty-fp-host-badge-font-size)", fontFamily: "var(--tasty-font-mono)", color: "var(--tasty-accent-info-raised)" }}><FpHostText host={host} lang={lang} /></span>}
        <div style={{ flex: 1 }} />
        <IconButton size="sm" aria-label="Close">{ic.x}</IconButton>
      </div>
      {/* path bar */}
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-fp-section-gap)", padding: "var(--tasty-fp-path-pad-y) var(--tasty-fp-inset-end) var(--tasty-fp-path-pad-y) var(--tasty-fp-inset-start)", flex: "none", position: "relative", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)", background: "var(--tasty-bg-sidebar)" }}>
        <FpCrumbs items={crumbs} elide={elideStage ?? (deep || pathKind === "longtwo")} single={single} inert={sessionLost} />
        <IconButton size="sm" aria-label="Up one folder" disabled={sessionLost}><Icon name="chevronUp" size="var(--tasty-icon-size-sm)" /></IconButton>
        <IconButton size="sm" aria-label="Refresh" disabled={sessionLost}>{ic.refresh}</IconButton>
        {crumbMenu && <FpCrumbMenu items={crumbs.slice(1, -2).map((c) => c.label)} />}
      </div>
      {/* list header */}
      {state === "loaded" && (
        <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", padding: "var(--tasty-fp-list-head-pad-y) var(--tasty-fp-inset-start)", flex: "none", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)",
          fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-micro)", textTransform: "uppercase", letterSpacing: "var(--tasty-letter-spacing-caps-wide)", color: "var(--tasty-text-muted)" }}>
          {multi && <span style={{ width: "var(--tasty-checkbox-size)", flex: "none" }} />}
          <span style={{ width: "var(--tasty-icon-size-md)", flex: "none" }} /><span style={{ flex: 1 }}>Name</span>
          <span style={{ width: "var(--tasty-fp-size-col-width)", textAlign: "right", flex: "none" }}>Size</span>
          <span style={{ width: "var(--tasty-fp-modified-col-width)", textAlign: "right", flex: "none" }}>Modified</span>
        </div>
      )}
      {/* body */}
      <div style={{ flex: 1, minHeight: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}>
        {state === "loaded" && (
          <div style={{ flex: 1, minHeight: 0, overflow: "hidden" }}>
            {files.map((f, i) => (
              <FpRow key={f.name} {...f}
                inert={folderMode && f.kind === "file"}
                tip={folderMode && fileHover && f.name === "README.md" ? FC.fileTip : null}
                multi={multi}
                checked={multi && f.pick && ["README.md", "package.json", "pipeline.yaml"].includes(f.name)}
                focus={f.name === focusRow} hover={f.name === hoverRow}
                selected={pick !== undefined ? f.name === pick : folderMode ? folderPick === "row" && f.name === "configs" : folderSel ? f.name === "configs" : saving ? f.name === saveSelected : !multi && f.name === "README.md"} />
            ))}
          </div>
        )}
        {state === "loading" && <CenterState variant="loading" title={FPL.title} sub={remote ? FPL.remote : FPL.local} />}
        {(state === "error-perm" || connLost) && <CenterState variant="error" title={errText.title} sub={errText.body}
          action={<Button variant="secondary" size="sm" disabled={connLost && sessionLost} leadingIcon={<Icon name="refresh" size="var(--tasty-icon-size-sm)" />}>{errText.action}</Button>} />}
        {state === "empty" && <CenterState variant="empty" glyph="folderOpen" title={folderMode ? FC.empty : "This folder is empty"} />}
      </div>
      {/* footer */}
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-fp-section-gap)", flex: "none", padding: "var(--tasty-fp-footer-pad-y) var(--tasty-fp-inset-start)", borderTop: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
        {folderMode && (() => {
          const cur = "/" + crumbs.slice(1).map((c) => c.label).join("/");
          const picked = pick !== undefined ? pick : folderPick === "row" ? "configs" : null;
          const target = picked ? cur + "/" + picked : cur;
          const live = state === "loaded" || state === "empty";
          return (<>
            <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-fp-section-gap)" }}>
              <span style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", flex: "none", width: "var(--tasty-fp-footer-label-width)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{FC.label}</span>
              {/* read-only path readout: Input readonly box, mono, FRONT ellipsis (the tail names the folder), full path as tooltip */}
              <span title={target} style={{ flex: 1, minWidth: 0, height: "var(--tasty-control-height)", display: "flex", alignItems: "center", boxSizing: "border-box", padding: "0 var(--tasty-space-md)",
                background: "var(--tasty-input-readonly-bg)", border: "var(--tasty-border-width) solid var(--tasty-input-readonly-border)", borderRadius: "var(--tasty-radius)" }}>
                <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", direction: "rtl", textAlign: "left",
                  fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: live ? "var(--tasty-fp-folder-path-fg)" : "var(--tasty-text-muted)" }}>
                  <span style={{ direction: "ltr", unicodeBidi: "isolate" }}>{target}</span>
                </span>
              </span>
            </div>
            {live && (
              <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-space-xs)", fontSize: "var(--tasty-font-size-micro)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-fp-folder-hint-fg)" }}>
                <span style={{ display: "inline-flex", flex: "none", height: "1lh", alignItems: "center" }}><Icon name="folder" size="var(--tasty-icon-size-sm)" /></span>
                <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{picked ? FC.hintSel(picked) : FC.hintCur}</span>
              </div>
            )}
          </>);
        })()}
        {!folderMode && <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-fp-section-gap)" }}>
          <span style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", flex: "none", width: "var(--tasty-fp-footer-label-width)" }}>File name</span>
          <span style={{ flex: 1, minWidth: 0, display: "flex" }}>
            <Input block defaultValue={saving ? saveName : selFolder ? "" : state === "loaded" ? fileName : ""} placeholder={saving ? "Type a file name" : "No file selected"} />
          </span>
          {filters.length > 0 && (() => {
            /* 2026-10-06 — READ-ONLY readout of the caller's filter: no chevron, no hover, not focusable.
               Hidden when the caller passes no filter. Content width up to fp-filter-max-width,
               then end-ellipsis; the tooltip carries the full list. */
            const label = filters.map((e) => "*." + e).join(", ");
            return (
              <span title={"Showing " + label} style={{ flex: "none", display: "inline-flex", alignItems: "center", height: "var(--tasty-fp-filter-height)", maxWidth: "var(--tasty-fp-filter-max-width)", padding: "0 var(--tasty-space-sm)", boxSizing: "border-box",
                border: "var(--tasty-border-width) solid var(--tasty-separator)", borderRadius: "var(--tasty-radius)", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", cursor: "default" }}>
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", minWidth: 0 }}>{label}</span>
              </span>
            );
          })()}
        </div>}
        {/* The folder and overwrite lines are one line each, as the app draws them: glyph fp-footer-line-glyph-size,
            then the text, cut at the end with an ellipsis (footer.rs folder_line / overwrite_line). */}
        {selFolder && (
          <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-xs)", minWidth: 0, fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-muted)" }}>
            <span style={{ display: "inline-flex", alignItems: "center", flex: "none", height: "1lh" }}><Icon name="folder" size="var(--tasty-fp-footer-line-glyph-size)" /></span>
            <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{saving
              ? <>Folders aren't save targets — double-click <span style={{ fontFamily: "var(--tasty-font-mono)" }}>{selFolder}</span> to open it.</>
              : <><span style={{ fontFamily: "var(--tasty-font-mono)" }}>{selFolder}</span> is a folder — <b style={{ fontWeight: 600 }}>Open</b> enters it.</>}</span>
          </div>
        )}
        {overwrite && (
          <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-xs)", minWidth: 0, fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-accent-warning-raised)" }}>
            <span style={{ display: "inline-flex", alignItems: "center", flex: "none", height: "1lh" }}><Icon name="alertTriangle" size="var(--tasty-fp-footer-line-glyph-size)" /></span>
            <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}><span style={{ fontFamily: "var(--tasty-font-mono)" }}>{saveName}</span> already exists in this folder. Saving replaces it.</span>
          </div>
        )}
        <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
          {multi && <span style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>3 selected</span>}
          <div style={{ flex: 1, minWidth: 0 }} />
          <span style={{ flex: "none", display: "flex" }}><Button variant="ghost">{folderMode ? FC.cancel : "Cancel"}</Button></span>
          <span style={{ flex: "none", display: "flex" }}>
            <Button variant="primary" disabled={folderMode ? !(state === "loaded" || state === "empty") : !saving && !canOpen}>{folderMode ? FC.confirm : saving ? (overwrite ? "Overwrite" : "Save") : "Open"}</Button>
          </span>
        </div>
      </div>
    </div>
  );
}

export { FpRow, TOOLS_MENU_BUILTIN, ic, Backdrop, GroundThemes, GroundCap, PaletteFrame, PALETTE_APP_COMMANDS, ApprovalFrame, RenameFrame, SettingsFrame, SettingsGeneralOverlayFrame, SettingsRemoteTransferFrame, SettingsRemoteAttachFrame, TransferProgressFrame, TransferErrorFrame, DownloadRunFrame, DownloadRunLargeFrame, ToastDragValue, ToolsMenuFrame, PortsFrame, PORTS_COLUMNS, PortsFavoritesG, PortStarG, RemoteFrame, RemoteFilterButtonG, RemoteFilterMenuG, LocalSshSection, SearchBarFrame, SearchBarG, FileHandlerFrame, FhFooter, PresetFrame, MarkdownOpenFrame, HeldLabel, TabStripMock, SidebarMock, RailMock, CatSwitchSidebarMock, CatSwitchRailMock, BannerShellG, BannerScope, MouseCaptureBannerG, MouseCaptureHitZone, BlacklistEditorG, TtlBannerG, StackDemoG, BannerMoreMenuG, BannerMoreDemoG, GitViewerFrame, ClipboardFrame, RemoteFormFrame, ScriptManagerFrame, ShellMock, CollapsedPopupButton, RemoteAttachFrame, RaNewRow, RaWsPeek, FilePickerFrame, FpCrumbMenu, FpHostBadge, ModifierHintPanelG, MH_CAT_SECTIONS, MH_MIXED_SECTIONS, MH_EMPTY_SECTIONS, catIc, CatMenu, RailCategoryFrame, CategoryEditFrame, CategoryDeleteFrame };
