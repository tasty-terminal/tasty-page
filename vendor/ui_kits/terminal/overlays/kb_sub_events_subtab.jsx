import React from "react";
import { Select } from "../../../components/forms/Select.jsx";
import { KeyRecorder } from "../../../components/forms/KeyRecorder.jsx";
import { useDraft } from "./settings_draft.jsx";
import { bindingKeycap } from "./shared.jsx";
import { KbpRecordSlots } from "./kb_plugins_subtab.jsx";
import { subEventCopy, keyRecorderLabels } from "./sub_event_copy.js";

// Settings › Keybindings › Sub events (2026-12-10). Ten fixed slots. Pressed while a main window holds the focus, a
// slot's shortcut runs its action in every display window attached to that main window, never in the main window.
// Pressed in any other window, or in a main window with nothing attached, it does nothing, with no notice.
// A slot whose action is Send a key and whose key to send is empty counts as an unset shortcut, even with a shortcut
// recorded: pressing it does nothing, and Save is not blocked. A new slot starts as Send a key with no key to send and
// no shortcut (SUB_EVENTS_NEW). Switching the action and back within one settings draft keeps the key to send.
// Sub event slots are bindings: Import / Export carries them (one row per slot: shortcut, action, key to send), and
// applying a keybinding preset sets their shortcuts as it sets every binding (the preset's value, empty by default).
//
// Layout, one row per slot, as the Plugins subtab's command rows (the same tokens, --tasty-kb-plugin-*):
//   [title column kb-plugin-title-width "Sub event n:"] gap 16 [ control line, min-h 32, every control 28:
//     shortcut record slots (kb_record_slot, as Plugins Custom: one per key, then +, or one None slot)
//     · gap 8 · action Select (kb-plugin-mode-width 160): Send a key | Next tab | Previous tab
//     · gap 8 · the key to send (KeyRecorder, height 28), only while the action is Send a key ]
// The line wraps as one flow, the next line starting at the shortcut slots' x. The key field is left out, not drawn
// off, for Next tab and Previous tab: they send nothing, so there is nothing to show. One intro line sits above the
// rows (subEventCopy intro, the settings caption style).
// One record at a time: while a shortcut slot or a key field records, every other record slot and key field is
// disabled (the record slot's enabled=false). Edits go to the window's draft (useDraft): they survive a subtab change,
// Save keeps them, Cancel and closing drop them.
// Keys: a shortcut slot records as the other shortcut slots do. The key field takes any one key, Escape, Tab and Enter
// included; none of them closes the window, moves focus or presses a button while it records.
// The subtab owns the record state and passes it to the KeyRecorder (recording true or false), so the first key or
// Cancel ends the record at once. In this kit the shortcut slots draw their states only and do not record live, as
// the other Keybindings rows here (KeyRow, the Plugins record slots) draw theirs.

const ACTIONS = (lang) => [
  { value: "send_key", label: subEventCopy("settings.keybindings.sub_event.action_send_key", lang) },
  { value: "next_tab", label: subEventCopy("settings.keybindings.sub_event.action_next_tab", lang) },
  { value: "prev_tab", label: subEventCopy("settings.keybindings.sub_event.action_prev_tab", lang) },
];

// A slot that was never set: Send a key, nothing to send, no shortcut.
const NEW_SLOT = { keys: "", action: "send_key", send: "" };
const SUB_EVENTS_NEW = Array.from({ length: 10 }, () => ({ ...NEW_SLOT }));

// The kit's sample: a user who has set every slot. slot: { keys, action, send }.
const SUB_EVENTS_SAMPLE = [
  { keys: "ctrl+alt+1", action: "send_key", send: "escape" },
  { keys: "ctrl+alt+right", action: "next_tab" },
  { keys: "ctrl+alt+left", action: "prev_tab" },
  { keys: "ctrl+alt+2", action: "send_key", send: "enter" },
  { keys: "ctrl+alt+3", action: "send_key", send: "q" },
  { keys: "ctrl+alt+4", action: "send_key", send: "ctrl+c" },
  { keys: "ctrl+alt+5", action: "send_key", send: "f5" },
  { keys: "ctrl+alt+6", action: "send_key", send: "tab" },
  { keys: "ctrl+alt+7", action: "send_key", send: "space" },
  { keys: "ctrl+alt+8", action: "send_key", send: "up" },
];

const S = {
  row: { display: "flex", alignItems: "flex-start", gap: "var(--tasty-kb-plugin-title-gap)", padding: "var(--tasty-kb-plugin-row-padding-y) 0" },
  title: { width: "var(--tasty-kb-plugin-title-width)", flex: "none", minHeight: "var(--tasty-kb-plugin-row-min-height)", display: "flex", alignItems: "center",
    fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-secondary)" },
  line: { flex: 1, minWidth: 0, display: "flex", alignItems: "center", flexWrap: "wrap", columnGap: "var(--tasty-kb-plugin-control-gap)", rowGap: "var(--tasty-space-xs)",
    minHeight: "var(--tasty-kb-plugin-row-min-height)" },
  // a saved key that does not parse: the Plugins subtab's error caption, as the line's last item
  error: { flexBasis: "100%", fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-kb-plugin-error-fg)" },
  intro: { margin: "0 0 var(--tasty-space-sm)", fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-muted)" },
};

// recording: "n:keys" or "n:send" — the record that waits (gallery frames freeze one); the others draw disabled.
function KbSubEventsSubtab({ os, lang = "en", slots: seed = SUB_EVENTS_SAMPLE, recording: frozen = null, invalid = null }) {
  const [slots, setSlots] = useDraft("keybindings.sub_events", seed);
  const [live, setLive] = React.useState(null);
  const recording = frozen ?? live;
  const set = (i, patch) => setSlots(slots.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const labels = keyRecorderLabels(lang);
  return (
    <div>
      <p style={S.intro}>{subEventCopy("settings.keybindings.sub_event.intro", lang)}</p>
      {slots.map((s, i) => {
        const id = (part) => `${i}:${part}`;
        const busy = (part) => recording != null && recording !== id(part);
        return (
          <div key={i} style={S.row} data-sub-event={i + 1}>
            <div style={S.title}>{subEventCopy("settings.keybindings.sub_event.slot_label", lang, i + 1)}</div>
            <div style={S.line}>
              <KbpRecordSlots keys={s.keys} recording={recording === id("keys")} os={os} disabled={busy("keys")}
                labels={{ none: subEventCopy("settings.keybindings.hint_none", lang), recording: subEventCopy("settings.keybindings.hint_press_key", lang) }} />
              <Select options={ACTIONS(lang)} value={s.action} onChange={(e) => set(i, { action: e.target.value })} style={{ width: "var(--tasty-kb-plugin-mode-width)" }} />
              {s.action === "send_key" &&
                <KeyRecorder value={s.send || ""} invalid={invalid === i} height="var(--tasty-kb-plugin-record-height)" recording={recording === id("send")}
                  disabled={busy("send")} os={os} format={(v) => bindingKeycap(v, os)} labels={labels}
                  onChange={(v) => set(i, { send: v })} onRecordingChange={(on) => setLive(on ? id("send") : null)} />}
              {s.action === "send_key" && invalid === i &&
                <span style={S.error}>{subEventCopy("settings.keybindings.plugins.unrecognized_key", lang)} <span style={{ fontFamily: "var(--tasty-font-mono)" }}>{s.send}</span></span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export { KbSubEventsSubtab, SUB_EVENTS_SAMPLE, SUB_EVENTS_NEW };
