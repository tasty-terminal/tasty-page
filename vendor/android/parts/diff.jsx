// Android part: diff lines (P8). One file's changes as Git gives them: a hunk header line, then the lines of the hunk,
// each with its old and new line numbers in two columns, a sign column, and the text. The text is the remote's, in the
// mono face at body size, the size of the editor (P6) and the app's terminal. A long line wraps and its following rows
// have no numbers, as in the editor, so a number marks where a line starts and nothing scrolls sideways on a phone.
//
// Color roles are the desktop Git viewer's, on the same ground: the page is bg-app (crust), and a hunk header, an added
// line and a removed line fill their row with the tint of their hue over it (git-diff-hunk-bg, -add-bg, -del-bg). Line
// ink is the hue's raised ink; numbers on a filled row take text-muted-raised, on a context row text-muted. The sign
// column holds +, - or nothing, so a line's kind never rests on color alone.
import React from "react";

const v = (name) => `var(--tasty-${name})`;

export const DIFF_TOKENS = [
  ["font-mono", "", "Text, numbers and the sign. The app uses the system monospace face"],
  ["font-size-body", "", "Text and sign, the size of the editor"],
  ["font-size-caption", "", "Line numbers"],
  ["line-height-ui", "", "One row of text; numbers sit on the first row of their line"],
  ["space-xs", "", "Inset of each number column"],
  ["space-sm", "", "Inset after the text"],
  ["git-diff-hunk-bg", "tint-info-bg", "Hunk header row"],
  ["git-diff-add-bg", "tint-success-bg", "Added line row"],
  ["git-diff-del-bg", "tint-danger-bg", "Removed line row"],
];

// kind: [row fill, line ink, number ink, sign].
const KIND = {
  hunk: ["git-diff-hunk-bg", "accent-info-raised", "text-muted-raised", ""],
  add: ["git-diff-add-bg", "accent-success-raised", "text-muted-raised", "+"],
  del: ["git-diff-del-bg", "accent-danger-raised", "text-muted-raised", "-"],
  ctx: [null, "text-primary", "text-muted", ""],
};

// lines: [{ kind: "hunk" | "add" | "del" | "ctx", text, old, new }]. old and new are the line numbers; an added line has
// no old number and a removed line no new one. A hunk header has neither and spans the number columns.
export function DiffLines({ lines }) {
  // One width for each number column in the whole file, set by the digits of its largest number (three at least), so
  // the text starts at one place on every line.
  const digits = Math.max(3, ...lines.map((l) => String(Math.max(l.old || 0, l.new || 0)).length));
  const num = (ink) => ({ flex: "none", boxSizing: "content-box", width: `${digits}ch`, padding: `0 ${v("space-xs")}`, textAlign: "right",
    fontSize: v("font-size-caption"), lineHeight: `calc(${v("font-size-body")} * ${v("line-height-ui")})`, color: v(ink) });
  const text = { minWidth: 0, fontSize: v("font-size-body"), lineHeight: v("line-height-ui"), whiteSpace: "pre-wrap", wordBreak: "break-all" };
  return (
    <div role="table" style={{ flex: "none", display: "flex", flexDirection: "column", fontFamily: v("font-mono") }}>
      {lines.map((l, i) => {
        const [fill, ink, numInk, sign] = KIND[l.kind];
        return (
          <div key={i} role="row" data-diff-kind={l.kind} style={{ display: "flex", background: fill ? v(fill) : "transparent" }}>
            {l.kind === "hunk"
              ? <span style={{ ...text, flex: 1, padding: `0 ${v("space-sm")} 0 ${v("space-xs")}`, color: v(ink) }}>{l.text}</span>
              : (
                <>
                  <span aria-hidden="true" style={num(numInk)}>{l.old ?? ""}</span>
                  <span aria-hidden="true" style={num(numInk)}>{l.new ?? ""}</span>
                  <span aria-hidden="true" style={{ ...text, flex: "none", width: "1ch", color: v(ink) }}>{sign}</span>
                  <span style={{ ...text, flex: 1, padding: `0 ${v("space-sm")} 0 ${v("space-xs")}`, color: v(ink) }}>{l.text || " "}</span>
                </>
              )}
          </div>
        );
      })}
    </div>
  );
}
