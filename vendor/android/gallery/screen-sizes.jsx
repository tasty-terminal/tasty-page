// Layout and screen sizes: Settings › Layout, where the layouts are kept and each size the window has had picks one of the
// active ones; one layout's page; a bar's page; the spare layouts; and the popup a new size opens. A layout belongs to no
// size: it is the bars with their widgets, what shows on the workspace, the pad's place and a name. How many can be active
// and what counts as the same size are the product's; this section draws the pages and the popup. The bars are drawn in
// bars.jsx.
import React from "react";
import { Cluster, Section, Spec, Stage, View, Views } from "../../gallery/parts/specimen.jsx";
import { EDGES, ScreenPicture, barOf } from "../parts/bay.jsx";
import { Band, FrameButton, Reason, Replace } from "../parts/feedback.jsx";
import { padSize } from "../parts/floating-keys.jsx";
import { FormBar } from "../parts/form.jsx";
import { PopupButton, PopupField } from "../parts/input-popup.jsx";
import { ListPopup, ListPopupRow } from "../parts/list-popup.jsx";
import { GroupHeading, ListRow, RowButton, RowCheck, RowValue } from "../parts/list-row.jsx";
import { Mark } from "../parts/mark.jsx";
import { PageFrame, TitleButton } from "../parts/page-frame.jsx";
import { RowSwitch } from "../parts/switch.jsx";
import { BayScreen, WorkspaceList, bar, defaultsFor, setup } from "./bars.jsx";
import { ActionList, ButtonPage } from "./easy-buttons.jsx";
import { FIRST } from "./floating-keys.jsx";
import { SpecTable, TokenValue } from "./kit.jsx";
import { GroupPage, TextBlock, words } from "./keybindings.jsx";
import { KEYBOARD_LANDSCAPE, KEYBOARD_PORTRAIT, LANDSCAPE, SHORT, TALL } from "./popup-menu.jsx";
import { PORTRAIT } from "./tab-bar.jsx";
import { ConfirmBody, OverPage, Phone, TABLET, TABLET_HEIGHT, column } from "./remote-kit.jsx";
import { AccessibilityPage, SettingsPage } from "./settings.jsx";

const EN = words();
export const MOST = 5;
const MANY = 128;

// Sample layouts. name: a string key and its arguments, because a frame names them in its own language; in the app a name is the user's text.
const layout = (name, s, ...args) => ({ name, args, setup: s });
const PORTRAIT_L = layout("layout_name_portrait", defaultsFor({ width: PORTRAIT, height: TALL }));
const LANDSCAPE_L = layout("layout_name_landscape", defaultsFor({ width: LANDSCAPE, height: SHORT }));
const DESK = layout("layout_name_sample_desk", setup({ left: bar(["logo", "workspaces"], "medium"), bottom: bar(["buttons"]) }));
const BOTH = layout("layout_name_sample_keys", setup({ left: bar(["workspaces"]), right: bar(["logo", "buttons"]) }));
const ONE_HAND = layout("layout_name_sample_bottom", setup({ bottom: bar(["logo", "buttons"]) }, { list: true, pad: true }));
const THREE_BARS = layout("layout_name_sample_desk", setup({ left: bar(["workspaces"]), top: bar(["logo"]), bottom: bar(["buttons"]) }, { pad: true }));
const HIDDEN = layout("layout_name_sample_bottom", setup({ bottom: bar(["logo", "buttons"]) }, { easy: false }));
const OFF_KEPT = layout("layout_name_landscape", setup({ left: bar(["logo", "workspaces"], "medium", { on: false }) }));
const WIDE = layout("layout_name_sample_desk", setup({ left: bar(["logo", "workspaces"], "wide") }));
const TWO = [PORTRAIT_L, LANDSCAPE_L];
const FIVE = [PORTRAIT_L, LANDSCAPE_L, DESK, BOTH, ONE_HAND];
const numbered = (l, n) => ({ ...l, numbered: n });
// The pad dragged to the lower left corner.
const MOVED = (l) => ({ ...l, pad: { ...padOf, right: false, x: 0, y: 1 } });
// Five active layouts, none like the landscape defaults.
const FULL = [PORTRAIT_L, DESK, BOTH, ONE_HAND, numbered(THREE_BARS, 2)];
const SPARE = [numbered(DESK, 2), numbered(PORTRAIT_L, 2), BOTH, THREE_BARS, numbered(LANDSCAPE_L, 2)];
// raw: the user's own text.
const LONG_NAME = "Tablets on a stand by the window";
export const nameOf = (l, w = EN) => (l.raw ? l.raw : l.numbered ? w.z("layout_name_number", w.z(l.name), l.numbered) : w.z(l.name));

// Sample sizes: the string of the orientation, with split screen when the system shows two apps, and the index of the
// active layout each uses.
const size = (name, width, height, uses) => ({ name, width, height, uses });
const PHONE_SIZE = size("size_portrait", PORTRAIT, TALL, 0);
const HALF = size("size_landscape_split", 360, 312, 0);
const LAND = size("size_landscape", LANDSCAPE, SHORT, 1);
const TALLER = size("size_portrait", 400, 720, 0);
const BIG_LAND = size("size_landscape", 914, 411, 1);
const SIZES = [PHONE_SIZE, LAND, HALF];
const TABLET_NOW = size("size_landscape", TABLET, TABLET_HEIGHT, 2);
const TABLET_SIZES = [TABLET_NOW, size("size_portrait", TABLET_HEIGHT, TABLET, 0), size("size_portrait_split", TABLET / 2, TABLET_HEIGHT, 0)];

// A size's numbers, in dp with no unit, the same in every language, kept on one line by no-break spaces; and its name with them.
export const dims = (z) => `${z.width}\u00a0×\u00a0${z.height}`;
const named = (z, w) => w.z("size_named", w.z(z.name), dims(z));
// The small picture draws what the large one does: as many buttons as there are, and the pad
// where the layout has it. l.pad: x in dp from the left edge or right: true, and y as a share of the room under the tab bar.
const padOf = { ...padSize(FIRST.rows, FIRST.cols), right: true };
const Small = ({ l, at, buttons }) => <ScreenPicture small screen={at} setup={l.setup} buttons={buttons} pad={l.pad || padOf} />;

const widgetName = (id, w) => (id === "buttons" ? w.t("a11y_easy") : w.z(`bay_${id}`));
const barDetail = (b, w) => (b?.on ? (b.widgets.length ? b.widgets.map((id) => widgetName(id, w)).join(" · ") : w.z("bay_none")) : undefined);
// What a spare layout holds, in a few words: the bars that are on.
export const barsOf = (l, w) => EDGES.filter((e) => l.setup.bars[e]?.on).map((e) => w.z(`bay_${e}`)).join(" · ") || w.z("layout_no_bars");

// Settings › Layout. layouts: the active ones. sizes: the sizes the window has had, each with the index of its layout. now:
// the index of the size the window has. spare: how many spare layouts there are. band: a result. pressed: "layout-<i>",
// "size-<i>" or "spare". buttons: how many Easy controls buttons there are.
export function LayoutsPage({ layouts = TWO, sizes = SIZES.slice(0, 2), now = 0, spare = 0, buttons, band = null, pressed, w = EN }) {
  const at = sizes[now];
  const users = (i) => sizes.filter((z) => z.uses === i).map((z) => w.z(z.name)).join(" · ");
  return (
    <PageFrame title={w.z("size_title")}>
      {spare >= 100 && <Band tone="warning" title={w.z("layout_many_title", spare)} text={w.z("layout_many_body")} />}
      {band}
      <TextBlock>{w.z("size_note")}</TextBlock>
      <GroupHeading label={w.z("layout_active_heading", layouts.length, MOST)} rule />
      {layouts.map((l, i) => (
        <ListRow key={i} lead={<Small l={l} at={at} buttons={buttons} />} name={nameOf(l, w)} detail={users(i) || w.z("layout_unused")} chevron pressed={pressed === `layout-${i}`}
          end={at.uses === i ? <Mark tone="info" glyph={false} pressed={pressed === `layout-${i}`}>{w.z("size_now")}</Mark> : null} />
      ))}
      <GroupHeading label={w.z("layout_sizes_heading")} rule />
      {sizes.map((z, i) => (
        <ListRow key={i} name={w.z(z.name)} nameEnd={i === now ? <Mark tone="info" glyph={false} pressed={pressed === `size-${i}`}>{w.z("size_now")}</Mark> : null} detail={dims(z)} pressed={pressed === `size-${i}`}
          end={<RowValue pressed={pressed === `size-${i}`}>{nameOf(layouts[z.uses], w)}</RowValue>} />
      ))}
      <ListRow name={w.z("layout_spare")} chevron rule pressed={pressed === "spare"} end={<RowValue pressed={pressed === "spare"}>{w.z("layout_count", spare)}</RowValue>} />
    </PageFrame>
  );
}

// The list a size opens: the active layouts, drawn for that size, and Forget.
function SizeList({ layouts = FIVE, i = 1, pressed, w = EN }) {
  const z = SIZES[i];
  return (
    <OverPage kind="list" lang={w.lang} title={named(z, w)} page={<LayoutsPage layouts={layouts} sizes={SIZES} pressed={`size-${i}`} w={w} />}>
      {layouts.map((l, n) => <ListPopupRow key={n} lead={<Small l={l} at={z} />} label={nameOf(l, w)} current={z.uses === n} pressed={pressed === n} />)}
      <ListPopupRow label={w.z("size_forget")} rule disabled={i === 0} value={i === 0 ? w.z("size_remove_now") : undefined} pressed={pressed === "forget"} />
    </OverPage>
  );
}

// One layout's page. used: the sizes that use it. now: the size the window has. active: false for a spare one. pressed: an
// edge, "name", "easy", "list", "pad", "move", "copy", "reset" or "delete". toggles: a button shows or hides the pad.
export function LayoutPage({ l = PORTRAIT_L, used = [PHONE_SIZE], now = PHONE_SIZE, active = true, buttons = 1, toggles = false, band = null, pressed, w = EN }) {
  const where = barOf(l.setup, "buttons");
  const here = active && used.includes(now);
  const at = here || !used.length ? now : used[0];
  return (
    <PageFrame title={nameOf(l, w)} sub={w.z(active ? "layout_is_active" : "layout_is_spare")}>
      {band}
      <div style={{ flex: "none", display: "flex", flexDirection: "column", alignItems: "center", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-lg) var(--tasty-android-popup-padding-x)" }}>
        <ScreenPicture screen={at} setup={l.setup} buttons={buttons} pad={l.pad || padOf} label={named(at, w)} />
        <span style={{ fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-secondary)", textAlign: "center" }}>{w.z("layout_shown_for", named(at, w))}</span>
      </div>
      {used.length > 1 && <TextBlock>{w.z("layout_shared", used.length)}</TextBlock>}
      <ListRow name={w.z("layout_name")} rule pressed={pressed === "name"} end={<RowValue pressed={pressed === "name"}>{nameOf(l, w)}</RowValue>} />
      <GroupHeading label={w.z("size_bars_heading")} rule />
      {EDGES.map((e) => <ListRow key={e} name={w.z(`bay_${e}`)} detail={barDetail(l.setup.bars[e], w)} chevron pressed={pressed === e} end={<RowValue pressed={pressed === e}>{w.t(l.setup.bars[e]?.on ? "value_on" : "value_off")}</RowValue>} />)}
      <GroupHeading label={w.z("size_show_heading")} rule />
      <ListRow name={w.t("a11y_easy")} detail={where ? w.z(`bay_${where}`) : w.z("size_in_tab_bar")} pressed={pressed === "easy"} end={<RowSwitch on={l.setup.easy} />} />
      <ListRow name={w.z("size_list")} detail={w.z("size_in_tab_bar")} pressed={pressed === "list"} end={<RowSwitch on={l.setup.list} />} />
      <ListRow name={w.p("pad_name")} detail={toggles ? w.z("size_action_turns") : w.p("pad_detail")} pressed={pressed === "pad"} end={<RowSwitch on={l.setup.pad} />} />
      <ListRow name={w.z(active ? "layout_to_spare" : "layout_to_active")} rule disabled={here} reason={w.z("layout_to_spare_now")} pressed={pressed === "move"} />
      <ListRow name={w.z("layout_duplicate")} detail={w.z("layout_duplicate_detail")} pressed={pressed === "copy"} />
      <ListRow name={w.z("size_reset")} pressed={pressed === "reset"} />
      <ListRow name={w.z("layout_delete")} disabled={active} reason={w.z("layout_delete_active")} pressed={pressed === "delete"} />
    </PageFrame>
  );
}

// The popup that changes a name. state: "open", "typed", "empty" or "long". short: a phone 411 dp high on its side with the
// keyboard open, which leaves about 122 dp, as the app draws it there. scrollTo: in px.
function RenameLayout({ state = "open", short = false, scrollTo, w = EN }) {
  const wrong = state === "empty" || state === "long";
  const frame = short ? { short, scrollTo, width: BIG_LAND.width, height: 383, keyboard: 261 } : { keyboard: KEYBOARD_PORTRAIT };
  const value = state === "open" ? nameOf(LANDSCAPE_L, w) : state === "typed" ? "Desk" : state === "empty" ? "" : "Landscape layout for the big desk";
  return (
    <OverPage lang={w.lang} title={w.z("layout_rename")} {...frame} page={<LayoutPage l={LANDSCAPE_L} used={[LAND]} pressed="name" w={w} />}
      actions={<><PopupButton label={w.r("btn_cancel")} /><PopupButton label={w.q("btn_save")} primary disabled={wrong} /></>}>
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
        <PopupField value={value} placeholder={w.z("layout_name")} selected={state === "open"} caret={state === "open" ? undefined : "end"} />
        {wrong && <Reason tone="error">{state === "empty" ? w.z("layout_name_empty") : w.z("name_too_long", 32)}</Reason>}
      </div>
    </OverPage>
  );
}

// Making a layout spare that other sizes use: asks once and names them. page: where it was asked from, the layout's own page
// or the page of the one that takes its place.
function ToSpare({ page, w = EN }) {
  return (
    <OverPage lang={w.lang} title={w.z("layout_to_spare_title", nameOf(LANDSCAPE_L, w))} page={page || <LayoutPage l={LANDSCAPE_L} used={[LAND]} pressed="move" w={w} />}
      actions={<><PopupButton label={w.r("btn_cancel")} /><PopupButton label={w.z("layout_to_spare")} primary /></>}>
      <ConfirmBody ui text={w.z("layout_to_spare_body")} list={[named(LAND, w)]} />
    </OverPage>
  );
}

// Making one active while five are: the one that gives up its place is picked here.
function SwapList({ w = EN }) {
  const uses = [0, 1, 2, 0, 0];
  return (
    <OverPage kind="list" lang={w.lang} title={w.z("layout_swap_title", MOST)} sub={w.z("layout_swap_sub")} page={<LayoutPage l={THREE_BARS} used={[]} active={false} pressed="move" w={w} />}>
      {FIVE.map((l, i) => <ListPopupRow key={i} lead={<Small l={l} at={PHONE_SIZE} />} label={nameOf(l, w)} disabled={i === 0} value={i === 0 ? w.z("size_remove_now") : uses[i] ? w.z("layout_uses", uses[i]) : undefined} />)}
    </OverPage>
  );
}

// at: the size the layout's picture is drawn for. Each row takes that size turned to its own orientation, for its picture and
// for the width of its sidebar. The check: the layout holds just what a tap would put there.
const turned = (z, landscape) => (z.width > z.height === landscape ? z : { ...z, width: z.height, height: z.width });
function ResetList({ l = THREE_BARS, at = PHONE_SIZE, w = EN }) {
  const row = (key, landscape) => {
    const z = turned(at, landscape);
    return <ListPopupRow lead={<Small l={{ setup: defaultsFor(z) }} at={z} />} label={w.z(key)} current={JSON.stringify(l.setup) === JSON.stringify(defaultsFor(z))} />;
  };
  return (
    <OverPage kind="list" lang={w.lang} title={w.z("size_reset")} sub={w.z("layout_reset_sub")} page={<LayoutPage l={l} used={at === PHONE_SIZE ? [] : [at]} now={PHONE_SIZE} active={at !== PHONE_SIZE} pressed="reset" w={w} />}>
      {row("size_defaults_landscape", true)}
      {row("size_defaults_portrait", false)}
    </OverPage>
  );
}

// Settings › Layout › Spare layouts, newest first. picked: the indexes selected for deleting, or null.
export function SparePage({ list = SPARE, picked = null, band = null, pressed, w = EN }) {
  const title = picked ? (picked.length ? w.z("layout_picked", picked.length) : w.z("layout_pick")) : w.z("layout_spare");
  return (
    <PageFrame title={title} sub={picked || !list.length ? undefined : w.z("layout_count", list.length)}
      actions={!picked && <TitleButton icon="trash" label={w.z("layout_pick")} disabled={!list.length} pressed={pressed === "pick"} />}
      bar={picked && <FormBar><FrameButton label={w.r("btn_cancel")} /><FrameButton label={w.z("layout_delete")} primary disabled={!picked.length} pressed={pressed === "delete"} /></FormBar>}>
      {band}
      {!list.length && <Replace tone="empty" glyph="layoutGrid" title={w.z("layout_none_title")} body={w.z("layout_none_body")} />}
      {picked && <ListRow lead={<RowCheck on={picked.length === list.length} />} name={w.z("layout_pick_all")} />}
      {list.map((l, i) => (
        <ListRow key={i} rule={Boolean(picked) && i === 0} lead={<>{picked && <RowCheck on={picked.includes(i)} />}<Small l={l} at={PHONE_SIZE} /></>} name={nameOf(l, w)} detail={barsOf(l, w)} chevron={!picked} pressed={pressed === i} />
      ))}
    </PageFrame>
  );
}

function DeleteLayouts({ w = EN }) {
  const picked = [0, 1, 4];
  return (
    <OverPage lang={w.lang} title={w.z("layout_delete_title", picked.length)} page={<SparePage picked={picked} pressed="delete" w={w} />}
      actions={<><PopupButton label={w.r("btn_cancel")} /><PopupButton label={w.z("layout_delete")} primary /></>}>
      <ConfirmBody ui text={w.z("layout_delete_body")} list={picked.map((i) => nameOf(SPARE[i], w))} />
    </OverPage>
  );
}

// A bar's page. l: the layout it belongs to. pressed: "use", "width", an index, "more-<i>" or "add".
export function BarPage({ l = LANDSCAPE_L, edge = "left", pressed, w = EN }) {
  const b = l.setup.bars[edge] || { on: false, width: "narrow", widgets: [] };
  const side = edge === "left" || edge === "right";
  const hidden = (id) => id === "buttons" && !l.setup.easy;
  return (
    <PageFrame title={w.z(`bay_${edge}`)} sub={nameOf(l, w)}>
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

// A sidebar's Width list. Every step can be picked: a layout has no size of its own to refuse one for.
function WidthList({ l = LANDSCAPE_L, edge = "left", w = EN }) {
  return (
    <OverPage kind="list" lang={w.lang} title={w.z("bay_width")} sub={w.z("bay_width_drawn")} page={<BarPage l={l} edge={edge} pressed="width" w={w} />}>
      {["narrow", "medium", "wide"].map((step) => <ListPopupRow key={step} label={w.z(`bay_${step}`)} current={l.setup.bars[edge].width === step} />)}
    </OverPage>
  );
}

// The Add widget list: the three widgets, each with the bar it is on now. One already on this bar is not available, and
// neither is Workspaces on the top or bottom bar.
function AddList({ l = LANDSCAPE_L, edge = "left", w = EN }) {
  const side = edge === "left" || edge === "right";
  return (
    <OverPage kind="list" lang={w.lang} title={w.z("bay_add")} sub={side ? undefined : w.z("bay_side_only")} page={<BarPage l={l} edge={edge} pressed="add" w={w} />}>
      {["logo", "workspaces", "buttons"].map((id) => {
        const on = EDGES.find((e) => l.setup.bars[e]?.widgets.includes(id));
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

// The popup a new size opens, over the workspace as it shows before the answer. z: the new size. layouts: the active ones.
// shown: the one on screen. area: the height the app draws in, when a status bar takes some of the size's. keyboard: the height
// of an open on-screen keyboard, of that area. pressed: "defaults" or an index.
export function NewSize({ z = LAND, layouts = [PORTRAIT_L], shown = 0, area = z.height, keyboard = 0, pressed, scrollTo, w = EN }) {
  const defaults = defaultsFor(z);
  const have = layouts.some((l) => JSON.stringify(l.setup) === JSON.stringify(defaults));
  const full = layouts.length >= MOST;
  return (
    <div lang={w.lang} style={{ flex: "none", width: `${z.width}px`, height: `${area}px`, display: "flex", outline: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
      <ListPopup title={w.z("size_new_title")} sub={named(z, w)} note={full && !have ? w.z("size_new_note_full", MOST) : w.z("size_new_note")} keyboard={keyboard} scrollTo={scrollTo}
        under={<BayScreen width={z.width} height={area} keyboard={keyboard} setup={layouts[shown].setup} w={w} padAt={{ x: "end", y: 80 }} />}>
        {!have && <ListPopupRow lead={<Small l={{ setup: defaults }} at={z} />} label={w.z(z.width > z.height ? "size_defaults_landscape" : "size_defaults_portrait")} disabled={full} pressed={pressed === "defaults"} />}
        {layouts.map((l, i) => <ListPopupRow key={i} rule={i === 0 && !have} lead={<Small l={l} at={z} />} label={nameOf(l, w)} value={i === shown ? w.z("size_now") : undefined} pressed={pressed === i} />)}
      </ListPopup>
    </div>
  );
}

const barButton = (w) => ({ name: w.a("bar.left"), icon: "split", run: "bar.left" });
const toggleButton = (w) => ({ name: w.p("pad_toggle"), icon: "command", pad: true });

// The length-sensitive spots in one language.
function Frames({ lang }) {
  const w = words(lang);
  return (
    <>
      <Phone lang={lang}><SettingsPage spare={MANY} w={w} /></Phone>
      <Phone lang={lang}><LayoutsPage layouts={FIVE} sizes={SIZES} spare={MANY} w={w} /></Phone>
      <SizeList w={w} />
      <Phone lang={lang}><LayoutPage l={THREE_BARS} used={[PHONE_SIZE, HALF]} toggles w={w} /></Phone>
      <Phone lang={lang}><LayoutPage l={DESK} used={[]} active={false} w={w} /></Phone>
      <RenameLayout state="long" w={w} />
      <ToSpare w={w} />
      <SwapList w={w} />
      <ResetList w={w} />
      <Phone lang={lang}><SparePage w={w} band={<Band tone="success" text={w.z("layout_duplicated", nameOf(SPARE[0], w))} closable />} /></Phone>
      <Phone lang={lang}><SparePage picked={[0, 1, 4]} w={w} /></Phone>
      <Phone lang={lang}><SparePage list={[]} w={w} /></Phone>
      <DeleteLayouts w={w} />
      <Phone lang={lang}><BarPage l={HIDDEN} edge="bottom" w={w} /></Phone>
      <Phone lang={lang}><BarPage l={OFF_KEPT} w={w} /></Phone>
      <WidthList l={WIDE} w={w} />
      <AddList l={THREE_BARS} edge="top" w={w} />
      <NewSize z={{ name: "size_portrait_split", width: PORTRAIT, height: 480 }} layouts={[LANDSCAPE_L]} w={w} />
      <NewSize w={w} />
      <NewSize z={{ ...TALLER, name: "size_landscape_split", width: 720, height: 600 }} layouts={[PORTRAIT_L, DESK, BOTH, ONE_HAND, numbered(THREE_BARS, 2)]} w={w} />
      <WorkspaceList height={420} w={w} />
      <Phone lang={lang}><AccessibilityPage w={w} /></Phone>
      <Phone lang={lang}><GroupPage group="bars" w={w} /></Phone>
    </>
  );
}
const LANGS = [["en", "English"], ["ja", "Japanese"], ["ko", "Korean"], ["zh-Hans", "Simplified Chinese"]];

export function ScreenSizesSection() {
  const w = EN;
  const done = (text) => <Band tone="success" text={text} closable />;
  return (
    <Section id="screen-sizes" title="Layout and screen sizes">
      <div>
        <Spec id="size-new" title="A new screen size">
          <Stage eager variant="column" style={column}>
            <Cluster label="The phone turned for the first time, with one active layout"><NewSize /></Cluster>
            <Cluster label={`${w.z("size_defaults_landscape")} tapped there: a new active layout, ${w.z("layout_name_landscape")}`}><BayScreen width={LANDSCAPE} height={SHORT} setup={defaultsFor(LAND)} padAt={{ x: "end", y: 110 }} /></Cluster>
            <Cluster label="A portrait size: the portrait defaults are an active layout already, so they are not listed twice"><NewSize z={TALLER} layouts={TWO} shown={1} /></Cluster>
            <Cluster label="A tablet turned, five active layouts, none like the defaults: only the five can be picked"><NewSize z={{ name: "size_portrait", width: TABLET_HEIGHT, height: TABLET }} layouts={[DESK, LANDSCAPE_L, BOTH, ONE_HAND, numbered(THREE_BARS, 2)]} /></Cluster>
          </Stage>
          <Views>
            <View name="size-new-defaults-pressed" label="The defaults pressed" wide><NewSize z={{ ...TALLER, height: 480 }} layouts={[LANDSCAPE_L]} pressed="defaults" /></View>
            <View name="size-new-layout-pressed" label="A layout pressed" wide><NewSize z={{ ...TALLER, height: 480 }} layouts={[LANDSCAPE_L]} pressed={0} /></View>
            <View name="size-new-keyboard" label="With the keyboard open: in the area above it" wide><NewSize z={TALLER} layouts={TWO} shown={1} keyboard={KEYBOARD_PORTRAIT} /></View>
          </Views>
          <div data-scroll-specimen="">
            <Stage eager variant="column" style={column}>
              <Cluster label="Split screen for the first time, five active layouts: whole rows and the scroll lane, at the top and at the end">
                <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)" }}><NewSize z={HALF} layouts={FIVE} /><NewSize z={HALF} layouts={FIVE} scrollTo={1000} /></div>
              </Cluster>
              <Cluster label="Five on a phone on its side"><NewSize layouts={FULL} /></Cluster>
            </Stage>
            <Views>
              <View name="size-new-keyboard-landscape" label="A phone on its side with the keyboard open: the note is left out" wide><NewSize layouts={TWO} shown={0} keyboard={KEYBOARD_LANDSCAPE} /></View>
              <View name="size-new-keyboard-full" label="Five active layouts, none like the defaults, with the keyboard open: the defaults cannot be picked, so the list opens at the first layout" wide><NewSize layouts={FULL} keyboard={KEYBOARD_LANDSCAPE} /></View>
              <View name="size-new-keyboard-full-top" label="The same, scrolled up to the defaults" wide><NewSize layouts={FULL} keyboard={KEYBOARD_LANDSCAPE} scrollTo={0} /></View>
              <View name="size-new-keyboard-tall" label="A taller keyboard: the margin over and under the popup shrinks too" wide><NewSize z={BIG_LAND} area={387} layouts={TWO} shown={0} keyboard={261} /></View>
              <View name="size-new-keyboard-row" label="Less room still: the title row is left out, and one row is there" wide><NewSize layouts={TWO} shown={0} keyboard={270} /></View>
              <View name="size-new-keyboard-row-end" label="The same, scrolled to the last row" wide><NewSize layouts={FIVE} shown={0} keyboard={270} scrollTo={1000} /></View>
            </Views>
          </div>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["The first size", "The one the app is first opened at. It is kept without a question and gets a layout with the defaults of its orientation"],
              ["Opens", "When the window has rested at a size that was not met before. Not while it is being resized or turned, and not for the height an on-screen keyboard takes. It opens over the workspace only: while a popup or a page is open, it waits until the workspace is back"],
              ["Before an answer", "The window shows the layout of the nearest size, with the bars collapsed that are collapsed there. A bar collapsed or opened meanwhile stays so in this window for as long as it keeps this size. It is not kept: it changes nothing for the nearest size, and this size is not added to the list of screen sizes"],
              ["Form", "A list popup, not buttons: one row for each layout that can be picked, and one tap answers. The size stands on the title's second line, and a note says what to do and where it can be changed later"],
              ["The size in words", `${w.z("size_portrait")} or ${w.z("size_landscape")}, whichever way is longer, a square as ${w.z("size_portrait")}. In split screen the name says so. The width and height in dp follow with no unit, to tell two sizes of one name apart`],
              ["Picture", "Every row starts with a small picture of the layout, drawn in the new size's proportions. A name alone does not say what a layout looks like here"],
              ["The defaults", `First, over a rule: the suggested choice, as a turned window gets a layout made for it with one tap. It makes a new active layout named ${w.z("layout_name_landscape")} or ${w.z("layout_name_portrait")}. When an active layout has the same content, whatever its name, the row is left out and that layout is picked instead`],
              [w.z("size_now"), "At the end of the layout on screen. Picking it keeps everything in place, the bars that are collapsed included, which are then kept for this size. Any other row starts with every bar open"],
              ["Five active layouts", "The defaults stay in place, not available, and the note says why. A spare layout is made active on its own page, not here"],
              ["No copy", `There is no row that copies what is on screen: that would fill the five places with near copies. ${w.z("layout_duplicate")} is on a layout's page`],
              ["A tap outside, the system back", "No answer, and nothing is kept. The popup closes, the nearest size's layout stays, and the popup opens again the next time the window comes to this size"],
              ["A short area", "The rules of every list popup (Popup menus, Values): the keyboard stays open, and at least one whole row shows. When they do not fit together, the note is left out first, then the margin over and under the popup shrinks, then the title row goes. Every other row is reached by scrolling. The list opens where a row that can be picked is in view: with five active layouts and the defaults not available, that is the first layout. Under 50 dp not one row fits, and the keyboard closes"],
            ]} />
        </Spec>

        <Spec id="size-defaults" title="Defaults for each orientation">
          <Stage eager variant="column" style={column}>
            <Cluster label="Landscape: a phone"><BayScreen width={LANDSCAPE} height={SHORT} setup={defaultsFor(LAND)} padAt={{ x: "end", y: 110 }} /></Cluster>
            <Cluster label="Portrait: a phone"><BayScreen setup={PORTRAIT_L.setup} padAt={{ x: "end", y: 248 }} /></Cluster>
            <Cluster label="Landscape: a tablet"><BayScreen width={TABLET} height={TABLET_HEIGHT} setup={defaultsFor({ width: TABLET, height: TABLET_HEIGHT })} padAt={{ x: "end", y: 230 }} /></Cluster>
            <Cluster label="Landscape under 600 wide, as in split screen: the sidebar is Narrow"><BayScreen width={HALF.width} height={HALF.height} setup={defaultsFor(HALF)} padAt={{ x: "end", y: 80 }} /></Cluster>
          </Stage>
          <SpecTable head={["Part", w.z("size_landscape"), w.z("size_portrait")]}
            rows={[
              ["Bars", "A left sidebar with the logo and the workspaces, in that order, as on the desktop. Medium, or Narrow on a window under 600 wide. No other bar", "None"],
              [w.z("size_list"), "Off: the workspaces are on the sidebar", "On"],
              [w.t("a11y_easy"), "On, at the end of the tab bar", "On, before the workspace list button"],
              [w.p("pad_name"), "On, at the right edge, halfway down", "The same"],
              ["First name", w.z("layout_name_landscape"), w.z("layout_name_portrait")],
              ["Suggested", "Wider than high", "Higher than wide, and a square"],
              ["Used by", `The first size after a new install, the new size popup, and ${w.z("size_reset")} on a layout's page, where either can be picked. A layout never changes by itself`, "The same"],
            ]} />
        </Spec>

        <Spec id="size-page" title="Layout page">
          <Stage eager variant="column" style={column}>
            <Cluster label={`Settings: ${w.z("size_title")}, after ${w.t("settings_general")}`}><Phone><SettingsPage pressed="size_title" /></Phone></Cluster>
            <Cluster label="After a new install: one layout, one size"><Phone><LayoutsPage layouts={[PORTRAIT_L]} sizes={[PHONE_SIZE]} /></Phone></Cluster>
            <Cluster label="Five active layouts, three sizes, and spare ones"><Phone><LayoutsPage layouts={FIVE} sizes={SIZES} spare={5} /></Phone></Cluster>
            <Cluster label="A size tapped: pick its layout"><SizeList /></Cluster>
          </Stage>
          <Stage eager variant="column" style={column}>
            <Cluster label="100 spare layouts or more: a mark on the Layout row"><Phone><SettingsPage spare={MANY} /></Phone></Cluster>
            <Cluster label="And a warning at the top of the page"><Phone><LayoutsPage sizes={SIZES} spare={MANY} /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="size-page-pressed" label="A layout pressed" wide><Phone><LayoutsPage pressed="layout-0" /></Phone></View>
            <View name="size-page-size-now" label={`The size the window has now: ${w.z("size_forget")} is not available`} wide><SizeList i={0} layouts={TWO} /></View>
            <View name="size-page-mark-pressed" label="The Layout row pressed, with the mark" wide><Phone><SettingsPage spare={MANY} pressed="size_title" /></Phone></View>
            <View name="size-page-size-gone" label="After the layout of the landscape size was made spare: that size is not listed until the window comes to it again" wide><Phone><LayoutsPage layouts={[PORTRAIT_L]} sizes={[PHONE_SIZE, HALF]} spare={1} /></Phone></View>
            <View name="size-page-buttons" label="Five buttons, and the floating keys dragged to the lower left corner in the second layout: the small pictures show both" wide><Phone><LayoutsPage layouts={[PORTRAIT_L, MOVED(ONE_HAND)]} buttons={5} /></Phone></View>
            <View name="size-page-landscape" label="A phone on its side" wide><Phone width={LANDSCAPE} height={SHORT}><LayoutsPage sizes={SIZES} now={1} /></Phone></View>
            <View name="size-page-tablet" label="Tablet" wide><Phone width={TABLET} height={TABLET_HEIGHT}><LayoutsPage layouts={FIVE} sizes={TABLET_SIZES} /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Place", `A row of the Settings page, between ${w.t("settings_general")} and ${w.t("settings_keys")}: it is about the whole workspace, not only about touch`],
              ["Small pictures", "Drawn from the same settings as the large picture on a layout's page: the bars, as many buttons as Easy controls has, up to 3 in the tab bar or on a sidebar and 5 on the top or bottom bar, and the floating keys at their size and place, across and down"],
              ["Three parts", "The active layouts, the screen sizes, and one row for the spare layouts. The first two are short, so what a size uses and what it can use are on one page. The spare ones can be hundreds, so they have a page of their own"],
              ["Active layouts", `At most ${MOST}, and the heading counts them. A small picture in the proportions of the window's size, the name, and the sizes that use it on the detail line, or ${w.z("layout_unused")}. ${w.z("size_now")} on the one on screen. A tap opens its page`],
              ["Screen sizes", `Every size that has a layout, in the order they were met, with the layout at the end. A size whose layout was made spare, or that was forgotten, is left out until the window comes to it and a layout is picked. ${w.z("size_now")} after the name of the window's size. A tap opens the list of active layouts, drawn for that size, with the check on its own. A pick applies at once`],
              [w.z("size_forget"), `The last row of that list, after a rule. It drops the size and its choice, and the popup asks again the next time the window comes to it. No question first: nothing but the choice is lost. Not available for the window's size`],
              [w.z("layout_spare"), "Last, after a rule, with how many there are. Always there, also at 0"],
              ["100 spare layouts or more", `On the Settings page, a warning mark at the end of the ${w.z("size_title")} row: the glyph and a word that says how many. Here, a warning band over everything, with no close button. Both go when 99 are left`],
              ["Renaming a size", "None. The name and the numbers tell every size apart, and the name follows the app's language"],
              ["A bar that is collapsed", "Not part of a layout. It is kept for each screen size, and a size that gets another layout starts with every bar open. Picking the layout a size uses already changes nothing"],
            ]} />
        </Spec>

        <Spec id="size-one" title="One layout">
          <Stage eager variant="column" style={column}>
            <Cluster label="The layout on screen, used by two sizes"><Phone><LayoutPage used={[PHONE_SIZE, HALF]} /></Phone></Cluster>
            <Cluster label="Another active one: the picture is drawn for the size that uses it"><Phone><LayoutPage l={LANDSCAPE_L} used={[LAND]} /></Phone></Cluster>
            <Cluster label="A spare one, with three bars, and a button that shows or hides the floating keys"><Phone><LayoutPage l={THREE_BARS} used={[]} active={false} buttons={5} toggles /></Phone></Cluster>
          </Stage>
          <Stage eager variant="column" style={column}>
            <Cluster label={`${w.z("layout_name")} tapped`}><RenameLayout /></Cluster>
            <Cluster label={`${w.z("layout_to_spare")} tapped, with a size that uses it`}><ToSpare /></Cluster>
            <Cluster label={`${w.z("layout_to_active")} tapped with five active layouts`}><SwapList /></Cluster>
            <Cluster label={`${w.z("layout_name_landscape")} picked there, which another size uses: the same question`}><ToSpare page={<LayoutPage l={THREE_BARS} used={[]} active={false} pressed="move" />} /></Cluster>
            <Cluster label={`${w.z("size_reset")} tapped`}><ResetList /></Cluster>
          </Stage>
          <div data-scroll-specimen="">
            <Views>
              <View name="layout-rename-short" label="A phone on its side with the keyboard open: the field and both buttons, with no title" wide><RenameLayout short state="typed" /></View>
              <View name="layout-rename-short-long" label="The same with a name that is too long: the field and the reason. The buttons are reached by scrolling" wide><RenameLayout short state="long" /></View>
              <View name="layout-rename-short-end" label="The same, scrolled to the buttons" wide><RenameLayout short state="long" scrollTo={1000} /></View>
              <View name="layout-rename-short-empty" label="With no name" wide><RenameLayout short state="empty" /></View>
              {LANGS.slice(1).map(([lang, name]) => <View key={lang} name={`layout-rename-short-${lang}`} label={name} wide><RenameLayout short state="long" w={words(lang)} /></View>)}
            </Views>
          </div>
          <Views>
            <View name="layout-rename-empty" label="No name"><RenameLayout state="empty" /></View>
            <View name="layout-rename-long" label="Over 32 characters"><RenameLayout state="long" /></View>
            <View name="size-one-pressed" label="A switch row pressed" wide><Phone><LayoutPage pressed="pad" /></Phone></View>
            <View name="size-one-reset-same" label="The list of defaults for a layout that has them: a check on that row" wide><ResetList l={PORTRAIT_L} /></View>
            <View name="size-one-pad-moved" label="The floating keys dragged to the lower left corner: the picture has them there" wide><Phone><LayoutPage l={MOVED(ONE_HAND)} used={[]} active={false} /></Phone></View>
            <View name="size-one-reset-turned" label="A layout made from the landscape defaults, in an upright window: the check is on that row, as the size is turned for it" wide><ResetList l={LANDSCAPE_L} /></View>
            <View name="size-one-reset-narrow" label="The same layout in split screen, 360 wide: a tap would make the sidebar Narrow, so there is no check" wide><ResetList l={LANDSCAPE_L} at={HALF} /></View>
            <View name="size-one-tablet" label="Tablet" wide><Phone width={TABLET} height={TABLET_HEIGHT}><LayoutPage l={DESK} used={[TABLET_NOW]} now={TABLET_NOW} buttons={3} /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Title row", `The layout's name, and ${w.z("layout_is_active")} or ${w.z("layout_is_spare")} on the second line`],
              ["Picture", `The screen with what this page sets. It follows each change at once. It is drawn for the window's size when that uses the layout, or when no size does; otherwise for the size that used it last. The line under it says which, ${w.z("layout_shown_for", "…")}. A picture, not a control. The floating keys stand in it where the layout has them, across and down: against an edge, or at the same share of the room left beside and over them`],
              ["Used by several", `${w.z("layout_shared", 2)} Under the picture, for two sizes or more. Editing is the same: there is no question before a change`],
              [w.z("layout_name"), "Opens the rename popup. The app gives the first name: that of the defaults it was made from, or that of the copied layout, with a number when it is taken (Duplicate). At most 32 characters, and two layouts may have one name"],
              [w.z("size_bars_heading"), `A row for each edge: what is on the bar on the detail line, ${w.t("value_on")} or ${w.t("value_off")}, and a chevron to the bar's page`],
              [w.t("a11y_easy"), `A switch: the buttons show in this layout or not. The detail line says where they stand, ${w.z("size_in_tab_bar")} or the bar's name`],
              [w.z("size_list"), "A switch: the button that drops down the workspaces, next to the logo. In the picture it is a wide mark in accent-primary, the color of the workspace on screen, beside the square marks of the buttons"],
              [w.p("pad_name"), `A switch, the one ${w.p("pad_toggle")} turns. While a button or menu item runs that action, the detail line says ${w.z("size_action_turns")}`],
              ["The pad's place", "Not set here. The pad is dragged on the workspace, and the place goes to the layout on screen, so every size with that layout has it"],
              [w.z("layout_to_spare"), `On an active layout. Not available while the window uses it, ${w.z("layout_to_spare_now")}, so one is always active. When other sizes use it, it asks once and names them: they are asked about again, and leave the list of screen sizes until the window comes to them. When none does, it moves at once`],
              [w.z("layout_to_active"), `On a spare layout, in the same place. With fewer than ${MOST} active it moves at once. With ${MOST}, a list of them opens. Picking one no size uses swaps the two at once. Picking one other sizes use first asks the question of ${w.z("layout_to_spare")}, with those sizes, and ${w.r("btn_cancel")} leaves both as they were. The one on screen is not available there`],
              [w.z("layout_duplicate"), "A copy with a number after the name, among the spare layouts, so it never needs one of the five places. A band says so here"],
              ["The number", `From 2 on, the first that no active or spare layout has: a copy of ${w.z("layout_name_sample_desk")} is ${nameOf(SPARE[0])}. A name that ends in a space and a number from 2 to 99 is counted on: a copy of ${nameOf(SPARE[0])} is ${nameOf(numbered(DESK, 3))}, not ${nameOf(SPARE[0])} 2. Any other number is part of the name, such as a year`],
              ["A long name", "The number is always whole. When the name with it is over 32 characters, the end of the name before the number is cut, between whole letters as they are seen, with no ellipsis and no space left at the cut. An imported name can be longer than 32, and its copy is cut the same way"],
              [w.z("size_reset"), "Opens a list of the two defaults: a layout has no orientation, so the user says which. A tap replaces everything but the name, and the title's second line says so before it. Each row takes the size the page's picture is drawn for, turned to the row's orientation: its picture is drawn at it, and the sidebar is Narrow when it is under 600 wide, otherwise Medium. The check stands on a row when the layout holds just what a tap there would put in, and on none when it does not. A tap on the row with the check closes the list and changes nothing, not even which bars are collapsed. A tap on the other opens every bar at the sizes that use the layout"],
              [w.z("layout_delete"), `Last. A spare layout asks once. Not available on an active one, ${w.z("layout_delete_active")}`],
              ["Saving", "Every change takes effect at once, as on the Buttons pages. There is no Save"],
              ["Shared by every layout", "What the buttons are, the pad's size and keys, and the keybindings. They stay on their own pages"],
            ]} />
        </Spec>

        <Spec id="layout-spare" title="Spare layouts">
          <Stage eager variant="column" style={column}>
            <Cluster label="The spare layouts, newest first"><Phone><SparePage /></Phone></Cluster>
            <Cluster label="Selecting some to delete"><Phone><SparePage picked={[0, 1, 4]} /></Phone></Cluster>
            <Cluster label="Delete tapped: asks once"><DeleteLayouts /></Cluster>
            <Cluster label="Deleted"><Phone><SparePage list={SPARE.slice(2, 4)} band={done(w.z("layout_deleted", 3))} /></Phone></Cluster>
            <Cluster label="None"><Phone><SparePage list={[]} /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="layout-spare-none-picked" label="Selecting, none yet" wide><Phone><SparePage picked={[]} /></Phone></View>
            <View name="layout-spare-all" label="All selected" wide><Phone><SparePage picked={SPARE.map((_, i) => i)} /></Phone></View>
            <View name="layout-spare-duplicated" label="On a layout's page after Duplicate" wide><Phone><LayoutPage l={DESK} used={[]} active={false} band={done(w.z("layout_duplicated", nameOf(SPARE[0])))} /></Phone></View>
            <View name="layout-spare-duplicated-number" label="After Duplicate on a layout whose name ends in a number: counted on" wide><Phone><LayoutPage l={SPARE[0]} used={[]} active={false} band={done(w.z("layout_duplicated", nameOf(numbered(DESK, 3))))} /></Phone></View>
            <View name="layout-spare-duplicated-long" label="After Duplicate on a long name: cut before the number, 32 characters with it" wide><Phone><LayoutPage l={{ ...DESK, raw: LONG_NAME }} used={[]} active={false} band={done(w.z("layout_duplicated", `${LONG_NAME.slice(0, 30).trimEnd()} 2`))} /></Phone></View>
            <View name="layout-spare-tablet" label="Tablet" wide><Phone width={TABLET} height={TABLET_HEIGHT}><SparePage /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Rows", `Newest first, so what an import added is on top. The small picture in the proportions of the window's size, the name, and the bars that are on, or ${w.z("layout_no_bars")}. A tap opens its page. No origin is shown: a layout keeps none`],
              ["Selecting", `The title row's one button, ${w.z("layout_pick")}. The rows get check boxes, ${w.z("layout_pick_all")} stands first over a rule, the title counts, and the bar has ${w.r("btn_cancel")} and ${w.z("layout_delete")}. The page's back leaves selecting, as ${w.r("btn_cancel")} does`],
              ["Delete", "Asks once with the names, three at most and then how many more. A band says how many went"],
              ["Long lists", "No search and no groups. The scroll lane shows the place, the newest are on top, and many can be deleted at once"],
              ["No New", `There is no row that makes an empty layout. ${w.z("layout_duplicate")} and ${w.z("size_reset")} give a start`],
              ["In an export", "Never. A file and a slot hold the active layouts only, and what is imported comes here"],
            ]} />
        </Spec>

        <Spec id="size-bar" title="A bar's page">
          <Stage eager variant="column" style={column}>
            <Cluster label="A sidebar with two widgets"><Phone><BarPage /></Phone></Cluster>
            <Cluster label="An edge with no bar yet"><Phone><BarPage edge="top" /></Phone></Cluster>
            <Cluster label={`${w.z("bay_width")} tapped: every step can be picked`}><WidthList l={WIDE} /></Cluster>
            <Cluster label={`${w.z("bay_add")} tapped on a sidebar`}><AddList /></Cluster>
            <Cluster label="On the top bar, with the widgets on other bars"><AddList l={THREE_BARS} edge="top" /></Cluster>
            <Cluster label="A widget's More"><WidgetMenu /></Cluster>
          </Stage>
          <Views>
            <View name="size-bar-off" label="Turned off: its widgets are kept" wide><Phone><BarPage l={OFF_KEPT} /></Phone></View>
            <View name="size-bar-hidden" label="Easy controls is off in this layout" wide><Phone><BarPage l={HIDDEN} edge="bottom" /></Phone></View>
            <View name="size-bar-tablet" label="Tablet" wide><Phone width={TABLET} height={TABLET_HEIGHT}><BarPage l={DESK} /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Title row", "Back, the bar's name, and the layout it belongs to on the second line"],
              [w.z("bay_use"), "A switch. A bar turned off keeps its width and its widgets, which are not available until it is on. Meanwhile the logo and the buttons are in the tab bar. A sidebar turned on for the first time is Narrow when the picture's size is under 600 wide, otherwise Medium"],
              [w.z("bay_width"), `Sidebars only: a list of the three steps, all available, because a layout has no size of its own to refuse one for. The title's second line says ${w.z("bay_width_drawn")}: on a screen where the workspace would get less than android-bay-workspace-min, the bar is drawn Narrow and the setting stays. The picture on the layout's page shows it as drawn`],
              [w.z("bay_widgets"), `In order, from the top of a sidebar or the left of the top and bottom bar. More opens ${w.q("qa_move_up")}, ${w.q("qa_move_down")} and, after a rule, ${w.q("qa_remove")}, as on the Buttons page`],
              [w.z("bay_add"), `A list of the three widgets, each with the bar it is on now at its end. A tap puts it last on this bar and takes it off the other. One already here is not available. ${w.z("bay_workspaces")} is not available on the top and bottom bar, and the title's second line says ${w.z("bay_side_only")}`],
              [w.q("qa_remove"), "At once. The logo and the buttons go back to the tab bar, and the workspaces stay in the Tasty menu"],
              ["An empty bar", "Allowed. It shows Collapse alone"],
            ]} />
        </Spec>

        <Spec id="size-actions" title="Actions that show and hide">
          <Stage eager variant="column" style={column}>
            <Cluster label={`A button that runs ${w.p("pad_toggle")}: the words under Action say what it changes`}><Phone><ButtonPage b={toggleButton(w)} w={w} /></Phone></Cluster>
            <Cluster label="Settings › Accessibility: the last row leads to the layouts"><Phone><AccessibilityPage /></Phone></Cluster>
            <Cluster label="An action for each bar in the Action list"><ActionList b={barButton(w)} current="bar.left" w={w} /></Cluster>
            <Cluster label="The same four on the Keybindings pages, with no default key"><Phone><GroupPage group="bars" w={w} /></Phone></Cluster>
          </Stage>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              [w.p("pad_toggle"), `Turns the floating keys on or off in the layout on screen, the same switch as on that layout's page, so every size with that layout changes. The words under the Action row say so, ${w.z("size_action_detail")}`],
              ["Actions for the bars", `Four actions, such as ${w.z("bay_toggle_left")}, in a group of their own for a button, and on the Keybindings pages with no default key. Each collapses a bar that is on or opens it, as Collapse and the button before the tabs do, and changes no layout. While the bar is off in the layout on screen, the action is not available: a button or menu item that runs it stays in place, disabled, and a key does nothing`],
              [w.z("size_where"), `The last row of Accessibility: opens ${w.z("size_title")}. Its back returns to Accessibility`],
            ]} />
        </Spec>

        <Spec id="size-values" title="Screen size values">
          <SpecTable head={["Token", "Value", "Sets"]} mono={[0, 1]}
            rows={[
              ["android-screen-picture-width", <TokenValue name="android-screen-picture-width" />, "Widest the picture on a layout's page gets"],
              ["android-screen-picture-height", <TokenValue name="android-screen-picture-height" />, "Tallest it gets. The smaller of the two scales sets its size, so the proportions are the screen's"],
              ["android-screen-picture-small-width", <TokenValue name="android-screen-picture-small-width" />, "The box of the picture at the start of a row. The picture is in its middle, and the names line up"],
              ["android-screen-picture-small-height", <TokenValue name="android-screen-picture-small-height" />, "Its height, inside the row unit"],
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

        <Spec id="size-languages" title="Layout and bar words in each language">
          <Stage eager variant="column">
            {LANGS.map(([lang, label]) => (
              <Cluster key={lang} label={`${label}: Settings, Layout, a size's list, an active and a spare layout, a name, making one spare, giving up a place, the defaults, spare layouts, selecting, none, deleting, two bars, Width, Add widget, a new size in portrait, in landscape and with five layouts, the workspace list, Accessibility, the keys of the bars`}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}><Frames lang={lang} /></div>
              </Cluster>
            ))}
          </Stage>
          <SpecTable head={["Spot", "Rule"]}
            rows={[
              ["The numbers of a size", "Values, the same in every language: width × height, with no-break spaces, so they are never parted at a line's end"],
              ["Names of layouts", "The user's words. The app writes the first name in the language in effect then, and it does not change with the language. The names in these frames are samples"],
              ["Words", "Every key has its ja, ko and zh-Hans words in strings/screen-sizes.js, written by Codex. Names of the bars and widgets are the desktop's words"],
            ]} />
        </Spec>
      </div>
    </Section>
  );
}
