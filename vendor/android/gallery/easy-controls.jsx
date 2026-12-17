// Easy controls: the button bar beside the logo, the menus its buttons open, and the … button's merged menu. The bar
// shows while Settings › Accessibility › Easy controls is on, and is on after a new install. What each button runs,
// how many there can be (10), how deep menus go (5) and the first setup are the product's; this section draws them.
// The part is ../parts/action-bar.jsx; the menus are the list popup.
import React, { useEffect, useState } from "react";
import { Cluster, Section, Spec, Stage, View, Views } from "../../gallery/parts/specimen.jsx";
import { Icon } from "../../components/index.js";
import { ACTION_BAR_TOKENS, ActionBar, arrange, slotsFor } from "../parts/action-bar.jsx";
import { ListPopup, ListPopupRow } from "../parts/list-popup.jsx";
import { Bar } from "../parts/tab-bar.jsx";
import { s } from "../strings/remote.js";
import { DEFAULT_ICONS, actionName, qa, qaIn } from "../strings/quick-actions.js";
import { SAMPLES } from "../strings/length-samples.js";
import { st, stIn } from "../strings/settings.js";
import { Prose, SpecTable, TokenValue, lengthOf } from "./kit.jsx";
import { HALF, PORTRAIT, Terminal, titles } from "./tab-bar.jsx";
import { TABLET, TABLET_HEIGHT, column } from "./remote-kit.jsx";
import { TALL } from "./popup-menu.jsx";

// The words of a frame: Easy controls words and the app's action names.
export const qwords = (lang = "en") => ({ q: lang === "en" ? qa : (key, ...args) => qaIn(lang, key, ...args), t: lang === "en" ? st : (key, ...args) => stIn(SAMPLES, lang, key, ...args),
  a: (id) => actionName(id, lang), r: s, lang });
const EN = qwords();

// A menu item: { run: action id, name } runs an action, { menu: [items], name, note } opens a menu, and { close: true,
// name } runs Close menu. name is the item's own name when the user gave one.
const run = (id, name) => ({ run: id, name });
const confirm = (id, w) => ({ name: w.a(id), note: w.q("qa_confirm_close"), menu: [{ run: id, name: w.q("qa_confirm") }, { close: true, name: w.q("qa_cancel") }] });

// The first setup: one menu button, its menu one row per object, the closes behind a confirmation.
export function firstMenu(w = EN) {
  const kg = (k) => w.t(`keybind_group_${k}`);
  return [
    { name: kg("workspace"), group: "workspace", menu: [run("workspace.new"), confirm("workspace.close", w)] },
    { name: kg("pane"), group: "pane", menu: [run("pane.split_right"), run("pane.split_down"), confirm("pane.close", w)] },
    { name: kg("tab"), group: "tab", menu: [run("tab.new"), confirm("tab.close", w)] },
    { name: kg("surface"), group: "surface", menu: [run("surface.split_right"), run("surface.split_down"), confirm("surface.close", w)] },
  ];
}
export const firstButton = (w = EN) => ({ name: w.q("qa_menu_default", 1), icon: "list", menu: firstMenu(w) });

// Sample buttons for the bar: the request's example, then two more.
export const SAMPLE = [
  { name: actionName("pane.split_right"), icon: "split", run: "pane.split_right" },
  { name: qa("qa_menu_default", 1), icon: "layers", menu: [run("workspace.new"), run("workspace.close")] },
  { name: qa("qa_menu_default", 2), icon: "columns", menu: [run("pane.split_right"), run("pane.split_down")] },
  { name: actionName("tab.new"), icon: "terminal", run: "tab.new" },
  { name: actionName("surface.close"), icon: "close", run: "surface.close" },
];
const asBar = (list) => list.map((b) => ({ ...b, menu: Boolean(b.menu) }));

// The tab bar button width, read from its token once the page is drawn.
function useButton() {
  const [b, set] = useState(40);
  useEffect(() => { const n = lengthOf("android-tab-button-width"); if (n) set(n); }, []);
  return b;
}

// The pane at the top right with its bar. on: Easy controls. pane: the pane's width; screen: the screen's, which sets
// the slots. byPane: take the slots from the pane's width instead, for the pending split frame.
export function EasyBar({ screen = PORTRAIT, pane = screen, buttons = [firstButton()], on = true, tabs = 2, selected = 0, pressed = {}, targets, byPane = false }) {
  const button = useButton();
  const slots = slotsFor(byPane ? pane : screen, button);
  const shown = Math.min(slots, buttons.length);
  return (
    <Bar pane={pane} tabs={titles(tabs)} selected={selected} logo pressed={pressed} targets={targets} slots={on ? shown : 0}
      actions={on ? <ActionBar buttons={asBar(buttons)} slots={slots} pressed={pressed.action} moreLabel={qa("qa_more")} targets={targets} /> : null} />
  );
}

// The rows of a menu. items: the menu's items. pressed: the index of a pressed row. w: the words.
export function MenuRows({ items, pressed, w = EN }) {
  if (!items.length) return <ListPopupRow label={w.q("qa_menu_empty")} disabled />;
  return items.map((it, i) => (
    <ListPopupRow key={i} label={it.name || (it.run ? w.a(it.run) : "")} chevron={Boolean(it.menu)} quiet={it.close} pressed={pressed === i} />
  ));
}

// The merged menu of the … button. buttons: the ones it stands for, in order. A button that runs an action is one row
// with its icon; a menu button gives its menu's rows, with no icon. A rule across the width parts rows of different
// buttons; a thin inset rule parts rows of one menu.
export function MoreRows({ buttons, pressed, w = EN }) {
  const rows = [];
  buttons.forEach((b, bi) => {
    const items = b.menu || [b];
    items.forEach((it, ii) => {
      const k = `${bi}-${ii}`;
      rows.push(<ListPopupRow key={k} label={it.name || w.a(it.run)} icon={b.menu ? undefined : b.icon} indent={Boolean(b.menu)} chevron={Boolean(it.menu)} quiet={it.close}
        rule={bi > 0 && ii === 0} thin={ii > 0} pressed={pressed === k} />);
    });
  });
  return rows;
}

// A window with the bar on top and a popup open. The frame shows every row; a line under it says what the app shows
// at the real size. popup: the ListPopup's props (back, note). barPressed: what keeps its pressed ground under the scrim.
export function EasyScreen({ width = PORTRAIT, height = TALL, buttons, barPressed = {}, popup = {}, lang, children }) {
  const [real, setReal] = useState(null);
  const under = (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", background: "var(--tasty-surface-terminal-focused-bg)" }}>
      <EasyBar screen={width} buttons={buttons} pressed={barPressed} />
      <Terminal focused lines={6} style={{ flex: 1 }} />
    </div>
  );
  return (
    <div lang={lang} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", flex: "none", width: `${width}px` }}>
      <div style={{ width: `${width}px`, minHeight: `${height}px`, display: "flex", flexDirection: "column" }}>
        <ListPopup under={under} backLabel={s("page_back")} expanded onFit={setReal} {...popup}>{children}</ListPopup>
      </div>
      {real && real.rows < real.count && (
        <span style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-secondary)" }}>
          Shown in full. In the app at {width} by {height}, {real.rows} of {real.count} rows show and the list scrolls, as in the Popup menus Scrolling spec.
        </span>
      )}
    </div>
  );
}

// A screen: the pane's bar and a few terminal lines, no popup.
function BarScreen({ width = PORTRAIT, children }) {
  return (
    <div style={{ width: `${width}px`, display: "flex", flexDirection: "column", background: "var(--tasty-surface-terminal-focused-bg)", outline: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
      {children}
      <Terminal focused lines={3} />
    </div>
  );
}

// Two panes side by side, each with its own bar; the bar of Easy controls is in the right one.
function Split({ byPane }) {
  return (
    <div style={{ width: `${PORTRAIT}px`, display: "flex", outline: "var(--tasty-border-width) solid var(--tasty-border-frame)", background: "var(--tasty-surface-terminal-focused-bg)" }}>
      <div style={{ width: `${HALF}px`, borderRight: "var(--tasty-border-width) solid var(--tasty-separator)", display: "flex", flexDirection: "column" }}>
        <Bar pane={HALF} tabs={titles(1)} focused={false} />
        <Terminal lines={3} />
      </div>
      <div style={{ width: `${HALF}px`, display: "flex", flexDirection: "column" }}>
        <EasyBar screen={PORTRAIT} pane={HALF - 1} byPane={byPane} buttons={SAMPLE.slice(0, 4)} tabs={1} />
        <Terminal focused lines={3} />
      </div>
    </div>
  );
}

const first = firstButton();
const MENU = first.menu;

export function EasyControlsSection() {
  const fiveAt360 = arrange(SAMPLE, slotsFor(PORTRAIT, 40));
  return (
    <Section id="easy-controls" title="Easy controls">
      <div>
        <Spec id="easy-bar" title="Button bar">
          <Stage eager variant="column" style={column}>
            <Cluster label="Easy controls off: the bar as it was"><BarScreen><EasyBar on={false} /></BarScreen></Cluster>
            <Cluster label="On, as after a new install: one menu button beside the logo"><BarScreen><EasyBar /></BarScreen></Cluster>
            <Cluster label="Three buttons, all fit: run, menu, menu"><BarScreen><EasyBar buttons={SAMPLE.slice(0, 3)} /></BarScreen></Cluster>
            <Cluster label={`Five buttons, three slots: … then 4 and 5`}><BarScreen><EasyBar buttons={SAMPLE} /></BarScreen></Cluster>
            <Cluster label="Tablet, 840 wide: eight slots, all five fit"><BarScreen width={TABLET}><EasyBar screen={TABLET} buttons={SAMPLE} tabs={4} /></BarScreen></Cluster>
          </Stage>
          <Views>
            <View name="easy-bar-run-pressed" label="A run button pressed: it runs on release"><BarScreen><EasyBar buttons={SAMPLE.slice(0, 3)} pressed={{ action: 0 }} /></BarScreen></View>
            <View name="easy-bar-more-pressed" label="… pressed"><BarScreen><EasyBar buttons={SAMPLE} pressed={{ action: "more" }} /></BarScreen></View>
            <View name="easy-bar-disabled" label="Close surface with one surface: not available, in place"><BarScreen><EasyBar buttons={[{ ...SAMPLE[4], disabled: true }, SAMPLE[1]]} /></BarScreen></View>
            <View name="easy-bar-targets" label="Targets: each reaches below the bar, as + and the logo do"><BarScreen><EasyBar buttons={SAMPLE} targets /></BarScreen></View>
            <View name="easy-bar-many-tabs" label="Many tabs: the tabs scroll, the bar and the logo stay"><BarScreen><EasyBar buttons={SAMPLE.slice(0, 2)} tabs={6} selected={5} /></BarScreen></View>
            <View name="easy-bar-split-as-asked" label="Pending: a split, slots from the screen width (as asked). The tabs keep one cut tab"><Split /></View>
            <View name="easy-bar-split-by-pane" label="Pending: the same split, slots from the pane width (asked as an alternative)"><Split byPane /></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Place", "In the tab bar of the pane at the top right of the screen, between + (and the room after it) and the logo. Other panes' bars are unchanged"],
              ["Button", "A tab bar button: the + and logo button's width and height, its target reaching below the bar the same way, one glyph in icon-button-fg. The buttons abut each other and the logo with no gap, as + and the logo do"],
              ["Edge", "A tab-separator line on the bar's left edge, so the buttons do not read as more tabs or as +"],
              ["Run and menu", "A button that opens a menu draws a small down chevron after its glyph. A button that runs an action has the glyph alone, so a tap that runs something, such as a close, is known before the tap"],
              ["Slots", `The bar takes up to 40% of the screen width: the slots are the buttons that fit whole in it, ${slotsFor(PORTRAIT, 40)} on a 360 dp phone and ${slotsFor(TABLET, 40)} at 840 dp`],
              ["Too many", `When there are more buttons than slots, the first slot is the … button and the last slots − 1 buttons keep their places next to the logo. Five buttons in three slots: … holds ${fiveAt360.more.length}, the bar shows ${fiveAt360.shown.length}`],
              ["…", `The more glyph and no chevron; its content description is ${qa("qa_more")}. It opens the merged menu`],
              ["Tabs", "Take the room the buttons leave, between their least and most width, and scroll when they do not fit, as before"],
              ["Pressed", "overlay-active, as + and the logo. A run button runs on release; a menu button opens its menu and keeps its pressed ground under the scrim"],
              ["Not available", "An action that cannot run now, such as closing the last surface, keeps its button in place in text-disabled"],
              ["Pending: a narrow pane", "At 40% of the screen, a pane split in half keeps room for one tab cut short. Taking 40% of the pane instead leaves only the … button. Drawn both ways, decided by the open question"],
            ]} />
          <Prose k="easyBarNote" />
        </Spec>

        <Spec id="easy-menu" title="A button's menu">
          <Stage eager variant="column" style={column}>
            <Cluster label="1. The first menu: no title, its four rows open menus"><EasyScreen buttons={[first]} barPressed={{ action: 0 }}><MenuRows items={MENU} /></EasyScreen></Cluster>
            <Cluster label="2. Workspace opened in its place: the back row names it"><EasyScreen buttons={[first]} barPressed={{ action: 0 }} popup={{ back: { label: MENU[0].name } }}><MenuRows items={MENU[0].menu} /></EasyScreen></Cluster>
            <Cluster label="3. Close workspace: the description, then Confirm and Cancel"><EasyScreen buttons={[first]} barPressed={{ action: 0 }} popup={{ back: { label: MENU[0].menu[1].name }, note: MENU[0].menu[1].note }}><MenuRows items={MENU[0].menu[1].menu} /></EasyScreen></Cluster>
          </Stage>
          <Views>
            <View name="easy-menu-row-pressed" label="A row pressed"><EasyScreen buttons={[first]} barPressed={{ action: 0 }}><MenuRows items={MENU} pressed={1} /></EasyScreen></View>
            <View name="easy-menu-back-pressed" label="The back row pressed"><EasyScreen buttons={[first]} barPressed={{ action: 0 }} popup={{ back: { label: MENU[1].name, pressed: true } }}><MenuRows items={MENU[1].menu} /></EasyScreen></View>
            <View name="easy-menu-note-first" label="A first menu with a description"><EasyScreen buttons={[first]} barPressed={{ action: 0 }} popup={{ note: "Pick what to split. Closing asks first." }}><MenuRows items={MENU} /></EasyScreen></View>
            <View name="easy-menu-note-long" label="A long description: three lines, then cut"><EasyScreen buttons={[first]} barPressed={{ action: 0 }} popup={{ back: { label: MENU[0].menu[1].name }, note: "This closes the workspace with every tab and pane in it. Running programs get the hang-up signal and unsaved work in them is lost. Tap Confirm only if you are sure." }}><MenuRows items={MENU[0].menu[1].menu} /></EasyScreen></View>
            <View name="easy-menu-empty" label="A menu with no items yet"><EasyScreen buttons={[{ ...first, menu: [] }]} barPressed={{ action: 0 }}><MenuRows items={[]} /></EasyScreen></View>
            <View name="easy-menu-tablet" label="Tablet" wide><EasyScreen width={TABLET} height={TABLET_HEIGHT} buttons={[first]} barPressed={{ action: 0 }} popup={{ back: { label: MENU[1].name } }}><MenuRows items={MENU[1].menu} /></EasyScreen></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Popup", "The list popup in the middle of the window over a scrim, as every Android menu. Its width, margin, rows and scrolling are the list popup's"],
              ["Top", "No title row: a menu the user made has no name to show but the one on its button. The first menu starts with its description, or with its rows when it has none"],
              ["Description", "Body size, primary ink, inset as the rows, over a rule. It wraps to three lines and is cut at the end of the third; the menu's page shows it whole. It stays in view while the rows scroll, as a title does"],
              ["Opens a menu", "A chevron at the row's end. A tap opens that menu in the same popup, in the same place: the popup changes its rows and height and does not move to the side or stack"],
              ["Back row", "A menu opened from a row starts with a back row, one title row tall: the back glyph and the name of the row that opened it, semibold. The whole row is the target and goes one menu back. The system back does the same; a tap on the scrim closes every level"],
              ["Run", "A tap on a row that runs an action runs it and closes the popup, at any level"],
              [qa("qa_action_close_menu"), `A row that runs ${qa("qa_action_close_menu")}, such as ${qa("qa_cancel")}, closes the popup and runs nothing. Its label is in text-secondary, so it reads apart from the rows that do something; it has no glyph`],
              ["Empty", `A menu with no items shows one row, ${qa("qa_menu_empty")}, not available`],
              ["First setup", "One menu button, its icon the list glyph, named as a new menu. Its menu: Workspace, Pane, Tab and Surface, each opening that object's actions. Each close opens a menu with the description and Confirm and Cancel, made the same way a user makes one"],
            ]} />
          <Prose k="easyMenuNote" />
        </Spec>

        <Spec id="easy-more" title="The … menu">
          <Stage eager variant="column" style={column}>
            <Cluster label="Three buttons under …: run, menu, menu"><EasyScreen buttons={SAMPLE} barPressed={{ action: "more" }}><MoreRows buttons={SAMPLE.slice(0, 3)} /></EasyScreen></Cluster>
            <Cluster label="The first setup's menu button and a run button under …"><EasyScreen buttons={[first, SAMPLE[0], SAMPLE[3], SAMPLE[4]]} barPressed={{ action: "more" }}><MoreRows buttons={[first, SAMPLE[0]]} /></EasyScreen></Cluster>
            <Cluster label="A row of it opened: Pane, with the back row"><EasyScreen buttons={[first, SAMPLE[0], SAMPLE[3], SAMPLE[4]]} barPressed={{ action: "more" }} popup={{ back: { label: MENU[1].name } }}><MenuRows items={MENU[1].menu} /></EasyScreen></Cluster>
          </Stage>
          <Views>
            <View name="easy-more-pressed" label="A row pressed"><EasyScreen buttons={SAMPLE} barPressed={{ action: "more" }}><MoreRows buttons={SAMPLE.slice(0, 3)} pressed="2-1" /></EasyScreen></View>
            <View name="easy-more-two-runs" label="Two run buttons under …"><EasyScreen buttons={[SAMPLE[0], SAMPLE[3], SAMPLE[4], SAMPLE[1]]} barPressed={{ action: "more" }}><MoreRows buttons={[SAMPLE[0], SAMPLE[3]]} /></EasyScreen></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Order", "The buttons it stands for, left to right, top to bottom"],
              ["A run button", "One row: its icon, then its name"],
              ["A menu button", "Its menu's rows in their order, with no icon. A row that opens a menu has the chevron and opens it in place with a back row, as in the button's own menu. The menu's description is not shown here; it shows when the menu opens by itself"],
              ["Labels", "Every label starts at the same place: rows without an icon keep the icon's room empty, so the list reads as one column"],
              ["Rule between buttons", "menu-separator across the whole popup width, one border-width, as a group rule"],
              ["Rule inside one menu", "separator, one border-width, inset by the row inset at both sides. Lighter and shorter than the rule between buttons; borders stay 1 px, so the two differ by ink and length, not by width"],
              ["Top", "No title and no description"],
            ]} />
        </Spec>

        <Spec id="easy-icons" title="Default icons">
          <Stage eager variant="column" style={column}>
            <Cluster label="The ten icons a button can take, from vendor/icons">
              <div style={{ display: "grid", gridTemplateColumns: "repeat(5, var(--tasty-android-popup-row-height))", background: "var(--tasty-bg-app)", padding: "var(--tasty-space-md)" }}>
                {DEFAULT_ICONS.map((n) => (
                  <span key={n} title={qa(`qa_icon_${n}`)} style={{ height: "var(--tasty-android-popup-row-height)", display: "inline-flex", alignItems: "center", justifyContent: "center", color: "var(--tasty-icon-button-fg)" }}>
                    <Icon name={n} size="var(--tasty-icon-size-md)" />
                  </span>
                ))}
              </div>
            </Cluster>
          </Stage>
          <SpecTable head={["Icon", "Name", "Content description"]} mono={[1]} rows={DEFAULT_ICONS.map((n) => [<Icon name={n} size="var(--tasty-icon-size-md)" />, n, qa(`qa_icon_${n}`)])} />
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["Set", "Ten glyphs already in vendor/icons, so no icon is added: plus, a cross, the two splits, layers, a terminal, a list, a star, a rocket and the command key. They cover the actions on offer (new, close, split, workspaces, tabs) and leave a few that mean nothing in particular, for menus"],
              ["The user's SVG", "Drawn as one color: its shape is a mask in the button's ink, and the file's own colors are not used. So it follows Mocha and Latte, the pressed and disabled inks, and the contrast of every other glyph"],
              ["Size", "icon-size-md in a button and in a row, scaled to fit with its aspect kept"],
            ]} />
        </Spec>

        <Spec id="easy-values" title="Values">
          <SpecTable head={["Token", "Reads", "Value", "Sets"]} mono={[0, 1, 2]} rows={ACTION_BAR_TOKENS.map(([n, from, use]) => [n, from, <TokenValue name={n} />, use])} />
          <SpecTable head={["Part", "Ground", "Ink"]} mono={[1, 2]}
            rows={[
              ["Button glyph and chevron", "", "icon-button-fg"],
              ["Button pressed", "overlay-active", ""],
              ["Button not available", "", "text-disabled"],
              ["Bar edge", "tab-separator", ""],
              ["Menu description", "bg-panel", "text-primary"],
              ["Back row", "bg-panel", "text-primary, semibold; glyph icon-button-fg"],
              ["Close menu row", "", "text-secondary"],
              ["Rule between buttons", "menu-separator", ""],
              ["Rule inside one menu", "separator", ""],
            ]} />
          <SpecTable head={["Rule", "Value"]} rows={[["New sizes", "None. The bar reads the tab bar's tokens and the menus the list popup's"]]} />
        </Spec>
      </div>
    </Section>
  );
}

