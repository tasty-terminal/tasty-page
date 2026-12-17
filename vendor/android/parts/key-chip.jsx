// Android part: the key combination (P15). A keybinding is shown as one chip per combination, never one cap per key:
// a phone row has room for a whole combination as a word, and a row of separate caps would not fit two of them. The
// chip is the desktop Kbd's colors (kbd-bg fill, kbd-border edge, kbd-fg names and kbd-plus-fg between them) at the
// Android caption size, in the mono face. Key names are values and are never translated.
//
// The recording field is where a combination is typed: the input popup's field, focused, that shows the keys held so
// far as a chip, or the hint while nothing is held. It is a target for the hardware keyboard only.
import React from "react";

const v = (name) => `var(--tasty-${name})`;

export const KEY_CHIP_TOKENS = [
  ["kbd-bg", "", "Chip fill"],
  ["kbd-border", "", "Chip edge, one border-width"],
  ["kbd-fg", "", "Key names"],
  ["kbd-plus-fg", "", "The + between names, and the … of a combination still being held"],
  ["kbd-font", "", "Key names: the mono face"],
  ["font-size-caption", "", "Key names"],
  ["kbd-radius", "", "Chip corners"],
  ["space-xs", "", "Inset at each side, and the gap between chips"],
];

// One combination. chord: names joined by +, such as "Alt+Shift+W". held: the keys are still down and no key that ends
// the combination has come, so a … follows the last +.
export function KeyChord({ chord, held = false }) {
  const keys = chord.split("+");
  return (
    <span data-key-chord="" style={{ flex: "none", display: "inline-flex", alignItems: "center", boxSizing: "border-box", padding: `0 ${v("space-xs")}`, whiteSpace: "nowrap",
      background: v("kbd-bg"), border: `${v("border-width")} solid ${v("kbd-border")}`, borderRadius: v("kbd-radius"),
      fontFamily: v("kbd-font"), fontSize: v("font-size-caption"), lineHeight: v("line-height-ui"), color: v("kbd-fg") }}>
      {keys.map((k, i) => (
        <React.Fragment key={i}>
          {i > 0 && <span style={{ color: v("kbd-plus-fg") }}>+</span>}
          {k}
        </React.Fragment>
      ))}
      {held && <><span style={{ color: v("kbd-plus-fg") }}>+…</span></>}
    </span>
  );
}

// The combinations of one action at a row's end: the first, then how many more as a plain count. none: the words for
// an action with no key, in secondary ink.
export function KeyChords({ chords, more, none }) {
  if (!chords.length) return <span style={{ fontSize: v("font-size-body"), color: v("text-secondary"), whiteSpace: "nowrap" }}>{none}</span>;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: v("space-xs"), minWidth: 0 }}>
      <KeyChord chord={chords[0]} />
      {chords.length > 1 && <span style={{ flex: "none", fontFamily: v("font-mono"), fontSize: v("font-size-caption"), color: v("text-secondary") }}>{more(chords.length - 1)}</span>}
    </span>
  );
}

// The recording field. chord: the keys held so far, or none. held: they are still down. hint: the words while no key is
// held. lost: the keyboard went away, so the field shows the hint in disabled ink and no ring.
export function RecordField({ chord, held, hint, lost = false }) {
  return (
    <div role="textbox" aria-label={hint} aria-readonly="true"
      style={{ boxSizing: "border-box", height: v("android-popup-row-height"), display: "flex", alignItems: "center", justifyContent: "center", padding: `0 ${v("input-padding-x")}`,
        background: v("input-bg"), borderRadius: v("input-radius"), fontSize: v("android-popup-font-size"),
        border: `${v("border-width")} solid ${lost ? v("input-border") : v("input-border-focus")}`, boxShadow: lost ? "none" : `0 0 0 ${v("border-width")} ${v("input-border-focus")}` }}>
      {chord
        ? <KeyChord chord={chord} held={held} />
        : <span {...(lost ? { "data-ink-grade": "none", "data-ink-why": "disabled" } : null)} style={{ color: lost ? v("text-disabled") : v("input-placeholder"), overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{hint}</span>}
    </div>
  );
}
