import React from "react";
import { Spinner } from "../../../components/feedback/Spinner.jsx";

// HTML surface: where its notices sit over the page (2026-12-15).
//
// The page area keeps its place and size whether a notice is up or not. The notice floats over the top of it, 8 below
// the address band and 8 from each side (banner-margin), so the page's scroll, caret and key focus are not touched.
// Only the card's own rectangle takes the mouse. The app draws the card in a host rect over the native WebView, as it
// does other surfaces over a web page (Popups, Over a web page). Where that rect cannot be transparent the card takes
// the opaque form: square corners, no shadow.
//
// One notice shows at a time and the rest wait in the shared banner queue of the surface (1 shown, up to 5 waiting).
// notices: the surface's notices in the order they go up, size then remote content then scripts. The first one shows.
export function HtmlNoticeArea({ notices = [], children }) {
  const shown = notices.filter(Boolean)[0];
  return (
    <div style={{ position: "relative", flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
      {children}
      {shown && <div style={{ position: "absolute", top: "var(--tasty-banner-margin)", left: "var(--tasty-banner-margin)", right: "var(--tasty-banner-margin)" }}>{shown}</div>}
    </div>
  );
}

// The card's frame. opaque: the host rect has no transparency, so the box keeps its edge and drops radius and shadow.
export const noticeShell = (opaque) => ({ background: "var(--tasty-banner-bg)", color: "var(--tasty-banner-fg)", border: "var(--tasty-border-width) solid var(--tasty-banner-border)",
  borderRadius: opaque ? "var(--tasty-webview-opaque-radius)" : "var(--tasty-banner-radius)", boxShadow: opaque ? "var(--tasty-webview-opaque-shadow)" : "var(--tasty-banner-shadow)" });

// Why the disabled Allow cannot be pressed yet: a line of its own under the body, always on the card.
export function NoticeLoadingReason({ children }) {
  return (
    <div role="status" style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", marginTop: "var(--tasty-space-xs)", fontSize: "var(--tasty-banner-body-font-size)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-banner-body-fg)" }}>
      <span style={{ display: "inline-flex", flex: "none" }}><Spinner size="var(--tasty-icon-size-sm)" /></span>{children}
    </div>
  );
}
