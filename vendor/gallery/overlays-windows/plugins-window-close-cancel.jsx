import React from "react";
import { Spec, Stage, Meta, Note, Views, View } from "../parts/specimen.jsx";
import { PluginsWindow as Kit_PluginsWindow, AddPluginBar, SAMPLE_MANIFEST } from "../../ui_kits/terminal/overlays/plugins_window.jsx";

// When the plugins window shows its Add plugin tab's Cancel. Every frame is the kit's own window or bar. A frame is a picture, so what it holds is inert; the live stage takes the pointer and the keys.

const noop = () => {};
const cap = { color: "var(--tasty-text-muted)" };
const col = { display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", minWidth: 0, maxWidth: "100%" };
const TRUSTED = { ...SAMPLE_MANIFEST, trust: "trusted" };

// The kit window in a box of its own default size.
function Win({ live, ...props }) {
  return (
    <div style={{ overflow: "hidden", flex: "none", width: "max-content" }}>
      <div {...(live ? { "data-plugins-add-live": "" } : { inert: "" })}
        style={{ position: "relative", width: "var(--tasty-plugins-window-width)", height: "var(--tasty-plugins-window-height)", pointerEvents: live ? undefined : "none" }}>
        <Kit_PluginsWindow onClose={noop} onFlash={noop} onConfigure={noop} {...props} />
      </div>
    </div>
  );
}
function Frame({ name, label, caption, children }) {
  return (
    <View name={name} wide label={label}>
      <div style={col}><span className="g-cap" style={cap}>{caption}</span>{children}</div>
    </View>
  );
}
const BARS = [
  ["nothing to cancel", {}],
  ["a path, not verified yet", { canCancel: true }],
  ["verified", { canCancel: true, manifest: TRUSTED }],
  ["verified, already installed", { canCancel: true, manifest: { ...TRUSTED, blocked: "installed" } }],
  ["adding", { canCancel: true, manifest: TRUSTED, busy: true }],
  ["busy with nothing to cancel", { busy: true }],
];

function AddCancelSpec() {
  return (
    <Spec id="plugins-add-cancel" title="Add plugin — Cancel only when there is something to cancel"
      when={<><b>Cancel</b> clears the Add plugin tab, so it shows only while there is something to clear: a path in the field, a verified manifest, a manifest read error, or a reinstall started from Attention. A tab just opened, or one whose plugin was just added, has none. With no button the <b>bar keeps its place, height and top rule</b>, so the first character typed moves nothing. Cancel stays in the tab, empties it and puts key focus in the path field. While an add runs the bar always shows its progress beside a disabled Cancel.</>}>
      <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)" }}>
        <div style={col}><span className="g-cap" style={cap}>live · type a path, then Cancel</span><Win live initialTab="add" /></div>
      </Stage>
      <Views>
        <Frame name="plugins-add-untouched" label="Add plugin — just opened: no Cancel, the bar stays empty" caption="plugins · add · nothing to cancel">
          <Win initialTab="add" />
        </Frame>
        <Frame name="plugins-add-path" label="Add plugin — a path in the field: Cancel alone" caption="plugins · add · a path, not verified yet">
          <Win initialTab="add" initialAdd={{ path: "~/dev/tasty-logwatch" }} />
        </Frame>
        <Frame name="plugins-add-bars" label="Add plugin — the action bar in each state, all the same height" caption="plugins · add · action bar">
          <div inert="" style={{ width: "var(--tasty-size-560)", maxWidth: "100%", display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)" }}>
            {BARS.map(([label, props]) => (
              <div key={label} style={col}>
                <span style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{label}</span>
                <div style={{ background: "var(--tasty-bg-panel)" }}><AddPluginBar {...props} /></div>
              </div>
            ))}
          </div>
        </Frame>
      </Views>
      <Meta
        specs={[
          ["Cancel shows", "any one of: the path field has a character, a space included · a verified manifest · a read or validation error · a reinstall in progress, even with an empty path · or an add is running"],
          ["Cancel hidden", "none of them: the tab just opened, after Cancel, after a plugin was added"],
          ["empty bar", <>kept · top rule 1px · inner height <span className="tok">--tasty-control-height</span> 28 + <span className="tok">--tasty-space-md</span> 12 × 2 · no placeholder text</>],
          ["Cancel does", "stays in Add plugin · clears path, manifest, error and reinstall · key focus to the path field, from a press, Enter, Space or Esc alike"],
          ["busy", "disabled Cancel + progress, whatever the fields hold · Esc does nothing"],
          ["unchanged", "an unverified verdict gives Cancel the initial focus · Esc in the bar cancels · Add plugin's place, variants and blocked reason"],
          ["copy", "no new text · button.cancel"],
        ]}
        tokens={[{ tok: "--tasty-plugins-inset", use: "bar side padding 14" }, { tok: "--tasty-control-height", use: "bar inner height" }, { tok: "--tasty-separator", use: "top rule", color: "var(--tasty-separator)" }]} />
      <Note>The kit has no read error and no reinstall, so those two conditions are described here and not drawn. The read error box is in Add plugin — dashed empty hint · manifest read error.</Note>
    </Spec>
  );
}

export { AddCancelSpec };
