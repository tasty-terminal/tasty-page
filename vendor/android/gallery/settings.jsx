// Settings: the page the Tasty menu's Settings row opens, and its first setting, the app language. Which languages
// there are, what the default is and when a choice applies are the product's; this section draws them. The page is
// the frame every later setting joins, so the last spec gives the rules a new setting follows.
import React from "react";
import { Cluster, Section, Spec, Stage, View, Views } from "../../gallery/parts/specimen.jsx";
import { ListPopupRow } from "../parts/list-popup.jsx";
import { GroupHeading, ListRow, RowValue } from "../parts/list-row.jsx";
import { PageFrame } from "../parts/page-frame.jsx";
import { sIn } from "../strings/remote.js";
import { LANGUAGE_NAMES, st, stIn } from "../strings/settings.js";
import { SAMPLES } from "../strings/length-samples.js";
import { COPY } from "./copy.js";
import { Prose, SpecTable } from "./kit.jsx";
import { Screen, TALL } from "./popup-menu.jsx";
import { PORTRAIT } from "./tab-bar.jsx";
import { OverPage, Phone, TABLET, TABLET_HEIGHT, column } from "./remote-kit.jsx";
import { LANGS } from "./remote-languages.jsx";
import { TastyMenuWithRemote } from "./remote-page.jsx";

const NAME = Object.fromEntries(LANGUAGE_NAMES);
// A language's name is written in that language, so it carries its tag: the screen's own language must not pick the
// letter shapes of another language's name.
const name = (tag) => <span lang={tag}>{NAME[tag]}</span>;

// The stored choice as the row and the list show it. stored: "system", one of the four tags, or any other stored value.
const shown = (stored, t) => (stored === "system" ? t("settings_language_system") : NAME[stored] ? name(stored) : t("settings_language_missing", stored));

// The Settings page. stored: the stored choice. using: the tag of the language on screen, which the app works out.
// The value at the row's end is always the stored choice. When that choice does not name the language on screen
// (System default, or a value not in the list), the detail line names it. t: the words function.
export function SettingsPage({ stored = "system", using = "en", pressed, t = st }) {
  return (
    <PageFrame title={t("settings_title")}>
      <GroupHeading label={t("settings_general_heading")} />
      <ListRow name={t("settings_language")} detail={!NAME[stored] && t("settings_language_using", NAME[using])} pressed={pressed}
        end={<RowValue pressed={pressed}>{shown(stored, t)}</RowValue>} />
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

// The Language list over the page. width, height: the screen.
function LanguageList({ stored, using, pressed, t = st, lang, width, height }) {
  return (
    <OverPage kind="list" lang={lang} width={width} height={height} title={t("settings_language_popup_title")} page={<SettingsPage stored={stored} using={using} pressed t={t} />}>
      <LanguageRows stored={stored} pressed={pressed} t={t} />
    </OverPage>
  );
}

const MISSING = "fr-CA";
// A long stored value for the language frames: the value at the row's end has half the row at most.
const LONG_MISSING = "zh-Hant-TW";
const tr = (lang) => (key, ...args) => sIn(SAMPLES, lang, key, ...args);
const trs = (lang) => (key, ...args) => stIn(SAMPLES, lang, key, ...args);

// The length-sensitive spots in one language: the menu row, the page title and the Language row with System default,
// the list, the row with one language picked, and the row and the list with a long value that is not in the list.
function Frames({ lang }) {
  const t = trs(lang);
  return (
    <>
      <div lang={lang}><Screen width={PORTRAIT} height={TALL} held="logo" title="Tasty"><TastyMenuWithRemote t={tr(lang)} ts={t} pressed="settings" /></Screen></div>
      <Phone lang={lang}><SettingsPage stored="system" using={lang} t={t} /></Phone>
      <LanguageList lang={lang} stored="system" using={lang} t={t} />
      <Phone lang={lang}><SettingsPage stored={lang} using={lang} t={t} /></Phone>
      <Phone lang={lang}><SettingsPage stored={LONG_MISSING} using={lang} t={t} /></Phone>
      <LanguageList lang={lang} stored={LONG_MISSING} using={lang} t={t} />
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
              ["Back", "The page's back button and the system back close the page and return to the workspace"],
            ]} />
          <Prose k="settingsMenuNote" />
        </Spec>

        <Spec id="settings-page" title="Settings page" when={COPY.settingsPageWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="Phone: one group, one setting"><Phone><SettingsPage /></Phone></Cluster>
            <Cluster label="Tablet"><Phone width={TABLET} height={TABLET_HEIGHT}><SettingsPage /></Phone></Cluster>
          </Stage>
          <SpecTable head={["Part", "Shows", "Drawn with"]}
            rows={[
              ["Title row", `Back and ${st("settings_title")}, on one line. No action buttons and no More: the page has nothing to save or add`, "Page frame, unchanged"],
              ["Group heading", `${st("settings_general_heading")}, from the first setting on. Every setting sits in a group, and every group has a heading, so a setting added later does not move the ones already there`, "The list row part's group heading: one row unit, caption, semibold"],
              ["Setting row", `${st("settings_language")}: the label at the start, the stored choice at the end, one row unit. No leading glyph and no chevron`, "The list row with an end value, unchanged"],
              ["Page ground", "The page covers the workspace, which keeps running under it. The content starts under the title row and the rest of the page is empty ground", "Page frame"],
              ["New sizes", "None. The page reads the tokens the page frame and the list row already read", ""],
            ]} />
          <Prose k="settingsPageNote" />
        </Spec>

        <Spec id="settings-language" title="Language" when={COPY.settingsLanguageWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="System default: the row says which language that is"><Phone><SettingsPage stored="system" using="en" /></Phone></Cluster>
            <Cluster label="One language picked: its own name, no detail line"><Phone><SettingsPage stored="en" using="en" /></Phone></Cluster>
            <Cluster label="A stored value not in the list"><Phone><SettingsPage stored={MISSING} using="en" /></Phone></Cluster>
            <Cluster label="The list open: the check on the stored choice"><LanguageList stored="system" using="en" /></Cluster>
          </Stage>
          <Views>
            <View name="settings-language-pressed" label="The Language row pressed"><Phone><SettingsPage pressed /></Phone></View>
            <View name="settings-language-list-picked" label="The list with one language picked: the check on English"><LanguageList stored="en" using="en" /></View>
            <View name="settings-language-list-pressed" label="A row of the list pressed"><LanguageList stored="system" using="en" pressed="ko" /></View>
            <View name="settings-language-list-missing" label="The list with a stored value not in it: a last row in its own group, with the check">
              <LanguageList stored={MISSING} using="en" />
            </View>
          </Views>
          <Views>
            <View name="settings-language-tablet-system" label="Tablet: System default" wide><Phone width={TABLET} height={TABLET_HEIGHT}><SettingsPage stored="system" using="en" /></Phone></View>
            <View name="settings-language-tablet-picked" label="Tablet: one language picked" wide><Phone width={TABLET} height={TABLET_HEIGHT}><SettingsPage stored="en" using="en" /></Phone></View>
            <View name="settings-language-tablet-missing" label="Tablet: a stored value not in the list" wide><Phone width={TABLET} height={TABLET_HEIGHT}><SettingsPage stored={MISSING} using="en" /></Phone></View>
            <View name="settings-language-tablet-list" label="Tablet: the list open" wide><LanguageList width={TABLET} height={TABLET_HEIGHT} stored="system" using="en" /></View>
            <View name="settings-language-tablet-list-missing" label="Tablet: the list with a stored value not in it" wide><LanguageList width={TABLET} height={TABLET_HEIGHT} stored={MISSING} using="en" /></View>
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
              ["Picking", "A tap on a row applies that choice at once and closes the list; the page stays open and is drawn again in the new language. A tap on the row already in effect only closes the list. Nothing shows while the screen is drawn again"],
              ["Language names", "Each language is listed under its own name, the same on every screen language. A name carries its own language tag, so its letters take that language's shapes"],
              ["The check", "Always on the stored choice. The language on screen is said by the row's detail line, never by the check"],
              ["Long values", "The end value has half the row at most and is cut at its end, as every end value. The list shows the same words on a row of their own, with the popup's whole width"],
              ["Words", `${st("settings_language_system")} is what Android's own app language screen calls the choice that follows the device. No colon after ${st("settings_language")}, and no line about a restart: the choice applies at once`],
            ]} />
          <Prose k="settingsLanguageNote" />
        </Spec>

        <Spec id="settings-rows" title="Rows as settings are added" when={COPY.settingsRowsWhen}>
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["Groups", "Every setting is in a group and every group has a heading, one row unit. A group after the first has a rule above its heading. A setting joins the group of its subject; a subject with no group yet starts a new group under the ones there"],
              ["Row", "One row unit. The label at the start, cut at its end; what the setting is now at the end. No leading glyph: a list of many settings has no glyph for each, and the labels are read"],
              ["Pick one of several", "The value at the end. A tap opens a list popup titled with the row's label, with the check on the row in effect. This is the Language row"],
              ["On or off", "The state at the end of the row; the row is the target and a tap turns it. Android has no switch part yet: it is drawn in this gallery when the first such setting comes, before the app builds it"],
              ["A number or a text", "The value at the end, in the mono face when it is a value the user types as it is. A tap opens an input popup titled with the row's label"],
              ["Opens a page", "A chevron at the end and no value. The page it opens is a page frame under Settings, and Back returns here"],
              ["Detail line", "Only when the end value does not say what is in effect, as System default does not. It fits inside the row unit"],
              ["Not available", "The row stays in place, disabled, and its reason takes the detail line"],
              ["Scrolling", "The title row stays and the rows scroll under it. The list rules hold: whole rows, a heading is a row too, and the scroll lane stands at the right while any row is out of view"],
              ["Wide windows", "The same rows at the window's width. The label stays at the start and the value at the end"],
            ]} />
          <Prose k="settingsRowsNote" />
        </Spec>

        <Spec id="settings-languages" title="Settings words in each language" when={COPY.settingsLanguagesWhen}>
          <Stage eager variant="column">
            {LANGS.map(([lang, label]) => (
              <Cluster key={lang} label={`${label}: menu row, page, list, one language picked, a long value not in the list`}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}><Frames lang={lang} /></div>
              </Cluster>
            ))}
          </Stage>
          <SpecTable head={["Spot", "Rule"]}
            rows={[
              ["Menu row", "The list popup's row, unchanged: one line, cut at the end"],
              ["Page title", "One line, cut at its end"],
              ["Language row", "Label and detail line one line each, cut at the end. The end value keeps half the row at most and is cut at its end"],
              ["Language list", "The list popup's rows, unchanged: one line, cut at the end. The language names read the same in every frame"],
              ["Samples", "ja, ko and zh-Hans drafts written by Codex from the English with the desktop catalog's terms and the zh-Hans glossary. Not reviewed translations"],
            ]} />
          <Prose k="settingsLanguagesNote" />
        </Spec>
      </div>
    </Section>
  );
}
