import React from "react";
import { Section, Spec, Stage, Meta, Note, Do, Dont, Views, View } from "../parts/specimen.jsx";
import { mirrorPseudoStates } from "../parts/state-grid.jsx";
import { BarsPane, ToolbarsPane, DEFAULT_BARS, DEFAULT_TOOLBARS, START_LENGTH } from "../../ui_kits/terminal/overlays/settings_bars.jsx";
import { barsCopy as t } from "../../ui_kits/terminal/overlays/settings_bars_copy.js";
import { DraftContext, useDraftStore } from "../../ui_kits/terminal/overlays/settings_draft.jsx";
import { SettingsWindow as Kit_SettingsWindow } from "../../ui_kits/terminal/overlays/settings_window.jsx";

// Tasty Gallery — Overlays · Windows › Settings › Appearance › Bars and Toolbars (2026-12-09, bay layout).
// The stage holds both sections live on one draft, as one settings window holds them. Every view is a picture of one
// state: the section inside a frame is inert, and a menu, a tooltip or a focus ring is drawn open by the kit's props
// or by data-force, so the check reads it without pressing anything.

const noop = () => {};
const ACROSS = START_LENGTH.toolbar.across;
const THEMES = [["Mocha", "mocha"], ["Latte", "latte"]];
const cap = { fontSize: "var(--tasty-font-size-micro)", color: "var(--tasty-text-muted)", maxWidth: "var(--tasty-settings-content-max-width)" };
const row = { display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" };

// Layouts the views show. Widths and lengths are the draft's values; the picture is a schematic.
const bar = (on, widgets = [], width) => ({ on, widgets, ...(width ? { width } : {}) });
const FOUR = {
  bars: {
    left: bar(true, [{ kind: "logo", length: 40 }, { kind: "workspaces", length: "fill" }, { kind: "notifications", length: 60 }], "medium"),
    top: bar(true, [{ kind: "toolbar", n: 1, length: ACROSS }, { kind: "plugin", id: "k8s-lens", name: "k8s-lens", length: 200 }]),
    right: bar(true, [{ kind: "toolbar", n: 2, length: 120 }], "narrow"),
    bottom: bar(true, []),
  },
  corners: { tl: "top", tr: "right", bl: "left", br: "bottom" },
  next: 3,
};
// FOUR with Toolbar 1 (the top bar's first widget) at a given Fixed length.
const withToolbarLength = (n) => ({ ...FOUR, bars: { ...FOUR.bars, top: { ...FOUR.bars.top, widgets: FOUR.bars.top.widgets.map((w, i) => (i === 0 ? { ...w, length: n } : w)) } } });
const OFF_KEPT = { ...FOUR, bars: { ...FOUR.bars, right: { ...FOUR.bars.right, on: false } } };
const WIDTHS = {
  ...DEFAULT_BARS,
  bars: { ...DEFAULT_BARS.bars, left: { ...DEFAULT_BARS.bars.left, width: "narrow" }, right: bar(true, [{ kind: "toolbar", n: 2, length: 120 }], "wide") },
  next: 3,
};
const TWO = {
  ...DEFAULT_BARS,
  bars: { ...DEFAULT_BARS.bars, top: bar(true, [{ kind: "toolbar", n: 2, length: ACROSS }]) },
  corners: { ...DEFAULT_BARS.corners, tl: "top" },
  next: 3,
};
const TWO_ITEMS = { 1: DEFAULT_TOOLBARS[1], 2: ["settings", "collapse"] };
// Toolbar 2 with two ids that are not app items, written in the settings by hand: a plugin id and a long one.
const LONG_ID = "acme-cloud-dashboard-plugin/open-deployments-panel-for-the-current-cluster";
const UNKNOWN_ITEMS = { 1: DEFAULT_TOOLBARS[1], 2: ["tools", "git-helper/git", LONG_ID, "collapse"] };
const EMPTY_SECOND = { 1: DEFAULT_TOOLBARS[1], 2: [] };
// No sidebar and no Workspaces widget anywhere: both sidebars off, the left one emptied; the top bar holds the rest.
const NO_SIDEBAR = {
  bars: {
    left: bar(false, [], "medium"),
    top: bar(true, [{ kind: "logo", length: 100 }, { kind: "notifications", length: 232 }, { kind: "toolbar", n: 1, length: ACROSS }]),
    right: bar(false, [], "narrow"),
    bottom: bar(false, []),
  },
  corners: DEFAULT_BARS.corners,
  next: 2,
};
// No bar at all: every bar off and empty.
const NO_BAR = { ...NO_SIDEBAR, bars: { ...NO_SIDEBAR.bars, top: bar(false, []) } };
const NO_TOOLBAR = { ...DEFAULT_BARS, bars: { ...DEFAULT_BARS.bars, left: { ...DEFAULT_BARS.bars.left, widgets: DEFAULT_BARS.bars.left.widgets.filter((w) => w.kind !== "toolbar") } } };

// One section as the window's content column draws it: panel ground, space-lg inset, the 620 cap. room: space kept
// under the section for a menu drawn open below its button.
function Pane({ theme, label, room, children }) {
  return (
    <div data-theme={theme} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", minWidth: 0, maxWidth: "100%", background: "var(--tasty-bg-app)" }}>
      <span className="g-cap" style={cap}>{label}</span>
      <div inert="" style={{ pointerEvents: "none", width: "var(--tasty-settings-content-max-width)", maxWidth: "100%", boxSizing: "border-box", padding: "var(--tasty-space-lg)", paddingBottom: room ? `calc(var(--tasty-space-lg) + ${room})` : undefined,
        background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)" }}>{children}</div>
    </div>
  );
}
const both = (key, label, make, room) => THEMES.map(([l, th]) => <Pane key={key + th} theme={th} label={`${l} · ${label}`} room={room}>{make()}</Pane>);

// Freezes a state on the controls the selector finds: focus (the control's own :focus-visible ring) or hover, copied
// to [data-force] by mirrorPseudoStates. Nothing here draws a ring.
function Force({ selector, state = "focus", children }) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    mirrorPseudoStates();
    const el = ref.current && ref.current.querySelector(selector);
    if (el) el.setAttribute("data-force", state);
  });
  return <div ref={ref} style={{ display: "contents" }}>{children}</div>;
}

// The real window, cut to its L1 band, its L2 list and the top of the content.
function WindowCrop({ l2, theme, crop = "var(--tasty-size-480)" }) {
  return (
    <div data-theme={theme} style={{ width: "100%", overflow: "hidden", height: crop, border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)" }}>
      <div inert="" style={{ pointerEvents: "none", position: "relative", width: "max-content" }}>
        <Kit_SettingsWindow frame="bare" initialL1="Appearance" initialL2={l2} theme={theme} onTheme={noop} uiScale="md" onUiScale={noop} onClose={noop} />
      </div>
    </div>
  );
}

// Both sections on one draft, as one window holds them: a toolbar added in Bars shows in Toolbars at once.
function LiveSections() {
  const [ctx] = useDraftStore({});
  return (
    <DraftContext.Provider value={ctx}>
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-lg)" }}>
        {[["Bars", <BarsPane key="b" />], ["Toolbars", <ToolbarsPane key="t" />]].map(([name, pane]) => (
          <div key={name} style={{ width: "var(--tasty-settings-content-max-width)", maxWidth: "100%", boxSizing: "border-box", padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)" }}>
            <div className="g-cap" style={{ ...cap, marginBottom: "var(--tasty-space-sm)" }}>Appearance › {name} · live</div>
            {pane}
          </div>
        ))}
      </div>
    </DraftContext.Provider>
  );
}

const MENU_ROOM = "var(--tasty-size-200)";

function BarsSpec() {
  return (
    <Spec id="settings-bars-edit-the-layout" title="Appearance › Bars — edit the bars where they are"
      when={<>Appearance › <b>Bars</b>, after Display, edits the main window's four bars. At the top is a <b>picture of the window</b>: a schematic, not to scale, with each bar drawn where it is and its widgets as chips along it in order. Each <b>edge is one control</b>: a bar where the edge has one, a dashed slot with a plus where it has none. Choosing an edge rings it in the accent and opens <b>its bar below the picture</b>: Use this bar, the <b>width step</b> for a sidebar (Narrow, Medium, Wide), and its <b>widgets</b> as rows with their order and <b>length</b>: a number of px along the bar that the user sets (Fixed), or Fill for Workspaces on a sidebar. A widget never grows or shrinks to its content; a new one starts at its kind's length (table below). Across a top or bottom bar, the app starts Logo, Notifications and a toolbar at the larger of that length and their content's length measured in the app; the kit starts them at the table length (in the gallery font the default toolbar's content length equals it, 376). Where two bars meet, a <b>corner button</b> gives the corner to the other bar; the picture redraws at once. A widget row moves up and down, goes to another bar with <b>Move to</b>, and is removed with its close button; <b>Add widget</b> puts one at the end of the bar. Nothing is dragged: every change is a button or a menu, and every control takes the keyboard. A place a widget <b>cannot go</b> stays in the menu, <b>disabled, with its reason as its tooltip</b>, as the command palette's unavailable row: Workspaces goes on the sidebars only; Logo, Workspaces and Notifications are placed once; a bar that is off takes nothing. Toolbars are added as many times as the user wants and numbered in the order they were added; removing one removes its items too. A bar turned off <b>keeps its widgets</b>, drawn disabled, and gets them back when it is turned on. <b>Every layout is allowed</b>: both sidebars may be off and the Workspaces widget may be removed, down to no bar at all; nothing blocks it and no notice is shown, since a bar only shows buttons for convenience and every key and command works whatever the layout. The section edits the window's draft like every other section: the picture follows each edit, and the main window takes the layout on <b>Save</b>.</>}>
      <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}>
        <LiveSections />
      </Stage>
      <Views>
        <View name="settings-bars-default" wide label="the default layout: the left sidebar alone, chosen · Logo, Workspaces (Fill), Notifications, Toolbar 1">
          <div style={row}>{both("def", "Appearance › Bars · default", () => <BarsPane />)}</div>
        </View>
        <View name="settings-bars-four-edges" wide label="all four bars on, mixed corners (top-left top, top-right right, bottom-left left, bottom-right bottom) · the top bar chosen · a plugin widget at a fixed length">
          <div style={row}>{both("four", "four bars · top bar chosen", () => <BarsPane initial={FOUR} edge="top" />)}</div>
        </View>
        <View name="settings-bars-empty-bar" wide label="a bar on with no widgets: the bottom bar chosen">
          <div style={row}>{both("empty", "bottom bar · on · no widgets", () => <BarsPane initial={FOUR} edge="bottom" />)}</div>
        </View>
        <View name="settings-bars-bar-off" wide label="turning a bar off: the right sidebar off keeps Toolbar 2, drawn disabled · its edge is a dashed slot · an edge with no bar chosen (top, default layout)">
          <div style={row}>
            {both("off", "right sidebar · off · its widget kept, disabled", () => <BarsPane initial={OFF_KEPT} edge="right" />)}
            {both("slot", "default layout · top bar chosen · no bar there", () => <BarsPane edge="top" />)}
          </div>
        </View>
        <View name="settings-bars-no-sidebar" wide label="every layout is allowed, with no notice: both sidebars off and no Workspaces widget anywhere (the top bar chosen) · no bar at all (the left edge chosen)">
          <div style={row}>
            {both("nos", "no sidebar · no Workspaces · top bar chosen", () => <BarsPane initial={NO_SIDEBAR} edge="top" />)}
            {both("nob", "no bar at all · left edge chosen", () => <BarsPane initial={NO_BAR} edge="left" />)}
          </div>
        </View>
        <View name="settings-bars-length-range" wide label="the Fixed length is 1 to 8192 px and the field puts a number inside it, with no mark · 9000 typed: the draft takes 8192, and the field shows 8192 after Enter or leaving it · 0 typed: 1">
          <div style={row}>
            {both("lr", "Toolbar 1 · 9000 typed, still in the field · no edge, no line · the draft holds 8192", () => <BarsPane initial={withToolbarLength(8192)} edge="top" typed={{ row: 0, text: "9000" }} />)}
            {both("lre", "Toolbar 1 · after Enter or leaving the field · 8192", () => <BarsPane initial={withToolbarLength(8192)} edge="top" />)}
            {both("lr0", "Toolbar 1 · 0 typed, after Enter · 1", () => <BarsPane initial={withToolbarLength(1)} edge="top" />)}
          </div>
        </View>
        <View name="settings-bars-widths" wide label="the width steps: left Narrow, right Wide · the Width select under the chosen sidebar">
          <div style={row}>{both("w", "left Narrow · right Wide · right sidebar chosen", () => <BarsPane initial={WIDTHS} edge="right" />)}</div>
        </View>
        <View name="settings-bars-add-widget" wide label="Add widget open on the top bar · Workspaces and the placed ones disabled · the Sidebars only tooltip open">
          <div style={row}>{both("add", "Add widget · top bar · tooltip on Workspaces", () => <BarsPane initial={FOUR} edge="top" addOpen tip="workspaces" />, MENU_ROOM)}</div>
        </View>
        <View name="settings-bars-add-widget-placed" wide label="Add widget open on the left sidebar · Logo placed · the Already placed tooltip open">
          <div style={row}>{both("addp", "Add widget · left sidebar · tooltip on Logo", () => <BarsPane addOpen tip="logo" />, MENU_ROOM)}</div>
        </View>
        <View name="settings-bars-move-to" wide label="Move to open on Workspaces (left sidebar, right sidebar off) · Top bar and Bottom bar disabled (Sidebars only), Right sidebar disabled (This bar is off) · two tooltips">
          <div style={row}>
            {both("mv", "Move to · Workspaces · tooltip on Top bar", () => <BarsPane initial={OFF_KEPT} moveOpen={1} tip="top" />, MENU_ROOM)}
            {both("mvo", "Move to · Workspaces · tooltip on Right sidebar", () => <BarsPane initial={OFF_KEPT} moveOpen={1} tip="right" />, MENU_ROOM)}
          </div>
        </View>
        <View name="settings-bars-corner-tooltip" wide label="a corner button's tooltip: the corner and the bar that has it · the button's name also says which bar it gives the corner to">
          <div style={row}>{both("ct", "top-left corner · tooltip open", () => <BarsPane initial={FOUR} edge="top" cornerTip="tl" />)}</div>
        </View>
        <View name="settings-bars-keyboard" wide label="keyboard: an edge, the chosen edge (a bar and a slot), a corner button and a widget row's Move to with focus · an edge under the pointer">
          <div style={row}>
            {THEMES.map(([l, th]) => <Pane key={"fe" + th} theme={th} label={`${l} · focus on the top edge (a slot)`}><Force selector='[data-bars-edge="top"]'><BarsPane /></Force></Pane>)}
            {THEMES.map(([l, th]) => <Pane key={"fs" + th} theme={th} label={`${l} · focus on the chosen left edge: the ring inside the accent line`}><Force selector='[data-bars-edge="left"]'><BarsPane /></Force></Pane>)}
            {THEMES.map(([l, th]) => <Pane key={"fo" + th} theme={th} label={`${l} · focus on the chosen top edge, a slot: the ring inside the dashed border and the accent line`}><Force selector='[data-bars-edge="top"]'><BarsPane edge="top" /></Force></Pane>)}
            {THEMES.map(([l, th]) => <Pane key={"fc" + th} theme={th} label={`${l} · focus on the top-left corner button`}><Force selector='[data-bars-corner="tl"]'><BarsPane initial={FOUR} edge="top" /></Force></Pane>)}
            {THEMES.map(([l, th]) => <Pane key={"fm" + th} theme={th} label={`${l} · focus on Move to (row 2)`}><Force selector='[data-bars-widget-row]:nth-child(2) [aria-haspopup="menu"]'><BarsPane /></Force></Pane>)}
            {THEMES.map(([l, th]) => <Pane key={"hv" + th} theme={th} label={`${l} · pointer over the left sidebar's edge`}><Force selector='[data-bars-edge="left"]' state="hover"><BarsPane initial={FOUR} edge="top" /></Force></Pane>)}
          </div>
        </View>
        <View name="settings-bars-languages" wide label="ko, ja and zh-Hans · four bars, top bar chosen">
          <div style={row}>
            {[["Mocha", "mocha", "ko"], ["Latte", "latte", "ja"], ["Mocha", "mocha", "zh-Hans"]].map(([l, th, lang]) => <Pane key={lang} theme={th} label={`${l} · ${lang}`}><BarsPane initial={FOUR} edge="top" lang={lang} /></Pane>)}
          </div>
        </View>
        <View name="settings-bars-in-the-window" wide label="where it sits: Appearance › Bars and Toolbars after Display in the L2 list">
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-lg)" }}>
            {THEMES.map(([l, th]) => <div key={th} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}><span className="g-cap" style={cap}>{l} · Appearance › Bars</span><WindowCrop l2="Bars" theme={th} /></div>)}
          </div>
        </View>
        <View name="settings-display-ui-scale-note" wide label="Appearance › Display: the UI scale note, an info note under the heading, says what the scale zooms and that a sidebar keeps its width step">
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-lg)" }}>
            {THEMES.map(([l, th]) => <div key={th} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}><span className="g-cap" style={cap}>{l} · Appearance › Display</span><WindowCrop l2="Display" theme={th} crop="var(--tasty-size-300)" /></div>)}
          </div>
        </View>
      </Views>
      <Meta
        specs={[
          ["place", "Appearance › Bars, after Display · L1 unchanged"],
          ["intro", "settings.bars.hint, one info note (settings-apply-note-*) under the Main window heading, before the picture"],
          ["picture", "full content width × bars-picture-height 240 · bg-app · border-default 1px (partition) · radius · title bar strip bars-picture-titlebar-height · work area surface-terminal-focused-bg"],
          ["bars in the picture", "bg-sidebar · separator toward the work area · sidebar thickness bars-picture-sidebar-narrow / -medium / -wide (88 / 108 / 132) · top and bottom bars-picture-band 28 · corner as the layout gives it"],
          ["slot (no bar)", "bars-picture-off 20 · dashed border-control · plus icon-size-xs text-muted"],
          ["chips", "widgets in order · bars-picture-chip-height 20 · surface-raised · border-default · radius-sm · micro text-secondary-raised · a Fill widget stretches down a sidebar"],
          ["edge control", "one button per edge · hover overlay-hover · chosen: inset selection-edge-width accent-primary ring · focus: the control ring inside the edge's border and the chosen line, with a gap of at least 1px (outline-offset −(border-width + selection-edge-width + focus-ring-offset + focus-ring-width)), on a bar and on a slot · name: the edge, + Off for a slot"],
          ["corner button", "IconButton sm, swap glyph, at the corner where two bars that are on meet · tooltip: the corner and the bar that has it · name adds Give to the other bar · press gives the corner"],
          ["bar", "edge name (body semibold) · Use this bar (Switch) · Width (Select, sidebars only) · Widgets heading · rows · Add widget"],
          ["widget row", "index · name (plugin widgets: an accent-agent dot) · Length select (Fixed; Fill too for Workspaces on a sidebar) · px field when Fixed, 1 to 8192: what is typed stays in the field while it has focus; whole digits go to the draft, put inside the range by the field (9000 → 8192, 0 → 1) with no edge, no line and no notice; anything else leaves the draft at its last value; Enter or leaving the field shows the draft's value · up · down · Move to · remove · row-min-height, separator below"],
          ["not allowed", "the menu item stays, disabled, with the reason as its tooltip (to its right): Sidebars only · Already placed · This bar is off"],
          ["start length (px, UI scale 1)", "a new widget starts Fixed at its kind's length, measured and rounded up to 4px: down, what the default layout draws; across, what the gallery's top and bottom bars draw · Logo 40 down, 100 across · Notifications 60 down, 232 across · Toolbar 120 down, 376 across (Tools, Plugins, Accounts, Settings) · across, Logo, Notifications and a toolbar start at the larger of these and their content's length in the app, so no label starts cut (bar-and-widget-overflow) · Workspaces starts at Fill (sidebars only, as in the default layout; Fixed starts it at 240) · a plugin's widget 48 down, 160 across (it has no content length; these hold the stopped form)"],
          ["moving a widget", "to a bar on the same axis it keeps its length (Fill only on a sidebar) · to the other axis it starts again at its kind's length there"],
          ["removing Toolbar N", "removes its items too (Toolbars) · added again it is a new number with no items"],
          ["bar off", "its widgets stay, drawn disabled (ink none: disabled) · Add widget disabled and adds nothing · the picture shows a slot"],
          ["any layout", "allowed, no notice: any bar off (both sidebars too, or all four) · any widget removed (Workspaces too) · keys and commands work whatever the layout and never bring out a bar or widget (user decision 2026-12-10)"],
          ["menus", "below the button · surface-raised · border-default · shadow-popover · tools-menu-min / -max-width · opens with the first enabled item active · Up/Down move over enabled items, Enter picks · Escape closes it alone (the window stays) and returns focus · a press outside or focus leaving the menu and its button closes it · a disabled item's reason is also its description (aria-describedby)"],
          ["Tab order", "left, top, right, bottom edges · corner buttons · Use this bar · Width · each row's controls · Add widget"],
          ["save", "draft: the picture and the lists follow each edit; the main window takes the layout on Save"],
        ]}
        tokens={[
          { tok: "--tasty-bars-picture-height", use: "picture" }, { tok: "--tasty-bars-picture-titlebar-height", use: "title bar strip" },
          { tok: "--tasty-bars-picture-band", use: "top and bottom bar" }, { tok: "--tasty-bars-picture-sidebar-medium", use: "sidebar (and -narrow, -wide)" },
          { tok: "--tasty-bars-picture-off", use: "slot" }, { tok: "--tasty-bars-picture-chip-height", use: "chip" },
          { tok: "--tasty-accent-primary", use: "chosen edge", color: "var(--tasty-accent-primary)" },
          { tok: "--tasty-text-secondary-raised", use: "chip label", color: "var(--tasty-text-secondary-raised)" },
          { tok: "--tasty-state-disabled-fg", use: "rows of a bar that is off", color: "var(--tasty-state-disabled-fg)" },
        ]} />
      <Note><b>Why a picture and not a list of bars.</b> Where a bar is, which corner it has and how long its widgets are read at a glance in the window's own shape, and choosing a bar where it sits needs no names. The picture is not to scale: the real lengths are the rows' values, and the window shows them after Save.</Note>
      <Note><b>Copy.</b> The section's values for en, ko, ja and zh-Hans are in <code>ui_kits/terminal/overlays/settings_bars_copy.js</code> under <code>settings.bars.*</code> and <code>settings.appearance.subtab.bars</code>. Examples: <code>settings.bars.reason_sidebars_only</code> “{t("settings.bars.reason_sidebars_only")}” / “{t("settings.bars.reason_sidebars_only", "ko")}” / “{t("settings.bars.reason_sidebars_only", "ja")}” / “{t("settings.bars.reason_sidebars_only", "zh-Hans")}”.</Note>
      <Do><b>Do</b> keep a place a widget cannot go in the menu with its reason, so the user learns the rule where they tried.</Do>
      <Dont><b>Don't</b> drag widgets in the picture, hide a not-allowed place from a menu, or apply a change to the main window before Save.</Dont>
    </Spec>
  );
}

function ToolbarsSpec() {
  return (
    <Spec id="settings-toolbars-edit-a-toolbars-items" title="Appearance › Toolbars — a toolbar's items"
      when={<>Appearance › <b>Toolbars</b>, after Bars, edits the items of one toolbar. The <b>Toolbar</b> select at the top names each toolbar with the <b>bar it is on</b> (Toolbar 1 · Left sidebar), so the one being edited is always named. Under it a <b>preview</b> draws the chosen toolbar as its bar draws it: down a sidebar, or across a top or bottom bar. Then its <b>items</b> in order: icon, name, a <b>Menu</b> tag for an item that opens a menu, and up, down and remove. Toolbars hold the <b>app's items only</b>: <b>Add item</b> offers Tools, Plugins, Accounts, Settings and Collapse, and one already in this toolbar is disabled with its reason; items from plugins come later. An id in the settings that is <b>not an app item</b> (a plugin id written by hand) is shown, not run: the bar and the preview draw the <b>unknownItem</b> glyph alone as an icon button, with the id as its tooltip, and a press does nothing. Its row has the same glyph and the id as written in mono, so it can be seen, moved and removed; the settings keep the id as written. A toolbar with no items says so; with no toolbar on any bar the section says where to add one. Like Bars, the section edits the draft and the main window takes it on Save.</>}>
      <Views>
        <View name="settings-toolbars-default" wide label="the default: Toolbar 1 on the left sidebar · Tools (Menu), Plugins, Accounts, Settings · preview down the sidebar">
          <div style={row}>{both("tdef", "Appearance › Toolbars · default", () => <ToolbarsPane />)}</div>
        </View>
        <View name="settings-toolbars-two" wide label="two toolbars · Toolbar 2 on the top bar chosen · Settings, Collapse · preview across the bar">
          <div style={row}>{both("t2", "Toolbar 2 · Top bar · Settings, Collapse", () => <ToolbarsPane layout={TWO} initial={TWO_ITEMS} toolbar={2} />)}</div>
        </View>
        <View name="settings-toolbars-unknown-id" wide label="ids that are not app items (git-helper/git and a long one) in Toolbar 2 · the preview draws the unknownItem glyph for each, a press does nothing · the rows: the glyph and the id in mono">
          <div style={row}>{both("tuk", "Toolbar 2 · Top bar · two unknown ids", () => <ToolbarsPane layout={TWO} initial={UNKNOWN_ITEMS} toolbar={2} />)}</div>
        </View>
        <View name="settings-toolbars-unknown-id-tooltip" wide label="the long unknown id's row, cut with an ellipsis, with its tooltip open: the whole id">
          <div style={row}>{both("tuktip", "Toolbar 2 · the long id's tooltip open", () => <ToolbarsPane layout={TWO} initial={UNKNOWN_ITEMS} toolbar={2} idTip={LONG_ID} />)}</div>
        </View>
        <View name="settings-toolbars-picker" wide label="the Toolbar select names each toolbar with its bar (the options, as text)">
          <div style={row}>
            {THEMES.map(([l, th]) => (
              <Pane key={th} theme={th} label={`${l} · options of the Toolbar select`}>
                <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-secondary)" }}>
                  {[[1, "left"], [2, "top"]].map(([n, e]) => <span key={n}>{t("settings.bars.widget_toolbar", "en", n)} · {t(`settings.bars.edge_${e}`)}</span>)}
                </div>
              </Pane>
            ))}
          </div>
        </View>
        <View name="settings-toolbars-add-item" wide label="Add item open · Tools, Plugins, Accounts and Settings already in this toolbar, disabled · the tooltip on Tools open">
          <div style={row}>{both("tadd", "Add item · Toolbar 1", () => <ToolbarsPane addOpen tip="tools" />, "var(--tasty-size-240)")}</div>
        </View>
        <View name="settings-toolbars-empty" wide label="a toolbar just added, with no items · no toolbar placed at all">
          <div style={row}>
            {both("tempty", "Toolbar 2 · Top bar · no items", () => <ToolbarsPane layout={TWO} initial={EMPTY_SECOND} toolbar={2} />)}
            {both("tnone", "no toolbar on any bar", () => <ToolbarsPane layout={NO_TOOLBAR} />)}
          </div>
        </View>
        <View name="settings-toolbars-keyboard" wide label="keyboard: Add item with focus">
          <div style={row}>
            {THEMES.map(([l, th]) => <Pane key={th} theme={th} label={`${l} · focus on Add item`}><Force selector="[data-toolbars-add]"><ToolbarsPane /></Force></Pane>)}
          </div>
        </View>
        <View name="settings-toolbars-languages" wide label="ko, ja and zh-Hans · Toolbar 2 on the top bar">
          <div style={row}>
            {[["Mocha", "mocha", "ko"], ["Latte", "latte", "ja"], ["Mocha", "mocha", "zh-Hans"]].map(([l, th, lang]) => <Pane key={lang} theme={th} label={`${l} · ${lang}`}><ToolbarsPane layout={TWO} initial={TWO_ITEMS} toolbar={2} lang={lang} /></Pane>)}
          </div>
        </View>
      </Views>
      <Meta
        specs={[
          ["place", "Appearance › Toolbars, after Bars"],
          ["which toolbar", "Toolbar select (field-width-lg): Toolbar N · the bar it is on · toolbars numbered in the order they were added"],
          ["preview", "the bar kit's Toolbar inside its Bar, down a sidebar or across a band · border-default (partition) · a picture: no pointer, no keys"],
          ["item row", "index · icon icon-size-sm · name · Menu tag (dropdown items) · up · down · remove"],
          ["Add item", "the app's items only: Tools, Plugins, Accounts, Settings, Collapse · one already in this toolbar: disabled, tooltip Already in this toolbar"],
          ["unknown id", "an id that is not an app item, as written in the settings, shown only · bar and preview: the unknownItem glyph as the icon button (IconButton sm, as Collapse), the id as its tooltip and name, a press does nothing · row: the unknownItem glyph · the id in font-mono, one line, ellipsis, the whole id as its tooltip · up · down · remove · the settings keep it as written"],
          ["empty", "No items in this toolbar. · with no toolbar placed: No toolbar is placed. Add one to a bar in Bars."],
          ["Collapse", "an app item like the others; its glyph follows the side its toolbar is on"],
          ["save", "draft: the preview and the list follow each edit; the main window takes them on Save"],
        ]}
        tokens={[{ tok: "--tasty-font-mono", use: "unknown id" }]} />
      <Note><b>Copy.</b> <code>settings.toolbars.*</code> and <code>settings.appearance.subtab.toolbars</code> in <code>ui_kits/terminal/overlays/settings_bars_copy.js</code>; the app's item names keep their keys (Tools, Plugins, Settings, Collapse), and Accounts is a new key, <code>accounts_window.title</code> in <code>accounts_window_copy.js</code>. The unknown item's tooltip is its id alone, with no copy of its own; the ids drawn are examples.</Note>
      <Dont><b>Don't</b> show a toolbar without the bar it is on, or put the same item twice in one toolbar.</Dont>
    </Spec>
  );
}

function SettingsBarsSection() {
  return (
    <Section id="settingsbars" title="Settings › Appearance › Bars · Toolbars">
      <BarsSpec />
      <ToolbarsSpec />
    </Section>
  );
}

export { SettingsBarsSection };
