import React from "react";
import { CountRow } from "./running-count.jsx";
import { NotificationsPopup } from "../../ui_kits/terminal/overlays/notifications.jsx";
import { NotificationSummary, notificationSummaryLabel } from "../../ui_kits/terminal/notification_summary.jsx";
import { Icon, IconButton, Tooltip } from "../../components/index.js";
import { Section, Spec, Stage, Meta, Note, Do, Dont, Views, View } from "../parts/specimen.jsx";
import { Button } from "../../components/index.js";
import { ToolsMenu } from "../../ui_kits/terminal/overlays/tools_menu.jsx";
import { BarReopenButton } from "../../ui_kits/terminal/bar_reopen.jsx";
import { WorkAreaTabStrip } from "./bar-reopen.jsx";
import { Sidebar, WorkspaceRow, WorkspaceRunningCount, TitleBar } from "../../ui_kits/terminal/chrome.jsx";
import { RemoteWarnMark } from "../../ui_kits/terminal/overlays/remote_row.jsx";
import { Bar, LogoWidget, NotificationsWidget, WorkspacesWidget, Toolbar, ToolbarItem, DEFAULT_TOOLBAR, collapseItem, placeNotifications, PluginWidget, pluginStoppedLabel } from "../../ui_kits/terminal/bay.jsx";
import { mirrorPseudoStates } from "../parts/state-grid.jsx";
import { PaletteFrame, PALETTE_APP_COMMANDS } from "../parts/overlay-frames.jsx";
import { SettingsWindow as Kit_SettingsWindow } from "../../ui_kits/terminal/overlays/settings_window.jsx";
import { START_LENGTH } from "../../ui_kits/terminal/overlays/settings_bars.jsx";
import { bct, barCommandName } from "../../ui_kits/terminal/bar_commands_copy.js";

// Tasty Gallery: Layouts, bars and widgets. A bar stands on one edge of the main window: a sidebar on the left or the
// right, the top bar, the bottom bar. This page sets the sidebar's width steps against the UI scale, the right edge,
// the top and bottom bars, and the widgets a bar holds.

const cap = { fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-micro)", color: "var(--tasty-text-muted)" };
const noop = () => {};
// Captions only: the steps themselves are read from --tasty-sidebar-width-* by the kit.
const STEP_PX = { narrow: 176, medium: 212, wide: 256 };
const STEPS = ["narrow", "medium", "wide"];
const SCALES = [["sm", 0.85], ["md", 1], ["lg", 1.2]];

const WORKSPACES = [
  { id: "prod", name: "agents-prod", status: "running", running: 2, notif: 0 },
  { id: "infra", name: "infra", subtitle: "mirror → prod-web", status: "idle", notif: 0, mirror: true, mirrorTarget: "prod-web" },
  { id: "api", name: "api-gateway", description: "deploy to staging on every push to main", status: "agent", running: 1, notif: 2, attached: true },
  { id: "scratch", name: "scratch", status: "idle", notif: 0 },
];
// The rows a narrow sidebar at a large scale has least room for: the running count's narrowest row (a long name, a
// count, both attention badges at 99+ and the move glyph), a long name with a count and a badge, a mirror with its
// remote line and a subtitle, and a description.
const LONG = "very-long-workspace-name-for-the-narrow-sidebar";
const HARD_ROWS = [
  { id: "long", name: "very-long-workspace-name-for-the-narrow-sidebar", status: "running", running: 12, notif: 14 },
  { id: "mirror", name: "data-pipeline", subtitle: "mirror → warehouse-east-1", status: "idle", notif: 3, mirror: true, mirrorTarget: "warehouse-east-1" },
  { id: "desc", name: "api-gateway", description: "deploy to staging on every push to main", status: "agent", running: 1, notif: 0 },
];

// The work area beside a sidebar: the terminal bed. A sidebar's width is its step, so the work area takes the rest.
const WorkBed = () => <div style={{ flex: 1, minWidth: "var(--tasty-size-120)", background: "var(--tasty-surface-terminal-focused-bg)" }} />;

// A main window cut down to a sidebar and the work area. scale sets --tasty-ui-scale for what is inside, as the
// Display setting does.
function Window({ side = "left", width = "medium", scale = "md", height = 360, frameWidth, children, label }) {
  const bar = <Sidebar side={side} width={width} workspaces={WORKSPACES} activeWs="prod" onWs={noop} onToggle={noop} onTools={noop} onPlugins={noop} onAccounts={noop} onSettings={noop} />;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", minWidth: 0 }}>
      {label && <span style={cap}>{label}</span>}
      <div style={{ position: "relative", display: "flex", height, width: frameWidth, boxSizing: "content-box", overflow: "hidden",
        border: "var(--tasty-border-width) solid var(--tasty-border-frame)", "--tasty-ui-scale": `var(--tasty-ui-scale-${scale})` }}>
        {side === "left" && bar}
        <WorkBed />
        {side === "right" && bar}
        {children}
      </div>
    </div>
  );
}

// A sidebar column at a width step and a UI scale, rows only. The zoom scales what is inside and the width is the
// step divided by the scale, so the column keeps the step's pixels, as the kit Sidebar does.
function RowColumn({ step, scale }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
      <span style={cap}>{`${step} ${STEP_PX[step]}px · UI scale ${scale}`}</span>
      <div style={{ width: STEP_PX[step], boxSizing: "content-box", background: "var(--tasty-bg-sidebar)", border: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
        <div style={{ zoom: scale, width: `calc(${STEP_PX[step]}px / ${scale})`, display: "flex", flexDirection: "column" }}>
          <CountRow name={LONG} count={3} ni="99+" done="99+" move />
          {HARD_ROWS.map((ws, i) => <WorkspaceRow key={ws.id} ws={ws} active={i === 0} />)}
        </div>
      </div>
    </div>
  );
}

function Choice({ label, options, value, onChange }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-xs)" }}>
      <span style={cap}>{label}</span>
      {options.map(([key, text]) => (
        <Button key={key} size="sm" variant={value === key ? "primary" : "secondary"} aria-pressed={value === key} onClick={() => onChange(key)}>{text}</Button>
      ))}
    </div>
  );
}

// The demo: pick the edge, the width step and the UI scale. The sidebar keeps its step's pixels at every scale.
function WidthDemo() {
  const [side, setSide] = React.useState("left");
  const [width, setWidth] = React.useState("medium");
  const [scale, setScale] = React.useState("md");
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)", width: "100%" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)" }}>
        <Choice label="edge" value={side} onChange={setSide} options={[["left", "Left"], ["right", "Right"]]} />
        <Choice label="width" value={width} onChange={setWidth} options={STEPS.map((s) => [s, `${s[0].toUpperCase()}${s.slice(1)} ${STEP_PX[s]}`])} />
        <Choice label="UI scale" value={scale} onChange={setScale} options={SCALES.map(([k, v]) => [k, `${v}×`])} />
      </div>
      <Window side={side} width={width} scale={scale} label={`${side} sidebar · ${width} ${STEP_PX[width]}px · UI scale ${SCALES.find(([k]) => k === scale)[1]}`} />
    </div>
  );
}

// The notifications popup that opens from a right sidebar: the kit's popup, cut down to fit the frame. It opens
// toward the work area, so the box that places it stands on the bar's left with the same gap the left sidebar's popup
// keeps on its right. The box gives the place only; the popup draws itself.
function PopupFrame({ style }) {
  return (
    <div style={{ position: "absolute", ...style }}>
      <NotificationsPopup width="var(--tasty-size-240)" height="var(--tasty-size-200)" />
    </div>
  );
}

// A tooltip from a sidebar's item, drawn open. A sidebar item's tooltip opens toward the work area: on a right sidebar
// to the item's left (placement left), on a left sidebar to its right (placement right). align: "end" puts a small item
// at the row's end (Collapse), "stretch" lets a full-width item fill the row. height: the frame's height.
function EdgeTip({ side = "right", label, content, work = 200, align = "end", height = "var(--tasty-size-64)", children }) {
  const bar = (
    <div style={{ width: "var(--tasty-sidebar-width-medium)", flex: "none", display: "flex", alignItems: "center", justifyContent: align === "end" ? "flex-end" : "stretch", padding: align === "end" ? "0 var(--tasty-space-xs)" : 0, boxSizing: "border-box",
      background: "var(--tasty-bg-sidebar)", [side === "right" ? "borderLeft" : "borderRight"]: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
      <Tooltip open placement={side === "right" ? "left" : "right"} content={content}>{children}</Tooltip>
    </div>
  );
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
      <span style={cap}>{label}</span>
      <div style={{ display: "flex", width: 212 + work, height, boxSizing: "content-box", border: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
        {side === "left" && bar}
        <WorkBed />
        {side === "right" && bar}
      </div>
    </div>
  );
}

// A tooltip on a small mark inside a workspace row, drawn open: it opens above the mark (placement top) on either edge,
// and the frame shows it on a right sidebar, at the window's right end, where the tooltip is kept inside the window
// (its end edge on the mark's end edge, align end).
function MarkTip({ label, content, children }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
      <span style={cap}>{label}</span>
      <div style={{ display: "flex", width: 212 + 160, height: "var(--tasty-size-80)", alignItems: "flex-end", boxSizing: "content-box", border: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
        <WorkBed />
        <div style={{ width: "var(--tasty-sidebar-width-medium)", flex: "none", alignSelf: "stretch", display: "flex", alignItems: "flex-end", justifyContent: "flex-end", padding: "var(--tasty-space-sm)", boxSizing: "border-box",
          background: "var(--tasty-bg-sidebar)", borderLeft: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
          <Tooltip open placement="top" align="end" content={content}>{children}</Tooltip>
        </div>
      </div>
    </div>
  );
}

function SidebarWidthSpec() {
  return (
    <Spec id="sidebar-width-steps-and-the-right-edge" title="Sidebar — width steps, the right edge, and the UI scale"
      when={<>A sidebar stands on the <b>left or the right</b> edge and takes one of three <b>width steps</b>, set per sidebar: <b>narrow 176</b>, <b>medium 212</b> (the default), <b>wide 256</b>. The width is apart from the UI scale: the scale zooms what is inside (type, icons, spacing) and the sidebar keeps its step's pixels, so a large scale in a narrow sidebar is a valid pair, and its rows ellipsize the name. On the <b>right</b> edge the sidebar keeps its contents in the same order and reading direction, draws its 1px separator on its <b>left</b> side, where it meets the work area, and its Collapse glyph points right, to the edge it goes to. What opens from it opens <b>toward the work area</b>: the notifications popup on its left, the Tools menu right-aligned with the button, and a tooltip on the item's left (placement left). A context menu opens at the pointer on either edge. The same holds on the <b>left</b> edge, mirrored: a sidebar item's tooltip (Collapse, the notifications summary, a workspace row with the line it gains while it loads) opens on the item's <b>right</b>, toward the work area. A tooltip on a <b>small mark inside a row</b> (the running count, the remote warning mark) explains that mark, so it opens <b>above the mark</b> on either edge. A popup keeps its own size: placed toward the work area, it is then kept inside the window, each axis on its own, as a dropdown is (kit <code>keepInRoom</code>), so where the work area is narrower than the popup it lies over the bar it opened from.</>}>
      <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)" }}>
        <WidthDemo />
      </Stage>
      <Views>
        <View name="width-steps" label="the three steps at UI scale 1, left edge" wide>
          <div inert="" style={{ pointerEvents: "none", display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}>
            {STEPS.map((s) => <Window key={s} width={s} height={300} frameWidth={STEP_PX[s] + 120} label={`${s} · ${STEP_PX[s]}px`} />)}
          </div>
        </View>
        <View name="right-edge" label="the right edge: separator on the left, popups open to the left" wide>
          <div inert="" style={{ pointerEvents: "none", display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}>
            <Window side="right" height={300} frameWidth={212 + 160} label="right sidebar · medium" />
            <Window side="right" height={300} frameWidth={212 + 280} label="right sidebar · the notifications popup opens on its left">
              <PopupFrame style={{ right: "calc(var(--tasty-sidebar-width-medium) + var(--tasty-space-xs))", bottom: "var(--tasty-size-80)" }} />
            </Window>
            <EdgeTip label="right sidebar · Collapse's tooltip opens toward the work area (to its left)" content="Collapse">
              <IconButton size="sm" aria-label="Collapse"><Icon name="chevronsRight" /></IconButton>
            </EdgeTip>
            <EdgeTip work={300} label="right sidebar · the notifications summary's tooltip opens to its left" content={notificationSummaryLabel({ error: 2, warning: 1, info: 14 })}>
              <div style={{ width: 196 }}><NotificationSummary counts={{ error: 2, warning: 1, info: 14 }} edge={false} /></div>
            </EdgeTip>
          </div>
        </View>
        <View name="tooltip-sides" label="tooltips: a sidebar item's opens toward the work area on either edge; a mark inside a row opens above it" wide>
          <div inert="" style={{ pointerEvents: "none", display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}>
            <EdgeTip side="left" label="left sidebar · Collapse's tooltip opens toward the work area (to its right)" content="Collapse">
              <IconButton size="sm" aria-label="Collapse"><Icon name="chevronsLeft" /></IconButton>
            </EdgeTip>
            <EdgeTip side="left" work={300} label="left sidebar · the notifications summary's tooltip opens to its right" content={notificationSummaryLabel({ error: 2, warning: 1, info: 14 })}>
              <div style={{ width: 196, marginLeft: "var(--tasty-space-sm)" }}><NotificationSummary counts={{ error: 2, warning: 1, info: 14 }} edge={false} /></div>
            </EdgeTip>
            <EdgeTip side="left" work={300} align="stretch" height="var(--tasty-size-80)" label="left sidebar · a workspace row's tooltip, with the loading line it gains while the row loads, opens to its right" content={<>build-farm<br />Attaching…</>}>
              <div style={{ width: "calc(var(--tasty-sidebar-width-medium) - var(--tasty-border-width))" }}><WorkspaceRow ws={{ id: "bf", name: "build-farm", status: "idle", notif: 0 }} /></div>
            </EdgeTip>
            <EdgeTip side="right" work={300} align="stretch" height="var(--tasty-size-80)" label="right sidebar · the same row tooltip opens to its left" content={<>build-farm<br />Attaching…</>}>
              <div style={{ width: "calc(var(--tasty-sidebar-width-medium) - var(--tasty-border-width))" }}><WorkspaceRow ws={{ id: "bf", name: "build-farm", status: "idle", notif: 0 }} /></div>
            </EdgeTip>
            <MarkTip label="right sidebar · the running count's tooltip opens above the number, as on the left, kept inside the window" content="Running surfaces: 3">
              <WorkspaceRunningCount count={3} />
            </MarkTip>
            <MarkTip label="right sidebar · the remote warning mark's tooltip opens above the mark, as on the left, kept inside the window" content="Remote not connected">
              <RemoteWarnMark title="Remote not connected" />
            </MarkTip>
          </div>
        </View>
        <View name="popup-in-a-narrow-window" label="a popup wider than the work area: kept inside the window at its own size, over the bar it opened from" wide>
          <div inert="" style={{ pointerEvents: "none", display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}>
            <Window side="right" width="wide" scale="lg" height={400} frameWidth={640} label="640 window · right sidebar wide 256 · UI scale 1.2 · the notifications popup (352 × 1.2 = 422.4) is wider than the work area (384); pulled in from the window's left edge, it lies over the sidebar">
              <div style={{ position: "absolute", left: 0, bottom: "var(--tasty-size-80)", zoom: 1.2 }}>
                <NotificationsPopup width="var(--tasty-notifications-popup-width)" height="var(--tasty-size-240)" />
              </div>
            </Window>
          </div>
        </View>
        <View name="scale-by-step" label="every UI scale in every width step: the rows that have least room" wide>
          <div inert="" style={{ pointerEvents: "none", display: "grid", gridTemplateColumns: "repeat(3, max-content)", gap: "var(--tasty-space-lg)", alignItems: "start" }}>
            {SCALES.flatMap(([, scale]) => STEPS.map((step) => <RowColumn key={`${scale}-${step}`} step={step} scale={scale} />))}
          </div>
        </View>
      </Views>
      <Meta
        specs={[["steps", "narrow 176 · medium 212 (default) · wide 256, per sidebar"], ["UI scale", "zooms what is inside; the width stays the step's pixels"], ["root", <>width <code>calc(step / --tasty-ui-scale)</code>, <code>zoom: var(--tasty-ui-scale)</code></>], ["right edge", "separator on the left · same content order · Collapse glyph chevronsRight"], ["popups from a right sidebar", "toward the work area: notifications popup on the left, Tools menu right-aligned with its button, tooltips on the item's left"], ["tooltips", "a bar item's: toward the work area (left sidebar placement right, right sidebar placement left, top bar below, bottom bar above) · a mark inside a row (running count, remote warning mark): above the mark (placement top) on either edge"], ["popup wider than the work area", "own size, then kept inside the window each axis on its own (keepInRoom), over the bar it opened from; only a popup larger than the window takes the window's size"], ["narrowest pair", "narrow at 1.2: 146.7 of room inside; the narrowest row's fixed parts take 48 and its trailing group (gap 8, move glyph and two 99+ badges 70) 78, measured, leaving the name 20.7 UI px (24.8 on screen), so the name ellipsizes and the count, badges and remote line keep their size"]]}
        tokens={[{ tok: "--tasty-sidebar-width-narrow", use: "176" }, { tok: "--tasty-sidebar-width-medium", use: "212 · default" }, { tok: "--tasty-sidebar-width-wide", use: "256" }]} />
      <Do><b>Do</b> let the name ellipsize when the scale and the step leave little room. The count, the badges and the remote line keep their size, as at every width.</Do>
      <Dont><b>Don't</b> scale the sidebar's width with the UI scale, and don't mirror the contents of a right sidebar: only its separator, its Collapse glyph and the side its popups open on follow the edge.</Dont>
      <Note>The steps keep the default at 212, the width the gallery and the landing draw, with narrow 36 below it and wide 44 above, close to the app's old 150, 180 and 220 spread. Each is on the 4px grid. At the narrowest pair, narrow at UI scale 1.2, the narrowest row leaves its name 20.7 UI px (measured), so the name ellipsizes and the count, the badges and the remote line keep their size. The same rule holds for every pair, so no pair gets a special case.</Note>
    </Spec>
  );
}

// ── The main window with its bars ──
const NOTIFS = { counts: { error: 2, warning: 1, info: 14 }, latest: { level: "error", title: "Build failed: tasty-core", time: "2m" } };
const NO_NOTIFS = { counts: { error: 0, warning: 0, info: 0 }, latest: null };

// The work area: the focused pane's tab strip, the terminal bed and the status bar (which belongs to the work area, so
// a bottom bar comes below it). It is the positioned box a collapsed bar's reopen tab stands in.
// The tab strip is the bar reopen page's (WorkAreaTabStrip), laid out as the pane tab strip spec: the tab run with the +
// last and the empty right slot at the right end, overflowing with a scroll arrow at each end where the work area is
// too narrow.
function WorkArea({ children }) {
  return (
    <div data-work-area="" style={{ gridRow: 2, gridColumn: 2, position: "relative", minWidth: 0, minHeight: 0, display: "flex", flexDirection: "column" }}>
      <WorkAreaTabStrip overflow="auto" tabs={["zsh", "build"]} />
      <div data-terminal-content="" style={{ flex: 1, minHeight: 0, padding: "var(--tasty-space-sm) var(--tasty-space-md)", background: "var(--tasty-surface-terminal-focused-bg)",
        color: "var(--tasty-surface-terminal-focused-fg)", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-term-sm)", lineHeight: "var(--tasty-line-height-ui)", overflow: "hidden" }}>
        <div>~/tasty main</div>
        <div>$ cargo build</div>
      </div>
      <div data-status-bar="" style={{ flex: "none", display: "flex", alignItems: "center", height: "var(--tasty-status-bar-height)", padding: "0 var(--tasty-statusbar-pad-x)", background: "var(--tasty-bg-app)",
        borderTop: "var(--tasty-border-width) solid var(--tasty-separator)", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", whiteSpace: "nowrap", overflow: "hidden" }}>
        <span>main</span><span style={{ marginLeft: "auto" }}>s_01HX</span>
      </div>
      {children}
    </div>
  );
}

// The widgets each bar holds in these frames. The left sidebar is the default one (the kit Sidebar); the others are
// laid from widgets: a sidebar may hold the workspace widget, a top or bottom bar may not.
const BAR_WIDGETS = {
  left: (w) => <Sidebar width={w} workspaces={WORKSPACES} activeWs="prod" onWs={noop} onToggle={noop} onTools={noop} onPlugins={noop} onAccounts={noop} onSettings={noop} notifications={NOTIFS} />,
  right: (w) => (
    <Bar side="right" width={w}>
      <WorkspacesWidget workspaces={WORKSPACES.slice(0, 3)} activeWs="infra" heading="Pinned" />
      <NotificationsWidget counts={NO_NOTIFS.counts} />
      <Toolbar items={[{ id: "tools", kind: "dropdown", icon: "tools", label: "Tools" }, collapseItem("right")]} />
    </Bar>
  ),
  top: () => (
    <Bar side="top">
      <LogoWidget axis="horizontal" />
      <NotificationsWidget axis="horizontal" counts={NOTIFS.counts} />
      <Toolbar axis="horizontal" items={[...DEFAULT_TOOLBAR, collapseItem("top")]} />
    </Bar>
  ),
  bottom: () => (
    <Bar side="bottom">
      <Toolbar axis="horizontal" items={[{ id: "settings", kind: "action", icon: "settings", label: "Settings" }, { id: "plugins", kind: "action", icon: "plug", label: "Plugins", count: 2 }, collapseItem("bottom")]} />
    </Bar>
  ),
};

// corners: who takes each corner, { tl: "top" | "left", tr: "top" | "right", bl: "bottom" | "left", br: "bottom" | "right" }.
// A bar that is not there (off, or collapsed) leaves its corner to the bar it meets, which runs on to the window edge.
const SIDES_OWN = { tl: "left", tr: "right", bl: "left", br: "right" };
function MainWindow({ bars = { left: true }, corners = SIDES_OWN, barWidgets = BAR_WIDGETS, step = "narrow", width = 760, height = 400, titleBar = false, label, tabs = null, children }) {
  const has = (s) => !!bars[s];
  const span = (from, to) => `${from} / ${to}`;
  const place = {
    top: { gridRow: 1, gridColumn: span(corners.tl === "top" || !has("left") ? 1 : 2, corners.tr === "top" || !has("right") ? 4 : 3) },
    bottom: { gridRow: 3, gridColumn: span(corners.bl === "bottom" || !has("left") ? 1 : 2, corners.br === "bottom" || !has("right") ? 4 : 3) },
    left: { gridColumn: 1, gridRow: span(corners.tl === "left" || !has("top") ? 1 : 2, corners.bl === "left" || !has("bottom") ? 4 : 3) },
    right: { gridColumn: 3, gridRow: span(corners.tr === "right" || !has("top") ? 1 : 2, corners.br === "right" || !has("bottom") ? 4 : 3) },
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", minWidth: 0 }}>
      {label && <span style={cap}>{label}</span>}
      <div style={{ position: "relative", display: "flex", flexDirection: "column", width, height, boxSizing: "content-box", overflow: "hidden",
        border: "var(--tasty-border-width) solid var(--tasty-border-frame)", background: "var(--tasty-bg-app)" }}>
        {titleBar && <TitleBar workspace="agents-prod" />}
        <div style={{ flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: "auto minmax(0, 1fr) auto", gridTemplateRows: "auto minmax(0, 1fr) auto" }}>
          {["top", "bottom", "left", "right"].filter(has).map((s) => (
            <div key={s} style={{ ...place[s], display: "flex", minWidth: 0, minHeight: 0, flexDirection: s === "left" || s === "right" ? "row" : "column" }}>
              {barWidgets[s](step)}
            </div>
          ))}
          <WorkArea>{tabs}</WorkArea>
        </div>
        {children}
      </div>
    </div>
  );
}

function Toggle({ label, on, onChange }) {
  return <Button size="sm" variant={on ? "primary" : "secondary"} aria-pressed={on} onClick={() => onChange(!on)}>{label}</Button>;
}

// The demo: turn each bar on or off and give each corner to one of the two bars that meet there.
function WindowDemo() {
  const [bars, setBars] = React.useState({ left: true, right: false, top: false, bottom: false });
  const [corners, setCorners] = React.useState(SIDES_OWN);
  const flip = { tl: ["top", "left"], tr: ["top", "right"], bl: ["bottom", "left"], br: ["bottom", "right"] };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)", width: "100%" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "center" }}>
        <div style={{ display: "flex", gap: "var(--tasty-space-xs)", alignItems: "center" }}>
          <span style={cap}>bars</span>
          {["left", "top", "right", "bottom"].map((s) => <Toggle key={s} label={s} on={bars[s]} onChange={(v) => setBars({ ...bars, [s]: v })} />)}
        </div>
        <div style={{ display: "flex", gap: "var(--tasty-space-xs)", alignItems: "center" }}>
          <span style={cap}>corners</span>
          {Object.keys(flip).map((c) => (
            <Button key={c} size="sm" variant="secondary" onClick={() => setCorners({ ...corners, [c]: corners[c] === flip[c][0] ? flip[c][1] : flip[c][0] })}>{`${c}: ${corners[c]}`}</Button>
          ))}
        </div>
      </div>
      <MainWindow bars={bars} corners={corners} step="medium" width={900} height={460} titleBar label="main window" />
    </div>
  );
}

function MainWindowSpec() {
  return (
    <Spec id="main-window-bars-on-four-edges" title="Main window — a bar on each edge, and who takes the corners"
      when={<>Each edge of the main window can hold a bar: a <b>sidebar</b> on the left or the right, the <b>top bar</b>, the <b>bottom bar</b>. An edge with no bar takes no room. The title bar stays on top of all of them, and the status bar stays at the bottom of the work area, so a bottom bar comes <b>below the status bar</b>. Where two bars meet, <b>one of them takes the corner</b>, chosen per corner in settings, and the other stops at its side; any mix of the four corners is valid. A bar that is collapsed leaves its corner to the bar it meets, which runs on to the window's edge, and gets it back when it opens. The default window is the left sidebar alone, with the logo, the workspaces, the notifications and the toolbar. <b>Every layout is allowed</b>, with no notice: no sidebar, no Workspaces widget, no bar at all. A bar only shows buttons and the like for convenience; placing a widget enables nothing, every key and command works whatever the layout, and none of them brings out a bar that is off or a widget that is not placed.</>}>
      <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)" }}>
        <WindowDemo />
      </Stage>
      <Views>
        <View name="corners" label="the four bars: the sidebars take every corner, the top and bottom bars take every corner, a mix" wide>
          <div inert="" style={{ pointerEvents: "none", display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}>
            <MainWindow width={600} height={360} bars={{ left: true, right: true, top: true, bottom: true }} corners={SIDES_OWN} label="sidebars take the corners" />
            <MainWindow width={600} height={360} bars={{ left: true, right: true, top: true, bottom: true }} corners={{ tl: "top", tr: "top", bl: "bottom", br: "bottom" }} label="top and bottom bars take the corners" />
            <MainWindow width={600} height={360} bars={{ left: true, right: true, top: true, bottom: true }} corners={{ tl: "top", tr: "right", bl: "left", br: "bottom" }} label="mixed: top-left top, top-right right, bottom-left left, bottom-right bottom" />
          </div>
        </View>
        <View name="corner-collapse" label="a bar that holds a corner collapses: the bar it meets runs on to the edge" wide>
          <div inert="" style={{ pointerEvents: "none", display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}>
            <MainWindow width={520} height={320} bars={{ left: true, top: true }} corners={{ ...SIDES_OWN, tl: "top" }} label="top bar takes the top-left corner" />
            <MainWindow width={520} height={320} bars={{ left: true }} corners={{ ...SIDES_OWN, tl: "top" }} label="top bar collapsed: the left sidebar runs to the top, the tab at the top end's right" tabs={<BarReopenButton side="top" />} />
            <MainWindow width={520} height={320} bars={{ top: true }} corners={{ ...SIDES_OWN, tl: "left" }} label="left sidebar takes the corner and collapses: the top bar runs to the left, the tab moves down with the work area's edge" tabs={<BarReopenButton side="left" at="calc(var(--tasty-space-md) - var(--tasty-band-height))" />} />
          </div>
        </View>
        <View name="bottom-bar-under-status-bar" label="the bottom bar comes below the status bar; the title bar stays on top" wide>
          <div inert="" style={{ pointerEvents: "none", display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}>
            <MainWindow width={600} height={320} bars={{ left: true, bottom: true }} titleBar label="left sidebar and bottom bar, with the title bar" />
          </div>
        </View>
        <View name="no-sidebar" label="every layout is allowed, with no notice: no sidebar and no Workspaces widget (the top bar alone) · no bar at all" wide>
          <div inert="" style={{ pointerEvents: "none", display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}>
            <MainWindow width={520} height={320} bars={{ top: true }} label="the top bar alone: no sidebar, no Workspaces widget" />
            <MainWindow width={520} height={320} bars={{}} label="no bar at all: the work area fills the window" />
          </div>
        </View>
      </Views>
      <Meta
        specs={[["edges", "left and right: sidebar · top: top bar · bottom: bottom bar; an edge with no bar takes no room"], ["corners", "per corner, one of the two bars that meet there; any mix"], ["collapsed bar", "leaves its corner; the bar it meets runs on to the edge"], ["title bar", "above every bar, unchanged"], ["status bar", "the work area's bottom row, above a bottom bar, unchanged"], ["default", "left sidebar: logo, workspaces, notifications, toolbar"], ["any layout", "allowed, no notice: no sidebar · no Workspaces widget · no bar · keys and commands work regardless (user decision 2026-12-10)"]]} />
      <Note>The corner rule needs no drawing of its own: a bar that takes a corner simply runs to the window's edge on that end, and the other bar starts at its side, with the same 1px separator a bar always draws toward the work area. A bar is never drawn over another.</Note>
    </Spec>
  );
}

// ── The top and bottom bars ──
function BandAtScale({ scale, side = "top" }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
      <span style={cap}>{`${side} bar · UI scale ${SCALES.find(([k]) => k === scale)[1]} · height ${Math.round(32 * SCALES.find(([k]) => k === scale)[1] * 10) / 10}`}</span>
      <div style={{ width: 920, display: "flex", flexDirection: "column", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", "--tasty-ui-scale": `var(--tasty-ui-scale-${scale})` }}>
        {BAR_WIDGETS[side]()}
      </div>
    </div>
  );
}

function BandSpec() {
  return (
    <Spec id="top-and-bottom-bars-one-row" title="Top bar and bottom bar — one row of widgets"
      when={<>The top and bottom bars hold <b>one row</b>: the logo, the notifications and toolbars, laid left to right in the user's order. The workspace widget cannot go there. Their height is <b>one step</b>, <code>band-height</code> 32 inside the UI zoom: a small icon button with 4 above and below, so the height follows the UI scale (about 27, 32 and 38) and needs no setting of its own. The bar draws its 1px separator on the side that meets the work area (the top bar under it, the bottom bar over it), and splits its widgets with a 1px line that stops 8 short of both ends.</>}>
      <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", flexDirection: "column", alignItems: "flex-start", gap: "var(--tasty-space-lg)" }}>
        <BandAtScale scale="md" side="top" />
        <BandAtScale scale="md" side="bottom" />
      </Stage>
      <Views>
        <View name="band-scales" label="the top bar at the three UI scales" wide>
          <div inert="" style={{ pointerEvents: "none", display: "flex", flexDirection: "column", gap: "var(--tasty-space-lg)" }}>
            {SCALES.map(([k]) => <BandAtScale key={k} scale={k} side="top" />)}
          </div>
        </View>
      </Views>
      <Meta
        specs={[["height", "band-height 32 inside the UI zoom: 27.2 · 32 · 38.4 at 0.85 · 1 · 1.2"], ["ends", "band-pad-x 8"], ["separator", "1px on the side toward the work area"], ["widget split", "1px, band-separator-inset 8 from the top and bottom"], ["may hold", "logo, notifications, toolbars; not the workspace widget"]]}
        tokens={[{ tok: "--tasty-band-height", use: "32, inside the UI zoom" }, { tok: "--tasty-band-pad-x", use: "8" }, { tok: "--tasty-band-separator-inset", use: "8" }]} />
      <Dont><b>Don't</b> add a height setting for the top and bottom bars: their one row is as tall as its tallest control, and the UI scale already sizes it.</Dont>
    </Spec>
  );
}

// ── Widgets ──
function WidgetColumn({ label, children, width = 212 }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
      <span style={cap}>{label}</span>
      <div style={{ width, boxSizing: "content-box", display: "flex", flexDirection: "column", background: "var(--tasty-bg-sidebar)", border: "var(--tasty-border-width) solid var(--tasty-separator)" }}>{children}</div>
    </div>
  );
}
function WidgetRow({ label, children }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
      <span style={cap}>{label}</span>
      <div style={{ height: "var(--tasty-band-height)", display: "flex", alignItems: "stretch", alignSelf: "flex-start", padding: "0 var(--tasty-band-pad-x)", background: "var(--tasty-bg-sidebar)", border: "var(--tasty-border-width) solid var(--tasty-separator)" }}>{children}</div>
    </div>
  );
}

const FORCE_STATES = ["rest", "hover", "press"];
function ItemStates({ axis }) {
  React.useEffect(() => { mirrorPseudoStates(); }, []);
  const kinds = [
    ["action", { kind: "action", icon: "settings", label: "Settings" }],
    ["action with a count", { kind: "action", icon: "plug", label: "Plugins", count: 3 }],
    ["dropdown", { kind: "dropdown", icon: "tools", label: "Tools" }],
    ["icon only (Collapse)", { ...collapseItem(axis === "vertical" ? "left" : "top") }],
  ];
  const states = (kind) => (kind === "dropdown" ? [...FORCE_STATES, "open"] : FORCE_STATES);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)" }}>
      {kinds.map(([name, item]) => (
        <div key={name} style={{ display: "flex", gap: "var(--tasty-space-md)", alignItems: "flex-end", flexWrap: "wrap" }}>
          {states(item.kind).map((st) => (
            axis === "vertical"
              ? <WidgetColumn key={st} width={176} label={`${name} · ${st}`}><div style={{ padding: "var(--tasty-space-sm)", display: "flex", flexDirection: "column" }}><ToolbarItem axis="vertical" {...item} force={st === "rest" || st === "open" ? undefined : st} open={st === "open"} /></div></WidgetColumn>
              : <WidgetRow key={st} label={`${name} · ${st}`}><div style={{ display: "flex", alignItems: "center" }}><ToolbarItem axis="horizontal" {...item} force={st === "rest" || st === "open" ? undefined : st} open={st === "open"} /></div></WidgetRow>
          ))}
        </div>
      ))}
    </div>
  );
}

// Where each bar's dropdown opens. The frames are small windows: a bar on one edge with its toolbar, and the kit's Tools
// menu where placeDropdown puts it. The box around the menu gives its place only, the menu draws itself: the box starts
// at the item's edge the menu opens from, and the menu is placed in it against that edge (bottom for a menu that opens
// above, top for one that opens below; the item's left, or its right for a right sidebar).
const ITEM_FROM_FOOT = "calc(var(--tasty-space-sm) + 2 * var(--tasty-button-height-sm) + var(--tasty-toolbar-item-gap))";
// The item is centred in the row the band leaves inside its 1px separator.
const BAND_ITEM_EDGE = "calc((var(--tasty-band-height) - var(--tasty-border-width) + var(--tasty-button-height-sm)) / 2)";
const BAND_ITEM_LEFT = "calc(var(--tasty-band-pad-x) + var(--tasty-space-xs))";
const MENU_BOX = {
  left: { left: "var(--tasty-space-sm)", right: 0, top: 0, bottom: ITEM_FROM_FOOT },
  right: { right: "var(--tasty-space-sm)", left: 0, top: 0, bottom: ITEM_FROM_FOOT },
  top: { left: BAND_ITEM_LEFT, right: 0, top: BAND_ITEM_EDGE, bottom: 0 },
  bottom: { left: BAND_ITEM_LEFT, right: 0, top: 0, bottom: BAND_ITEM_EDGE },
};
const FAR = 100000;
const MENU_ANCHOR = {
  left: { top: FAR, bottom: FAR, left: 0, right: 0 },
  right: { top: FAR, bottom: FAR, left: FAR, right: FAR },
  top: { top: 0, bottom: 0, left: 0, right: 0 },
  bottom: { top: FAR, bottom: FAR, left: 0, right: 0 },
};
function DropFrame({ side, label }) {
  const vertical = side === "left" || side === "right";
  const box = React.useRef(null);
  // The menu is drawn once the box is in the page, so the room it reads is the box's.
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => { setReady(true); }, []);
  // The box's own size, unrounded: a box that ends half a pixel off the grid keeps the menu on the item's edge.
  const room = () => { const b = box.current && box.current.getBoundingClientRect(); return { top: 0, left: 0, right: b ? b.width : 0, bottom: b ? b.height : 0 }; };
  const toolbar = <Toolbar axis={vertical ? "vertical" : "horizontal"} items={[{ id: "tools", kind: "dropdown", icon: "tools", label: "Tools", force: "open" }, { id: "settings", kind: "action", icon: "settings", label: "Settings" }]} />;
  // Down a sidebar the toolbar is the bar's one widget, set at the foot by the frame: the ground above it is the frame's
  // (bar ground and the bar's edge line), not a widget, so no split stands above the toolbar.
  const bar = vertical ? (
    <div style={{ flex: "none", display: "flex", flexDirection: "column" }}>
      <div aria-hidden style={{ flex: 1, background: "var(--tasty-bg-sidebar)", [side === "left" ? "borderRight" : "borderLeft"]: "var(--tasty-border-width) solid var(--tasty-separator)" }} />
      <Bar side={side} width="narrow" style={{ height: "auto" }}>{toolbar}</Bar>
    </div>
  ) : <Bar side={side} width="narrow">{toolbar}</Bar>;
  return (
    <div data-drop-frame={side} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
      <span style={cap}>{label}</span>
      <div style={{ position: "relative", width: 480, height: 400, display: "flex", flexDirection: vertical ? "row" : "column", boxSizing: "content-box",
        border: "var(--tasty-border-width) solid var(--tasty-border-frame)", background: "var(--tasty-surface-terminal-focused-bg)", overflow: "hidden" }}>
        {(side === "left" || side === "top") && bar}
        <div style={{ flex: 1 }} />
        {(side === "right" || side === "bottom") && bar}
        <div ref={box} style={{ position: "absolute", ...MENU_BOX[side] }}>
          {ready && <ToolsMenu anchor={MENU_ANCHOR[side]} bounds={room} takeFocus={false} onClose={noop} onAction={noop} />}
        </div>
      </div>
    </div>
  );
}

// One sidebar frame for the split rule: a narrow left sidebar, 300 high, holding the widgets given, in that order.
function SplitFrame({ label, height = 300, width = "narrow", children }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", maxWidth: STEP_PX[width] + 2 }}>
      <span style={cap}>{label}</span>
      <div style={{ height, display: "flex", alignSelf: "flex-start", border: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
        <Bar side="left" width={width}>{children}</Bar>
      </div>
    </div>
  );
}

function WidgetsSpec() {
  return (
    <Spec id="bar-widgets-logo-notifications-toolbar" title="Widgets — logo, notifications, toolbar, down a sidebar and across a top or bottom bar"
      when={<>A bar holds <b>widgets</b>, laid along it. The <b>logo</b> is the mark and the wordmark in a row in both bars. The <b>notifications</b> widget is the summary: in a sidebar the two-line block (the latest unread title on line 2), in a top or bottom bar line 1 alone, as wide as its content. The <b>workspaces</b> widget goes in a sidebar only. A <b>toolbar</b> lays its items the bar's way: down a sidebar as full-width rows with the label at the start, across a top or bottom bar as wide as icon and label. Its items are of two kinds: an <b>action</b> runs on a press, a <b>dropdown</b> opens a menu and carries a <b>chevronDown</b> after its label, and keeps the press wash while its menu is open. Both keep the label in both bars, so a toolbar reads the same wherever it is placed. Plugins' need-attention count is the danger Badge at the item's end, as today. <b>Collapse</b> is a toolbar item too, icon-only, with its label as the tooltip. An item the app does not know (an id in the config that names no app item) is the other icon-only item: it draws the <b>unknownItem</b> glyph, its id is the tooltip, and a press does nothing. In the app the bars and widgets take the pointer only and no keyboard focus, so none of these draws a focus ring. Widgets are <b>split by a 1px line</b>. Across a top or bottom bar every two neighbours are split. Down a sidebar every two neighbours are split too, <b>except above the workspace widget</b>: whatever the categories setting it opens with its own head (with categories off the heading and the line under it, with categories on the top border of its first category header), so no line stands before it. No bar draws a line before its first widget or after its last. So the default sidebar, laid from its four widgets, has no line under the logo row and one above the notifications and one above the toolbar, as it always has. The line is only drawn: it takes no pointer and changes nothing.</>}>
      <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}>
        <WidgetColumn label="down a sidebar">
          <LogoWidget />
          <div style={{ height: "var(--tasty-border-width)", background: "var(--tasty-separator)" }} />
          <NotificationsWidget counts={NOTIFS.counts} latest={NOTIFS.latest} />
          <div style={{ height: "var(--tasty-border-width)", background: "var(--tasty-separator)" }} />
          <Toolbar items={[...DEFAULT_TOOLBAR.map((it) => (it.id === "plugins" ? { ...it, count: 2 } : it)), collapseItem("left")]} />
        </WidgetColumn>
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
          <span style={cap}>across a top bar</span>
          <div style={{ width: 860, display: "flex", flexDirection: "column", border: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
            <Bar side="top">
              <LogoWidget axis="horizontal" />
              <NotificationsWidget axis="horizontal" counts={NOTIFS.counts} />
              <Toolbar axis="horizontal" items={[...DEFAULT_TOOLBAR.map((it) => (it.id === "plugins" ? { ...it, count: 2 } : it)), collapseItem("top")]} />
            </Bar>
          </div>
        </div>
      </Stage>
      <Views>
        <View name="default-sidebar-from-widgets" label="the default sidebar (kit Sidebar) and the same four widgets laid in a bar: the same lines, none under the logo row" wide>
          <div inert="" style={{ pointerEvents: "none", display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
              <span style={cap}>default sidebar (kit Sidebar), its head row with Collapse</span>
              <div style={{ height: 480, display: "flex", alignSelf: "flex-start", border: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
                <Sidebar width="medium" workspaces={WORKSPACES.slice(0, 3)} activeWs="prod" onWs={noop} onToggle={noop} onTools={noop} onPlugins={noop} onAccounts={noop} onSettings={noop} notifications={NOTIFS} />
              </div>
            </div>
            <SplitFrame width="medium" height={480} label="a bar of Logo, Workspaces, Notifications, toolbar">
              <LogoWidget />
              <WorkspacesWidget workspaces={WORKSPACES.slice(0, 3)} activeWs="prod" />
              <NotificationsWidget counts={NOTIFS.counts} latest={NOTIFS.latest} />
              <Toolbar items={DEFAULT_TOOLBAR} />
            </SplitFrame>
          </div>
        </View>
        <View name="sidebar-widget-splits" label="the split rule down a sidebar: a line between two neighbours, none above Workspaces, none before the first widget or after the last" wide>
          <div inert="" style={{ pointerEvents: "none", display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}>
            <SplitFrame label="toolbar first, then Logo, then Workspaces: a line above the logo, none above Workspaces">
              <Toolbar items={DEFAULT_TOOLBAR} />
              <LogoWidget />
              <WorkspacesWidget workspaces={WORKSPACES.slice(0, 2)} activeWs="prod" />
            </SplitFrame>
            <SplitFrame label="Workspaces first: its heading at the bar's top, no line above it; a line above the notifications and above the plugin's widget">
              <WorkspacesWidget workspaces={WORKSPACES.slice(0, 2)} activeWs="prod" />
              <NotificationsWidget counts={NOTIFS.counts} />
              <PluginWidget length={48} name={PLUGIN}><PluginContent /></PluginWidget>
            </SplitFrame>
            <SplitFrame label="Notifications first: no line at the bar's top; a line above the toolbar">
              <NotificationsWidget counts={NOTIFS.counts} latest={NOTIFS.latest} />
              <Toolbar items={DEFAULT_TOOLBAR} />
              <Toolbar items={[collapseItem("left")]} />
            </SplitFrame>
            <SplitFrame label="Workspaces last: no line above it, none at the bar's end">
              <LogoWidget />
              <Toolbar items={DEFAULT_TOOLBAR} />
              <WorkspacesWidget workspaces={WORKSPACES.slice(0, 2)} activeWs="prod" />
            </SplitFrame>
            <SplitFrame label="one widget: no line">
              <Toolbar items={DEFAULT_TOOLBAR} />
            </SplitFrame>
            <SplitFrame label="no widget: the bar's ground and its edge line only">{null}</SplitFrame>
          </div>
        </View>
        <View name="notifications-forms" label="notifications: none unread, counts, counts and the latest; down a sidebar and across a bar" wide>
          <div inert="" style={{ pointerEvents: "none", display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}>
            <WidgetColumn label="sidebar · none unread"><NotificationsWidget counts={NO_NOTIFS.counts} /></WidgetColumn>
            <WidgetColumn label="sidebar · counts"><NotificationsWidget counts={NOTIFS.counts} /></WidgetColumn>
            <WidgetColumn label="sidebar · counts and the latest"><NotificationsWidget counts={NOTIFS.counts} latest={NOTIFS.latest} /></WidgetColumn>
            <WidgetRow label="top bar · none unread"><NotificationsWidget axis="horizontal" counts={NO_NOTIFS.counts} /></WidgetRow>
            <WidgetRow label="top bar · counts (the latest is not drawn)"><NotificationsWidget axis="horizontal" counts={NOTIFS.counts} latest={NOTIFS.latest} /></WidgetRow>
            <WidgetRow label="top bar · hover"><NotificationsWidget axis="horizontal" counts={NOTIFS.counts} hover /></WidgetRow>
            <WidgetRow label="top bar · popup open"><NotificationsWidget axis="horizontal" counts={NOTIFS.counts} open /></WidgetRow>
          </div>
        </View>
        <View name="toolbar-items-down" label="toolbar items down a sidebar: action, action with a count, dropdown, icon only; rest, hover, press, open" wide>
          <div inert="" style={{ pointerEvents: "none" }}><ItemStates axis="vertical" /></div>
        </View>
        <View name="toolbar-items-across" label="toolbar items across a top or bottom bar: the same kinds and states" wide>
          <div inert="" style={{ pointerEvents: "none" }}><ItemStates axis="horizontal" /></div>
        </View>
        <View name="toolbar-unknown-item" label="an item the app does not know (an id written by hand in the settings): the unknownItem glyph alone, the id as its tooltip; a press does nothing" wide>
          <div inert="" style={{ pointerEvents: "none", display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
              <span style={cap}>top bar · Tools, git-helper/git (unknown), Settings · the tooltip open</span>
              <UnknownItemTip>
                <div style={{ width: 520, height: "var(--tasty-size-96)", display: "flex", flexDirection: "column", border: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
                  <Bar side="top"><Toolbar axis="horizontal" items={[DEFAULT_TOOLBAR[0], UNKNOWN_ITEM("git-helper/git"), DEFAULT_TOOLBAR[3]]} /></Bar>
                </div>
              </UnknownItemTip>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
              <span style={cap}>left sidebar · the same toolbar down the bar · at rest</span>
              <div style={{ height: "var(--tasty-size-180)", display: "flex", border: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
                <Bar side="left" width="medium"><Toolbar items={[DEFAULT_TOOLBAR[0], UNKNOWN_ITEM("git-helper/git"), DEFAULT_TOOLBAR[3]]} /></Bar>
              </div>
            </div>
          </div>
        </View>
        <View name="dropdown-directions" label="where a dropdown's menu opens, by bar" wide>
          <div inert="" style={{ pointerEvents: "none", display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}>
            <DropFrame side="left" label="left sidebar · above the item, left-aligned (as today)" />
            <DropFrame side="right" label="right sidebar · above the item, right-aligned" />
            <DropFrame side="top" label="top bar · below the item, left-aligned" />
            <DropFrame side="bottom" label="bottom bar · above the item, left-aligned" />
          </div>
        </View>
      </Views>
      <Meta
        specs={[["splits across a bar", "1px separator between every two neighbours, band-separator-inset short of both ends"], ["splits down a sidebar", "1px separator, full width, between every two neighbours except above Workspaces · none before the first widget or after the last · the default sidebar: none under the logo row, one above the notifications, one above the toolbar"], ["logo", "mark 22 and wordmark, one row in every bar"], ["notifications", "sidebar: the two-line block · top or bottom bar: line 1, as wide as its content"], ["workspaces", "sidebars only · categories off: heading, rows, New Workspace, with its own lines under the heading, between rows (inset 32) and under the last row · categories on: the category sections, as today · no split above it either way"], ["toolbar down a sidebar", "full-width ghost rows, label at the start, gap toolbar-item-gap 2"], ["toolbar across a bar", "ghost buttons as wide as icon and label, gap toolbar-item-gap-inline 4"], ["action", "runs on a press"], ["app items", "Tools (dropdown) · Plugins, with its count · Accounts, no count: opens the Accounts window (overlays-windows accountswindow) · Settings · Collapse (icon only) · Toolbar 1 starts with Tools, Plugins, Accounts, Settings"], ["dropdown", "chevronDown 12 after the label (at the row's end down a sidebar); the press wash while open"], ["count", "danger Badge at the item's end, before a dropdown's chevron"], ["Collapse", "icon-only item, label as tooltip and accessible name"], ["unknown item", "an id the app does not know (written by hand): the unknownItem glyph as an icon-only item, the id as its tooltip and accessible name · shown only: a press does nothing · at the start of the row down a sidebar"], ["menu", "left sidebar above, left-aligned · right sidebar above, right-aligned · top bar below · bottom bar above; kept inside the room, a sidebar item near the top opens below"], ["focus", "none in the app: out of the Tab order (tabIndex -1), no ring drawn"]]}
        tokens={[{ tok: "--tasty-toolbar-item-gap", use: "2, down a sidebar" }, { tok: "--tasty-toolbar-item-gap-inline", use: "4, across a bar" }, { tok: "--tasty-toolbar-dropdown-glyph-size", use: "12, the dropdown's chevron" }]} />
      <Do><b>Do</b> keep the label on the app's toolbar items across a top or bottom bar: the bar is as wide as the window, and a label tells Tools from Plugins without a hover. An unknown item has no label of its own and draws its glyph alone.</Do>
      <Dont><b>Don't</b> open a dropdown's menu toward the window's edge: it opens toward the work area, from the item's edge that faces it.</Dont>
    </Spec>
  );
}

// ── The notifications popup from a top or bottom bar ──
// The bars of these frames: the notifications widget moved to the top or the bottom bar (so it left the sidebar), its
// summary drawn open. The left sidebar left with it is laid from widgets: the workspaces and the toolbar.
const NOTIF_BARS = {
  left: (w) => (
    <Bar side="left" width={w}>
      <WorkspacesWidget workspaces={WORKSPACES} activeWs="prod" />
      <Toolbar items={[...DEFAULT_TOOLBAR, collapseItem("left")]} />
    </Bar>
  ),
  top: () => (
    <Bar side="top">
      <LogoWidget axis="horizontal" />
      <NotificationsWidget axis="horizontal" counts={NOTIFS.counts} open />
      <Toolbar axis="horizontal" items={[...DEFAULT_TOOLBAR, collapseItem("top")]} />
    </Bar>
  ),
  // The summary at the bar's end: the popup taken in from the window's right end (keepInRoom).
  topEnd: () => (
    <Bar side="top">
      <LogoWidget axis="horizontal" />
      <Toolbar axis="horizontal" items={[...DEFAULT_TOOLBAR, collapseItem("top")]} />
      <NotificationsWidget axis="horizontal" counts={NOTIFS.counts} open />
    </Bar>
  ),
  bottom: () => (
    <Bar side="bottom">
      <LogoWidget axis="horizontal" />
      <NotificationsWidget axis="horizontal" counts={NOTIFS.counts} open />
      <Toolbar axis="horizontal" items={[...DEFAULT_TOOLBAR, collapseItem("bottom")]} />
    </Bar>
  ),
};
const barsWith = (over) => ({ ...BAR_WIDGETS, ...over });

// The notifications popup laid in a MainWindow frame where the kit puts it. It reads the frame it is drawn in: the
// summary, the work area and the status bar, in the frame's own pixels. The box gives the place only; the popup draws
// itself at its own size (the notifications popup width and height tokens), capped by keepInRoom's width and maxHeight
// when the frame is smaller. mode:
//   top | bottom    from that bar's open summary (kit placeNotifications, then keepInRoom).
//   key             opened from the keys or the palette while no bar shows a summary: placeNotifications with no
//                   anchor, from the work area and the status bar.
function NotifLayer({ mode }) {
  const ref = React.useRef(null);
  const pop = React.useRef(null);
  const [at, setAt] = React.useState(null);
  React.useEffect(() => {
    const box = ref.current && ref.current.parentElement;
    if (!box || !pop.current) return;
    const b = box.getBoundingClientRect();
    const ox = b.left + box.clientLeft, oy = b.top + box.clientTop;
    const rel = (el) => { const r = el.getBoundingClientRect(); return { left: r.left - ox, right: r.right - ox, top: r.top - oy, bottom: r.bottom - oy }; };
    const room = { top: 0, left: 0, right: box.clientWidth, bottom: box.clientHeight };
    const p = pop.current.getBoundingClientRect();
    const size = { w: p.width, h: p.height };
    const gap = parseFloat(getComputedStyle(box).getPropertyValue("--tasty-space-xs")) || 4;
    const q = (sel) => box.querySelector(sel);
    const summary = (side) => q(`[data-bar="${side}"] [data-notification-summary]`);
    if (mode === "top" || mode === "bottom") { setAt(placeNotifications(mode, rel(summary(mode)), size, room, gap)); return; }
    const status = rel(q("[data-status-bar]"));
    const work = rel(q("[data-work-area]"));
    setAt(placeNotifications(null, null, size, room, gap, { work, status }));
  }, [mode]);
  return (
    <div ref={ref} data-notif-layer={mode} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <div ref={pop} style={{ position: "absolute", top: at ? at.top : 0, left: at ? at.left : 0, visibility: at ? "visible" : "hidden" }}>
        <NotificationsPopup style={at ? { maxWidth: at.width, maxHeight: at.maxHeight } : undefined} />
      </div>
    </div>
  );
}

function NotificationsFromBarSpec() {
  const row = { pointerEvents: "none", display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" };
  return (
    <Spec id="notifications-popup-from-a-top-or-bottom-bar" title="Notifications popup — from a top or bottom bar, and from the keys"
      when={<>The notifications popup opens from the summary that holds it, <b>toward the work area</b>, with the <b>space-xs</b> gap the left sidebar's popup keeps from its summary. From the <b>top bar</b> it opens <b>below</b> the summary, its top space-xs under the summary's bottom, <b>left-aligned</b> with the summary. From the <b>bottom bar</b> it opens <b>above</b> the summary, its bottom space-xs over the summary's top, left-aligned with the summary, so it lies over the status bar and the work area. This is the top and bottom bars' dropdown direction (kit <code>placeDropdown</code>) with the summary's gap in place of the menu's 0, because the popup is a dialog, not a menu. A sidebar keeps its spot: beside the summary, bottoms aligned. Then the popup is kept inside the window, each axis on its own (kit <code>keepInRoom</code>): a summary near the window's right end gives a popup moved left until it fits. From the keys (<code>toggle_notifications</code>) or the palette, the popup opens where a press on the summary opens it. While no bar shows a summary (the widget not placed, its bar off or collapsed), <code>toggle_notifications</code> still opens the popup, and no bar or widget is brought out for it: the popup stands space-xs inside the work area's left end, its bottom space-xs above the status bar's top, then is kept inside the window (<code>keepInRoom</code>).</>}>
      <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)" }}>
        <div inert="" style={row}>
          <MainWindow width={640} height={480} bars={{ top: true }} barWidgets={barsWith({ top: NOTIF_BARS.top })} label="top bar · below the summary, left-aligned, space-xs under it">
            <NotifLayer mode="top" />
          </MainWindow>
          <MainWindow width={640} height={480} bars={{ bottom: true }} barWidgets={barsWith({ bottom: NOTIF_BARS.bottom })} label="bottom bar · above the summary, left-aligned, space-xs over it, over the status bar">
            <NotifLayer mode="bottom" />
          </MainWindow>
        </div>
      </Stage>
      <Views>
        <View name="notifications-from-bar-keep-in-room" label="a summary near the window's right end: placed below it, then moved left until the popup fits (keepInRoom)" wide>
          <div inert="" style={row}>
            <MainWindow width={800} height={480} bars={{ top: true }} barWidgets={barsWith({ top: NOTIF_BARS.topEnd })} label="800 window · the summary after the toolbar · the popup moved left, its right edge on the window's">
              <NotifLayer mode="top" />
            </MainWindow>
          </div>
        </View>
        <View name="notifications-from-bar-with-sidebar" label="a top or bottom bar beside a left sidebar: the summary left the sidebar, the popup opens from the bar" wide>
          <div inert="" style={row}>
            <MainWindow width={640} height={480} step="narrow" bars={{ left: true, top: true }} barWidgets={barsWith({ left: NOTIF_BARS.left, top: NOTIF_BARS.top })} label="left sidebar and top bar · from the top bar's summary">
              <NotifLayer mode="top" />
            </MainWindow>
            <MainWindow width={640} height={480} step="narrow" bars={{ left: true, bottom: true }} barWidgets={barsWith({ left: NOTIF_BARS.left, bottom: NOTIF_BARS.bottom })} label="left sidebar and bottom bar · from the bottom bar's summary">
              <NotifLayer mode="bottom" />
            </MainWindow>
          </div>
        </View>
        <View name="notifications-from-bar-over-status" label="the bottom bar's popup lies over the status bar and the work area" wide>
          <div inert="" style={row}>
            <MainWindow width={640} height={480} bars={{ bottom: true }} barWidgets={barsWith({ bottom: NOTIF_BARS.bottom })} label="bottom bar · over the status bar and the work area, space-xs over the summary">
              <NotifLayer mode="bottom" />
            </MainWindow>
          </div>
        </View>
        <View name="notifications-from-keys-no-summary" label="opened from the keys or the palette while no bar shows a summary (here the top bar that holds it is collapsed)" wide>
          <div inert="" style={row}>
            <MainWindow width={640} height={480} step="narrow" bars={{ left: true }} barWidgets={barsWith({ left: NOTIF_BARS.left })} tabs={<BarReopenButton side="top" />}
              label="the top bar stays collapsed · space-xs inside the work area's left end, the bottom space-xs over the status bar">
              <NotifLayer mode="key" />
            </MainWindow>
          </div>
        </View>
      </Views>
      <Meta
        specs={[["left sidebar", "on the summary's right · space-xs · bottoms aligned (as today)"], ["right sidebar", "on the summary's left · space-xs · bottoms aligned"], ["top bar", "below the summary · top = summary bottom + space-xs · left = summary left"], ["bottom bar", "above the summary · bottom = summary top − space-xs · left = summary left · over the status bar and the work area"], ["gap", "space-xs at the UI scale, the sidebar popup's gap (a dropdown's menu keeps 0: it is a menu)"], ["then", "keepInRoom: inside the window below the title bar, each axis on its own, at its own size"], ["summary", "draws its open look while the popup is open"], ["from the keys", "a summary in view: the same spot as a press · no bar shows a summary: opens anyway, no bar or widget brought out · work area's left end + space-xs, bottom = status bar top − space-xs"], ["kit", <><code>placeNotifications(side, anchor, size, room, gap, bed)</code> in <code>ui_kits/terminal/bay.jsx</code></>]]}
        tokens={[{ tok: "--tasty-space-xs", use: "4, summary to popup" }, { tok: "--tasty-notifications-popup-width", use: "352, the popup's own width" }, { tok: "--tasty-notifications-popup-height", use: "400, the popup's own height" }, { tok: "--tasty-shadow-popover", use: "the popup's shadow (anchored, no scrim)" }]} />
      <Dont><b>Don't</b> open the popup toward the window's edge, center it on the summary, or put it on the summary's right in a top or bottom bar: it opens toward the work area from the summary's start, as a dropdown opens from its item.</Dont>
    </Spec>
  );
}

// An item the app does not know, as the Toolbars pane's itemView gives it: the unknownItem glyph, the id as its name.
const UNKNOWN_ITEM = (id) => ({ id, kind: "action", icon: "unknownItem", label: id, iconOnly: true, unknown: true });

// The tooltip of the unknown item, drawn open for a fixed frame. The app draws tooltips on a layer above the bars, so
// the frame draws it outside the bar's scroll box: over the first [data-toolbar-unknown] in the frame, below it.
function UnknownItemTip({ children }) {
  const ref = React.useRef(null);
  const [at, setAt] = React.useState(null);
  React.useLayoutEffect(() => {
    const box = ref.current;
    const b = box && box.querySelector("[data-toolbar-unknown]");
    if (!b) return;
    const r = b.getBoundingClientRect(), o = box.getBoundingClientRect();
    setAt({ left: r.left - o.left, top: r.top - o.top, width: r.width, height: r.height, id: b.getAttribute("aria-label") });
  }, []);
  return (
    <div ref={ref} style={{ position: "relative" }}>
      {children}
      {at && <div style={{ position: "absolute", left: at.left, top: at.top }}><Tooltip open placement="bottom" content={at.id}><span style={{ display: "block", width: at.width, height: at.height }} /></Tooltip></div>}
    </div>
  );
}

// ── The bar toggle commands ──
// toggle_top_bar, toggle_bottom_bar, toggle_left_sidebar and toggle_right_sidebar, one per bar; only toggle_left_sidebar
// has a default key, the one the former toggle_sidebar had (ctrl+shift+b; alt+shift+b in the macOS preset): a row
// in Keybindings › General and a command in the palette. The labels are bar_commands_copy.js; the palette reads the en
// label less its colon.
const BAR_COMMAND_KEYS = ["settings.keybindings.toggle_top_bar_label", "settings.keybindings.toggle_bottom_bar_label", "settings.keybindings.toggle_left_sidebar_label", "settings.keybindings.toggle_right_sidebar_label"];
const BAR_COMMAND_LANGS = ["en", "ko", "ja", "zh-Hans"];
// The palette frame's rows: the app's first ten, then the four bar commands, Toggle left sidebar with its keycap and
// the other three with none. The query "bar" matches these four and no other row. By the app's score (paletteScore,
// the app's match_score) Toggle top bar and then Toggle bottom bar come first, as their bar starts a word; the two
// sidebar commands, whose bar is inside sidebar, follow. No two scores tie, so the order of the commands does not matter.
const PALETTE_WITH_BAR_COMMANDS = [...PALETTE_APP_COMMANDS, ...BAR_COMMAND_KEYS.map((k) => ({ label: barCommandName(k), sc: k === "settings.keybindings.toggle_left_sidebar_label" ? "Ctrl+Shift+B" : "", icon: "command" }))];

// The settings window's Keybindings › General, cut to its top: the four rows, Toggle left sidebar with its default key
// and the other three with one None slot each.
function KeybindingsCrop() {
  return (
    <div style={{ width: "100%", overflow: "hidden", height: "var(--tasty-size-360)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)" }}>
      <div inert="" style={{ pointerEvents: "none", position: "relative", width: "max-content" }}>
        <Kit_SettingsWindow frame="bare" initialL1="Keybindings" initialL2="General" onTheme={noop} uiScale="md" onUiScale={noop} onClose={noop} />
      </div>
    </div>
  );
}

// Both sidebars in one window: the left is the default sidebar, so the right holds no second workspace or
// notifications widget, only a toolbar of app items.
const SIDEBAR_PAIR = barsWith({
  right: (w) => (
    <Bar side="right" width={w}>
      <Toolbar items={[{ id: "plugins", kind: "action", icon: "plug", label: "Plugins" }, { id: "settings", kind: "action", icon: "settings", label: "Settings" }, collapseItem("right")]} />
    </Bar>
  ),
});

function BarCommandsSpec() {
  const row = { pointerEvents: "none", display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" };
  const cell = { padding: "var(--tasty-space-xs) var(--tasty-space-sm)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)", textAlign: "left", fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-secondary)", whiteSpace: "nowrap" };
  return (
    <Spec id="bar-toggle-commands" title="Bar toggle commands — Toggle top bar, Toggle bottom bar, Toggle left sidebar, Toggle right sidebar"
      when={<>Each bar has its own command: <b>Toggle top bar</b> (<code>toggle_top_bar</code>) and <b>Toggle bottom bar</b> (<code>toggle_bottom_bar</code>). Each sidebar has one too: <b>Toggle left sidebar</b> (<code>toggle_left_sidebar</code>) and <b>Toggle right sidebar</b> (<code>toggle_right_sidebar</code>). <b>Toggle left sidebar</b> keeps the default key of the former <code>toggle_sidebar</code>, which it renames: <b>Ctrl+Shift+B</b> (<code>alt+shift+b</code> in the macOS preset, drawn by the platform's keycap rule); the other three have no default key. Each is a row in Settings › Keybindings › <b>General</b>, with its key, or one <b>None</b> slot that records a key, and a command in the palette, with its keycap or none. The label says show or hide only, in the form of the app's other toggle labels. The command <b>collapses</b> an open bar, as its Collapse button does: the bar's reopen tab stays, and the same command or the tab opens it again. It does not change the bar's <code>on</code> setting, and on a bar whose <code>on</code> is false it does nothing. A sidebar is a bar here: each sidebar has its own command, and no command works both sidebars at once.</>}>
      <Stage variant="solo center"><div inert="" style={{ pointerEvents: "none" }}><PaletteFrame value="bar" rows={4} focused commands={PALETTE_WITH_BAR_COMMANDS} /></div></Stage>
      <Views>
        <View name="bar-toggle-keybindings" label="Keybindings › General: the four rows, Toggle left sidebar with Ctrl+Shift+B, the other three with no default key (one None slot each)" wide>
          <KeybindingsCrop />
        </View>
        <View name="bar-toggle-copy" label="the labels in en, ko, ja and zh-Hans" wide>
          <table style={{ borderCollapse: "collapse" }}>
            <thead><tr><th style={cell}>key</th>{BAR_COMMAND_LANGS.map((l) => <th key={l} style={cell}>{l}</th>)}</tr></thead>
            <tbody>{BAR_COMMAND_KEYS.map((k) => (
              <tr key={k}><td style={{ ...cell, fontFamily: "var(--tasty-font-mono)" }}>{k}</td>{BAR_COMMAND_LANGS.map((l) => <td key={l} lang={l} style={cell}>{bct(k, l)}</td>)}</tr>
            ))}</tbody>
          </table>
        </View>
        <View name="bar-toggle-what-it-does" label="what the command does to the top bar" wide>
          <div inert="" style={row}>
            <MainWindow width={520} height={320} bars={{ left: true, top: true }} label="the top bar is on and open" />
            <MainWindow width={520} height={320} bars={{ left: true }} tabs={<BarReopenButton side="top" />} label="the command collapses it, as Collapse does: the reopen tab stays, and the command or the tab opens it again; on is unchanged" />
          </div>
        </View>
        <View name="sidebar-toggle-what-it-does" label="what Toggle left sidebar does, with both sidebars on: the left one only" wide>
          <div inert="" style={row}>
            <MainWindow width={520} height={320} bars={{ left: true, right: true }} barWidgets={SIDEBAR_PAIR} label="both sidebars on and open" />
            <MainWindow width={520} height={320} bars={{ right: true }} barWidgets={SIDEBAR_PAIR} tabs={<BarReopenButton side="left" at="var(--tasty-space-md)" />} label="Toggle left sidebar collapses the left one, as Collapse does: its reopen tab stays, and the command or the tab opens it again; the right one stays; on is unchanged" />
          </div>
        </View>
      </Views>
      <Meta
        specs={[["actions", "toggle_top_bar · toggle_bottom_bar · toggle_left_sidebar · toggle_right_sidebar, one per bar"], ["sidebars", "one command each · none works both at once"], ["default key", "toggle_left_sidebar: ctrl+shift+b (macOS preset alt+shift+b), from the former toggle_sidebar · the other three: none, in every preset"], ["Keybindings", "General · the label · the key, or one None slot"], ["palette", "the en label less its colon · the keycap of its key, or none · the app's order of commands"], ["copy", <><code>settings.keybindings.toggle_top_bar_label</code> · <code>settings.keybindings.toggle_bottom_bar_label</code> · <code>settings.keybindings.toggle_left_sidebar_label</code> · <code>settings.keybindings.toggle_right_sidebar_label</code> (<code>ui_kits/terminal/bar_commands_copy.js</code>)</>], ["zh-Hans terms", "top-bar 顶部栏 · bottom-bar 底部栏 · left-sidebar 左侧边栏 · right-sidebar 右侧边栏 (glossary)"], ["what it does", "collapses an open bar (as Collapse) · the reopen tab stays · the command or the tab opens it again · on unchanged"], ["on = false", "the command does nothing"]]} />
      <Note><b>Copy</b> — {BAR_COMMAND_KEYS.map((k, i) => <React.Fragment key={k}>{i ? "; " : ""}<code>{k.replace("settings.keybindings.", "")}</code>: {BAR_COMMAND_LANGS.map((l, j) => <React.Fragment key={l}>{j ? " · " : ""}{l} “{bct(k, l)}”</React.Fragment>)}</React.Fragment>)}. The bar names are the reopen tab's (Show top bar, Show bottom bar); the sidebar names are the Bars pane's (Left sidebar, Right sidebar).</Note>
    </Spec>
  );
}

// ── When the widgets don't fit, or leave room ──
function FitSpec() {
  const many = [...DEFAULT_TOOLBAR, collapseItem("top")];
  return (
    <Spec id="bar-and-widget-overflow" title="When the widgets don't fit, or leave room"
      when={<>A widget's length is the one the user set, along the bar, inside the UI zoom; it never grows or shrinks to its content. When the widgets add up to <b>more than the bar</b>, the bar scrolls along its length, down a sidebar and across a top or bottom bar, and shows the thin <b>scrollbar</b> every scroll box in the app shows; nothing else marks the cut end. When they add up to <b>less</b>, they stand from the bar's start and the rest is the bar's own ground. Inside a widget, content <b>longer</b> than its length is cut at the widget's end: text ends in an ellipsis first, and a toolbar item past the end is cut. Content <b>shorter</b> than its length stands from the widget's start. The workspace widget keeps scrolling its own rows, as the workspace list does today.</>}>
      <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", flexDirection: "column", alignItems: "flex-start", gap: "var(--tasty-space-lg)" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
          <span style={cap}>top bar, 520 wide, widgets longer than the bar · scrolls across</span>
          <div style={{ width: 520, display: "flex", flexDirection: "column", border: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
            <Bar side="top"><LogoWidget axis="horizontal" /><NotificationsWidget axis="horizontal" counts={NOTIFS.counts} /><Toolbar axis="horizontal" items={many} /></Bar>
          </div>
        </div>
      </Stage>
      <Views>
        <View name="sidebar-scrolls" label="a sidebar whose widgets are longer than it: the bar scrolls down" wide>
          <div inert="" style={{ pointerEvents: "none", display: "flex", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}>
            <div style={{ height: 300, display: "flex", border: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
              <Bar side="left" width="narrow">
                <LogoWidget />
                <WorkspacesWidget length={140} workspaces={WORKSPACES} activeWs="prod" />
                <NotificationsWidget counts={NOTIFS.counts} latest={NOTIFS.latest} />
                <Toolbar items={many.map((it) => (it.id === "collapse" ? collapseItem("left") : it))} />
              </Bar>
            </div>
          </div>
        </View>
        <View name="bar-room-left" label="widgets shorter than the bar: they stand from its start" wide>
          <div inert="" style={{ pointerEvents: "none", display: "flex", gap: "var(--tasty-space-lg)", alignItems: "flex-start", flexWrap: "wrap" }}>
            <div style={{ height: 300, display: "flex", border: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
              <Bar side="left" width="narrow"><LogoWidget /><Toolbar items={[...DEFAULT_TOOLBAR, collapseItem("left")]} /></Bar>
            </div>
            <div style={{ width: 720, display: "flex", flexDirection: "column", border: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
              <Bar side="bottom"><Toolbar axis="horizontal" items={[DEFAULT_TOOLBAR[0], collapseItem("bottom")]} /></Bar>
            </div>
          </div>
        </View>
        <View name="widget-content-fit" label="inside a widget: content longer than its length is cut at its end, content shorter stands from its start" wide>
          <div inert="" style={{ pointerEvents: "none", display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
              <span style={cap}>top bar · notifications at length 120: the label gives way to nothing, the bell and the counts keep their size, and the last count is cut at the widget's end</span>
              <div style={{ width: 520, display: "flex", flexDirection: "column", border: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
                <Bar side="top"><NotificationsWidget axis="horizontal" length={120} counts={NOTIFS.counts} /><Toolbar axis="horizontal" length={160} items={DEFAULT_TOOLBAR} /></Bar>
              </div>
              <span style={cap}>the toolbar beside it at length 160: every label gives way to nothing and no item is cut</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
              <span style={cap}>top bar · toolbar at length 360 (shorter content: it stands from the start)</span>
              <div style={{ width: 520, display: "flex", flexDirection: "column", border: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
                <Bar side="top"><Toolbar axis="horizontal" length={360} items={[DEFAULT_TOOLBAR[0]]} /><LogoWidget axis="horizontal" /></Bar>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
              <span style={cap}>sidebar · toolbar at length 64: the third row, Accounts, is cut at the widget's end and Settings is past it · notifications at length 120: the label ends in …</span>
              <div style={{ height: 300, display: "flex", border: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
                <Bar side="left" width="narrow"><Toolbar length={64} items={DEFAULT_TOOLBAR} /><NotificationsWidget length={120} counts={NOTIFS.counts} latest={NOTIFS.latest} /></Bar>
              </div>
            </div>
          </div>
        </View>
        <View name="toolbar-start-length-across" label="a toolbar's start length across a top or bottom bar: the larger of 376 and its items' length in the app, so every label starts whole" wide>
          <div inert="" style={{ pointerEvents: "none", display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
              <span style={cap}>Toolbar 1 moved to the top bar: the app starts it at the larger of 376 and its items' length measured in the app; in the gallery font that length is 376, so the frame draws it at 376, every label whole</span>
              <div style={{ width: 520, display: "flex", flexDirection: "column", border: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
                <Bar side="top"><Toolbar axis="horizontal" length={START_LENGTH.toolbar.across} items={DEFAULT_TOOLBAR} /></Bar>
              </div>
            </div>
          </div>
        </View>
      </Views>
      <Meta
        specs={[["widget length", "the user's, inside the UI zoom; never follows the content"], ["start length across", "Logo, Notifications and a toolbar start at the larger of their table length (Bars) and their content's length in the app, at UI scale 1, rounded up to 4px; after that the length is the user's"], ["bar too short", "the bar scrolls along its length, thin scrollbar (.tasty-scroll)"], ["bar too long", "widgets stand from the start; the rest is bar ground"], ["content too long", "cut at the widget's end; text ellipsizes first"], ["content too short", "stands from the widget's start"], ["workspaces", "scrolls its own rows"]]} />
      <Note>The scrollbar is the one mark of a cut, as on every other scroll box in the app; a fade or an arrow would be a second vocabulary for the same fact. Lengths sit inside the UI zoom so a widget holds the same content at every scale, and a larger scale takes more of the bar.</Note>
    </Spec>
  );
}

// ── A plugin's widget when its plugin stops ──
// What a running plugin draws is the plugin's own, so the gallery stands in for it with a line of sample content and
// leaves it out of the contrast check (third-party-plugin).
const PLUGIN = "k8s-lens";
const LONG_PLUGIN = "kubernetes-cluster-lens-for-staging";
function PluginContent({ axis = "vertical" }) {
  return (
    <div data-audit-exempt="third-party-plugin" style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", minWidth: 0,
      padding: axis === "vertical" ? "var(--tasty-space-sm) var(--tasty-space-md)" : "0 var(--tasty-space-sm)", fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-secondary)", whiteSpace: "nowrap" }}>
      <span style={{ width: "var(--tasty-status-dot-size)", height: "var(--tasty-status-dot-size)", borderRadius: "var(--tasty-radius-pill)", background: "var(--tasty-accent-success)", flex: "none" }} />
      <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>prod · 12 pods</span>
    </div>
  );
}
// One sidebar column at a width step and UI scale holding the logo, the plugin's widget and the toolbar.
function PluginColumn({ label, step = "medium", scale = 1, length = 64, name = PLUGIN, stopped = true, lang = "en" }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
      <span style={cap}>{label}</span>
      <div style={{ width: STEP_PX[step], boxSizing: "content-box", height: 240, display: "flex", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", "--tasty-ui-scale": String(scale) }}>
        <Bar side="left" width={step} style={{ borderRight: 0 }}>
          <LogoWidget />
          <PluginWidget length={length} name={name} stopped={stopped} lang={lang}><PluginContent /></PluginWidget>
          <Toolbar items={DEFAULT_TOOLBAR} />
        </Bar>
      </div>
    </div>
  );
}
function PluginBand({ label, length = 200, name = PLUGIN, stopped = true, lang = "en" }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
      <span style={cap}>{label}</span>
      <div style={{ width: 760, display: "flex", flexDirection: "column", border: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
        <Bar side="top" style={{ borderBottom: 0 }}>
          <LogoWidget axis="horizontal" />
          <PluginWidget axis="horizontal" length={length} name={name} stopped={stopped} lang={lang}><PluginContent axis="horizontal" /></PluginWidget>
          <Toolbar axis="horizontal" items={DEFAULT_TOOLBAR} />
        </Bar>
      </div>
    </div>
  );
}

function PluginWidgetSpec() {
  const row = { pointerEvents: "none", display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" };
  return (
    <Spec id="plugin-widget-when-its-plugin-stops" title="A plugin's widget — when its plugin stops"
      when={<>A plugin can give a widget, and the user places it on a bar like any other. The plugin draws inside the widget. When the plugin <b>stops</b> (it exits, crashes or stops answering), the widget <b>keeps its place and its length</b>, so nothing else on the bar moves, and Tasty draws the stopped form in it: the <b>warning glyph</b> and the <b>plugin's name</b>, then <b>Runtime error</b>, the words the Plugins window's Needs attention list gives the same plugin. Down a sidebar it is two lines from the widget's top. Across a top or bottom bar it is one line from the widget's start, and when the length runs short the label gives way first, then the name ellipsizes; the glyph keeps its size. A length shorter than the form cuts it at the widget's end, as for every widget. The tooltip holds the name and the label. The widget has no press of its own: the Plugins item in the toolbar counts the plugin in its attention badge and leads to it.</>}>
      <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start" }}>
        <div inert="" style={row}>
          <PluginColumn label="sidebar · plugin running" stopped={false} />
          <PluginColumn label="sidebar · plugin stopped" />
        </div>
        <div inert="" style={{ ...row, flexDirection: "column" }}>
          <PluginBand label="top bar · plugin running" stopped={false} />
          <PluginBand label="top bar · plugin stopped" />
        </div>
      </Stage>
      <Views>
        <View name="plugin-widget-stopped-down" label="down a sidebar: lengths 64, 48 and 24 (the second line cut at the widget's end)" wide>
          <div inert="" style={row}>
            {[64, 48, 24].map((n) => <PluginColumn key={n} label={`medium · length ${n}`} length={n} />)}
          </div>
        </View>
        <View name="plugin-widget-stopped-across" label="across a top bar: lengths 200 (whole), 120 (the name whole, the label down to Run…) and 56 (the label gone, the name at its first letter)" wide>
          <div inert="" style={{ ...row, flexDirection: "column" }}>
            {[200, 120, 56].map((n) => <PluginBand key={n} label={`top bar · length ${n}`} length={n} />)}
          </div>
        </View>
        <View name="plugin-widget-stopped-narrow" label="the narrow step (176) at each UI scale, with a long plugin name" wide>
          <div inert="" style={row}>
            {SCALES.map(([k, v]) => <PluginColumn key={k} label={`narrow 176 · UI scale ${v}`} step="narrow" scale={v} name={LONG_PLUGIN} length={64} />)}
          </div>
        </View>
        <View name="plugin-widget-stopped-languages" label="the label in ko, ja and zh-Hans, down a narrow sidebar and across a bar" wide>
          <div inert="" style={row}>
            {["ko", "ja", "zh-Hans"].map((l) => <PluginColumn key={l} label={`narrow · ${l}`} step="narrow" lang={l} />)}
            {["ko", "ja", "zh-Hans"].map((l) => <PluginBand key={"b" + l} label={`top bar · length 160 · ${l}`} length={160} lang={l} />)}
          </div>
        </View>
        <View name="plugin-widget-stopped-tooltip" label="the tooltip: name and label, toward the work area" wide>
          <div inert="" style={row}>
            <EdgeTip side="left" work={300} align="stretch" height="var(--tasty-size-80)" label="left sidebar · the stopped widget's tooltip opens to its right" content={<>{PLUGIN}<br />{pluginStoppedLabel("en")}</>}>
              <div style={{ flex: 1, minWidth: 0, display: "flex" }}><PluginWidget length={64} name={PLUGIN} stopped /></div>
            </EdgeTip>
          </div>
        </View>
      </Views>
      <Meta
        specs={[["place and length", "kept: the user's length, as when the plugin runs; nothing else on the bar moves"], ["glyph", "alertTriangle · icon-size-sm · accent-warning-raised"], ["name", "the plugin's name · body · text-secondary · one line, ellipsis"], ["label", "Runtime error (plugins.attn_health_label) · caption · accent-warning-raised"], ["down a sidebar", "two lines from the top · padding space-sm space-md · glyph → name space-sm · line gap space-xs · the label under the name"], ["across a bar", "one line from the start · padding 0 space-sm · gap space-sm · the name takes the width it needs and the label only the room left (name grow 0, shrink 1, basis auto; label grow 1, shrink 1, basis 0; both min-width 0), so the label gives way first, then the name ellipsizes"], ["too short", "cut at the widget's end"], ["tooltip", "name and label, two lines · toward the work area"], ["press", "none · the Plugins item's attention badge counts the plugin"], ["focus", "none (bar widgets take the pointer only)"]]}
        tokens={[{ tok: "--tasty-accent-warning-raised", use: "glyph · label", color: "var(--tasty-accent-warning-raised)" }, { tok: "--tasty-text-secondary", use: "name", color: "var(--tasty-text-secondary)" }, { tok: "--tasty-icon-size-sm", use: "glyph" }]} />
      <Note><b>Why warning, and these words.</b> A stopped plugin is a registered plugin that fails, which the Plugins window already calls a runtime error at the warning level. The widget says the same words, so the two places read as one fact. The place is not given away or emptied: the layout is the user's, and the bar keeps it while the plugin is down.</Note>
      <Dont><b>Don't</b> collapse the widget, hand its length to its neighbours, fill it with a tint, or draw the plugin's last picture under the stopped form.</Dont>
    </Spec>
  );
}

export function BarsSection() {
  return (
    <Section id="bars" title="Bars and widgets">
      <SidebarWidthSpec />
      <MainWindowSpec />
      <BandSpec />
      <WidgetsSpec />
      <NotificationsFromBarSpec />
      <BarCommandsSpec />
      <FitSpec />
      <PluginWidgetSpec />
    </Section>
  );
}
