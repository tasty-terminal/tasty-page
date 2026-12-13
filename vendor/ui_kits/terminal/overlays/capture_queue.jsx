import React from "react";
import { Button } from "../../../components/core/Button.jsx";
import { Icon } from "../../../components/core/Icon.jsx";
import { Kbd } from "../../../components/core/Kbd.jsx";
import { Spinner } from "../../../components/feedback/Spinner.jsx";
import { Tooltip } from "../../../components/feedback/Tooltip.jsx";
import { PopupTitleBar } from "./info_modal.jsx";
import { cq } from "./capture_queue_copy.js";

// Tasty UI kit — sequential capture and the screenshot queue (2026-12-10).
// One queue and one history for the whole app (they end when Tasty quits). Three popups read them, each Window scope:
//   CapturePopup  while sequential capture runs. Movable by its title bar, covers nothing outside its frame, so the
//                 user drags a capture area anywhere outside it. It is hidden from the moment a drag starts outside it
//                 until that drag ends; while the mode goes on it then comes back where it was, also when the drag gave
//                 no valid area (a rectangle too small, a failed capture), and such a drag adds and counts nothing.
//                 × in its title bar, End capture and Esc all
//                 end capture (Esc also while it is hidden and while the viewer is open); the screenshots stay queued.
//   QueuePopup    opened by the Tools menu row screenshot_queue.menu_item. Queue row above, history row below, each one
//                 line that scrolls sideways on its own. Covers nothing outside its frame and stays open while the
//                 user clicks a terminal and pastes; only its × and Esc (while it holds the keys) close it.
//   CaptureViewer the full picture of one screenshot, opened by a double-click on a tile in either popup. A copy of the
//                 file is shown, with no edit tools, so the queued file never changes. Its × goes back to the popup
//                 (and to capture, when capture runs); Esc there ends capture when capture runs, else closes it.
// Both list popups: base frame, 1px border-frame, shadow-popover (a floating surface), the shared popup title bar,
// capq-popup-width wide. A tile is the picture letterboxed on a crust bed (capq-thumb-width × capq-thumb-height,
// 1px border-default, border-frame under the pointer) over a caption line: the paste order number in the queue row
// (none in the history row) and at the right end the one status glyph:
//   flight   a Spinner: this screenshot is being pasted. It cannot be deleted, dragged or moved until the paste ends;
//            its tooltip says so (screenshot_queue.in_flight) and Delete is off while it is selected.
//   unknown  alertTriangle in accent-warning-raised (accent-warning-on-active on a selected tile): a paste into a
//            remote terminal was not confirmed. The mark follows the screenshot into the history and back, and leaves
//            only with a confirmed paste. Tooltip screenshot_queue.result_unknown.
// Selected tile: the surface-active ground under the whole tile, caption in text-on-active. A tile has no hover fill;
// the pointer only darkens the bed border. One selection across both rows; Delete deletes the selected screenshot.
// Drag: a tile dragged in the queue reorders it; a tile dragged between rows moves it to the other row (history →
// queue puts it back in the queue at the mark; queue → history moves it to the history's right end). While dragging,
// the tile's own place shows an empty bed, the tile rides with the pointer (shadow-popover) and a capq-drop-mark-width
// accent-primary mark stands in the gap where it would land. A drop outside the rows changes nothing.

// The pictures are stand-ins for screenshots: each pins a theme of its own, as a picture does not follow the page.
const PICS = {
  a: { theme: "mocha", bars: ["accent-success", "text-muted", "accent-success"], side: true },
  b: { theme: "latte", bars: ["text-primary", "accent-info", "text-muted"], side: false },
  c: { theme: "mocha", bars: ["accent-warning", "accent-info", "text-primary"], side: false },
  d: { theme: "latte", bars: ["accent-danger", "text-primary", "text-muted"], side: true },
  e: { theme: "mocha", bars: ["accent-agent", "text-muted", "accent-primary"], side: true },
};

function ShotPicture({ pic = "a", style }) {
  const p = PICS[pic] || PICS.a;
  return (
    <span data-audit-exempt="image-content" data-theme={p.theme} aria-hidden="true"
      style={{ position: "relative", display: "block", overflow: "hidden", background: "var(--tasty-bg-panel)", ...style }}>
      <span style={{ position: "absolute", left: 0, right: 0, top: 0, height: "12%", background: "var(--tasty-bg-app)" }} />
      {p.side && <span style={{ position: "absolute", left: 0, top: "12%", bottom: 0, width: "22%", background: "var(--tasty-bg-sidebar)" }} />}
      {p.bars.map((b, i) => (
        <span key={i} style={{ position: "absolute", left: p.side ? "28%" : "8%", top: `${24 + i * 20}%`, width: `${[56, 40, 64][i]}%`, height: "8%", background: `var(--tasty-${b})` }} />
      ))}
    </span>
  );
}

// shot: { id, pic, w, h, state: "queued" | "flight" | "unknown" }. n: the paste order number (queue row) or null.
// source: this tile is the one being dragged (its place shows an empty bed). tip: draw the status tooltip open.
function CaptureTile({ shot, n = null, selected = false, pointer = false, source = false, tip = false, lang = "en" }) {
  const flight = shot.state === "flight";
  const unknown = shot.state === "unknown";
  const glyph = flight
    ? <Spinner size="var(--tasty-capq-tile-caption-height)" label={cq("screenshot_queue.in_flight", lang)} />
    : unknown
      ? <span style={{ display: "inline-flex", color: selected ? "var(--tasty-accent-warning-on-active)" : "var(--tasty-accent-warning-raised)" }}><Icon name="alertTriangle" size="var(--tasty-icon-size-sm)" /></span>
      : null;
  const why = flight ? cq("screenshot_queue.in_flight", lang) : unknown ? cq("screenshot_queue.result_unknown", lang) : null;
  const tile = (
    <div role="option" aria-selected={selected} aria-label={n !== null ? String(n) : undefined} data-capq-tile={shot.state} data-capq-source={source ? "" : undefined}
      title={why && !tip ? why : undefined}
      style={{ flex: "none", display: "flex", flexDirection: "column", gap: "var(--tasty-capq-tile-pad)", padding: "var(--tasty-capq-tile-pad)",
        borderRadius: "var(--tasty-radius)", background: selected ? "var(--tasty-surface-active)" : "transparent", cursor: flight ? "default" : "grab" }}>
      <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "var(--tasty-capq-thumb-width)", height: "var(--tasty-capq-thumb-height)", boxSizing: "border-box",
        background: "var(--tasty-bg-app)", border: "var(--tasty-border-width) solid " + (pointer ? "var(--tasty-border-frame)" : "var(--tasty-border-default)"), overflow: "hidden" }}>
        {!source && <ShotPicture pic={shot.pic} style={shot.w / shot.h >= 1.5 ? { width: "100%", aspectRatio: `${shot.w} / ${shot.h}` } : { height: "100%", aspectRatio: `${shot.w} / ${shot.h}` }} />}
      </span>
      <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: "var(--tasty-capq-tile-caption-height)",
        fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", lineHeight: 1, color: selected ? "var(--tasty-text-on-active)" : "var(--tasty-text-muted)" }}>
        <span>{source ? "" : n}</span>{!source && glyph}
      </span>
    </div>
  );
  return tip && why ? <Tooltip open placement="top" content={why}>{tile}</Tooltip> : tile;
}

// The pointer-held copy of a dragged tile: the picture only, lifted (shadow-popover), no caption.
function DragTile({ shot, style }) {
  return (
    <span aria-hidden="true" style={{ position: "absolute", zIndex: 2, width: "var(--tasty-capq-thumb-width)", height: "var(--tasty-capq-thumb-height)", boxSizing: "border-box",
      background: "var(--tasty-bg-app)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", boxShadow: "var(--tasty-shadow-popover)", overflow: "hidden", ...style }}>
      <ShotPicture pic={shot.pic} style={{ width: "100%", height: "100%" }} />
    </span>
  );
}

const DropMark = () => (
  <span data-capq-drop-mark="" aria-hidden="true" style={{ flex: "none", alignSelf: "stretch", width: "var(--tasty-capq-drop-mark-width)", background: "var(--tasty-accent-primary)",
    margin: "0 calc((var(--tasty-capq-gap) + var(--tasty-capq-drop-mark-width)) / -2)" }} />
);

// One row: tiles in order, one line, scrolls sideways on its own. scroll "end" shows the newest (right end), as a new
// capture does; a reorder never scrolls. drop: index the drop mark stands before (items.length = after the last).
function CaptureStrip({ items, label, numbered = false, selectedId = null, pointerId = null, sourceId = null, drop = null, tipId = null, empty, scroll = "start", lang = "en" }) {
  const ref = React.useRef(null);
  React.useLayoutEffect(() => { const el = ref.current; if (el) el.scrollLeft = scroll === "end" ? el.scrollWidth : 0; }, [scroll, items.length]);
  const tileH = "calc(3 * var(--tasty-capq-tile-pad) + var(--tasty-capq-thumb-height) + var(--tasty-capq-tile-caption-height))";
  if (!items.length && drop === null)
    return (
      <div data-capq-row-empty="" style={{ minHeight: tileH, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", padding: "0 var(--tasty-space-lg)",
        border: "var(--tasty-border-width) solid var(--tasty-separator)", borderRadius: "var(--tasty-radius)",
        fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-muted)", textAlign: "center", textWrap: "pretty" }}>{empty}</div>
    );
  const kids = [];
  items.forEach((s, i) => {
    if (drop === i) kids.push(<DropMark key="mark" />);
    kids.push(<CaptureTile key={s.id} shot={s} n={numbered ? i + 1 : null} selected={s.id === selectedId} pointer={s.id === pointerId} source={s.id === sourceId} tip={s.id === tipId} lang={lang} />);
  });
  if (drop === items.length) kids.push(<DropMark key="mark" />);
  return (
    <div ref={ref} role="listbox" aria-label={label} aria-orientation="horizontal" className="tasty-scroll"
      style={{ display: "flex", gap: "var(--tasty-capq-gap)", minHeight: tileH, overflowX: "auto", overflowY: "hidden", paddingBottom: "var(--tasty-space-xs)" }}>
      {kids}
    </div>
  );
}

// The shared shell of both list popups: title bar (the drag handle: the whole bar but its buttons), body, footer.
function CaptureShell({ title, closeLabel, children, footer, lang, label }) {
  return (
    <div role="dialog" aria-label={label || title} lang={lang} data-capq-popup=""
      style={{ position: "relative", width: "var(--tasty-capq-popup-width)", maxWidth: "100%", boxSizing: "border-box", display: "flex", flexDirection: "column",
        background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)",
        boxShadow: "var(--tasty-shadow-popover)", overflow: "hidden" }}>
      <div style={{ cursor: "move" }}><PopupTitleBar title={title} closeLabel={closeLabel} /></div>
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-capq-gap)", padding: "var(--tasty-capq-pad)", minWidth: 0 }}>{children}</div>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-sm) var(--tasty-capq-pad)",
        borderTop: "var(--tasty-border-width) solid var(--tasty-separator)", minWidth: 0 }}>{footer}</div>
    </div>
  );
}

const canDelete = (items, id) => { const s = items.find((x) => x.id === id); return !!s && s.state !== "flight"; };

// The sequential capture popup. queue: the app's queue (CaptureTile shots). drag: { sourceId, drop, at: {left, top} }.
function CapturePopup({ queue = [], selectedId = null, pointerId = null, tipId = null, drag = null, lang = "en" }) {
  return (
    <CaptureShell lang={lang} title={cq("screenshot_queue.capture_title", lang)} closeLabel={cq("screenshot_queue.end_capture", lang)}
      footer={<>
        <span style={{ flex: 1, minWidth: 0, fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{cq("screenshot_queue.queue_count", lang, queue.length)}</span>
        <Button variant="ghost" size="sm" disabled={!canDelete(queue, selectedId)}>{cq("screenshot_queue.delete", lang)}</Button>
        <span style={{ display: "inline-flex", flex: "none" }}><Kbd keys="Esc" /></span>
        <Button variant="secondary" size="sm">{cq("screenshot_queue.end_capture", lang)}</Button>
      </>}>
      <p style={{ margin: 0, fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-secondary)", textWrap: "pretty" }}>{cq("screenshot_queue.capture_hint", lang)}</p>
      <CaptureStrip items={queue} label={cq("screenshot_queue.queue_heading", lang)} numbered selectedId={selectedId} pointerId={pointerId} tipId={tipId}
        sourceId={drag && drag.sourceId} drop={drag ? drag.drop : null} empty={cq("screenshot_queue.capture_empty", lang)} scroll={drag ? "start" : "end"} lang={lang} />
      {drag && drag.at && <DragTile shot={queue.find((s) => s.id === drag.sourceId)} style={drag.at} />}
    </CaptureShell>
  );
}

const head = { fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-micro)", textTransform: "uppercase", letterSpacing: "var(--tasty-letter-spacing-caps)", color: "var(--tasty-text-muted)" };
function RowHead({ title, count }) {
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: "var(--tasty-space-sm)" }}>
      <span style={head}>{title}</span>
      <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{count}</span>
    </div>
  );
}

// The screenshot queue popup. limit: the history size setting (0 to 100). selected: { row: "queue" | "history", id }.
// drag: { from: "queue" | "history", sourceId, to: "queue" | "history", drop, at }.
function QueuePopup({ queue = [], history = [], limit = 10, selected = null, pointerId = null, tipId = null, drag = null, lang = "en" }) {
  const sel = (row) => (selected && selected.row === row ? selected.id : null);
  const del = selected ? canDelete(selected.row === "queue" ? queue : history, selected.id) : false;
  const all = [...queue, ...history];
  return (
    <CaptureShell lang={lang} title={cq("screenshot_queue.title", lang)} closeLabel={cq("titlebar.close", lang)}
      footer={<>
        <Button variant="ghost" size="sm" disabled={!del}>{cq("screenshot_queue.delete", lang)}</Button>
        <span style={{ flex: 1 }} />
        <Button variant="secondary" size="sm">{cq("settings.keybindings.screenshot_queue_start_label", lang).replace(/[:：]$/, "")}</Button>
      </>}>
      <RowHead title={cq("screenshot_queue.queue_heading", lang)} count={queue.length} />
      <CaptureStrip items={queue} label={cq("screenshot_queue.queue_heading", lang)} numbered selectedId={sel("queue")} pointerId={pointerId} tipId={tipId}
        sourceId={drag && drag.from === "queue" ? drag.sourceId : null} drop={drag && drag.to === "queue" ? drag.drop : null}
        empty={cq("screenshot_queue.queue_empty", lang)} scroll={drag ? "start" : "end"} lang={lang} />
      <RowHead title={cq("screenshot_queue.history_heading", lang)} count={`${history.length} / ${limit}`} />
      {limit === 0
        ? <CaptureStrip items={[]} empty={cq("screenshot_queue.history_off", lang)} lang={lang} />
        : <CaptureStrip items={history} label={cq("screenshot_queue.history_heading", lang)} selectedId={sel("history")} pointerId={pointerId} tipId={tipId}
            sourceId={drag && drag.from === "history" ? drag.sourceId : null} drop={drag && drag.to === "history" ? drag.drop : null}
            empty={cq("screenshot_queue.history_empty", lang)} scroll="end" lang={lang} />}
      {drag && drag.at && <DragTile shot={all.find((s) => s.id === drag.sourceId)} style={drag.at} />}
    </CaptureShell>
  );
}

// The viewer: one screenshot on the crust bed with the picture frame, as the capture region select draws its picture.
// Window scope over the scrim. row: "queue" | "history". The picture is as wide as the least of: the bed's width, its
// own pixel width (never above one to one) and the width that keeps the whole viewer inside maxHeight (the window's
// room, given by the host). The viewer is capq-viewer-width wide, or the window's width when that is less.
const VIEWER_CHROME = "(var(--tasty-control-height) + 2 * var(--tasty-space-xs) + var(--tasty-font-size-caption) * var(--tasty-line-height-ui)"
  + " + 2 * var(--tasty-capture-stage-inset) + 4 * var(--tasty-border-width))";
function CaptureViewer({ shot, row = "queue", pos = 1, total = 1, lang = "en", width = "var(--tasty-capq-viewer-width)", maxHeight = null }) {
  const title = cq(row === "queue" ? "screenshot_queue.viewer_title_queue" : "screenshot_queue.viewer_title_history", lang, pos, total);
  const fit = [`100%`, `${shot.w}px`].concat(maxHeight ? [`calc((${maxHeight} - ${VIEWER_CHROME}) * ${shot.w} / ${shot.h})`] : []);
  return (
    <div role="dialog" aria-label={title} lang={lang} data-capq-viewer=""
      style={{ width, maxWidth: "100%", maxHeight: maxHeight || undefined, boxSizing: "border-box", display: "flex", flexDirection: "column", background: "var(--tasty-bg-panel)",
        border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", boxShadow: "var(--tasty-shadow-modal)", overflow: "hidden" }}>
      <PopupTitleBar title={title} closeLabel={cq("titlebar.close", lang)} />
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "var(--tasty-capture-stage-inset)", background: "var(--tasty-bg-app)" }}>
        <ShotPicture pic={shot.pic} style={{ flex: "none", width: `min(${fit.join(", ")})`, aspectRatio: `${shot.w} / ${shot.h}`, boxShadow: "0 0 0 var(--tasty-border-width) var(--tasty-border-frame)" }} />
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", padding: "var(--tasty-space-xs) var(--tasty-capq-pad)", borderTop: "var(--tasty-border-width) solid var(--tasty-separator)",
        fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-muted)" }}>{`${shot.w} × ${shot.h}`}</div>
    </div>
  );
}

export { CapturePopup, QueuePopup, CaptureViewer, CaptureStrip, CaptureTile, ShotPicture, DragTile };
