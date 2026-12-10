import React from "react";
import { Toast } from "../../components/index.js";
import { CapturePopup, CaptureViewer } from "../../ui_kits/terminal/overlays/capture_queue.jsx";
import { CAPTURE_QUEUE_COPY, cq } from "../../ui_kits/terminal/overlays/capture_queue_copy.js";
import { SettingsWindow as Kit_SettingsWindow } from "../../ui_kits/terminal/overlays/settings_window.jsx";
import { Section, Spec, Stage, Meta, Note, Do, Dont, Views, View } from "../parts/specimen.jsx";

// Tasty Gallery — Overlays · Windows › Sequential capture and the screenshot queue (2026-12-10). Every popup frame is
// the live kit part ui_kits/terminal/overlays/capture_queue.jsx, copy in capture_queue_copy.js — no second copy.
// The frames are static: what the demo would hide (a drag, a hidden popup, an open tooltip, the viewer, an empty or
// switched-off row) is drawn as its own frame.

const THEMES = [["Mocha", "mocha"], ["Latte", "latte"]];
const LANGS = ["en", "ko", "ja", "zh-Hans"];
const lbl = { fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-micro)", color: "var(--tasty-text-muted)" };
const noop = () => {};

const S = (id, pic, state = "queued", w = 1280, h = 720) => ({ id, pic, state, w, h });
const QUEUE = [S(1, "a"), S(2, "b", "queued", 900, 900), S(3, "c"), S(4, "d", "queued", 1600, 600), S(5, "e")];
const SHORT = [S(1, "a"), S(2, "b", "queued", 900, 900), S(3, "c")];

function Framed({ theme, label, children, w }) {
  return (
    <div data-theme={theme || undefined} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", minWidth: 0, maxWidth: "100%", width: w, background: "var(--tasty-bg-app)" }}>
      <span className="g-cap" style={lbl}>{label}</span>
      {children}
    </div>
  );
}
const stage = (children, eager) => <Stage variant="solo" eager={eager} style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start" }}>{children}</Stage>;

// A desktop while sequential capture runs. The picture is the user's screen (a Tasty window over a desktop), so its
// colors are nobody's token and it is exempt as a capture picture. active: the whole screen under the capture dim with
// the popup over it, not dimmed. dragging: the popup is gone, the dim is outside the selection, the two-stroke edge.
const SCREEN_W = 600, SCREEN_H = 340;
function Desktop() {
  return (
    <span data-audit-exempt="capture-picture" data-theme="mocha" aria-hidden="true" style={{ position: "absolute", inset: 0, background: "var(--tasty-bg-sidebar)" }}>
      <span style={{ position: "absolute", left: "4%", top: "6%", width: "92%", height: "88%", background: "var(--tasty-surface-terminal-focused-bg)", boxShadow: "0 0 0 1px var(--tasty-border-frame)" }}>
        <span style={{ position: "absolute", left: 0, right: 0, top: 0, height: "8%", background: "var(--tasty-bg-app)" }} />
        <span style={{ position: "absolute", left: 0, top: "8%", bottom: 0, width: "18%", background: "var(--tasty-bg-sidebar)" }} />
        {[52, 38, 60, 28, 46, 34].map((w, i) => <span key={i} style={{ position: "absolute", left: "22%", top: `${16 + i * 9}%`, width: `${w}%`, height: "4%", background: i % 3 === 0 ? "var(--tasty-accent-success)" : "var(--tasty-text-muted)" }} />)}
      </span>
    </span>
  );
}
const dim = { position: "absolute", background: "var(--tasty-capture-dim-bg)" };
function CaptureScreen({ mode = "active", lang = "en", popupAt = { right: 32, bottom: 28 } }) {
  const r = { x: 150, y: 70, w: 230, h: 130 };
  return (
    <div style={{ position: "relative", width: SCREEN_W, height: SCREEN_H, maxWidth: "100%", overflow: "hidden", border: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
      <Desktop />
      {mode === "active" && <span style={{ ...dim, inset: 0 }} />}
      {mode === "dragging" && <>
        <span style={{ ...dim, left: 0, right: 0, top: 0, height: r.y }} />
        <span style={{ ...dim, left: 0, right: 0, top: r.y + r.h, bottom: 0 }} />
        <span style={{ ...dim, left: 0, width: r.x, top: r.y, height: r.h }} />
        <span style={{ ...dim, left: r.x + r.w, right: 0, top: r.y, height: r.h }} />
        <span style={{ position: "absolute", left: r.x, top: r.y, width: r.w, height: r.h, boxShadow: "0 0 0 var(--tasty-capture-edge-width) var(--tasty-capture-edge-dark), 0 0 0 calc(var(--tasty-capture-edge-width) * 2) var(--tasty-capture-edge-light)" }} />
      </>}
      {mode === "active" && <div style={{ position: "absolute", ...popupAt, width: 320 }}><CapturePopup queue={SHORT} lang={lang} /></div>}
    </div>
  );
}

// The viewer as the window shows it: the window's content under the scrim, the viewer centred above it. The host
// gives the viewer the window's height less space-lg above and below as its maxHeight.
const VIEW_W = 520, VIEW_H = 360;
function ViewerOver({ row = "queue", shot = QUEUE[1], pos = 2, total = 5, lang = "en" }) {
  return (
    <div style={{ position: "relative", width: VIEW_W, maxWidth: "100%", height: VIEW_H, display: "flex", alignItems: "center", justifyContent: "center", background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
      <span style={{ position: "absolute", inset: 0, background: "var(--tasty-scrim-bg)" }} />
      <div style={{ position: "relative", minWidth: 0, maxWidth: "100%" }}><CaptureViewer shot={shot} row={row} pos={pos} total={total} lang={lang} width="var(--tasty-capq-viewer-width)" maxHeight={`calc(${VIEW_H}px - 2 * var(--tasty-space-lg))`} /></div>
    </div>
  );
}

const ToastCol = ({ children }) => <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", alignItems: "flex-start" }}>{children}</div>;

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

const CAPTURE_TOASTS = (lang) => [
  <Toast key="add" variant="success">{cq("toast.screenshot_queue_added", lang, 3)}</Toast>,
  <Toast key="perm" variant="danger">{cq("toast.screen_recording_permission_required", lang)}</Toast>,
  <Toast key="fail" variant="danger">{cq("toast.screenshot_queue_start_failed", lang, "grim: not found")}</Toast>,
  <Toast key="unsup" variant="danger">{cq("toast.screenshot_queue_start_unsupported", lang)}</Toast>,
];
export function CaptureQueueSection() {
  return (
    <Section id="capturequeue" title="Sequential capture and the screenshot queue">
      <Spec id="capture-queue-capture-popup" title="Sequential capture popup"
        when={<>The command <b>{cq("settings.keybindings.screenshot_queue_start_label").replace(/:$/, "")}</b> (a keybinding command with no default key, so also a palette command, and the button at the foot of the screenshot queue popup) opens this popup in the window that asked, Window scope. It covers nothing outside its frame: a drag that starts anywhere outside it, on Tasty or on the desktop, selects an area. While the mode runs the screen takes the capture dim, as the capture region select's picture does; the popup is not dimmed. The popup is moved by its title bar. From the moment a drag starts outside it the popup is hidden, so the area never holds it. When that drag ends and the mode goes on, the popup comes back where it was, also when the drag gave no valid area (a rectangle too small, a failed capture); such a drag adds nothing to the queue and counts nothing. Each screenshot goes to the right end of the one row of tiles in paste order, the row scrolls to show it, and the success toast counts the whole queue. Inside the popup a click selects a tile, a drag reorders the row (the row does not scroll for a reorder), the wheel scrolls it sideways, a double-click opens the viewer and Delete deletes the selected screenshot. <b>{cq("screenshot_queue.end_capture")}</b>, the title bar × and <b>Esc</b> end the mode (Esc also while the popup is hidden and while the viewer is open); the queued screenshots stay for the screenshot queue popup and the paste keys. The system clipboard is never touched.</>}>
        {stage(THEMES.map(([l, t]) => (
          <Framed key={l} theme={t} label={l + " · five queued, the newest shown, the second selected"}>
            <CapturePopup queue={QUEUE} selectedId={2} />
          </Framed>
        )), true)}
        <Views>
          <View name="capq-capture-empty" label="Just started · nothing captured yet">
            {stage(THEMES.map(([l, t]) => <Framed key={l} theme={t} label={l}><CapturePopup queue={[]} /></Framed>))}
          </View>
          <View name="capq-capture-screen-active" label="The screen while the mode runs · the popup over the capture dim" wide>
            {stage(<Framed label="Mocha · the desktop is the picture (exempt); the popup is the only ink"><CaptureScreen mode="active" /></Framed>)}
          </View>
          <View name="capq-capture-screen-dragging" label="Dragging an area outside the popup · the popup is hidden" wide>
            {stage(<Framed label="Mocha · dim outside the area, two-stroke edge, no popup, no text on the picture"><CaptureScreen mode="dragging" /></Framed>)}
          </View>
          <View name="capq-capture-reorder" label="Reordering · the fourth tile held between the first and the second">
            {stage(THEMES.map(([l, t]) => (
              <Framed key={l} theme={t} label={l + " · empty bed where it was, drop mark in the gap, the tile at the pointer"}>
                <CapturePopup queue={QUEUE} selectedId={4} drag={{ sourceId: 4, drop: 1, at: { left: 92, top: 96 } }} />
              </Framed>
            )))}
          </View>
          <View name="capq-capture-pointer" label="Pointer over a tile · the bed border darkens, no fill">
            {stage(THEMES.map(([l, t]) => <Framed key={l} theme={t} label={l}><CapturePopup queue={SHORT} pointerId={3} /></Framed>))}
          </View>
          <View name="capq-capture-in-flight-unknown" label="Being pasted and result unknown · Spinner, Delete off while it is selected, the warning mark" wide>
            {stage(THEMES.map(([l, t]) => (
              <Framed key={l} theme={t} label={l + " · the last being pasted and selected, the one before it unconfirmed"}><CapturePopup queue={[S(1, "e"), S(2, "c", "unknown"), S(3, "a", "flight")]} selectedId={3} /></Framed>
            )))}
          </View>
          <View name="capq-capture-viewer" label="Double-click · the viewer over the window · 900 × 900 fits the window height">
            {stage(THEMES.map(([l, t]) => <Framed key={l} theme={t} label={l + " · queue 2 of 5, scaled down to the window height"}><ViewerOver /></Framed>))}
          </View>
          <View name="capq-capture-viewer-small" label="A small screenshot · drawn one to one, never enlarged">
            {stage(THEMES.map(([l, t]) => <Framed key={l} theme={t} label={l + " · queue 5 of 5, 200 × 120 at its own size"}><ViewerOver shot={S(5, "e", "queued", 200, 120)} pos={5} total={5} /></Framed>))}
          </View>
          <View name="capq-capture-toasts" label="Toasts · added, and the three ways the mode does not start">
            {stage(THEMES.map(([l, t]) => <Framed key={l} theme={t} label={l}><ToastCol>{CAPTURE_TOASTS("en")}</ToastCol></Framed>))}
          </View>
          <View name="capq-capture-languages" label="ko · ja · zh-Hans" wide>
            {stage(LANGS.slice(1).map((lang, i) => <Framed key={lang} theme={i % 2 ? "latte" : undefined} label={lang}><CapturePopup queue={SHORT} lang={lang} /></Framed>))}
            {stage(LANGS.slice(1).map((lang, i) => <Framed key={lang} theme={i % 2 ? "latte" : undefined} label={lang + " · toasts"}><ToastCol>{CAPTURE_TOASTS(lang)}</ToastCol></Framed>))}
          </View>
        </Views>
        <Meta
          specs={[["scope", "Window · the window that asked · not covering · moved by the title bar (whole bar but its button)"], ["width", "capq-popup-width 440 · body capq-pad 12 · parts capq-gap 8"], ["hint", "body · text-secondary · screenshot_queue.capture_hint"], ["row", "one line · tiles capq-gap apart · scrolls sideways · a new screenshot scrolls to the right end, a reorder does not"], ["tile", "picture letterboxed on a crust bed capq-thumb-width × capq-thumb-height, 1px border-default (border-frame under the pointer) · caption capq-tile-caption-height: order number mono caption text-muted, status glyph at the right (Spinner while being pasted, alertTriangle while the result is unknown, as in the queue popup)"], ["selected", "surface-active under the tile · caption text-on-active · no hover fill on any tile"], ["footer", "screenshot_queue.queue_count (caption text-muted) · Delete (ghost sm, off with no selection or a selected screenshot being pasted) · Esc keycap · End capture (secondary sm)"], ["end", "End capture · title bar × · Esc (also while hidden and while the viewer is open) · the queue stays"], ["hidden", "from the start of a drag outside the popup until that drag ends, then back where it was while the mode goes on · also after a drag that gave no valid area (too small, failed), which adds and counts nothing"], ["screen", "capture-dim-bg over the whole screen; while dragging only outside the area, with capture-edge-dark inside capture-edge-light, capture-edge-width each · no text on the picture"], ["drag", "the tile's place: empty bed · the tile at the pointer: picture only, border-frame, shadow-popover · the drop mark: accent-primary, capq-drop-mark-width, centred in the gap"], ["viewer", "Window scope over the scrim · shadow-modal · capq-viewer-width, or the window's width when less, and no taller than the window less space-lg above and below · title screenshot_queue.viewer_title_queue / _history · the picture on the crust bed with capture-stage-inset, 1px border-frame, as wide as the least of the bed, its own pixel width (never above 1:1) and the width that keeps the viewer inside that height · size in mono at the foot · a copy, no edit tools · × (titlebar.close) goes back"], ["toast", "toast.screenshot_queue_added (success) after each screenshot, the count is the whole queue · start: screen recording permission (the app's key), start_failed with the reason, start_unsupported · all in the window that asked; the popup does not open"]]}
          tokens={[{ tok: "--tasty-bg-panel", use: "popup frame (base)", color: "var(--tasty-bg-panel)" }, { tok: "--tasty-bg-app", use: "tile bed (crust)", color: "var(--tasty-bg-app)" }, { tok: "--tasty-surface-active", use: "selected tile", color: "var(--tasty-surface-active)" }, { tok: "--tasty-accent-primary", use: "drop mark", color: "var(--tasty-accent-primary)" }, { tok: "--tasty-capture-dim-bg", use: "screen dim", color: "var(--tasty-capture-dim-bg)" }]} />
        <Note>New tokens are sizes only: capq-popup-width, capq-pad, capq-gap, capq-thumb-width, capq-thumb-height, capq-tile-pad, capq-tile-caption-height, capq-drop-mark-width and capq-viewer-width. Every color is an existing role.</Note>
        <Do>Keep the picture free of text: the order number and the status glyph sit under it, on the tile.</Do>
        <Dont>Do not dim the popup with the screen, and do not show it while an area is being dragged.</Dont>
        <CopyTable keys={["screenshot_queue.capture_title", "screenshot_queue.capture_hint", "screenshot_queue.capture_empty", "screenshot_queue.queue_count", "screenshot_queue.end_capture", "screenshot_queue.delete", "screenshot_queue.viewer_title_queue", "screenshot_queue.viewer_title_history", "toast.screenshot_queue_added", "toast.screenshot_queue_start_failed", "toast.screenshot_queue_start_unsupported"]} />
      </Spec>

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
