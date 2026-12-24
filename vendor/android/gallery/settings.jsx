// Settings: the page the Tasty menu's Settings row opens, and the pages under it. Every step is a list; a row that
// opens a page goes one step down, and Back goes one step up. General holds the app language; Keybindings and
// Import and export have sections of their own; Layout is in screen-sizes.jsx; Accessibility holds Easy controls and the floating
// keys. Which settings there are, their
// defaults and when a choice applies are the product's; this section draws them. The last specs give the rules a new
// setting and a new page follow, and the words in each language.
import React from "react";
import { Cluster, Section, Spec, Stage, View, Views } from "../../gallery/parts/specimen.jsx";
import { ListPopupRow } from "../parts/list-popup.jsx";
import { GroupHeading, ListRow, RowValue } from "../parts/list-row.jsx";
import { Mark } from "../parts/mark.jsx";
import { PageFrame } from "../parts/page-frame.jsx";
import { SWITCH_TOKENS } from "../parts/switch.jsx";
import { LANGUAGE_NAMES, st } from "../strings/settings.js";
import { COPY } from "./copy.js";
import { Prose, SpecTable, TokenValue } from "./kit.jsx";
import { Screen, TALL } from "./popup-menu.jsx";
import { PORTRAIT } from "./tab-bar.jsx";
import { OverPage, Phone, TABLET, TABLET_HEIGHT, column } from "./remote-kit.jsx";
import { LANGS } from "./remote-languages.jsx";
import { TastyMenuWithRemote } from "./remote-page.jsx";
import { ActionPage, ConflictPopup, GroupPage, KeysPage, LeavePopup, PreviewPage, RecordPopup, words } from "./keybindings.jsx";
import { ExportPage, ImportPage, TransferPage } from "./settings-transfer.jsx";

const NAME = Object.fromEntries(LANGUAGE_NAMES);
const EN = words();
// A language's name is written in that language, so it carries its tag: the screen's own language must not pick the
// letter shapes of another language's name.
const name = (tag) => <span lang={tag}>{NAME[tag]}</span>;

// The stored choice as the row and the list show it. stored: "system", one of the four tags, or any other stored value.
const shown = (stored, t) => (stored === "system" ? t("settings_language_system") : NAME[stored] ? name(stored) : t("settings_language_missing", stored));

// The Settings page: a row per page under it, then Import and export after a rule. pressed: a row's key. spare: how many
// spare layouts there are; from 100 on, the Layout row has a warning mark. waiting: a warning or an error waits on Import and export.
export function SettingsPage({ pressed, spare = 0, waiting = false, w = EN }) {
  const row = (key, rule, name = w.t(key), end) => <ListRow key={key} name={name} chevron rule={rule} pressed={pressed === key} end={end} />;
  return (
    <PageFrame title={w.t("settings_title")}>
      {row("settings_general")}
      {row("size_title", false, w.z("size_title"), spare >= 100 && <Mark tone="warning" pressed={pressed === "size_title"}>{w.z("layout_many_mark", spare)}</Mark>)}
      {row("settings_keys")}
      {row("settings_accessibility")}
      {row("settings_transfer", true, undefined, waiting && <Mark tone="warning" pressed={pressed === "settings_transfer"}>{w.t("transfer_check")}</Mark>)}
    </PageFrame>
  );
}

// Settings › General. stored: the stored choice. using: the tag of the language on screen, which the app works out.
// The value at the row's end is always the stored choice. When that choice does not name the language on screen
// (System default, or a value not in the list), the detail line names it.
export function GeneralPage({ stored = "system", using = "en", pressed, w = EN }) {
  return (
    <PageFrame title={w.t("settings_general")}>
      <ListRow name={w.t("settings_language")} detail={!NAME[stored] && w.t("settings_language_using", NAME[using])} pressed={pressed}
        end={<RowValue pressed={pressed}>{shown(stored, w.t)}</RowValue>} />
    </PageFrame>
  );
}

// The rows of the Language list: System default, the four languages by tag, and a stored value that is none of them as
// a last row in a group of its own. The check is on the stored choice, never on the language on screen.
export function LanguageRows({ stored = "system", pressed, t = st }) {
  return (
    <>
      <ListPopupRow label={t("settings_language_system")} current={stored === "system"} pressed={pressed === "system"} />
      {LANGUAGE_NAMES.map(([tag]) => <ListPopupRow key={tag} label={name(tag)} current={stored === tag} pressed={pressed === tag} />)}
      {stored !== "system" && !NAME[stored] && <ListPopupRow label={t("settings_language_missing", stored)} current rule />}
    </>
  );
}

// The Language list over the General page. width, height: the screen.
function LanguageList({ stored, using, pressed, w = EN, width, height }) {
  return (
    <OverPage kind="list" lang={w.lang} width={width} height={height} title={w.t("settings_language_popup_title")} page={<GeneralPage stored={stored} using={using} pressed w={w} />}>
      <LanguageRows stored={stored} pressed={pressed} t={w.t} />
    </OverPage>
  );
}

// Settings › Accessibility: what the buttons and the floating keys are, the same in every layout. Whether they show is
// set in each layout, so the last row leads to Layout. buttons: how many buttons there are. keys: how many keys the
// pad has. pressed: "buttons", "layout" or "where".
export function AccessibilityPage({ buttons = 1, keys = 6, pressed, w = EN }) {
  return (
    <PageFrame title={w.t("settings_accessibility")}>
      <GroupHeading label={w.t("a11y_easy")} />
      <ListRow name={w.t("a11y_buttons")} chevron pressed={pressed === "buttons"} end={<RowValue pressed={pressed === "buttons"}>{w.t("count_buttons", buttons)}</RowValue>} />
      <GroupHeading label={w.p("pad_name")} rule />
      <ListRow name={w.p("pad_layout")} chevron pressed={pressed === "layout"} end={<RowValue pressed={pressed === "layout"}>{w.p("count_keys", keys)}</RowValue>} />
      <ListRow name={w.z("size_where")} detail={w.z("size_where_detail")} chevron rule pressed={pressed === "where"} />
    </PageFrame>
  );
}

const MISSING = "fr-CA";
// A long stored value for the language frames: the value at the row's end has half the row at most.
const LONG_MISSING = "zh-Hant-TW";

// The length-sensitive spots in one language, one frame each.
function Frames({ lang }) {
  const w = words(lang);
  return (
    <>
      <div lang={lang}><Screen width={PORTRAIT} height={TALL} held="logo" title="Tasty"><TastyMenuWithRemote t={w.r} ts={w.t} pressed="settings" /></Screen></div>
      <Phone lang={lang}><SettingsPage w={w} /></Phone>
      <Phone lang={lang}><GeneralPage stored="system" using={lang} w={w} /></Phone>
      <LanguageList w={w} stored={LONG_MISSING} using={lang} />
      <Phone lang={lang}><KeysPage keyboard={false} w={w} /></Phone>
      <Phone lang={lang}><GroupPage group="surface" w={w} /></Phone>
      <Phone lang={lang}><ActionPage id="surface.split_down" chords={["Alt+Shift+D", "Ctrl+Alt+Shift+D"]} keyboard={false} w={w} /></Phone>
      <RecordPopup id="surface.split_down" state="plain" w={w} />
      <ConflictPopup id="surface.split_down" chord="Alt+Shift+E" other="pane.split_down" w={w} />
      <Phone lang={lang}><KeysPage preset="custom" draft={2} w={w} /></Phone>
      <LeavePopup w={w} />
      <Phone lang={lang}><PreviewPage title={w.t("keybind_preset_title", "Windows/Linux")} w={w} /></Phone>
      <Phone lang={lang}><TransferPage w={w} /></Phone>
      <Phone lang={lang}><ExportPage w={w} /></Phone>
      <Phone lang={lang}><ImportPage w={w} /></Phone>
      <Phone lang={lang}><AccessibilityPage w={w} buttons={10} /></Phone>
    </>
  );
}

export function SettingsSection() {
  return (
    <Section id="settings" title="Settings">
      <div>
        <Spec id="settings-menu" title="Settings in the Tasty menu" when={COPY.settingsMenuWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="Phone: the Settings row, between Remote and About"><Screen width={PORTRAIT} height={TALL} held="logo" title="Tasty"><TastyMenuWithRemote /></Screen></Cluster>
            <Cluster label="Settings pressed"><Screen width={PORTRAIT} height={TALL} held="logo" title="Tasty"><TastyMenuWithRemote pressed="settings" /></Screen></Cluster>
            <Cluster label="Tablet"><Screen width={TABLET} height={TABLET_HEIGHT} held="logo" title="Tasty"><TastyMenuWithRemote /></Screen></Cluster>
          </Stage>
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["Label", st("menu_settings")],
              ["Place", "In the Tasty menu's group above Quit, after Remote and before About. The group holds the entries that open a page covering the workspace; Remote keeps its place and the group's rule"],
              ["Row", "A list popup action row, unchanged, with no glyph, as every row of this menu. Tapping it closes the menu and opens the Settings page"],
              ["About and licenses", "Stay in the Tasty menu only, not in the Settings list. Settings holds what the user changes, and About is one tap from the same menu that opens Settings"],
              ["Back", "The Settings page's back button and the system back close it and return to the workspace"],
            ]} />
          <Prose k="settingsMenuNote" />
        </Spec>

        <Spec id="settings-page" title="Settings page">
          <Stage eager variant="column" style={column}>
            <Cluster label="Phone: a row per page under Settings"><Phone><SettingsPage /></Phone></Cluster>
            <Cluster label="A row pressed"><Phone><SettingsPage pressed="settings_keys" /></Phone></Cluster>
            <Cluster label="Tablet"><Phone width={TABLET} height={TABLET_HEIGHT}><SettingsPage /></Phone></Cluster>
          </Stage>
          <SpecTable head={["Part", "Shows", "Drawn with"]}
            rows={[
              ["Title row", `Back and ${st("settings_title")}, on one line. No action buttons and no More`, "Page frame, unchanged"],
              ["Rows", `${st("settings_general")}, ${EN.z("size_title")}, ${st("settings_keys")}, ${st("settings_accessibility")}, then ${st("settings_transfer")} after a rule: it acts on the others, so it stands apart. Each row is a name and a chevron, one row unit, with no value and no glyph. The one thing that can stand before the chevron is a warning mark, while something on that page wants the user's attention: ${EN.z("size_title")} has one from 100 spare layouts on (Layout and screen sizes, Layout page)`, "List row with a chevron"],
              ["No headings", "The rows are pages, not settings, so the page has no group heading. A rule parts the rows that act on all settings from the pages of settings", ""],
              ["Tap", "Opens that page over Settings. Its back button and the system back return here", ""],
              ["New sizes", "None", ""],
            ]} />
        </Spec>

        <Spec id="settings-language" title="General and Language" when={COPY.settingsLanguageWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="Settings › General: System default, the row says which language that is"><Phone><GeneralPage stored="system" using="en" /></Phone></Cluster>
            <Cluster label="One language picked: its own name, no detail line"><Phone><GeneralPage stored="en" using="en" /></Phone></Cluster>
            <Cluster label="A stored value not in the list"><Phone><GeneralPage stored={MISSING} using="en" /></Phone></Cluster>
            <Cluster label="The list open: the check on the stored choice"><LanguageList stored="system" using="en" /></Cluster>
          </Stage>
          <Views>
            <View name="settings-language-pressed" label="The Language row pressed"><Phone><GeneralPage pressed /></Phone></View>
            <View name="settings-language-list-picked" label="The list with one language picked: the check on English"><LanguageList stored="en" using="en" /></View>
            <View name="settings-language-list-pressed" label="A row of the list pressed"><LanguageList stored="system" using="en" pressed="ko" /></View>
            <View name="settings-language-list-missing" label="The list with a stored value not in it: a last row in its own group, with the check">
              <LanguageList stored={MISSING} using="en" />
            </View>
          </Views>
          <Views>
            <View name="settings-language-tablet-system" label="Tablet: System default" wide><Phone width={TABLET} height={TABLET_HEIGHT}><GeneralPage stored="system" using="en" /></Phone></View>
            <View name="settings-language-tablet-list" label="Tablet: the list open" wide><LanguageList width={TABLET} height={TABLET_HEIGHT} stored="system" using="en" /></View>
          </Views>
          <SpecTable head={["State", "Row", "List"]}
            rows={[
              ["System default (the first state)", `End value ${st("settings_language_system")}. Detail line ${st("settings_language_using", "English")}: the language on screen, which is English too when the device language is not one of the four`, `The check on ${st("settings_language_system")}, also while the screen is in English`],
              ["One language picked", "End value: the language's own name. No detail line: the value already names the language on screen", "The check on that language"],
              ["Stored value not in the list", `End value ${st("settings_language_missing", MISSING)}. Detail line: the language on screen, as with ${st("settings_language_system")}`, "A last row with the same words, after a rule, with the check. Tapping it changes nothing and closes the list"],
              ["List open", "The row keeps its pressed ground under the scrim", `Title ${st("settings_language_popup_title")}, the name of the row that was tapped. ${st("settings_language_system")} first, then English, 日本語, 한국어 and 简体中文, in the order of their tags. Five rows, six with a value not in the list`],
            ]} />
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["Place", `The Language row moved, unchanged, from the Settings page to ${st("settings_general")}. The page's title names the group, so the row has no heading above it`],
              ["Picking", "A tap on a row applies that choice at once and closes the list; the page stays open and is drawn again in the new language. A tap on the row already in effect only closes the list. Nothing shows while the screen is drawn again"],
              ["Language names", "Each language is listed under its own name, the same on every screen language. A name carries its own language tag, so its letters take that language's shapes"],
              ["The check", "Always on the stored choice. The language on screen is said by the row's detail line, never by the check"],
              ["Long values", "The end value has half the row at most and is cut at its end, as every end value. The list shows the same words on a row of their own, with the popup's whole width"],
            ]} />
          <Prose k="settingsLanguageNote" />
        </Spec>

        <Spec id="settings-accessibility" title="Accessibility">
          <Stage eager variant="column" style={column}>
            <Cluster label="Settings › Accessibility, as after a new install"><Phone><AccessibilityPage /></Phone></Cluster>
            <Cluster label={`${EN.z("size_where")} pressed: it leads to ${EN.z("size_title")}`}><Phone><AccessibilityPage pressed="where" /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="settings-a11y-buttons-pressed" label="Buttons pressed"><Phone><AccessibilityPage buttons={4} pressed="buttons" /></Phone></View>
            <View name="settings-a11y-tablet" label="Tablet" wide><Phone width={TABLET} height={TABLET_HEIGHT}><AccessibilityPage /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              [st("a11y_easy"), `A heading, and one row: ${st("a11y_buttons")}, with how many buttons there are at the end, then a chevron. Opens the Buttons page, drawn in the Easy controls buttons section`],
              [EN.p("pad_name"), `A heading, and one row: ${EN.p("pad_layout")}, with how many keys the pad has. Drawn in the Floating keys settings section`],
              [EN.z("size_where"), `Last, after a rule. There is no switch on this page: whether the buttons and the floating keys show is set in each layout. The row opens ${EN.z("size_title")}, and back returns here. Both pages above can be opened while nothing shows, so they can be set first`],
              ["Every layout", "What is on this page is the same in every layout"],
            ]} />
          <SpecTable head={["Token", "Value", "Sets"]} mono={[0, 1]} rows={SWITCH_TOKENS.map(([n, , use]) => [n, <TokenValue name={n} />, use])} />
        </Spec>

        <Spec id="settings-rows" title="Rows as settings are added" when={COPY.settingsRowsWhen}>
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["Pages", "Settings is a list of pages. A subject with many settings gets a page under Settings; a page under it gets a page of its own only when a row opens a list of things, as an action's keys do. Back always goes one step up"],
              ["Groups", "On a page whose title names its one subject, the rows start with no heading. A page with two subjects gives each a group heading, one row unit, with a rule above every heading after the first"],
              ["Row", "One row unit. The label at the start, cut at its end; what the setting is now at the end. No leading glyph: a list of many settings has no glyph for each, and the labels are read"],
              ["Pick one of several", "The value at the end. A tap opens a list popup titled with the row's label, with the check on the row in effect. This is the Language row"],
              ["On or off", "A switch at the end of the row; the row is the target and a tap turns it at once. The switch only shows the state. This is Easy controls on a layout's page"],
              ["A number or a text", "The value at the end, in the mono face when it is a value the user types as it is. A tap opens an input popup titled with the row's label"],
              ["Opens a page", "A chevron at the end. When one value sums up the page, such as an action's first key or how many buttons there are, it stands before the chevron; otherwise none"],
              ["Opens the file picker", "No chevron and no value: the system picker is not a page. A detail line may say what the file holds"],
              ["Detail line", "Only when the end value does not say what is in effect, as System default does not, or what a row does is not plain from its name. It fits inside the row unit"],
              ["Not available", "The row stays in place, disabled, and its reason takes the detail line"],
              ["Results", "A band over the rows of the page where the act started: success can be closed; a condition such as no keyboard goes when it ends"],
              ["Scrolling", "The title row stays and the rows scroll under it. The list rules hold: whole rows, a heading is a row too, and the scroll lane stands at the right while any row is out of view"],
              ["Wide windows", "The same rows at the window's width. The label stays at the start and the value at the end"],
            ]} />
          <Prose k="settingsRowsNote" />
        </Spec>

        <Spec id="settings-languages" title="Settings words in each language" when={COPY.settingsLanguagesWhen}>
          <Stage eager variant="column">
            {LANGS.map(([lang, label]) => (
              <Cluster key={lang} label={`${label}: menu row, Settings, General and its list, Keybindings, a group, an action, recording, a conflict, changes not saved, leaving, a preset, Import and export, an import, Accessibility`}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}><Frames lang={lang} /></div>
              </Cluster>
            ))}
          </Stage>
          <SpecTable head={["Spot", "Rule"]}
            rows={[
              ["Page titles", "One line, cut at its end. A second line, the group or the file name, the same"],
              ["Rows", "Label and detail line one line each, cut at the end. The end value keeps half the row at most and is cut at its end"],
              ["Popups", "The title one line; the body and the reason wrap"],
              ["Action names", "The app's own words for its actions; the ja, ko and zh-Hans words here are drafts for length"],
              ["Words", "Every new key has its ja, ko and zh-Hans words in strings/settings.js, written by Codex. The Language words before this change are drafts in strings/length-samples.js"],
            ]} />
          <Prose k="settingsLanguagesNote" />
        </Spec>
      </div>
    </Section>
  );
}
