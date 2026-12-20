// Import and export of all settings: language, keybindings, Easy controls and its buttons, the floating keys, to and from
// one file. What is kept for a screen size is not in it. The file is picked with the system file picker. An import shows
// what it changes and applies only on Apply. What the file holds and how it is read are the product's; this section draws
// the pages.
import React from "react";
import { Cluster, Section, Spec, Stage, View, Views } from "../../gallery/parts/specimen.jsx";
import { Band, FrameButton, Replace } from "../parts/feedback.jsx";
import { FormBar } from "../parts/form.jsx";
import { KeyChords } from "../parts/key-chip.jsx";
import { GroupHeading, ListRow, RowValue } from "../parts/list-row.jsx";
import { PageFrame } from "../parts/page-frame.jsx";
import { LANGUAGE_NAMES, st } from "../strings/settings.js";
import { ACTIONS } from "../strings/quick-actions.js";
import { Prose, SpecTable } from "./kit.jsx";
import { Phone, TABLET, TABLET_HEIGHT, column } from "./remote-kit.jsx";
import { TASTY, TextBlock, words } from "./keybindings.jsx";

const EN = words();
const NAME = Object.fromEntries(LANGUAGE_NAMES);

// Settings › Import and export. band: a result band over the rows. pressed: "export" or "import".
export function TransferPage({ band = null, pressed, w = EN }) {
  return (
    <PageFrame title={w.t("settings_transfer")}>
      {band}
      <ListRow name={w.t("transfer_export")} detail={w.t("transfer_export_detail")} pressed={pressed === "export"} />
      <ListRow name={w.t("transfer_import")} detail={w.t("transfer_import_detail")} pressed={pressed === "import"} />
    </PageFrame>
  );
}

// A changed setting: its name, what it is now on the detail line, what the file sets at the end.
function Change({ name, now, next, mono }) {
  return <ListRow name={name} detail={now} detailMono={mono} end={<RowValue>{next}</RowValue>} />;
}

// The preview of an imported file. same: the file holds the settings in effect.
export function TransferPreview({ file = "tasty-settings.json", same = false, pressed, w = EN }) {
  const keyNow = { ...TASTY, "tab.new": ["Alt+T", "Ctrl+Shift+T"] };
  const keyRows = ACTIONS.filter((a) => (keyNow[a.id] || []).join() !== (TASTY[a.id] || []).join());
  const count = 3 + keyRows.length;
  return (
    <PageFrame title={w.t("transfer_preview_title")} sub={file}
      bar={<FormBar><FrameButton label={w.r("btn_cancel")} pressed={pressed === "cancel"} /><FrameButton label={w.t("btn_apply")} primary disabled={same} pressed={pressed === "apply"} /></FormBar>}>
      {same
        ? <Replace tone="empty" glyph="file" title={w.t("transfer_same_title")} body={w.t("transfer_same_body")} />
        : (
          <>
            <TextBlock>{w.t("transfer_preview_summary", count)}</TextBlock>
            <GroupHeading label={w.t("settings_general")} />
            <Change name={w.t("settings_language")} now={w.t("compare_now", w.t("settings_language_system"))} next={<span lang="ko">{NAME.ko}</span>} />
            <GroupHeading label={w.t("settings_keys")} rule />
            {keyRows.map((a) => (
              <ListRow key={a.id} name={w.a(a.id)} detail={w.t("compare_now", keyNow[a.id].join(", "))} detailMono
                end={<KeyChords chords={TASTY[a.id]} more={(n) => w.t("keybind_more", n)} none={w.t("compare_none")} />} />
            ))}
            <GroupHeading label={w.t("settings_accessibility")} rule />
            <Change name={w.t("a11y_buttons")} now={w.t("compare_now", w.t("count_buttons", 1))} next={w.t("count_buttons", 4)} />
            <Change name={w.p("pad_layout")} now={w.t("compare_now", w.p("count_keys", 6))} next={w.p("count_keys", 11)} />
          </>
        )}
    </PageFrame>
  );
}

const done = (text) => <Band tone="success" text={text} closable />;
const fail = (title, text) => <Band tone="error" title={title} text={text} closable />;

export function SettingsTransferSection() {
  return (
    <Section id="settings-transfer" title="Settings import and export">
      <div>
        <Spec id="transfer-page" title="Import and export page">
          <Stage eager variant="column" style={column}>
            <Cluster label="Settings › Import and export"><Phone><TransferPage /></Phone></Cluster>
            <Cluster label="Exported"><Phone><TransferPage band={done(st("transfer_exported", st("transfer_file_name")))} /></Phone></Cluster>
            <Cluster label="Imported"><Phone><TransferPage band={done(st("transfer_imported"))} /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="transfer-export-failed" label="Export failed"><Phone><TransferPage band={fail(st("transfer_export_failed", st("transfer_file_name")), "No space left on device")} /></Phone></View>
            <View name="transfer-not-settings" label="Not a settings file"><Phone><TransferPage band={fail(st("transfer_import_failed", "photo.png"), st("transfer_not_settings"))} /></Phone></View>
            <View name="transfer-unreadable" label="A file that can't be read"><Phone><TransferPage band={fail(st("transfer_import_failed", "tasty-settings.json"), st("transfer_unreadable"))} /></Phone></View>
            <View name="transfer-pressed" label="Import pressed"><Phone><TransferPage pressed="import" /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Rows", `${st("transfer_export")} and ${st("transfer_import")}, each with a detail line. No chevron: each opens the system file picker, not a page`],
              ["Export", `The save picker suggests ${st("transfer_file_name")}. On success a band names the file the picker returned. A failure is an error band with the system's reason`],
              ["Import", "The file picker, then the preview page. A file that is not a Tasty settings file, or cannot be read, gives an error band here, and nothing changes"],
              ["Results", "Bands over the rows that can be closed, as on every page. One at a time: a new result takes the place of the last"],
              ["Cancelled picker", "Nothing shows: the page is as it was"],
            ]} />
        </Spec>

        <Spec id="transfer-preview" title="What an import changes">
          <Stage eager variant="column" style={column}>
            <Cluster label="A file that changes the language, one key, the buttons and the pad's keys"><Phone><TransferPreview /></Phone></Cluster>
            <Cluster label="A file with the settings in effect"><Phone><TransferPreview same /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="transfer-preview-apply-pressed" label="Apply pressed"><Phone><TransferPreview pressed="apply" /></Phone></View>
            <View name="transfer-preview-tablet" label="Tablet" wide><Phone width={TABLET} height={TABLET_HEIGHT}><TransferPreview /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Title row", `Back, ${st("transfer_preview_title")}, and the file name on the second line, cut at its start`],
              ["Summary", "A text block: how many settings change, and that the rest stay"],
              ["Groups", `The Settings page's groups in its order: ${st("settings_general")}, ${st("settings_keys")}, ${st("settings_accessibility")}. A group with no change is left out`],
              ["A change", "The setting's name, what it is now on the detail line, and what the file sets at the end. A key reads as on the Keybindings pages"],
              [st("a11y_buttons"), "One row for all of them: how many buttons there are now, and how many the file has. The file's buttons take the place of all the buttons there now, with their menus and icons, as one change"],
              [EN.p("pad_layout"), "One row for the pad: how many keys it has now, and how many the file's has. The file's size, keys and icons take the place of the whole pad, as one change. Where the pad stands is not in the file: it belongs to the screen it was placed on"],
              [EN.z("size_title"), "Not in the file. The screen sizes, their bars, and whether the buttons and the floating keys show belong to one device's screen, as the pad's place does. A file from an earlier version may say whether the two are on; that is read past, and the preview does not list it"],
              ["Icons in the file", "The file carries the SVG files its buttons and floating keys use, each with how it is drawn (the theme's color or its own colors). They come in with them; a file no button and no floating key uses any more after the import is deleted by the app"],
              ["Bar", `${EN.r("btn_cancel")}, then ${st("btn_apply")}, filled. Apply applies every change and returns to Import and export with a band. Cancel and Back change nothing`],
              ["Nothing changes", `A Replace: ${st("transfer_same_title")}, ${st("transfer_same_body")} ${st("btn_apply")} stays, not available`],
            ]} />
          <Prose k="transferNote" />
        </Spec>
      </div>
    </Section>
  );
}

