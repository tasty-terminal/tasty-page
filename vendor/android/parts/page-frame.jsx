// Android part: the page frame (P1). A page covers the workspace, which keeps running under it, as About does. The
// frame is a title row over the page's content. The title row holds a back button, the title with an optional second
// line, and up to two action buttons; a page with more actions puts the rest behind a More button that opens a list
// popup. The system back does what the back button does.
//
// Every target in the title row is one row unit square, so the row and its buttons read the Android row unit. Colors
// are canon roles: the title row is bg-panel over a menu-separator rule, as the popups' title row is, and the page is
// bg-app. Icons come from vendor/icons through Icon.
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

// A title row button. label is its content description. A button whose action is not available now stays in place.
export function TitleButton({ icon, label, pressed, disabled }) {
  return (
    <span role="button" aria-label={label} aria-disabled={disabled || undefined} {...(disabled ? { "data-ink-grade": "none", "data-ink-why": "disabled" } : null)}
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
// adds the More button after them. busy: a ProgressBar drawn on the row's bottom edge while the page loads.
export function TitleRow({ title, sub, path, back = true, actions = null, more = false, pressed, busy = null }) {
  return (
    <div style={{ position: "relative", flex: "none", boxSizing: "border-box", height: "var(--tasty-android-popup-title-height)", display: "flex", alignItems: "center",
      background: "var(--tasty-bg-panel)", borderBottom: "var(--tasty-border-width) solid var(--tasty-menu-separator)", fontFamily: "var(--tasty-font-ui)" }}>
      {back && <TitleButton icon="chevronLeft" label={s("page_back")} pressed={pressed === "back"} />}
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", paddingLeft: back ? 0 : "var(--tasty-android-popup-padding-x)",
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
      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>{children}</div>
      {bar}
    </div>
  );
}
