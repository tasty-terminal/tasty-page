import React from "react";
import { Icon } from "../../../components/core/Icon.jsx";

// Tasty UI kit — the settings info note: an info glyph and a caption for what a whole page or section shares.
// It stands before the rows it covers: at the top of the page, or right under the section heading. The description of
// one row is that row's HelpHint instead, and errors, measured values, examples and empty states stay plain lines
// (vendor/RULES.md section 10, Settings descriptions). Ground: bg-panel or bg-sidebar, never surface-raised.
// When saved values apply (Terminal › Performance) is one use of it. children: the sentence, any emphasis in it kept.
function SettingsNote({ children, ...rest }) {
  return (
    <div data-settings-note="" {...rest} style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-settings-apply-note-gap)", maxWidth: "var(--tasty-measure-md)", minWidth: 0 }}>
      <span style={{ display: "inline-flex", flex: "none", height: "calc(var(--tasty-font-size-caption) * var(--tasty-line-height-ui))", alignItems: "center", color: "var(--tasty-settings-apply-note-glyph)" }}><Icon name="info" size="var(--tasty-icon-size-sm)" /></span>
      <p style={{ margin: 0, minWidth: 0, fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-settings-apply-note-fg)", textWrap: "pretty", overflowWrap: "anywhere" }}>{children}</p>
    </div>
  );
}

export { SettingsNote };
