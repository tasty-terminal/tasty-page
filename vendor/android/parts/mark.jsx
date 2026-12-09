// Android part: the mark (P9). A short word in a thin box, with a glyph before it when the word reports a problem or a
// result: a shell value, a problem, a key being deleted, a host that can be retried. A mark is read, not tapped. The
// word carries the meaning; the hue and the glyph only repeat it, so a mark never says something by color alone.
//
// The word is font-label at caption size: mono in English and Korean, the UI face in Japanese and Chinese, as the canon
// sets small translated labels. A mark keeps its whole word and never shrinks; the text beside it gives way instead.
// The one exception is a row's end that also holds a button (cut): when the end is full, the button keeps its row unit
// and the mark is cut at the end of its word, with an ellipsis. Its box, edge and glyph stay.
// Inks are canon roles on the page ground (bg-app), with the step the rules give for a pressed row.
import React from "react";
import { Icon } from "../../components/index.js";

// Tone: [ink at rest, ink on a pressed row, glyph at rest, glyph on a pressed row, glyph name].
export const MARK_TONES = {
  neutral: ["text-secondary", "text-secondary-raised", null, null, null],
  info: ["accent-info-raised", "accent-info-strong", "accent-info-raised", "accent-info-raised", "info"],
  success: ["accent-success-raised", "accent-success-strong", "accent-success-raised", "accent-success-raised", "check"],
  warning: ["accent-warning-raised", "accent-warning-raised", "accent-warning-glyph", "accent-warning-raised", "alertTriangle"],
  danger: ["accent-danger-raised", "accent-danger-strong", "accent-danger", "accent-danger", "alertCircle"],
};

export const MARK_TOKENS = [
  ["font-label", "", "The word: mono in en and ko, font-ui in ja and zh-Hans"],
  ["font-size-caption", "", "The word"],
  ["icon-size-xs", "", "Glyph before the word"],
  ["space-xs", "", "Inset at each side, and the gap between glyph and word"],
  ["separator", "", "The box edge, one border-width"],
  ["radius", "", "Box corners"],
];

const v = (name) => `var(--tasty-${name})`;

// tone: a key of MARK_TONES. pressed: the mark sits on a pressed row. glyph: false drops the tone's glyph. cut: the mark
// shares a row's end with a button and gives way to it (see list-row.jsx).
export function Mark({ children, tone = "neutral", pressed = false, glyph = true, cut = false }) {
  const [ink, inkPressed, mark, markPressed, name] = MARK_TONES[tone];
  // A cut mark keeps at least its box: the insets, the edges and the glyph.
  const least = glyph && name
    ? `calc(${v("icon-size-xs")} + 2 * ${v("space-xs")} + 2 * ${v("border-width")})`
    : `calc(2 * ${v("space-xs")} + 2 * ${v("border-width")})`;
  return (
    <span style={{ flex: cut ? "0 1 auto" : "none", minWidth: cut ? least : undefined, display: "inline-flex", alignItems: "center", gap: v("space-xs"), boxSizing: "border-box", padding: `0 ${v("space-xs")}`,
      border: `${v("border-width")} solid ${v("separator")}`, borderRadius: v("radius"), whiteSpace: "nowrap",
      fontFamily: v("font-label"), fontSize: v("font-size-caption"), lineHeight: v("line-height-ui"), color: v(pressed ? inkPressed : ink) }}>
      {glyph && name && <span style={{ flex: "none", display: "inline-flex", color: v(pressed ? markPressed : mark) }}><Icon name={name} size={v("icon-size-xs")} /></span>}
      {cut ? <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" }}>{children}</span> : children}
    </span>
  );
}
