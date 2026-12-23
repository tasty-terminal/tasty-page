import React from "react";
import { SettingsWindow } from "../../ui_kits/terminal/overlays/settings_window.jsx";
import { ExportScreen, ImportScreen, KbShareEntry, SHARE_FILE, SHARE_ROWS, ShareHome } from "../../ui_kits/terminal/overlays/settings_share.jsx";
import { SHARE_SECTIONS, UnsavedPopup, counted } from "../../ui_kits/terminal/overlays/settings_share_parts.jsx";
import { SETTINGS_SHARE_COPY, ss } from "../../ui_kits/terminal/overlays/settings_share_copy.js";
import { CopyTable, Popup, SHARE_LANGS, Screen, Toaster, pair, perLang } from "./settings-share-frames.jsx";
import { Section, Spec, Stage, Meta, Note, Dont, Views, View } from "../parts/specimen.jsx";

// Tasty Gallery — Overlays · Windows › Settings › General › Import / Export, and the entry left in Keybindings (2026-12-23).
// Every frame is the live kit part: ui_kits/terminal/overlays/settings_share.jsx, copy in settings_share_copy.js.

const noop = () => {};
export const WINDOW = { theme: "mocha", onTheme: noop, uiScale: "md", onUiScale: noop, onClose: noop, frame: "bare" };
const some = ["language", "theme", "keybindings"];
const ready = SHARE_ROWS.filter((r) => r.kind === "ready").map((r) => r.id);
const LINUX = { platform: "linux", version: "0.14.0", at: "2026-12-20 18:04" };
const ALL_ROWS = SHARE_SECTIONS.map((id, i) => ({ id, kind: "ready", from: LINUX, changes: i % 4 }));
const NOTHING = SHARE_ROWS.filter((r) => r.kind !== "ready");
const TOASTS = (lang) => [ss("exported", lang, "~/Documents/" + SHARE_FILE), ...[8, 1].flatMap((n) => [counted("imported", lang, n), counted("imported_restart", lang, n)])];
const Toasts = ({ lang = "en" }) => <Toaster list={TOASTS(lang)} />;
const EXISTING = [{ id: "general", kind: "ready", from: { ...LINUX, platform: "macos" }, changes: 1, unusable: 1 }, { id: "theme", kind: "ready", from: LINUX, theme: { name: "Catppuccin Latte" } }, { id: "keybindings", kind: "ready", from: LINUX, changes: 1, dropped: { n: 1, plugins: ["docker"] } }, { id: "plugin_settings", kind: "ready", from: LINUX, changes: 1, adjusted: { n: 1, plugins: ["markdown"] } }];
export const Window = ({ theme = "mocha", ...p }) => <div data-theme={theme} style={{ overflowX: "auto", padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)" }}><SettingsWindow {...WINDOW} theme={theme} {...p} /></div>;

export function KbShareEntrySpec() {
  return (
    <Spec id="keybindings-import-export-entry" title="Keybindings › Import / Export — the way to the settings file"
      when={<>The section stays last in Keybindings, under its separator, for people who look for it there. It holds no import or export of its own: <b>Export shortcuts…</b> opens General › Import / Export on the export screen with only <b>Keyboard shortcuts</b> selected, and <b>Open</b> goes to that page. One line says that files from the earlier keybinding export cannot be imported.</>}>
      <Views>
        <View name="keybindings-import-export-window" label="In the Settings window" wide><Window initialL1="Keybindings" initialL2="Import / Export" /></View>
        <View name="keybindings-import-export-pair" label="Mocha and Latte" wide>{pair("entry", () => <KbShareEntry />)}</View>
        <View name="keybindings-import-export-languages" label="ko, ja, zh-Hans" wide>{perLang((lang) => <KbShareEntry lang={lang} />)}</View>
      </Views>
      <Meta specs={[["place", "Keybindings L2 · last · separator above (macOS: above Alt key)"], ["rows", "the action rows of General › Import / Export, buttons secondary sm"], ["Export shortcuts…", "General › Import / Export › Export settings, Keyboard shortcuts the only section selected"], ["Open", "General › Import / Export"]]} />
      <Note>This replaces the keybinding bundle: its entry rows, shortcut diff table, per-row selection, bundle warnings and conflict summary are gone. The <code>--tasty-kb-ie-*</code> tokens stay defined; the record slot sizes are the only ones still read.</Note>
    </Spec>
  );
}

export function SettingsShareSection() {
  return (
    <Section id="settingsshare" title="General › Import / Export — the settings file">
      <Spec id="settings-share-page" title="Import / Export page"
        when={<>The last group of General, under a separator: <b>Import / Export</b>, then <b>Tasty Hub</b>. They are two sections so that a file never looks as if it needs a sign-in, and so that the sidebar filter, which reads labels only, finds "import", "export" and "hub". The page has one row for each direction and one line on what a file never holds. Export and import <b>act at once</b>; the window's Save and Cancel are for the other settings.</>}>
        <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", overflowX: "auto", justifyContent: "flex-start" }}>
          <SettingsWindow {...WINDOW} initialL1="General" initialL2="Import / Export" />
        </Stage>
        <Views>
          <View name="settings-share-home" label="The page, Mocha and Latte" wide>{pair("page", () => <ShareHome />)}</View>
          <View name="settings-share-unsaved" label="The window has unsaved edits: asked before the file picker opens" wide>{pair("unsaved edits", () => <Popup><UnsavedPopup /></Popup>)}</View>
        </Views>
        <Meta
          specs={[["place", "General L2, last two rows, one separator above Import / Export · hidden while filtering"], ["column", "settings-content-max-width 620, inset space-lg 16"], ["rows", "glyph icon-size-md · title body · description caption muted, measure-md · Button secondary sm at the right · separator above, between and under"],
            ["unsaved edits", "Export… and Import… ask first: Cancel ghost · Discard changes secondary · Save changes primary, first focus · the press then goes on"], ["Enter, Esc", "Save changes · Cancel"], ["file name", "tasty-settings-<YYYY-MM-DD>.toml, filter .toml"], ["success", "the window's success toast with the path, back on the page"]]} />
        <Dont>Don't put a Tasty Hub button or a sign-in on this page.</Dont>
      </Spec>

      <Spec id="settings-share-export" title="Export — choose sections"
        when={<>A detail screen: Back, the title, and the action at the right of the back bar. Seventeen sections in the order and groups of the Settings tabs, all selected at first. A section whose name is not a page name has a second line saying where its rows are. <b>Select all</b> and each group box show a <b>dash</b> while only some of their sections are selected. The file is not encrypted, and the first line says so.</>}>
        <Views>
          <View name="settings-share-export-all" label="All selected" wide>{pair("all", () => <Screen><ExportScreen /></Screen>)}</View>
          <View name="settings-share-export-some" label="Some selected · none selected, Export… disabled" wide>{pair("some", () => <Screen><ExportScreen selected={some} /></Screen>)}{pair("none", () => <Screen><ExportScreen selected={[]} /></Screen>)}</View>
          <View name="settings-share-export-writing" label="Writing the file" wide>{pair("writing", () => <Screen h><ExportScreen phase="writing" /></Screen>)}</View>
          <View name="settings-share-export-failed" label="Not written: read-only, no permission, disk full, another cause with the system's words" wide>
            {["readonly", "denied", "space", "other"].map((c) => <React.Fragment key={c}>{pair(c, () => <Screen h><ExportScreen phase="failed" cause={c} osError="os error 5: Input/output error" /></Screen>)}</React.Fragment>)}
          </View>
          <View name="settings-share-export-unsure" label="The result is not known" wide>{pair("unsure", () => <Screen h><ExportScreen phase="unsure" /></Screen>)}</View>
        </Views>
        <Meta
          specs={[["back bar", "DrillDown · Back · title · Working line · Export… primary sm"], ["Select all", "row 32, separator under, count at the right (status text)"], ["group", "heading micro caps, box in front when the group has more than one section, its sections indented by the box"], ["section row", "min 32, padding space-xs 4 · Checkbox with the name · second line caption muted under the name · no hover, no row press · focus is the Checkbox ring"],
            ["disabled", "no section selected: button disabled, tooltip and a line under the list · writing: list and button disabled"], ["failure", "danger notice first in the column, its buttons under the tint on the page: Try again (same path) secondary, Choose another location… ghost"]]} />
        <Note>Names come from Settings, not from the file's keys. <code>general</code> is "App and terminal behavior" because four tabs have a page called General; <code>appearance</code> is "Font and display" because the theme is its own section.</Note>
      </Spec>

      <Spec id="settings-share-import" title="Import preview — a file or a slot"
        when={<>One screen for a file and for a Tasty Hub slot. Sections stand in three groups. <b>Can be imported</b>: a checkbox, selected at first, with how many values change. <b>Can't be read</b>: the warning glyph in the checkbox's place and one of three reasons. <b>Not used on this platform</b>: last, muted, with no glyph and no warning color, because nothing is wrong. Every section shows the platform, Tasty version and time it was last saved; <b>another platform</b> is in a Tag. Selected sections replace this computer's as soon as Import is pressed, and if any part fails, all of it is undone. A <b>plugin setting that breaks its plugin's rules</b> does not hold back Plugin settings: that value goes to its default, the rest is imported, and the row says so before Import is pressed.</>}>
        <Views>
          <View name="settings-share-import-mixed" label="All three groups · values dropped, by plugin and otherwise · edited colors cleared · plugin values set to defaults · a new theme · a section that needs a restart" wide>{pair("mixed", () => <Screen><ImportScreen rows={SHARE_ROWS} /></Screen>)}</View>
          <View name="settings-share-import-some" label="Some selected · a theme already here · counts of one" wide>{pair("some", () => <Screen><ImportScreen rows={SHARE_ROWS} selected={ready.slice(0, 3)} /></Screen>)}{pair("counts of one", () => <Screen><ImportScreen rows={EXISTING} /></Screen>)}</View>
          <View name="settings-share-import-nothing" label="Nothing to import: no Import button" wide>{pair("nothing", () => <Screen><ImportScreen rows={NOTHING} /></Screen>)}</View>
          <View name="settings-share-import-working" label="Importing · failed and undone" wide>{pair("importing", () => <Screen h><ImportScreen rows={SHARE_ROWS} phase="importing" /></Screen>)}{pair("failed", () => <Screen h><ImportScreen rows={SHARE_ROWS} phase="failed" file="plugins.toml" /></Screen>)}</View>
          <View name="settings-share-import-all" label="All seventeen sections" wide>{pair("all", () => <Screen><ImportScreen rows={ALL_ROWS} /></Screen>)}</View>
          <View name="settings-share-toasts" label="Success toasts: exported · imported, several and one · with a section that needs a restart" wide>{pair("toasts", () => <Toasts />)}</View>
          <View name="settings-share-import-unreadable" label="The file cannot be read: not TOML · not a settings file · a newer format · over 4 MiB" wide>
            {["toml", "other", "newer", "size"].map((e) => <React.Fragment key={e}>{pair(e, () => <Screen><ImportScreen error={e} source="~/Downloads/settings-from-the-old-laptop.toml" /></Screen>)}</React.Fragment>)}
          </View>
        </Views>
        <Meta
          specs={[["order", "source · Can be imported · Can't be read · Not used on this platform · a group with nothing is left out"], ["source line", "platform (Tag info when it is not this computer's) · version · time, caption, mono numbers, wraps under the name when narrow"], ["second lines", "values changed or No changes · theme added or selected, then that the colors changed by hand are cleared, only when there are any · values dropped, with the names of the plugins not installed here · values dropped for another reason: actions and modifier keys this platform does not have, values this Tasty does not know · plugin values set to their defaults, with the plugin names"], ["Some values reset", "neutral Tag after the name, before After restart, with its line under the name · nothing to fix, so no warning color and the section stays selected"], ["After restart", "neutral Tag after the name · the toast repeats it"], ["other platform", "one line under the source when any importable section came from another platform"],
            ["unknown section", "the file's own key as its name"], ["success", "success toast with the number of sections, back on the page"], ["failure", "danger notice first in the column, the file that could not be written, Try again"]]}
          tokens={[{ tok: "--tasty-accent-warning-raised", use: "Can't be read glyph", color: "var(--tasty-accent-warning-raised)" }, { tok: "--tasty-text-muted", use: "not used names, source, second lines", color: "var(--tasty-text-muted)" }]} />
        <Dont>Don't list each value that changes, and don't draw a disabled checkbox for a section that cannot be chosen.</Dont>
      </Spec>

      <Spec id="settings-share-languages" title="Import / Export in the four languages" when="The same screens in each language.">
        <Views>
          <View name="settings-share-languages-export" label="Export" wide>{perLang((lang) => <Screen><ExportScreen lang={lang} selected={some} phase="failed" cause="denied" /></Screen>, SHARE_LANGS)}</View>
          <View name="settings-share-languages-import" label="Import" wide>{perLang((lang) => <Screen><ImportScreen lang={lang} rows={SHARE_ROWS} /></Screen>, SHARE_LANGS)}</View>
          <View name="settings-share-languages-page" label="The page, the unsaved question and the toasts" wide>{perLang((lang) => <><ShareHome lang={lang} /><Toasts lang={lang} /><Popup><UnsavedPopup lang={lang} /></Popup></>, SHARE_LANGS)}</View>
        </Views>
        <CopyTable copy={SETTINGS_SHARE_COPY} />
      </Spec>
    </Section>
  );
}
