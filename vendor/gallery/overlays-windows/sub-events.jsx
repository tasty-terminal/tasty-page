import React from "react";
import { Spec, Stage, Meta, Note, Dont, Views, View } from "../parts/specimen.jsx";
import { KbSubEventsSubtab, SUB_EVENTS_SAMPLE, SUB_EVENTS_NEW } from "../../ui_kits/terminal/overlays/kb_sub_events_subtab.jsx";
import { SettingsWindow as Kit_SettingsWindow } from "../../ui_kits/terminal/overlays/settings_window.jsx";

// Tasty Gallery — Overlays & windows › Settings › Keybindings › Sub events (2026-12-10).
// The kit subtab is rendered in each state; a recording state is frozen with the kit's `recording` prop so it shows
// without clicking. Mounted by overlays-windows/index.jsx after the Plugins record slots spec.

const noop = () => {};
const FOUR = SUB_EVENTS_SAMPLE.slice(0, 4);
const BAD = FOUR.map((s, i) => (i === 3 ? { ...s, send: "ctrl+nokey" } : s));
// Unset slots: slot 2 has a shortcut but no key to send, slot 3 has neither, slot 4 is new.
const UNSET = [FOUR[0], { keys: "ctrl+alt+2", action: "send_key", send: "" }, { keys: "", action: "next_tab" }, SUB_EVENTS_NEW[0]];

function Panel({ theme, w = 720, children }) {
  return (
    <div {...(theme ? { "data-theme": theme } : {})} style={{ width: w, padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-panel)",
      border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)" }}>
      {children}
    </div>
  );
}

function SubEventsSpec() {
  return (
    <Spec id="keybindings-sub-events" title="Keybindings › Sub events — ten slots that act in the attached display windows"
      when={<>A Keybindings L2 section, <b>Sub events</b>, right after <b>Plugins</b> and before the separator (on Windows and Linux before Import / Export, on macOS before Alt key). Ten fixed slots, one row each, drawn like a Plugins command row: the title <b>Sub event n:</b> in the 150 title column, then on one control line the shortcut <b>record slots</b>, an action <b>Select</b> (Send a key · Next tab · Previous tab) and, only for Send a key, the <b>KeyRecorder</b> that holds the key to send. Every control is 28 high. For Next tab and Previous tab the key field is <b>left out</b>, not drawn disabled: those actions send nothing. One intro line sits above the rows and says where the shortcut works. <b>One record at a time</b>: while a shortcut slot or a key field records, every other record slot and key field draws disabled. Pressing a slot's shortcut in a main window runs the action in every display window attached to it; anywhere else it does nothing, with no notice, so the subtab draws no feedback for that. A <b>new slot</b> starts as Send a key with no key to send and no shortcut. A slot set to Send a key with <b>no key to send</b> counts as an unset shortcut even with a shortcut recorded: pressing it does nothing, and Save is not blocked. Switching the action and back within one settings draft keeps the key to send. Sub event slots are bindings, so keybinding <b>Import / Export</b> carries them (one row per slot in the import preview) and applying a keybinding <b>preset</b> sets their shortcuts as it sets every binding.</>}>
      <Stage variant="solo" style={{ padding: 20, background: "var(--tasty-bg-app)", flexDirection: "column", alignItems: "flex-start", gap: "var(--tasty-space-xl)" }}>
        <Views>
          <View name="sub-events-all-slots" label="Every slot set · Windows" wide><Panel><KbSubEventsSubtab os="windows" /></Panel></View>
          <View name="sub-events-new-slots" label="Never set · every slot Send a key, no key to send, no shortcut" wide><Panel><KbSubEventsSubtab os="windows" slots={SUB_EVENTS_NEW} /></Panel></View>
          <View name="sub-events-unset-slots" label="Unset · slot 2 has a shortcut but no key to send (counts as unset) · slot 3 no shortcut · slot 4 new" wide><Panel><KbSubEventsSubtab os="windows" slots={UNSET} /></Panel></View>
          <View name="sub-events-recording-shortcut" label="Recording slot 1's shortcut · the other records disabled" wide><Panel><KbSubEventsSubtab os="windows" slots={FOUR} recording="0:keys" /></Panel></View>
          <View name="sub-events-recording-key" label="Recording slot 4's key to send · Escape, Tab and Enter are taken as keys" wide><Panel><KbSubEventsSubtab os="windows" slots={FOUR} recording="3:send" /></Panel></View>
          <View name="sub-events-invalid-key" label="A saved key to send that does not parse · shown as written, with the caption" wide><Panel><KbSubEventsSubtab os="windows" slots={BAD} invalid={3} /></Panel></View>
          <View name="sub-events-macos" label="macOS keycaps" wide><Panel><KbSubEventsSubtab os="macos" slots={FOUR} /></Panel></View>
          <View name="sub-events-latte" label="Latte · recording slot 4's key" wide><Panel theme="latte"><KbSubEventsSubtab os="windows" slots={FOUR} recording="3:send" /></Panel></View>
          <View name="sub-events-ko" label="Korean" wide><Panel><KbSubEventsSubtab os="windows" lang="ko" slots={FOUR} /></Panel></View>
          <View name="sub-events-in-settings" label="In the settings window · L2 order Plugins → Sub events → separator → Import / Export" wide>
            <div style={{ position: "relative", flex: "none", width: 1140, height: 740 }}>
              <Kit_SettingsWindow os="windows" initialL1="Keybindings" initialL2="Sub events" theme="mocha" onTheme={noop} uiScale={1} onUiScale={noop} onClose={noop} />
            </div>
          </View>
        </Views>
      </Stage>
      <Meta
        specs={[["place", "Keybindings L2 · after Plugins · before the separator"], ["slots", "ten, fixed · no add or remove · new: Send a key, no key to send, no shortcut"],
          ["unset", "no shortcut, or Send a key with no key to send: pressing does nothing · Save not blocked"],
          ["draft", "switching the action and back keeps the key to send"],
          ["import / export", "carried: one preview row per slot (shortcut, then action · key to send) · preset apply sets the shortcuts as every binding"], ["row", "as a Plugins command row · title column kb-plugin-title-width 150 · line min-height 32"], ["line", "record slots · gap 8 · action Select kb-plugin-mode-width 160 · gap 8 · KeyRecorder (Send a key only)"], ["height", "every control kb-plugin-record-height 28"], ["actions", "Send a key · Next tab · Previous tab"], ["key field", "KeyRecorder · any one key, Escape, Tab and Enter included · left out for Next tab and Previous tab"], ["one record", "while one records, the other slots and key fields are disabled"], ["bad saved key", "shown as written, danger border, the Plugins error caption under the line"], ["intro", "one caption line above the rows"], ["no feedback", "pressing the shortcut where it does nothing shows no toast"]]}
        tokens={[{ tok: "--tasty-kb-plugin-title-width", use: "150 title column" }, { tok: "--tasty-kb-plugin-mode-width", use: "action Select 160" }, { tok: "--tasty-kb-plugin-record-height", use: "28 controls" }, { tok: "--tasty-kb-plugin-error-fg", use: "bad key caption", color: "var(--tasty-kb-plugin-error-fg)" }, { tok: "--tasty-state-disabled-fg", use: "a waiting record", color: "var(--tasty-state-disabled-fg)" }]} />
      <Note>i18n: <code>settings.keybindings.subtab.sub_events</code>, <code>settings.keybindings.sub_event.intro</code>, <code>.slot_label</code> (with the slot number), <code>.action_send_key</code>, <code>.action_next_tab</code>, <code>.action_prev_tab</code>; the key field uses the KeyRecorder keys and the bad key reuses <code>settings.keybindings.plugins.unrecognized_key</code>. Import / Export adds <code>settings.keybindings.ie_group_sub_events</code> and changes the value of <code>settings.keybindings.ie_export_desc</code> to name sub events. Values in all four languages are in <code>ui_kits/terminal/overlays/sub_event_copy.js</code>.</Note>
      <Dont>Draw the key field disabled for Next tab or Previous tab, or show a notice when a shortcut is pressed with nothing attached.</Dont>
    </Spec>
  );
}

export { SubEventsSpec };
