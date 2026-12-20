// Layout and screen sizes: Settings › Layout, where each size the window has had keeps its own bars, Easy controls and floating
// keys; one size's page; a bar's page; and the popup a new size opens. What counts as the same size, and what a new one
// starts with, is the product's; this section draws the pages and the popup. The bars are drawn in bars.jsx.
import React from "react";
import { Cluster, Section, Spec, Stage, View, Views } from "../../gallery/parts/specimen.jsx";
import { BAY, EDGES, ScreenPicture, barOf } from "../parts/bay.jsx";
import { padSize } from "../parts/floating-keys.jsx";
import { InputPopup, PopupButton } from "../parts/input-popup.jsx";
import { ListPopupRow } from "../parts/list-popup.jsx";
import { GroupHeading, ListRow, RowButton, RowValue } from "../parts/list-row.jsx";
import { Mark } from "../parts/mark.jsx";
import { PageFrame } from "../parts/page-frame.jsx";
import { RowSwitch } from "../parts/switch.jsx";
import { BayScreen, WorkspaceList, bar, defaultsFor, setup } from "./bars.jsx";
import { ActionList, ButtonPage } from "./easy-buttons.jsx";
import { FIRST } from "./floating-keys.jsx";
import { SpecTable, TokenValue } from "./kit.jsx";
import { GroupPage, TextBlock, words } from "./keybindings.jsx";
import { KEYBOARD_PORTRAIT, LANDSCAPE, SHORT, TALL } from "./popup-menu.jsx";
import { PORTRAIT } from "./tab-bar.jsx";
import { ConfirmBody, OverPage, Phone, TABLET, TABLET_HEIGHT, column } from "./remote-kit.jsx";
import { AccessibilityPage, SettingsPage } from "./settings.jsx";

const EN = words();

// Sample sizes. name: the string of its orientation, with split screen when the system shows two apps. uses: other sizes
// that use its settings.
const size = (name, width, height, s, uses = []) => ({ name, width, height, setup: s, uses });
const PLAIN = defaultsFor({ width: PORTRAIT, height: TALL });
const HALF = { name: "size_landscape_split", width: 360, height: 312 };
const LAND = { name: "size_landscape", width: LANDSCAPE, height: SHORT };
const SIDE = setup({ left: bar(["logo", "workspaces"]) }, { pad: false });
const SIZES = [
  size("size_portrait", PORTRAIT, TALL, PLAIN, [HALF]),
  size("size_landscape", LANDSCAPE, SHORT, SIDE),
];
const ONE = [size("size_portrait", PORTRAIT, TALL, PLAIN)];
const TABLET_SIZES = [
  size("size_landscape", TABLET, TABLET_HEIGHT, setup({ left: bar(["logo", "workspaces"], "medium"), bottom: bar(["buttons"]) }, { pad: false })),
  size("size_portrait", TABLET_HEIGHT, TABLET, PLAIN),
  size("size_portrait_split", TABLET / 2, TABLET_HEIGHT, PLAIN, [{ name: "size_landscape_split", width: TABLET_HEIGHT, height: TABLET / 2 }]),
];

// A size's numbers, in dp with no unit, the same in every language, kept on one line by no-break spaces; and its name with them.
export const dims = (z) => `${z.width}\u00a0×\u00a0${z.height}`;
const named = (z, w) => w.z("size_named", w.z(z.name), dims(z));
const same = (a, b) => a.width === b.width && a.height === b.height;
const padOf = { ...padSize(FIRST.rows, FIRST.cols), right: true };

// Settings › Layout. sizes: the ones with their own settings. now: the size the window has. inUse: the index of the
// one whose settings are on screen. pressed: an index or "add".
export function SizesPage({ sizes = SIZES, inUse = 0, now = sizes[inUse], pressed, w = EN }) {
  const own = sizes.some((z) => same(z, now));
  return (
    <PageFrame title={w.z("size_title")}>
      <TextBlock>{w.z("size_note")}</TextBlock>
      {sizes.map((z, i) => (
        <ListRow key={i} name={w.z(z.name)} detail={z.uses.length ? w.z("size_also", z.uses.length, dims(z)) : dims(z)} chevron pressed={pressed === i}
          end={i === inUse ? <Mark tone="info" glyph={false} pressed={pressed === i}>{w.z("size_now")}</Mark> : null} />
      ))}
      <ListRow icon="plus" name={w.z("size_add")} detail={named(now, w)} rule disabled={own} reason={w.z("size_add_done")} pressed={pressed === "add"} />
    </PageFrame>
  );
}

const atDefaults = (z) => JSON.stringify(z.setup) === JSON.stringify(defaultsFor(z));
const TALLER = { name: "size_portrait", width: 400, height: 720 };
const widgetName = (id, w) => (id === "buttons" ? w.t("a11y_easy") : w.z(`bay_${id}`));
const barDetail = (b, w) => (b?.on ? (b.widgets.length ? b.widgets.map((id) => widgetName(id, w)).join(" · ") : w.z("bay_none")) : undefined);

// One size's page. z: the size. inUse: its settings are on screen. now: the size the window has. toggles: a button shows or
// hides the floating keys. pressed: an edge, "easy", "list", "pad", "use-<i>", "reset" or "remove".
export function SizePage({ z = SIZES[0], inUse = false, now, buttons = 1, toggles = false, pressed, w = EN }) {
  const where = barOf(z.setup, "buttons");
  return (
    <PageFrame title={w.z(z.name)} sub={dims(z)}>
      <div style={{ flex: "none", display: "flex", justifyContent: "center", padding: "var(--tasty-space-lg) var(--tasty-android-popup-padding-x)" }}>
        <ScreenPicture screen={z} setup={z.setup} buttons={buttons} pad={padOf} label={named(z, w)} />
      </div>
      <GroupHeading label={w.z("size_bars_heading")} rule />
      {EDGES.map((e) => <ListRow key={e} name={w.z(`bay_${e}`)} detail={barDetail(z.setup.bars[e], w)} chevron pressed={pressed === e} end={<RowValue pressed={pressed === e}>{w.t(z.setup.bars[e]?.on ? "value_on" : "value_off")}</RowValue>} />)}
      <GroupHeading label={w.z("size_show_heading")} rule />
      <ListRow name={w.t("a11y_easy")} detail={where ? w.z(`bay_${where}`) : w.z("size_in_tab_bar")} pressed={pressed === "easy"} end={<RowSwitch on={z.setup.easy} />} />
      <ListRow name={w.z("size_list")} detail={w.z("size_in_tab_bar")} pressed={pressed === "list"} end={<RowSwitch on={z.setup.list} />} />
      <ListRow name={w.p("pad_name")} detail={toggles ? w.z("size_action_turns") : w.p("pad_detail")} pressed={pressed === "pad"} end={<RowSwitch on={z.setup.pad} />} />
      {z.uses.length > 0 && <GroupHeading label={w.z("size_shared_heading")} rule />}
      {z.uses.map((u, i) => <ListRow key={i} name={w.z(u.name)} detail={dims(u)} pressed={pressed === `use-${i}`} end={now && same(now, u) ? <Mark tone="info" glyph={false}>{w.z("size_now")}</Mark> : null} />)}
      <ListRow name={w.z("size_reset")} rule disabled={atDefaults(z)} reason={w.z("size_reset_done")} pressed={pressed === "reset"} />
      <ListRow name={w.z("size_remove")} disabled={inUse} reason={w.z("size_remove_now")} pressed={pressed === "remove"} />
    </PageFrame>
  );
}

// The list a size under Also used on opens.
function UseList({ pressed, w = EN }) {
  return (
    <OverPage kind="list" lang={w.lang} title={named(HALF, w)} page={<SizePage inUse pressed="use-0" w={w} />}>
      <ListPopupRow label={w.z("size_own")} pressed={pressed === "own"} />
      <ListPopupRow label={w.z("size_forget")} pressed={pressed === "forget"} />
    </OverPage>
  );
}

function RemoveSize({ w = EN }) {
  const z = SIZES[1];
  return (
    <OverPage lang={w.lang} title={w.z("size_remove_title", named(z, w))} page={<SizePage z={z} pressed="remove" w={w} />}
      actions={<><PopupButton label={w.r("btn_cancel")} /><PopupButton label={w.q("qa_remove")} primary /></>}>
      <ConfirmBody text={w.z("size_remove_body")} />
    </OverPage>
  );
}

function ResetSize({ z = SIZES[1], w = EN }) {
  const text = z.uses.length ? `${w.z("size_reset_body")}${w.lang === "ja" || w.lang === "zh-Hans" ? "" : " "}${w.z("size_reset_shared")}` : w.z("size_reset_body");
  return (
    <OverPage lang={w.lang} title={w.z("size_reset_title", named(z, w))} page={<SizePage z={z} pressed="reset" w={w} />}
      actions={<><PopupButton label={w.r("btn_cancel")} /><PopupButton label={w.p("pad_reset_ok")} primary /></>}>
      <ConfirmBody text={text} />
    </OverPage>
  );
}

// A bar's page. z: the size it belongs to. pressed: "use", "width", an index, "more-<i>" or "add".
export function BarPage({ z = SIZES[1], edge = "left", pressed, w = EN }) {
  const b = z.setup.bars[edge] || { on: false, width: "narrow", widgets: [] };
  const side = edge === "left" || edge === "right";
  const hidden = (id) => id === "buttons" && !z.setup.easy;
  return (
    <PageFrame title={w.z(`bay_${edge}`)} sub={named(z, w)}>
      <ListRow name={w.z("bay_use")} pressed={pressed === "use"} end={<RowSwitch on={b.on} />} />
      {side && <ListRow name={w.z("bay_width")} pressed={pressed === "width"} end={<RowValue pressed={pressed === "width"}>{w.z(`bay_${b.width}`)}</RowValue>} />}
      <GroupHeading label={w.z("bay_widgets")} rule />
      {b.widgets.map((id, i) => (
        <ListRow key={id} name={widgetName(id, w)} disabled={!b.on || hidden(id)} reason={b.on ? w.z("bay_hidden") : undefined}
          end={<RowButton icon="more" label={w.q("qa_row_actions")} disabled={!b.on} pressed={pressed === `more-${i}`} />} />
      ))}
      <ListRow icon="plus" name={w.z("bay_add")} disabled={!b.on} reason={w.z("bay_off_reason")} pressed={pressed === "add"} />
    </PageFrame>
  );
}

// A sidebar's Width list. The other sidebar counts: a step that leaves the workspace too little is not available.
function WidthList({ z = SIZES[1], edge = "left", w = EN }) {
  const other = z.setup.bars[edge === "left" ? "right" : "left"];
  const left = z.width - (other?.on ? BAY[other.width] + BAY.line : 0);
  const fits = (step) => left - BAY[step] - BAY.line >= BAY.min;
  const steps = ["narrow", "medium", "wide"];
  return (
    <OverPage kind="list" lang={w.lang} title={w.z("bay_width")} sub={steps.every(fits) ? undefined : w.z("bay_width_limit")} page={<BarPage z={z} edge={edge} pressed="width" w={w} />}>
      {steps.map((step) => <ListPopupRow key={step} label={w.z(`bay_${step}`)} current={z.setup.bars[edge].width === step} disabled={!fits(step)} />)}
    </OverPage>
  );
}

// The Add widget list: the three widgets, each with the bar it is on now. One already on this bar is not available, and
// neither is Workspaces on the top or bottom bar.
function AddList({ z = SIZES[1], edge = "left", w = EN }) {
  const side = edge === "left" || edge === "right";
  return (
    <OverPage kind="list" lang={w.lang} title={w.z("bay_add")} sub={side ? undefined : w.z("bay_side_only")} page={<BarPage z={z} edge={edge} pressed="add" w={w} />}>
      {["logo", "workspaces", "buttons"].map((id) => {
        const on = EDGES.find((e) => z.setup.bars[e]?.widgets.includes(id));
        return <ListPopupRow key={id} label={widgetName(id, w)} value={on ? w.z(`bay_${on}`) : undefined} disabled={on === edge || (id === "workspaces" && !side)} />;
      })}
    </OverPage>
  );
}

function WidgetMenu({ w = EN }) {
  return (
    <OverPage kind="list" lang={w.lang} title={w.z("bay_logo")} page={<BarPage pressed="more-0" w={w} />}>
      <ListPopupRow label={w.q("qa_move_up")} disabled />
      <ListPopupRow label={w.q("qa_move_down")} />
      <ListPopupRow label={w.q("qa_remove")} rule />
    </OverPage>
  );
}

// The popup a new size opens, over the workspace as it shows before the answer. z: the new size. last: the one used before.
// keyboard: the height of an open on-screen keyboard. scrollTo: where a popup too tall for the area stands, in px.
export function NewSize({ z = LAND, last = SIZES[0], keyboard = 0, pressed, scrollTo, w = EN }) {
  return (
    <div lang={w.lang} style={{ flex: "none", width: `${z.width}px`, height: `${z.height}px`, display: "flex", outline: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
      <InputPopup wide scroll scrollTo={scrollTo} title={w.z("size_new_title")} keyboard={keyboard} under={<BayScreen width={z.width} height={z.height} keyboard={keyboard} setup={last.setup} w={w} padAt={{ x: "end", y: 80 }} />}
        actions={<><PopupButton label={w.z("size_new_same")} pressed={pressed === "same"} /><PopupButton label={w.z("size_new_own")} pressed={pressed === "own"} /><PopupButton label={w.z("size_new_default")} primary pressed={pressed === "default"} /></>}>
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)" }}>
          <ConfirmBody text={w.z("size_new_body", named(z, w), named(last, w))} />
          <span style={{ fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-secondary)" }}>{w.z("size_new_later")}</span>
        </div>
      </InputPopup>
    </div>
  );
}

const barButton = (w) => ({ name: w.a("bar.left"), icon: "split", run: "bar.left" });
const toggleButton = (w) => ({ name: w.p("pad_toggle"), icon: "command", pad: true });
const FULL = size("size_portrait", PORTRAIT, TALL, setup({ left: bar(["workspaces"]), top: bar(["logo"]), bottom: bar(["buttons"]) }, { pad: true }));
const OFF_KEPT = size("size_landscape", LANDSCAPE, SHORT, setup({ left: bar(["logo", "workspaces"], "medium", { on: false }) }));
const HIDDEN = size("size_portrait", PORTRAIT, TALL, setup({ bottom: bar(["logo", "buttons"]) }, { easy: false }));
const PHONE_SIDE = size("size_portrait", PORTRAIT, TALL, setup({ left: bar(["workspaces"]) }));

// The length-sensitive spots in one language.
function Frames({ lang }) {
  const w = words(lang);
  return (
    <>
      <Phone lang={lang}><SettingsPage w={w} /></Phone>
      <Phone lang={lang}><SizesPage now={HALF} w={w} /></Phone>
      <Phone lang={lang}><SizePage z={{ ...FULL, uses: [HALF] }} inUse toggles w={w} /></Phone>
      <UseList w={w} />
      <ResetSize z={{ ...FULL, uses: [HALF] }} w={w} />
      <RemoveSize w={w} />
      <Phone lang={lang}><BarPage z={HIDDEN} edge="bottom" w={w} /></Phone>
      <Phone lang={lang}><BarPage z={OFF_KEPT} w={w} /></Phone>
      <WidthList z={PHONE_SIDE} w={w} />
      <AddList z={FULL} edge="top" w={w} />
      <NewSize z={{ name: "size_portrait_split", width: PORTRAIT, height: 480 }} w={w} />
      <NewSize w={w} />
      <WorkspaceList height={420} w={w} />
      <Phone lang={lang}><AccessibilityPage w={w} /></Phone>
      <Phone lang={lang}><GroupPage group="bars" w={w} /></Phone>
    </>
  );
}
const LANGS = [["en", "English"], ["ja", "Japanese"], ["ko", "Korean"], ["zh-Hans", "Simplified Chinese"]];

export function ScreenSizesSection() {
  const w = EN;
  return (
    <Section id="screen-sizes" title="Layout and screen sizes">
      <div>
        <Spec id="size-new" title="A new screen size">
          <Stage eager variant="column" style={column}>
            <Cluster label="The phone turned for the first time: the popup, over the workspace as Portrait sets it"><NewSize /></Cluster>
            <Cluster label={`${w.z("size_new_default")} tapped there: the landscape defaults`}><BayScreen width={LANDSCAPE} height={SHORT} setup={defaultsFor(LAND)} padAt={{ x: "end", y: 110 }} /></Cluster>
            <Cluster label="A portrait size, met for the first time: no room for a row, so the buttons are stacked"><NewSize z={TALLER} last={SIZES[1]} /></Cluster>
            <Cluster label={`${w.z("size_new_default")} tapped there: the portrait defaults`}><BayScreen width={TALLER.width} height={TALLER.height} setup={defaultsFor(TALLER)} padAt={{ x: "end", y: 248 }} /></Cluster>
            <Cluster label="A tablet turned"><NewSize z={{ name: "size_portrait", width: TABLET_HEIGHT, height: TABLET }} last={TABLET_SIZES[0]} /></Cluster>
          </Stage>
          <Views>
            {["same", "own", "default"].map((k) => <View key={k} name={`size-new-${k}-pressed`} label={`${w.z(`size_new_${k}`)} pressed`} wide><NewSize z={{ ...TALLER, height: 480 }} last={SIZES[1]} pressed={k} /></View>)}
            <View name="size-new-keyboard" label="With the keyboard open: in the area above it" wide><NewSize z={{ name: "size_portrait", width: 400, height: 720 }} keyboard={KEYBOARD_PORTRAIT} /></View>
          </Views>
          <div data-scroll-specimen="">
            <Stage eager variant="column" style={column}>
              <Cluster label="Split screen for the first time, an area shorter than the popup: the words and the buttons scroll under the title, at the top and at the end">
                <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)" }}><NewSize z={HALF} /><NewSize z={HALF} scrollTo={1000} /></div>
              </Cluster>
            </Stage>
          </div>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["The first size", "The one the app is first opened at. It is kept without a question and starts with the defaults of its orientation"],
              ["Opens", "When the window has rested at a size that was not met before. Not while it is being resized or turned, and not for the height an on-screen keyboard takes. It opens over the workspace only: while a popup or a page is open, it waits until the workspace is back"],
              ["Before an answer", "The window shows the settings of the nearest size that has its own"],
              ["The size in words", `${w.z("size_portrait")} or ${w.z("size_landscape")}, whichever way is longer, a square as ${w.z("size_portrait")}. In split screen the name says so. The width and height in dp follow with no unit, to tell two sizes of one name apart`],
              [w.z("size_new_default"), "The new size gets settings of its own, the defaults of its orientation (Defaults for each orientation). The filled button: a window that was turned gets a layout made for it with one tap"],
              [w.z("size_new_own"), "The new size gets settings of its own, a copy of what is on screen, so nothing moves when the popup closes"],
              [w.z("size_new_same"), "The new size uses the settings of the size named in the text, the one in use before, and is not asked about again. When that is not the nearest size, the workspace changes to its settings"],
              ["A tap outside, the system back", "No answer, and nothing is kept. The popup closes, the nearest size's settings stay, and the popup opens again the next time the window comes to this size"],
              ["Buttons", `In a row: ${w.z("size_new_same")}, ${w.z("size_new_own")}, ${w.z("size_new_default")}. Where they do not fit, stacked from the bottom up by the rule of every popup (Rename tab, Buttons that do not fit in a row)`],
              ["Width", "Up to android-popup-wide-width, wider than other popups, so that a phone in landscape, where height is short, has room for the three in a row"],
              ["An area too short", "The title stays, and the words and the buttons scroll under it as one, with the scroll lane. The area ends under a whole line or button and comes to rest on the top of one, so none is cut. So every button can be reached in any window"],
              ["Later", "The second paragraph says where all of it can be changed"],
            ]} />
        </Spec>

        <Spec id="size-defaults" title="Defaults for each orientation">
          <Stage eager variant="column" style={column}>
            <Cluster label="Landscape: a phone"><BayScreen width={LANDSCAPE} height={SHORT} setup={defaultsFor(LAND)} padAt={{ x: "end", y: 110 }} /></Cluster>
            <Cluster label="Portrait: a phone"><BayScreen setup={PLAIN} padAt={{ x: "end", y: 248 }} /></Cluster>
            <Cluster label="Landscape: a tablet"><BayScreen width={TABLET} height={TABLET_HEIGHT} setup={defaultsFor({ width: TABLET, height: TABLET_HEIGHT })} padAt={{ x: "end", y: 230 }} /></Cluster>
            <Cluster label="Landscape under 600 wide, as in split screen: the sidebar is Narrow"><BayScreen width={HALF.width} height={HALF.height} setup={defaultsFor(HALF)} padAt={{ x: "end", y: 80 }} /></Cluster>
          </Stage>
          <SpecTable head={["Part", w.z("size_landscape"), w.z("size_portrait")]}
            rows={[
              ["Bars", "A left sidebar with the logo and the workspaces, in that order, as on the desktop. Medium, or Narrow on a window under 600 wide. No other bar", "None"],
              [w.z("size_list"), "Off: the workspaces are on the sidebar", "On"],
              [w.t("a11y_easy"), "On, at the end of the tab bar", "On, before the workspace list button"],
              [w.p("pad_name"), "On, at the right edge, halfway down", "The same"],
              ["Which one", "Wider than high", "Higher than wide, and a square"],
              ["Used by", "The first size after a new install, the new size popup and the row that resets a size. Settings a size has already are never changed by themselves", "The same"],
            ]} />
        </Spec>

        <Spec id="size-page" title="Layout page">
          <Stage eager variant="column" style={column}>
            <Cluster label={`Settings: ${w.z("size_title")}, after ${w.t("settings_general")}`}><Phone><SettingsPage pressed="size_title" /></Phone></Cluster>
            <Cluster label="After a new install: one size"><Phone><SizesPage sizes={ONE} /></Phone></Cluster>
            <Cluster label="Two sizes with their own settings; one more uses Portrait's"><Phone><SizesPage /></Phone></Cluster>
            <Cluster label="The window is at that third size now: it can be set up from here"><Phone><SizesPage now={HALF} /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="size-page-pressed" label="A size pressed" wide><Phone><SizesPage pressed={0} /></Phone></View>
            <View name="size-page-tablet" label="Tablet" wide><Phone width={TABLET} height={TABLET_HEIGHT}><SizesPage sizes={TABLET_SIZES} /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Place", `A row of the Settings page, between ${w.t("settings_general")} and ${w.t("settings_keys")}: it is about the whole workspace, not only about touch`],
              ["Sizes", "One row for each size that has its own settings, in the order they were set up. The name, and the numbers on the detail line with how many more sizes use the same settings"],
              [w.z("size_now"), "A mark on the size whose settings are on screen, also when the window's own size only uses them"],
              [w.z("size_add"), `Last, after a rule, with the window's size on the detail line. A tap gives that size its own settings, a copy of what is on screen, and opens its page. While the window's size has its own already, the row is not available and says ${w.z("size_add_done")}`],
              ["Other sizes", "Only a size the window has had can be set up: the app learns a size when the window comes to it"],
              ["Renaming", "None. The name and the numbers tell every size apart, and the name follows the app's language"],
            ]} />
        </Spec>

        <Spec id="size-one" title="One size">
          <Stage eager variant="column" style={column}>
            <Cluster label="The size in use, as after a new install, with one size that shares it"><Phone><SizePage inUse /></Phone></Cluster>
            <Cluster label="Another size, with a sidebar"><Phone><SizePage z={SIZES[1]} /></Phone></Cluster>
            <Cluster label="Three bars, and a button that shows or hides the floating keys"><Phone><SizePage z={FULL} buttons={5} toggles /></Phone></Cluster>
            <Cluster label="A size that shares it tapped"><UseList /></Cluster>
            <Cluster label={`${w.z("size_reset")} tapped: asks once`}><ResetSize /></Cluster>
            <Cluster label="The same where another size shares the settings"><ResetSize z={{ ...FULL, uses: [HALF] }} /></Cluster>
            <Cluster label={`${w.z("size_remove")} tapped: asks once`}><RemoveSize /></Cluster>
          </Stage>
          <Views>
            <View name="size-one-shared-now" label="The window is at the size that shares it" wide><Phone><SizePage inUse now={HALF} /></Phone></View>
            <View name="size-one-pressed" label="A switch row pressed" wide><Phone><SizePage inUse pressed="pad" /></Phone></View>
            <View name="size-one-tablet" label="Tablet" wide><Phone width={TABLET} height={TABLET_HEIGHT}><SizePage z={TABLET_SIZES[0]} inUse buttons={3} /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Picture", "The screen in its own proportions with what this page sets: the bars and their widgets, the tab bar, the buttons, the logo and the pad. It follows each change at once, so a size that is not on screen can be set without turning the device. A picture, not a control"],
              [w.z("size_bars_heading"), `A row for each edge: what is on the bar on the detail line, ${w.t("value_on")} or ${w.t("value_off")}, and a chevron to the bar's page`],
              [w.t("a11y_easy"), `A switch: the buttons show at this size or not. The detail line says where they stand, ${w.z("size_in_tab_bar")} or the bar's name`],
              [w.z("size_list"), `A switch: the button that drops down the workspaces, next to the logo. In the picture it is a wide mark in accent-primary, the color of the workspace on screen, beside the square marks of the buttons`],
              [w.p("pad_name"), `A switch, the one ${w.p("pad_toggle")} turns. While a button or menu item runs that action, the detail line says ${w.z("size_action_turns")}`],
              ["The pad's place", "Not set here. The pad is dragged on the workspace, and the place is kept for the size in use"],
              [w.z("size_shared_heading"), `The sizes that use these settings. A tap opens a list: ${w.z("size_own")} gives the size a copy of its own, and ${w.z("size_forget")} drops it, so that the popup asks about it again`],
              [w.z("size_reset"), `After a rule. Asks, then gives the size the defaults of its orientation, the pad's place with them. For a size that has its own settings already, as the popup does not come back for it. Sizes that share the settings change too, and the question says so. Not available while nothing differs, ${w.z("size_reset_done")}`],
              [w.z("size_remove"), `Last. Asks, then deletes the settings. The size and those that shared it are asked about again. Not available while the settings are on screen, ${w.z("size_remove_now")}, so there is always one size`],
              ["Saving", "Every change takes effect at once, as on the Buttons pages. There is no Save"],
              ["Shared by every size", "What the buttons are, the pad's size and keys, and the keybindings. They stay on their own pages"],
            ]} />
        </Spec>

        <Spec id="size-bar" title="A bar's page">
          <Stage eager variant="column" style={column}>
            <Cluster label="A sidebar with two widgets"><Phone><BarPage /></Phone></Cluster>
            <Cluster label="An edge with no bar yet"><Phone><BarPage edge="top" /></Phone></Cluster>
            <Cluster label={`${w.z("bay_width")} tapped on a 360 phone: ${w.z("bay_wide")} not available`}><WidthList z={PHONE_SIDE} /></Cluster>
            <Cluster label={`${w.z("bay_add")} tapped on a sidebar`}><AddList /></Cluster>
            <Cluster label="On the top bar, with the widgets on other bars"><AddList z={FULL} edge="top" /></Cluster>
            <Cluster label="A widget's More"><WidgetMenu /></Cluster>
          </Stage>
          <Views>
            <View name="size-bar-off" label="Turned off: its widgets are kept" wide><Phone><BarPage z={OFF_KEPT} /></Phone></View>
            <View name="size-bar-hidden" label="Easy controls is off for this size" wide><Phone><BarPage z={HIDDEN} edge="bottom" /></Phone></View>
            <View name="size-bar-tablet" label="Tablet" wide><Phone width={TABLET} height={TABLET_HEIGHT}><BarPage z={TABLET_SIZES[0]} /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Title row", "Back, the bar's name, and the size it belongs to on the second line"],
              [w.z("bay_use"), "A switch. A bar turned off keeps its width and its widgets, which are not available until it is on. Meanwhile the logo and the buttons are in the tab bar"],
              [w.z("bay_width"), `Sidebars only: a list of the three steps. A step that would leave the workspace less than android-bay-workspace-min at this size, the other sidebar counted, is not available, and the title's second line says ${w.z("bay_width_limit")}`],
              [w.z("bay_widgets"), `In order, from the top of a sidebar or the left of the top and bottom bar. More opens ${w.q("qa_move_up")}, ${w.q("qa_move_down")} and, after a rule, ${w.q("qa_remove")}, as on the Buttons page`],
              [w.z("bay_add"), `A list of the three widgets, each with the bar it is on now at its end. A tap puts it last on this bar and takes it off the other. One already here is not available. ${w.z("bay_workspaces")} is not available on the top and bottom bar, and the title's second line says ${w.z("bay_side_only")}`],
              [w.q("qa_remove"), "At once. The logo and the buttons go back to the tab bar, and the workspaces stay in the Tasty menu"],
              ["An empty bar", "Allowed. It shows Collapse alone"],
            ]} />
        </Spec>

        <Spec id="size-actions" title="Actions that show and hide">
          <Stage eager variant="column" style={column}>
            <Cluster label={`A button that runs ${w.p("pad_toggle")}: the Action row says what it changes`}><Phone><ButtonPage b={toggleButton(w)} w={w} /></Phone></Cluster>
            <Cluster label="Settings › Accessibility: the switches are gone, and the last row leads to them"><Phone><AccessibilityPage /></Phone></Cluster>
            <Cluster label="An action for each bar in the Action list"><ActionList b={barButton(w)} current="bar.left" w={w} /></Cluster>
            <Cluster label="The same four on the Keybindings pages, with no default key"><Phone><GroupPage group="bars" w={w} /></Phone></Cluster>
          </Stage>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              [w.p("pad_toggle"), `Turns the floating keys on or off for the size in use, the same switch as on that size's page. The Action row says so, ${w.z("size_action_detail")}, and so does the switch row`],
              ["Actions for the bars", `Four actions, such as ${w.z("bay_toggle_left")}, in a group of their own for a button, and on the Keybindings pages with no default key. Each collapses a bar that is on or opens it, as Collapse and the button before the tabs do. While the bar is off at this size, the action is not available: a button or menu item that runs it stays in place, disabled, and a key does nothing`],
              [w.z("size_where"), `The last row of Accessibility: opens ${w.z("size_title")}. Its back returns to Accessibility`],
            ]} />
        </Spec>

        <Spec id="size-values" title="Screen size values">
          <SpecTable head={["Token", "Value", "Sets"]} mono={[0, 1]}
            rows={[
              ["android-screen-picture-width", <TokenValue name="android-screen-picture-width" />, "Widest the picture of a size gets"],
              ["android-screen-picture-height", <TokenValue name="android-screen-picture-height" />, "Tallest it gets. The smaller of the two scales sets its size, so the proportions are the screen's"],
            ]} />
          <SpecTable head={["Part of the picture", "Ground", "Ink"]} mono={[1, 2]}
            rows={[
              ["Screen, bars' lines, tab bar's line, pad's line", "", "border-control"],
              ["Workspace", "surface-terminal-focused-bg", ""],
              ["Bar", "bg-sidebar", ""],
              ["Tab bar", "surface-raised", ""],
              ["Pad", "bg-panel", ""],
              ["Button", "text-secondary", ""],
              ["Workspace row, the one on screen", "text-muted, accent-primary", ""],
            ]} />
        </Spec>

        <Spec id="size-languages" title="Screen size and bar words in each language">
          <Stage eager variant="column">
            {LANGS.map(([lang, label]) => (
              <Cluster key={lang} label={`${label}: Settings, Layout, a size, a size that shares it, resetting one, removing one, a bar, a bar that is off, Width, Add widget, a new size in portrait and in landscape, the workspace list, Accessibility, the keys of the bars`}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}><Frames lang={lang} /></div>
              </Cluster>
            ))}
          </Stage>
          <SpecTable head={["Spot", "Rule"]}
            rows={[
              ["The numbers of a size", "Values, the same in every language: width × height, with no-break spaces, so they are never parted at a line's end"],
              ["Buttons of the popup", "In portrait they are stacked in every language; in landscape all three stand in a row in every language"],
              ["Words", "Every key has its ja, ko and zh-Hans words in strings/screen-sizes.js, written by Codex. Names of the bars and widgets are the desktop's words"],
            ]} />
        </Spec>
      </div>
    </Section>
  );
}
