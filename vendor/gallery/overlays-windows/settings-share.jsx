import React from "react";
import { SettingsWindow } from "../../ui_kits/terminal/overlays/settings_window.jsx";
import { ExportScreen, ImportScreen, KbShareEntry, ResultNotice, SHARE_FILE, SHARE_ROWS, ShareHome, THEME_FOLDER } from "../../ui_kits/terminal/overlays/settings_share.jsx";
import { SHARE_SECTIONS, UnsavedPopup, counted } from "../../ui_kits/terminal/overlays/settings_share_parts.jsx";
import { SETTINGS_SHARE_COPY, SETTINGS_TOAST_COPY, notSavedToast, ss } from "../../ui_kits/terminal/overlays/settings_share_copy.js";
import { FilePickerFrame } from "../parts/overlay-frames.jsx";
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
// What the system says, in the system's own language.
const DENIED = "Permission denied (os error 13)";
const FULL_DISK = "No space left on device (os error 28)";
const IO = "Input/output error (os error 5)";
const CONFIG = "~/.tasty/config.toml";
const SAVED_FILE = "~/Documents/" + SHARE_FILE;
// A label Settings already has.
const EXTENSION_MAPPING = { en: "File Extension Mapping", ko: "파일 확장자 매핑", ja: "ファイル拡張子マッピング", "zh-Hans": "文件扩展名映射" };
// The edits that are still not saved when the general settings were: the plugin shortcuts and the file rules have files of their own.
export const STILL = (lang) => [ss("part_plugin_shortcuts", lang), EXTENSION_MAPPING[lang]];
const NOT_SAVED = (lang) => ["warning", notSavedToast(lang, FULL_DISK)];
// The result notices of the page: right after an export or import, then the ones that wait when Settings had closed.
const UNSURE = { kind: "importUnsure", osError: IO };
const NOT_APPLIED = { kind: "notApplied", names: ["Workspace categories (folders)"] };
const LEFT_OUT = { kind: "exported", path: SAVED_FILE, leftOut: ["keybindings", "terminal_input"] };
const REPAIRED = { kind: "exported", path: SAVED_FILE, repaired: ["general", "appearance", "bars"] };
const BOTH = { ...LEFT_OUT, repaired: REPAIRED.repaired };
const DAMAGED = { kind: "importDamaged" };
// Settings had closed before the end.
const CLOSED = [{ kind: "exportUnsure", path: SAVED_FILE }, { kind: "exportFailed", path: SAVED_FILE, cause: "space" }, { kind: "importFailed", path: SAVED_FILE, cause: "locked", at: CONFIG, osError: DENIED }, { kind: "exportFailed", path: SAVED_FILE, cause: "exists" }, { kind: "importFailed", path: SAVED_FILE, cause: "changed" }, { kind: "importFile", path: SAVED_FILE, error: "open", osError: DENIED }];
const LATER = [UNSURE, { kind: "importFailed", path: SAVED_FILE, cause: "themes", at: THEME_FOLDER, osError: DENIED }];
// Toasts that point at the page: one of its titles, then where the rest stands.
const POINT = (lang) => [["warning", "import_unsure"], ["warning", "import_damaged"], ["warning", "export_unsure"], ["warning", "not_applied"], ["warning", "left_out"], ["info", "repaired"], ["danger", "export_failed"], ["danger", "import_failed"], ["danger", "file_unreadable"]].map(([variant, title]) => [variant, ss("toast_details", lang, ss(title, lang), ss("l2", lang))]);
const Results = ({ lang = "en", list }) => <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-lg)", padding: "var(--tasty-space-lg)" }}>{list.map((r, i) => <ResultNotice key={i} lang={lang} result={r} />)}</div>;
const FAILS = [["another import", { cause: "busy" }], ["not ready", { cause: "start" }], ["a file of Tasty cannot be opened", { cause: "locked", file: CONFIG, osError: DENIED }], ["theme folder", { cause: "themes", osError: DENIED }], ["another cause", { cause: "other", osError: IO }]];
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
      <Meta specs={[["place", "Keybindings L2 · last · separator above (macOS: above Alt key)"], ["rows", "the action rows of General › Import / Export, buttons secondary sm"], ["Export shortcuts…", "General › Import / Export › Export settings, Keyboard shortcuts the only section selected"], ["Open", "General › Import / Export"], ["an export or import is running", "both buttons lead to the screen of that work as it stands: its sections, its waiting line, its disabled buttons · nothing new starts and the selection does not change, also when the other direction was pressed · with an import and an export both running, the import · running is from the accepted press to its result, so choosing a file and reading one do not count · once it has ended, the buttons do what they say"], ["arriving", "the filter over the L2 list is cleared"]]} />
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
          <View name="settings-share-unsaved" label="The window has unsaved edits: asked before the file picker opens · saving them · none were saved · some were saved" wide>{pair("unsaved edits", () => <Popup><UnsavedPopup /></Popup>)}{pair("saving", () => <Popup><UnsavedPopup phase="saving" /></Popup>)}{pair("not saved", () => <Popup><UnsavedPopup phase="failed" osError={DENIED} /></Popup>)}{pair("some saved", () => <Popup><UnsavedPopup phase="failed" left={STILL("en")} osError={FULL_DISK} /></Popup>)}</View>
          <View name="settings-share-not-saved-toast" label="In effect but not saved: the main window's toast, after the footer's Save or when Settings was closed while the question waited" wide>{pair("main window", () => <Toaster list={[NOT_SAVED("en")]} />)}</View>
          <View name="settings-share-reading" label="A chosen file is still being read after 200ms: from the page · from the screen of a file that could not be read" wide>{pair("page", () => <ShareHome reading />)}{pair("another file", () => <Screen><ImportScreen error="toml" reading source="~/Downloads/notes.toml" /></Screen>)}</View>
          <View name="settings-share-import-unsure" label="The result of an import is not known" wide>{pair("not known", () => <ShareHome results={[UNSURE]} />)}</View>
          <View name="settings-share-import-unsure-later" label="The result of an import is not known, and the next import failed for another reason: the warning stays first" wide>{pair("then failed", () => <ShareHome results={LATER} />)}</View>
          <View name="settings-share-import-damaged" label="An unfinished import that cannot be undone, found as Tasty started or by the next import" wide>{pair("cannot be undone", () => <ShareHome results={[DAMAGED]} />)}</View>
          <View name="settings-share-results" label="Done, with something to tell: a value Tasty did not apply · sections left out of the file · values changed for the file · both" wide>{pair("not applied", () => <ShareHome results={[NOT_APPLIED]} />)}{pair("left out", () => <ShareHome results={[LEFT_OUT]} />)}{pair("changed", () => <ShareHome results={[REPAIRED]} />)}{pair("both", () => <ShareHome results={[BOTH]} />)}</View>
          <View name="settings-share-results-later" label="Settings closed before the end: the next time the page opens. Export: not known · not written · the name exists. Import: failed · the list no longer held · the file could not be read any more" wide>{[["export not known, import failed", 0, 2], ["not written, the list no longer held", 1, 4], ["the name exists, the file not read", 3, 5]].map(([label, a, b]) => <React.Fragment key={label}>{pair(label, () => <ShareHome results={[CLOSED[a], CLOSED[b]]} />)}</React.Fragment>)}</View>
        </Views>
        <Meta
          specs={[["place", "General L2, last two rows, one separator above Import / Export · hidden while filtering"], ["column", "settings-content-max-width 620, inset space-lg 16"], ["rows", "glyph icon-size-md · title body · description caption muted, measure-md · Button secondary sm at the right · separator above, between and under"],
            ["unsaved edits", "Export… and Import… ask first: Cancel ghost · Discard changes secondary · Save changes primary, first focus · the press then goes on"], ["Enter, Esc", "Save changes · Cancel"], ["Save changes in the question", "the question waits for the file: all three buttons disabled at once, Saving… at the left after 200ms, Esc does nothing · saved: the question closes and the press goes on · not saved: danger notice in the question with the system's words, the edits stay in the window unsaved, the press does not go on, focus on Save changes, which tries again · Discard changes and Cancel work as before · some saved and some not: its own title and text, which name what is still not saved; the saved ones are in effect and stay so, and Save changes and Discard changes then act on the named ones only · the names, in the order of the tabs: Workspace categories (folders), Plugin shortcuts, File Extension Mapping, File Detectors, File Handlers, Hook Handlers · the three File ones share one file, so each is named only when it was edited itself · only edits that were made are named, and only they count when it is decided whether some were saved · nothing saved in this press, also after an earlier partial one: the notice for none · no toast in the main window as well · Settings closed while it waits: it is then the footer's Save, with the main window's toast when it fails, and the press does not go on · a value that Settings itself refuses is shown as after the footer's Save, and the question closes"],
            ["in effect, not saved", "warning toast in the main window, one text for every settings file and every way to save, as long as Tasty has something to save again: the values work now, are not in the file, and Tasty tries once more when it quits · it does not say that they are lost at a restart, and does not promise that the last try works · if that try fails as well, the log only"], ["in effect, never to be saved", "the file rules or the hook handlers could not be turned into file text, or their file is not ready: nothing waits to be saved when Tasty quits, so this toast would promise too much · the notice File changes were not saved instead, which the footer's Save shows for the same case"], ["file name", "tasty-settings-<YYYY-MM-DD>.toml, filter .toml"], ["reading a file", "nothing for 200ms (motion-busy-delay), then the Working line left of Import… · unlike the other waits the buttons stay on, the file chosen last is the one read · going to Export or leaving the page drops the read"], ["success", "the window's success toast with the path, back on the page"],
            ["result notices", "first on the page, over the first line: the import that is not known or cannot be undone, then the last end of each direction · Close secondary sm under the tint, then focus on that direction's button · also gone when the next export or import starts, or when Settings closes after they were seen, but not the first kind"],
            ["import not known", "warning, never the words of a failure · the import screen gives way to the page and no success toast shows · no Close: it stays until nothing is left to undo or a later import succeeds, also after Settings closes · the same notice, and its toast in the main window, when Tasty could not undo an import as it started"], ["a later import fails meanwhile", "the warning stays, the failure under it with its own Close · every sentence of a failure speaks of this import only"], ["import cannot be undone", "the record of an unfinished import is damaged: warning in the same place, and its toast · a restart does not help, so the words don't ask for one · Close; it stays until then, also after Settings closes, while Tasty runs · it takes the place of the not known one"],
            ["not applied", "warning beside the success toast · the settings by the labels Settings shows, without their colon"], ["left out, changed", "beside the success toast · left out: warning · only changed: info · both: one warning notice, two sentences · section names, not single values"],
            ["another tab, or Settings closed", "the end still shows. Success: the same toast. Anything with a notice: a toast that names it and this page, in the notice's tone · in the Settings window while it is open, else in the main window, and the notice waits on this page until it is seen, while Tasty runs · with no main window open: the log only"], ["Settings closed right after the press", "what would be asked or shown in a screen becomes a failure notice here · the list no longer holds: The settings weren't imported, import again · the name exists: The settings file wasn't written, export again and press Overwrite · the file cannot be read any more: its own title and reason · export not known: its warning, with the path"]]} />
        <Dont>Don't put a Tasty Hub button or a sign-in on this page.</Dont>
      </Spec>

      <Spec id="settings-share-export" title="Export — choose sections"
        when={<>A detail screen: Back, the title, and the action at the right of the back bar. Seventeen sections in the order and groups of the Settings tabs, all selected at first. A section whose name is not a page name has a second line saying where its rows are. <b>Select all</b> and each group box show a <b>dash</b> while only some of their sections are selected. The file is not encrypted, and the first line says so.</>}>
        <Views>
          <View name="settings-share-export-all" label="All selected" wide>{pair("all", () => <Screen><ExportScreen /></Screen>)}</View>
          <View name="settings-share-export-some" label="Some selected · none selected, Export… disabled" wide>{pair("some", () => <Screen><ExportScreen selected={some} /></Screen>)}{pair("none", () => <Screen><ExportScreen selected={[]} /></Screen>)}</View>
          <View name="settings-share-export-writing" label="Writing the file" wide>{pair("writing", () => <Screen h><ExportScreen phase="writing" /></Screen>)}</View>
          <View name="settings-share-export-failed" label="Not written: read-only, no permission, disk full, Tasty not ready, theme folder, no section could be exported, another cause with the system's words" wide>
            {["readonly", "denied", "space", "start", "themes", "none", "other"].map((c) => <React.Fragment key={c}>{pair(c, () => <Screen h><ExportScreen phase="failed" cause={c} osError={c === "themes" ? DENIED : IO} /></Screen>)}</React.Fragment>)}
          </View>
          <View name="settings-share-export-failed-none" label="Not written, then every section cleared: the notice's buttons are disabled with Export…" wide>{pair("none selected", () => <Screen h><ExportScreen phase="failed" cause="denied" selected={[]} /></Screen>)}</View>
          <View name="settings-share-export-exists" label="The name exists, but the picker did not list it: the picker's Overwrite state" wide><Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", overflowX: "auto", justifyContent: "flex-start" }}><FilePickerFrame mode="save" save="unlisted" filters={["toml"]} /></Stage></View>
          <View name="settings-share-export-unsure" label="The result is not known" wide>{pair("unsure", () => <Screen h><ExportScreen phase="unsure" /></Screen>)}</View>
        </Views>
        <Meta
          specs={[["back bar", "DrillDown · Back · title · Working line · Export… primary sm"], ["Select all", "row 32, separator under, count at the right (status text)"], ["group", "heading micro caps, box in front when the group has more than one section, its sections indented by the box"], ["section row", "min 32, padding space-xs 4 · Checkbox with the name · second line caption muted under the name · no hover, no row press · focus is the Checkbox ring"],
            ["disabled", "no section selected: button disabled, tooltip and a line under the list · writing: list and button disabled"], ["failure", "danger notice first in the column, its buttons under the tint on the page: Try again (same path) secondary, Choose another location… ghost · with no section selected both are disabled, with the tooltip of Export…"], ["cause", "Tasty's own sentence first · the system's words under it in mono, one line, whole in the tooltip, only for the theme folder and another cause"],
            ["the file exists", "a file is replaced only after Overwrite was pressed for it · when the picker did not ask, the file is made only if there is none; if there is one, nothing is written and the picker opens again in the same folder with the same name, in its Overwrite state · Cancel there leaves the export screen as it was"], ["failed while elsewhere", "on the Import / Export page: the export screen comes back with the notice · on another tab or the import screen: danger toast, and the notice waits on the Import / Export page · the result not known: the same, as a warning"]]} />
        <Note>Names come from Settings, not from the file's keys. <code>general</code> is "App and terminal behavior" because four tabs have a page called General; <code>appearance</code> is "Font and display" because the theme is its own section.</Note>
      </Spec>

      <Spec id="settings-share-import" title="Import preview — a file or a slot"
        when={<>One screen for a file and for a Tasty Hub slot. Sections stand in three groups. <b>Can be imported</b>: a checkbox, selected at first, with how many values change. <b>Can't be read</b>: the warning glyph in the checkbox's place and one of three reasons. <b>Not used on this platform</b>: last, muted, with no glyph and no warning color, because nothing is wrong. Every section shows the platform, Tasty version and time it was last saved; <b>another platform</b> is in a Tag. Selected sections replace this computer's as soon as Import is pressed, and if any part fails, all of it is undone. A <b>plugin setting that breaks its plugin's rules</b> does not hold back Plugin settings: that value goes to its default, the rest is imported, and the row says so before Import is pressed.</>}>
        <Views>
          <View name="settings-share-import-mixed" label="All three groups · values dropped, by plugin and otherwise · edited colors cleared · plugin values set to defaults · a new theme · a section that needs a restart" wide>{pair("mixed", () => <Screen><ImportScreen rows={SHARE_ROWS} /></Screen>)}</View>
          <View name="settings-share-import-some" label="Some selected · a theme already here · counts of one" wide>{pair("some", () => <Screen><ImportScreen rows={SHARE_ROWS} selected={ready.slice(0, 3)} /></Screen>)}{pair("counts of one", () => <Screen><ImportScreen rows={EXISTING} /></Screen>)}</View>
          <View name="settings-share-import-nothing" label="Nothing to import: no Import button" wide>{pair("nothing", () => <Screen><ImportScreen rows={NOTHING} /></Screen>)}</View>
          <View name="settings-share-import-working" label="Importing · failed and undone" wide>{pair("importing", () => <Screen h><ImportScreen rows={SHARE_ROWS} phase="importing" /></Screen>)}{pair("failed", () => <Screen h><ImportScreen rows={SHARE_ROWS} phase="failed" file="plugins.toml" /></Screen>)}</View>
          <View name="settings-share-import-failed" label="Not imported, nothing written: another import · Tasty not ready · one of Tasty's files · theme folder · another cause" wide>{FAILS.map(([label, p]) => <React.Fragment key={label}>{pair(label, () => <Screen h><ImportScreen rows={SHARE_ROWS} phase="failed" {...p} /></Screen>)}</React.Fragment>)}{pair("none selected", () => <Screen h><ImportScreen rows={SHARE_ROWS} selected={[]} phase="failed" cause="busy" /></Screen>)}</View>
          <View name="settings-share-import-updated" label="Import was pressed, but the file or the settings here had changed: nothing imported, the list made again" wide>{pair("updated", () => <Screen><ImportScreen rows={SHARE_ROWS} selected={ready.slice(3)} updated={["theme", "keybindings"]} /></Screen>)}</View>
          <View name="settings-share-import-all" label="All seventeen sections" wide>{pair("all", () => <Screen><ImportScreen rows={ALL_ROWS} /></Screen>)}</View>
          <View name="settings-share-toasts" label="Success toasts: exported · imported, several and one · with a section that needs a restart · what shows when the page is not on screen" wide>{pair("toasts", () => <Toasts />)}{pair("the page is not on screen", () => <Toaster list={POINT("en")} />)}</View>
          <View name="settings-share-import-unreadable" label="The file cannot be read: not read · not TOML · not a settings file · a newer format · over 4 MiB · Tasty could not make the list: not ready · theme folder · another cause" wide>
            {pair("open", () => <Screen><ImportScreen error="open" osError={DENIED} source="~/Downloads/settings-from-the-old-laptop.toml" /></Screen>)}
            {["toml", "other", "newer", "size"].map((e) => <React.Fragment key={e}>{pair(e, () => <Screen><ImportScreen error={e} source="~/Downloads/settings-from-the-old-laptop.toml" /></Screen>)}</React.Fragment>)}
            {["start", "themes", "failed"].map((e) => <React.Fragment key={e}>{pair(e, () => <Screen><ImportScreen error={e} osError={{ themes: DENIED, failed: "sidebar_width: 0 is out of range" }[e]} source="~/Downloads/settings-from-the-old-laptop.toml" /></Screen>)}</React.Fragment>)}
          </View>
        </Views>
        <Meta
          specs={[["order", "source · Can be imported · Can't be read · Not used on this platform · a group with nothing is left out"], ["source line", "platform (Tag info when it is not this computer's) · version · time, caption, mono numbers, wraps under the name when narrow"], ["second lines", "values changed or No changes · theme added or selected, then that the colors changed by hand are cleared, only when there are any · values dropped, with the names of the plugins not installed here · values dropped for another reason: actions and modifier keys this platform does not have, values this Tasty does not know · plugin values set to their defaults, with the plugin names"], ["Some values reset", "neutral Tag after the name, before After restart, with its line under the name · nothing to fix, so no warning color and the section stays selected"], ["After restart", "neutral Tag after the name · the toast repeats it"], ["other platform", "one line under the source when any importable section came from another platform"],
            ["unknown section", "the file's own key as its name"], ["success", "success toast with the number of sections, back on the page"], ["importing", "list and Import disabled at once, Back does nothing until it ends, the Working line after 200ms"], ["failure", "danger notice first in the column, Try again (disabled while no section is selected) · Tasty's own sentence first, then the system's words in mono for one of Tasty's files, the theme folder and another cause · a file that was being replaced: every change undone, its name · before anything was written: nothing changed, the whole path"],
            ["result not known", "not a failure here: back on the page with its notice"], ["the list no longer holds", "just before writing, the plan is compared with what the list showed, for the selected sections · the same: imported without a word · not the same: nothing is imported, the list is made again, the warning notice names the sections that differ, the list goes to the top and focus to Back · the selection stays; a section that can no longer be imported leaves it, a new one is not selected · the same after Save changes in the unsaved question · the notice goes when Import is pressed again"], ["the file is gone or broken by then", "the screen of a file that cannot be read"], ["could not make the list", "nothing was written, so this is never the not known warning, also when the read was lost: The settings weren't imported, Try again secondary, Choose another file ghost"]]}
          tokens={[{ tok: "--tasty-accent-warning-raised", use: "Can't be read glyph", color: "var(--tasty-accent-warning-raised)" }, { tok: "--tasty-text-muted", use: "not used names, source, second lines", color: "var(--tasty-text-muted)" }]} />
        <Dont>Don't list each value that changes, and don't draw a disabled checkbox for a section that cannot be chosen.</Dont>
      </Spec>

      <Spec id="settings-share-languages" title="Import / Export in the four languages" when="The same screens in each language.">
        <Views>
          <View name="settings-share-languages-export" label="Export" wide>{perLang((lang) => <Screen><ExportScreen lang={lang} selected={some} phase="failed" cause="denied" /></Screen>, SHARE_LANGS)}</View>
          <View name="settings-share-languages-import" label="Import" wide>{perLang((lang) => <Screen><ImportScreen lang={lang} rows={SHARE_ROWS} /></Screen>, SHARE_LANGS)}</View>
          <View name="settings-share-languages-page" label="The page, the unsaved question and the toasts" wide>{perLang((lang) => <><ShareHome lang={lang} /><Toasts lang={lang} /><Popup><UnsavedPopup lang={lang} /></Popup></>, SHARE_LANGS)}</View>
          <View name="settings-share-languages-results" label="Result notices · failures · the list made again · reading · edits not saved · toasts" wide>{perLang((lang) => <><Results lang={lang} list={[UNSURE, DAMAGED, NOT_APPLIED, BOTH, REPAIRED, ...CLOSED, ...["start", "themes", "none"].map((cause) => ({ kind: "exportFailed", path: SAVED_FILE, cause, at: THEME_FOLDER })), ...["busy", "start", "themes", "other"].map((cause) => ({ kind: "importFailed", path: SAVED_FILE, cause, at: THEME_FOLDER }))]} /><Screen h><ImportScreen lang={lang} rows={SHARE_ROWS} updated={["theme", "keybindings"]} /></Screen><Screen><ImportScreen lang={lang} error="open" osError={DENIED} reading source="~/Downloads/notes.toml" /></Screen><ShareHome lang={lang} reading /><Popup><UnsavedPopup lang={lang} phase="failed" osError={DENIED} /></Popup><Popup><UnsavedPopup lang={lang} phase="failed" left={STILL(lang)} osError={FULL_DISK} /></Popup><Popup><UnsavedPopup lang={lang} phase="saving" /></Popup><Toaster list={[NOT_SAVED(lang), ...POINT(lang)]} /></>, SHARE_LANGS)}</View>
        </Views>
        <Note>A setting Tasty did not apply is named by the label Settings shows, without its closing colon, in the language Tasty runs in; the sample here is English.</Note>
        <CopyTable copy={{ ...SETTINGS_SHARE_COPY, ...SETTINGS_TOAST_COPY }} />
      </Spec>
    </Section>
  );
}
