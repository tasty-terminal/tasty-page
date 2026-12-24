// The bars around the workspace: where they stand, the widgets they hold, how one is put away and brought back, and what
// they share the screen with. Which bars a layout has and what is on them is set in screen-sizes.jsx. What a
// workspace, a button and the Tasty menu do is the product's; this section draws them. The part is ../parts/bay.jsx.
import React from "react";
import { Cluster, Section, Spec, Stage, View, Views } from "../../gallery/parts/specimen.jsx";
import { Icon } from "../../components/index.js";
import { ActionBar, arrange, slotsFor } from "../parts/action-bar.jsx";
import { BAY, BAY_TOKENS, Bay, barOf, collapsedBars, drawnWidths, openGlyph, standing } from "../parts/bay.jsx";
import { FloatingKeys, padSize, placeAxis } from "../parts/floating-keys.jsx";
import { InputPopup, PopupButton, PopupField } from "../parts/input-popup.jsx";
import { ListPopup, ListPopupRow } from "../parts/list-popup.jsx";
import { Bar, BarButton } from "../parts/tab-bar.jsx";
import { SpecTable, TokenValue } from "./kit.jsx";
import { MoreRows, SAMPLE, firstButton, listButton } from "./easy-controls.jsx";
import { FIRST, Output } from "./floating-keys.jsx";
import { words } from "./keybindings.jsx";
import { KEYBOARD_LANDSCAPE, KEYBOARD_PORTRAIT, LANDSCAPE, SHORT, TALL } from "./popup-menu.jsx";
import { PORTRAIT, titles } from "./tab-bar.jsx";
import { TABLET, TABLET_HEIGHT, column } from "./remote-kit.jsx";

const EN = words();
const TAB_BAR = 33;
export const NAMES = ["Workspace 1", "tasty", "build server"];
const MANY = ["Workspace 1", "tasty", "build server", "notes", "Workspace 5", "Workspace 6", "api", "Workspace 8", "docs", "Workspace 10", "staging", "Workspace 12"];

// A bar of a setup: its widgets in order, a sidebar's width, and whether it is collapsed or turned off.
export const bar = (widgets = [], width = "narrow", more) => ({ on: true, width, widgets, ...more });
export const setup = (bars = {}, more) => ({ bars, easy: true, list: false, pad: false, ...more });

// The layout each orientation starts with. Landscape: a left sidebar with the logo and the workspaces, as on the desktop.
// Portrait: no bars, and the workspace list button beside the logo. A square counts as portrait.
export const defaultsFor = ({ width, height }) => (width > height
  ? setup({ left: bar(["logo", "workspaces"], width < 600 ? "narrow" : "medium") }, { pad: true })
  : setup({}, { list: true, pad: true }));

// The words a bar's parts carry, in the frame's language.
export const bayWords = (w) => ({ logo: "Tasty", workspaces: w.z("bay_workspaces"), add: w.z("bay_new"), addSay: w.a("workspace.new"), more: w.q("qa_more"), collapse: w.z("bay_collapse"),
  ...Object.fromEntries(["left", "right", "top", "bottom"].map((e) => [e, w.z(`bay_${e}`)])) });

// The whole window with its bars. setup: the size's. pressed: { left, right, top, bottom: what is pressed on that bar,
// open: the button that brings bars back, list: the workspace list button, more: the … button }. panes: 1, or 2 side by side. keyboard: the height of an open on-screen
// keyboard. padAt: the pad's place in the workspace, as floating-keys.jsx gives it.
export function BayScreen({ width = PORTRAIT, height = TALL, setup: s = setup(), keyboard = 0, names = NAMES, current = 0, from, buttons = [firstButton()], tabs = 2, panes = 1, pressed = {}, padAt = { x: "end", y: 200 }, w = EN }) {
  const widths = drawnWidths(s, width);
  const tall = (e) => (standing(s, e) ? BAY.height + BAY.line : 0);
  const middle = height - keyboard - tall("top") - tall("bottom");
  const work = width - ["left", "right"].reduce((n, e) => n + (widths[e] ? BAY[widths[e]] + BAY.line : 0), 0);
  const shown = s.easy ? buttons : [];
  const draw = (edge) => standing(s, edge) && (
    <Bay edge={edge} width={widths[edge]} length={edge === "left" || edge === "right" ? middle : width} widgets={s.bars[edge].widgets} workspaces={names} current={current} from={from}
      buttons={shown} pressed={pressed[edge]} words={bayWords(w)} />
  );
  const away = collapsedBars(s);
  const logo = !barOf(s, "logo");
  const strip = [...(barOf(s, "buttons") ? [] : shown), ...(s.list ? [listButton(w)] : [])];
  const paneWidth = Math.floor(work / panes);
  const pane = (i) => {
    const last = i === panes - 1;
    const own = last ? work - paneWidth * (panes - 1) : paneWidth;
    const slots = slotsFor(own, 40);
    const count = last ? Math.min(slots, strip.length) : 0;
    return (
      <div key={i} style={{ flex: "none", width: `${own}px`, boxSizing: "border-box", overflow: "hidden", display: "flex", flexDirection: "column" }}>
        <Bar pane={own} tabs={titles(panes > 1 ? 1 : tabs)} focused={last} logo={last && logo} slots={count}
          actions={count > 0 ? <ActionBar buttons={strip.map((b) => ({ ...b, menu: Boolean(b.menu) }))} slots={slots} pressed={pressed.more ? "more" : pressed.list ? strip.length - 1 : undefined} moreLabel={w.q("qa_more")} /> : null}
          lead={i === 0 && away.length > 0 ? <BarButton label={away.length > 1 ? w.z("bay_open_many") : w.z("bay_open", w.z(`bay_${away[0]}`))} pressed={pressed.open}><Icon name={openGlyph(away)} size="var(--tasty-icon-size-md)" /></BarButton> : null} />
        <Output height={middle - TAB_BAR} focused={last} />
      </div>
    );
  };
  const size = padSize(FIRST.rows, FIRST.cols);
  const area = { width: work, height: middle - TAB_BAR };
  const left = placeAxis(padAt.x, size.width, area.width);
  const top = placeAxis(padAt.y, size.height, area.height);
  const attached = [left <= 0 && "left", left + size.width >= area.width && "right", top <= 0 && "top", top + size.height >= area.height && "bottom"].filter(Boolean);
  return (
    <div lang={w.lang} style={{ flex: "none", width: `${width}px`, height: `${height}px`, display: "flex", flexDirection: "column", overflow: "hidden", outline: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
      {draw("top")}
      <div style={{ flex: "none", height: `${middle}px`, display: "flex" }}>
        {draw("left")}
        <div style={{ position: "relative", flex: "none", width: `${work}px`, display: "flex", overflow: "hidden" }}>
          {Array.from({ length: panes }, (_, i) => pane(i))}
          {s.pad && <div style={{ position: "absolute", left: `${left}px`, top: `${TAB_BAR + top}px` }}><FloatingKeys {...FIRST} attached={attached} label={w.p("pad_name")} /></div>}
        </div>
        {draw("right")}
      </div>
      {draw("bottom")}
      {keyboard > 0 && (
        <div style={{ flex: "none", height: `${keyboard}px`, display: "flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box", background: "var(--tasty-bg-sidebar)", border: "var(--tasty-border-width) dashed var(--tasty-border-control)",
          fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-secondary)" }}>On-screen keyboard, stays open</div>
      )}
    </div>
  );
}

// A list popup over the window. The frame holds every row of the short lists here.
export function OverBars({ width = PORTRAIT, height = TALL, under, w = EN, children, ...popup }) {
  return <div lang={w.lang} style={{ flex: "none", width: `${width}px`, height: `${height}px`, display: "flex" }}><ListPopup under={under} backLabel={w.r("page_back")} {...popup}>{children}</ListPopup></div>;
}

// The rows of the workspace list, and the row under them that stays.
const workspaceRows = (names, current, pressed) => names.map((n, i) => <ListPopupRow key={n} label={n} current={i === current} pressed={pressed === i} />);
const newRow = (pressed, w) => <ListPopupRow label={w.a("workspace.new")} icon="plus" rule pressed={pressed === "new"} />;

// The list dropped down from its button. pressed: a workspace's index or "new". scrollTo: in px.
export function WorkspaceList({ width = PORTRAIT, height = TALL, setup: s = PORTRAIT_FIRST, names = NAMES, current = 0, pressed, scrollTo, keyboard = 0, w = EN, ...screen }) {
  const side = drawnWidths(s, width).right;
  return (
    <OverBars w={w} width={width} height={height} keyboard={keyboard} label={w.z("workspace_list")} scrollTo={scrollTo} foot={newRow(pressed, w)}
      drop={{ top: (standing(s, "top") ? BAY.height + BAY.line : 0) + TAB_BAR, right: side ? BAY[side] + BAY.line : 0 }}
      under={<BayScreen width={width} height={height - keyboard} setup={s} names={names} current={current} pressed={{ list: true }} w={w} {...screen} />}>
      {workspaceRows(names, current, pressed)}
    </OverBars>
  );
}

// The menu of … in one language: the first setup's button, then the workspace list button.
const MoreIn = ({ w }) => <OverBars w={w} height={420} under={<BayScreen height={420} setup={LIST} panes={2} pressed={{ more: true }} w={w} />}><MoreRows buttons={[firstButton(w), listButton(w)]} w={w} /></OverBars>;

export function WorkspaceMenu({ pressed, under, w = EN }) {
  return (
    <OverBars w={w} title={NAMES[1]} under={under || <BayScreen setup={NARROW_LEFT} pressed={{ left: "ws-1" }} w={w} />}>
      <ListPopupRow label={w.z("bay_rename_workspace")} pressed={pressed === "rename"} />
      <ListPopupRow label={w.a("workspace.close")} rule pressed={pressed === "close"} />
    </OverBars>
  );
}

const RenamePopup = ({ w = EN }) => (
  <div style={{ flex: "none", width: `${PORTRAIT}px`, height: `${TALL}px`, display: "flex" }}>
    <InputPopup title={w.z("bay_rename_workspace")} under={<BayScreen setup={NARROW_LEFT} keyboard={KEYBOARD_PORTRAIT} w={w} />} keyboard={KEYBOARD_PORTRAIT}
      actions={<><PopupButton label={w.r("btn_cancel")} /><PopupButton label={w.q("btn_save")} primary /></>}>
      <PopupField value={NAMES[1]} selected />
    </InputPopup>
  </div>
);

export function OpenList({ w = EN }) {
  return (
    <OverBars w={w} title={w.z("bay_open_many")} under={<BayScreen setup={TWO_AWAY} pressed={{ open: true }} w={w} />}>
      {collapsedBars(TWO_AWAY).map((e) => <ListPopupRow key={e} label={w.z(`bay_${e}`)} />)}
    </OverBars>
  );
}

const ALL = ["logo", "workspaces", "buttons"];
const PORTRAIT_FIRST = defaultsFor({ width: PORTRAIT, height: TALL });
const LIST = setup({}, { list: true });
export const NARROW_LEFT = setup({ left: bar(["logo", "workspaces"]) });
const MEDIUM_LEFT = setup({ left: bar(ALL, "medium") });
const TOP_BOTTOM = setup({ top: bar(["logo"]), bottom: bar(["buttons"]) });
const FOUR = setup({ left: bar(["workspaces"], "medium"), right: bar(["buttons"]), top: bar(["logo"]), bottom: bar([]) }, { pad: true });
const AWAY = setup({ left: bar(["logo", "workspaces"], "narrow", { collapsed: true }) });
const TWO_AWAY = setup({ left: bar(["workspaces"], "narrow", { collapsed: true }), bottom: bar(["buttons"], undefined, { collapsed: true }) });
const FIVE = SAMPLE;
const TEN = Array.from({ length: 10 }, (_, i) => SAMPLE[i % SAMPLE.length]);

// One sidebar alone, at a height of its own.
function Alone({ edge = "left", width, height = 400, widgets = ALL, buttons = FIVE.slice(0, 2), names = NAMES, ...rest }) {
  return <div style={{ flex: "none", width: "max-content", height: `${height}px`, display: "flex", outline: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}><Bay edge={edge} width={width} length={height} widgets={widgets} workspaces={names} buttons={buttons} words={bayWords(EN)} {...rest} /></div>;
}
// The top or bottom bar alone.
function Across({ edge = "top", length = PORTRAIT, widgets = ["logo", "buttons"], buttons = FIVE, ...rest }) {
  return <div style={{ flex: "none", width: `${length}px`, display: "flex", flexDirection: "column", outline: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}><Bay edge={edge} length={length} widgets={widgets} buttons={buttons} words={bayWords(EN)} {...rest} /></div>;
}
const beside = { display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" };
const left360 = (step) => PORTRAIT - BAY[step] - BAY.line;

export function BarsSection() {
  return (
    <Section id="bars" title="Bars">
      <div>
        <Spec id="bay-screens" title="Bars around the workspace">
          <Stage eager variant="column" style={column}>
            <Cluster label={`Phone, portrait: a Narrow left sidebar with the logo and the workspaces. The workspace keeps ${left360("narrow")}`}><BayScreen setup={NARROW_LEFT} /></Cluster>
            <Cluster label="Phone, portrait: the logo on the top bar, the Easy controls buttons on the bottom bar"><BayScreen setup={TOP_BOTTOM} buttons={FIVE} /></Cluster>
            <Cluster label="Phone, landscape: a Medium left sidebar with the logo and the workspaces"><BayScreen width={LANDSCAPE} height={SHORT} setup={setup({ left: bar(["logo", "workspaces"], "medium") })} names={NAMES} /></Cluster>
            <Cluster label="Tablet, landscape: a Medium left sidebar with the three widgets, two panes"><BayScreen width={TABLET} height={TABLET_HEIGHT} setup={MEDIUM_LEFT} buttons={FIVE.slice(0, 3)} panes={2} /></Cluster>
            <Cluster label="Tablet, landscape: all four bars, with the floating keys on the workspace"><BayScreen width={TABLET} height={TABLET_HEIGHT} setup={FOUR} buttons={FIVE} /></Cluster>
          </Stage>
          <Views>
            <View name="bay-tablet-portrait" label="Tablet, portrait: a Wide right sidebar" wide><BayScreen width={TABLET_HEIGHT} height={TABLET} setup={setup({ right: bar(ALL, "wide") })} buttons={FIVE.slice(0, 3)} /></View>
            <View name="bay-split-phone" label="Phone, portrait, split screen: the app has the upper half" wide><BayScreen height={312} setup={NARROW_LEFT} names={NAMES.slice(0, 2)} /></View>
            <View name="bay-split-tablet" label="Tablet, landscape, split screen: the app has one half" wide><BayScreen width={TABLET / 2} height={TABLET_HEIGHT} setup={setup({ left: bar(["workspaces"], "medium"), bottom: bar(["logo", "buttons"]) })} buttons={FIVE} /></View>
            <View name="bay-right" label="A Narrow right sidebar: its line and Collapse face the other way" wide><BayScreen setup={setup({ right: bar(["logo", "workspaces"]) })} /></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Place", "Inside the system bars, around the workspace. Each edge has one bar at most. A bar takes its room from the workspace: the panes, the tab bars and the terminals get what is left, and nothing lies under a bar"],
              ["Corners", "Fixed: the top and bottom bars take the whole width and the sidebars stand between them. A row of buttons has only its width, while a sidebar can scroll, so the width goes to the row. There is no setting for a corner"],
              ["Sidebar width", `Three steps. Narrow ${BAY.narrow}, a column of square cells. Medium ${BAY.medium} and Wide ${BAY.wide}, rows with names. A new sidebar starts Narrow on a window under 600 wide and Medium on a wider one`],
              ["Top and bottom bar", `One row, ${BAY.height} high: a cell is as large as the tab bar button's whole target, so it needs no reach into the next bar`],
              ["A narrow phone", `At 360 wide, Narrow leaves the workspace ${left360("narrow")} and Medium ${left360("medium")}. The sidebars always leave it android-bay-workspace-min. While a width leaves less, the wider sidebar is drawn Narrow, the right one first when both are as wide. The setting stays as it was, so a wider window draws it in full`],
              ["Line", "One border-width of separator on the side toward the workspace, outside the bar's size. The same line parts two widgets, across a sidebar, and short of both edges on the top and bottom bar"],
              ["Ground", "bg-sidebar, opaque"],
            ]} />
        </Spec>

        <Spec id="bay-widgets" title="Widgets">
          <Stage eager variant="column" style={column}>
            <Cluster label="Narrow, Medium and Wide: the logo, the workspaces, two buttons">
              <div style={beside}><Alone width="narrow" /><Alone width="medium" /><Alone width="wide" /></div>
            </Cluster>
            <Cluster label="Pressed: the logo, a workspace, the one on screen, New workspace, a button, Collapse">
              <div style={beside}>{["logo", "ws-1", "ws-0", "new", 1, "collapse"].map((p) => <Alone key={p} width="medium" pressed={p} />)}</div>
            </Cluster>
            <Cluster label="The same in a Narrow sidebar">
              <div style={beside}>{["logo", "ws-1", "ws-0", "new", 1, "collapse"].map((p) => <Alone key={p} width="narrow" pressed={p} />)}</div>
            </Cluster>
            <Cluster label="Ten buttons with the list: the buttons take half the room, and … stands first"><div style={beside}><Alone width="narrow" buttons={TEN} height={560} /><Alone width="medium" buttons={TEN} height={560} /></div></Cluster>
            <Cluster label="The top bar, 360 wide: the logo and five buttons, all fit"><Across /></Cluster>
            <Cluster label="The bottom bar, 360 wide: ten buttons, so … stands first"><Across edge="bottom" buttons={TEN} /></Cluster>
          </Stage>
          <Views>
            <View name="bay-order" label="Another order: the buttons over the workspaces"><Alone width="medium" widgets={["buttons", "workspaces"]} /></View>
            <View name="bay-buttons-only" label="Buttons alone"><Alone width="narrow" widgets={["buttons"]} buttons={FIVE} /></View>
            <View name="bay-disabled" label="A button that cannot run now"><Alone width="medium" widgets={["logo", "buttons"]} buttons={[FIVE[0], { ...FIVE[4], disabled: true }]} /></View>
            <View name="bay-empty" label="No widgets: Collapse alone"><Alone width="narrow" widgets={[]} height={200} /></View>
            <View name="bay-top-pressed" label="The top bar, a button pressed"><Across pressed={1} /></View>
            <View name="bay-long-name" label="A long workspace name"><Alone width="medium" widgets={["workspaces"]} names={["release-candidate-checks", "tasty"]} /></View>
          </Views>
          <SpecTable head={["Widget", "Rule"]}
            rows={[
              ["Logo", "The mark, and Tasty beside it on a Medium or Wide sidebar. A tap opens the Tasty menu"],
              ["Workspaces", "A sidebar only. One row unit each: the name, cut at its end, or in a Narrow sidebar two letters of it. A name that ends in a number gives its first letter and the number, so Workspace 1 is W1. There is no heading: the rows say what they are"],
              ["The one on screen", "surface-active, semibold, with a selection edge at its start. A tap on another row switches to it"],
              ["New workspace", "After the rows, a plus and the app's words, short enough to be whole in a Medium sidebar in every language. The full action name is read aloud. It stays in view while the rows scroll"],
              ["Easy controls", "The same buttons as beside the logo, with the same glyphs, down chevron, menus and disabled ink. A row with its name on a Medium or Wide sidebar; a square cell on a Narrow one; a cell of the row on the top and bottom bar"],
              ["Too many buttons", `The tab bar's rule: … first, then the last ones. The slots are the cells that fit: all of the top or bottom bar after its other cells, and on a sidebar with the list half of what the logo and Collapse leave. ${arrange(TEN, 7).more.length} of ten are under … when seven fit`],
              ["Order", "The user's, from the bar's start: the top of a sidebar, the left of the top and bottom bar. A widget takes the length of what it holds and the list takes the rest"],
              ["One place", "A widget is on one bar at most. Adding it to another bar moves it"],
              ["Keyboard focus", "The bars take touch and the pointer. Nothing on them takes focus from the terminal, and a tap never opens or closes the on-screen keyboard"],
            ]} />
        </Spec>

        <Spec id="bay-tab-bar" title="The logo and the buttons, in one place">
          <Stage eager variant="column" style={column}>
            <Cluster label="No bar holds them: both in the tab bar, as without bars"><BayScreen height={240} setup={setup({ bottom: bar([]) })} buttons={FIVE.slice(0, 2)} /></Cluster>
            <Cluster label="The logo on a bar: the buttons keep the end of the tab bar"><BayScreen height={240} setup={setup({ top: bar(["logo"]) })} buttons={FIVE.slice(0, 2)} /></Cluster>
            <Cluster label="The buttons on a bar: the logo stays"><BayScreen height={240} setup={setup({ bottom: bar(["buttons"]) })} buttons={FIVE.slice(0, 2)} /></Cluster>
            <Cluster label="Both on a bar: the tabs have the whole tab bar"><BayScreen height={240} setup={setup({ bottom: bar(["logo", "buttons"]) })} buttons={FIVE.slice(0, 2)} /></Cluster>
          </Stage>
          <SpecTable head={["The bar that holds it", "Where it is"]}
            rows={[
              ["On and open", "On that bar only. The tab bar gives its room to the tabs"],
              ["On and collapsed", "With the bar. The button that brings the bar back is in the tab bar, so the Tasty menu is two taps away"],
              ["Off, or no bar holds it", "In the tab bar at the top right, as without bars"],
              ["The workspaces", "Also in the Tasty menu, always, whether a bar holds them or not. The workspace list button is a third way to them, and whether it shows does not depend on the bars"],
              ["So", "The logo is always on screen or behind one button that is. No setup can take the Tasty menu away, and the system back still opens it"],
            ]} />
        </Spec>

        <Spec id="bay-list" title="The workspace list button">
          <Stage eager variant="column" style={column}>
            <Cluster label="Portrait after a new install: the button between the Easy controls button and the logo"><BayScreen setup={PORTRAIT_FIRST} /></Cluster>
            <Cluster label="Tapped: the list drops down under the tab bar"><WorkspaceList /></Cluster>
            <Cluster label="Landscape with the button on and no sidebar"><WorkspaceList width={LANDSCAPE} height={SHORT} setup={LIST} /></Cluster>
            <Cluster label="Five Easy controls buttons, three slots: …, the last of them, and the workspace list button"><BayScreen height={240} setup={LIST} buttons={FIVE} /></Cluster>
            <Cluster label="Two panes on a phone: one slot, so both are under …"><BayScreen height={240} setup={LIST} panes={2} /></Cluster>
            <Cluster label="That … tapped: the workspaces are one row"><OverBars under={<BayScreen setup={LIST} panes={2} pressed={{ more: true }} />}><MoreRows buttons={[firstButton(), listButton()]} /></OverBars></Cluster>
            <Cluster label="That row tapped: the list in its place, under the back row"><OverBars label={EN.z("workspace_list")} under={<BayScreen setup={LIST} panes={2} pressed={{ more: true }} />} back={{ label: EN.z("workspace_list") }} foot={newRow(null, EN)}>{workspaceRows(NAMES, 0)}</OverBars></Cluster>
          </Stage>
          <Stage eager variant="column" style={column}>
            {["en", "ja", "ko", "zh-Hans"].map((lang) => <Cluster key={lang} label={`The two rows with like names under …: ${{ en: "English", ja: "Japanese", ko: "Korean", "zh-Hans": "Simplified Chinese" }[lang]}`}><MoreIn w={words(lang)} /></Cluster>)}
          </Stage>
          <Views>
            <View name="bay-list-row-pressed" label="A workspace pressed" wide><WorkspaceList height={420} setup={LIST} pressed={1} /></View>
            <View name="bay-list-new-pressed" label="New workspace pressed" wide><WorkspaceList height={420} setup={LIST} pressed="new" /></View>
            <View name="bay-list-alone" label="Easy controls off at this size: the button alone" wide><BayScreen height={240} setup={setup({}, { easy: false, list: true })} /></View>
            <View name="bay-list-logo-away" label="The logo on a bar: the button keeps the end of the tab bar" wide><BayScreen height={240} setup={setup({ top: bar(["logo"]) }, { list: true })} /></View>
            <View name="bay-list-buttons-away" label="The Easy controls buttons on a bar" wide><BayScreen height={240} setup={setup({ bottom: bar(["buttons"]) }, { list: true })} buttons={FIVE} /></View>
            <View name="bay-list-sidebar" label="Beside a right sidebar: the list stays in the workspace's room" wide><WorkspaceList height={420} setup={setup({ right: bar(["buttons"]) }, { list: true })} /></View>
            <View name="bay-list-tablet" label="Tablet, portrait" wide><WorkspaceList width={TABLET_HEIGHT} height={TABLET} setup={LIST} /></View>
          </Views>
          <div data-scroll-specimen="">
            <Stage eager variant="column" style={column}>
              <Cluster label="Twelve workspaces in landscape: the rows scroll, New workspace stays. It opens with the one on screen in view"><WorkspaceList width={LANDSCAPE} height={SHORT} setup={LIST} names={MANY} current={6} scrollTo={4 * BAY.row} /></Cluster>
              <Cluster label="With the keyboard open: in the area above it"><WorkspaceList setup={LIST} names={MANY} keyboard={KEYBOARD_PORTRAIT} /></Cluster>
            </Stage>
            <Views>
              <View name="bay-list-more-short" label="Opened from … with 100 dp over the keyboard: the back row is left out, and one workspace and New workspace are there. Under 98 dp they do not both fit, and the keyboard closes" wide><OverBars height={312} keyboard={212} label={EN.z("workspace_list")} under={<BayScreen height={100} setup={LIST} panes={2} pressed={{ more: true }} />} back={{ label: EN.z("workspace_list") }} foot={newRow(null, EN)}>{workspaceRows(NAMES, 0)}</OverBars></View>
            </Views>
          </div>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Glyph", "layers, with the down chevron of a button that opens a menu. The list glyph belongs to the first Easy controls button, which stands beside it. Its name, for its content description, its row under … and the back row over the list, is " + EN.z("workspace_list") + ". It is not that of the Workspaces widget, and in no language that of the Workspace group of actions, whose row can stand beside it under …"],
              ["Shown", `A switch in each layout, ${EN.z("size_list")}. On in the portrait defaults, off in the landscape ones. It is not one of the user's buttons: it is not on the Buttons page, cannot be moved, and does not count toward their number`],
              ["Place", "In the tab bar of the pane at the top right, next to the logo: the Easy controls buttons, this button, the logo. While a bar holds the logo, it is at the end of the tab bar. It never moves to a bar, where the workspaces have a widget of their own"],
              ["With Easy controls off, or on a bar", "It stands alone, with the same line on its left edge"],
              ["Slots", "It takes one of the slots the Easy controls buttons have, so the tabs keep their room. As the last button it goes under … last: only in a pane with a single slot, when there are other buttons too. Alone, it keeps that slot"],
              ["Under …", "One row after the buttons' rows: the glyph, the name and a chevron. It opens the list in the same popup under a back row, as a menu does, with the short area rules of every popup in the middle of the window (Popup menus, Values). The workspaces are not put among the rows of …"],
              ["The list", "Drops down: its top is space-xs under the tab bar, and its right edge android-popup-margin from the end of the tab bar. The list popup's width, rows, scrim and lane, with shadow-popover. No title, as it hangs from its button, which keeps its pressed ground"],
              ["The one on screen", "Semibold with a check, as in the Tasty menu. A tap on another row switches to it and closes the list; a tap on this one only closes it"],
              ["New workspace", "The last row, after a rule, with a plus. It stays in view while the rows scroll"],
              ["A long press", "The workspace's menu, as on a bar (A workspace's menu). It takes the place of the list, in the middle of the window, and closing it returns to the workspace"],
              ["Many workspaces", "As many whole rows as fit above the bottom margin, with the scroll lane. The one on screen is in view when the list opens"],
              ["Closes", "A tap outside it or the system back"],
            ]} />
        </Spec>

        <Spec id="bay-workspace-menu" title="A workspace's menu">
          <Stage eager variant="column" style={column}>
            <Cluster label="Held: one haptic tick, and the menu. Its title is the whole name"><WorkspaceMenu /></Cluster>
            <Cluster label={`${EN.z("bay_rename_workspace")} tapped`}><RenamePopup /></Cluster>
            <Cluster label="Held in the dropped down list: the menu takes its place, and the button keeps its pressed ground"><WorkspaceMenu under={<BayScreen setup={LIST} pressed={{ list: true }} />} /></Cluster>
          </Stage>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Opens", "A long press on a workspace on a bar or in the dropped down list, on screen or not. On a bar, the row keeps its pressed ground under the scrim. It does not switch to it"],
              ["Title", "The workspace's whole name, so holding a pair of letters in a Narrow sidebar also says which it is"],
              [EN.z("bay_rename_workspace"), "The input popup of Rename tab, with the name selected"],
              [EN.a("workspace.close"), "After a rule, as Close tab is in the tab menu. Closes the held one, as the Tasty menu's row closes the one on screen"],
            ]} />
        </Spec>

        <Spec id="bay-scroll" title="More workspaces than the bar holds">
          <div data-scroll-specimen="">
            <Stage eager variant="column" style={column}>
              <Cluster label="Twelve workspaces. Medium: the scroll lane beside the rows, at the top and further down">
                <div style={beside}><Alone width="medium" names={MANY} height={480} widgets={["logo", "workspaces"]} /><Alone width="medium" names={MANY} height={480} widgets={["logo", "workspaces"]} from={3} current={4} /></div>
              </Cluster>
              <Cluster label="Narrow: the lane's two ends over and under the rows, at the top, in the middle and at the end">
                <div style={beside}>{[0, 3, 12].map((n) => <Alone key={n} width="narrow" names={MANY} height={480} widgets={["logo", "workspaces"]} from={n} />)}</div>
              </Cluster>
              <Cluster label="On a phone"><BayScreen setup={setup({ left: bar(["logo", "workspaces", "buttons"]) })} names={MANY} buttons={FIVE} from={2} current={3} /></Cluster>
              <Cluster label="Landscape with the keyboard open: no room for a row of the list, so the bar scrolls as one, over Collapse"><BayScreen width={LANDSCAPE} height={SHORT} keyboard={KEYBOARD_LANDSCAPE} setup={setup({ left: bar(["logo", "workspaces"], "medium") })} /></Cluster>
            </Stage>
          </div>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Whole rows", "The README's rule for lists: whole rows only, resting on row edges, and a lane in view for as long as a row is out of view"],
              ["Medium and Wide", "The scroll lane of every list, at the right of the rows"],
              ["Narrow", "A lane beside the cells would take half of them, so its two ends stand over and under the rows, each android-popup-lane-width high, together one row. Each is lit when rows lie that way and dimmed at that end. There is no thumb"],
              ["What scrolls", "The rows. The logo, New workspace, the buttons and Collapse stay"],
              ["Too short for one row", "The whole run of cells scrolls, the buttons in it without …, and only Collapse stays. Never one scrolling list inside another"],
              ["Switching", "A workspace opened by other means, such as the Tasty menu, is scrolled into view"],
            ]} />
        </Spec>

        <Spec id="bay-collapse" title="Putting a bar away">
          <Stage eager variant="column" style={column}>
            <Cluster label="1. Collapse pressed, the bar's last cell"><BayScreen setup={NARROW_LEFT} pressed={{ left: "collapse" }} /></Cluster>
            <Cluster label="2. Collapsed: the workspace has the width, and a button before the tabs brings the bar back"><BayScreen setup={AWAY} /></Cluster>
            <Cluster label="Two bars collapsed: one button for both"><BayScreen setup={TWO_AWAY} /></Cluster>
            <Cluster label="That button tapped: which one"><OpenList /></Cluster>
          </Stage>
          <Views>
            <View name="bay-open-pressed" label="The button pressed" wide><BayScreen height={240} setup={AWAY} pressed={{ open: true }} /></View>
            {["right", "top", "bottom"].map((e) => <View key={e} name={`bay-open-${e}`} label={`${EN.z(`bay_${e}`)} collapsed: the glyph points the way it comes in`} wide><BayScreen height={240} setup={setup({ [e]: bar(["buttons"], undefined, { collapsed: true }) })} /></View>)}
            <View name="bay-open-tablet" label="Two panes: the button is in the pane at the top left" wide><BayScreen width={TABLET} height={240} panes={2} setup={setup({ left: bar(["workspaces"], "medium", { collapsed: true }) })} /></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              [EN.z("bay_collapse"), "The last cell of every bar, at the bottom of a sidebar and the right of the top and bottom bar. Always there and not a widget, so every bar can be put away. Two chevrons point to the bar's edge"],
              ["Collapsed", "The bar is gone, with no strip left on the edge, and the workspace takes its room at once, with no animation"],
              ["The way back", "A tab bar button before the tabs, in the pane at the top left. It stands in the tab bar so that it covers no output, as a tab on the workspace's edge would. The tabs give up its width"],
              ["One bar", "Two chevrons point the way the bar comes in. A tap opens it"],
              ["Several", `One button still, with the bars glyph. A tap opens a list, ${EN.z("bay_open_many")}, and a tap on a name opens that bar`],
              ["Remembered", "For each screen size, and when the app closes. It is not part of a layout, so two sizes with one layout can differ, and an export leaves it out. A size that gets another layout starts with every bar open"],
              ["By a button or a key", `${EN.z("bay_toggle_left")} and the three like it collapse a bar or open it, for an Easy controls button or menu item and for a key the user sets (Layout and screen sizes, Actions that show and hide)`],
              ["Swipes", "None. Android takes a swipe from the edge for its own gestures"],
            ]} />
        </Spec>

        <Spec id="bay-with" title="With the keyboard, the floating keys and popups">
          <Stage eager variant="column" style={column}>
            <Cluster label="The keyboard open: the bottom bar stands on it, and the sidebar is shorter"><BayScreen keyboard={KEYBOARD_PORTRAIT} setup={setup({ left: bar(["workspaces"]), bottom: bar(["logo", "buttons"]) })} names={NAMES} buttons={FIVE} /></Cluster>
            <Cluster label="Floating keys attached to the right: to the workspace's edge, beside the sidebar"><BayScreen setup={setup({ right: bar(["logo", "workspaces"]) }, { pad: true })} padAt={{ x: "end", y: 230 }} /></Cluster>
            <Cluster label="Attached to the bottom: over the bottom bar, never on it"><BayScreen setup={setup({ bottom: bar(["logo", "buttons"]) }, { pad: true })} padAt={{ x: 60, y: "end" }} buttons={FIVE} /></Cluster>
          </Stage>
          <SpecTable head={["With", "Rule"]}
            rows={[
              ["On-screen keyboard", "The bars stay. The bottom bar moves up onto the keyboard, where its buttons are near the thumbs, and the sidebars end there. Nothing is hidden for the keyboard: a bar that is in the way is collapsed by the user, or the keyboard is closed"],
              ["Floating keys", "The pad's area is the workspace under its tab bar, between the bars. It attaches to the workspace's edges and never lies on a bar, so the logo and Collapse are always in reach"],
              ["A bar opens or collapses", "The workspace changes size, and the pad follows the rule for a resized window: an attached side stays attached, a free axis keeps its share"],
              ["Popups", "In the middle of the window over a scrim, which covers the bars too. A menu opened from a bar is the same popup in the same place"],
              ["Pages", "Cover the bars, as they cover the workspace"],
            ]} />
        </Spec>

        <Spec id="bay-values" title="Bar values">
          <SpecTable head={["Token", "Reads", "Value", "Sets"]} mono={[0, 1, 2]} rows={BAY_TOKENS.map(([n, from, use]) => [n, from, <TokenValue name={n} />, use])} />
          <SpecTable head={["Part", "Ground", "Ink"]} mono={[1, 2]}
            rows={[
              ["Bar", "bg-sidebar", ""],
              ["Line toward the workspace, line between widgets", "separator", ""],
              ["Workspace", "", "text-primary"],
              ["The one on screen", "surface-active", "text-on-active, semibold; edge accent-primary-on-active"],
              ["The one on screen, pressed", "overlay-active on it", "text-on-active-hover"],
              ["Pressed", "overlay-active", "unchanged"],
              ["Glyphs", "", "icon-button-fg"],
              ["Names of buttons and Tasty", "", "text-primary"],
              ["New workspace, Collapse", "", "text-secondary"],
              ["Button not available", "", "text-disabled"],
              ["Lane ends in a Narrow sidebar", "surface-raised", "text-secondary, text-disabled"],
            ]} />
        </Spec>
      </div>
    </Section>
  );
}
