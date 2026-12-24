// Rename tab: the input popup that Rename tab in the tab menu opens. The part is ../parts/input-popup.jsx. What renaming
// does is the product's; this section draws the popup, its states, and how it closes.
import React from "react";
import { Cluster, Section, Spec, Stage, View, Views } from "../../gallery/parts/specimen.jsx";
import { InputPopup, PopupActions, PopupButton, PopupField } from "../parts/input-popup.jsx";
import { Bar } from "../parts/tab-bar.jsx";
import { COPY } from "./copy.js";
import { Prose, SpecTable } from "./kit.jsx";
import { KEYBOARD_LANDSCAPE, KEYBOARD_PORTRAIT, LANDSCAPE, SHORT, Screen, TALL, TabMenu } from "./popup-menu.jsx";
import { KeysPage, LeavePopup, words } from "./keybindings.jsx";
import { ConfirmBody, OverPage } from "./remote-kit.jsx";
import { PORTRAIT, Terminal, titles } from "./tab-bar.jsx";

const NAME = titles(3)[1];
const LONG = "ssh build-host -- tail -f /var/log/tasty/agent-session-2026-11-18.log";

// The rename popup over a window: the pane's bar, with the tab being renamed held, and its terminal under the scrim.
// Outside a scroll specimen the frame shows the whole popup, and a line under it says when the app's free area is
// shorter than the popup. field: props for PopupField. ok: the Rename button's state. short: as the app draws it in
// this height, for a scroll specimen.
function RenameScreen({ width, height, keyboard = 0, field = { value: NAME, selected: true }, ok = {}, cancel = {}, short = false, scrollTo }) {
  const [real, setReal] = React.useState(null);
  const under = (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", background: "var(--tasty-surface-terminal-focused-bg)" }}>
      <Bar pane={width} tabs={titles(3)} logo pressed={{ tab: 1 }} />
      <Terminal focused lines={6} style={{ flex: 1 }} />
    </div>
  );
  const empty = !field.value || !field.value.trim();
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", flex: "none", width: `${width}px` }}>
      <div style={{ width: `${width}px`, minHeight: `${height}px`, display: "flex", flexDirection: "column" }}>
        <InputPopup title="Rename tab" under={under} keyboard={keyboard} expanded={!short} short={short} scrollTo={scrollTo} onFit={setReal}
          actions={<><PopupButton label="Cancel" {...cancel} /><PopupButton label="Rename" primary disabled={empty} {...ok} /></>}>
          <PopupField placeholder="Tab name" {...field} />
        </InputPopup>
      </div>
      {real && !real.fits && !short && (
        <span style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-secondary)" }}>
          Shown in full. In the app at {width} by {height}, the popup is taller than the space above the keyboard, and parts of it give way, as Short areas shows.
        </span>
      )}
    </div>
  );
}

const COLORS = [
  ["Popup, title, scrim", "as the list popup", ""],
  ["Field", "input-bg", "input-fg"],
  ["Field edge, focused", "input-border-focus, with a 1 px ring of the same", ""],
  ["Placeholder", "", "input-placeholder"],
  ["Selected text", "selection-bg", "text-on-active"],
  ["Caret (the system's)", "text-primary", ""],
  ["Rename", "button-primary-bg", "button-primary-fg"],
  ["Rename, not available", "state-disabled-fill, state-disabled-border", "state-disabled-fg"],
  ["Cancel", "", "text-primary"],
  ["Button pressed", "overlay-active over its fill", ""],
  ["Keyboard focus", "focus-ring-width ring in border-focus", ""],
];

const w = words();
const SMALL = 320;

// The buttons of the Keybindings question alone, as wide as a popup in a window of the given width leaves them.
function ButtonsAlone({ window, textScale }) {
  return (
    <div style={{ boxSizing: "border-box", flex: "none", width: `calc(${window}px - 2 * var(--tasty-android-popup-margin))`, padding: "var(--tasty-android-popup-padding-x)",
      background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", fontFamily: "var(--tasty-font-ui)" }}>
      <PopupActions textScale={textScale}><PopupButton label={w.t("btn_discard")} /><PopupButton label={w.r("btn_cancel")} /><PopupButton label={w.z("layout_to_spare")} primary /></PopupActions>
    </div>
  );
}

// Name, label, and the height over the keyboard in dp.
const SHORT_AREAS = [
  ["popup-short-insets", "The margin is gone and the insets shrink", 180],
  ["popup-short-title", "The title row is left out, and the insets are whole again", 150],
  ["popup-short-tight", "About what a phone 411 dp high on its side leaves: the insets shrink, and the field and both buttons are there", 122],
  ["popup-short-least", "The least that holds the field and both buttons", 110],
  ["popup-short-scroll", "The buttons do not fit whole, so they are reached by scrolling", 100],
  ["popup-short-field", "The least that holds the field: the inset over it is scrolled away", 50],
];

const column = { overflowX: "auto", flexWrap: "nowrap" };

export function RenameSection() {
  return (
    <Section id="rename-tab" title="Rename tab">
      <div>
        <Spec id="rename-open" title="Opening" when={COPY.renameOpenWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="1. Tab menu: Rename tab pressed"><Screen width={PORTRAIT} height={420}><TabMenu index={1} count={3} pressed="rename" /></Screen></Cluster>
            <Cluster label="2. The popup opens with the current name, all of it selected"><RenameScreen width={PORTRAIT} height={420} /></Cluster>
          </Stage>
          <Prose k="renameOpenNote" />
        </Spec>
        <Spec id="rename-states" title="States" when={COPY.renameStatesWhen}>
          <Views>
            <View name="rename-typing" label="Typing: the selection is replaced"><RenameScreen width={240} height={300} field={{ value: "build", caret: "end" }} /></View>
            <View name="rename-empty" label="Empty: Rename not available"><RenameScreen width={240} height={300} field={{ value: "", caret: "end" }} /></View>
            <View name="rename-spaces" label="Spaces only: counts as empty"><RenameScreen width={240} height={300} field={{ value: "   ", caret: "end" }} /></View>
            <View name="rename-long" label="Long name: the field scrolls with the caret"><RenameScreen width={240} height={300} field={{ value: LONG, caret: "end" }} /></View>
            <View name="rename-focus" label="Hardware keyboard: Tab to Rename"><RenameScreen width={240} height={300} field={{ value: "build", focused: false }} ok={{ focused: true }} /></View>
            <View name="rename-pressed" label="Rename pressed"><RenameScreen width={240} height={300} field={{ value: "build", caret: "end" }} ok={{ pressed: true }} /></View>
          </Views>
          <Prose k="renameStatesNote" />
        </Spec>
        <Spec id="rename-keyboard" title="With the on-screen keyboard open" when={COPY.renameKeyboardWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label={`Portrait ${PORTRAIT} by ${TALL}, keyboard ${KEYBOARD_PORTRAIT}`}><RenameScreen width={PORTRAIT} height={TALL} keyboard={KEYBOARD_PORTRAIT} field={{ value: "build", caret: "end" }} /></Cluster>
            <Cluster label={`Landscape ${LANDSCAPE} by ${SHORT}, keyboard ${KEYBOARD_LANDSCAPE}`}><RenameScreen width={LANDSCAPE} height={SHORT} keyboard={KEYBOARD_LANDSCAPE} field={{ value: "build", caret: "end" }} /></Cluster>
          </Stage>
          <Prose k="renameKeyboardNote" />
        </Spec>
        <Spec id="popup-short" title="Short areas">
          <div data-scroll-specimen="">
            <Views>
              {SHORT_AREAS.map(([name, label, free]) => <View key={name} name={name} label={`${free} dp over the keyboard. ${label}`} wide><RenameScreen short width={LANDSCAPE} height={free + KEYBOARD_LANDSCAPE} keyboard={KEYBOARD_LANDSCAPE} field={{ value: "build", caret: "end" }} /></View>)}
            </Views>
          </div>
          <SpecTable head={["Height over the keyboard", "With no reason", "With a reason on one line"]}
            rows={[
              ["Everything, with the whole margin", "226 dp or more", "245 dp or more"],
              ["The margin over and under the popup shrinks, 16 to 0", "194 to 226", "213 to 245"],
              ["The insets over the field, over the buttons and under them shrink, 16 to 4 each", "158 to 194", "177 to 213"],
              ["The title row is left out. The margin and the insets come back as far as there is room, and shrink again in the same order", "110 to 158", "129 to 177"],
              ["The field, its reason and the buttons scroll as one, with the lane", "Under 110", "Under 129"],
            ]} />
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Where it applies", "Every popup with a field to type in: the names of a tab, a workspace, a layout, a host, a key, a button, a slot and this device, a button's description, a user name, a path, a command, and the password, passphrase and sign-in questions of SSH. Not a list popup, which has its own rule (Popup menus, Values), and not a popup with words and buttons only, whose words scroll under its title"],
              ["What decides", "The height of the area, with or without a keyboard, against the measured height of the popup. The dp above are for one field and two buttons in a row at the system's text size of 100%. Larger text, stacked buttons, a reason on more lines or words over the field move them by what they add. A reason on one line adds 19.4 dp, which the table rounds to 19. What a phone leaves over the keyboard differs with the Android version too, as the status bar is not of one height"],
              ["What stays", "The field and the reason under it. A reason is never left out, shortened or put anywhere else. A hint under the field, such as who can see a device's name, is kept in the same way. When the reason or the hint is too long for the area, the field is whole at the top, then as many whole lines as fit, and the rest is reached by scrolling"],
              ["Opens at", "The top, or just far enough down that the focused field and its reason are whole in view. The same place is taken when a reason appears or changes, when focus moves to another field, and after the action key while the confirming button is not available. The inset over the field scrolls away as well, so from 50 dp up the field is whole. Otherwise it stays where the user scrolled it"],
              ["Where it rests", "Where it opens and at the very end, no line, field or button is cut. The height is set where it opens: when the buttons do not fit whole under the field, the popup ends under the last whole part, and the lane says that there is more. It keeps that height while it is scrolled, so in a very low area there may be no place in between where every part in view is whole, as after scrolling back to the words over the field. It rests where nothing is cut when there is such a place near, and otherwise part of a line, the field or a button may be out of view there. Every part can be reached by scrolling"],
              ["The buttons", "Reached by scrolling, or by Tab on a hardware keyboard, which brings the focused one into view. Without them in view, the action key confirms, and a tap outside the popup or the system back cancels"],
              ["The action key of the on-screen keyboard", "The same as that popup's confirming button. While the button is available, it does what a tap on it does, also with an empty field: an empty button name or description, device name or answer to SSH can be confirmed. While the button is not available, it changes nothing: the popup, the text and the keyboard stay, with the reason in view when there is one. In an SSH question with several fields it goes to the next field, and confirms in the last one"],
              ["The keyboard", "Stays open at every height. A list popup closes it when not even one row fits; a popup with a field does not, as it is there to be typed in. Under 50 dp not even the field is whole, and the user changes the keyboard or the window"],
              ["While it is open", "The parts come and go with the height, as the keyboard opens or the window turns. The field keeps its focus, its text and its selection"],
            ]} />
        </Spec>
        <Spec id="popup-buttons" title="Buttons that do not fit in a row">
          <Stage eager variant="column" style={column}>
            <Cluster label={`A window ${SMALL} wide: three buttons fit in a row`}><LeavePopup width={SMALL} height={480} /></Cluster>
            <Cluster label={`Two long labels in a window ${SMALL} wide: stacked`}><OverPage width={SMALL} height={480} title={w.h("hub_no_key")} page={<KeysPage />} actions={<><PopupButton label={w.h("hub_open_again")} /><PopupButton label={w.h("hub_recover")} primary /></>}><ConfirmBody text={w.h("hub_recover_new_body")} /></OverPage></Cluster>
            <Cluster label="Three buttons in a window 240 wide"><LeavePopup width={240} height={420} /></Cluster>
            <Cluster label={`The buttons alone, ${SMALL} wide, the system's text at 200%: a label on two lines`}><ButtonsAlone window={SMALL} textScale={2} /></Cluster>
          </Stage>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Where it applies", "Every popup with buttons. It is the button part's own rule, not one popup's"],
              ["In a row", "While every label fits on one line with the buttons side by side: right-aligned, android-popup-padding-x inside each button and space-sm between them"],
              ["Stacked", "When they do not fit, all of them, never some. Each is as wide as the popup less its insets, its label in the middle, with space-sm between them"],
              ["Order", "The row's, from the bottom up: the confirming button is on top and Cancel is under it. With three, such as Save, Cancel, Discard. Tab goes from the top down"],
              ["What decides", "The measured width of the labels, in the app's language and at the system's text size. Not the window's width"],
              ["A label wider than the button", "Wraps between words, onto as many lines as it needs. The button grows, with space-sm over and under the text, and is never less than android-popup-row-height. A label is never cut and never ends in …"],
              ["The popup", "Its width and insets stay. It gets taller and stays in the middle of the free area"],
            ]} />
        </Spec>
        <Spec id="rename-rules" title="Rules" when={COPY.renameRulesWhen}>
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["Opens", "From Rename tab in the tab menu. The tab menu closes, and the tab keeps its pressed ground under the scrim"],
              ["Where", "As every Android popup: the middle of the free area above any open keyboard, over a scrim. The keyboard is neither opened nor closed by Tasty"],
              ["Title", "Rename tab"],
              ["Field", "One line, a row unit tall, the full popup width less the insets. Takes focus when the popup opens"],
              ["First value", "The tab's current name as the tab shows it, all of it selected, so typing replaces it and an arrow key keeps it"],
              ["Long name", "The field scrolls sideways with the caret; nothing wraps"],
              ["Empty", "A field with no character but spaces counts as empty: the placeholder Tab name shows when it has no character at all, and Rename is shown but not available"],
              ["Rename", "Tap Rename, or Enter on a hardware keyboard or the on-screen keyboard's action key, renames the tab and closes the popup. While the field is empty, Enter does nothing and the popup and the keyboard stay"],
              ["Cancel", "Tap Cancel, Esc on a hardware keyboard, the system back, or a tap on the scrim closes the popup and keeps the old name"],
              ["Buttons", "Right-aligned, Cancel then Rename, each a row unit tall. Labels that do not fit in a row stack the buttons, as above. Tab and Shift+Tab move keyboard focus between the field, Cancel and Rename"],
              ["A short area", "The margin, the insets and the title row give way, in that order, and then the rest scrolls, as Short areas says"],
            ]} />
          <SpecTable head={["Part", "Ground", "Ink"]} mono={[1, 2]} rows={COLORS} />
          <Prose k="renameRulesNote" />
        </Spec>
      </div>
    </Section>
  );
}
