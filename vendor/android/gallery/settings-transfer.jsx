// Import and export: settings to and from a file, and the way to Tasty Hub (settings-hub.jsx). Settings are shared in
// parts, such as the language or the keybindings, and each is picked with a check. The same rows pick what goes to a file
// and to a slot, and the same page shows what comes from either. What a part holds, how it is read and which platform
// uses it are the product's; this section draws the pages.
import React from "react";
import { Cluster, Section, Spec, Stage, View, Views } from "../../gallery/parts/specimen.jsx";
import { Band, FrameButton, Reason, RowNote } from "../parts/feedback.jsx";
import { FormBar } from "../parts/form.jsx";
import { KeyChords } from "../parts/key-chip.jsx";
import { GroupHeading, ListRow, RowButton, RowCheck, RowValue } from "../parts/list-row.jsx";
import { Mark } from "../parts/mark.jsx";
import { PageFrame } from "../parts/page-frame.jsx";
import { ProgressBar, ProgressBlock, ProgressRow } from "../parts/progress.jsx";
import { RemoteText } from "../parts/remote-text.jsx";
import { LANGUAGE_NAMES, st } from "../strings/settings.js";
import { ACTIONS } from "../strings/quick-actions.js";
import { Prose, SpecTable } from "./kit.jsx";
import { Phone, TABLET, TABLET_HEIGHT, column } from "./remote-kit.jsx";
import { TASTY, TextBlock, words } from "./keybindings.jsx";
import { SettingsPage } from "./settings.jsx";

const EN = words();
const NAME = Object.fromEntries(LANGUAGE_NAMES);
export const LIMIT = "4 MiB";
export const ICON_LIMIT = "256 KiB";

// The parts Android uses, in the Settings page's order, and the names of all parts. A part the app does not know has only
// the name written in the document, shown as it is in the mono face.
export const PARTS = ["language", "layouts", "keybindings", "easy_controls", "key_remote"];
const OTHER = ["general", "appearance", "theme", "bars", "terminal_input", "notification", "accessibility", "overlay", "modifier_hint", "remote_attach", "task_pipeline", "anomaly_detection", "child_graph", "performance", "plugin_settings"];
const NAMED = {
  language: (w) => w.t("settings_language"), layouts: (w) => w.z("size_title"), keybindings: (w) => w.t("settings_keys"), easy_controls: (w) => w.t("a11y_easy"), key_remote: (w) => w.p("pad_name"),
  general: (w) => w.t("settings_general"), bars: (w) => w.z("size_bars_heading"), accessibility: (w) => w.t("settings_accessibility"),
};
export const partName = (id, w = EN) => (NAMED[id] ? NAMED[id](w) : OTHER.includes(id) ? w.t(`part_${id}`) : null);
export const partList = (ids, w = EN) => ids.map((id) => partName(id, w) || id).join(w.lang === "ja" || w.lang === "zh-Hans" ? "、" : ", ");
// Sentences one after another: Japanese and Chinese leave no space between them.
export const sentences = (list, w = EN) => list.filter(Boolean).join(w.lang === "ja" || w.lang === "zh-Hans" ? "" : " ");

// Where a part comes from: the platform and app version, then the time. Values, the same in every language.
const OS = { android: "Android", macos: "macOS", linux: "Linux", windows: "Windows" };
export const origin = (o) => `${OS[o.os]}${o.version ? ` ${o.version}` : ""} · ${o.time}`;
const ANDROID = { os: "android", version: "0.4.0", time: "2026-12-20 14:02" };
export const MAC = { os: "macos", version: "0.9.1", time: "2026-12-18 09:12" };

// Settings › Import and export. band: a result band over the rows. pressed: "export", "import" or "hub". account: the
// signed-in account's display name. signed: "in" or "expired", when that name is empty or not known. busy: "reading" the picked file, which can be cancelled, or "saving" one.
export function TransferPage({ band = null, busy, account, signed, pressed, w = EN }) {
  return (
    <PageFrame title={w.t("settings_transfer")}>
      {band}
      {busy && <ProgressRow label={w.t(`transfer_${busy}`)} cancel={busy === "reading" && <FrameButton label={w.r("btn_cancel")} />} />}
      <GroupHeading label={w.t("transfer_file_heading")} />
      <ListRow name={w.t("transfer_export")} detail={w.t("transfer_export_detail")} chevron pressed={pressed === "export"} />
      <ListRow name={w.t("transfer_import")} detail={w.t("transfer_import_detail")} pressed={pressed === "import"} />
      <GroupHeading label={w.h("hub_title")} rule />
      <ListRow name={w.h("hub_title")} detail={w.h("hub_detail")} chevron pressed={pressed === "hub"} end={<RowValue pressed={pressed === "hub"}>{account || w.h({ in: "hub_signed_in", expired: "hub_expired_title" }[signed] || "hub_signed_out")}</RowValue>} />
    </PageFrame>
  );
}

// The check rows that pick what goes out, for a file and for a slot. off: the parts not picked. details: a part's detail
// line in place of what this device has. sizes: each part's size at the row's end, shown when they are too large together.
export function PartRows({ off = [], details = {}, sizes, pressed, w = EN }) {
  const have = { language: w.t("settings_language_system"), layouts: w.t("count_active", 2), keybindings: "Tasty", easy_controls: w.t("count_buttons", 4), key_remote: w.p("count_keys", 11), ...details };
  return PARTS.map((id) => (
    <ListRow key={id} lead={<RowCheck on={!off.includes(id)} />} name={partName(id, w)} detail={have[id]} pressed={pressed === id} end={sizes && <RowValue>{sizes[id]}</RowValue>} />
  ));
}
export const SIZES_OVER = { language: "1 KiB", layouts: "2 KiB", keybindings: "3 KiB", easy_controls: "3.1 MiB", key_remote: "1.5 MiB" };
// more: a sentence for the page it is on.
export const overBand = (w = EN, more) => <Band tone="error" title={w.t("transfer_over_title")} text={sentences([w.t("transfer_over_body", "4.6 MiB", LIMIT), more], w)} closable />;
export const draftBand = (w = EN) => <Band tone="info" text={w.t("transfer_draft_export")} />;

// Settings › Import and export › Export settings.
export function ExportPage({ off = [], band = null, sizes, pressed, w = EN }) {
  return (
    <PageFrame title={w.t("transfer_export")}
      bar={<FormBar><FrameButton label={w.t("transfer_save_file")} primary disabled={off.length === PARTS.length} pressed={pressed === "save"} /></FormBar>}>
      {band}
      <TextBlock>{w.t("transfer_plain")}</TextBlock>
      <PartRows off={off} sizes={sizes} pressed={pressed} w={w} />
    </PageFrame>
  );
}

// One part that can be imported: the check, the name with how much changes, where it comes from, and a button that shows
// the changes. notes: what a tap on Apply does beside that. on: picked.
function ImportRow({ id, from, on = true, value, same, notes = [], pressed, w }) {
  return (
    <>
      <ListRow lead={<RowCheck on={on} />} name={partName(id, w)} nameEnd={<Mark>{value}</Mark>} detail={origin(from)} pressed={pressed === id}
        end={!same && <RowButton icon="chevronRight" label={w.t("transfer_show", partName(id, w))} pressed={pressed === `show-${id}`} />} />
      {notes.length > 0 && <RowNote lead>{notes.map(([tone, text]) => <Reason key={text} tone={tone}>{text}</Reason>)}</RowNote>}
    </>
  );
}

// The parts of a sample document, for the import page: how each can be read here.
const layoutNote = (w, left) => ["muted", sentences([w.t("transfer_add_note"), left && w.t("transfer_add_same", left)], w)];
const macNote = (w) => ["warning", sentences([w.t("transfer_other_platform", OS.macos), w.t("transfer_reset_here", 4), w.t("transfer_default_taken", 2), w.t("transfer_left_out", 23)], w)];
// Saved on this platform, by a version that had fewer settings.
const OLDER = (w) => OWN(w).map((p) => ({ ...p, from: { ...ANDROID, version: "0.3.0" }, ...(p.id === "keybindings" && { value: w.t("transfer_changes", 3), notes: [["warning", sentences([w.t("transfer_reset_here", 2), w.t("transfer_default_taken", 1)], w)]] }) }));
const OWN = (w) => [
  { id: "language", from: ANDROID, value: w.t("transfer_changes", 1) },
  { id: "layouts", from: ANDROID, value: w.t("transfer_add", 2), notes: [layoutNote(w, 1)] },
  { id: "keybindings", from: ANDROID, value: w.t("transfer_changes", 1) },
  { id: "easy_controls", from: ANDROID, value: w.t("transfer_changes", 1) },
  { id: "key_remote", from: ANDROID, value: w.t("transfer_no_change"), same: true },
];
const SAME = (w) => OWN(w).map((p) => ({ ...p, same: true, value: w.t(p.id === "layouts" ? "transfer_add_none" : "transfer_no_change"), notes: p.id === "layouts" ? [["muted", w.t("transfer_add_same", 3)]] : [] }));
const MIXED = (w) => [
  { id: "language", from: MAC, value: w.t("transfer_no_change"), same: true },
  { id: "layouts", from: ANDROID, value: w.t("transfer_add_none"), same: true, notes: [["muted", w.t("transfer_add_same", 3)]] },
  { id: "keybindings", from: MAC, value: w.t("transfer_changes", 12), notes: [macNote(w), ["warning", w.t("transfer_draft_import")]] },
];
export const UNREAD = [["workspace_groups", "transfer_unknown"], ["key_remote", "transfer_part_newer"], ["easy_controls", "transfer_icon_over", ICON_LIMIT]];
const UNREAD_ALL = [...UNREAD.slice(0, 2), ["easy_controls", "transfer_invalid"]];

// What a file or a slot holds and what importing it changes. title: the page's, when it is not a file. from: the second
// line, the file's name or the slot's. parts: those that can be imported. off: the ones not picked. unused: parts of other
// platforms. unread: [id, reason, argument]. empty: "none" when nothing can be imported, "same" when nothing changes; the rows and their counts stay.
export function ImportPage({ title, from = st("transfer_file_name"), parts, off = [], unused = [], unread = [], empty, band = null, pressed, w = EN }) {
  const rows = empty === "none" ? [] : parts || (empty === "same" ? SAME(w) : OWN(w));
  return (
    <PageFrame title={title || w.t("transfer_preview_title")} sub={from}
      bar={<FormBar><FrameButton label={w.r("btn_cancel")} pressed={pressed === "cancel"} /><FrameButton label={w.t("btn_apply")} primary disabled={Boolean(empty) || off.length === rows.length} pressed={pressed === "apply"} /></FormBar>}>
      {band}
      {empty && <TextBlock><span style={{ fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)" }}>{w.t(`transfer_${empty}_title`)}</span><br />{w.t(`transfer_${empty}_body`)}</TextBlock>}
      {empty !== "none" && (
        <>
          {!empty && <TextBlock>{w.t("transfer_preview_summary")}</TextBlock>}
          <GroupHeading label={w.t("transfer_can_heading")} rule />
          {rows.map((p) => <ImportRow key={p.id} {...p} on={!off.includes(p.id)} pressed={pressed} w={w} />)}
        </>
      )}
      {unread.length > 0 && <GroupHeading label={w.t("transfer_unread_heading")} rule />}
      {unread.map(([id, reason, ...args]) => <ListRow key={id} lead={<RowCheck disabled />} name={partName(id, w) || id} nameMono={!partName(id, w)} disabled reason={w.t(reason, ...args)} />)}
      {unused.length > 0 && <ListRow name={w.t("transfer_unused")} chevron rule pressed={pressed === "unused"} end={<RowValue pressed={pressed === "unused"}>{unused.length}</RowValue>} />}
    </PageFrame>
  );
}
// Of the Hub's sample slot: what a desktop saved to it, with the parts Android can use first.
export const SLOT_PARTS = (w) => MIXED(w).filter((p) => p.id !== "layouts");
export const MixedImport = (props) => <ImportPage parts={MIXED(props.w || EN)} unused={OTHER} unread={UNREAD} {...props} />;

// The page of the parts Android does not use: names and origins, nothing to tap.
function UnusedPage({ w = EN }) {
  return (
    <PageFrame title={w.t("transfer_unused")} sub={st("transfer_file_name")}>
      {OTHER.map((id) => <ListRow key={id} name={partName(id, w)} detail={origin(MAC)} />)}
    </PageFrame>
  );
}

// What importing one part changes. A changed setting: its name, what it is now on the detail line, what comes in at the
// end. id: the part. follow: the language that comes in is the device's own.
export function ChangesPage({ id = "keybindings", follow = false, w = EN }) {
  const keyNow = { ...TASTY, "tab.new": ["Alt+T", "Ctrl+Shift+T"], "pane.close": ["Ctrl+Alt+W"], "tab.rename": [] };
  const rows = {
    keybindings: () => ACTIONS.filter((a) => (keyNow[a.id] || []).join() !== (TASTY[a.id] || []).join()).map((a) => (
      <ListRow key={a.id} name={w.a(a.id)} detail={w.t("compare_now", keyNow[a.id].join(", ") || w.t("compare_none"))} detailMono={keyNow[a.id].length > 0}
        end={<KeyChords chords={TASTY[a.id]} more={(n) => w.t("keybind_more", n)} none={w.t("compare_none")} />} />)),
    language: () => <ListRow name={w.t("settings_language")} detail={w.t("compare_now", follow ? NAME.ko : w.t("settings_language_system"))} end={<RowValue>{follow ? w.t("settings_language_system") : <span lang="ko">{NAME.ko}</span>}</RowValue>} />,
    easy_controls: () => <><TextBlock>{w.t("transfer_replace_buttons")}</TextBlock><ListRow name={w.t("a11y_buttons")} detail={w.t("compare_now", w.t("count_buttons", 1))} end={<RowValue>{w.t("count_buttons", 4)}</RowValue>} /></>,
    key_remote: () => <><TextBlock>{w.t("transfer_replace_pad")}</TextBlock><ListRow name={w.p("pad_layout")} detail={w.t("compare_now", w.p("count_keys", 6))} end={<RowValue>{w.p("count_keys", 11)}</RowValue>} /></>,
    layouts: () => [["layout_name_landscape", ["left"]], ["layout_name_sample_desk", ["left", "bottom"]]].map(([n, bars]) => <ListRow key={n} icon="plus" name={w.z(n)} detail={bars.map((b) => w.z(`bay_${b}`)).join(" · ")} />),
  };
  return <PageFrame title={partName(id, w)} sub={st("transfer_file_name")}>{rows[id]()}</PageFrame>;
}

const done = (text) => <Band tone="success" text={text} closable />;
const fail = (title, text) => <Band tone="error" title={title} text={text} closable />;
// An import that was not applied. why: the string that says so.
// more: a sentence after it.
// from: the file or the slot, on a line under the words, for a band
// that waits on Import and export, where nothing else says which one it was.
const failedBand = (w = EN, why = "transfer_failed_body", { more, from } = {}) => <Band tone="error" title={w.t("transfer_failed_title")} text={sentences([w.t(why), more && w.t(more)], w)} detail={from && <Reason>{from}</Reason>} closable />;
// Imported, after an earlier import that had not ended was cancelled.
const earlierBand = (w = EN) => <Band tone="info" text={w.t("transfer_earlier_cancelled")} closable />;
const doneAfter = (w = EN) => <Band tone="success" title={w.t("transfer_imported")} text={w.t("transfer_earlier_cancelled")} closable />;
// A file that could not be saved, with the system's own words when it gave some.
const notSaved = (w, why, system, file = st("transfer_file_name")) => <Band tone="error" title={w.t("transfer_export_failed", file)} text={w.t(why)} detail={system && <RemoteText label={w.r("text_details")} lines={[system]} showAll={(n) => w.r("text_show_all", n)} showLess={w.r("text_show_less")} />} closable />;
// An import the disk let end neither way. A condition: it cannot be closed. trying: Try again was tapped.
const unfinishedBand = (w = EN, trying = false) => <Band tone="warning" title={w.t("transfer_unfinished_title")} text={w.t("transfer_unfinished_body")} actions={<FrameButton label={w.r("btn_try_again")} disabled={trying} />} busy={trying && <ProgressBar />} />;
// A save that is not just what the device has. title: what was saved, a file or a slot. parts: the ones left out. icons: how many
// are missing. changed: the parts with a value that was changed to fit. Changed values alone are no loss, so they take the info tone.
export const outBand = (title, { parts, icons, changed, w = EN }) => <Band tone={parts || icons ? "warning" : "info"} title={title}
  text={sentences([parts && w.t("transfer_out_parts", partList(parts, w)), icons && w.t("transfer_out_icons", icons), changed && w.t("transfer_out_changed", partList(changed, w))], w)} closable />;
// Apply was tapped, but it would do something else than the list showed. parts: the ones that differ.
export const updatedBand = (w = EN, parts = ["keybindings", "easy_controls"]) => <Band tone="warning" title={w.t("transfer_updated_title")} text={w.t("transfer_updated_body", partList(parts, w))} />;
// In place of the import page while its import is applied, from a file or a slot.
export const Applying = ({ title, from = st("transfer_file_name"), w = EN }) => <PageFrame title={title || w.t("transfer_preview_title")} sub={from}><ProgressBlock title={w.t("transfer_applying")} /></PageFrame>;
// A language only the file has.
const FRENCH = (w) => OWN(w).map((p) => (p.id === "language" ? { ...p, notes: [["warning", w.t("transfer_language_unknown", "fr")]] } : p));

// The length-sensitive spots in one language.
function Frames({ lang }) {
  const w = words(lang);
  return (
    <>
      <Phone lang={lang}><TransferPage w={w} band={fail(w.t("transfer_import_failed", st("transfer_file_name")), w.t("transfer_newer"))} /></Phone>
      <Phone lang={lang}><SettingsPage waiting w={w} /></Phone>
      <Phone lang={lang}><TransferPage w={w} busy="reading" band={unfinishedBand(w)} /></Phone>
      <Phone lang={lang}><TransferPage w={w} busy="saving" /></Phone>
      <Phone lang={lang}><TransferPage w={w} band={notSaved(w, "transfer_export_partial", "No space left on device")} /></Phone>
      <Phone lang={lang}><TransferPage w={w} band={outBand(w.t("transfer_exported", st("transfer_file_name")), { parts: ["layouts"], icons: 2, changed: ["key_remote"], w })} /></Phone>
      <Phone lang={lang}><TransferPage w={w} band={<>{notSaved(w, "transfer_export_partial", "No space left on device")}{doneAfter(w)}</>} /></Phone>
      <Phone lang={lang}><TransferPage w={w} band={failedBand(w, "transfer_changed", { more: "transfer_earlier_cancelled", from: st("transfer_file_name") })} /></Phone>
      <Phone lang={lang}><TransferPage w={w} band={fail(w.t("transfer_import_failed", st("transfer_file_name")), w.t("transfer_file_over", LIMIT))} /></Phone>
      <Phone lang={lang}><TransferPage w={w} band={fail(w.t("transfer_import_failed", st("transfer_file_name")), w.t("transfer_file_damaged"))} /></Phone>
      <Phone lang={lang}><ExportPage w={w} band={notSaved(w, "transfer_not_made")} /></Phone>
      <Phone lang={lang}><ExportPage w={w} band={notSaved(w, "transfer_none_out")} /></Phone>
      <Phone lang={lang}><ImportPage w={w} band={updatedBand(w)} parts={FRENCH(w)} /></Phone>
      <Phone lang={lang}><ImportPage w={w} band={failedBand(w, "transfer_earlier")} /></Phone>
      <Phone lang={lang}><Applying w={w} /></Phone>
      <Phone lang={lang}><ExportPage w={w} band={<>{overBand(w)}{draftBand(w)}</>} sizes={SIZES_OVER} /></Phone>
      <Phone lang={lang}><ImportPage w={w} band={failedBand(w)} /></Phone>
      <Phone lang={lang}><MixedImport w={w} unread={UNREAD_ALL} /></Phone>
      <Phone lang={lang}><ImportPage empty="none" unused={OTHER} unread={UNREAD} w={w} /></Phone>
      <Phone lang={lang}><ImportPage empty="same" w={w} /></Phone>
      <Phone lang={lang}><ChangesPage w={w} /></Phone>
      <Phone lang={lang}><ChangesPage id="easy_controls" w={w} /></Phone>
      <Phone lang={lang}><ChangesPage id="key_remote" w={w} /></Phone>
      <Phone lang={lang}><TransferPage w={w} band={<>{unfinishedBand(w)}{failedBand(w, "transfer_earlier_first", { from: st("transfer_file_name") })}</>} /></Phone>
      <Phone lang={lang}><UnusedPage w={w} /></Phone>
    </>
  );
}
const LANGS = [["en", "English"], ["ja", "Japanese"], ["ko", "Korean"], ["zh-Hans", "Simplified Chinese"]];

export function SettingsTransferSection() {
  const file = st("transfer_file_name");
  return (
    <Section id="settings-transfer" title="Settings import and export">
      <div>
        <Spec id="transfer-page" title="Import and export page">
          <Stage eager variant="column" style={column}>
            <Cluster label="Settings › Import and export, signed out of Tasty Hub"><Phone><TransferPage /></Phone></Cluster>
            <Cluster label="Exported"><Phone><TransferPage band={done(st("transfer_exported", file))} account="Alex Morgan" /></Phone></Cluster>
            <Cluster label="Imported"><Phone><TransferPage band={done(st("transfer_imported"))} account="Alex Morgan" /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="transfer-reading" label="Reading the picked file, once it takes longer than a moment"><Phone><TransferPage busy="reading" /></Phone></View>
            <View name="transfer-saving" label="Saving to the picked file"><Phone><TransferPage busy="saving" /></Phone></View>
            <View name="transfer-export-failed" label="Writing the file failed: what the system said stands under the words"><Phone><TransferPage band={notSaved(EN, "transfer_export_partial", "No space left on device")} /></Phone></View>
            <View name="transfer-export-out" label="Exported, with a part and two icons left out and values changed"><Phone><TransferPage band={outBand(st("transfer_exported", file), { parts: ["layouts"], icons: 2, changed: ["key_remote"] })} /></Phone></View>
            <View name="transfer-export-changed" label="Exported, with changed values only"><Phone><TransferPage band={outBand(st("transfer_exported", file), { changed: ["easy_controls", "key_remote"] })} /></Phone></View>
            <View name="transfer-unfinished" label="An import that ended neither way"><Phone><TransferPage band={unfinishedBand()} /></Phone></View>
            <View name="transfer-unfinished-trying" label="Try again tapped there"><Phone><TransferPage band={unfinishedBand(EN, true)} /></Phone></View>
            <View name="transfer-unfinished-later" label="A later result stands under it"><Phone><TransferPage band={<>{unfinishedBand()}{fail(st("transfer_import_failed", file), st("transfer_unreadable"))}</>} /></Phone></View>
            <View name="transfer-unfinished-cancelled" label="Tried again, and it ended by going back: the file's name is still known"><Phone><TransferPage band={failedBand(EN, "transfer_failed_body", { from: file })} /></Phone></View>
            <View name="transfer-imported-earlier" label="Imported, after an earlier import that had not ended was cancelled"><Phone><TransferPage band={doneAfter()} /></Phone></View>
            <View name="transfer-unfinished-earlier" label="The next import first cancelled the earlier one, and then did not end either"><Phone><TransferPage band={<>{unfinishedBand()}{earlierBand()}</>} /></Phone></View>
            <View name="transfer-unfinished-start" label="Ended by going back when the app started: the name is not known any more"><Phone><TransferPage band={failedBand()} /></Phone></View>
            <View name="transfer-earlier-unseen" label="An import that had cancelled an earlier one was not seen, and the next was imported: what was cancelled is still said"><Phone><TransferPage band={<>{done(st("transfer_imported"))}{earlierBand()}</>} /></Phone></View>
            <View name="transfer-signed-out" label="Signed out of Tasty Hub while a slot was being imported: still told, without the slot"><Phone><TransferPage band={failedBand()} /></Phone></View>
            <View name="transfer-unseen-saved" label="A file failed while the next was being picked, so nobody saw it, and the next was saved: both are there"><Phone><TransferPage band={<>{done(st("transfer_exported", "tasty-tablet.toml"))}{notSaved(EN, "transfer_export_partial", "No space left on device")}</>} /></Phone></View>
            <View name="transfer-unseen-failed" label="The next failed too: a band for each file"><Phone><TransferPage band={<>{notSaved(EN, "transfer_export_partial", "No space left on device", "tasty-tablet.toml")}{notSaved(EN, "transfer_export_partial", "No space left on device")}</>} /></Phone></View>
            <View name="transfer-two-results" label="An export failed while an import went on: each way keeps its own result"><Phone><TransferPage band={<>{notSaved(EN, "transfer_export_partial", "No space left on device")}{done(st("transfer_imported"))}</>} /></Phone></View>
            <View name="transfer-waiting" label="Settings, while a warning or an error waits on the page"><Phone><SettingsPage waiting /></Phone></View>
            <View name="transfer-waiting-pressed" label="That row pressed"><Phone><SettingsPage waiting pressed="settings_transfer" /></Phone></View>
            <View name="transfer-changed" label="The settings had changed, and the import page is no longer open"><Phone><TransferPage band={failedBand(EN, "transfer_changed", { from: file })} /></Phone></View>
            <View name="transfer-earlier-closed" label="An earlier import could not be ended, so this one did not start, and the import page is no longer open"><Phone><TransferPage band={<>{unfinishedBand()}{failedBand(EN, "transfer_earlier_first", { from: file })}</>} /></Phone></View>
            <View name="transfer-over" label={`A file over ${LIMIT}`}><Phone><TransferPage band={fail(st("transfer_import_failed", file), st("transfer_file_over", LIMIT))} /></Phone></View>
            <View name="transfer-damaged" label="A damaged settings file"><Phone><TransferPage band={fail(st("transfer_import_failed", file), st("transfer_file_damaged"))} /></Phone></View>
            <View name="transfer-not-settings" label="Not a settings file, or one of the old JSON files"><Phone><TransferPage band={fail(st("transfer_import_failed", "tasty-settings.json"), st("transfer_not_settings"))} /></Phone></View>
            <View name="transfer-newer" label="The whole file is in a newer format"><Phone><TransferPage band={fail(st("transfer_import_failed", file), st("transfer_newer"))} /></Phone></View>
            <View name="transfer-unreadable" label="A file that can't be read"><Phone><TransferPage band={fail(st("transfer_import_failed", file), st("transfer_unreadable"))} /></Phone></View>
            <View name="transfer-hub-signed-in" label="Signed in to Tasty Hub, and the account's display name is empty or not known yet"><Phone><TransferPage signed="in" /></Phone></View>
            <View name="transfer-hub-expired" label="The same, and the sign-in expired"><Phone><TransferPage signed="expired" /></Phone></View>
            <View name="transfer-hub-long" label="A long display name"><Phone><TransferPage account="Observatory Terminal Configuration and Tooling Team of the Northern Field Stations" /></Phone></View>
            <View name="transfer-pressed" label="Import pressed"><Phone><TransferPage pressed="import" /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Two groups", `${st("transfer_file_heading")} and ${EN.h("hub_title")} on one page: both move the same parts, and a user who looks for one finds the other. A version without Tasty Hub keeps the heading over the one group it has, so the rows stay where they are when the other comes. Everything about a file works signed out`],
              [st("transfer_export"), "A chevron: opens the page that picks the parts"],
              [st("transfer_import"), `No chevron: opens the system file picker, then the import page. A file that is not a Tasty settings file, is damaged, is over ${LIMIT}, cannot be read or is in a newer format gives an error band here, and nothing changes`],
              ["Reading and saving", `A progress row over the rows, once the work takes longer than motion-busy-delay. What the user has seen of the same way, out or in, goes when it starts (Results). ${EN.r("btn_cancel")} drops a file that is being read. The rows can be used meanwhile: of two picked files only the last counts, and leaving the page drops the reading. A file that is being saved has no Cancel, and is saved also when the page is left`],
              ["Exported, but not as it is here", `The band keeps ${st("transfer_exported", "…")} as its title and says what is different: the parts left out, how many icons are missing, and the parts with a value that was changed to fit. Only the last alone is no loss, and takes the info tone`],
              ["Writing failed", "The system makes the file before the app writes to it, so the words say that it may be incomplete. The system's own words follow in their box. The app does not delete it: it may be one the user had"],
              ["A name that is there already", "The system picker's part: it gives the new file another name, or asks before it replaces the one the user picked. The app asks nothing, and the band names the file the picker returned"],
              [st("transfer_unfinished_title"), `When the disk lets an import end neither way. A condition, over everything else and with no close button, until it has ended. ${EN.r("btn_try_again")} ends it, forward or back, and the band gives way to how it ended: ${st("transfer_imported")}, or ${st("transfer_failed_title")}. When it cannot, the band stays. Going back says only that the import was cancelled: a language chosen since then stays. The app tries the same at its next start and before the next import. A result of something else stands under it. When the next import first ends this one by going back, its own result says so too: ${st("transfer_earlier_cancelled")} It follows the words of that result, also when the import page is no longer open. When that import does not end either, the sentence has a band of its own under this one, as it is no part of what Try again is for`],
              ["A result nobody saw", `The page an import, a save or a sign-out was started from shows how it ended, also when the app was in the background. When that page is no longer open, the result waits here (Results). For a warning or an error nobody has seen, and for ${st("transfer_unfinished_title")}, the row on the Settings page has the mark ${st("transfer_check")}. A success waits without a mark. The app keeps results only while it runs, except for an import that has not ended`],
              [EN.h("hub_title"), `A chevron, and at the end the account's display name or ${EN.h("hub_signed_out")}. When the name is empty, or not known because the Hub has not been read since the app started: ${EN.h("hub_signed_in")}, or ${EN.h("hub_expired_title")} once the app has learned that. This page does not ask the Hub for the name. Drawn in the Tasty Hub section`],
              ["Results", "Bands over the rows that can be closed, as on every page. First what went out, to a file or a slot, then what came in, the newest first in each, so that neither way hides the other. A result has been seen once its band was drawn on screen with the app in front. Starting something takes away the results of the same way the user had seen when they tapped it, and no others. A new result takes the place of a success of its way, never of anything else: when several failed unseen, each has its band. A band here names its file or slot: when its words do not, a line under them does. An import that went back when the app started has no such line, as its name is not kept. When a success nobody saw also said that an earlier import was cancelled, that sentence stays in an info band of its own under the result that takes its place. Signing out of Tasty Hub takes away what saving to a slot and clearing one ended with, also when the end comes later. An import from a slot that had begun to change this device goes on and is told, without the slot's name, as the slot was that sign-in's. A sign-out that waits here has a band of its own under them, and an import that has not ended has one over them"],
              ["Cancelled picker", "Nothing shows: the page is as it was"],
            ]} />
        </Spec>

        <Spec id="transfer-export" title="Picking what to export">
          <Stage eager variant="column" style={column}>
            <Cluster label="All five picked, as it opens"><Phone><ExportPage /></Phone></Cluster>
            <Cluster label="Two left out"><Phone><ExportPage off={["language", "key_remote"]} /></Phone></Cluster>
            <Cluster label="None picked"><Phone><ExportPage off={PARTS} /></Phone></Cluster>
            <Cluster label={`Over ${LIMIT}`}><Phone><ExportPage band={overBand()} sizes={SIZES_OVER} /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="transfer-export-draft" label="Keybindings has changes that are not saved"><Phone><ExportPage band={draftBand()} /></Phone></View>
            <View name="transfer-export-not-made" label="The settings could not be put together: the picker did not open"><Phone><ExportPage band={notSaved(EN, "transfer_not_made")} /></Phone></View>
            <View name="transfer-export-none-out" label="Every picked part has a value that cannot be saved"><Phone><ExportPage band={notSaved(EN, "transfer_none_out")} off={["language", "keybindings", "easy_controls", "key_remote"]} /></Phone></View>
            <View name="transfer-export-row-pressed" label="A row pressed"><Phone><ExportPage pressed="layouts" /></Phone></View>
            <View name="transfer-export-landscape" label="A phone on its side" wide><Phone width={800} height={360}><ExportPage /></Phone></View>
            <View name="transfer-export-tablet" label="Tablet" wide><Phone width={TABLET} height={TABLET_HEIGHT}><ExportPage /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["A page, not a popup", "Five rows, a text and a band have to fit a phone on its side. A slot uses the same rows on its own page"],
              ["Rows", "A check box, the part's name, and what this device has on the detail line. The whole row turns the check. All are picked at first. No row for all: there are five"],
              [EN.z("size_title"), "The active layouts only. The spare ones stay on the device"],
              ["Not encrypted", `Said at the top, before anything is saved: ${st("transfer_plain")}`],
              [st("transfer_save_file"), `The save picker suggests ${file}. Then back to Import and export with a band that names the file. Not available while nothing is picked`],
              ["Too large", `Over ${LIMIT} the picker does not open. The error band says how large it is and what helps, and every row shows its size, so the large one is easy to find. A size over the limit is rounded up in the band and in a row, so that it never reads as the limit itself: one byte over is 4.1 MiB. The sizes stay until the page is left`],
              ["Cannot be saved", `The settings are put together before the picker opens. When that fails, or every picked part has a value that cannot be saved, the picker does not open and the error band stands here. Leaving the page before the picker opens calls the export off: no file was picked or made, so nothing is said, also when it would have failed. When only some are left out, the file is saved and the band on ${st("settings_transfer")} names them`],
              ["Changes not saved", `While Keybindings holds a draft and its part is picked: ${st("transfer_draft_export")} The saved keys are exported`],
            ]} />
        </Spec>

        <Spec id="transfer-preview" title="What an import changes">
          <Stage eager variant="column" style={column}>
            <Cluster label="A file this app saved"><Phone><ImportPage /></Phone></Cluster>
            <Cluster label="A file two platforms saved, with parts that cannot be used or read"><Phone><MixedImport /></Phone></Cluster>
            <Cluster label="The button at Keybindings' end: its changes"><Phone><ChangesPage /></Phone></Cluster>
            <Cluster label={`${st("transfer_unused")} tapped`}><Phone><UnusedPage /></Phone></Cluster>
          </Stage>
          <Stage eager variant="column" style={column}>
            <Cluster label="Nothing changes: the rows and the counts stay"><Phone><ImportPage empty="same" /></Phone></Cluster>
            <Cluster label="Nothing can be imported"><Phone><ImportPage empty="none" unused={OTHER} unread={UNREAD_ALL} /></Phone></Cluster>
            <Cluster label="Applying failed: the import was cancelled"><Phone><ImportPage band={failedBand()} /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="transfer-preview-applying" label="Applying, once it takes longer than a moment"><Phone><Applying /></Phone></View>
            <View name="transfer-preview-updated" label="Apply tapped, but it would no longer do what the list showed: the new list"><Phone><ImportPage band={updatedBand()} /></Phone></View>
            <View name="transfer-preview-earlier" label="An earlier import could not be ended, so this one did not start"><Phone><ImportPage band={failedBand(EN, "transfer_earlier")} /></Phone></View>
            <View name="transfer-preview-language" label="A language the app does not have"><Phone><ImportPage parts={FRENCH(EN)} /></Phone></View>
            <View name="transfer-preview-follow" label="The changes of Language, saved on a device whose app follows the device language"><Phone><ChangesPage id="language" follow /></Phone></View>
            <View name="transfer-preview-older" label="A file an older version of this app saved, without three actions that are changed here: the default key of one is used by another action"><Phone><ImportPage parts={OLDER(EN)} /></Phone></View>
            <View name="transfer-preview-one" label="One part left out"><Phone><ImportPage off={["easy_controls"]} /></Phone></View>
            <View name="transfer-preview-none-picked" label="None picked"><Phone><ImportPage off={PARTS} /></Phone></View>
            <View name="transfer-preview-layouts-same" label="A file with only layouts that are here already"><Phone><ImportPage empty="same" parts={[{ id: "layouts", from: ANDROID, value: st("transfer_add_none"), same: true, notes: [["muted", st("transfer_add_same", 3)]] }]} /></Phone></View>
            <View name="transfer-preview-same-mixed" label="Nothing changes, with parts that cannot be used or read"><Phone><ImportPage empty="same" unused={OTHER} unread={UNREAD_ALL.slice(0, 1)} /></Phone></View>
            <View name="transfer-preview-show-pressed" label="The button at a row's end pressed"><Phone><ImportPage pressed="show-keybindings" /></Phone></View>
            <View name="transfer-preview-layouts" label="The changes of Layout"><Phone><ChangesPage id="layouts" /></Phone></View>
            <View name="transfer-preview-easy" label="The changes of Easy controls"><Phone><ChangesPage id="easy_controls" /></Phone></View>
            <View name="transfer-preview-pad" label="The changes of Floating keys"><Phone><ChangesPage id="key_remote" /></Phone></View>
            <View name="transfer-preview-apply-pressed" label="Apply pressed"><Phone><ImportPage pressed="apply" /></Phone></View>
            <View name="transfer-preview-tablet" label="Tablet" wide><Phone width={TABLET} height={TABLET_HEIGHT}><MixedImport /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Title row", `Back, ${st("transfer_preview_title")}, and the file name on the second line. For a slot, the slot`],
              ["A part that can be imported", "A check row, picked at first. After the name, a mark with how much changes. The detail line says where the part comes from: the platform and app version that saved it, and when. The row turns the check; the chevron button at its end opens the changes on a page of their own"],
              ["The changes", "One row for each: its name, what it is now on the detail line, and what comes in at the end. Keys read as on the Keybindings pages. The buttons, and the pad with its keys, each count as one change, as they are replaced whole: a text over the row says so, since the row shows only how many there are, and those can be the same. Back returns with the checks as they were"],
              ["What is lost", "A note under the row, with the warning glyph: how many settings go back to their defaults because what was saved does not have them, how many actions it does not have end without some or all of their default keys because other actions in it use those, and how many values are dropped because Android cannot use them. All are said whoever saved the part, also an older or a newer version of this app. Only settings that would change are counted as going back, so a part with no change has no such sentence, and what an added layout lacks is not counted, as nothing here goes back. Going back means ending at the real default: an action whose default key another action uses is counted in the sentence about that instead, also when it has its default key now and loses it. A sentence with a count of 0 is left out. The platform comes first when it is another one and a sentence follows. With nothing lost there is no note: the detail line names the platform already"],
              [EN.z("size_title"), `Adds, never replaces. The mark says how many come in, and the note that they go to the spare layouts and how many are left out because the same one is there, active or spare, whatever its name. With none to add the mark says ${st("transfer_add_none")}`],
              ["Changes not saved", `Under ${st("settings_keys")} while it holds a draft: ${st("transfer_draft_import")}`],
              [st("transfer_unread_heading"), `Rows in place, not available, each with its reason: ${st("transfer_unknown")}, ${st("transfer_part_newer")}, or ${st("transfer_invalid")}. When the value is an icon over ${ICON_LIMIT}, the reason says that. A part the app does not know shows the name in the document, in the mono face`],
              [st("transfer_unused"), "One row, last, after a rule: how many there are at its end. A tap lists them, each with where it comes from. There can be 15, too many names for a line, and none of them can be picked"],
              ["Bar", `${EN.r("btn_cancel")}, then ${st("btn_apply")}, filled, not available while nothing is picked. Apply returns to the page the import started from with a band. Cancel and Back change nothing`],
              ["Applying", `${st("btn_apply")} is not available from the tap on, so a second tap does nothing. Longer than motion-busy-delay, progress takes the place of the page. No Cancel, and Back does nothing: the parts change together or not at all. When the app draws itself anew for another language, the result is shown all the same`],
              [st("transfer_updated_title"), `What the import reads is kept from when the page opened, so a change of the file or the slot makes no difference. The settings here can change, as when the language is set in the system. ${st("btn_apply")} works the picked parts out again just before anything is written. The same result is applied without a word. Another one applies nothing: the list is made anew, scrolled to its top, with a warning band that names the picked parts that differ. The checks stay, and ${st("btn_apply")} compares again. The band goes with the next tap on ${st("btn_apply")}. When the new list has nothing to change, the page is the one for that (Nothing changes), with no such band: there is nothing left to apply`],
              ["The same result", "What is compared is what the pages show of a part: the count, each change with its value now and its value to come, the layouts that are added and how many are left out, and the notes. An icon counts by its drawing, not by the name of its file, which is new each time"],
              ["A language that follows the device", `A saved Language without a code. ${st("settings_language_system")} is a value like the others: a change when the app has a language of its own now, and no change when it follows the device already. It is not a setting that is missing, so no note says that one goes back to its default`],
              ["A language the app does not have", "The language then follows the device, and a note under the row names the code in the file"],
              ["Applying failed", `The page stays with an error band and the same checks, scrolled to its top, so that the band is in view: a tap on ${st("btn_apply")} must not seem to do nothing. Nothing is applied in part. The same when an earlier import could not be ended and this one did not start. When the page is no longer open then, the band on ${st("settings_transfer")} says that it did not start and why, not that it was cancelled (transfer-earlier-closed)`],
              ["Nothing changes", `When no part has a change: ${st("transfer_same_title")} at the top in place of the summary. The rows stay with their marks and notes, so that ${st("transfer_add_none")} and how many layouts are here already can be read, and so do the parts that cannot be read or used. ${st("btn_apply")} stays, not available`],
              ["Icons that come in", "The parts carry the SVG files their buttons and floating keys use, each with how it is drawn. A file nothing uses any more after the import is deleted by the app"],
            ]} />
          <Prose k="transferNote" />
        </Spec>

        <Spec id="transfer-languages" title="Import and export words in each language">
          <Stage eager variant="column">
            {LANGS.map(([lang, label]) => (
              <Cluster key={lang} label={`${label}: the page with an error, Settings with a mark, an import that has not ended, saving, results that need reading, a list that changed, a language that is not there, applying, an export that is too large, an import, one from two platforms, nothing to import, nothing to change, changes, parts not used`}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}><Frames lang={lang} /></div>
              </Cluster>
            ))}
          </Stage>
          <SpecTable head={["Spot", "Rule"]}
            rows={[
              ["A mark after a name", "Keeps its whole words; the part's name gives way"],
              ["Platforms, versions, times, sizes", "Values, the same in every language. A time is in the device's time zone"],
              ["Notes", "Sentences follow one another with a space in English and Korean, and without one in Japanese and Chinese"],
            ]} />
        </Spec>
      </div>
    </Section>
  );
}
