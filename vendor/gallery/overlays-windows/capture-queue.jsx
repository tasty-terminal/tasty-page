import React from "react";
import { CAPTURE_QUEUE_COPY, cq } from "../../ui_kits/terminal/overlays/capture_queue_copy.js";
import { SettingsWindow as Kit_SettingsWindow } from "../../ui_kits/terminal/overlays/settings_window.jsx";
import { Section, Spec, Meta, Views, View } from "../parts/specimen.jsx";

// Tasty Gallery — Overlays · Windows › Sequential capture and the screenshot queue (2026-12-10). Every popup frame is
// the live kit part ui_kits/terminal/overlays/capture_queue.jsx, copy in capture_queue_copy.js — no second copy.
// The frames are static: what the demo would hide (a drag, a hidden popup, an open tooltip, the viewer, an empty or
// switched-off row) is drawn as its own frame.

const LANGS = ["en", "ko", "ja", "zh-Hans"];
const noop = () => {};

function CopyTable({ keys }) {
  const td = { padding: "var(--tasty-space-xs) var(--tasty-space-sm)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)",
    textAlign: "left", verticalAlign: "top", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-secondary)" };
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ borderCollapse: "collapse", minWidth: "100%" }}>
        <thead><tr>{["key", ...LANGS].map((h) => <th key={h} style={{ ...td, color: "var(--tasty-text-muted)", fontWeight: "var(--tasty-font-weight-semibold)" }}>{h}</th>)}</tr></thead>
        <tbody>{keys.map((k) => (
          <tr key={k}>{[k, ...LANGS.map((l) => CAPTURE_QUEUE_COPY[k][l])].map((c, i) => <td key={i} lang={i ? LANGS[i - 1] : undefined} style={{ ...td, fontFamily: i ? "var(--tasty-font-ui)" : "var(--tasty-font-mono)" }}>{c}</td>)}</tr>
        ))}</tbody>
      </table>
    </div>
  );
}
const keysOf = (pre) => Object.keys(CAPTURE_QUEUE_COPY).filter((k) => pre.some((p) => k.startsWith(p)));

export function CaptureQueueSection() {
  return (
    <Section id="capturequeue" title="Sequential capture and the screenshot queue">
      <Spec id="capture-queue-keybindings" title="Settings · Keybindings › Clipboard · the three commands"
        when={<>Three commands join Settings › Keybindings › Clipboard right after Screenshot to clipboard, each with <b>no default key</b>: start sequential capture, paste the next queued screenshot and paste all queued screenshots. As every keybinding command they are palette commands too. They are apart from Paste, which keeps pasting the system clipboard.</>}>
        <Views>
          <View name="capq-keybindings-clipboard" label="Settings › Keybindings › Clipboard" wide>
            <div style={{ position: "relative", flex: "none", width: 1140, height: 740 }}>
              <Kit_SettingsWindow os="windows" initialL1="Keybindings" initialL2="Clipboard" theme="mocha" onTheme={noop} uiScale={1} onUiScale={noop} onClose={noop} />
            </div>
          </View>
        </Views>
        <Meta specs={[["rows", "settings.keybindings.screenshot_queue_start_label · screenshot_queue_paste_one_label · screenshot_queue_paste_all_label"], ["place", "Keybindings › Clipboard, after Screenshot to clipboard"], ["default key", "none for all three"], ["palette", "the label without its colon"]]} />
        <CopyTable keys={keysOf(["settings.keybindings."])} />
      </Spec>
    </Section>
  );
}
