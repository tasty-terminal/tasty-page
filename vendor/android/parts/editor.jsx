// Android part: the multi-line editor (P6), for the whole SSH config. The text is in the mono face at body size, the
// size of the app's terminal. A gutter on the left numbers the lines. A long line wraps, and its following rows have
// no number, so a number always marks where a line starts; nothing scrolls sideways. The editor takes the page height
// and scrolls with the page. Typing and pasting are the system's: the long press menu pastes a desktop config.
//
// The editor is an enterable control, so its ground is input-bg; the gutter is bg-sidebar with muted numbers.
import React from "react";

const v = (name) => `var(--tasty-${name})`;

export const EDITOR_TOKENS = [
  ["font-mono", "", "Text and line numbers. The app uses the system monospace face"],
  ["font-size-body", "", "Text, the size of the app's terminal"],
  ["font-size-caption", "", "Line numbers"],
  ["line-height-ui", "", "One row of text; a number sits on the first row of its line"],
  ["space-sm", "", "Inset of the text and of the numbers"],
  ["input-bg", "", "Editor ground"],
  ["bg-sidebar", "", "Gutter ground"],
];

// lines: the text, one string per line. placeholder: shown when empty. caret: [line, column] where the caret is marked,
// both counted from 0; the caret sits before the character at that column, or at the line's end when the column is past it.
// first: the number of the first line drawn, for a specimen that shows a part of a long file.
export function Editor({ lines, placeholder, caret, first = 1 }) {
  const row = `calc(${v("font-size-body")} * ${v("line-height-ui")})`;
  const empty = lines.length === 0 || (lines.length === 1 && !lines[0]);
  // One gutter width for the whole editor, set by the digits of the largest line number (three at least), so every line
  // and the gutter's empty end line up, and the text starts at one place on every line.
  const digits = Math.max(3, String(first + Math.max(lines.length, 1) - 1).length);
  // The caret takes no width: a zero-width box at the column holds the bar, which is drawn over the text from that point.
  // So a line wraps at the same place with the caret in it as without.
  const mark = (
    <span data-caret="" aria-hidden="true" style={{ display: "inline-block", position: "relative", width: 0, height: "1.2em", verticalAlign: "text-bottom" }}>
      <span style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: v("selection-edge-width"), background: v("text-primary") }} />
    </span>
  );
  const gutter = { flex: "none", boxSizing: "content-box", width: `${digits}ch`, padding: `0 ${v("space-sm")}`, background: v("bg-sidebar"), fontSize: v("font-size-caption") };
  return (
    <div role="textbox" aria-multiline="true" aria-readonly="true" style={{ flex: 1, display: "flex", flexDirection: "column", background: v("input-bg"), fontFamily: v("font-mono") }}>
      {(empty ? [""] : lines).map((text, i) => (
        <div key={i} style={{ display: "flex" }}>
          <span aria-hidden="true" style={{ ...gutter, textAlign: "right", lineHeight: row, color: v("text-muted") }}>{first + i}</span>
          <span style={{ flex: 1, minWidth: 0, padding: `0 ${v("space-sm")}`, fontSize: v("font-size-body"), lineHeight: v("line-height-ui"), color: empty ? v("input-placeholder") : v("input-fg"),
            whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
            {empty ? placeholder : caret && caret[0] === i ? <>{text.slice(0, caret[1])}{mark}{text.slice(caret[1])}</> : text || " "}
          </span>
        </div>
      ))}
      {/* The gutter runs to the end of the editor. */}
      <div style={{ flex: 1, display: "flex" }}>
        <span aria-hidden="true" style={gutter} />
      </div>
    </div>
  );
}
