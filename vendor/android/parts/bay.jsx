// Android part: the bars around the workspace (P19). A bar stands on one edge: a sidebar on the left or the right, the
// top bar, the bottom bar. It holds widgets in the user's order from its start: the logo, the workspaces (a sidebar
// only) and the Easy controls buttons. Each widget stands in one place. The top and bottom bars take the whole width,
// and the sidebars stand between them.
//
// A bar never covers the workspace and is never covered by the floating keys. Its last cell, always in view, is
// Collapse: the bar goes, the workspace takes its room, and one button at the start of the tab bar at the top left
// brings it back. The logo and the buttons leave the tab bar while a bar that is on holds them.
//
// A Narrow sidebar is one row unit wide, a column of square cells. A Medium or Wide one has the same cells as rows with
// their names. The top and bottom bars are one row of cells, android-bay-height each way, which is the tab bar button's
// whole target, so nothing reaches out of the bar.
//
// Drawn here, not taken from the desktop bars (a reference only). Colors are canon roles on bg-sidebar.
import React from "react";
import { Icon } from "../../components/index.js";
import { arrange } from "./action-bar.jsx";
import { ScrollLane } from "./list-popup.jsx";

const BASE = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/`;
const v = (name) => `var(--tasty-${name})`;
const cut = { minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };

export const BAY_TOKENS = [
  ["android-bay-height", "size-40", "The top and bottom bar's row, and each cell's width in it"],
  ["android-bay-narrow", "size-48", "A Narrow sidebar: one row unit, a column of square cells"],
  ["android-bay-medium", "size-160", "A Medium sidebar"],
  ["android-bay-wide", "size-240", "A Wide sidebar"],
  ["android-bay-workspace-min", "size-160", "The least width the sidebars leave the workspace"],
  ["android-popup-row-height", "size-48", "Each row or cell of a sidebar"],
  ["android-popup-font-size", "font-size-max", "Names, and the letters of a workspace in a Narrow sidebar"],
  ["android-tab-logo-size", "size-20", "The logo"],
  ["selection-edge-width", "", "The edge of the workspace on screen"],
];

// The same sizes as numbers in dp, for the layout the app computes. line: a bar's edge and the split between widgets.
export const BAY = { row: 48, height: 40, line: 1, narrow: 48, medium: 160, wide: 240, min: 160 };
export const EDGES = ["left", "right", "top", "bottom"];
const isSide = (edge) => edge === "left" || edge === "right";
const COLLAPSE = { left: "chevronsLeft", right: "chevronsRight", top: "chevronsUp", bottom: "chevronsDown" };
const OPEN = { left: "chevronsRight", right: "chevronsLeft", top: "chevronsDown", bottom: "chevronsUp" };

// What a size's setup puts on screen. setup: { bars: { left: { on, width, widgets, collapsed }, … }, easy, list, pad }.
// list: the workspace list button in the tab bar.
export const standing = (setup, edge) => Boolean(setup.bars[edge]?.on && !setup.bars[edge].collapsed);
export const collapsedBars = (setup) => EDGES.filter((e) => setup.bars[e]?.on && setup.bars[e].collapsed);
// The bar that is on and holds a widget, or null: then the widget is where it is without bars.
export const barOf = (setup, widget) => EDGES.find((e) => setup.bars[e]?.on && setup.bars[e].widgets.includes(widget)) || null;

// The width each sidebar is drawn at. While the two leave less than the workspace's least width, the wider one is drawn
// Narrow, and the right one first when they are equal. Two Narrow sidebars are the least there is.
export function drawnWidths(setup, screen) {
  const w = Object.fromEntries(["left", "right"].map((e) => [e, standing(setup, e) ? setup.bars[e].width || "narrow" : null]));
  const taken = () => ["left", "right"].reduce((n, e) => n + (w[e] ? BAY[w[e]] + BAY.line : 0), 0);
  while (screen - taken() < BAY.min && (w.left && w.left !== "narrow" || w.right && w.right !== "narrow")) {
    const wider = (w.right ? BAY[w.right] : 0) >= (w.left ? BAY[w.left] : 0) ? "right" : "left";
    w[wider] = "narrow";
  }
  return w;
}

// The letters of a workspace in a Narrow sidebar: the first two of its name, or the first and its number when the name
// ends in one, so Workspace 1 and Workspace 2 differ.
export function initials(name) {
  const number = /(\d{1,2})$/.exec(name);
  return number ? `${[...name][0]}${number[1]}` : [...name].slice(0, 2).join("");
}

// How a sidebar's widgets share its height, in whole rows. With both, the buttons take up to half of what the logo and
// Collapse leave and the list takes the rest. A list with more rows than its room scrolls; in a Narrow sidebar the lane's
// two ends take one row of it. whole: the room does not hold one row of the list, so the bar scrolls as one.
export function shareHeight({ height, widgets, workspaces, buttons, narrow }) {
  const has = (w) => widgets.includes(w);
  const splits = widgets.length;
  const free = height - BAY.row - (has("logo") ? BAY.row : 0) - splits * BAY.line;
  const both = has("workspaces") && has("buttons") && buttons > 0;
  const slots = has("buttons") ? Math.min(buttons, Math.max(1, Math.floor((both ? free / 2 : free) / BAY.row))) : 0;
  const room = Math.floor((free - slots * BAY.row) / BAY.row) - 1;
  const scrolls = has("workspaces") && workspaces > room;
  const rows = scrolls && narrow ? room - 1 : Math.min(room, workspaces);
  return { slots, rows, scrolls, whole: has("workspaces") && rows < 1 };
}

const Press = ({ on }) => (on ? <span aria-hidden="true" style={{ position: "absolute", inset: 0, background: v("overlay-active") }} /> : null);
const Chevron = () => <span aria-hidden="true" style={{ flex: "none", display: "inline-flex" }}><Icon name="chevronDown" size={v("icon-size-xs")} /></span>;
const Logo = () => <img src={`${BASE}tasty-icon.png`} alt="" width={64} height={64} style={{ flex: "none", display: "block", width: v("android-tab-logo-size"), height: v("android-tab-logo-size") }} />;

// One cell. glyph: what stands for it. name: its words, drawn beside the glyph in a Medium or Wide sidebar and read
// aloud everywhere. say: what is read aloud when the drawn words are shorter. end: what follows the glyph, or ends the row. across: a cell of the top or bottom bar.
function Cell({ glyph, name, say = name, end, across, narrow, pressed, disabled, ink = "text-primary" }) {
  const square = across || narrow;
  return (
    <span role="button" aria-label={say} aria-disabled={disabled || undefined} {...(disabled ? { "data-ink-grade": "none", "data-ink-why": "disabled" } : null)}
      style={{ position: "relative", flex: "none", boxSizing: "border-box", width: across ? v("android-bay-height") : "100%", height: v(across ? "android-bay-height" : "android-popup-row-height"), display: "flex", alignItems: "center",
        justifyContent: square ? "center" : "flex-start", gap: square ? 0 : v("space-md"), padding: square ? 0 : `0 ${v("space-md")}`, fontSize: v("android-popup-font-size"), color: disabled ? v("text-disabled") : v(square ? "icon-button-fg" : ink) }}>
      <Press on={pressed && !disabled} />
      <span style={{ flex: "none", display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: square ? undefined : v("android-tab-logo-size"), color: disabled ? v("text-disabled") : v("icon-button-fg") }}>{glyph}</span>
      {!square && <span style={{ ...cut, flex: 1 }}>{name}</span>}
      {end}
    </span>
  );
}

const glyphOf = (b) => b.iconNode || <Icon name={b.icon} size={v("icon-size-md")} />;

// The Easy controls buttons in a bar, with the tab bar's rule when there are more than slots: … first, then the last ones.
function Buttons({ buttons, slots, across, narrow, pressed, moreLabel }) {
  const { more, shown } = arrange(buttons, slots);
  const first = buttons.length - shown.length;
  const cell = { across, narrow };
  return (
    <>
      {more.length > 0 && <Cell {...cell} glyph={<Icon name="more" size={v("icon-size-md")} />} name={moreLabel} pressed={pressed === "more"} />}
      {shown.map((b, i) => <Cell key={i} {...cell} glyph={glyphOf(b)} name={b.name} end={b.menu ? <Chevron /> : null} disabled={b.disabled} pressed={pressed === first + i} />)}
    </>
  );
}

// A workspace: its name, or its letters in a Narrow sidebar. current: the one on screen, on surface-active with the
// selection edge at the start.
function WorkspaceRow({ name, current, narrow, pressed }) {
  const ink = current ? (pressed ? "text-on-active-hover" : "text-on-active") : "text-primary";
  return (
    <div role="listitem" aria-label={name} aria-current={current || undefined}
      style={{ position: "relative", flex: "none", boxSizing: "border-box", height: v("android-popup-row-height"), display: "flex", alignItems: "center", justifyContent: narrow ? "center" : "flex-start", padding: narrow ? 0 : `0 ${v("space-md")}`,
        background: current ? v("surface-active") : "transparent", color: v(ink), fontSize: v("android-popup-font-size"), fontWeight: current ? v("font-weight-semibold") : undefined }}>
      <Press on={pressed} />
      {current && <span aria-hidden="true" style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: v("selection-edge-width"), background: v("accent-primary-on-active") }} />}
      <span style={{ ...cut, position: "relative" }}>{narrow ? initials(name) : name}</span>
    </div>
  );
}

// One end of the lane in a Narrow sidebar, over or under the list: the chevron alone, lit when rows lie that way.
function NarrowEnd({ dir, lit }) {
  return (
    <span aria-hidden="true" {...(lit ? null : { "data-ink-grade": "none", "data-ink-why": "disabled" })}
      style={{ flex: "none", height: v("android-popup-lane-width"), display: "flex", alignItems: "center", justifyContent: "center", background: v("surface-raised"), color: lit ? v("text-secondary") : v("text-disabled") }}>
      <Icon name={dir === "up" ? "chevronUp" : "chevronDown"} size={v("android-popup-lane-glyph")} />
    </span>
  );
}

// The list, then New workspace, which stays while the rows scroll. from: the first row in view of a list that scrolls.
function Workspaces({ names, current, rows, scrolls, from = 0, narrow, pressed, newLabel, newSay, label }) {
  const at = Math.min(from, Math.max(0, names.length - rows));
  const list = (
    <div role="list" aria-label={label} style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
      {names.slice(at, at + rows).map((n, i) => <WorkspaceRow key={n} name={n} current={at + i === current} narrow={narrow} pressed={pressed === `ws-${at + i}`} />)}
    </div>
  );
  const above = at > 0;
  const below = at + rows < names.length;
  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
      {scrolls && narrow && <NarrowEnd dir="up" lit={above} />}
      {scrolls && !narrow
        ? <div style={{ flex: "none", display: "flex" }}>{list}<ScrollLane above={above} below={below} share={rows / names.length} at={at / (names.length - rows)} /></div>
        : <div style={{ flex: "none", display: "flex" }}>{list}</div>}
      {scrolls && narrow && <NarrowEnd dir="down" lit={below} />}
      <Cell narrow={narrow} glyph={<Icon name="plus" size={v("icon-size-md")} />} name={newLabel} say={newSay} pressed={pressed === "new"} ink="text-secondary" />
    </div>
  );
}

const Split = ({ across }) => <span aria-hidden="true" style={{ flex: "none", background: v("separator"), ...(across ? { width: v("border-width"), margin: `${v("space-sm")} 0` } : { height: v("border-width") }) }} />;
const LINE = { left: "borderRight", right: "borderLeft", top: "borderBottom", bottom: "borderTop" };

// A bar. edge: where it stands. width: a sidebar's drawn width, "narrow", "medium" or "wide". length: its height (a
// sidebar) or width (the top and bottom bar) in dp. widgets: in order. workspaces: names; current: the one on screen.
// buttons: the Easy controls buttons, or none while they are hidden. pressed: "logo", "new", "ws-<i>", "more", a button's
// index or "collapse". from: the first workspace in view. words: { logo, workspaces, add, addSay, more, collapse }.
export function Bay({ edge, width = "narrow", length, widgets, workspaces = [], current = 0, buttons = [], pressed, from, words }) {
  const across = !isSide(edge);
  const narrow = width === "narrow";
  const list = widgets.filter((w) => w !== "buttons" || buttons.length > 0);
  const share = across
    ? { slots: Math.floor((length - BAY.height * (1 + (list.includes("logo") ? 1 : 0)) - list.length * BAY.line) / BAY.height) }
    : shareHeight({ height: length, widgets: list, workspaces: workspaces.length, buttons: buttons.length, narrow });
  const draw = {
    logo: () => <Cell across={across} narrow={narrow} glyph={<Logo />} name={words.logo} pressed={pressed === "logo"} />,
    workspaces: () => <Workspaces names={workspaces} current={current} rows={share.rows} scrolls={share.scrolls} from={from} narrow={narrow} pressed={pressed} newLabel={words.add} newSay={words.addSay} label={words.workspaces} />,
    buttons: () => <Buttons buttons={buttons} slots={share.slots} across={across} narrow={narrow} pressed={pressed} moreLabel={words.more} />,
  };
  // Too short for one row of the list: every part becomes a cell of one run, which scrolls over Collapse in whole cells.
  const run = share.whole && [
    ...list.flatMap((w) => (w === "logo" ? [draw.logo()]
      : w === "workspaces" ? [...workspaces.map((n, i) => <WorkspaceRow key={n} name={n} current={i === current} narrow={narrow} pressed={pressed === `ws-${i}`} />), <Cell narrow={narrow} glyph={<Icon name="plus" size={v("icon-size-md")} />} name={words.add} say={words.addSay} pressed={pressed === "new"} ink="text-secondary" />]
      : buttons.map((b, i) => <Cell narrow={narrow} glyph={glyphOf(b)} name={b.name} end={b.menu ? <Chevron /> : null} disabled={b.disabled} pressed={pressed === i} />)))];
  const fit = run && Math.max(1, Math.floor((length - BAY.row - BAY.line) / BAY.row) - (narrow ? 1 : 0));
  const start = run && Math.min(from || 0, run.length - fit);
  const cells = run && <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>{run.slice(start, start + fit).map((c, i) => <React.Fragment key={i}>{c}</React.Fragment>)}</div>;
  return (
    <div role="toolbar" aria-label={words[edge]} data-bay={edge}
      style={{ flex: "none", boxSizing: "content-box", display: "flex", flexDirection: across ? "row" : "column", overflow: "hidden", background: v("bg-sidebar"), color: v("text-primary"), fontFamily: v("font-ui"),
        ...(across ? { height: v("android-bay-height") } : { width: v(`android-bay-${width}`) }), [LINE[edge]]: `${v("border-width")} solid ${v("separator")}` }}>
      <div style={{ flex: 1, minWidth: 0, minHeight: 0, display: "flex", flexDirection: across ? "row" : "column" }}>
        {!run && list.map((w, i) => <React.Fragment key={w}>{i > 0 && <Split across={across} />}{draw[w]()}</React.Fragment>)}
        {run && narrow && <><NarrowEnd dir="up" lit={start > 0} />{cells}<NarrowEnd dir="down" lit={start + fit < run.length} /></>}
        {run && !narrow && <div style={{ flex: "none", display: "flex" }}>{cells}<ScrollLane above={start > 0} below={start + fit < run.length} share={fit / run.length} at={start / (run.length - fit)} /></div>}
      </div>
      <Split across={across} />
      <Cell across={across} narrow={narrow} glyph={<Icon name={COLLAPSE[edge]} size={v("icon-size-md")} />} name={words.collapse} pressed={pressed === "collapse"} ink="text-secondary" />
    </div>
  );
}

// The glyph of the button that brings collapsed bars back: the way the one bar comes in, or the bars glyph for several.
export const openGlyph = (edges) => (edges.length === 1 ? OPEN[edges[0]] : "columns");

// The picture of a screen size: the screen in its own proportions, with the bars, the tab bar, the buttons and the pad
// where the setup puts them. A picture, not a control: it holds no words and takes no touch. Its lines are border-control,
// so each part reads on both themes. screen: { width, height } in dp. padSize: the pad's { width, height, x, y } in dp.
// box: the tokens of the box it has to fit in, android-screen-picture or its small one. small: the picture at the start of a layout's row, in a box of one width so that the names line up.
export function ScreenPicture({ small = false, ...rest }) {
  if (!small) return <Picture box="android-screen-picture" {...rest} />;
  return (
    <span aria-hidden="true" style={{ flex: "none", width: v("android-screen-picture-small-width"), height: v("android-screen-picture-small-height"), display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
      <Picture box="android-screen-picture-small" {...rest} />
    </span>
  );
}

function Picture({ box, screen, setup, buttons = 1, pad, label }) {
  // One dp of the screen as a length, from the box's tokens less the picture's own border, so a changed token changes it.
  const room = (side) => `(${v(`${box}-${side}`)} - 2 * ${v("border-width")})`;
  const unit = `min(${room("width")} / ${screen.width}, ${room("height")} / ${screen.height})`;
  const px = (n) => `max(${v("border-width")}, round(${unit} * ${n}, 1px))`;
  const edge = `${v("border-width")} solid ${v("border-control")}`;
  const widths = drawnWidths(setup, screen.width);
  const dot = (key, n = 12) => <span key={key} style={{ flex: "none", width: px(n), height: px(n), background: v("text-secondary"), borderRadius: v("radius-sm") }} />;
  const logo = (key) => <img key={key} src={`${BASE}tasty-icon.png`} alt="" width={64} height={64} style={{ flex: "none", width: px(22), height: px(22) }} />;
  const line = (key, on) => <span key={key} style={{ flex: "none", width: "60%", height: px(8), background: v(on ? "accent-primary" : "text-muted") }} />;
  const marks = (w, across) => (w === "logo" ? [logo("l")] : w === "workspaces" ? [0, 1, 2].map((i) => line(`w${i}`, i === 0)) : setup.easy ? Array.from({ length: Math.min(buttons, across ? 5 : 3) }, (_, i) => dot(`b${i}`)) : []);
  const bar = (e) => {
    if (!standing(setup, e)) return null;
    const across = !isSide(e);
    return (
      <span key={e} style={{ flex: "none", boxSizing: "border-box", display: "flex", flexDirection: across ? "row" : "column", alignItems: "center", gap: px(16), padding: across ? `0 ${px(12)}` : `${px(14)} 0`, overflow: "hidden", background: v("bg-sidebar"),
        ...(across ? { height: px(BAY.height) } : { width: px(BAY[widths[e]]) }), [LINE[e]]: edge }}>{setup.bars[e].widgets.flatMap((w) => marks(w, across))}</span>
    );
  };
  return (
    <span role="img" aria-label={label} style={{ position: "relative", flex: "none", boxSizing: "content-box", width: px(screen.width), height: px(screen.height), display: "flex", flexDirection: "column", overflow: "hidden", border: edge, borderRadius: v("radius"), background: v("surface-terminal-focused-bg") }}>
      {bar("top")}
      <span style={{ flex: 1, minHeight: 0, display: "flex" }}>
        {bar("left")}
        <span style={{ position: "relative", flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
          <span style={{ flex: "none", boxSizing: "border-box", height: px(34), display: "flex", alignItems: "center", justifyContent: "flex-end", gap: px(14), padding: `0 ${px(10)}`, background: v("surface-raised"), borderBottom: edge }}>
            {setup.easy && !barOf(setup, "buttons") && Array.from({ length: Math.min(buttons, 3) }, (_, i) => dot(i))}
            {setup.list && <span style={{ flex: "none", width: px(22), height: px(12), background: v("accent-primary"), borderRadius: v("radius-sm") }} />}
            {!barOf(setup, "logo") && logo("l")}
          </span>
          {setup.pad && pad && <span style={{ position: "absolute", boxSizing: "border-box", width: px(pad.width), height: px(pad.height), right: pad.right ? 0 : undefined, left: pad.right ? undefined : pad.x ? px(pad.x) : 0, top: `calc(${px(34)} + (100% - ${px(34)} - ${px(pad.height)}) * ${pad.y ?? 0.5})`, border: edge, background: v("bg-panel") }} />}
        </span>
        {bar("right")}
      </span>
      {bar("bottom")}
    </span>
  );
}
