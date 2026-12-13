import React from "react";
import { Input, Toast } from "../../components/index.js";
import { CapturePopup, QueuePopup, CaptureViewer, CaptureTile } from "../../ui_kits/terminal/overlays/capture_queue.jsx";
import { CAPTURE_QUEUE_COPY, cq } from "../../ui_kits/terminal/overlays/capture_queue_copy.js";
import { SettingsWindow as Kit_SettingsWindow } from "../../ui_kits/terminal/overlays/settings_window.jsx";
import { ToolsMenuFrame, TransferErrorFrame } from "../parts/overlay-frames.jsx";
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
const HISTORY = [S(11, "d"), S(12, "e"), S(13, "b", "queued", 900, 900), S(14, "a")];
const FLIGHT = [S(1, "a", "flight"), S(2, "b", "queued", 900, 900), S(3, "c")];
const UNKNOWN_Q = [S(1, "c", "unknown"), S(2, "a")];
const UNKNOWN_H = [S(11, "d"), S(12, "e", "unknown")];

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

// A work area with a focused terminal and the queue popup over its lower left: nothing outside the popup is covered.
function OverTerminal({ lang = "en" }) {
  const lines = ["$ git status", "On branch work/capture", "nothing to commit, working tree clean", "$ claude", "> Paste the screenshots in order"];
  return (
    <div style={{ position: "relative", width: 620, maxWidth: "100%", height: 400, overflow: "hidden", background: "var(--tasty-surface-terminal-focused-bg)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
      <div data-terminal-content="" style={{ padding: "var(--tasty-space-sm) var(--tasty-space-md)", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-surface-terminal-focused-fg)" }}>
        {lines.map((l) => <div key={l}>{l}</div>)}
      </div>
      <div style={{ position: "absolute", left: "var(--tasty-space-md)", bottom: "var(--tasty-space-md)" }}><QueuePopup queue={SHORT} history={HISTORY} lang={lang} /></div>
    </div>
  );
}

// One tile on the popup's ground with its status tooltip open. The popup clips what leaves its frame, so the open
// tooltip is drawn here, on a tile of its own, beside the popup frame that shows the same state.
function TileTip({ shot, n = null, selected = false, lang = "en" }) {
  return (
    <div style={{ display: "flex", justifyContent: "center", padding: "var(--tasty-size-220) var(--tasty-space-lg) var(--tasty-space-lg)", background: "var(--tasty-bg-panel)",
      border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", width: "var(--tasty-size-320)", boxSizing: "border-box" }}>
      <CaptureTile shot={shot} n={n} selected={selected} tip lang={lang} />
    </div>
  );
}

const ToastCol = ({ children }) => <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", alignItems: "flex-start" }}>{children}</div>;

// The history size row as the settings page draws it (Settings › General): the settings number field, whole numbers,
// 0 to 100. line: the range line before commit.
function HistoryRow({ text = "10", lang = "en", over = false, focused = false }) {
  const label = cq("settings.general.screenshot_history_label", lang);
  return (
    <div lang={lang} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-settings-row-caption-gap)", minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-settings-label-gap)", minWidth: 0 }}>
        <span style={{ flex: "none", width: "var(--tasty-settings-label-width)", minHeight: "var(--tasty-settings-row-min-height)", display: "flex", alignItems: "center", fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-secondary)", overflowWrap: "anywhere" }}>{label}</span>
        <span style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "var(--tasty-space-xs)", minWidth: 0 }}>
          <span style={{ display: "flex", alignItems: "center", minHeight: "var(--tasty-settings-row-min-height)" }}>
            <span style={{ display: "inline-flex", width: "max(var(--tasty-number-field-min-width), calc(" + (text.length + 1) + "ch + 2 * var(--tasty-input-padding-x) + 2 * var(--tasty-border-width)))" }}>
              <Input block mono value={text} onChange={noop} invalid={over} aria-invalid={over || undefined} focused={focused} inputMode="numeric" aria-label={label} inputStyle={{ textAlign: "right" }} />
            </span>
          </span>
          {over && <span role="status" style={{ fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-number-field-note-fg)", maxWidth: "var(--tasty-measure-md)", overflowWrap: "anywhere" }}>{cq("settings.number.range_between", lang, 0, 100, 100)}</span>}
        </span>
      </div>
      <p style={{ margin: 0, fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-muted)", maxWidth: "var(--tasty-measure-md)", textWrap: "pretty" }}>{cq("settings.general.screenshot_history_desc", lang)}</p>
    </div>
  );
}
function SettingsCol({ theme, label, children, w = "var(--tasty-size-560)" }) {
  return (
    <Framed theme={theme} label={label}>
      <div style={{ width: w, maxWidth: "100%", boxSizing: "border-box", padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)" }}>{children}</div>
    </Framed>
  );
}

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
const PASTE_TOASTS = (lang) => [
  <Toast key="empty" variant="info">{cq("toast.screenshot_queue_empty", lang)}</Toast>,
  <Toast key="busy" variant="info">{cq("toast.screenshot_queue_busy", lang)}</Toast>,
  <Toast key="fail" variant="danger">{cq("toast.screenshot_queue_paste_failed", lang, "No space left on device (os error 28)")}</Toast>,
  <Toast key="unsup" variant="info">{cq("toast.screenshot_queue_unsupported", lang)}</Toast>,
  <Toast key="unknown" variant="warning">{cq("toast.screenshot_queue_stopped_unknown", lang)}</Toast>,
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

      <Spec id="capture-queue-popup" title="Screenshot queue popup"
        when={<>The Tools menu gains the built-in row <b>{cq("screenshot_queue.menu_item")}</b>, last of the built-ins. It opens this popup in that window, Window scope, above the Tools button as the menu opened; it is moved by its title bar. It covers nothing: the user clicks a terminal and pastes with the popup open, and it stays open until its × or Esc. The <b>queue</b> row is on top in paste order (numbered), the <b>history</b> row under it, oldest at the left; each is one line that scrolls sideways on its own. A paste moves the screenshot from the queue to the right end of the history. Dragging a history tile into the queue puts it back at the mark, to paste again; dragging a queue tile to the history moves it there; a drop outside the rows changes nothing. The history is kept in memory only, so it is gone when Tasty quits. A screenshot deleted from the history, or pushed out past the number the setting gives (oldest first), has its image file deleted; one dragged back to the queue keeps its file. Every window shows the same queue and history, since there is one of each for the app, and both end when Tasty quits. The button at the foot starts sequential capture.</>}>
        {stage(THEMES.map(([l, t]) => (
          <Framed key={l} theme={t} label={l + " · three queued, four of ten in the history"}>
            <QueuePopup queue={SHORT} history={HISTORY} selected={{ row: "history", id: 13 }} />
          </Framed>
        )), true)}
        <Views>
          <View name="capq-tools-menu" label="Tools menu · Screenshot queue… last of the built-ins">
            <div style={{ width: 360 }}><ToolsMenuFrame active={cq("screenshot_queue.menu_item")} height={440} /></div>
          </View>
          <View name="capq-queue-over-terminal" label="Open over a focused terminal · nothing outside the popup is covered" wide>
            {stage(<Framed label="Mocha"><OverTerminal /></Framed>)}
          </View>
          <View name="capq-queue-empty" label="Nothing queued, nothing pasted yet">
            {stage(THEMES.map(([l, t]) => <Framed key={l} theme={t} label={l}><QueuePopup /></Framed>))}
          </View>
          <View name="capq-queue-history-off" label="History size 0 · the history is off">
            {stage(THEMES.map(([l, t]) => <Framed key={l} theme={t} label={l}><QueuePopup queue={SHORT} limit={0} /></Framed>))}
          </View>
          <View name="capq-queue-history-full" label="History at its size · ten of ten">
            {stage(<Framed label="Mocha"><QueuePopup queue={[]} history={[...HISTORY, ...QUEUE.map((s) => ({ ...s, id: s.id + 20 })), S(31, "c")]} /></Framed>)}
          </View>
          <View name="capq-queue-in-flight" label="Being pasted · Spinner, tooltip, Delete off while it is selected">
            {stage(THEMES.map(([l, t]) => (
              <Framed key={l} theme={t} label={l}><QueuePopup queue={FLIGHT} history={HISTORY} selected={{ row: "queue", id: 1 }} /></Framed>
            )))}
            {stage(THEMES.map(([l, t]) => <Framed key={l} theme={t} label={l + " · its tooltip"}><TileTip shot={FLIGHT[0]} n={1} /></Framed>))}
          </View>
          <View name="capq-queue-result-unknown" label="Result unknown · in the queue (tooltip) and carried into the history">
            {stage(THEMES.map(([l, t]) => (
              <Framed key={l} theme={t} label={l}><QueuePopup queue={UNKNOWN_Q} history={UNKNOWN_H} selected={{ row: "history", id: 12 }} /></Framed>
            )))}
            {stage(THEMES.map(([l, t]) => <Framed key={l} theme={t} label={l + " · its tooltip"}><TileTip shot={UNKNOWN_Q[0]} n={1} /></Framed>))}
            {stage(LANGS.slice(1).map((lang, i) => <Framed key={lang} theme={i % 2 ? "latte" : undefined} label={lang + " · tooltips"}><TileTip shot={UNKNOWN_Q[0]} n={1} lang={lang} /><TileTip shot={FLIGHT[0]} n={1} lang={lang} /></Framed>))}
          </View>
          <View name="capq-queue-drag-history-to-queue" label="Dragging a history tile into the queue · mark between the first and the second">
            {stage(THEMES.map(([l, t]) => (
              <Framed key={l} theme={t} label={l}><QueuePopup queue={SHORT} history={HISTORY} selected={{ row: "history", id: 12 }} drag={{ from: "history", sourceId: 12, to: "queue", drop: 1, at: { left: 110, top: 70 } }} /></Framed>
            )))}
          </View>
          <View name="capq-queue-drag-queue-to-history" label="Dragging a queue tile to the history · mark at the right end">
            {stage(<Framed label="Mocha"><QueuePopup queue={SHORT} history={HISTORY.slice(0, 2)} selected={{ row: "queue", id: 2 }} drag={{ from: "queue", sourceId: 2, to: "history", drop: 2, at: { left: 260, top: 200 } }} /></Framed>)}
          </View>
          <View name="capq-queue-viewer-history" label="Double-click in the history · the viewer">
            {stage(<Framed theme="latte" label="Latte"><ViewerOver row="history" shot={HISTORY[2]} pos={3} total={4} /></Framed>)}
          </View>
          <View name="capq-queue-languages" label="ko · ja · zh-Hans" wide>
            {stage(LANGS.slice(1).map((lang, i) => <Framed key={lang} theme={i % 2 ? "latte" : undefined} label={lang}><QueuePopup queue={SHORT} history={HISTORY} lang={lang} /></Framed>))}
            {stage(LANGS.slice(1).map((lang, i) => <Framed key={lang} theme={i % 2 ? "latte" : undefined} label={lang + " · off and empty"}><QueuePopup limit={0} lang={lang} /></Framed>))}
          </View>
        </Views>
        <Meta
          specs={[["entry", "Tools menu built-in row screenshot_queue.menu_item, last of the built-ins · no keybinding of its own"], ["scope", "Window · not covering · stays open over clicks and pastes elsewhere · × and Esc (while it holds the keys) close it · reopening shows the same queue and history"], ["place", "opens above the Tools button, left-aligned with it, as the menu opened · moved by its title bar"], ["rows", "row head: micro caps heading + mono count (queue: n · history: n / size) · tiles as in the capture popup · queue numbered, history not"], ["empty", "screenshot_queue.queue_empty / history_empty in a 1px separator box the row's height · caption text-muted, centred, wraps"], ["history off", "size 0: screenshot_queue.history_off in that box, no tiles · the head reads 0 / 0"], ["flight", "Spinner capq-tile-caption-height in the caption · tooltip screenshot_queue.in_flight · the tile does not drag · Delete off while it is selected"], ["unknown", "alertTriangle icon-size-sm accent-warning-raised (accent-warning-on-active when selected) · tooltip screenshot_queue.result_unknown · stays on the screenshot in either row until a confirmed paste"], ["drag", "within the queue: reorder · history → queue: back to the queue at the mark · queue → history: to the history's right end · outside the rows: nothing changes"], ["footer", "Delete (ghost sm) · Start sequential capture (secondary sm, the command name)"], ["one store", "every window's popup shows the same queue and history, which end when Tasty quits"], ["history life", "in memory only, gone when Tasty quits · deleted from the history or pushed out past the history size: its image file is deleted · dragged back to the queue: the file stays"], ["close", "× label titlebar.close"]]}
          tokens={[{ tok: "--tasty-accent-warning-raised", use: "result unknown glyph", color: "var(--tasty-accent-warning-raised)" }, { tok: "--tasty-accent-warning-on-active", use: "result unknown glyph, selected", color: "var(--tasty-accent-warning-on-active)" }, { tok: "--tasty-spinner-indicator", use: "being pasted", color: "var(--tasty-spinner-indicator)" }, { tok: "--tasty-separator", use: "empty row box", color: "var(--tasty-separator)" }]} />
        <Note>Refused actions on a screenshot being pasted show no message of their own: the tile does not lift, Delete is off and the tooltip says why.</Note>
        <CopyTable keys={["screenshot_queue.menu_item", "screenshot_queue.title", "screenshot_queue.queue_heading", "screenshot_queue.history_heading", "screenshot_queue.queue_empty", "screenshot_queue.history_empty", "screenshot_queue.history_off", "screenshot_queue.in_flight", "screenshot_queue.result_unknown"]} />
      </Spec>

      <Spec id="capture-queue-paste-feedback" title="Pasting from the queue · what the keys answer"
        when={<>The two paste commands act on the focused terminal of the window where the key was pressed, popup open or not, and answer with a toast in that window. A paste that goes in shows nothing more: the terminal gets the path and the tile moves to the history. <b>Empty</b> and <b>busy</b> (a key while a paste from the queue is still running) are info toasts that change nothing. A <b>failed</b> paste is an error toast with the reason; that screenshot and the ones after it stay queued. A remote terminal that cannot confirm a paste is an info toast and nothing is sent. <b>Paste all</b> stopping at a screenshot whose result is unknown is a warning toast. When the remote upload of a queued screenshot fails, the transfer failure popup has no Retry and closes with one line that says the screenshot is still queued.</>}>
        {stage(THEMES.map(([l, t]) => <Framed key={l} theme={t} label={l}><ToastCol>{PASTE_TOASTS("en")}</ToastCol></Framed>), true)}
        <Views>
          <View name="capq-upload-failed-note" label="Remote upload of a queued screenshot failed · no Retry, the queue line">
            {stage(THEMES.map(([l, t]) => (
              <Framed key={l} theme={t} label={l}><TransferErrorFrame name="tasty-capture-0003.png" reason="connection lost — remote workspace detached" note={cq("transfer.error.queue_kept")} /></Framed>
            )))}
          </View>
          <View name="capq-paste-languages" label="ko · ja · zh-Hans" wide>
            {stage(LANGS.slice(1).map((lang, i) => <Framed key={lang} theme={i % 2 ? "latte" : undefined} label={lang}><ToastCol>{PASTE_TOASTS(lang)}</ToastCol></Framed>))}
            {stage(LANGS.slice(1).map((lang, i) => <Framed key={lang} theme={i % 2 ? "latte" : undefined} label={lang + " · upload failed"}><TransferErrorFrame name="tasty-capture-0003.png" reason="connection lost" note={cq("transfer.error.queue_kept", lang)} /></Framed>))}
          </View>
        </Views>
        <Meta specs={[["where", "the window where the key was pressed · popup open or not"], ["empty", "toast.screenshot_queue_empty · info · nothing sent"], ["busy", "toast.screenshot_queue_busy · info · nothing new sent"], ["failed", "toast.screenshot_queue_paste_failed + reason · danger · the screenshot and the ones after it stay queued"], ["remote cannot confirm", "toast.screenshot_queue_unsupported · info · nothing sent"], ["unknown stop", "toast.screenshot_queue_stopped_unknown · warning · Paste all stops at that screenshot"], ["success", "no toast"], ["upload failed", "transfer error popup · Dismiss only · transfer.error.queue_kept under the well, body text-secondary"]]} />
        <CopyTable keys={["toast.screenshot_queue_empty", "toast.screenshot_queue_busy", "toast.screenshot_queue_paste_failed", "toast.screenshot_queue_unsupported", "toast.screenshot_queue_stopped_unknown", "transfer.error.queue_kept"]} />
      </Spec>

      <Spec id="capture-queue-history-setting" title="Settings · General › Screenshot history size"
        when={<>One row on Settings › General, after Time format in Properties: how many pasted screenshots the history keeps, <b>0 to 100</b>, default <b>10</b>. It is the settings number field for whole numbers: digits only (the range starts at 0, so no minus), no correction while typing, over 100 the invalid edge and the app's range line, and Enter or leaving the field saves 100. 0 turns the history off: the history row says so and a pasted screenshot is deleted at once. Lowering the size deletes the oldest screenshots past it. The caption says the history lasts only while Tasty runs.</>}>
        {stage(THEMES.map(([l, t]) => <SettingsCol key={l} theme={t} label={l + " · default 10"}><HistoryRow /></SettingsCol>), true)}
        <Views>
          <View name="capq-setting-over" label="101 typed · invalid edge and the range line">
            {stage(THEMES.map(([l, t]) => <SettingsCol key={l} theme={t} label={l}><HistoryRow text="101" over focused /></SettingsCol>))}
          </View>
          <View name="capq-setting-zero" label="0 · history off">
            {stage(<SettingsCol label="Mocha"><HistoryRow text="0" /></SettingsCol>)}
          </View>
          <View name="capq-setting-general-page" label="Settings › General with the row" wide>
            <div style={{ position: "relative", flex: "none", width: 1140, height: 740 }}>
              <Kit_SettingsWindow os="windows" initialL1="General" initialL2="General" theme="mocha" onTheme={noop} uiScale={1} onUiScale={noop} onClose={noop} />
            </div>
          </View>
          <View name="capq-setting-languages" label="ko · ja · zh-Hans" wide>
            {stage(LANGS.slice(1).map((lang, i) => <SettingsCol key={lang} theme={i % 2 ? "latte" : undefined} label={lang}><HistoryRow text="101" over lang={lang} /></SettingsCol>))}
          </View>
        </Views>
        <Meta specs={[["place", "Settings › General › General, after Time format in Properties"], ["field", "settings number field · whole numbers · right-aligned mono · fits its text (number-field-min-width floor)"], ["range", "0 to 100 · default 10 · over 100: invalid edge + settings.number.range_between until commit, which saves 100"], ["caption", "settings.general.screenshot_history_desc · caption text-muted · measure-md"], ["0", "history off · the queue popup's history row shows screenshot_queue.history_off"]]} />
        <CopyTable keys={["settings.general.screenshot_history_label", "settings.general.screenshot_history_desc"]} />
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
