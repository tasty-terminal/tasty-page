// The Buttons page of Easy controls, under Settings › Accessibility: the list of buttons, one button's page, a menu's
// page, and the Icon page. Buttons and items are added, removed and moved here; a menu's items nest up to five levels.
// The kinds, limits and first setup are the product's; this section draws the pages.
import React from "react";
import { Cluster, Section, Spec, Stage, View, Views } from "../../gallery/parts/specimen.jsx";
import { Icon } from "../../components/index.js";
import { Band, Reason, RowNote } from "../parts/feedback.jsx";
import { PopupField, PopupButton } from "../parts/input-popup.jsx";
import { ListPopupHeading, ListPopupRow } from "../parts/list-popup.jsx";
import { GroupHeading, ListRow, RowButton, RowValue } from "../parts/list-row.jsx";
import { Mark } from "../parts/mark.jsx";
import { PageFrame, TitleButton } from "../parts/page-frame.jsx";
import { arrange, slotsFor } from "../parts/action-bar.jsx";
import { ACTIONS, DEFAULT_ICONS } from "../strings/quick-actions.js";
import { Prose, SpecTable } from "./kit.jsx";
import { ConfirmBody, OverPage, Phone, TABLET, TABLET_HEIGHT, column } from "./remote-kit.jsx";
import { PORTRAIT } from "./tab-bar.jsx";
import { ColorIcon, MaskIcon, SAMPLE, firstButton, qwords } from "./easy-controls.jsx";
import { AccessibilityPage } from "./settings.jsx";
import { words } from "./keybindings.jsx";

const EN = qwords();
const GROUPS = ["workspace", "pane", "tab", "surface"];

// How many items a menu holds, nested ones included.
const deep = (items) => items.reduce((n, it) => n + 1 + (it.menu ? deep(it.menu) : 0), 0);
// The name of what a button runs. pad: it shows or hides the floating keys.
const runs = (b, w) => (b.close ? w.q("qa_action_close_menu") : b.pad ? w.p("pad_toggle") : w.a(b.run));
const detail = (b, w) => (b.menu ? w.q("qa_detail_menu", b.menu.length) : w.q("qa_detail_run", runs(b, w)));

// Settings › Accessibility › Buttons. buttons: left to right. screen: the width that sets which go under …. pressed: a
// row index, "add", or "more-<i>" for a row's More button.
export function ButtonsPage({ buttons = SAMPLE, screen = PORTRAIT, pressed, w = EN }) {
  const full = buttons.length >= 10;
  const under = arrange(buttons, slotsFor(screen, 40)).more.length;
  return (
    <PageFrame title={w.t("a11y_buttons")} sub={w.q("qa_buttons_sub", buttons.length)}
      actions={<TitleButton icon="plus" label={w.q("qa_add_button")} disabled={full} pressed={pressed === "add"} />}>
      {full && <Band tone="info" text={w.q("qa_limit_buttons")} />}
      {buttons.length === 0 && <div style={{ padding: "var(--tasty-space-md) var(--tasty-android-popup-padding-x)", fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-secondary)" }}>{w.q("qa_buttons_empty")}</div>}
      {buttons.map((b, i) => (
        <ListRow key={i} icon={b.icon} name={b.name} detail={detail(b, w)} pressed={pressed === i}
          end={<>{i < under && <Mark cut>{w.q("qa_in_more")}</Mark>}<RowButton icon="more" label={w.q("qa_row_actions")} pressed={pressed === `more-${i}`} /></>} />
      ))}
    </PageFrame>
  );
}

// The list a row's More button opens. index, count: the row's place.
function RowMenu({ name, index, count, pressed, w = EN, page }) {
  return (
    <OverPage kind="list" lang={w.lang} title={name} page={page}>
      <ListPopupRow label={w.q("qa_move_up")} disabled={index === 0} />
      <ListPopupRow label={w.q("qa_move_down")} disabled={index === count - 1} />
      <ListPopupRow label={w.q("qa_remove")} rule pressed={pressed === "remove"} />
    </OverPage>
  );
}

// The list Add button and Add item open. depthFull: the menu is at level 5, so Open a menu is not available and the
// title's second line says why.
function KindList({ title, depthFull, pressed, w = EN, page }) {
  return (
    <OverPage kind="list" lang={w.lang} title={title} sub={depthFull ? w.q("qa_limit_depth") : undefined} page={page}>
      <ListPopupRow label={w.q("qa_kind_run")} pressed={pressed === "run"} />
      <ListPopupRow label={w.q("qa_kind_menu")} disabled={depthFull} pressed={pressed === "menu"} />
    </OverPage>
  );
}

// A button's page, or an item's (item: no icon row). b: the button. named: the user gave it a name.
export function ButtonPage({ b = SAMPLE[0], item = false, named = false, level, pressed, w = EN }) {
  const isMenu = Boolean(b.menu);
  return (
    <PageFrame title={b.name} sub={level ? w.q("qa_level", level) : undefined}>
      <ListRow name={w.q("qa_kind")} pressed={pressed === "kind"} end={<RowValue>{w.q(isMenu ? "qa_kind_menu" : "qa_kind_run")}</RowValue>} />
      <ListRow name={w.q("qa_name")} endWide detail={named ? undefined : w.q("qa_name_default")} pressed={pressed === "name"} end={<RowValue>{b.name}</RowValue>} />
      {!item && <ListRow name={w.q("qa_icon")} chevron pressed={pressed === "icon"} end={<span style={{ display: "inline-flex", color: "var(--tasty-icon-button-fg)" }}><Icon name={b.icon} size="var(--tasty-icon-size-md)" /></span>} />}
      {isMenu
        ? <ListRow name={w.q("qa_menu_items")} chevron pressed={pressed === "menu"} end={<RowValue>{w.q("qa_items_count", b.menu.length)}</RowValue>} />
        : <ListRow name={w.q("qa_action")} endWide pressed={pressed === "action"} end={<RowValue>{runs(b, w)}</RowValue>} />}
      {!isMenu && b.pad && <RowNote><Reason>{w.z("size_action_detail")}</Reason></RowNote>}
      <ListRow name={w.q(item ? "qa_remove_item" : "qa_remove_button")} rule pressed={pressed === "remove"} />
    </PageFrame>
  );
}

// A menu's page. menu: { name, note, menu: items }. level: 1 to 5.
export function MenuPage({ menu = firstButton(), level = 1, pressed, w = EN }) {
  return (
    <PageFrame title={menu.name} sub={w.q("qa_level", level)}>
      <ListRow name={w.q("qa_description")} detail={w.q("qa_description_detail")} pressed={pressed === "note"} end={<RowValue>{menu.note || w.t("compare_none")}</RowValue>} />
      <GroupHeading label={w.q("qa_items_heading")} rule />
      {menu.menu.map((it, i) => (
        <ListRow key={i} name={it.name || w.a(it.run)} detail={detail(it, w)} pressed={pressed === i}
          end={<RowButton icon="more" label={w.q("qa_row_actions")} pressed={pressed === `more-${i}`} />} />
      ))}
      <ListRow icon="plus" name={w.q("qa_add_item")} pressed={pressed === "add"} />
    </PageFrame>
  );
}

// The Action list over a run button's page: the actions by group, the floating keys, the bars, then Close menu. current: the action in effect.
export function ActionList({ b = SAMPLE[0], current = "pane.split_right", w = EN }) {
  return (
    <OverPage kind="list" lang={w.lang} title={w.q("qa_action")} page={<ButtonPage b={b} pressed="action" w={w} />}>
      {GROUPS.map((g, gi) => (
        <React.Fragment key={g}>
          <ListPopupHeading label={w.t(`keybind_group_${g}`)} rule={gi > 0} />
          {ACTIONS.filter((a) => a.group === g).map((a) => <ListPopupRow key={a.id} label={w.a(a.id)} current={current === a.id} />)}
        </React.Fragment>
      ))}
      <ListPopupHeading label={w.p("pad_name")} rule />
      <ListPopupRow label={w.p("pad_toggle")} current={current === "pad"} />
      <ListPopupHeading label={w.z("size_bars_heading")} rule />
      {ACTIONS.filter((a) => a.group === "bars").map((a) => <ListPopupRow key={a.id} label={w.a(a.id)} current={current === a.id} />)}
      <ListPopupHeading label={w.q("qa_menu_group")} rule />
      <ListPopupRow label={w.q("qa_action_close_menu")} current={current === "close"} />
    </OverPage>
  );
}

// An input popup over a page: the name or the description.
function TextPopup({ title, value, placeholder, page, w = EN }) {
  return (
    <OverPage lang={w.lang} title={title} page={page} keyboard={0}
      actions={<><PopupButton label={w.r("btn_cancel")} /><PopupButton label={w.q("btn_save")} primary /></>}>
      <PopupField value={value} placeholder={placeholder} selected={Boolean(value)} caret={value ? undefined : "end"} />
    </OverPage>
  );
}

// A confirmation over a page.
function Confirm({ title, body, ok, page, w = EN }) {
  return (
    <OverPage lang={w.lang} title={title} page={page} actions={<><PopupButton label={w.r("btn_cancel")} /><PopupButton label={ok} primary /></>}>
      <ConfirmBody text={body} />
    </OverPage>
  );
}

// One icon cell, a row unit square. selected: the button's icon, marked by a selection bar along the cell's bottom.
// node: an icon drawn in the file's colors, in place of the glyph.
function Cell({ name, node, selected, pressed, label }) {
  return (
    <span role="radio" aria-checked={selected} aria-label={label}
      style={{ position: "relative", width: "var(--tasty-android-popup-row-height)", height: "var(--tasty-android-popup-row-height)", display: "inline-flex", alignItems: "center", justifyContent: "center",
        color: selected ? "var(--tasty-text-primary)" : "var(--tasty-icon-button-fg)", background: pressed ? "var(--tasty-overlay-active)" : "transparent" }}>
      {node || <Icon name={name} size="var(--tasty-icon-size-md)" />}
      {selected && <span aria-hidden="true" style={{ position: "absolute", left: "var(--tasty-space-sm)", right: "var(--tasty-space-sm)", bottom: "var(--tasty-space-xs)", height: "var(--tasty-selection-edge-width)", background: "var(--tasty-accent-primary)" }} />}
    </span>
  );
}
const grid = { flex: "none", display: "flex", flexWrap: "wrap", padding: "0 var(--tasty-space-sm)" };

// The Icon page. current: the selected icon. yours: the user's SVG files, shown here by stand-in glyphs. band: a result.
// The user's files are drawn by stand-in glyphs of vendor/icons, as the page cannot hold a user's file.
// own: the picture a floating key draws from the key itself, the first choice of that key's Icon page; "own" selects it.
export function IconPage({ current = "split", yours = [], band = null, own = null, pressed, w = EN }) {
  return (
    <PageFrame title={w.q("qa_icon")}>
      {band}
      {own && <><GroupHeading label={w.p("pad_icon_own")} /><div role="radiogroup" style={grid}><Cell node={own} label={w.p("pad_icon_own")} selected={current === "own"} pressed={pressed === "own"} /></div></>}
      <GroupHeading label={w.q("qa_icons_tasty")} rule={Boolean(own)} />
      <div role="radiogroup" style={grid}>{DEFAULT_ICONS.map((n) => <Cell key={n} name={n} label={w.q(`qa_icon_${n}`)} selected={current === n} pressed={pressed === n} />)}</div>
      <GroupHeading label={w.q("qa_icons_yours")} rule />
      {yours.length > 0 && <div role="radiogroup" style={grid}>{yours.map((y) => <Cell key={y.file} name={y.glyph} node={y.colored ? <ColorIcon /> : null} label={y.file} selected={current === y.file} pressed={pressed === y.file} />)}</div>}
      <ListRow icon="plus" name={w.q("qa_add_svg")} pressed={pressed === "add"} />
    </PageFrame>
  );
}

const YOURS = [{ file: "deploy.svg", glyph: "globe" }, { file: "db.svg", glyph: "hash" }];
const WITH_COLORED = [...YOURS, { file: "melon.svg", colored: true }];

// The question after an SVG file is picked: titled with the file's name, how to draw it. Each row leads with the file
// drawn that way. A tap adds the file drawn so and selects it; a tap outside, or back, adds nothing.
function ColorList({ file = "melon.svg", pressed, w = EN }) {
  return (
    <OverPage lang={w.lang} kind="list" title={file} sub={w.q("qa_svg_color_sub")} page={<IconPage current="split" yours={YOURS} pressed="add" w={w} />}>
      <ListPopupRow label={w.q("qa_svg_color_theme")} iconNode={<MaskIcon />} pressed={pressed === "theme"} />
      <ListPopupRow label={w.q("qa_svg_color_file")} iconNode={<ColorIcon />} pressed={pressed === "file"} />
    </OverPage>
  );
}
const failBand = (file, why, w = EN) => <Band tone="error" title={w.q("qa_svg_failed", file)} text={w.q(why)} closable />;
const TEN = Array.from({ length: 10 }, (_, i) => ({ ...SAMPLE[i % SAMPLE.length], name: i < 5 ? SAMPLE[i].name : EN.q("qa_menu_default", i - 2) }));
const first = firstButton();
const paneMenu = { ...first.menu[1] };
const fifth = { name: EN.q("qa_menu_default", 5), note: "", menu: [{ run: "pane.close" }, { close: true, name: EN.q("qa_cancel") }] };

// The length-sensitive spots in one language.
function Frames({ lang }) {
  const w = { ...qwords(lang), ...words(lang), q: qwords(lang).q };
  const b = { ...firstButton(w), menu: firstButton(w).menu };
  return (
    <>
      <Phone lang={lang}><ButtonsPage buttons={[b, { ...SAMPLE[0], name: w.a("pane.split_right") }, { ...SAMPLE[4], name: w.a("surface.close") }, { ...SAMPLE[3], name: w.a("tab.new") }]} w={w} /></Phone>
      <Phone lang={lang}><ButtonPage b={b} w={w} /></Phone>
      <Phone lang={lang}><MenuPage menu={b.menu[0].menu[1]} level={3} w={w} /></Phone>
      <Phone lang={lang}><IconPage yours={YOURS} band={failBand("photo.png", "qa_svg_cant_draw", w)} w={w} /></Phone>
      <ColorList w={w} />
      <KindList title={w.q("qa_add_item")} depthFull w={w} page={<MenuPage menu={fifth} level={5} w={w} />} />
    </>
  );
}
const LANGS = [["en", "English"], ["ja", "Japanese"], ["ko", "Korean"], ["zh-Hans", "Simplified Chinese"]];

export function EasyButtonsSection() {
  const w = { ...EN, ...words(), q: EN.q };
  return (
    <Section id="easy-buttons" title="Easy controls buttons">
      <div>
        <Spec id="easy-buttons-page" title="Buttons page">
          <Stage eager variant="column" style={column}>
            <Cluster label="Settings › Accessibility"><Phone><AccessibilityPage buttons={5} pressed="buttons" /></Phone></Cluster>
            <Cluster label="Five buttons; at this width the first three are under …"><Phone><ButtonsPage w={w} /></Phone></Cluster>
            <Cluster label="As after a new install"><Phone><ButtonsPage buttons={[first]} w={w} /></Phone></Cluster>
            <Cluster label="Ten: Add not available, and a band says why"><Phone><ButtonsPage buttons={TEN} w={w} /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="easy-buttons-none" label="No buttons"><Phone><ButtonsPage buttons={[]} w={w} /></Phone></View>
            <View name="easy-buttons-add" label="Add pressed: what kind"><KindList title={w.q("qa_add_button")} w={w} page={<ButtonsPage pressed="add" w={w} />} /></View>
            <View name="easy-buttons-row-menu" label="A row's More: move and remove"><RowMenu name={SAMPLE[1].name} index={1} count={5} w={w} page={<ButtonsPage pressed="more-1" w={w} />} /></View>
            <View name="easy-buttons-row-menu-first" label="The first row's More"><RowMenu name={SAMPLE[0].name} index={0} count={5} w={w} page={<ButtonsPage pressed="more-0" w={w} />} /></View>
            <View name="easy-buttons-tablet" label="Tablet: all five fit, no mark" wide><Phone width={TABLET} height={TABLET_HEIGHT}><ButtonsPage screen={TABLET} w={w} /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Title row", `Back, ${w.t("a11y_buttons")}, and ${w.q("qa_buttons_sub", 5)} on the second line. An add button at the end; with ten buttons it stays in place, not available, and an info band says ${w.q("qa_limit_buttons")}`],
              ["Order", "Top to bottom is the order of the buttons: left to right in the tab bar, the top bar and the bottom bar, top to bottom on a sidebar"],
              ["Row", "The button's icon, its name, and what it does on the detail line. At the end the More button, a row unit square. A tap on the row opens the button's page"],
              [w.q("qa_in_more"), "A mark on the rows the … button stands for where the buttons are now, the tab bar or a bar, at the window's size, so the user sees which buttons stay in view. It changes with the size, and no row has it while the buttons do not show at this size"],
              ["More", `A list titled with the button's name: ${w.q("qa_move_up")}, ${w.q("qa_move_down")}, then ${w.q("qa_remove")} after a rule. Moving needs no drag, so touch and a keyboard work the same; the first row cannot move up and the last cannot move down. Remove asks first when the button opens a menu`],
              ["Add", `A list of the two kinds, ${w.q("qa_kind_run")} and ${w.q("qa_kind_menu")}. The new button goes last, and its page opens`],
              ["None", `A text block, ${w.q("qa_buttons_empty")}`],
            ]} />
        </Spec>

        <Spec id="easy-button" title="A button">
          <Stage eager variant="column" style={column}>
            <Cluster label="A run button, default name"><Phone><ButtonPage w={w} /></Phone></Cluster>
            <Cluster label="A menu button, named by the user"><Phone><ButtonPage b={SAMPLE[1]} named w={w} /></Phone></Cluster>
            <Cluster label="Action tapped: the actions, then Close menu"><ActionList w={w} /></Cluster>
            <Cluster label="Name tapped"><TextPopup title={w.q("qa_name")} value={SAMPLE[1].name} w={w} page={<ButtonPage b={SAMPLE[1]} pressed="name" w={w} />} /></Cluster>
          </Stage>
          <Views>
            <View name="easy-button-name-empty" label="Name emptied: the default name as a placeholder"><TextPopup title={w.q("qa_name")} value="" placeholder={w.a("pane.split_right")} w={w} page={<ButtonPage pressed="name" w={w} />} /></View>
            <View name="easy-button-remove" label="Remove a menu button"><Confirm title={w.q("qa_remove_title", first.name)} body={w.q("qa_remove_menu_body", deep(first.menu))} ok={w.q("qa_remove")} w={w} page={<ButtonPage b={first} pressed="remove" w={w} />} /></View>
            <View name="easy-button-kind" label="A menu button changed to run: asks once"><Confirm title={w.q("qa_kind_title")} body={w.q("qa_kind_body", deep(first.menu))} ok={w.q("qa_kind_ok")} w={w} page={<ButtonPage b={first} pressed="kind" w={w} />} /></View>
          </Views>
          <SpecTable head={["Row", "Rule"]}
            rows={[
              [w.q("qa_kind"), `${w.q("qa_kind_run")} or ${w.q("qa_kind_menu")}. A tap opens the list of the two, with the check on the one in effect`],
              [w.q("qa_name"), `The name at the end, in the room the label leaves. While it is the default, the detail line says ${w.q("qa_name_default")}: the action's name for a run button, ${w.q("qa_menu_default", 1)} and the next free number for a menu. A tap opens the input popup; saving it empty goes back to the default`],
              [w.q("qa_icon"), "The icon at the end, then a chevron: opens the Icon page. Every button has one; a new one takes the list icon for a menu and the plus for a run button"],
              [w.q("qa_action"), `For a run button: the action's name at the end, whole: it takes the room the label leaves, not half the row. A tap opens the list of actions by group, the check on the one in effect, then ${w.p("pad_toggle")}, the four that show or hide a bar, and ${w.q("qa_action_close_menu")} last, each in a group of its own`],
              [w.q("qa_menu_items"), "For a menu button: how many items, then a chevron. Opens the menu's page"],
              [w.q("qa_remove_button"), `Last, after a rule. A run button goes at once; a menu button asks first, ${w.q("qa_remove_title", "%1$s")}, with how many items go with it`],
              ["Changing kind", `A menu button changed to ${w.q("qa_kind_run")} asks once, ${w.q("qa_kind_title")}, with how many items go. ${w.q("qa_kind_ok")} changes the kind and deletes the items; a change back starts an empty menu. A run button changed to ${w.q("qa_kind_menu")} changes at once, with an empty menu`],
            ]} />
        </Spec>

        <Spec id="easy-menu-page" title="A menu's page">
          <Stage eager variant="column" style={column}>
            <Cluster label="Level 1: the first setup's menu"><Phone><MenuPage w={w} /></Phone></Cluster>
            <Cluster label="Level 3: a confirmation menu"><Phone><MenuPage menu={first.menu[0].menu[1]} level={3} w={w} /></Phone></Cluster>
            <Cluster label="Add item at level 5: Open a menu not available"><KindList title={w.q("qa_add_item")} depthFull w={w} page={<MenuPage menu={fifth} level={5} pressed="add" w={w} />} /></Cluster>
          </Stage>
          <Views>
            <View name="easy-menu-page-note" label="Description tapped"><TextPopup title={w.q("qa_description")} value={first.menu[0].menu[1].note} w={w} page={<MenuPage menu={first.menu[0].menu[1]} level={3} pressed="note" w={w} />} /></View>
            <View name="easy-menu-page-item" label="An item that opens a menu"><Phone><ButtonPage b={paneMenu} item level={2} w={w} /></Phone></View>
            <View name="easy-menu-page-run-item" label="An item that runs Close menu"><Phone><ButtonPage b={first.menu[0].menu[1].menu[1]} item level={3} named w={w} /></Phone></View>
            <View name="easy-menu-page-empty" label="A new menu, no items"><Phone><MenuPage menu={{ name: w.q("qa_menu_default", 2), menu: [] }} w={w} /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Title row", `Back, the menu's name, and ${w.q("qa_level", 2)} on the second line, so the depth is always in view`],
              [w.q("qa_description"), `The words above the menu's items, cut at the row's end, or ${w.t("compare_none")}. A tap opens the input popup; saved empty, the menu has none and starts with its rows`],
              [w.q("qa_items_heading"), "The items in the menu's order: name, what each does on the detail line, and the More button: move up, move down, remove. A tap opens the item's page, the button page without the Icon row"],
              [w.q("qa_add_item"), `Last, with a plus. Opens the list of the two kinds. At level 5, ${w.q("qa_kind_menu")} stays in place, not available, and the list's title says ${w.q("qa_limit_depth")}`],
              ["Empty", `The heading and Add item. The menu itself shows ${w.q("qa_menu_empty")}`],
            ]} />
        </Spec>

        <Spec id="easy-icon-page" title="Icon page">
          <Stage eager variant="column" style={column}>
            <Cluster label="The ten Tasty icons, no file of the user's yet"><Phone><IconPage w={w} /></Phone></Cluster>
            <Cluster label="Two SVG files added, one selected"><Phone><IconPage current="deploy.svg" yours={YOURS} w={w} /></Phone></Cluster>
            <Cluster label="An SVG picked: how to draw it"><ColorList w={w} /></Cluster>
            <Cluster label="Added in its own colors and selected"><Phone><IconPage current="melon.svg" yours={WITH_COLORED} w={w} /></Phone></Cluster>
            <Cluster label="A file that is not an SVG"><Phone><IconPage yours={YOURS} band={failBand("photo.png", "qa_svg_not_svg")} w={w} /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="easy-icon-cant-draw" label="An SVG with nothing to draw"><Phone><IconPage yours={YOURS} band={failBand("gradient.svg", "qa_svg_cant_draw")} w={w} /></Phone></View>
            <View name="easy-icon-unreadable" label="A file that can't be read"><Phone><IconPage band={failBand("logo.svg", "qa_svg_unreadable")} w={w} /></Phone></View>
            <View name="easy-icon-pressed" label="A cell pressed"><Phone><IconPage pressed="rocket" w={w} /></Phone></View>
            <View name="easy-icon-colored-pressed" label="A cell in the file's colors pressed"><Phone><IconPage current="deploy.svg" yours={WITH_COLORED} pressed="melon.svg" w={w} /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Cells", "A row unit square each, the glyph in the middle, in rows of whole cells so the page keeps its whole rows. A tap picks the icon at once and the page stays open; Back returns to the button"],
              ["Selected", "A selection bar in accent-primary along the cell's bottom, and the glyph in primary ink. Read as a radio group"],
              [w.q("qa_icons_yours"), `The user's files after the Tasty icons, newest last, then ${w.q("qa_add_svg")}, which opens the system file picker. The file is copied into the app, and the new icon is selected`],
              ["A file that fails", `An error band over the page that names the file: ${w.q("qa_svg_not_svg")} ${w.q("qa_svg_unreadable")} ${w.q("qa_svg_cant_draw")} Nothing is added and the selection stays`],
              ["Drawing", "A file added in the theme's color is a one-color shape in the cell's ink; one added in its own colors is drawn as it is, and a pressed cell puts the pressed ground behind it. The cells here use stand-ins: glyphs for the first, the app's mark for the second"],
              ["How to draw it", `After the file is picked and read, a list popup titled with the file's name, ${w.q("qa_svg_color_sub")} on the second line, and two rows, each leading with the file drawn that way: ${w.q("qa_svg_color_theme")}, then ${w.q("qa_svg_color_file")}. A tap adds the file drawn so and selects it. A tap outside or back adds nothing. A file that fails shows its band without asking`],
              ["Changing it later", "Not drawn: the choice is made when the file is added. To change it, the file is added again"],
              ["Removing a file", "The page has no way to remove one: the app deletes a file no button and no floating key uses by itself, so a file leaves the list when the last one that used it takes another icon and the page is opened again"],
            ]} />
        </Spec>

        <Spec id="easy-languages" title="Easy controls words in each language">
          <Stage eager variant="column">
            {LANGS.map(([lang, label]) => (
              <Cluster key={lang} label={`${label}: Buttons, a button, a confirmation menu's page, Icon with a failure, how to draw an SVG, Add item at level 5`}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}><Frames lang={lang} /></div>
              </Cluster>
            ))}
          </Stage>
          <SpecTable head={["Spot", "Rule"]}
            rows={[
              ["Rows", "Name and detail one line each, cut at the end; the In … mark is cut before the More button gives way"],
              ["Words", "Every key has its ja, ko and zh-Hans words in strings/quick-actions.js, written by Codex. The action names are the app's; the drafts beside them are for length only"],
            ]} />
          <Prose k="easyLanguagesNote" />
        </Spec>
      </div>
    </Section>
  );
}
