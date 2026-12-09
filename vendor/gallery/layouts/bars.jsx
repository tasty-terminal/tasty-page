import React from "react";
import { CountRow } from "./running-count.jsx";
import { NotificationsPopup } from "../../ui_kits/terminal/overlays/notifications.jsx";
import { NotificationSummary, notificationSummaryLabel } from "../../ui_kits/terminal/notification_summary.jsx";
import { Icon, IconButton, Tooltip } from "../../components/index.js";
import { Section, Spec, Stage, Meta, Note, Do, Dont, Views, View } from "../parts/specimen.jsx";
import { Button } from "../../components/index.js";
import { Sidebar, WorkspaceRow } from "../../ui_kits/terminal/chrome.jsx";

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
  const bar = <Sidebar side={side} width={width} workspaces={WORKSPACES} activeWs="prod" onWs={noop} onToggle={noop} onTools={noop} onPlugins={noop} onSettings={noop} />;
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

// A tooltip from a right sidebar's item, drawn open: the sidebar's edge on the right of the frame, the work area on its
// left, and the tooltip opening toward the work area (to its left; placement left).
function RightTip({ label, content, children }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
      <span style={cap}>{label}</span>
      <div style={{ display: "flex", width: 212 + 200, height: "var(--tasty-size-64)", boxSizing: "content-box", border: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
        <WorkBed />
        <div style={{ width: "var(--tasty-sidebar-width-medium)", flex: "none", display: "flex", alignItems: "center", justifyContent: "flex-end", padding: "0 var(--tasty-space-xs)", boxSizing: "border-box",
          background: "var(--tasty-bg-sidebar)", borderLeft: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
          <Tooltip open placement="left" content={content}>{children}</Tooltip>
        </div>
      </div>
    </div>
  );
}

function SidebarWidthSpec() {
  return (
    <Spec id="sidebar-width-steps-and-the-right-edge" title="Sidebar — width steps, the right edge, and the UI scale"
      when={<>A sidebar stands on the <b>left or the right</b> edge and takes one of three <b>width steps</b>, set per sidebar: <b>narrow 176</b>, <b>medium 212</b> (the default), <b>wide 256</b>. The width is apart from the UI scale: the scale zooms what is inside (type, icons, spacing) and the sidebar keeps its step's pixels, so a large scale in a narrow sidebar is a valid pair, and its rows ellipsize the name. On the <b>right</b> edge the sidebar keeps its contents in the same order and reading direction, draws its 1px separator on its <b>left</b> side, where it meets the work area, and its Collapse glyph points right, to the edge it goes to. What opens from it opens <b>toward the work area</b>: the notifications popup on its left, the Tools menu right-aligned with the button, and a tooltip on the item's left (placement left). A context menu opens at the pointer on either edge.</>}>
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
            <RightTip label="right sidebar · Collapse's tooltip opens toward the work area (to its left)" content="Collapse">
              <IconButton size="sm" aria-label="Collapse"><Icon name="chevronsRight" /></IconButton>
            </RightTip>
            <RightTip label="right sidebar · the notifications summary's tooltip opens to its left" content={notificationSummaryLabel({ error: 2, warning: 1, info: 14 })}>
              <div style={{ width: 196 }}><NotificationSummary counts={{ error: 2, warning: 1, info: 14 }} /></div>
            </RightTip>
          </div>
        </View>
        <View name="scale-by-step" label="every UI scale in every width step: the rows that have least room" wide>
          <div inert="" style={{ pointerEvents: "none", display: "grid", gridTemplateColumns: "repeat(3, max-content)", gap: "var(--tasty-space-lg)", alignItems: "start" }}>
            {SCALES.flatMap(([, scale]) => STEPS.map((step) => <RowColumn key={`${scale}-${step}`} step={step} scale={scale} />))}
          </div>
        </View>
      </Views>
      <Meta
        specs={[["steps", "narrow 176 · medium 212 (default) · wide 256, per sidebar"], ["UI scale", "zooms what is inside; the width stays the step's pixels"], ["root", <>width <code>calc(step / --tasty-ui-scale)</code>, <code>zoom: var(--tasty-ui-scale)</code></>], ["right edge", "separator on the left · same content order · Collapse glyph chevronsRight"], ["popups from a right sidebar", "toward the work area: notifications popup on the left, Tools menu right-aligned with its button, tooltips on the item's left"], ["narrowest pair", "narrow at 1.2: 146.7 of room inside; the narrowest row's fixed parts take 48 and its trailing group (gap 8, move glyph and two 99+ badges 70) 78, measured, leaving the name 20.7 UI px (24.8 on screen), so the name ellipsizes and the count, badges and remote line keep their size"]]}
        tokens={[{ tok: "--tasty-sidebar-width-narrow", use: "176" }, { tok: "--tasty-sidebar-width-medium", use: "212 · default" }, { tok: "--tasty-sidebar-width-wide", use: "256" }]} />
      <Do><b>Do</b> let the name ellipsize when the scale and the step leave little room. The count, the badges and the remote line keep their size, as at every width.</Do>
      <Dont><b>Don't</b> scale the sidebar's width with the UI scale, and don't mirror the contents of a right sidebar: only its separator, its Collapse glyph and the side its popups open on follow the edge.</Dont>
      <Note>The steps keep the default at 212, the width the gallery and the landing draw, with narrow 36 below it and wide 44 above, close to the app's old 150, 180 and 220 spread. Each is on the 4px grid. At the narrowest pair, narrow at UI scale 1.2, the narrowest row leaves its name 20.7 UI px (measured), so the name ellipsizes and the count, the badges and the remote line keep their size. The same rule holds for every pair, so no pair gets a special case.</Note>
    </Spec>
  );
}

export function BarsSection() {
  return (
    <Section id="bars" title="Bars and widgets">
      <SidebarWidthSpec />
    </Section>
  );
}
