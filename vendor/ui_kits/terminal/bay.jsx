import React from "react";
import { Badge } from "../../components/core/Badge.jsx";
import { Button } from "../../components/core/Button.jsx";
import { Icon } from "../../components/core/Icon.jsx";
import { IconButton } from "../../components/core/IconButton.jsx";
import { Tooltip } from "../../components/feedback/Tooltip.jsx";
import { NotificationSummary } from "./notification_summary.jsx";
import { SIDEBAR_WIDTH, WorkspaceRow } from "./chrome.jsx";
const BASE = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/`;

// Tasty UI kit — the bars of the main window and the widgets they hold (2026-12-09).
// A bar stands on one edge: a sidebar on the left or the right, the top bar, the bottom bar. It holds widgets the user
// placed, in the user's order, laid along the bar: down a sidebar, across a top or bottom bar. The default window has
// one bar, the left sidebar, which the kit Sidebar (chrome.jsx) draws as it always has; a sidebar laid from the same
// four widgets in the same order draws the same lines (the split rule below).
//
// Bar. The root zooms by --tasty-ui-scale, so what is inside follows the UI scale. A sidebar's width is its width step
// divided by the scale (the step's pixels at every scale). A top or bottom bar is one row, band-height inside the zoom
// (32 × the scale), as wide as the window gives it. The bar's 1px separator is on the side that meets the work area.
// The bar never grows or shrinks to its widgets: when their lengths add up to more than the bar, the bar scrolls along
// its length (down a sidebar, across a top or bottom bar) and shows the thin scrollbar every scroll box in the app
// shows (.tasty-scroll); nothing else marks the cut end. When they add up to less, they stand from the bar's start and
// the rest is the bar's own ground.
//
// Widget. A widget takes the length the user set, along the bar, inside the UI zoom, and never grows or shrinks to its
// content: content longer than the length is cut at the widget's end (a text label ends in an ellipsis first, a
// toolbar item past the end is cut), content shorter stands from the widget's start. A sidebar's workspace widget may
// take "fill", the room the other widgets leave, and scrolls its rows inside itself, as the workspace list does today.
// Widgets are split by a 1px separator across the bar (2026-12-10). In a top or bottom bar every two neighbouring
// widgets are split, and the split stops band-separator-inset short of both ends. Down a sidebar the split goes the
// full width between two neighbouring widgets, except above the workspace widget: whatever the categories setting, it
// opens with its own head (with categories off the heading and the line under it, with categories on the top border of
// its first category header), so no split stands before it. No bar draws a split before its first widget or after
// its last, so one widget alone, or none, has no split. The split is only drawn: it takes no pointer and changes nothing.
//   down a sidebar, widget above → widget below      split
//   any widget → Workspaces                          none (its own head opens it)
//   any widget → Logo, Notifications, a toolbar,     the 1px split
//     a plugin's widget
//   the bar's start → its first widget               none
//   its last widget → the bar's end                  none
// The default sidebar (Logo, Workspaces, Notifications, toolbar) so has no split under the logo row and one above the
// notifications and one above the toolbar: the kit Sidebar's lines. What the workspace widget draws inside is its own,
// wherever it stands: with workspace categories off, the line under the heading, the lines between rows and the line
// under the last row, then New Workspace; with categories on, the category sections, as the sidebar draws them today.
// The split rule is the same either way: no split above the workspace widget.
//
// The bars and their widgets take no keyboard focus in the app: they take the pointer only. The kit draws no focus
// ring on them. The landing's window picture is a web page and keeps its own Tab order (kit Sidebar).

const VERTICAL = { left: true, right: true, top: false, bottom: false };
const EDGE = { left: "borderRight", right: "borderLeft", top: "borderBottom", bottom: "borderTop" };
const SEP = "var(--tasty-border-width) solid var(--tasty-separator)";

// The tooltip of a bar item opens toward the work area: a left sidebar's on the right, a right sidebar's on the left, the
// top bar's below, the bottom bar's above (gallery Layouts, Bars and widgets). Bar tells its items which edge it is on;
// an item drawn outside a Bar goes by its axis.
const BarSide = React.createContext(null);
const TIP_SIDE = { left: "right", right: "left", top: "bottom", bottom: "top" };
function useTipSide(axis) {
  const side = React.useContext(BarSide);
  return TIP_SIDE[side] || (axis === "vertical" ? "right" : "bottom");
}

function Bar({ side = "top", width = "medium", children, style, ...rest }) {
  const vertical = VERTICAL[side];
  const size = vertical
    ? { width: `calc(${SIDEBAR_WIDTH[width] || SIDEBAR_WIDTH.medium} / var(--tasty-ui-scale))`, height: "100%" }
    : { height: "var(--tasty-band-height)", minWidth: 0 };
  return (
    <div data-bar={side} {...rest} style={{ flex: "none", boxSizing: "border-box", zoom: "var(--tasty-ui-scale)", ...size,
      background: "var(--tasty-bg-sidebar)", [EDGE[side]]: SEP, display: "flex", overflow: "hidden", ...style }}>
      <div className="tasty-scroll" style={{ flex: 1, minWidth: 0, minHeight: 0, display: "flex", flexDirection: vertical ? "column" : "row",
        alignItems: "stretch", overflowX: vertical ? "hidden" : "auto", overflowY: vertical ? "auto" : "hidden",
        padding: vertical ? 0 : "0 var(--tasty-band-pad-x)" }}>
        <BarSide.Provider value={side}>
          {React.Children.toArray(children).filter(Boolean).map((child, i) => (
            <React.Fragment key={i}>
              {i > 0 && (!vertical || !OPENS_ITSELF.has(child.type)) && <BarSplit vertical={vertical} />}
              {child}
            </React.Fragment>
          ))}
        </BarSide.Provider>
      </div>
    </div>
  );
}

function BarSplit({ vertical }) {
  return vertical
    ? <div aria-hidden style={{ flex: "none", height: "var(--tasty-border-width)", background: "var(--tasty-separator)" }} />
    : <div aria-hidden style={{ flex: "none", width: "var(--tasty-border-width)", margin: "var(--tasty-band-separator-inset) 0", background: "var(--tasty-separator)" }} />;
}

// length: the user's length along the bar, in UI px (inside the zoom), or "fill" (a sidebar's workspace widget).
// Without a length the widget is as long as its content (the default layout's widgets).
function Widget({ axis = "vertical", length, children, style }) {
  const along = axis === "vertical" ? "height" : "width";
  const sized = length === "fill" ? { flex: "1 1 0", minHeight: 0, minWidth: 0 } : length != null ? { flex: "none", [along]: length } : { flex: "none" };
  return (
    <div data-widget="" style={{ boxSizing: "border-box", overflow: "hidden", display: "flex", flexDirection: axis === "vertical" ? "column" : "row",
      alignItems: axis === "vertical" ? "stretch" : "center", justifyContent: "flex-start", ...sized, ...style }}>{children}</div>
  );
}

// Logo: the tangerine keycap mark and the wordmark, in a row in both bars. In a sidebar it is the head's row; in a top or
// bottom bar it is centred in the bar's height.
function LogoWidget({ axis = "vertical", length }) {
  return (
    <Widget axis={axis} length={length}>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", flex: "none", minWidth: 0,
        padding: axis === "vertical" ? "var(--tasty-space-md) var(--tasty-space-md) var(--tasty-space-xs)" : "0 var(--tasty-space-sm)" }}>
        <img src={`${BASE}tasty-icon.png`} width="22" height="22" alt="Tasty" style={{ flex: "none", width: "var(--tasty-sidebar-logo-size)", height: "var(--tasty-sidebar-logo-size)" }} />
        <span style={{ fontFamily: "var(--tasty-font-mono)", fontWeight: "var(--tasty-font-weight-bold)", fontSize: "var(--tasty-sidebar-wordmark-font-size)", color: "var(--tasty-text-primary)",
          letterSpacing: "var(--tasty-sidebar-wordmark-tracking)", whiteSpace: "nowrap" }}>tasty</span>
      </div>
    </Widget>
  );
}

// Notifications: the summary. A sidebar draws the two-line block, a top or bottom bar line 1 alone (notification_summary.jsx).
function NotificationsWidget({ axis = "vertical", length, counts, latest, open, hover, onOpen }) {
  return (
    <Widget axis={axis} length={length} style={axis === "vertical" ? undefined : { padding: "0 var(--tasty-space-xs)" }}>
      <NotificationSummary axis={axis} edge={false} counts={counts} latest={latest} open={open} hover={hover} onOpen={onOpen} tabIndex={-1} />
    </Widget>
  );
}

// Workspaces: a sidebar only (a top or bottom bar cannot hold it). The kit draws it with workspace categories off: the
// heading, the rows and New Workspace, as the default sidebar's workspace part has them: a line under the heading, an
// inset line between rows, a line under the last row, then the New Workspace button. With categories on the widget
// draws the category sections instead, with no New Workspace, as the sidebar does (kit Sidebar categories); the kit
// widget has no such form. Rows and button scroll inside the widget when it is shorter than they are, as the
// sidebar's workspace list does. Usually length "fill". No bar split stands above it (Bar), categories on or off.
function WorkspacesWidget({ length = "fill", workspaces = [], activeWs, heading = "Workspaces", onWs }) {
  return (
    <Widget axis="vertical" length={length}>
      <div style={{ flex: "none", fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-sidebar-section-heading-font-size)", textTransform: "uppercase",
        letterSpacing: "var(--tasty-sidebar-section-heading-tracking)", color: "var(--tasty-text-muted)", padding: "var(--tasty-space-md) var(--tasty-space-sm) var(--tasty-space-xs)" }}>{heading}</div>
      <div className="tasty-scroll" style={{ flex: "1 1 auto", minHeight: 0, overflowY: "auto", borderTop: SEP }}>
        <div style={{ borderBottom: workspaces.length > 0 ? SEP : "none" }}>
          {workspaces.map((w, i) => (
            <React.Fragment key={w.id}>
              {i > 0 && <div style={{ height: "var(--tasty-border-width)", background: "var(--tasty-separator)", margin: "0 0 0 var(--tasty-bar-widget-divider-inset)" }} />}
              <WorkspaceRow ws={w} active={w.id === activeWs} onClick={onWs ? () => onWs(w.id) : undefined} />
            </React.Fragment>
          ))}
        </div>
        <div style={{ padding: "var(--tasty-space-sm) var(--tasty-space-sm) 0" }}>
          <Button variant="ghost" size="sm" block leadingIcon={<Icon name="plus" />} tabIndex={-1} style={{ justifyContent: "flex-start" }}>New Workspace</Button>
        </div>
      </div>
    </Widget>
  );
}

// The widgets down a sidebar with no bar split above them: they open with their own heading and line.
const OPENS_ITSELF = new Set([WorkspacesWidget]);

// A plugin's widget. The plugin draws inside the length the user gave it, on the bar's ground. When the plugin stops
// (it exits, crashes or stops answering) the widget keeps its place and its length, and the host draws the stopped form
// in it: the warning glyph and the plugin's name, then "Runtime error" (plugins.attn_health_label), the words the
// Plugins window's Needs attention list gives the same plugin. The glyph and "Runtime error" take accent-warning-raised,
// the name text-secondary, on the bar's mantle.
//   down a sidebar   two lines from the widget's top: glyph and name, then the label under the name.
//   across a bar     one line from the widget's start: glyph, name, label. The label gives way first (it shrinks to
//                    nothing), then the name ellipsizes; the glyph keeps its size.
// The rules of every widget hold: a length shorter than the form cuts it at the widget's end, a longer one leaves the
// rest as bar ground. The Tooltip holds the name and the label on two lines. Like every bar widget it takes the
// pointer only and has no press of its own.
const PLUGIN_STOPPED_LABEL = { en: "Runtime error", ko: "실행 오류", ja: "実行エラー", "zh-Hans": "运行时错误" };
const pluginStoppedLabel = (lang = "en") => PLUGIN_STOPPED_LABEL[lang] || PLUGIN_STOPPED_LABEL.en;
const ONE_LINE = { minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", lineHeight: "var(--tasty-line-height-ui)" };
function PluginWidget({ axis = "vertical", length, name, stopped = false, lang = "en", children }) {
  const tipSide = useTipSide(axis);
  if (!stopped) return <Widget axis={axis} length={length}>{children}</Widget>;
  const label = pluginStoppedLabel(lang);
  const glyph = (
    <span data-keep="" data-part="glyph" style={{ display: "inline-flex", flex: "none", color: "var(--tasty-accent-warning-raised)" }}>
      <Icon name="alertTriangle" size="var(--tasty-icon-size-sm)" />
    </span>
  );
  const nameEl = <span data-part="name" style={{ ...ONE_LINE, fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-secondary)" }}>{name}</span>;
  const labelEl = <span data-part="label" style={{ ...ONE_LINE, fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-accent-warning-raised)" }}>{label}</span>;
  const common = { "data-plugin-widget": "stopped", role: "status", "aria-label": `${name}: ${label}`, lang };
  // The tooltip's anchor takes the form's place in the widget, so the form keeps its width and its ellipsis.
  const tip = { placement: tipSide, content: <>{name}<br />{label}</>, style: { display: "flex", minWidth: 0, flex: "0 1 auto" } };
  if (axis === "vertical") {
    return (
      <Widget axis="vertical" length={length}>
        <Tooltip {...tip}>
          <div {...common} style={{ flex: "1 1 auto", display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", minWidth: 0, padding: "var(--tasty-space-sm) var(--tasty-space-md)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", minWidth: 0 }}>{glyph}{nameEl}</div>
            <div style={{ display: "flex", minWidth: 0, paddingLeft: "calc(var(--tasty-icon-size-sm) + var(--tasty-space-sm))" }}>{labelEl}</div>
          </div>
        </Tooltip>
      </Widget>
    );
  }
  return (
    <Widget axis="horizontal" length={length}>
      <Tooltip {...tip}>
        <div {...common} style={{ flex: "0 1 auto", display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", minWidth: 0, padding: "0 var(--tasty-space-sm)" }}>
          {glyph}
          {/* the name takes what it needs first; the label gets only the room left, so it gives way first */}
          <span style={{ display: "flex", minWidth: 0, flexGrow: 0, flexShrink: 1, flexBasis: "auto" }}>{nameEl}</span>
          <span style={{ display: "flex", minWidth: 0, flexGrow: 1, flexShrink: 1, flexBasis: 0 }}>{labelEl}</span>
        </div>
      </Tooltip>
    </Widget>
  );
}

// Toolbar: a small bar of its own, its items laid the bar's way. Two kinds of item:
//   action   — a press runs it (Plugins, Accounts, Settings, a plugin's action).
//   dropdown — a press opens a menu (Tools, a plugin's menu). A chevronDown after the label marks it. It stays in its
//              open look (the press wash) while its menu is open.
// Both draw the ghost button: icon and label, in a sidebar full width with the label at the start, in a top or bottom
// bar as wide as icon and label. A count (Plugins' need-attention number) is a danger Badge at the item's end, before a
// dropdown's chevron. An item with icon set and no label shown (iconOnly: Collapse) is the small icon button with its
// label as the tooltip and the accessible name. An item the app does not know (an id in the settings that is not an
// app item, written by hand) is shown, not run: the unknownItem glyph as that icon button, the id as its tooltip and
// name, and a press does nothing; down a sidebar it stands at the start, where the other items do. force: "hover",
// "press" or "open" draws that state in a fixed frame.
const FORCE = { hover: "hover", press: "hover press", open: "hover press" };
// The open look is the press look, drawn by the kit (not by a forced state), so an item whose menu is open in the app
// draws what a fixed frame's force "open" draws: the press wash and the hover ink.
// The selector carries .tasty-btn twice over (0,2,1 and 0,3,1), so it outranks the button's own :hover::after (0,2,1) and
// a pointer over an open item keeps the press wash.
const OPEN_CSS = ".tasty-btn.tasty-bay-open::after,.tasty-btn.tasty-bay-open:hover::after{background:var(--tasty-overlay-active)}.tasty-btn--ghost.tasty-bay-open{color:var(--tasty-button-ghost-fg-hover)}";
// Labels give way first: the label (the button's own text box) shrinks and ends in an ellipsis; the icon, the count and
// the chevron (marked data-keep) keep their size.
// No ">" in the rule: a server render escapes it inside <style>, and the page would not match on hydration.
const ITEM_CSS = ".tasty-bay-item span:not([data-keep]):not([data-keep] *){min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}";
function ToolbarItem({ axis = "vertical", kind = "action", icon, label, count = 0, iconOnly = false, force, onClick, open = false, unknown = false }) {
  const tipSide = useTipSide(axis);
  const forced = force ? { "data-force": FORCE[force] } : null;
  // The bars take no keyboard focus in the app (pointer only): the item is out of the Tab order.
  if (iconOnly) {
    return (
      <span style={{ display: "flex", flex: "none", justifyContent: axis === "vertical" && !unknown ? "flex-end" : "flex-start", padding: axis === "vertical" ? "0 var(--tasty-space-xs)" : 0 }}>
        <Tooltip placement={tipSide} content={label}>
          <IconButton size="sm" aria-label={label} tabIndex={-1} onClick={unknown ? undefined : onClick} data-toolbar-unknown={unknown ? "" : undefined} {...forced}><Icon name={icon} /></IconButton>
        </Tooltip>
      </span>
    );
  }
  const vertical = axis === "vertical";
  const tail = (count > 0 || kind === "dropdown") ? (
    <span data-keep="" style={{ display: "inline-flex", flex: "none", alignItems: "center", gap: "var(--tasty-space-xs)", marginLeft: vertical ? "auto" : 0 }}>
      {count > 0 && <Badge variant="danger">{count}</Badge>}
      {kind === "dropdown" && <Icon name="chevronDown" size="var(--tasty-toolbar-dropdown-glyph-size)" />}
    </span>
  ) : null;
  const isOpen = open || force === "open";
  return (
    <>
      <style>{ITEM_CSS + (isOpen ? OPEN_CSS : "")}</style>
      <Button variant="ghost" size="sm" block={vertical} leadingIcon={<span data-keep="" style={{ display: "inline-flex", flex: "none" }}><Icon name={icon} /></span>} trailingIcon={tail}
        aria-haspopup={kind === "dropdown" ? "menu" : undefined} aria-expanded={kind === "dropdown" ? isOpen : undefined} tabIndex={-1}
        className={isOpen ? "tasty-bay-item tasty-bay-open" : "tasty-bay-item"} onClick={onClick} {...forced}
        style={{ justifyContent: "flex-start", flex: "0 1 auto", minWidth: 0, maxWidth: "100%", whiteSpace: "nowrap" }}>{label}</Button>
    </>
  );
}

function Toolbar({ axis = "vertical", length, items = [] }) {
  const vertical = axis === "vertical";
  return (
    <Widget axis={axis} length={length}>
      <div style={{ display: "flex", flexDirection: vertical ? "column" : "row", alignItems: vertical ? "stretch" : "center", flex: "0 1 auto", minWidth: 0, minHeight: 0,
        gap: vertical ? "var(--tasty-toolbar-item-gap)" : "var(--tasty-toolbar-item-gap-inline)", padding: vertical ? "var(--tasty-space-sm)" : "0 var(--tasty-space-xs)" }}>
        {items.map((it, i) => <ToolbarItem key={it.id || i} axis={axis} {...it} />)}
      </div>
    </Widget>
  );
}

// The default toolbar's items, as the sidebar's footer has them.
const DEFAULT_TOOLBAR = [
  { id: "tools", kind: "dropdown", icon: "tools", label: "Tools" },
  { id: "plugins", kind: "action", icon: "plug", label: "Plugins" },
  { id: "accounts", kind: "action", icon: "user", label: "Accounts" },
  { id: "settings", kind: "action", icon: "settings", label: "Settings" },
];
// The Collapse item: an icon item whose glyph points to the edge the bar goes to.
const COLLAPSE_GLYPH = { left: "chevronsLeft", right: "chevronsRight", top: "chevronUp", bottom: "chevronDown" };
const collapseItem = (side) => ({ id: "collapse", kind: "action", icon: COLLAPSE_GLYPH[side], label: "Collapse", iconOnly: true });

// Where a dropdown item's menu opens (the kit's ToolsMenu placement, by bar):
//   left sidebar   — above the item, left-aligned with it (the menu's bottom on the item's top), as today.
//   right sidebar  — above the item, right-aligned with it.
//   top bar        — below the item (the menu's top on the item's bottom), left-aligned with it.
//   bottom bar     — above the item, left-aligned with it.
// Then it is kept inside the room it may take, each axis on its own. New: placeToolsMenu only clamps; a sidebar item
// near the top now opens below it, and a top or bottom bar item too near the window's right end is moved left until
// the menu fits.
function placeDropdown(side, anchor, size, room) {
  const h = Math.min(size.h, room.bottom - room.top);
  const want = side === "top" ? anchor.bottom : anchor.top - h;
  const below = side !== "top" && want < room.top ? anchor.bottom : want;
  const w = Math.min(size.w, room.right - room.left);
  const x = side === "right" ? anchor.right - w : anchor.left;
  return keepInRoom({ top: below, left: x }, size, room);
}

// Where the notifications popup opens from the summary a bar holds (2026-12-10). It is a dialog, not a menu, so it keeps
// the gap the left sidebar's popup has always kept from the summary, space-xs at the UI scale (gap, in screen px), on the
// side toward the work area:
//   left sidebar   — on the summary's right, its bottom on the summary's bottom (as today).
//   right sidebar  — on the summary's left, its bottom on the summary's bottom.
//   top bar        — below the summary (its top gap below the summary's bottom), left-aligned with the summary.
//   bottom bar     — above the summary (its bottom gap above the summary's top), left-aligned with the summary. It lies
//                    over the status bar and the work area, as every popup lies over what is under it.
// Along the bar it takes the summary's start, as a dropdown takes its item's. Then keepInRoom, so a summary near the
// window's right end gives a popup moved left until it fits. The keys (toggle_notifications) and the palette open it at
// the same spot while a bar shows the summary. While none does (the widget not placed, its bar off or collapsed) they
// still open it and bring out no bar or widget: with no anchor this function places it from bed ({ work, status }, the
// rects of the work area and the status bar), space-xs inside the work area's left end with its bottom space-xs above
// the status bar's top, then keepInRoom.
function placeNotifications(side, anchor, size, room, gap = 4, bed = null) {
  const h = Math.min(size.h, room.bottom - room.top);
  const w = Math.min(size.w, room.right - room.left);
  const at = !anchor ? { left: bed.work.left + gap, top: bed.status.top - gap - h }
    : side === "left" ? { left: anchor.right + gap, top: anchor.bottom - h }
    : side === "right" ? { left: anchor.left - gap - w, top: anchor.bottom - h }
    : side === "top" ? { left: anchor.left, top: anchor.bottom + gap }
    : { left: anchor.left, top: anchor.top - gap - h };
  return keepInRoom(at, size, room);
}

// The second step of every popup a bar opens (a dropdown's menu, the notifications popup): after it is placed toward
// the work area, it is kept inside the room (the window below the title bar), each axis on its own, at its own size.
// So a popup wider than the work area (a narrow window, a wide sidebar, a large UI scale) lies over the bar it opened
// from. Only a popup larger than the room takes the room's size on that axis. size is the popup's size on screen
// (inside the UI zoom it is drawn at).
function keepInRoom(at, size, room) {
  const h = Math.min(size.h, room.bottom - room.top);
  const w = Math.min(size.w, room.right - room.left);
  const top = Math.max(room.top, Math.min(at.top, room.bottom - h));
  const left = Math.max(room.left, Math.min(at.left, room.right - w));
  return { top, left, width: w, maxHeight: h };
}

export { Bar, BarSplit, Widget, LogoWidget, NotificationsWidget, WorkspacesWidget, Toolbar, ToolbarItem, DEFAULT_TOOLBAR, COLLAPSE_GLYPH, collapseItem, placeDropdown, placeNotifications, keepInRoom, PluginWidget, pluginStoppedLabel };
