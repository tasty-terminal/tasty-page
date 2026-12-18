// Android part: the floating keys (P18), a small translucent pad of key buttons over the workspace, for a phone with no
// hardware keyboard. The pad is a grid of square cells. A cell holds one key, with or without modifiers, or is empty.
// A tap on a key types it once, on release. The whole pad is the handle: a finger that moves, on a key, in a gap or on
// an empty cell, moves the pad, and that press types nothing.
//
// Two translucent layers, both bg-panel at 60%: the pad, and on it each key. The terminal shows through the gaps and the
// empty cells, and faintly under a key, where the two layers together cover 84%. The glyph is text-primary, so it reads
// on any color the terminal has under it: at worst (white under Mocha, black under Latte) 6.83 and 4.91, pressed 4.77
// and 3.80.
//
// The face of a key is a picture, not the name of the combination. A named key has a glyph of vendor/icons. A letter, a
// digit, a symbol, F1 to F12 and Insert have their keycap legend. Modifiers are small marks in a row over it, in the order
// Ctrl, Alt, Shift, Meta. An icon the user picked takes the place of all of it.
import React from "react";
import { Icon } from "../../components/index.js";
import { KeyChord } from "./key-chip.jsx";

const v = (name) => `var(--tasty-${name})`;

export const FLOATING_KEYS_TOKENS = [
  ["android-pad-bg", "bg-panel at 60%", "The pad, over what the terminal shows"],
  ["android-pad-key-bg", "bg-panel at 60%", "A key, over the pad"],
  ["android-pad-key-size", "size-48", "Each cell, a square, the key's whole target"],
  ["android-pad-gap", "space-xs", "Between cells, and between the cells and the pad's edge"],
  ["android-pad-glyph-size", "size-20", "The glyph of a key with no modifier, and a picked icon"],
  ["android-pad-mark-size", "icon-size-xs", "Each modifier mark"],
  ["android-pad-snap", "space-sm", "How near an edge the pad has to be to attach"],
];

// The glyph of each named key. Any other key shows its legend.
export const KEY_GLYPHS = { Up: "arrowUp", Down: "arrowDown", Left: "arrowLeft", Right: "arrowRight", PageUp: "chevronsUp", PageDown: "chevronsDown", Home: "chevronFirst", End: "chevronLast",
  Esc: "escKey", Tab: "tabKey", Enter: "enterKey", Space: "spaceKey", Backspace: "backspaceKey", Delete: "deleteKey" };
const LEGENDS = { Insert: "Ins" };
export const MOD_GLYPHS = { Ctrl: "ctrlKey", Alt: "optionKey", Shift: "shiftKey", Meta: "cmdKey" };

// "Ctrl+Shift+A" as its modifiers and its key. No key is named +, so the last part is the key.
export const splitChord = (chord) => { const parts = chord.split("+"); return { mods: parts.slice(0, -1), key: parts[parts.length - 1] }; };

const legend = { fontFamily: v("font-mono"), fontSize: v("font-size-max"), fontWeight: v("font-weight-semibold"), lineHeight: v("line-height-tight") };

// The key alone: its glyph, or its legend. size: a size token for the glyph.
export function KeyGlyph({ name, size = "android-pad-glyph-size" }) {
  return KEY_GLYPHS[name] ? <Icon name={KEY_GLYPHS[name]} size={v(size)} /> : <span style={legend}>{LEGENDS[name] || name}</span>;
}

// A key's face. chord: what the key types. icon: a name in vendor/icons the user picked; iconNode: the user's own file.
export function KeyFace({ chord, icon, iconNode }) {
  if (iconNode) return iconNode;
  if (icon) return <Icon name={icon} size={v("android-pad-glyph-size")} />;
  const { mods, key } = splitChord(chord);
  if (!mods.length) return <KeyGlyph name={key} />;
  return (
    <span style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", gap: v("space-xs") }}>
      <span style={{ display: "inline-flex" }}>{mods.map((m) => <Icon key={m} name={MOD_GLYPHS[m]} size={v("android-pad-mark-size")} />)}</span>
      <KeyGlyph name={key} size="icon-size-md" />
    </span>
  );
}

// The pad's width and height in dp, its edge included. m: { key, gap, border } in dp.
export const padSize = (rows, cols, { key = 48, gap = 4, border = 1 } = {}) => ({ width: cols * key + (cols + 1) * gap + 2 * border, height: rows * key + (rows + 1) * gap + 2 * border });

// Where the pad shows on one axis. at: "start" or "end" when it is attached to that edge, else its offset. size: the pad.
// area: the free length. An attached pad stays at its edge; a free one moves only as far as it must to be whole. A pad
// longer than the area covers it, and a drag brings either end into view.
export function placeAxis(at, size, area) {
  const room = area - size;
  if (at === "start") return 0;
  if (at === "end") return room;
  return Math.min(Math.max(at, Math.min(0, room)), Math.max(0, room));
}

// The pad. keys: rows × cols entries in reading order, each { chord, icon, iconNode } or null for an empty cell.
// pressed: the index of the key under a finger. dragging: the pad follows a finger. attached: the edges it is attached
// to, of "top", "right", "bottom", "left": there it has no edge line and no rounded corner.
export function FloatingKeys({ rows, cols, keys, pressed, dragging = false, attached = [], label }) {
  const on = (side) => attached.includes(side);
  const line = (side) => (on(side) ? "transparent" : v(dragging ? "border-control-raised" : "border-frame"));
  const corner = (a, b) => (on(a) || on(b) ? "0" : v("radius"));
  return (
    <div role="toolbar" aria-label={label} data-floating-keys=""
      style={{ flex: "none", boxSizing: "border-box", width: "max-content", display: "grid", gridTemplateColumns: `repeat(${cols}, ${v("android-pad-key-size")})`, gridAutoRows: v("android-pad-key-size"),
        gap: v("android-pad-gap"), padding: v("android-pad-gap"), background: v("android-pad-bg"), borderStyle: "solid", borderWidth: v("border-width"),
        borderColor: ["top", "right", "bottom", "left"].map(line).join(" "),
        borderRadius: [["top", "left"], ["top", "right"], ["bottom", "right"], ["bottom", "left"]].map(([a, b]) => corner(a, b)).join(" "),
        boxShadow: v("shadow-popover"), fontFamily: v("font-ui") }}>
      {Array.from({ length: rows * cols }, (_, i) => {
        const k = keys[i];
        if (!k) return <span key={i} aria-hidden="true" />;
        return (
          <span key={i} role="button" aria-label={k.chord}
            style={{ position: "relative", boxSizing: "border-box", display: "inline-flex", alignItems: "center", justifyContent: "center", borderRadius: v("radius"), background: v("android-pad-key-bg"), color: v("text-primary") }}>
            {pressed === i && !dragging && <span aria-hidden="true" style={{ position: "absolute", inset: 0, borderRadius: "inherit", background: v("overlay-active") }} />}
            <KeyFace {...k} />
          </span>
        );
      })}
    </div>
  );
}

// The name of a held key: its combination as a chip, on a small opaque panel beside the pad. It shows when a press
// becomes a long press and goes when the finger lifts or moves.
export function KeyName({ chord }) {
  return (
    <span role="tooltip" style={{ display: "inline-flex", padding: v("space-sm"), background: v("bg-panel"), border: `${v("border-width")} solid ${v("border-frame")}`, borderRadius: v("radius"), boxShadow: v("shadow-popover") }}>
      <KeyChord chord={chord} />
    </span>
  );
}

// A key on a settings page: the same face on an opaque cell. width: fills its grid column. selected: the key in effect,
// with a selection bar along its bottom. empty: a cell with no key, a dashed edge and a plus. name: the key's name after
// its glyph, for a key whose glyph has to be learned.
export function PageKey({ children, empty, selected, pressed, label, name, role = "button" }) {
  return (
    <span role={role} aria-label={label} aria-checked={role === "button" ? undefined : Boolean(selected)}
      style={{ position: "relative", boxSizing: "border-box", minWidth: 0, height: v("android-pad-key-size"), display: "inline-flex", alignItems: "center", justifyContent: "center", gap: v("space-sm"),
        borderRadius: v("radius"), background: empty ? "transparent" : v("surface-raised"), color: empty ? v("icon-button-fg") : v("text-primary"),
        border: `${v("border-width")} ${empty ? "dashed" : "solid"} ${empty ? v("border-control") : "transparent"}`, fontSize: v("font-size-body"), fontWeight: selected ? v("font-weight-semibold") : undefined }}>
      {pressed && <span aria-hidden="true" style={{ position: "absolute", inset: 0, borderRadius: "inherit", background: v("overlay-active") }} />}
      {empty ? <Icon name="plus" size={v("icon-size-md")} /> : children}
      {name && <span style={{ whiteSpace: "nowrap" }}>{name}</span>}
      {selected && <span aria-hidden="true" style={{ position: "absolute", left: v("space-sm"), right: v("space-sm"), bottom: v("space-xs"), height: v("selection-edge-width"), background: v("accent-primary") }} />}
    </span>
  );
}
