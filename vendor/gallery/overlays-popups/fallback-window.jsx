import React from "react";

// A faux window: the menu is placed inside this rect, kept var(--tasty-fallback-menu-edge-margin) from each edge.
// The dot marks the click point; it is a gallery annotation, not part of the menu.
// The caption is the writing about the specimen (g-cap, font-prose). The column is the window's width at most and no
// wider than the stage, so the caption wraps to what the reader can see, and a window wider than the stage scrolls
// inside its own box.
export function FallbackWindow({ w, h, click, caption, children }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", width: w, maxWidth: "100%", minWidth: 0 }}>
      <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{caption}</span>
      <div style={{ maxWidth: "100%", overflowX: "auto" }}>
      <div data-fallback-window="" style={{ position: "relative", width: w, height: h, overflow: "hidden", borderRadius: "var(--tasty-radius)",
        border: "var(--tasty-border-width) solid var(--tasty-border-default)", background: "var(--tasty-bg-panel)" }}>
        {click && <span aria-hidden="true" style={{ position: "absolute", left: click.x - 2, top: click.y - 2, width: "var(--tasty-space-xs)", height: "var(--tasty-space-xs)",
          borderRadius: "var(--tasty-radius-pill)", background: "var(--tasty-border-focus)" }} />}
        {children}
      </div>
      </div>
    </div>
  );
}
