import React from "react";
import { Button } from "../../components/index.js";
import { surfaceBed } from "./surface_focus.jsx";
import { emptyCopy } from "./empty_surface_copy.js";

// The empty surface: its bed for the focus state and the Surface Type button (convert_popup.title, Button secondary,
// md 28) at the centre. reason: null, or { kind: "disabled" | "removed" | "disconnected", plugin: "<display name>" }.
// With a reason, the sentence (empty_surface.reason_plugin_<kind>) sits above the button: reason, gap and button
// centre as one block, empty-surface-padding kept clear on every side. The sentence wraps balanced inside
// empty-surface-reason-max-width (or the bed less the padding on each side, whichever is narrower) and breaks
// inside a word only when one word is longer than the line, as a long plugin name can be. It shows the lines that
// fit above the button: the last line that fits ends in … and the whole sentence is the tooltip of the text. When
// not even one line fits, the text is gone and the whole sentence is the tooltip of the button. No reason: no area,
// no tooltip, the button alone, as the app draws it today.
// w and h are the surface's size in px; lineFit works out how many reason lines fit, from the token values
// (padding 16, button 28, gap 12, body 13 at line-height-ui 1.4).
const BUTTON_LABEL = { en: "Surface Type", ko: "서피스 타입 전환", ja: "サーフェスタイプ切替", "zh-Hans": "Surface 类型" };
export const emptyReasonKey = (kind) => `empty_surface.reason_plugin_${kind}`;
export const lineFit = (h) => Math.max(0, Math.floor((h - 2 * 16 - 28 - 12) / (13 * 1.4)));

export function EmptySurface({ focused = true, reason = null, w = 360, h = 220, lang = "en", lines }) {
  const sentence = reason ? emptyCopy(emptyReasonKey(reason.kind), lang, reason.plugin) : null;
  const fit = lines != null ? lines : lineFit(h);
  const shown = sentence && fit > 0;
  return (
    <div lang={lang} style={{ position: "relative", width: w, height: h, flex: "none", boxSizing: "border-box", overflow: "hidden",
      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: shown ? "var(--tasty-empty-surface-reason-gap)" : 0,
      padding: "var(--tasty-empty-surface-padding)", background: surfaceBed(focused) }}>
      {shown && (
        <span title={sentence} style={{ maxWidth: "var(--tasty-empty-surface-reason-max-width)", fontSize: "var(--tasty-font-size-body)",
          lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-empty-surface-reason-fg)", textAlign: "center", textWrap: "balance",
          overflowWrap: "anywhere", display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: fit, overflow: "hidden" }}>{sentence}</span>
      )}
      <Button variant="secondary" title={sentence && !shown ? sentence : undefined} style={{ flex: "none" }}>{BUTTON_LABEL[lang] || BUTTON_LABEL.en}</Button>
    </div>
  );
}
