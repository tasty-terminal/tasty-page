// Android part: the terminal notice (P14). The words a terminal view draws over its last rows when its shell exited or
// could not start. The whole view is the target: a tap starts a shell. The notice itself is not a button.
//
// Rows. The notice is drawn in the terminal's own cells: its face, its size and its row height, so each line covers
// one terminal row and the rows above stay where they are. It sits on the last rows of the view, over the screen
// contents, and the grid does not change size. It wraps at word ends to the width of the view; a word longer than a
// line (a path) breaks where the line ends, and CJK text breaks between characters.
//
// At most three rows. Tasty's own words are never cut: the exited notice, the words before the reason, and the action
// line. The action line of a start failure starts a row of its own, under the reason. The reason is the system's text.
// The words before the reason and the reason share the rows the action line leaves, and the reason is cut at its end
// with an ellipsis when they are full. When Tasty's words alone (the words before the reason with the ellipsis, and the
// action line) take more than three rows, the notice grows to fit them and the reason shows only the ellipsis.
// An empty reason draws nothing and no ellipsis; this comes before the cap.
//
// Ground and ink are canon roles, not the program's palette: surface-raised under text-primary, with one border-width
// rule in border-strong (the separator role on a raised ground) inside the top edge of its first row. The ground is
// opaque, so it holds on either terminal bed.
import React, { useLayoutEffect, useRef, useState } from "react";

export const NOTICE_ROWS = 3;

export const TERMINAL_NOTICE_TOKENS = [
  ["font-mono", "", "The terminal's face"],
  ["font-size-term", "", "The terminal's cell size; the user's terminal font setting in the app"],
  ["line-height-term", "", "Row height: one terminal row per line"],
  ["surface-raised", "", "Ground"],
  ["text-primary", "", "Every line: the words, the reason, the action line"],
  ["border-strong", "", "Rule inside the top edge of the first row, one border-width: the separator role on a raised ground"],
  ["space-sm", "", "Inset at each side: the terminal's own inset, so the words start at its first column"],
];

const v = (name) => `var(--tasty-${name})`;
const ELLIPSIS = "…";
const text = { margin: 0, whiteSpace: "pre-wrap", overflowWrap: "anywhere", lineBreak: "strict" };

// Rows a piece of text takes in the measurer.
function rowsOf(measurer, words) {
  measurer.textContent = words;
  const lh = parseFloat(getComputedStyle(measurer).lineHeight);
  return Math.round(measurer.getBoundingClientRect().height / lh);
}

// words: a notice that is all Tasty's (exited). lead, reason, action: a start failure, the reason cut to fit.
export function TerminalNotice({ words, lead, reason, action }) {
  const measurer = useRef(null);
  const [shown, setShown] = useState({ reason: reason ?? "", cut: false });
  useLayoutEffect(() => {
    if (reason === undefined) return undefined;
    let live = true;
    const fit = () => {
      const m = measurer.current;
      if (!live || !m) return;
      // Tasty's words first: the action line, and the words before the reason with the ellipsis alone.
      const a = rowsOf(m, action);
      const l = rowsOf(m, lead + ELLIPSIS);
      const left = NOTICE_ROWS - a;
      const chars = [...reason];
      let out = { reason, cut: false };
      if (reason === "") {
        // No reason: nothing to cut, so no ellipsis.
      } else if (a + l > NOTICE_ROWS) {
        // Tasty's words alone take more than the cap: the notice grows to fit them and the reason is the ellipsis
        // alone.
        out = { reason: ELLIPSIS, cut: true };
      } else if (rowsOf(m, lead + reason) > left) {
        // The longest start of the reason that, with the ellipsis, still fits the rows left. Zero characters fit, as
        // above.
        let lo = 0;
        let hi = chars.length - 1;
        while (lo < hi) {
          const mid = Math.ceil((lo + hi) / 2);
          if (rowsOf(m, lead + chars.slice(0, mid).join("").trimEnd() + ELLIPSIS) <= left) lo = mid;
          else hi = mid - 1;
        }
        out = { reason: chars.slice(0, lo).join("").trimEnd() + ELLIPSIS, cut: true };
      }
      m.textContent = "";
      setShown(out);
    };
    fit();
    document.fonts?.ready.then(fit);
    return () => { live = false; };
  }, [lead, reason, action]);
  const cut = shown?.cut || false;
  return (
    <div role="status" data-terminal-notice="" data-notice-cut={cut ? "reason" : "none"}
      style={{ position: "absolute", left: 0, right: 0, bottom: 0, boxSizing: "border-box", padding: `0 ${v("space-sm")}`,
        background: v("surface-raised"), color: v("text-primary"), fontFamily: v("font-mono"), fontSize: v("font-size-term"), lineHeight: v("line-height-term") }}>
      <span aria-hidden="true" style={{ position: "absolute", left: 0, right: 0, top: 0, height: v("border-width"), background: v("border-strong") }} />
      {words !== undefined && <p style={text}>{words}</p>}
      {reason !== undefined && <p style={text}>{lead}{shown.reason}</p>}
      {action !== undefined && <p style={text}>{action}</p>}
      {/* Measures rows at the notice's width; empty and hidden once the reason is fitted. */}
      {reason !== undefined && <p ref={measurer} aria-hidden="true" style={{ ...text, position: "absolute", left: v("space-sm"), right: v("space-sm"), top: 0, visibility: "hidden" }} />}
    </div>
  );
}
