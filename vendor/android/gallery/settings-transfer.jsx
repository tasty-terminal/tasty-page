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
import { LANGUAGE_NAMES, st } from "../strings/settings.js";
import { ACTIONS } from "../strings/quick-actions.js";
import { Prose, SpecTable } from "./kit.jsx";
import { Phone, TABLET, TABLET_HEIGHT, column } from "./remote-kit.jsx";
import { TASTY, TextBlock, words } from "./keybindings.jsx";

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
// signed-in account's display name.
export function TransferPage({ band = null, account, pressed, w = EN }) {
  return (
    <PageFrame title={w.t("settings_transfer")}>
      {band}
      <GroupHeading label={w.t("transfer_file_heading")} />
      <ListRow name={w.t("transfer_export")} detail={w.t("transfer_export_detail")} chevron pressed={pressed === "export"} />
      <ListRow name={w.t("transfer_import")} detail={w.t("transfer_import_detail")} pressed={pressed === "import"} />
      <GroupHeading label={w.h("hub_title")} rule />
      <ListRow name={w.h("hub_title")} detail={w.h("hub_detail")} chevron pressed={pressed === "hub"} end={<RowValue pressed={pressed === "hub"}>{account || w.h("hub_signed_out")}</RowValue>} />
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
const macNote = (w) => ["warning", sentences([w.t("transfer_other_platform", OS.macos), w.t("transfer_reset_here", 4), w.t("transfer_left_out", 23)], w)];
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
// end. id: the part.
export function ChangesPage({ id = "keybindings", w = EN }) {
  const keyNow = { ...TASTY, "tab.new": ["Alt+T", "Ctrl+Shift+T"], "pane.close": ["Ctrl+Alt+W"], "tab.rename": [] };
  const rows = {
    keybindings: () => ACTIONS.filter((a) => (keyNow[a.id] || []).join() !== (TASTY[a.id] || []).join()).map((a) => (
      <ListRow key={a.id} name={w.a(a.id)} detail={w.t("compare_now", keyNow[a.id].join(", ") || w.t("compare_none"))} detailMono={keyNow[a.id].length > 0}
        end={<KeyChords chords={TASTY[a.id]} more={(n) => w.t("keybind_more", n)} none={w.t("compare_none")} />} />)),
    language: () => <ListRow name={w.t("settings_language")} detail={w.t("compare_now", w.t("settings_language_system"))} end={<RowValue><span lang="ko">{NAME.ko}</span></RowValue>} />,
    easy_controls: () => <><TextBlock>{w.t("transfer_replace_buttons")}</TextBlock><ListRow name={w.t("a11y_buttons")} detail={w.t("compare_now", w.t("count_buttons", 1))} end={<RowValue>{w.t("count_buttons", 4)}</RowValue>} /></>,
    layouts: () => [["layout_name_landscape", ["left"]], ["layout_name_sample_desk", ["left", "bottom"]]].map(([n, bars]) => <ListRow key={n} icon="plus" name={w.z(n)} detail={bars.map((b) => w.z(`bay_${b}`)).join(" · ")} />),
  };
  return <PageFrame title={partName(id, w)} sub={st("transfer_file_name")}>{rows[id]()}</PageFrame>;
}

const done = (text) => <Band tone="success" text={text} closable />;
const fail = (title, text) => <Band tone="error" title={title} text={text} closable />;
const failedBand = (w = EN) => fail(w.t("transfer_failed_title"), w.t("transfer_failed_body"));

// The length-sensitive spots in one language.
function Frames({ lang }) {
  const w = words(lang);
  return (
    <>
      <Phone lang={lang}><TransferPage w={w} band={fail(w.t("transfer_import_failed", st("transfer_file_name")), w.t("transfer_newer"))} /></Phone>
      <Phone lang={lang}><ExportPage w={w} band={<>{overBand(w)}{draftBand(w)}</>} sizes={SIZES_OVER} /></Phone>
      <Phone lang={lang}><ImportPage w={w} band={failedBand(w)} /></Phone>
      <Phone lang={lang}><MixedImport w={w} unread={UNREAD_ALL} /></Phone>
      <Phone lang={lang}><ImportPage empty="none" unused={OTHER} unread={UNREAD} w={w} /></Phone>
      <Phone lang={lang}><ImportPage empty="same" w={w} /></Phone>
      <Phone lang={lang}><ChangesPage w={w} /></Phone>
      <Phone lang={lang}><ChangesPage id="easy_controls" w={w} /></Phone>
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
            <View name="transfer-export-failed" label="Export failed"><Phone><TransferPage band={fail(st("transfer_export_failed", file), "No space left on device")} /></Phone></View>
            <View name="transfer-not-settings" label="Not a settings file, or one of the old JSON files"><Phone><TransferPage band={fail(st("transfer_import_failed", "tasty-settings.json"), st("transfer_not_settings"))} /></Phone></View>
            <View name="transfer-newer" label="The whole file is in a newer format"><Phone><TransferPage band={fail(st("transfer_import_failed", file), st("transfer_newer"))} /></Phone></View>
            <View name="transfer-unreadable" label="A file that can't be read"><Phone><TransferPage band={fail(st("transfer_import_failed", file), st("transfer_unreadable"))} /></Phone></View>
            <View name="transfer-pressed" label="Import pressed"><Phone><TransferPage pressed="import" /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Two groups", `${st("transfer_file_heading")} and ${EN.h("hub_title")} on one page: both move the same parts, and a user who looks for one finds the other. Everything about a file works signed out`],
              [st("transfer_export"), "A chevron: opens the page that picks the parts"],
              [st("transfer_import"), "No chevron: opens the system file picker, then the import page. A file that is not a Tasty settings file, cannot be read or is in a newer format gives an error band here, and nothing changes"],
              [EN.h("hub_title"), `A chevron, and at the end the account's display name or ${EN.h("hub_signed_out")}. Drawn in the Tasty Hub section`],
              ["Results", "Bands over the rows that can be closed, as on every page. One at a time: a new result takes the place of the last"],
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
              ["Too large", `Over ${LIMIT} the picker does not open. The error band says how large it is and what helps, and every row shows its size, so the large one is easy to find. The sizes stay until the page is left`],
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
            <Cluster label="Applying failed: everything was put back"><Phone><ImportPage band={failedBand()} /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="transfer-preview-one" label="One part left out"><Phone><ImportPage off={["easy_controls"]} /></Phone></View>
            <View name="transfer-preview-none-picked" label="None picked"><Phone><ImportPage off={PARTS} /></Phone></View>
            <View name="transfer-preview-layouts-same" label="A file with only layouts that are here already"><Phone><ImportPage empty="same" parts={[{ id: "layouts", from: ANDROID, value: st("transfer_add_none"), same: true, notes: [["muted", st("transfer_add_same", 3)]] }]} /></Phone></View>
            <View name="transfer-preview-same-mixed" label="Nothing changes, with parts that cannot be used or read"><Phone><ImportPage empty="same" unused={OTHER} unread={UNREAD_ALL.slice(0, 1)} /></Phone></View>
            <View name="transfer-preview-show-pressed" label="The button at a row's end pressed"><Phone><ImportPage pressed="show-keybindings" /></Phone></View>
            <View name="transfer-preview-layouts" label="The changes of Layout"><Phone><ChangesPage id="layouts" /></Phone></View>
            <View name="transfer-preview-easy" label="The changes of Easy controls"><Phone><ChangesPage id="easy_controls" /></Phone></View>
            <View name="transfer-preview-apply-pressed" label="Apply pressed"><Phone><ImportPage pressed="apply" /></Phone></View>
            <View name="transfer-preview-tablet" label="Tablet" wide><Phone width={TABLET} height={TABLET_HEIGHT}><MixedImport /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Title row", `Back, ${st("transfer_preview_title")}, and the file name on the second line. For a slot, the slot`],
              ["A part that can be imported", "A check row, picked at first. After the name, a mark with how much changes. The detail line says where the part comes from: the platform and app version that saved it, and when. The row turns the check; the chevron button at its end opens the changes on a page of their own"],
              ["The changes", "One row for each: its name, what it is now on the detail line, and what comes in at the end. Keys read as on the Keybindings pages. The buttons, and the pad with its keys, each count as one change, as they are replaced whole. Back returns with the checks as they were"],
              ["From another platform", "A note under the row, with the warning glyph: the platform, how many settings only Android has go back to their defaults, and how many values are dropped because Android cannot use them. A sentence with a count of 0 is left out. Dropped values are counted for a part saved on Android too, as by a newer version"],
              [EN.z("size_title"), `Adds, never replaces. The mark says how many come in, and the note that they go to the spare layouts and how many are left out because the same one is there, active or spare, whatever its name. With none to add the mark says ${st("transfer_add_none")}`],
              ["Changes not saved", `Under ${st("settings_keys")} while it holds a draft: ${st("transfer_draft_import")}`],
              [st("transfer_unread_heading"), `Rows in place, not available, each with its reason: ${st("transfer_unknown")}, ${st("transfer_part_newer")}, or ${st("transfer_invalid")}. When the value is an icon over ${ICON_LIMIT}, the reason says that. A part the app does not know shows the name in the document, in the mono face`],
              [st("transfer_unused"), "One row, last, after a rule: how many there are at its end. A tap lists them, each with where it comes from. There can be 15, too many names for a line, and none of them can be picked"],
              ["Bar", `${EN.r("btn_cancel")}, then ${st("btn_apply")}, filled, not available while nothing is picked. Apply returns to the page the import started from with a band. Cancel and Back change nothing`],
              ["Applying failed", "The page stays with an error band and the same checks. Nothing is applied in part"],
              ["Nothing changes", `When no part has a change: ${st("transfer_same_title")} at the top in place of the summary. The rows stay with their marks and notes, so that ${st("transfer_add_none")} and how many layouts are here already can be read, and so do the parts that cannot be read or used. ${st("btn_apply")} stays, not available`],
              ["Icons that come in", "The parts carry the SVG files their buttons and floating keys use, each with how it is drawn. A file nothing uses any more after the import is deleted by the app"],
            ]} />
          <Prose k="transferNote" />
        </Spec>

        <Spec id="transfer-languages" title="Import and export words in each language">
          <Stage eager variant="column">
            {LANGS.map(([lang, label]) => (
              <Cluster key={lang} label={`${label}: the page with an error, an export that is too large, an import, one from two platforms, nothing to import, nothing to change, changes, parts not used`}>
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
