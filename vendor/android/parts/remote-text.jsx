// Android part: text sent by others (P4). Text the remote sent (an SSH error tail, an SFTP status message) or text read
// from SSH config is shown as it came, with a label that says where it came from, so it is never read as Tasty's own
// words. It is in the mono face, in secondary ink, on its own ground, and it wraps: nothing scrolls sideways.
//
// Its length has no bound. The block shows its first lines and folds the rest behind a Show all row, which opens the
// whole text in place; the page scrolls, the block does not. Folding stops on a line edge, so no line is cut. The
// text can be selected and copied with the system's long press. Tasty keeps it only while the screen is open.
import React from "react";
import { Icon } from "../../components/index.js";
import { s } from "../strings/remote.js";

const v = (name) => `var(--tasty-${name})`;

// Lines shown while folded.
export const FOLDED_LINES = 8;

export const REMOTE_TEXT_TOKENS = [
  ["font-mono", "", "The text. The app uses the system monospace face"],
  ["font-size-caption", "", "The text and its label"],
  ["line-height-ui", "", "One text line; the folded block is a whole number of these"],
  ["space-sm", "", "Inset of the text in its block"],
  ["android-popup-row-height", "size-48", "The Show all row under a folded block"],
];

// label: where the text came from. lines: the text, one string per line. open: show every line. pressed: the Show all row.
// showAll, showLess: the row's words, in English unless given.
export function RemoteText({ label, lines, open = false, pressed, showAll = s("text_show_all", lines.length), showLess = s("text_show_less") }) {
  const folded = !open && lines.length > FOLDED_LINES;
  const lineBox = `calc(${v("font-size-caption")} * ${v("line-height-ui")})`;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: v("space-xs") }}>
      <span style={{ fontSize: v("font-size-caption"), lineHeight: v("line-height-ui"), fontWeight: v("font-weight-semibold"), color: v("text-secondary") }}>{label}</span>
      <div style={{ boxSizing: "content-box", padding: v("space-sm"), background: v("bg-sidebar"), border: `${v("border-width")} solid ${v("border-default")}`, borderRadius: v("radius") }}>
        <div data-remote-text="" style={{ overflow: "hidden", maxHeight: folded ? `calc(${FOLDED_LINES} * ${lineBox})` : undefined,
          fontFamily: v("font-mono"), fontSize: v("font-size-caption"), lineHeight: v("line-height-ui"), color: v("text-secondary"),
          whiteSpace: "pre-wrap", wordBreak: "break-all", userSelect: "text" }}>
          {lines.map((l, i) => <div key={i}>{l || " "}</div>)}
        </div>
      </div>
      {lines.length > FOLDED_LINES && (
        <span role="button" style={{ display: "flex", alignItems: "center", gap: v("space-sm"), height: v("android-popup-row-height"), fontSize: v("font-size-body"),
          fontWeight: v("font-weight-semibold"), color: v("text-primary"), background: pressed ? v("overlay-active") : "transparent", borderRadius: v("radius") }}>
          <Icon name={open ? "chevronUp" : "chevronDown"} size={v("icon-size-md")} />
          {open ? showLess : showAll}
        </span>
      )}
    </div>
  );
}
