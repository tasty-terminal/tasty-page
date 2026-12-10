import React from "react";
import { KeyRecorder } from "../../components/index.js";
import { bindingKeycap } from "../../ui_kits/terminal/overlays/shared.jsx";
import { keyRecorderLabels } from "../../ui_kits/terminal/overlays/sub_event_copy.js";
import { Spec, Stage, Cluster, Meta, Note, Dont, Views, View } from "../parts/specimen.jsx";

// Tasty Gallery — Components › KeyRecorder. The one-key record the Sub events subtab uses for the key it sends.
// Mounted by components/index.jsx in the Form controls section.

const cap = { fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" };
const fmt = (os) => (v) => bindingKeycap(v, os);

// The host OS, as the kit App reads it (ui_kits/terminal/app.jsx MAC and KEY_OS): macOS, Windows or, otherwise, Linux.
// The live recorder records and draws keys for it, so a press on this machine reads as the app would keep it.
const HOST_MAC = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || "");
const HOST_OS = HOST_MAC ? "macos" : typeof navigator !== "undefined" && /Win/.test(navigator.platform || navigator.userAgent || "") ? "windows" : "linux";

function LiveRecorder() {
  const [value, setValue] = React.useState("escape");
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
      <KeyRecorder value={value} onChange={setValue} os={HOST_OS} format={fmt(HOST_OS)} labels={keyRecorderLabels("en")} />
      <span className="g-cap" style={cap}>value as kept: <code>{value || "\"\""}</code></span>
    </div>
  );
}

// One frame per state, on the settings panel ground the recorder sits on.
function StateRow({ os = "windows", lang = "en" }) {
  const labels = keyRecorderLabels(lang);
  const states = [
    ["empty", { value: "" }],
    ["recording", { value: "f5", recording: true }],
    ["set · Escape", { value: "escape" }],
    ["set · Enter", { value: "enter" }],
    ["set · Tab", { value: "tab" }],
    ["set · q", { value: "q" }],
    ["set · ctrl+c", { value: "ctrl+c" }],
    ["invalid · as written", { value: "ctrl+nokey", invalid: true }],
    ["disabled · another record waits", { value: "enter", disabled: true }],
  ];
  return (
    <div style={{ display: "grid", gridTemplateColumns: "auto auto", gap: "var(--tasty-space-sm) var(--tasty-space-lg)", alignItems: "center",
      padding: "var(--tasty-space-md)", background: "var(--tasty-bg-panel)", borderRadius: "var(--tasty-radius)" }}>
      {states.map(([k, p]) => (
        <React.Fragment key={k}>
          <span className="g-cap" style={cap}>{k}</span>
          <KeyRecorder {...p} os={os} format={fmt(os)} labels={labels} />
        </React.Fragment>
      ))}
    </div>
  );
}

export function KeyRecorderSpec() {
  return (
    <Spec id="key-recorder-one-key-any-key" title="KeyRecorder — one key, any key"
      when={<>Records <b>one key</b> as a value a setting sends, where the key itself is the point: the key a Sub event sends to a display window. It takes what the shortcut slots refuse: a key with <b>no modifier</b> (<code>q</code>, <code>Enter</code>, <code>Tab</code>, <code>F5</code>), a key <b>with modifiers</b> (<code>ctrl+c</code>) and <b>Escape</b> itself. A modifier pressed alone is not a key, so the slot keeps waiting. Because every key is a value, clearing and cancelling are <b>not keys</b>: the button after the slot clears a set key, and while recording the same place cancels. Leaving the slot also cancels, and the old value stays. It is the Keybindings record slot widened, not a second look: same size, edge, fill and mono keycap, and a set key is drawn in the window's keycap form for its OS.</>}>
      <Stage style={{ gap: "var(--tasty-space-xl)", alignItems: "flex-start" }}>
        <Cluster label="click the slot, then press any key (Escape, Enter, Tab included)"><LiveRecorder /></Cluster>
      </Stage>
      <Views>
        <View name="key-recorder-states" label="Every state · Windows keycaps · Mocha" wide><StateRow /></View>
        <View name="key-recorder-states-macos" label="Every state · macOS keycaps (ctrl+c as Ctrl+C, the alt token as Cmd)" wide><StateRow os="macos" /></View>
        <View name="key-recorder-states-latte" label="Every state · Latte" wide><div data-theme="latte"><StateRow /></div></View>
        <View name="key-recorder-states-ko" label="Every state · Korean copy" wide><StateRow lang="ko" /></View>
      </Views>
      <Meta
        specs={[
          ["slot", "the record slot: min kb-record-width 140 × kb-record-height 24 (a host line of 28 passes its height, as Plugins does) · 1px kb-record-border, kb-record-border-hover on hover · surface-raised fill · radius 4 · pad 0 space-sm · grows with its text"],
          ["set", "mono caption, text-primary · the window's keycap form (Windows and Linux Ctrl+C, macOS by its keycap rule) · the value keeps the key as written"],
          ["empty", "settings.keybindings.hint_none (None) in kb-record-empty-fg, UI face · no button"],
          ["recording", "settings.keybindings.hint_press_any_key in text-muted-raised, UI face · border-focus edge · the button is Cancel"],
          ["invalid", "a saved value that does not parse, as written · kb-plugin-error-fg edge · the button is Clear · the host draws settings.keybindings.plugins.unrecognized_key under the row"],
          ["disabled", "another record waits: state-disabled fill, edge and ink · no button · no click"],
          ["button", "IconButton sm 24, close glyph, after space-xs · Clear (key_recorder_clear) when set or invalid, Cancel (key_recorder_cancel) while recording · its room is kept in every state, so the slot never moves"],
          ["keys", "while recording every key is the record's: Escape, Tab and Enter do not close the window, move focus or press a button · held-key repeats are ignored · modifier alone keeps waiting · value = modifiers in the order ctrl, alt, option, shift, then the key, joined by +"],
          ["ends", "a key (new value) · Cancel or leaving the slot (old value kept) · Clear sets no key"],
          ["tooltip", "settings.keybindings.key_recorder_tooltip on the slot, not while recording"],
        ]}
        tokens={[
          { tok: "--tasty-kb-record-width", use: "140" },
          { tok: "--tasty-kb-record-height", use: "24" },
          { tok: "--tasty-kb-record-border", use: "rest edge", color: "var(--tasty-kb-record-border)" },
          { tok: "--tasty-kb-record-border-hover", use: "hover edge", color: "var(--tasty-kb-record-border-hover)" },
          { tok: "--tasty-kb-record-empty-fg", use: "None", color: "var(--tasty-kb-record-empty-fg)" },
          { tok: "--tasty-border-focus", use: "recording edge", color: "var(--tasty-border-focus)" },
          { tok: "--tasty-text-muted-raised", use: "prompt", color: "var(--tasty-text-muted-raised)" },
          { tok: "--tasty-kb-plugin-error-fg", use: "invalid edge", color: "var(--tasty-kb-plugin-error-fg)" },
        ]} />
      <Note><b>Why a new component, not a new slot kind.</b> The shortcut slots read Escape as clear and refuse a bare letter, because a bare letter would type into every terminal as a shortcut. A key that is sent is different: <code>q</code> or Escape is exactly what a user wants to send. The look stays the record slot&apos;s, so a key reads the same in both places; only what it takes and how it ends differ.</Note>
      <Dont><b>Don&apos;t</b> give clear or cancel a key here (Escape, Backspace, Delete): each is a key a user may want to send.</Dont>
    </Spec>
  );
}
