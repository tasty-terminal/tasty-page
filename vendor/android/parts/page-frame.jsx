// Android part: the page frame (P1). A page covers the workspace, which keeps running under it, as About does. The
// frame is a title row over the page's content. The title row holds a back button, the title with an optional second
// line, and up to two action buttons; a page with more actions puts the rest behind a More button that opens a list
// popup. The system back does what the back button does.
//
// Two more places use the same title row and content:
//
//   PagePopup     the Git popup: a page frame in a panel over a scrim, as large as the window less the popup margin.
//                 Its first page starts with Close, and the pages it opens inside the panel start with Back.
//   SurfaceFrame  Explorer and the viewers: a surface of a tab, beside terminals. Its head says where the content is
//                 (the host, then the path) and the tab says what it is. It has no back button: the system back
//                 opens the Tasty menu. Its bed shows focus, as a terminal's does.
//
// Every target in the title row is one row unit square, so the row and its buttons read the Android row unit. Colors
// are canon roles: the title row is bg-panel over a menu-separator rule, as the popups' title row is, and the page is
// bg-app. Icons come from vendor/icons through Icon.
import { pressable } from "./press.js";
import React from "react";
import { Icon } from "../../components/index.js";
import { s } from "../strings/remote.js";

// Token, the canon token it reads, and what it sets.
export const PAGE_FRAME_TOKENS = [
  ["android-popup-title-height", "size-48", "Title row, its rule included"],
  ["android-popup-row-height", "size-48", "Each title row button is this square: back, actions, More"],
  ["android-popup-padding-x", "space-lg", "Inset of the title when there is no back button"],
  ["android-popup-font-size", "font-size-max", "Title"],
  ["font-size-caption", "", "Second line: an alias or a path, in the mono face for a path"],
  ["icon-size-md", "", "Glyph in each title row button"],
];

// What a page popup and a surface read beyond the title row's tokens.
export const PAGE_POPUP_TOKENS = [
  ["android-popup-margin", "space-lg", "Space between the panel and the edge of the free area, on every side"],
  ["scrim-bg", "", "Scrim around the panel"],
  ["border-frame", "", "Panel edge, border-width wide, with radius"],
  ["shadow-modal", "", "Panel lift, as the list and input popups have"],
];
export const SURFACE_FRAME_TOKENS = [
  ["android-popup-title-height", "size-48", "Head, its rule included, on every kind and at every width"],
  ["bg-sidebar", "", "Head ground, the same with and without focus"],
  ["surface-bed-focused", "", "Content bed of Explorer, Markdown and the image area, with focus"],
  ["surface-bed-unfocused", "", "The same bed without focus"],
  ["surface-focus-edge-width", "", "Focus edge over the head of an HTML or SVG document, kept in both states"],
  ["surface-focus-edge-focused", "", "Focus edge with focus"],
  ["surface-focus-edge-unfocused", "", "Focus edge without focus: the head's own ground, so no mark shows"],
];

// A title row button. label is its content description. A button whose action is not available now stays in place.
export function TitleButton({ icon, label, pressed, disabled, onPress }) {
  return (
    <span role="button" aria-label={label} {...pressable(onPress, disabled)} aria-disabled={disabled || undefined} {...(disabled ? { "data-ink-grade": "none", "data-ink-why": "disabled" } : null)}
      style={{ position: "relative", flex: "none", width: "var(--tasty-android-popup-row-height)", height: "var(--tasty-android-popup-row-height)", display: "inline-flex",
        alignItems: "center", justifyContent: "center", color: disabled ? "var(--tasty-text-disabled)" : "var(--tasty-icon-button-fg)",
        background: pressed && !disabled ? "var(--tasty-overlay-active)" : "transparent" }}>
      <Icon name={icon} size="var(--tasty-icon-size-md)" />
    </span>
  );
}

// The second line. path: a remote or file path, drawn in the mono face and cut at its start so its end stays in view.
// Anything else is cut at its end.
function Sub({ text, path }) {
  const line = { fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };
  return path
    ? <span style={{ ...line, fontFamily: "var(--tasty-font-mono)", direction: "rtl", textAlign: "left" }}><bdi>{text}</bdi></span>
    : <span style={line}>{text}</span>;
}

// The title row. back: show the back button (every page under Remote has one). actions: up to two TitleButtons; more
// adds the More button after them. busy: a ProgressBar drawn on the row's bottom edge while the page loads. close: a
// close button in the back button's place, for the first page of a PagePopup. head: the row is a surface's head.
export function TitleRow({ title, sub, path, close = false, head = false, back = !close && !head, actions = null, more = false, onBack, backLabel = s("page_back"), pressed, busy = null }) {
  return (
    <div style={{ position: "relative", flex: "none", boxSizing: "border-box", height: "var(--tasty-android-popup-title-height)", display: "flex", alignItems: "center",
      background: head ? "var(--tasty-bg-sidebar)" : "var(--tasty-bg-panel)", borderBottom: `var(--tasty-border-width) solid var(--tasty-${head ? "separator" : "menu-separator"})`, fontFamily: "var(--tasty-font-ui)" }}>
      {close && <TitleButton icon="close" label={s("popup_close")} pressed={pressed === "close"} />}
      {back && <TitleButton icon="chevronLeft" label={backLabel} onPress={onBack} pressed={pressed === "back"} />}
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", paddingLeft: back || close ? 0 : "var(--tasty-android-popup-padding-x)",
        paddingRight: actions || more ? 0 : "var(--tasty-android-popup-padding-x)" }}>
        <span style={{ fontSize: "var(--tasty-android-popup-font-size)", lineHeight: "var(--tasty-line-height-ui)", fontWeight: "var(--tasty-font-weight-semibold)",
          color: "var(--tasty-text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</span>
        {sub && <Sub text={sub} path={path} />}
      </div>
      {actions}
      {more && <TitleButton icon="more" label={s("page_more")} pressed={pressed === "more"} />}
      {busy && <div style={{ position: "absolute", left: 0, right: 0, bottom: "calc(-1 * var(--tasty-border-width))" }}>{busy}</div>}
    </div>
  );
}

// The page: the title row, then the content on bg-app. bar: a bottom action bar (FormBar) that stays above the content
// and above an open on-screen keyboard. The page fills the screen: on a short page the content area takes the free
// height, so the bar sits on the screen's bottom edge and a Replace centres in the content area. A long page grows.
export function PageFrame({ title, children, bar = null, ...row }) {
  return (
    <div style={{ flex: "1 0 auto", display: "flex", flexDirection: "column", minHeight: "100%", background: "var(--tasty-bg-app)", fontFamily: "var(--tasty-font-ui)", color: "var(--tasty-text-primary)" }}>
      <TitleRow title={title} {...row} />
      <div data-page-content="" style={{ flex: 1, display: "flex", flexDirection: "column" }}>{children}</div>
      {bar}
    </div>
  );
}

// A page in a popup. under: the window's content, inert under the scrim. children: a PageFrame, which fills the panel.
// The panel takes the whole free area less the margin, whatever the page holds, so it keeps its size and place while
// its content loads, changes view or opens another page inside it. It is not narrower on a wide window.
export function PagePopup({ under, label, children }) {
  return (
    <div style={{ position: "relative", flex: "1 0 auto", display: "flex", flexDirection: "column" }}>
      <div data-audit-exempt="under-scrim" style={{ position: "absolute", inset: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}>{under}</div>
      <div style={{ position: "relative", flex: "1 0 auto", display: "flex", flexDirection: "column", boxSizing: "border-box", padding: "var(--tasty-android-popup-margin)", background: "var(--tasty-scrim-bg)" }}>
        <div role="dialog" aria-label={label} style={{ flex: "1 0 auto", display: "flex", flexDirection: "column", boxSizing: "border-box", overflow: "hidden", background: "var(--tasty-bg-panel)",
          border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", boxShadow: "var(--tasty-shadow-modal)" }}>{children}</div>
      </div>
    </div>
  );
}

// A surface of a remote host. alias: the host. path: the whole path of the folder or file shown, its name included, cut
// at its start so the name stays. focused: the surface has focus. edge: the content paints its own ground (an HTML or
// SVG document), so focus shows on an edge over the head; its other states stand on bg-panel, as the document will not
// follow focus either. bar: a row under the content, such as the image viewer's info row, on its own ground.
export function SurfaceFrame({ alias, path, focused = true, edge = false, bar = null, children, ...row }) {
  const bed = edge ? "bg-panel" : focused ? "surface-bed-focused" : "surface-bed-unfocused";
  return (
    <div data-surface-focused={focused} style={{ flex: "1 0 auto", minWidth: 0, display: "flex", flexDirection: "column", fontFamily: "var(--tasty-font-ui)", color: "var(--tasty-text-primary)" }}>
      {edge && <div style={{ flex: "none", height: "var(--tasty-surface-focus-edge-width)", background: `var(--tasty-surface-focus-edge-${focused ? "focused" : "unfocused"})` }} />}
      <TitleRow head title={alias} sub={path} path {...row} />
      <div data-page-content="" style={{ flex: 1, display: "flex", flexDirection: "column", background: `var(--tasty-${bed})` }}>{children}</div>
      {bar && <div style={{ flex: "none", background: "var(--tasty-bg-panel)" }}>{bar}</div>}
    </div>
  );
}
