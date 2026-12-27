import React from "react";
import { HelpHint, Tooltip } from "../../components/index.js";
import { Stage } from "./specimen.jsx";

// Tasty Gallery: the description of one settings row, in the HelpHint after its label (vendor/RULES.md section 10,
// Settings descriptions).
//   HelpLabel  a row label with its HelpHint, for the frames that draw their own row grid
//   HelpViews  the open bubbles of a spec's rows, one frame per row, language and theme, so the text reads without a hover

export function HelpLabel({ label, hint, tone, style }) {
  return (
    <span style={{ display: "flex", alignItems: "center", gap: "var(--tasty-help-hint-gap)", minWidth: 0, fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-secondary)", overflowWrap: "anywhere", ...style }}>
      <span style={{ minWidth: 0 }}>{label}</span><HelpHint label={hint} tone={tone} placement="bottom" />
    </span>
  );
}

// views: [{ name, label, hint, tone, lang, theme, raised, tall }]. name ends the frame's data-view, "help-<name>".
// The bare HelpHint glyph inside a forced-open Tooltip is what HelpHint renders on hover. Half a bubble on each
// side of the label keeps the centered bubble inside the frame, however long the label is. The frame leaves room under the label for the bubble; tall: more of
// it, for the longest texts. raised: the row sits in a raised card.
const pad = "var(--tasty-space-md)";
function HelpView({ name, label, hint, tone, lang = "en", theme, raised, tall }) {
  return (
    <div data-theme={theme} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", flex: "none", ...(theme ? { padding: pad, background: "var(--tasty-bg-app)", borderRadius: "var(--tasty-radius)" } : {}) }}>
      <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-micro)", color: "var(--tasty-text-muted)" }}>{[name, lang, theme].filter(Boolean).join(" · ")}</span>
      <div lang={lang} data-view={["help", name, lang, theme].filter(Boolean).join("-")}
        style={{ width: "max-content", boxSizing: "border-box", padding: `${pad} calc(var(--tasty-tooltip-max-width) / 2) var(--tasty-size-${tall ? 240 : 160})`,
          background: raised ? "var(--tasty-surface-raised)" : "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--tasty-help-hint-gap)", fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", color: raised ? "var(--tasty-file-handler-form-label-fg)" : "var(--tasty-text-secondary)" }}>
          <span>{label}</span>
          <Tooltip open placement="bottom" content={hint} className="tasty-help-hint"><HelpHint tone={tone} /></Tooltip>
        </span>
      </div>
    </div>
  );
}

export function HelpViews({ views }) {
  return (
    <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start" }}>
      {views.map((v) => <HelpView key={[v.name, v.lang, v.theme].join()} {...v} />)}
    </Stage>
  );
}
// the same row in both themes, for a hint with the warning tone
export const bothThemes = (v) => ["mocha", "latte"].map((theme) => ({ ...v, theme }));
