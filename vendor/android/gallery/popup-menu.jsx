// Popup menus. On Android every menu is a list popup in the middle of the window: the tab menu a long press opens, and
// the Tasty menu the logo or Back opens. An open on-screen keyboard stays open; the popup sits in the area above it. The parts
// are ../parts/list-popup.jsx and ../parts/tab-bar.jsx. The rows and what they do are the product's; this section
// draws them.
import React from "react";
import { Cluster, Section, Spec, Stage, View, Views } from "../../gallery/parts/specimen.jsx";
import { LIST_POPUP_TOKENS, ListPopup, ListPopupHeading, ListPopupRow } from "../parts/list-popup.jsx";
import { Bar } from "../parts/tab-bar.jsx";
import { COPY } from "./copy.js";
import { Prose, SpecTable, TokenValue } from "./kit.jsx";
import { PORTRAIT, Terminal, titles } from "./tab-bar.jsx";
import { sIn, s } from "../strings/remote.js";
import { SAMPLES } from "../strings/length-samples.js";
import { st, stIn } from "../strings/settings.js";

// Screen sizes for the frames: a 360 by 640 portrait window and the same class of phone turned, 800 by 360. The keyboard
// heights are chosen for the specimen, not measured on a device.
export const TALL = 640;
export const LANDSCAPE = 800;
export const SHORT = 360;
export const KEYBOARD_PORTRAIT = 280;
export const KEYBOARD_LANDSCAPE = 200;

const COLORS = [
  ["Scrim, over the app window only", "scrim-bg", ""],
  ["Popup", "bg-panel", ""],
  ["Popup edge", "border-frame", ""],
  ["Popup lift", "shadow-modal", ""],
  ["Title", "", "text-primary, semibold"],
  ["Title's second line", "", "text-secondary, caption"],
  ["Group heading", "", "text-secondary, caption, semibold"],
  ["Title rule, group rule", "menu-separator", ""],
  ["Scroll lane", "surface-raised", ""],
  ["Lane chevron, rows that way", "", "text-secondary"],
  ["Lane chevron, that end reached", "", "text-disabled"],
  ["Lane thumb", "text-muted", ""],
  ["Row", "", "text-primary"],
  ["Row in effect (current workspace)", "", "text-primary, semibold, check in accent-primary"],
  ["Row not available", "", "text-disabled"],
  ["Row pressed", "overlay-active", "text-primary"],
];

// The tab menu. index and count place the tab in its row: the first tab cannot move left, the last cannot move right.
export function TabMenu({ index, count, pressed }) {
  return (
    <>
      <ListPopupRow label="Rename tab" pressed={pressed === "rename"} />
      <ListPopupRow label="Move left" disabled={index === 0} />
      <ListPopupRow label="Move right" disabled={index === count - 1} />
      <ListPopupRow label="Close tab" pressed={pressed === "close"} rule />
    </>
  );
}

const WORKSPACES = ["Workspace 1", "tasty", "build server", "notes", "Workspace 5", "Workspace 6", "Workspace 7", "Workspace 8"];

// The Tasty menu, in the app's order: the workspaces, the groups that act on the focused pane and surface, which show
// when a pane and a surface have focus, Close workspace, the entries that open a page over the workspace, and Quit in a
// group of its own, last. The rows are the same whatever opened the menu. pressed: "remote", "settings" or "exit". t, ts:
// the words functions of the remote table and the settings table, for a frame in another language.
export function TastyMenu({ workspaces = 3, current = 0, pane = true, surface = true, pressed, t = s, ts = st }) {
  return (
    <>
      <ListPopupHeading label="Workspaces" />
      {WORKSPACES.slice(0, workspaces).map((w, i) => <ListPopupRow key={w} label={w} current={i === current} />)}
      <ListPopupRow label="New workspace" />
      {pane && (
        <>
          <ListPopupRow label="Split pane right" rule />
          <ListPopupRow label="Split pane down" />
          <ListPopupRow label="Close pane" />
        </>
      )}
      {surface && (
        <>
          <ListPopupRow label="Split surface right" rule />
          <ListPopupRow label="Split surface down" />
          <ListPopupRow label="Close surface" />
        </>
      )}
      <ListPopupRow label="Close workspace" rule />
      <ListPopupRow label={t("menu_remote")} rule pressed={pressed === "remote"} />
      <ListPopupRow label={ts("menu_settings")} pressed={pressed === "settings"} />
      <ListPopupRow label={ts("about")} pressed={pressed === "about"} />
      <ListPopupRow label={t("menu_exit")} rule pressed={pressed === "exit"} />
    </>
  );
}

// A window: the pane's bar and its terminal under the popup, and the keyboard below when it is open.
// held: the tab held by a long press, "logo" when the logo was tapped, or null when Back opened the popup.
// sub: the title's second line.
// Outside the Scrolling spec a frame shows every row: the frame grows past the real window instead of scrolling, and a
// line under it says what the app shows at the real size. scroll: draw the app's real behaviour, for the Scrolling spec.
export function Screen({ width, height, keyboard = 0, tabs = 3, selected = 0, held = 1, title, sub, scrollTo, scroll = false, children }) {
  const [real, setReal] = React.useState(null);
  const under = (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", background: "var(--tasty-surface-terminal-focused-bg)" }}>
      <Bar pane={width} tabs={titles(tabs)} selected={selected} logo pressed={held === "logo" ? { logo: true } : { tab: held }} />
      <Terminal focused lines={6} style={{ flex: 1 }} />
    </div>
  );
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", flex: "none", width: `${width}px` }}>
      <div style={{ width: `${width}px`, minHeight: `${height}px`, display: "flex", flexDirection: "column" }}>
        <ListPopup title={title || titles(tabs)[held]} sub={sub} under={under} keyboard={keyboard} scrollTo={scrollTo} expanded={!scroll} onFit={setReal}>{children}</ListPopup>
      </div>
      {!scroll && real && real.rows < real.count && (
        <span style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-secondary)" }}>
          Shown in full. In the app at {width} by {height}, {real.rows} of {real.count} rows show and the list scrolls, as in the Scrolling spec.
        </span>
      )}
    </div>
  );
}

// The Tasty menu as Back opens it over the workspace: the same rows, no pressed logo, and under the title what going back
// once more does.
const inLang = (lang) => ({ t: (key, ...args) => sIn(SAMPLES, lang, key, ...args), ts: (key, ...args) => stIn(SAMPLES, lang, key, ...args) });
function BackMenu({ width = PORTRAIT, height = TALL, lang = "en", pressed, ...screen }) {
  const { t, ts } = inLang(lang);
  return <div lang={lang}><Screen width={width} height={height} held={null} title="Tasty" sub={t("menu_exit_hint")} {...screen}><TastyMenu workspaces={2} pressed={pressed} t={t} ts={ts} /></Screen></div>;
}
const MENU_LANGS = [["en", "English"], ["ja", "Japanese"], ["ko", "Korean"], ["zh-Hans", "Simplified Chinese"]];

// Scroll positions for the lane states, in px from the top of a list of 48 high rows: snapped, so whole rows.
const SCROLL_STATES = [[0, "At the top: rows below"], [192, "In the middle: rows above and below"], [100000, "At the end: rows above"]];
const column = { overflowX: "auto", flexWrap: "nowrap" };

export function PopupMenuSection() {
  return (
    <Section id="popup-menu" title="Popup menus">
      <div>
        <Spec id="popup-tab-menu" title="Tab menu, by long press" when={COPY.popupTabMenuWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="1. Finger down on a tab: the tab takes the pressed ground"><Bar pane={PORTRAIT} tabs={titles(3)} logo pressed={{ tab: 1 }} /></Cluster>
            <Cluster label="2. Long press reached: one haptic tick, and the popup opens. A middle tab: every row available"><Screen width={PORTRAIT} height={420}><TabMenu index={1} count={3} /></Screen></Cluster>
          </Stage>
          <Views>
            <View name="popup-tab-first" label="First tab: Move left not available"><Screen width={240} height={340} held={0}><TabMenu index={0} count={3} /></Screen></View>
            <View name="popup-tab-last" label="Last tab: Move right not available"><Screen width={240} height={340} held={2} selected={2}><TabMenu index={2} count={3} /></Screen></View>
            <View name="popup-tab-only" label="Only tab: neither move available"><Screen width={240} height={340} tabs={1} held={0}><TabMenu index={0} count={1} /></Screen></View>
            <View name="popup-tab-pressed" label="Row pressed"><Screen width={240} height={340}><TabMenu index={1} count={3} pressed="close" /></Screen></View>
            <View name="popup-tab-long-title" label="Long title"><Screen width={240} height={340} tabs={6} held={5}><TabMenu index={5} count={6} /></Screen></View>
          </Views>
          <Prose k="popupTabMenuNote" />
        </Spec>
        <Spec id="popup-tasty-menu" title="Tasty menu, from the logo" when={COPY.popupTastyMenuWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="Logo tapped: three workspaces, a focused pane and surface"><Screen width={PORTRAIT} height={TALL} held="logo" title="Tasty"><TastyMenu /></Screen></Cluster>
            <Cluster label="Eight workspaces"><Screen width={PORTRAIT} height={TALL} held="logo" title="Tasty"><TastyMenu workspaces={8} current={1} /></Screen></Cluster>
          </Stage>
          <Prose k="popupTastyMenuNote" />
        </Spec>
        <Spec id="popup-back-menu" title="Tasty menu, from Back" when={COPY.popupBackMenuWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="Back over the workspace: the same rows, and under the title what Back does next"><BackMenu /></Cluster>
            <Cluster label="From the logo: no second line, as Back only closes this one"><Screen width={PORTRAIT} height={TALL} held="logo" title="Tasty"><TastyMenu workspaces={2} /></Screen></Cluster>
            <Cluster label={`${s("menu_exit")} pressed`}><BackMenu pressed="exit" /></Cluster>
          </Stage>
          <Stage eager variant="column" style={column}>
            {MENU_LANGS.map(([lang, name]) => <Cluster key={lang} label={`${name}, 320 dp wide`}><BackMenu width={320} lang={lang} /></Cluster>)}
          </Stage>
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["Opens", "Back over the workspace with nothing open on top, whatever surface has focus: a terminal, Explorer or a viewer. The logo does not take its pressed ground"],
              ["Rows", "The same rows in the same order as from the logo"],
              [s("menu_exit"), "Last, in a group of its own, so it never sits beside a row tapped often. An ordinary row: no glyph, no danger ink. It ends the app at once, with no question, from either menu"],
              ["Second line", `${s("menu_exit_hint")}: caption, text-secondary, inside the title row's height. Only in the menu Back opened. It is in the title and not on the ${s("menu_exit")} row because the title stays while the rows scroll, and on a phone that row is often out of view`],
              ["Back", `In the menu Back opened: ends the app, as the ${s("menu_exit")} row does. In the menu the logo opened: closes the menu`],
              ["Closing it", "A tap on the scrim, in both"],
            ]} />
          <Prose k="popupBackMenuNote" />
        </Spec>
        <Spec id="popup-keyboard" title="With the on-screen keyboard open" when={COPY.popupKeyboardWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label={`Portrait ${PORTRAIT} by ${TALL}, keyboard ${KEYBOARD_PORTRAIT}: tab menu`}><Screen width={PORTRAIT} height={TALL} keyboard={KEYBOARD_PORTRAIT}><TabMenu index={1} count={3} /></Screen></Cluster>
            <Cluster label={`Portrait ${PORTRAIT} by ${TALL}, keyboard ${KEYBOARD_PORTRAIT}: Tasty menu`}><Screen width={PORTRAIT} height={TALL} keyboard={KEYBOARD_PORTRAIT} held="logo" title="Tasty"><TastyMenu /></Screen></Cluster>
            <Cluster label={`Landscape ${LANDSCAPE} by ${SHORT}, keyboard ${KEYBOARD_LANDSCAPE}: tab menu`}><Screen width={LANDSCAPE} height={SHORT} keyboard={KEYBOARD_LANDSCAPE} tabs={4}><TabMenu index={1} count={4} /></Screen></Cluster>
            <Cluster label={`Landscape ${LANDSCAPE} by ${SHORT}, keyboard ${KEYBOARD_LANDSCAPE}: Tasty menu`}><Screen width={LANDSCAPE} height={SHORT} keyboard={KEYBOARD_LANDSCAPE} tabs={4} held="logo" title="Tasty"><TastyMenu /></Screen></Cluster>
          </Stage>
          <Prose k="popupKeyboardNote" />
        </Spec>
        <Spec id="popup-scroll" title="Scrolling" when={COPY.popupScrollWhen}>
          <div data-scroll-specimen="">
            <Stage eager variant="column" style={column}>
              {SCROLL_STATES.map(([to, label]) => (
                <Cluster key={label} label={label}><Screen scroll width={PORTRAIT} height={TALL} keyboard={KEYBOARD_PORTRAIT} held="logo" title="Tasty" scrollTo={to}><TastyMenu workspaces={8} current={1} /></Screen></Cluster>
              ))}
              <Cluster label="A phone on its side with the keyboard open: one row fits, and the list opens at the first workspace, as the heading cannot be picked"><Screen scroll width={LANDSCAPE} height={SHORT} keyboard={KEYBOARD_LANDSCAPE} tabs={4} held="logo" title="Tasty"><TastyMenu /></Screen></Cluster>
              <Cluster label="Every row fits: no lane"><Screen scroll width={PORTRAIT} height={TALL} keyboard={KEYBOARD_PORTRAIT}><TabMenu index={1} count={3} /></Screen></Cluster>
            </Stage>
            <Prose k="popupScrollNote" />
          </div>
        </Spec>
        <Spec id="popup-values" title="Values" when={COPY.popupValuesWhen}>
          <SpecTable head={["Android token", "Reads", "Value", "Sets"]} mono={[0, 1, 2]}
            rows={LIST_POPUP_TOKENS.map(([name, from, use]) => [name, from, <TokenValue name={name} />, use])} />
          <SpecTable head={["Part", "Ground", "Ink"]} mono={[1, 2]} rows={COLORS} />
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["Which menus", "Every menu on Android: a long press on a tab, the logo, and Back over the workspace"],
              ["Opens", "Long press: when the long press is reached, with one haptic tick. The pressed target keeps its pressed ground while the popup is open. Logo: on tap. Back: at once, with no pressed target"],
              ["Where", "Middle of the app window area that is free, over a scrim. Never at the finger"],
              ["On-screen keyboard", "Stays open and is not pushed away, unless there is no room for a single row (Short area). The scrim stops at the keyboard, and the popup centres in the area above it"],
              ["Width", "android-popup-max-width, or the free width less two margins when that is narrower"],
              ["Height", "The title and a whole number of rows: as many as fit in the free height less two margins, at most all of them. The title stays and the rows scroll"],
              ["Whole rows", "Every list item is one row unit, the Workspaces heading included. A group rule sits on the top edge of its first row and adds no height. Scrolling comes to rest on row edges, so no row is ever shown in part"],
              ["Rows out of view", "A scroll lane at the right of the list, android-popup-lane-width wide: a chevron at each end, lit in text-secondary when rows lie that way and text-disabled at that end, and a thumb between them. Shown the whole time the list can scroll. The rows give up the lane width; nothing covers a row"],
              ["Short area", "The same rules at every size, at least one whole row. The keyboard, the window and the font scale are the user's and stay as they are. When the title, the description and one row do not fit together, the description is left out; then the margin over and under the popup shrinks as far as that row needs; then the title row is left out. Each comes back when there is room. The other rows are reached by scrolling, with the lane. A row that stays under the list, such as New workspace, never gives way. When the popup's border, one row of the list and that row, when there is one, do not fit, the on-screen keyboard closes and the popup takes the room: under 50 dp, or under 98 dp with a row under the list. It does not open again by itself"],
              ["Opens at", "The top of the list. When no row in view there can be picked, as with a heading or rows not available in a short area, it opens just far enough down to show the first one that can. Scrolling up reaches what is above. A list that opens with a certain row in view, such as the workspace on screen, keeps to that. When the height changes while the list is open, as the window turns or the keyboard opens, it stays where it is; only when no row that can be picked is left in view does it move as if it opened now"],
              ["Title", "What was pressed: the tab title, or Tasty for the logo and for Back. One line, ellipsis at the end. No close button. A second line in caption size only in the Tasty menu Back opened"],
              ["Rows", "Full popup width, one line each, ellipsis at the end. A rule separates groups. A heading names a group when its rows are names, such as Workspaces"],
              ["Row not available", "Shown in place in text-disabled and not tappable. Never hidden, so rows keep their place"],
              ["Row in effect", "Semibold label and a check at the end, such as the workspace on screen"],
              ["Choosing", "A tap on a row runs it and closes the popup. Lifting the finger from the long press chooses nothing"],
              ["Closing without a choice", "A tap on the scrim, or the system back. In the Tasty menu that Back opened, Back ends the app instead, and the title's second line says so"],
              ["Under the scrim", "Inert while the popup is open"],
            ]} />
          <Prose k="popupValuesNote" />
        </Spec>
      </div>
    </Section>
  );
}
