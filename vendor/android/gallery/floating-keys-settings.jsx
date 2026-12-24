// The floating keys' settings: whether they show, which is set for each screen size (screen-sizes.jsx), and under
// Settings › Accessibility the Size and keys page with the pad as a grid
// to tap, one cell's page, the Key page where a key and its modifiers are picked by touch alone, and the Icon page. Every
// choice takes effect at once, as on the Buttons pages. What a key types is the product's; this section draws the pages.
import React from "react";
import { Cluster, Section, Spec, Stage, View, Views } from "../../gallery/parts/specimen.jsx";
import { FormBar } from "../parts/form.jsx";
import { KeyChord } from "../parts/key-chip.jsx";
import { KEY_GLYPHS, KeyFace, KeyGlyph, MOD_GLYPHS, PageKey, splitChord } from "../parts/floating-keys.jsx";
import { ListPopupRow } from "../parts/list-popup.jsx";
import { GroupHeading, ListRow, RowValue } from "../parts/list-row.jsx";
import { PageFrame } from "../parts/page-frame.jsx";
import { PopupButton } from "../parts/input-popup.jsx";
import { Icon } from "../../components/index.js";
import { ACTIONS } from "../strings/quick-actions.js";
import { SpecTable } from "./kit.jsx";
import { ConfirmBody, OverPage, Phone, TABLET, TABLET_HEIGHT, column } from "./remote-kit.jsx";
import { ActionList, ButtonPage, IconPage } from "./easy-buttons.jsx";
import { FIRST, MIXED } from "./floating-keys.jsx";
import { AccessibilityPage } from "./settings.jsx";
import { LayoutPage } from "./screen-sizes.jsx";
import { words } from "./keybindings.jsx";

const EN = words();
const ROWS = 5;
const COLS = 6;

// The app action a combination runs, when Keybindings gives it one.
const actionOf = (chord) => ACTIONS.find((a) => a.keys.includes(chord));
const inset = { flex: "none", padding: "0 var(--tasty-android-popup-padding-x) var(--tasty-space-md)" };

// Settings › Accessibility › Size and keys. pad: the pad. pressed: "rows", "cols", "reset", or a cell's index.
export function PadPage({ pad = FIRST, first = pad === FIRST, pressed, w = EN }) {
  return (
    <PageFrame title={w.p("pad_layout")}>
      <ListRow name={w.p("pad_rows")} pressed={pressed === "rows"} end={<RowValue>{pad.rows}</RowValue>} />
      <ListRow name={w.p("pad_columns")} pressed={pressed === "cols"} end={<RowValue>{pad.cols}</RowValue>} />
      <GroupHeading label={w.p("pad_keys_heading")} rule />
      <div style={{ flex: "none", padding: "0 var(--tasty-android-popup-padding-x)", fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-secondary)" }}>{w.p("pad_cell_hint")}</div>
      <div style={{ ...inset, paddingTop: "var(--tasty-space-md)", display: "grid", gridTemplateColumns: `repeat(${pad.cols}, var(--tasty-android-pad-key-size))`, gap: "var(--tasty-android-pad-gap)", justifyContent: "center" }}>
        {Array.from({ length: pad.rows * pad.cols }, (_, i) => {
          const key = pad.keys[i];
          return <PageKey key={i} empty={!key} pressed={pressed === i} label={`${w.p("pad_cell_title", Math.floor(i / pad.cols) + 1, (i % pad.cols) + 1)}, ${key ? key.chord : w.p("pad_cell_empty")}`}>{key && <KeyFace {...key} />}</PageKey>;
        })}
      </div>
      <ListRow name={w.p("pad_reset")} rule disabled={first} reason={w.p("pad_reset_same")} pressed={pressed === "reset"} />
    </PageFrame>
  );
}

// The list of the Rows or the Columns row.
function CountList({ kind = "rows", pad = MIXED, w = EN }) {
  const rows = kind === "rows";
  return (
    <OverPage kind="list" lang={w.lang} title={w.p(rows ? "pad_rows" : "pad_columns")} page={<PadPage pad={pad} pressed={kind} w={w} />}>
      {Array.from({ length: rows ? ROWS : COLS }, (_, i) => <ListPopupRow key={i} label={String(i + 1)} current={i + 1 === pad[kind]} />)}
    </OverPage>
  );
}

function Confirm({ title, body, ok, page, w = EN }) {
  return (
    <OverPage lang={w.lang} title={title} page={page} actions={<><PopupButton label={w.r("btn_cancel")} /><PopupButton label={ok} primary /></>}>
      <ConfirmBody text={body} />
    </OverPage>
  );
}
const Shrink = ({ n = 4, w = EN }) => <Confirm title={w.p("pad_shrink_title")} body={w.p("pad_shrink_body", n)} ok={w.p("pad_shrink_ok")} w={w} page={<PadPage pad={MIXED} pressed="rows" w={w} />} />;
const Reset = ({ w = EN }) => <Confirm title={w.p("pad_reset_title")} body={w.p("pad_reset_body")} ok={w.p("pad_reset_ok")} w={w} page={<PadPage pad={MIXED} pressed="reset" w={w} />} />;

// The page of a cell that holds a key. at: [row, column], from 1. entry: the key.
export function CellPage({ at = [1, 2], entry = { chord: "Ctrl+C" }, pressed, w = EN }) {
  const action = actionOf(entry.chord);
  return (
    <PageFrame title={w.p("pad_cell_title", ...at)}>
      <ListRow name={w.p("pad_key")} detail={action && w.q("qa_detail_run", w.a(action.id))} chevron pressed={pressed === "key"} end={<KeyChord chord={entry.chord} />} />
      <ListRow name={w.q("qa_icon")} chevron pressed={pressed === "icon"} end={<span style={{ display: "inline-flex", color: "var(--tasty-icon-button-fg)" }}><KeyFace {...entry} /></span>} />
      <ListRow name={w.p("pad_move")} pressed={pressed === "move"} />
      <ListRow name={w.p("pad_clear")} rule pressed={pressed === "clear"} />
    </PageFrame>
  );
}

// The Move list of a cell in the top row.
function MoveList({ w = EN }) {
  return (
    <OverPage kind="list" lang={w.lang} title={w.p("pad_move")} sub={w.p("pad_move_sub")} page={<CellPage pressed="move" w={w} />}>
      <ListPopupRow label={w.q("qa_move_up")} disabled />
      <ListPopupRow label={w.q("qa_move_down")} />
      <ListPopupRow label={w.p("pad_move_left")} />
      <ListPopupRow label={w.p("pad_move_right")} />
    </OverPage>
  );
}

const SPECIAL = ["Esc", "Tab", "Enter", "Backspace", "Delete", "Insert", "Up", "Down", "Space", "Left", "Right", "Home", "PageUp", "PageDown", "End"];
const SETS = [
  ["letters", [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"]],
  ["digits", [..."1234567890"]],
  ["symbols", [..."-=,.;'[]\\`/"]],
  ["function", Array.from({ length: 12 }, (_, i) => `F${i + 1}`)],
];
const columns = (n) => ({ ...inset, display: "grid", gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, gap: "var(--tasty-android-pad-gap)" });

// The Key page: every key to pick by touch, and the four modifiers in a bar that stays at the bottom. chord: the key in
// effect, or none in an empty cell. mods: modifiers turned on while no key is picked yet.
export function KeyPage({ chord, mods = chord ? splitChord(chord).mods : [], pressed, w = EN }) {
  const key = chord && splitChord(chord).key;
  return (
    <PageFrame title={w.p("pad_key")} sub={chord || w.p("pad_key_none")}
      bar={(
        <FormBar>
          <div role="group" aria-label={w.p("pad_modifiers")} style={{ flex: 1, display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "var(--tasty-android-pad-gap)" }}>
            {Object.entries(MOD_GLYPHS).map(([m, icon]) => <PageKey key={m} role="checkbox" label={m} name={m} selected={mods.includes(m)} pressed={pressed === m}><Icon name={icon} size="var(--tasty-icon-size-md)" /></PageKey>)}
          </div>
        </FormBar>
      )}>
      <GroupHeading label={w.p("pad_group_special")} />
      <div role="radiogroup" aria-label={w.p("pad_group_special")} style={columns(3)}>
        {SPECIAL.map((n) => <PageKey key={n} role="radio" label={n} name={n} selected={key === n} pressed={pressed === n}>{KEY_GLYPHS[n] && <KeyGlyph name={n} size="icon-size-md" />}</PageKey>)}
      </div>
      {SETS.map(([id, list]) => (
        <React.Fragment key={id}>
          <GroupHeading label={w.p(`pad_group_${id}`)} rule />
          <div role="radiogroup" aria-label={w.p(`pad_group_${id}`)} style={columns(6)}>
            {list.map((n) => <PageKey key={n} role="radio" label={n} selected={key === n} pressed={pressed === n}><KeyGlyph name={n} /></PageKey>)}
          </div>
        </React.Fragment>
      ))}
    </PageFrame>
  );
}

const KeyIcon = ({ current = "own", w = EN }) => <IconPage current={current} own={<KeyFace chord="Ctrl+C" />} w={w} />;
const toggleButton = (w) => ({ name: w.p("pad_toggle"), icon: "command", pad: true });

// The length-sensitive spots in one language.
function Frames({ lang }) {
  const w = words(lang);
  return (
    <>
      <Phone lang={lang}><AccessibilityPage keys={11} w={w} /></Phone>
      <Phone lang={lang}><PadPage w={w} /></Phone>
      <Shrink w={w} />
      <Reset w={w} />
      <Phone lang={lang}><CellPage entry={{ chord: "Alt+Shift+W" }} w={w} /></Phone>
      <MoveList w={w} />
      <Phone lang={lang}><KeyPage w={w} /></Phone>
      <Phone lang={lang}><KeyIcon w={w} /></Phone>
      <Phone lang={lang}><ButtonPage b={toggleButton(w)} w={w} /></Phone>
    </>
  );
}
const LANGS = [["en", "English"], ["ja", "Japanese"], ["ko", "Korean"], ["zh-Hans", "Simplified Chinese"]];

export function FloatingKeysSettingsSection() {
  const w = EN;
  return (
    <Section id="floating-keys-settings" title="Floating keys settings">
      <div>
        <Spec id="pad-switch" title="Turning it on">
          <Stage eager variant="column" style={column}>
            <Cluster label={`Settings › ${w.z("size_title")}, the layout on screen: on, as after a new install`}><Phone><LayoutPage pressed="pad" /></Phone></Cluster>
            <Cluster label="Settings › Accessibility: what the pad is, the same in every layout"><Phone><AccessibilityPage /></Phone></Cluster>
            <Cluster label="The action for an Easy controls button"><ActionList b={toggleButton(w)} current="pad" w={w} /></Cluster>
            <Cluster label="A button that runs it"><Phone><ButtonPage b={toggleButton(w)} w={w} /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="pad-layout-pressed" label="Size and keys pressed"><Phone><AccessibilityPage pressed="layout" /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              [w.p("pad_name"), `A switch row on the page of each layout, in Settings › ${w.z("size_title")}. On in the first layout after a new install. A tap turns it at once; the pad appears or goes on the workspace when Settings closes`],
              [w.p("pad_layout"), `Under ${w.t("settings_accessibility")}, after Easy controls: how many keys the pad has, then a chevron. Available while the pad is off, so it can be set first`],
              [w.p("pad_toggle"), `An action for an Easy controls button or menu item, in a group of its own in the Action list. It turns the switch of the layout on screen and no other, so Settings always says what is on screen, and the words under the Action row say so too, ${w.z("size_action_detail")}. Not an action on the Keybindings pages`],
            ]} />
        </Spec>

        <Spec id="pad-page" title="Size and keys">
          <Stage eager variant="column" style={column}>
            <Cluster label="The first setup"><Phone><PadPage /></Phone></Cluster>
            <Cluster label="A pad the user made, with one empty cell"><Phone><PadPage pad={MIXED} /></Phone></Cluster>
            <Cluster label="Rows tapped"><CountList /></Cluster>
            <Cluster label="Fewer rows, with keys in the last one: asks once"><Shrink n={3} /></Cluster>
          </Stage>
          <Views>
            <View name="pad-page-cols" label="Columns tapped"><CountList kind="cols" /></View>
            <View name="pad-page-cell-pressed" label="A cell pressed"><Phone><PadPage pad={MIXED} pressed={9} /></Phone></View>
            <View name="pad-page-reset" label="Reset tapped: asks once"><Reset /></View>
            <View name="pad-page-full" label="The largest size, most of it empty"><Phone><PadPage pad={{ rows: ROWS, cols: COLS, keys: FIRST.keys }} /></Phone></View>
            <View name="pad-page-tablet" label="Tablet" wide><Phone width={TABLET} height={TABLET_HEIGHT}><PadPage /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              [`${w.p("pad_rows")}, ${w.p("pad_columns")}`, `The number at the end. A tap opens a list, 1 to ${ROWS} or 1 to ${COLS}, with the check on the one in effect`],
              ["Grid", "The pad's cells at their real size and places, opaque. A key shows its picture; an empty cell has a dashed edge and a plus. A tap on a key opens the cell's page; a tap on an empty cell opens the Key page at once"],
              ["Larger", "New cells come at the right and at the bottom, empty. The keys there keep their row and column"],
              ["Smaller", `Columns go from the right and rows from the bottom. With no key in them the size changes at once. With keys in them it asks, ${w.p("pad_shrink_title")}, with how many keys go; ${w.p("pad_shrink_ok")} removes them, and a larger size later does not bring them back`],
              [w.p("pad_reset"), `Last, after a rule. Asks, then puts back 2 rows of 3 with the first six keys and their own pictures. The switch and the pad's place stay. While the pad is the first setup, the row is not available and says ${w.p("pad_reset_same")}`],
              ["Saving", "Every change takes effect at once, as on the Buttons pages. There is no Save"],
            ]} />
        </Spec>

        <Spec id="pad-cell" title="A cell">
          <Stage eager variant="column" style={column}>
            <Cluster label="Ctrl+C in row 1, column 2"><Phone><CellPage /></Phone></Cluster>
            <Cluster label="A key that Keybindings gives an action"><Phone><CellPage at={[3, 1]} entry={{ chord: "Alt+T", icon: "terminal" }} /></Phone></Cluster>
            <Cluster label="Move tapped, in the top row"><MoveList /></Cluster>
            <Cluster label="Icon tapped: the key's own picture first"><Phone><KeyIcon /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="pad-cell-letter" label="A letter key alone"><Phone><CellPage at={[2, 4]} entry={{ chord: "Y" }} /></Phone></View>
            <View name="pad-cell-icon-picked" label="A Tasty icon picked"><Phone><KeyIcon current="close" /></Phone></View>
          </Views>
          <SpecTable head={["Row", "Rule"]}
            rows={[
              [w.p("pad_key"), `The combination as a chip, then a chevron: opens the Key page. When Keybindings gives it an action, the detail line says so, ${w.q("qa_detail_run", w.a("tab.new"))}: the pad types as a keyboard does, so the action runs and the key does not reach the terminal`],
              [w.q("qa_icon"), `The picture, then a chevron: opens the Icon page of the Easy controls buttons, with ${w.p("pad_icon_own")} as a first group. That one is in effect until the user picks another, and follows the key when the key changes. A picked icon stays when the key changes`],
              [w.p("pad_move"), "A list of four: up, down, left, right. The key changes places with the cell on that side, empty or not, and the page's title follows it. A side with no cell is not available. No drag, so touch, a keyboard and a screen reader work the same"],
              [w.p("pad_clear"), "Last, after a rule. Empties the cell at once and returns to Size and keys. The cell stays in its place"],
            ]} />
        </Spec>

        <Spec id="pad-key-page" title="Picking a key by touch">
          <Stage eager variant="column" style={column}>
            <Cluster label="An empty cell: nothing picked"><Phone><KeyPage /></Phone></Cluster>
            <Cluster label="Ctrl+C in effect"><Phone><KeyPage chord="Ctrl+C" /></Phone></Cluster>
            <Cluster label="PageUp alone"><Phone><KeyPage chord="PageUp" /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="pad-key-mods-first" label="Ctrl and Alt turned on, no key yet" wide><Phone><KeyPage mods={["Ctrl", "Alt"]} /></Phone></View>
            <View name="pad-key-pressed" label="A key pressed"><Phone><KeyPage chord="Ctrl+C" pressed="D" /></Phone></View>
            <View name="pad-key-tablet" label="Tablet" wide><Phone width={TABLET} height={TABLET_HEIGHT}><KeyPage chord="Ctrl+C" /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Title row", `Back, ${w.p("pad_key")}, and the combination on the second line, or ${w.p("pad_key_none")}. The row stays while the keys scroll, so the result is always in view`],
              ["Keys", "One is picked at a time, in effect at once; the page stays open. Every key the app has a name for, in five groups. Special keys have their picture and their name, so the picture is learned here; the others have their legend"],
              ["Modifiers", "Ctrl, Alt, Shift and Meta in the bar at the bottom, which stays while the keys scroll. Each tap turns one on or off, at once. None is needed: a letter, a digit, a symbol or a special key can stand alone"],
              ["Picked", "A selection bar in accent-primary along the bottom, and semibold words"],
              ["No key yet", "Modifiers alone are not a key: the cell stays empty until a key is picked. Back then leaves it empty"],
              ["Back", "Returns to the page that opened it: the cell's page, or Size and keys for a cell that was empty"],
              ["Same key twice", "Allowed. Two cells can hold the same key"],
              ["A hardware keyboard", "No recording here. The page reaches every key by touch, Esc included, which recording cannot take. With a keyboard connected, Tab and Enter work on the page as on any page"],
            ]} />
        </Spec>

        <Spec id="pad-languages" title="Floating keys words in each language">
          <Stage eager variant="column">
            {LANGS.map(([lang, label]) => (
              <Cluster key={lang} label={`${label}: Accessibility, Size and keys, a smaller size, a reset, a cell, Move, the Key page, Icon, a button that shows or hides it`}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}><Frames lang={lang} /></div>
              </Cluster>
            ))}
          </Stage>
          <SpecTable head={["Spot", "Rule"]}
            rows={[
              ["Key names", "Values, the same in every language"],
              ["Words", "Every key has its ja, ko and zh-Hans words in strings/floating-keys.js, written by Codex"],
            ]} />
        </Spec>
      </div>
    </Section>
  );
}
