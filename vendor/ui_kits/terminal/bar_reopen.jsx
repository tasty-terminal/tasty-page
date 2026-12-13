import React from "react";
import { Icon } from "../../components/core/Icon.jsx";

// Tasty UI kit — the bar reopen button.
// A collapsed bar (a sidebar on the left or right edge, the top bar, the bottom bar) is gone from the window: no
// rail, no strip. One small tab stays on the work area's edge where the bar was, and a press opens the bar again.
// It does nothing else and shows nothing else: no count, no dot, no badge.
//
//   left     flush to the work area's left edge, stands out to the right, chevronRight
//   right    flush to the right edge, stands out to the left, chevronLeft
//   top      flush to the top edge at its right end, stands out downward, chevronDown
//   bottom   flush to the bottom edge at its left end, stands out upward, chevronUp
//
// The host gives it a positioned box that is the work area (the tab strips, the surfaces and the status bar), so
// the tab is drawn over the work area and never over a bar. It covers what the work area draws under it, with one
// exception: while the bottom bar's tab stands, the first cell the status bar shows (the branch; the remote cell on a
// remote mirror; outside a repo, the next cell) starts at the tab's end (bar-reopen-corner-inset + bar-reopen-length,
// inside the UI zoom) plus space-xs, so it shows whole (work.jsx StatusBar leadInset). It sits above what the work
// area draws in place and under every popup layer (menus, toasts, banners, the search bar, windows and their scrims).
//
// Along the edge:
//   left, right   `at` is where the bar's collapse button stood, measured from the work area's top. The tab keeps
//                 that height, held bar-reopen-edge-inset inside both ends of the edge. So when the next bar grows
//                 into the corner the collapsed bar left, the tab moves into the work area with the edge and does
//                 not overlap that bar. A bar with no collapse button (collapsed by its shortcut) gives no `at`,
//                 and the tab sits bar-reopen-edge-inset from the top end.
//   top, bottom   bar-reopen-corner-inset from the work area's right end (top) or left end (bottom): one depth and
//                 one gap, so a sidebar's tab at the same corner never meets it.
//
// The app gives it no keyboard stop: the bars take the pointer only, and the bar's shortcut opens it from the keys.
// In a web host it is a button and takes the base focus ring.

// sidebar.show_button · top_bar.show_button · bottom_bar.show_button — the tooltip and the accessible name.
// Values come from Codex (en, ko, ja, zh-Hans).
const BAR_REOPEN_LABEL = {
  sidebar: { en: "Show sidebar", ko: "사이드바 보기", ja: "サイドバーを表示", "zh-Hans": "显示侧边栏" },
  top: { en: "Show top bar", ko: "상단바 보기", ja: "上部バーを表示", "zh-Hans": "显示顶部栏" },
  bottom: { en: "Show bottom bar", ko: "하단바 보기", ja: "下部バーを表示", "zh-Hans": "显示底部栏" },
};
const barReopenLabel = (side, lang = "en") => {
  const row = BAR_REOPEN_LABEL[side === "top" || side === "bottom" ? side : "sidebar"];
  return row[lang] || row.en;
};

const LEN = "var(--tasty-bar-reopen-length)";
const DEPTH = "var(--tasty-bar-reopen-depth)";
const R = "var(--tasty-bar-reopen-radius)";
const EDGE = "var(--tasty-border-width) solid var(--tasty-bar-reopen-border)";
const HELD = (at) => `clamp(var(--tasty-bar-reopen-edge-inset), ${at}, calc(100% - var(--tasty-bar-reopen-length) - var(--tasty-bar-reopen-edge-inset)))`;
// Per edge: the glyph, the box, the side with no border and no radius, and the place along the edge.
const SIDES = {
  left: (at) => ({ glyph: "chevronRight", box: { left: 0, top: HELD(at), width: DEPTH, height: LEN, borderLeft: 0, borderRadius: `0 ${R} ${R} 0` } }),
  right: (at) => ({ glyph: "chevronLeft", box: { right: 0, top: HELD(at), width: DEPTH, height: LEN, borderRight: 0, borderRadius: `${R} 0 0 ${R}` } }),
  top: () => ({ glyph: "chevronDown", box: { top: 0, right: "var(--tasty-bar-reopen-corner-inset)", width: LEN, height: DEPTH, borderTop: 0, borderRadius: `0 0 ${R} ${R}` } }),
  bottom: () => ({ glyph: "chevronUp", box: { bottom: 0, left: "var(--tasty-bar-reopen-corner-inset)", width: LEN, height: DEPTH, borderBottom: 0, borderRadius: `${R} ${R} 0 0` } }),
};

// side: left | right | top | bottom. at: a CSS length, for left and right (see above). state: rest | hover | press,
// to draw a fixed state; without it the tab follows the pointer. placed: false leaves the tab in the flow, for a
// specimen that draws it alone.
function BarReopenButton({ side = "left", at = "var(--tasty-bar-reopen-edge-inset)", state: fixed, placed = true, lang = "en", label, onClick, style, ...rest }) {
  const [hover, setHover] = React.useState(false);
  const [press, setPress] = React.useState(false);
  const state = fixed || (press ? "press" : hover ? "hover" : "rest");
  const { glyph, box } = (SIDES[side] || SIDES.left)(at);
  const name = label || barReopenLabel(side, lang);
  const place = placed ? { position: "absolute", zIndex: 1, ...box }
    : { position: "relative", width: box.width, height: box.height, borderLeft: box.borderLeft, borderRight: box.borderRight, borderTop: box.borderTop, borderBottom: box.borderBottom, borderRadius: box.borderRadius };
  return (
    <button type="button" title={name} aria-label={name} data-bar-reopen={side} data-part="edge" onClick={onClick}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => { setHover(false); setPress(false); }}
      onMouseDown={() => setPress(true)} onMouseUp={() => setPress(false)} {...rest}
      style={{ appearance: "none", boxSizing: "border-box", flex: "none", display: "block", padding: 0, margin: 0, font: "inherit", cursor: "pointer", overflow: "hidden",
        zoom: "var(--tasty-ui-scale)", border: EDGE, background: "var(--tasty-bar-reopen-bg)", color: "var(--tasty-bar-reopen-fg)", ...place, ...style }}>
      {/* The hover and press wash is its own layer over the fill, as the overlays are over every ground. */}
      <span data-part="glyph" style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", height: "100%",
        background: state === "press" ? "var(--tasty-bar-reopen-bg-press)" : state === "hover" ? "var(--tasty-bar-reopen-bg-hover)" : "transparent" }}>
        <Icon name={glyph} size="var(--tasty-bar-reopen-icon-size)" />
      </span>
    </button>
  );
}

export { BarReopenButton, BAR_REOPEN_LABEL, barReopenLabel };
